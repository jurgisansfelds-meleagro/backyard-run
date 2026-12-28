// FireBike: the brick-built flame chopper. Modelled in brick units (8 mm) measured from the photos; the skull shield print is the photo itself.
import * as T from 'three';import {mergeGeometries,mergeVertices} from './lib/BufferGeometryUtils.js';
const C={k:'#0d0d0f',dg:'#4b4f55',mg:'#74787f',lg:'#a6a8a8',red:'#b3121b',or:'#d8601c',white:'#efe9da',hole:'#040405',fire:'#f54c00',amber:'#f79400'};
export async function fireBike(base='./',tick=()=>{}){
 const print=await new T.TextureLoader().loadAsync(base+'tex/fire_shield.jpg');print.colorSpace=T.SRGBColorSpace;print.anisotropy=8;tick();
 const V=(x,y,z)=>new T.Vector3(x,y,z),E=[1,-1],{PI,sin,cos,max,min,abs,pow}=Math,X=V(1,0,0);let bin=[],fire=[];const c3=new T.Color(),cA=new T.Color(C.fire),cB=new T.Color(C.amber);
 const clean=(g,m)=>{if(g.index)g=g.toNonIndexed();if(m)g.applyMatrix4(m);for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);return g};
 const put=(c,g,m)=>{g=clean(g,m);const n=g.attributes.position.count,a=new Float32Array(n*3);c3.set(C[c]);for(let i=0;i<n;i++)c3.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));bin.push(g)};
 // see-through flame plastic, tinted orange to amber
 const glow=(g,mix,m)=>{g=clean(g,m);const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c3.copy(cA).lerp(cB,max(0,min(1,typeof mix==='function'?mix(p.getX(i),p.getY(i),p.getZ(i)):mix))).toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));fire.push(g)};
 const glowT=(a,b,r,mix)=>{const[g,m]=tubeG(a,b,r);glow(g,mix,m)};
 const along=(a,b)=>new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()),V(1,1,1));
 const tubeG=(a,b,r,r2=r,seg=22)=>{const L=a.distanceTo(b),v=min(.05,r*.3,L*.3);return[new T.LatheGeometry([[0,-L/2],[r-v,-L/2],[r,-L/2+v],[r2,L/2-v],[r2-v,L/2],[0,L/2]].map(q=>new T.Vector2(...q)),seg),along(a,b)]};
 const tube=(c,a,b,r=.3,r2=r,seg)=>put(c,...tubeG(a,b,r,r2,seg)),ball=(c,p,r)=>put(c,new T.SphereGeometry(r,18,14).translate(p.x,p.y,p.z));
 const ex=(pts,d,b=.045)=>new T.ExtrudeGeometry(new T.Shape(pts.map(q=>new T.Vector2(...q))),{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:8}).translate(0,0,-d/2+b);
 const boxG=(w,h,l,b)=>ex([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],l,b),box=(c,x,y,z,w,h,l,rx=0)=>put(c,boxG(w,h,l,min(.045,w*.3,h*.3)),new T.Matrix4().makeRotationX(rx).setPosition(x,y,z));
 // side outline [z, y] pulled across the bike
 const side=(c,pts,w,x=0)=>put(c,ex(pts,w),new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(x,0,0));
 const cross=(p,e,r=.26)=>{for(const[a,b]of[[r*2,.16],[.16,r*2]])put('hole',new T.BoxGeometry(.03,a,b).translate(p.x+e*.012,p.y,p.z))};
 const stud=(c,p,d,r=.3,l=.2)=>tube(c,p,p.clone().addScaledVector(d,l),r);
 // lumpy cast flame: a ball pushed out into swept spikes and ridges
 const blob=(ctr,rad,spikes,det,seed,mix)=>{let g=new T.IcosahedronGeometry(1,det);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);const p=g.attributes.position,q=V(),o=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).normalize();let r=1+.055*sin(q.x*9+seed+3*q.y)*cos(q.y*11-q.z*5)+.05*(1-abs(sin(q.y*8+q.z*6+seed*2+2*sin(q.x*5))));o.copy(q).multiply(rad).multiplyScalar(r);for(const[x,y,z,h,k]of spikes){const L=Math.hypot(x,y,z),d=(q.x*x+q.y*y+q.z*z)/L,f=Math.exp(-k*(1-d));o.x+=x/L*h*f;o.y+=y/L*h*f+h*.12*f*f;o.z+=z/L*h*f}p.setXYZ(i,o.x+ctr.x,o.y+ctr.y,o.z+ctr.z)}g.computeVertexNormals();glow(g,mix)};
 const F=.116,HZ=-2.67,R=1.5,front=-6.82,rear=6.74;

 // ---------- body ----------
 side('k',[[-1.1,2.62],[-1.1,3.95],[-.85,4],[.1,3.93],[.65,3.7],[1,3.3],[1.1,2.62]],2);for(const e of E)box('dg',e*.98,2.98,-.45,.12,.36,1.05);
 box('red',0,2.53,0,2.5,.2,2.35);box('k',0,1.32,0,2.3,2.2,2.3);side('k',[[1.1,1.3],[1.1,3.5],[1.3,3.45],[2.25,2.2],[2.25,1.3]],1.96);
 for(const e of E){// engine block sides, studs, spring shooters with their triggers
  side('k',[[-.95,.55],[-.95,2.4],[1.05,2.4],[1.05,.95],[.8,.5],[.35,.2],[-.95,.2]],.62,e*1.42);stud('k',V(e*1.72,1.5,.5),V(e,0,0),.31);stud('k',V(e*1.72,.5,-.5),V(e,0,0),.31);
  const x=e*1.98;box('k',x,1.02,-1.62,.94,.34,2.75);for(const q of[-.3,.3])box('k',x+q,1.72,-1.62,.34,.42,2.75);box('k',x-e*.38,1.4,-1.62,.18,.5,2.75);box('k',x+e*.38,1.4,-2.8,.18,.5,.4);box('k',x+e*.38,1.4,-.75,.18,.5,1);box('hole',x,1.4,-1.5,.6,.5,2.3);glow(boxG(.42,.36,1.1),.5,new T.Matrix4().setPosition(x+e*.06,1.4,-2.2));
  box('mg',e*2.5,1.42,-1.1,.16,.34,1);box('mg',e*2.62,1.25,-.72,.26,.6,.4,.25);
  // chassis rails, orange plate, hinged exhaust holding the flame
  box('dg',e*1.08,1.22,4,.3,.42,6.1);box('or',e*1.2,1.36,2.75,.14,.3,1);box('dg',e*1.35,1.2,1.4,.5,.6,.8);
  tube('lg',V(e*1.3,.72,1.75),V(e*1.8,.72,1.75),.4);box('lg',e*1.55,.74,2.65,.5,.72,1.75);tube('hole',V(e*1.79,.74,2.75),V(e*1.815,.74,2.75),.12,.12,12);for(const q of[-.12,.12])box('hole',e*1.8,.74+q,1.95,.02,.12,.45);
  // legs and feet
  side('k',[[2.12,1.75],[2.12,3.3],[2.35,3.62],[3.2,3.62],[3.35,3.3],[3.35,1.75]],.94,e*.5);box('k',e*.5,1.92,2.05,.94,.4,.6);tube('k',V(e*.98,3.08,2.75),V(e*1.02,3.08,2.75),.56);
  // arms
  const sh=V(e*.92,5.3,2.95),el=V(e*1.3,4.62,2.7),ha=V(e*1.17,4.8,1.75);ball('k',sh,.37);tube('k',sh,el,.36,.34);ball('k',el,.34);tube('k',el,ha,.34,.29);
  blob(V(e*1.18,5.05,1.25),V(.44,.46,.72),[[0,.5,1,.6,26],[e*.2,.95,.35,.22,30],[-e*.3,.8,.7,.25,30],[0,-.8,.1,.22,9],[e*.6,.3,.9,.28,30],[-e*.5,.1,1,.25,30]],13,e+2,(x,y)=>.62-.35*(y-4.9));
  for(const[r,z0,z1]of[[.33,.42,.62],[.27,.2,.42]])glowT(V(e*1.18,4.98,z1),V(e*1.18,4.98,z0),r,.8)}
 tube('mg',V(-1.2,R,rear),V(1.2,R,rear),.28);for(const e of E)tube('mg',V(e*.95,R,rear),V(e*1.28,R,rear),.46);
 // steering head and linkage
 tube('red',V(0,4.05,-2.5),V(0,2.75,-1.75),.44);tube('red',V(0,3.98,-2.46),V(0,3.75,-2.33),.52);tube('mg',V(-.75,2.3,-1.65),V(.75,2.3,-1.65),.42);for(const e of E){cross(V(e*.76,2.3,-1.65),e,.22);tube('k',V(e*.55,3.2,-1.5),V(e*.55,4.15,-1.05),.21);ball('k',V(e*.55,3.2,-1.5),.33);ball('k',V(e*.55,4.15,-1.05),.3)}
 tube('dg',V(-.95,3.2,-1.5),V(.95,3.2,-1.5),.2);tube('k',V(-.6,4.15,-1.05),V(.6,4.15,-1.05),.24);tube('k',V(0,4.15,-1.05),V(0,4.42,.1),.27);ball('k',V(0,4.42,.1),.36);
 // handlebar
 tube('lg',V(-.5,4.42,.1),V(.5,4.42,.1),.39);box('lg',0,4.56,.55,1,.24,.95,.12);for(const e of E){tube('lg',V(e*.4,4.45,.85),V(e*1.02,4.28,.95),.22);tube('lg',V(e*1.02,4.28,.95),V(e*1.38,3.86,1.12),.22);ball('lg',V(e*1.02,4.28,.95),.22);ball('lg',V(e*1.38,3.86,1.12),.22)}
 // seat stack and swept tail
 box('k',0,2.2,3.92,1.96,2,1.1);box('k',0,3.14,5.38,2,.3,4);box('k',0,3.47,5.38,2,.32,4);
 for(const e of E){tube('k',V(e*.5,3.62,3.92),V(e*.5,4.28,3.92),.46,.46,28);stud('k',V(e*.5,4.28,3.92),V(0,1,0),.3)}
 {const g=new T.BoxGeometry(1.98,1,3,14,1,20).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=p.getZ(i)/3+.5,u=p.getY(i)>0,dip=(1-pow(abs(x)/.99,2.4))*.42*pow(sin(PI*min(1,t*.86+.08)),1.2);p.setXYZ(i,x,u?4.2+.12*t+.62*t*t*t-dip*.62:3.63,4.42+t*(u?3.28:2.85))}g.computeVertexNormals();put('k',g)}
 // rider
 {const g=new T.BoxGeometry(1,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)>0;p.setXYZ(i,p.getX(i)*(u?1.46:1.98),u?5.84:3.66,2.8+p.getZ(i)*(u?.86:1))}g.computeVertexNormals();put('k',g)}
 tube('white',V(0,5.8,2.8),V(0,6.1,2.8),.4);put('white',new T.LatheGeometry([[0,0],[.5,0],[.59,.05],[.63,.14],[.63,.93],[.58,1.03],[.46,1.07],[0,1.07]].map(q=>new T.Vector2(...q)),40).translate(0,6.03,2.8));
 blob(V(0,6.86,3.32),V(.93,.88,.92),[[0,.9,-.6,.2,22],[0,.8,1,.8,34],[.45,.75,.9,.5,40],[-.45,.75,.9,.5,40],[0,.25,1,.55,38],[.5,.1,1,.42,42],[-.5,.1,1,.42,42],[.65,.8,.35,.28,40],[-.65,.8,.35,.28,40],[0,1,.1,.24,36],[.3,1,-.35,.16,40],[-.3,1,-.35,.16,40],[.95,-.45,.4,.14,20],[-.95,-.45,.4,.14,20],[.35,-.35,1,.3,38],[-.35,-.35,1,.3,38],[0,-.6,1,.2,24]],23,1.3,(x,y,z)=>.22+.32*(z-3.6)+.25*(y-7.4));
 // side flames, traced from the side photo
 {const L=[[3.55,1.12],[4.3,1.28],[5.05,1.72],[6,1.82],[6.85,1.86],[6.4,1.58],[5.95,1.36],[6.7,1.44],[7.8,1.76],[8.5,1.72],[9.4,1.46],[10.1,1.72],[10.02,1.42],[9.4,1.22],[8.4,1.3],[8.25,1.16],[9,.86],[9.9,1.26],[10.9,1.32],[11.55,.98],[10.9,1.04],[10.1,.78],[9.2,.5],[8.3,.54],[7.85,.48],[7.95,.18],[7.3,.26],[6.5,.4],[5.95,.46],[6.2,.16],[5.7,.03],[5.2,.26],[4.6,.2],[4.1,.32],[3.55,.5]].map(([z,y])=>[z,.12+y*1.02]);
  const sp=pts=>new T.CatmullRomCurve3(pts.map(([z,y])=>V(z,y,0)),true,'catmullrom',.42).getPoints(170).slice(0,-1).map(q=>[q.x,q.y]),mid=pts=>pts.map(([z,y])=>[3.95+(z-3.95)*.8,.9+(y-.9)*.62+.02]);
  for(const e of E)for(const[pts,d,o]of[[L,.2,0],[mid(L),.32,0]]){const g=ex(sp(pts),d,.06);g.applyMatrix4(new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)));const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),f=max(0,z-5);p.setX(i,p.getX(i)+e*(1.55+.0045*f*f+.05*sin(z*1.1)))}g.computeVertexNormals();glow(g,(x,y,z)=>(z-7.7)/1.1)}
  for(const e of E)glowT(V(e*1.55,.88,3.3),V(e*1.55,.88,4.1),.27,.05)}

 // ---------- assemble ----------
 const car=new T.Group(),body=new T.Group(),wheels=[];car.add(body);const fit=g=>(g.scale(F,F,F),g),uni={value:.2};
 const plastic=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,specularIntensity:.4,clearcoat:.2,clearcoatRoughness:.1,side:T.DoubleSide}),rubber=new T.MeshStandardMaterial({color:'#1d1d1e',roughness:.8});
 const flame=new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,roughness:.16,specularIntensity:.5,clearcoat:.45,clearcoatRoughness:.04,side:T.DoubleSide});
 flame.onBeforeCompile=s=>{s.uniforms.glow=uni;s.fragmentShader='uniform float glow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n float edge=clamp(1.-abs(dot(normal,normalize(vViewPosition))),.001,1.);diffuseColor.a=mix(.7,.97,pow(edge,1.2));diffuseColor.rgb*=mix(1.,.55,edge*edge);totalEmissiveRadiance+=vColor.rgb*glow*(1.25-.7*edge);')};
 const add=(g,m,p,sh=true)=>{const o=new T.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o};
 const flush=(p,off=V(0,0,0))=>{add(fit(mergeGeometries(bin).translate(off.x,off.y,off.z)),plastic,p);if(fire.length)add(fit(mergeGeometries(fire).translate(off.x,off.y,off.z)),flame,p).renderOrder=4;bin=[];fire=[]};flush(body);
 // printed parts, drawn crisp
 const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineCap=x.lineJoin='round';f(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const lick=(x,pts,fill,line,w)=>{x.beginPath();const n=pts.length;for(let i=0;i<n;i++){const[a,b]=pts[i],[c,d]=pts[(i+1)%n];i?x.quadraticCurveTo(a,b,(a+c)/2,(b+d)/2):x.moveTo((a+c)/2,(b+d)/2)}x.quadraticCurveTo(...pts[0],(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);if(fill){x.fillStyle=fill;x.fill()}if(line){x.strokeStyle=line;x.lineWidth=w;x.stroke()}};
 const face=cv(1024,448,x=>{x.fillStyle=C.white;x.fillRect(0,0,1024,448);const M=(f)=>{for(const e of E){x.save();x.translate(512,0);x.scale(e,1);f();x.restore()}};
  M(()=>{for(const[pts,c]of[[[[150,60],[205,110],[190,160],[270,150],[235,215],[300,235],[240,290],[285,345],[205,350],[180,425],[110,400],[70,440],[60,330],[150,280],[165,190],[120,120]],'#e8a044'],[[[150,120],[180,165],[172,215],[232,205],[200,250],[238,280],[195,300],[215,340],[165,345],[140,400],[95,385],[90,330],[150,290],[160,210]],'#f4d58a']])lick(x,pts,c,'#c9671d',7);
   // brow, eye, cheek
   lick(x,[[14,150],[70,140],[165,88],[180,110],[160,190],[95,232],[30,200]],'#17120f');lick(x,[[38,172],[90,166],[158,122],[150,178],[95,212],[48,196]],'#f0b04a');lick(x,[[70,182],[112,172],[142,152],[132,182],[98,200]],'#ffe9a8');
   x.strokeStyle='#17120f';x.lineWidth=9;x.beginPath();x.moveTo(20,92);x.quadraticCurveTo(80,118,150,52);x.stroke();x.lineWidth=5;x.strokeStyle='#9c9488';x.beginPath();x.moveTo(10,60);x.quadraticCurveTo(70,86,120,30);x.stroke();
   lick(x,[[4,228],[20,232],[26,272],[8,262]],'#17120f');
   x.strokeStyle='#17120f';x.lineWidth=11;x.beginPath();x.moveTo(0,338);x.quadraticCurveTo(90,345,168,282);x.stroke();x.lineWidth=7;x.beginPath();x.moveTo(168,282);x.lineTo(186,262);x.moveTo(168,282);x.lineTo(190,296);x.stroke();for(const[a,b,h]of[[18,336,20],[52,334,24],[88,326,24],[122,311,20]]){x.beginPath();x.moveTo(a,b-h);x.lineTo(a+2,b+h);x.stroke()}
   x.lineWidth=6;x.beginPath();x.moveTo(0,390);x.quadraticCurveTo(60,392,100,362);x.stroke()})});
 const chest=cv(512,512,x=>{x.fillStyle=C.k;x.fillRect(0,0,512,512);const a='#d9bd84',b='#b97a35';for(const p of[[[130,40],[250,70],[390,38],[372,100],[400,140],[330,130],[300,190],[262,140],[226,176],[205,128],[150,140],[165,92]],[[120,190],[165,215],[160,255],[215,240],[240,290],[190,300],[205,345],[150,330],[120,280],[135,240]],[[330,240],[395,225],[385,275],[420,300],[372,320],[350,375],[322,330],[285,340],[300,290]],[[215,350],[262,330],[300,372],[275,420],[232,405],[190,430],[185,385]],[[365,390],[410,372],[405,430],[372,455],[345,420]]])lick(x,p,a,b,8);x.strokeStyle='#e08638';x.lineWidth=10;for(let i=0;i<9;i++){const u=130+i*32,v=190+i*24;x.beginPath();x.moveTo(u,v);x.lineTo(u+20,v+14);x.stroke()}x.strokeStyle='#55585e';x.lineWidth=4;x.strokeRect(120,462,270,34);for(let i=0;i<6;i++)x.strokeRect(134+i*42,470,28,18)});
 const back=cv(512,512,x=>{x.fillStyle=C.k;x.fillRect(0,0,512,512);x.strokeStyle='#7d8086';x.lineWidth=4;x.save();x.beginPath();x.moveTo(110,10);x.quadraticCurveTo(256,190,402,10);x.lineTo(402,0);x.lineTo(110,0);x.closePath();x.moveTo(90,60);x.quadraticCurveTo(256,235,422,60);x.lineTo(402,0);x.lineTo(110,0);x.clip();for(let i=-14;i<30;i++){x.beginPath();x.moveTo(i*26,0);x.lineTo(i*26+230,230);x.moveTo(i*26,0);x.lineTo(i*26-230,230);x.stroke()}x.restore();x.lineWidth=6;x.beginPath();x.moveTo(90,60);x.quadraticCurveTo(256,235,422,60);x.stroke();x.setLineDash([14,12]);x.lineWidth=4;for(const u of[130,382]){x.beginPath();x.moveTo(u,150);x.lineTo(u-(256-u)*.1,440);x.stroke()}x.setLineDash([]);x.strokeRect(170,330,190,58);x.strokeRect(310,340,36,36);x.beginPath();x.moveTo(60,430);x.lineTo(452,430);x.moveTo(60,470);x.lineTo(452,470);x.stroke();
  // orange chain across the back
  x.strokeStyle='#e07f33';x.lineWidth=13;for(let i=0;i<13;i++){const t=i/12,u=420-350*t,v=50+400*Math.pow(t,1.25);x.beginPath();x.moveTo(u,v);x.lineTo(u-24,v+22);x.moveTo(u+20,v+12);x.lineTo(u-4,v+36);x.stroke()}});
 const pm=(map,o={})=>new T.MeshPhysicalMaterial({map,roughness:.34,specularIntensity:.55,clearcoat:.22,clearcoatRoughness:.1,...o}),mF=pm(face),mC=pm(chest),mB=pm(back),mS=pm(print,{roughness:.16,clearcoat:1,emissive:'#fff',emissiveMap:print,emissiveIntensity:.12});
 add(fit(new T.CylinderGeometry(.637,.637,.86,48,1,true,PI-1.55,3.1).translate(0,6.56,2.8)),mF,body,false);
 const plate=(m,z0,z1,dir)=>{const y0=3.72,y1=5.8,w0=.95,w1=.7,P=[-dir*w0,y0,z0,dir*w0,y0,z0,-dir*w1,y1,z1,dir*w1,y1,z1],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.13,1,.87,1],2));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();add(fit(g),m,body,false)};plate(mC,2.284,2.356,-1);plate(mB,3.316,3.244,1);

 // ---------- fork: turns with the front wheel ----------
 const D=V(0,2.1,4.15).normalize(),at=(e,t)=>V(e*1.03,R,front).addScaledVector(D,t);
 for(const e of E){const hub=V(e*1.03,R,front),top=at(e,4.65);tube('mg',V(e*.66,R,front),V(e*1.5,R,front),.47);cross(V(e*1.5,R,front),e);tube('mg',at(e,.25),at(e,1.15),.4);tube('mg',at(e,1.15),at(e,1.35),.52);
  for(const r of[0,PI/2])put('k',new T.BoxGeometry(.52,2.2,.19).rotateY(r),along(at(e,1.3),at(e,3.4)));tube('k',at(e,1.3),at(e,3.4),.19);tube('mg',at(e,3.3),at(e,3.5),.52);tube('mg',at(e,3.5),at(e,4.4),.4);tube('mg',V(e*.62,top.y,top.z),V(e*1.52,top.y,top.z),.52);cross(V(e*1.52,top.y,top.z),e,.3);
  tube('k',V(e*.5,4.75,-2.55),V(e*.86,4.75,-2.55),.39);tube('k',V(e*.68,4.75,-2.55),V(e*.68,4.5,-1.95),.2);tube('k',V(e*.68,4.5,-1.95),V(e*.55,3.95,-1.75),.2);ball('k',V(e*.68,4.5,-1.95),.24)}
 tube('dg',V(-1,R+2.12,HZ),V(1,R+2.12,HZ),.26);tube('mg',V(-1.05,4.75,-2.55),V(1.05,4.75,-2.55),.27);tube('mg',V(-.45,4.75,-2.55),V(.45,4.75,-2.55),.4);tube('mg',V(-.9,R,front),V(.9,R,front),.24);
 const up=V(0,.525,.851),nr=V(0,.851,-.525),SM=(a,b,h)=>new T.Matrix4().makeBasis(V(-1,0,0),up,nr).setPosition(V(-a,4.5,-4.54).addScaledVector(up,b).addScaledVector(nr,h)),pent=[[-1,1.5],[-1,-.86],[0,-1.5],[1,-.86],[1,1.5]];
 put('dg',boxG(1.9,1.7,.4),SM(0,.55,-.55));tube('dg',V(0,4.5,-3.6),V(0,4.7,-2.6),.3);glow(ex([...pent].reverse(),.3,.05),.18,SM(0,0,0));for(const e of E){glow(boxG(.5,.4,.36),.3,SM(e*.78,-1.02,-.02));put('or',boxG(.34,.3,.34),SM(e*.8,-.35,-.42));glow(boxG(.3,1.1,.3),.1,SM(e*.86,.4,-.3))}glow(new T.IcosahedronGeometry(.27,1),.4,SM(0,-1.5,-.05));
 const piv=(z,isF,g)=>{const p=new T.Group(),w=new T.Group();p.position.set(0,R*F,z*F);p.add(w);p.userData={w,front:isF,r:R*F};car.add(p);wheels.push(p);return[p,w]};
 const[pf,wf]=piv(HZ,true),[,wr]=piv(rear,false);wf.position.z=(front-HZ)*F;const fork=new T.Group();pf.add(fork);flush(fork,V(0,-R,-HZ));
 {const g=new T.ShapeGeometry(new T.Shape(pent.map(q=>new T.Vector2(...q)).reverse())),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/2+.5,p.getY(i)/3+.5);g.applyMatrix4(SM(0,0,.162));add(fit(g.translate(0,-R,-HZ)),mS,fork,false)}

 // ---------- wheels ----------
 const lathe=(pts,seg=56)=>new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),seg);
 for(const[w,W,isF]of[[wf,.94,true],[wr,1.72,false]]){const h=W/2,q=[],rot=new T.Matrix4().makeRotationZ(-PI/2);
  put('lg',lathe([[1.0,-h*.86],[1.12,-h*.9],[1.16,-h*.8],[1.02,-h*.3],[1.02,h*.3],[1.16,h*.8],[1.12,h*.9],[1.0,h*.86],[.95,h*.5],[.95,-h*.5],[1.0,-h*.86]]),rot);
  tube('mg',V(-h*.82,0,0),V(h*.82,0,0),.3);for(const e of E)for(let i=0;i<5;i++)for(const o of[-.13,.13])put('lg',new T.BoxGeometry(.13,.8,.1).translate(e*h*.52,.64,o),new T.Matrix4().makeRotationX(i/5*2*PI+(e>0?0:PI/5)));
  add(fit(mergeGeometries(bin)),plastic,w);bin=[];
  q.push(clean(lathe([[1.06,-h*.84],[1.18,-h],[1.32,-h],[1.4,-h*.86],[1.42,-h*.5],[1.42,h*.5],[1.4,h*.86],[1.32,h],[1.18,h],[1.06,h*.84]]),rot));
  const lug=(x,a,l,wd,ht)=>q.push(clean(new T.BoxGeometry(l,ht,wd).translate(x,1.5-ht/2,0),new T.Matrix4().makeRotationX(a)));
  if(isF)for(let i=0;i<20;i++)for(const e of E){lug(e*h*.5,(i+(e>0?0:.5))/20*2*PI,h*1.02,.27,.2)}
  else for(let i=0;i<22;i++){const a=i/22*2*PI;lug(-h*.68,a,h*.6,.36,.12);lug(0,a+PI/22,h*.7,.36,.12);lug(h*.68,a,h*.6,.36,.12)}
  add(fit(mergeGeometries(q)),rubber,w)}
 return{car,body,wheels,glow:uni,mats:[plastic,flame,rubber,mF,mC,mB,mS]}}
