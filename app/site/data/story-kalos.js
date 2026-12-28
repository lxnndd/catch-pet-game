"use strict";
/* 卡洛斯篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_KALOS = [
  {
    id: "ka_m1", name: "朝香启程", anchor: "vaniville_exit",
    ico: "🧑‍🔬", badge: "❗ 布拉塔诺博士", speaker: "布拉塔诺博士",
    goal: "前往朝香镇出口与布拉塔诺博士会合",
    rewardText: "⚪标准球×3 · 🪙180",
    lines: [
      "卡洛斯的生命与毁灭传说被黑曜会唤醒了前兆，整个密阿雷都绷紧了神经。",
      "陆羽已经在白檀市外等你很久了，他说在卡洛斯要赢回一局！",
      "收下这组标准球和旅费，开始你的卡洛斯之旅吧！"
    ],
    action: "complete",
    reward: { coins: 180, balls: { 0: 3 } }
  },
  {
    id: "ka_m2", name: "白檀切磋", anchor: "town:forest",
    needMain: "ka_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚卡洛斯徽章后前往白檀市外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙380",
    lines: [
      "没想到你在卡洛斯也这么顺风顺水！",
      "这里的节奏更快、克制更狠，刚好试试我的新战术！",
      "来吧，全力一战！"
    ],
    action: "battle",
    trainer: { id: "story_ka_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "ka_rival1" },
    reward: { coins: 380, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "ka_m3", name: "娑罗暗影", anchor: "town:ocean",
    needMain: "ka_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜卡洛斯干事", speaker: "黑曜卡洛斯干事",
    goal: "获得 2 枚卡洛斯徽章后前往娑罗市外解救皇家狮鹫",
    rewardText: "梦特皇家狮鹫 Lv.30 · 🔵加强球×3 · 🪙550",
    lines: [
      "这只拥有疾风之翼的皇家狮鹫，正好配得上我们卡洛斯分部的空中编队！",
      "别想把它抢走，这里可是黑曜会的地盘！",
      "接招吧，暗影烈箭鹰！"
    ],
    action: "battle",
    trainer: { id: "story_ka_m3", name: "黑曜卡洛斯干事", emoji: "🕶️", kind: "ka_grunt1" },
    reward: { coins: 550, balls: { 1: 3 }, giftPet: { sp: "kz-208", lv: 30, ability: "gale-wings", abSlot: 2 } }
  },
  {
    id: "ka_m4", name: "密阿雷中枢", anchor: "town:volcano",
    needMain: "ka_m3", needBadges: 4,
    ico: "🔥", badge: "❗ 干部·绯曜", speaker: "黑曜干部·绯曜",
    goal: "获得 4 枚卡洛斯徽章后前往密阿雷市外阻截绯曜",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙780 · 秩序传说线索",
    lines: [
      "密阿雷地下的能量塔马上就能锁定生与死的波长！",
      "坚盾剑怪和怪颚龙都已经进入暗影暴走态。",
      "想拆掉控制器？那就看你有没有这个本事！"
    ],
    action: "battle",
    trainer: { id: "story_ka_m4", name: "黑曜干部·绯曜", emoji: "🔥", kind: "ka_exec1" },
    reward: { coins: 780, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "ka_m5", name: "百刻日晷", anchor: "town:desert",
    needMain: "ka_m4", needBadges: 6,
    ico: "✨", badge: "❗ 干部·曜辉", speaker: "黑曜干部·曜辉",
    goal: "获得 6 枚卡洛斯徽章后前往百刻市外摧毁日晷干扰阵",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1150",
    lines: [
      "晶莹的日晷正在吸收裂隙的光芒，生命与毁灭马上就会苏醒！",
      "别妄想阻止卡洛斯的蜕变！",
      "让仙子伊布和甲贺忍蛙迎击你吧！"
    ],
    action: "battle",
    trainer: { id: "story_ka_m5", name: "黑曜干部·曜辉", emoji: "✨", kind: "ka_exec2" },
    reward: { coins: 1150, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "ka_m6", name: "卡洛斯前夜", anchor: "league_front",
    needMain: "ka_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜卡洛斯总管·赤虹",
    goal: "集齐 8 枚卡洛斯徽章后前往卡洛斯联盟前迎战赤虹与陆羽",
    rewardText: "🍎剩饭 · 👓讲究眼镜 · 🎂大经验糖×3 · 🪙2200",
    lines: [
      "走到卡洛斯联盟门口真是了不起，可惜旅程到此为止了！",
      "生命与毁灭双神的气息已经彻底躁动起来。",
      "接下我最强的四只暗影伙伴吧！"
    ],
    linesStep2: [
      "赤虹落败后逃走了，但映雪雪原上空出现了奇异的红蓝双光。",
      "去面对传说之前，先和我痛快打完这一局！",
      "赢下我，去成为卡洛斯冠军吧！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "ka_m6_step1",
    trainer: { id: "story_ka_m6a", name: "黑曜卡洛斯总管·赤虹", emoji: "🕶️", kind: "ka_boss" },
    trainer2: { id: "story_ka_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "ka_rival2" },
    reward: { coins: 2200, held: { leftovers: 1, choice_specs: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "ka_m7", name: "生命与毁灭", anchor: "town:snow",
    needMain: "ka_m6", needChamp: "kalos",
    ico: "🦌", badge: "❗ 生死双神", speaker: "布拉塔诺博士",
    goal: "成为卡洛斯冠军后前往映雪市外平息哲尔尼亚斯与伊裴尔塔尔",
    rewardText: "🎯大师球×1 · 🪙4000 · 开启阿罗拉线索",
    lines: [
      "大事不好！哲尔尼亚斯与伊裴尔塔尔正同时在映雪雪原释放气场！",
      "裂隙的余波已经跨越重洋，指向遥远的阿罗拉群岛！",
      "带上这 6 颗暗黑球——先去平息生命之神哲尔尼亚斯！"
    ],
    linesStep2: [
      "妖精气场安静下来了，但漆黑的双翼遮住了整片雪原！",
      "伊裴尔塔尔俯冲下来了——快去平息它，守护卡洛斯！"
    ],
    speaker2: "布拉塔诺博士",
    preGiftFlag: "ka_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "ka_m7_step1",
    wild: { sp: "pk-716", lv: 70 },
    wild2: { sp: "pk-717", lv: 70 },
    reward: { coins: 4000, balls: { 4: 1 } }
  }
];

var STORY_TRIO_KALOS = [
  { id: "ka_s1_zygarde",   name: "基格尔德",   sp: "pk-718", lv: 58, anchor: "terminus_cave",   ico: "🟢", badge: "🟢 基格尔德",
    lines: ["深邃的岩洞里绿光闪烁，秩序守护者基格尔德正在注视失衡的大地！", "击败或收服它，恢复卡洛斯秩序。"] },
  { id: "ka_s1_diancie",   name: "蒂安希",     sp: "pk-719", lv: 58, anchor: "glittering_cave", ico: "💎", badge: "💎 蒂安希",
    lines: ["晶石折射出粉色华光，钻石公主蒂安希从矿脉深处降临！", "击败或收服它，留住璀璨的光芒。"] },
  { id: "ka_s1_volcanion", name: "波尔凯尼恩", sp: "pk-721", lv: 58, anchor: "steam_sanctum",   ico: "♨️", badge: "♨️ 波尔凯尼恩",
    lines: ["滚烫的水蒸气冲天而起，波尔凯尼恩警惕地守卫着圣地！", "击败或收服它，完成秩序与幻彩巡游。"] }
];

var STORY_SIDE_KALOS = [
  {
    id: "ka_s1", name: "秩序与幻彩巡游", kind: "birds",
    needOr: { mainDone: "ka_m4", fogPct: 30 },
    goal: "平息基格尔德、蒂安希与波尔凯尼恩（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙540；全清 🧪特性膏药×1·🎟️440",
    perBirdReward: { coins: 540, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 440 }
  },
  {
    id: "ka_s2", name: "光环奇遇：胡帕", kind: "wild", anchor: "hoopa_ring",
    needOr: { dex: 360, badges: 6 },
    ico: "🌀", badge: "❗ 胡帕", speaker: "金色光环",
    goal: "图鉴发现 360 只或卡洛斯 6 徽章后前往光环遗址迎战胡帕",
    rewardText: "🍬神奇糖果×3 · 🎟️380",
    lines: [
      "半空中凭空浮现数道金色圆环，一个顽皮的身影探出头来。",
      "掌管光环的幻兽胡帕现身了——准备好接受恶作剧考验了吗？"
    ],
    wild: { sp: "pk-720", lv: 60 },
    reward: { items: { candy: 3 }, tokens: 380 }
  },
  {
    id: "ka_s3", name: "梦特交换：海翼疾风", kind: "trade", anchor: "town:plain",
    ico: "🤝", badge: "🤝 交换·呱呱泡蛙", speaker: "海翼饲育师",
    goal: "用小箭雀/黏黏宝/嗡蝠交换梦特呱呱泡蛙",
    rewardText: "梦特呱呱泡蛙 Lv.24 · 🪙320",
    needSpecies: ["pk-661", "pk-704", "pk-714"],
    give: { sp: "pk-656", lv: 24, ability: "protean", abSlot: 2 },
    lines: [
      "我正在记录卡洛斯空中与湿地小家伙的成长曲线。",
      "愿意交换的话，这只自带变幻自如特性的呱呱泡蛙就送给你！"
    ],
    reward: { coins: 320 }
  },
  {
    id: "ka_s4", name: "异界交换：蓝焰幽影", kind: "trade", anchor: "town:mine",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·幽灵主", speaker: "遥香探险家",
    goal: "用独剑鞘/摔角鹰人/音波龙交换梦特蓝焰幽灵主",
    rewardText: "梦特蓝焰幽灵主 Lv.35 · 💊特性胶囊×1",
    needSpecies: ["pk-679", "pk-701", "pk-715"],
    give: { sp: "kz-075", lv: 35, ability: "aftermath", abSlot: 2 },
    lines: [
      "古堡和岩洞里总是藏着让人着迷的幽灵传说！",
      "用独剑鞘、摔角鹰人或音波龙，换我这只梦特蓝焰幽灵主如何？"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "ka_s5", name: "香薰妖精课题", kind: "showcase_region", anchor: "town:flower",
    needBadges: 2, minLv: 44, idRange: [650, 721],
    ico: "🔬", badge: "🔬 妖精课题", speaker: "香薰设计师",
    goal: "向香薰设计师展示 Lv.44 以上卡洛斯宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙580",
    lines: [
      "我在收集卡洛斯最耀眼的伙伴数据作为新季灵感。",
      "只要给我看一眼就够了，绝不会收走你的伙伴！"
    ],
    reward: { coins: 580, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "ka_s6", name: "卡洛斯黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "卡洛斯暗影猎手",
    goal: "获得 4 枚卡洛斯徽章后前往卡洛斯黑市入口击败暗影猎手",
    rewardText: "⚡先制之爪×1 · 🟣精英球×3 · 🪙850",
    lines: [
      "你就是到处坏我们好事的训练家？",
      "那就让我用卡洛斯的暗影疾风把你刮出去！"
    ],
    trainer: { id: "story_ka_s6", name: "卡洛斯暗影猎手", emoji: "🕶️", kind: "ka_bounty" },
    reward: { coins: 850, balls: { 2: 3 }, held: { quick_claw: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.kalos = {
  key: "kalos", name: "卡洛斯", firstMain: "ka_m1", spawnAnchor: "vaniville_exit",
  finishToast: "🎉 卡洛斯篇完结！生死恢复平衡，裂隙指向阿罗拉 · ",
  main: STORY_MAIN_KALOS, side: STORY_SIDE_KALOS,
  trio: STORY_TRIO_KALOS, trioSideId: "ka_s1",
  trioLabel: "平息基格尔德、蒂安希与波尔凯尼恩",
  trioDoneToast: "🎉 秩序与幻彩传说全部平息！获得 ", trioOnePrefix: "💎 平息",
  rivalStarters: { grass: ["pk-653", "pk-655"], water: ["pk-650", "pk-652"], other: ["pk-656", "pk-658"] },
  townOffsets: {},
  extraAnchors: [
    { key: "terminus_cave", fx: 0.78, fy: 0.46, r: 34 },
    { key: "glittering_cave", fx: 0.30, fy: 0.66, r: 34 },
    { key: "steam_sanctum", fx: 0.44, fy: 0.24, r: 34 },
    { key: "hoopa_ring", fx: 0.64, fy: 0.72, r: 34 }
  ],
  teams: {
    ka_rival1: { lvClamp: [-1, 22, 36], mons: [{ rivalStarter: 1 }, { sp: "pk-661", lvOff: -1 }] },
    ka_grunt1: { lvClamp: [0, 28, 42], mons: [{ sp: "pk-663", lvOff: -1, shadow: 1, ability: "gale-wings", abSlot: 2 }, { sp: "pk-697", shadow: 1, ability: "strong-jaw", abSlot: 0 }] },
    ka_exec1: { lvClamp: [0, 38, 52], mons: [{ sp: "pk-663", lvOff: -2, shadow: 1, ability: "gale-wings", abSlot: 2 }, { sp: "pk-697", lvOff: -1, shadow: 1, ability: "strong-jaw", abSlot: 0 }, { sp: "pk-681", shadow: 1, ability: "stance-change", abSlot: 0 }] },
    ka_exec2: { lvClamp: [0, 46, 62], mons: [{ sp: "pk-700", lvOff: -2, shadow: 1, ability: "pixilate", abSlot: 2 }, { sp: "pk-706", lvOff: -1, shadow: 1, ability: "gooey", abSlot: 2 }, { sp: "pk-715", lvOff: -1, shadow: 1, ability: "infiltrator", abSlot: 1 }, { sp: "pk-658", shadow: 1, ability: "protean", abSlot: 2 }] },
    ka_boss: { mons: [{ sp: "pk-663", lv: 59, shadow: 1, ability: "gale-wings", abSlot: 2 }, { sp: "pk-681", lv: 61, shadow: 1, ability: "stance-change", abSlot: 0 }, { sp: "pk-706", lv: 62, shadow: 1, ability: "sap-sipper", abSlot: 0 }, { sp: "pk-658", lv: 64, shadow: 1, ability: "protean", abSlot: 2 }] },
    ka_rival2: { mons: [{ rivalStarter: 2, lv: 64 }, { sp: "pk-700", lv: 60, ability: "pixilate", abSlot: 2 }, { sp: "pk-701", lv: 61, ability: "unburden", abSlot: 1 }, { sp: "pk-715", lv: 64, ability: "infiltrator", abSlot: 1 }] },
    ka_bounty: { lvClamp: [0, 50, 54], mons: [{ sp: "pk-663", lvOff: -2, shadow: 1, ability: "gale-wings", abSlot: 2 }, { sp: "pk-697", lvOff: -1, shadow: 1, ability: "strong-jaw", abSlot: 0 }, { sp: "pk-681", shadow: 1, ability: "stance-change", abSlot: 0 }] }
  }
};
