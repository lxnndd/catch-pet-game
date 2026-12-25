// ============ 抓宠游戏 · 托管与账号存档服务器 ============
// 零依赖：仅用 node 内置模块。默认端口 8727，与劫火烙八荒（8726）并存。
// 环境变量：PORT（8727）· ROOT（./site）· LOG_DIR（./logs）· DATA_DIR（../data）· BASE_PATH
import { createServer } from 'node:http';
import { readFile, writeFile, rename, unlink, stat, mkdir } from 'node:fs/promises';
import { existsSync, appendFile, mkdirSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants as zc } from 'node:zlib';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8727);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, 'site'));
const LOG_DIR = process.env.LOG_DIR || path.join(__dirname, 'logs');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const SAVES_DIR = path.join(DATA_DIR, 'saves');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const BASE_PATH = process.env.BASE_PATH || '';
const VERSION = '1.6.0';
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const AUTH_RATE_WINDOW_MS = 5 * 60 * 1000;
const AUTH_RATE_MAX = 20;
const BACKUP_THROTTLE_MS = 60 * 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.wasm': 'application/wasm'
};

const COMPRESSIBLE = new Set(['.html', '.htm', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.md']);
const fileCache = new Map();

for (const dir of [LOG_DIR, DATA_DIR, SAVES_DIR, BACKUPS_DIR]) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

const log = (msg) => {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  process.stdout.write(line);
  appendFile(path.join(LOG_DIR, 'access.log'), line, () => {});
};

// ── 持久化工具（原子写入 + 内存序列化写锁） ──
let writeChain = Promise.resolve();
function withWriteLock(fn) {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => {});
  return next;
}

async function readJsonSafe(file, fallback) {
  try {
    const raw = await readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(file, obj) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${randomBytes(4).toString('hex')}.tmp`;
  try {
    await writeFile(tmp, JSON.stringify(obj), 'utf8');
    await rename(tmp, file);
  } catch (e) {
    await unlink(tmp).catch(() => {});
    throw e;
  }
}

let usersMem = null;
let sessionsMem = null;
const authAttempts = new Map();
const lastBackupAt = new Map();

function pruneExpiredSessions(now = Date.now()) {
  if (!sessionsMem) return false;
  let changed = false;
  for (const [tok, sess] of Object.entries(sessionsMem)) {
    const ts = (sess && (sess.lastSeen || sess.createdAt)) || 0;
    if (!sess || !usersMem[sess.userKey] || (ts && now - ts > SESSION_TTL_MS)) {
      delete sessionsMem[tok];
      changed = true;
    }
  }
  return changed;
}

async function loadAuthStores() {
  if (!usersMem) usersMem = await readJsonSafe(USERS_FILE, {});
  if (!sessionsMem) {
    sessionsMem = await readJsonSafe(SESSIONS_FILE, {});
    pruneExpiredSessions();
  }
}

function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkAuthRate(req, record = true) {
  const ip = clientIp(req);
  const now = Date.now();
  const cutoff = now - AUTH_RATE_WINDOW_MS;
  if (authAttempts.size > 2000) {
    for (const [k, arr] of authAttempts) {
      const alive = arr.filter(t => t > cutoff);
      if (alive.length) authAttempts.set(k, alive);
      else authAttempts.delete(k);
    }
  }
  const list = (authAttempts.get(ip) || []).filter(t => t > cutoff);
  if (list.length >= AUTH_RATE_MAX) {
    authAttempts.set(ip, list);
    return false;
  }
  if (record) {
    list.push(now);
    authAttempts.set(ip, list);
  } else if (list.length > 0) {
    authAttempts.set(ip, list);
  } else {
    authAttempts.delete(ip);
  }
  return true;
}

function normalizeUsername(raw) {
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (name.length < 2 || name.length > 20) return null;
  if (!/^[\u4e00-\u9fffA-Za-z0-9_-]+$/.test(name)) return null;
  return { username: name, key: name.toLowerCase() };
}

function hashPassword(password, saltHex) {
  return scryptSync(password, Buffer.from(saltHex, 'hex'), 32).toString('hex');
}

function verifyPassword(password, saltHex, expectedHex) {
  try {
    const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), 32);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function savePathForUser(userKey) {
  const hex = Buffer.from(userKey, 'utf8').toString('hex');
  return path.join(SAVES_DIR, `${hex}.json`);
}

function backupPathForUser(userKey) {
  const hex = Buffer.from(userKey, 'utf8').toString('hex');
  return path.join(BACKUPS_DIR, `${hex}.prev.json`);
}

async function readUserSave(userKey) {
  return readJsonSafe(savePathForUser(userKey), null);
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function readBodyJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        aborted = true;
        reject(Object.assign(new Error('Payload Too Large'), { status: 413 }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(Object.assign(new Error('Invalid JSON object'), { status: 400 }));
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', (err) => { if (!aborted) reject(err); });
  });
}

function extractBearer(req) {
  const auth = String(req.headers.authorization || '');
  const m = auth.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
  return m ? m[1] : '';
}

function stripBase(urlPath) {
  if (BASE_PATH && urlPath.startsWith(BASE_PATH)) return urlPath.slice(BASE_PATH.length) || '/';
  return urlPath;
}

async function handleApi(req, res, apiPath, started) {
  await loadAuthStores();

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Allow': 'GET, POST, PUT, DELETE, OPTIONS' });
    return res.end();
  }

  if (apiPath === '/api/auth/register' && req.method === 'POST') {
    if (!checkAuthRate(req, true)) {
      return sendJson(res, 429, { ok: false, error: '请求过于频繁，请 5 分钟后再试' });
    }
    const body = await readBodyJson(req);
    const norm = normalizeUsername(body.username);
    const pwd = typeof body.password === 'string' ? body.password : '';
    if (!norm) return sendJson(res, 400, { ok: false, error: '账号需 2~20 位，仅限中文、字母、数字或下划线' });
    if (pwd.length < 4 || pwd.length > 64) return sendJson(res, 400, { ok: false, error: '密码需 4~64 位' });

    const out = await withWriteLock(async () => {
      await loadAuthStores();
      pruneExpiredSessions();
      if (usersMem[norm.key]) return { status: 409, payload: { ok: false, error: '这个账号已经被注册了' } };
      const salt = randomBytes(16).toString('hex');
      const hash = hashPassword(pwd, salt);
      const now = Date.now();
      usersMem[norm.key] = { username: norm.username, salt, hash, createdAt: now };
      await writeJsonAtomic(USERS_FILE, usersMem);

      const token = randomBytes(32).toString('hex');
      sessionsMem[token] = { userKey: norm.key, username: norm.username, createdAt: now, lastSeen: now };
      await writeJsonAtomic(SESSIONS_FILE, sessionsMem);
      return { status: 200, payload: { ok: true, token, username: norm.username, save: null } };
    });
    log(`POST ${apiPath} ${out.status} ${norm.username} ${Date.now() - started}ms`);
    return sendJson(res, out.status, out.payload);
  }

  if (apiPath === '/api/auth/login' && req.method === 'POST') {
    if (!checkAuthRate(req, false)) {
      return sendJson(res, 429, { ok: false, error: '登录尝试过于频繁，请 5 分钟后再试' });
    }
    const body = await readBodyJson(req);
    const norm = normalizeUsername(body.username);
    const pwd = typeof body.password === 'string' ? body.password : '';
    if (!norm || !pwd) return sendJson(res, 400, { ok: false, error: '请输入账号和密码' });

    const user = usersMem[norm.key];
    if (!user || !verifyPassword(pwd, user.salt, user.hash)) {
      checkAuthRate(req, true);
      return sendJson(res, 401, { ok: false, error: '账号或密码不对' });
    }
    const token = await withWriteLock(async () => {
      await loadAuthStores();
      pruneExpiredSessions();
      const t = randomBytes(32).toString('hex');
      const now = Date.now();
      sessionsMem[t] = { userKey: norm.key, username: user.username, createdAt: now, lastSeen: now };
      await writeJsonAtomic(SESSIONS_FILE, sessionsMem);
      return t;
    });
    const save = await readUserSave(norm.key);
    log(`POST ${apiPath} 200 ${user.username} ${Date.now() - started}ms`);
    return sendJson(res, 200, { ok: true, token, username: user.username, save });
  }

  // 以下接口需要登录凭证
  const token = extractBearer(req);
  const sess = token ? sessionsMem[token] : null;
  const now = Date.now();
  const sessTs = (sess && (sess.lastSeen || sess.createdAt)) || 0;
  if (!sess || !usersMem[sess.userKey] || (sessTs && now - sessTs > SESSION_TTL_MS)) {
    if (token && sessionsMem[token]) delete sessionsMem[token];
    return sendJson(res, 401, { ok: false, error: '登录已过期，请重新登录' });
  }
  sess.lastSeen = now;
  if (now - (sess.persistedSeen || sess.createdAt || 0) >= 3600000) {
    sess.persistedSeen = now;
    withWriteLock(() => writeJsonAtomic(SESSIONS_FILE, sessionsMem)).catch(() => {});
  }

  if (apiPath === '/api/auth/me' && req.method === 'GET') {
    const save = await readUserSave(sess.userKey);
    return sendJson(res, 200, { ok: true, username: sess.username, save });
  }

  if (apiPath === '/api/auth/logout' && req.method === 'POST') {
    await withWriteLock(async () => {
      await loadAuthStores();
      delete sessionsMem[token];
      await writeJsonAtomic(SESSIONS_FILE, sessionsMem);
    });
    return sendJson(res, 200, { ok: true });
  }

  if (apiPath === '/api/save' && req.method === 'GET') {
    const save = await readUserSave(sess.userKey);
    return sendJson(res, 200, { ok: true, username: sess.username, save });
  }

  if (apiPath === '/api/save' && req.method === 'PUT') {
    const body = await readBodyJson(req);
    const saveData = body && typeof body === 'object' && 'save' in body ? body.save : body;
    if (!saveData || typeof saveData !== 'object' || Array.isArray(saveData)) {
      return sendJson(res, 400, { ok: false, error: '存档格式不正确' });
    }
    await withWriteLock(async () => {
      const target = savePathForUser(sess.userKey);
      const backup = backupPathForUser(sess.userKey);
      try {
        if (existsSync(target)) {
          const lastMs = lastBackupAt.get(sess.userKey) || (await stat(backup).then(s => s.mtimeMs).catch(() => 0));
          if (Date.now() - lastMs >= BACKUP_THROTTLE_MS) {
            const prevRaw = await readFile(target, 'utf8');
            const tmpBk = `${backup}.${process.pid}.${Date.now()}.tmp`;
            await writeFile(tmpBk, prevRaw, 'utf8');
            await rename(tmpBk, backup);
            lastBackupAt.set(sess.userKey, Date.now());
          }
        }
      } catch {}
      await writeJsonAtomic(target, saveData);
    });
    return sendJson(res, 200, { ok: true });
  }

  if (apiPath === '/api/save' && req.method === 'DELETE') {
    await withWriteLock(async () => {
      await unlink(savePathForUser(sess.userKey)).catch(() => {});
    });
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { ok: false, error: '接口不存在' });
}

// 解析请求路径 → 本地文件，防目录穿越
function resolveTarget(urlPath) {
  let rel;
  try {
    rel = decodeURIComponent(stripBase(urlPath.split('?')[0]));
  } catch {
    return null;
  }
  if (!rel.startsWith('/')) rel = '/' + rel;
  if (rel.endsWith('/')) rel += 'index.html';
  const abs = path.resolve(ROOT, '.' + rel);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;
  return abs;
}

async function getCachedFile(target, mtimeMs, ext) {
  const hit = fileCache.get(target);
  if (hit && hit.mtimeMs === mtimeMs) return hit;
  const raw = await readFile(target);
  let gzip = null, br = null;
  if (COMPRESSIBLE.has(ext) && raw.length > 1024) {
    try { gzip = gzipSync(raw, { level: 6 }); } catch {}
    try { br = brotliCompressSync(raw, { params: { [zc.BROTLI_PARAM_QUALITY]: 5 } }); } catch {}
  }
  const entry = { mtimeMs, raw, gzip, br };
  if (fileCache.size > 256) fileCache.clear();
  fileCache.set(target, entry);
  return entry;
}

const server = createServer(async (req, res) => {
  const started = Date.now();
  const rawUrlPath = (req.url || '/').split('?')[0];
  const urlPath = stripBase(rawUrlPath);

  if (urlPath === '/health') {
    const body = JSON.stringify({ ok: true, name: '抓宠游戏静态站', version: VERSION, root: ROOT });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(body);
  }

  if (urlPath.startsWith('/api/')) {
    try {
      return await handleApi(req, res, urlPath, started);
    } catch (e) {
      const st = e && e.status ? e.status : 500;
      const msg = st === 500 ? '服务器内部错误' : (e.message || '请求错误');
      log(`API ERR ${req.method} ${urlPath} ${st} ${e && e.message}`);
      if (st === 413) res.setHeader('Connection', 'close');
      return sendJson(res, st, { ok: false, error: msg });
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method Not Allowed');
  }

  let target = resolveTarget(req.url || '/');
  if (!target) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  try {
    let st = await stat(target).catch(() => null);
    if (st && st.isDirectory()) {
      target = path.join(target, 'index.html');
      st = await stat(target).catch(() => null);
    }
    if (!st || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<meta charset="utf-8"><h1>404</h1><p>页面不存在</p>');
      log(`${req.method} ${req.url} 404 ${Date.now() - started}ms`);
      return;
    }
    const ext = path.extname(target).toLowerCase();
    const entry = await getCachedFile(target, st.mtimeMs, ext);
    const ae = String(req.headers['accept-encoding'] || '');
    let buf = entry.raw;
    let encoding = '';
    if (entry.br && /\bbr\b/.test(ae)) { buf = entry.br; encoding = 'br'; }
    else if (entry.gzip && /\bgzip\b/.test(ae)) { buf = entry.gzip; encoding = 'gzip'; }

    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': buf.length,
      'Cache-Control': (ext === '.html' || ext === '.htm') ? 'no-cache' : (urlPath.startsWith('/assets/world/') ? 'public, max-age=3600, must-revalidate' : 'public, max-age=86400'),
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Accept-Encoding'
    };
    if (encoding) headers['Content-Encoding'] = encoding;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    res.end(buf);
    log(`${req.method} ${req.url} 200 ${buf.length}B${encoding ? '(' + encoding + ')' : ''} ${Date.now() - started}ms`);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
    log(`${req.method} ${req.url} 500 ${e && e.message}`);
  }
});

server.listen(PORT, HOST, () => {
  log(`抓宠游戏静态站已启动 · http://${HOST}:${PORT} · ROOT=${ROOT} · DATA=${DATA_DIR} · v${VERSION}`);
});
