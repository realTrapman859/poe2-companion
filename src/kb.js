// POE2 Companion — knowledge for Larry the Life Coach.
// Looks things up on the community Path of Exile 2 wiki (MediaWiki API) and reads the newest
// official Path of Exile 2 news from Steam. Read-only web requests; nothing touches the game.
'use strict';

const UA = 'POE2Companion/1.9 (free fan-made desktop app; contact via GitHub realTrapman859)';
const WIKI = 'https://www.poe2wiki.net';
const STEAM_APP = 2694490; // Path of Exile 2

async function get(url, ms = 9000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctl.signal });
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

function htmlToText(html) {
  return String(html || '')
    .replace(/<(script|style|table class="navbox)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<div class="(navbox|toc|mw-references)[\s\S]*?<\/div>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|tr|div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/\[edit\]/gi, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

// Top wiki pages for a question, with readable text (trimmed so the AI gets the important part).
async function search(query, { pages = 2, chars = 3500 } = {}) {
  const q = String(query || '').replace(/[^\p{L}\p{N}'\- ]+/gu, ' ').trim().slice(0, 120);
  if (!q) return { results: [] };
  const errors = [];
  let hits = [];
  try {
    const s = await get(`${WIKI}/api.php?action=query&list=search&format=json&srlimit=${pages + 2}&srsearch=${encodeURIComponent(q)}`);
    hits = ((s.query || {}).search || []).slice(0, pages);
  } catch (e) { errors.push('wiki search: ' + e.message); }
  const results = [];
  for (const h of hits) {
    try {
      const p = await get(`${WIKI}/api.php?action=parse&format=json&prop=text&disableeditsection=1&page=${encodeURIComponent(h.title)}`);
      const text = htmlToText(((p.parse || {}).text || {})['*']).slice(0, chars);
      if (text) results.push({ title: h.title, url: `${WIKI}/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`, text, source: 'poe2wiki.net' });
    } catch (e) { errors.push(h.title + ': ' + e.message); }
  }
  return { results, errors };
}

// Newest official Path of Exile 2 news and patch notes (from the game's Steam news feed).
async function news(count = 8) {
  const j = await get(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${STEAM_APP}&count=${count}&maxlength=1200&format=json`);
  return ((j.appnews || {}).newsitems || []).map((n) => ({
    title: n.title, url: n.url, date: new Date(n.date * 1000).toISOString().slice(0, 10),
    text: htmlToText(String(n.contents || '').replace(/\[[^\]]+\]/g, ' ')).slice(0, 1200), source: n.feedlabel || 'Steam'
  }));
}

// Larry's knowledge pack: kept on GitHub so it can be updated without a new app version.
async function pack() {
  const j = await get('https://raw.githubusercontent.com/realTrapman859/poe2-companion-releases/main/larry.json');
  if (!j || !Array.isArray(j.topics)) throw new Error('knowledge pack looked wrong');
  return j;
}

module.exports = { search, news, pack, htmlToText };
