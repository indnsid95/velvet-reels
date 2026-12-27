/* ---------- updates (only for a copy you host yourself, such as on GitHub Pages) ---------- */
// The first visit stores every file on the device, so the game also works offline. Then, every few minutes, the page
// asks the server whether any file has changed. If one has, it shows the "New update" window.
// A new tag alone doesn't count. GitHub gives every file a new one with each upload, and its servers stamp the same upload a second or so apart,
// so tags less than a minute apart are the same upload, and after that the contents must really differ.
// Nothing needs a version number: pushing changed files to GitHub is enough.
{
const FILES=['./','index.html','engine.js','music.js','data.js','game.js','update.js',...(window.GOOGLE_CONFIG?['google-config.js','google.js','firebase.js','signin.html']:[]),'manifest.webmanifest','icon-192.png','icon-512.png','fonts/fonts.css',...['barlow-600','barlow-800','cinzel-900','limelight-400'].map(n=>`fonts/${n}.woff2`),...['atlas','city','red','blue','green','gold','dunes','sea','deep','snow','lava','jungle','space','fx'].map(n=>`img/${n}.webp`)];
const STORE='velvet-reels',APP=window.VelvetApp,ok=!APP&&!!document.querySelector('link[rel=manifest]')&&!window.claude&&'serviceWorker'in navigator&&'caches'in window&&/^https?:$/.test(location.protocol),dlg=document.getElementById('udlg');
let later=0;
const tag=r=>(r.headers.get('etag')||r.headers.get('last-modified')||'').replace(/^W\//,'').replace(/-gzip|-br/,'');
const date=r=>Date.parse(r.headers.get('last-modified')||'')||0;
// The ?u= part gets past copies that GitHub's servers can keep for ten minutes after an upload.
const get=async(f,how)=>{const r=await fetch(`${f}?u=${Date.now()}`,how);if(!r.ok)throw Error(f);return r};
// Everything is downloaded before anything is stored, so a dropped connection can't leave half an update behind.
async function store(all){const c=await caches.open(STORE),got=await Promise.all(FILES.map(async f=>{if(!all&&await c.match(f))return;const r=await get(f,{cache:'reload'});return[f,new Response(await r.blob(),{headers:r.headers})]}));for(const g of got)if(g)await c.put(...g)}
const same=async(a,b)=>{const[x,y]=(await Promise.all([a.arrayBuffer(),b.arrayBuffer()])).map(v=>new Uint8Array(v));return x.length===y.length&&x.every((v,i)=>v===y[i])};
async function changed(){const c=await caches.open(STORE);
 const odd=await Promise.all(FILES.map(async f=>{const old=await c.match(f);if(!old)return false;const now=await get(f,{method:'HEAD',cache:'no-store'});return tag(now)&&tag(now)!==tag(old)&&!(date(now)&&date(old)&&date(now)<date(old)+60000)}));
 for(const f of FILES.filter((_,i)=>odd[i])){const now=await get(f,{cache:'reload'}),copy=now.clone();if(!await same(await c.match(f),now))return true;await c.put(f,new Response(await copy.blob(),{headers:copy.headers}))}
 return false}
const idle=()=>!document.querySelector('dialog[open]')&&document.getElementById('bonus').hidden&&!/Stop|Nudge/.test(document.getElementById('go').textContent);
// "Later" is remembered on the device, so closing and reopening the game doesn't ask again for a day.
const LATER='velvet-reels-later',DAY=24*60*60*1000,wait=()=>{try{const t=+localStorage.getItem(LATER)||0;return Math.max(later,t)}catch(e){return later}};
// One look at the server at a time, shared by the automatic check and the Update button.
let looking=null;const find=()=>looking||(looking=changed().finally(()=>{looking=null}));
// The Update button in the lobby. ask() says whether there is an update; the button ignores an earlier "Later".
const chk=document.getElementById('chk'),toast=document.getElementById('toast');let toastT=0;
const tell=t=>{toast.textContent=t;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),6000)};
function manual(ask){chk.hidden=false;chk.onclick=async()=>{chk.disabled=true;toast.classList.remove('on');try{if(!navigator.onLine)throw 0;if(await ask()){if(!document.querySelector('dialog[open]'))dlg.showModal()}else tell('You have the newest version. Just uploaded one? Give it a few minutes, then check again.')}catch(e){tell('Could not check for an update. Check your connection and try again.')}chk.disabled=false}}
let busy=false;
async function check(){if(busy||document.hidden||!navigator.onLine||Date.now()<wait()||dlg.open)return;busy=true;try{if(await find()){while(!idle())await new Promise(r=>setTimeout(r,1500));if(!dlg.open&&Date.now()>=wait())dlg.showModal()}}catch(e){}busy=false}
if(ok){
 manual(find);
 navigator.serviceWorker.register('sw.js').catch(()=>{});
 store(false).then(()=>setTimeout(check,3000)).catch(()=>{});
 setInterval(check,3*60*1000);document.addEventListener('visibilitychange',check);
 dlg.addEventListener('close',()=>{later=Date.now()+DAY;try{localStorage.setItem(LATER,later)}catch(e){}});
 const b=document.getElementById('upd');b.onclick=async()=>{b.disabled=true;b.textContent='Updating...';try{await store(true);try{localStorage.removeItem(LATER)}catch(e){}location.reload()}catch(e){b.disabled=false;b.textContent='No connection. Try again'}};
}
// The Android app looks at the project's newest GitHub release instead. Android asks the player before it installs.
if(APP&&APP.repo()){
 let url='';const ask=async()=>{const r=await fetch(`https://api.github.com/repos/${APP.repo()}/releases/latest`);if(!r.ok)throw Error(r.status);const j=await r.json(),n=+(/^build-(\d+)$/.exec(j.tag_name)||[])[1],a=(j.assets||[]).find(x=>/\.apk$/.test(x.name));if(!(n>APP.build())||!a)return false;url=a.browser_download_url;dlg.querySelector('p').textContent='Hey, there’s a new update. Tap Update now, then open the file when it finishes downloading. Your money and level stay the same.';return true};
 const look=async()=>{if(document.hidden||!navigator.onLine||Date.now()<later||dlg.open)return;try{if(!await ask())return;const show=()=>{if(dlg.open||Date.now()<later)return;idle()?dlg.showModal():setTimeout(show,1500)};show()}catch(e){}};
 manual(ask);
 setTimeout(look,3000);setInterval(look,30*60*1000);document.addEventListener('visibilitychange',look);
 dlg.addEventListener('close',()=>{later=Date.now()+30*60*1000});document.getElementById('upd').onclick=()=>{dlg.close();APP.update(url)};
}
}
