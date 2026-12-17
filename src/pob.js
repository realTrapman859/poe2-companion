// Reads a Path of Building (PoE2) import code — the code poe.ninja, Mobalytics and PoB show for a character.
// Format: URL-safe base64 of zlib-deflated XML (see PathOfBuilding-PoE2 src/Classes/ImportTab.lua).
const zlib = require('zlib');

const ent = (s) => String(s || '').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
function attrs(tag) {
  const o = {}; const re = /([\w:-]+)="([^"]*)"/g; let m;
  while ((m = re.exec(tag))) o[m[1]] = ent(m[2]);
  return o;
}
function all(xml, name) {
  const out = []; const re = new RegExp(`<${name}\\b([^>]*?)(/>|>([\\s\\S]*?)</${name}>)`, 'g'); let m;
  while ((m = re.exec(xml))) out.push({ a: attrs(m[1]), body: m[3] || '' });
  return out;
}

function decode(code) {
  const clean = String(code || '').trim().replace(/^https?:\/\/\S*?[?&#]code=/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9_\-+/=]{40,}$/.test(clean)) throw new Error('That does not look like a Path of Building code.');
  const buf = Buffer.from(clean.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  try { return zlib.inflateSync(buf).toString('utf8'); } catch (_) { throw new Error('Could not read that code. Copy it again and paste the whole thing.'); }
}

const META = /^(Rarity|Unique ID|Item Level|Quality|Sockets|LevelReq|Level|Base Type Id|Charm Slots|Spirit|Armour|Evasion|Energy Shield|Runic Ward|League|Unreleased|Crafted|Prefix|Suffix|Catalyst|CatalystQuality|Talisman Tier|Selected Variant|Has Alt Variant.*|Selected Alt Variant.*|Radius|Limited to|Requires|Rune|Corrupted|Mirrored|Split|Shaper Item|Elder Item|Implicits|Item Class|Note):/i;
function parseItem(raw) {
  const lines = ent(raw).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rarityLine = lines.find((l) => /^Rarity:/i.test(l)) || '';
  const rarity = rarityLine.split(':')[1] ? rarityLine.split(':')[1].trim().toUpperCase() : 'NORMAL';
  const start = lines.indexOf(rarityLine) + 1;
  let name = lines[start] || '', base = '';
  let i = start + 1;
  if ((rarity === 'RARE' || rarity === 'UNIQUE') && lines[i] && !META.test(lines[i])) { base = lines[i]; i++; } else { base = name; }
  const quality = (lines.find((l) => /^Quality:/i.test(l)) || '').replace(/\D+/g, '');
  const ilvl = (lines.find((l) => /^Item Level:/i.test(l)) || '').replace(/\D+/g, '');
  const corrupted = lines.some((l) => /^Corrupted$/i.test(l));
  const lvlReq = (lines.find((l) => /^LevelReq:/i.test(l)) || '').replace(/\D+/g, '');
  // augment sockets ("Sockets: S S") and what is in each one ("Rune: Iron Rune", or "None" when empty)
  const sockLine = lines.find((l) => /^Sockets:\s*S/i.test(l));
  const sockets = sockLine ? (sockLine.split(':')[1].match(/S/gi) || []).length : 0;
  const runes = lines.filter((l) => /^Rune:/i.test(l)).map((l) => l.slice(5).trim()).map((r) => (/^none$/i.test(r) ? '' : r));
  const implicitIdx = lines.findIndex((l) => /^Implicits:\s*\d+/i.test(l));
  const nImp = implicitIdx >= 0 ? +lines[implicitIdx].replace(/\D+/g, '') : 0;
  const after = implicitIdx >= 0 ? lines.slice(implicitIdx + 1) : lines.slice(i).filter((l) => !META.test(l));
  const clean = (l) => ({ text: l.replace(/^(\{[^}]*\})+/, '').trim(), rune: /\{rune\}/.test(l), enchant: /\{enchant\}/.test(l), crafted: /\{crafted\}/.test(l), fractured: /\{fractured\}/.test(l), desecrated: /\{desecrated\}/.test(l) });
  const modLines = after.filter((l) => !/^Corrupted$/i.test(l) && !/^Mirrored$/i.test(l)).map(clean).filter((m) => m.text);
  const enchants = modLines.filter((m) => m.rune || m.enchant);
  const rest = modLines.filter((m) => !(m.rune || m.enchant));
  return { rarity, name, base, quality: quality ? +quality : 0, itemLevel: ilvl ? +ilvl : 0, levelReq: lvlReq ? +lvlReq : 0, sockets, runes: sockets ? Array.from({ length: sockets }, (_, i) => runes[i] || '') : [], corrupted, enchants, implicits: rest.slice(0, Math.max(0, nImp - enchants.length)), mods: rest.slice(Math.max(0, nImp - enchants.length)) };
}

function parse(code) {
  const xml = decode(code);
  const build = (all(xml, 'Build')[0] || { a: {}, body: '' });
  const stats = {};
  for (const s of all(build.body, 'PlayerStat')) { const v = parseFloat(s.a.value); if (!isNaN(v)) stats[s.a.stat] = v; }
  // passive tree: the active spec
  const treeTag = all(xml, 'Tree')[0] || { a: {}, body: '' };
  const specs = all(treeTag.body, 'Spec');
  const spec = specs[(+treeTag.a.activeSpec || 1) - 1] || specs[0] || { a: {}, body: '' };
  const ids = new Set(String(spec.a.nodes || '').split(',').map((x) => +x).filter(Boolean));
  for (const ws of spec.body.match(/<WeaponSet\d[^>]*nodes="([^"]*)"/g) || []) {
    (ws.match(/nodes="([^"]*)"/)[1] || '').split(',').map((x) => +x).filter(Boolean).forEach((x) => ids.add(x));
  }
  // items in the active item set
  const itemsTag = all(xml, 'Items')[0] || { a: {}, body: '' };
  const items = {};
  for (const it of all(itemsTag.body, 'Item')) items[it.a.id] = parseItem(it.body.replace(/<ModRange[^>]*\/>/g, ''));
  const sets = all(itemsTag.body, 'ItemSet');
  const set = sets.find((s) => s.a.id === itemsTag.a.activeItemSet) || sets[0];
  const slotTags = all(set ? set.body : itemsTag.body, 'Slot');
  const gear = [];
  for (const s of slotTags) {
    if (!s.a.itemId || s.a.itemId === '0' || !items[s.a.itemId] || /^Jewel/i.test(s.a.name || '')) continue;
    gear.push({ slot: s.a.name, ...items[s.a.itemId] });
  }
  // jewels in passive tree sockets: <Socket nodeId=".." itemId=".."/>
  const jewels = {};
  for (const so of all(spec.body, 'Socket')) {
    if (so.a.itemId && so.a.itemId !== '0' && items[so.a.itemId]) jewels[+so.a.nodeId] = { slot: 'Jewel', ...items[so.a.itemId] };
  }
  // settings (Config): quest rewards the character has, like "Cold Tattoo of Tasalio" (+5% Cold Resistance)
  const quests = {};
  const cfgTag = all(xml, 'Config')[0];
  if (cfgTag) {
    const sets = all(cfgTag.body, 'ConfigSet');
    const set = sets.find((x) => x.a.id === cfgTag.a.activeConfigSet) || sets[0] || cfgTag;
    for (const inp of all(set.body || '', 'Input')) {
      if (!/^quest/.test(inp.a.name || '')) continue;
      quests[inp.a.name] = inp.a.boolean != null ? inp.a.boolean === 'true' : inp.a.string != null ? inp.a.string : inp.a.number != null ? +inp.a.number : null;
    }
  }
  const wsNodes = [1, 2].map((i) => { const m = spec.body.match(new RegExp(`<WeaponSet${i}[^>]*nodes="([^"]*)"`)); return m ? m[1].split(',').filter(Boolean).length : 0; });
  // skills in the active skill set
  const skillsTag = all(xml, 'Skills')[0] || { a: {}, body: '' };
  const skillSets = all(skillsTag.body, 'SkillSet');
  const skillSet = skillSets.find((s) => s.a.id === skillsTag.a.activeSkillSet) || skillSets[0] || skillsTag;
  const skills = all(skillSet.body || '', 'Skill').map((sk) => ({
    enabled: sk.a.enabled !== 'false', slot: sk.a.slot || '', label: sk.a.label || '',
    gems: all(sk.body, 'Gem').filter((g) => g.a.enabled !== 'false').map((g) => ({
      name: g.a.nameSpec || g.a.skillId || '?', level: +g.a.level || 0, quality: +g.a.quality || 0,
      support: /support/i.test(g.a.skillId || '') || /^Support/i.test(g.a.gemId || '') || /SupportGem/i.test(g.a.gemId || '')
    }))
  })).filter((s) => s.gems.length);
  return {
    level: +build.a.level || 1, cls: build.a.className || '', asc: build.a.ascendClassName && build.a.ascendClassName !== 'None' ? build.a.ascendClassName : '',
    stats, taken: [...ids], gear, jewels, skills, quests, weaponSetPoints: Math.max(...wsNodes), treeVersion: spec.a.treeVersion || ''
  };
}

module.exports = { parse, decode, parseItem };
