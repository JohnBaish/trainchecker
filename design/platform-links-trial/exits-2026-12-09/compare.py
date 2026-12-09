import json,glob,re
import pandas as pd
S='<scratch>/'
v=pd.read_excel(S+'orr/t1410.xlsx',sheet_name='1410_Entries_Exits_Interchanges',header=3)
use={}
for _,r in v.iterrows():
    t=r.iloc[14]; n=r.iloc[4]
    if isinstance(t,str):
        try: use[t.strip()]=int(n)
        except: pass
names=dict(json.load(open('/home/user/trainchecker/src/data/stations.json')))
T=json.load(open('/home/user/trainchecker/src/data/exits.json'))
R={}
for f in sorted(glob.glob(S+'nr/mid/out/read-*.json')):
    for k,x in json.load(open(f)).items():
        if not k.startswith('_'): R[k]=x
def base(p): 
    p=str(p).strip(); m=re.match(r'(\d+)',p); return m.group(1) if m else p.upper()
rows=[]
for c,x in R.items():
    ex=x.get('exits') or []
    mapby=set(); offplat=[]
    for e in ex:
        b=[base(p) for p in (e.get('by') or [])]
        mapby|=set(b)
        if not b: offplat.append(e.get('name') or 'unnamed')
    t=T.get(c)
    if t is None:
        kind='none'; tby=set()
    else:
        tby=set()
        for pl,rs in t['p'].items():
            for r in rs:
                if r[1]=='l': tby.add(base(pl))
        kind=t.get('k')
    missing=sorted(mapby-tby,key=lambda s:(len(s),s)); extra=sorted(tby-mapby,key=lambda s:(len(s),s))
    if not ex: status='nomap'
    elif t is None: status='notable'
    elif missing or extra: status='differ'
    else: status='same'
    rows.append(dict(c=c,name=names.get(c,c),use=use.get(c,0),status=status,missing=missing,extra=extra,
        mapex=[(e.get('name') or 'unnamed',[base(p) for p in (e.get('by') or [])]) for e in ex],
        tex=[(e[0],e[1]) for e in (t['x'] if t else [])],unsure=x.get('unsure',''),files=x.get('map_files',[])))
rows.sort(key=lambda r:-r['use'])
json.dump(rows,open(S+'cmp/rows.json','w'),indent=0)
from collections import Counter
print(len(rows),Counter(r['status'] for r in rows))
print(sum(1 for r in rows if r['missing']),'with map exit by a platform the page lacks;',sum(1 for r in rows if r['extra']),'page exit by a platform the map lacks')
