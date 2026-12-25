"use strict";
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

  /* Pass 1：按世界坐标无缝铺贴地表纹理 + 羽化过渡边 + 动态水面/高草丛 */
  var _isGrassN=function(tv){ return tv===T.GRASS||tv===T.TALL||tv===T.FLOWER; };
  var _fillTex=function(key,wx,wy,fb,tint){
    var pat=typeof getWorldPattern==="function"?getWorldPattern(key):null;
    ctx.fillStyle=pat||fb;
    ctx.fillRect(wx,wy,TILE+0.6,TILE+0.6);
    if(tint){ ctx.fillStyle=tint; ctx.fillRect(wx,wy,TILE+0.6,TILE+0.6); }
  };
  var _drawGrassFeather=function(wx,wy,gx,gy,col,tufts){
    var fz=7;
    var nU=_isGrassN(globalTileAt(gx,gy-1)), nD=_isGrassN(globalTileAt(gx,gy+1));
    var nL=_isGrassN(globalTileAt(gx-1,gy)), nR=_isGrassN(globalTileAt(gx+1,gy));
    var gr, _ti2, _hv2=hs(gx,gy);
    if(nU){
      gr=ctx.createLinearGradient(0,wy,0,wy+fz); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
      ctx.fillStyle=gr; ctx.fillRect(wx,wy,TILE,fz);
      if(tufts){ ctx.fillStyle=col; for(_ti2=0;_ti2<3;_ti2++){ ctx.beginPath(); ctx.ellipse(wx+6+_ti2*12+((_hv2>>_ti2)&3),wy+1,5,2.4,0,0,Math.PI*2); ctx.fill(); } }
    }
    if(nD){
      gr=ctx.createLinearGradient(0,wy+TILE,0,wy+TILE-fz); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
      ctx.fillStyle=gr; ctx.fillRect(wx,wy+TILE-fz,TILE,fz);
      if(tufts){ ctx.fillStyle=col; for(_ti2=0;_ti2<3;_ti2++){ ctx.beginPath(); ctx.ellipse(wx+8+_ti2*12+((_hv2>>(_ti2+1))&3),wy+TILE-1,5,2.4,0,0,Math.PI*2); ctx.fill(); } }
    }
    if(nL){
      gr=ctx.createLinearGradient(wx,0,wx+fz,0); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
      ctx.fillStyle=gr; ctx.fillRect(wx,wy,fz,TILE);
      if(tufts){ ctx.fillStyle=col; for(_ti2=0;_ti2<3;_ti2++){ ctx.beginPath(); ctx.ellipse(wx+1,wy+6+_ti2*12+((_hv2>>_ti2)&3),2.4,5,0,0,Math.PI*2); ctx.fill(); } }
    }
    if(nR){
      gr=ctx.createLinearGradient(wx+TILE,0,wx+TILE-fz,0); gr.addColorStop(0,col); gr.addColorStop(1,"rgba(124,201,115,0)");
      ctx.fillStyle=gr; ctx.fillRect(wx+TILE-fz,wy,fz,TILE);
      if(tufts){ ctx.fillStyle=col; for(_ti2=0;_ti2<3;_ti2++){ ctx.beginPath(); ctx.ellipse(wx+TILE-1,wy+8+_ti2*12+((_hv2>>(_ti2+1))&3),2.4,5,0,0,Math.PI*2); ctx.fill(); } }
    }
  };
  ctx.save();
  ctx.translate(-camX*TILE, -camY*TILE);
  for(var gy=r0;gy<=r1;gy++){ for(var gx=t0;gx<=t1;gx++){
    var gs=globalSectorAt(gx,gy);
    if(!gs) continue;
    var sec=gs.sec, smap=sec.map, sreg=sec.reg, stowns=sec.towns;
    var th=WORLD_THEME[gs.wk]||WORLD_THEME.kanto;
    var gTex=th.grassTex||"tex_grass_temperate", gTint=th.grassTint||"";
    var x=gs.lx, y=gs.ly, idx=gs.idx, v=smap[idx], hv=hs(gx,gy);
    var px=gx*TILE, py=gy*TILE;
    var baseSand=(v===T.TREE)&&((globalTileAt(gx,gy-1)===T.SAND)||(globalTileAt(gx,gy+1)===T.SAND)||(globalTileAt(gx-1,gy)===T.SAND)||(globalTileAt(gx+1,gy)===T.SAND));
    var baseSnow=(v===T.TREE||v===T.ROCK)&&(sreg[idx]==="snow"&&th.snowOk);
    if(baseSand){
      _fillTex("tex_sand",px,py,th.sand1,"");
    }else if(baseSnow){
      _fillTex("tex_snow",px,py,"#e2eef9","");
    }else{
      _fillTex(gTex,px,py,th.grass1,gTint);
    }
    if(v===T.GRASS && (hv&7)===0){
      ctx.fillStyle=th.tall1;
      ctx.fillRect(px+(hv%18)+6,py+((hv>>2)%14)+8,2,4);
      ctx.fillRect(px+(hv%18)+9,py+((hv>>2)%14)+7,2,5);
    }
    else if(v===T.PATH){
      _fillTex("tex_dirt_path",px,py,th.road1,"");
      _drawGrassFeather(px,py,gx,gy,th.grass1,true);
    }
    else if(v===T.SAND){
      _fillTex("tex_sand",px,py,th.sand1,"");
      if((hv&15)===3){ ctx.fillStyle="rgba(255,248,224,0.85)"; ctx.fillRect(px+14,py+13,4,3); }
      _drawGrassFeather(px,py,gx,gy,th.grass1,false);
    }
    else if(v===T.TALL){
      var tsw=Math.sin(time+gx*0.7+gy*0.4)*1.0;
      var tgKey=["tall_grass_a","tall_grass_b","tall_grass_c"][hv%3];
      var tgImg=(ART[tgKey]&&ART[tgKey]._ok)?ART[tgKey]:ART.tall_grass;
      var tgSc=0.96+((hv>>2)&7)*0.025;
      var tgOx=((hv&3)-1.5)*2.0, tgOy=(((hv>>4)&3)-1.5)*1.4;
      if(!drawArtSprite(tgImg, px+TILE/2+tgOx+tsw, py+TILE*1.04+tgOy, TILE*1.24*tgSc, TILE*1.18*tgSc)){
        ctx.fillStyle=th.tall2; ctx.fillRect(px+2,py+TILE-6,TILE-4,5);
        for(var g=0;g<4;g++){
          var gx2=px+3+g*Math.round((TILE-6)/4);
          ctx.fillStyle=th.tall2; ctx.beginPath(); ctx.ellipse(gx2+4+tsw,py+TILE*0.56,5,TILE*0.36,0,0,Math.PI*2); ctx.fill();
          ctx.fillStyle=th.tall1; ctx.beginPath(); ctx.ellipse(gx2+4+tsw,py+TILE*0.48,4,TILE*0.30,0,0,Math.PI*2); ctx.fill();
        }
      }
    }
    else if(v===T.WATER){
      ctx.fillStyle=th.water1; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
      ctx.fillStyle=th.water2; var wx=Math.sin(time+gx*0.9+gy)*3.5;
      ctx.fillRect(px+6+wx,py+9,11,2); ctx.fillRect(px+11-wx,py+TILE-11,9,2);
      ctx.fillStyle="rgba(255,255,255,0.68)";
      var foam=Math.sin(time*1.4+gx+gy)*1.2;
      var tU=globalTileAt(gx,gy-1), tD=globalTileAt(gx,gy+1), tL=globalTileAt(gx-1,gy), tR=globalTileAt(gx+1,gy);
      if(!isSeaT(tU) && tU!==T.BRIDGE) ctx.fillRect(px,py,TILE,Math.max(2,3+foam));
      if(!isSeaT(tD) && tD!==T.BRIDGE) ctx.fillRect(px,py+TILE-3,TILE,3);
      if(!isSeaT(tL) && tL!==T.BRIDGE) ctx.fillRect(px,py,3,TILE);
      if(!isSeaT(tR) && tR!==T.BRIDGE) ctx.fillRect(px+TILE-3,py,3,TILE);
    }
    else if(v===T.DEEP){
      ctx.fillStyle=th.deep1; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
      ctx.fillStyle=th.deep2; var dg=Math.sin(time*0.7+gx*0.6+gy*0.9)*4;
      ctx.fillRect(px+6+dg,py+10,12,2); ctx.fillRect(px+11-dg,py+TILE-10,10,2);
    }
    else if(v===T.WATERFALL){
      ctx.fillStyle="#2f95dc"; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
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
    }
    else if(v===T.BRIDGE){
      ctx.fillStyle=th.water1; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
      var bL=globalTileAt(gx-1,gy), bR=globalTileAt(gx+1,gy), bU=globalTileAt(gx,gy-1), bD=globalTileAt(gx,gy+1);
      var horiz=(bL===T.BRIDGE||bL===T.PATH||bL===T.STREET)||(bR===T.BRIDGE||bR===T.PATH||bR===T.STREET);
      var vert=(bU===T.BRIDGE||bU===T.PATH||bU===T.STREET)||(bD===T.BRIDGE||bD===T.PATH||bD===T.STREET);
      if(horiz && !vert){
        ctx.fillStyle="rgba(0,0,0,0.22)"; ctx.fillRect(px,py+TILE-4,TILE,4);
        ctx.fillStyle="#734521"; ctx.fillRect(px,py+3,TILE,TILE-7);
        ctx.fillStyle="#b87b46"; ctx.fillRect(px,py+5,TILE,TILE-11);
        ctx.fillStyle="#8a552a"; for(var bpx=4;bpx<TILE;bpx+=7) ctx.fillRect(px+bpx,py+5,1.5,TILE-11);
        ctx.fillStyle="#d69c64"; ctx.fillRect(px,py+4,TILE,2); ctx.fillRect(px,py+TILE-7,TILE,2);
      }else{
        ctx.fillStyle="#734521"; ctx.fillRect(px+3,py,TILE-6,TILE);
        ctx.fillStyle="#b87b46"; ctx.fillRect(px+5,py,TILE-10,TILE);
        ctx.fillStyle="#8a552a"; for(var bpy=4;bpy<TILE;bpy+=7) ctx.fillRect(px+5,py+bpy,TILE-10,1.5);
        ctx.fillStyle="#d69c64"; ctx.fillRect(px+4,py,2,TILE); ctx.fillRect(px+TILE-6,py,2,TILE);
      }
    }
    else if(v===T.FLOWER){
      var flCols=["#ff7aa8","#ffd95a","#fff5fa","#ff9f59","#8cd9ff"];
      var sway=Math.sin(time*1.8+gx+gy)*1.2;
      for(var fl=0;fl<4;fl++){
        var fx2=px+5+((fl&1)*Math.round(TILE*0.44))+((hv>>fl)&3);
        var fy2=py+6+(Math.floor(fl/2)*Math.round(TILE*0.42))+((hv>>(fl+2))&3);
        ctx.fillStyle="#3b8e47"; ctx.fillRect(fx2+2,fy2+3,2,5);
        ctx.fillStyle=flCols[(fl+hv)%flCols.length]; ctx.fillRect(fx2+sway,fy2,6,5);
        ctx.fillStyle="#fff294"; ctx.fillRect(fx2+2+sway,fy2+1,2,2);
      }
    }
    else if(v===T.LAVA){
      _fillTex("tex_lava",px,py,"#bd3b20","");
      var la=0.08+Math.sin(time*2.2+gx*0.6+gy*0.6)*0.06;
      ctx.fillStyle="rgba(255,190,70,"+la.toFixed(3)+")"; ctx.fillRect(px,py,TILE+0.6,TILE+0.6);
    }
    else if(v===T.STREET || v===T.HOSP || v===T.GYM || v===T.LEAGUE || ((v===T.HOUSE || v===T.SIGN) && (globalTileAt(gx-1,gy)===T.STREET || globalTileAt(gx+1,gy)===T.STREET || globalTileAt(gx,gy-1)===T.STREET || globalTileAt(gx,gy+1)===T.STREET))){
      _fillTex("tex_town_stone",px,py,"#c9c2b4","");
      _drawGrassFeather(px,py,gx,gy,th.grass1,false);
    }
    else if(v===T.HOUSE || v===T.BLACKMARKET){
      if(sreg[idx]==="snow"&&th.snowOk) _fillTex("tex_snow",px,py,"#e2eef9","");
      else if(sreg[idx]==="ocean"||(sreg[idx]==="desert"&&th.desertOk)) _fillTex("tex_sand",px,py,th.sand1,"");
      else _fillTex(gTex,px,py,th.grass1,gTint);
    }
    else if(v===T.TOWN){
      var _tc="#d9d3c5";
      for(var _ti=0;_ti<stowns.length;_ti++){
        var _tt=stowns[_ti];
        if(Math.abs(x-_tt.x)<=11 && Math.abs(y-_tt.y)<=9){ _tc=GYM_COLOR[_tt.gymType]||_tc; break; }
      }
      _fillTex("tex_town_stone",px,py,"#c9c2b4","");
      ctx.save(); ctx.globalAlpha=0.20; ctx.fillStyle=_tc; ctx.fillRect(px,py,TILE+0.6,TILE+0.6); ctx.restore();
    }
    else if(v===T.ROCKFLOOR){
      _fillTex("tex_cave_rock",px,py,"#b9b0a2","");
      _drawGrassFeather(px,py,gx,gy,th.grass1,false);
    }
    else if(v===T.SNOW){
      _fillTex("tex_snow",px,py,"#eef5fc","");
      _drawGrassFeather(px,py,gx,gy,th.grass1,false);
    }
  }}
  ctx.restore();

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
        if(gs.wk===wkNow && S && S.pos && Math.hypot(x-S.pos.x, y-S.pos.y)<=3.5){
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

    /* 主角与跟宠（步态与格间位移 1:1 同步，匀速连走零顿挫） */
    if(gy===heroDrawRow){
      var ppx=(visGx-camX)*TILE+TILE/2, ppy=(visGy-camY)*TILE+TILE*0.92;
      var isRunning=(HERO.t0>0 && nowMs<HERO.runUntil);
      var inStep=(hpv.p<1), spr=isSprinting();
      var hopAmp=inStep?(spr?0.06:0.032):0;
      var hop=inStep?(Math.sin(hpv.p*Math.PI)*TILE*hopAmp):0;
      var idleY=(!isRunning && !inStep)?(Math.sin(nowMs/520)*0.7):0;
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
        var pBounce=inStep?(Math.sin(hpv.p*Math.PI)*TILE*0.07):(Math.sin(nowMs/480+1.1)*0.9);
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
      var midSwing=(inStep && hpv.p>=0.10 && hpv.p<=0.84);
      var footL=(HERO.step&1)===0;
      if(!isRunning && !inStep){
        hKey=(HERO.dir==="up")?"hero_idle_up":(HERO.dir==="down"?"hero_idle_down":"hero_idle_side");
      }else if(HERO.dir==="down"){
        if(midSwing){
          hKey=(ART.hero_walk_down&&ART.hero_walk_down._ok)?"hero_walk_down":"hero_idle_down";
          flip=!footL;
        }else{
          hKey="hero_idle_down";
        }
      }else if(HERO.dir==="up"){
        if(midSwing){
          hKey="hero_up_1";
          flip=!footL;
        }else{
          hKey="hero_idle_up";
        }
      }else{
        if(midSwing){
          hKey=(spr && footL)?"hero_side_1":"hero_side_2";
        }else{
          hKey="hero_idle_side";
        }
        if(spr) tilt=(HERO.dir==="right"?0.025:-0.025);
      }
      var hSize=TILE*1.32;
      if(!drawArtSprite(ART[hKey], ppx, ppy-hop+idleY+TILE*0.04, hSize, hSize, flip, tilt)){
        ctx.font=Math.round(TILE*0.64)+"px sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText("🧑‍🌾",ppx,ppy-TILE*0.36-hop);
      }
    }
  }
  /* Pass 3：战争迷雾叠加 + 建筑头顶铭牌 + 导航目标信标与罗盘指示箭头 */
  if(typeof drawWorldFog==="function") drawWorldFog(camX, camY, w, h);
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

