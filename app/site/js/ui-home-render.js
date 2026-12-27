"use strict";
function openHome(){
  if(B){ toast("正在战斗中，先撤出再进家园！"); return; }
  var body=$("home-body"); if(!body) return;
  var prevScroll=(!$("panel-home").classList.contains("hidden") && body.dataset.tab===homeTab) ? body.scrollTop : 0;
  body.dataset.tab=homeTab;
  body.textContent="";
  var nowMs=Date.now(), eggs=S.eggs||[], rdyN=readyEggCount(nowMs);
  var tabs=document.createElement("div"); tabs.className="tab-row";
  var tbIdle=document.createElement("button"); tbIdle.className="tab-btn"+(homeTab==="idle"?" on":"");
  tbIdle.setAttribute("data-home-tab","idle");
  tbIdle.textContent="🏡 挂机牧场"; tbIdle.addEventListener("click",function(){ setHomeTab("idle"); });
  var tbBreed=document.createElement("button"); tbBreed.className="tab-btn"+(homeTab==="breed"?" on":"");
  tbBreed.setAttribute("data-home-tab","breed");
  tbBreed.textContent=rdyN>0?"🥚 孵蛋 · 可破壳":(eggs.length>0?"🥚 孵蛋 · 孵育中":"🥚 孵蛋");
  tbBreed.addEventListener("click",function(){ setHomeTab("breed"); });
  tabs.appendChild(tbIdle); tabs.appendChild(tbBreed);
  body.appendChild(tabs);

  if(homeTab==="breed"){
    var nCard=document.createElement("div"); nCard.className="nursery-card";
    var nur=document.createElement("div"); nur.className="nursery-stage";
    nur.setAttribute("data-drop-zone","nursery");
    nur.style.setProperty("--nursery-bg","url(\""+homeBgUrl("home_nursery_bg")+"\")");

    var pA=findPet(breedPick[0]), pB=findPet(breedPick[1]);
    if(!pA || S.box.indexOf(pA)<0){ breedPick[0]=null; pA=null; }
    if(!pB || S.box.indexOf(pB)<0){ breedPick[1]=null; pB=null; }
    var chk=(pA && pB) ? checkBreedPair(pA, pB) : null;

    if(eggs.length>0){
      if(eggs.length===1){
        nur.appendChild(renderEggPod(eggs[0], nowMs, true));
      }else{
        var egGrid=document.createElement("div"); egGrid.className="egg-grid";
        eggs.forEach(function(eg){ egGrid.appendChild(renderEggPod(eg, nowMs, false)); });
        nur.appendChild(egGrid);
      }
      nCard.appendChild(nur);
    }else{
      var pairStage=document.createElement("div"); pairStage.className="nursery-pair-stage";
      [0, 1].forEach(function(slotIdx){
        var pt=slotIdx===0?pA:pB;
        var pad=document.createElement("div"); pad.className="nursery-pad"+(pt?" filled":"");
        pad.setAttribute("data-nursery-slot", String(slotIdx));
        if(pt){
          var sp=byId(pt.sp), btn=document.createElement("button"); btn.type="button"; btn.className="nursery-pet";
          var ava=document.createElement("span"); ava.className="ranch-ava"+(pt.shiny?" shiny":"");
          ava.textContent=sp?sp.emoji:"❔";
          if(sp) setAvatar(ava, sp, "", !!pt.shiny);
          var shd=document.createElement("span"); shd.className="ranch-shadow";
          var tag=document.createElement("span"); tag.className="ranch-tag";
          tag.textContent=(sp?sp.name:pt.sp)+" "+sexMeta(pt.sex).sym;
          btn.appendChild(ava); btn.appendChild(shd); btn.appendChild(tag);
          bindHomeDrag(btn, {pet:pt, source:"nursery", slotIdx:slotIdx, onTap:function(){ breedPick[slotIdx]=null; openHome(); }});
          pad.appendChild(btn);
        }
        pairStage.appendChild(pad);
        if(slotIdx===0){
          var mid=document.createElement("div");
          if(chk && chk.ok){
            mid.className="nursery-heart";
            mid.textContent="💖";
          }
          pairStage.appendChild(mid);
        }
      });
      nur.appendChild(pairStage);
      nCard.appendChild(nur);

      if(pA && pB){
        var actBar=document.createElement("div"); actBar.className="nursery-action";
        if(chk.ok){
          var mins=Math.round(chk.hatchMs/60000);
          var prev=document.createElement("div"); prev.className="breed-preview";
          var pAva=document.createElement("span"); pAva.className="bp-ava";
          pAva.textContent=chk.babySp.emoji; setAvatar(pAva, chk.babySp, "", false);
          var pMeta=document.createElement("div"); pMeta.className="bp-meta";
          var pNm=document.createElement("b"); pNm.textContent="🐣 "+chk.babySp.name+" · "+mins+"分";
          var pTags=document.createElement("div"); pTags.className="egg-pills"; pTags.style.justifyContent="flex-start";
          var tTag=document.createElement("span"); tTag.className="egg-pill";
          tTag.textContent=chk.ditto?"🎲 性格重刷":("性格 "+trOf(chk.inheritTrait).name);
          pTags.appendChild(tTag);
          if(chk.dadMoves.length){
            var mTag=document.createElement("span"); mTag.className="egg-pill lock"; mTag.textContent="🔒 遗传1招";
            pTags.appendChild(mTag);
          }
          if(typeof abHatchSpeedMul==="function" && abHatchSpeedMul()<1){
            var hTag=document.createElement("span"); hTag.className="egg-pill"; hTag.textContent="🔥 孵蛋加速×2";
            pTags.appendChild(hTag);
          }
          pMeta.appendChild(pNm); pMeta.appendChild(pTags);
          prev.appendChild(pAva); prev.appendChild(pMeta);
          actBar.appendChild(prev);
          actBar.appendChild(miniBtn("🥚 开始产蛋", "gold", startBreedEgg));
        }else{
          var bad=document.createElement("span"); bad.textContent="⚠️ "+chk.msg;
          actBar.appendChild(bad);
        }
        nCard.appendChild(actBar);
      }else{
        var hintBar=document.createElement("div"); hintBar.className="nursery-action";
        var hMsg=document.createElement("span");
        hMsg.textContent="拖入或点下方「🥚 选入」放入 2 只家园伙伴（一公一母同家族/同属性，或搭配百变怪）";
        hintBar.appendChild(hMsg);
        nCard.appendChild(hintBar);
      }
    }
    body.appendChild(nCard);

    var secB=document.createElement("div"); secB.className="pi-sec-head";
    secB.innerHTML="<b data-home-box-cnt=\"1\">🏡 家园伙伴（"+S.box.length+"）</b>";
    body.appendChild(secB);
    body.appendChild(buildHomeTools());
    var gridB=document.createElement("div"); gridB.className="home-grid";
    gridB.setAttribute("data-home-box-grid","1");
    body.appendChild(gridB);
    renderHomeBoxGrid();
  }else{
    var totExp=0, maxSec=0, growN=0, capLv2=homeLvCap();
    S.box.forEach(function(p){
      var info=homePendingExp(p, nowMs);
      totExp+=info.exp;
      if(info.sec>maxSec) maxSec=info.sec;
      if((p.lv||1)<capLv2) growN++;
    });

    /* 牧场实景舞台 + 底部领取栏 */
    var rCard=document.createElement("div"); rCard.className="ranch-card";
    var stage=document.createElement("div"); stage.className="ranch-stage";
    stage.setAttribute("data-drop-zone","ranch");
    stage.style.setProperty("--ranch-bg","url(\""+homeBgUrl("home_ranch_bg")+"\")");
    if(S.box.length){
      var visList=S.box.slice(0, RANCH_SLOTS.length).map(function(p, idx){
        var sx=(typeof p.ranchX==="number"&&isFinite(p.ranchX))?p.ranchX:RANCH_SLOTS[idx].x;
        var sy=(typeof p.ranchY==="number"&&isFinite(p.ranchY))?p.ranchY:RANCH_SLOTS[idx].y;
        return {p:p, x:sx, y:sy, h:homeUidHash(p.uid)};
      }).sort(function(a,b){ return a.y-b.y; });
      visList.forEach(function(item){
        var p=item.p, sp=byId(p.sp), info=homePendingExp(p, nowMs);
        var btn=document.createElement("button"); btn.type="button"; btn.className="ranch-pet";
        btn.setAttribute("data-ranch-uid", p.uid);
        btn.style.left=item.x+"%";
        btn.style.top=item.y+"%";
        btn.style.zIndex=String(Math.round(item.y));
        var pop=document.createElement("span");
        pop.className="ranch-exp-pop"+(info.exp>0?"":" hidden");
        pop.setAttribute("data-ranch-exp", p.uid);
        pop.textContent="+"+info.exp;
        pop.style.animationDelay=((item.h%7)*-0.31).toFixed(2)+"s";
        var ava=document.createElement("span");
        ava.className="ranch-ava"+(p.shiny?" shiny":"")+((item.h%2)?" flip":"");
        ava.style.animationDelay=((item.h%9)*-0.28).toFixed(2)+"s";
        ava.textContent=sp?sp.emoji:"❔";
        if(sp) setAvatar(ava, sp, "", !!p.shiny);
        var shd=document.createElement("span"); shd.className="ranch-shadow";
        var tag=document.createElement("span"); tag.className="ranch-tag";
        tag.textContent=(p.shiny?"✨":"")+(sp?sp.name:p.sp)+" "+p.lv;
        btn.appendChild(pop); btn.appendChild(ava); btn.appendChild(shd); btn.appendChild(tag);
        bindHomeDrag(btn, {pet:p, source:"ranch", onTap:function(){ openPetInfo(p); }});
        stage.appendChild(btn);
      });
      if(S.box.length>RANCH_SLOTS.length){
        var more=document.createElement("span"); more.className="ranch-more";
        more.textContent="+"+(S.box.length-RANCH_SLOTS.length)+" 只在牧场";
        stage.appendChild(more);
      }
    }

    var hud=document.createElement("div"); hud.className="ranch-hud";
    var infoEl=document.createElement("div"); infoEl.className="home-bar-info";
    var bTop=document.createElement("b"); bTop.setAttribute("data-home-tot-exp","1");
    bTop.textContent="🏡 在驻 "+S.box.length+" 只（成长中 "+growN+" 只）· 待领 "+totExp+" EXP";
    var bSub=document.createElement("small"); bSub.setAttribute("data-home-max-sec","1");
    bSub.textContent="挂机累计 "+fmtIdleDur(maxSec);
    infoEl.appendChild(bTop); infoEl.appendChild(bSub);
    var claimAllBtn=miniBtn(totExp>0?("✨ 领取全部 (+"+totExp+")"):"✨ 暂无可领", totExp>0?"gold":"gray", function(){ claimHomeExp(null, false); });
    claimAllBtn.setAttribute("data-home-claim-all","1");
    if(totExp<=0) claimAllBtn.disabled=true;
    hud.appendChild(infoEl); hud.appendChild(claimAllBtn);
    rCard.appendChild(stage);
    rCard.appendChild(hud);
    body.appendChild(rCard);

    var sec2=document.createElement("div"); sec2.className="pi-sec-head";
    sec2.innerHTML="<b>🎒 随身队伍（"+S.party.length+"/"+PARTY_MAX+"）</b>";
    body.appendChild(sec2);
    var grid2=document.createElement("div"); grid2.className="home-grid";
    grid2.setAttribute("data-drop-zone","party");
    S.party.forEach(function(p){ grid2.appendChild(homeSwapRow(p, true, nowMs)); });
    body.appendChild(grid2);

    var sec1=document.createElement("div"); sec1.className="pi-sec-head"; sec1.style.marginTop="4px";
    sec1.innerHTML="<b data-home-box-cnt=\"1\">🏡 家园伙伴（"+S.box.length+"）</b>";
    body.appendChild(sec1);
    body.appendChild(buildHomeTools());
    var grid1=document.createElement("div"); grid1.className="home-grid";
    grid1.setAttribute("data-drop-zone","ranch");
    grid1.setAttribute("data-home-box-grid","1");
    body.appendChild(grid1);
    renderHomeBoxGrid();
  }

  if($("home-count")) $("home-count").textContent="（"+S.box.length+" 只）";
  $("panel-home").classList.remove("hidden");
  body.scrollTop=prevScroll;
  stopHomeTick();
  homeTickTmr=setInterval(function(){
    if(!$("panel-home") || $("panel-home").classList.contains("hidden")){ stopHomeTick(); return; }
    refreshHomeLiveData();
  }, 5000);
}
function homeSwapRow(p, inParty, nowMs){
  var acts=[];
  var idle=!inParty ? homePendingExp(p, nowMs) : null;
  if(!inParty){
    if(S.party.length<PARTY_MAX && !B){
      acts.push(miniBtn("🎒 入队","",function(){ moveHomeToParty(p); }));
    }
    if((p.lv||1)<100 && idle.exp>0){
      var cBtn=miniBtn("✨ 领 +"+idle.exp,"gold",function(){ claimHomeExp(p, false); });
      cBtn.setAttribute("data-pet-claim", p.uid);
      acts.push(cBtn);
    }
    if(!B && isBranchEvoReady(p)){
      acts.push(miniBtn("✨ 进化","gold",function(){ openBranchEvoDialog(p, true); }));
    }
    acts.push(miniBtn("🌿 放生","gray",function(){ releaseHomePet(p); }));
  }
  var rowEl=petRowEl(p,acts,true);
  rowEl.setAttribute(inParty?"data-party-uid":"data-box-uid", p.uid);
  if(!inParty && (p.lv||1)<100){
    var expRow=rowEl.querySelector(".pr-exp-row");
    if(expRow){
      var idlePill=document.createElement("span"); idlePill.className="pr-idle";
      idlePill.setAttribute("data-pet-idle", p.uid);
      idlePill.textContent=idle.capped?("已达上限 Lv."+idle.cap):("+"+idle.rateHr+"/时 · 待领 +"+idle.exp);
      expRow.appendChild(idlePill);
    }
  }
  bindHomeDrag(rowEl, {pet:p, source:inParty?"party":"box", onTap:function(){ openPetInfo(p); }});
  return rowEl;
}

/* SECTION: canvas rendering */
var canvas=$("game-canvas"), ctx=canvas.getContext("2d");
var TILE=32, VIEW_W=0, VIEW_H=0;
/* v18：视野自适应 —— 地图放大 9 倍后，格子尺寸按屏幕重算，保证任何设备都能看到约 18 格宽，
   否则小手机上只能看到眼前 11 格，等于"盲走"。TILE 限制在 34~64px 之间，兼顾清晰与视野。 */
/* v29c：左上角小地图 —— 地形缩略图（缓存）+ 小镇黄点 + 玩家红点 */
var _mmBase=null, _mmMapRef=null;
function mmColors(){
  return {
    "0":[222,197,142],   /* PATH 野外步道 */
    "1":[118,196,112],   /* GRASS 草地 */
    "2":[58,144,74],     /* TALL 高草丛 */
    "3":[34,116,58],     /* TREE 浓密森林 */
    "4":[82,178,232],    /* WATER 浅海 */
    "5":[244,82,82],     /* HOSP 精灵中心 */
    "6":[228,92,42],     /* LAVA 火山岩浆 */
    "7":[156,124,84],    /* ROCK 赭土山脉 */
    "8":[34,98,168],     /* DEEP 深海 */
    "9":[242,158,196],   /* FLOWER 花田 */
    "10":[234,242,250],  /* SNOW 雪地 */
    "11":[188,116,204],  /* GYM 道馆 */
    "12":[244,206,86],   /* LEAGUE 联盟 */
    "13":[168,158,146],  /* ROCKFLOOR 岩地 */
    "14":[228,206,150],  /* TOWN 城镇广场 */
    "15":[182,176,164],  /* STREET 石板街 */
    "16":[236,212,150],  /* SAND 海岸沙滩 */
    "17":[174,116,66],   /* BRIDGE 木质跨海桥 */
    "18":[216,88,68],    /* HOUSE 居民小屋 */
    "19":[166,124,78],   /* FENCE 城镇围栏 */
    "20":[210,164,90],   /* SIGN 路牌 */
    "21":[135,222,255],  /* WATERFALL 瀑布 */
    "22":[146,56,214]    /* BLACKMARKET 地下黑市 */
  };
}
/* v106：ComfyUI 生成并抠图的 2.5D 世界图素预加载 + 主角奔跑插值引擎 */
var ART={}, TEX_PAT={};
var TERRAIN_CHUNKS={}, TERRAIN_CHUNK_KEYS=[], TERRAIN_CHUNK_VER=0;
function clearTerrainChunks(){
  TERRAIN_CHUNKS={}; TERRAIN_CHUNK_KEYS=[]; TERRAIN_CHUNK_VER++;
}
function getWorldPattern(key){
  if(!ctx || !ART[key] || !ART[key]._ok) return null;
  if(!TEX_PAT[key]) TEX_PAT[key]=ctx.createPattern(ART[key], "repeat");
  return TEX_PAT[key];
}
(function(){
  if(typeof Image==="undefined") return;
  ["hero_idle_down","hero_idle_up","hero_idle_side",
   "hero_down_1","hero_down_2","hero_walk_down","hero_up_1","hero_side_1","hero_side_2","hero_side_3",
   "tree_oak","tree_pine","tree_palm","rock_cliff","tall_grass",
   "tall_grass_a","tall_grass_b","tall_grass_c",
   "tex_grass_temperate","tex_grass_tropical","tex_grass_cold",
   "tex_dirt_path","tex_town_stone","tex_sand","tex_snow","tex_cave_rock","tex_lava",
   "house_red","house_blue","house_small","hosp_center","gym_hall","league_hall","black_market"].forEach(function(k){
    var img=new Image();
    img.onload=function(){
      img._ok=true;
      if(k.indexOf("tex_")===0){ delete TEX_PAT[k]; clearTerrainChunks(); }
    };
    img.src="assets/world/"+k+".webp?v="+encodeURIComponent(GAME_VERSION);
    ART[k]=img;
  });
})();
var HERO={dir:"down",gx:0,gy:0,fromGx:0,fromGy:0,t0:0,dur:150,runStart:0,runUntil:0,step:0,puffs:[],petX:0,petY:0};
function isMoveHeld(){ return !!(keyHeld || ptrDir); }
function setHeroDir(dx,dy){
  HERO.dir=(dx>0)?"right":(dx<0)?"left":(dy<0)?"up":"down";
}
function syncHeroToPos(){
  if(!S||!S.pos) return;
  var sl=WORLD_SLOT[curWorldKey()]||{ox:0,oy:0};
  var gx=sl.ox+S.pos.x, gy=sl.oy+S.pos.y;
  HERO.gx=gx; HERO.gy=gy; HERO.fromGx=gx; HERO.fromGy=gy;
  HERO.petX=gx+0.42; HERO.petY=gy-0.22;
  HERO.t0=0; HERO.runStart=0; HERO.runUntil=0; HERO.puffs=[];
}
function heroNow(){
  return (typeof performance!=="undefined"&&performance.now)?performance.now():Date.now();
}
function heroVisualPos(now){
  if(!HERO.t0||!HERO.dur) return {x:HERO.gx,y:HERO.gy,p:1};
  var p=clamp((now-HERO.t0)/HERO.dur,0,1);
  var e=isMoveHeld() ? p : (1-Math.pow(1-p, 2.1));
  return {x:HERO.fromGx+(HERO.gx-HERO.fromGx)*e,y:HERO.fromGy+(HERO.gy-HERO.fromGy)*e,p:p};
}
function triggerHeroRun(dx,dy,oldGx,oldGy,newGx,newGy,surf){
  setHeroDir(dx,dy);
  var now=heroNow();
  if(now>=HERO.runUntil) HERO.runStart=now;
  var cur=heroVisualPos(now);
  var cont=(Math.abs(cur.x-oldGx)<1.25&&Math.abs(cur.y-oldGy)<1.25);
  HERO.fromGx=cont?cur.x:oldGx; HERO.fromGy=cont?cur.y:oldGy;
  HERO.gx=newGx; HERO.gy=newGy; HERO.t0=now;
  HERO.dur=clamp(moveIntervalMs(),55,280);
  HERO.runUntil=now+HERO.dur+(isMoveHeld()?130:35);
  HERO.step++;
  var spr=isSprinting();
  var specialSurf=(surf===T.WATER||surf===T.DEEP||surf===T.SAND||surf===T.SNOW);
  if(spr || specialSurf){
    var puffCol=(surf===T.WATER||surf===T.DEEP)?"rgba(220,245,255,0.86)":(surf===T.SAND)?"rgba(246,226,172,0.82)":(surf===T.SNOW)?"rgba(240,248,255,0.9)":"rgba(232,222,196,0.72)";
    if(HERO.puffs.length>18) HERO.puffs.splice(0,HERO.puffs.length-18);
    HERO.puffs.push({gx:oldGx+0.5-dx*0.18,gy:oldGy+0.84-dy*0.08,vx:-dx*(spr?0.52:0.32)+(HERO.step&1?0.08:-0.08),vy:-dy*0.22-0.14,t0:now,dur:spr?300:240,col:puffCol});
  }
}
var _rafStarted=false;
function startRenderLoop(){
  if(_rafStarted || typeof requestAnimationFrame!=="function") return;
  _rafStarted=true;
  var _lastAmb=0;
  function tick(ts){
    var vis=($("screen-world")&&!$("screen-world").classList.contains("hidden"));
    if(vis && map.length && S){
      var hdir=ptrDir||keyDirHeld;
      if(hdir && !B && (!$("enc-panel")||$("enc-panel").classList.contains("hidden"))){
        var hNow=heroNow();
        if(!HERO.t0 || hNow>=HERO.t0+HERO.dur-4){
          move(hdir[0], hdir[1], true);
        }
      }
      var now=heroNow();
      var running=(HERO.t0 && now<HERO.runUntil+36) || HERO.puffs.length>0;
      if(running || ts-_lastAmb>=66){
        _lastAmb=ts;
        draw();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function renderTerrainToCanvas(cv){
  if(!cv || !map || !map.length) return false;
  var g=cv.getContext("2d");
  var cols=mmColors();
  var W=cv.width, H=cv.height;
  var img=g.createImageData(W,H);
  for(var py=0;py<H;py++){
    var y=Math.min(MH-1, Math.floor(py*MH/H));
    for(var px=0;px<W;px++){
      var x=Math.min(MW-1, Math.floor(px*MW/W));
      var c=cols[String(map[y*MW+x])] || [40,60,40];
      var o=(py*W+px)*4;
      img.data[o]=c[0]; img.data[o+1]=c[1]; img.data[o+2]=c[2]; img.data[o+3]=255;
    }
  }
  g.putImageData(img,0,0);
  return true;
}
var NAV_TARGET=null, _bigMmBase=null, _bigMmMapRef=null;
function dirName8(dx,dy){
  if(Math.hypot(dx,dy)<2) return "附近";
  var idx=Math.round(Math.atan2(dy,dx)/(Math.PI/4));
  return ["东","东南","南","西南","西","西北","北","东北"][(idx%8+8)%8];
}
function navLandmarks(){
  var wk=curWorldKey(), list=[];
  if(typeof SPAWN_TOWN!=="undefined" && SPAWN_TOWN){
    list.push({x:SPAWN_TOWN.x, y:SPAWN_TOWN.y, label:SPAWN_TOWN.name, icon:"🏠", kind:"spawn"});
  }
  for(var i=0;i<TOWNS.length;i++){
    var t=TOWNS[i], beat=hasBadge(wk,t.region);
    list.push({x:t.x, y:t.y, label:t.name, sub:t.gymName, icon:beat?"🏅":"⚔️", kind:"town", region:t.region});
  }
  if(typeof EXTRA_TOWNS!=="undefined" && EXTRA_TOWNS){
    for(var j=0;j<EXTRA_TOWNS.length;j++){
      var et=EXTRA_TOWNS[j];
      list.push({x:et.x, y:et.y, label:et.name, icon:"🏘️", kind:"extra"});
    }
  }
  if(LEAGUE_POS){
    list.push({x:LEAGUE_POS.x, y:LEAGUE_POS.y, label:(curWorld().leagueName||"联盟会场"), icon:isWorldChamp(wk)?"👑":"🏆", kind:"league"});
  }
  if(typeof BLACKMARKET_POS!=="undefined" && BLACKMARKET_POS){
    list.push({x:Math.round(BLACKMARKET_POS.x+0.5), y:Math.round(BLACKMARKET_POS.y+0.5), label:"地下黑市", icon:"🕶️", kind:"bm"});
  }
  if(typeof CUR_GATES!=="undefined" && CUR_GATES){
    for(var k=0;k<CUR_GATES.length;k++){
      var g=CUR_GATES[k], toN=WORLD_DATA[g.to]?WORLD_DATA[g.to].name:g.to;
      list.push({x:g.x, y:g.y, label:toN+"关口", icon:"🚪", kind:"gate"});
    }
  }
  return list;
}
function updateNavPill(){
  var pill=$("nav-pill"), txt=$("nav-pill-txt");
  var mmBar=$("mm-nav-bar"), mmTxt=$("mm-nav-txt"), mmFly=$("mm-nav-fly");
  var ok=!!(NAV_TARGET && NAV_TARGET.wk===curWorldKey() && S && S.pos);
  if(!ok){
    if(pill) pill.classList.add("hidden");
    if(mmBar) mmBar.classList.add("hidden");
    if(mmFly) mmFly.classList.add("hidden");
    syncHudOverlayLayout();
    return;
  }
  var dx=NAV_TARGET.x-S.pos.x, dy=NAV_TARGET.y-S.pos.y;
  var dist=Math.round(Math.hypot(dx,dy));
  var desc="🧭 "+NAV_TARGET.label+" · "+dirName8(dx,dy)+" "+dist+"格";
  if(pill && txt){ txt.textContent=desc; pill.classList.remove("hidden"); }
  if(mmBar && mmTxt){ mmTxt.textContent=desc; mmBar.classList.remove("hidden"); }
  if(mmFly){
    var canFly=(NAV_TARGET.kind==="spawn"||NAV_TARGET.kind==="town"||NAV_TARGET.kind==="extra"||NAV_TARGET.kind==="league") && (isFogRevealed(NAV_TARGET.wk, NAV_TARGET.x, NAV_TARGET.y) || (NAV_TARGET.kind==="spawn" && S.unlockedWorlds && S.unlockedWorlds[NAV_TARGET.wk]));
    mmFly.classList.toggle("hidden", !canFly);
    mmFly.onclick=canFly ? function(){ flyToLandmark(NAV_TARGET.x, NAV_TARGET.y, NAV_TARGET.label); } : null;
  }
  syncHudOverlayLayout();
}
function flyToLandmark(tx, ty, label){
  if(B){ toast("战斗中无法飞空"); return; }
  var fx=tx, fy=ty;
  if(blocked(fx, fy)){
    if(!blocked(tx, ty+2)){ fx=tx; fy=ty+2; }
    else{
      var found=false;
      for(var r=1;r<=6 && !found;r++){
        for(var dy=-r;dy<=r && !found;dy++){
          for(var dx=-r;dx<=r && !found;dx++){
            var cx=tx+dx, cy=ty+dy;
            if(cx>=1&&cx<MW-1&&cy>=1&&cy<MH-1&&!blocked(cx,cy)){ fx=cx; fy=cy; found=true; }
          }
        }
      }
    }
  }
  var wk=curWorldKey(), slot=WORLD_SLOT[wk]||{ox:0,oy:0};
  S.pos={x:fx, y:fy};
  revealGlobalFog(slot.ox+fx, slot.oy+fy, FOG_VISION_R);
  checkUnlockWorldSpawn(false);
  syncHeroToPos();
  clearNavTarget(true);
  closeBigMinimap();
  updateWorldHint(); updateHUD(); draw(); save(); jingle();
  toast("✈️ 已飞空抵达 "+(label||"目标城镇")+"！");
}
function setNavTarget(x,y,label,kind,silent){
  NAV_TARGET={wk:curWorldKey(), x:clamp(Math.round(x),1,MW-2), y:clamp(Math.round(y),1,MH-2), label:label||"目标点", kind:kind||"point"};
  updateNavPill();
  if(typeof draw==="function" && map && map.length) draw();
  if(!silent){
    var dx=NAV_TARGET.x-S.pos.x, dy=NAV_TARGET.y-S.pos.y;
    toast("🧭 已设导航："+NAV_TARGET.label+"（"+dirName8(dx,dy)+" "+Math.round(Math.hypot(dx,dy))+"格）");
  }
}
function clearNavTarget(silent){
  NAV_TARGET=null;
  updateNavPill();
  if(typeof draw==="function" && map && map.length) draw();
  if(!silent) toast("已清除导航");
}
function checkNavArrival(){
  if(!NAV_TARGET || NAV_TARGET.wk!==curWorldKey() || !S || !S.pos) return;
  if(Math.hypot(S.pos.x-NAV_TARGET.x, S.pos.y-NAV_TARGET.y)<=3){
    var lbl=NAV_TARGET.label;
    clearNavTarget(true);
    toast("📍 已抵达 "+lbl+"！");
  }
}
function renderMinimapQuick(){
  var box=$("mm-quick"); if(!box) return;
  box.textContent="";
  var wk=curWorldKey(), lms=navLandmarks().filter(function(lm){
    if(lm.kind==="spawn") return !!(S.unlockedWorlds && S.unlockedWorlds[wk]) || isFogRevealed(wk, lm.x, lm.y);
    if(lm.kind==="town" && lm.region && hasBadge(wk, lm.region)) return true;
    if(lm.kind==="league" && isWorldChamp(wk)) return true;
    return isFogRevealed(wk, lm.x, lm.y);
  });
  lms.forEach(function(lm){
    var flyable=(lm.kind==="spawn"||lm.kind==="town"||lm.kind==="extra"||lm.kind==="league");
    var wrap=document.createElement("span"); wrap.className="mm-chip-wrap";
    var b=document.createElement("button");
    b.type="button";
    var isOn=(NAV_TARGET && NAV_TARGET.wk===wk && Math.hypot(NAV_TARGET.x-lm.x, NAV_TARGET.y-lm.y)<=3);
    b.className="mm-chip"+(lm.kind==="bm"?" bm":(lm.kind==="league"?" lg":""))+(isOn?" on":"");
    b.textContent=lm.icon+" "+lm.label;
    b.addEventListener("click",function(){ setNavTarget(lm.x,lm.y,lm.label,lm.kind,false); closeBigMinimap(); });
    wrap.appendChild(b);
    if(flyable){
      var fb=document.createElement("button"); fb.type="button"; fb.className="mm-fly-mini";
      fb.textContent="✈️"; fb.title="飞空直达 "+lm.label;
      fb.addEventListener("click",function(){ flyToLandmark(lm.x,lm.y,lm.label); });
      wrap.appendChild(fb);
    }
    box.appendChild(wrap);
  });
}
function handleBigMinimapClick(e){
  var cv=$("minimap-big"); if(!cv || !map || !map.length) return;
  var wk=curWorldKey();
  var r=cv.getBoundingClientRect();
  var cx=(e.clientX-r.left)*(cv.width/r.width), cy=(e.clientY-r.top)*(cv.height/r.height);
  var sx=cv.width/MW, sy=cv.height/MH;
  var lms=navLandmarks().filter(function(lm){
    if(lm.kind==="spawn") return !!(S.unlockedWorlds && S.unlockedWorlds[wk]) || isFogRevealed(wk, lm.x, lm.y);
    if(lm.kind==="town" && lm.region && hasBadge(wk, lm.region)) return true;
    if(lm.kind==="league" && isWorldChamp(wk)) return true;
    return isFogRevealed(wk, lm.x, lm.y);
  });
  var pick=null, bestPx=22;
  for(var i=0;i<lms.length;i++){
    var dPx=Math.hypot(lms[i].x*sx-cx, lms[i].y*sy-cy);
    if(dPx<bestPx){ bestPx=dPx; pick=lms[i]; }
  }
  var tx=pick?pick.x:clamp(Math.floor(cx/sx),1,MW-2);
  var ty=pick?pick.y:clamp(Math.floor(cy/sy),1,MH-2);
  var lbl=pick?pick.label:(function(){
    if(!isFogRevealed(wk, tx, ty)) return "未探索区域";
    var ar=areaAt(tx,ty); return (ar&&ar.name)||REGION_NAME[regionAt(tx,ty)]||"探索点";
  })();
  var kind=pick?pick.kind:"point";
  if(NAV_TARGET && NAV_TARGET.wk===curWorldKey() && Math.hypot(NAV_TARGET.x-tx, NAV_TARGET.y-ty)<=5){
    closeBigMinimap();
    return;
  }
  setNavTarget(tx,ty,lbl,kind,false);
  renderMinimapQuick();
}
function openSignpost(sx,sy){
  if(!$("panel-sign") || !$("sign-body")) return;
  var wk=curWorldKey(), tw=inTownAt(sx,sy), ar=areaAt(sx,sy), reg=regionAt(sx,sy);
  var nearGate=null;
  if(CUR_GATES){
    for(var gi=0;gi<CUR_GATES.length;gi++){
      if(Math.hypot(CUR_GATES[gi].x-sx, CUR_GATES[gi].y-sy)<=5){ nearGate=CUR_GATES[gi]; break; }
    }
  }
  var lvTxt=(ar&&ar.lv)?("Lv."+ar.lv[0]+"~"+ar.lv[1]):"Lv.1~25";
  $("sign-title").textContent=nearGate
    ?("🪧 "+(WORLD_DATA[nearGate.to]?WORLD_DATA[nearGate.to].name:nearGate.to)+"方向关口")
    :(tw?("🪧 "+tw.name):("🪧 "+(ar?ar.name:"野外")+" · "+lvTxt));
  var body=$("sign-body"); body.textContent="";

  var intro=document.createElement("p"); intro.className="dex-note"; intro.style.marginBottom="8px";
  intro.textContent=nearGate
    ?("穿过关口即可步行前往「"+(WORLD_DATA[nearGate.to]?WORLD_DATA[nearGate.to].name:nearGate.to)+"」地区，抵达当地绿点可解锁传送。")
    :(tw?(tw.gymName?("城镇安全区 · 镇守道馆："+tw.gymName+"（"+(tw.leaderName||"")+"）"):"城镇安全区 · 可逛商店与休息")
      :((ar&&ar.desc?ar.desc+" · ":"")+REGION_NAME[reg]+"地形（"+lvTxt+"）"));
  body.appendChild(intro);

  function addNavRow(title,sub,tx,ty,kind){
    var row=document.createElement("div"); row.className="sign-nav-row";
    var d=document.createElement("div"); d.className="sn-txt";
    var b=document.createElement("b"); b.textContent=title;
    var sm=document.createElement("small");
    var dist=Math.round(Math.hypot(tx-S.pos.x, ty-S.pos.y));
    sm.textContent=sub+"（"+dirName8(tx-S.pos.x, ty-S.pos.y)+" "+dist+"格）";
    d.appendChild(b); d.appendChild(sm);
    var btn=miniBtn("🧭 导航","gold",function(){ setNavTarget(tx,ty,title,kind,false); $("panel-sign").classList.add("hidden"); });
    row.appendChild(d); row.appendChild(btn); body.appendChild(row);
  }

  if(tw && tw.gym){
    var gBeat=hasBadge(wk,tw.region);
    addNavRow(tw.gymName||"道馆",(gBeat?"🏅 已获徽章":"⚔️ 未挑战 · 馆主 "+tw.leaderName), tw.gym.x, tw.gym.y+2, "town");
  }else if(TOWNS && TOWNS.length){
    var nextGym=null, bestGD=1e9;
    for(var ti=0;ti<TOWNS.length;ti++){
      if(hasBadge(wk,TOWNS[ti].region)) continue;
      var gd=Math.hypot(TOWNS[ti].x-sx, TOWNS[ti].y-sy);
      if(gd<bestGD){ bestGD=gd; nextGym=TOWNS[ti]; }
    }
    if(nextGym) addNavRow(nextGym.gymName,nextGym.name+" · 馆主 "+nextGym.leaderName, nextGym.x, nextGym.y, "town");
  }
  if(BLACKMARKET_POS){
    addNavRow("地下黑市","🕶️ 荒野秘境传闻 · 仅此一条线索", Math.round(BLACKMARKET_POS.x+0.5), Math.round(BLACKMARKET_POS.y+0.5), "bm");
  }
  if(LEAGUE_POS && badgeCount(wk)>=BADGE_MAX){
    addNavRow(curWorld().leagueName||"联盟会场","🏆 徽章齐集 · 可挑战冠军之路", LEAGUE_POS.x, LEAGUE_POS.y+2, "league");
  }

  /* 收集当地出没的代表与稀有/传说宠 */
  var seenSp={}, spList=[];
  function pushSp(id){
    if(!id || seenSp[id]) return;
    var sp=byId(id); if(!sp) return;
    seenSp[id]=1; spList.push(sp);
  }
  if(ar && ar.legendaries) ar.legendaries.forEach(pushSp);
  if(ar && ar.featured) ar.featured.slice(0,5).forEach(pushSp);
  var wildPool=_rollWildCandidates(wk,reg,ar,wildBaseLv(),false).slice();
  wildPool.sort(function(a,b){ return (b.sp.rarity-a.sp.rarity)||(b.w-a.w); });
  for(var wi=0;wi<wildPool.length && spList.length<8;wi++) pushSp(wildPool[wi].sp.id);

  if(spList.length){
    var hd=document.createElement("div"); hd.className="pi-sec-head"; hd.style.marginTop="10px";
    hd.innerHTML="<b>🌿 附近野怪与稀有分布</b>";
    body.appendChild(hd);
    var grid=document.createElement("div"); grid.className="sign-grid";
    spList.slice(0,8).forEach(function(sp){
      var card=document.createElement("div"); card.className="sign-sp";
      var ico=document.createElement("span"); ico.className="ss-ico"; setAvatar(ico,sp);
      var info=document.createElement("div"); info.className="ss-info";
      var nm=document.createElement("b"); nm.textContent=sp.name;
      var sm=document.createElement("small");
      var own=ownedCount(sp.id), got=!!(S.discovered&&S.discovered[sp.id]);
      var rTag=sp.rarity===2?"🌟传说":(sp.rarity===1?"✨稀有":"常见");
      sm.textContent=rTag+" · "+(own>0?("✔×"+own):(got?"📖已见":"未遇"));
      info.appendChild(nm); info.appendChild(sm);
      card.appendChild(ico); card.appendChild(info);
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }
  $("panel-sign").classList.remove("hidden");
}
