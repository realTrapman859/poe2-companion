// The mini window: a small always-on-top panel with your timer, next zone and pinned note.
// It reads this app's own saved data only. It never reads or touches the game.
'use strict';
const MINI = window.api;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let data = null, world = null, lastHtml = '';
function fmt(ms) { if (ms == null) return '—'; const h = Math.floor(ms / 3600e3), m = Math.floor(ms / 60e3) % 60, s = Math.floor(ms / 1e3) % 60, d = Math.floor(ms / 100) % 10; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0') + '.' + d; }
function draw() {
  if (!data) return;
  document.documentElement.dataset.theme = (data.settings && data.settings.theme) || 'ember';
  const st = data.timer || {}, run = st.run, names = st.names || [];
  const now = run ? (run.paused || Date.now()) - run.start - (run.pausedTotal || 0) : 0;
  const c = (data.characters || []).find((x) => x.id === (data.settings || {}).activeChar) || (data.characters || [])[0] || {};
  const done = new Set(c.zones || []);
  let next = null;
  if (world) for (const a of world.acts) { for (const z of a.zones) if (!z.town && !done.has(z.id)) { next = { ...z, act: a.act }; break; } if (next) break; }
  const note = (data.notes || []).filter((n) => n.pin).sort((a, b) => b.at - a.at)[0] || null;
  const split = run && names[(run.splits || []).length];
  const f = data.farm && data.farm.cur;
  const html = `<div class="lbl">${run ? (run.done ? 'Run done' : run.paused ? 'Paused' : 'Timer') : 'Timer'}</div><div class="time" id="mt"></div>
    ${split && !run.done ? `<div class="split">Next split: ${esc(split)}</div>` : ''}
    <div class="btns"><button data-k="start">${run && !run.paused ? 'Pause' : 'Start'}</button><button data-k="split">Split</button><button data-k="reset">Reset</button></div>
    ${f ? `<div class="sec"><div class="lbl">Map running</div>${esc(f.map || 'Map')} · <span id="mf"></span></div>` : ''}
    ${next ? `<div class="sec"><div class="lbl">Next zone (${esc(c.name || '')})</div><b>${esc(next.name)}</b> · Act ${next.act} · level ${next.level}${(next.bosses || []).length ? `<div class="split">Boss: ${esc(next.bosses.join(', '))}</div>` : ''}</div>` : ''}
    ${note ? `<div class="sec"><div class="lbl">📌 ${esc(note.title || 'Note')}</div><div class="note">${esc(note.text).slice(0, 600)}</div></div>` : ''}`;
  if (html !== lastHtml) { document.getElementById('body').innerHTML = html; lastHtml = html; MINI.mini.resize(document.getElementById('mini').offsetHeight + 14); }
  const mt = document.getElementById('mt'); if (mt) mt.textContent = fmt(now);
  const mf = document.getElementById('mf'); if (mf && f) mf.textContent = fmt(Date.now() - f.start).replace(/\.\d$/, '');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'hide') { MINI.mini.toggle(false); return; }
  if (b.dataset.k) { MINI.mini.act(b.dataset.k); setTimeout(refresh, 150); }
});
async function refresh() { try { data = await MINI.getStore(); draw(); } catch (_) {} }
(async () => {
  try { world = await MINI.getWorld(); } catch (_) {}
  await refresh();
  setInterval(refresh, 1000);
  setInterval(draw, 100);
})();
