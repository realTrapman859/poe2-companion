// AI Helper: talks to Claude (Anthropic), ChatGPT (OpenAI) or any OpenAI-compatible service with the user's own key.
// Keys are encrypted with Windows' own encryption and saved only on this PC.
const fs = require('fs');
const path = require('path');

const PROVIDERS = {
  anthropic: { name: 'Claude (Anthropic)', base: 'https://api.anthropic.com/v1' },
  openai: { name: 'ChatGPT (OpenAI)', base: 'https://api.openai.com/v1' },
  custom: { name: 'Other (OpenAI-compatible)', base: '' }
};

class AI {
  constructor(dir, safeStorage) {
    this.file = path.join(dir, 'ai-keys.json');
    this.safe = safeStorage;
    this.running = new Map();
  }
  _all() { try { return JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (_) { return {}; } }
  _write(o) { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(o)); }
  setKey(provider, key) {
    if (!PROVIDERS[provider]) throw new Error('Unknown AI.');
    if (!this.safe.isEncryptionAvailable()) throw new Error('Windows encryption is not available on this PC.');
    const all = this._all();
    if (key) all[provider] = this.safe.encryptString(String(key).trim()).toString('base64'); else delete all[provider];
    this._write(all);
  }
  key(provider) {
    const v = this._all()[provider];
    if (!v) return '';
    try { return this.safe.decryptString(Buffer.from(v, 'base64')); } catch (_) { return ''; }
  }
  saved() { const all = this._all(); return Object.fromEntries(Object.keys(PROVIDERS).map((p) => [p, !!all[p]])); }

  base(provider, baseUrl) {
    if (provider === 'custom') {
      const b = String(baseUrl || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\//.test(b)) throw new Error('Enter the service address (for example https://api.example.com/v1).');
      return b;
    }
    return PROVIDERS[provider].base;
  }
  headers(provider, key) {
    if (provider === 'anthropic') return { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'content-type': 'application/json' };
    return { Authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  }
  async _err(res) {
    let msg = `${res.status} ${res.statusText}`;
    try { const j = await res.json(); const m = (j.error && (j.error.message || j.error)) || j.message; if (m) msg = typeof m === 'string' ? m : JSON.stringify(m); } catch (_) {}
    if (res.status === 401 || res.status === 403) msg = 'The key was not accepted. Check that you copied the whole key. (' + msg + ')';
    if (res.status === 429) msg = 'Too many requests or no credit left on this key. (' + msg + ')';
    return new Error(msg);
  }

  // Every model the key can use, newest first.
  async models(provider, baseUrl) {
    const key = this.key(provider);
    if (!key && provider !== 'custom') throw new Error('Add your key first.');
    const res = await fetch(this.base(provider, baseUrl) + '/models?limit=1000', { headers: this.headers(provider, key) });
    if (!res.ok) throw await this._err(res);
    const j = await res.json();
    let list = (j.data || j.models || []).map((m) => ({ id: m.id || m.name, name: m.display_name || m.id || m.name, created: m.created || (m.created_at ? Date.parse(m.created_at) / 1000 : 0) }));
    if (provider === 'openai') list = list.filter((m) => /^(gpt|o\d|chatgpt)/i.test(m.id) && !/(audio|realtime|transcribe|tts|image|search|embedding|moderation|instruct)/i.test(m.id));
    return list.sort((a, b) => (b.created || 0) - (a.created || 0));
  }

  // Streams a reply. onText(chunk) for each piece of text. Returns when done.
  async chat({ id, provider, model, baseUrl, system, messages }, onText) {
    const key = this.key(provider);
    if (!key && provider !== 'custom') throw new Error('Add your key first.');
    if (!model) throw new Error('Pick a model first.');
    const ctrl = new AbortController();
    this.running.set(id, ctrl);
    try {
      let url, body;
      if (provider === 'anthropic') {
        url = this.base(provider) + '/messages';
        body = { model, max_tokens: 2048, system, messages, stream: true };
      } else {
        url = this.base(provider, baseUrl) + '/chat/completions';
        body = { model, messages: [{ role: 'system', content: system }, ...messages], stream: true };
      }
      const res = await fetch(url, { method: 'POST', headers: this.headers(provider, key), body: JSON.stringify(body), signal: ctrl.signal });
      if (!res.ok) throw await this._err(res);
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          let j; try { j = JSON.parse(data); } catch (_) { continue; }
          if (j.type === 'error' || j.error) throw new Error((j.error && j.error.message) || 'The AI sent an error.');
          const t = provider === 'anthropic'
            ? (j.type === 'content_block_delta' && j.delta && j.delta.text) || ''
            : (j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content) || '';
          if (t) onText(t);
        }
      }
    } finally { this.running.delete(id); }
  }
  stop(id) { const c = this.running.get(id); if (c) c.abort(); }
}

module.exports = { AI, PROVIDERS };
