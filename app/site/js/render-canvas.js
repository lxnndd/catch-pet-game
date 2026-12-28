"use strict";
var CHUNK_T=16, _CHUNK_SEED=null, _CHUNK_TILE=0, _CHUNK_VER=-1;
function _drawChunkGrassFeather(g,wx,wy,gx,gy,col,tufts,hs){
  var fz=7;
  var isG=function(tv){ return tv===T.GRASS||tv===T.TALL||tv===T.FLOWER; };
  var nU=isG(globalTileAt(gx,gy-1)), nD=isG(globalTileAt(gx,gy+1));
  var nL=isG(globalTileAt(gx-1,gy)), nR=isG(globalTileAt(gx+1,gy));
  var gr, ti, hv2=hs(gx,gy);
  if(nU){
    gr=g.createLinearGradient(0,wy,0,wy+fz); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
    g.fillStyle=gr; g.fillRect(wx,wy,TILE,fz);
    if(tufts){ g.fillStyle=col; for(ti=0;ti<3;ti++){ g.beginPath(); g.ellipse(wx+6+ti*12+((hv2>>ti)&3),wy+1,5,2.4,0,0,Math.PI*2); g.fill(); } }
  }
  if(nD){
    gr=g.createLinearGradient(0,wy+TILE,0,wy+TILE-fz); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
    g.fillStyle=gr; g.fillRect(wx,wy+TILE-fz,TILE,fz);
    if(tufts){ g.fillStyle=col; for(ti=0;ti<3;ti++){ g.beginPath(); g.ellipse(wx+8+ti*12+((hv2>>(ti+1))&3),wy+TILE-1,5,2.4,0,0,Math.PI*2); g.fill(); } }
  }
  if(nL){
    gr=g.createLinearGradient(wx,0,wx+fz,0); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
    g.fillStyle=gr; g.fillRect(wx,wy,fz,TILE);
    if(tufts){ g.fillStyle=col; for(ti=0;ti<3;ti++){ g.beginPath(); g.ellipse(wx+1,wy+6+ti*12+((hv2>>ti)&3),2.4,5,0,0,Math.PI*2); g.fill(); } }
  }
  if(nR){
    gr=g.createLinearGradient(wx+TILE,0,wx+TILE-fz,0); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
    g.fillStyle=gr; g.fillRect(wx+TILE-fz,wy,fz,TILE);
    if(tufts){ g.fillStyle=col; for(ti=0;ti<3;ti++){ g.beginPath(); g.ellipse(wx+TILE-1,wy+8+ti*12+((hv2>>(ti+1))&3),2.4,5,0,0,Math.PI*2); g.fill(); } }
  }
}
function getTerrainChunk(cx, cy, seed, hs){
  var ver=(typeof TERRAIN_CHUNK_VER==="number")?TERRAIN_CHUNK_VER:0;
  if(_CHUNK_SEED!==seed || _CHUNK_TILE!==TILE || _CHUNK_VER!==ver){
    if(typeof clearTerrainChunks==="function") clearTerrainChunks();
    _CHUNK_SEED=seed; _CHUNK_TILE=TILE;
    _CHUNK_VER=(typeof TERRAIN_CHUNK_VER==="number")?TERRAIN_CHUNK_VER:0;
  }
  var key=cx+","+cy;
  var hit=TERRAIN_CHUNKS[key];
  if(hit) return hit;
  var cv=document.createElement("canvas");
  cv.width=CHUNK_T*TILE; cv.height=CHUNK_T*TILE;
  var g=cv.getContext("2d");
  var patCache={};
  var fillTex=function(tk,wx,wy,fb,tint){
    if(!(tk in patCache)){
      patCache[tk]=(ART[tk]&&ART[tk]._ok)?g.createPattern(ART[tk],"repeat"):null;
    }
    g.fillStyle=patCache[tk]||fb;
    g.fillRect(wx,wy,TILE+0.6,TILE+0.6);
    if(tint){ g.fillStyle=tint; g.fillRect(wx,wy,TILE+0.6,TILE+0.6); }
  };
  var gx0=cx*CHUNK_T, gy0=cy*CHUNK_T;
  g.save();
  g.translate(-gx0*TILE, -gy0*TILE);
  for(var dy=0;dy<CHUNK_T;dy++){
    var gy=gy0+dy; if(gy<0||gy>=GLOBAL_H) continue;
    for(var dx=0;dx<CHUNK_T;dx++){
      var gx=gx0+dx; if(gx<0||gx>=GLOBAL_W) continue;
      var gs=globalSectorAt(gx,gy); if(!gs) continue;
      var sec=gs.sec, smap=sec.map, sreg=sec.reg, stowns=sec.towns;
      var th=WORLD_THEME[gs.wk]||WORLD_THEME.kanto;
      var gTex=th.grassTex||"tex_grass_temperate", gTint=th.grassTint||"";
      var lx=gs.lx, ly=gs.ly, idx=gs.idx, v=smap[idx], hv=hs(gx,gy);
      var px=gx*TILE, py=gy*TILE;
      var baseSand=(v===T.TREE)&&((globalTileAt(gx,gy-1)===T.SAND)||(globalTileAt(gx,gy+1)===T.SAND)||(globalTileAt(gx-1,gy)===T.SAND)||(globalTileAt(gx+1,gy)===T.SAND));
      var baseSnow=(v===T.TREE||v===T.ROCK)&&(sreg[idx]==="snow"&&th.snowOk);
      if(baseSand) fillTex("tex_sand",px,py,th.sand1,"");
      else if(baseSnow) fillTex("tex_snow",px,py,"#e2eef9","");
      else fillTex(gTex,px,py,th.grass1,gTint);
      if(v===T.GRASS && (hv&7)===0){
        g.fillStyle=th.tall1;
        g.fillRect(px+(hv%18)+6,py+((hv>>2)%14)+8,2,4);
        g.fillRect(px+(hv%18)+9,py+((hv>>2)%14)+7,2,5);
      }else if(v===T.PATH){
        fillTex("tex_dirt_path",px,py,th.road1,"");
        _drawChunkGrassFeather(g,px,py,gx,gy,th.grass1,true,hs);
      }else if(v===T.SAND){
        fillTex("tex_sand",px,py,th.sand1,"");
        if((hv&15)===3){ g.fillStyle="rgba(255,248,224,0.85)"; g.fillRect(px+14,py+13,4,3); }
        _drawChunkGrassFeather(g,px,py,gx,gy,th.grass1,false,hs);
      }else if(v===T.WATER){
        g.fillStyle=th.water1; g.fillRect(px,py,TILE+0.6,TILE+0.6);
      }else if(v===T.DEEP){
        g.fillStyle=th.deep1; g.fillRect(px,py,TILE+0.6,TILE+0.6);
      }else if(v===T.WATERFALL){
        g.fillStyle="#2f95dc"; g.fillRect(px,py,TILE+0.6,TILE+0.6);
      }else if(v===T.BRIDGE){
        g.fillStyle=th.water1; g.fillRect(px,py,TILE+0.6,TILE+0.6);
        var bL=globalTileAt(gx-1,gy), bR=globalTileAt(gx+1,gy), bU=globalTileAt(gx,gy-1), bD=globalTileAt(gx,gy+1);
        var horiz=(bL===T.BRIDGE||bL===T.PATH||bL===T.STREET)||(bR===T.BRIDGE||bR===T.PATH||bR===T.STREET);
        var vert=(bU===T.BRIDGE||bU===T.PATH||bU===T.STREET)||(bD===T.BRIDGE||bD===T.PATH||bD===T.STREET);
        if(horiz && !vert){
          g.fillStyle="rgba(0,0,0,0.22)"; g.fillRect(px,py+TILE-4,TILE,4);
          g.fillStyle="#734521"; g.fillRect(px,py+3,TILE,TILE-7);
          g.fillStyle="#b87b46"; g.fillRect(px,py+5,TILE,TILE-11);
          g.fillStyle="#8a552a"; for(var bpx=4;bpx<TILE;bpx+=7) g.fillRect(px+bpx,py+5,1.5,TILE-11);
          g.fillStyle="#d69c64"; g.fillRect(px,py+4,TILE,2); g.fillRect(px,py+TILE-7,TILE,2);
        }else{
          g.fillStyle="#734521"; g.fillRect(px+3,py,TILE-6,TILE);
          g.fillStyle="#b87b46"; g.fillRect(px+5,py,TILE-10,TILE);
          g.fillStyle="#8a552a"; for(var bpy=4;bpy<TILE;bpy+=7) g.fillRect(px+5,py+bpy,TILE-10,1.5);
          g.fillStyle="#d69c64"; g.fillRect(px+4,py,2,TILE); g.fillRect(px+TILE-6,py,2,TILE);
        }
      }else if(v===T.LAVA){
        fillTex("tex_lava",px,py,"#bd3b20","");
      }else if(v===T.STREET || v===T.HOSP || v===T.GYM || v===T.LEAGUE || ((v===T.HOUSE || v===T.SIGN) && (globalTileAt(gx-1,gy)===T.STREET || globalTileAt(gx+1,gy)===T.STREET || globalTileAt(gx,gy-1)===T.STREET || globalTileAt(gx,gy+1)===T.STREET))){
        fillTex("tex_town_stone",px,py,"#c9c2b4","");
        _drawChunkGrassFeather(g,px,py,gx,gy,th.grass1,false,hs);
      }else if(v===T.HOUSE || v===T.BLACKMARKET){
        if(sreg[idx]==="snow"&&th.snowOk) fillTex("tex_snow",px,py,"#e2eef9","");
        else if(sreg[idx]==="ocean"||(sreg[idx]==="desert"&&th.desertOk)) fillTex("tex_sand",px,py,th.sand1,"");
        else fillTex(gTex,px,py,th.grass1,gTint);
      }else if(v===T.TOWN){
        var tc="#d9d3c5";
        for(var ti2=0;ti2<stowns.length;ti2++){
          var tt=stowns[ti2];
          if(Math.abs(lx-tt.x)<=11 && Math.abs(ly-tt.y)<=9){ tc=GYM_COLOR[tt.gymType]||tc; break; }
        }
        fillTex("tex_town_stone",px,py,"#c9c2b4","");
        g.save(); g.globalAlpha=0.20; g.fillStyle=tc; g.fillRect(px,py,TILE+0.6,TILE+0.6); g.restore();
      }else if(v===T.ROCKFLOOR){
        fillTex("tex_cave_rock",px,py,"#b9b0a2","");
        _drawChunkGrassFeather(g,px,py,gx,gy,th.grass1,false,hs);
      }else if(v===T.SNOW){
        fillTex("tex_snow",px,py,"#eef5fc","");
        _drawChunkGrassFeather(g,px,py,gx,gy,th.grass1,false,hs);
      }
    }
  }
  g.restore();
  TERRAIN_CHUNKS[key]=cv;
  TERRAIN_CHUNK_KEYS.push(key);
  if(TERRAIN_CHUNK_KEYS.length>24){
    var old=TERRAIN_CHUNK_KEYS.shift();
    delete TERRAIN_CHUNKS[old];
  }
  return cv;
}
function draw(){
  if(!map.length||!S) return;
  var w=canvas.width/(window.devicePixelRatio||1), h=canvas.height/(window.devicePixelRatio||1);
  ctx.clearRect(0,0,w,h);
  var wkNow=curWorldKey();
  var curSlot=WORLD_SLOT[wkNow]||{ox:0,oy:0};
  var gPosX=curSlot.ox+S.pos.x, gPosY=curSlot.oy+S.pos.y;
  var nowMs=heroNow();
  var hpv=heroVisualPos(nowMs);
  var aligned=(Math.abs(hpv.x-gPosX)<=1.5 && Math.abs(hpv.y-gPosY)<=1.5);
  var visGx=aligned?hpv.x:gPosX, visGy=aligned?hpv.y:gPosY;
  var camX=clamp(visGx-VIEW_W/2+0.5,0,Math.max(0,GLOBAL_W-VIEW_W));
  var camY=clamp(visGy-VIEW_H/2+0.5,0,Math.max(0,GLOBAL_H-VIEW_H));
  var t0=Math.floor(camX), t1=Math.ceil(camX+VIEW_W), r0=Math.floor(camY), r1=Math.ceil(camY+VIEW_H);
  var time=Date.now()/600;
  var hs=function(x,y){ return ((x*73856093)^(y*19349663))&255; };
  var isSeaT=function(tv){ return tv===T.WATER||tv===T.DEEP; };
  var heroDrawRow=Math.round(visGy);

  /* Pass 1A：离屏分块地表纹理与羽化边（每帧仅 blit 4~9 块） */
  var curSeed=(S&&S.mapSeed)?S.mapSeed:202609;
  var cc0=Math.max(0,Math.floor(t0/CHUNK_T)), cc1=Math.min(Math.floor((GLOBAL_W-1)/CHUNK_T),Math.floor(t1/CHUNK_T));
  var cr0=Math.max(0,Math.floor(r0/CHUNK_T)), cr1=Math.min(Math.floor((GLOBAL_H-1)/CHUNK_T),Math.floor(r1/CHUNK_T));
  var chPx=CHUNK_T*TILE;
  for(var cyC=cr0;cyC<=cr1;cyC++){
    var dyC=Math.round((cyC*CHUNK_T-camY)*TILE);
    for(var cxC=cc0;cxC<=cc1;cxC++){
      var dxC=Math.round((cxC*CHUNK_T-camX)*TILE);
      ctx.drawImage(getTerrainChunk(cxC,cyC,curSeed,hs), dxC, dyC, chPx, chPx);
    }
  }
  /* Pass 1B：仅绘制动态地表元素（高草丛、水面波纹、瀑布、花朵、熔岩脉冲） */
  for(var gy=r0;gy<=r1;gy++){ for(var gx=t0;gx<=t1;gx++){
    var gs=globalSectorAt(gx,gy);
    if(!gs) continue;
    var v=gs.sec.map[gs.idx];
    if(v!==T.TALL && v!==T.WATER && v!==T.DEEP && v!==T.WATERFALL && v!==T.FLOWER && v!==T.LAVA) continue;
    var th=WORLD_THEME[gs.wk]||WORLD_THEME.kanto;
    var hv=hs(gx,gy);
    var px=(gx-camX)*TILE, py=(gy-camY)*TILE;
    if(v===T.TALL){
      var tsw=Math.sin(time+gx*0.7+gy*0.4)*1.0;
      var tgKey=["tall_grass_a","tall_grass_b","tall_grass_c"][hv%3];
      var tgImg=(ART[tgKey]&&ART[tgKey]._ok)?ART[tgKey]:ART.tall_grass;
      if(tgImg && tgImg._ok){
        var tgSc=0.96+((hv>>2)&7)*0.025;
        var tgW=TILE*1.24*tgSc, tgH=TILE*1.18*tgSc;
        var tgOx=((hv&3)-1.5)*2.0, tgOy=(((hv>>4)&3)-1.5)*1.4;
        ctx.drawImage(tgImg, px+TILE/2+tgOx+tsw-tgW/2, py+TILE*1.04+tgOy-tgH, tgW, tgH);
      }else{
        ctx.fillStyle=th.tall2; ctx.fillRect(px+2,py+TILE-6,TILE-4,5);
        for(var g2=0;g2<4;g2++){
          var gx2=px+3+g2*Math.round((TILE-6)/4);
          ctx.fillStyle=th.tall2; ctx.beginPath(); ctx.ellipse(gx2+4+tsw,py+TILE*0.56,5,TILE*0.36,0,0,Math.PI*2); ctx.fill();
          ctx.fillStyle=th.tall1; ctx.beginPath(); ctx.ellipse(gx2+4+tsw,py+TILE*0.48,4,TILE*0.30,0,0,Math.PI*2); ctx.fill();
        }
      }
    }else if(v===T.WATER){
      ctx.fillStyle=th.water2; var wx=Math.sin(time+gx*0.9+gy)*3.5;
      ctx.fillRect(px+6+wx,py+9,11,2); ctx.fillRect(px+11-wx,py+TILE-11,9,2);
      ctx.fillStyle="rgba(255,255,255,0.68)";
      var foam=Math.sin(time*1.4+gx+gy)*1.2;
      var tU=globalTileAt(gx,gy-1), tD=globalTileAt(gx,gy+1), tL=globalTileAt(gx-1,gy), tR=globalTileAt(gx+1,gy);
      if(!isSeaT(tU) && tU!==T.BRIDGE) ctx.fillRect(px,py,TILE,Math.max(2,3+foam));
      if(!isSeaT(tD) && tD!==T.BRIDGE) ctx.fillRect(px,py+TILE-3,TILE,3);
      if(!isSeaT(tL) && tL!==T.BRIDGE) ctx.fillRect(px,py,3,TILE);
      if(!isSeaT(tR) && tR!==T.BRIDGE) ctx.fillRect(px+TILE-3,py,3,TILE);
    }else if(v===T.DEEP){
      ctx.fillStyle=th.deep2; var dg=Math.sin(time*0.7+gx*0.6+gy*0.9)*4;
      ctx.fillRect(px+6+dg,py+10,12,2); ctx.fillRect(px+11-dg,py+TILE-10,10,2);
    }else if(v===T.WATERFALL){
      var wf=(time*26)%TILE;
      ctx.fillStyle="#82dcfb";
      for(var wfi=0;wfi<3;wfi++){
        var wx3=px+4+wfi*Math.round((TILE-8)/3);
        ctx.fillRect(wx3,py+((wf+wfi*7)%TILE)-TILE*0.4,3,TILE*0.55);
        ctx.fillRect(wx3+1,py+((wf+wfi*7+TILE*0.5)%TILE)-TILE*0.2,2,TILE*0.45);
      }
      ctx.fillStyle="rgba(255,255,255,0.82)";
      ctx.fillRect(px+6+Math.sin(time+gx)*2,py+((wf+4)%Math.max(8,TILE-8)),2,8);
      ctx.fillRect(px+TILE-10-Math.sin(time+gx)*2,py+((wf+15)%Math.max(8,TILE-8)),2,7);
      if(globalTileAt(gx,gy-1)!==T.WATERFALL){ ctx.fillStyle="rgba(235,250,255,0.85)"; ctx.fillRect(px,py,TILE,4); }
      if(globalTileAt(gx,gy+1)!==T.WATERFALL){
        var spWave=Math.sin(time*2.2+gx)*2;
        ctx.fillStyle="rgba(255,255,255,0.88)"; ctx.fillRect(px,py+TILE-6+spWave*0.4,TILE,6);
        ctx.fillStyle="#c9f2ff"; ctx.fillRect(px+3,py+TILE-9+spWave*0.5,TILE-6,3);
      }
    }else if(v===T.FLOWER){
      var flCols=["#ff7aa8","#ffd95a","#fff5fa","#ff9f59","#8cd9ff"];
      var sway=Math.sin(time*1.8+gx+gy)*1.2;
      for(var fl=0;fl<4;fl++){
        var fx2=px+5+((fl&1)*Math.round(TILE*0.44))+((hv>>fl)&3);
        var fy2=py+6+(Math.floor(fl/2)*Math.round(TILE*0.42))+((hv>>(fl+2))&3);
        ctx.fillStyle="#3b8e47"; ctx.fillRect(fx2+2,fy2+3,2,5);
        ctx.fillStyle=flCols[(fl+hv)%flCols.length]; ctx.fillRect(fx2+sway,fy2,6,5);
        ctx.fillStyle="#fff294"; ctx.fillRect(fx2+2+sway,fy2+1,2,2);
      }
    }else if(v===T.LAVA){
      var la=0.08+Math.sin(time*2.2+gx*0.6+gy*0.6)*0.06;
      ctx.fillStyle="rgba(255,190,70,"+la.toFixed(3)+")"; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
    }
  }}

  /* Pass 2：按行 Y 排序的 2.5D 立体建筑、山岩、树木、沙尘粒、NPC 与奔跑主角 */
  var _badges=[];
  var rowMin=Math.max(0,r0), rowMax=Math.min(GLOBAL_H-1,r1+3);
  var colMin=Math.max(0,t0-3), colMax=Math.min(GLOBAL_W-1,t1+3);
  for(var gy=rowMin;gy<=rowMax;gy++){
    for(var gx=colMin;gx<=colMax;gx++){
      var gs=globalSectorAt(gx,gy);
      if(!gs) continue;
      var sec=gs.sec, smap=sec.map, sreg=sec.reg, stowns=sec.towns;
      var th=WORLD_THEME[gs.wk]||WORLD_THEME.kanto;
      var x=gs.lx, y=gs.ly, idx=gs.idx, v=smap[idx], hv=hs(gx,gy);
      var px=(gx-camX)*TILE, py=(gy-camY)*TILE;

      if(v===T.ROCK){
        if(!drawArtSprite(ART.rock_cliff, px+TILE/2, py+TILE*1.04, TILE*1.28, TILE*1.28)){
          var rL=(globalTileAt(gx-1,gy)===T.ROCK), rR=(globalTileAt(gx+1,gy)===T.ROCK);
          var rU=(globalTileAt(gx,gy-1)===T.ROCK), rD=(globalTileAt(gx,gy+1)===T.ROCK);
          ctx.fillStyle=rD?"#8f6b43":"#785734"; ctx.fillRect(px,py,TILE,TILE);
          ctx.fillStyle="#76a856"; ctx.fillRect(rL?px:px+2,rU?py:py+3,TILE-(rL?0:2)-(rR?0:2),rD?TILE:Math.round(TILE*0.58));
          if(!rD){ ctx.fillStyle="#593e22"; ctx.fillRect(rL?px:px+2,py+TILE-4,TILE-(rL?0:2)-(rR?0:2),4); }
        }
      }
      else if(v===T.TREE){
        var isSand=(globalTileAt(gx,gy-1)===T.SAND)||(globalTileAt(gx,gy+1)===T.SAND);
        var isSnow=(sreg[idx]==="snow"&&th.snowOk);
        var tk=(th.treeStyle==="palm"||(isSand&&(hv&1)))?"tree_palm":((th.treeStyle==="pine"||isSnow)?"tree_pine":"tree_oak");
        ctx.fillStyle="rgba(16,28,12,0.18)";
        ctx.beginPath(); ctx.ellipse(px+TILE/2,py+TILE*0.92,TILE*0.36,TILE*0.14,0,0,Math.PI*2); ctx.fill();
        if(!drawArtSprite(ART[tk], px+TILE/2, py+TILE*1.04, TILE*1.38, TILE*1.48)){
          ctx.fillStyle="#7e4f2b"; ctx.fillRect(px+TILE/2-3,py+TILE-12,6,8);
          ctx.fillStyle=th.tree1; ctx.beginPath(); ctx.arc(px+TILE/2,py+13,11,0,Math.PI*2); ctx.fill();
        }
      }
      else if(v===T.HOSP){
        var hL=(globalTileAt(gx-1,gy)===T.HOSP), hD=(globalTileAt(gx,gy+1)===T.HOSP);
        if(!hL && !hD){
          var isBigHosp=(globalTileAt(gx+1,gy)===T.HOSP && globalTileAt(gx,gy-1)===T.HOSP);
          var hpImg=ART.hosp_center;
          var hpCx=isBigHosp?(px+TILE):(px+TILE/2);
          var hpW=isBigHosp?(TILE*2.14):(TILE*1.08);
          var hpH=(hpImg&&hpImg._ok&&hpImg.naturalWidth)?Math.min(isBigHosp?TILE*2.18:TILE*1.20, hpW*(hpImg.naturalHeight/hpImg.naturalWidth)):(isBigHosp?TILE*1.68:TILE*0.92);
          drawBuildingShadow(hpCx,py+TILE*1.00,hpW*0.94,isBigHosp?TILE*0.16:TILE*0.12);
          if(!drawArtSprite(hpImg, hpCx, py+TILE*1.01, hpW, hpH)){
            if(isBigHosp){
              ctx.fillStyle="#d83f3f"; ctx.fillRect(px+2,py-TILE+4,TILE*2-4,TILE*0.86);
              ctx.fillStyle="#faf7f0"; ctx.fillRect(px+4,py-TILE*0.14,TILE*2-8,TILE*1.08);
              ctx.fillStyle="#58b4e8"; ctx.fillRect(px+TILE-10,py+TILE*0.30,20,TILE*0.64);
            }else{
              ctx.fillStyle="#d83f3f"; ctx.fillRect(px+2,py+2,TILE-4,Math.round(TILE*0.42));
              ctx.fillStyle="#faf7f0"; ctx.fillRect(px+3,py+Math.round(TILE*0.44),TILE-6,Math.round(TILE*0.50));
              ctx.fillStyle="#58b4e8"; ctx.fillRect(px+TILE/2-5,py+Math.round(TILE*0.58),10,Math.round(TILE*0.36));
            }
          }
          _badges.push({cx:hpCx, y:py+TILE*0.96-hpH, txt:"🏥 医院", bg:"rgba(217,56,56,0.92)", bd:"rgba(255,255,255,0.88)", gx:gx, gy:gy});
        }
      }
      else if(v===T.BLACKMARKET){
        if(sec.blackMarket && x===sec.blackMarket.x && y===sec.blackMarket.y+1){
          var bmImg=ART.black_market;
          var bmW=TILE*2.04;
          var bmH=(bmImg&&bmImg._ok&&bmImg.naturalWidth)?(bmW*(bmImg.naturalHeight/bmImg.naturalWidth)):(TILE*2.38);
          drawBuildingShadow(px+TILE,py+TILE*1.00,bmW*0.92,TILE*0.18);
          if(!drawArtSprite(bmImg, px+TILE, py+TILE*1.02, bmW, bmH)){
            ctx.fillStyle="#4c1d95"; ctx.fillRect(px+2,py-TILE+2,TILE*2-4,TILE*2-4);
            ctx.fillStyle="#facc15"; ctx.fillRect(px+TILE-6,py+TILE-14,12,12);
          }
          _badges.push({cx:px+TILE, y:py+TILE*0.96-bmH, txt:"🕶️ 地下黑市", bg:"rgba(88,28,135,0.92)", bd:"#facc15", gx:gx, gy:gy});
        }
      }
      else if(v===T.HOUSE){
        var hasL=(globalTileAt(gx-1,gy)===T.HOUSE), hasR=(globalTileAt(gx+1,gy)===T.HOUSE);
        var hx0=x; while(hx0>0 && smap[y*MW+hx0-1]===T.HOUSE) hx0--;
        if(!hasL){
          var hImg=hasR?(((hx0+y)&1)?ART.house_blue:ART.house_red):(ART.house_small&&ART.house_small._ok?ART.house_small:ART.house_red);
          var hCx=hasR?(px+TILE):(px+TILE/2);
          var hW=hasR?(TILE*2.02):(TILE*1.08);
          var hH=(hImg&&hImg._ok&&hImg.naturalWidth)?Math.min(hasR?TILE*1.42:TILE*1.32, hW*(hImg.naturalHeight/hImg.naturalWidth)):(hasR?TILE*1.22:TILE*1.14);
          drawBuildingShadow(hCx,py+TILE*1.00,hW*0.94,hasR?TILE*0.16:TILE*0.13);
          if(!drawArtSprite(hImg, hCx, py+TILE*1.01, hW, hH)){
            ctx.fillStyle=th.roofs[(hx0*7+y*13)%th.roofs.length]; ctx.fillRect(px+2,py+4,TILE-4,TILE*0.44);
            ctx.fillStyle=th.wall; ctx.fillRect(px+3,py+TILE*0.48,TILE-6,TILE*0.45);
          }
        }
      }
      else if(v===T.FENCE){
        ctx.fillStyle="rgba(0,0,0,0.16)"; ctx.fillRect(px+2,py+TILE-7,TILE-4,3);
        ctx.fillStyle="#a87643";
        if(globalTileAt(gx-1,gy)===T.FENCE) ctx.fillRect(px,py+Math.round(TILE*0.45),TILE/2,4);
        if(globalTileAt(gx+1,gy)===T.FENCE) ctx.fillRect(px+TILE/2,py+Math.round(TILE*0.45),TILE/2,4);
        if(globalTileAt(gx,gy-1)===T.FENCE) ctx.fillRect(px+TILE/2-2,py,4,TILE/2);
        if(globalTileAt(gx,gy+1)===T.FENCE) ctx.fillRect(px+TILE/2-2,py+TILE/2,4,TILE/2);
        ctx.fillStyle="#cfa066"; ctx.fillRect(px+4,py+Math.round(TILE*0.34),TILE-8,4);
        ctx.fillStyle="#e7c188"; ctx.fillRect(px+6,py+Math.round(TILE*0.24),5,Math.round(TILE*0.56));
        ctx.fillRect(px+TILE-11,py+Math.round(TILE*0.24),5,Math.round(TILE*0.56));
      }
      else if(v===T.SIGN){
        ctx.fillStyle="rgba(0,0,0,0.18)"; ctx.fillRect(px+TILE/2-5,py+TILE-6,10,3);
        ctx.fillStyle="#734724"; ctx.fillRect(px+TILE/2-2,py+Math.round(TILE*0.55),4,Math.round(TILE*0.32));
        ctx.fillStyle="#cf9655"; ctx.fillRect(px+7,py+Math.round(TILE*0.26),TILE-14,Math.round(TILE*0.32));
        ctx.fillStyle="#f6e3b4"; ctx.fillRect(px+10,py+Math.round(TILE*0.35),TILE-20,2); ctx.fillRect(px+10,py+Math.round(TILE*0.45),TILE-22,2);
        var _sDist=Math.hypot(x-S.pos.x, y-S.pos.y);
        if(gs.wk===wkNow && S && S.pos && _sDist>=0.8 && _sDist<=3.5){
          _badges.push({cx:px+TILE/2, y:py+TILE*0.14, txt:"🪵 路牌", bg:"rgba(120,72,32,0.92)", bd:"#fde68a", gx:gx, gy:gy});
        }
      }
      else if(v===T.GYM){
        var _gc=false, _gCol="#c94f3d", _gGym=null;
        for(var _gi=0;_gi<stowns.length;_gi++){
          var _gt2=stowns[_gi];
          if(_gt2.gym.x===x && (_gt2.gym.y+1)===y){ _gc=true; _gGym=_gt2; _gCol=GYM_COLOR[_gt2.gymType]||_gCol; break; }
        }
        if(_gc){
          drawBuildingShadow(px+TILE/2,py+TILE*1.00,TILE*2.82,TILE*0.22);
          if(!drawArtSprite(ART.gym_hall, px+TILE/2, py+TILE*1.02, TILE*3.04, TILE*3.04)){
            ctx.fillStyle=_gCol; ctx.fillRect(px-TILE+2,py-TILE*2+4,TILE*3-4,TILE*1.4);
            ctx.fillStyle="#f7f4ec"; ctx.fillRect(px-TILE+4,py-TILE*0.6,TILE*3-8,TILE*1.55);
          }
          var _gBeat=_gGym?hasBadge(gs.wk,_gGym.region):false;
          var _gTxt=(_gBeat?"🏅 ":"⚔️ ")+(_gGym?(_gGym.gymName||_gGym.name):"道馆");
          _badges.push({cx:px+TILE/2, y:py-TILE*2.00, txt:_gTxt, bg:_gBeat?"rgba(22,128,74,0.92)":"rgba(30,41,59,0.90)", bd:_gCol, gx:gx, gy:gy});
        }
      }
      else if(v===T.LEAGUE && sec.league && sec.league.x===x && (sec.league.y+1)===y){
        var lgImg=ART.league_hall;
        var lgW=TILE*5.04;
        var lgH=(lgImg&&lgImg._ok&&lgImg.naturalWidth)?Math.min(TILE*3.9, lgW*(lgImg.naturalHeight/lgImg.naturalWidth)):(TILE*3.12);
        drawBuildingShadow(px+TILE/2,py+TILE*1.00,lgW*0.92,TILE*0.24);
        if(!drawArtSprite(lgImg, px+TILE/2, py+TILE*1.02, lgW, lgH)){
          ctx.fillStyle="#d4a017"; ctx.fillRect(px-TILE*2+2,py-TILE*2+4,TILE*5-4,TILE*1.4);
          ctx.fillStyle="#fffbe8"; ctx.fillRect(px-TILE*2+4,py-TILE*0.6,TILE*5-8,TILE*1.5);
        }
        var _lName=(WORLD_DATA[gs.wk]&&WORLD_DATA[gs.wk].leagueName)||"联盟会场";
        _badges.push({cx:px+TILE/2, y:py+TILE*0.96-lgH, txt:(isWorldChamp(gs.wk)?"👑 ":"🏆 ")+_lName, bg:"rgba(91,33,182,0.92)", bd:"#fde047", gx:gx, gy:gy});
      }
    }

    /* 闪光道具点 */
    sparkles.forEach(function(p){
      if(curSlot.oy+p.y!==gy) return;
      var px=(curSlot.ox+p.x-camX)*TILE+TILE/2, py=(curSlot.oy+p.y-camY)*TILE+TILE/2;
      var s=1+Math.sin(time*3)*0.25;
      ctx.save(); ctx.translate(px,py); ctx.scale(s,s);
      ctx.fillStyle="#ffe27a";
      ctx.beginPath();
      for(var i=0;i<4;i++){
        var a=i*Math.PI/2;
        ctx.lineTo(Math.cos(a)*9,Math.sin(a)*9);
        ctx.lineTo(Math.cos(a+Math.PI/4)*3,Math.sin(a+Math.PI/4)*3);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    });

    /* 秘宝宝箱（含跨区边界可见邻区） */
    var chestWorlds=[wkNow];
    for(var cgx=t0;cgx<=t1;cgx+=16){
      var cgs=globalSectorAt(cgx,gy);
      if(cgs && chestWorlds.indexOf(cgs.wk)<0) chestWorlds.push(cgs.wk);
    }
    chestWorlds.forEach(function(cwk){
      var cSlot=WORLD_SLOT[cwk]||{ox:0,oy:0};
      regionChests(cwk).forEach(function(ch){
        if(cSlot.oy+ch.y!==gy || isChestOpened(cwk, ch.idx)) return;
        var cpx=(cSlot.ox+ch.x-camX)*TILE+TILE/2, cpy=(cSlot.oy+ch.y-camY)*TILE+TILE/2;
        if(cpx<-TILE||cpx>w+TILE) return;
        var cw=TILE*0.56, chH=TILE*0.44, rx=cpx-cw/2, ry=cpy-chH/2+2;
        ctx.save();
        ctx.fillStyle="rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(cpx,cpy+chH*0.56,cw*0.52,TILE*0.1,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#b45309"; ctx.fillRect(rx,ry,cw,chH);
        ctx.fillStyle="#f59e0b"; ctx.fillRect(rx,ry,cw,chH*0.42);
        ctx.strokeStyle="#fef08a"; ctx.lineWidth=1.8; ctx.strokeRect(rx,ry,cw,chH);
        ctx.fillStyle="#fef08a"; ctx.fillRect(cpx-3,ry+chH*0.32,6,6);
        ctx.restore();
      });
    });

    /* 脚步尘埃/水花粒子 */
    for(var pi=HERO.puffs.length-1;pi>=0;pi--){
      var pf=HERO.puffs[pi], age=nowMs-pf.t0;
      if(age>=pf.dur){ HERO.puffs.splice(pi,1); continue; }
      if(Math.floor(pf.gy)!==gy) continue;
      var pp=age/pf.dur;
      var pfx=(pf.gx+pf.vx*pp-camX)*TILE, pfy=(pf.gy+pf.vy*pp-camY)*TILE;
      ctx.save(); ctx.globalAlpha=(1-pp)*0.85;
      ctx.fillStyle=pf.col;
      ctx.beginPath(); ctx.arc(pfx,pfy,(2.8+pp*3.5)*(TILE/44),0,Math.PI*2); ctx.fill();
      ctx.restore();
    }

    /* 训练师 NPC */
    TRAINERS.forEach(function(tr){
      if(curSlot.oy+tr.pos.y!==gy) return;
      var tx=(curSlot.ox+tr.pos.x-camX)*TILE+TILE/2, ty=(curSlot.oy+tr.pos.y-camY)*TILE+TILE/2;
      if(tx<-TILE||ty<-TILE||tx>TILE*(VIEW_W+1)||ty>TILE*(VIEW_H+1)) return;
      ctx.fillStyle="rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(tx,ty+TILE*0.3,TILE*0.24,TILE*0.09,0,0,Math.PI*2); ctx.fill();
      ctx.font=Math.round(TILE*0.58)+"px sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(tr.emoji,tx,ty-2);
      if(S.beaten&&S.beaten[tr.id]){
        ctx.font="13px sans-serif";
        ctx.fillText("✅",tx+13,ty-15);
      }
    });

    /* 主角与跟宠（步态按连续奔跑时间驱动，高速移动零平移） */
    if(gy===heroDrawRow){
      var ppx=(visGx-camX)*TILE+TILE/2, ppy=(visGy-camY)*TILE+TILE*0.92;
      var isMoving=(HERO.t0>0 && nowMs<HERO.runUntil);
      var inStep=(hpv.p<1), spr=isSprinting();
      var runT=Math.max(0, nowMs-(HERO.runStart||HERO.t0));
      var strideMs=spr?80:125;
      var phase=Math.floor(runT/strideMs)%4;
      var hop=(isMoving||inStep)?(Math.abs(Math.sin(runT*Math.PI/strideMs))*TILE*(spr?0.065:0.038)):0;
      var idleY=(!isMoving && !inStep)?(Math.sin(nowMs/520)*0.7):0;
      var lsp=leadSp(), lPet=selfPet(), lSh=!!(lPet&&lPet.shiny);
      if(lsp){
        var targetOffX=(HERO.dir==="right"?-0.58:HERO.dir==="left"?0.58:0.46);
        var targetOffY=(HERO.dir==="up"?0.28:HERO.dir==="down"?-0.30:-0.02);
        var wantPx=visGx+targetOffX, wantPy=visGy+targetOffY;
        if(!HERO.petX&&!HERO.petY){ HERO.petX=wantPx; HERO.petY=wantPy; }
        HERO.petX+=(wantPx-HERO.petX)*0.18;
        HERO.petY+=(wantPy-HERO.petY)*0.18;
        var fpx=(HERO.petX-camX)*TILE+TILE/2, fpy=(HERO.petY-camY)*TILE+TILE*0.92;
        var fImg=petSpriteImg(lsp);
        var pBounce=(isMoving||inStep)?(Math.abs(Math.sin(runT*Math.PI/strideMs+0.9))*TILE*0.07):(Math.sin(nowMs/480+1.1)*0.9);
        ctx.fillStyle="rgba(0,0,0,0.18)";
        ctx.beginPath(); ctx.ellipse(fpx,fpy+1,TILE*0.23,TILE*0.08,0,0,Math.PI*2); ctx.fill();
        if(fImg && fImg._ok){
          ctx.save();
          if(lSh && "filter" in ctx) ctx.filter=shinyFilterStr(lsp);
          drawArtSprite(fImg, fpx, fpy-pBounce+TILE*0.04, TILE*0.86, TILE*0.86, HERO.dir==="right", 0);
          ctx.restore();
        }
        if(lSh){
          ctx.save();
          for(var si=0;si<3;si++){
            var sa=nowMs/320+si*2.1;
            var sxS=fpx+Math.cos(sa)*TILE*0.34, syS=fpy-TILE*0.42+Math.sin(sa*1.3)*TILE*0.22;
            var scS=(0.6+0.4*Math.sin(nowMs/180+si*1.7))*4.2;
            ctx.fillStyle="#fde047";
            ctx.beginPath();
            ctx.moveTo(sxS,syS-scS); ctx.lineTo(sxS+scS*0.35,syS-scS*0.35);
            ctx.lineTo(sxS+scS,syS); ctx.lineTo(sxS+scS*0.35,syS+scS*0.35);
            ctx.lineTo(sxS,syS+scS); ctx.lineTo(sxS-scS*0.35,syS+scS*0.35);
            ctx.lineTo(sxS-scS,syS); ctx.lineTo(sxS-scS*0.35,syS-scS*0.35);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
      }
      ctx.fillStyle="rgba(0,0,0,0.22)";
      var shS=1-(hop/(TILE*0.6));
      ctx.beginPath(); ctx.ellipse(ppx,ppy-1,TILE*0.29*shS,TILE*0.105*shS,0,0,Math.PI*2); ctx.fill();

      var hKey, flip=(HERO.dir==="left"), tilt=0;
      if(!isMoving && !inStep){
        hKey=(HERO.dir==="up")?"hero_idle_up":(HERO.dir==="down"?"hero_idle_down":"hero_idle_side");
      }else if(HERO.dir==="down"){
        if(phase===0 || phase===2){
          hKey=(ART.hero_walk_down&&ART.hero_walk_down._ok)?"hero_walk_down":((phase===0)?"hero_down_1":"hero_down_2");
          flip=(phase===2);
        }else{
          hKey="hero_idle_down"; flip=false;
        }
      }else if(HERO.dir==="up"){
        if(phase===0 || phase===2){ hKey="hero_up_1"; flip=(phase===2); }
        else{ hKey="hero_idle_up"; flip=false; }
      }else{
        if(phase===0) hKey="hero_side_1";
        else if(phase===2) hKey=(ART.hero_side_3&&ART.hero_side_3._ok)?"hero_side_3":"hero_side_1";
        else hKey="hero_side_2";
        if(spr) tilt=(HERO.dir==="right"?0.04:-0.04);
      }
      HERO._lastKey=hKey; HERO._lastFlip=flip?1:0; HERO._lastPhase=phase;
      var hSize=TILE*1.32;
      if(!drawArtSprite(ART[hKey], ppx, ppy-hop+idleY+TILE*0.04, hSize, hSize, flip, tilt)){
        ctx.font=Math.round(TILE*0.64)+"px sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText("🧑‍🌾",ppx,ppy-TILE*0.36-hop);
      }
    }
  }
  /* Pass 3：战争迷雾叠加 + 建筑头顶铭牌 + 导航目标信标与罗盘指示箭头 */
  if(typeof drawWorldFog==="function") drawWorldFog(camX, camY, w, h);
  if(typeof drawStoryWorldMarkers==="function") drawStoryWorldMarkers(camX, camY, w, h, curSlot, nowMs);
  for(var bi3=0;bi3<_badges.length;bi3++){
    var bg3=_badges[bi3];
    if(bg3.gx!==undefined && !isGlobalFogRevealed(bg3.gx, bg3.gy)) continue;
    if(bg3.cx>-80 && bg3.cx<w+80 && bg3.y>-16 && bg3.y<h+24){
      drawBuildingBadge(bg3.cx, bg3.y, bg3.txt, bg3.bg, bg3.bd);
    }
  }
  if(NAV_TARGET && NAV_TARGET.wk===wkNow){
    var ntx=(curSlot.ox+NAV_TARGET.x-camX)*TILE+TILE/2, nty=(curSlot.oy+NAV_TARGET.y-camY)*TILE+TILE/2;
    if(ntx>-24 && ntx<w+24 && nty>-24 && nty<h+24){
      var pulse=1+Math.sin(nowMs/240)*0.14;
      ctx.save();
      ctx.beginPath(); ctx.arc(ntx,nty,TILE*0.42*pulse,0,Math.PI*2);
      ctx.fillStyle="rgba(250,204,21,0.22)"; ctx.fill();
      ctx.lineWidth=2; ctx.strokeStyle="#fde047"; ctx.stroke();
      ctx.translate(ntx, nty-TILE*0.58-Math.sin(nowMs/240)*4);
      ctx.fillStyle="#facc15"; ctx.strokeStyle="#1e293b"; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(0,9); ctx.lineTo(8,-4); ctx.lineTo(0,-10); ctx.lineTo(-8,-4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    var nDist=Math.hypot(NAV_TARGET.x-S.pos.x, NAV_TARGET.y-S.pos.y);
    if(nDist>2.2){
      var hScX=(visGx-camX)*TILE+TILE/2, hScY=(visGy-camY)*TILE+TILE*0.52;
      var ang=Math.atan2(nty-hScY, ntx-hScX), rad=TILE*1.25;
      var ax=hScX+Math.cos(ang)*rad, ay=hScY+Math.sin(ang)*rad;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle="#facc15"; ctx.strokeStyle="#1e293b"; ctx.lineWidth=2.2;
      ctx.beginPath(); ctx.moveTo(11,0); ctx.lineTo(-7,-7); ctx.lineTo(-3,0); ctx.lineTo(-7,7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  drawMinimap();
}

