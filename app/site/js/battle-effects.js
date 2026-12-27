"use strict";
/* 该单位当前能不能用某个招（挑衅/定身法/折磨/沉默/再来一次/封印） */
function moveAllowed(p,mid){
  if(!p||!mid) return true;
  var mv=MOVES[mid]; if(!mv) return true;
  if(vsGet(p,"taunt")>0 && mv.cat==="变化") return false;
  var dis=vsGet(p,"disable");
  if(dis && dis.mid===mv.name && dis.t>0) return false;
  if(vsGet(p,"torment") && p.lastMove===mv.name) return false;
  if(vsGet(p,"silence")>0 && SOUND_MOVES[mv.name]) return false;
  var enc=vsGet(p,"encore");
  if(enc && enc.t>0 && mv.name!==enc.mid){
    var hasEncPP=(p.pp&&p.pp[enc.id]>0);
    if(hasEncPP) return false;
  }
  var opp=oppFighterOf(p), imp=opp?vsGet(opp,"imprison"):null;
  if(imp && imp.indexOf(mv.name)>=0) return false;
  var _f=fxOf(mv);
  if(_f && _f.blocked) return false;
  return true;
}
/* 用不了的原因（给玩家/日志看的说明） */
function whyMoveBlocked(p,mid){
  var mv=MOVES[mid]; if(!p||!mv) return "";
  if(vsGet(p,"taunt")>0 && mv.cat==="变化") return "被挑衅中，只能使用攻击招式！";
  var dis=vsGet(p,"disable");
  if(dis && dis.mid===mv.name && dis.t>0) return "这招被定身法封住了（还剩 "+dis.t+" 回合）！";
  if(vsGet(p,"torment") && p.lastMove===mv.name) return "被无理取闹了，不能连续使用同一招！";
  if(vsGet(p,"silence")>0 && SOUND_MOVES[mv.name]) return "被地狱突刺封住了声音，无法使用这类招式！";
  var enc=vsGet(p,"encore");
  if(enc && enc.t>0 && mv.name!==enc.mid) return "被「再来一次」锁住，只能重复使出 "+enc.mid+"（还剩 "+enc.t+" 回合）！";
  var opp=oppFighterOf(p), imp=opp?vsGet(opp,"imprison"):null;
  if(imp && imp.indexOf(mv.name)>=0) return "这招被对手「封印」住了，无法使用！";
  var _f2=fxOf(mv);
  if(_f2 && _f2.blocked) return _f2.blocked;
  return "";
}
var _moveDepth=0, _activeMove=null;
function findMoveByName(name){
  if(!name) return null;
  var ks=Object.keys(MOVES);
  for(var i=0;i<ks.length;i++){ if(MOVES[ks[i]].name===name) return {id:ks[i], mv:MOVES[ks[i]]}; }
  return null;
}
function findMoveIdOnFighter(fighter, name){
  if(!name) return null;
  if(fighter){
    var mvs=(fighter.moves&&fighter.moves.length)?fighter.moves:Object.keys(fighter.pp||{});
    for(var i=0;i<mvs.length;i++){
      var id=mvs[i];
      if(MOVES[id] && MOVES[id].name===name) return {id:id, mv:MOVES[id]};
    }
  }
  return findMoveByName(name);
}
function runSubMove(mvObj, atkF, defF, atkSp, defSp, lines, extraBoost){
  if(!mvObj || _moveDepth>=2) return;
  if(extraBoost) vsSet(atkF,"helped",1);
  _moveDepth++;
  try{
    var sl=applyMove(mvObj, atkSp, defSp, atkF===selfPet());
    if(sl && sl.length) sl.forEach(function(l){ lines.push("  "+l); });
  }finally{ _moveDepth--; }
}
function _arrSwapStage(a,b,keys,lines,lbl){
  initSt(a); initSt(b);
  keys.forEach(function(k){ var t=a.st[k]; a.st[k]=b.st[k]; b.st[k]=t; });
  lines.push("🔄 交换了双方的"+lbl+"等级变化！");
}
function _arrSplitStage(a,b,keys,lines,lbl){
  initSt(a); initSt(b);
  keys.forEach(function(k){ var av=Math.round((a.st[k]+b.st[k])/2); a.st[k]=av; b.st[k]=av; });
  lines.push("⚖️ 平分了双方的"+lbl+"等级变化！");
}
function _naturePowerMoveName(){
  var reg=(typeof regionAt==="function"&&S&&S.pos)?regionAt(S.pos.x,S.pos.y):"plain";
  return {forest:"能量球",flower:"月亮之力",water:"冲浪",ocean:"水炮",volcano:"喷射火焰",snow:"冰冻光束",mine:"大地之力",desert:"地震"}[reg] || "破坏光线";
}
function applySpecialVolatile(fx,atkF,defF,atkSp,defSp,lines){
  var aN=atkSp?atkSp.name:"我方", dN=defSp?defSp.name:"对手";
  var atkIsSelf=(atkF===selfPet()), defIsSelf=(defF===selfPet());
  if(fx.endure){ vsSet(atkF,"endure",true); lines.push("🛡 "+aN+" 咬牙撑住，本回合受到致命伤害时至少留 1 HP！"); }
  if(fx.stock){
    var sk=Math.min(3,(vsGet(atkF,"stock")||0)+1);
    vsSet(atkF,"stock",sk);
    lines.push("🔋 "+aN+" 积攒了第 "+sk+" 层能量！");
  }
  if(fx.clearBind){
    var cleared=false;
    ["trapT","seed"].forEach(function(k){ if(vsGet(atkF,k)){ vsClear(atkF,k); cleared=true; } });
    if(cleared) lines.push("💨 "+aN+" 顺势挣脱了身上的束缚与寄生种子！");
  }
  if(fx.breakWalls && B && B.fld){
    var dSide=atkIsSelf?"foe":"me";
    if(fldGet(dSide,"ls")||fldGet(dSide,"rf")){ delete fldOf(dSide).ls; delete fldOf(dSide).rf; lines.push("💥 "+aN+" 击碎了对手场上的光墙与反射壁！"); }
  }
  if(fx.clearHazards && B){
    var sides=(fx.clearHazards==="all")?["me","foe"]:[atkIsSelf?"me":"foe"];
    var removed=false;
    sides.forEach(function(sd){
      var fz=fldOf(sd);
      ["spikes","sr","ts","web"].forEach(function(hk){ if(fz[hk]){ delete fz[hk]; removed=true; } });
    });
    if(removed) lines.push("🧹 清除了"+(fx.clearHazards==="all"?"场上双方":"我方场上")+"的钉子与陷阱！");
  }
  if(fx.clearTargetStages && defF){
    initSt(defF);
    STAGE_KEYS.forEach(function(k){ defF.st[k]=0; });
    lines.push("🌫️ "+dN+" 的全部能力变化被清除还原了！");
  }
  if(fx.escape){
    if(B&&B.mode==="wild"&&atkIsSelf){ vsSet(atkF,"escaped",true); lines.push("✨ "+aN+" 使用瞬间移动脱离了战斗！"); }
    else{
      var eHeal=Math.max(1,Math.round(maxHpOf(atkF)*0.25));
      var eMsg="✨ "+aN+" 闪现拉开身位！";
      if(!healBlocked(atkF)){ healFighter(atkF,eHeal,atkIsSelf); eMsg+="回复 "+eHeal+" HP，"; }
      lines.push(eMsg+addStage(atkF,"eva",1));
    }
  }
  if(fx.weather){ fldSetWeather(fx.weather.k, fx.weather.n); lines.push(fx.weather.txt); }
  if(fx.terrain){ fldSetTerrain(fx.terrain.k, fx.terrain.n); lines.push(fx.terrain.txt); }
  if(fx.gField){ fldSetGlobal(fx.gField.k, fx.gField.n); lines.push(fx.gField.txt); }
  if(fx.substitute){
    var mxS=maxHpOf(atkF), cost=Math.max(1,Math.floor(mxS*0.25)), curS=atkIsSelf?selfHp():(B?B.ehp:1);
    if(vsGet(atkF,"sub")>0) lines.push("🧸 场上已经有替身了！");
    else if(curS<=cost) lines.push("❌ HP 不足，无法制造替身……");
    else{ hurtFighter(atkF,cost,atkIsSelf); vsSet(atkF,"sub",cost); lines.push("🧸 "+aN+" 消耗 "+cost+" 点 HP 制造了替身！"); }
  }
  if(fx.haze){
    STAGE_KEYS.forEach(function(k){ if(atkF&&atkF.st) atkF.st[k]=0; if(defF&&defF.st) defF.st[k]=0; });
    lines.push("🌫️ 黑雾散开，场上双方的全部能力等级都被重置了！");
  }
  if(fx.encore){
    var lmE=defF?defF.lastMove:null, fnd=findMoveIdOnFighter(defF, lmE);
    if(fnd && defF.pp && defF.pp[fnd.id]>0){ vsSet(defF,"encore",{id:fnd.id,mid:lmE,t:fx.encore}); lines.push("👏 "+dN+" 被逼着再来一次，只能重复使用「"+lmE+"」！"); }
    else lines.push("👏 对手还没有可重复的招式，再来一次失败了……");
  }
  if(fx.destinyBond){ vsSet(atkF,"destinyBond",true); lines.push("💀 "+aN+" 进入同命状态，倒下时将拉上对手一起！"); }
  if(fx.wish){ vsSet(atkF,"wish",{t:fx.wish, amt:Math.max(1,Math.round(maxHpOf(atkF)*0.5))}); lines.push("🌠 "+aN+" 许下了祈愿，不久后将回复体力！"); }
  if(fx.aquaRing){ vsSet(atkF,"aquaRing",true); lines.push("💧 "+aN+" 身体周围缠绕起水流环！"); }
  if(fx.curse){
    var isGhost=(fighterTypes(atkF,atkSp).indexOf("ghost")>=0);
    if(isGhost){
      var cCost=Math.max(1,Math.floor(maxHpOf(atkF)*0.5)), cCur=atkIsSelf?selfHp():(B?B.ehp:1);
      if(cCur<=1) lines.push("❌ 体力过低，无法施展幽灵诅咒……");
      else{ hurtFighter(atkF,Math.min(cCur-1,cCost),atkIsSelf); vsSet(defF,"cursed",true); lines.push("👻 "+aN+" 削减自己体力，对 "+dN+" 下了幽灵诅咒！"); }
    }else{
      lines.push("🌑 "+aN+" 使出诅咒！"+[addStage(atkF,"spd",-1),addStage(atkF,"atk",1),addStage(atkF,"def",1)].join("；"));
    }
  }
  if(fx.aromatherapy){
    if(atkIsSelf){ S.party.forEach(function(q){ if(q&&q.st) q.st.status=null; }); lines.push("🌿 清新香气散开，我方全队的异常状态全部治愈了！"); }
    else{ if(atkF&&atkF.st) atkF.st.status=null; lines.push("🌿 "+aN+" 治愈了自身的异常状态！"); }
  }
  if(fx.refresh){
    if(atkF&&atkF.st&&atkF.st.status){ atkF.st.status=null; lines.push("✨ "+aN+" 焕然一新，身上的异常状态消除了！"); }
    else lines.push("✨ "+aN+" 精神更饱满了一些，"+addStage(atkF,"spd",1));
  }
  if(fx.painSplit){
    var hpA=atkIsSelf?selfHp():(B?B.ehp:1), hpD=defIsSelf?selfHp():(B?B.ehp:1);
    var avg=Math.max(1,Math.round((hpA+hpD)/2));
    var toA=Math.min(maxHpOf(atkF),avg), toD=Math.min(maxHpOf(defF),avg);
    if(atkIsSelf){ setSelfHp(toA); if(B) B.ehp=toD; } else { if(B) B.ehp=toA; setSelfHp(toD); }
    lines.push("⚖️ 分担痛楚！双方 HP 变为 "+toA+" / "+toD+"！");
  }
  if(fx.phaze){
    if(B&&B.mode==="wild"&&atkIsSelf){ vsSet(defF,"phazed",true); lines.push("💨 一阵狂风把野生的 "+dN+" 吹跑了！"); }
    else if(B&&B.mode==="trainer"&&atkIsSelf&&TB&&TB.team&&TB.idx+1<TB.team.length){
      var candIdx=[];
      for(var ciP=TB.idx+1;ciP<TB.team.length;ciP++){ if(TB.team[ciP] && TB.team[ciP].hp>0) candIdx.push(ciP); }
      if(!candIdx.length){
        if(defF&&defF.st) STAGE_KEYS.forEach(function(k){ defF.st[k]=0; });
        lines.push("💨 狂风吹散了 "+dN+" 身上的全部能力强化！");
      }else{
        var nxtJ=candIdx[ri(0,candIdx.length-1)], tmpF=TB.team[TB.idx];
        B.foe.hp=B.ehp; clearVolatilesOnSwitch(B.foe);
        TB.team[TB.idx]=TB.team[nxtJ]; TB.team[nxtJ]=tmpF;
        var nf=TB.team[TB.idx]; ensureFighter(nf);
        B.foe=nf; B.esp=byId(nf.sp); B.ehp=nf.hp; B.emax=maxHpOf(nf); B.etrait=nf.trait; B.esex=nf.sex||rollSex(nf.sp);
        B.ePP=nf.pp||buildPP(B.esp); B.eMid=null;
        var es=$("enemy-sprite"); if(es){ es.classList.toggle("shiny-sp",!!nf.shiny); es.textContent=B.esp.emoji; setAvatar(es,B.esp,"",!!nf.shiny); }
        var en=$("enemy-name"); if(en){ en.textContent=(nf.shiny?"✨ ":"")+TB.t.name+"·"+B.esp.name+" Lv."+nf.lv; en.className="rar"+clamp(B.esp.rarity,0,2); }
        var er=$("enemy-rarity"); if(er){ er.textContent=typeText(B.esp); er.className="rarity-tag rar"+clamp(B.esp.rarity,0,2); }
        lines.push("💨 狂风把对手吹下场，换上了 "+B.esp.name+"！");
        fldEntry("foe", nf, lines, false);
      }
    }else{
      if(defF&&defF.st) STAGE_KEYS.forEach(function(k){ defF.st[k]=0; });
      lines.push("💨 狂风吹散了 "+dN+" 身上的全部能力强化！");
    }
  }
  if(fx.batonPass){
    var canSwap=(atkIsSelf && B && typeof openSwap==="function" && (
      B.mode==="spar" ? !!(SPB&&SPB.b&&SPB.b.hp>0&&SPB.b!==atkF) : alivePets().some(function(x){ return x!==atkF; })
    ));
    if(canSwap){
      initSt(atkF);
      var cp={}; STAGE_KEYS.forEach(function(k){ cp[k]=atkF.st[k]||0; });
      B.passSt={st:cp, sub:vsGet(atkF,"sub")||0, aquaRing:!!vsGet(atkF,"aquaRing"), ingrain:!!vsGet(atkF,"ingrain")};
      B._batonSwap=true;
      lines.push("🔄 "+aN+" 准备接棒给下一位伙伴并传递全部强化！");
    }else{
      lines.push("🔄 没有可替换的伙伴，"+aN+" 接棒失败了……");
    }
  }
  if(fx.pivot){
    var canPiv=(atkIsSelf && B && typeof openSwap==="function" && (
      B.mode==="spar" ? !!(SPB&&SPB.b&&SPB.b.hp>0&&SPB.b!==atkF) : alivePets().some(function(x){ return x!==atkF; })
    ));
    if(canPiv && B.ehp>0){ B._pivotSwap=true; lines.push("↩️ "+aN+" 发动后准备退回替换队友！"); }
  }
  if(fx.sleepTalk){
    if(!(atkF && atkF.st && atkF.st.status && atkF.st.status.k==="sleep")){
      lines.push("💤 只有处于睡眠状态时才能使出梦话……");
    }else{
      var poolST=(movesOf(atkF)||[]).filter(function(id){
        var m=MOVES[id], fm=m?fxOf(m):null;
        return m && (!fm || (!fm.sleepTalk && !fm.charge && !fm.bide && !fm.metronome));
      });
      if(!poolST.length) lines.push("💤 找不到别的招式可以配合梦话！");
      else{
        var picked=MOVES[poolST[ri(0,poolST.length-1)]];
        lines.push("💤 "+aN+" 在睡梦中迷迷糊糊使出了「"+picked.name+"」！") ;
        runSubMove(picked, atkF, defF, atkSp, defSp, lines, false);
      }
    }
  }
  if(fx.metronome){
    var allKeys=Object.keys(MOVES).filter(function(id){ var f=fxOf(MOVES[id]); return !f||(!f.metronome&&!f.copyMove&&!f.sleepTalk&&!f.meFirst&&!f.charge&&!f.bide); });
    var chosen=MOVES[allKeys[ri(0,allKeys.length-1)]];
    lines.push("☝️ "+aN+" 摇动手指，使出了「"+chosen.name+"」！") ;
    runSubMove(chosen, atkF, defF, atkSp, defSp, lines, false);
  }
  if(fx.copyMove){
    var lmC=defF?defF.lastMove:null, cFound=findMoveByName(lmC);
    if(!cFound || (fxOf(cFound.mv)&&(fxOf(cFound.mv).copyMove||fxOf(cFound.mv).charge||fxOf(cFound.mv).bide))){
      var dp=(movesOf(defF)||[]).filter(function(id){
        var m=MOVES[id], fm=m?fxOf(m):null;
        return m&&(!fm||(!fm.copyMove&&!fm.charge&&!fm.bide));
      });
      if(dp.length) cFound={id:dp[0], mv:MOVES[dp[0]]};
      else cFound=null;
    }
    if(cFound){ lines.push("🦜 "+aN+" 模仿了「"+cFound.mv.name+"」！") ; runSubMove(cFound.mv, atkF, defF, atkSp, defSp, lines, false); }
    else lines.push("🦜 暂时没有可模仿的招式……");
  }
  if(fx.naturePower){
    var npFound=findMoveByName(_naturePowerMoveName());
    if(npFound){ lines.push("🍃 "+aN+" 借来自然之力，使出了「"+npFound.mv.name+"」！") ; runSubMove(npFound.mv, atkF, defF, atkSp, defSp, lines, false); }
  }
  if(fx.magicCoat){ vsSet(atkF,"magicCoat",true); lines.push("🪞 "+aN+" 张开了魔法反射护盾！"); }
  if(fx.magnetRise){ vsSet(atkF,"magnetRise",fx.magnetRise); lines.push("🧲 "+aN+" 借助电磁飘浮在空中（"+fx.magnetRise+" 回合内免疫地面攻击）！"); }
  if(fx.lockOn){ vsSet(atkF,"lockOn",fx.lockOn); lines.push("🎯 "+aN+" 死死锁定了 "+dN+"，下次攻击必定命中！"); }
  if(fx.laserFocus){ vsSet(atkF,"laserFocus",fx.laserFocus); lines.push("🔎 "+aN+" 磨砺了斗志，下次攻击必定击中要害！"); }
  if(fx.psychUp){ initSt(atkF); initSt(defF); STAGE_KEYS.forEach(function(k){ atkF.st[k]=(defF&&defF.st&&defF.st[k])||0; }); lines.push("👁️ "+aN+" 通过自我暗示复制了 "+dN+" 的全部能力变化！"); }
  if(fx.swapAtk) _arrSwapStage(atkF,defF,["atk","spa"],lines,"攻击/特攻");
  if(fx.swapDef) _arrSwapStage(atkF,defF,["def","spDef"],lines,"防御/特防");
  if(fx.splitAtk) _arrSplitStage(atkF,defF,["atk","spa"],lines,"攻击/特攻");
  if(fx.splitDef) _arrSplitStage(atkF,defF,["def","spDef"],lines,"防御/特防");
  if(fx.powerTrick){ var pt=!vsGet(atkF,"powerTrick"); vsSet(atkF,"powerTrick",pt); lines.push("🔁 "+aN+" 互换了自身的攻击与防御数值！"); }
  if(fx.imprison){
    var myNames=(movesOf(atkF)||[]).map(function(id){ return MOVES[id]?MOVES[id].name:null; }).filter(Boolean);
    vsSet(atkF,"imprison",myNames); lines.push("🔒 "+aN+" 封印了与自身相同的招式！");
  }
  if(fx.grudge){ vsSet(atkF,"grudge",true); lines.push("🕯️ "+aN+" 怀着怨念紧盯对手！"); }
  if(fx.spite){
    var lmSp=defF?defF.lastMove:null, sFnd=findMoveIdOnFighter(defF, lmSp);
    if(sFnd&&defF.pp&&defF.pp[sFnd.id]!==undefined){
      defF.pp[sFnd.id]=Math.max(0,defF.pp[sFnd.id]-fx.spite);
      lines.push("👻 怨恨削减了 "+dN+"「"+lmSp+"」的 "+fx.spite+" 点 PP！");
    }else lines.push("👻 对手还没出过招，怨恨未能扣减 PP……");
  }
  if(fx.psychoShift){
    if(atkF&&atkF.st&&atkF.st.status){
      var skShift=atkF.st.status.k;
      if(setStatus(defF,skShift)){ atkF.st.status=null; lines.push("✨ "+aN+" 把身上的"+STATUS_NAME[skShift]+"转移给了 "+dN+"！"); }
      else lines.push("✨ 无法将异常状态转移给 "+dN+"……");
    }else lines.push("✨ "+aN+" 自身没有异常状态，"+addStage(atkF,"spd",1));
  }
  if(fx.meanLook){ vsSet(defF,"trapped",true); lines.push("👁️ "+dN+" 被震慑盯住无法逃离！"+addStage(defF,"eva",-1)+"；"+addStage(defF,"spd",-1)); }
  if(fx.soak){ vsSet(defF,"typeOver",["water"]); lines.push("💦 "+dN+" 被泼成了纯水属性！"); }
  if(fx.gastroAcid){ vsSet(defF,"gastroAcid",1); lines.push("🧪 "+dN+" 的特性被胃液抑制失效了！"); }
  if(fx.typeShift){
    var poolT=["fire","water","grass","elec","ice","psychic","steel","dark","fairy"];
    var nt=poolT[ri(0,poolT.length-1)];
    vsSet(atkF,"typeOver",[nt]); lines.push("🎨 "+aN+" 将自身属性转变为了 "+(TYPE_NAME[nt]||nt)+"！"+addStage(atkF,"spa",1));
  }
  if(fx.restorePP && atkF && atkF.pp){
    Object.keys(atkF.pp).forEach(function(id){ if(MOVES[id]) atkF.pp[id]=Math.min(ppMaxOf(id),(atkF.pp[id]||0)+fx.restorePP); });
    lines.push("♻️ 回收利用恢复了各招式 "+fx.restorePP+" 点 PP！");
  }
}
/* ══ v57/v108：把官方附加状态施加到场上双方（攻击招与变化技共用这一处）══ */
function applyVolatile(fx,atkF,defF,atkSp,defSp,lines){
  if(!fx) return;
  var aN=atkSp?atkSp.name:"我方", dN=defSp?defSp.name:"对手";
  if(fx.flinch && Math.random()<fx.flinch){
    if(typeof abFlinchImmune==="function" && abFlinchImmune(defF)) lines.push("🛡 "+dN+" 保持专注，没有畏缩！");
    else{ vsSet(defF,"flinch",true); lines.push("😖 "+dN+" 畏缩了，下回合无法行动！"); }
  }
  if(fx.confuse && Math.random()<fx.confuse){
    if(typeof activeAb==="function" && activeAb(defF)==="own-tempo") lines.push("🛡 "+dN+" 我行我素，不会混乱！");
    else{ vsSet(defF,"confusion",ri(2,5)); lines.push("💫 "+dN+" 陷入了混乱！"); }
  }
  if(fx.taunt){
    if(typeof abTauntImmune==="function" && abTauntImmune(defF)) lines.push("🛡 "+dN+" 不为挑衅所动！");
    else{ vsSet(defF,"taunt",fx.taunt); lines.push("😤 "+dN+" 被挑衅了（"+fx.taunt+" 回合内只能使用攻击招式）！"); }
  }
  if(fx.disable){
    if(defF && defF.lastMove){ vsSet(defF,"disable",{mid:defF.lastMove,t:fx.disable}); lines.push("⏳ "+dN+" 的「"+defF.lastMove+"」被定身法封住了！"); }
    else lines.push("⏳ 对手还没出过招，定身法失败了……");
  }
  if(fx.seed){ vsSet(defF,"seed",true); lines.push("🌱 "+dN+" 被种下了寄生种子！"); }
  if(fx.trap){ vsSet(defF,"trapT",ri(4,5)); lines.push("🌀 "+dN+" 被束缚住了，无法脱身！"); }
  if(fx.ingrain){ vsSet(atkF,"ingrain",true); lines.push("🌿 "+aN+" 把根扎进了地面！"); }
  if(fx.nightmare){ vsSet(defF,"nightmare",true); lines.push("😱 "+dN+" 被恶梦缠上了！"); }
  if(fx.healBlock){ vsSet(defF,"healBlock",fx.healBlock); lines.push("🚫 "+dN+" 的回复被封锁了！"); }
  if(fx.torment){ vsSet(defF,"torment",true); lines.push("😠 "+dN+" 被无理取闹了（不能连续使用同一招）！"); }
  if(fx.yawn){ vsSet(defF,"yawn",2); lines.push("🥱 "+dN+" 打了个哈欠……"); }
  if(fx.perish){ vsSet(defF,"perish",3); vsSet(atkF,"perish",3); lines.push("🎵 灭亡之歌响起了（3 回合后场上的宝可梦都会倒下）……"); }
  if(fx.noImmune){ vsSet(atkF,"noImmune",fx.noImmune+1); lines.push("👁 "+aN+" 看穿了对手的属性！"); }
  if(fx.protect){
    var _ps=vsGet(atkF,"protectStreak")||0;
    var _pOk=(_ps===0) || (Math.random() < 1/Math.pow(2,_ps));
    if(_pOk){ vsSet(atkF,"protect",true); vsSet(atkF,"protectStreak",_ps+1); lines.push("🛡 "+aN+" 撑起了保护罩！"); }
    else{ vsSet(atkF,"protectStreak",0); lines.push("🛡 连续使用保护失败了……"); }
  }
  if(fx.mist){ vsSet(atkF,"mist",fx.mist); lines.push("🌫 白雾笼罩了 "+aN+"，能力不会再被降低了！"); }
  if(fx.teamHeal){
    var _th=Math.max(1,Math.round(maxHpOf(atkF)*fx.teamHeal));
    if(atkF===selfPet()){
      S.party.forEach(function(q){ if(q.hp>0 && !healBlocked(q)) q.hp=Math.min(maxHpOf(q),q.hp+_th); });
      lines.push("✨ 我方全队各回复了 "+_th+" 点 HP！");
    }else if(B && B.mode==="trainer" && TB && TB.team){
      var _nextT=null;
      for(var _ti=TB.idx+1;_ti<TB.team.length;_ti++){ if(TB.team[_ti] && TB.team[_ti].hp>0){ _nextT=TB.team[_ti]; break; } }
      if(_nextT){ _nextT.hp=Math.min(maxHpOf(_nextT), _nextT.hp+_th); lines.push("✨ "+aN+" 把治愈之愿传给了后备伙伴！"); }
      else lines.push("✨ 后备没有可回复的伙伴……");
    }else if(!healBlocked(atkF)){
      healFighter(atkF,_th,false);
      lines.push("✨ "+aN+" 回复了 "+_th+" 点 HP！");
    }
  }
  if(fx.selfFaint){
    lines.push("💫 "+aN+" 耗尽了全部力量，倒下了！");
    if(atkF===selfPet()) setSelfHp(0); else if(B) B.ehp=0;
  }
  if(fx.selfSleep){
    var _trnR=fldTerrain(), _sgR=(atkF===selfPet()?fldGet("me","sg"):fldGet("foe","sg"));
    if(_sgR || _trnR==="misty" || _trnR==="elec"){
      lines.push("🚫 当前场地或神秘守护阻止了睡眠，睡觉失败了……");
    }else{
      if(atkF.st) atkF.st.status=null;
      if(setStatus(atkF,"sleep")){
        if(!healBlocked(atkF)){
          if(atkF===selfPet()) setSelfHp(maxHpOf(atkF)); else if(B) B.ehp=B.emax;
          lines.push("💤 "+aN+" 沉沉睡去，回复了全部体力！");
        }else{
          lines.push("💤 "+aN+" 沉沉睡去（回复被封锁，没能回血）！");
        }
      }
    }
  }
  if(fx.field){
    var side=(atkF===selfPet())?"me":"foe";
    fldSet(side,fx.field.k,fx.field.n);
    lines.push(fx.field.txt);
  }
  if(fx.hazard){
    var side2=(atkF===selfPet())?"foe":"me";
    var h=fldOf(side2), hk=fx.hazard.k;
    var hCap={spikes:3,ts:2,sr:1,web:1}[hk]||1;
    if((h[hk]||0)>=hCap) lines.push("⚠️ 对手场上的该陷阱已经堆到上限了！");
    else{ h[hk]=(h[hk]||0)+1; lines.push(fx.hazard.txt+(hCap>1?("（第 "+h[hk]+" 层）"):"")); }
  }
  if(fx.bellyDrum){
    var cur=(atkF===selfPet())?selfHp():B.ehp;
    var mx2=maxHpOf(atkF), bCost=Math.max(1,Math.floor(mx2*0.5));
    if(cur<=bCost){ lines.push("❌ HP 不足一半，腹鼓失败了……"); }
    else{
      if(atkF===selfPet()) setSelfHp(cur-bCost); else B.ehp=Math.max(1,cur-bCost);
      initSt(atkF); atkF.st.atk=6;
      lines.push("🥁 "+aN+" 鼓起了肚子！损失 "+bCost+" HP，攻击拉满至 +6！");
    }
  }
  if(fx.embargo){ vsSet(defF,"embargo",fx.embargo); lines.push("🚫 "+dN+" 被查封了，"+fx.embargo+" 回合内无法使用道具与回复！"); }
  if(fx.silence){ vsSet(defF,"silence",fx.silence); lines.push("🔇 "+dN+" 被地狱突刺封住了声音，"+fx.silence+" 回合内无法使用声音类招式！"); }
  if(fx.telekinesis){ vsSet(defF,"tk",fx.telekinesis); lines.push("🔮 "+dN+" 浮到了空中（"+fx.telekinesis+" 回合内我方招式必中）！"); }
  if(fx.breakAir){
    if(vsGet(defF,"air") || vsGet(defF,"subInvuln")==="air"){ vsClear(defF,"air"); vsClear(defF,"subInvuln"); lines.push("💥 "+dN+" 被击落了，从空中摔了下来！"); }
    if(vsGet(defF,"charging")){ var _c=vsGet(defF,"charging"); vsClear(defF,"charging"); vsClear(defF,"chargingMid"); lines.push("💥 "+dN+" 正在蓄力的「"+_c+"」被打断了！"); }
  }
  if(fx.triStatus && Math.random()<fx.triStatus){
    var _k=["burn","para","freeze"][ri(0,2)];
    if(setStatus(defF,_k)) lines.push("✨ 三重攻击的追加效果： "+dN+" 陷入了"+STATUS_NAME[_k]+"状态！");
  }
  if(fx.transform){
    var _isSelfT=(atkF===selfPet()), _tgSp=_isSelfT?B.esp:leadSp(), _me=_isSelfT?selfPet():B.foe, _foeF=_isSelfT?B.foe:selfPet();
    if(_tgSp && _me){
      var _oldMax=maxHpOf(_me), _oldHp=_isSelfT?selfHp():B.ehp;
      if(!vsGet(_me,"origSp")){
        vsSet(_me,"origSp",_me.sp); vsSet(_me,"origMoves",(_me.moves||[]).slice());
        vsSet(_me,"origAb",_me.ability||null);
        var _opp={}; Object.keys(_me.pp||{}).forEach(function(k){ _opp[k]=_me.pp[k]; });
        vsSet(_me,"origPP",_opp);
      }
      _me.sp=_tgSp.id;
      if(_foeF && _foeF.ability) vsSet(_me,"abOver",_foeF.ability);
      var _srcMoves=(_foeF && _foeF.moves && _foeF.moves.length) ? _foeF.moves : (_tgSp.moves||[]);
      if(_srcMoves.length){ _me.moves=_srcMoves.slice(0,SKILL_SLOTS); } else { _me.moves=[]; }
      ensureMoves(_me);
      _me.pp={}; _me.moves.forEach(function(id){ if(MOVES[id]) _me.pp[id]=Math.min(5, ppMaxOf(id)); });
      var _hpKeep=clamp(_oldHp, 1, maxHpOf(_me));
      if(_isSelfT){ B.sPP=_me.pp; setSelfHp(_hpKeep); }
      else{ B.ePP=_me.pp; B.esp=byId(_me.sp); B.emax=maxHpOf(_me); B.ehp=clamp(_oldHp, 1, B.emax); }
      initSt(_me); initSt(defF);
      STAGE_KEYS.forEach(function(k){ _me.st[k]=(defF&&defF.st&&defF.st[k])||0; });
      var _newSp=byId(_me.sp);
      if(_isSelfT){
        var _ss=$("self-sprite"); if(_ss){ _ss.textContent=_newSp.emoji; setAvatar(_ss,_newSp,"",!!_me.shiny); }
        var _sn=$("self-name"); if(_sn) _sn.textContent=(_me.shiny?"✨ ":"")+trOf(_me.trait).name+"·"+_newSp.name+(_me.sex?sexMeta(_me.sex).sym:"")+" Lv."+_me.lv;
        var _st=$("self-type"); if(_st){ _st.textContent=typeText(_newSp); _st.className=typeClass(_newSp); }
      }else{
        var _es=$("enemy-sprite"); if(_es){ _es.textContent=_newSp.emoji; setAvatar(_es,_newSp,"",!!_me.shiny); }
        var _en=$("enemy-name"); if(_en) _en.textContent=(_me.shiny?"✨ ":"")+(B.mode==="trainer"&&TB?TB.t.name+"·":"")+_newSp.name+" Lv."+(_me.lv||1);
        var _er=$("enemy-rarity"); if(_er){ _er.textContent=typeText(_newSp); _er.className="rarity-tag rar"+clamp(_newSp.rarity,0,2); }
      }
      lines.push("🎭 "+aN+" 变身成了 "+_newSp.name+"！");
    }
  }
  if(fx.swapStages){
    initSt(atkF); initSt(defF);
    STAGE_KEYS.forEach(function(k){ var t=atkF.st[k]; atkF.st[k]=defF.st[k]; defF.st[k]=t; });
    lines.push("🔄 双方的能力变化被交换了！");
  }
  if(fx.acuRandom){
    var k2=STAGE_KEYS[ri(0,STAGE_KEYS.length-1)];
    lines.push("👆 点中了 "+aN+" 的"+stLabel(k2)+"！"+addStage(atkF,k2,2));
  }
  if(fx.helping){ vsSet(atkF,"helped",1); lines.push("🤝 "+aN+" 得到了帮助，下次攻击更猛！"); }
  if(fx.meFirst){
    var lm=defF?defF.lastMove:null, mfFound=findMoveByName(lm);
    if(mfFound && !(fxOf(mfFound.mv)&&(fxOf(mfFound.mv).meFirst||fxOf(mfFound.mv).charge||fxOf(mfFound.mv).bide))){
      lines.push("⏩ "+aN+" 抢先一步模仿「"+lm+"」（伤害 ×1.5）！");
      runSubMove(mfFound.mv, atkF, defF, atkSp, defSp, lines, true);
    }else{
      vsSet(atkF,"helped",1);
      lines.push("⏩ 对手尚未出招，"+aN+" 积蓄抢先势能！"+addStage(atkF,"spd",1));
    }
  }
  applySpecialVolatile(fx,atkF,defF,atkSp,defSp,lines);
}
/* 回合开始：异常状态结算，返回是否还能行动 */
function tickBoard(p,label,lines,isSelf){
  initSt(p);
  var stt=p.st.status, ok=true;
  var noInd=(typeof abBlocksIndirectDmg==="function")&&abBlocksIndirectDmg(p);
  var _isDown=function(){ return isSelf ? (selfHp()<=0) : (B && B.ehp<=0); };
  var _clearLocks=function(){ vsClear(p,"charging"); vsClear(p,"chargingMid"); vsClear(p,"air"); vsClear(p,"subInvuln"); vsClear(p,"biding"); vsClear(p,"bideMid"); };
  if(typeof abCheckTruant==="function" && !abCheckTruant(p,lines)) ok=false;
  if(vsGet(p,"flinch")){ vsClear(p,"flinch"); lines.push("😖 "+label+" 畏缩了，吓得无法行动！"); ok=false; }
  if(stt){
    if(stt.k==="poison"){
      if(typeof abPoisonHeal==="function" && abPoisonHeal(p) && !healBlocked(p)){
        var ph=healFighter(p,Math.max(1,Math.floor(maxHpOf(p)/8)),isSelf);
        abLog(lines,p,"poison-heal","中毒反而回复了 "+ph+" HP！");
      }else if(!noInd){
        var d1=Math.max(2,Math.round(maxHpOf(p)*0.06));
        if(isSelf) setSelfHp(selfHp()-d1); else B.ehp=Math.max(0,B.ehp-d1);
        lines.push("🟣 "+label+" 受到中毒侵蚀，损失 "+d1+" 点 HP！");
        if(_isDown()) return false;
      }
    }else if(stt.k==="burn"){
      if(!noInd){
        var d2=Math.max(2,Math.round(maxHpOf(p)*0.07));
        if(isSelf) setSelfHp(selfHp()-d2); else B.ehp=Math.max(0,B.ehp-d2);
        lines.push("🔥 "+label+" 被灼烧折磨，损失 "+d2+" 点 HP！");
        if(_isDown()) return false;
      }
    }else if(stt.k==="sleep"){
      var isST=(_activeMove && ((fxOf(_activeMove)&&fxOf(_activeMove).sleepTalk) || _activeMove.name==="打鼾"));
      stt.t--;
      if(stt.t<=0 || Math.random()<0.5){ p.st.status=null; lines.push("💤 "+label+" 睡醒了，精神抖擞！"); }
      else if(isST){ lines.push("💤 "+label+" 在睡梦中使出「"+_activeMove.name+"」！"); }
      else{ ok=false; lines.push("💤 "+label+" 还在呼呼大睡……"); }
    }else if(stt.k==="freeze"){
      stt.t--;
      if(stt.t<=0 || Math.random()<0.55){ p.st.status=null; lines.push("❄️ "+label+" 抖掉了身上的冰壳，解冻了！"); }
      else{ ok=false; lines.push("❄️ "+label+" 被冻住了，动弹不得！"); }
    }else if(stt.k==="para"){
      if(Math.random()<0.35){ ok=false; lines.push("⚡ "+label+" 身体麻痹，僵在原地！"); }
    }
    if(p.st.status && stt.k!=="sleep" && stt.k!=="freeze"){
      p.st.status.t--;
      if(p.st.status.t<=0){ lines.push("✨ "+label+" 身上的"+STATUS_NAME[p.st.status.k]+"状态消退了。"); p.st.status=null; }
    }
  }
  if(ok && vsGet(p,"confusion")>0){
    var cf=vsGet(p,"confusion")-1; vsSet(p,"confusion",cf);
    if(cf<=0){ vsClear(p,"confusion"); lines.push("💫 "+label+" 从混乱中清醒过来了。"); }
    else if(Math.random()<0.33){
      var cd=Math.max(1,Math.round(maxHpOf(p)*0.08));
      hurtFighter(p,cd,isSelf);
      lines.push("💫 "+label+" 在混乱中打伤了自己！损失 "+cd+" 点 HP！");
      ok=false;
      if(_isDown()) return false;
    }
  }
  if(vsGet(p,"seed") && !noInd){
    var sd=Math.max(1,Math.round(maxHpOf(p)*0.125));
    hurtFighter(p,sd,isSelf);
    var _drainer=isSelf?(B?B.foe:null):selfPet();
    var _dAlive=isSelf?(B&&B.ehp>0):(selfHp()>0);
    if(_dAlive && !healBlocked(_drainer)){
      if(isSelf){ if(B) B.ehp=Math.min(B.emax,B.ehp+sd); } else { setSelfHp(selfHp()+sd); }
      lines.push("🌱 寄生种子吸取了 "+label+" 的 "+sd+" 点 HP！");
    }else{
      lines.push("🌱 寄生种子侵蚀了 "+label+" 的 "+sd+" 点 HP！");
    }
    if(_isDown()) return false;
  }
  if(vsGet(p,"trapT")>0){
    var tt=vsGet(p,"trapT")-1; vsSet(p,"trapT",tt);
    var td=Math.max(1,Math.round(maxHpOf(p)*0.125));
    if(!noInd) hurtFighter(p,td,isSelf);
    if(tt<=0){ vsClear(p,"trapT"); lines.push("🌀 "+label+" 挣脱了束缚！"); }
    else if(!noInd) lines.push("🌀 "+label+" 受到束缚伤害 "+td+" 点！");
    if(_isDown()) return false;
  }
  if(vsGet(p,"ingrain") && !healBlocked(p)){
    var ig=Math.max(1,Math.round(maxHpOf(p)*0.0625));
    healFighter(p,ig,isSelf);
    lines.push("🌿 扎根让 "+label+" 回复了 "+ig+" 点 HP！");
  }
  if(vsGet(p,"nightmare") && !noInd && p.st.status && p.st.status.k==="sleep"){
    var nm=Math.max(1,Math.round(maxHpOf(p)*0.25));
    hurtFighter(p,nm,isSelf);
    lines.push("😱 恶梦折磨着 "+label+"，损失 "+nm+" 点 HP！");
    if(_isDown()) return false;
  }
  if(vsGet(p,"yawn")>0){
    var yv=vsGet(p,"yawn")-1; vsSet(p,"yawn",yv);
    if(yv<=0){ vsClear(p,"yawn"); if(setStatus(p,"sleep")){ lines.push("💤 "+label+" 被哈欠传染，睡着了！"); ok=false; } }
    else lines.push("🥱 "+label+" 昏昏欲睡……");
  }
  if(vsGet(p,"perish")>0){
    var pv=vsGet(p,"perish")-1; vsSet(p,"perish",pv);
    if(pv<=0){
      vsClear(p,"perish");
      if(isSelf) setSelfHp(0); else if(B) B.ehp=0;
      lines.push("🎵 灭亡之歌的终章响起，"+label+" 倒下了！");
      return false;
    } else lines.push("🎵 灭亡之歌倒数 "+pv+"……");
  }
  if(vsGet(p,"aquaRing") && !healBlocked(p)){
    var ar=Math.max(1,Math.round(maxHpOf(p)*0.0625));
    healFighter(p,ar,isSelf);
    lines.push("💧 水流环让 "+label+" 回复了 "+ar+" 点 HP！");
  }
  if(vsGet(p,"cursed") && !noInd){
    var cd2=Math.max(1,Math.round(maxHpOf(p)*0.25));
    hurtFighter(p,cd2,isSelf);
    lines.push("👻 "+label+" 受到幽灵诅咒折磨，损失 "+cd2+" 点 HP！");
    if(_isDown()) return false;
  }
  var _wsh=vsGet(p,"wish");
  if(_wsh){
    _wsh.t--;
    if(_wsh.t<=0){
      vsClear(p,"wish");
      if(!healBlocked(p)){ healFighter(p,_wsh.amt,isSelf); lines.push("🌠 祈愿实现了！"+label+" 回复了 "+_wsh.amt+" 点 HP！"); }
    }
  }
  ["taunt","healBlock","noImmune","silence","tk","mist","embargo","lockOn","laserFocus","magnetRise"].forEach(function(k){
    var v=vsGet(p,k);
    if(v>0){ v--; if(v<=0) vsClear(p,k); else vsSet(p,k,v); }
  });
  var _enc=vsGet(p,"encore");
  if(_enc && _enc.t>0){ _enc.t--; if(_enc.t<=0){ vsClear(p,"encore"); lines.push("👏 "+label+" 的再来一次结束了。"); } }
  var _dis=vsGet(p,"disable");
  if(_dis && _dis.t>0){ _dis.t--; if(_dis.t<=0){ vsClear(p,"disable"); lines.push("⏳ "+label+" 的定身法解除了。"); } }
  if(_isDown()) ok=false;
  if(!ok) _clearLocks();
  return ok;
}
function endBoardTurn(p,lines){
  initSt(p);
  var w=(typeof abWeatherActive==="function")?abWeatherActive():fldWeather(), t=fldTerrain();
  if(w==="sand"||w==="hail"){
    [{f:selfPet(),sp:leadSp(),s:true,lbl:"你的"},{f:B?B.foe:null,sp:B?B.esp:null,s:false,lbl:"对手的"}].forEach(function(u){
      if(!u.f||!u.sp) return;
      var cur=u.s?selfHp():(B?B.ehp:0); if(cur<=0) return;
      var ts=fighterTypes(u.f,u.sp);
      var imm=(typeof abBlocksWeatherDmg==="function"&&abBlocksWeatherDmg(u.f))||((w==="sand")?(ts.indexOf("rock")>=0||ts.indexOf("ground")>=0||ts.indexOf("steel")>=0):(ts.indexOf("ice")>=0));
      if(!imm){
        var chp=Math.max(1,Math.round(maxHpOf(u.f)*0.06));
        hurtFighter(u.f,chp,u.s);
        if(lines) lines.push((w==="sand"?"🏜️ 沙暴":"🧊 冰雹")+"刮伤了"+u.lbl+" "+u.sp.name+"（-"+chp+"）！");
      }
    });
  }
  if(t==="grass"){
    [{f:selfPet(),sp:leadSp(),s:true,lbl:"你的"},{f:B?B.foe:null,sp:B?B.esp:null,s:false,lbl:"对手的"}].forEach(function(u){
      if(!u.f||!u.sp||healBlocked(u.f)) return;
      var cur=u.s?selfHp():(B?B.ehp:0); if(cur<=0) return;
      var ghp=Math.max(1,Math.round(maxHpOf(u.f)*0.06));
      healFighter(u.f,ghp,u.s);
      if(lines) lines.push("🌿 青草场地为"+u.lbl+" "+u.sp.name+" 回复了 "+ghp+" 点 HP！");
    });
  }
  [{f:selfPet(),sp:leadSp(),s:true,lbl:"你的"},{f:B?B.foe:null,sp:B?B.esp:null,s:false,lbl:"对手的"}].forEach(function(u){
    if(!u.f||!u.sp||u.f.held!=="leftovers"||healBlocked(u.f)) return;
    var cur=u.s?selfHp():(B?B.ehp:0), mx=u.s?maxHpOf(u.f):(B?B.emax:1);
    if(cur<=0 || cur>=mx) return;
    var lhp=Math.max(1,Math.floor(mx/16));
    healFighter(u.f,lhp,u.s);
    if(lines) lines.push("🍎 "+u.lbl+" "+u.sp.name+" 的剩饭回复了 "+lhp+" 点 HP！");
  });
  if(typeof abOnTurnEnd==="function"){
    var meE=selfPet(), foeE=B?B.foe:null;
    if(meE) abOnTurnEnd(meE,foeE,true,lines);
    if(foeE) abOnTurnEnd(foeE,meE,false,lines);
  }
  fldTick();
}
function statusChips(p){
  if(!p) return [];
  initSt(p);
  var out=[];
  if(p.st.status) out.push({t:STATUS_ICON[p.st.status.k]+STATUS_NAME[p.st.status.k],c:"c-ail"});
  STAGE_KEYS.forEach(function(k){
    var v=p.st[k], label=stLabel(k);
    if(v>0) out.push({t:label+"↑"+v,c:"c-buff"});
    else if(v<0) out.push({t:label+"↓"+(-v),c:"c-debuff"});
  });
  return out;
}

/* ── 野生遇敌：先弹「战斗 / 绕开」选择 ── */
var pendEnc=null;
var _WILD_POOL_CACHE={};
function _wildPoolOf(wKey, reg, flyOnly){
  var k=wKey+":"+reg+(flyOnly?":fly":":all");
  if(!_WILD_POOL_CACHE[k]){
    _WILD_POOL_CACHE[k]=SPECIES.filter(function(s){ return speciesWorld(s)===wKey && wildOk(s,reg) && (!flyOnly || s.fly); });
  }
  return _WILD_POOL_CACHE[k];
}
function _rollWildCandidates(wk, reg, area, topLv, flyOnly){
  var featSet={}, i;
  var feats=(area&&area.featured)?area.featured:[];
  for(i=0;i<feats.length;i++) featSet[feats[i]]=1;
  var legList=(area&&area.legendaries!==undefined)?area.legendaries:null;
  var allowLegs=Array.isArray(legList)?legList:null;
  var legSet={};
  if(allowLegs) for(i=0;i<allowLegs.length;i++) legSet[allowLegs[i]]=1;
  var out=[];
  for(i=0;i<SPECIES.length;i++){
    var s=SPECIES[i];
    if(speciesWorld(s)!==wk || s.varOf) continue;
    if(s.rarity===2){
      if(allowLegs){ if(!legSet[s.id]) continue; }
      else{ if(!s.habitat || s.habitat.indexOf(reg)<0) continue; }
      if(flyOnly && !s.fly) continue;
      out.push({sp:s, w:RARITY_W[2]});
      continue;
    }
    var isFeat=!!featSet[s.id];
    var inHab=!!(s.habitat && s.habitat.indexOf(reg)>=0);
    if(!isFeat && !inHab) continue;
    if(flyOnly && !s.fly) continue;
    if(!wildLvRange(s, area, topLv)) continue;
    out.push({sp:s, w:RARITY_W[s.rarity]*(isFeat?3.5:1)});
  }
  return out;
}
function rollEnemy(){
  var wk=curWorldKey();
  var reg=regionAt(S.pos.x,S.pos.y);
  var area=areaAt(S.pos.x,S.pos.y);
  var _top=wildBaseLv(), _tgt=wildTargetRange(area,_top);
  var wantFly=Math.random()<(SKY_RATE[reg]||0);
  var cands=wantFly ? _rollWildCandidates(wk,reg,area,_top,true) : [];
  if(!cands.length) cands=_rollWildCandidates(wk,reg,area,_top,false);
  if(!cands.length){
    SPECIES.forEach(function(s){
      if(speciesWorld(s)===wk && !s.varOf && s.rarity<2 && !!wildLvRange(s,area,_top)){
        cands.push({sp:s, w:RARITY_W[s.rarity]});
      }
    });
  }
  if(!cands.length){
    SPECIES.forEach(function(s){
      if(speciesWorld(s)===wk && !s.varOf && s.rarity<2) cands.push({sp:s, w:RARITY_W[s.rarity]});
    });
  }
  if(!cands.length){
    SPECIES.forEach(function(s){ if(!s.varOf) cands.push({sp:s, w:RARITY_W[s.rarity]}); });
  }
  var _fogP=(typeof fogExploredPct==="function") ? fogExploredPct(wk) : 0;
  if(_fogP>=50){
    cands=cands.map(function(c){ return {sp:c.sp, w:c.sp.rarity>=1?(c.w*1.25):c.w}; });
  }
  var total=0, i;
  for(i=0;i<cands.length;i++) total+=cands[i].w;
  var r=Math.random()*total;
  for(i=0;i<cands.length;i++){
    r-=cands[i].w;
    if(r<=0) break;
  }
  var sp=cands[clamp(i,0,cands.length-1)].sp;
  var shRate=(_fogP>=80)?(SHINY_RATE*2):SHINY_RATE;
  var isSh=(Math.random()<shRate)?1:0;
  var isNew=!(S && S.discovered && sp && S.discovered[sp.id]);
  /* v32：见过就算解锁 */
  if(S && sp && sp.id){ S.discovered[sp.id]=1; if(isSh) markShinyDex(sp.id); }
  var _rng2=wildLvRange(sp,area,_top)||_tgt;
  var _lv2=clamp(ri(_rng2[0],_rng2[1]),1,100);
  var _hp2=Math.max(1, Math.round(maxHpAt(sp,_lv2,!!isSh)*(0.9+Math.random()*0.2)));
  var _encOut={sp:sp,hp:_hp2,lv:_lv2,trait:randTrait(),sex:rollSex(sp.id),areaName:area.name,shiny:isSh,isNew:isNew};
  return (typeof abRollWildMod==="function")?abRollWildMod(_encOut):_encOut;
}
