"""Shrinks item pictures to app size and points items-data.json at them.
Run: python shrink_items.py <repoe poe2 folder> <items-data.json from build_items.py> <app folder>"""
from PIL import Image
import json, os, sys, shutil
root, data, app = sys.argv[1:4]
src = os.path.join(root, 'data') + '/'
d = json.load(open(data, encoding='utf8'))
have = {}
for r, _, fs in os.walk(src + 'Art'):
    for f in fs: p = os.path.join(r, f)[len(src):]; have[p.lower()] = p
out = os.path.join(app, 'renderer', 'items') + '/'
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
done, tot = {}, 0
def conv(icon, w, h, cell):
    global tot
    real = have.get(icon.lower())
    if not real: return None
    if real in done: return done[real]
    name = real.replace('Art/2DItems/', '').replace('/', '_')
    try: im = Image.open(src + real).convert('RGBA')
    except Exception: return None
    im.thumbnail((w * cell, h * cell), Image.LANCZOS)
    im.save(out + name, 'WEBP', quality=82, method=6)
    tot += os.path.getsize(out + name); done[real] = name; return name
for group in ('bases', 'uniques'):
    for e in d[group].values():
        n = conv(e['i'], e['w'], e['h'], 56)
        if n: e['i'] = n
        else: e.pop('i', None)
d['gems'] = {k: n for k, i in d['gems'].items() if (n := conv(i, 1, 1, 48))}
json.dump(d, open(os.path.join(app, 'data', 'items-data.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(done), 'pictures', round(tot / 1e6, 1), 'MB', sum('i' in e for e in d['uniques'].values()), 'uniques with pictures', len(d['gems']), 'gems')
