"""The mid-sized stations' strict readings (December 13th 2026) into the build's input.

  python3 -I to_strict.py <folder of strict-*.json> ../exits-2026-11-22

Writes maps-strict-mid.json (the build reads every maps-strict-*.json there) and adds each station's
"updown" (which way a 'u' route goes) to u-directions.json. Stations marked "skip" are left out, so
they keep their map-data answers. A station already in another maps-strict file stops the script.
"""
import sys, json, glob, os

src, dst = sys.argv[1], sys.argv[2]
# Names the readers wrote that read oddly in a sentence ("the North Entrance exit"), tidied by Claude
# (John asked Claude to use its own judgement on these stations, December 13th 2026).
RENAME = {
    'COL': {'North Entrance': 'the north exit', 'South Entrance': 'the south exit'},
    'BFR': {'the north entrance': 'the north exit', 'the south side': 'the Bankside exit'},
    'SOO': {'the night entrance': 'the night exit'},
    'TWI': {'Night Gate': 'the night gate'},
    'COV': {'the buses': 'the bus stops'},
}
new = {}
for f in sorted(glob.glob(os.path.join(src, 'strict-*.json'))):
    new.update(json.load(open(f)))
have = {}
for f in glob.glob(os.path.join(dst, 'maps-strict-*.json')):
    if not f.endswith('maps-strict-mid.json'):
        have.update(json.load(open(f)))
clash = sorted(set(new) & set(have))
if clash:
    sys.exit(f'already read from a station map: {clash}')
# Use a station's map reading only where it loses nothing the page already says well (Claude's judgement,
# December 13th 2026): a friendly name ("the town centre exit", from name_exits.py) is carried across to
# the map's exit on the same street, and a station is left as it is (its map-data answers) when the reading
# would still lose one, or leaves an exit unnamed. Oxford kept too: John confirmed it, and its map looks
# older than the Roger Dudman Way exit.
osm = json.load(open(os.path.join(dst, 'exits.json')))
near = json.load(open(os.path.join(dst, 'exit-names.json')))
HOLD = {'OXF', 'MAI', 'EAL', 'THE'}   # Maidenhead's reading misses King Street; Ealing's says footbridge; Theale's comes down by a platform 3 it doesn't have
held = {}
keep, ud = {}, {}
for c, v in sorted(new.items()):
    if v.get('skip'):
        continue
    for x in v.get('exits', []):
        x['name'] = RENAME.get(c, {}).get(x['name'], x['name'])
        if x['name'] and x['name'].startswith('The '):
            x['name'] = 'the ' + x['name'][4:]      # "to the Quadrant", never "the The Quadrant exit"
    lost = []
    for i, friendly in near.get(c, {}).items():
        streets = osm.get(c, {}).get('exits', [])[int(i)].get('street') or []
        hit = [x for x in v['exits'] if x['name'] in streets]
        if hit:
            hit[0]['name'] = friendly
        else:
            lost.append(friendly)
    why = ('John' if c in HOLD else 'an unnamed exit' if any(not x['name'] for x in v['exits'])
           else 'would lose ' + ', '.join(lost) if lost else None)
    if why:
        held[c] = why
        continue
    if v.get('updown'):
        ud[c] = v['updown']
    keep[c] = {k: v[k] for k in ('exits', 'platforms', 'kind', 'note', 'hours') if k in v}
json.dump(keep, open(os.path.join(dst, 'maps-strict-mid.json'), 'w'), indent=1, ensure_ascii=False)
uf = os.path.join(dst, 'u-directions.json')
u = json.load(open(uf))
for c, d in ud.items():
    u.setdefault(c, {}).update(d)
# One line per station, as the file was written by hand.
lines = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in u.items()]
open(uf, 'w').write('{\n' + ',\n'.join(lines) + '\n}\n')
json.dump(held, open(os.path.join(src, 'held.json'), 'w'), indent=1)
print(f'{len(held)} held back; {len(keep)} stations written, {len(new) - len(keep) - len(held)} skipped, {len(ud)} with up or down', file=sys.stderr)
