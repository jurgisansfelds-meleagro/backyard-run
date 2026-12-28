// The brick-built unicorn monster truck. Every part is modelled in brick units (8 mm) measured from the photos; stickers come from the photos.
import * as T from 'three';import {mergeGeometries} from './lib/BufferGeometryUtils.js';
const C={k:'#101012',dg:'#4c4f55',lg:'#9a9ca2',pink:'#e48fbb',white:'#f0ece4',blue:'#0b48b4',sky:'#1686d2',pur:'#3f1f78',mag:'#a10f6d',or:'#f68f12',red:'#c22a26',yel:'#f0c20c',hole:'#050506'};
export async function sparkleTruck(base='./',tick=()=>{}){
 const tex=await new T.TextureLoader().loadAsync(base+'tex/sparkle.jpg');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tick();
 const V=(x,y,z)=>new T.Vector3(x,y,z),P=(X,Y,x=0)=>V(x,3.5+(1018-Y)/66,(X-960)/66); // close-up side photo -> bricks
 let bin=[],stick=[];const c3=new T.Color();
 const put=(c,g,m)=>{if(g.index)g=g.toNonIndexed();if(m)g.applyMatrix4(m);const n=g.attributes.position.count,a=new Float32Array(n*3);c3.set(C[c]);for(let i=0;i<n;i++)c3.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');bin.push(g)};
 const frame=(p,d,h)=>{d=d.clone().normalize();h=h.clone().addScaledVector(d,-h.dot(d)).normalize();return new T.Matrix4().makeBasis(d,V().crossVectors(h,d),h).setPosition(p)};
 const beamG={},ex=(s,t,b=.05)=>new T.ExtrudeGeometry(s,{depth:t-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:9}).translate(0,0,-t/2+b);
 const beam=(c,n,p,d,h,holes=true,t=.98)=>{const key=[n,holes,t].join();if(!beamG[key]){const r=.49,a=(n-1)/2,s=new T.Shape();s.absarc(a,0,r,-Math.PI/2,Math.PI/2);s.absarc(-a,0,r,Math.PI/2,Math.PI*1.5);if(holes)for(let i=0;i<n;i++)s.holes.push(new T.Path().absarc(i-a,0,.26,0,Math.PI*2,true));beamG[key]=ex(s,t)}put(c,beamG[key].clone(),frame(p,d,h))};
 const tube=(c,a,b,r=.5,r2=r,seg=18)=>{const d=b.clone().sub(a),g=new T.CylinderGeometry(r2,r,d.length(),seg);put(c,g,new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)))};
 const box=(c,x,y,z,w,h,l,rx=0)=>{const b=.06,s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);put(c,ex(s,l,b),new T.Matrix4().makeRotationX(rx).setPosition(x,y,z))};
 const pin=(p,ax,c='blue',l=1.05)=>{const d=ax.clone().multiplyScalar(l/2);tube(c,p.clone().sub(d),p.clone().add(d),.3);d.multiplyScalar(1.02);tube('hole',p.clone().sub(d),p.clone().add(d),.13,.13,8)};
 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),E=[1,-1];
 // frame
 for(const e of E){beam('k',11,V(e*2.5,6.8,-.5),Z,X);beam('k',7,V(e*1.5,6.8,-8),Z,X);beam('k',5,V(e*.5,6.8,-7),Z,X);
  pin(V(e*2.5,6.8,2.5),X);pin(V(e*2.5,6.8,-1.5),X,'red');pin(V(e*2.5,6.8,-4.5),X);
  box('k',e*2.2,6.4,-6.6,1,1.5,2.6);tube('k',V(e*.6,7.1,-10.6),V(e*2.6,7.1,-10.6),.5);pin(V(e*2.12,7.1,-10.6),X);
  beam('k',2,V(e*2.9,6.2,-11.1),V(0,-1,-.55),X,false);pin(V(e*2.9,6.65,-10.85),X);tube('red',V(e*2.9,6.2,-11.55),V(e*2.9,6.3,-11.62),.2);
  box('k',e*2.5,8.4,-4.3,1,2.6,1);beam('k',2,V(e*2.95,7.9,0),Z,X);pin(V(e*2.95,7.9,.5),X);pin(V(e*2.95,7.9,-.5),X);
  tube('lg',V(e*1.9,8,-4),V(e*1.9,8,0),.3);tube('lg',V(e*1.2,7.5,-3),V(e*1.2,7.5,3),.3);
  // exhaust and its bracket
  const cu=new T.CatmullRomCurve3([P(1160,700,e*3.7),P(1115,703,e*3.7),P(1074,730,e*3.7),P(1062,785,e*3.7),P(1062,850,e*3.7),P(1062,922,e*3.7)]);put('dg',new T.TubeGeometry(cu,28,.5,16));tube('hole',P(1160,700,e*3.7),P(1161,700,e*3.7),.38);tube('hole',P(1062,921,e*3.7),P(1062,923,e*3.7),.38);
  beam('dg',3,V(e*3.55,6.1,.4),Z,X,false);pin(V(e*3.55,6.1,-.5),X);pin(V(e*3.55,6.1,.5),X);
  // rear end
  beam('k',7,V(e*3,10.4,7.1),Z,X);beam('k',3,V(e*3,9.4,10.1),Y,X);pin(V(e*3,8.4,10.1),X);pin(V(e*3,7.5,9.4),X);beam('k',2,V(e*3,7.95,9.75),V(0,1,.7),X,false);
  beam('k',6,V(e*2.5,5.6,5.6),V(0,-1,1.05),X);tube('yel',V(e*2.5,7.3,3.9),V(e*3.02,7.3,3.9),.2,.2,4);
  // axles
  for(const z of[-7.6,7.6]){tube('k',V(0,3.5,z),V(e*3.6,3.5,z),.3);tube('red',V(e*2.75,3.5,z),V(e*3.5,3.5,z),.38);tube('lg',V(e*1.8,3.5,z),V(e*2.75,3.5,z),.42);box('k',e*.9,3.9,z,1.7,1.7,1.5)}
  box('k',e*1.2,5.4,-7.6,.9,2.2,1);
  // cab sides, pillars, joints
  tube('dg',V(e*3.05,10.95,-4),V(e*3.05,10.95,-1.2),.5);tube('dg',V(e*3.05,10.3,-4.1),V(e*3.05,11.5,-4.1),.52);pin(V(e*3.05,11.02,-4.1),Y);
  box('dg',e*2.4,12.1,-1.9,.5,2.2,1.3);tube('lg',V(e*2.6,9.6,-5.9),V(e*3.7,9.6,-5.9),.5);tube('hole',V(e*3.7,9.6,-5.9),V(e*3.71,9.6,-5.9),.32,.32,8);
  tube('pink',P(655,452,e*2.9),P(745,335,e*2.9),.5);tube('blue',P(653,455,e*2.9),P(655,452,e*2.9),.36);tube('pink',P(745,335,e*2.35),P(745,335,e*3.45),.56);pin(P(745,335,e*2.9),X,'dg',1.13);
  tube('pink',P(745,335,e*2.9),P(858,316,e*2.9),.48);tube('lg',P(890,316,e*2.2),P(890,316,e*3.5),.52);tube('hole',P(890,316,e*3.5),P(890,316,e*3.51),.34);tube('lg',P(890,316,e*3.49),P(890,316,e*3.52),.16,.16,4);
  tube('blue',P(915,308,e*2.6),P(1035,296,e*2.6),.48);tube('blue',P(1035,296,e*1.5),P(1035,296,e*3.15),.54);tube('hole',P(1035,296,e*3.15),P(1035,296,e*3.16),.32);
  // sloping blue roof
  beam('blue',8,V(e*1,13.45,4.95),V(0,-.262,1),X);for(const t of[-.5,-2.5])pin(V(e*1,13.45+.253*t*-1,4.95+t*.967),X);
 }
 beam('blue',8,V(0,13.45,4.95),V(0,-.262,1),X,false);box('blue',0,11.7,8.5,2.96,1.7,.9);box('red',0,10.95,8.5,3,.12,1);
 beam('k',13,V(0,5.35,-11.75),X,Y);box('k',0,10.6,-1,4.3,4,5);for(const z of[-3.2,-2.2])beam('k',5,V(0,12.2,z),X,Z);beam('k',5,V(0,9.6,-4.6),X,Z);
 for(let i=-2;i<=2;i++)box('k',i,10.4,9.7,.97,.95,1.9);beam('dg',7,V(0,9.7,11.25),X,Z);for(const x of[-1,0,1])box(x?'k':'dg',x,7.6,10.4,.95,3.4,.7);for(const x of[-.62,.62])box('lg',x,8.3,11.05,.32,2.1,.5);box('dg',0,4.6,8.6,2.4,.8,1.8);
 tube('lg',V(0,10.9,10),V(0,11.5,10),.48);tube('hole',V(0,11.5,10),V(0,11.51,10),.3);
 {const s=new T.Shape([[1225,575],[1505,575],[1505,715],[1440,785],[1330,785],[1240,715]].map(([a,b])=>{const p=P(a,b);return new T.Vector2(p.z,p.y)}));put('dg',ex(s,3.6,.12),new T.Matrix4().makeBasis(Z,Y,V(-1,0,0)));}
 // roof planks, visor
 for(const x of[-1,0,1]){box(x?'pink':'dg',x,14.55,-2.3,.96,.7,2.8);box('blue',x,14.5,.15,.96,.8,1.9)}
 {const pr=[[-5.5,13.75],[-5.25,14.15],[-4.7,14.6],[-4,14.95],[-3.4,15],[-3.4,14.5],[-4.4,14.05],[-5.2,13.65]],n=28,ps=[],ix=[];for(let i=0;i<=n;i++){const x=(i/n*2-1)*3.15,f=1-.8*Math.pow(Math.abs(x)/3.15,3.2),d=.22*Math.pow(Math.abs(x)/3.15,2);for(const[z,y]of pr)ps.push(x,14.1+(y-14.1)*f-d,-4.1+(z+4.1)*f+.35*d)}
  const m=pr.length;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;ix.push(a,b,a+m,b,b+m,a+m)}for(let j=1;j<m-1;j++)ix.push(0,j+1,j,n*m,n*m+j,n*m+j+1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(ps.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();put('pink',g)}
 // ears and horn
 for(const e of E){const s=new T.Shape([[-.6,0],[-.6,2.75],[-.15,3.2],[.35,2.3],[1.05,.4],[.95,0]].map(([a,b])=>new T.Vector2(a*e,b)));put('mag',ex(s,.32,.06),new T.Matrix4().makeRotationX(-.07).setPosition(e*1.95,14.85,-2.75));tube('mag',V(e*1.7,14.7,-2.25),V(e*1.7,15.7,-2.25),.46);tube('mag',V(e*1.25,16.3,-2.3),V(e*2.15,16.3,-2.3),.48);tube('hole',V(e*1.24,16.3,-2.3),V(e*2.16,16.3,-2.3),.25)}
 tube('lg',V(0,14.8,-2.3),V(0,16.1,-3),.46);tube('lg',V(0,15.1,-2.2),V(0,16.2,-1.6),.42);tube('red',V(0,16.1,-3),V(0,16.2,-3.06),.5);tube('or',V(0,16.2,-3.06),V(0,16.45,-3.2),.56);tube('or',V(0,16.45,-3.2),V(0,17.6,-3.86),.54,.35);tube('red',V(0,17.6,-3.86),V(0,17.61,-3.865),.2);
 // mane curls
 const curl=(c,pts,xa,xb,r0,r1)=>{const v=pts.map(([a,b],i)=>P(a,b,xa+(xb-xa)*i/(pts.length-1))),cv=new T.CatmullRomCurve3(v),n=56,m=12,g=new T.TubeGeometry(cv,n,1,m),p=g.attributes.position,q=V(),o=V();for(let i=0;i<=n;i++){cv.getPointAt(i/n,o);const t=i/n,r=(r0+(r1-r0)*t);for(let j=0;j<=m;j++){const k=i*(m+1)+j;q.fromBufferAttribute(p,k).sub(o).multiplyScalar(r).add(o);p.setXYZ(k,q.x,q.y,q.z)}}put(c,g);const l=v[v.length-1];put(c,new T.SphereGeometry(r1*1.25,10,8).translate(l.x,l.y,l.z))};
 curl('pur',[[1103,250],[1112,205],[1145,172],[1185,170],[1218,200],[1242,245],[1270,288],[1306,304],[1338,285],[1343,252],[1318,232],[1296,248]],1,-1.3,.33,.17);curl('pur',[[1200,184],[1236,214],[1230,240],[1200,246],[1180,228],[1192,210]],.35,-.1,.2,.13);tube('pur',P(1140,176,.8),P(1170,130,.75),.26,.03);tube('dg',P(1103,262,1),P(1104,246,1),.42);
 for(const e of E){curl('sky',[[1382,350],[1396,304],[1436,276],[1486,284],[1526,330],[1562,386],[1604,416],[1646,400],[1657,364],[1632,342],[1606,356]],e*1,e*2.05,.33,.17);curl('sky',[[1500,296],[1520,330],[1505,362],[1470,362],[1455,336],[1476,324]],e*1.35,e*1.5,.2,.13);tube('sky',P(1420,284,e*1.1),P(1428,240,e*1.12),.25,.03);tube('dg',P(1378,362,e*1),P(1382,346,e*1),.42);tube('blue',P(1470,390,e*.95),P(1478,318,e*.95),.24,.24,8)}
 // ---- stickered panels: outlines in photo pixels, so the paint lands exactly where it was
 const K=1536/915,S=1536,N=(x,y)=>[(x-1391)/56.7,3.5+(1003-y)/56.7],at=(L,x)=>{for(let i=1;i<L.length;i++)if(x<=L[i][0]){const[a,b]=[L[i-1],L[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]||1)}return L[L.length-1][1]};
 const panel=(top,bot,xf,e)=>{const n=44,m=12,ps=[],uv=[],ix=[],x0=top[0][0],x1=top[top.length-1][0],oy=e<0?0:529,rows=m+1;
  const vert=(i,j,inn)=>{const px=x0+(x1-x0)*i/n,a=at(top,px),b=at(bot,px),py=a+(b-a)*j/m,[z,y]=N(px,py),ed=Math.min(px-x0,x1-px,py-a,b-py)/7,rd=.16*Math.pow(1-Math.min(1,Math.max(0,ed)),2);ps.push(e*(xf(y,z)-(inn?.42:rd)),y,z);uv.push((px-1085)*K/S,1-((py-405)*K+oy)/S)};
  for(const inn of[0,1])for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)vert(i,j,inn);const q=(a,b,c,d)=>e<0?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d),O=(n+1)*rows;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*rows+j;q(a,a+1,a+rows,a+rows+1);q(O+a+1,O+a,O+a+rows+1,O+a+rows)}
  for(let i=0;i<n;i++){const a=i*rows,b=a+m;q(O+a,a,O+a+rows,a+rows);q(b,O+b,b+rows,O+b+rows)}for(let j=0;j<m;j++){q(j,O+j,j+1,O+j+1);const a=n*rows+j;q(O+a,a,O+a+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();stick.push(g.toNonIndexed())};
 for(const e of E){panel([[1311,414],[1400,420],[1500,433],[1948,481],[1991,545]],[[1311,605],[1525,597],[1964,570],[1991,547]],(y,z)=>3.75-.05*Math.max(0,y-10.8)**2,e);
  panel([[1318,613],[1450,607],[1570,603],[1606,627]],[[1318,713],[1480,698],[1575,676],[1606,630]],y=>3.8-.05*Math.max(0,10-y)**2,e);
  panel([[1262,615],[1316,613]],[[1262,713],[1316,714]],y=>3.75-.05*Math.max(0,10-y)**2,e);panel([[1095,664],[1110,632],[1142,629],[1200,617],[1259,616]],[[1095,666],[1113,686],[1259,713]],y=>3.75-.05*Math.max(0,10-y)**2,e)}
 // bonnet
 const hood=new T.Matrix4().makeRotationX(.5).setPosition(0,10.55,-9.05),flat=(pts,tilt)=>{const s=new T.Shape(pts.map(([x,y])=>new T.Vector2((1257-x)/61,(826-y)/256*5.4))),g=ex(s,.5,.07),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(1257-p.getX(i)*61-1030)*K/S,1-((826-p.getY(i)/5.4*256-550)*K+1058)/S);
  // photo plane: x across, y up the slope, z out of the surface
  g.applyMatrix4(new T.Matrix4().makeBasis(V(-1,0,0),Z,Y));g.applyMatrix4(new T.Matrix4().makeScale(-1,1,1));const q=g.attributes.position,nn=g.attributes.normal;for(let i=0;i<q.count;i+=3)for(const A of[q,nn,u]){const a=[],k=A.itemSize;for(let c=0;c<k;c++){a[c]=A.array[(i+1)*k+c];A.array[(i+1)*k+c]=A.array[(i+2)*k+c];A.array[(i+2)*k+c]=a[c]}}
  if(tilt){const c=Math.sign(tilt)*1.65;g.translate(-c,0,0);g.applyMatrix4(new T.Matrix4().makeRotationZ(-tilt));g.translate(c,0,0)}g.applyMatrix4(new T.Matrix4().makeRotationX(-.5).setPosition(0,10.6,-9.1));stick.push(g)};
 flat([[1148,825],[1220,825],[1228,574],[1165,576]],0);flat([[1291,825],[1361,822],[1356,571],[1295,573]],0);
 flat([[1046,592],[1057,576],[1100,566],[1143,565],[1160,578],[1147,774],[1113,794],[1057,769]].reverse(),.2);flat([[1362,577],[1386,559],[1430,557],[1476,573],[1476,592],[1451,762],[1402,786],[1364,768]].reverse(),-.2);
 for(const e of E){beam('pink',5,V(e*1.55,11.15,-6.9),V(0,-.5,-1),X);for(const t of[2,0])pin(V(e*1.55,11.15-.447*t,-6.9-.894*t),X)}beam('pink',6,V(0,11.95,-6.1),V(0,-.53,-1),X,false,1.02);tube('pink',V(-.5,13.35,-3.7),V(.5,13.35,-3.7),.5);
 // white jaw with the grin sticker
 {const half=[[0,-9.75],[1.55,-9.7],[2.4,-9.1],[3.1,-8.2],[3.5,-7.1],[3.55,-6.3],[2.9,-6.1],[0,-6.1]],s=new T.Shape([...half.map(([x,z])=>new T.Vector2(x,z)),...half.slice(1,-1).reverse().map(([x,z])=>new T.Vector2(-x,z))]);
  const M=new T.Matrix4().makeRotationX(-.16).multiply(new T.Matrix4().makeBasis(X,Z,V(0,-1,0)));const jm=new T.Matrix4().makeTranslation(0,8.45,1.35).multiply(M);jm.setPosition(0,9.7+8*.16,-.1);put('white',ex(s,1.35,.1),jm);tube('white',V(-.5,10.05,-9.35),V(.5,10.05,-9.35),.56);
  for(const e of E){for(const[a,b]of[[2.45,-8.35],[2.95,-6.95]]){const p=V(a,b,-.68).applyMatrix4(jm);p.x*=e;tube('hole',p,p.clone().add(V(0,.012,0)),.34)}
   const cv=new T.CatmullRomCurve3([[1.7,-9.62],[2.4,-9.1],[3.1,-8.2],[3.5,-7.1],[3.55,-6.35]].map(([a,b])=>V(a,b,0))),n=20,ps=[],uv=[],ix=[];for(let i=0;i<=n;i++){const o=cv.getPointAt(i/n),t=cv.getTangentAt(i/n),nx=-t.y,nz=t.x;for(const j of[0,1]){const p=V(o.x-nx*.03,o.y-nz*.03,j?.58:-.58).applyMatrix4(jm);ps.push(e*p.x,p.y,p.z);uv.push((800+600*i/n)/S,1-(1058+4+(j?172:0))/S)}if(i<n){const a=i*2;e>0?ix.push(a,a+2,a+1,a+1,a+2,a+3):ix.push(a,a+1,a+2,a+1,a+3,a+2)}}
   // sticker sits just outside the plastic
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+q.getX(i)*.05,p.getY(i)+q.getY(i)*.05,p.getZ(i)+q.getZ(i)*.05);stick.push(g.toNonIndexed())}}
 // ---- assemble
 const F=.08,car=new T.Group(),body=new T.Group(),wheels=[];car.add(body);const fit=g=>(g.computeBoundingSphere(),g.scale(F,F,F));
 const plastic=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.25,clearcoatRoughness:.2}),print=new T.MeshPhysicalMaterial({map:tex,roughness:.36,clearcoat:.5,clearcoatRoughness:.12}),rubber=new T.MeshStandardMaterial({color:'#2b2a29',roughness:.92});
 const add=(g,m,p)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
 for(const g of stick)for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
 add(fit(mergeGeometries(bin)),plastic,body);add(fit(mergeGeometries(stick)),print,body);bin=[];
 // ---- wheel: deep purple dish and tractor tyre
 const v2=a=>a.map(p=>new T.Vector2(...p));put('pur',new T.LatheGeometry(v2([[.4,.42],[.8,.4],[.82,.1],[1.3,.08],[1.42,.25],[1.62,1.1],[1.72,1.42],[1.98,1.46],[2.02,1.36],[2.02,-1.4]].reverse()),40));
 tube('lg',V(0,.3,0),V(0,.62,0),.4);for(const r of[0,Math.PI/2])put('hole',new T.BoxGeometry(.5,.02,.16).rotateY(r).translate(0,.625,0));for(let i=0;i<10;i++){const a=i/10*6.283;tube('hole',V(Math.cos(a)*.62,.4,Math.sin(a)*.62),V(Math.cos(a)*.62,.43,Math.sin(a)*.62),.06,.06,6)}for(let i=0;i<6;i++){const a=i/6*6.283;tube('hole',V(Math.cos(a)*1.08,.08,Math.sin(a)*1.08),V(Math.cos(a)*1.08,.11,Math.sin(a)*1.08),.17,.17,10)}
 const rimG=fit(mergeGeometries(bin)),pro=[[1.95,1.3],[2.15,1.5],[2.5,1.62],[2.85,1.58],[3.08,1.36],[3.2,.9],[3.26,.4],[3.28,0]],full=[...pro,...pro.slice(0,-1).reverse().map(([r,l])=>[r,-l])],parts=[new T.LatheGeometry(v2(full).reverse(),56).toNonIndexed()];
 const prof=new T.CatmullRomCurve3(pro.slice(2).reverse().map(([r,l])=>V(r,l,0)));
 for(const sd of E)for(let k=0;k<15;k++){const n=9,ps=[],ix=[],a0=(k+(sd>0?0:.5))/15*6.283;for(let i=0;i<=n;i++){const t=i/n,o=prof.getPointAt(t),d=prof.getTangentAt(t),nr=-d.y*-1,nl=d.x*-1,h=.25*(t>.9?.6:1)*(i?1:.7),w=(.15+.05*t)/o.x*1.6,a=a0+.5*Math.pow(t,.8);for(const[u,H]of[[-1.15,-.04],[-.8,h],[.8,h],[1.15,-.04]]){const r=o.x+Math.abs(nr)*H,l=o.y+Math.max(0,nl)*H-(i?0:.12),b=a+u*w*.62;ps.push(r*Math.cos(b),sd*l,r*Math.sin(b))}}
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=i*4+j;sd>0?ix.push(a,a+4,a+1,a+1,a+4,a+5):ix.push(a,a+1,a+4,a+1,a+5,a+4)}for(const i of[0,n]){const a=i*4;((i===0)===(sd>0))?ix.push(a,a+1,a+2,a,a+2,a+3):ix.push(a,a+2,a+1,a,a+3,a+2)}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();
  // make sure faces look outwards
  parts.push(g)}
 for(const g of parts)g.deleteAttribute('uv');const tyreG=fit(mergeGeometries(parts));rubber.side=T.DoubleSide;
 for(const z of[-7.6,7.6])for(const e of E){const piv=new T.Group(),w=new T.Group(),s=new T.Group();piv.position.set(e*5.05*F,3.5*F,z*F);piv.add(w);w.add(s);s.rotation.z=-e*Math.PI/2;add(rimG,plastic,s);add(tyreG,rubber,s);piv.userData={w,front:z<0,r:3.5*F};car.add(piv);wheels.push(piv)}
 plastic.side=T.DoubleSide;return{car,body,wheels,mats:[plastic,print,rubber]}}
