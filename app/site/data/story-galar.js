"use strict";
/* 伽勒尔篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_GALAR = [
  {
    id: "g_m1", name: "化朗出发", anchor: "postwick_exit",
    ico: "🧑‍🔬", badge: "❗ 木兰博士", speaker: "木兰博士",
    goal: "前往化朗镇出口与木兰博士会合",
    rewardText: "⚪标准球×3 · 🪙200",
    lines: [
      "伽勒尔地下的极巨能量被黑曜会干扰，旷野和王冠雪原都出现了异常波动。",
      "陆羽已经带着满腔斗志朝草路竞技场奔去，他说绝对不会在伽勒尔认输！",
      "收下这组标准球和旅费，向着宫门冠军杯进发吧！"
    ],
    action: "complete",
    reward: { coins: 200, balls: { 0: 3 } }
  },
  {
    id: "g_m2", name: "草路首战", anchor: "town:plain",
    needMain: "g_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚伽勒尔徽章后前往草路镇外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙420",
    lines: [
      "竞技场的欢呼声真是让人热血沸腾！",
      "既然撞见了，就赶紧打一场热身赛吧！",
      "接招，我可不会手软！"
    ],
    action: "battle",
    trainer: { id: "story_g_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "g_rival1" },
    reward: { coins: 420, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "g_m3", name: "机擎暗流", anchor: "town:volcano",
    needMain: "g_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜伽勒尔干事", speaker: "黑曜伽勒尔干事",
    goal: "获得 2 枚伽勒尔徽章后前往机擎市外解救烈火战神",
    rewardText: "梦特烈火战神 Lv.34 · 🔵加强球×3 · 🪙600",
    lines: [
      "这只拥有焦香之躯的烈火战神简直是完美的炉心动力！",
      "别想把它从黑曜会机擎分部带走！",
      "上吧，暗影颤弦蝾螈！"
    ],
    action: "battle",
    trainer: { id: "story_g_m3", name: "黑曜伽勒尔干事", emoji: "🕶️", kind: "g_grunt1" },
    reward: { coins: 600, balls: { 1: 3 }, giftPet: { sp: "kz-504", lv: 34, ability: "well-baked-body", abSlot: 2 } }
  },
  {
    id: "g_m4", name: "舞姿迷雾", anchor: "town:flower",
    needMain: "g_m3", needBadges: 4,
    ico: "🌫️", badge: "❗ 干部·极曜", speaker: "黑曜干部·极曜",
    goal: "获得 4 枚伽勒尔徽章后前往舞姿镇外驱散迷雾装置",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙850 · 王冠荒原线索",
    lines: [
      "整片旷野的能量很快就会汇聚到王冠荒原的三大遗迹上！",
      "布莉姆温与钢铠鸦的组合可不是那么容易突破的。",
      "觉悟吧，就在这片迷雾里停下脚步！"
    ],
    action: "battle",
    trainer: { id: "story_g_m4", name: "黑曜干部·极曜", emoji: "🌫️", kind: "g_exec1" },
    reward: { coins: 850, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "g_m5", name: "拳关危机", anchor: "town:mine",
    needMain: "g_m4", needBadges: 6,
    ico: "⚡", badge: "❗ 干部·钢穹", speaker: "黑曜干部·钢穹",
    goal: "获得 6 枚伽勒尔徽章后前往拳关市外拦截钢穹",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1250",
    lines: [
      "拳关能源塔已经开始过载，连双神剑盾的传说都被惊醒了！",
      "暗影铝钢龙和多龙巴鲁托已经蓄势待发。",
      "想关掉反应炉？先赢过我再说！"
    ],
    action: "battle",
    trainer: { id: "story_g_m5", name: "黑曜干部·钢穹", emoji: "⚡", kind: "g_exec2" },
    reward: { coins: 1250, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "g_m6", name: "宫门前夜", anchor: "league_front",
    needMain: "g_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜伽勒尔总管·暗极",
    goal: "集齐 8 枚伽勒尔徽章后前往宫门冠军杯前迎战暗极与陆羽",
    rewardText: "🥊讲究头带 · 🍎剩饭 · 🎂大经验糖×3 · 🪙2400",
    lines: [
      "连 8 座竞技场都拦不住你？那就在宫门门前由我终结这一切！",
      "黑曜大总帅就在最后的帕底亚等着回收全部成果！",
      "接招吧，全力一击！"
    ],
    linesStep2: [
      "暗极已经败走，战竞雪原的剑盾之光正在直冲云霄！",
      "去唤醒并平息它们之前，先和我决出这片赛场的胜负！",
      "赢下我，去举起伽勒尔冠军杯吧！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "g_m6_step1",
    trainer: { id: "story_g_m6a", name: "黑曜伽勒尔总管·暗极", emoji: "🕶️", kind: "g_boss" },
    trainer2: { id: "story_g_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "g_rival2" },
    reward: { coins: 2400, held: { choice_band: 1, leftovers: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "g_m7", name: "苍蓝之剑与深红之盾", anchor: "town:snow",
    needMain: "g_m6", needChamp: "galar",
    ico: "⚔️", badge: "❗ 剑盾双狼", speaker: "木兰博士",
    goal: "成为伽勒尔冠军后前往战竞镇外平息苍响与藏玛然特",
    rewardText: "🎯大师球×1 · 🪙4400 · 开启帕底亚线索",
    lines: [
      "大事不妙！剑之王苍响与盾之王藏玛然特正同时在雪原发出警告！",
      "黑曜总帅最后的裂隙信号已经锁定在帕底亚的第零区！",
      "带上这 6 颗暗黑球——先去平息苍响的凛冽剑光！"
    ],
    linesStep2: [
      "苍蓝之剑收敛了锋芒，深红之盾正坚定地注视着你！",
      "平息藏玛然特，准备迎接最终的帕底亚决战吧！"
    ],
    speaker2: "木兰博士",
    preGiftFlag: "g_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "g_m7_step1",
    wild: { sp: "pk-888", lv: 70 },
    wild2: { sp: "pk-889", lv: 70 },
    reward: { coins: 4400, balls: { 4: 1 } }
  }
];

var STORY_TRIO_GALAR = [
  { id: "g_s1_eleki",    name: "雷吉艾勒奇", sp: "pk-894", lv: 60, anchor: "crown_elec",   ico: "⚡", badge: "⚡ 雷吉艾勒奇",
    lines: ["跳跃的高压电弧照亮荒原，雷吉艾勒奇急速闪现！", "击败或收服它，平息失控电能。"] },
  { id: "g_s1_drago",    name: "雷吉铎拉戈", sp: "pk-895", lv: 60, anchor: "crown_dragon", ico: "🐉", badge: "🐉 雷吉铎拉戈",
    lines: ["龙形能量在洞壁上共鸣，雷吉铎拉戈展开了双翼！", "击败或收服它，安抚古代龙之结晶。"] },
  { id: "g_s1_calyrex",  name: "蕾冠王",     sp: "pk-898", lv: 60, anchor: "crown_peak",   ico: "👑", badge: "👑 蕾冠王",
    lines: ["王冠之巅微风轻拂，古老的丰饶之王蕾冠王现身了！", "击败或收服它，完成王冠荒原传说。"] }
];

var STORY_SIDE_GALAR = [
  {
    id: "g_s1", name: "王冠荒原三传说", kind: "birds",
    needOr: { mainDone: "g_m4", fogPct: 30 },
    goal: "平息雷吉艾勒奇、雷吉铎拉戈与蕾冠王（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙580；全清 🧪特性膏药×1·🎟️480",
    perBirdReward: { coins: 580, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 480 }
  },
  {
    id: "g_s2", name: "暗夜极巨：无极汰那", kind: "wild", anchor: "energy_plant",
    needOr: { dex: 480, badges: 6 },
    ico: "☠️", badge: "❗ 无极汰那", speaker: "能源厂上空",
    goal: "图鉴发现 480 只或伽勒尔 6 徽章后前往能源厂外迎战无极汰那",
    rewardText: "🍬神奇糖果×4 · 🎟️420",
    lines: [
      "猩红的旋涡撕裂了北方的夜空，狂暴的能量正在四处溢出。",
      "异星巨兽无极汰那降临了——迎战吧！"
    ],
    wild: { sp: "pk-890", lv: 70 },
    reward: { items: { candy: 4 }, tokens: 420 }
  },
  {
    id: "g_s3", name: "梦特交换：水舟王牌", kind: "trade", anchor: "town:ocean",
    ico: "🤝", badge: "🤝 交换·炎兔儿", speaker: "水舟前锋",
    goal: "用稚山雀/电音婴/多龙梅西亚交换梦特炎兔儿",
    rewardText: "梦特炎兔儿 Lv.28 · 🪙360",
    needSpecies: ["pk-821", "pk-848", "pk-885"],
    give: { sp: "pk-813", lv: 28, ability: "libero", abSlot: 2 },
    lines: [
      "我正在组建一支速度拉满的伽勒尔新秀队伍！",
      "用稚山雀、电音婴或多龙梅西亚换这只自由者炎兔儿吧！"
    ],
    reward: { coins: 360 }
  },
  {
    id: "g_s4", name: "异界交换：冰龙觉醒", kind: "trade", anchor: "town:forest",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·冰龙王", speaker: "尖钉龙骑手",
    goal: "用钢铠鸦/铝钢龙/多龙巴鲁托交换梦特冰龙王",
    rewardText: "梦特冰龙王 Lv.38 · 💊特性胶囊×1",
    needSpecies: ["pk-823", "pk-884", "pk-887"],
    give: { sp: "kz-802", lv: 38, ability: "dragons-maw", abSlot: 2 },
    lines: [
      "冰与龙的锋芒是最让人着迷的组合！",
      "用钢铠鸦、铝钢龙或多龙巴鲁托，换这只龙颚冰龙王吧！"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "g_s5", name: "溯传竞技课题", kind: "showcase_region", anchor: "town:desert",
    needBadges: 2, minLv: 48, idRange: [810, 905],
    ico: "🔬", badge: "🔬 竞技课题", speaker: "溯传分析师",
    goal: "向溯传分析师展示 Lv.48 以上伽勒尔宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙620",
    lines: [
      "冠军杯赛前分析正需要一只高练度的伽勒尔主力或闪光宠作为样本。",
      "只需看一眼，绝不会收走你的伙伴！"
    ],
    reward: { coins: 620, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "g_s6", name: "伽勒尔黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "伽勒尔暗影头目",
    goal: "获得 4 枚伽勒尔徽章后前往伽勒尔黑市入口击败暗影头目",
    rewardText: "🪙护符金币×1 · 🟣精英球×3 · 🪙900",
    lines: [
      "你一路追杀黑曜分部到这里，真以为没人能拦你？",
      "尝尝暗影钢铠鸦与多龙巴鲁托的速度吧！"
    ],
    trainer: { id: "story_g_s6", name: "伽勒尔暗影头目", emoji: "🕶️", kind: "g_bounty" },
    reward: { coins: 900, balls: { 2: 3 }, held: { amulet_coin: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.galar = {
  key: "galar", name: "伽勒尔", firstMain: "g_m1", spawnAnchor: "postwick_exit",
  finishToast: "🎉 伽勒尔篇完结！剑盾归位，最终裂隙指向帕底亚 · ",
  main: STORY_MAIN_GALAR, side: STORY_SIDE_GALAR,
  trio: STORY_TRIO_GALAR, trioSideId: "g_s1",
  trioLabel: "平息雷吉艾勒奇、雷吉铎拉戈与蕾冠王",
  trioDoneToast: "🎉 王冠荒原三传说全部平息！获得 ", trioOnePrefix: "👑 平息",
  rivalStarters: { grass: ["pk-813", "pk-815"], water: ["pk-810", "pk-812"], other: ["pk-816", "pk-818"] },
  townOffsets: {},
  extraAnchors: [
    { key: "crown_elec", fx: 0.42, fy: 0.82, r: 34 },
    { key: "crown_dragon", fx: 0.58, fy: 0.44, r: 34 },
    { key: "crown_peak", fx: 0.52, fy: 0.20, r: 34 },
    { key: "energy_plant", fx: 0.48, fy: 0.16, r: 34 }
  ],
  teams: {
    g_rival1: { lvClamp: [-1, 26, 40], mons: [{ rivalStarter: 1 }, { sp: "pk-821", lvOff: -1 }] },
    g_grunt1: { lvClamp: [0, 32, 46], mons: [{ sp: "pk-849", lvOff: -1, shadow: 1, ability: "punk-rock", abSlot: 0 }, { sp: "pk-823", shadow: 1, ability: "mirror-armor", abSlot: 2 }] },
    g_exec1: { lvClamp: [0, 42, 56], mons: [{ sp: "pk-849", lvOff: -2, shadow: 1, ability: "punk-rock", abSlot: 0 }, { sp: "pk-858", lvOff: -1, shadow: 1, ability: "magic-bounce", abSlot: 2 }, { sp: "pk-823", shadow: 1, ability: "mirror-armor", abSlot: 2 }] },
    g_exec2: { lvClamp: [0, 50, 66], mons: [{ sp: "pk-861", lvOff: -2, shadow: 1, ability: "prankster", abSlot: 0 }, { sp: "pk-884", lvOff: -1, shadow: 1, ability: "stalwart", abSlot: 2 }, { sp: "pk-815", lvOff: -1, shadow: 1, ability: "libero", abSlot: 2 }, { sp: "pk-887", shadow: 1, ability: "infiltrator", abSlot: 1 }] },
    g_boss: { mons: [{ sp: "pk-861", lv: 61, shadow: 1, ability: "prankster", abSlot: 0 }, { sp: "pk-858", lv: 63, shadow: 1, ability: "magic-bounce", abSlot: 2 }, { sp: "pk-884", lv: 64, shadow: 1, ability: "stalwart", abSlot: 2 }, { sp: "pk-887", lv: 66, shadow: 1, ability: "infiltrator", abSlot: 1 }] },
    g_rival2: { mons: [{ rivalStarter: 2, lv: 66 }, { sp: "pk-823", lv: 62, ability: "mirror-armor", abSlot: 2 }, { sp: "pk-861", lv: 63, ability: "prankster", abSlot: 0 }, { sp: "pk-887", lv: 66, ability: "infiltrator", abSlot: 1 }] },
    g_bounty: { lvClamp: [0, 54, 58], mons: [{ sp: "pk-823", lvOff: -2, shadow: 1, ability: "mirror-armor", abSlot: 2 }, { sp: "pk-884", lvOff: -1, shadow: 1, ability: "stalwart", abSlot: 2 }, { sp: "pk-887", shadow: 1, ability: "infiltrator", abSlot: 1 }] }
  }
};
