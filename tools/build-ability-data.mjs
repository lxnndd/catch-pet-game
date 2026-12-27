// 从 PokéAPI 官方 CSV 生成 app/site/data/ability-data.js（100% 覆盖 1,025 只宝可梦 + 446 只洛克宠）
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const GAME_DATA = path.join(ROOT, 'app', 'site', 'data', 'game-data.js');
const OUT_FILE = path.join(ROOT, 'app', 'site', 'data', 'ability-data.js');
const BASE = 'https://cdn.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv/';

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        if (row.length || cell) { row.push(cell); rows.push(row); }
        row = []; cell = '';
      } else cell += ch;
    }
  }
  if (row.length || cell) { row.push(cell); rows.push(row); }
  return rows;
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 每个属性对应的官方特性池（确保洛克精灵特性与属性主题契合，且全部来自官方 284 特性）
const TYPE_AB_POOL = {
  fire:    { r: ['blaze', 'flash-fire', 'flame-body', 'magma-armor', 'white-smoke', 'drought'], h: ['solar-power', 'drought', 'sheer-force', 'turboblaze', 'well-baked-body', 'thermal-exchange'] },
  water:   { r: ['torrent', 'swift-swim', 'water-absorb', 'rain-dish', 'hydration', 'water-veil', 'shell-armor'], h: ['drizzle', 'storm-drain', 'dry-skin', 'regenerator', 'water-bubble', 'adaptability'] },
  grass:   { r: ['overgrow', 'chlorophyll', 'leaf-guard', 'sap-sipper', 'natural-cure', 'effect-spore'], h: ['grassy-surge', 'regenerator', 'contrary', 'thick-fat', 'magic-guard', 'triage'] },
  elec:    { r: ['static', 'lightning-rod', 'volt-absorb', 'motor-drive', 'minus', 'plus'], h: ['electric-surge', 'galvanize', 'transistor', 'surge-surfer', 'no-guard', 'competitive'] },
  dragon:  { r: ['intimidate', 'shed-skin', 'marvel-scale', 'mold-breaker', 'inner-focus', 'rough-skin'], h: ['multiscale', 'sheer-force', 'dragons-maw', 'adaptability', 'tough-claws', 'contrary'] },
  ghost:   { r: ['levitate', 'cursed-body', 'infiltrator', 'pressure', 'insomnia', 'frisk'], h: ['shadow-shield', 'prankster', 'magic-guard', 'mummy', 'aftermath', 'good-as-gold'] },
  fight:   { r: ['guts', 'iron-fist', 'inner-focus', 'steadfast', 'no-guard', 'scrappy'], h: ['defiant', 'justified', 'moxie', 'technician', 'tough-claws', 'sheer-force'] },
  steel:   { r: ['sturdy', 'clear-body', 'iron-barbs', 'filter', 'heavy-metal', 'battle-armor'], h: ['steelworker', 'light-metal', 'mirror-armor', 'full-metal-body', 'regenerator', 'magic-guard'] },
  ice:     { r: ['snow-cloak', 'ice-body', 'slush-rush', 'thick-fat', 'inner-focus', 'oblivious'], h: ['snow-warning', 'ice-scales', 'refrigerate', 'magic-guard', 'technician', 'slush-rush'] },
  ground:  { r: ['sand-veil', 'sand-rush', 'sand-force', 'hyper-cutter', 'arena-trap', 'dry-skin'], h: ['sand-stream', 'earth-eater', 'sheer-force', 'mold-breaker', 'intimidate', 'water-compaction'] },
  rock:    { r: ['sturdy', 'rock-head', 'solid-rock', 'weak-armor', 'sand-force', 'battle-armor'], h: ['sand-stream', 'rocky-payload', 'sheer-force', 'unburden', 'magic-guard', 'sand-rush'] },
  poison:  { r: ['poison-point', 'immunity', 'poison-touch', 'liquid-ooze', 'stench', 'shed-skin'], h: ['regenerator', 'merciless', 'corrosion', 'magic-guard', 'sheer-force', 'toxic-chain'] },
  psychic: { r: ['synchronize', 'inner-focus', 'trace', 'forewarn', 'magic-guard', 'own-tempo'], h: ['magic-bounce', 'psychic-surge', 'tinted-lens', 'analytic', 'competitive', 'unaware'] },
  bug:     { r: ['swarm', 'compound-eyes', 'shield-dust', 'shed-skin', 'tinted-lens', 'hyper-cutter'], h: ['speed-boost', 'technician', 'tough-claws', 'prankster', 'skill-link', 'regenerator'] },
  flying:  { r: ['keen-eye', 'big-pecks', 'tangled-feet', 'intimidate', 'early-bird', 'unburden'], h: ['gale-wings', 'aerilate', 'defiant', 'magic-guard', 'serene-grace', 'no-guard'] },
  dark:    { r: ['intimidate', 'moxie', 'infiltrator', 'pressure', 'inner-focus', 'pickpocket'], h: ['prankster', 'justified', 'defiant', 'tough-claws', 'sheer-force', 'adaptability'] },
  fairy:   { r: ['cute-charm', 'serene-grace', 'natural-cure', 'sweet-veil', 'magic-guard', 'healer'], h: ['pixilate', 'misty-surge', 'competitive', 'unaware', 'prankster', 'regenerator'] },
  nor:     { r: ['technician', 'adaptability', 'guts', 'pickup', 'quick-feet', 'keen-eye', 'limber'], h: ['scrappy', 'fur-coat', 'huge-power', 'serene-grace', 'magic-guard', 'simple'] },
};

const KZ_STARTER_AB = {
  grass: ['overgrow', 'chlorophyll', 'grassy-surge'],
  fire:  ['blaze', 'flash-fire', 'drought'],
  water: ['torrent', 'swift-swim', 'drizzle'],
};

async function fetchText(name) {
  const res = await fetch(BASE + name, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${name}`);
  return res.text();
}

function loadGameData() {
  const src = readFileSync(GAME_DATA, 'utf8');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'game-data.js' });
  return { SPECIES: ctx.SPECIES, EVO: ctx.EVO };
}

function buildRootMap(EVO) {
  const parentOf = {};
  for (const [fromId, ev] of Object.entries(EVO)) {
    if (!ev) continue;
    const tos = Array.isArray(ev.to) ? ev.to : [ev.to];
    for (const t of tos) {
      if (!parentOf[t]) parentOf[t] = fromId;
    }
  }
  return function rootOf(id) {
    let cur = id, guard = 0;
    while (parentOf[cur] && guard++ < 10) cur = parentOf[cur];
    return cur;
  };
}

function pickUnique(pool, seed, excludeSet) {
  if (!pool || !pool.length) return null;
  for (let off = 0; off < pool.length; off++) {
    const cand = pool[(seed + off) % pool.length];
    if (!excludeSet.has(cand)) return cand;
  }
  return pool[seed % pool.length];
}

function assignKzAbilities(sp, rootSp, availableSet) {
  const spIdNum = parseInt(String(rootSp.id).slice(3), 10) || 0;
  // 洛克御三家家族（kz-001..009）使用对应御三家经典特性
  if (spIdNum >= 1 && spIdNum <= 9) {
    const tKey = rootSp.type === 'grass' || rootSp.type === 'fire' || rootSp.type === 'water' ? rootSp.type : 'grass';
    const preset = KZ_STARTER_AB[tKey];
    if (preset && preset.every(x => availableSet.has(x))) return preset.slice();
  }
  const h = hashStr(rootSp.id);
  const t1 = TYPE_AB_POOL[sp.type] || TYPE_AB_POOL[rootSp.type] || TYPE_AB_POOL.nor;
  const t2 = (sp.type2 && TYPE_AB_POOL[sp.type2]) ? TYPE_AB_POOL[sp.type2] : t1;
  const rPool1 = t1.r.filter(x => availableSet.has(x));
  const rPool2 = t2.r.filter(x => availableSet.has(x));
  const hPool = [...t1.h, ...t2.h].filter(x => availableSet.has(x));
  const used = new Set();
  const r1 = pickUnique(rPool1, h, used) || pickUnique(TYPE_AB_POOL.nor.r.filter(x => availableSet.has(x)), h, used);
  if (r1) used.add(r1);
  // 物理/特攻/坦克倾向影响第二槽与隐藏槽偏好
  const atkDom = (sp.a || 0) >= (sp.spa || 0) + 15;
  const spaDom = (sp.spa || 0) >= (sp.a || 0) + 15;
  let r2 = pickUnique(rPool2, (h >>> 4) + (atkDom ? 1 : spaDom ? 2 : 0), used);
  if (!r2 || r2 === r1) r2 = pickUnique(rPool1, h >>> 7, used);
  if (r2 && r2 !== r1) used.add(r2); else r2 = null;
  let hd = pickUnique(hPool, (h >>> 11) + (sp.rarity >= 2 ? 3 : 0), used);
  if (hd && used.has(hd)) hd = null;
  if (r2 && hd) return [r1, r2, hd];
  if (hd) return [r1, null, hd];
  if (r2) return [r1, r2];
  return [r1];
}

async function main() {
  console.log('拉取 PokéAPI 官方特性 CSV...');
  const [abT, nmT, flT, paT] = await Promise.all([
    fetchText('abilities.csv'),
    fetchText('ability_names.csv'),
    fetchText('ability_flavor_text.csv'),
    fetchText('pokemon_abilities.csv'),
  ]);
  const abRows = parseCsv(abT).slice(1);
  const nmRows = parseCsv(nmT).slice(1);
  const flRows = parseCsv(flT).slice(1);
  const paRows = parseCsv(paT).slice(1);

  const idToSlug = {};
  for (const r of abRows) {
    if (r[0] && r[1]) idToSlug[r[0]] = r[1];
  }
  const zhName = {};
  for (const r of nmRows) {
    if (r[1] === '12' && r[2]) zhName[r[0]] = r[2].trim();
  }
  const zhDesc = {};
  for (const r of flRows) {
    const id = r[0], vg = Number(r[1]), lang = r[2];
    if (lang !== '12') continue;
    const txt = (r[3] || '').replace(/\s+/g, '').replace(/\u3000/g, '').trim();
    if (!txt) continue;
    if (!zhDesc[id] || vg > zhDesc[id].vg) zhDesc[id] = { vg, txt };
  }

  // 解析 1..1025 官方宝可梦特性槽位
  const pokeAbMap = new Map();
  const usedIds = new Set();
  for (const r of paRows) {
    const pid = Number(r[0]);
    if (pid < 1 || pid > 1025) continue;
    const abId = r[1];
    const isHidden = r[2] === '1';
    const slot = Number(r[3]);
    usedIds.add(abId);
    if (!pokeAbMap.has(pid)) pokeAbMap.set(pid, { s1: null, s2: null, h: null });
    const entry = pokeAbMap.get(pid);
    const slug = idToSlug[abId];
    if (isHidden || slot === 3) entry.h = slug;
    else if (slot === 2) entry.s2 = slug;
    else entry.s1 = slug;
  }

  // 额外把洛克特性池用到的官方特性也确保收录（若不在 1..1025 已用集合则补充）
  const slugToId = {};
  for (const [id, slug] of Object.entries(idToSlug)) slugToId[slug] = id;
  const extraSlugs = new Set();
  for (const t of Object.values(TYPE_AB_POOL)) {
    t.r.forEach(s => extraSlugs.add(s));
    t.h.forEach(s => extraSlugs.add(s));
  }
  for (const s of extraSlugs) {
    const id = slugToId[s];
    if (id && zhName[id] && zhDesc[id]) usedIds.add(id);
  }

  const ABILITIES = {};
  const availableSlugs = new Set();
  const sortedIds = [...usedIds].sort((a, b) => Number(a) - Number(b));
  for (const id of sortedIds) {
    const slug = idToSlug[id];
    const n = zhName[id];
    const d = zhDesc[id]?.txt;
    if (!slug || !n || !d) continue;
    ABILITIES[slug] = { n, d };
    availableSlugs.add(slug);
  }

  const { SPECIES, EVO } = loadGameData();
  const rootOf = buildRootMap(EVO);
  const byId = new Map(SPECIES.map(s => [s.id, s]));
  const SPECIES_ABILITIES = {};
  let pkCount = 0, kzCount = 0;

  for (const sp of SPECIES) {
    if (sp.pk) {
      const pid = parseInt(sp.id.slice(3), 10);
      const entry = pokeAbMap.get(pid);
      if (!entry || !entry.s1) throw new Error(`Missing official ability for ${sp.id}`);
      const arr = entry.h
        ? [entry.s1, entry.s2 || null, entry.h]
        : (entry.s2 ? [entry.s1, entry.s2] : [entry.s1]);
      SPECIES_ABILITIES[sp.id] = arr;
      pkCount++;
    } else {
      const rId = rootOf(sp.id);
      const rootSp = byId.get(rId) || sp;
      SPECIES_ABILITIES[sp.id] = assignKzAbilities(sp, rootSp, availableSlugs);
      kzCount++;
    }
  }

  // 严格校验 100% 覆盖
  for (const sp of SPECIES) {
    const arr = SPECIES_ABILITIES[sp.id];
    if (!arr || !arr.length || !arr[0]) throw new Error(`Invalid entry for ${sp.id}`);
    for (const s of arr) {
      if (s === null) continue;
      const def = ABILITIES[s];
      if (!def || !def.n || !def.d) throw new Error(`Missing ABILITIES[${s}] for ${sp.id}`);
    }
  }

  const header = `/* 由 tools/build-ability-data.mjs 生成：PokéAPI 官方简中特性数据 (${Object.keys(ABILITIES).length} 特性 · ${SPECIES.length} 物种) */\n"use strict";\n`;
  const body = `var ABILITIES=${JSON.stringify(ABILITIES)};\nvar SPECIES_ABILITIES=${JSON.stringify(SPECIES_ABILITIES)};\n`;
  writeFileSync(OUT_FILE, header + body, 'utf8');
  console.log(`✅ 已生成 ${OUT_FILE}`);
  console.log(`   特性总数: ${Object.keys(ABILITIES).length} | 宝可梦: ${pkCount} | 洛克宠: ${kzCount} | 合计: ${SPECIES.length}`);
  console.log(`   文件体积: ${(Buffer.byteLength(header + body, 'utf8') / 1024).toFixed(1)} KB`);
}

main().catch(err => {
  console.error('❌ 生成失败:', err);
  process.exit(1);
});
