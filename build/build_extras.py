# Builds data/extras-data.json for the v1.13 helpers (gem tiers, runes and soul cores, uniques by slot).
# Sources: RePoE PoE2 export (game data), already used by the other build scripts.
import json, re, os
RE = '/home/claude/repoe-fork/poe2/data'
RE2 = '/home/claude/repoe2/data'
clean = lambda s: re.sub(r'\[([^\]|]*\|)?([^\]]*)\]', r'\2', s or '')

base = json.load(open(f'{RE}/base_items.json'))
gems = json.load(open(f'{RE}/skill_gems.json'))
name_of = {k: v.get('name') for k, v in base.items()}
out = {'source': 'RePoE PoE2 export ' + open(f'{RE}/../version.txt').read().strip() if os.path.exists(f'{RE}/../version.txt') else 'RePoE PoE2 export', 'gems': {}, 'runes': [], 'uniques': {}}
for gid, g in gems.items():
    bi = g.get('base_item') or {}
    if bi.get('release_state') != 'released': continue
    n = bi.get('display_name')
    if not n or n in out['gems']: continue
    t = {'active': 'a', 'support': 's', 'spirit': 'p'}.get(g['gem_type'], 'a')
    sup = [name_of.get(s) or name_of.get(s.replace('/Gems/', '/Gem/')) for s in (g.get('recommended_supports') or [])]
    sup = [s for s in sup if s][:8]
    out['gems'][n] = [t, g.get('crafting_level') or 0, [x for x in g.get('tags', []) if x not in ('grants_active_skill', 'support', 'repeatable')], sup, g.get('color', '')]

aug = json.load(open(f'{RE2}/augments.json'))
for k, v in aug.items():
    n = name_of.get(k) or (base.get(k) or {}).get('name')
    if not n: continue
    slots = {cat: clean(' / '.join(c.get('stat_text') or [])).replace('\n', ' ') for cat, c in (v.get('categories') or {}).items()}
    if not slots: continue
    out['runes'].append({'n': n, 'lvl': v.get('required_level') or 0, 'kind': clean(v.get('type_name')), 'slots': slots})
out['runes'].sort(key=lambda r: (r['kind'], r['lvl'], r['n']))

uq = json.load(open(f'{RE}/uniques.json'))
for v in uq.values():
    if v.get('is_alternate_art'): continue
    out['uniques'][v['name']] = v.get('item_class', '')
json.dump(out, open('data/extras-data.json', 'w'), separators=(',', ':'))
print(len(out['gems']), 'gems', len(out['runes']), 'runes', len(out['uniques']), 'uniques', os.path.getsize('data/extras-data.json'))
from collections import Counter
print(Counter(r['kind'] for r in out['runes']).most_common(), Counter(v for v in out['uniques'].values()).most_common(12))
print(out['runes'][0], list(out['gems'].items())[5])
