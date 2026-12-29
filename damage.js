// Damage and repair: six zones per car, dents pressed into the body, scratches, cracked glass, parts that come off,
// failing lamps, engine smoke, and the garage panel that puts everything right again.
// Only the list of dents is saved. They always press the same way, so the saved list rebuilds the exact same shape.
import * as T from 'three';
export const ZONES=['Front','Rear','Left','Right','Roof','Wheels'];
const PART={bumperF:[0,'Front bumper'],hood:[0,'Hood'],bumperR:[1,'Rear bumper'],spoiler:[1,'Spoiler'],sideL:[2,'Left mirror'],sideR:[3,'Right mirror'],top:[4,'Roof']};
// h: half width, half length, height. max: how far any point may move. skip: meshes that never bend (people, luggage, seats)
const CARS=[
 {h:[.5,.97,.7],max:.12,bare:'#8d9298',metal:.85,eng:[0,.30,-.60,.8],names:{bumperF:'Front splitter'},screen:1},
 {h:[.5,.92,1.15],max:.075,brick:1,bare:'#cfd3d8',metal:0,smoke:[0,.72,-.6],names:{hood:'Face',sideL:'Left horn',sideR:'Right horn',spoiler:'Curls'}},
 {h:[.2,.86,.8],max:.06,brick:1,bare:'#d9d9d9',metal:0,smoke:[0,.35,-.2],names:{hood:'Front shield',spoiler:'Tail fin',sideL:'Left flame',sideR:'Right flame'}},
 {h:[.54,1.05,.9],max:.13,skip:[6,8,9,10,11,12,13,15],bare:'#9a9ea3',metal:.85,eng:[0,.40,-.46,1],names:{sideL:'Left headlamp',sideR:'Right headlamp',spoiler:'Luggage'}},
 {h:[.62,1.12,1.2],max:.14,skip:[12],bare:'#a2a6aa',metal:.8,eng:[0,.50,-.72,1.05],names:{top:'Soft top'}}];
const LOOSE=45,OFF=70,CAP=36,{min,max,abs,sin,cos,hypot,PI}=Math;

// one picture holds scratches (red), worn blotches (green) and cracks in glass (blue)
const wearT=(()=>{const n=512,L=[];let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(let k=0;k<3;k++){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,n,n);x.lineCap='round';
  const line=(pts,w,a)=>{x.lineWidth=w;x.strokeStyle=`rgba(255,255,255,${a})`;for(const ox of[-n,0,n])for(const oy of[-n,0,n]){x.beginPath();pts.forEach(([u,v],i)=>i?x.lineTo(u+ox,v+oy):x.moveTo(u+ox,v+oy));x.stroke()}};
  if(k===0)for(let i=0;i<260;i++){const a=(r()-.5)*.9+(r()<.18?1.3:0),l=30+r()*r()*300,u=r()*n,v=r()*n,b=(r()-.5)*.5;line([0,.35,.7,1].map(t=>[u+cos(a+b*t)*l*t,v+sin(a+b*t)*l*t]),.6+r()*r()*4,.35+r()*.65)}
  if(k===1)for(let i=0;i<900;i++){const u=r()*n,v=r()*n,q=4+r()*r()*60;for(const ox of[-n,0,n])for(const oy of[-n,0,n]){const g=x.createRadialGradient(u+ox,v+oy,0,u+ox,v+oy,q);g.addColorStop(0,`rgba(${r()<.5?'255,255,255':'0,0,0'},.30)`);g.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=g;if(abs(u+ox-n/2)<n/2+q&&abs(v+oy-n/2)<n/2+q)x.fillRect(u+ox-q,v+oy-q,2*q,2*q)}}
  if(k===2)for(const[cx,cy,s]of[[130,140,1],[380,300,1.25],[120,400,.8],[400,60,.7]]){const m=11+(r()*5|0),R=[];for(let i=0;i<m;i++){let a=(i+r()*.6)/m*2*PI,u=cx,v=cy;const P=[[u,v]],ln=(5+r()*6)|0;for(let j=0;j<ln;j++){a+=(r()-.5)*.42;u+=cos(a)*15*s;v+=sin(a)*15*s;P.push([u,v])}R.push(P);line(P,1.5,.95);if(r()<.5){let b=a+.7*(r()<.5?-1:1),[p,q]=P[ln>>1];const Q=[[p,q]];for(let j=0;j<4;j++){b+=(r()-.5)*.4;p+=cos(b)*11;q+=sin(b)*11;Q.push([p,q])}line(Q,1,.7)}}
   for(const j of[1,2,4])for(let i=0;i<m;i++){const a=R[i][j],b=R[(i+1)%m][j];if(a&&b&&r()<.8)line([a,b],1,.8)}x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(cx,cy,4*s,0,7);x.fill()}
  L.push(x.getImageData(0,0,n,n).data)}
 const o=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){for(let k=0;k<3;k++)o[i*4+k]=L[k][i*4];o[i*4+3]=255}
 const t=new T.DataTexture(o,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();

function wear(m,u,cfg){if(!m?.isMeshStandardMaterial||m.userData.dg)return;m.userData.dg=true;const ob=m.onBeforeCompile,key=m.customProgramCacheKey.call(m),glass=m.transparent&&!cfg.brick&&!m.map;
 m.onBeforeCompile=(s,r)=>{ob.call(m,s,r);Object.assign(s.uniforms,u);
  s.vertexShader='attribute float dm;varying float vDg;varying vec3 dgP,dgN;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvDg=dm;dgP=position;dgN=normal;');
  s.fragmentShader='uniform sampler2D dgT;uniform vec4 dgZ;uniform vec3 dgE,dgH;uniform vec2 dgL;uniform vec3 dgB;varying float vDg;varying vec3 dgP,dgN;float dgM=0.;vec3 dgV=vec3(0.);\n'+s.fragmentShader
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 if(dgE.x>.001){vec3 q=dgP/dgH,a=abs(dgN);float z=dgZ.x*smoothstep(.35,1.,-q.z)+dgZ.y*smoothstep(.35,1.,q.z)+dgZ.z*smoothstep(.45,1.,-q.x)+dgZ.w*smoothstep(.45,1.,q.x)+dgE.y*smoothstep(.6,1.,q.y);
  float w=clamp(vDg*(.55+.45*min(1.,z+.3))+.42*min(z,1.),0.,1.);vec2 uv=a.x>max(a.y,a.z)?dgP.zy:a.y>a.z?dgP.zx:dgP.xy;vec3 t=texture2D(dgT,uv*1.25).rgb,t2=texture2D(dgT,uv*2.9+.37).rgb;`+(glass?`
  float gw=clamp(w*1.3+dgE.y*.7,0.,1.),c=max(t.b*smoothstep(.12,.5,gw),t2.b*smoothstep(.55,.9,gw)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.95),c);diffuseColor.a=min(1.,diffuseColor.a+c*.8+.10*smoothstep(.3,1.,gw));roughnessFactor=mix(roughnessFactor,.55,c*.8);}`:`
  float h=t.r*.62+t2.r*.28+t.g*.34,e=1.02-w*.80,sc=smoothstep(e,e+.10,h),pr=smoothstep(e-.13,e,h);
  diffuseColor.rgb*=1.-.45*w*smoothstep(.35,.8,t2.g);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.35+vec3(.075),pr*.8);diffuseColor.rgb=mix(diffuseColor.rgb,dgB,sc);
  roughnessFactor=clamp(mix(roughnessFactor+.35*w*t.g,.42,sc),.04,1.);metalnessFactor=mix(metalnessFactor*(1.-.6*pr),${cfg.metal.toFixed(2)},sc);dgM=max(pr,.7*w*t.g);dgV=(vec3(t.r,t2.g,t2.r)-vec3(.2,.5,.2))*w*.22;${cfg.screen?`
  if(dgP.y>.42&&abs(dgP.x)<.34&&dgP.z>-.52&&dgP.z<.3){float gw=clamp(w+dgE.y,0.,1.),c=t2.b*smoothstep(.2,.55,gw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,.9),c);metalnessFactor*=1.-c;roughnessFactor=mix(roughnessFactor,.5,c);}`:''}}`))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+dgV);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-dgM;\n#endif')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${cfg.brick?'':'totalEmissiveRadiance*=dgP.z<0.?dgL.x:dgL.y;'}totalEmissiveRadiance+=vec3(1.,.82,.5)*dgE.z*(.35+.65*texture2D(dgT,dgP.zy).g);`)};
 m.customProgramCacheKey=()=>key+'|dg'+cfg.metal+!!cfg.screen+glass+!!cfg.brick;m.needsUpdate=true}

export function damage({garage,data,scene,car,fling,flung,puff,spark,tone,thud,say,rnd,calm,abil,live,state}){
 let store={v:1,coins:100,cars:[]};try{const q=JSON.parse(localStorage.damage||'null');if(q&&q.v===1&&Array.isArray(q.cars))store=q}catch{}
 if(!Number.isFinite(store.coins)||store.coins<0)store.coins=0;
 const blank=()=>({z:[0,0,0,0,0,0],p:{},d:[],w:[0,0,0,0]}),num=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
 store.cars=garage.map((_,i)=>{const q=store.cars[i];return q&&num(q.z,6)&&num(q.w,4)&&q.p&&Array.isArray(q.d)?{z:q.z.map(v=>max(0,min(100,v))),p:q.p,d:q.d.filter(e=>num(e,11)).slice(0,CAP),w:q.w}:blank()});
 let timer=0;const write=()=>{timer=0;try{localStorage.damage=JSON.stringify(store)}catch{}},save=()=>{timer||(timer=setTimeout(write,400))};addEventListener('pagehide',()=>{if(timer){clearTimeout(timer);write()}});

 // ---- what each car is made of ----
 const v=new T.Vector3(),v2=new T.Vector3(),q0=new T.Quaternion(),m0=new T.Matrix4(),m1=new T.Matrix4(),Y=new T.Vector3(0,1,0);
 const C=garage.map((g,ci)=>{const cfg=CARS[ci],roll=new Set(),L=[],geos=new Map();for(const w of g.wheels)w.userData.w.traverse(o=>roll.add(o));g.car.updateMatrixWorld(true);const inv=g.car.matrixWorld.clone().invert();g.car.traverse(o=>{if(o.isMesh&&!roll.has(o))L.push(o)});
  const u={dgT:{value:wearT},dgZ:{value:new T.Vector4()},dgE:{value:new T.Vector3()},dgH:{value:new T.Vector3(cfg.h[0],cfg.h[2],cfg.h[1])},dgL:{value:new T.Vector2(1,1)},dgB:{value:new T.Color(cfg.bare)}};
  L.forEach((m,mi)=>{let e=geos.get(m.geometry);if(!e){const M=inv.clone().multiply(m.matrixWorld),id=M.elements.every((x,i)=>abs(x-(i%5?0:1))<1e-5);e={geo:m.geometry,M,I:id?null:M.clone().invert(),n:m.geometry.attributes.position.count,skip:!!cfg.skip?.includes(mi),runs:data.pieces[ci]?.[mi],cut:{},full:m.geometry.index};geos.set(m.geometry,e);m.geometry.setAttribute('dm',new T.BufferAttribute(new Uint8Array(e.n),1,true))}
   if(!cfg.skip?.includes(mi))wear(m.material,u,cfg);
   for(const[name,list]of Object.entries(data.cut[ci]))for(const[k,runs]of list)if(k===mi)e.cut[name]=runs});
  const parts={};for(const[name,list]of Object.entries(data.cut[ci]))parts[name]={name,zone:PART[name][0],label:cfg.names?.[name]||PART[name][1],src:list.map(q=>L[q[0]]),made:null,back:0};
  const wheels=g.wheels.map(w=>{const p=new T.Vector3().setFromMatrixPosition(inv.clone().multiply(w.matrixWorld));return{o:w,p,r:w.userData.r+.015}});
  return{g,cfg,L,geos:[...geos.values()],geoOf:geos,u,parts,wheels,ready:false,inv,flash:0,anim:null}});
 // the shape of one part: the same points as the car, only its own triangles
 function build(c,P){if(P.made)return P.made;const idx=new Map(),lo=new T.Vector3(9,9,9),hi=new T.Vector3(-9,-9,-9);
  const list=P.src.map(m=>{const e=c.geoOf.get(m.geometry);let geo=idx.get(e);if(!geo){const runs=e.cut[P.name],src=e.full,a=[];let at=0;for(let i=0;i<runs.length;i+=2){at+=runs[i];for(let t=at*3,z=(at+runs[i+1])*3;t<z;t++)a.push(src?src.getX(t):t);at+=runs[i+1]}
    geo=new T.BufferGeometry();for(const k in m.geometry.attributes)geo.setAttribute(k,m.geometry.attributes[k]);geo.setIndex(new T.BufferAttribute(new Uint32Array(a),1));idx.set(e,geo);const p=m.geometry.attributes.position;for(let i=0;i<a.length;i+=3){v.fromBufferAttribute(p,a[i]).applyMatrix4(e.M);lo.min(v);hi.max(v)}}
   return{m,geo,M:e.M}});
  const mid=lo.clone().add(hi).multiplyScalar(.5),shadow=m=>(o=>{o.castShadow=m.castShadow;o.receiveShadow=true;o.renderOrder=m.renderOrder;o.frustumCulled=false;o.matrixAutoUpdate=false;return o});
  const on=list.map(q=>{const o=shadow(q.m)(new T.Mesh(q.geo,q.m.material));o.visible=false;q.m.parent.add(o);return{o,rest:q.M,par:null}});
  // rest place of the parent, so a tilt given in car space lands in the right frame
  list.forEach((q,i)=>{q.m.updateMatrix();on[i].par=q.m.matrix.clone().multiply(q.M.clone().invert())});
  const deb=new T.Group();deb.visible=false;for(const q of list){const o=shadow(q.m)(new T.Mesh(q.geo,q.m.material));o.matrix.makeTranslation(-mid.x,-mid.y,-mid.z).multiply(q.M);deb.add(o)}scene.add(deb);
  return P.made={on,deb,mid,size:hi.sub(lo)}}
 const E3=new T.Euler();function pose(P,x,y,z,rx,ry,rz){const M=P.made;m1.makeRotationFromEuler(E3.set(rx,ry,rz)).premultiply(m0.makeTranslation(M.mid.x+x,M.mid.y+y,M.mid.z+z)).multiply(m0.makeTranslation(-M.mid.x,-M.mid.y,-M.mid.z));for(const q of M.on)q.o.matrix.copy(q.par).multiply(m1).multiply(q.rest)}
 // parts that hang loose or are gone leave the main body mesh
 function sync(c,ci){const st=store.cars[ci].p,away=n=>st[n]>0||c.parts[n].back>0;
  for(const e of c.geos){const names=Object.keys(e.cut).filter(away);if(!names.length){if(e.rest){e.geo.setIndex(e.full);e.geo.setDrawRange(0,Infinity)}continue}
   const t=(e.full?e.full.count:e.n)/3,off=new Uint8Array(t);for(const n of names){const r=e.cut[n];let at=0;for(let i=0;i<r.length;i+=2){at+=r[i];off.fill(1,at,at+r[i+1]);at+=r[i+1]}}
   e.rest??=new T.BufferAttribute(new Uint32Array(t*3),1).setUsage(T.DynamicDrawUsage);let k=0;const a=e.rest.array;for(let i=0;i<t;i++)if(!off[i])for(let j=i*3;j<i*3+3;j++)a[k++]=e.full?e.full.getX(j):j;e.rest.needsUpdate=true;e.geo.setIndex(e.rest);e.geo.setDrawRange(0,k)}
  for(const[n,P]of Object.entries(c.parts)){const hang=st[n]===1||P.back>0;if(hang)build(c,P);if(P.made)for(const q of P.made.on)q.o.visible=hang;if(st[n]===1&&!P.back)droop(P)}
  if(c.cfg.eng){const open=away('hood');if(open&&!c.engine)c.engine=motor(c);if(c.engine)c.engine.visible=open}}
 const HANG={bumperF:[0,-.035,-.02,.05,.03,.13],hood:[0,.05,.03,-.16,0,.04],bumperR:[0,-.04,.02,-.05,-.03,-.13],spoiler:[.02,.02,.02,.14,.08,-.13],sideL:[-.03,-.03,0,0,.35,.4],sideR:[.03,-.03,0,0,-.35,-.4],top:[0,.03,.03,-.05,0,.05]};
 function droop(P,s=0){const h=HANG[P.name];pose(P,h[0],h[1],h[2],h[3]*(1+s),h[4]*(1+s),h[5]*(1+s))}
 let motorM;function motor(c){const[x,y,z,s]=c.cfg.eng,o=new T.Group(),dark=motorM??=new T.MeshStandardMaterial({color:'#3a3d40',metalness:.7,roughness:.55}),cast=motorM.userData.b??=new T.MeshStandardMaterial({color:'#8c9094',metalness:.8,roughness:.42}),hose=motorM.userData.c??=new T.MeshStandardMaterial({color:'#17181a',roughness:.8}),add=(g,m,a,b,d)=>{const q=new T.Mesh(g,m);q.position.set(a,b,d);q.castShadow=q.receiveShadow=true;o.add(q);return q};
  add(new T.BoxGeometry(.30,.15,.24),dark,0,0,0);add(new T.BoxGeometry(.13,.05,.21),cast,-.05,.095,0);for(let i=0;i<4;i++)add(new T.CylinderGeometry(.014,.014,.05,8),hose,-.05,.135,-.075+i*.05);add(new T.CylinderGeometry(.055,.055,.05,20),cast,.085,.10,.01);add(new T.TorusGeometry(.07,.012,8,20,PI),hose,.06,.10,-.06);add(new T.CylinderGeometry(.05,.05,.03,20).rotateX(PI/2),cast,.02,0,-.135);add(new T.BoxGeometry(.09,.09,.08),hose,.19,.02,.05);
  o.position.set(x,y,z);o.scale.setScalar(s);c.g.body.add(o);return o}

 // ---- pressing a dent into the body ----
 // a dent: [x,y,z, inward direction x,y,z, radius, depth, amount of scratches, zone, seed]; depth 0 is a scrape along the side
 function open(c){if(c.ready)return;c.ready=true;for(const e of c.geos)if(!e.skip){const a=e.geo.attributes;e.P=a.position.array;e.N=a.normal.array;e.B=e.P.slice();e.NB=e.N.slice();e.D=a.dm.array;
   if(e.runs){const L=new Map();let at=0;for(let i=0;i<e.runs.length;i+=2){const n=e.runs[i]*3,id=e.runs[i+1];let p=L.get(id);if(!p)L.set(id,p={r:[],a:[9,9,9],b:[-9,-9,-9],o:[0,0,0]});p.r.push(at,at+n);for(let k=at;k<at+n;k++)for(let d=0;d<3;d++){const x=e.B[k*3+d];if(x<p.a[d])p.a[d]=x;if(x>p.b[d])p.b[d]=x}at+=n}e.pieces=[...L.values()]}}}
 function upload(e,lo,hi){for(const[k,s]of[['position',3],['normal',3],['dm',1]]){const a=e.geo.attributes[k];a.addUpdateRange(lo*s,(hi-lo+1)*s);a.needsUpdate=true}}
 function press(c,d){open(c);for(const e of c.geos)if(!e.skip){let[px,py,pz,nx,ny,nz,r,dep,am,,sd]=d;if(e.I){v.set(px,py,pz).applyMatrix4(e.I);px=v.x;py=v.y;pz=v.z;v.set(nx,ny,nz).transformDirection(e.I);nx=v.x;ny=v.y;nz=v.z}
   const hit=e.pieces?knock(c,e,px,py,pz,nx,ny,nz,r,dep,am):crumple(c,e,px,py,pz,nx,ny,nz,r,dep,am,sd);if(hit)upload(e,hit[0],hit[1])}}
 function crumple(c,e,px,py,pz,nx,ny,nz,r,dep,am,sd){const{P,B,N,D}=e,R2=r*r,A=min(dep*.34,.022),lim=c.cfg.max,H=c.cfg.h,zs=dep?1:.3,W=e.I?[]:c.wheels;let lo=-1,hi=0;
  // folds in the metal: three slanted waves, different for every dent
  const k=[[23+sd%7,17,-13],[-19,27+sd%5,21],[31,-22,35-sd%9]],ph=[sd,sd*1.7,sd*2.3];
  for(let i=0,j=0,n=e.n;i<n;i++,j+=3){const bx=B[j],by=B[j+1],bz=B[j+2],x=bx-px,y=by-py,z=(bz-pz)*zs,q=x*x+y*y+z*z;if(q>=R2)continue;if(lo<0)lo=i;hi=i;const s=1-q/R2,f=s*s,dm=min(255,f*1.5*am*255);if(dm>D[i])D[i]=dm;if(!dep)continue;
   let w=0,gx=0,gy=0,gz=0;for(let t=0;t<3;t++){const K=k[t],a=K[0]*bx+K[1]*by+K[2]*bz+ph[t],co=cos(a)*.4;w+=sin(a)*.4;gx+=K[0]*co;gy+=K[1]*co;gz+=K[2]*co}
   const m=dep+A*w,fs=-4*s/R2,g=f*m;gx=fs*x*m+f*A*gx;gy=fs*y*m+f*A*gy;gz=fs*z*m+f*A*gz;
   let X=P[j]+nx*g-bx,Yy=P[j+1]+ny*g-by,Z=P[j+2]+nz*g-bz;const l=hypot(X,Yy,Z);let t=l>lim?lim/l:1;
   // stop before the seats and before the tyres
   for(let pass=0;pass<3&&t>.02;pass++){const a=bx+X*t,b=by+Yy*t,o=bz+Z*t;let bad=abs(a)<H[0]*.5&&abs(o)<H[1]*.36&&b<H[2]*.8&&!(abs(bx)<H[0]*.5&&abs(bz)<H[1]*.36&&by<H[2]*.8);for(const Q of W){if(abs(abs(a)-abs(Q.p.x))>.12||a*Q.p.x<0)continue;if(hypot(b-Q.p.y,o-Q.p.z)<Q.r&&!(hypot(by-Q.p.y,bz-Q.p.z)<Q.r&&abs(abs(bx)-abs(Q.p.x))<=.12))bad=true}if(!bad)break;t*=pass===1?0:.5}
   P[j]=bx+X*t;P[j+1]=by+Yy*t;P[j+2]=bz+Z*t;
   // the surface turns with the dent (exact slope of the pressed shape, so it stays smooth and needs no neighbours)
   gx*=t;gy*=t;gz*=t;const a=N[j],b=N[j+1],o=N[j+2],dn=a*nx+b*ny+o*nz,k1=max(.2,1+gx*nx+gy*ny+gz*nz),u=a*k1-gx*dn,V=b*k1-gy*dn,Q=o*k1-gz*dn,ln=hypot(u,V,Q)||1;N[j]=u/ln;N[j+1]=V/ln;N[j+2]=Q/ln}
  return lo<0?null:[lo,hi]}
 // cars built from bricks do not bend: the bricks near the blow are knocked out of place and tilt
 function knock(c,e,px,py,pz,nx,ny,nz,r,dep,am){const{P,N,D,B}=e,lim=c.cfg.max;let lo=-1,hi=0;for(const p of e.pieces){const cx=(p.a[0]+p.b[0])/2,cy=(p.a[1]+p.b[1])/2,cz=(p.a[2]+p.b[2])/2,f=(x,a,b)=>x<a?a-x:x>b?x-b:0,q=hypot(f(px,p.a[0],p.b[0]),f(py,p.a[1],p.b[1]),f(pz,p.a[2],p.b[2])*(dep?1:.3));if(q>=r)continue;const big=hypot(p.b[0]-p.a[0],p.b[1]-p.a[1],p.b[2]-p.a[2]),s=1-q*q/(r*r),g=s*s*dep*.7/(1+big);
   const o=p.o,ax=o[0]+nx*g,ay=o[1]+ny*g,az=o[2]+nz*g,l=hypot(ax,ay,az),t=l>lim?lim/l:1,dx=ax*t-o[0],dy=ay*t-o[1],dz=az*t-o[2],mx=cx+o[0],my=cy+o[1],mz=cz+o[2];o[0]=ax*t;o[1]=ay*t;o[2]=az*t;
   // tilt: the side that was hit moves further than the far side
   v.set((cy-py)*nz-(cz-pz)*ny,(cz-pz)*nx-(cx-px)*nz,(cx-px)*ny-(cy-py)*nx);const an=dep?-min(.16,g*3.2/(.25+big)):0;q0.setFromAxisAngle(v.lengthSq()>1e-6?v.normalize():Y,an);
   for(let w=0;w<p.r.length;w+=2)for(let i=p.r[w];i<p.r[w+1];i++){const j=i*3;if(lo<0||i<lo)lo=i;if(i>hi)hi=i;const ds=((B[j]-px)**2+(B[j+1]-py)**2+((B[j+2]-pz)*(dep?1:.3))**2)/(r*r);if(ds<1)D[i]=max(D[i],min(255,(1-ds)**2*1.5*am*255));if(!dep)continue;v2.set(P[j]-mx,P[j+1]-my,P[j+2]-mz).applyQuaternion(q0);P[j]=mx+dx+v2.x;P[j+1]=my+dy+v2.y;P[j+2]=mz+dz+v2.z;v2.set(N[j],N[j+1],N[j+2]).applyQuaternion(q0);N[j]=v2.x;N[j+1]=v2.y;N[j+2]=v2.z}}
  return lo<0?null:[lo,hi]}
 function rebuild(c,ci,smooth){open(c);const from=[];for(const e of c.geos)if(!e.skip){if(smooth)from.push([e,e.P.slice(),e.N.slice(),e.D.slice()]);e.P.set(e.B);e.N.set(e.NB);e.D.fill(0);if(e.pieces)for(const p of e.pieces)p.o=[0,0,0]}
  for(const d of store.cars[ci].d)press(c,d);for(const e of c.geos)if(!e.skip)upload(e,0,e.n-1);
  if(smooth){// keep only what really moves, then let it glide to the new shape
   c.anim={t:0,list:from.map(([e,p,n,D])=>{const ix=[];for(let i=0,j=0;i<e.n;i++,j+=3)if(p[j]!==e.P[j]||p[j+1]!==e.P[j+1]||p[j+2]!==e.P[j+2]||D[i]!==e.D[i])ix.push(i);if(!ix.length)return null;const tp=new Float32Array(ix.length*3),tn=tp.slice(),fp=tp.slice(),fn=tp.slice(),td=new Uint8Array(ix.length),fd=td.slice();ix.forEach((i,k)=>{for(let q=0;q<3;q++){tp[k*3+q]=e.P[i*3+q];tn[k*3+q]=e.N[i*3+q];fp[k*3+q]=p[i*3+q];fn[k*3+q]=n[i*3+q]}td[k]=e.D[i];fd[k]=D[i]});return{e,ix,tp,tn,fp,fn,td,fd}}).filter(Boolean)};glide(c,0)}}
 function glide(c,t){const s=t>=1?1:t*t*(3-2*t);for(const a of c.anim.list){const{e,ix}=a;for(let k=0;k<ix.length;k++){const i=ix[k];for(let q=0;q<3;q++){e.P[i*3+q]=s===1?a.tp[k*3+q]:a.fp[k*3+q]+(a.tp[k*3+q]-a.fp[k*3+q])*s;e.N[i*3+q]=s===1?a.tn[k*3+q]:a.fn[k*3+q]+(a.tn[k*3+q]-a.fn[k*3+q])*s}e.D[i]=a.fd[k]+(a.td[k]-a.fd[k])*s}upload(e,ix[0],ix[ix.length-1])}}
 const settle=c=>{if(c.anim){glide(c,1);c.anim=null}};
 // the saved damage of a car is put on when the car is first shown
 function ensure(ci){const c=C[ci],s=store.cars[ci];if(c.seen)return;c.seen=true;if(s.d.length)rebuild(c,ci);sync(c,ci);bend(c,ci)}
 function bend(c,ci){c.wheels.forEach((w,k)=>{w.o.rotation.z=(c.g.bank?.5:1)*(w.p.x<0?1:w.p.x>0?-1:(k?1:-1))*min(.2,store.cars[ci].w[k]*.3)})}

 // ---- a blow ----
 // x,y,z: where it touched, in the world. n: direction from the obstacle to the car. speed: how fast they met
 const SH=40,shG=new T.TetrahedronGeometry(.035),shards=new T.InstancedMesh(shG,new T.MeshStandardMaterial({roughness:.5,metalness:.3}),SH),sh=Array.from({length:SH},()=>({t:0,p:new T.Vector3(),v:new T.Vector3(),r:new T.Euler(),w:0})),one=new T.Vector3(1,1,1),none=new T.Matrix4().makeScale(0,0,0);let shI=0;shards.instanceMatrix.setUsage(T.DynamicDrawUsage);shards.frustumCulled=false;shards.visible=false;for(let i=0;i<SH;i++){shards.setMatrixAt(i,none);shards.setColorAt(i,new T.Color('#fff'))}scene.add(shards);
 const TINT=['#15171c','#6a4fb0','#e8641c','#a60f12','#9c1620'],glassC=new T.Color('#cfe4ea'),tint=new T.Color();
 function burst(x,y,z,n,ci,vx,vz){for(let i=0;i<n;i++){const k=shI=(shI+1)%SH,s=sh[k];s.t=2.2;s.p.set(x+rnd(-.12,.12),y+rnd(-.05,.12),z+rnd(-.12,.12));s.v.set(vx*.6+rnd(-2.6,2.6),rnd(1.5,4.5),vz*.6+rnd(-2.6,2.6));s.r.set(rnd(0,6),rnd(0,6),0);s.w=rnd(6,16);shards.setColorAt(k,rnd()<.3?glassC:tint.set(TINT[ci]))}shards.instanceColor.needsUpdate=true;shards.visible=true}
 const stat={hits:0,ms:0,worst:0};let raced=0;
 function hit(x,y,z,nx,ny,nz,speed,kind='hit'){if(!live())return 0;const{S,ride:ci}=state(),c=C[ci],s=store.cars[ci],g=garage[ci],H=c.cfg.h;ensure(ci);settle(c);
  // into the car's own space
  if(kind==='tumble')q0.copy(car.quaternion);else q0.setFromAxisAngle(Y,-S.yaw);q0.invert();v.set(x-S.x,y-S.y,z+S.s).applyQuaternion(q0);const n=v2.set(nx,ny,nz).applyQuaternion(q0),lx=v.x/H[0],ly=v.y/H[2],lz=v.z/H[1],nX=n.x,nY=n.y,nZ=n.z;
  const score=[-lz*.6+nZ,lz*.6-nZ,-lx*.6+nX,lx*.6-nX,(ly-.5)*.9-nY*1.2,(.5-ly)*.5+nY*1.2];if(kind==='land')score[5]=9;if(kind==='roof')score[4]=9;const zone=score.indexOf(max(...score));let two=-1;for(let k=0;k<6;k++)if(k!==zone&&score[k]>.62&&(two<0||score[k]>score[two]))two=k;
  // impulse = mass x speed; a tougher car takes less of it
  const a=abil(ci),J=(.8+.07*a.weight)*max(0,speed-(kind==='scrape'?0:1.2)),pct=min(45,J*2.6/(.72+.14*a.tough)*({scrape:.55,loose:.4,land:.8,roof:.9,tumble:.45}[kind]||1));if(pct<.25)return 0;
  const put=(k,p)=>{s.z[k]=min(100,s.z[k]+p)};put(zone,pct);if(two>=0&&kind!=='scrape')put(two,pct*.3);raced+=pct;
  // the corner that was hit bends its wheel
  let P=[max(-.85,min(.85,lx))*H[0],max(.3,min(.75,ly+rnd(-.08,.12)))*H[2],max(-.85,min(.85,lz))*H[1]];if(zone<2)P[2]=(zone?1:-1)*H[1];else if(zone<4)P[0]=(zone===2?-1:1)*H[0];else P=[P[0]*.6,zone===4?H[2]:.1,P[2]*.7];
  let near=0,nd=9;c.wheels.forEach((w,k)=>{const d=hypot(w.p.x-(zone===5?rnd(-.4,.4):P[0]),w.p.z-(zone===5?rnd(-.7,.7):P[2]));if(d<nd){nd=d;near=k}});if(zone===5)s.w[near]=min(1,s.w[near]+pct/70);else if(zone<4&&nd<.5&&kind!=='scrape'){put(5,pct*.35);s.w[near]=min(1,s.w[near]+pct*.35/70)}bend(c,ci);
  if(zone<5){const r3=q=>Math.round(q*1e3)/1e3+0,scr=kind==='scrape'||pct<2.5,old=scr&&s.d.find(d=>!d[7]&&d[9]===zone&&hypot(d[0]-P[0],d[1]-P[1],d[2]-P[2])<.3);
   const l=hypot(nX,nY,nZ)||1,d=old||[...P,nX/l,nY/l,nZ/l,scr?.26:min(.52,.30+pct*.006),scr?0:min(.15,.03+pct*.0036),scr?.3:min(1,.45+pct*.02),zone,(rnd(1,99)|0)].map(r3);
   if(old){if(old[8]<.95){old[8]=r3(min(.95,old[8]+.06));press(c,old)}}else if(s.d.length<CAP){s.d.push(d);const t=performance.now();press(c,d);const q=performance.now()-t;stat.hits++;stat.ms=q;stat.worst=max(stat.worst,q)}}
  // sparks and splinters
  if(kind==='scrape'){spark(x,y,z,6,'#ffd27a',2.2)}else if(pct>4){spark(x,y,z,min(26,6+pct|0),'#ffce80',3);burst(x,y,z,min(12,pct/2.5|0),ci,sin(S.yaw)*S.v,-cos(S.yaw)*S.v)}
  // one part at a time gives way: first it hangs loose, then it comes off
  if(kind!=='scrape'||s.z[zone]>=OFF)for(const k of two>=0?[zone,two]:[zone]){const Q=Object.values(c.parts).filter(p=>p.zone===k&&!p.back),f=Q.find(p=>s.p[p.name]!==2);if(!f)continue;if(s.z[k]>=OFF){detach(c,ci,f,S);break}if(s.z[k]>=LOOSE&&!s.p[f.name]){s.p[f.name]=1;sync(c,ci);tone(420,.09,.06,260,'square');break}}
  save();return pct}
 function detach(c,ci,P,S){const M=build(c,P),d=M.deb;store.cars[ci].p[P.name]=2;sync(c,ci);car.updateMatrixWorld(true);d.position.copy(M.mid).applyMatrix4(c.g.car.matrixWorld);d.quaternion.setFromRotationMatrix(c.g.car.matrixWorld);d.visible=true;const i=flung.findIndex(f=>f.o===d);if(i>=0)flung.splice(i,1);
  v.copy(M.mid).setY(0).normalize().applyQuaternion(d.quaternion);const f=S.v;fling(d,max(.05,min(M.size.x,M.size.y,M.size.z)*.5),sin(S.yaw)*f*.75+v.x*2.6+rnd(-1,1),3.2+abs(f)*.16+rnd(0,1.4),-cos(S.yaw)*f*.75+v.z*2.6+rnd(-1,1),.42);
  thud(.5,190);[1900,2700,1500,3300].forEach((q,k)=>tone(q,.12,.05,q*.7,'triangle',k*.06));say(P.label+' came off!',1200)}
 const clear=()=>{for(const c of C)for(const P of Object.values(c.parts))if(P.made)P.made.deb.visible=false;for(const s of sh)s.t=0;for(let i=0;i<SH;i++)shards.setMatrixAt(i,none);shards.instanceMatrix.needsUpdate=true;shards.visible=false};

 // ---- every frame: lamps, smoke, splinters, moving repairs ----
 let clock=0,smoke=0;const beam=[1,1];
 function tick(dt){clock+=dt;const{ride:ci,S}=state(),c=C[ci],s=store.cars[ci],Z=c.u.dgZ.value,E=c.u.dgE.value,k=min(1,dt*(c.anim?4:20)),to=(a,b)=>a+(b-a)*k;
  Z.set(to(Z.x,s.z[0]/100),to(Z.y,s.z[1]/100),to(Z.z,s.z[2]/100),to(Z.w,s.z[3]/100));E.y=to(E.y,s.z[4]/100);c.flash=max(0,c.flash-dt*1.9);E.z=c.flash*c.flash*(calm?.2:.6);E.x=max(Z.x,Z.y,Z.z,Z.w,E.y)+(s.d.length||c.anim?.01:0);
  // over 50 the lamps flicker, over 75 they are out
  const fl=o=>calm?.45:(sin(clock*23+o)*sin(clock*7.3+o*2)+sin(clock*41+o)*.35>-.15?1:.16),lamp=(z,o)=>z>75?.02:z>50?fl(o):1;c.u.dgL.value.set(lamp(s.z[0],0),lamp(s.z[1],3));
  // in the dark basement one lamp always keeps burning, so the track can be finished
  beam[0]=s.z[0]>75?.02:s.z[0]>50?fl(0):1;beam[1]=s.z[0]>75?.55+.45*fl(5):s.z[0]>50?.5+.5*fl(5):1;
  if(s.z[0]>55&&!(S.crash>0&&S.kind==='water')){const f=(s.z[0]-55)/45;smoke+=dt*(7+20*f);const p=c.cfg.smoke||c.cfg.eng;while(smoke>1){smoke-=1;v.set(p[0],p[1]+.12,p[2]);car.localToWorld(v);const dark=s.z[0]>80,g=dark?rnd(.05,.12):rnd(.62,.8);puff(v.x,v.y,v.z,1,.95,rnd(.28,.45)*(1+.6*f),false,[g,g,g*1.02],dark?.62:.42)}}else smoke=0;
  for(const P of Object.values(c.parts)){if(P.back>0){P.back=max(0,P.back-dt*1.7);const q=P.back*P.back,o=P.made.mid;pose(P,o.x*q*1.6,q*.7,o.z*q*.9,q*2.2,q*1.4,0);if(!P.back){tone(880,.07,.06,1320);sync(c,ci)}}else if(s.p[P.name]===1&&!calm&&abs(S.v)>2)droop(P,sin(clock*37+P.zone)*.16*min(1,S.v/12))}
  if(c.anim){c.anim.t+=dt*1.5;if(c.anim.t>=1)settle(c);else glide(c,c.anim.t)}
  if(shards.visible){let any=false;sh.forEach((q,i)=>{if(q.t<=0)return;q.t-=dt;any=true;q.v.y-=15*dt;q.p.addScaledVector(q.v,dt);const g=state().ground(q.p.x,-q.p.z)+.03;if(q.p.y<g){q.p.y=g;q.v.y=abs(q.v.y)*.3;q.v.x*=.6;q.v.z*=.6;q.w*=.5}q.r.x+=q.w*dt;q.r.z+=q.w*.7*dt;const s=min(1,q.t*2.5);shards.setMatrixAt(i,q.t<=0?none:m0.compose(q.p,q0.setFromEuler(q.r),one.setScalar(s)))});one.setScalar(1);shards.instanceMatrix.needsUpdate=true;shards.visible=any}}

 // ---- money and repairs ----
 const cost=(ci,k)=>Math.ceil(store.cars[ci].z[k]*.3),total=ci=>ZONES.reduce((a,_,k)=>a+cost(ci,k),0);
 function repair(ci,k){const z=k<0?[0,1,2,3,4,5]:[k],price=z.reduce((a,q)=>a+cost(ci,q),0);if(!price||price>store.coins)return false;store.coins-=price;const c=C[ci],s=store.cars[ci];ensure(ci);settle(c);
  s.d=s.d.filter(d=>!z.includes(d[9]));for(const q of z)s.z[q]=0;if(z.includes(5)){s.w=[0,0,0,0];bend(c,ci)}for(const P of Object.values(c.parts))if(z.includes(P.zone)&&s.p[P.name]){build(c,P);delete s.p[P.name];P.back=1;P.made.deb.visible=false}
  rebuild(c,ci,true);sync(c,ci);c.flash=1;for(let i=0;i<5;i++)tone(520+i*170,.09,.07,700+i*200,'triangle',i*.07);tone(2300,.3,.03,2300,'sine',.36);save();return true}
 const earn=(n)=>{store.coins=min(9999,store.coins+n);save()};
 // coins for a race: for finishing, for what was collected, and for bringing the car home whole
 const pay=got=>{const clean=raced<8,n=40+min(40,got*3)+(clean?20:0);earn(n);raced=0;return{n,clean}};

 // the panel in the garage
 function panel(el,ci,after){const s=store.cars[ci],all=total(ci);el.textContent='';const mk=(t,cl,tx)=>{const e=document.createElement(t);if(cl)e.className=cl;if(tx!==undefined)e.textContent=tx;return e},price=(b,n)=>{const p=mk('span','co',n);p.prepend(mk('i'));b.append(p)};
  ZONES.forEach((n,k)=>{const good=Math.round(100-s.z[k]),p=cost(ci,k),b=mk('button','zn');b.type='button';b.dataset.zone=k;const t=mk('span','zt');t.append(mk('b','',n),mk('span','',p?good+'%':'Like new'));const bar=mk('span','zb'),i=mk('i',good>66?'':good>33?'mid':'low');i.style.width=max(good,2)+'%';bar.append(i);b.append(t,bar);if(p)price(t,p);b.disabled=!p||p>store.coins;b.setAttribute('aria-label',p?`Repair ${n}. Condition ${good} percent. Costs ${p} coins`:`${n} is like new`);b.onclick=()=>{if(repair(ci,k))after()};el.append(b)});
  const b=mk('button','za',all?(all>store.coins?`Repair all: ${all-store.coins} more coins needed`:'Repair all'):'Nothing to repair');b.type='button';if(all&&all<=store.coins)price(b,all);b.disabled=!all||all>store.coins;b.onclick=()=>{if(repair(ci,-1))after()};el.append(b)}
 return{hit,tick,clear,ensure,repair,panel,pay,earn,beam,stat,begin(){raced=0},get coins(){return store.coins},set coins(n){store.coins=n;save()},hurt:ci=>total(ci)>0,store:()=>store,cars:C,write}}
