// Talks to GitHub for the build list and, in dev mode only, for releases (test, push, roll back).
const fs = require('fs');
const path = require('path');

const OWNER = 'realTrapman859';
const RELEASES_REPO = 'poe2-companion-releases';
const API = `https://api.github.com/repos/${OWNER}/${RELEASES_REPO}`;

function headers(token, accept) {
  const h = { 'User-Agent': 'POE2-Companion', Accept: accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function gh(token, url, opts = {}) {
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    ...opts, headers: { ...headers(token, opts.accept), ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try { const j = await res.json(); if (j.message) msg += ` — ${j.message}`; } catch (_) {}
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

// Build list (builds.json in the releases repo). Public repo: raw file. Private repo: needs the dev token.
async function fetchBuildList(token) {
  if (token) {
    const res = await fetch(`${API}/contents/builds.json`, { headers: headers(token, 'application/vnd.github.raw+json') });
    if (res.ok) return res.json();
  }
  const res = await fetch(`https://raw.githubusercontent.com/${OWNER}/${RELEASES_REPO}/main/builds.json`, { headers: { 'User-Agent': 'POE2-Companion' } });
  if (!res.ok) throw new Error(`build list ${res.status}`);
  return res.json();
}

function summarize(r) {
  const name = r.name || r.tag_name;
  return {
    id: r.id, tag: r.tag_name, version: (r.tag_name || '').replace(/^v/, ''), name,
    draft: r.draft, prerelease: r.prerelease, required: /\[required\]/i.test(name),
    notes: r.body || '', created: r.created_at, published: r.published_at,
    installer: (r.assets || []).find((a) => /\.exe$/i.test(a.name)) || null
  };
}

function cmpVer(a, b) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); }
  return 0;
}

async function listReleases(token) {
  const list = await gh(token, '/releases?per_page=50');
  return list.map(summarize).sort((a, b) => cmpVer(b.version, a.version));
}

// Download a release's installer to the dev folder and return its path.
async function downloadInstaller(token, release, destDir) {
  if (!release.installer) throw new Error('This version has no installer file.');
  fs.mkdirSync(destDir, { recursive: true });
  const res = await fetch(release.installer.url, { headers: headers(token, 'application/octet-stream'), redirect: 'follow' });
  if (!res.ok) throw new Error(`download ${res.status}`);
  const file = path.join(destDir, release.installer.name);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

// Send a version to everyone: publish it (Optional or Required) and make it the latest.
async function publish(token, id, version, required, notes) {
  return summarize(await gh(token, `/releases/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ draft: false, prerelease: false, make_latest: 'true', name: `v${version} ${required ? '[Required]' : '[Optional]'}`, body: notes })
  }));
}

// Roll back: hide every live version newer than the chosen one, then make the chosen one latest.
async function rollback(token, target) {
  const all = await listReleases(token);
  for (const r of all) {
    if (!r.draft && cmpVer(r.version, target.version) > 0) {
      await gh(token, `/releases/${r.id}`, { method: 'PATCH', body: JSON.stringify({ draft: true }) });
    }
  }
  await gh(token, `/releases/${target.id}`, { method: 'PATCH', body: JSON.stringify({ draft: false, make_latest: 'true' }) });
  return listReleases(token);
}

async function checkToken(token) {
  const repo = await gh(token, '');
  return { repo: repo.full_name, private: repo.private, canPush: !!(repo.permissions && repo.permissions.push) };
}

module.exports = { OWNER, RELEASES_REPO, fetchBuildList, listReleases, downloadInstaller, publish, rollback, checkToken, cmpVer };
