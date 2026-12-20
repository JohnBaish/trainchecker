import json, math, sys
d=json.load(open(sys.argv[1])); refs=sys.argv[2].split(','); box=[float(v) for v in sys.argv[3].split(',')]
inb=lambda p: box[0]<=p[0]<=box[2] and box[1]<=p[1]<=box[3]
plats=[w for w in d['ways'] if (w['t'].get('railway')=='platform' or w['t'].get('public_transport')=='platform') and w['t'].get('ref') in refs and len(w['p'])>3 and all(inb(v) for v in w['p'])]
rails=[w for w in d['ways'] if w['t'].get('railway') in ('rail','subway')]
def segd(p,a,b):
    ax,ay=a;bx,by=b;px,py=p;dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy
    t=0 if L==0 else max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L))
    q=(ax+t*dx,ay+t*dy);return math.hypot(px-q[0],py-q[1]),q,t
def inside(p,poly):
    x,y=p;c=False
    for (x1,y1),(x2,y2) in zip(poly,poly[1:]+poly[:1]):
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
def pdist(p,poly):
    if inside(p,poly): return 0
    return min(segd(p,a,b)[0] for a,b in zip(poly,poly[1:]+poly[:1]))
deg={}
for r in rails:
    for i,v in enumerate(r['p']):
        k=tuple(v); deg[k]=deg.get(k,0)+(1 if i in (0,len(r['p'])-1) else 2)
out={}
for p in plats:
    poly=p['p']; cx=sum(x for x,y in poly)/len(poly); cy=sum(y for x,y in poly)/len(poly)
    cand=[]
    for r in rails:
        samples=[]
        for a,b in zip(r['p'],r['p'][1:]):
            L=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,int(L/2))
            for i in range(n):
                t=i/n; s=(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
                dd=pdist(s,poly)
                if dd<=7: 
                    dx,dy=b[0]-a[0],b[1]-a[1]
                    if dx<0: dx,dy=-dx,-dy
                    # nearest polygon point direction: use centroid of polygon vertices within 15 m
                    near=[v for v in poly if math.hypot(v[0]-s[0],v[1]-s[1])<20] or poly
                    nx=sum(v[0] for v in near)/len(near); ny=sum(v[1] for v in near)/len(near)
                    cr=dx*(ny-s[1])-dy*(nx-s[0])
                    samples.append((dd,cr))
        if len(samples)*2>=30:
            ds=sorted(s[0] for s in samples); med=ds[len(ds)//2]
            left=sum(1 for s in samples if s[1]>0); right=len(samples)-left
            ends=[tuple(r['p'][0]),tuple(r['p'][-1])]
            cand.append((med,len(samples)*2,left,right,r['id'],r['t'].get('railway:track_ref'),r['t'].get('name'),[e for e in ends if deg.get(e)==1]))
    cand.sort()
    print(p['t']['ref'], 'centre(%d,%d)'%(cx,cy))
    for c in cand[:3]: print('   med %.1f len %dm east-left %d right %d  way %s tr=%s %s bufferends=%s'%c)
