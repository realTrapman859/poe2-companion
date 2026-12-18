/* POE2 Companion — campaign World map (Canvas 2D), one painted map per act, like the game's World screen.
   Zones, links, level, town and waypoint come from the game data; subtitles, bosses and monsters from Path of Building.
   The layout of zones on the map is worked out by the app (the game files don't include map positions). */
'use strict';

// eslint-disable-next-line no-unused-vars
class WorldView {
  constructor(data, opts) {
    this.data = data; this.opts = opts || {}; // opts: { onSelect(zone), onHover(zone, x, y) }
    this.canvas = document.createElement('canvas'); this.canvas.className = 'tree-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.done = new Set(); this.sel = null; this.hover = null; this.act = 1;
    this.s = 1; this.ox = 0; this.oy = 0; this.dirty = true; this.W = 3000; this.H = 1800;
    this._bind(); this._loop = this._loop.bind(this); requestAnimationFrame(this._loop);
    this.setAct(1);
  }
  // ---------- public ----------
  setAct(a) {
    this.act = a; const A = this.data.acts.find((x) => x.act === a) || this.data.acts[0];
    this.zones = A.zones.map((z) => ({ ...z, x: z.x * 3 - this.W / 2, y: z.y * 3 - this.H / 2 }));
    this.byId = new Map(this.zones.map((z) => [z.id, z]));
    this.edges = [];
    for (const z of this.zones) for (const t of z.links) if (z.id < t && this.byId.has(t)) this.edges.push([z, this.byId.get(t)]);
    this.sel = null; this.hover = null; this.terrain = null; this._needFit = true; this.dirty = true;
  }
  setDone(ids) { this.done = new Set(ids || []); this.dirty = true; }
  fit() {
    const r = this.canvas.getBoundingClientRect(); if (!r.width) { this._needFit = true; return; }
    this.s = Math.min(r.width / (this.W + 120), r.height / (this.H + 120)); this.ox = r.width / 2; this.oy = r.height / 2; this.dirty = true;
  }
  resize() {
    const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; if (!r.width) return;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.dirty = true; }
    if (this._needFit) { this._needFit = false; this.fit(); }
  }
  zoom(f) { const r = this.canvas.getBoundingClientRect(); this._zoomAt(r.width / 2, r.height / 2, f); }

  // ---------- noise ----------
  _noise() {
    let seed = 4242 + this.act * 1013; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const P = Array.from({ length: 512 }, () => rnd()), hash = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511], sm = (t) => t * t * (3 - 2 * t);
    const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
    return { rnd, noise, fbm };
  }
  // Each act has its own land, like the game's World screen: Ezomyte woods, the Vastiri desert, Utzaal's jungle,
  // the islands around Kingsmarch, Oriath's city, and the corrupted dream of act 6.
  _palette() {
    return ({
      1: { low: [38, 58, 34], mid: [74, 98, 46], high: [52, 74, 40], deco: 'forest', water: [36, 64, 70] },
      2: { low: [150, 118, 76], mid: [196, 168, 116], high: [140, 112, 80], deco: 'desert', water: [70, 110, 120] },
      3: { low: [30, 60, 44], mid: [56, 96, 52], high: [92, 104, 80], deco: 'jungle', water: [28, 74, 80] },
      4: { low: [26, 70, 92], mid: [170, 156, 112], high: [70, 112, 58], deco: 'islands', water: [24, 74, 98] },
      5: { low: [70, 70, 72], mid: [118, 112, 100], high: [86, 102, 62], deco: 'city', water: [40, 60, 80] },
      6: { low: [40, 18, 30], mid: [82, 36, 48], high: [58, 40, 70], deco: 'corrupt', water: [30, 20, 46] }
    })[this.act] || { low: [40, 60, 40], mid: [80, 100, 60], high: [60, 70, 50], deco: 'forest', water: [30, 60, 80] };
  }
  _paintTerrain() {
    const { rnd, noise, fbm } = this._noise(), pal = this._palette(), W = this.W, H = this.H;
    const sc = 0.34, cw = Math.round(W * sc), ch = Math.round(H * sc);
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d'), img = g.createImageData(cw, ch), px = img.data;
    const near = (x, y) => { let m = 0; for (const z of this.zones) { const d2 = ((z.x - x) ** 2 + (z.y - y) ** 2) / (230 * 230); m = Math.max(m, Math.exp(-d2)); } return m; };
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = i / sc - W / 2, y = j / sc - H / 2, n = fbm(x / 260, y / 260), nn = noise(x / 40, y / 40), z = near(x, y);
      let c;
      if (pal.deco === 'islands') { const land = n * 0.8 + z * 0.65; c = land < 0.62 ? lerp(pal.water, [14, 40, 60], Math.min(1, (0.62 - land) * 3)) : land < 0.7 ? pal.mid : lerp(pal.high, [40, 70, 34], n); }
      else { const t = Math.min(1, Math.max(0, n * 1.2 + z * 0.35 - 0.25)); c = t < 0.5 ? lerp(pal.low, pal.mid, t * 2) : lerp(pal.mid, pal.high, (t - 0.5) * 2); }
      const k = 0.86 + (nn - 0.5) * 0.24;
      const e = Math.max(Math.abs(x) / (W / 2), Math.abs(y) / (H / 2)), fade = Math.max(0, Math.min(1, (1 - e) / 0.1 + (noise(x / 150, y / 150) - 0.5) * 0.7));
      const o = (j * cw + i) * 4; px[o] = c[0] * k * fade; px[o + 1] = c[1] * k * fade; px[o + 2] = c[2] * k * fade; px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.setTransform(sc, 0, 0, sc, cw / 2, ch / 2);
    // decorations away from the zone clearings
    for (let i = 0; i < 1800; i++) {
      const x = (rnd() - 0.5) * W * 0.96, y = (rnd() - 0.5) * H * 0.96, r = rnd(), s = 0.7 + rnd() * 0.9;
      if (this.zones.some((z) => Math.hypot(z.x - x, z.y - y) < 85)) continue;
      const d = pal.deco;
      if (d === 'forest' || d === 'jungle' || (d === 'islands' && fbm(x / 260, y / 260) * 0.8 + near(x, y) * 0.65 > 0.72 && r < 0.5)) {
        const col = d === 'jungle' ? (r < 0.5 ? '#1f4a2a' : '#2c5a2c') : d === 'islands' ? '#2f5a2a' : (r < 0.08 ? '#4a3a22' : r < 0.55 ? '#1e3a1d' : '#2a4a26');
        for (let t = 0; t < 4; t++) { g.beginPath(); g.arc(x + (t % 2) * 13 * s, y + (t > 1 ? 9 : 0) * s, 10 * s, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
        g.beginPath(); g.arc(x + 5 * s, y + 1 * s, 6 * s, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.05)'; g.fill();
      } else if (d === 'desert') {
        if (r < 0.55) { g.beginPath(); g.ellipse(x, y, 36 * s, 9 * s, -0.25, 0, Math.PI); g.strokeStyle = 'rgba(90,64,30,.4)'; g.lineWidth = 4; g.stroke(); }
        else if (r < 0.7) { g.beginPath(); g.moveTo(x - 30 * s, y + 10 * s); g.lineTo(x - 5 * s, y - 26 * s); g.lineTo(x + 26 * s, y + 10 * s); g.closePath(); g.fillStyle = 'rgba(110,84,52,.75)'; g.fill(); }
      } else if (d === 'city') {
        if (r < 0.75) { g.fillStyle = r < 0.3 ? '#4d4740' : '#5f574c'; g.fillRect(x - 14 * s, y - 10 * s, 28 * s, 20 * s); g.fillStyle = '#2f2b27'; g.fillRect(x - 14 * s, y + 5 * s, 28 * s, 5 * s); }
      } else if (d === 'corrupt') {
        if (r < 0.5) { g.beginPath(); g.ellipse(x, y, 30 * s, 16 * s, r * 3, 0, Math.PI * 2); g.fillStyle = 'rgba(160,30,50,.35)'; g.fill(); }
        else if (r < 0.6) { g.beginPath(); g.moveTo(x, y - 28 * s); g.lineTo(x + 7 * s, y + 6 * s); g.lineTo(x - 7 * s, y + 6 * s); g.closePath(); g.fillStyle = '#2a1028'; g.fill(); }
      } else if (d === 'islands' && r < 0.3) {
        g.beginPath(); g.moveTo(x - 18 * s, y); g.quadraticCurveTo(x - 9 * s, y - 5 * s, x, y); g.quadraticCurveTo(x + 9 * s, y + 5 * s, x + 18 * s, y); g.strokeStyle = 'rgba(170,210,230,.25)'; g.lineWidth = 2.5; g.stroke();
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const vg = g.createRadialGradient(cw * 0.45, ch * 0.4, cw * 0.1, cw / 2, ch / 2, cw * 0.62); vg.addColorStop(0, 'rgba(255,230,180,.07)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
    this.terrain = cv;
  }
  // ---------- input ----------
  _bind() {
    const c = this.canvas; let drag = null;
    c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; if (drag.moved) { this.ox = drag.ox + dx; this.oy = drag.oy + dy; this.dirty = true; } }
      const r = c.getBoundingClientRect(), z = this._hit(e.clientX - r.left, e.clientY - r.top);
      if (z !== this.hover) { this.hover = z; this.dirty = true; }
      this.opts.onHover && this.opts.onHover(z, e.clientX, e.clientY);
      c.style.cursor = z ? 'pointer' : drag && drag.moved ? 'grabbing' : 'grab';
    });
    c.addEventListener('pointerup', (e) => { if (drag && !drag.moved) { const r = c.getBoundingClientRect(); this.sel = this._hit(e.clientX - r.left, e.clientY - r.top); this.dirty = true; this.opts.onSelect && this.opts.onSelect(this.sel); } drag = null; });
    c.addEventListener('pointerleave', () => { this.hover = null; this.dirty = true; this.opts.onHover && this.opts.onHover(null); });
    c.addEventListener('wheel', (e) => { e.preventDefault(); const r = c.getBoundingClientRect(); this._zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  }
  _zoomAt(px, py, f) { const s2 = Math.min(3, Math.max(0.12, this.s * f)); this.ox = px - (px - this.ox) * (s2 / this.s); this.oy = py - (py - this.oy) * (s2 / this.s); this.s = s2; this.dirty = true; }
  _hit(px, py) { const x = (px - this.ox) / this.s, y = (py - this.oy) / this.s; return this.zones.find((z) => Math.hypot(z.x - x, z.y - y) < (z.town ? 46 : 34)) || null; }
  _loop() { if (this.dirty && this.canvas.isConnected) { this.dirty = false; this._draw(); } requestAnimationFrame(this._loop); }
  // ---------- drawing ----------
  _draw() {
    const ctx = this.ctx, dpr = window.devicePixelRatio || 1; if (!this.canvas.width) return;
    if (!this.terrain) this._paintTerrain();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.s * dpr, 0, 0, this.s * dpr, this.ox * dpr, this.oy * dpr);
    ctx.drawImage(this.terrain, -this.W / 2, -this.H / 2, this.W, this.H);
    // roads between zones: green once both ends are done, dashed otherwise
    ctx.lineCap = 'round';
    for (const [a, b] of this.edges) {
      const lit = this.done.has(a.id) && this.done.has(b.id), mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.1, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.1;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.setLineDash(lit ? [] : [12, 10]); ctx.lineWidth = lit ? 6 : 4; ctx.strokeStyle = lit ? 'rgba(110,255,120,.95)' : 'rgba(240,236,220,.6)';
      ctx.shadowColor = lit ? 'rgba(80,255,110,.8)' : 'rgba(0,0,0,.9)'; ctx.shadowBlur = lit ? 12 : 5; ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.setLineDash([]);
    for (const z of this.zones) this._icon(ctx, z);
    // names and levels
    ctx.textAlign = 'center';
    const fs = 22 / Math.max(this.s, 0.45);
    for (const z of this.zones) {
      const y = z.y + (z.town ? 56 : 44) + fs;
      ctx.font = `700 ${fs}px 'Alegreya Sans SC', Georgia, serif`; ctx.lineJoin = 'round'; ctx.lineWidth = fs / 3; ctx.strokeStyle = 'rgba(0,0,0,.9)';
      ctx.strokeText(z.name, z.x, y); ctx.fillStyle = this.done.has(z.id) ? '#c9ffcf' : z.town ? '#ffe3a6' : '#f3ead6'; ctx.fillText(z.name, z.x, y);
      ctx.font = `600 ${fs * 0.72}px 'Alegreya Sans', sans-serif`; ctx.strokeText(z.town ? 'Town' : `Level ${z.level}`, z.x, y + fs * 0.9); ctx.fillStyle = '#cbbf9f'; ctx.fillText(z.town ? 'Town' : `Level ${z.level}`, z.x, y + fs * 0.9);
    }
  }
  // the game's own World screen pins (from the game files), with a drawn fallback until they load
  _img(name) {
    const C = (WorldView._imgs = WorldView._imgs || {});
    if (!C[name]) { const i = new Image(); i.onload = () => { this.dirty = true; }; i.src = `assets/world/${name}.webp`; C[name] = i; }
    return C[name].complete && C[name].naturalWidth ? C[name] : null;
  }
  _icon(ctx, z) {
    const done = this.done.has(z.id), r = z.town ? 40 : 28, x = z.x, y = z.y;
    const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.3); halo.addColorStop(0, done ? 'rgba(90,255,120,.5)' : z.town ? 'rgba(255,210,120,.45)' : 'rgba(120,180,255,.4)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(x - r * 2.3, y - r * 2.3, r * 4.6, r * 4.6);
    const pin = this._img(z.town ? (done ? 'worldmapnodetownvisited' : 'worldmapnodetown') : z.wp ? (done ? 'worldmapnodewaypointvisited' : 'worldmapnodewaypoint') : (done ? 'worldmapnodevisited' : 'worldmapnode'));
    if (pin) {
      const k = (z.town ? 3.2 : 3.6) * r / Math.max(pin.naturalWidth, pin.naturalHeight);
      ctx.drawImage(pin, x - pin.naturalWidth * k / 2, y - pin.naturalHeight * k / 2, pin.naturalWidth * k, pin.naturalHeight * k);
    } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#121212'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = z.town ? '#e7c27a' : '#b89a62'; ctx.stroke();
      const cg = ctx.createRadialGradient(x - 6, y - 7, 1, x, y, r * 0.64); cg.addColorStop(0, '#fff'); cg.addColorStop(0.45, done ? '#5cff7c' : '#8fc4ff'); cg.addColorStop(1, done ? '#1d7a32' : '#2b4f8c');
      ctx.beginPath(); ctx.arc(x, y, r * 0.64, 0, Math.PI * 2); ctx.fillStyle = cg; ctx.fill();
    }
    // boss portrait pin, like the game shows next to the area
    const boss = (z.side || []).find((s) => s.kind === 'boss' && s.icon);
    const bimg = boss && this._img(boss.icon);
    if (bimg) { const b = r * 1.7; ctx.drawImage(bimg, x - r * 1.15 - b / 2, y - r * 1.0 - b / 2, b, b); }
    else if ((z.bosses || []).length) { ctx.font = '700 22px serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff6a55'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText('☠', x - r * 0.9, y - r * 0.6); ctx.fillText('☠', x - r * 0.9, y - r * 0.6); }
    if (this.sel === z || this.hover === z) { ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  }
}
window.WorldView = WorldView;
