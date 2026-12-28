"use strict";
/* ══ v1.2.13 家园系统 + v1.2.15 方案 A 孵蛋暖箱 ══ */
var HOME_MAX_SEC=86400, EGG_SLOTS=1, EGG_SHINY_RATE=1/64;
var homeTickTmr=null, homeTab="idle", breedPick=[null,null], homeDragActive=false;
var _EVO_PARENT_CACHE=null;
function evoRootOf(spId){
  if(!_EVO_PARENT_CACHE){
    _EVO_PARENT_CACHE={};
    Object.keys(EVO).forEach(function(fk){
      var ev=EVO[fk]; if(!ev) return;
      var tos=Array.isArray(ev.to)?ev.to:[ev.to];
      tos.forEach(function(tk){ if(!_EVO_PARENT_CACHE[tk]) _EVO_PARENT_CACHE[tk]=fk; });
    });
  }
  var cur=spId, guard=0;
  while(_EVO_PARENT_CACHE[cur] && guard++<8) cur=_EVO_PARENT_CACHE[cur];
  return cur;
}
function eggHatchMs(sp){
  var r=(sp&&sp.rarity)||0;
  var base=r===2?(120*60*1000):(r===1?(60*60*1000):(20*60*1000));
  return Math.round(base*(typeof abHatchSpeedMul==="function"?abHatchSpeedMul():1));
}
function resetHomeTransientState(){
  breedPick=[null,null];
  homeDragActive=false;
  homeQ=""; homeType=""; homeSex=""; homeShiny=false; homeSort="default";
}
function eggSafeHatchMs(egg){
  return Math.max(1000, (egg && typeof egg.hatchMs==="number" && isFinite(egg.hatchMs) && egg.hatchMs>0) ? egg.hatchMs : 1200000);
}
function eggRemainMs(egg, nowMs){
  if(!egg) return 0;
  var now=nowMs||Date.now();
  var hMs=eggSafeHatchMs(egg);
  var born=(typeof egg.bornAt==="number" && isFinite(egg.bornAt) && egg.bornAt>0) ? Math.min(egg.bornAt, now) : now;
  return clamp((born+hMs)-now, 0, hMs);
}
function readyEggCount(nowMs){
  if(!S || !S.eggs || !S.eggs.length) return 0;
  var now=nowMs||Date.now(), c=0;
  S.eggs.forEach(function(eg){ if(eggRemainMs(eg, now)<=0) c++; });
  return c;
}
function checkBreedPair(pA, pB){
  if(!pA || !pB || pA.uid===pB.uid) return {ok:false, msg:"请选择 2 只不同的家园伙伴"};
  var aDit=isDitto(pA.sp), bDit=isDitto(pB.sp);
  if(aDit && bDit) return {ok:false, msg:"两只百变怪无法产蛋"};
  if(aDit || bDit){
    var other=aDit?pB:pA;
    var babySpId=evoRootOf(other.sp), babySp=byId(babySpId);
    if(!babySp) return {ok:false, msg:"无法识别子代物种"};
    var dadM=(other.sex==="M")?other:null;
    var dmList=dadM?movesOf(dadM).filter(function(id){ return !!MOVES[id]; }):[];
    return {ok:true, ditto:true, babySpId:babySpId, babySp:babySp, dad:dadM, mom:(other.sex==="F"?other:null), inheritTrait:null, dadMoves:dmList, hatchMs:eggHatchMs(babySp)};
  }
  if(!((pA.sex==="M"&&pB.sex==="F")||(pA.sex==="F"&&pB.sex==="M"))){
    return {ok:false, msg:"需选择一公一母（♂+♀），或搭配百变怪"};
  }
  var dad=(pA.sex==="M")?pA:pB, mom=(pA.sex==="F")?pA:pB;
  var spD=byId(dad.sp), spM=byId(mom.sp);
  if(!spD || !spM) return {ok:false, msg:"物种数据无效"};
  var sameFam=(evoRootOf(dad.sp)===evoRootOf(mom.sp));
  var tsD=typesOf(spD), tsM=typesOf(spM);
  var sameType=tsD.some(function(t){ return tsM.indexOf(t)>=0; });
  if(!sameFam && !sameType) return {ok:false, msg:"双方需同家族或至少有 1 个共同属性"};
  var babySpId2=evoRootOf(mom.sp), babySp2=byId(babySpId2)||spM;
  var dmList2=movesOf(dad).filter(function(id){ return !!MOVES[id]; });
  return {ok:true, ditto:false, babySpId:babySpId2, babySp:babySp2, dad:dad, mom:mom, inheritTrait:dad.trait, dadMoves:dmList2, hatchMs:eggHatchMs(babySp2)};
}
function startBreedEgg(){
  if(!S) return;
  S.eggs=S.eggs||[];
  if(S.eggs.length>=EGG_SLOTS){ toast("当前已有蛋正在孵化"); return; }
  var pA=findPet(breedPick[0]), pB=findPet(breedPick[1]);
  if(!pA || S.box.indexOf(pA)<0 || !pB || S.box.indexOf(pB)<0){ toast("请拖入 2 只家园伙伴"); return; }
  var chk=checkBreedPair(pA, pB);
  if(!chk.ok){ toast(chk.msg); return; }
  var tr=chk.ditto ? randTrait() : (TRAITS[chk.inheritTrait]?chk.inheritTrait:randTrait());
  var eggMv=null;
  if(chk.dadMoves && chk.dadMoves.length){
    var dmgMvs=chk.dadMoves.filter(function(id){ return MOVES[id] && MOVES[id].power>0; });
    var pickPool=dmgMvs.length?dmgMvs:chk.dadMoves;
    eggMv=pickPool[ri(0, pickPool.length-1)];
  }
  var abInf=(typeof abInheritForEgg==="function")?abInheritForEgg(pA, pB, chk.babySpId):{ability:null,abSlot:0};
  var eg={
    id:"eg-"+(S.uidSeq++),
    sp:chk.babySpId,
    trait:tr,
    ability:abInf.ability,
    abSlot:abInf.abSlot,
    eggMove:eggMv,
    shiny:(Math.random()<EGG_SHINY_RATE)?1:0,
    bornAt:Date.now(),
    hatchMs:chk.hatchMs
  };
  S.eggs.push(eg);
  breedPick=[null,null];
  jingle(); save(); updateHUD(); openHome();
  toast("🥚 产下了「"+chk.babySp.name+"」的蛋！"+(chk.ditto?"（性格已重刷）":("（继承性格："+trOf(tr).name+"）")));
}
function hatchEgg(eggId){
  if(!S || !S.eggs) return;
  var idx=-1;
  for(var i=0;i<S.eggs.length;i++) if(S.eggs[i].id===eggId){ idx=i; break; }
  if(idx<0) return;
  var eg=S.eggs[idx];
  if(eggRemainMs(eg)>0){ toast("还没到孵化时间呢～"); return; }
  var sp=byId(eg.sp); if(!sp) return;
  S.eggs.splice(idx,1);
  var pet=newPet(sp.id);
  pet.trait=TRAITS[eg.trait]?eg.trait:randTrait();
  if(eg.ability && typeof abDef==="function" && abDef(eg.ability)){ pet.ability=eg.ability; pet.abSlot=eg.abSlot; }
  if(eg.shiny){ pet.shiny=1; markShinyDex(sp.id); pet.hp=maxHpOf(pet); }
  if(eg.eggMove && MOVES[eg.eggMove]){
    pet.eggMove=eg.eggMove;
    ensureMoves(pet);
    pet.pp=null; syncPP(pet); healPP(pet);
  }
  S.discovered[sp.id]=1;
  var toBox=false;
  if(S.party.length<PARTY_MAX) S.party.push(pet);
  else{ putPetInHome(pet); toBox=true; }
  if(!toBox && !selfPet()) S.lead=pet.uid;
  S.story=S.story||{}; S.story.eggsHatched=(S.story.eggsHatched||0)+1;
  if(pet.shiny) shinyJingle(); else jingle();
  save(); updateHUD(); openHome();
  toast((pet.shiny?"✨ 孵出闪光 ":"🐣 孵出了 ")+sp.name+sexMeta(pet.sex).sym+"（"+trOf(pet.trait).name+(pet.ability?(" · "+abName(pet.ability)+(abIsHidden(pet)?"梦特":"")):"")+"）"+(toBox?" · 已放进家园":" · 已加入队伍"));
}
function putPetInHome(pet){
  if(!pet || !S || !S.box) return;
  pet.homeTs=Date.now();
  pet.homeBank=0;
  S.box.push(pet);
}
function homeLvCap(){
  if(!S || !S.party || !S.party.length) return 10;
  var mx=10;
  S.party.forEach(function(p){ if(p && (p.lv||1)>mx) mx=p.lv||1; });
  return Math.min(100, mx);
}
function homeExpPerHour(lv){
  var L=clamp(lv||1,1,100);
  return Math.round(25 + L*4.5 + L*L*0.18);
}
function homeExpPerMin(lv){
  return Math.max(1, Math.round(homeExpPerHour(lv)/60));
}
function homePendingExp(p, nowMs){
  var cap=homeLvCap();
  if(!p || (p.lv||1)>=100) return {exp:0, sec:0, rateHr:0, capped:false, cap:100};
  if(p.hp<=0) return {exp:0, sec:0, rateHr:0, capped:false, cap:cap, faint:true};
  if((p.lv||1)>=cap) return {exp:0, sec:0, rateHr:0, capped:true, cap:cap};
  var now=nowMs||Date.now();
  var ts=(typeof p.homeTs==="number" && p.homeTs>0 && p.homeTs<=now) ? p.homeTs : now;
  var sec=Math.min(HOME_MAX_SEC, Math.max(0, Math.floor((now-ts)/1000)));
  var rateHr=homeExpPerHour(p.lv);
  var exp=(p.homeBank||0)+Math.floor(rateHr*sec/3600);
  return {exp:exp, sec:sec, rateHr:rateHr, capped:false, cap:cap};
}
function totalHomePendingExp(nowMs){
  if(!S || !S.box || !S.box.length) return 0;
  var now=nowMs||Date.now(), tot=0;
  S.box.forEach(function(p){ tot+=homePendingExp(p, now).exp; });
  return tot;
}
function fmtIdleDur(sec){
  if(!sec || sec<60) return (sec||0)+"秒";
  var m=Math.floor(sec/60), h=Math.floor(m/60), rm=m%60;
  return h>0 ? (h+"小时"+(rm?rm+"分":"")) : (m+"分");
}
function applyHomeExpToPet(p, amt){
  var cap=homeLvCap();
  if(!p || (p.lv||1)>=cap || amt<=0 || p.hp<=0){
    if(p && (p.lv||1)>=cap){ p.homeTs=Date.now(); p.homeBank=0; }
    return {lv0:(p&&p.lv)||1, lv1:(p&&p.lv)||1, lvGain:0, expGot:0};
  }
  var lv0=p.lv||1, exp0=p.exp||0, spOwn=byId(p.sp), add=Math.max(1, Math.round(amt));
  var expRem=add, expUsed=0;
  p.exp=exp0;
  while(p.lv<cap && expRem>0){
    var need=expNeed(p.lv,spOwn), gap=Math.max(0, need-p.exp);
    if(expRem>=gap){
      expRem-=gap; expUsed+=gap;
      p.exp=0;
      p.lv++;
      var hpGain=maxHpAt(spOwn,p.lv,!!p.shiny)-maxHpAt(spOwn,p.lv-1,!!p.shiny);
      if(p.hp>0) p.hp=Math.min(maxHpOf(p), Math.round(p.hp+Math.max(1,hpGain)));
      LEARN_NODES.forEach(function(node){
        if(p.lv>=node && (p.learned||[]).indexOf(node)<0) queueLearn(p, node, true);
      });
    }else{
      p.exp+=expRem; expUsed+=expRem; expRem=0;
    }
  }
  if(p.lv>=cap) p.exp=0;
  p.homeTs=Date.now(); p.homeBank=0;
  return {lv0:lv0, lv1:p.lv, lvGain:p.lv-lv0, expGot:expUsed};
}
function claimHomeExp(targetPet, silent){
  if(!S || !S.box) return {totalExp:0, lvUps:[]};
  var now=Date.now(), list=targetPet ? [targetPet] : S.box.slice();
  var totalExp=0, lvUps=[];
  list.forEach(function(p){
    var info=homePendingExp(p, now);
    if(info.exp<=0) return;
    var res=applyHomeExpToPet(p, info.exp);
    totalExp+=res.expGot;
    if(res.lvGain>0){
      var sp=byId(p.sp);
      lvUps.push((sp?sp.name:"伙伴")+" Lv."+res.lv0+"→"+res.lv1);
    }
  });
  if(totalExp>0){
    runEvoCheck();
    save();
    updateHUD();
  }
  if(!silent){
    if(totalExp>0){
      jingle();
      toast("✨ 领取挂机经验 +"+totalExp+" EXP"+(lvUps.length?(" · "+lvUps.slice(0,3).join("、")):""));
      if(!maybeEvoPopup()) maybeLearnPopup();
    }else{
      toast("暂无可领取的挂机经验");
    }
    if($("panel-home") && !$("panel-home").classList.contains("hidden")) openHome();
  }
  return {totalExp:totalExp, lvUps:lvUps};
}
function stopHomeTick(){
  if(homeTickTmr){ clearInterval(homeTickTmr); homeTickTmr=null; }
}
function findSlot(uid){
  var i, u=String(uid);
  for(i=0;i<S.party.length;i++) if(String(S.party[i].uid)===u) return {arr:S.party,i:i};
  for(i=0;i<S.box.length;i++) if(String(S.box[i].uid)===u) return {arr:S.box,i:i};
  return null;
}
function setHomeTab(t){ homeTab=(t==="breed")?"breed":"idle"; openHome(); }
function homeAssetUrl(name){
  return "assets/"+name+".webp?v="+encodeURIComponent(GAME_VERSION);
}
function homeBgUrl(name){
  return "../assets/"+name+".webp?v="+encodeURIComponent(GAME_VERSION);
}
var RANCH_SLOTS=[
  {x:14,y:58},{x:33,y:54},{x:53,y:59},{x:72,y:55},{x:87,y:60},
  {x:22,y:73},{x:43,y:76},{x:64,y:72},{x:82,y:77},{x:12,y:85},
  {x:36,y:87},{x:58,y:86}
];
function homeUidHash(uid){
  var s=String(uid||"0"), h=0;
  for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))&0x7fffffff;
  return h;
}
function ranchDropCoords(stageEl, cx, cy){
  if(!stageEl) return null;
  var r=stageEl.getBoundingClientRect();
  if(!r.width || !r.height) return null;
  return {
    x: clamp(Math.round(((cx-r.left)/r.width)*100), 10, 90),
    y: clamp(Math.round(((cy-r.top)/r.height)*100), 46, 88)
  };
}
function movePartyToHome(pet, coords){
  if(!pet) return;
  var chk=canLeaveParty(pet, null);
  if(!chk.ok){ toast(chk.msg); return; }
  var idx=S.party.indexOf(pet); if(idx<0) return;
  S.party.splice(idx,1);
  if(S.box.length>=RANCH_SLOTS.length){
    pet.homeTs=Date.now(); pet.homeBank=0;
    S.box.unshift(pet);
  }else{
    putPetInHome(pet);
  }
  if(coords){ pet.ranchX=coords.x; pet.ranchY=coords.y; }
  else{ delete pet.ranchX; delete pet.ranchY; }
  if(S.lead===pet.uid) S.lead=pickFallbackLead();
  save(); updateHUD(); openHome();
  toast("🏡 "+byId(pet.sp).name+" 已送入牧场");
}
function moveHomeToParty(pet){
  if(!pet) return;
  if(S.party.length>=PARTY_MAX){ toast("队伍已满，拖到随身精灵上可直接互换"); return; }
  var res=claimHomeExp(pet, true);
  var idx=S.box.indexOf(pet); if(idx>=0) S.box.splice(idx,1);
  delete pet.ranchX; delete pet.ranchY;
  S.party.push(pet);
  if(!selfPet()) S.lead=pet.uid;
  save(); updateHUD(); openHome();
  toast("🎒 "+byId(pet.sp).name+" 回到队伍！"+(res.totalExp>0?("（结算 +"+res.totalExp+" EXP）"):""));
  if(!maybeEvoPopup()) maybeLearnPopup();
}
function swapHomeAndParty(uidA, uidB){
  var A=findSlot(uidA), C=findSlot(uidB);
  if(!A || !C || A.arr===C.arr) return;
  var pa=A.arr[A.i], pb=C.arr[C.i];
  var partyPet=(A.arr===S.party)?pa:pb, boxPet=(A.arr===S.box)?pa:pb;
  var chk=canLeaveParty(partyPet, boxPet);
  if(!chk.ok){ toast(chk.msg); return; }
  claimHomeExp(boxPet, true);
  var rx=boxPet.ranchX, ry=boxPet.ranchY;
  A.arr[A.i]=pb; C.arr[C.i]=pa;
  partyPet.homeTs=Date.now(); partyPet.homeBank=0;
  if(rx!==undefined) partyPet.ranchX=rx; if(ry!==undefined) partyPet.ranchY=ry;
  delete boxPet.ranchX; delete boxPet.ranchY;
  if(S.lead===partyPet.uid){
    S.lead=(boxPet.hp>0)?boxPet.uid:pickFallbackLead();
  }
  save(); updateHUD(); openHome();
  toast("🔁 "+byId(pa.sp).name+" ⇄ "+byId(pb.sp).name);
  if(!maybeEvoPopup()) maybeLearnPopup();
}
function placeNurseryPet(petUid, slotIdx){
  if((S.eggs||[]).length>=EGG_SLOTS) return;
  var p=findPet(petUid); if(!p || S.box.indexOf(p)<0) return;
  if(slotIdx===0 || slotIdx===1){
    var other=1-slotIdx;
    if(breedPick[other]===petUid) breedPick[other]=breedPick[slotIdx];
    breedPick[slotIdx]=petUid;
  }else{
    if(breedPick[0]===petUid || breedPick[1]===petUid) return;
    if(!breedPick[0]) breedPick[0]=petUid;
    else breedPick[1]=petUid;
  }
  openHome();
}
function resolveHomeDrop(source, slotIdx, pet, cx, cy){
  var hit=document.elementFromPoint(cx, cy);
  if(!hit) return null;
  if(homeTab==="breed"){
    if(source==="box"){
      if((S.eggs||[]).length>=EGG_SLOTS) return null;
      var sl=hit.closest("[data-nursery-slot]");
      if(sl) return {type:"toNursery", slotIdx:Number(sl.getAttribute("data-nursery-slot")), hiEl:sl, hiCls:"drop-zone-hi"};
      var nz=hit.closest("[data-drop-zone='nursery']");
      if(nz) return {type:"toNursery", slotIdx:-1, hiEl:nz, hiCls:"drop-zone-hi"};
      return null;
    }
    if(source==="nursery"){
      var sl2=hit.closest("[data-nursery-slot]");
      if(sl2){
        var ti=Number(sl2.getAttribute("data-nursery-slot"));
        if(ti!==slotIdx) return {type:"swapNursery", slotIdx:ti, hiEl:sl2, hiCls:"drop-zone-hi"};
        return null;
      }
      if(!hit.closest("[data-drop-zone='nursery']")){
        return {type:"removeNursery", slotIdx:slotIdx};
      }
      return null;
    }
    return null;
  }
  if(source==="party"){
    var bCard=hit.closest("[data-box-uid]");
    if(bCard) return {type:"swap", uid:bCard.getAttribute("data-box-uid"), hiEl:bCard, hiCls:"drop-swap-hi"};
    var st=hit.closest(".ranch-stage");
    if(st) return {type:"toHome", coords:ranchDropCoords(st, cx, cy), hiEl:st, hiCls:"drop-zone-hi"};
    var rz=hit.closest("[data-drop-zone='ranch']");
    if(rz) return {type:"toHome", coords:null, hiEl:rz, hiCls:"drop-zone-hi"};
    return null;
  }
  if(source==="box" || source==="ranch"){
    var pCard=hit.closest("[data-party-uid]");
    if(pCard) return {type:"swap", uid:pCard.getAttribute("data-party-uid"), hiEl:pCard, hiCls:"drop-swap-hi"};
    var pz=hit.closest("[data-drop-zone='party']");
    if(pz) return {type:"toParty", hiEl:pz, hiCls:"drop-zone-hi"};
    if(source==="ranch"){
      var st2=hit.closest(".ranch-stage");
      if(st2) return {type:"moveRanch", coords:ranchDropCoords(st2, cx, cy), hiEl:st2, hiCls:"drop-zone-hi"};
    }
    return null;
  }
  return null;
}
function clearHomeDropHi(){
  document.querySelectorAll("#panel-home .drop-zone-hi").forEach(function(n){ n.classList.remove("drop-zone-hi"); });
  document.querySelectorAll("#panel-home .drop-swap-hi").forEach(function(n){ n.classList.remove("drop-swap-hi"); });
}
function bindHomeDrag(el, opts){
  var pet=opts.pet;
  el.classList.add("home-draggable");
  el.addEventListener("click", function(ce){
    if(el._hdSkipClick){
      el._hdSkipClick=false;
      ce.preventDefault();
      ce.stopPropagation();
    }
  }, true);
  el.addEventListener("pointerdown", function(ev){
    if(ev.target && ev.target.closest && ev.target.closest("button.mini-btn")) return;
    if(ev.button!==undefined && ev.button!==0) return;
    if(homeDragActive) return;
    var activePtrId=ev.pointerId;
    var immediate=(ev.pointerType==="mouse") || opts.source==="ranch" || opts.source==="nursery" || !!(ev.target && ev.target.closest && ev.target.closest(".ico"));
    if(immediate) ev.preventDefault();
    var sx=ev.clientX, sy=ev.clientY, dragged=false, cancelled=false, ghost=null, holdTmr=null, lastDrop=null;
    var preventScroll=function(te){ if(dragged) te.preventDefault(); };
    var startDrag=function(cx, cy){
      if(dragged || cancelled) return;
      dragged=true;
      homeDragActive=true;
      el.classList.add("home-dragging");
      var sp=byId(pet.sp);
      ghost=document.createElement("div"); ghost.className="home-drag-ghost";
      var ga=document.createElement("span"); ga.className="hdg-ava";
      ga.textContent=sp?sp.emoji:"❔";
      if(sp) setAvatar(ga, sp, "", !!pet.shiny);
      var gt=document.createElement("span"); gt.className="hdg-tag";
      gt.textContent=(sp?sp.name:pet.sp)+" Lv."+pet.lv;
      ghost.appendChild(ga); ghost.appendChild(gt);
      ghost.style.left=cx+"px"; ghost.style.top=cy+"px";
      document.body.appendChild(ghost);
      document.addEventListener("touchmove", preventScroll, {passive:false});
    };
    var cleanup=function(){
      if(holdTmr){ clearTimeout(holdTmr); holdTmr=null; }
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      document.removeEventListener("touchmove", preventScroll, {passive:false});
      el.classList.remove("home-dragging");
      if(ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      ghost=null;
      clearHomeDropHi();
      homeDragActive=false;
    };
    if(!immediate){
      holdTmr=setTimeout(function(){ startDrag(sx, sy); }, 180);
    }
    var onMove=function(e2){
      if(cancelled || e2.pointerId!==activePtrId) return;
      var dx=e2.clientX-sx, dy=e2.clientY-sy;
      if(!dragged){
        if(!immediate){
          if(Math.abs(dx)+Math.abs(dy)>=10){
            cancelled=true;
            if(holdTmr){ clearTimeout(holdTmr); holdTmr=null; }
          }
          return;
        }
        if(Math.abs(dx)+Math.abs(dy)<6) return;
        startDrag(e2.clientX, e2.clientY);
      }
      ghost.style.left=e2.clientX+"px";
      ghost.style.top=e2.clientY+"px";
      clearHomeDropHi();
      lastDrop=resolveHomeDrop(opts.source, opts.slotIdx, pet, e2.clientX, e2.clientY);
      if(lastDrop && lastDrop.hiEl && lastDrop.hiEl!==el) lastDrop.hiEl.classList.add(lastDrop.hiCls||"drop-zone-hi");
    };
    var onCancel=function(e3){
      if(e3 && e3.pointerId!==undefined && e3.pointerId!==activePtrId) return;
      cancelled=true;
      if(dragged) el._hdSkipClick=true;
      cleanup();
    };
    var onUp=function(e3){
      if(e3.pointerId!==activePtrId) return;
      var wasDragged=dragged, wasCancelled=cancelled;
      cleanup();
      if(!wasDragged){
        if(!wasCancelled && opts.onTap){
          el._hdSkipClick=true;
          opts.onTap();
        }
        return;
      }
      el._hdSkipClick=true;
      var drop=resolveHomeDrop(opts.source, opts.slotIdx, pet, e3.clientX, e3.clientY) || lastDrop;
      if(!drop) return;
      if(drop.type==="toHome") movePartyToHome(pet, drop.coords);
      else if(drop.type==="toParty") moveHomeToParty(pet);
      else if(drop.type==="swap") swapHomeAndParty(pet.uid, drop.uid);
      else if(drop.type==="moveRanch" && drop.coords){
        pet.ranchX=drop.coords.x; pet.ranchY=drop.coords.y;
        save(); openHome();
      }else if(drop.type==="toNursery"){
        placeNurseryPet(pet.uid, drop.slotIdx);
      }else if(drop.type==="swapNursery"){
        var tmp=breedPick[opts.slotIdx];
        breedPick[opts.slotIdx]=breedPick[drop.slotIdx];
        breedPick[drop.slotIdx]=tmp;
        openHome();
      }else if(drop.type==="removeNursery"){
        breedPick[drop.slotIdx]=null;
        openHome();
      }
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
  });
}
function findDataAttrEl(root, attr, val){
  var want=String(val), nodes=root.querySelectorAll("["+attr+"]");
  for(var i=0;i<nodes.length;i++) if(nodes[i].getAttribute(attr)===want) return nodes[i];
  return null;
}
function refreshHomeLiveData(){
  if(homeDragActive) return;
  var body=$("home-body");
  if(!body || !$("panel-home") || $("panel-home").classList.contains("hidden")) return;
  var nowMs=Date.now(), eggs=S.eggs||[], rdyN=readyEggCount(nowMs);
  var tbBreed=body.querySelector("[data-home-tab='breed']");
  if(tbBreed) tbBreed.textContent=rdyN>0?"🥚 孵蛋 · 可破壳":(eggs.length>0?"🥚 孵蛋 · 孵育中":"🥚 孵蛋");

  if(homeTab==="breed"){
    var matured=false;
    eggs.forEach(function(eg){
      var rem=eggRemainMs(eg, nowMs), ready=(rem<=0);
      var pod=findDataAttrEl(body, "data-egg-id", eg.id);
      if(!pod) return;
      if(ready && pod.getAttribute("data-egg-ready")!=="1"){ matured=true; return; }
      var pct=clamp(Math.round((1-rem/eggSafeHatchMs(eg))*100),0,100);
      var barFill=pod.querySelector("[data-egg-bar]");
      var remTxt=pod.querySelector("[data-egg-rem]");
      if(barFill) barFill.style.width=pct+"%";
      if(remTxt) remTxt.textContent=ready?"✨ 可破壳":("剩余 "+fmtIdleDur(Math.ceil(rem/1000)));
    });
    if(matured) openHome();
    return;
  }

  var totExp=0, maxSec=0, growN=0, needRebuild=false, capLv=homeLvCap();
  var visSet={};
  filteredSortedHomeBox().forEach(function(vp){ visSet[String(vp.uid)]=1; });
  S.box.forEach(function(p){
    var info=homePendingExp(p, nowMs);
    totExp+=info.exp;
    if(info.sec>maxSec) maxSec=info.sec;
    if((p.lv||1)<capLv && !info.faint) growN++;
    var idlePill=findDataAttrEl(body, "data-pet-idle", p.uid);
    if(idlePill) idlePill.textContent=info.faint?"濒死暂停成长":(info.capped?("已达上限 Lv."+info.cap):("+"+info.rateHr+"/时 · 待领 +"+info.exp));
    var rExp=findDataAttrEl(body, "data-ranch-exp", p.uid);
    if(rExp){
      rExp.textContent="+"+info.exp;
      rExp.classList.toggle("hidden", info.exp<=0);
    }
    var cBtn=findDataAttrEl(body, "data-pet-claim", p.uid);
    if(cBtn) cBtn.textContent="✨ 领 +"+info.exp;
    else if(visSet[String(p.uid)] && (p.lv||1)<capLv && info.exp>0) needRebuild=true;
  });
  var topEl=body.querySelector("[data-home-tot-exp]");
  var subEl=body.querySelector("[data-home-max-sec]");
  var allBtn=body.querySelector("[data-home-claim-all]");
  if(topEl) topEl.textContent="🏡 在驻 "+S.box.length+" 只（成长中 "+growN+" 只）· 待领 "+totExp+" EXP";
  if(subEl) subEl.textContent="挂机累计 "+fmtIdleDur(maxSec);
  if(allBtn){
    allBtn.textContent=totExp>0?("✨ 领取全部 (+"+totExp+")"):"✨ 暂无可领";
    allBtn.disabled=(totExp<=0);
    allBtn.classList.toggle("gold", totExp>0);
    allBtn.classList.toggle("gray", totExp<=0);
  }
  if(needRebuild) openHome();
}
function renderEggPod(eg, nowMs, isSingle){
  var sp=byId(eg.sp), rem=eggRemainMs(eg, nowMs), ready=(rem<=0);
  var pct=clamp(Math.round((1-rem/eggSafeHatchMs(eg))*100),0,100);
  var card=document.createElement("div"); card.className="egg-pod"+(isSingle?" single":"")+(ready?" ready":"");
  card.setAttribute("data-egg-id", eg.id);
  card.setAttribute("data-egg-ready", ready?"1":"0");

  var dome=document.createElement("div"); dome.className="egg-dome";
  var eggImg=document.createElement("img"); eggImg.className="egg-sprite";
  eggImg.alt=(sp?sp.name:"蛋");
  eggImg.src=homeAssetUrl(ready?"egg_ready":"egg_normal");
  dome.appendChild(eggImg);
  if(ready && sp){
    var chip=document.createElement("span"); chip.className="egg-baby-chip";
    chip.textContent=sp.emoji; setAvatar(chip, sp, "", !!eg.shiny);
    dome.appendChild(chip);
  }

  var nm=document.createElement("b"); nm.style.fontSize="13.5px";
  nm.textContent=(eg.shiny?"✨ ":"")+(sp?sp.name:"未知")+"的蛋";
  var pills=document.createElement("div"); pills.className="egg-pills";
  var tp=document.createElement("span"); tp.className="egg-pill"; tp.textContent=trOf(eg.trait).name;
  pills.appendChild(tp);
  if(eg.eggMove && MOVES[eg.eggMove]){
    var mp=document.createElement("span"); mp.className="egg-pill lock"; mp.textContent="🔒 "+MOVES[eg.eggMove].name;
    pills.appendChild(mp);
  }
  var bar=document.createElement("div"); bar.className="egg-bar";
  var fill=document.createElement("i"); fill.setAttribute("data-egg-bar","1"); fill.style.width=pct+"%";
  bar.appendChild(fill);
  var tm=document.createElement("small"); tm.style.fontSize="11px"; tm.style.fontWeight="800"; tm.style.color=ready?"#b45309":"#4f7260";
  tm.setAttribute("data-egg-rem","1");
  tm.textContent=ready?"✨ 可破壳":("剩余 "+fmtIdleDur(Math.ceil(rem/1000)));
  card.appendChild(dome); card.appendChild(nm); card.appendChild(pills); card.appendChild(bar); card.appendChild(tm);
  if(ready) card.appendChild(miniBtn("🐣 破壳","gold",function(){ hatchEgg(eg.id); }));
  return card;
}
var homeQ="", homeType="", homeSex="", homeShiny=false, homeSort="default";
function releaseHomePet(p){
  if(!p || !S || !S.box) return;
  if(S.box.indexOf(p)<0) return;
  var sp=byId(p.sp), coins=15+(p.lv||1)*3+((sp&&sp.rarity)||0)*30;
  var bonusCandy=((p.lv||1)>=15 || ((sp&&sp.rarity)||0)>=1);
  openConfirmDialog(
    "🌿 放生 "+(sp?sp.name:p.sp)+"？",
    "放生后无法找回，将返还 🪙"+coins+(bonusCandy?" + 🍡小经验糖×1":"")+"。",
    "🌿 确认放生",
    function(){
      var idx=S.box.indexOf(p); if(idx<0) return;
      S.box.splice(idx,1);
      if(p.held && HELD_ITEMS[p.held]){ S.held=S.held||{}; S.held[p.held]=(S.held[p.held]||0)+1; }
      if(breedPick[0]===p.uid) breedPick[0]=null;
      if(breedPick[1]===p.uid) breedPick[1]=null;
      if(typeof pendEvo!=="undefined" && Array.isArray(pendEvo)) pendEvo=pendEvo.filter(function(q){ return q!==p && (!q || q.uid!==p.uid); });
      if(typeof pendLearn!=="undefined" && Array.isArray(pendLearn)) pendLearn=pendLearn.filter(function(q){ return q && q.pet!==p && (!q.pet || q.pet.uid!==p.uid); });
      S.coins=(S.coins||0)+coins;
      if(bonusCandy){ S.items=S.items||{}; S.items.exp_s=(S.items.exp_s||0)+1; }
      jingle(); save(); updateHUD();
      if($("panel-hosp") && !$("panel-hosp").classList.contains("hidden")) openHospital();
      else openHome();
      toast("🌿 已放生 "+(sp?sp.name:p.sp)+"，获得 🪙"+coins+(bonusCandy?" · 🍡小经验糖×1":""));
    },
    "取消"
  );
}
function filteredSortedHomeBox(){
  var q=(homeQ||"").trim().toLowerCase();
  var list=S.box.filter(function(p){
    var sp=byId(p.sp); if(!sp) return false;
    if(q && (sp.name||"").toLowerCase().indexOf(q)<0 && (p.sp||"").toLowerCase().indexOf(q)<0) return false;
    if(homeType && typesOf(sp).indexOf(homeType)<0) return false;
    if(homeSex && p.sex!==homeSex) return false;
    if(homeShiny && !p.shiny) return false;
    return true;
  });
  if(homeSort==="lvDesc") list.sort(function(a,b){ return (b.lv-a.lv)||((b.shiny?1:0)-(a.shiny?1:0))||(b.uid-a.uid); });
  else if(homeSort==="rarDesc") list.sort(function(a,b){
    var sa=byId(a.sp), sb=byId(b.sp);
    return (((sb&&sb.rarity)||0)-((sa&&sa.rarity)||0))||(b.lv-a.lv)||(b.uid-a.uid);
  });
  else if(homeSort==="uidDesc") list.sort(function(a,b){ return b.uid-a.uid; });
  return list;
}
function buildHomeTools(){
  var bar=document.createElement("div"); bar.className="home-tools";
  var inp=document.createElement("input"); inp.type="text"; inp.placeholder="🔍 搜名字";
  inp.value=homeQ;
  inp.addEventListener("input",function(){ homeQ=inp.value; renderHomeBoxGrid(); });
  var tSel=document.createElement("select");
  var tOpt0=document.createElement("option"); tOpt0.value=""; tOpt0.textContent="全属性"; tSel.appendChild(tOpt0);
  Object.keys(TYPE_NAME).forEach(function(t){
    var o=document.createElement("option"); o.value=t; o.textContent=TYPE_NAME[t]||t; tSel.appendChild(o);
  });
  tSel.value=homeType;
  tSel.addEventListener("change",function(){ homeType=tSel.value; renderHomeBoxGrid(); });
  var xSel=document.createElement("select");
  [["","全性别"],["M","♂ 公"],["F","♀ 母"],["N","⚪ 无"]].forEach(function(pr){
    var o=document.createElement("option"); o.value=pr[0]; o.textContent=pr[1]; xSel.appendChild(o);
  });
  xSel.value=homeSex;
  xSel.addEventListener("change",function(){ homeSex=xSel.value; renderHomeBoxGrid(); });
  var sSel=document.createElement("select");
  [["default","默认"],["lvDesc","等级↓"],["rarDesc","稀有↓"],["uidDesc","最新"]].forEach(function(pr){
    var o=document.createElement("option"); o.value=pr[0]; o.textContent=pr[1]; sSel.appendChild(o);
  });
  sSel.value=homeSort;
  sSel.addEventListener("change",function(){ homeSort=sSel.value; renderHomeBoxGrid(); });
  var shBtn=miniBtn("✨ 闪光", homeShiny?"gold":"gray", function(){
    homeShiny=!homeShiny;
    shBtn.className="mini-btn "+(homeShiny?"gold":"gray");
    renderHomeBoxGrid();
  });
  bar.appendChild(inp); bar.appendChild(tSel); bar.appendChild(xSel); bar.appendChild(sSel); bar.appendChild(shBtn);
  return bar;
}
function renderHomeBoxGrid(){
  var body=$("home-body"); if(!body) return;
  var grid=body.querySelector("[data-home-box-grid]"); if(!grid) return;
  var nowMs=Date.now(), list=filteredSortedHomeBox();
  var cntEl=body.querySelector("[data-home-box-cnt]");
  if(cntEl) cntEl.textContent=(list.length===S.box.length)?("🏡 家园伙伴（"+S.box.length+"）"):("🏡 家园伙伴（"+list.length+"/"+S.box.length+"）");
  grid.textContent="";
  if(!list.length){
    var emp=document.createElement("p"); emp.className="dex-note"; emp.style.gridColumn="1 / -1";
    emp.textContent=S.box.length?"没有符合筛选条件的伙伴":"家园暂无精灵";
    grid.appendChild(emp);
    return;
  }
  if(homeTab==="breed"){
    var pA=findPet(breedPick[0]), pB=findPet(breedPick[1]);
    var onlyOne=(pA && !pB) ? pA : ((!pA && pB) ? pB : null);
    list.forEach(function(p){
      var isPicked=(breedPick[0]===p.uid || breedPick[1]===p.uid);
      var compat=onlyOne ? checkBreedPair(onlyOne, p).ok : false;
      var pickBtn=miniBtn(isPicked?"✕ 移出":"🥚 选入", isPicked?"gray":"gold", function(){
        if(isPicked){
          if(breedPick[0]===p.uid) breedPick[0]=null;
          if(breedPick[1]===p.uid) breedPick[1]=null;
          openHome();
        }else{
          placeNurseryPet(p.uid, -1);
        }
      });
      var row=petRowEl(p,[pickBtn],true);
      row.setAttribute("data-box-uid", p.uid);
      if(isPicked) row.classList.add("pick-on");
      else if(onlyOne && compat) row.classList.add("breed-ok");
      else if(onlyOne && !compat) row.classList.add("breed-dim");
      bindHomeDrag(row, {pet:p, source:"box", onTap:function(){ openPetInfo(p); }});
      grid.appendChild(row);
    });
  }else{
    list.forEach(function(p){ grid.appendChild(homeSwapRow(p, false, nowMs)); });
  }
}
