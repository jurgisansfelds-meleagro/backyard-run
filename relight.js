// Light worked out in Blender for every track: soft shade where things meet, coloured bounce light, and the
// pattern the sun throws through a window, a blind, a glass roof or leaves. One picture per track:
// upper half = soft light, lower half = sun pattern; along = distance, across = sideways.
import * as T from 'three';
const A0=-46,AW=92,S0=-50,blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.needsUpdate=true;
const grain=(()=>{const n=128,a=new Uint8Array(n*n*4),L=[4,8,16,32,64].map(c=>[c,Float32Array.from({length:c*c},()=>Math.random())]);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,t=0;for(const[c,g]of L){const u=x/n*c,w=y/n*c,i=u|0,j=w|0,p=u-i,q=w-j,G=(i,j)=>g[(j%c)*c+i%c],k=c>32?.8:1;v+=k*((G(i,j)*(1-p)+G(i+1,j)*p)*(1-q)+(G(i,j+1)*(1-p)+G(i+1,j+1)*p)*q);t+=k}const o=(y*n+x)*4;a[o]=a[o+1]=a[o+2]=255*Math.max(0,Math.min(1,(v/t-.5)*2+.5));a[o+3]=255}const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const U={rlN:{value:grain},rlT:{value:blank},rlH:{value:blank},rlL:{value:820},rlOn:{value:0},rlSun:{value:new T.Vector3(0,1,0)},rlK:{value:new T.Vector2(1,1)},rlCar:{value:new T.Vector3()}};
const VS=`uniform sampler2D rlH;uniform float rlL,rlOn;uniform vec3 rlSun;varying vec4 rlP;varying vec2 rlQ;
vec2 rlAt(vec3 w){float u=(-w.z+50.)/rlL;return vec2(u,(w.x-textureLod(rlH,vec2(u,.5),0.).g+46.)/92.);}
`,VB=(car)=>`#include <project_vertex>
 rlP=vec4(0.);rlQ=vec2(0.);if(rlOn>.5){vec4 rw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 rw=instanceMatrix*rw;
 #endif
 rw=modelMatrix*rw;${car?'vec3 ro=rlCar;':'vec3 ro=rw.xyz;'}vec2 a=rlAt(ro);float h=ro.y-textureLod(rlH,a,0.).r;float up=max(0.,rw.y-ro.y+h);rlP=vec4(a,h,0.);rlQ=rlAt(rw.xyz-rlSun*(up/max(.12,rlSun.y)));}`;
const FB=(car)=>`#include <aomap_fragment>
 if(rlOn>.5){float edge=smoothstep(.0,.07,rlP.y)*smoothstep(1.,.93,rlP.y);vec3 am=texture2D(rlT,vec2(rlP.x,.5+clamp(rlP.y,.004,.996)*.498)).rgb*1.6;float sp=texture2D(rlT,vec2(rlQ.x,clamp(rlQ.y,.004,.996)*.498)).g;
 ${car?'float wA=.62*(1.-smoothstep(.5,1.6,rlP.z));':'float wA=1.-clamp(rlP.z/3.2+smoothstep(.18,.5,rlP.z)*smoothstep(.45,.8,inverseTransformDirection(normal,viewMatrix).y),0.,1.);'}
 am=mix(vec3(1.),am,wA*edge*rlK.x);sp=mix(1.,sp,edge*rlK.y);reflectedLight.directDiffuse*=sp;reflectedLight.directSpecular*=sp;reflectedLight.indirectDiffuse*=am;reflectedLight.indirectSpecular*=am;}`;
export function relight(m,car=false){if(!m||!m.isMeshStandardMaterial||m.userData.rl)return;m.userData.rl=true;const ob=m.onBeforeCompile,key=m.customProgramCacheKey.call(m),fine=!car&&!m.map&&!m.transparent&&ob===T.Material.prototype.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{ob.call(m,s,r);if(!s.vertexShader.includes('#include <project_vertex>')||!s.fragmentShader.includes('#include <aomap_fragment>'))return;Object.assign(s.uniforms,U);
  s.vertexShader=(car?'uniform vec3 rlCar;attribute float aov;varying float vAo;\n':'')+VS+(fine?'varying vec3 rlO;\n':'')+s.vertexShader.replace('#include <project_vertex>',VB(car)+(car?'\nvAo=aov;':'')+(fine?'\nrlO=transformed;':''));
  if(fine)s.fragmentShader='varying vec3 rlO;uniform sampler2D rlN;float rlG;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 o=rlO;float a=texture2D(rlN,vec2(o.x+o.y*.73,o.z-o.y*.61)*.55).r,b=texture2D(rlN,vec2(o.z*1.1+o.x*.4,o.y+o.x*.7)*.13).r;rlG=(a-.5)*.6+(b-.5);diffuseColor.rgb*=1.+.20*rlG;}').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.+.55*rlG),.03,1.);');
  s.fragmentShader=(car?'varying float vAo;\n':'')+'uniform sampler2D rlT;uniform float rlOn;uniform vec2 rlK;varying vec4 rlP;varying vec2 rlQ;\n'+s.fragmentShader.replace('#include <aomap_fragment>',FB(car)+(car?'\n{float ao_=clamp(vAo,0.,1.);float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1));float o=mix(ao_*ao_*(3.-2.*ao_),1.,.62*smoothstep(.05,.7,lu));reflectedLight.indirectDiffuse*=mix(.22,1.,o);reflectedLight.indirectSpecular*=mix(.12,1.,o);float d=mix(.6+.3*lu,1.,smoothstep(.0,.6,ao_));reflectedLight.directDiffuse*=d;reflectedLight.directSpecular*=d;}':''))};
 m.customProgramCacheKey=()=>key+'|rl'+car+fine;m.needsUpdate=true}
// called once a track is built
export function setLight(K,tex,sun,k=[1,1]){U.rlH.value!==blank&&U.rlH.value.dispose();U.rlH.value=blank;U.rlOn.value=tex?1:0;U.rlT.value=tex||blank;if(!tex)return;
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 const L=K.END+120,n=Math.round(L)+1,m=47,a=new Uint16Array(n*m*4),h=T.DataUtils.toHalfFloat;for(let i=0;i<n;i++){const s=S0+L*(i+.5)/n,p=K.px(s);for(let j=0;j<m;j++){const q=(j*n+i)*4;a[q]=h(K.ground(p+A0+AW*(j+.5)/m,s));a[q+1]=h(p);a[q+3]=h(1)}}
 const d=new T.DataTexture(a,n,m,T.RGBAFormat,T.HalfFloatType);d.minFilter=d.magFilter=T.LinearFilter;d.needsUpdate=true;U.rlH.value=d;U.rlL.value=L;U.rlSun.value.copy(sun);U.rlK.value.set(...k)}
export const lightCar=p=>U.rlCar.value.copy(p);

// soft shade in the seams and wheel arches of a car, one value per point (made in Blender, see shade_*.webp)
export async function carShade(car,url){const L=[],seen=new Set();car.traverse(o=>{if(o.isMesh&&!seen.has(o.geometry)){seen.add(o.geometry);L.push(o.geometry)}});let d=null,n=0;for(const g of L)n+=g.attributes.position.count;
 try{const b=await createImageBitmap(await(await fetch(url)).blob(),{colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);if(Math.ceil(n/b.width)===b.height)d=x.getImageData(0,0,b.width,b.height).data}catch{}
 let k=0;for(const g of L){const c=g.attributes.position.count,a=new Uint8Array(c).fill(255);if(d)for(let i=0;i<c;i++)a[i]=d[(k+i)*4];k+=c;g.setAttribute('aov',new T.BufferAttribute(a,1,true))}return!!d}
