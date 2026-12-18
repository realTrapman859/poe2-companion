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

  // ---------- layout: a game-like world split into biome regions ----------
  // Each place sits in the region of its biome (forest maps in the forest, desert maps in the desert...).
  _layout() {
    let seed = 1337;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = 4400, H = 3400; this.W = W; this.H = H;
    // biome regions: seeds placed like a continent (mountains north, desert east, water south/coast...)
    const plan = { mountain: [[-200, -1250], [600, -1150], [-900, -1100], [1300, -900]], forest: [[-1300, -500], [-1500, 200], [-700, -700]],
      grass: [[0, -150], [-500, 300], [400, 250], [-100, 500]], desert: [[1300, -100], [1500, 500], [900, -500], [1100, 700]],
      swamp: [[-1300, 800], [-800, 1000], [-1700, 600]], water: [[300, 1300], [900, 1250], [-200, 1350], [1700, 1100], [-1900, -1200]],
      city: [[-400, -600], [700, 450], [-900, 400], [200, 900], [1600, -600], [-1700, -300]] };
    this.seeds = [];
    for (const [b, pts] of Object.entries(plan)) for (const [x, y] of pts) this.seeds.push({ b, x: x + (rnd() - 0.5) * 200, y: y + (rnd() - 0.5) * 160 });
    // small value-noise for wobbly borders and texture
    const P = Array.from({ length: 512 }, () => rnd());
    const hash = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511];
    const smooth = (t) => t * t * (3 - 2 * t);
    this.noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = smooth(xf), v = smooth(yf);
      const a = hash(xi, yi), b2 = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b2 - a) * u + (c - a) * v + (a - b2 - c + d) * u * v;
    };
    this.fbm = (x, y) => this.noise(x, y) * 0.55 + this.noise(x * 2.1, y * 2.1) * 0.3 + this.noise(x * 4.3, y * 4.3) * 0.15;
    this.biomeAt = (x, y) => {
      const wx = x + (this.fbm(x / 520, y / 520) - 0.5) * 520, wy = y + (this.fbm(x / 520 + 7, y / 520 + 3) - 0.5) * 520;
      let best = null, bd = Infinity;
      for (const s of this.seeds) { const d = (s.x - wx) ** 2 + (s.y - wy) ** 2; if (d < bd) { bd = d; best = s; } }
      return best.b;
    };
    const areas = this.d.areas.map((a) => ({ ...a }));
    const hub = { id: '__hub', name: 'Ziggurat Refuge', kind: 'hub', biome: 'grass', x: 0, y: 0, desc: 'Where your Atlas journey starts.', bosses: [] };
    const nodes = [hub];
    // candidate spots on a jittered grid, each tagged with its biome
    const spots = [];
    for (let gy = -H / 2 + 160; gy < H / 2 - 120; gy += 112) for (let gx = -W / 2 + 160; gx < W / 2 - 160; gx += 118) {
      const x = gx + (rnd() - 0.5) * 70, y = gy + (rnd() - 0.5) * 60;
      if (Math.hypot(x, y) < 170) continue;
      const e = Math.max(Math.abs(x) / (W / 2), Math.abs(y) / (H / 2)); if (e > 0.93) continue;
      spots.push({ x, y, b: this.biomeAt(x, y), used: false });
    }
    const takeSpotAny = (a, pref) => {
      let best = null, bd = Infinity;
      for (const sp of spots) { if (sp.used) continue; const d = Math.hypot(sp.x - pref[0], sp.y - pref[1]); if (d < bd) { bd = d; best = sp; } }
      best = best || { x: pref[0], y: pref[1] }; best.used = true;
      for (const sp of spots) if (!sp.used && Math.hypot(sp.x - best.x, sp.y - best.y) < 200) sp.used = true;
      a.x = best.x; a.y = best.y; nodes.push(a);
    };
    const takeSpot = (a, pref) => {
      let best = null, bd = Infinity;
      for (const sp of spots) {
        if (sp.used || sp.b !== a.biome) continue;
        const d = pref ? Math.hypot(sp.x - pref[0], sp.y - pref[1]) : rnd();
        if (d < bd) { bd = d; best = sp; }
      }
      if (!best) best = spots.find((sp) => !sp.used) || { x: 0, y: 0 };
      best.used = true;
      for (const sp of spots) if (!sp.used && Math.hypot(sp.x - best.x, sp.y - best.y) < (a.kind === 'map' ? 100 : 190)) sp.used = true;
      a.x = best.x; a.y = best.y; nodes.push(a);
    };
    // league hubs sit in their usual direction (the rest of the game's Atlas is shuffled for every player)
    const DIR = { N: [0, -1], NE: [0.72, -0.72], E: [1, 0], SE: [0.72, 0.72], S: [0, 1], SW: [-0.72, 0.72], W: [-1, 0], NW: [-0.72, -0.72] };
    const byArea = new Map(areas.map((a) => [a.id, a]));
    const placed = new Set();
    for (const h of (this.d.hubs || [])) {
      let a = h.area && byArea.get(h.area);
      if (a) { a.kind = 'league'; a.content = h.content; if (h.boss && !(a.bosses || []).includes(h.boss)) a.bosses = [...(a.bosses || []), h.boss]; }
      else { a = { id: h.id, name: h.name, kind: 'league', content: h.content, desc: `The ${h.content} hub on the Atlas.`, bosses: h.boss ? [h.boss] : [], biome: 'grass' }; }
      const [dx, dy] = DIR[h.dir] || [0, 1];
      a.dir = h.dir; takeSpotAny(a, [dx * W * 0.36, dy * H * 0.36]); placed.add(a.id);
    }
    for (const id of ['MapUberBoss_Monolith', 'MapUberBoss_Divinity']) { const a = byArea.get(id); if (a) { takeSpotAny(a, id.endsWith('Monolith') ? [-260, -330] : [280, -330]); placed.add(id); } }
    const order = { league: 0, pinnacle: 0, citadel: 1, tower: 2, unique: 3, map: 4 };
    areas.sort((p, q) => order[p.kind] - order[q.kind]);
    for (const a of areas) {
      if (placed.has(a.id)) continue;
      const far = a.kind === 'pinnacle' || a.kind === 'citadel';
      const pts = (plan[a.biome] || plan.grass).slice();
      const t = pts[Math.floor(rnd() * pts.length)];
      takeSpot(a, far ? [t[0] * 1.6, t[1] * 1.6] : a.kind === 'map' ? null : t);
    }
    // paths: each place links to its nearest neighbours, like the game's dashed roads
    const edges = new Set();
    for (const n of nodes) {
      const near = nodes.filter((m) => m !== n).map((m) => [m, Math.hypot(m.x - n.x, m.y - n.y)]).sort((p, q) => p[1] - q[1]);
      near.slice(0, n.kind === 'hub' ? 5 : 3).forEach(([m, d]) => { if (d < 330) edges.add([n.id, m.id].sort().join('|')); });
    }
    for (const n of nodes) n.dx = n.x, n.dy = n.y;
    this.nodes = nodes; this.byId = new Map(nodes.map((n) => [n.id, n]));
    this.edges = [...edges].map((e) => e.split('|').map((id) => this.byId.get(id)));
    // decorations per biome (drawn on the terrain)
    this.decor = [];
    for (let i = 0; i < 2600; i++) {
      const x = (rnd() - 0.5) * W * 0.95, y = (rnd() - 0.5) * H * 0.95, b = this.biomeAt(x, y);
      if (nodes.some((n) => Math.abs(n.x - x) < 46 && Math.abs(n.y - y) < 46)) continue;
      this.decor.push({ x, y, b, s: 0.7 + rnd() * 0.8, r: rnd() });
    }
    this.terrain = null;
  }

  // Paints the land once into an image: biome colours, texture, decorations and a dark edge.
  _paintTerrain() {
    const W = this.W, H = this.H, scale = 0.32, cw = Math.round(W * scale), ch = Math.round(H * scale);
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d'); const img = g.createImageData(cw, ch); const px = img.data;
    const COL = { grass: [82, 118, 44], forest: [36, 70, 30], swamp: [64, 70, 40], desert: [186, 162, 112], mountain: [134, 134, 130], water: [32, 82, 96], city: [118, 108, 92] };
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = i / scale - W / 2, y = j / scale - H / 2;
      const b = this.biomeAt(x, y), c = COL[b];
      const n = this.fbm(x / 90, y / 90), n2 = this.noise(x / 22, y / 22);
      let k = 0.72 + n * 0.45 + (n2 - 0.5) * 0.14;
      if (b === 'water') k = 0.8 + n * 0.35;
      if (b === 'mountain') k = 0.55 + Math.pow(n, 1.6) * 0.9;
      const e = Math.max(Math.abs(x) / (W / 2), Math.abs(y) / (H / 2));
      const fade = Math.max(0, Math.min(1, (1 - e) / 0.14 + (this.noise(x / 160, y / 160) - 0.5) * 0.8));
      const o = (j * cw + i) * 4;
      px[o] = c[0] * k * fade; px[o + 1] = c[1] * k * fade; px[o + 2] = c[2] * k * fade; px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.setTransform(scale, 0, 0, scale, cw / 2, ch / 2);
    for (const d of this.decor) {
      const s = d.s;
      if (d.b === 'forest' || (d.b === 'grass' && d.r < 0.25) || (d.b === 'swamp' && d.r < 0.45)) {
        const col = d.b === 'swamp' ? '#24361f' : d.b === 'grass' ? '#3b5524' : (d.r < 0.2 ? '#7a3f1c' : '#1d3a1b');
        for (let t = 0; t < 4; t++) { g.beginPath(); g.arc(d.x + (t % 2) * 14 * s, d.y + (t > 1 ? 10 : 0) * s, 11 * s, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
        g.beginPath(); g.arc(d.x + 6 * s, d.y + 2 * s, 7 * s, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill();
      } else if (d.b === 'mountain') {
        const w = 46 * s, h = 52 * s;
        g.beginPath(); g.moveTo(d.x - w, d.y + h * 0.4); g.lineTo(d.x, d.y - h); g.lineTo(d.x + w, d.y + h * 0.4); g.closePath(); g.fillStyle = '#5d6068'; g.fill();
        g.beginPath(); g.moveTo(d.x, d.y - h); g.lineTo(d.x + w, d.y + h * 0.4); g.lineTo(d.x + w * 0.1, d.y + h * 0.4); g.closePath(); g.fillStyle = '#3c3e45'; g.fill();
        g.beginPath(); g.moveTo(d.x - w * 0.28, d.y - h * 0.45); g.lineTo(d.x, d.y - h); g.lineTo(d.x + w * 0.28, d.y - h * 0.45); g.closePath(); g.fillStyle = '#c9ccd2'; g.fill();
      } else if (d.b === 'desert') {
        if (d.r < 0.5) { g.beginPath(); g.ellipse(d.x, d.y, 34 * s, 9 * s, -0.3, 0, Math.PI); g.strokeStyle = 'rgba(80,60,30,.45)'; g.lineWidth = 4; g.stroke(); }
        else if (d.r < 0.62) { g.fillStyle = '#4f6a3a'; g.fillRect(d.x, d.y - 14 * s, 5 * s, 18 * s); g.fillRect(d.x - 6 * s, d.y - 8 * s, 4 * s, 7 * s); }
        else { g.beginPath(); g.arc(d.x, d.y, 6 * s, 0, Math.PI * 2); g.fillStyle = 'rgba(90,70,45,.6)'; g.fill(); }
      } else if (d.b === 'water') {
        g.beginPath(); g.moveTo(d.x - 20 * s, d.y); g.quadraticCurveTo(d.x - 10 * s, d.y - 6 * s, d.x, d.y); g.quadraticCurveTo(d.x + 10 * s, d.y + 6 * s, d.x + 20 * s, d.y);
        g.strokeStyle = 'rgba(150,190,215,.22)'; g.lineWidth = 2.5; g.stroke();
      } else if (d.b === 'swamp') {
        g.beginPath(); g.ellipse(d.x, d.y, 26 * s, 13 * s, d.r * 3, 0, Math.PI * 2); g.fillStyle = 'rgba(40,70,80,.55)'; g.fill();
      } else if (d.b === 'city' && d.r < 0.7) {
        g.fillStyle = '#4b453d'; g.fillRect(d.x - 12 * s, d.y - 10 * s, 24 * s, 20 * s); g.fillStyle = '#2d2925'; g.fillRect(d.x - 12 * s, d.y + 4 * s, 24 * s, 6 * s);
      } else if (d.b === 'grass' && d.r < 0.4) {
        g.beginPath(); g.arc(d.x, d.y, 4 * s, 0, Math.PI * 2); g.fillStyle = 'rgba(160,170,80,.35)'; g.fill();
      }
    }
    // soft shading so the land reads as 3D
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vg = g.createRadialGradient(cw * 0.45, ch * 0.4, cw * 0.1, cw / 2, ch / 2, cw * 0.65);
    vg.addColorStop(0, 'rgba(255,230,180,.08)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
    this.terrain = cv; this.tScale = scale;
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
  setPlacing(id) { this.placing = id || null; this.canvas.style.cursor = id ? 'crosshair' : 'grab'; }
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
    this.s = Math.min(r.width / 4300, r.height / 3300); this.ox = r.width / 2; this.oy = r.height / 2; this.dirty = true;
  }
  zoom(f) { const r = this.canvas.getBoundingClientRect(); this._zoomAt(r.width / 2, r.height / 2, f); }
  counts() {
    const c = {}; for (const k of ['map', 'unique', 'tower', 'citadel', 'pinnacle', 'league']) c[k] = { done: 0, total: 0 };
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
      if (drag && !drag.moved && this.placing) {
        // "click where it is": put the chosen place on the spot you clicked (Match my game)
        const r = c.getBoundingClientRect(), n = this.byId.get(this.placing);
        if (n) { n.x = (e.clientX - r.left - this.ox) / this.s; n.y = (e.clientY - r.top - this.oy) / this.s; this.dirty = true; this.opts.onMoveNode && this.opts.onMoveNode(n); }
        this.placing = null; this.opts.onPlaced && this.opts.onPlaced(n); drag = null; return;
      }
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
  _r(n) { return { hub: 40, league: 40, pinnacle: 36, citadel: 32, tower: 22, unique: 28, map: 15 }[n.kind] || 15; }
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
    const ctx = this.ctx, dpr = window.devicePixelRatio || 1, W = this.canvas.width, H = this.canvas.height;
    if (!W) return;
    if (!this.terrain) this._paintTerrain();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#030303'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(this.s * dpr, 0, 0, this.s * dpr, this.ox * dpr, this.oy * dpr);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.terrain, -this.W / 2, -this.H / 2, this.W, this.H);
    if (this.bg && this.bg.complete && this.bg.naturalWidth) {
      const o = this.bgOpts, w = o.size || 3600, h = w * this.bg.naturalHeight / this.bg.naturalWidth;
      ctx.globalAlpha = o.alpha == null ? 0.55 : o.alpha; ctx.drawImage(this.bg, (o.x || 0) - w / 2, (o.y || 0) - h / 2, w, h); ctx.globalAlpha = 1;
    }
    // light around finished places
    ctx.globalCompositeOperation = 'lighter';
    for (const n of this.nodes) {
      if (!(this.done.has(n.id) || n.kind === 'hub') || !this._shown(n)) continue;
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 170);
      g.addColorStop(0, 'rgba(255,210,130,0.22)'); g.addColorStop(1, 'rgba(255,210,130,0)'); ctx.fillStyle = g; ctx.fillRect(n.x - 170, n.y - 170, 340, 340);
    }
    ctx.globalCompositeOperation = 'source-over';
    // dashed golden roads, solid and bright once both ends are done
    const filtering = this.filter !== 'all' || this.search;
    ctx.lineCap = 'round';
    for (const [a, b] of this.edges) {
      if (!this._shown(a) || !this._shown(b)) continue;
      const lit = (this.done.has(a.id) || a.kind === 'hub') && (this.done.has(b.id) || b.kind === 'hub');
      const mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.12, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.12;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.setLineDash(lit ? [] : [9, 9]); ctx.lineWidth = lit ? 4 : 2.6; ctx.strokeStyle = lit ? 'rgba(110,255,120,.95)' : 'rgba(235,232,220,.55)';
      ctx.shadowColor = lit ? 'rgba(80,255,110,.8)' : 'rgba(0,0,0,.8)'; ctx.shadowBlur = lit ? 10 : 4; ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.setLineDash([]);
    for (const n of this.nodes) {
      const hidden = !this._shown(n); if (hidden && !this.editing) continue;
      const done = this.done.has(n.id) || n.kind === 'hub', dim = filtering && !this._match(n) && n.kind !== 'hub';
      ctx.globalAlpha = hidden ? 0.22 : dim ? 0.25 : 1;
      this._icon(ctx, n, done);
      if (this.editing && n.kind !== 'hub' && this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, this._r(n) + 30, 0, Math.PI * 2); ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.strokeStyle = '#7fd3ff'; ctx.stroke(); ctx.setLineDash([]); }
      if (this.sel === n || this.hover === n) { ctx.beginPath(); ctx.arc(n.x, n.y, this._r(n) + 18, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      if (this.search && this._match(n)) { ctx.beginPath(); ctx.arc(n.x, n.y, this._r(n) + 26, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = '#FF5DA2'; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // names, like the game's map labels
    ctx.textAlign = 'center';
    for (const n of this.nodes) {
      if (!this._shown(n) && !this.editing) continue;
      if (filtering && !this._match(n) && n.kind !== 'hub') continue;
      const big = n.kind !== 'map';
      if (!big && this.s < 0.5) continue;
      const fs = (big ? 15 : 12) / Math.max(this.s, 0.35);
      ctx.font = `${big ? 700 : 600} ${fs}px 'Alegreya Sans SC', Georgia, serif`;
      ctx.lineWidth = fs / 3.2; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineJoin = 'round';
      const ty = n.y + this._r(n) + fs * 1.15;
      ctx.strokeText(n.name, n.x, ty);
      ctx.fillStyle = this.done.has(n.id) || n.kind === 'hub' ? '#ffe3a6' : big ? '#f1e6cf' : 'rgba(235,228,210,.9)';
      ctx.fillText(n.name, n.x, ty);
    }
  }
  // Game-style markers: round medallions for maps, gold medallions for unique maps, spires for towers.
  _icon(ctx, n, done) {
    const r = this._r(n), x = n.x, y = n.y;
    const gold = ctx.createLinearGradient(x, y - r, x, y + r); gold.addColorStop(0, '#fff2c4'); gold.addColorStop(0.5, '#c99b45'); gold.addColorStop(1, '#6d4a17');
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    if (n.kind === 'tower') {
      const h = r * 2.4;
      ctx.beginPath(); ctx.moveTo(x - r * 0.55, y + r * 0.6); ctx.lineTo(x - r * 0.32, y - h); ctx.lineTo(x, y - h - r * 0.7); ctx.lineTo(x + r * 0.32, y - h); ctx.lineTo(x + r * 0.55, y + r * 0.6); ctx.closePath();
      const tg = ctx.createLinearGradient(x - r, 0, x + r, 0); tg.addColorStop(0, '#1d2624'); tg.addColorStop(0.5, '#3f4d49'); tg.addColorStop(1, '#141a19');
      ctx.fillStyle = tg; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.lineWidth = 3; ctx.strokeStyle = done ? '#ffd27a' : '#3fe07c'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - h * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fillStyle = done ? '#ffd27a' : '#45f08a'; ctx.fill();
    } else if (n.kind === 'map') {
      const core = done ? '#5cff7c' : '#8fc4ff';
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4); halo.addColorStop(0, done ? 'rgba(90,255,120,.55)' : 'rgba(120,180,255,.45)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo; ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#141414'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#b89a62'; ctx.stroke();
      const cg = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, 1, x, y, r * 0.62); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.45, core); cg.addColorStop(1, done ? '#1d7a32' : '#2b4f8c');
      ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fillStyle = cg; ctx.fill();
    } else {
      // medallion with an emblem: unique, citadel, pinnacle boss, refuge
      const rim = n.kind === 'league' ? '#56e0d0' : n.kind === 'pinnacle' ? '#ff5a4a' : n.kind === 'citadel' ? '#c48bff' : n.kind === 'hub' ? '#ffe29a' : '#e9c27a';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      const inner = ctx.createRadialGradient(x, y - r * 0.3, 1, x, y, r * 0.8); inner.addColorStop(0, '#fbf3e0'); inner.addColorStop(1, '#a8957a');
      ctx.fillStyle = n.kind === 'pinnacle' ? '#3a0d0a' : n.kind === 'citadel' ? '#241436' : n.kind === 'league' ? '#bff3ec' : inner; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = rim; ctx.stroke();
      // emblem
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = n.kind === 'pinnacle' ? '#ff6a55' : n.kind === 'citadel' ? '#d6a8ff' : n.kind === 'league' ? '#0f5f58' : '#6b4a1a';
      if (n.kind === 'pinnacle') { ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.45, r * 0.1); ctx.lineTo(r * 0.2, r * 0.5); ctx.lineTo(-r * 0.2, r * 0.5); ctx.lineTo(-r * 0.45, r * 0.1); ctx.closePath(); ctx.fill(); }
      else if (n.kind === 'league') { for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -r * 0.62); ctx.lineTo(r * 0.16, -r * 0.1); ctx.lineTo(-r * 0.16, -r * 0.1); ctx.closePath(); ctx.fill(); } ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill(); }
      else if (n.kind === 'citadel') { ctx.fillRect(-r * 0.45, -r * 0.1, r * 0.9, r * 0.5); for (const k of [-0.45, -0.1, 0.25]) ctx.fillRect(r * k, -r * 0.45, r * 0.2, r * 0.4); }
      else { for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r * 0.12, r * 0.3, 0, 0, Math.PI * 2); ctx.fill(); } }
      ctx.restore();
      if (n.kind === 'pinnacle') { ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = done ? '#ffd27a' : 'rgba(255,90,74,.7)'; ctx.stroke(); }
    }
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    if (done && n.kind !== 'hub') {
      const cx = x + r * 0.7, cy = y - r * 0.7;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.42 + 4, 0, Math.PI * 2); ctx.fillStyle = '#2f8f45'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#d8ffd8'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.2, cy); ctx.lineTo(cx - r * 0.04, cy + r * 0.16); ctx.lineTo(cx + r * 0.22, cy - r * 0.16); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
  }
}
window.AtlasView = AtlasView;
