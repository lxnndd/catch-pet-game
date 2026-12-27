"use strict";
function useItemNow(itemId, onRefresh){
  var def=itemDef(itemId); if(!def) return;
  if(B){ toast("战斗中无法使用背包道具"); return; }
  S.items=S.items||{};
  if((S.items[itemId]||0)<=0){ toast("没有剩余的 "+def.name); return; }
  if(def.target==="pet"){ openItemTarget(itemId, onRefresh); return; }
  if(itemId==="repel"){
    S.items[itemId]--; S.repelSteps=(S.repelSteps||0)+30;
    save(); updateHUD(); if(typeof onRefresh==="function") onRefresh();
    toast("🧴 喷上驱虫喷雾，"+S.repelSteps+" 步内不遇野怪");
    return;
  }
  if(itemId==="elixir"){
    var all=S.party.concat(S.box);
    var need=all.some(function(p){ return p.hp<maxHpOf(p)||ppLow(p)||(p.st&&p.st.status); });
    if(!need){ toast("全队状态本来就是满的，省着用吧！"); return; }
    all.forEach(function(p){ p.hp=maxHpOf(p); clearStatus(p); healPP(p); });
    S.items[itemId]--; save(); updateHUD(); if(typeof onRefresh==="function") onRefresh();
    toast("💊 全队活力剂生效：全员满血 + PP 全满！");
    return;
  }
  if(itemId==="amulet"){
    S.items[itemId]--; S.amuletBattles=(S.amuletBattles||0)+10;
    save(); updateHUD(); if(typeof onRefresh==="function") onRefresh();
    toast("🍀 招财护符生效，未来 "+S.amuletBattles+" 场战斗金币 ×1.5！");
    return;
  }
  if(itemId==="exp_charm"){
    S.items[itemId]--; S.expCharmBattles=(S.expCharmBattles||0)+10;
    save(); updateHUD(); if(typeof onRefresh==="function") onRefresh();
    toast("🥚 幸运蛋护符生效，未来 "+S.expCharmBattles+" 场战斗全队经验 ×2！");
  }
}
function totalHeldBagCount(){
  var n=0;
  if(typeof HELD_KEYS!=="undefined" && S && S.held){
    HELD_KEYS.forEach(function(hk){ n+=(S.held[hk]||0); });
  }
  return n;
}
function openHeldItemEquipPicker(hk){
  if(B){ toast("战斗中无法更换携带道具"); return; }
  var hd=heldDef(hk); if(!hd) return;
  var cnt=(S&&S.held&&S.held[hk])||0;
  if(cnt<=0){ toast("背包里没有 "+hd.name); return; }
  $("item-use-title").textContent=hd.ico+" 装备 "+hd.name+"（余 "+cnt+"）";
  var body=$("item-use-body"); body.textContent="";
  if(!S.party.length){
    var emp=document.createElement("p"); emp.className="dex-note"; emp.textContent="暂无随身伙伴";
    body.appendChild(emp);
  }
  S.party.forEach(function(p){
    var lbl=(p.held===hk)?"已装备":(p.held?"替换":"装备");
    var btn=miniBtn(lbl, p.held===hk?"gray":"gold", function(){
      S.held=S.held||{};
      if((S.held[hk]||0)<=0) return;
      S.held[hk]--;
      if(p.held && HELD_ITEMS[p.held]) S.held[p.held]=(S.held[p.held]||0)+1;
      p.held=hk; save(); updateHUD();
      $("panel-item-use").classList.add("hidden");
      toast(hd.ico+" 已给 "+byId(p.sp).name+" 装备 "+hd.name);
    });
    if(p.held===hk) btn.disabled=true;
    body.appendChild(petRowEl(p, [btn], true));
  });
  $("panel-item-use").classList.remove("hidden");
}
function renderPartyDock(){
  var list=$("party-dock-list"), cntEl=$("dock-party-cnt"), bdgEl=$("dock-party-badge");
  var cntTxt=(S&&S.party?S.party.length:0)+"/"+PARTY_MAX;
  if(cntEl) cntEl.textContent=cntTxt;
  if(bdgEl) bdgEl.textContent=cntTxt;
  if(!list || !S) return;
  list.textContent="";
  if(!S.party.length){
    var emp=document.createElement("p"); emp.className="dex-note"; emp.textContent="暂无随身伙伴";
    list.appendChild(emp);
    return;
  }
  S.party.forEach(function(p){
    var sp=byId(p.sp); if(!sp) return;
    var isSh=!!p.shiny, isLead=(S.lead===p.uid), mx=maxHpOf(p), r=clamp(p.hp/Math.max(1,mx),0,1);
    var card=document.createElement("div");
    card.className="dp-card"+(isLead?" is-lead":"")+(p.hp<=0?" is-faint":"");
    card.title=isLead?"当前首发（点击查看详情）":(p.hp>0?"点击切换为首发":"点击查看详情");
    card.addEventListener("click",function(){
      if(!B && S.lead!==p.uid && p.hp>0){
        S.lead=p.uid; save(); updateHUD(); draw();
        toast("⭐ 已切换首发："+sp.name);
      }else{
        openPetInfo(p);
      }
    });
    var main=document.createElement("div"); main.className="dp-main";
    var ava=document.createElement("div"); ava.className="dp-ava"; ava.textContent=sp.emoji; setAvatar(ava,sp,"",isSh);
    if(isLead){
      var stDot=document.createElement("span"); stDot.className="star-dot"; stDot.textContent="⭐";
      ava.appendChild(stDot);
    }
    var info=document.createElement("div"); info.className="dp-info";
    var top=document.createElement("div"); top.className="dp-top";
    var nm=document.createElement("span"); nm.className="dp-name"; nm.textContent=(isSh?"✨ ":"")+sp.name;
    var lvp=document.createElement("span"); lvp.className="pr-lv"; lvp.textContent="Lv."+p.lv;
    top.appendChild(nm); top.appendChild(lvp); top.appendChild(makeSexPill(p.sex));
    if(p.held && HELD_ITEMS[p.held]){
      var hIco=document.createElement("span"); hIco.textContent=HELD_ITEMS[p.held].ico; hIco.title=HELD_ITEMS[p.held].name;
      top.appendChild(hIco);
    }
    info.appendChild(top);
    var hpRow=document.createElement("div"); hpRow.className="dp-hp-row";
    var hpB=document.createElement("div"); hpB.className="dp-hpbar";
    var hpFill=document.createElement("i"); hpFill.style.width=Math.round(r*100)+"%";
    hpFill.style.background=(r<=0.25?"#e2554f":r<=0.55?"#efb135":"#49b665");
    hpB.appendChild(hpFill);
    var hpTxt=document.createElement("span"); hpTxt.textContent=p.hp+"/"+mx;
    hpRow.appendChild(hpB); hpRow.appendChild(hpTxt);
    info.appendChild(hpRow);
    var needExp=expNeed(p.lv,sp), curExp=p.exp||0, expR=(p.lv>=100)?1:clamp(curExp/Math.max(1,needExp),0,1);
    var eBar=document.createElement("div"); eBar.className="pr-expbar";
    var eFill=document.createElement("i"); eFill.style.width=Math.round(expR*100)+"%";
    eBar.appendChild(eFill); info.appendChild(eBar);
    var eTxt=document.createElement("div"); eTxt.className="pr-exptxt";
    var expS=document.createElement("span"); expS.textContent=(p.lv>=100)?"满级":("EXP "+curExp+"/"+needExp);
    eTxt.appendChild(expS);
    var evoInf=nextEvoInfo(p), nlNode=nextLearnNodeOf(p);
    if(evoInf){
      var evS=document.createElement("span"); evS.className="pr-next evo";
      evS.textContent=(evoInf.branch&&evoInf.ready)?"🌟可进化":("✨Lv."+evoInf.lv+"进");
      eTxt.appendChild(evS);
    }else if(nlNode){
      var lrS=document.createElement("span"); lrS.className="pr-next";
      lrS.textContent="📘Lv."+nlNode+"学";
      eTxt.appendChild(lrS);
    }
    info.appendChild(eTxt);
    main.appendChild(ava); main.appendChild(info); card.appendChild(main);
    var acts=document.createElement("div"); acts.className="dp-acts";
    var bInfo=document.createElement("button"); bInfo.type="button"; bInfo.className="dp-btn dp-info-btn"; bInfo.textContent="🔍 详情";
    bInfo.addEventListener("click",function(e){ e.stopPropagation(); openPetInfo(p); });
    acts.appendChild(bInfo);
    if(!B && isBranchEvoReady(p)){
      var bEv=document.createElement("button"); bEv.type="button"; bEv.className="dp-btn gold"; bEv.textContent="✨ 进化";
      bEv.addEventListener("click",function(e){ e.stopPropagation(); openBranchEvoDialog(p, true); });
      acts.appendChild(bEv);
    }
    if(!B && p.lv<100 && hasAnyCandy()){
      var bCd=document.createElement("button"); bCd.type="button"; bCd.className="dp-btn gold"; bCd.textContent="🍬 喂糖";
      bCd.addEventListener("click",function(e){ e.stopPropagation(); openPetCandyPicker(p); });
      acts.appendChild(bCd);
    }
    if(!B && (p.hp<mx || ppLow(p))){
      var bHl=document.createElement("button"); bHl.type="button"; bHl.className="dp-btn"; bHl.textContent="💊 回血";
      bHl.addEventListener("click",function(e){ e.stopPropagation(); quickHeal(p); });
      acts.appendChild(bHl);
    }
    card.appendChild(acts);
    list.appendChild(card);
  });
}
function renderBagDock(){
  var list=$("bag-dock-list"), cntEl=$("dock-bag-cnt"), bdgEl=$("dock-bag-badge");
  var tot=totalBagCount()+totalHeldBagCount();
  if(cntEl) cntEl.textContent=String(tot);
  if(bdgEl) bdgEl.textContent=String(tot);
  if(!list || !S) return;
  list.textContent="";
  var any=false;
  ITEMS_DEF.forEach(function(it){
    var cnt=(S.items&&S.items[it.id])||0;
    if(cnt<=0) return;
    any=true;
    var row=document.createElement("div"); row.className="db-row";
    var ic=document.createElement("span"); ic.className="db-ico"; ic.textContent=it.ico;
    var mt=document.createElement("span"); mt.className="db-meta";
    mt.innerHTML="<b>"+it.name+" ×"+cnt+"</b><small>"+it.desc+"</small>";
    var ub=document.createElement("button"); ub.type="button"; ub.className="db-use"; ub.textContent="使用";
    ub.addEventListener("click",function(){ useItemNow(it.id, renderSideDocks); });
    row.appendChild(ic); row.appendChild(mt); row.appendChild(ub);
    list.appendChild(row);
  });
  var hasHeld=false;
  if(typeof HELD_KEYS!=="undefined" && S.held){
    HELD_KEYS.forEach(function(hk){
      var cnt=(S.held[hk]||0);
      if(cnt<=0) return;
      if(!hasHeld){
        hasHeld=true;
        var sec=document.createElement("div"); sec.className="db-sec"; sec.textContent="携带道具";
        list.appendChild(sec);
      }
      any=true;
      var hd=HELD_ITEMS[hk];
      var row=document.createElement("div"); row.className="db-row";
      var ic=document.createElement("span"); ic.className="db-ico"; ic.textContent=hd.ico;
      var mt=document.createElement("span"); mt.className="db-meta";
      mt.innerHTML="<b>"+hd.name+" ×"+cnt+"</b><small>"+hd.desc+"</small>";
      var eb=document.createElement("button"); eb.type="button"; eb.className="db-use"; eb.textContent="装备";
      eb.addEventListener("click",function(){ openHeldItemEquipPicker(hk); });
      row.appendChild(ic); row.appendChild(mt); row.appendChild(eb);
      list.appendChild(row);
    });
  }
  if(!any){
    var emp=document.createElement("p"); emp.className="dex-note"; emp.textContent="暂无道具";
    list.appendChild(emp);
  }
}
function renderSideDocks(){
  if(!S) return;
  renderPartyDock();
  renderBagDock();
}
function openParty(){ setSideDock("party", true, false); renderSideDocks(); }
function setPartyTab(t){ setSideDock(t==="bag"?"bag":"party", true, false); renderSideDocks(); }
/* 医院治疗全免费（护士台）· v16 起连 PP 一起回满 */
function healPP(p){
  if(!p) return;
  var sp=byId(p.sp);
  if(!sp) return;
  /* v30 修：原来这里是 `syncPP(p); return;` —— 一旦 PP 状态"看起来不同步"（进化/学新招/旧档），
     治疗只同步结构就返回了，玩家看到的仍是旧的剩余 PP（"治了但 PP 没回"）。
     正确做法是同步完继续往下补满。 */
  if(!p.pp || p.ppSp!==p.sp || Object.keys(p.pp).length!==p.moves.length){ syncPP(p); }
  p.moves.forEach(function(id){ if(MOVES[id]) p.pp[id]=MOVES[id].pp; });   /* 每个招式都补满 */
  p.ppSp=p.sp;
}
function ppLow(p){
  var sp=byId(p.sp);
  if(!sp||!p.pp||p.ppSp!==p.sp) return true;
  return movesOf(p).some(function(id){ return (p.pp[id]||0)<ppMaxOf(id); });
}
function treatOne(p){
  var sp=byId(p.sp);
  if(p.hp>=maxHpOf(p) && !ppLow(p) && !(p.st&&p.st.status)){ toast(sp.name+" 满血、PP 也满着呢～"); return; }
  p.hp=maxHpOf(p); if(p.st) p.st.status=null; healPP(p);
  save(); updateHUD();
  if($("panel-hosp") && !$("panel-hosp").classList.contains("hidden")) openHospital();
  else if($("panel-home") && !$("panel-home").classList.contains("hidden")) openHome();
  renderSideDocks();
  toast("🏥 "+sp.name+" 免费治愈，满血 + PP 全满出院！");
}
/* 队伍面板快捷回血：花钱，图个省事（v16 起也回 PP） */
function quickHeal(p){
  var sp=byId(p.sp);
  if(p.hp>=maxHpOf(p) && !ppLow(p)){ toast(sp.name+" 满血着呢～"); return; }
  if(S.coins<QUICK_HEAL_PRICE){ toast("金币不够，"+(p.hp<=0?"救回":"快捷回血")+"要 🪙"+QUICK_HEAL_PRICE+"，去医院免费治疗吧！"); return; }
    S.coins-=QUICK_HEAL_PRICE; p.hp=maxHpOf(p);
  if(p.st) p.st.status=null;
  healPP(p);
  save(); updateHUD();
  if($("panel-hosp") && !$("panel-hosp").classList.contains("hidden")) openHospital();
  else if($("panel-home") && !$("panel-home").classList.contains("hidden")) openHome();
  else renderSideDocks();
  if($("panel-petinfo") && !$("panel-petinfo").classList.contains("hidden")) openPetInfo(p);
  toast("💊 花 🪙"+QUICK_HEAL_PRICE+" 给 "+sp.name+" 灌了瓶活力饮料！");
}
var _EVO_SRC_MAP=null;
function evoSrcOf(id){
  if(!_EVO_SRC_MAP){
    _EVO_SRC_MAP={};
    Object.keys(EVO).forEach(function(k){
      var e=EVO[k]; if(!e) return;
      var arr=Array.isArray(e.to)?e.to:[e.to];
      var b=byId(k);
      if(b) arr.forEach(function(t){ _EVO_SRC_MAP[t]={name:b.name, lv:e.lv, branch:arr.length>1}; });
    });
  }
  return _EVO_SRC_MAP[id]||null;
}
/* v17 图鉴：宝可梦 + 洛克两方数据，按来源分页，每页 DEX_PAGE_SIZE 条（帕鲁已整体移除） */
var DEX_PAGE_SIZE=60, DEX_PAGE=0;
/* ══ v43c：图鉴筛选改成「减法式」开关 ══
   默认「全部」——所有属性都在；点某个属性 = **排除**它（按钮变暗 + 划线）；再点 = 加回来。
   DEX_EXCLUDE 记录被排除的属性，空对象即全部显示。 */
var DEX_EXCLUDE={};
var DEX_QUERY="";
var DEX_OWN_FLT="all";
var DEX_SRC_FLT="all";
var DEX_SRC_NAME={pk:"宝可梦",kz:"洛克王国"};
function dexSourceOf(sp){ return sp.pk?"pk":(sp.kz?"kz":"?"); }
function dexList(){
  var q=(DEX_QUERY||"").trim().toLowerCase();
  return SPECIES.filter(function(sp){
    if(DEX_EXCLUDE[sp.type]) return false;
    if(sp.type2 && DEX_EXCLUDE[sp.type2]) return false;
    if(DEX_SRC_FLT!=="all" && dexSourceOf(sp)!==DEX_SRC_FLT) return false;
    var got=!!(S && S.discovered && S.discovered[sp.id]);
    var gotSh=!!(S && S.shinyDex && S.shinyDex[sp.id]);
    if(DEX_OWN_FLT==="got" && !got) return false;
    if(DEX_OWN_FLT==="miss" && got) return false;
    if(DEX_OWN_FLT==="shiny" && !gotSh) return false;
    if(q && (!got || sp.name.toLowerCase().indexOf(q)<0)) return false;
    return true;
  });
}
function openDexDetail(sp){
  if(!sp) return;
  var got=!!S.discovered[sp.id], gotSh=!!(S.shinyDex&&S.shinyDex[sp.id]), shView=false;
  $("petinfo-title").textContent=(got?sp.name:"？？？")+" · 图鉴";
  var body=$("petinfo-body"); body.textContent="";
  var head=document.createElement("div"); head.className="pi-hero"+(gotSh?" shiny-hero":"");
  var face=document.createElement("div"); face.className="pi-ava";
  if(!got) face.style.filter="brightness(0) opacity(.68)";
  face.textContent=sp.emoji; setAvatar(face,sp,"",gotSh);
  if(gotSh) shView=true;
  var meta=document.createElement("div"); meta.className="pi-meta";
  var tr=document.createElement("div"); tr.className="pi-title-row";
  var nm=document.createElement("b"); nm.textContent=got?sp.name:"？？？";
  var srp=document.createElement("span"); srp.className="pr-lv"; srp.textContent=DEX_SRC_NAME[dexSourceOf(sp)]||"";
  tr.appendChild(nm); tr.appendChild(srp);
  var bg=document.createElement("div"); bg.className="pi-badges";
  if(got){
    appendTypePills(bg, sp);
    var rrp=document.createElement("span"); rrp.className="pi-pill"; rrp.textContent=RARITY_NAME[clamp(sp.rarity,0,2)];
    var owp=document.createElement("span"); owp.className="pi-pill lead"; owp.textContent="持有 ×"+ownedCount(sp.id);
    bg.appendChild(rrp); bg.appendChild(owp);
    if(gotSh){
      var shpD=document.createElement("span"); shpD.className="pr-shiny"; shpD.textContent="✨ 已录闪光";
      var shTgl=miniBtn("✨ 原色对比","",function(){
        shView=!shView;
        head.className="pi-hero"+(shView?" shiny-hero":"");
        setAvatar(face,sp,"",shView);
        shTgl.textContent=shView?"🎨 看原色":"✨ 看闪光";
      });
      shTgl.textContent="🎨 看原色";
      bg.appendChild(shpD); bg.appendChild(shTgl);
    }
  }else{
    var unk=document.createElement("span"); unk.className="pi-pill"; unk.textContent="未遭遇";
    bg.appendChild(unk);
  }
  meta.appendChild(tr); meta.appendChild(bg);
  head.appendChild(face); head.appendChild(meta);
  body.appendChild(head);

  var rows=[];
  var _sw=speciesWorld(sp), _swObj=WORLD_DATA[_sw];
  if(_swObj) rows.push(["🌍 地区", _swObj.name+"（第 "+_swObj.gen+" 世代）"]);
  var hab=(sp.habitat||[]).map(function(r){ return REGION_NAME[r]||r; });
  rows.push(["📍 地形", hab.length?hab.join(" · "):"未知"]);
  if(_sw==="kanto"){
    if(sp.rarity===2){
      var legSpots=KANTO_AREAS.filter(function(a){ return (a.legendaries||[]).indexOf(sp.id)>=0; });
      rows.push(["📍 定点", legSpots.length?legSpots.map(function(a){ return a.name+" Lv.70~100"; }).join("、"):"暂无定点"]);
    }else{
      var featSpots=KANTO_AREAS.filter(function(a){ return (a.featured||[]).indexOf(sp.id)>=0; });
      if(featSpots.length) rows.push(["📍 地标", featSpots.map(function(a){ return a.name+" Lv."+a.lv[0]+"~"+a.lv[1]; }).join("、")]);
    }
  }
  rows.push(["🎯 捕获", catchProbLine(sp)]);
  if(got){
    var where=[];
    (sp.habitat||[]).forEach(function(r){
      var sg=stageLvRange(sp,r);
      if(sg) where.push(REGION_NAME[r]+" Lv."+sg[0]+"~"+sg[1]);
    });
    if(where.length) rows.push(["⚔️ 出没等级", where.join("；")]);
    if(sp.ride) rows.push(["🪄 骑乘", {fly:"🕊 飞行",water:"🌊 水上",land:"🐎 陆地"}[sp.ride]||"可骑乘"]);
    var ev=EVO[sp.id];
    if(ev){
      var tos=(typeof ev.to==="string")?[ev.to]:ev.to;
      rows.push(["🧬 进化为", tos.map(function(t){ return (byId(t)?byId(t).name:t)+" Lv."+((typeof ev.lv==="number"&&ev.lv>0)?ev.lv:32); }).join(" / ") ]);
    }
    var src2=evoSrcOf(sp.id);
    if(src2) rows.push(["🧬 进化自", src2.name+" Lv."+src2.lv+(src2.branch?"（分支）":"")]);
  }
  var kv=document.createElement("div"); kv.className="pi-kv-list";
  rows.forEach(function(r){
    var line=document.createElement("div"); line.className="pi-kv";
    var k=document.createElement("span"); k.textContent=r[0];
    var v=document.createElement("b"); v.textContent=r[1];
    line.appendChild(k); line.appendChild(v); kv.appendChild(line);
  });
  body.appendChild(kv);

  if(got){
    var bStats=[
      {lbl:"HP", v:hpBaseOf(sp), col:"#49b665"},
      {lbl:"攻击", v:statOf(sp,"a"), col:"#e77341"},
      {lbl:"防御", v:statOf(sp,"d"), col:"#4d9be6"},
      {lbl:"特攻", v:statOf(sp,"spa"), col:"#b66ce2"},
      {lbl:"特防", v:statOf(sp,"spd"), col:"#3fb39e"},
      {lbl:"速度", v:statOf(sp,"s"), col:"#e8b533"}
    ];
    var stList=document.createElement("div"); stList.className="pi-stats";
    bStats.forEach(function(sd){
      var row=document.createElement("div"); row.className="pi-stat-row";
      row.style.gridTemplateColumns="54px 38px 1fr";
      var lbl=document.createElement("span"); lbl.className="pi-stat-lbl"; lbl.textContent=sd.lbl;
      var val=document.createElement("span"); val.className="pi-stat-val"; val.textContent=String(sd.v);
      var trk=document.createElement("div"); trk.className="pi-stat-bar";
      var fill=document.createElement("i"); fill.style.width=clamp(Math.round(sd.v/200*100),6,100)+"%"; fill.style.background=sd.col;
      trk.appendChild(fill);
      row.appendChild(lbl); row.appendChild(val); row.appendChild(trk);
      stList.appendChild(row);
    });
    body.appendChild(stList);

    if(typeof speciesAbPool==="function"){
      var _abPool=speciesAbPool(sp.id);
      var abBox=document.createElement("div"); abBox.className="pi-ab-box";
      var abHd=document.createElement("div"); abHd.className="pi-ab-head";
      var abT=document.createElement("b"); abT.textContent="✨ 特性";
      abHd.appendChild(abT);
      _abPool.r.forEach(function(sl){
        var sp1=document.createElement("span"); sp1.className="pi-ab-pill"; sp1.textContent=abName(sl);
        sp1.title=abDesc(sl); abHd.appendChild(sp1);
      });
      if(_abPool.h){
        var sph=document.createElement("span"); sph.className="pi-ab-pill ha"; sph.textContent=abName(_abPool.h)+" · 梦特";
        sph.title=abDesc(_abPool.h); abHd.appendChild(sph);
      }
      abBox.appendChild(abHd);
      var dLines=_abPool.r.map(function(sl){ return abName(sl)+"："+abDesc(sl); });
      if(_abPool.h) dLines.push("梦特 "+abName(_abPool.h)+"："+abDesc(_abPool.h));
      var abD=document.createElement("div"); abD.className="pi-ab-desc"; abD.textContent=dLines.join(" / ");
      abBox.appendChild(abD);
      body.appendChild(abBox);
    }

    var mh=document.createElement("div"); mh.className="pi-sec-head";
    var mhb=document.createElement("b"); mhb.textContent="📖 技能池";
    mh.appendChild(mhb); body.appendChild(mh);
    ["p0","p15","p25","p35","p45","p55","p65"].forEach(function(pk){
      var lst=(sp.pools&&sp.pools[pk])?sp.pools[pk]:[];
      if(!lst.length) return;
      var h=document.createElement("p"); h.className="dex-note"; h.style.margin="6px 0 4px";
      h.textContent=(pk==="p0"?"初始":("Lv."+pk.slice(1)));
      body.appendChild(h);
      var mg=document.createElement("div"); mg.className="pi-move-grid";
      lst.forEach(function(id){
        var c=makeMoveCard(id);
        if(c) mg.appendChild(c);
      });
      body.appendChild(mg);
    });
  }
  $("panel-petinfo").classList.remove("hidden");
}
function renderDexGridOnly(own){
  var grid=$("dex-grid"); grid.textContent="";
  var list=dexList();
  var total=list.length, pages=Math.max(1,Math.ceil(total/DEX_PAGE_SIZE));
  if(DEX_PAGE>=pages) DEX_PAGE=pages-1;
  if(DEX_PAGE<0) DEX_PAGE=0;
  if(!list.length){
    var empty=document.createElement("p"); empty.className="dex-note"; empty.style.gridColumn="1/-1";
    empty.textContent="没有匹配的精灵"; grid.appendChild(empty);
  }
  list.slice(DEX_PAGE*DEX_PAGE_SIZE,(DEX_PAGE+1)*DEX_PAGE_SIZE).forEach(function(sp){
    var got=!!S.discovered[sp.id], gotSh=!!(S.shinyDex&&S.shinyDex[sp.id]);
    var card=document.createElement("div");
    card.className="dex-card"+(got?"":" sil");
    if(gotSh){
      var dcSh=document.createElement("span"); dcSh.className="dc-shiny"; dcSh.textContent="✨";
      card.appendChild(dcSh);
    }
    var cnt=got?ownedCount(sp.id):0;
    if(cnt>0){
      var oc=document.createElement("span"); oc.className="dc-own"; oc.textContent="×"+cnt;
      card.appendChild(oc);
    }
    var face=document.createElement("div"); face.className="face"; face.textContent=sp.emoji; setAvatar(face, sp, "", gotSh && DEX_OWN_FLT==="shiny");
    var nm=document.createElement("div"); nm.className="nm"; nm.textContent=got?sp.name:"？？？";
    card.appendChild(face); card.appendChild(nm);
    if(got){
      var tp=document.createElement("div"); tp.className="dc-types";
      appendTypePills(tp, sp);
      card.appendChild(tp);
    }else if(sp.varOf){
      var badge=document.createElement("div"); badge.className="meta"; badge.textContent=sp.varOf+"亚种";
      card.appendChild(badge);
    }
    card.style.cursor="pointer";
    card.addEventListener("click",function(){ openDexDetail(sp); });
    grid.appendChild(card);
  });
  var bar=document.createElement("div"); bar.className="dex-pager";
  bar.style.cssText="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;padding:8px 0;";
  var prev=document.createElement("button"); prev.className="btn-sm btn-ghost"; prev.textContent="‹ 上一页";
  prev.disabled=(DEX_PAGE<=0); prev.addEventListener("click",function(){ DEX_PAGE--; renderDexGridOnly(own); });
  var next=document.createElement("button"); next.className="btn-sm btn-ghost"; next.textContent="下一页 ›";
  next.disabled=(DEX_PAGE>=pages-1); next.addEventListener("click",function(){ DEX_PAGE++; renderDexGridOnly(own); });
  var info=document.createElement("span"); info.className="dex-note";
  info.textContent="第 "+(DEX_PAGE+1)+" / "+pages+" 页 · 共 "+total+" 项";
  bar.appendChild(prev); bar.appendChild(info); bar.appendChild(next);
  grid.appendChild(bar);
}
var dexTab="list";
function setDexTab(t){
  dexTab=(t==="mile")?"mile":"list";
  if($("tab-dex-list")) $("tab-dex-list").className="tab-btn"+(dexTab==="list"?" on":"");
  if($("tab-dex-mile")) $("tab-dex-mile").className="tab-btn"+(dexTab==="mile"?" on":"");
  openDex();
}
function dexDiscoveredCount(){
  if(!S || !S.discovered) return 0;
  var n=0;
  SPECIES.forEach(function(sp){ if(S.discovered[sp.id]) n++; });
  return n;
}
function dexOwnedCount(){
  return dexDiscoveredCount();
}
function unclaimedDexCount(){
  if(!S) return 0;
  var own=dexOwnedCount(), cl=S.dexClaimed||{}, c=0;
  for(var i=0;i<DEX_MILESTONES.length;i++){
    if(own>=DEX_MILESTONES[i].n && !cl[DEX_MILESTONES[i].n]) c++;
  }
  return c;
}
function grantDexMilestone(m){
  if(!S||!m) return null;
  S.dexClaimed=S.dexClaimed||{};
  if(S.dexClaimed[m.n]) return null;
  S.dexClaimed[m.n]=1;
  var parts=[];
  if(m.tokens){ S.tokens=(S.tokens||0)+m.tokens; parts.push("🎟️×"+m.tokens); }
  if(m.balls){
    S.balls=padBalls(S.balls);
    Object.keys(m.balls).forEach(function(bi){
      var idx=Number(bi), cnt=m.balls[bi], b=BALLS[idx];
      if(b && cnt>0){ S.balls[idx]=(S.balls[idx]||0)+cnt; parts.push(b.emoji+b.name+"×"+cnt); }
    });
  }
  if(m.items){
    S.items=S.items||{};
    Object.keys(m.items).forEach(function(iid){
      var cnt=m.items[iid], it=itemDef(iid);
      if(cnt>0){ S.items[iid]=(S.items[iid]||0)+cnt; parts.push((it?(it.ico+it.name):iid)+"×"+cnt); }
    });
  }
  return parts;
}
function claimDexMilestone(n){
  var m=null;
  for(var i=0;i<DEX_MILESTONES.length;i++) if(DEX_MILESTONES[i].n===n){ m=DEX_MILESTONES[i]; break; }
  if(!m) return;
  if(dexOwnedCount()<m.n){ toast("图鉴还差 "+(m.n-dexOwnedCount())+" 只"); return; }
  var got=grantDexMilestone(m);
  if(!got) return;
  jingle(); save(); updateHUD(); openDex();
  toast("🎁 领取图鉴 "+m.n+" 奖励："+got.join(" "));
}
function claimAllDexMilestones(){
  var own=dexOwnedCount(), gotAny=0;
  DEX_MILESTONES.forEach(function(m){ if(own>=m.n && grantDexMilestone(m)) gotAny++; });
  if(!gotAny) return;
  jingle(); save(); updateHUD(); openDex();
  toast("🎁 已一次领取 "+gotAny+" 档图鉴里程碑奖励！");
}
function renderDexMilestones(own){
  var box=$("dex-mile-box"); if(!box) return;
  box.textContent="";
  var unc=unclaimedDexCount();
  var hd=document.createElement("div"); hd.className="mile-head";
  var hb=document.createElement("b"); hb.textContent="📖 当前已收录 "+own+" / "+SPECIES.length+" 只";
  hd.appendChild(hb);
  if(unc>0){
    hd.appendChild(miniBtn("🎁 一键全领 ("+unc+")","gold",claimAllDexMilestones));
  }
  box.appendChild(hd);
  var cl=S.dexClaimed||{};
  DEX_MILESTONES.forEach(function(m){
    var claimed=!!cl[m.n], ready=(own>=m.n && !claimed);
    var card=document.createElement("div");
    card.className="mile-card"+(claimed?" done":(ready?" ready":""));
    var info=document.createElement("div"); info.className="mile-info";
    var ttl=document.createElement("b");
    ttl.textContent="图鉴达到 "+m.n+" 只"+(claimed?" ✔ 已领":(ready?" 🎉 可领取":"（差 "+(m.n-own)+" 只）"));
    info.appendChild(ttl);
    var rw=document.createElement("div"); rw.className="mile-rewards";
    if(m.tokens){
      var p1=document.createElement("span"); p1.className="mile-pill"; p1.textContent="🎟️ 游戏币×"+m.tokens; rw.appendChild(p1);
    }
    if(m.balls){
      Object.keys(m.balls).forEach(function(bi){
        var b=BALLS[Number(bi)]; if(!b) return;
        var p2=document.createElement("span"); p2.className="mile-pill"; p2.textContent=b.emoji+b.name+"×"+m.balls[bi]; rw.appendChild(p2);
      });
    }
    if(m.items){
      Object.keys(m.items).forEach(function(iid){
        var it=itemDef(iid);
        var p3=document.createElement("span"); p3.className="mile-pill"; p3.textContent=(it?(it.ico+it.name):iid)+"×"+m.items[iid]; rw.appendChild(p3);
      });
    }
    info.appendChild(rw);
    card.appendChild(info);
    var btn=miniBtn(claimed?"已领取":(ready?"🎁 领取":"未达成"), ready?"gold":(claimed?"gray":"gray"), function(){ claimDexMilestone(m.n); });
    if(!ready) btn.disabled=true;
    card.appendChild(btn);
    box.appendChild(card);
  });
}
function openDex(page){
  if(typeof page==="number" && isFinite(page)) DEX_PAGE=page;
  else if(page!==undefined && typeof page!=="number") DEX_PAGE=DEX_PAGE||0;
  var own=0;
  SPECIES.forEach(function(sp){ if(S.discovered[sp.id]) own++; });
  var unc=unclaimedDexCount();
  if($("tab-dex-list")) $("tab-dex-list").className="tab-btn"+(dexTab==="list"?" on":"");
  if($("tab-dex-mile")){
    $("tab-dex-mile").className="tab-btn"+(dexTab==="mile"?" on":"");
    $("tab-dex-mile").textContent=unc>0?("🎁 里程碑 ("+unc+")"):"🎁 里程碑领奖";
  }
  var tb=$("dex-toolbar"), gd=$("dex-grid"), mb=$("dex-mile-box");
  if(dexTab==="mile"){
    if(tb) tb.classList.add("hidden");
    if(gd) gd.classList.add("hidden");
    if(mb){ mb.classList.remove("hidden"); renderDexMilestones(own); }
    var shCnt0=Object.keys(S.shinyDex||{}).length;
    $("dex-count").textContent="（"+own+"/"+SPECIES.length+(shCnt0?(" · ✨"+shCnt0):"")+"）";
    $("panel-dex").classList.remove("hidden");
    return;
  }
  if(tb) tb.classList.remove("hidden");
  if(gd) gd.classList.remove("hidden");
  if(mb) mb.classList.add("hidden");
  if(tb){
    tb.textContent="";
    var sRow=document.createElement("div"); sRow.className="dex-search-row";
    var inp=document.createElement("input"); inp.className="dex-search"; inp.type="search";
    inp.placeholder="搜索已发现精灵名称…"; inp.value=DEX_QUERY;
    inp.addEventListener("input",function(){ DEX_QUERY=inp.value; DEX_PAGE=0; renderDexGridOnly(own); });
    var ownTabs=document.createElement("div"); ownTabs.className="dex-own-tabs";
    [["all","全部"],["got","已获"],["miss","未获"],["shiny","✨闪光"]].forEach(function(it){
      var b=document.createElement("button");
      b.className="btn-sm"+(DEX_OWN_FLT===it[0]?" on":"");
      b.textContent=it[1];
      b.addEventListener("click",function(){ DEX_OWN_FLT=it[0]; DEX_PAGE=0; openDex(0); });
      ownTabs.appendChild(b);
    });
    sRow.appendChild(inp); sRow.appendChild(ownTabs);
    tb.appendChild(sRow);

    var srcRow=document.createElement("div"); srcRow.className="dex-own-tabs";
    [["all","全来源"],["pk","宝可梦"],["kz","洛克王国"]].forEach(function(it){
      var sb=document.createElement("button");
      sb.className="btn-sm"+(DEX_SRC_FLT===it[0]?" on":"");
      sb.textContent=it[1];
      sb.addEventListener("click",function(){ DEX_SRC_FLT=it[0]; DEX_PAGE=0; openDex(0); });
      srcRow.appendChild(sb);
    });
    tb.appendChild(srcRow);

    var fltRow=document.createElement("div"); fltRow.className="dex-flt-row";
    var _exN=Object.keys(DEX_EXCLUDE).length;
    var _all=document.createElement("button");
    _all.className="btn-sm"+(_exN?"":" on");
    _all.textContent=_exN?("全属性（"+_exN+"已排除）"):"全属性（点属性排除）";
    _all.addEventListener("click",function(){ DEX_EXCLUDE={}; DEX_PAGE=0; openDex(0); });
    fltRow.appendChild(_all);
    if(!openDex._typeCnt){
      openDex._typeCnt={};
      Object.keys(TYPE_NAME).forEach(function(k){ openDex._typeCnt[k]=0; });
      SPECIES.forEach(function(x){
        if(x.type && openDex._typeCnt[x.type]!==undefined) openDex._typeCnt[x.type]++;
        if(x.type2 && x.type2!==x.type && openDex._typeCnt[x.type2]!==undefined) openDex._typeCnt[x.type2]++;
      });
    }
    Object.keys(TYPE_NAME).forEach(function(k){
      var n=openDex._typeCnt[k]||0;
      var b=document.createElement("button");
      b.className="btn-sm dex-flt"+(DEX_EXCLUDE[k]?" off":"");
      b.style.borderLeftColor="var(--t-"+k+")";
      b.textContent=TYPE_NAME[k]+" "+n;
      b.setAttribute("data-type", k);
      b.setAttribute("data-excluded", DEX_EXCLUDE[k]?"1":"0");
      b.addEventListener("click",function(){
        if(DEX_EXCLUDE[k]) delete DEX_EXCLUDE[k]; else DEX_EXCLUDE[k]=1;
        DEX_PAGE=0; openDex(0);
      });
      fltRow.appendChild(b);
    });
    tb.appendChild(fltRow);
  }
  renderDexGridOnly(own);
  var shCnt=Object.keys(S.shinyDex||{}).length;
  $("dex-count").textContent="（"+own+"/"+SPECIES.length+(shCnt?(" · ✨"+shCnt):"")+"）";
  $("dex-grid").style.cssText="max-height:52vh;overflow:auto;padding-right:2px;";
  $("panel-dex").classList.remove("hidden");
}
var shopTab="balls", slotBet=20, slotBusy=false, slotReels=["🍒","⚡","7️⃣"], slotMsg="";
var SLOT_SYMS=[
  {sym:"🍒", w:38, mult:2.5},
  {sym:"⚪", w:26, mult:4},
  {sym:"⚡", w:18, mult:8},
  {sym:"🐉", w:11, mult:12},
  {sym:"7️⃣", w:7,  mult:25}
];
