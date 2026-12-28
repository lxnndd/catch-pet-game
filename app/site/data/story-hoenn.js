"use strict";
/* 丰缘篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_HOENN = [
  {
    id: "h_m1", name: "未白启程", anchor: "littleroot_exit",
    ico: "🧑‍🔬", badge: "❗ 小田卷博士", speaker: "小田卷博士",
    goal: "前往未白镇出口与小田卷博士会合",
    rewardText: "⚪标准球×3 · 🪙150",
    lines: [
      "丰缘的海洋与火山之间突然出现异常气象，黑曜会正打着海陆之神的主意。",
      "陆羽已经先一步前往橙华方向热身了，他说绝对不会把冠军让给你。",
      "带上这组标准球和旅费，向 8 座丰缘道馆出发吧！"
    ],
    action: "complete",
    reward: { coins: 150, balls: { 0: 3 } }
  },
  {
    id: "h_m2", name: "橙华热身", anchor: "town:forest",
    needMain: "h_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚丰缘徽章后前往橙华市外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙320",
    lines: [
      "追到丰缘了吗？我也刚把这里的新伙伴调教完毕！",
      "不管是森林还是大海，我都打算先你一步拿下徽章。",
      "接招吧，让我看看你现在的实力！"
    ],
    action: "battle",
    trainer: { id: "story_h_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "h_rival1" },
    reward: { coins: 320, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "h_m3", name: "熔岩暗影", anchor: "town:volcano",
    needMain: "h_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜丰缘干事", speaker: "黑曜丰缘干事",
    goal: "获得 2 枚丰缘徽章后前往釜炎镇外解救异界水系伙伴",
    rewardText: "梦特海豚族长 Lv.24 · 🔵加强球×3 · 🪙480",
    lines: [
      "这只从裂隙里掉出来的海豚族长，竟然能直接唤起暴雨，太适合改造成暗影宠了！",
      "别想插手黑曜会丰缘分部的熔岩采集计划！",
      "想救它？先过我这两只暗影伙伴这一关！"
    ],
    action: "battle",
    trainer: { id: "story_h_m3", name: "黑曜丰缘干事", emoji: "🕶️", kind: "h_grunt1" },
    reward: { coins: 480, balls: { 1: 3 }, giftPet: { sp: "kz-146", lv: 24, ability: "drizzle", abSlot: 2 } }
  },
  {
    id: "h_m4", name: "紫堇风暴", anchor: "town:plain",
    needMain: "h_m3", needBadges: 4,
    ico: "🔥", badge: "❗ 干部·焰曜", speaker: "黑曜干部·焰曜",
    goal: "获得 4 枚丰缘徽章后前往紫堇市外阻止焰曜夺取遗迹钥匙",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙700 · 三神柱线索",
    lines: [
      "紫堇地下的高频能量已经连通了丰缘三大古代石室！",
      "陆羽刚被我的波士可多拉挡在门外，下一个轮到你！",
      "只要唤醒三神柱，海陆双神的封印也会跟着松动！"
    ],
    action: "battle",
    trainer: { id: "story_h_m4", name: "黑曜干部·焰曜", emoji: "🔥", kind: "h_exec1" },
    reward: { coins: 700, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "h_m5", name: "绿岭异象", anchor: "town:desert",
    needMain: "h_m4", needBadges: 6,
    ico: "🌊", badge: "❗ 干部·澜曜", speaker: "黑曜干部·澜曜",
    goal: "获得 6 枚丰缘徽章后前往绿岭市外拦截澜曜",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1000",
    lines: [
      "海平面在暴涨，火山灰也在飘落，丰缘马上就要重演远古灾变！",
      "我的暴飞龙和巨金怪早已完成暗影强化。",
      "想破坏发射台？那就先赢下这一战！"
    ],
    action: "battle",
    trainer: { id: "story_h_m5", name: "黑曜干部·澜曜", emoji: "🌊", kind: "h_exec2" },
    reward: { coins: 1000, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "h_m6", name: "彩幽前夜", anchor: "league_front",
    needMain: "h_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜丰缘总管·赤澜",
    goal: "集齐 8 枚丰缘徽章后前往彩幽联盟前迎战赤澜与陆羽",
    rewardText: "🔮生命宝珠 · ⚡先制之爪 · 🎂大经验糖×3 · 🪙1900",
    lines: [
      "你居然一路打到彩幽联盟门口？可惜，丰缘总部的海陆共振已经启动了！",
      "在双神苏醒之前，就由我亲手终结你的挑战！",
      "接招吧，黑曜丰缘总管的全力！"
    ],
    linesStep2: [
      "赤澜败退了，但海陆的暴走已经波及到琉璃市外……",
      "去平息它们之前，再陪我用全力打一局吧！",
      "赢下我，然后把丰缘冠军拿下来！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "h_m6_step1",
    trainer: { id: "story_h_m6a", name: "黑曜丰缘总管·赤澜", emoji: "🕶️", kind: "h_boss" },
    trainer2: { id: "story_h_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "h_rival2" },
    reward: { coins: 1900, held: { life_orb: 1, quick_claw: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "h_m7", name: "海陆觉醒", anchor: "town:snow",
    needMain: "h_m6", needChamp: "hoenn",
    ico: "🌋", badge: "❗ 海陆双神", speaker: "小田卷博士",
    goal: "成为丰缘冠军后前往琉璃市外平息固拉多与盖欧卡",
    rewardText: "🎯大师球×1 · 🪙3600 · 开启神奥线索",
    lines: [
      "大危机！固拉多与盖欧卡正在丰缘东海爆发史无前例的冲突！",
      "裂缝的波动已经向北方神奥蔓延开来！",
      "带上这 6 颗暗黑球——先去压制固拉多的灼热吧！"
    ],
    linesStep2: [
      "固拉多的熔岩平息了，但暴雨还在疯狂倾泻！",
      "盖欧卡正在浪涛中心盯着你——平息它，守护丰缘的晴空！"
    ],
    speaker2: "小田卷博士",
    preGiftFlag: "h_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "h_m7_step1",
    wild: { sp: "pk-383", lv: 70 },
    wild2: { sp: "pk-382", lv: 70 },
    reward: { coins: 3600, balls: { 4: 1 } }
  }
];

var STORY_TRIO_HOENN = [
  { id: "h_s1_regirock",  name: "雷吉洛克",   sp: "pk-377", lv: 55, anchor: "desert_ruins", ico: "🪨", badge: "🪨 雷吉洛克",
    lines: ["砂岩拼合出沉重的身影，雷吉洛克封锁了遗迹入口！", "击败或收服它，解开古代石室的共鸣。"] },
  { id: "h_s1_regice",    name: "雷吉艾斯",   sp: "pk-378", lv: 55, anchor: "island_cave",  ico: "❄️", badge: "❄️ 雷吉艾斯",
    lines: ["极寒之气从海蚀岩洞涌出，雷吉艾斯展开了晶莹的身躯！", "击败或收服它，安抚古代冰柱之力。"] },
  { id: "h_s1_registeel", name: "雷吉斯奇鲁", sp: "pk-379", lv: 55, anchor: "ancient_tomb", ico: "⚙️", badge: "⚙️ 雷吉斯奇鲁",
    lines: ["古老金属在阳光下泛着冷冽光泽，雷吉斯奇鲁缓缓苏醒！", "击败或收服它，完成三神柱遗迹调查。"] }
];

var STORY_SIDE_HOENN = [
  {
    id: "h_s1", name: "三神柱遗迹", kind: "birds",
    needOr: { mainDone: "h_m4", fogPct: 30 },
    goal: "平息雷吉洛克、雷吉艾斯与雷吉斯奇鲁（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙480；全清 🧪特性膏药×1·🎟️380",
    perBirdReward: { coins: 480, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 380 }
  },
  {
    id: "h_s2", name: "天空之柱：烈空坐", kind: "wild", anchor: "sky_pillar",
    needOr: { dex: 180, badges: 6 },
    ico: "🐉", badge: "❗ 烈空坐", speaker: "天空之柱",
    goal: "图鉴发现 180 只或丰缘 6 徽章后前往天空之柱迎战烈空坐",
    rewardText: "🍬神奇糖果×3 · 🎟️350",
    lines: [
      "翠绿的龙影冲破云层，气闸让周遭的狂风骤然静止。",
      "天空的守护者烈空坐降临了——接受这场云端试炼吧！"
    ],
    wild: { sp: "pk-384", lv: 70 },
    reward: { items: { candy: 3 }, tokens: 350 }
  },
  {
    id: "h_s3", name: "特性交换：卡那兹双雄", kind: "trade", anchor: "town:mine",
    ico: "🤝", badge: "🤝 交换·拉鲁拉丝", speaker: "卡那兹研究员",
    goal: "用蛇纹熊/莲叶童子/傲骨燕交换同步拉鲁拉丝",
    rewardText: "同步拉鲁拉丝 Lv.20 · 🪙260",
    needSpecies: ["pk-263", "pk-270", "pk-276"],
    give: { sp: "pk-280", lv: 20, ability: "synchronize", abSlot: 0 },
    lines: [
      "我正在收集丰缘早期路上常见的小家伙做生态记录。",
      "如果你愿意交换，这只自带同步特性的拉鲁拉丝就托付给你！"
    ],
    reward: { coins: 260 }
  },
  {
    id: "h_s4", name: "异界交换：古岩战神", kind: "trade", anchor: "town:ocean",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·罗隐", speaker: "武斗格斗家",
    goal: "用可可多拉/大颚蚁/蘑蘑菇交换梦特罗隐",
    rewardText: "梦特罗隐 Lv.30 · 💊特性胶囊×1",
    needSpecies: ["pk-304", "pk-328", "pk-285"],
    give: { sp: "kz-101", lv: 30, ability: "adaptability", abSlot: 2 },
    lines: [
      "我欣赏那种硬桥硬马的岩石系和地面系训练家！",
      "用可可多拉、大颚蚁或蘑蘑菇换我这只梦特罗隐，绝对划算！"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "h_s5", name: "茵郁天空课题", kind: "showcase_region", anchor: "town:flower",
    needBadges: 2, minLv: 38, idRange: [252, 386],
    ico: "🔬", badge: "🔬 天空课题", speaker: "茵郁观测员",
    goal: "向茵郁观测员展示 Lv.38 以上丰缘宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙520",
    lines: [
      "高空观测站正在登记培育成熟的丰缘伙伴或闪光异色样本。",
      "只需展示给我记录一下，绝不会收走你的伙伴！"
    ],
    reward: { coins: 520, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "h_s6", name: "丰缘黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "丰缘暗影走私头目",
    goal: "获得 4 枚丰缘徽章后前往丰缘黑市入口击败走私头目",
    rewardText: "🍎剩饭×1 · 🟣精英球×3 · 🪙750",
    lines: [
      "黑曜会撤走前留下的暗影货，现在全归我管了！",
      "想要悬赏金？先打赢我的三只暗影主力！"
    ],
    trainer: { id: "story_h_s6", name: "丰缘暗影走私头目", emoji: "🕶️", kind: "h_bounty" },
    reward: { coins: 750, balls: { 2: 3 }, held: { leftovers: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.hoenn = {
  key: "hoenn", name: "丰缘", firstMain: "h_m1", spawnAnchor: "littleroot_exit",
  finishToast: "🎉 丰缘篇完结！海陆重归平静，裂隙指向神奥 · ",
  main: STORY_MAIN_HOENN, side: STORY_SIDE_HOENN,
  trio: STORY_TRIO_HOENN, trioSideId: "h_s1",
  trioLabel: "平息雷吉洛克、雷吉艾斯与雷吉斯奇鲁",
  trioDoneToast: "🎉 三神柱全部平息！获得 ", trioOnePrefix: "🗿 平息",
  rivalStarters: { grass: ["pk-255", "pk-257"], water: ["pk-252", "pk-254"], other: ["pk-258", "pk-260"] },
  townOffsets: {},
  extraAnchors: [
    { key: "sky_pillar", fx: 0.73, fy: 0.56, r: 34 },
    { key: "desert_ruins", fx: 0.42, fy: 0.36, r: 34 },
    { key: "island_cave", fx: 0.16, fy: 0.56, r: 34 },
    { key: "ancient_tomb", fx: 0.53, fy: 0.28, r: 34 }
  ],
  teams: {
    h_rival1: { lvClamp: [-1, 16, 30], mons: [{ rivalStarter: 1 }, { sp: "pk-280", lvOff: -1 }] },
    h_grunt1: { lvClamp: [0, 22, 36], mons: [{ sp: "pk-323", lvOff: -1, shadow: 1, ability: "solid-rock", abSlot: 1 }, { sp: "pk-319", shadow: 1, ability: "speed-boost", abSlot: 2 }] },
    h_exec1: { lvClamp: [0, 32, 46], mons: [{ sp: "pk-310", lvOff: -2 }, { sp: "pk-306", lvOff: -1, shadow: 1, ability: "sturdy", abSlot: 0 }, { sp: "pk-330", shadow: 1, ability: "levitate", abSlot: 0 }] },
    h_exec2: { lvClamp: [0, 40, 56], mons: [{ sp: "pk-350", lvOff: -2, shadow: 1, ability: "competitive", abSlot: 1 }, { sp: "pk-359", lvOff: -1, shadow: 1, ability: "super-luck", abSlot: 1 }, { sp: "pk-373", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 2 }, { sp: "pk-376", shadow: 1, ability: "clear-body", abSlot: 0 }] },
    h_boss: { mons: [{ sp: "pk-323", lv: 54, shadow: 1, ability: "solid-rock", abSlot: 1 }, { sp: "pk-319", lv: 56, shadow: 1, ability: "speed-boost", abSlot: 2 }, { sp: "pk-373", lv: 58, shadow: 1, ability: "moxie", abSlot: 2 }, { sp: "pk-376", lv: 60, shadow: 1, ability: "clear-body", abSlot: 0 }] },
    h_rival2: { mons: [{ rivalStarter: 2, lv: 60 }, { sp: "pk-282", lv: 56, ability: "synchronize", abSlot: 0 }, { sp: "pk-350", lv: 57, ability: "competitive", abSlot: 1 }, { sp: "pk-373", lv: 60, ability: "intimidate", abSlot: 0 }] },
    h_bounty: { lvClamp: [0, 44, 48], mons: [{ sp: "pk-323", lvOff: -2, shadow: 1, ability: "solid-rock", abSlot: 1 }, { sp: "pk-319", lvOff: -1, shadow: 1, ability: "speed-boost", abSlot: 2 }, { sp: "pk-306", shadow: 1, ability: "sturdy", abSlot: 0 }] }
  }
};
