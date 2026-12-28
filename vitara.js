// The family's off-roader as a toy: red Vitara with white rear quarters, black soft top, big mud tyres and no front wings.
// Modelled from the photos and the walk-round video. Lengths are pixels of the side photo: Z(1335) is midway between the axles, 560 px = 1 unit.
import * as T from 'three';import {mergeGeometries} from './lib/BufferGeometryUtils.js';
export async function vitara(){
 const{PI,sin,cos,max,min,abs,pow,sqrt,hypot,sign}=Math,F=1/560,E=[-1,1],V=(x,y,z)=>new T.Vector3(x*F,y*F,(z-1335)*F),col=new T.Color(),bins={};
 const tint=(g,c)=>{if(g.index)g=g.toNonIndexed();for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*3);col.set(c);for(let i=0;i<n;i++)col.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
 const add=(b,g,c='#fff',m)=>{g=tint(g,c);if(m)g.applyMatrix4(m);(bins[b]??=[]).push(g);return g};
 const at=(v,rx=0,ry=0,rz=0,s=[1,1,1])=>new T.Matrix4().compose(v,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(...s));
 const grid=(nu,nv,f)=>{const P=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=f(i/nu,j/nv);P.push(p.x,p.y,p.z);if(i<nu&&j<nv){const a=i*(nv+1)+j;I.push(a,a+1,a+nv+1,a+1,a+nv+2,a+nv+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
 const tube=(b,c,p,r,seg=24,rs=8)=>add(b,new T.TubeGeometry(p.length===2?new T.LineCurve3(...p):new T.CatmullRomCurve3(p),seg,r*F,rs),c);
 const rbox=(w,h,d,r=6)=>{const s=new T.Shape(),x=w/2-r,y=h/2-r;s.absarc(x,y,r,0,PI/2);s.absarc(-x,y,r,PI/2,PI);s.absarc(-x,-y,r,PI,PI*1.5);s.absarc(x,-y,r,PI*1.5,PI*2);const q=min(r,d/3);return new T.ExtrudeGeometry(s,{depth:d-2*q,bevelEnabled:true,bevelSize:q*.6,bevelThickness:q,bevelSegments:3,curveSegments:5}).translate(0,0,-d/2+q).scale(F,F,F)};
 const box=(b,c,v,x,y,z,rx=0,ry=0,rz=0,r)=>add(b,r?rbox(x,y,z,r):new T.BoxGeometry(x*F,y*F,z*F),c,at(v,rx,ry,rz)),cyl=(b,c,v,r0,r1,h,rx=0,rz=0,n=24)=>add(b,new T.CylinderGeometry(r0*F,r1*F,h*F,n),c,at(v,rx,0,rz)),ball=(b,c,v,r,s)=>add(b,new T.SphereGeometry(r*F,18,12),c,at(v,0,0,0,s));
 const key=(...k)=>z=>{if(z<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(z<=k[i][0]){const[a,b]=k[i-1],[c,d]=k[i],t=(z-a)/(c-a);return b+(d-b)*t*t*(3-2*t)}return k.at(-1)[1]},lin=(...k)=>z=>{if(z<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(z<=k[i][0]){const[a,b]=k[i-1],[c,d]=k[i];return b+(d-b)*(z-a)/(c-a)}return k.at(-1)[1]};
 const RED='#a30d1c',WHITE='#dcdedd',BLK='#0b0b0d',GREY='#6f7477',DARK='#17181a';

 // half width of the body at a height and a place along the car
 const wz=key([757,290],[960,306],[1115,314],[1565,317],[1850,316],[1975,304]),wy=lin([140,14],[200,5],[292,1],[300,-2],[310,1],[372,0],[396,3],[440,9],[482,17],[670,68],[700,78]),X=(z,y)=>wz(z)-wy(y),belt=lin([1115,436],[1560,452],[1575,472],[1975,480]);
 const sheet=(b,c,nu,nv,f)=>{for(const e of E)add(b,grid(nu,nv,(u,v)=>{const[z,y,o=0]=f(u,v);return V(e*(X(z,y)+o),y,z)}),c)};
 // ---------- sides ----------
 const dr=y=>1562-(452-y)*.045;
 sheet('paint',RED,14,26,(u,v)=>{const y=184+(belt(1115+u*445)-184)*v;return[1120+(dr(y)-1120)*u,y,v===0?-5:0]});
 const CL='#1b1c1f',cx=1763,R=188,arch=z=>{const d=abs(z-cx);return d<R?148+sqrt(R*R-d*d):0},yw=lin([1550,392],[1640,404],[1975,420]),bot=z=>max(arch(z),z<cx?150:lin([1880,286],[1975,292])(z)),flare=(z,y)=>{const d=hypot(z-cx,y-148)-R;return y>150?13*Math.exp(-pow(d/34,2)):0};
 const zs=u=>{const a=1548,b=1575,c=1951,d=1975;return u<.12?a+(b-a)*u/.12:u<.92?cx-R*cos((u-.12)/.8*PI):c+(d-c)*(u-.92)/.08};
 sheet('paint',WHITE,90,16,(u,v)=>{let z=zs(u);const y=bot(z)+(yw(z)-bot(z))*v;if(z<1600)z=max(z,dr(y)+3);return[z,y,flare(z,y)]});
 sheet('paint',RED,30,10,(u,v)=>{const z0=1556+u*419,y=yw(z0)+(belt(z0)-yw(z0))*v;return[max(z0,dr(y)+3),y,(v===0?-3:0)+flare(z0,y)*.5]});
 for(const e of E){tube('paint',WHITE,Array.from({length:26},(_,i)=>{const a=PI*.755*i/25,z=cx-R*cos(a),y=148+R*sin(a);return V(e*(X(z,max(150,y))+flare(z,y+.1)),y<150?150:y,z)}),4,60);
  add('flat',grid(40,3,(u,v)=>V(e*(150+(X(cx,300)-146)*v),148+(R+3)*sin(PI*u),cx-(R+3)*cos(PI*u))),BLK);
  // sill, door gaps, crease, handle
  add('paint',grid(20,8,(u,v)=>{const a=-PI/2+PI*v,z=1112+u*462;return V(e*(296+17*cos(a)),164+18*sin(a),z)}),WHITE);
  tube('flat',BLK,Array.from({length:12},(_,i)=>{const y=184+268*i/11;return V(e*(X(1555,y)-1),y,dr(y)+2)}),2.4,20,6);tube('flat',BLK,Array.from({length:12},(_,i)=>{const y=184+252*i/11;return V(e*(X(1118,y)-1),y,1117)}),2.8,20,6);tube('flat',BLK,[V(e*(X(1120,184)-2),183,1120),V(e*(X(1340,184)-2),183,1340),V(e*(X(1548,184)-2),183,1548)],2.4,10,6);
  box('flat','#30070c',V(e*(X(1490,372)-3),374,1486),10,42,58,0,0,0,5);box('paint',RED,V(e*(X(1490,372)+2),380,1486),7,13,44,0,0,0,3);cyl('metal',GREY,V(e*(X(1510,346)-1),340,1500),5,5,5,0,PI/2);
  // door mirrors
  box('paint',RED,V(e*347,474,1140),64,58,44,0,e*.15,0,14);box('mirror','#aab4bb',V(e*349,474,1163),50,45,3,0,e*.15,0);tube('flat',BLK,[V(e*300,448,1140),V(e*330,458,1138)],9,3,8)}
 // fuel cap in its white recess, right side
 box('paint','#c6c9c8',V(X(1908,366)-1,364,1908),8,70,62,0,0,0,7);cyl('flat',DARK,V(X(1908,360)+8,358,1908),19,19,20,0,PI/2);box('flat',DARK,V(X(1908,360)+18,358,1908),8,10,34);
 // ---------- front without wings: inner panels, brace, battery box, pillar ----------
 box('flat',BLK,V(0,262,950),420,210,300);
 for(const e of E){box('flat','#101012',V(e*228,330,950),26,130,300);tube('flat','#151517',[V(e*262,318,764),V(e*276,356,800),V(e*280,372,866),V(e*280,370,960),V(e*276,346,1012),V(e*268,330,1040)],15,40,10);tube('flat','#1a1a1c',[V(e*250,368,775),V(e*266,392,900),V(e*280,424,1085)],9,16,8);for(const z of[862,952])box('metal','#8a7f70',V(e*284,372,z),24,34,9,0,0,0,3);
  add('flat',grid(30,3,(u,v)=>V(e*(150+106*v),148+184*sin(PI*(.08+.80*u)),907-184*cos(PI*(.08+.80*u)))),BLK);
  box('flat','#141416',V(e*262,318,1062),42,96,56,0,0,0,5);for(let i=0;i<4;i++)box('flat','#1d1d20',V(e*284,350-i*20,1062),4,9,46);
  box('paint','#5d0a13',V(e*276,300,1102),58,272,26,0,0,0,5);cyl('flat','#26282b',V(e*232,300,905),24,24,130,0,0,18);for(let i=0;i<6;i++)add('metal',new T.TorusGeometry(32*F,5*F,6,20),'#26282b',at(V(e*232,220+i*18,905),PI/2,0,0))}
 // bonnet with its two creases
 {const hw=key([742,284],[800,292],[1092,300]),top=key([738,398],[762,410],[1000,456],[1092,472]);add('paint',grid(44,44,(u,v)=>{const z=738+u*354,q=v*2-1,a=abs(q),w=hw(z),x=q*w,m=165-55*(1-u),b=8*(1-min(1,max(0,(abs(x)-m)/16)));return V(x,top(z)-22*pow(a,14)-8*a*a+b*min(1,u*5)-(u<.03?16*(1-u/.03):0),z)}),RED);
  for(const e of E)add('paint',grid(24,2,(u,v)=>{const z=742+u*350;return V(e*(hw(z)-1),top(z)-28-18*v,z)}),RED);box('flat',BLK,V(0,462,1096),570,16,34)}
 // ---------- nose ----------
 const nz=(x,y)=>738+46*pow(abs(x)/300,5)+(y-292)*.10;
 const face=(b,c,x0,x1,y0,y1,o=0,n=16)=>add(b,grid(n,3,(u,v)=>{const x=x0+(x1-x0)*u,y=y0+(y1-y0)*v;return V(x,y,nz(x,y)-o)}),c);
 face('flat',BLK,-284,284,292,392,-20,80);face('paint',RED,-296,296,380,400,3,90);face('paint',RED,-296,296,290,304,3,90);for(const e of E){face('paint',RED,e*128,e*140,300,384,3,3);face('paint',RED,e*287,e*298,296,390,2,3);
  add('paint',grid(8,3,(u,v)=>V(e*(297-1*u),290+108*v,nz(297,290+108*v)+u*34)),RED);
  // headlamp: bright bowl, ribbed glass, orange corner
  face('mirror','#e8ecee',e*142,e*262,306,378,-10,30);cyl('mirror','#f4f6f6',V(e*200,342,752),30,18,14,PI/2);add('lampglass',grid(14,8,(u,v)=>{const x=142+120*u,y=305+74*v;return V(e*x,y,nz(x,y)-6-7*sin(PI*u)*sin(PI*v))}),'#fff');for(let i=1;i<9;i++)face('lampglass','#fff',e*(142+i*13),e*(144+i*13),308,376,11,1);
  add('amber',grid(14,6,(u,v)=>{const x=264+25*u,y=304+76*v;return V(e*x,y,nz(x,y)-6)}),'#e87a12');face('flat',BLK,e*140,e*264,378,382,5,6);face('flat',BLK,e*140,e*264,302,306,5,6)}
 for(let i=0;i<5;i++)add('paint',grid(24,6,(u,v)=>{const x=-128+256*u,a=PI*v,y=314+i*15;return V(x,y+5*cos(a),nz(x,y)-3-8*sin(a))}),RED);
 // bumper: black upper lip, red skirt, wraps round the corners
 {const c=new T.CatmullRomCurve3([[-322,846],[-323,790],[-312,724],[-250,694],[-120,684],[0,681],[120,684],[250,694],[312,724],[323,790],[322,846]].map(([x,z])=>V(x,0,z))),sec=(b,co,p)=>add(b,grid(90,p.length-1,(u,v)=>{const q=c.getPoint(u),t=c.getTangent(u),[o,y]=p[Math.round(v*(p.length-1))];return new T.Vector3(q.x+t.z*o*F,y*F,q.z-t.x*o*F)}),co);
  sec('trim','#1b1c1f',[[-52,300],[-12,300],[2,297],[7,290],[8,280],[4,272],[4,266],[9,262],[10,252],[4,247]]);sec('paint',RED,[[4,247],[7,238],[7,222],[3,214]]);sec('flat',BLK,[[3,214],[-6,212],[-6,204],[1,202]]);sec('paint',RED,[[1,202],[-3,186],[-14,172],[-34,166]]);box('flat',BLK,V(0,214,760),560,80,70);for(const e of E){cyl('metal',GREY,V(e*150,160,730),14,14,40,PI/2);box('metal','#3a3c3f',V(e*60,164,726),40,22,30,0,0,0,4)}}
 // ---------- glasshouse ----------
 const ws=(q,t)=>{const x=(292-52*t)*q;return V(x,470+200*t,1094+194*t+26*q*q-26*(1-0))};
 add('glass',grid(20,8,(u,v)=>ws(u*2-1,v)),'#fff');for(const e of E){tube('paint',RED,[0,.33,.66,1].map(t=>ws(e*1.02,t)),12,16,10);tube('flat',BLK,[0,.5,1].map(t=>ws(e*.965,t)),6,12,8)}tube('flat',BLK,[-1,-.5,0,.5,1].map(q=>ws(q,.985)),11,20,8);tube('flat',BLK,[-1,-.5,0,.5,1].map(q=>ws(q,.02)),8,20,8);
 for(const x of[-150,60]){tube('flat',BLK,[V(x-20,476,1072),V(x+60,482,1064),V(x+150,484,1074)],3.4,12,6);tube('flat',BLK,[V(x+190,474,1078),V(x+66,486,1064)],4,6,6)}
 const quad=(b,c,p,o=0,nu=8,nv=8)=>{for(const e of E)add(b,grid(nu,nv,(u,v)=>{const z=(p[0][0]*(1-u)+p[1][0]*u)*(1-v)+(p[3][0]*(1-u)+p[2][0]*u)*v,y=(p[0][1]*(1-u)+p[1][1]*u)*(1-v)+(p[3][1]*(1-u)+p[2][1]*u)*v;return V(e*(X(z,y)+o),y,z)}),c)},line=(b,c,p,r,o=0)=>{for(const e of E)tube(b,c,p.map(([z,y])=>V(e*(X(z,y)+o),y,z)),r,(p.length-1)*8,7)};
 quad('glass','#fff',[[1132,438],[1552,452],[1545,660],[1300,660]],-3);line('flat',BLK,[[1130,440],[1215,548],[1300,658]],8,-2);line('flat',BLK,[[1300,660],[1545,660]],8,-2);line('flat',BLK,[[1545,660],[1553,455]],7,-1);line('flat',BLK,[[1125,439],[1553,453]],6,0);
 // red hoop behind the doors, then the soft top
 quad('paint',RED,[[1560,456],[1682,472],[1628,664],[1552,664]],0,8,10);
 quad('cloth',CL,[[1676,474],[1962,482],[1878,668],[1622,668]],3,16,12);quad('film','#aab2a8',[[1712,506],[1908,512],[1852,632],[1682,632]],6,8,8);line('cloth','#131417',[[1716,512],[1788,572],[1846,628]],13,3);line('cloth','#121214',[[1712,505],[1908,511]],5,5);line('cloth','#121214',[[1908,511],[1852,633]],5,5);line('cloth','#121214',[[1852,633],[1682,633]],5,5);line('cloth','#121214',[[1682,633],[1712,505]],5,5);
 {const rf=z=>key([1282,668],[1330,682],[1560,690],[1850,690],[1884,676])(z)-3*sin((z-1330)/110)**2;add('cloth',grid(50,28,(u,v)=>{const z=1280+u*606,q=v*2-1,a=abs(q),w=X(z,668)+6;return V(sign(q)*w*(1-pow(1-a,1.6)*1)*1||0,rf(z)-17*pow(a,5)-(a>.97?10:0),z)}),CL);
  // back panel with the big plastic window
  const bk=(q,t,o=0)=>V(q*(300-52*t),482+200*t,1968-84*t-14*(q*q)+o-(t>.96?10:0));add('cloth',grid(20,14,(u,v)=>bk(u*2-1,v)),CL);add('film',grid(24,14,(u,v)=>{const q=(u*2-1),r=v>.5?1-pow((v-.5)/.5,3)*.2:1;return bk(q*.83*r,.09+.77*v,6)}),'#8f9a94');for(const e of E)tube('cloth','#131417',[0,.33,.66,.98].map(t=>bk(e*.985,t,-4)),15,16,10);tube('cloth','#101012',[-1,-.5,0,.5,1].map(q=>bk(q,.985,-6)),13,20,8);tube('cloth','#17171a',[-1,-.5,0,.5,1].map(q=>bk(q,.02,2)),8,20,8);
  tube('cloth','#1d1d20',[[-.80,.1],[-.84,.5],[-.7,.84],[0,.88],[.7,.84],[.84,.5],[.8,.1]].map(([q,t])=>bk(q,t,7)),3,60,6);for(const e of E)tube('cloth','#17171a',[V(e*252,672,1290),V(e*252,676,1550),V(e*252,674,1870)],7,24,8)}
 // ---------- tail ----------
 const tz=(x,y)=>1977-22*pow(abs(x)/304,4)+(y>470?-(y-470)*.6:0)-(y<305?(305-y)*.6:0);const back=(b,c,x0,x1,y0,y1,o=0,n=12,m=6)=>add(b,grid(n,m,(u,v)=>{const x=x0+(x1-x0)*u,y=y0+(y1-y0)*v;return V(x,y,tz(x,y)+o)}),c);
 add('paint',grid(48,24,(u,v)=>{const x=-264+528*u,y=286+196*v,a=max(abs(x)-52,abs(y-392)-66),d=a<-10?-7:a<0?-7*(-a/10):0;return V(x,y,tz(x,y)+d)}),RED);for(const[x,y]of[[-22,412],[22,412],[-22,352],[22,352]])cyl('flat',BLK,V(x,y,1972),4,4,6,PI/2);
 back('paint',RED,-304,304,404,482,-1,30,4);back('flat',BLK,-300,300,480,494,2,20,2);
 for(const e of E){tube('flat',BLK,[V(e*264,290,1972),V(e*264,390,1973),V(e*264,478,1968)],2.4,10,6);back('amber','#d8690f',e*268,e*305,368,404,4,6,3);back('lampglass2','#c9c4b4',e*268,e*305,340,368,4,6,3);back('tail','#b10f18',e*268,e*305,298,340,4,6,3);for(const[b,c,y0,y1]of[['amber','#d8690f',368,404],['lampglass2','#c9c4b4',340,368],['tail','#b10f18',298,340]])add(b,grid(4,3,(u,v)=>{const y=y0+(y1-y0)*v,z=1938+u*24;return V(e*(X(z,y)+3+u*0),y,z)}),c);cyl('flat',BLK,V(e*118,470,1978),11,11,16,PI/2)}
 box('paint','#8a0c18',V(-178,424,1986),92,34,20,0,0,0,7);box('flat','#2c060a',V(-178,408,1990),70,8,16);cyl('metal','#b9bec2',V(-236,446,1976),8,8,6,PI/2);
 // bare frame, silencer and tow bar where the rear bumper used to be
 box('flat',BLK,V(0,250,1880),470,70,150);box('metal',GREY,V(0,262,1972),470,16,18);for(const e of E){box('metal',GREY,V(e*218,246,1966),52,52,60,0,0,0,5);cyl('flat',BLK,V(e*222,246,1998),10,10,4,PI/2)}
 add('metal',new T.CapsuleGeometry(33*F,250*F,8,20),'#7d8284',at(V(-20,232,1938),0,0,PI/2));tube('metal','#83888a',[V(120,232,1938),V(175,244,1962),V(210,214,1972),V(150,206,1984),V(60,228,1990),V(-30,214,1990),V(-120,222,1984),V(-190,204,1984)],11,60,10);tube('metal','#6a6f72',[V(-190,204,1984),V(-236,190,1996),V(-262,178,2016)],14,14,12);
 box('trim','#141416',V(0,190,2002),250,34,30,0,0,0,4);box('trim','#141416',V(0,188,2026),44,30,36,0,0,0,4);cyl('trim','#141416',V(0,206,2038),9,12,26);ball('metal','#8d9194',V(0,226,2038),15);for(const e of E)tube('trim','#141416',[V(e*112,190,2000),V(e*116,220,1930)],10,4,8);
 // ---------- inside ----------
 box('flat','#101113',V(0,170,1420),560,40,760);box('flat','#1b1c1f',V(0,440,1172),520,80,90,.1,0,0,14);box('flat','#0d0e10',V(-140,484,1160),150,26,60,.2,0,0,10);box('flat','#121315',V(0,300,1700),480,240,60);
 for(const e of E){box('seat','#33363a',V(e*138,262,1430),170,60,190,-.08,0,0,22);box('seat','#33363a',V(e*138,390,1540),164,230,54,.2,0,0,22);box('seat','#2b2e32',V(e*138,540,1572),96,64,36,.16,0,0,14)}
 add('flat',new T.TorusGeometry(66*F,7*F,10,40),'#222326',at(V(-140,452,1262),-.5,0,0));cyl('flat','#222326',V(-140,446,1256),20,20,20,PI/2-.5);for(const a of[.2,PI-.2,PI*1.5])box('flat','#222326',V(-140+36*cos(a),452+34*sin(a),1262+17*sin(a)),60,12,8,0,0,a);tube('flat','#222326',[V(-140,440,1250),V(-140,400,1190)],8,3,8);tube('flat',BLK,[V(0,250,1330),V(6,330,1345)],5,4,6);ball('flat',BLK,V(6,338,1346),12);box('flat',BLK,V(0,610,1318),92,28,10,0,0,0,5);
 // ---------- chassis ----------
 for(const e of E)box('flat',BLK,V(e*150,150,1335),36,40,1180);for(const z of[907,1763]){cyl('flat','#1a1b1d',V(0,148,z),17,17,560,0,PI/2);ball('flat','#222427',V(z>1000?40:-50,146,z),46);for(const e of E)tube('metal','#3c4043',[V(e*200,150,z+30),V(e*170,290,z+46)],10,4,8)}cyl('flat','#1a1b1d',V(10,150,1335),11,11,800,PI/2);

 // ---------- lettering ----------
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;{const x=cv.getContext('2d'),S=(cx,cy,k,st)=>{x.save();x.translate(cx,cy);x.scale(k,k);x.beginPath();[[0,-50],[48,-17],[30,-5],[0,-26],[-12,-17],[48,24],[0,50],[-48,17],[-30,5],[0,26],[12,17],[-48,-24]].forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();if(st){x.lineWidth=7;x.lineJoin='round';x.strokeStyle='#e8d8b0';x.stroke()}else{x.fillStyle='#f4f6f7';x.fill();x.lineWidth=3;x.strokeStyle='#5d6264';x.stroke()}x.restore()};
  x.fillStyle='#dfe3e6';x.textBaseline='middle';x.font='900 118px Arial,Helvetica,sans-serif';x.save();x.translate(8,70);x.scale(.86,1);x.fillText('SUZUKI',0,0,600);x.restore();x.font='italic 900 104px Arial,Helvetica,sans-serif';x.fillText('JLX',560,70,230);x.font='italic 900 96px Arial,Helvetica,sans-serif';x.fillText('VITARA',8,210,400);S(560,210,1.5);S(760,210,1.5,1);x.fillStyle='#e9d9a8';x.fillRect(8,300,480,8);x.fillStyle='#f1efe8';x.fillRect(8,316,480,10)}
 const art=new T.CanvasTexture(cv);art.colorSpace=T.SRGBColorSpace;art.anisotropy=8;const dec=[],decal=(u0,v0,u1,v1,f,n=6)=>{const P=[],U=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=2;j++){const p=f(i/n,1-j/2);P.push(p.x,p.y,p.z);U.push((u0+(u1-u0)*i/n)/1024,1-(v0+(v1-v0)*j/2)/512);if(i<n&&j<2){const a=i*3+j;I.push(a,a+1,a+3,a+3,a+1,a+4)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();dec.push(g)};
 const tl=(x0,x1,y0,y1)=>(u,v)=>{const x=x0+(x1-x0)*u,y=y0+(y1-y0)*v;return V(x,y,tz(x,y)+3)};decal(0,10,500,130,tl(-250,-92,308,348));decal(552,10,800,130,tl(170,248,308,346));decal(0,296,492,330,tl(-262,-60,292,303));decal(0,296,492,330,tl(20,262,292,303));
 decal(484,130,636,290,(u,v)=>{const x=-21+42*u,y=322+44*v;return V(x,y,nz(x,y)-15)});
 for(const e of E){const sd=(z0,z1,y0,y1)=>(u,v)=>{const z=e<0?z0+(z1-z0)*u:z1-(z1-z0)*u,y=y0+(y1-y0)*v;return V(e*(X(z,y)+2.5),y,z)};decal(0,156,400,264,sd(1134,1226,274,300));decal(684,130,836,290,sd(1622,1664,498,548))}

 // ---------- materials: photo-like paint with dried mud low down ----------
 const D={vertexColors:true,side:T.DoubleSide},NO='varying vec3 vO;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
 const muddy=(m,k,amt,grain='')=>{m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');s.fragmentShader=NO+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float md=0.;{float hy=vO.y,sp=ns(vO*vec3(60.,46.,60.))*.55+ns(vO*150.)*.45,bl=ns(vO*vec3(9.,7.,9.));md=smoothstep(.42,.86,sp*.62+bl*.36+${amt.toFixed(2)}-hy*.95);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.10,.062)*(.7+.6*sp),md*.88);${grain}}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,md);').replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>').replace('material.clearcoat = clearcoat;','material.clearcoat = clearcoat*(1.-md);')};m.customProgramCacheKey=()=>'vit'+k;return m};
 const M={paint:muddy(new T.MeshPhysicalMaterial({roughness:.34,metalness:.12,clearcoat:.8,clearcoatRoughness:.12,...D}),'p',.42),flat:muddy(new T.MeshStandardMaterial({roughness:.75,...D}),'f',.34),trim:muddy(new T.MeshStandardMaterial({roughness:.55,...D}),'t',.36),metal:muddy(new T.MeshStandardMaterial({roughness:.48,metalness:.75,...D}),'m',.34),
  cloth:muddy(new T.MeshStandardMaterial({roughness:.82,...D}),'c',-.4,'diffuseColor.rgb*=.75+.5*ns(vO*320.)*ns(vO*vec3(24.,18.,24.))+.15;diffuseColor.rgb+=.012*ns(vO*14.);'),seat:muddy(new T.MeshStandardMaterial({roughness:.95,...D}),'s',-.4,'diffuseColor.rgb*=.7+.6*ns(vO*260.);'),
  mirror:new T.MeshStandardMaterial({roughness:.08,metalness:1,...D}),glass:new T.MeshPhysicalMaterial({color:'#1b2422',roughness:.04,transparent:true,opacity:.42,clearcoat:1,side:T.DoubleSide,depthWrite:false}),film:new T.MeshPhysicalMaterial({roughness:.3,clearcoat:.5,clearcoatRoughness:.25,transparent:true,opacity:.72,depthWrite:false,...D}),lampglass:new T.MeshPhysicalMaterial({color:'#f2f6f4',roughness:.08,transparent:true,opacity:.24,clearcoat:1,side:T.DoubleSide,depthWrite:false}),
  amber:new T.MeshPhysicalMaterial({roughness:.18,clearcoat:1,emissive:'#5a2200',emissiveIntensity:.35,...D}),lampglass2:new T.MeshPhysicalMaterial({roughness:.2,clearcoat:1,...D}),tail:new T.MeshPhysicalMaterial({roughness:.16,clearcoat:1,emissive:'#7a0508',emissiveIntensity:.7,...D}),
  decal:new T.MeshStandardMaterial({map:art,roughness:.35,metalness:.4,transparent:true,alphaTest:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}),rubber:muddy(new T.MeshStandardMaterial({roughness:.86,...D}),'r',.2,'diffuseColor.rgb*=.8+.4*ns(vO*50.);'),rim:muddy(new T.MeshStandardMaterial({roughness:.42,metalness:.55,...D}),'w',.10)};
 const car=new T.Group(),body=new T.Group(),wheels=[];car.add(body);const clear=['glass','film','lampglass','decal'],mesh=(g,m,p)=>{const o=new T.Mesh(g,M[m]);o.castShadow=!clear.includes(m);o.receiveShadow=true;if(m==='glass')o.renderOrder=3;if(m==='film')o.renderOrder=2;p.add(o);return o};
 for(const k in bins){const g=mergeGeometries(bins[k]);if(k==='glass'||k==='lampglass')g.deleteAttribute('color');mesh(g,k,body)}mesh(mergeGeometries(dec),'decal',body);
 // ---------- 33 inch mud tyres on steel wheels ----------
 const ty=[],ri=[],lath=(p,n=64)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0]*F,q[1]*F)),n).rotateZ(PI/2);
 ty.push(tint(lath([[88,-44],[94,-54],[112,-59],[128,-57],[137,-50],[139,-30],[140,0],[139,30],[137,50],[128,57],[112,59],[94,54],[88,44]]),'#17171a'));
 const N=22;for(let i=0;i<N;i++){const a=i/N*2*PI;for(const e of E){const o=e>0?0:PI/N;ty.push(tint(new T.BoxGeometry(27*F,11*F,(i%2?27:22)*F).rotateY(e*.34).translate(e*15*F,143*F,0).rotateX(a+o),'#1e1e21'),tint(new T.BoxGeometry(25*F,13*F,24*F).rotateZ(-e*.16).translate(e*43*F,140*F,0).rotateX(a+o+PI/N),'#1c1c1f'),tint(new T.BoxGeometry(9*F,24*F,20*F).rotateZ(e*.3).translate(e*55*F,125*F,0).rotateX(a+o+PI/N),'#1a1a1d'))}}
 const RG='#6b7074';ri.push(tint(lath([[90,-46],[94,-49],[90,-52],[84,-49],[79,-30],[70,-16],[70,16],[79,30],[84,49],[90,52],[94,49],[90,46]]),RG));
 for(const e of E){const s=new T.Shape();s.absarc(0,0,76*F,0,2*PI);for(let i=0;i<8;i++){const a=i/8*2*PI,h=new T.Path(),p=(r,d)=>[cos(a+d)*r*F,sin(a+d)*r*F];h.moveTo(...p(44,-.17));h.lineTo(...p(63,-.25));h.quadraticCurveTo(...p(69,0),...p(63,.25));h.lineTo(...p(44,.17));h.closePath();s.holes.push(h)}ri.push(tint(new T.ExtrudeGeometry(s,{depth:4*F,bevelEnabled:true,bevelSize:1.5*F,bevelThickness:2*F,bevelSegments:2,curveSegments:8}).rotateY(PI/2).translate(e*12*F,0,0),RG));
  ri.push(tint(new T.LatheGeometry([[0,26],[15,25],[17,22],[18,4],[36,2],[38,-2]].map(q=>new T.Vector2(q[0]*F,q[1]*F)),28).rotateZ(-e*PI/2).translate(e*12*F,0,0),'#9aa0a3'));for(let i=0;i<5;i++){const a=i/5*2*PI;ri.push(tint(new T.CylinderGeometry(4.5*F,4.5*F,12*F,6).rotateZ(PI/2).translate(e*20*F,cos(a)*28*F,sin(a)*28*F),'#b4b9bc'))}}
 ri.push(tint(new T.CylinderGeometry(69*F,69*F,14*F,28).rotateZ(PI/2),'#0b0b0c'));
 const tyG=mergeGeometries(ty),riG=mergeGeometries(ri);for(const z of[907,1763])for(const e of E){const p=new T.Group(),w=new T.Group();p.position.copy(V(e*326,148,z));p.add(w);mesh(tyG,'rubber',w);mesh(riG,'rim',w);p.userData={w,front:z<1000,r:148*F};car.add(p);wheels.push(p)}
 if(self.__count)for(const k in bins)console.log(k,bins[k].reduce((a,g)=>a+g.attributes.position.count/3,0)|0);
 return{car,body,wheels,mats:Object.values(M)}}
