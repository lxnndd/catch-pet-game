"use strict";
function ensureFighter(p){
  if(!p) return null;
  var sp=byId(p.sp);
  if(!p.st) p.st=stZero();
  ensureMoves(p);                       /* v17：技能与 PP 统一由 ensureMoves 维护（4 槽 + 池解锁） */
  return p;
}
function encResetBtns(){
  $("enc-fight").textContent="⚔️ 进入战斗";
  $("enc-flee").textContent="💨 绕开它";
}
function encFlee(){
  clearTimeout(pendEnc&&pendEnc.h);
  $("enc-panel").classList.add("hidden");
  pendEnc=null; encResetBtns();
  updateHUD(); draw(); save();
}
function encFight(){ acceptEncounter(); }
function openEncounter(e){
  var reg=regionAt(S.pos.x,S.pos.y);
  var locName=(e&&e.areaName)||areaAt(S.pos.x,S.pos.y).name||REGION_NAME[reg];
  if(pendEnc) encFlee();
  pendEnc={e:e};
  var sp=e.sp, rar=clamp(sp.rarity||0,0,2), isSh=!!(e&&e.shiny);
  var stg=$("enc-stage");
  if(stg) stg.className="enc-stage rar-"+rar+(isSh?" shiny":"");
  if($("enc-loc")) $("enc-loc").textContent=(isSh?"✨ ":"🌿 ")+curWorld().name+"·"+locName;
  var rEl=$("enc-rar");
  if(rEl){ rEl.textContent=RARITY_NAME[rar]; rEl.className="enc-tag"+(rar===1?" r1":(rar===2?" r2":"")); }
  var dEl=$("enc-dex-tag");
  if(dEl){
    var ownN=ownedCount(sp.id), got=(e && typeof e.isNew==="boolean") ? !e.isNew : !!(S.discovered&&S.discovered[sp.id]);
    dEl.textContent=isSh?"✨ 闪光异色":(got?(ownN>0?("✔ 已持有 ×"+ownN):"📖 已发现"):"✨ 新图鉴");
    dEl.className="enc-tag"+((got&&!isSh)?"":" new");
  }
  $("enc-emoji").textContent=sp.emoji;
  setAvatar($("enc-emoji"), sp, "", isSh);
  $("enc-name").textContent=(isSh?"✨ ":"")+sp.name;
  if($("enc-lv")) $("enc-lv").textContent="Lv."+(e.lv||1);
  var pills=$("enc-pills");
  if(pills){
    pills.textContent="";
    if(isSh){
      var shp=document.createElement("span"); shp.className="pr-shiny"; shp.textContent="✨ 闪光 +5%全能力";
      pills.appendChild(shp);
    }
    appendTypePills(pills, sp);
    if(e.trait){
      var tp=document.createElement("span"); tp.className="pr-trait"; tp.textContent=trOf(e.trait).name;
      pills.appendChild(tp);
    }
    pills.appendChild((function(){ var sm=sexMeta(e.sex||rollSex(sp.id)), sp2=document.createElement("span"); sp2.className="pr-sex "+sm.cls; sp2.textContent=sm.sym+" "+sm.txt; return sp2; })());
    var hpPill=document.createElement("span"); hpPill.className="pr-trait"; hpPill.textContent="HP ~"+e.hp;
    pills.appendChild(hpPill);
  }
  var sub=$("enc-sub");
  if(sub){
    var lPet=selfPet(), lsp=leadSp(), ei=lPet?typeEdgeInfo(lPet, sp):(lsp?typeEdgeInfo(lsp, sp):null);
    if(ei && ei.best>=2){
      sub.textContent="✅ 我方首发"+lsp.name+"对它"+ei.text; sub.className="enc-match good";
    }else if(ei && ei.best<1){
      sub.textContent="⚠️ 我方首发"+lsp.name+"对它"+ei.text; sub.className="enc-match bad";
    }else{
      sub.textContent=lsp?("⚔️ 首发 "+lsp.name+" · "+(ei?ei.text:"")):"准备迎战";
      sub.className="enc-match";
    }
  }
  var bar=$("enc-bar"), _waitMs=isSh?3600:2600;
  if(bar){
    bar.style.animation="none";
    void bar.offsetWidth;
    bar.style.animation="encDrain "+(_waitMs/1000)+"s linear forwards";
  }
  encResetBtns();
  $("enc-panel").classList.remove("hidden");
  if(isSh) shinyJingle();
  pendEnc.h=setTimeout(function(){ if(pendEnc&&pendEnc.e){ acceptEncounter(); } },_waitMs);
}

/* ── 开战：野生 / 训练师 / 切磋 ── */
var MODE_TEXT={wild:{tag:"野生",head:"⚔️ 遭遇野生小宠！"},
  trainer:{tag:"训练师对战",head:"🥊 训练师对战！"},
  spar:{tag:"切磋",head:"🤝 队伍内切磋"}};
function resolveSp(x){
  if(!x) return null;
  if(typeof x==="object") return x;
  return byId(String(x));
}
var BATTLE_PAD_MAP={plain:"pad_grass",forest:"pad_grass",flower:"pad_grass",desert:"pad_sand",ocean:"pad_sand",snow:"pad_snow",mine:"pad_rock",volcano:"pad_rock",water:"pad_water",gym:"pad_arena",league:"pad_arena"};
var _bWipeTmr=null;
function battleStageTheme(){
  if(B && B.mode==="trainer"){
    if(TB && TB.league) return "st-league";
    return "st-gym";
  }
  var r=(S&&S.pos)?regionAt(S.pos.x,S.pos.y):"plain";
  return "st-"+(r||"plain");
}
function openBattle(mode, enemy){
  enemy.sp=resolveSp(enemy.sp);
  if(!enemy.sp) throw new Error("openBattle: 找不到物种数据");
  var esp=enemy.sp;                       /* 已解析成 SPECIES 条目，后续一律用它，避免再 byId(对象) */
  ensureFighter(enemy.fighter);
  var actUid=(selfPet()&&selfHp()>0)?S.lead:alivePets()[0].uid;
  clearBattleLog();   /* v32：新战斗从空日志开始 */
  B={mode:mode||"wild", act:actUid, foe:enemy.fighter, esp:esp, etrait:enemy.fighter.trait, esex:(enemy.fighter&&enemy.fighter.sex)||rollSex(esp.id),
     ehp:enemy.fighter.hp, emax:maxHpOf(enemy.fighter), eSkip:false, sSkip:false, busy:false,
     ePP:(enemy.fighter&&enemy.fighter.pp)?enemy.fighter.pp:buildPP(esp), sPP:{}, itemUsed:false, turn:0, foeRef:enemy};
  ensureFighter(selfPet());
  B.sPP=selfPet().pp;
  var stg=$("battle-stage");
  if(stg){
    var bTheme=battleStageTheme(), bKey=bTheme.replace(/^st-/,"")||"plain";
    var bPad=BATTLE_PAD_MAP[bKey]||"pad_grass", qv=encodeURIComponent(GAME_VERSION);
    stg.className="battle-stage "+bTheme;
    stg.style.setProperty("--arena-img",'url("../assets/arena/arena_'+bKey+'.webp?v='+qv+'")');
    stg.style.setProperty("--pad-img",'url("../assets/arena/'+bPad+'.webp?v='+qv+'")');
  }
  var vfx=$("battle-vfx"); if(vfx) vfx.textContent="";
  ["enemy-sprite","self-sprite"].forEach(function(id){
    var el=$(id); if(el) el.classList.remove("faint","absorbing","lunge-s","lunge-e","hit-flash");
  });
  var mt=MODE_TEXT[B.mode]||MODE_TEXT.wild;
  $("battle-title").textContent=mt.head;
  $("battle-mode").textContent=mt.tag;
  $("battle-mode").className="mode-tag"+(B.mode==="trainer"?" m-trainer":(B.mode==="spar"?" m-spar":""));
  beep(330,.08); setTimeout(function(){beep(240,.14);},90);
  var pet=selfPet(), eSh=!!(enemy.fighter&&enemy.fighter.shiny), sSh=!!(pet&&pet.shiny);
  $("enemy-sprite").textContent=enemy.sp.emoji;
  setAvatar($("enemy-sprite"), enemy.sp, "", eSh);
  $("enemy-sprite").classList.toggle("shiny-sp", eSh);
  $("enemy-name").textContent=(eSh?"✨ ":"")+(B.mode==="wild"?trOf(B.etrait).name+"·":"")+enemy.sp.name+(B.esex?sexMeta(B.esex).sym:"")+(B.mode==="trainer"?" "+enemy.fighter.owner:"" )+(enemy.fighter.lv?" Lv."+enemy.fighter.lv:"");
  var tag=$("enemy-rarity");
  tag.textContent=typeText(enemy.sp);
  tag.className="rarity-tag rar"+clamp(enemy.sp.rarity,0,2);
  if($("enemy-name")) $("enemy-name").className="rar"+clamp(enemy.sp.rarity,0,2);
  $("self-sprite").textContent=leadSp().emoji;
  setAvatar($("self-sprite"), leadSp(), "", sSh);
  $("self-sprite").classList.toggle("shiny-sp", sSh);
  $("self-name").textContent=(sSh?"✨ ":"")+trOf(pet.trait).name+"·"+leadSp().name+(pet.sex?sexMeta(pet.sex).sym:"")+" Lv."+pet.lv;
  var st=$("self-type");
  st.textContent=typeText(leadSp());
  st.className=typeClass(leadSp());
  $("btn-switch").textContent = B.mode==="spar" ? "🔄 换人（耗1回）" : "🔄 换宠（耗1回）";
  $("btn-flee").textContent   = B.mode==="spar" ? "🏳️ 认输" : (B.mode==="trainer" ? "🏳️ 认输" : "💨 逃跑");
  $("btn-flee-top").style.display = B.mode==="spar" ? "none" : "";
  var tip="⚖️ 克制：我方技能对它 "+typeEdge(pet,enemy.sp)+" · 它的技能对我方 "+typeEdge(enemy.fighter,leadSp());
  if(B.mode==="wild") tip+=" · 压血丢球才能收服";
  if(B.mode==="trainer") tip+=" · 打倒它能拿奖金";
  if(B.mode==="spar") tip+=" · 切磋不致死、不倒宠";
  $("battle-tip").textContent=tip;
  log(B.mode==="wild"
    ? ("在"+curWorld().name+"·"+REGION_NAME[regionAt(S.pos.x,S.pos.y)]+"遇到了"+(eSh?"✨ 闪光异色的 ":"野生的 ")+enemy.sp.name+"！上吧，"+leadSp().name+"！")
    : (B.mode==="trainer"
      ? (enemy.fighter.owner+" 派出 "+enemy.sp.name+"，接受挑战吧！")
      : ("切磋开始！"+leadSp().name+" 对上 "+enemy.sp.name+"。")));
  if(typeof abOnEntry==="function"){
    var _eLines=[];
    var _ord=(spdOf(pet)>=spdOf(B.foe))?[["me",pet,B.foe],["foe",B.foe,pet]]:[["foe",B.foe,pet],["me",pet,B.foe]];
    _ord.forEach(function(it){ abOnEntry(it[0],it[1],it[2],_eLines); });
    if(_eLines.length) log(_eLines.join("\n"));
  }
  if(eSh) shinyJingle();
  renderMoveRow(); renderItemRow(); renderSwapRow(); refreshHP();
  var sb=$("screen-battle");
  if(sb){
    sb.classList.remove("hidden","battle-entering");
    void sb.offsetWidth;
    sb.classList.add("battle-entering");
    if(_bWipeTmr) clearTimeout(_bWipeTmr);
    _bWipeTmr=setTimeout(function(){ _bWipeTmr=null; if($("screen-battle")) $("screen-battle").classList.remove("battle-entering"); }, 440);
  }
}
function initFighter(sp, lv, trait, owner, shiny){
  var spObj=resolveSp(sp);                /* 兼容传入 id 或 SPECIES 条目 */
  var ab=(typeof rollAbilityForSpecies==="function")?rollAbilityForSpecies(spObj.id,{haRate:shiny?0.25:0.10}):{ability:null,abSlot:0};
  var p={sp:spObj.id, lv:lv||1, exp:0, trait:trait||randTrait(), ability:ab.ability, abSlot:ab.abSlot, shiny:shiny?1:0, hp:1, uid:-1, st:stZero(), owner:owner||"", pp:null, ppSp:null, moves:null, learned:[]};
  p.hp=Math.min(maxHpOf(p), Math.round(maxHpOf(p)*(0.9+Math.random()*0.2)));   /* 个体浮动不得超上限 */
  ensureMoves(p);                        /* v17：从初始池取 4 个技能并建 PP */
  return p;
}
/* startWildBattle(e, opts)：e 为 rollEnemy() 的产物；opts 仅供测试注入 {sp, foeLv} */
function topPartyLv(){
  var top=1;
  S.party.forEach(function(p){ if((p.lv||1)>top) top=p.lv||1; });
  return top;
}
function startWildBattle(e, opts){
  opts=opts||{};
  if(!S.party.length){ toast("你还没有伙伴，先去家园领一只！"); return; }
  var al=alivePets();
  if(!al.length){
    S.party.forEach(function(p){ if(p.hp<=0) p.hp=Math.max(1,Math.round(maxHpOf(p)*0.5)); });
    toast("大家都累坏了，路边休整恢复了些 HP。重伤记得去 🏥 医院！"); save(); return;
  }
  var wsp=opts.sp ? resolveSp(opts.sp) : resolveSp(e.sp);
  /* v18 地区等级制：每个地区有自己的等级段，野怪等级在「玩家最强宠 ±3」基础上夹到该地区区间内。
     效果：1 级新手在平原只会遇到 1~3 级；练到 60 级回平原能碰 23~25 级；去火山至少 66 级。 */
  var _reg=regionAt(S.pos.x,S.pos.y), _area=areaAt(S.pos.x,S.pos.y);
  var _lr=(_area&&_area.lv)?_area.lv:(LV_RANGE[_reg]||[1,25]);
  var foeLv;
  if(opts.foeLv){ foeLv=clamp(opts.foeLv,1,100); } else if(e && e.lv){ foeLv=clamp(e.lv,1,100); }
  else{
    /* v48/v104：兜底同样走 wildLvRange（按当前区域推进等级段） */
    var _rng3=wildLvRange(wsp,_area,wildBaseLv())||wildTargetRange(_area,wildBaseLv());
    foeLv=clamp(ri(_rng3[0],_rng3[1]),1,100);
  }
  /* 低等级野怪不许用大招：Lv1 的雪绵啾带着「暴风雪(威力44)」，配上冰克草 2× 就是 13~19 伤害，
     等于两回合带走 23 血的 1 级新手。威力上限随等级递增：50/70/90/110/放开（实测 20 级被 90 威大招秒杀）。 */
  var powerCap = foeLv<=5 ? 25 : (foeLv<=12 ? 45 : (foeLv<=25 ? 70 : (foeLv<=40 ? 90 : 9999)));
  var lowMove=null;
  var _isMultiMv=function(m){ return !!(m && (m.hits || (fxOf(m)&&fxOf(m).hits))); };
  var _isTrapMv=function(m){ return !!(m && fxOf(m) && fxOf(m).trap); };
  ["mv1","mv14","mv142"].some(function(id){ if(MOVES[id]&&MOVES[id].power>0&&MOVES[id].power<=45){ lowMove=id; return true; } return false; });
  if(!lowMove) Object.keys(MOVES).some(function(id){ var m=MOVES[id]; if(m.power>0 && m.power<=25 && !_isMultiMv(m) && !_isTrapMv(m)){ lowMove=id; return true; } return false; });
  if(!lowMove) Object.keys(MOVES).some(function(id){ var m=MOVES[id]; if(m.power>0 && m.power<=40 && !_isMultiMv(m) && !_isTrapMv(m)){ lowMove=id; return true; } return false; });
  var foe=initFighter(wsp, foeLv, e&&e.trait, "", !!(e&&e.shiny));
  foe.sex=(e&&e.sex)||rollSex(wsp.id);
  /* v97：直接对 foe.moves 做威力上限替换并去重（连击招按期望总威力判定） */
  if(foe.moves && foe.moves.length){
    var capped=[];
    foe.moves.forEach(function(id){
      var mv=MOVES[id];
      var mh=mv?(mv.hits||(fxOf(mv)&&fxOf(mv).hits)):null;
      var effPw=mv?(mv.power*(mh?((mh[0]+mh[1])/2):1)):0;
      var useId=(mv && effPw>powerCap && lowMove) ? lowMove : id;
      if(MOVES[useId] && capped.indexOf(useId)<0) capped.push(useId);
    });
    if(capped.length) foe.moves=capped;
  }
  syncPP(foe);
  openBattle("wild", {sp:wsp, fighter:foe, isNew:!!(e&&e.isNew)});
  /* v97：rollEnemy 里的 e.hp 已经是按真实等级算出的带浮动血量，直接夹到上限即可 */
  var hpNow=(e && e.hp && e.lv===foeLv) ? clamp(e.hp, 1, maxHpOf(foe)) : foe.hp;
  foe.hp=hpNow;
  B.ehp=hpNow; B.emax=maxHpOf(foe);
  refreshHP();
}
/* ══ v29 道馆对战 ══
   规则（用户指定）：馆主与玩家出「相同数量」的宝可梦。
   v44：馆主的**队伍与等级都按《火红/叶绿》官方配置**（见 REAL_GYMS）；capLv 只作为数据缺失时的兜底。
   野外 NPC 已全部移除，训练师对战统一收拢到道馆。 */
var gymPending=null;
function gymRegion(t){
  if(!t || !t.gym) return "plain";
  return regionAt(t.gym.x, t.gym.y);
}
function gymTeamPool(t, reg){
  /* 优先该地区可野生、且属性对得上馆主的宠；不够再退回该地区任意可野生宠 */
  var hit=SPECIES.filter(function(s){ return wildOk(s,reg) && (s.type===t.gymType || s.type2===t.gymType); });
  if(hit.length>=3) return hit;
  var reg2=SPECIES.filter(function(s){ return wildOk(s,reg); });
  if(reg2.length) return reg2;
  var any=SPECIES.filter(function(s){ return s.type===t.gymType || s.type2===t.gymType; });
  return any.length ? any : SPECIES;
}
function beginGymBattle(t){
  if(B) return;
  if(!t) return;
  if(!S.party.length){ toast("你还没有伙伴，先去家园领一只！"); return; }
  if(!alivePets().length){ toast("全队都倒下了，先去医院治疗再来挑战！"); return; }
  var wk=curWorldKey();
  var reg=gymRegion(t);
  var capLv=(LV_RANGE[reg]||[1,25])[1];              /* 仅作兜底 —— 正常情况下用官方配置等级 */
  var n=clamp(S.party.length,1,PARTY_MAX);            /* 与玩家队伍数量相同 */
  var _real=worldGymOf(wk,reg);
  var team=[];
  if(_real && _real.team && _real.team.length){
    _real.team.forEach(function(it){
      var rs=byId(it[0]);
      if(!rs) return;
      if(S && rs.id) S.discovered[rs.id]=1;
      var lv=(it[1]>0)?it[1]:capLv;
      var f=initFighter(rs, lv, null, t.leaderName);
      f.hp=maxHpOf(f); f.exp=0;
      team.push(f);
    });
  }
  if(!team.length){
    var pool=gymTeamPool(t,reg);
    for(var i=0;i<n;i++){
      var s=pool[Math.floor(Math.random()*pool.length)];
      if(!s) break;
      if(S && s && s.id) S.discovered[s.id]=1;
      var _gf=initFighter(s, capLv, null, t.leaderName);
      _gf.hp=maxHpOf(_gf);
      _gf.exp=0;
      team.push(_gf);
    }
  }
  if(!team.length){ toast("道馆数据异常，稍后再来。"); return; }
  TB={t:t, team:team, idx:0, gym:true, world:wk, region:reg, badgeName:(_real&&_real.badge)||t.badgeName||"徽章"};
  $("panel-gym").classList.add("hidden");
  openBattle("trainer", {sp:team[0].sp, fighter:team[0]});
}
function beginTrainerBattle(t){
  if(!S.party.length){ toast("你还没有伙伴，先去家园领一只！"); return; }
  if(!alivePets().length){ toast("全队都倒下了，先去医院治疗再来挑战！"); return; }
  var lv0=Math.max(5,Math.round(((selfPet()&&selfPet().lv)||5)*0.9));
  var team=t.team.map(function(id,i){ return initFighter(byId(id), clamp(lv0+i,3,100), null, t.name); });
  TB={t:t, team:team, idx:0};
  openBattle("trainer", {sp:team[0].sp, fighter:team[0]});
}
function startSpar(a, b){
  if(!a||!b||a===b) return;
  var spB=byId(b.sp);
    var hp=Math.max(1,Math.min(b.hp, Math.round(maxHpOf(b)*0.6)));
  SPB={a:a, b:b};
  openBattle("spar", {sp:spB, fighter:initFighter(spB, Math.max(1,b.lv||1), b.trait)});
  B.ehp=hp; B.emax=Math.max(1, maxHpOf({sp:spB,lv:Math.max(1,b.lv||1)}));   /* 原为 spB.base（血量种族值）→ 血条比例会错乱 */
  $("enemy-name").textContent=trOf(b.trait).name+"·"+spB.name+" Lv."+(b.lv||1);
  refreshHP();
}

/* ══ 训练师对战入口与名册 ══ */
function openTrainerChallenge(t){
  if(B) return;
  var beaten=S.beaten&&S.beaten[t.id];
  var panel=$("enc-panel");
  $("enc-emoji").textContent=t.emoji;
  $("enc-name").textContent=t.name;
  $("enc-sub").textContent=(beaten?"⭐ 已击败 · ":"")+t.team.length+" 只伙伴 · 想再打一场吗？";
  var fb=$("enc-fight"), ff=$("enc-flee");
  fb.textContent="⚔️ 挑战！";
  ff.textContent=beaten?"👋 打个招呼就走":"😅 我还没准备好";
  pendEnc={trainer:t};
  panel.classList.remove("hidden");
}
function acceptEncounter(){
  var p=pendEnc; if(!p) return;
  pendEnc=null;
  clearTimeout(p.h);
  $("enc-panel").classList.add("hidden");
  var fb=$("enc-fight"), ff=$("enc-flee");
  fb.textContent="⚔️ 进入战斗";
  ff.textContent="💨 绕开它";
  if(p.trainer) beginTrainerBattle(p.trainer); else if(p.e) startWildBattle(p.e);
}
/* v99：按原版宝可梦 9 大地区分页展示 72 座道馆徽章 */
function openBadgeList(viewWorld){
  var wk=(typeof viewWorld==="string"&&WORLD_DATA[viewWorld])?viewWorld:curWorldKey();
  var wObj=WORLD_DATA[wk];
  var body=$("trainer-body"); body.textContent="";
  var tabs=document.createElement("div");
  tabs.style.cssText="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;";
  WORLD_KEYS.forEach(function(k){
    var wb=miniBtn(WORLD_DATA[k].name+" "+badgeCount(k)+"/"+BADGE_MAX, k===wk?"gold":"", function(){ openBadgeList(k); });
    tabs.appendChild(wb);
  });
  body.appendChild(tabs);
  var intro=document.createElement("p"); intro.className="dex-note";
  intro.textContent="前往「"+wObj.name+"地区」各地城镇的道馆挑战馆主，每打赢一座拿到 1 枚徽章；集齐 "+BADGE_MAX+" 枚可挑战"+wObj.leagueName+"。";
  body.appendChild(intro);
  var bc=badgeCount(wk);
  var sec=document.createElement("p"); sec.className="dex-note";
  sec.textContent="── "+wObj.name+"徽章 "+bc+" / "+BADGE_MAX+"（总计 "+totalBadgeCount()+"/"+(WORLD_KEYS.length*BADGE_MAX)+"）──";
  body.appendChild(sec);
  var isCur=(wk===curWorldKey());
  wObj.gyms.forEach(function(g){
    var reg=g.biome;
    var town=null;
    if(isCur) TOWNS.forEach(function(t){ if(t && t.gym && gymRegion(t)===reg && !town) town=t; });
    var got=hasBadge(wk,reg);
    var row=document.createElement("div"); row.className="pet-row";
    var ico=document.createElement("span"); ico.className="ico"; ico.textContent=got?"🏅":"🔒";
    var d=document.createElement("span"); d.className="desc";
    var b=document.createElement("b"); b.textContent=g.gym+" · "+g.badge;
    var s=document.createElement("span");
    var _ls=g.team.map(function(x){ return x[1]; });
    var _lvTxt=(_ls.length>1)?("Lv."+Math.min.apply(null,_ls)+"~"+Math.max.apply(null,_ls)):("Lv."+_ls[0]);
    s.textContent=g.town+" · "+(TYPE_NAME[g.type]||g.type)+"系 · 馆主 "+g.leader+" · 等级 "+_lvTxt;
    d.appendChild(b); d.appendChild(s);
    var acts=document.createElement("span"); acts.className="acts";
    if(isCur){
      var loc=document.createElement("span"); loc.className="dex-note";
      loc.textContent=town?("→ 去「"+town.name+"」的道馆现场挑战"):"尚未开放";
      acts.appendChild(loc);
    }else{
      acts.appendChild(miniBtn("✈️ 前往"+wObj.name, "gold", function(){ $("panel-trainer").classList.add("hidden"); switchWorld(wk); }));
    }
    row.appendChild(ico); row.appendChild(d); row.appendChild(acts);
    body.appendChild(row);
  });
  $("trainer-count").textContent="（"+wObj.name+" "+bc+"/"+BADGE_MAX+" · 总 "+totalBadgeCount()+"/"+(WORLD_KEYS.length*BADGE_MAX)+"）";
  $("panel-trainer").classList.remove("hidden");
}
function openTrainerList(){
  var body=$("trainer-body"); body.textContent="";
  var intro=document.createElement("p"); intro.className="dex-note";
  intro.textContent="地图上散步着 "+TRAINERS.length+" 位训练师：走到他们身边就会开打，队伍等级越高他们越强（按你最猛的伙伴折算），打赢有奖金。点下面的按钮可以直接发起挑战。";
  body.appendChild(intro);
  var sec=document.createElement("p"); sec.className="train-sec";
  sec.textContent="── 名册 "+beatenCount()+"/"+TRAINERS.length+" 已击败 ──";
  body.appendChild(sec);
  TRAINERS.forEach(function(t){
    var row=document.createElement("div"); row.className="train-row";
    var ico=document.createElement("span"); ico.className="ico"; ico.style.cssText="font-size:26px;"; ico.textContent=t.emoji;
    var d=document.createElement("span"); d.className="desc"; d.style.cssText="flex:1;display:flex;flex-direction:column;";
    var b=document.createElement("b"); b.textContent=t.name+(S.beaten&&S.beaten[t.id]?" ✅":"");
    var s=document.createElement("span"); s.style.cssText="font-size:12px;color:#5b7a6c;";
    s.textContent="队伍："+t.team.map(function(id){ return byId(id)?byId(id).name:id; }).join(" / ")+" · 位置 "+(REGION_NAME[regionAt(t.pos.x,t.pos.y)]||"平原");
    d.appendChild(b); d.appendChild(s);
    var act=miniBtn(S.beaten&&S.beaten[t.id]?"再战":"挑战","gold",function(){
      if(B){ toast("正在战斗中！"); return; }
      $("panel-trainer").classList.add("hidden");
      beginTrainerBattle(t);
    });
    row.appendChild(ico); row.appendChild(d); row.appendChild(act);
    body.appendChild(row);
  });
  $("trainer-count").textContent="（"+beatenCount()+"/"+TRAINERS.length+"）";
  $("panel-trainer").classList.remove("hidden");
}

/* ══ 队伍内切磋面板 ══ */
var sparPick=null;
function openSpar(){
  var body=$("spar-body"); body.textContent="";
  sparPick=null;
  var alive=S.party.filter(function(p){ return p.hp>0; });
  if(alive.length<2){
    var e=document.createElement("p"); e.className="dex-note";
    e.textContent="至少需要 2 只还有体力的伙伴才能切磋（倒下先去 🏥 医院治疗）。";
    body.appendChild(e);
    $("panel-spar").classList.remove("hidden");
    return;
  }
  var note=document.createElement("p"); note.className="dex-note";
  note.textContent="点第一只 = 你操控的一方，点第二只 = 对手（对手会以 60% HP 出场，不致死）。";
  body.appendChild(note);
  var box=document.createElement("div"); box.id="spar-list";
  alive.forEach(function(p){
    var sp=byId(p.sp);
    var row=petRowEl(p,[],true);
    row.classList.add("spar-pick");
    row.setAttribute("data-uid",p.uid);
    row.addEventListener("click",function(){
      if(sparPick===null){ sparPick=p.uid; markSpar(); }
      else if(sparPick===p.uid){ sparPick=null; markSpar(); }
      else{
        var a=findPet(sparPick), b=p;
        if(!a) return;
        sparPick=null;
        $("panel-spar").classList.add("hidden");
        startSpar(a,b);
      }
    });
    box.appendChild(row);
  });
  body.appendChild(box);
  var go=document.createElement("p"); go.className="spar-vs"; go.id="spar-vs";
  go.textContent="挑一只开始（再点一次取消）";
  body.appendChild(go);
  $("panel-spar").classList.remove("hidden");
}
function markSpar(){
  document.querySelectorAll("#spar-body .spar-pick").forEach(function(el){
    var on = sparPick!==null && String(el.getAttribute("data-uid"))===String(sparPick);
    el.classList.toggle("on",!!on);
  });
  var vs=$("spar-vs");
  if(vs){
    if(sparPick===null) vs.textContent="挑一只开始（再点一次取消）";
    else{ var p=findPet(sparPick); vs.textContent="已选："+(p?byId(p.sp).name:"——")+" · 再点另一只作为对手"; }
  }
}

/* ══ 重开存档：弹窗二次确认 ══ */
var _confirmCb=null;
function openConfirmDialog(title, note, yesText, onYes, noText){
  _confirmCb=onYes||null;
  if($("confirm-title")) $("confirm-title").textContent=title||"⚠️ 确认操作";
  if($("confirm-note")) $("confirm-note").textContent=note||"";
  if($("confirm-yes")) $("confirm-yes").textContent=yesText||"确认";
  if($("confirm-no")) $("confirm-no").textContent=noText||"取消";
  $("panel-confirm").classList.remove("hidden");
}
function openConfirmReset(){
  var all=S.party.concat(S.box);
  var dexN=(typeof dexDiscoveredCount==="function")?dexDiscoveredCount():Object.keys(S.discovered).length;
  openConfirmDialog("⚠️ 清空存档？", "当前存档里有 "+all.length+" 只宠物（图鉴 "+
    dexN+"/"+SPECIES.length+"、徽章 "+totalBadgeCount()+"/"+(WORLD_KEYS.length*BADGE_MAX)+
    "、🪙"+S.coins+"）。清空后无法恢复，真的要重来吗？", "🗑 确认清空，重新开始", doResetSave, "↩︎ 算了，保留存档");
}
function doResetSave(){
  try{ localStorage.removeItem(activeSaveKey()); }catch(e){}
  clearTimeout(AUTH.syncTmr); AUTH.dirty=false;
  if(AUTH.online && AUTH.token){ apiReq("DELETE","/api/save").catch(function(){}); }
  if(typeof cleanupActiveOverlaysAndTimers==="function") cleanupActiveOverlaysAndTimers();
  clearSectorCache();
  if(typeof resetFogCache==="function") resetFogCache();
  S=freshSave(); NAV_TARGET=null; _mmBase=null; _mmMapRef=null; _bigMmBase=null; _bigMmMapRef=null; map=genMap("kanto"); S.pos={x:SPAWN.x,y:SPAWN.y}; if(typeof ensureRegionFogInit==="function") ensureRegionFogInit("kanto"); if(typeof syncHeroToPos==="function") syncHeroToPos(); if(typeof updateNavPill==="function") updateNavPill(); sparkles=[]; B=null; TB=null; SPB=null; pendEvo=[]; evoDlg=null; pendLearn=[]; learnDlg=null;
  clearAllStages();
  $("screen-world").classList.add("hidden");
  $("screen-starter").classList.add("hidden");
  $("screen-title").classList.remove("hidden");
  updateHUD();
  if(typeof updateTitleScreen==="function") updateTitleScreen();
  try{ localStorage.removeItem(activeSaveKey()); }catch(e){}
  toast("存档已清空，重新选初始伙伴出发吧！");
}
function startBattle(){
  var al=alivePets();
  if(!al.length){ toast("全队都倒下了，先去医院治疗！"); return; }
  startWildBattle(rollEnemy());
}
function renderStatusRows(){
  ["enemy-status","self-status"].forEach(function(id){ $(id).textContent=""; });
  if(!B) return;
  function fill(id, chips){
    var box=$(id);
    chips.forEach(function(c){
      var s=document.createElement("span");
      s.className="status-chip "+c.c; s.textContent=c.t;
      box.appendChild(s);
    });
  }
  fill("enemy-status", statusChips(B.foe));
  fill("self-status", statusChips(selfPet()));
}
function refreshHP(){
  if(!B) return;
  $("enemy-hp-text").textContent="HP "+B.ehp+"/"+B.emax;
  var eRat=B.emax>0?(B.ehp/B.emax):0;
  var ef=$("enemy-hp-fill");
  if(ef){ ef.style.width=(clamp(eRat,0,1)*100)+"%"; ef.className=hpBarCls(eRat); }
  var pet=selfPet(), sp=leadSp();
  if(pet&&sp){
    var sm=maxHpOf(pet), sRat=sm>0?(pet.hp/sm):0;
    $("self-name").textContent=(pet.shiny?"✨ ":"")+trOf(pet.trait).name+"·"+sp.name+(pet.sex?sexMeta(pet.sex).sym:"")+" Lv."+pet.lv;
    $("self-hp-text").textContent="HP "+pet.hp+"/"+sm;
    var sf=$("self-hp-fill");
    if(sf){ sf.style.width=(clamp(sRat,0,1)*100)+"%"; sf.className=hpBarCls(sRat); }
    var ef2=$("self-exp-fill");
    if(ef2){
      var expPct=(pet.lv>=100)?100:clamp((pet.exp||0)/Math.max(1,expNeed(pet.lv,sp))*100,0,100);
      ef2.style.width=expPct+"%";
    }
  }
  renderStatusRows();
  updateHUD();
}
/* v32：战斗日志改成累积列表（原来每行直接覆盖，玩家看不到上一回合发生了啥） */
var _battleLog=[];
function log(msg){
  var el=$("battle-log"); if(!el) return;
  if(!_battleLog.length) el.textContent="";
  _battleLog.push(msg);
  if(_battleLog.length>200){
    _battleLog.shift();
    if(el.firstChild) el.removeChild(el.firstChild);
  }
  var prev=el.querySelector(".blog-new");
  if(prev) prev.classList.remove("blog-new");
  var p=document.createElement("div");
  p.className="blog-line blog-new";
  p.textContent=msg; el.appendChild(p);
  el.scrollTop=el.scrollHeight;                 /* 自动滚到最新 */
}
function clearBattleLog(){ _battleLog=[]; var el=$("battle-log"); if(el) el.textContent=""; }
function spriteShake(who){
  var el=$(who); if(!el) return;
  el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
}
var TYPE_VFX_COL={nor:"#cbd5e1",fire:"#fb7185",water:"#38bdf8",grass:"#4ade80",elec:"#facc15",ice:"#67e8f9",fight:"#f97316",poison:"#c084fc",ground:"#d97706",flying:"#93c5fd",psychic:"#f472b6",bug:"#a3e635",rock:"#a8a29e",ghost:"#818cf8",dragon:"#6366f1",dark:"#64748b",steel:"#94a3b8",fairy:"#f9a8d4"};
function playMoveFX(moveType, atkIsSelf, dmg, effMul, isCrit){
  var vfx=$("battle-vfx"); if(!vfx) return;
  var atkEl=$(atkIsSelf?"self-sprite":"enemy-sprite");
  var defEl=$(atkIsSelf?"enemy-sprite":"self-sprite");
  if(atkEl){
    var lCls=atkIsSelf?"lunge-s":"lunge-e";
    atkEl.classList.remove("lunge-s","lunge-e"); void atkEl.offsetWidth; atkEl.classList.add(lCls);
  }
  if(defEl && dmg>0){
    defEl.classList.remove("hit-flash"); void defEl.offsetWidth; defEl.classList.add("hit-flash");
    setTimeout(function(){ if(defEl) defEl.classList.remove("hit-flash"); }, 220);
  }
  var col=TYPE_VFX_COL[moveType]||"#facc15";
  var tx=atkIsSelf?"75%":"24%", ty=atkIsSelf?"34%":"68%";
  var nodes=[];
  var ring=document.createElement("div");
  ring.className="vfx-ring";
  ring.style.cssText="left:"+tx+";top:"+ty+";--vc:"+col+";";
  vfx.appendChild(ring); nodes.push(ring);
  for(var i=0;i<6;i++){
    var ang=(i/6)*Math.PI*2 + Math.random()*0.4;
    var dist=28+Math.random()*20;
    var spk=document.createElement("div");
    spk.className="vfx-spark";
    spk.style.cssText="left:"+tx+";top:"+ty+";--vc:"+col+";--sx:"+Math.round(Math.cos(ang)*dist)+"px;--sy:"+Math.round(Math.sin(ang)*dist)+"px;";
    vfx.appendChild(spk); nodes.push(spk);
  }
  if(dmg>0){
    var pop=document.createElement("div");
    var effTag=(effMul>=2)?" 绝佳!":(effMul<1&&effMul>0?" 减弱":"");
    pop.className="vfx-dmg"+(isCrit?" crit":(effMul>=2?" eff":(effMul<1?" res":"")));
    pop.style.cssText="left:"+tx+";top:"+(atkIsSelf?"24%":"56%")+";";
    pop.textContent=(isCrit?"💥 ":"")+"-"+dmg+effTag;
    vfx.appendChild(pop); nodes.push(pop);
  }
  setTimeout(function(){ nodes.forEach(function(n){ if(n.parentNode) n.parentNode.removeChild(n); }); }, 760);
}
