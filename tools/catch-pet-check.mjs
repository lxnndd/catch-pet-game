/* 静态体检：MOVES/SPECIES/EVO/技能引用/emoji 合法性 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const F = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'site', 'index.html');
const dataFile = path.join(path.dirname(F), 'data', 'game-data.js');
const rawData = existsSync(dataFile) ? readFileSync(dataFile, 'utf8') : '';
const src = (rawData ? rawData + '\n' : '') + readFileSync(F, 'utf8');

const ctx = {};
vm.createContext(ctx);
if (rawData) {
  vm.runInContext(rawData, ctx);
} else {
  const mvStart = src.indexOf('var MOVES={');
  const evEnd = src.indexOf('/* 稀有度不再影响强度');
  if (mvStart < 0 || evEnd < 0) throw new Error('找不到 MOVES/EVO 区块');
  vm.runInContext(src.slice(mvStart, evEnd), ctx);
}

const MOVES = ctx.MOVES || {};
const SPECIES = ctx.SPECIES || [];
const EVO = ctx.EVO || {};
const moves = Object.keys(MOVES);
const moveSet = new Set(moves);
const species = SPECIES.map(s => s.id);
const spSet = new Set(species);

console.log('MOVES 数:', moves.length, '| SPECIES 数:', species.length, '| EVO 条目:', Object.keys(EVO).length);

const bad = [];
for (const sp of SPECIES) {
  for (const k of (sp.moves || [])) {
    if (!moveSet.has(k)) bad.push(sp.id + ' → 未知技能 ' + k);
  }
}
console.log('技能引用问题:', bad.length ? bad.join(' | ') : '无');

const seenIds = new Set();
const dup = [];
for (const id of species) {
  if (seenIds.has(id)) dup.push(id);
  seenIds.add(id);
}
console.log('重复 id:', dup.length ? [...new Set(dup)].join(',') : '无');

const evoBad = [];
for (const [fromId, rule] of Object.entries(EVO)) {
  if (!spSet.has(fromId)) evoBad.push('缺起点:' + fromId);
  const targets = Array.isArray(rule) ? rule : [rule];
  for (const t of targets) {
    if (t && t.to) {
      for (const tid of String(t.to).split(',')) {
        if (tid && !spSet.has(tid.trim())) evoBad.push(fromId + '→' + tid);
      }
    }
  }
}
console.log('EVO 端点缺失:', evoBad.length ? evoBad.join(',') : '无');

const used = new Set();
for (const sp of SPECIES) for (const k of (sp.moves || [])) used.add(k);
const unused = moves.filter(m => !used.has(m));
console.log('未被引用的技能(' + unused.length + '):', unused.slice(0, 12).join(',') || '无');

const rarity = { 0: 0, 1: 0, 2: 0 };
for (const sp of SPECIES) rarity[sp.rarity || 0] = (rarity[sp.rarity || 0] || 0) + 1;
console.log('稀有度分布 常见/稀有/传说:', rarity[0], rarity[1], rarity[2]);
if (bad.length || dup.length || evoBad.length) process.exit(1);
