"use strict";
/* 帕底亚篇主线（7幕 · 九区大结局）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_PALDEA = [
  {
    id: "p_m1", name: "小匙终旅", anchor: "cabo_exit",
    ico: "🧑‍🔬", badge: "❗ 奥琳博士", speaker: "奥琳博士",
    goal: "前往小匙镇出口与奥琳博士和陆羽会合",
    rewardText: "⚪标准球×3 · 🪙220",
    lines: [
      "八个地区的时空裂隙都在指向同一个源头——帕底亚中央的第零区！",
      "黑曜大总帅「零曜」就在那里企图彻底融合过去、未来与异界洛克世界。",
      "我和陆羽会全力支援你，向最后 8 座道馆与终极决战出发吧！"
    ],
    action: "complete",
    reward: { coins: 220, balls: { 0: 3 } }
  },
  {
    id: "p_m2", name: "圆模再战", anchor: "town:forest",
    needMain: "p_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚帕底亚徽章后前往圆模镇外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙450",
    lines: [
      "一路从关都打到帕底亚，这是我们最后一段并肩的旅程了。",
      "可别因此放松下来——我依然会拼命追上你！",
      "上吧，让我见识你积攒了九个地区的全部力量！"
    ],
    action: "battle",
    trainer: { id: "story_p_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "p_rival1" },
    reward: { coins: 450, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "p_m3", name: "酿光暗线", anchor: "town:ocean",
    needMain: "p_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜核心干事", speaker: "黑曜核心干事",
    goal: "获得 2 枚帕底亚徽章后前往酿光市外解救圣龙阿布",
    rewardText: "梦特圣龙阿布 Lv.36 · 🔵加强球×3 · 🪙650",
    lines: [
      "这只圣龙阿布可是从裂隙核心溢出的珍贵样本！",
      "零曜大人很快就会完成最终的时空融合！",
      "想救它？那就接下我的暗影巨锻匠吧！"
    ],
    action: "battle",
    trainer: { id: "story_p_m3", name: "黑曜核心干事", emoji: "🕶️", kind: "p_grunt1" },
    reward: { coins: 650, balls: { 1: 3 }, giftPet: { sp: "kz-1999", lv: 36, ability: "sheer-force", abSlot: 2 } }
  },
  {
    id: "p_m4", name: "锦汇截击", anchor: "town:plain",
    needMain: "p_m3", needBadges: 4,
    ico: "🔥", badge: "❗ 护卫·烬曜", speaker: "黑曜总帅护卫·烬曜",
    goal: "获得 4 枚帕底亚徽章后前往锦汇镇外击破烬曜防线",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙900 · 四灾厄线索",
    lines: [
      "四座古老的灾厄神庙已经松动，帕底亚的封印撑不了多久了。",
      "身为大总帅的直属护卫，我绝不会让你再往前一步！",
      "苍炎刃鬼、弃世猴，全力出击！"
    ],
    action: "battle",
    trainer: { id: "story_p_m4", name: "黑曜总帅护卫·烬曜", emoji: "🔥", kind: "p_exec1" },
    reward: { coins: 900, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "p_m5", name: "霜抹绝壁", anchor: "town:snow",
    needMain: "p_m4", needBadges: 6,
    ico: "❄️", badge: "❗ 副官·终曜", speaker: "黑曜总帅副官·终曜",
    goal: "获得 6 枚帕底亚徽章后前往霜抹山外击败副官终曜",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1300",
    lines: [
      "零曜大人已经在联盟大门和第零区布下最后的防阵。",
      "能赢过我的暗影赛富豪和戟脊龙，才算有资格见他！",
      "全力一战吧！"
    ],
    action: "battle",
    trainer: { id: "story_p_m5", name: "黑曜总帅副官·终曜", emoji: "❄️", kind: "p_exec2" },
    reward: { coins: 1300, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "p_m6", name: "终幕前夜：总帅零曜", anchor: "league_front",
    needMain: "p_m5", needBadges: 8,
    ico: "👑", badge: "❗ 大总帅·零曜", speaker: "黑曜大总帅·零曜",
    goal: "集齐 8 枚帕底亚徽章后前往帕底亚联盟前决战零曜与陆羽",
    rewardText: "🔮生命宝珠 · 🎗️气势披带 · 🎂大经验糖×4 · 🪙2800",
    lines: [
      "终于见到你了，追逐了我整整九个地区的宿敌。",
      "暗影能量已经淬炼到极限，就让一切在今天做个了断！",
      "接招吧——这是黑曜大总帅的最终全力！"
    ],
    linesStep2: [
      "……零曜终于彻底认输了，黑曜会长达九个地区的阴谋结束了！",
      "剩下的，就是第零区边缘最后的过去与未来之神，以及我们俩的巅峰对决！",
      "放马过来吧——我要用全力和你打完这最痛快的一战！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "p_m6_step1",
    trainer: { id: "story_p_m6a", name: "黑曜大总帅·零曜", emoji: "🕶️", kind: "p_boss" },
    trainer2: { id: "story_p_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "p_rival2" },
    reward: { coins: 2800, held: { life_orb: 1, focus_sash: 1 }, items: { exp_l: 4 } }
  },
  {
    id: "p_m7", name: "过去与未来的交汇", anchor: "area_zero_rim",
    needMain: "p_m6", needChamp: "paldea",
    ico: "🌟", badge: "❗ 第零区终章", speaker: "奥琳博士",
    goal: "成为帕底亚首席冠军后前往第零区边缘平息故勒顿与密勒顿",
    rewardText: "🎯大师球×2 · 🧪特性膏药×1 · 🪙5000 · 九区裂隙闭合",
    lines: [
      "最后一步了！第零区深处，古代之龙故勒顿与未来之龙密勒顿正同时暴走！",
      "只要平息这两股截然相反的力量，九大地区的时空裂隙就会彻底闭合！",
      "收好这 8 颗暗黑球——先去平息故勒顿的远古咆哮吧！"
    ],
    linesStep2: [
      "炽热的阳光渐渐平和，只剩下一道横跨未来的蓝色闪电！",
      "密勒顿就在眼前——平息它，为九大地区的冒险画上最圆满的句号！"
    ],
    speaker2: "奥琳博士",
    preGiftFlag: "p_m7_balls",
    preGift: { balls: { 3: 8 } },
    action: "wild2",
    stepFlag: "p_m7_step1",
    wild: { sp: "pk-1007", lv: 72 },
    wild2: { sp: "pk-1008", lv: 72 },
    reward: { coins: 5000, balls: { 4: 2 }, items: { ability_patch: 1 } }
  }
];

var STORY_TRIO_PALDEA = [
  { id: "p_s1_wochien",  name: "古简蜗", sp: "pk-1001", lv: 62, anchor: "shrine_grass",  ico: "🍃", badge: "🍃 古简蜗",
    lines: ["腐朽的木简散落草地，灾厄之简古简蜗缓缓苏醒！", "击败或收服它，重新封稳灾厄之力。"] },
  { id: "p_s1_chienpao", name: "古剑豹", sp: "pk-1002", lv: 62, anchor: "shrine_ice",    ico: "❄️", badge: "❄️ 古剑豹",
    lines: ["断剑般的冰牙闪着寒芒，古剑豹在雪风中跃出！", "击败或收服它，压制凛冽剑意。"] },
  { id: "p_s1_tinglu",   name: "古鼎鹿", sp: "pk-1003", lv: 62, anchor: "shrine_ground", ico: "🪨", badge: "🪨 古鼎鹿",
    lines: ["沉重的古鼎砸裂了山岩，古鼎鹿低头蓄势待发！", "击败或收服它，平息大地颤动。"] },
  { id: "p_s1_chiyu",    name: "古玉鱼", sp: "pk-1004", lv: 62, anchor: "shrine_fire",   ico: "🔥", badge: "🔥 古玉鱼",
    lines: ["勾玉燃烧起滚烫金焰，古玉鱼自热浪中凌空游来！", "击败或收服它，完成四灾厄封印。"] }
];

var STORY_SIDE_PALDEA = [
  {
    id: "p_s1", name: "帕底亚四灾厄", kind: "birds",
    needOr: { mainDone: "p_m4", fogPct: 30 },
    goal: "平息古简蜗、古剑豹、古鼎鹿与古玉鱼（0/4）",
    rewardText: "每只 🌑暗黑球×2·🪙600；全清 🧪特性膏药×1·🎟️520",
    perBirdReward: { coins: 600, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 520 }
  },
  {
    id: "p_s2", name: "第零区晶光：太乐巴戈斯", kind: "wild", anchor: "town:volcano",
    needOr: { dex: 550, badges: 6 },
    ico: "💎", badge: "❗ 太乐巴戈斯", speaker: "晶光祭坛",
    goal: "图鉴发现 550 只或帕底亚 6 徽章后前往焙固镇外迎战太乐巴戈斯",
    rewardText: "🍬神奇糖果×5 · 🎟️500",
    lines: [
      "七彩的晶簇在微风中发出清越共鸣，光芒凝成一只宝石般的甲龟。",
      "传说中的太乐巴戈斯现身了——迎接最终的晶光试炼吧！"
    ],
    wild: { sp: "pk-1024", lv: 70 },
    reward: { items: { candy: 5 }, tokens: 500 }
  },
  {
    id: "p_s3", name: "梦特交换：深钵魔影", kind: "trade", anchor: "town:flower",
    ico: "🤝", badge: "🤝 交换·新叶喵", speaker: "深钵花艺师",
    goal: "用布拨/炭小侍/小锻匠交换梦特新叶喵",
    rewardText: "梦特新叶喵 Lv.30 · 🪙400",
    needSpecies: ["pk-921", "pk-935", "pk-957"],
    give: { sp: "pk-906", lv: 30, ability: "protean", abSlot: 2 },
    lines: [
      "我特别想和一只可爱的布拨、炭小侍或小锻匠搭档创作！",
      "愿意交换的话，这只拥有变幻自如特性的新叶喵就归你！"
    ],
    reward: { coins: 400 }
  },
  {
    id: "p_s4", name: "异界交换：超威苍穹", kind: "trade", anchor: "town:mine",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·超威狮鹫", speaker: "冰柜驯龙师",
    goal: "用凉脊龙/苍炎刃鬼/巨锻匠交换梦特超威狮鹫",
    rewardText: "梦特超威狮鹫 Lv.40 · 💊特性胶囊×1",
    needSpecies: ["pk-996", "pk-937", "pk-959"],
    give: { sp: "kz-2080", lv: 40, ability: "magic-guard", abSlot: 2 },
    lines: [
      "听说你在九个地区都闯出了名堂？",
      "用凉脊龙、苍炎刃鬼或巨锻匠，换这只魔法防守超威狮鹫吧！"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "p_s5", name: "玻瓶终极课题", kind: "showcase_region", anchor: "town:desert",
    needBadges: 2, minLv: 50, idRange: [906, 1025],
    ico: "🔬", badge: "🔬 终极课题", speaker: "玻瓶评审员",
    goal: "向玻瓶评审员展示 Lv.50 以上帕底亚宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙680",
    lines: [
      "联盟正在整理顶尖训练家的代表伙伴，想记录一只帕底亚主力或闪光宠。",
      "只需展示一下，绝不会收走你的伙伴！"
    ],
    reward: { coins: 680, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "p_s6", name: "帕底亚黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "黑曜终极逃犯",
    goal: "获得 4 枚帕底亚徽章后前往帕底亚黑市入口击败逃犯",
    rewardText: "🥊讲究头带×1 · 🟣精英球×3 · 🪙950",
    lines: [
      "别以为赢了几位干部就天下无敌了！",
      "我手里这三只暗影主力可不会轻易倒下！"
    ],
    trainer: { id: "story_p_s6", name: "黑曜终极逃犯", emoji: "🕶️", kind: "p_bounty" },
    reward: { coins: 950, balls: { 2: 3 }, held: { choice_band: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.paldea = {
  key: "paldea", name: "帕底亚", firstMain: "p_m1", spawnAnchor: "cabo_exit",
  finishToast: "🎊 九大地区主线全部完结！黑曜会溃散、裂隙彻底闭合 · ",
  main: STORY_MAIN_PALDEA, side: STORY_SIDE_PALDEA,
  trio: STORY_TRIO_PALDEA, trioSideId: "p_s1",
  trioLabel: "平息古简蜗、古剑豹、古鼎鹿与古玉鱼",
  trioDoneToast: "🎉 帕底亚四灾厄全部平息！获得 ", trioOnePrefix: "🏺 平息",
  rivalStarters: { grass: ["pk-909", "pk-911"], water: ["pk-906", "pk-908"], other: ["pk-912", "pk-914"] },
  townOffsets: {},
  extraAnchors: [
    { key: "shrine_grass", fx: 0.66, fy: 0.78, r: 34 },
    { key: "shrine_ice", fx: 0.22, fy: 0.64, r: 34 },
    { key: "shrine_ground", fx: 0.34, fy: 0.24, r: 34 },
    { key: "shrine_fire", fx: 0.78, fy: 0.34, r: 34 },
    { key: "area_zero_rim", fx: 0.50, fy: 0.66, r: 34 }
  ],
  teams: {
    p_rival1: { lvClamp: [-1, 28, 42], mons: [{ rivalStarter: 1 }, { sp: "pk-921", lvOff: -1 }] },
    p_grunt1: { lvClamp: [0, 34, 48], mons: [{ sp: "pk-959", lvOff: -1, shadow: 1, ability: "mold-breaker", abSlot: 0 }, { sp: "pk-937", shadow: 1, ability: "flash-fire", abSlot: 0 }] },
    p_exec1: { lvClamp: [0, 44, 58], mons: [{ sp: "pk-959", lvOff: -2, shadow: 1, ability: "mold-breaker", abSlot: 0 }, { sp: "pk-937", lvOff: -1, shadow: 1, ability: "flash-fire", abSlot: 0 }, { sp: "pk-979", shadow: 1, ability: "defiant", abSlot: 2 }] },
    p_exec2: { lvClamp: [0, 52, 68], mons: [{ sp: "pk-1000", lvOff: -2, shadow: 1, ability: "good-as-gold", abSlot: 0 }, { sp: "pk-983", lvOff: -1, shadow: 1, ability: "supreme-overlord", abSlot: 1 }, { sp: "pk-908", lvOff: -1, shadow: 1, ability: "protean", abSlot: 2 }, { sp: "pk-998", shadow: 1, ability: "thermal-exchange", abSlot: 0 }] },
    p_boss: { mons: [{ sp: "pk-937", lv: 60, shadow: 1, ability: "weak-armor", abSlot: 2 }, { sp: "pk-1000", lv: 62, shadow: 1, ability: "good-as-gold", abSlot: 0 }, { sp: "pk-983", lv: 64, shadow: 1, ability: "supreme-overlord", abSlot: 1 }, { sp: "pk-998", lv: 66, shadow: 1, ability: "thermal-exchange", abSlot: 0 }] },
    p_rival2: { mons: [{ rivalStarter: 2, lv: 66 }, { sp: "pk-979", lv: 62, ability: "defiant", abSlot: 2 }, { sp: "pk-983", lv: 64, ability: "supreme-overlord", abSlot: 1 }, { sp: "pk-998", lv: 66, ability: "thermal-exchange", abSlot: 0 }] },
    p_bounty: { lvClamp: [0, 56, 60], mons: [{ sp: "pk-959", lvOff: -2, shadow: 1, ability: "mold-breaker", abSlot: 0 }, { sp: "pk-937", lvOff: -1, shadow: 1, ability: "flash-fire", abSlot: 0 }, { sp: "pk-979", shadow: 1, ability: "defiant", abSlot: 2 }] }
  }
};
