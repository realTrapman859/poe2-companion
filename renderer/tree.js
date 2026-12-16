/* POE2 Companion — passive skill tree viewer (Canvas 2D).
   Data: data/tree-data.json, made by build/build_tree.py from Path of Building (PoE2) tree data. */
'use strict';

// eslint-disable-next-line no-unused-vars
class TreeView {
  constructor(data, sprite, opts) {
    this.d = data; this.sprite = sprite; this.opts = opts; // opts: { onChange(sets), onHover(node|null) }
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'tree-canvas';
    this.canvas.tabIndex = 0;
    this.ctx = this.canvas.getContext('2d');
    this.nodes = new Map();
    for (const [id, n] of Object.entries(data.nodes)) {
      this.nodes.set(+id, { id: +id, x: n[0], y: n[1], t: n[2], name: n[3], stats: n[4], icon: n[5], asc: n[6], adj: [] });
    }
    for (const e of data.edges) {
      const a = this.nodes.get(e[0]), b = this.nodes.get(e[1]);
      if (a && b) { a.adj.push(b.id); b.adj.push(a.id); }
    }
    // spatial grid for fast hover
    this.cell = 500; this.grid = new Map();
    for (const n of this.nodes.values()) {
      const k = Math.floor(n.x / this.cell) + ':' + Math.floor(n.y / this.cell);
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(n);
    }
    this.cls = null; this.asc = ''; this.taken = new Set(); this.planned = new Set();
    this.mode = 'taken'; this.search = ''; this.matches = []; this.hover = null;
    this.s = 0.12; this.ox = 0; this.oy = 0; this.dirty = true;
    this.colors = {};
    this._bind();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ---------- public ----------
  setCharacter({ cls, asc, taken, planned }) {
    const clsObj = this.d.classes.find((c) => c.name === cls) || this.d.classes[0];
    const changed = !this.cls || this.cls.name !== clsObj.name;
    this.cls = clsObj; this.asc = asc || '';
    this.taken = new Set(taken || []); this.planned = new Set(planned || []);
    if (changed) this._needCenter = true;
    this._tryCenter();
    this.dirty = true;
  }
  _tryCenter() {
    if (!this._needCenter || !this.canvas.getBoundingClientRect().width) return;
    this._needCenter = false; this.centerOn(this.cls.start, 0.16);
  }
  setMode(m) { this.mode = m; }
  setColors(c) { this.colors = c; this.dirty = true; }
  setSearch(q) {
    this.search = q.trim().toLowerCase();
    this.matches = this.search.length < 2 ? [] : [...this.nodes.values()].filter((n) => this._visible(n) && (n.name.toLowerCase().includes(this.search) || n.stats.toLowerCase().includes(this.search)));
    this._mi = -1; this.dirty = true;
    return this.matches.length;
  }
  nextMatch() {
    if (!this.matches.length) return null;
    this._mi = (this._mi + 1) % this.matches.length;
    const n = this.matches[this._mi]; this.centerOn(n.id, Math.max(this.s, 0.35)); return n;
  }
  centerOn(id, scale) {
    const n = this.nodes.get(id); if (!n) return;
    if (scale) this.s = scale;
    const r = this.canvas.getBoundingClientRect();
    this.ox = r.width / 2 - n.x * this.s; this.oy = r.height / 2 - n.y * this.s; this.dirty = true;
  }
  zoom(f) { const r = this.canvas.getBoundingClientRect(); this._zoomAt(r.width / 2, r.height / 2, f); }
  fitAscendancy() {
    const start = this._ascStart(); if (start) this.centerOn(start, 0.35);
  }
  clear(which) {
    if (which === 'planned') this.planned.clear(); else this.taken.clear();
    this.dirty = true; this._emit();
  }
  nextToTake() {
    if (!this.cls) return [];
    const reach = new Set([...this.taken, this.cls.start]);
    const ascStart = this._ascStart(); if (ascStart) reach.add(ascStart);
    return [...this.planned].filter((id) => !this.taken.has(id) && this.nodes.get(id) && this.nodes.get(id).adj.some((a) => reach.has(a)))
      .map((id) => this.nodes.get(id));
  }
  counts() {
    let main = 0, asc = 0;
    for (const id of this.taken) { const n = this.nodes.get(id); if (!n) continue; if (n.asc) { if (n.t !== 5) asc++; } else if (n.t !== 4) main++; }
    let pm = 0; for (const id of this.planned) { const n = this.nodes.get(id); if (n && !n.asc && n.t !== 4) pm++; }
    return { main, asc, planned: pm };
  }
  resize() {
    const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) return;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.dirty = true; }
    this._tryCenter();
  }

  // ---------- rules ----------
  _visible(n) {
    if (n.asc) return n.asc === this.asc;
    if (n.t === 4) return n.id === this.cls.start;
    return true;
  }
  _ascStart() {
    if (!this.asc || !this.cls) return null;
    const a = this.cls.asc.find((x) => x.name === this.asc); return a ? a.start : null;
  }
  _root(n) { return n.asc ? this._ascStart() : this.cls.start; }
  _click(n) {
    if (!n || !this._visible(n) || n.t === 4 || n.t === 5) return;
    const set = this.mode === 'plan' ? this.planned : this.taken;
    if (set.has(n.id)) {
      set.delete(n.id);
      this._prune(set, n.asc);
    } else {
      const base = new Set(this.mode === 'plan' ? [...this.planned, ...this.taken] : this.taken);
      const path = this._path(n, base);
      if (!path) return;
      path.forEach((id) => set.add(id));
    }
    this.dirty = true; this._emit();
  }
  // shortest path from the allocated area (or the start) to node n
  _path(n, base) {
    const root = this._root(n); if (!root) return null;
    const sources = new Set([root]);
    for (const id of base) { const m = this.nodes.get(id); if (m && !!m.asc === !!n.asc && (!n.asc || m.asc === n.asc)) sources.add(id); }
    const prev = new Map(), q = [];
    for (const s of sources) { prev.set(s, null); q.push(s); }
    let qi = 0;
    while (qi < q.length) {
      const cur = q[qi++];
      if (cur === n.id) break;
      for (const a of this.nodes.get(cur).adj) {
        if (prev.has(a)) continue;
        const m = this.nodes.get(a);
        if (!this._visible(m) || (m.t === 4 && m.id !== root)) continue;
        prev.set(a, cur); q.push(a);
      }
    }
    if (!prev.has(n.id)) return null;
    const out = []; let c = n.id;
    while (c != null && !sources.has(c)) { out.push(c); c = prev.get(c); }
    return out;
  }
  // remove nodes no longer connected to the start
  _prune(set, ascName) {
    const root = ascName ? this._ascStart() : this.cls.start;
    const keep = new Set([root]), q = [root];
    while (q.length) {
      const cur = q.pop();
      for (const a of this.nodes.get(cur).adj) if (set.has(a) && !keep.has(a)) { keep.add(a); q.push(a); }
    }
    for (const id of [...set]) { const m = this.nodes.get(id); if (m && (!!m.asc === !!ascName) && !keep.has(id)) set.delete(id); }
  }
  _emit() { this.opts.onChange && this.opts.onChange({ taken: [...this.taken], planned: [...this.planned] }); }

  // ---------- input ----------
  _bind() {
    const c = this.canvas;
    let drag = null;
    c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
        if (drag.moved) { this.ox = drag.ox + dx; this.oy = drag.oy + dy; this.dirty = true; c.style.cursor = 'grabbing'; }
      }
      const r = c.getBoundingClientRect();
      const n = this._hit(e.clientX - r.left, e.clientY - r.top);
      if (n !== this.hover) { this.hover = n; this.dirty = true; this.opts.onHover && this.opts.onHover(n, e.clientX, e.clientY); }
      else if (n && this.opts.onHover) this.opts.onHover(n, e.clientX, e.clientY);
      if (!drag || !drag.moved) c.style.cursor = n ? 'pointer' : 'grab';
    });
    c.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) { const r = c.getBoundingClientRect(); this._click(this._hit(e.clientX - r.left, e.clientY - r.top)); }
      drag = null; c.style.cursor = 'grab';
    });
    c.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.dirty = true; this.opts.onHover && this.opts.onHover(null); } });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      this._zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
    c.addEventListener('keydown', (e) => {
      const step = 80;
      if (e.key === '+' || e.key === '=') this.zoom(1.25); else if (e.key === '-') this.zoom(0.8);
      else if (e.key === 'ArrowLeft') this.ox += step; else if (e.key === 'ArrowRight') this.ox -= step;
      else if (e.key === 'ArrowUp') this.oy += step; else if (e.key === 'ArrowDown') this.oy -= step; else return;
      e.preventDefault(); this.dirty = true;
    });
    new ResizeObserver(() => this.resize()).observe(c);
  }
  _zoomAt(px, py, f) {
    const ns = Math.min(1.6, Math.max(0.025, this.s * f));
    const wx = (px - this.ox) / this.s, wy = (py - this.oy) / this.s;
    this.s = ns; this.ox = px - wx * ns; this.oy = py - wy * ns; this.dirty = true;
  }
  _radius(n) { return [26, 40, 56, 34, 70, 44, 26][n.t] || 26; }
  _hit(px, py) {
    const wx = (px - this.ox) / this.s, wy = (py - this.oy) / this.s;
    const gx = Math.floor(wx / this.cell), gy = Math.floor(wy / this.cell);
    let best = null, bd = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const n of this.grid.get((gx + i) + ':' + (gy + j)) || []) {
        if (!this._visible(n)) continue;
        const d = Math.hypot(n.x - wx, n.y - wy), r = Math.max(this._radius(n), 10 / this.s);
        if (d < r && d < bd) { bd = d; best = n; }
      }
    }
    return best;
  }

  // ---------- drawing ----------
  _loop() {
    if (this.dirty && this.canvas.isConnected) { this.dirty = false; this._draw(); }
    requestAnimationFrame(this._loop);
  }
  _state(id) { return this.taken.has(id) ? 2 : this.planned.has(id) ? 1 : 0; }
  _draw() {
    const ctx = this.ctx, dpr = window.devicePixelRatio || 1, C = this.colors;
    const W = this.canvas.width, H = this.canvas.height;
    if (!this.cls || !W) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.bg || '#0b0907'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(this.s * dpr, 0, 0, this.s * dpr, this.ox * dpr, this.oy * dpr);
    const vx0 = -this.ox / this.s - 100, vy0 = -this.oy / this.s - 100;
    const vx1 = vx0 + W / dpr / this.s + 200, vy1 = vy0 + H / dpr / this.s + 200;
    const inView = (n) => n.x > vx0 && n.x < vx1 && n.y > vy0 && n.y < vy1;
    // glow at the class start
    const st = this.nodes.get(this.cls.start);
    const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, 2600);
    g.addColorStop(0, C.glow || 'rgba(217,174,94,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(st.x - 2600, st.y - 2600, 5200, 5200);
    // the ascendancy sits in the middle of the tree, like in the game
    if (this.asc) {
      ctx.beginPath(); ctx.arc(0, 0, 1400, 0, Math.PI * 2);
      const ag = ctx.createRadialGradient(0, 0, 200, 0, 0, 1400);
      ag.addColorStop(0, 'rgba(0,0,0,.55)'); ag.addColorStop(1, 'rgba(0,0,0,.25)');
      ctx.fillStyle = ag; ctx.fill();
      ctx.lineWidth = 14; ctx.strokeStyle = C.accent || '#d9ae5e'; ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1;
    }
    // connections: dim first, then planned, then taken on top
    for (const pass of [0, 1, 2]) {
      ctx.beginPath();
      for (const e of this.d.edges) {
        const a = this.nodes.get(e[0]), b = this.nodes.get(e[1]);
        if (!this._visible(a) || !this._visible(b)) continue;
        if (!inView(a) && !inView(b)) continue;
        const sa = this._state(a.id) || (a.t === 4 || a.t === 5 ? 2 : 0), sb = this._state(b.id) || (b.t === 4 || b.t === 5 ? 2 : 0);
        const s = Math.min(sa, sb);
        if (s !== pass) continue;
        if (e.length > 2) {
          const [cx, cy, r] = [e[2], e[3], e[4]];
          const a1 = Math.atan2(a.y - cy, a.x - cx); let d = Math.atan2(b.y - cy, b.x - cx) - a1;
          while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          ctx.moveTo(a.x, a.y); ctx.arc(cx, cy, r, a1, a1 + d, d < 0);
        } else { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      }
      ctx.lineWidth = pass === 2 ? 16 : pass === 1 ? 12 : 7;
      ctx.strokeStyle = pass === 2 ? (C.accent || '#D9AE5E') : pass === 1 ? (C.plan || '#4CC3FF') : (C.line || 'rgba(120,105,85,.55)');
      ctx.stroke();
    }
    // nodes
    const showIcons = this.s > 0.07 && this.sprite && this.sprite.complete;
    const matchSet = new Set(this.matches.map((m) => m.id));
    for (const n of this.nodes.values()) {
      if (!this._visible(n) || !inView(n)) continue;
      const r = this._radius(n), s = n.t === 4 || n.t === 5 ? 2 : this._state(n.id);
      if (showIcons && n.icon >= 0 && n.t !== 4 && n.t !== 5) {
        const ic = this.d.icons[n.icon];
        ctx.save(); ctx.beginPath(); ctx.arc(n.x, n.y, r * 0.82, 0, Math.PI * 2); ctx.clip();
        ctx.globalAlpha = s ? 1 : 0.55;
        ctx.drawImage(this.sprite, ic[0], ic[1], ic[2], ic[3], n.x - r * 0.82, n.y - r * 0.82, r * 1.64, r * 1.64);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(n.x, n.y, r * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = s === 2 ? (C.accent || '#D9AE5E') : s === 1 ? (C.plan || '#4CC3FF') : (C.node || '#5a5045'); ctx.fill();
      }
      // frame
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.lineWidth = n.t === 2 ? 12 : n.t === 1 || n.t === 4 || n.t === 5 ? 9 : 6;
      ctx.strokeStyle = s === 2 ? (C.accent2 || '#F0CB82') : s === 1 ? (C.plan || '#4CC3FF') : (n.t === 2 ? '#8a6a3a' : n.t === 1 ? '#7a6a52' : '#4a4138');
      ctx.stroke();
      if (n.t === 2) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 14, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.stroke(); }
      if (matchSet.has(n.id)) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 30, 0, Math.PI * 2); ctx.lineWidth = 10; ctx.strokeStyle = C.match || '#FF5DA2'; ctx.stroke(); }
      if (this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, r + 18, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    }
    // labels for notables/keystones when zoomed in
    if (this.s > 0.28) {
      ctx.font = `600 ${Math.round(13 / this.s)}px Inter, Segoe UI, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = C.text || '#EEE7DA';
      for (const n of this.nodes.values()) {
        if ((n.t === 1 || n.t === 2 || n.t === 5 || n.t === 4) && this._visible(n) && inView(n)) ctx.fillText(n.t === 4 ? this.cls.name : n.name, n.x, n.y + this._radius(n) + 22 / this.s);
      }
    }
  }
}
window.TreeView = TreeView;
