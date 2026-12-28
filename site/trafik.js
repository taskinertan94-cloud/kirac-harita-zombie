// Trafik ve rakip kuryeler: yolu izler, öndekine yavaşlar, duran aracı sollar, oyuncuyla çarpışır.
import * as T from './three.js';
const{min,max,abs,sin,cos,PI,hypot,floor,atan2,sqrt}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,sar=a=>a-2*PI*Math.round(a/(2*PI)),rs=Math.random;
export function trafikKur({S,GR,GY,surus,ag,enYakinYol,yer,zeminY,rota,tut,adet=22}){
const{NX,NZ,KM}=ag,A=surus.a,RK=['#e9e9e6','#dfe0df','#9ea3a8','#54585d','#23262a','#b9bdc2','#7c1f22','#27466f','#e4e0d4','#6d7f6a'].map(c=>new T.Color(c));
const om=new T.MeshStandardMaterial({vertexColors:true,envMap:GR.env,envMapIntensity:.75,roughness:.38,metalness:.15});om.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nif(min(color.r,min(color.g,color.b))>.999)vColor*=instanceColor;\n#endif')};
const IM=GR.OTO.map(g=>{const m=new T.InstancedMesh(g,om,adet),s=new T.InstancedMesh(g,GR.gm,adet);m.frustumCulled=s.frustumCulled=false;m.renderOrder=6;s.renderOrder=4;m.receiveShadow=true;m.setColorAt(0,RK[0]);m.count=s.count=0;S.add(m,s);return{m,s}});
const PJ=new T.Matrix4,M=new T.Matrix4,E=new T.Euler,Q=new T.Quaternion,P=new T.Vector3,B=new T.Vector3(1,1,1),lx=GY.x/GY.y,lz=GY.z/GY.y;
const C=[],RV=[];// trafik, rakip
const minib=['#f4f4f2','#9fb4c4'].map(c=>{const o=GR.kur('doblo',{renk:c});o.g.visible=false;S.add(o.g);return{o,bos:true}});
const ofs=(y,ser)=>y.ty?(y.w>7?(ser?1:-1)*y.w*.22:0):max(.9,min(y.w*.25,2.7));
function uzat(d){let k=KM[d.n],s=[];for(let i=0;i<k.length;i+=3){const b=k[i],y=k[i+2];if(b===d.p||y.k>5||y.w<5.4)continue;const a=atan2(-(NX[b]-NX[d.n]),-(NZ[b]-NZ[d.n])),e=abs(sar(a-d.ya));if(e>2.5)continue;s.push([b,y,a,(e<.5?5:1)*(y.k<5?2:1)])}if(!s.length)return false;let t=0;for(const q of s)t+=q[3];t*=rs();let q=s[0];for(const w of s)if((t-=w[3])<=0){q=w;break}ekle(d,d.n,q[0],q[1]);d.p=d.n;d.n=q[0];d.ya=q[2];return true}
function ekle(d,a,b,y){const dx=NX[b]-NX[a],dz=NZ[b]-NZ[a],L=hypot(dx,dz)||1,fx=dx/L,fz=dz/L,o=ofs(y,d.ser),u=min(L*.45,4.5);for(const t of[u,L-u])d.yol.push({x:NX[a]+fx*t-fz*o,z:NZ[a]+fz*t+fx*o,y})}
function dogur(){const g=rs()*2*PI,R=(A.v>4&&rs()<.65?0:1),h=R?g:A.a+(rs()-.5)*1.1,r=120+rs()*90,x=A.x-sin(h)*r,z=A.z-cos(h)*r,q=enYakinYol(x,z,y=>y.n&&y.k>=1&&y.k<=5&&y.w>=6.6&&!y.kp,45);if(!q)return;const D=hypot(q.x-A.x,q.z-A.z);if(D<85)return;const y=q.y,p=y.p;let i=0,bd=1e9;for(let j=0;j<p.length;j+=2){const e=hypot(p[j]-q.x,p[j+1]-q.z);if(e<bd){bd=e;i=j/2}}
let a=y.n[i],b=y.n[i+1];if(b===undefined||(!y.ty&&rs()<.5&&i>0)){if(y.ty||i==0)return;b=y.n[i-1]}const d={x:0,z:0,y:0,a:0,v:6,hz:7+rs()*4.5+(y.k<4?2.5:0),yol:[],n:b,p:a,ya:atan2(-(NX[b]-NX[a]),-(NZ[b]-NZ[a])),ser:rs()<.5,kay:0,ky:0,bek:0,gec:0,tip:floor(rs()*2),renk:RK[floor(rs()*RK.length)],on:0,pt:0};ekle(d,a,b,y);const s=d.yol[0];d.x=s.x;d.z=s.z;for(const o of C)if(hypot(o.x-d.x,o.z-d.z)<14)return;if(hypot(A.x-d.x,A.z-d.z)<80)return;d.a=d.ya;const mb=rs()<.22&&minib.find(m=>m.bos);if(mb){mb.bos=false;d.mb=mb;mb.o.g.visible=true}C.push(d)}
const at=i=>{const d=C[i];if(d.mb){d.mb.bos=true;d.mb.o.g.visible=false}C.splice(i,1)};
// bir aracı bir adım yürüt
function yuru(d,dt,hepsi,rakip){while(!rakip&&d.yol.length<7)if(!uzat(d))break;const Y=d.yol;while(Y.length>1&&hypot(Y[0].x-d.x,Y[0].z-d.z)<3+d.v*.42||Y.length>1&&((Y[0].x-d.x)*-sin(d.a)+(Y[0].z-d.z)*-cos(d.a))<0&&hypot(Y[0].x-d.x,Y[0].z-d.z)<7)Y.shift();if(!Y.length)return false;const fx=-sin(d.a),fz=-cos(d.a);
let hv=d.hz,px=d.x,pz=d.z,pa=d.a,u=0;for(let i=0;i<Y.length&&u<d.v*d.v/4+9;i++){const dx=Y[i].x-px,dz=Y[i].z-pz,L=hypot(dx,dz);if(L>1.5){const a=atan2(-dx,-dz),e=abs(sar(a-pa));if(i&&e>.35)hv=min(hv,max(e>1?4:5.5,sqrt(6*max(0,u-3))));pa=a}u+=L;px=Y[i].x;pz=Y[i].z}
let eng=null,eg=1e9;if(d.gec<=0)for(const o of hepsi){if(o===d)continue;const dx=o.x-d.x,dz=o.z-d.z,al=dx*fx+dz*fz;if(al<.5||al>7+d.v*1.5)continue;const la=-dx*fz+dz*fx-d.kay*.9;if(abs(la)>1.75+(o===A?.15:0))continue;if(al<eg){eg=al;eng=o}}
if(eng){const ov=eng.v*(-sin(eng.a)*fx-cos(eng.a)*fz);hv=min(hv,max(0,(eg-6.2)*.8+max(0,ov)));if(d.v<.6)d.bek+=dt;
if(abs(ov)<1.8&&d.bek>1.1&&!d.ky){const y=Y[0].y;let bos=!y||!y.ty&&y.w>=7;if(bos)for(const o of hepsi){if(o===d||o===eng)continue;const dx=o.x-d.x,dz=o.z-d.z,al=dx*fx+dz*fz,la=-dx*fz+dz*fx;if(al>-6&&al<38&&la<-1&&la>-6.5)bos=false}if(bos)d.ky=3.4}
if(eng===A&&d.bek>2.4&&!d.kor){d.kor=1;surus.korna()}if(d.bek>(eng===A?9:4)){d.gec=2.2;d.bek=0}}else{d.bek=max(0,d.bek-dt*2);if(!d.bek)d.kor=0}
if(d.ky>0){d.ky-=dt;hv=max(hv,4.5)}d.kay+=((d.ky>0?-3:0)-d.kay)*min(1,dt*1.6);d.gec-=dt;if(d.dur>0){d.dur-=dt;hv=0}
d.v+=clamp(hv-d.v,-8*dt,2.6*dt);if(d.v<.02&&hv<.1)d.v=0;const t=Y[0],e=sar(atan2(-(t.x-fz*d.kay-d.x),-(t.z+fx*d.kay-d.z))-d.a),w=clamp(e*3.2,-1,1)*max(d.v,.0)/3.9;d.a+=clamp(w,-1.5,1.5)*dt;d.x-=sin(d.a)*d.v*dt;d.z-=cos(d.a)*d.v*dt;d.yt=clamp(e,-.5,.5);d.sp=(d.sp||0)+d.v*dt/.29;return true}
const yuks=d=>{const fx=-sin(d.a)*1.4,fz=-cos(d.a)*1.4,k=d.yol[0]&&d.yol[0].y&&d.yol[0].y.hf,h=k?(x,z)=>zeminY(x,z,d.y+.5):(x,z)=>yer(x,z)+.08,o=h(d.x+fx,d.z+fz),a=h(d.x-fx,d.z-fz);d.y=(o+a)/2;d.pt=atan2(o-a,2.8)};
const mats=(d,i)=>{E.set(d.pt,d.a+PI/2,0,'YXZ');M.makeRotationFromEuler(E.set(0,d.a,0));Q.setFromEuler(E.set(d.pt,d.a,0,'YXZ'));M.compose(P.set(d.x,d.y-.03,d.z),Q,B).multiply(D90);const I=IM[d.tip];I.m.setMatrixAt(i,M);I.m.setColorAt(i,d.renk);PJ.set(1,-lx,0,lx*(d.y),0,.004,0,d.y+.012,0,-lz,1,lz*(d.y),0,0,0,1);I.s.setMatrixAt(i,PJ.multiply(M))},D90=new T.Matrix4().makeRotationY(PI/2);
const nesne=(d,o)=>{o.g.position.set(d.x,d.y-.03,d.z);o.g.rotation.set(d.pt,d.a,0);for(const k of o.TK){k.d.rotation.y=k.on?d.yt||0:0;k.m.rotation.z=-(d.sp||0)}};
// oyuncuyla temas
function temas(a,t){let c=0;for(const d of[...C,...RV]){if(hypot(d.x-a.x,d.z-a.z)>6.5||abs(d.y-a.y)>3)continue;for(const u of t.on)for(const w of[1.25,0,-1.25]){const X=a.x-sin(a.a)*u,Z=a.z-cos(a.a)*u,x=d.x-sin(d.a)*w,z=d.z-cos(d.a)*w,dx=X-x,dz=Z-z,L=hypot(dx,dz)||.01,p=t.R+.84-L;if(p<=0)continue;const nx=dx/L,nz=dz/L;a.x+=nx*p*.6;a.z+=nz*p*.6;d.x-=nx*p*.4;d.z-=nz*p*.4;const vr=-((-sin(a.a)*a.v+sin(d.a)*d.v)*nx+(-cos(a.a)*a.v+cos(d.a)*d.v)*nz);if(vr>0){c=max(c,vr);const k=-sin(a.a)*nx-cos(a.a)*nz;a.v-=a.v*k*k*.55;a.a+=clamp((-cos(a.a)*u*nx+sin(a.a)*u*nz)*.02*vr,-.05,.05);if(vr>1.5){d.dur=1.6;d.v*=.4;d.ky=0}}}}return c}
surus.trafik=temas;
let sol=null,acik=false,sT=0;
return{C,RV,set sollama(f){sol=f},
goster(v){acik=v;for(const I of IM)I.m.visible=I.s.visible=v;for(const m of minib)m.o.g.visible=v&&!m.bos;for(const r of RV)r.o.g.visible=v},
temizle(){while(C.length)at(0)},
rakip(b,h,sureHedef,U){// hedefe oyuncuyla benzer sürede varacak bir başlangıç bul
let en=null,ef=1e9;const D=clamp(hypot(h.x-A.x,h.z-A.z),160,900);for(let i=0;i<9;i++){const g=rs()*2*PI,r=D*(.55+rs()*.7),q=tut(h.x+sin(g)*r,h.z+cos(g)*r,60);if(!q||q.y.w<5)continue;if(hypot(q.x-A.x,q.z-A.z)<45)continue;const R=rota(q.x,q.z,null,h.q||h);if(!R||R.l.length<3)continue;const f=abs(R.u-U);if(f<ef){ef=f;en=R}}if(!en)return null;
const l=en.l,o=GR.kur('doblo',{renk:b.renk,ad:b.ad,yazi:b.yazi});S.add(o.g);const d={o,b,hedef:h,x:l[0].x,z:l[0].z,y:0,a:atan2(-(l[1].x-l[0].x),-(l[1].z-l[0].z)),v:0,yol:[],kay:0,ky:0,bek:0,gec:0,pt:0,u:en.u,hz:clamp(en.u/max(10,sureHedef)*1.22,7,14.5),varis:0,bitti:false};
for(let i=1;i<l.length;i++){const a=l[i-1],c=l[i],L=hypot(c.x-a.x,c.z-a.z)||1,fx=(c.x-a.x)/L,fz=(c.z-a.z)/L,k=c.y&&c.y.w>6.5&&!c.y.ty?min(c.y.w*.25,2.5):0,u=min(L*.45,4);if(i==l.length-1){d.yol.push({x:h.x,z:h.z,y:c.y});break}for(const t of[u,L-u])d.yol.push({x:a.x+fx*t-fz*k,z:a.z+fz*t+fx*k,y:c.y})}yuks(d);RV.push(d);return d},
rakipSil(d){const i=RV.indexOf(d);if(i>=0){RV.splice(i,1);d.o.sil()}},
kare(dt){if(!acik)return;const H=[...C,...RV,A];if((sT-=dt)<0&&C.length<adet){sT=.09;dogur()}
for(let i=C.length-1;i>=0;i--){const d=C[i],D=hypot(d.x-A.x,d.z-A.z);if(D>255||!yuru(d,dt,H,false)){at(i);continue}if(D<255)yuks(d);
const dx=d.x-A.x,dz=d.z-A.z,al=-dx*sin(A.a)-dz*cos(A.a),la=abs(dx*cos(A.a)-dz*sin(A.a)),ay=cos(d.a-A.a)>.75;if(ay&&la<6.5){if(al>2.5&&al<45)d.on=1;else if(al<-3&&d.on){d.on=0;if(A.v>5&&sol)sol(d)}}else if(al>60||la>12)d.on=0}
for(const d of RV){const h=d.hedef,D=hypot(d.x-h.x,d.z-h.z);if(d.bitti)continue;if(D<6){d.v=max(0,d.v-9*dt);if(d.v<.3)d.varis+=dt}else{if(d.bek>2)d.gec=1.5;yuru(d,dt,H,true);if(D<16)d.v=min(d.v,2.5+D*.45)}yuks(d);nesne(d,d.o);d.o.g.visible=hypot(d.x-A.x,d.z-A.z)<420;if(d.o.g.visible)surus.golge(d.o)}
const n=[0,0];for(const d of C)if(d.mb){nesne(d,d.mb.o);surus.golge(d.mb.o)}else mats(d,n[d.tip]++);IM.forEach((I,i)=>{I.m.count=I.s.count=n[i];I.m.instanceMatrix.needsUpdate=I.s.instanceMatrix.needsUpdate=true;if(I.m.instanceColor)I.m.instanceColor.needsUpdate=true})}}}
