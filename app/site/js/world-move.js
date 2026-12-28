"use strict";
/* SECTION: movement */
/* ══ v14 水域与骑乘 ══
   规则：无水系宠时完全下不了水（浅水/深海都挡）；带水系宠可下水游泳；
   骑乘（队伍里有带 ride 的宠）移动 1.6 倍速；水上骑乘额外提速。 */
function isWaterTile(v){ return v===T.WATER||v===T.DEEP; }
function waterCount(){ var n=0; S.party.forEach(function(p){ if(p.hp>0){ var sp=byId(p.sp); if(sp&&typesOf(sp).indexOf("water")>=0) n++; } }); return n; }
function rideMount(){                        /* 当前可骑的宠（优先在水上能骑的） */
  var onWater=isWaterTile(tileAt(S.pos.x,S.pos.y)), best=null;
  S.party.forEach(function(p){
    if(p.hp<=0) return;
    var sp=byId(p.sp); if(!sp||!sp.ride) return;
    var ok=(sp.ride==="water"||sp.ride2==="water")||(sp.ride==="fly"||sp.ride2==="fly")||sp.ride==="land";
    if(onWater && !(sp.ride==="water"||sp.ride2==="water"||sp.ride==="fly"||sp.ride2==="fly")) return;
    if(!best) best=sp;
  });
  return best;
}
function swimSpeed(){                        /* 返回 0 表示不能下水；否则为速度倍率 */
  var v=tileAt(S.pos.x,S.pos.y);
  if(isWaterTile(v)){
    if(waterCount()<=0) return 0;            /* 无水系宠：深水挡路 */
    var m=rideMount();
    if(m && (m.ride==="water"||m.ride2==="water"||m.ride==="fly"||m.ride2==="fly")) return 1.0;
    return 0.38;                             /* 只能游，慢 */
  }
  return rideMount()?1.6:1;                  /* 陆上骑乘 1.6 倍 */
}
function curSpeed(){ return Math.max(0.38, swimSpeed() || 0.38); }
var moveHoldStart=0, _lastMoveAt=0;
function isSprinting(){ return !!(moveHoldStart && (Date.now()-moveHoldStart>=1000)); }
function moveIntervalMs(){
  var base=Math.round(150/curSpeed());
  return isSprinting()?Math.max(55,Math.round(base/1.65)):base;
}
/* 深水/水域遭遇：水里也可能有宠（野生遇敌），草丛另算 */
function globalSectorAt(gx,gy){
  if(gx<0||gy<0||gx>=GLOBAL_W||gy>=GLOBAL_H) return null;
  var col=Math.floor(gx/MW), row=Math.floor(gy/MH);
  var wk=WORLD_GRID[row]&&WORLD_GRID[row][col];
  if(!wk) return null;
  var lx=gx-col*MW, ly=gy-row*MH;
  return {col:col, row:row, wk:wk, sec:getSector(wk), lx:lx, ly:ly, idx:ly*MW+lx};
}
function globalTileAt(gx,gy){
  var g=globalSectorAt(gx,gy);
  return g?g.sec.map[g.idx]:T.DEEP;
}
function isTileBlockedVal(v){
  if(v===T.TREE||v===T.LAVA||v===T.ROCK||v===T.HOUSE||v===T.FENCE||v===T.WATERFALL) return true;
  if(isWaterTile(v)) return waterCount()<=0;
  return false;
}
function blocked(x,y){
  return isTileBlockedVal(tileAt(x,y));
}
function moveStateText(){
  var v=tileAt(S.pos.x,S.pos.y);
  if(isWaterTile(v)){
    var m=rideMount();
    if(m && (m.ride==="water"||m.ride2==="water"||m.ride==="fly"||m.ride2==="fly")) return " · 🌊骑乘"+m.name;
    return " · 🏊游泳";
  }
  var m2=rideMount();
  return m2?(" · 🐎骑乘"+m2.name):"";
}
function updateWorldHint(){
  var el=$("hint"); if(!el || !S || !S.pos) return;
  var wName=curWorld().name;
  var tw=inTownAt(S.pos.x,S.pos.y);
  if(tw){
    el.textContent=wName+"·"+tw.name+" · 安全区"+moveStateText();
    return;
  }
  var reg=regionAt(S.pos.x,S.pos.y), ar=areaAt(S.pos.x,S.pos.y);
  var lr=(ar&&ar.lv)?ar.lv:(LV_RANGE[reg]||[1,25]);
  el.textContent=wName+"·"+ar.name+" · Lv."+lr[0]+"~"+lr[1]+moveStateText();
}
function checkUnlockWorldSpawn(silent){
  if(!S || !S.pos || !SPAWN_TOWN) return false;
  var wk=curWorldKey();
  S.unlockedWorlds=S.unlockedWorlds||{kanto:1};
  if(S.unlockedWorlds[wk]) return false;
  if(Math.abs(S.pos.x-SPAWN_TOWN.x)<=7 && Math.abs(S.pos.y-SPAWN_TOWN.y)<=5){
    S.unlockedWorlds[wk]=1;
    if(!silent){ jingle(); toast("🏠 已抵达"+SPAWN_TOWN.name+"，解锁"+curWorld().name+"传送点！"); }
    save();
    return true;
  }
  return false;
}
function openWorldMap(){
  var body=$("worldmap-body"); if(!body) return;
  body.textContent="";
  var cur=curWorldKey();
  S.unlockedWorlds=S.unlockedWorlds||{kanto:1};
  S.unlockedWorlds.kanto=1;
  var grid=document.createElement("div");
  grid.className="wm-grid";
  for(var gr=0;gr<WORLD_ROWS;gr++){
    for(var gc=0;gc<WORLD_COLS;gc++){
      (function(wk){
        var w=WORLD_DATA[wk], bc=badgeCount(wk), champ=isWorldChamp(wk), isCur=(wk===cur), unl=!!S.unlockedWorlds[wk];
        var cell=document.createElement("button");
        cell.className="wm-cell"+(isCur?" cur":(!unl?" locked":""));
        cell.textContent=(unl?(isCur?"📍":(champ?"👑":"🏠")):"🔒")+" "+w.name+"\n"+(unl?("🏅 "+bc+"/"+BADGE_MAX):"未解锁");
        if(unl){
          cell.addEventListener("click",function(){ switchWorld(wk); });
        }else{
          cell.disabled=true;
        }
        grid.appendChild(cell);
      })(WORLD_GRID[gr][gc]);
    }
  }
  body.appendChild(grid);
  WORLD_KEYS.forEach(function(wk){
    var w=WORLD_DATA[wk];
    var bc=badgeCount(wk);
    var champ=isWorldChamp(wk);
    var unl=!!S.unlockedWorlds[wk];
    var spName=(WORLD_GEO[wk] && WORLD_GEO[wk].spawn && WORLD_GEO[wk].spawn.name) ? WORLD_GEO[wk].spawn.name : "起始小屋";
    var row=document.createElement("div"); row.className="pet-row";
    var ico=document.createElement("span"); ico.className="ico"; ico.textContent=unl?(wk===cur?"📍":(champ?"👑":"🏠")):"🔒";
    var d=document.createElement("span"); d.className="desc";
    var top=document.createElement("div"); top.className="pr-top";
    var b=document.createElement("b"); b.textContent=w.name+"地区"+(champ?" · 🏆冠军":"");
    var lvTag=document.createElement("span"); lvTag.className="pr-lv"; lvTag.textContent=unl?("🏅 "+bc+"/"+BADGE_MAX):"🔒 未解锁";
    top.appendChild(b); top.appendChild(lvTag);
    var s=document.createElement("span");
    s.textContent=unl?("传送落点："+spName+" · #"+w.dex):("需先抵达「"+spName+"」绿点解锁");
    d.appendChild(top); d.appendChild(s);
    var acts=document.createElement("span"); acts.className="acts";
    var btn=miniBtn(!unl?"🔒 未解锁":(wk===cur?"🏠 回小屋":"✈️ 传送到小屋"), unl?(wk===cur?"":"gold"):"gray", function(){ switchWorld(wk); });
    if(!unl) btn.disabled=true;
    acts.appendChild(btn);
    row.appendChild(ico); row.appendChild(d); row.appendChild(acts);
    body.appendChild(row);
  });
  if($("worldmap-count")) $("worldmap-count").textContent="（总徽章 "+totalBadgeCount()+"/"+(WORLD_KEYS.length*BADGE_MAX)+"）";
  $("panel-worldmap").classList.remove("hidden");
}
function switchWorld(wKey){
  if(!WORLD_DATA[wKey]) return;
  if(B){ toast("正在战斗中，先结束战斗再传送！"); return; }
  S.unlockedWorlds=S.unlockedWorlds||{kanto:1};
  S.unlockedWorlds.kanto=1;
  if(!S.unlockedWorlds[wKey]){
    var _sn=(WORLD_GEO[wKey]&&WORLD_GEO[wKey].spawn&&WORLD_GEO[wKey].spawn.name)?WORLD_GEO[wKey].spawn.name:"起始小屋";
    toast("🔒 需先徒步抵达"+WORLD_DATA[wKey].name+"「"+_sn+"」绿点才能解锁传送");
    return;
  }
  S.worldPos=S.worldPos||{};
  S.worldPos[curWorldKey()]={x:S.pos.x,y:S.pos.y};
  activateSector(wKey);
  sparkles=[];
  S.pos={x:SPAWN.x,y:SPAWN.y};
  if(blocked(S.pos.x,S.pos.y)) S.pos={x:SPAWN.x,y:SPAWN.y};
  S.worldPos[wKey]={x:S.pos.x,y:S.pos.y};
  if(typeof ensureRegionFogInit==="function") ensureRegionFogInit(wKey);
  $("panel-worldmap").classList.add("hidden");
  if(typeof syncHeroToPos==="function") syncHeroToPos();
  if(typeof updateNavPill==="function") updateNavPill();
  updateWorldHint(); updateHUD(); draw(); save();
  toast("🏠 已传送至"+curWorld().name+"·"+(SPAWN_TOWN?SPAWN_TOWN.name:"起始小屋")+"！");
}
var MODAL_IDS=["screen-battle","swap-panel","panel-dex","panel-shop","panel-blackmarket","panel-item-use","panel-hosp","panel-home","panel-petinfo","panel-learn","panel-evo","panel-trainer","panel-worldmap","panel-gym","panel-minimap","panel-sign","panel-spar","panel-confirm","enc-panel","panel-auth","panel-quest","panel-dialog"];
function hasOpenModal(){
  if($("screen-battle") && !$("screen-battle").classList.contains("hidden")) return true;
  if(typeof document!=="undefined" && document.querySelector && document.querySelector(".overlay:not(.hidden)")) return true;
  return MODAL_IDS.some(function(id){ var el=$(id); return !!(el && !el.classList.contains("hidden")); });
}
function move(dx,dy,fromLoop){
  if(!S || $("screen-world").classList.contains("hidden")) return;
  if(B || hasOpenModal()){ if(typeof stopMoveRepeat==="function") stopMoveRepeat(); return; }
  var oldSlot=WORLD_SLOT[curWorldKey()]||{ox:0,oy:0};
  var oldGx=oldSlot.ox+S.pos.x, oldGy=oldSlot.oy+S.pos.y;
  var nx=S.pos.x+dx, ny=S.pos.y+dy;
  if(nx<0||nx>=MW||ny<0||ny>=MH){
    var slot=WORLD_SLOT[curWorldKey()];
    if(!slot) return;
    var gx=slot.ox+nx, gy=slot.oy+ny;
    var gs=globalSectorAt(gx,gy);
    if(!gs) return;
    var nv=gs.sec.map[gs.idx];
    if(isTileBlockedVal(nv)){
      if(typeof setHeroDir==="function") setHeroDir(dx,dy);
      if(isWaterTile(nv)) toast("🌊 深海挡路——队里带一只水系宠才能下水");
      return;
    }
    S.worldPos=S.worldPos||{};
    S.worldPos[curWorldKey()]={x:S.pos.x,y:S.pos.y};
    activateSector(gs.wk);
    sparkles=[];
    S.pos={x:gs.lx, y:gs.ly}; S.steps++;
    if(typeof ensureRegionFogInit==="function") ensureRegionFogInit(gs.wk);
    if(typeof revealGlobalFog==="function") revealGlobalFog(gx, gy, FOG_VISION_R);
    if(typeof triggerHeroRun==="function") triggerHeroRun(dx,dy,oldGx,oldGy,gx,gy,nv);
    if(typeof updateNavPill==="function") updateNavPill();
    var unl=checkUnlockWorldSpawn(false);
    updateWorldHint(); updateHUD(); if(!fromLoop) draw(); save();
    if(!unl) toast("🗺️ 已进入"+curWorld().name+"地区！");
    return;
  }
  if(blocked(nx,ny)){
    if(typeof setHeroDir==="function") setHeroDir(dx,dy);
    if(isWaterTile(tileAt(nx,ny))) toast("🌊 深海挡路——队里带一只水系宠才能下水");
    return;
  }
  var prevTv=tileAt(S.pos.x,S.pos.y);
  S.pos.x=nx; S.pos.y=ny; S.steps++;
  var tv=tileAt(nx,ny);
  if(typeof revealGlobalFog==="function") revealGlobalFog(oldSlot.ox+nx, oldSlot.oy+ny, FOG_VISION_R);
  if(typeof triggerHeroRun==="function") triggerHeroRun(dx,dy,oldGx,oldGy,oldSlot.ox+nx,oldSlot.oy+ny,tv);
  /* v29：野外 NPC 已全部移除，训练师对战改为道馆挑战（见 openGym） */
  var unlHere=checkUnlockWorldSpawn(false);
  if(typeof checkNavArrival==="function") checkNavArrival();
  if(typeof updateNavPill==="function") updateNavPill();
  updateWorldHint();
  if(tv===T.HOSP){ updateHUD(); draw(); save(); if(prevTv!==T.HOSP){ stopMoveRepeat(); openHospital(); } return; }
  /* v19：踩到道馆 / 联盟大赛 / 黑市 / 路牌 */
  if(tv===T.GYM){ var _gt=gymAt(nx,ny); updateHUD(); draw(); save();
    if(_gt && prevTv!==T.GYM){ stopMoveRepeat(); openGym(_gt); } return; }
  if(tv===T.LEAGUE){ updateHUD(); draw(); save(); if(prevTv!==T.LEAGUE){ stopMoveRepeat(); openLeague(); } return; }
  if(tv===T.BLACKMARKET){ updateHUD(); draw(); save(); if(prevTv!==T.BLACKMARKET){ stopMoveRepeat(); openBlackMarket(); } return; }
  if(tv===T.SIGN){ updateHUD(); draw(); save(); if(prevTv!==T.SIGN){ stopMoveRepeat(); openSignpost(nx,ny); } return; }
  if(typeof checkStoryEventAt==="function" && checkStoryEventAt(nx,ny)){ updateHUD(); draw(); save(); return; }
  var got=checkSparkle(nx,ny);
  var gotChest=(typeof checkRegionChest==="function")?checkRegionChest(nx,ny):false;
  var _er=(inTownAt(nx,ny) ? 0 : encRateOf(tv))*(typeof abEncRateMul==="function"?abEncRateMul():1);
  if(!got && _er>0){
    if(S.repelSteps>0){
      S.repelSteps--;
      if($("hud-repel-chip")) $("hud-repel-chip").classList.toggle("hidden", S.repelSteps<=0);
      if($("hud-repel")) $("hud-repel").textContent=S.repelSteps;
      if(S.repelSteps===0) toast("🧴 驱虫喷雾效果消退了");
    }else{
      maybeSpawnSparkle();
      if(Math.random()<_er){ stopMoveRepeat(); draw(); openEncounter(rollEnemy()); return; }
    }
  }
  if(got || gotChest || unlHere){ updateHUD(); if(!fromLoop) draw(); save(); return; }
  if(!fromLoop) draw();
  if(typeof scheduleMoveSave==="function") scheduleMoveSave(); else save();
}
function regionHint(x,y){
  var reg=regionAt(x,y);
  var ar=areaAt(x,y);
  var _lr=(ar&&ar.lv)?ar.lv:(LV_RANGE[reg]||[1,25]);
  var _tag="（Lv."+_lr[0]+"~"+_lr[1]+"）";
  if(ar && ar.desc) return ar.desc+"！"+_tag;
  if(reg==="water") return "水畔水属性小宠出没！"+_tag;
  if(reg==="forest") return "林间草系小宠出没！"+_tag;
  if(reg==="volcano") return "岩浆旁火与岩系小宠出没！"+_tag;
  if(reg==="mine") return "矿脉边岩系小宠出没！"+_tag;
  if(reg==="ocean") return "海里水属性小宠出没（带水系宠物才能下水）！"+_tag;
  if(reg==="flower") return "花田里草系与天空小宠出没！"+_tag;
  if(reg==="snow") return "雪原上冰系小宠出没！"+_tag;
  if(reg==="desert") return "荒漠里地面系小宠出没！"+_tag;
  return "平原常见小宠出没！"+_tag;
}
function checkSparkle(x,y){
  for(var i=0;i<sparkles.length;i++){
    var p=sparkles[i];
    if(p.x===x&&p.y===y){
      sparkles.splice(i,1);
      if(p.type==="coins"){ S.coins+=p.amt; toast("✨ 捡到 🪙×"+p.amt); }
      else { S.balls[p.ballIdx]+=1; toast("✨ 捡到 "+BALLS[p.ballIdx].emoji+BALLS[p.ballIdx].name+" ×1"); }
      beep(880,.09); updateHUD(); save(); return true;
    }
  }
  return false;
}
function maybeSpawnSparkle(){
  if(S.steps%14!==0 || sparkles.length>=6) return;
  var tries=0;
  while(tries++<40){
    var x=ri(1,MW-2), y=ri(1,MH-2);
    if(tileAt(x,y)===T.TALL && !sparkles.some(function(p){return p.x===x&&p.y===y;})){
      var arL=areaAt(x,y), hiL=(arL&&arL.lv)?arL.lv[1]:15;
      var r=Math.random(), sp={x:x,y:y,type:"ball",amt:1,ballIdx:0};
      if(r<0.42){ sp.ballIdx=Math.random()<0.35?1:0; }
      else if(r<0.78){ sp.type="coins"; sp.amt=ri(15, 22+Math.round(hiL*0.4)); sp.ballIdx=-1; }
      else { sp.type="coins"; sp.amt=ri(28, 36+Math.round(hiL*0.65)); sp.ballIdx=-1; }
      sparkles.push(sp); return;
    }
  }
}
/* SECTION: level & evo */
/* ══ v41：经验曲线改用**宝可梦官方六种曲线** ══
   原来是一条线性线 `10 + lv*2`（升到 100 级累计才 10890，而官方较快组要 1000000，差近百倍），
   所以几乎一场一级。现在每只宠用**它自己在官方数据里的曲线**（PokéAPI growth_rate，
   注入到 SPECIES 的 `growth` 字段）；洛克王国没有官方曲线，统一按 medium（较快组）。
   下面返回「升到第 n 级所需的累计经验」，口径与 wiki 的累积经验值表一致。 */
var GROWTH_FN={
  "fast":                function(n){ return Math.floor(0.8*n*n*n); },                                      /* 快组 */
  "medium":              function(n){ return Math.floor(n*n*n); },                                           /* 较快组（多数宝可梦） */
  "slow":                function(n){ return Math.floor(1.25*n*n*n); },                                      /* 慢组 */
  "medium-slow":         function(n){ return Math.max(0, Math.floor(1.2*n*n*n - 15*n*n + 100*n - 140)); },   /* 较慢组（御三家） */
  "slow-then-very-fast": function(n){                                                                        /* 最快组 Erratic */
    if(n<=50) return Math.floor(-0.02*Math.pow(n,4) + 2*n*n*n);
    if(n<=68) return Math.floor(-0.01*Math.pow(n,4) + 1.5*n*n*n);
    if(n<=98) return Math.floor(0.002*n*n*n*Math.floor((1911-10*n)/3));
    return Math.floor(-0.01*Math.pow(n,4) + 1.6*n*n*n);
  },
  "fast-then-very-slow": function(n){                                                                        /* 最慢组 Fluctuating */
    if(n<=15) return Math.floor(0.02*n*n*n*Math.floor((n+73)/3));
    if(n<=36) return Math.floor(0.02*Math.pow(n,4) + 0.28*n*n*n);
    return Math.floor(0.02*n*n*n*Math.floor((n+64)/2));
  }
};
function growthOf(sp){ return (sp && sp.growth && GROWTH_FN[sp.growth]) ? sp.growth : "medium"; }
function expTotalOf(sp, lv){
  var n=Math.max(1, Math.min(100, lv||1));
  if(n<=1) return 0;                                  /* 官方：1 级累计经验为 0 */
  return GROWTH_FN[growthOf(sp)](n);
}
/* 从 lv 升到 lv+1 所需经验（官方口径 = 两档累计值之差） */
function expNeed(lv, sp){ return Math.max(1, expTotalOf(sp,(lv||1)+1) - expTotalOf(sp, lv||1)); }
/* ══ v41：获得经验改用官方第七世代公式 ══
   官方：exp = (b × L/5 × s × k × ((2L+10)/(L+Lp+10))^2.5 + 1) × t × e × f × v × p
   本作：b = 该物种的官方「基础经验值」（SPECIES 的 b 字段；洛克无官方值 → 种族值总和/3 近似），
        L = 对手等级，Lp = 我方等级，其余系数本作都没有对应机制，取 1。
   原来给的经验是「对手血量上限」（随等级线性增长），配线性曲线还看得过去；
   曲线换成三次方后必须同步改，否则高等级要打几百场。 */
function baseExpOf(sp){
  if(!sp) return 60;
  if(typeof sp.b === "number" && sp.b > 0) return sp.b;
  var t=statOf(sp,"a")+statOf(sp,"d")+statOf(sp,"spa")+statOf(sp,"spd")+statOf(sp,"s")+hpBaseOf(sp);
  return Math.max(30, Math.round(t/3));
}
function expFromFoe(foeSp, foeLv, myLv, isTrainer){
  var b=baseExpOf(foeSp);
  var L=Math.max(1, foeLv||1), Lp=Math.max(1, myLv||1);
  var ratio=(2*L+10)/(L+Lp+10);
  var v=b*L/5*Math.pow(ratio,2.5)+1;
  var stageMul=1+Math.min(0.65, Math.max(0, (Lp-15)/100));
  v*=stageMul;
  if(isTrainer) v*=1.5;                    /* 训练师/道馆战加成（官方第七世代已取消，本作保留更好玩） */
  return Math.max(1, Math.round(v));
}
function petStatSnap(p){
  if(!p) return null;
  var sp=byId(p.sp); if(!sp) return null;
  var sh=!!p.shiny;
  return {
    hp:maxHpOf(p),
    a:statValOf(sp,"a",p.lv,p.trait,p.shadow,sh),
    d:statValOf(sp,"d",p.lv,p.trait,false,sh),
    spa:statValOf(sp,"spa",p.lv,p.trait,p.shadow,sh),
    spd:statValOf(sp,"spd",p.lv,p.trait,false,sh),
    s:statValOf(sp,"s",p.lv,p.trait,false,sh)
  };
}
function formatStatDiff(b0, b1){
  if(!b0 || !b1) return "";
  var parts=[];
  [["hp","HP"],["a","攻"],["d","防"],["spa","特攻"],["spd","特防"],["s","速"]].forEach(function(it){
    var d=(b1[it[0]]||0)-(b0[it[0]]||0);
    if(d>0) parts.push(it[1]+"+"+d);
  });
  return parts.join(" ");
}
function nextEvoInfo(p){
  if(!p) return null;
  var c=EVO[p.sp]; if(!c) return null;
  var arr=Array.isArray(c.to)?c.to:[c.to];
  return {lv:c.lv, to:arr, branch:arr.length>1, ready:(p.lv||1)>=c.lv};
}
function nextLearnNodeOf(p){
  if(!p) return null;
  var lv=p.lv||1;
  for(var i=0;i<LEARN_NODES.length;i++){
    if(LEARN_NODES[i]>lv) return LEARN_NODES[i];
  }
  return null;
}
function playLevelUpFX(lvText){
  var vfx=$("battle-vfx"); if(!vfx) return;
  var el=document.createElement("div");
  el.className="vfx-lvup";
  el.textContent=lvText||"⬆ LV UP!";
  vfx.appendChild(el);
  setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 980);
}
/* ══ v49：经验改成官方「全队共享」规则（宝可梦第 6 世代起）══
   官方：参战的宝可梦拿 **100%** 经验，队伍中其它**未倒下**的成员各拿 **50%**；
   而且每只宠的经验值要**按它自己的等级**独立套公式 —— 官方公式里 Lp 是获得者的等级，
   所以低等级队友实际拿到的点数更多（这是官方设定，专门方便带新宠）。
   倒下的成员不参与分配（同官方）。原来只有参战宠拿经验（第 1~5 世代的做法）。 */
function gainExpTeam(foeSp, foeLv, isTrainer, battler){
  if(!S || !S.party || !S.party.length) return 0;
  if(!battler) battler=selfPet()||S.party.filter(function(p){ return p && p.hp>0; })[0]||null;
  var charmMul=1;
  if(B && B._expCharmUsed){ charmMul=2; }
  else if(S && S.expCharmBattles>0){ charmMul=2; S.expCharmBattles--; if(B) B._expCharmUsed=true; }
  var n=0, ups=[], battlerGain=0;
  /* ══ v49：先把「参与分配」的名单固定下来 ══
     gainExp() 内部会调用 runEvoCheck()，而进化是**遍历全队**的、还会改动 hp；
     如果边遍历边判断 p.hp，排在后面的倒下宠可能先被进化"补满血"、再混进分配名单。
     所以先快照名单，再逐个发经验。 */
  var eligible=S.party.slice().filter(function(p){ return p && p.hp>0 && (p.lv||1)<100; });
  eligible.forEach(function(p){
    var isBattler=(p===battler);
    var amt=Math.round(expFromFoe(foeSp, foeLv, p.lv||1, isTrainer)*(isBattler?1:0.5)*charmMul);
    if(amt<=0) return;
    var res=gainExp(p, amt);
    n++;
    if(isBattler) battlerGain=amt;
    if(!isBattler && res && res.lvGain>0) ups.push(byId(p.sp).name+" Lv."+res.lv0+"→"+res.lv1);   /* 参战宠的升级提示由 gainExp 自己输出 */
  });
  if(battlerGain>0 && battler) log("✨ "+byId(battler.sp).name+" 获得 "+battlerGain+" 点经验"+(charmMul>1?"（🥚×2）":"")+"！");
  if(n>1) log("📗 全队共享经验：参战 100% · 队友各 50%");
  if(ups.length) log("🆙 队友成长："+ups.join(" · "));
  return n;
}
/* ══ v17 升级学招：到 15/25/35/45/55/65/75 级各解锁一座池，挑一个换上去 ══ */
var pendLearn=[], learnDlg=null;
/* 入队：同一只宠同一个节点只排一次 */
function queueLearn(pet, node, deferPopup){
  if(!pet || !node) return;
  if((pet.learned||[]).indexOf(node)>=0) return;
  if(pendLearn.some(function(x){ return x.pet===pet && x.node===node; })) return;
  pendLearn.push({pet:pet, node:node});
  if(!deferPopup) maybeLearnPopup();
}
/* 战斗中不打断，等退出战斗再弹 */
function maybeLearnPopup(){
  if(learnDlg || evoDlg || pendEvo.length) return;
  if(!pendLearn.length) return;
  if(B) return;
  var item=pendLearn[0];
  openLearnDialog(item.pet, item.node);
}
function gainExp(pet,amt){
  if(!pet || pet.lv>=100) return {lv0:(pet&&pet.lv)||1, lv1:(pet&&pet.lv)||1, lvGain:0, diffTxt:""};
  var lv0=pet.lv||1, snap0=petStatSnap(pet);
  pet.exp=(pet.exp||0)+Math.max(1,Math.round(amt));
  var spOwn=byId(pet.sp);   /* v41：经验曲线按该物种的官方 growth，所以先取物种 */
  while(pet.lv<100 && pet.exp>=expNeed(pet.lv,spOwn)){
    pet.exp-=expNeed(pet.lv,spOwn);
    pet.lv++;
    if(pet.hp>0){
      var gain=maxHpAt(spOwn,pet.lv,!!pet.shiny)-maxHpAt(spOwn,pet.lv-1,!!pet.shiny);
      pet.hp=Math.min(maxHpOf(pet), Math.round(pet.hp+Math.max(1,gain)));
    }
    LEARN_NODES.forEach(function(node){
      if(pet.lv>=node && (pet.learned||[]).indexOf(node)<0) queueLearn(pet, node, true);
    });
  }
  if(pet.lv>=100) pet.exp=0;
  if(!B) runEvoCheck();
  var snap1=petStatSnap(pet), diffTxt=(pet.lv>lv0)?formatStatDiff(snap0, snap1):"";
  if(pet.lv>lv0 && B && pet===selfPet()){
    log("🆙 "+byId(pet.sp).name+" 升至 Lv."+pet.lv+"！"+(diffTxt?("（"+diffTxt+"）"):""));
    beep(784,.08); setTimeout(function(){ beep(1046,.14); },85);
    playLevelUpFX("⬆ Lv."+pet.lv+"!");
  }
  maybeLearnPopup();
  save();
  return {lv0:lv0, lv1:pet.lv, lvGain:pet.lv-lv0, diffTxt:diffTxt};
}
function levelUpPetBy(pet, n){
  if(!pet) return 0;
  var spOwn=byId(pet.sp), gained=0;
  for(var i=0;i<(n||1) && pet.lv<100;i++){
    pet.lv++; gained++;
    if(pet.hp>0){
      var hpInc=maxHpAt(spOwn,pet.lv,!!pet.shiny)-maxHpAt(spOwn,pet.lv-1,!!pet.shiny);
      pet.hp=Math.min(maxHpOf(pet), Math.round(pet.hp+Math.max(1,hpInc)));
    }
    LEARN_NODES.forEach(function(node){
      if(pet.lv>=node && (pet.learned||[]).indexOf(node)<0) queueLearn(pet, node, true);
    });
  }
  if(pet.lv>=100) pet.exp=0;
  if(!B) runEvoCheck();
  maybeLearnPopup();
  save();
  return gained;
}
var pendEvo=[], evoDlg=null;
function isBranchEvoReady(p){
  var info=nextEvoInfo(p);
  return !!(info && info.branch && info.ready);
}
function maybeEvoPopup(){
  if(B || evoDlg || !pendEvo.length) return false;
  var item=pendEvo[0];
  if(!item || !item.pet || !isBranchEvoReady(item.pet)){
    pendEvo.shift();
    return maybeEvoPopup();
  }
  openBranchEvoDialog(item.pet, false);
  return true;
}
function openBranchEvoDialog(pet, forceManual){
  if(!pet) return;
  var info=nextEvoInfo(pet);
  if(!info || !info.ready || !info.branch) return;
  if(forceManual) pet.evoDefer=null;
  var fromSp=byId(pet.sp);
  evoDlg={pet:pet, fromId:pet.sp, options:info.to};
  if($("evo-title")) $("evo-title").textContent="✨ "+(fromSp?fromSp.name:"伙伴")+"（Lv."+pet.lv+"）选择进化形态";
  var grid=$("evo-grid"); if(!grid) return;
  grid.textContent="";
  info.to.forEach(function(toId){
    var toSp=byId(toId); if(!toSp) return;
    var card=document.createElement("button");
    card.type="button"; card.className="evo-card";
    var ava=document.createElement("div"); ava.className="evo-ava";
    ava.textContent=toSp.emoji;
    setAvatar(ava, toSp, "", !!pet.shiny);
    var nm=document.createElement("b"); nm.textContent=(pet.shiny?"✨ ":"")+toSp.name;
    var pills=document.createElement("div"); pills.className="enc-pills";
    appendTypePills(pills, toSp);
    var bst=(toSp.base||0);
    var statPairs=[["HP",hpBaseOf(toSp)],["攻",statOf(toSp,"a")],["防",statOf(toSp,"d")],["特攻",statOf(toSp,"spa")],["特防",statOf(toSp,"spd")],["速",statOf(toSp,"s")]];
    statPairs.sort(function(x,y){ return y[1]-x[1]; });
    var meta=document.createElement("small");
    meta.textContent="种族 "+bst+" · "+statPairs[0][0]+" "+statPairs[0][1]+" / "+statPairs[1][0]+" "+statPairs[1][1];
    card.appendChild(ava); card.appendChild(nm); card.appendChild(pills); card.appendChild(meta);
    card.addEventListener("click",function(){ confirmBranchEvo(pet, toId); });
    grid.appendChild(card);
  });
  if($("panel-evo")) $("panel-evo").classList.remove("hidden");
}
function confirmBranchEvo(pet, toId){
  if(!pet || !byId(toId)) return;
  var fromId=pet.sp, fromSp=byId(fromId), toSp=byId(toId);
  var snap0=petStatSnap(pet), wasDown=(pet.hp<=0);
  pet.sp=toId; pet.evoDefer=null; pet.pp=null; pet.ppSp=null;
  if(typeof syncAbilityOnEvo==="function") syncAbilityOnEvo(pet, toId);
  pet.hp=wasDown?0:maxHpOf(pet);
  if(pet.st) pet.st.status=null;
  S.discovered[toId]=1;
  if(pet.shiny) markShinyDex(toId);
  ensureMoves(pet);
  var diffTxt=formatStatDiff(snap0, petStatSnap(pet));
  pendEvo=pendEvo.filter(function(x){ return x.pet!==pet; });
  evoDlg=null;
  if($("panel-evo")) $("panel-evo").classList.add("hidden");
  jingle();
  toast("✨ 进化成功！"+(fromSp?fromSp.name:fromId)+" → "+toSp.name+(diffTxt?("（"+diffTxt+"）"):""));
  runEvoCheck();
  renderSideDocks();
  if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
  if($("panel-petinfo")&&!$("panel-petinfo").classList.contains("hidden")) openPetInfo(pet);
  updateHUD(); save();
  if(!maybeEvoPopup()) maybeLearnPopup();
}
function deferBranchEvo(){
  var d=evoDlg;
  if(d && d.pet){
    d.pet.evoDefer=d.fromId||d.pet.sp;
    pendEvo=pendEvo.filter(function(x){ return x.pet!==d.pet; });
  }
  evoDlg=null;
  if($("panel-evo")) $("panel-evo").classList.add("hidden");
  save();
  renderSideDocks();
  if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
  if($("panel-petinfo")&&!$("panel-petinfo").classList.contains("hidden") && d && d.pet) openPetInfo(d.pet);
  toast("⏸️ 暂不进化，随时可在队伍页手动进化");
  if(!maybeEvoPopup()) maybeLearnPopup();
}
function runEvoCheck(){
  var done=[];
  S.party.concat(S.box).forEach(function(p){
    if(p && p.st && p.st.origSp) return;
    var guard=0;
    while(guard++<4){
      var chain=EVO[p.sp];
      if(!chain || p.lv<chain.lv) break;
      var arr=Array.isArray(chain.to)?chain.to:[chain.to];
      if(arr.length>1){
        if(p.evoDefer!==p.sp && !pendEvo.some(function(x){ return x.pet===p && x.fromId===p.sp; })){
          pendEvo.push({pet:p, fromId:p.sp, options:arr});
        }
        break;
      }
      var to=arr[0];
      if(!byId(to)) break;
      var fromName=byId(p.sp).name;
      /* v49：倒下的宠进化后**不应被"复活"** —— 原来一律 p.hp=maxHpOf(p)，
         等于给战斗中濒死的宠补满血（配合全队经验分配时还会让「倒下不参与」判断失效）。 */
      var wasDown=(p.hp<=0);
      p.sp=to; p.evoDefer=null; p.pp=null; p.ppSp=null; p.hp=wasDown?0:maxHpOf(p);
      if(typeof syncAbilityOnEvo==="function") syncAbilityOnEvo(p, to);
      if(p.st) p.st.status=null;
      S.discovered[to]=1;
      if(p.shiny) markShinyDex(to);
      ensureMoves(p);
      done.push(fromName+" Lv."+p.lv+" → "+byId(to).name);
    }
  });
  if(done.length){
    jingle();
    setTimeout(function(){ toast("✨ 进化！"+done.join("；")); },300);
    save();
  }
  maybeEvoPopup();
}

