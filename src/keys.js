// POE2 Companion — access keys and the feedback box (main process).
// The key server is the developer's free Cloudflare Worker. Its address and public key come from keyserver.json
// in the public releases repo. A good answer is signed by the server, saved on this PC, and works for up to
// 3 days without internet. The developer's own copy (dev mode) never locks.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const CONFIG_URL = 'https://raw.githubusercontent.com/realTrapman859/poe2-companion-releases/main/keyserver.json';
const UA = 'POE2Companion (free fan-made app)';

class Keys {
  constructor({ dir, safe, dev, devDir, version, log }) {
    Object.assign(this, { dir, safe, dev, devDir, version, log });
    this.keyFile = path.join(dir, 'access-key.bin');
    this.okFile = path.join(dir, 'access-ok.json');
    this.cfgFile = path.join(dir, 'keyserver.json');
    this.adminFile = devDir ? path.join(devDir, 'keyserver-admin.bin') : null;
    this.madeFile = devDir ? path.join(devDir, 'keys-made.bin') : null;
  }

  // ---------- this PC ----------
  pcId() {
    if (this._pc) return this._pc;
    let guid = '';
    try { guid = execFileSync('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'], { windowsHide: true, encoding: 'utf8', timeout: 4000 }).match(/MachineGuid\s+REG_SZ\s+(\S+)/i)[1]; } catch (_) {}
    if (!guid) { // fallback: a random id kept in the app folder
      const f = path.join(this.dir, 'pc-id.txt');
      try { guid = fs.readFileSync(f, 'utf8').trim(); } catch (_) { guid = crypto.randomUUID(); try { fs.writeFileSync(f, guid); } catch (_) {} }
    }
    this._pc = crypto.createHash('sha256').update('poe2c|' + guid).digest('hex').slice(0, 32);
    return this._pc;
  }

  // ---------- small encrypted files ----------
  _readEnc(f) { try { return this.safe.decryptString(fs.readFileSync(f)); } catch (_) { return null; } }
  _writeEnc(f, s) { if (!this.safe.isEncryptionAvailable()) throw new Error('Windows encryption is not available.'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, this.safe.encryptString(s)); }
  savedKey() { return this._readEnc(this.keyFile); }

  // ---------- where the server is ----------
  async config(force) {
    if (this._cfg && !force) return this._cfg;
    let cfg = null;
    try {
      const r = await fetch(CONFIG_URL + '?t=' + Date.now(), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
      if (r.ok) { cfg = await r.json(); fs.writeFileSync(this.cfgFile, JSON.stringify(cfg)); }
    } catch (_) {}
    if (!cfg) { try { cfg = JSON.parse(fs.readFileSync(this.cfgFile, 'utf8')); } catch (_) {} }
    this._cfg = cfg && cfg.url && /^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(cfg.url) ? cfg : null;
    return this._cfg;
  }
  async _post(p, body, headers = {}) {
    const cfg = await this.config(); if (!cfg) throw new Error('The key server is not set up yet.');
    const r = await fetch(cfg.url + p, { method: 'POST', headers: { 'content-type': 'application/json', 'User-Agent': UA, ...headers }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(10000) });
    let j = null; try { j = await r.json(); } catch (_) {}
    if (!j) throw new Error('The key server answered ' + r.status);
    return j;
  }
  _verify(signed, cfg) {
    try {
      const pub = crypto.createPublicKey({ key: cfg.pub, format: 'jwk' });
      return crypto.verify('sha256', Buffer.from(signed.data), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(signed.sig, 'base64'));
    } catch (_) { return false; }
  }

  // ---------- the check (on open, on Refresh, every few hours) ----------
  async status() {
    if (this.dev) return { ok: true, dev: true };
    const key = this.savedKey(), pc = this.pcId();
    const cfg = await this.config(true);
    if (!cfg) return { ok: true, off: true }; // no key server yet: the app works for everyone
    let ans = null;
    try { ans = await this._post('/check', { key, pc, version: this.version }); } catch (e) { this.log('key check offline: ' + e.message); }
    if (ans) {
      if (ans.ok && ans.signed && this._verify(ans.signed, cfg)) { fs.writeFileSync(this.okFile, JSON.stringify(ans.signed)); return { ok: true, key: !!key, expires: ans.expires }; }
      if (ans.ok && !key) return { ok: true, off: true };
      if (!ans.ok) { try { fs.unlinkSync(this.okFile); } catch (_) {} return { ok: false, need: true, reason: ans.reason || 'Enter your access key.', hadKey: !!key }; }
    }
    // offline: a saved, signed OK for this key and this PC that has not run out
    try {
      const s = JSON.parse(fs.readFileSync(this.okFile, 'utf8'));
      const d = JSON.parse(s.data), kid = key && crypto.createHash('sha256').update(key.trim().toUpperCase().replace(/\s+/g, '')).digest('hex');
      if (this._verify(s, cfg) && d.pc === pc && d.k === kid && Date.now() < d.until) return { ok: true, offline: true, until: d.until };
    } catch (_) {}
    if (!key) return { ok: true, off: true, offline: true }; // never had a key and can't reach the server: don't lock new installs out offline
    return { ok: false, need: true, reason: 'Connect to the internet once so your key can be checked.', hadKey: true };
  }
  async activate(key) {
    const k = String(key || '').trim();
    if (k.length < 6) return { ok: false, reason: 'Type the whole key.' };
    const cfg = await this.config(true); if (!cfg) return { ok: false, reason: 'The key server is not set up yet.' };
    const ans = await this._post('/check', { key: k, pc: this.pcId(), version: this.version });
    if (!ans.ok || !ans.signed || !this._verify(ans.signed, cfg)) return { ok: false, reason: ans.reason || 'That key did not work.' };
    this._writeEnc(this.keyFile, k); fs.writeFileSync(this.okFile, JSON.stringify(ans.signed));
    return { ok: true, expires: ans.expires };
  }
  forget() { for (const f of [this.keyFile, this.okFile]) { try { fs.unlinkSync(f); } catch (_) {} } return true; }

  // ---------- feedback box ----------
  async feedback(text, contact) { return this._post('/feedback', { text, contact, pc: this.pcId(), version: this.version }); }

  // ---------- developer only ----------
  _admin() { const s = this.adminFile && this._readEnc(this.adminFile); if (!s) throw new Error('Press "Connect key server" first.'); return s; }
  async devState() {
    const cfg = await this.config(true);
    return { server: cfg ? cfg.url : null, connected: !!(this.adminFile && fs.existsSync(this.adminFile)) };
  }
  async connect() {
    if (!this.devDir) throw new Error('Dev mode is off.');
    if (this.adminFile && fs.existsSync(this.adminFile)) return { ok: true, already: true };
    const secret = crypto.randomBytes(32).toString('hex');
    const r = await this._post('/admin/claim', {}, { 'x-admin': secret });
    if (!r.ok) throw new Error(r.error || 'Could not connect.');
    this._writeEnc(this.adminFile, secret);
    return { ok: true };
  }
  async admin(p, body) {
    const r = await this._post('/admin/' + p, body || {}, { 'x-admin': this._admin() });
    if (!r.ok) throw new Error(r.error || 'The key server said no.');
    if (p === 'create' && r.key) { const made = this.made(); made[r.id] = r.key; this._writeEnc(this.madeFile, JSON.stringify(made)); }
    if (p === 'delete') { const made = this.made(); delete made[body.id]; this._writeEnc(this.madeFile, JSON.stringify(made)); }
    return r;
  }
  // keys made on this PC, so the Dev Panel can copy them again later (encrypted, dev folder only)
  made() { try { return JSON.parse(this._readEnc(this.madeFile) || '{}'); } catch (_) { return {}; } }
}
module.exports = { Keys };
