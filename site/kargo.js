// Kargo dağıtma oyunu: vardiya, paketler, yol tarifi, mini harita, büyük harita, geliştirmeler.
import * as T from './three.js';
const $=i=>document.getElementById(i),{min,max,abs,sin,cos,PI,hypot,floor,round,atan2}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,sar=a=>a-2*PI*round(a/(2*PI));
const tl=n=>round(n).toLocaleString('tr')+' ₺', mt=m=>m<1000?max(10,round(m/10)*10)+' m':(m/1000).toLocaleString('tr',{maximumFractionDigits:1})+' km', sre=s=>{s=max(0,Math.ceil(s));return floor(s/60)+':'+String(s%60).padStart(2,'0')};
const HZ=[24,20,15,13,11,8,5]; // yol sınıfına göre rota hızı, m/sn
export function kargo(c){
const{S,YOL,BI,HN,HM,yolIz,hk,enYakinYol,yer,zeminY,mahalle,surus,sinir,etiketler}=c, A=surus.a;
// ---------- yol ağı ve rota
const id=new Map,NX=[],NZ=[],KM=[];const dg=(x,z)=>{const k=round(x*10)*2e5+round(z*10);let n=id.get(k);if(n===undefined){id.set(k,n=NX.length);NX.push(x);NZ.push(z);KM.push([])}return n};
for(const y of YOL)if(y.k<=6){const p=y.p;y.n=[];for(let i=0;i<p.length;i+=2)y.n.push(dg(p[i],p[i+1]));for(let i=1;i<y.n.length;i++){const a=y.n[i-1],b=y.n[i],L=hypot(NX[a]-NX[b],NZ[a]-NZ[b]),t=L/HZ[y.k];KM[a].push(b,t,y);if(!y.ty)KM[b].push(a,t,y)}}
const N=NX.length,TR=Array.from({length:N},()=>[]);for(let a=0;a<N;a++)for(let i=0;i<KM[a].length;i+=3)TR[KM[a][i]].push(a);
const yay=(b,g)=>{const s=new Uint8Array(N),q=[b];s[b]=1;while(q.length){const n=q.pop();g(n,m=>{if(!s[m]){s[m]=1;q.push(m)}})}return s};
let ana;{let o=0;for(let t=0;t<40;t++){const b=floor(N*(t*.618%1)),f=yay(b,(n,g)=>{for(let i=0;i<KM[n].length;i+=3)g(KM[n][i])});let s=0;for(const v of f)s+=v;if(s<N*.7)continue;const r=yay(b,(n,g)=>TR[n].forEach(g));let k=0;for(let i=0;i<N;i++)k+=f[i]&&r[i];if(k>o){o=k;ana=f.map((v,i)=>v&r[i])}if(o>N*.85)break}}
const tut=(x,z,L=150)=>enYakinYol(x,z,y=>y.k<=6&&ana[y.n[0]]&&ana[y.n[y.n.length-1]],L);
const G=new Float64Array(N),GN=new Int32Array(N),GY=new Array(N),DM=new Uint32Array(N);let dm=0;
function kenar(q){const p=q.y.p;let b=0,bd=1e9;for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],t=clamp(((q.x-p[i])*dx+(q.z-p[i+1])*dz)/(dx*dx+dz*dz||1),0,1),d=hypot(p[i]+dx*t-q.x,p[i+1]+dz*t-q.z);if(d<bd){bd=d;b=i/2}}return[q.y.n[b],q.y.n[b+1]]}
function rota(x,z,yon,h){const s=tut(x,z);if(!s||!h)return null;const[a,b]=kenar(s),[e,f]=kenar(h),v=HZ[s.y.k],w=HZ[h.y.k];if(++dm>4e9)dm=1;
const H=[],it=(n,t)=>{let i=H.length;H.push([t,n]);while(i){const p=(i-1)>>1;if(H[p][0]<=t)break;H[i]=H[p];i=p}H[i]=[t,n]},ck=()=>{const r=H[0],l=H.pop();if(H.length){let i=0;for(;;){let j=2*i+1;if(j>=H.length)break;if(j+1<H.length&&H[j+1][0]<H[j][0])j++;if(H[j][0]>=l[0])break;H[i]=H[j];i=j}H[i]=l}return r},he=n=>hypot(NX[n]-h.x,NZ[n]-h.z)/15;
const kr=new Map,gir=(n,t,p,y)=>{if(DM[n]!=dm||t<G[n]){DM[n]=dm;G[n]=t;GN[n]=p;GY[n]=y;it(n,t+he(n))}};const ac=n=>{const q=atan2(-(NX[n]-s.x),-(NZ[n]-s.z));return yon!=null&&abs(sar(q-yon))>1.9?26:0};
gir(b,hypot(NX[b]-s.x,NZ[b]-s.z)/v+ac(b),-1,s.y);if(!s.y.ty)gir(a,hypot(NX[a]-s.x,NZ[a]-s.z)/v+ac(a),-1,s.y);
let en=1e18,eb=-1;const bit=n=>{let t=1e18;if(n==e)t=G[n]+hypot(NX[n]-h.x,NZ[n]-h.z)/w;if(n==f&&!h.y.ty)t=G[n]+hypot(NX[n]-h.x,NZ[n]-h.z)/w;if(t<en){en=t;eb=n}};
const ay=(a==e&&b==f);const dz=ay?((h.x-s.x)*(NX[b]-NX[a])+(h.z-s.z)*(NZ[b]-NZ[a])):0;
if(ay&&(dz>=0||!s.y.ty)&&!ac(dz>=0?b:a))return ciz([{x:s.x,z:s.z,y:s.y},{x:h.x,z:h.z,y:h.y}]);
while(H.length){const[t,n]=ck();if(t>en)break;const g=G[n];if(t>g+he(n)+1e-6)continue;bit(n);const k=KM[n];for(let i=0;i<k.length;i+=3){if(k[i]===GN[n])continue;gir(k[i],g+k[i+1]+.15+(GN[n]<0&&(n==a&&k[i]==b||n==b&&k[i]==a)?26:0),n,k[i+2])}}
if(eb<0)return null;const l=[{x:h.x,z:h.z,y:h.y}];for(let n=eb;n>=0;n=GN[n])l.push({x:NX[n],z:NZ[n],y:GY[n],d:KM[n].length/3+(TR[n].length>KM[n].length/3?1:0)});l.push({x:s.x,z:s.z,y:s.y});return ciz(l.reverse())}
function ciz(l){l=l.filter((p,i)=>!i||hypot(p.x-l[i-1].x,p.z-l[i-1].z)>.2);let t=0;l.forEach((p,i)=>{if(i)t+=hypot(p.x-l[i-1].x,p.z-l[i-1].z);p.t=t});const m=[];const yn=(i,s)=>{let j=i+s;while(j>0&&j<l.length-1&&abs(l[j].t-l[i].t)<9)j+=s;return s>0?atan2(-(l[j].x-l[i].x),-(l[j].z-l[i].z)):atan2(-(l[i].x-l[j].x),-(l[i].z-l[j].z))};
for(let i=1;i<l.length-1;i++){const p=l[i];if((p.d||2)<3)continue;const a=sar(yn(i,1)-yn(i,-1)),n=l[i+1].y,o=p.y;if(abs(a)<.55&&!(abs(a)>.3&&n.ad!=o.ad))continue;const s=m[m.length-1];if(s&&p.t-s.t<11&&s.a*a>0){s.a+=a;s.ad=n.ad||s.ad;continue}m.push({i,t:p.t,a,ad:n.ad||''})}return{l,m,u:t,i:0,s:0}}

// ---------- kayıt
const K={gun:1,para:0,yakit:1,motor:0,kasa:0,depo:0,toplam:0,puan:0};try{Object.assign(K,JSON.parse(localStorage.getItem('kirac-kargo')||'{}'))}catch(e){}const yaz=()=>{try{localStorage.setItem('kirac-kargo',JSON.stringify(K))}catch(e){}};
const guc=()=>{A.guc=1+K.motor*.16;A.tavan=30+K.motor*3};guc();
// ---------- yerler
const kapi=(b,L)=>{const q=tut(b.x,b.z,L);if(!q||q.y.k<3||q.y.kp)return null;const dx=b.x-q.x,dz=b.z-q.z,l=hypot(dx,dz)||1,o=max(0,q.y.w/2-1.5);return{x:q.x+dx/l*o,z:q.z+dz/l*o,y:q.y,b,ad:q.y.ad,q}};
let D=null;{let e=1e9;for(const b of BI)if(b.t==1&&b.A>900&&b.A<5000){const d=hypot(b.x-150,b.z-450);if(d<e){const k=kapi(b,60);if(k&&k.ad&&k.y.w>=6&&hypot(k.x-b.x,k.z-b.z)<48){e=d;D=k}}}}
const BNZ=[];for(const p of HN)if(p[0]==5){const q=tut(p[1],p[2],90);if(q)BNZ.push({x:q.x,z:q.z,q,ad:p[3]})}
const EV=[];for(const b of BI)if((b.t==0||b.t==2)&&b.A>60&&b.A<900&&(b.id*7919)%5==0)EV.push(b);
const ESYA=['Kitap kolisi','Ayakkabı kutusu','Kahve makinesi','Oyuncak','Kışlık mont','Çeyiz seti','Bisiklet parçası','Kedi maması','Telefon','Spor çantası','Blender','Peynir ve zeytin','Okul malzemesi','Matkap seti'],KIR=['Cam vazo','Televizyon','Porselen takım','Ayna','Akvaryum'],AC=['İlaç','Evrak','Doğum günü pastası','Çiçek'];
function paketler(){const n=min(3+floor((K.gun-1)/2)+K.kasa*2,14),R0=min(900+K.gun*260,4200),l=[];let t=0;while(l.length<n&&t++<6000){const b=EV[floor(Math.random()*EV.length)],d=hypot(b.x-D.x,b.z-D.z);if(d>R0||d<130)continue;const k=kapi(b,45);if(!k||!k.ad||l.some(q=>hypot(q.x-k.x,q.z-k.z)<90||q.ad==k.ad&&t<3000))continue;const r=Math.random(),tur=r<.22?1:r<.4?2:0,ls=tur==1?KIR:tur==2?AC:ESYA;
l.push({...k,mah:mahalle(k.x,k.z),tur,es:ls[floor(Math.random()*ls.length)],sag:100,bitti:0})}
// en yakından başlayan sıra
const s=[];let x=D.x,z=D.z;while(l.length){let i=0,e=1e9;l.forEach((p,j)=>{const d=hypot(p.x-x,p.z-z)*(p.tur==2?.6:1);if(d<e){e=d;i=j}});const p=l.splice(i,1)[0];p.no=s.length+1;x=p.x;z=p.z;s.push(p)}return s}

// ---------- oyun durumu
let P=[],hedef=null,durum='bos',sure=0,kaz=0,gT=0,bek=0,carp=0,zam=0,RT=null,yT=0,hedefTur='';
const hedefSec=(h,t)=>{hedef=h;hedefTur=t;RT=null;yT=0;rotaKur();isaret();gorev()};
function rotaKur(){if(!hedef)return RT=null;RT=rota(A.x,A.z,A.a,hedef.q||hedef);yT=1.2;seritKur(true)}
const kalan=()=>P.filter(p=>!p.bitti);
function sonraki(){const k=kalan();if(k.length){let e=1e9,s=k[0];for(const p of k){const d=hypot(p.x-A.x,p.z-A.z)*(p.tur==2?.6:1);if(d<e){e=d;s=p}}hedefSec(s,'paket')}else{durum='don';hedefSec(D,'depo')}}
function basla(){P=paketler();durum='dagit';kaz=0;zam=0;carp=0;for(const p of P){const d=hypot(p.x-D.x,p.z-D.z);p.para=round((38+d*.05)*(p.tur?1.45:1)/5)*5}surus.koy(D.x,D.z,A.a);let t=0,x=D.x,z=D.z;for(const p of P){t+=(hypot(p.x-x,p.z-z)*1.5/(p.tur==2?10.5:8.6)+27);p.son=t;x=p.x;z=p.z}panel();sonraki();RT=rota(A.x,A.z,null,hedef.q||hedef);const y0=RT&&RT.l.find(p=>p.t>5);if(y0){surus.koy(D.x,D.z,atan2(-(y0.x-A.x),-(y0.z-A.z)));rotaKur()}mesaj(P.length+' paket yüklendi. Yeşil daireye girip dur.')}
function teslim(p){p.bitti=1;const vk=zam<=p.son,s=p.sag;let k=p.para*(.5+.5*s/100);if(vk)k*=p.tur==2?1.5:1.25;k=round(k/5)*5;p.al=k;p.vk=vk;kaz+=k;K.para+=k;K.toplam++;yaz();cin(1);mesaj(`${p.es} teslim edildi, +${tl(k)}${vk?' zamanında':''}`);sonraki();cevir()}
// yeni rota arkada kalıyorsa araba durduğu yerde rotaya döner, dar sokakta sıkışmaz
function cevir(){const q=surus.rotaYeri();if(!q||abs(A.v)>1.5||abs(sar(q.a-A.a))<1.7)return;surus.koy(q.x,q.z,q.a,q.y);rotaKur()}
function bitir(){durum='bos';hedef=null;RT=null;seritKur();isaret();const n=P.length,v=P.filter(p=>p.vk).length,s=P.reduce((a,p)=>a+p.sag,0)/n,y=1+(v/n>.5)+(v==n)+(s>80)+(s>96),gb=y>=5?150:y>=4?70:0;K.para+=gb;K.gun++;K.puan+=y;yaz();cin(2);panel(`<div class="yl">${'★'.repeat(y)}<i>${'★'.repeat(5-y)}</i></div><ul class="oz"><li>Teslim edilen<b>${n} paket</b></li><li>Zamanında<b>${v} / ${n}</b></li><li>Paketlerin sağlamlığı<b>%${round(s)}</b></li>${gb?`<li>Bahşiş<b>${tl(gb)}</b></li>`:''}<li>Kazanç<b>${tl(kaz+gb)}</b></li></ul>`)}
surus.rotaYeri=()=>{if(!RT||RT.l.length<2)return null;let i=min(RT.i,RT.l.length-2);const a=RT.l[i],b=RT.l[i+1],dx=b.x-a.x,dz=b.z-a.z,L=hypot(dx,dz)||1,t=clamp(RT.s-a.t,min(3,L/2),L);return hypot(a.x-A.x,a.z-A.z)>150?null:{x:a.x+dx/L*t,z:a.z+dz/L*t,a:atan2(-dx,-dz),y:b.y}};
let cz=-99;surus.carpinca=h=>{if(durum!='dagit'||zam-carp<.8)return;carp=zam;for(const p of kalan())p.sag=max(0,p.sag-h*(p.tur==1?2.2:.9));gorev();if(zam-cz>9&&kalan().some(p=>p.tur==1)){cz=zam;mesaj('Dikkat, araçta kırılgan paket var.')}};

// ---------- panel: vardiya, özet, geliştirme
const GL=[['motor','Motor','Daha hızlı kalkış ve son hız',[400,900,1800]],['kasa','Kasa','Her vardiyada 2 paket fazla',[350,800,1600]],['depo','Yakıt deposu','Tek depoyla daha uzun yol',[250,600,1200]]];
function panel(oz){const k=$('kpanel');k.hidden=durum!='bos';if(durum!='bos')return;const f=round((1-K.yakit)*240/5)*5;k.innerHTML=`<div><h2>${oz?`${K.gun-1}. gün bitti`:`${K.gun}. gün`}</h2>${oz||`<p>Depo: ${D.ad}, ${mahalle(D.x,D.z)} Mahallesi. ${K.gun==1?'Paketleri al, haritadaki adreslere götür, sonra depoya dön.':'Bugünkü paketler hazır.'}</p>`}
<div class="cz">Kasada <b>${tl(K.para)}</b></div><div class="gl">${GL.map(([i,a,t,u])=>{const v=K[i],m=v>=u.length;return`<button data-g="${i}" ${m||K.para<u[v]?'disabled':''}><span><b>${a} ${'●'.repeat(v)}${'○'.repeat(u.length-v)}</b>${t}</span><em>${m?'Tamam':tl(u[v])}</em></button>`}).join('')}${f>4?`<button data-g="yakit" ${K.para<f?'disabled':''}><span><b>Yakıt %${round(K.yakit*100)}</b>Depoyu doldur</span><em>${tl(f)}</em></button>`:''}</div>
<div class="iki"><button id="kbas">${oz?`${K.gun}. güne başla`:'Vardiyaya başla'}</button><button id="kser">Serbest gez</button></div></div>`;
$('kbas').onclick=()=>{c.sesAc();if(K.yakit<.12)K.yakit=.12;basla()};$('kser').onclick=()=>{c.sesAc();durum='serbest';panel();gorev();isaret()};for(const b of k.querySelectorAll('[data-g]'))b.onclick=()=>{const i=b.dataset.g;if(i=='yakit'){K.para-=f;K.yakit=1}else{const u=GL.find(g=>g[0]==i)[3][K[i]];if(K.para<u)return;K.para-=u;K[i]++}yaz();guc();cin(1);panel(oz)}}

// ---------- işaretler: hedef halkası, ışık sütunu, yol şeridi
const gr=new T.Group;S.add(gr);gr.visible=false;
const hm=new T.MeshBasicMaterial({color:'#21c25b',transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-10,polygonOffsetUnits:-70,fog:false}),hal=new T.Mesh(new T.RingGeometry(4.2,5,48).rotateX(-PI/2),hm),dol=new T.Mesh(new T.CircleGeometry(4.2,48).rotateX(-PI/2),hm.clone());dol.material.opacity=.2;hal.renderOrder=dol.renderOrder=4;
const sut=new T.Mesh(new T.CylinderGeometry(4.2,4.2,26,32,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{c:{value:new T.Color('#2fd36d')},o:{value:1}},vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 c;uniform float o;void main(){gl_FragColor=vec4(c,o*.42*pow(1.-h,2.2));}'}));sut.position.y=13;sut.renderOrder=10;
const kut=new T.Group;{const g=new T.Mesh(new T.BoxGeometry(1.5,1.1,1.1),new T.MeshLambertMaterial({color:'#c39052'})),b=new T.Mesh(new T.BoxGeometry(.24,1.12,1.12),new T.MeshLambertMaterial({color:'#8a5a2b'}));kut.add(g,b);kut.position.y=4.2}
gr.add(hal,dol,sut,kut);
function isaret(){gr.visible=!!hedef;if(!hedef)return;gr.position.set(hedef.x,yer(hedef.x,hedef.z)+.1,hedef.z);kut.visible=hedefTur=='paket';const r=hedefTur=='depo'?'#2f7be8':hedefTur=='benzin'?'#f08c1e':'#21c25b';hm.color.set(r);dol.material.color.set(r);sut.material.uniforms.c.value.set(r)}
const SN=170,sp=new Float32Array(SN*6),su=new Float32Array(SN*4),sg=new T.BufferGeometry;sg.setAttribute('position',new T.BufferAttribute(sp,3).setUsage(T.DynamicDrawUsage));sg.setAttribute('uv',new T.BufferAttribute(su,2).setUsage(T.DynamicDrawUsage));{const i=[];for(let k=0;k<SN-1;k++){const a=k*2;i.push(a,a+1,a+2,a+1,a+3,a+2)}sg.setIndex(i)}
const sm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-55,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying float d;uniform float t;void main(){float x=abs(u.x),k=fract(u.y/5.+x*.32-t);float a=smoothstep(1.,.88,x)*.5;a+=step(k,.34)*step(x,.8)*.42;gl_FragColor=vec4(mix(vec3(.02,.2,.75),vec3(.55,.78,1.),step(k,.34)*step(x,.8)),a*(1.-smoothstep(170.,300.,d))*smoothstep(5.,11.,d));}'}),ser=new T.Mesh(sg,sm);ser.frustumCulled=false;ser.renderOrder=3.5;S.add(ser);
let sk=-99;function seritKur(z){ser.visible=!!RT;if(!RT)return;if(!z&&RT.s-sk<6&&RT.s>=sk)return;sk=RT.s;const l=RT.l;let i=RT.i,n=0;const eb=max(0,RT.s-4),son=min(RT.u,RT.s+320);while(i>0&&l[i].t>eb)i--;
for(let s=eb;n<SN;s+=2){const t=min(s,son);while(i<l.length-2&&l[i+1].t<t)i++;const a=l[i],b=l[i+1]||a,f=clamp((t-a.t)/((b.t-a.t)||1),0,1);
let q=i,w=t+2.5;while(q<l.length-2&&l[q+1].t<w)q++;const a2=l[q],b2=l[q+1]||a2,f2=clamp((w-a2.t)/((b2.t-a2.t)||1),0,1);let r=i,v=max(0,t-2.5);while(r>0&&l[r].t>v)r--;const a3=l[r],b3=l[r+1]||a3,f3=clamp((v-a3.t)/((b3.t-a3.t)||1),0,1);
const x1=a2.x+(b2.x-a2.x)*f2,z1=a2.z+(b2.z-a2.z)*f2,x0=a3.x+(b3.x-a3.x)*f3,z0=a3.z+(b3.z-a3.z)*f3,X=(a.x+(b.x-a.x)*f)*.5+(x0+x1)*.25,Z=(a.z+(b.z-a.z)*f)*.5+(z0+z1)*.25;let dx=x1-x0,dz=z1-z0;const L=hypot(dx,dz)||1;dx/=L;dz/=L;const hh=b.y&&b.y.hf?(x,z)=>zeminY(x,z,1e9):yer;
for(const e of[0,1]){const o=(e?1:-1)*.85,x=X-dz*o,z=Z+dx*o,j=n*6+e*3;sp[j]=x;sp[j+1]=hh(x,z)+.1;sp[j+2]=z;su[n*4+e*2]=e?1:-1;su[n*4+e*2+1]=t}n++;if(t>=son)break}
sg.setDrawRange(0,max(0,n-1)*6);sg.attributes.position.needsUpdate=sg.attributes.uv.needsUpdate=true}

// ---------- yol tarifi paneli
const OK={d:'M20 35V9M20 9l-8 9M20 9l8 9',s:'M28 35V20q0-6-6-6H8M8 14l8-8M8 14l8 8',u:'M27 35V15q0-7-7-7t-7 7v14M13 29l-7-7M13 29l7-7',f:'M12 36V6M12 7h18l-5 6 5 6H12'};
const enBenzin=()=>BNZ.slice().sort((a,b)=>hypot(a.x-A.x,a.z-A.z)-hypot(b.x-A.x,b.z-A.z))[0];
let ns='';function tarif(){let d,y='',sc='',t='',k='';if(durum=='serbest'&&!hedef){const q=enYakinYol(A.x,A.z,y=>y.ad,30),m=mahalle(A.x,A.z);d=OK.d;t=q?q.y.ad:'İsimsiz yol';y=m?m+' Mahallesi':''}
else if(!hedef){$('nav').hidden=true;return}else if(!RT){d=OK.d;t='Yol aranıyor'}
else{const m=RT.m.find(m=>m.t>RT.s+2),kl=RT.u-RT.s;if(!m||kl<30){d=kl<30?OK.f:OK.d;t=mt(kl);y=kl<30?(hedefTur=='paket'?'Dairede dur':'Daireye gir, dur'):hedefTur=='paket'?`Varış: ${hedef.ad}`:hedefTur=='depo'?'Depoya dön':'Benzinlik'}else{const u=abs(m.a)>2.6;d=u?OK.u:OK.s;if(m.a<0)sc='scale(-1,1) translate(-40,0)';t=mt(m.t-RT.s);y=(u?'U dönüşü yap':m.a>0?'Sola dön':'Sağa dön')+(m.ad?', '+m.ad:'')}
if(m){const u=m.t-RT.s;if(u<75&&abs(A.v)>4&&!m.b){m.b=1}}}
const s=d+sc+t+y;if(s!=ns){ns=s;$('nav').hidden=false;$('nok').innerHTML=`<path d="${d}" ${sc?`transform="${sc}"`:''}/>`;$('nt').textContent=t;$('ny').textContent=y}}
let gs='';function gorev(){let s='';if(durum=='dagit'&&hedef){const p=hedefTur=='paket'?hedef:null,b=P.filter(p=>p.bitti).length;s=(p?`<b>${p.es}</b><span class="${p.tur==1?'kr':p.tur==2?'ac':''}">${p.tur==1?'Kırılgan':p.tur==2?'Acil':''}</span><br>${p.ad}, ${p.mah}<br>`:'<b>Benzinliğe gidiyorsun</b><br>')+`<i>${b}/${P.length} paket</i><i class="${p&&zam>p.son?'gec':''}">${p?(zam>p.son?'Gecikti':sre(p.son-zam)):''}</i>${p?`<i>Sağlam %${round(p.sag)}</i>`:''}`}else if(durum=='don')s=`<b>${hedefTur=='benzin'?'Benzinliğe gidiyorsun':'Bütün paketler bitti'}</b><br>Depoya dön, günü kapat`;
if(s!=gs){gs=s;$('gor').innerHTML=s;$('gor').hidden=!s}$('par').textContent=tl(K.para);const y=$('ykt').firstChild;y.style.width=K.yakit*100+'%';y.style.background=K.yakit<.2?'#d3222a':'#f0a51e'}
let mz=0;function mesaj(t){$('msj').textContent=t;$('msj').hidden=false;mz=3.6}
function cin(n){const C=surus.C();if(!C||C.state!='running')return;[659,880,1175].slice(0,n+1).forEach((f,i)=>{const o=C.createOscillator(),g=C.createGain(),t=C.currentTime+i*.11;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(g).connect(surus.N().ana);o.start(t);o.stop(t+.55)})}

// ---------- mini harita
const mc=$('mini'),mx=mc.getContext('2d'),YR=['#f7b23b','#f7b23b','#ffd166','#fff','#fff','#e8edf4','#cfd8e4'];
function mini(){const d=min(devicePixelRatio||1,2),W=mc.clientWidth;if(!W)return;if(mc.width!=round(W*d))mc.width=mc.height=round(W*d);const g=mx,w=mc.width,R0=150+min(abs(A.v)*5,110),o=w/2/R0,al=.62;g.setTransform(1,0,0,1,0,0);g.fillStyle='#8fa394';g.fillRect(0,0,w,w);
const q=new Set,r=Math.ceil(R0*1.35/50);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const l=yolIz.get(hk(A.x+i*50,A.z+j*50));if(l)for(let k=0;k<l.length;k+=2)if(l[k].k<=6)q.add(l[k])}
g.translate(w/2,w*al);g.rotate(A.a);g.scale(o,o);g.translate(-A.x,-A.z);g.lineCap=g.lineJoin='round';const L=[...q].sort((a,b)=>b.k-a.k);for(const f of[0,1])for(const y of L){if(!f&&y.k>5)continue;g.strokeStyle=f?YR[y.k]:'#64766b';g.lineWidth=(y.w+(f?1.5:5))*(y.k>4?.9:1);g.beginPath();const p=y.p;g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
if(RT){g.strokeStyle='#1560e0';g.lineWidth=9;g.beginPath();g.moveTo(A.x,A.z);for(let i=RT.i+1;i<RT.l.length&&RT.l[i].t<RT.s+900;i++)g.lineTo(RT.l[i].x,RT.l[i].z);g.stroke()}
g.setTransform(1,0,0,1,0,0);const nk=(x,z,r,t,e,kn)=>{const dx=(x-A.x)*o,dz=(z-A.z)*o,c=cos(A.a),s=sin(A.a);let X=w/2+dx*c-dz*s,Y=w*al+dx*s+dz*c;const m=11*d;const ic=X>m&&X<w-m&&Y>m&&Y<w-m;if(!ic&&!kn)return;const ux=X-w/2,uy=Y-w/2,k=ic?1:min((w/2-m)/abs(ux||1),(w/2-m)/abs(uy||1));if(!ic){X=w/2+ux*k;Y=w/2+uy*k}nokta(g,X,Y,e*d,r,t)};
let eb=null,ed=1e9;for(const b of BNZ){const q=hypot(b.x-A.x,b.z-A.z);if(q<ed){ed=q;eb=b}}for(const b of BNZ)nk(b.x,b.z,'#f08c1e','B',7,b==eb&&K.yakit<.25);for(const p of kalan())if(p!==hedef)nk(p.x,p.z,'#4b8f5f',p.no,7);if(D)nk(D.x,D.z,'#1b4fae','D',8,durum=='don');if(hedef&&hedefTur!='depo')nk(hedef.x,hedef.z,hedefTur=='benzin'?'#f08c1e':'#12a04a',hedefTur=='benzin'?'B':hedef.no,10,1);
g.translate(w/2,w*al);ok(g,d*1.05)}
const nokta=(g,x,y,r,c,t)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill();g.lineWidth=r*.22;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=`800 ${r*1.25}px Overpass,Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+r*.1)},ok=(g,d)=>{g.beginPath();g.moveTo(0,-11*d);g.lineTo(8*d,9*d);g.lineTo(0,5*d);g.lineTo(-8*d,9*d);g.closePath();g.fillStyle='#d3222a';g.fill();g.lineWidth=2*d;g.strokeStyle='#fff';g.stroke()};

// ---------- büyük harita
const bc=$('buy'),bx=bc.getContext('2d'),V={x:0,z:0,s:.2,a:0};const YP=[];for(let k=0;k<=6;k++){const p=new Path2D;for(const y of YOL)if(y.k==k){p.moveTo(y.p[0],y.p[1]);for(let i=2;i<y.p.length;i+=2)p.lineTo(y.p[i],y.p[i+1])}YP.push(p)}
let ist=0;const buyuk=()=>{if(!ist)ist=requestAnimationFrame(()=>{ist=0;bciz()})};
function bciz(){const d=min(devicePixelRatio||1,2),W=innerWidth,Hh=innerHeight,g=bx;if(bc.width!=round(W*d)||bc.height!=round(Hh*d)){bc.width=round(W*d);bc.height=round(Hh*d)}V.s=clamp(V.s,.05,4);V.x=clamp(V.x,sinir[0],sinir[2]);V.z=clamp(V.z,sinir[1],sinir[3]);g.setTransform(d,0,0,d,0,0);g.fillStyle='#dfe5dc';g.fillRect(0,0,W,Hh);g.setTransform(d*V.s,0,0,d*V.s,d*(W/2-V.x*V.s),d*(Hh/2-V.z*V.s));
const x0=V.x-W/2/V.s,x1=V.x+W/2/V.s,z0=V.z-Hh/2/V.s,z1=V.z+Hh/2/V.s;if(V.s>.42){g.fillStyle='#c4c6c2';g.beginPath();for(const b of BI){if(b.bx<x0||b.ax>x1||b.bz<z0||b.az>z1)continue;const r=b.r[0];g.moveTo(r[0],r[1]);for(let i=2;i<r.length;i+=2)g.lineTo(r[i],r[i+1]);g.closePath()}g.fill()}
g.lineCap=g.lineJoin='round';const ks=V.s<.1?4:V.s<.2?5:6;for(const f of[0,1])for(let k=ks;k>=0;k--){if(!f&&k>4&&V.s<.4)continue;const w=max([15,13,12,10,9,6.5,4.5][k],[3,3,2.6,2,1.7,1,.8][k]/V.s);g.lineWidth=f?w:w+2.2/V.s;g.strokeStyle=f?['#f3a536','#f3a536','#fbd06a','#fff','#fff','#fff','#f3f3f0'][k]:'#a9b0a8';g.stroke(YP[k])}
if(RT){g.strokeStyle='#1560e0';g.lineWidth=max(7,4.5/V.s);g.beginPath();g.moveTo(A.x,A.z);for(let i=RT.i+1;i<RT.l.length;i++)g.lineTo(RT.l[i].x,RT.l[i].z);g.stroke()}
g.setTransform(d,0,0,d,0,0);const px=(x,z)=>[W/2+(x-V.x)*V.s,Hh/2+(z-V.z)*V.s];g.textAlign='center';g.textBaseline='middle';const dl=[];const ya=(t,x,y,f,c,h)=>{g.font=f;const w=g.measureText(t).width/2+5;if(x<-w||x>W+w||y<0||y>Hh||dl.some(q=>abs(q[0]-x)<q[2]+w&&abs(q[1]-y)<q[3]+h))return;dl.push([x,y,w,h]);g.lineWidth=4;g.strokeStyle='#ffffffe0';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)};
if(V.s<.9)for(const m of HM)ya(m[0],...px(m[1],m[2]),'800 15px Overpass,Arial','#0b3f91',10);if(V.s>.32)for(const e of etiketler)if(e.c=='s'&&e.x>x0&&e.x<x1&&e.z>z0&&e.z<z1&&(e.p<5||V.s>.75))ya(e.t,...px(e.x,e.z),'600 13px Overpass,Arial','#33415a',9);
for(const b of BNZ)nokta(g,...px(b.x,b.z),10,'#f08c1e','B');if(D)nokta(g,...px(D.x,D.z),14,'#1b4fae','D');for(const p of P)if(durum!='bos')nokta(g,...px(p.x,p.z),p===hedef?17:13,p.bitti?'#98a29b':p===hedef?'#12a04a':'#4b8f5f',p.bitti?'✓':p.no);
g.save();g.translate(...px(A.x,A.z));g.rotate(-A.a);ok(g,1.5);g.restore()}
const parm=new Map;let bs=null;bc.onpointerdown=e=>{bc.setPointerCapture(e.pointerId);parm.set(e.pointerId,[e.clientX,e.clientY]);bs=parm.size==1?[e.clientX,e.clientY]:null};
bc.onpointermove=e=>{const p=parm.get(e.pointerId);if(!p)return;const l=[...parm.values()],on=l.length>1?[hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]),(l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2]:null;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(bs&&hypot(p[0]-bs[0],p[1]-bs[1])>8)bs=null;if(on){const n=hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]),mx=(l[0][0]+l[1][0])/2,my=(l[0][1]+l[1][1])/2,wx=V.x+(on[1]-innerWidth/2)/V.s,wz=V.z+(on[2]-innerHeight/2)/V.s;V.s=clamp(V.s*n/max(20,on[0]),.05,4);V.x=wx-(mx-innerWidth/2)/V.s;V.z=wz-(my-innerHeight/2)/V.s}else{V.x-=dx/V.s;V.z-=dy/V.s}buyuk()};
bc.onpointerup=bc.onpointercancel=e=>{parm.delete(e.pointerId);if(bs&&e.type=='pointerup'){let b=null,bd=30;const dn=(o,t)=>{const D0=hypot(innerWidth/2+(o.x-V.x)*V.s-e.clientX,innerHeight/2+(o.z-V.z)*V.s-e.clientY);if(D0<bd){bd=D0;b=[o,t]}};for(const p of kalan())dn(p,'paket');for(const o of BNZ)dn(o,'benzin');if(D)dn(D,'depo');bkart(b)}bs=null};
bc.addEventListener('wheel',e=>{e.preventDefault();const k=Math.exp(-e.deltaY*.0015),wx=V.x+(e.clientX-innerWidth/2)/V.s,wz=V.z+(e.clientY-innerHeight/2)/V.s;V.s=clamp(V.s*k,.05,4);V.x=wx-(e.clientX-innerWidth/2)/V.s;V.z=wz-(e.clientY-innerHeight/2)/V.s;buyuk()},{passive:false});
function bkart(b){const k=$('bk');k.hidden=!b;if(!b)return;const[o,t]=b,u=hypot(o.x-A.x,o.z-A.z);k.replaceChildren();const h=document.createElement('b'),p=document.createElement('p'),n=document.createElement('button');h.textContent=t=='paket'?`${o.no}. ${o.es}`:t=='depo'?'Kargo deposu':o.ad;p.textContent=(t=='paket'?`${o.ad}, ${o.mah}. ${tl(o.para)}. `:t=='depo'?`${o.ad}. `:'Yakıt alabilirsin. ')+`Kuş uçuşu ${mt(u)}.`;n.textContent='Buraya git';n.onclick=()=>{hedefSec(o,t);haritaKapa()};k.append(h,p,n)}
let hacik=false;function haritaAc(){hacik=true;$('bharita').hidden=false;V.x=A.x;V.z=A.z;V.s=.35;const l=[...kalan(),A];if(l.length>1){const xs=l.map(p=>p.x),zs=l.map(p=>p.z),a=min(...xs),b=max(...xs),e=min(...zs),f=max(...zs);V.x=(a+b)/2;V.z=(e+f)/2;V.s=min(1,(innerWidth-70)/(b-a+1),(innerHeight-230)/(f-e+1))}bkart();buyuk()}function haritaKapa(){hacik=false;$('bharita').hidden=true}
$('mini').onclick=haritaAc;$('bkp').onclick=haritaKapa;$('bnr').onclick=()=>{V.x=A.x;V.z=A.z;V.s=.9;buyuk()};addEventListener('resize',()=>hacik&&buyuk());

// ---------- her kare
let mT=0,zT=0;function kare(dt){sm.uniforms.t.value=(sm.uniforms.t.value+dt*1.1)%1;kut.rotation.y+=dt*1.2;const dz=durum=='bos'||hacik;surus.dondur=dz;if(dz)return;
zam+=durum=='dagit'?dt:0;const yol=abs(A.v)*dt;K.yakit=max(0,K.yakit-yol/(12000*(1+K.depo*.4)));A.bosDepo=K.yakit<=0;
if(RT){const l=RT.l;let bd=1e9,bi=RT.i,bt=RT.s;for(let i=max(0,RT.i-2);i<min(l.length-1,RT.i+16);i++){const a=l[i],b=l[i+1],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((A.x-a.x)*dx+(A.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=hypot(a.x+dx*t-A.x,a.z+dz*t-A.z);if(d<bd-.01){bd=d;bi=i;bt=a.t+(b.t-a.t)*t}}RT.i=bi;RT.s=bt;yT-=dt;if(bd>17+(l[bi].y?l[bi].y.w/2:0)&&yT<0)rotaKur();seritKur()}else if(hedef&&(yT-=dt)<0)rotaKur(),yT=2;
if(hedef){const d=hypot(A.x-hedef.x,A.z-hedef.z);sut.material.uniforms.o.value=clamp((d-14)/16,0,1);sut.visible=d>14;kut.visible=hedefTur=='paket'&&d>12;const ic=d<(hedefTur=='paket'?6.5:9);if(ic&&abs(A.v)<1.2){bek+=dt;dol.material.opacity=.2+.5*min(1,bek/1.3);if(bek>1.3){bek=0;dol.material.opacity=.2;if(hedefTur=='paket')teslim(hedef);else if(hedefTur=='depo'){if(durum=='don')bitir();else hedefSec(null)}else yakitAl()}}else{bek=0;dol.material.opacity=.2}
if(hedefTur=='paket'&&ic&&abs(A.v)>1.2&&mz<=0)mesaj('Fren yap, dairede dur')}
if((mT-=dt)<0){mT=.07;mini();if((zT=(zT+1)%4)==0){tarif();gorev();if(K.yakit<.15&&!kare.u){kare.u=1;mesaj('Yakıt azaldı. Haritada B işaretli benzinliğe uğra.')}if(K.yakit>.3)kare.u=0}}
if(mz>0&&(mz-=dt)<=0)$('msj').hidden=true;if((kare.y=(kare.y||0)+dt)>8){kare.y=0;yaz()}}
function yakitAl(){const f=(1-K.yakit)*240,o=min(f,K.para);K.yakit=f<5?1:min(1,max(.35,K.yakit+(1-K.yakit)*o/f));K.para-=round(min(o,K.para));yaz();cin(1);mesaj(`Yakıt alındı, -${tl(o)}`);if(durum=='dagit'||durum=='don'){sonraki();cevir()}else hedefSec(null)}
return{P0:()=>P,kare,rota,tut,K,D,BNZ,basla,sonraki,haritaAc,haritaKapa,paketler,teslim,bitir,get P(){return P},get hedef(){return hedef},get RT(){return RT},get durum(){return durum},mini,tarif,gorev,
gir(ilk){if(durum=='bos'||ilk){surus.koy(D.x,D.z,A.a);durum='bos'}panel();gr.visible=!!hedef;ser.visible=!!RT;gorev();tarif();mini();if(durum=='bos')$('nav').hidden=true},cik(){gr.visible=ser.visible=false;haritaKapa()}}}
