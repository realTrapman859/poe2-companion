// POE2 Companion — main-process side of the v1.13 helpers.
// Nothing here touches the game: no game memory, no game files or logs, no screen capture, no key presses.
// Pictures only come from the player pasting a screenshot they took themselves (Windows + Shift + S).
'use strict';
const { app, BrowserWindow, ipcMain, clipboard, dialog, nativeImage, globalShortcut, shell, session } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const DATA = (f) => path.join(__dirname, '..', 'data', f);
const cache = {};
const readJson = (f) => cache[f] || (cache[f] = JSON.parse(fs.readFileSync(DATA(f), 'utf8')));
const UA = 'POE2Companion/1.13 (free fan-made desktop app; github.com/realTrapman859)';

async function getText(url, ms = 10000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctl.signal });
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
    return await r.text();
  } finally { clearTimeout(t); }
}

// ---------- Windows' own offline text reader (Windows.Media.Ocr) ----------
// Runs Windows PowerShell with a tiny script; no AI model, no internet, no extra downloads.
const OCR_PS = String.raw`
param([string]$path)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation` + '`' + String.raw`1' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; $task.Result }
$eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($eng -eq $null) { try { $eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US')) } catch {} }
if ($eng -eq $null) { Write-Output 'NO_OCR_LANGUAGE'; exit 3 }
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$dec = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bmp = Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$res = Await ($eng.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
Write-Output ('OCR_MAX ' + [Windows.Media.Ocr.OcrEngine]::MaxImageDimension)
foreach ($l in $res.Lines) {
  $lx = 0; $ly = 0
  foreach ($w in $l.Words) { $r = $w.BoundingRect; $lx = [int][Math]::Round([double]$r.X); $ly = [int][Math]::Round([double]$r.Y); break }
  Write-Output ('{0}|{1}|{2}' -f $lx, $ly, $l.Text)
}
$stream.Dispose()
`;
let log = () => {};
function ocrImage(dataUrl) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve({ ok: false, error: 'Reading pictures uses the text reader built into Windows.' });
    const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(String(dataUrl || ''));
    if (!m) return resolve({ ok: false, error: 'That did not look like a picture.' });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p2c-ocr-'));
    const img = path.join(dir, 'pic.png'), ps1 = path.join(dir, 'read.ps1');
    // PNG for Windows' decoder (it reads webp poorly)
    const png = m[1] === 'png' ? Buffer.from(m[2], 'base64') : nativeImage.createFromDataURL(dataUrl).toPNG();
    fs.writeFileSync(img, png); fs.writeFileSync(ps1, '\ufeff' + OCR_PS, 'utf8');
    const sys = process.env.SystemRoot || 'C:\\Windows';
    const exe = path.join(sys, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const p = spawn(fs.existsSync(exe) ? exe : 'powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ps1, img], { windowsHide: true });
    let out = '', err = '';
    const t = setTimeout(() => { try { p.kill(); } catch (_) {} }, 25000);
    p.stdout.on('data', (d) => { out += d.toString('utf8'); });
    p.stderr.on('data', (d) => { err += d.toString('utf8'); });
    p.on('close', (code) => {
      clearTimeout(t);
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
      if (/NO_OCR_LANGUAGE/.test(out)) return resolve({ ok: false, error: 'Windows has no text-reading language installed. Add English in Windows Settings > Time & language > Language.' });
      const lines = out.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('OCR_MAX'))
        .map((l) => { const x = /^(-?\d+)\|(-?\d+)\|(.*)$/.exec(l); return x ? { x: +x[1], y: +x[2], text: x[3] } : { x: 0, y: 0, text: l }; });
      if (code !== 0 && !lines.length) { log('text reader error: ' + err.replace(/\s+/g, ' ').slice(0, 900)); return resolve({ ok: false, error: (err.split('\n').find((l) => l.trim()) || 'The text reader did not answer.').slice(0, 300) }); }
      resolve({ ok: true, lines });
    });
    p.on('error', (e) => { clearTimeout(t); resolve({ ok: false, error: e.message }); });
  });
}

// ---------- Path of Building links (pobb.in, poe.ninja, pastebin) -> the code ----------
async function pobFetch(input) {
  const s = String(input || '').trim();
  let url = null, m;
  if ((m = s.match(/pobb\.in\/(?:u\/[^/]+\/)?([A-Za-z0-9_-]+)/))) url = `https://pobb.in/${m[1]}/raw`;
  else if ((m = s.match(/poe\.ninja\/(?:poe2\/)?pob\/([A-Za-z0-9_-]+)/))) url = `https://poe.ninja/poe2/pob/raw/${m[1]}`;
  else if ((m = s.match(/pastebin\.com\/(?:raw\/)?([A-Za-z0-9]+)/))) url = `https://pastebin.com/raw/${m[1]}`;
  if (!url) return { ok: true, code: s };
  try { const code = (await getText(url)).trim(); if (code.length < 100) throw new Error('that page had no build code'); return { ok: true, code }; }
  catch (e) { return { ok: false, error: 'Could not get the code from that link (' + e.message + '). Open it and copy the code instead.' }; }
}

// ---------- full Path of Exile 2 patch notes (Steam news feed of the game) ----------
async function patchNotes() {
  const r = await fetch('https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2694490&count=20&maxlength=0&format=json', { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('Steam answered ' + r.status);
  const j = await r.json();
  const strip = (h) => String(h || '').replace(/\[\/?(list|\*|b|i|u|h\d|p|url[^\]]*|img[^\]]*)\]/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d)>/gi, '\n').replace(/<li>/gi, '\n• ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  return ((j.appnews || {}).newsitems || []).filter((n) => /patch|hotfix|update|notes|\d+\.\d+\.\d+/i.test(n.title))
    .map((n) => ({ title: n.title, url: n.url, date: new Date(n.date * 1000).toISOString().slice(0, 10), text: strip(n.contents).slice(0, 60000) }));
}

// ---------- loot filter: newest NeverSink PoE2 filter version (FilterBlade is built on it) ----------
async function filterLatest() {
  const r = await fetch('https://api.github.com/repos/NeverSinkDev/NeverSink-Filter-for-PoE2/releases/latest', { headers: { 'User-Agent': UA, Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('GitHub answered ' + r.status);
  const j = await r.json();
  return { version: String(j.tag_name || j.name || '').replace(/^v/i, ''), date: (j.published_at || '').slice(0, 10), url: j.html_url };
}
// reads the version line in a filter file this app just saved (FilterBlade/NeverSink write "# VERSION: x.y.z")
function filterVersionOf(file) {
  try {
    const head = fs.readFileSync(file, 'utf8').slice(0, 4000);
    const m = head.match(/VERSION[:\s]+v?([0-9][0-9.]*[0-9a-z]*)/i);
    return m ? m[1] : null;
  } catch (_) { return null; }
}

// ---------- the small always-on-top window ----------
let mini = null, miniKey = null;
function miniWindow(log) {
  if (mini && !mini.isDestroyed()) return mini;
  mini = new BrowserWindow({
    width: 300, height: 360, minWidth: 240, minHeight: 200, frame: false, transparent: true, resizable: true,
    alwaysOnTop: true, skipTaskbar: true, show: false, title: 'POE2 Companion mini',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  mini.setAlwaysOnTop(true, 'screen-saver');
  mini.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mini.loadFile(path.join(__dirname, '..', 'renderer', 'mini.html'));
  mini.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mini.on('closed', () => { mini = null; });
  mini.webContents.on('console-message', (_e, level, message, line, source) => { if (level >= 2) log('MINI', message, source + ':' + line); });
  return mini;
}

const isGpt = (ses) => { try { return /[\\/]Partitions[\\/]chatgpt$/i.test(ses.getStoragePath() || ''); } catch (_) { return false; } };
function register({ getWin, getStore, log: logFn, send }) {
  log = logFn;
  ipcMain.handle('extras:get', () => readJson('extras-data.json'));
  ipcMain.handle('mapdata:get', () => { try { return readJson('map-pins.json'); } catch (_) { return null; } });
  ipcMain.handle('ocr:read', async (_e, dataUrl) => { const r = await ocrImage(dataUrl); log('picture read', r.ok ? (r.lines.length + ' lines') : r.error); return r; });
  ipcMain.handle('pob:fetch', (_e, s) => pobFetch(s));
  ipcMain.handle('kb:patchNotes', async () => { try { return { ok: true, items: await patchNotes() }; } catch (e) { return { ok: false, error: e.message, items: [] }; } });
  ipcMain.handle('filter:latest', async () => { try { return { ok: true, ...(await filterLatest()) }; } catch (e) { return { ok: false, error: e.message }; } });
  ipcMain.handle('clipboard:image', (_e, dataUrl) => { clipboard.writeImage(nativeImage.createFromDataURL(dataUrl)); return true; });
  ipcMain.handle('clipboard:readImage', () => { const im = clipboard.readImage(); return im.isEmpty() ? null : im.toDataURL(); });
  ipcMain.handle('file:savePng', async (_e, { dataUrl, name }) => {
    const r = await dialog.showSaveDialog(getWin(), { title: 'Save picture', defaultPath: path.join(app.getPath('pictures'), String(name || 'build').replace(/[^\w .-]+/g, '') + '.png'), filters: [{ name: 'Picture', extensions: ['png'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, nativeImage.createFromDataURL(dataUrl).toPNG());
    return { ok: true, file: r.filePath };
  });
  // Backup and restore: everything the app saved (characters, notes, presets, settings). Never any keys or sign-ins.
  ipcMain.handle('data:export', async () => {
    const r = await dialog.showSaveDialog(getWin(), { title: 'Back up POE2 Companion', defaultPath: path.join(app.getPath('documents'), `POE2 Companion backup ${new Date().toISOString().slice(0, 10)}.json`), filters: [{ name: 'Backup', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, JSON.stringify({ app: 'POE2 Companion', version: app.getVersion(), saved: new Date().toISOString(), data: getStore().get() }, null, 2));
    return { ok: true, file: r.filePath };
  });
  ipcMain.handle('data:import', async () => {
    const r = await dialog.showOpenDialog(getWin(), { title: 'Restore a backup', properties: ['openFile'], filters: [{ name: 'Backup', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    let j; try { j = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch (_) { return { ok: false, error: 'That file is not a POE2 Companion backup.' }; }
    const d = j && j.app === 'POE2 Companion' ? j.data : null;
    if (!d || !Array.isArray(d.characters) || !d.settings) return { ok: false, error: 'That file is not a POE2 Companion backup.' };
    getStore().set(d);
    return { ok: true, from: j.saved };
  });
  // Bug report: app version, Windows version and the last lines of the app's own log. No keys, no sign-ins.
  ipcMain.handle('app:bugReport', () => {
    let tail = '';
    for (const d of [path.join(app.getPath('userData'), 'logs')]) { try { tail = fs.readFileSync(path.join(d, 'app.log'), 'utf8').split('\n').slice(-80).join('\n'); } catch (_) {} }
    tail = tail.replace(/(token|key|authorization|bearer)[^\n]*/gi, '$1 [hidden]');
    const st = getStore().get().settings || {};
    const safe = { theme: st.theme, zoom: st.zoom, overlay: st.overlay && { enabled: st.overlay.enabled, key: st.overlay.key }, mini: st.mini && { key: st.mini.key }, tray: st.tray };
    const text = `POE2 Companion bug report\nVersion: ${app.getVersion()}\nWindows: ${os.release()} (${os.arch()})\nScreen zoom: ${st.zoom || 1}\nSettings: ${JSON.stringify(safe)}\nWhen: ${new Date().toISOString()}\n\nWhat happened (write here):\n\n\n--- last lines of the app log ---\n${tail}`;
    clipboard.writeText(text);
    return { ok: true, chars: text.length };
  });
  // mini window
  const toggleMini = (force) => {
    const m = miniWindow(log);
    const show = force != null ? force : !m.isVisible();
    if (show) { m.showInactive(); } else m.hide();
    send('mini:state', show);
    return show;
  };
  ipcMain.handle('mini:toggle', (_e, on) => toggleMini(on));
  ipcMain.handle('mini:key', (_e, key) => {
    if (miniKey) { try { globalShortcut.unregister(miniKey); } catch (_) {} miniKey = null; }
    if (!key) return { ok: true };
    let ok = false; try { ok = globalShortcut.register(key, () => toggleMini()); } catch (_) {}
    if (ok) miniKey = key;
    return { ok, key };
  });
  ipcMain.handle('mini:act', (_e, k) => { send('timer:key', k); return true; });
  ipcMain.handle('mini:resize', (_e, h) => { if (mini && !mini.isDestroyed()) { const [w] = mini.getSize(); mini.setSize(w, Math.max(160, Math.min(700, Math.round(h)))); } return true; });
  // ChatGPT tab: sign-in pop-ups (Google, Microsoft, Apple, OpenAI) open in a small window that shares the tab's own sign-in.
  const CHATGPT_AUTH = /^https:\/\/([a-z0-9-]+\.)*(openai\.com|chatgpt\.com|accounts\.google\.com|login\.live\.com|login\.microsoftonline\.com|appleid\.apple\.com|account\.live\.com)\//i;
  app.on('web-contents-created', (_e, contents) => {
    if (contents.getType() !== 'webview') return;
    if (!isGpt(contents.session)) return;
    contents.setWindowOpenHandler(({ url }) => {
      if (CHATGPT_AUTH.test(url)) {
        return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 720, autoHideMenuBar: true, title: 'Sign in', parent: getWin() || undefined, webPreferences: { partition: 'persist:chatgpt', contextIsolation: true, nodeIntegration: false, sandbox: true } } };
      }
      if (/^https:\/\//.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
  });
  app.whenReady().then(() => {
    const ses = session.fromPartition('persist:chatgpt');
    // a normal Chrome name so Google sign-in does not say "this browser may not be secure"
    const chrome = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;
    ses.setUserAgent(chrome);
    // the microphone (voice mode) only for chatgpt.com, nothing else
    ses.setPermissionRequestHandler((wc, perm, cb, details) => {
      const u = (details && details.requestingUrl) || wc.getURL();
      cb((perm === 'media' || perm === 'clipboard-sanitized-write') && /^https:\/\/([a-z0-9-]+\.)*chatgpt\.com\//i.test(u));
    });
    ses.on('will-download', (_ev, item) => { item.setSaveDialogOptions({ title: 'Save file from ChatGPT', defaultPath: path.join(app.getPath('downloads'), item.getFilename()) }); });
    // the app's save file is opened a moment later by main.js
    setTimeout(() => {
      const store = getStore(); if (!store) return;
      const st = store.get().settings || {};
      if (st.mini && st.mini.key) { try { if (globalShortcut.register(st.mini.key, () => toggleMini())) miniKey = st.mini.key; } catch (_) {} }
    }, 1500);
  });
  ipcMain.handle('gptweb:signOut', async () => { const ses = session.fromPartition('persist:chatgpt'); await ses.clearStorageData(); await ses.clearCache(); return true; });
  ipcMain.handle('gptweb:paste', (_e, { id, text }) => {
    const { webContents } = require('electron');
    const wc = webContents.fromId(+id);
    if (!wc || !isGpt(wc.session)) return false;
    clipboard.writeText(String(text));
    wc.focus();
    // focus the message box, then paste (like pressing Ctrl+V). It never presses Send.
    wc.executeJavaScript(`(() => { const b = document.querySelector('#prompt-textarea, [contenteditable="true"], textarea'); if (b) { b.focus(); return true; } return false; })()`).then(() => wc.paste()).catch(() => wc.paste());
    return true;
  });
  // ---------- fonts: every font on this PC + every Google Font ----------
  ipcMain.handle('fonts:list', async () => {
    const cacheFile = path.join(app.getPath('userData'), 'fonts-cache.json');
    try { const c = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); if (Date.now() - c.at < 7 * 864e5 && c.google.length) return c; } catch (_) {}
    const system = await new Promise((resolve) => {
      if (process.platform !== 'win32') return resolve([]);
      const ps = "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }";
      const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true });
      let out = ''; const t = setTimeout(() => { try { p.kill(); } catch (_) {} }, 15000);
      p.stdout.on('data', (d) => { out += d.toString('utf8'); });
      p.on('close', () => { clearTimeout(t); resolve([...new Set(out.split(/\r?\n/).map((x) => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))); });
      p.on('error', () => { clearTimeout(t); resolve([]); });
    });
    let google = [];
    try {
      const txt = await getText('https://fonts.google.com/metadata/fonts', 15000);
      const j = JSON.parse(txt.replace(/^\)\]\}'\s*/, ''));
      google = (j.familyMetadataList || []).map((f) => [f.family, f.category || '']).sort((a, b) => a[0].localeCompare(b[0]));
    } catch (e) { log('google fonts list: ' + e.message); }
    const res = { at: Date.now(), system, google };
    if (google.length) { try { fs.writeFileSync(cacheFile, JSON.stringify(res)); } catch (_) {} }
    return res;
  });
  return { filterVersionOf, toggleMini, ocrImage };
}

module.exports = { register, filterVersionOf };
