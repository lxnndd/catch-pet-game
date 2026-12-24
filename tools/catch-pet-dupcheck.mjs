/* 重复函数定义体检：同一函数名出现多次时，后面的定义会覆盖前面的（JS function 提升规则） */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const F = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'site', 'index.html');
const s = readFileSync(F, 'utf8');
const baseDir = path.dirname(F);
const targets = [];
for (const m of s.matchAll(/<script[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
  const rel = m[1].split('?')[0];
  if (rel.startsWith('js/')) targets.push({ name: rel, code: readFileSync(path.join(baseDir, rel), 'utf8'), offset: 0 });
}
for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  const off = s.slice(0, m.index).split('\n').length - 1;
  targets.push({ name: 'index.html', code: m[1], offset: off });
}

const defs = new Map();
const varDefs = new Map();
for (const t of targets) {
  for (const m of t.code.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) {
    const line = t.offset + t.code.slice(0, m.index).split('\n').length;
    if (!defs.has(m[1])) defs.set(m[1], []);
    defs.get(m[1]).push(t.name + ':' + line);
  }
  for (const m of t.code.matchAll(/^var\s+([A-Za-z_$][\w$]*)\s*=/gm)) {
    const line = t.offset + t.code.slice(0, m.index).split('\n').length;
    if (!varDefs.has(m[1])) varDefs.set(m[1], []);
    varDefs.get(m[1]).push(t.name + ':' + line);
  }
}
const dups = [...defs.entries()].filter(([, v]) => v.length > 1);
if (!dups.length) console.log('✅ 没有重复的函数定义');
else {
  console.log('⚠ 重复定义的函数（从左到右，最后一个生效）:');
  dups.sort((x, y) => String(x[1][0]).localeCompare(String(y[1][0]))).forEach(([name, locs]) => console.log('  ' + name + ' → ' + locs.join(', ')));
}
const vd = [...varDefs.entries()].filter(([, v]) => v.length > 1);
console.log(vd.length ? '⚠ 重复 var 声明: ' + vd.map(([n, l]) => n + '(' + l.join(',') + ')').join(' | ') : '✅ 无重复 var 声明');
