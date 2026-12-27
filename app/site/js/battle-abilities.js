"use strict";
/* ══ 宝可梦特性系统（v1.7.0）· 与性格 trait/TRAITS 完全隔离 ══ */
var AB_NO_IGNORE = { "full-metal-body":1, "shadow-shield":1, "prism-armor":1 };
var AB_NO_GAS = { "neutralizing-gas":1, "multitype":1, "disguise":1, "comatose":1, "stance-change":1, "zen-mode":1, "schooling":1, "shields-down":1, "power-construct":1, "ice-face":1 };
var AB_NON_CONTACT = { "地震":1,"震级":1,"岩崩":1,"落石":1,"尖石攻击":1,"岩石爆击":1,"岩石封锁":1,"飞叶快刀":1,"飞弹针":1,"骨棒":1,"骨棒乱打":1,"骨头回力镖":1,"种子炸弹":1,"种子机关枪":1,"垃圾射击":1,"毒针":1,"毒菱":1,"冰锥":1,"冰柱坠击":1,"冰砾":1,"电光":1,"磁铁炸弹":1,"尖刺加农炮":1,"投球":1,"连环巴掌":1,"地裂":1,"暗影骨":1,"重踏":1,"十万马力":1,"击落":1,"千箭齐发":1,"千波激荡":1,"大地神力":1,"旋风刀":1,"自我暗示":1,"自爆":1,"大爆炸":1,"礼物":1,"投掷":1,"空气利刃":1,"精神利刃":1,"冰针":1,"冰柱针":1,"流沙地狱":1 };
var AB_BULLET_RE = /(球|弹|炮|炸|种子|波导弹|污泥|熔岩|岩石爆击|飞弹)/;
var AB_PUNCH_RE = /(拳|臂锤|连续拳|巴掌)/;
var AB_BITE_RE = /(咬|牙|啃)/;
var AB_PULSE_RE = /(波动|波导弹|水之波动|恶之波动|龙之波动|治愈波动|大地波动)/;
var AB_SLICE_RE = /(斩|刃|切|劈|利爪|居合斩|十字剪|精神利刃|叶刃|圣剑|暗袭要害|燕返|空气利刃|贝壳刃|剪)/;
var AB_WIND_RE = /(风|暴风|吹飞|热风|冰冻之风|银色旋风|奇异之风|龙卷风|顺风|起风|旋风)/;
var AB_DRAIN_HEAL_RE = /(吸|再生|月光|晨光|光合作用|治愈|喝牛奶|偷懒|羽栖|自我再生|生命水滴|祈愿|吞下|睡觉)/;
var AB_RECOIL_NAMES = { "舍身冲撞":1,"勇鸟猛攻":1,"闪焰冲锋":1,"木槌":1,"疯狂伏特":1,"波动冲":1,"双刃头锤":1,"猛撞":1,"地狱翻滚":1,"飞膝踢":1,"飞踢":1,"挣扎":1 };

/* ── 1. 数据查询、抽签、迁移、进化、孵蛋与道具 ── */
function abDef(slug) {
  if (!slug || typeof ABILITIES === "undefined") return null;
  var raw = ABILITIES[slug];
  return raw ? { id:slug, name:raw.n, desc:raw.d } : null;
}
function abName(slug) { var d = abDef(slug); return d ? d.name : "无"; }
function abDesc(slug) { var d = abDef(slug); return d ? d.desc : ""; }
function speciesAbPool(spId) {
  var raw = (typeof SPECIES_ABILITIES !== "undefined" && spId) ? SPECIES_ABILITIES[spId] : null;
  if (!raw || !raw.length) return { r:["run-away"], h:null, s0:"run-away", s1:null };
  var r = [];
  if (raw[0]) r.push(raw[0]);
  if (raw[1]) r.push(raw[1]);
  return { r:r.length ? r : ["run-away"], h:raw[2] || null, s0:raw[0] || null, s1:raw[1] || null };
}
function abIsHidden(pet) {
  if (!pet || !pet.ability) return false;
  var pool = speciesAbPool(pet.sp);
  return pet.abSlot === 2 && !!pool.h && pet.ability === pool.h;
}
function abHash(str) {
  var h = 2166136261, s = String(str || "");
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function abSlotOf(spId, abId) {
  var pool = speciesAbPool(spId);
  if (abId && pool.h && abId === pool.h) return 2;
  if (abId && pool.s1 && abId === pool.s1) return 1;
  return 0;
}
function rollAbilityForSpecies(spId, opts) {
  opts = opts || {};
  var pool = speciesAbPool(spId);
  var haRate = (typeof opts.haRate === "number") ? opts.haRate : 0.10;
  var rnd = (typeof opts.rand === "number") ? opts.rand : Math.random();
  if (pool.h && rnd < haRate) return { ability:pool.h, abSlot:2 };
  if (pool.s1 && Math.random() < 0.5) return { ability:pool.s1, abSlot:1 };
  return { ability:pool.r[0], abSlot:0 };
}
function ensureAbility(pet, deterministic) {
  if (!pet) return pet;
  var pool = speciesAbPool(pet.sp);
  if (pet.ability && abDef(pet.ability)) {
    if (pet.abSlot !== 0 && pet.abSlot !== 1 && pet.abSlot !== 2) pet.abSlot = abSlotOf(pet.sp, pet.ability);
    return pet;
  }
  if (deterministic) {
    var h = abHash((pet.uid || 0) + ":" + pet.sp);
    if (pool.h && (h % 20 === 0)) { pet.ability = pool.h; pet.abSlot = 2; }
    else if (pool.s1 && (h % 2 === 1)) { pet.ability = pool.s1; pet.abSlot = 1; }
    else { pet.ability = pool.r[0]; pet.abSlot = 0; }
  } else {
    var res = rollAbilityForSpecies(pet.sp);
    pet.ability = res.ability; pet.abSlot = res.abSlot;
  }
  return pet;
}
function syncAbilityOnEvo(pet, newSpId) {
  if (!pet || !newSpId) return pet;
  var pool = speciesAbPool(newSpId);
  var slot = (pet.abSlot === 0 || pet.abSlot === 1 || pet.abSlot === 2) ? pet.abSlot : abSlotOf(pet.sp, pet.ability);
  if (slot === 2 && pool.h) { pet.ability = pool.h; pet.abSlot = 2; }
  else if (slot === 1 && pool.s1) { pet.ability = pool.s1; pet.abSlot = 1; }
  else if (slot === 0 && pool.s0) { pet.ability = pool.s0; pet.abSlot = 0; }
  else { pet.ability = pool.r[0]; pet.abSlot = 0; }
  return pet;
}
function abInheritForEgg(pA, pB, babySpId) {
  var src = (pA && isDitto(pA.sp)) ? pB : ((pB && isDitto(pB.sp)) ? pA : ((pA && pA.sex === "F") ? pA : ((pB && pB.sex === "F") ? pB : (pA || pB))));
  var pool = speciesAbPool(babySpId);
  if (src) {
    ensureAbility(src, true);
    var srcSlot = (src.abSlot === 2) ? 2 : (src.abSlot === 1 ? 1 : 0);
    if (srcSlot === 2 && pool.h && Math.random() < 0.60) return { ability:pool.h, abSlot:2 };
    if (srcSlot < 2 && Math.random() < 0.80) return (srcSlot === 1 && pool.s1) ? { ability:pool.s1, abSlot:1 } : { ability:pool.r[0], abSlot:0 };
  }
  return rollAbilityForSpecies(babySpId, { haRate:0.15 });
}
function abHatchSpeedMul() {
  if (typeof S === "undefined" || !S || !S.party) return 1;
  for (var i = 0; i < S.party.length; i++) {
    var p = S.party[i];
    if (p && p.hp > 0 && (p.ability === "flame-body" || p.ability === "magma-armor" || p.ability === "steam-engine")) return 0.5;
  }
  return 1;
}
function abItemCheck(itemId, pet) {
  if (!pet) return { ok:false, msg:"未找到宝可梦" };
  ensureAbility(pet, true);
  var pool = speciesAbPool(pet.sp);
  if (itemId === "ability_capsule") {
    if (abIsHidden(pet)) return { ok:false, msg:"梦特不可用胶囊" };
    if (!pool.s1 || pool.s1 === pool.s0) return { ok:false, msg:"仅单普特" };
    var target = (pet.abSlot === 1) ? pool.s0 : pool.s1;
    return { ok:true, ability:target, abSlot:(pet.abSlot === 1 ? 0 : 1), label:"→ " + abName(target) };
  }
  if (itemId === "ability_patch") {
    if (!pool.h) return { ok:false, msg:"无隐藏特性" };
    if (abIsHidden(pet)) return { ok:true, ability:pool.r[0], abSlot:0, label:"→ " + abName(pool.r[0]) };
    return { ok:true, ability:pool.h, abSlot:2, label:"解锁✨" + abName(pool.h) };
  }
  return { ok:false, msg:"无效道具" };
}
function applyAbilityItem(itemId, pet) {
  var chk = abItemCheck(itemId, pet);
  if (!chk.ok) { toast("该宝可梦" + chk.msg); return false; }
  S.items = S.items || {};
  if ((S.items[itemId] || 0) <= 0) { toast("道具已用完"); return false; }
  var sp = byId(pet.sp), oldN = abName(pet.ability);
  S.items[itemId]--; pet.ability = chk.ability; pet.abSlot = chk.abSlot;
  save(); updateHUD();
  toast("✨ " + (sp ? sp.name : pet.sp) + " 特性变为【" + abName(pet.ability) + "】（原：" + oldN + "）");
  return true;
}

/* ── 2. 生效判定、破格与日志 ── */
function _rawAb(f) {
  if (!f || (f.st && f.st.gastroAcid)) return null;
  return (f.st && f.st.abOver) ? f.st.abOver : (f.ability || null);
}
function _oppOf(f) {
  if (!B || !f) return null;
  var me = (typeof selfPet === "function") ? selfPet() : null;
  return (f === me) ? B.foe : me;
}
function activeAb(f) {
  var ab = _rawAb(f);
  if (!ab) return null;
  if (!AB_NO_GAS[ab]) { var opp = _oppOf(f); if (opp && _rawAb(opp) === "neutralizing-gas") return null; }
  return ab;
}
function ignoresDefAb(atkF) {
  var ab = activeAb(atkF);
  return ab === "mold-breaker" || ab === "teravolt" || ab === "turboblaze" || ab === "mycelium-might";
}
function defAb(defF, atkF) {
  var ab = activeAb(defF);
  if (!ab || (atkF && ignoresDefAb(atkF) && !AB_NO_IGNORE[ab])) return null;
  return ab;
}
function abLog(lines, pet, abId, msg) {
  if (!lines) return;
  var sp = pet ? byId(pet.sp) : null;
  lines.push("✨ " + (sp ? sp.name : "宝可梦") + " 的【" + abName(abId || (pet && pet.ability)) + "】发动！" + (msg || ""));
}
function abWeatherActive() {
  var w = (typeof fldWeather === "function") ? fldWeather() : null;
  if (!w) return null;
  if (B) {
    var me = (typeof selfPet === "function") ? selfPet() : null, a1 = activeAb(me), a2 = activeAb(B.foe);
    if (a1 === "cloud-nine" || a1 === "air-lock" || a2 === "cloud-nine" || a2 === "air-lock") return null;
  }
  return w;
}
function abBlocksGround(defF, atkF) {
  if (!defF || (typeof fldGlobal === "function" && fldGlobal("gravity") > 0)) return false;
  return defAb(defF, atkF) === "levitate";
}
function abIsGrounded(f, sp) {
  if (!f || (typeof fldGlobal === "function" && fldGlobal("gravity") > 0)) return true;
  if (fighterTypes(f, sp || byId(f.sp)).indexOf("flying") >= 0) return false;
  return !(vsGet(f, "magnetRise") > 0 || activeAb(f) === "levitate");
}
function _isContactMove(mv, atkF) { return !!(mv && mv.cat === "物理" && activeAb(atkF) !== "long-reach" && !AB_NON_CONTACT[mv.name]); }
function _hasMoveSecondary(mv) {
  if (!mv || mv.cat === "变化") return false;
  var fx = (typeof fxOf === "function") ? fxOf(mv) : null;
  return !!(mv.status || mv.skip || (fx && (fx.status || fx.buff || fx.debuff || fx.flinch || fx.confuse || fx.triStatus)));
}
function _deadTeamCount(isSelf) {
  if (!isSelf || typeof S === "undefined" || !S || !S.party) return 0;
  var c = 0; for (var i = 0; i < S.party.length; i++) if (S.party[i] && S.party[i].hp <= 0) c++;
  return c;
}
function _isFaintedSide(f) { return !!(f && B && ((f === selfPet()) ? (selfHp() <= 0) : (B.ehp <= 0))); }

/* ── 3. 核心战斗钩子 ── */
var _abEntryGuard = false;
var AB_WEATHER_ENTRY = { drought:["sun","日照变得强烈了！"], "orichalcum-pulse":["sun","日照变得强烈了！"], drizzle:["rain","天空降下了大雨！"], "sand-stream":["sand","周围刮起了沙暴！"], "snow-warning":["snow","空中飘起了大雪！"] };
var AB_TERRAIN_ENTRY = { "electric-surge":["elec","脚下展开了电气场地！"], "hadron-engine":["elec","脚下展开了电气场地！"], "grassy-surge":["grass","脚下铺满了青草场地！"], "misty-surge":["misty","场地上笼罩着薄雾场地！"], "psychic-surge":["psychic","脚下展开了精神场地！"] };
var AB_RUIN_ENTRY = { "sword-of-ruin":1, "beads-of-ruin":1, "tablets-of-ruin":1, "vessel-of-ruin":1 };
function abOnEntry(side, pet, foe, lines) {
  if (!pet || !lines || _abEntryGuard) return;
  initSt(pet);
  var ab = activeAb(pet); if (!ab) return;
  if (AB_WEATHER_ENTRY[ab]) { fldSetWeather(AB_WEATHER_ENTRY[ab][0], 5); abLog(lines, pet, ab, AB_WEATHER_ENTRY[ab][1]); return; }
  if (AB_TERRAIN_ENTRY[ab]) { fldSetTerrain(AB_TERRAIN_ENTRY[ab][0], 5); abLog(lines, pet, ab, AB_TERRAIN_ENTRY[ab][1]); return; }
  if (ab === "intimidate" && foe) {
    var fAb = activeAb(foe);
    if (fAb === "guard-dog") abLog(lines, foe, fAb, addStage(foe, "atk", 1, false, lines));
    else if (fAb === "inner-focus" || fAb === "oblivious" || fAb === "own-tempo" || fAb === "scrappy") abLog(lines, foe, fAb, "不会被威吓动摇！");
    else {
      abLog(lines, pet, ab, addStage(foe, "atk", -1, true, lines));
      if (fAb === "rattled") abLog(lines, foe, fAb, addStage(foe, "spd", 1, false, lines));
    }
  } else if (ab === "download" && foe) {
    var fSp = byId(foe.sp), fLv = foe.lv || 1, fSh = !!foe.shiny;
    abLog(lines, pet, ab, addStage(pet, defOf(fSp, fLv, foe.trait, fSh) < spDefOf(fSp, fLv, foe.trait, fSh) ? "atk" : "spa", 1, false, lines));
  } else if (ab === "intrepid-sword" && !vsGet(pet, "swordDone")) { vsSet(pet, "swordDone", 1); abLog(lines, pet, ab, addStage(pet, "atk", 1, false, lines)); }
  else if (ab === "dauntless-shield" && !vsGet(pet, "shieldDone")) { vsSet(pet, "shieldDone", 1); abLog(lines, pet, ab, addStage(pet, "def", 1, false, lines)); }
  else if (ab === "slow-start") { vsSet(pet, "slowStart", 5); abLog(lines, pet, ab, "暂时有些提不起劲……"); }
  else if (ab === "mold-breaker" || ab === "teravolt" || ab === "turboblaze") abLog(lines, pet, ab, "对手的防御特性被压制了！");
  else if (ab === "pressure") abLog(lines, pet, ab, "散发着压迫感！");
  else if (ab === "cloud-nine" || ab === "air-lock") abLog(lines, pet, ab, "天气的影响消失了！");
  else if (ab === "neutralizing-gas") abLog(lines, pet, ab, "场上的特性被中和了！");
  else if (ab === "frisk" && foe && foe.held && heldDef(foe.held)) abLog(lines, pet, ab, "察觉到了对手携带的" + heldDef(foe.held).name + "！");
  else if (ab === "supreme-overlord") { var dc = _deadTeamCount(side === "me"); if (dc > 0) abLog(lines, pet, ab, "继承了 " + dc + " 名倒下同伴的力量！"); }
  else if (AB_RUIN_ENTRY[ab]) abLog(lines, pet, ab, "周围散发着灾祸气息！");
  else if (ab === "trace" && foe && activeAb(foe) && activeAb(foe) !== "trace" && !AB_NO_GAS[activeAb(foe)]) {
    var cpAb = activeAb(foe); vsSet(pet, "abOver", cpAb); abLog(lines, pet, ab, "复制了对手的【" + abName(cpAb) + "】！");
    _abEntryGuard = true; try { abOnEntry(side, pet, foe, lines); } finally { _abEntryGuard = false; }
  } else if (ab === "imposter" && foe && !vsGet(pet, "origSp") && typeof applyVolatile === "function") {
    vsSet(pet, "origAb", pet.ability); applyVolatile({ transform:true }, pet, foe, byId(pet.sp), byId(foe.sp), lines); abLog(lines, pet, ab, "瞬间变身了！");
  }
}
function abOnSwitchOut(pet) {
  if (!pet) return;
  var ab = _rawAb(pet);
  if (ab === "natural-cure" && pet.st && pet.st.status) pet.st.status = null;
  if (ab === "regenerator" && pet.hp > 0) { var mx = maxHpOf(pet); pet.hp = Math.min(mx, pet.hp + Math.max(1, Math.floor(mx / 3))); }
}
function abSpeedMul(pet) {
  var ab = pet ? activeAb(pet) : null; if (!ab) return 1;
  var w = abWeatherActive(), trn = (typeof fldTerrain === "function") ? fldTerrain() : null;
  if ((ab === "swift-swim" && w === "rain") || (ab === "chlorophyll" && w === "sun") || (ab === "sand-rush" && w === "sand") || (ab === "slush-rush" && (w === "snow" || w === "hail")) || (ab === "surge-surfer" && trn === "elec") || (ab === "unburden" && vsGet(pet, "unburden"))) return 2;
  if (ab === "quick-feet" && pet.st && pet.st.status) return 1.5;
  return (ab === "slow-start" && vsGet(pet, "slowStart") > 0) ? 0.5 : 1;
}
function abPriorityMod(pet, mv) {
  var ab = (pet && mv) ? activeAb(pet) : null; if (!ab) return 0;
  if (ab === "prankster" && mv.cat === "变化") return 1;
  if (ab === "gale-wings" && mv.type === "flying" && pet.hp >= maxHpOf(pet)) return 1;
  if (ab === "triage" && (mv.heal || mv.drain || AB_DRAIN_HEAL_RE.test(mv.name))) return 3;
  return ab === "stall" ? -1 : 0;
}
var AB_SKIN_MAP = { pixilate:"fairy", aerilate:"flying", refrigerate:"ice", galvanize:"elec" };
function abMoveTypeMod(atkF, mv, baseType) {
  var ab = activeAb(atkF);
  if (!mv || mv.cat === "变化" || !ab) return { type:baseType, boost:1 };
  if (baseType === "nor" && AB_SKIN_MAP[ab]) return { type:AB_SKIN_MAP[ab], boost:1.2 };
  if (ab === "normalize") return { type:"nor", boost:1.2 };
  if (ab === "liquid-voice" && typeof SOUND_MOVES !== "undefined" && SOUND_MOVES[mv.name]) return { type:"water", boost:1 };
  return { type:baseType, boost:1 };
}
var AB_ABSORB_HEAL = { "water-absorb":"water", "dry-skin":"water", "volt-absorb":"elec", "earth-eater":"ground" };
var AB_ABSORB_STAGE = { "storm-drain":["water","spa",1], "lightning-rod":["elec","spa",1], "motor-drive":["elec","spd",1], "sap-sipper":["grass","atk",1], "well-baked-body":["fire","def",2] };
function abTypeImmunity(mv, effType, atkF, defF, atkIsSelf, priVal, lines) {
  if (!mv || !defF) return false;
  var aAb = activeAb(atkF), dAb = defAb(defF, atkF), isSt = (mv.cat === "变化"), defIsSelf = !atkIsSelf;
  var defMax = defIsSelf ? maxHpOf(defF) : (B ? B.emax : maxHpOf(defF)), defCur = defIsSelf ? selfHp() : (B ? B.ehp : defF.hp);
  if (isSt && aAb === "prankster" && fighterTypes(defF, byId(defF.sp)).indexOf("dark") >= 0) { lines.push("⛔ 恶属性免疫恶作剧之心催动的变化技！"); return true; }
  if (!isSt && priVal > 0 && (dAb === "dazzling" || dAb === "queenly-majesty" || dAb === "armor-tail")) { abLog(lines, defF, dAb, "挡下了先制招式！"); return true; }
  if (!isSt && priVal > 0 && typeof fldTerrain === "function" && fldTerrain() === "psychic" && abIsGrounded(defF, byId(defF.sp))) { lines.push("🌀 精神场地挡下了先制招式！"); return true; }
  if ((mv.name === "大爆炸" || mv.name === "自爆") && (dAb === "damp" || aAb === "damp")) { abLog(lines, dAb === "damp" ? defF : atkF, "damp", "阻止了爆炸！"); return true; }
  if (isSt) { if (dAb === "good-as-gold") { abLog(lines, defF, dAb, "免疫了变化技！"); return true; } return false; }
  if (dAb === "soundproof" && typeof SOUND_MOVES !== "undefined" && SOUND_MOVES[mv.name]) { abLog(lines, defF, dAb, "隔绝了声音招式！"); return true; }
  if (dAb === "bulletproof" && AB_BULLET_RE.test(mv.name)) { abLog(lines, defF, dAb, "弹开了球弹招式！"); return true; }
  if (dAb === "wind-rider" && AB_WIND_RE.test(mv.name)) { abLog(lines, defF, dAb, addStage(defF, "atk", 1, false, lines)); return true; }
  if (dAb === "levitate" && effType === "ground" && !(typeof fldGlobal === "function" && fldGlobal("gravity") > 0)) { abLog(lines, defF, dAb, "飘浮在空中，不受地面招式影响！"); return true; }
  if (AB_ABSORB_HEAL[dAb] === effType) {
    if (!healBlocked(defF) && defCur < defMax) abLog(lines, defF, dAb, "吸收能量回复了 " + healFighter(defF, Math.max(1, Math.floor(defMax / 4)), defIsSelf) + " HP！");
    else abLog(lines, defF, dAb, "无效了该属性招式！");
    return true;
  }
  var stAbs = AB_ABSORB_STAGE[dAb];
  if (stAbs && stAbs[0] === effType) { abLog(lines, defF, dAb, addStage(defF, stAbs[1], stAbs[2], false, lines)); return true; }
  if (dAb === "flash-fire" && effType === "fire") { vsSet(defF, "flashFire", 1); abLog(lines, defF, dAb, "吸收火焰，火属性威力提升了！"); return true; }
  if (dAb === "wonder-guard" && effBattle(effType, byId(defF.sp), defF, atkF) < 2) { abLog(lines, defF, dAb, "非克制招式完全无效！"); return true; }
  return false;
}
function abCanBypassGhost(atkF, effType) { var ab = activeAb(atkF); return (ab === "scrappy" || ab === "minds-eye") && (effType === "nor" || effType === "fight"); }
function abAccMod(atkF, defF, mv, accBase, hitStg, evaStg) {
  var aAb = activeAb(atkF), dAb = defAb(defF, atkF);
  if (aAb === "no-guard" || dAb === "no-guard") return { guaranteed:true, accBase:100, hitStg:hitStg, evaStg:evaStg };
  var a = accBase, eva = evaStg, w = abWeatherActive();
  if (aAb === "compound-eyes") a = Math.min(100, Math.round(a * 1.3));
  if (aAb === "victory-star") a = Math.min(100, Math.round(a * 1.1));
  if (aAb === "hustle" && mv && mv.cat === "物理") a = Math.round(a * 0.8);
  if (aAb === "keen-eye" || aAb === "minds-eye" || aAb === "illuminate") eva = Math.min(0, eva);
  if ((dAb === "sand-veil" && w === "sand") || (dAb === "snow-cloak" && (w === "snow" || w === "hail"))) a = Math.round(a * 0.8);
  if (dAb === "tangled-feet" && vsGet(defF, "confusion") > 0) a = Math.round(a * 0.6);
  return { guaranteed:false, accBase:a, hitStg:hitStg, evaStg:eva };
}
function abDamageContext(c) {
  var atkF = c.atkF, defF = c.defF, mv = c.mv, effType = c.effType, isSpec = c.isSpecial;
  var aAb = activeAb(atkF), dAb = defAb(defF, atkF), w = abWeatherActive();
  var atkCur = c.atkIsSelf ? selfHp() : (B ? B.ehp : 1), atkMax = maxHpOf(atkF);
  var defCur = c.atkIsSelf ? (B ? B.ehp : 1) : selfHp(), defMax = maxHpOf(defF);
  var aSt = atkF && atkF.st && atkF.st.status ? atkF.st.status.k : null;
  var dSt = defF && defF.st && defF.st.status ? defF.st.status.k : null;
  var isContact = _isContactMove(mv, atkF), isSnd = (typeof SOUND_MOVES !== "undefined" && SOUND_MOVES[mv.name]);
  if (!isSpec) {
    if (aAb === "huge-power" || aAb === "pure-power") c.atkVal *= 2;
    if (aAb === "hustle" || aAb === "gorilla-tactics") c.atkVal *= 1.5;
    if (aAb === "guts" && aSt) { c.atkVal *= 1.5; c.ignoreBurn = true; }
    if (aAb === "toxic-boost" && aSt === "poison") c.atkVal *= 1.5;
    if (aAb === "slow-start" && vsGet(atkF, "slowStart") > 0) c.atkVal *= 0.5;
    if (dAb === "tablets-of-ruin") c.atkVal *= 0.75;
  } else {
    if (aAb === "flare-boost" && aSt === "burn") c.atkVal *= 1.5;
    if (aAb === "solar-power" && w === "sun") c.atkVal *= 1.5;
    if (dAb === "vessel-of-ruin") c.atkVal *= 0.75;
  }
  if (aAb === "defeatist" && atkCur * 2 <= atkMax) c.atkVal *= 0.5;
  if (aAb === "flash-fire" && vsGet(atkF, "flashFire") && effType === "fire") c.pw *= 1.5;
  if (atkCur * 3 <= atkMax && ((aAb === "overgrow" && effType === "grass") || (aAb === "blaze" && effType === "fire") || (aAb === "torrent" && effType === "water") || (aAb === "swarm" && effType === "bug"))) c.pw *= 1.5;
  if (aAb === "technician" && c.pw <= 60) c.pw *= 1.5;
  if (aAb === "adaptability" && c.stab > 1) c.stab = 2;
  if (aAb === "tough-claws" && isContact) c.pw *= 1.3;
  if (aAb === "sheer-force" && _hasMoveSecondary(mv)) { c.pw *= 1.3; c.suppressSecondary = true; }
  if (aAb === "iron-fist" && AB_PUNCH_RE.test(mv.name)) c.pw *= 1.2;
  if (aAb === "strong-jaw" && AB_BITE_RE.test(mv.name)) c.pw *= 1.5;
  if (aAb === "mega-launcher" && AB_PULSE_RE.test(mv.name)) c.pw *= 1.5;
  if (aAb === "sharpness" && AB_SLICE_RE.test(mv.name)) c.pw *= 1.5;
  if (aAb === "punk-rock" && isSnd) c.pw *= 1.3;
  if (aAb === "reckless" && (mv.recoil || AB_RECOIL_NAMES[mv.name])) c.pw *= 1.2;
  if (aAb === "sand-force" && w === "sand" && (effType === "rock" || effType === "ground" || effType === "steel")) c.pw *= 1.3;
  if (aAb === "water-bubble" && effType === "water") c.pw *= 2;
  if ((aAb === "steelworker" || aAb === "steely-spirit") && effType === "steel") c.pw *= 1.5;
  if (aAb === "transistor" && effType === "elec") c.pw *= 1.3;
  if (aAb === "rocky-payload" && effType === "rock") c.pw *= 1.5;
  if (aAb === "dragons-maw" && effType === "dragon") c.pw *= 1.5;
  if (aAb === "tinted-lens" && c.e < 1) c.mult2 *= 2;
  if (aAb === "sniper") c.critMul = 2.25;
  if (aAb === "super-luck") c.critRate += 0.08;
  if (aAb === "merciless" && dSt === "poison") c.forceCrit = true;
  if (aAb === "infiltrator") c.ignoreScreens = true;
  if (aAb === "parental-bond" && c.hits === 1) c.mult2 *= 1.25;
  if (aAb === "supreme-overlord") { var dCnt = _deadTeamCount(c.atkIsSelf); if (dCnt > 0) c.mult2 *= (1 + 0.1 * Math.min(5, dCnt)); }
  if (aAb === "sword-of-ruin" && c.defUsesPhys) c.defVal *= 0.75;
  if (aAb === "beads-of-ruin" && !c.defUsesPhys) c.defVal *= 0.75;
  if (aAb === "unaware") c.dstag = 1;
  if (dAb === "unaware") c.stag = 1;
  if (aAb === "skill-link" && c.maxHits > 1) c.hits = c.maxHits;
  if (dAb === "marvel-scale" && dSt && c.defUsesPhys) c.defVal *= 1.5;
  if ((dAb === "fur-coat" && c.defUsesPhys) || (dAb === "ice-scales" && !c.defUsesPhys)) c.mult2 *= 0.5;
  if (dAb === "fluffy") { if (isContact) c.mult2 *= 0.5; if (effType === "fire") c.mult2 *= 2; }
  if ((dAb === "thick-fat" && (effType === "fire" || effType === "ice")) || ((dAb === "heatproof" || dAb === "water-bubble") && effType === "fire") || (dAb === "purifying-salt" && effType === "ghost") || (dAb === "punk-rock" && isSnd)) c.mult2 *= 0.5;
  if (dAb === "dry-skin" && effType === "fire") c.mult2 *= 1.25;
  if ((dAb === "filter" || dAb === "solid-rock" || dAb === "prism-armor") && c.e >= 2) c.mult2 *= 0.75;
  if ((dAb === "multiscale" || dAb === "shadow-shield") && defCur >= defMax) c.mult2 *= 0.5;
  if (dAb === "battle-armor" || dAb === "shell-armor") c.noCrit = true;
}
function abBeforeHitDmg(mv, atkF, defF, hd1, curDefHp, tgtMax, lines) {
  if (hd1 <= 0) return 0;
  var dAb = defAb(defF, atkF);
  if (dAb === "disguise" && !vsGet(defF, "disguiseBroken")) {
    vsSet(defF, "disguiseBroken", 1);
    var chip = Math.max(1, Math.floor(tgtMax / 8));
    abLog(lines, defF, dAb, "画皮替它挡下了攻击！（损失 " + chip + " HP）");
    return Math.min(curDefHp, chip);
  }
  if (dAb === "ice-face" && mv && mv.cat === "物理" && !vsGet(defF, "iceBroken")) {
    vsSet(defF, "iceBroken", 1); abLog(lines, defF, dAb, "冰面挡下了这次物理攻击！"); return 0;
  }
  if (dAb === "sturdy" && curDefHp >= tgtMax && hd1 >= curDefHp) {
    abLog(lines, defF, dAb, "撑住了致命一击，留下 1 HP！"); return Math.max(0, curDefHp - 1);
  }
  return hd1;
}
function abAfterHit(mv, atkF, defF, dealt, effType, crit, atkIsSelf, tgtDown, prevDefHp, lines) {
  var aAb = activeAb(atkF), dAb = activeAb(defF), isContact = _isContactMove(mv, atkF);
  var defMax = maxHpOf(defF), atkMax = maxHpOf(atkF), defCur = atkIsSelf ? (B ? B.ehp : 0) : selfHp();
  if (dealt > 0 && isContact) {
    if ((dAb === "rough-skin" || dAb === "iron-barbs") && !abBlocksIndirectDmg(atkF)) abLog(lines, defF, dAb, "反伤了 " + hurtFighter(atkF, Math.max(1, Math.floor(atkMax / 8)), atkIsSelf) + " HP！");
    if (dAb === "static" && Math.random() < 0.3 && setStatus(atkF, "para", defF)) abLog(lines, defF, dAb, "让对手麻痹了！");
    if (dAb === "flame-body" && Math.random() < 0.3 && setStatus(atkF, "burn", defF)) abLog(lines, defF, dAb, "让对手灼伤了！");
    if (dAb === "poison-point" && Math.random() < 0.3 && setStatus(atkF, "poison", defF)) abLog(lines, defF, dAb, "让对手中毒了！");
    if (dAb === "effect-spore" && Math.random() < 0.3) { var ek = ["sleep","para","poison"][ri(0, 2)]; if (setStatus(atkF, ek, defF)) abLog(lines, defF, dAb, "让对手陷入" + STATUS_NAME[ek] + "！"); }
    if (dAb === "cute-charm" && Math.random() < 0.3 && !vsGet(atkF, "confusion")) { vsSet(atkF, "confusion", ri(2, 4)); abLog(lines, defF, dAb, "让对手着迷混乱了！"); }
    if (dAb === "gooey" || dAb === "tangling-hair") abLog(lines, defF, dAb, addStage(atkF, "spd", -1, true, lines));
    if (dAb === "cursed-body" && mv && Math.random() < 0.3) { vsSet(atkF, "disable", { mid:mv.name, t:4 }); abLog(lines, defF, dAb, "封住了「" + mv.name + "」！"); }
    if ((dAb === "mummy" || dAb === "lingering-aroma") && aAb && aAb !== dAb) { vsSet(atkF, "abOver", dAb); abLog(lines, defF, dAb, "传染给了对手！"); }
    if ((aAb === "poison-touch" || aAb === "toxic-chain") && !tgtDown && Math.random() < 0.3 && setStatus(defF, "poison", atkF)) abLog(lines, atkF, aAb, "让对手中毒了！");
    if (aAb === "stench" && !tgtDown && Math.random() < 0.1 && !abFlinchImmune(defF)) { vsSet(defF, "flinch", true); abLog(lines, atkF, aAb, "吓得对手畏缩了！"); }
    if (tgtDown && dAb === "aftermath" && activeAb(atkF) !== "damp" && !abBlocksIndirectDmg(atkF)) abLog(lines, defF, dAb, "爆裂反伤了 " + hurtFighter(atkF, Math.max(1, Math.floor(atkMax / 4)), atkIsSelf) + " HP！");
  }
  if (dealt > 0 && !tgtDown) {
    if (dAb === "weak-armor" && mv.cat === "物理") abLog(lines, defF, dAb, addStage(defF, "def", -1, false, lines) + "；" + addStage(defF, "spd", 2, false, lines));
    if (dAb === "stamina") abLog(lines, defF, dAb, addStage(defF, "def", 1, false, lines));
    if (dAb === "justified" && effType === "dark") abLog(lines, defF, dAb, addStage(defF, "atk", 1, false, lines));
    if (dAb === "rattled" && (effType === "bug" || effType === "ghost" || effType === "dark")) abLog(lines, defF, dAb, addStage(defF, "spd", 1, false, lines));
    if (dAb === "steam-engine" && (effType === "fire" || effType === "water")) abLog(lines, defF, dAb, addStage(defF, "spd", 6, false, lines));
    if (dAb === "water-compaction" && effType === "water") abLog(lines, defF, dAb, addStage(defF, "def", 2, false, lines));
    if (dAb === "thermal-exchange" && effType === "fire") abLog(lines, defF, dAb, addStage(defF, "atk", 1, false, lines));
    if (dAb === "berserk" && prevDefHp * 2 > defMax && defCur * 2 <= defMax) abLog(lines, defF, dAb, addStage(defF, "spa", 1, false, lines));
    if (dAb === "anger-point" && crit) abLog(lines, defF, dAb, addStage(defF, "atk", 6, false, lines));
    if (dAb === "seed-sower") { fldSetTerrain("grass", 5); abLog(lines, defF, dAb, "铺开了青草场地！"); }
    if (dAb === "sand-spit") { fldSetWeather("sand", 5); abLog(lines, defF, dAb, "卷起了沙暴！"); }
  }
  if (tgtDown && dealt > 0 && dAb === "innards-out" && !abBlocksIndirectDmg(atkF)) { hurtFighter(atkF, dealt, atkIsSelf); abLog(lines, defF, dAb, "反弹了 " + dealt + " 点伤害！"); }
  if (tgtDown && !_isFaintedSide(atkF)) {
    if (aAb === "moxie" || aAb === "chilling-neigh") abLog(lines, atkF, aAb, addStage(atkF, "atk", 1, false, lines));
    if (aAb === "soul-heart" || aAb === "grim-neigh") abLog(lines, atkF, aAb, addStage(atkF, "spa", 1, false, lines));
    if (aAb === "beast-boost") {
      var sp = byId(atkF.sp), ps = [["atk",statOf(sp,"a")],["def",statOf(sp,"d")],["spa",statOf(sp,"spa")],["spDef",statOf(sp,"spd")],["spd",statOf(sp,"s")]];
      ps.sort(function (x, y) { return y[1] - x[1]; });
      abLog(lines, atkF, aAb, addStage(atkF, ps[0][0], 1, false, lines));
    }
  }
}
function abBlocksRecoil(atkF) { var ab = activeAb(atkF); return ab === "rock-head" || ab === "magic-guard"; }
function abBlocksIndirectDmg(pet) { return activeAb(pet) === "magic-guard"; }
function abBlocksWeatherDmg(pet) { var ab = activeAb(pet); return ab === "overcoat" || ab === "magic-guard" || ab === "sand-veil" || ab === "sand-rush" || ab === "sand-force" || ab === "snow-cloak" || ab === "ice-body" || ab === "slush-rush"; }
function abDrainReverse(defF) { return activeAb(defF) === "liquid-ooze"; }
function abPoisonHeal(pet) { return activeAb(pet) === "poison-heal"; }
function abSecChanceMul(atkF, defF) { return defAb(defF, atkF) === "shield-dust" ? 0 : (activeAb(atkF) === "serene-grace" ? 2 : 1); }
function abStatusImmune(pet, sk) {
  var ab = activeAb(pet); if (!ab) return false;
  if (ab === "purifying-salt" || ab === "comatose" || (ab === "leaf-guard" && abWeatherActive() === "sun")) return true;
  if (sk === "poison" && (ab === "immunity" || ab === "pastel-veil")) return true;
  if (sk === "burn" && (ab === "water-veil" || ab === "water-bubble" || ab === "thermal-exchange")) return true;
  if (sk === "para" && ab === "limber") return true;
  if (sk === "sleep" && (ab === "insomnia" || ab === "vital-spirit" || ab === "sweet-veil")) return true;
  return sk === "freeze" && ab === "magma-armor";
}
function abFlinchImmune(pet) { var ab = activeAb(pet); return ab === "inner-focus" || ab === "shield-dust" || ab === "own-tempo"; }
function abTauntImmune(pet) { var ab = activeAb(pet); return ab === "oblivious" || ab === "aroma-veil"; }
function abOnStatusApplied(victim, source, statusKey, lines) {
  if (!victim || !source || victim === source) return;
  if (activeAb(victim) === "synchronize" && (statusKey === "burn" || statusKey === "para" || statusKey === "poison")) {
    if (setStatus(source, statusKey)) abLog(lines, victim, "synchronize", "同步传染了" + STATUS_NAME[statusKey] + "！");
  }
}
var _abStageGuard = false;
function abStageDelta(pet, k, delta, isEnemySource) {
  var ab = activeAb(pet); if (!ab) return { delta:delta, blocked:false, reason:"" };
  var d = (ab === "contrary") ? -delta : ((ab === "simple") ? delta * 2 : delta);
  if (d < 0 && isEnemySource) {
    if (ab === "clear-body" || ab === "white-smoke" || ab === "full-metal-body") return { delta:0, blocked:true, reason:abName(ab) + "阻止了能力下降！" };
    if ((ab === "hyper-cutter" && k === "atk") || (ab === "big-pecks" && k === "def") || ((ab === "keen-eye" || ab === "illuminate") && k === "hit")) return { delta:0, blocked:true, reason:abName(ab) + "阻止了能力下降！" };
  }
  return { delta:d, blocked:false, reason:"" };
}
function abAfterStageDrop(pet, delta, isEnemySource, lines) {
  if (_abStageGuard || !isEnemySource || delta >= 0) return;
  var ab = activeAb(pet); if (ab !== "defiant" && ab !== "competitive") return;
  _abStageGuard = true;
  try { abLog(lines, pet, ab, addStage(pet, ab === "defiant" ? "atk" : "spa", 2, false, lines)); } finally { _abStageGuard = false; }
}
function abCheckTruant(pet, lines) {
  if (activeAb(pet) !== "truant") return true;
  if (vsGet(pet, "truantRest")) { vsClear(pet, "truantRest"); abLog(lines, pet, "truant", "正在偷懒打哈欠！"); return false; }
  vsSet(pet, "truantRest", 1); return true;
}
function abOnTurnEnd(pet, foe, isSelf, lines) {
  var cur = isSelf ? selfHp() : (B ? B.ehp : 0); if (!pet || cur <= 0) return;
  var ab = activeAb(pet), mx = maxHpOf(pet), w = abWeatherActive();
  if (vsGet(pet, "slowStart") > 0) {
    var ss = vsGet(pet, "slowStart") - 1;
    if (ss <= 0) { vsClear(pet, "slowStart"); abLog(lines, pet, "slow-start", "终于找回状态了！"); } else vsSet(pet, "slowStart", ss);
  }
  if (ab === "speed-boost" && (vsGet(pet, "turnsOut") || 0) >= 0) abLog(lines, pet, ab, addStage(pet, "spd", 1, false, lines));
  if (ab === "shed-skin" && pet.st && pet.st.status && Math.random() < 0.33) { var sOld = STATUS_NAME[pet.st.status.k]; pet.st.status = null; abLog(lines, pet, ab, "蜕去旧皮，治好了" + sOld + "！"); }
  if (ab === "hydration" && w === "rain" && pet.st && pet.st.status) { pet.st.status = null; abLog(lines, pet, ab, "雨水洗净了异常状态！"); }
  if (ab === "rain-dish" && w === "rain" && cur < mx && !healBlocked(pet)) abLog(lines, pet, ab, "雨水中回复了 " + healFighter(pet, Math.max(1, Math.floor(mx / 16)), isSelf) + " HP！");
  if (ab === "ice-body" && (w === "snow" || w === "hail") && cur < mx && !healBlocked(pet)) abLog(lines, pet, ab, "冰雪中回复了 " + healFighter(pet, Math.max(1, Math.floor(mx / 16)), isSelf) + " HP！");
  if (ab === "dry-skin") {
    if (w === "rain" && cur < mx && !healBlocked(pet)) abLog(lines, pet, ab, "雨水中回复了 " + healFighter(pet, Math.max(1, Math.floor(mx / 8)), isSelf) + " HP！");
    else if (w === "sun" && !abBlocksIndirectDmg(pet)) abLog(lines, pet, ab, "烈日晒伤了 " + hurtFighter(pet, Math.max(1, Math.floor(mx / 8)), isSelf) + " HP！");
  }
  if (ab === "solar-power" && w === "sun" && !abBlocksIndirectDmg(pet)) abLog(lines, pet, ab, "烈日消耗了 " + hurtFighter(pet, Math.max(1, Math.floor(mx / 8)), isSelf) + " HP！");
  if (ab === "bad-dreams" && foe && foe.st && foe.st.status && foe.st.status.k === "sleep" && !abBlocksIndirectDmg(foe) && ((!isSelf ? selfHp() : (B ? B.ehp : 0)) > 0)) {
    abLog(lines, pet, ab, "折磨沉睡对手损失 " + hurtFighter(foe, Math.max(1, Math.floor(maxHpOf(foe) / 8)), !isSelf) + " HP！");
  }
  if (ab === "moody") {
    var mKeys = ["atk","def","spa","spDef","spd"], upK = mKeys[ri(0, mKeys.length - 1)];
    var dnPool = mKeys.filter(function (x) { return x !== upK; });
    abLog(lines, pet, ab, addStage(pet, upK, 2, false, lines) + "；" + addStage(pet, dnPool[ri(0, dnPool.length - 1)], -1, false, lines));
  }
}

/* ── 4. 地图遭遇与战后捡拾 ── */
function abEncRateMul() {
  var p = (typeof selfPet === "function") ? selfPet() : null; if (!p || p.hp <= 0) return 1;
  var ab = p.ability;
  if (ab === "intimidate" || ab === "keen-eye" || ab === "stench" || ab === "white-smoke" || ab === "quick-feet") return 0.8;
  return (ab === "illuminate" || ab === "arena-trap" || ab === "swarm" || ab === "no-guard") ? 1.25 : 1;
}
function abRollWildMod(e) {
  var p = (e && e.sp && typeof selfPet === "function") ? selfPet() : null; if (!p || p.hp <= 0) return e;
  if (p.ability === "synchronize" && p.trait && TRAITS[p.trait] && Math.random() < 0.5) e.trait = p.trait;
  if (p.ability === "cute-charm" && (p.sex === "M" || p.sex === "F") && !isDitto(e.sp.id) && !FEMALE_ONLY_SP[e.sp.id] && !MALE_ONLY_SP[e.sp.id] && Math.random() < 0.66) e.sex = (p.sex === "M") ? "F" : "M";
  if (p.ability === "compound-eyes" && !e.shiny && Math.random() < SHINY_RATE * 0.25) { e.shiny = 1; markShinyDex(e.sp.id); }
  return e;
}
function abAfterBattleWin() {
  if (typeof S === "undefined" || !S || !S.party) return;
  var got = [];
  for (var i = 0; i < S.party.length; i++) {
    var p = S.party[i]; if (!p || p.hp <= 0 || p.ability !== "pickup" || Math.random() >= 0.12) continue;
    var r = Math.random();
    if (r < 0.40) { S.coins = (S.coins || 0) + 35; got.push("🪙×35"); }
    else if (r < 0.70) { S.balls[0] = (S.balls[0] || 0) + 1; got.push("⚪标准球"); }
    else if (r < 0.90) { S.balls[1] = (S.balls[1] || 0) + 1; got.push("🔵加强球"); }
    else { S.items = S.items || {}; S.items.exp_s = (S.items.exp_s || 0) + 1; got.push("🍡小经验糖"); }
  }
  if (got.length) toast("🎁 捡拾获得：" + got.join("、"));
}
