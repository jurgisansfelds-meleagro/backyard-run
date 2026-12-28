// Shared family scores for the website version: one Firebase Realtime Database, no sign-in.
// The family code is only in the link (…/#family=code) and is remembered on the phone. It is never stored in these files.
import{DB_URL}from'./config.js';
const m=/family=([\w-]{8,64})/.exec(location.hash);let code=m?.[1]||null;
try{if(code)localStorage.familyCode=code;else code=localStorage.familyCode||null}catch{}
const enc=k=>k.replace(/\./g,','),dec=k=>k.replace(/,/g,'.');
function open(){
 const root=DB_URL.replace(/\/+$/,'')+'/fam/'+code,url=k=>root+'/'+k.split('/').map(p=>encodeURIComponent(enc(p))).join('/')+'.json';
 const call=async(k,o)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(url(k),{...o,signal:c.signal,cache:'no-store'});if(!r.ok)throw{code:r.status===401||r.status===403?'not_granted':'unavailable'};return await r.json()}finally{clearTimeout(t)}};
 const snap=(id,d)=>({id,exists:!!d,data:()=>d??undefined,metadata:{fromCache:false}}),subs=[];let tree=null;
 const tell=()=>{for(const s of subs){const c=tree?.[s.c]||{},docs=Object.keys(c).map(k=>snap(dec(k),c[k]));s.f({docs,empty:!docs.length,metadata:{fromCache:false}})}};
 const at=(path,v,merge)=>{const p=path.split('/').filter(Boolean);if(!p.length&&!merge){tree=v||{};return}
  tree||={};let o=tree;const last=merge?null:p.pop();for(const k of p)o=(o[k]&&typeof o[k]==='object')?o[k]:(o[k]={});
  if(merge)for(const k in v)v[k]===null?delete o[k]:o[k]=v[k];else v===null?delete o[last]:o[last]=v};
 let es;function listen(){es=new EventSource(root+'.json');for(const[n,mg]of[['put',false],['patch',true]])es.addEventListener(n,e=>{const d=JSON.parse(e.data);at(d.path,d.data,mg);tell()});
  const lost=()=>{for(const s of subs)s.e?.({code:'unavailable'})};
  es.addEventListener('cancel',()=>{es.close();lost();setTimeout(listen,60000)});
  es.onerror=()=>{lost();if(es.readyState===2)setTimeout(listen,15000)}}
 return{doc:k=>({get:async()=>snap(k,await call(k)),set:v=>call(k,{method:'PUT',body:JSON.stringify(v)}),delete:()=>call(k,{method:'DELETE'})}),
  collection:c=>({onSnapshot(f,e){subs.push({c,f,e});if(!es)listen();else if(tree)tell()}})}}
let db;self.claude={use:async n=>n==='db'&&DB_URL&&code?db||=open():null};
