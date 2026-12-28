// The real toy car: shape and paint made from photographs, wheels built to match so they can turn.
import * as T from 'three';import {GLTFLoader} from './lib/GLTFLoader.js';import {mergeGeometries} from './lib/BufferGeometryUtils.js';
export const AXLES=[[-.575,.205,.215],[.697,.205,.235]],WHEEL=.205;
export async function toyCar(base='./',tick=()=>{}){
 const L=new T.TextureLoader(),tx=async(n,srgb)=>{const t=await L.loadAsync(base+'tex/'+n+'.jpg');t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;tick();return t};
 const[g,col,orm,rim,rear]=await Promise.all([new GLTFLoader().loadAsync(base+'models/toy.glb').then(g=>{tick();return g.scene}),tx('toy_col',1),tx('toy_orm'),tx('toy_wheel',1),tx('toy_rear')]);rim.flipY=true;rim.needsUpdate=true;
 const car=new T.Group(),body=new T.Group(),wheels=[];car.add(body);let geo;g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)geo=o.geometry.clone().applyMatrix4(o.matrixWorld)});
 const paint=new T.MeshPhysicalMaterial({map:col,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,clearcoat:.6,clearcoatMap:orm,clearcoatRoughness:.08});
 const dark=new T.MeshStandardMaterial({color:'#08080a',roughness:.9,side:T.BackSide}),rubber=new T.MeshStandardMaterial({color:'#121213',roughness:.82}),face=new T.MeshPhysicalMaterial({map:rim,roughness:.42,clearcoat:.2});
 const add=(g,m,p)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};add(geo,paint,body);const inside=add(geo,dark,body);inside.castShadow=false;
 // rear panel
 rear.flipY=true;rear.needsUpdate=true;const panel=new T.MeshPhysicalMaterial({color:'#29292d',roughness:.42,bumpMap:rear,bumpScale:1.1,clearcoat:.15});{const s=new T.Shape([[-.36,.215],[.36,.215],[.395,.29],[.39,.47],[.36,.5],[-.36,.5],[-.39,.47],[-.395,.29]].map(p=>new T.Vector2(...p))),e=new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),p=e.attributes.position,u=e.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+.4)/.8,(p.getY(i)-.2)/.35);add(e,panel,body).position.z=.845}
 let lugs;const R=WHEEL,W=.105,pro=[[.15,-W],[.185,-W],[.2,-W*.86],[R,-W*.55],[R,W*.55],[.2,W*.86],[.185,W],[.168,W],[.162,W*.8]].map(p=>new T.Vector2(...p));
 for(const[z,y]of AXLES)for(const e of[-1,1]){const piv=new T.Group(),w=new T.Group();piv.position.set(e*(z<0?.405:.425),y,z);piv.add(w);const s=new T.Group();s.rotation.z=-e*Math.PI/2;w.add(s);
  add(new T.LatheGeometry(pro,48),rubber,s);const f=add(new T.CircleGeometry(.168,48).rotateX(-Math.PI/2),face,s);f.position.y=W*.8;
  if(!lugs){const q=[];for(let i=0;i<40;i++)q.push(new T.BoxGeometry(.012,W,.006).rotateY(-i/40*6.283+Math.PI/2).translate(Math.cos(i/40*6.283)*R,0,Math.sin(i/40*6.283)*R));lugs=mergeGeometries(q)}add(lugs,rubber,s).castShadow=false;
  piv.userData={w,front:z<0,r:R};car.add(piv);wheels.push(piv)}
 return{car,body,wheels,mats:[paint,face,rubber,panel]}}
