/* POE2 Companion — renderer. Plain JS, no frameworks. */
'use strict';
const BOOT_T = performance.now();
function showCrash(msg) {
  try { window.api && window.api.logError && window.api.logError(msg); } catch (_) {}
  const el = document.getElementById('content');
  if (!el) return;
  el.hidden = false;
  el.innerHTML = '<div class="crash"><h2>Something went wrong</h2><p>The error was saved to the log. Send a screenshot of this to fix it.</p><pre></pre><button class="btn" id="crash-reload">Reload</button></div>';
  el.querySelector('pre').textContent = String(msg);
  el.querySelector('#crash-reload').addEventListener('click', () => location.reload());
}
function softError(msg) {
  try { window.api && window.api.logError && window.api.logError(msg); } catch (_) {}
  if (typeof toast === 'function' && typeof S !== 'undefined' && S.started) toast('Something went wrong (saved to the log): ' + String(msg).split('\n')[0].slice(0, 140), true);
  else showCrash(msg);
}
window.addEventListener('error', (e) => softError((e.error && e.error.stack) || e.message));
window.addEventListener('unhandledrejection', (e) => { e.preventDefault(); softError((e.reason && e.reason.stack) || e.reason); });

// ---------- icons ----------
const P = {
  star: '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z"/>',
  skull: '<path d="M12 2.5c-5 0-9 3.6-9 8.2 0 2.7 1.4 5.1 3.6 6.6V20a1.5 1.5 0 0 0 1.5 1.5h1.6v-2.6h1.4v2.6h1.8v-2.6h1.4v2.6h1.6A1.5 1.5 0 0 0 17.4 20v-2.7c2.2-1.5 3.6-3.9 3.6-6.6 0-4.6-4-8.2-9-8.2z"/><circle cx="8.6" cy="11.4" r="2"/><circle cx="15.4" cy="11.4" r="2"/><path d="M12 14.2l-1.1 2h2.2z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.6 3.5 5.2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  down: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  anvil: '<path d="M3 8h13c0 3 2 4 5 4v2c-3 0-5 1-6 3H9c-1-2-3-3-5-3V8z"/><path d="M8 17l-2 4h12l-2-4"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4M12 2v3"/>',
  note: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 11h8M8 15h8M8 19h5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.6 5.6l5 5M13.4 13.4l5 5M18.4 5.6l-5 5M10.6 13.4l-5 5"/>',
  trade: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  fwd: '<path d="M9 6l6 6-6 6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>',
  shield: '<path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  // class sigils
  Ranger: '<path d="M5 3c8 3 13 8 16 16"/><path d="M5 3c-1 6 1 12 6 16M3 21L17 7M13 7h4v4"/>',
  Huntress: '<path d="M3 21L19 5M15 3l6 0 0 6M8 12l4 4M5 15l4 4"/>',
  Warrior: '<path d="M14 3l7 7-4 4-7-7z"/><path d="M12 9L3 18l3 3 9-9"/>',
  Witch: '<path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 1-9z"/>',
  Sorceress: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  Mercenary: '<circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.5"/>',
  Monk: '<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="12" cy="16.5" r="1.2"/>',
  Druid: '<path d="M5 19c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 19L14 10"/>',
  Duelist: '<path d="M4 20L16 8M14 4h6v6M6 14l4 4M3 21l3-3"/>',
  Shadow: '<path d="M12 2l3 9-3 11-3-11z"/><path d="M8 13h8"/>',
  tree: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><circle cx="12" cy="12" r="2.2"/><path d="M12 7.2v2.6M10.4 13.6l-3.8 2.8M13.6 13.6l3.8 2.8"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  helm: '<path d="M4 14a8 8 0 0 1 16 0v4h-5l-1-3h-4l-1 3H4z"/><path d="M12 6v5"/>',
  larry: '<circle cx="12" cy="9" r="5"/><path d="M7.5 8.5h9M9 12.5c1.6 1.4 4.4 1.4 6 0"/><path d="M4 21c1.2-3.8 4.3-5.5 8-5.5s6.8 1.7 8 5.5"/><path d="M12 15.5v3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  funnel: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
  tools: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  atlas: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  Other: '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z"/>'
};
const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.Other}</svg>`;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);
const uid = () => Math.random().toString(36).slice(2, 10);

const CLASSES = ['Warrior', 'Ranger', 'Huntress', 'Witch', 'Sorceress', 'Mercenary', 'Monk', 'Druid', 'Duelist', 'Shadow'];
// Path of Exile 2 1.0: 10 classes, 26 ascendancies (from the game's passive tree data)
const ASC = {
  Warrior: ['Titan', 'Warbringer', 'Smith of Kitava'], Ranger: ['Deadeye', 'Pathfinder'], Huntress: ['Amazon', 'Spirit Walker', 'Ritualist'],
  Witch: ['Infernalist', 'Blood Mage', 'Lich'], Sorceress: ['Stormweaver', 'Chronomancer', 'Disciple of Varashta'],
  Mercenary: ['Tactician', 'Witchhunter', 'Gemling Legionnaire'], Monk: ['Martial Artist', 'Invoker', 'Acolyte of Chayula'],
  Druid: ['Oracle', 'Shaman'], Duelist: ['Master at Arms', 'Knight'], Shadow: ['Assassin', 'Infiltrator']
};
const ascClass = (a) => Object.keys(ASC).find((c) => ASC[c].includes(a)) || '';
const ACTS = ['Act 1', 'Act 2', 'Act 3', 'Act 4', 'Act 5', 'Act 6', 'Interludes', 'Endgame maps'];
const BANDS = [['1–15', 1, 15], ['16–30', 16, 30], ['31–45', 31, 45], ['46–60', 46, 60], ['61–80', 61, 80], ['81–100', 81, 100]];
const THEMES = [
  { id: 'ember', name: 'Ember', bg: '#0D0B0A', c: ['#D9AE5E', '#211B16', '#EEE7DA'], ic: 'star' },
  { id: 'frost', name: 'Frost Skull', bg: '#060D18', c: ['#4CC3FF', '#10223A', '#E4F2FF'], ic: 'skull' },
  { id: 'blood', name: 'Blood Moon', bg: '#0E0707', c: ['#E04848', '#261212', '#F6E6E6'], ic: 'skull' },
  { id: 'toxic', name: 'Toxic', bg: '#070B07', c: ['#8EE04A', '#152015', '#E9F7E3'], ic: 'Druid' },
  { id: 'void', name: 'Void', bg: '#0A0712', c: ['#A97CFF', '#1C1530', '#EEE8FF'], ic: 'Sorceress' },
  { id: 'ash', name: 'Ash (light)', bg: '#EDEAE4', c: ['#8A5A1F', '#FFFFFF', '#221E1A'], ic: 'star' }
];
const ACCENTS = ['', '#D9AE5E', '#4CC3FF', '#E04848', '#8EE04A', '#A97CFF', '#FF8A3D', '#F06CC0'];
const SITES = {
  mob: { name: 'Mobalytics', home: 'https://mobalytics.gg/poe-2', links: [['Home', 'https://mobalytics.gg/poe-2'], ['Tier list', 'https://mobalytics.gg/poe-2/tier-list'], ['Classes', 'https://mobalytics.gg/poe-2/classes']] },
  ninja: { name: 'poe.ninja', home: 'https://poe.ninja/poe2/builds', links: [['Builds', 'https://poe.ninja/poe2/builds'], ['Home', 'https://poe.ninja/poe2']] },
  filter: { name: 'FilterBlade', home: 'https://www.filterblade.xyz/?game=Poe2', links: [['Filter', 'https://www.filterblade.xyz/?game=Poe2'], ['Home', 'https://www.filterblade.xyz/']], note: 'Make your loot filter here, then press Download or Sync. Downloads go to your Path of Exile 2 filter folder.', tool: true },
  gpt: { name: 'ChatGPT', home: 'https://chatgpt.com/', links: [['New chat', 'https://chatgpt.com/']], partition: 'persist:chatgpt', tool: true, gpt: true, note: 'This is the normal chatgpt.com website. Sign in with your own account; the sign-in stays only on this PC. The buttons copy your character info or paste a question into the message box. You always press Send yourself.' },
  db: { name: 'poe2db', home: 'https://poe2db.tw/us/', links: [['Home', 'https://poe2db.tw/us/'], ['Uniques', 'https://poe2db.tw/us/Unique_item'], ['Gems', 'https://poe2db.tw/us/Gem'], ['Passives', 'https://poe2db.tw/us/Passive_Skill_Tree']] }
};

// ---------- api (real in the app, pretend in a plain browser preview) ----------
const bridge = window.api || makeMockApi(); // window.api comes from preload.js

// ---------- state ----------
const S = {
  info: { version: '?', dev: false }, data: null, builds: { builds: [] }, newIds: new Set(),
  view: 'builds', cls: 'All', asc: '', cat: 'all', q: '', charMenu: false, started: false, treeMode: 'taken', treeQ: '', treeCount: 0,
  update: null, updDismissed: false, updProgress: null, refreshing: false, lastRefresh: null, band: 0,
  dev: { releases: [], sel: null, required: false, notes: '', busy: '', status: null, tokenInfo: null }
};
const cur = () => S.data.characters.find((c) => c.id === S.data.settings.activeChar) || S.data.characters[0];
const allBuilds = () => [...(S.builds.builds || []), ...(S.data.savedBuilds || []).map((b) => ({ ...b, mine: true }))];
const findBuild = (id) => allBuilds().find((b) => b.id === id);

function save(patch) {
  S.data = { ...S.data, ...patch };
  bridge.setStore(patch).catch((e) => toast('Could not save: ' + e.message, true));
}
function saveSettings(p) { save({ settings: { ...S.data.settings, ...p } }); }
function saveChar(p) {
  const id = cur().id;
  save({ characters: S.data.characters.map((c) => (c.id === id ? { ...c, ...p } : c)) });
}

function toast(msg, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  $('#toast-root').appendChild(t);
  setTimeout(() => t.remove(), 3800);
}

function applyTheme() {
  const s = S.data.settings, html = document.documentElement;
  html.dataset.theme = s.theme || 'ember';
  if (s.accent) { html.style.setProperty('--accent', s.accent); html.style.setProperty('--accent2', s.accent); html.style.setProperty('--soft', s.accent + '22'); html.style.setProperty('--glow', s.accent + '55'); }
  else ['--accent', '--accent2', '--soft', '--glow'].forEach((v) => html.style.removeProperty(v));
}
const brandIcon = () => (['frost', 'blood'].includes(S.data.settings.theme) ? 'skull' : 'star');

// ---------- title bar ----------
function renderTitle() {
  const c = cur();
  const stamp = S.lastRefresh ? 'Updated ' + timeAgo(S.lastRefresh) : '';
  $('#titlebar').innerHTML = `
    <div class="brand">${icon(brandIcon())}<span>POE2 Companion</span><span class="v">v${esc(S.info.version)}</span></div>
    <div class="grow"></div>
    ${S.update && S.updDismissed ? `<button class="upd-pill" data-act="show-update">${icon('down')} Update ${esc(S.update.version)}</button>` : ''}
    <div class="no-drag" style="position:relative">
      <button class="char-btn" data-act="char-menu" aria-haspopup="menu" aria-expanded="${S.charMenu}">
        <span class="avatar">${icon(c.cls || 'Other')}</span>
        <span class="n">${esc(c.name)}</span><span class="s">${esc(c.asc || c.cls || 'No class')} · Lv ${c.level}</span>${icon('chev')}
      </button>
      ${S.charMenu ? `<div class="menu" role="menu" style="right:0">
        ${S.data.characters.map((x) => `<button role="menuitem" data-act="pick-char" data-id="${x.id}" aria-current="${x.id === c.id}"><span class="avatar">${icon(x.cls || 'Other')}</span><span class="grow">${esc(x.name)}</span><span class="muted">${esc(x.cls || '')} · ${x.level}</span></button>`).join('')}
        <div class="sep"></div>
        <button role="menuitem" data-act="new-char">${icon('plus')} Add character</button>
        <button role="menuitem" data-act="go" data-v="chars">${icon('users')} Manage characters</button>
      </div>` : ''}
    </div>
    <button class="btn primary ${S.refreshing ? 'spin' : ''}" data-act="refresh" title="Get the newest builds and check for app updates">${icon('refresh')} Refresh</button>
    <span class="stamp no-drag">${esc(stamp)}</span>`;
}

// ---------- banner ----------
function renderBanner() {
  const u = S.update, el = $('#banner');
  if (!u || u.required || S.updDismissed) { el.innerHTML = S.updProgress != null && !u?.required ? progressBanner() : ''; renderRequired(); return; }
  el.innerHTML = S.updProgress != null ? progressBanner() : `
    <div class="banner">${icon('down')}
      <div class="t"><strong>Update available — v${esc(u.version)}.</strong> <span class="muted">${esc(firstLine(u.notes) || 'See what\'s new in the patch notes.')}</span></div>
      <button class="btn ghost small" data-act="notes">Patch notes</button>
      <button class="btn primary small" data-act="install">Update</button>
      <button class="btn ghost small" data-act="dismiss">Not now</button>
    </div>`;
  renderRequired();
}
function progressBanner() {
  return `<div class="banner">${icon('down')}<div class="t"><strong>Downloading update…</strong>
    <div class="bar" style="margin-top:6px;max-width:420px"><i style="width:${S.updProgress || 0}%"></i></div></div><span class="muted">${S.updProgress || 0}%</span></div>`;
}
function renderRequired() {
  const root = $('#modal-root');
  if (S.update && S.update.required) {
    root.innerHTML = `<div class="overlay"><div class="modal required" role="dialog" aria-modal="true" aria-labelledby="rq">
      <div class="row">${icon('shield')}<h2 id="rq" class="h1" style="font-size:22px">Update required</h2></div>
      <p class="muted" style="margin:0">Version ${esc(S.update.version)} is needed to keep using POE2 Companion.</p>
      ${S.update.notes ? `<pre class="input" style="white-space:pre-wrap;margin:0;padding:12px">${esc(S.update.notes)}</pre>` : ''}
      ${S.updProgress != null ? `<div class="bar"><i style="width:${S.updProgress}%"></i></div><span class="muted">${S.updProgress}% — the app restarts by itself when it's done.</span>`
        : '<button class="btn primary" data-act="install">Update now</button>'}
    </div></div>`;
    root.dataset.kind = 'required';
  } else if (root.dataset.kind === 'required') { root.innerHTML = ''; root.dataset.kind = ''; }
  // any other open popup (What's new, Save build…) is left alone so it can still be closed
}

// ---------- sidebar ----------
function renderSidebar() {
  const groups = [
    [null, [['builds', 'grid', 'Builds'], ['tree', 'tree', 'Skill Tree'], ['gear', 'helm', 'Gear'], ['atlas', 'atlas', 'Atlas'], ['progress', 'target', 'My Progress'], ['chars', 'users', 'Characters']]],
    ['Helpers', [['larry', 'larry', 'Larry the Life Coach'], ['ai', 'spark', 'AI Helper'], ['gpt', 'chat', 'ChatGPT']]],
    ['Plan & track', [['buildcheck', 'shield', 'Build Check'], ['items', 'bag', 'Items'], ['leveling', 'route', 'Leveling'], ['tracker', 'pulse', 'Tracker']]],
    ['Tools', [['craft', 'anvil', 'Crafting Lab'], ['regex', 'search', 'Regex Builder'], ['timer', 'clock', 'Speedrun Timer'], ['notes', 'note', 'Notes']]],
    ['Websites', [['mob', 'globe', 'Mobalytics'], ['ninja', 'chart', 'poe.ninja'], ['db', 'book', 'poe2db'], ['filter', 'funnel', 'FilterBlade']]],
    [null, [['settings', 'gear', 'Settings']]]
  ];
  // each group in A–Z order (case doesn't matter)
  for (const g of groups) g[1].sort((a, b) => a[2].localeCompare(b[2], 'en', { sensitivity: 'base' }));
  const items = groups.flatMap(([, it]) => it);
  const n = allBuilds().filter((b) => S.newIds.has(b.id)).length;
  const navBtn = ([v, ic, label]) => `<button class="nav" data-act="go" data-v="${v}" aria-current="${S.view === v ? 'page' : 'false'}">${icon(ic)}<span class="nav-l">${label}</span>${v === 'builds' && n ? `<span class="tag">${n} NEW</span>` : ''}</button>`;
  void items;
  $('#sidebar').innerHTML = `<button class="nav ksearch-btn" data-act="x-search" title="Search everything (Ctrl+K)">${icon('search')}<span class="nav-l">Search</span><kbd>Ctrl K</kbd></button>` + groups.map(([title, it]) => (title ? `<div class="side-title">${title}</div>` : '') + it.map(navBtn).join('')).join('') +
    (S.info.dev ? `<div class="side-sep"></div><button class="nav" data-act="go" data-v="dev" aria-current="${S.view === 'dev' ? 'page' : 'false'}">${icon('code')}Dev Panel<span class="tag">ONLY YOU</span></button>` : '') +
    `<div class="side-foot">${icon('shield')}<div><b>Ban-safe.</b> This app never touches the game, its files or your keys.</div></div>`;
}

// ---------- views ----------
function render() {
  applyTheme(); renderTitle(); renderBanner(); renderSidebar();
  const web = S.view in SITES;
  $('#content').hidden = web;
  $('#content').classList.toggle('flush', S.view === 'tree' || S.view === 'ai' || S.view === 'larry' || S.view === 'atlas');
  if (web) ensureSite(S.view);
  $('#sites').classList.toggle('on', web);
  document.querySelectorAll('.site').forEach((el) => el.classList.toggle('off', el.dataset.site !== S.view));
  // a redraw must not steal the box you are typing in
  const ae = document.activeElement, keep = ae && ae.closest && ae.closest('#content') && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)
    ? { sel: ae.id ? '#' + CSS.escape(ae.id) : ae.name && ae.form && ae.form.dataset.form ? `form[data-form="${ae.form.dataset.form}"] [name="${ae.name}"]` : null, val: ae.value, pos: ae.selectionStart } : null;
  if (!web) $('#content').innerHTML = ({ builds: viewBuilds, tree: viewTree, ai: viewAI, larry: viewLarry, craft: viewCraft, regex: viewRegex, timer: viewTimer, notes: viewNotes, leveling: viewLeveling, buildcheck: viewBuildCheck, items: viewItems, tracker: viewTracker, gear: viewGear, atlas: viewAtlas, progress: viewProgress, chars: viewChars, settings: viewSettings, dev: viewDev }[S.view] || viewBuilds)();
  if (keep && keep.sel) { const n = document.querySelector(keep.sel); if (n && n !== document.activeElement) { if (n.value === '' && keep.val && n.type !== 'checkbox' && n.type !== 'radio' && n.type !== 'range') n.value = keep.val; n.focus(); try { n.setSelectionRange(keep.pos, keep.pos); } catch (_) {} } }
  if (S.view === 'tree') mountTree();
  if (S.view === 'ai') afterAI();
  if (S.view === 'larry') afterLarry();
  if (S.view === 'atlas') mountAtlas();
  afterExtras();
}

function viewBuilds() {
  const c = cur();
  const all = allBuilds();
  const q = S.q.trim().toLowerCase();
  let list = all.filter((b) => (S.cls === 'All' || b.cls === S.cls || ascClass(b.asc) === S.cls) && (!S.asc || b.asc === S.asc) && (!q || [b.name, b.asc, b.cls, b.skill || '', b.desc || '', ...(b.tags || [])].join(' ').toLowerCase().includes(q)));
  const STYLES = S.builds.categories || ['Melee', 'Ranged', 'Caster', 'Minions', 'Traps', 'Totems', 'Levelling'];
  const styleCount = Object.fromEntries(STYLES.map((st) => [st, list.filter((b) => b.cat === st).length]));
  if (S.style) list = list.filter((b) => b.cat === S.style);
  const cats = [['all', 'All builds'], ['top', 'Top tier'], ['popular', 'Most played'], ['guides', 'Community guides'], ['newest', 'Newest'], ['starter', 'League starters'], ['endgame', 'Endgame'], ['budget', 'Budget & SSF'], ['mine', 'Saved by me']];
  const inCat = (b, k) => k === 'all' || (k === 'top' && b.tier === 'S') || (k === 'newest') || (k === 'popular' && !!popShare(b.asc)) || (k === 'guides' && b.source === 'Community guides') || (k === 'endgame' && (b.tags || []).some((t) => /endgame|bossing/i.test(t))) || (k === 'budget' && (b.tags || []).some((t) => /budget|ssf/i.test(t))) || (k === 'starter' && (b.tags || []).includes('League starter')) || (k === 'mine' && b.mine);
  const counts = Object.fromEntries(cats.map(([k]) => [k, list.filter((b) => inCat(b, k)).length]));
  list = list.filter((b) => inCat(b, S.cat));
  if (S.cat === 'popular') list.sort((a, b) => popShare(b.asc) - popShare(a.asc) || a.name.localeCompare(b.name));
  else if (S.cat === 'newest') list.sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
  else { const rank = { S: 0, A: 1, B: 2, C: 3 }; list.sort((a, b) => (rank[a.tier] ?? 9) - (rank[b.tier] ?? 9) || a.name.localeCompare(b.name)); }
  const using = findBuild(c.buildId);
  S.lastBuildList = list;
  return `
    <section class="hero">
      <div class="sigil">${icon(c.cls || 'Other')}</div>
      <div class="grow"><h1 class="h1">Builds</h1>
        <div class="sub">${esc(c.name)} · ${esc(c.cls || 'pick a class')} · ${using ? 'using <b>' + esc(using.name) + '</b>' : 'no build picked yet'}${S.builds.updated ? ' · list from ' + esc(S.builds.updated) : ''}</div></div>
      <div class="row">
        ${c.cls ? `<button class="btn ghost" data-act="cls" data-c="${esc(c.cls)}">${icon(c.cls)} Only ${esc(c.cls)}</button>` : ''}
        <button class="btn" data-act="spin-build" title="Can't decide? Spin for a random build from the list you're looking at">${icon('wheel')} Spin the wheel</button>
        <button class="btn" data-act="add-build">${icon('plus')} Add build</button>
      </div>
    </section>
    <div class="row">
      <label class="search">${icon('search')}<span class="sr">Search builds</span><input id="q" type="search" placeholder="Search builds, skills, ascendancies…" value="${esc(S.q)}"></label>
    </div>
    <div class="chips" role="group" aria-label="Class">
      ${['All', ...CLASSES].map((k) => `<button class="chip" data-act="cls" data-c="${k}" aria-pressed="${S.cls === k}">${k === 'All' ? icon('grid') : icon(k)}${k}</button>`).join('')}
    </div>
    ${ASC[S.cls] ? `<div class="chips sub" role="group" aria-label="Ascendancy"><span class="label">Ascendancy</span>
      ${['', ...ASC[S.cls]].map((a) => `<button class="chip small" data-act="asc" data-a="${esc(a)}" aria-pressed="${S.asc === a}">${a || 'All ' + esc(S.cls)}</button>`).join('')}</div>` : ''}
    <div class="chips sub" role="group" aria-label="Play style"><span class="label">Play style</span>
      ${['', ...STYLES].map((st) => `<button class="chip small" data-act="style" data-s="${esc(st)}" aria-pressed="${(S.style || '') === st}">${st || 'Any'}${st ? `<span class="c">${styleCount[st]}</span>` : ''}</button>`).join('')}</div>
    <div class="tabs" role="group" aria-label="Category">
      ${cats.map(([k, label]) => `<button class="tab" data-act="cat" data-k="${k}" aria-pressed="${S.cat === k}">${label}<span class="c">${counts[k]}</span></button>`).join('')}
    </div>
    ${list.length ? `<div class="grid">${list.slice(0, S.buildLimit || 48).map((b, i) => card(b, i, c)).join('')}</div>
      ${list.length > (S.buildLimit || 48) ? `<div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-act="more-builds">Show more (${list.length - (S.buildLimit || 48)} left)</button></div>` : ''}`
      : `<div class="empty">${icon('bookmark')}<div><b>No builds here yet.</b></div><div>${S.cat === 'mine' ? 'Open Mobalytics or poe.ninja and press "Save this build", or use Add build.' : 'Try another class or category.'}</div></div>`}
    <p class="note">${esc(S.builds.note || '')} ${S.builds.source === 'offline' ? '· Offline: showing the built-in list.' : ''}</p>`;
}
function popShare(asc) { const p = S.builds && S.builds.popularity; return p && p.share && p.share[asc] ? (+p.share[asc]).toFixed(1) : ''; }
function card(b, i, c) {
  if (!ITEMS.data) loadItems();
  const isNew = S.newIds.has(b.id), using = c.buildId === b.id;
  return `<article class="card" style="animation-delay:${Math.min(i, 12) * 30}ms">
    <div class="card-top">${b.tier ? `<span class="badge tier ${b.tier}">${b.tier}-TIER</span>` : b.source === 'Community guides' ? '<span class="badge tier B">GUIDE</span>' : ''}
      ${isNew ? '<span class="badge new">NEW</span>' : b.mine ? '<span class="badge mine">SAVED</span>' : ''}
      ${b.skill && gemPic(b.skill, 'card-gem') ? gemPic(b.skill, 'card-gem') : icon(b.cls || ascClass(b.asc) || 'Other', 'i sig')}
      ${popShare(b.asc) ? `<span class="badge pop" title="Share of characters on the poe.ninja ladder">${popShare(b.asc)}% play ${esc(b.asc)}</span>` : ''}</div>
    <div class="card-b">
      <h3>${esc(b.name)}</h3>
      <div class="muted">${esc(b.cls || ascClass(b.asc) || 'Class: see guide')}${b.asc && b.asc !== b.name ? ' · ' + esc(b.asc) : ''}${b.skill ? ' · <b class="skill-name">' + esc(b.skill) + '</b>' : ''}</div>
      ${b.desc ? `<p class="card-desc">${esc(b.desc)}</p>` : ''}
      ${b.needs ? `<div class="card-needs">Needs: ${esc(b.needs)}</div>` : ''}
      ${b.cat ? `<div class="card-cat">${esc(b.cat)}${b.author ? ' · by ' + esc(b.author) : ''}</div>` : ''}
      <div class="pills">${(b.tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div>
      ${(() => { const g = guideFor(b); return g ? `<div class="card-link" title="${esc(g.url)}">${icon('globe')} Mobalytics: ${esc(g.note)}</div>` : ''; })()}
      <div class="card-actions">
        ${(() => { const g = guideFor(b); return g ? `<button class="btn small" data-act="open-build" data-id="${esc(b.id)}" title="Opens ${esc(g.url)} in the Mobalytics tab">${icon('ext')} Mobalytics guide</button>` : ''; })()}
        ${b.url && !/mobalytics\.gg/.test(b.url) ? `<button class="btn small ghost" data-act="open-build-src" data-id="${esc(b.id)}" title="${esc(b.url)}">${icon('ext')} ${esc(siteName(b.url))}</button>` : ''}
        <button class="btn small ${using ? 'primary' : 'ghost'}" data-act="use-build" data-id="${esc(b.id)}">${using ? 'Using' : 'Use for ' + esc(c.name)}</button>
        ${b.mine ? `<button class="btn small icon danger" data-act="del-build" data-id="${esc(b.id)}" aria-label="Delete saved build">${icon('x')}</button>` : ''}
      </div>
    </div></article>`;
}

function viewProgress() {
  const c = cur(), b = findBuild(c.buildId);
  const [bn, lo, hi] = BANDS[S.band];
  const steps = (c.tree || []).map((s, i) => ({ ...s, i })).filter((s) => s.lv >= lo && s.lv <= hi).sort((a, z) => a.lv - z.lv);
  const actsDone = ACTS.filter((_, i) => c.acts && c.acts[i]).length;
  const gearDone = (c.gear || []).filter((g) => g.done).length;
  const nextStep = (c.tree || []).filter((s) => !s.done).sort((a, z) => a.lv - z.lv)[0];
  return `
    <section class="hero">
      <div class="sigil">${icon(c.cls || 'Other')}</div>
      <div class="grow"><h1 class="h1">My Progress</h1><div class="sub">${esc(c.name)} · ${esc(c.cls || 'no class')} · tracked by hand, never touches the game</div></div>
      <button class="btn" data-act="copy-char">${icon('bookmark')} Copy my character info</button>
      ${nextStep ? `<div class="linked"><div class="label">Next</div><div><b>Lv ${nextStep.lv}</b> ${esc(nextStep.text)}</div></div>` : ''}
    </section>
    <div class="cols">
      <div class="stack">
        <section class="panel">
          <div class="label">Level</div>
          <div class="level">
            <button class="btn icon" data-act="lvl" data-d="-1" aria-label="Level down">−</button>
            <div class="num">${c.level}</div>
            <button class="btn primary" data-act="lvl" data-d="1" style="min-height:46px;font-size:15px">+1 Level</button>
          </div>
          <div class="bar"><i style="width:${c.level}%"></i></div>
          <span class="muted" style="font-size:12px">${c.level} / 100</span>
        </section>
        <section class="panel">
          <div class="row"><div class="label grow">Campaign</div><span class="muted">${actsDone}/${ACTS.length}</span></div>
          ${c.imported ? '<p class="muted" style="margin:0;font-size:12px">poe.ninja doesn\'t share campaign progress, so tick acts here.</p>' : ''}
          ${ACTS.map((a, i) => `<label class="check ${c.acts && c.acts[i] ? 'done' : ''}"><input type="checkbox" data-chg="act" data-i="${i}" ${c.acts && c.acts[i] ? 'checked' : ''}><span class="t">${a}</span></label>`).join('')}
        </section>
        <section class="panel">
          <div class="label">Passive tree</div>
          <div class="row"><span class="grow">${treeSummary(c)}</span><button class="btn small" data-act="go" data-v="tree">${icon('tree')} Open tree</button></div>
        </section>
        <section class="panel">
          <div class="label">Build</div>
          ${b ? `<div class="linked"><div class="sigil">${icon(b.cls || 'Other')}</div><div class="grow"><b>${esc(b.name)}</b><div class="muted">${esc(b.cls || '')}${b.tier ? ' · ' + b.tier + '-Tier' : ''}</div></div><button class="btn small" data-act="open-build" data-id="${esc(b.id)}">${icon('ext')} Guide</button></div>`
            : `<p class="muted" style="margin:0">No build picked. Go to Builds and press "Use for ${esc(c.name)}".</p><button class="btn" data-act="go" data-v="builds">${icon('grid')} Pick a build</button>`}
        </section>
      </div>
      <div class="stack">
        <section class="panel">
          <div class="label">Skill tree plan by level</div>
            <div class="bands" role="group" aria-label="Level range">${BANDS.map(([n], i) => `<button class="chip" data-act="band" data-i="${i}" aria-pressed="${S.band === i}">${n}</button>`).join('')}</div>
          ${steps.length ? steps.map((s) => `<label class="check ${s.done ? 'done' : ''}"><input type="checkbox" data-chg="step" data-i="${s.i}" ${s.done ? 'checked' : ''}><span class="lv">Lv ${s.lv}</span><span class="t">${esc(s.text)}</span><button class="x" data-act="del-step" data-i="${s.i}" aria-label="Remove step">${icon('x')}</button></label>`).join('')
            : `<p class="muted" style="margin:0">No points planned for levels ${bn} yet. Add what to take from your build guide.</p>`}
          <form class="add-row" data-form="step">
            <input class="input" name="lv" type="number" min="${lo}" max="${hi}" value="${Math.min(Math.max(c.level, lo), hi)}" style="width:86px" aria-label="Level">
            <input class="input grow" name="text" placeholder="e.g. Take the projectile damage notable" aria-label="What to take" required>
            <button class="btn">${icon('plus')} Add</button>
          </form>
        </section>
        <section class="panel">
          <div class="row"><div class="label grow">Gems &amp; gear</div><span class="muted">${gearDone}/${(c.gear || []).length}</span></div>
          ${(c.gear || []).map((g, i) => `<label class="check ${g.done ? 'done' : ''}"><input type="checkbox" data-chg="gear" data-i="${i}" ${g.done ? 'checked' : ''}><span class="t">${esc(g.text)}</span><button class="x" data-act="del-gear" data-i="${i}" aria-label="Remove item">${icon('x')}</button></label>`).join('') || '<p class="muted" style="margin:0">Add the gems and gear your build needs.</p>'}
          <form class="add-row" data-form="gear"><input class="input grow" name="text" placeholder="e.g. Lightning Arrow gem" aria-label="Gem or gear" required><button class="btn">${icon('plus')} Add</button></form>
        </section>
        <section class="panel">
          <label class="field"><span>Notes</span><textarea class="input" data-chg="notes" placeholder="Anything to remember for this character">${esc(c.notes || '')}</textarea></label>
        </section>
      </div>
    </div>`;
}

function viewChars() {
  return `
    <section class="hero"><div class="sigil">${icon('users')}</div><div class="grow"><h1 class="h1">Characters</h1><div class="sub">Each character keeps its own build, level and progress.</div></div>
      <button class="btn" data-act="import-open">${icon('import')} Import character</button>
      <button class="btn primary" data-act="new-char">${icon('plus')} Add character</button></section>
    <div class="grid">${S.data.characters.map((c) => {
      const b = findBuild(c.buildId);
      return `<article class="card"><div class="card-top">${c.id === cur().id ? '<span class="badge tier">PLAYING</span>' : ''}${icon(c.cls || 'Other', 'i sig')}</div>
        <div class="card-b"><h3>${esc(c.name)}</h3><div class="muted">${esc(c.cls || 'No class')} · Level ${c.level}</div>
          <div class="muted">${b ? 'Build: ' + esc(b.name) : 'No build yet'}</div>
          ${c.imported ? `<div class="muted" style="font-size:12px">${syncedLine(c)}</div>` : ''}
          <div class="card-actions">
            <button class="btn small ${c.id === cur().id ? 'primary' : ''}" data-act="pick-char" data-id="${c.id}">${c.id === cur().id ? 'Playing' : 'Switch'}</button>
            <button class="btn small ghost" data-act="edit-char" data-id="${c.id}">Edit</button>
            ${c.imported && c.imported.source && c.imported.source.url ? `<button class="btn small ghost ${S.syncing === c.id ? 'spin' : ''}" data-act="sync-char" data-id="${c.id}" title="Update from poe.ninja">${icon('refresh')}</button>` : ''}
            ${S.data.characters.length > 1 ? `<button class="btn small icon danger" data-act="del-char" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">${icon('x')}</button>` : ''}
          </div></div></article>`;
    }).join('')}</div>`;
}

function viewSettings() {
  const s = S.data.settings;
  return `
    <section class="hero"><div class="sigil">${icon('gear')}</div><div class="grow"><h1 class="h1">Settings</h1><div class="sub">Themes, text size, overlay and updates</div></div></section>
    <div class="stack">
      <section class="panel"><div class="label">Theme</div>
        <div class="themes">${THEMES.map((t) => `<button class="theme" data-act="theme" data-t="${t.id}" aria-pressed="${s.theme === t.id}">
          <div class="sw" style="background:${t.bg};color:${t.c[0]}">${icon(t.ic)}${t.c.map((x) => `<i style="background:${x}"></i>`).join('')}</div>
          <div class="nm"><span>${t.name}</span>${s.theme === t.id ? '<span style="color:var(--accent2)">✓</span>' : ''}</div></button>`).join('')}</div>
      </section>
      <section class="panel"><div class="label">Accent color</div>
        <div class="swatches">${ACCENTS.map((a) => `<button class="swatch" data-act="accent" data-a="${a}" aria-pressed="${(s.accent || '') === a}" aria-label="${a || 'Theme default'}" style="background:${a || 'linear-gradient(135deg, var(--panel2) 50%, var(--line2) 50%)'}"></button>`).join('')}
          <label class="row muted" style="margin-left:8px">Custom <input type="color" data-chg="accent" value="${s.accent || '#D9AE5E'}" style="width:40px;height:34px;border:0;background:none"></label></div>
      </section>
      <section class="panel"><div class="label">Text and app size</div>
        <div class="row"><span class="muted">A</span><input type="range" class="grow" min="0.8" max="1.5" step="0.05" value="${s.zoom || 1}" data-zoom aria-label="Text and app size"><span style="font-size:20px">A</span><b style="min-width:52px;text-align:right" id="zoom-val">${Math.round((s.zoom || 1) * 100)}%</b>
          <button class="btn small ghost" data-act="zoom-reset">Reset</button></div>
        <p class="muted" style="margin:0;font-size:13px">Makes all text, buttons and the skill tree and Atlas names bigger or smaller.</p>
      </section>
      <section class="panel"><div class="label">Overlay</div>
        <label class="toggle"><input type="checkbox" data-chg="overlay-on" ${(s.overlay || {}).enabled ? 'checked' : ''}><span><b>Overlay hotkey</b><br><span class="muted">Press your key to pop the app up on top of your screen, press it again to hide it. It only shows and hides this window: it never reads or touches the game, so it stays ban-safe. Play the game in <b>Windowed Fullscreen</b> so the overlay can show on top.</span></span></label>
        <div class="row wrap">
          <span class="muted">Hotkey</span>
          <button class="btn ${S.recKey ? 'primary' : ''}" data-act="overlay-key" style="min-width:170px">${S.recKey ? 'Press keys…' : esc((s.overlay || {}).key || 'Alt+Q')}</button>
          <span class="muted" style="font-size:12.5px">Use a modifier, like Alt+Q or Ctrl+Shift+O, so it doesn't clash with game keys.</span>
        </div>
        <div class="row"><span class="muted" style="min-width:110px">See-through</span><input type="range" class="grow" min="0.5" max="1" step="0.05" value="${(s.overlay || {}).opacity || 0.95}" data-overlay-opacity aria-label="Overlay see-through"><b style="min-width:52px;text-align:right" id="ov-val">${Math.round(((s.overlay || {}).opacity || 0.95) * 100)}%</b></div>
        ${S.overlayMsg ? `<div class="${S.overlayMsg.ok ? 'muted' : 'msg-err'}">${esc(S.overlayMsg.text)}</div>` : ''}
      </section>
      <section class="panel"><div class="label">Updates</div>
        <label class="field"><span><b>Trade league</b> <span class="muted">used by “Find on trade” on the Gear page</span></span><input class="input" data-chg="trade-league" value="${esc(s.tradeLeague || String(S.builds.league || '').replace(/\s*\(.*\)\s*$/, '') || 'Standard')}" placeholder="Conquerors of Wraeclast"></label>
        <label class="toggle"><input type="checkbox" data-chg="tray" ${s.tray ? 'checked' : ''}><span><b>Background mode</b><br><span class="muted">Keeps a small tray icon running and checks for new builds every few hours, even when the window is closed. Starts with Windows.</span></span></label>
        <div class="row"><button class="btn" data-act="refresh">${icon('refresh')} Check for updates now</button><span class="muted">You have v${esc(S.info.version)}${S.update ? ' · v' + esc(S.update.version) + ' is available' : S.updState && S.updState.status === 'none' ? ' · newest version' : ''}</span></div>
        ${S.updState && S.updState.status === 'error' ? `<div class="msg-err">Couldn't check for updates: ${esc(S.updState.message)}</div>` : ''}
      </section>
      ${settingsExtras()}
      <section class="panel"><div class="label">About</div>
        <p style="margin:0"><b>POE2 Companion</b> v${esc(S.info.version)} · © 2026 realTrapman859. All rights reserved.</p>
        <p style="margin:0" class="muted">Free, fan-made app. Not affiliated with or endorsed by Grinding Gear Games. "Path of Exile" and related names and art belong to Grinding Gear Games. Passive tree data and icons from Path of Building (PoE2), MIT license. Item pictures, base stats and lore come from the game's own files via the RePoE export. Fonts: Cinzel and Alegreya Sans (SIL Open Font License). The app's code, screens and designs may not be copied or reused without permission.</p>
      </section>
      <section class="panel"><div class="label">Ban safety</div>
        <p style="margin:0" class="muted">POE2 Companion is its own window. It never reads game memory, never reads or changes game files (including the log), never sends key presses and never injects anything.</p>
      </section>
    </div>`;
}

function viewDev() {
  if (!S.info.dev) return '<div class="empty">Dev mode is off on this PC.</div>';
  const d = S.dev, sel = d.releases.find((r) => r.id === d.sel);
  const live = d.releases.find((r) => !r.draft);
  return `
    <section class="hero"><div class="sigil">${icon('code')}</div>
      <div class="grow"><div class="row"><h1 class="h1">Dev Panel</h1><span class="dev-tag">DEV</span></div><div class="sub">Test updates on your PC, then choose what everyone gets. Only this PC can see this page.</div></div>
      <button class="btn ghost" data-act="dev-folder">${icon('folder')} Dev folder</button>
      <button class="btn ${d.busy === 'list' ? 'spin' : ''}" data-act="dev-load">${icon('refresh')} Reload versions</button></section>
    <div class="stack">
      <section class="panel">
        <div class="row"><div class="label grow">GitHub key</div>${d.tokenInfo ? `<span class="st live">Connected to ${esc(d.tokenInfo.repo)}${d.tokenInfo.canPush ? '' : ' · no push rights'}</span>` : `<span class="st draft">${S.info.hasToken ? 'Saved' : 'Not added yet'}</span>`}</div>
        <form class="add-row" data-form="token"><input class="input grow" name="token" type="password" autocomplete="off" placeholder="Paste a GitHub key with access to poe2-companion-releases" aria-label="GitHub key"><button class="btn">${icon('key')} Save key</button></form>
        <span class="muted" style="font-size:12px">Saved encrypted on this PC only. It is never sent anywhere except GitHub.</span>
      </section>
      ${devKeys()}
      <div class="cols">
        <section class="panel"><div class="label">Versions</div>
          ${d.releases.length ? d.releases.map((r) => `<div class="rel ${r.id === d.sel ? 'sel' : ''}">
            <div class="grow"><div class="row"><b>v${esc(r.version)}</b>${r.draft ? '<span class="st draft">Test only</span>' : `<span class="st live">Live</span>`}${!r.draft && r.required ? '<span class="st req">Required</span>' : ''}${r === live ? '<span class="st live">Latest</span>' : ''}</div>
              <div class="muted" style="font-size:12px">${esc((r.published || r.created || '').slice(0, 10))}${r.installer ? '' : ' · building…'}</div></div>
            <button class="btn small ghost ${d.busy === 'test' + r.id ? 'spin' : ''}" data-act="dev-test" data-id="${r.id}" ${r.installer ? '' : 'disabled'}>${icon('down')} Test on my PC</button>
            <button class="btn small" data-act="dev-sel" data-id="${r.id}">Select</button></div>`).join('')
            : `<p class="muted" style="margin:0">${d.status || 'Press Reload versions.'}</p>`}
        </section>
        <section class="panel"><div class="label">Push update</div>
          ${sel ? `<div style="font-size:16px">Sending <b style="color:var(--accent2)">v${esc(sel.version)}</b> to everyone</div>
            <div class="seg" role="radiogroup" aria-label="Update type">
              <button role="radio" aria-pressed="${!d.required}" aria-checked="${!d.required}" data-act="dev-req" data-r="0"><b>Optional</b><small>Players can update or decline</small></button>
              <button role="radio" aria-pressed="${d.required}" aria-checked="${d.required}" data-act="dev-req" data-r="1"><b>Required</b><small>Must update to keep using it</small></button>
            </div>
            <label class="field"><span>Patch notes players will see</span><textarea class="input" data-chg="dev-notes" rows="5">${esc(d.notes)}</textarea></label>
            <button class="btn primary ${d.busy === 'push' ? 'spin' : ''}" data-act="dev-push" style="min-height:46px">${icon('down')} Push to everyone</button>
            ${!sel.draft && live && sel.id !== live.id ? `<button class="btn danger ${d.busy === 'rb' ? 'spin' : ''}" data-act="dev-rollback">Roll back everyone to v${esc(sel.version)}</button>` : ''}
            <span class="muted" style="font-size:12px">New versions arrive here as "Test only" after the GitHub build finishes. Test, then push.</span>`
            : '<p class="muted" style="margin:0">Select a version on the left.</p>'}
        </section>
      </div>
    </div>`;
}

// ---------- skill tree ----------
const T = { data: null, view: null, sprite: null, loading: false, tip: null };
function treeSummary(c) {
  const p = c.passives || {};
  const taken = (p.taken || []).length, planned = (p.planned || []).length;
  return taken || planned ? `${taken} points taken · ${planned} planned${c.asc ? ' · ' + esc(c.asc) : ''}` : 'Nothing marked yet.';
}
function themeColors() {
  const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
  return { bg: v('--bg'), accent: v('--accent'), accent2: v('--accent2'), plan: v('--info'), glow: v('--glow'), text: v('--text'), line: v('--line2'), node: v('--line2') };
}
function viewTree() {
  const c = cur();
  const cls = c.cls || 'Ranger';
  const v = T.view, cnt = v ? v.counts() : { main: 0, asc: 0, planned: 0 };
  const next = v ? v.nextToTake().slice(0, 12) : [];
  return `
    <div class="tree-page">
      <div class="tree-host" id="tree-host">${T.data ? '' : `<div class="boot"><div class="boot-ring"></div><div>Loading the passive tree…</div></div>`}</div>
      <aside class="tree-side">
        <div class="row"><span class="avatar">${icon(cls)}</span><div class="grow"><b>${esc(c.name)}</b><div class="muted" style="font-size:12px">${esc(cls)}${c.cls ? '' : ' (pick a class in Characters)'} · Lv ${c.level}</div></div></div>
        <div class="seg two" role="radiogroup" aria-label="What clicks do">
          <button role="radio" aria-checked="${S.treeMode === 'taken'}" aria-pressed="${S.treeMode === 'taken'}" data-act="tree-mode" data-m="taken"><b>Taken</b><small>What you have</small></button>
          <button role="radio" aria-checked="${S.treeMode === 'plan'}" aria-pressed="${S.treeMode === 'plan'}" data-act="tree-mode" data-m="plan"><b>Plan</b><small>Your goal</small></button>
        </div>
        <div class="stats3">
          <div><b>${cnt.main}</b><span>points taken</span></div>
          <div><b>${Math.max(0, c.level - 1)}</b><span>from levels</span></div>
          <div><b>${cnt.asc}</b><span>ascendancy</span></div>
        </div>
        <label class="search small">${icon('search')}<span class="sr">Search the tree</span><input id="tree-q" type="search" placeholder="Search nodes (e.g. lightning)" value="${esc(S.treeQ)}"></label>
        ${S.treeQ.length > 1 ? `<div class="row muted" style="font-size:12px"><span class="grow">${S.treeCount} found</span><button class="btn small ghost" data-act="tree-next">Next match</button></div>` : ''}
        <label class="field"><span>Ascendancy</span><select class="select input" data-chg="tree-asc"><option value="">None yet</option>${(ASC[cls] || []).map((a) => `<option ${c.asc === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        <div class="row"><button class="btn small ghost grow" data-act="tree-home">${icon('target')} My start</button>${c.asc ? `<button class="btn small ghost grow" data-act="tree-asc-go">${icon('star')} Ascendancy</button>` : ''}</div>
        <div class="row"><button class="btn small icon ghost" data-act="tree-zoom" data-f="0.8" aria-label="Zoom out">−</button><button class="btn small icon ghost" data-act="tree-zoom" data-f="1.25" aria-label="Zoom in">${icon('plus')}</button><span class="muted" style="font-size:12px">Scroll to zoom, drag to move</span></div>
        <div class="label">Next to take</div>
        ${next.length ? `<div class="next-list">${next.map((n) => `<button class="next" data-act="tree-go" data-id="${n.id}"><span class="dot ${n.t === 1 ? 'nt' : n.t === 2 ? 'ks' : ''}"></span>${esc(n.name)}</button>`).join('')}</div>`
          : `<p class="muted" style="margin:0;font-size:13px">${cnt.planned ? 'Everything next to your taken points is done. Take more in Taken mode.' : 'Switch to Plan and click the nodes your build wants. Then follow them here.'}</p>`}
        <div class="legend"><span><i class="lg t"></i>Taken</span><span><i class="lg p"></i>Planned</span><span><i class="lg m"></i>Search match</span></div>
        <button class="btn small" data-act="copy-char">${icon('bookmark')} Copy my character info</button>
        <div class="row"><button class="btn small danger" data-act="tree-clear" data-w="taken">Clear taken</button><button class="btn small danger" data-act="tree-clear" data-w="planned">Clear plan</button></div>
        <p class="muted" style="font-size:11px;margin:0">Passive tree ${esc(T.data ? T.data.version : '')} from the game's tree data via Path of Building.</p>
      </aside>
      <div class="tree-tip" id="tree-tip" hidden></div>
    </div>`;
}
async function mountTree() {
  const host = document.getElementById('tree-host'); if (!host) return;
  if (!T.view) {
    if (T.loading) return; T.loading = true;
    try {
      const [data] = await Promise.all([T.data || bridge.getTree(), new Promise((r) => { T.sprite = new Image(); T.sprite.onload = r; T.sprite.onerror = r; T.sprite.src = 'tree/skills.webp'; })]);
      T.data = data;
    } catch (e) { toast('Could not load the tree: ' + e.message, true); T.loading = false; return; }
    T.loading = false;
    T.view = new TreeView(T.data, T.sprite, {
      onChange: (sets) => { saveChar({ passives: sets }); refreshTreeSide(); },
      onHover: (n, x, y) => showTip(n, x, y),
      onChoose: (n, done) => chooseOption(n, done)
    });
    const c0 = cur();
    T.view.setCharacter({ cls: c0.cls || 'Ranger', asc: c0.asc, taken: (c0.passives || {}).taken, planned: (c0.passives || {}).planned, choices: (c0.passives || {}).choices });
    if (S.view === 'tree') render();
    return;
  }
  const c = cur();
  host.innerHTML = ''; host.appendChild(T.view.canvas);
  T.view.setColors(themeColors());
  T.view.setMode(S.treeMode);
  T.view.setCharacter({ cls: c.cls || 'Ranger', asc: c.asc, taken: (c.passives || {}).taken, planned: (c.passives || {}).planned, choices: (c.passives || {}).choices });
  T.view.resize();
  T.view.setQuests(treeQuests());
  treeJewels();
  if (S.treeQ) S.treeCount = T.view.setSearch(S.treeQ);
}
function refreshTreeSide() {
  // re-render the side panel without moving the canvas
  if (S.view !== 'tree') return;
  const side = document.querySelector('.tree-side'); if (!side) return;
  const tmp = document.createElement('div'); tmp.innerHTML = viewTree();
  side.replaceWith(tmp.querySelector('.tree-side'));
}
// "Select one option to allocate", like the game
function chooseOption(n, done) {
  const icons = T.data.icons;
  modal(`<h2 class="h1" style="font-size:22px">${esc(n.name)}</h2>
    <p class="muted" style="margin:0 0 10px;font-style:italic">Select one option to allocate</p>
    <div class="stack" style="gap:8px">${n.opts.map((o, i) => `<button class="opt-row" data-act="tree-opt" data-i="${i}">
      <span class="opt-n">${i + 1}</span><span class="grow"><b>${esc(o[0])}</b><span class="opt-s">${esc(o[1]).replace(/\n/g, '<br>')}</span></span></button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><div class="grow"></div><button class="btn ghost" data-act="tree-opt" data-i="-1">Cancel</button></div>`);
  T.optDone = (i) => { closeModal(); done(i < 0 ? null : n.opts[i][2] || i + 1); };
}
function showTip(n, x, y) {
  const tip = document.getElementById('tree-tip'); if (!tip) return;
  if (!n) { tip.hidden = true; return; }
  if (n.quest) { tip.classList.remove('wide'); tip.innerHTML = questTip(n); placeTip(tip, x, y); return; }
  const kind = ['Passive', 'Notable', 'Keystone', 'Jewel socket', 'Class start', 'Ascendancy', 'Attribute'][n.t] || 'Passive';
  const st = T.view.taken.has(n.id) ? 'Taken' : T.view.planned.has(n.id) ? 'Planned' : '';
  const jewel = n.t === 3 && (cur().jewels || {})[n.id];
  if (jewel) {
    tip.innerHTML = `<div class="tt-h"><b>${esc(n.name)}</b><span>Jewel socket${T.view.taken.has(n.id) ? ' · Taken' : ''}</span></div>${itemCard(jewel, true)}`;
    tip.classList.add('wide'); placeTip(tip, x, y); return;
  }
  tip.classList.remove('wide');
  const chosen = T.view.choices[n.id], opt = chosen && n.opts.find((o, i) => (o[2] || i + 1) === chosen);
  tip.innerHTML = `<div class="tt-h"><b>${esc(n.t === 4 ? (cur().cls || 'Start') : n.t === 5 ? n.asc : n.name)}</b><span>${kind}${n.asc && n.t !== 5 ? ' · ' + esc(n.asc) : ''}${st ? ' · ' + st : ''}</span></div>
    ${n.stats ? `<div class="tt-b">${esc(n.stats).replace(/\n/g, '<br>')}</div>` : ''}
    ${n.opts.length ? `<div class="tt-o">${opt ? `<div class="tt-chosen">Chosen: <b>${esc(opt[0])}</b><br>${esc(opt[1]).replace(/\n/g, '<br>')}</div>` : `<i>Select one option to allocate:</i>${n.opts.map((o, i) => `<div><span class="opt-n sm">${i + 1}</span> <b>${esc(o[0])}</b>${o[1] ? ': ' + esc(o[1]).replace(/\n/g, ' ') : ''}</div>`).join('')}`}</div>` : ''}
    ${n.lore ? `<div class="tt-lore">${esc(n.lore).replace(/\n/g, '<br>')}</div>` : ''}
    ${(() => { if (n.t === 4 || n.t === 5 || T.view.taken.has(n.id)) return ''; const k = T.view.pathCost(n.id); return k ? `<div class="tt-cost">${icon('route')} ${k} point${k > 1 ? 's' : ''} from your tree${S.treeMode === 'plan' ? ' · click to plan the path' : ''}</div>` : ''; })()}`;
  placeTip(tip, x, y);
}
// Campaign quest rewards around the centre ring: what this character has, and which option they picked.
function treeQuests() {
  const c = cur(), Q = (T.data && T.data.quests) || [], qs = c.quests && Object.keys(c.quests).length ? c.quests : null;
  let pts = c.wsPoints ? Math.ceil(c.wsPoints / 2) : 0;
  const norm = (v) => String(v).replace(/\n\t/g, '\n').trim();
  return Q.map((q) => {
    if (!q.config) { if (!c.wsPoints) return { q, status: 'unknown' }; const got = pts > 0; if (got) pts--; return { q, status: got ? 'got' : 'missing' }; }
    const v = qs ? qs[q.key] : undefined;
    if (v === undefined || v === null) return { q, status: 'unknown' };
    if (q.options) return v && v !== 'None' ? { q, status: 'got', chosen: norm(v) } : { q, status: 'missing' };
    return { q, status: v ? 'got' : 'missing' };
  });
}
function questTip(it) {
  const q = it.q, st = { got: 'You have this', missing: "You don't have this yet", unknown: 'Not known yet' }[it.status];
  const body = q.options
    ? `<i>Select one option to allocate</i>${q.options.map((o, i) => `<div class="${it.chosen === o ? 'tt-chosen' : ''}"><span class="opt-n sm">${i + 1}</span> ${esc(o).replace(/\n/g, '<br>')}${it.chosen === o ? ' <b>✓ your pick</b>' : ''}</div>`).join('')}`
    : `<div>${esc(q.stat || '').replace(/\n/g, '<br>')}</div>`;
  return `<div class="tt-h"><b>${esc(q.info)}</b><span>Quest reward · Act ${q.act} · ${esc(q.area)}</span></div>
    <div class="tt-o">${body}</div>
    <div class="tt-q ${it.status}">${st}${it.status === 'unknown' ? (q.config ? '. Press <b>Update</b> in the poe.ninja tab so the app can read your quest rewards.' : '. Worked out from the weapon set points you have spent, once you import.') : q.config ? '' : ' (worked out from the weapon set points you have spent)'}</div>`;
}
function placeTip(tip, x, y) {
  tip.hidden = false;
  const page = document.querySelector('.tree-page').getBoundingClientRect(), w = tip.offsetWidth;
  let left = x - page.left + 18, top = y - page.top + 18;
  if (left + w > page.width) left = x - page.left - w - 10;
  if (top + tip.offsetHeight > page.height) top = page.height - tip.offsetHeight - 8;
  tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
}
// tell the tree which jewel pictures go in which sockets
function treeJewels() {
  if (!T.view) return;
  const js = cur().jewels || {};
  if (!ITEMS.data) { loadItems().then(treeJewels); return; }
  const map = {};
  for (const [id, it] of Object.entries(js)) { const info = itemProps(it); if (info.icon) map[id] = 'items/' + info.icon; }
  T.view.setJewels(map);
}

// ---------- AI Helper ----------
const AI_INFO = {
  chatgpt: { name: 'ChatGPT (your plan)', by: 'Sign in — no key needed · recommended', keyUrl: '', site: '', starts: '', plan: true },
  anthropic: { name: 'Claude (API key)', by: 'Anthropic · pay per use', keyUrl: 'https://platform.claude.com/keys/api-keys', site: 'platform.claude.com (Claude Console)', starts: 'sk-ant-' },
  openai: { name: 'ChatGPT (API key)', by: 'OpenAI · pay per use', keyUrl: 'https://platform.openai.com/api-keys', site: 'platform.openai.com', starts: 'sk-' },
  custom: { name: 'Other', by: 'Any OpenAI-compatible service', keyUrl: '', site: '', starts: '' }
};
const A = { gpt: { signedIn: false }, signingIn: false, saved: {}, models: {}, tried: {}, loadingModels: false, chat: [], busy: null, setupOpen: null, err: '' };
const aiSet = () => ({ provider: 'chatgpt', model: '', baseUrl: '', useContext: true, ...(S.data.settings.ai || {}) });
function saveAI(p) { saveSettings({ ai: { ...aiSet(), ...p } }); }
function aiConnected(p) { return p === 'chatgpt' ? A.gpt.signedIn && A.gpt.planUsage : p === 'custom' || A.saved[p]; }
function aiReady() { const a = aiSet(); return aiConnected(a.provider) && a.model; }
function md(t) {
  // tiny, safe markdown: escape first, then bold, code, headings and lists
  const lines = esc(t).split('\n');
  let out = '', inList = false;
  for (let l of lines) {
    l = l.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    const li = l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (li) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${li[1]}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    const h = l.match(/^#{1,4}\s+(.*)/);
    out += h ? `<p class="mdh">${h[1]}</p>` : l.trim() ? `<p>${l}</p>` : '';
  }
  return out + (inList ? '</ul>' : '');
}
function aiContext() {
  const c = cur(), b = findBuild(c.buildId), p = c.passives || {};
  let next = [];
  if (T.view && T.view.cls) next = T.view.nextToTake().slice(0, 8).map((n) => n.name);
  const acts = ACTS.filter((_, i) => c.acts && c.acts[i]);
  return [
    'You are the AI Helper inside POE2 Companion, an app for the game Path of Exile 2 (version 1.0, 10 classes).',
    'Give clear, practical, honest answers for this player. Keep answers short unless asked for detail. If you are not sure about current game details, say so.',
    aiSet().useContext ? `Player's character: ${c.name}, ${c.asc || c.cls || 'class not set'} (class ${c.cls || '?'}), level ${c.level}.` +
      (b ? ` Build: ${b.name}${b.url ? ' (' + b.url + ')' : ''}.` : ' No build picked yet.') +
      ` Passive points marked taken: ${(p.taken || []).length}, planned: ${(p.planned || []).length}.` +
      (next.length ? ` Planned nodes they can take next: ${next.join(', ')}.` : '') +
      (acts.length ? ` Campaign done: ${acts.join(', ')}.` : '') +
      (c.notes ? ` Their notes: ${c.notes.slice(0, 400)}` : '') : ''
  ].join('\n');
}
async function charInfoText() {
  const c = cur(), b = findBuild(c.buildId), p = c.passives || {};
  if (!T.data && ((p.taken || []).length || (p.planned || []).length)) { try { T.data = await bridge.getTree(); } catch (_) {} }
  const name = (id) => (T.data && T.data.nodes[id] ? T.data.nodes[id] : null);
  const named = (ids, types) => (ids || []).map(name).filter((n) => n && types.includes(n[2])).map((n) => n[3]);
  const takenBig = named(p.taken, [1, 2]), plannedBig = named((p.planned || []).filter((id) => !(p.taken || []).includes(id)), [1, 2]);
  const ascTaken = (p.taken || []).map(name).filter((n) => n && n[6] && n[2] !== 5).map((n) => n[3]);
  const acts = ACTS.filter((_, i) => c.acts && c.acts[i]);
  const gear = c.gear || [];
  const next = T.view && T.view.cls ? T.view.nextToTake().map((n) => n.name) : [];
  return [
    'My Path of Exile 2 character (from POE2 Companion):',
    `- Name: ${c.name}`,
    `- Class: ${c.cls || 'not set'}${c.asc ? ' — Ascendancy: ' + c.asc : ''}`,
    `- Level: ${c.level}`,
    `- Build: ${b ? b.name + (b.url ? ' (' + b.url + ')' : '') : 'none picked yet'}`,
    `- Campaign done: ${acts.length ? acts.join(', ') : 'none yet'}`,
    `- Passive points taken: ${(p.taken || []).length}${takenBig.length ? ' — notables/keystones: ' + takenBig.join(', ') : ''}`,
    ascTaken.length ? `- Ascendancy points: ${ascTaken.join(', ')}` : '',
    plannedBig.length ? `- Planned notables/keystones still to take: ${plannedBig.join(', ')}` : '',
    next.length ? `- Planned nodes I can take next: ${next.slice(0, 10).join(', ')}` : '',
    gear.length ? `- Gems & gear checklist: ${gear.map((g) => (g.done ? '[done] ' : '[need] ') + g.text).join('; ')}` : '',
    (c.equip || []).length ? `- Equipped: ${(c.equip || []).map((it) => `${it.slot}: ${it.name}${it.base && it.base !== it.name ? ' (' + it.base + ')' : ''}`).join('; ')}` : '',
    (c.skills || []).length ? `- Skills: ${(c.skills || []).filter((g) => g.enabled).map((g) => g.gems.map((x) => x.name).join(' + ')).join('; ')}` : '',
    c.stats && c.stats.Life ? `- Stats: ${['Life', 'EnergyShield', 'Mana', 'Spirit', 'Armour', 'Evasion', 'FireResist', 'ColdResist', 'LightningResist', 'ChaosResist'].filter((k) => c.stats[k] != null).map((k) => k + ' ' + Math.round(c.stats[k])).join(', ')}` : '',
    c.notes ? `- My notes: ${c.notes}` : '',
    '',
    'My question: '
  ].filter((l) => l !== '').join('\n').replace(/\nMy question: $/, '\n\nMy question: ');
}
async function copyCharInfo() {
  try { await bridge.copyText(await charInfoText()); toast('Character info copied. Paste it into Claude or any AI, then add your question.'); }
  catch (e) { toast('Could not copy: ' + e.message, true); }
}
function viewAI() {
  const a = aiSet(), info = AI_INFO[a.provider], ready = aiReady();
  const models = A.models[a.provider] || [];
  const open = A.setupOpen == null ? !ready : A.setupOpen;
  const chips = ['What should I take next on my tree?', 'Explain my build simply', 'How do I get through the next act faster?', 'What gear should I look for?'];
  return `
    <div class="ai-page">
      <section class="ai-chat">
        <div class="ai-head">
          <div class="avatar">${icon('spark')}</div>
          <div class="grow"><b>AI Helper</b><div class="muted" style="font-size:12px">${ready ? `Using ${esc(info.name)} · ${esc(a.model)}` : 'Not set up yet'}</div></div>
          <label class="toggle small" title="Send your character, build and tree progress with each question"><input type="checkbox" data-chg="ai-ctx" ${a.useContext ? 'checked' : ''}><span>Know my character</span></label>
          <button class="btn small" data-act="copy-char" title="Copy your character, build and tree for pasting into Claude or any AI">${icon('bookmark')} Copy my character info</button>
          <button class="btn small ghost" data-act="ai-setup">${icon('gear')} ${open ? 'Hide setup' : 'Change AI'}</button>
          ${A.chat.length ? '<button class="btn small ghost" data-act="ai-clear">New chat</button>' : ''}
        </div>
        <div class="ai-msgs" id="ai-msgs">
          ${A.chat.length ? A.chat.map((m, i) => `<div class="msg ${m.role}">${m.role === 'assistant' ? `<div class="avatar">${icon('spark')}</div>` : ''}<div class="bubble" id="msg-${i}">${m.role === 'assistant' ? (m.content ? md(m.content) : '<span class="typing"><i></i><i></i><i></i></span>') : esc(m.content)}${m.error ? `<div class="msg-err">${esc(m.error)}</div>` : ''}</div></div>`).join('')
            : `<div class="ai-empty">${icon('spark')}<h2 class="h1" style="font-size:22px">Ask anything about your build</h2>
                <p class="muted">${ready ? 'It knows your character, build and tree plan (you can turn that off).' : 'Set up an AI on the right first — it takes about a minute.'}</p>
                <p class="muted" style="font-size:13px">Using Claude or another AI in its own app? Press <b>Copy my character info</b>, paste it there, and ask your question.</p>
                ${ready ? `<div class="chips" style="justify-content:center">${chips.map((c) => `<button class="chip" data-act="ai-ask" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}</div>`}
        </div>
        <form class="ai-input" data-form="ai">
          <textarea class="input" name="q" id="ai-q" rows="2" placeholder="${ready ? 'Ask about your build, tree, gear, bosses…' : 'Set up an AI first'}" ${ready ? '' : 'disabled'}></textarea>
          ${A.busy ? `<button type="button" class="btn" data-act="ai-stop">${icon('stop')} Stop</button>` : `<button class="btn primary" ${ready ? '' : 'disabled'}>${icon('send')} Send</button>`}
        </form>
      </section>
      ${open ? `<aside class="ai-side">
        <div class="label">1 · Pick your AI</div>
        <div class="ai-pick">${Object.entries(AI_INFO).map(([k, v]) => `<button data-act="ai-provider" data-p="${k}" aria-pressed="${a.provider === k}"><b>${v.name}</b><small>${v.by}</small>${A.saved[k] ? '<span class="st live">Key saved</span>' : ''}</button>`).join('')}</div>
        ${a.provider === 'custom' ? `<label class="field"><span>Service address</span><input class="input" data-chg="ai-base" value="${esc(a.baseUrl)}" placeholder="https://api.example.com/v1"></label>` : ''}
        ${a.provider === 'chatgpt' ? `
        <div class="label">2 · Sign in</div>
        <ol class="howto">
          <li>Press <b>Sign in with ChatGPT</b>. Your web browser opens.</li>
          <li>Log in to ChatGPT and allow <b>POE2 Companion</b> to use your plan.</li>
          <li>Come back here. Pick a model below and ask away.</li>
        </ol>
        ${A.gpt.signedIn ? `<div class="linked"><div class="avatar">${icon('spark')}</div><div class="grow"><b>Signed in</b><div class="muted" style="font-size:12px">${esc(A.gpt.email || 'ChatGPT account')}</div></div><button class="btn small ghost" data-act="gpt-out">Sign out</button></div>
          ${A.gpt.planUsage ? '' : '<div class="msg-err">Your account signed in, but plan use was not allowed. It needs ChatGPT Plus or Pro, and you have to approve plan use. Sign out and try again.</div>'}`
          : `<button class="btn primary ${A.signingIn ? 'spin' : ''}" data-act="gpt-in" ${A.signingIn ? 'disabled' : ''}>${A.signingIn ? icon('refresh') + ' Waiting for your browser…' : icon('spark') + ' Sign in with ChatGPT'}</button>`}
        <div class="ai-note">${icon('shield')}<div><b>Good to know:</b> it needs <b>ChatGPT Plus or Pro</b>. Questions use your plan's limits, and you can set a limit for this app in your ChatGPT settings. This app can't see your ChatGPT chats. No key or extra bill.</div></div>
        ` : `
        <div class="label">2 · Add your key</div>
        ${info.keyUrl ? `<ol class="howto">
          <li>Open <a href="#" data-act="ai-keysite">${info.site}</a> and sign in (or make an account).</li>
          <li>${a.provider === 'anthropic' ? 'On the API keys page, press <b>Create key</b>, then copy it' : 'Press <b>Create new secret key</b>, then copy it'}${info.starts ? ` (it starts with <code>${info.starts}</code>)` : ''}. It's only shown once.</li>
          <li>Add a little credit to that account. API use is paid per message and is separate from ${a.provider === 'anthropic' ? 'a Claude Pro plan' : 'a ChatGPT Plus plan'}.</li>
          <li>Paste the key below and press Save.</li></ol>` : '<p class="muted" style="margin:0;font-size:13px">Paste the key from your service (leave it empty if it needs none).</p>'}
        <form class="add-row" data-form="ai-key"><input class="input grow" name="key" type="password" autocomplete="off" placeholder="${A.saved[a.provider] ? 'Key saved — paste a new one to replace it' : 'Paste your ' + esc(info.name) + ' key'}" aria-label="API key"><button class="btn">${icon('key')} Save</button></form>
        ${A.saved[a.provider] ? `<button class="btn small danger" data-act="ai-delkey">Remove ${esc(info.name)} key</button>` : ''}`}
        <div class="label">3 · Pick a model</div>
        <div class="add-row">
          <select class="select input grow" data-chg="ai-model" ${models.length ? '' : 'disabled'}>
            ${models.length ? models.map((m) => `<option value="${esc(m.id)}" ${a.model === m.id ? 'selected' : ''}>${esc(m.name)}${m.name !== m.id ? ' (' + esc(m.id) + ')' : ''}</option>`).join('') : `<option>${A.loadingModels ? 'Loading models…' : a.provider === 'chatgpt' ? 'Sign in to see models' : 'Save a key to see models'}</option>`}
          </select>
          <button class="btn icon ghost ${A.loadingModels ? 'spin' : ''}" data-act="ai-models" aria-label="Reload models">${icon('refresh')}</button>
        </div>
        <p class="muted" style="font-size:12px;margin:0">The list comes straight from ${a.provider === 'chatgpt' ? 'your ChatGPT account' : esc(info.by)}, so new models show up here by themselves.</p>
        ${A.err ? `<div class="msg-err">${esc(A.err)}</div>` : ''}
        <div class="ai-note">${icon('shield')}<div><b>Swapping is easy:</b> pick another AI above. Each key stays saved, so you can switch back anytime.<br><b>Private:</b> keys are encrypted and stay on this PC. Questions go straight from this app to the AI you picked.</div></div>
      </aside>` : ''}
    </div>`;
}
async function aiLoadModels(force) {
  const a = aiSet();
  if (!aiConnected(a.provider)) return;
  if (A.loadingModels) return;
  if (!force && (A.models[a.provider] || A.tried[a.provider])) return;
  A.tried[a.provider] = true;
  A.loadingModels = true; A.err = ''; if (S.view === 'ai') render();
  try {
    const list = await bridge.ai.models(a.provider, a.baseUrl);
    A.models[a.provider] = list;
    if (!list.some((m) => m.id === a.model)) {
      const pick = (a.provider === 'anthropic' && (list.find((m) => /sonnet/i.test(m.id)) || list[0])) || (a.provider === 'openai' && (list.find((m) => /^gpt-/i.test(m.id) && !/mini|nano/i.test(m.id)) || list[0])) || list[0];
      if (pick) saveAI({ model: pick.id });
    }
  } catch (e) { A.err = e.message; }
  A.loadingModels = false; if (S.view === 'ai') render();
}
function afterAI() {
  const box = document.getElementById('ai-msgs'); if (box) box.scrollTop = box.scrollHeight;
  aiLoadModels(false);
}
async function aiSend(q) {
  q = String(q || '').trim(); if (!q || A.busy || !aiReady()) return;
  const a = aiSet();
  A.chat.push({ role: 'user', content: q });
  const reply = { role: 'assistant', content: '' }; A.chat.push(reply);
  const id = uid(); A.busy = id; render();
  const history = A.chat.filter((m) => m !== reply && !m.error).slice(-20).map((m) => ({ role: m.role, content: m.content }));
  const res = await bridge.ai.chat({ id, provider: a.provider, model: a.model, baseUrl: a.baseUrl, system: aiContext(), messages: history });
  if (!res.ok) reply.error = res.error;
  if (!reply.content && !res.ok) reply.content = '';
  if (!reply.content && res.ok) reply.content = res.stopped ? '(stopped)' : '(no answer)';
  A.busy = null; render();
}

// ---------- Larry the Life Coach ----------
// No AI model: Larry's brain (larry-brain.js) reads your imported character, items you paste from the game,
// Path of Building codes, the game data in this app, his knowledge pack (auto-updated from GitHub),
// the Path of Exile 2 wiki and the official news.
const L = { chat: null, busy: false, news: [], newsAt: 0, pack: null, packAt: 0, loadingNews: false, err: '', mem: {}, autoTried: false };
function larryChat() { if (!L.chat) L.chat = (S.data.larryChat || []).slice(-60); return L.chat; }
function larrySave() { save({ larryChat: larryChat().filter((m) => !m.pending).slice(-60).map(({ role, content, sources }) => ({ role, content, sources })) }); }
function larryCached() {
  if (!L.newsAt && S.data.larryNews) { L.news = S.data.larryNews.items || []; L.newsAt = S.data.larryNews.at || 0; }
  if (!L.pack && S.data.larryPack) { L.pack = S.data.larryPack.pack || null; L.packAt = S.data.larryPack.at || 0; }
}
const LARRY_FACE = `<svg viewBox="0 0 64 64" class="larry-face" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#2a1f14" stroke="currentColor" stroke-width="2"/>
  <circle cx="32" cy="28" r="15" fill="#e8c39a"/><path d="M17 24c2-10 28-10 30 0c-5-4-25-4-30 0z" fill="#5b3a1e"/>
  <circle cx="26" cy="27" r="2" fill="#2a1f14"/><circle cx="38" cy="27" r="2" fill="#2a1f14"/><path d="M25 34c4 4 10 4 14 0" stroke="#2a1f14" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M20 37c3 8 21 8 24 0c-2 4-22 4-24 0z" fill="#7a4a24"/><path d="M14 56c3-8 10-11 18-11s15 3 18 11" fill="currentColor" opacity=".85"/>
  <path d="M32 45v7" stroke="#2a1f14" stroke-width="2"/><circle cx="32" cy="53" r="2.5" fill="#d9ae5e"/></svg>`;
const LARRY_CHIPS = ['Check my gear', 'What should I upgrade?', 'What am I doing wrong?', 'Why do I keep dying?', 'How do I get more damage?', 'What about my boots?', 'Explain Spirit', 'Good starter build', 'Latest news', 'Give me a pep talk'];
function larryUserText(t) {
  const lines = String(t).split('\n');
  if (lines.length > 6 && /^(Item Class|Rarity):/m.test(t)) return `📋 Pasted item: ${lines.find((l) => !/^(Item Class|Rarity):/.test(l) && l.trim()) || ''}`;
  if (t.length > 300 && !/\s/.test(t.trim())) return '📋 Pasted Path of Building code';
  return t;
}
function viewLarry() {
  larryCached();
  const chat = larryChat(), c = cur(), hasChar = (c.equip || []).length || (c.stats && c.stats.Life);
  const knew = Math.max(L.newsAt || 0, L.packAt || 0);
  return `
    <div class="ai-page larry">
      <section class="ai-chat">
        <div class="ai-head">
          <div class="avatar big">${LARRY_FACE}</div>
          <div class="grow"><b>Larry the Life Coach</b><div class="muted" style="font-size:12px">${hasChar ? `Reading ${esc(c.name)} · level ${c.level} ${esc(c.asc || c.cls)}` : 'No character imported yet'}${knew ? ' · knowledge from ' + esc(timeAgo(knew)) : ''}</div></div>
          <button class="btn small ${L.loadingNews ? 'spin' : ''}" data-act="larry-refresh" title="Load the newest news, build list and Larry's knowledge pack">${icon('refresh')} ${L.loadingNews ? 'Refreshing…' : 'Refresh knowledge'}</button>
          ${chat.length ? '<button class="btn small ghost" data-act="larry-clear">New chat</button>' : ''}
        </div>
        <div class="ai-msgs" id="larry-msgs">
          ${chat.length ? chat.map((m, i) => `<div class="msg ${m.role}">${m.role === 'assistant' ? `<div class="avatar">${LARRY_FACE}</div>` : ''}<div class="bubble" id="lmsg-${i}">${m.role === 'assistant' ? (m.content ? md(m.content) : '<span class="typing"><i></i><i></i><i></i></span>') : esc(larryUserText(m.content))}
              ${m.sources && m.sources.length ? `<div class="srcs">${m.sources.map((x) => `<a href="#" data-act="open-url" data-u="${esc(x.url)}" title="${esc(x.url)}">${esc(x.title)}</a>`).join('')}</div>` : ''}</div></div>`).join('')
            + (L.busy ? '' : `<div class="chips larry-next">${LARRY_CHIPS.slice(0, 5).map((q) => `<button class="chip" data-act="larry-ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`)
            : `<div class="ai-empty"><div class="avatar huge">${LARRY_FACE}</div><h2 class="h1" style="font-size:22px">Hey, I'm Larry!</h2>
                <p class="muted">Your life coach for Path of Exile 2. I check your gear and stats, tell you what to upgrade and what to stop doing, answer game questions, and I'm always up for a chat.</p>
                <p class="muted" style="font-size:13px">${hasChar ? `I can see <b>${esc(c.name)}</b>. Ask me to check your gear.` : 'Import your character in the <b>poe.ninja</b> tab so I can read your gear and stats.'} To test an item, hover it in game, press <b>Ctrl+C</b> and paste it here.</p>
                <div class="chips" style="justify-content:center">${LARRY_CHIPS.map((q) => `<button class="chip" data-act="larry-ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`}
        </div>
        ${L.err ? `<div class="msg-err" style="margin:0 16px">${esc(L.err)}</div>` : ''}
        ${ocrCard()}
        <form class="ai-input" data-form="larry">
          <button type="button" class="btn ghost icon" data-act="x-ocr-clip" title="Read a screenshot: press Windows + Shift + S, select part of the game, then press this (or just paste with Ctrl+V)" aria-label="Read a screenshot">${icon('image')}</button>
          <textarea class="input" name="q" id="larry-q" rows="2" placeholder="Ask Larry anything, paste an item (Ctrl+C in game), or paste a screenshot (Windows + Shift + S)…"></textarea>
          <button class="btn primary" ${L.busy ? 'disabled' : ''}>${icon('send')} Send</button>
        </form>
      </section>
    </div>`;
}
function afterLarry() {
  const box = document.getElementById('larry-msgs'); if (box) box.scrollTop = box.scrollHeight;
  larryCached();
  // knowledge older than 12 hours refreshes itself once when you open Larry
  if (!L.autoTried && !L.loadingNews && Date.now() - Math.min(L.newsAt || 0, L.packAt || 0) > 12 * 3600e3) { L.autoTried = true; larryRefresh(true); }
}
async function larryRefresh(quiet) {
  L.loadingNews = true; L.err = ''; if (S.view === 'larry') render();
  const [news, pack] = await Promise.all([bridge.kb.news().catch((e) => ({ ok: false, error: e.message })), bridge.kb.pack().catch((e) => ({ ok: false, error: e.message, topics: [] }))]);
  try { setBuilds(await bridge.fetchBuilds()); } catch (_) {}
  L.loadingNews = false;
  const now = Date.now();
  if (news.ok) { L.news = news.items; L.newsAt = now; save({ larryNews: { at: now, items: L.news } }); }
  if (pack && (pack.topics || []).length) { L.pack = pack; L.packAt = now; save({ larryPack: { at: now, pack } }); }
  if (!quiet) {
    if (news.ok || pack.ok) toast(`Larry is up to date: ${news.ok ? news.items.length + ' news posts, ' : ''}${(L.pack && L.pack.topics || []).length} topics${L.pack && L.pack.updated ? ' (pack from ' + L.pack.updated + ')' : ''} and the newest build list.`);
    else L.err = "Couldn't reach the internet. Larry is using what he already knows.";
  }
  if (S.view === 'larry') render();
}
async function larrySend(q) {
  q = String(q || '').trim(); if (!q || L.busy) return;
  const chat = larryChat();
  chat.push({ role: 'user', content: q.slice(0, 20000) });
  const reply = { role: 'assistant', content: '', pending: true, sources: [] }; chat.push(reply);
  L.busy = true; L.err = ''; render();
  larryCached();
  if (!L.pack) { try { const p = await bridge.kb.pack(); if ((p.topics || []).length) L.pack = p; } catch (_) {} }
  if (!ITEMS.data) { try { await loadItems(); } catch (_) {} }
  // Larry keeps his own copies so the Skill Tree and Atlas pages still set themselves up normally
  if (!T.data && !L.tree) { try { L.tree = await bridge.getTree(); } catch (_) {} }
  if (!AT.data && !L.atlas) { try { L.atlas = await bridge.getAtlas(); } catch (_) {} }
  try { await loadCraft(); } catch (_) {}
  if (!WD.data) { try { WD.data = await bridge.getWorld(); } catch (_) {} }
  const ctx = {
    char: cur(), items: ITEMS.data, tree: T.data || L.tree, atlas: AT.data || L.atlas, builds: allBuilds(), buildsUpdated: (S.builds && S.builds.updated) || '',
    news: L.news, newsAt: L.newsAt ? new Date(L.newsAt).toLocaleDateString() : '', pack: L.pack, acts: ACTS, mem: L.mem,
    wiki: (x) => bridge.kb.search(x, { pages: 2, chars: 9000 }), parsePob: (code) => bridge.parsePob(code),
    quests: ((T.data || L.tree) || {}).quests || [], craft: CR.data, world: WD.data,
    popularity: Object.fromEntries(Object.entries((S.builds.popularity || {}).share || {}).map(([k, v]) => [k, (+v).toFixed(1)]))
  };
  const t0 = Date.now();
  let res;
  try { res = await window.LarryBrain.answer(q, ctx); } catch (e) { res = { text: "Oops, I tripped over my own beard there. Try asking another way. (" + e.message + ')', sources: [] }; }
  const wait = 450 - (Date.now() - t0); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  reply.content = res.text; reply.sources = res.sources || []; reply.pending = false;
  L.busy = false; larrySave(); render();
}

// ---------- import from poe.ninja / Path of Building code ----------
const NINJA_RE = /poe\.ninja\/poe2\/profile\/([^/]+)\/([^/]+)\/character\/([^/?#]+)/i;
function ninjaSource(url) {
  const m = String(url || '').match(NINJA_RE); if (!m) return null;
  return { site: 'poe.ninja', account: decodeURIComponent(m[1]).replace(/-(\d{4})$/, '#$1'), league: decodeURIComponent(m[2]), name: decodeURIComponent(m[3]), url: `https://poe.ninja/poe2/profile/${m[1]}/${m[2]}/character/${m[3]}` };
}
const READ_CODE_JS = `(() => {
  const re = /^e[AFJN][A-Za-z0-9_+\/=-]{120,}$/;
  for (const el of document.querySelectorAll('input, textarea')) { const v = (el.value || '').trim(); if (re.test(v)) return v; }
  for (const el of document.querySelectorAll('[title], [data-code], [data-clipboard-text]')) { for (const k of ['title', 'data-code', 'data-clipboard-text']) { const v = (el.getAttribute(k) || '').trim(); if (re.test(v)) return v; } }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = walker.nextNode())) { const v = n.nodeValue.trim(); if (re.test(v)) return v; }
  return null;
})()`;
async function readCodeFromSite(k) {
  const wv = webOf(k); if (!wv) return null;
  try { return await wv.executeJavaScript(READ_CODE_JS); } catch (_) { return null; }
}
function waitForLoad(wv, ms) {
  return new Promise((resolve) => {
    let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
    wv.addEventListener('did-stop-loading', fin, { once: true }); setTimeout(fin, ms);
  });
}
async function importCode(code, { targetId = null, name = '', source = null } = {}) {
  const p = await bridge.parsePob(code);
  const cls = CLASSES.includes(p.cls) ? p.cls : ascClass(p.asc) || p.cls || '';
  const fields = { cls, asc: p.asc || '', level: Math.min(100, Math.max(1, p.level || 1)), equip: p.gear, jewels: p.jewels || {}, quests: p.quests || {}, wsPoints: p.weaponSetPoints || 0, pobCode: String(code).trim(), skills: p.skills, stats: p.stats, imported: { at: new Date().toISOString(), source } };
  let id = targetId || (source && (S.data.characters.find((c) => c.imported && c.imported.source && c.imported.source.url === source.url) || {}).id);
  if (id) {
    save({ characters: S.data.characters.map((c) => (c.id === id ? { ...c, ...fields, passives: { taken: p.taken, planned: (c.passives || {}).planned || [] } } : c)) });
  } else {
    id = uid();
    save({ characters: [...S.data.characters, { id, name: name || (source && source.name) || cls || 'Imported', buildId: null, acts: {}, tree: [], gear: [], notes: '', ...fields, passives: { taken: p.taken, planned: [] } }] });
  }
  saveSettings({ activeChar: id });
  try { addSnapshot(id, true); } catch (_) {}
  if (T.view) T.view.cls = null; // re-centre the tree on the new class
  return { id, parsed: p };
}
async function importFromSite(k) {
  const wv = webOf(k);
  let url = ''; try { url = wv ? wv.getURL() : ''; } catch (_) {}
  const source = ninjaSource(url);
  const linked = linkedChar(url);
  const code = await readCodeFromSite(k);
  if (!code) { importModal({ source, note: k === 'ninja' ? "I couldn't read the code on this page. Open a character page, press poe.ninja's copy button next to <b>Import code for Path of Building</b>, then press <b>Paste from clipboard</b>." : "Press the site's Path of Building export / copy button, then press <b>Paste from clipboard</b>." }); return; }
  try {
    const r = await importCode(code, { source, targetId: linked ? linked.id : null });
    importButton(k);
    toast(`${linked ? 'Updated' : 'Imported'} ${cur().name}: level ${r.parsed.level} ${r.parsed.asc || r.parsed.cls}, ${r.parsed.taken.length} passives, ${r.parsed.gear.length} items.`);
    S.view = 'gear'; render();
  } catch (e) { toast('Import failed: ' + e.message, true); }
}
// Re-reads the character's poe.ninja page in the background and updates everything.
async function syncChar(c, quiet) {
  const src = c.imported && c.imported.source;
  if (!src || !src.url) { if (!quiet) importModal({ targetId: c.id }); return; }
  const inApp = !!window.api && navigator.userAgent.includes('Electron');
  if (!inApp) return;
  if (S.syncing) return; S.syncing = c.id; if (!quiet) render();
  try {
    if (!webOf('ninja')) { pendingUrl.ninja = src.url; ensureSite('ninja'); await waitForLoad(webOf('ninja'), 15000); }
    else { const w = webOf('ninja'); safeLoad(w, src.url); await waitForLoad(w, 15000); }
    let code = null;
    for (let i = 0; i < 6 && !code; i++) { await new Promise((r) => setTimeout(r, 1500)); code = await readCodeFromSite('ninja'); }
    if (!code) throw new Error("poe.ninja didn't show the character's code. Open it in the poe.ninja tab and press Import this character.");
    const r = await importCode(code, { targetId: c.id, source: src });
    if (!quiet) toast(`${c.name} updated from poe.ninja: level ${r.parsed.level}, ${r.parsed.taken.length} passives, ${r.parsed.gear.length} items.`);
  } catch (e) { if (!quiet) toast('Update failed: ' + e.message, true); }
  S.syncing = null; render();
}
function importModal({ targetId = null, source = null, note = '' } = {}) {
  const c = cur();
  modal(`<h2 class="h1" style="font-size:22px">${icon('import')} Import a character</h2>
    ${note ? `<div class="msg-err" style="color:var(--text);border-color:var(--line2)">${note}</div>` : `<ol class="howto">
      <li>Open your character on <b>poe.ninja</b> (in the poe.ninja tab) — or Mobalytics or Path of Building.</li>
      <li>Easiest: in the poe.ninja tab press <b>Import this character</b>. Or copy the <b>Path of Building code</b> and paste it below.</li>
      <li>You get the level, class, ascendancy, passive tree, gear, skills and stats. Press <b>Update</b> later to refresh it.</li></ol>`}
    <form class="stack" style="gap:12px" data-form="import" data-target="${targetId || ''}" data-src="${source ? esc(JSON.stringify(source)) : ''}">
      <label class="field"><span>Path of Building code</span><textarea class="input" name="code" rows="4" placeholder="eNrtPWtz2..." required></textarea></label>
      <button type="button" class="btn ghost" data-act="paste-code">${icon('bookmark')} Paste from clipboard</button>
      <div class="row" style="align-items:flex-start">
        <label class="field grow"><span>Put it into</span><select class="select input" name="target">
          <option value="new" ${targetId ? '' : 'selected'}>A new character</option>
          ${S.data.characters.map((x) => `<option value="${x.id}" ${targetId === x.id ? 'selected' : ''}>Update ${esc(x.name)}</option>`).join('')}
        </select></label>
        <label class="field grow"><span>Name (new character)</span><input class="input" name="name" value="${esc(source ? source.name : '')}" placeholder="e.g. ${esc(c.name)}"></label>
      </div>
      <div class="row"><div class="grow"></div><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('import')} Import</button></div>
    </form>`);
}
function syncedLine(c) {
  const im = c.imported; if (!im) return '';
  const when = im.at ? timeAgo(Date.parse(im.at)) : '';
  return `${im.source && im.source.site ? 'From ' + esc(im.source.site) : 'Imported'}${im.source && im.source.league ? ' · ' + esc(im.source.league) : ''} · updated ${esc(when)}`;
}

// ---------- gear ----------
const SLOT_AREAS = { 'Weapon 1': 'w1', 'Weapon 2': 'w2', Helmet: 'hel', 'Body Armour': 'bod', Gloves: 'glo', Boots: 'bts', Belt: 'blt', Amulet: 'amu', 'Ring 1': 'r1', 'Ring 2': 'r2', 'Flask 1': 'f1', 'Flask 2': 'f2', 'Charm 1': 'c1', 'Charm 2': 'c2', 'Charm 3': 'c3' };
const STAT_ROWS = [
  ['Character', [['Str', 'Strength'], ['Dex', 'Dexterity'], ['Int', 'Intelligence'], ['Spirit', 'Spirit']]],
  ['Defence', [['Life', 'Life'], ['EnergyShield', 'Energy shield'], ['Mana', 'Mana'], ['Armour', 'Armour'], ['Evasion', 'Evasion rating'], ['TotalEHP', 'Effective health pool'], ['FireResist', 'Fire resistance', '%'], ['ColdResist', 'Cold resistance', '%'], ['LightningResist', 'Lightning resistance', '%'], ['ChaosResist', 'Chaos resistance', '%']]],
  ['Recovery', [['LifeRegenRecovery', 'Life regen', '/s'], ['EnergyShieldRegenRecovery', 'Energy shield regen', '/s']]]
];
const fmtNum = (v) => (Math.abs(v) >= 10000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v * 10) / 10).toString();
// ---------- item data (pictures, base stats, unique lore) from the game's 1.0 files ----------
const ITEMS = { data: null, loading: false };
const gemPic = (name, cls = '') => { const g = ITEMS.data && ITEMS.data.gems; const f = g && (g[name] || g[String(name).replace(/ (I|II|III|IV|V)$/, '')]); return f ? `<img class="gpic ${cls}" src="items/${esc(f)}" alt="" loading="lazy">` : ''; };
async function loadItems() {
  if (ITEMS.data) return;
  if (ITEMS.loading) return ITEMS.loading;
  ITEMS.loading = (async () => {
  try { ITEMS.data = await bridge.getItems(); } catch (_) { ITEMS.data = { bases: {}, uniques: {}, gems: {} }; }
  // a stand-in picture per item type, for items the game files have no picture for yet
  ITEMS.classPic = {};
  for (const b of Object.values(ITEMS.data.bases)) if (b.i && !ITEMS.classPic[b.c]) ITEMS.classPic[b.c] = [b.i, b.w, b.h];
  })();
  await ITEMS.loading; ITEMS.loading = false;
  if (S.view === 'gear' || S.view === 'builds') render();
}
// The base type of an item: rare/unique lines give it, magic and normal names hold it inside.
function baseOf(it) {
  const B = (ITEMS.data || {}).bases || {};
  if (B[it.base]) return [it.base, B[it.base]];
  let best = '';
  for (const n of Object.keys(B)) if (n.length > best.length && (it.base || it.name).includes(n)) best = n;
  return best ? [best, B[best]] : [it.base, null];
}
const sumMods = (mods, re) => mods.reduce((t, m) => { const x = m.text.match(re); return x ? t + parseFloat(x[1]) : t; }, 0);
// Works out the numbers the game shows at the top of a tooltip.
function itemProps(it) {
  const [baseName, b] = baseOf(it);
  const mods = [...it.enchants, ...it.implicits, ...it.mods];
  const q = it.quality || 0, P = (b && b.p) || {}, out = [];
  const add = (label, val, changed, cls) => out.push({ label, val, changed, cls });
  if (P.pmin) {
    const inc = sumMods(mods, /^(\d+)% increased Physical Damage$/i);
    let addMin = 0, addMax = 0; const ele = [];
    for (const m of mods) {
      const x = m.text.match(/^Adds (\d+) to (\d+) (Physical|Fire|Cold|Lightning|Chaos) Damage$/i);
      if (!x) continue;
      if (/physical/i.test(x[3])) { addMin += +x[1]; addMax += +x[2]; } else ele.push([x[3], +x[1], +x[2]]);
    }
    const mul = (1 + inc / 100) * (1 + q / 100);
    add('Physical Damage', `${Math.round((P.pmin + addMin) * mul)}-${Math.round((P.pmax + addMax) * mul)}`, inc || q || addMin);
    for (const [t, a, c] of ele) add(`${t} Damage`, `${a}-${c}`, true, t.toLowerCase());
    const crit = P.crit + sumMods(mods, /^\+([\d.]+)% to Critical Hit Chance$/i);
    add('Critical Hit Chance', crit.toFixed(2) + '%', crit !== P.crit);
    const ias = sumMods(mods, /^(\d+)% increased Attack Speed$/i);
    add('Attacks per Second', (P.aps * (1 + ias / 100)).toFixed(2), !!ias);
  }
  const def = (key, label, words) => {
    if (!P[key]) return;
    const flat = sumMods(mods, new RegExp(`^\\+(\\d+) to ${label}$`, 'i'));
    const inc = mods.reduce((t, m) => { const x = m.text.match(/^(\d+)% increased (.+)$/i); return x && words.some((w) => x[2].toLowerCase() === w) ? t + +x[1] : t; }, 0);
    add(label === 'Evasion Rating' ? 'Evasion Rating' : label, Math.round((P[key] + flat) * (1 + inc / 100) * (1 + q / 100)), !!(flat || inc || q));
  };
  def('ar', 'Armour', ['armour', 'armour and evasion', 'armour and energy shield', 'armour, evasion and energy shield']);
  def('ev', 'Evasion Rating', ['evasion rating', 'armour and evasion', 'evasion and energy shield', 'armour, evasion and energy shield']);
  def('es', 'Energy Shield', ['energy shield', 'armour and energy shield', 'evasion and energy shield', 'armour, evasion and energy shield']);
  if (P.block) add('Block chance', P.block + '%', false);
  const flask = [];
  if (P.life || P.mana) {
    const inc = sumMods(mods, /^(\d+)% increased Amount Recovered$/i);
    const amt = Math.round((P.life || P.mana) * (1 + inc / 100) * (1 + q / 100));
    const dur = P.dur / 10 * (1 - sumMods(mods, /^(\d+)% reduced Recovery Duration$/i) / 100) * (1 + sumMods(mods, /^(\d+)% increased Recovery Duration$/i) / 100);
    flask.push(`Recovers <b class="aug">${amt}</b> ${P.life ? 'Life' : 'Mana'} over <b>${+dur.toFixed(2)}</b> Seconds`);
  } else if (P.dur && /Charm/.test(b.c)) flask.push(`Lasts <b>${+(P.dur / 10).toFixed(2)}</b> Seconds`);
  if (P.chg) flask.push(`Consumes <b>${P.use}</b> of <b>${P.chg + sumMods(mods, /^\+(\d+) to Maximum Charges$/i)}</b> Charges on use`);
  const req = [];
  const lvl = it.levelReq || (b && b.r && b.r.l);
  if (lvl) req.push(`Level <b>${lvl}</b>`);
  if (b && b.r && it.rarity !== 'UNIQUE') { if (b.r.s) req.push(`<b>${b.r.s}</b> Str`); if (b.r.d) req.push(`<b>${b.r.d}</b> Dex`); if (b.r.n) req.push(`<b>${b.r.n}</b> Int`); }
  const U = it.rarity === 'UNIQUE' ? ((ITEMS.data || {}).uniques || {})[it.name] : null;
  const slotCls = { Helmet: 'Helmet', 'Body Armour': 'Body Armour', Gloves: 'Gloves', Boots: 'Boots', Belt: 'Belt', Amulet: 'Amulet', 'Ring 1': 'Ring', 'Ring 2': 'Ring', 'Ring 3': 'Ring', 'Flask 1': 'Flask', 'Flask 2': 'Flask', 'Charm 1': 'Charm', 'Charm 2': 'Charm', 'Charm 3': 'Charm' }[it.slot];
  const stand = (ITEMS.classPic || {})[(b && b.c) || slotCls] || [];
  return { baseName, cls: b ? b.c : slotCls || '', props: out, flask, req, icon: (U && U.i) || (b && b.i) || stand[0] || '', lore: U && U.f, w: (U || b || {}).w || stand[1] || 1, h: (U || b || {}).h || stand[2] || 1 };
}
// Augment sockets on an item, with the Rune or Soul Core in each (empty sockets shown hollow).
function socketRow(it, small) {
  const n = it.sockets || 0; if (!n) return '';
  const B = (ITEMS.data && ITEMS.data.bases) || {};
  return `<div class="sockets ${small ? 'sm' : ''}">${Array.from({ length: n }, (_, i) => {
    const r = (it.runes || [])[i] || '', b = r && B[r];
    return `<span class="sock ${r ? 'full' : ''}" title="${esc(r || 'Empty socket')}">${b && b.i ? `<img src="items/${esc(b.i)}" alt="">` : r ? '<i></i>' : ''}</span>`;
  }).join('')}</div>`;
}
const itemPic = (info, cls = '') => info.icon ? `<img class="ipic ${cls}" src="items/${esc(info.icon)}" alt="" loading="lazy" draggable="false">` : '';
function itemCard(it, compact) {
  const r = (it.rarity || 'NORMAL').toLowerCase(), info = itemProps(it);
  const line = (m, cls) => `<div class="${cls}">${esc(m.text)}</div>`;
  const sep = '<div class="sep"></div>';
  const top = [
    info.cls ? `<div class="m-cls">${esc(info.cls)}</div>` : '',
    it.quality ? `<div class="m-prop">Quality: <b class="aug">+${it.quality}%</b></div>` : '',
    ...info.props.map((p) => `<div class="m-prop">${esc(p.label)}: <b class="${p.cls ? 'dmg-' + p.cls : p.changed ? 'aug' : ''}">${esc(String(p.val))}</b></div>`),
    ...info.flask.map((f) => `<div class="m-prop">${f}</div>`)
  ].filter(Boolean).join('');
  const sections = [
    top,
    info.req.length ? `<div class="m-req">Requires: ${info.req.join(', ')}</div>` : '',
    it.enchants.length ? it.enchants.map((m) => line(m, 'm-ench')).join('') : '',
    it.implicits.length ? it.implicits.map((m) => line(m, 'm-imp')).join('') : '',
    it.mods.length || it.corrupted ? it.mods.map((m) => line(m, m.crafted ? 'm-craft' : m.desecrated ? 'm-des' : m.fractured ? 'm-frac' : 'm-exp')).join('') + (it.corrupted ? '<div class="m-cor">Corrupted</div>' : '') : '',
    info.lore ? `<div class="m-lore">${esc(info.lore).replace(/\n/g, '<br>')}</div>` : ''
  ].filter(Boolean);
  return `<div class="itip ${r} ${compact ? 'compact' : ''}">
    <div class="itip-h"><span class="orn l"></span><div><b>${esc(it.name)}</b>${(r === 'rare' || r === 'unique') && it.base && it.base !== it.name ? `<span>${esc(it.base)}</span>` : ''}</div><span class="orn r"></span></div>
    <div class="itip-b">${!compact && info.icon ? `<div class="itip-pic">${itemPic(info)}</div>` : ''}${it.sockets ? `${socketRow(it)}<div class="m-sock">${it.runes.some(Boolean) ? it.runes.map((r) => esc(r || 'Empty socket')).join(' · ') : `${it.sockets} empty socket${it.sockets > 1 ? 's' : ''}`}</div>` : ''}${sections.join(sep)}
      ${compact ? '' : `<div class="m-meta">${esc(it.slot)}${it.itemLevel ? ' · Item level ' + it.itemLevel : ''}</div>`}</div></div>`;
}
function viewGear() {
  const c = cur(), eq = c.equip || [], sk = c.skills || [], st = c.stats || {};
  if (!ITEMS.data) loadItems();
  const jsel = String(S.gearSel || '').startsWith('J') && (c.jewels || {})[String(S.gearSel).slice(1)];
  const sel = jsel || eq.find((it) => it.slot === S.gearSel) || eq.find((it) => it.slot === 'Weapon 1') || eq[0];
  const bySlot = Object.fromEntries(eq.map((it) => [it.slot, it]));
  const slotBox = (slot) => { const it = bySlot[slot]; const area = SLOT_AREAS[slot];
    const pic = it && ITEMS.data ? itemPic(itemProps(it), 'in-slot') : '';
    return `<button class="slot ${pic ? 'has-pic' : ''} ${it ? (it.rarity || 'normal').toLowerCase() : 'empty'} ${sel && it && sel.slot === slot ? 'on' : ''}" style="grid-area:${area}" data-act="gear-sel" data-s="${esc(slot)}" ${it ? '' : 'disabled'} aria-label="${esc(slot)}${it ? ': ' + esc(it.name) : ' (empty)'}">
      <span class="slot-n">${esc(slot.replace('Body Armour', 'Body'))}</span>${pic}${it && it.sockets ? socketRow(it, true) : ''}${it ? `<span class="slot-i">${esc(it.name)}</span>` : ''}</button>`; };
  const statsHtml = STAT_ROWS.map(([title, rows]) => { const got = rows.filter(([k]) => st[k] != null); return got.length ? `<div class="label">${title}</div>${got.map(([k, n, u]) => `<div class="statrow"><span>${n}</span><b>${fmtNum(st[k])}${u || ''}</b></div>`).join('')}` : ''; }).join('');
  const mains = sk.filter((g) => g.enabled).map((g) => ({ main: g.gems.find((x) => !x.support) || g.gems[0], sup: g.gems.filter((x) => x.support) }));
  return `
    <section class="hero">
      <div class="sigil">${icon('helm')}</div>
      <div class="grow"><h1 class="h1">Gear</h1><div class="sub">${esc(c.name)} · Level ${c.level} ${esc(c.asc || c.cls || '')}${c.imported ? ' · ' + syncedLine(c) : ''}</div></div>
      ${c.imported && c.imported.source && c.imported.source.url ? `<button class="btn primary ${S.syncing === c.id ? 'spin' : ''}" data-act="sync-char" data-id="${c.id}" ${S.syncing ? 'disabled' : ''}>${icon('refresh')} ${S.syncing === c.id ? 'Updating…' : 'Update from poe.ninja'}</button>` : ''}
      <button class="btn" data-act="import-open">${icon('import')} Import character</button>
    </section>
    ${eq.length ? `<div class="gear-page">
      <section class="panel gear-left">
        <div class="paperdoll">${Object.keys(SLOT_AREAS).map(slotBox).join('')}</div>
        <div class="gear-tip" id="gear-tip" hidden></div>
        ${sel ? itemCard(sel) + `<div class="row" style="justify-content:center"><button class="btn small" data-act="trade-item" title="Opens the official trade site searching for this ${sel.rarity === 'UNIQUE' ? 'unique' : 'base type'}">${icon('trade')} Find ${sel.rarity === 'UNIQUE' ? 'this unique' : 'this base'} on trade</button></div>` : ''}
        ${Object.keys(c.jewels || {}).length ? `<div class="label" style="margin-top:6px">Jewels in your passive tree</div>
          <div class="jewel-row">${Object.entries(c.jewels).map(([id, j]) => `<button class="slot jewel ${(j.rarity || 'normal').toLowerCase()} ${ITEMS.data ? 'has-pic' : ''} ${S.gearSel === 'J' + id ? 'on' : ''}" data-act="gear-sel" data-s="J${id}" aria-label="${esc(j.name)}" title="${esc(j.name)}">${ITEMS.data ? itemPic(itemProps(j), 'in-slot') : ''}<span class="slot-i">${esc(j.name)}</span></button>`).join('')}</div>` : ''}
      </section>
      <div class="stack gear-right">
        <section class="panel">${statsHtml || '<p class="muted" style="margin:0">No stats in this code.</p>'}
          ${statsHtml ? '<p class="muted" style="margin:10px 0 0;font-size:12px">Stats are worked out by Path of Building from your poe.ninja page, so a few can differ a little from the game (for example buffs that are only on in fights).</p>' : ''}</section>
        <section class="panel"><div class="label">Main skills</div>
          ${mains.map((m) => `<div class="skill">${gemPic(m.main.name)}<b>${esc(m.main.name)}</b><span class="muted"> Lv ${m.main.level}${m.main.quality ? ' · Q' + m.main.quality : ''}</span>${m.sup.length ? `<div class="sups">${m.sup.map((x) => `<span class="pill sup">${gemPic(x.name, 'small')}${esc(x.name)}</span>`).join('')}</div>` : ''}</div>`).join('') || '<p class="muted" style="margin:0">No skills in this code.</p>'}
        </section>
      </div>
    </div>`
      : `<div class="empty">${icon('helm')}<div><b>No gear yet for ${esc(c.name)}.</b></div><div>Open your character in the <b>poe.ninja</b> tab and press <b>Import this character</b>, or paste a Path of Building code.</div>
          <div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" data-act="go" data-v="ninja">${icon('chart')} Open poe.ninja</button><button class="btn" data-act="import-open">${icon('import')} Paste a code</button></div></div>`}`;
}

// ---------- atlas ----------
const AT = { data: null, view: null, loading: false, filter: 'all', q: '', count: 0, editing: false, bgFor: null, bgSrc: null, match: false };
const atlasOf = () => cur().atlas || {};
function saveAtlas(p) { saveChar({ atlas: { ...atlasOf(), ...p } }); }
function atlasMatchPanel() {
  const a = atlasOf(), bg = a.bg || {}, moved = Object.keys(a.pos || {}).length;
  return `<section class="atlas-match">
    <button class="row match-h" data-act="atlas-match" aria-expanded="${AT.match}"><b class="grow">Match my game</b><span class="muted">${AT.match ? '▴' : '▾'}</span></button>
    ${AT.match ? `
      <ol class="howto">
        <li>In the game, open your Atlas and take a screenshot (<b>Win + Shift + S</b> or Print Screen), then save it.</li>
        <li>Press <b>Ctrl+V</b> here to paste it (or <b>Add my Atlas screenshot</b> to pick a saved file). It shows behind this map.</li>
        <li>Pick a place below and click where it is on your screenshot. Or press <b>Move places</b> and drag them.</li>
      </ol>
      <form class="row" data-form="atlas-place"><input class="input grow" name="n" list="atlas-names" placeholder="Place name (e.g. Burial Bog)" required><datalist id="atlas-names">${((AT.data && AT.data.areas) || []).map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist><button class="btn small ${AT.placing ? 'primary' : ''}">${AT.placing ? 'Now click on the map…' : 'Place it'}</button></form>
      <div class="row wrap">
        <button class="btn small ${AT.editing ? 'primary' : ''}" data-act="atlas-edit">${AT.editing ? '✓ Done moving' : '✥ Move places'}</button>
        <button class="btn small" data-act="atlas-bg">${icon('import')} ${AT.bgSrc ? 'Change screenshot' : 'Add my Atlas screenshot'}</button>
      </div>
      ${AT.editing ? `<p class="muted" style="margin:0;font-size:12px">Drag a place to move it. ${AT.bgSrc ? 'Hold <b>Shift</b> and drag empty space to move the screenshot. ' : ''}Drag empty space to look around.</p>` : ''}
      ${AT.bgSrc ? `
        <label class="field"><span>Screenshot see-through</span><input type="range" min="0.1" max="1" step="0.05" value="${bg.alpha == null ? 0.55 : bg.alpha}" data-atlas-bg="alpha"></label>
        <label class="field"><span>Screenshot size</span><input type="range" min="800" max="12000" step="50" value="${bg.size || 3600}" data-atlas-bg="size"></label>
        <button class="btn small ghost" data-act="atlas-bg-clear">Remove screenshot</button>` : ''}
      <label class="row" style="font-size:13px;gap:8px"><input type="checkbox" data-chg="atlas-mine" ${a.onlyMine ? 'checked' : ''}> Only show places I moved or finished</label>
      ${moved ? `<div class="row"><span class="muted grow" style="font-size:12px">${moved} place${moved === 1 ? '' : 's'} moved</span><button class="btn small ghost" data-act="atlas-reset">Reset positions</button></div>` : ''}
    ` : ''}
  </section>`;
}
async function loadAtlasBg() {
  const c = cur(); if (AT.bgFor === c.id || !bridge.atlasBg) return;
  AT.bgFor = c.id;
  try { AT.bgSrc = await bridge.atlasBg.get(c.id); } catch (_) { AT.bgSrc = null; }
  if (AT.view) AT.view.setBackdrop(AT.bgSrc ? { ...(atlasOf().bg || {}), src: AT.bgSrc } : null);
  refreshAtlasSide();
}
// ---------- World: one map per act, like the game's World screen (Act 1–6 and the Endgame Atlas) ----------
const WD = { data: null, view: null, loading: false };
function worldTabs() {
  const tabs = [1, 2, 3, 4, 5, 6].map((a) => [a, 'Act ' + a]).concat([['atlas', 'Endgame']]);
  return `<div class="world-tabs"><span class="wt-title">World</span>${tabs.map(([k, n]) => `<button class="wt ${String(AT.mode || 'atlas') === String(k) ? 'on' : ''}" data-act="world-tab" data-k="${k}">${n}</button>`).join('')}</div>`;
}
function zonesDone() { return (cur().zones || []); }
function viewAtlas() { return (AT.mode && AT.mode !== 'atlas') ? viewWorld() : viewAtlasMap(); }
async function mountAtlas() { return (AT.mode && AT.mode !== 'atlas') ? mountWorld() : mountAtlasMap(); }
function viewWorld() {
  const act = (WD.data && WD.data.acts.find((a) => a.act === +AT.mode)) || null, done = new Set(zonesDone()), sel = WD.view && WD.view.sel;
  const zs = act ? act.zones : [], got = zs.filter((z) => done.has(z.id)).length;
  const name = (id) => { const z = zs.find((x) => x.id === id); return z ? z.name : id; };
  return `
    <div class="tree-page">
      <div class="tree-host" id="atlas-host">${WD.data ? '' : '<div class="boot"><div class="boot-ring"></div><div>Loading the world map…</div></div>'}</div>
      ${worldTabs()}
      <aside class="tree-side">
        <div class="row"><span class="avatar">${icon('atlas')}</span><div class="grow"><b>Act ${esc(AT.mode)}</b><div class="muted" style="font-size:12px">${esc(cur().name)} · campaign zones</div></div></div>
        <div class="ap"><div class="row"><span class="grow">Zones done</span><b>${got}/${zs.length}</b></div><div class="bar"><i style="width:${zs.length ? (got / zs.length) * 100 : 0}%"></i></div></div>
        ${sel ? `<section class="atlas-card map">
            <div class="label">${sel.town ? 'Town' : 'Zone'} · Level ${sel.level}${sel.wp ? ' · Waypoint' : ''}</div>
            <h3 class="h1" style="font-size:20px">${esc(sel.name)}</h3>
            ${sel.desc ? `<p class="muted" style="margin:0;font-style:italic">“${esc(sel.desc)}”</p>` : ''}
            ${(sel.bosses || []).length ? `<div><span class="muted">Boss:</span> <b>${sel.bosses.map(esc).join(', ')}</b></div>` : ''}
            ${(sel.monsters || []).length ? `<div><span class="muted">Monsters:</span> ${sel.monsters.map(esc).join(', ')}</div>` : ''}
            ${(sel.links || []).length ? `<div><span class="muted">Leads to:</span> ${sel.links.map((l) => `<button class="link-btn" data-act="zone-go" data-id="${esc(l)}">${esc(name(l))}</button>`).join(', ')}</div>` : ''}
            ${sel.town ? '' : `<button class="btn ${done.has(sel.id) ? '' : 'primary'}" data-act="zone-toggle" data-id="${esc(sel.id)}">${done.has(sel.id) ? '✓ Done — undo' : 'Mark done'}</button>`}
          </section>` : '<p class="muted" style="margin:0;font-size:13px">Click a zone to see its subtitle, boss, monsters and where it leads, and mark it done. Finished roads turn green, like in the game.</p>'}
        <div class="muted" style="font-size:12px"><span style="color:#5fd0ff">◆</span> waypoint · <span style="color:#ff6a55">☠</span> boss · ⌂ town</div>
        <p class="muted" style="font-size:11px;margin:0">Zones, links, levels and waypoints come from the game's data. Subtitles, bosses and monsters from Path of Building. The game files don't include where each zone sits on the World screen, so the app lays them out itself.</p>
      </aside>
      <div class="tree-tip" id="atlas-tip" hidden></div>
    </div>`;
}
async function mountWorld() {
  const host = document.getElementById('atlas-host'); if (!host) return;
  if (!WD.data) {
    if (WD.loading) return; WD.loading = true;
    try { WD.data = await bridge.getWorld(); } catch (e) { toast('Could not load the world map: ' + e.message, true); WD.loading = false; return; }
    WD.loading = false; if (S.view === 'atlas') render(); return;
  }
  if (!WD.view) WD.view = new WorldView(WD.data, { onSelect: () => refreshAtlasSide(), onHover: (z, x, y) => zoneTip(z, x, y) });
  if (WD.view.act !== +AT.mode) WD.view.setAct(+AT.mode);
  host.innerHTML = ''; host.appendChild(WD.view.canvas);
  WD.view.setDone(zonesDone()); WD.view.resize();
}
function zoneTip(z, x, y) {
  const tip = document.getElementById('atlas-tip'); if (!tip) return;
  if (!z) { tip.hidden = true; return; }
  tip.innerHTML = `<div class="tt-h"><b>${esc(z.name)}</b><span>${z.town ? 'Town' : 'Level ' + z.level}${z.wp ? ' · Waypoint' : ''}${zonesDone().includes(z.id) ? ' · Done' : ''}</span></div>${z.desc ? `<div class="tt-lore">${esc(z.desc)}</div>` : ''}${(z.side || []).length ? `<div class="tt-side">${z.side.map((x) => `<div class="side-row">${x.icon ? `<img src="assets/world/${esc(x.icon)}.webp" alt="" loading="lazy">` : `<span class="side-dot k-${esc(x.kind)}"></span>`}<span>${esc(x.name)}</span><small>${esc({ boss: 'Boss', chest: 'Chest', rare: 'Rare monster', loot: 'Loot', camp: 'Camp', quest: 'Quest', ritual: 'Ritual', expedition: 'Expedition', rune: 'Runestones', exit: 'Exit' }[x.kind] || '')}</small></div>`).join('')}</div>`
    : (z.bosses || []).length ? `<div class="tt-b">Boss: ${esc(z.bosses.join(', '))}</div>` : ''}${z.after && zonesDone().includes(z.id) ? `<div class="tt-lore">${esc(z.after)}</div>` : ''}`;
  tip.hidden = false;
  const page = document.querySelector('.tree-page').getBoundingClientRect();
  let left = x - page.left + 18; if (left + 320 > page.width) left = x - page.left - 330;
  tip.style.left = left + 'px'; tip.style.top = Math.max(8, y - page.top + 18) + 'px';
}
function atlasDone() { return (cur().atlas || {}).done || []; }
function viewAtlasMap() {
  const v = AT.view, cnt = v ? v.counts() : null, sel = v && v.sel, c = cur(), done = new Set(atlasDone());
  const pts = (c.atlas || {}).points || 0;
  const KIND = { map: 'Maps', unique: 'Unique maps', tower: 'Towers', citadel: 'Citadels', pinnacle: 'Pinnacle bosses', league: 'League hubs' };
  return `
    <div class="tree-page">
      <div class="tree-host" id="atlas-host">${AT.data ? '' : '<div class="boot"><div class="boot-ring"></div><div>Loading the Atlas…</div></div>'}</div>
      ${worldTabs()}
      <aside class="tree-side">
        <div class="row"><span class="avatar">${icon('atlas')}</span><div class="grow"><b>Atlas of Worlds</b><div class="muted" style="font-size:12px">${esc(c.name)} · endgame tracker</div></div></div>
        ${cnt ? `<div class="atlas-prog">${Object.entries(KIND).map(([k, n]) => `<div class="ap"><div class="row"><span class="grow">${n}</span><b>${cnt[k].done}/${cnt[k].total}</b></div><div class="bar"><i style="width:${cnt[k].total ? (cnt[k].done / cnt[k].total) * 100 : 0}%"></i></div></div>`).join('')}</div>` : ''}
        <div class="row"><span class="grow">Atlas passive points</span><button class="btn small icon ghost" data-act="atlas-pts" data-d="-1" aria-label="Fewer points">−</button><b style="min-width:52px;text-align:center">${pts}/75</b><button class="btn small icon ghost" data-act="atlas-pts" data-d="1" aria-label="More points">${icon('plus')}</button></div>
        <div class="chips" role="group" aria-label="Show" style="margin:0">${[['all', 'All'], ['todo', 'Not done'], ['done', 'Done'], ['unique', 'Unique'], ['tower', 'Towers'], ['citadel', 'Citadels'], ['pinnacle', 'Bosses'], ['league', 'Hubs']].map(([k, n]) => `<button class="chip small" data-act="atlas-filter" data-f="${k}" aria-pressed="${AT.filter === k}">${n}</button>`).join('')}</div>
        <label class="search small">${icon('search')}<span class="sr">Search the Atlas</span><input id="atlas-q" type="search" placeholder="Search maps, bosses, biomes" value="${esc(AT.q)}"></label>
        ${AT.q.length > 1 ? `<div class="muted" style="font-size:12px">${AT.count} found</div>` : ''}
        ${sel ? `<section class="atlas-card ${sel.kind}">
            <div class="label">${KIND[sel.kind] ? KIND[sel.kind].replace(/s$/, '').replace('Pinnacle bosse', 'Pinnacle boss') : 'Place'}${sel.biomes ? ' · ' + esc(sel.biomes.join(', ')) : sel.biome ? ' · ' + esc(sel.biome) : ''}</div>
            <h3 class="h1" style="font-size:20px">${esc(sel.name)}</h3>
            ${sel.content ? `<div><span class="muted">League content:</span> <b>${esc(sel.content)}</b>${sel.dir ? ` · usually to the <b>${esc({ N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' }[sel.dir])}</b>` : ''}</div>` : ''}
            ${sel.desc ? `<p class="muted" style="margin:0;font-style:italic">“${esc(sel.desc)}”</p>` : ''}
            ${sel.bosses && sel.bosses.length ? `<div><span class="muted">Boss:</span> <b>${sel.bosses.map(esc).join(', ')}</b></div>` : ''}
            ${(sel.tags || []).length ? `<div class="pills">${sel.tags.slice(0, 6).map((t) => `<span class="pill">${esc(t.replace(/_/g, ' '))}</span>`).join('')}</div>` : ''}
            <button class="btn ${done.has(sel.id) ? '' : 'primary'}" data-act="atlas-toggle" data-id="${esc(sel.id)}">${done.has(sel.id) ? '✓ Completed — undo' : 'Mark completed'}</button>
          </section>` : '<p class="muted" style="margin:0;font-size:13px">Click any place on the map to see what it is and mark it completed. Done places light up and clear the fog around them.</p>'}
        ${atlasMatchPanel()}
        <p class="muted" style="font-size:11px;margin:0">The game makes a random Atlas for every player and no site shares it, so the app can't read your layout. Use <b>Match my game</b> to line the places up with yours.</p>
      </aside>
      <div class="tree-tip" id="atlas-tip" hidden></div>
    </div>`;
}
async function mountAtlasMap() {
  const host = document.getElementById('atlas-host'); if (!host) return;
  if (!AT.view) {
    if (AT.loading) return; AT.loading = true;
    try { AT.data = AT.data || await bridge.getAtlas(); } catch (e) { toast('Could not load the Atlas: ' + e.message, true); AT.loading = false; return; }
    AT.loading = false;
    AT.view = new AtlasView(AT.data, {
      onSelect: () => refreshAtlasSide(),
      onPlaced: (n) => { AT.placing = null; if (n) toast(`${n.name} placed. Pick the next one.`); refreshAtlasSide(); },
      onMoveNode: (n) => { saveAtlas({ pos: { ...(atlasOf().pos || {}), [n.id]: [Math.round(n.x), Math.round(n.y)] } }); AT.view.setPositions(atlasOf().pos); refreshAtlasSide(); },
      onMoveBackdrop: (b) => saveAtlas({ bg: { ...(atlasOf().bg || {}), x: Math.round(b.x), y: Math.round(b.y) } }),
      onHover: (n, x, y) => atlasTip(n, x, y)
    });
    AT.view.fit();
    if (S.view === 'atlas') render();
    return;
  }
  host.innerHTML = ''; host.appendChild(AT.view.canvas);
  AT.view.setDone(atlasDone()); AT.view.setFilter(AT.filter); AT.view.resize();
  AT.view.setPositions(atlasOf().pos); AT.view.setOnlyMine(atlasOf().onlyMine); AT.view.setEditing(AT.editing);
  if (AT.bgFor !== cur().id) { AT.view.setBackdrop(null); loadAtlasBg(); } else AT.view.setBackdrop(AT.bgSrc ? { ...(atlasOf().bg || {}), src: AT.bgSrc } : null);
  if (AT.q) AT.count = AT.view.setSearch(AT.q);
  refreshAtlasSide();
}
function refreshAtlasSide() {
  if (S.view !== 'atlas') return;
  const side = document.querySelector('.tree-side'); if (!side) return;
  const tmp = document.createElement('div'); tmp.innerHTML = viewAtlas();
  side.replaceWith(tmp.querySelector('.tree-side'));
}
function atlasTip(n, x, y) {
  const tip = document.getElementById('atlas-tip'); if (!tip) return;
  if (!n) { tip.hidden = true; return; }
  tip.innerHTML = `<div class="tt-h"><b>${esc(n.name)}</b><span>${esc(n.kind === 'hub' ? 'Start' : n.kind)}${n.biome ? ' · ' + esc(n.biome) : ''}${atlasDone().includes(n.id) ? ' · Completed' : ''}</span></div>${n.bosses && n.bosses.length ? `<div class="tt-b">Boss: ${esc(n.bosses.join(', '))}</div>` : ''}`;
  tip.hidden = false;
  const page = document.querySelector('.tree-page').getBoundingClientRect();
  let left = x - page.left + 18, top = y - page.top + 18;
  if (left + 320 > page.width) left = x - page.left - 330;
  tip.style.left = left + 'px'; tip.style.top = Math.max(8, top) + 'px';
}

// ---------- web sites (kept alive so pages don't reload) ----------
function buildSites() {
  const root = $('#sites');
  const inApp = !!window.api && navigator.userAgent.includes('Electron');
  root.innerHTML = Object.entries(SITES).map(([k, s]) => `
    <div class="site off" data-site="${k}">
      <div class="webbar">
        <button class="btn icon ghost" data-act="web-back" data-s="${k}" aria-label="Back">${icon('back')}</button>
        <button class="btn icon ghost" data-act="web-fwd" data-s="${k}" aria-label="Forward">${icon('fwd')}</button>
        <button class="btn icon ghost" data-act="web-reload" data-s="${k}" aria-label="Reload page">${icon('refresh')}</button>
        ${s.links.map(([n, u]) => `<button class="btn small ghost" data-act="web-go" data-s="${k}" data-u="${u}">${n}</button>`).join('')}
        <div class="url" id="url-${k}">${s.home}</div>
        ${s.gpt ? `<button class="btn small" data-act="x-gpt-copy" title="Copy your character, gear, tree and skills as text">${icon('copy')} Copy my character info</button><button class="btn small primary" data-act="x-gpt-ask" title="Paste a question about your build into ChatGPT's message box">${icon('chat')} Ask about my build</button>` : ''}
        ${s.pob ? `<button class="btn small primary" data-act="copy-pob" title="Copy your character's Path of Building code, then paste it into this site's PoB import">${icon('bookmark')} Copy my PoB code</button>` : ''}
        ${s.note ? `<span class="muted webnote" title="${esc(s.note)}">${icon('info')} How it works</span>` : ''}
        <span id="imp-${k}" ${s.pob || s.tool ? 'hidden' : ''}><button class="btn small primary" data-act="web-import" data-s="${k}" title="Bring this character's level, tree, gear and skills into the app">${icon('import')} Import this character</button></span>
        ${s.tool ? '' : `<button class="btn small" data-act="web-save" data-s="${k}">${icon('bookmark')} Save this build</button>`}
        <button class="btn small ghost icon" data-act="web-ext" data-s="${k}" aria-label="Open in your browser">${icon('ext')}</button>
      </div>
      <div class="webwrap" id="wrap-${k}">${inApp ? `<div class="ph"><div>${icon('globe')}<p>Loading ${s.name}…</p></div></div>`
        : `<div class="ph"><div>${icon('globe')}<p><b>${s.name}</b> opens here inside the app.</p><p class="muted">Their live site, with their pictures and newest builds.</p></div></div>`}</div>
    </div>`).join('');
}
// A site's page only starts loading the first time you open its tab (keeps the app fast).
const pendingUrl = {};
function ensureSite(k) {
  const inApp = !!window.api && navigator.userAgent.includes('Electron');
  if (!inApp || webOf(k)) return;
  const wrap = document.getElementById('wrap-' + k); if (!wrap) return;
  const wv = document.createElement('webview');
  wv.id = 'wv-' + k; wv.setAttribute('partition', SITES[k].partition || 'persist:web');
  if (SITES[k].gpt) wv.setAttribute('allowpopups', ''); wv.setAttribute('src', pendingUrl[k] || SITES[k].home);
  wv.setAttribute('webpreferences', 'backgroundThrottling=yes, spellcheck=no');
  wrap.innerHTML = ''; wrap.appendChild(wv);
  const upd = () => { const u = document.getElementById('url-' + k); try { if (u) u.textContent = wv.getURL(); } catch (_) {} importButton(k); };
  wv.addEventListener('did-navigate', upd);
  wv.addEventListener('did-navigate-in-page', upd);
  wv.addEventListener('did-fail-load', (e) => { if (e.errorCode !== -3 && e.isMainFrame) toast(`${SITES[k].name} didn't load (${e.errorDescription}). Press reload.`, true); });
}
// On a page of a character you already brought in, the button says "Update <name>" and updates that one.
function linkedChar(url) {
  const src = ninjaSource(url); if (!src) return null;
  return S.data.characters.find((c) => c.imported && c.imported.source && c.imported.source.url && c.imported.source.url.toLowerCase() === src.url.toLowerCase()) || null;
}
function importButton(k) {
  const box = document.getElementById('imp-' + k); if (!box) return;
  let url = ''; try { url = webOf(k) ? webOf(k).getURL() : ''; } catch (_) {}
  const c = linkedChar(url);
  box.innerHTML = c
    ? `<button class="btn small primary" data-act="web-import" data-s="${k}" title="Update ${esc(c.name)} with what this page shows now">${icon('refresh')} Update ${esc(c.name)}</button>`
    : `<button class="btn small primary" data-act="web-import" data-s="${k}" title="Bring this character's level, tree, gear and skills into the app">${icon('import')} Import this character</button>`;
}
function safeLoad(wv, url) { try { const p = wv.loadURL(url); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
function webOf(k) { return document.getElementById('wv-' + k); }
// Where a link goes, in words people know.
function siteName(url) {
  const h = String(url).replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  return ({ 'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'maxroll.gg': 'Maxroll', 'poe.ninja': 'poe.ninja', 'pobb.in': 'pobb.in (PoB)', 'pob.codes': 'pob.codes (PoB)', 'poebuilds.app': 'PoE Builds', 'poebuilds.cc': 'PoE Builds', 'app.solvedexile.com': 'Solved Exile', 'poe-vault.com': 'PoE Vault', 'metabot.gg': 'Metabot', 'mobalytics.gg': 'Mobalytics', 'poe2db.tw': 'poe2db', 'game8.co': 'Game8' })[h] || h;
}
// Every build gets a Mobalytics guide: its own page if it has one, otherwise the closest Mobalytics build
// (same skill and ascendancy, then same ascendancy, then same class).
const GUIDE_CACHE = new Map();
function guideFor(b) {
  if (!b) return null;
  if (b.url && /mobalytics\.gg\/poe-2\//.test(b.url)) return { url: b.url, note: 'this build\'s guide', own: true };
  const key = b.id + '|' + (S.builds.updated || '');
  if (GUIDE_CACHE.has(key)) return GUIDE_CACHE.get(key);
  const moba = allBuilds().filter((x) => x.url && /mobalytics\.gg\/poe-2\/(builds|profile)/.test(x.url));
  const low = (x) => String(x || '').toLowerCase();
  const pick = moba.find((x) => x.skill && low(x.skill) === low(b.skill) && x.asc === b.asc)
    || moba.find((x) => x.skill && low(x.skill) === low(b.skill))
    || moba.find((x) => x.asc && x.asc === b.asc)
    || moba.find((x) => (x.cls || ascClass(x.asc)) === (b.cls || ascClass(b.asc)));
  const g = pick ? { url: pick.url, note: pick.skill && low(pick.skill) === low(b.skill) ? `${pick.name} (same skill)` : `${pick.name} (same ${pick.asc === b.asc ? 'ascendancy' : 'class'})` } : { url: 'https://mobalytics.gg/poe-2/builds', note: 'all builds' };
  GUIDE_CACHE.set(key, g);
  return g;
}
function openSite(k, url) {
  const inApp = !!window.api && navigator.userAgent.includes('Electron');
  if (!inApp) { if (url) bridge.openExternal(url); return; }
  const fresh = !webOf(k);
  if (fresh && url) pendingUrl[k] = url;
  S.view = k; render();
  const wv = webOf(k);
  if (wv && url && !fresh) safeLoad(wv, url);
}

// ---------- modals ----------
function modal(html) {
  const root = $('#modal-root');
  if (root.dataset.kind === 'required') return;
  root.innerHTML = `<div class="overlay" data-act="close-modal-bg"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  root.dataset.kind = 'modal';
  const f = root.querySelector('input,select,textarea'); if (f) f.focus();
}
function closeModal() { const r = $('#modal-root'); if (r.dataset.kind !== 'required') { r.innerHTML = ''; r.dataset.kind = ''; } }
const classSelect = (v) => `<select class="select input" name="cls"><option value="">Not sure</option>${CLASSES.map((c) => `<option ${c === v ? 'selected' : ''}>${c}</option>`).join('')}</select>`;
function buildModal(pre = {}) {
  modal(`<h2 class="h1" style="font-size:22px">Save a build</h2>
    <form class="stack" style="gap:12px" data-form="build">
      <label class="field"><span>Name</span><input class="input" name="name" required value="${esc(pre.name || '')}" placeholder="e.g. Lightning Arrow Deadeye"></label>
      <div class="row" style="align-items:flex-start">
        <label class="field grow"><span>Class</span>${classSelect(pre.cls || cur().cls)}</label>
        <label class="field grow"><span>Ascendancy</span><input class="input" name="asc" value="${esc(pre.asc || '')}" placeholder="optional"></label>
      </div>
      <label class="field"><span>Link</span><input class="input" name="url" value="${esc(pre.url || '')}" placeholder="https://…"></label>
      <label class="field"><span>Tags (comma separated)</span><input class="input" name="tags" value="${esc(pre.tags || '')}" placeholder="Easy to start, Bossing, Budget"></label>
      <div class="row"><div class="grow"></div><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">${icon('bookmark')} Save build</button></div>
    </form>`);
}
function charModal(c) {
  modal(`<h2 class="h1" style="font-size:22px">${c ? 'Edit character' : 'Add character'}</h2>
    <form class="stack" style="gap:12px" data-form="char" data-id="${c ? c.id : ''}">
      <label class="field"><span>Name</span><input class="input" name="name" required value="${esc(c ? c.name : '')}" placeholder="e.g. Boss alt"></label>
      <div class="row" style="align-items:flex-start">
        <label class="field grow"><span>Class</span>${classSelect(c ? c.cls : '')}</label>
        <label class="field" style="width:120px"><span>Level</span><input class="input" name="level" type="number" min="1" max="100" value="${c ? c.level : 1}"></label>
      </div>
      <label class="field"><span>Ascendancy</span><select class="select input" name="asc"><option value="">Not yet</option>${CLASSES.map((k) => `<optgroup label="${k}">${ASC[k].map((a) => `<option ${c && c.asc === a ? 'selected' : ''}>${a}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="row"><div class="grow"></div><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">Save</button></div>
    </form>`);
}

// ---------- actions ----------
async function refresh() {
  keyCheck();
  if (S.refreshing) return;
  S.refreshing = true; S.updDismissed = false; renderTitle();
  try {
    const list = await bridge.fetchBuilds();
    setBuilds(list);
    const upd = await bridge.checkUpdate();
    const ic = cur(); if (ic.imported && ic.imported.source && ic.imported.source.url) await syncChar(ic, true);
    S.lastRefresh = Date.now();
    S.updState = upd || null;
    const b = list.source === 'offline' ? "Couldn't reach the online build list, showing the built-in one." : 'Builds are up to date.';
    const u = !upd ? '' : upd.status === 'available' ? ` Update v${upd.version} is ready, see the bar at the top.` : upd.status === 'error' ? ` Couldn't check for app updates: ${upd.message}` : ` You have the newest app (v${S.info.version}).`;
    toast(b + u, list.source === 'offline' || (upd && upd.status === 'error'));
  } catch (e) { toast('Refresh failed: ' + e.message, true); }
  S.refreshing = false; render();
}
function setBuilds(list) {
  S.builds = list || { builds: [] };
  const seen = new Set(S.data.seenBuildIds || []);
  const firstRun = !(S.data.seenBuildIds || []).length;
  (S.builds.builds || []).forEach((b) => { if (!firstRun && !seen.has(b.id)) S.newIds.add(b.id); });
  save({ seenBuildIds: [...new Set([...seen, ...(S.builds.builds || []).map((b) => b.id)])] });
}

async function loadReleases() {
  S.dev.busy = 'list'; render();
  try {
    if (S.info.hasToken && !S.dev.tokenInfo) S.dev.tokenInfo = await bridge.dev.checkToken();
    S.dev.releases = await bridge.dev.releases();
    S.dev.status = S.dev.releases.length ? null : 'No versions on GitHub yet.';
  } catch (e) { S.dev.status = e.message; toast(e.message, true); }
  S.dev.busy = ''; render();
}

// Build wheel: a random build from the list you're looking at, with a little spin.
function spinBuild() {
  const list = (S.lastBuildList || []).length ? S.lastBuildList : allBuilds();
  if (!list.length) { toast('No builds in this list.'); return; }
  const pick = list[Math.floor(Math.random() * list.length)], c = cur();
  const reel = Array.from({ length: 24 }, (_, i) => (i === 22 ? pick : list[Math.floor(Math.random() * list.length)]));
  modal(`<h2 class="h1" style="font-size:22px">${icon('wheel')} Build wheel</h2>
    <div class="wheel-win"><div class="wheel-reel" id="wheel-reel">${reel.map((b) => `<div class="wheel-item"><b>${esc(b.name)}</b><span class="muted">${esc(b.asc)} · ${esc(b.cat || '')}</span></div>`).join('')}</div></div>
    <div id="wheel-res" class="stack" style="opacity:0;transition:opacity .4s"><p style="margin:0">${esc(pick.desc || '')}</p>
      <div class="row"><span class="pill">${esc(pick.cls)}</span>${pick.tier ? `<span class="pill">${esc(pick.tier)}-tier</span>` : ''}<span class="pill">${esc(pick.skill || pick.cat || '')}</span><div class="grow"></div>
        <button class="btn ghost" data-act="spin-build">${icon('refresh')} Spin again</button>
        ${pick.url ? `<button class="btn" data-act="open-url" data-u="${esc(pick.url)}">${icon('ext')} Guide</button>` : ''}
        <button class="btn primary" data-act="use-build" data-id="${esc(pick.id)}">Use for ${esc(c.name)}</button></div></div>`);
  requestAnimationFrame(() => {
    const r = document.getElementById('wheel-reel'); if (!r) return;
    r.style.transform = 'translateY(0)';
    requestAnimationFrame(() => { r.style.transition = 'transform 2.2s cubic-bezier(.12,.8,.18,1)'; r.style.transform = `translateY(-${22 * 64}px)`; });
    setTimeout(() => { const x = document.getElementById('wheel-res'); if (x) x.style.opacity = 1; }, 2200);
  });
}

const ACTIONS = {
  go: (el) => { S.view = el.dataset.v; S.charMenu = false; if (S.view === 'progress') S.band = bandFor(cur().level); render(); if (S.view === 'dev' && !S.dev.releases.length && S.info.hasToken) loadReleases(); },
  'char-menu': () => { S.charMenu = !S.charMenu; renderTitle(); },
  'pick-char': (el) => { S.charMenu = false; saveSettings({ activeChar: el.dataset.id }); S.band = bandFor(cur().level); render(); },
  'new-char': () => { S.charMenu = false; renderTitle(); charModal(null); },
  'edit-char': (el) => charModal(S.data.characters.find((c) => c.id === el.dataset.id)),
  'del-char': (el) => {
    const c = S.data.characters.find((x) => x.id === el.dataset.id);
    if (!c || !confirm(`Delete ${c.name} and its progress? This can't be undone.`)) return;
    const rest = S.data.characters.filter((x) => x.id !== c.id);
    save({ characters: rest }); if (S.data.settings.activeChar === c.id) saveSettings({ activeChar: rest[0].id }); render();
  },
  refresh,
  cls: (el) => { S.cls = el.dataset.c; S.asc = ''; S.buildLimit = 48; render(); },
  asc: (el) => { S.asc = el.dataset.a; S.buildLimit = 48; render(); },
  cat: (el) => { S.cat = el.dataset.k; S.buildLimit = 48; render(); },
  band: (el) => { S.band = +el.dataset.i; render(); },
  'add-build': () => buildModal(),
  'open-build': (el) => {
    const b = findBuild(el.dataset.id), g = b && guideFor(b); if (!g) return toast('No Mobalytics guide found for this build.', true);
    openSite('mob', g.url);
    toast(`Opening Mobalytics: ${g.note}`);
  },
  'open-build-src': (el) => {
    const b = findBuild(el.dataset.id); if (!b || !b.url) return toast('This build has no link.', true);
    toast(`Opening ${siteName(b.url)}: ${b.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70)}`);
    if (/poe\.ninja/.test(b.url)) openSite('ninja', b.url); else if (/poe2db\.tw/.test(b.url)) openSite('db', b.url); else bridge.openExternal(b.url);
  },
  'use-build': (el) => {
    const b = findBuild(el.dataset.id);
    const bc = b.cls || ascClass(b.asc);
    saveChar({ buildId: b.id, ...(bc && !cur().cls ? { cls: bc } : {}), ...(b.asc && ASC[bc] && ASC[bc].includes(b.asc) && !cur().asc ? { asc: b.asc } : {}) });
    toast(`${cur().name} now uses ${b.name}.`); render();
  },
  'del-build': (el) => { save({ savedBuilds: S.data.savedBuilds.filter((b) => b.id !== el.dataset.id) }); render(); },
  lvl: (el) => { saveChar({ level: Math.min(100, Math.max(1, cur().level + +el.dataset.d)) }); render(); },
  'del-step': (el, e) => { e.preventDefault(); saveChar({ tree: cur().tree.filter((_, i) => i !== +el.dataset.i) }); render(); },
  'del-gear': (el, e) => { e.preventDefault(); saveChar({ gear: cur().gear.filter((_, i) => i !== +el.dataset.i) }); render(); },
  theme: (el) => { saveSettings({ theme: el.dataset.t }); render(); },
  accent: (el) => { saveSettings({ accent: el.dataset.a }); render(); },
  install: async () => {
    S.updProgress = 0; render();
    try { await bridge.installUpdate(); } catch (e) { S.updProgress = null; toast(e.message, true); render(); }
  },
  dismiss: () => { S.updDismissed = true; render(); },
  'show-update': () => { S.updDismissed = false; render(); },
  notes: () => modal(`<h2 class="h1" style="font-size:22px">What's new in v${esc(S.update.version)}</h2><pre class="input" style="white-space:pre-wrap;margin:0;padding:12px">${esc(S.update.notes || 'No patch notes.')}</pre><div class="row"><div class="grow"></div><button class="btn primary" data-act="close-modal">Close</button></div>`),
  'close-modal': () => closeModal(),
  'close-modal-bg': (el, e) => { if (e.target === el) closeModal(); },
  'web-back': (el) => { const w = webOf(el.dataset.s); if (w && w.canGoBack()) w.goBack(); },
  'web-fwd': (el) => { const w = webOf(el.dataset.s); if (w && w.canGoForward()) w.goForward(); },
  'web-reload': (el) => { const w = webOf(el.dataset.s); if (w) w.reload(); },
  'web-go': (el) => { const w = webOf(el.dataset.s); if (w) safeLoad(w, el.dataset.u); },
  'web-ext': (el) => { const w = webOf(el.dataset.s); let u = SITES[el.dataset.s].home; try { if (w) u = w.getURL(); } catch (_) {} bridge.openExternal(u); },
  'web-save': (el) => {
    const w = webOf(el.dataset.s);
    const title = w ? w.getTitle().replace(/\s*[-|–]\s*(Mobalytics|poe\.ninja).*$/i, '') : '';
    buildModal({ name: title, url: w ? w.getURL() : '' });
  },
  'tree-mode': (el) => { S.treeMode = el.dataset.m; if (T.view) T.view.setMode(S.treeMode); refreshTreeSide(); },
  'tree-zoom': (el) => T.view && T.view.zoom(+el.dataset.f),
  'tree-home': () => T.view && T.view.centerOn(T.view.cls.start, 0.16),
  'tree-asc-go': () => T.view && T.view.fitAscendancy(),
  'tree-go': (el) => T.view && T.view.centerOn(+el.dataset.id, Math.max(T.view.s, 0.35)),
  'tree-next': () => { if (T.view) T.view.nextMatch(); },
  'tree-clear': (el) => {
    const w = el.dataset.w;
    if (!T.view || !confirm(w === 'planned' ? 'Clear your whole plan for this character?' : 'Clear all taken points for this character?')) return;
    T.view.clear(w);
  },
  'copy-char': () => copyCharInfo(),
  'web-import': (el) => importFromSite(el.dataset.s),
  'import-open': () => importModal({}),
  'paste-code': async () => { const t = await bridge.readClipboard(); const ta = document.querySelector('[data-form="import"] textarea'); if (ta) ta.value = (t || '').trim(); if (!t) toast('The clipboard is empty.', true); },
  'sync-char': (el) => syncChar(S.data.characters.find((c) => c.id === el.dataset.id)),
  'zoom-reset': () => { saveSettings({ zoom: 1 }); bridge.setZoom && bridge.setZoom(1); render(); },
  'overlay-key': () => { S.recKey = !S.recKey; render(); },
  'larry-refresh': () => larryRefresh(),
  'copy-pob': async () => {
    const c = cur();
    if (!c.pobCode) { toast(`${c.name} has no Path of Building code yet. Import the character from poe.ninja first (poe.ninja tab → Import this character).`, true); return; }
    await bridge.copyText(c.pobCode); toast(`Copied ${c.name}'s Path of Building code. Paste it into this site's PoB / build import.`);
  },
  'larry-clear': () => { L.chat = []; larrySave(); render(); },
  'larry-ask': (el) => larrySend(el.dataset.q),
  'open-url': (el) => { const u = el.dataset.u; if (/^https:\/\//.test(u)) { if (/poe2db\.tw/.test(u)) openSite('db', u); else bridge.openExternal(u); } },
  'style': (el) => { S.style = el.dataset.s; S.buildLimit = 48; render(); },
  'more-builds': () => { S.buildLimit = (S.buildLimit || 48) + 48; render(); },
  'world-tab': (el) => { AT.mode = el.dataset.k === 'atlas' ? 'atlas' : +el.dataset.k; if (WD.view) WD.view.sel = null; render(); },
  'zone-toggle': (el) => { const id = el.dataset.id, d = new Set(zonesDone()); d.has(id) ? d.delete(id) : d.add(id); saveChar({ zones: [...d] }); if (WD.view) WD.view.setDone([...d]); refreshAtlasSide(); },
  'zone-go': (el) => { if (!WD.view) return; const z = WD.view.byId.get(el.dataset.id); if (z) { WD.view.sel = z; WD.view.dirty = true; refreshAtlasSide(); } },
  'gear-sel': (el) => { S.gearSel = el.dataset.s; render(); },
  'trade-item': () => {
    const c = cur(), eq = c.equip || [], js = String(S.gearSel || '').startsWith('J') && (c.jewels || {})[String(S.gearSel).slice(1)];
    const it = js || eq.find((x) => x.slot === S.gearSel) || eq.find((x) => x.slot === 'Weapon 1') || eq[0]; if (!it) return;
    const base = (ITEMS.data && baseOf(it)[0]) || it.base;
    const q = { query: { status: { option: 'online' } }, sort: { price: 'asc' } };
    if (it.rarity === 'UNIQUE') { q.query.name = it.name; if (it.base) q.query.type = it.base; }
    else { q.query.type = base; q.query.filters = { type_filters: { filters: { rarity: { option: 'nonunique' } } } }; }
    const league = (S.data.settings.tradeLeague || String(S.builds.league || '').replace(/\s*\(.*\)\s*$/, '') || 'Standard').trim();
    bridge.openExternal(`https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify(q))}`);
    toast(`Opened the trade site for ${it.rarity === 'UNIQUE' ? it.name : q.query.type} in ${league}. Change the league in Settings.`);
  },
  'spin-build': () => spinBuild(),
  'tree-opt': (el) => { T.optDone && T.optDone(+el.dataset.i); T.optDone = null; },
  'atlas-match': () => { AT.match = !AT.match; refreshAtlasSide(); },
  'atlas-edit': () => { AT.editing = !AT.editing; AT.view && AT.view.setEditing(AT.editing); refreshAtlasSide(); },
  'atlas-bg': async () => {
    try {
      const src = await bridge.atlasBg.pick(cur().id); if (!src) return;
      AT.bgSrc = src; AT.bgFor = cur().id; AT.view.setBackdrop({ ...(atlasOf().bg || {}), src }); AT.editing = true; AT.view.setEditing(true); refreshAtlasSide();
      toast('Screenshot added. Now drag places onto where they are in your game.');
    } catch (e) { toast(e.message, true); }
  },
  'atlas-bg-clear': async () => { await bridge.atlasBg.clear(cur().id); AT.bgSrc = null; saveAtlas({ bg: null }); AT.view.setBackdrop(null); refreshAtlasSide(); },
  'atlas-reset': () => {
    modal(`<h2 class="h1" style="font-size:22px">Reset positions?</h2><p class="muted">Every place goes back to its starting spot. Your completed places stay completed.</p>
      <div class="row"><div class="grow"></div><button class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary" data-act="atlas-reset-yes">Reset</button></div>`);
  },
  'atlas-reset-yes': () => { saveAtlas({ pos: {} }); AT.view.setPositions({}); closeModal(); refreshAtlasSide(); },
  'atlas-filter': (el) => { AT.filter = el.dataset.f; if (AT.view) AT.view.setFilter(AT.filter); refreshAtlasSide(); },
  'atlas-toggle': (el) => {
    const id = el.dataset.id, d = new Set(atlasDone());
    d.has(id) ? d.delete(id) : d.add(id);
    saveChar({ atlas: { ...(cur().atlas || {}), done: [...d] } }); AT.view.setDone([...d]); refreshAtlasSide();
  },
  'atlas-pts': (el) => { const a = cur().atlas || {}; saveChar({ atlas: { ...a, points: Math.min(75, Math.max(0, (a.points || 0) + +el.dataset.d)) } }); refreshAtlasSide(); },
  'gpt-in': async () => {
    A.signingIn = true; A.err = ''; render();
    try { A.gpt = await bridge.ai.gptSignIn(); delete A.models.chatgpt; A.tried.chatgpt = false; toast(A.gpt.planUsage ? 'Signed in with ChatGPT.' : 'Signed in, but plan use was not allowed.', !A.gpt.planUsage); }
    catch (e) { A.err = e.message; toast(e.message, true); }
    A.signingIn = false; render(); aiLoadModels(true);
  },
  'gpt-out': async () => {
    if (!confirm('Sign out of ChatGPT in POE2 Companion?')) return;
    A.gpt = await bridge.ai.gptSignOut(); delete A.models.chatgpt; if (aiSet().provider === 'chatgpt') saveAI({ model: '' }); render();
  },
  'ai-setup': () => { A.setupOpen = !(A.setupOpen == null ? !aiReady() : A.setupOpen); render(); },
  'ai-clear': () => { A.chat = []; render(); },
  'ai-ask': (el) => aiSend(el.dataset.q),
  'ai-stop': () => { if (A.busy) bridge.ai.stop(A.busy); },
  'ai-provider': (el) => { saveAI({ provider: el.dataset.p, model: '' }); A.err = ''; render(); aiLoadModels(false); },
  'ai-keysite': (el, e) => { e.preventDefault(); const i = AI_INFO[aiSet().provider]; if (i.keyUrl) bridge.openExternal(i.keyUrl); },
  'ai-models': () => aiLoadModels(true),
  'ai-delkey': async () => {
    const p = aiSet().provider;
    if (!confirm(`Remove your ${AI_INFO[p].name} key from this PC?`)) return;
    A.saved = await bridge.ai.setKey(p, ''); delete A.models[p]; saveAI({ model: '' }); render();
  },
  'dev-load': loadReleases,
  'dev-folder': () => bridge.dev.openFolder(),
  'dev-sel': (el) => { const r = S.dev.releases.find((x) => x.id === +el.dataset.id); S.dev.sel = r.id; S.dev.required = r.required; S.dev.notes = r.notes; render(); },
  'dev-req': (el) => { S.dev.required = el.dataset.r === '1'; render(); },
  'dev-test': async (el) => {
    const r = S.dev.releases.find((x) => x.id === +el.dataset.id); S.dev.busy = 'test' + r.id; render();
    try { const f = await bridge.dev.test(r); toast('Installer opened: ' + f.split(/[\\/]/).pop()); } catch (e) { toast(e.message, true); }
    S.dev.busy = ''; render();
  },
  'dev-push': async () => {
    const r = S.dev.releases.find((x) => x.id === S.dev.sel);
    if (!confirm(`Send v${r.version} to everyone as ${S.dev.required ? 'REQUIRED' : 'optional'}?`)) return;
    S.dev.busy = 'push'; render();
    try { await bridge.dev.publish({ id: r.id, version: r.version, required: S.dev.required, notes: S.dev.notes }); toast(`v${r.version} is live for everyone.`); await loadReleases(); }
    catch (e) { toast(e.message, true); }
    S.dev.busy = ''; render();
  },
  'dev-rollback': async () => {
    const r = S.dev.releases.find((x) => x.id === S.dev.sel);
    if (!confirm(`Roll everyone back to v${r.version}? Newer live versions will be hidden.`)) return;
    S.dev.busy = 'rb'; render();
    try { S.dev.releases = await bridge.dev.rollback(r); toast(`Everyone goes back to v${r.version} on their next check.`); } catch (e) { toast(e.message, true); }
    S.dev.busy = ''; render();
  }
};

Object.assign(ACTIONS, TOOL_ACTIONS, EXTRA_ACTIONS);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) { if (S.charMenu && !e.target.closest('.menu')) { S.charMenu = false; renderTitle(); } return; }
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'tree-q' && T.view) { T.view.nextMatch(); return; }
  if (e.key === 'Enter' && !e.shiftKey && (e.target.id === 'ai-q' || e.target.id === 'larry-q')) { e.preventDefault(); e.target.form.requestSubmit(); return; }
  if (e.key === 'Escape') { closeModal(); if (S.charMenu) { S.charMenu = false; renderTitle(); } }
});
// Hovering an item shows its tooltip next to it, like in the game.
document.addEventListener('mouseover', (e) => {
  const tip = document.getElementById('gear-tip'); if (!tip) return;
  const b = e.target.closest && e.target.closest('.slot[data-s]');
  const key = b && b.dataset.s;
  const it = key && (key.startsWith('J') ? (cur().jewels || {})[key.slice(1)] : (cur().equip || []).find((x) => x.slot === key));
  if (!it) { tip.hidden = true; return; }
  tip.innerHTML = itemCard(it, true); tip.hidden = false;
  const box = b.getBoundingClientRect(), host = tip.offsetParent.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let left = box.right - host.left + 10; if (box.right + tw + 20 > window.innerWidth) left = box.left - host.left - tw - 10;
  let top = box.top - host.top; if (box.top + th > window.innerHeight - 10) top = Math.max(0, window.innerHeight - 10 - th - host.top);
  tip.style.left = Math.max(0, left) + 'px'; tip.style.top = top + 'px';
});
async function applyOverlay() {
  if (!bridge.overlay) return;
  const o = S.data.settings.overlay || {};
  await new Promise((res) => setTimeout(res, 200)); // let the setting save first
  const r = await bridge.overlay.apply();
  S.overlayMsg = !o.enabled ? null : r && r.ok ? { ok: true, text: `Press ${o.key} anywhere to show or hide the app. Closing the window keeps it in the tray while this is on.` } : { ok: false, text: `${o.key} could not be used, another app may already use it. Try a different key.` };
  if (S.view === 'settings') render();
}
// After an update, show what was added (once per new version).
async function whatsNew() {
  const v = S.info.version, seen = S.data.settings.seenVersion;
  if (seen === v || !bridge.patchNotes) { if (!seen) saveSettings({ seenVersion: v }); return; }
  saveSettings({ seenVersion: v });
  if (!seen) return; // first install: nothing to compare
  const text = await bridge.patchNotes();
  // take every version section newer than the one they had
  const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
  const parts = text.split(/^# /m).filter(Boolean).map((p) => { const m = p.match(/v(\d+\.\d+\.\d+)/); return m ? { v: m[1], body: p.slice(p.indexOf('\n') + 1).trim() } : null; }).filter(Boolean);
  const fresh = parts.filter((p) => cmp(p.v, seen) > 0 && cmp(p.v, v) <= 0);
  if (!fresh.length) return;
  modal(`<h2 class="h1" style="font-size:24px">${icon('star')} What's new in v${esc(v)}</h2>
    <p class="muted" style="margin:0 0 8px">You updated from v${esc(seen)}. Here is what was added:</p>
    <div class="whatsnew">${fresh.map((p) => `<h3>v${esc(p.v)}</h3>${md(p.body)}`).join('')}</div>
    <div class="row" style="margin-top:14px"><div class="grow"></div><button class="btn primary" data-act="close-modal">Got it</button></div>`);
}
// Record a hotkey: the next key press with a modifier becomes the overlay key.
document.addEventListener('keydown', (e) => {
  if (!S.recKey && S.overlay && e.key === 'Escape' && !document.querySelector('.modal')) { bridge.overlay.hide(); return; }
  if (!S.recKey) return;
  e.preventDefault(); e.stopPropagation();
  if (e.key === 'Escape') { S.recKey = false; render(); return; }
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
  const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean);
  const keyName = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : /^F\d+$/.test(e.key) ? e.key : { Backquote: '`', Space: 'Space', Tab: 'Tab', Home: 'Home', End: 'End', Insert: 'Insert', PageUp: 'PageUp', PageDown: 'PageDown' }[e.code];
  if (!keyName || (!mods.length && !/^F\d+$/.test(keyName))) { toast('Use a modifier like Alt or Ctrl with a letter, or an F key.', true); return; }
  const key = [...mods, keyName].join('+');
  S.recKey = false;
  saveSettings({ overlay: { opacity: 0.95, ...(S.data.settings.overlay || {}), key, enabled: true } });
  applyOverlay();
}, true);
document.addEventListener('input', (e) => {
  if (toolsInput(e) || extrasInput(e)) return;
  if (e.target.dataset && e.target.dataset.zoom != null) {
    const f = +e.target.value; const v = document.getElementById('zoom-val'); if (v) v.textContent = Math.round(f * 100) + '%';
    clearTimeout(S.zoomT); S.zoomT = setTimeout(() => { saveSettings({ zoom: f }); bridge.setZoom && bridge.setZoom(f); }, 250);
    return;
  }
  if (e.target.dataset && e.target.dataset.overlayOpacity != null) {
    const f = +e.target.value; const v = document.getElementById('ov-val'); if (v) v.textContent = Math.round(f * 100) + '%';
    clearTimeout(S.ovT); S.ovT = setTimeout(() => { saveSettings({ overlay: { key: 'Alt+Q', ...(S.data.settings.overlay || {}), opacity: f } }); applyOverlay(); }, 250);
    return;
  }
  const bk = e.target.dataset && e.target.dataset.atlasBg;
  if (bk && AT.view && AT.view.bgOpts) {
    AT.view.bgOpts[bk] = +e.target.value; AT.view.dirty = true;
    clearTimeout(AT.bgSave); AT.bgSave = setTimeout(() => saveAtlas({ bg: { ...(atlasOf().bg || {}), [bk]: +e.target.value } }), 300);
    return;
  }
  if (e.target.id === 'q') {
    S.q = e.target.value; const pos = e.target.selectionStart; render();
    const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos);
  }
  if (e.target.dataset.chg === 'dev-notes') S.dev.notes = e.target.value;
  if (e.target.id === 'atlas-q' && AT.view) {
    AT.q = e.target.value; AT.count = AT.view.setSearch(AT.q);
    const pos = e.target.selectionStart; refreshAtlasSide();
    const q = $('#atlas-q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); }
  }
  if (e.target.id === 'tree-q' && T.view) {
    S.treeQ = e.target.value; S.treeCount = T.view.setSearch(S.treeQ);
    const pos = e.target.selectionStart; refreshTreeSide();
    const q = $('#tree-q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', (e) => {
  if (toolsInput(e) || extrasInput(e)) return;
  const t = e.target, k = t.dataset.chg, c = S.data && cur();
  if (!k) return;
  if (k === 'atlas-mine') { saveAtlas({ onlyMine: t.checked }); AT.view && AT.view.setOnlyMine(t.checked); refreshAtlasSide(); return; }
  if (k === 'trade-league') { saveSettings({ tradeLeague: t.value.trim() }); toast('Trade league saved.'); return; }
  if (k === 'act') { saveChar({ acts: { ...(c.acts || {}), [t.dataset.i]: t.checked } }); render(); }
  if (k === 'step') { saveChar({ tree: c.tree.map((s, i) => (i === +t.dataset.i ? { ...s, done: t.checked } : s)) }); render(); }
  if (k === 'gear') { saveChar({ gear: c.gear.map((g, i) => (i === +t.dataset.i ? { ...g, done: t.checked } : g)) }); render(); }
  if (k === 'notes') saveChar({ notes: t.value });
  if (k === 'overlay-on') { saveSettings({ overlay: { key: 'Alt+Q', opacity: 0.95, ...(S.data.settings.overlay || {}), enabled: t.checked } }); applyOverlay(); return; }
  if (k === 'tray') { saveSettings({ tray: t.checked }); toast(t.checked ? 'Background mode on.' : 'Background mode off.'); }
  if (k === 'accent') { saveSettings({ accent: t.value }); render(); }
  if (k === 'tree-asc') { saveChar({ asc: t.value }); render(); }
  if (k === 'ai-model') { saveAI({ model: t.value }); render(); }
  if (k === 'ai-ctx') saveAI({ useContext: t.checked });
  if (k === 'ai-base') { saveAI({ baseUrl: t.value.trim() }); delete A.models.custom; aiLoadModels(true); }
});
document.addEventListener('submit', async (e) => {
  const f = e.target, kind = f.dataset.form; if (!kind) return;
  e.preventDefault();
  if (toolsSubmit(kind, f) || extrasSubmit(kind, f)) return;
  if (kind === 'atlas-place') { const nm = String(new FormData(f).get('n') || '').trim().toLowerCase(); const a = ((AT.data && AT.data.areas) || []).find((x) => x.name.toLowerCase() === nm) || ((AT.data && AT.data.areas) || []).find((x) => x.name.toLowerCase().includes(nm)); if (!a) { toast('No place with that name.', true); return; } AT.placing = a.id; AT.view && AT.view.setPlacing(a.id); refreshAtlasSide(); toast(`Now click where ${a.name} is on your screenshot.`); return; }
  const v = Object.fromEntries(new FormData(f).entries());
  const c = cur();
  if (kind === 'step') { saveChar({ tree: [...(c.tree || []), { lv: Math.min(100, Math.max(1, +v.lv || 1)), text: v.text.trim(), done: false }] }); render(); }
  if (kind === 'gear') { saveChar({ gear: [...(c.gear || []), { text: v.text.trim(), done: false }] }); render(); }
  if (kind === 'build') {
    if (v.url && !/^https:\/\//.test(v.url)) return toast('Links must start with https://', true);
    const b = { id: 'mine-' + uid(), name: v.name.trim(), cls: v.cls, asc: v.asc.trim(), url: v.url.trim(), tags: v.tags.split(',').map((x) => x.trim()).filter(Boolean), added: new Date().toISOString().slice(0, 10) };
    save({ savedBuilds: [...(S.data.savedBuilds || []), b] }); closeModal(); S.view = 'builds'; S.cat = 'mine'; render(); toast('Build saved.');
  }
  if (kind === 'char') {
    const id = f.dataset.id;
    const fields = { name: v.name.trim(), cls: v.asc ? ascClass(v.asc) : v.cls, asc: v.asc || '', level: Math.min(100, Math.max(1, +v.level || 1)) };
    if (id) save({ characters: S.data.characters.map((x) => (x.id === id ? { ...x, ...fields } : x)) });
    else { const n = { id: uid(), buildId: null, acts: {}, tree: [], gear: [], notes: '', ...fields }; save({ characters: [...S.data.characters, n] }); saveSettings({ activeChar: n.id }); }
    closeModal(); render();
  }
  if (kind === 'import') {
    const src = f.dataset.src ? JSON.parse(f.dataset.src) : null;
    const target = v.target === 'new' ? null : v.target;
    try {
      const r = await importCode(v.code, { targetId: target, name: v.name.trim(), source: target ? (S.data.characters.find((c) => c.id === target).imported || {}).source || src : src });
      closeModal(); toast(`Imported: level ${r.parsed.level} ${r.parsed.asc || r.parsed.cls}, ${r.parsed.taken.length} passives, ${r.parsed.gear.length} items.`); S.view = 'gear'; render();
    } catch (e2) { toast('Import failed: ' + e2.message, true); }
    return;
  }
  if (kind === 'larry') { const q = f.querySelector('textarea').value; f.querySelector('textarea').value = ''; larrySend(q); return; }
  if (kind === 'ai') { const ta = f.querySelector('textarea'); const q = ta.value; ta.value = ''; aiSend(q); return; }
  if (kind === 'ai-key') {
    const p = aiSet().provider;
    if (!v.key.trim() && p !== 'custom') return toast('Paste your key first.', true);
    try { A.saved = await bridge.ai.setKey(p, v.key.trim()); delete A.models[p]; toast('Key saved on this PC.'); aiLoadModels(true); }
    catch (e2) { toast('Key not saved: ' + e2.message, true); }
    return;
  }
  if (kind === 'token') {
    try { S.dev.tokenInfo = await bridge.dev.saveToken(v.token); S.info.hasToken = true; toast('GitHub key saved.'); loadReleases(); }
    catch (e2) { toast('Key not saved: ' + e2.message, true); }
  }
});

// ---------- helpers ----------
function bandFor(lv) { const i = BANDS.findIndex(([, lo, hi]) => lv >= lo && lv <= hi); return i < 0 ? 0 : i; }
function firstLine(s) { return String(s || '').split('\n').map((x) => x.replace(/^[-*\s]+/, '')).find(Boolean) || ''; }
function timeAgo(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 2880 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }
setInterval(() => { if (S.data && S.lastRefresh) renderTitle(); }, 60000);

// Fonts are bundled with the app (renderer/fonts), so they work offline.
function loadFonts() {}

// ---------- start ----------
(async function start() {
  S.info = await bridge.info();
  S.data = await bridge.getStore();
  buildSites();
  bridge.onUpdateAvailable((u) => { S.update = u; S.updDismissed = false; render(); });
  bridge.onUpdateNone(() => { S.update = null; render(); });
  bridge.onUpdateProgress((p) => { S.updProgress = p; renderBanner(); });
  bridge.onUpdateReady(() => { S.updProgress = 100; renderBanner(); });
  bridge.onUpdateError((m) => { if (S.updProgress != null) { S.updProgress = null; toast('Update failed: ' + m, true); render(); } });
  bridge.onBuildsUpdated((list) => { setBuilds(list); render(); });
  if (bridge.onSmokeView) bridge.onSmokeView((v) => { if (smokeExtras(v)) return; if (v.startsWith('world:')) { S.view = 'atlas'; AT.mode = +v.slice(6); render(); return; } if (v.startsWith('ask:')) { S.view = 'larry'; render(); larrySend(v.slice(4)); return; } S.view = v; render(); });
  if (bridge.onTimerKey) { bridge.onTimerKey((k) => timerAct(k)); applyTimerKeys(); }
  if (!['builds','tree','gear','atlas','progress','chars','settings','dev','ai','larry','craft','regex','timer','notes','leveling','buildcheck','items','tracker'].includes(S.view) && !SITES[S.view]) S.view = 'builds';
  if (bridge.overlay) bridge.overlay.onState((on) => { S.overlay = on; document.body.classList.toggle('overlay-mode', on); });
  try { A.saved = await bridge.ai.saved(); A.gpt = await bridge.ai.gptStatus(); } catch (_) {}
  bridge.ai.onChunk(({ id, text }) => {
    if (id !== A.busy) return;
    const m = A.chat[A.chat.length - 1]; m.content += text;
    const el = document.getElementById('msg-' + (A.chat.length - 1));
    if (el) { el.innerHTML = md(m.content); const box = document.getElementById('ai-msgs'); if (box) box.scrollTop = box.scrollHeight; }
  });
  extrasIcons(); extrasStart();
  render();
  S.started = true;
  if (bridge.ready) bridge.ready(Math.round(performance.now() - BOOT_T));
  loadFonts();
  try { setBuilds(await bridge.fetchBuilds()); S.lastRefresh = Date.now(); } catch (_) {}
  whatsNew();
  saveSettings({ lastVisit: Date.now() });
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('view')) S.view = h.get('view');
  if (h.get('theme')) S.data.settings.theme = h.get('theme');
  render();
})();

// ---------- pretend api for previewing in a normal browser ----------
function makeMockApi() {
  const noop = () => () => {};
  let store = {
    settings: { theme: 'ember', accent: '', tray: false, lastVisit: 0, activeChar: 'main' },
    characters: [
      { id: 'main', name: 'Main', cls: 'Ranger', asc: 'Deadeye', passives: {"taken":[19104,29582,35987,48401,15507,1140,13828],"planned":[34233,32545,61196,56045,24647,5702,13411,34136,29479,24825,16460,28992,43923]}, buildId: 'm05-deadeye', level: 42, acts: { 0: true, 1: true, 2: true }, tree: [{ lv: 33, text: 'Projectile damage notable', done: true }, { lv: 36, text: 'Lightning damage cluster', done: true }, { lv: 40, text: 'Evasion and dodge wheel', done: false }, { lv: 44, text: 'Attack speed notable', done: false }], gear: [{ text: 'Lightning Arrow gem', done: true }, { text: 'Bow with attack speed', done: false }, { text: 'Resistances capped', done: false }], equip: [{"slot": "Weapon 1", "rarity": "UNIQUE", "name": "Hiltless", "base": "Arced Blade", "quality": 20, "sockets": 2, "runes": ["Iron Rune", "Desert Rune"], "itemLevel": 34, "levelReq": 50, "corrupted": false, "enchants": [{"text": "Bonded: 10% increased maximum Life", "rune": true, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "implicits": [{"text": "Leeches 16% of Physical Damage as Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "mods": [{"text": "109% increased Physical Damage", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "11% increased Attack Speed", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "You are Blood-Soaked", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "Attacks that consume Blood-Soaked deal 3 to 6 Added Physical Damage per 10 Blood Loss on you", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "Take Physical Damage equal to 8% of your maximum Life when you use an Attack", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "Physical damage taken this way causes Blood Loss", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Helmet", "rarity": "RARE", "name": "Gale Visor", "base": "Advanced Leather Hood", "quality": 0, "sockets": 1, "runes": [""], "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [], "mods": [{"text": "+68 to maximum Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+31% to Cold Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+120 to Evasion Rating", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Body Armour", "rarity": "UNIQUE", "name": "The Rainbowstride", "base": "Advanced Leather Vest", "quality": 0, "itemLevel": 60, "corrupted": true, "enchants": [], "implicits": [], "mods": [{"text": "+40% to all Elemental Resistances", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "25% increased Movement Speed", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+215 to Evasion Rating", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Gloves", "rarity": "RARE", "name": "Viper Grip", "base": "Suede Bracers", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [], "mods": [{"text": "+42 to maximum Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "Adds 2 to 31 Lightning Damage to Attacks", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+24% to Fire Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Boots", "rarity": "RARE", "name": "Dusk Stride", "base": "Lizardscale Boots", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [], "mods": [{"text": "30% increased Movement Speed", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+55 to maximum Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+28% to Lightning Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Belt", "rarity": "RARE", "name": "Hate Cord", "base": "Heavy Belt", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [{"text": "+28 to Strength", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "mods": [{"text": "+71 to maximum Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+36% to Fire Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Amulet", "rarity": "RARE", "name": "Rune Locket", "base": "Jade Amulet", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [{"text": "+21 to Dexterity", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "mods": [{"text": "+1 to Level of all Projectile Skills", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+44 to maximum Life", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Ring 1", "rarity": "RARE", "name": "Glyph Coil", "base": "Sapphire Ring", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [{"text": "+20% to Cold Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "mods": [{"text": "+38% to Lightning Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "+12 to Dexterity", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Ring 2", "rarity": "MAGIC", "name": "Ring of the Cobra", "base": "Ruby Ring", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [{"text": "+20% to Fire Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}], "mods": [{"text": "+16% to Chaos Resistance", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Flask 1", "rarity": "MAGIC", "name": "Potent Ultimate Life Flask of the Sylvan", "base": "Potent Ultimate Life Flask of the Sylvan", "quality": 20, "itemLevel": 71, "levelReq": 0, "corrupted": false, "enchants": [], "implicits": [], "mods": [{"text": "Gains 0.25 Charges per Second", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}, {"text": "75% increased Amount Recovered", "rune": false, "enchant": false, "crafted": false, "fractured": false, "desecrated": false}]}, {"slot": "Flask 2", "rarity": "NORMAL", "name": "Medium Mana Flask", "base": "Medium Mana Flask", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [], "mods": []}, {"slot": "Charm 1", "rarity": "MAGIC", "name": "Thawing Charm", "base": "Thawing Charm", "quality": 0, "itemLevel": 60, "corrupted": false, "enchants": [], "implicits": [], "mods": []}], skills: [{"enabled": true, "slot": "", "label": "", "gems": [{"name": "Lightning Arrow", "level": 17, "quality": 10, "support": false}, {"name": "Fork", "level": 1, "quality": 0, "support": true}, {"name": "Lightning Infusion", "level": 1, "quality": 0, "support": true}, {"name": "Martial Tempo", "level": 1, "quality": 0, "support": true}]}, {"enabled": true, "slot": "", "label": "", "gems": [{"name": "Lightning Rod", "level": 15, "quality": 0, "support": false}, {"name": "Magnified Area", "level": 1, "quality": 0, "support": true}]}], stats: {"Str": 68, "Dex": 212, "Int": 41, "Spirit": 100, "Life": 1240, "EnergyShield": 0, "Mana": 310, "Armour": 0, "Evasion": 3820, "TotalEHP": 4900, "FireResist": 75, "ColdResist": 62, "LightningResist": 75, "ChaosResist": -4}, imported: { at: new Date(Date.now() - 3 * 3600e3).toISOString(), source: { site: 'poe.ninja', league: 'Conquerors of Wraeclast', name: 'Main', url: 'https://poe.ninja/poe2/profile/demo-0000/conquerorsofwraeclast/character/Main' } }, jewels: { 26725: { slot: 'Jewel', rarity: 'RARE', name: 'Grim Eye', base: 'Ruby', quality: 0, itemLevel: 70, corrupted: false, enchants: [], implicits: [], mods: [{ text: '+12% to Fire Resistance' }, { text: '10% increased Melee Damage' }, { text: '8% increased maximum Life' }] } }, quests: {"questAct 1ClearfellBeira": true, "questAct 1FreythornKing In The Mists": true, "questAct 1Ogham ManorCandlemass": true, "questAct 2Valley of the TitansMedallion": "30% increased Charm Effect Duration\n\t+1 Charm Slot", "questAct 2Spires of DesharSisters of Garukhan Shrine": true, "questAct 3Azak BogIgnagduk": false, "questAct 4Halls Of The DeadTasalio's Test": "+5% to Cold Resistance"}, wsPoints: 6, atlas: { points: 12, done: ['MapAcademy', 'MapArchives', 'MapAridPlains', 'MapArroyo', 'MapAshlands', 'MapAugury'] }, notes: '' },
      { id: 'alt', name: 'Alt', cls: 'Sorceress', buildId: null, level: 18, acts: { 0: true }, tree: [], gear: [], notes: '' },
      { id: 'boss', name: 'Boss alt', cls: 'Witch', buildId: 'm05-infernalist', level: 7, acts: {}, tree: [], gear: [], notes: '' }
    ],
    savedBuilds: [{ id: 'mine-1', name: 'Ice Shot Amazon', cls: 'Huntress', asc: 'Amazon', url: 'https://mobalytics.gg/poe-2', tags: ['Bossing'], added: '2026-12-11' }],
    seenBuildIds: ['m05-tactician', 'm05-gemling', 'm05-amazon', 'm05-blood-mage', 'm05-lich', 'm05-oracle', 'm05-varashta', 'm05-martial-artist', 'm05-spirit-walker']
  };
  const rel = (id, v, draft, req, d) => ({ id, version: v, tag: 'v' + v, draft, required: req, notes: '- New class filters\n- Faster refresh', created: d, published: draft ? null : d, installer: { name: 'POE2-Companion-Setup-' + v + '.exe' } });
  return {
    info: async () => ({ version: '1.0.0', dev: true, hasToken: true, packaged: false }),
    getStore: async () => JSON.parse(JSON.stringify(store)),
    setStore: async (p) => { store = { ...store, ...p }; return store; },
    fetchBuilds: async () => { const r = await fetch('../data/builds.json'); return { ...(await r.json()), source: 'online' }; },
    getTree: async () => { const t = await (await fetch('../data/tree-data.json')).json(); t.quests = (await (await fetch('../data/quest-rewards.json')).json()).rewards; return t; },
    getAtlas: async () => (await fetch('../data/atlas-data.json')).json(),
    getWorld: async () => (await fetch('../data/world-data.json')).json(),
    getItems: async () => (await fetch('../data/items-data.json')).json(),
    getCraft: async () => (await fetch('../data/craft-data.json')).json(),
    copyText: async () => true,
    kb: { patchNotes: async () => ({ ok: true, items: [{ title: 'Path of Exile 2 1.0.5 Patch Notes', url: 'https://www.pathofexile.com', date: '2026-12-15', text: 'Lightning Arrow now deals 10% more damage.\nDeadeye: Gathering Winds now grants Tailwind more often.\nFixed a bug.' }] }), pack: async () => ({ ok: true, ...(await (await fetch('../data/larry-knowledge.json')).json()) }), search: async () => ({ results: [{ title: 'Spirit', url: 'https://www.poe2wiki.net/wiki/Spirit', text: 'Spirit is a resource...' }] }), news: async () => ({ ok: true, items: [{ title: 'Path of Exile 2: 1.0.1 Patch Notes', url: 'https://store.steampowered.com/news/app/2694490', date: '2026-12-16', text: 'Fixes and balance changes.' }] }) },
    patchNotes: async () => '',
    getExtras: async () => (await fetch('../data/extras-data.json')).json(),
    ocr: async () => ({ ok: true, lines: [{ text: 'Life 1,234' }, { text: 'Fire Resistance 75%' }, { text: 'The Grelwood' }] }),
    pobFetch: async (c) => ({ ok: true, code: c }), filterLatest: async () => ({ ok: true, version: '0.9.3' }), onFilterSaved: noop(),
    copyImage: async () => true, readClipboardImage: async () => null, savePng: async () => ({ ok: false }),
    backup: async () => ({ ok: false }), restore: async () => ({ ok: false }), bugReport: async () => ({ ok: true }),
    mini: { toggle: async (on) => !!on, setKey: async (k) => ({ ok: true, key: k }), onState: noop(), act: async () => true, resize: async () => true },
    gptWeb: { signOut: async () => true, paste: async () => true },
    fontsList: async () => ({ system: ['Arial', 'Comic Sans MS', 'Consolas', 'Georgia', 'Segoe UI', 'Times New Roman', 'Verdana'], google: [['Roboto', 'SANS_SERIF'], ['Lobster', 'DISPLAY'], ['Press Start 2P', 'DISPLAY'], ['Merriweather', 'SERIF']] }),
    keys: { status: async () => (window.__lock ? { ok: false, need: true, reason: 'Enter the access key the developer gave you.' } : { ok: true }), activate: async () => ({ ok: false, reason: 'That key does not exist.' }), forget: async () => true, feedback: async () => ({ ok: true }),
      devState: async () => ({ server: 'https://poe2-keys.example.workers.dev', connected: true }), connect: async () => ({ ok: true }), made: async () => ({ a1: 'P2C-7KQM-2XRT-9WEB' }),
      admin: async (p) => p === 'list' ? { ok: true, required: false, keys: [{ id: 'a1', label: 'Mike', hint: '9WEB', state: 'active', created: Date.now() - 864e5 * 3, expires: null, maxPcs: 2, pcs: { x: { last: Date.now() - 3600e3 } } }, { id: 'a2', label: 'Old tester', hint: 'Q4ZD', state: 'revoked', created: Date.now() - 864e5 * 20, expires: Date.now() + 864e5 * 10, maxPcs: 0, pcs: {} }] } : p === 'feedback' ? { ok: true, items: [{ id: 'fb:1', text: 'Love the Leveling page! Can we get a dark red theme?', contact: 'mike#1234', version: '1.14.0', at: Date.now() - 7200e3 }] } : { ok: true, key: 'P2C-ABCD-EFGH-JKLM' } },
    parsePob: async () => { throw new Error('Only works in the app.'); },
    readClipboard: async () => '',
    ai: {
      saved: async () => ({ anthropic: true, openai: false, custom: false }),
      setKey: async () => ({ anthropic: true, openai: true, custom: false }),
      models: async (p) => p === 'anthropic' ? [{ id: 'claude-sonnet-x', name: 'Claude Sonnet (example)' }, { id: 'claude-opus-x', name: 'Claude Opus (example)' }] : [{ id: 'gpt-x', name: 'gpt-x' }],
      chat: async () => ({ ok: true }), stop: async () => true, onChunk: () => () => {},
      gptStatus: async () => ({ signedIn: false }), gptSignIn: async () => ({ signedIn: true, email: 'you@example.com', planUsage: true }), gptSignOut: async () => ({ signedIn: false })
    },
    copyText: async (t) => { window.__copied = t; return true; },
    checkUpdate: async () => ({ status: 'available', version: '1.1.0' }),
    atlasBg: { get: async () => null, pick: async () => null, clear: async () => true }, installUpdate: async () => true, openExternal: async () => {},
    onUpdateAvailable: (fn) => { setTimeout(() => fn({ version: '1.1.0', required: false, notes: '- New class filters\n- Faster refresh' }), 300); return () => {}; },
    onUpdateNone: noop(), onUpdateProgress: noop(), onUpdateReady: noop(), onUpdateError: noop(), onBuildsUpdated: noop(),
    dev: {
      saveToken: async () => ({ repo: 'realTrapman859/poe2-companion-releases', canPush: true }),
      checkToken: async () => ({ repo: 'realTrapman859/poe2-companion-releases', canPush: true }),
      releases: async () => [rel(4, '1.2.0', true, false, '2026-12-12'), rel(3, '1.1.0', false, false, '2026-12-10'), rel(2, '1.0.1', false, false, '2026-12-08'), rel(1, '1.0.0', false, false, '2026-12-06')],
      test: async (r) => r.installer.name, publish: async () => ({}), rollback: async () => [], openFolder: async () => {}
    }
  };
}
