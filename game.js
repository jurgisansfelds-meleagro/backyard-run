import * as T from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';import {HDRLoader} from './lib/HDRLoader.js';import {mergeGeometries} from './lib/BufferGeometryUtils.js';
import {toyCar} from './toy.js';import {sparkleTruck} from './sparkle.js';import {fireBike} from './firebike.js';import {santaCar} from './santa.js';import {vitara} from './vitara.js';import * as K from './track.js';import {WORLDS,yardEnd,wrapper} from './worlds.js';import {family,points} from './scores.js';import {GOALS,mission} from './missions.js';import {relight,setLight,lightCar,carShade} from './relight.js';import {damage} from './damage.js';
const $=i=>document.getElementById(i),{sin,cos,abs,min,max,PI,hypot}=Math,rnd=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647};let seed=11;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});document.body.prepend(R.domElement);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.9;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.12,900);
scene.fog=new T.Fog('#b4bfae',70,420);
const sunDir=new T.Vector3(-.72,.6,-.36).normalize(),sun=new T.DirectionalLight('#ffe9c8',4.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-17,right:17,top:26,bottom:-14,near:1,far:110});sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;scene.add(sun,sun.target);

// ---------- loading ----------
const TL=new T.TextureLoader(),aniso=min(8,R.capabilities.getMaxAnisotropy());let done=0,total=1;
const tick=()=>{done++;$('go').textContent='Loading '+Math.round(done/total*100)+'%'};
const tex=(n,srgb=true,flip=true,rep=true)=>{total++;return TL.loadAsync('./tex/'+n+'.jpg').then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.flipY=flip;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;tick();owned.push(t);return t})};let owned=[];
const glb=n=>{total++;return new GLTFLoader().loadAsync('./models/'+n+'.glb').then(g=>{tick();return g.scene})};
const pbr=async(n,o={})=>{const[map,nrm,orm]=await Promise.all([tex(n+'_col',true,false),tex(n+'_nrm',false,false),tex(n+'_orm',false,false)]);return new T.MeshStandardMaterial({map,normalMap:nrm,roughnessMap:orm,metalnessMap:orm,aoMap:o.ao?orm:null,roughness:1,metalness:1})};
const hdr=n=>{total++;return new HDRLoader().loadAsync('./tex/'+n+'.hdr').then(t=>{const d=t.image.data,one=T.DataUtils.toHalfFloat(24);if(t.type===T.HalfFloatType)for(let i=0;i<d.length;i++)if(d[i]>one&&d[i]<0x8000)d[i]=one;t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;tick();return t})};

const A={};
await Promise.all([Promise.all(['grass','dirt','rock','bark','planks','clay','leather'].map(async n=>A[n]=await tex(n))),
 (total+=7,toyCar('./',tick).then(c=>A.toy=c)),sparkleTruck('./',tick).then(c=>A.truck=c),fireBike('./',tick).then(c=>A.bike=c),santaCar().then(c=>A.santa=c),vitara().then(c=>A.vitara=c)]).catch(e=>{$('go').textContent='Could not load. Reload the page';throw e});
const pm=new T.PMREMGenerator(R);
// everything that belongs to the current world hangs under W and is thrown away when the world changes
// soft light from behind the camera, for tracks where the sun stands straight ahead and leaves the car in its own shade
const fillL=new T.DirectionalLight('#ffe2c4',0);fillL.position.set(.4,.32,1);fillL.visible=false;scene.add(fillL);
let carGlow=1,envRT=null,W=new T.Group(),world=null,spinRot=3.4,floorMirror=false;
function light({env,back,rot=3.4,bgI=2.5,envI=1.15,dir=[-.72,.6,-.36],color='#ffe9c8',power=4.6,fog=['#b4bfae',70,420],expo=.9,night=false,fill=0,carEnv=1}){carGlow=carEnv;fillL.intensity=fill;fillL.visible=fill>0;sun.castShadow=!night;envRT?.dispose();A.back?.dispose();envRT=pm.fromEquirectangular(env);A.env=envRT.texture;env.dispose();back.mapping=T.EquirectangularReflectionMapping;A.back=back;spinRot=rot;
 scene.background=back;scene.environment=A.env;scene.backgroundRotation.y=scene.environmentRotation.y=rot;scene.backgroundIntensity=bgI;scene.environmentIntensity=envI;sunDir.set(...dir).normalize();sun.color.set(color);sun.intensity=power;scene.fog.color.set(fog[0]);scene.fog.near=fog[1];scene.fog.far=fog[2];expoBase=expo;
 for(const m of carMats){m.envMap=A.env;m.envMapRotation.y=rot;m.needsUpdate=true}}
let expoBase=.9;
// a sharp piece of the room photo, straight ahead, in front of the soft all-round one
function farView(map,bright,rot0=0){const n=48,m=20,P=[],U=[],C=[],I=[],D=PI/180;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=(-75+150*i/n)*D,e=(-22+68*j/m)*D;P.push(sin(a)*cos(e)*700,sin(e)*700,-cos(a)*cos(e)*700);U.push(i/n,j/m);C.push(1,1,1,min(1,i/3,(n-i)/3)*min(1,(m-j)/3)*min(1,j/2));if(i<n&&j<m){const q=j*(n+1)+i;I.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;const o=new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,depthTest:true,fog:false,side:T.DoubleSide,color:new T.Color(bright,bright,bright)}));o.renderOrder=-5;o.frustumCulled=false;o.onBeforeRender=(r,s,c)=>{o.position.copy(c.position);o.updateMatrixWorld();o.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld)};W.add(o)}

// ---------- photo materials: box projected, with relief taken from the photo itself ----------
const BUMP=`vec3 reliefN(vec3 p,vec3 n,float h,float f){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*f;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}\n`;
function photo(map,scale,{relief=.08,tint='#fff',rough=.9,rotate=false,env=1,side=T.FrontSide,moss=0,world=true,fine=0}={}){
 const m=new T.MeshStandardMaterial({color:tint,roughness:rough,side});if(env!==1){m.envMap=A.env;m.envMapIntensity=env;m.envMapRotation.y=spinRot}
 m.onBeforeCompile=s=>{s.uniforms.pm={value:map};
  s.vertexShader='varying vec3 vP,vN3;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  ${world?'vP=(modelMatrix*vec4(transformed,1.)).xyz;vN3=mat3(modelMatrix)*objectNormal;':'vP=transformed;vN3=objectNormal;'}`);
  s.fragmentShader='uniform sampler2D pm;varying vec3 vP,vN3;float relH;\n'+BUMP+s.fragmentShader.replace('#include <map_fragment>',`vec3 w=pow(abs(normalize(vN3)),vec3(5.));w/=w.x+w.y+w.z;vec3 q=vP*${scale.toFixed(4)};
  vec3 tc=texture2D(pm,${rotate?'q.yz':'q.zy'}).rgb*w.x+texture2D(pm,${rotate?'q.zx':'q.xz'}).rgb*w.y+texture2D(pm,${rotate?'q.yx':'q.xy'}).rgb*w.z;
  vec3 hc=texture2D(pm,${rotate?'q.yz':'q.zy'},1.5).rgb*w.x+texture2D(pm,${rotate?'q.zx':'q.xz'},1.5).rgb*w.y+texture2D(pm,${rotate?'q.yx':'q.xy'},1.5).rgb*w.z;relH=dot(hc,vec3(.33));${fine?`{vec2 fq=q.xz*${fine.toFixed(2)};fq=mat2(.8,-.6,.6,.8)*fq;float fa=dot(texture2D(pm,fq).rgb,vec3(.333))/max(.02,dot(texture2D(pm,fq,9.).rgb,vec3(.333)));tc*=mix(1.,clamp(fa,.45,1.6),w.y*.75*exp(-length(vViewPosition)*.05));}`:''}${moss?`float mo=smoothstep(.45,.8,normalize(vN3).y+(relH-.3)*1.6);tc=mix(tc,vec3(.10,.15,.03)*(.5+relH*2.),mo*${moss.toFixed(2)});`:''}
  diffuseColor.rgb*=tc;`).replace('#include <normal_fragment_maps>',`normal=reliefN(-vViewPosition,normal,relH*${relief.toFixed(3)}*exp(-length(vViewPosition)*.05),faceDirection);`);
 };m.customProgramCacheKey=()=>[scale,relief,rotate,moss,world,fine].join();return m}
let M;const makeM=()=>M={rock:photo(A.rock,.16,{relief:.16,rough:.88,moss:.25}),stone:photo(A.rock,.3,{relief:.1,rough:.8}),
 wood:photo(A.planks,.11,{relief:.05,tint:'#c4a585',rough:.75,world:false,rotate:true}),pine:photo(A.planks,.16,{relief:.05,tint:'#e8c79a',rough:.7,world:false}),
 bark:photo(A.bark,.16,{relief:.3,rough:.95,world:false,moss:.5}),barkIn:photo(A.bark,.22,{relief:.14,tint:'#d9ab7e',env:2.4,world:false,side:T.BackSide}),
 clay:photo(A.clay,.12,{relief:.03,tint:'#a9603f',rough:.82,world:false}),clayIn:photo(A.clay,.12,{relief:.03,tint:'#b0633f',rough:.85,env:2.2,world:false,side:T.BackSide}),
 paint:new T.MeshStandardMaterial({color:'#f0a30a',roughness:.45}),black:new T.MeshStandardMaterial({color:'#1b1a17',roughness:.6})};
const mesh=(g,m,p=W,cast=true)=>{const o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};
const put=(o,s,lat,y,yaw=0)=>{const p=K.at(s,lat);o.position.set(p.x,y,-p.s);o.rotation.y=-(p.yaw+yaw);return o};
const gy=(s,lat=0)=>{const p=K.at(s,lat);return K.ground(p.x,p.s)};

const time={value:0};
function boardMesh(S,th,m){const L=hypot(S.len,S.y1-S.y0),o=mesh(new T.BoxGeometry(S.wid,th,L),m);o.position.set(S.x,(S.y0+S.y1)/2-th/2,-S.s);o.rotation.order='YXZ';o.rotation.y=-S.th;o.rotation.x=Math.atan2(S.y1-S.y0,S.len);return o}
function chevrons(o,wid,L){const sh=new T.Shape();const w=wid*.36,h=.42;sh.moveTo(-w,0);sh.lineTo(0,h);sh.lineTo(w,0);sh.lineTo(w,.36);sh.lineTo(0,h+.36);sh.lineTo(-w,.36);const g=new T.ShapeGeometry(sh).rotateX(-PI/2);
 for(let i=0;i<3;i++){const c=mesh(g,M.black,o,false);c.position.set(0,.082,L*.34-i*L*.27)}}
function ramp(s,lat,o={}){const len=o.len||4.4,wid=o.wid||3,rise=o.rise||1.35,g=gy(s-len/2,lat);const S=K.board(s,lat,len,wid,g+.03,g+rise);const m=boardMesh(S,.16,M.paint);chevrons(m,wid,len);
 for(const e of[-1,1]){const leg=mesh(new T.BoxGeometry(.22,rise+.8,.22),M.pine,m);leg.rotation.x=-m.rotation.x;leg.position.set(e*(wid/2-.2),-(rise+.8)/2,-len/2+.3)}return S}
const rockG=[0,1,2,3].map(k=>{const g=new T.IcosahedronGeometry(1,12),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const f=(a,z)=>K.noise(v.x*a+k*9+z+20,v.y*a+v.z*a*.8+k*3+20);const r=.72+.42*f(1.3,0)+.16*f(3.1,5)+.05*f(8,2);v.multiplyScalar(r);v.y*=.78;p.setXYZ(i,v.x,v.y,v.z)}
 const flat=g;flat.deleteAttribute('normal');flat.deleteAttribute('uv');const n=new T.BufferGeometry(),map=new Map(),P=[],I=[];for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>q.toFixed(4)).join();if(!map.has(key)){map.set(key,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i))}I.push(map.get(key))}n.setAttribute('position',new T.Float32BufferAttribute(P,3));n.setIndex(I);n.computeVertexNormals();return n});
function rock(s,lat,r,solid=true){const y=gy(s,lat),o=put(mesh(rockG[rnd(0,4)|0],r>.9?M.rock:M.stone),s,lat,y+r*.22,rnd(0,6));o.scale.setScalar(r);if(solid){const p=K.at(s,lat);K.hit(p.x,p.s,r*.86,y-2,y+r*.85,{rock:{o,r,y}})}return o}
function log(s,lat,len,r){const t=K.tube(s,lat,len,r),grp=new T.Group();W.add(grp);grp.position.set(t.x,t.base+r,-t.s);grp.rotation.y=-t.th;return[t,grp]}

const cloth=c=>{const m=photo(A.leather,.22,{relief:.03,rough:.7,world:false});m.color.set(c).multiplyScalar(2.2);return m},page=new T.MeshStandardMaterial({color:'#e9dfc6',roughness:.95});
{const c=document.createElement('canvas');c.width=8;c.height=128;const x=c.getContext('2d');for(let i=0;i<128;i++){x.fillStyle=`hsl(40 ${28+rnd(0,12)}% ${70+rnd(0,20)}%)`;x.fillRect(0,i,8,1)}page.map=new T.CanvasTexture(c);page.map.colorSpace=T.SRGBColorSpace;page.color.set('#fff')}
function book(s,lat,len,wid,top,th,col,yaw=0){const S=K.board(s,lat,len,wid,top,top,{solid:true,yaw}),g=new T.Group();W.add(g);g.position.set(S.x,top-th/2,-S.s);g.rotation.y=-S.th;const m=cloth(col),t=.12;
 mesh(new T.BoxGeometry(wid,t,len),m,g).position.y=th/2-t/2;mesh(new T.BoxGeometry(wid,t,len),m,g).position.y=-th/2+t/2;const sp=mesh(new T.CylinderGeometry(th/2,th/2,len,24,1,true,PI,PI),m,g);m.side=T.DoubleSide;sp.rotation.x=PI/2;sp.scale.x=.35;sp.position.x=-wid/2;
 mesh(new T.BoxGeometry(wid-.45,th-t*2,len-.4),page,g).position.x=.05;return S}
const makeBall=()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.fillStyle='#b9cf2f';x.fillRect(0,0,1024,512);for(let i=0;i<26000;i++){x.strokeStyle=`hsla(${64+rnd(0,10)} 68% ${38+rnd(0,32)}% / .5)`;x.beginPath();const a=rnd(0,1024),b=rnd(0,512);x.moveTo(a,b);x.lineTo(a+rnd(-7,7),b+rnd(-7,7));x.stroke()}
 x.strokeStyle='#eceadd';x.lineWidth=15;x.beginPath();for(let i=0;i<=1024;i+=4){const y=256+130*sin(i/1024*4*PI);i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshPhysicalMaterial({map:t,bumpMap:t,bumpScale:2,roughness:1,sheen:.6,sheenColor:new T.Color('#dbe87a'),sheenRoughness:.6});return mesh(new T.SphereGeometry(1.7,48,32),m)};
let ball=null,ballHit=null,waterY=[];
const carU={value:new T.Vector3(0,-99,0)};
const bladeG=(()=>{const P=[],N=[],H=[],I=[],n=5;for(let i=0;i<=n;i++){const t=i/n,w=.075*Math.pow(1-t,.62)+.002,z=-.42*t*t;P.push(-w,t,z+.03*(1-t),0,t,z,w,t,z+.03*(1-t));N.push(-.5,.35,.8,0,.35,1,.5,.35,.8);H.push(t,-1,t,0,t,1);if(i<n){const a=i*3;I.push(a,a+1,a+3,a+3,a+1,a+4,a+1,a+2,a+4,a+4,a+2,a+5)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('bl',new T.Float32BufferAttribute(H,2));g.setIndex(I);return g})();
const sway=s=>{s.uniforms.t=time;s.uniforms.car=carU;s.vertexShader='uniform float t;uniform vec3 car;\n'+s.vertexShader};
const grassM=new T.MeshStandardMaterial({roughness:.55,side:T.DoubleSide});
grassM.onBeforeCompile=s=>{sway(s);s.uniforms.sd={value:sunDir};
 s.vertexShader='attribute vec2 bl;varying vec2 vB;varying vec3 vWp;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(normal);').replace('#include <defaultnormal_vertex>',`mat3 im=mat3(instanceMatrix);vec3 wn=normalize(im*objectNormal);wn=normalize(mix(wn,vec3(0.,1.,0.),.55));vec3 transformedNormal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
 .replace('#include <project_vertex>',`vec4 wp=instanceMatrix*vec4(transformed,1.);vec3 ro=instanceMatrix[3].xyz;float k=bl.x*bl.x;
  wp.x+=k*(.13*sin(t*1.7+ro.x*.35+ro.z*.22)+.05*sin(t*4.3+ro.z*1.7));vec3 dv=wp.xyz-car;float nr=smoothstep(1.7,.4,length(dv.xz))*smoothstep(1.6,.2,abs(dv.y));wp.xz+=normalize(dv.xz+.001)*nr*k*1.2;wp.y-=nr*k*.7;
  vB=bl;vWp=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>','vec4 worldPosition=wp;');
 s.fragmentShader='uniform vec3 sd;varying vec2 vB;varying vec3 vWp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  diffuseColor.rgb*=mix(.22,1.12,smoothstep(0.,.75,vB.x))*(1.-.22*smoothstep(.35,0.,abs(vB.y)))*(1.+.10*sin(vB.y*21.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.33,.13),smoothstep(.86,1.,vB.x)*.6);`)
 .replace('#include <emissivemap_fragment>',`float back=pow(max(dot(normalize(vWp-cameraPosition),sd),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.2,.5)*(.12+1.1*back)*vB.x;`)};
async function yard(){
 const[env,back,bottle,avocado,lantern,bM,aM,lM]=await Promise.all([hdr('sky'),tex('sky'),glb('waterbottle'),glb('avocado'),glb('lantern'),pbr('waterbottle'),pbr('avocado'),pbr('lantern')]);Object.assign(A,{bottle,avocado,lantern,bottleM:bM,avocadoM:aM,lanternM:lM});
 light({env,back});makeM();
// ---------- ground ----------
const groundM=new T.MeshStandardMaterial({roughness:.95});
groundM.onBeforeCompile=s=>{Object.assign(s.uniforms,{gt:{value:A.grass},dt:{value:A.dirt}});
 s.vertexShader='attribute vec2 zone;varying vec2 vZ;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvZ=zone;vW=position;');
 s.fragmentShader='uniform sampler2D gt,dt;varying vec2 vZ;varying vec3 vW;float relH,wet;\n'+BUMP+s.fragmentShader.replace('#include <map_fragment>',`
 vec3 g=texture2D(gt,vW.xz*.07).rgb*(.55+.9*texture2D(gt,vW.xz*.013).g);g*=vec3(.75,.72,.55);
 vec3 d=mix(texture2D(dt,vW.xz*.062).rgb,texture2D(dt,vW.zx*.027+.3).rgb,.35);float l=dot(d,vec3(.4));
 float k=smoothstep(2.5,4.4,abs(vZ.x)+(l-.18)*7.);wet=vZ.y;
 float rut=exp(-pow((abs(vZ.x)-.75)*2.4,2.));d*=1.-.22*rut;
 vec3 c=mix(d*1.15,g*.6,k);float far=exp(-length(vViewPosition)*.07);relH=mix(dot(texture2D(dt,vW.xz*.062,1.6).rgb,vec3(.4))*.42,texture2D(gt,vW.xz*.07,1.6).g*.25,k)*far;c*=1.-.55*wet;diffuseColor.rgb*=c;`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.5,wet);').replace('#include <normal_fragment_maps>','normal=reliefN(-vViewPosition,normal,relH,faceDirection);')};
{const xs=[];for(let a=-60;a<=60;){xs.push(a);const b=abs(a);a+=b<9?.5:b<20?1.2:5}const NX=xs.length,CH=30;
 for(let s0=-60;s0<K.END+90;s0+=CH){const N=CH/.5,P=[],Z=[],Nn=[],I=[];
  for(let j=0;j<=N;j++){const s=s0+j*.5;for(const a of xs){const x=K.px(s)+a,e=.12,h=K.ground(x,s);P.push(x,h,-s);let nx=K.ground(x-e,s)-K.ground(x+e,s),nz=K.ground(x,s+e)-K.ground(x,s-e),l=hypot(nx,nz,2*e);Nn.push(nx/l,2*e/l,nz/l);
   let w=0;for(const[p,q]of K.RIVERS)w=max(w,K.band(s,p-1.5,q+1.5,1.5));Z.push(K.lateral(x,s),max(w,.55*K.band(s,...K.HALF,6)*(1-K.smooth(3,7,abs(a)))))}}
  for(let j=0;j<N;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+NX;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('zone',new T.Float32BufferAttribute(Z,2));g.setIndex(I);mesh(g,groundM)}}

// ---------- water ----------
for(const[a,b]of K.RIVERS){const m=new T.MeshPhysicalMaterial({color:'#28351f',roughness:.06,metalness:0,transparent:true,opacity:.86,clearcoat:1,clearcoatRoughness:.03});
 m.onBeforeCompile=s=>{s.uniforms.t=time;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform float t;varying vec3 vW;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`vec2 p=vW.xz;vec2 g=vec2(0.);for(int i=0;i<5;i++){float f=float(i);vec2 d=vec2(cos(f*2.1+.2),sin(f*1.7));float w=1.4+f*1.35;g+=d*cos(dot(p,d)*w+t*(2.+f*.7)+sin(p.y*.9+f)*1.3)*.075;}normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);`)};
 const c=(a+b)/2,w=mesh(new T.PlaneGeometry(130,b-a+4).rotateX(-PI/2),m,W,false);w.position.set(K.px(c),gy(c)+1.15,-c)}
waterY=K.RIVERS.map(([a,b])=>gy((a+b)/2)+1.15);

// ---------- things on the track ----------
[[29,-1.5,.85],[35,1.6,1],[41,-1.9,.9],[107,-2.1,1],[119,2.3,.9],[157,2.6,1.1],[160,-3,.8],[327,2.6,.9],[381,-1.4,1],[387,1.9,1.1],[393,-1.8,.9]].forEach(a=>rock(...a));
ramp(56,.2);
// garden hose to jump over
{const pts=[];for(let i=-10;i<=10;i++){const p=K.at(64+sin(i*.5)*1.2,i*1.7);pts.push(new T.Vector3(p.x,K.ground(p.x,p.s)+.26,-p.s))}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),160,.33,14),new T.MeshPhysicalMaterial({color:'#2f6b2c',roughness:.38,clearcoat:.3}))}
// flowerpot tunnel
{const[t,g]=log(87,0,11,2.7),r=t.r,L=t.len;const pro=[[r+.45,L/2],[r+.45,L/2-2],[r+.16,L/2-2.1],[r+.1,-L/2]].map(a=>new T.Vector2(...a));
 mesh(new T.LatheGeometry(pro,72).rotateX(PI/2),M.clay,g);M.clay.side=T.DoubleSide;mesh(new T.CylinderGeometry(r,r,L,72,1,true).rotateX(PI/2),M.clayIn,g,false);
 for(const e of[-1,1])mesh(new T.RingGeometry(r,r+(e>0?.45:.1),72),M.clay,g,false).position.z=e*L/2}
// avocado
{const o=A.avocado.children[0],m=o.isMesh?o:o.children[0];const a=new T.Mesh(m.geometry,A.avocadoM);a.castShadow=a.receiveShadow=true;a.geometry.center();a.scale.setScalar(62);a.rotation.set(PI/2-.12,.0,.6);const g=new T.Group();g.add(a);W.add(g);put(g,113,2.3,gy(113,2.3)+.75,.4);const p=K.at(113,2.3);K.hit(p.x,p.s,1.35,-9,gy(113,2.3)+1.5,{prop:g,pr:.75})}
ramp(134.6,0,{wid:5,rise:1.5});ramp(223,-.3);
// books bridge
const bt=max(gy(251),gy(262),gy(275))+2.3;
{const g=gy(237);const S=K.board(241.6,0,9.4,2.7,g,bt+.04);boardMesh(S,.2,M.wood);
 book(252,0,12,7.5,bt,1.1,'#7b2a24',.05);book(252.2,.3,12.4,8,bt-1.1,1.5,'#23405a',-.08);book(252,-.2,12.2,7.6,bt-2.6,1.6,'#3d5a34',.1);
 book(270,-.2,11.5,8,bt-.8,1.3,'#c08a2b',-.06);book(270,.2,12,8.4,bt-2.1,1.8,'#5a2a45',.08);
 const e=gy(286);const D=K.board(280.6,-.1,10.4,3,bt-.76,e);boardMesh(D,.2,M.wood)}
// hollow log
{const[t,g]=log(303,0,15,2.8),r=t.r,L=t.len,gg=new T.CylinderGeometry(r+.6,r+.6,L,96,40,true).rotateX(PI/2),p=gg.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),z=p.getZ(i),k=1+.05*sin(a*9+sin(z*.5)*.6)+.035*sin(a*23+z*.3)+.05*(K.noise(a*3+30,z*.5+30)-.5);p.setX(i,p.getX(i)*k);p.setY(i,p.getY(i)*k)}gg.computeVertexNormals();mesh(gg,M.bark,g);
 mesh(new T.CylinderGeometry(r,r,L,64,1,true).rotateX(PI/2),M.barkIn,g,false);const ring=photo(A.planks,.2,{tint:'#a98256',world:false,side:T.DoubleSide});for(const e of[-1,1])mesh(new T.RingGeometry(r,r+.62,64),ring,g,false).position.z=e*(L/2-.02)}
// bottle lying across the trail
{ramp(330.5,0,{rise:1.5});const m=A.bottle.children[0];const b=new T.Mesh((m.isMesh?m:m.children[0]).geometry,A.bottleM);b.castShadow=b.receiveShadow=true;b.scale.setScalar(27);b.rotation.z=PI/2;const g=new T.Group();g.add(b);W.add(g);const s=337;put(g,s,0,gy(s)+1.0,.12);for(let l=-3.2;l<=3.2;l+=.8){const p=K.at(s,l);K.hit(p.x,p.s,1.0,-9,gy(s)+1.7,{prop:g,pr:1})}}
// second stream: plank bridge on the left, ramp on the right
{const y=max(gy(345.5,-1.9),gy(360.5,-1.9))+.12,g=gy(343,-1.9);const u=K.board(344.2,-1.9,2.4,2.3,g,y);boardMesh(u,.18,M.wood);const S=K.board(353,-1.9,15.4,2.3,y,y);boardMesh(S,.3,M.wood);const d=K.board(361.6,-1.9,2.6,2.3,y,gy(363,-1.9));boardMesh(d,.18,M.wood);ramp(344.8,1.9,{wid:2.7,rise:1.55,len:4})}
// lantern
{const g=new T.Group();A.lantern.traverse(o=>{if(o.isMesh){o.material=A.lanternM;o.castShadow=true}});g.add(A.lantern);g.scale.setScalar(.95);W.add(g);put(g,372,7.5,gy(372,7.5)-.2,PI)}
// finish
{const g=new T.Group();W.add(g);put(g,K.END,0,gy(K.END));for(const e of[-1,1]){const p=mesh(new T.CylinderGeometry(.22,.26,8,18),M.pine,g);p.position.set(e*4.6,3.6,0)}
 const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');for(let i=0;i<32;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?'#f3efe4':'#1b1a18';x.fillRect(i*16,j*16,16,16)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;
 const f=new T.PlaneGeometry(9.2,1.7,40,8),p=f.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i);p.setZ(i,.14*sin(X*2.3)*(1-(p.getY(i)+.85)/2.2));p.setY(i,p.getY(i)-.35*(1-(X/4.6)**2))}f.computeVertexNormals();mesh(f,new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.9}),g).position.y=6.6}
ball=makeBall();ballHit=K.hit(0,0,1.7,-99,99,{ball:true});

// stones and fence as scenery
for(const[a,b]of K.RIVERS)for(let i=0;i<26;i++){const l=rnd(3.6,24)*(i%2?1:-1);const s=rnd(a-2.4,b+2.4),r=rnd(.4,1.7);rock(s,l,abs(l)<8?min(r,.85):r,abs(l)<9)}
for(let i=0;i<46;i++){const l=rnd(6,18)*(rnd()<.5?-1:1);rock(rnd(8,414),l,rnd(.4,2.1),false)}
{const n=276,g=new T.BoxGeometry(4.5,42,.7),f=new T.InstancedMesh(g,photo(A.planks,.035,{tint:'#a88f74',relief:.1,rotate:true,rough:.9}),n),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();for(let i=0;i<n;i++){const s=-50+i*4.8;e.set(0,PI/2,rnd(-.012,.012));m.compose(new T.Vector3(50+rnd(-.2,.2),17+rnd(-.7,.7),-s),q.setFromEuler(e),new T.Vector3(1,1,1));f.setMatrixAt(i,m)}f.frustumCulled=false;f.material.fog=false;W.add(f)}

// ---------- grass ----------
const GC=20,clear=[];for(const t of K.tubes)clear.push([t.s-t.len/2-.5,t.s+t.len/2+.5,t.r+1]);clear.push([236,286,5],[696,744,4.6],[760,792,13],[938,1014,3.2],[1026,1062,6]);
{const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3(),c=new T.Color();
 for(let s0=-20;s0<K.END+50;s0+=GC){const list=[];const N=6200;for(let i=0;i<N;i++){const s=s0+rnd(0,GC),a=2.9+Math.pow(rnd(),1.75)*20,l=a*(rnd()<.5?-1:1);if(K.RIVERS.some(([p,r])=>s>p-1.6&&s<r+1.6))continue;if(clear.some(k=>s>k[0]&&s<k[1]&&a<k[2]))continue;if(K.band(s,...K.HALF,4)>.5&&a<6.8)continue;
   const patch=K.noise(s*.22+50,l*.3+50),edge=K.smooth(2.8,5.6,a);if(edge<.35&&rnd()>.25+edge)continue;list.push([s,l,(.35+1.55*edge)*(.6+.75*patch)*rnd(.65,1.2)])}
  const im=new T.InstancedMesh(bladeG,grassM,list.length);let ax=0,ay=0;list.forEach(([s,l,h],i)=>{const p=K.at(s,l);e.set(rnd(-.28,.28),rnd(0,6.28),rnd(-.28,.28));v.set(p.x,K.ground(p.x,p.s)-.04,-p.s);sc.set(rnd(.75,1.35),h,h);m.compose(v,q.setFromEuler(e),sc);im.setMatrixAt(i,m);const dry=rnd()<.07;c.setHSL(dry?.13:.225+rnd(0,.05),dry?.42:rnd(.5,.72),dry?.34:rnd(.13,.25));im.setColorAt(i,c)});
  im.receiveShadow=true;im.computeBoundingSphere();im.boundingSphere.radius+=2;W.add(im)}}
// daisies and dandelions
function flower(n,petals,colP,colC,r){const parts=[],col=(g,c)=>{const k=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=k.r;a[i+1]=k.g;a[i+2]=k.b}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g};
 parts.push(col(new T.CylinderGeometry(.035,.05,3.4,6,6,true).translate(0,1.7,0),'#4c6b22'),col(new T.SphereGeometry(r*.3,14,8).scale(1,.5,1).translate(0,3.45,0),colC));
 for(let i=0;i<petals;i++){const g=new T.PlaneGeometry(r*.24,r*.8,2,4).translate(0,r*.62,0),p=g.attributes.position;for(let j=0;j<p.count;j++){const y=p.getY(j)/r,x=p.getX(j);p.setX(j,x*sin(min(1,(1.12-y)*2.6)*1.45));p.setZ(j,.16*r*y*y+abs(x)*.35)}g.computeVertexNormals();g.rotateX(-PI/2+.12+(i%2)*.1).rotateY(i/petals*2*PI+(i%3)*.05).translate(0,3.42,0);parts.push(col(g,colP))}
 const g=mergeGeometries(parts),mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide});mt.onBeforeCompile=s=>{sway(s);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3].x+instanceMatrix[3].z;transformed.x+=pow(position.y/3.4,2.)*.22*sin(t*1.5+ph);');s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.16;')};
 const im=new T.InstancedMesh(g,mt,n),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();for(let i=0;i<n;i++){let s,l;do{s=rnd(6,K.END+20);l=rnd(4.6,13)*(rnd()<.5?-1:1)}while(K.RIVERS.some(([a,b])=>s>a-3&&s<b+3)||clear.some(k=>s>k[0]&&s<k[1]&&abs(l)<k[2]+1));const p=K.at(s,l),z=rnd(.65,1.25);e.set(rnd(-.2,.35),rnd(0,6.3),rnd(-.2,.2));m.compose(new T.Vector3(p.x,K.ground(p.x,p.s)-.1,-p.s),q.setFromEuler(e),new T.Vector3(z,z,z));im.setMatrixAt(i,m)}im.castShadow=im.receiveShadow=true;im.frustumCulled=false;W.add(im)}
flower(200,17,'#f4f1ea','#e0a312',.85);flower(130,30,'#f0b90f','#d99a08',.62);

// small loose stones on the trail
for(const[s,l,r]of[[16,-1.1,.36],[45,-1.3,.42],[71,1.6,.34],[101,1.7,.4],[126,-1.5,.36],[152,1.5,.42],[183,1.4,.34],[228,1.5,.38],[291,-1.4,.36],[316,1.4,.42],[368,.9,.38],[399,-1.1,.36]]){const o=rock(s,l,r,false),p=K.at(s,l),y=gy(s,l);K.hit(p.x,p.s,r*.86,y-2,y+r,{loose:o,pr:r*.5})}
await yardEnd(kit());
}
// ---------- car ----------
// both toys share one root; the menu decides which one is on the track
const garage=[{...A.toy,wr:.205,tr:.42,tw:.1,sx:1,lean:1,lit:1,cam:0,jump:5,offroad:2,tough:3,handling:5,accel:5,weight:2,water:1,climb:2,special:'Turbo',ky:.62,kz:.15,lamps:[.34,.42,-.95]},{...A.truck,wr:.28,tr:.404,tw:.125,sx:1.06,lean:1.5,lit:1.7,cam:.4,jump:3,offroad:6,tough:5,handling:4,accel:3,weight:6,water:5,climb:5,special:'Smash',ky:1.2,kz:-.1,lamps:[.25,.86,-.88]},{...A.bike,wr:.174,tr:0,tw:.09,sx:.55,lean:.6,bank:.55,lit:1.1,cam:0,near:.8,tall:.98,jump:4,offroad:3,tough:2,handling:5,accel:6,weight:1,water:1,climb:3,special:'Blaze',ky:.5,kz:.72,lamps:[.065,.57,-.66]},{...A.santa,wr:.238,tr:.464,tw:.09,sx:1.12,lean:1,lit:.95,cam:.1,tall:1.25,jump:4,offroad:5,tough:4,handling:4,accel:3,weight:4,water:4,climb:3,special:'Fly',ky:.95,kz:.35,lamps:[.307,.62,-.92]},{...A.vitara,wr:.264,tr:.582,tw:.105,sx:1.2,lean:1.7,lit:1.15,cam:.5,tall:1.24,jump:2,offroad:6,tough:4,handling:4,accel:2,weight:5,water:6,climb:6,special:'4x4',ky:1.24,kz:.3,lamps:[.357,.61,-1.07]}],car=new T.Group(),carMats=garage.flatMap(g=>g.mats);scene.add(car);for(const g of garage)car.add(g.car);let ride=0,body,wheels;
for(const m of carMats){m.envMap=A.env;m.envMapRotation.y=3.4;m.envMapIntensity=1}
// soft contact shadow: the dark patch every real toy has under it
const contact=new T.Mesh(new T.PlaneGeometry(1.95,3.3).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{o:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying vec2 u;void main(){vec2 q=max(abs(u)*vec2(.85,1.45)-vec2(.28,.75),0.);gl_FragColor=vec4(.01,.008,.004,o*.8*smoothstep(.55,.0,length(q)));}'}));contact.position.y=.03;car.add(contact);

// ---------- headlamps: only in the dark basement ----------
// two real lights with shadows, a glow on each lamp and a faint beam in the dusty air
const lamps={on:[1,1],k:[1,1],grace:0,high:0,flick:0,power:0,u:{value:new T.Vector4(0,0,0,1)},dir:{value:new T.Vector2(0,-1)}},lampG=new T.Group();lampG.visible=false;car.add(lampG);const haloT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.06,'#b0b0b0');g.addColorStop(.18,'#4a4a4a');g.addColorStop(.42,'#161616');g.addColorStop(.72,'#050505');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
// one warm light that moves to the nearest lamp, stove or doorway of the basement
const accent=new T.PointLight('#fff',0,34,1.4);accent.visible=false;scene.add(accent);let glows=[];const glowAt=(s,l,y,c,i)=>{const p=K.at(s,l),o={s,x:p.x,y:K.ground(p.x,p.s)+y,z:-p.s,c:new T.Color(c),i};glows.push(o);return o};
const beams=[-1,1].map((e,i)=>{const g=new T.Group(),l=new T.SpotLight('#ffe2b4',0,95,.60,1,1.25);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.12;l.shadow.camera.far=60;l.shadow.bias=-.0012;l.shadow.normalBias=.02;l.target.position.set(e*1.25,-.3,-9);g.add(l,l.target);
 const bulb=new T.Mesh(new T.SphereGeometry(.042,14,10).scale(1,1,.5),new T.MeshBasicMaterial({color:new T.Color(6,5,3.6)})),halo=new T.Sprite(new T.SpriteMaterial({map:null,color:'#ffd9a0',transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));halo.scale.setScalar(.62);halo.position.z=-.07;
 const cone=new T.Mesh(new T.CylinderGeometry(.06,3.1,13,30,1,true).translate(0,-6.5,0).rotateX(PI/2+.045),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{o:{value:1}},vertexShader:'varying float a,f;void main(){a=1.-uv.y;vec4 v=modelViewMatrix*vec4(position,1.);f=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float o;varying float a,f;void main(){float q=1.-a;gl_FragColor=vec4(1.,.86,.62,o*.075*pow(f,1.4)*pow(1.-a,1.6)*smoothstep(0.,.03,a));}'}));cone.rotation.y=-e*.03;cone.frustumCulled=false;
 g.add(bulb,halo,cone);lampG.add(g);return{g,l,bulb,halo,cone,e}});
const lampsLeft=()=>lamps.on[0]+lamps.on[1];
function lampsFull(){lamps.on=[1,1];lamps.grace=lamps.high=lamps.flick=0;lampHud()}
function lampHud(){$('lp').childNodes.forEach((n,i)=>n.className=lamps.on[i]?'on':'');$('lp').setAttribute('aria-label',lampsLeft()+' of 2 headlamps working')}
// every hit against something solid breaks one headlamp
function loseLamp(){if(!world.night||S.auto||mode!=='play'||lamps.grace>0||!lampsLeft())return;lamps.grace=1.2;const L=garage[ride].lamps[0],near=S.steer>.1?1:S.steer<-.1?0:rnd()<.5?0:1,i=lamps.on[near]?near:1-near,e=i?1:-1;lamps.on[i]=0;lamps.flick=.7;lampHud();
 const x=S.x+sin(S.yaw)*1.1+e*L*cos(S.yaw),z=-S.s-cos(S.yaw)*1.1+e*L*sin(S.yaw);spark(x,S.y+.6,z,16,'#ffe9b0',2.6);[5200,6400,4300,7300,3900].forEach((f,j)=>tone(f,.09+.03*j,.05,f*.8,'triangle',j*.035));say(lampsLeft()?'One headlamp left!':'Lights out!',1300)}
const bulbK=(()=>{const g=mergeGeometries([new T.SphereGeometry(.3,20,14).translate(0,.62,0).toNonIndexed(),new T.CylinderGeometry(.24,.15,.22,18).translate(0,.32,0).toNonIndexed()]),b=mergeGeometries([new T.CylinderGeometry(.15,.15,.26,18).toNonIndexed().translate(0,.1,0),...[0,1,2].map(i=>new T.TorusGeometry(.152,.02,6,18).rotateX(PI/2).translate(0,.02+i*.08,0).toNonIndexed()),new T.SphereGeometry(.09,10,8).translate(0,-.05,0).toNonIndexed()]);return[g,b]})(),bulbM=[new T.MeshBasicMaterial({color:new T.Color(3.2,2.2,.9)}),new T.MeshStandardMaterial({color:'#c9b26a',metalness:.9,roughness:.3})];
function addBulb(s,l,y=.55){const p=K.at(s,l),o=new T.Group();W.add(o);bulbK.forEach((g,i)=>mesh(g.clone(),bulbM[i].clone(),o,false));const h=new T.Sprite(new T.SpriteMaterial({map:haloT,color:'#ffb84a',transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));h.scale.setScalar(2.2);h.position.y=.6;o.add(h);const k={x:p.x,s:p.s,y:K.top(p.x,p.s)+y,o,bulb:true};o.position.set(k.x,k.y,-k.s);K.keys.push(k)}
function takeBulb(){[1320,1760,2640].forEach((f,i)=>tone(f,.14,.08,f,'sine',i*.07));if(lampsLeft()<2){lamps.on[lamps.on[0]?1:0]=1;lamps.flick=.25;lampHud();say('Headlamp fixed!')}else{lamps.high=7;say('High beam!')}}
function lampLight(dt){const N=!!world.night,show_=mode==='show';lampG.visible=N;if(!N)return;lamps.grace-=dt;lamps.high-=dt;lamps.flick-=dt;const G=garage[ride].lamps,all=S.auto||show_,none=!all&&!lampsLeft();let sum=0;
 beams.forEach((b,i)=>{b.g.position.set(b.e*G[0],G[1],G[2]);const on=all||lamps.on[i];let to=(on?(lamps.high>0&&!all?1.9:!all&&lampsLeft()<2?.72:1):none?.045:0)*(show_||!S.auto?lampsLeft()<2&&!show_?max(.55,dmg.beam[i]):dmg.beam[i]:1);if(lamps.flick>0&&(on||none))to*=.25+.75*step01(sin(lamps.flick*61+i*2));lamps.k[i]+=(to-lamps.k[i])*min(1,dt*(on?26:14));const k=lamps.k[i];sum+=k;
  b.l.intensity=k*(show_?14:92);b.bulb.visible=b.halo.visible=k>.02;b.bulb.material.color.setRGB(6*min(1,k+.05),4.8*min(1,k),3.4*min(1,k));b.halo.material.opacity=(show_?.35:.6)*min(1.2,k);b.halo.material.map=haloT;b.cone.visible=!show_&&k>.02;b.cone.material.uniforms.o.value=k});
 lamps.u.value.set(car.position.x,car.position.z,sum/2,0);lamps.dir.value.set(sin(S.yaw),-cos(S.yaw));let g=null,d=99;for(const o of glows){const q=abs(o.s-S.s-3);if(q<d){d=q;g=o}}accent.intensity=g?g.i*max(0,1-(d/26)**4):0;if(g){accent.position.set(g.x,g.y,g.z);accent.color.copy(g.c)}}
const step01=v=>v>0?1:0;

// ---------- tyre tracks and dust ----------
const TN=700,trP=new Float32Array(TN*12),trA=new Float32Array(TN*4),trC=new Float32Array(TN*12),trI=[];let paint=null;const marks=c=>{paint=c};for(let i=0;i<TN;i++){const a=i*4;trI.push(a,a+2,a+1,a+1,a+2,a+3)}
const trG=new T.BufferGeometry();trG.setAttribute('position',new T.BufferAttribute(trP,3).setUsage(T.DynamicDrawUsage));trG.setAttribute('al',new T.BufferAttribute(trA,1).setUsage(T.DynamicDrawUsage));trG.setAttribute('cl',new T.BufferAttribute(trC,3).setUsage(T.DynamicDrawUsage));trG.setAttribute('ed',new T.BufferAttribute(new Float32Array(TN*4).map((_,i)=>i%2),1));trG.setIndex(trI);
const trM=new T.ShaderMaterial({uniforms:{mk:{value:new T.Color()}},side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute float al,ed;attribute vec3 cl;varying float a,e;varying vec3 w,q;void main(){a=al;e=ed;w=position;q=cl;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 mk;varying float a,e;varying vec3 w,q;void main(){float t=.6+.4*step(.5,fract((w.z+abs(e-.5)*.35)*5.));float s=smoothstep(0.,.18,e)*smoothstep(1.,.82,e);gl_FragColor=vec4(mix(mk,q,step(.001,q.r+q.g+q.b)),a*t*s*.62);}'});
const trMesh=new T.Mesh(trG,trM);trMesh.frustumCulled=false;scene.add(trMesh);let trH=0,trLast=[null,null];
const DN=220,du={p:new Float32Array(DN*3),k:new Float32Array(DN*2),v:Array.from({length:DN},()=>[0,0,0]),c:new Float32Array(DN*3),i:0};
const duG=new T.BufferGeometry();duG.setAttribute('position',new T.BufferAttribute(du.p,3));duG.setAttribute('k',new T.BufferAttribute(du.k,2));duG.setAttribute('tint',new T.BufferAttribute(du.c,3));
const duMesh=new T.Points(duG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},nt:{value:1}},vertexShader:'attribute vec2 k;attribute vec3 tint;uniform float h;varying float a;varying vec3 c;void main(){a=k.x;c=tint;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=k.y*h/-m.z;}',fragmentShader:'uniform float nt;varying float a;varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);gl_FragColor=vec4(c*nt,a*smoothstep(.5,.05,r));}'}));duMesh.frustumCulled=false;scene.add(duMesh);
function puff(x,y,z,n,sp,size,water,tint,thick=.15){for(let j=0;j<n;j++){const i=du.i=(du.i+1)%DN;du.p.set([x+rnd(-.3,.3),y,z+rnd(-.3,.3)],i*3);du.v[i]=[rnd(-sp,sp),rnd(.3,1)*sp*(water?2.2:.8),rnd(-sp,sp),water?9:-.3];du.k[i*2]=water?.75:thick;du.k[i*2+1]=size*rnd(.5,1.3);du.c.set(tint||(water?[.62,.7,.68]:[.36,.28,.2]),i*3)}}

// ---------- post: lens blur, speed blur, grain ----------
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});rt.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
const post=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:rt.texture},d:{value:rt.depthTexture},px:{value:new T.Vector2()},n:{value:cam.near},f:{value:cam.far},fo:{value:5},sp:{value:0},t:time},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D c,d;uniform vec2 px;uniform float n,f,fo,sp,t;varying vec2 u;
float lin(vec2 p){float z=texture2D(d,p).r;return n*f/(f-z*(f-n));}float coc(float z){return z<fo?clamp((fo-z)/fo*1.1-.45,0.,.5):clamp((z-fo*7.)/(z+80.)*.2,0.,.12);}
void main(){float z=lin(u),r=coc(z);vec3 s=texture2D(c,u).rgb;float w=1.;vec2 rad=(u-vec2(.5,.60));float m=sp*smoothstep(.12,.62,length(rad*vec2(.9,1.)))*step(z,60.);float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);
if(r+length(rad)*m>.03)for(int i=0;i<8;i++){float a=(float(i)+g)*2.39996,q=sqrt((float(i)+.5)/8.);vec2 o=vec2(cos(a),sin(a))*q*r*px*9.+rad*m*((float(i)+g)/8.-.5)*.07;vec2 p=u+o;float zz=lin(p);float k=zz<z-1.2?coc(zz)+m*.7:1.;vec3 x=min(texture2D(c,p).rgb,vec3(9.));s+=x*k;w+=k;}
s/=w;s*=1.-.42*pow(length((u-.5)*vec2(.9,1.05)),2.4)*1.7;s=mix(vec3(dot(s,vec3(.21,.72,.07))),s,1.04);gl_FragColor=vec4(s,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(g+t*7.31)-.5)*.022;}`});
const pScene=new T.Scene(),pCam=new T.OrthographicCamera(-1,1,1,-1,0,1);{const q=new T.Mesh(new T.PlaneGeometry(2,2),post);q.frustumCulled=false;pScene.add(q)}
const qMin=min(devicePixelRatio||1,1.3);let quality=min(devicePixelRatio||1,2);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(quality);R.setSize(w,h,false);const W=max(2,w*quality|0),H=max(2,h*quality|0);rt.setSize(W,H);post.uniforms.px.value.set(1/H*(H/W)*(H/900),1/H*(H/900));cam.aspect=w/h;cam.fov=w<h?62:48;cam.updateProjectionMatrix();duMesh.material.uniforms.h.value=H}
addEventListener('resize',size);size();

// ---------- sound (made in code, no files) ----------
let ac,eng,gain,muted=false;try{muted=localStorage.mute==='1'}catch{}document.body.classList.toggle('mute',muted);
function audio(){if(ac){ac.resume();return}try{ac=new(self.AudioContext||self.webkitAudioContext)();gain=ac.createGain();gain.gain.value=muted?0:1;gain.connect(ac.destination);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;const g=ac.createGain();g.gain.value=0;lp.connect(g).connect(gain);const o=[1,1.51,.5].map(k=>{const x=ac.createOscillator();x.type='sawtooth';x.frequency.value=60*k;x.connect(lp);x.start();return[x,k]});// tyre noise: one hiss and one crackle loop, reshaped by whatever is under the wheels
 const loop=(f)=>{const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);f(d);n.buffer=b;n.loop=true;n.start();return n},gn=(v=0)=>{const g=ac.createGain();g.gain.value=v;return g};
 const bp=ac.createBiquadFilter();bp.type='bandpass';const hiss=gn(),crk=gn();loop(d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}).connect(bp).connect(hiss).connect(gain);loop(d=>{let e=0;for(let i=0;i<d.length;i++){if(Math.random()<.0035)e=Math.random();d[i]=(Math.random()*2-1)*e;e*=.985}}).connect(crk).connect(gain);
 eng={o,g,lp,bp,hiss,crk}}catch{}}
function tone(f,len=.1,v=.1,to=f,type='triangle',at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+len);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0005,n+len);o.connect(g).connect(gain);o.start(n);o.stop(n+len+.02)}
const jingle=(n=6,v=.05)=>{for(let i=0;i<n;i++)for(const f of[3150,4230,5480,6900])tone(f*(1+.02*(i%3)),.13,v*(i%2?.6:1)*.5,f*.99,'sine',i*.115)};
// music box: the refrain of Jingle Bells (1857)
const carol=()=>{let t=.15;for(const[n,l]of[[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4]]){const f=440*Math.pow(2,(n-69)/12);tone(f*2,.5,.055,f*2,'sine',t);tone(f*4,.22,.018,f*4,'sine',t);t+=l*.2}jingle(14,.03)};
const spring=()=>{tone(180,.26,.13,620,'sine');tone(360,.2,.05,1100,'triangle',.03)};
function whoosh(v=.5){if(!ac)return;const n=ac.createBufferSource(),L=ac.sampleRate*.7|0,b=ac.createBuffer(1,L,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,1.4)*min(1,i/900);n.buffer=b;const f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(380,ac.currentTime);f.frequency.exponentialRampToValueAtTime(3400,ac.currentTime+.32);g.gain.value=v*.6;n.connect(f).connect(g).connect(gain);n.start()}
// clockwork: ratchet clicks that slow down as the spring unwinds, after a bright pickup chime
function windUp(){[880,1175,1568].forEach((f,i)=>tone(f,.16,.1,f,'triangle',i*.06));let t=.12;for(let i=0;t<2.5;i++){tone(2300-i*22,.022,.13,900,'square',t);t+=.035+.0024*i}}
function thud(v,f=110,noisy=.6){if(!ac)return;const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.3,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/d.length*9);n.buffer=b;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=f*9;const g=ac.createGain();g.gain.value=min(.5,v*noisy);n.connect(l).connect(g).connect(gain);n.start()}

// ---------- driving ----------
const G=15,TOP=15.5;let mode='menu',S,clock=0,best=null,shake=0,dark=0,sq=0,sqv=0,busy=true;
const fresh=(s=2,auto=false)=>({x:K.px(s),s,y:K.top(K.px(s),s)+.02,yaw:K.yawAt(s),mv:K.yawAt(s),dr:0,flip:null,surf:'',on:null,v:0,vy:0,air:0,steer:0,pitch:0,roll:0,spin:0,safe:s,crash:0,auto,ang:[0,0,0],lat:0});
// start points after a crash, all on clear ground
let POINTS=[2,24,46,72,98,124,150,176,213,231,290,314,322,365,372,398];
let LINE=[[0,0],[24,.9],[29,1.2],[35,-1.3],[41,1.1],[50,.2],[75,0],[98,0],[107,.6],[113,-1.7],[119,-.6],[130,0],[150,0],[165,0],[210,0],[223,-.3],[236,0],[262,0],[292,0],[312,0],[331,0],[340,-1.7],[342,-1.9],[364,-1.9],[374,0],[381,1.2],[387,-1],[393,1],[405,0],[520,0]];
const line=s=>{let i=1;while(LINE[i][0]<s)i++;const[a,b]=LINE[i-1],[c,d]=LINE[i],t=(s-a)/(c-a);return b+(d-b)*t};
let input=0,drag=null;const keys={},reach=()=>min(90,innerWidth*.2);
// faint steering control under the thumb, shown only while touching
const ctl=$('ctl'),arrows=ctl.querySelectorAll('b');function showCtl(){ctl.classList.toggle('on',!!drag);if(!drag)return;ctl.style.setProperty('--r',reach()+'px');ctl.style.transform=`translate(${drag.x}px,${drag.y}px)`;$('knob').style.transform=`translateX(${input*reach()}px)`;arrows[0].classList.toggle('hot',input<-.15);arrows[1].classList.toggle('hot',input>.15)}
addEventListener('pointerdown',e=>{if(e.target.closest('button,a,#sh'))return;if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};input=0;showCtl()});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.y=e.clientY;const r=reach(),d=e.clientX-drag.x;if(abs(d)>r)drag.x=e.clientX-Math.sign(d)*r;input=max(-1,min(1,d/r));showCtl()});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag&&e.pointerId===drag.id){drag=null;input=0;showCtl()}});
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key.startsWith('Arrow'))e.preventDefault();if(e.key.toLowerCase()==='r'&&mode==='play')start();if((e.key==='ArrowUp'||e.key.toLowerCase()==='f'||e.key==='w')&&!e.repeat)flip()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
document.addEventListener('contextmenu',e=>e.preventDefault());
// a quick tap (or a second finger) while flying does a flip
let tapT=0,tapX=0;addEventListener('pointerdown',e=>{if(e.target.closest('button,a,#sh'))return;if(drag&&drag.id!==e.pointerId)flip();else{tapT=performance.now();tapX=e.clientX}});addEventListener('pointerup',e=>{if(!e.target.closest?.('button,a,#sh')&&performance.now()-tapT<260&&abs(e.clientX-tapX)<16)flip()});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
let msgT;const say=(t,ms=1100)=>{$('msg').textContent=t;$('msg').classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>$('msg').classList.remove('on'),ms)};
function start(){if(busy)return;after=0;closeShow();audio();tidy();dmg.begin();lampsFull();act=0;charge=1;keyT=bo=0;S=fresh();clock=0;mode='play';document.body.classList.add('playing');camReady=false;trA.fill(0);say('Go!');jingle(5)}
const nameBest=()=>best?fam.player.name+"'s best: "+best.t.toFixed(2)+' s'+(best.a?', '+best.a+' '+GOALS[world.id].things:''):world.tag;
const fam=family({worlds:WORLDS,onPlayer(){fam.again=false;if(!world||busy||mode==='play')return;best=fam.best(world.id);if(mode==='menu'){$('ttl').textContent=world.name;$('sub').textContent=nameBest();$('go').textContent='Play'}else show.text=[world.name,nameBest()]}});
// Play asks who is driving; Race again keeps the same player
function play(){if(busy)return;audio();if(fam.again&&fam.player)start();else fam.choose(start)}
function finish(){mode='menu';carol();const t=clock,a=world.on.home?.()||0,old=fam.best(world.id),at=fam.record(world.id,t,picks[ride].textContent.trim(),a),pt=points(world.id,t,a),won=!old||pt>points(world.id,old.t,old.a);best=fam.best(world.id);fam.again=true;
 $('ttl').textContent=t.toFixed(2)+' s';$('sub').textContent=a+' of '+world.on.all+' '+GOALS[world.id].done+'. '+(!at?'Add a player to save your times.':(!old?'First time on the table, ':won?'New best run, ':'Best is '+points(world.id,old.t,old.a)+' points, ')+at.place+' of '+at.of+(won?'. '+pt+' points.':'.'));$('go').textContent='Race again';document.body.classList.remove('playing');S.auto=true;const w=dmg.pay(a);$('sub').textContent+=' +'+w.n+' coins'+(w.clean?', clean drive!':'.');after=calm?.6:1.5}
const shaded=await Promise.all(garage.map((g,i)=>carShade(g.car,'./tex/shade_'+i+'.webp')));
const flung=[];// things knocked loose
// dents, loose parts and repairs, see damage.js. The demo drive in the menu never hurts a car
const dmg=damage({garage,data:await(await fetch('./parts.json')).json(),scene,car,fling,flung,puff,spark,tone,thud,say,rnd,calm,abil:i=>garage[i],live:()=>mode==='play'&&S&&!S.auto,state:()=>({S,ride,ground:K.ground})});
const gar=$('gar'),gp=$('gp');let pane='abl',after=0;function gara(p=pane){pane=p;document.body.classList.toggle('fix',p==='fix');gar.querySelectorAll('.gt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===p));$('gc').lastElementChild.textContent=dmg.coins;$('gc').setAttribute('aria-label',dmg.coins+' coins');dmg.panel(gp,ride,()=>gara('fix'))}
gar.querySelectorAll('.gt').forEach(b=>b.onclick=()=>gara(b.dataset.p));
const picks=[...document.querySelectorAll('.pick')];function choose(i){ride=i;dmg.ensure(i);garage.forEach((g,j)=>g.car.visible=i===j);({body,wheels}=garage[i]);contact.scale.x=garage[i].sx;$('spn').textContent=garage[i].special;$('sp').dataset.kind=garage[i].special;picks.forEach((b,j)=>b.setAttribute('aria-checked',i===j));showAb();try{localStorage.ride=i}catch{}}
const ABIL=[['jump','Jump'],['offroad','Off-road'],['tough','Tough'],['handling','Handling'],['accel','Pickup'],['weight','Weight'],['water','Water'],['climb','Climb']];
picks.forEach((b,i)=>{b.onclick=()=>openShow(i);b.setAttribute('aria-label',b.textContent.trim()+'. '+ABIL.map(([k,n])=>`${n} ${garage[i][k]} of 6`).join(', ')+'. Special move '+garage[i].special);});
function showAb(){const g=garage[ride],q=$('abl');q.textContent='';for(const[k,n]of ABIL){const r=document.createElement('span');r.className='ab';r.append(n);const d=document.createElement('span');d.className='pips';for(let j=0;j<6;j++){const p=document.createElement('i');if(j<g[k])p.className='f';d.append(p)}r.append(d);q.append(r)}}
// the first visit this Christmas opens on Santa and the snow; after that the last choice counts
let ride0=3,w0='winter';try{if(localStorage.xmas25){ride0=min(garage.length-1,max(0,localStorage.ride|0));w0=localStorage.world||w0}else localStorage.xmas25=1}catch{}choose(ride0);$('cars').hidden=false;
$('go').onclick=play;$('re').onclick=start;$('sc').onclick=()=>fam.scores(world?.id);$('sp').addEventListener('pointerdown',e=>{e.preventDefault();fire()});$('sp').onkeydown=e=>{if(e.key==='Enter')fire()};addEventListener('keydown',e=>{if(e.key===' '&&mode==='play'){e.preventDefault();if(!e.repeat)fire()}});$('snd').onclick=()=>{muted=!muted;document.body.classList.toggle('mute',muted);if(gain)gain.gain.value=muted?0:1;try{localStorage.mute=muted?1:0}catch{}};
// Abilities, 1 to 6, set per car in the garage table above. These formulas turn the scores into driving.
const can={launch:()=>1+.04*(garage[ride].jump-3),        // speed gained when leaving a ramp
 grass:()=>special('4x4')?0:.7-.1*garage[ride].offroad,                     // share of top speed lost in the grass
 recover:()=>1.95-.2*garage[ride].tough,                   // seconds out of action after an impact
 bump:()=>.53-.06*garage[ride].tough,                      // speed lost in a glancing knock
 turn:()=>1.75*(1+.05*(garage[ride].handling-4)),snap:()=>7+garage[ride].handling,
 pull:()=>.35+.2*garage[ride].accel,                       // how quickly it gains speed
 knock:()=>.42-.06*garage[ride].weight,                    // speed lost when it hits something loose
 shove:()=>garage[ride].weight>=4,                         // heavy enough to push the ball away
 wade:()=>garage[ride].water>=4,wet:()=>.35+.07*garage[ride].water, // can drive through the stream, and at what share of top speed
 climb:()=>(special('4x4')?.34:.18)*garage[ride].climb+.001};                   // largest rock it can roll over
// ---- surfaces: share of top speed, grip (how fast the car follows its nose; none = sticks), dust colour, mark strength, sound [pitch, width, hiss, crackle]
const SURF={dirt:{dust:[.36,.28,.2],mark:1,snd:[620,.7,.10,.5]},grass:{dust:[.3,.34,.16],mark:.5,snd:[2600,.6,.12,.12]},gravel:{dust:[.42,.38,.32],mark:.5,snd:[900,.5,.12,1]},
 sand:{drag:7,top:()=>(.4+.03*garage[ride].offroad)/(keyT>0||bo>0?1.4:1),grip:9,dust:[.72,.6,.4],mark:1.5,rate:3,snd:[1700,.4,.2,.25]},wood:{mark:.12,clack:1.25,snd:[260,.9,.2,0]},ply:{mark:.15,clack:4.8,dust:[.7,.55,.36],rate:.35,snd:[300,.9,.2,.04]},card:{mark:.1,clack:.55,snd:[900,1.4,.16,0]},
 parquet:{top:()=>1.06,grip:7,mark:.08,snd:[420,1.2,.1,0]},granite:{grip:11,mark:.05,snd:[1100,1.6,.06,0]},tile:{grip:10,mark:.05,clack:2.6,snd:[800,1.4,.1,0]},rug:{top:()=>.78+.03*garage[ride].offroad,mark:.35,dust:[.5,.46,.42],rate:.4,snd:[180,.8,.22,0]},
 cloth:{top:()=>.5+.05*garage[ride].offroad,mark:.5,snd:[220,.7,.24,.05]},soil:{top:()=>.72+.045*garage[ride].offroad,grip:12,dust:[.16,.11,.07],mark:1.3,snd:[480,.6,.16,.45]},slats:{grip:9,mark:.1,clack:.95,snd:[240,.9,.16,0]},deck:{grip:9,mark:.05,clack:1.6,spray:.12,snd:[700,.6,.14,.05]},
 puddle:{top:()=>.72+.045*garage[ride].water,grip:4.5,spray:1,mark:0,wets:1.6,snd:[3000,.35,.34,.3]},oil:{grip:1.7,mark:.6,wets:1,snd:[350,2,.05,0]},honey:{top:()=>.7,grip:2.2,mark:.5,wets:1,snd:[260,3,.12,.1]},packed:{grip:14,dust:[.86,.91,1],rate:.8,mark:.7,snd:[620,.7,.13,.75]},snow:{top:()=>.7+.045*garage[ride].offroad,grip:9,dust:[.9,.94,1],rate:2.2,mark:1.2,snd:[430,.6,.2,1]},ice:{top:()=>1.05,grip:3.4,dust:[.85,.92,1],rate:.25,mark:.12,snd:[2300,2.2,.13,.03]},ginger:{grip:12,mark:.06,clack:2.4,dust:[.6,.4,.22],rate:.15,snd:[380,.9,.16,.1]},leaf:{grip:3.2,mark:0,snd:[2200,.6,.14,.2]},pipe:{mark:0,snd:[520,3.5,.3,0]},metal:{grip:8,mark:0,snd:[1500,3,.18,0]},
 belt:{grip:12,mark:.1,snd:[300,1.2,.2,0]},flour:{top:()=>.76+.035*garage[ride].offroad,grip:8,dust:[.95,.93,.88],rate:4,mark:1.3,snd:[1500,.5,.16,.2]},choc:{top:()=>.6,grip:2.6,mark:.5,wets:1,snd:[260,3,.12,.1]},dust:{top:()=>.74+.045*garage[ride].offroad,grip:9,dust:[.78,.62,.42],rate:3,mark:1.3,snd:[1700,.4,.18,.3]},keys:{grip:11,mark:0,snd:[500,1.2,.05,0]},leafy:{grip:7,mark:0,snd:[2200,.6,.13,.1]},noodle:{grip:9,mark:0,snd:[240,.8,.2,0]},slide:{top:()=>1.1,grip:2.8,spray:.7,mark:0,wets:.6,snd:[2800,.4,.32,.1]},cloth2:{grip:10,mark:.1,snd:[220,.7,.2,0]},gutter:{grip:9,spray:.4,mark:0,snd:[1300,2,.2,.05]},grill:{grip:10,clack:.62,mark:0,snd:[900,2,.1,0]},concrete:{grip:13,mark:.12,dust:[.42,.40,.38],rate:.3,snd:[760,.6,.11,.12]},coal:{top:()=>.72+.045*garage[ride].offroad,grip:10,dust:[.10,.10,.11],rate:3,mark:1.4,snd:[900,.5,.2,.9]},suds:{grip:2.6,spray:.6,mark:0,wets:1.2,snd:[2800,.4,.26,.2]},duct:{grip:10,mark:0,clack:3.1,snd:[420,2.4,.26,0]},paint:{grip:6,spray:.3,mark:.9,wets:3.4,snd:[2400,.5,.24,.1]}};
let keyT=0,bo=0,bm=1,ts=1,wetT=0,clackS=0,clinkT=0;const boost=(s,m)=>{if(bo<=0||m>=bm)bm=m;bo=max(bo,s);shake=max(shake,calm?0:.16);whoosh(.5+s*.3)};
const LEVEL=['#4aa8ff','#ff8a1c','#b64dff'],driftLevel=()=>S.dr>1.45?3:S.dr>.95?2:S.dr>.55?1:0;
function flip(){if(!S||S.auto||mode!=='play'||S.crash>0||S.flip||S.air<.05)return;const side=abs(S.steer)>.45;S.flip={t:0,side,d:side?Math.sign(S.steer):1};whoosh(.35)}
// sparks: bright, short, additive
const SN=160,sp={p:new Float32Array(SN*3).fill(-99),c:new Float32Array(SN*3),v:Array.from({length:SN},()=>[0,0,0,0]),i:0},spG=new T.BufferGeometry();spG.setAttribute('position',new T.BufferAttribute(sp.p,3));spG.setAttribute('color',new T.BufferAttribute(sp.c,3));
const spT=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),q=x.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.35,'#fff');q.addColorStop(1,'#000');x.fillStyle=q;x.fillRect(0,0,32,32);return new T.CanvasTexture(c)})();const spMesh=new T.Points(spG,new T.PointsMaterial({size:.12,map:spT,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));spMesh.frustumCulled=false;scene.add(spMesh);const spC=new T.Color();
function spark(x,y,z,n,col,sv=2.5){spC.set(col).multiplyScalar(4);for(let j=0;j<n;j++){const i=sp.i=(sp.i+1)%SN;sp.p.set([x+rnd(-.1,.1),y+rnd(0,.1),z+rnd(-.1,.1)],i*3);sp.c.set([spC.r,spC.g,spC.b],i*3);sp.v[i]=[rnd(-sv,sv),rnd(.8,1.6)*sv,rnd(-sv,sv),rnd(.2,.5)]}}
function flySparks(dt){for(let i=0;i<SN;i++){const v=sp.v[i];if(v[3]<=0)continue;v[3]-=dt;v[1]-=14*dt;for(let j=0;j<3;j++)sp.p[i*3+j]+=v[j]*dt;if(v[3]<=0)sp.p[i*3+1]=-99;else for(let j=0;j<3;j++)sp.c[i*3+j]*=1-dt*2.2}spG.attributes.position.needsUpdate=spG.attributes.color.needsUpdate=true}
// the wind-up key: one shape, used for the pickups and for the one that spins on the roof
const keyG=(()=>{const a=[];for(const e of[-1,1])a.push(new T.TorusGeometry(.26,.075,12,28).scale(1.15,1,1).translate(e*.3,.62,0));a.push(new T.CylinderGeometry(.075,.075,.62,14).translate(0,.18,0),new T.CylinderGeometry(.13,.13,.1,18).translate(0,.4,0),new T.BoxGeometry(.2,.12,.07).translate(.1,-.08,0));return mergeGeometries(a.map(g=>g.toNonIndexed()))})(),keyM=new T.MeshPhysicalMaterial({color:'#f2b134',metalness:1,roughness:.22,emissive:'#6b3d00',emissiveIntensity:.35});
const roofKey=new T.Mesh(keyG,keyM);roofKey.castShadow=true;roofKey.visible=false;car.add(roofKey);
function addKey(s,l,y=.75){const p=K.at(s,l),o=mesh(keyG,keyM);o.scale.setScalar(1.25);const k={x:p.x,s:p.s,y:K.top(p.x,p.s)+y,o};o.position.set(k.x,k.y,-k.s);K.keys.push(k)}
// special move: Turbo or Smash, then a recharge
const LAST={Turbo:1.6,Smash:2.2,Blaze:2.4,Fly:2,'4x4':3.2},CHARGE=7;let act=0,charge=1;const special=n=>act>0&&garage[ride].special===n;
function fire(){if(mode!=='play'||charge<1||S.crash>0)return;act=LAST[garage[ride].special];charge=0;if(special('Fly')){jingle(10);if(!S.loop&&!K.pipes.some(p=>S.s>p.s0-4&&S.s<p.s1)&&!K.tubes.some(t=>abs(S.s-t.s)<t.len/2+2)){S.vy=max(S.vy,4.4);S.y+=.05;S.air=max(S.air,.001);S.flip=null}}else thud(.45,special('Smash')||special('4x4')?70:260);navigator.vibrate?.(25)}
// ground for this car: rocks it can climb and streams it can wade count as ground
function sup(x,s,y){let h=K.support(x,s,y);if(!K.hits.length)return h;const c=can.climb();for(const k of K.hits)if(k.rock&&!k.off&&k.rock.r<=c&&abs(k.s-s)<2&&abs(k.x-x)<2){const D=hypot(x-k.x,s-k.s),W=k.rock.r*1.5;if(D<W)h=max(h,k.rock.y+k.rock.r*.95*(.5+.5*cos(PI*D/W)))}
 if(can.wade())K.RIVERS.forEach(([a,b],i)=>{if(s>a-2&&s<b+2)h=max(h,waterY[i]-.42)});return h}
// things that have been knocked loose fly, bounce and roll
const chipG=new T.IcosahedronGeometry(1,1),chips=Array.from({length:28},()=>{const o=mesh(chipG,new T.MeshStandardMaterial({color:'#8b867c',roughness:.85}),scene);o.visible=false;return o});let chipI=0;
function fling(o,r,vx,vy,vz,bounce=.35){if(flung.some(f=>f.o===o))return;flung.push({o,r,v:[vx,vy,vz],b:bounce,p:o.position.clone(),q:o.quaternion.clone()})}
function wreck(h,push=1){h.off=true;const o=h.prop||h.loose,f=S.v*push,vx=sin(S.yaw)*f+rnd(-2,2),vz=-cos(S.yaw)*f+rnd(-2,2);
 if(o){for(const k of K.hits)if((k.prop||k.loose)===o)k.off=true;fling(o,h.pr,vx,3+f*.22,vz)}
 else if(h.ball)fling(ball,1.62,vx*1.15,5,vz*1.15,.62);
 else{h.rock.o.visible=false;for(let i=0;i<14;i++){const c=chips[chipI=(chipI+1)%28],n=flung.findIndex(f=>f.o===c);if(n>=0)flung.splice(n,1);c.visible=true;c.position.set(h.x+rnd(-.4,.4),h.rock.y+rnd(.2,.8)*h.rock.r,-h.s+rnd(-.4,.4));c.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));const z=h.rock.r*rnd(.13,.34);c.scale.set(z,z*.7,z*.85);fling(c,z*.5,vx*rnd(.2,.8)+rnd(-4,4),rnd(2,7),vz*rnd(.2,.8)+rnd(-3,3))}puff(h.x,h.rock.y+.4,-h.s,26,2.2,1.2)}}
function flyAll(dt){for(const f of flung){if(f.rest)continue;const p=f.o.position,v=f.v;v[1]-=G*dt;p.x+=v[0]*dt;p.y+=v[1]*dt;p.z+=v[2]*dt;const g=K.ground(p.x,-p.z)+f.r;let sp=hypot(v[0],v[2]);if(p.y<g){p.y=g;if(v[1]<0)v[1]=v[1]<-1?-v[1]*f.b:0;const d=Math.exp(-dt*(f.b>.5?1:4));v[0]*=d;v[2]*=d;if(sp<.25&&v[1]===0)f.rest=1}if(sp>.05){flyAx.set(v[2]/sp,0,-v[0]/sp);f.o.quaternion.premultiply(flyQ.setFromAxisAngle(flyAx,min(sp/f.r,14)*dt))}}}
const flyAx=new T.Vector3(),flyQ=new T.Quaternion();
function tidy(){dmg.clear();world?.on?.tidy?.();for(const k of K.keys){k.got=false;k.o.visible=true}for(const f of flung){f.o.position.copy(f.p);f.o.quaternion.copy(f.q)}flung.length=0;for(const c of chips)c.visible=false;for(const h of K.hits){h.off=false;if(h.rock)h.rock.o.visible=true}}
function crash(kind){if(kind==='hit')loseLamp();if(!S.auto)world.on.hit?.(3);S.crash=kind==='water'?1.35:can.recover();S.kind=kind;S.vy=kind==='water'?1:4.6;S.ang=[rnd(3,6),rnd(-3,3),rnd(-5,5)];S.v*=kind==='water'?.2:-.22;shake=calm?0:.5;thud(.9,kind==='water'?160:90);puff(S.x,S.y+.2,-S.s,kind==='water'?46:26,kind==='water'?2.4:1.8,kind==='water'?.35:1.1,kind==='water');if(!S.auto)navigator.vibrate?.(60)}
function step(dt){
 if(keyT>0)keyT-=dt;if(bo>0)bo-=dt;if(wetT>0)wetT-=dt;if(clinkT>0)clinkT-=dt;for(const f of world.step)f(dt);
 if(act>0)act-=dt;else if(charge<1)charge=min(1,charge+dt/CHARGE);
 if(S.crash>0){S.crash-=dt;S.x+=sin(S.yaw)*S.v*dt;S.s+=cos(S.yaw)*S.v*dt;S.vy-=G*dt;S.y+=S.vy*dt;const g=S.kind==='water'?-99:sup(S.x,S.s,S.y)+.25;if(S.y<g){if(S.vy<-3&&(S.bumps=(S.bumps||0)+1)<3)dmg.hit(S.x,S.y-.2,-S.s,0,1,0,-S.vy,'tumble');S.y=g;S.vy=abs(S.vy)*.35;S.ang=S.ang.map(a=>a*.45);S.v*=.6}
  if(S.kind==='water'){S.vy*=.9;S.ang=S.ang.map(a=>a*.93)}S.pitch+=S.ang[0]*dt;S.spin+=S.ang[1]*dt;S.roll+=S.ang[2]*dt;
  if(S.crash<=0){const p=POINTS.filter(p=>p<=S.safe).pop(),a=S.auto;S=fresh(p,a);S.v=5;camReady=false;trLast=[null,null]}return}
 const auto=S.auto;let st;
 if(S.loop){const L=S.loop,o=L.o,v=max(12.5,S.v)*(1-.22*(1-cos(L.a))/2);L.a+=v/o.R*dt;const a=min(L.a,2*PI),p=K.at(o.s,0),e=o.R*sin(a),q=K.smooth(0,1.1,a),l=L.l*(1-q)+o.sh*a/(2*PI)*q;S.x=p.x+l*cos(p.yaw)+e*sin(p.yaw);S.s=p.s+e*cos(p.yaw)-l*sin(p.yaw);S.y=o.y+o.R*(1-cos(a));S.yaw=S.mv=p.yaw;S.pitch=a;S.roll=0;S.steer*=.9;S.vy=S.air=S.dr=0;S.v=max(12.5,S.v);if(!auto)clock+=dt;
  if(L.a>=2*PI){S.pitch=0;S.looped=o;S.loop=null;S.y=o.y;S.safe=max(S.safe,S.s);trLast=[null,null];if(!auto){boost(.7,1.25);say('Loop!');spark(S.x,S.y+.3,-S.s,18,'#ffd24a',3)}}return}
 for(const o of K.loops)if(S.looped!==o&&S.s>=o.s&&S.s<o.s+1.5&&S.y<o.y+.6&&abs(K.lateral(S.x,S.s))<2.4){S.loop={o,a:max(0,(S.s-o.s)/o.R),l:K.lateral(S.x,S.s)};S.flip=null;return}
 for(const o of K.pads)if(!S.air&&S.y<o.y+.9&&hypot(S.x-o.x,S.s-o.s)<o.r){S.vy=o.v;S.y+=.05;S.air=.001;o.hitT=time.value;if(!auto){spring();say(o.say||'Boing!');shake=max(shake,calm?0:.2)}}
 const lat=K.lateral(S.x,S.s),py=K.yawAt(S.s+2);S.lat=lat;
 if(auto){const L=S.s+4.2,t=K.at(L,line(L));st=max(-1,min(1,(Math.atan2(t.x-S.x,t.s-S.s)-S.yaw)*3.6))}
 else{const k=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0);st=k||input}
 S.steer+=(st-S.steer)*min(1,dt*can.snap());
 const flying=special('Fly'),gv=flying?G*.3:G,grip=S.air>0?(flying?.9:.35):1,sf=SURF[S.surf]||SURF.dirt,L0=driftLevel();
// hold a turn at speed and the tail steps out; the longer it slides, the hotter the sparks
 if(!auto&&!S.air&&abs(S.steer)>.7&&S.v>8)S.dr+=dt;else if(!S.air&&(abs(S.steer)<.4||S.v<6)){if(L0){boost(.3+.28*L0,1.14+.1*L0);say(['','Mini-turbo','Super turbo','Ultra turbo'][L0],700)}if(S.dr>.25){slip+=S.yaw-S.mv;S.yaw=S.mv}S.dr=0}
 const sliding=S.dr>.25;if(sliding&&rnd()<dt*(20+L0*22)){const e=rnd()<.5?-1:1,b=.62,X=S.x-b*sin(S.yaw)+e*.42*cos(S.yaw),Q=S.s-b*cos(S.yaw)-e*.42*sin(S.yaw);if(L0)spark(X,S.y+.05,-Q,2,LEVEL[L0-1]);puff(X,S.y+.1,-Q,1,.6,.7,false,sf.dust)}
 if(L0<driftLevel())tone(520+driftLevel()*220,.07,.06);if(keyT>0&&abs(S.steer)>.5&&!S.air)S.yaw+=sin(keyT*34)*.9*dt;
 S.yaw+=S.steer*can.turn()*(sliding?.82:1)*grip*dt*min(1,abs(S.v)/6);
 if(!auto){const e=py-S.yaw;S.yaw+=e*(abs(st)<.08?1.6:.45)*grip*dt}
 S.yaw=max(py-1.05,min(py+1.05,S.yaw));
 const halfpipe=K.band(S.s,...K.HALF,4),off=halfpipe>.5?0:K.smooth(3.8,6.5,abs(lat));let top=TOP*(1-(special('Blaze')?0:can.grass()*off)),wet=false;K.RIVERS.forEach(([a,b],i)=>{if(S.s>a-1&&S.s<b+1&&S.y<waterY[i]-.1)wet=true});const crawl=special('4x4');if(wet&&!crawl)top*=can.wet();if(sf.top&&!S.air)top*=crawl?max(1,sf.top()):sf.top();const inPipe=K.pipes.some(p=>S.s>p.s0-2&&S.s<p.s1);const mul=max(1,special('Turbo')?1.45:special('Blaze')?1.3:flying||crawl?1.2:1,keyT>0?1.55:1,bo>0?bm:1,inPipe?1.5:1);top*=mul;if(keys.arrowdown||keys.s)top=3;
 if(!S.air)S.v+=(top-S.v)*min(1,dt*(S.v>top?sf.drag||2.6:mul>1?3.4:can.pull()));if(wet&&S.v>2&&rnd()<dt*40)puff(S.x-.3*sin(S.yaw)+rnd(-.5,.5),S.y+.45,-S.s+.3*cos(S.yaw),2,1.1,.3,true);if(special('Blaze')){for(let i=0;i<2;i++){const e=rnd()<.5?-.2:.2;puff(S.x-1.1*sin(S.yaw)+e*cos(S.yaw),S.y+.12,-S.s+1.1*cos(S.yaw)+e*sin(S.yaw),1,.35,rnd(.12,.34),false,rnd()<.55?[2.1,.3,.02]:[2.6,.95,.07])}if(rnd()<dt*30)spark(S.x-.8*sin(S.yaw),S.y+.2,-S.s+.8*cos(S.yaw),2,'#ffb030',2)}if(flying){if(rnd()<dt*70)spark(S.x-1.1*sin(S.yaw)+rnd(-.5,.5),S.y+.1,-S.s+1.1*cos(S.yaw),1,rnd()<.6?'#ffcf5a':'#ffffff',.9);if(rnd()<dt*26)puff(S.x-1.1*sin(S.yaw),S.y+.1,-S.s+1.1*cos(S.yaw),1,.4,.35,false,[.92,.95,1])}if(special('Turbo')&&rnd()<dt*50)puff(S.x-sin(S.yaw),S.y+.25,-S.s+cos(S.yaw),1,.5,.6);
 if(crawl&&!S.air&&rnd()<dt*60){const e=rnd()<.5?-1:1;puff(S.x-.9*sin(S.yaw)+e*.55*cos(S.yaw),S.y+.15,-S.s+.9*cos(S.yaw)+e*.55*sin(S.yaw),2,1.5,.2,true,[.17,.11,.065])}const gr=S.air?99:min(crawl?99:sf.grip||99,sliding?5:99);if(gr>50)S.mv=S.yaw;else S.mv+=((sliding?py+(S.yaw-py)*.38:S.yaw)-S.mv)*min(1,dt*gr);
 const ox=S.x,os=S.s;S.x+=sin(S.mv)*S.v*dt;S.s+=cos(S.mv)*S.v*dt;
 for(const w of K.rails)if(S.s>=w.s0&&S.s<w.s1&&(w.kind==='pipe'||(w.road?abs(S.y-w.road.y(S.s))<1.3:S.y<gy(S.s)+2.2))){const l=K.lateral(S.x,S.s),mx=w.funnel?9-(9-w.funnel)*(S.s-w.s0)/(w.s1-w.s0):w.max,mn=w.funnel?-mx:w.min,far=w.kind==='pipe'?9:1.4,o=l>mx&&l<mx+far?mx:l<mn&&l>mn-far?mn:null;if(o!==null){const p=K.at(S.s,o),e=l>o?1:-1,ya=K.yawAt(S.s),rel=S.yaw-ya;S.x=p.x;if(rel*e>0){S.yaw=ya-rel*.5;S.mv=S.yaw;if(clinkT<=0&&!auto){clinkT=.16;if(w.kind==='pipe'||w.kind==='wall')tone(170,.12,.18,90);else{tone(1500+rnd(0,900),.1,.09);spark(S.x+e*.5,S.y+.3,-S.s,8,'#ffd27a')}if(w.kind!=='pipe')dmg.hit(S.x+e*.5*cos(ya),S.y+.4,-S.s+e*.5*sin(ya),-e*cos(ya),0,-e*sin(ya),S.v*abs(sin(rel)),'scrape');shake=max(shake,calm?0:.07)}if(w.kind!=='pipe')S.v*=.96}}}
 if(!auto)for(const k of K.keys)if(!k.got&&abs(k.s-S.s)<1.1&&abs(k.x-S.x)<1.15&&abs(k.y-S.y-.5)<1.5){k.got=true;k.o.visible=false;if(k.take){k.take();continue}if(k.bulb){takeBulb();spark(S.x,S.y+.9,-S.s,14,'#ffe0a0',3);continue}keyT=2.5;boost(.2,1.5);say('Wind-up key!');windUp();spark(S.x,S.y+.9,-S.s,18,'#ffd24a',3.5);navigator.vibrate?.(30)}
 const l2=K.lateral(S.x,S.s);if(abs(l2)>9){const p=K.at(S.s,Math.sign(l2)*9);S.x=p.x}
 // solid sides of books
 for(const o of K.surfaces)if(o.solid&&abs(S.s-o.s)<o.len){const top=o.y0;if(S.y<top-.55&&S.y>top-7){const[a,l]=K.local(o,S.x,S.s);if(abs(a)<o.len/2+.8&&abs(l)<o.wid/2+.4){const[pa]=K.local(o,ox,os);if(abs(pa)>=o.len/2+.75){dmg.hit(S.x+sin(S.yaw),S.y+.4,-S.s-cos(S.yaw),-sin(S.yaw),0,cos(S.yaw),S.v);crash('hit');return}const sd=Math.sign(l)||1,dl=sd*(o.wid/2+.42)-l;S.x+=dl*cos(o.th);S.s-=dl*sin(o.th)}}}
 // round things
 for(const h of K.hits){if(h.off)continue;if(h.flutter){const dx=S.x-h.x,ds=S.s-h.s,D=hypot(dx,ds);if(D<1.7&&S.v>4){h.off=true;fling(h.loose,h.pr,-dx/D*2.4+sin(S.yaw)*S.v*.45+rnd(-1,1),rnd(2,4.5),ds/D*2.4-cos(S.yaw)*S.v*.45+rnd(-1,1),.1)}continue}if(h.rock&&h.rock.r<=can.climb()&&!special('Smash'))continue;const dx=S.x-h.x,ds=S.s-h.s;if(abs(ds)>5||abs(dx)>5||S.y>h.y1||S.y+.5<h.y0)continue;
  const fx=sin(S.yaw)*.55,fs=cos(S.yaw)*.55;for(const e of[1,-1]){const X=S.x+fx*e-h.x,Q=S.s+fs*e-h.s,D=hypot(X,Q),r=h.r+.42;if(D<r){const nx=X/(D||1),ns=Q/(D||1),into=-(sin(S.yaw)*nx+cos(S.yaw)*ns);
   if(special('Smash')&&(h.rock||h.prop||h.loose||h.ball)){wreck(h,1.1);S.v*=.96;shake=max(shake,calm?0:.22);thud(.6,80);break}
   if(h.loose&&special('Blaze')){wreck(h,1);spark(h.x,S.y+.4,-h.s,10,'#ff9a20',3);thud(.3,150);break}if(h.loose){wreck(h,.35+.13*garage[ride].weight);if(h.light){S.v*=.992;tone(700+rnd(0,500),.05,.05);break}dmg.hit(S.x-nx*.6,S.y+.35,-S.s+ns*.6,nx,0,-ns,S.v*max(0,into),'loose');S.v*=1-can.knock();if(!can.shove())S.yaw+=(cos(S.yaw)*nx-sin(S.yaw)*ns)*.3;thud(.25,170);break}
   if(h.ball){if(can.shove()){wreck(h);S.v*=.9;thud(.5,110);break}S.x+=nx*(r-D);S.s+=ns*(r-D);if(into>0){S.v*=1-1.4*into;S.yaw+=(cos(S.yaw)*nx-sin(S.yaw)*ns)*.5;shake=max(shake,calm?0:.2);thud(.4,120)}break}
   S.x+=nx*(r-D);S.s+=ns*(r-D);{const X2=fx*e-nx*.42,Q2=fs*e-ns*.42;if(into>.72&&S.v>6){dmg.hit(S.x+X2,S.y+.4,-S.s-Q2,nx,0,-ns,S.v*into);crash('hit');return}if(into>.15)dmg.hit(S.x+X2,S.y+.4,-S.s-Q2,nx,0,-ns,S.v*into,into>.4?'hit':'scrape')}if(into>0){S.v*=1-into*can.bump();S.yaw+=(cos(S.yaw)*nx-sin(S.yaw)*ns)*.22*into;if(into>.4&&S.v>7){loseLamp();if(!auto)world.on.hit?.(1)}if(into>.25&&S.v>5){shake=max(shake,calm?0:.1);thud(.2,140)}}}}}
 // up and down
 const g=sup(S.x,S.s,S.y),onRock=g>K.support(S.x,S.s,S.y)+.05,fall=S.y+S.vy*dt-.5*gv*dt*dt;
 if(fall>g+.035){if(!S.air&&S.vy>2){S.v*=can.launch();const o=S.on;if(o?.launch&&abs(S.yaw-o.th)<.2){S.v*=1+o.launch;S.vy+=1.1;if(!auto){say('Perfect launch!');whoosh(.7)}}if(!auto)spring()}S.air+=dt;S.vy-=gv*dt;S.y=fall}
 else{const v=max(-9,min(onRock?2.4:6.5,(g-S.y)/dt));if(S.air>.12){const imp=-S.vy;sqv-=min(5,imp*.55);if(imp>7.5)dmg.hit(S.x,S.y,-S.s,0,1,0,imp-6,'land');if(S.flip){if(S.flip.t>=.86){boost(.75,1.28);say('Clean flip!');spark(S.x,S.y+.2,-S.s,20,'#fff2b0',3)}else{S.v*=.72;say('Not quite!',700);dmg.hit(S.x,S.y+1,-S.s,0,-1,0,5+imp,'roof');shake=max(shake,calm?0:.2)}S.flip=null}thud(min(.5,imp*.05),80);puff(S.x,g+.1,-S.s,min(16,imp*2|0),1,.8);shake=max(shake,calm?0:min(.22,imp*.018));S.vy=max(min(v,1.5),-1)}else S.vy+=(v-S.vy)*min(1,dt*22);S.air=0;S.y=g;S.on=K.stood}
 if(!S.air){K.support(S.x,S.s,S.y);S.on=K.stood;S.surf=K.stood?K.stood.kind:inPipe?'pipe':K.kindAt(S.x,S.s);if((SURF[S.surf]||0).wets)wetT=SURF[S.surf].wets}else S.surf='';if(S.flip)S.flip.t=min(1,S.flip.t+dt/.46);
 if(!S.air&&abs(lat)<3.6)S.safe=max(S.safe,S.s);
 K.RIVERS.forEach(([a,b],i)=>{if(!S.crash&&!can.wade()&&S.s>a-1&&S.s<b+1&&S.y<waterY[i]-.05)crash('water')});if(S.crash)return;
 // tilt with the ground
 const q=.62,cy=cos(S.yaw),sy=sin(S.yaw),H=(a,l)=>sup(S.x+a*sy+l*cy,S.s+a*cy-l*sy,S.y+.15);
 let tp,tr;if(S.air>.05){tp=Math.atan2(S.vy,max(6,S.v))*.75;tr=S.roll*.98-S.steer*.02}else{tp=Math.atan2(H(q,0)-H(-q,0),2*q);tr=Math.atan2(H(0,-.4)-H(0,.4),.8)}
 S.pitch+=(max(-.9,min(.9,tp))-S.pitch)*min(1,dt*(S.air?4:15));S.roll+=(max(-.9,min(.9,tr))-S.roll)*min(1,dt*13);
 if(!auto)clock+=dt;if(S.s>K.END&&!auto)finish();if(S.s>K.END+26)S=fresh(2,true),tidy(),camReady=false,trLast=[null,null];
 // wedged against something: put the car back on the trail
 if(S.s>(S.far??0)+1.5){S.far=S.s;S.still=0}else if((S.still=(S.still||0)+dt)>3){const q=S.auto;S=fresh(POINTS.filter(p=>p<=S.safe).pop(),q);S.v=5;camReady=false;trLast=[null,null];return}
 // marks
 if(!S.air){for(const e of garage[ride].tr?[0,1]:[0]){const l=(e?1:-1)*garage[ride].tr,x=S.x-.6*sy+l*cy,s=S.s-.6*cy-l*sy,y=K.support(x,s,S.y)+.045,p=trLast[e];if(!p){trLast[e]=[x,y,s];continue}if(hypot(x-p[0],s-p[2])>.3){const i=trH=(trH+1)%TN,w=garage[ride].tw;trP.set([p[0]-w*cy,p[1],-p[2]-w*sy,p[0]+w*cy,p[1],-p[2]+w*sy,x-w*cy,y,-s-w*sy,x+w*cy,y,-s+w*sy],i*12);trA.fill(wetT>0&&S.surf!=='puddle'?.75:(SURF[S.surf]||SURF.dirt).mark,i*4,i*4+4);if(paint&&(wetT<=0||S.surf==='puddle'))paint=null;for(let j=0;j<4;j++)trC.set(paint||[0,0,0],i*12+j*3);trLast[e]=[x,y,s]}}
  const f=SURF[S.surf]||SURF.dirt;if(f.dust&&rnd()<dt*14*(f.rate||1)*S.v/TOP)puff(S.x-.8*sy,S.y+.08,-S.s+.8*cy,1,.35*(f.rate>1?2:1),.55,false,f.dust);if(f.spray&&rnd()<dt*70*f.spray*S.v/TOP)puff(S.x-.5*sy+rnd(-.5,.5),S.y+.1,-S.s+.5*cy,f.spray>.5?3:1,f.spray>.5?1.3:.5,.24,true);
  if(f.clack&&(clackS+=S.v*dt)>f.clack){clackS=0;if(!auto)thud(.07+.05*S.v/TOP,f.clack<1?300:190)}}else trLast=[null,null]}

// ---------- camera ----------
const loopNow=()=>S.loop?S.loop.o:S.looped&&S.s<S.looped.s+8&&S.s>S.looped.s-5&&!S.crash?S.looped:K.loops.find(o=>S.s>o.s-7&&S.s<o.s&&!S.crash)||null,self_S=()=>S;
let camReady=false;const cp=new T.Vector3(),look=new T.Vector3(),wantP=new T.Vector3(),wantL=new T.Vector3();
function camera(dt){const S=self_S();const yaw=S.crash>0?S.camYaw??S.yaw:S.yaw*.6+K.yawAt(S.s+3)*.4;S.camYaw=yaw;let tun=0;for(const t of K.tubes)tun=max(tun,K.band(S.s-2.4,t.s-t.len/2-2,t.s+t.len/2+2,2));dark+=(tun-dark)*min(1,dt*6);
 const nr=garage[ride].near||1;let back=(4.9-.7*tun)*nr,up=(2.45-.9*tun)*(.35+.65*nr)+garage[ride].cam*(1-tun),cx=S.x-sin(yaw)*back,cs=S.s-cos(yaw)*back;{const l=world?.on?.low;if(l&&S.y<K.ground(S.x,S.s)+2.6)up-=max(0,up-1.45)*K.band(S.s,l[0],l[1],3)}wantP.set(cx,max(S.y+up,K.top(cx,cs,S.y+2.2)+.7),-cs);if(tun>.5)for(const t of K.tubes)if(abs(cs-t.s)<t.len/2+1){const[a,l]=K.local(t,cx,cs),m=t.r*.62;if(abs(l)>m){const d=Math.sign(l)*m-l;wantP.x+=d*cos(t.th);wantP.z+=d*sin(t.th)}wantP.y=min(wantP.y,t.base+t.r*1.55)}for(const p of K.pipes)if(cs>p.s0-.5&&cs<p.s1+.5){const l=K.lateral(wantP.x,-wantP.z),m=p.r*.45,q=K.at(-wantP.z,max(-m,min(m,l)));wantP.x=q.x;wantP.y=min(wantP.y,p.base+p.r*1.5)}
 wantL.set(S.x+sin(yaw)*4.6,S.y+.85+S.vy*.02,-S.s-cos(yaw)*4.6);
 {const o=loopNow();if(o){const p=K.at(o.s-12,-4.6);wantP.set(p.x,o.y+4,-p.s);const q=K.at(o.s,o.sh/2);wantL.set((q.x+S.x)/2,o.y+o.R*.8+(S.y-o.y)*.25,(-q.s-S.s)/2)}}
 if(!camReady){cp.copy(wantP);look.copy(wantL);camReady=true}const lo=loopNow()?.35:1,a=1-Math.exp(-dt*13*lo),b=1-Math.exp(-dt*6.5*lo);cp.x+=(wantP.x-cp.x)*a;cp.z+=(wantP.z-cp.z)*a;cp.y+=(wantP.y-cp.y)*b;look.lerp(wantL,1-Math.exp(-dt*11));
 shake*=Math.exp(-dt*6);cam.position.copy(cp);cam.position.x+=rnd(-1,1)*shake*.35;cam.position.y+=rnd(-1,1)*shake*.35;cam.lookAt(look);post.uniforms.fo.value=cam.position.distanceTo(car.position);post.uniforms.sp.value+=((calm?0:max(0,min(1,(S.v/TOP-1.08)*2.4)))-post.uniforms.sp.value)*min(1,dt*5)}

// ---------- showroom: the chosen car turns on a stand, close up ----------
const stand=new T.Group();{const top=new T.Mesh(new T.CylinderGeometry(1.5,1.5,.1,72),new T.MeshStandardMaterial({color:'#d9d3c6',roughness:.42})),rim=new T.Mesh(new T.CylinderGeometry(1.54,1.58,.09,72),new T.MeshStandardMaterial({color:'#ffb81c',roughness:.35}));top.position.y=-.05;rim.position.y=-.08;for(const m of[top,rim])m.receiveShadow=m.castShadow=true;stand.add(top,rim);stand.visible=false;scene.add(stand)}
const show={a:0,v:0,tilt:.27,zoom:1,idle:9,z:1,ptr:new Map(),gap:0,text:null},shBox=sun.shadow.camera,shWide=[shBox.left,shBox.right,shBox.top,shBox.bottom];
function shadowSize(l,r,t,b){shBox.left=l;shBox.right=r;shBox.top=t;shBox.bottom=b;shBox.updateProjectionMatrix()}
function openShow(i,race){if(busy)return;after=0;audio();if(mode!=='show'){show.text=[$('ttl').textContent,$('sub').textContent];tidy();act=0;keyT=bo=0;S=fresh(9,true);let y=-99;for(let a=0;a<6.3;a+=.4)y=max(y,K.support(S.x+cos(a)*1.5,S.s+sin(a)*1.5,99));S.y=y+.13;S.steer=-.55;S.pitch=S.roll=0;du.k.fill(0);trA.fill(0);sq=sqv=slip=0;shadowSize(-4.5,4.5,4.5,-4.5);mode='show'}
 choose(i);gara(race?'fix':dmg.hurt(i)?'fix':'abl');show.a=PI-.65;show.v=calm?0:4.5;show.tilt=.27;show.zoom=show.z=1;show.idle=9;show.ptr.clear();tone(520,.08,.05,780);
 document.body.classList.add('show');if(race){show.z=calm?1:.55;return}$('ttl').textContent=picks[i].textContent.trim();$('sub').textContent='Drag to turn it. Pinch to look closer.'}
function closeShow(){if(mode!=='show')return;mode='menu';for(const k of K.keys)k.o.visible=true;document.body.classList.remove('show');[$('ttl').textContent,$('sub').textContent]=show.text;stand.visible=false;shadowSize(...shWide);cam.clearViewOffset();size();S=fresh(2,true);camReady=false;trLast=[null,null];show.ptr.clear()}
function showCam(dt){show.idle+=dt;const auto=calm||show.idle<1.2||show.zoom>1.35?0:.75;if(!show.ptr.size){show.v+=(auto-show.v)*min(1,dt*1.9);show.a+=show.v*dt}
 S.spin=show.a%(2*PI);show.z+=(show.zoom-show.z)*min(1,dt*10);
 const w=innerWidth,h=innerHeight,side=pane==='fix'&&w>h&&h<=520,A=$('sub').getBoundingClientRect().bottom,B=side?h-14:$(pane==='fix'?'gar':'cars').getBoundingClientRect().top,tall=garage[ride].tall||(garage[ride].cam?1.35:.85),wide=(garage[ride].bank?.4:.62)*abs(cos(show.a))+(garage[ride].bank?1.2:1.32)*abs(sin(show.a))+.12;
 cam.fov=34;const tv=Math.tan(cam.fov*PI/360),d=(max(wide/(tv*w*(side?.5:1)/h),(tall/2+.3)/(tv*max(90,B-A)/h))+.35)/show.z,yaw=S.yaw;
 cam.position.set(S.x-sin(yaw)*cos(show.tilt)*d,S.y+tall*.45+sin(show.tilt)*d,-S.s+cos(yaw)*cos(show.tilt)*d);cam.lookAt(S.x,S.y+tall*.45,-S.s);cam.aspect=w/h;cam.setViewOffset(w,h,side?w*.24:0,h/2-(A+B)/2,w,h);
 post.uniforms.fo.value=d-.35;post.uniforms.sp.value=0;dark=0;shake=0;camReady=false}
addEventListener('pointerdown',e=>{if(mode!=='show'||e.target.closest('button,a,#sh'))return;show.ptr.set(e.pointerId,[e.clientX,e.clientY]);show.v=0;show.gap=0});
addEventListener('pointermove',e=>{const p=mode==='show'&&show.ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;show.idle=0;
 if(show.ptr.size>1){const[a,b]=[...show.ptr.values()],g=hypot(a[0]-b[0],a[1]-b[1]);if(show.gap)show.zoom=max(1,min(2.4,show.zoom*g/show.gap));show.gap=g}
 else{const k=dx*2.6*PI/innerWidth/show.z;show.a+=k;show.v=max(-9,min(9,show.v*.6+k*60*.4));show.tilt=max(.08,min(1.15,show.tilt+dy*.005))}});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(show.ptr.delete(e.pointerId)){show.gap=0;show.idle=0}});
addEventListener('wheel',e=>{if(mode==='show'){show.zoom=max(1,min(2.4,show.zoom*Math.exp(-e.deltaY*.0015)));show.idle=0}},{passive:true});
addEventListener('keydown',e=>{if(mode!=='show')return;if(e.key==='Escape')closeShow();if(e.key==='ArrowLeft'||e.key==='ArrowRight'){show.v+=e.key==='ArrowLeft'?-1.5:1.5;show.idle=0}});$('bk').onclick=closeShow;

// ---------- frame ----------
let spin=0,pv=0,slip=0;const flipQ=new T.Quaternion(),flipV=new T.Vector3(),flipX=new T.Vector3(1,0,0),flipZ=new T.Vector3(0,0,1);
// upside-down twin of the car, seen through polished floors
const mirrors=garage.map(g=>{const c=g.car.clone(true),bi=g.car.children.indexOf(g.body);c.visible=true;c.traverse(o=>{o.castShadow=o.receiveShadow=false});return{g:c,body:c.children[bi],wheels:g.wheels.map(w=>c.children[g.car.children.indexOf(w)])}}),mirror=new T.Group();{const q=new T.Group();mirrors.forEach(m=>q.add(m.g));mirror.add(q);mirror.scale.y=-1;scene.add(mirror)}

function draw(dt){time.value+=dt;flyAll(dt);flySparks(dt);for(const f of world.draw)f(time.value,dt);for(const k of K.keys)if(!k.got){k.o.rotation.y=time.value*2.4;k.o.position.y=k.y+sin(time.value*3+k.s)*.12}
 if(ball){const kicked=ballHit.off;const q=K.smooth(196,217.5,S.s),bs=211.5,bl=12-24*q,bp=K.at(bs,bl),by=K.ground(bp.x,bp.s);if(!kicked){ball.position.set(bp.x,by+1.62+abs(sin(q*9))*.5*(1-q),-bp.s);ball.rotation.set(0,-bp.yaw,bl/-1.7*1);ballHit.x=bp.x;ballHit.s=bp.s}}
 car.position.set(S.x,S.y+.012,-S.s);car.rotation.order='YXZ';slip+=((S.dr>.25?S.steer*.36:0)-slip)*min(1,dt*7);car.rotation.set(S.pitch,-S.yaw+S.spin-slip,S.roll);
 if(S.flip){const a=S.flip.t*S.flip.t*(3-2*S.flip.t)*2*PI;flipQ.setFromAxisAngle(S.flip.side?flipZ:flipX,-a*(S.flip.side?S.flip.d:1));car.quaternion.multiply(flipQ);flipV.set(0,.38,0).applyQuaternion(car.quaternion);car.position.x-=flipV.x;car.position.y+=.38-flipV.y;car.position.z-=flipV.z}
 roofKey.visible=keyT>0;if(keyT>0){const g=garage[ride];roofKey.position.set(0,g.ky,g.kz);roofKey.rotation.y=keyT*keyT*5}
 body.scale.set(1-sq*.9,1+sq*2.1,1-sq*.9);if(mirror){mirror.position.set(car.position.x,2*K.ground(S.x,S.s)-car.position.y,car.position.z);mirror.visible=floorMirror;const m=mirrors[ride];mirrors.forEach((q,j)=>q.g.visible=j===ride);m.body.position.copy(body.position);m.body.rotation.copy(body.rotation);m.body.scale.copy(body.scale);m.g.rotation.z=garage[ride].car.rotation.z;wheels.forEach((w,j)=>{m.wheels[j].rotation.y=w.rotation.y;m.wheels[j].children[0].rotation.x=w.userData.w.rotation.x});mirror.children[0].quaternion.copy(car.quaternion)}
 sqv+=(-sq*190-sqv*13)*dt;sq+=sqv*dt;sq=max(-.09,min(.09,sq));body.position.y=sq*.8;const acc=(S.v-pv)/max(dt,.001);pv=S.v;const lean=garage[ride].lean;body.rotation.x+=((max(-.05,min(.05,acc*.004)))*lean-body.rotation.x)*min(1,dt*9);{const g=garage[ride],k=g.bank?g.car:body,to=mode==='show'?0:g.bank?(S.air?0:-S.steer*g.bank*min(1,S.v/10)):S.steer*.085*lean*min(1,S.v/10);k.rotation.z+=(to-k.rotation.z)*min(1,dt*9);if(g.glow)g.glow.value+=((special('Blaze')?.9:.14+.04*sin(time.value*9)+.04*sin(time.value*23))-g.glow.value)*min(1,dt*8)}
 contact.material.uniforms.o.value=S.air?max(0,1-S.air*6):S.crash>0?0:1;spin-=S.v*dt/garage[ride].wr;garage[ride].anim?.(dt*(1+S.v*.35));for(const w of wheels){w.userData.w.rotation.x=spin;w.rotation.y=w.userData.front?-S.steer*(garage[ride].bank?.24:.42):0}
 for(let i=0;i<DN;i++)if(du.k[i*2]>0){const v=du.v[i];for(let j=0;j<3;j++)du.p[i*3+j]+=v[j]*dt;v[1]-=v[3]*dt;v[0]*=1-dt*1.5;v[2]*=1-dt*1.5;du.k[i*2]-=dt*(v[3]>1?.8:.38);du.k[i*2+1]*=1+dt*(v[3]>1?.2:1.4)}
 for(const n of['position','k','tint'])duG.attributes[n].needsUpdate=true;for(let i=0;i<trA.length;i++)trA[i]=max(0,trA[i]-dt*.16);trG.attributes.position.needsUpdate=trG.attributes.al.needsUpdate=trG.attributes.cl.needsUpdate=true;
 if(mode==='show'){showCam(dt);for(const k of K.keys)k.o.visible=abs(k.s-S.s)>9;/* nothing to pick up may stand between the camera and the car */car.rotation.y=-S.yaw+S.spin;stand.visible=true;stand.position.copy(car.position);stand.rotation.y=car.rotation.y;mirror.visible=false}else camera(dt/max(.3,ts));carU.value.copy(car.position);lightCar(car.position);dmg.tick(dt);if(after>0&&mode==='menu'&&!busy&&(after-=dt)<=0&&$('sh').hidden)openShow(ride,true);lampLight(dt);const e=(1-.62*dark)*(world.night&&mode!=='show'?.2+lamps.power*.5:1);duMesh.material.uniforms.nt.value=world.night?.22+lamps.power*.5:1;for(const m of garage[ride].mats)m.envMapIntensity=e*carGlow*garage[ride].lit*(mode==='show'?1.3:1);R.toneMappingExposure=expoBase+.3*dark;
 const c=sun.target.position,tx=34/2048,ah=mode==='show'?0:6;c.set(Math.round((S.x+sin(S.yaw)*ah)/tx)*tx,Math.round(S.y/tx)*tx,Math.round((-S.s-cos(S.yaw)*ah)/tx)*tx);sun.position.copy(c).addScaledVector(sunDir,55);
 if(eng){const on=mode==='play'&&!S.crash?1:0,f=52+S.v*6.5+(S.air?26:0)+(act>0||bo>0||keyT>0?22:0);for(const[x,k]of eng.o)x.frequency.setTargetAtTime(f*k,ac.currentTime,.06);eng.lp.frequency.setTargetAtTime(300+S.v*38,ac.currentTime,.08);eng.g.gain.setTargetAtTime(on*.05,ac.currentTime,.1);const sn=(SURF[S.surf]||0).snd,k=sn&&on?min(1,S.v/12):0,n=ac.currentTime;if(sn){eng.bp.frequency.setTargetAtTime(sn[0]*(.7+.4*S.v/TOP),n,.05);eng.bp.Q.setTargetAtTime(sn[1],n,.05)}eng.hiss.gain.setTargetAtTime(k?sn[2]*k:0,n,.04);eng.crk.gain.setTargetAtTime(k?sn[3]*k*.5:0,n,.04)}
 if(mode==='play'){$('time').textContent=clock.toFixed(1);$('sp').style.setProperty('--c',act>0?act/LAST[garage[ride].special]:charge);$('sp').className=act>0?'act':charge<1?'wait':'';$('bar').firstChild.style.transform=`scaleX(${min(1,S.s/K.END)})`}
 if(viewN++%6===0||abs(cam.position.z-viewZ)>5)near();
 R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(pScene,pCam)}
// ---------- worlds ----------
const acorn=$('ac').children[1].outerHTML,nut=(n,h,things)=>{$('ac').firstElementChild.textContent=n;$('ac').lastElementChild.textContent=things?h:h?h+' home':'';$('ac').setAttribute('aria-label',things?n+' '+things+(h?', '+h:''):n+' acorns in the cart, '+h+' delivered')};
let settling=false;const kit=()=>({get settle(){return settling},nut,showing:()=>mode==='show',on:world.on,addBulb,glowAt,haloT,lamps,sun,boost,spark,marks,farView,spring,say,T,K,A,M,mesh,put,photo,ramp,rock,log,book,boardMesh,chevrons,rnd,gy,tex,glb,hdr,pbr,light,makeM,fling,addKey,puff,time,carU,sway,bladeG,grassM,mergeGeometries,thud,tone,sunDir,W,R,car,sup:0,step:world.step,draw:world.draw,get S(){return S},mirror(v){floorMirror=v},scene});
// Long tracks: scenery is cut into stretches, and only what is near the camera is drawn
let views=[],viewN=0,viewZ=0;const vS=new T.Sphere();
function stretch(){const cut=[],m=new T.Matrix4(),c=new T.Color();views=[];W.updateMatrixWorld(true);W.traverse(o=>{if(o.isInstancedMesh&&o.count>=24&&o.instanceMatrix.usage!==T.DynamicDrawUsage&&!o.userData.live){o.computeBoundingSphere();if(o.boundingSphere.radius>75)cut.push(o)}});
 for(const o of cut){const by=new Map();for(let i=0;i<o.count;i++){const z=Math.floor(o.instanceMatrix.array[i*16+14]/70);by.has(z)||by.set(z,[]);by.get(z).push(i)}for(const L of by.values()){const n=new T.InstancedMesh(o.geometry,o.material,L.length);L.forEach((i,j)=>{o.getMatrixAt(i,m);n.setMatrixAt(j,m);if(o.instanceColor){o.getColorAt(i,c);n.setColorAt(j,c)}});n.castShadow=o.castShadow;n.receiveShadow=o.receiveShadow;n.renderOrder=o.renderOrder;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);n.computeBoundingSphere();n.boundingSphere.radius+=2;o.parent.add(n)}o.removeFromParent();o.dispose()}
 W.updateMatrixWorld(true);W.traverse(o=>{if(!o.isMesh||o.geometry===keyG||o.userData.live)return;if(o.isInstancedMesh)o.boundingSphere||o.computeBoundingSphere();else o.geometry.boundingSphere||o.geometry.computeBoundingSphere();const s=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere;if(s&&s.radius<200)views.push([o,s])})}
function near(){const z=viewZ=cam.position.z;for(const[o,s]of views){vS.copy(s).applyMatrix4(o.matrixWorld);const a=z-vS.center.z,r=vS.radius;o.layers.mask=a>-(26+r)&&a<min(320,62+r*38)+r?1:0}}
async function enter(id){if(busy===2)return;busy=2;$('go').disabled=true;const d=WORLDS.find(w=>w.id===id)||WORLDS[0];done=0;total=1;$('go').textContent='Loading';world={...d,step:[],draw:[],on:{}};
 for(const f of flung){f.o.visible=f.o.visible}flung.length=0;for(const c of chips)c.visible=false;scene.remove(W);W.traverse(o=>{if(o===roofKey||o.geometry===keyG)return;o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();o.skeleton?.dispose();for(const m of[o.material].flat())if(m&&m!==keyM&&m!==grassM){for(const k in m)if(m[k]?.isTexture&&!common.has(m[k])&&m[k]!==A.env)m[k].dispose();m.dispose()}});
 for(const x of owned)if(!common.has(x)&&x!==A.back)x.dispose();owned=[];W=new T.Group();scene.add(W);ball=ballHit=null;waterY=[];floorMirror=false;seed=11;K.world(d.track);document.body.classList.toggle('night',!!d.night);document.body.classList.add('nuts');$('ac').children[1].outerHTML=GOALS[d.id].icon||acorn;lampG.visible=accent.visible=!!d.night;glows=[];lamps.power=0;lampsFull();trM.uniforms.mk.value.setRGB(...(d.id==='winter'?[.2,.3,.46]:[.035,.022,.012]));LINE=d.line||YLINE;POINTS=d.points||YPOINTS;trA.fill(0);trLast=[null,null];paint=null;
 const lightT=tex('light_'+d.id).catch(()=>null);
 try{{const q=kit();await(d.build?d.build(q,{yard}):yard());if(!d.acorns)await mission(q,d.id,LINE,d.id==='winter'?q.gift||wrapper(q):null)}}catch(e){console.error(e);busy=true;$('go').textContent='Could not load. Tap to retry';$('go').disabled=false;$('go').onclick=()=>{$('go').onclick=play;enter(id)};return}
 setLight(K,await lightT,sunDir,d.lk||[1,1]);if(d.id!=='forest')W.traverse(o=>{for(const m of[o.material].flat())relight(m)});for(const g of garage)g.car.traverse(o=>{for(const m of[o.material].flat())relight(m,true)});
 stretch();try{localStorage.world=d.id}catch{}best=fam.best(d.id);fam.again=false;S=fresh(2,true);tidy();settling=true;for(const f of world.draw)f(time.value,0);settling=false;/* moving things start in their own place, not at the origin */camReady=false;act=0;charge=1;busy=false;
 $('ttl').textContent=d.name;$('tip').textContent=tipN++%2?TIPS[(tipN>>1)%6]:GOALS[d.id].tip;$('sub').textContent=nameBest();$('go').disabled=false;$('go').textContent='Play';document.querySelectorAll('.wd').forEach(b=>b.setAttribute('aria-checked',b.dataset.id===d.id))}
const TIPS=['Drag your thumb to steer. Hold a turn to drift, then straighten for a boost','In the air? Tap the screen to do a flip','Grab the gold key for a burst of speed','Santa can fly. Tap Fly to hop over anything in the way','Vitara in 4x4 ignores mud, water and ice','In the basement every hit breaks a headlamp. Glowing bulbs fix them',...Object.values(GOALS).map(g=>g.tip)];let tipN=0;
const YLINE=LINE.slice(0,-1).concat([[424,0],[429,-1.2],[437,-1.2],[455,0],[505,0],[516,0],[546,0],[600,0],[606,-.6],[614,.7],[622,-.7],[630,.6],[638,0],[648,.6],[655,1.1],[665,-1.1],[675,1.1],[685,-1.1],[694,0],[1264,0]]),YPOINTS=[...POINTS.filter(p=>p<420),418,456,506,566,598,646,694,746,804,824,856,898,934,1016,1062,1084,1110],common=new Set(['grass','dirt','rock','bark','planks','clay','leather'].map(n=>A[n]));
for(const w of[WORLDS[0],...WORLDS.filter((w,i)=>i&&w.acorns),...WORLDS.filter((w,i)=>i&&w.night),...WORLDS.filter((w,i)=>i&&!w.night&&!w.acorns)]){const b=document.createElement('button');b.className='wd';b.dataset.id=w.id;b.setAttribute('role','radio');const i=new Image();i.src='./tex/wd_'+w.id+'.webp';i.alt='';i.onerror=()=>i.remove();b.append(i,w.name);b.onclick=()=>{if(world?.id!==w.id&&!(busy===2))enter(w.id)};$('worlds').append(b)}
let last=0,rest=0,slow=0,fast=0,frames=0;
function loop(now){requestAnimationFrame(loop);if(busy){last=now;return}const real=(now-last)/1000||.016,dt=min(.05,real);last=now;const slo=mode==='play'&&!S.crash&&S.air>.04&&S.y>K.ground(S.x,S.s)+.7&&K.SLOW.some(([a,b])=>S.s>a&&S.s<b);ts+=((slo?.38:1)-ts)*min(1,real*(slo?14:7));if(busy)return;const wt=dt*ts;rest=mode==='show'?0:rest+wt;while(rest>=1/120){step(1/120);rest-=1/120}draw(wt);
 // keep it smooth on slower phones
 if(++frames>40&&real<.5){slow+=(real-slow)*.05;if(slow>.0245&&quality>qMin&&frames>90){quality=max(qMin,quality*.88);frames=0;slow=.016;size()}}}
self.game={shaded,dmg,finish,gara,get after(){return after},get line(){return LINE},fam,lamps,beams,loseLamp,addBulb,set clock(v){clock=v},garage,show,openShow,closeShow,set input(v){input=v},enter,flip,addKey,boost,WORLDS,get world(){return world},get busy(){return busy},get bo(){return bo},get bm(){return bm},get keyT(){return keyT},get ts(){return ts},SURF,fire,can,flung,tidy,get act(){return act},set act(v){act=v},get charge(){return charge},set charge(v){charge=v},choose,get ride(){return ride},get S(){return S},set S(v){S=v},step,draw,fresh,K,start,R,reset(){camReady=false},get mode(){return mode},setMode(m){mode=m}};
const q0=new URLSearchParams(location.search).get('world');await enter(q0||w0);
if(!self.__test)requestAnimationFrame(loop);
