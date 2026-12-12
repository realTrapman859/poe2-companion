// "Sign in with ChatGPT" (OpenAI's open-source / local-app path): lets ChatGPT Plus and Pro users
// use their own ChatGPT plan in this app, with no API key.
// Docs: https://developers.openai.com/siwc/token-sharing-open-source
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const AUTH = 'https://auth.openai.com';
const AUTHORIZE = AUTH + '/api/accounts/authorize';
const TOKEN = AUTH + '/api/accounts/oauth/token';
const RESOURCE = 'https://api.openai.com/v1';
const SCOPE = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
const PLAN_SCOPE = 'chatgpt.tokens.use.direct';
const b64url = (buf) => Buffer.from(buf).toString('base64url');

class ChatGPTPlan {
  constructor(dir, safeStorage, openBrowser) {
    this.dir = dir; this.safe = safeStorage; this.open = openBrowser;
    this.file = path.join(dir, 'chatgpt-sign-in.bin');
    this.hostFile = path.join(dir, 'chatgpt-host.json');
    this.running = new Map();
  }

  // ---------- saved sign-in (encrypted on this PC) ----------
  _load() {
    try { return JSON.parse(this.safe.decryptString(fs.readFileSync(this.file))); } catch (_) { return null; }
  }
  _save(rec) {
    if (!this.safe.isEncryptionAvailable()) throw new Error('Windows encryption is not available on this PC.');
    fs.mkdirSync(this.dir, { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, this.safe.encryptString(JSON.stringify(rec)));
    fs.renameSync(tmp, this.file);
  }
  hostId() {
    try { const j = JSON.parse(fs.readFileSync(this.hostFile, 'utf8')); if (j.ext_agent_host_id) return j.ext_agent_host_id; } catch (_) {}
    const id = 'urn:uuid:' + crypto.randomUUID();
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(this.hostFile, JSON.stringify({ ext_agent_host_id: id }));
    return id;
  }
  status() {
    const r = this._load();
    if (!r) return { signedIn: false };
    return { signedIn: true, email: r.email || '', planUsage: (r.scopes || []).includes(PLAN_SCOPE) };
  }

  // ---------- sign in ----------
  async signIn() {
    const prev = this._load();
    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(16));
    const nonce = b64url(crypto.randomBytes(16));
    const hostId = this.hostId();

    // Loopback listener on 127.0.0.1 (only the port may change).
    const { server, port } = await this._listen([1455, 1456, 1457, 0]);
    const redirectUri = `http://127.0.0.1:${port}/auth/callback`;
    const params = new URLSearchParams({
      client_id: prev && prev.client_id ? prev.client_id : 'dynamic_agent_client',
      ext_agent_host_id: hostId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: SCOPE,
      resource: RESOURCE,
      state, nonce,
      code_challenge_method: 'S256',
      code_challenge: challenge
    });
    if (prev && prev.client_id) {
      if (prev.id_token) params.set('id_token_hint', prev.id_token);
      if (prev.email) params.set('login_hint', prev.email);
    } else {
      params.set('agent_name_hint', 'POE2 Companion');
    }

    const callback = new Promise((resolve, reject) => {
      const timer = setTimeout(() => { server.close(); reject(new Error('Sign-in timed out. Try again.')); }, 5 * 60 * 1000);
      server.on('request', (req, res) => {
        const u = new URL(req.url, redirectUri);
        if (u.pathname !== '/auth/callback') { res.writeHead(404); res.end(); return; }
        const q = Object.fromEntries(u.searchParams.entries());
        const ok = q.state === state && q.code && !q.error;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><meta charset="utf-8"><title>POE2 Companion</title><body style="font-family:Segoe UI,sans-serif;background:#0D0B0A;color:#EEE7DA;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h1 style="color:#D9AE5E">${ok ? 'Signed in' : 'Sign-in was not finished'}</h1><p>${ok ? 'You can close this tab and go back to POE2 Companion.' : 'Go back to POE2 Companion and try again.'}</p></div>`);
        clearTimeout(timer); server.close();
        if (q.state !== state) return reject(new Error('Sign-in check failed (state did not match). Try again.'));
        if (q.error) return reject(new Error(q.error === 'access_denied' ? 'Sign-in was cancelled.' : 'Sign-in error: ' + q.error));
        resolve(q);
      });
    });
    await this.open(AUTHORIZE + '?' + params.toString());
    const q = await callback;

    const clientId = q.client_id || (prev && prev.client_id);
    if (!clientId || clientId === 'dynamic_agent_client') throw new Error('ChatGPT did not finish setting up this app. Try signing in again.');
    const tok = await this._token({ grant_type: 'authorization_code', client_id: clientId, code: q.code, code_verifier: verifier, redirect_uri: redirectUri, resource: RESOURCE });
    const claims = await this._verifyIdToken(tok.id_token, clientId, nonce);
    const scopes = String(tok.scope || q.scope || '').split(/\s+/).filter(Boolean);
    const rec = {
      email: claims.email || '', issuer: claims.iss, subject: claims.sub, client_id: clientId, ext_agent_host_id: hostId,
      id_token: tok.id_token, access_token: tok.access_token, refresh_token: tok.refresh_token, token_type: tok.token_type,
      expires_in: tok.expires_in, expires_at: Date.now() + (tok.expires_in || 3600) * 1000, scopes, saved_at: new Date().toISOString()
    };
    this._save(rec);
    return this.status();
  }
  _listen(ports) {
    return new Promise((resolve, reject) => {
      const tryNext = (i) => {
        if (i >= ports.length) return reject(new Error('Could not open the sign-in listener.'));
        const server = http.createServer();
        server.once('error', () => tryNext(i + 1));
        server.listen(ports[i], '127.0.0.1', () => resolve({ server, port: server.address().port }));
      };
      tryNext(0);
    });
  }
  async _token(form) {
    const res = await fetch(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (j.error === 'invalid_grant') throw new Error('Your ChatGPT sign-in expired. Please sign in again.');
      throw new Error('ChatGPT sign-in failed: ' + (j.error_description || j.error || res.status));
    }
    return j;
  }
  async _verifyIdToken(idToken, clientId, nonce) {
    if (!idToken) throw new Error('ChatGPT did not return an ID token.');
    const [h, p, s] = idToken.split('.');
    const header = JSON.parse(Buffer.from(h, 'base64url').toString());
    const claims = JSON.parse(Buffer.from(p, 'base64url').toString());
    const conf = await (await fetch(AUTH + '/.well-known/openid-configuration')).json();
    const jwks = await (await fetch(conf.jwks_uri)).json();
    const jwk = (jwks.keys || []).find((k) => k.kid === header.kid);
    if (!jwk) throw new Error('Could not check the ChatGPT sign-in (unknown key).');
    const algs = { RS256: 'RSA-SHA256', ES256: 'SHA256' };
    if (!algs[header.alg]) throw new Error('Could not check the ChatGPT sign-in (unsupported key type).');
    const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const ok = crypto.verify(algs[header.alg], Buffer.from(h + '.' + p), header.alg === 'ES256' ? { key, dsaEncoding: 'ieee-p1363' } : key, Buffer.from(s, 'base64url'));
    if (!ok) throw new Error('Could not check the ChatGPT sign-in (bad signature).');
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== conf.issuer) throw new Error('Could not check the ChatGPT sign-in (issuer).');
    if (!aud.includes(clientId)) throw new Error('Could not check the ChatGPT sign-in (audience).');
    if (claims.exp * 1000 < Date.now() - 60000) throw new Error('The ChatGPT sign-in was too old. Try again.');
    if (claims.nonce !== nonce) throw new Error('Could not check the ChatGPT sign-in (nonce).');
    return claims;
  }
  async _access() {
    const r = this._load();
    if (!r) throw new Error('Sign in with ChatGPT first.');
    if (!(r.scopes || []).includes(PLAN_SCOPE)) throw new Error('Your ChatGPT account did not allow plan use. It needs ChatGPT Plus or Pro, and you need to approve plan use when signing in.');
    if (Date.now() < (r.expires_at || 0) - 60000) return r.access_token;
    const tok = await this._token({ grant_type: 'refresh_token', client_id: r.client_id, refresh_token: r.refresh_token, resource: RESOURCE });
    r.access_token = tok.access_token; r.expires_in = tok.expires_in; r.expires_at = Date.now() + (tok.expires_in || 3600) * 1000;
    if (tok.refresh_token) r.refresh_token = tok.refresh_token;
    if (tok.scope) r.scopes = String(tok.scope).split(/\s+/).filter(Boolean);
    r.saved_at = new Date().toISOString();
    this._save(r);
    return r.access_token;
  }
  async signOut() {
    const r = this._load();
    if (r && r.refresh_token) {
      try {
        const conf = await (await fetch(AUTH + '/.well-known/openid-configuration')).json();
        if (conf.revocation_endpoint) await fetch(conf.revocation_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: r.refresh_token, token_type_hint: 'refresh_token', client_id: r.client_id }).toString() });
      } catch (_) { /* offline: still sign out here */ }
    }
    try { fs.unlinkSync(this.file); } catch (_) {}
    return this.status();
  }

  // ---------- models + chat ----------
  async models() {
    const token = await this._access();
    const res = await fetch(RESOURCE + '/models', { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Could not load ChatGPT models (${res.status}).`);
    const j = await res.json();
    const list = j.models || j.data || [];
    return list.filter((m) => !m.visibility || m.visibility === 'list').map((m) => ({ id: m.slug || m.id, name: m.display_name || m.slug || m.id }));
  }
  async chat({ id, model, system, messages }, onText) {
    const token = await this._access();
    if (!model) throw new Error('Pick a model first.');
    const ctrl = new AbortController();
    this.running.set(id, ctrl);
    try {
      const input = [{ role: 'developer', content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
      const res = await fetch(RESOURCE + '/responses', {
        method: 'POST', signal: ctrl.signal,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, input, store: false, stream: true })
      });
      if (!res.ok) {
        let msg = `${res.status}`; try { const j = await res.json(); msg = (j.error && (j.error.message || j.error.code)) || msg; } catch (_) {}
        throw new Error(friendly(msg));
      }
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = '', completed = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          let j; try { j = JSON.parse(line.slice(5).trim()); } catch (_) { continue; }
          if (j.type === 'response.output_text.delta' && j.delta) onText(j.delta);
          else if (j.type === 'response.completed') completed = true;
          else if (j.type === 'response.failed' || j.type === 'response.incomplete' || j.type === 'error') {
            const e = (j.response && j.response.error) || j.error || j;
            throw new Error(friendly(e.code || e.message || j.type));
          }
        }
      }
      if (!completed) throw new Error('The answer stopped before it finished. Try again.');
    } finally { this.running.delete(id); }
  }
  stop(id) { const c = this.running.get(id); if (c) c.abort(); }
}

function friendly(code) {
  const s = String(code);
  if (/subscription_sharing_usage_limit_exceeded/.test(s)) return 'You hit your ChatGPT plan limit for now. Wait a bit, or raise this app\'s limit in ChatGPT settings.';
  if (/subscription_sharing_usage_unavailable/.test(s)) return 'Your ChatGPT plan can\'t be used here right now (it needs Plus or Pro).';
  if (/401|invalid_token|expired/i.test(s)) return 'Your ChatGPT sign-in expired. Sign in again.';
  return s;
}

module.exports = { ChatGPTPlan };
