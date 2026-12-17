// POE2 Companion — Larry the Life Coach's brain. No AI model: Larry reads your imported character,
// gear, stats, items you copy from the game (Ctrl+C), Path of Building codes, the game data in this app,
// his knowledge pack (auto-updated from GitHub), the Path of Exile 2 wiki and the official news.
(function (root) {
  'use strict';

  // ---------- small helpers ----------
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const r0 = (n) => Math.round(n || 0);
  const fmt = (n) => r0(n).toLocaleString('en-US');
  const low = (s) => String(s || '').toLowerCase();
  const STOP = new Set('a an the is are am was were be been of to in on for and or with my me i you your it its this that what whats how do does did can could should would will which who why when where about any some there here than then from at by as get got have has had just really please tell show give know want need like much many more most best good better vs versus poe poe2 path exile larry'.split(' '));
  const words = (s) => low(s).replace(/[^a-z0-9%' ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  const has = (q, ...pats) => pats.some((p) => (p instanceof RegExp ? p.test(q) : q.includes(p)));

  const SLOT_WORDS = [
    ['Weapon 1', /\b(weapon|main ?hand|sword|axe|mace|bow|crossbow|staff|quarterstaff|spear|wand|sceptre|scepter|dagger|claw|flail|talisman)\b/],
    ['Weapon 2', /\b(off ?hand|shield|buckler|focus|foci|quiver)\b/],
    ['Helmet', /\b(helm|helmet|hat|head)\b/], ['Body Armour', /\b(body|chest|armou?r piece|body armou?r)\b/],
    ['Gloves', /\b(gloves?|hands?|gauntlets?)\b/], ['Boots', /\b(boots?|feet|shoes?|greaves)\b/],
    ['Amulet', /\b(amulet|ammy|necklace)\b/], ['Ring', /\b(rings?)\b/], ['Belt', /\b(belt)\b/],
    ['Flask', /\b(flasks?|potions?)\b/], ['Charm', /\b(charms?)\b/], ['Jewel', /\b(jewels?)\b/]
  ];
  const ARMOUR_SLOTS = ['Helmet', 'Body Armour', 'Gloves', 'Boots'];
  const MAIN_SLOTS = ['Weapon 1', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Ring 1', 'Ring 2', 'Belt'];
  const FLASK_TIERS = ['Lesser', 'Medium', 'Greater', 'Grand', 'Giant', 'Colossal', 'Gargantuan', 'Transcendent', 'Ultimate'];
  const QUALITY_ORB = { armour: "Armourer's Scrap", weapon: "Blacksmith's Whetstone", caster: "Arcanist's Etcher", flask: "Glassblower's Bauble" };
  const CASTER = /^(Wand|Sceptre|Stave|Foci)$/;
  const WEAPON = /(Sword|Axe|Mace|Bow|Crossbow|Quarterstaff|Spear|Dagger|Claw|Flail|Talisman|Wand|Sceptre|Stave|Trap)$/;

  // ---------- reading item modifiers ----------
  function modTotals(lines) {
    const t = { life: 0, lifePct: 0, es: 0, esPct: 0, mana: 0, spirit: 0, fire: 0, cold: 0, light: 0, chaos: 0, ms: 0, str: 0, dex: 0, int: 0,
      armour: 0, evasion: 0, defPct: 0, physPct: 0, ias: 0, critPct: 0, critFlat: 0, flat: { phys: [0, 0], fire: [0, 0], cold: [0, 0], light: [0, 0], chaos: [0, 0] },
      gems: 0, rarity: 0, regen: 0, count: 0 };
    for (const raw of lines || []) {
      const l = String(raw.text != null ? raw.text : raw).replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '');
      let m; t.count++;
      if ((m = l.match(/^\+?(\d+) to maximum Life/i))) t.life += +m[1];
      else if ((m = l.match(/(\d+)% increased maximum Life/i))) t.lifePct += +m[1];
      else if ((m = l.match(/^\+?(\d+) to maximum Energy Shield/i))) t.es += +m[1];
      else if ((m = l.match(/(\d+)% increased (maximum )?Energy Shield$/i))) t.esPct += +m[1];
      else if ((m = l.match(/^\+?(\d+) to maximum Mana/i))) t.mana += +m[1];
      else if ((m = l.match(/^\+?(\d+) to Spirit/i))) t.spirit += +m[1];
      else if ((m = l.match(/^\+?(\d+)% to all Elemental Resistances/i))) { t.fire += +m[1]; t.cold += +m[1]; t.light += +m[1]; }
      else if ((m = l.match(/^\+?(\d+)% to (Fire|Cold|Lightning|Chaos)(?: and (Fire|Cold|Lightning|Chaos))? Resistances?/i))) {
        for (const e of [m[2], m[3]].filter(Boolean)) t[{ fire: 'fire', cold: 'cold', lightning: 'light', chaos: 'chaos' }[low(e)]] += +m[1];
      } else if ((m = l.match(/^-(\d+)% to (Fire|Cold|Lightning|Chaos) Resistance/i))) t[{ fire: 'fire', cold: 'cold', lightning: 'light', chaos: 'chaos' }[low(m[2])]] -= +m[1];
      else if ((m = l.match(/(\d+)% increased Movement Speed/i))) t.ms += +m[1];
      else if ((m = l.match(/^\+?(\d+) to all Attributes/i))) { t.str += +m[1]; t.dex += +m[1]; t.int += +m[1]; }
      else if ((m = l.match(/^\+?(\d+) to (Strength|Dexterity|Intelligence)(?: and (Strength|Dexterity|Intelligence))?/i))) {
        for (const a of [m[2], m[3]].filter(Boolean)) t[low(a).slice(0, 3)] += +m[1];
      } else if ((m = l.match(/^\+?(\d+) to Armour$/i))) t.armour += +m[1];
      else if ((m = l.match(/^\+?(\d+) to Evasion Rating$/i))) t.evasion += +m[1];
      else if ((m = l.match(/(\d+)% increased (Armour|Evasion Rating|Energy Shield|Armour and Evasion|Armour and Energy Shield|Evasion and Energy Shield|Armour, Evasion and Energy Shield)$/i))) t.defPct += +m[1];
      else if ((m = l.match(/^Adds (\d+) to (\d+) (Physical|Fire|Cold|Lightning|Chaos) Damage$/i))) { const k = { physical: 'phys', fire: 'fire', cold: 'cold', lightning: 'light', chaos: 'chaos' }[low(m[3])]; t.flat[k][0] += +m[1]; t.flat[k][1] += +m[2]; }
      else if ((m = l.match(/^(\d+)% increased Physical Damage$/i))) t.physPct += +m[1];
      else if ((m = l.match(/^(\d+)% increased Attack Speed$/i))) t.ias += +m[1];
      else if ((m = l.match(/^\+?([\d.]+)% to Critical Hit Chance$/i))) t.critFlat += +m[1];
      else if ((m = l.match(/^(\d+)% increased Critical Hit Chance$/i))) t.critPct += +m[1];
      else if ((m = l.match(/^\+?(\d+) to Level of all .*Skills?$/i))) t.gems += +m[1];
      else if ((m = l.match(/(\d+)% increased Rarity of Items found/i))) t.rarity += +m[1];
      else if ((m = l.match(/Regenerate ([\d.]+) Life per second/i))) t.regen += +m[1];
    }
    return t;
  }

  function baseInfo(items, it) {
    const B = (items && items.bases) || {};
    if (it.base && B[it.base]) return { name: it.base, ...B[it.base] };
    let best = null;
    for (const n of Object.keys(B)) if ((it.base || it.name || '').includes(n) && (!best || n.length > best.length)) best = n;
    return best ? { name: best, ...B[best] } : null;
  }
  const itemClass = (items, it) => it.itemClass || (baseInfo(items, it) || {}).c || '';
  const slotKind = (slot) => (/^Weapon 1/.test(slot) ? 'Weapon 1' : /^Weapon 2/.test(slot) ? 'Weapon 2' : /^Ring/.test(slot) ? 'Ring' : /^Flask/.test(slot) ? 'Flask' : /^Charm/.test(slot) ? 'Charm' : slot);

  function weaponDps(items, it) {
    const b = baseInfo(items, it), p = (b && b.p) || {};
    const t = modTotals([...(it.implicits || []), ...(it.mods || [])]);
    if (it.props && it.props.aps) {
      const avg = (r) => (r ? (r[0] + r[1]) / 2 : 0);
      const pd = avg(it.props.phys) * it.props.aps, ed = (it.props.ele || []).reduce((s, r) => s + avg(r), 0) * it.props.aps;
      return { phys: pd, ele: ed, total: pd + ed, aps: it.props.aps };
    }
    if (!p.aps) return null;
    const q = 1 + (it.quality || 0) / 100, inc = 1 + t.physPct / 100;
    const pmin = (p.pmin + t.flat.phys[0]) * inc * q, pmax = (p.pmax + t.flat.phys[1]) * inc * q;
    const aps = p.aps * (1 + t.ias / 100);
    const ele = ['fire', 'cold', 'light', 'chaos'].reduce((s, k) => s + (t.flat[k][0] + t.flat[k][1]) / 2, 0);
    return { phys: ((pmin + pmax) / 2) * aps, ele: ele * aps, total: ((pmin + pmax) / 2 + ele) * aps, aps };
  }
  function defence(items, it) {
    if (it.props && (it.props.ar || it.props.ev || it.props.es)) return { ar: it.props.ar || 0, ev: it.props.ev || 0, es: it.props.es || 0 };
    const b = baseInfo(items, it), p = (b && b.p) || {}, t = modTotals([...(it.implicits || []), ...(it.mods || [])]);
    const k = 1 + (t.defPct + (it.quality || 0)) / 100, v = (x) => (x ? x.max || x.min || 0 : 0);
    return { ar: (v(p.ar) + t.armour) * k, ev: (v(p.ev) + t.evasion) * k, es: (v(p.es) + t.es) * k };
  }

  // ---------- reading things you paste ----------
  // An item copied in game with Ctrl+C (or Ctrl+Alt+C).
  function parseGameItem(text) {
    const s = String(text || '').replace(/\r/g, '');
    if (!/^(Item Class|Rarity):/m.test(s) || !/^Rarity:/m.test(s)) return null;
    const secs = s.split(/\n-{4,}\n?/).map((x) => x.split('\n').map((l) => l.trim()).filter((l) => l && !/^\{.*\}$/.test(l)));
    const head = secs[0] || [];
    const get = (re) => { for (const sec of secs) for (const l of sec) { const m = l.match(re); if (m) return m; } return null; };
    const it = { itemClass: ((get(/^Item Class:\s*(.+)/) || [])[1] || '').replace(/s$/, '').replace(/^(One|Two) Hand(ed)? /, (m) => m.replace('Handed', 'Hand')), rarity: (((get(/^Rarity:\s*(.+)/) || [])[1]) || 'Normal').toUpperCase(), props: {}, implicits: [], mods: [], enchants: [], pasted: true };
    if (it.itemClass === 'Body Armour' || it.itemClass === 'Glove' || it.itemClass === 'Boot') it.itemClass = { Glove: 'Gloves', Boot: 'Boots' }[it.itemClass] || it.itemClass;
    if (/^Helmet/.test(it.itemClass)) it.itemClass = 'Helmet';
    const names = head.filter((l) => !/^(Item Class|Rarity):/.test(l));
    it.name = names[0] || ''; it.base = names[1] || names[0] || '';
    const n = (m, i = 1) => (m ? parseFloat(m[i]) : 0);
    it.quality = n(get(/^Quality:\s*\+?(\d+)%/));
    it.itemLevel = n(get(/^Item Level:\s*(\d+)/));
    it.levelReq = n(get(/^Requires:?.*?Level:?\s*(\d+)/i)) || n(get(/^Level:\s*(\d+)/));
    it.corrupted = /^Corrupted$/m.test(s);
    const range = (str) => { const m = String(str).match(/(\d+)-(\d+)/); return m ? [+m[1], +m[2]] : null; };
    const pd = get(/^Physical Damage:\s*(.+)/); if (pd) it.props.phys = range(pd[1]);
    const ed = get(/^Elemental Damage:\s*(.+)/); if (ed) it.props.ele = (ed[1].match(/\d+-\d+/g) || []).map(range);
    const cd = get(/^Chaos Damage:\s*(.+)/); if (cd) it.props.ele = [...(it.props.ele || []), range(cd[1])];
    it.props.aps = n(get(/^Attacks per Second:\s*([\d.]+)/));
    it.props.ar = n(get(/^Armour:\s*(\d+)/)); it.props.ev = n(get(/^Evasion Rating:\s*(\d+)/)); it.props.es = n(get(/^Energy Shield:\s*(\d+)/));
    it.props.spirit = n(get(/^Spirit:\s*(\d+)/));
    const PROP = /^(Item Class|Rarity|Quality|Item Level|Requires|Requirements|Level|Str|Dex|Int|Physical Damage|Elemental Damage|Chaos Damage|Critical Hit Chance|Attacks per Second|Reload Time|Armour|Evasion Rating|Energy Shield|Block chance|Spirit|Sockets|Limited to|Radius|Note|Charm Slots|Recovers|Consumes|Currently has|Lasts|Stack Size|Waystone Tier):/i;
    secs.slice(1).forEach((sec) => {
      if (!sec.length || sec.some((l) => PROP.test(l)) || sec.every((l) => /^(Corrupted|Mirrored|Unidentified|Split)$/i.test(l))) return;
      if (it.rarity === 'UNIQUE' && sec.every((l) => !/\d/.test(l)) && !sec.some((l) => /^(Can|Has|You|Your|Skills|Grants|Cannot|Gain|Take|Deal|Allies|Enemies|Minions)\b/.test(l))) { it.lore = sec.join(' '); return; }
      for (const l of sec) {
        if (/^(Place into|Right click|Can be|This item can be|Travel to|Use this)/i.test(l)) continue;
        const mod = { text: l.replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured)\)$/i, '') };
        if (/\(implicit\)$/i.test(l)) it.implicits.push(mod); else if (/\((rune|enchant)\)$/i.test(l)) it.enchants.push(mod); else it.mods.push(mod);
      }
    });
    if (!it.itemClass) it.itemClass = '';
    return it;
  }
  const looksLikePob = (s) => /^[A-Za-z0-9_\-+/=]{200,}$/.test(String(s).trim().replace(/\s+/g, '')) || /pobb\.in|pastebin\.com|poe\.ninja\/pob/i.test(s);
  // "life 2400, fire res 60, cold 75..." typed into chat
  function parseTypedStats(q) {
    const s = low(q), st = {};
    // each pattern is "word then number|number then word"; the word-first form wins so "fire 60 cold 75" reads right
    const grab = (key, re) => {
      const [a, b] = re.source.split(/\|(?![^(]*\))/);
      const m1 = s.match(new RegExp(a)); if (m1) { st[key] = parseFloat(m1[1]); return; }
      const m2 = b && s.match(new RegExp(b)); if (m2) st[key] = parseFloat(m2[1]);
    };
    grab('Life', /(?:\blife|\bhp)\D{0,6}(\d{2,5})|(\d{2,5})\s*(?:life|hp)\b/);
    grab('EnergyShield', /(?:energy shield|\bes)\D{0,6}(\d{2,5})|(\d{2,5})\s*(?:energy shield|es)\b/);
    grab('Mana', /\bmana\D{0,6}(\d{2,5})|(\d{2,5})\s*mana\b/);
    grab('Spirit', /\bspirit\D{0,6}(\d{1,4})|(\d{1,4})\s*spirit\b/);
    grab('Armour', /\barmou?r\D{0,6}(\d{2,6})|(\d{2,6})\s*armou?r\b/);
    grab('Evasion', /\bevasion\D{0,6}(\d{2,6})|(\d{2,6})\s*evasion\b/);
    for (const [k, w] of [['FireResist', 'fire'], ['ColdResist', 'cold'], ['LightningResist', 'light(?:ning)?'], ['ChaosResist', 'chaos']]) grab(k, new RegExp(`\\b${w}\\D{0,12}?(-?\\d{1,3})\\s*%?|(-?\\d{1,3})\\s*%?\\s*${w}`));
    grab('level', /\b(?:level|lvl|lv)\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:level|lvl)\b/);
    return Object.keys(st).filter((k) => k !== 'level').length >= 2 ? st : null;
  }

  // ---------- the gear & stats check ----------
  function analyze(ctx, char) {
    const c = char || ctx.char || {}, st = c.stats || {}, items = ctx.items, lvl = c.level || 1;
    const out = []; // {sev:3 big problem | 2 should fix | 1 tip | 0 good, area, text, slot}
    const add = (sev, area, text, slot) => out.push({ sev, area, text, slot });
    const equip = c.equip || [];
    const bySlot = {}; for (const it of equip) bySlot[it.slot] = it;
    const taken = new Set((c.passives && c.passives.taken) || []);
    const nodes = (ctx.tree && ctx.tree.nodes) || {};
    const takenNames = [...taken].map((id) => nodes[id] && nodes[id][3]).filter(Boolean);
    const ci = takenNames.includes('Chaos Inoculation') || (st.Life != null && st.Life <= 1);
    const esBuild = ci || (st.EnergyShield || 0) > (st.Life || 0) * 1.2;
    const pool = esBuild ? (st.EnergyShield || 0) + (ci ? 0 : st.Life || 0) : (st.Life || 0) + (st.EnergyShield || 0) * 0.6;
    const haveStats = Object.keys(st).length > 0;

    // resistances
    if (haveStats) {
      const miss = [];
      for (const [k, n] of [['FireResist', 'Fire'], ['ColdResist', 'Cold'], ['LightningResist', 'Lightning']]) {
        const v = st[k]; if (v == null) continue;
        if (v < 75 && !(st[k + 'OverCap'] > 0)) miss.push(`${n} ${r0(v)}% (need ${r0(75 - v)}% more)`);
      }
      if (miss.length) add(miss.some((x) => /-\d|\b[0-4]?\d%/.test(x)) || lvl >= 40 ? 3 : 2, 'Resistances', `Uncapped resistances: ${miss.join(', ')}. The usual cap is 75%. Elemental damage hits much harder below it, so this is the first thing to fix.`);
      else if (st.FireResist != null) add(0, 'Resistances', 'Fire, Cold and Lightning are all capped. Nice.');
      const over = ['Fire', 'Cold', 'Lightning'].map((n) => [n, st[(n === 'Lightning' ? 'Lightning' : n) + 'ResistOverCap'] || 0]).filter(([, v]) => v >= 35);
      if (over.length) add(1, 'Resistances', `You're well over the cap on ${over.map(([n, v]) => `${n} (+${r0(v)}%)`).join(', ')}. You could swap some of that for life, damage or other stats.`);
      if (st.ChaosResist != null && st.ChaosResist < 0 && lvl >= 65) add(1, 'Resistances', `Chaos resistance is ${r0(st.ChaosResist)}%. Not urgent, but getting it toward 0% or higher helps a lot against chaos damage in later maps.`);
    }
    // life / energy shield
    if (haveStats && !ci) {
      const want = lvl < 30 ? lvl * 25 : lvl * 40;
      if (pool && pool < want * 0.7) add(lvl >= 40 ? 3 : 2, esBuild ? 'Energy shield' : 'Life', `${esBuild ? 'Energy shield' : 'Life'} is ${fmt(esBuild ? st.EnergyShield : st.Life)}. A rough rule of thumb at level ${lvl} is around ${fmt(want)}+, so you'll get one-shot more easily. Add ${esBuild ? 'energy shield' : 'life'} to gear and grab nearby ${esBuild ? 'energy shield' : 'life'} passives.`);
      else if (pool && pool < want) add(1, esBuild ? 'Energy shield' : 'Life', `${esBuild ? 'Energy shield' : 'Life'} is ${fmt(esBuild ? st.EnergyShield : st.Life)}. That's okay for level ${lvl} but a little on the low side, so pick up more when you can.`);
      else if (pool) add(0, esBuild ? 'Energy shield' : 'Life', `${esBuild ? 'Energy shield' : 'Life'} looks healthy for level ${lvl} (${fmt(esBuild ? st.EnergyShield : st.Life)}).`);
    }
    if (haveStats && st.Armour != null && lvl >= 30 && (st.Armour || 0) < 500 && (st.Evasion || 0) < 500 && (st.EnergyShield || 0) < 300 && !(st.DeflectChance > 0)) add(2, 'Defence', `You have almost no armour, evasion or energy shield (armour ${fmt(st.Armour)}, evasion ${fmt(st.Evasion)}). Pick armour pieces with a defence type that fits your class and push some of it.`);
    // spirit and attributes
    if (st.SpiritUnreserved != null && st.SpiritUnreserved < 0) add(3, 'Spirit', `You're ${fmt(-st.SpiritUnreserved)} Spirit short, so one of your persistent skills (buffs, auras, minions) can't stay on. Get more Spirit or drop one.`);
    else if (st.Spirit > 0 && st.SpiritUnreserved >= 30 && lvl >= 25) add(1, 'Spirit', `You have ${fmt(st.SpiritUnreserved)} Spirit you aren't using. That's room for another buff, aura or minion.`);
    for (const [have, need, n] of [['Str', 'ReqStr', 'Strength'], ['Dex', 'ReqDex', 'Dexterity'], ['Int', 'ReqInt', 'Intelligence']]) {
      if (st[need] && st[have] != null && st[have] < st[need]) add(3, 'Attributes', `You're ${fmt(st[need] - st[have])} ${n} short of what your gear or gems need, so something isn't working. Add ${n} on gear or attribute passives.`);
    }
    // empty slots
    if (equip.length) {
      const missing = MAIN_SLOTS.filter((s) => !bySlot[s]);
      if (missing.length) add(3, 'Gear', `Empty gear slots: ${missing.join(', ')}. Anything in them is better than nothing, even a plain item from the ground.`);
      if (!equip.some((i) => /^Flask/.test(i.slot) && /Life Flask/i.test(i.base || i.name))) add(2, 'Flasks', 'No Life Flask equipped. It is your emergency heal. Keep one in a flask slot.');
    }
    // each item
    for (const it of equip) {
      const kind = slotKind(it.slot), cls = itemClass(items, it), mods = [...(it.implicits || []), ...(it.mods || [])], t = modTotals(mods);
      const nm = it.name || it.base || kind;
      if (/^Flask/.test(it.slot)) {
        const tier = FLASK_TIERS.findIndex((w) => (it.base || it.name || '').includes(w + ' '));
        if (tier >= 0 && tier <= 2 && lvl >= 40) add(1, 'Flasks', `Your ${it.base || it.name} is a low-tier flask. Bigger flasks (Grand, Giant, Colossal…) drop as you level and heal far more.`, it.slot);
        continue;
      }
      if (/^Charm/.test(it.slot)) continue;
      if (it.rarity === 'NORMAL' && lvl >= 15) add(2, 'Gear', `${kind}: ${nm} is a plain white item with no mods. Even a magic (blue) one with life or resistances would help.`, it.slot);
      else if (it.rarity === 'MAGIC' && lvl >= 45) add(1, 'Gear', `${kind}: ${nm} is only magic (blue). At level ${lvl} a rare (yellow) item with more mods is a clear upgrade. A Regal Orb turns a magic item into a rare and keeps its mods.`, it.slot);
      const req = it.levelReq || (baseInfo(items, it) || { r: {} }).r?.l || 0;
      if (it.rarity !== 'UNIQUE' && req && lvl - req >= 30 && kind !== 'Weapon 1') add(lvl >= 50 ? 2 : 1, 'Gear', `${kind}: ${nm} only needs level ${req}, which is ${lvl - req} levels behind you. Newer bases have much higher base stats.`, it.slot);
      if (it.rarity === 'RARE' && !it.corrupted) {
        const n = (it.mods || []).length;
        if (n && n < 6 && lvl >= 30) add(1, 'Crafting', `${kind}: ${nm} has ${n} of 6 mods. An Exalted Orb adds one more random mod.`, it.slot);
      }
      if (kind === 'Boots' && t.ms === 0) add(lvl >= 20 ? 2 : 1, 'Gear', `Your boots (${nm}) have no movement speed. Boots with movement speed make every map and fight easier. They're one of the best upgrades you can make.`, it.slot);
      if (ARMOUR_SLOTS.includes(kind) && !esBuild && !ci && t.life === 0 && it.rarity !== 'UNIQUE' && lvl >= 20) add(1, 'Gear', `${kind}: ${nm} has no life. Life on armour pieces adds up fast.`, it.slot);
      const isWeap = kind === 'Weapon 1' && WEAPON.test(cls);
      if (isWeap) {
        const d = weaponDps(items, it);
        if (d && d.total) add(0, 'Weapon', `Weapon ${nm}: about ${fmt(d.total)} DPS (${fmt(d.phys)} physical${d.ele ? ' + ' + fmt(d.ele) + ' elemental' : ''}).`, it.slot);
        if (req && lvl - req >= 20 && it.rarity !== 'UNIQUE') add(2, 'Weapon', `Your weapon is ${lvl - req} levels older than you. For attack builds a new weapon is usually the single biggest damage upgrade.`, it.slot);
      }
      const qType = CASTER.test(cls) ? 'caster' : isWeap ? 'weapon' : ARMOUR_SLOTS.includes(kind) || /Shield|Buckler|Foci/.test(cls) ? 'armour' : null;
      if (qType && (it.quality || 0) < 20 && lvl >= 30 && !it.corrupted && it.rarity !== 'UNIQUE') add(1, 'Crafting', `${kind}: ${nm} is at ${it.quality || 0}% quality. A few ${QUALITY_ORB[qType]}s take it to 20% for free stats.`, it.slot);
      // better base of the same kind
      const bi = baseInfo(items, it);
      if (bi && bi.p && (bi.p.ar || bi.p.ev || bi.p.es) && it.rarity !== 'UNIQUE') {
        const sig = ['ar', 'ev', 'es'].filter((k) => bi.p[k]).join(), tot = (p) => ['ar', 'ev', 'es'].reduce((s, k) => s + (p[k] ? p[k].max || 0 : 0), 0);
        const better = Object.entries(items.bases || {}).filter(([, b]) => b.c === bi.c && b.p && ['ar', 'ev', 'es'].filter((k) => b.p[k]).join() === sig && (b.r ? b.r.l || 0 : 0) <= lvl && tot(b.p) > tot(bi.p) * 1.35)
          .sort((a, b) => (b[1].r ? b[1].r.l : 0) - (a[1].r ? a[1].r.l : 0))[0];
        if (better && lvl >= 25) add(1, 'Gear', `${kind}: ${/^[AEIOU]/.test(better[0]) ? 'an' : 'a'} ${better[0]} (level ${better[1].r ? better[1].r.l : 1}) has about ${r0((tot(better[1].p) / tot(bi.p) - 1) * 100)}% more base defence than your ${bi.name}.`, it.slot);
      }
    }
    // skills and gems
    const skills = (c.skills || []).filter((s) => s.enabled);
    for (const s of skills) {
      const main = s.gems.find((g) => !g.support), sup = s.gems.filter((g) => g.support);
      if (!main) continue;
      if (!sup.length && lvl >= 10 && !/Aura|Herald|Banner|Blink|Dodge|Sprint|Cast on|Ascendancy/i.test(main.name)) add(1, 'Skills', `${main.name} has no support gems. Supports are where most skill power comes from.`);
      if (main.level && lvl >= 40 && main.level < Math.floor(lvl / 5)) add(1, 'Skills', `${main.name} is only gem level ${main.level}. Level it up with an Uncut Skill Gem when you find one.`);
    }
    // passives
    if (taken.size) {
      const asc = [...taken].filter((id) => nodes[id] && nodes[id][6]).length, normal = taken.size - asc;
      if (normal < lvl - 3) add(1, 'Passives', `You have ${normal} passive points spent at level ${lvl}. Check for unspent points: you get one per level plus extra from quests.`);
      const sockets = [...taken].filter((id) => nodes[id] && nodes[id][2] === 3);
      const empty = sockets.filter((id) => !(c.jewels || {})[id]);
      if (empty.length) add(1, 'Jewels', `${empty.length} allocated jewel socket${empty.length > 1 ? 's are' : ' is'} empty. Put any jewel with useful stats in ${empty.length > 1 ? 'them' : 'it'}.`);
      if (lvl >= 60 && asc < 6) add(1, 'Ascendancy', `You have ${asc ? asc + ' ascendancy points' : 'no ascendancy points'} counted. Each Trial completion gives 2, up to 8. They're some of the strongest points in the game.`);
    }
    out.sort((a, b) => b.sev - a.sev);
    return { items: out, esBuild, ci, haveStats, pool };
  }

  const SEV = ['✅', '💡', '⚠️', '🔴'];
  function reportText(rep, { onlySlot = null, max = 8, title = '' } = {}) {
    let list = rep.items;
    if (onlySlot) list = list.filter((x) => x.slot && (slotKind(x.slot) === onlySlot || x.slot === onlySlot));
    const bad = list.filter((x) => x.sev >= 2), tips = list.filter((x) => x.sev === 1), good = list.filter((x) => x.sev === 0);
    const lines = [];
    if (title) lines.push(`**${title}**`);
    if (bad.length) { lines.push('**Fix these first**'); bad.slice(0, max).forEach((x) => lines.push(`- ${SEV[x.sev]} ${x.text}`)); if (bad.length > max) lines.push(`- …and ${bad.length - max} more. Ask about a slot (like “my helmet”) to see them.`); }
    if (tips.length) { lines.push('**Upgrades worth doing**'); tips.slice(0, Math.max(3, max - bad.length)).forEach((x) => lines.push(`- ${SEV[1]} ${x.text}`)); }
    if (good.length) { lines.push('**Looking good**'); good.slice(0, 4).forEach((x) => lines.push(`- ${SEV[0]} ${x.text}`)); }
    return lines.join('\n');
  }

  // ---------- comparing an item with what you wear ----------
  function itemScore(items, it, rep, kind) {
    const t = modTotals([...(it.implicits || []), ...(it.mods || [])]), d = defence(items, it), st = (rep && rep.st) || {};
    const resW = (k, n) => (st[k] != null && st[k] < 75 ? 1.6 : 0.5) * n;
    const parts = {
      Life: t.life, 'Energy shield': t.es + (d.es && !t.es ? 0 : 0), Mana: t.mana, Spirit: t.spirit + ((it.props && it.props.spirit) || 0),
      'Fire res': t.fire, 'Cold res': t.cold, 'Lightning res': t.light, 'Chaos res': t.chaos, 'Movement speed': t.ms,
      Strength: t.str, Dexterity: t.dex, Intelligence: t.int, 'Skill levels': t.gems, Armour: d.ar, Evasion: d.ev, 'Energy shield (total)': d.es
    };
    const score = t.life * (rep && rep.esBuild ? 0.3 : 1) + d.es * (rep && rep.esBuild ? 1 : 0.35) + t.mana * 0.15 + parts.Spirit * 1.2 +
      resW('FireResist', t.fire) + resW('ColdResist', t.cold) + resW('LightningResist', t.light) + t.chaos * 0.7 +
      t.ms * (kind === 'Boots' ? 5 : 1) + (t.str + t.dex + t.int) * 0.35 + t.gems * 25 + d.ar * 0.05 + d.ev * 0.05;
    return { score, parts, t, d };
  }
  function compareItem(ctx, it) {
    const items = ctx.items, c = ctx.char || {}, equip = c.equip || [], lvl = c.level || 0;
    const cls = itemClass(items, it) || it.itemClass;
    const kind = cls === 'Ring' ? 'Ring' : /^(Shield|Buckler|Foci|Quiver)$/.test(cls) ? 'Weapon 2' : WEAPON.test(cls) ? 'Weapon 1' : /Flask/.test(cls) ? 'Flask' : cls;
    const lines = [];
    const title = `${it.name}${it.base && it.base !== it.name ? ' (' + it.base + ')' : ''}`;
    lines.push(`**${title}**: ${low(it.rarity)} ${cls || 'item'}${it.itemLevel ? ', item level ' + it.itemLevel : ''}${it.levelReq ? ', needs level ' + it.levelReq : ''}${it.quality ? ', ' + it.quality + '% quality' : ''}${it.corrupted ? ', corrupted' : ''}`);
    if (it.levelReq && lvl && it.levelReq > lvl) lines.push(`- ⚠️ You can't wear it yet. It needs level ${it.levelReq} and you're ${lvl}.`);
    const rep = { ...analyze(ctx), st: c.stats || {} };
    const isW = kind === 'Weapon 1' && WEAPON.test(cls);
    const mine = equip.filter((e) => slotKind(e.slot) === kind || (kind === 'Ring' && /^Ring/.test(e.slot)));
    const t = modTotals([...(it.implicits || []), ...(it.mods || [])]);
    if (isW) {
      const d = weaponDps(items, it);
      if (d) lines.push(`- Weapon damage: about **${fmt(d.total)} DPS** (${fmt(d.phys)} physical${d.ele ? ' + ' + fmt(d.ele) + ' elemental' : ''}, ${d.aps.toFixed(2)} attacks a second).`);
      const cur = mine[0] && weaponDps(items, mine[0]);
      if (d && cur && cur.total) {
        const diff = d.total / cur.total - 1;
        lines.push(`- Yours (${mine[0].name}): about ${fmt(cur.total)} DPS. ${diff > 0.08 ? `**This one hits about ${r0(diff * 100)}% harder: upgrade**, if it's the same weapon type your skills use.` : diff < -0.08 ? `**Yours is about ${r0(-diff * 100)}% stronger. Keep yours.**` : 'About the same damage, so decide on the other stats.'}`);
      }
    }
    if (!isW && mine.length && !/^(Flask|Charm|Jewel)$/.test(kind)) {
      const target = mine.map((m) => ({ m, s: itemScore(items, m, rep, kind) })).sort((a, b) => a.s.score - b.s.score)[0];
      const mineS = target.s, newS = itemScore(items, it, rep, kind);
      const diffs = Object.keys(newS.parts).map((k) => [k, (newS.parts[k] || 0) - (mineS.parts[k] || 0)]).filter(([, v]) => Math.abs(v) >= 1);
      lines.push(`**Compared with your ${target.m.slot}** (${target.m.name}):`);
      if (diffs.length) diffs.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8).forEach(([k, v]) => lines.push(`- ${v > 0 ? '🟢 +' : '🔻 '}${fmt(v)}${/res|speed/.test(k) ? '%' : ''} ${k}`));
      else lines.push('- Basically the same stats.');
      const gain = newS.score - mineS.score;
      const capNote = ['FireResist', 'ColdResist', 'LightningResist'].some((k) => (rep.st[k] || 75) < 75) ? ' I weigh resistances extra because yours aren\'t capped.' : '';
      lines.push(gain > 8 ? `**Verdict: upgrade.** It's better overall for your character.${capNote}` : gain < -8 ? `**Verdict: keep yours.** Yours is better overall.${capNote}` : `**Verdict: side-grade.** It's close. Pick whichever fixes your weakest spot.${capNote}`);
      const losing = diffs.filter(([k, v]) => (v < -9 && /res/.test(k)) || (v < 0 && k === 'Movement speed'));
      if (gain > 8 && losing.length) lines.push(`- Watch out: you'd lose ${losing.map(([k, v]) => `${-r0(v)}% ${k}`).join(', ')}.${losing.some(([k]) => /res/.test(k)) ? ' Make the resistance up elsewhere so you stay capped.' : ''}`);
    } else if (!isW && !/^(Flask|Charm|Jewel)$/.test(kind)) {
      const good = [];
      if (t.life) good.push(`+${t.life} life`); if (t.es) good.push(`+${t.es} energy shield`); if (t.ms) good.push(`${t.ms}% movement speed`);
      const res = t.fire + t.cold + t.light; if (res) good.push(`${res}% elemental resistance in total`);
      if (t.spirit) good.push(`+${t.spirit} Spirit`);
      lines.push(good.length ? `- Good stuff on it: ${good.join(', ')}.` : '- Not much life, resistance or speed on it.');
      if (!equip.length) lines.push("- Import your character (poe.ninja tab, then **Update**) and I'll tell you if it beats what you're wearing.");
    }
    if (it.rarity === 'RARE' && !it.corrupted && it.mods.length < 6) lines.push(`- 💡 It has ${it.mods.length} of 6 mods, so an Exalted Orb can add another.`);
    if (it.rarity === 'MAGIC' && !it.corrupted) lines.push('- 💡 A Regal Orb would turn it rare and add a mod.');
    if (kind === 'Boots' && !t.ms) lines.push('- ⚠️ No movement speed on these boots.');
    if (it.lore) lines.push(`_${it.lore}_`);
    return lines.join('\n');
  }

  // ---------- small talk ----------
  const TALK = [
    [/^(hi|hey|hello|yo|sup|howdy|hiya|greetings|good (morning|afternoon|evening))\b/, (ctx) => pick([`Hey! Larry here.${ctx.char && ctx.char.name ? ` How's ${ctx.char.name} doing?` : ''} What are we working on today, your gear, your build, or your life?`, 'Hello hello! Ready when you are. Ask me about your gear, paste an item, or just chat.', "Hey friend! Good to see you. What's on your mind?"])],
    [/\bhow (are|r) (you|u)\b|how's it going|how you doing|wyd|what('s| is) up/, () => pick(["Living the dream inside a Path of Exile app! I'm doing great. How about you? How's the grind going?", "Fantastic, thanks for asking. Every day I don't get one-shot is a good day. How are you doing?", "I'm good! Been reading the wiki again. It's a page-turner. How about you?"])],
    [/\b(i'?m|im|i am|feeling) (good|great|fine|ok|okay|alright|awesome|happy)\b/, () => pick(["Love to hear it! Let's keep that energy. Anything I can help with?", "That's what I like to hear. Want to turn that good mood into some gear upgrades?"])],
    [/\b(thanks|thank you|thx|ty|appreciate it|cheers)\b/, () => pick(["Anytime! That's what I'm here for.", "You got it! Go get 'em.", "No problem at all. Proud of you for putting in the work."])],
    [/\b(bye|goodbye|see ya|see you|cya|later|good ?night|gn)\b/, () => pick(['Take care! Stay hydrated, cap your resistances.', 'See you soon! Remember to stretch between maps.', "Bye for now. You've got this!"])],
    [/\bwho are you\b|\bwhat are you\b|your name|\babout you\b/, () => "I'm **Larry the Life Coach**. I live inside POE2 Companion. I check your gear and stats, tell you what to upgrade and what to stop doing, look things up in the game data and on the Path of Exile 2 wiki, and give you a pep talk when the game gets rough. I don't use an AI model. Everything I say comes from your character, the game data, my knowledge pack and the wiki."],
    [/what can you do|help me\b$|^help$|how do (i|you) use you|commands/, () => helpText()],
    [/\b(joke|funny|make me laugh)\b/, () => pick(["Why did the exile bring a ladder to the boss fight? He heard the stakes were high. …I'll see myself out.", "My resistances are like my jokes: never quite capped.", "I tried to roll a perfect item once. Now I'm a life coach.", "What's an exile's favourite kind of music? Heavy metal. Mostly from Strength stacking."])],
    [/\b(sad|down|depressed|lonely|upset|stressed|anxious|bad day|tired of|frustrat|tilted|tilt|rage|angry|mad)\b/, () => pick([
      "That sounds rough, and it's okay to feel that way. Take a breather: stand up, get some water, look out a window for a minute. The game will still be here. Want to tell me what's going on?",
      "Hey, I hear you. When you're tilted, every death feels personal. Step away for ten minutes and come back fresh. Most of the time the fix is easier than it feels right now. What happened?"])],
    [/\b(bored|boring|nothing to do)\b/, () => pick(['Bored? Try a new build for fun, run a different map type, or give yourself a challenge like no deaths for an hour. Want me to pick a random build for you?', "Let's fix that. Ask me for a build idea, or paste an item and I'll tell you if it's trash or treasure."])],
    [/\b(motivat|pep talk|encourage|inspire|i can'?t do (it|this)|give up|giving up|i suck|i'?m bad)\b/, () => pick([
      "Listen. Every exile you see with a shiny build started by dying to the first boss. You're learning, and learning feels slow while you're doing it. One upgrade at a time, one fight at a time. You've got this!",
      "You don't need to be perfect. You need to be a bit better than yesterday. Fix one thing on your character today. Just one. Then come back and tell me about it.",
      "Struggling means you're pushing. That's the good part. Take a breath, check your resistances, and go again. I believe in you."])],
    [/\b(sleep|tired|exhausted|late)\b/, () => "Real talk from your life coach: sleep beats grinding. Your reactions, your mood and your decisions all get better when you're rested. The maps will still be there tomorrow."],
    [/\b(love you|you're (the best|great|awesome|cool))\b/, () => pick(["Aw, you're making me blush under this beard. You're pretty great yourself.", 'Right back at you, friend!'])],
    [/\b(break|how long.*play|playing too much|addict)\b/, () => 'A good habit: take a 5–10 minute break every hour or so. Stretch, drink water, rest your eyes. You play better after a break.'],
    [/\b(school|homework|study|exam|test tomorrow|work tomorrow|job)\b/, () => "Life coach mode: get the important stuff done first, then game as a reward. It tastes better that way. Break the big task into small pieces and start with the easiest one. What's the first small step?"],
    [/\b(weather|food|hungry|eat|drink)\b/, () => "I'm stuck in an app, so no snacks for me, but you should definitely grab some. A fed exile is a happy exile."]
  ];
  const CRISIS = /\b(kill myself|suicid|end my life|want to die|hurt myself|self[- ]harm|don'?t want to (live|be here))\b/;

  function helpText() {
    return ['Here’s what I can do, no AI needed:',
      '- **Check my gear**: I read your imported character and tell you what to fix first, what to upgrade and what you shouldn’t be doing.',
      '- **Paste an item**: hover an item in game, press **Ctrl+C**, then paste it here. I’ll read it and tell you if it beats what you’re wearing.',
      '- **Paste a Path of Building code**: I’ll check that character too.',
      '- **Type your stats** like “life 2400 fire 60 cold 75 lightning 50” and I’ll check them.',
      '- **Ask about one slot**: “what about my boots?”, “is my weapon good?”',
      '- **Ask game questions**: “what is Spirit?”, “how do I get ascendancy points?”, “what does Exalted Orb do?” I use my knowledge pack, the game data in this app and the Path of Exile 2 wiki.',
      '- **Look things up**: name a unique, base item, passive, atlas place or boss.',
      '- **Builds and news**: “good starter build for Monk”, “latest news”.',
      '- **Tools**: ask about the Crafting Lab, Regex Builder, Speedrun Timer or Notes pages.',
      '- **Just chat**: motivation, a pep talk, a joke, or how your day is going.',
      'Press **Refresh knowledge** to load the newest news, builds and knowledge pack.'].join('\n');
  }

  // ---------- looking things up ----------
  function topicMatch(pack, q) {
    const ql = low(q), qw = new Set(words(q));
    let best = null;
    for (const t of (pack && pack.topics) || []) {
      let s = 0;
      for (const k of t.keys || []) { const kl = low(k); if (ql.includes(kl)) s += 3 + kl.split(' ').length * 2; else if (kl.split(' ').every((w) => qw.has(w))) s += 2; }
      if (s && (!best || s > best.s)) best = { t, s };
    }
    return best && best.s >= 3 ? best.t : null;
  }
  function localLookup(ctx, q) {
    const ql = low(q), found = [];
    const hit = (name) => name && name.length > 3 && new RegExp(`\\b${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(ql);
    const U = (ctx.items && ctx.items.uniques) || {}, B = (ctx.items && ctx.items.bases) || {};
    for (const [n, u] of Object.entries(U)) if (hit(n)) found.push({ kind: 'unique', name: n, text: `**${n}** is a unique item.${u.f ? `\n_${u.f.replace(/\n/g, ' ')}_` : ''}` });
    for (const [n, b] of Object.entries(B)) if (hit(n) && found.length < 6) {
      const p = b.p || {}, bits = [];
      if (p.pmin) bits.push(`${p.pmin}–${p.pmax} physical damage, ${p.aps} attacks a second, ${p.crit}% crit`);
      for (const [k, w] of [['ar', 'armour'], ['ev', 'evasion'], ['es', 'energy shield']]) if (p[k]) bits.push(`${p[k].max} ${w}`);
      if (p.life) bits.push(`recovers ${p.life} life`);
      found.push({ kind: 'base', name: n, text: `**${n}** is a ${b.c} base${b.r && b.r.l ? ', needs level ' + b.r.l : ''}${bits.length ? ': ' + bits.join(', ') : ''}.` });
    }
    const nodes = (ctx.tree && ctx.tree.nodes) || {};
    for (const n of Object.values(nodes)) if ((n[2] === 1 || n[2] === 2 || (n[6] && n[2] !== 5)) && hit(n[3]) && found.length < 8) {
      found.push({ kind: 'passive', name: n[3], text: `**${n[3]}** is a ${n[2] === 2 ? 'keystone' : n[6] ? n[6] + ' ascendancy' : 'notable'} passive:\n${String(n[4]).split('\n').map((x) => '- ' + x).join('\n')}${n[7] ? `\n_${n[7]}_` : ''}` });
    }
    for (const a of ((ctx.atlas && ctx.atlas.areas) || [])) {
      if (found.length >= 8) break;
      if (hit(a.name)) found.push({ kind: 'atlas', name: a.name, text: `**${a.name}** is a${/^[aeiou]/i.test(a.kind || '') ? 'n' : ''} ${a.kind || 'map'} on the Atlas${a.biome ? ' (' + a.biome + ')' : ''}${a.bosses && a.bosses.length ? '. Boss: ' + a.bosses.join(', ') : ''}.${a.desc ? ' ' + a.desc : ''}` });
      else for (const b of a.bosses || []) if (hit(b)) found.push({ kind: 'boss', name: b, text: `**${b}** is the boss of **${a.name}** (${a.kind || 'map'}).` });
    }
    return found;
  }
  function bestSentences(text, q, n = 4) {
    const qw = words(q); if (!qw.length) return [];
    const sents = String(text).replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter((s) => s.length > 25 && s.length < 400 && !/^(Retrieved|Jump to|This page|Contents|Navigation|Version history)/i.test(s));
    const scored = sents.map((s, i) => { const sl = low(s); let sc = qw.reduce((a, w) => a + (sl.includes(w) ? (w.length > 4 ? 2 : 1) : 0), 0); if (i < 2) sc += 1; return { s, i, sc }; });
    return scored.filter((x) => x.sc >= Math.min(2, qw.length)).sort((a, b) => b.sc - a.sc).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.s);
  }
  function buildPicks(ctx, q) {
    const ql = low(q), all = ctx.builds || [];
    const clsHit = ['Warrior', 'Ranger', 'Huntress', 'Witch', 'Sorceress', 'Mercenary', 'Monk', 'Druid', 'Duelist', 'Shadow'].find((c) => ql.includes(low(c)));
    let list = all.filter((b) => (!clsHit || b.cls === clsHit || ql.includes(low(b.asc))) && (!/start|new|begin|first|easy|noob/.test(ql) || /starter|league start|beginner|levell?ing/i.test((b.tags || []).join(' ') + ' ' + b.cat)));
    for (const b of all) if (ql.includes(low(b.asc)) && !list.includes(b)) list.push(b);
    const skillHit = all.find((b) => b.skill && ql.includes(low(b.skill)));
    if (skillHit) list = all.filter((b) => b.skill === skillHit.skill);
    const cats = ['melee', 'ranged', 'caster', 'minion', 'trap', 'totem'].find((x) => ql.includes(x));
    if (cats) list = list.filter((b) => low(b.cat).startsWith(cats));
    const tier = { S: 0, A: 1, B: 2, C: 3 };
    list = list.slice().sort((a, b) => (tier[a.tier] ?? 4) - (tier[b.tier] ?? 4));
    if (!list.length) return null;
    return [`Here are some ${clsHit ? clsHit + ' ' : ''}${/start|new|begin|easy/.test(ql) ? 'starter ' : ''}builds from the list${ctx.buildsUpdated ? ' (updated ' + ctx.buildsUpdated + ')' : ''}:`,
      ...list.slice(0, 5).map((b) => `- **${b.name}**${b.tier ? ` (${b.tier}-tier)` : ''}: ${b.asc}, ${b.cat}. ${b.desc || ''}`),
      'Open **Builds** to see them all, filter by play style, and pick one for your character.'].join('\n');
  }

  // ---------- the main answer function ----------
  async function answer(q, ctx) {
    const raw = String(q || ''), ql = low(raw).trim(), mem = ctx.mem || (ctx.mem = {});
    const c = ctx.char || {}, hasChar = !!(c.equip && c.equip.length) || !!(c.stats && Object.keys(c.stats).length);
    const sources = [];
    const done = (text, extra = {}) => ({ text, sources, ...extra });

    if (CRISIS.test(ql)) return done("I'm really glad you told me, and I'm taking it seriously. You matter, way more than any game. Please reach out to someone right now, a friend, a family member, or a crisis line. In the US you can call or text **988** (Suicide & Crisis Lifeline), any time, for free. If you're somewhere else, your local emergency number or a local crisis line can help. If you're in danger right now, call emergency services. I'm here to keep talking too. What's going on?");

    // pasted things
    const item = parseGameItem(raw);
    if (item) { mem.topic = 'item'; mem.lastItem = item; return done(compareItem(ctx, item)); }
    if (looksLikePob(raw) && ctx.parsePob) {
      try {
        const p = await ctx.parsePob(raw);
        const ch = { name: 'Pasted build', level: p.level, cls: p.cls, asc: p.asc, equip: p.gear, jewels: p.jewels, skills: p.skills, stats: p.stats, passives: { taken: p.taken } };
        mem.topic = 'gear';
        return done(`I read that Path of Building code: level ${p.level} ${p.asc || p.cls}, ${p.gear.length} items, ${p.taken.length} passives.\n\n${reportText(analyze(ctx, ch))}\n\nWant it saved as a character? Use **Import** on the Gear page.`);
      } catch (e) { return done(`I couldn't read that code: ${e.message}`); }
    }
    const typed = parseTypedStats(raw);
    if (typed && !/^(what|how|why|is|does|can)\b/.test(ql)) {
      const ch = { level: typed.level || c.level || 1, stats: typed };
      mem.topic = 'stats';
      return done(`Here's what I see in those stats${typed.level ? '' : ` (I assumed level ${ch.level}; add “level 80” to change that)`}:\n\n${reportText(analyze(ctx, ch)) || 'Those numbers look fine to me.'}`);
    }

    // follow-ups
    if (/^(why|how come|explain( that)?|what do you mean)\??$/.test(ql) && mem.lastWhy) return done(mem.lastWhy);
    if (/^(more|tell me more|go on|and\??|what else)\??$/.test(ql) && mem.more) { const m = mem.more; mem.more = null; return done(m); }

    // small talk (short messages, or clearly chat)
    for (const [re, fn] of TALK) if (re.test(ql) && (ql.split(/\s+/).length <= 12 || !/\b(gear|build|item|passive|skill|boss|map|res|life|orb)\b/.test(ql))) return done(fn(ctx));

    // gear / character checks
    const slot = (SLOT_WORDS.find(([, re]) => re.test(ql)) || [])[0];
    const aboutMine = /\b(my|mine|i have|i'm wearing|im wearing|equipped|current)\b/.test(ql) || (mem.topic === 'gear' && /^(what about|and|how about)\b/.test(ql));
    const wantsCheck = /\b(check|analy[sz]e|rate|review|look at|grade|judge|evaluate|thoughts on|opinion)\b/.test(ql) || /\b(upgrade|improve|better|fix|wrong|mistake|bad|weak|shouldn'?t|should not|stop doing|problem|squishy|dying|die|keep dying|one ?shot|tanky|damage low|low damage|more damage)\b/.test(ql);
    const mentionsGear = /\b(gear|items?|equipment|build|character|char|stats|setup|resist|resistances?|res|life|hp|energy shield|spirit|dps|damage|defen[cs]e|armou?r|evasion|attributes?|passives?|tree|gems?|skills?)\b/.test(ql) || slot;
    const howTo = /\b(how (do|can|should) i|where (do|can) i|is there)\b/.test(ql) && !/\b(upgrade|improve|fix|dying|die|damage|survive|tanky|resist)/.test(ql) && topicMatch(ctx.pack, raw);
    if (!howTo && (aboutMine || wantsCheck) && (mentionsGear || wantsCheck) && !/\b(what is|what's|what are|how does|how do .* work)\b/.test(ql)) {
      if (!hasChar) return done("I'd love to check your gear, but I don't have your character yet. Open the **poe.ninja** tab, find your character, and press **Import** (or **Update**). Or paste a **Path of Building code**, an item you copied in game with **Ctrl+C**, or type your stats like “life 2400 fire 60 cold 75 lightning 50”.");
      const rep = analyze(ctx); mem.topic = 'gear';
      const stale = c.imported && c.imported.at && Date.now() - new Date(c.imported.at).getTime() > 3 * 86400000 ? `\n\n_Your import is from ${new Date(c.imported.at).toLocaleDateString()}. Press **Update** in the poe.ninja tab so I see your newest gear._` : '';
      if (slot && slot !== 'Jewel') {
        mem.lastSlot = slot;
        const its = (c.equip || []).filter((e) => slotKind(e.slot) === slot);
        if (!its.length) return done(`You have nothing equipped in **${slot}**. Anything there is better than nothing!`);
        const desc = its.map((it) => { const t = modTotals([...(it.implicits || []), ...(it.mods || [])]); const bits = []; if (t.life) bits.push(`+${t.life} life`); if (t.es) bits.push(`+${t.es} ES`); const res = [['fire', 'fire'], ['cold', 'cold'], ['light', 'lightning'], ['chaos', 'chaos']].filter(([k]) => t[k]).map(([k, n]) => `${t[k]}% ${n}`); if (res.length) bits.push(res.join(', ') + ' res'); if (t.ms) bits.push(`${t.ms}% move speed`); if (t.spirit) bits.push(`+${t.spirit} Spirit`); const d = slot === 'Weapon 1' ? weaponDps(ctx.items, it) : null; if (d && d.total) bits.push(`~${fmt(d.total)} DPS`); return `**${it.slot}: ${it.name}**${it.base && it.base !== it.name ? ' (' + it.base + ')' : ''}: ${low(it.rarity)}${it.levelReq ? ', level ' + it.levelReq : ''}${bits.length ? '. ' + bits.join(', ') : ''}.`; }).join('\n');
        const body = reportText(rep, { onlySlot: slot });
        return done(`${desc}\n\n${body || "Nothing jumps out as wrong with it. It's doing its job."}\n\nWant to test a replacement? Copy it in game with **Ctrl+C** and paste it here.${stale}`);
      }
      const area = /\bres|resist/.test(ql) ? 'Resistances' : /\b(spirit)\b/.test(ql) ? 'Spirit' : /\b(life|hp|squishy|dying|die|one ?shot|tanky|defen)/.test(ql) ? 'defence' : /\b(damage|dps)\b/.test(ql) ? 'damage' : null;
      let list = rep.items;
      if (area === 'Resistances' || area === 'Spirit') list = list.filter((x) => x.area === area);
      if (area === 'defence') list = list.filter((x) => /Resist|Life|Energy|Defence|Flasks|Attributes/.test(x.area) || (x.area === 'Gear' && /life|movement/i.test(x.text)));
      if (area === 'damage') list = list.filter((x) => /Weapon|Skills|Crafting|Passives|Attributes|Spirit|Jewels/.test(x.area));
      const head = area === 'damage' ? `Here's what I'd do for more damage on your level ${c.level} ${c.asc || c.cls}:` : area === 'defence' ? `Here's why you might be dying, and what to fix:` : /shouldn'?t|should not|stop|mistake|wrong|bad/.test(ql) ? "Here's what you shouldn't be doing (or should stop doing):" : `Here's my check of **${c.name || 'your character'}** (level ${c.level} ${c.asc || c.cls}):`;
      const body = reportText({ items: list });
      const top = list.find((x) => x.sev >= 2);
      mem.lastWhy = top ? whyText(top) : null;
      mem.more = area ? reportText(rep) : null;
      const extra = area === 'damage' ? '\n\nDamage also comes from support gems, gem levels and damage passives on your tree. Ask me about any of those.' : '';
      return done(`${head}\n\n${body || 'Honestly? Nothing big jumps out. Keep levelling and upgrading as you go.'}${extra}${stale}`);
    }
    if (/\b(my (character|char|level|class|build))\b|who am i|what level am i/.test(ql)) {
      if (!c.name) return done("You haven't picked a character yet. Make one on the **Characters** page or import one from poe.ninja.");
      return done(`You're on **${c.name}**: level ${c.level} ${c.asc || c.cls || 'character'}${(c.equip || []).length ? ` with ${(c.equip || []).length} items imported` : ''}. Say “check my gear” for a full check-up.`);
    }
    if (/\b(what (should|do) i do next|next step|what now|where (do|should) i go|what to do)\b/.test(ql)) {
      const lines = [];
      if (hasChar) { const rep = analyze(ctx); const top = rep.items.filter((x) => x.sev >= 2).slice(0, 3); if (top.length) { lines.push('**First, fix these on your character:**'); top.forEach((x) => lines.push(`- ${x.text}`)); } }
      const acts = ctx.acts || [], done_ = acts.filter((_, i) => c.acts && c.acts[i]);
      const nextAct = acts.find((_, i) => !(c.acts && c.acts[i]));
      if (nextAct) lines.push(`**Progress:** ${done_.length ? 'done with ' + done_.join(', ') + '. ' : ''}Next up is **${nextAct}**. Tick it off on the Progress page when you finish.`);
      if ((c.level || 0) >= 30) lines.push('**Ascendancy:** if you haven\'t yet, do your Trials (Trial of the Sekhemas or Trial of Chaos) for ascendancy points.');
      if ((c.level || 0) >= 65) lines.push('**Endgame:** keep pushing Waystone tiers on the Atlas, and only go up when your resistances are capped and you aren\'t dying.');
      if (!lines.length) lines.push("Import your character from poe.ninja and I'll give you a personal to-do list.");
      return done(lines.join('\n'));
    }
    if (/\b(news|patch|update|announcement|what'?s new|latest)\b/.test(ql) && !/\bmy\b/.test(ql)) {
      const n = ctx.news || [];
      if (!n.length) return done('I have no news loaded yet. Press **Refresh knowledge** at the top and ask me again.');
      n.slice(0, 5).forEach((x) => sources.push({ title: x.title, url: x.url }));
      return done(`Newest official Path of Exile 2 news${ctx.newsAt ? ' (loaded ' + ctx.newsAt + ')' : ''}:\n${n.slice(0, 5).map((x) => `- **${x.date}: ${x.title}**. ${x.text.slice(0, 220).replace(/\s+\S*$/, '')}…`).join('\n')}`);
    }
    if (/\b(build|builds)\b/.test(ql) && /\b(good|best|recommend|suggest|starter|start|new|which|what|easy|strong|fun|random|for)\b/.test(ql)) {
      if (/\brandom\b/.test(ql) && (ctx.builds || []).length) { const b = pick(ctx.builds); return done(`Random pick: **${b.name}**: ${b.asc}, ${b.cat}${b.tier ? ', ' + b.tier + '-tier' : ''}. ${b.desc || ''}\nFind it on the **Builds** page.`); }
      const t = buildPicks(ctx, raw); if (t) return done(t);
    }

    // knowledge pack + game data + wiki
    const topic = topicMatch(ctx.pack, raw);
    const local = localLookup(ctx, raw);
    if (topic && !local.some((x) => (x.kind === 'unique' || x.kind === 'passive' || x.kind === 'boss') && !(topic.keys || []).some((k) => low(k) === low(x.name)))) {
      mem.topic = topic.id; mem.lastWhy = topic.more || null; mem.more = topic.more || null;
      if (topic.url) sources.push({ title: topic.title, url: topic.url });
      return done(`**${topic.title}**\n${topic.text}${topic.more ? '\n\nSay “why” or “tell me more” for more.' : ''}`, { more: topic.more });
    }
    if (local.length) {
      mem.topic = local[0].kind;
      let text = local.slice(0, 3).map((x) => x.text).join('\n\n');
      if (local[0].kind === 'unique' && ctx.wiki) {
        try { const w = await ctx.wiki(local[0].name); const r = (w.results || []).find((x) => low(x.title).includes(low(local[0].name))); if (r) { const s = bestSentences(r.text, local[0].name + ' ' + raw, 3); if (s.length) text += '\n\nFrom the wiki: ' + s.join(' '); sources.push({ title: r.title + ' (wiki)', url: r.url }); } } catch (_) {}
      }
      return done(text);
    }
    const poeish = /\b(poe|exile|wraeclast|map|waystone|atlas|boss|act|orb|gem|passive|ascend|league|trade|craft|unique|rare|flask|charm|rune|socket|build|skill|class|monk|witch|warrior|ranger|huntress|sorceress|mercenary|druid|duelist|shadow)\b/.test(ql);
    if (ctx.wiki) {
      try {
        const w = await ctx.wiki(raw);
        const res = (w.results || []);
        for (const r of res) {
          const s = bestSentences(r.text, raw, 4);
          if (s.length) {
            res.forEach((x) => sources.push({ title: x.title + ' (wiki)', url: x.url }));
            mem.topic = 'wiki';
            return done(`Here's what the Path of Exile 2 wiki says on **${r.title}**:\n${s.map((x) => '- ' + x).join('\n')}\n\nTap the source below to read the whole page.`);
          }
        }
        if (res.length && poeish) { res.forEach((x) => sources.push({ title: x.title + ' (wiki)', url: x.url })); return done(`I found ${res.length === 1 ? 'a wiki page' : 'wiki pages'} that might help, but couldn't pull out a clear answer. Tap ${res.length === 1 ? 'it' : 'one'} below to read more.`); }
      } catch (_) {}
    }
    return done(poeish
      ? "I couldn't find a solid answer for that in my knowledge pack, the game data or the wiki (or I'm offline right now). Try asking another way, with the exact item, skill or boss name. You can also check poe2db or poe.ninja in their tabs."
      : pick(["Ha, good question! I'm a Path of Exile coach at heart, so that one's outside my wheelhouse. But I'm always up for a chat about how you're doing, your goals, or your build.",
        "I'm not sure about that one, friend. I know Path of Exile 2 and pep talks best. Want to talk gear, or tell me about your day?",
        "That's beyond what I know without an AI brain. Ask me about your character, an item, or anything Path of Exile 2 and I'm all yours."]));
  }
  function whyText(x) {
    const W = {
      Resistances: 'Each 1% of resistance below the cap means you take more elemental damage. Going from 50% to 75% halves the damage you take (50% taken becomes 25% taken). The game also lowers your resistances as you go through the campaign, so you need more and more of it on gear.',
      Life: "Life is your hit-point pool. Most deaths in Path of Exile 2 are big hits, not slow damage, so a bigger pool directly decides whether you survive a boss slam.",
      'Energy shield': 'Energy shield sits on top of your life and recharges when you stop taking damage for a moment. For energy shield builds it is your main defence, so a bigger pool means surviving bigger hits.',
      Spirit: 'Spirit is reserved by persistent skills like buffs, auras and minions. Going over your Spirit means one of them switches off, and you lose its power.',
      Attributes: 'Gear and gems have attribute requirements. If you are short, that item or gem stops working until you meet them.',
      Gear: "Empty or outdated gear slots are free power you're leaving on the table. Every slot can carry life, resistances or damage.",
      Flasks: 'Your Life Flask is your main emergency heal. Without one, a bad moment usually turns into a death.',
      Weapon: 'For attack skills, your weapon\'s damage is the base that almost everything else multiplies, so an old weapon caps your whole build.',
      Defence: 'Armour reduces physical hits, evasion lets you avoid attacks, and energy shield adds a pool on top of life. Having none of them means every hit lands in full.'
    };
    return W[x.area] || x.text;
  }

  const api = { answer, analyze, reportText, parseGameItem, parseTypedStats, modTotals, weaponDps, compareItem, helpText, topicMatch, bestSentences };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LarryBrain = api;
})(typeof window !== 'undefined' ? window : globalThis);
