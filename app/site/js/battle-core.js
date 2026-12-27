"use strict";
function playBallThrowAnim(ball, outcome, onDone){
  var vfx=$("battle-vfx"), foeEl=$("enemy-sprite");
  if(!vfx){ if(onDone) onDone(); return; }
  vfx.textContent="";
  var pb=document.createElement("div");
  pb.className="pball pb-"+(ball&&ball.id?ball.id:"std")+" throw";
  vfx.appendChild(pb);
  beep(540,.06);
  setTimeout(function(){
    if(!B) return;
    if(foeEl) foeEl.classList.add("absorbing");
    var ring=document.createElement("div");
    ring.className="vfx-ring";
    ring.style.cssText="left:75%;top:38%;--vc:#fde047;";
    vfx.appendChild(ring);
    setTimeout(function(){ if(ring.parentNode) ring.parentNode.removeChild(ring); }, 460);
    pb.classList.remove("throw");
    pb.style.left="75%"; pb.style.top="44%";
    beep(720,.07);
    if(outcome==="boom"){
      setTimeout(function(){
        if(!B) return;
        pb.classList.add("wobble");
        setTimeout(function(){
          if(foeEl) foeEl.classList.remove("absorbing");
          var ex=document.createElement("div");
          ex.className="vfx-ring"; ex.style.cssText="left:75%;top:44%;--vc:#ef4444;";
          vfx.appendChild(ex);
          if(pb.parentNode) pb.parentNode.removeChild(pb);
          setTimeout(function(){ if(ex.parentNode) ex.parentNode.removeChild(ex); if(onDone) onDone(); }, btMs(260));
        }, btMs(280));
      }, btMs(160));
      return;
    }
    var shakes=(outcome==="catch")?(ball&&ball.guaranteed?1:3):2;
    var step=0;
    function nextShake(){
      if(!B){ return; }
      if(step>=shakes){
        if(outcome==="catch"){
          pb.classList.add("caught");
          for(var si=0;si<5;si++){
            var a=(si/5)*Math.PI*2-Math.PI/2;
            var st=document.createElement("div");
            st.className="vfx-spark";
            st.style.cssText="left:75%;top:44%;--vc:#fde047;--sx:"+Math.round(Math.cos(a)*34)+"px;--sy:"+Math.round(Math.sin(a)*34)+"px;";
            vfx.appendChild(st);
          }
          setTimeout(function(){ if(onDone) onDone(); }, btMs(340));
        }else{
          if(foeEl) foeEl.classList.remove("absorbing");
          if(pb.parentNode) pb.parentNode.removeChild(pb);
          if(onDone) onDone();
        }
        return;
      }
      step++;
      pb.classList.remove("wobble"); void pb.offsetWidth; pb.classList.add("wobble");
      beep(460,.05);
      setTimeout(nextShake, btMs(360));
    }
    setTimeout(nextShake, btMs(220));
  }, btMs(410));
}
function renderMoveRow(){
  var row=$("move-row"); row.textContent="";
  var pet=selfPet(); if(!pet) return;
  var lockMid=vsGet(pet,"chargingMid")||vsGet(pet,"bideMid")||null;
  var anyUsable=false;
  movesOf(pet).forEach(function(mid,idx){
    var mv=MOVES[mid]; if(!mv) return;
    var btn=document.createElement("button");
    btn.className="move-btn mv-type-"+(mv.type||"nor");
    if(idx===0) btn.setAttribute("data-primary-action","true");
    var tag=document.createElement("span");
    tag.className="type-tag"+(mv.type!=="nor"?" t-"+mv.type:"");
    tag.textContent=TYPE_NAME[mv.type];
    var lab=document.createElement("span");
    lab.textContent=mv.name;
    var sm=document.createElement("small");
    var effT=(fldGlobal("ionDeluge")>0 && mv.type==="nor")?"elec":mv.type;
    if(typeof abMoveTypeMod==="function") effT=abMoveTypeMod(pet,mv,effT).type;
    var edge=effBattle(effT,B.esp,B.foe);
    var edgeTxt = (mv.cat==="变化") ? " · 🔮变化技" : (edge>1.2?" · ✅克它":(edge===0?" · ⛔无效":(edge<1?" · ⛔抵抗":"")));
    sm.textContent=B.sPP[mid]<=0?"PP 用尽":((mv.power?("威力 "+mv.power):"变化技")+(mv.cat?(" · "+mv.cat):"")+" · PP "+B.sPP[mid]+"/"+ppMaxOf(mid)+edgeTxt);
    var hk=document.createElement("span"); hk.className="mv-hk"; hk.textContent=String(idx+1);
    btn.appendChild(tag); btn.appendChild(lab); btn.appendChild(sm); btn.appendChild(hk);
    var blockedMove = lockMid ? (mid!==lockMid) : (B.sPP[mid]<=0 || !moveAllowed(pet,mid));
    if(!blockedMove) anyUsable=true;
    btn.disabled=blockedMove||B.busy;
    btn.addEventListener("click",function(){ useMove(mid); });
    bindMoveInfo(btn, mid);
    row.appendChild(btn);
  });
  if(!anyUsable && !lockMid){
    var stBtn=document.createElement("button");
    stBtn.className="move-btn"; stBtn.setAttribute("data-primary-action","true");
    stBtn.textContent="💢 挣扎（无招可用 · 反伤 25%）";
    stBtn.disabled=!!B.busy;
    stBtn.addEventListener("click",function(){ useMove("__struggle__"); });
    row.appendChild(stBtn);
  }
}
function renderItemRow(){
  var row=$("ball-row"); row.textContent="";
  var throwable=(B.mode==="wild");
  BALLS.forEach(function(b,i){
    var cnt=S.balls[i]||0;
    if(i>=3 && cnt<=0) return;
    var btn=document.createElement("button");
    btn.className="item-btn ball-chip";
    btn.textContent=b.emoji+b.name+" ×"+cnt;
    if(cnt<=0||!throwable||B.busy) btn.disabled=true;
    if(!throwable) btn.title="只有野生小宠才能收服（训练师与切磋不能丢球）";
    btn.addEventListener("click",function(){ throwBall(i); });
    row.appendChild(btn);
  });
  /* v16：应玩家要求移除战斗中的「🍪 零食」按钮（原效果是 55% 概率跳过野生宠回合） */
  if(!throwable){
    var note=document.createElement("span");
    note.className="dex-note";
    note.style.cssText="align-self:center;font-size:12px;";
    note.textContent=(B.mode==="trainer"?"训练师对战不能丢球收服":"切磋不能丢球");
    row.appendChild(note);
  }
}
function renderSwapRow(){
  var row=$("swap-row"); row.textContent="";
  if(!B||B.mode!=="spar") return;
  if(!SPB||!SPB.b) return;
  var b=SPB.b;
  var btn=document.createElement("button");
  btn.className="item-btn";
  btn.textContent="🤝 换 "+byId(b.sp).name+" 上场（耗1回）";
  if(b.hp<=0||B.act===b.uid) btn.disabled=true;
  btn.addEventListener("click",function(){
    if(!B||B.busy) return;
    var old=selfPet();
    if(!old) return;
    B.act=b.uid;
    ensureFighter(b);
    B.sPP=b.pp;
    $("self-sprite").textContent=byId(b.sp).emoji; setAvatar($("self-sprite"), byId(b.sp));
    $("self-name").textContent=trOf(b.trait).name+"·"+byId(b.sp).name+" Lv."+b.lv;
    var st=$("self-type");
    st.textContent=typeText(byId(b.sp));
    st.className=typeClass(byId(b.sp));
    log("换人！"+byId(b.sp).name+" 上场接替 "+byId(old.sp).name+"。");
    renderMoveRow(); refreshHP();
    enemyTurnSoon();
  });
  row.appendChild(btn);
}
function calcSpecPower(mv,_ax,atkF,defF,atkSp,defSp,atkIsSelf,lines){
  var pw=mv.power;
  if(_ax.weightHeavy || _ax.weightLight){
    pw=weightPower(!!_ax.weightHeavy, wtOf(atkSp), wtOf(defSp));
    lines.push("⚖️ 按双方体重，"+mv.name+" 的威力为 "+pw+"！");
  }else if(_ax.gyroBall){
    pw=clamp(Math.floor(25*spdOf(defF)/Math.max(1,spdOf(atkF)))+1, 1, 150);
    lines.push("🌀 陀螺球按速度差打出威力 "+pw+"！");
  }else if(_ax.electroBall){
    var rEB=spdOf(atkF)/Math.max(1,spdOf(defF));
    pw=(rEB>=4)?150:(rEB>=3?120:(rEB>=2?80:(rEB>=1?60:40)));
    lines.push("⚡ 电球按速度比打出威力 "+pw+"！");
  }else if(_ax.lowHpPower){
    var mhp=atkIsSelf?selfHp():B.ehp, mx=maxHpOf(atkF), pct=mhp/Math.max(1,mx);
    pw=(pct<=0.04)?200:(pct<=0.10?150:(pct<=0.20?100:(pct<=0.35?80:(pct<=0.68?40:20))));
    lines.push("🔥 残血爆发！"+mv.name+" 威力达到 "+pw+"！");
  }else if(_ax.foeHpPower){
    var fhp=atkIsSelf?B.ehp:selfHp(), fmx=atkIsSelf?B.emax:maxHpOf(defF);
    pw=Math.max(1,Math.round(120*fhp/Math.max(1,fmx)));
  }else if(_ax.punishment){
    var ps=0; STAGE_KEYS.forEach(function(k){ if(defF&&defF.st&&defF.st[k]>0) ps+=defF.st[k]; });
    pw=Math.min(200, 60+20*ps);
  }else if(_ax.trumpCard){
    var fT=findMoveIdOnFighter(atkF, mv.name), rem=(fT&&atkF&&atkF.pp&&typeof atkF.pp[fT.id]==="number")?atkF.pp[fT.id]:4;
    pw=(rem>=4)?40:(rem===3?50:(rem===2?60:(rem===1?80:200)));
  }else if(_ax.magnitude){
    var mg=[4,5,6,6,7,7,7,8,8,9,10][ri(0,10)];
    pw={4:10,5:30,6:50,7:70,8:90,9:110,10:150}[mg];
    lines.push("🌋 触发了 "+mg+" 级地震（威力 "+pw+"）！");
  }else if(_ax.beatUp){
    pw=22;
  }else if(_ax.present){
    if(Math.random()<0.2) return {healGift:true};
    pw=[40,40,80,80,120][ri(0,4)];
  }else if(_ax.spitUp){
    var stk=vsGet(atkF,"stock")||0; vsClear(atkF,"stock");
    if(stk>0 && atkF && atkF.st){ addStage(atkF,"def",-stk); addStage(atkF,"spDef",-stk); }
    pw=stk?(100*stk):0;
    if(!stk) return {noStock:true};
    lines.push("💥 释放 "+stk+" 层蓄力，威力 "+pw+"！");
  }
  return {pw:pw};
}
function _isSelfOrFieldMove(mv, fx){
  if(!mv || mv.cat!=="变化") return false;
  if(!fx) return true;
  return !!(fx.buff||fx.heal||fx.healTeam||mv.heal||mv.healTeam||fx.protect||fx.substitute||fx.weather||fx.terrain||fx.gField||fx.field||fx.hazard||fx.batonPass||fx.haze||fx.wish||fx.aquaRing||fx.ingrain||fx.aromatherapy||fx.refresh||fx.destinyBond||fx.grudge||fx.imprison||fx.magicCoat||fx.magnetRise||fx.mist||fx.endure||fx.powerTrick||fx.typeShift||fx.bellyDrum||fx.selfSleep||fx.acuRandom||fx.helping||fx.stock||fx.restorePP||fx.escape||fx.psychUp||fx.clearHazards);
}
function _isSubBlockedVolatile(fx){
  return !!(fx && (fx.confuse||fx.taunt||fx.disable||fx.seed||fx.trap||fx.nightmare||fx.healBlock||fx.torment||fx.yawn||fx.embargo||fx.encore||fx.spite||fx.soak||fx.meanLook||fx.telekinesis||fx.silence||fx.curse||fx.psychoShift||fx.painSplit));
}
function applyMove(mv, atkSp, defSp, atkIsSelf, defMax){
  var lines=[];
  var selfP=selfPet();
  var atkTrait=atkIsSelf?(selfP?selfP.trait:null):B.etrait;
  var defTrait=atkIsSelf?B.etrait:(selfP?selfP.trait:null);
  var atkF = atkIsSelf ? selfP : B.foe;
  var defF = atkIsSelf ? B.foe : selfP;
  function healTo(v){ if(atkIsSelf) setSelfHp(v); else B.ehp=Math.min(B.emax,v); }
  function dmgTo(v){ if(atkIsSelf) B.ehp=Math.max(0,v); else setSelfHp(v); }
  function maxOf(){ return atkIsSelf ? maxHpOf(selfP) : B.emax; }
  if(atkF){ atkF.lastMove=mv.name; vsClear(atkF,"destinyBond"); }
  var _blk=fxOf(mv);
  if(!(_blk && _blk.protect) && atkF) vsSet(atkF,"protectStreak",0);
  if(_blk && _blk.blocked){ lines.push("⛔ "+mv.name+" 暂未开放："+_blk.blocked); return lines; }
  if(_blk && _blk.firstTurnOnly && (vsGet(atkF,"turnsOut")||0)>0){ lines.push("⛔ "+mv.name+" 只能在出场后的首回合使出！"); return lines; }
  if(_blk && _blk.requireSleep && !(defF&&defF.st&&defF.st.status&&defF.st.status.k==="sleep")){ lines.push("💤 对手没有处于睡眠状态，"+mv.name+" 失败了！"); return lines; }
  if(mv.name==="打鼾" && !(atkF&&atkF.st&&atkF.st.status&&atkF.st.status.k==="sleep")){ lines.push("💤 只有在睡眠中才能使出打鼾！"); return lines; }
  if(_blk && _blk.bide){
    var bd=vsGet(atkF,"biding");
    if(!bd){
      var _bm=findMoveIdOnFighter(atkF, mv.name);
      vsSet(atkF,"biding",{dmg:0}); if(_bm) vsSet(atkF,"bideMid",_bm.id);
      lines.push("🛡 "+atkSp.name+" 开始忍耐蓄力，承受的伤害将于下回合双倍奉还！");
      return lines;
    }
    vsClear(atkF,"bideMid");
  }
  if(_blk && _blk.charge){
    if(vsGet(atkF,"charging")===mv.name){
      vsClear(atkF,"charging"); vsClear(atkF,"chargingMid"); vsClear(atkF,"air"); vsClear(atkF,"subInvuln");
      lines.push("⚡ "+atkSp.name+" 蓄力完成，发动 "+mv.name+"！");
    }else{
      var _cm=findMoveIdOnFighter(atkF, mv.name);
      vsSet(atkF,"charging",mv.name); if(_cm) vsSet(atkF,"chargingMid",_cm.id);
      var _inv=SEMI_INVULN_MOVES[mv.name]||null;
      if(_inv){ vsSet(atkF,"subInvuln",_inv); if(_inv==="air") vsSet(atkF,"air",true); }
      var _cTxt=_inv==="air"?("🕊 "+atkSp.name+" 飞上了天空……"):(_inv==="dig"?("🕳 "+atkSp.name+" 钻入了地下……"):(_inv==="dive"?("🌊 "+atkSp.name+" 潜入了水中……"):(_inv==="ghost"?("👻 "+atkSp.name+" 隐入暗影……"):("⚡ "+atkSp.name+" 开始蓄力……"))));
      lines.push(_cTxt+"（下回合发动 "+mv.name+"）");
      return lines;
    }
  }
  var _selfOrField=_isSelfOrFieldMove(mv, _blk);
  var _fxAcc=_blk, _grav=(fldGlobal("gravity")>0);
  if(!_selfOrField){
    var _guaranteedHit=!!((_fxAcc&&_fxAcc.alwaysHit) || mv.alwaysHit || vsGet(defF,"tk")>0 || vsGet(atkF,"lockOn")>0);
    if(vsGet(atkF,"lockOn")>0) vsClear(atkF,"lockOn");
    var _abAcc=(typeof abAccMod==="function")?abAccMod(atkF,defF,mv,(_fxAcc&&_fxAcc.ohko)?100:((mv.acc===undefined||mv.acc===null)?100:mv.acc),atkF&&atkF.st?atkF.st.hit:0,defF&&defF.st?defF.st.eva:0):null;
    if(_abAcc && _abAcc.guaranteed) _guaranteedHit=true;
    if(!_guaranteedHit){
      var _accBase=_abAcc?_abAcc.accBase:((_fxAcc && _fxAcc.ohko) ? 100 : ((mv.acc===undefined||mv.acc===null)?100:mv.acc));
      if(_grav && _accBase<100) _accBase=Math.min(100,Math.round(_accBase*1.5));
      var _accRate=clamp((_accBase/100)*stageMul(_abAcc?_abAcc.hitStg:(atkF&&atkF.st?atkF.st.hit:0))/stageMul(_abAcc?_abAcc.evaStg:(defF&&defF.st?defF.st.eva:0)), 0.15, 1);
      if(Math.random()>_accRate){
        if(_fxAcc && _fxAcc.rollout) vsClear(atkF,"rollN");
        lines.push(atkSp.name+" 的 "+mv.name+" 打空了！");
        return lines;
      }
    }
    var _dInv=vsGet(defF,"subInvuln")||(vsGet(defF,"air")?"air":null);
    if(_dInv && !_guaranteedHit){
      var _canHitInv=(_dInv==="air" && (AIR_HIT[mv.name]||_grav)) || (_dInv==="dig" && (mv.name==="地震"||mv.name==="震级")) || (_dInv==="dive" && (mv.name==="冲浪"||mv.name==="潮旋"));
      if(!_canHitInv){
        if(_fxAcc && _fxAcc.rollout) vsClear(atkF,"rollN");
        lines.push("💨 "+defSp.name+" 处于隐藏状态，" + mv.name + " 打不中它！");
        return lines;
      }
    }
    if(vsGet(defF,"protect") && !(_blk && (_blk.protect||_blk.magicCoat||_blk.substitute))){
      if(_fxAcc && _fxAcc.rollout) vsClear(atkF,"rollN");
      lines.push("🛡 "+defSp.name+" 用保护罩挡下了 "+mv.name+"！");
      return lines;
    }
  }
  if(mv.healTeam){
    var amtT=Math.max(1,Math.round(maxOf()*mv.healTeam));
    if(atkIsSelf){
      S.party.forEach(function(q){ if(q.hp>0 && !healBlocked(q)) q.hp=Math.min(maxHpOf(q),q.hp+amtT); });
      lines.push(atkSp.name+" 洒下月光，全队各回复了约 "+amtT+" 点 HP！");
    }else if(!healBlocked(atkF)){ healTo(B.ehp+amtT); lines.push(atkSp.name+" 洒下月光，回复了 "+amtT+" 点 HP！"); }
    return lines;
  }
  if(mv.heal){
    if(healBlocked(atkF)){ lines.push("🚫 "+atkSp.name+" 的回复被封锁着，没能回复 HP！"); return lines; }
    var amt=Math.round(maxOf()*mv.heal);
    healTo((atkIsSelf?selfHp():B.ehp)+amt);
    lines.push(atkSp.name+" 使用 "+mv.name+"，回复了 "+amt+" 点 HP！");
    return lines;
  }
  if(mv.cat === "变化"){
    var _fx=_blk || {};
    var _hasTargetOpp=!!(_fx.debuff||mv.debuff||_fx.status||mv.status||_fx.taunt||_fx.disable||_fx.seed||_fx.trap||_fx.nightmare||_fx.healBlock||_fx.torment||_fx.yawn||_fx.embargo||_fx.encore||_fx.spite||_fx.soak||_fx.meanLook||_fx.confuse||_fx.hazard||_fx.phaze||_fx.telekinesis||_fx.curse||_fx.psychoShift||_fx.painSplit);
    if((vsGet(defF,"magicCoat") || (typeof defAb==="function" && defAb(defF,atkF)==="magic-bounce")) && _hasTargetOpp && !_fx.magicCoat){
      if(vsGet(defF,"magicCoat")) vsClear(defF,"magicCoat");
      lines.push("🪞 "+defSp.name+(vsGet(defF,"magicCoat")?"":" 的【魔法镜】")+"将「"+mv.name+"」反弹了回来！");
      var _swF=atkF; atkF=defF; defF=_swF; var _swS=atkSp; atkSp=defSp; defSp=_swS;
      atkIsSelf=!atkIsSelf;
    }
    var _mvPriSt=(mv.pri||0)+(typeof abPriorityMod==="function"?abPriorityMod(atkF,mv):0);
    if(typeof abTypeImmunity==="function" && _hasTargetOpp && abTypeImmunity(mv,mv.type,atkF,defF,atkIsSelf,_mvPriSt,lines)) return lines;
    var _buff=mv.buff || _fx.buff, _debuff=mv.debuff || _fx.debuff, _status=mv.status || _fx.status;
    var _heal=_fx.selfSleep ? 0 : (mv.heal || _fx.heal);
    var _hadStat=!!(_buff||_debuff);
    var _sc=(_fx.statChance===undefined?100:_fx.statChance);
    var _statHit=(_sc>=100)||(Math.random()*100<_sc);
    if(!_statHit){ _buff=null; _debuff=null; }
    if(_heal){
      if(mv.name==="吞下"){
        var _stk=vsGet(atkF,"stock")||0; vsClear(atkF,"stock");
        if(!_stk){ lines.push("❌ 没有积攒能量，吞下失败了……"); _heal=0; }
        else{
          _heal=_stk===1?0.25:(_stk===2?0.5:1);
          if(atkF&&atkF.st){ addStage(atkF,"def",-_stk); addStage(atkF,"spDef",-_stk); }
        }
      }
      if(_heal){
        if(healBlocked(atkF)){ lines.push("🚫 "+atkSp.name+" 的回复被封锁着，没能回复 HP！"); }
        else{ var _amt=Math.round(maxOf()*_heal); healTo((atkF===selfP?selfHp():B.ehp)+_amt); lines.push(atkSp.name+" 使用 "+mv.name+"，回复了 "+_amt+" 点 HP！"); }
      }
    }
    if(_buff){
      var bs=[]; Object.keys(_buff).forEach(function(k){ bs.push(addStage(atkF,k,_buff[k])); });
      lines.push(atkSp.name+" 使出 "+mv.name+"！"+bs.join("；"));
    }
    var _defHasSub=(vsGet(defF,"sub")>0 && !SOUND_MOVES[mv.name]);
    if(_debuff){
      if(_defHasSub){ lines.push("🧸 替身挡下了能力下降效果！"); }
      else{
        var ds=[]; Object.keys(_debuff).forEach(function(k){
          var dv=_debuff[k];
          if(dv>0 && vsGet(defF,"mist")>0) ds.push(stLabel(k)+" 被白雾保护，没有下降");
          else ds.push(addStage(defF,k,-dv,true,lines));
        });
        lines.push((_buff?"":"对手被 "+mv.name+" 影响：")+ds.join("；"));
      }
    }
    if(_status&&Math.random()<(_status.chance===undefined?1:_status.chance)){
      if(_defHasSub) lines.push("🧸 替身挡下了异常状态！");
      else if(setStatus(defF,_status.k,atkF)){
        lines.push(defF===selfP?("你中了"+STATUS_NAME[_status.k]+"！"):(defSp.name+" 陷入了"+STATUS_NAME[_status.k]+"状态！"));
        if(typeof abOnStatusApplied==="function") abOnStatusApplied(defF,atkF,_status.k,lines);
      }else lines.push("对 "+defSp.name+" 没有效果！");
    }
    if(_defHasSub && _isSubBlockedVolatile(_fx)){
      lines.push("🧸 替身挡下了 "+mv.name+" 的附加效果！");
    }else{
      applyVolatile(_fx,atkF,defF,atkSp,defSp,lines);
    }
    if(_hadStat && !_statHit) lines.push("可惜 "+mv.name+" 没能撼动对手的能力（"+_sc+"% 的概率没触发）。");
    return lines;
  }
  var effType=(fldGlobal("ionDeluge")>0 && mv.type==="nor")?"elec":mv.type;
  var _abTm=(typeof abMoveTypeMod==="function")?abMoveTypeMod(atkF,mv,effType):{type:effType,boost:1};
  effType=_abTm.type;
  var _mvPriAtk=(mv.pri||0)+(typeof abPriorityMod==="function"?abPriorityMod(atkF,mv):0);
  if(typeof abTypeImmunity==="function" && abTypeImmunity(mv,effType,atkF,defF,atkIsSelf,_mvPriAtk,lines)){
    if(_blk && _blk.rollout) vsClear(atkF,"rollN");
    return lines;
  }
  var e=effBattle(effType,defSp,defF,atkF);
  if(e===0 && (vsGet(atkF,"noImmune")>0 || (typeof abCanBypassGhost==="function" && abCanBypassGhost(atkF,effType)))){ e=1; lines.push("👁 "+atkSp.name+" 看穿了对手，属性免疫失效！"); }
  if(e===0){
    if(_blk && _blk.rollout) vsClear(atkF,"rollN");
    lines.push(atkSp.name+" 的 "+mv.name+" 对 "+defSp.name+" 没有效果……（"+TYPE_NAME[effType]+" → "+fighterTypes(defF,defSp).map(function(t){return TYPE_NAME[t]||t;}).join("·")+"）");
    return lines;
  }
  var atkSpObj=atkIsSelf?(selfP?byId(selfP.sp):null):B.esp;
  var defSpObj=atkIsSelf?B.esp:(selfP?byId(selfP.sp):null);
  var atkLv=atkIsSelf?(selfP?selfP.lv:1):(B.foe?B.foe.lv:1);
  var defLv=atkIsSelf?(B.foe?B.foe.lv:1):(selfP?selfP.lv:1);
  var _ax=_blk;
  var _isSpecial=(mv.cat==="特殊");
  var _defUsesPhys=_isSpecial?!!(_ax&&_ax.psyshock):true;
  var _atkSh=!!(atkF&&atkF.shiny), _defSh=!!(defF&&defF.shiny);
  var _atkVal;
  if(_ax && _ax.foulPlay) _atkVal=atkOf(defSpObj,defLv,defTrait,_defSh);
  else if(_isSpecial) _atkVal=spaOf(atkSpObj,atkLv,atkTrait,_atkSh);
  else _atkVal=((vsGet(atkF,"powerTrick")?defOf:atkOf)(atkSpObj,atkLv,atkTrait,_atkSh));
  if(atkF && atkF.shadow) _atkVal=Math.round(_atkVal*1.15);
  if(atkF && atkF.held==="choice_band" && !_isSpecial) _atkVal=Math.round(_atkVal*1.35);
  if(atkF && atkF.held==="choice_specs" && _isSpecial) _atkVal=Math.round(_atkVal*1.35);
  var _wr=fldGlobal("wonderRoom")>0, _dPt=!!vsGet(defF,"powerTrick");
  var _defFn;
  if(_defUsesPhys) _defFn=_wr?spDefOf:(_dPt?atkOf:defOf);
  else _defFn=_wr?(_dPt?atkOf:defOf):spDefOf;
  var _defVal=_defFn(defSpObj,defLv,defTrait,_defSh);
  var _wth=(typeof abWeatherActive==="function")?abWeatherActive():fldWeather(), _trn=fldTerrain(), _defTs=fighterTypes(defF,defSp);
  if(_wth==="sand" && !_defUsesPhys && _defTs.indexOf("rock")>=0) _defVal=Math.round(_defVal*1.3);
  if(_wth==="snow" && _defUsesPhys && _defTs.indexOf("ice")>=0) _defVal=Math.round(_defVal*1.5);
  var _atkKey=(_ax&&_ax.foulPlay)?"atk":(_isSpecial?"spa":(vsGet(atkF,"powerTrick")?"def":"atk"));
  var _defKey=_defUsesPhys?(_wr?"spDef":(_dPt?"atk":"def")):(_wr?(_dPt?"atk":"def"):"spDef");
  var atkM=1, stag=(_ax&&_ax.foulPlay)?stageMult(defF,"atk"):stageMult(atkF,_atkKey), dstag=stageMult(defF,_defKey), mult2=(_abTm.boost||1);
  if(_wth==="sun"){ if(effType==="fire") mult2*=1.5; else if(effType==="water") mult2*=0.5; }
  if(_wth==="rain"){ if(effType==="water") mult2*=1.5; else if(effType==="fire") mult2*=0.5; }
  if(_trn==="elec" && effType==="elec") mult2*=1.3;
  if(_trn==="grass" && effType==="grass") mult2*=1.3;
  if(_trn==="psychic" && effType==="psychic") mult2*=1.3;
  if(_trn==="misty" && effType==="dragon") mult2*=0.5;
  if(fldGlobal("mudSport")>0 && effType==="elec") mult2*=0.5;
  if(fldGlobal("waterSport")>0 && effType==="fire") mult2*=0.5;
  if(mv.ignoreDef) dstag=1;
  var hits=1;
  var _hitsSrc=(_ax&&_ax.hits) || mv.hits;
  if(_ax && _ax.beatUp) hits=atkIsSelf?Math.max(1,alivePets().length):3;
  else if(_hitsSrc) hits=ri(_hitsSrc[0],_hitsSrc[1]);
  var _defSide=(atkIsSelf?"foe":"me");
  var _lvTerm=2*atkLv/5+2, _pw=mv.power;
  if(_ax){
    var spRes=calcSpecPower(mv,_ax,atkF,defF,atkSp,defSp,atkIsSelf,lines);
    if(spRes.noStock){ lines.push("❌ 没有积攒能量，喷出失败了……"); return lines; }
    if(spRes.healGift){
      var gAmt=Math.max(1,Math.round((atkIsSelf?B.emax:maxHpOf(selfP))*0.25));
      if(!healBlocked(defF)){ healFighter(defF,gAmt,!atkIsSelf); lines.push("🎁 "+atkSp.name+" 送出惊喜礼物，帮 "+defSp.name+" 回复了 "+gAmt+" HP！"); }
      else lines.push("🎁 "+atkSp.name+" 送出礼物，但 "+defSp.name+" 回复被封锁了！");
      return lines;
    }
    _pw=spRes.pw;
  }
  var _stab=(fighterTypes(atkF, atkSp).indexOf(effType)>=0)?1.5:1;
  var _abCtx={atkF:atkF,defF:defF,mv:mv,effType:effType,isSpecial:_isSpecial,defUsesPhys:_defUsesPhys,atkIsSelf:atkIsSelf,atkVal:_atkVal,defVal:_defVal,pw:_pw,stab:_stab,e:e,mult2:mult2,stag:stag,dstag:dstag,hits:hits,maxHits:_hitsSrc?_hitsSrc[1]:1,critRate:0.06+0.04*clamp(atkF.st?atkF.st.crit:0,0,6)+(mv.crit||0)+0.08*((_ax&&_ax.critRate)||0),critMul:1.6,forceCrit:false,noCrit:false,ignoreScreens:false,ignoreBurn:false,suppressSecondary:false};
  if(typeof abDamageContext==="function") abDamageContext(_abCtx);
  _atkVal=_abCtx.atkVal; _defVal=_abCtx.defVal; _pw=_abCtx.pw; _stab=_abCtx.stab; mult2=_abCtx.mult2; stag=_abCtx.stag; dstag=_abCtx.dstag; hits=_abCtx.hits;
  if(!_isSpecial && !_abCtx.ignoreBurn && atkF.st && atkF.st.status && atkF.st.status.k==="burn") atkM*=0.5;
  var statMul=_atkVal/Math.max(1,_defVal);
  var crit=!_abCtx.noCrit && !(B && fldGet(_defSide,"lc")) && (_abCtx.forceCrit || vsGet(atkF,"laserFocus")>0 || !!(_ax&&_ax.alwaysCrit) || Math.random()<_abCtx.critRate);
  if(vsGet(atkF,"laserFocus")>0) vsClear(atkF,"laserFocus");
  if(crit){ stag=Math.max(1,stag); dstag=Math.min(1,dstag); }
  var _specDmg=false, _selfSacrifice=false, dmg=0;
  function _oneHitDmg(){
    var _core=Math.floor(Math.floor(_lvTerm*_pw*statMul)/50)+2;
    var base=_core*DMG_K*_stab*e*atkM*stag*mult2*(0.85+Math.random()*0.3)*(crit?_abCtx.critMul:1)/dstag;
    return Math.max(1,Math.round(base));
  }
  if(_ax && (_ax.bide||_ax.fixedDamage||_ax.psywave||_ax.halfHp||_ax.finalGambit||_ax.endeavor||_ax.ohko||_ax.counter)){
    _specDmg=true; hits=1;
    if(_ax.bide){
      var bdOut=vsGet(atkF,"biding"); vsClear(atkF,"biding");
      dmg=Math.max(atkLv*2, (bdOut?bdOut.dmg:0)*2);
      lines.push("💥 "+atkSp.name+" 忍耐爆发，反击打出 "+dmg+" 点伤害！");
    }else if(_ax.fixedDamage){
      dmg=(_ax.fixedDamage==="level")?Math.max(1,atkLv):Math.max(1,_ax.fixedDamage);
      lines.push("（"+mv.name+" 造成固定 "+dmg+" 点伤害"+((""+_ax.fixedDamage)==="level"?"（等于自身等级）":"")+"）");
    }else if(_ax.psywave){
      dmg=Math.max(1,Math.floor(atkLv*ri(50,150)/100));
      lines.push("🌊 "+mv.name+" 波动打出 "+dmg+" 点固定伤害！");
    }else if(_ax.halfHp){
      var curTgt=atkIsSelf?B.ehp:selfHp();
      dmg=Math.max(1,Math.floor(curTgt/2));
      lines.push("💥 "+mv.name+" 直接削去对手一半剩余 HP！");
    }else if(_ax.finalGambit){
      dmg=Math.max(1,atkIsSelf?selfHp():B.ehp);
      _selfSacrifice=true;
      lines.push("💥 "+atkSp.name+" 孤注一掷搏命，造成与自身当前 HP 相等的伤害！");
    }else if(_ax.endeavor){
      var _myHp=(atkIsSelf?selfHp():B.ehp), _foeHp=(atkIsSelf?B.ehp:selfHp());
      if(_foeHp<=_myHp){ lines.push("（蛮干失败：对手 HP 不高于自己）"); return lines; }
      dmg=_foeHp-_myHp;
      lines.push("（蛮干：把对手的 HP 拉低到与自己相同）");
    }else if(_ax.ohko){
      if(Math.random()<0.3){ dmg=99999; lines.push("💀 一击必杀！"); }
      else{ lines.push("可惜没有击中要害……"); return lines; }
    }else if(_ax.counter){
      var _lh=vsGet(atkF,"lastHit"), _kind=(_ax.counter==="physical")?"物理":"特殊";
      if(_lh && _lh.cat===_kind && _lh.dmg>0){ dmg=_lh.dmg*2; lines.push("💥 "+atkSp.name+" 把伤害原样奉还（"+_kind+"）！"); }
      else{ lines.push("但是没有可以奉还的"+_kind+"伤害……"); return lines; }
    }
  }
  var _tgtMax=(atkIsSelf?B.emax:maxHpOf(selfP));
  var _helpedOn=!!vsGet(atkF,"helped");
  if(_helpedOn) vsClear(atkF,"helped");
  var _rollMul=1;
  if(_ax && _ax.rollout){
    var _rn=Math.min(5,(vsGet(atkF,"rollN")||0)+1); vsSet(atkF,"rollN",_rn>=5?0:_rn);
    if(_rn>1){ _rollMul=Math.pow(2,_rn-1); lines.push("🌀 连续第 "+_rn+" 次，威力提升！"); }
  }else if(atkF && !vsGet(atkF,"charging")) vsClear(atkF,"rollN");
  var _screenRf=(!_specDmg && !crit && !_abCtx.ignoreScreens && _defUsesPhys && fldGet(_defSide,"rf"));
  var _screenLs=(!_specDmg && !crit && !_abCtx.ignoreScreens && !_defUsesPhys && fldGet(_defSide,"ls"));
  if(_ax && _ax.breakWalls && B && B.fld){
    if(fldGet(_defSide,"ls")||fldGet(_defSide,"rf")){ delete fldOf(_defSide).ls; delete fldOf(_defSide).rf; lines.push("💥 "+atkSp.name+" 击碎了对手场上的光墙与反射壁！"); _screenRf=false; _screenLs=false; }
  }
  var capOf=(e>=2 || (atkLv-defLv)>=15 || _specDmg || (_ax&&_ax.ohko)) ? _tgtMax : Math.max(1, Math.round(_tgtMax*0.85));
  if(_ax && _ax.ohko) capOf=99999;
  var _skipDefFX=false, _totalDmg=0, _actualHits=0, _realDealt=0, _prevDefHp=(atkIsSelf?B.ehp:selfHp());
  for(var hi=0;hi<hits;hi++){
    var hd1=_specDmg?dmg:_oneHitDmg();
    if(!_specDmg){
      if(_helpedOn){ hd1=Math.round(hd1*1.5); if(hi===0) lines.push("🤝 帮助的加成生效，伤害提升！"); }
      if(atkF && atkF.held==="life_orb") hd1=Math.max(1,Math.round(hd1*1.3));
      if(_rollMul>1) hd1=Math.round(hd1*_rollMul);
      if(hd1>capOf) hd1=capOf;
      if(_screenRf){ hd1=Math.max(1,Math.round(hd1*0.5)); if(hi===0) lines.push("🧱 反射壁削弱了物理伤害！"); }
      if(_screenLs){ hd1=Math.max(1,Math.round(hd1*0.5)); if(hi===0) lines.push("🌈 光墙削弱了特殊伤害！"); }
    }else if(!(_ax&&(_ax.bide||_ax.ohko))){
      if(hd1>capOf) hd1=capOf;
    }
    _actualHits++;
    var _curDefHp=(atkIsSelf?B.ehp:selfHp());
    if(hd1>0 && vsGet(defF,"sub")>0 && !_abCtx.ignoreScreens && !SOUND_MOVES[mv.name]){
      var _subHp=vsGet(defF,"sub"), _absorb=Math.min(_subHp,hd1);
      _subHp-=_absorb;
      if(_subHp<=0){ vsClear(defF,"sub"); lines.push("💥 "+defSp.name+" 的替身承受了 "+_absorb+" 点伤害并碎裂了！"); }
      else{ vsSet(defF,"sub",_subHp); lines.push("🧸 "+defSp.name+" 的替身挡下了 "+_absorb+" 点伤害（替身剩余 HP "+_subHp+"）！"); }
      _skipDefFX=true; continue;
    }
    _skipDefFX=false;
    if(typeof abBeforeHitDmg==="function") hd1=abBeforeHitDmg(mv,atkF,defF,hd1,_curDefHp,_tgtMax,lines);
    if(_ax && _ax.falseSwipe && hd1>=_curDefHp) hd1=Math.max(0,_curDefHp-1);
    if(hd1>0 && vsGet(defF,"endure") && hd1>=_curDefHp){
      hd1=Math.max(0,_curDefHp-1);
      lines.push("🛡 "+defSp.name+" 挺住了，至少留下 1 HP！");
    }
    if(hd1>0 && defF && defF.held==="focus_sash" && _curDefHp>=_tgtMax && hd1>=_curDefHp && !vsGet(defF,"sashUsed")){
      hd1=Math.max(0,_curDefHp-1);
      vsSet(defF,"sashUsed",1);
      lines.push("🎗️ "+defSp.name+" 的气势披带发动，勉强撑住留下 1 HP！");
    }
    var _dealt=Math.min(_curDefHp, hd1);
    _realDealt+=_dealt; _totalDmg+=hd1;
    dmgTo(_curDefHp-hd1);
    if((atkIsSelf?B.ehp:selfHp())<=0) break;
  }
  dmg=_totalDmg;
  if(_realDealt>0){
    vsSet(defF,"lastHit",{dmg:_realDealt,cat:(_isSpecial?"特殊":"物理")});
    var _bRec=vsGet(defF,"biding"); if(_bRec) _bRec.dmg+=_realDealt;
  }
  if(_selfSacrifice){ if(atkIsSelf) setSelfHp(0); else if(B) B.ehp=0; }
  var _tgtDown=(atkIsSelf?(B.ehp<=0):(selfHp()<=0));
  if(_tgtDown && _realDealt>0){
    if(vsGet(defF,"destinyBond")){
      if(atkIsSelf) setSelfHp(0); else if(B) B.ehp=0;
      lines.push("💀 "+defSp.name+" 的同命发动，拉着 "+atkSp.name+" 一起倒下了！");
    }
    if(vsGet(defF,"grudge") && atkF && atkF.pp){
      var _gf=findMoveIdOnFighter(atkF, mv.name);
      if(_gf && typeof atkF.pp[_gf.id]==="number"){ atkF.pp[_gf.id]=0; lines.push("🕯️ 怨念发动，"+mv.name+" 的剩余 PP 归零了！"); }
    }
  }
  if(_ax && _ax.onKO && _tgtDown){
    var _kb=[]; Object.keys(_ax.onKO.buff||{}).forEach(function(k){ _kb.push(addStage(atkF,k,_ax.onKO.buff[k])); });
    lines.push("🎯 击倒了对手！"+atkSp.name+" "+_kb.join("；"));
  }
  spriteShake(atkIsSelf?"enemy-sprite":"self-sprite");
  playMoveFX(effType, atkIsSelf, dmg, e, crit);
  var stat = _pw>=90?"（大招）":"";
  lines.push(atkSp.name+" 的 "+mv.name+" 打出 "+dmg+" 点伤害！"+(_actualHits>1?("（命中 "+_actualHits+" 次）"):"")+stat);
  if(crit) lines.push("💥 会心一击！");
  var et=effText(e);
  if(et) lines.push(et+"（"+TYPE_NAME[effType]+" → "+_defTs.map(function(t){return TYPE_NAME[t]||t;}).join("·")+"）");
  else if(e<1) lines.push("效果不太好……");
  if(_realDealt>0 && !_skipDefFX && typeof abAfterHit==="function"){
    abAfterHit(mv,atkF,defF,_realDealt,effType,crit,atkIsSelf,_tgtDown,_prevDefHp,lines);
  }
  var _rcRate=mv.recoil || (_ax&&_ax.recoil) || 0;
  if(_rcRate && _realDealt>0 && !_selfSacrifice && !(typeof abBlocksRecoil==="function" && abBlocksRecoil(atkF))){
    var rc=Math.max(1,Math.round(_realDealt*_rcRate));
    if(atkIsSelf) setSelfHp(selfHp()-rc); else B.ehp=Math.max(0,B.ehp-rc);
    lines.push("反作用力让 "+atkSp.name+" 也吃了 "+rc+" 点伤害。");
  }
  var _drRate=mv.drain || (_ax&&_ax.drain) || 0;
  var _atkHpNow=(atkIsSelf?selfHp():B.ehp);
  if(_drRate && _realDealt>0 && _atkHpNow>0 && !healBlocked(atkF)){
    var hd=Math.max(1,Math.round(_realDealt*_drRate));
    if(typeof abDrainReverse==="function" && abDrainReverse(defF)){
      hurtFighter(atkF,hd,atkIsSelf);
      abLog(lines,defF,"liquid-ooze","反噬了 "+hd+" 点 HP！");
    }else{
      healTo(_atkHpNow+hd);
      lines.push("顺手吸回了 "+hd+" 点 HP！");
    }
  }
  _atkHpNow=(atkIsSelf?selfHp():B.ehp);
  if(_realDealt>0 && !_skipDefFX && atkF && atkF.held==="shell_bell" && !healBlocked(atkF) && _atkHpNow>0 && _atkHpNow<maxOf()){
    var _sb=Math.max(1,Math.round(_realDealt/8));
    healTo(_atkHpNow+_sb);
    lines.push("🐚 "+atkSp.name+" 的贝壳之铃回复了 "+_sb+" 点 HP！");
  }
  if(_realDealt>0 && !_specDmg && !_selfSacrifice && atkF && atkF.held==="life_orb"){
    var _loCur=(atkIsSelf?selfHp():B.ehp);
    if(_loCur>0){
      var _lo=Math.max(1,Math.round(maxOf()*0.1));
      if(atkIsSelf) setSelfHp(_loCur-_lo); else B.ehp=Math.max(0,_loCur-_lo);
      lines.push("🔮 生命宝珠的反噬让 "+atkSp.name+" 损失了 "+_lo+" 点 HP。");
    }
  }
  var _secMul=(_abCtx.suppressSecondary)?0:((typeof abSecChanceMul==="function")?abSecChanceMul(atkF,defF):1);
  if(mv.skip&&!_skipDefFX&&_secMul>0&&Math.random()<mv.skip*_secMul){
    if(atkIsSelf){ B.eSkip=true; lines.push("糊它一脸泥！它下回合要忙着擦脸了！"); }
    else{ B.sSkip=true; lines.push("你被糊了一脸泥，下回合行动会迟缓！"); }
  }
  if(mv.status&&!_skipDefFX&&_secMul>0&&Math.random()<(mv.status.chance||1)*_secMul){
    if(setStatus(defF,mv.status.k,atkF)){
      lines.push(defF===selfP?("附加效果：你陷入了"+STATUS_NAME[mv.status.k]+"！")
        :(defSp.name+" 陷入了"+STATUS_NAME[mv.status.k]+"状态！"));
      if(typeof abOnStatusApplied==="function") abOnStatusApplied(defF,atkF,mv.status.k,lines);
    }
  }
  if(_ax){
    var _axChance=(_ax.statChance===undefined?100:_ax.statChance);
    var _axHit=_secMul>0 && ((_axChance>=100)||(Math.random()*100<_axChance*_secMul));
    if(_ax.status && !mv.status && !_skipDefFX && _secMul>0 && Math.random()<(_ax.status.chance===undefined?1:_ax.status.chance)*_secMul){
      if(setStatus(defF,_ax.status.k,atkF)){
        lines.push(defF===selfP?("附加效果：你陷入了"+STATUS_NAME[_ax.status.k]+"！")
          :(defSp.name+" 陷入了"+STATUS_NAME[_ax.status.k]+"状态！"));
        if(typeof abOnStatusApplied==="function") abOnStatusApplied(defF,atkF,_ax.status.k,lines);
      }
    }
    if(_ax.buff && _axHit){
      var _bs=[]; Object.keys(_ax.buff).forEach(function(k){ _bs.push(addStage(atkF,k,_ax.buff[k])); });
      lines.push("（"+mv.name+" 的附加效果）"+_bs.join("；"));
    }
    if(_ax.debuff && _axHit && !_skipDefFX){
      var _ds=[]; Object.keys(_ax.debuff).forEach(function(k){
        var dv2=_ax.debuff[k];
        if(dv2>0 && vsGet(defF,"mist")>0) _ds.push(stLabel(k)+" 被白雾保护，没有下降");
        else _ds.push(addStage(defF,k,-dv2,true,lines));
      });
      lines.push("（"+mv.name+" 的附加效果）"+_ds.join("；"));
    }
    var _selfFx={};
    ["clearBind","clearHazards","pivot","selfFaint","batonPass","stock","protect"].forEach(function(sk){ if(_ax[sk]) _selfFx[sk]=_ax[sk]; });
    if(_skipDefFX){ if(Object.keys(_selfFx).length) applyVolatile(_selfFx,atkF,defF,atkSp,defSp,lines); }
    else applyVolatile(_ax,atkF,defF,atkSp,defSp,lines);
  }
  return lines;
}
function guardPlayer(fn){
  if(!B||B.busy) return;
  if(B.sSkip){
    B.sSkip=false;
    log("你的伙伴正手忙脚乱擦泥，白白耗掉一回合！");
    refreshHP(); renderMoveRow();
    B.busy=true; setTimeout(enemyTurn,650);
    return;
  }
  fn();
}
function useMove(mid){
  hideMoveInfo();
  guardPlayer(function(){
    var isStruggle=(mid==="__struggle__");
    var pet=selfPet();
    if(!pet) return;
    if(!isStruggle){
      var lockMid=vsGet(pet,"chargingMid")||vsGet(pet,"bideMid")||null;
      if(lockMid && mid!==lockMid){ mid=lockMid; }
      if(!lockMid && (!B.sPP[mid]||B.sPP[mid]<=0)){ log("这个技能 PP 用尽了，换一个！"); return; }
      if(!lockMid && !moveAllowed(pet,mid)){ log(whyMoveBlocked(pet,mid)); return; }
    }
    var me=leadSp(), foeSp=B.esp;
    if(!B.eMid) B.eMid=pickFoeMove();
    var myPri=(isStruggle?0:priOf(mid))+(typeof abPriorityMod==="function"&&!isStruggle?abPriorityMod(pet,MOVES[mid]):0);
    var foePri=((B.eMid==="__struggle__")?0:priOf(B.eMid))+(typeof abPriorityMod==="function"&&B.eMid!=="__struggle__"?abPriorityMod(B.foe,MOVES[B.eMid]):0);
    var priEdge=foePri-myPri;
    var foeFirst = (priEdge>0) || (priEdge===0 && spdOf(B.foe)>spdOf(pet) && (pet.lv||1)>5);
    if(foeFirst && priEdge===0 && pet.held==="quick_claw" && Math.random()<0.20){
      foeFirst=false;
      log("⚡ "+me.name+" 的先制之爪闪光，抢先一步出手！");
    }
    if(foeFirst&&(priEdge!==0||Math.random()<0.65)){
      B.busy=true;
      log("野生/对手的 "+foeSp.name+" 速度更快，抢在你前面出手！");
      refreshHP();
      setTimeout(function(){
        if(!B) return;
        enemyStrike(function(){
          if(!B) return;
          if(pet.hp<=0){ onSelfFaint(); return; }
          playerStrike(mid, true);
        });
      },btMs(600));
      return;
    }
    playerStrike(mid);
  });
}
var STRUGGLE_MV={name:"挣扎",type:"nor",power:50,pp:999,cat:"物理",recoil:0.25};
function playerStrike(mid,noFoeTurn){
  if(!B) return;
  var pet=selfPet(); if(!pet) return;
  var isStruggle=(mid==="__struggle__");
  var mvObj=isStruggle?STRUGGLE_MV:MOVES[mid];
  var lockMid=vsGet(pet,"chargingMid")||vsGet(pet,"bideMid")||null;
  var lines=[];
  _activeMove=mvObj;
  var canAct=tickBoard(pet,"你的 "+leadSp().name,lines,true);
  _activeMove=null;
  if(!canAct){
    log(lines.join("\n")||(leadSp().name+" 动弹不得！"));
    refreshHP(); renderMoveRow();
    if(B.ehp<=0){ enemyFainted(); return; }
    if(pet.hp<=0){ onSelfFaint(); return; }
    if(noFoeTurn) endPlayerAfterFoe(); else enemyTurnSoon();
    return;
  }
  if(!isStruggle && !lockMid && !moveAllowed(pet,mid)){
    lines.push(whyMoveBlocked(pet,mid));
    log(lines.join("\n"));
    refreshHP(); renderMoveRow();
    if(noFoeTurn) endPlayerAfterFoe(); else enemyTurnSoon();
    return;
  }
  if(!isStruggle && !lockMid && B.sPP[mid]>0){
    B.sPP[mid]--;
    if(typeof activeAb==="function" && activeAb(B.foe)==="pressure" && B.sPP[mid]>0) B.sPP[mid]--;
  }
  lines=lines.concat(applyMove(mvObj, leadSp(), B.esp, true));
  log(lines.join("\n"));
  refreshHP(); renderMoveRow();
  if(vsGet(pet,"escaped") || (B.foe&&vsGet(B.foe,"phazed"))){
    B.busy=true; setTimeout(closeBattle,btMs(700)); return;
  }
  if(B._batonSwap || B._pivotSwap){
    B._batonSwap=false; B._pivotSwap=false; B._freeSwap=noFoeTurn?"done":"foe";
    B.busy=true; setTimeout(function(){ openSwap(true); },btMs(450)); return;
  }
  if(B.ehp<=0){ enemyFainted(); if(B && selfHp()<=0) onSelfFaint(); return; }
  if(pet.hp<=0){ onSelfFaint(); return; }
  if(noFoeTurn) endPlayerAfterFoe(); else enemyTurnSoon();
}
