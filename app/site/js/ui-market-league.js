"use strict";
var TOKEN_PRIZES=[
  {kind:"pet", id:"pk-133", cost:300,  tag:"多线进化"},
  {kind:"pet", id:"pk-137", cost:400,  tag:"电子体"},
  {kind:"pet", id:"pk-447", cost:500,  tag:"波导"},
  {kind:"pet", id:"pk-570", cost:550,  tag:"幻觉"},
  {kind:"pet", id:"pk-143", cost:700,  tag:"高血坦克"},
  {kind:"pet", id:"pk-131", cost:700,  tag:"水冰双系"},
  {kind:"pet", id:"pk-637", cost:750,  tag:"特攻核心"},
  {kind:"pet", id:"pk-147", cost:800,  tag:"准神幼体"},
  {kind:"pet", id:"pk-246", cost:800,  tag:"准神幼体"},
  {kind:"pet", id:"pk-374", cost:800,  tag:"准神幼体"},
  {kind:"pet", id:"pk-885", cost:800,  tag:"准神幼体"},
  {kind:"pet", id:"kz-137", cost:1200, tag:"限定主力"},
  {kind:"item", id:"ability_patch", cost:500, tag:"解锁梦特"},
  {kind:"ball", idx:4,      cost:1500, tag:"100% 必中"}
];
function rollSlotSym(){
  var tot=0; SLOT_SYMS.forEach(function(x){ tot+=x.w; });
  var r=Math.random()*tot;
  for(var i=0;i<SLOT_SYMS.length;i++){ r-=SLOT_SYMS[i].w; if(r<=0) return SLOT_SYMS[i]; }
  return SLOT_SYMS[0];
}
function awardAdoptedPet(pet){
  S.discovered[pet.sp]=1;
  if(pet && pet.shiny) markShinyDex(pet.sp);
  var toBox=false;
  if(S.party.length<PARTY_MAX) S.party.push(pet);
  else{ putPetInHome(pet); toBox=true; }
  if(!selfPet()) S.lead=pet.uid;
  return toBox;
}
function adoptLvNow(){ return clamp(Math.round(topPartyLv()*0.8), 10, 35); }
var _slotTimers=[];
function clearSlotTimers(){
  while(_slotTimers.length) clearTimeout(_slotTimers.pop());
  slotBusy=false;
}
function spinSlotMachine(){
  if(slotBusy) return;
  if(S.coins<slotBet){ toast("金币不够，去战斗赚点金币吧！"); return; }
  S.coins-=slotBet;
  slotBusy=true;
  slotMsg="滚轮转动中…";
  var spinSaveRef=S, spinBet=slotBet;
  save(); updateHUD(); openShop();
  var r0=rollSlotSym(), r1=rollSlotSym(), r2=rollSlotSym();
  _slotTimers.push(setTimeout(function(){
    if(S!==spinSaveRef) return;
    slotReels[0]=r0.sym; beep(520,.05); renderShopSlotReels(1);
  }, 340));
  _slotTimers.push(setTimeout(function(){
    if(S!==spinSaveRef) return;
    slotReels[1]=r1.sym; beep(620,.05); renderShopSlotReels(2);
  }, 680));
  _slotTimers.push(setTimeout(function(){
    if(S!==spinSaveRef){ slotBusy=false; return; }
    slotReels[2]=r2.sym; slotBusy=false;
    var win=0, msg="";
    if(r0.sym===r1.sym && r1.sym===r2.sym){
      win=Math.round(spinBet*r0.mult);
      msg="🎉 三连 "+r0.sym+"！赢得 🎟️×"+win;
      jingle();
    }else if((r0.sym===r1.sym||r1.sym===r2.sym||r0.sym===r2.sym)){
      var pair=(r0.sym===r1.sym||r0.sym===r2.sym)?r0.sym:r1.sym;
      var hiPair=(pair==="7️⃣"||pair==="🐉"||pair==="⚡");
      win=hiPair?Math.round(spinBet*1.6):Math.round(spinBet*0.9);
      msg="✨ 双连 "+pair+"！获得 🎟️×"+win;
      beep(780,.08);
    }else{
      win=Math.max(5, Math.round(spinBet*0.25));
      msg="保底返还 🎟️×"+win+"，再来一局！";
      beep(320,.08);
    }
    S.tokens=(S.tokens||0)+win;
    slotMsg=msg;
    save(); updateHUD();
    if($("panel-shop")&&!$("panel-shop").classList.contains("hidden")) openShop();
    else toast(msg);
  }, 1020));
}
function renderShopSlotReels(fixedCount){
  for(var i=0;i<3;i++){
    var el=$("slot-r"+i); if(!el) continue;
    var spinning=slotBusy && i>=fixedCount;
    el.className="slot-reel"+(spinning?" spin":"");
    el.textContent=spinning?"🎲":slotReels[i];
  }
}
function makeShopCard(icoElOrTxt, title, sub, badgeTxt, acts){
  var card=document.createElement("div"); card.className="shop-card";
  var ic=document.createElement("span"); ic.className="ico";
  if(typeof icoElOrTxt==="string") ic.textContent=icoElOrTxt;
  else ic.appendChild(icoElOrTxt);
  var d=document.createElement("span"); d.className="desc";
  var top=document.createElement("div"); top.className="sc-top";
  var b=document.createElement("b"); b.textContent=title;
  top.appendChild(b);
  if(badgeTxt){ var tg=document.createElement("span"); tg.className="pr-lv"; tg.textContent=badgeTxt; top.appendChild(tg); }
  var sm=document.createElement("small"); sm.textContent=sub;
  d.appendChild(top); d.appendChild(sm);
  var ac=document.createElement("span"); ac.className="sc-acts";
  (acts||[]).forEach(function(btn){ ac.appendChild(btn); });
  card.appendChild(ic); card.appendChild(d); card.appendChild(ac);
  return card;
}
function openShop(){
  var body=$("shop-body"); body.textContent="";
  var tabs=document.createElement("div"); tabs.className="shop-tabs";
  [["balls","⚪ 精灵球"],["items","🧪 道具"],["slots","🎰 老虎机"],["tokens","🎟️ 兑奖屋"]].forEach(function(tb){
    var b=document.createElement("button");
    b.className="tab-btn"+(shopTab===tb[0]?" on":"");
    b.textContent=tb[1];
    b.addEventListener("click",function(){ if(slotBusy) return; shopTab=tb[0]; openShop(); });
    tabs.appendChild(b);
  });
  body.appendChild(tabs);

  if(shopTab==="balls"){
    BALLS.forEach(function(b,i){
      if(b.shopOnly) return;
      var cnt=S.balls[i]||0;
      var b1=document.createElement("button"); b1.className="buy-btn sm"; b1.textContent="🪙"+b.price;
      b1.disabled=(S.coins<b.price);
      b1.addEventListener("click",function(){
        if(S.coins<b.price){ toast("金币不够"); return; }
        S.coins-=b.price; S.balls[i]=(S.balls[i]||0)+1; save(); updateHUD(); openShop();
        toast("购入 "+b.name+" ×1");
      });
      var b5=document.createElement("button"); b5.className="buy-btn sm gold"; b5.textContent="×5 🪙"+(b.price*5);
      b5.disabled=(S.coins<b.price*5);
      b5.addEventListener("click",function(){
        if(S.coins<b.price*5){ toast("金币不够买 5 个"); return; }
        S.coins-=b.price*5; S.balls[i]=(S.balls[i]||0)+5; save(); updateHUD(); openShop();
        toast("购入 "+b.name+" ×5");
      });
      body.appendChild(makeShopCard(b.emoji, b.name, b.desc, "持有 "+cnt, [b1, b5]));
    });
  }else if(shopTab==="items"){
    ITEMS_DEF.forEach(function(it){
      if(it.shopOnly) return;
      var cnt=(S.items&&S.items[it.id])||0;
      var acts=[];
      var buy=document.createElement("button"); buy.className="buy-btn sm"; buy.textContent="🪙"+it.price;
      buy.disabled=(S.coins<it.price);
      buy.addEventListener("click",function(){
        if(S.coins<it.price){ toast("金币不够"); return; }
        S.coins-=it.price; S.items=S.items||{}; S.items[it.id]=(S.items[it.id]||0)+1;
        save(); updateHUD(); openShop();
        toast("购入 "+it.name+" ×1");
      });
      acts.push(buy);
      var buy5=document.createElement("button"); buy5.className="buy-btn sm gold"; buy5.textContent="×5 🪙"+(it.price*5);
      buy5.disabled=(S.coins<it.price*5);
      buy5.addEventListener("click",function(){
        if(S.coins<it.price*5){ toast("金币不够买 5 个"); return; }
        S.coins-=it.price*5; S.items=S.items||{}; S.items[it.id]=(S.items[it.id]||0)+5;
        save(); updateHUD(); openShop();
        toast("购入 "+it.name+" ×5");
      });
      acts.push(buy5);
      body.appendChild(makeShopCard(it.ico, it.name, it.desc, cnt?("持有 "+cnt):"", acts));
    });
  }else if(shopTab==="slots"){
    var box=document.createElement("div"); box.className="slot-box";
    var reels=document.createElement("div"); reels.className="slot-reels";
    for(var ri2=0;ri2<3;ri2++){
      var rl=document.createElement("div"); rl.className="slot-reel"+(slotBusy?" spin":""); rl.id="slot-r"+ri2;
      rl.textContent=slotBusy?"🎲":slotReels[ri2];
      reels.appendChild(rl);
    }
    var bets=document.createElement("div"); bets.className="slot-bets";
    [20, 100, 300].forEach(function(amt){
      var bb=document.createElement("button");
      bb.className="btn-sm"+(slotBet===amt?" on":"");
      bb.textContent="🪙 "+amt;
      bb.disabled=slotBusy;
      bb.addEventListener("click",function(){ slotBet=amt; openShop(); });
      bets.appendChild(bb);
    });
    var spinBtn=document.createElement("button");
    spinBtn.className="btn-big"; spinBtn.style.cssText="width:100%;padding:12px;font-size:17px;";
    spinBtn.textContent=slotBusy?"抽奖中…":("🎰 投 🪙"+slotBet+" 赢游戏币");
    spinBtn.disabled=slotBusy || S.coins<slotBet;
    spinBtn.addEventListener("click",spinSlotMachine);
    var resP=document.createElement("div"); resP.className="slot-res";
    resP.textContent=slotMsg || "投入金币赢取 🎟️ 游戏币兑换稀有伙伴";
    box.appendChild(reels); box.appendChild(bets); box.appendChild(spinBtn); box.appendChild(resP);
    body.appendChild(box);
    var odds=document.createElement("div"); odds.className="slot-odds";
    odds.innerHTML="<span>7️⃣×3 = ×25</span><span>🐉×3 = ×12</span><span>⚡×3 = ×8</span><span>⚪×3 = ×4</span><span>🍒×3 = ×2.5</span><span>双连高奖 ×1.6</span>";
    body.appendChild(odds);
  }else{
    TOKEN_PRIZES.forEach(function(pr){
      if(pr.kind==="ball"){
        var b=BALLS[pr.idx];
        var cnt=S.balls[pr.idx]||0;
        var btn=document.createElement("button"); btn.className="buy-btn sm gold"; btn.textContent="🎟️ "+pr.cost;
        btn.disabled=((S.tokens||0)<pr.cost);
        btn.addEventListener("click",function(){
          if((S.tokens||0)<pr.cost){ toast("🎟️ 游戏币不够，去老虎机赚一些吧！"); return; }
          S.tokens-=pr.cost; S.balls[pr.idx]=(S.balls[pr.idx]||0)+1;
          save(); updateHUD(); openShop();
          toast("🎯 兑换成功！获得 "+b.name);
        });
        body.appendChild(makeShopCard(b.emoji, b.name, b.desc, "持有 "+cnt, [btn]));
      }else if(pr.kind==="item"){
        var itd=itemDef(pr.id); if(!itd) return;
        var icnt=(S.items&&S.items[pr.id])||0;
        var ibtn=document.createElement("button"); ibtn.className="buy-btn sm gold"; ibtn.textContent="🎟️ "+pr.cost;
        ibtn.disabled=((S.tokens||0)<pr.cost);
        ibtn.addEventListener("click",function(){
          if((S.tokens||0)<pr.cost){ toast("🎟️ 游戏币不够，去老虎机赚一些吧！"); return; }
          S.tokens-=pr.cost; S.items=S.items||{}; S.items[pr.id]=(S.items[pr.id]||0)+1;
          save(); updateHUD(); openShop();
          toast(itd.ico+" 兑换成功！获得 "+itd.name);
        });
        body.appendChild(makeShopCard(itd.ico, itd.name, itd.desc, icnt?("持有 "+icnt):pr.tag, [ibtn]));
      }else{
        var sp=byId(pr.id); if(!sp) return;
        var av=document.createElement("span"); av.textContent=sp.emoji; setAvatar(av, sp);
        var btn2=document.createElement("button"); btn2.className="buy-btn sm gold"; btn2.textContent="🎟️ "+pr.cost;
        btn2.disabled=((S.tokens||0)<pr.cost);
        btn2.addEventListener("click",function(){
          if((S.tokens||0)<pr.cost){ toast("🎟️ 游戏币不够，去老虎机赚一些吧！"); return; }
          S.tokens-=pr.cost;
          var pet=newPet(sp.id); pet.lv=adoptLvNow(); pet.hp=maxHpOf(pet); ensureMoves(pet);
          var toBox=awardAdoptedPet(pet);
          runEvoCheck();
          jingle(); save(); updateHUD(); openShop();
          toast((toBox?"🏡 队伍已满，":"🎉 ")+sp.name+" Lv."+pet.lv+(toBox?" 已送入家园挂机！":" 加入队伍！"));
        });
        body.appendChild(makeShopCard(av, sp.name, typeText(sp)+" · Lv."+adoptLvNow(), pr.tag, [btn2]));
      }
    });
  }
  $("shop-coins").textContent="（🪙 "+S.coins+" · 🎟️ "+(S.tokens||0)+"）";
  $("panel-shop").classList.remove("hidden");
}
function shopRow(ico,name,desc,priceText,onBuy){
  var btn=document.createElement("button"); btn.className="buy-btn sm"; btn.textContent=priceText;
  btn.addEventListener("click",onBuy);
  return makeShopCard(ico,name,desc,"",[btn]);
}
/* ══ 地下黑市（当前地区限定 · 最高准神 · 暗影改造 +15%攻/特攻 + 跨界禁招）══ */
var BM_ATK_MOVES=["mv226","mv216","mv124","mv375"];
var BM_SPA_MOVES=["mv392","mv1058-2","mv109","mv317","mv315"];
function bstOf(sp){
  return hpBaseOf(sp)+statOf(sp,"a")+statOf(sp,"d")+statOf(sp,"spa")+statOf(sp,"spd")+statOf(sp,"s");
}
function blackMarketPool(wk){
  var key=wk||curWorldKey();
  var native=SPECIES.filter(function(sp){ return !sp.varOf && sp.rarity<2 && speciesWorld(sp)===key; });
  var pseudoChild={};
  Object.keys(EVO).forEach(function(fromId){
    var ev=EVO[fromId]; if(!ev) return;
    var tos=Array.isArray(ev.to)?ev.to:[ev.to];
    tos.forEach(function(tid){
      var tsp=byId(tid);
      if(tsp && bstOf(tsp)>=580) pseudoChild[fromId]=1;
    });
  });
  var hi=native.filter(function(sp){ return bstOf(sp)>=470 || !!pseudoChild[sp.id]; });
  if(hi.length>=6) return hi;
  native.sort(function(a,b){ return bstOf(b)-bstOf(a); });
  return native.slice(0, Math.min(18, native.length));
}
function rollBlackMarketStock(wk){
  var key=wk||curWorldKey();
  var pool=blackMarketPool(key).slice();
  var picked=[];
  for(var i=0;i<3 && pool.length;i++){
    var idx=ri(0, pool.length-1);
    var sp=pool.splice(idx,1)[0];
    var bst=bstOf(sp);
    var mPool=(statOf(sp,"a")>=statOf(sp,"spa"))?BM_ATK_MOVES:BM_SPA_MOVES;
    var mvId=mPool[ri(0,mPool.length-1)];
    if(!MOVES[mvId]) mvId="mv226";
    var lv=clamp(Math.max(12, Math.round(topPartyLv()*0.9)), 12, 48);
    var price=Math.max(480, Math.min(1450, Math.round((bst*1.85)/10)*10));
    picked.push({spId:sp.id, lv:lv, mvId:mvId, trait:randTrait(), price:price, sold:false});
  }
  S.bmStock=S.bmStock||{};
  S.bmStock[key]={steps:S.steps||0, offers:picked};
  return S.bmStock[key];
}
function ensureBlackMarketStock(wk){
  var key=wk||curWorldKey();
  S.bmStock=S.bmStock||{};
  var cur=S.bmStock[key];
  if(!cur || !Array.isArray(cur.offers) || !cur.offers.length || ((S.steps||0)-(cur.steps||0)>=120)){
    var rolled=rollBlackMarketStock(key);
    if(typeof save==="function") save();
    return rolled;
  }
  return cur;
}
function openBlackMarket(){
  if(B){ toast("正在战斗中，无法进入黑市！"); return; }
  var wk=curWorldKey(), wName=curWorld().name;
  var stock=ensureBlackMarketStock(wk);
  var body=$("bm-body"); body.textContent="";
  var headBar=document.createElement("div"); headBar.className="pi-sec-head";
  headBar.innerHTML='<b>🕶️ '+wName+'地下黑市（最高准神）</b>';
  var refBtn=miniBtn("🎲 换货 🪙100","gold",function(){
    if(S.coins<100){ toast("金币不够 🪙100"); return; }
    S.coins-=100; rollBlackMarketStock(wk); save(); updateHUD(); openBlackMarket();
    toast("🕶️ 黑市已暗中更换新货");
  });
  headBar.appendChild(refBtn);
  body.appendChild(headBar);

  stock.offers.forEach(function(off){
    var sp=byId(off.spId); if(!sp) return;
    var mv=MOVES[off.mvId];
    var av=document.createElement("span"); av.textContent=sp.emoji; setAvatar(av, sp);
    var btn=document.createElement("button"); btn.className="buy-btn sm gold";
    btn.textContent=off.sold?"已售出":("🪙 "+off.price);
    btn.disabled=off.sold || S.coins<off.price;
    btn.addEventListener("click",function(){
      if(off.sold) return;
      if(S.coins<off.price){ toast("金币不够 🪙"+off.price); return; }
      S.coins-=off.price; off.sold=true;
      var pet=newPet(sp.id);
      if(typeof rollAbilityForSpecies==="function"){
        var bAb=rollAbilityForSpecies(sp.id,{haRate:0.35});
        pet.ability=bAb.ability; pet.abSlot=bAb.abSlot;
      }
      pet.lv=off.lv; pet.trait=off.trait; pet.shadow=1;
      pet.hp=maxHpOf(pet);
      ensureMoves(pet);
      if(mv && pet.moves.indexOf(off.mvId)<0){
        if(pet.moves.length>=SKILL_SLOTS) pet.moves[0]=off.mvId;
        else pet.moves.unshift(off.mvId);
      }
      pet.pp=null; syncPP(pet); healPP(pet);
      var toBox=awardAdoptedPet(pet);
      runEvoCheck();
      jingle(); save(); updateHUD(); openBlackMarket();
      toast((toBox?"🏡 队伍已满，":"🕶️ 成交！暗影 ")+sp.name+"（"+(mv?mv.name:"禁招")+"）"+(toBox?"送入家园挂机":"入队"));
    });
    var sub=typeText(sp)+" · "+trOf(off.trait).name+" · 禁招「"+(mv?mv.name:"秘技")+"」· +15%物/特攻";
    body.appendChild(makeShopCard(av, sp.name+" Lv."+off.lv, sub, "暗影", [btn]));
  });

  var sec=document.createElement("div"); sec.className="pi-sec-head"; sec.style.marginTop="10px";
  sec.innerHTML="<b>☠️ 违禁品</b>";
  body.appendChild(sec);
  var bb=BALLS[5];
  var bbBtn=document.createElement("button"); bbBtn.className="buy-btn sm gold"; bbBtn.textContent="🪙 "+bb.price;
  bbBtn.disabled=S.coins<bb.price;
  bbBtn.addEventListener("click",function(){
    if(S.coins<bb.price){ toast("金币不够"); return; }
    S.coins-=bb.price; S.balls[5]=(S.balls[5]||0)+1; save(); updateHUD(); openBlackMarket();
    toast("💣 购入 山寨大师球 ×1");
  });
  body.appendChild(makeShopCard(bb.emoji, bb.name, bb.desc, "持有 "+(S.balls[5]||0), [bbBtn]));

  var dc=itemDef("dark_candy");
  var dcActs=[];
  var dcBuy=document.createElement("button"); dcBuy.className="buy-btn sm gold"; dcBuy.textContent="🪙 "+dc.price;
  dcBuy.disabled=S.coins<dc.price;
  dcBuy.addEventListener("click",function(){
    if(S.coins<dc.price){ toast("金币不够"); return; }
    S.coins-=dc.price; S.items=S.items||{}; S.items[dc.id]=(S.items[dc.id]||0)+1; save(); updateHUD(); openBlackMarket();
    toast("😈 购入 "+dc.name+" ×1");
  });
  dcActs.push(dcBuy);
  var dcCnt=(S.items&&S.items[dc.id])||0;
  if(dcCnt>0){
    var dcUse=document.createElement("button"); dcUse.className="buy-btn sm"; dcUse.textContent="使用";
    dcUse.addEventListener("click",function(){ useItemNow(dc.id, openBlackMarket); });
    dcActs.push(dcUse);
  }
  body.appendChild(makeShopCard(dc.ico, dc.name, dc.desc, dcCnt?("持有 "+dcCnt):"", dcActs));

  var ap=itemDef("ability_patch");
  if(ap){
    var apActs=[];
    var apBuy=document.createElement("button"); apBuy.className="buy-btn sm gold"; apBuy.textContent="🪙 "+ap.price;
    apBuy.disabled=S.coins<ap.price;
    apBuy.addEventListener("click",function(){
      if(S.coins<ap.price){ toast("金币不够"); return; }
      S.coins-=ap.price; S.items=S.items||{}; S.items[ap.id]=(S.items[ap.id]||0)+1; save(); updateHUD(); openBlackMarket();
      toast(ap.ico+" 购入 "+ap.name+" ×1");
    });
    apActs.push(apBuy);
    var apCnt=(S.items&&S.items[ap.id])||0;
    if(apCnt>0){
      var apUse=document.createElement("button"); apUse.className="buy-btn sm"; apUse.textContent="使用";
      apUse.addEventListener("click",function(){ useItemNow(ap.id, openBlackMarket); });
      apActs.push(apUse);
    }
    body.appendChild(makeShopCard(ap.ico, ap.name, ap.desc, apCnt?("持有 "+apCnt):"", apActs));
  }

  var hSec=document.createElement("div"); hSec.className="pi-sec-head"; hSec.style.marginTop="10px";
  hSec.innerHTML="<b>🎒 稀有携带物</b>";
  body.appendChild(hSec);
  HELD_KEYS.forEach(function(hk){
    var hd=HELD_ITEMS[hk], ownedCnt=(S.held&&S.held[hk])||0;
    var hb=document.createElement("button"); hb.className="buy-btn sm gold"; hb.textContent="🪙 "+hd.price;
    hb.disabled=S.coins<hd.price;
    hb.addEventListener("click",function(){
      if(S.coins<hd.price){ toast("金币不够"); return; }
      S.coins-=hd.price; S.held=S.held||{}; S.held[hk]=(S.held[hk]||0)+1; save(); updateHUD(); openBlackMarket();
      toast(hd.ico+" 购入 "+hd.name+" ×1");
    });
    body.appendChild(makeShopCard(hd.ico, hd.name, hd.desc, ownedCnt?("背包 "+ownedCnt):"", [hb]));
  });
  if($("bm-coins")) $("bm-coins").textContent="（🪙 "+S.coins+"）";
  $("panel-blackmarket").classList.remove("hidden");
}
/* v1.2.13：医院已与家园切割，仅保留治疗功能 */
/* ══ v19 道馆 / 联盟 ══ */
function gymAt(x,y){
  for(var i=0;i<TOWNS.length;i++){ var t=TOWNS[i];
    if(Math.abs(x-t.gym.x)<=1 && Math.abs(y-t.gym.y)<=1) return t; }
  return null;
}
function badgeCount(wKey){
  if(!S) return 0;
  var wk=wKey||curWorldKey();
  var wd=WORLD_DATA[wk];
  if(!wd||!wd.gyms) return (S.badges||[]).length;
  var c=0;
  wd.gyms.forEach(function(g){ if(hasBadge(wk, g.biome)) c++; });
  return c;
}
function openGym(t){
  var tn=(typeof TYPE_NAME!=="undefined" && TYPE_NAME[t.gymType]) ? TYPE_NAME[t.gymType] : t.gymType;
  var wk=curWorldKey(), w=curWorld();
  var reg=gymRegion(t);
  var capLv=(LV_RANGE[reg]||[1,25])[1];
  var have=hasBadge(wk, reg);
  var n=clamp(S.party.length,1,PARTY_MAX);
  $("gym-title").textContent="🏛️ "+t.gymName;
  $("gym-emoji").textContent="🏛️";
  $("gym-name").textContent=t.gymName;
  $("gym-sub").textContent=t.name+" · "+tn+"系 · 馆主 "+t.leaderName;
  /* v44/v99：显示当前地区馆主真实的官方等级区间 */
  var _rg=worldGymOf(wk, reg);
  var _gCnt=(_rg&&_rg.team&&_rg.team.length)?_rg.team.length:n;
  var _lvs=(_rg&&_rg.team)?_rg.team.map(function(x){ return x[1]||capLv; }):[capLv];
  var _lvTxt=(_lvs.length>1)?("Lv."+Math.min.apply(null,_lvs)+"~"+Math.max.apply(null,_lvs)):("Lv."+_lvs[0]);
  $("gym-note").textContent="馆主 "+t.leaderName+" 的伙伴清一色 "+tn+"系，等级 "+_lvTxt+"（"+w.name+"官方配置，共 "+_gCnt+" 只）。\n"
    +"挑战规则：全部打赢就能拿到徽章。\n"
    +(have ? "（这枚徽章你已经拿到了，可以再来练练手）" : "（目前"+w.name+"徽章 "+badgeCount(wk)+"/"+BADGE_MAX+"）");
  var ok=$("gym-ok"); if(ok){ ok.textContent = have ? "⚔️ 再打一场" : "⚔️ 挑战馆主"; ok.onclick=null; }
  if($("gym-tower")) $("gym-tower").classList.add("hidden");
  gymPending=t;
  $("panel-gym").classList.remove("hidden");
}
function beginTowerBattle(floor){
  if(B){ toast("战斗中无法进入对战塔"); return; }
  if(!S.party.length || !alivePets().length){ toast("全队倒下或没有伙伴，先去医院！"); return; }
  var fl=Math.max(1, floor||S.towerFloor||1);
  var lv=clamp(48 + fl*2, 50, 100);
  var legs=SPECIES.filter(function(s){ return !s.varOf && s.rarity===2 && bstOf(s)>=540; });
  var hi=SPECIES.filter(function(s){ return !s.varOf && s.rarity<2 && bstOf(s)>=480; });
  if(!hi.length) hi=SPECIES.filter(function(s){ return !s.varOf; });
  var team=[];
  for(var i=0;i<3;i++){
    var pool=(i===2 && fl%5===0 && legs.length)?legs:hi;
    var sp=pool[ri(0,pool.length-1)];
    var f=initFighter(sp, lv, null, "对战塔");
    f.hp=maxHpOf(f); f.exp=0;
    if(fl>=4 && i===2) f.held=HELD_KEYS[(fl+i)%4];
    team.push(f);
  }
  TB={t:{id:"tower-"+fl, name:"对战塔 第"+fl+"层守卫", emoji:"🗼", team:team.map(function(x){return x.sp;})}, team:team, idx:0, tower:true, towerFloor:fl};
  $("panel-gym").classList.add("hidden");
  openBattle("trainer", {sp:team[0].sp, fighter:team[0]});
}
/* v39：联盟大赛 —— 依次挑战四天王与冠军（真实队伍与等级） */
/* ══ v83 联盟大会 128 强赛（完全按官方）══
   官方联盟流程：大会是**单败淘汰**，128→64→32→16→8→4→决赛共 7 轮；
     · 中途**不自动回血**（HP/PP 一路带过去）
     · **输一场即出局**，必须从 128 强重新打起
     · 对手强度**随轮次递增**
     · **不能跳过**：连胜 7 轮拿到大会优胜，才有资格挑战四天王 */
var ARENA_ROUNDS=["128 强","64 强","32 强","16 强","8 强","4 强","决赛"];
var ARENA_NAMES=["阿明","小茜","健太","悠斗","小遥","阿彻","凛","翔太","美咲","大吾","叶月","阿步","小南","拓海","千夏","陆"];
function arenaTeam(round){
  var top=topPartyLv();
  var lv=Math.max(3, top-6+round*2);                 /* 强度随轮次递增 */
  var n=Math.min(4, 1+Math.floor(round/2));          /* 128强弱带 1 只，决赛 4 只 */
  var reg=regionAt(S.pos.x,S.pos.y);
  var _wk=curWorldKey();
  var pool=SPECIES.filter(function(s){ return !s.varOf && speciesWorld(s)===_wk && wildOk(s,reg); });
  if(!pool.length) pool=SPECIES.filter(function(s){ return !s.varOf && speciesWorld(s)===_wk; });
  if(!pool.length) pool=SPECIES.filter(function(s){ return !s.varOf && wildOk(s,reg); });
  if(!pool.length) pool=SPECIES.filter(function(s){ return !s.varOf; });
  var team=[];
  for(var i=0;i<n;i++){
    var sp=pool[ri(0,pool.length-1)];
    var f=initFighter(sp, lv, null, "大会");
    f.hp=maxHpOf(f); f.exp=0;
    team.push(f);
  }
  return team;
}
/* ══ v91：联盟大会每打完一场的恢复服务（**要花钱**）══
   · 恢复全队 HP 与 PP
   · **倒下的伙伴也会被救活**（不再跳过 p.hp<=0 的）
   · 费用按队伍成员等级计：每只 `等级 × 3` 金币
   · 金币不够就**不恢复**（提示一句，残血继续打下一场）
   （放在顶层作用域，胜利结算里调用） */
function arenaHealCost(){
  var c=0;
  S.party.forEach(function(p){ c += Math.max(1,p.lv||1)*3; });
  return c;
}
function arenaHeal(){
  var needHeal=S.party.some(function(p){ return p.hp<maxHpOf(p) || ppLow(p) || (p.st&&p.st.status); });
  if(!needHeal) return 0;
  var cost=arenaHealCost();
  if((S.coins||0) < cost){
    toast("💰 金币不足：恢复全队需要 🪙"+cost+"，你只有 🪙"+(S.coins||0)+" —— 这次没恢复，残血继续打！");
    return 0;
  }
  S.coins-=cost;
  var revived=0, n=0;
  S.party.forEach(function(p){
    if(p.hp<=0) revived++;                       /* v91：倒下的也一并救活 */
    p.hp=maxHpOf(p);
    ensureMoves(p);
    p.pp=p.pp||{};
    p.moves.forEach(function(id){ if(MOVES[id]) p.pp[id]=ppMaxOf(id); });
    n++;
  });
  if(typeof refreshHP==="function") refreshHP();
  if(typeof updateHUD==="function") updateHUD();
  if(typeof save==="function") save();
  toast("💊 花掉 🪙"+cost+" 恢复全队 HP/PP"+(revived?("，救活了 "+revived+" 只倒下的伙伴"):""));
  return n;
}
function beginArenaBattle(round){
  if(B) return;
  if(!S.party.length || !alivePets().length){ toast("全队倒下或没有伙伴，先去医院！"); return; }
  round=clamp(round||0, 0, ARENA_ROUNDS.length-1);
  var team=arenaTeam(round);
  if(!team.length){ toast("大会数据异常"); return; }
  var name=ARENA_NAMES[ri(0,ARENA_NAMES.length-1)];
  TB={t:{id:"arena-"+round, name:"训练家 "+name, emoji:"🎪", team:team.map(function(f){ return f.sp; })},
      team:team, idx:0, league:true, arena:true, arenaRound:round};
  $("panel-gym").classList.add("hidden");
  openBattle("trainer", {sp:team[0].sp, fighter:team[0]});
}
var LEAGUE_IDX=0;
function beginLeagueBattle(idx, wKey){
  if(B) return;
  var wk=wKey||curWorldKey();
  var wd=WORLD_DATA[wk]||curWorld();
  var e4=(wd&&wd.e4)?wd.e4:REAL_E4;
  var who=e4[idx];
  /* v44/v99：越界时不再静默 return，改成给出明确结论并回到面板 */
  if(!who){ toast("🏆 你已经打赢"+(wd.leagueName||"联盟")+"了！"); setLeagueIdx(wk, 0); if(wk===curWorldKey()) LEAGUE_IDX=0; openLeague(); return; }
  if(!S.party.length || !alivePets().length){ toast("全队倒下或没有伙伴，先去医院！"); return; }
  var team=[];
  who.team.forEach(function(it){
    var s=byId(it[0]); if(!s) return;
    var f=initFighter(s, it[1], null, who.name);
    f.hp=maxHpOf(f); f.exp=0;
    team.push(f);
  });
  if(!team.length){ toast("联盟数据异常"); return; }
  setLeagueIdx(wk, idx);
  if(wk===curWorldKey()) LEAGUE_IDX=idx;
  TB={t:{id:"e4-"+wk+"-"+idx, name:who.name, emoji:"🏆", team:who.team.map(function(x){return x[0];})}, team:team, idx:0, league:true, leagueIdx:idx, world:wk};
  $("panel-gym").classList.add("hidden");
  openBattle("trainer", {sp:team[0].sp, fighter:team[0]});
}
function openLeague(){
  gymPending=null;
  var wk=curWorldKey(), w=curWorld();
  var e4=(w&&w.e4)?w.e4:REAL_E4;
  var lname=(w&&w.leagueName)?w.leagueName:(w.name+"宝可梦联盟");
  var n=badgeCount(wk);
  var N=e4.length;                                /* 4 位四天王 + 1 位冠军 */
  var lidx=curLeagueIdx(wk);
  var done=(isWorldChamp(wk)&&lidx===0) || lidx>=N; /* v44/v99：本地区已夺冠 */
  $("gym-title").textContent="🏆 "+lname;
  $("gym-emoji").textContent="🏆";
  $("gym-name").textContent=lname+"会场";
  $("gym-sub").textContent=w.name+"徽章 "+n+" / "+BADGE_MAX;
  var _pb=$("gym-ok");
  if(n<BADGE_MAX){
    $("gym-note").textContent="参加"+lname+"需要集齐本地区 "+BADGE_MAX+" 枚徽章，你目前有 "+n+" 枚。\n先去"+w.name+"各地城镇的道馆挑战馆主、收集徽章吧！";
    if(_pb){ _pb.textContent="知道了"; _pb.onclick=function(){ $("panel-gym").classList.add("hidden"); }; }
  } else if(done){
    /* ══ v44/v99：本地区已夺冠 → 可从四天王重新挑战一轮 ══ */
    $("gym-sub").textContent=w.name+"徽章 "+n+" / "+BADGE_MAX+"　🏆 已夺冠";
    $("gym-note").textContent="🏆 你已击败"+w.name+"四天王与冠军，成为「"+lname+"」的新冠军！\n（可以随时点下面的按钮，从头重新挑战一轮）";
    if(_pb){
      _pb.textContent="🔁 重新挑战"+w.name+"联盟";
      _pb.onclick=function(){ $("panel-gym").classList.add("hidden"); setLeagueIdx(wk, 0); LEAGUE_IDX=0; beginLeagueBattle(0, wk); };
    }
  } else if(!S.arenaWin){
    /* v83：还没拿下联盟大会 → 必须先打大会（完全按官方：单败、不回血、强度递增、不能跳过） */
    var _r=clamp(S.arena||0, 0, ARENA_ROUNDS.length-1);
    var _rn=ARENA_ROUNDS[_r];
    $("gym-sub").textContent=w.name+"徽章 "+n+" / "+BADGE_MAX+"　🎪 大会 "+_rn;
    $("gym-note").textContent="联盟大会正在进行 —— 现在是「"+_rn+"」。"+"\n"+
      "· 每打完一场会花费金币恢复全队 HP/PP（倒下的伙伴也会被救活）；金币不够则不恢复\n"+
      "· 单败淘汰：输一场就要从 128 强重新打起\n"+
      "· 连胜 "+ARENA_ROUNDS.length+" 轮拿下大会优胜，才有资格挑战各地区四天王";
    if(_pb){
      _pb.textContent="🎪 参加 "+_rn+" 的比赛";
      _pb.onclick=function(){ $("panel-gym").classList.add("hidden"); beginArenaBattle(S.arena||0); };
    }
  } else {
    var who=e4[lidx]||e4[0];
    /* ══ v45/v99：把「四天王」与「冠军」分开计数 ══ */
    var E4_N=e4.length-1;                        /* 四天王人数（不含冠军） */
    var isChamp=(lidx===e4.length-1);
    var e4Beaten=Math.min(lidx, E4_N);
    $("gym-note").textContent=(isChamp
        ? ("四天王已全部击败（"+E4_N+" / "+E4_N+"）——下一位就是**冠军**「"+who.name+"」，打赢他就夺冠！").replace(/\*\*/g,"")
        : ("已击败"+w.name+"四天王 "+e4Beaten+" / "+E4_N+" 位。下一位是"+who.title+"「"+who.name+"」。"))
      +"\n规则：对方按"+w.name+"官方队伍与等级出战，你可以带满 6 只。";
    if(_pb){
      _pb.textContent=isChamp?("⚔️ 挑战冠军（"+who.name+"）"):("⚔️ 挑战四天王（第 "+(lidx+1)+" 位 / 共 "+E4_N+" 位）");
      _pb.onclick=function(){ $("panel-gym").classList.add("hidden"); beginLeagueBattle(lidx, wk); };
    }
  }
  var twBtn=$("gym-tower");
  if(twBtn){
    var canTower=(n>=BADGE_MAX || isAnyChampion());
    twBtn.classList.toggle("hidden", !canTower);
    if(canTower){
      twBtn.textContent="🗼 对战塔 第"+(S.towerFloor||1)+"层（最高 "+(S.towerBest||0)+"）";
      twBtn.onclick=function(){ beginTowerBattle(S.towerFloor||1); };
    }
  }
  $("panel-gym").classList.remove("hidden");
}
function ppLowEnd(){}
/* v30：右上角「🏥 治疗」——一键全队（含仓库）满血 + PP 全满 + 清异常，免费 */
function quickHealAll(){
  if(B){ toast("正在战斗中，先撤出再治疗！"); return; }
  var all=S.party.concat(S.box);
  if(!all.length){ toast("还没有伙伴呢～"); return; }
  var hurt=0;
  all.forEach(function(p){
    if(p.hp<maxHpOf(p) || ppLow(p) || (p.st && p.st.status)) hurt++;
    p.hp=maxHpOf(p); clearStatus(p); healPP(p);
  });
  save(); updateHUD();
  toast(hurt ? ("🏥 全队 "+all.length+" 只免费治愈：满血 + PP 全满！") : ("全队 "+all.length+" 只都是满血满 PP～"));
}
function openHospital(){
  if(B){ toast("正在战斗中，先撤出再送医！"); return; }
  var body=$("hosp-body"); body.textContent="";
  var all=S.party.concat(S.box);
  var hurtN=0;
  all.forEach(function(p){ if(p.hp<maxHpOf(p)||ppLow(p)||(p.st&&p.st.status)) hurtN++; });
  if(all.length){
    var full2=miniBtn(hurtN?("🛏 全队免费治愈（"+hurtN+" 只需恢复）"):"🛏 全队状态已满（免费）",hurtN?"gold":"gray",function(){
      var need=all.some(function(p){return p.hp<maxHpOf(p) || ppLow(p) || (p.st&&p.st.status);});
      if(!need){ toast("大家都精神饱满，不用治啦～"); return; }
      all.forEach(function(p){ p.hp=maxHpOf(p); clearStatus(p); healPP(p); });
      save(); updateHUD(); openHospital();
      toast("🛏 全队满血 + PP 全满！");
    });
    if(!hurtN) full2.disabled=true;
    full2.style.cssText="width:100%;min-height:42px;margin-bottom:10px;";
    body.appendChild(full2);
  }else{
    var e0=document.createElement("p"); e0.className="dex-note"; e0.textContent="暂无可治疗的伙伴";
    body.appendChild(e0);
  }
  all.forEach(function(p){
    var full=(p.hp>=maxHpOf(p) && !ppLow(p) && !(p.st&&p.st.status));
    var acts=[ miniBtn(full?"满血 · PP满":"💊 免费治疗","",function(){ if(!full) treatOne(p); }) ];
    if(full) acts[0].disabled=true;
    body.appendChild(petRowEl(p,acts,true));
  });
  $("hosp-coins").textContent="（🪙 "+S.coins+"）";
  $("panel-hosp").classList.remove("hidden");
}
