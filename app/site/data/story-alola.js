"use strict";
/* 阿罗拉篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_ALOLA = [
  {
    id: "a_m1", name: "诸岛巡礼", anchor: "hauoli_exit",
    ico: "🧑‍🔬", badge: "❗ 库库伊博士", speaker: "库库伊博士",
    goal: "前往好奥乐市出口与库库伊博士会合",
    rewardText: "⚪标准球×3 · 🪙180",
    lines: [
      "阿罗拉的诸岛之间张开了究极裂缝，黑曜会正借着海风暗中潜入！",
      "陆羽已经在利利小镇方向热身了，他的干劲比海浪还高。",
      "拿着这组标准球和旅费，开始你的诸岛巡礼吧！"
    ],
    action: "complete",
    reward: { coins: 180, balls: { 0: 3 } }
  },
  {
    id: "a_m2", name: "美乐切磋", anchor: "town:plain",
    needMain: "a_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚阿罗拉 Z 证后前往利利小镇外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙400",
    lines: [
      "这片群岛的风真是舒服，不过我可没打算放慢脚步！",
      "拿到第一张大考验 Z 证了吗？来较量一下吧！",
      "全力以赴，接招吧！"
    ],
    action: "battle",
    trainer: { id: "story_a_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "a_rival1" },
    reward: { coins: 400, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "a_m3", name: "火山裂隙", anchor: "town:volcano",
    needMain: "a_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜阿罗拉干事", speaker: "黑曜阿罗拉干事",
    goal: "获得 2 枚 Z 证后前往维拉火山外解救圣藤草王",
    rewardText: "梦特圣藤草王 Lv.32 · 🔵加强球×3 · 🪙580",
    lines: [
      "嘿嘿，这只生命力惊人的圣藤草王刚从裂缝掉进火山口！",
      "有了它的能量，我们阿罗拉分部就能稳住暗影装置！",
      "想救它？先过我这一关！"
    ],
    action: "battle",
    trainer: { id: "story_a_m3", name: "黑曜阿罗拉干事", emoji: "🕶️", kind: "a_grunt1" },
    reward: { coins: 580, balls: { 1: 3 }, giftPet: { sp: "kz-1220", lv: 32, ability: "regenerator", abSlot: 2 } }
  },
  {
    id: "a_m4", name: "辉克拉尼警报", anchor: "town:flower",
    needMain: "a_m3", needBadges: 4,
    ico: "☀️", badge: "❗ 干部·阳曜", speaker: "黑曜干部·阳曜",
    goal: "获得 4 枚 Z 证后前往辉克拉尼外阻止阳曜窃取观测台数据",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙800 · 四岛守护神线索",
    lines: [
      "天文台的星图已经标出了四座岛屿守护神的遗迹坐标！",
      "只要惊动卡璞一族，究极之洞就会为我们全面敞开！",
      "上吧，暗影具甲武者和谜拟丘！"
    ],
    action: "battle",
    trainer: { id: "story_a_m4", name: "黑曜干部·阳曜", emoji: "☀️", kind: "a_exec1" },
    reward: { coins: 800, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "a_m5", name: "珀镇黑潮", anchor: "town:desert",
    needMain: "a_m4", needBadges: 6,
    ico: "🌙", badge: "❗ 干部·月曜", speaker: "黑曜干部·月曜",
    goal: "获得 6 枚 Z 证后前往珀镇外击溃月曜",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1200",
    lines: [
      "暗夜已经笼罩了乌拉乌拉，日月双神的共鸣越来越强烈了。",
      "你的运气到这里就用光了吧！",
      "尝尝我四只暗影精锐的压迫感！"
    ],
    action: "battle",
    trainer: { id: "story_a_m5", name: "黑曜干部·月曜", emoji: "🌙", kind: "a_exec2" },
    reward: { coins: 1200, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "a_m6", name: "拉纳基拉前夜", anchor: "league_front",
    needMain: "a_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜阿罗拉总管·蚀曜",
    goal: "集齐 8 枚 Z 证后前往拉纳基拉山联盟前迎战蚀曜与陆羽",
    rewardText: "🎗️气势披带 · 🔮生命宝珠 · 🎂大经验糖×3 · 🪙2300",
    lines: [
      "站上雪山顶端的只可能是黑曜会的旗帜！",
      "日蚀与月蚀即将同时吞没阿罗拉群岛。",
      "全力迎战吧，挑战者！"
    ],
    linesStep2: [
      "蚀曜逃掉了，但波尼方向传来了刺眼的日月辉光！",
      "在直面双神之前，让我用阿罗拉最强阵容陪你热身！",
      "赢下我，去成为阿罗拉的首任冠军吧！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "a_m6_step1",
    trainer: { id: "story_a_m6a", name: "黑曜阿罗拉总管·蚀曜", emoji: "🕶️", kind: "a_boss" },
    trainer2: { id: "story_a_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "a_rival2" },
    reward: { coins: 2300, held: { focus_sash: 1, life_orb: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "a_m7", name: "日月双辉", anchor: "town:snow",
    needMain: "a_m6", needChamp: "alola",
    ico: "🌞", badge: "❗ 日月双神", speaker: "库库伊博士",
    goal: "成为阿罗拉冠军后前往海洋居民村外平息索尔迦雷欧与露奈雅拉",
    rewardText: "🎯大师球×1 · 🪙4200 · 开启伽勒尔线索",
    lines: [
      "紧急通报！太阳之狮索尔迦雷欧与月亮之蝠露奈雅拉同时失控降临！",
      "究极裂缝正在把风暴引向遥远的伽勒尔地区！",
      "带上这 6 颗暗黑球——先去平息炽烈的索尔迦雷欧！"
    ],
    linesStep2: [
      "耀眼的日冕渐渐温和，但满月的光束依然在颤动！",
      "露奈雅拉正等待你的回应——平息它，守护阿罗拉！"
    ],
    speaker2: "库库伊博士",
    preGiftFlag: "a_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "a_m7_step1",
    wild: { sp: "pk-791", lv: 70 },
    wild2: { sp: "pk-792", lv: 70 },
    reward: { coins: 4200, balls: { 4: 1 } }
  }
];

var STORY_TRIO_ALOLA = [
  { id: "a_s1_koko", name: "卡璞・鸣鸣", sp: "pk-785", lv: 60, anchor: "ruins_conflict",  ico: "⚡", badge: "⚡ 卡璞・鸣鸣",
    lines: ["雷光击穿了美乐美乐遗迹，守护神卡璞・鸣鸣跃到你的面前！", "击败或收服它，赢得战争遗迹的认可。"] },
  { id: "a_s1_lele", name: "卡璞・蝶蝶", sp: "pk-786", lv: 60, anchor: "ruins_life",      ico: "🌸", badge: "🌸 卡璞・蝶蝶",
    lines: ["发光的鳞粉飘满生命遗迹，卡璞・蝶蝶轻盈地注视着你！", "击败或收服它，平息精神场地波动。"] },
  { id: "a_s1_bulu", name: "卡璞・哞哞", sp: "pk-787", lv: 60, anchor: "ruins_abundance", ico: "🌿", badge: "🌿 卡璞・哞哞",
    lines: ["丰收遗迹的草木骤然暴涨，卡璞・哞哞发出了低沉鸣叫！", "击败或收服它，安抚乌拉乌拉的怒意。"] },
  { id: "a_s1_fini", name: "卡璞・鳍鳍", sp: "pk-788", lv: 60, anchor: "ruins_hope",      ico: "💧", badge: "💧 卡璞・鳍鳍",
    lines: ["彼岸遗迹雾气弥漫，卡璞・鳍鳍自清冽薄雾中缓缓现身！", "击败或收服它，完成四岛守护神巡礼。"] }
];

var STORY_SIDE_ALOLA = [
  {
    id: "a_s1", name: "四岛守护神", kind: "birds",
    needOr: { mainDone: "a_m4", fogPct: 30 },
    goal: "平息鸣鸣、蝶蝶、哞哞与鳍鳍（0/4）",
    rewardText: "每只 🌑暗黑球×2·🪙560；全清 🧪特性膏药×1·🎟️480",
    perBirdReward: { coins: 560, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 480 }
  },
  {
    id: "a_s2", name: "究极辉光：奈克洛兹玛", kind: "wild", anchor: "ultra_crater",
    needOr: { dex: 420, badges: 6 },
    ico: "🌟", badge: "❗ 奈克洛兹玛", speaker: "究极裂隙",
    goal: "图鉴发现 420 只或阿罗拉 6 Z 证后前往中央裂隙迎战奈克洛兹玛",
    rewardText: "🍬神奇糖果×4 · 🎟️400",
    lines: [
      "折射的棱镜光芒刺破苍穹，黑曜石般的身影吞噬着四周光亮。",
      "渴求光辉的奈克洛兹玛降临了——迎接这场辉光之战！"
    ],
    wild: { sp: "pk-800", lv: 70 },
    reward: { items: { candy: 4 }, tokens: 400 }
  },
  {
    id: "a_s3", name: "梦特交换：潺潺之丘", kind: "trade", anchor: "town:ocean",
    ico: "🤝", badge: "🤝 交换·火斑喵", speaker: "海边驯兽家",
    goal: "用岩狗狗/夜盗火蜥/好坏星交换梦特火斑喵",
    rewardText: "梦特火斑喵 Lv.26 · 🪙340",
    needSpecies: ["pk-744", "pk-757", "pk-747"],
    give: { sp: "pk-725", lv: 26, ability: "intimidate", abSlot: 2 },
    lines: [
      "我想收养一只活泼的岩狗狗、夜盗火蜥或好坏星陪伴巡逻。",
      "愿意交换的话，这只自带威吓特性的火斑喵就托付给你！"
    ],
    reward: { coins: 340 }
  },
  {
    id: "a_s4", name: "异界交换：碧水灵韵", kind: "trade", anchor: "town:forest",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·碧水灵兽", speaker: "丛林学者",
    goal: "用心鳞宝/谜拟丘/鬃岩狼人交换梦特碧水灵兽",
    rewardText: "梦特碧水灵兽 Lv.36 · 💊特性胶囊×1",
    needSpecies: ["pk-782", "pk-778", "pk-745"],
    give: { sp: "kz-2552", lv: 36, ability: "drizzle", abSlot: 2 },
    lines: [
      "我在研究降雨特性和丛林生态之间的关联。",
      "用心鳞宝、谜拟丘或鬃岩狼人，换这只梦特碧水灵兽怎么样？"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "a_s5", name: "可霓可诸岛课题", kind: "showcase_region", anchor: "town:mine",
    needBadges: 2, minLv: 46, idRange: [722, 809],
    ico: "🔬", badge: "🔬 诸岛课题", speaker: "可霓可研究员",
    goal: "向可霓可研究员展示 Lv.46 以上阿罗拉宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙600",
    lines: [
      "我们正在编纂阿罗拉顶尖伙伴的实战档案。",
      "只要展示给我记录即可，绝不会收走你的伙伴！"
    ],
    reward: { coins: 600, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "a_s6", name: "阿罗拉黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "阿罗拉暗影头领",
    goal: "获得 4 枚 Z 证后前往阿罗拉黑市入口击败暗影头领",
    rewardText: "🐚贝壳之铃×1 · 🟣精英球×3 · 🪙880",
    lines: [
      "敢闯到阿罗拉黑市门口来？你胆子不小啊！",
      "就用暗影咆哮虎和鳞甲龙好好招待你！"
    ],
    trainer: { id: "story_a_s6", name: "阿罗拉暗影头领", emoji: "🕶️", kind: "a_bounty" },
    reward: { coins: 880, balls: { 2: 3 }, held: { shell_bell: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.alola = {
  key: "alola", name: "阿罗拉", firstMain: "a_m1", spawnAnchor: "hauoli_exit",
  finishToast: "🎉 阿罗拉篇完结！日月重归安宁，裂隙指向伽勒尔 · ",
  main: STORY_MAIN_ALOLA, side: STORY_SIDE_ALOLA,
  trio: STORY_TRIO_ALOLA, trioSideId: "a_s1",
  trioLabel: "平息卡璞・鸣鸣、蝶蝶、哞哞与鳍鳍",
  trioDoneToast: "🎉 四岛守护神全部平息！获得 ", trioOnePrefix: "🌺 平息",
  rivalStarters: { grass: ["pk-725", "pk-727"], water: ["pk-722", "pk-724"], other: ["pk-728", "pk-730"] },
  townOffsets: {},
  extraAnchors: [
    { key: "ruins_conflict", fx: 0.20, fy: 0.24, r: 34 },
    { key: "ruins_life", fx: 0.50, fy: 0.28, r: 34 },
    { key: "ruins_abundance", fx: 0.76, fy: 0.56, r: 34 },
    { key: "ruins_hope", fx: 0.25, fy: 0.82, r: 34 },
    { key: "ultra_crater", fx: 0.35, fy: 0.53, r: 34 }
  ],
  teams: {
    a_rival1: { lvClamp: [-1, 24, 38], mons: [{ rivalStarter: 1 }, { sp: "pk-744", lvOff: -1 }] },
    a_grunt1: { lvClamp: [0, 30, 44], mons: [{ sp: "pk-738", lvOff: -1, shadow: 1 }, { sp: "pk-768", shadow: 1 }] },
    a_exec1: { lvClamp: [0, 40, 54], mons: [{ sp: "pk-738", lvOff: -2, shadow: 1 }, { sp: "pk-768", lvOff: -1, shadow: 1 }, { sp: "pk-778", shadow: 1 }] },
    a_exec2: { lvClamp: [0, 48, 64], mons: [{ sp: "pk-745", lvOff: -2, shadow: 1, ability: "sand-rush", abSlot: 1 }, { sp: "pk-727", lvOff: -1, shadow: 1, ability: "intimidate", abSlot: 2 }, { sp: "pk-730", lvOff: -1, shadow: 1, ability: "liquid-voice", abSlot: 2 }, { sp: "pk-784", shadow: 1, ability: "bulletproof", abSlot: 0 }] },
    a_boss: { mons: [{ sp: "pk-778", lv: 60, shadow: 1 }, { sp: "pk-727", lv: 62, shadow: 1, ability: "intimidate", abSlot: 2 }, { sp: "pk-730", lv: 63, shadow: 1, ability: "liquid-voice", abSlot: 2 }, { sp: "pk-784", lv: 65, shadow: 1, ability: "bulletproof", abSlot: 0 }] },
    a_rival2: { mons: [{ rivalStarter: 2, lv: 65 }, { sp: "pk-745", lv: 61, ability: "sand-rush", abSlot: 1 }, { sp: "pk-778", lv: 62 }, { sp: "pk-784", lv: 65, ability: "bulletproof", abSlot: 0 }] },
    a_bounty: { lvClamp: [0, 52, 56], mons: [{ sp: "pk-727", lvOff: -2, shadow: 1, ability: "intimidate", abSlot: 2 }, { sp: "pk-768", lvOff: -1, shadow: 1 }, { sp: "pk-784", shadow: 1, ability: "bulletproof", abSlot: 0 }] }
  }
};
