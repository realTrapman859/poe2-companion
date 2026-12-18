// POE2 Companion v1.13 helpers: Leveling, Build Check, Items, Tracker, Ctrl+K search, pictures for Larry, mini window.
// Everything is offline or reads public websites. Nothing reads, watches or touches the game.
'use strict';

function extrasIcons() { Object.assign(P, {
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  gem: '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M12 21L8 9l4-6 4 6z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  mini: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="11" width="7" height="7" rx="1"/>'
}); }

const E = {
  data: null, loading: null,
  tab: { lev: 'route', bc: 'guide', items: 'check', track: 'farm' },
  boss: {}, bossBusy: null, pn: null, pnBusy: false,
  check: null, checkText: '', way: null, wayText: '', uq: '', uqCls: 'All', gemQ: '',
  guideBusy: false, k: { open: false, q: '', sel: 0, idx: null, building: false },
  sess: { start: Date.now(), level: null, char: null }, filter: null, hist: 'Life', ocr: null, ocrBusy: false, mini: false, actOpen: null
};
async function loadExtras() {
  if (E.data) return E.data;
  if (!E.loading) E.loading = (async () => {
    try { E.data = await bridge.getExtras(); } catch (e) { E.data = { gems: {}, runes: [], uniques: {} }; toast('Could not load helper data: ' + e.message, true); }
    if (['leveling', 'buildcheck', 'items', 'tracker'].includes(S.view)) render();
  })();
  return E.loading;
}
async function loadWorldData() { if (!WD.data) { try { WD.data = await bridge.getWorld(); } catch (_) { WD.data = { acts: [] }; } } return WD.data; }
async function loadAtlasData() { if (!AT.data) { try { AT.data = await bridge.getAtlas(); } catch (_) { AT.data = { areas: [], hubs: [] }; } } return AT.data; }
async function loadTreeData() { if (!T.data) { try { T.data = await bridge.getTree(); } catch (_) {} } return T.data; }
function needData(...fns) {
  // starts loading whatever is missing, then draws the page again
  const miss = fns.filter(([ok]) => !ok);
  if (!miss.length) return true;
  Promise.all(miss.map(([, load]) => load())).then(() => render());
  return false;
}
const xTabs = (key, list) => `<div class="xtabs" role="tablist">${list.map(([v, label, ic]) => `<button role="tab" aria-selected="${E.tab[key] === v}" class="${E.tab[key] === v ? 'on' : ''}" data-act="x-tab" data-k="${key}" data-v="${v}">${ic ? icon(ic) : ''}${label}</button>`).join('')}</div>`;
const hero = (ic, title, sub, right = '') => `<section class="hero"><div class="sigil">${icon(ic)}</div><div class="grow"><h1 class="h1">${title}</h1><div class="sub">${sub}</div></div>${right}</section>`;
const league = () => (S.data.settings.tradeLeague || String(S.builds.league || '').replace(/\s*\(.*\)\s*$/, '') || 'Standard').trim();
function tradeOpen(q, what) {
  const body = { query: { status: { option: 'online' }, ...q }, sort: { price: 'asc' } };
  bridge.openExternal(`https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league())}?q=${encodeURIComponent(JSON.stringify(body))}`);
  toast(`Opened the trade site for ${what} in ${league()}.`);
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const bar = (p) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const wikiUrl = (t) => `https://www.poe2wiki.net/wiki/${encodeURIComponent(String(t).replace(/ /g, '_'))}`;

// What the character's build does (from its gems): used by the waystone check, rune picker and gem planner.
function buildProfile(c = cur()) {
  const G = (E.data && E.data.gems) || {}, tags = {};
  const skills = (c.skills || []).flatMap((s) => s.gems || []);
  for (const g of skills) for (const t of ((G[g.name] || [])[2] || [])) tags[t] = (tags[t] || 0) + (g.support ? 1 : 2);
  const b = c.buildId && findBuild(c.buildId);
  if (!skills.length && b && G[b.skill]) for (const t of G[b.skill][2]) tags[t] = 2;
  const st = c.stats || {};
  return {
    tags, has: (t) => (tags[t] || 0) > 0,
    attack: (tags.attack || 0) >= (tags.spell || 0) && (tags.attack || 0) > 0, spell: (tags.spell || 0) > (tags.attack || 0),
    minion: (tags.minion || 0) > 1, crit: (tags.critical || 0) > 0,
    es: (st.EnergyShield || 0) > (st.Life || 0), life: st.Life || 0,
    elements: ['fire', 'cold', 'lightning', 'chaos', 'physical'].filter((t) => tags[t]).sort((a, b) => tags[b] - tags[a]),
    curse: (tags.curse || 0) > 0, leech: (c.equip || []).some((it) => (it.mods || []).some((m) => /Leech/i.test(m.text))),
    skillNames: skills.map((g) => g.name)
  };
}

// ======================= LEVELING =======================
const LEAGUE_START = [
  'Pick your build and load its Path of Building code in Build Check > Guide',
  'Make or sync your loot filter in the FilterBlade tab',
  'Set your speedrun timer and its hotkeys (Tools > Speedrun Timer)',
  'Turn on the overlay hotkey or the mini window in Settings',
  'Check the Leveling checklist: grab every permanent reward (resistances, Spirit, passive points)',
  'Do your first ascendancy trial as soon as you can',
  'Keep resistances near the cap before the next act (Build Check > Resists)',
  'Pick up and use uncut gems: Leveling > Gems shows what your build needs at each tier',
  'Save one good item per slot for your build; check new drops in Items > Item check',
  'Start your farming log when you reach maps (Tracker > Farming)'
];
function questFor(area) { const Q = (T.data && T.data.quests) || E.quests || []; return Q.filter((q) => q.area === area); }
function viewLeveling() {
  if (!needData([E.data, loadExtras], [WD.data, loadWorldData], [E.quests || (T.data && T.data.quests), async () => { const t = await loadTreeData(); E.quests = (t && t.quests) || []; }])) return '<div class="empty">Loading the leveling guide…</div>';
  const c = cur(), tab = E.tab.lev;
  return hero('route', 'Leveling', 'Your campaign route, the gems your build wants, boss tips and a league start checklist. Ticks here are the same as on the World map.') +
    xTabs('lev', [['route', 'Checklist', 'check'], ['gems', 'Gems', 'gem'], ['bosses', 'Bosses', 'skull'], ['start', 'League start', 'flag']]) +
    (tab === 'route' ? levRoute(c) : tab === 'gems' ? levGems(c) : tab === 'bosses' ? levBosses() : levStart());
}
function levRoute(c) {
  const done = new Set(c.zones || []);
  const acts = WD.data.acts || [];
  const all = acts.flatMap((a) => a.zones.filter((z) => !z.town).map((z) => ({ ...z, act: a.act })));
  const next = all.find((z) => !done.has(z.id));
  const total = all.length, got = all.filter((z) => done.has(z.id)).length;
  const open = E.actOpen != null ? E.actOpen : next ? next.act : 1;
  return `<div class="panel stack" style="margin-bottom:12px">
      <div class="row"><b class="grow">${got} of ${total} zones done</b>${next ? `<span class="muted">Next: <b>${esc(next.name)}</b> (Act ${next.act}, level ${next.level})</span>` : '<span class="good">Campaign done!</span>'}</div>${bar(pct(got, total))}</div>
    <div class="stack">${acts.map((a) => {
      const zs = a.zones.filter((z) => !z.town), d = zs.filter((z) => done.has(z.id)).length;
      const rewards = zs.flatMap((z) => questFor(z.name).map((q) => ({ z, q })));
      return `<details class="panel act-box" ${a.act === open ? 'open' : ''}><summary class="row" data-act="x-act-open" data-a="${a.act}"><b class="grow">${a.act === 6 ? 'Act 6' : 'Act ' + a.act}</b><span class="muted">${d}/${zs.length}${rewards.length ? ` · ${rewards.length} permanent reward${rewards.length > 1 ? 's' : ''}` : ''}</span></summary>
        <div class="zone-list">${zs.map((z) => {
          const rw = questFor(z.name);
          return `<label class="check ${done.has(z.id) ? 'done' : ''} ${next && next.id === z.id ? 'nextz' : ''}"><input type="checkbox" data-chg="x-zone" data-id="${z.id}" ${done.has(z.id) ? 'checked' : ''}>
            <span class="lv">Lv ${z.level}</span><span class="t">${esc(z.name)}${z.wp ? ' <span class="pill tiny">Waypoint</span>' : ''}
            ${(z.bosses || []).length ? `<span class="muted"> · ${z.bosses.map(esc).join(', ')}</span>` : ''}
            ${rw.map((q) => `<span class="reward" title="Permanent reward">${icon('star')} ${esc(q.stat || (q.points ? `+${q.points} passive points` : q.info))}</span>`).join('')}</span></label>`;
        }).join('')}</div></details>`;
    }).join('')}</div>`;
}
function gemRow(name, g, { mine } = {}) {
  const G = E.data.gems, tier = g[1], type = g[0];
  const how = type === 's' ? (tier ? `Uncut Support Gem, tier ${tier}` : 'Support gem') : tier ? `Uncut ${type === 'p' ? 'Spirit' : 'Skill'} Gem, level ${tier}+` : 'Given at the start or by a quest';
  return `<div class="gem-row ${mine ? 'mine' : ''}">${gemPic(name)}<div class="grow"><b>${esc(name)}</b> <span class="muted">${type === 's' ? 'Support' : type === 'p' ? 'Spirit' : 'Skill'}${tier ? ' · tier ' + tier : ''}</span>
    <div class="muted small">${esc(how)}${g[2].length ? ' · ' + g[2].slice(0, 5).map(esc).join(', ') : ''}</div>
    ${type !== 's' && g[3].length ? `<div class="sup-list">${g[3].map((s) => `<span class="pill" title="${esc(((G[s] || [])[1] ? 'Support tier ' + G[s][1] : ''))}">${esc(s)}${(G[s] || [])[1] ? ' <i>T' + G[s][1] + '</i>' : ''}</span>`).join('')}</div>` : ''}</div></div>`;
}
function levGems(c) {
  const G = E.data.gems;
  const mine = [...new Set((c.skills || []).flatMap((s) => s.gems.map((g) => g.name)))].filter((n) => G[n]);
  const b = c.buildId && findBuild(c.buildId);
  if (!mine.length && b && G[b.skill]) mine.push(b.skill);
  const order = mine.map((n) => [n, G[n]]).sort((a, b) => a[1][1] - b[1][1] || (a[1][0] === 's') - (b[1][0] === 's'));
  const q = E.gemQ.trim().toLowerCase();
  const found = q.length > 1 ? Object.entries(G).filter(([n]) => n.toLowerCase().includes(q)).slice(0, 12) : [];
  return `<div class="two-col">
    <section class="panel stack"><div class="label">Your build's gems, in the order you can get them</div>
      ${order.length ? order.map(([n, g]) => gemRow(n, g, { mine: true })).join('') : `<p class="muted" style="margin:0">Import your character (Characters > Import) or pick a build, and its gems show up here with the uncut gem level you need for each.</p>`}
      <p class="muted small" style="margin:0">Tier = the level of Uncut Gem you need. Higher-level areas drop higher-level uncut gems. Supports also come as uncut support gems of that tier. From the game's data.</p></section>
    <section class="panel stack"><div class="label">Look up any gem</div>
      <label class="search">${icon('search')}<input type="search" data-x="gem-q" placeholder="Gem name (e.g. Spark)" value="${esc(E.gemQ)}"></label>
      <div id="gem-found">${found.map(([n, g]) => gemRow(n, g)).join('') || (q.length > 1 ? '<p class="muted">No gem with that name.</p>' : '')}</div></section></div>`;
}
function allBosses() {
  const out = [];
  for (const a of (WD.data && WD.data.acts) || []) for (const z of a.zones) for (const b of z.bosses || []) out.push({ name: b, where: `${z.name}, Act ${a.act}`, act: a.act });
  for (const h of (AT.data && AT.data.hubs) || []) if (h.boss) out.push({ name: h.boss, where: `${h.name} (${h.content})`, act: 99 });
  const seen = new Set(); return out.filter((b) => !seen.has(b.name) && seen.add(b.name));
}
const BOSS_WORDS = /(slam|beam|charge|leap|jump|dodge|avoid|phase|summon|spin|sweep|wave|pool|ground|projectile|explod|nova|stun|grab|roll|teleport|immune|enrage|slow|freez|ignit|shock|poison|bleed|run|move away|stand|telegraph|attack|deals?|beware|careful|minions|adds|flee|cleave)/i;
function levBosses() {
  if (!needData([AT.data, loadAtlasData])) return '<div class="empty">Loading bosses…</div>';
  const list = allBosses(), sel = E.bossSel || (list[0] && list[0].name), info = E.boss[sel];
  return `<div class="two-col wide-right">
    <aside class="panel stack boss-list">${list.map((b) => `<button class="note-item ${b.name === sel ? 'on' : ''}" data-act="x-boss" data-n="${esc(b.name)}"><b>${esc(b.name)}</b><span class="muted small">${esc(b.where)}</span></button>`).join('')}</aside>
    <section class="panel stack">${sel ? `<div class="row"><h2 class="h2 grow">${esc(sel)}</h2><button class="btn small ghost" data-act="x-boss-wiki" data-n="${esc(sel)}">${icon('ext')} Wiki page</button></div>
      ${E.bossBusy === sel ? '<div class="boot-ring small"></div><p class="muted">Reading the wiki…</p>'
        : info ? (info.tips.length ? `<div class="label">What to watch out for</div><ul class="tips">${info.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p class="muted">The wiki has no fight notes for this boss yet.</p>`) +
          `<p class="muted small">Short notes from <a href="#" data-act="x-boss-wiki" data-n="${esc(sel)}">${esc(info.title || sel)}</a> on poe2wiki.net (CC BY-NC-SA). Saved on this PC.</p>`
        : `<button class="btn primary" data-act="x-boss-load" data-n="${esc(sel)}">${icon('book')} Get fight tips from the wiki</button>`}` : '<p class="muted">No bosses found.</p>'}</section></div>`;
}
async function loadBoss(name) {
  E.bossBusy = name; render();
  try {
    const r = await bridge.kb.search(name, { pages: 1, chars: 9000 });
    const page = (r.results || [])[0];
    const sents = page ? page.text.replace(/\n/g, ' . ').split(/(?<=[.!?])\s+/).map((s) => s.replace(/^[\s.]+/, '').trim()).filter((s) => s.length > 30 && s.length < 260) : [];
    const tips = sents.filter((s) => BOSS_WORDS.test(s)).slice(0, 8);
    E.boss[name] = { tips, title: page && page.title };
    save({ bossNotes: { ...(S.data.bossNotes || {}), [name]: E.boss[name] } });
  } catch (e) { toast('Could not reach the wiki: ' + e.message, true); }
  E.bossBusy = null; render();
}
function levStart() {
  const st = S.data.leagueStart || { items: LEAGUE_START.map((t) => ({ t, d: false })) };
  const d = st.items.filter((x) => x.d).length;
  return `<section class="panel stack"><div class="row"><b class="grow">${d} of ${st.items.length} done</b><button class="btn small ghost" data-act="x-ls-reset">${icon('refresh')} New league (untick all)</button></div>${bar(pct(d, st.items.length))}
    ${st.items.map((x, i) => `<label class="check ${x.d ? 'done' : ''}"><input type="checkbox" data-chg="x-ls" data-i="${i}" ${x.d ? 'checked' : ''}><span class="t">${esc(x.t)}</span><button class="x" data-act="x-ls-del" data-i="${i}" aria-label="Remove">${icon('x')}</button></label>`).join('')}
    <form class="row" data-form="x-ls-add"><input class="input grow" name="t" placeholder="Add your own step" required><button class="btn">${icon('plus')} Add</button></form></section>`;
}

// ======================= ITEMS =======================
function viewItems() {
  if (!needData([E.data, loadExtras], [ITEMS.data, loadItems], [CR.data, loadCraft])) return '<div class="empty">Loading item data…</div>';
  const tab = E.tab.items;
  return hero('bag', 'Items', 'Check an item or a waystone, keep a wishlist, and tick off every unique you find. Copy an item in the game with Ctrl+C and paste it here.') +
    xTabs('items', [['check', 'Item check', 'search'], ['way', 'Waystone check', 'atlas'], ['wish', 'Wishlist', 'bookmark'], ['uniques', 'Unique collection', 'star']]) +
    (tab === 'check' ? itemCheck() : tab === 'way' ? wayCheck() : tab === 'wish' ? wishList() : uniqueList());
}
// mod tiers: match a mod line to the game's mod list and say which tier it rolled
let MOD_IDX = null;
function modIndex() {
  if (MOD_IDX) return MOD_IDX;
  MOD_IDX = [];
  const byKey = new Map();
  for (const [id, m] of Object.entries(CR.data.mods)) {
    const key = m[0].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(\.\d+)?/g, '#');
    if (!byKey.has(key)) byKey.set(key, { key, re: null, ids: [] });
    byKey.get(key).ids.push(id);
  }
  for (const v of byKey.values()) {
    const sample = CR.data.mods[v.ids[0]][0];
    const src = sample.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '\u0001').replace(/-?\d+(\.\d+)?/g, '\u0001').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\u0001/g, '(-?[\\d.]+)');
    try { v.re = new RegExp('^' + src + '$', 'i'); } catch (_) { continue; }
    MOD_IDX.push(v);
  }
  return MOD_IDX;
}
function modTier(text, base) {
  const t = String(text).replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured)\)$/i, '').trim();
  const pool = base && CR.data.bases[base] != null ? CR.data.pools[CR.data.bases[base]] : null;
  const inPool = pool ? new Set([...pool.p, ...pool.s]) : null;
  for (const v of modIndex()) {
    const m = v.re.exec(t); if (!m) continue;
    let ids = v.ids; if (inPool) { const f = ids.filter((id) => inPool.has(id)); if (f.length) ids = f; }
    const vals = m.slice(1).map(Number);
    // same group, best (highest level) first = tier 1
    const grp = CR.data.mods[ids[0]][2];
    const tiers = Object.entries(CR.data.mods).filter(([id, x]) => x[2] === grp && (!inPool || inPool.has(id) || ids.includes(id)) && x[0].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(\.\d+)?/g, '#') === v.key).sort((a, b) => b[1][3] - a[1][3]);
    let hit = null;
    for (let i = 0; i < tiers.length; i++) {
      const ranges = [...tiers[i][1][0].matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map((r) => [+r[1], +r[2]]);
      if (ranges.length && ranges.every((r, k) => vals[k] == null || (vals[k] >= Math.min(r[0], r[1]) - 0.001 && vals[k] <= Math.max(r[0], r[1]) + 0.001))) { hit = { tier: i + 1, of: tiers.length, kind: tiers[i][1][1], lvl: tiers[i][1][3], range: tiers[i][1][0] }; break; }
    }
    if (hit) return hit;
    return { tier: null, of: tiers.length, kind: CR.data.mods[ids[0]][1] };
  }
  return null;
}
function itemCheck() {
  const r = E.check;
  return `<div class="two-col">
    <section class="panel stack"><div class="label">Paste an item</div>
      <textarea class="input" rows="12" data-x="check-text" placeholder="In the game, hover an item and press Ctrl+C. Then paste it here with Ctrl+V.">${esc(E.checkText)}</textarea>
      <div class="row"><button class="btn primary" data-act="x-check">${icon('search')} Check it</button><button class="btn ghost" data-act="x-check-paste">${icon('copy')} Paste from clipboard</button></div>
      <p class="muted small" style="margin:0">The app only reads what you paste. It never reads the game or your clipboard by itself.</p></section>
    <section class="panel stack">${r ? (r.error ? `<p class="bad">${esc(r.error)}</p>` : `
      <div class="row"><h2 class="h2 grow" style="color:var(--r-${(r.item.rarity || 'normal').toLowerCase()})">${esc(r.item.name)}</h2>${r.item.base && r.item.base !== r.item.name ? `<span class="muted">${esc(r.item.base)}</span>` : ''}</div>
      <div class="mods">${[...r.item.implicits.map((m) => ({ ...m, imp: true })), ...r.item.mods].map((m) => { const t = m.imp ? null : modTier(m.text, r.base); return `<div class="mod-line">${t && t.tier ? `<span class="tier t${Math.min(t.tier, 5)}" title="${esc(t.range || '')}">${t.kind === 'p' ? 'P' : 'S'}${t.tier}<small>/${t.of}</small></span>` : `<span class="tier none">${m.imp ? 'imp' : '—'}</span>`}<span>${esc(m.text)}</span></div>`; }).join('')}</div>
      <p class="muted small" style="margin:0">P = prefix, S = suffix. The number is the tier: 1 is the best roll the game has for that mod (out of the total shown).</p>
      <div class="label">What Larry thinks</div><div class="larry-say">${md(r.say)}</div>
      <div class="row"><button class="btn" data-act="x-check-trade">${icon('trade')} Find similar on trade</button><button class="btn ghost" data-act="x-check-wish">${icon('bookmark')} Add to wishlist</button></div>`)
      : `<div class="empty">${icon('search')}<div>Paste an item to see every mod's tier and how it compares to what you wear.</div></div>`}</section></div>`;
}
function larryCtx() {
  return { char: cur(), items: ITEMS.data, tree: T.data, atlas: AT.data, builds: allBuilds(), pack: L.pack, acts: WD.data, mem: L.mem || {}, quests: (T.data && T.data.quests) || E.quests, craft: CR.data, world: WD.data, popularity: S.builds.popularity };
}
function runCheck() {
  const text = E.checkText.trim();
  if (!text) { E.check = { error: 'Paste an item first.' }; render(); return; }
  const it = LarryBrain.parseGameItem(text);
  if (!it) { E.check = { error: "That doesn't look like an item copied from the game. Hover the item in the game, press Ctrl+C, then paste here." }; render(); return; }
  it.implicits = it.implicits || []; it.mods = it.mods || [];
  const base = ITEMS.data.bases[it.base] ? it.base : Object.keys(ITEMS.data.bases).find((b) => it.base.endsWith(b)) || it.base;
  let say = '';
  try { say = LarryBrain.compareItem(larryCtx(), it); } catch (e) { say = 'I could not compare this one: ' + e.message; }
  E.check = { item: it, base, say };
  render();
}
// ---------- waystone danger check ----------
const WAY_RULES = [
  [/maximum Player Resistances/i, 3, () => 'Lowers your max resistances: every element hits harder.'],
  [/Players have .*less Recovery|reduced (Life|Mana|Energy Shield) Recovery|less Life Recovery|Recovery Rate/i, 2, () => 'You heal less here.'],
  [/Monsters? .*Critical (Hit|Strike)/i, 2, (p) => (p.es ? 'Big crits on an energy shield build can one-shot you.' : 'Monster crits hit very hard.')],
  [/Monster Damage Penetrates|Monster.*Penetrat/i, 2, () => 'Monster elemental hits ignore part of your resistances.'],
  [/increased Monster Damage|Monsters deal .*extra/i, 1, () => 'Monsters hit harder.'],
  [/Monster Elemental Resistances/i, 2, (p) => (p.elements.some((e) => ['fire', 'cold', 'lightning'].includes(e)) ? 'Your elemental damage will feel weaker.' : 'Mostly fine for your build.')],
  [/Monsters are Armoured|Monsters have .*Armour/i, 2, (p) => (p.elements[0] === 'physical' || p.attack ? 'Your physical hits do less damage.' : 'Mostly fine for your build.')],
  [/Monsters have .*Evasion|Monsters are Evasive/i, 2, (p) => (p.attack ? 'Your attacks will miss more.' : 'Fine for spells.')],
  [/effect of Curses|Curses on Monsters/i, 1, (p) => (p.curse ? 'Your curses are weaker.' : 'You do not use curses, so this is fine.')],
  [/Leech/i, 2, (p) => (p.leech ? 'Your life leech works worse here.' : 'Fine: you do not rely on leech.')],
  [/Energy Shield/i, 1, (p) => (p.es ? 'Hurts your energy shield.' : 'Fine for a life build.')],
  [/Chilled Ground|Ignited Ground|Shocked Ground|patches of/i, 1, () => 'Ground effects: keep moving.'],
  [/Elemental Ailment|Ailment Application|Monsters inflict/i, 1, () => 'More freezes, shocks and ignites on you.'],
  [/increased Monster (Attack|Cast|Movement) Speed|Monsters have .*increased (Attack|Cast|Movement) Speed/i, 1, () => 'Faster monsters.'],
  [/Monsters? .*(Life|Energy Shield)/i, 1, () => 'Monsters take longer to kill.'],
  [/Players are Cursed|Players have .*reduced|Players have .*less/i, 2, () => 'A penalty on you.'],
  [/Monsters? .*(Chain|additional Projectiles)/i, 1, () => 'More projectiles flying at you.'],
  [/Area contains .*additional|increased (Rarity|Quantity)|Pack size|Rare Monsters|Magic Monsters|Experience/i, -1, () => 'A reward mod: good.']
];
function wayCheck() {
  const r = E.way, p = buildProfile();
  return `<div class="two-col">
    <section class="panel stack"><div class="label">Paste a waystone (or a tablet)</div>
      <textarea class="input" rows="12" data-x="way-text" placeholder="Hover the waystone in the game, press Ctrl+C, paste it here.">${esc(E.wayText)}</textarea>
      <div class="row"><button class="btn primary" data-act="x-way">${icon('shield')} Check it for my build</button><button class="btn ghost" data-act="x-way-paste">${icon('copy')} Paste from clipboard</button></div>
      <p class="muted small" style="margin:0">Your build: ${p.skillNames.length ? esc(p.skillNames.slice(0, 4).join(', ')) : 'no gems imported yet'}${p.elements.length ? ' · ' + p.elements.map(esc).join(', ') : ''}${p.es ? ' · energy shield' : ''}. Import your character so this is about you.</p></section>
    <section class="panel stack">${r ? (r.error ? `<p class="bad">${esc(r.error)}</p>` : `
      <div class="verdict v${r.level}">${r.level === 3 ? `${icon('x')} Skip it or reroll it` : r.level === 2 ? `${icon('info')} Careful` : `${icon('check')} Safe to run`}</div>
      ${r.lines.map((l) => `<div class="mod-line"><span class="tier ${l.w >= 3 ? 't1' : l.w === 2 ? 't3' : l.w < 0 ? 'good' : 'none'}">${l.w >= 3 ? 'Danger' : l.w === 2 ? 'Careful' : l.w < 0 ? 'Bonus' : 'OK'}</span><span><b>${esc(l.text)}</b><br><span class="muted small">${esc(l.why)}</span></span></div>`).join('')}`)
      : `<div class="empty">${icon('atlas')}<div>Paste a waystone to see which mods are dangerous for your build.</div></div>`}</section></div>`;
}
function runWay() {
  const s = E.wayText.replace(/\r/g, '');
  if (!s.trim()) { E.way = { error: 'Paste a waystone first.' }; render(); return; }
  const p = buildProfile();
  const lines = s.split('\n').map((l) => l.trim().replace(/\s*\((implicit|enchant|rune)\)$/i, '')).filter((l) => l && !/^(Item Class|Rarity|Waystone Tier|Map Tier|Item Level|Requires|Quality|Revives|Area Level|Monster Pack Size|Magic Monsters|Rare Monsters|Item Rarity|Item Quantity|--------|Corrupted|Travel to|Can be used|Right click|Place into)/i.test(l) && /[a-z]/i.test(l));
  const out = [];
  for (const l of lines.slice(2)) {
    const rule = WAY_RULES.find(([re]) => re.test(l));
    if (!rule) { if (/\d|Monster|Player|Area/i.test(l)) out.push({ text: l, w: 0, why: 'No known danger for your build.' }); continue; }
    let w = rule[1]; const why = rule[2](p);
    if (/fine|Mostly fine/i.test(why) && w > 0) w = 0;
    out.push({ text: l, w, why });
  }
  if (!out.length) { E.way = { error: 'No mods found. Paste the whole waystone text (Ctrl+C in the game).' }; render(); return; }
  out.sort((a, b) => b.w - a.w);
  const level = out.some((x) => x.w >= 3) ? 3 : out.filter((x) => x.w === 2).length >= 2 ? 2 : out.some((x) => x.w === 2) ? 2 : 1;
  E.way = { lines: out, level }; render();
}
// ---------- wishlist ----------
function wishList() {
  const list = S.data.wishlist || [];
  return `<section class="panel stack">
    <form class="row wrap" data-form="x-wish"><input class="input grow" name="name" placeholder="Item or unique name (e.g. Astramentis)" required list="wish-names"><input class="input" name="max" placeholder="Most I'd pay (e.g. 2 divine)" style="max-width:200px"><input class="input grow" name="note" placeholder="Note (stats I want)"><button class="btn primary">${icon('plus')} Add</button></form>
    <datalist id="wish-names">${Object.keys(E.data.uniques).slice(0, 600).map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
    ${list.length ? list.map((w, i) => `<div class="wish ${w.got ? 'done' : ''}"><label class="row grow"><input type="checkbox" data-chg="x-wish-got" data-i="${i}" ${w.got ? 'checked' : ''}><span class="grow"><b>${esc(w.name)}</b>${w.max ? ` <span class="pill">max ${esc(w.max)}</span>` : ''}${w.note ? `<br><span class="muted small">${esc(w.note)}</span>` : ''}</span></label>
      <button class="btn small" data-act="x-wish-trade" data-i="${i}">${icon('trade')} Search trade</button><button class="btn small icon ghost" data-act="x-wish-del" data-i="${i}" aria-label="Remove">${icon('x')}</button></div>`).join('')
      : `<div class="empty">${icon('bookmark')}<div>Add the items you are hunting for. One click opens the official trade site with the search filled in.</div></div>`}</section>`;
}
// ---------- unique collection ----------
function uniqueList() {
  const U = E.data.uniques, have = S.data.uniquesFound || {}, icons = ITEMS.data.uniques || {};
  const q = E.uq.trim().toLowerCase();
  const names = Object.keys(U).sort().filter((n) => (E.uqCls === 'All' || U[n] === E.uqCls) && (!q || n.toLowerCase().includes(q)));
  const total = Object.keys(U).length, got = Object.keys(have).filter((n) => U[n]).length;
  const bySlot = {}; for (const [n, c] of Object.entries(U)) { bySlot[c] = bySlot[c] || [0, 0]; bySlot[c][1]++; if (have[n]) bySlot[c][0]++; }
  return `<section class="panel stack" style="margin-bottom:12px"><div class="row"><b class="grow">${got} of ${total} uniques found</b><span class="muted">${pct(got, total)}%</span></div>${bar(pct(got, total))}
    <div class="slot-prog">${Object.entries(bySlot).sort().map(([c, [a, b]]) => `<button class="pill ${E.uqCls === c ? 'on' : ''}" data-act="x-uq-cls" data-c="${esc(c)}">${esc(c)} ${a}/${b}</button>`).join('')}<button class="pill ${E.uqCls === 'All' ? 'on' : ''}" data-act="x-uq-cls" data-c="All">All</button></div></section>
    <div class="row" style="margin-bottom:10px"><label class="search grow">${icon('search')}<input type="search" data-x="uq" placeholder="Search uniques" value="${esc(E.uq)}"></label></div>
    <div class="uq-grid">${names.slice(0, 400).map((n) => { const ic = icons[n]; return `<label class="uq ${have[n] ? 'got' : ''}" title="${esc(U[n])}"><input type="checkbox" data-chg="x-uq" data-n="${esc(n)}" ${have[n] ? 'checked' : ''}>${ic ? `<img src="items/${esc(ic.i)}" alt="" loading="lazy">` : `<span class="uq-ph">${icon('star')}</span>`}<span>${esc(n)}</span></label>`; }).join('')}</div>
    ${names.length > 400 ? `<p class="muted">Showing 400 of ${names.length}. Search to narrow it down.</p>` : ''}`;
}

// ======================= BUILD CHECK =======================
function viewBuildCheck() {
  if (!needData([E.data, loadExtras], [ITEMS.data, loadItems])) return '<div class="empty">Loading…</div>';
  const tab = E.tab.bc;
  return hero('shield', 'Build Check', 'Follow a guide, compare your gear and tree with it, check resistances, pick runes and see what a patch changed for your build.') +
    xTabs('bc', [['guide', 'Guide', 'tree'], ['gear', 'Gear vs guide', 'helm'], ['respec', 'Respec', 'refresh'], ['res', 'Resists', 'shield'], ['runes', 'Runes', 'gem'], ['patch', 'Patch notes', 'note'], ['card', 'Share card', 'image']]) +
    (tab === 'guide' ? bcGuide() : tab === 'gear' ? bcGear() : tab === 'respec' ? bcRespec() : tab === 'res' ? bcRes() : tab === 'runes' ? bcRunes() : tab === 'patch' ? bcPatch() : bcCard());
}
const guideOf = (c = cur()) => c.guide || null;
function bcGuide() {
  const c = cur(), g = guideOf(c);
  const taken = new Set((c.passives || {}).taken || []);
  const miss = g ? g.taken.filter((id) => !taken.has(id)) : [];
  const nodes = T.data && T.data.nodes;
  const nm = (id) => { const n = nodes && nodes[id]; return n ? n[3] : '#' + id; };
  const order = g && T.data ? guideOrder(c, g).slice(0, 14) : [];
  return `<div class="two-col">
    <section class="panel stack"><div class="label">Load a guide's Path of Building</div>
      <p class="muted small" style="margin:0">Most guides link a Path of Building (pobb.in, poe.ninja, pastebin) or show a long code. Paste the link or the code.</p>
      <form class="stack" data-form="x-guide"><textarea class="input" name="code" rows="4" placeholder="https://pobb.in/... or the long code" required></textarea>
        <input class="input" name="name" placeholder="Guide name (optional)"><button class="btn primary" ${E.guideBusy ? 'disabled' : ''}>${icon('import')} ${E.guideBusy ? 'Loading…' : 'Load guide'}</button></form>
      ${g ? `<div class="guide-card"><b>${esc(g.name)}</b><span class="muted small">${esc(g.asc || g.cls || '')} · level ${g.level} · ${g.taken.length} passives · ${g.gear.length} items · loaded ${esc(timeAgo(g.at))}</span>
        <div class="row"><button class="btn small primary" data-act="x-guide-follow">${icon('tree')} Follow it on the tree</button><button class="btn small ghost" data-act="x-guide-clear">${icon('x')} Remove</button></div></div>` : ''}</section>
    <section class="panel stack">${g ? `<div class="row"><b class="grow">${g.taken.length - miss.length} of ${g.taken.length} guide passives taken</b><span class="muted">${miss.length} to go</span></div>${bar(pct(g.taken.length - miss.length, g.taken.length))}
      <div class="label">Take these next, in this order</div>
      ${T.data ? (order.length ? `<ol class="next-order">${order.map((id) => `<li><button class="link" data-act="x-tree-go" data-id="${id}">${esc(nm(id))}</button></li>`).join('')}</ol>` : '<p class="good">You have every passive the guide takes.</p>')
        : `<button class="btn" data-act="x-load-tree">${icon('tree')} Load the tree to work out the order</button>`}
      <p class="muted small" style="margin:0">The order is a suggestion: the closest guide passives first, so you never walk into a dead end. "Follow it on the tree" marks every missing guide passive as Planned and makes the next ones glow.</p>`
      : `<div class="empty">${icon('tree')}<div>Load a guide to see which passives to take next, what gear you are missing and how far you are.</div></div>`}</section></div>`;
}
// Suggested order: grow out from what you have, always taking the closest missing guide passive.
function guideOrder(c, g) {
  const N = T.data.nodes, cls = T.data.classes.find((x) => x.name === (c.cls || g.cls)) || T.data.classes[0];
  const adj = {}; for (const e of T.data.edges) { (adj[e[0]] = adj[e[0]] || []).push(e[1]); (adj[e[1]] = adj[e[1]] || []).push(e[0]); }
  const have = new Set([...((c.passives || {}).taken || []), cls.start]);
  const asc = cls.asc.find((a) => a.name === (c.asc || g.asc)); if (asc && asc.start) have.add(asc.start);
  const want = new Set(g.taken.filter((id) => !have.has(id) && N[id]));
  const out = [];
  while (want.size && out.length < 200) {
    // breadth-first from everything we have, through guide nodes only
    const seen = new Set(have), q = [...have]; let hit = null;
    while (q.length && !hit) { const cur = q.shift(); for (const a of adj[cur] || []) { if (seen.has(a) || !want.has(a)) continue; hit = a; break; } }
    if (!hit) break;
    out.push(hit); have.add(hit); want.delete(hit);
  }
  return out;
}
async function loadGuide(code, name) {
  E.guideBusy = true; render();
  try {
    const r = await bridge.pobFetch(code); if (!r.ok) throw new Error(r.error);
    const p = await bridge.parsePob(r.code);
    const g = { name: name || `${p.asc || p.cls} guide`, cls: CLASSES.includes(p.cls) ? p.cls : ascClass(p.asc) || p.cls, asc: p.asc, level: p.level, taken: p.taken, gear: p.gear, skills: p.skills, stats: p.stats, at: Date.now() };
    saveChar({ guide: g });
    toast(`Guide loaded: ${g.taken.length} passives, ${g.gear.length} items.`);
    loadTreeData().then(() => render());
  } catch (e) { toast('Could not load that guide: ' + e.message, true); }
  E.guideBusy = false; render();
}
function followGuide() {
  const c = cur(), g = guideOf(c); if (!g) return;
  const taken = new Set((c.passives || {}).taken || []);
  saveChar({ passives: { ...(c.passives || {}), planned: g.taken.filter((id) => !taken.has(id)) } });
  if (!c.cls && g.cls) saveChar({ cls: g.cls });
  if (!c.asc && g.asc) saveChar({ asc: g.asc });
  S.treeMode = 'taken'; S.view = 'tree'; render();
  toast('Guide passives marked as Planned. The glowing ones are next.');
}
// ---------- gear vs guide ----------
const KEY_STATS = [['Life', /to maximum Life/i], ['Energy Shield', /to maximum Energy Shield/i], ['Mana', /to maximum Mana/i], ['Spirit', /to Spirit/i], ['Fire res', /to (Fire|all Elemental) Resistances?/i], ['Cold res', /to (Cold|all Elemental) Resistances?/i], ['Lightning res', /to (Lightning|all Elemental) Resistances?/i], ['Chaos res', /to Chaos Resistance/i], ['Strength', /to (Strength|all Attributes)/i], ['Dexterity', /to (Dexterity|all Attributes)/i], ['Intelligence', /to (Intelligence|all Attributes)/i], ['Movement speed', /increased Movement Speed/i]];
function statTotals(items) {
  const t = Object.fromEntries(KEY_STATS.map(([k]) => [k, 0]));
  for (const it of items || []) for (const m of [...(it.implicits || []), ...(it.mods || []), ...(it.enchants || [])]) {
    const v = parseFloat((String(m.text).match(/[+-]?\d+(\.\d+)?/) || [0])[0]) || 0;
    for (const [k, re] of KEY_STATS) if (re.test(m.text)) t[k] += v;
  }
  return t;
}
const modKey = (t) => String(t).replace(/[+-]?\d+(\.\d+)?/g, '#').toLowerCase();
function bcGear() {
  const c = cur(), g = guideOf(c);
  if (!g) return `<div class="empty">${icon('helm')}<div>Load a guide first (Guide tab), then this shows what your gear is missing.</div></div>`;
  const mine = c.equip || [], a = statTotals(mine), b = statTotals(g.gear);
  const slots = [...new Set([...g.gear.map((x) => x.slot), ...mine.map((x) => x.slot)])].filter(Boolean);
  return `<section class="panel stack" style="margin-bottom:12px"><div class="label">Totals from gear</div>
    <table class="cmp"><tr><th></th><th>You</th><th>Guide</th><th></th></tr>${KEY_STATS.map(([k]) => { const d = Math.round(a[k] - b[k]); return b[k] || a[k] ? `<tr><td>${k}</td><td>${Math.round(a[k])}</td><td>${Math.round(b[k])}</td><td class="${d < 0 ? 'bad' : 'good'}">${d < 0 ? d : d > 0 ? '+' + d : '✓'}</td></tr>` : ''; }).join('')}</table></section>
    <div class="gear-cmp">${slots.map((s) => {
      const gi = g.gear.find((x) => x.slot === s), mi = mine.find((x) => x.slot === s);
      const have = new Set([...(mi ? [...(mi.implicits || []), ...(mi.mods || [])] : [])].map((m) => modKey(m.text)));
      const missing = gi ? (gi.mods || []).filter((m) => !have.has(modKey(m.text))) : [];
      return `<div class="panel stack"><div class="row"><b class="grow">${esc(s)}</b>${gi && gi.rarity === 'UNIQUE' && (!mi || mi.name !== gi.name) ? '<span class="pill bad">Guide uses a unique</span>' : ''}</div>
        <div class="muted small">You: <b>${esc(mi ? mi.name : 'empty')}</b> · Guide: <b>${esc(gi ? gi.name : '—')}</b></div>
        ${missing.length ? `<div class="label">Guide has, you don't</div>${missing.slice(0, 6).map((m) => `<div class="mod-line"><span class="tier none">+</span><span>${esc(m.text)}</span></div>`).join('')}` : gi ? '<span class="good small">Has the same kinds of mods.</span>' : ''}</div>`;
    }).join('')}</div>`;
}
// ---------- respec helper ----------
function bcRespec() {
  const c = cur(), g = guideOf(c), snaps = c.treeSnaps || [];
  const vs = E.respecVs || (g ? 'guide' : snaps[0] ? 's0' : '');
  const other = vs === 'guide' ? g && g.taken : vs.startsWith('s') && snaps[+vs.slice(1)] ? snaps[+vs.slice(1)].taken : null;
  const N = T.data && T.data.nodes;
  if (!N) { loadTreeData().then(() => render()); return '<div class="empty">Loading the tree…</div>'; }
  const mine = new Set((c.passives || {}).taken || []);
  const isMain = (id) => N[id] && !N[id][6] && N[id][2] !== 4;
  const refund = other ? [...mine].filter((id) => isMain(id) && !other.includes(id)) : [];
  const take = other ? other.filter((id) => isMain(id) && !mine.has(id)) : [];
  const row = (id) => `<li><button class="link" data-act="x-tree-go" data-id="${id}">${esc(N[id][3])}</button>${N[id][2] === 1 ? ' <span class="pill tiny">Notable</span>' : N[id][2] === 2 ? ' <span class="pill tiny">Keystone</span>' : ''}</li>`;
  return `<section class="panel stack" style="margin-bottom:12px"><div class="row wrap"><span>Compare my tree with</span>
      <select class="select input" data-chg="x-respec-vs" style="max-width:320px">${g ? `<option value="guide" ${vs === 'guide' ? 'selected' : ''}>The guide: ${esc(g.name)}</option>` : ''}${snaps.map((s, i) => `<option value="s${i}" ${vs === 's' + i ? 'selected' : ''}>Saved tree: ${esc(s.name)}</option>`).join('')}</select>
      <div class="grow"></div><button class="btn small" data-act="x-snap-tree">${icon('bookmark')} Save my tree now</button></div>
    ${other ? `<div class="row"><b>${refund.length}</b>&nbsp;to refund · <b>${take.length}</b>&nbsp;to take</div>` : '<p class="muted" style="margin:0">Load a guide or save your tree first. Then switch builds without guessing which points to move.</p>'}</section>
    ${other ? `<div class="two-col"><section class="panel stack"><div class="label">Refund these (${refund.length})</div><ul class="plain">${refund.map(row).join('') || '<li class="muted">Nothing to refund.</li>'}</ul></section>
      <section class="panel stack"><div class="label">Take these (${take.length})</div><ul class="plain">${take.map(row).join('') || '<li class="muted">Nothing new to take.</li>'}</ul></section></div>` : ''}`;
}
// ---------- resist planner ----------
function bcRes() {
  const c = cur(), t = statTotals(c.equip || []), st = c.stats || {}, extra = c.resExtra || {};
  const rows = [['Fire', 'Fire res', 'FireResist'], ['Cold', 'Cold res', 'ColdResist'], ['Lightning', 'Lightning res', 'LightningResist'], ['Chaos', 'Chaos res', 'ChaosResist']];
  const pen = +(c.resPenalty || 0), sheet = st.FireResist != null;
  return `<section class="panel stack"><p class="muted small" style="margin:0">${sheet ? 'Your last import (poe.ninja or Path of Building) already counts everything: gear, passives, quest rewards and penalties. Plan changes with the Extra box (for example a new ring with +30% fire).' : 'Gear numbers come from your imported items. Add anything else (passives, quest rewards, charms) in Extra, and any resistance penalty your character sheet shows.'} The usual cap is 75%.</p>
    ${sheet ? '' : `<label class="field" style="max-width:220px"><span>Penalty (if any)</span><input class="input" type="number" data-chg="x-res-pen" value="${pen}" placeholder="0"></label>`}
    <table class="cmp res"><tr><th></th><th>${sheet ? 'Now (sheet)' : 'Gear'}</th><th>From gear</th><th>Extra</th><th>Total</th><th>Cap 75%</th></tr>${rows.map(([n, k, sk]) => {
      const ex = +(extra[n] || 0), base = sheet ? +st[sk] || 0 : t[k] - pen, tot = Math.round(base + ex), cap = 75;
      return `<tr><td>${n}</td><td>${Math.round(base)}%</td><td class="muted">${Math.round(t[k])}%</td><td><input class="input tiny" type="number" data-chg="x-res-extra" data-k="${n}" value="${ex}"></td><td class="${tot >= cap ? 'good' : n === 'Chaos' ? '' : 'bad'}"><b>${tot}%</b></td><td>${tot >= cap ? `capped${tot > cap ? ` (+${tot - cap} spare)` : ''}` : `needs ${cap - tot}% more`}</td></tr>`;
    }).join('')}</table></section>`;
}
// ---------- rune and soul core picker ----------
const SLOT_CAT = (it) => { const c = (ITEMS.data.bases[it.base] || {}).c || it.slot || ''; if (/Body/.test(c)) return ['Body Armour', 'Armour']; if (/Helmet/.test(c)) return ['Helmet', 'Armour']; if (/Glove/.test(c)) return ['Gloves', 'Armour']; if (/Boot/.test(c)) return ['Boots', 'Armour']; if (/Shield|Buckler|Focus/.test(c)) return [c, 'Armour', 'Shield']; if (/Wand|Staff|Sceptre/.test(c)) return ['Caster', 'Caster Weapon', 'Wand', 'Staff']; if (/Bow|Crossbow|Spear|Quarterstaff|Mace|Sword|Axe|Dagger|Claw|Flail|Talisman/.test(c)) return ['Martial Weapon', 'Weapon', c]; return [c]; };
function runeScore(text, p) {
  let s = 0; const t = text.toLowerCase();
  for (const el of p.elements) if (t.includes(el)) s += 3;
  if (p.attack && /attack|accuracy|weapon/.test(t)) s += 2; if (p.spell && /spell|cast/.test(t)) s += 2;
  if (p.minion && /minion/.test(t)) s += 3; if (p.crit && /critical/.test(t)) s += 2;
  if (p.es ? /energy shield/.test(t) : /maximum life|life regeneration|\blife\b/.test(t)) s += 2;
  if (/resistance/.test(t)) s += 1; if (/spirit/.test(t)) s += 1; if (/movement speed/.test(t)) s += 1;
  return s;
}
function bcRunes() {
  const c = cur(), p = buildProfile(c), R = E.data.runes, lv = c.level || 1;
  const socketed = (c.equip || []).filter((it) => it.sockets);
  if (!socketed.length) return `<div class="empty">${icon('gem')}<div>None of your imported gear has rune sockets yet. Import your character, or add sockets in the game first.</div></div>`;
  return `<p class="muted small">Ranked for your build (${p.elements.map(esc).join(', ') || 'no element yet'}${p.es ? ', energy shield' : ''}${p.minion ? ', minions' : ''}). Only things you can use at level ${lv} are shown. From the game's data.</p>
    <div class="gear-cmp">${socketed.map((it) => {
      const cats = SLOT_CAT(it);
      const opts = R.filter((r) => r.lvl <= lv).map((r) => { const k = cats.find((x) => r.slots[x]); return k ? { r, text: r.slots[k], s: runeScore(r.slots[k], p) } : null; }).filter(Boolean).sort((a, b) => b.s - a.s || b.r.lvl - a.r.lvl).slice(0, 5);
      return `<div class="panel stack"><div class="row"><b class="grow">${esc(it.slot)}: ${esc(it.name)}</b><span class="muted small">${it.sockets} socket${it.sockets > 1 ? 's' : ''}</span></div>
        <div class="muted small">Now: ${(it.runes || []).map((x) => esc(x || 'empty')).join(', ')}</div>
        ${opts.length ? opts.map((o) => `<div class="mod-line"><span class="tier ${o.r.kind === 'Soul Core' ? 't2' : 't4'}">${esc(o.r.kind === 'Soul Core' ? 'Core' : o.r.kind)}</span><span><b>${esc(o.r.n)}</b> <span class="muted small">lv ${o.r.lvl}</span><br>${esc(o.text)}</span></div>`).join('') : '<p class="muted">No runes fit this slot at your level.</p>'}</div>`;
    }).join('')}</div>`;
}
// ---------- patch notes for your build ----------
function buildTerms(c = cur()) {
  const terms = new Set();
  for (const s of c.skills || []) for (const g of s.gems || []) terms.add(String(g.name).replace(/ (I|II|III|IV|V)$/, ''));
  for (const it of c.equip || []) if (it.rarity === 'UNIQUE') terms.add(it.name);
  if (c.asc) terms.add(c.asc); if (c.cls) terms.add(c.cls);
  const g = guideOf(c); if (g) for (const s of g.skills || []) for (const x of s.gems || []) terms.add(String(x.name).replace(/ (I|II|III|IV|V)$/, ''));
  return [...terms].filter((t) => t && t.length > 2);
}
function bcPatch() {
  const terms = buildTerms();
  if (!E.pn && !E.pnBusy) { loadPatchNotes(); }
  if (E.pnBusy) return '<div class="empty"><div class="boot-ring"></div><div>Reading the official patch notes…</div></div>';
  if (!E.pn || !E.pn.ok) return `<div class="empty">${icon('note')}<div>Could not read the patch notes${E.pn && E.pn.error ? ': ' + esc(E.pn.error) : ''}.</div><button class="btn" data-act="x-pn-reload">${icon('refresh')} Try again</button></div>`;
  const re = terms.length ? new RegExp('\\b(' + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i') : null;
  const hits = E.pn.items.map((n) => ({ n, lines: re ? n.text.split('\n').map((l) => l.trim()).filter((l) => l.length > 8 && re.test(l)) : [] }));
  const total = hits.reduce((a, h) => a + h.lines.length, 0);
  const mark = (l) => esc(l).replace(re, '<mark>$1</mark>');
  return `<section class="panel stack" style="margin-bottom:12px"><div class="row"><span class="grow">Looking for: ${terms.length ? terms.slice(0, 14).map((t) => `<span class="pill">${esc(t)}</span>`).join(' ') : '<span class="muted">import your character first</span>'}</span><button class="btn small ghost" data-act="x-pn-reload">${icon('refresh')} Check again</button></div>
    <b>${total ? `${total} line${total > 1 ? 's' : ''} about your build` : 'Nothing about your build in the latest patch notes.'}</b></section>
    ${hits.filter((h) => h.lines.length).map((h) => `<section class="panel stack" style="margin-bottom:10px"><div class="row"><b class="grow">${esc(h.n.title)}</b><span class="muted small">${esc(h.n.date)}</span><button class="btn small ghost" data-act="open-url" data-u="${esc(h.n.url)}">${icon('ext')} Read all</button></div>
      <ul class="pn">${h.lines.slice(0, 40).map((l) => `<li>${mark(l)}</li>`).join('')}</ul></section>`).join('')}
    <p class="muted small">From the official Path of Exile 2 news on Steam. ${E.pn.items.length} recent posts checked.</p>`;
}
async function loadPatchNotes() { E.pnBusy = true; render(); E.pn = await bridge.kb.patchNotes(); E.pnBusy = false; render(); }
// ---------- share card ----------
function bcCard() {
  return `<section class="panel stack"><p class="muted small" style="margin:0">A picture of your character to post on Discord or anywhere. Nothing is uploaded: save it or copy it, then paste it yourself.</p>
    <canvas id="share-card" width="1200" height="675" class="share-card"></canvas>
    <div class="row"><button class="btn primary" data-act="x-card-copy">${icon('copy')} Copy picture</button><button class="btn" data-act="x-card-save">${icon('down')} Save as PNG</button></div></section>`;
}
function drawCard() {
  const cv = document.getElementById('share-card'); if (!cv) return;
  const c = cur(), ctx = cv.getContext('2d'), col = themeColors(), st = c.stats || {};
  const W = cv.width, H = cv.height;
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#120e0b'); g.addColorStop(1, '#26190f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = col.accent || '#D9AE5E'; ctx.lineWidth = 3; ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.fillStyle = col.accent || '#D9AE5E'; ctx.font = '600 56px Fontin, Georgia, serif'; ctx.fillText(c.name || 'My character', 54, 110);
  ctx.fillStyle = '#e8dccb'; ctx.font = '28px Georgia, serif'; ctx.fillText(`Level ${c.level} ${c.asc || c.cls || ''}`, 56, 156);
  const stats = [['Life', st.Life], ['Energy Shield', st.EnergyShield], ['Mana', st.Mana], ['Spirit', st.Spirit], ['Fire res', st.FireResist != null ? st.FireResist + '%' : null], ['Cold res', st.ColdResist != null ? st.ColdResist + '%' : null], ['Lightning res', st.LightningResist != null ? st.LightningResist + '%' : null], ['Chaos res', st.ChaosResist != null ? st.ChaosResist + '%' : null]].filter((x) => x[1] != null && x[1] !== 0);
  ctx.font = '22px Georgia, serif';
  stats.forEach(([k, v], i) => { const x = 56 + (i % 2) * 260, y = 220 + Math.floor(i / 2) * 44; ctx.fillStyle = '#a89580'; ctx.fillText(k, x, y); ctx.fillStyle = '#fff3df'; ctx.fillText(String(typeof v === 'number' ? Math.round(v) : v), x + 160, y); });
  const skills = (c.skills || []).filter((s) => s.enabled !== false).map((s) => s.gems.filter((x) => !x.support).map((x) => x.name)[0]).filter(Boolean).slice(0, 6);
  ctx.fillStyle = col.accent || '#D9AE5E'; ctx.font = '600 24px Georgia, serif'; ctx.fillText('Skills', 56, 420);
  ctx.fillStyle = '#e8dccb'; ctx.font = '22px Georgia, serif'; skills.forEach((s, i) => ctx.fillText('• ' + s, 56, 456 + i * 32));
  const RC = { UNIQUE: '#c98a3a', RARE: '#e6d36b', MAGIC: '#8888ff', NORMAL: '#c8c8c8' };
  ctx.fillStyle = col.accent || '#D9AE5E'; ctx.font = '600 24px Georgia, serif'; ctx.fillText('Gear', 640, 110);
  ctx.font = '21px Georgia, serif';
  (c.equip || []).filter((it) => !/Flask|Charm/.test(it.slot)).slice(0, 12).forEach((it, i) => { ctx.fillStyle = '#a89580'; ctx.fillText(it.slot, 640, 150 + i * 36); ctx.fillStyle = RC[it.rarity] || '#ddd'; ctx.fillText(String(it.name).slice(0, 26), 800, 150 + i * 36); });
  ctx.fillStyle = '#6f5f4e'; ctx.font = '18px Georgia, serif'; ctx.fillText('POE2 Companion · free fan-made app · not affiliated with Grinding Gear Games', 56, H - 40);
}

// ======================= TRACKER =======================
function viewTracker() {
  if (!needData([AT.data, loadAtlasData])) return '<div class="empty">Loading…</div>';
  const tab = E.tab.track;
  return hero('pulse', 'Tracker', 'Log your maps and loot, see this session, watch your character grow, and tick off the pinnacle bosses.') +
    xTabs('track', [['farm', 'Farming', 'clock'], ['session', 'Session', 'pulse'], ['history', 'History', 'chart'], ['pinnacle', 'Pinnacle bosses', 'skull']]) +
    (tab === 'farm' ? trFarm() : tab === 'session' ? trSession() : tab === 'history' ? trHistory() : trPinnacle());
}
const farm = () => S.data.farm || { runs: [], cur: null };
const CURR = ['Exalted Orb', 'Divine Orb', 'Chaos Orb', 'Regal Orb', 'Gold'];
function farmStats(runs) {
  const t = runs.reduce((a, r) => a + (r.ms || 0), 0);
  const by = {}; for (const r of runs) if (r.value) by[r.cur || 'Exalted Orb'] = (by[r.cur || 'Exalted Orb'] || 0) + r.value;
  const hours = t / 3600000;
  return { n: runs.length, avg: runs.length ? t / runs.length : 0, total: t, by, perHour: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, hours > 0.01 ? v / hours : 0])) };
}
function trFarm() {
  const f = farm(), on = f.cur, s = farmStats(f.runs), now = on ? Date.now() - on.start : 0;
  const names = ((AT.data && AT.data.areas) || []).map((a) => a.name);
  return `<div class="two-col">
    <section class="panel stack"><div class="label">${on ? 'Running now' : 'Start a map'}</div>
      ${on ? `<div class="big-time" id="farm-time">${fmtT(now)}</div><div><b>${esc(on.map || 'Map')}</b></div>
        <form class="stack" data-form="x-farm-end"><div class="row"><input class="input grow" type="number" step="any" name="value" placeholder="Loot value (optional)"><select class="select input" name="cur">${CURR.map((x) => `<option>${x}</option>`).join('')}</select></div>
          <input class="input" name="note" placeholder="Note (e.g. dropped a Divine)"><div class="row"><button class="btn primary grow">${icon('check')} Finish map</button><button type="button" class="btn ghost" data-act="x-farm-cancel">Cancel</button></div></form>`
        : `<form class="stack" data-form="x-farm-start"><input class="input" name="map" list="farm-maps" placeholder="Which map? (optional)"><datalist id="farm-maps">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist><button class="btn primary">${icon('clock')} Start timer</button></form>`}
      <p class="muted small" style="margin:0">You press start and finish yourself. The app never watches the game.</p></section>
    <section class="panel stack"><div class="label">Totals</div>
      <div class="stats3"><div><b>${s.n}</b><span>maps</span></div><div><b>${fmtT(s.avg, true)}</b><span>average</span></div><div><b>${fmtT(s.total, true)}</b><span>total time</span></div></div>
      ${Object.keys(s.by).length ? Object.entries(s.by).map(([k, v]) => `<div class="row"><span class="grow">${esc(k)}</span><b>${Math.round(v * 10) / 10}</b>&nbsp;<span class="muted">(${Math.round(s.perHour[k] * 10) / 10} per hour)</span></div>`).join('') : '<p class="muted" style="margin:0">Add loot values when you finish maps to see currency per hour.</p>'}
      <div class="label">Last maps</div>
      <div class="farm-log">${f.runs.slice(-15).reverse().map((r, i) => `<div class="row"><span class="grow">${esc(r.map || 'Map')}${r.note ? ` <span class="muted small">${esc(r.note)}</span>` : ''}</span><span class="muted">${fmtT(r.ms, true)}</span>${r.value ? `<b>${r.value} ${esc((r.cur || '').replace(' Orb', ''))}</b>` : ''}<button class="x" data-act="x-farm-del" data-i="${f.runs.length - 1 - i}" aria-label="Remove">${icon('x')}</button></div>`).join('') || '<p class="muted" style="margin:0">No maps yet.</p>'}</div>
      ${f.runs.length ? `<button class="btn small danger" data-act="x-farm-clear">Clear the log</button>` : ''}</section></div>`;
}
function sessionNow() {
  const c = cur(), runs = farm().runs.filter((r) => r.end >= E.sess.start);
  const s = farmStats(runs);
  return { start: E.sess.start, ms: Date.now() - E.sess.start, char: c.name, levelFrom: E.sess.level != null && E.sess.char === c.id ? E.sess.level : c.level, levelTo: c.level, maps: s.n, by: s.by, zones: (c.zones || []).length - (E.sess.zones || 0) };
}
function trSession() {
  const n = sessionNow(), last = (S.data.sessions || []).slice(-8).reverse();
  const line = (x) => `${fmtT(x.ms, true)} · ${x.char} ${x.levelTo > x.levelFrom ? `level ${x.levelFrom} → ${x.levelTo}` : `level ${x.levelTo}`} · ${x.maps} map${x.maps === 1 ? '' : 's'}${x.zones > 0 ? ` · ${x.zones} zone${x.zones > 1 ? 's' : ''}` : ''}${Object.keys(x.by || {}).length ? ' · ' + Object.entries(x.by).map(([k, v]) => `${Math.round(v * 10) / 10} ${k.replace(' Orb', '')}`).join(', ') : ''}`;
  return `<section class="panel stack" style="margin-bottom:12px"><div class="label">This session</div><b>${esc(line(n))}</b>
    <p class="muted small" style="margin:0">A summary is saved when you close the app and shows up here next time.</p></section>
    <section class="panel stack"><div class="label">Past sessions</div>${last.map((x) => `<div class="row"><span class="muted" style="min-width:110px">${esc(new Date(x.start).toLocaleDateString())}</span><span>${esc(line(x))}</span></div>`).join('') || '<p class="muted" style="margin:0">None yet.</p>'}</section>`;
}
function saveSession() {
  const n = sessionNow(); if (n.ms < 120000) return;
  save({ sessions: [...(S.data.sessions || []), n].slice(-60) });
}
// ---------- character history ----------
const HIST = [['Level', 'level'], ['Life', 'Life'], ['Energy Shield', 'EnergyShield'], ['Mana', 'Mana'], ['Spirit', 'Spirit'], ['Fire res', 'FireResist'], ['Cold res', 'ColdResist'], ['Lightning res', 'LightningResist'], ['Chaos res', 'ChaosResist'], ['Passives', 'passives']];
function snapNow(c) {
  const st = c.stats || {};
  return { t: Date.now(), level: c.level, passives: ((c.passives || {}).taken || []).length, ...Object.fromEntries(HIST.slice(1, 9).map(([, k]) => [k, st[k] != null ? Math.round(st[k]) : null])) };
}
function addSnapshot(id, quiet) {
  const c = S.data.characters.find((x) => x.id === id) || cur();
  const h = [...(c.history || []), snapNow(c)].slice(-300);
  save({ characters: S.data.characters.map((x) => (x.id === c.id ? { ...x, history: h } : x)) });
  if (!quiet) toast('Snapshot saved.');
}
function trHistory() {
  const c = cur(), h = c.history || [];
  return `<section class="panel stack"><div class="row wrap"><span>Show</span><select class="select input" data-chg="x-hist" style="max-width:220px">${HIST.map(([n, k]) => `<option value="${k}" ${E.hist === k ? 'selected' : ''}>${n}</option>`).join('')}</select><div class="grow"></div><button class="btn small" data-act="x-snap">${icon('bookmark')} Save a snapshot now</button></div>
    ${h.length > 1 ? `<canvas id="hist-chart" class="hist-chart" width="1000" height="320"></canvas>` : `<div class="empty">${icon('chart')}<div>A snapshot is saved every time you update your character from poe.ninja or press the button. After two, you get a chart.</div></div>`}
    <p class="muted small" style="margin:0">${h.length} snapshot${h.length === 1 ? '' : 's'} for ${esc(c.name)}.</p></section>`;
}
function drawHistory() {
  const cv = document.getElementById('hist-chart'); if (!cv) return;
  const h = (cur().history || []).filter((s) => s[E.hist] != null); if (h.length < 2) return;
  const ctx = cv.getContext('2d'), col = themeColors(), W = cv.width, H = cv.height, pad = 46;
  ctx.clearRect(0, 0, W, H);
  const xs = h.map((s) => s.t), ys = h.map((s) => s[E.hist]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1, y0 = Math.min(0, ...ys), y1 = Math.max(...ys) || 1;
  const X = (t) => pad + ((t - x0) / Math.max(1, x1 - x0)) * (W - pad * 2), Y = (v) => H - pad - ((v - y0) / Math.max(1, y1 - y0)) * (H - pad * 2);
  ctx.strokeStyle = col.line || '#444'; ctx.lineWidth = 1; ctx.font = '13px sans-serif'; ctx.fillStyle = col.text || '#ccc';
  for (let i = 0; i <= 4; i++) { const v = y0 + ((y1 - y0) * i) / 4, y = Y(v); ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.globalAlpha = 0.25; ctx.stroke(); ctx.globalAlpha = 1; ctx.fillText(String(Math.round(v)), 6, y + 4); }
  ctx.fillText(new Date(x0).toLocaleDateString(), pad, H - 14); const end = new Date(x1).toLocaleDateString(); ctx.fillText(end, W - pad - ctx.measureText(end).width, H - 14);
  ctx.strokeStyle = col.accent || '#D9AE5E'; ctx.lineWidth = 3; ctx.beginPath(); h.forEach((s, i) => { const x = X(s.t), y = Y(s[E.hist]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke();
  ctx.fillStyle = col.accent || '#D9AE5E'; h.forEach((s) => { ctx.beginPath(); ctx.arc(X(s.t), Y(s[E.hist]), 4, 0, Math.PI * 2); ctx.fill(); });
}
// ---------- pinnacle bosses ----------
function trPinnacle() {
  const hubs = ((AT.data && AT.data.hubs) || []).filter((h) => h.boss), c = cur(), k = c.pinnacles || {};
  const done = hubs.filter((h) => (k[h.boss] || {}).n).length;
  return `<section class="panel stack" style="margin-bottom:12px"><div class="row"><b class="grow">${done} of ${hubs.length} pinnacle bosses killed</b></div>${bar(pct(done, hubs.length))}</section>
    <div class="gear-cmp">${hubs.map((h) => { const s = k[h.boss] || {}; return `<div class="panel stack"><div class="row"><b class="grow">${esc(h.boss)}</b><span class="pill">${esc(h.content)}</span></div>
      <div class="muted small">${esc(h.name)}${h.dir ? ` · ${esc({ N: 'north', S: 'south', E: 'east', W: 'west', NE: 'north-east', NW: 'north-west', SE: 'south-east', SW: 'south-west', C: 'centre' }[h.dir] || h.dir)} on the Atlas` : ''}</div>
      <div class="row"><label class="check ${s.n ? 'done' : ''}"><input type="checkbox" data-chg="x-pin" data-b="${esc(h.boss)}" data-k="n" ${s.n ? 'checked' : ''}><span class="t">Killed</span></label><label class="check ${s.u ? 'done' : ''}"><input type="checkbox" data-chg="x-pin" data-b="${esc(h.boss)}" data-k="u" ${s.u ? 'checked' : ''}><span class="t">Uber killed</span></label></div>
      <button class="btn small ghost" data-act="open-url" data-u="${esc(wikiUrl(h.boss))}">${icon('book')} How to unlock and fight (wiki)</button></div>`; }).join('')}</div>`;
}

// ======================= PICTURES FOR LARRY =======================
// You take the screenshot yourself (Windows + Shift + S) and paste it. Windows' own text reader reads it, offline.
async function readPicture(dataUrl) {
  if (E.ocrBusy) return;
  E.ocrBusy = true; E.ocr = null; if (S.view === 'larry') render();
  try {
    const prepared = await prepPicture(dataUrl);
    const r = await bridge.ocr(prepared);
    if (!r || !r.ok) throw new Error((r && r.error) || 'The text reader did not answer.');
    await Promise.all([loadWorldData(), loadAtlasData(), loadTreeData(), loadItems(), loadExtras()]);
    E.ocr = { lines: r.lines, found: readFound(r.lines) };
    if (!r.lines.length) E.ocr.empty = true;
  } catch (e) { E.ocr = { error: e.message }; }
  E.ocrBusy = false; if (S.view === 'larry') render();
}
// bigger text reads better: small crops are scaled up, huge screenshots scaled down
function prepPicture(dataUrl) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => {
      const w = im.naturalWidth, h = im.naturalHeight;
      let k = 1; if (w < 1400) k = Math.min(3, 1400 / w); if (Math.max(w, h) * k > 2500) k = 2500 / Math.max(w, h);
      if (Math.abs(k - 1) < 0.05) return res(dataUrl);
      const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, 0, 0, cv.width, cv.height);
      res(cv.toDataURL('image/png'));
    };
    im.onerror = () => res(dataUrl); im.src = dataUrl;
  });
}
const OCR_STATS = [['Life', /^(?:maximum\s+)?life\b/i], ['EnergyShield', /^(?:maximum\s+)?energy\s*shield\b/i], ['Mana', /^(?:maximum\s+)?mana\b/i], ['Spirit', /^spirit\b/i], ['Armour', /^armou?r\b/i], ['Evasion', /^evasion(\s+rating)?\b/i], ['Str', /^strength\b/i], ['Dex', /^dexterity\b/i], ['Int', /^intelligence\b/i], ['FireResist', /^fire\s+resist/i], ['ColdResist', /^cold\s+resist/i], ['LightningResist', /^lightning\s+resist/i], ['ChaosResist', /^chaos\s+resist/i]];
const ocrNorm = (s) => String(s).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
function readFound(lines) {
  const txt = lines.map((l) => l.text);
  const f = { stats: {}, zones: [], maps: [], nodes: [], item: null, level: null };
  // stats: "Life 1,234" or "Life: 1234" or "Fire Resistance 75% (75%)"
  for (const t of txt) {
    for (const [k, re] of OCR_STATS) {
      if (!re.test(t.trim())) continue;
      const m = t.replace(/(\d),(\d{3})/g, '$1$2').match(/(-?\d+(?:\.\d+)?)/);
      if (m && f.stats[k] == null) f.stats[k] = +m[1];
    }
    const lv = t.match(/\bLevel\s+(\d{1,3})\b/i); if (lv && +lv[1] <= 100 && f.level == null) f.level = +lv[1];
  }
  const all = ' ' + txt.map(ocrNorm).join(' | ') + ' ';
  const has = (name) => { const n = ocrNorm(name); return n.length > 3 && all.includes(' ' + n + ' ') || all.includes('|' + n + ' ') || all.includes(' ' + n + '|'); };
  for (const a of (WD.data && WD.data.acts) || []) for (const z of a.zones) if (!z.town && has(z.name.replace(/^The /, ''))) f.zones.push({ id: z.id, name: z.name, act: a.act });
  for (const a of (AT.data && AT.data.areas) || []) if (has(a.name)) f.maps.push({ id: a.id, name: a.name });
  if (T.data) for (const [id, n] of Object.entries(T.data.nodes)) if ((n[2] === 1 || n[2] === 2) && n[3].length > 5 && has(n[3])) f.nodes.push({ id: +id, name: n[3] });
  // an item tooltip: a base type we know, with mods under it
  const B = (ITEMS.data && ITEMS.data.bases) || {};
  const bi = txt.findIndex((t) => B[t.trim()]);
  if (bi >= 0) {
    const base = txt[bi].trim(), name = bi > 0 && !/:/.test(txt[bi - 1]) ? txt[bi - 1].trim() : base;
    const mods = txt.slice(bi + 1).filter((t) => /\d/.test(t) && !/^(Requires|Item Level|Quality|Level|Str|Dex|Int|Armour|Evasion|Energy Shield|Physical Damage|Elemental Damage|Critical|Attacks per|Reload|Spirit:|Sockets|Stack Size)/i.test(t.trim()) && t.trim().length > 6);
    f.item = { name, base, cls: B[base].c, mods };
  }
  f.zones = f.zones.filter((z, i, a) => a.findIndex((x) => x.id === z.id) === i).slice(0, 30);
  f.maps = f.maps.slice(0, 30); f.nodes = f.nodes.slice(0, 30);
  return f;
}
function ocrCard() {
  if (E.ocrBusy) return `<div class="ocr-card"><div class="boot-ring small"></div><span>Reading your picture with the Windows text reader…</span></div>`;
  const o = E.ocr; if (!o) return '';
  if (o.error) return `<div class="ocr-card bad"><span class="grow">${esc(o.error)}</span><button class="btn small ghost" data-act="x-ocr-close">${icon('x')}</button></div>`;
  const f = o.found, st = Object.entries(f.stats);
  const nice = { EnergyShield: 'Energy shield', FireResist: 'Fire res', ColdResist: 'Cold res', LightningResist: 'Lightning res', ChaosResist: 'Chaos res', Str: 'Strength', Dex: 'Dexterity', Int: 'Intelligence' };
  const any = st.length || f.zones.length || f.maps.length || f.nodes.length || f.item || f.level;
  return `<div class="ocr-card stack"><div class="row"><b class="grow">${icon('image')} Here's what I read in your picture</b><button class="btn small ghost" data-act="x-ocr-close" aria-label="Close">${icon('x')}</button></div>
    ${!any ? `<p class="muted" style="margin:0">I could not find stats, zones, maps, passives or an item in it. Try a closer screenshot of just the part you want (Windows + Shift + S).</p><details><summary class="muted small">Text I saw</summary><pre class="ocr-raw">${esc(o.lines.map((l) => l.text).join('\n').slice(0, 2000))}</pre></details>` : ''}
    ${st.length || f.level ? `<div><span class="label">Stats</span> ${f.level ? `<span class="pill">Level ${f.level}</span>` : ''}${st.map(([k, v]) => `<span class="pill">${esc(nice[k] || k)} ${v}</span>`).join('')}</div><button class="btn small primary" data-act="x-ocr-apply" data-k="stats">${icon('check')} Save these to ${esc(cur().name)}</button>` : ''}
    ${f.item ? `<div><span class="label">Item</span> <b>${esc(f.item.name)}</b> <span class="muted">${esc(f.item.base)}${f.item.mods.length ? ` · ${f.item.mods.length} mods` : ''}</span></div><div class="row wrap"><button class="btn small" data-act="x-ocr-apply" data-k="check">${icon('search')} Check this item</button>
      <select class="select input small" id="ocr-slot" style="max-width:160px">${Object.keys(SLOT_AREAS).map((s) => `<option ${((f.item.cls || '').includes(s.replace(/ \d$/, '')) ? 'selected' : '')}>${s}</option>`).join('')}</select><button class="btn small" data-act="x-ocr-apply" data-k="gear">${icon('helm')} Put it in my gear</button></div>` : ''}
    ${f.zones.length ? `<div><span class="label">Zones</span> ${f.zones.map((z) => `<span class="pill">${esc(z.name)}</span>`).join('')}</div><button class="btn small" data-act="x-ocr-apply" data-k="zones">${icon('check')} Mark these zones done</button>` : ''}
    ${f.maps.length ? `<div><span class="label">Maps</span> ${f.maps.map((z) => `<span class="pill">${esc(z.name)}</span>`).join('')}</div><button class="btn small" data-act="x-ocr-apply" data-k="maps">${icon('check')} Mark these maps done on my Atlas</button>` : ''}
    ${f.nodes.length ? `<div><span class="label">Passives</span> ${f.nodes.map((z) => `<span class="pill">${esc(z.name)}</span>`).join('')}</div><button class="btn small" data-act="x-ocr-apply" data-k="nodes">${icon('tree')} Mark these passives taken</button>` : ''}
    <p class="muted small" style="margin:0">Nothing changes until you press a button. Wrong? Close this and try a sharper screenshot.</p></div>`;
}
function ocrApply(k) {
  const f = E.ocr && E.ocr.found; if (!f) return;
  const c = cur();
  if (k === 'stats') { saveChar({ stats: { ...(c.stats || {}), ...f.stats }, ...(f.level ? { level: f.level } : {}) }); addSnapshot(c.id, true); toast('Stats saved.'); }
  if (k === 'zones') { saveChar({ zones: [...new Set([...(c.zones || []), ...f.zones.map((z) => z.id)])] }); toast(`${f.zones.length} zone${f.zones.length > 1 ? 's' : ''} marked done.`); }
  if (k === 'maps') { const a = atlasOf(); saveAtlas({ done: [...new Set([...(a.done || []), ...f.maps.map((m) => m.id)])] }); toast(`${f.maps.length} map${f.maps.length > 1 ? 's' : ''} marked done.`); }
  if (k === 'nodes') { const p = c.passives || {}; saveChar({ passives: { ...p, taken: [...new Set([...(p.taken || []), ...f.nodes.map((n) => n.id)])] } }); toast(`${f.nodes.length} passive${f.nodes.length > 1 ? 's' : ''} marked taken.`); }
  if (k === 'check' || k === 'gear') {
    const it = f.item;
    if (k === 'check') { E.checkText = `Item Class: ${it.cls}\nRarity: Rare\n${it.name}\n${it.base}\n--------\n${it.mods.join('\n')}`; E.tab.items = 'check'; S.view = 'items'; runCheck(); return; }
    const slot = (document.getElementById('ocr-slot') || {}).value || 'Helmet';
    const item = { slot, name: it.name, base: it.base, rarity: it.name === it.base ? 'NORMAL' : 'RARE', implicits: [], mods: it.mods.map((t) => ({ text: t })), enchants: [], quality: 0, itemLevel: 0, levelReq: 0, fromPicture: true };
    saveChar({ equip: [...(c.equip || []).filter((x) => x.slot !== slot), item] }); toast(`${it.name} saved as your ${slot}.`);
  }
  E.ocr = null; render();
}
function pictureFrom(file) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(file); }); }
document.addEventListener('paste', async (e) => {
  if (S.view !== 'larry') return;
  const f = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => x.type.startsWith('image/'));
  if (!f) return;
  e.preventDefault();
  const url = await pictureFrom(f.getAsFile()); if (url) readPicture(url);
});
document.addEventListener('dragover', (e) => { if (S.view === 'larry' && [...(e.dataTransfer.items || [])].some((x) => x.type.startsWith('image/'))) e.preventDefault(); });
document.addEventListener('drop', async (e) => {
  if (S.view !== 'larry') return;
  const f = [...(e.dataTransfer.files || [])].find((x) => x.type.startsWith('image/')); if (!f) return;
  e.preventDefault(); const url = await pictureFrom(f); if (url) readPicture(url);
});

// ======================= CTRL+K SEARCH =======================
function searchIndex() {
  if (E.k.idx) return E.k.idx;
  const idx = [];
  const add = (type, name, sub, run) => idx.push({ type, name, sub, run, key: name.toLowerCase() });
  [['builds', 'Builds'], ['tree', 'Skill Tree'], ['gear', 'Gear'], ['atlas', 'Atlas'], ['progress', 'My Progress'], ['chars', 'Characters'], ['larry', 'Larry the Life Coach'], ['ai', 'AI Helper'], ['gpt', 'ChatGPT'], ['craft', 'Crafting Lab'], ['regex', 'Regex Builder'], ['timer', 'Speedrun Timer'], ['notes', 'Notes'], ['leveling', 'Leveling'], ['buildcheck', 'Build Check'], ['items', 'Items'], ['tracker', 'Tracker'], ['settings', 'Settings']]
    .forEach(([v, n]) => add('Page', n, 'Open', () => { S.view = v; render(); }));
  for (const b of allBuilds()) add('Build', b.name, `${b.asc || b.cls} · ${b.skill || ''}`, () => { S.view = 'builds'; S.q = b.name; render(); });
  if (ITEMS.data) {
    for (const n of Object.keys(ITEMS.data.uniques)) add('Unique', n, 'Unique item', () => openSite('db', `https://poe2db.tw/us/${encodeURIComponent(n.replace(/ /g, '_'))}`));
    for (const [n, b] of Object.entries(ITEMS.data.bases)) add('Base', n, b.c, () => openSite('db', `https://poe2db.tw/us/${encodeURIComponent(n.replace(/ /g, '_'))}`));
  }
  if (E.data) for (const [n, g] of Object.entries(E.data.gems)) add('Gem', n, g[0] === 's' ? 'Support gem' : 'Skill gem', () => { S.view = 'leveling'; E.tab.lev = 'gems'; E.gemQ = n; render(); });
  if (WD.data) for (const a of WD.data.acts) for (const z of a.zones) { add('Zone', z.name, `Act ${a.act} · level ${z.level}`, () => { S.view = 'atlas'; AT.mode = a.act; render(); }); for (const b of z.bosses || []) add('Boss', b, `${z.name}, Act ${a.act}`, () => { S.view = 'leveling'; E.tab.lev = 'bosses'; E.bossSel = b; render(); }); }
  if (AT.data) { for (const a of AT.data.areas) add('Map', a.name, `Atlas · ${a.kind || 'map'}`, () => { S.view = 'atlas'; AT.mode = 'atlas'; AT.q = a.name; render(); }); for (const h of AT.data.hubs || []) if (h.boss) add('Boss', h.boss, `${h.content} pinnacle`, () => { S.view = 'tracker'; E.tab.track = 'pinnacle'; render(); }); }
  if (T.data) for (const [id, n] of Object.entries(T.data.nodes)) if ((n[2] === 1 || n[2] === 2) && !n[6]) add('Passive', n[3], n[2] === 2 ? 'Keystone' : 'Notable', () => { S.view = 'tree'; S.treeQ = n[3]; render(); setTimeout(() => { if (T.view) { S.treeCount = T.view.setSearch(n[3]); T.view.centerOn(+id, 0.4); } }, 400); });
  E.k.idx = idx; return idx;
}
function openSearch() {
  E.k.open = true; E.k.q = ''; E.k.sel = 0;
  if (!E.k.building) { E.k.building = true; Promise.all([loadItems(), loadExtras(), loadWorldData(), loadAtlasData(), loadTreeData()]).then(() => { E.k.idx = null; E.k.building = false; if (E.k.open) drawSearch(); }); }
  drawSearch();
}
function searchHits() {
  const q = E.k.q.trim().toLowerCase(); if (!q) return searchIndex().filter((x) => x.type === 'Page').slice(0, 12);
  const out = [];
  for (const x of searchIndex()) { const i = x.key.indexOf(q); if (i < 0) continue; out.push([i === 0 ? 0 : x.key.includes(' ' + q) ? 1 : 2, x.name.length, x]); if (out.length > 600) break; }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 14).map((x) => x[2]);
}
function drawSearch() {
  let root = document.getElementById('ksearch');
  if (!E.k.open) { if (root) root.remove(); return; }
  if (!root) { root = document.createElement('div'); root.id = 'ksearch'; root.className = 'overlay ksearch'; document.body.appendChild(root); root.innerHTML = `<div class="kbox" role="dialog" aria-label="Search everything"><label class="search big">${icon('search')}<input id="k-q" type="search" placeholder="Search uniques, bases, gems, zones, bosses, maps, passives, builds, pages…" autocomplete="off"></label><div id="k-list" class="k-list"></div><div class="muted small k-foot">↑↓ to move · Enter to open · Esc to close${E.k.building ? ' · loading more…' : ''}</div></div>`; root.addEventListener('mousedown', (e) => { if (e.target === root) { E.k.open = false; drawSearch(); } }); const q = root.querySelector('#k-q'); q.addEventListener('input', () => { E.k.q = q.value; E.k.sel = 0; drawSearchList(); }); q.focus(); }
  drawSearchList();
}
function drawSearchList() {
  const list = document.getElementById('k-list'); if (!list) return;
  const hits = searchHits(); E.k.hits = hits;
  list.innerHTML = hits.map((x, i) => `<button class="k-item ${i === E.k.sel ? 'on' : ''}" data-act="x-k-go" data-i="${i}"><span class="k-type">${esc(x.type)}</span><b>${esc(x.name)}</b><span class="muted small">${esc(x.sub || '')}</span></button>`).join('') || '<p class="muted" style="padding:12px">Nothing found.</p>';
}
function searchGo(i) { const x = (E.k.hits || [])[i]; E.k.open = false; drawSearch(); if (x) x.run(); }
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (E.k.open) { E.k.open = false; drawSearch(); } else openSearch(); return; }
  if (!E.k.open) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); E.k.open = false; drawSearch(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); E.k.sel = Math.min((E.k.hits || []).length - 1, E.k.sel + 1); drawSearchList(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); E.k.sel = Math.max(0, E.k.sel - 1); drawSearchList(); }
  else if (e.key === 'Enter') { e.preventDefault(); searchGo(E.k.sel); }
}, true);

// ======================= SETTINGS EXTRAS =======================
function settingsExtras() {
  const s = S.data.settings, mk = (s.mini || {}).key || '', fl = E.filter;
  if (!FT.list) loadFonts2(); setTimeout(drawFontList, 0);
  return `${fontSection()}${startupSection()}<section class="panel stack"><h2 class="h2">${icon('mini')} Mini window</h2>
      <p class="muted" style="margin:0">A small window that stays on top of the game with your timer, next leveling zone and pinned note. It only shows this app's own info and never touches the game. Play in Windowed Fullscreen.</p>
      <div class="row wrap"><button class="btn" data-act="x-mini">${icon('mini')} ${E.mini ? 'Hide' : 'Show'} mini window</button>
        <button class="btn ghost" data-act="x-mini-key">${S.recMini ? 'Press a key…' : mk ? `Hotkey: ${esc(mk)} (change)` : 'Set a hotkey'}</button>${mk ? `<button class="btn ghost small" data-act="x-mini-key-off">Remove hotkey</button>` : ''}</div></section>
    <section class="panel stack"><h2 class="h2">${icon('funnel')} Loot filter updates</h2>
      <p class="muted" style="margin:0">Checks if a newer NeverSink filter is out (FilterBlade uses it). ${s.filterVersion ? `Your last filter download: <b>${esc(s.filterVersion)}</b>.` : 'Download your filter in the FilterBlade tab once so the app knows your version.'}</p>
      <div class="row"><button class="btn" data-act="x-filter-check">${icon('refresh')} Check now</button>${fl ? (fl.ok ? `<span class="${fl.newer ? 'bad' : 'good'}">${fl.newer ? `New version ${esc(fl.version)} is out.` : `Newest is ${esc(fl.version)}${s.filterVersion ? ', you have it' : ''}.`}</span>${fl.newer ? `<button class="btn small primary" data-act="go" data-v="filter">Open FilterBlade</button>` : ''}` : `<span class="muted">Could not check: ${esc(fl.error)}</span>`) : ''}</div></section>
    ${feedbackBox()}
    <section class="panel stack"><h2 class="h2">${icon('folder')} Backup and restore</h2>
      <p class="muted" style="margin:0">Saves your characters, notes, timer, presets, logs and settings to one file. Keys and sign-ins are never in it.</p>
      <div class="row"><button class="btn" data-act="x-backup">${icon('down')} Back up to a file</button><button class="btn ghost" data-act="x-restore">${icon('import')} Restore a backup</button></div></section>
    <section class="panel stack"><h2 class="h2">${icon('info')} Report a problem</h2>
      <p class="muted" style="margin:0">Copies the app version, your Windows version and the last lines of the app's own log, so you can paste it to the developer. No keys or sign-ins are included.</p>
      <div class="row"><button class="btn" data-act="x-bug">${icon('copy')} Copy bug report</button></div></section>
    <section class="panel stack"><h2 class="h2">${icon('chat')} ChatGPT tab</h2>
      <p class="muted" style="margin:0">The ChatGPT tab is the normal chatgpt.com website, with its own sign-in kept only on this PC.</p>
      <div class="row"><button class="btn danger" data-act="x-gpt-signout">Sign out of ChatGPT</button></div></section>`;
}
async function filterCheck(quiet) {
  const r = await bridge.filterLatest();
  const have = S.data.settings.filterVersion;
  const newer = r.ok && have && cmpVer(r.version, have) > 0;
  E.filter = { ...r, newer };
  if (newer && quiet) toast(`A new loot filter version (${r.version}) is out. Settings > Loot filter updates.`);
  if (S.view === 'settings') render();
}
function cmpVer(a, b) { const x = String(a).split(/[.\-]/).map((n) => parseInt(n, 10) || 0), y = String(b).split(/[.\-]/).map((n) => parseInt(n, 10) || 0); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; }

// ======================= ACTIONS AND EVENTS =======================
const EXTRA_ACTIONS = {
  'x-tab': (el) => { E.tab[el.dataset.k] = el.dataset.v; render(); },
  'x-act-open': (el, e) => { e.preventDefault(); const a = +el.dataset.a; E.actOpen = E.actOpen === a ? -1 : a; render(); },
  'x-boss': (el) => { E.bossSel = el.dataset.n; if (!E.boss[E.bossSel] && (S.data.bossNotes || {})[E.bossSel]) E.boss[E.bossSel] = S.data.bossNotes[E.bossSel]; render(); },
  'x-boss-load': (el) => loadBoss(el.dataset.n),
  'x-boss-wiki': (el, e) => { e.preventDefault(); bridge.openExternal(wikiUrl((E.boss[el.dataset.n] || {}).title || el.dataset.n)); },
  'x-ls-reset': () => { save({ leagueStart: { items: (S.data.leagueStart || { items: LEAGUE_START.map((t) => ({ t })) }).items.map((x) => ({ ...x, d: false })) } }); render(); },
  'x-ls-del': (el, e) => { e.preventDefault(); const st = S.data.leagueStart || { items: LEAGUE_START.map((t) => ({ t, d: false })) }; save({ leagueStart: { items: st.items.filter((_, i) => i !== +el.dataset.i) } }); render(); },
  'x-check': () => { const t = document.querySelector('[data-x="check-text"]'); if (t) E.checkText = t.value; runCheck(); },
  'x-check-paste': async () => { E.checkText = await bridge.readClipboard(); runCheck(); },
  'x-check-trade': () => { const it = E.check && E.check.item; if (!it) return; if (it.rarity === 'UNIQUE') tradeOpen({ name: it.name, type: it.base }, it.name); else tradeOpen({ type: E.check.base, filters: { type_filters: { filters: { rarity: { option: 'nonunique' } } } } }, E.check.base); },
  'x-check-wish': () => { const it = E.check && E.check.item; if (!it) return; save({ wishlist: [...(S.data.wishlist || []), { name: it.rarity === 'UNIQUE' ? it.name : E.check.base, note: it.rarity === 'UNIQUE' ? '' : it.mods.slice(0, 3).map((m) => m.text).join(', ') }] }); toast('Added to your wishlist.'); },
  'x-way': () => { const t = document.querySelector('[data-x="way-text"]'); if (t) E.wayText = t.value; runWay(); },
  'x-way-paste': async () => { E.wayText = await bridge.readClipboard(); runWay(); },
  'x-wish-trade': (el) => { const w = (S.data.wishlist || [])[+el.dataset.i]; if (!w) return; const B = (ITEMS.data && ITEMS.data.bases) || {}; if (E.data.uniques[w.name]) tradeOpen({ name: w.name }, w.name); else if (B[w.name]) tradeOpen({ type: w.name }, w.name); else tradeOpen({ term: w.name }, w.name); },
  'x-wish-del': (el) => { save({ wishlist: (S.data.wishlist || []).filter((_, i) => i !== +el.dataset.i) }); render(); },
  'x-uq-cls': (el) => { E.uqCls = el.dataset.c; render(); },
  'x-guide-follow': () => followGuide(),
  'x-guide-clear': () => { saveChar({ guide: null }); render(); },
  'x-load-tree': () => loadTreeData().then(() => render()),
  'x-tree-go': (el) => { const id = +el.dataset.id; S.view = 'tree'; render(); setTimeout(() => T.view && T.view.centerOn(id, 0.45), 350); },
  'x-snap-tree': () => { const c = cur(); const name = new Date().toLocaleString(); saveChar({ treeSnaps: [{ name, taken: [...((c.passives || {}).taken || [])] }, ...(c.treeSnaps || [])].slice(0, 12) }); E.respecVs = 's0'; toast('Tree saved. Change your tree, then compare.'); render(); },
  'x-pn-reload': () => { E.pn = null; loadPatchNotes(); },
  'x-card-copy': async () => { const cv = document.getElementById('share-card'); if (!cv) return; await bridge.copyImage(cv.toDataURL('image/png')); toast('Picture copied. Paste it in Discord with Ctrl+V.'); },
  'x-card-save': async () => { const cv = document.getElementById('share-card'); if (!cv) return; const r = await bridge.savePng({ dataUrl: cv.toDataURL('image/png'), name: cur().name + ' build' }); if (r && r.ok) toast('Saved: ' + r.file); },
  'x-farm-cancel': () => { save({ farm: { ...farm(), cur: null } }); render(); },
  'x-farm-del': (el) => { const f = farm(); save({ farm: { ...f, runs: f.runs.filter((_, i) => i !== +el.dataset.i) } }); render(); },
  'x-farm-clear': () => { if (confirm('Clear the whole farming log? This cannot be undone.')) { save({ farm: { runs: [], cur: null } }); render(); } },
  'x-snap': () => { addSnapshot(cur().id); render(); },
  'x-ocr-close': () => { E.ocr = null; render(); },
  'x-ocr-apply': (el) => ocrApply(el.dataset.k),
  'x-ocr-clip': async () => { const url = await bridge.readClipboardImage(); if (!url) { toast('No picture on your clipboard. Press Windows + Shift + S, select the part of the game you want, then press this again.', true); return; } readPicture(url); },
  'x-k-go': (el) => searchGo(+el.dataset.i),
  'x-search': () => openSearch(),
  'x-mini': async () => { E.mini = await bridge.mini.toggle(); render(); },
  'x-mini-key': () => { S.recMini = true; render(); },
  'x-mini-key-off': async () => { saveSettings({ mini: { ...(S.data.settings.mini || {}), key: '' } }); await bridge.mini.setKey(''); render(); },
  'x-filter-check': () => filterCheck(false),
  'x-backup': async () => { const r = await bridge.backup(); if (r && r.ok) toast('Backup saved: ' + r.file); },
  'x-restore': async () => { if (!confirm('Restore a backup? Your current characters, notes and settings are replaced by the ones in the file.')) return; const r = await bridge.restore(); if (r && r.ok) { S.data = await bridge.getStore(); toast('Backup restored.'); render(); } else if (r && r.error) toast(r.error, true); },
  'x-bug': async () => { const r = await bridge.bugReport(); if (r && r.ok) toast('Bug report copied. Paste it in a message to the developer and say what happened.'); },
  'x-gpt-signout': async () => { if (!confirm('Sign out of ChatGPT in this app?')) return; await bridge.gptWeb.signOut(); const w = webOf('gpt'); if (w) safeLoad(w, SITES.gpt.home); toast('Signed out of ChatGPT.'); },
  'x-gpt-copy': async () => { await copyCharInfo(); },
  'x-gpt-ask': async () => { const w = webOf('gpt'); if (!w) return; const info = await charInfoText(); const text = `Here is my Path of Exile 2 character. Look at my build and tell me the 3 most important things to improve, and why.\n\n${info}`; await bridge.gptWeb.paste(w.getWebContentsId(), text); toast('Pasted into ChatGPT. Read it, then press Send yourself.'); }
};
let extrasInput = function (e) {
  const t = e.target, x = t.dataset && t.dataset.x, k = t.dataset && t.dataset.chg;
  if (x === 'check-text') { E.checkText = t.value; return true; }
  if (x === 'way-text') { E.wayText = t.value; return true; }
  if (x === 'gem-q') { E.gemQ = t.value; const box = document.getElementById('gem-found'); if (box && E.data) { const q = E.gemQ.trim().toLowerCase(); box.innerHTML = q.length > 1 ? Object.entries(E.data.gems).filter(([n]) => n.toLowerCase().includes(q)).slice(0, 12).map(([n, g]) => gemRow(n, g)).join('') || '<p class="muted">No gem with that name.</p>' : ''; } return true; }
  if (x === 'uq') { E.uq = t.value; const pos = t.selectionStart; render(); const q = document.querySelector('[data-x="uq"]'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } return true; }
  if (e.type !== 'change' || !k || !k.startsWith('x-')) return false;
  const c = cur();
  if (k === 'x-zone') { const z = new Set(c.zones || []); if (t.checked) z.add(t.dataset.id); else z.delete(t.dataset.id); saveChar({ zones: [...z] }); render(); }
  if (k === 'x-ls') { const st = S.data.leagueStart || { items: LEAGUE_START.map((s) => ({ t: s, d: false })) }; save({ leagueStart: { items: st.items.map((y, i) => (i === +t.dataset.i ? { ...y, d: t.checked } : y)) } }); render(); }
  if (k === 'x-wish-got') { save({ wishlist: (S.data.wishlist || []).map((w, i) => (i === +t.dataset.i ? { ...w, got: t.checked } : w)) }); render(); }
  if (k === 'x-uq') { const h = { ...(S.data.uniquesFound || {}) }; if (t.checked) h[t.dataset.n] = Date.now(); else delete h[t.dataset.n]; save({ uniquesFound: h }); t.closest('.uq').classList.toggle('got', t.checked); }
  if (k === 'x-respec-vs') { E.respecVs = t.value; render(); }
  if (k === 'x-res-pen') { saveChar({ resPenalty: +t.value || 0 }); render(); }
  if (k === 'x-res-extra') { saveChar({ resExtra: { ...(c.resExtra || {}), [t.dataset.k]: +t.value || 0 } }); render(); }
  if (k === 'x-hist') { E.hist = t.value; render(); }
  if (k === 'x-pin') { const p = { ...(c.pinnacles || {}) }; p[t.dataset.b] = { ...(p[t.dataset.b] || {}), [t.dataset.k]: t.checked }; saveChar({ pinnacles: p }); render(); }
  return true;
}
let extrasSubmit = function (kind, f) {
  if (!kind.startsWith('x-')) return false;
  const v = Object.fromEntries(new FormData(f).entries());
  if (kind === 'x-ls-add') { const st = S.data.leagueStart || { items: LEAGUE_START.map((t) => ({ t, d: false })) }; save({ leagueStart: { items: [...st.items, { t: v.t.trim(), d: false }] } }); render(); }
  if (kind === 'x-wish') { save({ wishlist: [...(S.data.wishlist || []), { name: v.name.trim(), max: (v.max || '').trim(), note: (v.note || '').trim() }] }); render(); }
  if (kind === 'x-guide') loadGuide(v.code.trim(), (v.name || '').trim());
  if (kind === 'x-farm-start') { save({ farm: { ...farm(), cur: { start: Date.now(), map: (v.map || '').trim() } } }); render(); }
  if (kind === 'x-farm-end') { const fm = farm(); if (fm.cur) { const now = Date.now(); save({ farm: { runs: [...fm.runs, { map: fm.cur.map, start: fm.cur.start, end: now, ms: now - fm.cur.start, value: v.value ? +v.value : 0, cur: v.cur, note: (v.note || '').trim() }].slice(-2000), cur: null } }); } render(); }
  return true;
}
// after each draw: canvases and the farming clock
function afterExtras() {
  if (S.view === 'buildcheck' && E.tab.bc === 'card') drawCard();
  if (S.view === 'tracker' && E.tab.track === 'history') drawHistory();
  clearInterval(E.farmTick);
  if (S.view === 'tracker' && E.tab.track === 'farm' && farm().cur) E.farmTick = setInterval(() => { const el = document.getElementById('farm-time'); const f = farm(); if (!el || !f.cur) { clearInterval(E.farmTick); return; } el.textContent = fmtT(Date.now() - f.cur.start); }, 250);
}
// record a hotkey for the mini window
document.addEventListener('keydown', async (e) => {
  if (!S.recMini) return;
  e.preventDefault(); e.stopPropagation();
  if (e.key === 'Escape') { S.recMini = false; render(); return; }
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
  const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean);
  const keyName = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : /^F\d+$/.test(e.key) ? e.key : null;
  if (!keyName || (!mods.length && !/^F\d+$/.test(keyName))) { toast('Use a modifier like Alt or Ctrl with a letter, or an F key.', true); return; }
  const key = [...mods, keyName].join('+'); S.recMini = false;
  const r = await bridge.mini.setKey(key);
  if (r && r.ok) { saveSettings({ mini: { ...(S.data.settings.mini || {}), key } }); toast(`Press ${key} anywhere to show or hide the mini window.`); } else toast(`${key} could not be used. Another app may use it.`, true);
  render();
}, true);
window.addEventListener('beforeunload', () => { try { saveSession(); } catch (_) {} });
function extrasStart() {
  const c = cur(); E.sess = { start: Date.now(), level: c.level, char: c.id, zones: (c.zones || []).length };
  if (S.data.bossNotes) Object.assign(E.boss, S.data.bossNotes);
  if (bridge.mini) bridge.mini.onState((on) => { E.mini = on; if (S.view === 'settings') render(); });
  // loot filter check once a day, quietly
  const last = S.data.settings.filterCheckedAt || 0;
  if (Date.now() - last > 20 * 3600e3 && S.data.settings.filterVersion) setTimeout(() => { saveSettings({ filterCheckedAt: Date.now() }); filterCheck(true); }, 8000);
  keyCheck(); setInterval(keyCheck, 3 * 3600e3); applyFont();
  if (bridge.onFilterSaved) bridge.onFilterSaved((v) => { if (v) { saveSettings({ filterVersion: v }); toast(`Loot filter ${v} saved.`); } });
}
// Windows test run (CI): extra pages, the search box and the text reader on a picture drawn here.
function smokeExtras(v) {
  if (v.startsWith('tab:')) { const [, k, t] = v.split(':'); E.tab[k] = t; render(); return true; }
  if (v === 'search') { openSearch(); setTimeout(() => { const q = document.getElementById('k-q'); if (q) { q.value = 'grel'; E.k.q = 'grel'; drawSearchList(); } }, 1200); return true; }
  if (v === 'mini') { bridge.mini.toggle(true); return true; }
  if (v === 'ocrtest') {
    E.k.open = false; drawSearch(); S.view = 'larry'; render();
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 380; const x = cv.getContext('2d');
    x.fillStyle = '#16120e'; x.fillRect(0, 0, 900, 380); x.fillStyle = '#e8dccb'; x.font = '34px Segoe UI, Arial';
    ['Life 1,234', 'Energy Shield 210', 'Fire Resistance 75%', 'Cold Resistance 41%', 'The Grelwood', 'Clearfell'].forEach((t, i) => x.fillText(t, 40, 60 + i * 56));
    readPicture(cv.toDataURL('image/png')).then(() => console.warn('OCR TEST', JSON.stringify(E.ocr && (E.ocr.found || E.ocr.error))));
    return true;
  }
  return false;
}
// Atlas: paste a screenshot of your in-game Atlas with Ctrl+V (Match my game)
document.addEventListener('paste', async (e) => {
  if (S.view !== 'atlas' || (AT.mode && AT.mode !== 'atlas') || !bridge.atlasBg || !bridge.atlasBg.paste) return;
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const f = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => x.type.startsWith('image/')); if (!f) return;
  e.preventDefault();
  const url = await pictureFrom(f.getAsFile()); if (!url) return;
  try { AT.bgSrc = await bridge.atlasBg.paste(cur().id, url); AT.bgFor = cur().id; AT.match = true; if (AT.view) AT.view.setBackdrop({ ...(atlasOf().bg || {}), src: AT.bgSrc }); refreshAtlasSide(); toast('Screenshot added behind the map. Pick a place and click where it is.'); }
  catch (err) { toast('Could not add that picture: ' + err.message, true); }
});

// ======================= ACCESS KEYS + FEEDBACK =======================
const KY = { st: null, busy: false, err: '', dev: null, list: null, made: {}, fb: null, created: null, showOff: false, form: {} };
async function keyCheck() {
  if (!bridge.keys) return;
  try { KY.st = await bridge.keys.status(); } catch (_) { KY.st = { ok: true }; }
  drawKeyLock();
}
function drawKeyLock() {
  let el = document.getElementById('keylock');
  const st = KY.st;
  if (!st || st.ok) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'keylock'; el.className = 'overlay keylock'; document.body.appendChild(el); }
  el.innerHTML = `<div class="modal required" role="dialog" aria-modal="true" aria-labelledby="kl-h">
    <div class="row">${icon('key')}<h2 id="kl-h" class="h1" style="font-size:22px">Access key</h2></div>
    <p class="muted" style="margin:0">${esc(st.reason || 'Enter the access key the developer gave you.')}</p>
    <form class="stack" data-form="x-key" style="gap:10px"><input class="input" name="k" placeholder="P2C-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" ${KY.busy ? 'disabled' : ''}>
      ${KY.err ? `<div class="bad small">${esc(KY.err)}</div>` : ''}
      <button class="btn primary" ${KY.busy ? 'disabled' : ''}>${icon('check')} ${KY.busy ? 'Checking…' : 'Unlock'}</button></form>
    <p class="muted small" style="margin:0">POE2 Companion is free. Keys are only used to know who has the app. Ask the developer if you need one.</p></div>`;
  const inp = el.querySelector('input'); if (inp && !KY.busy) inp.focus();
}
async function keyActivate(k) {
  KY.busy = true; KY.err = ''; drawKeyLock();
  const r = await bridge.keys.activate(k);
  KY.busy = false;
  if (r && r.ok) { KY.st = { ok: true }; drawKeyLock(); toast('Unlocked. Have fun!'); } else { KY.err = (r && r.reason) || 'That key did not work.'; drawKeyLock(); }
}
// ---------- feedback box (Settings) ----------
function feedbackBox() {
  return `<section class="panel stack"><h2 class="h2">${icon('chat')} Send feedback to the developer</h2>
    <p class="muted" style="margin:0">Ideas, bugs, anything. It goes straight to the developer. Your app version is sent with it, nothing else.</p>
    <form class="stack" data-form="x-fb" style="gap:8px"><textarea class="input" name="text" rows="3" maxlength="2000" placeholder="What's on your mind?" required></textarea>
      <div class="row"><input class="input grow" name="contact" maxlength="120" placeholder="Discord name or email, if you want an answer (optional)"><button class="btn primary">${icon('send')} Send</button></div></form></section>`;
}
// ---------- Dev Panel: keys ----------
async function devKeysLoad() {
  try { KY.dev = await bridge.keys.devState(); } catch (e) { KY.dev = { error: e.message }; }
  if (KY.dev && KY.dev.connected) {
    try { KY.list = await bridge.keys.admin('list'); KY.made = await bridge.keys.made(); } catch (e) { KY.list = { error: e.message }; }
    try { KY.fb = await bridge.keys.admin('feedback'); } catch (_) {}
  }
  if (S.view === 'dev') render();
}
function devKeys() {
  if (!bridge.keys) return '';
  const d = KY.dev;
  if (!d) { devKeysLoad(); return `<section class="panel"><div class="label">Access keys</div><p class="muted" style="margin:0">Loading…</p></section>`; }
  if (d.error) return `<section class="panel"><div class="label">Access keys</div><p class="bad" style="margin:0">${esc(d.error)}</p></section>`;
  if (!d.server) return `<section class="panel stack"><div class="label">Access keys</div><p class="muted" style="margin:0">The key server is not online yet. Add the <b>CLOUDFLARE_API_TOKEN</b> and <b>CLOUDFLARE_ACCOUNT_ID</b> secrets to the poe2-companion repo on GitHub. The GitHub build puts the server online by itself, then press Reload.</p><button class="btn small" data-act="x-keys-reload">${icon('refresh')} Reload</button></section>`;
  if (!d.connected) return `<section class="panel stack"><div class="label">Access keys</div><p class="muted" style="margin:0">Your key server is online at <b>${esc(d.server)}</b>. Connect it to this PC. After that, only this PC can make or change keys.</p><button class="btn primary" data-act="x-keys-connect">${icon('key')} Connect key server</button></section>`;
  const L = KY.list || {}, ks = L.keys || [], now = Date.now();
  const fmtD = (t) => (t ? new Date(t).toLocaleDateString() : '—');
  return `<section class="panel stack"><div class="row"><div class="label grow">Access keys</div><button class="btn small ghost" data-act="x-keys-reload">${icon('refresh')} Reload</button></div>
    ${L.error ? `<p class="bad" style="margin:0">${esc(L.error)}</p>` : ''}
    <label class="toggle"><input type="checkbox" data-chg="x-keys-required" ${L.required ? 'checked' : ''}><span><b>Require a key to use the app</b><br><span class="muted">${L.required ? 'On: players without a working key see the key screen.' : 'Off: everyone can use the app. Make keys for your players first, then turn this on.'}</span></span></label>
    <form class="row wrap" data-form="x-key-make" style="gap:8px">
      <input class="input" name="label" data-kf="label" value="${esc(KY.form.label || '')}" placeholder="Who is it for? (e.g. Mike)" style="max-width:190px">
      <input class="input" name="key" data-kf="key" value="${esc(KY.form.key || '')}" placeholder="Custom key, or leave blank for random" style="min-width:250px" autocomplete="off" spellcheck="false">
      <input class="input" name="days" data-kf="days" value="${esc(KY.form.days || '')}" type="number" min="0" placeholder="Days (blank = forever)" style="max-width:170px">
      <input class="input" name="maxPcs" data-kf="maxPcs" value="${esc(KY.form.maxPcs || '')}" type="number" min="0" placeholder="PCs (blank = unlimited)" style="max-width:170px">
      <button class="btn primary">${icon('plus')} Make key</button></form>
    ${KY.created ? `<div class="guide-card"><b>New key: <span class="mono">${esc(KY.created)}</span></b><div class="row"><button class="btn small primary" data-act="x-key-copy" data-k="${esc(KY.created)}">${icon('copy')} Copy</button><span class="muted small">Send it to the player. It's also saved (encrypted) in your dev folder.</span></div></div>` : ''}
    <div class="keys-list">${ks.length ? ks.map((k) => { const pcs = Object.values(k.pcs || {}); const last = Math.max(0, ...pcs.map((p) => p.last || 0)); const mine = KY.made[k.id];
      return `<div class="key-row ${k.state}"><div class="grow"><b>${esc(k.label || 'No name')}</b> <span class="mono muted">…${esc(k.hint || '')}</span> <span class="st ${k.state === 'active' ? 'live' : k.state === 'revoked' ? 'req' : 'draft'}">${k.state === 'active' ? 'Active' : k.state === 'revoked' ? 'Revoked' : 'Expired'}</span>
        <div class="muted small">${pcs.length ? `Used on ${pcs.length}${k.maxPcs ? '/' + k.maxPcs : ''} PC${pcs.length === 1 ? '' : 's'} · last used ${fmtD(last)}` : `Not used yet${k.maxPcs ? ` · up to ${k.maxPcs} PC${k.maxPcs > 1 ? 's' : ''}` : ' · unlimited PCs'}`} · ${k.expires ? (k.expires > now ? 'ends ' + fmtD(k.expires) : 'ended ' + fmtD(k.expires)) : 'never ends'} · made ${fmtD(k.created)}</div></div>
        ${mine ? `<button class="btn small ghost" data-act="x-key-copy" data-k="${esc(mine)}">${icon('copy')}</button>` : ''}
        ${k.state === 'revoked' ? `<button class="btn small" data-act="x-key-upd" data-id="${k.id}" data-f="restore">Restore</button>` : `<button class="btn small danger" data-act="x-key-upd" data-id="${k.id}" data-f="revoke">Revoke</button>`}
        ${pcs.length ? `<button class="btn small ghost" data-act="x-key-upd" data-id="${k.id}" data-f="resetPcs" title="Let it be used on new PCs again">Reset PCs</button>` : ''}
        <button class="btn small ghost" data-act="x-key-del" data-id="${k.id}" aria-label="Delete key">${icon('x')}</button></div>`; }).join('') : '<p class="muted" style="margin:0">No keys yet.</p>'}</div>
    <p class="muted small" style="margin:0">Revoked or deleted keys stop working the next time the player opens the app or presses Refresh. With no internet, a working key keeps going for up to 3 days.</p></section>
    <section class="panel stack"><div class="row"><div class="label grow">Feedback from players</div><span class="muted small">${((KY.fb || {}).items || []).length} message${((KY.fb || {}).items || []).length === 1 ? '' : 's'}</span></div>
      ${((KY.fb || {}).items || []).map((f) => `<div class="key-row"><div class="grow"><div>${esc(f.text)}</div><div class="muted small">${new Date(f.at).toLocaleString()} · v${esc(f.version || '?')}${f.contact ? ' · ' + esc(f.contact) : ''}</div></div><button class="btn small ghost" data-act="x-fb-del" data-id="${esc(f.id)}" aria-label="Delete">${icon('x')}</button></div>`).join('') || '<p class="muted" style="margin:0">No messages yet.</p>'}</section>`;
}
Object.assign(EXTRA_ACTIONS, {
  'x-keys-reload': () => { KY.dev = null; KY.list = null; render(); },
  'x-keys-connect': async () => { try { await bridge.keys.connect(); toast('Key server connected to this PC.'); } catch (e) { toast(e.message, true); } KY.dev = null; render(); },
  'x-key-copy': async (el) => { await bridge.copyText(el.dataset.k); toast('Key copied.'); },
  'x-key-upd': async (el) => { const f = el.dataset.f; if (f === 'revoke' && !confirm('Revoke this key? The player is locked out the next time they open the app or press Refresh.')) return; try { await bridge.keys.admin('update', { id: el.dataset.id, ...(f === 'revoke' ? { revoked: true } : f === 'restore' ? { revoked: false } : { resetPcs: true }) }); } catch (e) { toast(e.message, true); } devKeysLoad(); },
  'x-key-del': async (el) => { if (!confirm('Delete this key for good? It stops working and cannot be brought back.')) return; try { await bridge.keys.admin('delete', { id: el.dataset.id }); } catch (e) { toast(e.message, true); } devKeysLoad(); },
  'x-fb-del': async (el) => { try { await bridge.keys.admin('feedback-del', { id: el.dataset.id }); } catch (e) { toast(e.message, true); } devKeysLoad(); }
});
const _extrasInputBase = extrasInput;
extrasInput = function (e) {
  const t = e.target;
  if (e.type === 'change' && t.dataset && t.dataset.chg === 'x-keys-required') {
    const on = t.checked;
    if (on && !confirm('Require a key? Anyone without a working key is locked out the next time they open the app or press Refresh. Make keys for your current players first.')) { t.checked = false; return true; }
    bridge.keys.admin('required', { on }).then(() => { toast(on ? 'Keys are now required.' : 'Keys are off. Everyone can use the app.'); devKeysLoad(); }).catch((err) => { toast(err.message, true); t.checked = !on; });
    return true;
  }
  return _extrasInputBase(e);
};
const _extrasSubmitBase = extrasSubmit;
extrasSubmit = function (kind, f) {
  const v = Object.fromEntries(new FormData(f).entries());
  if (kind === 'x-key') { keyActivate(v.k); return true; }
  if (kind === 'x-fb') { bridge.keys.feedback(v.text, v.contact).then((r) => { if (r && r.ok) { toast('Sent. Thank you!'); f.reset(); } else toast((r && r.error) || 'Could not send it.', true); }); return true; }
  if (kind === 'x-key-make') {
    bridge.keys.admin('create', { label: v.label, key: v.key, days: v.days, maxPcs: v.maxPcs }).then((r) => { KY.created = r.key; KY.form = {}; toast('Key made.'); devKeysLoad(); }).catch((e) => toast(e.message, true));
    return true;
  }
  return _extrasSubmitBase(kind, f);
};

// ======================= FONTS + START WITH WINDOWS =======================
const FT = { list: null, loading: false, q: '', src: 'all', preview: new Set() };
const APP_FONTS = ['Alegreya Sans', 'Alegreya Sans SC', 'Cinzel'];
const gfontUrl = (name, text) => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, '+')}:wght@400;700${text ? '&text=' + encodeURIComponent(text) : ''}&display=swap`;
function loadGoogleCss(name, id, text) {
  if (document.getElementById(id)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id; l.href = gfontUrl(name, text); document.head.appendChild(l);
}
function applyFont() {
  const f = S.data.settings.font, root = document.documentElement;
  if (!f || !f.name) { root.style.removeProperty('--font-body'); root.style.removeProperty('--title'); return; }
  if (f.src === 'google') { const old = document.getElementById('gf-app'); if (old && old.dataset.n !== f.name) old.remove(); loadGoogleCss(f.name, 'gf-app'); const l = document.getElementById('gf-app'); if (l) l.dataset.n = f.name; }
  const fam = `'${f.name.replace(/'/g, '')}'`;
  root.style.setProperty('--font-body', fam);
  if (f.headings) root.style.setProperty('--title', fam + ", 'Cinzel', Georgia, serif"); else root.style.removeProperty('--title');
}
async function loadFonts2() {
  if (FT.list || FT.loading) return; FT.loading = true;
  try { FT.list = await bridge.fontsList(); } catch (_) { FT.list = { system: [], google: [] }; }
  FT.loading = false; if (S.view === 'settings') drawFontList();
}
function fontMatches() {
  const L = FT.list || { system: [], google: [] }, q = FT.q.trim().toLowerCase();
  const all = [...APP_FONTS.map((n) => [n, 'app', 'Built into the app']), ...L.system.map((n) => [n, 'system', 'On your PC']), ...L.google.map(([n, c]) => [n, 'google', 'Google Fonts' + (c ? ' · ' + c.toLowerCase().replace('_', ' ') : '')])];
  return all.filter(([n, s]) => (FT.src === 'all' || FT.src === s) && (!q || n.toLowerCase().includes(q)));
}
function fontSection() {
  const f = S.data.settings.font || {}, L = FT.list;
  return `<section class="panel stack"><div class="row"><div class="label grow">Font</div>${f.name ? `<button class="btn small ghost" data-act="x-font-reset">Reset to the app font</button>` : ''}</div>
    <div class="muted" style="margin:0">Now: <b style="font-family:var(--font-body, 'Alegreya Sans')">${esc(f.name || 'Alegreya Sans (the app font)')}</b>${f.src === 'google' ? ' · Google Fonts (needs internet the first time)' : ''}</div>
    <div class="row wrap"><label class="search grow">${icon('search')}<input type="search" id="font-q" placeholder="Search fonts (e.g. Roboto, Comic, serif)" value="${esc(FT.q)}"></label>
      ${[['all', 'All'], ['system', 'On my PC'], ['google', 'Google Fonts'], ['app', 'App fonts']].map(([v, n]) => `<button class="btn small ${FT.src === v ? 'primary' : 'ghost'}" data-act="x-font-src" data-v="${v}">${n}</button>`).join('')}</div>
    <div id="font-list" class="font-list">${L ? '' : '<p class="muted">Loading every font…</p>'}</div>
    <label class="row" style="gap:8px;font-size:13px"><input type="checkbox" data-chg="x-font-head" ${f.headings ? 'checked' : ''}> Use it for titles too</label>
    <p class="muted small" style="margin:0" id="font-count"></p></section>`;
}
function drawFontList() {
  const box = document.getElementById('font-list'); if (!box || !FT.list) return;
  const cur0 = (S.data.settings.font || {}).name || '';
  const hits = fontMatches(), shown = hits.slice(0, 60);
  box.innerHTML = shown.map(([n, s, sub]) => {
    if (s === 'google') loadGoogleCss(n, 'gfp-' + n.replace(/\W+/g, '-'), n);
    return `<button class="font-item ${n === cur0 ? 'on' : ''}" data-act="x-font-pick" data-n="${esc(n)}" data-s="${s}" style="font-family:'${esc(n).replace(/'/g, '')}', sans-serif">${esc(n)}<small>${esc(sub)}</small></button>`;
  }).join('') || '<p class="muted">No font with that name.</p>';
  const c = document.getElementById('font-count');
  if (c) c.textContent = `${hits.length.toLocaleString()} font${hits.length === 1 ? '' : 's'}${hits.length > 60 ? ' · showing the first 60, search to find more' : ''} · ${FT.list.system.length} on your PC · ${FT.list.google.length.toLocaleString()} Google Fonts`;
}
function startupSection() {
  const su = S.data.settings.startup || {};
  return `<section class="panel stack"><div class="label">Start with Windows</div>
    <label class="toggle"><input type="checkbox" data-chg="x-startup" ${su.on ? 'checked' : ''}><span><b>Open POE2 Companion when my PC starts</b><br><span class="muted">The app opens by itself after you sign in to Windows.</span></span></label>
    ${su.on ? `<label class="row" style="gap:8px;font-size:13px;margin-left:52px"><input type="checkbox" data-chg="x-startup-min" ${su.min ? 'checked' : ''}> Start it minimized (in the taskbar)</label>` : ''}</section>`;
}
Object.assign(EXTRA_ACTIONS, {
  'x-font-src': (el) => { FT.src = el.dataset.v; document.querySelectorAll('[data-act="x-font-src"]').forEach((b) => { b.classList.toggle('primary', b.dataset.v === FT.src); b.classList.toggle('ghost', b.dataset.v !== FT.src); }); drawFontList(); },
  'x-font-pick': (el) => { const n = el.dataset.n, panel = el.closest('.panel'), b = panel && panel.querySelector('.muted b'); saveSettings({ font: { ...(S.data.settings.font || {}), name: n, src: el.dataset.s } }); applyFont(); if (b) b.textContent = n; drawFontList(); toast('Font changed to ' + n + '.'); },
  'x-font-reset': () => { saveSettings({ font: null }); applyFont(); render(); }
});
document.addEventListener('input', (e) => { if (e.target && e.target.id === 'font-q') { FT.q = e.target.value; drawFontList(); } if (e.target && e.target.dataset && e.target.dataset.kf) KY.form[e.target.dataset.kf] = e.target.value; });
const _extrasInput2 = extrasInput;
extrasInput = function (e) {
  const t = e.target, k = t.dataset && t.dataset.chg;
  if (e.type === 'change' && k === 'x-font-head') { saveSettings({ font: { ...(S.data.settings.font || {}), headings: t.checked } }); applyFont(); return true; }
  if (e.type === 'change' && k === 'x-startup') { saveSettings({ startup: { ...(S.data.settings.startup || {}), on: t.checked } }); toast(t.checked ? 'POE2 Companion will open when your PC starts.' : 'It will not open by itself any more.'); render(); return true; }
  if (e.type === 'change' && k === 'x-startup-min') { saveSettings({ startup: { ...(S.data.settings.startup || {}), min: t.checked } }); return true; }
  return _extrasInput2(e);
};
