"use strict";
/* 城都篇主线（7幕）与支线（6条）剧本配置（v1.7.2） */
var STORY_MAIN_JOHTO = [
  {
    id: "j_m1", name: "若叶新篇", anchor: "newbark_exit",
    ico: "🧑‍🔬", badge: "❗ 空木博士", speaker: "空木博士",
    goal: "前往若叶镇出口与空木博士和陆羽会合",
    rewardText: "⚪标准球×3 · 🪙120",
    lines: [
      "关都的时空裂隙波动已经传到城都了，黑曜会的分部也在暗中活动。",
      "陆羽刚刚从这里出发，他打算用城都的新伙伴再跟你一决高下！",
      "收好这组标准球和旅费，向 8 座城都道馆进发吧！"
    ],
    action: "complete",
    reward: { coins: 120, balls: { 0: 3 } }
  },
  {
    id: "j_m2", name: "桔梗对决", anchor: "town:plain",
    needMain: "j_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚城都徽章后前往桔梗市外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙300",
    lines: [
      "我就知道你会一路追到城都来，飞翼徽章拿到手了吗？",
      "我在城都重新组建了新搭档，可不会输给你！",
      "来吧，用全力痛痛快快打一场！"
    ],
    action: "battle",
    trainer: { id: "story_j_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "j_rival1" },
    reward: { coins: 300, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "j_m3", name: "古井暗影", anchor: "town:forest",
    needMain: "j_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜城都干事", speaker: "黑曜城都干事",
    goal: "获得 2 枚城都徽章后前往桧皮镇外解救异界洛克宠",
    rewardText: "梦特酷拉 Lv.22 · 🔵加强球×3 · 🪙450",
    lines: [
      "呵，又来一个碍事的家伙！这只从裂隙掉出来的电系小家伙归我们了！",
      "城都古井下面的暗影样本，马上就能送回总部去。",
      "想救它？先过我这两只暗影伙伴这一关！"
    ],
    action: "battle",
    trainer: { id: "story_j_m3", name: "黑曜城都干事", emoji: "🕶️", kind: "j_grunt1" },
    reward: { coins: 450, balls: { 1: 3 }, giftPet: { sp: "kz-153", lv: 22, ability: "transistor", abSlot: 2 } }
  },
  {
    id: "j_m4", name: "圆朱焦塔危机", anchor: "town:mine",
    needMain: "j_m3", needBadges: 4,
    ico: "🔥", badge: "❗ 焦塔危机", speaker: "黑曜干部·灰曜",
    goal: "获得 4 枚城都徽章后前往圆朱市外阻止灰曜惊动三圣兽",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙650 · 三圣兽线索",
    lines: [
      "烧焦塔地下的古老波长已经苏醒，雷公、炎帝、水君就快冲出来了！",
      "陆羽那小子想拦住我？呵呵，他已经先败下阵去了。",
      "只要拿下你，城都的传说之力就属于黑曜会！"
    ],
    action: "battle",
    trainer: { id: "story_j_m4", name: "黑曜干部·灰曜", emoji: "🕶️", kind: "j_exec1" },
    reward: { coins: 650, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "j_m5", name: "愤怒之湖异变", anchor: "town:snow",
    needMain: "j_m4", needBadges: 6,
    ico: "🌊", badge: "❗ 湖畔异变", speaker: "黑曜干部·紫曜",
    goal: "获得 6 枚城都徽章后前往卡吉镇湖畔摧毁声波装置",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙950",
    lines: [
      "听见湖面上的高频电波了吗？它能让整座愤怒之湖的精灵暴走！",
      "暗影暴鲤龙只是开胃菜，后面还有更棘手的硬骨头呢。",
      "想关掉发射器？就凭你的队伍，试试看吧！"
    ],
    action: "battle",
    trainer: { id: "story_j_m5", name: "黑曜干部·紫曜", emoji: "🌊", kind: "j_exec2" },
    reward: { coins: 950, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "j_m6", name: "城都联盟前夜", anchor: "league_front",
    needMain: "j_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜总管·苍曜",
    goal: "集齐 8 枚城都徽章后前往城都石英联盟前迎战苍曜与陆羽",
    rewardText: "🥊讲究头带 · 👓讲究眼镜 · 🎂大经验糖×3 · 🪙1800",
    lines: [
      "竟敢一路打穿我们城都分部？你的徽章之旅到这里就该画上句号了！",
      "班基拉斯的沙暴配合暗影改造，会把整片联盟大门吞没！",
      "接招吧，这是黑曜会城都总管的全力！"
    ],
    linesStep2: [
      "苍曜虽然撤退了，但烟墨龙穴传来了前所未有的双神共鸣……",
      "在站上城都冠军宝座前，让我用这支全新的城都王牌队伍挑战你！",
      "别保留实力——赢下我，然后去夺冠吧！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "j_m6_step1",
    trainer: { id: "story_j_m6a", name: "黑曜总管·苍曜", emoji: "🕶️", kind: "j_boss" },
    trainer2: { id: "story_j_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "j_rival2" },
    reward: { coins: 1800, held: { choice_band: 1, choice_specs: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "j_m7", name: "银翼与虹光", anchor: "town:volcano",
    needMain: "j_m6", needChamp: "johto",
    ico: "🌈", badge: "❗ 双神共鸣", speaker: "空木博士",
    goal: "成为城都冠军后前往烟墨市龙穴外平息洛奇亚与凤王",
    rewardText: "🎯大师球×1 · 🪙3500 · 开启丰缘线索",
    lines: [
      "急报！黑曜残党引动的裂隙惊醒了海之神洛奇亚与虹之神凤王！",
      "两股传说之力一旦相撞，城都和更南边的丰缘都会被卷进风暴！",
      "先收好这 6 颗暗黑球——第一步，先去平息洛奇亚的怒潮！"
    ],
    linesStep2: [
      "干得好！银翼的风暴已经平息，天空正在被七彩光辉点燃！",
      "凤王从虹光中俯冲下来了——平息它，守护城都的晴空吧！"
    ],
    speaker2: "空木博士",
    preGiftFlag: "j_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "j_m7_step1",
    wild: { sp: "pk-249", lv: 70 },
    wild2: { sp: "pk-250", lv: 70 },
    reward: { coins: 3500, balls: { 4: 1 } }
  }
];

var STORY_BEASTS_JOHTO = [
  { id: "j_s1_raikou",  name: "雷公", sp: "pk-243", lv: 55, anchor: "town:desert",  ico: "⚡", badge: "⚡ 雷公",
    lines: ["乌云在浅葱郊外骤然凝聚，雷公伴随着轰鸣落在了你面前！", "击败或收服它，平息雷霆之怒。"] },
  { id: "j_s1_entei",   name: "炎帝", sp: "pk-244", lv: 55, anchor: "volcano_west", ico: "🔥", badge: "🔥 炎帝",
    lines: ["热浪沿着烟墨西山翻涌，炎帝发出震耳欲聋的咆哮！", "击败或收服它，安抚炽焰之魂。"] },
  { id: "j_s1_suicune", name: "水君", sp: "pk-245", lv: 55, anchor: "lake_north",   ico: "💧", badge: "💧 水君",
    lines: ["清冽的北风掠过卡吉湖畔，水君轻盈地立在水岸边凝视着你！", "击败或收服它，完成三圣兽巡游。"] }
];

var STORY_SIDE_JOHTO = [
  {
    id: "j_s1", name: "三圣兽巡游", kind: "birds",
    needOr: { mainDone: "j_m4", fogPct: 30 },
    goal: "平息雷公、炎帝与水君（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙450；全清 🧪特性膏药×1·🎟️350",
    perBirdReward: { coins: 450, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 350 }
  },
  {
    id: "j_s2", name: "桐树林的时之使者", kind: "wild", anchor: "forest_shrine",
    needOr: { dex: 120, badges: 5 },
    ico: "🍃", badge: "❗ 时之使者", speaker: "林间祠堂",
    goal: "图鉴发现 120 只或城都 5 徽章后前往桧皮林间祠堂寻访时拉比",
    rewardText: "🍬神奇糖果×3 · 🎟️300",
    lines: [
      "古老的木质祠堂轻轻震颤，时光涟漪在枝叶间荡漾开来。",
      "翠绿的身影穿梭时空降临——传说中的时拉比出现在你眼前！"
    ],
    wild: { sp: "pk-251", lv: 55 },
    reward: { items: { candy: 3 }, tokens: 300 }
  },
  {
    id: "j_s3", name: "大力士交换：满金牧场", kind: "trade", anchor: "town:flower",
    ico: "🤝", badge: "🤝 交换·玛力露", speaker: "满金牧场主",
    goal: "用咩利羊/乌波/波波交换大力士玛力露",
    rewardText: "大力士玛力露 Lv.20 · 🪙250",
    needSpecies: ["pk-179", "pk-194", "pk-016"],
    give: { sp: "pk-183", lv: 20, ability: "huge-power", abSlot: 1 },
    lines: [
      "牧场正缺一只温顺的咩利羊、乌波或波波帮忙照看草地呢。",
      "如果你愿意交换，这只自带大力士特性的玛力露就跟你走啦！"
    ],
    reward: { coins: 250 }
  },
  {
    id: "j_s4", name: "异界交换：上古龙裔", kind: "trade", anchor: "town:ocean",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·战龙", speaker: "港边古学者",
    goal: "用幼基拉斯/赫拉克罗斯/盔甲鸟/大钢蛇交换梦特上古战龙",
    rewardText: "梦特上古战龙 Lv.28 · 💊特性胶囊×1",
    needSpecies: ["pk-246", "pk-214", "pk-227", "pk-208"],
    give: { sp: "kz-269", lv: 28, ability: "moxie", abSlot: 2 },
    lines: [
      "我正在比对城都的坚韧物种与异界古龙的骨骼结构。",
      "愿意用幼基拉斯、赫拉克罗斯、盔甲鸟或大钢蛇换这只梦特上古战龙吗？"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "j_s5", name: "浅葱灯塔：城都精锐课题", kind: "showcase_region", anchor: "town:desert",
    needBadges: 2, minLv: 35, idRange: [152, 251],
    ico: "🗼", badge: "🗼 精锐课题", speaker: "灯塔研究员",
    goal: "向浅葱灯塔研究员展示 Lv.35 以上城都宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙500",
    lines: [
      "我想记录一只培育出色的城都地区伙伴，或者闪光异色伙伴的数据。",
      "只需要给我看一眼就行，绝不会收走你的伙伴！"
    ],
    reward: { coins: 500, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "j_s6", name: "黑市暗影悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "失控暗影通缉犯",
    goal: "获得 4 枚城都徽章后前往城都黑市入口击败暗影通缉犯",
    rewardText: "🐚贝壳之铃×1 · 🟣精英球×3 · 🪙700",
    lines: [
      "赏金猎人？别笑死人了，我手里可都是强化过的暗影精锐！",
      "有本事就赢下这一局，看看悬赏令到底归谁！"
    ],
    trainer: { id: "story_j_s6", name: "失控暗影通缉犯", emoji: "🕶️", kind: "j_bounty" },
    reward: { coins: 700, balls: { 2: 3 }, held: { shell_bell: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.johto = {
  key: "johto", name: "城都", firstMain: "j_m1", spawnAnchor: "newbark_exit",
  finishToast: "🎉 城都篇完结！银翼与虹光平息，裂隙指向丰缘 · ",
  main: STORY_MAIN_JOHTO, side: STORY_SIDE_JOHTO,
  trio: STORY_BEASTS_JOHTO, trioSideId: "j_s1",
  trioLabel: "平息雷公、炎帝与水君",
  trioDoneToast: "🎉 三圣兽全部平息！获得 ", trioOnePrefix: "🐾 平息",
  rivalStarters: { grass: ["pk-155", "pk-157"], water: ["pk-152", "pk-154"], other: ["pk-158", "pk-160"] },
  townOffsets: {},
  extraAnchors: [
    { key: "lake_north", fx: 0.69, fy: 0.18, r: 28 },
    { key: "volcano_west", fx: 0.79, fy: 0.34, r: 28 },
    { key: "forest_shrine", fx: 0.45, fy: 0.80, r: 28 }
  ],
  teams: {
    j_rival1: { lvClamp: [-1, 14, 28], mons: [{ rivalStarter: 1 }, { sp: "pk-179", lvOff: -1 }] },
    j_grunt1: { lvClamp: [0, 20, 34], mons: [{ sp: "pk-229", lvOff: -1, shadow: 1, ability: "flash-fire", abSlot: 1 }, { sp: "pk-215", shadow: 1 }] },
    j_exec1: { lvClamp: [0, 30, 44], mons: [{ sp: "pk-198", lvOff: -2 }, { sp: "pk-208", lvOff: -1, shadow: 1, ability: "sturdy", abSlot: 1 }, { sp: "pk-212", shadow: 1, ability: "technician", abSlot: 1 }] },
    j_exec2: { lvClamp: [0, 38, 54], mons: [{ sp: "pk-130", lvOff: -2, shadow: 1, ability: "intimidate" }, { sp: "pk-214", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 2 }, { sp: "pk-230", lvOff: -1, shadow: 1, ability: "swift-swim" }, { sp: "pk-227", shadow: 1, ability: "sturdy", abSlot: 1 }] },
    j_boss: { mons: [{ sp: "pk-229", lv: 52, shadow: 1, ability: "flash-fire", abSlot: 1 }, { sp: "pk-230", lv: 54, shadow: 1, ability: "sniper", abSlot: 1 }, { sp: "pk-212", lv: 55, shadow: 1, ability: "technician", abSlot: 1 }, { sp: "pk-248", lv: 58, shadow: 1, ability: "sand-stream" }] },
    j_rival2: { mons: [{ rivalStarter: 2, lv: 58 }, { sp: "pk-196", lv: 54, ability: "magic-bounce", abSlot: 2 }, { sp: "pk-197", lv: 55, ability: "inner-focus", abSlot: 2 }, { sp: "pk-212", lv: 58, ability: "technician", abSlot: 1 }] },
    j_bounty: { lvClamp: [0, 42, 46], mons: [{ sp: "pk-229", lvOff: -2, shadow: 1, ability: "flash-fire", abSlot: 1 }, { sp: "pk-214", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 2 }, { sp: "pk-208", shadow: 1, ability: "sturdy", abSlot: 1 }] }
  }
};
