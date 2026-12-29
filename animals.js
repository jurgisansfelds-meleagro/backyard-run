// Living animals. The bodies are photo scans of real animals (see CREDITS.txt); here they get their movement:
// feet that stay planted while walking, breathing, looking around, fur, shiny shells, light that glows through thin parts, dew.
// Everything inside a body is measured as in the scan: x = side, -y = forward, z = up.
import * as T from 'three';
const{sin,cos,abs,min,max,PI,hypot,floor}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sm=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
import * as K from './track.js';
const A3=['L1','R2','L3'],B3=['R1','L2','R3'];
const legs6=(L,R)=>({L1:L[0],L2:L[1],L3:L[2],R1:R[0],R2:R[1],R3:R[2]});
// feet: where each foot wants to stand [side, forward]; lift: how high the body is carried; stride: length of a step
const KIND={
 stag:{mat:{roughness:.46,clearcoat:.6,clearcoatRoughness:.16,iridescence:.5,iridescenceIOR:1.6,iridescenceThicknessRange:[260,420],envMapIntensity:.6},sheen:.8,A:A3,stride:.55,step:.22,lift:.62,feet:{L1:[1.12,-1.05],L2:[1.22,.28],L3:[1.0,1.35],R1:[-1.12,-1.05],R2:[-1.22,.28],R3:[-1.0,1.35]},dew:46,dewR:.030,dewZ:.55},
 ladyb:{pole:.12,mat:{roughness:.3,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.25},A:A3,stride:.34,step:.09,lift:.05,feet:{L1:[-.5,-.78],L2:[-.86,.12],L3:[-.78,.72],R1:[.5,-.78],R2:[.86,.12],R3:[.78,.72]},dew:0},
 tarantula:{mat:{roughness:.82,envMapIntensity:.9},A:['L1','R2','L3','R4'],stride:.7,step:.28,lift:-.12,feet:{L1:[-1.15,-1.5],L2:[-1.72,-.62],L3:[-1.72,.42],L4:[-1.3,1.55],R1:[1.15,-1.5],R2:[1.72,-.62],R3:[1.72,.42],R4:[1.3,1.55]},fur:{n:7,len:.055,dens:52,comb:[0,.5,-.3],amount:()=>1}},
 rat:{mat:{roughness:.85},A:['L1','R2'],stride:.62,step:.13,lift:0,soft:1,fur:{n:9,len:.075,dens:62,comb:[0,1,-.35],amount:(x,y,z)=>sm(.16,-.02,y)*sm(.06,.16,z)*sm(-1.97,-1.7,y)*(hypot(abs(x)-.13,y+1.70,z-.48)<.085?0:1)*(z>.62&&y<-1.27&&y>-1.55?.25:1)}},
 sq:{mat:{roughness:.9,color:new T.Color('#e6e4da')},thru:['#ffb48a',.25],fur:{n:14,len:.14,dens:34,comb:[0,.45,-.55],amount:(x,y,z)=>{const e=hypot(abs(x)-.300,y+.60,z-2.80);if(e<.105)return 0;if(y>.98)return 1+2.1*sm(.95,1.6,y);if(z<.22&&y<-.1)return .05;if(z>2.98&&y<.1)return z>3.28?.8:.2;if(y<-.95&&z>2.4)return .02;if(z>2.35)return .2+.3*sm(-.7,-.1,y);if(y<-.62&&z>1.3)return .12;return .55}}},
 penemp:{mat:{roughness:.62,envMapIntensity:1.05},white:1},
 monarch:{mat:{roughness:.62,side:T.DoubleSide,sheen:.4,sheenRoughness:.4,sheenColor:new T.Color('#ffb060')},thru:['#ff9a2a',.8],noTan:1},
 swallow:{mat:{roughness:.55,side:T.DoubleSide,sheen:.5,sheenRoughness:.4,sheenColor:new T.Color('#ffd070')},thru:['#ffd060',.55],noTan:1},
 snB:{mat:{roughness:.24,clearcoat:.9,clearcoatRoughness:.12,envMapIntensity:1.15},thru:['#e8b060',.45]}};
// light that passes through thin or soft parts (ears, wings, a snail's skin), and colours that move over a beetle's shell
function dress(m,c){const a=c.thru&&new T.Color(c.thru[0]),old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old.call(m,s,r);
  if(a){s.uniforms.thC={value:a};s.uniforms.thK={value:c.thru[1]};s.fragmentShader='uniform vec3 thC;uniform float thK;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS>0
   {vec3 L_=directionalLights[0].direction;float b=pow(clamp(dot(geometryViewDir,-L_)*.6+.4,0.,1.),1.6)*(.35+.65*clamp(dot(normal,-L_)*.5+.5,0.,1.));reflectedLight.directDiffuse+=diffuseColor.rgb*thC*directionalLights[0].color*thK*b*.32;}
   #endif`)}
  if(c.white){s.vertexShader='varying vec3 vWh;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWh=position;');s.fragmentShader='varying vec3 vWh;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),lo=1.-smoothstep(2.5,3.05,vWh.y),fr=smoothstep(.18,.34,vWh.z)*(1.-smoothstep(.36,.5,abs(vWh.x)))*smoothstep(.55,.8,vWh.y),br=max(smoothstep(.12,.45,l),fr);l=mix(l,.55+.45*l,fr);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(l),vec3(.80,.80,.78),.45*br)*mix(.75,1.08,br),lo*.88);}`)}
  if(c.sheen)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {float f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));float l=dot(diffuseColor.rgb,vec3(.33));vec3 h=.5+.5*cos(6.2832*(f*1.15+vec3(.02,.38,.62)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.35+h*h*(.13+l*1.2),${c.sheen.toFixed(2)}*mix(.35,1.,smoothstep(.1,.8,f)));}`)};
 const k0=m.customProgramCacheKey.call(m);m.customProgramCacheKey=()=>k0+'|life'+(c.thru||'')+(c.sheen||0)+(c.white||0)+(c.fk||'')}
// fur: thin layers over the skin, each one showing the hairs a little further from the root
function furry(g,m,f){const n=f.n,P=g.attributes.position,N=P.count,I=g.index.array,a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=f.amount(P.getX(i),-P.getZ(i),P.getY(i));
 const J=[];for(let i=0;i<I.length;i+=3)if(a[I[i]]+a[I[i+1]]+a[I[i+2]]>.06)J.push(I[i],I[i+1],I[i+2]);
 const o=new T.BufferGeometry();for(const k in g.attributes){const s=g.attributes[k],w=s.itemSize,b=new s.array.constructor(N*n*w),A_=s.array,st=s.isInterleavedBufferAttribute?s.data.stride:w,of=s.offset||0;for(let i=0;i<N;i++)for(let q=0;q<w;q++){const v=A_[i*st+of+q];for(let j=0;j<n;j++)b[(j*N+i)*w+q]=v}o.setAttribute(k,new T.BufferAttribute(b,s.itemSize,s.normalized))}
 const h=new Float32Array(N*n*2),ix=new Uint32Array(J.length*n);for(let j=0;j<n;j++){for(let i=0;i<N;i++){h[(j*N+i)*2]=(j+1)/n;h[(j*N+i)*2+1]=a[i]}for(let i=0;i<J.length;i++)ix[j*J.length+i]=J[i]+j*N}
 o.setAttribute('hair',new T.BufferAttribute(h,2));o.setIndex(new T.BufferAttribute(ix,1));
 const q=m.clone(),c=f.comb;q.onBeforeCompile=(s)=>{s.vertexShader='attribute vec2 hair;varying vec3 vHp;varying vec2 vH;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vHp=position*${f.dens.toFixed(1)};vH=hair;{vec3 cb=vec3(${c[0].toFixed(2)},${c[2].toFixed(2)},${(-c[1]).toFixed(2)});cb-=normal*dot(normal,cb);float L=hair.y*${f.len.toFixed(3)};transformed+=(normal*hair.x*.85+cb*hair.x*hair.x*.9)*L;}`);
  s.fragmentShader='varying vec3 vHp;varying vec2 vH;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 p=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vHp;p+=.55*sin(p.yzx*.83+1.7);vec3 i=floor(p);float r=hh(i),r2=hh(i+7.3);vec3 o=fract(p)-.5-(vec3(r2,hh(i+3.1),hh(i+5.7))-.5)*.5;float tip=.45+.55*r;if(vH.x>tip||length(o)>.62*(1.-vH.x/tip*.8)||vH.y<.03)discard;diffuseColor.rgb*=(.42+.85*vH.x)*(.9+.2*r2);}`)};
 q.customProgramCacheKey=()=>'fur'+f.dens+f.len+c;return[o,q]}
const bead=new T.SphereGeometry(1,10,8);
// n: kinds of animal. Gives {kind: make()} where make() returns one living animal
export async function animals(k,...n){const L=await Promise.all(n.map(x=>k.glb('a_'+x)));const R={};
 n.forEach((id,i)=>{const c={...KIND[id]},src=L[i];let sk=null;src.updateMatrixWorld(true);src.traverse(o=>{if(o.isSkinnedMesh)sk=o});const m0=sk.material,m=new T.MeshPhysicalMaterial({map:m0.map,normalMap:m0.normalMap,normalScale:new T.Vector2(1.1,1.1),...c.mat});if(m.map)m.map.anisotropy=8;dress(m,c);
  const tips={};try{for(const[a,p]of Object.entries(JSON.parse(sk.userData.tips||sk.parent?.userData.tips||'{}')))tips[a]=V(p[0],-p[2],p[1])}catch{}
  const inv=sk.skeleton.boneInverses,names=sk.skeleton.bones.map(b=>b.name),fur=c.fur&&furry(sk.geometry,m,c.fur);if(fur){const q=fur[1],ob=q.onBeforeCompile,ck=q.customProgramCacheKey();q.onBeforeCompile=(s,r)=>ob(s,r);if(c.thru)dress(q,{thru:c.thru,fk:ck})}
  let dewP=null;if(c.dew){dewP=[];const g=sk.geometry.attributes,B=names.indexOf('body'),H=names.indexOf('head');for(let t=0;dewP.length<c.dew&&t<9000;t++){const v=Math.random()*g.position.count|0,x=g.position.getX(v),z=g.position.getY(v),y=-g.position.getZ(v);if(z<c.dewZ||g.normal.getY(v)<.45)continue;const j=g.skinIndex.getComponent(v,0),w=g.skinWeight.getComponent(v,0);if(w<.93||(j!==B&&j!==H))continue;dewP.push([x,y,z,j===H?'head':'body',c.dewR*(.35+Math.random()**2*1.2),V(g.normal.getX(v),-g.normal.getZ(v),g.normal.getY(v))])}}
  R[id]=(o={})=>new Animal(k,id,c,{src,sk,m,inv,names,fur,tips,dewP},o)});return R}
const E_=new T.Euler();const q1=new T.Quaternion(),q2=new T.Quaternion(),a1=V(),a2=V(),a3=V(),a4=V(),UP=V(0,0,1),drop=new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.02,transparent:true,opacity:.26,clearcoat:1,clearcoatRoughness:0,envMapIntensity:2.4});
class Animal{
 constructor(k,id,c,s,{scale=1,shadow=true}={}){this.id=id;this.c=c;this.z=scale;const root=s.src.clone(true),o=this.o=new T.Group();o.add(root);o.scale.setScalar(scale);k.W.add(o);const by=this.b={};let mesh;root.traverse(x=>{if(x.isBone)by[x.name]=x;if(x.isSkinnedMesh)mesh=x});
  const skel=new T.Skeleton(s.names.map(n=>by[n]),s.inv);root.updateMatrixWorld(true);const at=mesh.parent;at.remove(mesh);const add=(g,m,sh)=>{const x=new T.SkinnedMesh(g,m);x.bind(skel,new T.Matrix4());x.frustumCulled=false;x.castShadow=sh;x.receiveShadow=true;x.userData.live=true;root.add(x);return x};this.skin=add(s.sk.geometry,s.m,shadow);this.skin.position.set(0,0,0);if(s.fur)this.hair=add(s.fur[0],s.fur[1],false);
  this.rest={};for(const n in by)this.rest[n]={p:by[n].position.clone(),q:by[n].quaternion.clone()};this.bq=by.body.quaternion.clone();this.bp=by.body.position.clone();
  this.legs=[];for(const n in s.tips){const u=by[n+'u'],l=by[n+'l'];if(!u||!l)continue;const H=u.position.clone(),K=H.clone().add(l.position),F=s.tips[n].clone(),f=c.feet?.[n]||[F.x,F.y];this.legs.push({n,u,l,H,K,F,a:l.position.length(),b:F.distanceTo(K),home:V(f[0],f[1],0),g:c.A.includes(n)?0:.5,d1:K.clone().sub(H).normalize(),d2:F.clone().sub(K).normalize(),pole:c.soft?K.clone().sub(H.clone().add(F).multiplyScalar(.5)).normalize():(c.pole?V(Math.sign(H.x),0,c.pole):V(Math.sign(H.x)*.35,0,1)).normalize()})}
  this.ph=Math.random();this.t0=Math.random()*50;this.go=0;this.lift=c.lift||0;this.look=0;this.nod=0;this.jaw=.3;this.up=0;
  if(s.dewP?.length){for(const w of['body','head']){const P=s.dewP.filter(p=>p[3]===w);if(!P.length)continue;const im=new T.InstancedMesh(bead,drop.clone(),P.length),M=new T.Matrix4(),h=w==='head'?this.rest.head.p:V();P.forEach((p,i)=>M.compose(V(p[0],p[1],p[2]).sub(h),q1.setFromUnitVectors(UP,p[5]),V(p[4],p[4],p[4]*.62))&&im.setMatrixAt(i,M));im.userData.live=true;im.frustumCulled=false;im.renderOrder=4;by[w].add(im)}}
  if(id==='stag')feelers(k,by.head,this.rest.head.p,'#1c0f0a',1);if(id==='monarch')feelers(k,by.body,V(),'#120d0b',0)}
 turn(n,x,y,z){const b=this.b[n];if(b)b.quaternion.copy(this.rest[n].q).multiply(q2.setFromEuler(E_.set(x,y,z,'ZXY')))}
 // where it stands and which way it looks: a = heading, 0 along the track
 place(x,y,s,a){this.o.position.set(x,y,-s);this.o.rotation.y=PI-a}
 body(x=0,y=0,z=0,rx=0,ry=0,rz=0){const b=this.b.body;b.quaternion.copy(this.bq).multiply(q2.setFromEuler(E_.set(rx,ry,rz,'ZXY')));this.off=V(x,y,z);b.position.copy(this.bp).add(a1.set(x,y,z).applyQuaternion(this.bq));this.br=q2.clone().invert()}
 // d: how far it moved since the last picture (in game units, + forward); w: how fast it turns
 step(d,w=0){const c=this.c;if(this.hang!==undefined){for(const e of this.legs){const q=this.hang*1.6+e.home.x*1.3+e.home.y*2.1;this.reach(e,a1.set(e.home.x*(.74+.10*sin(q)),e.home.y*.8,-.55+.34*sin(q*1.3+1)))}return}this.ph=(this.ph+(d/this.z+abs(w)*.35)/(c.stride*2*(this.st||1))+10)%1;const mv=min(1,(abs(d)+abs(w))*400);this.go+=(mv-this.go)*.15;const g=this.go;
  for(const e of this.legs){const u=(this.ph+e.g)%1,st=u<.6,f=st?1-2*u/.6:-1+2*((u-.6)/.4),hz=st?0:sin((u-.6)/.4*PI)*c.step*g;const T_=a1.set(e.home.x*(1+w*0),e.home.y-f*c.stride*.5*(this.st||1)*g,e.home.z+hz);T_.sub(this.off||a4.set(0,0,0));if(this.br)T_.applyQuaternion(this.br);this.reach(e,T_)}}
 reach(e,P){const d=a2.copy(P).sub(e.H),L=min(max(d.length(),abs(e.a-e.b)*1.02+.001),(e.a+e.b)*.999);d.normalize();const x=(e.a*e.a+L*L-e.b*e.b)/(2*L),h=Math.sqrt(max(0,e.a*e.a-x*x)),p=a3.copy(e.pole).addScaledVector(d,-e.pole.dot(d)).normalize();
  const K=a4.copy(d).multiplyScalar(x).addScaledVector(p,h),F=d.multiplyScalar(L).sub(K).normalize();q1.setFromUnitVectors(e.d1,K.normalize());e.u.quaternion.copy(q1);e.l.quaternion.copy(q1.invert()).multiply(q2.setFromUnitVectors(e.d2,F))}
 // feet follow the uneven ground
 plant(){const r=this.o.rotation.y,c=cos(r),s=sin(r),p=this.o.position;for(const e of this.legs){const x=e.home.x*this.z,f=-e.home.y*this.z;e.home.z=(K.ground(p.x+x*c+f*s,-(p.z-x*s+f*c))-p.y)/this.z}}
 // breathing and small nervous movements, different for every kind
 live(t,d=0,w=0){t+=this.t0;const g=this.go,ph=this.ph*2*PI,b=this.b;switch(this.id){
  case'stag':this.body(0,0,this.lift+.03*sin(t*1.3)+.03*g*sin(ph*2),(this.up)+.012*sin(t*1.3),.03*g*sin(ph),0);this.step(d,w);this.turn('head',this.nod+.05*sin(t*.9),0,this.look+.06*sin(t*.63));{const j=this.jaw+.02*sin(t*2.2);this.turn('jawL',0,0,-j);this.turn('jawR',0,0,j)}break;
  case'ladyb':this.body(0,0,this.lift+.006*sin(t*2),0,.03*g*sin(ph),.05*g*sin(ph));this.step(d,w);this.turn('head',.06*sin(t*1.7),0,.12*sin(t*1.1));break;
  case'tarantula':this.body(0,0,this.lift+.02*sin(t*1.1)+.03*g*sin(ph*2),.02*sin(t*.7),.03*g*sin(ph),0);this.step(d,w);this.turn('abd',.06*sin(t*.9)+.04*g*sin(ph*2),0,.05*g*sin(ph));break;
  case'rat':{const r=g,R=this.run=this.run||0,al=this.al=(this.al||0)+((this.alert||0)-(this.al||0))*.2,bd=this.bd=(this.bd||0)+((this.bend||0)-(this.bd||0))*.18,sn=(1-r)*(1-al),tw=max(0,sin(t*.8));
   // trot when slow, bound when fast: hind legs push together, front legs land together, the back arches and stretches
   this.st=1+.75*R;for(const e of this.legs)e.g=e.n==='L1'?0:e.n==='R1'?.5-.36*R:e.n==='R2'?.5*R:.5+.06*R;
   this.body(0,0,.015*sin(t*5)*(1-r)+r*((1-R)*.03*sin(ph*2)+R*.11*(.5+.5*sin(ph+.6))),-.16*al+r*(R*.15*sin(ph)+(1-R)*.025*sin(ph*2)),bd*.018*r,.05*r*(1-R)*sin(ph)-bd*.02);this.step(d,w);
   this.turn('head',.22*al+sn*(.10+.13*sin(t*1.7)+.035*sin(t*23)*tw)-R*r*.14*sin(ph),0,bd*.07+sn*.42*sin(t*.9)*sin(t*.37+1)+al*.04*sin(t*31));
   for(let i=0;i<5;i++)this.turn('t'+i,.05*r*sin(ph-i*.8)*(1+R)+(i?0:-.05*r),0,-bd*.045+(.09+.04*r)*sin(t*(1.1+3*r)-i*.9))}break;
  case'sq':this.body(0,0,0,0,0,0);{const n=sin(t*.31)>-.2?1:0;this.turn('chest',.02*sin(t*3.4),0,.05*sin(t*.5));this.turn('head',.05*sin(t*.7)+.03*n*sin(t*19),.10*sin(t*.43),(1-n)*.45*sin(t*.8)+.08*sin(t*1.1));for(const e of['L','R'])this.turn('a'+e,.06*n*sin(t*19),0,0);const tw=max(0,sin(t*2.1)*sin(t*.47)*3-1.6);this.turn('earL',.2*tw,0,0);this.turn('earR',.2*tw*sin(t*3),0,0);const f=max(0,sin(t*.6))**6;for(let i=0;i<5;i++)this.turn('t'+i,.05*sin(t*1.6-i*.7)+f*.16*sin(t*13-i*.9),0,.05*sin(t*1.1-i*.6))}break;
  case'penemp':{const r=max(g*0,this.wad??.35);this.body(.05*sin(t*2.6)*r,0,0,.02*sin(t*1.2),.13*r*sin(t*2.6),.10*r*sin(t*2.6));this.turn('head',.10*sin(t*.8),-.06*r*sin(t*2.6),.5*sin(t*.55)*sin(t*.31));const f=max(0,sin(t*.7))**8*.7+(this.flap||0);this.turn('fL',0,-(.10+.08*r*sin(t*2.6)+f*(.6+.5*sin(t*16))),0);this.turn('fR',0,.10-.08*r*sin(t*2.6)+f*(.6+.5*sin(t*16)),0);this.turn('tL',-.35*r*max(0,sin(t*2.6)),0,0);this.turn('tR',-.35*r*max(0,-sin(t*2.6)),0,0)}break;
  case'monarch':case'swallow':{const f=this.id==='swallow'?9:11,gl=sm(.2,.75,sin(t*.8)),q=t*f,a=(1-gl)*(.38+.98*sin(q))+gl*(.42+.06*sin(t*3)),B=this.b.body;this.body(0,0,-(1-gl)*.10*sin(q),-.18+.10*(1-gl)*cos(q),0,0);const sg=this.rest.wL.p.x>0?1:-1;this.turn('wL',.16*(1-gl)*cos(q),-sg*a,0);this.turn('wR',.16*(1-gl)*cos(q),sg*a,0)}break;
  case'snB':{const u=t*1.5;this.body(0,.03*sin(u),0,0,0,0);this.turn('shell',.05*sin(u-1),.05*sin(u*.5),0);this.turn('b1',.05+.05*sin(u),0,this.look*.5+.10*sin(t*.41));this.turn('b2',.04*sin(u+.8),0,this.look*.5+.14*sin(t*.41+.5));this.turn('t1',.03*sin(u-1.6),0,-.05*sin(t*.41));this.turn('t2',.03*sin(u-2.4),0,-.06*sin(t*.41));this.turn('eL',.14*sin(t*.9),.18+.14*sin(t*.7),0);this.turn('eR',.14*sin(t*.8+2),-.18-.14*sin(t*.6+1),0);const e=1+.045*sin(u);this.skin.scale.set(1,1,1);this.o.scale.set(this.z/Math.sqrt(e),this.z/Math.sqrt(e),this.z*e)}break}}
}
// thin elbowed feelers, lost in the scans
function feelers(k,bone,h,col,elbow){const m=new T.MeshStandardMaterial({color:col,roughness:.4});for(const e of[-1,1]){const p=elbow?[[e*.32,-.92,.62],[e*.55,-1.05,.60],[e*.80,-1.10,.62],[e*.92,-1.28,.60],[e*.98,-1.45,.56]]:[[e*.02,-.17,.26],[e*.07,-.26,.30],[e*.15,-.38,.33]],g=new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>V(...v).sub(h))),18,elbow?.016:.0045,6),o=new T.Mesh(g,m);o.castShadow=true;o.userData.live=true;o.frustumCulled=false;bone.add(o);const L=V(...p.at(-1)).sub(h);if(elbow)for(let i=0;i<4;i++){const c=new T.Mesh(new T.SphereGeometry(.05,8,6).scale(.45,.35,1.3),m);c.position.copy(L).add(V(e*.005*i,.05-i*.045,-.05));c.userData.live=true;bone.add(c)}else{const c=new T.Mesh(new T.SphereGeometry(.011,8,6),m);c.position.copy(L);c.userData.live=true;bone.add(c)}}}
