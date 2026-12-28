"use strict";
/* SECTION: input */
var keyHeld=null, keyHeldCode=null, keyDirHeld=null, ptrDir=null;
function stopMoveRepeat(){
  keyHeld=null; keyHeldCode=null; keyDirHeld=null; ptrDir=null; moveHoldStart=0;
  if(typeof flushMoveSave==="function") flushMoveSave();
}
function canvasCardinalDir(e){
  if(!canvas) return null;
  var r=canvas.getBoundingClientRect();
  var dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2);
  if(Math.abs(dx)<12 && Math.abs(dy)<12) return null;
  return (Math.abs(dx)>=Math.abs(dy))?(dx>0?[1,0]:[-1,0]):(dy>0?[0,1]:[0,-1]);
}
function bindInput(){
  var mm=$("minimap"); if(mm) mm.addEventListener("click",openBigMinimap);
  var mmb=$("minimap-big"); if(mmb) mmb.addEventListener("click",handleBigMinimapClick);
  var pm=$("panel-minimap"); if(pm) pm.addEventListener("click",function(e){ if(e.target===pm) closeBigMinimap(); });
  if($("mm-nav-go")) $("mm-nav-go").addEventListener("click",closeBigMinimap);
  if($("mm-nav-clr")) $("mm-nav-clr").addEventListener("click",function(){ clearNavTarget(false); renderMinimapQuick(); });
  if($("nav-clear")) $("nav-clear").addEventListener("click",function(e){ e.stopPropagation(); clearNavTarget(false); });
  if($("nav-pill")) $("nav-pill").addEventListener("click",openBigMinimap);
  if(canvas){
    canvas.addEventListener("pointerdown",function(e){
      if(e.button && e.button!==0) return;
      var dxy=canvasCardinalDir(e); if(!dxy) return;
      e.preventDefault();
      stopMoveRepeat();
      var t0=Date.now();
      moveHoldStart=t0; _lastMoveAt=t0; ptrDir=dxy;
      var nowH=heroNow();
      if(!HERO.t0 || nowH>=HERO.t0+HERO.dur-4) move(dxy[0],dxy[1]);
    });
    canvas.addEventListener("pointermove",function(e){
      if(!ptrDir) return;
      var dxy=canvasCardinalDir(e);
      if(dxy) ptrDir=dxy;
    });
    canvas.addEventListener("pointerup",stopMoveRepeat);
    canvas.addEventListener("pointerleave",stopMoveRepeat);
    canvas.addEventListener("pointercancel",stopMoveRepeat);
  }
  var _keyDir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
  window.addEventListener("keydown",function(e){
    var _tg=e.target;
    if(_tg && (_tg.tagName==="INPUT" || _tg.tagName==="TEXTAREA" || _tg.tagName==="SELECT" || _tg.isContentEditable)) return;
    if($("enc-panel")&&!$("enc-panel").classList.contains("hidden")){
      if(e.key==="Enter"||e.key===" "){ e.preventDefault(); encFight(); return; }
    }
    var hasModal=hasOpenModal();
    if((e.key==="Enter"||e.key===" ") && S && S.pos && $("screen-world") && !$("screen-world").classList.contains("hidden")){
      if(!hasModal){
        var curTv=tileAt(S.pos.x,S.pos.y);
        if(curTv===T.HOSP){ e.preventDefault(); stopMoveRepeat(); openHospital(); return; }
        if(curTv===T.GYM){ var _gt=gymAt(S.pos.x,S.pos.y); if(_gt){ e.preventDefault(); stopMoveRepeat(); openGym(_gt); return; } }
        if(curTv===T.LEAGUE){ e.preventDefault(); stopMoveRepeat(); openLeague(); return; }
        if(curTv===T.BLACKMARKET){ e.preventDefault(); stopMoveRepeat(); openBlackMarket(); return; }
        if(typeof tryInteractNearbyStory==="function" && tryInteractNearbyStory()){ e.preventDefault(); stopMoveRepeat(); return; }
        var fd=(HERO.dir==="up"?[0,-1]:(HERO.dir==="down"?[0,1]:(HERO.dir==="left"?[-1,0]:[1,0])));
        var cands=[[S.pos.x,S.pos.y],[S.pos.x+fd[0],S.pos.y+fd[1]],[S.pos.x,S.pos.y-1],[S.pos.x,S.pos.y+1],[S.pos.x-1,S.pos.y],[S.pos.x+1,S.pos.y]];
        for(var ci=0;ci<cands.length;ci++){
          if(tileAt(cands[ci][0],cands[ci][1])===T.SIGN){ e.preventDefault(); stopMoveRepeat(); openSignpost(cands[ci][0],cands[ci][1]); return; }
        }
      }
    }
    var k=(e.key&&e.key.length===1)?e.key.toLowerCase():e.key;
    var d=_keyDir[k];
    if(!d) return;
    if(!$("screen-world") || $("screen-world").classList.contains("hidden") || B || hasModal) return;
    e.preventDefault();
    if(e.repeat || keyHeld===d.join()) return;
    var prevHold=(keyHeld && moveHoldStart) ? moveHoldStart : 0;
    moveHoldStart=prevHold||Date.now(); _lastMoveAt=Date.now();
    keyHeld=d.join(); keyHeldCode=k; keyDirHeld=d;
    var nowH=heroNow();
    if(!HERO.t0 || nowH>=HERO.t0+HERO.dur-4) move(d[0],d[1]);
  });
  window.addEventListener("keyup",function(e){
    var k=(e.key&&e.key.length===1)?e.key.toLowerCase():e.key;
    if(!keyHeldCode || k===keyHeldCode) stopMoveRepeat();
  });
  window.addEventListener("blur",stopMoveRepeat);
}

/* SECTION: boot */
function renderStarter(){
  if(!STARTER_GROUPS.length) STARTER_GROUPS=buildStarterGroups();
  if(!STARTERS.length||!byId(STARTERS[0])) STARTERS=starterPool(3);
  /* 默认停在「玩家上次选的系」；否则草系 */
  if(!STARTER_TAB || !STARTER_GROUPS.some(function(g){ return g.key===STARTER_TAB; })){
    STARTER_TAB=STARTER_GROUPS.length?STARTER_GROUPS[0].key:null;
  }
  var grid=$("starter-grid"); grid.textContent="";
  var sub=$("starter-sub");
  if(sub) sub.textContent="共 "+STARTERS.length+" 只初始伙伴 · 任选 1 只";
  /* 分系标签页 */
  if(STARTER_GROUPS.length>1){
    var tabs=document.createElement("div"); tabs.className="starter-tabs";
    STARTER_GROUPS.forEach(function(g){
      var b=document.createElement("button");
      b.className="btn-sm"+(g.key===STARTER_TAB?" on":"");
      b.textContent=g.label+" "+g.ids.length;
      b.addEventListener("click",function(){ STARTER_TAB=g.key; renderStarter(); });
      tabs.appendChild(b);
    });
    grid.appendChild(tabs);
  }
  var cur=null;
  STARTER_GROUPS.forEach(function(g){ if(g.key===STARTER_TAB) cur=g; });
  var list=(cur?cur.ids:STARTERS).filter(function(id){ return !!byId(id); });
  list.forEach(function(id){
    var sp=byId(id);
    var card=document.createElement("button");
    card.className="st-card";
    var big=document.createElement("div"); big.className="big"; big.textContent=sp.emoji; setAvatar(big, sp);
    var nm=document.createElement("b"); nm.textContent=sp.name;
    var ty=document.createElement("span");
    ty.className=typeClass(sp);
    ty.textContent=typeText(sp);
    var mv=document.createElement("div"); mv.className="st-moves";
    (spPools(sp).p0||sp.moves||[]).slice(0,SKILL_SLOTS).forEach(function(m){
      var mo=MOVES[m];
      var pill=document.createElement("span");
      pill.className="st-mv type-tag t-"+((mo&&mo.type)||"nor");
      pill.textContent=mo?mo.name:m;
      mv.appendChild(pill);
    });
    var src=document.createElement("div"); src.className="src";
    src.textContent=(sp.pk?"宝可梦":sp.kz?"洛克王国":"")+" · HP "+sp.hpBase;
    card.appendChild(big); card.appendChild(nm); card.appendChild(ty); card.appendChild(mv); card.appendChild(src);
    card.addEventListener("click",function(){ chooseStarter(id); });
    grid.appendChild(card);
  });
}
function chooseStarter(id){
  var sp=byId(id);
  var pet=newPet(id);
  /* v20：初始伙伴直接 5 级（原来 1 级太弱，开局体验差） */
  pet.lv=5; pet.exp=0; pet.hp=maxHpOf(pet); ensureMoves(pet);
  S.party.push(pet);
  S.lead=pet.uid;
  S.discovered[id]=1;
  jingle(); save();
  $("screen-starter").classList.add("hidden");
  enterWorld();
  toast("🎉 "+sp.name+" 加入了你的队伍，出发！");
}
function enterWorld(){
  $("screen-title").classList.add("hidden");
  $("screen-starter").classList.add("hidden");
  $("screen-world").classList.remove("hidden");
  /* v18/v99/v106：进入世界同步当前地区提示与主角动画状态 */
  if(typeof updateWorldHint==="function") updateWorldHint();
  if(typeof updateNavPill==="function") updateNavPill();
  if(typeof ensureRegionFogInit==="function") ensureRegionFogInit(curWorldKey());
  syncHeroToPos();
  resizeCanvas(); updateHUD(); save(); startRenderLoop();
  if(typeof requestAnimationFrame==="function") requestAnimationFrame(syncHudOverlayLayout);
}
var map=[], sparkles=[], B=null, TB=null, SPB=null, pendEnc=null;
/* 初始伙伴候选：全部「宝可梦御三家（9 代 ×3）+ 洛克御三家」共 30 只，玩家自己挑一只。
   宝可梦：关东→帕底亚 9 代御三家（27 只）· 洛克：喵喵(草) / 火花(火) / 水蓝蓝(水) */
var POKE_STARTERS={
  grass:["妙蛙种子","菊草叶","木守宫","草苗龟","藤藤蛇","哈力栗","木木枭","敲音猴","新叶喵"],
  fire:["小火龙","火球鼠","火稚鸡","小火焰猴","暖暖猪","火狐狸","火斑喵","炎兔儿","呆火鳄"],
  water:["杰尼龟","小锯鳄","水跃鱼","波加曼","水水獭","呱呱泡蛙","球球海狮","泪眼蜥","润水鸭"]
};
var STARTER_GROUPS=[];        /* [{key,label,ids:[]}] 供界面分组展示 */
function buildStarterGroups(){
  var groups=[{key:"grass",label:"🌿 草系"},{key:"fire",label:"🔥 火系"},{key:"water",label:"💧 水系"}];
  function findByName(nm,src){
    for(var i=0;i<SPECIES.length;i++){ if(SPECIES[i].name===nm && (src==="pk"?SPECIES[i].pk:SPECIES[i].kz)) return SPECIES[i]; }
    return null;
  }
  var out=[];
  groups.forEach(function(g){
    var ids=[];
    (POKE_STARTERS[g.key]||[]).forEach(function(nm){
      var sp=findByName(nm,"pk");
      /* 只收「进化链起点」——御三家都是基础形态，但都带 ev 标记，不能拿 ev 判断 */
      if(sp && !sp.varOf && sp.rarity<=1 && !isEvolvedForm(sp)) ids.push(sp.id);
    });
    (KZ_STARTERS[g.key]||[]).forEach(function(nm){
      var sp=findByName(nm,"kz");
      if(sp && !sp.varOf && !isEvolvedForm(sp)) ids.push(sp.id);
    });
    if(ids.length) out.push({key:g.key,label:g.label,ids:ids});
  });
  return out;
}
var STARTER_TAB=null;
function starterPool(n){
  if(!STARTER_GROUPS.length) STARTER_GROUPS=buildStarterGroups();
  var all=[];
  STARTER_GROUPS.forEach(function(g){ all=all.concat(g.ids); });
  /* 兜底：万一御三家数据没匹配上，退回「非进化形态的常见宠」里抽 */
  if(all.length<(n||3)){
    var pool=SPECIES.filter(function(sp){ return !isEvolvedForm(sp) && !sp.varOf && sp.rarity<=1 && (sp.base||0)>0 && hpBaseOf(sp)<=70; });
    pool.slice(0,n||3).forEach(function(sp){ all.push(sp.id); });
  }
  return all;
}
var STARTERS=starterPool(3);

function updateTitleScreen(){
  var hasSave=!!(S && S.party && S.party.length);
  var btn=$("btn-start");
  if(btn) btn.textContent=hasSave?"继续冒险":"开始冒险";
  var rst=$("btn-title-reset");
  if(rst) rst.classList.toggle("hidden", !hasSave);
  var info=$("title-save");
  if(info){
    info.classList.toggle("hidden", !hasSave);
    if(hasSave){
      var dexGot=0; Object.keys(S.discovered||{}).forEach(function(k){ if(S.discovered[k]) dexGot++; });
      info.textContent="📍 "+curWorld().name+"地区 · 队伍 "+S.party.length+"/"+PARTY_MAX+" · 🏅 "+totalBadgeCount()+"/"+(WORLD_KEYS.length*BADGE_MAX)+" · 📖 "+dexGot;
    }else{
      info.textContent="";
    }
  }
}
function cleanupActiveOverlaysAndTimers(){
  if(pendEnc && pendEnc.h){ clearTimeout(pendEnc.h); pendEnc=null; }
  if(typeof clearSlotTimers==="function") clearSlotTimers();
  if(typeof stopHomeTick==="function") stopHomeTick();
  if(typeof resetHomeTransientState==="function") resetHomeTransientState();
  if(typeof hideMoveInfo==="function") hideMoveInfo();
  if(typeof stopMoveRepeat==="function") stopMoveRepeat();
  if(typeof closeStoryDialog==="function") closeStoryDialog(false);
  ["screen-battle","swap-panel","panel-dex","panel-shop","panel-blackmarket","panel-item-use","panel-hosp","panel-home","panel-petinfo","panel-learn","panel-evo","panel-trainer","panel-worldmap","panel-gym","panel-minimap","panel-sign","panel-confirm","enc-panel","panel-quest","panel-dialog"].forEach(function(id){
    if($(id)) $(id).classList.add("hidden");
  });
  if(typeof syncAuthBodyClass==="function") syncAuthBodyClass(false);
  if($("hud")) $("hud").classList.remove("drawer-open");
  if($("hud-more-menu")) $("hud-more-menu").classList.add("hidden");
}
function bindAuthControls(){
  if($("title-account")) $("title-account").addEventListener("click",function(){ openAuthModal(); });
  if($("btn-account")) $("btn-account").addEventListener("click",function(){ openAuthModal(); });
  if($("btn-save-export")) $("btn-save-export").addEventListener("click",exportSaveFile);
  if($("btn-save-import")) $("btn-save-import").addEventListener("click",function(){ if($("save-import-file")) $("save-import-file").click(); });
  if($("save-import-file")) $("save-import-file").addEventListener("change",function(e){
    var f=e.target&&e.target.files&&e.target.files[0];
    if(f) importSaveFile(f);
    e.target.value="";
  });
  if($("auth-tab-login")) $("auth-tab-login").addEventListener("click",function(){ setAuthMode("login"); });
  if($("auth-tab-reg")) $("auth-tab-reg").addEventListener("click",function(){ setAuthMode("reg"); });
  if($("auth-switch")) $("auth-switch").addEventListener("click",function(){ openAuthModal("login"); });
  if($("auth-logout")) $("auth-logout").addEventListener("click",function(){
    var tok=AUTH.token;
    storeAuthToken("","");
    if(tok) apiReq("POST","/api/auth/logout").catch(function(){});
    applyLoadedSave(load(SAVE_KEY)||freshSave());
    pendEvo=[]; evoDlg=null; pendLearn=[]; learnDlg=null;
    clearAllStages();
    $("screen-world").classList.add("hidden");
    $("screen-starter").classList.add("hidden");
    $("screen-title").classList.remove("hidden");
    openAuthModal("login");
  });
  if($("auth-form")) $("auth-form").addEventListener("submit",function(ev){
    ev.preventDefault();
    var u=($("auth-user").value||"").trim(), p=$("auth-pass").value||"";
    var err=$("auth-err"), btn=$("auth-submit");
    if(u.length<2||u.length>20){ err.textContent="账号需 2~20 位"; return; }
    if(p.length<4){ err.textContent="密码至少 4 位"; return; }
    err.textContent=""; btn.disabled=true;
    var isReg=(AUTH.mode==="reg");
    apiReq("POST", isReg?"/api/auth/register":"/api/auth/login", {username:u, password:p}).then(function(res){
      btn.disabled=false;
      storeAuthToken(res.token, res.username);
      $("panel-auth").classList.add("hidden");
      if(typeof syncAuthBodyClass==="function") syncAuthBodyClass(false);
      var cloud=res.save, usedGuest=false;
      if(isReg && !cloud){
        var guestSave=load(SAVE_KEY);
        if(guestSave && guestSave.party && guestSave.party.length){ cloud=guestSave; usedGuest=true; }
      }
      if(!cloud){
        var localAcc=load(activeSaveKey());
        if(localAcc && localAcc.party && localAcc.party.length) cloud=localAcc;
      }
      pendEvo=[]; evoDlg=null; pendLearn=[]; learnDlg=null;
      applyLoadedSave(cloud);
      if(usedGuest){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }
      if(cloud){
        try{ localStorage.setItem(activeSaveKey(), JSON.stringify(serializeSaveObj())); }catch(e){}
        flushCloudSave(false);
      }
      if(!S.party.length){
        $("screen-world").classList.add("hidden");
        $("screen-starter").classList.add("hidden");
        $("screen-title").classList.remove("hidden");
        updateTitleScreen();
      }
      toast((isReg?"🎉 注册成功，欢迎 ":"👋 欢迎回来，")+res.username+"！");
    }).catch(function(e){
      btn.disabled=false;
      err.textContent=(e&&e.message)?e.message:"操作失败";
    });
  });
  if(AUTH.online){
    window.addEventListener("pagehide",function(){ if(typeof flushMoveSave==="function") flushMoveSave(); if(AUTH.dirty) flushCloudSave(true); });
    document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden"){ if(typeof flushMoveSave==="function") flushMoveSave(); if(AUTH.dirty) flushCloudSave(true); } });
  }
}
function initAuthOnBoot(){
  updateAuthUI();
  if(!AUTH.online) return;
  var saved=readStoredAuth();
  if(saved && saved.token){
    AUTH.token=saved.token; AUTH.username=saved.username||"";
    updateAuthUI();
    var startBtn=$("btn-start");
    if(startBtn) startBtn.disabled=true;
    apiReq("GET","/api/auth/me").then(function(res){
      storeAuthToken(saved.token, res.username);
      var onTitle=$("screen-title") && !$("screen-title").classList.contains("hidden");
      if(res.save && onTitle){
        applyLoadedSave(res.save);
        try{ localStorage.setItem(activeSaveKey(), JSON.stringify(serializeSaveObj())); }catch(e){}
      }else if(!res.save && onTitle){
        var accLocal=load(activeSaveKey());
        if(accLocal) applyLoadedSave(accLocal);
        if(S && S.party && S.party.length) flushCloudSave(false);
      }
    }).catch(function(e){
      if(e && e.status===401){
        storeAuthToken("","");
        openAuthModal("login");
      }
    }).finally(function(){
      if(startBtn) startBtn.disabled=false;
    });
  }else{
    openAuthModal("login");
  }
}
function boot(){
  var hadSave=false;
  var _bootAcc=readStoredAuth();
  if(_bootAcc && _bootAcc.username){ AUTH.token=_bootAcc.token||""; AUTH.username=_bootAcc.username; }
  try{ hadSave=!!localStorage.getItem(activeSaveKey()); }catch(e){}
  var initRaw=load(activeSaveKey()) || (_bootAcc ? load(SAVE_KEY) : null);
  applyLoadedSave(initRaw);
  if(SAVE_INVALID && hadSave){
    SAVE_INVALID=false;
    setTimeout(function(){ toast("📚 图鉴大更新！旧存档的宠物已不在新图鉴中，已为你重新开始"); },600);
  }
  bindInput();
  bindAuthControls();
  initAuthOnBoot();
  $("btn-start").addEventListener("click",function(){
    beep(660,.1);
    if(!S.party.length){
      $("screen-title").classList.add("hidden");
      renderStarter();
      $("screen-starter").classList.remove("hidden");
    }else{ enterWorld(); }
  });
  $("btn-dex").addEventListener("click",openDex);
  if($("tab-dex-list")) $("tab-dex-list").addEventListener("click",function(){ setDexTab("list"); });
  if($("tab-dex-mile")) $("tab-dex-mile").addEventListener("click",function(){ setDexTab("mile"); });
  var _btr=$("btn-title-reset"); if(_btr) _btr.addEventListener("click",openConfirmReset);
  var _bw=$("btn-world"); if(_bw) _bw.addEventListener("click",openWorldMap);

  $("btn-home").addEventListener("click",openHome);
  $("btn-trainer").addEventListener("click",openBadgeList);   /* v29：训练师名册 → 徽章收集 */
  $("btn-shop").addEventListener("click",openShop);
  if(typeof bindStoryUI==="function") bindStoryUI();
  /* v30b：队内切磋入口已按用户要求移除 */
  /* v17 学习/调整技能弹窗 */
  $("learn-x").addEventListener("click",function(){
    if(learnDlg && learnDlg.mode==="learn"){ skipLearn(); }
    else { closeLearnDialog(); }
  });
  $("learn-skip").addEventListener("click",function(){
    if(learnDlg && learnDlg.mode==="learn"){ skipLearn(); }
    else { closeLearnDialog(); }
  });
  $("learn-confirm").addEventListener("click",function(){
    var d=learnDlg; if(!d) return;
    if(d.mode!=="learn"){ closeLearnDialog(); return; }
    if(!d.pick){ toast("先在左边挑一个要学的新技能"); return; }
    /* 技能没满就直接加上，满了让玩家点右侧要替换的那个 */
    if(d.pet.moves.length<SKILL_SLOTS){ doLearn(d.pet,d.node,d.pick,null); return; }
    toast("点右边一个旧技能，把它换掉");
  });


  setInterval(function(){ if(S && $("btn-home") && !$("screen-world").classList.contains("hidden")){ var _egN=readyEggCount(), _hpE=totalHomePendingExp(); $("btn-home").textContent=_egN>0?"🏡 家园 🥚":(_hpE>=50?"🏡 家园 ✨":"🏡 家园"); } }, 30000);
  /* v29：道馆弹窗的按钮 —— 有待挑战的道馆就直接开打 */
if($("gym-ok")) $("gym-ok").addEventListener("click",function(){
  $("panel-gym").classList.add("hidden");
  var _t=gymPending; gymPending=null;
  if(_t && !B) beginGymBattle(_t);
});
  document.querySelectorAll("[data-close]").forEach(function(b){
    b.addEventListener("click",function(){
      hideMoveInfo();
      var cid=b.dataset.close;
      if(cid==="panel-home") stopHomeTick();
      if(cid==="panel-auth" && typeof syncAuthBodyClass==="function") syncAuthBodyClass(false);
      $(cid).classList.add("hidden");
    });
  });
  if($("btn-hud-more") && $("hud-more-menu")){
    $("btn-hud-more").addEventListener("click",function(e){
      e.stopPropagation();
      $("hud-more-menu").classList.toggle("hidden");
    });
    $("hud-more-menu").addEventListener("click",function(e){
      if(e.target && e.target.closest && e.target.closest("button")) $("hud-more-menu").classList.add("hidden");
    });
  }
  if($("btn-hud-drawer") && $("hud")){
    $("btn-hud-drawer").addEventListener("click",function(e){
      e.stopPropagation();
      $("hud").classList.toggle("drawer-open");
    });
    $("hud").querySelectorAll(".btns button").forEach(function(nb){
      if(nb.id==="btn-hud-more" || nb.id==="btn-hud-drawer") return;
      nb.addEventListener("click",function(){ $("hud").classList.remove("drawer-open"); });
    });
  }
  document.addEventListener("click",function(e){
    if($("hud-more-menu") && !$("hud-more-menu").classList.contains("hidden")){
      if(!e.target.closest("#hud-more-menu") && !e.target.closest("#btn-hud-more")) $("hud-more-menu").classList.add("hidden");
    }
    if($("hud") && $("hud").classList.contains("drawer-open") && !e.target.closest("#hud")) $("hud").classList.remove("drawer-open");
  });
  if($("btn-mute")){
    $("btn-mute").textContent=SFX_MUTED?"🔇 音效：关":"🔊 音效：开";
    $("btn-mute").addEventListener("click",function(){
      SFX_MUTED=!SFX_MUTED;
      try{ localStorage.setItem("catch_pet_mute", SFX_MUTED?"1":"0"); }catch(e){}
      $("btn-mute").textContent=SFX_MUTED?"🔇 音效：关":"🔊 音效：开";
      toast(SFX_MUTED?"🔇 已静音":"🔊 已开启音效");
    });
  }
  if($("btn-battle-spd")){
    $("btn-battle-spd").textContent=BATTLE_SPEED===2?"⚡ 2×":"⚡ 1×";
    $("btn-battle-spd").addEventListener("click",function(){
      BATTLE_SPEED=(BATTLE_SPEED===2)?1:2;
      try{ localStorage.setItem("catch_pet_spd", String(BATTLE_SPEED)); }catch(e){}
      $("btn-battle-spd").textContent=BATTLE_SPEED===2?"⚡ 2×":"⚡ 1×";
    });
  }
  $("btn-reset").addEventListener("click",openConfirmReset);
  $("confirm-yes").addEventListener("click",function(){
    $("panel-confirm").classList.add("hidden");
    var fn=_confirmCb||doResetSave; _confirmCb=null; fn();
  });
  $("confirm-no").addEventListener("click",function(){ _confirmCb=null; $("panel-confirm").classList.add("hidden"); });
  $("enc-fight").addEventListener("click",encFight);
  $("enc-flee").addEventListener("click",encFlee);
  if($("enc-x")) $("enc-x").addEventListener("click",encFlee);
  $("btn-switch").addEventListener("click",function(){ if(B&&(!B.busy||selfHp()<=0)) openSwap(false); });
  $("btn-flee").addEventListener("click",tryFlee);
  $("btn-flee-top").addEventListener("click",tryFlee);
  if($("evo-x")) $("evo-x").addEventListener("click",deferBranchEvo);
  if($("evo-defer")) $("evo-defer").addEventListener("click",deferBranchEvo);
  window.addEventListener("resize",function(){ if(!$("screen-world").classList.contains("hidden")){ if(window.innerWidth<=640 && DOCK_OPEN.party && DOCK_OPEN.bag){ setSideDock("party",false,false); setSideDock("bag",false,false); } resizeCanvas(); syncHudOverlayLayout(); } });
  window.addEventListener("keydown",function(e){
    var _tg=e.target;
    if(_tg && (_tg.tagName==="INPUT" || _tg.tagName==="TEXTAREA" || _tg.tagName==="SELECT" || _tg.isContentEditable)) return;
    if(B && !B.busy && !$("screen-battle").classList.contains("hidden") && !($("swap-panel")&&!$("swap-panel").classList.contains("hidden")) && !($("panel-confirm")&&!$("panel-confirm").classList.contains("hidden"))){
      var bk=(e.key||"").toLowerCase();
      if(bk>="1" && bk<="4"){
        var mbs=document.querySelectorAll("#move-row .move-btn");
        var mb=mbs[Number(bk)-1];
        if(mb && !mb.disabled){ e.preventDefault(); mb.click(); return; }
      }else if(bk==="b" && B.mode==="wild"){
        var bb=Array.from(document.querySelectorAll("#ball-row .item-btn")).find(function(x){ return !x.disabled; });
        if(bb){ e.preventDefault(); bb.click(); return; }
      }else if(bk==="r" && $("btn-flee") && !$("btn-flee").disabled){
        e.preventDefault(); $("btn-flee").click(); return;
      }
    }
    if(e.key==="Escape"){
      if($("hud-more-menu")) $("hud-more-menu").classList.add("hidden");
      if($("hud")) $("hud").classList.remove("drawer-open");
      var escOrder=["panel-auth","panel-dialog","panel-quest","panel-evo","panel-confirm","panel-learn","panel-petinfo","panel-item-use","enc-panel","panel-home","panel-sign","panel-minimap","panel-dex","panel-shop","panel-hosp","panel-blackmarket","panel-trainer","panel-worldmap","panel-gym"];
      for(var ei=0;ei<escOrder.length;ei++){
        var eid=escOrder[ei], eel=$(eid);
        if(eel && !eel.classList.contains("hidden")){
          if(eid==="panel-auth"){ if($("auth-close") && !$("auth-close").classList.contains("hidden")){ eel.classList.add("hidden"); if(typeof syncAuthBodyClass==="function") syncAuthBodyClass(false); } break; }
          if(eid==="panel-dialog") closeStoryDialog(true);
          else if(eid==="panel-evo") deferBranchEvo();
          else if(eid==="panel-confirm"){ _confirmCb=null; eel.classList.add("hidden"); }
          else if(eid==="panel-learn"){ if(learnDlg&&learnDlg.mode==="learn") skipLearn(); else closeLearnDialog(); }
          else if(eid==="enc-panel") encFlee();
          else if(eid==="panel-home"){ stopHomeTick(); eel.classList.add("hidden"); }
          else if(eid==="panel-minimap") closeBigMinimap();
          else eel.classList.add("hidden");
          break;
        }
      }
    }
  });
  updateHUD();
  initSideDocks();
  updateTitleScreen();
}
function tryFlee(){
  if(!B||B.busy) return;
  if(B.mode==="wild"){
    var meP=selfPet(), meSp=leadSp();
    var isGhost=(meP&&meSp&&fighterTypes(meP,meSp).indexOf("ghost")>=0);
    if(!isGhost && meP && (vsGet(meP,"trapped") || vsGet(meP,"trapT")>0 || vsGet(meP,"ingrain"))){
      toast("🔒 当前被束缚/扎根，无法逃跑！");
      return;
    }
  }
  B.busy=true;
  if(B.mode==="spar"){
    log("你举起手：「就练到这儿吧！」");
    setTimeout(endSpar,420);
    return;
  }
  if(B.mode==="trainer"){
    log("你收起精灵球：「这场我认输。」");
    beep(220,.15);
    setTimeout(function(){ wipedRetreat(); },420);
    return;
  }
  if(Math.random()<0.7){ log("你抱起伙伴溜了溜了……"); setTimeout(closeBattle,420); }
  else{ log("没撤掉！被它拦了下来！"); enemyTurnSoon(); }
}
boot();
