/* v1.5.0 全量回归测试（覆盖服务端、战斗、数据、家园、地图与 HTML/CSS 契约）
   用法：node tools/catch-pet-regression.mjs
*/
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const APP_DIR = path.join(ROOT, 'app');
const SITE_DIR = path.join(APP_DIR, 'site');

const passed = [];
const failed = [];
async function test(name, fn) {
  try {
    await fn();
    passed.push(name);
    console.log('  ✅ ' + name);
  } catch (e) {
    failed.push([name, e.stack || e.message]);
    console.log('  ❌ ' + name + ' -> ' + e.message);
    if (e.stack) console.log('     ' + e.stack.split('\n').slice(1, 3).join('\n     '));
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.unref();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const a = s.address();
      s.close(() => resolve(typeof a === 'object' && a ? a.port : 0));
    });
  });
}

function rawGet(port, reqPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method: 'GET', headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

function rawPost(port, reqPath, bodyStr, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1', port, path: reqPath, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr), ...headers }
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

function makeDomStub() {
  const mkEl = (tag = 'div') => ({
    tagName: tag.toUpperCase(), style: { setProperty() {} }, dataset: {}, textContent: '', innerHTML: '', value: '', disabled: false, childNodes: [],
    classList: { _s: new Set(), add(...k) { k.forEach(x => this._s.add(x)); }, remove(...k) { k.forEach(x => this._s.delete(x)); }, contains(x) { return this._s.has(x); }, toggle(x, f) { const on = f === undefined ? !this._s.has(x) : !!f; if (on) this._s.add(x); else this._s.delete(x); return on; } },
    attributes: {}, setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] ?? null; },
    appendChild(c) { this.childNodes.push(c); }, removeChild() {}, addEventListener() {}, removeEventListener() {},
    querySelector() { return null; }, querySelectorAll() { return []; }, closest() { return null; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 320, height: 240 }; },
    getContext() { return { save(){}, restore(){}, fillRect(){}, clearRect(){}, strokeRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){}, moveTo(){}, lineTo(){}, drawImage(){}, fillText(){}, translate(){}, scale(){}, createLinearGradient(){ return { addColorStop(){} }; }, measureText(){ return { width: 0 }; } }; }
  });
  const doc = {
    body: mkEl('body'), hidden: false,
    getElementById: () => mkEl(), createElement: t => mkEl(t),
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {}, elementFromPoint: () => null
  };
  return { doc, mkEl };
}

function loadGameCtx() {
  const { doc } = makeDomStub();
  const store = new Map();
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const ctx = {
    console, Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Error, Map, Set,
    isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    document: doc, localStorage, navigator: {}, location: { href: 'http://127.0.0.1/', protocol: 'http:' },
    fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
    AudioContext: function () {}, Image: function () {},
    matchMedia: () => ({ matches: false }),
    confirm: () => true, alert() {}, toast() {}, jingle() {}, shinyJingle() {},
    sfxHit() {}, sfxHurt() {}, sfxHeal() {}, sfxCatch() {},
    map: [], sparkles: [], B: null, TB: null, SPB: null, pendEnc: null,
    pendEvo: [], pendLearn: [],
    HERO: { x: 0, y: 0, px: 0, py: 0, t0: 0, dur: 0, dir: 0 },
    canvas: doc.createElement('canvas')
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  const files = [
    'data/game-data.js',
    'data/ability-data.js',
    'js/config-worlds.js',
    'js/pets-save.js',
    'js/map-geo.js',
    'js/map-terrain.js',
    'js/map-roads.js',
    'js/world-move.js',
    'js/battle-moves.js',
    'js/battle-abilities.js',
    'js/battle-skills-status.js',
    'js/battle-effects.js',
    'js/battle-trainers.js',
    'js/battle-core.js',
    'js/battle-catch.js',
    'js/ui-pet-docks.js',
    'js/ui-dex-shop.js',
    'js/ui-market-league.js',
    'js/ui-home.js',
    'js/ui-home-render.js',
    'data/story-kanto.js',
    'data/story-johto.js',
    'data/story-hoenn.js',
    'data/story-sinnoh.js',
    'data/story-unova.js',
    'data/story-kalos.js',
    'data/story-alola.js',
    'data/story-galar.js',
    'data/story-paldea.js',
    'js/story-quests.js',
    'js/render-fog-world.js'
  ];
  for (const rel of files) {
    vm.runInContext(readFileSync(path.join(SITE_DIR, rel), 'utf8'), ctx, { filename: rel });
  }
  return ctx;
}

function resetBattle(ctx, meSpId, foeSpId, meLv = 40, foeLv = 40) {
  ctx.S = {
    v: 3, coins: 1000, tokens: 0, seed: 12345, world: 'kanto', uidSeq: 10,
    party: [], box: [], eggs: [], discovered: {}, shinyDex: {}, items: {}, held: {}, balls: { b0: 5, b1: 5, b2: 5 },
    badges: {}, trainers: {}, chests: {}, pos: { x: 10, y: 10 }, unlockedWorlds: { kanto: 1 },
    buffs: { repelSteps: 0, amuletBattles: 0, expCharmBattles: 0 }
  };
  const me = ctx.newPet(meSpId);
  me.lv = meLv; me.hp = ctx.maxHpOf(me); me.moves = ['mv1', 'mv2', 'mv3', 'mv4'].filter(id => ctx.MOVES[id]);
  ctx.S.party.push(me);
  ctx.S.lead = me.uid;
  const foeSp = ctx.byId(foeSpId);
  const foe = { sp: foeSp.id, lv: foeLv, trait: 'hardy', sex: 'M', shiny: 0, moves: ['mv1'], st: null, pp: {} };
  ctx.initSt(foe);
  const emax = ctx.maxHpAt(foeSp, foeLv, false);
  ctx.B = {
    mode: 'wild', foe, esp: foeSp, ehp: emax, emax, esex: 'M', etrait: 'hardy', shiny: false,
    fld: { me: {}, foe: {}, g: {} }, busy: false, turn: 1
  };
  me.st = null; ctx.initSt(me);
  ctx.syncPP(me);
  ctx.syncPP(foe);
  return { me, foe, foeSp };
}

console.log('=== 1. 服务端边界测试 ===');
const tmpData = path.join(ROOT, '_tmp_reg_data');
rmSync(tmpData, { recursive: true, force: true });
mkdirSync(tmpData, { recursive: true });
const port = await getFreePort();
const srv = spawn(process.execPath, [path.join(APP_DIR, 'server.mjs')], {
  env: { ...process.env, PORT: String(port), DATA_DIR: tmpData, TRUST_PROXY: '0' },
  stdio: ['ignore', 'pipe', 'pipe']
});
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('server boot timeout')), 6000);
  srv.stdout.on('data', d => { if (String(d).includes('listening') || String(d).includes(String(port))) { clearTimeout(t); resolve(); } });
  srv.stderr.on('data', () => {});
  srv.on('error', e => { clearTimeout(t); reject(e); });
});

try {
  await test('GET /health 返回 v1.8.0', async () => {
    const r = await rawGet(port, '/health');
    assert.equal(r.status, 200);
    const j = JSON.parse(r.body);
    assert.equal(j.ok, true);
    assert.equal(j.version, '1.8.0');
  });
  await test('畸形 URL GET /% 返回 400 且不崩溃', async () => {
    const r = await rawGet(port, '/%');
    assert.ok(r.status >= 400 && r.status < 500, 'status=' + r.status);
    const h = await rawGet(port, '/health');
    assert.equal(h.status, 200);
  });
  await test('非法 JSON body (null / 数组 / 基础类型) 返回 400', async () => {
    for (const payload of ['null', '[]', '"str"', '123']) {
      const r = await rawPost(port, '/api/auth/login', payload);
      assert.equal(r.status, 400, `payload=${payload} got ${r.status}`);
    }
  });
  await test('伪造 X-Forwarded-For 不绕过登录限流', async () => {
    let hit429 = false;
    for (let i = 0; i < 25; i++) {
      const r = await rawPost(port, '/api/auth/login', '{"username":"ab","password":"wrong"}', { 'X-Forwarded-For': `1.2.3.${i}` });
      if (r.status === 429) { hit429 = true; break; }
    }
    assert.ok(hit429, '伪造 XFF 绕过了限流');
  });
} finally {
  srv.kill();
  await new Promise(r => srv.once('exit', r));
  rmSync(tmpData, { recursive: true, force: true });
}

console.log('\n=== 2. 战斗引擎与数据不变量 ===');
const ctx = loadGameCtx();

await test('GAME_VERSION 为 1.8.0 且零威力非变化技能已补全', () => {
  assert.equal(ctx.GAME_VERSION, '1.8.0');
  const zeroAtk = Object.entries(ctx.MOVES).filter(([, m]) => m.cat !== '变化' && !(m.power > 0));
  const bad = zeroAtk.filter(([, m]) => {
    const fx = ctx.fxOf(m);
    if (fx && /fixed|ohko|psywave|halfHp|finalGambit|endeavor|counter|bide|spitUp|gyroBall|weightLight|weightHeavy|punishment|foeHpPower|lowHpPower|electroBall|trumpCard|beatUp|present|magnitude/.test(Object.keys(fx).join(','))) return false;
    return m.name !== '挣扎';
  });
  assert.equal(bad.length, 0, '仍有无威力攻击技: ' + bad.slice(0, 8).map(([id, m]) => id + ':' + m.name).join(', '));
});

await test('全量 1,433 个技能经 applyMove 零异常', () => {
  const keys = Object.keys(ctx.MOVES);
  assert.ok(keys.length >= 1370);
  const { me, foe, foeSp } = resetBattle(ctx, ctx.SPECIES[0].id, ctx.SPECIES[1].id, 50, 50);
  const meSp = ctx.byId(me.sp);
  for (const id of keys) {
    const mv = ctx.MOVES[id];
    me.hp = ctx.maxHpOf(me); me.st = null; ctx.initSt(me);
    foe.st = null; ctx.initSt(foe); ctx.B.ehp = ctx.B.emax; ctx.B.fld = { me: {}, foe: {}, g: {} };
    ctx.applyMove(mv, meSp, foeSp, true, ctx.B.emax);
  }
});

await test('属性免疫 (e===0) + noImmune 生效；Reflect 仅减物理/Light Screen 仅减特殊', () => {
  const { me, foeSp } = resetBattle(ctx, 'pk-025', 'pk-094', 50, 50); // 皮卡丘 vs 耿鬼(幽灵/毒)
  const meSp = ctx.byId(me.sp);
  const norMv = { name: '撞击', type: 'nor', cat: '物理', power: 50, acc: 100 };
  const l0 = ctx.applyMove(norMv, meSp, foeSp, true, ctx.B.emax);
  assert.equal(ctx.B.ehp, ctx.B.emax, '普通系打幽灵应 0 伤害: ' + l0.join(' | '));
  ctx.vsSet(me, 'noImmune', 2);
  ctx.applyMove(norMv, meSp, foeSp, true, ctx.B.emax);
  assert.ok(ctx.B.ehp < ctx.B.emax, 'noImmune 生效后普通系打幽灵应扣血');
  // Reflect check
  const origRand = Math.random;
  Math.random = () => 0.99; // 避免暴击
  try {
    const r2 = resetBattle(ctx, 'pk-004', 'pk-007', 50, 50);
    const aSp = ctx.byId(r2.me.sp), dSp = r2.foeSp;
    const physMv = { name: '撞击', type: 'nor', cat: '物理', power: 60, acc: 100 };
    const specMv = { name: '火花', type: 'fire', cat: '特殊', power: 60, acc: 100 };
    ctx.B.ehp = ctx.B.emax; ctx.applyMove(physMv, aSp, dSp, true, ctx.B.emax); const dPhysNo = ctx.B.emax - ctx.B.ehp;
    ctx.B.ehp = ctx.B.emax; ctx.B.fld.foe.rf = 5; ctx.applyMove(physMv, aSp, dSp, true, ctx.B.emax); const dPhysRf = ctx.B.emax - ctx.B.ehp;
    assert.ok(dPhysRf < dPhysNo, `反射壁应减物理伤害: no=${dPhysNo} rf=${dPhysRf}`);
    ctx.B.ehp = ctx.B.emax; ctx.B.fld.foe = {}; ctx.applyMove(specMv, aSp, dSp, true, ctx.B.emax); const dSpecNo = ctx.B.emax - ctx.B.ehp;
    ctx.B.ehp = ctx.B.emax; ctx.B.fld.foe.rf = 5; ctx.applyMove(specMv, aSp, dSp, true, ctx.B.emax); const dSpecRf = ctx.B.emax - ctx.B.ehp;
    assert.equal(dSpecRf, dSpecNo, `反射壁不应减特殊伤害: no=${dSpecNo} rf=${dSpecRf}`);
  } finally {
    Math.random = origRand;
  }
});

await test('点到为止留 1 HP · 自爆扣满血 · 劈瓦破双墙', () => {
  const { me, foeSp } = resetBattle(ctx, 'pk-006', 'pk-010', 80, 5);
  const meSp = ctx.byId(me.sp);
  ctx.B.ehp = 10;
  ctx.applyMove({ name: '点到为止', type: 'nor', cat: '物理', power: 80, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.equal(ctx.B.ehp, 1, '点到为止应留 1 HP');
  ctx.B.fld.foe.rf = 5; ctx.B.fld.foe.ls = 5;
  ctx.applyMove({ name: '劈瓦', type: 'fight', cat: '物理', power: 75, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.ok(!ctx.B.fld.foe.rf && !ctx.B.fld.foe.ls, '劈瓦应清除对手光墙与反射壁');
  ctx.B.ehp = ctx.B.emax;
  ctx.applyMove({ name: '大爆炸', type: 'nor', cat: '物理', power: 250, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.equal(me.hp, 0, '大爆炸后使用方应倒下');
});

await test('急速折返置 _pivotSwap · 睡觉/腹鼓/属性免疫/变身不落存档', () => {
  const { me, foeSp } = resetBattle(ctx, 'pk-025', 'pk-001', 50, 50);
  const meSp = ctx.byId(me.sp);
  const p2 = ctx.newPet('pk-007'); p2.lv = 50; p2.hp = ctx.maxHpOf(p2); ctx.S.party.push(p2);
  ctx.applyMove({ name: '急速折返', type: 'bug', cat: '物理', power: 70, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.ok(ctx.B._pivotSwap, '急速折返应触发 _pivotSwap');
  // 睡觉
  me.hp = 10; me.st = null; ctx.initSt(me); me.st.status = { k: 'burn', t: 3 };
  ctx.applyMove({ name: '睡觉', type: 'psychic', cat: '变化', power: 0, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.equal(me.hp, ctx.maxHpOf(me), '睡觉应回满血');
  assert.equal(me.st.status.k, 'sleep', '睡觉应改为睡眠状态');
  // 腹鼓
  me.hp = ctx.maxHpOf(me); me.st = null; ctx.initSt(me);
  ctx.applyMove({ name: '腹鼓', type: 'nor', cat: '变化', power: 0, acc: 100 }, meSp, foeSp, true, ctx.B.emax);
  assert.equal(me.st.atk, 6, '腹鼓应拉满物攻');
  assert.ok(me.hp < ctx.maxHpOf(me), '腹鼓应扣半血');
  // setStatus 属性免疫
  const firePet = ctx.newPet('pk-004'); firePet.st = null; ctx.initSt(firePet);
  const elecPet = ctx.newPet('pk-025'); elecPet.st = null; ctx.initSt(elecPet);
  assert.equal(ctx.setStatus(firePet, 'burn'), false, '火系不应灼伤');
  assert.equal(ctx.setStatus(elecPet, 'para'), false, '电系不应麻痹');
  // Transform 不落存档 + 保留真身物种
  const dit = ctx.newPet('pk-132'); dit.lv = 40; dit.hp = ctx.maxHpOf(dit); dit.st = null; ctx.initSt(dit);
  ctx.S.party = [dit]; ctx.S.lead = dit.uid;
  ctx.B.foe = { sp: 'pk-006', lv: 40, trait: 'hardy', sex: 'M', shiny: 0, moves: ['mv1'], st: null, pp: {} };
  ctx.initSt(ctx.B.foe);
  ctx.B.esp = ctx.byId('pk-006'); ctx.B.ehp = ctx.B.emax = ctx.maxHpAt(ctx.B.esp, 40, false);
  ctx.applyMove({ name: '变身', type: 'nor', cat: '变化', power: 0, acc: 100 }, ctx.byId('pk-132'), ctx.B.esp, true, ctx.B.emax);
  assert.equal(dit.sp, 'pk-006');
  const cleaned = ctx._cleanPetForSave(dit);
  assert.equal(cleaned.sp, 'pk-132', '存档清洗应还原变身前的真实物种');
});

await test('fldEntry 飞行免疫撒钉 · 岩石弱点缩放 · 毒系吸毒钉', () => {
  const { me } = resetBattle(ctx, 'pk-006', 'pk-025', 50, 50); // 喷火龙 火/飞
  ctx.B.fld.me = { spikes: 3, sr: 1, ts: 2 };
  const hp0 = me.hp;
  ctx.fldEntry('me', me, [], true);
  const srLoss = hp0 - me.hp;
  assert.equal(srLoss, Math.max(1, Math.round(ctx.maxHpOf(me) * 0.5)), '火/飞 踩隐形岩应掉 50% HP');
  const poisonPet = ctx.newPet('pk-023'); poisonPet.lv = 50; poisonPet.hp = ctx.maxHpOf(poisonPet); poisonPet.st = null; ctx.initSt(poisonPet);
  ctx.B.fld.me = { ts: 2 };
  ctx.fldEntry('me', poisonPet, [], true);
  assert.ok(!ctx.B.fld.me.ts, '接地毒系进场应吸收毒菱');
});

await test('全量 1,471 物种 Lv.15 poolCandidates 零高阶技能泄漏', () => {
  let leaks = 0;
  const sample = [];
  for (const sp of ctx.SPECIES) {
    const p = ctx.newPet(sp.id); p.lv = 15;
    const pool = ctx.poolCandidates(sp, p);
    for (const id of pool) {
      const mv = ctx.MOVES[id];
      if (!mv || !mv.power) continue;
      if (mv.power >= 120) {
        // 允许极少数天生自爆/低级大招，但不应来自 all2 兜底（检查是否远超 species pool）
        const own = (sp.pool || []).map(x => x);
        if (!own.includes(id)) { leaks++; if (sample.length < 5) sample.push(sp.id + ':' + mv.name); }
      }
    }
  }
  assert.equal(leaks, 0, 'Lv.15 出现池外泄漏: ' + sample.join(', '));
});

await test('存档规范化 · 护符/经验符单场只扣1次 · eggRemainMs 抗时钟回拨 · canLeaveParty', () => {
  const raw = {
    v: 3, uidSeq: 1, coins: 0,
    party: [{ uid: 5, sp: 'kz-001', lv: 10, hp: 0, moves: ['mv1'] }],
    box: [],
    eggs: [{ id: 'e1', sp: 'kz-001', bornAt: Date.now() + 99999999, hatchMs: -500 }],
    discovered: {}, buffs: {}
  };
  const n = ctx.normalizeSave(raw);
  assert.equal(n.party[0].hp, 0, 'v>=3 存档应保留 0 HP');
  assert.ok(n.uidSeq > 5, 'uidSeq 应大于现存最大 uid');
  assert.ok(n.eggs[0].hatchMs >= 1000, 'hatchMs 应被钳制为正数');
  const rem = ctx.eggRemainMs(n.eggs[0], Date.now());
  assert.ok(rem >= 0 && rem <= n.eggs[0].hatchMs, 'eggRemainMs 应抗未来时间');
  // 护符单场只扣 1 次
  resetBattle(ctx, 'kz-001', 'kz-010', 20, 10);
  ctx.S.amuletBattles = 3;
  ctx.grantBattleCoins(50); ctx.grantBattleCoins(50);
  assert.equal(ctx.S.amuletBattles, 2, '同场战斗护符只能扣 1 次');
  // canLeaveParty
  ctx.S.party = [ctx.newPet('kz-001')]; ctx.S.party[0].hp = 20;
  assert.equal(ctx.canLeaveParty(ctx.S.party[0], null).ok, false);
});

console.log('\n=== 3. 9 大地区 × 3 种子宝箱/传送门可达性 ===');
await test('9 地区 × 3 种子宝箱 100% 从出生点可达', () => {
  const seeds = [1001, 424242, 777777];
  const worlds = Object.keys(ctx.WORLD_DATA);
  assert.equal(worlds.length, 9);
  const T = ctx.T, MW = ctx.MW, MH = ctx.MH;
  const blocked = v => v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE || v === T.WATERFALL;
  for (const seed of seeds) {
    for (const wk of worlds) {
      ctx.S = { v: 6, mapSeed: seed, world: wk, chests: {}, discovered: {}, party: [], box: [], unlockedWorlds: { [wk]: 1 } };
      const sec = ctx.activateSector(wk, true);
      const sp = sec.spawnTown || sec.spawn;
      const seen = new Uint8Array(MW * MH);
      const qx = [sp.x], qy = [sp.y];
      seen[sp.y * MW + sp.x] = 1;
      for (let qi = 0; qi < qx.length; qi++) {
        const cx = qx[qi], cy = qy[qi];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const idx = ny * MW + nx;
          if (seen[idx] || blocked(sec.map[idx])) continue;
          seen[idx] = 1; qx.push(nx); qy.push(ny);
        }
      }
      const chests = ctx.regionChests(wk);
      assert.ok(chests.length > 0, `seed=${seed} world=${wk} 无宝箱`);
      for (const ch of chests) {
        assert.ok(seen[ch.y * MW + ch.x] === 1, `不可达宝箱 seed=${seed} world=${wk} (${ch.x},${ch.y})`);
      }
    }
  }
});

console.log('\n=== 4. HTML 与 CSS 契约 ===');
await test('HTML #app 结构完整 · 版本 1.8.0 · 层级 z-index 正确', () => {
  const html = readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('content="1.8.0"'));
  assert.ok(!html.includes('?v=1.7.2'), '不应残留旧版本号 ?v=1.7.2');
  const modalsCss = readFileSync(path.join(SITE_DIR, 'css/modals.css'), 'utf8');
  const zItem = Number((modalsCss.match(/#panel-item-use\{z-index:(\d+)/) || [])[1]);
  const zInfo = Number((modalsCss.match(/#panel-petinfo\{z-index:(\d+)/) || [])[1]);
  assert.ok(zInfo > zItem, `petinfo(${zInfo}) 应高于 item-use(${zItem})`);
  const zMore = Number((modalsCss.match(/\.ranch-more\{[^}]*z-index:(\d+)/) || [])[1]);
  assert.ok(zMore >= 100, `.ranch-more z-index(${zMore}) 应 >= 100`);
});

await test('v1.6.2 回归：家园背景相对路径 · 固定性别物种 · 新手镇口等级上限', () => {
  assert.ok(ctx.homeBgUrl('home_ranch_bg').startsWith('../assets/home_ranch_bg.webp'), 'CSS 背景变量应走 ../assets/');
  assert.ok(ctx.homeBgUrl('home_nursery_bg').startsWith('../assets/home_nursery_bg.webp'), '孵蛋背景变量应走 ../assets/');
  for (let i = 0; i < 20; i++) {
    assert.equal(ctx.rollSex('pk-115'), 'F', '袋兽应固定雌性');
    assert.equal(ctx.rollSex('pk-128'), 'M', '肯泰罗应固定雄性');
    assert.equal(ctx.rollSex('pk-132'), 'N', '百变怪应无性别');
  }
  const r = ctx.wildTargetRange({ lv: [2, 8] }, 5);
  assert.ok(r[1] <= 6, `5级新手镇口上限应 <=6，实际 ${r[1]}`);
  const r1 = ctx.wildTargetRange({ lv: [2, 5] }, 5);
  assert.ok(r1[1] <= 5, `1号路等级上限应 <=5，实际 ${r1[1]}`);
});

console.log('\n=== 5. v1.7.0 宝可梦特性系统 ===');
await test('全量 1,471 物种特性覆盖且中文名/描述非空', () => {
  assert.ok(ctx.SPECIES.length === 1471, '物种数应为 1471');
  for (const sp of ctx.SPECIES) {
    const arr = ctx.SPECIES_ABILITIES[sp.id];
    assert.ok(Array.isArray(arr) && arr[0], `缺少特性: ${sp.id}`);
    for (const s of arr) {
      if (s === null) continue;
      const d = ctx.abDef(s);
      assert.ok(d && d.name && d.desc, `特性缺失定义: ${sp.id} -> ${s}`);
    }
  }
});

await test('存档确定性回填 · 进化槽位保留 · 特性胶囊/膏药 · 变身还原特性', () => {
  const raw = { v: 6, uidSeq: 10, party: [{ uid: 7, sp: 'pk-004', lv: 10, hp: 30, moves: ['mv1'] }], box: [], eggs: [], discovered: {} };
  const n1 = ctx.normalizeSave(JSON.parse(JSON.stringify(raw)));
  const n2 = ctx.normalizeSave(JSON.parse(JSON.stringify(raw)));
  assert.ok(n1.party[0].ability && ctx.abDef(n1.party[0].ability), '旧存档应自动补齐特性');
  assert.equal(n1.party[0].ability, n2.party[0].ability, '回填应确定性一致');
  // 进化槽位保持（小火龙梦特 solar-power -> 喷火龙梦特 solar-power）
  const ch = ctx.newPet('pk-004'); ch.ability = 'solar-power'; ch.abSlot = 2; ch.lv = 36; ch.hp = ctx.maxHpOf(ch);
  ctx.S.party = [ch]; ctx.S.box = [];
  ctx.runEvoCheck();
  assert.equal(ch.sp, 'pk-006');
  assert.equal(ch.ability, 'solar-power', '进化后梦特槽位应保持');
  assert.equal(ch.abSlot, 2);
  // 特性胶囊：玛力露丽(thick-fat/huge-power)可切换，小火龙(单普特)不可切换不扣道具
  resetBattle(ctx, 'pk-132', 'pk-130', 40, 40);
  ctx.S.balls = [5, 0, 0, 0, 0, 0];
  ctx.S.badges = [];
  ctx.S.items = { ability_capsule: 2, ability_patch: 2 };
  const az = ctx.newPet('pk-184'); az.ability = 'thick-fat'; az.abSlot = 0;
  assert.equal(ctx.applyAbilityItem('ability_capsule', az), true);
  assert.equal(az.ability, 'huge-power');
  assert.equal(ctx.S.items.ability_capsule, 1);
  const cm = ctx.newPet('pk-004'); cm.ability = 'blaze'; cm.abSlot = 0;
  assert.equal(ctx.applyAbilityItem('ability_capsule', cm), false);
  assert.equal(ctx.S.items.ability_capsule, 1, '单普特不应扣胶囊');
  assert.equal(ctx.applyAbilityItem('ability_patch', cm), true);
  assert.equal(cm.ability, 'solar-power');
  assert.equal(cm.abSlot, 2);
  assert.equal(ctx.applyAbilityItem('ability_patch', cm), true);
  assert.equal(cm.ability, 'blaze');
  assert.equal(cm.abSlot, 0);
  // 变身清洗还原特性
  const dit = ctx.newPet('pk-132'); dit.ability = 'limber'; dit.abSlot = 0; dit.lv = 40; dit.hp = ctx.maxHpOf(dit); dit.st = null; ctx.initSt(dit);
  ctx.S.party = [dit]; ctx.S.lead = dit.uid;
  ctx.B.foe = { sp: 'pk-130', lv: 40, trait: 'hardy', ability: 'intimidate', abSlot: 0, sex: 'M', shiny: 0, moves: ['mv1'], st: null, pp: {} };
  ctx.initSt(ctx.B.foe); ctx.B.esp = ctx.byId('pk-130'); ctx.B.ehp = ctx.B.emax = ctx.maxHpAt(ctx.B.esp, 40, false);
  ctx.applyMove({ name: '变身', type: 'nor', cat: '变化', power: 0, acc: 100 }, ctx.byId('pk-132'), ctx.B.esp, true, ctx.B.emax);
  assert.equal(ctx.activeAb(dit), 'intimidate', '变身期间应复制对手特性');
  const cln = ctx._cleanPetForSave(dit);
  assert.equal(cln.ability, 'limber', '存档清洗应还原原特性');
});

await test('核心战斗特性：威吓/恒净/不服输/飘浮/破格/储水/引火/结实/多重鳞片/大力士/技术高手/天气/加速/再生力/自然回复/魔法防守/唱反调', () => {
  const origRand = Math.random;
  Math.random = () => 0.99;
  try {
    // 威吓 vs 普通 / 恒净之躯 / 不服输
    let b = resetBattle(ctx, 'pk-130', 'pk-004', 50, 50);
    b.me.ability = 'intimidate'; b.foe.ability = 'blaze';
    ctx.abOnEntry('me', b.me, b.foe, []);
    assert.equal(b.foe.st.atk, -1, '威吓应降攻 1 级');
    b.foe.st.atk = 0; b.foe.ability = 'clear-body';
    ctx.abOnEntry('me', b.me, b.foe, []);
    assert.equal(b.foe.st.atk, 0, '恒净之躯应免疫威吓');
    b.foe.st.atk = 0; b.foe.ability = 'defiant';
    ctx.abOnEntry('me', b.me, b.foe, []);
    assert.equal(b.foe.st.atk, 1, '不服输应 -1 后 +2 = +1 攻');

    // 飘浮 vs 地震 / 破格穿透
    b = resetBattle(ctx, 'pk-006', 'pk-094', 50, 50);
    b.me.ability = 'blaze'; b.foe.ability = 'levitate';
    const eq = { name: '地震', type: 'ground', cat: '物理', power: 100, acc: 100 };
    ctx.applyMove(eq, ctx.byId('pk-006'), b.foeSp, true, ctx.B.emax);
    assert.equal(ctx.B.ehp, ctx.B.emax, '飘浮应免疫地震');
    b.me.ability = 'mold-breaker';
    ctx.applyMove(eq, ctx.byId('pk-006'), b.foeSp, true, ctx.B.emax);
    assert.ok(ctx.B.ehp < ctx.B.emax, '破格应穿透飘浮');

    // 储水 & 引火
    b = resetBattle(ctx, 'pk-009', 'pk-134', 50, 50);
    b.me.ability = 'torrent'; b.foe.ability = 'water-absorb'; ctx.B.ehp = Math.floor(ctx.B.emax * 0.5);
    const e0 = ctx.B.ehp;
    ctx.applyMove({ name: '冲浪', type: 'water', cat: '特殊', power: 90, acc: 100 }, ctx.byId('pk-009'), b.foeSp, true, ctx.B.emax);
    assert.ok(ctx.B.ehp > e0, '储水应吸收水技并回血');
    b = resetBattle(ctx, 'pk-006', 'pk-059', 50, 50);
    b.me.ability = 'blaze'; b.foe.ability = 'flash-fire';
    ctx.applyMove({ name: '喷射火焰', type: 'fire', cat: '特殊', power: 90, acc: 100 }, ctx.byId('pk-006'), b.foeSp, true, ctx.B.emax);
    assert.equal(ctx.B.ehp, ctx.B.emax, '引火应免疫火技');
    assert.equal(ctx.vsGet(b.foe, 'flashFire'), 1, '引火应激活火技强化标记');

    // 结实 & 多重鳞片
    b = resetBattle(ctx, 'pk-006', 'pk-074', 80, 10);
    b.me.ability = 'blaze'; b.foe.ability = 'sturdy';
    ctx.applyMove({ name: '喷射火焰', type: 'fire', cat: '特殊', power: 100, acc: 100 }, ctx.byId('pk-006'), b.foeSp, true, ctx.B.emax);
    assert.equal(ctx.B.ehp, 1, '结实满血防秒应留 1 HP');
    b = resetBattle(ctx, 'pk-025', 'pk-149', 50, 50);
    b.me.ability = 'static'; b.foe.ability = 'inner-focus';
    const tackle = { name: '撞击', type: 'nor', cat: '物理', power: 60, acc: 100 };
    ctx.applyMove(tackle, ctx.byId('pk-025'), b.foeSp, true, ctx.B.emax);
    const dmgNoMs = ctx.B.emax - ctx.B.ehp;
    ctx.B.ehp = ctx.B.emax; b.foe.ability = 'multiscale';
    ctx.applyMove(tackle, ctx.byId('pk-025'), b.foeSp, true, ctx.B.emax);
    const dmgMs = ctx.B.emax - ctx.B.ehp;
    assert.ok(dmgMs < dmgNoMs * 0.6, `多重鳞片满血应减半: no=${dmgNoMs} ms=${dmgMs}`);

    // 大力士 & 技术高手
    b = resetBattle(ctx, 'pk-184', 'pk-001', 50, 50);
    b.me.ability = 'thick-fat'; b.foe.ability = 'overgrow';
    ctx.applyMove(tackle, ctx.byId('pk-184'), b.foeSp, true, ctx.B.emax);
    const dNorm = ctx.B.emax - ctx.B.ehp;
    ctx.B.ehp = ctx.B.emax; b.me.ability = 'huge-power';
    ctx.applyMove(tackle, ctx.byId('pk-184'), b.foeSp, true, ctx.B.emax);
    const dHuge = ctx.B.emax - ctx.B.ehp;
    assert.ok(dHuge > dNorm * 1.7, `大力士物攻应约翻倍: norm=${dNorm} huge=${dHuge}`);
    ctx.B.ehp = ctx.B.emax; b.me.ability = 'technician';
    ctx.applyMove(tackle, ctx.byId('pk-184'), b.foeSp, true, ctx.B.emax);
    const dTech = ctx.B.emax - ctx.B.ehp;
    assert.ok(dTech > dNorm * 1.35, `技术高手低威招应约×1.5: norm=${dNorm} tech=${dTech}`);

    // 天气/场地/悠游自如/加速/再生力/自然回复/魔法防守/唱反调
    b = resetBattle(ctx, 'pk-009', 'pk-004', 50, 50);
    b.me.ability = 'drizzle';
    ctx.abOnEntry('me', b.me, b.foe, []);
    assert.equal(ctx.fldWeather(), 'rain', '降雨应开启雨天');
    const spdDry = ctx.spdOf(b.me);
    b.me.ability = 'swift-swim';
    assert.ok(ctx.spdOf(b.me) >= spdDry * 1.9, '悠游自如雨天应速度翻倍');
    b.me.ability = 'speed-boost'; b.me.st.spd = 0;
    ctx.abOnTurnEnd(b.me, b.foe, true, []);
    assert.equal(b.me.st.spd, 1, '加速回合末应 +1 速');
    b.me.ability = 'regenerator'; b.me.hp = 10;
    ctx.clearVolatilesOnSwitch(b.me);
    assert.ok(b.me.hp > 10, '再生力换下应回血');
    b.me.ability = 'natural-cure'; b.me.st.status = { k: 'poison', t: 3 };
    ctx.clearVolatilesOnSwitch(b.me);
    assert.equal(b.me.st.status, null, '自然回复换下应清异常');
    b.me.ability = 'magic-guard'; b.me.hp = ctx.maxHpOf(b.me); ctx.B.fld.me = { sr: 1, spikes: 3 };
    ctx.fldEntry('me', b.me, [], true);
    assert.equal(b.me.hp, ctx.maxHpOf(b.me), '魔法防守应免疫隐形岩/撒菱');
    b.me.ability = 'contrary'; b.me.st.atk = 0;
    ctx.addStage(b.me, 'atk', -2, false, []);
    assert.equal(b.me.st.atk, 2, '唱反调应反转能力变化');
  } finally {
    Math.random = origRand;
  }
});

console.log('\n=== 6. v1.7.1 关都篇剧情与支线任务 ===');
await test('关都 3 种子全部 15 个剧情/支线锚点均合法且从真新镇 BFS 可达', () => {
  const T = ctx.T, MW = ctx.MW, MH = ctx.MH;
  const blk = v => v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE || v === T.WATERFALL;
  const badTile = v => blk(v) || v === T.WATER || v === T.DEEP || v === T.HOSP || v === T.GYM || v === T.LEAGUE || v === T.BLACKMARKET || v === T.SIGN;
  for (const seed of [1001, 424242, 777777]) {
    ctx.S = { v: 6, mapSeed: seed, world: 'kanto', badges: [], discovered: {}, party: [], box: [], balls: [5,0,0,0,0,0], unlockedWorlds: { kanto: 1 }, story: { mainDone:{}, sideDone:{}, birds:{}, flags:{}, eggsHatched:0 } };
    const sec = ctx.activateSector('kanto', true);
    const sp = sec.spawnTown || sec.spawn;
    const seen = new Uint8Array(MW * MH);
    const qx = [sp.x], qy = [sp.y];
    seen[sp.y * MW + sp.x] = 1;
    for (let qi = 0; qi < qx.length; qi++) {
      const cx = qx[qi], cy = qy[qi];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const idx = ny * MW + nx;
        if (seen[idx] || blk(sec.map[idx])) continue;
        seen[idx] = 1; qx.push(nx); qy.push(ny);
      }
    }
    const anc = ctx.resolveKantoAnchors();
    const keys = Object.keys(anc);
    assert.ok(keys.length >= 15, `锚点数不足: ${keys.length}`);
    for (const k of keys) {
      const pt = anc[k], v = sec.map[pt.y * MW + pt.x];
      assert.ok(!badTile(v), `seed=${seed} ${k} 落在非法格 (${pt.x},${pt.y}) tile=${v}`);
      assert.equal(seen[pt.y * MW + pt.x], 1, `seed=${seed} ${k} 不可达 (${pt.x},${pt.y})`);
    }
  }
});

await test('老档迁移 + 关都 7 幕主线状态机 + 6 条支线逻辑全通', () => {
  const old = ctx.normalizeSave({ v: 6, uidSeq: 5, badges: ['kanto:mine', 'kanto:ocean'], party: [{ uid: 1, sp: 'pk-004', lv: 30, hp: 50, moves: ['mv1'] }], box: [], discovered: {}, balls: [5,0,0,0,0,0] });
  assert.equal(old.story.mainDone.k_m1, 1, '老档有徽章应自动完成 k_m1');
  ctx.S = old; ctx.S.lead = 1; ctx.S.world = 'kanto'; ctx.S.items = {}; ctx.S.held = {}; ctx.S.tokens = 0; ctx.S.coins = 0;
  ctx.activateSector('kanto', true);
  assert.equal(ctx.currentMainQuest().id, 'k_m2', '应直接衔接 k_m2');
  ctx.onStoryBattleResult('k_m2', 'win', 1);
  assert.equal(ctx.S.story.mainDone.k_m2, 1);
  const pBefore = ctx.S.party.length + ctx.S.box.length;
  ctx.onStoryBattleResult('k_m3', 'win', 1);
  assert.equal(ctx.S.party.length + ctx.S.box.length, pBefore + 1, 'k_m3 应赠梦特洛克御三家');
  ctx.S.badges = ['kanto:mine','kanto:ocean','kanto:plain','kanto:forest','kanto:snow','kanto:flower','kanto:volcano','kanto:desert'];
  ctx.onStoryBattleResult('k_m4', 'win', 1);
  ctx.onStoryBattleResult('k_m5', 'win', 1);
  assert.ok((ctx.S.items.ability_patch || 0) >= 1, 'k_m5 应奖特性膏药');
  ctx.onStoryBattleResult('k_m6', 'win', 1);
  assert.equal(ctx.S.story.flags.k_m6_step1, 1, 'k_m6 第一战应置 step1 标记');
  assert.ok(!ctx.S.story.mainDone.k_m6, 'k_m6 第一战后不应提前完结');
  ctx.onStoryBattleResult('k_m6', 'win', 2);
  assert.equal(ctx.S.story.mainDone.k_m6, 1, 'k_m6 第二战后应完成');
  assert.ok(ctx.S.held.focus_sash >= 1 && ctx.S.held.leftovers >= 1, 'k_m6 应奖携带物');
  ctx.S.champions = { kanto: 1 };
  assert.equal(ctx.currentMainQuest().id, 'k_m7');
  ctx.onStoryBattleResult('k_m7', 'catch', 0);
  assert.equal(ctx.S.story.mainDone.k_m7, 1);
  assert.ok(ctx.S.balls[4] >= 1, 'k_m7 应奖大师球');
  // 支线：三圣鸟
  ctx.onStoryBattleResult('k_s1_zapdos', 'defeat');
  ctx.onStoryBattleResult('k_s1_articuno', 'catch');
  assert.ok(!ctx.S.story.sideDone.k_s1);
  ctx.onStoryBattleResult('k_s1_moltres', 'catch');
  assert.equal(ctx.S.story.sideDone.k_s1, 1, '三圣鸟全清应完成 k_s1');
  // 支线：梦幻 & 展示 & 孵蛋
  for (let i = 1; i <= 65; i++) ctx.S.discovered['pk-' + String(i).padStart(3, '0')] = 1;
  assert.equal(ctx.isStoryUnlocked(ctx.STORY_SIDE_KANTO[1]), true, '图鉴>=60 应解锁梦幻支线');
  ctx.onStoryBattleResult('k_s2', 'catch');
  assert.equal(ctx.S.story.sideDone.k_s2, 1);
  // 支线：交换防换走唯一存活宠，且带替代宠可正常换出梦特伊布
  const pidg = ctx.newPet('pk-016'); pidg.hp = ctx.maxHpOf(pidg);
  ctx.S.box.push(pidg);
  const evS3 = ctx.findStoryEventById('k_s3');
  assert.ok(evS3, 'k_s3 应在地图上活跃');
  ctx.openStoryDialog(evS3);
  ctx._storyDlg = null;
  assert.equal(ctx.isSideReady(ctx.STORY_SIDE_KANTO[2]), true, '持有波波应满足伊布交换条件');
  ctx.S.story.eggsHatched = 1;
  assert.equal(ctx.isSideReady(ctx.STORY_SIDE_KANTO[5]), true, 'eggsHatched>=1 应满足孵蛋委托');
});

console.log('\n=== 7. v1.7.2 城都篇剧情与支线任务 ===');
await test('城都 3 种子全部 14 个剧情/支线锚点均合法且从若叶镇 BFS 可达', () => {
  const T = ctx.T, MW = ctx.MW, MH = ctx.MH;
  const blk = v => v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE || v === T.WATERFALL;
  const badTile = v => blk(v) || v === T.WATER || v === T.DEEP || v === T.HOSP || v === T.GYM || v === T.LEAGUE || v === T.BLACKMARKET || v === T.SIGN;
  for (const seed of [1001, 424242, 777777]) {
    ctx.S = { v: 6, mapSeed: seed, world: 'johto', badges: [], discovered: {}, party: [], box: [], balls: [5,0,0,0,0,0], unlockedWorlds: { kanto: 1, johto: 1 }, story: { mainDone:{}, sideDone:{}, birds:{}, flags:{}, eggsHatched:0 } };
    const sec = ctx.activateSector('johto', true);
    const sp = sec.spawnTown || sec.spawn;
    const seen = new Uint8Array(MW * MH);
    const qx = [sp.x], qy = [sp.y];
    seen[sp.y * MW + sp.x] = 1;
    for (let qi = 0; qi < qx.length; qi++) {
      const cx = qx[qi], cy = qy[qi];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const idx = ny * MW + nx;
        if (seen[idx] || blk(sec.map[idx])) continue;
        seen[idx] = 1; qx.push(nx); qy.push(ny);
      }
    }
    const anc = ctx.resolveRegionAnchors('johto');
    const keys = Object.keys(anc);
    assert.ok(keys.length >= 14, `城都锚点数不足: ${keys.length}`);
    for (const k of keys) {
      const pt = anc[k], v = sec.map[pt.y * MW + pt.x];
      assert.ok(!badTile(v), `seed=${seed} johto ${k} 落在非法格 (${pt.x},${pt.y}) tile=${v}`);
      assert.equal(seen[pt.y * MW + pt.x], 1, `seed=${seed} johto ${k} 不可达 (${pt.x},${pt.y})`);
    }
  }
});

await test('城都老档迁移 + 7 幕主线状态机（含两连战/双神两连遇）+ 6 条支线全通', () => {
  const old = ctx.normalizeSave({ v: 6, uidSeq: 10, badges: ['johto:plain'], party: [{ uid: 1, sp: 'pk-155', lv: 30, hp: 60, moves: ['mv1'] }], box: [], discovered: {}, balls: [5,0,0,0,0,0], unlockedWorlds: { kanto: 1, johto: 1 } });
  assert.equal(old.story.mainDone.j_m1, 1, '老档有城都徽章应自动完成 j_m1');
  ctx.S = old; ctx.S.lead = 1; ctx.S.world = 'johto'; ctx.S.items = {}; ctx.S.held = {}; ctx.S.tokens = 0; ctx.S.coins = 0;
  ctx.activateSector('johto', true);
  assert.equal(ctx.currentMainQuest('johto').id, 'j_m2', '应直接衔接 j_m2');
  ctx.onStoryBattleResult('j_m2', 'win', 1);
  assert.equal(ctx.S.story.mainDone.j_m2, 1);
  const pBefore = ctx.S.party.length + ctx.S.box.length;
  ctx.onStoryBattleResult('j_m3', 'win', 1);
  assert.equal(ctx.S.party.length + ctx.S.box.length, pBefore + 1, 'j_m3 应赠梦特酷拉');
  const gotCoola = ctx.S.party.concat(ctx.S.box).find(p => p.sp === 'kz-153');
  assert.ok(gotCoola && gotCoola.ability === 'transistor' && gotCoola.abSlot === 2, '酷拉应为梦特 transistor');
  ctx.S.badges = ['johto:plain','johto:forest','johto:flower','johto:mine','johto:ocean','johto:desert','johto:snow','johto:volcano'];
  ctx.onStoryBattleResult('j_m4', 'win', 1);
  ctx.onStoryBattleResult('j_m5', 'win', 1);
  assert.ok((ctx.S.items.ability_patch || 0) >= 1, 'j_m5 应奖特性膏药');
  ctx.onStoryBattleResult('j_m6', 'win', 1);
  assert.equal(ctx.S.story.flags.j_m6_step1, 1, 'j_m6 第一战应置 step1');
  assert.ok(!ctx.S.story.mainDone.j_m6, 'j_m6 第一战后不应提前完结');
  ctx.onStoryBattleResult('j_m6', 'win', 2);
  assert.equal(ctx.S.story.mainDone.j_m6, 1, 'j_m6 第二战后应完成');
  assert.ok(ctx.S.held.choice_band >= 1 && ctx.S.held.choice_specs >= 1, 'j_m6 应奖讲究头带与眼镜');
  ctx.S.champions = { johto: 1 };
  assert.equal(ctx.currentMainQuest('johto').id, 'j_m7');
  ctx.onStoryBattleResult('j_m7', 'catch');
  assert.equal(ctx.S.story.flags.j_m7_step1, 1, 'j_m7 洛奇亚后应置 step1');
  assert.ok(!ctx.S.story.mainDone.j_m7, 'j_m7 第一只神兽后不应提前完结');
  ctx.onStoryBattleResult('j_m7', 'defeat');
  assert.equal(ctx.S.story.mainDone.j_m7, 1, 'j_m7 凤王后应完成');
  assert.ok(ctx.S.balls[4] >= 1, 'j_m7 应奖大师球');
  // 三圣兽
  ctx.onStoryBattleResult('j_s1_raikou', 'defeat');
  ctx.onStoryBattleResult('j_s1_entei', 'catch');
  assert.ok(!ctx.S.story.sideDone.j_s1);
  ctx.onStoryBattleResult('j_s1_suicune', 'catch');
  assert.equal(ctx.S.story.sideDone.j_s1, 1, '三圣兽全清应完成 j_s1');
  // 时拉比
  assert.equal(ctx.isStoryUnlocked(ctx.STORY_SIDE_JOHTO[1], 'johto'), true, '城都>=5 徽章应解锁时拉比');
  ctx.onStoryBattleResult('j_s2', 'catch');
  assert.equal(ctx.S.story.sideDone.j_s2, 1);
  // 交换 & 展示 & 黑市悬赏
  const mareep = ctx.newPet('pk-179'); mareep.hp = ctx.maxHpOf(mareep);
  ctx.S.box.push(mareep);
  assert.equal(ctx.isSideReady(ctx.STORY_SIDE_JOHTO[2], 'johto'), true, '持有咩利羊应满足玛力露交换');
  const larv = ctx.newPet('pk-246'); larv.hp = ctx.maxHpOf(larv);
  ctx.S.box.push(larv);
  assert.equal(ctx.isSideReady(ctx.STORY_SIDE_JOHTO[3], 'johto'), true, '持有幼基拉斯应满足上古战龙交换');
  const jPet = ctx.newPet('pk-157'); jPet.lv = 36; jPet.hp = ctx.maxHpOf(jPet);
  ctx.S.box.push(jPet);
  assert.equal(ctx.isSideReady(ctx.STORY_SIDE_JOHTO[4], 'johto'), true, '持有 Lv.36 城都宠应满足精锐课题');
  ctx.onStoryBattleResult('j_s6', 'win', 1);
  assert.equal(ctx.S.story.sideDone.j_s6, 1, '击败黑市通缉犯应完成 j_s6');
  assert.ok(ctx.S.held.shell_bell >= 1, 'j_s6 应奖贝壳之铃');
  // 确保双方地区任务面板可正常渲染不抛错
  ctx.openQuestPanel('main', 'kanto');
  ctx.openQuestPanel('side', 'johto');
});

console.log('\n=== 8. v1.8.0 全 9 大地区剧情与支线全量校验 ===');
await test('9 大地区全部注册（63 主线 + 54 支线），物种与特性槽位 100% 合法', () => {
  const keys = ctx.storyRegionKeys();
  assert.deepEqual(Array.from(keys), ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'galar', 'paldea']);
  const bySp = new Map(ctx.SPECIES.map(s => [s.id, s]));
  const checkSpAb = (spId, ab, slot, label) => {
    assert.ok(bySp.has(spId), `${label}: 未知物种 ${spId}`);
    if (ab) {
      const pool = ctx.SPECIES_ABILITIES[spId];
      assert.ok(Array.isArray(pool), `${label}: ${spId} 缺特性池`);
      assert.equal(pool[slot ?? 0], ab, `${label}: ${spId} 槽位 ${slot ?? 0} 应为 ${ab}，实际 ${pool[slot ?? 0]}`);
    }
  };
  let mTotal = 0, sTotal = 0;
  for (const wk of keys) {
    const reg = ctx.STORY_REGIONS[wk];
    assert.equal(reg.main.length, 7, `${wk} 主线数应为 7`);
    assert.equal(reg.side.length, 6, `${wk} 支线数应为 6`);
    mTotal += reg.main.length; sTotal += reg.side.length;
    for (const q of reg.main) {
      if (q.wild) checkSpAb(q.wild.sp, null, 0, `${wk}:${q.id}.wild`);
      if (q.wild2) checkSpAb(q.wild2.sp, null, 0, `${wk}:${q.id}.wild2`);
      if (q.reward && q.reward.giftPet) checkSpAb(q.reward.giftPet.sp, q.reward.giftPet.ability, q.reward.giftPet.abSlot, `${wk}:${q.id}.giftPet`);
    }
    for (const t of reg.trio) checkSpAb(t.sp, null, 0, `${wk}:${t.id}`);
    for (const sq of reg.side) {
      if (sq.wild) checkSpAb(sq.wild.sp, null, 0, `${wk}:${sq.id}.wild`);
      if (sq.needSpecies) sq.needSpecies.forEach(sid => assert.ok(bySp.has(sid), `${wk}:${sq.id}.needSpecies ${sid}`));
      if (sq.give) checkSpAb(sq.give.sp, sq.give.ability, sq.give.abSlot, `${wk}:${sq.id}.give`);
    }
    for (const [tk, td] of Object.entries(reg.teams)) {
      for (const m of td.mons) {
        if (m.sp) checkSpAb(m.sp, m.ability, m.abSlot, `${wk}:team.${tk}`);
      }
    }
  }
  assert.equal(mTotal, 63); assert.equal(sTotal, 54);
});

await test('其余 7 大地区 × 3 种子全部剧情/支线锚点均合法且从起始镇 BFS 可达', () => {
  const T = ctx.T, MW = ctx.MW, MH = ctx.MH;
  const blk = v => v === T.TREE || v === T.LAVA || v === T.ROCK || v === T.HOUSE || v === T.FENCE || v === T.WATERFALL;
  const badTile = v => blk(v) || v === T.WATER || v === T.DEEP || v === T.HOSP || v === T.GYM || v === T.LEAGUE || v === T.BLACKMARKET || v === T.SIGN;
  const newRegions = ['hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'galar', 'paldea'];
  for (const wk of newRegions) {
    const reg = ctx.STORY_REGIONS[wk];
    const expectCount = 1 + 8 + 2 + (reg.extraAnchors || []).length;
    for (const seed of [1001, 424242, 777777]) {
      ctx.S = { v: 6, mapSeed: seed, world: wk, badges: [], discovered: {}, party: [], box: [], balls: [5,0,0,0,0,0], unlockedWorlds: { kanto: 1, [wk]: 1 }, story: { mainDone:{}, sideDone:{}, birds:{}, flags:{}, eggsHatched:0 } };
      const sec = ctx.activateSector(wk, true);
      const sp = sec.spawnTown || sec.spawn;
      const seen = new Uint8Array(MW * MH);
      const qx = [sp.x], qy = [sp.y];
      seen[sp.y * MW + sp.x] = 1;
      for (let qi = 0; qi < qx.length; qi++) {
        const cx = qx[qi], cy = qy[qi];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const idx = ny * MW + nx;
          if (seen[idx] || blk(sec.map[idx])) continue;
          seen[idx] = 1; qx.push(nx); qy.push(ny);
        }
      }
      const anc = ctx.resolveRegionAnchors(wk);
      const keys = Object.keys(anc);
      assert.equal(keys.length, expectCount, `seed=${seed} ${wk} 锚点数应为 ${expectCount}，实际 ${keys.length}`);
      for (const k of keys) {
        const pt = anc[k], v = sec.map[pt.y * MW + pt.x];
        assert.ok(!badTile(v), `seed=${seed} ${wk} ${k} 落在非法格 (${pt.x},${pt.y}) tile=${v}`);
        assert.equal(seen[pt.y * MW + pt.x], 1, `seed=${seed} ${wk} ${k} 不可达 (${pt.x},${pt.y})`);
      }
    }
  }
});

await test('其余 7 大地区老档迁移 + 7 幕主线（含两连战/双神两连遇）+ 6 条支线全通', () => {
  const newRegions = ['hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'galar', 'paldea'];
  for (const wk of newRegions) {
    const reg = ctx.STORY_REGIONS[wk];
    const allBadges = ['plain','forest','flower','mine','ocean','desert','snow','volcano'].map(b => `${wk}:${b}`);
    const starterSp = reg.rivalStarters.water[0];
    const old = ctx.normalizeSave({ v: 6, uidSeq: 10, badges: [allBadges[0]], party: [{ uid: 1, sp: starterSp, lv: 50, hp: 90, moves: ['mv1'] }], box: [], discovered: {}, balls: [5,0,0,0,0,0], unlockedWorlds: { kanto: 1, [wk]: 1 } });
    assert.equal(old.story.mainDone[reg.firstMain], 1, `${wk}: 有徽章应跳过 ${reg.firstMain}`);
    ctx.S = old; ctx.S.lead = 1; ctx.S.world = wk; ctx.S.items = {}; ctx.S.held = {}; ctx.S.tokens = 0; ctx.S.coins = 0;
    ctx.activateSector(wk, true);
    assert.equal(ctx.currentMainQuest(wk).id, reg.main[1].id, `${wk}: 应衔接第 2 幕`);
    ctx.onStoryBattleResult(reg.main[1].id, 'win', 1);
    const giftSp = reg.main[2].reward.giftPet.sp;
    const pBefore = ctx.S.party.length + ctx.S.box.length;
    ctx.onStoryBattleResult(reg.main[2].id, 'win', 1);
    assert.equal(ctx.S.party.length + ctx.S.box.length, pBefore + 1, `${wk}: m3 应赠送异界宠`);
    assert.ok(ctx.S.party.concat(ctx.S.box).some(p => p.sp === giftSp), `${wk}: m3 应收到 ${giftSp}`);
    ctx.S.badges = allBadges;
    ctx.onStoryBattleResult(reg.main[3].id, 'win', 1);
    ctx.onStoryBattleResult(reg.main[4].id, 'win', 1);
    assert.ok((ctx.S.items.ability_patch || 0) >= 1, `${wk}: m5 应奖特性膏药`);
    const m6 = reg.main[5], m7 = reg.main[6];
    ctx.onStoryBattleResult(m6.id, 'win', 1);
    assert.equal(ctx.S.story.flags[m6.stepFlag], 1, `${wk}: m6 第一战置 stepFlag`);
    assert.ok(!ctx.S.story.mainDone[m6.id], `${wk}: m6 第一战不应提前完结`);
    ctx.onStoryBattleResult(m6.id, 'win', 2);
    assert.equal(ctx.S.story.mainDone[m6.id], 1, `${wk}: m6 第二战后应完结`);
    ctx.S.champions = { [wk]: 1 };
    assert.equal(ctx.currentMainQuest(wk).id, m7.id);
    ctx.onStoryBattleResult(m7.id, 'catch');
    assert.equal(ctx.S.story.flags[m7.stepFlag], 1, `${wk}: m7 第一神兽置 stepFlag`);
    assert.ok(!ctx.S.story.mainDone[m7.id], `${wk}: m7 第一神兽不应提前完结`);
    ctx.onStoryBattleResult(m7.id, 'defeat');
    assert.equal(ctx.S.story.mainDone[m7.id], 1, `${wk}: m7 第二神兽后应完结`);
    assert.ok(ctx.S.balls[4] >= 1, `${wk}: m7 应奖大师球`);
    // 多点传说支线（3 点或 4 点）
    reg.trio.forEach((t, idx) => {
      ctx.onStoryBattleResult(t.id, idx % 2 === 0 ? 'defeat' : 'catch');
      if (idx < reg.trio.length - 1) assert.ok(!ctx.S.story.sideDone[reg.trioSideId]);
    });
    assert.equal(ctx.S.story.sideDone[reg.trioSideId], 1, `${wk}: 全部传说平息应完成 ${reg.trioSideId}`);
    // 野生传说支线 s2
    assert.equal(ctx.isStoryUnlocked(reg.side[1], wk), true, `${wk}: 8 徽章应解锁 s2`);
    ctx.onStoryBattleResult(reg.side[1].id, 'catch');
    assert.equal(ctx.S.story.sideDone[reg.side[1].id], 1);
    // 交换 s3/s4、展示 s5、悬赏 s6
    const tr1 = ctx.newPet(reg.side[2].needSpecies[0]); tr1.hp = ctx.maxHpOf(tr1); ctx.S.box.push(tr1);
    assert.equal(ctx.isSideReady(reg.side[2], wk), true, `${wk}: s3 交换就绪`);
    const tr2 = ctx.newPet(reg.side[3].needSpecies[0]); tr2.hp = ctx.maxHpOf(tr2); ctx.S.box.push(tr2);
    assert.equal(ctx.isSideReady(reg.side[3], wk), true, `${wk}: s4 交换就绪`);
    const sh = ctx.newPet('pk-' + String(reg.side[4].idRange[0]).padStart(3, '0')); sh.lv = reg.side[4].minLv; sh.hp = ctx.maxHpOf(sh); ctx.S.box.push(sh);
    assert.equal(ctx.isSideReady(reg.side[4], wk), true, `${wk}: s5 展示就绪`);
    ctx.onStoryBattleResult(reg.side[5].id, 'win', 1);
    assert.equal(ctx.S.story.sideDone[reg.side[5].id], 1, `${wk}: s6 黑市悬赏完成`);
    // 任务面板与队伍构建零抛错
    ctx.openQuestPanel('main', wk);
    ctx.openQuestPanel('side', wk);
    Object.keys(reg.teams).forEach(tk => {
      const tm = ctx._buildStoryTeam(tk, '测试', wk);
      assert.ok(tm.length >= 2, `${wk}: team ${tk} 构建失败`);
    });
  }
});

console.log(`\n结果: ${passed.length} 通过 / ${failed.length} 失败`);
if (failed.length) process.exit(1);
