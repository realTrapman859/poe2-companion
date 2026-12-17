"""Builds data/world-data.json: campaign act maps (zones, links, level, town/waypoint, subtitle, bosses, monsters).
Zones and links from the RePoE PoE2 export (world_areas.json); subtitles, bosses and monsters from
Path of Building PoE2 (src/Data/WorldAreas.lua). Layout is worked out here (it is not in the game files).
Run: python build_world.py <repoe world_areas.json> <PoB WorldAreas.lua> <out.json>"""
import json, re, sys, math, random
wa_path, pob_path, out = sys.argv[1:4]
W = json.load(open(wa_path))
pob = {}
src = open(pob_path, encoding='utf-8').read()
for m in re.finditer(r'worldAreas\["([^"]+)"\] = \{(.*?)\n\}', src, re.S):
    body = m.group(2)
    def lst(key):
        mm = re.search(key + r' = \{(.*?)\}', body, re.S)
        return re.findall(r'"([^"]*)"', mm.group(1)) if mm else []
    d = re.search(r'description = "([^"]*)"', body)
    pob[m.group(1)] = {'desc': d.group(1) if d else '', 'bosses': lst('bossVarieties'), 'monsters': lst('monsterVarieties')}
SKIP = re.compile(r'WorldMap|DNT|login|_ship$', re.I)
acts = {}
for k, v in W.items():
    a = v.get('act')
    if a not in (1, 2, 3, 4, 5, 6) or SKIP.search(k) or SKIP.search(v['name']) or v['name'] in ('NULL', ''): continue
    if not (re.match(r'^G\d', k) or k.startswith('ExpeditionSubArea') or k.startswith('Abyss_')): continue
    acts.setdefault(a, {})[k] = v
data = {'source': 'Zones: game data (RePoE 1.0.0.4.3). Subtitles, bosses, monsters: Path of Building PoE2.', 'acts': []}
for a in sorted(acts):
    Z = acts[a]
    # merge duplicate ids with the same name (G2_3/G2_3a/G2_3s, G4_8a/b…) into one zone
    canon = {}
    for k, v in sorted(Z.items()):
        key = v['name']
        canon.setdefault(key, k)
    idmap = {k: canon[v['name']] for k, v in Z.items()}
    zones = {}
    for k, v in Z.items():
        c = idmap[k]
        z = zones.setdefault(c, {'id': c, 'name': v['name'], 'level': v['area_level'], 'town': v['is_town'], 'wp': v['has_waypoint'], 'links': set()})
        z['wp'] = z['wp'] or v['has_waypoint']
        for t in v['connections']:
            if t in idmap and idmap[t] != c: z['links'].add(idmap[t])
        p = pob.get(k) or pob.get(c) or {}
        if p and not z.get('desc'): z.update({'desc': p['desc'], 'bosses': p['bosses'], 'monsters': p['monsters'][:8]})
    for z in zones.values():
        for t in list(z['links']): zones[t]['links'].add(z['id'])
    # layout: start at the lowest level zone, spread by graph distance, then relax with springs
    ids = sorted(zones, key=lambda i: (zones[i]['level'], i))
    start = min((i for i in ids if not zones[i]['town']), key=lambda i: zones[i]['level'])
    depth = {start: 0}; q = [start]
    while q:
        cur = q.pop(0)
        for t in sorted(zones[cur]['links']):
            if t not in depth: depth[t] = depth[cur] + 1; q.append(t)
    for i in ids: depth.setdefault(i, max(depth.values()) + 1)
    rnd = random.Random(a * 97)
    cols = {}
    for i in ids: cols.setdefault(depth[i], []).append(i)
    maxd = max(cols)
    P = {}
    for d0, members in cols.items():
        for j, i in enumerate(members):
            P[i] = [80 + 840 * d0 / max(1, maxd), 300 + (j - (len(members) - 1) / 2) * 120 + rnd.uniform(-25, 25)]
    for _ in range(400):
        F = {i: [0.0, 0.0] for i in ids}
        for i in ids:
            for j in ids:
                if i >= j: continue
                dx, dy = P[i][0] - P[j][0], P[i][1] - P[j][1]; d2 = dx * dx + dy * dy + 0.01; d = math.sqrt(d2)
                f = 9000 / d2
                F[i][0] += f * dx / d; F[i][1] += f * dy / d; F[j][0] -= f * dx / d; F[j][1] -= f * dy / d
            for t in zones[i]['links']:
                dx, dy = P[t][0] - P[i][0], P[t][1] - P[i][1]; d = math.hypot(dx, dy) + 0.01
                f = (d - 110) * 0.04
                F[i][0] += f * dx / d; F[i][1] += f * dy / d
        for i in ids:
            P[i][0] += max(-8, min(8, F[i][0])); P[i][1] += max(-8, min(8, F[i][1]))
            P[i][0] = min(940, max(60, P[i][0])); P[i][1] = min(560, max(40, P[i][1]))
    xs = [P[i][0] for i in ids]; ys = [P[i][1] for i in ids]
    sx = 880 / max(1, max(xs) - min(xs)); sy = 480 / max(1, max(ys) - min(ys)); s = min(sx, sy, 1.6)
    ox = 500 - (max(xs) + min(xs)) / 2 * s; oy = 300 - (max(ys) + min(ys)) / 2 * s
    out_z = []
    for i in ids:
        z = zones[i]; z['x'] = round(P[i][0] * s + ox); z['y'] = round(P[i][1] * s + oy); z['links'] = sorted(z['links'])
        out_z.append(z)
    data['acts'].append({'act': a, 'zones': out_z})
    print('act', a, len(out_z), 'zones')
json.dump(data, open(out, 'w'), indent=0)
