// Kıraç 3B harita. Birim metre; x doğu, z güney, y yukarı.
import * as T from './three.js';
import{kur as arabaKur}from'./surus.js';
import{kargo as kargoKur}from'./kargo.js';
const $=i=>document.getElementById(i), V3=T.Vector3, {min,max,floor,round,hypot,sin,cos,PI,abs}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=s=>{let t=(s*2654435761)>>>0;return()=>{t=(t+0x6D2B79F5)>>>0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return((r^r>>>14)>>>0)/4294967296}};
const durum=(p,t)=>{$('yb').style.width=p+'%';if(t)$('yt').textContent=t};
const bekle=()=>new Promise(r=>setTimeout(r));

// ---------- veri
const ad=['binalar','yollar','alanlar','noktalar','mahalleler','arazi'], TOP=3.75e6; let inen=0;
async function al(n){const r=await fetch(n+'.json');if(!r.ok)throw Error(n);const rd=r.body.getReader(),p=[];for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);inen+=value.length;durum(min(60,inen/TOP*60))}return JSON.parse(await new Blob(p).text())}
let D,ESY,DKR;try{const im=new Image;im.src='gok/doku.jpg';[D,ESY]=await Promise.all([Promise.all(ad.map(al)),al('esya'),im.decode()]);DKR=im}catch(e){durum(3,'Harita verisi inmedi. İnterneti kontrol edip sayfayı yenile.');throw e}
const[HB,HY,HA,HN,HM,HZ]=D;
const[X0,Z0,ST,NX,NZ,GW,GH]=HZ[0], YZ=new Float32Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)YZ[j*NX+i]=HZ[j+1][i]/10;
// arazi üçgenleriyle birebir aynı yükseklik
function yer(x,z){let u=clamp((x-X0)/ST,0,NX-1.001),v=clamp((z-Z0)/ST,0,NZ-1.001);const i=floor(u),j=floor(v);u-=i;v-=j;const k=j*NX+i,a=YZ[k],b=YZ[k+1],c=YZ[k+NX],d=YZ[k+NX+1];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}

// ---------- sahne
const cv=$('c'), R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(min(devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
// renk ayarı: ACES + kontrast, doygunluk, gölge/ışık tonu. Ayar numarası pozlamanın onlar basamağında taşınır
{const k='tonemapping_pars_fragment',e=/vec3 CustomToneMapping\(\s*vec3 color\s*\)\s*\{\s*return color;\s*\}/;if(!e.test(T.ShaderChunk[k]))console.error('renk ayarı uygulanamadı');T.ShaderChunk[k]=T.ShaderChunk[k].replace(e,`
vec3 renkAyar(vec3 g){float n=floor(toneMappingExposure/10.+.001);if(n>2.5)return g;vec3 go,is;float kn,dy;
if(n<.5){go=vec3(-.022,.004,.034);is=vec3(.04,.012,-.04);kn=.24;dy=1.1;}else if(n<1.5){go=vec3(.012,-.012,.04);is=vec3(.075,.012,-.075);kn=.22;dy=1.08;}else{go=vec3(-.012,.004,.026);is=vec3(-.012,.004,.012);kn=.12;dy=.8;}
g=clamp(g,0.,1.);g=mix(g,g*g*(3.-2.*g),kn);float l=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(l),g,dy);float a=smoothstep(.0,.75,l);g+=mix(go,is,a)*(1.-abs(l*2.-1.)*.45);return clamp(g,0.,1.);}
vec3 CustomToneMapping(vec3 color){float e=mod(toneMappingExposure,10.);vec3 c=ACESFilmicToneMapping(color*(e/toneMappingExposure));return pow(renkAyar(pow(max(c,0.),vec3(1./2.2))),vec3(2.2));}`)}
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace(/mix\(\s*gl_FragColor\.rgb,\s*fogColor,\s*fogFactor\s*\)/,'mix(gl_FragColor.rgb,SISR,fogFactor)').replace('#ifdef USE_FOG','#ifdef USE_FOG\n#ifdef TONE_MAPPING\n#define SISR renkAyar(fogColor)\n#else\n#define SISR fogColor\n#endif');
R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=1.12;
const S=new T.Scene(), cam=new T.PerspectiveCamera(50,1,1,20000), PUS=new T.Color('#c3d6e4');
S.background=PUS;S.fog=new T.Fog(PUS,500,3000);
const gkI=new T.HemisphereLight('#cfe3f7','#a08e74',1.55);S.add(gkI);
let mod,kirli,sg=[1e9,0,0];
const gun=new T.DirectionalLight('#ffe9c8',3.1), GY=new V3(-.52,.62,.42).normalize();
gun.castShadow=true;gun.shadow.mapSize.setScalar(min(3072,R.capabilities.maxTextureSize));gun.shadow.bias=-.0006;gun.shadow.normalBias=.35;S.add(gun,gun.target);
const gokU={g:{value:GY},gz:{value:null},u0:{value:0},gn:{value:new V3},sis:{value:new T.Color},e:{value:0}},GOKF=`varying vec3 d;uniform vec3 g,gn,sis;uniform sampler2D gz;uniform float u0,e;
void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec2 u=vec2(fract((atan(q.z,q.x)-atan(g.z,g.x))/6.2831853+u0),1.-acos(min(y,1.))/1.5707963);
vec3 c=texture2D(gz,vec2(u.x,clamp(u.y,.004,.998))).rgb;float s=max(dot(q,g),0.);
if(e>.5){c=pow(c,vec3(2.2))*1.5+gn*(smoothstep(.965,.995,s)*9.+pow(s,6.)*.5);if(q.y<0.)c=mix(pow(sis,vec3(2.2))*.7,vec3(.13,.125,.12),smoothstep(0.,-.12,q.y));gl_FragColor=vec4(c,1.);return;}
c+=gn*(pow(s,10.)*.1+pow(s,1400.)*.8);c=mix(sis,c,smoothstep(-.005,.13,q.y));
#ifdef TONE_MAPPING
c=renkAyar(c);
#endif
gl_FragColor=vec4(c,1.);}`;
const gok=new T.Mesh(new T.SphereGeometry(1,24,14),new T.ShaderMaterial({side:1,depthWrite:false,depthTest:false,fog:false,uniforms:gokU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',fragmentShader:GOKF}));
gok.frustumCulled=false;gok.renderOrder=-10;S.add(gok);
// ad, dosya, güneşin resimdeki yeri, güneş yüksekliği°, güneş rengi+gücü, gök ışığı+yer+gücü, ufuk/sis, güneş çevresi
const HAVA=[['Sinema','sinema',0.5947,44,'#ffdca8',3.5,'#bdd6f5','#97805f',2.1,[0.686,0.720,0.755],[1,.85,.6]],
['Gün batımı','gunbatimi',0.605,23,'#ff9d55',4,'#c9bfe0','#9a7354',2.2,[0.682,0.644,0.629],[1,.62,.3]],
['Kapalı hava','kapali',0.4692,52,'#dfe6ea',1.2,'#d2dbe2','#8d897f',2.9,[0.582,0.572,0.562],[0,0,0]],
['Doğal','dogal',0.6001,44,'#ffe9c8',3.1,'#cfe3f7','#a08e74',1.9,[0.814,0.845,0.880],[1,.9,.7]]];
let hava=0;try{hava=clamp(+localStorage.getItem('kirac-hava')||0,0,3)|0}catch(e){}
const gokD=[],pmG=new T.PMREMGenerator(R),csS=new T.Scene;csS.add(new T.Mesh(new T.SphereGeometry(10,32,20),new T.ShaderMaterial({side:1,uniforms:{...gokU,e:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:GOKF})));
async function havaKur(n){hava=n;const h=HAVA[n];$('shv').textContent='Hava: '+h[0];if(!gokD[n])gokD[n]=(async()=>{const t=await new T.TextureLoader().loadAsync('gok/'+h[1]+'.jpg');t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return{t}})();let o;try{o=await gokD[n]}catch(e){gokD[n]=null;return}if(hava!=n)return;
const y=h[3]*PI/180,a=Math.atan2(.42,-.52);GY.set(cos(a)*cos(y),sin(y),sin(a)*cos(y));gokU.gz.value=o.t;gokU.u0.value=h[2];gokU.sis.value.setRGB(...h[9]);gokU.gn.value.set(...h[10]);gun.color.set(h[4]);gun.intensity=h[5];gkI.color.set(h[6]);gkI.groundColor.set(h[7]);gkI.intensity=h[8];S.fog.color.setRGB(...h[9]);
if(!o.e)o.e=pmG.fromScene(csS,.01).texture;S.environment=o.e;R.toneMappingExposure=1.12+n*10;sg[0]=1e9;kirli=3}

// ---------- gerçek yüzey dokuları (RG normal, B ton): 0 sıva, 1 sac, 2 kiremit, 3 çim, 4 kaldırım
const dkU={value:null},aoU={value:null};{const n=1024,k=document.createElement('canvas');k.width=n;k.height=n*5;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(DKR,0,0);const t=new T.DataArrayTexture(new Uint8Array(g.getImageData(0,0,n,n*5).data.buffer),n,n,5);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=min(8,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;dkU.value=t;k.width=1;DKR=null}
const AOG='uniform highp sampler2DArray dkt;uniform sampler2D ao;const vec4 aoS=vec4('+[X0,Z0,1/((NX-1)*ST),1/((NZ-1)*ST)].map(v=>v.toFixed(8)).join()+');float aoZ(vec2 p){return texture2D(ao,(p-aoS.xy)*aoS.zw).r;}vec3 dokuN(vec3 n,vec3 t,vec3 b,vec2 v){return normalize(n+(viewMatrix*vec4(t*v.x+b*v.y,0.)).xyz);}\n';
// ---------- zemin: alanlar dokuya boyanır
const poly=(g,a,s,ox,oz)=>{g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo((a[i]-ox)*s,(a[i+1]-oz)*s);g.closePath()};
function rings(b){return b._r||(b._r=b.slice(4).map(r=>{const o=[r[0]/10,r[1]/10];let x=r[0],z=r[1];for(let i=2;i<r.length;i+=2)o.push((x+=r[i])/10,(z+=r[i+1])/10);return o}))}
{const w=2048,h=2400,k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.setTransform(w/((NX-1)*ST),0,0,h/((NZ-1)*ST),0,0);g.translate(-X0,-Z0);g.lineJoin='round';g.fillStyle=g.strokeStyle='#fff';const p=new Path2D;for(const b of HB){if(b[1]<28)continue;const a=rings(b)[0];p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);p.closePath()}for(const[l,o]of[[15,.13],[8,.2],[4,.3]]){g.globalAlpha=o;g.lineWidth=l;g.stroke(p)}g.globalAlpha=1;g.fill(p);const d=g.getImageData(0,0,w,h).data,o=new Uint8Array(w*h);for(let i=0;i<o.length;i++)o[i]=d[i*4];k.width=1;const t=new T.DataTexture(o,w,h,T.RedFormat);t.unpackAlignment=1;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;aoU.value=t}
{const w=3072,h=3600,k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d'),s=w/((NX-1)*ST),sz=h/((NZ-1)*ST);
g.fillStyle='#a39f80';g.fillRect(0,0,w,h);const q=rnd(5);for(let i=0;i<5000;i++){g.fillStyle=['#9da06c22','#b9ac8433','#8d976322','#c2b59433'][i&3];const a=8+q()*60;g.beginPath();g.ellipse(q()*w,q()*h,a,a*.6,q()*3,0,7);g.fill()}
g.setTransform(1,0,0,sz/s,0,0);
g.lineJoin='round';
for(const[t,r]of[[60,'#a8a29255'],[30,'#a6a09488'],[14,'#a39e96cc']]){g.fillStyle=g.strokeStyle=r;g.lineWidth=t*s;g.beginPath();for(const b of HB){const a=rings(b)[0];g.moveTo((a[0]-X0)*s,(a[1]-Z0)*s);for(let i=2;i<a.length;i+=2)g.lineTo((a[i]-X0)*s,(a[i+1]-Z0)*s);g.closePath()}g.stroke()}
const C=[0,'#7f9c55','#8ea65f','#b3a368','#5f7f45','#5a9a52','#c98f63','#b9ab97','#aaa69f','#b59c7c','#7c935c','#8b8b8b','#5a93b5','#5f93ad'];
for(const a of HA){g.fillStyle=g.strokeStyle=C[a[0]];if(a[0]==13){g.lineWidth=5*s;g.beginPath();for(let i=0;i<a[2].length;i+=2)g.lineTo((a[2][i]-X0)*s,(a[2][i+1]-Z0)*s);g.globalAlpha=.8;g.stroke()}else{g.globalAlpha=a[0]==8||a[0]==7?.55:.92;poly(g,a[2],s,X0,Z0);g.fill();if(a[0]==5){g.globalAlpha=.8;g.strokeStyle='#fff';g.lineWidth=1;g.stroke()}}g.globalAlpha=1}
const tx=new T.CanvasTexture(k);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
const P=new Float32Array(NX*NZ*3),U=new Float32Array(NX*NZ*2),I=new Uint32Array((NX-1)*(NZ-1)*6);let n=0;
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;P[k*3]=X0+i*ST;P[k*3+1]=YZ[k];P[k*3+2]=Z0+j*ST;U[k*2]=i/(NX-1);U[k*2+1]=1-j/(NZ-1);if(i<NX-1&&j<NZ-1){I[n++]=k;I[n++]=k+NX;I[n++]=k+1;I[n++]=k+1;I[n++]=k+NX;I[n++]=k+NX+1}}
const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('uv',new T.BufferAttribute(U,2));G.setIndex(new T.BufferAttribute(I,1));G.computeVertexNormals();
const m=new T.MeshLambertMaterial({map:tx});m.onBeforeCompile=s=>{s.uniforms.dkt=dkU;s.uniforms.ao=aoU;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 wp;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position.xz;');
s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 wp;vec2 eg=vec2(0.);\n'+GURULTU+AOG).replace('#include <map_fragment>','#include <map_fragment>\nfloat fd=1./(1.+length(fwidth(wp))*1.2);diffuseColor.rgb*=1.+(vn(wp*.35)-.5)*.22+((vn(wp*2.3)-.5)*.3+(vn(wp*9.)-.5)*.25)*fd;{float mk=1./(1.+length(fwidth(wp))*3.);vec4 t=texture(dkt,vec3(wp/2.7,3.)),t2=texture(dkt,vec3(mat2(.8,.6,-.6,.8)*wp/7.3,3.));diffuseColor.rgb*=mix(1.,t.b*1.15+t2.b*.85,mk*.85);eg=((t.rg*2.-1.)*.8+(t2.rg*2.-1.)*.5)*mk;}diffuseColor.rgb*=1.-.55*aoZ(wp);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=dokuN(normal,vec3(1.,0.,0.),vec3(0.,0.,-1.),eg);')};
var zemin=new T.Mesh(G,m);zemin.receiveShadow=true;zemin.renderOrder=0;S.add(zemin);
// harita kenarı uçurum gibi durmasın
const e=new T.Mesh(new T.PlaneGeometry(60000,60000),new T.MeshLambertMaterial({color:'#a3a07c'}));e.rotation.x=-PI/2;e.position.y=2;S.add(e)}
durum(66,'Sokaklar çiziliyor');await bekle();

// ---------- yollar
const yolIz=new Map(), hk=(x,z)=>(floor(x/50)+500)*4096+floor(z/50)+500;
const YOL=HY.map((r,id)=>{const a=r[4],p=[a[0]/10,a[1]/10];let x=a[0],z=a[1];for(let i=2;i<a.length;i+=2)p.push((x+=a[i])/10,(z+=a[i+1])/10);const y={k:r[0],ad:r[1],kp:r[2]&1,ty:r[2]>>1,w:r[3]/10,p};
for(let i=0;i<p.length-2;i+=2){const L=hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=max(1,floor(L/25));for(let j=0;j<=n;j++){const k=hk(p[i]+(p[i+2]-p[i])*j/n,p[i+1]+(p[i+3]-p[i+1])*j/n);let c=yolIz.get(k);if(!c)yolIz.set(k,c=[]);if(c[c.length-2]!==y||c[c.length-1]!==i)c.push(y,i)}}return y});
function enYakinYol(x,z,f,lim=90){let b=null,bd=lim;for(let a=-2;a<3;a++)for(let c=-2;c<3;c++){const l=yolIz.get(hk(x+a*50,z+c*50));if(l)for(let i=0;i<l.length;i+=2){const y=l[i],q=l[i+1];if(f&&!f(y))continue;const p=y.p,dx=p[q+2]-p[q],dz=p[q+3]-p[q+1],t=clamp(((x-p[q])*dx+(z-p[q+1])*dz)/(dx*dx+dz*dz||1),0,1),X=p[q]+dx*t,Z=p[q+1]+dz*t,d=hypot(x-X,z-Z);if(d<bd){bd=d;b={y,x:X,z:Z,d,a:Math.atan2(dx,dz)}}}}return b}
class Dolu{constructor(){this.p=[];this.n=[];this.r=[];this.i=[];this.c=0}}
const yk=1200,dolu=[new Map,new Map,new Map];
function serit(kat,y,w,hf,cls,cap){const p=y.p,q=[];for(let i=0;i<p.length;i+=2){if(i){const L=hypot(p[i]-p[i-2],p[i+1]-p[i-1]),n=max(1,Math.ceil(L/9));for(let j=1;j<n;j++)q.push([p[i-2]+(p[i]-p[i-2])*j/n,p[i-1]+(p[i+1]-p[i-1])*j/n])}q.push([p[i],p[i+1]])}
const ck=floor((p[0]-X0)/yk)*64+floor((p[1]-Z0)/yk);let o=dolu[kat].get(ck);if(!o)dolu[kat].set(ck,o=new Dolu);const h=w/2;let v=0;
q.forEach((c,i)=>{const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1;dx/=l;dz/=l;let m=1;if(i&&i<q.length-1){const ex=c[0]-a[0],ez=c[1]-a[1],el=hypot(ex,ez)||1;m=min(1.6,1/max(.4,(ex*dx+ez*dz)/el))}if(i)v+=hypot(c[0]-a[0],c[1]-a[1]);
for(const s of[-1,1]){const x=c[0]-dz*h*m*s,z=c[1]+dx*h*m*s;o.p.push(x,hf?hf(v,x,z):yer(x,z)+.06,z);o.n.push(0,1,0);o.r.push(s*h,v,h,cls)}
if(i){const k=o.c+i*2;o.i.push(k-2,k-1,k,k-1,k+1,k)}});o.c+=q.length*2;
if(cap&&!hf)for(const e of[0,q.length-1]){const[c0,c1]=q[e],b=o.c;o.p.push(c0,yer(c0,c1)+.06,c1);o.n.push(0,1,0);o.r.push(h*.5,0,h,20);for(let j=0;j<14;j++){const x=c0+cos(j*PI/7)*h,z=c1+sin(j*PI/7)*h;o.p.push(x,yer(x,z)+.06,z);o.n.push(0,1,0);o.r.push(h*.5,0,h,20);o.i.push(b,b+1+(j+1)%14,b+1+j)}o.c+=15}}
for(const y of[...YOL].sort((a,b)=>b.k-a.k)){let hf=null;
if(y.kp){const p=y.p,n=p.length;let L=0;for(let i=2;i<n;i+=2)L+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);const a=yer(p[0],p[1]),b=yer(p[n-2],p[n-1]);let mn=1e9,v=0;for(let i=2;i<n;i+=2){for(let t=0;t<=1;t+=.2){const f=(v+t*hypot(p[i]-p[i-2],p[i+1]-p[i-1]))/L;if(f>.3&&f<.7)mn=min(mn,a+(b-a)*f-yer(p[i-2]+(p[i]-p[i-2])*t,p[i-1]+(p[i+1]-p[i-1])*t))}v+=hypot(p[i]-p[i-2],p[i+1]-p[i-1])}const bm=clamp(5.5-mn,0,5.5);
hf=s=>{const f=clamp(s/L,0,1);return a+(b-a)*f+.35+bm*sin(PI*f)};y.hf=hf;serit(2,y,y.w+1,hf,30)}
else{if(y.k>=2&&y.k<=6&&y.k!=6)serit(0,y,y.w+3.4,null,21,1);serit(1,y,y.w,null,y.k,y.k<9)}}
var GURULTU;
// asfalt: T1 taş dokusu (rg eğim, b renk; 2.6 m), T2 çatlak/yama/leke (r,g,b; 11 m), ikisi de döşenebilir
const ASF=(()=>{const n=1024,q=rnd(77),h=new Float32Array(n*n).fill(.42),c=new Float32Array(n*n).fill(.5);
for(let i=0;i<62000;i++){const x=q()*n,y=q()*n,s=1.1+q()*q()*4.6,t=q(),e=.7+q()*.6,k=t<.12?.95:t<.3?.72:t<.72?.5:.3,R2=Math.ceil(s*1.3);for(let v=-R2;v<=R2;v++)for(let u=-R2;u<=R2;u++){const d=hypot(u*e,v/e)/s;if(d<1){const j=((y+v|0)&1023)*n+((x+u|0)&1023),z=.45+.55*Math.sqrt(1-d*d);if(z>h[j]||t>.9){h[j]=z;c[j]=k+(q()-.5)*.06}}}}
const D=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=h[y*n+((x+1)&1023)]-h[y*n+((x-1)&1023)],dy=h[((y+1)&1023)*n+x]-h[((y-1)&1023)*n+x];D[i*4]=clamp(128-dx*105,0,255);D[i*4+1]=clamp(128-dy*105,0,255);D[i*4+2]=clamp((c[i]*.72+h[i]*.34-.07)*255,0,255);D[i*4+3]=255}
const t1=new T.DataTexture(D,n,n,T.RGBAFormat);
const k=document.createElement('canvas');k.width=k.height=n;const g=k.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,n,n);g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';
const her=f=>{for(const a of[-n,0,n])for(const b of[-n,0,n]){g.save();g.translate(a,b);f();g.restore()}};
for(let i=0;i<9;i++){const x=q()*n,y=q()*n,s=30+q()*110,o=.12+q()*.3;her(()=>{const e=g.createRadialGradient(x,y,0,x,y,s);e.addColorStop(0,`rgba(0,0,255,${o})`);e.addColorStop(1,'rgba(0,0,255,0)');g.fillStyle=e;g.fillRect(x-s,y-s,s*2,s*2)})}
for(let i=0;i<3;i++){const x=q()*n,y=q()*n,w=90+q()*150,b=80+q()*230,a=(q()-.5)*.2;her(()=>{g.translate(x,y);g.rotate(a);g.fillStyle='rgba(0,150,0,1)';g.fillRect(-w/2,-b/2,w,b);g.strokeStyle='rgba(150,0,0,1)';g.lineWidth=4;g.strokeRect(-w/2,-b/2,w,b)})}
const cat=(x,y,a,l,w,d)=>{const p=[[x,y]];let sp=0;for(let i=0;i<l;i++){const e=(q()-.5)*.9-sp*.22;sp+=e;a+=e;x+=cos(a)*9;y+=sin(a)*9;p.push([x,y]);if(d&&q()<.075)cat(x,y,a+(q()<.5?-1:1)*(.6+q()*.7),l*.35,w*.65,d-1)}her(()=>{g.strokeStyle='rgba(235,0,0,.9)';g.lineWidth=w;g.beginPath();p.forEach(v=>g.lineTo(...v));g.stroke();g.strokeStyle='rgba(70,0,0,.5)';g.lineWidth=w*4;g.stroke()})};
for(let i=0;i<9;i++)cat(q()*n,q()*n,q()*6.3,30+q()*55,1.3+q()*1.5,2);
const t2=new T.CanvasTexture(k);for(const t of[t1,t2]){t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true}return[{value:t1},{value:t2}]})();
const yolMat=(o)=>{const m=new T.MeshLambertMaterial({color:'#fff',...o});m.onBeforeCompile=s=>{s.uniforms.dkt=dkU;s.uniforms.ao=aoU;s.uniforms.t1=ASF[0];s.uniforms.t2=ASF[1];s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 r;varying vec4 vr;varying vec2 wp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvr=r;wp=position.xz;');
s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vr;varying vec2 wp;uniform sampler2D t1,t2;vec2 eg=vec2(0.);\n'+GURULTU+AOG).replace('#include <map_fragment>',`
float c=floor(vr.w+.5),fw=max(fwidth(vr.x),.004),ax=abs(vr.x),px=length(fwidth(wp)),yk=1./(1.+px*9.);vec3 k;
if(c==21.){k=vec3(.43,.415,.39);vec4 kt=texture(dkt,vec3(vec2(vr.y,vr.x)/1.9,4.));k*=mix(1.,kt.b*2.,.35+.65*yk);eg=(kt.rg*2.-1.)*yk*.9;
float kn=vr.z-1.7;k=mix(k,vec3(.55,.54,.52),smoothstep(kn-.02,kn,ax)*(1.-smoothstep(kn+.17,kn+.19,ax)));k=mix(k,vec3(.07),.75*(1.-smoothstep(kn-.03,kn,ax)));k*=1.+(vn(wp*.4)-.5)*.3+(vn(wp*11.)-.5)*.2*yk;}
else if(c==7.)k=vec3(.42,.35,.26)*(1.+(vn(wp*.7)-.5)*.4+(vn(wp*7.)-.5)*.4*yk);
else if(c==8.||c==9.){k=c==8.?vec3(.45,.37,.32):vec3(.46,.44,.4);vec2 b=wp*vec2(5.,10.);b.x+=.5*mod(floor(b.y),2.);vec2 e=abs(fract(b)-.5);k*=1.-.35*smoothstep(.42,.5,max(e.x,e.y))*max(0.,1.-px*12.);k*=1.+(vn(wp*.5)-.5)*.25;}
else{
vec2 w2=mat2(.819,.574,-.574,.819)*wp;vec4 a=texture2D(t1,wp/2.6),b=texture2D(t1,w2/3.7+.37);float ks=smoothstep(.35,.65,vn(wp*.6));vec4 ta=mix(a,b,ks);vec3 h=texture2D(t2,w2/11.).rgb,h2=texture2D(t2,wp/17.3+.21).rgb;
float yas=vn(wp*.013+7.),bolge=step(.52,vh(floor(vec2(vr.y/41.,c+vr.z))));vec3 taze=vec3(.07,.072,.077),eski=vec3(.158,.159,.161);k=mix(taze,eski,clamp(.3+yas*.75+(c<=2.?-.12:.06),0.,1.));
k*=mix(1.,.42+1.16*ta.b,.35+.65*yk);k*=1.+(vn(wp*.09)-.5)*.34+(vn(wp*.45)-.5)*.2;
k*=1.-.4*h.g*(.5+.5*yk);k*=1.-.4*h.b-.25*h2.b;float ct=max(h.r*smoothstep(.38,.6,vn(wp*.05+3.)),h2.r*.8*smoothstep(.5,.7,vn(wp*.07+20.)));if(c<=2.)ct*=.45;k*=1.-.78*ct;
if(c<20.||c==30.){float se=c<=2.?vr.z*2./3.:vr.z,m=c<=2.?abs(mod(vr.x+vr.z,se)-se*.5):abs(ax-vr.z*.5),iz=exp(-pow((m-.78)/.3,2.));float uzk=.25+.75/(1.+px*14.);k*=1.-.17*iz*uzk;k*=1.+.08*uzk*exp(-pow(m/.35,2.));
float kr=vr.z-ax;k=mix(k,vec3(.19,.18,.16),.5*uzk*(1.-smoothstep(0.,.55+.5*vn(wp*1.3),kr)));
k*=1.-.4*uzk*(1.-smoothstep(.012,.02+fw,abs(vr.x-.02*sin(vr.y*.7))))*step(3.,c)*step(c,6.);
if(c>=3.&&c<=6.){float s=floor(vr.y/34.),o=vh(vec2(s,vr.z+c));vec2 e=vec2(vr.x-(o-.5)*vr.z*.9,(fract(vr.y/34.)-.5)*34.);float d=length(e);if(d<.5&&o>.3){vec2 z=abs(fract(e*9.)-.5);vec3 dm=vec3(.1,.095,.09)*(1.+.7*step(.3,max(z.x,z.y)));k=mix(k,k*.5,1.-smoothstep(.36,.44,d));k=mix(k,dm,1.-smoothstep(.31,.325,d));}}}
if(c==30.)k=mix(k,vec3(.5,.49,.47),step(vr.z-.5,ax));
if(c<=4.){float a1=1.-smoothstep(.3,.9,fw),d,asn=smoothstep(.18,.5,vn(wp*3.)*.6+ta.b*.6);if(c<=2.){d=abs(ax-vr.z/3.);float e=1.-smoothstep(.06,.07+fw,abs(ax-vr.z+.4));k=mix(k,vec3(.62,.61,.57),e*a1*asn*.9);}else d=ax;
float l=(1.-smoothstep(.06,.07+fw,d))*step(fract(vr.y/9.),.4);k=mix(k,vec3(.66,.65,.61),l*a1*asn*.92);}
eg=((a.rg*(1.-ks)+b.rg*ks)*2.-1.)*yk*1.25;}
if(c<29.)k*=1.-.5*aoZ(wp);diffuseColor.rgb=k;`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(normal+(viewMatrix*vec4(eg.x,0.,eg.y,0.)).xyz);')};return m};
GURULTU='float vh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+1.),f.x),f.y);}\n';
dolu.forEach((mp,kat)=>{const m=yolMat(kat<2?{depthWrite:false,transparent:false,polygonOffset:true,polygonOffsetFactor:-3-kat*2,polygonOffsetUnits:-12-kat*8}:{side:2});for(const o of mp.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3));g.setAttribute('r',new T.Float32BufferAttribute(o.r,4));g.setIndex(o.i);const e=new T.Mesh(g,m);e.receiveShadow=true;e.castShadow=kat==2;e.renderOrder=1+kat;S.add(e)}mp.clear()});
durum(74,'Binalar yükseliyor');await bekle();

// ---------- binalar
const RENK=['#e9dcc3','#dcc7a4','#e6d2b5','#d9b89a','#efe7d8','#cfd0c9','#d8c9c0','#e0b99b','#c9b79c','#eadfc9','#d2a98d','#dfe0d8','#c8cfc6','#e3cfa8','#bfc6cc','#d9a98f'].map(c=>new T.Color(c)),
SAN=['#c9ccce','#b7c0c6','#d5d2c8','#a9b4ba','#c4bcae','#93a5b3'].map(c=>new T.Color(c)), OFIS=['#b9c4cc','#cfd3d4','#a7b3bd','#d8d2c6'].map(c=>new T.Color(c)),
CATI=['#a4553c','#b0613f','#8f4a38','#b56d4b','#9c5844'].map(c=>new T.Color(c)), DUZ=['#9b948b','#a8a198','#8a857f','#b1a898'].map(c=>new T.Color(c));
const bIz=new Map(), bk=(x,z)=>(floor(x/40)+500)*4096+floor(z/40)+500;
const BI=HB.map((b,id)=>{const r=rings(b),a=r[0];let ax=1e9,az=1e9,bx=-1e9,bz=-1e9,y=1e9,ym=0,A=0;const n=a.length;for(let i=0;i<n;i+=2){const x=a[i],z=a[i+1],h=yer(x,z),k=(i+2)%n;ax=min(ax,x);bx=max(bx,x);az=min(az,z);bz=max(bz,z);y=min(y,h);ym+=h/(n/2);A+=(x*a[k+1]-a[k]*z)/2}
const o={id,t:b[0]&7,d:b[0]>>3,h:b[1]/10,s:b[2],ad:b[3]||'',r,ax,az,bx,bz,x:(ax+bx)/2,z:(az+bz)/2,y,ust:ym+b[1]/10,A:abs(A)};for(let i=floor(ax/40);i<=floor(bx/40);i++)for(let j=floor(az/40);j<=floor(bz/40);j++){const k=(i+500)*4096+j+500;let c=bIz.get(k);if(!c)bIz.set(k,c=[]);c.push(o)}return o});
const icinde=(a,x,z)=>{let c=false;for(let i=0,j=a.length-2;i<a.length;j=i,i+=2)if((a[i+1]>z)!=(a[j+1]>z)&&x<(a[j]-a[i])*(z-a[i+1])/(a[j+1]-a[i+1])+a[i])c=!c;return c};
const binaAt=(x,z)=>{const l=bIz.get(bk(x,z));if(l)for(const b of l)if(x>=b.ax&&x<=b.bx&&z>=b.az&&z<=b.bz&&icinde(b.r[0],x,z)&&!b.r.slice(1).some(h=>icinde(h,x,z)))return b;return null};
const uS={value:0}, binaMat=new T.MeshLambertMaterial({side:2});
binaMat.onBeforeCompile=s=>{s.uniforms.uS=uS;s.uniforms.dkt=dkU;s.uniforms.ao=aoU;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 fu;attribute vec4 col;attribute vec4 inf;varying vec2 vu;varying vec4 vc;varying vec4 vi;varying vec3 wq;').replace('#include <begin_vertex>','#include <begin_vertex>\nvu=fu;vc=vec4(col.rgb/255.,col.a);vi=inf;wq=position;');
s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uS;varying vec2 vu;varying vec4 vc;varying vec4 vi;varying vec3 wq;vec3 bn=vec3(0.),bt=vec3(1.,0.,0.),bb=vec3(0.,1.,0.);\n'+GURULTU+AOG+`
float kutu(vec2 p,vec2 a,vec2 b,vec2 w){vec2 q=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return q.x*q.y;}`).replace('#include <map_fragment>',`
vec3 k=vc.rgb*vc.rgb;float t=floor(vc.a+.5),bay=floor(vi.x+.5),sd=floor(vi.y+.5),bm=floor(vi.z+.5),src=floor(mod(vi.w+.5,4.)),dk=floor((vi.w+.5)/4.);
vec2 w=max(fwidth(vu)*.6,vec2(.004)),id=floor(vu),p=vu-id;float uz=clamp(1.-(max(w.x,w.y)-.12)/.35,0.,1.);
vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float ypx=1./(1.+length(fwidth(wq))*4.);vec2 bg=vec2(0.);if(t<6.){bt=normalize(vec3(-wn.z,0.,wn.x)+vec3(1e-5,0.,0.));bb=vec3(0.,1.,0.);vec2 sv=vec2(dot(wq,bt),wq.y);vec4 dt=t==1.?texture(dkt,vec3(sv/2.4,1.)):texture(dkt,vec3(sv/2.2,0.));bg=(dt.rg*2.-1.)*(t==1.?1.1:.85)*ypx;k*=mix(1.,dt.b*2.,(t==1.?.5:.75)*(.3+.7*ypx));float kir=(vn(vec2(wq.x+wq.z,wq.y)*.5)-.5)*.12;k*=1.+kir;k*=.84+.16*smoothstep(-.1,.55,vu.y);
if(bay>.5&&vu.y>0.){float hh=vh(id+sd*3.7);vec3 cam=mix(vec3(.05,.075,.1),vec3(.2,.27,.34),smoothstep(.2,1.,p.y)*.8);cam=mix(cam,vec3(.42,.38,.32),step(.55,hh)*.75*step(p.x,.5+hh*.3));vec3 q=k;float ort;
if(t==1.){k*=.93+.07*step(.5,fract(vu.x*8.))*uz+.03;q=k;q=mix(q,cam,kutu(p,vec2(.08,.62),vec2(.92,.82),w));float kp=step(.62,vh(vec2(id.x,sd)))*step(id.y,.5);q=mix(q,vec3(.28,.33,.38)*(1.-.12*step(.5,fract(p.y*9.))),kp*kutu(p,vec2(.12,-1.),vec2(.88,.7),w));ort=.17;}
else if(t==3.){float ar=p.y<.62?1.:step(hypot2(p),.2);q=mix(q,vec3(.8,.78,.72),kutu(p,vec2(.26,.1),vec2(.74,.86),w));q=mix(q,vec3(.08,.14,.18),kutu(p,vec2(.32,.16),vec2(.68,.8),w)*ar);ort=.2;}
else if(t==2.||t==4.){q=mix(q,cam*1.15,kutu(p,vec2(.05,t==2.?.12:.3),vec2(.95,.86),w));q=mix(q,k,kutu(p,vec2(.485,0.),vec2(.515,1.),w));ort=.5;}
else{float bal=step(.5,mod(floor(bm/exp2(mod(id.x,8.))),2.))*step(.5,id.y);
q=mix(q,k*.86,(1.-smoothstep(.0,.05+w.y,p.y))*.6);
if(bal>.5){q=mix(q,k*.62,kutu(p,vec2(.03,.0),vec2(.97,.93),w));q=mix(q,cam,kutu(p,vec2(.14,.04),vec2(.58,.8),w));q=mix(q,vec3(.75),kutu(p,vec2(.345,.04),vec2(.365,.8),w));float kk=kutu(p,vec2(.0,.0),vec2(1.,.33),w);q=mix(q,mix(k*1.08,vec3(.3,.32,.34),step(.6,fract(sd*.37))*.7),kk);q=mix(q,vec3(.1),.35*kutu(p,vec2(0.,.33),vec2(1.,.4),w));}
else{float gn=.2+.1*fract(sd*.61);q=mix(q,vec3(.82,.81,.78),kutu(p,vec2(gn-.03,.27),vec2(.97-gn+.06,.8),w));q=mix(q,cam,kutu(p,vec2(gn,.31),vec2(1.-gn,.77),w));q=mix(q,vec3(.8),kutu(p,vec2(.49,.31),vec2(.51,.77),w));q=mix(q,k*.7,kutu(p,vec2(gn-.05,.24),vec2(1.05-gn,.27),w));
float kl=step(.86,vh(id*1.7+sd));q=mix(q,vec3(.75,.75,.73),kl*kutu(p,vec2(.04,.08),vec2(.24,.24),w));}ort=.3;}
if(dk>.5&&id.y<.5){float n2=floor(vu.x*.5),h2=vh(vec2(n2,sd));vec3 tb=h2<.2?vec3(.62,.07,.07):h2<.36?vec3(.05,.2,.5):h2<.5?vec3(.08,.36,.2):h2<.64?vec3(.8,.5,.06):h2<.82?vec3(.13):vec3(.78);q=k*.8;q=mix(q,mix(vec3(.07,.09,.1),vec3(.5,.42,.28),.5*vn(vu*vec2(6.,5.)+sd)),kutu(p,vec2(.05,.06),vec2(.95,.68),w));q=mix(q,tb,kutu(vec2(fract(vu.x*.5),p.y),vec2(.03,.73),vec2(.97,.96),w));ort=.45;}
bg*=1.-.85*step(.09,distance(q,k))*uz;k=mix(mix(k,vec3(.13,.16,.19),ort),q,uz);}k*=.62+.38*smoothstep(-.12,.95,vu.y);
}else if(t==11.){vec4 dt=texture(dkt,vec3(vu/2.3,2.));k*=1.+(vn(wq.xz*.8)-.5)*.3;k*=mix(1.,clamp(dt.b*2.,.25,1.7),.45+.55*ypx);bt=normalize(dFdx(wq)*dFdy(vu.y)-dFdy(wq)*dFdx(vu.y)+vec3(1e-6));bt*=sign(dot(bt,dFdx(wq)*dFdx(vu.x)+dFdy(wq)*dFdy(vu.x)));bb=normalize(vec3(-wn.x,0.,-wn.z)+vec3(1e-5));bg=(dt.rg*2.-1.)*1.2*ypx;}
else k*=1.+(vn(wq.xz*.4)-.5)*.3+(vn(wq.xz*2.)-.5)*.12;bn=bt*bg.x+bb*bg.y;
if(uS>.5){vec3 sc=src<.5?vec3(.05,.42,.13):src<1.5?vec3(.06,.2,.65):vec3(.86,.28,.03);k=mix(k,sc,.72);}
diffuseColor.rgb=k;`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(normalize(vNormal)+(viewMatrix*vec4(bn,0.)).xyz);vec3 nonPerturbedNormal=normal;').replace('float kutu(','float hypot2(vec2 p){return length(p-vec2(.5,.62));}\nfloat kutu(')};
const isc={value:0}, golge=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:2});
class Yap{constructor(n){this.a(n)}a(n){this.P=new Float32Array(n*3);this.N=new Int8Array(n*4);this.U=new Float32Array(n*2);this.C=new Uint8Array(n*4);this.F=new Uint8Array(n*4);this.I=[];this.n=0;this.m=n}
buyu(){const o=this,e=[o.P,o.N,o.U,o.C,o.F,o.I,o.n];o.a(o.m*2);o.P.set(e[0]);o.N.set(e[1]);o.U.set(e[2]);o.C.set(e[3]);o.F.set(e[4]);o.I=e[5];o.n=e[6]}
v(x,y,z,nx,ny,nz,u,w,c,t,f){if(this.n>=this.m)this.buyu();const i=this.n++,j=i*4;this.P[i*3]=x;this.P[i*3+1]=y;this.P[i*3+2]=z;this.N[j]=nx*127;this.N[j+1]=ny*127;this.N[j+2]=nz*127;this.U[i*2]=u;this.U[i*2+1]=w;this.C[j]=Math.sqrt(c.r)*255;this.C[j+1]=Math.sqrt(c.g)*255;this.C[j+2]=Math.sqrt(c.b)*255;this.C[j+3]=t;this.F[j]=f[0];this.F[j+1]=f[1];this.F[j+2]=f[2];this.F[j+3]=f[3];return i}
geo(){const g=new T.BufferGeometry(),n=this.n;g.setAttribute('position',new T.BufferAttribute(this.P.slice(0,n*3),3));g.setAttribute('normal',new T.BufferAttribute(this.N.slice(0,n*4),4,true));g.setAttribute('fu',new T.BufferAttribute(this.U.slice(0,n*2),2));g.setAttribute('col',new T.BufferAttribute(this.C.slice(0,n*4),4));g.setAttribute('inf',new T.BufferAttribute(this.F.slice(0,n*4),4));g.setIndex(this.I);return g}
duv(x,z,X,Z,y0,y1,u0,u1,v0,v1,c,t,f){const L=hypot(X-x,Z-z)||1,nx=(Z-z)/L,nz=-(X-x)/L,a=this.v(x,y0,z,nx,0,nz,u0,v0,c,t,f);this.v(X,y0,Z,nx,0,nz,u1,v0,c,t,f);this.v(X,y1,Z,nx,0,nz,u1,v1,c,t,f);this.v(x,y1,z,nx,0,nz,u0,v1,c,t,f);this.I.push(a,a+2,a+1,a,a+3,a+2)}
yuz(q,uv,c,t,f){const[a,b,d]=q,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],g=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let nx=e[1]*g[2]-e[2]*g[1],ny=e[2]*g[0]-e[0]*g[2],nz=e[0]*g[1]-e[1]*g[0];const l=hypot(nx,ny,nz)*(ny<0?-1:1)||1,s=this.n;q.forEach((p,i)=>this.v(...p,nx/l,ny/l,nz/l,...uv[i],c,t,f));for(let i=2;i<q.length;i++)this.I.push(s,s+i-1,s+i)}
kutu(x,z,y0,y1,w,d,a,c,t,f){const s=sin(a),k=cos(a),q=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([i,j])=>[x+(i*k+j*s)/2,z+(-i*s+j*k)/2]);for(let i=0;i<4;i++){const p=q[i],r=q[(i+1)%4];this.duv(...p,...r,y0,y1,0,0,-1,-1,c,t,f)}this.yuz(q.map(p=>[p[0],y1,p[1]]),[[0,0],[0,0],[0,0],[0,0]],c,t==11?11:10,f)}
kubbe(x,y,z,r,c,f,ky=.62){const M=12,K=5;let s=this.n;for(let j=0;j<=K;j++)for(let i=0;i<=M;i++){const a=i/M*2*PI,b=j/K*PI/2,X=cos(a)*cos(b),Y=sin(b),Z=sin(a)*cos(b);this.v(x+X*r,y+Y*r*ky,z+Z*r,X,Y,Z,0,0,c,10,f)}for(let j=0;j<K;j++)for(let i=0;i<M;i++){const a=s+j*(M+1)+i;this.I.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2)}}
sil(x,z,y0,y1,r0,r1,c,f){const M=10,s=this.n;for(let i=0;i<=M;i++){const a=i/M*2*PI,X=cos(a),Z=sin(a);this.v(x+X*r0,y0,z+Z*r0,X,0,Z,0,-1,c,10,f);this.v(x+X*r1,y1,z+Z*r1,X,0,Z,0,-1,c,10,f)}for(let i=0;i<M;i++){const a=s+i*2;this.I.push(a,a+1,a+2,a+1,a+3,a+2)}}}
const KURSUN=new T.Color('#7d8f98'), TAS=new T.Color('#e4dccb'), DEPO=new T.Color('#cfd6da');
const bolum=600, gr=new Map();for(const b of BI){const k=floor((b.x-X0)/bolum)*64+floor((b.z-Z0)/bolum);let g=gr.get(k);if(!g)gr.set(k,g=[]);g.push(b)}
function bina(o,b){const q=rnd(b.id+1),t=b.t,sd=floor(q()*250),pl=t==1?SAN:t==2?OFIS:t==3?[TAS]:RENK;const c=pl[floor(q()*pl.length)].clone();c.multiplyScalar(.88+q()*.16);
const kat=t==1?max(1,round(b.h/7)):t==3?max(1,round(b.h/6)):max(1,round(b.h/3)),fh=b.h/kat,a=b.r[0],yk=b.ust,fl=b.s+4*b.d;b.kat=t==1||t==3?0:kat;b.fh=fh;b.bal=[];b.c=c;
const dort=a.length==8&&b.r.length==1&&(t==0||t==5)&&b.h<24&&b.A>25&&b.A<650&&q()<.8, par=dort?0:t==1?.5:t==5?.1:.9;
for(const r of b.r){const n=r.length;for(let i=0;i<n;i+=2){const x=r[i],z=r[i+1],X=r[(i+2)%n],Z=r[(i+3)%n],L=hypot(X-x,Z-z);if(L<.05)continue;
const bg=t==1?6.5:t==2||t==4?3.6:t==3?4.2:3.1, bays=L<1.7?0:max(1,round(L/bg));let bm=0;if(t==0&&kat>1&&L>5){bm=floor(q()*256);if(bays<4&&q()<.5)bm|=1;bm&=bays>1?[85,170,51,204][floor(q()*4)]:255;b.bal.push(x,z,X,Z,bays,bm)}
o.duv(x,z,X,Z,b.y-.6,yk+par,0,bays,(b.y-.6-(yk-b.h))/fh,kat+par/fh,c,t,[bays,sd,bm,fl])}}
const f0=[0,sd,0,fl];
if(dort){const p=[0,2,4,6].map(i=>[a[i],a[i+1]]);const l1=hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]),l2=hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]);if(l1<l2)p.push(p.shift());
const mx=(p[0][0]+p[2][0])/2,mz=(p[0][1]+p[2][1])/2,sac=.45,e=p.map(([x,z])=>{const l=hypot(x-mx,z-mz)||1;return[x+(x-mx)/l*sac,yk-.12,z+(z-mz)/l*sac]});
const W=min(l1,l2),Lg=max(l1,l2),r=W*.5*(.36+q()*.16),kk=min(.5,W*.5/Lg),m1=[(p[1][0]+p[2][0])/2,(p[1][1]+p[2][1])/2],m0=[(p[0][0]+p[3][0])/2,(p[0][1]+p[3][1])/2],
A=[m0[0]+(m1[0]-m0[0])*kk,yk+r,m0[1]+(m1[1]-m0[1])*kk],B=[m1[0]+(m0[0]-m1[0])*kk,yk+r,m1[1]+(m0[1]-m1[1])*kk],cc=CATI[floor(q()*5)],s=W*.55;b.tepe=yk+r;
o.yuz([e[0],e[1],B,A],[[0,0],[Lg,0],[Lg-Lg*kk,s],[Lg*kk,s]],cc,11,f0);o.yuz([e[2],e[3],A,B],[[0,0],[Lg,0],[Lg-Lg*kk,s],[Lg*kk,s]],cc,11,f0);o.yuz([e[1],e[2],B],[[0,0],[W,0],[W/2,s]],cc,11,f0);o.yuz([e[3],e[0],A],[[0,0],[W,0],[W/2,s]],cc,11,f0);
if(W>7&&q()<.7){const g=.3+q()*.4;o.kutu(A[0]+(B[0]-A[0])*g,A[2]+(B[2]-A[2])*g,yk+r-.6,yk+r+.9,.7,.7,0,c,10,f0)}}
else{const cc=t==1?SAN[floor(q()*6)]:DUZ[floor(q()*4)],V=b.r.map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push(new T.Vector2(r[i],r[i+1]));return o}),s=o.n;for(const r of V)for(const p of r)o.v(p.x,yk,p.y,0,1,0,0,0,cc,10,f0);for(const f of T.ShapeUtils.triangulateShape(V[0],V.slice(1)))o.I.push(s+f[0],s+f[1],s+f[2]);b.tepe=yk+par;
if(t!=3&&t!=5&&b.A>90&&icinde(a,b.x,b.z)){const an=Math.atan2(a[2]-a[0],a[3]-a[1]);if(t!=1)o.kutu(b.x,b.z,yk,yk+2.6,3.4,3.4,an,c,10,f0);if(t==0)for(let i=0;i<2;i++){const x=b.x+(q()-.5)*7,z=b.z+(q()-.5)*7;if(icinde(a,x,z))o.kutu(x,z,yk,yk+1.5,1.3,1.1,an,DEPO,10,f0)}}}
if(t==3){const r=clamp(Math.sqrt(b.A)*.33,3,13);o.sil(b.x,b.z,yk,yk+r*.35,r*1.02,r*1.02,TAS,f0);o.kubbe(b.x,yk+r*.35,b.z,r,KURSUN,f0,.8);const n=b.A>650?2:1,m=max(yk+14,b.y+26);b.tepe=m+6;for(let i=0;i<n;i++){const e=i?floor(a.length/4)*2:0,x=a[e]+(a[e]-b.x)*.04,z=a[e+1]+(a[e+1]-b.z)*.04;o.sil(x,z,b.y-1,m,1.15,1,TAS,f0);o.sil(x,z,m-6,m-5,1.7,1.7,TAS,f0);o.sil(x,z,m-12,m-11,1.8,1.8,TAS,f0);o.sil(x,z,m,m+6,1.15,.05,KURSUN,f0)}}}
{let i=0,tp=0;for(const l of gr.values()){const o=new Yap(l.length*40);for(const b of l)bina(o,b);const m=new T.Mesh(o.geo(),binaMat);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=golge;m.renderOrder=5;S.add(m);tp+=o.n;if(++i%12==0){durum(74+i/gr.size*22);await bekle()}}window.__kose=tp}

// ---------- ağaçlar: parklar baştan, sokak ve arsa ağaçları yaklaştıkça hücre hücre dikilir
const agac=[];{const q=rnd(9);for(const p of HN)if(p[0]==20)agac.push([p[1],p[2]]);for(const a of HA)if([1,2,4,10].includes(a[0])){const r=a[2];let ax=1e9,az=1e9,bx=-1e9,bz=-1e9;for(let i=0;i<r.length;i+=2){ax=min(ax,r[i]);bx=max(bx,r[i]);az=min(az,r[i+1]);bz=max(bz,r[i+1])}const n=min(260,(bx-ax)*(bz-az)/(a[0]==4?90:a[0]==2?420:190));for(let i=0;i<n&&agac.length<5200;i++){const x=ax+q()*(bx-ax),z=az+q()*(bz-az);if(icinde(r,x,z)&&!binaAt(x,z)){const y=enYakinYol(x,z,null,8);if(!y||y.d>y.y.w/2+1.2)agac.push([x,z])}}}}
const AH=300,NR=115,hucre=new Map,agacZ={value:0},uN={value:new T.Vector3(0,0,0)},hkey=(i,j)=>i*64+j,hal=(i,j)=>{const k=hkey(i,j);let h=hucre.get(k);if(!h)hucre.set(k,h={i,j,l:[],m:[],tam:false});return h};
const agacYap=(x,z,q,sv)=>{const t=q()<sv?1:0;return[x,z,t?.8+q()*.5:.72+q()*.62,t,q(),q()*6.28]};
{const q=rnd(31);for(const a of agac)hal(floor((a[0]-X0)/AH),floor((a[1]-Z0)/AH)).l.push(agacYap(a[0],a[1],q,.12))}
const bosMu=(x,z,r)=>{if(binaAt(x,z))return false;for(let i=0;i<6;i++)if(binaAt(x+cos(i*1.047)*r,z+sin(i*1.047)*r))return false;return true};
// Blender'da modellenen sokak eşyaları
const EM=new T.MeshLambertMaterial({vertexColors:true}),EAD=['lamba','durak','isik','konteyner','bank'],EI=EAD.map(n=>{const e=ESY.find(q=>q[0]==n),g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(e[1].map(v=>v/1000),3));g.setAttribute('normal',new T.Float32BufferAttribute(e[2].map(v=>v/100),3));g.setAttribute('color',new T.Float32BufferAttribute(e[3].map(v=>v/255),3));g.setIndex(e[4]);const m=new T.InstancedMesh(g,EM,150);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.renderOrder=5;S.add(m);return m});
function esyaKoy(h,tip,y,cx,cz,dx,dz,s,ek,r){const L=hypot(dx,dz)||1,nx=-dz/L*s,nz=dx/L*s,o=y.w/2+ek,x=cx+nx*o,z=cz+nz*o;if(!bosMu(x,z,r)||h.e.some(e=>hypot(e[1]-x,e[2]-z)<4))return;const k=enYakinYol(x,z,q=>q!==y&&q.k<8,14);if(k&&k.d<k.y.w/2+.4)return;h.e.push([tip,x,z,Math.atan2(nz,-nx)])}
function esyaDik(h,ys){h.e=[];const ic=(x,z)=>floor((x-X0)/AH)==h.i&&floor((z-Z0)/AH)==h.j;for(const p of HN)if((p[0]==21||p[0]==22)&&ic(p[1],p[2])){const k=enYakinYol(p[1],p[2],q=>q.k<=5&&!q.kp,26);if(!k)continue;const dx=sin(k.a),dz=cos(k.a),t=(p[1]-k.x)*-dz+(p[2]-k.z)*dx,s=abs(t)>.8?Math.sign(t):(p[1]*10&1?1:-1);p[0]==22?esyaKoy(h,1,k.y,k.x,k.z,dx,dz,s,1.35,1.5):esyaKoy(h,2,k.y,k.x,k.z,dx,dz,s,.45,.5)}
for(const y of ys){if(y.k<2||y.k>5||y.kp)continue;const p=y.p,r=rnd(floor(abs(p[1]*7+p[0]*3))+9);let kal=8+r()*20,s=r()<.5?1:-1;for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],L=hypot(dx,dz);for(;kal<L-3;kal+=33){const t=kal/L,x=p[i]+dx*t,z=p[i+1]+dz*t,c=r(),d=r();if(!ic(x,z))continue;esyaKoy(h,0,y,x,z,dx,dz,s,.55,.6);if(c<.2)esyaKoy(h,3,y,x+dx/L*9,z+dz/L*9,dx,dz,-s,.95,.9);else if(c<.34)esyaKoy(h,4,y,x+dx/L*8,z+dz/L*8,dx,dz,-s,1.3,.9);if(y.k<4)s=-s}kal-=L}}}
function esyaGuncel(x,z,v){const n=[0,0,0,0,0];if(v)for(const h of hucre.values()){if(!h.e||hypot(X0+(h.i+.5)*AH-x,Z0+(h.j+.5)*AH-z)>460)continue;for(const e of h.e){if(n[e[0]]>=150||hypot(e[1]-x,e[2]-z)>(e[0]?190:245))continue;aM.compose(aP.set(e[1],e[4]??(e[4]=yer(e[1],e[2])+.03),e[2]),aQ.setFromAxisAngle(aU,e[3]),aS.set(1,1,1));EI[e[0]].setMatrixAt(n[e[0]]++,aM)}}EI.forEach((m,i)=>{m.count=n[i];m.visible=n[i]>0;m.instanceMatrix.needsUpdate=true})}
function dik(h){h.tam=true;const x0=X0+h.i*AH,z0=Z0+h.j*AH,ys=new Set,q=rnd(h.i*97+h.j*13+5);for(let x=x0;x<=x0+AH;x+=50)for(let z=z0;z<=z0+AH;z+=50){const l=yolIz.get(hk(x,z));if(l)for(let i=0;i<l.length;i+=2)ys.add(l[i])}
esyaDik(h,ys);
const uy=(x,z,ek)=>{if(h.e.some(e=>hypot(e[1]-x,e[2]-z)<(e[0]==1?4.2:2.6)))return false;const y=enYakinYol(x,z,null,16);if(y&&y.d<y.y.w/2+ek)return false;const o=y&&enYakinYol(x,z,k=>k!==y.y&&k.w>5,12);return!(o&&o.d<o.y.w/2+ek)};
for(const y of ys){if(y.k<2||y.k>5||y.kp)continue;const p=y.p,r=rnd(floor(abs(p[0]*7+p[1]*3))+1),sv=r()<.16?1:.04,sik=y.k<5?.62:.42;for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],L=hypot(dx,dz);if(L<14)continue;for(let u=7+r()*4;u<L-6;u+=11+r()*5)for(const s of[-1,1]){const c=r(),o=y.w/2+1.15,x=p[i]+dx/L*u-dz/L*o*s,z=p[i+1]+dz/L*u+dx/L*o*s;if(c>sik||floor((x-X0)/AH)!=h.i||floor((z-Z0)/AH)!=h.j)continue;if(bosMu(x,z,1.7)&&uy(x,z,.8))h.l.push(agacYap(x,z,r,sv))}}}
for(let n=0;n<56;n++){const x=x0+q()*AH,z=z0+q()*AH,k=1+floor(q()*3);if(x>X0+GW||z>Z0+GH)continue;for(let i=0;i<k;i++){const a=x+(q()-.5)*14,b=z+(q()-.5)*14;if(bosMu(a,b,2.4)&&uy(a,b,2.6))h.l.push(agacYap(a,b,q,.1))}}}
// uzak ağaç: tek parça taç + gövde; yakın dairenin içinde görünmez olur, gölgesi kalır
const sakli=m=>{m.onBeforeCompile=s=>{s.uniforms.uN=uN;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uN;').replace('#include <begin_vertex>','#include <begin_vertex>\nif(distance(instanceMatrix[3].xz,uN.xy)<uN.z)transformed*=0.;')};return m};
const TG=[0,1].map(t=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const v=new V3().fromBufferAttribute(p,i),k=.55+.45*(v.y*.5+.5);v.multiplyScalar(.82+.3*abs(sin(v.x*7.1+v.y*5.3)*cos(v.z*6.7+v.y*3.1)));t?p.setXYZ(i,v.x*(.95-v.y*.45),v.y*3.6+4.1,v.z*(.95-v.y*.45)):p.setXYZ(i,v.x*2.3,v.y*2.1+5.1,v.z*2.3);c.push(k,k,k)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g});
const GG=new T.CylinderGeometry(.11,.19,3.7,5);GG.translate(0,1.85,0);const TM=sakli(new T.MeshLambertMaterial({vertexColors:true})),GM=sakli(new T.MeshLambertMaterial({color:'#6b5641'})),TDM=sakli(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}));
const aM=new T.Matrix4,aQ=new T.Quaternion,aU=new V3(0,1,0),aP=new V3,aS=new V3,aK=new T.Color,koyA=(m,i,a)=>{aM.compose(aP.set(a[0],a[6]??(a[6]=yer(a[0],a[1])-.08),a[1]),aQ.setFromAxisAngle(aU,a[5]),aS.set(a[2],a[2]*(.92+a[4]*.2),a[2]));m.setMatrixAt(i,aM)},renkA=a=>a[3]?aK.setHSL(.31+a[4]*.04,.34,.17+a[4]*.05):aK.setHSL(.235+a[4]*.075,.3+a[4]*.08,.23+(a[4]*7%1)*.09);
function hucreKur(h){for(const m of h.m){S.remove(m);m.dispose()}h.m=[];for(const t of[0,1]){const l=h.l.filter(a=>a[3]==t);if(!l.length)continue;const m=new T.InstancedMesh(TG[t],TM,l.length);l.forEach((a,i)=>{koyA(m,i,a);m.setColorAt(i,renkA(a))});m.castShadow=m.receiveShadow=true;m.customDepthMaterial=TDM;h.m.push(m);if(!t){const w=new T.InstancedMesh(GG,GM,l.length);l.forEach((a,i)=>koyA(w,i,a));h.m.push(w)}}for(const m of h.m){m.renderOrder=5;S.add(m)}}
for(const h of hucre.values())hucreKur(h);
// yakın ağaç: gövde, dallar ve yaprak kümeleri
const yaprak=(()=>{const k=document.createElement('canvas');k.width=k.height=256;const g=k.getContext('2d'),q=rnd(12);for(let i=0;i<150;i++){const a=q()*6.28,r=Math.sqrt(q())*98,v=120+q()*120+(r/98)*15;g.save();g.translate(128+cos(a)*r,128+sin(a)*r);g.rotate(q()*6.28);g.fillStyle=`rgb(${v*.98},${v},${v*.86})`;g.beginPath();g.moveTo(0,-17);g.quadraticCurveTo(12,-4,0,17);g.quadraticCurveTo(-12,-4,0,-17);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.3;g.beginPath();g.moveTo(0,-14);g.lineTo(0,15);g.stroke();g.restore()}const d=g.getImageData(0,0,256,256);for(let i=0;i<d.data.length;i+=4)if(!d.data[i+3])d.data[i]=d.data[i+1]=d.data[i+2]=165;const t=new T.DataTexture(new Uint8Array(d.data.buffer),256,256,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t})();
const YM=new T.MeshLambertMaterial({map:yaprak,alphaTest:.4,side:2,vertexColors:true});YM.onBeforeCompile=s=>{s.uniforms.az=agacZ;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float az;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float f=az+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2;transformed.x+=sin(f*1.3+position.y)*.045*position.y*.3;transformed.z+=sin(f*1.7+position.x*2.)*.035*position.y*.3;}');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
const DM=new T.MeshLambertMaterial({vertexColors:true}),YG=[0,1].map(t=>{const q=rnd(3+t),p=[],n=[],u=[],c=[],ix=[],N=t?34:52,m=new V3,a=new V3,b=new V3,d=new V3;for(let i=0;i<N;i++){const h=t?i/(N-1):0,f=i*2.4;let s;if(t){const r=(1-h)*.62*(h<.1?.7:1)+.06;m.set(cos(f)*r,.75+h*6.7,sin(f)*r);s=.72-h*.32;d.set(cos(f),.25,sin(f))}else{const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),w=.62+q()*.4;m.set(cos(f)*r*2.05*w,5.15+y*1.75*w,sin(f)*r*2.05*w);s=.98+q()*.38;d.set(cos(f)*r,y+.25,sin(f)*r)}d.normalize();const e=d.clone().add(new V3(q()-.5,q()-.5,q()-.5).multiplyScalar(1.1)).normalize();a.set(q()-.5,q()-.5,q()-.5).cross(e).normalize();b.crossVectors(e,a);const k=p.length/3,sh=t?.62+h*.5:clamp(.6+(m.y-3.6)*.15,.5,1.1);for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(m.x+(a.x*x+b.x*y)*s,m.y+(a.y*x+b.y*y)*s,m.z+(a.z*x+b.z*y)*s);n.push(d.x,d.y,d.z);u.push(x*.5+.5,y*.5+.5);c.push(sh,sh,sh)}ix.push(k,k+1,k+2,k,k+2,k+3)}const g=new T.BufferGeometry;for(const[o,r,z]of[['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])g.setAttribute(o,new T.Float32BufferAttribute(r,z));g.setIndex(ix);return g});
const DG=[0,1].map(t=>{const p=[],n=[],c=[],q=rnd(8),ek=(A,B,r0,r1)=>{const L=A.distanceTo(B),g=new T.CylinderGeometry(r1,r0,L,7,1,true).toNonIndexed();g.applyQuaternion(new T.Quaternion().setFromUnitVectors(aU,B.clone().sub(A).normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++){const v=.8+q()*.35;c.push(.15*v,.105*v,.07*v)}};const o=(x,y,z)=>new V3(x,y,z);ek(o(0,-.3,0),o(.05,t?1.4:3.1,.03),t?.12:.19,t?.09:.13);if(!t)for(let i=0;i<5;i++){const a=i*1.257+.4;ek(o(.05,2.5+i*.16,.03),o(cos(a)*1.25,4.5+(i%2)*.7,sin(a)*1.25),.085,.03)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g});
const YDM=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:yaprak,alphaTest:.4,side:2});
const YK=420,YI=[0,1].map(t=>[[YG[t],YM],[DG[t],DM]].map(([g,m])=>{const o=new T.InstancedMesh(g,m,YK);o.count=0;o.frustumCulled=false;o.renderOrder=6;S.add(o);o.castShadow=true;if(m===YM){o.setColorAt(0,aK.set('#fff'));o.customDepthMaterial=YDM}return o}));
let ayx=1e9,ayz=1e9;
const agacGuncel2=()=>{uN.value.z=0;if(ayx<1e9)for(const h of hucre.values())for(const m of h.m)m.visible=true;if(ayx<1e9)esyaGuncel(0,0,false);ayx=1e9;for(const a of YI)for(const o of a)o.visible=false};
function agacGuncel(x,z,yk){let is=false;const ci=floor((x-X0)/AH),cj=floor((z-Z0)/AH);let en=null,ed=1e9;const mx=(NX-1)*ST/AH,mz=(NZ-1)*ST/AH;for(let i=max(0,ci-2);i<=min(floor(mx),ci+2);i++)for(let j=max(0,cj-2);j<=min(floor(mz),cj+2);j++){const h=hal(i,j);if(!h.tam){const d=hypot(X0+(i+.5)*AH-x,Z0+(j+.5)*AH-z);if(d<ed){ed=d;en=h}}}
if(en){dik(en);hucreKur(en);ayx=1e9;is=true;R.shadowMap.needsUpdate=true}
for(const a of YI)for(const o of a)o.visible=yk;if(!yk){const v=is;agacGuncel2();return v}if(hypot(x-ayx,z-ayz)<15)return is;R.shadowMap.needsUpdate=true;ayx=x;ayz=z;uN.value.set(x,z,NR);for(const h of hucre.values()){const v=hypot(X0+(h.i+.5)*AH-x,Z0+(h.j+.5)*AH-z)<820;for(const m of h.m)m.visible=v}const n=[0,0];for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const h=hucre.get(hkey(i,j));if(!h||j<0||i<0)continue;for(const a of h.l){const t=a[3];if(hypot(a[0]-x,a[1]-z)>=NR||n[t]>=YK)continue;const k=n[t]++,[l,g]=YI[t];koyA(l,k,a);l.setColorAt(k,renkA(a).multiplyScalar(2.1));g.setMatrixAt(k,aM)}}esyaGuncel(x,z,true);YI.forEach((a,t)=>{for(const o of a){o.count=n[t];o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}});return is}

// ---------- yakın çevre: gerçek balkonlar
const yakin=new T.Group;S.add(yakin);let yx=1e9,yz=1e9;
let yis=null;
function yakinKur(x,z){if(hypot(x-yx,z-yz)<45)return;yx=x;yz=z;const l=[],gor=new Set,RD=mod=='s'?125:170,m=RD/40+1|0;for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++)for(const b of bIz.get(bk(x+i*40,z+j*40))||[])if(!gor.has(b)&&b.bal&&b.bal.length&&hypot(b.x-x,b.z-z)<RD){gor.add(b);l.push(b)}yis={l,o:new Yap(6000),i:0};if(!yakin.children.length)yakinAdim(1e9)}
function yakinAdim(ms){if(!yis)return;const t=performance.now(),{l,o}=yis;while(yis.i<l.length){balkon(o,l[yis.i++]);if((yis.i&3)==0&&performance.now()-t>ms)return}yis=null;for(const c of[...yakin.children]){yakin.remove(c);c.geometry.dispose()}if(o.n){const m=new T.Mesh(o.geo(),binaMat);m.castShadow=m.receiveShadow=true;m.renderOrder=5;yakin.add(m)}R.shadowMap.needsUpdate=true}
function balkon(o,b){const f=[0,0,0,b.s];for(let k=0;k<b.bal.length;k+=6){const[X,Z,A,B,n,bm]=b.bal.slice(k,k+6),L=hypot(A-X,B-Z),dx=(A-X)/L,dz=(B-Z)/L,nx=dz,nz=-dx,an=Math.atan2(-dz,dx);if(binaAt((X+A)/2+nx*1.3,(Z+B)/2+nz*1.3))continue;for(let i=0;i<n;i++)if(bm>>(i%8)&1)for(let h=1;h<b.kat;h++){const u=(i+.5)*L/n,w=L/n*.97,y=b.ust-b.h+h*b.fh;o.kutu(X+dx*u+nx*.55,Z+dz*u+nz*.55,y-.12,y+.06,w,1.1,an,b.c,10,f);o.kutu(X+dx*u+nx*1.06,Z+dz*u+nz*1.06,y+.06,y+.95,w,.08,an,b.c,10,f);for(const e of[-1,1])o.kutu(X+dx*(u+e*(w/2-.04))+nx*.55,Z+dz*(u+e*(w/2-.04))+nz*.55,y+.06,y+.95,.08,1.05,an,b.c,10,f)}}}

// ---------- kamera
mod='h';kirli=3; const H={x:496,z:781,d:620,a:.5,e:.72}, Y={x:0,z:0,a:0,e:0,y:0}, joy={x:0,y:0}, tus=new Set; let kos=false;
try{const k=JSON.parse(localStorage.getItem('kirac-kamera'));if(k&&k.every(Number.isFinite))[H.x,H.z,H.d,H.a,H.e]=k}catch(e){}
const sakla=()=>{try{localStorage.setItem('kirac-kamera',JSON.stringify([H.x,H.z,H.d,H.a,H.e]))}catch(e){}};
sg=[1e9,0,0];
function kamera(){H.x=clamp(H.x,X0,X0+GW);H.z=clamp(H.z,Z0,Z0+GH);H.d=clamp(H.d,35,9500);H.e=clamp(H.e,.12,1.54);let fx,fz,r;
if(mod=='h'){const y=yer(H.x,H.z)+4,c=cos(H.e)*H.d;let px=H.x+sin(H.a)*c,pz=H.z+cos(H.a)*c,py=max(y+sin(H.e)*H.d,yer(px,pz)+3);cam.fov=45;cam.near=clamp(H.d*.04,.5,60);cam.far=H.d*4+9000;cam.position.set(px,py,pz);cam.lookAt(H.x,y,H.z);S.fog.near=H.d*1.6+600;S.fog.far=H.d*5+4500;fx=H.x;fz=H.z;r=clamp(H.d*1.15,110,1500)}
else if(mod=='s'){surus.kam(cam,sdt);S.fog.near=140;S.fog.far=1450;fx=Y.x-sin(Y.a)*60;fz=Y.z-cos(Y.a)*60;r=125}
else{cam.fov=68;cam.near=.15;cam.far=1700;cam.position.set(Y.x,Y.y+1.7,Y.z);cam.rotation.set(Y.e,Y.a,0,'YXZ');S.fog.near=140;S.fog.far=1650;fx=Y.x-sin(Y.a)*70;fz=Y.z-cos(Y.a)*70;r=120}
cam.aspect=innerWidth/innerHeight;if(cam.aspect<.8&&mod!='s')cam.fov*=mod=='h'?1.18:1.12;cam.updateProjectionMatrix();cam.updateMatrixWorld();
if(hypot(fx-sg[0],fz-sg[1])>r*.12||abs(r-sg[2])>r*.12){sg=[fx,fz,r];const y=yer(fx,fz),c=gun.shadow.camera;gun.target.position.set(fx,y,fz);gun.position.copy(GY).multiplyScalar(r*2+300).add(gun.target.position);c.left=c.bottom=-r;c.right=c.top=r;c.near=10;c.far=r*4+700;c.updateProjectionMatrix();gun.shadow.normalBias=r/1024*1.6;gun.target.updateMatrixWorld();R.shadowMap.needsUpdate=true}
if(mod!='h'||H.d<330){yakin.visible=true;yakinKur(mod!='h'?Y.x:H.x,mod!='h'?Y.z:H.z);yakinAdim(2.5);if(yis)kirli=max(kirli,1)}else yakin.visible=false;
if(mod!='h'||H.d<1100){if(agacGuncel(mod!='h'?Y.x:H.x,mod!='h'?Y.z:H.z,mod!='h'||H.d<200))kirli=max(kirli,1)}else agacGuncel2();
$('pus').firstChild.style.transform=`rotate(${(mod=='h'?H.a:Y.a)*180/PI}deg)`}
// dokunulan pikselin altındaki yer ya da bina
const isin=(px,py)=>new V3(px/innerWidth*2-1,1-py/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();
function vur(px,py,b=true){const d=isin(px,py),p=cam.position.clone();let t=0;for(let i=0;i<2600;i++){const h=p.y-yer(p.x,p.z);if(h<.05)return{x:p.x,z:p.z};if(b&&h<140){const k=binaAt(p.x,p.z);if(k&&p.y<k.tepe)return{x:p.x,z:p.z,b:k}}const s=b&&h<140?max(.8,t*.0025):max(.5,h*.6);if((t+=s)>16000)return null;p.addScaledVector(d,s)}return null}

// ---------- dokunma
const pt=new Map;let bas=null,on=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY,e.button||e.ctrlKey||e.shiftKey]);if(pt.size==1)bas=[e.clientX,e.clientY,performance.now()];else bas=null;on=null;$('q').blur();$('son').hidden=true});
const yerOran=()=>2*Math.tan(cam.fov*PI/360)*H.d/innerHeight;
function kaydir(dx,dy){const s=yerOran(),c=cos(H.a),n=sin(H.a),f=1/max(.35,sin(H.e));H.x-=(dx*c+dy*n*f)*s;H.z-=(-dx*n+dy*c*f)*s}
cv.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(bas&&hypot(p[0]-bas[0],p[1]-bas[1])>9)bas=null;
if(mod=='s')surus.bak(dx,dy);else if(mod=='y'){Y.a+=dx*.0048;Y.e=clamp(Y.e+dy*.004,-1.2,1.3)}
else if(pt.size==1){if(p[2]){H.a-=dx*.006;H.e+=dy*.005}else kaydir(dx,dy)}
else if(pt.size==2){const[a,b]=[...pt.values()],L=hypot(a[0]-b[0],a[1]-b[1]),A=Math.atan2(b[1]-a[1],b[0]-a[0]),my=(a[1]+b[1])/2,mx=(a[0]+b[0])/2;if(on){let da=A-on[1];if(da>PI)da-=2*PI;if(da<-PI)da+=2*PI;H.d*=on[0]/max(20,L);H.a+=da;H.e+=(my-on[2])*.004;kaydir(mx-on[3],0)}on=[L,A,my,mx]}
ucus=null;kirli=2});
const birak=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);on=null;if(mod!='s'&&bas&&p&&e.type=='pointerup'&&performance.now()-bas[2]<450)sec(e.clientX,e.clientY);bas=null;sakla()};
cv.addEventListener('pointerup',birak);cv.addEventListener('pointercancel',birak);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(mod=='h'){H.d*=Math.exp(clamp(e.deltaY,-120,120)*.0016);ucus=null}kirli=2;sakla()},{passive:false});
for(const e of['gesturestart','gesturechange'])addEventListener(e,x=>x.preventDefault());
{const j=$('joy'),i=j.firstChild;let id=null;const f=e=>{const b=j.getBoundingClientRect();let x=(e.clientX-b.left-60)/44,y=(e.clientY-b.top-60)/44;const l=max(1,hypot(x,y));joy.x=x/l;joy.y=y/l;i.style.transform=`translate(${joy.x*40}px,${joy.y*40}px)`;kirli=2};j.onpointerdown=e=>{id=e.pointerId;j.setPointerCapture(id);f(e)};j.onpointermove=e=>{if(e.pointerId==id)f(e)};j.onpointerup=j.onpointercancel=()=>{id=null;joy.x=joy.y=0;i.style.transform=''};$('kos').onclick=()=>{kos=!kos;$('kos').setAttribute('aria-pressed',kos)}}
addEventListener('keydown',e=>{if(e.target==$('q'))return;tus.add(e.code);kirli=2});addEventListener('keyup',e=>tus.delete(e.code));addEventListener('blur',()=>tus.clear());

// ---------- yürüme
function carp(x,z){const r=.45;for(let i=0;i<8;i++)if(binaAt(x+cos(i*PI/4)*r,z+sin(i*PI/4)*r))return true;return false}
const zeminY=(x,z,y0=Y.y)=>{let y=yer(x,z);const k=enYakinYol(x,z,q=>q.hf,6);if(k&&k.d<k.y.w/2+.6){const p=k.y.p;let v=0;for(let i=0;i<p.length-2;i+=2){const L=hypot(p[i+2]-p[i],p[i+3]-p[i+1]),a=hypot(k.x-p[i],k.z-p[i+1]),b=hypot(k.x-p[i+2],k.z-p[i+3]);if(abs(a+b-L)<.05){v+=a;break}v+=L}const h=k.y.hf(v);if(h-y0<1.5)y=max(y,h)}return y+.08};
function yuru(dt){let x=joy.x,y=joy.y;if(tus.has('KeyW')||tus.has('ArrowUp'))y=-1;if(tus.has('KeyS')||tus.has('ArrowDown'))y=1;if(tus.has('KeyA'))x=-1;if(tus.has('KeyD'))x=1;if(tus.has('ArrowLeft')){Y.a+=dt*1.6;kirli=2}if(tus.has('ArrowRight')){Y.a-=dt*1.6;kirli=2}if(!x&&!y)return;
const h=(kos||tus.has('ShiftLeft')?13:4.2)*dt,c=cos(Y.a),s=sin(Y.a),dx=(x*c+y*s)*h,dz=(-x*s+y*c)*h,n=Math.ceil(hypot(dx,dz)/.3);for(let i=0;i<n;i++){if(!carp(Y.x+dx/n,Y.z))Y.x+=dx/n;if(!carp(Y.x,Y.z+dz/n))Y.z+=dz/n}
Y.x=clamp(Y.x,X0+20,X0+GW-20);Y.z=clamp(Y.z,Z0+20,Z0+GH-20);const g=zeminY(Y.x,Y.z);Y.y+=(g-Y.y)*min(1,dt*12);kirli=2}
let surus=null,oyun=null,sdt=0,yukl=false;
const dugme=()=>{const m=mod;$('joy').hidden=$('kos').hidden=m!='y';$('zi').hidden=$('zo').hidden=m!='h';$('yan').hidden=$('top').hidden=$('bar').hidden=m=='s';$('sur').hidden=m!='s';for(const[i,k]of[['mh','h'],['my','y'],['ms','s']])$(i).setAttribute('aria-pressed',m==k);kart();sg[0]=1e9;kirli=3};
function gec(m){if(m==mod)return;ucus=null;const e=mod;if(e=='s'){oyun.cik();surus.kapa();Y.y=surus.a.y;Y.a=surus.a.a;Y.x+=cos(Y.a)*-1.7;Y.z-=sin(Y.a)*-1.7;for(let i=0;i<40&&carp(Y.x,Y.z);i++){Y.x=surus.a.x+cos(i)*(1+i*.12);Y.z=surus.a.z+sin(i)*(1+i*.12)}Y.e=0}
if(m=='y'&&e=='h'){const k=enYakinYol(H.x,H.z,y=>y.k>=3&&y.k<=6&&!y.kp,140);Y.x=k?k.x:H.x;Y.z=k?k.z:H.z;Y.a=k?(cos(k.a-H.a)<0?k.a+PI:k.a):H.a;Y.e=.05;yakinKur(Y.x,Y.z);for(let i=0;i<60&&carp(Y.x,Y.z);i++){Y.x+=(i%2?1:-1)*i*.25;Y.z+=(i%3?1:-1)*i*.2}Y.y=yer(Y.x,Y.z)+.08}
if(m=='h'){H.x=Y.x;H.z=Y.z;H.a=Y.a;H.d=min(H.d,420)}
if(m=='s'){const[x,z,a]=e=='h'?[H.x,H.z,H.a]:[Y.x,Y.z,Y.a];surus.ac(x,z,a,e=='h'&&oyun.durum!='dagit');oyun.gir(!oyunBas);oyunBas=true;Y.x=surus.a.x;Y.z=surus.a.z;Y.y=surus.a.y}
mod=m;dugme()}
let oyunBas=false;
async function arabaya(){if(yukl)return;if(!surus){yukl=true;$('ms').textContent='Yükleniyor';try{surus=await arabaKur({S,R,GY,bIz,bk,icinde,enYakinYol,zeminY,binaAt,sinir:[X0,Z0,X0+GW,Z0+GH]});await bekle();oyun=kargoKur({S,YOL,BI,HN,HM,yolIz,hk,enYakinYol,yer,zeminY,mahalle,surus,sinir:[X0,Z0,X0+GW,Z0+GH],etiketler:ET,GY,icinde,sesAc:()=>surus.sesAc().catch(()=>{})})}catch(e){console.error(e);kart('Oyun yüklenemedi',['İnterneti kontrol edip yeniden dene.']);return}finally{yukl=false;$('ms').textContent='Kargo dağıt'}}gec('s')}
$('ms').onclick=()=>{const b=arabaya();if(surus)surus.sesAc().catch(()=>{});else b.then(()=>surus&&surus.sesAc().catch(()=>{}))};
for(const[i,k]of[['gaz','gaz'],['frn','fren'],['sol','sol'],['sag','sag']]){const b=$(i),f=v=>e=>{e.preventDefault();if(!surus)return;surus.g[k]=v;b.classList.toggle('bas',!!v);if(v){try{b.setPointerCapture(e.pointerId)}catch(x){}surus.sesAc().catch(()=>{})}kirli=2};b.onpointerdown=f(1);b.onpointerup=b.onpointercancel=b.onlostpointercapture=f(0);b.oncontextmenu=e=>e.preventDefault()}
const mnu=v=>{$('sbt').hidden=!v};$('smn').onclick=()=>mnu($('sbt').hidden);$('shv').onclick=()=>{havaKur((hava+1)%4);try{localStorage.setItem('kirac-hava',hava)}catch(e){}};$('sin').onclick=()=>{mnu(0);gec('y')};$('shr').onclick=()=>{mnu(0);gec('h')};$('syl').onclick=()=>{mnu(0);surus.yola();kirli=2};$('skm').onclick=()=>{surus.K.ic=!surus.K.ic;kirli=2};$('sss').onclick=()=>$('sss').setAttribute('aria-pressed',surus.sesDeg());
document.addEventListener('visibilitychange',()=>{if(surus)document.hidden?surus.duraklat():surus.devam()});
const TS={KeyW:'gaz',ArrowUp:'gaz',KeyS:'fren',ArrowDown:'fren',Space:'fren',KeyA:'sol',ArrowLeft:'sol',KeyD:'sag',ArrowRight:'sag'};let hv0=-1;
for(const e of['keydown','keyup'])addEventListener(e,x=>{if(mod=='s'&&TS[x.code]){x.preventDefault();surus.g[TS[x.code]]=e=='keydown'?1:0}});
function surKare(dt){sdt=dt;oyun.kare(dt);surus.kare(dt);const a=surus.a;Y.x=a.x;Y.z=a.z;Y.y=a.y;Y.a=a.a;kirli=max(kirli,1);const h=round(abs(a.v)*3.6);if(h!=hv0){$('kmh').textContent=hv0=h}$('vts').textContent=a.v<-.3?'R':a.vt}
$('mh').onclick=()=>gec('h');$('my').onclick=()=>gec('y');
let ucus=null;const uc=(x,z,d,e=H.e,a=H.a)=>{if(mod!='h')gec('h');ucus={t:0,b:{...H},s:{x,z,d,e,a}};kirli=2};
$('zi').onclick=()=>uc(H.x,H.z,H.d*.55);$('zo').onclick=()=>uc(H.x,H.z,H.d*1.8);
$('pus').onclick=()=>{if(mod=='h')uc(H.x,H.z,H.d,H.e,round(H.a/(2*PI))*2*PI);else{Y.a=0;kirli=2}};

// ---------- seçilen bina
const secM=new T.MeshBasicMaterial({color:'#d3222a',transparent:true,opacity:.5,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});let secB=null;
const TUR=['Konut','Sanayi veya depo','İş yeri','Cami','Okul veya kamu binası','Küçük yapı'];
const mahalle=(x,z)=>{for(const m of HM)if(icinde(m[4],x,z))return m[0];return''};
function kart(h,s){const k=$('kart');if(secB){S.remove(secB);secB.geometry.dispose();secB=null}k.replaceChildren();k.hidden=!h;kirli=2;if(!h)return;const b=document.createElement('button');b.className='x';b.textContent='×';b.setAttribute('aria-label','Kapat');b.onclick=()=>kart();const t=document.createElement('h2');t.textContent=h;k.append(b,t);for(const x of s){const p=document.createElement('p');p.textContent=x;k.append(p)}}
function sec(px,py){const v=vur(px,py);if(!v)return kart();if(!v.b){const y=enYakinYol(v.x,v.z,q=>q.ad,14),m=mahalle(v.x,v.z);return y?kart(y.y.ad,[m?m+' Mahallesi':'']):kart()}
const b=v.b,y=enYakinYol(b.x,b.z,q=>q.ad),m=mahalle(b.x,b.z),sh=b.h.toLocaleString('tr',{maximumFractionDigits:1});
kart(b.ad||TUR[b.t],[[y&&y.y.ad,m&&m+' Mahallesi'].filter(Boolean).join(', '),`Yükseklik ${b.s?'yaklaşık ':''}${sh} m${b.kat?`, ${b.kat} kat${b.s?' civarı':''}`:''}. Taban ${round(b.A).toLocaleString('tr')} m².`,['Yükseklik haritaya kayıtlı.','Yükseklik uydudan ölçülmüş.','Yükseklik çevredeki binalardan tahmin edildi.'][b.s]]);
const P=[],q=b.r[0],n=q.length;for(let i=0;i<n;i+=2){const x=q[i],z=q[i+1],X=q[(i+2)%n],Z=q[(i+3)%n],a=b.y,c=b.ust+1;P.push(x,a,z,X,a,Z,X,c,Z,x,a,z,X,c,Z,x,c,z)}const V=[];for(let i=0;i<n;i+=2)V.push(new T.Vector2(q[i],q[i+1]));for(const f of T.ShapeUtils.triangulateShape(V,[]))for(const i of f)P.push(V[i].x,b.ust+1,V[i].y);
const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));secB=new T.Mesh(g,secM);secB.renderOrder=8;S.add(secB)}

// ---------- isimler
const ET=[];for(const m of HM)ET.push({c:'m',t:m[0],x:m[1],z:m[2],p:0});
const NT=['','Cami','Okul','Hastane','Eczane','Akaryakıt','AVM','Kamu','Park','Market'],ON=[0,2,3,2,6,3,2,3,3,7];for(const p of HN)if(p[0]<10)ET.push({c:'n',t:p[3],x:p[1],z:p[2],p:ON[p[0]],k:p[0]});
const sok=new Map;{const uz=new Map;for(const y of YOL)if(y.ad&&y.k<9){const p=y.p;let L=0;for(let i=2;i<p.length;i+=2)L+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);const m=floor(p.length/4)*2,i=max(0,min(p.length-4,m-(p.length==4?2:0))),x=(p[i]+p[i+2])/2,z=(p[i+1]+p[i+3])/2;let l=uz.get(y.ad);if(!l)uz.set(y.ad,l=[]);l.push([L,x,z,y.k])}
for(const[n,l]of uz){l.sort((a,b)=>b[0]-a[0]);const kn=[];for(const s of l)if(!kn.some(k=>hypot(k[1]-s[1],k[2]-s[2])<(s[3]<5?260:140)))kn.push(s);for(const s of kn)ET.push({c:'s',t:n,x:s[1],z:s[2],p:s[3]<3?1:s[3]<5?4:8});sok.set(n,kn)}}
const hv=[],gk=[],yz2=new V3;const ENU=[0,2600,1900,1500,1300,0,520,420,420,300];
function etiket(){const W=innerWidth,Hh=innerHeight,h=mod=='h',cx=h?H.x:Y.x,cz=h?H.z:Y.z,ad=[],d0=h?H.d:0;for(const e of ET){let lim;if(e.c=='m'){if(!h||H.d<900)continue;lim=9000}else if(h){if(H.d>ENU[e.p])continue;lim=H.d*1.6}else lim=e.c=='s'?130:110;const d=hypot(e.x-cx,e.z-cz);if(d>lim)continue;ad.push([e,(e.c=='m'?0:e.p*.12)+d/lim])}
ad.sort((a,b)=>a[1]-b[1]);const kt=[];let n=0;const L=mod=='s'?7:W<600?26:46;for(const[e]of ad){if(n>=L)break;const bn=e.c=='n'?binaAt(e.x,e.z):null;yz2.set(e.x,(bn?(h?bn.tepe:min(bn.tepe,bn.y+5)):yer(e.x,e.z)+(h?e.c=='m'?25:3:4)),e.z);if(!h&&yz2.distanceTo(cam.position)<4)continue;yz2.project(cam);if(yz2.z>1||abs(yz2.x)>1||abs(yz2.y)>1)continue;const w=e.t.length*(e.c=='m'?9.6:7.2)+16,x=(yz2.x+1)/2*W-w/2,y=(1-yz2.y)/2*Hh-24;if(x<6||x+w>W-(y<250?66:6)||y<(mod=='s'?190:76)||y>Hh-(mod=='s'?250:90)||kt.some(k=>x<k[0]+k[2]+6&&k[0]<x+w+6&&abs(y-k[1])<27))continue;
if(!h&&e.c=='n'){let kp=0;const p=cam.position,D=hypot(e.x-p.x,e.z-p.z);for(let t=2;t<D-3;t+=2){const b=binaAt(p.x+(e.x-p.x)*t/D,p.z+(e.z-p.z)*t/D);if(b&&b!==bn){kp=1;break}}if(kp)continue}
kt.push([x,y,w]);let i=hv[n];if(!i){i=hv[n]=document.createElement('i');$('et').append(i)}if(i.textContent!=e.t)i.textContent=e.t;if(i.className!=e.c)i.className=e.c;i.style.transform=`translate(${round(x)}px,${round(y)}px)`;i.style.visibility='';n++}for(;n<hv.length;n++)hv[n].style.visibility='hidden'}

// ---------- arama
const sade=s=>s.toLocaleLowerCase('tr').replace(/[ıİ]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,''), AR=[];
for(const m of HM)AR.push([m[0]+' Mahallesi','Mahalle',m[1],m[2],1300]);for(const[n,k]of sok)AR.push([n,mahalle(k[0][1],k[0][2])||'Yol',k[0][1],k[0][2],260]);for(const p of HN)if(p[0]<10)AR.push([p[3],NT[p[0]],p[1],p[2],220]);for(const a of AR)a.push(sade(a[0]));
$('q').addEventListener('input',()=>{const q=sade($('q').value.trim()),o=$('son');o.replaceChildren();o.hidden=q.length<2;if(q.length<2)return;const l=AR.filter(a=>a[5].includes(q)).sort((a,b)=>(a[5].startsWith(q)?0:1)-(b[5].startsWith(q)?0:1)||a[0].length-b[0].length).slice(0,20);if(!l.length){const p=document.createElement('p');p.textContent='Bu isimde bir yer bulunamadı. Daha kısa yazmayı dene.';o.append(p)}
for(const a of l){const b=document.createElement('button'),s=document.createElement('span');b.textContent=a[0];s.textContent=a[1];b.append(s);b.onclick=()=>{o.hidden=true;$('q').blur();kart(a[0],[a[1]]);uc(a[2],a[3],a[4],.8)};o.append(b)}});
$('q').addEventListener('focus',()=>{if($('q').value.length>1)$('son').hidden=false});$('q').addEventListener('keydown',e=>{if(e.key=='Enter')$('son').querySelector('button')?.click();if(e.key=='Escape')$('q').blur()});

// ---------- bilgi
{const f=n=>round(n).toLocaleString('tr'),s=[0,0,0];for(const b of BI)s[b.s]++;const kl=new Set(YOL.filter(y=>y.ad).map(y=>y.ad)).size;let u=0;for(const y of YOL)if(y.k<8)for(let i=2;i<y.p.length;i+=2)u+=hypot(y.p[i]-y.p[i-2],y.p[i+1]-y.p[i-1]);let a=1e9,b=-1e9;for(const h of YZ){a=min(a,h);b=max(b,h)}
$('sy').innerHTML=[[f(BI.length),'bina'],[f(kl),'isimli yol ve sokak'],[f(u/1000)+' km','araç yolu'],[f(GW/1000*GH/1000)+' km²','alan'],[f(a)+'–'+f(b)+' m','deniz seviyesinden yükseklik'],[f(HM.length),'mahalle, bazıları kısmen']].map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('');
$('k0').textContent=`${f(s[0])} binanın yüksekliği ya da kat sayısı haritaya kayıtlı`;$('k1').textContent=`${f(s[1])} bina uydudan ölçülmüş`;$('k2').textContent=`${f(s[2])} binanın yüksekliği çevresinden tahmin`;
$('mb').onclick=()=>{$('bilgi').hidden=false};$('bilgi').querySelector('.x').onclick=()=>{$('bilgi').hidden=true};$('src').onclick=()=>{uS.value=uS.value?0:1;$('src').textContent=uS.value?'Normal renklere dön':'Binaları bu renklerle göster';$('bilgi').hidden=true;kirli=2}}

// ---------- hareket bulanıklığı: çizilen kare kopyalanır, ufuk noktasından dışarı doğru yumuşatılır; araç net kalır
let blr=true;try{blr=(localStorage.getItem('kirac-blur')??(matchMedia('(prefers-reduced-motion:reduce)').matches?'0':'1'))=='1'}catch(e){}
const bU={t:{value:null},o:{value:new T.Vector2},k:{value:0},m:{value:new T.Vector4},w:{value:0}},bS=new T.Scene,bC=new T.OrthographicCamera(-1,1,1,-1,0,1),bV=new T.Vector2,bP=new V3;let bT=null,bA=0;
bS.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:bU,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 o;uniform float k,w;uniform vec4 m;
void main(){vec2 d=u-o,e=(u-m.xy)/m.zw;float g=smoothstep(.85,1.35,length(e))*k*smoothstep(.04,.6,length(d));vec2 s=(d*g+vec2(w*g*2.,0.));float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 c=vec3(0.);for(int i=0;i<9;i++)c+=texture2D(t,u-s*((float(i)+j)/9.)).rgb;gl_FragColor=vec4(c/9.,1.);}`})));
function bulanik(){const a=surus.a,v=abs(a.v);if(!blr||v<9||mod!='s')return;R.getDrawingBufferSize(bV);if(!bT||bT.image.width!=bV.x||bT.image.height!=bV.y){if(bT)bT.dispose();bT=new T.FramebufferTexture(bV.x,bV.y);bT.minFilter=bT.magFilter=T.LinearFilter;bU.t.value=bT}
bP.set(a.x-sin(a.a)*90,a.y+2,a.z-cos(a.a)*90).project(cam);if(bP.z>1)return;bU.o.value.set(clamp(bP.x*.5+.5,-.3,1.3),clamp(bP.y*.5+.5,.2,.9));const h=surus.tip().yuk;bP.set(a.x,a.y+h*.78,a.z);const D=bP.distanceTo(cam.position);bP.project(cam);const q=1/(D*Math.tan(cam.fov*PI/360));surus.K.ic?bU.m.value.set(0,-9,.1,.1):bU.m.value.set(bP.x*.5+.5,bP.y*.5+.5,q*1.35/cam.aspect,q*h*.95);
let w=a.a-bA;w-=2*PI*round(w/(2*PI));bA=a.a;bU.w.value+=(clamp(w*6,-.5,.5)-bU.w.value)*.25;bU.k.value=min(1,(v-9)/20)*.135;R.copyFramebufferToTexture(bV.set(0,0),bT);const x=R.autoClear;R.autoClear=false;R.render(bS,bC);R.autoClear=x}
$('sbl').onclick=()=>{blr=!blr;$('sbl').setAttribute('aria-pressed',blr);try{localStorage.setItem('kirac-blur',blr?1:0)}catch(e){}};$('sbl').setAttribute('aria-pressed',blr);
// ---------- döngü: yalnızca bir şey değişince çizer, telefonu ısıtmaz
let po=min(devicePixelRatio||1,2),og=.016,on2=0;function olc(dt){if(kirli<=0||dt<=0){on2=0;return}og+=(dt-og)*.05;if(++on2>50&&og>.0235&&po>1.1){po=max(1,po-.25);on2=0;og=.016;R.setPixelRatio(po);boyut()}else if(on2>90&&og>.03&&po<=1.1&&blr){blr=false;$('sbl').setAttribute('aria-pressed',false);on2=0}}
const boyut=()=>{R.setSize(innerWidth,innerHeight,false);kirli=3};addEventListener('resize',boyut);addEventListener('orientationchange',()=>{for(const t of[150,500,1000])setTimeout(boyut,t)});boyut();
let son=performance.now();function ciz(t){const dt=min(.05,(t-son)/1000);son=t;if(ucus){ucus.t=min(1,ucus.t+dt/.9);const k=1-(1-ucus.t)**3,{b,s}=ucus;for(const i of['x','z','a','e'])H[i]=b[i]+(s[i]-b[i])*k;H.d=b.d*(s.d/b.d)**k;if(ucus.t==1){ucus=null;sakla()}kirli=2}
if(mod=='y')yuru(dt);if(mod=='s')surKare(dt);if(mod!='h')agacZ.value+=dt;olc(dt);if(kirli>0){kirli--;kamera();R.render(S,cam);if(mod=='s')bulanik();etiket()}requestAnimationFrame(ciz)}
durum(93,'Araçlar hazırlanıyor');kamera();R.render(S,cam);await bekle();await havaKur(hava);await arabaya();if(mod=='s')surus.kam(cam,.016);kamera();R.render(S,cam);etiket();durum(100,'Hazır');
{const k=max(0,2600-performance.now());setTimeout(()=>{$('yuk').classList.add('git');setTimeout(()=>$('yuk').remove(),550)},k+250)}
window.__h={H,Y,gec,uc,sec,vur,yuru,joy,arabaya,surKare,get surus(){return surus},get oyun(){return oyun},hucre,YI,uN,havaKur,enYakinYol,YOL,binaAt,bIz,bk,icinde,R,S,cam,kare(){kamera();R.shadowMap.needsUpdate=true;R.render(S,cam);if(mod=='s')bulanik();etiket()},src:uS,get mod(){return mod}};
if(!window.__dur)requestAnimationFrame(ciz);
