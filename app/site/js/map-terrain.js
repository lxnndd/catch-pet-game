"use strict";
function _genSectorTerrain(worldKey){
  var wk=(worldKey&&WORLD_DATA[worldKey])?worldKey:"kanto";
  var _sBase=(typeof S!=="undefined" && S && S.mapSeed)?S.mapSeed:202609;
  var _h=0; for(var _hi=0;_hi<wk.length;_hi++) _h=(_h*131+wk.charCodeAt(_hi))|0;
  var rnd=_makeRng(_sBase^_h);
  var geo=WORLD_GEO[wk]||WORLD_GEO.kanto;
  var th=WORLD_THEME[wk]||WORLD_THEME.kanto;
  var m=new Array(MW*MH);
  var _reg=new Array(MW*MH);
  var _q=new Int32Array(MW*MH);
  var _gates=gatesOfWorld(wk);
  var inb2=function(x,y){ return x>=1&&y>=1&&x<MW-1&&y<MH-1; };
  var I=function(x,y){ return y*MW+x; };
  var clampX=function(v){ return clamp(Math.round(v),12,MW-13); };
  var clampY=function(v){ return clamp(Math.round(v),10,MH-11); };
  /* 16×16 与 32×32 确定性平滑噪点网格（海岸线、连片森林、连绵山脊与草甸团簇） */
  var NG=16, nGrid=new Float32Array((NG+1)*(NG+1));
  for(var ni=0;ni<nGrid.length;ni++) nGrid[ni]=rnd();
  var noiseAt=function(fx,fy){
    var x0=clamp(Math.floor(fx),0,NG-1), y0=clamp(Math.floor(fy),0,NG-1);
    var tx=fx-x0, ty=fy-y0, row=y0*(NG+1)+x0;
    var a=nGrid[row]*(1-tx)+nGrid[row+1]*tx;
    var b=nGrid[row+NG+1]*(1-tx)+nGrid[row+NG+2]*tx;
    return a*(1-ty)+b*ty;
  };
  var NG2=32, nGrid2=new Float32Array((NG2+1)*(NG2+1));
  for(var ni2=0;ni2<nGrid2.length;ni2++) nGrid2[ni2]=rnd();
  var noise2At=function(fx,fy){
    var x0=clamp(Math.floor(fx),0,NG2-1), y0=clamp(Math.floor(fy),0,NG2-1);
    var tx=fx-x0, ty=fy-y0, row=y0*(NG2+1)+x0;
    var a=nGrid2[row]*(1-tx)+nGrid2[row+1]*tx;
    var b=nGrid2[row+NG2+1]*(1-tx)+nGrid2[row+NG2+2]*tx;
    return a*(1-ty)+b*ty;
  };
  var inShape=function(sh,nx,ny){
    if(sh.oval){
      var dx=(nx-sh.oval[0])/sh.oval[2], dy=(ny-sh.oval[1])/sh.oval[3];
      return dx*dx+dy*dy<=1;
    }
    if(sh.rect){
      return nx>=sh.rect[0]&&nx<=sh.rect[2]&&ny>=sh.rect[1]&&ny<=sh.rect[3];
    }
    if(sh.poly){
      var pts=sh.poly, inside=false;
      for(var pi=0,pj=pts.length-1;pi<pts.length;pj=pi++){
        var xi=pts[pi][0], yi=pts[pi][1], xj=pts[pj][0], yj=pts[pj][1];
        if(((yi>ny)!==(yj>ny)) && (nx<(xj-xi)*(ny-yi)/((yj-yi)||1e-9)+xi)) inside=!inside;
      }
      return inside;
    }
    return false;
  };
  /* 计算核心坐标：起始镇、8 座道馆、联盟会场、附加城镇 */
  var spx=clampX(geo.spawn.x*MW), spy=clampY(geo.spawn.y*MH);
  var _spawn={x:spx, y:spy};
  var _spawnTown={name:geo.spawn.name, x:spx, y:spy, region:"plain"};
  var lpx=clampX(geo.league[0]*MW), lpy=clampY(geo.league[1]*MH);
  var townPos={};
  var _wGyms=(WORLD_DATA[wk]||WORLD_DATA.kanto).gyms.slice();
  _wGyms.forEach(function(g){
    var pt=geo.towns[g.biome]||[0.5,0.5];
    townPos[g.biome]={x:clampX(pt[0]*MW), y:clampY(pt[1]*MH)};
  });
  var extraSpecs=(geo.extraTowns||[]).map(function(et){
    return {key:et.key, name:et.name, x:clampX(et.x*MW), y:clampY(et.y*MH), region:et.region||"plain", tower:!!et.tower};
  });
  /* 1) 计算陆地/海湾/坑洞掩码 */
  var landMask=new Uint8Array(MW*MH);
  var craterMask=new Uint8Array(MW*MH);
  for(var y=1;y<MH-1;y++){
    var nyBase=y/MH, fyN=nyBase*NG, rOff=y*MW;
    for(var x=1;x<MW-1;x++){
      var nxBase=x/MW, nOff=(noiseAt(nxBase*NG, fyN)-0.5)*0.024;
      var qx=nxBase+nOff, qy=nyBase+nOff*0.8;
      var isL=false;
      for(var li=0;li<geo.land.length;li++){ if(inShape(geo.land[li],qx,qy)){ isL=true; break; } }
      if(isL && geo.cut){
        for(var ci=0;ci<geo.cut.length;ci++){
          var ct=geo.cut[ci];
          if(inShape(ct,qx,qy)){
            isL=false;
            if(ct.crater) craterMask[rOff+x]=1;
            break;
          }
        }
      }
      if(isL) landMask[rOff+x]=1;
    }
  }
  var addLandPad=function(cx,cy,rx,ry){
    var x0=Math.max(1,cx-rx), x1=Math.min(MW-2,cx+rx);
    var y0=Math.max(1,cy-ry), y1=Math.min(MH-2,cy+ry);
    for(var py=y0;py<=y1;py++)for(var px=x0;px<=x1;px++){
      var dx=(px-cx)/rx, dy=(py-cy)/ry;
      if(dx*dx+dy*dy<=1){ var pIdx=I(px,py); landMask[pIdx]=1; craterMask[pIdx]=0; }
    }
  };
  addLandPad(spx,spy,9,7);
  addLandPad(lpx,lpy,8,6);
  Object.keys(townPos).forEach(function(bk){ addLandPad(townPos[bk].x, townPos[bk].y, 12, 10); });
  extraSpecs.forEach(function(et){ addLandPad(et.x, et.y, 10, 8); });
  _gates.forEach(function(g){ if(g.kind==="land") addLandPad(g.inX, g.inY, 6, 5); });
  /* 山脉/连片森林专题地形掩码（排除城镇安全范围） */
  var mtnMask=new Uint8Array(MW*MH);
  var forMask=new Uint8Array(MW*MH);
  if(geo.mountains || geo.forests){
    for(var my0=1;my0<MH-1;my0++){
      var nyM=my0/MH, fyM=nyM*NG, roM=my0*MW;
      for(var mx0=1;mx0<MW-1;mx0++){
        var idxM=roM+mx0;
        if(!landMask[idxM]) continue;
        var nxM=mx0/MW, nOffM=(noiseAt(nxM*NG,fyM)-0.5)*0.025;
        if(geo.mountains){
          for(var mi=0;mi<geo.mountains.length;mi++){
            if(inShape(geo.mountains[mi],nxM+nOffM,nyM+nOffM*0.8)){ mtnMask[idxM]=1; break; }
          }
        }
        if(!mtnMask[idxM] && geo.forests){
          for(var fi=0;fi<geo.forests.length;fi++){
            if(inShape(geo.forests[fi],nxM+nOffM,nyM+nOffM*0.8)){ forMask[idxM]=1; break; }
          }
        }
      }
    }
    var clearFeatPad=function(cx,cy,rx,ry){
      var x0=Math.max(1,cx-rx), x1=Math.min(MW-2,cx+rx);
      var y0=Math.max(1,cy-ry), y1=Math.min(MH-2,cy+ry);
      for(var py=y0;py<=y1;py++)for(var px=x0;px<=x1;px++){
        var fIdx=I(px,py); mtnMask[fIdx]=0; forMask[fIdx]=0;
      }
    };
    clearFeatPad(spx,spy,9,7);
    clearFeatPad(lpx,lpy,6,5);
    Object.keys(townPos).forEach(function(bk){ clearFeatPad(townPos[bk].x, townPos[bk].y, 10, 8); });
    extraSpecs.forEach(function(et){ clearFeatPad(et.x, et.y, 9, 7); });
  }
  /* 双向距离变换：distLand(海到陆的距离) & distSea(陆到海的距离，用于金色海岸沙滩) */
  var distLand=new Uint8Array(MW*MH);
  var distSea=new Uint8Array(MW*MH);
  for(var dl=0;dl<MW*MH;dl++){
    distLand[dl]=landMask[dl]?0:255;
    distSea[dl]=(!landMask[dl]&&!craterMask[dl])?0:255;
  }
  for(var dyA=0;dyA<MH;dyA++)for(var dxA=0;dxA<MW;dxA++){
    var iA=dyA*MW+dxA;
    if(!landMask[iA]){
      var dMin=distLand[iA];
      if(dyA>0&&distLand[iA-MW]+1<dMin) dMin=distLand[iA-MW]+1;
      if(dxA>0&&distLand[iA-1]+1<dMin) dMin=distLand[iA-1]+1;
      distLand[iA]=dMin;
    }else{
      var dSeaA=distSea[iA];
      if(dyA>0&&distSea[iA-MW]+1<dSeaA) dSeaA=distSea[iA-MW]+1;
      if(dxA>0&&distSea[iA-1]+1<dSeaA) dSeaA=distSea[iA-1]+1;
      distSea[iA]=dSeaA;
    }
  }
  for(var dyB=MH-1;dyB>=0;dyB--)for(var dxB=MW-1;dxB>=0;dxB--){
    var iB=dyB*MW+dxB;
    if(!landMask[iB]){
      var dMin2=distLand[iB];
      if(dyB+1<MH&&distLand[iB+MW]+1<dMin2) dMin2=distLand[iB+MW]+1;
      if(dxB+1<MW&&distLand[iB+1]+1<dMin2) dMin2=distLand[iB+1]+1;
      distLand[iB]=dMin2;
    }else{
      var dSeaB=distSea[iB];
      if(dyB+1<MH&&distSea[iB+MW]+1<dSeaB) dSeaB=distSea[iB+MW]+1;
      if(dxB+1<MW&&distSea[iB+1]+1<dSeaB) dSeaB=distSea[iB+1]+1;
      distSea[iB]=dSeaB;
    }
  }
  /* 2) 涂绘 MAP_REG（全部 9 种生态地貌精确归位，维持野怪生态分布） */
  for(var ry=0;ry<MH;ry++){
    var nyR=ry/MH, fyR=nyR*NG, roR=ry*MW;
    for(var rx=0;rx<MW;rx++){
      var idxR=roR+rx;
      var nxR=rx/MW, nOffR=(noiseAt(nxR*NG, fyR)-0.5)*0.022;
      var rReg=landMask[idxR]?"plain":"ocean";
      if(geo.zones){
        for(var zi=0;zi<geo.zones.length;zi++){
          var zn=geo.zones[zi];
          if(!landMask[idxR] && zn.reg!=="ocean" && zn.reg!=="water") continue;
          if(inShape(zn, nxR+nOffR, nyR+nOffR*0.8)) rReg=zn.reg;
        }
      }
      _reg[idxR]=rReg;
    }
  }
  var stampHalo=function(cx,cy,rx,ry,reg){
    var x0=Math.max(1,cx-rx), x1=Math.min(MW-2,cx+rx);
    var y0=Math.max(1,cy-ry), y1=Math.min(MH-2,cy+ry);
    for(var py=y0;py<=y1;py++)for(var px=x0;px<=x1;px++){
      var dx=(px-cx)/rx, dy=(py-cy)/ry;
      if(dx*dx+dy*dy>1) continue;
      var pIdx=I(px,py);
      if(landMask[pIdx]) _reg[pIdx]=reg;
    }
  };
  _wGyms.forEach(function(g){
    var p=townPos[g.biome];
    if(p) stampHalo(p.x,p.y,13,11,g.biome);
  });
  stampHalo(spx,spy,10,8,"plain");
  extraSpecs.forEach(function(et){ stampHalo(et.x,et.y,9,7,et.region); });
  var townMask=new Uint8Array(MW*MH);
  /* 3) 自然景观填色（近海沙滩、山脊、连片森林与平滑草甸团簇；温带地区零假雪） */
  for(var ty0=0;ty0<MH;ty0++){
    var fyT=ty0/MH*NG, fyT2=ty0/MH*NG2, roT=ty0*MW;
    for(var tx0=0;tx0<MW;tx0++){
      var i0=roT+tx0;
      if(!landMask[i0]){
        if(craterMask[i0]){ m[i0]=(distLand[i0]<=2)?T.ROCK:T.DEEP; }
        else{ m[i0]=(distLand[i0]<=4)?T.WATER:T.DEEP; }
        continue;
      }
      var rg=_reg[i0], pr=rnd(), mNoise=noiseAt(tx0/MW*NG, fyT), n2=noise2At(tx0/MW*NG2, fyT2);
      if(distSea[i0]<=2 && !mtnMask[i0]){
        m[i0]=(pr<0.04&&n2>0.65)?T.TREE:((pr<0.12)?T.TALL:T.SAND);
        continue;
      }
      if(mtnMask[i0]){
        m[i0]=(n2>0.34)?T.ROCK:((n2>0.24)?T.ROCKFLOOR:T.TREE);
        continue;
      }
      if(forMask[i0]){
        m[i0]=(n2>0.44)?T.TREE:((n2>0.26)?T.TALL:T.GRASS);
        continue;
      }
      var tv=T.GRASS;
      if(rg==="plain"){
        tv=(mNoise>0.54 && n2>0.46)?T.TALL:((n2>0.82 && mNoise>0.55)?T.TREE:T.GRASS);
      }else if(rg==="forest"){
        tv=(n2>0.56)?T.TREE:((n2>0.36)?T.TALL:T.GRASS);
      }else if(rg==="flower"){
        tv=(pr<0.30 && n2>0.42)?T.FLOWER:((n2>0.64)?T.TALL:T.GRASS);
      }else if(rg==="mine"){
        tv=(n2>0.56)?T.ROCK:((n2>0.34)?T.ROCKFLOOR:((pr<0.24)?T.TALL:T.GRASS));
      }else if(rg==="desert"){
        if(th.desertOk) tv=(pr<0.10)?T.TALL:((n2>0.74)?T.ROCK:T.SAND);
        else tv=(mNoise>0.54 && n2>0.46)?T.TALL:((n2>0.76)?T.TREE:T.GRASS);
      }else if(rg==="volcano"){
        tv=(pr<0.08)?T.LAVA:((n2>0.62)?T.ROCK:((pr<0.26)?T.TALL:T.ROCKFLOOR));
      }else if(rg==="snow"){
        if(th.snowOk) tv=(n2>0.78)?T.ROCK:((pr<0.18)?T.TALL:T.SNOW);
        else if(wk==="kanto" && ty0/MH>0.80) tv=(n2>0.62)?T.ROCK:((pr<0.24)?T.TALL:T.ROCKFLOOR);
        else tv=(n2>0.68)?T.TREE:((n2>0.46)?T.TALL:T.GRASS);
      }else if(rg==="water"){
        tv=(mNoise>0.56 && pr<0.42)?T.WATER:((n2>0.48)?T.TALL:T.GRASS);
      }else if(rg==="ocean"){
        tv=(pr<0.68)?T.SAND:((pr<0.88)?T.TALL:T.TREE);
      }
      m[i0]=tv;
    }
  }
  /* 3.5) 专题瀑布（如关都与城都边界的都城瀑布，配崖壁与瀑底深潭） */
  (geo.waterfalls||[]).forEach(function(wf){
    var wx0=clamp(Math.round(wf.x0*MW),2,MW-4), wx1=clamp(Math.round(wf.x1*MW),wx0+2,MW-3);
    var wy0=clamp(Math.round(wf.y0*MH),2,MH-6), wy1=clamp(Math.round(wf.y1*MH),wy0+3,MH-3);
    for(var wy=wy0;wy<=wy1;wy++){
      for(var wlx=wx0-2;wlx<wx0;wlx++) if(inb2(wlx,wy)){ m[I(wlx,wy)]=T.ROCK; townMask[I(wlx,wy)]=1; }
      for(var wrx=wx1+1;wrx<=wx1+2;wrx++) if(inb2(wrx,wy)){ m[I(wrx,wy)]=T.ROCK; townMask[I(wrx,wy)]=1; }
      for(var wx=wx0;wx<=wx1;wx++) if(inb2(wx,wy)){ m[I(wx,wy)]=T.WATERFALL; townMask[I(wx,wy)]=1; }
    }
    for(var py2=wy1+1;py2<=wy1+2;py2++)for(var px2=wx0-1;px2<=wx1+1;px2++){
      if(inb2(px2,py2)) m[I(px2,py2)]=T.WATER;
    }
  });
  /* 4) 打造官方初始镇村落（围栏/花圃/多座小屋+研究所/免费治疗屋/3格宽四向大门） */
  for(var sy0=spy-4;sy0<=spy+4;sy0++)for(var sx0=spx-6;sx0<=spx+6;sx0++){
    if(inb2(sx0,sy0)) m[I(sx0,sy0)]=T.STREET;
  }
  for(var stx0=spx-7;stx0<=spx+7;stx0++) if(inb2(stx0,spy)) m[I(stx0,spy)]=T.STREET;
  for(var sty0=spy-5;sty0<=spy+5;sty0++) if(inb2(spx,sty0)) m[I(spx,sty0)]=T.STREET;
  for(var fy0=spy-5;fy0<=spy+5;fy0++)for(var fx0=spx-7;fx0<=spx+7;fx0++){
    if(!inb2(fx0,fy0)) continue;
    if(Math.abs(fx0-spx)===7||Math.abs(fy0-spy)===5){
      var isSpGate=(Math.abs(fy0-spy)<=1&&Math.abs(fx0-spx)===7)||(Math.abs(fx0-spx)<=1&&Math.abs(fy0-spy)===5);
      if(isSpGate){ m[I(fx0,fy0)]=T.STREET; }
      else{
        var isSpCorner=(Math.abs(fx0-spx)>=6&&Math.abs(fy0-spy)>=4);
        m[I(fx0,fy0)]=isSpCorner?T.TREE:T.FENCE;
        townMask[I(fx0,fy0)]=1;
      }
    }
  }
  [[spx-5,spy-3],[spx-4,spy-3],[spx-2,spy-3],[spx-5,spy+2],[spx-4,spy+2],[spx+3,spy+2],[spx+4,spy+2]].forEach(function(hc){
    if(inb2(hc[0],hc[1])){ m[I(hc[0],hc[1])]=T.HOUSE; townMask[I(hc[0],hc[1])]=1; }
  });
  [[spx-5,spy-2],[spx-4,spy-2],[spx-2,spy-2],[spx-5,spy+3],[spx-4,spy+3]].forEach(function(fc){
    if(inb2(fc[0],fc[1])){ m[I(fc[0],fc[1])]=T.FLOWER; townMask[I(fc[0],fc[1])]=1; }
  });
  if(inb2(spx-1,spy-1)) m[I(spx-1,spy-1)]=T.SIGN;
  var _hx0=Math.min(MW-4,spx+3), _hy0=Math.max(2,spy-3);
  var _hosp={x:_hx0,y:_hy0};
  for(var _hyi=0;_hyi<=1;_hyi++)for(var _hxi=0;_hxi<=1;_hxi++){
    if(inb2(_hx0+_hxi,_hy0+_hyi)){ m[I(_hx0+_hxi,_hy0+_hyi)]=T.HOSP; townMask[I(_hx0+_hxi,_hy0+_hyi)]=1; }
  }
  m[I(spx,spy)]=T.STREET;
  /* 5) 按官方顺序建造 8 座生活化宝可梦城镇（小屋/围栏/花圃/路牌/3格大门/道馆/医院） */
  var _towns=[];
  var townByReg={};
  var buildTown=function(cx,cy,reg,gymObj){
    for(var ty=cy-5;ty<=cy+5;ty++)for(var tx=cx-7;tx<=cx+7;tx++) if(inb2(tx,ty)) m[I(tx,ty)]=T.STREET;
    for(var stx=cx-7;stx<=cx+7;stx++) if(inb2(stx,cy)) m[I(stx,cy)]=T.STREET;
    for(var sty=cy-5;sty<=cy+5;sty++) if(inb2(cx,sty)) m[I(cx,sty)]=T.STREET;
    if(inb2(cx,cy)) m[I(cx,cy)]=T.STREET;
    for(var fy=cy-6;fy<=cy+6;fy++)for(var fx=cx-8;fx<=cx+8;fx++){
      if(!inb2(fx,fy)) continue;
      if(Math.abs(fx-cx)===8||Math.abs(fy-cy)===6){
        var isDoor=(Math.abs(fy-cy)<=1&&Math.abs(fx-cx)===8)||(Math.abs(fx-cx)<=1&&Math.abs(fy-cy)===6);
        if(isDoor){ m[I(fx,fy)]=T.STREET; }
        else{
          var isCorner=(Math.abs(fx-cx)>=7&&Math.abs(fy-cy)>=5)||(Math.abs(fx-cx)===8&&Math.abs(fy-cy)===3)||(Math.abs(fy-cy)===6&&Math.abs(fx-cx)===4);
          m[I(fx,fy)]=isCorner?T.TREE:T.FENCE;
        }
      }
    }
    /* 医院 2×2 与前导石板街 */
    var hx=cx+3, hy=cy+2;
    for(var hyi=-1;hyi<=2;hyi++)for(var hxi=-1;hxi<=2;hxi++) if(inb2(hx+hxi,hy+hyi)) m[I(hx+hxi,hy+hyi)]=T.STREET;
    for(var hyi2=0;hyi2<=1;hyi2++)for(var hxi2=0;hxi2<=1;hxi2++) if(inb2(hx+hxi2,hy+hyi2)) m[I(hx+hxi2,hy+hyi2)]=T.HOSP;
    /* 道馆 3×3 与门前石板街 */
    var gx=cx-4, gy=cy-3;
    for(var gy2=gy-1;gy2<=gy+1;gy2++)for(var gx2=gx-1;gx2<=gx+1;gx2++) if(inb2(gx2,gy2)) m[I(gx2,gy2)]=T.GYM;
    m[I(gx,gy+2)]=T.STREET;
    /* 7 间居民小屋与门前花圃 + 路牌 */
    [[cx+2,cy-4],[cx+3,cy-4],[cx+5,cy-4],[cx-6,cy+2],[cx-5,cy+2],[cx-3,cy+2],[cx+6,cy+4]].forEach(function(hc){
      if(inb2(hc[0],hc[1])) m[I(hc[0],hc[1])]=T.HOUSE;
    });
    [[cx+2,cy-3],[cx+3,cy-3],[cx+5,cy-3],[cx-6,cy+3],[cx-5,cy+3],[cx-3,cy+3],[cx+5,cy+4]].forEach(function(fc){
      if(inb2(fc[0],fc[1])) m[I(fc[0],fc[1])]=T.FLOWER;
    });
    if(inb2(cx+1,cy-1)) m[I(cx+1,cy-1)]=T.SIGN;
    var tObj={region:reg, world:wk, name:gymObj.town, x:cx, y:cy, hosp:{x:hx,y:hy}, gym:{x:gx,y:gy},
              gymType:gymObj.type, gymName:gymObj.gym, leaderName:gymObj.leader, badgeName:gymObj.badge};
    _towns.push(tObj);
    townByReg[reg]=tObj;
  };
  _wGyms.forEach(function(g){
    var p=townPos[g.biome];
    if(p) buildTown(p.x, p.y, g.biome, g);
  });
  /* 5.5) 建造无道馆风景城镇（如关都东部紫苑镇：小屋/花圃/路牌/纪念塔广场） */
  var _extraTowns=[];
  var extraByKey={};
  extraSpecs.forEach(function(et){
    var ex=et.x, ey=et.y;
    for(var tyE=ey-4;tyE<=ey+4;tyE++)for(var txE=ex-6;txE<=ex+6;txE++) if(inb2(txE,tyE)) m[I(txE,tyE)]=T.STREET;
    for(var stxE=ex-7;stxE<=ex+7;stxE++) if(inb2(stxE,ey)) m[I(stxE,ey)]=T.STREET;
    for(var styE=ey-5;styE<=ey+5;styE++) if(inb2(ex,styE)) m[I(ex,styE)]=T.STREET;
    for(var fyE=ey-5;fyE<=ey+5;fyE++)for(var fxE=ex-7;fxE<=ex+7;fxE++){
      if(!inb2(fxE,fyE)) continue;
      if(Math.abs(fxE-ex)===7||Math.abs(fyE-ey)===5){
        var isEGate=(Math.abs(fyE-ey)<=1&&Math.abs(fxE-ex)===7)||(Math.abs(fxE-ex)<=1&&Math.abs(fyE-ey)===5);
        if(isEGate){ m[I(fxE,fyE)]=T.STREET; }
        else{
          var isECorner=(Math.abs(fxE-ex)>=6&&Math.abs(fyE-ey)>=4);
          m[I(fxE,fyE)]=isECorner?T.TREE:T.FENCE;
        }
      }
      townMask[I(fxE,fyE)]=1;
    }
    [[ex-5,ey-3],[ex-4,ey-3],[ex-5,ey+2],[ex-4,ey+2],[ex+3,ey+2],[ex+4,ey+2]].forEach(function(hc){
      if(inb2(hc[0],hc[1])) m[I(hc[0],hc[1])]=T.HOUSE;
    });
    [[ex-5,ey-2],[ex-4,ey-2],[ex-5,ey+3],[ex-4,ey+3],[ex+3,ey+3],[ex+4,ey+3]].forEach(function(fc){
      if(inb2(fc[0],fc[1])) m[I(fc[0],fc[1])]=T.FLOWER;
    });
    if(et.tower){
      for(var tyT=ey-3;tyT<=ey-1;tyT++)for(var txT=ex+2;txT<=ex+5;txT++) if(inb2(txT,tyT)) m[I(txT,tyT)]=T.ROCKFLOOR;
      if(inb2(ex+3,ey-3)) m[I(ex+3,ey-3)]=T.HOUSE;
      if(inb2(ex+4,ey-3)) m[I(ex+4,ey-3)]=T.HOUSE;
    }
    if(inb2(ex-1,ey-1)) m[I(ex-1,ey-1)]=T.SIGN;
    var etObj={key:et.key, name:et.name, x:ex, y:ey, region:et.region};
    _extraTowns.push(etObj);
    extraByKey[et.key]=etObj;
  });
  /* 6) 建造本地区宝可梦联盟会场 */
  for(var ly2=lpy-2;ly2<=lpy+2;ly2++)for(var lx2=lpx-3;lx2<=lpx+3;lx2++) if(inb2(lx2,ly2)) m[I(lx2,ly2)]=T.STREET;
  for(var ly3=lpy-1;ly3<=lpy+1;ly3++)for(var lx3=lpx-2;lx3<=lpx+2;lx3++) if(inb2(lx3,ly3)) m[I(lx3,ly3)]=T.LEAGUE;
  m[I(lpx,lpy+3)]=T.STREET; m[I(lpx,lpy-3)]=T.STREET;
  var _league={x:lpx,y:lpy};
  /* 标记所有道馆城镇内部禁止野外道路穿插（仅留 3 格宽大门外缘） */
  _towns.forEach(function(t){
    for(var my=t.y-6;my<=t.y+6;my++)for(var mx=t.x-8;mx<=t.x+8;mx++){
      if(!inb2(mx,my)) continue;
      townMask[I(mx,my)]=1;
    }
  });
  for(var lmy=lpy-1;lmy<=lpy+1;lmy++)for(var lmx=lpx-2;lmx<=lpx+2;lmx++){
    if(inb2(lmx,lmy)) townMask[I(lmx,lmy)]=1;
  }
  return {
    wk:wk, rnd:rnd, geo:geo, th:th, m:m, _reg:_reg, _q:_q, _gates:_gates,
    inb2:inb2, I:I, inShape:inShape, spx:spx, spy:spy, lpx:lpx, lpy:lpy,
    _spawn:_spawn, _spawnTown:_spawnTown, _wGyms:_wGyms,
    landMask:landMask, mtnMask:mtnMask, distLand:distLand, townMask:townMask,
    _hosp:_hosp, _towns:_towns, townByReg:townByReg,
    _extraTowns:_extraTowns, extraByKey:extraByKey, _league:_league
  };
}
function genSector(worldKey){ return _genSectorRoadsAndPost(_genSectorTerrain(worldKey)); }
