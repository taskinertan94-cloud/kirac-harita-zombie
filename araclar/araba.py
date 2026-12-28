import subprocess,numpy as np,cv2,json,wave
from scipy.signal import butter,sosfiltfilt
np.seterr(all='ignore')
def rd(f,sr=32000): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
SR=32000
def freq(x):
    env=sosfiltfilt(butter(3,[20,130],'band',fs=SR,output='sos'),x); env=env[::16]; s=SR/16; a=np.correlate(env,env,'full')[len(env)-1:]; a/=a[0]+1e-9
    lo,hi=int(s/120),int(s/20); k=lo+a[lo:hi].argmax(); return s/k,a[k]

from scipy.ndimage import median_filter,gaussian_filter1d
def duzle(x,lo,hi,tgt):
    """kaydın perdesini sabitler: ölçülen ateşleme frekansına göre yeniden örnekler"""
    env=sosfiltfilt(butter(3,[20,130],'band',fs=SR,output='sos'),x)[::16]; s=SR/16; w=int(.14*s); hp=int(.01*s); F=[]
    for k in range(0,len(env)-2*w,hp):
        q=env[k:k+2*w]*np.hanning(2*w); a=np.correlate(q,q,'full')[2*w-1:]; L=np.arange(len(a)); a=a/(1-L/(2*w)+.02); l0,l1=int(s/hi),int(s/lo)+1; F.append(s/(l0+a[l0:l1].argmax()))
    F=gaussian_filter1d(median_filter(np.array(F),15),4); t=(np.arange(len(F))*hp+w)/s*SR
    n=np.arange(len(x)); r=tgt/np.interp(n,t,F); y=np.cumsum(1/r*0+np.interp(n,t,F)/tgt)   # cikis zamani
    return np.interp(np.arange(0,int(y[-1])),y,x),F
def dongu(x,sn,cf,f=None):
    n=int(sn*SR);c=int(cf*SR)
    if f:  # ek yerinde ateslemeler ust uste gelsin
        b=max(range(n-int(SR/f),n+int(SR/f),8),key=lambda k:np.dot(x[k:k+c],x[:c])/np.sqrt((x[k:k+c]**2).sum()+1e-9)); n=b
    y=x[:n].copy(); g=np.linspace(0,1,c); a,b=np.sqrt(g),np.sqrt(1-g); y[:c]=x[:c]*a+x[n:n+c]*b; return y
def esitle(x,h):  # ses duzeyi dalgalanmasini azaltir
    e=np.sqrt(gaussian_filter1d(x**2,SR*.12)); return x/(e+.02)*h
def yaz(ad,x,tepe=.85):
    x=x/np.abs(x).max()*tepe; w=wave.open(f'site/araba/{ad}.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close(); print(ad,round(len(x)/SR,2),'sn')
if __name__=='__main__':
    a,b,c=rd('ses/1145.mp3'),rd('ses/1146.mp3'),rd('ses/1147.mp3')
    yaz('rolanti',dongu(esitle(a[int(6*SR):int(14*SR)],.2),5,.3,28.5))
    y,F=duzle(b[int(10.5*SR):int(14.7*SR)],36,66,50); print('orta',F.min(),F.max(),len(y)/SR); yaz('orta',dongu(esitle(y,.2)[int(.1*SR):],3,.3,50))
    y,F=duzle(c[int(2.9*SR):int(10.9*SR)],68,112,88); print('yuksek',F.min(),F.max(),len(y)/SR); yaz('yuksek',dongu(esitle(y,.2)[int(.1*SR):],5,.4,88))
    f=lambda x,i,o:x*np.minimum(1,np.minimum(np.arange(len(x))/(i*SR),(len(x)-np.arange(len(x)))/(o*SR)))
    yaz('calis',f(a[:int(2.0*SR)],.01,.6)); yaz('dur',f(a[int(33.9*SR):],.15,.05))
    q=rd('ses/2368.mp3'); yaz('fren',dongu(esitle(q[int(.2*SR):int(2.0*SR)],.2),1.35,.3))
    q=rd('ses/2371.mp3'); yaz('fren2',f(q[int(4.55*SR):int(6.5*SR)],.02,.3),.8)
    # model: govde + 4 teker, sıkıştırılmış ikili dosya
    m=np.load('/tmp/car/m.npz'); P,N,U,I=m['P'],m['N'],m['U'],m['I']
    c=P[I].mean(1); wh=[]
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _,w=np.unique(np.round(P,5),axis=0,return_inverse=True); W=w.ravel()[I]; n=W.max()+1
    k,l=connected_components(coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),(n,n)),False); L=l[W[:,0]]
    out=[]; bl=b''
    for q in np.argsort(-np.bincount(L)):
        t=I[L==q]; v,inv=np.unique(t.ravel(),return_inverse=True); p=P[v]; o=np.zeros(3) if len(out)==0 else (p.min(0)+p.max(0))/2; g=(p-o)*32000/.5
        e=dict(o=o.tolist(),v=len(v),i=len(inv)); 
        for ad,arr in(('p',np.round(g).astype('<i2')),('n',np.round(N[v]*32767).astype('<i2')),('u',np.round(np.clip(U[v],0,1)*65535).astype('<u2')),('x',inv.astype('<u2'))):
            e[ad]=len(bl); b2=arr.tobytes(); bl+=b2+b'\0'*(-len(b2)%4)
        out.append(e); print(o.round(3),len(v),len(t))
    q=np.round(P/.022).astype(int); _,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); t=inv[I]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; t=np.unique(np.sort(t,1),axis=0)
    c=np.array([P[inv==k].mean(0) for k in range(len(ix))]); e=dict(o=[0,0,0],v=len(c),i=t.size,golge=1); e['p']=len(bl); b2=np.round(c*64000).astype('<i2').tobytes(); bl+=b2+b'\0'*(-len(b2)%4); e['x']=len(bl); b2=t.astype('<u2').tobytes(); bl+=b2+b'\0'*(-len(b2)%4); out.append(e); print('golge ucgen',len(t))
    h=json.dumps(out).encode(); h+=b' '*(-len(h)%4); open('site/araba/araba.bin','wb').write(np.uint32(len(h)).tobytes()+h+bl)
    for k,ad,s,q in((0,'renk',2048,88),(1,'metal',1024,82),(2,'yuzey',1024,88)): cv2.imwrite(f'site/araba/{ad}.jpg',cv2.resize(cv2.imread(f'/tmp/car/t{k}.png'),(s,s),interpolation=cv2.INTER_AREA),[1,q])
