"use strict";
var BALLS=[
  {id:"std",    name:"标准球",    emoji:"⚪", mult:1.0, price:20,  desc:"基础捕获倍率 ×1.0"},
  {id:"grt",    name:"加强球",    emoji:"🔵", mult:1.5, price:60,  desc:"进阶捕获倍率 ×1.5"},
  {id:"ultra",  name:"精英球",    emoji:"🟣", mult:2.0, price:150, desc:"高阶捕获倍率 ×2.0"},
  {id:"dusk",   name:"暗黑球",    emoji:"🌑", mult:3.0, price:300, desc:"稀有/传说捕获倍率 ×3.0"},
  {id:"master", name:"大师球",    emoji:"🎯", mult:255, price:0,   guaranteed:true, shopOnly:true, desc:"100% 必定收服任意野生宝可梦"},
  {id:"bootleg",name:"山寨大师球",emoji:"💣", mult:1.0, price:650, bootleg:0.85, shopOnly:true, desc:"85% 直接收服，15% 炸膛球碎"}
];
var ITEMS_DEF=[
  {id:"repel",     name:"驱虫喷雾",   ico:"🧴", price:80,  target:"self", desc:"接下来 30 步内不会遇到野生宝可梦"},
  {id:"elixir",    name:"全队活力剂", ico:"💊", price:120, target:"self", desc:"立刻回满全队 HP、PP 并清除异常状态"},
  {id:"amulet",    name:"招财护符",   ico:"🍀", price:150, target:"self", desc:"接下来 10 场战斗金币奖励 ×1.5"},
  {id:"exp_charm", name:"幸运蛋护符", ico:"🥚", price:180, target:"self", desc:"接下来 10 场战斗全队经验 ×2"},
  {id:"exp_s",     name:"小经验糖",   ico:"🍡", price:45,  target:"pet",  exp:180,  desc:"为 1 只宝可梦增加 180 点经验"},
  {id:"exp_m",     name:"中经验糖",   ico:"🍮", price:160, target:"pet",  exp:1200, desc:"为 1 只宝可梦增加 1200 点经验"},
  {id:"exp_l",     name:"大经验糖",   ico:"🎂", price:480, target:"pet",  exp:5500, desc:"为 1 只宝可梦增加 5500 点经验"},
  {id:"candy",     name:"神奇糖果",   ico:"🍬", price:220, target:"pet",  desc:"使 1 只宝可梦直接提升 1 级"},
  {id:"dark_candy",name:"违禁强效糖", ico:"😈", price:900, target:"pet",  shopOnly:true, desc:"黑市禁药，使 1 只宝可梦连升 5 级"},
  {id:"ability_capsule", name:"特性胶囊", ico:"💊", price:400,  target:"pet", desc:"在普通特性之间切换"},
  {id:"ability_patch",   name:"特性膏药", ico:"🧪", price:1200, target:"pet", shopOnly:true, desc:"解锁并切换隐藏特性"}
];
var CANDY_IDS=["exp_s","exp_m","exp_l","candy","dark_candy"];
function isCandyItem(id){ return CANDY_IDS.indexOf(id)>=0; }
function hasAnyCandy(){ return CANDY_IDS.some(function(id){ return ((S&&S.items&&S.items[id])||0)>0; }); }
var HELD_ITEMS={
  leftovers:   {id:"leftovers",   ico:"🍎", name:"剩饭",     price:600, desc:"回合末回复 1/16 HP"},
  life_orb:    {id:"life_orb",    ico:"🔮", name:"生命宝珠", price:800, desc:"伤害 +30%，命中扣 10% HP"},
  focus_sash:  {id:"focus_sash",  ico:"🎗️", name:"气势披带", price:700, desc:"满血防秒杀留 1 HP（每场1次）"},
  quick_claw:  {id:"quick_claw",  ico:"⚡", name:"先制之爪", price:650, desc:"20% 无视速度先手"},
  choice_band: {id:"choice_band", ico:"🥊", name:"讲究头带", price:750, desc:"物理伤害 +35%"},
  choice_specs:{id:"choice_specs",ico:"👓", name:"讲究眼镜", price:750, desc:"特殊伤害 +35%"},
  shell_bell:  {id:"shell_bell",  ico:"🐚", name:"贝壳之铃", price:600, desc:"命中回复伤害的 1/8 HP"},
  amulet_coin: {id:"amulet_coin", ico:"🪙", name:"护符金币", price:900, desc:"出战胜利金币 ×1.5"}
};
var HELD_KEYS=Object.keys(HELD_ITEMS);
function heldDef(id){ return (id && HELD_ITEMS[id]) ? HELD_ITEMS[id] : null; }
var FOG_MILES=[
  {pct:25, coins:200,  balls:{2:3}, items:{exp_m:2},     desc:"🪙200 · 🟣精英球×3 · 🍮中糖×2"},
  {pct:50, coins:500,               items:{exp_l:2},     desc:"🪙500 · 🎂大糖×2 · 本区稀有率 +25%"},
  {pct:80, coins:1000, balls:{4:1}, items:{exp_charm:1}, desc:"🪙1000 · 🎯大师球×1 · 🥚幸运蛋 · 闪光率×2"}
];
var SFX_MUTED=(typeof localStorage!=="undefined" && localStorage.getItem("catch_pet_mute")==="1");
var BATTLE_SPEED=(typeof localStorage!=="undefined" && localStorage.getItem("catch_pet_spd")==="2")?2:1;
function btMs(ms){ return BATTLE_SPEED===2 ? Math.max(100, Math.round(ms*0.45)) : ms; }
var DEX_MILESTONES=[
  {n:10,   tokens:150,   items:{exp_m:2}},
  {n:25,   tokens:300,   items:{candy:2}},
  {n:50,   tokens:500,   items:{exp_m:3}, balls:{2:3}},
  {n:100,  tokens:800,   balls:{4:1}},
  {n:200,  tokens:1200,  items:{exp_l:2, candy:3}},
  {n:350,  tokens:1800,  balls:{4:1, 3:5}},
  {n:500,  tokens:2500,  balls:{4:2}, items:{exp_l:3, candy:3}},
  {n:750,  tokens:3500,  balls:{4:2}, items:{candy:8}},
  {n:1000, tokens:5000,  balls:{4:3}, items:{exp_l:5, candy:5}},
  {n:1205, tokens:10000, balls:{4:5}, items:{dark_candy:5}}
];
var TREAT={price:10};
var QUICK_HEAL_PRICE=20;   /* 队伍面板快捷回血（花钱）；🏥 医院治疗全免费 */
var DIFF=[1.0,1.0,1.0];   /* v43：已废弃 —— 抓取难度改由每只宠的官方捕获率 cap 决定，见 catchProb() */
var SAVE_KEY="***";
var PARTY_MAX=6;

/* SECTION: individual pets */
var S=null;
/* ══ 血量成长（宝可梦机制）══
   官方 HP 公式为 HP = floor(2×种族值×等级/100) + 等级 + 10（无个体值/努力值）。
   于是「初阶种族值低 → 每级加得少；进化后种族值高 → 每级加得多」自然成立：
     种族值 45 的初阶：Lv5 = 14 → Lv50 = 105（每级 +2.0）
     种族值 160 的最终形态：Lv50 = 220
     种族值 255（幸福蛋）：Lv50 = 315
   进化时种族值提升 → 上限立刻跳升，并直接补满。
   HP_K 是整体系数：1 = 官方原值；调小则全表血量同步变少。
   HP_C 是基数补给：官方公式在低级段偏小（1 级仅 11 HP，实测被一击必杀），
   加 12 点后 1 级约 23~25，高等级占比很小、不影响后期手感。 */
var HP_K=1, HP_C=12, DMG_K=1.2;   /* v47：全局伤害系数 —— 换成官方伤害公式主体后重新标定（目标：同级 3~5 回合）。注意现在面板差异会如实进入伤害：打特防薄弱的宠（如巨牙鲨）明显更快，这是预期。 */
var IV=31;   /* v41：个体值取官方满值 31（原 15）。血量与能力值公式都要用，放在常量区（必须早于 maxHpAt 调用） */
var SHINY_RATE=1/128, SHINY_STAT_MUL=1.05;
var SHINY_HUES=[38,68,105,145,188,225,272,315];
function shinyHueOf(id){
  var s=String(id||""), h=0;
  for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0;
  return SHINY_HUES[Math.abs(h)%SHINY_HUES.length];
}
function shinyFilterStr(sp){
  return sp?("hue-rotate("+shinyHueOf(sp.id)+"deg) saturate(1.22) brightness(1.06)"):"";
}
function markShinyDex(id){
  if(!S||!id) return;
  S.shinyDex=S.shinyDex||{};
  S.shinyDex[id]=1;
}
function hpBaseOf(sp){ return (sp&&sp.hpBase!==undefined)?sp.hpBase:(sp?sp.base:40); }
/* 指定物种在指定等级的血量上限（B 为血量种族值，L 为等级，闪光 +5%） */
function maxHpAt(sp, lv, shiny){
  if(!sp) return 1;
  var B=hpBaseOf(sp)*HP_K, L=Math.max(1, lv||1);
  var raw=Math.max(1, Math.floor((2*B + IV)*L/100) + L + 10 + HP_C);
  return shiny ? Math.max(1, Math.round(raw*SHINY_STAT_MUL)) : raw;
}
function maxHpOf(pet){
  if(!pet) return 1;
  return maxHpAt(byId(pet.sp), pet.lv||1, !!pet.shiny);
}
function statOf(sp,key,fallback){ if(!sp) return fallback||70; return sp[key]||fallback||70; }
function statVal(sp,key,lv,trait,shadow,shiny){
  var raw=Math.floor((2*statOf(sp,key)+IV)*(Math.max(1,lv||1))/100) + 5;
  if(trait){
    var t=trOf(trait);
    if(t.up===key) raw=Math.floor(raw*11/10);
    else if(t.down===key) raw=Math.floor(raw*9/10);
  }
  if(shadow && (key==="a"||key==="spa")) raw=Math.round(raw*1.15);
  if(shiny) raw=Math.round(raw*SHINY_STAT_MUL);
  return Math.max(1, raw);
}
function atkOf(sp,lv,trait,shiny){ return statVal(sp,"a",lv,trait,false,shiny); }
/* v36：特殊招要用特攻/特防，原来只有物攻/物防两套 → 特攻招被当成物攻算 */
function spaOf(sp,lv,trait,shiny){ return statVal(sp,"spa",lv,trait,false,shiny); }
function spDefOf(sp,lv,trait,shiny){ return statVal(sp,"spd",lv,trait,false,shiny); }   /* v40：特防专用名，勿与速度版 spdOf 混淆 */
function defOf(sp,lv,trait,shiny){ return statVal(sp,"d",lv,trait,false,shiny); }
function speOf(sp,lv,trait,shiny){ return statVal(sp,"s",lv,trait,false,shiny); }
/* ══ v97 全量修复与加速：byId O(1) 索引 ══ */
var _BY_ID=null;
function byId(id){
  if(!id) return null;
  if(typeof id==="object") return id;
  if(!_BY_ID){
    _BY_ID={};
    for(var i=0;i<SPECIES.length;i++) _BY_ID[SPECIES[i].id]=SPECIES[i];
  }
  return _BY_ID[id]||null;
}
/* ══ 洛克进化家族同区归属 + 数值/稀有度/捕获率/成长率统一校准 ══ */
(function(){
  ["pk-800","pk-890","pk-1024"].forEach(function(id){ var p=byId(id); if(p) p.cap=3; });
  var parentOf={};
  Object.keys(EVO).forEach(function(fromId){
    var f=byId(fromId); if(!f||!f.kz) return;
    var ev=EVO[fromId], tos=Array.isArray(ev.to)?ev.to:[ev.to];
    tos.forEach(function(tId){ var t=byId(tId); if(t&&t.kz) parentOf[tId]=fromId; });
  });
  function rootOf(id){
    var cur=id, guard=0;
    while(parentOf[cur] && guard++<10) cur=parentOf[cur];
    return cur;
  }
  var fams={}, kzList=[];
  for(var i=0;i<SPECIES.length;i++){
    var s=SPECIES[i]; if(!s.kz) continue;
    kzList.push(s);
    var r=rootOf(s.id);
    if(!fams[r]) fams[r]=[];
    fams[r].push(s);
  }
  var roots=Object.keys(fams).sort(function(a,b){
    return (parseInt(a.slice(3),10)||0)-(parseInt(b.slice(3),10)||0);
  });
  roots.forEach(function(r,idx){
    var wk=WORLD_KEYS[idx%WORLD_KEYS.length];
    if(r==="kz-137" && wk==="kanto") wk="johto";
    var famMax=0;
    fams[r].forEach(function(m){
      var bst=m.hpBase+m.a+m.d+m.spa+m.spd+m.s;
      if(bst>famMax) famMax=bst;
    });
    fams[r].forEach(function(m){
      _KZ_WORLD[m.id]=wk;
      var bst=m.hpBase+m.a+m.d+m.spa+m.spd+m.s;
      var isStarter=/^kz-00[1-9]$/.test(m.id);
      if(m.id==="kz-137"){
        m.rarity=2; m.cap=30; m.b=270; m.growth="slow";
      }else{
        m.rarity=(famMax>=660)?2:((famMax>=580)?1:0);
        m.b=(bst<300)?Math.round(bst*0.22):(bst<400?Math.round(bst*0.29):(bst<500?Math.round(bst*0.36):(bst<580?Math.round(bst*0.41):Math.min(300,Math.round(bst*0.45)))));
        m.cap=isStarter?45:(m.rarity===2?25:(bst<330?190:(bst<430?120:(bst<530?75:45))));
        m.growth=isStarter?"medium-slow":(famMax>=580?"slow":"medium");
      }
    });
  });
})();
var DITTO_ID="pk-132";
var FEMALE_ONLY_SP={"pk-029":1,"pk-030":1,"pk-031":1,"pk-113":1,"pk-115":1,"pk-124":1,"pk-238":1,"pk-241":1,"pk-242":1,"pk-416":1,"pk-440":1,"pk-478":1,"pk-548":1,"pk-549":1,"pk-669":1,"pk-670":1,"pk-671":1,"pk-761":1,"pk-762":1,"pk-763":1,"pk-856":1,"pk-857":1,"pk-858":1,"pk-957":1,"pk-958":1,"pk-959":1};
var MALE_ONLY_SP={"pk-032":1,"pk-033":1,"pk-034":1,"pk-106":1,"pk-107":1,"pk-128":1,"pk-236":1,"pk-237":1,"pk-313":1,"pk-414":1,"pk-475":1,"pk-538":1,"pk-539":1,"pk-627":1,"pk-628":1};
function isDitto(spOrId){ var id=(typeof spOrId==="string")?spOrId:(spOrId&&spOrId.id); return id===DITTO_ID; }
function rollSex(spId){
  var id=(typeof spId==="string")?spId:(spId&&spId.id);
  if(id===DITTO_ID) return "N";
  if(id && FEMALE_ONLY_SP[id]) return "F";
  if(id && MALE_ONLY_SP[id]) return "M";
  return Math.random()<0.5?"M":"F";
}
function sexMeta(sex){
  return sex==="M"?{sym:"♂",txt:"公",cls:"sex-m"}:(sex==="F"?{sym:"♀",txt:"母",cls:"sex-f"}:{sym:"⚪",txt:"无性别",cls:"sex-n"});
}
function makeSexPill(sex){
  var m=sexMeta(sex), s=document.createElement("span");
  s.className="pr-sex "+m.cls; s.textContent=m.sym;
  return s;
}
function newPet(id, owner){
  var sp=byId(id);
  var st=owner||S;
  var ab=(typeof rollAbilityForSpecies==="function")?rollAbilityForSpecies(id):{ability:null,abSlot:0};
  var p={uid:st.uidSeq++, sp:id, hp:1, lv:1, exp:0, trait:randTrait(), ability:ab.ability, abSlot:ab.abSlot, sex:rollSex(id), moves:null, learned:[], pp:null, ppSp:null};
  p.hp=maxHpOf(p);
  ensureMoves(p);          /* v17：新宠必须立刻带上技能与 PP，否则医院/学招等会读到 undefined */
  return p;
}
function findPet(uid){
  var all=S.party.concat(S.box);
  for(var i=0;i<all.length;i++){ if(all[i].uid===uid) return all[i]; }
  return null;
}
function selfPet(){ return findPet(B&&B.act?B.act:S.lead); }
function leadSp(){ var p=selfPet(); return p?byId(p.sp):null; }
function selfHp(){ var p=selfPet(); return p?p.hp:0; }
function setSelfHp(v){ var p=selfPet(); if(p){ p.hp=clamp(Math.round(v),0,maxHpOf(p)); } }
function ownedCount(id){
  var n=0;
  S.party.concat(S.box).forEach(function(p){ if(p.sp===id) n++; });
  return n;
}

function freshSave(){
  return {
    v:6, coins:60, tokens:0, treats:1, balls:[5,0,0,0,0,0], items:{}, held:{}, repelSteps:0, amuletBattles:0, expCharmBattles:0, bmStock:{},
    badges:[], gymsSeen:{}, discovered:{}, shinyDex:{}, dexClaimed:{}, party:[], box:[], eggs:[], lead:null, uidSeq:1,
    world:"kanto", unlockedWorlds:{kanto:1}, worldPos:{}, fog:{}, fogClaimed:{}, chests:{}, towerFloor:1, towerBest:0, mapSeed:ri(1,999999), leagueIdx:{}, champions:{},
    story:{mainDone:{},sideDone:{},birds:{},flags:{},eggsHatched:0},
    pos:{x:SPAWN.x,y:SPAWN.y}, steps:0, mapStr:"", sparks:[], beaten:{}
  };
}
function padBalls(arr){
  var out=Array.isArray(arr)?arr.slice():[3,0,0];
  while(out.length<BALLS.length) out.push(0);
  return out;
}
function grantBattleCoins(base){
  var amt=Math.max(1, Math.round(base||0));
  var boost=false;
  if(B && typeof selfPet==="function"){
    var spP=selfPet();
    if(spP && spP.held==="amulet_coin"){ amt=Math.max(1, Math.round(amt*1.5)); boost=true; }
  }
  if(B && B._amuletUsed){
    amt=Math.max(1, Math.round(amt*1.5));
    boost=true;
  }else if(S && S.amuletBattles>0){
    amt=Math.max(1, Math.round(amt*1.5));
    S.amuletBattles--;
    if(B) B._amuletUsed=true;
    boost=true;
  }
  if(S) S.coins=(S.coins||0)+amt;
  return {got:amt, boost:boost};
}

/* SECTION: utils */
function $(id){return document.getElementById(id);}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function toast(msg){
  var t=$("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toast._h); toast._h=setTimeout(function(){t.classList.remove("show");},1900);
}
function beep(freq,dur,type){
  if(SFX_MUTED) return;
  try{
    beep.ctx=beep.ctx||new (window.AudioContext||window.webkitAudioContext)();
    var c=beep.ctx,o=c.createOscillator(),g=c.createGain();
    o.type=type||"sine"; o.frequency.value=freq;
    g.gain.setValueAtTime(.06,c.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+dur);
  }catch(e){}
}
function jingle(){beep(660,.12); setTimeout(function(){beep(830,.12);},110); setTimeout(function(){beep(990,.2);},220);}
function shinyJingle(){beep(880,.08); setTimeout(function(){beep(1175,.09);},85); setTimeout(function(){beep(1397,.10);},170); setTimeout(function(){beep(1760,.18);},260);}

/* SECTION: player account & cloud save */
var AUTH_KEY="pet_catch_auth_v1";
var AUTH={
  token:"", username:"",
  online:(typeof location!=="undefined" && (location.protocol==="http:"||location.protocol==="https:")),
  mode:"login", dirty:false, syncTmr:null
};
function activeSaveKey(){
  return (AUTH.username ? (SAVE_KEY+"__"+AUTH.username.toLowerCase()) : SAVE_KEY);
}
function apiReq(method, url, body, keepalive){
  if(!AUTH.online || typeof fetch!=="function") return Promise.reject(new Error("offline"));
  var hdr={"Content-Type":"application/json"};
  if(AUTH.token) hdr["Authorization"]="Bearer "+AUTH.token;
  var opts={method:method, headers:hdr};
  if(body!==undefined) opts.body=JSON.stringify(body);
  if(keepalive) opts.keepalive=true;
  return fetch(url, opts).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(data){
      if(!r.ok) throw Object.assign(new Error((data&&data.error)||("HTTP "+r.status)), {status:r.status, data:data});
      return data;
    });
  });
}
function storeAuthToken(token, username){
  AUTH.token=token||""; AUTH.username=username||"";
  try{
    if(AUTH.token) localStorage.setItem(AUTH_KEY, JSON.stringify({token:AUTH.token, username:AUTH.username}));
    else localStorage.removeItem(AUTH_KEY);
  }catch(e){}
  updateAuthUI();
}
function readStoredAuth(){
  try{
    var raw=localStorage.getItem(AUTH_KEY);
    if(!raw) return null;
    var obj=JSON.parse(raw);
    return (obj && obj.token) ? obj : null;
  }catch(e){ return null; }
}
function updateAuthUI(){
  var logged=!!(AUTH.token && AUTH.username);
  var ta=$("title-account");
  if(ta){
    ta.classList.toggle("hidden", !AUTH.online);
    ta.textContent=logged ? ("👤 "+AUTH.username+" · 切换") : "👤 登录 / 注册";
  }
  var ba=$("btn-account");
  if(ba){
    ba.classList.remove("hidden");
    ba.textContent=AUTH.online ? (logged ? ("👤 "+AUTH.username) : "👤 账号") : "💾 存档";
  }
  if($("auth-cur-name")) $("auth-cur-name").textContent=AUTH.online ? (logged ? AUTH.username : "未登录") : "本地离线存档";
}
function exportSaveFile(){
  if(!S) return;
  try{
    var data=JSON.stringify(serializeSaveObj());
    var blob=new Blob([data], {type:"application/json"});
    var url=URL.createObjectURL(blob);
    var d=new Date(), pad=function(n){ return (n<10?"0":"")+n; };
    var fn="catch-pet-save-"+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+".json";
    var a=document.createElement("a"); a.href=url; a.download=fn;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    toast("📤 已导出存档 "+fn);
  }catch(e){ toast("导出失败"); }
}
function importSaveFile(file){
  if(!file) return;
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var raw=JSON.parse(String(rd.result||""));
      var norm=normalizeSave(raw);
      if(!norm){ toast("❌ 存档无效或宠物数据不兼容"); return; }
      applyLoadedSave(norm);
      save();
      if(AUTH.online && AUTH.token) flushCloudSave(false);
      $("panel-auth").classList.add("hidden");
      toast("✅ 存档已导入");
    }catch(e){ toast("❌ JSON 格式错误"); }
  };
  rd.readAsText(file);
}
function setAuthMode(mode){
  AUTH.mode=(mode==="reg")?"reg":"login";
  if($("auth-tab-login")) $("auth-tab-login").className=(AUTH.mode==="login"?"on":"");
  if($("auth-tab-reg")) $("auth-tab-reg").className=(AUTH.mode==="reg"?"on":"");
  if($("auth-submit")) $("auth-submit").textContent=(AUTH.mode==="reg"?"注册并开始游戏":"登录并自动记忆");
  if($("auth-pass")) $("auth-pass").autocomplete=(AUTH.mode==="reg"?"new-password":"current-password");
  if($("auth-err")) $("auth-err").textContent="";
}
function syncAuthBodyClass(open){
  if(document && document.body && document.body.classList){
    document.body.classList.toggle("auth-open", !!open);
  }
}
function openAuthModal(forceMode){
  var logged=!!(AUTH.token && AUTH.username);
  var showForm=AUTH.online && (forceMode==="login"||forceMode==="reg"||!logged);
  if($("auth-guest-view")) $("auth-guest-view").classList.toggle("hidden", !showForm);
  if($("auth-user-view")) $("auth-user-view").classList.toggle("hidden", showForm);
  if($("auth-switch")) $("auth-switch").classList.toggle("hidden", !AUTH.online);
  if($("auth-logout")) $("auth-logout").classList.toggle("hidden", !AUTH.online || !logged);
  if($("auth-close")) $("auth-close").classList.toggle("hidden", AUTH.online && !logged);
  if(showForm){
    setAuthMode(forceMode==="reg"?"reg":"login");
    if($("auth-pass")) $("auth-pass").value="";
    setTimeout(function(){ if($("auth-user")) $("auth-user").focus(); }, 30);
  }
  $("panel-auth").classList.remove("hidden");
  syncAuthBodyClass(true);
}

/* SECTION: save & migrate */
function migrateV1(d){
  var n=freshSave();
  n.coins=d.coins; n.treats=d.treats; n.balls=d.balls;
  n.pos=d.pos; n.steps=d.steps; n.mapStr=d.mapStr||""; n.sparks=d.sparks||[];
  Object.keys(d.dex||{}).forEach(function(id){
    if(!byId(id)) return;
    n.discovered[id]=1;
    var cnt=Math.max(1,Math.min(d.dex[id]||1,9));
    for(var i=0;i<cnt;i++){
      var p=newPet(id,n);
      if(i===0){
        if(d.hp[id]!==undefined) p.hp=d.hp[id];
        p.lv=(d.lv&&d.lv[id])||1; p.exp=(d.exp&&d.exp[id])||0;
      }
      if(n.party.length<PARTY_MAX) n.party.push(p); else{ p.homeTs=Date.now(); p.homeBank=0; n.box.push(p); }
    }
  });
  if(d.lead){
    for(var i=0;i<n.party.length;i++){ if(n.party[i].sp===d.lead){ n.lead=n.party[i].uid; break; } }
  }
  if(!n.lead && n.party.length) n.lead=n.party[0].uid;
  n.party.concat(n.box).forEach(function(p){ var sp=byId(p.sp); if(sp) p.hp=clamp(p.hp,1,maxHpOf(p)); });
  return n;
}
function _cleanPetForSave(p){
  if(!p || !p.st || !p.st.origSp) return p;
  var copy=Object.assign({}, p);
  copy.sp=p.st.origSp;
  if(p.st.origAb){ copy.ability=p.st.origAb; }
  if(p.st.origMoves && p.st.origMoves.length) copy.moves=p.st.origMoves.slice();
  if(p.st.origPP) copy.pp=Object.assign({}, p.st.origPP);
  copy.hp=clamp(p.hp||0, 0, maxHpOf(copy));
  copy.st=stZero();
  if(p.st.status) copy.st.status=p.st.status;
  return copy;
}
function serializeSaveObj(){
  if(typeof syncFogToSave==="function") syncFogToSave();
  S.world=curWorldKey();
  S.worldPos=S.worldPos||{};
  S.worldPos[S.world]={x:S.pos.x,y:S.pos.y};
  S.unlockedWorlds=S.unlockedWorlds||{kanto:1};
  S.unlockedWorlds.kanto=1;
  S.mapStr="";
  S.sparks=sparkles.map(function(p){return [p.x,p.y,p.type,p.amt,p.ballIdx===undefined?-1:p.ballIdx];});
  var hasTrans=(S.party||[]).concat(S.box||[]).some(function(p){ return p && p.st && p.st.origSp; });
  if(!hasTrans) return S;
  var out=Object.assign({}, S);
  out.party=(S.party||[]).map(_cleanPetForSave);
  out.box=(S.box||[]).map(_cleanPetForSave);
  return out;
}
function flushCloudSave(keepalive){
  clearTimeout(AUTH.syncTmr); AUTH.syncTmr=null;
  if(!AUTH.online || !AUTH.token || !S) return;
  AUTH.dirty=false;
  var payload=serializeSaveObj();
  apiReq("PUT", "/api/save", {save:payload}, !!keepalive).catch(function(err){
    if(err && err.status===401) storeAuthToken("","");
  });
}
var _moveSaveTmr=null;
function scheduleMoveSave(){
  clearTimeout(_moveSaveTmr);
  _moveSaveTmr=setTimeout(function(){ _moveSaveTmr=null; save(); }, 600);
}
function flushMoveSave(){
  if(_moveSaveTmr){ clearTimeout(_moveSaveTmr); _moveSaveTmr=null; save(); }
}
function save(){
  if(_moveSaveTmr){ clearTimeout(_moveSaveTmr); _moveSaveTmr=null; }
  try{
    var data=serializeSaveObj();
    localStorage.setItem(activeSaveKey(),JSON.stringify(data));
    if(AUTH.online && AUTH.token){
      AUTH.dirty=true;
      clearTimeout(AUTH.syncTmr);
      AUTH.syncTmr=setTimeout(function(){ flushCloudSave(false); }, 700);
    }
  }catch(e){}
}
/* 数据表换代后，旧存档里的宠物 id 可能已不存在 → 直接判废重开（避免队伍里出现幽灵宠） */
var SAVE_INVALID=false;
function savePetsAllValid(d){
  var all=(d.party||[]).concat(d.box||[]);
  for(var i=0;i<all.length;i++){ if(!byId(all[i].sp)) return false; }
  return true;
}
function normalizeSave(d){
  if(!d || typeof d!=="object") return null;
  if(!savePetsAllValid(d)){ SAVE_INVALID=true; return null; }
  if(d.v===2||d.v===3||d.v===4||d.v===5||d.v===6){
    d.discovered=d.discovered||{}; d.shinyDex=(d.shinyDex && typeof d.shinyDex==="object")?d.shinyDex:{}; d.dexClaimed=(d.dexClaimed && typeof d.dexClaimed==="object")?d.dexClaimed:{};
    d.party=Array.isArray(d.party)?d.party:[]; d.box=Array.isArray(d.box)?d.box:[];
    d.party.concat(d.box).forEach(function(p){ if(p && p.shiny && p.sp) d.shinyDex[p.sp]=1; });
    d.badges=Array.isArray(d.badges)?d.badges:[];
    d.tokens=Number(d.tokens||0);
    d.balls=padBalls(d.balls);
    d.items=(d.items && typeof d.items==="object")?d.items:{};
    if(d.items.mint>0){ d.coins=(d.coins||0)+Math.round(d.items.mint*180); delete d.items.mint; }
    else if("mint" in d.items){ delete d.items.mint; }
    d.held=(d.held && typeof d.held==="object")?d.held:{};
    var _nowEgg=Date.now();
    d.eggs=Array.isArray(d.eggs)?d.eggs.filter(function(eg){ return eg && byId(eg.sp); }).map(function(eg){
      eg.hatchMs=Math.max(1000, (typeof eg.hatchMs==="number"&&isFinite(eg.hatchMs)&&eg.hatchMs>0)?eg.hatchMs:1200000);
      eg.bornAt=(typeof eg.bornAt==="number"&&isFinite(eg.bornAt)&&eg.bornAt>0)?Math.min(eg.bornAt,_nowEgg):_nowEgg;
      return eg;
    }):[];
    d.repelSteps=Math.max(0, Number(d.repelSteps||0));
    d.amuletBattles=Math.max(0, Number(d.amuletBattles||0));
    d.expCharmBattles=Math.max(0, Number(d.expCharmBattles||0));
    d.bmStock=(d.bmStock && typeof d.bmStock==="object")?d.bmStock:{};
    d.world=(d.world&&WORLD_DATA[d.world])?d.world:"kanto";
    d.unlockedWorlds=(d.unlockedWorlds && typeof d.unlockedWorlds==="object") ? d.unlockedWorlds : {};
    d.unlockedWorlds.kanto=1;
    d.worldPos=d.worldPos||{};
    d.fog=(d.fog && typeof d.fog==="object")?d.fog:{};
    d.fogClaimed=(d.fogClaimed && typeof d.fogClaimed==="object")?d.fogClaimed:{};
    d.chests=(d.chests && typeof d.chests==="object")?d.chests:{};
    d.towerFloor=Math.max(1, Number(d.towerFloor||1));
    d.towerBest=Math.max(0, Number(d.towerBest||0));
    /* v100/v103：旧版（v<6）地图坐标直接迁到当前地区的新版官方起始镇，防卡进新版海域/山脉 */
    if(d.v<6){ d.worldPos={}; d.pos=null; }
    d.mapSeed=d.mapSeed||ri(1,999999);
    d.leagueIdx=d.leagueIdx||{};
    d.champions=d.champions||{};
    if(d.champion) d.champions.kanto=1;
    /* v99：旧版裸地形徽章（如 "mine"）自动升级为关都徽章 "kanto:mine" 并去重 */
    var _normBadges=[], _bSeen={};
    d.badges.forEach(function(b){
      var nb=(typeof b==="string"&&b.indexOf(":")<0)?("kanto:"+b):b;
      if(nb && !_bSeen[nb]){ _bSeen[nb]=1; _normBadges.push(nb); }
    });
    d.badges=_normBadges;
    var isOld=(d.v===2);                    /* v2 存档的血量是按旧公式（没有 HP_C）记的 */
    d.party.concat(d.box).forEach(function(p){
      if(p.trait && LEGACY_TRAIT_MAP[p.trait]) p.trait=LEGACY_TRAIT_MAP[p.trait];
      if(!p.trait || !TRAITS[p.trait]) p.trait=randTrait();
      p.sex=isDitto(p.sp)?"N":((p.sex==="M"||p.sex==="F")?p.sex:rollSex(p.sp));
      if(p.held && !HELD_ITEMS[p.held]) delete p.held;
      if(p.eggMove && !MOVES[p.eggMove]) delete p.eggMove;
      if(typeof ensureAbility==="function") ensureAbility(p, true);
      var sp=byId(p.sp);
      if(sp){
        p.lv=p.lv||1; p.exp=p.exp||0;
        var mx=maxHpOf(p);
        var v=isOld ? Math.round(mx*0.99) : (p.hp===undefined?mx:p.hp);
        p.hp=isOld ? clamp(v,1,mx) : clamp(v,0,mx);
        ensureMoves(p);
      }
    });
    var _maxUid=0;
    d.party.concat(d.box).forEach(function(p){ if(p && typeof p.uid==="number" && isFinite(p.uid) && p.uid>_maxUid) _maxUid=p.uid; });
    d.uidSeq=Math.max(Number(d.uidSeq)||1, _maxUid+1);
    var _nowHome=Date.now();
    d.box.forEach(function(p){
      if(!p) return;
      if(typeof p.homeTs!=="number" || !isFinite(p.homeTs) || p.homeTs<=0 || p.homeTs>_nowHome) p.homeTs=_nowHome;
      p.homeBank=Math.max(0, Number(p.homeBank||0));
    });
    d.v=6;
    if(typeof ensureStoryState==="function") ensureStoryState(d);
    return d;
  }
  if(d.v===1) return migrateV1(d);
  return null;
}
function load(key){
  try{
    var k=key||activeSaveKey();
    var raw=localStorage.getItem(k);
    if(!raw) return null;
    var d=JSON.parse(raw);
    var norm=normalizeSave(d);
    if(!norm && SAVE_INVALID){ try{ localStorage.removeItem(k); }catch(e){} }
    return norm;
  }catch(e){ return null; }
}
function applyLoadedSave(rawObj){
  clearTimeout(AUTH.syncTmr); AUTH.dirty=false;
  if(typeof cleanupActiveOverlaysAndTimers==="function") cleanupActiveOverlaysAndTimers();
  clearSectorCache();
  if(typeof resetFogCache==="function") resetFogCache();
  B=null; TB=null; SPB=null; sparkles=[];
  var norm=rawObj ? normalizeSave(rawObj) : null;
  S=norm || freshSave();
  var _wk=curWorldKey();
  map=genMap(_wk);
  LEAGUE_IDX=curLeagueIdx(_wk);
  var _wp=(S.worldPos&&S.worldPos[_wk])?S.worldPos[_wk]:S.pos;
  if(_wp&&typeof _wp.x==="number"&&typeof _wp.y==="number"&&_wp.x>=0&&_wp.y>=0&&_wp.x<MW&&_wp.y<MH&&!blocked(_wp.x,_wp.y)){
    S.pos={x:_wp.x,y:_wp.y};
  }else{
    S.pos={x:SPAWN.x,y:SPAWN.y};
  }
  syncHeroToPos();
  if(S.sparks&&S.sparks.length){
    var _sp=S.sparks.filter(function(a){ return a&&a[0]>=0&&a[1]>=0&&a[0]<MW&&a[1]<MH&&!blocked(a[0],a[1]); })
      .map(function(a){return {x:a[0],y:a[1],type:a[2],amt:a[3],ballIdx:a[4]};});
    if(_sp.length) sparkles=_sp;
  }
  if(!S.beaten) S.beaten={};
  S.party.concat(S.box).forEach(clearStatus);
  if(S.lead&&!selfPet()) S.lead=S.party.length?S.party[0].uid:null;
  checkUnlockWorldSpawn(true);
  if(typeof ensureRegionFogInit==="function") ensureRegionFogInit(_wk);
  updateHUD();
  initSideDocks();
  updateTitleScreen();
  updateAuthUI();
  if(!$("screen-world").classList.contains("hidden")){ updateWorldHint(); draw(); }
}

