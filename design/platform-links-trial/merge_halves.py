"""Merge the map's halves of a platform into the platform the departure boards name (John, December 5th 2026).

OpenStreetMap often draws one platform as two or three pieces, named "1a", "1b" (Sheffield, Manchester Airport,
Nottingham), "8e" and "8w" (Edinburgh), or joins two in one name ("2/3", "1a/b", "3 and 4"). The boards say
"1", "2" or "3", so the guides and Exits found nothing. This rewrites src/data/exits.json and
src/data/platform-links.json in place:
  - a number with a lower-case letter ("1a", "8w") becomes the number ("1");
  - a joined name becomes each platform ("2/3" -> "2", "3"; "1a/b" -> "1"; "3 and 4" -> "3", "4");
  - upper-case letters ("15A", "9B") are left alone: the boards use them.
Ways from the halves are merged: one per exit, on the level first. Running it twice changes nothing.
Run it after copying a fresh build into src/data/, after apply_links_overrides.py:
  python3 -I merge_halves.py ../../src/data/exits.json ../../src/data/platform-links.json"""
import json, re, sys

def norm(label):
    out = []
    parts = re.split(r'\s*(?:/|\band\b)\s*', str(label).strip())
    base = None
    for part in parts:
        if not part:
            continue
        m = re.fullmatch(r'(\d+)[a-z]*', part)
        if m:
            base = m.group(1)
            out.append(base)
        elif re.fullmatch(r'[a-z]+', part) and base:
            out.append(base)          # "1a/b": the b is 1b
        else:
            out.append(part)          # "15A", "0", anything else as it is
    seen = []
    for o in out:
        if o not in seen:
            seen.append(o)
    return seen or [str(label)]

RANK = {'l': 0}

def merge_ways(lists):
    best = {}
    order = []
    for ways in lists:
        for w in ways:
            i = w[0]
            if i not in best:
                best[i] = w; order.append(i)
            elif RANK.get(w[1], 1) < RANK.get(best[i][1], 1):
                best[i] = w
    return [best[i] for i in order]

def flat(labels):
    out = []
    for l in labels:
        for n in norm(l):
            if n not in out:
                out.append(n)
    return out

def station(e):
    groups = {}
    for k in e['p']:
        for n in norm(k):
            groups.setdefault(n, []).append(k)
    # A way's "down at" platform named the same way; a way that only crossed from one half of the platform to another
    # comes down at the platform itself once they're merged, so it's dropped.
    def tidy(n, ways):
        out = []
        for w in ways:
            down = norm(w[2])[0] if w[2] else None
            if down == n:
                continue
            out.append([w[0], w[1], down])
        return out
    e['p'] = {n: merge_ways([tidy(n, e['p'][k]) for k in ks]) for n, ks in groups.items()}
    for x in e['x']:
        x[1] = flat(x[1])
        if len(x) > 3 and x[3]:
            x[3] = norm(x[3])[0]
    if 'nw' in e:
        e['nw'] = {n: norm(v)[0] for k, v in e['nw'].items() for n in norm(k)}
    if 'dq' in e:
        dq = {}
        for k, v in e['dq'].items():
            for n in norm(k):
                dq.setdefault(n, [])
                dq[n] += [i for i in v if i not in dq[n]]
        e['dq'] = dq
    if 'far' in e:
        far = {}
        for n, ks in groups.items():
            ms = [e['far'].get(k) for k in ks]
            if all(m is not None for m in ms):   # every half far from its way out: the nearest of them
                far[n] = min(ms)
        if far:
            e['far'] = far
        else:
            del e['far']
    for f in ('say', 'here'):
        pass                                    # keyed by exit or by John's own labels: left alone
    return e

def links(st):
    seen = set()
    g2 = []
    for g in st['g']:
        isl2 = []
        for isl in g:
            ps = [p for p in flat(isl) if p not in seen]
            seen.update(ps)
            if ps:
                isl2.append(ps)
        g2.append(isl2)
    st['g'] = g2
    if 'pr' in st:
        st['pr'] = [[flat(f), flat(t), w] for f, t, w in st['pr']]
    return st

def main(exits_path, links_path):
    e = json.load(open(exits_path))
    changed = [k for k, v in e.items() if any(norm(p) != [p] for p in v['p'])]
    for k in changed:
        station(e[k])
    json.dump(e, open(exits_path, 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    l = json.load(open(links_path))
    lchanged = [k for k, v in l.items() if any(norm(p) != [p] for g in v['g'] for isl in g for p in isl)]
    for k in lchanged:
        links(l[k])
    json.dump(l, open(links_path, 'w'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    print('exits:', ' '.join(changed))
    print('links:', ' '.join(lchanged))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
