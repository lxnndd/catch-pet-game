"use strict";
/* 合众篇主线（7幕）与支线（6条）剧本配置（v1.8.0） */
var STORY_MAIN_UNOVA = [
  {
    id: "u_m1", name: "鹿子新航", anchor: "nuvema_exit",
    ico: "🧑‍🔬", badge: "❗ 红豆杉博士", speaker: "红豆杉博士",
    goal: "前往鹿子镇出口与红豆杉博士会合",
    rewardText: "⚪标准球×3 · 🪙160",
    lines: [
      "合众的双龙传说也被黑曜会盯上了，他们正到处收集暗影核心。",
      "陆羽已经在三曜市外等着了，他说要在合众彻底击败你一次！",
      "收下这组标准球和旅费，向合众 8 座道馆进发吧！"
    ],
    action: "complete",
    reward: { coins: 160, balls: { 0: 3 } }
  },
  {
    id: "u_m2", name: "三曜交手", anchor: "town:plain",
    needMain: "u_m1", needBadges: 1,
    ico: "⚔️", badge: "❗ 劲敌·陆羽", speaker: "劲敌·陆羽",
    goal: "获得 1 枚合众徽章后前往三曜市外迎战陆羽",
    rewardText: "🔵加强球×4 · 🍡小经验糖×4 · 🪙360",
    lines: [
      "合众的街道真热闹啊，刚好适合我们再打一场！",
      "我已经把队伍的配合练得更紧密了，你可得小心点！",
      "全力以赴，接招吧！"
    ],
    action: "battle",
    trainer: { id: "story_u_m2", name: "劲敌·陆羽", emoji: "⚔️", kind: "u_rival1" },
    reward: { coins: 360, balls: { 1: 4 }, items: { exp_s: 4 } }
  },
  {
    id: "u_m3", name: "飞云暗潮", anchor: "town:flower",
    needMain: "u_m2", needBadges: 2,
    ico: "🕶️", badge: "❗ 黑曜合众干事", speaker: "黑曜合众干事",
    goal: "获得 2 枚合众徽章后前往飞云市外解救小恶魔洛基",
    rewardText: "梦特小恶魔洛基 Lv.28 · 🔵加强球×3 · 🪙520",
    lines: [
      "飞云港口的暗影货箱已经被我们转移，这只洛克宠就当战利品吧！",
      "黑曜会要的，是合众双龙那股足以撕开大地的能量！",
      "想救它？先赢过我的暗影队伍再说！"
    ],
    action: "battle",
    trainer: { id: "story_u_m3", name: "黑曜合众干事", emoji: "🕶️", kind: "u_grunt1" },
    reward: { coins: 520, balls: { 1: 3 }, giftPet: { sp: "kz-078", lv: 28, ability: "adaptability", abSlot: 2 } }
  },
  {
    id: "u_m4", name: "帆巴矿脉", anchor: "town:mine",
    needMain: "u_m3", needBadges: 4,
    ico: "⚙️", badge: "❗ 干部·钢曜", speaker: "黑曜干部·钢曜",
    goal: "获得 4 枚合众徽章后前往帆巴市外阻止钢曜封锁矿脉",
    rewardText: "💊特性胶囊×1 · 🍮中经验糖×3 · 🪙750 · 圣剑三士线索",
    lines: [
      "这片矿脉深处藏着圣剑士的共鸣石，正好拿来做实验！",
      "我的龙头地鼠能直接击穿你的防线！",
      "觉悟吧，别想破坏这里的掘进机！"
    ],
    action: "battle",
    trainer: { id: "story_u_m4", name: "黑曜干部·钢曜", emoji: "⚙️", kind: "u_exec1" },
    reward: { coins: 750, items: { ability_capsule: 1, exp_m: 3 } }
  },
  {
    id: "u_m5", name: "双龙警戒", anchor: "town:volcano",
    needMain: "u_m4", needBadges: 6,
    ico: "🔥", badge: "❗ 干部·苍炎", speaker: "黑曜干部·苍炎",
    goal: "获得 6 枚合众徽章后前往双龙市外拦截苍炎",
    rewardText: "🧪特性膏药×1 · 🟣精英球×4 · 🪙1100",
    lines: [
      "真实与理想的光芒已经在合众高空闪烁，谁也挡不住！",
      "火神蛾、双斧战龙和三首恶龙全都是最强的暗影利刃！",
      "有本事就正面接下吧！"
    ],
    action: "battle",
    trainer: { id: "story_u_m5", name: "黑曜干部·苍炎", emoji: "🔥", kind: "u_exec2" },
    reward: { coins: 1100, balls: { 2: 4 }, items: { ability_patch: 1 } }
  },
  {
    id: "u_m6", name: "合众前夜", anchor: "league_front",
    needMain: "u_m5", needBadges: 8,
    ico: "👑", badge: "❗ 联盟前夜", speaker: "黑曜合众总管·虚白",
    goal: "集齐 8 枚合众徽章后前往合众联盟前迎战虚白与陆羽",
    rewardText: "🥊讲究头带 · 🔮生命宝珠 · 🎂大经验糖×3 · 🪙2100",
    lines: [
      "站在这里的是黑曜会合众总管！你一路打来也辛苦了，就在这停下吧！",
      "黑白双龙的力量即将同时降临！",
      "接招吧，绝不留情！"
    ],
    linesStep2: [
      "虚白彻底败退了，但雪花市北侧的天空已经裂开白黑两道光辉！",
      "冲过去之前，再和我堂堂正正比拼一次！",
      "赢下我，去摘下合众冠军的桂冠！"
    ],
    speaker2: "劲敌·陆羽",
    action: "battle2",
    stepFlag: "u_m6_step1",
    trainer: { id: "story_u_m6a", name: "黑曜合众总管·虚白", emoji: "🕶️", kind: "u_boss" },
    trainer2: { id: "story_u_m6b", name: "劲敌·陆羽", emoji: "⚔️", kind: "u_rival2" },
    reward: { coins: 2100, held: { choice_band: 1, life_orb: 1 }, items: { exp_l: 3 } }
  },
  {
    id: "u_m7", name: "真实与理想", anchor: "town:snow",
    needMain: "u_m6", needChamp: "unova",
    ico: "⚡", badge: "❗ 黑白双龙", speaker: "红豆杉博士",
    goal: "成为合众冠军后前往雪花市外平息莱希拉姆与捷克罗姆",
    rewardText: "🎯大师球×1 · 🪙3900 · 开启卡洛斯线索",
    lines: [
      "合众上空的真实之炎与理想之雷同时失控了！",
      "这股能量波动正指向西方的卡洛斯地区！",
      "带上这 6 颗暗黑球——先去平息莱希拉姆的白焰！"
    ],
    linesStep2: [
      "炽白之火收敛了，但乌云中的雷鸣愈发震耳！",
      "捷克罗姆正向你俯冲——平息它，守护合众！"
    ],
    speaker2: "红豆杉博士",
    preGiftFlag: "u_m7_balls",
    preGift: { balls: { 3: 6 } },
    action: "wild2",
    stepFlag: "u_m7_step1",
    wild: { sp: "pk-643", lv: 70 },
    wild2: { sp: "pk-644", lv: 70 },
    reward: { coins: 3900, balls: { 4: 1 } }
  }
];

var STORY_TRIO_UNOVA = [
  { id: "u_s1_cobalion",  name: "勾帕路翁", sp: "pk-638", lv: 55, anchor: "mistralton_cave", ico: "🛡️", badge: "🛡️ 勾帕路翁",
    lines: ["钢铁意志化作湛蓝光影，勾帕路翁稳稳挡在洞口！", "击败或收服它，赢得圣剑士的认可。"] },
  { id: "u_s1_terrakion", name: "代拉基翁", sp: "pk-639", lv: 55, anchor: "victory_cave",    ico: "🪨", badge: "🪨 代拉基翁",
    lines: ["山岩剧烈震颤，力量惊人的代拉基翁发出了怒吼！", "击败或收服它，展现你的勇气。"] },
  { id: "u_s1_virizion",  name: "毕力吉翁", sp: "pk-640", lv: 55, anchor: "pinwheel_glade",  ico: "🍃", badge: "🍃 毕力吉翁",
    lines: ["翡翠林间的微风骤然锋利，毕力吉翁轻盈现身！", "击败或收服它，完成圣剑三士试炼。"] }
];

var STORY_SIDE_UNOVA = [
  {
    id: "u_s1", name: "圣剑三士", kind: "birds",
    needOr: { mainDone: "u_m4", fogPct: 30 },
    goal: "平息勾帕路翁、代拉基翁与毕力吉翁（0/3）",
    rewardText: "每只 🌑暗黑球×2·🪙520；全清 🧪特性膏药×1·🎟️420",
    perBirdReward: { coins: 520, balls: { 3: 2 } },
    allReward: { items: { ability_patch: 1 }, tokens: 420 }
  },
  {
    id: "u_s2", name: "巨人洞窟：酋雷姆", kind: "wild", anchor: "giant_chasm",
    needOr: { dex: 300, badges: 6 },
    ico: "❄️", badge: "❗ 酋雷姆", speaker: "巨人洞窟",
    goal: "图鉴发现 300 只或合众 6 徽章后前往巨人洞窟迎战酋雷姆",
    rewardText: "🍬神奇糖果×3 · 🎟️380",
    lines: [
      "冰冷的雾气在洞窟中急速凝结，远古的寒龙苏醒了。",
      "境界的冰龙酋雷姆正在咆哮——迎接这场极寒之战吧！"
    ],
    wild: { sp: "pk-646", lv: 70 },
    reward: { items: { candy: 3 }, tokens: 380 }
  },
  {
    id: "u_s3", name: "幻影交换：雷文奇袭", kind: "trade", anchor: "town:desert",
    ico: "🤝", badge: "🤝 交换·索罗亚", speaker: "雷文魔术师",
    goal: "用小约克/螺钉地鼠/黑眼鳄交换索罗亚",
    rewardText: "幻觉索罗亚 Lv.24 · 🪙300",
    needSpecies: ["pk-506", "pk-529", "pk-551"],
    give: { sp: "pk-570", lv: 24, ability: "illusion", abSlot: 0 },
    lines: [
      "舞台正缺一只机灵的小约克、螺钉地鼠或黑眼鳄。",
      "愿意交换的话，这只擅长幻觉伪装的索罗亚就归你啦！"
    ],
    reward: { coins: 300 }
  },
  {
    id: "u_s4", name: "异界交换：苍空喷射", kind: "trade", anchor: "town:ocean",
    needBadges: 3,
    ico: "🤝", badge: "🤝 交换·喷射龙", speaker: "吹寄飞行员",
    goal: "用牙牙/单首龙/龙头地鼠交换梦特火箭喷射龙",
    rewardText: "梦特火箭喷射龙 Lv.34 · 💊特性胶囊×1",
    needSpecies: ["pk-610", "pk-633", "pk-530"],
    give: { sp: "kz-218", lv: 34, ability: "mirror-armor", abSlot: 2 },
    lines: [
      "我一直在找能扛得住高空气流的龙系与钢系好手！",
      "用牙牙、单首龙或龙头地鼠换这只镜甲火箭喷射龙怎么样？"
    ],
    reward: { items: { ability_capsule: 1 } }
  },
  {
    id: "u_s5", name: "七宝典藏课题", kind: "showcase_region", anchor: "town:forest",
    needBadges: 2, minLv: 42, idRange: [494, 649],
    ico: "🔬", badge: "🔬 典藏课题", speaker: "七宝策展人",
    goal: "向七宝策展人展示 Lv.42 以上合众宠或闪光宠（不消耗）",
    rewardText: "💊特性胶囊×2 · 🍮中经验糖×3 · 🪙560",
    lines: [
      "博物馆正在筹备合众特展，想登记一只实力出众的合众伙伴或闪光宠。",
      "仅作展示记录，绝不会收走你的伙伴！"
    ],
    reward: { coins: 560, items: { ability_capsule: 2, exp_m: 3 } }
  },
  {
    id: "u_s6", name: "合众黑市悬赏", kind: "battle", anchor: "blackmarket",
    needBadges: 4,
    ico: "⚔️", badge: "⚔️ 暗影悬赏", speaker: "合众暗影首领",
    goal: "获得 4 枚合众徽章后前往合众黑市入口击败暗影首领",
    rewardText: "👓讲究眼镜×1 · 🟣精英球×3 · 🪙820",
    lines: [
      "竟然敢一个人闯到合众黑市门口来？",
      "尝尝暗影水晶灯火灵和流氓鳄的厉害吧！"
    ],
    trainer: { id: "story_u_s6", name: "合众暗影首领", emoji: "🕶️", kind: "u_bounty" },
    reward: { coins: 820, balls: { 2: 3 }, held: { choice_specs: 1 } }
  }
];

var STORY_REGIONS = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
STORY_REGIONS.unova = {
  key: "unova", name: "合众", firstMain: "u_m1", spawnAnchor: "nuvema_exit",
  finishToast: "🎉 合众篇完结！双龙重归平静，裂隙指向卡洛斯 · ",
  main: STORY_MAIN_UNOVA, side: STORY_SIDE_UNOVA,
  trio: STORY_TRIO_UNOVA, trioSideId: "u_s1",
  trioLabel: "平息勾帕路翁、代拉基翁与毕力吉翁",
  trioDoneToast: "🎉 圣剑三士全部认可了你！获得 ", trioOnePrefix: "⚔️ 平息",
  rivalStarters: { grass: ["pk-498", "pk-500"], water: ["pk-495", "pk-497"], other: ["pk-501", "pk-503"] },
  townOffsets: {},
  extraAnchors: [
    { key: "mistralton_cave", fx: 0.22, fy: 0.42, r: 34 },
    { key: "victory_cave", fx: 0.44, fy: 0.18, r: 34 },
    { key: "pinwheel_glade", fx: 0.78, fy: 0.74, r: 34 },
    { key: "giant_chasm", fx: 0.76, fy: 0.24, r: 34 }
  ],
  teams: {
    u_rival1: { lvClamp: [-1, 20, 34], mons: [{ rivalStarter: 1 }, { sp: "pk-506", lvOff: -1 }] },
    u_grunt1: { lvClamp: [0, 26, 40], mons: [{ sp: "pk-553", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 1 }, { sp: "pk-625", shadow: 1, ability: "defiant", abSlot: 0 }] },
    u_exec1: { lvClamp: [0, 36, 50], mons: [{ sp: "pk-530", lvOff: -2, shadow: 1, ability: "mold-breaker", abSlot: 2 }, { sp: "pk-553", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 1 }, { sp: "pk-625", shadow: 1, ability: "defiant", abSlot: 0 }] },
    u_exec2: { lvClamp: [0, 44, 60], mons: [{ sp: "pk-609", lvOff: -2, shadow: 1, ability: "flash-fire", abSlot: 0 }, { sp: "pk-637", lvOff: -1, shadow: 1, ability: "flame-body", abSlot: 0 }, { sp: "pk-612", lvOff: -1, shadow: 1, ability: "mold-breaker", abSlot: 1 }, { sp: "pk-635", shadow: 1, ability: "levitate", abSlot: 0 }] },
    u_boss: { mons: [{ sp: "pk-609", lv: 58, shadow: 1, ability: "infiltrator", abSlot: 2 }, { sp: "pk-530", lv: 60, shadow: 1, ability: "mold-breaker", abSlot: 2 }, { sp: "pk-612", lv: 61, shadow: 1, ability: "mold-breaker", abSlot: 1 }, { sp: "pk-635", lv: 63, shadow: 1, ability: "levitate", abSlot: 0 }] },
    u_rival2: { mons: [{ rivalStarter: 2, lv: 63 }, { sp: "pk-571", lv: 59, ability: "illusion", abSlot: 0 }, { sp: "pk-553", lv: 60, ability: "moxie", abSlot: 1 }, { sp: "pk-635", lv: 63, ability: "levitate", abSlot: 0 }] },
    u_bounty: { lvClamp: [0, 48, 52], mons: [{ sp: "pk-609", lvOff: -2, shadow: 1, ability: "flash-fire", abSlot: 0 }, { sp: "pk-553", lvOff: -1, shadow: 1, ability: "moxie", abSlot: 1 }, { sp: "pk-625", shadow: 1, ability: "defiant", abSlot: 0 }] }
  }
};
