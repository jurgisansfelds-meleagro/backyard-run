// Track shape, ground height and physics surfaces. s = distance along the trail; world z = -s.
// Every world fills in this description; the backyard is the default.
export let END=420,RIVERS=[],HALF=[-99,-98],SLOW=[],W={};
const YARD={end:1184,rivers:[[139,146],[349,357]],half:[166,206],flat:[[87,6.5],[303,8.5],[482,17],[545,22],[776,24],[912,10],[1052,9]],slow:[[548,566],[1090,1106]],hills:1,
 raw:s=>10*Math.sin(s*.028)+4*Math.sin(s*.061+.7)+(s>455?5.5*Math.sin((s-462)*.135)*band(s,466,500,6):0)};
export function world(d){W={...YARD,...d};if(d)W.rivers=d.rivers||[],W.flat=d.flat||[],W.half=d.half||[-99,-98],W.slow=d.slow||[],W.hills=d.hills||0;END=W.end;RIVERS=W.rivers;HALF=W.half;SLOW=W.slow;FLAT=W.flat;for(const a of[surfaces,hits,tubes,zones,rails,pipes,keys,roads,loops,pads])a.length=0}
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const smooth=sm;
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
export const noise=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=sm(0,1,x-X),v=sm(0,1,y-Y);return(hash(X,Y)*(1-u)+hash(X+1,Y)*u)*(1-v)+(hash(X,Y+1)*(1-u)+hash(X+1,Y+1)*u)*v};
const raw=s=>W.raw(s);
export const px=s=>(raw(s)-raw(0))*sm(-5,40,s);
export const slope=s=>(px(s+.2)-px(s-.2))/.4;
export const yawAt=s=>Math.atan(slope(s));
export const lateral=(x,s)=>(x-px(s))/Math.hypot(1,slope(s));
export const band=(s,a,b,e)=>sm(a-e,a+e,s)*(1-sm(b-e,b+e,s));
// level ground under the two tunnels: [centre, half length]
let FLAT=[];const hill=s=>1.2*Math.sin(s*.03)+.5*Math.sin(s*.083+1);
export function ground(x,s){const d=lateral(x,s),a=Math.abs(d);
 if(!W.hills){let h=W.h?W.h(d,s):0;const w=band(s,...HALF,7);if(w>0)h=(W.keep?h:h*(1-w))+w*Math.min(.075*Math.max(0,a-1)**2,2.6);return h}
 let h=hill(s);for(const[c,l]of FLAT){const w=band(s,c-l-3,c+l+3,3);h+=(hill(c)-h)*w}
 h+=sm(3,11,a)*(noise(x*.16,s*.16)*1.7-.2)+.07*Math.sin(x*2.1)*Math.sin(s*1.7);
 h+=.045*Math.min(a,4)**2*(1-sm(5,9,a));
 const w=band(s,...HALF,7);if(w>0)h+=w*(Math.min(.1*a*a,5.4)-1.1*(1-sm(6,11,a)));
 for(const[p,q]of RIVERS)h-=2.6*band(s+Math.sin(x*.35)*.5,p,q,1.1);
 return h}
export const at=(s,lat=0)=>{const y=yawAt(s);return{x:px(s)+lat*Math.cos(y),s:s-lat*Math.sin(y),yaw:y}};

export const surfaces=[],hits=[],tubes=[],zones=[],rails=[],pipes=[],keys=[],roads=[],loops=[],pads=[];
// raised road that follows the trail at its own height: {s0,s1,w,lat,y(s),bank(s),kind}
export const roadY=(r,x,s)=>{if(s<r.s0||s>r.s1)return null;const l=lateral(x,s)-r.lat;return Math.abs(l)<=r.w/2+.1?r.y(s)+r.bank(s)*l:null};
// top of the road or the ground, used for restarts and the camera
export function top(x,s,y=99){let h=ground(x,s);for(const r of roads){const t=roadY(r,x,s);if(t!==null&&t<y&&t>h)h=t}return h}
// a patch with its own feel: box {kind,s0,s1,l0,l1} or blob {kind,s,l,rs,rl}
export const zone=z=>(zones.push(z),z);
export function kindAt(x,s){const l=lateral(x,s);for(let i=zones.length-1;i>=0;i--){const z=zones[i];if(z.rs?((s-z.s)/z.rs)**2+((l-z.l)/z.rl)**2<.9:s>z.s0&&s<z.s1&&l>z.l0&&l<z.l1)return z.kind}return W.kind||(Math.abs(l)>4.3&&band(s,...HALF,4)<.5?'grass':'dirt')}
// walls that follow the trail; the car glances off them
export const rail=(s0,s1,min,max,kind)=>rails.push({s0,s1,min,max,kind});
// round see-through tube that follows the trail
export function pipe(s0,s1,r){const p={s0,s1,r,base:Math.max(ground(px(s0),s0),ground(px(s1),s1))-.05};pipes.push(p);rails.push({s0,s1,min:-r*.72,max:r*.72,kind:'pipe'},{s0:s0-9,s1:s0,funnel:r*.72,kind:'pipe'});return p}
export let stood=null;
// flat or sloped board. along = travel direction
export function board(s,lat,len,wid,y0,y1,o={}){const p=at(s,lat),S={x:p.x,s:p.s,th:p.yaw+(o.yaw||0),len,wid,y0,y1,solid:!!o.solid,kind:o.kind||'wood',launch:o.launch||0};surfaces.push(S);return S}
export function hit(x,s,r,y0,y1,o={}){const h={x,s,r,y0,y1,...o};hits.push(h);return h}
export function tube(s,lat,len,r){const p=at(s,lat),base=Math.max(ground(p.x,p.s),ground(at(s-len/2,lat).x,s-len/2),ground(at(s+len/2,lat).x,s+len/2))-.12;
 const T={x:p.x,s:p.s,th:p.yaw,len,r,base};tubes.push(T);
 const S=Math.sin(T.th),C=Math.cos(T.th);for(let a=-len/2;a<=len/2+.01;a+=.6)for(const e of[-1,1])hit(T.x+a*S+e*r*1.02*C,T.s+a*C-e*r*1.02*S,.42,base-1,base+r*2.2);return T}
export function local(o,x,s){const dx=x-o.x,ds=s-o.s,S=Math.sin(o.th),C=Math.cos(o.th);return[dx*S+ds*C,dx*C-ds*S]}
// highest thing the car can stand on at this point, given its current height
export function support(x,s,y){let h=ground(x,s);stood=null;
 for(const o of surfaces){if(Math.abs(s-o.s)>o.len/2+3)continue;const[a,l]=local(o,x,s);if(Math.abs(a)<=o.len/2&&Math.abs(l)<=o.wid/2){const t=o.y0+(o.y1-o.y0)*(a/o.len+.5);if(t<=y+.55&&t>h){h=t;stood=o}}}
 for(const o of tubes){if(Math.abs(s-o.s)>o.len/2+3)continue;const[a,l]=local(o,x,s);if(Math.abs(a)<=o.len/2+.8&&Math.abs(l)<o.r*.9){const end=sm(o.len/2+.8,o.len/2,Math.abs(a));const t=o.base+o.r-Math.sqrt(o.r*o.r-l*l);if(t<=y+.9)h=Math.max(h,h+(t-h)*end)}}
 for(const o of roads){const t=roadY(o,x,s);if(t!==null&&t<=y+.6&&t>h){h=t;stood=o}}
 for(const p of pipes)if(s>p.s0-.5&&s<p.s1+.5){const l=lateral(x,s);if(Math.abs(l)<p.r*.95){const t=p.base+p.r-Math.sqrt(p.r*p.r-l*l);if(t<=y+1.2&&t>h)h=t}}
 return h}
world();
