import json, math, sys
d = json.load(open('tree.json'))
C = d['constants']; R = C['orbitRadii']; ANG = C['orbitAnglesByOrbit']
groups = d['groups']; nodes = d['nodes']
sprite = d['spriteCoords']['skills.webp']
icon_idx, icons = {}, []
def icon_of(path):
    if path not in sprite: return -1
    if path not in icon_idx:
        icon_idx[path] = len(icons); s = sprite[path]; icons.append([s['x'], s['y'], s['w'], s['h']])
    return icon_idx[path]
pos = {}
for k, n in nodes.items():
    g = groups[n['group'] - 1]
    o, oi = n['orbit'], n['orbitIndex']
    a = ANG[o][oi] if o < len(ANG) and oi < len(ANG[o]) else 0
    r = R[o]
    pos[k] = (g['x'] + r * math.sin(a), g['y'] - r * math.cos(a), n['group'], o)
def ntype(n):
    if n.get('classesStart'): return 4
    if n.get('isAscendancyStart'): return 5
    if n.get('isKeystone'): return 2
    if n.get('isJewelSocket'): return 3
    if n.get('isNotable'): return 1
    if n.get('isAttribute'): return 6
    return 0
out_nodes = {}
skip = set(k for k, n in nodes.items() if n.get('isOnlyImage'))
for k, n in nodes.items():
    if k in skip: continue
    x, y, _, _ = pos[k]
    stats = n.get('stats') or []
    if n.get('isAttribute') and n.get('options'):
        stats = ['Choose one: ' + ', '.join(o['name'] for o in n['options'])]
    out_nodes[k] = [round(x), round(y), ntype(n), n['name'], '\n'.join(stats), icon_of(n['icon']), n.get('ascendancyName') or '']
edges, seen = [], set()
for k, n in nodes.items():
    if k in skip: continue
    for c in n['connections']:
        b = str(c['id'])
        if b not in out_nodes or b == k: continue
        key = tuple(sorted((k, b)))
        if key in seen: continue
        seen.add(key)
        na, nb = nodes[k], nodes[b]
        if bool(na.get('ascendancyName')) != bool(nb.get('ascendancyName')): continue
        if na.get('classesStart') and nb.get('isAscendancyStart'): continue
        ax, ay, ag, ao = pos[k]; bx, by, bg, bo = pos[b]
        e = [int(k), int(b)]
        if ag == bg and ao == bo and ao > 0:
            g = groups[ag - 1]; e += [round(g['x']), round(g['y']), R[ao]]
        elif c['orbit'] and abs(c['orbit']) < len(R):
            rr = R[abs(c['orbit'])]; dx, dy = bx - ax, by - ay; dd = math.hypot(dx, dy)
            if rr * 2 > dd and dd > 0:
                h = math.sqrt(rr * rr - (dd / 2) ** 2); mx, my = (ax + bx) / 2, (ay + by) / 2
                s = 1 if c['orbit'] > 0 else -1
                e += [round(mx - s * dy / dd * h), round(my + s * dx / dd * h), rr]
        edges.append(e)
classes = []
for c in d['classes']:
    start = next(k for k, n in nodes.items() if n.get('classesStart') and c['name'] in n['classesStart'])
    asc = []
    for a in c['ascendancies']:
        st = next((k for k, n in nodes.items() if n.get('isAscendancyStart') and n.get('ascendancyName') == a['name']), None)
        asc.append({'name': a['name'], 'start': int(st) if st else None})
    classes.append({'name': c['name'], 'start': int(start), 'asc': asc})
data = {'version': '1.0', 'source': 'Path of Building (PoE2) tree data, from GGG passive tree export', 'bounds': [d['min_x'], d['min_y'], d['max_x'], d['max_y']],
        'classes': classes, 'nodes': out_nodes, 'edges': edges, 'icons': icons}
json.dump(data, open(sys.argv[1], 'w'), separators=(',', ':'))
print(len(out_nodes), 'nodes', len(edges), 'edges', len(icons), 'icons')
