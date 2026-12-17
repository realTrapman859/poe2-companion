// POE2 Companion — Tools: Crafting Lab, Regex Builder, Speedrun Timer, Notes.
// None of these touch the game: they only use the game data bundled in the app and what you type.
// Loaded before app.js; uses app.js helpers (S, save, esc, icon, toast, render, bridge, modal) when called.
'use strict';

const CR = { data: null, loading: null, cls: 'Boots', base: '', ilvl: 82, item: null, log: [], used: {}, tab: 'sim', q: '' };
async function loadCraft() {
  if (CR.data) return CR.data;
  if (!CR.loading) CR.loading = (async () => {
    try { CR.data = await bridge.getCraft(); } catch (e) { CR.data = { mods: {}, pools: [], bases: {}, groups: [], regex: {} }; toast('Could not load crafting data: ' + e.message, true); }
    if (S.view === 'craft' || S.view === 'regex') render();
  })();
  return CR.loading;
}
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- Crafting Lab ----------
const CRAFT_CLASSES = () => {
  const B = (ITEMS.data && ITEMS.data.bases) || {}, out = new Set();
  for (const n of Object.keys(CR.data.bases)) if (B[n]) out.add(B[n].c);
  return [...out].sort();
};
function craftBases(cls) {
  const B = (ITEMS.data && ITEMS.data.bases) || {};
  return Object.keys(CR.data.bases).filter((n) => B[n] && B[n].c === cls).sort((a, b) => ((B[a].r || {}).l || 0) - ((B[b].r || {}).l || 0));
}
function craftPool() { const k = CR.data.bases[CR.base]; return k == null ? { p: [], s: [] } : CR.data.pools[k]; }
function craftNew() { CR.item = { rarity: 'NORMAL', mods: [] }; CR.log = []; CR.used = {}; }
function modText(id, vals) {
  const m = CR.data.mods[id]; let i = 0;
  return m[0].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, a, b) => { const v = vals ? vals[i++] : null; return v == null ? `(${a}-${b})` : String(v); });
}
function rollVals(id) {
  return [...CR.data.mods[id][0].matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map((m) => {
    const a = +m[1], b = +m[2], dec = /\./.test(m[1] + m[2]);
    const v = a + Math.random() * (b - a); return dec ? Math.round(v * 10) / 10 : Math.round(v);
  });
}
function craftLimits() { return CR.item.rarity === 'MAGIC' ? 1 : CR.item.rarity === 'RARE' ? 3 : 0; }
function craftOpen() {
  const lim = craftLimits(), pool = craftPool(), have = CR.item.mods;
  const groups = new Set(have.map((m) => CR.data.mods[m.id][2]));
  const np = have.filter((m) => CR.data.mods[m.id][1] === 'p').length, ns = have.length - np;
  const ok = (id) => { const m = CR.data.mods[id]; return m[3] <= CR.ilvl && !groups.has(m[2]); };
  return { p: np < lim ? pool.p.filter(ok) : [], s: ns < lim ? pool.s.filter(ok) : [] };
}
// Odds: the game's real mod weights aren't in its data files, so this is an estimate: each mod group
// is equally likely, and inside a group lower tiers are more common than higher ones.
function craftRoll() {
  const open = craftOpen(), all = [...open.p, ...open.s];
  if (!all.length) return null;
  const byGroup = {};
  for (const id of all) (byGroup[CR.data.mods[id][2]] = byGroup[CR.data.mods[id][2]] || []).push(id);
  const g = byGroup[rnd(Object.keys(byGroup))];
  const total = g.reduce((s, id) => s + CR.data.mods[id][4], 0); let r = Math.random() * total;
  for (const id of g) { r -= CR.data.mods[id][4]; if (r <= 0) return { id, vals: rollVals(id) }; }
  return { id: g[g.length - 1], vals: rollVals(g[g.length - 1]) };
}
const CURRENCY = [
  ['transmute', 'Orb of Transmutation', 'Plain item → magic with 1 mod'],
  ['augment', 'Orb of Augmentation', 'Adds a mod to a magic item'],
  ['regal', 'Regal Orb', 'Magic → rare, adds 1 mod'],
  ['alch', 'Orb of Alchemy', 'Plain item → rare with 4 mods'],
  ['exalt', 'Exalted Orb', 'Adds a mod to a rare item'],
  ['chaos', 'Chaos Orb', 'Removes 1 random mod and adds a new one'],
  ['annul', 'Orb of Annulment', 'Removes 1 random mod'],
  ['divine', 'Divine Orb', 'Rerolls the numbers on the mods']
];
function craftCan(k) {
  const it = CR.item, n = it.mods.length, open = craftOpen(), room = open.p.length + open.s.length > 0;
  return ({
    transmute: it.rarity === 'NORMAL' || 'Needs a plain (white) item',
    augment: (it.rarity === 'MAGIC' && n < 2 && room) || (it.rarity !== 'MAGIC' ? 'Needs a magic item' : 'No room for another mod'),
    regal: it.rarity === 'MAGIC' || 'Needs a magic item',
    alch: it.rarity === 'NORMAL' || 'Needs a plain (white) item',
    exalt: (it.rarity === 'RARE' && n < 6 && room) || (it.rarity !== 'RARE' ? 'Needs a rare item' : 'No room for another mod'),
    chaos: (it.rarity === 'RARE' && n > 0) || 'Needs a rare item with mods',
    annul: ((it.rarity === 'MAGIC' || it.rarity === 'RARE') && n > 0) || 'Needs a magic or rare item with mods',
    divine: n > 0 || 'Needs an item with mods'
  })[k];
}
function craftUse(k) {
  if (craftCan(k) !== true) return;
  const it = CR.item, add = () => { const m = craftRoll(); if (m) it.mods.push(m); return m; };
  const name = CURRENCY.find((c) => c[0] === k)[1];
  let note = '';
  if (k === 'transmute') { it.rarity = 'MAGIC'; const m = add(); note = m ? 'added ' + modText(m.id, m.vals) : ''; }
  if (k === 'augment' || k === 'exalt') { const m = add(); note = m ? 'added ' + modText(m.id, m.vals) : 'nothing could roll'; }
  if (k === 'regal') { it.rarity = 'RARE'; const m = add(); note = m ? 'added ' + modText(m.id, m.vals) : ''; }
  if (k === 'alch') { it.rarity = 'RARE'; for (let i = 0; i < 4; i++) add(); note = it.mods.length + ' mods'; }
  if (k === 'chaos' || k === 'annul') {
    const i = Math.floor(Math.random() * it.mods.length), gone = it.mods.splice(i, 1)[0];
    note = 'removed ' + modText(gone.id, gone.vals);
    if (k === 'chaos') { const m = add(); if (m) note += ', added ' + modText(m.id, m.vals); }
  }
  if (k === 'divine') { it.mods.forEach((m) => { m.vals = rollVals(m.id); }); note = 'new numbers'; }
  CR.used[k] = (CR.used[k] || 0) + 1;
  CR.log.unshift(`${name}: ${note}`); CR.log = CR.log.slice(0, 40);
  render();
}
function craftItemHtml() {
  const it = CR.item, r = it.rarity.toLowerCase();
  const sorted = [...it.mods].sort((a, b) => (CR.data.mods[a.id][1] < CR.data.mods[b.id][1] ? -1 : 1));
  const tag = (m) => { const d = CR.data.mods[m.id]; return `<span class="ctag ${d[1]}">${d[1] === 'p' ? 'P' : 'S'}${d[4]}</span>`; };
  const name = it.rarity === 'RARE' ? 'Your Craft' : it.rarity === 'MAGIC' ? `Magic ${CR.base}` : CR.base;
  return `<div class="itip ${r}">
    <div class="itip-h"><span class="orn l"></span><div><b>${esc(name)}</b>${it.rarity === 'RARE' ? `<span>${esc(CR.base)}</span>` : ''}</div><span class="orn r"></span></div>
    <div class="itip-b"><div class="m-cls">${esc(ITEMS.data.bases[CR.base].c)} · Item level ${CR.ilvl}</div>
      ${sorted.length ? '<div class="sep"></div>' + sorted.map((m) => `<div class="m-exp craft-line">${tag(m)}${esc(modText(m.id, m.vals)).replace(/\n/g, '<br>')}</div>`).join('') : '<div class="sep"></div><div class="muted">No mods yet. Use a currency on the left.</div>'}
      <div class="m-meta">${it.mods.filter((m) => CR.data.mods[m.id][1] === 'p').length} prefixes · ${it.mods.filter((m) => CR.data.mods[m.id][1] === 's').length} suffixes</div></div></div>`;
}
function craftListHtml() {
  const pool = craftPool(), q = CR.q.toLowerCase();
  const side = (ids, label) => {
    const byG = {};
    for (const id of ids) (byG[CR.data.mods[id][2]] = byG[CR.data.mods[id][2]] || []).push(id);
    const rows = Object.values(byG).filter((g) => !q || g.some((id) => CR.data.mods[id][0].toLowerCase().includes(q)))
      .map((g) => g.sort((a, b) => CR.data.mods[a][4] - CR.data.mods[b][4]))
      .sort((a, b) => CR.data.mods[a[0]][0].localeCompare(CR.data.mods[b[0]][0]));
    return `<div class="panel stack"><div class="label">${label} (${rows.length})</div>${rows.map((g) => `<details class="mod-g"><summary>${esc(CR.data.mods[g[0]][0].split('\n')[0])} <span class="muted">· ${g.length} tier${g.length > 1 ? 's' : ''}</span></summary>
      ${g.map((id) => { const d = CR.data.mods[id]; return `<div class="mod-t ${d[3] > CR.ilvl ? 'locked' : ''}"><span class="ctag ${d[1]}">T${d[4]}</span><span class="grow">${esc(d[0]).replace(/\n/g, '<br>')}</span><span class="muted">ilvl ${d[3]}</span></div>`; }).join('')}</details>`).join('') || '<p class="muted">Nothing matches.</p>'}</div>`;
  };
  return `<div class="row"><label class="search">${icon('search')}<input type="search" data-tool="craft-q" placeholder="Search mods, like “life” or “resistance”" value="${esc(CR.q)}"></label><span class="muted" style="font-size:12px">Greyed tiers need a higher item level than ${CR.ilvl}.</span></div>
    <div class="grid2">${side(pool.p, 'Prefixes')}${side(pool.s, 'Suffixes')}</div>`;
}
function viewCraft() {
  if (!CR.data || !ITEMS.data) { loadCraft(); if (!ITEMS.data) loadItems().then(() => S.view === 'craft' && render()); return '<div class="empty">Loading crafting data…</div>'; }
  const classes = CRAFT_CLASSES();
  if (!classes.includes(CR.cls)) CR.cls = classes[0];
  const bases = craftBases(CR.cls);
  if (!bases.includes(CR.base)) { CR.base = bases[bases.length - 1]; craftNew(); }
  if (!CR.item) craftNew();
  const spent = Object.entries(CR.used);
  return `
    <section class="hero"><div class="sigil">${icon('anvil')}</div>
      <div class="grow"><h1 class="h1">Crafting Lab</h1><div class="sub">Try crafts with free pretend currency before you spend the real thing. Every mod and tier comes from the game's data (version ${esc(CR.data.version || '')}).</div></div>
      <div class="row"><button class="btn ${CR.tab === 'sim' ? 'primary' : 'ghost'}" data-act="craft-tab" data-t="sim">Simulator</button><button class="btn ${CR.tab === 'list' ? 'primary' : 'ghost'}" data-act="craft-tab" data-t="list">All mods for this base</button></div></section>
    <div class="craft-page">
      <aside class="panel stack craft-side">
        <label class="field"><span>Item type</span><select class="select input" data-tool="craft-cls">${classes.map((c) => `<option ${c === CR.cls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="field"><span>Base</span><select class="select input" data-tool="craft-base">${bases.map((b) => `<option value="${esc(b)}" ${b === CR.base ? 'selected' : ''}>${esc(b)}${ITEMS.data.bases[b].r && ITEMS.data.bases[b].r.l ? ' (lv ' + ITEMS.data.bases[b].r.l + ')' : ''}</option>`).join('')}</select></label>
        <label class="field"><span>Item level: <b id="craft-ilvl-v">${CR.ilvl}</b></span><input type="range" min="1" max="86" value="${CR.ilvl}" data-tool="craft-ilvl"></label>
        ${CR.tab === 'sim' ? `<div class="label" style="margin-top:6px">Use currency</div>
        <div class="cur-grid">${CURRENCY.map(([k, n, d]) => { const ok = craftCan(k); return `<button class="btn cur" data-act="craft-use" data-k="${k}" ${ok === true ? '' : 'disabled'} title="${esc(ok === true ? d : ok)}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`; }).join('')}</div>
        <button class="btn ghost" data-act="craft-reset">${icon('refresh')} Start over with a plain item</button>` : ''}
      </aside>
      <div class="stack">
        ${CR.tab === 'sim' ? `<div class="craft-main">
          <div class="stack">${craftItemHtml()}
            <p class="muted" style="font-size:12px;margin:0">P = prefix, S = suffix, and the number is the tier (1 is best). Odds are an estimate, because the game hides its real mod weights: every kind of mod is equally likely, and low tiers come up more than high ones.</p></div>
          <div class="panel stack"><div class="label">Currency used</div>
            ${spent.length ? spent.map(([k, v]) => `<div class="row"><span class="grow">${esc(CURRENCY.find((c) => c[0] === k)[1])}</span><b>${v}</b></div>`).join('') : '<p class="muted" style="margin:0">None yet.</p>'}
            <div class="label" style="margin-top:8px">What happened</div>
            <div class="craft-log">${CR.log.map((l) => `<div>${esc(l)}</div>`).join('') || '<p class="muted" style="margin:0">Your crafting steps show up here.</p>'}</div></div>
        </div>` : craftListHtml()}
      </div>
    </div>`;
}

// ---------- Regex Builder ----------
const RX = { kind: 'Waystones', want: [], avoid: [], all: false, custom: '', q: '' };
const RX_KINDS = { Waystones: 'Waystone mods', Tablets: 'Precursor Tablet mods', Relics: 'Relic mods (Trial of the Sekhemas)', Gear: 'Gear mods (stash and vendor)' };
function rxString() {
  const L = CR.data.regex[RX.kind] || [], frag = (t) => (L.find((x) => x[0] === t) || [t, '', t])[2];
  const parts = [];
  if (RX.avoid.length) parts.push(`"!${RX.avoid.map(frag).join('|')}"`);
  if (RX.want.length) { if (RX.all) RX.want.forEach((t) => parts.push(`"${frag(t)}"`)); else parts.push(`"${RX.want.map(frag).join('|')}"`); }
  if (RX.custom.trim()) parts.push(RX.custom.trim());
  return parts.join(' ');
}
function viewRegex() {
  if (!CR.data) { loadCraft(); return '<div class="empty">Loading…</div>'; }
  const L = CR.data.regex[RX.kind] || [], q = RX.q.toLowerCase(), out = rxString(), presets = S.data.regexPresets || [];
  const list = L.filter((x) => !q || x[0].toLowerCase().includes(q));
  const row = (x) => { const w = RX.want.includes(x[0]), a = RX.avoid.includes(x[0]); return `<div class="rx-row ${w ? 'want' : ''} ${a ? 'avoid' : ''}"><span class="grow">${esc(x[0])}${x[3] ? '' : ' <span class="muted" title="Also matches a similar mod">≈</span>'}</span><code>${esc(x[2])}</code>
    <button class="btn small ${w ? 'primary' : 'ghost'}" data-act="rx-want" data-t="${esc(x[0])}">Want</button><button class="btn small ${a ? 'danger' : 'ghost'}" data-act="rx-avoid" data-t="${esc(x[0])}">Avoid</button></div>`; };
  return `
    <section class="hero"><div class="sigil">${icon('search')}</div>
      <div class="grow"><h1 class="h1">Regex Builder</h1><div class="sub">Build a search for your stash or a vendor. Copy it, click the search box in game and paste. Search pieces come from the game's own mod text.</div></div></section>
    <div class="chips">${Object.entries(RX_KINDS).map(([k, n]) => `<button class="chip ${RX.kind === k ? 'on' : ''}" data-act="rx-kind" data-k="${k}">${esc(n)}</button>`).join('')}</div>
    <section class="panel stack rx-out">
      <div class="row"><code class="grow rx-code">${esc(out) || '<span class="muted">Pick some mods below…</span>'}</code>
        <b class="${out.length > 250 ? 'bad' : 'muted'}">${out.length}/250</b>
        <button class="btn primary" data-act="rx-copy" ${out ? '' : 'disabled'}>${icon('copy')} Copy</button></div>
      ${out.length > 250 ? '<div class="msg-err">The game only accepts 250 characters. Remove a few mods.</div>' : ''}
      <div class="row" style="flex-wrap:wrap;gap:12px">
        <label class="toggle small"><input type="checkbox" data-tool="rx-all" ${RX.all ? 'checked' : ''}><span>Must have <b>all</b> wanted mods (off = any of them)</span></label>
        <input class="input grow" data-tool="rx-custom" placeholder="Extra text to add, like a base name" value="${esc(RX.custom)}">
        <button class="btn ghost" data-act="rx-clear">Clear</button>
        <button class="btn" data-act="rx-save" ${out ? '' : 'disabled'}>${icon('bookmark')} Save</button></div>
      ${presets.length ? `<div class="label">Saved searches</div><div class="chips">${presets.map((p, i) => `<span class="chip rx-preset"><button class="link" data-act="rx-load" data-i="${i}" title="${esc(p.text)}">${esc(p.name)}</button><button class="link" data-act="rx-copy-saved" data-i="${i}" title="Copy">${icon('copy')}</button><button class="link" data-act="rx-del" data-i="${i}" title="Delete">${icon('x')}</button></span>`).join('')}</div>` : ''}
    </section>
    <div class="row"><label class="search">${icon('search')}<input type="search" data-tool="rx-q" placeholder="Filter ${esc(RX_KINDS[RX.kind].toLowerCase())}…" value="${esc(RX.q)}"></label>
      <span class="muted" style="font-size:12px">${RX.want.length} wanted · ${RX.avoid.length} avoided · ≈ means the piece also matches a similar mod</span></div>
    <section class="panel rx-list">${list.map(row).join('') || '<p class="muted">Nothing matches.</p>'}</section>`;
}

// ---------- Speedrun Timer ----------
const TIMER_ROUTES = { campaign: ['Act 1', 'Act 2', 'Act 3', 'Act 4', 'Act 5', 'Act 6', 'Interludes'], custom: [] };
const TM = { tick: null };
function tState() { return S.data.timer || { route: 'campaign', names: TIMER_ROUTES.campaign.slice(), run: null, runs: [], pb: null, keys: {} }; }
function tSave(p) { save({ timer: { ...tState(), ...p } }); }
function tNow(run) { return run ? (run.paused ? run.paused : Date.now()) - run.start - (run.pausedTotal || 0) : 0; }
function fmtT(ms, short) {
  if (ms == null) return '—'; const neg = ms < 0; ms = Math.abs(ms);
  const h = Math.floor(ms / 3600e3), m = Math.floor(ms / 60e3) % 60, s = Math.floor(ms / 1e3) % 60, d = Math.floor(ms / 100) % 10;
  return (neg ? '-' : '') + (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0') + (short ? '' : '.' + d);
}
function timerAct(k) {
  const st = tState(); let run = st.run;
  if (k === 'start') {
    if (!run) run = { start: Date.now(), splits: [], pausedTotal: 0 };
    else if (run.paused) { run.pausedTotal += Date.now() - run.paused; run.paused = null; }
    else run.paused = Date.now();
    tSave({ run });
  } else if (k === 'split') {
    if (!run) return timerAct('start');
    if (run.paused || run.done) return;
    run.splits.push(tNow(run));
    if (run.splits.length >= st.names.length) { run.done = true; run.paused = Date.now(); finishRun(run); }
    tSave({ run: { ...run } });
  } else if (k === 'undo') { if (run && run.splits.length) { run.splits.pop(); if (run.done) { run.done = false; if (run.paused) { run.pausedTotal += Date.now() - run.paused; run.paused = null; } } tSave({ run }); } }
  else if (k === 'reset') { tSave({ run: null }); }
  render();
}
function finishRun(run) {
  const st = tState(), total = run.splits[run.splits.length - 1];
  const rec = { date: new Date().toISOString().slice(0, 10), total, splits: run.splits.slice(), names: st.names.slice() };
  const runs = [rec, ...(st.runs || [])].slice(0, 30);
  const pb = !st.pb || total < st.pb.total ? rec : st.pb;
  save({ timer: { ...st, runs, pb } });
  toast(pb === rec ? `New personal best: ${fmtT(total)}!` : `Run done: ${fmtT(total)}.`);
}
function viewTimer() {
  const st = tState(), run = st.run, now = tNow(run), pb = st.pb && st.pb.names.join() === st.names.join() ? st.pb : null;
  const cur = run ? run.splits.length : 0;
  clearInterval(TM.tick);
  if (run && !run.paused) TM.tick = setInterval(() => { if (S.view !== 'timer') return clearInterval(TM.tick); const el = document.getElementById('tm-big'); if (el) el.textContent = fmtT(tNow(tState().run)); const sl = document.getElementById('tm-seg'); if (sl) { const r = tState().run; sl.textContent = fmtT(tNow(r) - (r.splits[r.splits.length - 1] || 0)); } }, 100);
  const keys = st.keys || {};
  const KEYOPTS = ['', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'Ctrl+Numpad1', 'Ctrl+Numpad2', 'Ctrl+Numpad3', 'Alt+S', 'Alt+R'];
  return `
    <section class="hero"><div class="sigil">${icon('clock')}</div>
      <div class="grow"><h1 class="h1">Speedrun Timer</h1><div class="sub">A stopwatch with splits for your campaign runs. You press <b>Split</b> yourself when you finish each part. It never reads the game.</div></div></section>
    <div class="timer-page">
      <section class="panel stack">
        <div class="tm-big ${run && run.paused && !run.done ? 'paused' : ''} ${run && run.done ? 'done' : ''}" id="tm-big">${fmtT(now)}</div>
        ${run && !run.done ? `<div class="muted" style="text-align:center">${esc(st.names[cur] || '')} · this split <b id="tm-seg">${fmtT(now - (run.splits[cur - 1] || 0))}</b></div>` : ''}
        <div class="row" style="justify-content:center">
          <button class="btn primary big" data-act="tm" data-k="start">${!run ? 'Start' : run.done ? 'Done' : run.paused ? 'Resume' : 'Pause'}</button>
          <button class="btn big" data-act="tm" data-k="split" ${run && !run.paused && !run.done ? '' : 'disabled'}>Split</button>
          <button class="btn ghost" data-act="tm" data-k="undo" ${run && run.splits.length ? '' : 'disabled'}>Undo split</button>
          <button class="btn ghost" data-act="tm" data-k="reset" ${run ? '' : 'disabled'}>Reset</button>
        </div>
        <table class="tm-splits"><thead><tr><th>Split</th><th>Time</th><th>vs best</th></tr></thead><tbody>
          ${st.names.map((n, i) => { const t = run && run.splits[i]; const b = pb && pb.splits[i]; const diff = t != null && b != null ? t - b : null;
            return `<tr class="${run && i === cur && !run.done ? 'on' : ''}"><td>${esc(n)}</td><td>${t != null ? fmtT(t) : b != null ? `<span class="muted">${fmtT(b)}</span>` : '—'}</td><td class="${diff == null ? '' : diff <= 0 ? 'good' : 'bad'}">${diff == null ? '' : (diff <= 0 ? '' : '+') + fmtT(diff)}</td></tr>`; }).join('')}
        </tbody></table>
        ${pb ? `<div class="muted" style="text-align:center">Personal best: <b>${fmtT(pb.total)}</b> (${esc(pb.date)})</div>` : ''}
      </section>
      <div class="stack">
        <section class="panel stack"><div class="label">Splits</div>
          <textarea class="input" rows="7" data-tool="tm-names" ${run ? 'disabled title="Reset the run to change splits"' : ''}>${esc(st.names.join('\n'))}</textarea>
          <div class="row"><button class="btn small ghost" data-act="tm-route" data-r="campaign" ${run ? 'disabled' : ''}>Use campaign acts</button><span class="muted" style="font-size:12px">One split per line.</span></div></section>
        <section class="panel stack"><div class="label">Hotkeys (work while you play)</div>
          <p class="muted" style="font-size:12px;margin:0">Global keys like the overlay key: they only press the timer's buttons and never touch the game. Pick keys the game doesn't use.</p>
          ${[['start', 'Start / pause'], ['split', 'Split']].map(([k, n]) => `<label class="field"><span>${n}</span><select class="select input" data-tool="tm-key" data-k="${k}">${KEYOPTS.map((o) => `<option value="${o}" ${(keys[k] || '') === o ? 'selected' : ''}>${o || 'None'}</option>`).join('')}</select></label>`).join('')}
        </section>
        <section class="panel stack"><div class="label">Past runs</div>
          ${(st.runs || []).slice(0, 8).map((r) => `<div class="row"><span class="grow">${esc(r.date)}</span><b>${fmtT(r.total)}</b>${st.pb && st.pb.total === r.total ? '<span class="pill">PB</span>' : ''}</div>`).join('') || '<p class="muted" style="margin:0">No finished runs yet.</p>'}
          ${(st.runs || []).length ? '<button class="btn small ghost" data-act="tm-clear">Clear history and best</button>' : ''}</section>
      </div>
    </div>`;
}

// ---------- Notes ----------
function notes() { return S.data.notes || []; }
function viewNotes() {
  const list = notes(), q = (S.notesQ || '').toLowerCase();
  const shown = list.filter((n) => !q || (n.title + ' ' + n.text).toLowerCase().includes(q)).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.at - a.at);
  const sel = list.find((n) => n.id === S.noteSel) || shown[0];
  return `
    <section class="hero"><div class="sigil">${icon('note')}</div>
      <div class="grow"><h1 class="h1">Notes</h1><div class="sub">Routes, crafting plans, trade prices, things to remember. Pop them up over the game with your overlay hotkey.</div></div>
      <button class="btn primary" data-act="note-new">${icon('plus')} New note</button></section>
    <div class="notes-page">
      <aside class="panel stack">
        <label class="search">${icon('search')}<input type="search" data-tool="notes-q" placeholder="Search notes" value="${esc(S.notesQ || '')}"></label>
        ${shown.map((n) => `<button class="note-item ${sel && sel.id === n.id ? 'on' : ''}" data-act="note-sel" data-id="${n.id}"><b>${n.pin ? '📌 ' : ''}${esc(n.title || 'Untitled')}</b><span class="muted">${esc((n.text || '').slice(0, 60))}</span></button>`).join('') || '<p class="muted">No notes yet.</p>'}
      </aside>
      ${sel ? `<section class="panel stack">
        <div class="row"><input class="input grow" data-tool="note-title" data-id="${sel.id}" value="${esc(sel.title)}" placeholder="Title">
          <button class="btn ghost" data-act="note-pin" data-id="${sel.id}">${sel.pin ? 'Unpin' : '📌 Pin'}</button>
          <button class="btn ghost" data-act="note-del" data-id="${sel.id}">${icon('x')} Delete</button></div>
        <textarea class="input note-text" data-tool="note-text" data-id="${sel.id}" placeholder="Write anything…">${esc(sel.text)}</textarea>
        <div class="muted" style="font-size:12px">Saved automatically · ${esc(timeAgo(sel.at))}</div></section>`
        : `<div class="empty">${icon('note')}<div>Make your first note.</div></div>`}
    </div>`;
}

// ---------- events ----------
const TOOL_ACTIONS = {
  'craft-tab': (el) => { CR.tab = el.dataset.t; render(); },
  'craft-use': (el) => craftUse(el.dataset.k),
  'craft-reset': () => { craftNew(); render(); },
  'rx-kind': (el) => { RX.kind = el.dataset.k; RX.want = []; RX.avoid = []; RX.q = ''; render(); },
  'rx-want': (el) => { const t = el.dataset.t; RX.avoid = RX.avoid.filter((x) => x !== t); RX.want = RX.want.includes(t) ? RX.want.filter((x) => x !== t) : [...RX.want, t]; render(); },
  'rx-avoid': (el) => { const t = el.dataset.t; RX.want = RX.want.filter((x) => x !== t); RX.avoid = RX.avoid.includes(t) ? RX.avoid.filter((x) => x !== t) : [...RX.avoid, t]; render(); },
  'rx-clear': () => { RX.want = []; RX.avoid = []; RX.custom = ''; render(); },
  'rx-copy': () => { bridge.copyText(rxString()); toast('Copied. Click the search box in your stash or at a vendor and press Ctrl+V.'); },
  'rx-save': () => {
    modal(`<h2 class="h1" style="font-size:20px">Save this search</h2><form data-form="rx-save" class="stack"><input class="input" name="n" placeholder="Name, like “T15 safe waystones”" autofocus required maxlength="40"><div class="row"><div class="grow"></div><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button class="btn primary">Save</button></div></form>`);
  },
  'rx-load': (el) => { const p = (S.data.regexPresets || [])[+el.dataset.i]; if (p) { RX.kind = p.kind || RX.kind; RX.want = p.want || []; RX.avoid = p.avoid || []; RX.all = !!p.all; RX.custom = p.custom || ''; render(); } },
  'rx-copy-saved': (el) => { const p = (S.data.regexPresets || [])[+el.dataset.i]; if (p) { bridge.copyText(p.text); toast(`Copied “${p.name}”.`); } },
  'rx-del': (el) => { save({ regexPresets: (S.data.regexPresets || []).filter((_, i) => i !== +el.dataset.i) }); render(); },
  tm: (el) => timerAct(el.dataset.k),
  'tm-route': () => { tSave({ names: TIMER_ROUTES.campaign.slice() }); render(); },
  'tm-clear': () => { tSave({ runs: [], pb: null }); render(); },
  'note-new': () => { const n = { id: 'n' + Date.now().toString(36), title: 'New note', text: '', at: Date.now() }; save({ notes: [n, ...notes()] }); S.noteSel = n.id; render(); setTimeout(() => { const t = document.querySelector('[data-tool="note-text"]'); if (t) t.focus(); }, 30); },
  'note-sel': (el) => { S.noteSel = el.dataset.id; render(); },
  'note-pin': (el) => { save({ notes: notes().map((n) => (n.id === el.dataset.id ? { ...n, pin: !n.pin } : n)) }); render(); },
  'note-del': (el) => { const n = notes().find((x) => x.id === el.dataset.id); if (n && (n.text || '').trim() && !confirm(`Delete “${n.title || 'Untitled'}”?`)) return; save({ notes: notes().filter((x) => x.id !== el.dataset.id) }); S.noteSel = null; render(); }
};
// returns true when it handled the event
function toolsInput(e) {
  const t = e.target, k = t.dataset && t.dataset.tool; if (!k) return false;
  const keep = () => { const pos = t.selectionStart; render(); const n = document.querySelector(`[data-tool="${k}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} } };
  if (k === 'craft-ilvl') { CR.ilvl = +t.value; const v = document.getElementById('craft-ilvl-v'); if (v) v.textContent = CR.ilvl; if (e.type === 'change') render(); return true; }
  if (e.type !== 'input' && /-q$|custom|note-/.test(k)) return true;
  if (k === 'craft-q') { CR.q = t.value; keep(); return true; }
  if (k === 'rx-q') { RX.q = t.value; keep(); return true; }
  if (k === 'rx-custom') { RX.custom = t.value; keep(); return true; }
  if (k === 'notes-q') { S.notesQ = t.value; keep(); return true; }
  if (k === 'note-title' || k === 'note-text') {
    const field = k === 'note-title' ? 'title' : 'text', id = t.dataset.id, v = t.value;
    S.data.notes = notes().map((n) => (n.id === id ? { ...n, [field]: v, at: Date.now() } : n));
    clearTimeout(TM.noteT); TM.noteT = setTimeout(() => save({ notes: S.data.notes }), 400);
    return true;
  }
  if (e.type !== 'change') return true;
  if (k === 'craft-cls') { CR.cls = t.value; CR.base = ''; render(); }
  if (k === 'craft-base') { CR.base = t.value; craftNew(); render(); }
  if (k === 'rx-all') { RX.all = t.checked; render(); }
  if (k === 'tm-names') { tSave({ names: t.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40) }); render(); }
  if (k === 'tm-key') { const keys = { ...(tState().keys || {}), [t.dataset.k]: t.value }; tSave({ keys }); applyTimerKeys(keys); }
  return true;
}
async function applyTimerKeys(keys) {
  if (!bridge.timerKeys) return;
  const r = await bridge.timerKeys(keys || tState().keys || {});
  if (r && r.failed && r.failed.length) toast(`Couldn't use ${r.failed.join(', ')} as a hotkey (another app may be using it).`, true);
}
function toolsSubmit(kind, f) {
  if (kind !== 'rx-save') return false;
  const name = f.querySelector('[name=n]').value.trim(); if (!name) return true;
  save({ regexPresets: [...(S.data.regexPresets || []), { name, text: rxString(), kind: RX.kind, want: RX.want, avoid: RX.avoid, all: RX.all, custom: RX.custom }].slice(-24) });
  closeModal(); render(); toast(`Saved “${name}”.`);
  return true;
}
