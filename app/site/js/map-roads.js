"use strict";
function _genSectorRoadsAndPost(ctx){
  var wk=ctx.wk, rnd=ctx.rnd, geo=ctx.geo, th=ctx.th, m=ctx.m, _reg=ctx._reg, _q=ctx._q, _gates=ctx._gates;
  var inb2=ctx.inb2, I=ctx.I, inShape=ctx.inShape, spx=ctx.spx, spy=ctx.spy, lpx=ctx.lpx, lpy=ctx.lpy;
  var _spawn=ctx._spawn, _spawnTown=ctx._spawnTown, _wGyms=ctx._wGyms;
  var landMask=ctx.landMask, mtnMask=ctx.mtnMask, distLand=ctx.distLand, townMask=ctx.townMask;
  var _hosp=ctx._hosp, _towns=ctx._towns, townByReg=ctx.townByReg;
  var _extraTowns=ctx._extraTowns, extraByKey=ctx.extraByKey, _league=ctx._league;
  /* 7) Dial 16-桶加权最短路连通路桥网（陆上走自然曲线、跨海/河自动修木桥、绝不半途断路） */
  var rDist=new Int32Array(MW*MH);
  var rPrev=new Int32Array(MW*MH);
  var bList=[]; for(var bi=0;bi<16;bi++) bList.push([]);
  var bHead=new Int32Array(16);
  var routePath=function(x0,y0,x1,y1){
    if(!inb2(x0,y0)||!inb2(x1,y1)) return null;
    rDist.fill(0x3fffffff); rPrev.fill(-1);
    for(var b0=0;b0<16;b0++){ bList[b0].length=0; bHead[b0]=0; }
    var s0=I(x0,y0), goal=I(x1,y1), curD=0, inBk=1;
    rDist[s0]=0; rPrev[s0]=s0; bList[0].push(s0);
    while(inBk>0){
      var emp=0;
      while(bHead[curD&15]>=bList[curD&15].length && emp<16){ curD++; emp++; }
      if(emp>=16) break;
      var cur=bList[curD&15][bHead[curD&15]++];
      inBk--;
      if(curD>rDist[cur]) continue;
      if(cur===goal) break;
      var cx4=cur%MW, cy4=(cur-cx4)/MW;
      if(cx4+1<MW-1){
        var niR=cur+1;
        if(!townMask[niR]||niR===goal){
          var tvR=m[niR], wR=(tvR===T.PATH||tvR===T.STREET||tvR===T.BRIDGE)?1:((tvR===T.WATER||tvR===T.DEEP||tvR===T.LAVA)?14:((tvR===T.TREE||tvR===T.ROCK)?4:2));
          if(curD+wR<rDist[niR]){ rDist[niR]=curD+wR; rPrev[niR]=cur; bList[(curD+wR)&15].push(niR); inBk++; }
        }
      }
      if(cx4-1>=1){
        var niL=cur-1;
        if(!townMask[niL]||niL===goal){
          var tvL=m[niL], wL=(tvL===T.PATH||tvL===T.STREET||tvL===T.BRIDGE)?1:((tvL===T.WATER||tvL===T.DEEP||tvL===T.LAVA)?14:((tvL===T.TREE||tvL===T.ROCK)?4:2));
          if(curD+wL<rDist[niL]){ rDist[niL]=curD+wL; rPrev[niL]=cur; bList[(curD+wL)&15].push(niL); inBk++; }
        }
      }
      if(cy4+1<MH-1){
        var niD=cur+MW;
        if(!townMask[niD]||niD===goal){
          var tvD=m[niD], wD=(tvD===T.PATH||tvD===T.STREET||tvD===T.BRIDGE)?1:((tvD===T.WATER||tvD===T.DEEP||tvD===T.LAVA)?14:((tvD===T.TREE||tvD===T.ROCK)?4:2));
          if(curD+wD<rDist[niD]){ rDist[niD]=curD+wD; rPrev[niD]=cur; bList[(curD+wD)&15].push(niD); inBk++; }
        }
      }
      if(cy4-1>=1){
        var niU=cur-MW;
        if(!townMask[niU]||niU===goal){
          var tvU=m[niU], wU=(tvU===T.PATH||tvU===T.STREET||tvU===T.BRIDGE)?1:((tvU===T.WATER||tvU===T.DEEP||tvU===T.LAVA)?14:((tvU===T.TREE||tvU===T.ROCK)?4:2));
          if(curD+wU<rDist[niU]){ rDist[niU]=curD+wU; rPrev[niU]=cur; bList[(curD+wU)&15].push(niU); inBk++; }
        }
      }
    }
    if(rPrev[goal]===-1) return null;
    var path=[], c4=goal;
    while(c4!==rPrev[c4]){ path.push(c4); c4=rPrev[c4]; }
    path.push(c4);
    return path;
  };
  var nearHub=function(px,py){
    if(Math.abs(px-spx)<=10 && Math.abs(py-spy)<=8) return true;
    if(Math.abs(px-lpx)<=6 && Math.abs(py-lpy)<=5) return true;
    for(var ni2=0;ni2<_towns.length;ni2++){
      var nt=_towns[ni2];
      if(Math.abs(px-nt.x)<=11 && Math.abs(py-nt.y)<=9) return true;
    }
    for(var ni3=0;ni3<_extraTowns.length;ni3++){
      var net=_extraTowns[ni3];
      if(Math.abs(px-net.x)<=9 && Math.abs(py-net.y)<=7) return true;
    }
    return false;
  };
  var _paveCell=function(px,py){
    if(!inb2(px,py)) return false;
    var idxP=I(px,py);
    if(townMask[idxP]) return false;
    var v5=m[idxP];
    if(v5===T.HOSP||v5===T.GYM||v5===T.LEAGUE||v5===T.HOUSE||v5===T.FENCE||v5===T.SIGN||v5===T.WATERFALL) return false;
    if(!landMask[idxP] || v5===T.WATER || v5===T.DEEP || v5===T.LAVA) m[idxP]=T.BRIDGE;
    else m[idxP]=T.STREET;
    return true;
  };
  var _pave=function(idx){
    var px=idx%MW, py=(idx-px)/MW;
    if(!_paveCell(px,py)) return;
    if(!_paveCell(px+1,py)) _paveCell(px-1,py);
    if(m[I(px,py)]===T.BRIDGE) _paveCell(px,py+1);
  };
  var nudgeOut=function(x,y){
    if(!townMask[I(x,y)]) return {x:x, y:y};
    for(var rr=1;rr<=12;rr++){
      for(var dyN=-rr;dyN<=rr;dyN++)for(var dxN=-rr;dxN<=rr;dxN++){
        var nxN=x+dxN, nyN=y+dyN;
        if(inb2(nxN,nyN) && !townMask[I(nxN,nyN)]) return {x:nxN, y:nyN};
      }
    }
    return {x:x, y:y};
  };
  var resolvePt=function(spec, toward){
    if(typeof spec==="string"){
      if(spec==="spawn"){
        var dxs=toward.x-spx, dys=toward.y-spy;
        if(Math.abs(dxs)>=Math.abs(dys)){
          var sxS=dxs>=0?1:-1;
          return {x:spx+sxS*8, y:spy, door:[spx+sxS*7, spy]};
        }
        var syS=dys>=0?1:-1;
        return {x:spx, y:spy+syS*6, door:[spx, spy+syS*5]};
      }
      if(spec==="league"){
        var dxl=toward.x-lpx, dyl=toward.y-lpy;
        if(Math.abs(dxl)>=Math.abs(dyl)){
          var sxL=dxl>=0?1:-1;
          return {x:lpx+sxL*4, y:lpy, door:[lpx+sxL*3, lpy]};
        }
        var syL=dyl>=0?1:-1;
        return {x:lpx, y:lpy+syL*3, door:[lpx, lpy+syL*2]};
      }
      var tw=townByReg[spec];
      if(tw){
        if(!toward) return {x:tw.x, y:tw.y+7, door:[tw.x,tw.y+6]};
        var ddx=toward.x-tw.x, ddy=toward.y-tw.y;
        if(Math.abs(ddx)>=Math.abs(ddy)){
          var sgnX=ddx>=0?1:-1;
          return {x:tw.x+sgnX*9, y:tw.y, door:[tw.x+sgnX*8, tw.y]};
        }
        var sgnY=ddy>=0?1:-1;
        return {x:tw.x, y:tw.y+sgnY*7, door:[tw.x, tw.y+sgnY*6]};
      }
      var etw=extraByKey[spec];
      if(etw){
        if(!toward) return {x:etw.x, y:etw.y+6, door:[etw.x,etw.y+5]};
        var edx=toward.x-etw.x, edy=toward.y-etw.y;
        if(Math.abs(edx)>=Math.abs(edy)){
          var esx=edx>=0?1:-1;
          return {x:etw.x+esx*8, y:etw.y, door:[etw.x+esx*7, etw.y]};
        }
        var esy=edy>=0?1:-1;
        return {x:etw.x, y:etw.y+esy*6, door:[etw.x, etw.y+esy*5]};
      }
      return {x:spx, y:spy};
    }
    return nudgeOut(clamp(Math.round(spec[0]*MW),4,MW-5), clamp(Math.round(spec[1]*MH),4,MH-5));
  };
  var centerOfSpec=function(spec){
    if(typeof spec==="string"){
      if(spec==="spawn") return {x:spx, y:spy};
      if(spec==="league") return {x:lpx, y:lpy};
      var tw=townByReg[spec] || extraByKey[spec];
      return tw?{x:tw.x, y:tw.y}:{x:spx, y:spy};
    }
    return {x:clamp(Math.round(spec[0]*MW),4,MW-5), y:clamp(Math.round(spec[1]*MH),4,MH-5)};
  };
  (geo.routes||[]).forEach(function(rt){
    var nodes=[rt[0]].concat(rt[2]||[]).concat([rt[1]]);
    for(var ri=0;ri<nodes.length-1;ri++){
      var cA=centerOfSpec(nodes[ri]), cB=centerOfSpec(nodes[ri+1]);
      var pA=resolvePt(nodes[ri], cB), pB=resolvePt(nodes[ri+1], cA);
      if(pA.door && inb2(pA.door[0],pA.door[1])) m[I(pA.door[0],pA.door[1])]=T.STREET;
      if(pB.door && inb2(pB.door[0],pB.door[1])) m[I(pB.door[0],pB.door[1])]=T.STREET;
      var path=routePath(pA.x,pA.y,pB.x,pB.y);
      if(path) path.forEach(_pave);
    }
  });
  /* 7.5) 修通直达相邻地区边界关口/跨海大桥的通道 */
  _gates.forEach(function(g){
    var pA=resolvePt(g.anchor, {x:g.inX, y:g.inY});
    if(pA.door && inb2(pA.door[0],pA.door[1])) m[I(pA.door[0],pA.door[1])]=T.STREET;
    var gPath=routePath(pA.x,pA.y,g.inX,g.inY);
    if(gPath) gPath.forEach(_pave);
  });
  var carveGates=function(){
    var putCell=function(gx,gy,isSea){
      var idxG=I(gx,gy);
      if(!isSea) m[idxG]=T.STREET;
      else if(!landMask[idxG]||gx===0||gx===MW-1||gy===0||gy===MH-1||m[idxG]===T.WATER||m[idxG]===T.DEEP) m[idxG]=T.BRIDGE;
      else m[idxG]=T.STREET;
    };
    _gates.forEach(function(g){
      var isSea=(g.kind==="sea");
      if(g.side==="W" || g.side==="E"){
        var xStart=(g.side==="W")?0:(MW-4), xEnd=(g.side==="W")?3:(MW-1);
        for(var gx=xStart;gx<=xEnd;gx++){
          for(var dyG=-1;dyG<=1;dyG++){
            var gy=clamp(g.coord+dyG,1,MH-2);
            putCell(gx,gy,isSea);
          }
        }
        var sxSign=(g.side==="W")?3:(MW-4), sySign=clamp(g.coord-2,2,MH-3);
        if(!isSea && landMask[I(sxSign,sySign)]) m[I(sxSign,sySign)]=T.SIGN;
      }else{
        var yStart=(g.side==="N")?0:(MH-4), yEnd=(g.side==="N")?3:(MH-1);
        for(var gy=yStart;gy<=yEnd;gy++){
          for(var dxG=-1;dxG<=1;dxG++){
            var gx=clamp(g.coord+dxG,1,MW-2);
            putCell(gx,gy,isSea);
          }
        }
        var sySign2=(g.side==="N")?3:(MH-4), sxSign2=clamp(g.coord-2,2,MW-3);
        if(!isSea && landMask[I(sxSign2,sySign2)]) m[I(sxSign2,sySign2)]=T.SIGN;
      }
    });
  };
  carveGates();
  /* 8) 徒步 100% 可达性兜底校验（城镇/医院/道馆/联盟/附加城镇/相邻边界关口全部步行可达） */
  var BLOCK={};
  BLOCK[T.TREE]=1; BLOCK[T.WATER]=1; BLOCK[T.LAVA]=1; BLOCK[T.ROCK]=1; BLOCK[T.DEEP]=1; BLOCK[T.HOUSE]=1; BLOCK[T.FENCE]=1; BLOCK[T.WATERFALL]=1;
  var seen=new Uint8Array(MW*MH);
  var bfsSeen=function(){
    seen.fill(0);
    var s0=I(_spawn.x,_spawn.y), qh=0, qt=0;
    _q[qt++]=s0; seen[s0]=1;
    while(qh<qt){
      var cur=_q[qh++], cx2=cur%MW, cy2=(cur-cx2)/MW;
      if(cx2+1<MW){ var nR=cur+1; if(!seen[nR]&&!BLOCK[m[nR]]){ seen[nR]=1; _q[qt++]=nR; } }
      if(cx2-1>=0){ var nL=cur-1; if(!seen[nL]&&!BLOCK[m[nL]]){ seen[nL]=1; _q[qt++]=nL; } }
      if(cy2+1<MH){ var nD=cur+MW; if(!seen[nD]&&!BLOCK[m[nD]]){ seen[nD]=1; _q[qt++]=nD; } }
      if(cy2-1>=0){ var nU=cur-MW; if(!seen[nU]&&!BLOCK[m[nU]]){ seen[nU]=1; _q[qt++]=nU; } }
    }
  };
  bfsSeen();
  var fixMissing=false;
  _towns.forEach(function(t){
    if(!seen[I(t.x,t.y)] || !seen[I(t.hosp.x,t.hosp.y)] || !seen[I(t.gym.x,t.gym.y+2)]){
      m[I(t.x,t.y+6)]=T.STREET; m[I(t.x,t.y-6)]=T.STREET;
      var fbPath=routePath(t.x,t.y+7,_spawn.x,_spawn.y) || routePath(t.x,t.y-7,_spawn.x,_spawn.y);
      if(fbPath) fbPath.forEach(_pave);
      fixMissing=true;
    }
  });
  _extraTowns.forEach(function(et){
    if(!seen[I(et.x,et.y)]){
      m[I(et.x,et.y+5)]=T.STREET; m[I(et.x,et.y-5)]=T.STREET;
      var etPath=routePath(et.x,et.y+6,_spawn.x,_spawn.y) || routePath(et.x,et.y-6,_spawn.x,_spawn.y);
      if(etPath) etPath.forEach(_pave);
      fixMissing=true;
    }
  });
  if(!seen[I(_league.x,_league.y+2)] || !seen[I(_league.x,_league.y)]){
    var lgPath=routePath(_league.x,_league.y+3,_spawn.x,_spawn.y);
    if(lgPath) lgPath.forEach(_pave);
    fixMissing=true;
  }
  _gates.forEach(function(g){
    if(!seen[I(g.x,g.y)] || !seen[I(g.inX,g.inY)]){
      var gtPath=routePath(g.inX,g.inY,_spawn.x,_spawn.y);
      if(gtPath) gtPath.forEach(_pave);
      fixMissing=true;
    }
  });
  if(fixMissing){ carveGates(); bfsSeen(); }
  /* 8.3) 港湾木质 T 型码头（如枯叶港伸入内湾的长堤与横桥） */
  (geo.piers||[]).forEach(function(prSpec){
    var pxP=clamp(Math.round(prSpec.x*MW),6,MW-7);
    var py0=clamp(Math.round(prSpec.y0*MH),3,MH-6);
    var py1=clamp(Math.round(prSpec.y1*MH),py0+2,MH-3);
    var barH=prSpec.barHalf||4;
    for(var pyP=Math.max(2,py0-4);pyP<=py1;pyP++){
      for(var pxS=pxP;pxS<=pxP+1;pxS++){
        if(!inb2(pxS,pyP)) continue;
        var idxS=I(pxS,pyP);
        if(!landMask[idxS] || m[idxS]===T.WATER || m[idxS]===T.DEEP) m[idxS]=T.BRIDGE;
        else if(m[idxS]!==T.HOSP && m[idxS]!==T.GYM && m[idxS]!==T.HOUSE) m[idxS]=T.STREET;
      }
    }
    for(var pyB=py1-1;pyB<=py1;pyB++){
      for(var pxB=pxP-barH;pxB<=pxP+barH+1;pxB++){
        if(!inb2(pxB,pyB)) continue;
        var idxB=I(pxB,pyB);
        if(!landMask[idxB] || m[idxB]===T.WATER || m[idxB]===T.DEEP || pyB>=py1-1) m[idxB]=T.BRIDGE;
      }
    }
  });
  /* 8.5) 野外路边零星牧屋/海角小屋点缀（严格避开道路与城镇出入口） */
  var placedCottage=0;
  for(var _rc=0;_rc<80 && placedCottage<5;_rc++){
    var rxC=16+Math.floor(rnd()*(MW-32)), ryC=14+Math.floor(rnd()*(MH-28));
    if(!landMask[I(rxC,ryC)] || townMask[I(rxC,ryC)]) continue;
    if(Math.abs(rxC-spx)<=10&&Math.abs(ryC-spy)<=8) continue;
    if(Math.abs(rxC-lpx)<=8&&Math.abs(ryC-lpy)<=7) continue;
    var okSite=true;
    for(var oy=-2;oy<=2&&okSite;oy++)for(var ox=-2;ox<=3&&okSite;ox++){
      var tvC=m[I(rxC+ox,ryC+oy)];
      if(tvC===T.PATH||tvC===T.STREET||tvC===T.BRIDGE||tvC===T.WATER||tvC===T.DEEP||tvC===T.LAVA||tvC===T.HOSP||tvC===T.GYM||tvC===T.LEAGUE||tvC===T.HOUSE||tvC===T.FENCE||tvC===T.TREE||tvC===T.ROCK){
        okSite=false;
      }
    }
    if(okSite){
      m[I(rxC,ryC)]=T.HOUSE; m[I(rxC+1,ryC)]=T.HOUSE;
      m[I(rxC,ryC+1)]=T.FLOWER; m[I(rxC+1,ryC+1)]=T.SIGN;
      placedCottage++;
    }
  }
  /* 9) 外圈边界 + 9.5) 凿通跨区边界关口与跨海桥梁 + 医院与出生点再确认 */
  for(var bx2=0;bx2<MW;bx2++){
    m[I(bx2,0)]=landMask[I(bx2,1)]?(mtnMask[I(bx2,1)]?T.ROCK:T.TREE):T.DEEP;
    m[I(bx2,MH-1)]=landMask[I(bx2,MH-2)]?(mtnMask[I(bx2,MH-2)]?T.ROCK:T.TREE):T.DEEP;
  }
  for(var by2=0;by2<MH;by2++){
    m[I(0,by2)]=landMask[I(1,by2)]?(mtnMask[I(1,by2)]?T.ROCK:T.TREE):T.DEEP;
    m[I(MW-1,by2)]=landMask[I(MW-2,by2)]?(mtnMask[I(MW-2,by2)]?T.ROCK:T.TREE):T.DEEP;
  }
  carveGates();
  for(var _hdy=0;_hdy<=1;_hdy++)for(var _hdx=0;_hdx<=1;_hdx++) if(inb2(_hosp.x+_hdx,_hosp.y+_hdy)) m[I(_hosp.x+_hdx,_hosp.y+_hdy)]=T.HOSP;
  m[I(_spawn.x,_spawn.y)]=T.STREET;
  /* 9.8) 地下黑市（2×2 正面建筑）：选址在远离城镇的荒郊野岭，四周树/岩密林遮挡，仅南侧留 1 格宽幽僻小路连通主路网 */
  var _bm=null;
  var _bmBadTile=function(tv){
    return tv===T.STREET||tv===T.PATH||tv===T.BRIDGE||tv===T.HOSP||tv===T.GYM||tv===T.LEAGUE||tv===T.HOUSE||tv===T.WATER||tv===T.DEEP||tv===T.LAVA||tv===T.WATERFALL||tv===T.FENCE||tv===T.SIGN;
  };
  var _bmClear=function(bx,by,x0,x1,y0,y1,allowRoad){
    if(bx+x0<2||bx+x1>MW-3||by+y0<2||by+y1>MH-3) return false;
    for(var cy=by+y0;cy<=by+y1;cy++){
      for(var cx=bx+x0;cx<=bx+x1;cx++){
        var ci=I(cx,cy), cv=m[ci];
        if(!landMask[ci] || townMask[ci]) return false;
        if(allowRoad ? (cv===T.HOSP||cv===T.GYM||cv===T.LEAGUE||cv===T.HOUSE||cv===T.WATER||cv===T.DEEP||cv===T.LAVA||cv===T.WATERFALL) : _bmBadTile(cv)) return false;
      }
    }
    return true;
  };
  var _bmMinDist=function(bx,by){
    var cx=bx+0.5, cy=by+0.5;
    var md=Math.hypot(cx-spx, cy-spy);
    md=Math.min(md, Math.hypot(cx-lpx, cy-lpy));
    for(var i=0;i<_towns.length;i++) md=Math.min(md, Math.hypot(cx-_towns[i].x, cy-_towns[i].y));
    for(var j=0;j<_extraTowns.length;j++) md=Math.min(md, Math.hypot(cx-_extraTowns[j].x, cy-_extraTowns[j].y));
    return md;
  };
  var _bmOkTier=function(bx,by,tier){
    var minS=(tier===0)?28:(tier===1?22:12);
    var minT=(tier===0)?24:(tier===1?18:10);
    var minE=(tier===0)?22:(tier===1?16:8);
    if(Math.hypot(bx+0.5-spx, by+0.5-spy)<minS) return false;
    if(Math.hypot(bx+0.5-lpx, by+0.5-lpy)<minT) return false;
    for(var i=0;i<_towns.length;i++) if(Math.hypot(bx+0.5-_towns[i].x, by+0.5-_towns[i].y)<minT) return false;
    for(var j=0;j<_extraTowns.length;j++) if(Math.hypot(bx+0.5-_extraTowns[j].x, by+0.5-_extraTowns[j].y)<minE) return false;
    return (tier===0) ? _bmClear(bx,by,-3,4,-3,4,false) : _bmClear(bx,by,-2,3,-2,4,tier===2);
  };
  for(var _bmi=0;_bmi<360 && !_bm;_bmi++){
    var rbx=clamp(10+Math.floor(rnd()*(MW-22)), 8, MW-12);
    var rby=clamp(10+Math.floor(rnd()*(MH-22)), 8, MH-13);
    if(_bmOkTier(rbx,rby,0)) _bm={x:rbx, y:rby};
  }
  for(var _tier=0;_tier<=2 && !_bm;_tier++){
    var _bestScore=-1, _bestPt=null;
    for(var syB=8;syB<MH-12;syB+=3){
      for(var sxB=8;sxB<MW-12;sxB+=3){
        if(!_bmOkTier(sxB,syB,_tier)) continue;
        var scB=_bmMinDist(sxB,syB)+((sxB*37+syB*53)&3)*0.1;
        if(scB>_bestScore){ _bestScore=scB; _bestPt={x:sxB, y:syB}; }
      }
    }
    if(_bestPt) _bm=_bestPt;
  }
  if(!_bm){
    var _fb=nudgeOut(clamp(Math.round(MW*0.78),10,MW-10), clamp(Math.round(MH*0.78),10,MH-11));
    _bm={x:_fb.x, y:_fb.y};
  }
  var _bmReg=_reg[I(_bm.x,_bm.y)];
  var _bmCov=(_bmReg==="mine"||_bmReg==="volcano"||_bmReg==="desert")?T.ROCK:T.TREE;
  var _stampBM=function(){
    /* 外围一圈自然加密树/岩遮蔽带（保留南侧唯一 1 格宽引路格 (bx,by+4)） */
    for(var oyO=-3;oyO<=4;oyO++){
      for(var oxO=-3;oxO<=4;oxO++){
        if(oxO>=-2&&oxO<=3&&oyO>=-2&&oyO<=3) continue;
        if(oxO===0&&oyO===4) continue;
        var pxO=_bm.x+oxO, pyO=_bm.y+oyO;
        if(!inb2(pxO,pyO)) continue;
        var iO=I(pxO,pyO), vO=m[iO];
        if(townMask[iO] || _bmBadTile(vO)) continue;
        if(((pxO*17+pyO*31)&3)!==0) m[iO]=_bmCov;
      }
    }
    /* 内圈 2 格厚密闭围挡 + 2×2 黑市本体 + 2×1 门前落脚 + 唯一 1 格南口 */
    for(var oyB=-2;oyB<=3;oyB++){
      for(var oxB=-2;oxB<=3;oxB++){
        var pxB=_bm.x+oxB, pyB=_bm.y+oyB;
        if(!inb2(pxB,pyB)) continue;
        var isBldg=(oxB>=0&&oxB<=1&&oyB>=0&&oyB<=1);
        var isDoor=(oxB>=0&&oxB<=1&&oyB===2);
        var isGap =(oxB===0&&oyB===3);
        m[I(pxB,pyB)] = isBldg ? T.BLACKMARKET : ((isDoor||isGap) ? T.PATH : _bmCov);
      }
    }
  };
  _stampBM();
  var _bmEx=clamp(_bm.x,2,MW-3), _bmEy=clamp(_bm.y+4,2,MH-3);
  if(landMask[I(_bmEx,_bmEy)] && !townMask[I(_bmEx,_bmEy)] && m[I(_bmEx,_bmEy)]!==T.BRIDGE) m[I(_bmEx,_bmEy)]=T.PATH;
  bfsSeen();
  /* 若未连通，或让幽僻小路精准汇入最近主干道：封锁内圈避免寻路穿墙，仅铺单格宽窄路 */
  var _bmTarget={x:_spawn.x, y:_spawn.y}, _bmBestD=1e9;
  for(var ryB=2;ryB<MH-2;ryB++){
    for(var rxB=2;rxB<MW-2;rxB++){
      var riB=I(rxB,ryB);
      if(!seen[riB]) continue;
      if(rxB>=_bm.x-3&&rxB<=_bm.x+4&&ryB>=_bm.y-3&&ryB<=_bm.y+4) continue;
      var tvB=m[riB];
      if(tvB!==T.PATH && tvB!==T.STREET) continue;
      var dB=Math.hypot(rxB-_bmEx, ryB-_bmEy);
      if(dB<_bmBestD){ _bmBestD=dB; _bmTarget={x:rxB, y:ryB}; }
    }
  }
  if(_bmBestD>=1e8){
    for(var ryB2=2;ryB2<MH-2;ryB2+=2){
      for(var rxB2=2;rxB2<MW-2;rxB2+=2){
        var riB2=I(rxB2,ryB2);
        if(!seen[riB2]) continue;
        if(rxB2>=_bm.x-3&&rxB2<=_bm.x+4&&ryB2>=_bm.y-3&&ryB2<=_bm.y+4) continue;
        var dB2=Math.hypot(rxB2-_bmEx, ryB2-_bmEy);
        if(dB2<_bmBestD){ _bmBestD=dB2; _bmTarget={x:rxB2, y:ryB2}; }
      }
    }
  }
  var _bmMaskBak=[];
  for(var myB=-2;myB<=3;myB++)for(var mxB=-2;mxB<=3;mxB++){
    var mpx=_bm.x+mxB, mpy=_bm.y+myB;
    if(!inb2(mpx,mpy)) continue;
    var mpi=I(mpx,mpy);
    _bmMaskBak.push([mpi, townMask[mpi]]);
    townMask[mpi]=1;
  }
  var _bmPath=routePath(_bmEx,_bmEy,_bmTarget.x,_bmTarget.y) || routePath(_bmEx,_bmEy,_spawn.x,_spawn.y);
  for(var bi2=0;bi2<_bmMaskBak.length;bi2++) townMask[_bmMaskBak[bi2][0]]=_bmMaskBak[bi2][1];
  if(_bmPath){
    for(var pi2=0;pi2<_bmPath.length;pi2++){
      var idxT=_bmPath[pi2], pxT=idxT%MW, pyT=(idxT-pxT)/MW;
      if(pxT>=_bm.x-2&&pxT<=_bm.x+3&&pyT>=_bm.y-2&&pyT<=_bm.y+3) continue;
      if(townMask[idxT]) continue;
      var vt=m[idxT];
      if(vt===T.HOSP||vt===T.GYM||vt===T.LEAGUE||vt===T.HOUSE||vt===T.FENCE||vt===T.SIGN||vt===T.WATERFALL||vt===T.STREET) continue;
      m[idxT]=(!landMask[idxT]||vt===T.WATER||vt===T.DEEP||vt===T.LAVA)?T.BRIDGE:T.PATH;
    }
  }
  _stampBM();
  bfsSeen();
  /* 10) 构建推进路线等级与地标生态分区表（_area / _areas） */
  var _area=new Uint8Array(MW*MH);
  var _areas;
  if(wk==="kanto"){
    _areas=KANTO_AREAS;
    for(var ay=0;ay<MH;ay++){
      var any=ay/MH, aOff=ay*MW;
      for(var ax=0;ax<MW;ax++){
        var aIdx=aOff+ax, anx=ax/MW;
        var ai=landMask[aIdx]?1:0;
        for(var ki=2;ki<KANTO_AREAS.length;ki++){
          var ka=KANTO_AREAS[ki];
          if(!landMask[aIdx] && !(ka.shoreStamp && distLand[aIdx]<=3)) continue;
          for(var ksi=0;ksi<ka.shapes.length;ksi++){
            if(inShape(ka.shapes[ksi],anx,any)){ ai=ki; break; }
          }
        }
        _area[aIdx]=ai;
      }
    }
  }else{
    _areas=[];
    _areas.push({id:"spawn",name:_spawnTown.name+"郊野",lv:[2,8],desc:"初始镇周边温和草丛出没",featured:[],legendaries:[]});
    for(var tiA=0;tiA<_towns.length;tiA++){
      var twA=_towns[tiA], gSpec=_wGyms[tiA], aceLv=12+tiA*6;
      if(gSpec && gSpec.team && gSpec.team.length){
        var maxG=0;
        for(var gti=0;gti<gSpec.team.length;gti++) if(gSpec.team[gti][1]>maxG) maxG=gSpec.team[gti][1];
        if(maxG>0) aceLv=maxG;
      }
      var gLo=clamp(Math.max(3,aceLv-11),3,52);
      var gHi=clamp(Math.max(gLo+7,aceLv-1),gLo+6,62);
      _areas.push({id:"gym_"+tiA,name:twA.name+"周边",lv:[gLo,gHi],desc:twA.name+"周边生态小宠出没",featured:[],legendaries:(gHi>=30)?null:[]});
    }
    var _e4Arr=(WORLD_DATA[wk]&&WORLD_DATA[wk].e4)?WORLD_DATA[wk].e4:[];
    var e4Min=99, e4Max=50;
    for(var ei=0;ei<_e4Arr.length;ei++){
      var etm=_e4Arr[ei].team||[];
      for(var eti=0;eti<etm.length;eti++){
        if(etm[eti][1]<e4Min) e4Min=etm[eti][1];
        if(etm[eti][1]>e4Max) e4Max=etm[eti][1];
      }
    }
    if(e4Min>90) e4Min=50;
    var lgIdx=_areas.length;
    _areas.push({id:"league",name:(WORLD_DATA[wk]?WORLD_DATA[wk].leagueName:"联盟")+"通道",lv:[clamp(e4Min-8,42,58),clamp(e4Max-2,52,68)],desc:"联盟山道高阶与传说宝可梦出没",featured:[],legendaries:null});
    var ocIdx=_areas.length;
    _areas.push({id:"ocean",name:(WORLD_DATA[wk]?WORLD_DATA[wk].name:"地区")+"近海",lv:[20,44],desc:"海域水系小宠出没（需带水系宠下水）",featured:[],legendaries:null});
    var _tXs=[], _tYs=[];
    for(var bi3=0;bi3<_towns.length;bi3++){ _tXs.push(_towns[bi3].x); _tYs.push(_towns[bi3].y); }
    for(var ay2=0;ay2<MH;ay2++){
      var aOff2=ay2*MW, dsy=ay2-spy, dly=ay2-lpy;
      var dsy2=dsy*dsy, dly2=dly*dly;
      for(var ax2=0;ax2<MW;ax2++){
        var aIdx2=aOff2+ax2;
        if(!landMask[aIdx2]){ _area[aIdx2]=ocIdx; continue; }
        var dsx=ax2-spx;
        if(dsx*dsx+dsy2<=676){ _area[aIdx2]=0; continue; }
        var dlx=ax2-lpx;
        if(dlx*dlx+dly2<=576){ _area[aIdx2]=lgIdx; continue; }
        var bestI=1, bestD=0x3fffffff;
        for(var bi2=0;bi2<_tXs.length;bi2++){
          var bdx=ax2-_tXs[bi2], bdy=ay2-_tYs[bi2], bd=bdx*bdx+bdy*bdy;
          if(bd<bestD){ bestD=bd; bestI=bi2+1; }
        }
        _area[aIdx2]=bestI;
      }
    }
  }
  return {wk:wk, map:m, reg:_reg, area:_area, areas:_areas, towns:_towns, extraTowns:_extraTowns, spawn:_spawn, spawnTown:_spawnTown, hosp:_hosp, league:_league, blackMarket:_bm, gates:_gates};
}
function getSector(wk){
  var curSeed=(typeof S!=="undefined"&&S&&S.mapSeed)?S.mapSeed:202609;
  if(SECTOR_CACHE_SEED!==curSeed){ SECTOR_CACHE={}; SECTOR_CACHE_SEED=curSeed; }
  if(!SECTOR_CACHE[wk]) SECTOR_CACHE[wk]=genSector(wk);
  return SECTOR_CACHE[wk];
}
function prewarmNeighbors(wk){
  if(typeof window==="undefined" || typeof setTimeout!=="function") return;
  if(_PREWARM_TMR){ clearTimeout(_PREWARM_TMR); _PREWARM_TMR=null; }
  var gt=gatesOfWorld(wk), todo=[];
  for(var i=0;i<gt.length;i++){ if(!SECTOR_CACHE[gt[i].to] && todo.indexOf(gt[i].to)<0) todo.push(gt[i].to); }
  var step=function(){
    _PREWARM_TMR=null;
    if(!todo.length) return;
    var nxt=todo.shift();
    if(nxt && !SECTOR_CACHE[nxt]) getSector(nxt);
    if(todo.length) _PREWARM_TMR=setTimeout(step,300);
  };
  if(todo.length) _PREWARM_TMR=setTimeout(step,300);
}
function activateSector(wk, skipPrewarm){
  var key=(wk&&WORLD_DATA[wk])?wk:"kanto";
  var sec=getSector(key);
  map=sec.map; MAP_REG=sec.reg; MAP_AREA=sec.area; CUR_AREAS=sec.areas;
  TOWNS=sec.towns; EXTRA_TOWNS=sec.extraTowns; SPAWN=sec.spawn; SPAWN_TOWN=sec.spawnTown;
  HOSP=sec.hosp; LEAGUE_POS=sec.league; BLACKMARKET_POS=sec.blackMarket||null; CUR_GATES=sec.gates;
  _mmBase=null; _mmMapRef=null; _bigMmBase=null; _bigMmMapRef=null;
  if(typeof S!=="undefined" && S){ S.world=key; LEAGUE_IDX=curLeagueIdx(key); }
  if(!skipPrewarm) prewarmNeighbors(key);
  return sec;
}
function genMap(worldKey){
  var wk=(worldKey&&WORLD_DATA[worldKey])?worldKey:curWorldKey();
  return activateSector(wk).map;
}
/* v29c/v101：城镇范围判定 —— 道馆城镇与官方起始镇均属安全区 */
function inTownAt(x,y){
  for(var i=0;i<TOWNS.length;i++){
    var t=TOWNS[i];
    if(Math.abs(x-t.x)<=TOWN_HW && Math.abs(y-t.y)<=TOWN_HH) return t;
  }
  for(var j=0;j<EXTRA_TOWNS.length;j++){
    var et=EXTRA_TOWNS[j];
    if(Math.abs(x-et.x)<=7 && Math.abs(y-et.y)<=5) return et;
  }
  if(SPAWN_TOWN && Math.abs(x-SPAWN_TOWN.x)<=7 && Math.abs(y-SPAWN_TOWN.y)<=5) return SPAWN_TOWN;
  return null;
}
function tileAt(x,y){ if(x<0||y<0||x>=MW||y>=MH) return T.TREE; return map[y*MW+x]; }

