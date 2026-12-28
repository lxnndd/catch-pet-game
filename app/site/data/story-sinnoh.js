"use strict";
/* 神奥篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_SINNOH = [
  {
    id: "s_m1", name: "双叶启程", anchor: "twinleaf_exit",
    ico: "🧑‍🔬", badge: "❗ 山梨博士", speaker: "山梨博士",
    goal: "前往双叶镇出口与山梨博士会合",
    rewardText: "⚪标准球×3 · 🪙160",
    lines: [
      "神奥三大湖泊的波动出现了异常扭曲，这背后正是黑曜会在操弄时空能量。",
      "陆羽刚刚朝着黑金方向出发了，他的战意比在丰缘时更加炽烈。",
      "带上这组标准球和旅费，去揭开神奥时空异变的真相吧！"
    ],
    action: "complete",
    reward: { coins: 160, balls: { 0: 3 } }
  },
  {
    id: "s_m2", name: "黑金交锋", anchor: "town:mine",
    needMain: "s_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚神奥徽章后前往黑金市外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙340",
    lines: [
      "哼，你抵达神奥的速度还真够快的。",
      "这里的山脉险峻得很，刚好适合测试我们双方的爆发力！",
      "上吧，别在矿脉口手下留情！"
    ],
    action: "battle",
    trainer: { id: "story_s_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "s_rival1" },
    reward: { coins: 340, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "s_m3", name: "百代暗影", anchor: "town:forest",
    needMain: "s_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜神奥干事", speaker: "黑曜神奥干事",
    goal: "获得 2 枚神奥徽章后前往百代市外解救异界狼族伙伴",
    rewardText: "梦特冷月狼 Lv.26 · 🔵加强球×3 · 🪙500",
    lines: [
      "这只冷月狼的裂隙信号非常纯正，绝对不能让你抢回去！",
      "百代森林的古塔下面已经布满了暗影增幅器。",
      "想救它？那就接下我的暗影连击！"
    ],
    action: "battle",
    trainer: { id: "story_s_m3", name: "黑曜神奥干事", emoji: "🕶️", kind: "s_grunt1" },
    reward: { coins: 500, balls: { 1: 3 }, giftPet: { sp: "kz-159", lv: 26, ability: "technician", abSlot: 2 } }
  },
  {
    id: "s_m4", name: "帷幕突围", anchor: "town:desert",
    needMain: "s_m3", needBadges: 4,
    ico: "⚡", badge: "❗ 干部·星曜", speaker: "黑曜干部·星曜",
    goal: "获得 4 枚神奥徽章后前往帷幕市外阻止星曜掠夺湖畔能量",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙720 · 三圣菇线索",
    lines: [
      "只要提取出三座湖泊的意志、感情与知识之力，就能编织出时空锁链！",
      "你以为追到这里就能阻止我？",
      "让我的暗影路卡利欧教训你一顿吧！"
    ],
    action: "battle",
    trainer: { id: "story_s_m4", name: "黑曜干部·星曜", emoji: "⚡", kind: "s_exec1" },
    reward: { coins: 720, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "s_m5", name: "切锋雪原", anchor: "town:snow",
    needMain: "s_m4", needBadges: 6,
    ico: "❄️", badge: "❗ 干部·寒曜", speaker: "黑曜干部·寒曜",
    goal: "获得 6 枚神奥徽章后前往切锋市外摧毁时空谐振塔",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1050",
    lines: [
      "极北的寒风里，时空裂痕已经开始扩张了。",
      "黑曜总管正在巅峰等待着最终降临！",
      "想过去的话，先扛住我的烈咬陆鲨！"
    ],
    action: "battle",
    trainer: { id: "story_s_m5", name: "黑曜干部·寒曜", emoji: "❄️", kind: "s_exec2" },
    reward: { coins: 1050, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "s_m6", name: "神奥前夜", anchor: "league_front",
    needMain: "s_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜神奥总管·冥星",
    goal: "集齐 8 枚神奥徽章后前往神奥联盟前迎战冥星与陆羽",
    rewardText: "🎗️气势披带 · 🪙护符金币 · 🎂大经验糖×3 · 🪙2000",
    lines: [
      "集齐了 8 枚徽章又怎样？等我们掌握时间与空间，整个联盟都会改写！",
      "暗影强化的精锐阵容，可不会给任何侥幸留机会。",
      "就在这里倒下吧，挑战者！"
    ],
    linesStep2: [
      "冥星逃进了山脉深处，时间与空间双神的气息正在剧烈碰撞。",
      "去平息它们之前，让我用全力跟你再战一场！",
      "赢下我，去登上神奥联盟的顶点！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "s_m6_step1",
    trainer: { id: "story_s_m6a", name: "黑曜神奥总管·冥星", emoji: "🕶️", kind: "s_boss" },
    trainer2: { id: "story_s_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "s_rival2" },
    reward: { coins: 2000, held: { focus_sash: 1, amulet_coin: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "s_m7", name: "时空之巅", anchor: "town:volcano",
    needMain: "s_m6", needChamp: "sinnoh",
    ico: "⏳", badge: "❗ 时空双神", speaker: "山梨博士",
    goal: "成为神奥冠军后前往水脉火山口外平息帝牙卢卡与帕路奇亚",
    rewardText: "🎯大师球×1 · 🪙3800 · 开启合众线索",
    lines: [
      "紧急联络！时间之神帝牙卢卡与空间之神帕路奇亚同时被裂隙惊醒了！",
      "这股震荡已经顺着洋流传到了远方的合众地区！",
      "拿好这 6 颗暗黑球——先去平息帝牙卢卡的时间风暴！"
    ],
    linesStep2: [
      "时间重新开始平稳流动，但空间裂痕还在持续撕扯！",
      "帕路奇亚现身了——快去平息它，守护神奥！"
    ],
    speaker2: "山梨博士",
    preGiftFlag: "s_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "s_m7_step1",
    wild: { sp: "pk-483", lv: 70 },
    wild2: { sp: "pk-484", lv: 70 },
    reward: { coins: 3800, balls: { 4: 1 } }
  }
];

var STORY_TRIO_SINNOH = [
  { id: "s_s1_uxie",    name: "由克希",   sp: "pk-480", lv: 55, anchor: "lake_acuity", ico: "🧠", badge: "🧠 由克希",
    lines: ["睿智湖面泛起金色涟漪，知识之神由克希悄然现身！", "击败或收服它，安抚湖畔波动。"] },
  { id: "s_s1_mesprit", name: "艾姆利多", sp: "pk-481", lv: 55, anchor: "lake_verity", ico: "💗", badge: "💗 艾姆利多",
    lines: ["心齐湖面轻颤，感情之神艾姆利多注视着你！", "击败或收服它，让心之光芒归位。"] },
  { id: "s_s1_azelf",   name: "亚克诺姆", sp: "pk-482", lv: 55, anchor: "lake_valor",  ico: "💙", badge: "💙 亚克诺姆",
    lines: ["立志湖上空亮起蔚蓝光点，意志之神亚克诺姆发出了考验！", "击败或收服它，完成湖畔三圣菇巡礼。"] }
];

var STORY_SIDE_SINNOH = [
  {
    id: "s_s1", name: "湖畔三圣菇", kind: "birds",
    needOr: { mainDone: "s_m4", fogPct: 30 },
    goal: "平息由克希、艾姆利多与亚克诺姆（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙500；全清 🧪特性膏药×1·🎟️400",
    perBirdReward: { coins: 500, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 400 }
  },
  {
    id: "s_s2", name: "反转裂缝：骑拉帝纳", kind: "wild", anchor: "distortion_rift",
    needOr: { dex: 240, badges: 6 },
    ico: "👻", badge: "❗ 骑拉帝纳", speaker: "反转裂缝",
    goal: "图鉴发现 240 只或神奥 6 徽章后前往天冠山裂缝迎战骑拉帝纳",
    rewardText: "🍬神奇糖果×3 · 🎟️350",
    lines: [
      "山脊间的引力突然紊乱，一道漆黑的裂缝缓缓张开。",
      "来自反转世界的王者骑拉帝纳降临了！"
    ],
    wild: { sp: "pk-487", lv: 70 },
    reward: { items: { candy: 3 }, tokens: 350 }
  },
  {
    id: "s_s3", name: "梦特交换：家缘波导", kind: "trade", anchor: "town:flower",
    ico: "🤝", badge: "🤝 交换·利欧路", speaker: "家缘波导师",
    goal: "用姆克儿/小猫怪/泳圈鼬交换梦特利欧路",
    rewardText: "梦特利欧路 Lv.22 · 🪙280",
    needSpecies: ["pk-396", "pk-403", "pk-418"],
    give: { sp: "pk-447", lv: 22, ability: "prankster", abSlot: 2 },
    lines: [
      "我想收养一只充满活力的姆克儿、小猫怪或泳圈鼬作陪练。",
      "愿意交换的话，这只拥有隐藏特性的利欧路就跟你走！"
    ],
    reward: { coins: 280 }
  },
  {
    id: "s_s4", name: "异界交换：极地雄狮", kind: "trade", anchor: "town:ocean",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·雪狮", speaker: "湿原驯兽师",
    goal: "用圆陆鲨/伦琴猫/艾路雷朵交换梦特帝王雪狮",
    rewardText: "梦特帝王雪狮 Lv.32 · 💊特性胶囊×1",
    needSpecies: ["pk-443", "pk-405", "pk-475"],
    give: { sp: "kz-132", lv: 32, ability: "adaptability", abSlot: 2 },
    lines: [
      "听说你手上有不少神奥的狠角色？",
      "用圆陆鲨、伦琴猫或艾路雷朵，换我这只适应力帝王雪狮吧！"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "s_s5", name: "滨海精锐课题", kind: "showcase_region", anchor: "town:plain",
    needBadges: 2, minLv: 40, idRange: [387, 493],
    ico: "🔬", badge: "🔬 精锐课题", speaker: "滨海工程师",
    goal: "向滨海工程师展示 Lv.40 以上神奥宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙540",
    lines: [
      "我想记录一只高练度的神奥伙伴，或者稀有的闪光异色样本。",
      "只要展示一下就好，绝不会收走你的伙伴！"
    ],
    reward: { coins: 540, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "s_s6", name: "神奥黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "神奥暗影赏金犯",
    goal: "获得 4 枚神奥徽章后前往神奥黑市入口击败暗影赏金犯",
    rewardText: "🐚贝壳之铃×1 · 🟣精英球×3 · 🪙780",
    lines: [
      "连黑曜干部都栽在你手里？那可别小看我的地下暗影队！",
      "赢下这一战，这枚贝壳之铃就是你的了！"
    ],
    trainer: { id: "story_s_s6", name: "神奥暗影赏金犯", emoji: "🕶️", kind: "s_bounty" },
    reward: { coins: 780, balls: { 2: 3 }, held: { shell_bell: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.sinnoh = {
  key: "sinnoh", name: "神奥", firstMain: "s_m1", spawnAnchor: "twinleaf_exit",
  finishToast: "🎉 神奥篇完结！时空归位，裂隙指向合众 · ",
  main: STORY_MAIN_SINNOH, side: STORY_SIDE_SINNOH,
  trio: STORY_TRIO_SINNOH, trioSideId: "s_s1",
  trioLabel: "平息由克希、艾姆利多与亚克诺姆",
  trioDoneToast: "🎉 湖畔三圣菇全部平息！获得 ", trioOnePrefix: "💎 平息",
  rivalStarters: { grass: ["pk-390", "pk-392"], water: ["pk-387", "pk-389"], other: ["pk-393", "pk-395"] },
  townOffsets: {},
  extraAnchors: [
    { key: "lake_verity", fx: 0.24, fy: 0.76, r: 34 },
    { key: "lake_valor", fx: 0.66, fy: 0.68, r: 34 },
    { key: "lake_acuity", fx: 0.46, fy: 0.18, r: 34 },
    { key: "distortion_rift", fx: 0.44, fy: 0.48, r: 34 }
  ],
  teams: {
    s_rival1: { lvClamp: [-1, 18, 32], mons: [{ rivalStarter: 1 }, { sp: "pk-396", lvOff: -1 }] },
    s_grunt1: { lvClamp: [0, 24, 38], mons: [{ sp: "pk-461", lvOff: -1, shadow: 1 }, { sp: "pk-398", shadow: 1, ability: "intimidate", abSlot: 0 }] },
    s_exec1: { lvClamp: [0, 34, 48], mons: [{ sp: "pk-462", lvOff: -2, ability: "sturdy", abSlot: 1 }, { sp: "pk-398", lvOff: -1, shadow: 1, ability: "intimidate", abSlot: 0 }, { sp: "pk-448", shadow: 1, ability: "justified", abSlot: 2 }] },
    s_exec2: { lvClamp: [0, 42, 58], mons: [{ sp: "pk-461", lvOff: -2, shadow: 1 }, { sp: "pk-407", lvOff: -1, shadow: 1, ability: "technician", abSlot: 2 }, { sp: "pk-468", lvOff: -1, shadow: 1, ability: "serene-grace", abSlot: 1 }, { sp: "pk-445", shadow: 1, ability: "rough-skin", abSlot: 2 }] },
    s_boss: { mons: [{ sp: "pk-462", lv: 56, shadow: 1, ability: "analytic", abSlot: 2 }, { sp: "pk-461", lv: 58, shadow: 1 }, { sp: "pk-448", lv: 60, shadow: 1, ability: "inner-focus", abSlot: 1 }, { sp: "pk-445", lv: 62, shadow: 1, ability: "rough-skin", abSlot: 2 }] },
    s_rival2: { mons: [{ rivalStarter: 2, lv: 62 }, { sp: "pk-405", lv: 58, ability: "intimidate", abSlot: 1 }, { sp: "pk-448", lv: 59, ability: "justified", abSlot: 2 }, { sp: "pk-445", lv: 62, ability: "rough-skin", abSlot: 2 }] },
    s_bounty: { lvClamp: [0, 46, 50], mons: [{ sp: "pk-461", lvOff: -2, shadow: 1 }, { sp: "pk-462", lvOff: -1, shadow: 1, ability: "sturdy", abSlot: 1 }, { sp: "pk-448", shadow: 1, ability: "inner-focus", abSlot: 1 }] }
  }
};
