"""Builds data/craft-data.json (mod pools for the Crafting Lab and Regex Builder) from the RePoE PoE2 export.
Run: python build_craft.py <repoe poe2 data folder> <base_items.json> <items-data.json> <out.json>"""
import json, re, sys
src, base_items_path, items_path, out = sys.argv[1:5]
mods = json.load(open(f'{src}/mods.json'))
mbb = json.load(open(f'{src}/mods_by_base.json'))
base_items = json.load(open(base_items_path))
ours = json.load(open(items_path))['bases']
clean = lambda t: re.sub(r'\[([^\]|]*\|)?([^\]]*)\]', r'\2', t or '').strip()
EQUIP = {'Two Hand Swords','One Hand Swords','Rings','Belts','Helmets','Body Armours','Boots','Gloves','Daggers','One Hand Axes','Two Hand Axes','One Hand Maces','Two Hand Maces','Spears','Claws','Quarterstaves','Flails','Wands','Staves','Bows','Crossbows','Sceptres','Talismans','Targes','Crest Shields','Bucklers','Foci','Quivers','Amulets','Jewels','Tower Shields','Traps'}
out_mods, groups, gidx, pools, pool_key, bases = {}, [], {}, [], {}, {}
def add_mod(mid, ilvl, tier, g):
    if mid in out_mods: return
    md = mods[mid]
    if g not in gidx: gidx[g] = len(groups); groups.append(g)
    out_mods[mid] = [clean(md['text']), 'p' if md['generation_type'] == 'prefix' else 's', gidx[g], ilvl, tier]
def pool_of(entry):
    pr = {'p': [], 's': []}
    for gt, grp in entry['mods'].items():
        if gt not in ('prefix', 'suffix'): continue
        for g, ms in grp.items():
            lst = sorted(ms.items(), key=lambda kv: kv[1])
            for i, (mid, lv) in enumerate(lst):
                if mid not in mods or not mods[mid].get('text'): continue
                add_mod(mid, lv, len(lst) - i, g)
                pr['p' if gt == 'prefix' else 's'].append(mid)
    return pr
for cls, entries in mbb.items():
    if cls not in EQUIP: continue
    for key, e in entries.items():
        if 'not_for_sale' in key or 'demigods' in key: continue
        names = [base_items.get(b, {}).get('name') for b in e['bases']]
        names = [n for n in names if n in ours]
        if not names: continue
        pr = pool_of(e)
        if not pr['p'] and not pr['s']: continue
        sig = json.dumps(pr, sort_keys=True)
        if sig not in pool_key: pool_key[sig] = len(pools); pools.append(pr)
        for n in names: bases.setdefault(n, pool_key[sig])
# regex lists: unique texts per kind
regex = {}
for kind, cls in [('Waystones', 'Waystones'), ('Tablets', 'Tablet'), ('Relics', 'Relics')]:
    seen = {}
    for key, e in mbb.get(cls, {}).items():
        for gt, grp in e['mods'].items():
            for g, ms in grp.items():
                for mid in ms:
                    if gt not in ('prefix', 'suffix'): continue
                    t = clean(mods.get(mid, {}).get('text', '')).split('\n')[0]
                    t = re.sub(r'\(?[+-]?\d+(\.\d+)?(-[+-]?\d+(\.\d+)?)?\)?', '#', t).strip()
                    if t and t not in seen: seen[t] = gt[0]
    regex[kind] = sorted(seen.items(), key=lambda kv: kv[0].lstrip('#+-% ').lower())
json.dump({'version': open(f'{src}/../version.txt').read().strip(), 'groups': groups, 'mods': out_mods, 'pools': pools, 'bases': bases, 'regex': regex}, open(out, 'w'), separators=(',', ':'))
print(len(out_mods), 'mods', len(pools), 'pools', len(bases), 'bases', {k: len(v) for k, v in regex.items()})

# ---- short search fragments for the Regex Builder (shortest piece of text that only that mod has) ----
COMMON = set("a an at as be by if it or for the and to of in on you your are is with have has from all when per that this not can".split())
def fragments(entries):
    texts = [t.lower() for t, _ in entries]
    others = lambda i: [texts[j] for j in range(len(texts)) if j != i]
    def subs(seg):
        starts = [0] + [k + 1 for k, ch in enumerate(seg) if ch == ' ']
        for a in starts:
            for L in range(4, min(24, len(seg) - a) + 1):
                sub = seg[a:a + L]
                if sub.endswith(' ') or sub.split(' ')[0] in COMMON: continue
                yield sub
    out = []
    for i, (t, side) in enumerate(entries):
        lt, rest = texts[i], others(i)
        segs = [x.strip() for x in re.split(r"[^a-z' ]+", lt) if len(x.strip()) >= 4]
        best = None
        for seg in segs:
            for sub in subs(seg):
                if best and len(sub) >= len(best): continue
                if not any(sub in r for r in rest): best = sub
        if not best and len(segs) >= 2:  # two pieces joined with .* (regex), e.g. "minions h.*maximum life"
            for x in range(len(segs)):
                for y in range(x + 1, len(segs)):
                    for s1 in subs(segs[x]):
                        for s2 in subs(segs[y]):
                            pat = s1 + '.*' + s2
                            if best and len(pat) >= len(best): continue
                            rx = re.compile(re.escape(s1) + '.*' + re.escape(s2))
                            if not any(rx.search(r) for r in rest): best = pat
        out.append([t, side, best or (max(segs, key=len) if segs else lt), 1 if best else 0])
    return out
d = json.load(open(out))
gear = {}
for mid, (t, side, g, lv, tier) in d['mods'].items():
    n = re.sub(r'\(?[+-]?\d+(\.\d+)?(-[+-]?\d+(\.\d+)?)?\)?', '#', t.split('\n')[0]).strip()
    gear.setdefault(n, side)
d['regex']['Gear'] = sorted(gear.items(), key=lambda kv: kv[0].lstrip('#+-% ').lower())
for k in list(d['regex']): d['regex'][k] = fragments(d['regex'][k])
json.dump(d, open(out, 'w'), separators=(',', ':'))
print({k: (len(v), sum(x[3] for x in v)) for k, v in d['regex'].items()})
