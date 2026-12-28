"use strict";
/* 多地区剧情与支线任务引擎（v1.7.2 · 数据驱动 STORY_REGIONS） */
var _storyAnchorMap = null, _storyAnchorMapRef = null, _storyAnchorWorld = "";
var _storyDismissed = {}, _storyDlg = null, _storyTab = "main", _storyViewWorld = null, _storyNotified = {}, _storyVer = 1;
var SHOWCASE_ABS = { intimidate:1, drizzle:1, drought:1, "sand-stream":1, "snow-warning":1, "electric-surge":1, "grassy-surge":1, "misty-surge":1, "psychic-surge":1, "orichalcum-pulse":1, "hadron-engine":1 };

function storyRegionKeys() {
  var src = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
  var order = (typeof WORLD_KEYS !== "undefined" && WORLD_KEYS) ? WORLD_KEYS : Object.keys(src);
  return order.filter(function (k) { return !!src[k]; });
}
function storyReg(wk) {
  var src = (typeof STORY_REGIONS !== "undefined" && STORY_REGIONS) ? STORY_REGIONS : {};
  return src[wk || curWorldKey()] || null;
}
function _storyBadgeCount(saveObj, wk) {
  var c = 0, bs = (saveObj && Array.isArray(saveObj.badges)) ? saveObj.badges : [];
  bs.forEach(function (b) {
    if (typeof b !== "string") return;
    if (b.indexOf(wk + ":") === 0 || (wk === "kanto" && b.indexOf(":") < 0)) c++;
  });
  return c;
}

/* ── 1. 存档与状态初始化 ── */
function ensureStoryState(saveObj) {
  if (!saveObj || typeof saveObj !== "object") return;
  if (!saveObj.story || typeof saveObj.story !== "object") saveObj.story = {};
  var st = saveObj.story;
  st.mainDone = (st.mainDone && typeof st.mainDone === "object") ? st.mainDone : {};
  st.sideDone = (st.sideDone && typeof st.sideDone === "object") ? st.sideDone : {};
  st.birds = (st.birds && typeof st.birds === "object") ? st.birds : {};
  st.flags = (st.flags && typeof st.flags === "object") ? st.flags : {};
  st.eggsHatched = Math.max(0, Number(st.eggsHatched || 0));
  storyRegionKeys().forEach(function (wk) {
    var reg = storyReg(wk);
    if (reg && reg.firstMain && _storyBadgeCount(saveObj, wk) >= 1 && !st.mainDone[reg.firstMain]) {
      st.mainDone[reg.firstMain] = 1;
    }
  });
  return st;
}
function storyState() { return ensureStoryState(S); }
function storyMapVer() { return _storyVer; }
function _bumpStoryVer() { _storyVer++; }

/* ── 2. 陆路可达锚点解析 ── */
function _storyBadTile(v) {
  return v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE ||
         v === T.WATERFALL || v === T.WATER || v === T.DEEP || v === T.HOSP || v === T.GYM ||
         v === T.LEAGUE || v === T.BLACKMARKET || v === T.SIGN;
}
function _findStoryTown(region) {
  for (var i = 0; i < (TOWNS || []).length; i++) if (TOWNS[i].region === region) return TOWNS[i];
  return null;
}
function _storyAreaCenter(areaId, fallbackX, fallbackY) {
  var list = (areaId && typeof KANTO_AREAS !== "undefined") ? KANTO_AREAS : [];
  for (var i = 0; i < list.length; i++) {
    var a = list[i];
    if (a.id !== areaId || !a.shapes || !a.shapes.length) continue;
    var sh = a.shapes[0];
    if (sh.oval) return { x: Math.round(sh.oval[0] * MW), y: Math.round(sh.oval[1] * MH) };
    if (sh.rect) return { x: Math.round((sh.rect[0] + sh.rect[2]) * 0.5 * MW), y: Math.round((sh.rect[1] + sh.rect[3]) * 0.5 * MH) };
  }
  return { x: fallbackX, y: fallbackY };
}
function _computeStoryReach() {
  var reach = new Uint8Array(MW * MH), spX = (SPAWN_TOWN && SPAWN_TOWN.x) || MAP_CX, spY = (SPAWN_TOWN && SPAWN_TOWN.y) || MAP_CY;
  if (!map || !map.length) return reach;
  var q = new Int32Array(MW * MH), qh = 0, qt = 0, s0 = spY * MW + spX;
  var blk = function (v) { return v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE || v === T.WATERFALL; };
  if (spX >= 0 && spX < MW && spY >= 0 && spY < MH && !blk(map[s0])) {
    reach[s0] = 1; q[qt++] = s0;
    while (qh < qt) {
      var c = q[qh++], cx = c % MW, cy = (c - cx) / MW;
      if (cx + 1 < MW && !reach[c + 1] && !blk(map[c + 1])) { reach[c + 1] = 1; q[qt++] = c + 1; }
      if (cx - 1 >= 0 && !reach[c - 1] && !blk(map[c - 1])) { reach[c - 1] = 1; q[qt++] = c - 1; }
      if (cy + 1 < MH && !reach[c + MW] && !blk(map[c + MW])) { reach[c + MW] = 1; q[qt++] = c + MW; }
      if (cy - 1 >= 0 && !reach[c - MW] && !blk(map[c - MW])) { reach[c - MW] = 1; q[qt++] = c - MW; }
    }
  }
  return reach;
}
function findWalkableStoryTile(tx, ty, maxR, usedSet, reach) {
  var cx = clamp(Math.round(tx), 2, MW - 3), cy = clamp(Math.round(ty), 2, MH - 3);
  var ok = function (x, y) {
    if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) return false;
    var k = x + "," + y;
    if (usedSet && usedSet[k]) return false;
    var i = y * MW + x;
    if (_storyBadTile(map[i])) return false;
    if (reach && !reach[i]) return false;
    return true;
  };
  if (ok(cx, cy)) return { x: cx, y: cy };
  var lim = maxR || 24;
  for (var r = 1; r <= lim; r++) {
    for (var dx = -r; dx <= r; dx++) {
      var y1 = cy - r, y2 = cy + r;
      if (ok(cx + dx, y1)) return { x: cx + dx, y: y1 };
      if (ok(cx + dx, y2)) return { x: cx + dx, y: y2 };
    }
    for (var dy = -r + 1; dy <= r - 1; dy++) {
      var x1 = cx - r, x2 = cx + r;
      if (ok(x1, cy + dy)) return { x: x1, y: cy + dy };
      if (ok(x2, cy + dy)) return { x: x2, y: cy + dy };
    }
  }
  return { x: cx, y: cy };
}
function resolveRegionAnchors(wk) {
  var key = wk || curWorldKey(), reg = storyReg(key);
  if (!reg || !map || !map.length || curWorldKey() !== key) return {};
  if (_storyAnchorMap && _storyAnchorMapRef === map && _storyAnchorWorld === key) return _storyAnchorMap;
  var reach = _computeStoryReach(), used = {}, out = {};
  var put = function (ak, x, y, maxR) {
    var pt = findWalkableStoryTile(x, y, maxR || 26, used, reach);
    used[pt.x + "," + pt.y] = 1;
    out[ak] = pt;
  };
  var spX = (SPAWN && SPAWN.x) || MAP_CX, spY = (SPAWN && SPAWN.y) || MAP_CY;
  if (reg.spawnAnchor) put(reg.spawnAnchor, spX, spY - 4, 14);
  var offs = reg.townOffsets || {};
  ["desert", "forest", "flower", "plain", "mine", "ocean", "snow", "volcano"].forEach(function (rn) {
    var tw = _findStoryTown(rn), of = offs[rn] || [-5, 2];
    put("town:" + rn, (tw ? tw.x : MAP_CX) + of[0], (tw ? tw.y : MAP_CY) + of[1], 24);
  });
  if (BLACKMARKET_POS) put("blackmarket", BLACKMARKET_POS.x + 1, BLACKMARKET_POS.y + 4, 18);
  else put("blackmarket", Math.round(MW * 0.72), Math.round(MH * 0.56), 30);
  if (LEAGUE_POS) put("league_front", LEAGUE_POS.x, LEAGUE_POS.y + 5, 22);
  else put("league_front", Math.round(MW * 0.12), Math.round(MH * 0.18), 30);
  (reg.extraAnchors || []).forEach(function (ea) {
    var fx = Math.round(MW * (ea.fx || 0.5)), fy = Math.round(MH * (ea.fy || 0.5));
    var ctr = ea.area ? _storyAreaCenter(ea.area, fx, fy) : { x: fx, y: fy };
    put(ea.key, ctr.x + (ea.ox || 0), ctr.y + (ea.oy || 0), ea.r || 28);
  });
  _storyAnchorMap = out; _storyAnchorMapRef = map; _storyAnchorWorld = key;
  return out;
}
function resolveKantoAnchors() { return resolveRegionAnchors("kanto"); }

/* ── 3. 条件判定与活跃事件点 ── */
function _storyDexCount() {
  var c = 0;
  if (S && S.discovered) Object.keys(S.discovered).forEach(function (k) { if (S.discovered[k]) c++; });
  return c;
}
function isStoryUnlocked(q, wk) {
  if (!S || !q) return false;
  var key = wk || _regionOfQuestId(q.id) || curWorldKey();
  var st = storyState(), bc = badgeCount(key);
  if (q.needMain && !st.mainDone[q.needMain]) return false;
  if (q.needBadges && bc < q.needBadges) return false;
  if (q.needChamp && !isWorldChamp(q.needChamp)) return false;
  if (q.needDex && _storyDexCount() < q.needDex) return false;
  if (q.needOr) {
    var ok = false, o = q.needOr;
    if (o.mainDone && st.mainDone[o.mainDone]) ok = true;
    if (o.fogPct && typeof fogExploredPct === "function" && fogExploredPct(key) >= o.fogPct) ok = true;
    if (o.dex && _storyDexCount() >= o.dex) ok = true;
    if (o.badges && bc >= o.badges) ok = true;
    if (!ok) return false;
  }
  return true;
}
function _regionOfQuestId(id) {
  var keys = storyRegionKeys();
  for (var i = 0; i < keys.length; i++) {
    var r = storyReg(keys[i]);
    if (r.main.some(function (q) { return q.id === id; }) || r.side.some(function (q) { return q.id === id; }) || (r.trio || []).some(function (t) { return t.id === id; })) return keys[i];
  }
  return null;
}
function currentMainQuest(wk) {
  var reg = storyReg(wk) || storyReg("kanto");
  if (!reg) return null;
  var st = storyState();
  for (var i = 0; i < reg.main.length; i++) {
    if (!st.mainDone[reg.main[i].id]) return reg.main[i];
  }
  return null;
}
function _findTradeCandidate(needIds) {
  var all = (S.party || []).concat(S.box || []);
  for (var i = 0; i < all.length; i++) {
    var p = all[i];
    if (!p || needIds.indexOf(p.sp) < 0) continue;
    if (S.party.indexOf(p) >= 0 && typeof canLeaveParty === "function") {
      if (!canLeaveParty(p, { sp: "pk-133", hp: 10 }).ok) continue;
    }
    return p;
  }
  return null;
}
function _hasShowcasePet(q) {
  var all = (S.party || []).concat(S.box || []);
  for (var i = 0; i < all.length; i++) {
    var p = all[i]; if (!p) continue;
    if (q && q.kind === "showcase_region") {
      if (p.shiny) return p;
      var rg = q.idRange || [1, 9999], minLv = q.minLv || 1;
      if (typeof p.sp === "string" && p.sp.indexOf("pk-") === 0) {
        var n = parseInt(p.sp.slice(3), 10);
        if (n >= rg[0] && n <= rg[1] && (p.lv || 1) >= minLv) return p;
      }
      continue;
    }
    if (typeof abIsHidden === "function" && abIsHidden(p)) return p;
    if (p.ability && SHOWCASE_ABS[p.ability]) return p;
  }
  return null;
}
function _hasEggPetOrHatched() {
  if (storyState().eggsHatched >= 1) return true;
  return (S.party || []).concat(S.box || []).some(function (p) { return !!(p && p.eggMove); });
}
function isSideReady(q, wk) {
  if (!q || storyState().sideDone[q.id]) return false;
  if (!isStoryUnlocked(q, wk)) return false;
  if (q.kind === "trade") return !!_findTradeCandidate(q.needSpecies);
  if (q.kind === "showcase" || q.kind === "showcase_region") return !!_hasShowcasePet(q);
  if (q.kind === "hatch") return _hasEggPetOrHatched();
  return true;
}
function activeStoryMapEvents() {
  var wk = curWorldKey(), reg = storyReg(wk);
  if (!S || !reg || !map || !map.length) return [];
  var st = storyState(), anchors = resolveRegionAnchors(wk), out = [];
  var cm = currentMainQuest(wk);
  if (cm && isStoryUnlocked(cm, wk) && anchors[cm.anchor]) {
    var pt = anchors[cm.anchor];
    out.push({ id: cm.id, isMain: true, q: cm, x: pt.x, y: pt.y, ico: cm.ico, badge: cm.badge, name: cm.name, col: "#f59e0b" });
  }
  reg.side.forEach(function (sq) {
    if (st.sideDone[sq.id] || !isStoryUnlocked(sq, wk)) return;
    if (sq.kind === "birds") {
      (reg.trio || []).forEach(function (b) {
        if (st.birds[b.id] || !anchors[b.anchor]) return;
        var bp = anchors[b.anchor];
        out.push({ id: b.id, parentId: sq.id, isMain: false, isBird: true, q: sq, bird: b, x: bp.x, y: bp.y, ico: b.ico, badge: b.badge, name: b.name, col: "#38bdf8" });
      });
    } else if (anchors[sq.anchor]) {
      var sp2 = anchors[sq.anchor];
      var col = sq.kind === "wild" ? "#f472b6" : (sq.kind === "battle" ? "#fb7185" : "#34d399");
      out.push({ id: sq.id, isMain: false, q: sq, x: sp2.x, y: sp2.y, ico: sq.ico, badge: sq.badge, name: sq.name, col: col });
    }
  });
  return out;
}
function findStoryEventById(id) {
  var list = activeStoryMapEvents();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function checkStoryEventAt(nx, ny) {
  if (!S || B || !storyReg(curWorldKey())) return false;
  var list = activeStoryMapEvents();
  for (var i = 0; i < list.length; i++) {
    var ev = list[i], d = Math.abs(ev.x - nx) + Math.abs(ev.y - ny);
    if (d >= 3 && _storyDismissed[ev.id]) delete _storyDismissed[ev.id];
    if (d <= 1 && !_storyDismissed[ev.id]) {
      stopMoveRepeat(); openStoryDialog(ev); return true;
    }
  }
  return false;
}
function tryInteractNearbyStory() {
  if (!S || B || !S.pos || !storyReg(curWorldKey())) return false;
  var list = activeStoryMapEvents();
  for (var i = 0; i < list.length; i++) {
    var ev = list[i];
    if (Math.hypot(ev.x - S.pos.x, ev.y - S.pos.y) <= 1.8) {
      delete _storyDismissed[ev.id]; openStoryDialog(ev); return true;
    }
  }
  return false;
}
function checkStoryAutoNotices() {
  if (!S) return;
  var wk = curWorldKey(), reg = storyReg(wk) || storyReg("kanto");
  if (reg) {
    var cm = currentMainQuest(reg.key);
    if (cm && isStoryUnlocked(cm, reg.key) && !_storyNotified[cm.id] && !storyState().mainDone[cm.id]) {
      _storyNotified[cm.id] = 1;
      if (cm.id !== reg.firstMain) toast("📜 新主线解锁：" + cm.name);
    }
  }
  updateStoryHudBadge();
}
function updateStoryHudBadge() {
  var btn = $("btn-quest"); if (!btn || !S) return;
  var reg = storyReg(curWorldKey()) || storyReg("kanto");
  var alertOn = false;
  if (reg) {
    var cm = currentMainQuest(reg.key);
    var hasMain = !!(cm && isStoryUnlocked(cm, reg.key));
    var hasSide = reg.side.some(function (sq) { return !storyState().sideDone[sq.id] && sq.kind !== "birds" && isSideReady(sq, reg.key); });
    alertOn = hasMain || hasSide;
  }
  btn.textContent = alertOn ? "📜 任务 !" : "📜 任务";
  btn.classList.toggle("has-alert", alertOn);
}

/* ── 4. 奖励、队伍构建、对白与战斗结算 ── */
function _pickRivalStarter(stage, wk) {
  var reg = storyReg(wk) || storyReg("kanto");
  var rs = (reg && reg.rivalStarters) ? reg.rivalStarters : { grass: ["pk-004", "pk-006"], water: ["pk-001", "pk-003"], other: ["pk-007", "pk-009"] };
  var first = (S && S.party && S.party[0]) ? byId(S.party[0].sp) : null;
  var t = first ? first.type : "fire";
  var pair = t === "grass" ? rs.grass : (t === "water" ? rs.water : rs.other);
  return pair[stage === 2 ? 1 : 0];
}
function _pickLuoStarterGift() {
  var has = function (id) { return (S.party || []).concat(S.box || []).some(function (p) { return p.sp === id; }); };
  var cands = ["kz-004", "kz-007", "kz-001"];
  for (var i = 0; i < cands.length; i++) if (!has(cands[i])) return cands[i];
  return "kz-004";
}
function _mkStoryFoe(spId, lv, owner, opts) {
  opts = opts || {};
  var sp = byId(spId); if (!sp) return null;
  var f = initFighter(sp, lv, null, owner);
  f.hp = maxHpOf(f); f.exp = 0;
  if (opts.shadow) f.shadow = 1;
  if (opts.ability) { f.ability = opts.ability; f.abSlot = opts.abSlot !== undefined ? opts.abSlot : 0; }
  if (S && S.discovered) S.discovered[sp.id] = 1;
  return f;
}
function _buildStoryTeam(kind, owner, wk) {
  var reg = null;
  if (wk && storyReg(wk) && storyReg(wk).teams[kind]) reg = storyReg(wk);
  else storyRegionKeys().forEach(function (k) { if (!reg && storyReg(k).teams[kind]) reg = storyReg(k); });
  if (!reg) return [];
  var def = reg.teams[kind], top = Math.max(8, topPartyLv());
  var baseLv = def.lvClamp ? clamp(top + def.lvClamp[0], def.lvClamp[1], def.lvClamp[2]) : top;
  var team = [];
  (def.mons || []).forEach(function (m) {
    var spId = m.rivalStarter ? _pickRivalStarter(m.rivalStarter, reg.key) : m.sp;
    var lv = m.lv !== undefined ? m.lv : (baseLv + (m.lvOff || 0));
    var f = _mkStoryFoe(spId, clamp(lv, 5, 100), owner, m);
    if (f) team.push(f);
  });
  return team;
}
function _giveStoryPet(spec) {
  var sp = byId(spec.sp); if (!sp) return "";
  var pet = newPet(sp.id);
  pet.lv = spec.lv || 18;
  if (spec.ha || spec.abSlot === 2) {
    var pool = speciesAbPool(sp.id);
    if (pool.h) { pet.ability = pool.h; pet.abSlot = 2; }
  }
  if (spec.ability) { pet.ability = spec.ability; pet.abSlot = spec.abSlot !== undefined ? spec.abSlot : 0; }
  pet.hp = maxHpOf(pet); ensureMoves(pet);
  S.discovered[sp.id] = 1;
  var toBox = (typeof awardAdoptedPet === "function") ? awardAdoptedPet(pet) : (S.party.length < PARTY_MAX ? (S.party.push(pet), false) : (putPetInHome(pet), true));
  return sp.name + (abIsHidden(pet) ? "(梦特)" : "") + (toBox ? "[家园]" : "[入队]");
}
function grantStoryReward(rw) {
  if (!S || !rw) return "";
  var parts = [];
  if (rw.coins) { S.coins = (S.coins || 0) + rw.coins; parts.push("🪙" + rw.coins); }
  if (rw.tokens) { S.tokens = (S.tokens || 0) + rw.tokens; parts.push("🎟️" + rw.tokens); }
  if (rw.balls) {
    S.balls = padBalls(S.balls);
    Object.keys(rw.balls).forEach(function (bi) {
      var n = rw.balls[bi], b = BALLS[Number(bi)];
      if (b && n > 0) { S.balls[bi] = (S.balls[bi] || 0) + n; parts.push(b.emoji + b.name + "×" + n); }
    });
  }
  if (rw.items) {
    S.items = S.items || {};
    Object.keys(rw.items).forEach(function (ik) {
      var n = rw.items[ik], d = itemDef(ik);
      if (n > 0) { S.items[ik] = (S.items[ik] || 0) + n; parts.push((d ? d.ico + d.name : ik) + "×" + n); }
    });
  }
  if (rw.held) {
    S.held = S.held || {};
    Object.keys(rw.held).forEach(function (hk) {
      var n = rw.held[hk], hd = heldDef(hk);
      if (n > 0) { S.held[hk] = (S.held[hk] || 0) + n; parts.push((hd ? hd.ico + hd.name : hk) + "×" + n); }
    });
  }
  if (rw.giftPet) parts.push("🎁" + _giveStoryPet(rw.giftPet));
  if (rw.giftKzStarterHa) parts.push("🎁" + _giveStoryPet({ sp: _pickLuoStarterGift(), lv: 18, ha: true }));
  return parts.join(" · ");
}
function closeStoryDialog(markDismiss) {
  if (markDismiss && _storyDlg && _storyDlg.ev) _storyDismissed[_storyDlg.ev.id] = 1;
  _storyDlg = null;
  if ($("panel-dialog")) $("panel-dialog").classList.add("hidden");
}
function _renderStoryDialogPage() {
  var d = _storyDlg; if (!d) return;
  var lines = d.lines || [], isLast = d.idx >= lines.length - 1;
  if ($("dlg-ico")) $("dlg-ico").textContent = d.ico || "📜";
  if ($("dlg-speaker")) $("dlg-speaker").textContent = d.speaker || d.title;
  if ($("dlg-title")) $("dlg-title").textContent = d.title;
  if ($("dlg-text")) $("dlg-text").textContent = lines[clamp(d.idx, 0, Math.max(0, lines.length - 1))] || "";
  if ($("dlg-step")) $("dlg-step").textContent = (d.idx + 1) + "/" + Math.max(1, lines.length);
  if ($("dlg-skip")) $("dlg-skip").classList.toggle("hidden", isLast);
  if ($("dlg-next")) $("dlg-next").textContent = isLast ? (d.actionLabel || "确定") : "下一步 ›";
}
function _finishStoryDialogAction() {
  var d = _storyDlg; if (!d) return;
  var ev = d.ev, step = d.step || 0;
  closeStoryDialog(false);
  if (ev.isBird) { startStoryWildBattle(ev.id, ev.bird.sp, ev.bird.lv); return; }
  var q = ev.q, st = storyState();
  if (q.preGiftFlag && q.preGift && !st.flags[q.preGiftFlag]) {
    st.flags[q.preGiftFlag] = 1;
    var pg = grantStoryReward(q.preGift);
    if (pg) toast("🎁 博士支援：" + pg);
    save();
  }
  if (q.action === "complete") {
    st.mainDone[q.id] = 1; _bumpStoryVer(); clearNavTarget(true);
    var rwT = grantStoryReward(q.reward);
    jingle(); save(); updateHUD(); if (typeof draw === "function") draw();
    toast("✅ 完成「" + q.name + "」" + (rwT ? " · " + rwT : ""));
    checkStoryAutoNotices();
  } else if (q.action === "battle" || q.action === "battle2" || q.kind === "battle") {
    var tr = (q.action === "battle2" && step === 2) ? q.trainer2 : q.trainer;
    startStoryTrainerBattle(q.id, tr, step || 1);
  } else if (q.action === "wild" || q.action === "wild2" || q.kind === "wild") {
    var wd = (q.action === "wild2" && step === 2) ? q.wild2 : q.wild;
    startStoryWildBattle(q.id, wd.sp, wd.lv);
  } else if (q.kind === "trade") {
    var cand = _findTradeCandidate(q.needSpecies);
    if (!cand) { toast("需持有指定伙伴（且不可换走最后 1 只存活宠）"); _storyDismissed[ev.id] = 1; return; }
    var pIdx = S.party.indexOf(cand), bIdx = S.box.indexOf(cand);
    if (pIdx >= 0) S.party.splice(pIdx, 1); else if (bIdx >= 0) S.box.splice(bIdx, 1);
    if (S.lead === cand.uid) S.lead = pickFallbackLead();
    var oldN = byId(cand.sp) ? byId(cand.sp).name : cand.sp;
    var gotN = _giveStoryPet(q.give);
    var rwTr = grantStoryReward(q.reward);
    st.sideDone[q.id] = 1; _bumpStoryVer(); clearNavTarget(true);
    jingle(); save(); updateHUD(); if (typeof draw === "function") draw();
    toast("🤝 用 " + oldN + " 换得 " + gotN + (rwTr ? " · " + rwTr : ""));
  } else if (q.kind === "showcase" || q.kind === "showcase_region") {
    var sh = _hasShowcasePet(q);
    if (!sh) {
      toast(q.kind === "showcase_region" ? ("请先带来 Lv." + (q.minLv || 35) + " 以上本地区伙伴或闪光宠") : "请先带来梦特、威吓或天气/场地特性伙伴");
      _storyDismissed[ev.id] = 1; return;
    }
    st.sideDone[q.id] = 1; _bumpStoryVer(); clearNavTarget(true);
    var rwSh = grantStoryReward(q.reward);
    jingle(); save(); updateHUD(); if (typeof draw === "function") draw();
    toast("✅ 展示 " + byId(sh.sp).name + (q.kind === "showcase" && sh.ability ? "（" + abName(sh.ability) + "）" : "") + " · " + rwSh);
  } else if (q.kind === "hatch") {
    if (!_hasEggPetOrHatched()) { toast("请先在家园孵出 1 颗蛋或持有遗传技伙伴"); _storyDismissed[ev.id] = 1; return; }
    st.sideDone[q.id] = 1; _bumpStoryVer(); clearNavTarget(true);
    var rwH = grantStoryReward(q.reward);
    jingle(); save(); updateHUD(); if (typeof draw === "function") draw();
    toast("✅ 完成「" + q.name + "」· " + rwH);
  }
}
function openStoryDialog(ev, stepOverride) {
  if (!ev || !ev.q) return;
  var q = ev.q, step = stepOverride || 0;
  if ((q.action === "battle2" || q.action === "wild2") && q.stepFlag && step === 0 && storyState().flags[q.stepFlag]) step = 2;
  var lines = ev.isBird ? ev.bird.lines : ((step === 2 && q.linesStep2) ? q.linesStep2 : q.lines);
  var spk = ev.isBird ? ev.bird.name : ((step === 2 && q.speaker2) ? q.speaker2 : q.speaker);
  var actLbl = "确定";
  if (ev.isBird || q.action === "wild" || q.action === "wild2" || q.kind === "wild") actLbl = "⚔️ 迎战";
  else if (q.action === "battle" || q.action === "battle2" || q.kind === "battle") actLbl = "⚔️ 开战";
  else if (q.kind === "trade") actLbl = _findTradeCandidate(q.needSpecies) ? "🤝 交换" : "知道了";
  else if (q.kind === "showcase" || q.kind === "showcase_region") actLbl = _hasShowcasePet(q) ? "🔬 展示领奖" : "知道了";
  else if (q.kind === "hatch") actLbl = _hasEggPetOrHatched() ? "🎁 交付领奖" : "知道了";
  _storyDlg = { ev: ev, step: step, lines: lines || [""], idx: 0, ico: ev.ico, speaker: spk, title: ev.name, actionLabel: actLbl };
  _renderStoryDialogPage();
  if ($("panel-dialog")) $("panel-dialog").classList.remove("hidden");
}
function startStoryTrainerBattle(storyId, tr, step) {
  if (B) return;
  if (!alivePets().length) { toast("全队倒下，先去医院恢复再来挑战！"); return; }
  var team = _buildStoryTeam(tr.kind, tr.name, _regionOfQuestId(storyId));
  if (!team.length) { toast("剧情队伍异常"); return; }
  TB = { t: { id: tr.id, name: tr.name, emoji: tr.emoji, team: team.map(function (x) { return x.sp; }) }, team: team, idx: 0, storyId: storyId, storyStep: step || 1 };
  openBattle("trainer", { sp: team[0].sp, fighter: team[0] });
}
function startStoryWildBattle(storyWildId, spId, lv) {
  if (B) return;
  if (!alivePets().length) { toast("全队倒下，先去医院恢复再来挑战！"); return; }
  var sp = byId(spId); if (!sp) return;
  var foe = initFighter(sp, lv, null, "", false);
  foe.hp = maxHpOf(foe);
  if (S && S.discovered) S.discovered[sp.id] = 1;
  openBattle("wild", { sp: sp, fighter: foe, isNew: false });
  B.storyWildId = storyWildId;
  B.ehp = foe.hp; B.emax = maxHpOf(foe);
  refreshHP();
}
function onStoryBattleResult(storyId, outcome, step) {
  if (!storyId || !S) return;
  var st = storyState();
  if (outcome === "lose") {
    _storyDismissed[storyId] = 1;
    toast("整备队伍后再来挑战吧！");
    return;
  }
  var okOut = (outcome === "win" || outcome === "catch" || outcome === "defeat");
  if (!okOut) return;
  var keys = storyRegionKeys();
  for (var rk = 0; rk < keys.length; rk++) {
    var reg = storyReg(keys[rk]);
    for (var i = 0; i < reg.main.length; i++) {
      var mq = reg.main[i];
      if (mq.id !== storyId) continue;
      if ((mq.action === "battle2" || mq.action === "wild2") && mq.stepFlag) {
        var effStep = step || (st.flags[mq.stepFlag] ? 2 : 1);
        if (effStep === 1) {
          st.flags[mq.stepFlag] = 1;
          S.party.forEach(function (p) { p.hp = maxHpOf(p); clearStatus(p); healPP(p); });
          save(); updateHUD();
          var ev2 = findStoryEventById(mq.id);
          if (ev2) setTimeout(function () { if (!B) openStoryDialog(ev2, 2); }, 250);
          return;
        }
      }
      if (st.mainDone[mq.id]) return;
      st.mainDone[mq.id] = 1; _bumpStoryVer(); clearNavTarget(true);
      var rwM = grantStoryReward(mq.reward);
      save(); updateHUD(); if (typeof draw === "function") draw();
      var isLast = (i === reg.main.length - 1);
      toast((isLast && reg.finishToast ? reg.finishToast : ("✅ 完成主线「" + mq.name + "」· ")) + rwM);
      checkStoryAutoNotices();
      return;
    }
    var trio = reg.trio || [];
    for (var b = 0; b < trio.length; b++) {
      if (trio[b].id !== storyId || (outcome !== "catch" && outcome !== "defeat")) continue;
      if (st.birds[storyId]) return;
      st.birds[storyId] = 1; _bumpStoryVer(); clearNavTarget(true);
      var ts = reg.side.filter(function (s) { return s.id === reg.trioSideId; })[0];
      var rwB = ts ? grantStoryReward(ts.perBirdReward) : "";
      var doneCnt = trio.filter(function (x) { return !!st.birds[x.id]; }).length;
      if (ts && doneCnt >= trio.length && !st.sideDone[ts.id]) {
        st.sideDone[ts.id] = 1;
        toast((reg.trioDoneToast || "🎉 全部平息！获得 ") + rwB + " + " + grantStoryReward(ts.allReward));
      } else {
        toast((reg.trioOnePrefix || "平息") + trio[b].name + "（" + doneCnt + "/" + trio.length + "）· " + rwB);
      }
      save(); updateHUD(); if (typeof draw === "function") draw();
      return;
    }
    for (var j = 0; j < reg.side.length; j++) {
      var sq = reg.side[j];
      if (sq.id !== storyId || st.sideDone[sq.id]) continue;
      if ((sq.kind === "wild" && (outcome === "catch" || outcome === "defeat")) || (sq.kind === "battle" && outcome === "win")) {
        st.sideDone[sq.id] = 1; _bumpStoryVer(); clearNavTarget(true);
        var rwS = grantStoryReward(sq.reward);
        save(); updateHUD(); if (typeof draw === "function") draw();
        toast("✅ 完成支线「" + sq.name + "」· " + rwS);
        return;
      }
    }
  }
}

/* ── 5. 任务弹窗、主画布标记与小地图标记 ── */
function setQuestTab(t) { _storyTab = (t === "side") ? "side" : "main"; openQuestPanel(_storyTab, _storyViewWorld); }
function setQuestWorld(wk) { if (storyReg(wk)) { _storyViewWorld = wk; openQuestPanel(_storyTab, wk); } }
function openQuestPanel(tab, worldKey) {
  if (!S) return;
  if (tab === "main" || tab === "side") _storyTab = tab;
  var curWk = curWorldKey();
  if (worldKey && storyReg(worldKey)) _storyViewWorld = worldKey;
  else if (!_storyViewWorld || !storyReg(_storyViewWorld)) _storyViewWorld = storyReg(curWk) ? curWk : "kanto";
  var viewWk = _storyViewWorld, reg = storyReg(viewWk);
  if (!reg) return;
  var st = storyState(), body = $("quest-body"); if (!body) return;
  body.textContent = "";

  var rKeys = storyRegionKeys();
  if (rKeys.length > 1) {
    var rRow = document.createElement("div"); rRow.className = "quest-region-row";
    rKeys.forEach(function (rk) {
      var rr = storyReg(rk), rb = document.createElement("button");
      var allMainDone = rr.main.every(function (mq) { return !!st.mainDone[mq.id]; });
      rb.className = "quest-reg-btn" + (rk === viewWk ? " on" : "");
      rb.textContent = "🗺️ " + rr.name + (allMainDone ? " ✓" : "");
      rb.addEventListener("click", function () { setQuestWorld(rk); });
      rRow.appendChild(rb);
    });
    body.appendChild(rRow);
  }
  var tabs = document.createElement("div"); tabs.className = "tab-row";
  var tM = document.createElement("button"); tM.className = "tab-btn" + (_storyTab === "main" ? " on" : "");
  tM.textContent = "📖 " + reg.name + "主线"; tM.addEventListener("click", function () { setQuestTab("main"); });
  var tS = document.createElement("button"); tS.className = "tab-btn" + (_storyTab === "side" ? " on" : "");
  tS.textContent = "🌿 " + reg.name + "支线"; tS.addEventListener("click", function () { setQuestTab("side"); });
  tabs.appendChild(tM); tabs.appendChild(tS); body.appendChild(tabs);

  var inView = (curWk === viewWk);
  var anchors = inView ? resolveRegionAnchors(viewWk) : {};
  var list = (_storyTab === "main") ? reg.main : reg.side;
  var cm = currentMainQuest(viewWk), trio = reg.trio || [];
  var bDone = trio.filter(function (x) { return !!st.birds[x.id]; }).length;
  var mDoneN = reg.main.filter(function (x) { return !!st.mainDone[x.id]; }).length;
  var sDoneN = reg.side.filter(function (x) { return !!st.sideDone[x.id]; }).length;
  if ($("quest-progress")) $("quest-progress").textContent = "（" + reg.name + " 主线 " + mDoneN + "/" + reg.main.length + " · 支线 " + sDoneN + "/" + reg.side.length + "）";
  var unlWorld = !!(S.unlockedWorlds && S.unlockedWorlds[viewWk]) || viewWk === "kanto";
  var spName = (typeof WORLD_GEO !== "undefined" && WORLD_GEO[viewWk] && WORLD_GEO[viewWk].spawn) ? WORLD_GEO[viewWk].spawn.name : reg.name;

  list.forEach(function (q) {
    var done = (_storyTab === "main") ? !!st.mainDone[q.id] : !!st.sideDone[q.id];
    var unlocked = !done && isStoryUnlocked(q, viewWk) && (_storyTab !== "main" || (cm && cm.id === q.id));
    var card = document.createElement("div");
    card.className = "quest-card" + (done ? " done" : (unlocked ? " active" : " locked"));
    var info = document.createElement("div"); info.className = "quest-info";
    var top = document.createElement("div"); top.className = "quest-top";
    var ttl = document.createElement("b"); ttl.textContent = (q.ico || "📜") + " " + q.name;
    var tag = document.createElement("span");
    tag.className = "quest-tag " + (done ? "done" : (unlocked ? "on" : "lock"));
    tag.textContent = done ? "已完成" : (unlocked ? "可推进" : "未解锁");
    top.appendChild(ttl); top.appendChild(tag);
    var gl = document.createElement("div"); gl.className = "quest-goal";
    gl.textContent = (q.kind === "birds") ? ((reg.trioLabel || "平息三圣") + "（" + bDone + "/" + trio.length + "）") : q.goal;
    var rw = document.createElement("div"); rw.className = "quest-rw"; rw.textContent = "奖励：" + q.rewardText;
    info.appendChild(top); info.appendChild(gl); info.appendChild(rw);
    var acts = document.createElement("div"); acts.className = "quest-acts";
    if (unlocked) {
      if (!inView) {
        if (unlWorld) acts.appendChild(miniBtn("✈️ 前往" + reg.name, "gold", function () { $("panel-quest").classList.add("hidden"); switchWorld(viewWk); }));
        else acts.appendChild(miniBtn("🔒 抵达" + spName + "解锁", "gray", function () { toast("需先徒步抵达" + reg.name + "「" + spName + "」绿点解锁传送"); }));
      } else if (q.kind === "birds") {
        trio.forEach(function (b) {
          if (st.birds[b.id] || !anchors[b.anchor]) return;
          acts.appendChild(miniBtn("🧭 " + b.name, "gold", function () {
            setNavTarget(anchors[b.anchor].x, anchors[b.anchor].y, b.name, "quest", false);
            $("panel-quest").classList.add("hidden");
          }));
        });
      } else if (anchors[q.anchor]) {
        var pt = anchors[q.anchor];
        acts.appendChild(miniBtn("🧭 导航", "gold", function () {
          setNavTarget(pt.x, pt.y, q.name, "quest", false);
          $("panel-quest").classList.add("hidden");
        }));
      }
    }
    card.appendChild(info); if (acts.childNodes.length) card.appendChild(acts);
    body.appendChild(card);
  });
  $("panel-quest").classList.remove("hidden");
}
function drawStoryWorldMarkers(camX, camY, w, h, curSlot, nowMs) {
  var list = activeStoryMapEvents();
  if (!list.length) return;
  for (var i = 0; i < list.length; i++) {
    var ev = list[i];
    var px = (curSlot.ox + ev.x - camX) * TILE + TILE / 2, py = (curSlot.oy + ev.y - camY) * TILE + TILE / 2;
    if (px < -TILE * 2 || py < -TILE * 2 || px > w + TILE * 2 || py > h + TILE * 2) continue;
    var bob = Math.sin(nowMs / 280 + i) * 3;
    var pulse = 1 + Math.sin(nowMs / 320 + i) * 0.14;
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py + TILE * 0.16, TILE * 0.34 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = ev.isMain ? "rgba(245,158,11,0.26)" : "rgba(52,211,153,0.24)"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = ev.col; ctx.stroke();
    ctx.font = Math.round(TILE * 0.56) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ev.ico, px, py - 3 + bob);
    ctx.restore();
    drawBuildingBadge(px, py - TILE * 0.48 + bob, ev.badge, ev.isMain ? "rgba(180,83,9,0.92)" : "rgba(15,118,110,0.92)", "#fef08a");
  }
}
function drawStoryMinimapMarkers(g, W, H, big) {
  var list = activeStoryMapEvents();
  if (!list.length) return;
  var sx = W / MW, sy = H / MH, sc = big ? 1.55 : 1;
  for (var i = 0; i < list.length; i++) {
    var ev = list[i], mx = (ev.x + 0.5) * sx, my = (ev.y + 0.5) * sy;
    g.beginPath(); g.arc(mx, my, 5.2 * sc, 0, Math.PI * 2);
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fill();
    g.beginPath(); g.arc(mx, my, 3.8 * sc, 0, Math.PI * 2);
    g.fillStyle = ev.col; g.fill();
    g.lineWidth = 1.2 * sc; g.strokeStyle = "#fff"; g.stroke();
    if (big) {
      g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.textBaseline = "bottom";
      g.lineWidth = 2.8; g.strokeStyle = "rgba(15,23,42,0.9)"; g.strokeText(ev.name, mx, my - 7);
      g.fillStyle = ev.isMain ? "#fef08a" : "#a7f3d0"; g.fillText(ev.name, mx, my - 7);
    }
  }
}
function bindStoryUI() {
  if (bindStoryUI._done) return;
  bindStoryUI._done = true;
  if ($("btn-quest")) $("btn-quest").addEventListener("click", function () { _storyViewWorld = storyReg(curWorldKey()) ? curWorldKey() : "kanto"; openQuestPanel(); });
  if ($("dlg-next")) $("dlg-next").addEventListener("click", function () {
    if (!_storyDlg) return;
    if (_storyDlg.idx < _storyDlg.lines.length - 1) { _storyDlg.idx++; _renderStoryDialogPage(); }
    else _finishStoryDialogAction();
  });
  if ($("dlg-skip")) $("dlg-skip").addEventListener("click", function () {
    if (!_storyDlg) return;
    _storyDlg.idx = Math.max(0, _storyDlg.lines.length - 1);
    _renderStoryDialogPage();
  });
  if ($("dlg-x")) $("dlg-x").addEventListener("click", function () { closeStoryDialog(true); });
}
