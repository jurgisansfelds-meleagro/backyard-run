import'./online.js';import'./visits.js';
// Family players and score tables. Everything is kept on this phone first and,
// where the page can reach the shared database, sent to it so every phone shows the same tables.
//   players/<id>          {name, at}
//   scores/<id>.<track>.3 {p: player id, w: track id, t: time in seconds of the best run, c: car, v: 3, at, a: things collected in the mission of that track}
// v is the season: raising it starts empty tables on every phone, because records of an older season are ignored.
import{GOALS}from'./missions.js';
const $=i=>document.getElementById(i),KEY='family1',NAME=14;
// a clean, quick run on each track, in seconds: worth 1000 points
const PAR={winter:56.5,yard:79,workshop:52.5,kitchen:48.5,living:48,green:53,patio:48.7,cellar:50,forest:48},V=3;
export const NUT=10,points=(w,t,a=0)=>Math.round(1000*(PAR[w]||50)/t)+NUT*(a||0);
// the better of two runs on one track: more points, and with equal points the quicker one
const worth=s=>points(s.w,+s.t,+s.a),better=(x,y)=>worth(x)-worth(y)||y.t-x.t;
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
const btn=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.type='button';b.onclick=fn;return b};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim().slice(0,NAME),nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const HUES=[355,150,212,42,285,185,18,325],hue=id=>HUES[[...id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%HUES.length];
const bauble=p=>{const b=el('span','bb',[...p.name][0]?.toUpperCase()||'?');b.style.setProperty('--h',hue(p.id));b.setAttribute('aria-hidden','true');return b};

export function family({worlds,onPlayer}){
 let me=null,cache={},pend={},players=[],rows=[],status='wait',db=null,ready=0,busy=false,timer,again=false,view=null;
 try{const d=JSON.parse(localStorage[KEY]);me=d.me||null;cache=d.cache||{};pend=d.pend||{}}catch{}
 const save=()=>{try{localStorage[KEY]=JSON.stringify({me,cache,pend})}catch{}};
 // what the tables show: the shared copy plus whatever this phone has not sent yet
 function merge(){const all={...cache};for(const k in pend){const v=pend[k];if(v===null)delete all[k];else if(!(k[0]==='s'&&all[k]&&better(all[k],v)>=0))all[k]=v}
  players=[];rows=[];const known=new Map;
  for(const k in all)if(k.startsWith('players/')){const n=clean(all[k]?.name);if(n){const p={id:k.slice(8),name:n,at:+all[k].at||0};players.push(p);known.set(p.id,p)}}
  players.sort((a,b)=>a.at-b.at);
  for(const k in all)if(k.startsWith('scores/')){const s=all[k],p=known.get(s?.p),t=+s?.t;if(p&&s.v===V&&t>5&&t<3600&&worlds.some(w=>w.id===s.w))rows.push({p,w:s.w,t,a:Math.min(99,Math.max(0,+s.a|0)),c:String(s.c??'').slice(0,20)})}
  if(me&&!known.has(me)&&ready===3)me=null;
  save();chip();view?.()}
 const cur=()=>players.find(p=>p.id===me)||null;
 function put(k,v){pend[k]=v;merge();flush()}
 async function flush(){if(busy||!db||ready!==3||status==='read')return;busy=true;clearTimeout(timer);
  try{for(const k of Object.keys(pend)){const v=pend[k],d=db.doc(k);
    if(v===null){await d.delete();delete cache[k]}
    else{let old;if(k[0]==='s')old=(await d.get()).data();if(old&&better(old,v)>=0)cache[k]=old;else{await d.set(v);cache[k]=v}}
    if(pend[k]===v)delete pend[k]}
   busy=false;merge();if(Object.keys(pend).length)flush();else set('on')}
  catch(e){busy=false;if(e?.code==='invalid_argument')set('read');else{if(['revoked','not_granted','capability_disabled'].includes(e?.code))set('off');timer=setTimeout(flush,15000)}merge()}}
 const set=s=>{if(status!==s){status=s;view?.()}};
 async function connect(){const slow=setTimeout(()=>status==='wait'&&set('off'),10000);
  try{db=await self.claude?.use?.('db')}catch{}
  if(!db){clearTimeout(slow);return set('none')}
  [['players',1],['scores',2]].forEach(([c,bit])=>db.collection(c).onSnapshot(s=>{
   if(s.metadata.fromCache&&!(ready&bit)&&s.empty)return;
   if(!s.metadata.fromCache){for(const k in cache)if(k.startsWith(c+'/'))delete cache[k];ready|=bit}
   for(const d of s.docs)cache[c+'/'+d.id]=d.data();
   if(ready===3){clearTimeout(slow);if(status!=='read')set('on')}
   merge();flush()},()=>{clearTimeout(slow);set('off')}))}
 addEventListener('online',flush);

 // ---- the panel
 const sh=$('sh'),body=$('shb'),title=$('sht');let back=null;
 const open=(t,v)=>{if(sh.hidden)back=document.activeElement;title.textContent=t;sh.hidden=false;view=v;body.replaceChildren();v();body.scrollTop=0;title.focus({preventScroll:true})};
 function close(){sh.hidden=true;view=null;body.replaceChildren();back?.focus?.({preventScroll:true})}
 $('shx').onclick=close;for(const n of['keydown','keyup'])sh.addEventListener(n,e=>{e.stopPropagation();if(n==='keydown'&&e.key==='Escape')close()});
 const LIVE={wait:'Connecting to the family scores…',on:'Shared live with the whole family',
  off:'No connection right now. Scores are kept on this phone and sent later.',
  none:'Scores are only on this phone. To share them, open the game from the family link.',
  read:'You can see the family scores, but yours stay on this phone.'};
 const live=()=>{const p=el('p','lv '+status,LIVE[status]);p.setAttribute('role','status');return p};
 function chip(){const p=cur(),c=$('who');c.replaceChildren(...(p?[bauble(p),el('span','nm',p.name)]:[el('span','nm','Add player')]));c.setAttribute('aria-label',p?'Player: '+p.name+'. Change player':'Add player')}
 function pick(id,then){const ch=me!==id;me=id;merge();if(ch)onPlayer(cur());close();then?.()}

 function choose(then,edit=false){open(edit?'Edit players':"Who's playing?",()=>{
   const list=el('div','pl');for(const p of players){const n=new Set(rows.filter(r=>r.p===p).map(r=>r.w)).size;
    const b=btn('pc',()=>edit?form(then,p):pick(p.id,then),bauble(p),el('span','nm',p.name),el('small','',edit?'Rename or remove':n?n+' of '+worlds.length+' tracks':'No races yet'));if(p.id===me)b.setAttribute('aria-current','true');list.append(b)}
   if(!edit)list.append(btn('pc add',()=>form(then),el('span','bb plus','+'),el('span','nm','New player')));
   const foot=el('div','ft');if(players.length)foot.append(btn('ln',()=>choose(then,!edit),edit?'Done':'Edit players'));body.replaceChildren(list,foot,live())})}

 function form(then,p){open(p?'Edit player':'New player',()=>{});view=null;
  const inp=el('input');inp.id='pname';inp.maxLength=NAME;inp.autocomplete='off';inp.enterKeyHint='done';inp.value=p?.name||'';
  const lab=el('label','','Name');lab.htmlFor='pname';const err=el('p','er');err.setAttribute('role','alert');
  const ok=btn('big',()=>f.requestSubmit(),p?'Save':then?'Save and race':'Save'),f=el('form','fm',lab,inp,err,ok);
  f.onsubmit=e=>{e.preventDefault();const n=clean(inp.value);if(!n){err.textContent='Type a name first.';return inp.focus()}
   if(players.some(q=>q!==p&&q.id!==p?.id&&q.name.toLowerCase()===n.toLowerCase())){err.textContent=n+' is already on the list. Go back and tap the name.';return}
   if(p){put('players/'+p.id,{name:n,at:p.at});return choose(then,true)}
   // the same new name typed on two phones gives the same player
   const base='p'+[...new TextEncoder().encode(n.toLowerCase())].map(b=>b.toString(16).padStart(2,'0')).join('');let id=base,i=2;while(players.some(q=>q.id===id))id=base+'-'+i++;
   put('players/'+id,{name:n,at:Date.now()});pick(id,then)};
  body.replaceChildren(f);
  if(p){let sure=false;const d=btn('ln red',()=>{if(!sure){sure=true;d.textContent='Tap again to remove '+p.name+' and all their times, on every phone';return}
    for(const r of rows)if(r.p.id===p.id)pend['scores/'+p.id+'.'+r.w+'.'+V]=null;if(me===p.id){me=null;onPlayer(null)}put('players/'+p.id,null);choose(then,players.length>0)},'Remove player');f.append(d)}
  f.append(btn('ln',()=>choose(then,!!p),'Back'));inp.focus()}

 const track=w=>rows.filter(r=>r.w===w).sort((a,b)=>better(b,a));
 const total=()=>players.map(p=>{const m=rows.filter(r=>r.p===p);return{p,n:m.length,s:m.reduce((a,r)=>a+worth(r),0)}}).filter(r=>r.n).sort((a,b)=>b.s-a.s);
 let tab='all';
 function scores(at){tab=at||tab;open('Family scores',()=>{
   const keep=$('tabs')?.scrollLeft,tb=el('div');tb.id='tabs';tb.setAttribute('role','group');tb.setAttribute('aria-label','Score table');
   for(const[id,n]of[['all','Total'],...worlds.map(w=>[w.id,w.name])]){const b=btn('tb',()=>{tab=id;view()},n);b.setAttribute('aria-pressed',tab===id);tb.append(b)}
   const all=tab==='all',R=all?total():track(tab),t=el('table'),h=el('tr');for(const x of['','Player',all?'Tracks':'Time','Points'])h.append(el('th','',x));t.append(el('thead','',h));
   const tbd=el('tbody');R.forEach((r,i)=>{const nm=el('td','',bauble(r.p),el('span','nm',r.p.name));if(!all)nm.append(el('small','',r.c+(r.a?', '+r.a+' '+GOALS[r.w].things:'')));
    const tr=el('tr',r.p.id===me?'me':'',el('td','rk r'+(i+1),String(i+1)),nm,el('td','',all?r.n+' of '+worlds.length:r.t.toFixed(2)+' s'),el('td','',String(all?r.s:worth(r))));tbd.append(tr)});t.append(tbd);
   const nt=el('p','nt',!R.length?(all?'The tables start fresh. Pick a player and be the first.':'Nobody has raced this track yet. The first run takes first place.'):all?'Total adds up your points from all '+worlds.length+' tracks, so every new track counts.':'Best run of each player: '+NUT+' points each for '+GOALS[tab].done+', and more for a faster run.');
   const vis=el('p','nt');if(all)self.visits?.().then(x=>vis.textContent=x);body.replaceChildren(tb,...(R.length?[t]:[]),nt,live(),vis);const on=tb.querySelector('[aria-pressed=true]');if(keep!=null)tb.scrollLeft=keep;if(on.offsetLeft<tb.scrollLeft||on.offsetLeft+on.offsetWidth>tb.scrollLeft+tb.clientWidth)tb.scrollLeft=on.offsetLeft-18})}

 $('who').onclick=()=>choose();
 merge();connect();
 return{choose,scores,close,get open(){return!sh.hidden},get player(){return cur()},get again(){return again},set again(v){again=v},
  best(w){return rows.find(r=>r.p.id===me&&r.w===w)??null},
  // returns where this player now stands on the track
  record(w,t,c,a=0){const p=cur();if(!p)return null;t=Math.round(t*100)/100;const b=this.best(w),n={w,t,a};if(!b||better(n,b)>0)put('scores/'+p.id+'.'+w+'.'+V,{p:p.id,w,t,c,v:V,at:Date.now(),...(a?{a}:{})});const L=track(w);return{place:nth(L.findIndex(r=>r.p.id===p.id)+1),of:L.length}}}}
