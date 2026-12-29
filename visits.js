// Counts how many different phones opened the page and how many started a race. One random number per phone is stored,
// nothing else: no name, place or device details. Browsers that cannot remember the number are not counted.
import{DB_URL}from'./config.js';
const root=DB_URL.replace(/\/+$/,'')+'/count/',skip=!DB_URL||navigator.webdriver;
let id=null,done={};try{id=localStorage.visit;if(!/^[a-z0-9]{16}$/.test(id)){id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>(b%36).toString(36)).join('');localStorage.visit=id}done=JSON.parse(localStorage.visitDone||'{}')}catch{id=null}
const has=k=>fetch(root+k+'/'+id+'.json',{cache:'no-store'}).then(r=>r.ok?r.json():null);
async function add(k){if(skip||!id||done[k])return;try{const r=await fetch(root+k+'/'+id+'.json',{method:'PUT',body:'true'});if(r.ok||await has(k)){done[k]=1;localStorage.visitDone=JSON.stringify(done)}}catch{}}
const size=async k=>{const r=await fetch(root+k+'.json?shallow=true',{cache:'no-store'});if(!r.ok)throw 0;return Object.keys(await r.json()||{}).length};
self.visits=async()=>{try{const[o,p]=await Promise.all([size('opened'),size('played')]);return'Opened on '+o+(o===1?' phone':' phones')+', raced on '+p+'.'}catch{return''}};
add('opened');
let sent=false;const look=()=>{if(!sent&&document.body.classList.contains('playing')){sent=true;add('played')}};new MutationObserver(look).observe(document.body,{attributes:true,attributeFilter:['class']});look();
