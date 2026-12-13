"""The mid-sized stations' strict readings (December 13th 2026) into the build's input.

  python3 -I to_strict.py <folder of strict-*.json> ../exits-2026-11-22

Writes maps-strict-mid.json (the build reads every maps-strict-*.json there) and adds each station's
"updown" (which way a 'u' route goes) to u-directions.json. Stations marked "skip" are left out, so
they keep their map-data answers. A station already in another maps-strict file stops the script.
"""
import sys, json, glob, os

src, dst = sys.argv[1], sys.argv[2]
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
keep, ud = {}, {}
for c, v in sorted(new.items()):
    if v.get('skip'):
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
print(f'{len(keep)} stations written, {len(new) - len(keep)} skipped, {len(ud)} with up or down', file=sys.stderr)
