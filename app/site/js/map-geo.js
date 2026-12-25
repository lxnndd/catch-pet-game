"use strict";
/* SECTION: map generation */
/* ══════════════════════════════════════════════════════════════
   v101 历代 9 大原版地区真实地理版图 + 地区美术主题 + 聚落与连续路桥网（350×250）
   ══════════════════════════════════════════════════════════════ */
var MAP_REG=[];
var MAP_AREA=null;
var CUR_AREAS=[];
var SPAWN_TOWN=null;
var EXTRA_TOWNS=[];
var WORLD_COLS=3, WORLD_ROWS=3, GLOBAL_W=MW*WORLD_COLS, GLOBAL_H=MH*WORLD_ROWS;
/* 3×3 无缝大世界版图布局（上：伽勒尔-神奥-合众；中：卡洛斯-城都═══关都；下：帕底亚-丰缘-阿罗拉） */
var WORLD_GRID=[
  ["galar","sinnoh","unova"],
  ["kalos","johto","kanto"],
  ["paldea","hoenn","alola"]
];
var WORLD_SLOT={};
for(var _wr=0;_wr<WORLD_ROWS;_wr++){
  for(var _wc=0;_wc<WORLD_COLS;_wc++){
    var _wkG=WORLD_GRID[_wr][_wc];
    WORLD_SLOT[_wkG]={col:_wc, row:_wr, ox:_wc*MW, oy:_wr*MH};
  }
}
/* 12 条官方邻接边界通路（关都↔城都、卡洛斯↔帕底亚为陆地直连，其余跨海区由跨海航桥相连） */
var WORLD_LINKS=[
  {a:"johto", sideA:"E",anchorA:"league",b:"kanto", sideB:"W",anchorB:"desert",coord:108,kind:"land",label:"都城山道"},
  {a:"kalos", sideA:"S",anchorA:"snow",  b:"paldea",sideB:"N",anchorB:"mine",  coord:245,kind:"land",label:"跨境山道"},
  {a:"galar", sideA:"S",anchorA:"spawn", b:"kalos", sideB:"N",anchorB:"flower",coord:175,kind:"sea", label:"海峡大桥"},
  {a:"sinnoh",sideA:"S",anchorA:"ocean", b:"johto", sideB:"N",anchorB:"snow",  coord:210,kind:"sea", label:"神都航桥"},
  {a:"johto", sideA:"S",anchorA:"forest",b:"hoenn", sideB:"N",anchorB:"flower",coord:182,kind:"sea", label:"南洋航桥"},
  {a:"kanto", sideA:"S",anchorA:"snow",  b:"alola", sideB:"N",anchorB:"ocean", coord:175,kind:"sea", label:"太平洋航桥"},
  {a:"unova", sideA:"S",anchorA:"spawn", b:"kanto", sideB:"N",anchorB:"ocean", coord:285,kind:"sea", label:"北洋航桥"},
  {a:"sinnoh",sideA:"E",anchorA:"league",b:"unova", sideB:"W",anchorB:"ocean", coord:110,kind:"sea", label:"北洋航桥"},
  {a:"hoenn", sideA:"E",anchorA:"desert",b:"alola", sideB:"W",anchorB:"spawn", coord:85, kind:"sea", label:"热带航桥"},
  {a:"kalos", sideA:"E",anchorA:"league",b:"johto", sideB:"W",anchorB:"ocean", coord:145,kind:"sea", label:"欧亚航桥"},
  {a:"galar", sideA:"E",anchorA:"forest",b:"sinnoh",sideB:"W",anchorB:"volcano",coord:120,kind:"sea",label:"北海航桥"},
  {a:"paldea",sideA:"E",anchorA:"ocean", b:"hoenn", sideB:"W",anchorB:"mine",  coord:120,kind:"sea", label:"南海航桥"}
];
function gatesOfWorld(wk){
  var out=[];
  var mk=function(side,coord,to,anchor,kind,label){
    var x=(side==="W")?0:((side==="E")?MW-1:coord);
    var y=(side==="N")?0:((side==="S")?MH-1:coord);
    var inX=(side==="W")?2:((side==="E")?MW-3:coord);
    var inY=(side==="N")?2:((side==="S")?MH-3:coord);
    return {side:side,coord:coord,to:to,anchor:anchor,kind:kind,label:label,x:x,y:y,inX:inX,inY:inY};
  };
  for(var i=0;i<WORLD_LINKS.length;i++){
    var lk=WORLD_LINKS[i];
    if(lk.a===wk) out.push(mk(lk.sideA,lk.coord,lk.b,lk.anchorA,lk.kind,lk.label));
    else if(lk.b===wk) out.push(mk(lk.sideB,lk.coord,lk.a,lk.anchorB,lk.kind,lk.label));
  }
  return out;
}
var SECTOR_CACHE={}, SECTOR_CACHE_SEED=null, CUR_GATES=[], _PREWARM_TMR=null;
function clearSectorCache(){
  SECTOR_CACHE={}; SECTOR_CACHE_SEED=null;
  if(_PREWARM_TMR){ clearTimeout(_PREWARM_TMR); _PREWARM_TMR=null; }
}
var KANTO_AREAS=[
  {id:"kanto_sea",name:"中央海湾·西南海域",lv:[22,42],desc:"海湾与近海水系宠出没",waterOnly:true,
   featured:["pk-072","pk-073","pk-129","pk-130","pk-118","pk-120","pk-116","pk-090","pk-131","pk-079","pk-061"],legendaries:[]},
  {id:"central_metro",name:"中部平原·彩虹金黄郊野",lv:[20,34],desc:"多样化平原与都会周边宠出没",shapes:[{rect:[0.00,0.00,1.00,1.00]}],
   featured:["pk-052","pk-037","pk-058","pk-063","pk-064","pk-096","pk-084","pk-133","pk-132","pk-070","pk-044","pk-017"],legendaries:[]},
  {id:"pewter_mtmoon",name:"深灰丘陵·月见山",lv:[8,18],desc:"岩石、洞穴与月见山稀客出没",shapes:[{rect:[0.16,0.00,0.56,0.26]}],
   featured:["pk-074","pk-041","pk-035","pk-046","pk-039","pk-027","pk-023","pk-095","pk-004"],legendaries:[]},
  {id:"cerulean_cape",name:"华蓝海角·北岸",lv:[13,24],desc:"河岸草水与北洞强敌出没",shapes:[{rect:[0.56,0.00,1.00,0.25]}],
   featured:["pk-063","pk-043","pk-069","pk-054","pk-079","pk-060","pk-098","pk-120","pk-081","pk-100","pk-004"],legendaries:["pk-145","pk-150"]},
  {id:"rock_tunnel",name:"岩山隧道·9/10号路",lv:[16,26],desc:"岩山隧道与发电厂电岩系出没",shapes:[{oval:[0.82,0.22,0.10,0.09]}],
   featured:["pk-066","pk-067","pk-095","pk-074","pk-081","pk-100","pk-041"],legendaries:["pk-145"]},
  {id:"vermilion_east",name:"枯叶港郊·11号路",lv:[18,30],desc:"港口郊野与东林小宠出没",shapes:[{rect:[0.58,0.46,1.00,0.80]}],
   featured:["pk-050","pk-096","pk-021","pk-084","pk-083","pk-143","pk-025","pk-100","pk-088","pk-109"],legendaries:[]},
  {id:"lavender_hills",name:"紫苑幽谷·宝可梦塔郊",lv:[22,36],desc:"幽灵与寂静岭地标宠出没",shapes:[{rect:[0.76,0.27,1.00,0.48]}],
   featured:["pk-092","pk-093","pk-104","pk-105","pk-096","pk-037","pk-058","pk-042"],legendaries:[]},
  {id:"cycling_road",name:"自行车道·西湾长堤",lv:[24,36],desc:"长堤疾风与毒火系宠出没",shapes:[{rect:[0.33,0.41,0.41,0.79]}],
   featured:["pk-084","pk-085","pk-021","pk-022","pk-077","pk-020","pk-109","pk-088"],legendaries:[]},
  {id:"safari_fuchsia",name:"狩猎地带·浅红郊野",lv:[28,42],desc:"狩猎区珍稀与龙系幼体出没",shapes:[{rect:[0.42,0.56,0.60,0.83]}],
   featured:["pk-128","pk-123","pk-127","pk-115","pk-113","pk-102","pk-111","pk-147","pk-148","pk-048","pk-030","pk-033"],legendaries:["pk-151"]},
  {id:"viridian_forest",name:"常磐森林·2号路",lv:[5,14],desc:"虫系密林与皮卡丘栖息地",shapes:[{rect:[0.16,0.26,0.33,0.51]}],
   featured:["pk-010","pk-011","pk-013","pk-014","pk-025","pk-029","pk-032","pk-056"],legendaries:[]},
  {id:"pallet_r1",name:"真新郊野·1号路",lv:[2,8],desc:"新手温和草丛小宠出没",shapes:[{rect:[0.14,0.51,0.31,0.75]}],
   featured:["pk-016","pk-019","pk-021","pk-043"],legendaries:[]},
  {id:"seafoam_islands",name:"双子岛·寒潮洞窟",lv:[34,48],desc:"海岛寒窟冰水系强敌出没",shoreStamp:true,shapes:[{oval:[0.41,0.90,0.08,0.07]}],
   featured:["pk-086","pk-087","pk-090","pk-091","pk-124","pk-080","pk-130","pk-131","pk-055"],legendaries:["pk-144"]},
  {id:"cinnabar_island",name:"红莲岛·火山遗迹",lv:[35,48],desc:"火山遗迹火系与古代化石宠出没",shoreStamp:true,shapes:[{oval:[0.24,0.89,0.09,0.08]}],
   featured:["pk-058","pk-037","pk-077","pk-078","pk-126","pk-088","pk-089","pk-109","pk-110","pk-140","pk-138","pk-142"],legendaries:["pk-151"]},
  {id:"victory_road",name:"冠军之路·石英高原",lv:[45,60],desc:"高原绝壁精英与最终进化型出没",shapes:[{rect:[0.00,0.00,0.17,0.58]}],
   featured:["pk-111","pk-112","pk-067","pk-068","pk-075","pk-076","pk-042","pk-095","pk-024","pk-028","pk-105","pk-149","pk-036","pk-040","pk-065","pk-094"],legendaries:["pk-146"]}
];
function areaAt(x,y){
  var ix=clamp(Math.floor(x),0,MW-1), iy=clamp(Math.floor(y),0,MH-1);
  if(MAP_AREA && CUR_AREAS && CUR_AREAS.length){
    var ar=CUR_AREAS[MAP_AREA[iy*MW+ix]];
    if(ar) return ar;
  }
  var r=regionAt(x,y);
  return {id:r, name:REGION_NAME[r]||"野外", lv:LV_RANGE[r]||[1,25], desc:"", featured:[], legendaries:null};
}
function regionAt(x,y){
  for(var _ti=0;_ti<TOWNS.length;_ti++){
    var _tt=TOWNS[_ti];
    if(Math.abs(x-_tt.x)<=9 && Math.abs(y-_tt.y)<=7) return _tt.region;
  }
  for(var _ei=0;_ei<EXTRA_TOWNS.length;_ei++){
    var _et=EXTRA_TOWNS[_ei];
    if(Math.abs(x-_et.x)<=7 && Math.abs(y-_et.y)<=5) return _et.region;
  }
  if(SPAWN_TOWN && Math.abs(x-SPAWN_TOWN.x)<=7 && Math.abs(y-SPAWN_TOWN.y)<=5) return "plain";
  var ix=clamp(Math.floor(x),0,MW-1), iy=clamp(Math.floor(y),0,MH-1);
  return MAP_REG[iy*MW+ix]||"plain";
}
function ringRegion(x,y){ return regionAt(x,y); }
var WORLD_THEME={
  kanto: {grassTex:"tex_grass_temperate",grassTint:"",grass1:"#7cc973",grass2:"#72bf6a",tall1:"#3b964c",tall2:"#2a7839",tree1:"#2a7a42",tree2:"#439a57",treeStyle:"oak", sand1:"#ebd59c",sand2:"#dfbe76",water1:"#5cb8eb",water2:"#8fd5f5",deep1:"#2668aa",deep2:"#3b84c7",road1:"#dec58e",road2:"#cfaf70",roofs:["#d94f3d","#3b7cc4","#d98b34","#6c9a42"],wall:"#f5efe0",snowOk:false,desertOk:false},
  johto: {grassTex:"tex_grass_temperate",grassTint:"rgba(180,210,90,0.06)",grass1:"#88c86e",grass2:"#7ebe64",tall1:"#448f48",tall2:"#307036",tree1:"#2f783e",tree2:"#c47d38",treeStyle:"oak", sand1:"#e7d29b",sand2:"#d7bc79",water1:"#54b0e0",water2:"#85ccf0",deep1:"#2562a0",deep2:"#397dbd",road1:"#dac18c",road2:"#caa868",roofs:["#8f543b","#3d6d8c","#b84a39","#7b6a9e"],wall:"#f4ecdb",snowOk:true, desertOk:false},
  hoenn: {grassTex:"tex_grass_tropical",grassTint:"rgba(60,210,120,0.05)",grass1:"#76d070",grass2:"#6cc566",tall1:"#3ca048",tall2:"#298034",tree1:"#258246",tree2:"#40a858",treeStyle:"palm",sand1:"#f4df9e",sand2:"#e5c572",water1:"#48c4ea",water2:"#87def7",deep1:"#1f6fb8",deep2:"#348cd1",road1:"#e4cb92",road2:"#d4b472",roofs:["#e05a47","#2f8fb5","#e0a838","#4ba66a"],wall:"#f8f3e6",snowOk:false,desertOk:true},
  sinnoh:{grassTex:"tex_grass_cold",grassTint:"rgba(100,150,180,0.07)",grass1:"#6db878",grass2:"#64ae6f",tall1:"#357f52",tall2:"#23623c",tree1:"#225c42",tree2:"#337657",treeStyle:"pine",sand1:"#ddd0aa",sand2:"#cab98b",water1:"#4f9fd4",water2:"#7ec2ec",deep1:"#235694",deep2:"#366fb2",road1:"#cfc2a2",road2:"#bdb08c",roofs:["#42679e","#9e4756","#5e7d5a","#8b6a48"],wall:"#efeadd",snowOk:true, desertOk:false},
  unova: {grassTex:"tex_grass_temperate",grassTint:"rgba(150,190,130,0.05)",grass1:"#78c27a",grass2:"#6fb872",tall1:"#3c8c4a",tall2:"#2a6f37",tree1:"#2c7640",tree2:"#469658",treeStyle:"oak", sand1:"#e6cf98",sand2:"#d5b874",water1:"#56a8d8",water2:"#84c8ef",deep1:"#275f9e",deep2:"#3b77bb",road1:"#d4c8ae",road2:"#beb298",roofs:["#3f6fa8","#c4493d","#6a7582","#d49538"],wall:"#f2efe8",snowOk:true, desertOk:true},
  kalos: {grassTex:"tex_grass_temperate",grassTint:"rgba(150,190,130,0.05)",grass1:"#84cf76",grass2:"#7ac46d",tall1:"#419a4c",tall2:"#2e7c38",tree1:"#2d8246",tree2:"#4ea45c",treeStyle:"oak", sand1:"#eee0b4",sand2:"#dec98f",water1:"#52b6e6",water2:"#86d3f5",deep1:"#2668aa",deep2:"#3d82c6",road1:"#e2cfa4",road2:"#d1ba88",roofs:["#4c6fa8","#c75878","#5c8f6e","#b88c4a"],wall:"#f7f2e8",snowOk:true, desertOk:false},
  alola: {grassTex:"tex_grass_tropical",grassTint:"rgba(60,210,120,0.05)",grass1:"#72d66b",grass2:"#67ca61",tall1:"#39a446",tall2:"#268232",tree1:"#248e44",tree2:"#44b258",treeStyle:"palm",sand1:"#f8e8b4",sand2:"#ebd188",water1:"#3ecce8",water2:"#84e5f7",deep1:"#1b74bc",deep2:"#3090d8",road1:"#ebd6a2",road2:"#d9be82",roofs:["#e36446","#2aa3b8","#e6a832","#4db076"],wall:"#faf5ea",snowOk:true, desertOk:true},
  galar: {grassTex:"tex_grass_cold",grassTint:"rgba(100,150,180,0.07)",grass1:"#6ab572",grass2:"#60ab68",tall1:"#387e4b",tall2:"#266037",tree1:"#256143",tree2:"#387e59",treeStyle:"pine",sand1:"#dcd1b2",sand2:"#c7b892",water1:"#4c96c8",water2:"#7cbbe2",deep1:"#21518a",deep2:"#336aa8",road1:"#cdc2a8",road2:"#b8ac90",roofs:["#8f4842","#4c6078","#6b5b7b","#3f7868"],wall:"#efeae0",snowOk:true, desertOk:true},
  paldea:{grassTex:"tex_grass_temperate",grassTint:"rgba(210,180,100,0.05)",grass1:"#86cc6a",grass2:"#7cc160",tall1:"#459342",tall2:"#30742f",tree1:"#33803e",tree2:"#589e4e",treeStyle:"oak", sand1:"#eed08d",sand2:"#dcb464",water1:"#48b6e4",water2:"#7fd2f3",deep1:"#2264ab",deep2:"#377ec7",road1:"#e0c28c",road2:"#cea96c",roofs:["#d4623c","#4278b0","#c99838","#5d8f58"],wall:"#f7efe0",snowOk:true, desertOk:true}
};
var WORLD_GEO={
  kanto:{
    /* 关都原版地理版图：北/西山地连接陆缘，中部城市群紧邻中央大海湾与西南海，含都城瀑布/华蓝海角/狩猎半岛/紫苑镇 */
    land:[
      {poly:[[0.00,0.00],[0.74,0.00],[0.74,0.04],[0.90,0.04],[0.90,0.11],[0.99,0.12],[0.99,0.75],[0.78,0.78],[0.70,0.82],[0.42,0.82],[0.35,0.77],[0.34,0.72],[0.27,0.72],[0.17,0.72],[0.16,0.58],[0.00,0.58]]},
      {oval:[0.24,0.89,0.062,0.058]},
      {oval:[0.41,0.90,0.052,0.042]}
    ],
    cut:[
      {rect:[0.40,0.44,0.60,0.57]},
      {rect:[0.40,0.56,0.45,0.75]},
      {rect:[0.56,0.56,0.71,0.68]},
      {rect:[0.28,0.46,0.34,0.78]},
      {rect:[0.69,0.11,0.90,0.145]},
      {rect:[0.75,0.00,1.00,0.04]},
      {rect:[0.90,0.00,1.00,0.12]},
      {poly:[[0.74,0.77],[1.00,0.73],[1.00,1.00],[0.68,1.00]]}
    ],
    spawn:{name:"真新镇",x:0.23,y:0.64},
    league:[0.12,0.10],
    towns:{
      mine:[0.25,0.21],
      desert:[0.24,0.45],
      volcano:[0.24,0.89],
      forest:[0.48,0.36],
      flower:[0.65,0.36],
      ocean:[0.65,0.18],
      plain:[0.65,0.55],
      snow:[0.50,0.76]
    },
    extraTowns:[
      {key:"lavender",name:"紫苑镇",x:0.88,y:0.36,region:"flower",tower:true}
    ],
    mountains:[
      {rect:[0.00,0.00,0.62,0.11]},
      {oval:[0.45,0.13,0.10,0.06]},
      {rect:[0.00,0.00,0.16,0.48]},
      {oval:[0.82,0.22,0.08,0.08]}
    ],
    forests:[
      {rect:[0.18,0.27,0.31,0.39]},
      {oval:[0.48,0.27,0.11,0.06]},
      {oval:[0.79,0.50,0.10,0.11]},
      {oval:[0.50,0.63,0.06,0.06]}
    ],
    waterfalls:[
      {x0:0.065,y0:0.46,x1:0.105,y1:0.59}
    ],
    piers:[
      {x:0.66,y0:0.59,y1:0.65,barHalf:4}
    ],
    zones:[
      {reg:"plain",oval:[0.24,0.59,0.11,0.13]},
      {reg:"plain",oval:[0.69,0.53,0.11,0.10]},
      {reg:"desert",oval:[0.19,0.45,0.09,0.11]},
      {reg:"forest",oval:[0.24,0.33,0.08,0.08]},
      {reg:"forest",oval:[0.48,0.29,0.11,0.08]},
      {reg:"forest",oval:[0.50,0.63,0.07,0.07]},
      {reg:"forest",oval:[0.79,0.50,0.10,0.10]},
      {reg:"mine",oval:[0.38,0.15,0.16,0.09]},
      {reg:"mine",oval:[0.09,0.24,0.09,0.20]},
      {reg:"mine",oval:[0.82,0.22,0.09,0.09]},
      {reg:"flower",oval:[0.65,0.36,0.12,0.08]},
      {reg:"flower",oval:[0.86,0.36,0.09,0.10]},
      {reg:"water",oval:[0.76,0.09,0.11,0.06]},
      {reg:"water",oval:[0.84,0.66,0.07,0.09]},
      {reg:"snow",oval:[0.41,0.90,0.065,0.055]},
      {reg:"snow",oval:[0.50,0.76,0.08,0.055]},
      {reg:"volcano",oval:[0.24,0.89,0.075,0.07]}
    ],
    routes:[
      ["spawn","desert"],
      ["desert","mine"],
      ["desert","league",[[0.12,0.45],[0.12,0.26]]],
      ["mine","ocean",[[0.44,0.20]]],
      ["ocean",[0.84,0.08],[[0.65,0.08]]],
      ["ocean","flower"],
      ["forest","flower"],
      ["flower","plain"],
      ["flower","lavender"],
      ["ocean","lavender",[[0.84,0.18]]],
      ["forest","snow",[[0.36,0.42],[0.36,0.75]]],
      ["plain","lavender",[[0.80,0.53]]],
      ["lavender","snow",[[0.88,0.58],[0.80,0.76]]],
      ["spawn","volcano"],
      ["snow","volcano",[[0.41,0.90]]]
    ]
  },
  johto:{
    land:[
      {poly:[[0.24,0.12],[0.94,0.12],[0.94,0.86],[0.42,0.88],[0.32,0.74],[0.26,0.54],[0.22,0.30]]},
      {rect:[0.90,0.12,1.00,0.58]},
      {oval:[0.14,0.72,0.08,0.14]},
      {oval:[0.24,0.76,0.04,0.05]}
    ],
    cut:[
      {oval:[0.69,0.15,0.06,0.04]},
      {oval:[0.22,0.64,0.04,0.08]}
    ],
    spawn:{name:"若叶镇",x:0.86,y:0.78},
    league:[0.90,0.56],
    towns:{
      plain:[0.67,0.48],
      forest:[0.52,0.80],
      flower:[0.36,0.62],
      mine:[0.52,0.30],
      ocean:[0.14,0.72],
      desert:[0.27,0.46],
      snow:[0.69,0.24],
      volcano:[0.86,0.32]
    },
    zones:[
      {reg:"plain",oval:[0.74,0.62,0.14,0.16]},
      {reg:"forest",oval:[0.52,0.78,0.12,0.09]},
      {reg:"flower",oval:[0.38,0.58,0.10,0.10]},
      {reg:"mine",oval:[0.50,0.30,0.12,0.10]},
      {reg:"desert",oval:[0.30,0.36,0.09,0.12]},
      {reg:"water",oval:[0.68,0.21,0.08,0.07]},
      {reg:"water",oval:[0.60,0.44,0.07,0.08]},
      {reg:"snow",oval:[0.74,0.21,0.10,0.07]},
      {reg:"volcano",oval:[0.86,0.32,0.08,0.09]}
    ],
    routes:[
      ["spawn","forest"],
      ["forest","flower",[[0.40,0.78]]],
      ["flower","desert"],
      ["desert","mine",[[0.36,0.30]]],
      ["mine","plain"],
      ["plain","spawn"],
      ["mine","snow"],
      ["snow","volcano"],
      ["volcano","plain",[[0.82,0.44]]],
      ["plain","league"],
      ["desert","ocean",[[0.18,0.56]]],
      ["flower","ocean",[[0.25,0.72]]]
    ]
  },
  hoenn:{
    land:[
      {poly:[[0.08,0.18],[0.62,0.14],[0.60,0.42],[0.52,0.62],[0.45,0.82],[0.16,0.82],[0.09,0.62]]},
      {oval:[0.22,0.90,0.065,0.06]},
      {oval:[0.73,0.60,0.07,0.08]},
      {oval:[0.84,0.38,0.075,0.08]},
      {oval:[0.90,0.76,0.065,0.10]},
      {oval:[0.58,0.80,0.05,0.05]}
    ],
    cut:[
      {oval:[0.44,0.70,0.04,0.08]}
    ],
    spawn:{name:"未白镇",x:0.36,y:0.78},
    league:[0.90,0.76],
    towns:{
      forest:[0.22,0.68],
      ocean:[0.22,0.90],
      mine:[0.15,0.46],
      volcano:[0.30,0.30],
      plain:[0.42,0.50],
      flower:[0.54,0.24],
      desert:[0.84,0.38],
      snow:[0.73,0.60]
    },
    zones:[
      {reg:"plain",oval:[0.38,0.64,0.11,0.14]},
      {reg:"forest",oval:[0.20,0.62,0.09,0.10]},
      {reg:"mine",oval:[0.16,0.40,0.08,0.11]},
      {reg:"volcano",oval:[0.29,0.29,0.09,0.09]},
      {reg:"desert",oval:[0.42,0.36,0.07,0.08]},
      {reg:"water",oval:[0.48,0.36,0.06,0.11]},
      {reg:"water",oval:[0.30,0.56,0.06,0.06]},
      {reg:"flower",oval:[0.53,0.25,0.08,0.08]},
      {reg:"snow",oval:[0.74,0.58,0.07,0.07]},
      {reg:"snow",oval:[0.84,0.26,0.05,0.05]}
    ],
    routes:[
      ["spawn","forest"],
      ["forest","mine"],
      ["mine","volcano",[[0.18,0.28]]],
      ["volcano","plain",[[0.40,0.38]]],
      ["plain","flower",[[0.52,0.38]]],
      ["forest","ocean"],
      ["ocean","spawn",[[0.36,0.88]]],
      ["plain","desert",[[0.64,0.44]]],
      ["desert","snow"],
      ["snow","league"],
      ["ocean","snow",[[0.58,0.80]]]
    ]
  },
  sinnoh:{
    land:[
      {poly:[[0.20,0.44],[0.50,0.07],[0.64,0.20],[0.78,0.40],[0.90,0.70],[0.62,0.86],[0.24,0.88],[0.11,0.66]]},
      {oval:[0.12,0.34,0.05,0.06]},
      {oval:[0.80,0.18,0.11,0.10]},
      {oval:[0.89,0.42,0.065,0.09]}
    ],
    cut:[
      {oval:[0.16,0.78,0.04,0.04]},
      {oval:[0.72,0.72,0.045,0.04]},
      {oval:[0.39,0.16,0.04,0.04]}
    ],
    spawn:{name:"双叶镇",x:0.24,y:0.84},
    league:[0.89,0.42],
    towns:{
      volcano:[0.15,0.62],
      mine:[0.35,0.68],
      forest:[0.34,0.40],
      snow:[0.50,0.13],
      flower:[0.55,0.56],
      ocean:[0.60,0.79],
      desert:[0.76,0.50],
      plain:[0.86,0.68]
    },
    zones:[
      {reg:"plain",oval:[0.26,0.78,0.09,0.09]},
      {reg:"mine",oval:[0.44,0.48,0.06,0.22]},
      {reg:"forest",oval:[0.32,0.42,0.10,0.12]},
      {reg:"flower",oval:[0.54,0.56,0.10,0.10]},
      {reg:"snow",oval:[0.50,0.17,0.14,0.10]},
      {reg:"desert",oval:[0.75,0.48,0.10,0.12]},
      {reg:"water",oval:[0.21,0.74,0.06,0.05]},
      {reg:"water",oval:[0.64,0.70,0.09,0.07]},
      {reg:"volcano",oval:[0.81,0.18,0.08,0.08]},
      {reg:"volcano",oval:[0.15,0.60,0.07,0.08]}
    ],
    routes:[
      ["spawn","mine"],
      ["mine","volcano"],
      ["mine","forest"],
      ["forest","snow",[[0.44,0.26]]],
      ["mine","flower"],
      ["flower","ocean"],
      ["ocean","plain",[[0.74,0.78]]],
      ["plain","desert"],
      ["desert","flower"],
      ["plain","league",[[0.88,0.56]]]
    ]
  },
  unova:{
    land:[
      {poly:[[0.12,0.10],[0.88,0.10],[0.92,0.86],[0.72,0.88],[0.66,0.84],[0.56,0.84],[0.49,0.86],[0.40,0.84],[0.30,0.86],[0.12,0.80]]}
    ],
    cut:[
      {poly:[[0.33,0.34],[0.39,0.34],[0.37,0.92],[0.27,0.92]]},
      {poly:[[0.59,0.34],[0.65,0.34],[0.68,0.92],[0.59,0.92]]},
      {oval:[0.50,0.36,0.04,0.04]}
    ],
    spawn:{name:"鹿子镇",x:0.88,y:0.82},
    league:[0.50,0.11],
    towns:{
      plain:[0.84,0.60],
      forest:[0.74,0.80],
      flower:[0.49,0.78],
      desert:[0.49,0.48],
      mine:[0.20,0.56],
      ocean:[0.18,0.32],
      snow:[0.38,0.24],
      volcano:[0.64,0.26]
    },
    zones:[
      {reg:"plain",oval:[0.84,0.68,0.09,0.15]},
      {reg:"forest",oval:[0.74,0.78,0.09,0.09]},
      {reg:"flower",oval:[0.49,0.74,0.08,0.10]},
      {reg:"desert",oval:[0.49,0.54,0.09,0.10]},
      {reg:"mine",oval:[0.20,0.52,0.10,0.14]},
      {reg:"water",oval:[0.26,0.42,0.06,0.09]},
      {reg:"water",oval:[0.48,0.30,0.07,0.06]},
      {reg:"snow",oval:[0.38,0.22,0.10,0.08]},
      {reg:"volcano",oval:[0.74,0.32,0.12,0.10]}
    ],
    routes:[
      ["spawn","plain"],
      ["plain","forest"],
      ["forest","flower"],
      ["flower","desert"],
      ["desert","mine"],
      ["mine","ocean"],
      ["ocean","snow"],
      ["snow","volcano"],
      ["volcano","desert"],
      ["snow","league"],
      ["volcano","league"],
      ["plain","volcano",[[0.78,0.42]]]
    ]
  },
  kalos:{
    land:[
      {poly:[[0.50,0.06],[0.65,0.28],[0.90,0.34],[0.72,0.56],[0.83,0.88],[0.50,0.78],[0.20,0.86],[0.28,0.58],[0.10,0.34],[0.35,0.28]]},
      {rect:[0.64,0.78,0.78,1.00]}
    ],
    cut:[
      {oval:[0.15,0.48,0.06,0.07]},
      {oval:[0.42,0.40,0.03,0.03]}
    ],
    spawn:{name:"朝香镇",x:0.46,y:0.78},
    league:[0.85,0.58],
    towns:{
      forest:[0.56,0.66],
      mine:[0.24,0.62],
      ocean:[0.16,0.38],
      plain:[0.34,0.22],
      volcano:[0.50,0.46],
      flower:[0.58,0.20],
      desert:[0.82,0.36],
      snow:[0.73,0.78]
    },
    zones:[
      {reg:"plain",oval:[0.42,0.68,0.10,0.12]},
      {reg:"forest",oval:[0.56,0.66,0.10,0.09]},
      {reg:"mine",oval:[0.24,0.62,0.09,0.11]},
      {reg:"water",oval:[0.50,0.34,0.08,0.07]},
      {reg:"water",oval:[0.28,0.44,0.06,0.07]},
      {reg:"flower",oval:[0.58,0.21,0.10,0.09]},
      {reg:"desert",oval:[0.80,0.38,0.09,0.09]},
      {reg:"snow",oval:[0.73,0.76,0.10,0.10]},
      {reg:"volcano",oval:[0.50,0.48,0.09,0.08]}
    ],
    routes:[
      ["spawn","forest"],
      ["forest","volcano"],
      ["spawn","mine",[[0.34,0.72]]],
      ["mine","ocean"],
      ["ocean","plain"],
      ["plain","volcano"],
      ["volcano","flower"],
      ["flower","desert"],
      ["volcano","desert"],
      ["desert","league"],
      ["league","snow"],
      ["snow","forest"]
    ]
  },
  alola:{
    land:[
      {oval:[0.20,0.28,0.13,0.15]},
      {oval:[0.49,0.25,0.14,0.17]},
      {rect:[0.31,0.50,0.39,0.57]},
      {oval:[0.77,0.56,0.17,0.26]},
      {oval:[0.22,0.79,0.14,0.14]}
    ],
    cut:[
      {oval:[0.42,0.22,0.03,0.04]}
    ],
    spawn:{name:"好奥乐市",x:0.24,y:0.34},
    league:[0.84,0.50],
    towns:{
      plain:[0.15,0.22],
      ocean:[0.42,0.15],
      volcano:[0.56,0.22],
      forest:[0.42,0.33],
      mine:[0.55,0.39],
      flower:[0.71,0.39],
      desert:[0.72,0.65],
      snow:[0.22,0.79]
    },
    zones:[
      {reg:"plain",oval:[0.20,0.28,0.11,0.12]},
      {reg:"water",oval:[0.42,0.21,0.06,0.08]},
      {reg:"water",oval:[0.16,0.78,0.06,0.06]},
      {reg:"volcano",oval:[0.56,0.22,0.07,0.08]},
      {reg:"forest",oval:[0.42,0.33,0.07,0.07]},
      {reg:"mine",oval:[0.55,0.38,0.07,0.07]},
      {reg:"flower",oval:[0.71,0.40,0.08,0.08]},
      {reg:"desert",oval:[0.72,0.66,0.09,0.10]},
      {reg:"snow",oval:[0.84,0.50,0.08,0.10]},
      {reg:"snow",oval:[0.23,0.79,0.08,0.08]}
    ],
    routes:[
      ["spawn","plain"],
      ["spawn","forest",[[0.33,0.34]]],
      ["forest","ocean"],
      ["ocean","volcano"],
      ["volcano","mine"],
      ["mine","forest"],
      ["mine","flower"],
      ["flower","desert"],
      ["flower","league"],
      ["desert","league"],
      ["spawn","snow",[[0.35,0.54]]],
      ["desert","snow",[[0.50,0.76]]]
    ]
  },
  galar:{
    land:[
      {poly:[[0.34,0.06],[0.62,0.06],[0.67,0.22],[0.71,0.44],[0.69,0.68],[0.67,0.92],[0.34,0.94],[0.29,0.74],[0.31,0.46],[0.28,0.26]]},
      {oval:[0.85,0.48,0.07,0.10]}
    ],
    cut:[
      {oval:[0.58,0.64,0.035,0.035]},
      {oval:[0.42,0.52,0.035,0.035]}
    ],
    spawn:{name:"化朗镇",x:0.49,y:0.89},
    league:[0.48,0.11],
    towns:{
      plain:[0.36,0.74],
      ocean:[0.61,0.74],
      volcano:[0.49,0.59],
      desert:[0.35,0.48],
      flower:[0.35,0.30],
      mine:[0.53,0.36],
      forest:[0.66,0.45],
      snow:[0.60,0.21]
    },
    zones:[
      {reg:"plain",oval:[0.44,0.78,0.12,0.12]},
      {reg:"water",oval:[0.49,0.66,0.10,0.08]},
      {reg:"volcano",oval:[0.49,0.57,0.08,0.07]},
      {reg:"desert",oval:[0.35,0.48,0.07,0.08]},
      {reg:"flower",oval:[0.35,0.30,0.08,0.09]},
      {reg:"mine",oval:[0.53,0.36,0.08,0.08]},
      {reg:"forest",oval:[0.66,0.46,0.07,0.08]},
      {reg:"snow",oval:[0.57,0.19,0.12,0.09]}
    ],
    routes:[
      ["spawn","plain"],
      ["spawn","ocean"],
      ["plain","volcano"],
      ["ocean","volcano"],
      ["volcano","desert"],
      ["desert","flower"],
      ["flower","mine"],
      ["volcano","mine"],
      ["mine","forest"],
      ["mine","snow"],
      ["forest","snow"],
      ["snow","league"]
    ]
  },
  paldea:{
    land:[
      {poly:[[0.14,0.16],[0.48,0.10],[0.86,0.16],[0.91,0.48],[0.80,0.84],[0.50,0.92],[0.16,0.84],[0.10,0.48]]},
      {rect:[0.64,0.00,0.78,0.20]}
    ],
    cut:[
      {oval:[0.50,0.48,0.12,0.13],crater:true},
      {oval:[0.22,0.24,0.06,0.05]}
    ],
    spawn:{name:"小匙镇",x:0.50,y:0.87},
    league:[0.34,0.14],
    towns:{
      volcano:[0.18,0.79],
      forest:[0.31,0.71],
      flower:[0.70,0.73],
      ocean:[0.84,0.50],
      desert:[0.16,0.50],
      plain:[0.33,0.31],
      snow:[0.55,0.18],
      mine:[0.77,0.25]
    },
    zones:[
      {reg:"plain",oval:[0.50,0.76,0.12,0.10]},
      {reg:"forest",oval:[0.30,0.72,0.10,0.09]},
      {reg:"volcano",oval:[0.18,0.78,0.08,0.09]},
      {reg:"desert",oval:[0.16,0.50,0.09,0.12]},
      {reg:"water",oval:[0.24,0.26,0.08,0.07]},
      {reg:"water",oval:[0.64,0.62,0.06,0.06]},
      {reg:"flower",oval:[0.72,0.72,0.10,0.10]},
      {reg:"mine",oval:[0.77,0.27,0.10,0.10]},
      {reg:"snow",oval:[0.56,0.19,0.13,0.09]}
    ],
    routes:[
      ["spawn","forest",[[0.50,0.68]]],
      ["spawn","flower",[[0.50,0.68]]],
      ["forest","volcano"],
      ["volcano","desert"],
      ["desert","plain"],
      ["plain","league"],
      ["league","snow"],
      ["snow","mine"],
      ["mine","ocean"],
      ["ocean","flower"],
      ["forest","desert"]
    ]
  }
};
function _makeRng(seed){
  var a=(seed>>>0)||1;
  return function(){
    a=(a+0x6D2B79F5)|0;
    var t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
