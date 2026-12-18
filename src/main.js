// POE2 Companion — main process.
// Ban safety: this app never reads game memory, never reads or writes game files (not even Client.txt),
// never sends key presses and never injects anything. It is a separate window, like a web browser.
const { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, Notification, safeStorage, clipboard, dialog, globalShortcut } = require('electron');
const fs = require('fs');
const path = require('path');
const { Store } = require('./store');
const github = require('./github');
const { AI } = require('./ai');
const { ChatGPTPlan } = require('./chatgpt');
const pob = require('./pob');
const kb = require('./kb');
const extras = require('./extras-main');
const { Keys } = require('./keys');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch (_) { /* dev run without deps */ }

const DEV_DIRS = [
  'E:\\StudioClaudeBlenderStuff\\POE2 Companion\\dev',
  path.join(app.getPath('userData'), 'dev')
];
const devDir = DEV_DIRS.find((d) => fs.existsSync(path.join(d, 'dev-unlock.json'))) || null;
const DEV = !!devDir;

let win = null, tray = null, store = null, bgTimer = null, quitting = false;
const SMOKE = (process.argv.find((a) => a.startsWith('--smoke-test=')) || '').slice('--smoke-test='.length) || null;

// ---------- log file (helps find problems) ----------
const LOG_DIRS = [devDir ? path.join(devDir, 'logs') : null, path.join(app.getPath('userData'), 'logs')].filter(Boolean);
function log(...parts) {
  const line = `[${new Date().toISOString()}] ${parts.map((p) => (p instanceof Error ? p.stack : typeof p === 'string' ? p : JSON.stringify(p))).join(' ')}\n`;
  for (const d of LOG_DIRS) { try { fs.mkdirSync(d, { recursive: true }); fs.appendFileSync(path.join(d, 'app.log'), line); } catch (_) {} }
  if (SMOKE) process.stdout.write(line);
}
process.on('uncaughtException', (e) => log('MAIN ERROR', e));
process.on('unhandledRejection', (e) => log('MAIN PROMISE ERROR', e));
log('start', { version: app.getVersion(), dev: DEV, exe: process.execPath });
const THEME_BAR = {
  ember: ['#100E0C', '#E8C27A'], frost: ['#07101C', '#9ADFFF'], blood: ['#120909', '#F2A0A0'],
  toxic: ['#0A100A', '#B8F28A'], void: ['#0E0A16', '#CDB4FF'], ash: ['#EDEAE4', '#2A2622']
};

// ---------- dev token (encrypted, stored only on this PC) ----------
function tokenFile() { return devDir ? path.join(devDir, 'github-key.bin') : null; }
function readToken() {
  try {
    const f = tokenFile();
    if (!f || !fs.existsSync(f)) return null;
    const buf = fs.readFileSync(f);
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : null;
  } catch (_) { return null; }
}
function saveToken(t) {
  if (!DEV) throw new Error('Dev mode is off.');
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows encryption is not available.');
  fs.writeFileSync(tokenFile(), safeStorage.encryptString(t.trim()));
}

// ---------- window ----------
function createWindow() {
  const theme = (store.get().settings.theme) || 'ember';
  const [bar, sym] = THEME_BAR[theme] || THEME_BAR.ember;
  win = new BrowserWindow({
    width: 1360, height: 880, minWidth: 980, minHeight: 640,
    backgroundColor: bar, show: false, title: 'POE2 Companion',
    icon: path.join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: { color: bar, symbolColor: sym, height: 44 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: true
    }
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', () => { log('window ready'); win.show(); });
  setTimeout(() => { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); }, 2500);
  win.webContents.on('render-process-gone', (_e, d) => { log('RENDERER GONE', d); if (!quitting && d.reason !== 'clean-exit') setTimeout(() => win && !win.isDestroyed() && win.reload(), 800); });
  win.webContents.on('did-fail-load', (_e, code, desc, url) => log('LOAD FAILED', code, desc, url));
  win.webContents.on('console-message', (_e, level, message, line, source) => { if (level >= 2) log('RENDERER', message, source + ':' + line); });
  // Links that open new windows go to the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.on('close', (e) => {
    if (!quitting && keepAlive()) { e.preventDefault(); win.hide(); setOverlayLook(false); }
  });
}

// Webviews (Mobalytics, poe.ninja tabs): no Node, no popups into the app.
app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() === 'webview') {
    contents.session.removeAllListeners('will-download');
    contents.session.on('will-download', (_ev, item) => {
      const name = item.getFilename();
      if (/\.filter$/i.test(name)) {
        const dir = path.join(app.getPath('documents'), 'My Games', 'Path of Exile 2');
        try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
        item.setSaveDialogOptions({ title: 'Save loot filter', defaultPath: path.join(dir, name), filters: [{ name: 'Loot filter', extensions: ['filter'] }] });
        // remember which filter version was saved (read from the file this app just saved, for the update notice)
        item.once('done', (_e2, state) => { if (state === 'completed') { const v = extras.filterVersionOf(item.getSavePath()); if (v) send('filter:saved', v); } });
      }
    });
    // Pop-ups: sign-in pages (Discord, Google, Steam...) and links on the same site open right in the tab so
    // logging in and following links works; anything else opens in the normal web browser.
    contents.setWindowOpenHandler(({ url }) => {
      if (!/^https:\/\//.test(url)) return { action: 'deny' };
      let same = false;
      try { const h = new URL(url).hostname, cur = new URL(contents.getURL()).hostname; same = h === cur || h.endsWith('.' + cur.split('.').slice(-2).join('.')); } catch (_) {}
      const auth = /^https:\/\/([a-z0-9-]+\.)*(discord\.com|accounts\.google\.com|steamcommunity\.com|pathofexile\.com|github\.com)\//i.test(url);
      if (same || auth) contents.loadURL(url).catch(() => {}); else shell.openExternal(url);
      return { action: 'deny' };
    });
  }
  contents.on('will-attach-webview', (_ev, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    if (!/^https:\/\//.test(params.src || '')) _ev.preventDefault();
  });
});

function send(channel, payload) { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); }
extras.register({ getWin: () => win, getStore: () => store, log, send });

// ---------- overlay: a hotkey shows the app on top of everything, press again to hide ----------
// It only shows and hides this window. It never reads, touches or talks to the game.
let overlayKey = null, overlayOn = false;
const keepAlive = () => { const st = store.get().settings; return !!(st.tray || (st.overlay && st.overlay.enabled)); };
function setOverlayLook(on) {
  if (!win || win.isDestroyed()) return;
  const o = store.get().settings.overlay || {};
  overlayOn = on;
  win.setAlwaysOnTop(on, 'screen-saver');
  win.setVisibleOnAllWorkspaces(on, { visibleOnFullScreen: true });
  win.setOpacity(on ? Math.min(1, Math.max(0.3, o.opacity || 0.95)) : 1);
  send('overlay:state', on);
}
function toggleOverlay() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible() && !win.isMinimized() && overlayOn) { win.hide(); setOverlayLook(false); return; }
  setOverlayLook(true);
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}
function applyOverlay() {
  const o = store.get().settings.overlay || {};
  if (overlayKey) { try { globalShortcut.unregister(overlayKey); } catch (_) {} overlayKey = null; }
  if (!o.enabled || !o.key) { setOverlayLook(false); return { ok: true }; }
  let ok = false;
  try { ok = globalShortcut.register(o.key, toggleOverlay); } catch (e) { ok = false; }
  if (ok) overlayKey = o.key;
  log('overlay hotkey ' + o.key + (ok ? ' set' : ' could not be set'));
  return { ok, key: o.key };
}
ipcMain.handle('overlay:apply', () => applyOverlay());
ipcMain.handle('overlay:hide', () => { if (win) { win.hide(); setOverlayLook(false); } return true; });
ipcMain.handle('ui:zoom', (_e, f) => { if (win) win.webContents.setZoomFactor(Math.min(1.6, Math.max(0.7, +f || 1))); return true; });

// ---------- tray / background mode ----------
function applyTray() {
  const on = keepAlive();
  if (on && !tray) {
    const img = nativeImage.createFromPath(path.join(__dirname, '..', 'renderer', 'assets', 'icon.png')).resize({ width: 16, height: 16 });
    tray = new Tray(img);
    tray.setToolTip('POE2 Companion');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open POE2 Companion', click: () => { win.show(); win.focus(); } },
      { label: 'Check for new builds now', click: () => backgroundCheck(true) },
      { type: 'separator' },
      { label: 'Quit', click: () => { quitting = true; app.quit(); } }
    ]));
    tray.on('click', () => { win.show(); win.focus(); });
    bgTimer = setInterval(() => backgroundCheck(false), 3 * 60 * 60 * 1000);
  } else if (!on && tray) {
    tray.destroy(); tray = null; clearInterval(bgTimer); bgTimer = null;
  }
  // starts with Windows if background mode is on, or if "Open when my PC starts" is on
  const st = store.get().settings, su = st.startup || {};
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!(st.tray || su.on), args: st.tray || su.min ? ['--hidden'] : [] });
}

async function backgroundCheck(manual) {
  try {
    const list = await github.fetchBuildList(readToken());
    const seen = new Set(store.get().seenBuildIds || []);
    const fresh = (list.builds || []).filter((b) => !seen.has(b.id));
    if (fresh.length && Notification.isSupported()) {
      new Notification({ title: 'POE2 Companion', body: `${fresh.length} new build${fresh.length > 1 ? 's' : ''} added. Open the app to see them.` }).show();
    } else if (manual && Notification.isSupported()) {
      new Notification({ title: 'POE2 Companion', body: 'No new builds since you last looked.' }).show();
    }
    send('builds:updated', list);
  } catch (_) { /* offline: try again later */ }
  checkForAppUpdate();
}

// ---------- app updates ----------
let lastUpdate = null;
function setupUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = !DEV; // players follow roll-backs; your dev copy keeps test versions
  const token = DEV ? readToken() : null;
  if (token) autoUpdater.setFeedURL({ provider: 'github', owner: github.OWNER, repo: github.RELEASES_REPO, private: true, token });
  autoUpdater.on('update-available', (info) => {
    const notes = Array.isArray(info.releaseNotes) ? info.releaseNotes.map((n) => n.note).join('\n') : (info.releaseNotes || '');
    lastUpdate = { version: info.version, required: /\[required\]/i.test(info.releaseName || ''), notes: String(notes).replace(/<[^>]+>/g, '') };
    send('update:available', lastUpdate);
  });
  autoUpdater.on('update-not-available', () => { lastUpdate = null; send('update:none', null); });
  autoUpdater.on('download-progress', (p) => send('update:progress', Math.round(p.percent || 0)));
  autoUpdater.on('update-downloaded', () => { send('update:ready', null); setTimeout(() => { quitting = true; autoUpdater.quitAndInstall(true, true); }, 1200); });
  autoUpdater.on('error', (err) => send('update:error', updateErrorText(err && err.message || err)));
}
// Plain-words reason when the update server can't be reached.
function updateErrorText(m) {
  m = String(m || '');
  if (/404|Not Found|Unable to find latest version|No published versions|latest\.yml/i.test(m)) return 'No published update was found. The update page may be private or has no pushed version yet.';
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|net::/i.test(m)) return 'No internet connection to GitHub.';
  return m.split('\n')[0].slice(0, 200);
}
async function checkForAppUpdate() {
  if (!autoUpdater || !app.isPackaged) { send('update:none', null); return { status: 'none', version: app.getVersion() }; }
  try {
    const r = await autoUpdater.checkForUpdates();
    const v = r && r.updateInfo && r.updateInfo.version;
    if (lastUpdate) return { status: 'available', version: lastUpdate.version };
    return { status: 'none', version: app.getVersion(), latest: v || null };
  } catch (e) {
    log('update check failed: ' + (e && e.message || e));
    return { status: 'error', message: updateErrorText(e && e.message || e) };
  }
}

// ---------- IPC ----------
function bundledBuilds() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'builds.json'), 'utf8'));
}

ipcMain.handle('app:notes', () => { try { return fs.readFileSync(path.join(__dirname, '..', 'PATCH_NOTES.md'), 'utf8'); } catch (_) { return ''; } });
ipcMain.handle('app:info', () => ({ version: app.getVersion(), dev: DEV, packaged: app.isPackaged, devDir, hasToken: !!readToken() }));
ipcMain.handle('store:get', () => store.get());
ipcMain.handle('store:set', (_e, patch) => {
  const before = store.get().settings;
  const data = store.set(patch);
  if (patch.settings) {
    if (patch.settings.theme && patch.settings.theme !== before.theme && win) {
      const [bar, sym] = THEME_BAR[patch.settings.theme] || THEME_BAR.ember;
      try { win.setTitleBarOverlay({ color: bar, symbolColor: sym, height: 44 }); win.setBackgroundColor(bar); } catch (_) {}
    }
    if (JSON.stringify(patch.settings.startup) !== JSON.stringify(before.startup) || patch.settings.tray !== before.tray || JSON.stringify(patch.settings.overlay) !== JSON.stringify(before.overlay)) applyTray();
  }
  return data;
});
ipcMain.handle('builds:fetch', async () => {
  try { return { ...(await github.fetchBuildList(readToken())), source: 'online' }; }
  catch (e) { return { ...bundledBuilds(), source: 'offline', error: String(e.message || e) }; }
});
let ai = null;
const getAI = () => (ai || (ai = new AI(app.getPath('userData'), safeStorage)));
let gpt = null;
const getGPT = () => (gpt || (gpt = new ChatGPTPlan(app.getPath('userData'), safeStorage, (url) => shell.openExternal(url))));
ipcMain.handle('gpt:status', () => getGPT().status());
ipcMain.handle('gpt:signIn', async () => { try { const st = await getGPT().signIn(); if (win) { win.show(); win.focus(); } return st; } catch (e) { log('ChatGPT sign-in', e.message); throw e; } });
ipcMain.handle('gpt:signOut', () => getGPT().signOut());
ipcMain.handle('clipboard:write', (_e, text) => { clipboard.writeText(String(text)); return true; });
ipcMain.handle('ai:saved', () => getAI().saved());
ipcMain.handle('ai:setKey', (_e, { provider, key }) => { getAI().setKey(provider, key); return getAI().saved(); });
ipcMain.handle('ai:models', (_e, { provider, baseUrl }) => provider === 'chatgpt' ? getGPT().models() : getAI().models(provider, baseUrl));
ipcMain.handle('ai:chat', async (e, req) => {
  try {
    const onText = (t) => { if (!e.sender.isDestroyed()) e.sender.send('ai:chunk', { id: req.id, text: t }); };
    if (req.provider === 'chatgpt') await getGPT().chat(req, onText); else await getAI().chat(req, onText);
    return { ok: true };
  } catch (err) {
    if (err.name === 'AbortError') return { ok: true, stopped: true };
    log('AI error', err.message);
    return { ok: false, error: err.message };
  }
});
ipcMain.handle('ai:stop', (_e, id) => { getAI().stop(id); getGPT().stop(id); return true; });
ipcMain.handle('kb:search', async (_e, q, o) => { try { return await kb.search(q, o || {}); } catch (e) { return { results: [], errors: [e.message] }; } });
ipcMain.handle('kb:pack', async () => {
  const local = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'larry-knowledge.json'), 'utf8')); } catch (_) { return { topics: [] }; } };
  try { const p = await kb.pack(); const l = local(); return { ok: true, source: 'online', ...(String(p.updated) >= String(l.updated) ? p : l) }; }
  catch (e) { return { ok: false, source: 'offline', error: e.message, ...local() }; }
});
ipcMain.handle('kb:news', async () => { try { return { ok: true, items: await kb.news(8) }; } catch (e) { log('news failed ' + e.message); return { ok: false, error: e.message, items: [] }; } });
ipcMain.handle('pob:parse', (_e, code) => pob.parse(code));
ipcMain.handle('clipboard:read', () => clipboard.readText());
let itemsCache = null;
ipcMain.handle('items:get', () => {
  if (!itemsCache) itemsCache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'items-data.json'), 'utf8'));
  return itemsCache;
});
let worldCache = null;
ipcMain.handle('world:get', () => {
  if (!worldCache) worldCache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'world-data.json'), 'utf8'));
  return worldCache;
});
let craftCache = null;
ipcMain.handle('craft:get', () => {
  if (!craftCache) craftCache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'craft-data.json'), 'utf8'));
  return craftCache;
});
// Speedrun timer hotkeys: global keys that only press the timer's buttons in this app (they never touch the game).
let timerKeys = [];
ipcMain.handle('timer:keys', (_e, keys) => {
  for (const k of timerKeys) { try { globalShortcut.unregister(k); } catch (_) {} }
  timerKeys = []; const failed = [];
  for (const [act, key] of Object.entries(keys || {})) {
    if (!key || !/^(F([5-9]|10)|Ctrl\+Numpad[1-3]|Alt\+[SR])$/.test(key)) continue;
    let ok = false;
    try { ok = globalShortcut.register(key, () => { if (win && !win.isDestroyed()) win.webContents.send('timer:key', act); }); } catch (_) { ok = false; }
    if (ok) timerKeys.push(key); else failed.push(key);
  }
  return { ok: !failed.length, failed };
});
let atlasCache = null;
// Atlas screenshot backdrop, one per character, kept in the app's own folder.
const bgFile = (id) => path.join(app.getPath('userData'), 'atlas', `bg-${String(id).replace(/[^a-z0-9_-]/gi, '')}`);
const IMG_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp' };
function readBg(id) {
  const f = bgFile(id);
  if (!fs.existsSync(f)) return null;
  const type = fs.existsSync(f + '.type') ? fs.readFileSync(f + '.type', 'utf8') : 'image/png';
  return `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
}
ipcMain.handle('atlas:bgGet', (_e, id) => readBg(id));
ipcMain.handle('atlas:bgPick', async (_e, id) => {
  const r = await dialog.showOpenDialog(win, { title: 'Pick a screenshot of your Atlas', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0], type = IMG_TYPES[path.extname(src).toLowerCase()];
  if (!type) throw new Error('Pick a PNG, JPG, WEBP or BMP picture.');
  if (fs.statSync(src).size > 25 * 1024 * 1024) throw new Error('That picture is bigger than 25 MB.');
  fs.mkdirSync(path.dirname(bgFile(id)), { recursive: true });
  fs.copyFileSync(src, bgFile(id)); fs.writeFileSync(bgFile(id) + '.type', type);
  return readBg(id);
});
ipcMain.handle('atlas:bgPaste', (_e, { id, dataUrl }) => {
  const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('That was not a picture.');
  fs.mkdirSync(path.dirname(bgFile(id)), { recursive: true });
  fs.writeFileSync(bgFile(id), Buffer.from(m[2], 'base64')); fs.writeFileSync(bgFile(id) + '.type', 'image/' + m[1]);
  return readBg(id);
});
ipcMain.handle('atlas:bgClear', (_e, id) => { for (const f of [bgFile(id), bgFile(id) + '.type']) if (fs.existsSync(f)) fs.unlinkSync(f); return true; });
ipcMain.handle('atlas:get', () => {
  if (!atlasCache) atlasCache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'atlas-data.json'), 'utf8'));
  return atlasCache;
});
let treeCache = null;
ipcMain.handle('tree:get', () => {
  if (!treeCache) {
    treeCache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'tree-data.json'), 'utf8'));
    try { treeCache.quests = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'quest-rewards.json'), 'utf8')).rewards; } catch (_) { treeCache.quests = []; }
  }
  return treeCache;
});
ipcMain.handle('update:check', () => checkForAppUpdate());
ipcMain.handle('update:install', async () => {
  if (!autoUpdater || !app.isPackaged) throw new Error('Updates work in the installed app.');
  await autoUpdater.downloadUpdate();
  return true;
});
ipcMain.on('renderer:ready', (_e, ms) => { log('renderer ready in', ms, 'ms'); if (SMOKE) smokeShot(); });
ipcMain.on('renderer:error', (_e, msg) => log('RENDERER ERROR', msg));
async function smokeShot() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (suffix) => {
    try {
      const img = await win.webContents.capturePage();
      const file = suffix ? SMOKE.replace(/\.png$/i, '-' + suffix + '.png') : SMOKE;
      fs.writeFileSync(file, img.toPNG()); log('smoke screenshot saved', file);
    } catch (e) { log('smoke screenshot failed', suffix, e); }
  };
  await wait(3000); await shot('');
  send('smoke:view', 'tree'); await wait(5000); await shot('tree');
  send('smoke:view', 'ai'); await wait(3000); await shot('ai');
  send('smoke:view', 'larry'); await wait(2000);
  send('smoke:view', 'ask:what is spirit'); await wait(4000);
  send('smoke:view', 'ask:give me a pep talk'); await wait(2000); await shot('larry');
  send('smoke:view', 'settings'); await wait(2000); await shot('settings');
  send('smoke:view', 'atlas'); await wait(3000); await shot('atlas');
  send('smoke:view', 'world:1'); await wait(3000); await shot('world');
  send('smoke:view', 'gear'); await wait(2000); await shot('gear');
  send('smoke:view', 'craft'); await wait(3000); await shot('craft');
  send('smoke:view', 'regex'); await wait(2000); await shot('regex');
  send('smoke:view', 'timer'); await wait(1500); await shot('timer');
  send('smoke:view', 'leveling'); await wait(2500); await shot('leveling');
  send('smoke:view', 'tab:lev:gems'); await wait(1200); await shot('gems');
  send('smoke:view', 'buildcheck'); await wait(2000); await shot('buildcheck');
  send('smoke:view', 'tab:bc:runes'); await wait(1200); await shot('runes');
  send('smoke:view', 'items'); await wait(2500); await shot('items');
  send('smoke:view', 'tab:items:uniques'); await wait(1500); await shot('uniques');
  send('smoke:view', 'tracker'); await wait(1500); await shot('tracker');
  send('smoke:view', 'search'); await wait(2500); await shot('search');
  send('smoke:view', 'ocrtest'); await wait(9000); await shot('ocr');
  send('smoke:view', 'mini'); await wait(2500);
  try { const m = BrowserWindow.getAllWindows().find((w) => w !== win && w.getTitle().includes('mini')); if (m) { const img = await m.webContents.capturePage(); fs.writeFileSync(SMOKE.replace(/\.png$/i, '-mini.png'), img.toPNG()); log('smoke screenshot saved mini'); } } catch (e) { log('mini shot failed', e); }
  send('smoke:view', 'gpt'); await wait(9000); await shot('gpt');
  send('smoke:view', 'mob'); await wait(10000); await shot('mob');
  quitting = true; app.exit(0);
}
ipcMain.handle('open:external', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });

// Dev only. Every handler refuses unless this PC has the dev unlock file.
function devOnly(fn) { return async (...args) => { if (!DEV) throw new Error('Dev mode is off on this PC.'); return fn(...args); }; }
function needToken() { const t = readToken(); if (!t) throw new Error('Add your GitHub key first.'); return t; }
// ---------- access keys + feedback (the developer's free Cloudflare key server) ----------
let keys = null;
const getKeys = () => (keys || (keys = new Keys({ dir: app.getPath('userData'), safe: safeStorage, dev: DEV, devDir, version: app.getVersion(), log })));
ipcMain.handle('keys:status', async () => { try { return await getKeys().status(); } catch (e) { log('key status', e.message); return { ok: true, error: e.message }; } });
ipcMain.handle('keys:activate', async (_e, k) => { try { return await getKeys().activate(k); } catch (e) { return { ok: false, reason: e.message }; } });
ipcMain.handle('keys:forget', () => getKeys().forget());
ipcMain.handle('keys:feedback', async (_e, { text, contact }) => { try { return await getKeys().feedback(text, contact); } catch (e) { return { ok: false, error: e.message }; } });
ipcMain.handle('keys:devState', devOnly(async () => getKeys().devState()));
ipcMain.handle('keys:connect', devOnly(async () => getKeys().connect()));
ipcMain.handle('keys:admin', devOnly(async (_e, { p, body }) => getKeys().admin(p, body)));
ipcMain.handle('keys:made', devOnly(async () => getKeys().made()));
ipcMain.handle('dev:saveToken', devOnly(async (_e, t) => { saveToken(t); return github.checkToken(t); }));
ipcMain.handle('dev:checkToken', devOnly(async () => github.checkToken(needToken())));
ipcMain.handle('dev:releases', devOnly(async () => github.listReleases(needToken())));
ipcMain.handle('dev:test', devOnly(async (_e, release) => {
  const file = await github.downloadInstaller(needToken(), release, path.join(devDir, 'test-installs'));
  await shell.openPath(file);
  return file;
}));
ipcMain.handle('dev:publish', devOnly(async (_e, { id, version, required, notes }) => github.publish(needToken(), id, version, required, notes)));
ipcMain.handle('dev:rollback', devOnly(async (_e, release) => github.rollback(needToken(), release)));
ipcMain.handle('dev:openFolder', devOnly(async () => shell.openPath(devDir)));

// ---------- start ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
  app.whenReady().then(() => {
    if (SMOKE) setTimeout(() => { log('SMOKE TIMEOUT: renderer never said ready'); app.exit(1); }, 170000);
    store = new Store(app.getPath('userData'));
    createWindow();
    if (process.argv.includes('--hidden')) { const st0 = store.get().settings; if (st0.tray) win.once('ready-to-show', () => win.hide()); else if ((st0.startup || {}).min) win.once('ready-to-show', () => win.minimize()); }
    if (!SMOKE) { setupUpdater(); applyTray(); applyOverlay(); }
    win.webContents.on('did-finish-load', () => { const z = +store.get().settings.zoom || 1; win.webContents.setZoomFactor(z); });
    // Check for an app update a moment after opening (shows "Update available" if one is waiting).
    if (!SMOKE) win.webContents.once('did-finish-load', () => setTimeout(checkForAppUpdate, 1500));
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { if (!store || !keepAlive()) app.quit(); });
  app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch (_) {} });
}
