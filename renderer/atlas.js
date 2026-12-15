/* POE2 Companion — Atlas tracker (Canvas 2D).
   The in-game Atlas is randomly made for each player, so this shows every endgame place type from the game's data
   on one game-style star map: click a place to see what it is and mark it done. */
'use strict';

// eslint-disable-next-line no-unused-vars
class AtlasView {
  constructor(data, opts) {
    this.d = data; this.opts = opts; // opts: { onSelect(area), onHover(area,x,y) }
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'tree-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.done = new Set(); this.sel = null; this.hover = null; this.filter = 'all'; this.search = '';
    this.s = 0.55; this.ox = 0; this.oy = 0; this.dirty = true; this.colors = {};
    this._layout();
    this._bind();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ---------- layout: a seeded, game-like web of nodes ----------
  _layout() {
    let seed = 1337;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const areas = this.d.areas.map((a) => ({ ...a }));
    const nodes = [];
    const hub = { id: '__hub', name: 'Ziggurat Refuge', kind: 'hub', x: 0, y: 0, desc: 'Where your Atlas journey starts.', bosses: [], biome: '' };
    nodes.push(hub);
    const R = 1500;
    const far = (x, y, min) => nodes.every((n) => Math.hypot(n.x - x, n.y - y) > min);
    const place = (a, rMin, rMax, min) => {
      for (let t = 0; t < 4000; t++) {
        const ang = rnd() * Math.PI * 2, r = rMin + Math.sqrt(rnd()) * (rMax - rMin);
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r * 0.78;
        if (far(x, y, min)) { a.x = x; a.y = y; nodes.push(a); return; }
        if (t % 500 === 499) min *= 0.9;
      }
      a.x = (rnd() - 0.5) * R * 2; a.y = (rnd() - 0.5) * R * 1.5; nodes.push(a);
    };
    const by = (k) => areas.filter((a) => a.kind === k);
    // pinnacle bosses on the outer rim, evenly spaced
    by('pinnacle').forEach((a, i, arr) => { const ang = -Math.PI / 2 + (i / arr.length) * Math.PI * 2; a.x = Math.cos(ang) * (R + 260); a.y = Math.sin(ang) * (R + 260) * 0.78; nodes.push(a); });
    by('citadel').forEach((a) => place(a, R * 0.72, R * 0.98, 260));
    by('tower').forEach((a) => place(a, R * 0.35, R * 0.8, 240));
    by('unique').forEach((a) => place(a, R * 0.2, R * 0.95, 170));
    by('map').forEach((a) => place(a, 160, R, 118));
    // connections: each node to its nearest neighbours, like the game's web
    const edges = new Set();
    for (const n of nodes) {
      const near = nodes.filter((m) => m !== n).map((m) => [m, Math.hypot(m.x - n.x, m.y - n.y)]).sort((a, b) => a[1] - b[1]);
      const k = n.kind === 'pinnacle' ? 2 : n.kind === 'hub' ? 6 : 3;
      near.slice(0, k).forEach(([m, d]) => { if (d < 520 || n.kind === 'pinnacle') edges.add([n.id, m.id].sort().join('|')); });
    }
    for (const n of nodes) { n.dx = n.x; n.dy = n.y; }
    this.nodes = nodes; this.byId = new Map(nodes.map((n) => [n.id, n]));
    this.edges = [...edges].map((e) => e.split('|').map((id) => this.byId.get(id)));
    // starfield + fog painted once
    this.stars = Array.from({ length: 900 }, () => ({ x: (rnd() - 0.5) * 4600, y: (rnd() - 0.5) * 3800, r: rnd() * 2.2 + 0.4, a: rnd() * 0.6 + 0.15 }));
  }

  // ---------- public ----------
  // Positions the player moved to match their own game: { id: [x, y] }.
  setPositions(pos) {
    this.mine = new Set(Object.keys(pos || {}));
    for (const n of this.nodes) { const p = pos && pos[n.id]; n.x = p ? p[0] : n.dx; n.y = p ? p[1] : n.dy; }
    this.dirty = true;
  }
  // Only show the start, places the player moved, and places they finished.
  setOnlyMine(on) { this.onlyMine = !!on; this.dirty = true; }
  _shown(n) { return !this.onlyMine || n.kind === 'hub' || this.done.has(n.id) || (this.mine && this.mine.has(n.id)); }
  setEditing(on) { this.editing = !!on; this.dirty = true; }
  // Screenshot of the player's in-game Atlas drawn behind the map: { src, alpha, size, x, y } (x/y = offset, size = width in map units).
  setBackdrop(b) {
    this.bgOpts = b || null;
    if (!b || !b.src) { this.bg = null; this.dirty = true; return; }
    if (this.bg && this.bg.src === b.src) { this.dirty = true; return; }
    const img = new Image(); img.onload = () => { this.dirty = true; }; img.src = b.src; this.bg = img;
  }
  setDone(ids) { this.done = new Set(ids || []); this.dirty = true; }
  setColors(c) { this.colors = c; this.dirty = true; }
  setFilter(f) { this.filter = f; this.dirty = true; }
  setSearch(q) { this.search = q.trim().toLowerCase(); this.dirty = true; return this.nodes.filter((n) => this._match(n)).length; }
  select(id) { this.sel = this.byId.get(id) || null; this.dirty = true; return this.sel; }
  centerOn(id, scale) {
    const n = this.byId.get(id); if (!n) return; if (scale) this.s = scale;
    const r = this.canvas.getBoundingClientRect(); this.ox = r.width / 2 - n.x * this.s; this.oy = r.height / 2 - n.y * this.s; this.dirty = true;
  }
  fit() {
    const r = this.canvas.getBoundingClientRect(); if (!r.width) { this._needFit = true; return; }
    this.s = Math.min(r.width / 3700, r.height / 3100); this.ox = r.width / 2; this.oy = r.height / 2; this.dirty = true;
  }
  zoom(f) { const r = this.canvas.getBoundingClientRect(); this._zoomAt(r.width / 2, r.height / 2, f); }
  counts() {
    const c = {}; for (const k of ['map', 'unique', 'tower', 'citadel', 'pinnacle']) c[k] = { done: 0, total: 0 };
    for (const n of this.nodes) { if (!c[n.kind]) continue; c[n.kind].total++; if (this.done.has(n.id)) c[n.kind].done++; }
    return c;
  }
  resize() {
    const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) return;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.dirty = true; }
    if (this._needFit) { this._needFit = false; this.fit(); }
  }

  _match(n) {
    if (n.kind === 'hub') return false;
    if (this.filter !== 'all' && !(this.filter === 'todo' ? !this.done.has(n.id) : this.filter === 'done' ? this.done.has(n.id) : n.kind === this.filter)) return false;
    if (this.search && !(n.name.toLowerCase().includes(this.search) || (n.bosses || []).join(' ').toLowerCase().includes(this.search) || (n.biome || '').includes(this.search))) return false;
    return true;
  }

  // ---------- input ----------
  _bind() {
    const c = this.canvas; let drag = null;
    c.addEventListener('pointerdown', (e) => {
      const r = c.getBoundingClientRect();
      const node = this.editing ? this._hit(e.clientX - r.left, e.clientY - r.top) : null;
      const bgMove = this.editing && !node && e.shiftKey && this.bgOpts && this.bg;
      drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false, node, nx: node && node.x, ny: node && node.y, bgMove, bx: bgMove ? this.bgOpts.x || 0 : 0, by: bgMove ? this.bgOpts.y || 0 : 0 };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
        if (drag.moved) {
          if (drag.node) { drag.node.x = drag.nx + dx / this.s; drag.node.y = drag.ny + dy / this.s; }
          else if (drag.bgMove) { this.bgOpts.x = drag.bx + dx / this.s; this.bgOpts.y = drag.by + dy / this.s; }
          else { this.ox = drag.ox + dx; this.oy = drag.oy + dy; }
          this.dirty = true; c.style.cursor = 'grabbing';
        }
      }
      const r = c.getBoundingClientRect(); const n = this._hit(e.clientX - r.left, e.clientY - r.top);
      if (n !== this.hover) { this.hover = n; this.dirty = true; }
      this.opts.onHover && this.opts.onHover(n, e.clientX, e.clientY);
      if (!drag || !drag.moved) c.style.cursor = n ? (this.editing ? 'move' : 'pointer') : 'grab';
    });
    c.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) { const r = c.getBoundingClientRect(); const n = this._hit(e.clientX - r.left, e.clientY - r.top); if (n && n.kind !== 'hub') { this.sel = n; this.dirty = true; this.opts.onSelect && this.opts.onSelect(n); } }
      if (drag && drag.moved && drag.node && this.opts.onMoveNode) this.opts.onMoveNode(drag.node);
      if (drag && drag.moved && drag.bgMove && this.opts.onMoveBackdrop) this.opts.onMoveBackdrop(this.bgOpts);
      drag = null; c.style.cursor = 'grab';
    });
    c.addEventListener('pointerleave', () => { this.hover = null; this.dirty = true; this.opts.onHover && this.opts.onHover(null); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const r = c.getBoundingClientRect(); this._zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    new ResizeObserver(() => this.resize()).observe(c);
  }
  _zoomAt(px, py, f) {
    const ns = Math.min(2.5, Math.max(0.12, this.s * f));
    const wx = (px - this.ox) / this.s, wy = (py - this.oy) / this.s;
    this.s = ns; this.ox = px - wx * ns; this.oy = py - wy * ns; this.dirty = true;
  }
  _r(n) { return { hub: 46, pinnacle: 44, citadel: 34, tower: 30, unique: 28, map: 18 }[n.kind] || 18; }
  _hit(px, py) {
    const wx = (px - this.ox) / this.s, wy = (py - this.oy) / this.s;
    let best = null, bd = Infinity;
    for (const n of this.nodes) { if (!this._shown(n) && !this.editing) continue; const d = Math.hypot(n.x - wx, n.y - wy); if (d < Math.max(this._r(n) + 6, 12 / this.s) && d < bd) { bd = d; best = n; } }
    return best;
  }

  // ---------- drawing ----------
  _loop() { if (this.dirty && this.canvas.isConnected) { this.dirty = false; this._draw(); } requestAnimationFrame(this._loop); }
  _biome(b) { return { forest: '#5fae6a', desert: '#d6b16a', swamp: '#5aa99a', mountain: '#a9b4c2', grass: '#a6c35c', water: '#5aa8e0' }[b] || '#b9a98c'; }
  _draw() {
    const ctx = this.ctx, dpr = window.devicePixelRatio || 1, C = this.colors, W = this.canvas.width, H = this.canvas.height;
    if (!W) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
    bg.addColorStop(0, '#141a24'); bg.addColorStop(1, '#05070b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(this.s * dpr, 0, 0, this.s * dpr, this.ox * dpr, this.oy * dpr);
    // stars
    for (const st of this.stars) { ctx.globalAlpha = st.a; ctx.fillStyle = '#cfd8ff'; ctx.fillRect(st.x, st.y, st.r, st.r); }
    ctx.globalAlpha = 1;
    if (this.bg && this.bg.complete && this.bg.naturalWidth) {
      const o = this.bgOpts, w = o.size || 3600, h = w * this.bg.naturalHeight / this.bg.naturalWidth;
      ctx.globalAlpha = o.alpha == null ? 0.55 : o.alpha;
      ctx.drawImage(this.bg, (o.x || 0) - w / 2, (o.y || 0) - h / 2, w, h);
      ctx.globalAlpha = 1;
    }
    // explored light around finished places (fog of war)
    ctx.globalCompositeOperation = 'lighter';
    for (const n of this.nodes) {
      if (!(this.done.has(n.id) || n.kind === 'hub')) continue;
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 260);
      g.addColorStop(0, 'rgba(255,200,120,0.16)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.fillRect(n.x - 260, n.y - 260, 520, 520);
    }
    ctx.globalCompositeOperation = 'source-over';
    // paths
    const filtering = this.filter !== 'all' || this.search;
    for (const [a, b] of this.edges) {
      if (!this._shown(a) || !this._shown(b)) continue;
      const lit = (this.done.has(a.id) || a.kind === 'hub') && (this.done.has(b.id) || b.kind === 'hub');
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineWidth = lit ? 5 : 3; ctx.strokeStyle = lit ? 'rgba(240,203,130,0.75)' : 'rgba(140,150,175,0.22)';
      if (!lit) ctx.setLineDash([10, 10]); ctx.stroke(); ctx.setLineDash([]);
    }
    // nodes
    for (const n of this.nodes) {
      const r = this._r(n), done = this.done.has(n.id) || n.kind === 'hub', dim = filtering && !this._match(n) && n.kind !== 'hub';
      const hidden = !this._shown(n);
      if (hidden && !this.editing) continue;
      ctx.globalAlpha = hidden ? 0.22 : dim ? 0.18 : 1;
      if (done) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 14, 0, Math.PI * 2); ctx.fillStyle = 'rgba(240,203,130,0.18)'; ctx.fill(); }
      ctx.beginPath();
      if (n.kind === 'unique' || n.kind === 'hub') { ctx.moveTo(n.x, n.y - r); ctx.lineTo(n.x + r, n.y); ctx.lineTo(n.x, n.y + r); ctx.lineTo(n.x - r, n.y); ctx.closePath(); }
      else if (n.kind === 'tower') { ctx.moveTo(n.x - r * 0.55, n.y + r); ctx.lineTo(n.x - r * 0.35, n.y - r); ctx.lineTo(n.x + r * 0.35, n.y - r); ctx.lineTo(n.x + r * 0.55, n.y + r); ctx.closePath(); }
      else if (n.kind === 'citadel') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](n.x + Math.cos(a) * r, n.y + Math.sin(a) * r); } ctx.closePath(); }
      else ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      const base = n.kind === 'map' ? this._biome(n.biome) : n.kind === 'unique' ? '#e0a64a' : n.kind === 'tower' ? '#8fb7ff' : n.kind === 'citadel' ? '#c07cff' : n.kind === 'pinnacle' ? '#ff5a4a' : '#f0cb82';
      ctx.fillStyle = done ? base : '#1a1f2a'; ctx.fill();
      ctx.lineWidth = n.kind === 'map' ? 4 : 6; ctx.strokeStyle = done ? '#f8e3b0' : base; ctx.stroke();
      if (n.kind === 'pinnacle') { ctx.beginPath(); ctx.arc(n.x, n.y, r + 12, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = done ? '#f8e3b0' : 'rgba(255,90,74,0.6)'; ctx.stroke(); }
      if (done && n.kind !== 'hub') { ctx.beginPath(); ctx.moveTo(n.x - r * 0.4, n.y); ctx.lineTo(n.x - r * 0.1, n.y + r * 0.35); ctx.lineTo(n.x + r * 0.45, n.y - r * 0.35); ctx.lineWidth = 5; ctx.strokeStyle = '#1b1206'; ctx.stroke(); }
      if (this.editing && n.kind !== 'hub' && this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 34, 0, Math.PI * 2); ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.strokeStyle = '#7fd3ff'; ctx.stroke(); ctx.setLineDash([]); }
      if (this.sel === n || this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 22, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      if (this.search && this._match(n)) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 30, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = '#FF5DA2'; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // labels
    ctx.textAlign = 'center';
    for (const n of this.nodes) {
      if (!this._shown(n) && !this.editing) continue;
      const big = n.kind !== 'map';
      if (!big && this.s < 0.5) continue;
      if (filtering && !this._match(n) && n.kind !== 'hub') continue;
      const fs = (big ? 15 : 12) / Math.max(this.s, 0.35);
      ctx.font = `${big ? 700 : 500} ${fs}px Cinzel, Georgia, serif`;
      ctx.fillStyle = this.done.has(n.id) || n.kind === 'hub' ? '#f8e3b0' : big ? '#d9dbe6' : 'rgba(200,205,220,0.75)';
      ctx.fillText(n.name, n.x, n.y + this._r(n) + fs * 1.15);
    }
  }
}
window.AtlasView = AtlasView;
