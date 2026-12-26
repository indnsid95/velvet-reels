/* ---------- updates (only for a copy you host yourself, such as on GitHub Pages) ---------- */
// The first visit stores every file on the device, so the game also works offline. Then, every few minutes, the page
// asks the server whether any file has changed. If one has, it shows the "New update" window.
// Nothing needs a version number: pushing changed files to GitHub is enough.
{
const FILES=['./','index.html','engine.js','music.js','data.js','game.js','update.js','manifest.webmanifest','icon-192.png','icon-512.png',...['atlas','city','red','blue','green','gold','dunes','sea','deep','snow','lava','jungle','space'].map(n=>`img/${n}.webp`)];
const STORE='velvet-reels',WATCH=FILES.filter(f=>f!=='./'),ok=!!document.querySelector('link[rel=manifest]')&&!window.claude&&'serviceWorker'in navigator&&'caches'in window&&/^https?:$/.test(location.protocol),dlg=document.getElementById('udlg');
let later=0;
const tag=r=>(r.headers.get('etag')||r.headers.get('last-modified')||'').replace(/^W\//,'').replace(/-gzip|-br/,'');
async function store(all){const c=await caches.open(STORE);await Promise.all(FILES.map(async f=>{if(!all&&await c.match(f))return;const r=await fetch(f,{cache:'reload'});if(!r.ok)throw Error(f);await c.put(f,r)}))}
async function changed(){const c=await caches.open(STORE);const a=await Promise.all(WATCH.map(async f=>{const old=await c.match(f);if(!old)return false;const now=await fetch(f,{method:'HEAD',cache:'no-store'});return now.ok&&tag(now)&&tag(old)&&tag(now)!==tag(old)}));return a.includes(true)}
const idle=()=>!document.querySelector('dialog[open]')&&document.getElementById('bonus').hidden&&!/Stop|Skip/.test(document.getElementById('go').textContent);
async function check(){if(document.hidden||!navigator.onLine||Date.now()<later||dlg.open)return;try{if(await changed()){const show=()=>{if(dlg.open)return;idle()?dlg.showModal():setTimeout(show,1500)};show()}}catch(e){}}
if(ok){
 navigator.serviceWorker.register('sw.js').catch(()=>{});
 store(false).then(()=>setTimeout(check,3000)).catch(()=>{});
 setInterval(check,3*60*1000);document.addEventListener('visibilitychange',check);
 dlg.addEventListener('close',()=>{later=Date.now()+30*60*1000});
 const b=document.getElementById('upd');b.onclick=async()=>{b.disabled=true;b.textContent='Updating...';try{await store(true);location.reload()}catch(e){b.disabled=false;b.textContent='No connection. Try again'}};
}
}
