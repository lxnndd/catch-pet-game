"use strict";
var GAME_VERSION="1.7.0";
/* SECTION: constants */
var MW=350, MH=250, T={PATH:0,GRASS:1,TALL:2,TREE:3,WATER:4,HOSP:5,LAVA:6,ROCK:7,DEEP:8,FLOWER:9,SNOW:10,GYM:11,LEAGUE:12,ROCKFLOOR:13,TOWN:14,STREET:15,SAND:16,BRIDGE:17,HOUSE:18,FENCE:19,SIGN:20,WATERFALL:21,BLACKMARKET:22};
/* v18：地图放大到 216×156（面积 9 倍），中心广场出生，医院在广场旁 */
var MAP_CX=Math.floor(MW/2), MAP_CY=Math.floor(MH/2);
/* 地区等级段（用户定稿）：野怪等级 = clamp(玩家最强宠等级±3, 该地区下限, 上限) */
var LV_RANGE={plain:[1,25],forest:[1,25],water:[1,25],flower:[1,35],mine:[1,45],desert:[1,55],ocean:[1,65],volcano:[1,75],snow:[1,75]};   /* v28：地区下限统一为 1 —— 地区只决定等级上限，低阶宠以低等级出现在高级地区 */
/* 坐标与 9 大地区一一对应：火山在西南、海洋在最东，中间隔着平原与矿山，彼此不挨着 */
var HOSP={x:MAP_CX+8,y:MAP_CY-3}, BLACKMARKET_POS=null;
/* ══ v19 城镇 / 道馆 / 徽章 ══
   8 座城镇（水畔没有），每座一个 🏥医院 + 一个道馆；道馆对战暂为占位，徽章系统已就位，攒满 8 枚可挑战联盟大赛。 */
var TOWNS=[];
var TOWN_HW=10, TOWN_HH=8;   /* v29c：城镇安全区半径（与 buildTown 的树围栏一致） */
/* ══ v99 原版宝可梦 9 大地区 + 72 座道馆 + 9 大联盟体系 ══
   地区按世代划分：关都(1~151) / 城都(152~251) / 丰缘(252~386) / 神奥(387~493) / 合众(494~649)
                  卡洛斯(650~721) / 阿罗拉(722~809) / 伽勒尔(810~905) / 帕底亚(906~1025)
   每个地区各有独立地图、8 座官方城镇与道馆（阿罗拉为诸岛试炼/大考验）以及本地区四天王与冠军。 */
var WORLD_KEYS=["kanto","johto","hoenn","sinnoh","unova","kalos","alola","galar","paldea"];
var WORLD_DATA={
  kanto:{
    name:"关都", gen:1, dex:"1~151", leagueName:"石英高原联盟",
    gyms:[
      {biome:"mine",    town:"深灰市", gym:"深灰道馆", leader:"小刚",   type:"rock",    badge:"灰色徽章", team:[["pk-074",12],["pk-095",14]]},
      {biome:"ocean",   town:"华蓝市", gym:"华蓝道馆", leader:"小霞",   type:"water",   badge:"蓝色徽章", team:[["pk-120",18],["pk-121",21]]},
      {biome:"plain",   town:"枯叶市", gym:"枯叶道馆", leader:"马志士", type:"elec",    badge:"橙色徽章", team:[["pk-100",21],["pk-025",18],["pk-026",24]]},
      {biome:"forest",  town:"彩虹市", gym:"彩虹道馆", leader:"莉佳",   type:"grass",   badge:"彩虹徽章", team:[["pk-071",29],["pk-114",24],["pk-045",29]]},
      {biome:"snow",    town:"浅红市", gym:"浅红道馆", leader:"阿桔",   type:"poison",  badge:"粉红徽章", team:[["pk-109",37],["pk-089",39],["pk-109",37],["pk-110",43]]},
      {biome:"flower",  town:"金黄市", gym:"金黄道馆", leader:"娜姿",   type:"psychic", badge:"金色徽章", team:[["pk-064",38],["pk-122",37],["pk-049",38],["pk-065",43]]},
      {biome:"volcano", town:"红莲镇", gym:"红莲道馆", leader:"夏伯",   type:"fire",    badge:"深红徽章", team:[["pk-058",42],["pk-077",40],["pk-078",42],["pk-059",47]]},
      {biome:"desert",  town:"常磐市", gym:"常磐道馆", leader:"坂木",   type:"ground",  badge:"绿色徽章", team:[["pk-111",45],["pk-051",42],["pk-031",44],["pk-034",45],["pk-111",50]]}
    ],
    e4:[
      {name:"科拿", title:"四天王", type:"ice",    team:[["pk-087",52],["pk-091",51],["pk-080",52],["pk-124",54],["pk-131",54]]},
      {name:"希巴", title:"四天王", type:"fight",  team:[["pk-095",51],["pk-107",53],["pk-106",53],["pk-095",54],["pk-068",56]]},
      {name:"菊子", title:"四天王", type:"ghost",  team:[["pk-094",54],["pk-042",54],["pk-093",53],["pk-024",56],["pk-094",58]]},
      {name:"阿渡", title:"四天王", type:"dragon", team:[["pk-130",56],["pk-148",54],["pk-148",54],["pk-142",58],["pk-149",60]]},
      {name:"青绿", title:"冠军",   type:"nor",    team:[["pk-018",59],["pk-065",57],["pk-112",59],["pk-103",59],["pk-130",61],["pk-006",63]]}
    ]
  },
  johto:{
    name:"城都", gen:2, dex:"152~251", leagueName:"城都石英联盟",
    gyms:[
      {biome:"plain",   town:"桔梗市", gym:"桔梗道馆", leader:"阿速", type:"flying", badge:"飞翼徽章", team:[["pk-016",9],["pk-017",13]]},
      {biome:"forest",  town:"桧皮镇", gym:"桧皮道馆", leader:"阿笔", type:"bug",    badge:"昆虫徽章", team:[["pk-011",15],["pk-014",15],["pk-123",17]]},
      {biome:"flower",  town:"满金市", gym:"满金道馆", leader:"小茜", type:"nor",    badge:"标准徽章", team:[["pk-035",17],["pk-241",19]]},
      {biome:"mine",    town:"圆朱市", gym:"圆朱道馆", leader:"松叶", type:"ghost",  badge:"魅影徽章", team:[["pk-092",21],["pk-093",21],["pk-094",25],["pk-093",23]]},
      {biome:"ocean",   town:"湛蓝市", gym:"湛蓝道馆", leader:"阿四", type:"fight",  badge:"打击徽章", team:[["pk-057",29],["pk-062",31]]},
      {biome:"desert",  town:"浅葱市", gym:"浅葱道馆", leader:"阿蜜", type:"steel",  badge:"钢铁徽章", team:[["pk-081",30],["pk-081",30],["pk-208",35]]},
      {biome:"snow",    town:"卡吉镇", gym:"卡吉道馆", leader:"柳伯", type:"ice",    badge:"冰冻徽章", team:[["pk-086",30],["pk-087",32],["pk-221",34]]},
      {biome:"volcano", town:"烟墨市", gym:"烟墨道馆", leader:"小椿", type:"dragon", badge:"升龙徽章", team:[["pk-130",38],["pk-148",38],["pk-148",38],["pk-230",41]]}
    ],
    e4:[
      {name:"一树", title:"四天王", type:"psychic", team:[["pk-178",40],["pk-124",41],["pk-103",41],["pk-080",41],["pk-178",42]]},
      {name:"阿桔", title:"四天王", type:"poison",  team:[["pk-168",40],["pk-205",43],["pk-089",42],["pk-049",41],["pk-169",44]]},
      {name:"希巴", title:"四天王", type:"fight",   team:[["pk-237",42],["pk-107",42],["pk-106",42],["pk-095",43],["pk-068",46]]},
      {name:"梨花", title:"四天王", type:"dark",    team:[["pk-197",42],["pk-045",42],["pk-198",44],["pk-094",45],["pk-229",47]]},
      {name:"阿渡", title:"冠军",   type:"dragon",  team:[["pk-130",46],["pk-149",49],["pk-149",49],["pk-142",48],["pk-006",48],["pk-149",50]]}
    ]
  },
  hoenn:{
    name:"丰缘", gen:3, dex:"252~386", leagueName:"彩幽联盟",
    gyms:[
      {biome:"mine",    town:"卡那兹市", gym:"卡那兹道馆", leader:"杜娟",   type:"rock",    badge:"岩石徽章", team:[["pk-074",12],["pk-299",14]]},
      {biome:"ocean",   town:"武斗镇",   gym:"武斗道馆",   leader:"藤树",   type:"fight",   badge:"拳击徽章", team:[["pk-066",16],["pk-296",16]]},
      {biome:"plain",   town:"紫堇市",   gym:"紫堇道馆",   leader:"铁旋",   type:"elec",    badge:"电力徽章", team:[["pk-081",19],["pk-100",19],["pk-082",21]]},
      {biome:"volcano", town:"釜炎镇",   gym:"釜炎道馆",   leader:"亚莎",   type:"fire",    badge:"烈焰徽章", team:[["pk-218",26],["pk-322",26],["pk-324",28]]},
      {biome:"forest",  town:"橙华市",   gym:"橙华道馆",   leader:"千里",   type:"nor",     badge:"天秤徽章", team:[["pk-287",28],["pk-288",28],["pk-289",30]]},
      {biome:"flower",  town:"茵郁市",   gym:"茵郁道馆",   leader:"娜琪",   type:"flying",  badge:"白羽徽章", team:[["pk-277",33],["pk-279",33],["pk-227",33],["pk-334",35]]},
      {biome:"desert",  town:"绿岭市",   gym:"绿岭道馆",   leader:"枫与南", type:"psychic", badge:"心灵徽章", team:[["pk-337",42],["pk-338",42]]},
      {biome:"snow",    town:"琉璃市",   gym:"琉璃道馆",   leader:"米可利", type:"water",   badge:"雨滴徽章", team:[["pk-370",40],["pk-340",42],["pk-364",40],["pk-119",42],["pk-350",43]]}
    ],
    e4:[
      {name:"花月", title:"四天王", type:"dark",   team:[["pk-262",46],["pk-275",48],["pk-332",46],["pk-319",48],["pk-359",49]]},
      {name:"芙蓉", title:"四天王", type:"ghost",  team:[["pk-356",48],["pk-354",49],["pk-302",50],["pk-354",49],["pk-356",51]]},
      {name:"波妮", title:"四天王", type:"ice",    team:[["pk-362",50],["pk-364",50],["pk-364",52],["pk-362",52],["pk-365",53]]},
      {name:"源治", title:"四天王", type:"dragon", team:[["pk-372",52],["pk-334",54],["pk-330",53],["pk-330",53],["pk-373",55]]},
      {name:"大吾", title:"冠军",   type:"steel",  team:[["pk-227",57],["pk-344",55],["pk-306",56],["pk-346",56],["pk-348",56],["pk-376",58]]}
    ]
  },
  sinnoh:{
    name:"神奥", gen:4, dex:"387~493", leagueName:"神奥联盟",
    gyms:[
      {biome:"mine",    town:"黑金市", gym:"黑金道馆", leader:"瓢太",   type:"rock",  badge:"石炭徽章", team:[["pk-074",12],["pk-095",12],["pk-408",14]]},
      {biome:"forest",  town:"百代市", gym:"百代道馆", leader:"菜种",   type:"grass", badge:"森林徽章", team:[["pk-387",19],["pk-421",19],["pk-407",22]]},
      {biome:"desert",  town:"帷幕市", gym:"帷幕道馆", leader:"阿李",   type:"fight", badge:"铺石徽章", team:[["pk-307",28],["pk-067",29],["pk-448",32]]},
      {biome:"ocean",   town:"湿原市", gym:"湿原道馆", leader:"吉宪",   type:"water", badge:"湿地徽章", team:[["pk-130",27],["pk-195",27],["pk-419",30]]},
      {biome:"flower",  town:"家缘市", gym:"家缘道馆", leader:"梅丽莎", type:"ghost", badge:"遗迹徽章", team:[["pk-426",32],["pk-094",34],["pk-429",36]]},
      {biome:"volcano", town:"水脉市", gym:"水脉道馆", leader:"东瓜",   type:"steel", badge:"矿山徽章", team:[["pk-082",37],["pk-208",38],["pk-411",41]]},
      {biome:"snow",    town:"切锋市", gym:"切锋道馆", leader:"小菘",   type:"ice",   badge:"冰河徽章", team:[["pk-215",40],["pk-221",40],["pk-459",40],["pk-460",42]]},
      {biome:"plain",   town:"滨海市", gym:"滨海道馆", leader:"电磁",   type:"elec",  badge:"灯塔徽章", team:[["pk-135",46],["pk-026",46],["pk-405",48],["pk-466",50]]}
    ],
    e4:[
      {name:"阿柳", title:"四天王", type:"bug",     team:[["pk-469",49],["pk-212",49],["pk-416",50],["pk-214",51],["pk-452",53]]},
      {name:"菊野", title:"四天王", type:"ground",  team:[["pk-340",50],["pk-472",53],["pk-076",52],["pk-464",55],["pk-450",52]]},
      {name:"大叶", title:"四天王", type:"fire",    team:[["pk-229",52],["pk-136",55],["pk-078",53],["pk-392",55],["pk-467",57]]},
      {name:"悟松", title:"四天王", type:"psychic", team:[["pk-122",53],["pk-196",55],["pk-437",54],["pk-065",56],["pk-475",59]]},
      {name:"竹兰", title:"冠军",   type:"dragon",  team:[["pk-442",58],["pk-407",58],["pk-468",60],["pk-448",60],["pk-350",58],["pk-445",62]]}
    ]
  },
  unova:{
    name:"合众", gen:5, dex:"494~649", leagueName:"合众联盟",
    gyms:[
      {biome:"plain",   town:"三曜市", gym:"三曜道馆", leader:"天桐",   type:"grass",  badge:"三元徽章", team:[["pk-506",12],["pk-511",14]]},
      {biome:"forest",  town:"七宝市", gym:"七宝道馆", leader:"芦荟",   type:"nor",    badge:"基础徽章", team:[["pk-507",18],["pk-505",20]]},
      {biome:"flower",  town:"飞云市", gym:"飞云道馆", leader:"亚堤",   type:"bug",    badge:"甲虫徽章", team:[["pk-544",21],["pk-557",21],["pk-542",23]]},
      {biome:"desert",  town:"雷文市", gym:"雷文道馆", leader:"小菊儿", type:"elec",   badge:"伏特徽章", team:[["pk-587",25],["pk-587",25],["pk-523",27]]},
      {biome:"mine",    town:"帆巴市", gym:"帆巴道馆", leader:"菊老大", type:"ground", badge:"震动徽章", team:[["pk-552",29],["pk-536",29],["pk-530",31]]},
      {biome:"ocean",   town:"吹寄市", gym:"吹寄道馆", leader:"风露",   type:"flying", badge:"喷射徽章", team:[["pk-528",33],["pk-521",33],["pk-581",35]]},
      {biome:"snow",    town:"雪花市", gym:"雪花道馆", leader:"哈奇库", type:"ice",    badge:"冰柱徽章", team:[["pk-583",37],["pk-615",37],["pk-614",39]]},
      {biome:"volcano", town:"双龙市", gym:"双龙道馆", leader:"艾莉丝", type:"dragon", badge:"传说徽章", team:[["pk-611",41],["pk-621",41],["pk-612",43]]}
    ],
    e4:[
      {name:"婉龙",     title:"四天王", type:"ghost",   team:[["pk-563",48],["pk-593",48],["pk-623",48],["pk-609",50]]},
      {name:"越橘",     title:"四天王", type:"dark",    team:[["pk-560",48],["pk-553",48],["pk-510",48],["pk-625",50]]},
      {name:"嘉德丽雅", title:"四天王", type:"psychic", team:[["pk-579",48],["pk-518",48],["pk-561",48],["pk-576",50]]},
      {name:"连武",     title:"四天王", type:"fight",   team:[["pk-538",48],["pk-539",48],["pk-534",48],["pk-620",50]]},
      {name:"阿戴克",   title:"冠军",   type:"bug",     team:[["pk-617",75],["pk-626",75],["pk-621",75],["pk-584",75],["pk-589",75],["pk-637",77]]}
    ]
  },
  kalos:{
    name:"卡洛斯", gen:6, dex:"650~721", leagueName:"卡洛斯联盟",
    gyms:[
      {biome:"forest",  town:"白檀市", gym:"白檀道馆", leader:"紫罗兰", type:"bug",     badge:"虫虫徽章",   team:[["pk-283",10],["pk-666",12]]},
      {biome:"mine",    town:"遥香市", gym:"遥香道馆", leader:"查克洛", type:"rock",    badge:"岩壁徽章",   team:[["pk-698",25],["pk-696",25]]},
      {biome:"ocean",   town:"娑罗市", gym:"娑罗道馆", leader:"可尔妮", type:"fight",   badge:"战斗徽章",   team:[["pk-619",29],["pk-067",28],["pk-701",32]]},
      {biome:"plain",   town:"海翼市", gym:"海翼道馆", leader:"福爷",   type:"grass",   badge:"植物徽章",   team:[["pk-189",30],["pk-070",31],["pk-673",34]]},
      {biome:"volcano", town:"密阿雷市",gym:"密阿雷道馆",leader:"希特隆",type:"elec",   badge:"电压徽章",   team:[["pk-587",35],["pk-082",35],["pk-695",37]]},
      {biome:"flower",  town:"香薰市", gym:"香薰道馆", leader:"玛绣",   type:"fairy",   badge:"妖精徽章",   team:[["pk-303",38],["pk-122",39],["pk-700",42]]},
      {biome:"desert",  town:"百刻市", gym:"百刻道馆", leader:"葛吉花", type:"psychic", badge:"超能力徽章", team:[["pk-561",44],["pk-199",45],["pk-678",48]]},
      {biome:"snow",    town:"映雪市", gym:"映雪道馆", leader:"得抚",   type:"ice",     badge:"冰山徽章",   team:[["pk-460",56],["pk-615",55],["pk-713",59]]}
    ],
    e4:[
      {name:"帕琦拉",   title:"四天王", type:"fire",   team:[["pk-668",63],["pk-324",63],["pk-609",63],["pk-663",65]]},
      {name:"志米",     title:"四天王", type:"water",  team:[["pk-693",63],["pk-130",63],["pk-121",63],["pk-689",65]]},
      {name:"雁铠",     title:"四天王", type:"steel",  team:[["pk-707",63],["pk-476",63],["pk-212",63],["pk-681",65]]},
      {name:"朵拉塞娜", title:"四天王", type:"dragon", team:[["pk-691",63],["pk-621",63],["pk-334",63],["pk-715",65]]},
      {name:"卡露妮",   title:"冠军",   type:"fairy",  team:[["pk-701",64],["pk-697",65],["pk-699",65],["pk-711",65],["pk-706",66],["pk-282",68]]}
    ]
  },
  alola:{
    name:"阿罗拉", gen:7, dex:"722~809", leagueName:"拉纳基拉山联盟",
    gyms:[
      {biome:"plain",   town:"利利小镇",   gym:"美乐美乐大考验", leader:"哈拉",   type:"fight",  badge:"格斗Z证", team:[["pk-056",14],["pk-296",14],["pk-739",15]]},
      {biome:"ocean",   town:"潺潺之丘",   gym:"水莲的试炼",     leader:"水莲",   type:"water",  badge:"水Z证",   team:[["pk-746",20],["pk-752",22]]},
      {biome:"volcano", town:"维拉火山",   gym:"卡奇的试炼",     leader:"卡奇",   type:"fire",   badge:"火Z证",   team:[["pk-105",22],["pk-758",24]]},
      {biome:"forest",  town:"树荫丛林",   gym:"玛奥的试炼",     leader:"玛奥",   type:"grass",  badge:"草Z证",   team:[["pk-753",23],["pk-754",25]]},
      {biome:"mine",    town:"可霓可市",   gym:"阿卡拉大考验",   leader:"丽姿",   type:"rock",   badge:"岩石Z证", team:[["pk-299",26],["pk-525",26],["pk-745",27]]},
      {biome:"flower",  town:"辉克拉尼",   gym:"马玛内的试炼",   leader:"马玛内", type:"elec",   badge:"电Z证",   team:[["pk-737",29],["pk-738",31],["pk-777",30]]},
      {biome:"desert",  town:"珀镇",       gym:"乌拉乌拉大考验", leader:"默丹",   type:"dark",   badge:"恶Z证",   team:[["pk-302",38],["pk-552",38],["pk-053",39]]},
      {biome:"snow",    town:"海洋居民村", gym:"波尼大考验",     leader:"哈普乌", type:"ground", badge:"地面Z证", team:[["pk-051",47],["pk-423",47],["pk-330",47],["pk-750",48]]}
    ],
    e4:[
      {name:"哈拉",     title:"四天王", type:"fight",  team:[["pk-297",54],["pk-057",54],["pk-760",54],["pk-062",54],["pk-740",55]]},
      {name:"丽姿",     title:"四天王", type:"rock",   team:[["pk-369",54],["pk-703",54],["pk-076",54],["pk-476",54],["pk-745",55]]},
      {name:"阿塞萝拉", title:"四天王", type:"ghost",  team:[["pk-302",54],["pk-426",54],["pk-781",54],["pk-478",54],["pk-770",55]]},
      {name:"卡希丽",   title:"四天王", type:"flying", team:[["pk-227",54],["pk-169",54],["pk-741",54],["pk-630",54],["pk-733",55]]},
      {name:"库库伊",   title:"冠军",   type:"nor",    team:[["pk-745",57],["pk-038",56],["pk-628",56],["pk-462",56],["pk-143",56],["pk-727",58]]}
    ]
  },
  galar:{
    name:"伽勒尔", gen:8, dex:"810~905", leagueName:"宫门冠军杯",
    gyms:[
      {biome:"plain",   town:"草路镇", gym:"草路竞技场", leader:"亚洛",   type:"grass",  badge:"草之徽章", team:[["pk-829",19],["pk-830",20]]},
      {biome:"ocean",   town:"水舟镇", gym:"水舟竞技场", leader:"露璃娜", type:"water",  badge:"水之徽章", team:[["pk-118",22],["pk-846",23],["pk-834",24]]},
      {biome:"volcano", town:"机擎市", gym:"机擎竞技场", leader:"卡芜",   type:"fire",   badge:"火之徽章", team:[["pk-038",25],["pk-059",25],["pk-851",27]]},
      {biome:"desert",  town:"溯传镇", gym:"溯传竞技场", leader:"彩豆",   type:"fight",  badge:"格斗徽章", team:[["pk-237",34],["pk-675",34],["pk-865",35],["pk-068",36]]},
      {biome:"flower",  town:"舞姿镇", gym:"舞姿竞技场", leader:"波普菈", type:"fairy",  badge:"妖精徽章", team:[["pk-110",36],["pk-303",36],["pk-468",37],["pk-869",38]]},
      {biome:"snow",    town:"战竞镇", gym:"战竞竞技场", leader:"美蓉",   type:"ice",    badge:"冰之徽章", team:[["pk-873",40],["pk-875",40],["pk-584",41],["pk-131",42]]},
      {biome:"forest",  town:"尖钉镇", gym:"尖钉竞技场", leader:"聂梓",   type:"dark",   badge:"恶之徽章", team:[["pk-560",44],["pk-687",45],["pk-435",45],["pk-862",46]]},
      {biome:"mine",    town:"拳关市", gym:"拳关竞技场", leader:"奇巴纳", type:"dragon", badge:"龙之徽章", team:[["pk-526",46],["pk-330",47],["pk-844",46],["pk-884",48]]}
    ],
    e4:[
      {name:"玛俐",   title:"决赛选手", type:"dark",   team:[["pk-510",47],["pk-454",47],["pk-560",47],["pk-877",48],["pk-861",49]]},
      {name:"赫普",   title:"决赛选手", type:"nor",    team:[["pk-832",48],["pk-823",48],["pk-871",47],["pk-143",47],["pk-815",49]]},
      {name:"彼特",   title:"决赛选手", type:"fairy",  team:[["pk-303",51],["pk-282",51],["pk-078",52],["pk-858",53]]},
      {name:"奇巴纳", title:"决赛选手", type:"dragon", team:[["pk-324",53],["pk-706",54],["pk-776",54],["pk-330",54],["pk-884",55]]},
      {name:"丹帝",   title:"冠军",     type:"fire",   team:[["pk-681",62],["pk-887",62],["pk-612",63],["pk-537",64],["pk-812",64],["pk-006",65]]}
    ]
  },
  paldea:{
    name:"帕底亚", gen:9, dex:"906~1025", leagueName:"帕底亚联盟",
    gyms:[
      {biome:"forest",  town:"圆模镇", gym:"圆模道馆",   leader:"阿枫",   type:"bug",     badge:"虫徽章",    team:[["pk-919",14],["pk-917",14],["pk-216",15]]},
      {biome:"flower",  town:"深钵镇", gym:"深钵道馆",   leader:"寇沙",   type:"grass",   badge:"草徽章",    team:[["pk-548",16],["pk-928",16],["pk-185",17]]},
      {biome:"ocean",   town:"酿光市", gym:"酿光道馆",   leader:"奇树",   type:"elec",    badge:"电徽章",    team:[["pk-940",23],["pk-939",23],["pk-404",23],["pk-429",24]]},
      {biome:"desert",  town:"玻瓶市", gym:"玻瓶道馆",   leader:"海岱",   type:"water",   badge:"水徽章",    team:[["pk-976",29],["pk-961",29],["pk-740",30]]},
      {biome:"plain",   town:"锦汇镇", gym:"锦汇道馆",   leader:"青木",   type:"nor",     badge:"一般徽章",  team:[["pk-775",35],["pk-982",35],["pk-398",36]]},
      {biome:"mine",    town:"冰柜镇", gym:"冰柜道馆",   leader:"莱姆",   type:"ghost",   badge:"幽灵徽章",  team:[["pk-354",41],["pk-778",41],["pk-972",41],["pk-849",42]]},
      {biome:"volcano", town:"焙固镇", gym:"焙固道馆",   leader:"莉普",   type:"psychic", badge:"超能力徽章",team:[["pk-981",44],["pk-282",44],["pk-956",44],["pk-671",45]]},
      {biome:"snow",    town:"霜抹山", gym:"霜抹山道馆", leader:"古鲁夏", type:"ice",     badge:"冰徽章",    team:[["pk-873",47],["pk-614",47],["pk-975",47],["pk-334",48]]}
    ],
    e4:[
      {name:"辛俐", title:"四天王",   type:"ground", team:[["pk-340",57],["pk-323",57],["pk-232",57],["pk-051",57],["pk-980",58]]},
      {name:"波琵", title:"四天王",   type:"steel",  team:[["pk-879",58],["pk-462",58],["pk-437",58],["pk-823",58],["pk-959",59]]},
      {name:"青木", title:"四天王",   type:"flying", team:[["pk-357",59],["pk-398",59],["pk-334",59],["pk-741",59],["pk-973",60]]},
      {name:"八朔", title:"四天王",   type:"dragon", team:[["pk-715",60],["pk-691",60],["pk-842",60],["pk-612",60],["pk-998",61]]},
      {name:"也慈", title:"首席冠军", type:"rock",   team:[["pk-956",61],["pk-673",61],["pk-976",61],["pk-713",61],["pk-983",61],["pk-970",62]]}
    ]
  }
};
function curWorldKey(){ return (typeof S!=="undefined" && S && S.world && WORLD_DATA[S.world]) ? S.world : "kanto"; }
function curWorld(){ return WORLD_DATA[curWorldKey()]; }
function worldGymOf(wKey, biome){
  var w=WORLD_DATA[wKey]||WORLD_DATA.kanto;
  for(var i=0;i<w.gyms.length;i++) if(w.gyms[i].biome===biome) return w.gyms[i];
  return null;
}
var _KZ_WORLD={};
function speciesWorld(sp){
  if(!sp || !sp.id) return "kanto";
  if(sp.pk){
    var n=parseInt(sp.id.slice(3),10)||1;
    if(n<=151) return "kanto";
    if(n<=251) return "johto";
    if(n<=386) return "hoenn";
    if(n<=493) return "sinnoh";
    if(n<=649) return "unova";
    if(n<=721) return "kalos";
    if(n<=809) return "alola";
    if(n<=905) return "galar";
    return "paldea";
  }
  if(_KZ_WORLD[sp.id]) return _KZ_WORLD[sp.id];
  var m=parseInt(sp.id.replace(/\D/g,""),10)||0;
  return WORLD_KEYS[m % WORLD_KEYS.length];
}
function badgeIdOf(wKey, biome){ return wKey+":"+biome; }
function hasBadge(wKey, biome){
  var arr=(typeof S!=="undefined" && S && S.badges) ? S.badges : [];
  if(arr.indexOf(badgeIdOf(wKey,biome))>=0) return true;
  if(wKey==="kanto" && arr.indexOf(biome)>=0) return true;
  return false;
}
function totalBadgeCount(){
  var c=0;
  WORLD_KEYS.forEach(function(wk){ c+=badgeCount(wk); });
  return c;
}
function curLeagueIdx(wKey){
  var wk=wKey||curWorldKey();
  return (typeof S!=="undefined" && S && S.leagueIdx && typeof S.leagueIdx[wk]==="number") ? S.leagueIdx[wk] : 0;
}
function setLeagueIdx(wKey, val){
  var wk=wKey||curWorldKey();
  S.leagueIdx=S.leagueIdx||{};
  S.leagueIdx[wk]=val;
}
function isWorldChamp(wKey){
  var wk=wKey||curWorldKey();
  if(typeof S!=="undefined" && S && S.champions && S.champions[wk]) return true;
  if(wk==="kanto" && typeof S!=="undefined" && S && S.champion) return true;
  return false;
}
function isAnyChampion(){
  return WORLD_KEYS.some(function(k){ return isWorldChamp(k); });
}
/* 兼容引用：保留关都道馆与四天王别名 */
var REAL_GYMS={};
WORLD_DATA.kanto.gyms.forEach(function(g){ REAL_GYMS[g.biome]=g; });
var REAL_E4=WORLD_DATA.kanto.e4;
var REGION_GYM={ plain:["nor","一般系","阿磊"], forest:["grass","草系","小柯"], flower:["fairy","妖精系","小茜"],
                 mine:["rock","岩石系","铁镐"], desert:["ground","地面系","岩拳"], ocean:["water","水系","蓝波"],
                 volcano:["fire","火系","炎"], snow:["ice","冰系","凛"] };
var BADGE_MAX=8;
/* v99：全 18 属性道馆地面配色 */
var GYM_COLOR={ nor:"#d9d3c5", grass:"#a9d9a1", fairy:"#f6c8dc", rock:"#c9bda9", ground:"#e2d09d", water:"#a9d0ea",
                fire:"#f2b18c", ice:"#d9eefb", elec:"#f5e49c", poison:"#d5b4dc", psychic:"#f5b7cd", flying:"#ccc3f0",
                bug:"#d4dd9a", ghost:"#c3b7d6", fight:"#e5a9a6", steel:"#d6d6e2", dragon:"#bdb0f2", dark:"#beb2a9" };
var GYM_COLOR2={ nor:"#c9c2b2", grass:"#93c98b", fairy:"#e9aecb", rock:"#b9ac97", ground:"#d4c088", water:"#93bcdc",
                 fire:"#e39a72", ice:"#c6e2f5", elec:"#e8d278", poison:"#c49dce", psychic:"#ea9fb9", flying:"#b8ace8",
                 bug:"#c1cc7c", ghost:"#b0a1c7", fight:"#d6918d", steel:"#c2c2d2", dragon:"#a796ea", dark:"#ab9e94" };
/* v21：城镇地面用该地区的标志「地形图案」（不是纯色块） */
var TOWN_GROUND={ plain:"GRASS", forest:"GRASS", flower:"FLOWER", mine:"ROCKFLOOR",
                  desert:"PATH", ocean:"PATH", volcano:"ROCKFLOOR", snow:"SNOW" };
/* 该地区的装饰地形与洒落比例（街道与通道后铺，不会被挡住） */
var TOWN_DECO={ plain:["FLOWER",0.10], forest:["TREE",0.30], flower:["TALL",0.12], mine:["ROCK",0.08],
                desert:["TALL",0.10], ocean:["WATER",0.06], volcano:["LAVA",0.06], snow:["ROCK",0.08] };
var LEAGUE_POS=null;
var SPAWN={x:MAP_CX,y:MAP_CY+2};
/* 稀有度 = 相遇概率权重（越稀有越低）：常见 91.9% / 稀有 8.0% / 神兽·幻兽 0.10% */
/* ══ v43：野外出现概率**不再分档** ══
   三档权重相同（用户要求：刷新概率都一样）。稀有度现在只用于「标签配色」与「捕获率」。
   原来 常见 : 稀有 : 传说 = 1 : 0.087 : 0.0011，稀有与神兽几乎遇不到。 */
/* ══ v93 神兽权重与变身 ══
     实测：1205 只宠物里传说/幻之有 105 只（8.71%），而三档权重都是 1 ——
     等于**每遇到 11 只就有一只是神兽**（8.71%），初期满地神兽。
     现在把传说档权重压到 0.05 → 神兽约占刷新池 **0.5%**（约 200 次遇敌出 1 只）。
     想再调：1% → 0.106 · 0.2% → 0.021 · 0.1% → 0.0105（普通档权重保持 1 为基准） */
var RARITY_W=[1,1,0.05];
/* v27 遇敌率按地形配置 —— 原来只有高草丛(TALL)与水域会遇敌，
   而雪原 90% 是雪地、火山 74% 是岩地、平原 94% 是普通草地，这些地形都不参与判定，
   导致「雪原/火山永远遇不到怪、平原要走 80+ 步」。这里给各类地面统一配率，
   九地区实测落在 10~20 步一次。道路/城镇/街道/深林不在此表 → 永不遇敌。 */
var ENC_RATE={};
ENC_RATE[T.TALL]=0.20;        /* 高草丛 */
ENC_RATE[T.GRASS]=0.05;       /* 普通草地 */
ENC_RATE[T.FLOWER]=0.06;      /* 花田 */
ENC_RATE[T.SNOW]=0.10;        /* 雪原雪地 */
ENC_RATE[T.ROCKFLOOR]=0.08;   /* 矿洞/火山岩地 */
ENC_RATE[T.SAND]=0.06;        /* 沙滩/荒漠 */
ENC_RATE[T.PATH]=0;           /* 野外土路/石道不遇敌 */
ENC_RATE[T.WATER]=0.10;       /* 浅水 */
ENC_RATE[T.DEEP]=0.08;        /* 深海 */
function encRateOf(v){ return ENC_RATE[v]||0; }
/* ══ v98：宝可梦官方 25 种性格系统（Nature）══
   官方机制：共 25 种性格（5 种平衡型无增减 + 20 种对应 5 项非 HP 能力两两 +10% / -10%）。
   直接作用于能力值公式 statVal()（攻/防/特攻/特防/速），面板与战斗结算完全统一。 */
var TRAITS={
  hardy:  {name:"勤奋",  up:null, down:null},
  lonely: {name:"怕寂寞",up:"a",  down:"d"},
  brave:  {name:"勇敢",  up:"a",  down:"s"},
  adamant:{name:"固执",  up:"a",  down:"spa"},
  naughty:{name:"顽皮",  up:"a",  down:"spd"},
  bold:   {name:"大胆",  up:"d",  down:"a"},
  docile: {name:"坦率",  up:null, down:null},
  relaxed:{name:"悠闲",  up:"d",  down:"s"},
  impish: {name:"淘气",  up:"d",  down:"spa"},
  lax:    {name:"乐天",  up:"d",  down:"spd"},
  timid:  {name:"胆小",  up:"s",  down:"a"},
  hasty:  {name:"急躁",  up:"s",  down:"d"},
  serious:{name:"认真",  up:null, down:null},
  jolly:  {name:"爽朗",  up:"s",  down:"spa"},
  naive:  {name:"天真",  up:"s",  down:"spd"},
  modest: {name:"内敛",  up:"spa",down:"a"},
  mild:   {name:"慢吞吞",up:"spa",down:"d"},
  quiet:  {name:"冷静",  up:"spa",down:"s"},
  bashful:{name:"害羞",  up:null, down:null},
  rash:   {name:"马虎",  up:"spa",down:"spd"},
  calm:   {name:"温和",  up:"spd",down:"a"},
  gentle: {name:"温顺",  up:"spd",down:"d"},
  sassy:  {name:"自大",  up:"spd",down:"s"},
  careful:{name:"慎重",  up:"spd",down:"spa"},
  quirky: {name:"浮躁",  up:null, down:null}
};
var LEGACY_TRAIT_MAP={
  fierce:"adamant", brute:"brave", swift:"jolly", tough:"impish",
  curious:"modest", pugnacious:"naughty", lazy:"relaxed"
};
var NATURE_STAT_NAME={a:"攻击",d:"防御",s:"速度",spa:"特攻",spd:"特防"};
function trOf(k){ return TRAITS[k]||TRAITS[LEGACY_TRAIT_MAP[k]]||{name:"勤奋",up:null,down:null}; }
function traitDesc(k){
  var t=trOf(k);
  if(t.up && t.down) return NATURE_STAT_NAME[t.up]+" +10% · "+NATURE_STAT_NAME[t.down]+" -10%";
  return "无能力修正（平衡型）";
}
function randTrait(){ var ks=Object.keys(TRAITS); return ks[ri(0,ks.length-1)]; }
var TYPE_NAME={"nor":"普通", "fire":"火", "water":"水", "grass":"草", "elec":"电", "ice":"冰", "fight":"格斗", "poison":"毒", "ground":"地面", "flying":"飞行", "psychic":"超能力", "bug":"虫", "rock":"岩石", "ghost":"幽灵", "dragon":"龙", "dark":"恶", "steel":"钢", "fairy":"妖精"};/* 状态异常（参考宝可梦）：poison 中毒 · burn 灼烧 · para 麻痹 · sleep 睡眠 · freeze 冰冻 · slow 迟缓 */
var STATUS_NAME={poison:"中毒",burn:"灼烧",para:"麻痹",sleep:"睡眠",freeze:"冰冻",slow:"迟缓"};
var STATUS_ICON={poison:"🟣",burn:"🔥",para:"⚡",sleep:"💤",freeze:"❄️",slow:"🐌"};
var REGION_NAME={plain:"平原",forest:"林间",water:"水畔",volcano:"火山地带",mine:"矿洞",ocean:"海洋",flower:"花海",snow:"雪原",desert:"荒漠"};
/* 15 属性克制表（参考宝可梦属性相克表设计）：>1 克制，<1 被抵抗 */
var CHART={"nor":{"rock":0.5,"ghost":0,"steel":0.5},"fire":{"fire":0.5,"water":0.5,"grass":2,"ice":2,"bug":2,"rock":0.5,"dragon":0.5,"steel":2},"water":{"fire":2,"water":0.5,"grass":0.5,"ground":2,"rock":2,"dragon":0.5},"grass":{"fire":0.5,"water":2,"grass":0.5,"poison":0.5,"ground":2,"flying":0.5,"bug":0.5,"rock":2,"dragon":0.5,"steel":0.5},"elec":{"water":2,"grass":0.5,"elec":0.5,"ground":0,"flying":2,"dragon":0.5},"ice":{"fire":0.5,"water":0.5,"grass":2,"ice":0.5,"ground":2,"flying":2,"dragon":2,"steel":0.5},"fight":{"nor":2,"ice":2,"poison":0.5,"flying":0.5,"psychic":0.5,"bug":0.5,"rock":2,"ghost":0,"dark":2,"steel":2,"fairy":0.5},"poison":{"grass":2,"poison":0.5,"ground":0.5,"rock":0.5,"ghost":0.5,"steel":0,"fairy":2},"ground":{"fire":2,"grass":0.5,"elec":2,"poison":2,"flying":0,"bug":0.5,"rock":2,"steel":2},"flying":{"grass":2,"elec":0.5,"fight":2,"bug":2,"rock":0.5,"steel":0.5},"psychic":{"fight":2,"poison":2,"psychic":0.5,"dark":0,"steel":0.5},"bug":{"fire":0.5,"grass":2,"fight":0.5,"poison":0.5,"flying":0.5,"psychic":2,"ghost":0.5,"dark":2,"steel":0.5,"fairy":0.5},"rock":{"fire":2,"ice":2,"fight":0.5,"ground":0.5,"flying":2,"bug":2,"steel":0.5},"ghost":{"nor":0,"psychic":2,"ghost":2,"dark":0.5},"dragon":{"dragon":2,"steel":0.5,"fairy":0},"dark":{"fight":0.5,"psychic":2,"ghost":2,"dark":0.5,"fairy":0.5},"steel":{"fire":0.5,"water":0.5,"elec":0.5,"ice":2,"rock":2,"steel":0.5,"fairy":2},"fairy":{"fire":0.5,"fight":2,"poison":0.5,"dragon":2,"dark":2,"steel":0.5}};
/* 是否为「被进化而来的形态」：只要有任何一条 EVO 指向它，就不是初始/野生基础形态。
   注意：不能用 `s.ev` 判断——ev 标记的是「它有进化目标」，御三家这类基础形态同样带 ev，
   早前用 !s.ev 过滤野生池会把所有能进化的宠（含御三家）全部排除在野外之外。
   evolvedIds 惰性构建成字典，避免每次遇敌都 O(n) 扫 EVO 表。 */
var evolvedIds=null;
function isEvolvedForm(sp){
  if(!sp) return true;
  if(!evolvedIds){
    evolvedIds={};
    Object.keys(EVO).forEach(function(k){
      var e=EVO[k]; if(!e) return;
      if(typeof e.to==="string") evolvedIds[e.to]=1;
      else if(e.to && e.to.length) e.to.forEach(function(t){ evolvedIds[t]=1; });
    });
  }
  return !!evolvedIds[sp.id];
}
/* v28 野生池规则 ============================================================
   ① 野生池 = 基础形态 + 进化型，但进化型必须是「阶段区间与该地区等级段有交集」。
      各地区等级段：平原/林间/水畔 1~25 · 花海 26~35 · 矿洞 36~45 · 荒漠 46~55 ·
                    海洋 56~65 · 火山/雪原 66~75。
   ② 每只宠有「进化阶段区间」[来路等级, 去路等级-1]：
        基础形态   下限 1（没进化过）
        进化型     下限 = 它从上一形态进化来的等级
        非最终形态 上限 = 它进化到下一形态的等级 - 1
        最终形态   上限 100
   ③ 野怪等级只在「阶段区间 ∩ 地区等级段」内随机 —— 这样绝不会刷出
      「高等级的低进化链宠」（例如 Lv50 的铁甲蛹，抓到就会立刻进化）。
   ========================================================================= */
var evoLvMap=null;
function evoLvOf(id){
  if(!evoLvMap){
    evoLvMap={};
    Object.keys(EVO).forEach(function(k){
      var e=EVO[k]; if(!e) return;
      var lv=(typeof e.lv==="number"&&e.lv>0)?e.lv:32;   /* v28：22 条 lv=0 的数据缺口统一按 32 级 */
      var arr=(typeof e.to==="string")?[e.to]:(e.to||[]);
      arr.forEach(function(t){ if(evoLvMap[t]===undefined||lv<evoLvMap[t]) evoLvMap[t]=lv; });
    });
  }
  return evoLvMap[id];
}
function nextEvoLv(sp){
  var chain=sp?EVO[sp.id]:null;
  if(!chain) return null;
  return (typeof chain.lv==="number"&&chain.lv>0)?chain.lv:32;
}
function stageRange(sp){
  var el=evoLvOf(sp.id), nl=nextEvoLv(sp);
  var lo=(el===undefined||el<1)?1:el;
  var hi=(nl===null)?100:nl-1;            /* lo>hi 说明数据矛盾 → stageLvRange 判为不可野生 */
  return [lo,hi];
}
function stageLvRange(sp,areaOrReg){                  /* 阶段区间 ∩ 地区/区域等级段 */
  var r=(areaOrReg&&areaOrReg.lv)?areaOrReg.lv:(LV_RANGE[areaOrReg]||[1,25]), s=stageRange(sp);
  var lo=Math.max(s[0],r[0]), hi=Math.min(s[1],r[1]);
  if(hi<lo) return null;                        /* 无交集 → 这只不该出现在这个区域 */
  return [lo,hi];
}
function wildOk(sp,reg){
  if(!sp || !sp.habitat || sp.varOf) return false;
  if(sp.habitat.indexOf(reg)<0) return false;
  return !!stageLvRange(sp,reg);
}
/* ══ v48 / v104：野生宠的等级区间 ══
   v104 改为「区域推进路线梯度」：新手期（出战宠 <25 级）在安全限度内贴近自身等级（±3 ∩ 区域区间），
   离开新手区或深入高等级地区（如冠军之路）则严格按所在区域的设定等级段刷出。 */
function wildBaseLv(){
  var p=(typeof selfPet==="function")?selfPet():null;
  if(p && p.lv) return p.lv;
  return topPartyLv();
}
function wildTargetRange(areaOrReg,topLv){
  var lr=(areaOrReg&&areaOrReg.lv)?areaOrReg.lv:(LV_RANGE[areaOrReg]||[1,25]);
  var lo=clamp(lr[0],1,100), hi=clamp(lr[1],lo,100);
  var top=Math.max(1,topLv||1);
  if(top<25){
    var rLo=Math.max(1,top-3), rHi=Math.min(100,top+(top<=6?1:3));
    var iLo=Math.max(lo,rLo), iHi=Math.min(hi,rHi);
    if(iLo<=iHi) return [iLo,iHi];
  }
  return [lo,hi];
}
/* ══ v51 / v104：野生等级区间 = 目标区间 ∩ 进化阶段区间；神兽固定 70~100 ══ */
function wildLvRange(sp,areaOrReg,topLv){
  if(sp && sp.rarity===2) return [70,100];
  var t=wildTargetRange(areaOrReg,topLv), s=stageRange(sp);
  var lo=Math.max(t[0],s[0]), hi=Math.min(t[1],s[1]);
  if(hi<lo) return null;
  return [clamp(lo,1,100), clamp(hi,lo,100)];
}
function typeEdgeInfo(aSpOrPet,dSp){
  var mvList;
  if(aSpOrPet && Array.isArray(aSpOrPet.moves) && aSpOrPet.sp && typeof movesOf==="function"){
    mvList=movesOf(aSpOrPet);
  }else if(aSpOrPet && Array.isArray(aSpOrPet.moves)){
    mvList=aSpOrPet.moves;
  }else{
    mvList=[];
  }
  var atkMvs=mvList.filter(function(m){ return MOVES[m] && MOVES[m].cat!=="变化"; });
  var useList=atkMvs.length?atkMvs:mvList.filter(function(m){ return !!MOVES[m]; });
  var best=0, worst=9;
  useList.forEach(function(m){ var e=eff(MOVES[m].type,dSp); if(e>best) best=e; if(e<worst) worst=e; });
  if(!useList.length){ best=1; worst=1; }
  var head = best>=2 ? ("✅ "+effText(best)) : (best>=1 ? "➖持平" : ("⛔ "+effText(best)));
  if(worst<best && worst<1) head += "（注意有"+effText(worst)+"的招）";
  return {best:best, worst:worst, text:head};
}
function typeEdge(aSpOrPet,dSp){
  return typeEdgeInfo(aSpOrPet,dSp).text;
}
function effOne(a,d){ var r=(CHART[a]&&CHART[a][d]); return r===undefined?1:r; }
/* 双属性（参考宝可梦）：防守方两个属性的倍率相乘，0 倍即无效 */
function typesOf(sp){ if(!sp) return ["nor"]; var t=[sp.type]; if(sp.type2 && sp.type2!==sp.type) t.push(sp.type2); return t; }
function eff(a,dSp){
  var ds=(typeof dSp==="string")?[dSp]:typesOf(dSp);
  var m=1;
  for(var i=0;i<ds.length;i++) m*=effOne(a,ds[i]);
  return m;
}
function fighterTypes(f, sp){
  return (f&&f.st&&f.st.typeOver&&f.st.typeOver.length)?f.st.typeOver:typesOf(sp);
}
function effBattle(a, dSp, defF, atkF){
  var mType=(typeof fldGlobal==="function"&&fldGlobal("ionDeluge")>0&&a==="nor")?"elec":a;
  var ds=fighterTypes(defF, dSp);
  if(mType==="ground"&&vsGet(defF,"magnetRise")>0&&!(typeof fldGlobal==="function"&&fldGlobal("gravity")>0)) return 0;
  if(mType==="ground"&&typeof abBlocksGround==="function"&&abBlocksGround(defF,atkF)) return 0;
  var grav=(typeof fldGlobal==="function"&&fldGlobal("gravity")>0);
  var m=1;
  for(var i=0;i<ds.length;i++){
    if(mType==="ground"&&ds[i]==="flying"&&grav) continue;
    m*=effOne(mType,ds[i]);
  }
  return m;
}
function effText(m){
  if(m===0) return "没有效果……";
  if(m>=4) return "效果绝佳！！";
  if(m>=2) return "效果拔群！";
  if(m<=0.25) return "效果很差……";
  if(m<1) return "效果不理想";
  return "";
}
function typeText(sp){ return typesOf(sp).map(function(t){ return TYPE_NAME[t]||t; }).join("·"); }
function typeClass(sp,extra){ var ds=typesOf(sp); return "type-tag"+(ds[0]!=="nor"?" t-"+ds[0]:"")+(extra||""); }
/* 技能表（参考宝可梦招式设计）
   power 威力 · pp 使用次数 · heal 回复比例 · drain 吸血比例 · skip 令对方下回合手忙脚乱
   status 附加异常状态{种类,概率} · buff 自身强化{atk,def,spd,暴击} · debuff 削弱对方{atk,def}
   hits 连续攻击次数 · priority 先制（无视速度抢先出手） · recoil 反伤 · stun 概率令对方无法行动
   alwaysHit 必中 · ignoreDef 无视对方防御强化 · healTeam 全队回血 */
/* MOVES / SPECIES / EVO loaded from data/game-data.js?v=1.4.0 */
/* 稀有度不再影响强度，只影响遇见概率 */
/* v73 取消稀有档：官方只分「普通」与「传说/幻之」，中间档不再存在 */
var RARITY_NAME=["普通","普通","传说"];
/* v43：球倍率改用**官方值**（精灵球 1× · 超级球 1.5× · 高级球 2×；原来是 1 / 1.4 / 1.8） */
