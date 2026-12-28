"use strict";
/* SECTION: fog of war (v1.3.0) */
var FOG_CELL=2, FOG_W=Math.ceil(MW/FOG_CELL), FOG_H=Math.ceil(MH/FOG_CELL);
var FOG_BITS=FOG_W*FOG_H, FOG_BYTES=Math.ceil(FOG_BITS/8), FOG_VISION_R=8;
var _fogCache={}, _fogDirty={}, _fogViewCv=null, _fogViewCtx=null;
var _fogViewKey="", _fogViewImg=null, _fogRevSeq=0, _vigGrad=null, _vigW=0, _vigH=0, _mmDrawKey="";
var _fogMmCv=null, _fogMmCtx=null, _fogMmWk=null, _fogMmDirty=true;
function resetFogCache(){
  _fogCache={}; _fogDirty={}; _fogMmWk=null; _fogMmDirty=true; _fogViewKey=""; _mmDrawKey=""; _fogRevSeq++;
}
function fogB64ToBytes(str){
  var out=new Uint8Array(FOG_BYTES);
  if(!str || typeof str!=="string") return out;
  try{
    var bin=atob(str), n=Math.min(out.length, bin.length);
    for(var i=0;i<n;i++) out[i]=bin.charCodeAt(i);
  }catch(e){}
  return out;
}
function fogBytesToB64(u8){
  var s="", step=4096;
  for(var i=0;i<u8.length;i+=step){
    var end=Math.min(u8.length, i+step), sub="";
    for(var j=i;j<end;j++) sub+=String.fromCharCode(u8[j]);
    s+=sub;
  }
  return btoa(s);
}
function getFogBuf(wk){
  if(!wk) wk=curWorldKey();
  if(_fogCache[wk]) return _fogCache[wk];
  var raw=(S && S.fog && S.fog[wk]) ? S.fog[wk] : "";
  var buf=fogB64ToBytes(raw);
  _fogCache[wk]=buf;
  return buf;
}
function isFogRevealed(wk, x, y){
  var fx=Math.floor(x/FOG_CELL), fy=Math.floor(y/FOG_CELL);
  if(fx<0 || fx>=FOG_W || fy<0 || fy>=FOG_H) return false;
  var bit=fy*FOG_W+fx, buf=getFogBuf(wk);
  return !!((buf[bit>>3]>>(bit&7))&1);
}
function isGlobalFogRevealed(gx, gy){
  var gs=globalSectorAt(gx, gy);
  if(!gs) return false;
  return isFogRevealed(gs.wk, gs.lx, gs.ly);
}
function revealFogAt(wk, cx, cy, r){
  var buf=getFogBuf(wk), rad=r||FOG_VISION_R, r2=rad*rad;
  var fx0=Math.max(0, Math.floor((cx-rad)/FOG_CELL)), fx1=Math.min(FOG_W-1, Math.floor((cx+rad)/FOG_CELL));
  var fy0=Math.max(0, Math.floor((cy-rad)/FOG_CELL)), fy1=Math.min(FOG_H-1, Math.floor((cy+rad)/FOG_CELL));
  var changed=false;
  for(var fy=fy0;fy<=fy1;fy++){
    var py=fy*FOG_CELL+FOG_CELL*0.5, dy=py-cy, dy2=dy*dy;
    for(var fx=fx0;fx<=fx1;fx++){
      var px=fx*FOG_CELL+FOG_CELL*0.5, dx=px-cx;
      if(dx*dx+dy2>r2) continue;
      var bit=fy*FOG_W+fx, by=bit>>3, mask=1<<(bit&7);
      if(!(buf[by]&mask)){ buf[by]|=mask; changed=true; }
    }
  }
  if(changed){
    _fogDirty[wk]=1;
    _fogRevSeq++;
    if(_fogMmWk===wk) _fogMmDirty=true;
  }
  return changed;
}
function revealGlobalFog(gx, gy, r){
  var rad=r||FOG_VISION_R, r2=rad*rad;
  var cgx0=Math.floor((gx-rad)/FOG_CELL)*FOG_CELL, cgx1=Math.floor((gx+rad)/FOG_CELL)*FOG_CELL;
  var cgy0=Math.floor((gy-rad)/FOG_CELL)*FOG_CELL, cgy1=Math.floor((gy+rad)/FOG_CELL)*FOG_CELL;
  for(var ty=cgy0;ty<=cgy1;ty+=FOG_CELL){
    var dy=(ty+FOG_CELL*0.5)-gy, dy2=dy*dy;
    for(var tx=cgx0;tx<=cgx1;tx+=FOG_CELL){
      var dx=(tx+FOG_CELL*0.5)-gx;
      if(dx*dx+dy2>r2) continue;
      var gs=globalSectorAt(tx, ty);
      if(!gs) continue;
      var fx=Math.floor(gs.lx/FOG_CELL), fy=Math.floor(gs.ly/FOG_CELL);
      var bit=fy*FOG_W+fx, by=bit>>3, mask=1<<(bit&7), buf=getFogBuf(gs.wk);
      if(!(buf[by]&mask)){
        buf[by]|=mask; _fogDirty[gs.wk]=1; _fogRevSeq++;
        if(_fogMmWk===gs.wk) _fogMmDirty=true;
      }
    }
  }
}
function ensureRegionFogInit(wk){
  if(!S || !wk) return;
  S.fog=S.fog||{};
  if(wk===curWorldKey() && S.pos) revealFogAt(wk, S.pos.x, S.pos.y, 12);
  var isUnl=(wk===curWorldKey()) || !!(S.unlockedWorlds && S.unlockedWorlds[wk]);
  if(isUnl){
    var sec=(wk===curWorldKey() && typeof SPAWN_TOWN!=="undefined" && SPAWN_TOWN)?{spawn:SPAWN_TOWN}:((typeof getSector==="function")?getSector(wk):null);
    if(sec && sec.spawn) revealFogAt(wk, sec.spawn.x, sec.spawn.y, 12);
  }
  if(wk===curWorldKey() && typeof TOWNS!=="undefined" && TOWNS){
    TOWNS.forEach(function(t){
      if(hasBadge(wk, t.region)) revealFogAt(wk, t.x, t.y, 14);
    });
  }
}
function fogExploredPct(wk){
  var buf=getFogBuf(wk), cnt=0;
  for(var i=0;i<FOG_BITS;i++){
    if((buf[i>>3]>>(i&7))&1) cnt++;
  }
  if(!cnt) return 0;
  return Math.max(1, Math.min(100, Math.round(cnt*100/FOG_BITS)));
}
function syncFogToSave(){
  if(!S) return;
  S.fog=S.fog||{};
  Object.keys(_fogDirty).forEach(function(wk){
    if(_fogDirty[wk] && _fogCache[wk]){
      S.fog[wk]=fogBytesToB64(_fogCache[wk]);
      delete _fogDirty[wk];
    }
  });
}
function drawMinimapFog(g, W, H, wk){
  if(!_fogMmCv){
    _fogMmCv=document.createElement("canvas");
    _fogMmCv.width=FOG_W; _fogMmCv.height=FOG_H;
    _fogMmCtx=_fogMmCv.getContext("2d");
  }
  if(_fogMmDirty || _fogMmWk!==wk){
    var buf=getFogBuf(wk), img=_fogMmCtx.createImageData(FOG_W, FOG_H), d=img.data;
    for(var fy=0;fy<FOG_H;fy++){
      for(var fx=0;fx<FOG_W;fx++){
        var bit=fy*FOG_W+fx, rev=((buf[bit>>3]>>(bit&7))&1), o=(bit<<2);
        if(rev){ d[o+3]=0; }
        else{ d[o]=16; d[o+1]=28; d[o+2]=38; d[o+3]=162; }
      }
    }
    _fogMmCtx.putImageData(img, 0, 0);
    _fogMmWk=wk; _fogMmDirty=false;
  }
  g.save();
  g.imageSmoothingEnabled=true;
  g.drawImage(_fogMmCv, 0, 0, FOG_W, FOG_H, 0, 0, W, H);
  g.restore();
}
function drawWorldFog(camX, camY, w, h){
  var gx0=Math.floor(camX)-FOG_CELL, gx1=Math.ceil(camX+w/TILE)+FOG_CELL;
  var gy0=Math.floor(camY)-FOG_CELL, gy1=Math.ceil(camY+h/TILE)+FOG_CELL;
  var cx0=Math.floor(gx0/FOG_CELL), cx1=Math.floor(gx1/FOG_CELL);
  var cy0=Math.floor(gy0/FOG_CELL), cy1=Math.floor(gy1/FOG_CELL);
  var cw=Math.max(1, cx1-cx0+1), ch=Math.max(1, cy1-cy0+1);
  if(!_fogViewCv){
    _fogViewCv=document.createElement("canvas");
    _fogViewCtx=_fogViewCv.getContext("2d");
  }
  if(_fogViewCv.width!==cw || _fogViewCv.height!==ch){
    _fogViewCv.width=cw; _fogViewCv.height=ch;
    _fogViewImg=null; _fogViewKey="";
  }
  var vKey=cx0+","+cy0+","+cw+","+ch+","+_fogRevSeq;
  if(_fogViewKey!==vKey || !_fogViewImg){
    if(!_fogViewImg) _fogViewImg=_fogViewCtx.createImageData(cw, ch);
    var d=_fogViewImg.data;
    for(var ry=0;ry<ch;ry++){
      var gy=(cy0+ry)*FOG_CELL+1;
      for(var rx=0;rx<cw;rx++){
        var gx=(cx0+rx)*FOG_CELL+1, rev=isGlobalFogRevealed(gx, gy), o=((ry*cw+rx)<<2);
        if(rev){ d[o+3]=0; }
        else{ d[o]=16; d[o+1]=28; d[o+2]=36; d[o+3]=210; }
      }
    }
    _fogViewCtx.putImageData(_fogViewImg, 0, 0);
    _fogViewKey=vKey;
  }
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(_fogViewCv, 0, 0, cw, ch, (cx0*FOG_CELL-camX)*TILE, (cy0*FOG_CELL-camY)*TILE, cw*FOG_CELL*TILE, ch*FOG_CELL*TILE);
  if(!_vigGrad || _vigW!==w || _vigH!==h){
    _vigGrad=ctx.createRadialGradient(w*0.5,h*0.5,Math.min(w,h)*0.40,w*0.5,h*0.5,Math.hypot(w,h)*0.52);
    _vigGrad.addColorStop(0,"rgba(12,26,22,0)");
    _vigGrad.addColorStop(0.76,"rgba(12,26,22,0)");
    _vigGrad.addColorStop(1,"rgba(12,26,22,0.14)");
    _vigW=w; _vigH=h;
  }
  ctx.fillStyle=_vigGrad;
  ctx.fillRect(0,0,w,h);
  ctx.restore();
}

var _CHEST_CACHE={};
function regionChests(wk){
  var key=wk||curWorldKey(), seed=(S&&S.mapSeed)||1;
  var cKey=seed+":"+key;
  if(_CHEST_CACHE[cKey]) return _CHEST_CACHE[cKey];
  var sec=(key===curWorldKey()&&map&&map.length)?{map:map,spawn:SPAWN_TOWN}:(typeof getSector==="function"?getSector(key):null);
  if(!sec || !sec.map || !sec.map.length) return [];
  var h=seed;
  for(var i=0;i<key.length;i++) h=(h*31+key.charCodeAt(i))>>>0;
  var rng=function(){ h=(Math.imul(h,1664525)+1013904223)>>>0; return h/4294967296; };
  var spX=(sec.spawn&&sec.spawn.x)||MAP_CX, spY=(sec.spawn&&sec.spawn.y)||MAP_CY;
  var reach=new Uint8Array(MW*MH);
  var rQ=new Int32Array(MW*MH), rh=0, rt=0, sIdx0=spY*MW+spX;
  var rBlocked=function(v){ return v===T.TREE||v===T.LAVA||v===T.ROCK||v===T.HOUSE||v===T.FENCE||v===T.WATERFALL; };
  if(spX>=0&&spX<MW&&spY>=0&&spY<MH&&!rBlocked(sec.map[sIdx0])){
    reach[sIdx0]=1; rQ[rt++]=sIdx0;
    while(rh<rt){
      var c0=rQ[rh++], cx0=c0%MW, cy0=(c0-cx0)/MW;
      if(cx0+1<MW&&!reach[c0+1]&&!rBlocked(sec.map[c0+1])){ reach[c0+1]=1; rQ[rt++]=c0+1; }
      if(cx0-1>=0&&!reach[c0-1]&&!rBlocked(sec.map[c0-1])){ reach[c0-1]=1; rQ[rt++]=c0-1; }
      if(cy0+1<MH&&!reach[c0+MW]&&!rBlocked(sec.map[c0+MW])){ reach[c0+MW]=1; rQ[rt++]=c0+MW; }
      if(cy0-1>=0&&!reach[c0-MW]&&!rBlocked(sec.map[c0-MW])){ reach[c0-MW]=1; rQ[rt++]=c0-MW; }
    }
  }
  var out=[], tries=0;
  while(out.length<12 && tries++<2400){
    var x=8+Math.floor(rng()*(MW-16)), y=8+Math.floor(rng()*(MH-16));
    var ti=y*MW+x, tv=sec.map[ti];
    if(!reach[ti]) continue;
    if(tv!==T.GRASS && tv!==T.TALL && tv!==T.PATH && tv!==T.SAND && tv!==T.FLOWER && tv!==T.ROCKFLOOR && tv!==T.SNOW) continue;
    if(Math.hypot(x-spX, y-spY)<20) continue;
    if(out.some(function(c){ return Math.hypot(c.x-x, c.y-y)<22; })) continue;
    out.push({idx:out.length, x:x, y:y});
  }
  _CHEST_CACHE[cKey]=out;
  return out;
}
function isChestOpened(wk, idx){
  return !!(S && S.chests && S.chests[wk] && S.chests[wk][idx]);
}
function checkRegionChest(nx, ny){
  var wk=curWorldKey(), list=regionChests(wk);
  for(var i=0;i<list.length;i++){
    var c=list[i];
    if(c.x===nx && c.y===ny && !isChestOpened(wk, c.idx)){
      S.chests=S.chests||{}; S.chests[wk]=S.chests[wk]||{};
      S.chests[wk][c.idx]=1;
      var msg="🎁 开启秘宝宝箱：";
      if(c.idx%3===0){
        var wi=Math.max(0, WORLD_KEYS.indexOf(wk));
        var hk=HELD_KEYS[(wi*4+Math.floor(c.idx/3))%HELD_KEYS.length], hd=HELD_ITEMS[hk];
        S.held=S.held||{}; S.held[hk]=(S.held[hk]||0)+1;
        S.coins=(S.coins||0)+120;
        msg+=hd.ico+hd.name+" · 🪙120";
      }else{
        var coins=150+(c.idx%4)*40;
        S.coins=(S.coins||0)+coins;
        if(c.idx%2===0){ S.balls[2]=(S.balls[2]||0)+2; msg+="🪙"+coins+" · 🟣精英球×2"; }
        else{ S.items=S.items||{}; S.items.exp_m=(S.items.exp_m||0)+1; msg+="🪙"+coins+" · 🍮中经验糖×1"; }
      }
      jingle(); save(); updateHUD(); draw();
      toast(msg);
      return true;
    }
  }
  return false;
}
function claimFogMile(wk, pct){
  S.fogClaimed=S.fogClaimed||{};
  S.fogClaimed[wk]=S.fogClaimed[wk]||{};
  if(S.fogClaimed[wk][pct]) return;
  if(fogExploredPct(wk)<pct){ toast("探索度还没达到 "+pct+"%"); return; }
  var m=null;
  FOG_MILES.forEach(function(it){ if(it.pct===pct) m=it; });
  if(!m) return;
  S.fogClaimed[wk][pct]=1;
  if(m.coins) S.coins=(S.coins||0)+m.coins;
  if(m.balls) Object.keys(m.balls).forEach(function(bi){ S.balls[bi]=(S.balls[bi]||0)+m.balls[bi]; });
  if(m.items){ S.items=S.items||{}; Object.keys(m.items).forEach(function(ik){ S.items[ik]=(S.items[ik]||0)+m.items[ik]; }); }
  jingle(); save(); updateHUD(); drawBigMinimap();
  toast("🎁 探索 "+pct+"% 领奖："+m.desc);
}
function renderMinimapMiles(wk, pct){
  var box=$("mm-miles"); if(!box) return;
  box.textContent="";
  var claimed=(S&&S.fogClaimed&&S.fogClaimed[wk])||{};
  FOG_MILES.forEach(function(m){
    var isDone=!!claimed[m.pct], isReady=(!isDone && pct>=m.pct);
    var card=document.createElement("div");
    card.className="mm-mile"+(isDone?" done":(isReady?" ready":""));
    var info=document.createElement("div");
    info.innerHTML="<b>探索 "+m.pct+"%</b><small>"+m.desc+"</small>";
    card.appendChild(info);
    if(isDone){
      var s=document.createElement("span"); s.textContent="✅"; s.style.fontWeight="800";
      card.appendChild(s);
    }else if(isReady){
      card.appendChild(miniBtn("🎁 领取","gold",function(){ claimFogMile(wk, m.pct); }));
    }else{
      var p=document.createElement("small"); p.textContent=pct+"/"+m.pct+"%";
      card.appendChild(p);
    }
    box.appendChild(card);
  });
}
function drawMinimapMarkers(g,W,H,big){
  var wk=curWorldKey(), sx=W/MW, sy=H/MH, sc=big?1.55:1;
  if(typeof SPAWN_TOWN!=="undefined" && SPAWN_TOWN){
    var hpx=SPAWN_TOWN.x*sx, hpy=SPAWN_TOWN.y*sy;
    g.beginPath(); g.arc(hpx,hpy,6.5*sc,0,Math.PI*2); g.fillStyle="rgba(0,0,0,.48)"; g.fill();
    g.beginPath(); g.arc(hpx,hpy,4.5*sc,0,Math.PI*2); g.fillStyle="#4ade80"; g.fill();
    g.lineWidth=1.2*sc; g.strokeStyle="#064e3b"; g.stroke();
    if(big){
      g.font="bold 12px sans-serif"; g.textAlign="center"; g.textBaseline="bottom";
      g.lineWidth=3; g.strokeStyle="rgba(15,23,42,.88)"; g.strokeText(SPAWN_TOWN.name,hpx,hpy-9);
      g.fillStyle="#bbf7d0"; g.fillText(SPAWN_TOWN.name,hpx,hpy-9);
    }
  }
  for(var i=0;i<TOWNS.length;i++){
    var t=TOWNS[i];
    if(!isFogRevealed(wk, t.x, t.y) && !hasBadge(wk, t.region)) continue;
    var px=t.x*sx, py=t.y*sy;
    g.beginPath(); g.arc(px,py,7*sc,0,Math.PI*2); g.fillStyle="rgba(0,0,0,.5)"; g.fill();
    g.beginPath(); g.arc(px,py,5*sc,0,Math.PI*2); g.fillStyle="#ffd54a"; g.fill();
    g.lineWidth=1.4*sc; g.strokeStyle="#2b1d00"; g.stroke();
    if(big){
      g.font="bold 12px sans-serif"; g.textAlign="center"; g.textBaseline="bottom";
      g.lineWidth=3; g.strokeStyle="rgba(15,23,42,.88)"; g.strokeText(t.name,px,py-9);
      g.fillStyle="#fef08a"; g.fillText(t.name,px,py-9);
    }
  }
  if(LEAGUE_POS && (isFogRevealed(wk, LEAGUE_POS.x, LEAGUE_POS.y) || isWorldChamp(wk))){
    var lx=LEAGUE_POS.x*sx, ly=LEAGUE_POS.y*sy, rL=6.5*sc;
    g.beginPath();
    g.moveTo(lx,ly-rL); g.lineTo(lx+rL,ly); g.lineTo(lx,ly+rL); g.lineTo(lx-rL,ly);
    g.closePath();
    g.fillStyle="#ffe066"; g.fill();
    g.lineWidth=1.8*sc; g.strokeStyle="#7c3aed"; g.stroke();
    if(big){
      g.font="bold 12px sans-serif"; g.textAlign="center"; g.textBaseline="top";
      g.lineWidth=3; g.strokeStyle="rgba(15,23,42,.88)"; g.strokeText("联盟会场",lx,ly+rL+4);
      g.fillStyle="#fde047"; g.fillText("联盟会场",lx,ly+rL+4);
    }
  }
  if(typeof BLACKMARKET_POS!=="undefined" && BLACKMARKET_POS && isFogRevealed(wk, BLACKMARKET_POS.x, BLACKMARKET_POS.y)){
    var bxM=(BLACKMARKET_POS.x+0.5)*sx, byM=(BLACKMARKET_POS.y+0.5)*sy, rB=5.8*sc;
    g.beginPath();
    g.moveTo(bxM,byM-rB); g.lineTo(bxM+rB,byM); g.lineTo(bxM,byM+rB); g.lineTo(bxM-rB,byM);
    g.closePath();
    g.fillStyle="#c084fc"; g.fill();
    g.lineWidth=1.5*sc; g.strokeStyle="#2e1065"; g.stroke();
    if(big){
      g.font="bold 12px sans-serif"; g.textAlign="center"; g.textBaseline="top";
      g.lineWidth=3; g.strokeStyle="rgba(15,23,42,.88)"; g.strokeText("地下黑市",bxM,byM+rB+4);
      g.fillStyle="#e9d5ff"; g.fillText("地下黑市",bxM,byM+rB+4);
    }
  }
  regionChests(wk).forEach(function(ch){
    if(isChestOpened(wk, ch.idx) || !isFogRevealed(wk, ch.x, ch.y)) return;
    var cxM=(ch.x+0.5)*sx, cyM=(ch.y+0.5)*sy;
    g.fillStyle="#facc15"; g.strokeStyle="#78350f"; g.lineWidth=1.2*sc;
    g.fillRect(cxM-3*sc, cyM-2.5*sc, 6*sc, 5*sc);
    g.strokeRect(cxM-3*sc, cyM-2.5*sc, 6*sc, 5*sc);
  });
  if(typeof CUR_GATES!=="undefined" && CUR_GATES && CUR_GATES.length){
    g.font=(big?"bold 13px sans-serif":"bold 10px sans-serif");
    g.textBaseline="middle";
    for(var gi2=0;gi2<CUR_GATES.length;gi2++){
      var gt=CUR_GATES[gi2];
      if(!isFogRevealed(wk, gt.x, gt.y)) continue;
      var gxP=clamp(gt.x*sx,8,W-8), gyP=clamp(gt.y*sy,8,H-8), rg=4.5*sc;
      g.beginPath();
      g.moveTo(gxP,gyP-rg); g.lineTo(gxP+rg,gyP); g.lineTo(gxP,gyP+rg); g.lineTo(gxP-rg,gyP);
      g.closePath();
      g.fillStyle="#38bdf8"; g.fill();
      g.lineWidth=1.2*sc; g.strokeStyle="#0f172a"; g.stroke();
      var toName=(WORLD_DATA[gt.to]?WORLD_DATA[gt.to].name:gt.to);
      var lbl=(gt.side==="W"?"◀"+toName:(gt.side==="E"?toName+"▶":(gt.side==="N"?"▲"+toName:"▼"+toName)));
      var txP=gxP, tyP=gyP, off=big?11:6;
      if(gt.side==="W"){ g.textAlign="left"; txP=gxP+off; }
      else if(gt.side==="E"){ g.textAlign="right"; txP=gxP-off; }
      else if(gt.side==="N"){ g.textAlign="center"; txP=clamp(gxP,36,W-36); tyP=gyP+(big?16:10); }
      else { g.textAlign="center"; txP=clamp(gxP,36,W-36); tyP=gyP-(big?16:10); }
      g.lineWidth=big?3.2:2.6; g.strokeStyle="rgba(15,23,42,.88)"; g.strokeText(lbl,txP,tyP);
      g.fillStyle="#e0f2fe"; g.fillText(lbl,txP,tyP);
    }
  }
  if(NAV_TARGET && NAV_TARGET.wk===curWorldKey()){
    var nxM=NAV_TARGET.x*sx, nyM=NAV_TARGET.y*sy, rN=6.8*sc;
    g.save();
    g.beginPath(); g.setLineDash([5*sc,4*sc]); g.moveTo(S.pos.x*sx, S.pos.y*sy); g.lineTo(nxM, nyM);
    g.lineWidth=1.8*sc; g.strokeStyle="rgba(250,204,21,.92)"; g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.arc(nxM,nyM,rN,0,Math.PI*2); g.fillStyle="rgba(250,204,21,.28)"; g.fill();
    g.lineWidth=1.8*sc; g.strokeStyle="#fde047"; g.stroke();
    g.beginPath(); g.arc(nxM,nyM,3*sc,0,Math.PI*2); g.fillStyle="#fde047"; g.fill();
    g.restore();
  }
  if(typeof drawStoryMinimapMarkers==="function") drawStoryMinimapMarkers(g,W,H,big);
  var mx=S.pos.x*sx, my=S.pos.y*sy;
  g.beginPath(); g.arc(mx,my,8*sc,0,Math.PI*2); g.fillStyle="rgba(255,255,255,.94)"; g.fill();
  g.beginPath(); g.arc(mx,my,5*sc,0,Math.PI*2); g.fillStyle="#e5484d"; g.fill();
  g.lineWidth=1.3*sc; g.strokeStyle="#fff"; g.stroke();
  var rTag=curWorld().name;
  g.font=(big?"bold 14px sans-serif":"bold 11px sans-serif");
  g.textAlign="left"; g.textBaseline="top";
  var rw=g.measureText(rTag).width+(big?18:10);
  g.fillStyle="rgba(15,23,42,.78)"; g.fillRect(6,6,rw,big?24:16);
  g.fillStyle="#fde68a"; g.fillText(rTag,12,big?11:8);
  var cr=big?13:9, ccx=W-cr-6, ccy=cr+6;
  g.beginPath(); g.arc(ccx,ccy,cr,0,Math.PI*2); g.fillStyle="rgba(15,23,42,.72)"; g.fill();
  g.lineWidth=1; g.strokeStyle="rgba(255,255,255,.45)"; g.stroke();
  g.beginPath(); g.moveTo(ccx,ccy-cr*0.62); g.lineTo(ccx+cr*0.30,ccy-cr*0.04); g.lineTo(ccx-cr*0.30,ccy-cr*0.04); g.closePath();
  g.fillStyle="#f5b82e"; g.fill();
  g.font=(big?"bold 10px sans-serif":"bold 8px sans-serif");
  g.textAlign="center"; g.textBaseline="middle"; g.fillStyle="#f8fafc";
  g.fillText("N",ccx,ccy+cr*0.34);
}
function buildMinimapBase(){
  var cv=$("minimap"); if(!cv || !renderTerrainToCanvas(cv)) return;
  var g=cv.getContext("2d");
  _mmBase=g.getImageData(0,0,cv.width,cv.height);
  _mmMapRef=map;
}
function drawMinimap(){
  var cv=$("minimap");
  if(!cv || !map || !map.length || !S || !S.pos) return;
  var g=cv.getContext("2d"), wk=curWorldKey();
  var rebuilt=false;
  if(!_mmBase || _mmMapRef!==map){ buildMinimapBase(); rebuilt=true; }
  if(!_mmBase) return;
  var mKey=wk+":"+S.pos.x+":"+S.pos.y+":"+_fogRevSeq+":"+(typeof storyMapVer==="function"?storyMapVer():0)+":"+(NAV_TARGET?(NAV_TARGET.wk+","+NAV_TARGET.x+","+NAV_TARGET.y):"")+(rebuilt?":r":"");
  if(_mmDrawKey!==mKey || rebuilt){
    g.putImageData(_mmBase,0,0);
    drawMinimapFog(g,cv.width,cv.height,wk);
    drawMinimapMarkers(g,cv.width,cv.height,false);
    _mmDrawKey=mKey;
  }
  if($("panel-minimap") && !$("panel-minimap").classList.contains("hidden")) drawBigMinimap();
}
function drawBigMinimap(){
  var cv=$("minimap-big");
  if(!cv || !map || !map.length || !S || !S.pos) return;
  var wk=curWorldKey();
  if(!_bigMmBase || _bigMmMapRef!==map){
    if(!renderTerrainToCanvas(cv)) return;
    _bigMmBase=cv.getContext("2d").getImageData(0,0,cv.width,cv.height);
    _bigMmMapRef=map;
  }else{
    cv.getContext("2d").putImageData(_bigMmBase,0,0);
  }
  drawMinimapFog(cv.getContext("2d"),cv.width,cv.height,wk);
  drawMinimapMarkers(cv.getContext("2d"),cv.width,cv.height,true);
  var pct=fogExploredPct(wk);
  if($("minimap-big-title")) $("minimap-big-title").textContent="🗺️ "+curWorld().name+"地区地图 · 已探索 "+pct+"%";
  renderMinimapMiles(wk, pct);
  renderMinimapQuick();
  updateNavPill();
}
function openBigMinimap(){
  if(!$("panel-minimap") || !map || !map.length) return;
  stopMoveRepeat();
  $("panel-minimap").classList.remove("hidden");
  drawBigMinimap();
}
function closeBigMinimap(){
  if($("panel-minimap")) $("panel-minimap").classList.add("hidden");
}
function resizeCanvas(){
  var rect=canvas.parentElement.getBoundingClientRect();
  var dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,Math.round(rect.width*dpr));
  canvas.height=Math.max(1,Math.round(rect.height*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);
  var wantW=rect.width/15, wantH=rect.height/10.5;
  var newTile=Math.max(38, Math.min(58, Math.round(Math.min(wantW, wantH))));
  if(newTile!==TILE && typeof clearTerrainChunks==="function") clearTerrainChunks();
  TILE=newTile;
  VIEW_W=rect.width/TILE; VIEW_H=rect.height/TILE;
  draw();
  syncHudOverlayLayout();
  renderSideDocks();
}
function drawArtSprite(img,cx,bottomY,w,h,flipX,rot){
  if(!img||!img._ok) return false;
  ctx.save();
  ctx.translate(cx,bottomY);
  if(rot) ctx.rotate(rot);
  if(flipX) ctx.scale(-1,1);
  ctx.drawImage(img,-w/2,-h,w,h);
  ctx.restore();
  return true;
}
function drawBuildingShadow(cx,bottomY,w,h){
  var shH=Math.max(4,h||6), r=Math.min(shH*0.45,6);
  var x0=cx-w/2, y0=bottomY-shH*0.42;
  ctx.save();
  ctx.fillStyle="rgba(18,22,18,0.14)";
  ctx.beginPath();
  ctx.moveTo(x0+r,y0); ctx.arcTo(x0+w,y0,x0+w,y0+shH,r); ctx.arcTo(x0+w,y0+shH,x0,y0+shH,r);
  ctx.arcTo(x0,y0+shH,x0,y0,r); ctx.arcTo(x0,y0,x0+w,y0,r); ctx.closePath(); ctx.fill();
  var cw=w*0.94, ch=Math.max(3,shH*0.36), cx0=cx-cw/2, cy0=bottomY-ch*0.5, cr=Math.min(ch*0.45,4);
  ctx.fillStyle="rgba(14,18,14,0.22)";
  ctx.beginPath();
  ctx.moveTo(cx0+cr,cy0); ctx.arcTo(cx0+cw,cy0,cx0+cw,cy0+ch,cr); ctx.arcTo(cx0+cw,cy0+ch,cx0,cy0+ch,cr);
  ctx.arcTo(cx0,cy0+ch,cx0,cy0,cr); ctx.arcTo(cx0,cy0,cx0+cw,cy0,cr); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawBuildingBadge(cx,bottomY,text,bg,bd){
  ctx.save();
  ctx.font="700 11px sans-serif";
  var tw=ctx.measureText(text).width, bw=tw+14, bh=20;
  var rx=cx-bw/2, ry=bottomY-bh, r=10;
  ctx.fillStyle="rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.moveTo(rx+r,ry+2); ctx.arcTo(rx+bw,ry+2,rx+bw,ry+bh+2,r); ctx.arcTo(rx+bw,ry+bh+2,rx,ry+bh+2,r); ctx.arcTo(rx,ry+bh+2,rx,ry+2,r); ctx.arcTo(rx,ry+2,rx+bw,ry+2,r); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(rx+r,ry); ctx.arcTo(rx+bw,ry,rx+bw,ry+bh,r); ctx.arcTo(rx+bw,ry+bh,rx,ry+bh,r); ctx.arcTo(rx,ry+bh,rx,ry,r); ctx.arcTo(rx,ry,rx+bw,ry,r); ctx.closePath();
  ctx.fillStyle=bg||"rgba(20,40,34,0.88)"; ctx.fill();
  ctx.lineWidth=1.4; ctx.strokeStyle=bd||"rgba(255,255,255,0.8)"; ctx.stroke();
  ctx.fillStyle="#ffffff"; ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(text, cx, ry+bh/2+0.5);
  ctx.restore();
}
