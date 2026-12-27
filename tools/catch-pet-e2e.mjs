/* 无头 Edge 快速端到端自动化测试（CDP直连，约 5~10 秒跑完全流程）
   用法：
     node tools/catch-pet-e2e.mjs                          # 启隔离本地服并跑全套 12 项校验
     node tools/catch-pet-e2e.mjs --url http://47.105.123.182:8727   # 直测线上站点
*/
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, '..', 'app');
const SERVER_PATH = path.join(APP_DIR, 'server.mjs');

function parseArgs(argv) {
  const out = { url: '', keepProfile: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url' && argv[i + 1]) out.url = argv[++i].replace(/\/+$/, '');
    else if (a === '--keep-profile') out.keepProfile = true;
  }
  return out;
}

function findBrowserBin() {
  const cands = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
  ];
  for (const p of cands) if (existsSync(p)) return p;
  throw new Error('未找到本地 Edge/Chrome 浏览器可执行文件');
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function assert(cond, msg) {
  if (!cond) throw new Error('断言失败: ' + msg);
}

async function fetchJson(url) {
  const res = await fetch(url);
  return { status: res.status, data: await res.json().catch(() => null) };
}

class CdpClient {
  constructor(browserBin, tmpDir) {
    this.browserBin = browserBin;
    this.tmpDir = tmpDir;
    this.profileDir = path.join(tmpDir, 'edge-profile');
    this.proc = null;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.eventListeners = new Map();
    this.consoleErrors = [];
    this.httpErrors = [];
    this.ignoreHttpMatcher = null;
  }

  async start() {
    mkdirSync(this.profileDir, { recursive: true });
    const debugPort = await getFreePort();
    this.proc = spawn(this.browserBin, [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--mute-audio',
      '--remote-debugging-port=' + debugPort,
      '--user-data-dir=' + this.profileDir,
      'about:blank'
    ], { stdio: 'ignore', windowsHide: true });

    let wsUrl = '';
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      try {
        const { status, data } = await fetchJson(`http://127.0.0.1:${debugPort}/json/list`);
        if (status === 200 && Array.isArray(data)) {
          const page = data.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
          if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
        }
      } catch {}
      await sleep(100);
    }
    if (!wsUrl) throw new Error('Edge CDP 调试端口未能就绪');

    await new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      ws.once('open', resolve);
      ws.once('error', reject);
      ws.on('message', raw => this._onMessage(raw));
    });

    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Network.enable');

    this.on('Runtime.consoleAPICalled', p => {
      if (p && p.type === 'error') {
        const txt = (p.args || []).map(a => a.value !== undefined ? String(a.value) : (a.description || '')).join(' ');
        this.consoleErrors.push(txt || 'console.error');
      }
    });
    this.on('Runtime.exceptionThrown', p => {
      const ex = p && p.exceptionDetails;
      const msg = (ex && ((ex.exception && ex.exception.description) || ex.text)) || 'Uncaught exception';
      this.consoleErrors.push(msg);
    });
    this.on('Network.responseReceived', p => {
      const r = p && p.response;
      if (!r || r.status < 400) return;
      if (r.status === 404 && r.url && r.url.endsWith('/favicon.ico')) return;
      if (this.ignoreHttpMatcher && this.ignoreHttpMatcher(r)) return;
      this.httpErrors.push(`${r.status} ${r.url}`);
    });
  }

  _onMessage(raw) {
    let msg;
    try { msg = JSON.parse(String(raw)); } catch { return; }
    if (msg.id) {
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(`CDP ${p.method}: ${msg.error.message}`));
      else p.resolve(msg.result);
    } else if (msg.method) {
      const list = this.eventListeners.get(msg.method);
      if (list) list.slice().forEach(fn => fn(msg.params));
    }
  }

  on(method, fn) {
    const arr = this.eventListeners.get(method) || [];
    arr.push(fn);
    this.eventListeners.set(method, arr);
  }

  once(method, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const arr = this.eventListeners.get(method) || [];
      let timer = null;
      const wrap = (params) => {
        clearTimeout(timer);
        const cur = this.eventListeners.get(method) || [];
        const idx = cur.indexOf(wrap);
        if (idx >= 0) cur.splice(idx, 1);
        resolve(params);
      };
      arr.push(wrap);
      this.eventListeners.set(method, arr);
      timer = setTimeout(() => {
        const cur = this.eventListeners.get(method) || [];
        const idx = cur.indexOf(wrap);
        if (idx >= 0) cur.splice(idx, 1);
        reject(new Error(`等待 CDP 事件超时: ${method}`));
      }, timeoutMs);
    });
  }

  send(method, params = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`WebSocket 未连接 (${method})`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { method, resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expr} })()`,
      awaitPromise: true,
      returnByValue: true
    });
    if (res && res.exceptionDetails) {
      const ex = res.exceptionDetails;
      throw new Error((ex.exception && ex.exception.description) || ex.text || '页面 JS 执行报错');
    }
    return res && res.result ? res.result.value : undefined;
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
      screenWidth: width,
      screenHeight: height
    });
    await this.evalJs('window.dispatchEvent(new Event("resize"));');
    await sleep(80);
  }

  async navigate(url) {
    const loaded = this.once('Page.loadEventFired', 15000);
    await this.send('Page.navigate', { url });
    await loaded;
    await sleep(120);
  }

  async pressKey(key) {
    const specials = {
      ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
      ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
      ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
      ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
      Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
      Escape: { key: 'Escape', code: 'Escape', keyCode: 27 }
    };
    const sp = specials[key];
    if (sp) {
      await this.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown', key: sp.key, code: sp.code,
        windowsVirtualKeyCode: sp.keyCode, nativeVirtualKeyCode: sp.keyCode
      });
      await this.send('Input.dispatchKeyEvent', {
        type: 'keyUp', key: sp.key, code: sp.code,
        windowsVirtualKeyCode: sp.keyCode, nativeVirtualKeyCode: sp.keyCode
      });
      return;
    }
    const ch = String(key);
    const upper = ch.toUpperCase();
    const vk = upper.charCodeAt(0);
    const code = /^[A-Z]$/.test(upper) ? ('Key' + upper) : (/^[0-9]$/.test(ch) ? ('Digit' + ch) : (ch === '_' ? 'Minus' : ''));
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: ch, code, text: ch, unmodifiedText: ch,
      windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: ch, code,
      windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk
    });
  }

  async typeText(str) {
    for (const ch of String(str)) await this.pressKey(ch);
  }

  async waitFor(condExpr, timeoutMs = 6000, label = condExpr) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await this.evalJs(`return Boolean(${condExpr});`);
      if (ok) return true;
      await sleep(50);
    }
    throw new Error(`等待条件超时 (${timeoutMs}ms): ${label}`);
  }

  async close(keepProfile = false) {
    try { if (this.ws) this.ws.close(); } catch {}
    if (this.proc && !this.proc.killed) {
      if (process.platform === 'win32' && this.proc.pid) {
        try { spawnSync('taskkill', ['/F', '/T', '/PID', String(this.proc.pid)], { stdio: 'ignore', windowsHide: true }); } catch {}
      } else {
        try { this.proc.kill('SIGKILL'); } catch {}
      }
      await new Promise(r => {
        let done = false;
        const finish = () => { if (!done) { done = true; r(); } };
        this.proc.once('exit', finish);
        setTimeout(finish, 1000);
      });
    }
    if (!keepProfile && this.tmpDir && existsSync(this.tmpDir)) {
      for (let i = 0; i < 8; i++) {
        try { rmSync(this.tmpDir, { recursive: true, force: true }); break; }
        catch { await sleep(200); }
      }
    }
  }
}

async function startTempServer(tmpDir) {
  const port = await getFreePort();
  const dataDir = path.join(tmpDir, 'data');
  const logDir = path.join(tmpDir, 'logs');
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(logDir, { recursive: true });

  const proc = spawn(process.execPath, [SERVER_PATH], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dataDir, LOG_DIR: logDir },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const { status, data } = await fetchJson(`${baseUrl}/health`);
      if (status === 200 && data && data.ok) return { proc, baseUrl, health: data };
    } catch {}
    await sleep(80);
  }
  try { proc.kill('SIGKILL'); } catch {}
  throw new Error('本地临时服务器启动超时');
}

async function run() {
  const t0 = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  const isLocal = !opts.url;
  const tmpDir = path.join(__dirname, `_tmp_e2e_${Date.now()}`);
  mkdirSync(tmpDir, { recursive: true });

  const passed = [];
  const step = (name, detail = '') => {
    passed.push(name);
    console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`);
  };

  let srv = null;
  let cdp = null;
  try {
    let baseUrl = opts.url;
    let healthData;
    if (isLocal) {
      srv = await startTempServer(tmpDir);
      baseUrl = srv.baseUrl;
      healthData = srv.health;
    } else {
      const h = await fetchJson(`${baseUrl}/health`);
      assert(h.status === 200 && h.data && h.data.ok, '/health 检查失败');
      healthData = h.data;
    }

    const browserBin = findBrowserBin();
    cdp = new CdpClient(browserBin, tmpDir);
    await cdp.start();
    await cdp.setViewport(1280, 800, false);
    await cdp.navigate(`${baseUrl}/`);

    // 1. Version sync check
    const verInfo = await cdp.evalJs(`
      const meta = document.querySelector('meta[name="version"]')?.content || '';
      return { meta, gv: typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '' };
    `);
    assert(verInfo.meta === healthData.version && verInfo.gv === healthData.version,
      `版本不一致: health=${healthData.version}, meta=${verInfo.meta}, GAME_VERSION=${verInfo.gv}`);
    step('1. 版本与健康检查', `v${verInfo.meta}`);

    // 2. Real keyboard typing 'wasd_chk' into #auth-user + auth register/login
    await cdp.waitFor('!$("panel-auth").classList.contains("hidden")', 5000, 'auth modal visible');
    await cdp.evalJs(`$("auth-user").focus(); $("auth-user").value = "";`);
    await cdp.typeText('wasd_chk');
    const typedUser = await cdp.evalJs('return $("auth-user").value;');
    assert(typedUser === 'wasd_chk', `账号框键盘输入 w/a/s/d 失败，实际得到 "${typedUser}"`);

    const userAcc = isLocal ? 'e2e_local_user' : 'e2e_bot_v1';
    const userPass = 'e2e_pass123';
    if (isLocal) {
      await cdp.evalJs(`$("auth-tab-reg").click(); $("auth-user").value = "${userAcc}"; $("auth-pass").value = "${userPass}"; $("auth-submit").click();`);
    } else {
      // Try login first; ignore expected 401 if account doesn't exist yet, then register cleanly
      cdp.ignoreHttpMatcher = (r) => r.url.includes('/api/auth/login') && r.status === 401;
      await cdp.evalJs(`$("auth-tab-login").click(); $("auth-user").value = "${userAcc}"; $("auth-pass").value = "${userPass}"; $("auth-submit").click();`);
      await cdp.waitFor('$("panel-auth").classList.contains("hidden") || ($("auth-err").textContent||"").length > 0', 6000, 'login response');
      const authClosed = await cdp.evalJs('return $("panel-auth").classList.contains("hidden");');
      cdp.ignoreHttpMatcher = null;
      if (!authClosed) {
        await cdp.evalJs(`$("auth-tab-reg").click(); $("auth-user").value = "${userAcc}"; $("auth-pass").value = "${userPass}"; $("auth-submit").click();`);
      } else {
        // Ensure clean reusable state on live bot account
        await cdp.evalJs(`if (S && S.party && S.party.length) doResetSave();`);
        await sleep(150);
      }
    }
    await cdp.waitFor('$("panel-auth").classList.contains("hidden")', 6000, 'auth modal closed');
    step('2. 账号注册登录 + 输入框实测键入 wasd', typedUser);

    // 3. Starter cards layout & choose starter
    await cdp.evalJs(`$("btn-start").click();`);
    await cdp.waitFor('!$("screen-starter").classList.contains("hidden")', 5000, 'starter screen visible');
    const starterCheck = await cdp.evalJs(`
      const cards = Array.from(document.querySelectorAll('#starter-grid .st-card'));
      const rects = cards.map(c => {
        const r = c.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, sh: c.scrollHeight, ch: c.clientHeight, name: c.querySelector('b')?.textContent || '' };
      });
      const rows = {};
      for (const it of rects) {
        const key = Math.round(it.top / 20) * 20;
        (rows[key] = rows[key] || []).push(it);
      }
      const keys = Object.keys(rows).map(Number).sort((a,b) => a - b);
      let rowOverlap = false;
      for (let i = 0; i < keys.length - 1; i++) {
        const maxB = Math.max(...rows[keys[i]].map(x => x.bottom));
        const minT = Math.min(...rows[keys[i+1]].map(x => x.top));
        if (maxB > minT + 1) rowOverlap = { row: i, maxB, minT };
      }
      const overflowCards = rects.filter(r => r.sh > r.ch + 2);
      return { count: rects.length, rowOverlap, overflowCards };
    `);
    assert(starterCheck.count >= 3, '初始伙伴卡片数量异常');
    assert(!starterCheck.rowOverlap, `初始伙伴卡片上下重叠: ${JSON.stringify(starterCheck.rowOverlap)}`);
    assert(starterCheck.overflowCards.length === 0, `初始伙伴卡片内部溢出: ${JSON.stringify(starterCheck.overflowCards)}`);

    await cdp.evalJs(`document.querySelector('#starter-grid .st-card').click();`);
    await cdp.waitFor('!$("screen-world").classList.contains("hidden")', 5000, 'world entered');
    step('3. 初始伙伴卡片 0 重叠', `${starterCheck.count} 张卡片`);

    // 4. Desktop Overworld HUD vs Minimap & Images
    await cdp.waitFor(`Array.from(document.querySelectorAll('img')).filter(im => im.offsetParent !== null).every(im => im.complete)`, 5000, 'world images loaded');
    const worldCheck = await cdp.evalJs(`
      syncHudOverlayLayout();
      const hud = $("hud").getBoundingClientRect();
      const mm = $("minimap").getBoundingClientRect();
      const imgs = Array.from(document.querySelectorAll('img')).filter(im => im.offsetParent !== null);
      const broken = imgs.filter(im => !im.complete || im.naturalWidth === 0).map(im => im.src);
      return { hudBottom: hud.bottom, mmTop: mm.top, imgCount: imgs.length, broken };
    `);
    assert(worldCheck.hudBottom <= worldCheck.mmTop + 0.5, `桌面端 HUD 遮挡小地图 (${worldCheck.hudBottom} > ${worldCheck.mmTop})`);
    assert(worldCheck.broken.length === 0, `存在裂图: ${worldCheck.broken.join(', ')}`);
    step('4. 桌面大世界布局与图片加载', `${worldCheck.imgCount} 张可见图无破损`);

    // 5. Dex modal: real 'wasd' typing in search + modal blocks map walking
    await cdp.evalJs(`$("btn-dex").click();`);
    await cdp.waitFor('!$("panel-dex").classList.contains("hidden")', 5000, 'dex opened');
    await cdp.evalJs(`document.querySelector('#dex-toolbar .dex-search').focus();`);
    await cdp.typeText('wasd');
    const dexTyped = await cdp.evalJs(`return document.querySelector('#dex-toolbar .dex-search').value;`);
    assert(dexTyped === 'wasd', `图鉴搜索框键入 wasd 失败: "${dexTyped}"`);

    const posBefore = await cdp.evalJs(`document.activeElement?.blur(); return { x: S.pos.x, y: S.pos.y };`);
    await cdp.pressKey('d');
    await cdp.pressKey('ArrowRight');
    await cdp.pressKey('w');
    await cdp.pressKey('ArrowUp');
    const posAfter = await cdp.evalJs(`return { x: S.pos.x, y: S.pos.y };`);
    assert(posAfter.x === posBefore.x && posAfter.y === posBefore.y,
      `打开弹窗时方向键仍移动了人物: (${posBefore.x},${posBefore.y}) -> (${posAfter.x},${posAfter.y})`);
    await cdp.evalJs(`$("panel-dex").classList.add("hidden");`);
    if (isLocal) {
      const hospChk = await cdp.evalJs(`
        const orig = { x: S.pos.x, y: S.pos.y };
        let h1 = null, h2 = null, out = null;
        for (let y = 2; y < MH - 2 && !h1; y++) {
          for (let x = 2; x < MW - 2 && !h1; x++) {
            if (tileAt(x, y) === T.HOSP && tileAt(x + 1, y) === T.HOSP && tileAt(x, y + 1) !== T.HOSP && !blocked(x, y + 1)) {
              h1 = { x, y }; h2 = { x: x + 1, y }; out = { x, y: y + 1 };
            }
          }
        }
        S.pos.x = out.x; S.pos.y = out.y;
        move(0, -1);
        const openedOnEnter = !$("panel-hosp").classList.contains("hidden");
        $("panel-hosp").classList.add("hidden");
        move(1, 0);
        const stayedClosedInside = $("panel-hosp").classList.contains("hidden");
        move(0, 1);
        move(0, -1);
        const openedOnReenter = !$("panel-hosp").classList.contains("hidden");
        $("panel-hosp").classList.add("hidden");
        S.pos.x = orig.x; S.pos.y = orig.y; syncHeroToPos(); draw(); save();
        return { openedOnEnter, stayedClosedInside, openedOnReenter };
      `);
      assert(hospChk.openedOnEnter && hospChk.stayedClosedInside && hospChk.openedOnReenter,
        `多格建筑内移动弹窗异常: ${JSON.stringify(hospChk)}`);
    }
    step('5. 图鉴搜字 & 弹窗锁后台移动 & 多格建筑边界弹窗', `(${posAfter.x},${posAfter.y})`);

    // 6. Shop 道具 tab: all 5 leveling items + ×5 buttons + buy 小经验糖
    await cdp.evalJs(`$("btn-shop").click();`);
    await cdp.waitFor('!$("panel-shop").classList.contains("hidden")', 5000, 'shop opened');
    await cdp.evalJs(`
      const tabs = Array.from(document.querySelectorAll('#shop-body .tab-btn'));
      const itemTab = tabs.find(b => b.textContent.includes('道具'));
      itemTab?.click();
    `);
    const shopInfo = await cdp.evalJs(`
      const cards = Array.from(document.querySelectorAll('#shop-body .shop-card'));
      const titles = cards.map(c => c.querySelector('b')?.textContent || '');
      const hasX5 = cards.every(c => c.textContent.includes('×5'));
      return { titles, hasX5 };
    `);
    for (const needName of ['幸运蛋护符', '小经验糖', '中经验糖', '大经验糖', '神奇糖果']) {
      assert(shopInfo.titles.includes(needName), `商店缺少道具: ${needName}`);
    }
    assert(shopInfo.hasX5, '商店道具页缺少 ×5 批量购买按钮');
    await cdp.evalJs(`
      const card = Array.from(document.querySelectorAll('#shop-body .shop-card')).find(c => c.textContent.includes('小经验糖'));
      card.querySelector('.buy-btn').click();
    `);
    const expSCnt = await cdp.evalJs(`return S.items?.exp_s || 0;`);
    assert(expSCnt >= 1, '购买小经验糖未入包');
    await cdp.evalJs(`$("panel-shop").classList.add("hidden");`);
    step('6. 商店新经验道具与 ×5 购买', `${shopInfo.titles.length} 件道具`);

    // 7. Side docks (left party + right bag), collapse/expand, instant lead switch & quick candy feeding
    const noOldParty = await cdp.evalJs(`return !$("btn-party") && !$("panel-party");`);
    assert(noOldParty, '旧版 #btn-party 或 #panel-party 仍未拆解');
    const dockToggleOk = await cdp.evalJs(`
      setSideDock("party", false, false);
      const pCol = $("dock-party").classList.contains("collapsed");
      $("dock-party-toggle").click();
      const pExp = !$("dock-party").classList.contains("collapsed");
      setSideDock("bag", false, false);
      const bCol = $("dock-bag").classList.contains("collapsed");
      $("dock-bag-toggle").click();
      const bExp = !$("dock-bag").classList.contains("collapsed");
      const bagText = $("bag-dock-list").textContent || "";
      return { pCol, pExp, bCol, bExp, hasExpS: bagText.includes("小经验糖") };
    `);
    assert(dockToggleOk.pCol && dockToggleOk.pExp && dockToggleOk.bCol && dockToggleOk.bExp, `边栏收放异常: ${JSON.stringify(dockToggleOk)}`);
    assert(dockToggleOk.hasExpS, '右侧道具栏未显示刚购买的小经验糖');

    if (isLocal) {
      const leadSw = await cdp.evalJs(`
        const p2 = newPet("pk-025"); p2.lv = 4; p2.hp = maxHpOf(p2);
        S.party.push(p2); updateHUD();
        const cards = Array.from(document.querySelectorAll("#party-dock-list .dp-card"));
        cards[1].click();
        const leadAfterClick = S.lead === p2.uid;
        cards[0].click();
        const leadRestored = S.lead === S.party[0].uid;
        S.party.pop(); updateHUD();
        return { count: cards.length, leadAfterClick, leadRestored };
      `);
      assert(leadSw.count === 2 && leadSw.leadAfterClick && leadSw.leadRestored, `点击左侧宠卡一键切换首发失败: ${JSON.stringify(leadSw)}`);
    }

    const partyBefore = await cdp.evalJs(`
      const card = document.querySelector('#party-dock-list .dp-card');
      return {
        hasExpBar: !!card?.querySelector('.pr-expbar'),
        expTxt: card?.querySelector('.pr-exptxt')?.textContent || '',
        nextTxt: card?.querySelector('.pr-next')?.textContent || '',
        hasFeedBtn: Array.from(card?.querySelectorAll('.dp-btn') || []).some(b => b.textContent.includes('喂糖'))
      };
    `);
    assert(partyBefore.hasExpBar && partyBefore.expTxt.includes('EXP'), '左侧随身宠卡缺少经验进度条');
    assert(partyBefore.nextTxt.length > 0, '左侧随身宠卡缺少进化/学招预告');
    assert(partyBefore.hasFeedBtn, '持有经验糖时左侧宠卡缺少 🍬 喂糖 按钮');

    await cdp.evalJs(`
      const b = Array.from(document.querySelectorAll('#party-dock-list .dp-btn')).find(x => x.textContent.includes('喂糖'));
      b.click();
    `);
    await cdp.waitFor('!$("panel-item-use").classList.contains("hidden")', 4000, 'candy picker opened');
    await cdp.evalJs(`
      const use1 = Array.from(document.querySelectorAll('#item-use-body .mini-btn')).find(x => x.textContent.includes('用 1 个'));
      use1.click();
    `);
    const expAfterFeed = await cdp.evalJs(`return { lv: S.party[0].lv, exp: S.party[0].exp };`);
    assert(expAfterFeed.lv > 5 || expAfterFeed.exp >= 180, '喂食小经验糖后经验未增长');
    await cdp.evalJs(`$("panel-item-use").classList.add("hidden");`);
    step('7. 左右随身/道具边栏与快捷喂糖', `Lv.${expAfterFeed.lv} EXP ${expAfterFeed.exp}`);

    // 8. Pet detail forecast strip
    await cdp.evalJs(`document.querySelector('#party-dock-list .dp-info-btn').click();`);
    await cdp.waitFor('!$("panel-petinfo").classList.contains("hidden")', 4000, 'petinfo opened');
    const piCheck = await cdp.evalJs(`
      const g = document.querySelector('#petinfo-body .pi-grow');
      const m = $("panel-petinfo").querySelector('.modal-body');
      return {
        hasGrow: !!g,
        growTxt: g?.textContent || '',
        horizOverflow: m.scrollWidth > m.clientWidth + 2
      };
    `);
    assert(piCheck.hasGrow && (piCheck.growTxt.includes('进化') || piCheck.growTxt.includes('→')) && piCheck.growTxt.includes('解锁新招'), `宠物详情成长预告异常: ${piCheck.growTxt}`);
    assert(!piCheck.horizOverflow, '宠物详情页出现横向溢出');
    await cdp.evalJs(`$("panel-petinfo").classList.add("hidden");`);
    step('8. 宠物详情成长预告条', '正常无溢出');

    // 9. Branching evolution modal (Local mode: Eevee Lv.29 + candy -> Lv.30 -> 8 cards -> Espeon)
    if (isLocal) {
      await cdp.evalJs(`
        const ee = newPet('pk-133'); ee.lv = 29; ee.hp = maxHpOf(ee);
        S.party.push(ee); S.items.candy = 1;
        applyItemToPet('candy', ee);
      `);
      await cdp.waitFor('!$("panel-evo").classList.contains("hidden")', 4000, 'evo modal opened');
      await cdp.waitFor(`Array.from(document.querySelectorAll('#evo-grid img')).every(im => im.complete)`, 4000, 'evo images loaded');
      const evoUi = await cdp.evalJs(`
        const cards = Array.from(document.querySelectorAll('#evo-grid .evo-card'));
        const m = $("panel-evo").querySelector('.modal-body');
        const broken = Array.from(document.querySelectorAll('#evo-grid img')).filter(im => !im.complete || im.naturalWidth === 0).length;
        return { count: cards.length, broken, horizOverflow: m.scrollWidth > m.clientWidth + 2 };
      `);
      assert(evoUi.count === 8, `伊布分支进化应有 8 张卡片，实际 ${evoUi.count}`);
      assert(evoUi.broken === 0, '分支进化卡片存在裂图');
      assert(!evoUi.horizOverflow, '分支进化弹窗出现横向溢出');

      await cdp.evalJs(`$("evo-defer").click();`);
      await cdp.waitFor('$("panel-evo").classList.contains("hidden")', 3000, 'evo modal deferred');
      await cdp.evalJs(`openBranchEvoDialog(S.party[S.party.length - 1], true);`);
      await cdp.waitFor('!$("panel-evo").classList.contains("hidden")', 3000, 'evo modal re-opened manually');
      await cdp.evalJs(`
        const esp = Array.from(document.querySelectorAll('#evo-grid .evo-card')).find(c => c.textContent.includes('太阳伊布'));
        esp.click();
      `);
      await cdp.waitFor('$("panel-evo").classList.contains("hidden")', 3000, 'evo modal closed after confirm');
      const evolvedId = await cdp.evalJs(`return S.party[S.party.length - 1].sp;`);
      assert(evolvedId === 'pk-196', `伊布选择太阳伊布失败: ${evolvedId}`);
      step('9. 分支进化 8 卡片选择与暂缓/手动触发', '进化为 pk-196');
    }

    // 10. Battle Stage Desktop (1280×800) & Mobile (390×844)
    await cdp.evalJs(`openEncounter(rollEnemy());`);
    await cdp.waitFor('!$("enc-panel").classList.contains("hidden")', 3000, 'encounter modal opened');
    await cdp.evalJs(`$("enc-fight").click();`);
    await cdp.waitFor('!$("screen-battle").classList.contains("hidden")', 4000, 'battle opened');

    const bDesk = await cdp.evalJs(`
      const ef = $("enemy-hp-fill"), st = getComputedStyle(ef);
      const hudS = document.querySelector('.b-hud.hud-s').getBoundingClientRect();
      const stage = $("battle-stage").getBoundingClientRect();
      const hpTxt = $("self-hp-text").getBoundingClientRect();
      const expB = document.querySelector('.b-hud.hud-s .expbar').getBoundingClientRect();
      const moves = $("move-row").getBoundingClientRect();
      return {
        bgColor: st.backgroundColor, bgImage: st.backgroundImage,
        expBelowHp: expB.top >= hpTxt.bottom - 1,
        expInsideHud: expB.bottom <= hudS.bottom + 1,
        hudInsideStage: hudS.bottom <= stage.bottom + 1,
        noMoveOverlap: stage.bottom <= moves.top + 1
      };
    `);
    assert(bDesk.bgColor === 'rgb(73, 182, 101)' && bDesk.bgImage === 'none', `满血血条颜色异常: ${bDesk.bgColor} / ${bDesk.bgImage}`);
    assert(bDesk.expBelowHp && bDesk.expInsideHud && bDesk.hudInsideStage && bDesk.noMoveOverlap, `桌面战斗 HUD/EXP 条布局异常: ${JSON.stringify(bDesk)}`);

    await cdp.setViewport(390, 844, true);
    const bMob = await cdp.evalJs(`
      const hudS = document.querySelector('.b-hud.hud-s').getBoundingClientRect();
      const stage = $("battle-stage").getBoundingClientRect();
      const expB = document.querySelector('.b-hud.hud-s .expbar').getBoundingClientRect();
      const moves = $("move-row").getBoundingClientRect();
      return {
        expInsideHud: expB.bottom <= hudS.bottom + 1,
        hudInsideStage: hudS.bottom <= stage.bottom + 1,
        noMoveOverlap: stage.bottom <= moves.top + 1
      };
    `);
    assert(bMob.expInsideHud && bMob.hudInsideStage && bMob.noMoveOverlap, `手机端战斗 HUD/EXP 条布局异常: ${JSON.stringify(bMob)}`);

    if (isLocal) {
      await cdp.evalJs(`B.ehp = 1;`);
      await cdp.evalJs(`
        const mvBtn = Array.from(document.querySelectorAll('#move-row .move-btn')).find(b => !b.textContent.includes('变化技'));
        (mvBtn || document.querySelector('#move-row .move-btn')).click();
      `);
      await sleep(900);
      const bLog = await cdp.evalJs(`return $("battle-log").textContent;`);
      assert(bLog.includes('点经验'), `击败野怪后战斗日志未显示获得经验: ${bLog.slice(-120)}`);
    }
    await cdp.evalJs(`if (typeof B !== 'undefined' && B) closeBattle();`);
    await cdp.waitFor('$("screen-battle").classList.contains("hidden")', 4000, 'battle closed');
    step('10. 桌面/手机战斗血条分色与经验条零遮挡', isLocal ? '含击败经验播报' : '含双端尺寸核验');

    // 11. Mobile 390×844 overworld HUD vs Minimap & Side Docks & Toast vs Hint
    const mobWorld = await cdp.evalJs(`
      syncHudOverlayLayout();
      toast('测试提示：布局无遮挡');
      return true;
    `);
    await sleep(320);
    const mobRects = await cdp.evalJs(`
      const hud = $("hud").getBoundingClientRect();
      const mm = $("minimap").getBoundingClientRect();
      const dp = $("dock-party").getBoundingClientRect();
      const db = $("dock-bag").getBoundingClientRect();
      const tst = $("toast").getBoundingClientRect();
      const hnt = $("hint").getBoundingClientRect();
      return { hudB: hud.bottom, mmT: mm.top, mmB: mm.bottom, dpT: dp.top, dbT: db.top, tstB: tst.bottom, hntT: hnt.top };
    `);
    assert(mobRects.hudB <= mobRects.mmT + 0.5, `手机端 HUD 遮挡小地图 (${mobRects.hudB} > ${mobRects.mmT})`);
    assert(mobRects.mmB <= mobRects.dpT + 0.5, `手机端小地图遮挡左侧随身栏 (${mobRects.mmB} > ${mobRects.dpT})`);
    assert(mobRects.hudB <= mobRects.dbT + 0.5, `手机端 HUD 遮挡右侧道具栏 (${mobRects.hudB} > ${mobRects.dbT})`);
    assert(mobRects.tstB <= mobRects.hntT + 0.5, `手机端 Toast 遮挡底栏 (${mobRects.tstB} > ${mobRects.hntT})`);
    step('11. 手机窄屏 HUD/小地图/边栏/Toast/底栏 0 重叠', `间距 ${(mobRects.mmT - mobRects.hudB).toFixed(0)}px / ${(mobRects.hntT - mobRects.tstB).toFixed(0)}px`);

    // 12. Console & HTTP errors check
    assert(cdp.consoleErrors.length === 0, `控制台出现报错: ${cdp.consoleErrors.join(' | ')}`);
    assert(cdp.httpErrors.length === 0, `网络请求出现 4xx/5xx 失败: ${cdp.httpErrors.join(' | ')}`);
    step('12. 控制台与网络零报错', '0 console error · 0 failed request');

    const sec = ((Date.now() - t0) / 1000).toFixed(2);
    console.log(`\n✅ 全部 ${passed.length} 项自动化浏览器测试通过！耗时 ${sec} 秒`);
  } finally {
    if (cdp) await cdp.close(opts.keepProfile);
    if (srv && srv.proc && !srv.proc.killed) {
      if (process.platform === 'win32' && srv.proc.pid) {
        try { spawnSync('taskkill', ['/F', '/T', '/PID', String(srv.proc.pid)], { stdio: 'ignore', windowsHide: true }); } catch {}
      } else {
        try { srv.proc.kill('SIGKILL'); } catch {}
      }
    }
    if (!opts.keepProfile && existsSync(tmpDir)) {
      for (let i = 0; i < 6; i++) {
        try { rmSync(tmpDir, { recursive: true, force: true }); break; }
        catch { await sleep(150); }
      }
    }
  }
}

run().catch(err => {
  console.error('\n❌ E2E 测试失败:', err && err.stack ? err.stack : err);
  process.exit(1);
});
