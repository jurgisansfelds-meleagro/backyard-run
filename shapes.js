// Boxes and cylinders with softly rounded edges, so that they catch the light like real toys instead of razor-sharp blocks.
import * as T from 'three';
const F=[[0,1,2,1],[0,1,2,-1],[1,2,0,1],[1,2,0,-1],[2,0,1,1],[2,0,1,-1]];
export function rbox(w,h,d,r){const m=Math.min(w,h,d);r??=Math.min(.09,m*.16);if(m<.2||r<.012)return new T.BoxGeometry(w,h,d);const H=[w/2,h/2,d/2],P=[],N=[],U=[],I=[];
 for(const[a,b,c,e]of F){const k=P.length/3,A=[-H[a],-H[a]+r,H[a]-r,H[a]],B=[-H[b],-H[b]+r,H[b]-r,H[b]];for(let j=0;j<4;j++)for(let i=0;i<4;i++){const p=[0,0,0];p[a]=A[i];p[b]=B[j];p[c]=e*H[c];const q=p.map((v,n)=>Math.max(-H[n]+r,Math.min(H[n]-r,v))),v=p.map((x,n)=>x-q[n]),l=Math.hypot(...v)||1;for(let n=0;n<3;n++){P.push(q[n]+v[n]/l*r);N.push(v[n]/l)}U.push(A[i]/H[a]*.5+.5,B[j]/H[b]*.5+.5)}
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const q=k+j*4+i;e>0?I.push(q,q+1,q+5,q,q+5,q+4):I.push(q,q+5,q+1,q,q+4,q+5)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g}
export function rcyl(a,b,h,n=20){const m=Math.min(a,b,h/2);if(n<12||m<.16)return new T.CylinderGeometry(a,b,h,n);const r=Math.min(.07,m*.22),s=(b-a)/h,L=Math.hypot(1,s),R=[[0,-h/2,0,-1],[b-r,-h/2,0,-1],[b-s*r,-h/2+r,1/L,s/L],[a+s*r,h/2-r,1/L,s/L],[a-r,h/2,0,1],[0,h/2,0,1]],P=[],N=[],U=[],I=[];
 R.forEach(([x,y,nx,ny],j)=>{for(let i=0;i<=n;i++){const t=i/n*2*Math.PI;P.push(x*Math.sin(t),y,x*Math.cos(t));N.push(nx*Math.sin(t),ny,nx*Math.cos(t));U.push(i/n,j/5);if(j&&i<n){const q=(j-1)*(n+1)+i,v=q+n+1;if(j===1)I.push(q,v+1,v);else if(j===5)I.push(q,q+1,v);else I.push(q,q+1,v+1,q,v+1,v)}}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g}
