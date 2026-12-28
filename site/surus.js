// Araba sürme: model, fizik, çarpışma, takip kamerası, ses. İlk "Araba sür"de yüklenir.
import * as T from './three.js';
import{yukleArac,TIP}from'./araclar.js';
const {min,max,abs,sin,cos,PI,hypot,sign,floor,round}=Math, clamp=(v,a,b)=>v<a?a:v>b?b:v, sar=a=>a-2*PI*round(a/(2*PI));
const DV=[7.5,13.5,20,27,38];
export async function kur({S,R,GY,hb,bIz,bk,icinde,enYakinYol,zeminY,binaAt,sinir,durum}){
const al=async u=>{const r=await fetch('araba/'+u);if(!r.ok)throw Error(u);return r.arrayBuffer()};
const tl=new T.TextureLoader, dk=(u,s)=>new Promise((o,h)=>tl.load('araba/'+u,t=>{t.flipY=false;if(s)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;o(t)},0,()=>h(Error(u))));
const GR=await yukleArac(R,al,dk);
let O=null,t=TIP.doblo;const A={set visible(v){O.g.visible=v}};
function giydir(tip,o){const v=O?O.g.visible:false;if(O)O.sil();O=GR.kur(tip,o);t=O.t;S.add(O.g);O.g.visible=v;a.bozuk=0}
// lastik izleri
const IZ=500,iz=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#0a0a0b',transparent:true,opacity:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-40}),IZ);iz.count=0;iz.frustumCulled=false;iz.renderOrder=3;S.add(iz);let izi=0;const izs=[null,null],M=new T.Matrix4,Qt=new T.Quaternion,E=new T.Euler,V=new T.Vector3,V2=new T.Vector3;

// ---- durum
const a={sy:0,yat:0,x:0,z:0,y:0,a:0,v:0,st:0,ya:0,pt:0,rl:0,sp:0,sr:0,ks:0,vt:1,f:28.5,bos:0,tk:0,kay:0,guc:1,tavan:0,bosDepo:false},g={gaz:0,fren:0,sol:0,sag:0};
const K={a:0,ox:0,oy:0,t:9,d:7,ic:false,h:0};
function duvar(){let cp=0;const YR=t.R;for(let tur=0;tur<3;tur++){let d=false;for(const u of t.on){const fx=-sin(a.a),fz=-cos(a.a),X=a.x+fx*u,Z=a.z+fz*u,gr=new Set;for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]])for(const b of bIz.get(bk(X+i,Z+j))||[])gr.add(b);
for(const b of gr){if(X<b.ax-YR||X>b.bx+YR||Z<b.az-YR||Z>b.bz+YR||a.y>b.ust-.6)continue;const r=b.r[0],n=r.length;let bd=1e9,px=0,pz=0;for(let i=0;i<n;i+=2){const x=r[i],z=r[i+1],ex=r[(i+2)%n]-x,ez=r[(i+3)%n]-z,w=clamp(((X-x)*ex+(Z-z)*ez)/(ex*ex+ez*ez||1),0,1),qx=x+ex*w,qz=z+ez*w,q=hypot(X-qx,Z-qz);if(q<bd){bd=q;px=qx;pz=qz}}
const ig=icinde(r,X,Z);if(!ig&&bd>=YR)continue;if(ig&&bd>4)continue;let nx=(X-px)/(bd||1),nz=(Z-pz)/(bd||1);if(ig){nx=-nx;nz=-nz}const dp=ig?bd+YR:YR-bd;a.x+=nx*dp;a.z+=nz*dp;a.a+=clamp((fz*u*nx-fx*u*nz)*dp/(u*u+1.6),-.06,.06);d=true;
const k=(fx*nx+fz*nz)*sign(a.v);if(k<0){cp=max(cp,-k*abs(a.v));a.v*=1-k*k*.92}}}if(!d)break}return cp}
function adim(dt){const yn=g.sol-g.sag,v=a.v,av=abs(v);
let iv=0;if(g.gaz)iv=v<-.3?9:t.iv*a.guc*(1-(v/(a.bosDepo?5.5:t.tv+a.tavan))**2)*(a.ks>0?.25:1);if(g.fren)iv=v>.35?-t.fr:v>-6?-3.2:0;iv-=(g.gaz||g.fren?.1:.9)*clamp(v,-1,1)+v*av*.0016;iv+=sin(a.pt)*-3.2*(av>.6||g.gaz||g.fren?1:0);
let nv=v+iv*dt;if(!g.gaz&&!g.fren&&av<.25)nv=0;a.v=nv;
const mx=t.donus/(1+(av/8.5)**1.7)+.018;a.st+=clamp(yn*mx-a.st,-dt*(yn?1.9:3),dt*(yn?1.9:3));const w=a.v*Math.tan(a.st)/t.din;a.a+=w*dt;
// direksiyon boşken arabayı yolun yönüne ve şeridine nazikçe oturtur
if(yn)a.bos=0;else a.bos+=dt;if(a.bos>.18&&av>1.5){const y=enYakinYol(a.x,a.z,q=>q.k<8,12);if(y&&y.d<y.y.w/2+2){let e=sar(y.a+PI-a.a);if(abs(e)>PI/2)e=sar(e+PI);if(abs(e)<.55){const yo=a.a+e,sx=cos(yo),sz=-sin(yo),yan=(a.x-y.x)*sx+(a.z-y.z)*sz,hd=y.y.w>6.2?min(y.y.w*.25,2.6):0,h2=clamp((yan-hd*sign(a.v))*.055*sign(a.v),-.2,.2);a.a+=clamp(e+h2,-.5,.5)*min(1,dt*(y.y.w<6?2.4:1.7))}}}
a.x-=sin(a.a)*a.v*dt;a.z-=cos(a.a)*a.v*dt;const sx=a.x,sz=a.z;a.x=clamp(a.x,sinir[0]+25,sinir[2]-25);a.z=clamp(a.z,sinir[1]+25,sinir[3]-25);if(sx!=a.x||sz!=a.z)a.v*=.9;
const c=max(duvar(),D.trafik?D.trafik(a,t):0);if(c>2.2){carpma(c);D.carpinca&&D.carpinca(c)}
// takılırsa kendiliğinden yola döner
a.tk=(g.gaz||g.fren)&&abs(a.v)<.35?a.tk+dt:0;if(a.tk>2.2)yola();
const ly=abs(w*a.v);a.kay=max(g.fren&&a.v>4.5?clamp((a.v-3)/9,.35,1):0,ly>6.2?clamp((ly-6)/4,0,.8):0);
a.ks-=dt;if(a.v>.5){let k=a.vt;if(k<5&&a.v>DV[k-1]*(g.gaz?.97:.8))k++;else if(k>1&&a.v<DV[k-2]*(g.gaz?.68:.6))k--;if(k!=a.vt){if(k>a.vt)a.ks=.28;a.vt=k}}else a.vt=1;
const hf=abs(a.v)<.6?28.5+g.gaz*22:clamp(31+abs(a.v)/(a.v<0?6.5:DV[a.vt-1])*78,28.5,116);a.f+=(hf-a.f)*min(1,dt*(a.ks>0?9:6.5));
a.sp+=a.v*dt/(t.tr||.0655*t.boy);const gp=clamp(-iv*.0042,-.035,.045),gr=clamp(w*a.v*.007,-.05,.05);a.sy=(a.sy||0)+(gp-(a.sy||0))*min(1,dt*6);a.sr+=(gr-a.sr)*min(1,dt*6);const yt=t.yatar?clamp(Math.atan(w*a.v/9.8)*.95,-.75,.75):0;a.yat=(a.yat||0)+(yt-(a.yat||0))*min(1,dt*7)}
function golge(o){o.g.updateMatrixWorld();const L=V.copy(GY).transformDirection(M.copy(o.ic.matrixWorld).invert());o.gg.matrix.set(1,-L.x/L.y,0,0, 0,0,0,.026/o.t.boy, 0,-L.z/L.y,1,0, 0,0,0,1)}
function oturt(dt){const fx=-sin(a.a),fz=-cos(a.a),h=(u,s)=>zeminY(a.x+fx*u-fz*s,a.z+fz*u+fx*s,a.y),o1=h(t.f,-t.iz),o2=h(t.f,t.iz),r1=h(t.r,-t.iz),r2=h(t.r,t.iz),k=dt?min(1,dt*14):1,y=(o1+o2+r1+r2)/4;a.y+=(y-a.y)*k;a.pt+=(Math.atan2((o1+o2-r1-r2)/2,t.f-t.r)-a.pt)*k;a.rl+=((t.yatar?0:Math.atan2((o1+r1-o2-r2)/2,t.iz*2))-a.rl)*k;
O.g.position.set(a.x,a.y-.02,a.z);O.g.rotation.set(a.pt,a.a,-a.rl);O.gv.rotation.set(-a.sr-(a.yat||0),0,-(a.sy||0));O.gv.position.set(0,0,0);for(const k of O.TK){k.d.rotation.set(t.yatar?-(a.yat||0):0,k.on?a.st:0,0);if(t.yatar)k.d.position.z=-sin(a.yat||0)*-.3*-1;k.m.rotation.z=-a.sp}
golge(O);const fr=g.fren&&a.v>-.2?1:0;for(const l of O.lam)l.visible=!!fr;
// iz
if(a.kay>.3&&abs(a.v)>2){for(const s of[0,1]){const q=s?t.iz:-t.iz,x=a.x+fx*t.r-fz*q,z=a.z+fz*t.r+fx*q,p=izs[s];if(p){const l=hypot(x-p[0],z-p[1]);if(l>.35&&l<4){const Y=zeminY(x,z,a.y);E.set(Math.atan2(Y-p[2],l)*-1,Math.atan2(x-p[0],z-p[1]),0,'YXZ');M.compose(V.set((x+p[0])/2,(Y+p[2])/2+.015,(z+p[1])/2),Qt.setFromEuler(E),V2.set(.15,1,l));iz.setMatrixAt(izi,M);izi=(izi+1)%IZ;iz.count=max(iz.count,izi||IZ);iz.instanceMatrix.needsUpdate=true;izs[s]=[x,z,Y]}else if(l>=4)izs[s]=null}else izs[s]=[x,z,zeminY(x,z,a.y)]}}else izs[0]=izs[1]=null}
function koy(x,z,ac,yl){let y=null;if(yl)y=enYakinYol(x,z,q=>q===yl,40);for(const f of[q=>q.k>=2&&q.k<=6&&!q.kp&&q.w>=5.5,q=>q.k<8&&!q.kp])if(!y)y=enYakinYol(x,z,f,95);a.x=y?y.x:x;a.z=y?y.z:z;let h=y?y.a+PI:ac;if(cos(h-ac)<0)h+=PI;a.a=sar(h);if(y&&y.y.w>6.2){const o=min(y.y.w*.25,2.6);a.x+=cos(a.a)*o;a.z-=sin(a.a)*o}a.v=a.st=a.tk=0;a.vt=1;a.y=zeminY(a.x,a.z,1e9);duvar();oturt(0);K.a=a.a;izs[0]=izs[1]=null}
const yola=()=>{const q=D.rotaYeri&&D.rotaYeri();if(!q)return koy(a.x,a.z,a.a);koy(q.x,q.z,q.a,q.y)};

// ---- kamera
function kam(cam,dt){K.t+=dt;if(K.t>1.4&&abs(a.v)>1.5){K.ox*=1-min(1,dt*2.5);K.oy*=1-min(1,dt*2.5)}K.a+=sar(a.a-K.a)*min(1,dt*4.2);const dik=innerHeight>innerWidth,av=abs(a.v);cam.near=.25;cam.far=1500;
if(K.ic){cam.fov=(dik?74:62)+av*.25;const A0=a.a+K.ox;V.set(.0,1.42,.12);V.applyAxisAngle(V2.set(0,1,0),a.a);cam.position.set(a.x+V.x-sin(a.a)*.55,a.y+1.5,a.z+V.z-cos(a.a)*.55);cam.rotation.set(a.pt-.04+K.oy,A0,a.rl*-.6,'YXZ');O.gv.visible=false;cam.position.y+=t.yuk*.35-.44}
else{O.gv.visible=true;cam.fov=(dik?66:54)+av*.35;const h=K.a+K.ox,D=((dik?7.6:6.4)+av*.05)*t.kam,yk=2.55*(.4+.6*t.kam)+K.oy*5;let ux=sin(h),uz=cos(h),d=D;for(let q=2.6;q<=D+.5;q+=.35){const x=a.x+ux*q,z=a.z+uz*q,b=binaAt(x,z);if(b&&b.tepe>a.y+yk*q/D+.3){d=max(2.7,q-.7);break}}K.d+=(d-K.d)*min(1,dt*(d<K.d?16:2.5));const f=K.d/D,x=a.x+ux*K.d,z=a.z+uz*K.d,y=max(a.y+1.1+(yk-1.1)*(.45+.55*f)+(1-f)*.9,zeminY(x,z,a.y)+.9);K.h+=(y-K.h)*(abs(y-K.h)>6?1:min(1,dt*9));cam.position.set(x,K.h,z);cam.lookAt(a.x-sin(h)*2.4,a.y+t.yuk,a.z-cos(h)*2.4)}}

// ---- ses: gerçek dizel kayıtları, devre göre birbirine karışır
let C=null,N={},ses=true;
async function sesAc(){if(C){C.resume();return}try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}C=new(window.AudioContext||webkitAudioContext);C.resume();N.ana=C.createGain();N.ana.gain.value=ses?.9:0;const cm=C.createDynamicsCompressor();N.ana.connect(cm).connect(C.destination);
const yk=async n=>{const b=await al(n+'.wav');return new Promise((o,h)=>C.decodeAudioData(b,o,h))};
const[r,o,y,cl,dr,f1,f2]=await Promise.all(['rolanti','orta','yuksek','calis','dur','fren','fren2'].map(yk));const[mr,mh,mc]=await Promise.all(['mrol','mhiz','mcal'].map(yk));N.b={cl,dr,f2,mc};
N.lp=C.createBiquadFilter();N.lp.type='lowpass';N.lp.frequency.value=900;N.mg=C.createGain();N.mg.gain.value=0;N.lp.connect(N.mg).connect(N.ana);
const dn=(b,h)=>{const s=C.createBufferSource(),k=C.createGain();s.buffer=b;s.loop=true;k.gain.value=0;s.connect(k).connect(h);s.start(0,Math.random()*b.duration);return{s,k}};N.tk={dizel:{b:[28.5,50,88],m:[dn(r,N.lp),dn(o,N.lp),dn(y,N.lp)]},motor:{b:[22,100],m:[dn(mr,N.lp),dn(mh,N.lp)]}};N.m=1;N.fr=dn(f1,N.ana);
const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),q=nb.getChannelData(0);let l=0;for(let i=0;i<q.length;i++){l=l*.86+(Math.random()*2-1)*.14;q[i]=l*2.4}const yf=C.createBiquadFilter();yf.type='lowpass';yf.frequency.value=700;yf.connect(N.ana);N.yol=dn(nb,yf);if(acik)calistir()}
const cal=(b,v=1,h=1)=>{if(!C||!b)return;const s=C.createBufferSource(),k=C.createGain();s.buffer=b;s.playbackRate.value=h;k.gain.value=v;s.connect(k).connect(N.ana);s.start()};
let mt=0,acik=false;function calistir(){if(!N.b)return;if(t.ses=='motor'){cal(N.b.mc,1);mt=C.currentTime+.9}else{cal(N.b.cl,.75,t.pc);mt=C.currentTime+1.15}}
function carpma(g2){if(!C||C.currentTime<(N.cz||0))return;N.cz=C.currentTime+.35;const b=C.createBuffer(1,C.sampleRate*.35,C.sampleRate),q=b.getChannelData(0);let l=0;for(let i=0;i<q.length;i++){const t=i/C.sampleRate;l=l*.8+(Math.random()*2-1)*.2;q[i]=(l*2.2+sin(t*2*PI*(70-t*60))*.8)*Math.exp(-t*15)}cal(b,min(1,.25+g2*.07))}
function sesle(){if(!N.m)return;const z=C.currentTime,yk=g.gaz&&a.ks<=0?1:0,mo=t.ses=='motor',fr=mo?22+(a.f-28.5)*1.42:a.f*t.pc;for(const n in N.tk){const{b,m}=N.tk[n],w=b.map(Math.log),lf=Math.log(fr),k=b.map(()=>0),s=b.length-1;if(n==t.ses){if(lf<=w[0])k[0]=1;else if(lf>=w[s])k[s]=1;else{let i=0;while(lf>w[i+1])i++;const u=(lf-w[i])/(w[i+1]-w[i]);k[i]=cos(u*PI/2);k[i+1]=sin(u*PI/2)}}m.forEach((q,i)=>{q.s.playbackRate.setTargetAtTime(clamp(fr/b[i],.3,3),z,.03);q.k.gain.setTargetAtTime(k[i]*(mo?.75:1),z,.04)})}
N.mg.gain.setTargetAtTime(acik&&z>mt?.42+.4*yk+a.f*.0012:0,z,.08);N.lp.frequency.setTargetAtTime(1100+yk*3600+a.f*22+(mo?1500:0),z,.08);
N.fr.k.gain.setTargetAtTime(acik?a.kay*.5:0,z,a.kay?.03:.07);N.fr.s.playbackRate.setTargetAtTime(.82+min(abs(a.v),25)*.011,z,.05);N.yol.k.gain.setTargetAtTime(acik?min(.5,abs(a.v)*.016):0,z,.1);N.yol.s.playbackRate.setTargetAtTime(.55+abs(a.v)*.03,z,.1)}
let bf=0;
const D={a,g,K,koy,yola,sesAc,adim,oturt,N:()=>N,C:()=>C,
ac(x,z,y,ilk){if(ilk||hypot(a.x-x,a.z-z)>25)koy(x,z,y);A.visible=true;acik=true;K.a=a.a;K.ox=K.oy=0;K.h=a.y+2.5;calistir()},
kapa(){acik=false;g.gaz=g.fren=g.sol=g.sag=0;a.v=0;O.gv.visible=true;for(const l of O.lam)l.visible=false;if(N.b){cal(N.b.dr,.6);sesle()}},
carp:c=>{carpma(c)},korna(v=.3){if(!C||C.state!='running')return;for(const f of[415,523]){const o=C.createOscillator(),k=C.createGain(),z=C.currentTime;o.type='sawtooth';o.frequency.value=f;k.gain.setValueAtTime(0,z);k.gain.linearRampToValueAtTime(.09*v,z+.02);k.gain.setValueAtTime(.09*v,z+.35);k.gain.linearRampToValueAtTime(0,z+.42);const l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=1900;o.connect(l).connect(k).connect(N.ana);o.start(z);o.stop(z+.45)}},giydir,golge,GR,tip:()=>t,
kare(dt){if(D.dondur){a.v=0;a.kay=0;a.f+=(28.5-a.f)*min(1,dt*4);oturt(0);sesle();return}let kl=min(dt,.1);const onc=g.fren&&a.v>9;if(onc&&!bf&&N.b)cal(N.b.f2,.28);bf=onc;while(kl>0){const s=min(kl,1/60);adim(s);kl-=s}oturt(dt);sesle()},
kam,bak(dx,dy){K.ox=clamp(K.ox-dx*.006,-PI,PI);K.oy=clamp(K.oy+(K.ic?-dy*-.003:dy*.004),K.ic?-.6:-.25,K.ic?.5:1.2);K.t=0},
sesDeg(){ses=!ses;if(N.ana)N.ana.gain.setTargetAtTime(ses?.9:0,C.currentTime,.05);return ses},
duraklat(){if(C)C.suspend()},devam(){if(C&&acik)C.resume()},dondur:false,carpinca:null,rotaYeri:null,trafik:null};giydir('doblo',{ozgun:true});return D}
