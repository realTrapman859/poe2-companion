"""Makes data/items-data.json (item classes, base stats, requirements, unique flavour text, picture paths)
from the RePoE PoE2 game data export (github.com/repoe-fork/poe2). Run: python build_items.py <repoe poe2 folder> <out.json>"""
import json, sys, os
root, out = sys.argv[1], sys.argv[2]
L = lambda n: json.load(open(os.path.join(root, 'data', n), encoding='utf8'))
b, u, ic, fl = L('base_items.json'), L('uniques.json'), L('item_classes.json'), L('flavour.json')
EQ = {'Amulet','Belt','Body Armour','Boots','Bow','Buckler','Claw','CrestShield','Crossbow','Dagger','Flail','Focus','Gloves','Helmet','Jewel','LifeFlask','ManaFlask','One Hand Axe','One Hand Mace','One Hand Sword','Quiver','Ring','Sceptre','Spear','Staff','Talisman','Targe','TowerShield','TrapTool','Two Hand Axe','Two Hand Mace','Two Hand Sword','UtilityFlask','Wand','Warstaff','SoulCore'}
GEM = {'Active Skill Gem','Support Skill Gem','Meta Skill Gem'}
NAMES = {'LifeFlask':'Flask','ManaFlask':'Flask','UtilityFlask':'Charm','CrestShield':'Shield','TowerShield':'Shield','Targe':'Shield','Buckler':'Buckler','Boots':'Boots','Gloves':'Gloves','Body Armour':'Body Armour','Warstaff':'Quarterstaff','TrapTool':'Trap','SoulCore':'Soul Core'}
def clsname(c):
    if c in NAMES: return NAMES[c]
    n = (ic.get(c, {}).get('name') or c)
    return n[:-1] if n.endswith('s') else n
files, bases, gems, uniq = set(), {}, {}, {}
for k, v in b.items():
    if v.get('release_state') != 'released': continue
    c = v['item_class']; dds = (v.get('visual_identity') or {}).get('dds_file')
    if not dds: continue
    icon = dds[:-4] + '.webp'
    if c in EQ:
        p = v['properties']; r = v.get('requirements') or {}
        e = {'c': clsname(c), 'i': icon, 'w': v['inventory_width'], 'h': v['inventory_height']}
        pp = {}
        if p.get('physical_damage_max'): pp.update(pmin=p['physical_damage_min'], pmax=p['physical_damage_max'])
        if p.get('critical_strike_chance'): pp['crit'] = p['critical_strike_chance'] / 100
        if p.get('attack_time'): pp['aps'] = round(1000 / p['attack_time'], 3)
        for a, bk in (('armour','ar'),('evasion','ev'),('energy_shield','es'),('block','block'),('life_per_use','life'),('mana_per_use','mana'),('duration','dur'),('charges_max','chg'),('charges_per_use','use')):
            if p.get(a): pp[bk] = p[a]
        if pp: e['p'] = pp
        rq = {k2: r.get(k1) for k1, k2 in (('level','l'),('strength','s'),('dexterity','d'),('intelligence','n')) if r.get(k1)}
        if rq: e['r'] = rq
        if v['name'] not in bases or 'Basetypes' in icon: bases[v['name']] = e
        files.add(icon)
    elif c in GEM:
        gems[v['name']] = icon; files.add(icon)
for k, v in u.items():
    vi = v.get('visual_identity') or {}; dds = vi.get('dds_file')
    if not dds or v.get('is_alternate_art'): continue
    icon = dds[:-4] + '.webp'; files.add(icon)
    e = {'i': icon, 'w': v['inventory_width'], 'h': v['inventory_height']}
    f = fl.get(vi.get('id'))
    if f: e['f'] = f.replace('\r', '')
    uniq.setdefault(v['name'], e)
ver = open(os.path.join(root, 'version.txt')).read().strip() if os.path.exists(os.path.join(root, 'version.txt')) else ''
json.dump({'version': ver, 'bases': bases, 'uniques': uniq, 'gems': gems}, open(out, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
open(out + '.files.txt', 'w').write('\n'.join('data/' + f for f in sorted(files)))
print(len(bases), 'bases', len(gems), 'gems', len(uniq), 'uniques', len(files), 'pictures')
