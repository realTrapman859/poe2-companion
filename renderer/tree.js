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
      this.nodes.set(+id, { id: +id, x: n[0], y: n[1], t: n[2], name: n[3], stats: n[4], icon: n[5], asc: n[6], lore: n[7] || '', opts: n[8] || [], flags: n[9] || 0, variant: n[10] || 0, adj: [] });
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
    this.cls = null; this.asc = ''; this.taken = new Set(); this.planned = new Set(); this.choices = {}; this.hoverPath = new Set();
    this.textScale = 1;
    // game art: node frames, the centre ring and class/ascendancy portraits
    const img = (src) => { const i = new Image(); i.onload = () => { this.dirty = true; }; i.src = src; return i; };
    this.frameImg = img('tree/frame.webp'); this.ringImg = img('tree/group-background.webp'); this.artImg = {};
    this.mode = 'taken'; this.search = ''; this.matches = []; this.hover = null;
    this.s = 0.12; this.ox = 0; this.oy = 0; this.dirty = true;
    this.colors = {};
    this._bind();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ---------- public ----------
  setCharacter({ cls, asc, taken, planned, choices }) {
    this.choices = { ...(choices || {}) };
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
  // pictures of the jewels in your sockets: { nodeId: 'items/....webp' }
  setJewels(map) {
    this.jewelImg = {};
    for (const [id, src] of Object.entries(map || {})) { const i = new Image(); i.onload = () => { this.dirty = true; }; i.src = src; this.jewelImg[id] = i; }
    this.dirty = true;
  }
  setTextScale(f) { this.textScale = f || 1; this.dirty = true; }
  // a choice on a node with options (e.g. "Select one option to allocate")
  choose(id, effectId) {
    if (effectId) this.choices[id] = effectId; else delete this.choices[id];
    // nodes that only show for another choice are dropped
    for (const set of [this.taken, this.planned]) for (const nid of [...set]) { const m = this.nodes.get(nid); if (m && !this._visible(m)) set.delete(nid); }
    this.dirty = true; this._emit();
  }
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
  // how many points it takes to reach a node from what is taken now (path planner)
  pathCost(id) { const n = this.nodes.get(id); if (!n || this.taken.has(id) || !this._visible(n)) return 0; const p = this._path(n, this.taken); return p ? p.length : null; }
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
    if (n.flags & 8 && !this.taken.has(n.id)) return false;
    if (n.variant) { const ch = this.choices[n.variant[0]]; if (n.variant[1] ? ch !== n.variant[1] : !!ch) return false; }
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
    if (!set.has(n.id) && n.opts.length && this.opts.onChoose && !this._choosing) {
      // nodes with options ask which one first, like the game's "Select one option to allocate"
      this._choosing = true;
      this.opts.onChoose(n, (effectId) => { this._choosing = false; if (effectId == null) return; this.choices[n.id] = effectId; this._click(n); });
      return;
    }
    this._choosing = false;
    if (set.has(n.id)) {
      set.delete(n.id);
      if (this.choices[n.id] && !this.taken.has(n.id) && !this.planned.has(n.id)) { delete this.choices[n.id]; for (const s2 of [this.taken, this.planned]) for (const nid of [...s2]) { const m = this.nodes.get(nid); if (m && !this._visible(m)) s2.delete(nid); } }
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
  // Quest rewards (permanent bonuses from the campaign) shown as medallions around the centre ring, like the game.
  // list: [{ q: reward, status: 'got'|'missing'|'unknown', chosen }]
  setQuests(list) {
    const n = list.length, R = 1590;
    this.quests = list.map((it, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2; // clockwise from the top, in campaign order
      return { ...it, quest: true, x: Math.cos(a) * R, y: Math.sin(a) * R };
    });
    this.dirty = true;
  }
  _hitQuest(mx, my) {
    if (!this.quests) return null;
    const x = (mx - this.ox) / this.s, y = (my - this.oy) / this.s;
    return this.quests.find((q) => Math.hypot(q.x - x, q.y - y) < 66) || null;
  }
  _questGlyph(it) {
    const t = (it.chosen || it.q.stat || '').toLowerCase();
    if (it.q.points) return { txt: String(it.q.points), col: '#e8d7a8' };
    if (it.q.options && !it.chosen) return { txt: '?', col: '#cfc2a2' };
    if (/cold resist/.test(t)) return { dot: '#4fa3ff' };
    if (/fire resist/.test(t)) return { dot: '#ff5a3c' };
    if (/lightning resist/.test(t)) return { dot: '#ffd84a' };
    if (/elemental resist/.test(t)) return { dot: '#d9b0ff' };
    if (/spirit/.test(t)) return { txt: '✦', col: '#8fd4ff' };
    if (/life/.test(t)) return { txt: '♥', col: '#ff6b6b' };
    if (/mana/.test(t)) return { txt: '◆', col: '#6f8dff' };
    if (/strength/.test(t)) return { txt: 'S', col: '#ff8a7a' };
    if (/dexterity/.test(t)) return { txt: 'D', col: '#8ef08e' };
    if (/intelligence/.test(t)) return { txt: 'I', col: '#8fb8ff' };
    if (/attributes/.test(t)) return { txt: 'A', col: '#e8d7a8' };
    if (/charm/.test(t)) return { txt: 'C', col: '#e8d7a8' };
    return { txt: '★', col: '#e8d7a8' };
  }
  _drawQuests(ctx) {
    if (!this.quests) return;
    for (const it of this.quests) {
      const got = it.status === "got", r = 50, g = got ? this._questGlyph(it) : null;
      ctx.beginPath(); ctx.arc(it.x, it.y, r, 0, Math.PI * 2);
      const fill = ctx.createRadialGradient(it.x, it.y - 20, 6, it.x, it.y, r);
      fill.addColorStop(0, got ? '#3b3020' : '#1d1f24'); fill.addColorStop(1, got ? '#15110b' : '#0b0c0f');
      ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = got ? '#c9a45f' : '#4a4438'; ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(it.x, it.y, r - 10, 0, Math.PI * 2); ctx.strokeStyle = got ? 'rgba(255,220,150,.45)' : 'rgba(120,110,95,.35)'; ctx.stroke();
      if (this.hover === it) { ctx.beginPath(); ctx.arc(it.x, it.y, r + 14, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!got) { ctx.font = `700 ${r}px Cinzel, serif`; ctx.fillStyle = it.status === 'missing' ? '#5c5548' : '#8b8170'; ctx.fillText('?', it.x, it.y + 4); continue; }
      if (g.dot) { ctx.beginPath(); ctx.arc(it.x, it.y, 22, 0, Math.PI * 2); ctx.fillStyle = g.dot; ctx.shadowColor = g.dot; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0; }
      else { ctx.font = `700 ${g.txt.length > 1 ? 48 : 60}px Cinzel, serif`; ctx.fillStyle = g.col; ctx.fillText(g.txt, it.x, it.y + 4); }
    }
    ctx.textBaseline = 'alphabetic';
  }
  _emit() { this.opts.onChange && this.opts.onChange({ taken: [...this.taken], planned: [...this.planned], choices: { ...this.choices } }); }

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
      let n = this._hit(e.clientX - r.left, e.clientY - r.top);
      if (!n) n = this._hitQuest(e.clientX - r.left, e.clientY - r.top);
      if (n !== this.hover) {
        this.hover = n; this.dirty = true;
        // light up the path you would take to reach the hovered node
        this.hoverPath = new Set();
        if (n && !n.quest && this._visible(n) && n.t !== 4 && n.t !== 5 && !this.taken.has(n.id)) {
          const p = this._path(n, new Set([...this.taken, ...this.planned])); if (p) p.forEach((id) => this.hoverPath.add(id));
        }
        this.opts.onHover && this.opts.onHover(n, e.clientX, e.clientY);
      }
      else if (n && this.opts.onHover) this.opts.onHover(n, e.clientX, e.clientY);
      if (!drag || !drag.moved) c.style.cursor = n ? 'pointer' : 'grab';
    });
    c.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved) { const r = c.getBoundingClientRect(); const hit = this._hit(e.clientX - r.left, e.clientY - r.top); if (hit) this._click(hit); }
      drag = null; c.style.cursor = 'grab';
    });
    c.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.hoverPath = new Set(); this.dirty = true; this.opts.onHover && this.opts.onHover(null); } });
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
  _sizes(n) {
    if (n.t === 5) return [30, 50];
    if (n.asc) return n.t === 1 || n.flags & 6 ? [54, 100] : [37, 80];
    return [[37, 54], [54, 80], [82, 120], [60, 76], [60, 80], [30, 50], [37, 54]][n.t] || [37, 54];
  }
  _radius(n) { return this._sizes(n)[1]; }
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
  _sprite(name) { return this.d.frames && this.d.frames[name]; }
  _drawSprite(name, x, y, r) {
    const f = this._sprite(name); if (!f || !this.frameImg.complete || !this.frameImg.naturalWidth) return false;
    this.ctx.drawImage(this.frameImg, f.x, f.y, f.w, f.h, x - r, y - r, r * 2, r * 2); return true;
  }
  _art(key) {
    const a = this.d.art && this.d.art[key]; if (!a) return null;
    if (!this.artImg[a.file]) { const i = new Image(); i.onload = () => { this.dirty = true; }; i.src = 'tree/' + a.file; this.artImg[a.file] = i; }
    const im = this.artImg[a.file]; return im.complete && im.naturalWidth ? [im, a] : null;
  }
  _frameName(n, st) {
    // st: 2 allocated, 1 can allocate / on a lit path, 0 not
    const end = st === 2 ? 'Allocated' : st === 1 ? 'CanAllocate' : 'Unallocated';
    if (n.t === 5) return 'AscendancyMiddle';
    if (n.asc) return 'AscendancyFrame' + (n.flags & 2 || n.flags & 1 ? 'Multichoice' : n.t === 1 || n.flags & 4 ? 'Notable' : 'Normal') + end;
    if (n.t === 2) return 'KeystoneFrame' + end;
    if (n.t === 1) return 'NotableFrame' + end;
    if (n.t === 3) return 'JewelFrame' + end;
    return st === 2 ? 'PSSkillFrameActive' : st === 1 ? 'PSSkillFrameHighlighted' : 'PSSkillFrame';
  }
  _edgePath(ctx, e, a, b) {
    if (e.length > 2) {
      const [cx, cy, r] = [e[2], e[3], e[4]];
      const a1 = Math.atan2(a.y - cy, a.x - cx); let d = Math.atan2(b.y - cy, b.x - cx) - a1;
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      ctx.moveTo(a.x, a.y); ctx.arc(cx, cy, r, a1, a1 + d, d < 0);
    } else { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  }
  _draw() {
    const ctx = this.ctx, dpr = window.devicePixelRatio || 1;
    const W = this.canvas.width, H = this.canvas.height;
    if (!this.cls || !W) return;
    // the game's look, whatever the app theme
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.8);
    bg.addColorStop(0, '#0e1520'); bg.addColorStop(1, '#05080d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(this.s * dpr, 0, 0, this.s * dpr, this.ox * dpr, this.oy * dpr);
    const vx0 = -this.ox / this.s - 300, vy0 = -this.oy / this.s - 300;
    const vx1 = vx0 + W / dpr / this.s + 600, vy1 = vy0 + H / dpr / this.s + 600;
    const inView = (n) => n.x > vx0 && n.x < vx1 && n.y > vy0 && n.y < vy1;
    // centre: your ascendancy's (or class's) portrait inside the ornate ring
    const ascObj = this.asc && this.cls.asc.find((x) => x.name === this.asc);
    const art = this._art(ascObj ? ascObj.art : this.cls.art);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 1500, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0a0d12'; ctx.fillRect(-1500, -1500, 3000, 3000);
    if (art) { const [im, a] = art; ctx.globalAlpha = 0.9; ctx.drawImage(im, a.x, a.y, a.w, a.h, -1500, -1500, 3000, 3000); ctx.globalAlpha = 1; }
    const sh = ctx.createRadialGradient(0, 0, 600, 0, 0, 1500); sh.addColorStop(0, 'rgba(0,0,0,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = sh; ctx.fillRect(-1500, -1500, 3000, 3000);
    ctx.restore();
    const ring = this.d.ring, st = this.nodes.get(this.cls.start);
    if (ring && this.ringImg.complete && this.ringImg.naturalWidth) {
      const r1 = ring.BGTree; ctx.drawImage(this.ringImg, r1.x, r1.y, r1.w, r1.h, -2000, -2000, 4000, 4000);
      const r2 = ring.BGTreeActive; ctx.save(); ctx.rotate(Math.PI / 2 + Math.atan2(st.y, st.x));
      ctx.drawImage(this.ringImg, r2.x, r2.y, r2.w, r2.h, -2000, -2000, 4000, 4000); ctx.restore();
    }
    this._drawQuests(ctx);
    // paths: dark, then lit by your plan, then gold where you have points
    const lit = (id) => this.hoverPath.has(id);
    const passes = [
      { test: (sa, sb) => true, w: 9, c: 'rgba(92,84,70,.55)' },
      { test: (sa, sb, a, b) => (sa >= 1 || lit(a.id)) && (sb >= 1 || lit(b.id)) && !(sa === 2 && sb === 2), w: 13, c: 'rgba(140,200,255,.85)', glow: 'rgba(120,190,255,.9)' },
      { test: (sa, sb, a, b) => (lit(a.id) || sa === 2) && (lit(b.id) || sb === 2) && (lit(a.id) || lit(b.id)), w: 14, c: 'rgba(255,240,200,.95)', glow: 'rgba(255,230,170,1)' },
      { test: (sa, sb) => sa === 2 && sb === 2, w: 16, c: '#e7c27a', glow: 'rgba(255,200,100,.9)' }
    ];
    for (const ps of passes) {
      ctx.beginPath();
      for (const e of this.d.edges) {
        const a = this.nodes.get(e[0]), b = this.nodes.get(e[1]);
        if (!this._visible(a) || !this._visible(b) || (!inView(a) && !inView(b))) continue;
        const sa = this._state(a.id) || (a.t === 4 || a.t === 5 ? 2 : 0), sb = this._state(b.id) || (b.t === 4 || b.t === 5 ? 2 : 0);
        if (ps.test(sa, sb, a, b)) this._edgePath(ctx, e, a, b);
      }
      ctx.lineWidth = ps.w; ctx.strokeStyle = ps.c;
      if (ps.glow) { ctx.shadowColor = ps.glow; ctx.shadowBlur = 10; }
      ctx.stroke(); ctx.shadowBlur = 0;
    }
    // nodes
    const showIcons = this.s > 0.035 && this.sprite && this.sprite.complete;
    const matchSet = new Set(this.matches.map((m) => m.id));
    const nextSet = new Set(this.planned.size ? this.nextToTake().map((m) => m.id) : []);
    const reach = new Set([...this.taken]);
    const near = (n) => n.adj.some((a) => reach.has(a) || a === this.cls.start || (this._ascStart() && a === this._ascStart()));
    for (const n of this.nodes.values()) {
      if (!this._visible(n) || !inView(n) || (n.t === 4)) continue;
      const [ir, fr] = this._sizes(n), state = this._state(n.id);
      const st2 = n.t === 5 ? 2 : state === 2 ? 2 : (state === 1 || lit(n.id) || this.hover === n || (near(n) && !n.asc) || (n.asc && near(n))) ? 1 : 0;
      if (state === 2 && (n.t === 1 || n.t === 2)) {
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, fr * 2.6); g.addColorStop(0, 'rgba(255,205,120,.35)'); g.addColorStop(1, 'rgba(255,205,120,0)');
        ctx.fillStyle = g; ctx.fillRect(n.x - fr * 2.6, n.y - fr * 2.6, fr * 5.2, fr * 5.2);
      }
      const jw = this.jewelImg && this.jewelImg[n.id];
      if (n.t === 3 && jw && jw.complete && jw.naturalWidth) {
        ctx.drawImage(jw, n.x - ir * 0.95, n.y - ir * 0.95, ir * 1.9, ir * 1.9);
      } else if (n.t !== 5 && showIcons && n.icon >= 0) {
        const ic = this.d.icons[n.icon];
        ctx.save(); ctx.beginPath(); ctx.arc(n.x, n.y, ir, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(this.sprite, ic[0], ic[1], ic[2], ic[3], n.x - ir, n.y - ir, ir * 2, ir * 2);
        if (state !== 2) { ctx.fillStyle = st2 === 1 ? 'rgba(0,0,0,.25)' : 'rgba(4,6,10,.55)'; ctx.fillRect(n.x - ir, n.y - ir, ir * 2, ir * 2); }
        ctx.restore();
      } else if (n.t !== 5) {
        ctx.beginPath(); ctx.arc(n.x, n.y, ir, 0, Math.PI * 2); ctx.fillStyle = state === 2 ? '#c9a45f' : '#1b1f26'; ctx.fill();
      }
      if (!this._drawSprite(this._frameName(n, st2), n.x, n.y, fr)) {
        ctx.beginPath(); ctx.arc(n.x, n.y, fr * 0.9, 0, Math.PI * 2); ctx.lineWidth = fr * 0.18; ctx.strokeStyle = state === 2 ? '#e7c27a' : '#6b6152'; ctx.stroke();
      }
      if (state === 1) { ctx.beginPath(); ctx.arc(n.x, n.y, fr + 8, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(140,200,255,.9)'; ctx.stroke(); }
      if (nextSet.has(n.id)) { ctx.beginPath(); ctx.arc(n.x, n.y, fr + 20, 0, Math.PI * 2); ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,214,120,.95)'; ctx.stroke(); ctx.beginPath(); ctx.arc(n.x, n.y, fr + 32, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,190,80,.35)'; ctx.stroke(); }
      if (matchSet.has(n.id)) { ctx.beginPath(); ctx.arc(n.x, n.y, fr + 26, 0, Math.PI * 2); ctx.lineWidth = 12; ctx.strokeStyle = '#FF5DA2'; ctx.stroke(); }
      if (this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, fr + 14, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
    }
    // names: drawn in screen space at a fixed size, never on top of each other
    if (this.s > 0.16) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const fs = Math.round(12.5 * this.textScale);
      ctx.font = `600 ${fs}px 'Alegreya Sans', 'Segoe UI', sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      const boxes = [];
      const order = [...this.nodes.values()].filter((n) => (n.t === 1 || n.t === 2 || n.t === 5 || (n.asc && n.t !== 5) || (this.s > 0.45 && n.t !== 4)) && this._visible(n) && inView(n))
        .sort((p, q) => (q.t === 2) - (p.t === 2) || (this._state(q.id) - this._state(p.id)));
      for (const n of order) {
        const label = n.t === 5 ? n.asc : n.name;
        const sx = n.x * this.s + this.ox, sy = (n.y + this._radius(n)) * this.s + this.oy + fs + 2;
        const w = ctx.measureText(label).width, box = [sx - w / 2 - 2, sy - fs, sx + w / 2 + 2, sy + 3];
        if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        boxes.push(box);
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText(label, sx, sy);
        ctx.fillStyle = this._state(n.id) === 2 ? '#f6dfa8' : n.t === 2 ? '#e9d7b4' : '#d7dde6'; ctx.fillText(label, sx, sy);
      }
    }
  }
}
window.TreeView = TreeView;
