import osmium, json, sys
pbf, out, lat0, lon0, r = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
import math
kx = 111320*math.cos(math.radians(lat0)); ky = 110540
def xy(lon, lat): return ((lon-lon0)*kx, (lat-lat0)*ky)
ways=[]; rels=[]
class H(osmium.SimpleHandler):
    def way(self, w):
        t = dict(w.tags)
        if not (t.get('railway') in ('rail','platform','platform_edge','subway','light_rail','buffer_stop') or t.get('public_transport')=='platform'): return
        try: pts=[xy(n.lon,n.lat) for n in w.nodes]
        except Exception: return
        if not any(abs(x)<r and abs(y)<r for x,y in pts): return
        ways.append({'id':w.id,'t':t,'p':[[round(x,1),round(y,1)] for x,y in pts]})
    def relation(self, rel):
        t=dict(rel.tags)
        if t.get('railway')=='platform' or t.get('public_transport')=='platform':
            rels.append({'id':rel.id,'t':t,'m':[m.ref for m in rel.members if m.type=='w']})
H().apply_file(pbf, locations=True)
json.dump({'ways':ways,'rels':rels,'k':[kx,ky]}, open(out,'w'))
print(len(ways), len(rels))
