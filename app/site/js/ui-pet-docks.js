"use strict";
function openPetInfo(p){
  if(!p) return;
  var sp=byId(p.sp); if(!sp) return;
  ensureMoves(p);
  var isSh=!!p.shiny;
  $("petinfo-title").textContent="🔍 "+(isSh?"✨ ":"")+sp.name+" Lv."+p.lv;
  var body=$("petinfo-body"); body.textContent="";

  var head=document.createElement("div"); head.className="pi-hero"+(isSh?" shiny-hero":"");
  var face=document.createElement("div"); face.className="pi-ava"; face.textContent=sp.emoji; setAvatar(face,sp,"",isSh);
  var meta=document.createElement("div"); meta.className="pi-meta";
  var tr=document.createElement("div"); tr.className="pi-title-row";
  var nm=document.createElement("b"); nm.textContent=(isSh?"✨ ":"")+sp.name;
  var lvp=document.createElement("span"); lvp.className="pr-lv"; lvp.textContent="Lv."+p.lv;
  tr.appendChild(nm); tr.appendChild(lvp); tr.appendChild(makeSexPill(p.sex));
  if(S.lead===p.uid){
    var lp=document.createElement("span"); lp.className="pi-pill lead"; lp.textContent="⭐ 首发";
    tr.appendChild(lp);
  }
  if(isSh){
    var shp2=document.createElement("span"); shp2.className="pr-shiny"; shp2.textContent="✨ 闪光 +5%全能力";
    tr.appendChild(shp2);
  }
  if(p.shadow){
    var shp=document.createElement("span"); shp.className="pr-shadow"; shp.textContent="🕶️ 暗影 +15%攻";
    tr.appendChild(shp);
  }
  var bg=document.createElement("div"); bg.className="pi-badges";
  appendTypePills(bg, sp);
  var _nt=trOf(p.trait);
  var trp=document.createElement("span"); trp.className="pi-pill";
  trp.textContent=_nt.name+(_nt.up?(" · "+traitDesc(p.trait)):"");
  var rrp=document.createElement("span"); rrp.className="pi-pill"; rrp.textContent=RARITY_NAME[clamp(sp.rarity,0,2)];
  bg.appendChild(trp); if(sp.rarity>0) bg.appendChild(rrp);
  meta.appendChild(tr); meta.appendChild(bg);
  head.appendChild(face); head.appendChild(meta);
  body.appendChild(head);

  if(typeof ensureAbility==="function" && typeof abName==="function"){
    ensureAbility(p, true);
    var abBox=document.createElement("div"); abBox.className="pi-ab-box";
    var abH=document.createElement("div"); abH.className="pi-ab-head";
    var abLbl=document.createElement("b"); abLbl.textContent="✨ 特性";
    var abIsHa=abIsHidden(p);
    var abP=document.createElement("span"); abP.className="pi-ab-pill"+(abIsHa?" ha":"");
    abP.textContent=abName(p.ability)+(abIsHa?" · 梦特":"");
    abH.appendChild(abLbl); abH.appendChild(abP);
    var abD=document.createElement("div"); abD.className="pi-ab-desc"; abD.textContent=abDesc(p.ability);
    abBox.appendChild(abH); abBox.appendChild(abD);
    body.appendChild(abBox);
  }

  var mxHp=maxHpOf(p), hpR=clamp(p.hp/Math.max(1,mxHp),0,1);
  var needExp=expNeed(p.lv,sp), curExp=p.exp||0, expR=(p.lv>=100)?1:clamp(curExp/Math.max(1,needExp),0,1);
  var bars=document.createElement("div"); bars.className="pi-bars";
  var hpBox=document.createElement("div"); hpBox.className="pi-bar-card";
  hpBox.innerHTML='<div class="pi-bar-top"><span>❤️ 体力</span><b>'+p.hp+' / '+mxHp+'</b></div><div class="pi-bar-track"><i style="width:'+Math.round(hpR*100)+'%;background:'+(hpR<=0.25?'#e2554f':hpR<=0.55?'#efb135':'#49b665')+'"></i></div>';
  var expBox=document.createElement("div"); expBox.className="pi-bar-card";
  expBox.innerHTML='<div class="pi-bar-top"><span>✨ 经验</span><b>'+(p.lv>=100?'已满级':(curExp+' / '+needExp))+'</b></div><div class="pi-bar-track"><i style="width:'+Math.round(expR*100)+'%;background:#4f8fdd"></i></div>';
  bars.appendChild(hpBox); bars.appendChild(expBox);
  body.appendChild(bars);
  if(S.party.indexOf(p)>=0 && !B){
    var pBar=document.createElement("div"); pBar.className="pi-candy-bar";
    if(S.lead!==p.uid && p.hp>0){
      pBar.appendChild(miniBtn("⭐ 设为首发","gold",function(){
        S.lead=p.uid; save(); updateHUD(); draw(); openPetInfo(p);
        if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
        toast("⭐ 已设为首发");
      }));
    }
    pBar.appendChild(miniBtn("💊 快捷回血 🪙"+QUICK_HEAL_PRICE,"",function(){ quickHeal(p); }));
    if(S.party.length>1){
      pBar.appendChild(miniBtn("🏡 送入家园","gray",function(){
        var chk=canLeaveParty(p, null); if(!chk.ok){ toast(chk.msg); return; }
        var idx=S.party.indexOf(p); if(idx<0) return;
        S.party.splice(idx,1); putPetInHome(p);
        if(S.lead===p.uid) S.lead=pickFallbackLead();
        $("panel-petinfo").classList.add("hidden");
        save(); updateHUD(); draw();
        if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
        toast("🏡 已送入家园挂机");
      }));
    }
    body.appendChild(pBar);
  }

  var evoInf=nextEvoInfo(p), nlNode=nextLearnNodeOf(p);
  var growBox=document.createElement("div"); growBox.className="pi-grow";
  var gTags=document.createElement("div"); gTags.className="pi-grow-tags";
  var evoTag=document.createElement("span");
  if(evoInf){
    evoTag.className="pr-next evo";
    if(evoInf.branch){
      evoTag.textContent=evoInf.ready?("🌟 已满足 Lv."+evoInf.lv+" · 可选 "+evoInf.to.length+" 种分支进化"):("✨ Lv."+evoInf.lv+" 分支进化（"+evoInf.to.length+"种）");
    }else{
      var toSp1=byId(evoInf.to[0]);
      evoTag.textContent="✨ Lv."+evoInf.lv+" → "+(toSp1?toSp1.name:evoInf.to[0]);
    }
  }else{
    evoTag.className="pi-pill";
    evoTag.textContent="⭐ 已达最终形态";
  }
  gTags.appendChild(evoTag);
  var lrTag=document.createElement("span");
  lrTag.className=nlNode?"pr-next":"pi-pill";
  lrTag.textContent=nlNode?("📘 Lv."+nlNode+" 解锁新招"):"📘 已解锁全部技能池";
  gTags.appendChild(lrTag);
  growBox.appendChild(gTags);
  if(!B && evoInf && evoInf.branch && evoInf.ready && (S.party.indexOf(p)>=0 || S.box.indexOf(p)>=0)){
    growBox.appendChild(miniBtn("✨ 选择进化","gold",function(){ openBranchEvoDialog(p, true); }));
  }
  body.appendChild(growBox);

  if(!B && p.lv<100 && hasAnyCandy() && (S.party.indexOf(p)>=0 || S.box.indexOf(p)>=0)){
    var cBar=document.createElement("div"); cBar.className="pi-candy-bar";
    CANDY_IDS.forEach(function(cid){
      var cnt=(S.items&&S.items[cid])||0;
      if(cnt<=0) return;
      var cDef=itemDef(cid); if(!cDef) return;
      cBar.appendChild(miniBtn(cDef.ico+" "+cDef.name+"×"+cnt,"gold",function(){
        if(applyItemToPet(cid, p)){
          openPetInfo(p);
          renderSideDocks();
          if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
        }
      }));
    });
    body.appendChild(cBar);
  }

  if((S.party.indexOf(p)>=0 || S.box.indexOf(p)>=0) && !B){
    var hdSec=document.createElement("div"); hdSec.className="pi-sec-head";
    var curHd=heldDef(p.held);
    hdSec.innerHTML="<b>🎒 携带道具</b>";
    if(curHd){
      hdSec.appendChild(miniBtn(curHd.ico+" "+curHd.name+"（卸下）","gray",function(){
        S.held=S.held||{}; S.held[p.held]=(S.held[p.held]||0)+1;
        p.held=null; save(); openPetInfo(p);
        renderSideDocks();
        if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
      }));
    }
    body.appendChild(hdSec);
    var hdGrid=document.createElement("div"); hdGrid.className="pi-held-grid";
    var hasBagHd=false;
    HELD_KEYS.forEach(function(hk){
      var cnt=(S.held&&S.held[hk])||0;
      if(cnt<=0) return;
      hasBagHd=true;
      var hd=HELD_ITEMS[hk];
      var hb=miniBtn(hd.ico+" "+hd.name+"×"+cnt,"",function(){
        S.held=S.held||{};
        if((S.held[hk]||0)<=0) return;
        S.held[hk]--;
        if(p.held && HELD_ITEMS[p.held]) S.held[p.held]=(S.held[p.held]||0)+1;
        p.held=hk; save(); openPetInfo(p);
        renderSideDocks();
        if($("panel-home")&&!$("panel-home").classList.contains("hidden")) openHome();
        toast(hd.ico+" 已装备 "+hd.name);
      });
      hb.title=hd.desc;
      hdGrid.appendChild(hb);
    });
    if(!hasBagHd && !curHd){
      var nh=document.createElement("span"); nh.className="pi-pill"; nh.textContent="未携带（黑市/秘宝宝箱获取）";
      hdGrid.appendChild(nh);
    }
    body.appendChild(hdGrid);
  }
  if(S.box.indexOf(p)>=0 && !B){
    var rlRow=document.createElement("div"); rlRow.className="pi-candy-bar";
    if(S.party.length<PARTY_MAX){
      rlRow.appendChild(miniBtn("🎒 放回队伍","",function(){
        moveHomeToParty(p);
        if(S.party.indexOf(p)>=0) $("panel-petinfo").classList.add("hidden");
      }));
    }
    rlRow.appendChild(miniBtn("💊 快捷回血 🪙"+QUICK_HEAL_PRICE,"",function(){ quickHeal(p); }));
    rlRow.appendChild(miniBtn("🌿 放生","gray",function(){ $("panel-petinfo").classList.add("hidden"); releaseHomePet(p); }));
    body.appendChild(rlRow);
  }

  var statDefs=[
    {k:null, lbl:"HP", val:mxHp, base:hpBaseOf(sp), col:"#49b665"},
    {k:"a", lbl:"攻击", val:statValOf(sp,"a",p.lv,p.trait,p.shadow,isSh), base:statOf(sp,"a"), col:"#e77341"},
    {k:"d", lbl:"防御", val:statValOf(sp,"d",p.lv,p.trait,false,isSh), base:statOf(sp,"d"), col:"#4d9be6"},
    {k:"spa", lbl:"特攻", val:statValOf(sp,"spa",p.lv,p.trait,p.shadow,isSh), base:statOf(sp,"spa"), col:"#b66ce2"},
    {k:"spd", lbl:"特防", val:statValOf(sp,"spd",p.lv,p.trait,false,isSh), base:statOf(sp,"spd"), col:"#3fb39e"},
    {k:"s", lbl:"速度", val:statValOf(sp,"s",p.lv,p.trait,false,isSh), base:statOf(sp,"s"), col:"#e8b533"}
  ];
  var maxBarVal=Math.max(120, Math.max.apply(null, statDefs.map(function(x){return x.val;})));
  var stList=document.createElement("div"); stList.className="pi-stats";
  statDefs.forEach(function(sd){
    var row=document.createElement("div"); row.className="pi-stat-row";
    var lbl=document.createElement("span"); lbl.className="pi-stat-lbl";
    lbl.textContent=sd.lbl+" ";
    if(sd.k && _nt.up===sd.k){ var u=document.createElement("span"); u.className="up"; u.textContent="↑"; lbl.appendChild(u); }
    else if(sd.k && _nt.down===sd.k){ var d2=document.createElement("span"); d2.className="dn"; d2.textContent="↓"; lbl.appendChild(d2); }
    var val=document.createElement("span"); val.className="pi-stat-val"; val.textContent=String(sd.val);
    var trk=document.createElement("div"); trk.className="pi-stat-bar";
    var fill=document.createElement("i"); fill.style.width=clamp(Math.round(sd.val/maxBarVal*100),6,100)+"%"; fill.style.background=sd.col;
    trk.appendChild(fill);
    var bs=document.createElement("span"); bs.className="pi-stat-base"; bs.textContent="种 "+sd.base;
    row.appendChild(lbl); row.appendChild(val); row.appendChild(trk); row.appendChild(bs);
    stList.appendChild(row);
  });
  body.appendChild(stList);

  var mh=document.createElement("div"); mh.className="pi-sec-head";
  var mhb=document.createElement("b"); mhb.textContent="🎯 配招（"+movesOf(p).length+"/4）";
  mh.appendChild(mhb);
  if((S.party.indexOf(p)>=0 || S.box.indexOf(p)>=0) && !B){
    mh.appendChild(miniBtn("🔧 调整技能","",function(){ $("panel-petinfo").classList.add("hidden"); openSkillEditor(p); }));
  }
  body.appendChild(mh);

  var mg=document.createElement("div"); mg.className="pi-move-grid";
  var mvlist=movesOf(p);
  if(!mvlist.length){ var e2=document.createElement("p"); e2.className="dex-note"; e2.textContent="暂无技能"; mg.appendChild(e2); }
  mvlist.forEach(function(id){
    var now=(p.pp && p.pp[id]!==undefined) ? p.pp[id] : ppMaxOf(id);
    var c=makeMoveCard(id, now, !!(p.eggMove && id===p.eggMove));
    if(c) mg.appendChild(c);
  });
  body.appendChild(mg);
  $("panel-petinfo").classList.remove("hidden");
}
function petRowEl(p, acts, faintSuffix){
  var sp=byId(p.sp), isSh=!!p.shiny;
  var row=document.createElement("div"); row.className="pet-row"+(isSh?" shiny-row":"");
  var ico=document.createElement("span"); ico.className="ico"; ico.textContent=sp.emoji; setAvatar(ico, sp, "", isSh);
  if(S.lead===p.uid){
    var stDot=document.createElement("span"); stDot.className="star-dot"; stDot.textContent="⭐"; ico.appendChild(stDot);
  }
  var d=document.createElement("span"); d.className="desc";
  var top=document.createElement("div"); top.className="pr-top";
  var b=document.createElement("b"); b.textContent=(isSh?"✨ ":"")+sp.name;
  var lvp=document.createElement("span"); lvp.className="pr-lv"; lvp.textContent="Lv."+p.lv;
  top.appendChild(b); top.appendChild(lvp); top.appendChild(makeSexPill(p.sex));
  appendTypePills(top, sp);
  var trp=document.createElement("span"); trp.className="pr-trait"; trp.textContent=trOf(p.trait).name;
  top.appendChild(trp);
  if(p.held && HELD_ITEMS[p.held]){
    var hdp=document.createElement("span"); hdp.className="pr-held";
    hdp.textContent=HELD_ITEMS[p.held].ico+" "+HELD_ITEMS[p.held].name;
    top.appendChild(hdp);
  }
  if(isSh){
    var shP=document.createElement("span"); shP.className="pr-shiny"; shP.textContent="✨ 闪光";
    top.appendChild(shP);
  }
  if(p.shadow){
    var shB=document.createElement("span"); shB.className="pr-shadow"; shB.textContent="🕶️ 暗影";
    top.appendChild(shB);
  }
  if(p.hp<=0 && faintSuffix){
    var fp=document.createElement("span"); fp.className="pr-faint"; fp.textContent="濒倒"; top.appendChild(fp);
  }
  d.appendChild(top);
  var mxHp=maxHpOf(p), hpRatio=clamp(p.hp/Math.max(1,mxHp),0,1);
  var bars=document.createElement("div"); bars.className="pr-bars";
  var hpbar=document.createElement("div"); hpbar.className="pr-hpbar";
  var hpf=document.createElement("i"); hpf.className=hpBarCls(hpRatio); hpf.style.width=Math.round(hpRatio*100)+"%";
  hpbar.appendChild(hpf);
  var hpt=document.createElement("span"); hpt.className="pr-hptxt"; hpt.textContent=p.hp+"/"+mxHp;
  bars.appendChild(hpbar); bars.appendChild(hpt);
  d.appendChild(bars);
  var expRow=document.createElement("div"); expRow.className="pr-exp-row";
  var expBar=document.createElement("div"); expBar.className="pr-expbar";
  var needE=expNeed(p.lv,sp), curE=p.exp||0, expRatio=(p.lv>=100)?1:clamp(curE/Math.max(1,needE),0,1);
  var expFill=document.createElement("i"); expFill.style.width=Math.round(expRatio*100)+"%";
  expBar.appendChild(expFill);
  var expTxt=document.createElement("span"); expTxt.className="pr-exptxt";
  expTxt.textContent=(p.lv>=100)?"Lv.100 满级":("EXP "+curE+"/"+needE);
  expRow.appendChild(expBar); expRow.appendChild(expTxt);
  var _evoP=nextEvoInfo(p);
  if(_evoP){
    var _ep=document.createElement("span"); _ep.className="pr-next evo";
    _ep.textContent=(_evoP.ready&&_evoP.branch)?"🌟 可分支进化":("✨ Lv."+_evoP.lv+(_evoP.branch?" 分支进化":" 进化"));
    expRow.appendChild(_ep);
  }else{
    var _nlP=nextLearnNodeOf(p);
    if(_nlP){
      var _np=document.createElement("span"); _np.className="pr-next";
      _np.textContent="📘 Lv."+_nlP+" 学招";
      expRow.appendChild(_np);
    }
  }
  d.appendChild(expRow);
  var a=document.createElement("span"); a.className="acts";
  (acts||[]).forEach(function(x){ a.appendChild(x); });
  row.appendChild(ico); row.appendChild(d); row.appendChild(a);
  if(!acts||!acts.length) a.style.display="none";
  row.style.cursor="pointer";
  row.addEventListener("click",function(ev){
    if(ev.target && ev.target.closest && ev.target.closest(".acts")) return;
    openPetInfo(p);
  });
  return row;
}
function canLeaveParty(pet, incomingPet){
  if(!pet) return {ok:false, msg:"未找到目标伙伴"};
  var idx=S.party.indexOf(pet);
  if(idx<0) return {ok:true};
  if(!incomingPet && S.party.length<=1) return {ok:false, msg:"至少留 1 只随身！"};
  var remAlive=S.party.some(function(x){ return x!==pet && x.hp>0; });
  var incAlive=!!(incomingPet && incomingPet.hp>0);
  if(!remAlive && !incAlive) return {ok:false, msg:"队伍至少要保留 1 只存活的伙伴！"};
  if(typeof isWaterTile==="function" && S && S.pos && isWaterTile(tileAt(S.pos.x,S.pos.y))){
    var isW=function(q){ if(!q||q.hp<=0) return false; var sp=byId(q.sp); return !!(sp&&typesOf(sp).indexOf("water")>=0); };
    var remW=S.party.some(function(x){ return x!==pet && isW(x); });
    if(!remW && !isW(incomingPet)) return {ok:false, msg:"正在水上，至少要保留 1 只存活的水系伙伴！"};
  }
  return {ok:true};
}
function pickFallbackLead(){
  var alive=S.party.filter(function(x){ return x && x.hp>0; });
  return alive.length ? alive[0].uid : (S.party[0]?S.party[0].uid:null);
}
function miniBtn(text, cls, fn){
  var btn=document.createElement("button");
  btn.className="mini-btn"+(cls?" "+cls:"");
  btn.textContent=text;
  btn.addEventListener("click",fn);
  return btn;
}
function matchupOf(pet, foeSp){
  if(!pet || !foeSp) return null;
  var best=0, worst=9;
  movesOf(pet).forEach(function(id){
    var mv=MOVES[id];
    if(!mv || mv.cat==="变化") return;
    var e=eff(mv.type, foeSp);
    if(e>best) best=e;
    if(e<worst) worst=e;
  });
  if(best===0 && worst===9) return { txt:"· 没有攻击招", cls:"so-so", atk:1 };
  if(best>=2) return { txt:"✅ 克它 "+effText(best), cls:"good", atk:2 };
  if(best<1) return { txt:"⛔ 打不动 "+effText(best), cls:"bad", atk:0.5 };
  return { txt:"➖ 输出持平", cls:"so-so", atk:1 };
}
function threatOf(pet, foeSp){
  if(!pet || !foeSp) return null;
  var foeMoves = (B && B.foe) ? movesOf(B.foe) : [];
  var ownSp = byId(pet.sp);
  var worst=9, best=0;
  foeMoves.forEach(function(id){
    var mv=MOVES[id];
    if(!mv || mv.cat==="变化") return;
    var e=eff(mv.type, ownSp);
    if(e>best) best=e;
    if(e<worst) worst=e;
  });
  if(best===0 && worst===9) return null;
  if(best>=2) return { txt:"💀 它克你 "+effText(best), cls:"bad" };
  if(best<1) return { txt:"🛡 它打不动", cls:"good" };
  return null;
}
function openSwap(forced){
  if(!forced && B && selfPet()){
    var curP=selfPet(), curSp=leadSp();
    var isGhost=(curP&&curSp&&fighterTypes(curP,curSp).indexOf("ghost")>=0);
    if(!isGhost && (vsGet(curP,"trapped") || vsGet(curP,"trapT")>0 || vsGet(curP,"ingrain"))){
      toast("🔒 当前被束缚/扎根，无法主动换宠！");
      return;
    }
  }
  var _x=$("swap-close-x"); if(_x) _x.style.display=forced?"none":"";
  var list=$("swap-list"); list.textContent="";
  var cur=(B&&B.act)?B.act:S.lead;
  var spar=(B&&B.mode==="spar"&&SPB);
  if(spar){
    var ob=SPB.b;
    var rowB=petRowEl(ob,[ miniBtn(B.act===ob.uid?"出战中":"换上它",B.act===ob.uid?"gray":"gold",function(){ sparSwapToB(); }) ],true);
    if(B && B.esp){
      var _mu2=matchupOf(ob, B.esp);
      var _d2=rowB.querySelector(".desc");
      if(_d2 && _mu2){ var _t2=document.createElement("span"); _t2.className="matchup-tip"; _t2.innerHTML="<i class=\""+_mu2.cls+"\">"+_mu2.txt+"</i>"; _d2.appendChild(_t2); }
    }
    if(B.act===ob.uid||ob.hp<=0) rowB.querySelector(".mini-btn").disabled=true;
    var head=document.createElement("p"); head.className="dex-note";
    head.textContent="── 切磋对象 ──";
    list.appendChild(head); list.appendChild(rowB);
    var head2=document.createElement("p"); head2.className="dex-note";
    head2.textContent="── 你的替补 ──";
    list.appendChild(head2);
  }
  S.party.forEach(function(p){
    if(spar&&p.uid===SPB.b.uid) return;
    var row=petRowEl(p,[ miniBtn(cur===p.uid?"出战中":"上阵",cur===p.uid?"gray":"gold",function(){ switchTo(p.uid); }) ],true);
    /* v38：在血条下加一行「对当前对手」的克制/威胁提示 */
    var _foeSp = (B && B.esp) ? B.esp : null;
    var _mu = matchupOf(p, _foeSp), _th = threatOf(p, _foeSp);
    if(_foeSp && (_mu || _th)){
      var _d = row.querySelector(".desc");
      if(_d){
        var _tips=document.createElement("span"); _tips.className="matchup-tip";
        var _parts=[];
        if(_mu) _parts.push("<i class=\"" + _mu.cls + "\">" + _mu.txt + "</i>");
        if(_th && _th.txt) _parts.push("<i class=\"" + _th.cls + "\">" + _th.txt + "</i>");
        _tips.innerHTML = _parts.join("  ");
        _d.appendChild(_tips);
      }
    }
    if(cur===p.uid||p.hp<=0){ row.querySelector(".mini-btn").disabled=true; }
    list.appendChild(row);
  });
  var back=miniBtn(spar?"🏳️ 认输，结束切磋":"🏃 全部不要了，硬撤！","",function(){
    $("swap-panel").classList.add("hidden");
    if(B) B.busy=true;
    if(spar) endSpar(); else wipedRetreat();
  });
  back.style.cssText="width:100%;min-height:44px;margin-top:4px;";
  list.appendChild(back);
  $("swap-panel").classList.remove("hidden");
}
function sparSwapToB(){
  if(!B||!SPB) return;
  var b=SPB.b;
  if(b.hp<=0){ toast("它已经没力气了！"); return; }
  var oldP=selfPet();
  if(oldP && oldP!==b) clearVolatilesOnSwitch(oldP);
  ensureFighter(b);
  B.act=b.uid; B.sPP=b.pp; B.sSkip=false;
  var sp=byId(b.sp);
  $("swap-panel").classList.add("hidden");
  $("self-sprite").textContent=sp.emoji; setAvatar($("self-sprite"), sp, "", !!b.shiny);
  $("self-sprite").classList.toggle("shiny-sp", !!b.shiny);
  $("self-name").textContent=(b.shiny?"✨ ":"")+trOf(b.trait).name+"·"+sp.name+(b.sex?sexMeta(b.sex).sym:"")+" Lv."+b.lv;
  var st=$("self-type");
  st.textContent=typeText(sp);
  st.className=typeClass(sp);
  log((B._freeSwap?"接替上场——上吧，":"花掉一回合换人——上吧，")+sp.name+"！");
  renderMoveRow(); renderSwapRow(); refreshHP();
  if(B._freeSwap==="done"){ B._freeSwap=null; endPlayerAfterFoe(); }
  else{ B._freeSwap=null; enemyTurnSoon(); }
}
function switchTo(uid){
  var p=findPet(uid);
  if(!p){ return; }
  if(S.party.indexOf(p)<0){ toast("它在家园里，先去家园领出来！"); return; }
  if(p.hp<=0){ toast("它已经濒倒了，先送医院！"); return; }
  var oldPet=B?selfPet():null;
  var isFree=!!(B&&B._freeSwap);
  if(B){
    if(oldPet && oldPet!==p) clearVolatilesOnSwitch(oldPet);
    B.act=uid; B.sSkip=false;
  }else{ S.lead=uid; }
  $("swap-panel").classList.add("hidden");
  if(B){
    ensureFighter(p); initSt(p);
    B.sPP=(B.mode==="spar"&&SPB&&SPB.b&&SPB.b.uid===uid)?SPB.b.pp:p.pp;
    B.busy=false;
    $("self-sprite").textContent=byId(p.sp).emoji; setAvatar($("self-sprite"), byId(p.sp), "", !!p.shiny);
    $("self-sprite").classList.toggle("shiny-sp", !!p.shiny);
    $("self-name").textContent=(p.shiny?"✨ ":"")+trOf(p.trait).name+"·"+byId(p.sp).name+(p.sex?sexMeta(p.sex).sym:"")+" Lv."+p.lv;
    var st=$("self-type");
    st.textContent=typeText(byId(p.sp));
    st.className=typeClass(byId(p.sp));
    if(B.passSt){
      STAGE_KEYS.forEach(function(k){ p.st[k]=B.passSt.st[k]||0; });
      if(B.passSt.sub) vsSet(p,"sub",B.passSt.sub); else vsClear(p,"sub");
      if(B.passSt.aquaRing) vsSet(p,"aquaRing",true);
      if(B.passSt.ingrain) vsSet(p,"ingrain",true);
      B.passSt=null;
      log("🔄 接棒上场——"+byId(p.sp).name+" 继承了全部能力强化！");
    }else if(isFree){
      log("上吧，"+byId(p.sp).name+"！");
    }else{
      log("花掉一回合换人——上吧，"+byId(p.sp).name+"！");
    }
    var _hz=[]; fldEntry("me", p, _hz, true);
    if(typeof abOnEntry==="function") abOnEntry("me", p, B.foe, _hz);
    if(_hz.length) log(_hz.join("\n"));
    renderMoveRow(); renderSwapRow(); refreshHP();
    if(p.hp<=0){ B._freeSwap=null; onSelfFaint(); return; }
    if(B._freeSwap==="done"){ B._freeSwap=null; endPlayerAfterFoe(); }
    else{ B._freeSwap=null; enemyTurnSoon(); }
  }
  save(); updateHUD();
}

/* SECTION: HUD / party / dex / shop / hospital */
function syncHudOverlayLayout(){
  var hud=$("hud"), mm=$("minimap"), np=$("nav-pill"), stg=$("stage");
  var dp=$("dock-party"), db=$("dock-bag");
  if(!hud || !mm) return;
  var h=hud.offsetHeight||0;
  if(h<=0) return;
  var topPx=(hud.offsetTop||0)+h+8;
  mm.style.top=topPx+"px";
  var mmH=mm.offsetHeight||84;
  if(np){
    np.style.top=(topPx+mmH+6)+"px";
  }
  var stageH=(stg&&stg.clientHeight)||window.innerHeight||640;
  var leftTop=topPx+mmH+8;
  if(np && !np.classList.contains("hidden")){
    leftTop=Math.max(leftTop, (np.offsetTop||0)+(np.offsetHeight||28)+8);
  }
  if(dp){
    dp.style.top=leftTop+"px";
    dp.style.setProperty("--dock-max-h", Math.max(150, stageH-leftTop-48)+"px");
  }
  if(db){
    db.style.top=topPx+"px";
    db.style.setProperty("--dock-max-h", Math.max(150, stageH-topPx-48)+"px");
  }
}
function updateHUD(){
  if(!S) return;
  $("hud-coins").textContent=S.coins;
  if($("hud-tokens")) $("hud-tokens").textContent=S.tokens||0;
  if($("hud-repel-chip")){
    var rp=S.repelSteps||0;
    $("hud-repel-chip").classList.toggle("hidden", rp<=0);
    if($("hud-repel")) $("hud-repel").textContent=rp;
  }
  if($("hud-amulet-chip")){
    var am=S.amuletBattles||0;
    $("hud-amulet-chip").classList.toggle("hidden", am<=0);
    if($("hud-amulet")) $("hud-amulet").textContent=am;
  }
  if($("hud-exp-chip")){
    var ec=S.expCharmBattles||0;
    $("hud-exp-chip").classList.toggle("hidden", ec<=0);
    if($("hud-exp")) $("hud-exp").textContent=ec;
  }
  $("hud-b0").textContent=S.balls[0]||0;
  $("hud-b1").textContent=S.balls[1]||0;
  $("hud-b2").textContent=S.balls[2]||0;
  if($("hud-balls-total")){
    var bt=(S.balls[0]||0)+(S.balls[1]||0)+(S.balls[2]||0);
    $("hud-balls-total").textContent=bt;
    var bc=$("hud-balls-chip");
    if(bc) bc.title="精灵球 · 普通×"+(S.balls[0]||0)+" · 超级×"+(S.balls[1]||0)+" · 精英×"+(S.balls[2]||0);
  }
  $("hud-party").textContent=S.party.length+"/"+PARTY_MAX;
  var own=(typeof dexDiscoveredCount==="function")?dexDiscoveredCount():Object.keys(S.discovered).length;
  $("hud-dex").textContent=own+"/"+SPECIES.length;
  if($("btn-dex")){
    var _unc=(typeof unclaimedDexCount==="function")?unclaimedDexCount():0;
    $("btn-dex").textContent=_unc>0?("📖 图鉴 🎁"+_unc):"📖 图鉴";
  }
  if($("btn-home")){
    var _eggN=(typeof readyEggCount==="function")?readyEggCount():0;
    var _hpExp=(typeof totalHomePendingExp==="function")?totalHomePendingExp():0;
    $("btn-home").textContent=_eggN>0?"🏡 家园 🥚":(_hpExp>=50?"🏡 家园 ✨":"🏡 家园");
  }
  if($("hud-badges")) $("hud-badges").textContent=badgeCount()+"/"+BADGE_MAX;
  if($("btn-world")) $("btn-world").textContent="🗺️ "+curWorld().name;
  var sp=leadSp(), lPet=selfPet(), lSh=!!(lPet&&lPet.shiny), leadEl=$("hud-lead");
  if(leadEl){
    var wantId=sp?(String(sp.id)+(lSh?":s":"")):"";
    if(leadEl.dataset.spId!==wantId){
      leadEl.dataset.spId=wantId;
      leadEl.textContent="";
      if(sp){
        if(lSh) leadEl.appendChild(document.createTextNode("✨"));
        var url=avatarURL(sp);
        if(url){
          var im=document.createElement("img");
          im.className="pet-avatar"+(lSh?" shiny-art":"");
          if(lSh) im.style.setProperty("--sh-hue", shinyHueOf(sp.id)+"deg");
          im.src=url; im.alt=sp.name;
          im.addEventListener("error",function(){ if(im.parentNode===leadEl) leadEl.textContent=sp.name; });
          leadEl.appendChild(im);
        }else{
          leadEl.appendChild(document.createTextNode(sp.name));
        }
      }else{
        leadEl.textContent="—";
      }
    }
  }
  syncHudOverlayLayout();
  renderSideDocks();
  if(typeof updateStoryHudBadge==="function") updateStoryHudBadge();
}
var partyTab="pets";
var DOCK_OPEN={party:null,bag:null};
function syncDockDOM(which){
  var el=$(which==="party"?"dock-party":"dock-bag");
  if(!el) return;
  var isOpen=!!DOCK_OPEN[which];
  el.classList.toggle("collapsed", !isOpen);
  var chv=el.querySelector(".dock-chev");
  if(chv) chv.textContent=(which==="party")?(isOpen?"◀":"▶"):(isOpen?"▶":"◀");
}
function setSideDock(which, open, persist){
  DOCK_OPEN[which]=!!open;
  if(persist && typeof localStorage!=="undefined"){
    try{ localStorage.setItem("catchpet_dock_"+which, open?"1":"0"); }catch(_){}
  }
  if(open && window.innerWidth<=640){
    var other=(which==="party")?"bag":"party";
    DOCK_OPEN[other]=false;
    syncDockDOM(other);
  }
  syncDockDOM(which);
}
function initSideDocks(){
  var narrow=(window.innerWidth<=640);
  ["party","bag"].forEach(function(k){
    var open=!narrow;
    if(!narrow && typeof localStorage!=="undefined"){
      try{
        var v=localStorage.getItem("catchpet_dock_"+k);
        if(v==="0") open=false;
        else if(v==="1") open=true;
      }catch(_){}
    }
    DOCK_OPEN[k]=open;
    syncDockDOM(k);
  });
  if(initSideDocks._bound) return;
  initSideDocks._bound=true;
  if($("dock-party-toggle")) $("dock-party-toggle").addEventListener("click",function(e){ e.stopPropagation(); setSideDock("party", !DOCK_OPEN.party, true); });
  if($("dock-bag-toggle")) $("dock-bag-toggle").addEventListener("click",function(e){ e.stopPropagation(); setSideDock("bag", !DOCK_OPEN.bag, true); });
  if($("hud-party-chip")) $("hud-party-chip").addEventListener("click",function(){ setSideDock("party", !DOCK_OPEN.party, true); });
  ["dock-party","dock-bag"].forEach(function(id){
    var el=$(id); if(!el) return;
    ["pointerdown","mousedown","touchstart"].forEach(function(ev){
      el.addEventListener(ev,function(e){ e.stopPropagation(); });
    });
  });
}
function itemDef(id){
  for(var i=0;i<ITEMS_DEF.length;i++) if(ITEMS_DEF[i].id===id) return ITEMS_DEF[i];
  return null;
}
function totalBagCount(){
  var n=0;
  ITEMS_DEF.forEach(function(it){ n+=(S&&S.items&&S.items[it.id])||0; });
  return n;
}
function applyItemToPet(itemId, pet){
  var def=itemDef(itemId); if(!def||!pet) return false;
  S.items=S.items||{};
  if((S.items[itemId]||0)<=0){ toast("这个道具已经用完了"); return false; }
  var sp=byId(pet.sp);
  if(def.exp || itemId==="candy" || itemId==="dark_candy"){
    if(pet.lv>=100){ toast(sp.name+" 已经满级 100 级啦！"); return false; }
    var snap0=petStatSnap(pet), oldLv=pet.lv;
    S.items[itemId]--;
    if(def.exp){
      gainExp(pet, def.exp);
    }else{
      var step=itemId==="dark_candy"?5:1;
      levelUpPetBy(pet, step);
    }
    save(); updateHUD();
    var newSp=byId(pet.sp), diffTxt=(pet.lv>oldLv)?formatStatDiff(snap0, petStatSnap(pet)):"";
    if(pet.lv>oldLv){
      toast(def.ico+" "+newSp.name+"：Lv."+oldLv+" → Lv."+pet.lv+(diffTxt?("（"+diffTxt+"）"):""));
    }else{
      toast(def.ico+" "+newSp.name+" 经验 +"+def.exp+"（"+(pet.exp||0)+"/"+expNeed(pet.lv,newSp)+"）");
    }
    return true;
  }
  if(itemId==="ability_capsule" || itemId==="ability_patch"){
    return (typeof applyAbilityItem==="function") ? applyAbilityItem(itemId, pet) : false;
  }
  return false;
}
function openPetCandyPicker(p){
  if(!p) return;
  if(B){ toast("战斗中无法喂糖"); return; }
  if(!hasAnyCandy()){ toast("背包里还没有经验糖或神奇糖果，去商店看看吧！"); return; }
  var sp=byId(p.sp);
  $("item-use-title").textContent="🍬 喂糖升级 · "+(sp?sp.name:p.sp)+"（Lv."+p.lv+"）";
  var body=$("item-use-body"); body.textContent="";
  var need=expNeed(p.lv,sp), cur=p.exp||0;
  var head=document.createElement("p"); head.className="dex-note";
  head.textContent=(p.lv>=100)?"已达到 100 级上限":("当前经验 "+cur+" / "+need+"（升至 Lv."+(p.lv+1)+"）");
  body.appendChild(head);
  var anyShown=false;
  CANDY_IDS.forEach(function(cid){
    var cnt=(S.items&&S.items[cid])||0;
    if(cnt<=0) return;
    anyShown=true;
    var def=itemDef(cid); if(!def) return;
    var acts=[];
    var b1=miniBtn("用 1 个","gold",function(){
      if(applyItemToPet(cid, p)){
        renderSideDocks();
        if(p.lv<100 && hasAnyCandy()) openPetCandyPicker(p);
        else $("panel-item-use").classList.add("hidden");
      }
    });
    if(p.lv>=100) b1.disabled=true;
    acts.push(b1);
    if(cnt>=2 && p.lv<100){
      var nBatch=Math.min(5, cnt);
      var bN=miniBtn("连用 ×"+nBatch,"",function(){
        var used=0, lvStart=p.lv, snapStart=petStatSnap(p);
        for(var k=0;k<nBatch && p.lv<100 && ((S.items&&S.items[cid])||0)>0;k++){
          if(applyItemToPet(cid, p)) used++; else break;
          if(evoDlg || learnDlg || pendEvo.length || pendLearn.length) break;
        }
        if(used>0){
          var dTxt=(p.lv>lvStart)?formatStatDiff(snapStart, petStatSnap(p)):"";
          toast(def.ico+" 连用 ×"+used+"："+byId(p.sp).name+" Lv."+lvStart+"→Lv."+p.lv+(dTxt?("（"+dTxt+"）"):""));
        }
        renderSideDocks();
        if(p.lv<100 && hasAnyCandy()) openPetCandyPicker(p);
        else $("panel-item-use").classList.add("hidden");
      });
      acts.push(bN);
    }
    body.appendChild(makeShopCard(def.ico, def.name, def.desc, "余 "+cnt, acts));
  });
  if(!anyShown){
    $("panel-item-use").classList.add("hidden");
    return;
  }
  $("panel-item-use").classList.remove("hidden");
}
function openItemTarget(itemId, onDone){
  var def=itemDef(itemId); if(!def) return;
  if(!S.items || (S.items[itemId]||0)<=0){ toast("背包里没有 "+def.name); return; }
  $("item-use-title").textContent=def.ico+" "+def.name+"（余 "+(S.items[itemId]||0)+"）";
  var body=$("item-use-body"); body.textContent="";
  var all=S.party.concat(S.box);
  if(!all.length){
    var emp=document.createElement("p"); emp.className="dex-note"; emp.textContent="还没有任何宝可梦";
    body.appendChild(emp);
  }
  all.forEach(function(p){
    var isAbItem=(itemId==="ability_capsule" || itemId==="ability_patch");
    var abChk=isAbItem && typeof abItemCheck==="function" ? abItemCheck(itemId, p) : null;
    var btnTxt=abChk ? (abChk.ok ? abChk.label : abChk.msg) : (p.lv>=100?"已满级":("使用（Lv."+p.lv+"）"));
    var btn=miniBtn(btnTxt, (abChk && !abChk.ok)?"gray":"gold", function(){
      if(applyItemToPet(itemId, p)){
        if(typeof onDone==="function") onDone();
        if((S.items[itemId]||0)>0) openItemTarget(itemId, onDone);
        else $("panel-item-use").classList.add("hidden");
      }
    });
    if(isCandyItem(itemId) && p.lv>=100) btn.disabled=true;
    if(abChk && !abChk.ok) btn.disabled=true;
    body.appendChild(petRowEl(p, [btn], true));
  });
  $("panel-item-use").classList.remove("hidden");
}
