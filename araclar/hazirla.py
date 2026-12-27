import gzip,json,csv,math,re,glob,collections as C
import numpy as np,cv2
from scipy import ndimage as nd
W,S,E,N=28.600,41.012,28.685,41.088
LA,LO=41.050,28.6425; KY=111132.95-559.82*math.cos(2*math.radians(LA)); KX=111412.84*math.cos(math.radians(LA))-93.5*math.cos(3*math.radians(LA))
xy=lambda p:((p[0]-LO)*KX,(LA-p[1])*KY)
x0,z0=xy((W,N)); x1,z1=xy((E,S)); GW,GH=int(x1-x0)+1,int(z1-z0)+1
print('alan m',GW,GH)
def L(t): return [json.loads(l) for l in gzip.open(f'veri/ov_{t}.geojsonl.gz','rt') if l.strip()]
nm=lambda p:(p.get('names')or{}).get('primary')
osm=json.load(gzip.open('veri/osm.json.gz'))['elements']
SH=16
def px(r): return np.round((np.array(r)-(x0,z0))*SH).astype(np.int32)
def fill(img,rings,v): cv2.fillPoly(img,[px(r) for r in rings],v,shift=4)
def area(r): r=np.array(r); x,y=r[:,0],r[:,1]; return .5*(x@np.roll(y,-1)-y@np.roll(x,-1))
inside=lambda x,z:x0<x<x1 and z0<z<z1
# --- binalar
B=[]
for f in L('building'):
    p=f['properties']; g=f['geometry']; cs=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    if p.get('is_underground'): continue
    for c in cs:
        rs=[[xy(q) for q in r[:-1]] for r in c]
        if not inside(*np.mean(rs[0],0)): continue
        B.append(dict(r=rs,cls=p.get('class'),sub=p.get('subtype'),name=nm(p),h=p.get('height'),fl=p.get('num_floors'),src='osm' if p['sources'][0]['dataset']=='OpenStreetMap' else 'ms'))
nov=len(B)
ids=np.zeros((GH,GW),np.int32)
for i,b in enumerate(B): fill(ids,b['r'],i+1)
G=[]
for r in csv.DictReader(open('veri/yukseklik.csv')):
    m=re.match(r'POLYGON \(\((.*?)\)',r['g'])
    if not m or not r['height']: continue
    ring=[xy(tuple(map(float,q.split()))) for q in m.group(1).split(';')][:-1]
    if len(ring)>2 and inside(*np.mean(ring,0)): G.append((ring,float(r['height'])))
acc=np.zeros(nov+1);wt=np.zeros(nov+1); add=0; ST_=[0,0,0,0]
rd=np.zeros((GH,GW),np.uint8)
segs=[s for s in L('segment') if s['properties'].get('subtype')=='road']
for s in segs:
    if s['properties'].get('class') not in('footway','steps','path','cycleway','track') and not s['properties'].get('road_flags'):
        cv2.polylines(rd,[px([xy(q) for q in s['geometry']['coordinates']])],False,1,3,shift=4)
for ring,h in G:
    a=px(ring)//SH; bx0,by0=np.maximum(a.min(0)-1,0); bx1,by1=np.minimum(a.max(0)+2,(GW,GH))
    m=np.zeros((by1-by0,bx1-bx0),np.uint8); cv2.fillPoly(m,[px(ring)-np.array([bx0*SH,by0*SH],np.int32)],1,shift=4); m=m>0
    n=m.sum(); sub=ids[by0:by1,bx0:bx1]; v=sub[m]; hit=v[v>0]
    for k,c in zip(*np.unique(hit[hit<=nov],return_counts=True)): acc[k]+=h*c; wt[k]+=c
    if len(hit)<.08*n: ST_[0]+=1; ST_[1]+=n<22; ST_[2]+=h<=2; ST_[3]+=rd[by0:by1,bx0:bx1][m].sum()>=3
    if len(hit)<.15*n and n>=22 and h>2 and rd[by0:by1,bx0:bx1][m].sum()<max(3,.09*n):
        B.append(dict(r=[ring],cls=None,sub=None,name=None,h=None,fl=None,sat=h,src='gba')); add+=1
        sub[m&(sub==0)]=len(B)
print('GBA toplam',len(G),'eslesmeyen, kucuk, alcak, yolda',ST_);print('overture',nov,'eklenen',add)
# arazi kullanimi
ind=np.zeros((GH,GW),np.uint8); lu=L('land_use')
for f in lu:
    if f['geometry']['type']=='Polygon' and f['properties'].get('class') in('industrial','works','commercial','retail'):
        fill(ind,[[xy(q) for q in f['geometry']['coordinates'][0]]],1)
places=[f for f in L('place') if f['properties']['confidence']>.55]
maj=np.ones((GH,GW),np.uint8)
for s in segs:
    if s['properties'].get('class') in('primary','secondary','tertiary'): cv2.polylines(maj,[px([xy(q) for q in s['geometry']['coordinates']])],False,0,1,shift=4)
dm=cv2.distanceTransform(maj,cv2.DIST_L2,3)
pl=np.ones((GH,GW),np.uint8)
SHOP=('restaurant','store','cafe','bakery','pharmacy','eatery','coffee','market','bank','shop','salon','beauty')
for f in places:
    x,z=xy(f['geometry']['coordinates'])
    if inside(x,z) and any(k in (f['properties'].get('basic_category')or'') for k in SHOP): pl[int(z-z0),int(x-x0)]=0
dp=cv2.distanceTransform(pl,cv2.DIST_L2,3)
wor=[(xy((e.get('lon') or np.mean([q['lon'] for q in e['geometry']]),e.get('lat') or np.mean([q['lat'] for q in e['geometry']]))),e['tags'].get('name')) for e in osm if e.get('tags',{}).get('amenity')=='place_of_worship' and ('lon' in e or 'geometry' in e)]
cen=np.array([np.mean(b['r'][0],0) for b in B])
for i,b in enumerate(B): b['a']=abs(area(b['r'][0]))
for (x,z),n in wor:
    if not inside(x,z): continue
    k=ids[int(z-z0),int(x-x0)]-1
    if k<0:
        d=np.hypot(*(cen-(x,z)).T); k=int(d.argmin()); k=k if d[k]<25 else -1
    if k>=0 and B[k]['a']>90 and not(B[k]['name'] and 'Cami' not in B[k]['name']): B[k]['cls']='mosque'; B[k]['name']=B[k]['name'] or n
hs=np.zeros(len(B)); sr=np.zeros(len(B),int)
for i,b in enumerate(B):
    if b['h']: hs[i]=b['h']
    elif b['fl']: hs[i]=b['fl']*3+.6
    elif b.get('sat'): hs[i]=b['sat'];sr[i]=1
    elif i<nov and wt[i+1]>.25*b['a']: hs[i]=acc[i+1]/wt[i+1];sr[i]=1
    else: sr[i]=2
from scipy.spatial import cKDTree
ok=np.where(sr<2)[0]; T=cKDTree(cen[ok])
for i in np.where(sr==2)[0]:
    d,k=T.query(cen[i],12); k=k[(d<150)]
    hs[i]=np.median(hs[ok[k]]) if len(k)>2 else 7
out=[]; cnt=C.Counter()
for i,b in enumerate(B):
    c=cen[i]; gx,gz=int(c[0]-x0),int(c[1]-z0); a=b['a']; cl=b['cls'];su=b['sub']; h=hs[i]
    if a<6: continue
    if cl=='mosque': t=3; h=max(h,8)
    elif su in('education','civic','medical') or cl in('school','hospital','university','kindergarten'): t=4
    elif su=='industrial' or cl in('industrial','warehouse') or (ind[gz,gx] and su!='residential' and a>150) or (a>900 and h<13 and su!='residential' and cl is None): t=1
    elif su=='commercial' or cl in('hotel','office','supermarket'): t=2
    elif a<45 and h<5 or cl in('garage','roof','shed','service'): t=5
    else: t=0
    if t in(0,2,4): h=max(h,3.2)
    h=max(h,2.4); shop=int(t in(0,2) and h>5 and (dm[gz,gx]<22 or dp[gz,gx]<13)); cnt[(t,sr[i])]+=1
    rs=[]
    for r in b['r']:
        q=cv2.approxPolyDP(np.array(r,np.float32).reshape(-1,1,2),.25,True).reshape(-1,2)
        if len(q)<3 or abs(area(q))<4: continue
        if (area(q)>0)!=(len(rs)==0): q=q[::-1]
        q=np.round(q*10).astype(int); rs.append([*map(int,q[0]),*map(int,np.diff(q,axis=0).ravel())])
    if rs: out.append([t+8*shop,int(round(h*10)),int(sr[i]),b['name'] or 0,*rs])
print(cnt,len(out),'kaynak',C.Counter(o[2] for o in out),'yuk',np.percentile([o[1]/10 for o in out],[5,50,95,99.5]))
dump=lambda p,a:open(p,'w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in a)+'\n]')
dump('site/binalar.json',out)
# --- yollar
CL={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,'living_street':5,'unknown':6,'service':6,'track':7,'pedestrian':8,'footway':9,'steps':9,'path':9,'cycleway':9}
WD=[11.5,10.5,9.5,8.5,8,6.6,4.6,3.6,5,2]
R=[]
for s in segs:
    p=s['properties']; k=CL.get(p.get('class'));
    if k is None: continue
    pts=np.array([xy(q) for q in s['geometry']['coordinates']]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]
    if d[-1]<1: continue
    cuts=[0,1]; br=[];tn=[]
    link=0
    for f in p.get('road_flags') or []:
        bt=f.get('between') or [0,1]
        for v in f['values']:
            if v=='is_link': link=1
            if v=='is_bridge': br.append(bt); cuts+=bt
            if v=='is_tunnel': tn.append(bt); cuts+=bt
    cuts=sorted(set(cuts))
    for a,b in zip(cuts,cuts[1:]):
        m=(a+b)/2
        if any(u<=m<=v for u,v in tn): continue
        fl=int(any(u<=m<=v for u,v in br)); A,Bb=a*d[-1],b*d[-1]
        ss=np.r_[A,d[(d>A+.3)&(d<Bb-.3)],Bb]; q=np.c_[np.interp(ss,d,pts[:,0]),np.interp(ss,d,pts[:,1])]
        # alan disini kes
        ins=[inside(*u) for u in q]; run=[]
        for u,o in list(zip(q,ins))+[(None,False)]:
            if o: run.append(u)
            else:
                if len(run)>1:
                    z=np.round(np.array(run)*10).astype(int)
                    wd=6 if link and k<4 else WD[k]
                    R.append([k,nm(p) or 0,fl,int(wd*10),[*map(int,z[0]),*map(int,np.diff(z,axis=0).ravel())]])
                run=[]
dump('site/yollar.json',R); print('yol',len(R),'isim',len({r[1] for r in R}))
# --- alanlar, noktalar
def clip(r):
    for ax,lim,sg in((0,x0,1),(0,x1,-1),(1,z0,1),(1,z1,-1)):
        o=[]
        for i in range(len(r)):
            a,b=r[i-1],r[i]; ia,ib=(a[ax]-lim)*sg>=0,(b[ax]-lim)*sg>=0
            if ia!=ib: t=(lim-a[ax])/(b[ax]-a[ax]); o.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
            if ib: o.append(b)
        r=o
        if not r: break
    return r
AL={'park':1,'garden':1,'grass':2,'meadow':2,'grassland':2,'farmland':3,'wood':4,'forest':4,'pitch':5,'playground':6,'school':7,'industrial':8,'works':8,'commercial':8,'construction':9,'cemetery':10,'grave_yard':10,'parking':11}
AR=[]
wat=L('water')
for f in lu+L('land')+wat+L('infrastructure'):
    g=f['geometry'];p=f['properties'];c=p.get('class'); k=AL.get(c)
    if f in wat: k=12
    if g['type'] in('LineString',) and k==12:
        pts=[xy(q) for q in g['coordinates']]; pts=[q for q in pts if inside(*q)]
        if len(pts)>1 and c in('stream','canal','river'): AR.append([13,0,[round(v) for q in pts for v in q]])
        continue
    if k is None or g['type'] not in('Polygon','MultiPolygon'): continue
    for po in [g['coordinates']] if g['type']=='Polygon' else g['coordinates']:
        r=clip([xy(q) for q in po[0][:-1]])
        if len(r)>2 and abs(area(r))>25: AR.append([k,nm(p) or 0,[round(v) for q in r for v in q]])
AR.sort(key=lambda a:({8:0,7:1,3:2,2:3,1:4,4:4,10:4}.get(a[0],6)))
dump('site/alanlar.json',AR); print('alan',C.Counter(a[0] for a in AR))
occ=(ids>0)|(rd>0)
PT=[]; cat={'mosque':'cami','muslim':'cami','school':'okul','hospital':'hastane','pharmacy':'eczane','gas_station':'benzin','shopping_mall':'avm','police':'karakol'}
seen=set()
for b in B:
    if b['cls']=='mosque' and b['name']: x,z=np.mean(b['r'][0],0); PT.append([1,round(x),round(z),b['name']]); seen.add(b['name'].lower())
KT={'elementary_school':2,'high_school':2,'middle_school':2,'hospital':3,'pharmacy_and_drug_store':4,'gas_station':5,'shopping_mall':6,'police_station':7,'park':8,'grocery_store':9,'supermarket':9,'convenience_store':9,'bakery':9}
AK={'school':2,'hospital':3,'clinic':3,'pharmacy':4,'fuel':5,'police':7,'marketplace':9,'fire_station':7,'townhall':7}
def addp(k,x,z,n):
    n=n.strip(); key=re.sub(r'\W','',n.lower())
    if not inside(x,z) or len(n)>44: return
    if any(q[0]==k and math.hypot(q[1]-x,q[2]-z)<45 for q in PT[-4000:]) or (key in seen and k!=4 and k!=9): return
    seen.add(key); PT.append([k,round(x),round(z),n])
for e in osm:
    t=e.get('tags',{}); k=AK.get(t.get('amenity')) or (9 if t.get('shop')=='supermarket' else 6 if t.get('shop')=='mall' else 8 if t.get('leisure')=='park' else None)
    if k and t.get('name'):
        if 'lon' in e: q=(e['lon'],e['lat'])
        elif 'geometry' in e: q=(np.mean([v['lon'] for v in e['geometry']]),np.mean([v['lat'] for v in e['geometry']]))
        else: continue
        addp(k,*xy(q),t['name'])
for f in sorted(places,key=lambda f:-f['properties']['confidence']):
    p=f['properties']; k=KT.get(p.get('basic_category'))
    if k and nm(p) and p['confidence']>(.8 if k in(9,3,8,6) else .7): addp(k,*xy(f['geometry']['coordinates']),nm(p))
print('nokta',C.Counter(q[0] for q in PT))
TR=[]
for e in osm:
    if e['type']=='node':
        t=e.get('tags',{}); k=20 if t.get('natural')=='tree' else 21 if t.get('highway')=='traffic_signals' else 22 if t.get('highway')=='bus_stop' else None
        if k:
            x,z=xy((e['lon'],e['lat']))
            if inside(x,z): PT.append([k,round(x,1),round(z,1),t.get('name',0) if k==22 else 0])
print(C.Counter(q[0] for q in PT)); dump('site/noktalar.json',PT)
MH=[]
for f in L('division_area'):
    p=f['properties']; n=nm(p)
    if p['subtype']!='macrohood' or not n or f['geometry']['type']!='Polygon' or 'sokak' in n: continue
    full=[xy(q) for q in f['geometry']['coordinates'][0][:-1]]; r=clip(full)
    if len(r)<3 or abs(area(r))<3e4: continue
    q=cv2.approxPolyDP(np.array(r,np.float32).reshape(-1,1,2),2,True).reshape(-1,2); m=np.zeros((GH//8+1,GW//8+1),np.uint8); cv2.fillPoly(m,[np.int32((q-(x0,z0))/8)],1)
    m=np.pad(m,1); dd=cv2.distanceTransform(m,cv2.DIST_L2,5); j=np.unravel_index(dd.argmax(),dd.shape)
    MH.append([n.replace(' Mahallesi',''),int((j[1]-1)*8+x0),int((j[0]-1)*8+z0),round(abs(area(r))/abs(area(full)),2),[round(float(v)) for u in q for v in u]])
print([(m[0],m[3]) for m in MH]); dump('site/mahalleler.json',MH)
# --- arazi
z=14;fs={tuple(map(int,re.findall(r'(\d+)_(\d+)_(\d+)',f)[0][1:])):f for f in glob.glob('veri/arazi/*.png')}
X0=min(k[0] for k in fs);Y0=min(k[1] for k in fs);X1=max(k[0] for k in fs);Y1=max(k[1] for k in fs)
M=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),np.float32)
for (a,b),f in fs.items():
    im=cv2.imread(f)[:,:,::-1].astype(np.float32); M[(b-Y0)*256:(b-Y0+1)*256,(a-X0)*256:(a-X0+1)*256]=im[...,0]*256+im[...,1]+im[...,2]/256-32768
M=nd.gaussian_filter(nd.median_filter(M,7),3.5)
st=24; nx=int((x1-x0)/st)+2; nz=int((z1-z0)/st)+2
gx=x0+np.arange(nx)*st; gz=z0+np.arange(nz)*st; lon=gx/KX+LO; lat=LA-gz/KY
cx=((lon+180)/360*2**z-X0)*256-.5; cy=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*2**z-Y0)*256-.5
H=nd.map_coordinates(M,np.meshgrid(cy,cx,indexing='ij'),order=1)
print('yukseklik',H.min(),H.max(),nx,nz)
flat=np.round(H*10).astype(int)
dump('site/arazi.json',[[round(x0,1),round(z0,1),st,nx,nz,round(x1-x0),round(z1-z0)]]+[[int(v) for v in r] for r in flat])
