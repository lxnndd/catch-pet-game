/* 语法体检：抽出 HTML 内的 <script> 内容，编译校验 + 检查 DOM id 引用是否齐全 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const F = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'site', 'index.html');
const src = readFileSync(F, 'utf8');
const baseDir = path.dirname(F);

let fail = 0;
const cssLinks = [...src.matchAll(/<link[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g)].map(m => m[1].split('?')[0]);
cssLinks.forEach(rel => {
  const full = path.join(baseDir, rel);
  if (!existsSync(full)) { fail++; console.log('  ❌ 缺失样式表:', rel); }
});

const extScripts = [];
for (const m of src.matchAll(/<script[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
  const rel = m[1].split('?')[0];
  const full = path.join(baseDir, rel);
  if (!existsSync(full)) { fail++; console.log('  ❌ 缺失外链脚本:', rel); continue; }
  extScripts.push({ name: rel, code: readFileSync(full, 'utf8') });
}
const scripts = [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
console.log('样式表:', cssLinks.length, '| 外链脚本:', extScripts.length, '| 内联 script:', scripts.length, '| 总字符:', scripts.reduce((a, s) => a + s.length, 0) + extScripts.reduce((a, x) => a + x.code.length, 0));

extScripts.forEach(x => {
  try { new Function(x.code); console.log('  ' + x.name + ' 语法 OK (' + x.code.length + ' 字符)'); }
  catch (e) { fail++; console.log('  ❌ ' + x.name + ' 语法错误: ' + e.message); }
});
scripts.forEach((s, i) => {
  try { new Function(s); console.log('  script#' + i + ' 语法 OK (' + s.length + ' 字符)'); }
  catch (e) { fail++; console.log('  ❌ script#' + i + ' 语法错误: ' + e.message); }
});

const js = extScripts.map(x => x.code).join('\n') + '\n' + scripts.join('\n');
/* 1) 未定义的函数调用静态排查（收集声明 vs 调用） */
const declared = new Set([...js.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
const varFn = new Set([...js.matchAll(/var\s+([A-Za-z_$][\w$]*)\s*=\s*function/g)].map(m => m[1]));
declared.forEach(d => varFn.add(d));
const called = new Set([...js.matchAll(/(?:^|[^.\w$])([a-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
const builtins = new Set(['if','for','while','switch','catch','return','typeof','function','new','do','else','try',
  'setTimeout','setInterval','clearTimeout','clearInterval','parseInt','parseFloat','isNaN','String','Number','Boolean',
  'Array','Object','Math','JSON','Date','RegExp','Error','localStorage','document','window','console','requestAnimationFrame',
  'AudioContext','fetch','alert','confirm','prompt','encodeURIComponent','decodeURIComponent','Function','Promise']);
const undef = [...called].filter(n => !declared.has(n) && !builtins.has(n));
console.log('可疑的未声明函数调用:', undef.length ? undef.join(', ') : '无');

/* 2) $("id") 引用是否都在 HTML 里存在（含 JS 动态创建的 .id="xxx"） */
const htmlIds = new Set([
  ...[...src.matchAll(/id="([\w-]+)"/g)].map(m => m[1]),
  ...[...js.matchAll(/\.id\s*=\s*"([\w-]+)"/g)].map(m => m[1])
]);
const used = [...js.matchAll(/\$\("([\w-]+)"\)/g)].map(m => m[1]);
const missing = [...new Set(used)].filter(id => !htmlIds.has(id));
console.log('JS 引用但 HTML 中不存在的 id:', missing.length ? missing.join(', ') : '无');

/* 3) data-close 目标是否存在 */
const closes = [...src.matchAll(/data-close="([\w-]+)"/g)].map(m => m[1]);
const badClose = closes.filter(id => !htmlIds.has(id));
console.log('data-close 无效目标:', badClose.length ? badClose.join(', ') : '无');

/* 4) 关键表规模 */
const count = (re) => (js.match(re) || []).length;
console.log('SPECIES 条目:', count(/\{"id":"[a-z0-9-]+",\s*"name":/g) || count(/\{id:"[a-z0-9-]+",\s*name:/g), '| MOVES:', count(/"mv\d+"\s*:\s*\{"name":/g) || count(/^\s{2}[a-z0-9_]+:\s*\{name:/gm));
process.exit(fail ? 1 : 0);
