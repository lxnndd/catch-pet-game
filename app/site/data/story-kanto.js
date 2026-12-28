"use strict";
/* 关都篇主线（7幕）与支线（6条）剧本配置（v1.7.1） */
var STORY_MAIN_KANTO = [
  {
    id: "k_m1", name: "启程之日", anchor: "pallet_exit",
    ico: "🧑‍🔬", badge: "❗ 大木博士", speaker: "大木博士",
    goal: "前往真新镇出口与大木博士会合",
    rewardText: "⚪标准球×3 · 🪙80",
    lines: [
      "关都共有 8 座道馆。集齐全部徽章，就能站上石英高原联盟的舞台。",
      "陆羽那小子带着克制你的伙伴先一步跑掉了——他可不会等任何人。",
      "收好这组标准球和旅费，带着你的伙伴出发吧！"
    ],
    action: "complete",
    reward: { coins: 80, balls: { 0: 3 } }
  },
  {
    id: "k_m2", name: "镇口约战", anchor: "town:desert",
    needMain: "k_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚关都徽章后前往常磐市东口迎战陆羽",
    rewardText: "⚪标准球×5 · 🍡小经验糖×3 · 🪙200",
    lines: [
      "听说你拿到第一枚徽章了？动作还挺快嘛。",
      "正好，我也顺路热热身，看看你配不配当我的对手！",
      "上吧，全力一战！"
    ],
    action: "battle",
    trainer: { id: "story_k_m2", name: "劲敌·陆羽", emoji: "⚔️", lvFn: "rival1", kind: "rival1" },
    reward: { coins: 200, balls: { 0: 5 }, items: { exp_s: 3 } }
  },
  {
    id: "k_m3", name: "暗影与异界来客", anchor: "blackmarket",
    needMain: "k_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜干事", speaker: "黑曜干事",
    goal: "获得 2 枚徽章后前往地下黑市入口解救异界伙伴",
    rewardText: "梦特洛克御三家 · 🔵加强球×3 · 🪙350",
    lines: [
      "别多管闲事！这只从时空裂隙掉出来的家伙，正好拿来做暗影改造！",
      "地下黑市那些加了暗影能量的精灵？呵，都是我们黑曜会的杰作。",
      "既然撞见了，就把你连同这只小家伙一起收拾掉！"
    ],
    action: "battle",
    trainer: { id: "story_k_m3", name: "黑曜干事", emoji: "🕶️", kind: "grunt1" },
    reward: { coins: 350, balls: { 1: 3 }, giftKzStarterHa: true }
  },
  {
    id: "k_m4", name: "并肩破局", anchor: "town:forest",
    needMain: "k_m3", needBadges: 4,
    ico: "⚔️", badge: "❗ 陆羽遇袭", speaker: "劲敌·陆羽",
    goal: "获得 4 枚徽章后前往彩虹市东口支援陆羽",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙500",
    lines: [
      "来得正好！我顺着黑市货源追到这里，被黑曜干部墨影伏击了。",
      "他的暗影暴鲤龙棘手得很，我的伙伴刚刚撑不住。",
      "这里交给你了——别输给这帮家伙！"
    ],
    action: "battle",
    trainer: { id: "story_k_m4", name: "黑曜干部·墨影", emoji: "🕶️", kind: "exec1" },
    reward: { coins: 500, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "k_m5", name: "发电厂危机", anchor: "rock_tunnel",
    needMain: "k_m4", needBadges: 5,
    ico: "⚡", badge: "❗ 黑曜干扰器", speaker: "黑曜干部·赤曜",
    goal: "获得 5 枚徽章后前往岩山隧道·发电厂摧毁干扰器",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙800 · 三圣鸟线索",
    lines: [
      "机器马上就能锁住闪电鸟的波长……嗯？又是你这个绊脚石！",
      "只要集齐三圣鸟的能量，裂隙就能彻底为我们敞开。",
      "想关掉干扰器？先跨过我的暗影主力再说！"
    ],
    action: "battle",
    trainer: { id: "story_k_m5", name: "黑曜干部·赤曜", emoji: "⚡", kind: "exec2" },
    reward: { coins: 800, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "k_m6", name: "联盟前夜", anchor: "league_front",
    needMain: "k_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜首领·玄夜",
    goal: "集齐 8 枚关都徽章后前往石英高原联盟前拦截玄夜",
    rewardText: "🎗️气势披带 · 🍎剩饭 · 🎂大经验糖×3 · 🪙1500",
    lines: [
      "想参加联盟大赛？先把你身上的 8 枚徽章和冠军之路让出来！",
      "暗影能量已经彻底稳定，这四只伙伴就是最好的证明。",
      "接招吧，我要在联盟门口亲手终结你的旅程！"
    ],
    linesStep2: [
      "玄夜逃往华蓝海角北岸了……等打完联盟再去清算他！",
      "在那之前，让我用全力陪你过最后一招。",
      "赢下我，然后去把关都冠军拿下来！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "k_m6_step1",
    trainer: { id: "story_k_m6a", name: "黑曜首领·玄夜", emoji: "🕶️", kind: "boss" },
    trainer2: { id: "story_k_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "rival2" },
    reward: { coins: 1500, held: { focus_sash: 1, leftovers: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "k_m7", name: "华蓝终章：暴走超梦", anchor: "cerulean_cape",
    needMain: "k_m6", needChamp: "kanto",
    ico: "🌟", badge: "❗ 暴走超梦", speaker: "大木博士",
    goal: "成为关都冠军后前往华蓝海角北岸平息暴走超梦",
    rewardText: "🎯大师球×1 · 🪙3000 · 开启裂隙线索",
    lines: [
      "急电！黑曜残党逃到华蓝海角，强行唤醒了暴走的超梦！",
      "它的精神波动撕开了通往城都等 8 大地区的时空裂隙！",
      "带上这 5 颗暗黑球——去平息它，守护关都！"
    ],
    preGiftFlag: "k_m7_balls",
    preGift: { balls: { 3: 5 } },
    action: "wild",
    wild: { sp: "pk-150", lv: 70 },
    reward: { coins: 3000, balls: { 4: 1 } }
  }
];

var STORY_BIRDS_KANTO = [
  { id: "k_s1_zapdos",   name: "闪电鸟", sp: "pk-145", lv: 55, anchor: "rock_tunnel_e", ico: "⚡", badge: "⚡ 闪电鸟",
    lines: ["残留的电流在空气中炸响，闪电鸟正警惕地俯视着你！", "击败或收服它，让天空重归平静。"] },
  { id: "k_s1_articuno", name: "急冻鸟", sp: "pk-144", lv: 55, anchor: "town:snow",     ico: "❄️", badge: "❄️ 急冻鸟",
    lines: ["一阵刺骨寒风卷过雪地，急冻鸟展开了晶莹的双翼！", "击败或收服它，完成三圣鸟寻踪。"] },
  { id: "k_s1_moltres",  name: "火焰鸟", sp: "pk-146", lv: 55, anchor: "victory_west",  ico: "🔥", badge: "🔥 火焰鸟",
    lines: ["炽热的羽翼点燃了山脊，火焰鸟发出震彻高原的长鸣！", "击败或收服它，平息它的怒火。"] }
];

var STORY_SIDE_KANTO = [
  {
    id: "k_s1", name: "三圣鸟寻踪", kind: "birds",
    needOr: { mainDone: "k_m5", fogPct: 30 },
    goal: "平息闪电鸟、急冻鸟与火焰鸟（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙400；全清 🧪特性膏药×1·🎟️300",
    perBirdReward: { coins: 400, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 300 }
  },
  {
    id: "k_s2", name: "浅红粉色幻影", kind: "wild", anchor: "safari_fuchsia",
    needDex: 60,
    ico: "🌸", badge: "❗ 粉色幻影", speaker: "神秘身影",
    goal: "图鉴发现 60 只后前往浅红狩猎地带北郊寻访幻影",
    rewardText: "🍬神奇糖果×3 · 🎟️250",
    lines: [
      "草丛深处闪过一道轻灵的粉色身影，它好奇地歪头看着你的图鉴。",
      "那是传说中的梦幻——准备好迎接这场奇遇了吗？"
    ],
    wild: { sp: "pk-151", lv: 50 },
    reward: { items: { candy: 3 }, tokens: 250 }
  },
  {
    id: "k_s3", name: "梦特交换：伊布的知音", kind: "trade", anchor: "town:flower",
    ico: "🤝", badge: "🤝 交换·伊布", speaker: "金黄饲育家",
    goal: "用波波/小拉达/绿毛虫交换梦特伊布",
    rewardText: "梦特伊布 Lv.18 · 🪙200",
    needSpecies: ["pk-016", "pk-019", "pk-010"],
    give: { sp: "pk-133", lv: 18, ability: "anticipation", abSlot: 2 },
    lines: [
      "我特别想收养一只波波、小拉达或绿毛虫作伴。",
      "愿意和我交换的话，这只自带隐藏特性的伊布就托付给你啦！"
    ],
    reward: { coins: 200 }
  },
  {
    id: "k_s4", name: "异界交换：洛克小专家", kind: "trade", anchor: "town:plain",
    needBadges: 2,
    ico: "🤝", badge: "🤝 交换·迪莫", speaker: "异界研究员",
    goal: "用皮卡丘/小磁怪/雷电球交换梦特迪莫",
    rewardText: "梦特迪莫 Lv.22 · 💊特性胶囊×1",
    needSpecies: ["pk-025", "pk-081", "pk-100"],
    give: { sp: "kz-137", lv: 22, ability: "misty-surge", abSlot: 2 },
    lines: [
      "我正在研究关都电系精灵和时空裂隙的共鸣频率。",
      "帮我换一只皮卡丘、小磁怪或雷电球，这只梦特迪莫就送给你！"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "k_s5", name: "博士的特性课题", kind: "showcase", anchor: "town:mine",
    needBadges: 1,
    ico: "🔬", badge: "🔬 特性课题", speaker: "助理研究员",
    goal: "向深灰市研究员展示带梦特或威吓/天气/场地特性的伙伴",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×2 · 🪙400",
    lines: [
      "我在记录实战型特性样本，只要给我看看就行，绝不收走！",
      "带一只隐藏特性、威吓、降雨/日照/扬沙/降雪或场地特性的伙伴来吧。"
    ],
    reward: { coins: 400, items: { ability_capsule: 2, exp_m: 2 } }
  },
  {
    id: "k_s6", name: "暖箱新生命", kind: "hatch", anchor: "town:ocean",
    needBadges: 2,
    ico: "🥚", badge: "🥚 孵蛋委托", speaker: "育儿屋阿姨",
    goal: "在家园孵出 1 颗蛋或持有带遗传技的伙伴后前往华蓝市交付",
    rewardText: "🧪特性膏药×1 · 🥚幸运蛋护符×1 · 🪙500",
    lines: [
      "听说你已经在家园暖箱体验过孵蛋了？小家伙一定很有精神！",
      "这瓶特性膏药和幸运蛋护符拿好，继续好好培育它们吧！"
    ],
    reward: { coins: 500, items: { ability_patch: 1, exp_charm: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.kanto = {
  key: "kanto", name: "关都", firstMain: "k_m1", spawnAnchor: "pallet_exit",
  finishToast: "🎉 关都篇完结！裂隙指向城都等其他 8 大地区 · ",
  main: STORY_MAIN_KANTO, side: STORY_SIDE_KANTO,
  trio: STORY_BIRDS_KANTO, trioSideId: "k_s1",
  trioLabel: "平息闪电鸟、急冻鸟与火焰鸟",
  trioDoneToast: "🎉 三圣鸟全部平息！获得 ", trioOnePrefix: "🕊 平息",
  rivalStarters: { grass: ["pk-004", "pk-006"], water: ["pk-001", "pk-003"], other: ["pk-007", "pk-009"] },
  townOffsets: { desert: [6, 2], forest: [6, 2], snow: [0, 5] },
  extraAnchors: [
    { key: "rock_tunnel", area: "rock_tunnel", fx: 0.82, fy: 0.22, ox: -4, oy: 4, r: 28 },
    { key: "rock_tunnel_e", area: "rock_tunnel", fx: 0.82, fy: 0.22, ox: 5, oy: 2, r: 28 },
    { key: "cerulean_cape", area: "cerulean_cape", fx: 0.76, fy: 0.08, ox: 0, oy: 2, r: 30 },
    { key: "safari_fuchsia", area: "safari_fuchsia", fx: 0.51, fy: 0.68, ox: 0, oy: -4, r: 30 },
    { key: "victory_west", fx: 0.08, fy: 0.28, r: 30 }
  ],
  teams: {
    rival1: { lvClamp: [-1, 10, 22], mons: [{ rivalStarter: 1 }, { sp: "pk-016", lvOff: -1 }] },
    grunt1: { lvClamp: [0, 18, 32], mons: [{ sp: "pk-023", lvOff: -1 }, { sp: "pk-041", shadow: 1 }] },
    exec1: { lvClamp: [0, 28, 42], mons: [{ sp: "pk-110", lvOff: -2 }, { sp: "pk-101", lvOff: -1 }, { sp: "pk-130", shadow: 1, ability: "intimidate" }] },
    exec2: { lvClamp: [0, 36, 52], mons: [{ sp: "pk-082", lvOff: -2 }, { sp: "pk-094", lvOff: -1 }, { sp: "pk-059", shadow: 1, ability: "intimidate" }, { sp: "pk-149", shadow: 1, ability: "multiscale", abSlot: 2 }] },
    boss: { mons: [{ sp: "pk-065", lv: 50, shadow: 1, ability: "magic-guard", abSlot: 2 }, { sp: "pk-068", lv: 52, shadow: 1, ability: "no-guard", abSlot: 1 }, { sp: "pk-006", lv: 53, shadow: 1, ability: "solar-power", abSlot: 2 }, { sp: "pk-248", lv: 55, shadow: 1, ability: "sand-stream" }] },
    rival2: { mons: [{ rivalStarter: 2, lv: 56 }, { sp: "pk-018", lv: 52 }, { sp: "pk-026", lv: 54, ability: "lightning-rod", abSlot: 2 }, { sp: "pk-143", lv: 58, ability: "thick-fat", abSlot: 1 }] }
  }
};
