// POE2 Companion key server (Cloudflare Worker + KV, free plan).
// Keys are stored only as SHA-256 hashes. Answers are signed (ECDSA P-256) so the app can trust a saved answer
// for a few days offline. Only the developer's PC (which claims the server first) can make or change keys.
const GRACE_MS = 3 * 24 * 3600e3;          // how long a saved "OK" works without internet
const DAY = 24 * 3600e3;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const normKey = (k) => String(k || '').trim().toUpperCase().replace(/\s+/g, '');
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomKey() { const r = crypto.getRandomValues(new Uint8Array(12)); const s = [...r].map((b) => ALPH[b % ALPH.length]).join(''); return `P2C-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`; }

async function config(env) {
  let cfg = await env.KEYS.get('cfg', 'json');
  if (!cfg || !cfg.priv) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    cfg = { ...(cfg || {}), priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: await crypto.subtle.exportKey('jwk', kp.publicKey), required: false, created: Date.now() };
    await env.KEYS.put('cfg', JSON.stringify(cfg));
  }
  return cfg;
}
async function sign(cfg, payload) {
  const k = await crypto.subtle.importKey('jwk', cfg.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const data = JSON.stringify(payload);
  return { data, sig: b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(data))) };
}
function state(rec, now = Date.now()) {
  if (rec.revoked) return 'revoked';
  if (rec.expires && now > rec.expires) return 'expired';
  return 'active';
}
async function body(req) { try { return await req.json(); } catch (_) { return {}; } }

async function check(env, cfg, b) {
  const now = Date.now(), pc = String(b.pc || '').slice(0, 64);
  if (!b.key) return { ok: !cfg.required, need: !!cfg.required, reason: cfg.required ? 'Enter your access key.' : '' };
  if (!/^[0-9a-f]{16,64}$/.test(pc)) return { ok: false, reason: 'This PC could not be identified.' };
  const id = await sha(normKey(b.key)), rec = await env.KEYS.get('k:' + id, 'json');
  if (!rec) return { ok: false, need: true, reason: 'That key does not exist.' };
  const st = state(rec, now);
  if (st !== 'active') return { ok: false, need: true, reason: st === 'revoked' ? 'This key was turned off by the developer.' : 'This key has run out of time.' };
  rec.pcs = rec.pcs || {};
  const known = rec.pcs[pc];
  if (!known && rec.maxPcs > 0 && Object.keys(rec.pcs).length >= rec.maxPcs) return { ok: false, need: true, reason: `This key is already used on ${rec.maxPcs} PC${rec.maxPcs > 1 ? 's' : ''}.` };
  // write at most once a day per PC (the free plan allows 1,000 writes a day)
  if (!known || now - (known.last || 0) > DAY) {
    rec.pcs[pc] = { first: known ? known.first : now, last: now, v: String(b.version || '').slice(0, 20) };
    rec.lastUsed = now;
    await env.KEYS.put('k:' + id, JSON.stringify(rec));
  }
  const until = Math.min(now + GRACE_MS, rec.expires || Infinity);
  return { ok: true, signed: await sign(cfg, { k: id, pc, until, at: now }), expires: rec.expires || null, label: rec.label || '' };
}

async function admin(env, cfg, path, b, req) {
  const secret = req.headers.get('x-admin') || '';
  if (path === '/admin/claim') {
    if (cfg.admin) return json({ ok: false, error: 'This key server is already connected to a PC.' }, 403);
    if (!/^[0-9a-f]{64}$/.test(secret)) return json({ ok: false, error: 'bad secret' }, 400);
    cfg.admin = await sha(secret); await env.KEYS.put('cfg', JSON.stringify(cfg));
    return json({ ok: true });
  }
  if (!cfg.admin || (await sha(secret)) !== cfg.admin) return json({ ok: false, error: 'Not allowed.' }, 403);
  if (path === '/admin/list') {
    const out = []; let cursor;
    do { const l = await env.KEYS.list({ prefix: 'k:', cursor }); cursor = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await env.KEYS.get(k.name, 'json'); if (r) out.push({ id: k.name.slice(2), ...r, state: state(r), pcCount: Object.keys(r.pcs || {}).length }); } } while (cursor);
    return json({ ok: true, required: !!cfg.required, keys: out.sort((a, b2) => b2.created - a.created) });
  }
  if (path === '/admin/create') {
    const key = normKey(b.key) || randomKey();
    if (!/^[A-Z0-9-]{6,40}$/.test(key)) return json({ ok: false, error: 'Keys can use letters, numbers and dashes (6 to 40).' }, 400);
    const id = await sha(key);
    if (await env.KEYS.get('k:' + id)) return json({ ok: false, error: 'That key already exists.' }, 409);
    const days = +b.days || 0;
    const rec = { label: String(b.label || '').slice(0, 60), created: Date.now(), expires: days > 0 ? Date.now() + days * DAY : null, maxPcs: Math.max(0, Math.floor(+b.maxPcs || 0)), revoked: false, pcs: {}, hint: key.slice(-4) };
    await env.KEYS.put('k:' + id, JSON.stringify(rec));
    return json({ ok: true, key, id, rec });
  }
  if (path === '/admin/update') {
    const rec = await env.KEYS.get('k:' + b.id, 'json'); if (!rec) return json({ ok: false, error: 'No such key.' }, 404);
    if (b.revoked != null) rec.revoked = !!b.revoked;
    if (b.days != null) rec.expires = +b.days > 0 ? Date.now() + +b.days * DAY : null;
    if (b.maxPcs != null) rec.maxPcs = Math.max(0, Math.floor(+b.maxPcs || 0));
    if (b.label != null) rec.label = String(b.label).slice(0, 60);
    if (b.resetPcs) rec.pcs = {};
    await env.KEYS.put('k:' + b.id, JSON.stringify(rec));
    return json({ ok: true });
  }
  if (path === '/admin/delete') { await env.KEYS.delete('k:' + b.id); return json({ ok: true }); }
  if (path === '/admin/required') { cfg.required = !!b.on; await env.KEYS.put('cfg', JSON.stringify(cfg)); return json({ ok: true, required: cfg.required }); }
  if (path === '/admin/feedback') {
    const out = []; const l = await env.KEYS.list({ prefix: 'fb:' });
    for (const k of l.keys) { const r = await env.KEYS.get(k.name, 'json'); if (r) out.push({ id: k.name, ...r }); }
    return json({ ok: true, items: out.sort((a, b2) => b2.at - a.at) });
  }
  if (path === '/admin/feedback-del') { if (String(b.id).startsWith('fb:')) await env.KEYS.delete(b.id); return json({ ok: true }); }
  return json({ ok: false, error: 'unknown' }, 404);
}

async function feedback(env, b) {
  const text = String(b.text || '').trim().slice(0, 2000), pc = String(b.pc || '').slice(0, 64);
  if (text.length < 3) return json({ ok: false, error: 'Write a little more.' }, 400);
  // one message a minute per PC
  if (await env.KEYS.get('rl:' + pc)) return json({ ok: false, error: 'Wait a minute before sending another message.' }, 429);
  await env.KEYS.put('rl:' + pc, '1', { expirationTtl: 60 });
  const id = `fb:${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  await env.KEYS.put(id, JSON.stringify({ text, contact: String(b.contact || '').slice(0, 120), version: String(b.version || '').slice(0, 20), pc: pc.slice(0, 8), at: Date.now() }), { expirationTtl: 180 * 24 * 3600 });
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    try {
      const cfg = await config(env);
      if (path === '/status') return json({ ok: true, required: !!cfg.required, pub: cfg.pub, claimed: !!cfg.admin });
      if (req.method !== 'POST') return json({ ok: false, error: 'POST only' }, 405);
      const b = await body(req);
      if (path === '/check') return json(await check(env, cfg, b));
      if (path === '/feedback') return feedback(env, b);
      if (path.startsWith('/admin/')) return admin(env, cfg, path, b, req);
      return json({ ok: false, error: 'not found' }, 404);
    } catch (e) { return json({ ok: false, error: 'server error' }, 500); }
  }
};
