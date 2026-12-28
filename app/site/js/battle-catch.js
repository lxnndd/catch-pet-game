"use strict";
function pickFoeMove(){
  if(!B) return null;
  var lockMid=vsGet(B.foe,"chargingMid")||vsGet(B.foe,"bideMid")||null;
  if(lockMid) return lockMid;
  if(B.eMid && B.eMid!=="__struggle__" && B.ePP[B.eMid]>0 && moveAllowed(B.foe,B.eMid)) return B.eMid;
  var usable=Object.keys(B.ePP).filter(function(id){
    return B.ePP[id]>0 && MOVES[id] && MOVES[id].cat!=="变化" && moveAllowed(B.foe,id);
  });
  if(!usable.length) usable=Object.keys(B.ePP).filter(function(id){ return B.ePP[id]>0 && MOVES[id] && moveAllowed(B.foe,id); });
  if(!usable.length) return "__struggle__";
  return usable[ri(0,usable.length-1)];
}
function priOf(mid){ return (typeof MOVE_PRI!=="undefined" && MOVE_PRI[mid])||0; }
function enemyTurnSoon(){ B.busy=true; setTimeout(enemyTurn,btMs(700)); }
function enemyTurn(){
  if(!B) return;
  B.turn=(B.turn||0)+1;
  var lines=[];
  if(B.eSkip){
    B.eSkip=false;
    lines.push("对手正忙着擦脸上的泥，白白耗掉一回合！");
  }
  var mid=pickFoeMove()||"__struggle__";
  var isStruggle=(mid==="__struggle__");
  var lockMid=vsGet(B.foe,"chargingMid")||vsGet(B.foe,"bideMid")||null;
  var mvObj=isStruggle?STRUGGLE_MV:MOVES[mid];
  _activeMove=mvObj;
  var foeCanAct=!lines.length && tickBoard(B.foe,"对手的 "+B.esp.name,lines,false);
  _activeMove=null;
  if(!foeCanAct){
    if(B.ehp<=0){
      log(lines.join("\n")); refreshHP();
      endBoardTurn(selfPet(), []);
      if(selfPet()){ vsClear(selfPet(),"protect"); vsClear(selfPet(),"endure"); vsClear(selfPet(),"magicCoat"); vsClear(selfPet(),"flinch"); vsClear(selfPet(),"lastHit"); }
      enemyFainted(); if(B && selfHp()<=0) onSelfFaint(); return;
    }
    log(lines.join("\n")+"\n它这回合动不了！");
    refreshHP(); endPlayerAfterFoe(); return;
  }
  B.eMid=null;
  if(!isStruggle && !lockMid && B.ePP[mid]>0) B.ePP[mid]--;
  lines=lines.concat(applyMove(mvObj, B.esp, leadSp(), false, B.emax));
  log(lines.join("\n"));
  refreshHP();
  if(B.ehp<=0){ enemyFainted(); if(B && selfHp()<=0) onSelfFaint(); return; }
  if(selfHp()<=0){ onSelfFaint(); return; }
  endPlayerAfterFoe();
}
function endPlayerAfterFoe(){
  if(B){
    var _eb=[];
    endBoardTurn(selfPet(),_eb);
    if(_eb.length){ log(_eb.join("\n")); refreshHP(); }
    [selfPet(), B.foe].forEach(function(u){
      if(!u) return;
      vsClear(u,"protect"); vsClear(u,"endure"); vsClear(u,"magicCoat"); vsClear(u,"flinch"); vsClear(u,"lastHit");
      vsSet(u,"turnsOut",(vsGet(u,"turnsOut")||0)+1);
    });
    if(B.ehp<=0){ enemyFainted(); if(B && selfHp()<=0) onSelfFaint(); return; }
    if(selfHp()<=0){ onSelfFaint(); return; }
  }
  B.busy=false; renderMoveRow(); renderItemRow(); renderSwapRow();
}
function enemyStrike(cb){
  if(!B){ if(cb) cb(); return; }
  var lines=[];
  if(B.eSkip){
    B.eSkip=false;
    lines.push("对手正忙着擦脸上的泥，白白耗掉一回合！");
    log(lines.join("\n")); refreshHP();
    if(cb) cb();
    return;
  }
  var mid=pickFoeMove()||"__struggle__";
  var isStruggle=(mid==="__struggle__");
  var lockMid=vsGet(B.foe,"chargingMid")||vsGet(B.foe,"bideMid")||null;
  var mvObj=isStruggle?STRUGGLE_MV:MOVES[mid];
  _activeMove=mvObj;
  var foeCanAct=tickBoard(B.foe,"对手的 "+B.esp.name,lines,false);
  _activeMove=null;
  if(!foeCanAct){
    if(B.ehp<=0){ log(lines.join("\n")); refreshHP(); enemyFainted(); return; }
    lines.push("它这回合动不了！");
    log(lines.join("\n")); refreshHP();
    B.busy=false;
    if(cb) cb();
    return;
  }
  B.eMid=null;
  if(!isStruggle && !lockMid && B.ePP[mid]>0) B.ePP[mid]--;
  lines=lines.concat(applyMove(mvObj, B.esp, leadSp(), false, B.emax));
  log(lines.join("\n"));
  refreshHP();
  B.busy=false;
  if(B.ehp<=0){ enemyFainted(); if(B && selfHp()<=0) onSelfFaint(); return; }
  if(cb) cb();
}
function onSelfFaint(){
  var pet=selfPet();
  if(B&&B.mode==="spar"){
    log(leadSp().name+" 撑不住了，切磋到此为止——它还剩一口气。");
    beep(220,.16);
    setTimeout(endSpar,btMs(900));
    return;
  }
  log((pet?leadSp().name:"伙伴")+" 濒倒了！快换伙伴！");
  var rest=alivePets().length;
  if(rest===0){ wipedRetreat(); return; }
  B.busy=true; B._freeSwap="done";
  setTimeout(function(){ openSwap(true); },btMs(600));
}
function wipedRetreat(){
  var wasTrainer = B && B.mode==="trainer";
  var tn = wasTrainer && TB ? TB.t.name : null;
  if(TB && TB.tower){
    var fl=TB.towerFloor||1;
    S.towerFloor=1; save();
    log("🗼 止步于对战塔第 "+fl+" 层，记录已更新（最高第 "+(S.towerBest||0)+" 层）。");
  }
  if(TB && TB.arena){
    S.arena=0; save();
    log("🎪 你在"+ARENA_ROUNDS[clamp(TB.arenaRound||0,0,ARENA_ROUNDS.length-1)]+"止步了……大会是单败淘汰，下次得从 128 强重新打起。");
  }
    S.party.forEach(function(p){ p.hp=Math.max(1,Math.round(maxHpOf(p)*0.4)); });
  log(wasTrainer
    ? ("全队都撑不住了……"+tn+" 收起了精灵球：「再练练，我等你回来。」")
    : "全队濒倒……只好灰溜溜撤退，回窝略作休整。重伤的伙伴记得送去 🏥 医院！");
  beep(200,.18);
  var _wStoryId=(TB&&TB.storyId)?TB.storyId:((B&&B.storyWildId)?B.storyWildId:null);
  setTimeout(function(){ closeBattle(); if(_wStoryId && typeof onStoryBattleResult==="function") onStoryBattleResult(_wStoryId,"lose"); },btMs(1000));
}
function enemyFainted(){
  if(B.mode==="spar"){ endSpar(); return; }
  if(B.mode==="trainer"){ nextTrainerFoe(); return; }
  var trueSp=(B.foe&&vsGet(B.foe,"origSp"))?byId(vsGet(B.foe,"origSp")):B.esp;
  var lvF=(B.foe&&B.foe.lv)?B.foe.lv:1;
  var res=grantBattleCoins(8 + Math.round(lvF*1.2) + ri(0,4));
  gainExpTeam(trueSp, lvF, false, selfPet());
  if(typeof abAfterBattleWin==="function") abAfterBattleWin();
  refreshHP();
  $("enemy-sprite").classList.add("faint");
  log("野生的"+trueSp.name+" 眼冒金星！获得 🪙×"+res.got+(res.boost?"（🍀×1.5）":"")+"（压血丢球才能收服）");
  jingle(); B.busy=true;
  var _swId=(B&&B.storyWildId)?B.storyWildId:null;
  setTimeout(function(){ closeBattle(); if(_swId && typeof onStoryBattleResult==="function") onStoryBattleResult(_swId,"defeat"); },btMs(1000));
}
/* 训练师对战：换下一只 */
function nextTrainerFoe(){
  var trueSp=(B.foe&&vsGet(B.foe,"origSp"))?byId(vsGet(B.foe,"origSp")):B.esp;
  var lvF=(B.foe&&B.foe.lv)?B.foe.lv:1;
  var resF=grantBattleCoins(12 + Math.round(lvF*1.5));
  var reward=resF.got;
  gainExpTeam(trueSp, lvF, true, selfPet());
  refreshHP();
  $("enemy-sprite").classList.add("faint");
  while(TB.idx+1<TB.team.length && (!TB.team[TB.idx+1] || TB.team[TB.idx+1].hp<=0)) TB.idx++;
  TB.idx++;
  if(TB.idx>=TB.team.length){
    var winBonus=0;
    if(TB && TB.gym && TB.region){
      var _gwB=TB.world||curWorldKey();
      winBonus=hasBadge(_gwB, TB.region)?150:(300 + badgeCount(_gwB)*100);
    }else if(TB && TB.league && !TB.arena){
      var _lwB=TB.world||curWorldKey();
      var _le4B=(WORLD_DATA[_lwB]&&WORLD_DATA[_lwB].e4)?WORLD_DATA[_lwB].e4:REAL_E4;
      winBonus=((TB.leagueIdx||0)>=_le4B.length-1)?2500:800;
    }else if(TB && TB.tower){
      winBonus=150 + (TB.towerFloor||1)*30;
    }else if(TB && TB.arena){
      winBonus=180;
    }else{
      winBonus=100;
    }
    var winRes=grantBattleCoins(winBonus);
    var totalCoin=reward+winRes.got;
    log("🎉 打赢了 "+TB.t.name+"！总奖金 🪙×"+totalCoin+((resF.boost||winRes.boost)?"（🍀×1.5）":"")+"，全队欢呼！");
    jingle(); B.busy=true;
    var t=TB.t;
    S.beaten=S.beaten||{};
    if(!S.beaten[t.id]){ S.beaten[t.id]=1; toast("🏅 首次击破 "+t.name+"！"); }
    /* v29：道馆战全胜 → 发放徽章（按地区记，一个地区一枚） */
    /* v39：打赢四天王/冠军 → 推进下一个 */
    /* v83：联盟大会 —— 晋级下一轮（不自动回血、不能跳过） */
    if(TB && TB.arena){
      var _ar=(TB.arenaRound||0)+1;
      S.arena=_ar;
      if(_ar>=ARENA_ROUNDS.length){
        S.arenaWin=1; save();
        toast("🏆 你赢下了大会决赛，成为本届联盟大会优胜者！接下来可以挑战四天王了！");
      }else{
        arenaHeal();
        save();
        toast("🎪 晋级 "+ARENA_ROUNDS[_ar]+"！下一位对手在等你");
      }
      jingle();
    }
    if(TB && TB.league && !TB.arena){
      var _lw=TB.world||curWorldKey();
      var _le4=(WORLD_DATA[_lw]&&WORLD_DATA[_lw].e4)?WORLD_DATA[_lw].e4:REAL_E4;
      var _nxt=Math.min(_le4.length, (TB.leagueIdx||0)+1);
      setLeagueIdx(_lw, _nxt);
      if(_nxt>=_le4.length){
        S.champions=S.champions||{}; S.champions[_lw]=1;
        if(_lw==="kanto") S.champion=1;
        save();
        toast("🏆 你击败了冠军，成为"+WORLD_DATA[_lw].name+"新任冠军！");
      }else{
        toast("🏆 击败 "+TB.t.name+"！下一位："+_le4[_nxt].name);
      }
      jingle();
    }
    if(TB && TB.tower){
      var tFl=TB.towerFloor||1;
      var tkAdd=3 + Math.floor(tFl/3);
      S.tokens=(S.tokens||0)+tkAdd;
      S.towerBest=Math.max(S.towerBest||0, tFl);
      S.towerFloor=tFl+1;
      S.party.forEach(function(p){ p.hp=maxHpOf(p); clearStatus(p); healPP(p); });
      var twNote="🗼 通关对战塔第 "+tFl+" 层！🎟️×"+tkAdd;
      if(tFl%5===0){
        var hk=HELD_KEYS[(tFl/5 - 1)%HELD_KEYS.length], hd=HELD_ITEMS[hk];
        S.held=S.held||{}; S.held[hk]=(S.held[hk]||0)+1;
        twNote+=" · "+hd.ico+hd.name;
      }
      if(tFl%15===0){
        S.balls[4]=(S.balls[4]||0)+1;
        twNote+=" · 🎯大师球×1";
      }
      save();
      toast(twNote);
      jingle();
    }
    if(TB && TB.gym && TB.region){
      var _gw=TB.world||curWorldKey();
      var _bid=badgeIdOf(_gw, TB.region);
      S.badges=S.badges||[];
      if(!hasBadge(_gw, TB.region)){
        S.badges.push(_bid);
        toast("🏅 获得「"+(TB.badgeName||"徽章")+"」！ "+WORLD_DATA[_gw].name+"徽章 "+badgeCount(_gw)+"/"+BADGE_MAX);
        jingle();
      }
    }
    var wasTower=!!(TB&&TB.tower);
    var _trStoryId=(TB&&TB.storyId)?TB.storyId:null, _trStoryStep=(TB&&TB.storyStep)||0;
    setTimeout(function(){ closeBattle(); if(_trStoryId && typeof onStoryBattleResult==="function") onStoryBattleResult(_trStoryId,"win",_trStoryStep); else if(!wasTower) toast("🏆 训练师 "+t.name+" 已被你击败！"); },btMs(1100));
    updateHUD(); save();
    return;
  }
  var f=TB.team[TB.idx];
  ensureFighter(f);
  B.foe=f; B.esp=byId(f.sp); B.etrait=f.trait; B.esex=f.sex||rollSex(f.sp);
  B.ehp=f.hp; B.emax=maxHpOf(f); B.ePP=f.pp||buildPP(B.esp); B.eMid=null;
  $("enemy-sprite").classList.remove("faint","shiny-sp");
  $("enemy-sprite").textContent=B.esp.emoji;
  setAvatar($("enemy-sprite"), B.esp, "", !!f.shiny);
  $("enemy-name").textContent=(f.shiny?"✨ ":"")+TB.t.name+"·"+B.esp.name+" Lv."+f.lv;
  $("enemy-rarity").textContent=typeText(B.esp);
  $("enemy-rarity").className="rarity-tag rar"+clamp(B.esp.rarity,0,2);
  if($("enemy-name")) $("enemy-name").className="rar"+clamp(B.esp.rarity,0,2);
  var _hzLog=[TB.t.name+" 派出了下一只："+B.esp.name+"！（奖金已到账 🪙×"+reward+"）"];
  fldEntry("foe", f, _hzLog, false);
  if(typeof abOnEntry==="function") abOnEntry("foe", f, selfPet(), _hzLog);
  log(_hzLog.join("\n"));
  if(B.ehp<=0){ nextTrainerFoe(); return; }
  B.busy=false;
  refreshHP(); renderMoveRow(); renderItemRow(); renderSwapRow();
  save(); updateHUD();
}
/* 切磋收尾：不倒宠、不加金币，胜方拿经验、双方回血 */
function endSpar(){
  if(!B||!SPB) { closeBattle(); return; }
  var a=SPB.a, b=SPB.b;
  var mine=selfPet();
  var winner = (B.ehp<=0) ? a : b;
  var loser  = (B.ehp<=0) ? b : a;
  /* v41：切磋经验也按官方公式折算（原来按血量上限给，曲线换成三次方后等于白打） */
  if(winner) gainExp(winner, Math.round(expFromFoe(byId(winner.sp), winner.lv, (mine&&mine.lv)?mine.lv:winner.lv, false)*0.6));
  if(mine&&mine.uid!==winner.uid) gainExp(mine, Math.round(expFromFoe(byId(winner.sp), winner.lv, mine.lv, false)*0.3));
  [a,b].forEach(function(q){
    if(!q) return;
    var s=byId(q.sp);
    if(q.hp<=0) q.hp=1;
      else q.hp=Math.min(maxHpOf(q),q.hp+Math.round(maxHpOf(q)*0.25));
    clearStatus(q);
  });
  runEvoCheck();
  toast("🥊 切磋结束："+byId(winner.sp).name+" 胜出，双方各回了些体力！");
  closeBattle();
}
/* ══ v43：捕获判定改用**宝可梦官方公式** ══
   官方（第三/四世代起，见 wiki「捕获率」）：
     a = ((3×maxHP − 2×当前HP) × 捕获率 × 球倍率) / (3×maxHP) × 状态加成
     若 a ≥ 255 → 必定捕获
     否则 b = 65536 / (255/a)^0.1875，摇 4 次全部通过才算捕获成功（每次 rand(65536) < b）
   参考值（满血 · 精灵球 · 无状态）：捕获率 3（传说）≈ 1.6% · 45（常见）≈ 12% · 255 ≈ 44%
   原来的自研公式是「(10% + 掉血×75%) × 球倍率 × DIFF[稀有度]」—— 满血神兽 4.5%，且与官方无关。 */
function statusCatchMult(pet){
  var k=pet&&pet.st&&pet.st.status&&pet.st.status.k;
  if(k==="sleep"||k==="freeze") return 2.5;                  /* 官方：睡眠 / 冰冻 2.5× */
  if(k==="para"||k==="poison"||k==="burn") return 1.5;       /* 官方：麻痹 / 中毒 / 灼烧 1.5× */
  return 1;
}
function catchProb(sp, maxHp, curHp, ballMult, statusMult){
  var rate=Math.max(1, (sp&&typeof sp.cap==="number")?sp.cap:45);   /* 官方捕获率 1~255 */
  var H=Math.max(1, maxHp||1), C=Math.max(0, curHp||0);
  var a=((3*H - 2*C) * rate * (ballMult||1)) / (3*H) * (statusMult||1);
  if(a>=255) return 1;                                       /* 官方：a ≥ 255 必定捕获 */
  var b=65536/Math.pow(255/a, 0.1875);
  var one=Math.min(1, b/65536);
  return Math.pow(one, 4);                                   /* 连过 4 次摇晃 */
}
/* v43：捕获难度评级 —— 只用于**图鉴**展示（宠物详情面板不放这项） */
function catchTierOf(sp){
  var c=(sp&&typeof sp.cap==="number")?sp.cap:45;
  if(c<=5) return "传说级·极难";
  if(c<=25) return "极难";
  if(c<=60) return "很难";
  if(c<=120) return "较难";
  if(c<=200) return "普通";
  return "容易";
}
function catchProbLine(sp){
  var p=catchProb(sp,100,100,1,1);
  return catchTierOf(sp)+" · "+((sp&&typeof sp.cap==="number")?sp.cap:45)+" / 255（满血球 "+(p*100).toFixed(p<0.01?2:1)+"%）";
}
function throwBall(idx){
  guardPlayer(function(){
    if(B.mode!=="wild"){ toast(B.mode==="trainer"?"训练师对战不能丢球收服！":"切磋时不能丢球收服！"); return; }
    var ball=BALLS[idx];
    if(!ball || (S.balls[idx]||0)<=0){ toast("这种球用完了，换个球或去商店补货！"); return; }
    B.busy=true;
    S.balls[idx]--;
    renderItemRow();
    var outcome="escape", p=1;
    if(ball.guaranteed){
      outcome="catch";
    }else if(typeof ball.bootleg==="number"){
      outcome=(Math.random()<ball.bootleg)?"catch":"boom";
    }else{
      p=clamp(catchProb(B.esp, B.emax, B.ehp, ball.mult, statusCatchMult(B.foe)), 0.002, 0.99);
      outcome=(Math.random()<p)?"catch":"escape";
    }
    playBallThrowAnim(ball, outcome, function(){
      if(!B) return;
      if(outcome==="catch"){ captureSuccess(); return; }
      if(outcome==="boom"){
        log("💥 哎呀！山寨大师球质量太差当场炸膛碎了！");
        beep(190,.16);
      }else{
        var _pct=(p<0.01)?((p*100).toFixed(2)+"%"):(Math.round(p*100)+"%");
        log("唉！它晃晃脑袋挣脱了……（"+ball.name+"成功率约 "+_pct+"）把血压低、或让它陷入睡眠/麻痹会更好抓！");
        beep(240,.12);
      }
      renderItemRow();
      enemyTurnSoon();
    });
  });
}
function captureSuccess(){
  var sp=(B.foe&&vsGet(B.foe,"origSp"))?byId(vsGet(B.foe,"origSp")):B.esp;
  $("enemy-sprite").classList.add("faint");
  log("叮！收服成功！"+sp.name+" 加入队伍！");
  jingle();
  var lvF=(B.foe&&B.foe.lv)?B.foe.lv:1;
  var isNewDex=(B.foeRef && typeof B.foeRef.isNew==="boolean") ? B.foeRef.isNew : !(S.discovered && S.discovered[sp.id]);
  var bonusRes=grantBattleCoins(12 + Math.round(lvF*1.8) + (isNewDex?30:0));
  var bonus=bonusRes.got;
  gainExpTeam(sp, lvF, false, selfPet());
  refreshHP();
  var pet=newPet(sp.id);
  if(B.foe && B.foe.shiny){ pet.shiny=1; markShinyDex(sp.id); }
  if(B.foe && B.foe.ability){ pet.ability=B.foe.ability; pet.abSlot=B.foe.abSlot; }
  if(B.etrait && TRAITS[B.etrait]) pet.trait=B.etrait;
  if(B.esex) pet.sex=B.esex;
  if(B.foe && B.foe.lv){ pet.lv=B.foe.lv; pet.exp=0; ensureMoves(pet); }
  pet.hp=Math.max(1, Math.min(maxHpOf(pet), B.ehp));
  S.discovered[sp.id]=1;
  var toBox=false;
  if(S.party.length<PARTY_MAX) S.party.push(pet);
  else{ putPetInHome(pet); toBox=true; }
  if(!selfPet()) S.lead=pet.uid;
  var name=(pet.shiny?"✨ 闪光 ":"")+trOf(pet.trait).name+"·"+sp.name;
  /* v46：收服时把性格效果也写进战斗日志 */
  log("💫 "+sp.name+" 的性格是「"+trOf(pet.trait).name+"」："+traitDesc(pet.trait));
  if(typeof abName==="function" && pet.ability) log("✨ "+sp.name+" 的特性是【"+abName(pet.ability)+(abIsHidden(pet)?"·梦特":"")+"】："+abDesc(pet.ability));
  var _capStoryId=(B&&B.storyWildId)?B.storyWildId:null;
  setTimeout(function(){
    closeBattle();
    if(_capStoryId && typeof onStoryBattleResult==="function") onStoryBattleResult(_capStoryId,"catch");
    else toast(toBox?("🏡 队伍已满，"+name+" 已送入家园挂机！奖励 🪙×"+bonus):("🎉 抓到 "+name+"！奖励 🪙×"+bonus));
    updateHUD();
  },btMs(900));
}
/* v16：零食已按玩家要求下线（战斗中不再有喂零食跳过回合的玩法）。
   函数保留成空壳，避免旧存档/旧缓存里残留的调用点报错。 */
function giveTreat(){
  toast("零食玩法已下线，专心用招式和精灵球吧！");
}
function closeBattle(){
  hideMoveInfo();
  $("screen-battle").classList.add("hidden");
  $("swap-panel").classList.add("hidden");
  $("enemy-sprite").classList.remove("faint","absorbing","lunge-s","lunge-e","hit-flash","shiny-sp");
  $("self-sprite").classList.remove("faint","absorbing","lunge-s","lunge-e","hit-flash","shiny-sp");
  if($("battle-vfx")) $("battle-vfx").textContent="";
  var t = (B&&B.mode==="trainer"&&TB)?TB.t.id:null;
  B=null; TB=null; SPB=null;
  clearAllStages();
  runEvoCheck();
  if(t){ var tr=null; TRAINERS.forEach(function(q){ if(q.id===t) tr=q; }); if(tr) tr.defeated=1; }
  if(typeof syncHeroToPos==="function") syncHeroToPos();
  updateHUD(); save(); draw();
  if(typeof checkStoryAutoNotices==="function") checkStoryAutoNotices();
  /* v17：战斗中升到学习等级点或分支进化，战后依次弹窗 */
  setTimeout(function(){ if(!maybeEvoPopup()) maybeLearnPopup(); }, 360);
}
/* v29：面板用的属性实际值（种族值 → 按等级换算，与战斗公式同源）
   v41：直接复用战斗用的 statVal（官方公式），保证面板与实战永远一致 */
function statValOf(sp,key,lv,trait,shadow,shiny){
  if(!sp) return 0;
  return statVal(sp,key,lv,trait,shadow,shiny);
}
/* v29：宠物详情面板（队伍 / 仓库 / 换宠界面点击宠物行都会打开它） */
function appendTypePills(parent, sp){
  typesOf(sp).forEach(function(tp){
    var tg=document.createElement("span");
    tg.className="type-tag"+(tp!=="nor"?" t-"+tp:"");
    tg.textContent=TYPE_NAME[tp]||tp;
    parent.appendChild(tg);
  });
}
function hpBarCls(ratio){ return ratio<=0.25?"low":(ratio<=0.55?"mid":""); }
function makeMoveCard(id, curPp, isLocked){
  var mv=MOVES[id]; if(!mv) return null;
  var c=document.createElement("div"); c.className="learn-card";
  var top=document.createElement("div"); top.className="lc-top";
  var tg=document.createElement("span"); tg.className="type-tag"+(mv.type!=="nor"?" t-"+mv.type:"");
  tg.textContent=TYPE_NAME[mv.type];
  var nm2=document.createElement("b"); nm2.textContent=mv.name;
  top.appendChild(tg); top.appendChild(nm2);
  var sm=document.createElement("small");
  var mxPp=ppMaxOf(id);
  var ppTxt=(curPp===undefined)?("PP "+mxPp):("PP "+curPp+"/"+mxPp);
  sm.textContent=(mv.power?("威力 "+mv.power):"变化技")+(mv.cat?(" · "+mv.cat):"")+" · "+ppTxt;
  c.setAttribute("data-skill", id);
  c.appendChild(top); c.appendChild(sm);
  if(isLocked){ var lck=document.createElement("span"); lck.className="lc-lock"; lck.textContent="🔒 遗传不可替"; c.appendChild(lck); }
  bindMoveInfo(c, id);
  return c;
}
