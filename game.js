{
const $=i=>document.getElementById(i),KEY='lobster-pier-v1',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL=['#e0101e','#0a7cff','#ff8a00','#a020f0','#00a86b','#ff2d95','#1fbf2f','#c96a00','#00a9c7','#d4145a'],UN=['','K','M','B','T','Q','Qi','Sx','Sp','Oc','No','Dc'];
// Full dollars up to ten million, then $12.3B style.
function usd(n){n=Math.floor(n);if(n<1e7)return'$'+n.toLocaleString('en-US');let k=Math.min(UN.length-1,Math.floor(Math.log10(n)/3+1e-9)),v=n/1000**k;const d=v<10?2:v<100?1:0;return'$'+(Math.floor(v*10**d+1e-6)/10**d).toLocaleString('en-US')+UN[k]}
const rest=ms=>new Promise(r=>setTimeout(r,ms)),img=(n,cls='')=>{const i=ATLAS.n.indexOf(n);return`<i class="p ${cls}" style="background-position:${i%ATLAS.c/(ATLAS.c-1)*100}% ${Math.floor(i/ATLAS.c)/(ATLAS.r-1)*100}%"></i>`};
const okN=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&Math.floor(n)===n,okBet=n=>okN(n)&&n>=10&&Math.abs([1,2,5].map(d=>Math.log10(n/d)).reduce((a,x)=>Math.min(a,Math.abs(x-Math.round(x))),1))<1e-9;
const ladder=max=>{const a=[];for(let p=10;p<=max;p*=10)for(const d of[1,2,5])if(d*p<=max)a.push(d*p);return a};
const level=p=>1+Math.floor(p/10),gift=l=>{const x=500*1.12**(l-1),p=10**Math.max(0,Math.floor(Math.log10(x))-1);return Math.round(x/p)*p},refillOf=()=>Math.max(2500,gift(level(st.plays)));
const fresh=()=>({v:3,bal:5000,bet:20,plays:0,free:0,fb:20,fw:0,snd:true,m:0,lv:1,mus:true,fav:[],stuck:null,pots:{},jp:[0,0,0],jt:0,era:0,t:0});
let st=fresh(),view_='lobby',tab='all',busy=false,auto=0,timer=0,cut=null,stopNow=false,pend=0,grid=[];
const M=()=>MACH[st.m],D=()=>MODELS[M().md],cell=(s,x='')=>`<span class="c ${s}" data-x="${x}">${img(M().art[s])}</span>`;
const bonusName=m=>BON[m.label][1];
/* 3-reel extras: a glass pig or a gold pot that fills with part of every bet. The buffalo and train machines have their own scenes instead. */
const PIGS=['Piggy bank','Vegas','Luxury','Fruit','Music','Racing','High roller','Tropical','Winter','Wild'],HERD=['Buffalo','Wild West'];
const fillOf=m=>MODELS[m.md].c!==3||HERD.includes(m.label)?'':PIGS.includes(m.label)?'pig':'pot';
const FX=['pig0','pig1','pig2','pig3','pig4','pot0','pot1','pot2','pot3','pot4','run0','run1','loco','face','crate'],fx_=(n,c='')=>{const i=FX.indexOf(n);return`<i class="x ${c}" style="background-position:${i%4/3*100}% ${Math.floor(i/4)/3*100}%"></i>`};
const POTMIN=5,POTODDS=60,EVODDS=m=>HERD.includes(m.label)?20:35;
/* growing jackpots (sizes and odds are in engine.js): 1% of each bet goes to the Minor, 1.5% to the Major and 2.5% to the Grand, kept in cents */
const JR=[1,1.5,2.5],JN=['Minor','Major','Grand'];let jv=[0,0,0],jt=JTOP,potv=0,won=0,lastK=[];
const jpOf=i=>JX[i]*jt+Math.floor(jv[i]/100);
// Jackpots are written out in full up to a billion, because $50,000,000 looks like more than $50M.
const jusd=n=>n<1e9?'$'+Math.floor(n).toLocaleString('en-US'):usd(n);
const jtxt=i=>{const n=JX[i]*jt+jv[i]/100;return n<1e5?'$'+(Math.floor(n*100+1e-6)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):jusd(n)};
const winM=n=>{won=n;$('mw').textContent=usd(n);$('mw').parentNode.classList.toggle('hot',n>0)};

/* ---------- saving: this device, the account, and backup codes ---------- */
let dbdoc=null,cloudOk=false,cloudAt=0,dirty=false,sending=false,sendT=0,before=null,waiting=null;
const okState=s=>!!s&&typeof s==='object'&&[s.bal,s.plays,s.free,s.fw,s.era,s.t].every(okN)&&okBet(s.bet)&&okBet(s.fb)&&s.free<=5000&&s.plays<1e9;
// Saves from the first version could hold a bet in a game that is gone now: hand it back.
const clean=s=>{const o=fresh();for(const k in o)if(k!=='v'&&k!=='lv'&&s[k]!==undefined)o[k]=s[k];for(const g of[s.dig,s.hand])if(g&&okN(g.bet))o.bal+=g.bet;
 o.snd=!!o.snd;o.mus=o.mus!==false;o.m=Number.isInteger(o.m)&&MACH[o.m]&&MACH[o.m].need<=o.plays?o.m:0;o.lv=okN(s.lv)&&s.lv>0?Math.min(s.lv,level(o.plays)):level(o.plays);o.fav=Array.isArray(o.fav)?[...new Set(o.fav.filter(i=>Number.isInteger(i)&&MACH[i]))]:[];
 const d=MODELS[MACH[o.m].md];
 // Firestore-style stores refuse arrays inside arrays, so stuck wilds are kept as "reel-row" words.
 o.stuck=o.free&&d.f==='stick'&&Array.isArray(o.stuck)?o.stuck.filter(x=>/^\d-\d$/.test(x)&&+x[0]<d.c&&+x[2]<d.r):null;if(d.ev&&o.free)o.free=0;
 // pots: machine number -> dollars inside. jp: cents that bets have added to the Minor, Major and Grand.
 const q={};if(o.pots&&typeof o.pots==='object')for(const k in o.pots)if(MACH[k]&&fillOf(MACH[k])&&okN(o.pots[k]))q[k]=o.pots[k];o.pots=q;o.jp=Array.isArray(o.jp)&&o.jp.length===3&&o.jp.every(okN)?o.jp.slice():[0,0,0];
 // jt: the biggest bet this player has ever been able to make. It sets the size of the jackpots and never goes down.
 if(!okN(o.jt))o.jt=0;return o};
const newer=(a,b)=>a.era!==b.era?a.era>b.era:a.plays!==b.plays?a.plays>b.plays:a.t>b.t;
function save(){st.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}dirty=true;clearTimeout(sendT);sendT=setTimeout(send,1500);if(hook.changed)hook.changed()}
const hook=window.VelvetSave={get:()=>clean(st),fine:okState,clean,idle:()=>!busy&&!auto,usd,level,changed:null,
 // Take in progress made on another device. Stays on the same screen unless free spins changed hands.
 put(s,whole){const o=st,m=st.m;if(!whole&&s.free===o.free){s=clean({...s,m});s.stuck=o.stuck;st=s;pend=0;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}purse();if(view_==='lobby'){const x=$('grid').scrollLeft;if(o.plays!==s.plays||String(o.fav)!==String(s.fav)){lobby();$('grid').scrollLeft=x}}ui()}else load(s)}};
async function send(){if(waiting)adopt();if(!dbdoc||!cloudOk||!dirty||sending||waiting)return; // never write over an account save not yet taken in
 sending=true;dirty=false;try{await dbdoc.set(clean(st));cloudAt=Date.now()}catch(e){dirty=true;clearTimeout(sendT);sendT=setTimeout(send,15000)}sending=false;where();if(dirty&&cloudAt){clearTimeout(sendT);sendT=setTimeout(send,1500)}}
addEventListener('visibilitychange',()=>{if(document.hidden)send()});
function adopt(){if(!waiting||busy||auto)return;const s=waiting;waiting=null;if(newer(s,st)){load(s);dirty=false}else if(newer(st,s)){dirty=true;send()}}
async function cloud(){try{const c=window.claude;if(!c||!c.use)return;const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;
 dbdoc=db.doc('data/users/'+id+'/pier');dbdoc.onSnapshot(s=>{if(s.metadata&&s.metadata.fromCache)return;cloudOk=true;const d=s.exists?s.data():null;if(d&&okState(d)){waiting=clean(d);if(!newer(st,waiting)&&!cloudAt)cloudAt=waiting.t;adopt()}else if(!s.exists&&st.t){dirty=true;send()}where()},()=>{cloudOk=false;where()})}catch(e){}}
function where(){if(hook.where)return;$('where').textContent=cloudOk?`Saves by itself to your Claude account${cloudAt?', last at '+new Date(cloudAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):''}. Sign in to the same account on a new phone, tablet or laptop and it picks up where you left off.`:'Right now this is saving on this device only. Make a backup below if you plan to switch devices.'}
const pack=()=>'PIER1.'+btoa(JSON.stringify(clean(st)));
function unpack(t){try{const m=String(t).match(/PIER1\.([A-Za-z0-9+/=\s]+)/),s=JSON.parse(atob(m[1].replace(/\s/g,'')));return okState(s)?clean(s):null}catch(e){return null}}
function load(s){clearTimeout(timer);auto=0;st=s;pend=0;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}go(st.free?'table':view_);purse()}

/* ---------- sound and display ---------- */
let ac;
function tone(f,d=.12,at=0,type='triangle',v=.12){if(!st.snd)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
/* one tune for the lobby and one for each machine; it starts on the first tap, because browsers block it before that */
let band=null,playing='';
function song(){if(!touched)return;if(!st.snd||!st.mus||document.hidden){if(band)band.stop();playing='';return}tone(1,.001,0,'sine',.0001);if(!ac)return;band=band||new Band(ac);const T=view_==='table',k=T?'m'+st.m:'lobby';if(k===playing)return;playing=k;band.start(STYLE[T?M().label:'lobby'],T?st.m+1:0,T?.3:.22)}
let touched=false;for(const e of['pointerdown','keydown'])addEventListener(e,()=>{if(!touched){touched=true;song()}},true);addEventListener('visibilitychange',song);
const tune=(a,gap=.09)=>a.forEach((f,i)=>{tone(f,.3,i*gap);tone(f*2,.2,i*gap,'sine',.05)}),UP=[523,659,784,1047],WOW=[523,659,784,1047,1319,1568,2093],buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const shown=()=>Math.max(0,st.bal-pend),purse=n=>{$('bal').textContent=$('mc').textContent=usd(n===undefined?shown():n)};
const say=(a,b='')=>{const s=document.createElement('span');s.textContent=a+(b?' ':'');if(b){const x=document.createElement('b');x.textContent=b;s.append(x)}$('msg').replaceChildren(s)};
let glowT=0,toastT=0;const glow=()=>{$('bulbs').classList.add('win');clearTimeout(glowT);glowT=setTimeout(()=>$('bulbs').classList.remove('win'),2400)},toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),3600)};
// Money counting up, and the pause after it. A tap anywhere jumps to the final amount, and one more tap ends the pause.
// rush: the player tapped, so the same money isn't counted a second time in the purse.
const quick=new Set();let rush=false,eat=false;
const hurry=()=>{if(!quick.size)return false;rush=true;for(const f of[...quick])f();return true};
const ramp=(ms,f)=>calm?(f(1),Promise.resolve()):new Promise(res=>{const t0=performance.now();let end=false;const done=()=>{if(!end){end=true;quick.delete(done);f(1);res()}},s=t=>{if(end)return;const k=Math.max(0,(t-t0)/ms);if(k>=1)return done();f(1-(1-k)**2);requestAnimationFrame(s)};quick.add(done);requestAnimationFrame(s);setTimeout(done,ms+400)});
const hold=ms=>new Promise(res=>{const done=()=>{clearTimeout(t);quick.delete(done);res()},t=setTimeout(done,ms);quick.add(done)});
// The tap that ends a count does nothing else, unless it is on the Spin or Auto Spin button. Otherwise it could change the bet by accident.
addEventListener('pointerdown',e=>{eat=hurry()&&!e.target.closest('#go,#a')},true);
addEventListener('click',e=>{if(eat&&e.detail){e.stopPropagation();e.preventDefault()}eat=false},true);
async function banner(head,win,rain){rush=false;const[h,p]=$('big').firstChild.children;h.textContent=head;p.textContent=win?usd(0):'';$('big').classList.add('on');
 if(rain&&!calm)$('rain').innerHTML=Array.from({length:30},()=>`<div style="left:${Math.random()*94}%;animation-delay:${(Math.random()*1.5).toFixed(2)}s">${img('K')}</div>`).join('');
 if(win)await ramp(1500,k=>p.textContent=usd(win*k));await hold(!win?1300:rush?450:1000);$('big').classList.remove('on');setTimeout(()=>$('rain').innerHTML='',1600)}
async function count(from,win){glow();const w0=won;await ramp(rush?1:Math.min(1300,500+win/20),k=>{purse(from+win*k);winM(w0+Math.floor(win*k))});winM(w0+win);pend=Math.max(0,pend-win);purse()}
function ui(){const f=st.free>0,lock=busy||auto>0||f,b=f?st.fb:st.bet,lv=level(st.plays),l=$('lvl');l.children[1].textContent=lv;l.lastChild.firstChild.style.width=st.plays%10*10+'%';l.setAttribute('aria-label',`Level ${lv}, ${10-st.plays%10} spins to the next`);
 for(const b of $('sound').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.s===(!st.snd?'off':st.mus?'all':'fx'));$('back').hidden=view_==='lobby';$('sethome').hidden=view_!=='lobby';$('settip').hidden=view_==='lobby';$('back').disabled=busy||auto>0||f;document.body.classList.toggle('free',f&&view_==='table');
 const low=shown()<refillOf()/5&&!busy&&!f;$('offer').hidden=!low;$('lobby').classList.toggle('low',low);if(low)$('offer').innerHTML=`${img('cash')}<span>Low on money? Get ${usd(refillOf())}</span>`;
 if(view_==='lobby')return;$('go').firstChild.textContent=busy||auto?'Stop':f?'Free':'Spin';$('a').textContent=auto?'Stop auto':'Auto Spin';$('a').classList.toggle('on',auto>0);$('bv').textContent=usd(b);$('pick').disabled=lock;
 $('less').disabled=lock||st.bet<=10;$('more').disabled=lock||!ladder(shown()).some(x=>x>st.bet);$('min').disabled=$('less').disabled;$('max').disabled=$('more').disabled;$('b').disabled=busy;
 if(!busy){st.jt=Math.max(JTOP,st.jt,ladder(shown()).pop()||0);jt=st.jt;jv=st.jp.slice();potv=st.pots[st.m]||0}for(let i=0;i<3;i++)$('j'+i).textContent=jtxt(i);$('mb').textContent=usd(b);chart(b,f);scene();$('fav').classList.toggle('on',st.fav.includes(st.m));$('fav').setAttribute('aria-pressed',st.fav.includes(st.m))}

/* ---------- lobby ---------- */
const RING=['var(--m0)','var(--m1)','var(--m2)','var(--m3)'],TABS=[['all','All'],['open','Open'],['three','Classic 3-reel'],['fav','Favorites'],...TH.map((t,i)=>['t'+i,t[0]])];
const ORDER=[...MACH].sort((a,b)=>a.need-b.need||(a.need?b.i-a.i:a.i-b.i));
function lobby(){const L=ORDER.filter(m=>tab==='all'||(tab==='open'?m.need<=st.plays:tab==='three'?MODELS[m.md].c===3:tab==='fav'?st.fav.includes(m.i):'t'+m.t===tab));
 $('grid').innerHTML=L.map(m=>{const ok=m.need<=st.plays;return`<button class="tile ${ok?'':'shut'} ${MODELS[m.md].c===3?'sq':''}" data-i="${m.i}" ${ok?'':'aria-disabled="true"'}><span class="med" style="--a:${m.a};--b:${m.b};--r:${RING[m.ring]}">${img(m.icon)}</span>${ok?'':'<svg class="lk" viewBox="0 0 40 40" aria-hidden="true"><path fill="none" stroke="#e6edf8" stroke-width="5" d="M12 20v-7q0-8 8-8t8 8v7"/><rect x="6" y="18" width="28" height="19" rx="4" fill="#ffc933" stroke="#7a4a08"/><path fill="#3a1512" d="M18 24h4v7h-4z"/></svg>'}${st.fav.includes(m.i)?'<svg class="fv" viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 3-2 7-10 13z"/></svg>':''}<b class="${m.name.length>14&&m.name.length<19?'ln':''}">${m.name}</b><small>${ok?(MODELS[m.md].c===3?'3 reels, auto slide':bonusName(m)):'Level '+level(m.need)}</small></button>`}).join('');
 $('none').hidden=!!L.length;$('chips').innerHTML=TABS.map(([k,n])=>`<button data-k="${k}" class="${k===tab?'on':''}" aria-pressed="${k===tab}">${n}</button>`).join('')}
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=$('chips').scrollLeft;tab=b.dataset.k;lobby();$('chips').scrollLeft=x;$('grid').scrollLeft=0;tone(520,.06)};
$('grid').onclick=e=>{const b=e.target.closest('.tile');if(!b)return;const m=MACH[b.dataset.i];if(m.need>st.plays){toast(`${m.name} opens at level ${level(m.need)}. That is ${m.need-st.plays} more spins.`);tone(180,.15);return}st.m=m.i;save();tone(660,.1);go('table')};
$('grid').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){$('grid').scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
let sx=0;function go(v){if(view_==='lobby')sx=$('grid').scrollLeft;view_=v;clearTimeout(timer);const T=v==='table';$('lobby').hidden=T;$('table').hidden=!T;$('dday').hidden=!T;if(T){enter();ui();fit()}else{lobby();$('grid').scrollLeft=sx}ui();song()}
$('back').onclick=()=>go('lobby');

/* ---------- fit any screen ---------- */
// Some tablets count the strip behind the system buttons as part of the screen. So the layout goes by the space the game really gets,
// and a machine that would still be too tall is scaled down until all of it shows.
// Trying sizes is slow on phones, so the pictures are hidden meanwhile and each answer is remembered.
const fits={};
function fit(){const A=$('app'),h=A.clientHeight;if(!h)return;document.documentElement.style.setProperty('--dh',h/100+'px');const T=$('table'),r=$('rig');if(T.hidden)return;
 const W=T.clientWidth,H=T.clientHeight,land=W>H&&innerHeight<=600,low=land?640:345,cap=land?.97:.94,
  put=(w,z)=>{w?T.style.setProperty('--w',w+'px'):T.style.removeProperty('--w');r.style.setProperty('--z',z);return T.scrollHeight<=H&&T.scrollWidth<=W+1};
 const key=[W,H,innerHeight<=600,D().c,D().r,fillOf(M())||M().label,$('sign').offsetHeight,document.fonts.status].join(),old=fits[key];
 if(old){put(...old);if(T.scrollHeight<=H&&T.scrollWidth<=W+1)return}
 T.classList.add('sizing');let now=[0,1];
 // keep the normal size when it fits; otherwise weigh a wider machine against smaller lettering
 if(!put(0,1)||r.offsetWidth<Math.min(low,W*.9)){let best=0,bw=low,bz=.45,first=0;let lo=0,hi=23;while(lo<hi){const m=lo+hi>>1,z=1-m*.025,top=Math.min(land?1300:900,W*cap/z);top<low&&z>.45||!put(Math.min(low,top),z)?lo=m+1:hi=m}
  for(let z=+(1-lo*.025).toFixed(3);z>.4&&!(first&&z<first-.15);z=+(z-.025).toFixed(3)){const top=Math.min(land?1300:900,W*cap/z);if(top<low&&z>.45)continue;let a=Math.max(Math.min(low,top),best*.985/z**2.5),b=top;if(a>b||!put(a,z))continue;while(b-a>12){const m=(a+b)/2;put(m,z)?a=m:b=m}first=first||z;const s=a*z**2.5;if(s>best*.985){best=Math.max(best,s);bw=a;bz=z}}now=[bw,bz];put(bw,bz)}
 T.classList.remove('sizing');fits[key]=now}
new ResizeObserver(()=>fit()).observe($('app'));addEventListener('orientationchange',()=>setTimeout(fit,300));

/* ---------- a machine ---------- */
const INFO={free:'Classic line wins',expand:'Wilds grow to fill the whole reel',multi:'Wilds multiply line wins by up to 5',drop:'Winners drop away for chain wins up to 5 times',stick:'Wilds stick during free spins',nudge:'Match the middle row, and close reels slide into a win'};
const bonusLine=m=>{const d=MODELS[m.md];return`Bonus wheel with ${bonusName(m)}, ${d.n} free spins${d.x>1?` paying ${d.x} times`:''} and the jackpot game`};
const reelHTML=(c,x='')=>`<div class="reel"><div class="strip">${c.map(s=>cell(s,x)).join('')}</div></div>`;
function paint(g,x=''){grid=g;const w=$('win');w.classList.toggle('wm',!!x);w.innerHTML=g.map(c=>reelHTML(c,x)).join('')+`<div id="shade"></div><div id="stuck"></div><svg id="lines" viewBox="0 0 ${g.length*10} ${g[0].length*10}" preserveAspectRatio="none" aria-hidden="true"></svg>`;w.classList.remove('dim');stick()}
function stick(){const d=D();$('stuck').innerHTML=(st.stuck||[]).map(x=>`<span style="left:${x[0]/d.c*100}%;width:${100/d.c}%;top:${x[2]/d.r*100}%;height:${100/d.r}%">${img(M().art.L)}</span>`).join('')}
// The gold band shows where nudge machines pay. It lifts in free spins, when every line counts.
const lane=free=>$('win').classList.toggle('mid',D().f==='nudge'&&!free);
// 3-reel machines show what three of each symbol pays at the current bet, like the chart on a real machine.
const short=n=>n>=1e5&&n<1e6?'$'+Math.floor(n/1e3)+'K':n>=1e6&&n<1e7?'$'+Math.floor(n/1e4)/100+'M':usd(n);
function chart(b,f){const d=D(),m=M(),on=d.c===3;$('table').classList.toggle('three',on);$('chart').hidden=!on;if(!on)return;const x=f?d.x:1,one=(k,t,l)=>`<div role="listitem" data-k="${k}" class="${lastK.includes(k)?'won':''}" aria-label="${l}"><span>${img(m.art[k]).repeat(3)}</span><b>${t}</b></div>`;
 $('chart').innerHTML=Object.keys(d.P).map(k=>{const v=d.P[k][0]*b/10*x;return one(k,short(v),`Three in a row pays ${usd(v)}`)}).join('')+one('H','Wheel','Three bonus symbols across the middle spin the bonus wheel')}
const chartWin=ks=>{lastK=ks;chart(st.free?st.fb:st.bet,st.free>0)};
/* the scene above the reels on 3-reel machines */
let sceneK='';
function scene(){const m=M(),k=fillOf(m),on=D().c===3,b=st.free?st.fb:st.bet;$('scene').hidden=!on;if(!on){sceneK='';return}
 const l=potv<=0?0:Math.min(4,1+Math.floor(potv/(b*3.5))),key=st.m+k+l;if(key!==sceneK){const same=sceneK.startsWith(st.m+k);sceneK=key;$('art').className=k||(m.label==='Buffalo'?'herd':'train');
  $('art').innerHTML=k?fx_(k+l,'live'):m.label==='Buffalo'?fx_('face','b1')+fx_('face','b2')+fx_('face','b0'):`<s></s><s></s><s></s>${fx_('loco','b0')}`;if(same&&k&&!calm)$('art').firstChild.animate([{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:400,easing:'ease-out'})}
 $('potv').hidden=$('pots').hidden=!k;if(k){$('potv').textContent=usd(potv);$('pots').textContent=k==='pig'?'Bursts for up to 10 times this':'Spills up to 10 times this'}else{$('pots').hidden=false;$('pots').textContent=m.label==='Buffalo'?'Stampede can hit any time':'Runaway train can hit any time'}}
// coins hop into the pig or pot when a bet goes in
function feed(){if(calm||$('scene').hidden||!fillOf(M()))return;for(let i=0;i<3;i++){const c=document.createElement('span');c.className='coin';c.style.cssText=`left:${38+i*9}%;animation-delay:${i*.09}s`;c.innerHTML=img('K');$('art').append(c);setTimeout(()=>c.remove(),900)}tone(1500,.04,.3,'square',.02);tone(1900,.04,.4,'square',.02)}
async function burst(n){const k=fillOf(M()),el=$('art').querySelector('.live');tune([300,340,390,440,500,560],.12);buzz([40,40,40,40,40,40,120]);if(el){el.classList.add('shake');await rest(calm?0:950);el.classList.remove('shake')}
 if(!calm){const r=$('art').getBoundingClientRect(),h=document.createElement('div');h.className='boom';h.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px`;h.innerHTML=Array.from({length:44},(_,i)=>{const a=Math.random()*6.28,d=90+Math.random()*260;return`<span style="--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d-120}px;animation-delay:${(Math.random()*.25).toFixed(2)}s">${k==='pig'&&i%4===0?'<u></u>':img('K')}</span>`}).join('');document.body.append(h);setTimeout(()=>h.remove(),2000)}
 tone(90,.5,0,'sawtooth',.2);potv=0;sceneK='';scene();tune(WOW);await banner(k==='pig'?'The pig burst!':'The pot spilled over!',n,true)}
function enter(){lane(st.free>0);const m=M(),d=D();$('dday').style.cssText=`background-image:url(img/${m.bg}.webp);filter:hue-rotate(${m.hue}deg)`;$('rig').style.setProperty('--metal',RING[m.ring]);$('win').style.setProperty('--cell',5*d.r+'/'+3*d.c);$('gname').textContent=m.name;$('feat').textContent=INFO[d.f]+'. '+bonusLine(m)+'.';
 lastK=[];won=st.free?st.fw:0;winM(won);sceneK='';let idle;do idle=play(d,false);while(idle.mult||idle.nudge||idle.scat>2);paint(idle.land);st.free?say(`${st.free} free spins waiting.`,'Tap Free.'):say(d.c===3?'Match 3 across the middle.':'Match 3 or more from the left.')}
const wait=ms=>new Promise(r=>{const t=setTimeout(r,ms);cut=()=>{clearTimeout(t);r()}});
async function reels(next,x){const d=D(),w=$('win');w.classList.remove('dim','wm');$('lines').innerHTML='';stick();const strips=[...document.querySelectorAll('.strip')],ends=[],runs=[];let seen=0,extra=0;
 strips.forEach((el,i)=>{const need=d.c===3?2:2;if(seen>=need&&!calm)extra+=800;const n=15+i*6+Math.round(extra/50),S=d.S[i],fill=Array.from({length:n},()=>S[rnd(S.length)]),ms=calm?0:620+i*(d.c===3?330:200)+extra;seen+=next[i].filter(s=>s==='H').length;ends.push(ms);
  // one spare symbol sits above the window so the landing bounce never shows a gap
  const R=d.r,N=n+2*R+1,at=c=>`translateY(${-c/N*100}%)`;el.innerHTML=['M',...next[i],...fill,...grid[i]].map(s=>cell(s)).join('');el.style.transform=at(1);
  if(ms)runs.push(el.animate([{transform:at(n+R+1),easing:'cubic-bezier(.45,0,.8,.6)'},{transform:at(n*.8+R+1),offset:.16,easing:'cubic-bezier(.25,.5,.5,1)'},{transform:at(.8),offset:1-170/ms,easing:'ease-in-out'},{transform:at(1)}],{duration:ms,fill:'both'}))});
 let past=0;for(let i=0;i<strips.length;i++){await wait(ends[i]-past);past=ends[i];if(stopNow)break;tone(120+i*14,.1,0,'square',.07);tone(1900,.03,0,'square',.025);buzz(12);if(next[i].includes('H'))tune([880,1175],.07)}
 cut=null;runs.forEach(a=>a.cancel());paint(next,x)}
const cellAt=(c,r)=>document.querySelectorAll('.strip')[c].children[r];
function mark(hs,scat){const w=$('win'),L=linesOf(D());w.classList.add('dim');hs.forEach(h=>{for(let i=0;i<h.len;i++)cellAt(i,L[h.n][i]).classList.add('hit')});if(scat)grid.forEach((c,i)=>c.forEach((s,j)=>s==='H'&&cellAt(i,j).classList.add('hit')));
 $('stuck').innerHTML='';$('lines').innerHTML=hs.map(h=>{const p=L[h.n].slice(0,h.len).map((y,x)=>`${x*10+5},${y*10+5}`).join(' ');return`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="${p}" stroke="#fff" stroke-width="7" opacity=".9"/><polyline points="${p}" stroke="${COL[h.n]}" stroke-width="4"/></g>`}).join('')}
async function fall(step,next){const T=calm?0:300;document.querySelectorAll('.hit i').forEach(e=>{if(T)e.animate([{transform:'scale(1.1)',opacity:1},{transform:'scale(0) rotate(60deg)',opacity:0}],{duration:T,fill:'forwards'})});tone(700,.2,0,'sine');await rest(T);paint(next);
 if(!calm){step.from.forEach((c,i)=>c.forEach((src,r)=>{if(src!==r)cellAt(i,r).animate([{transform:`translateY(${(src-r)*100}%)`},{transform:'translateY(4%)',offset:.85},{transform:'none'}],{duration:260+90*(r-src),easing:'ease-in',delay:i*35,fill:'backwards'})}));await rest(620)}tone(130,.1,0,'square',.07)}
const names=(h,m)=>h.length>1?`${h.length} lines pay`:'Line pays';

/* slide: when one reel is a single step from a match, it lights up and moves into place by itself. */
async function push(o){const R=D().r,st_=document.querySelectorAll('.strip')[o.c],reel=st_.parentNode,old=grid[o.c],nw=o.grid[o.c],N=R+2,spare=drawSym(D(),o.c);reel.classList.add('slide');tune([660,880],.1);await rest(calm?350:420);
 // one spare symbol sits past the end, so the little bounce never shows a gap
 st_.innerHTML=(o.d>0?[...old,nw.at(-1),spare]:[spare,nw[0],...old]).map(s=>cell(s)).join('');const a=o.d>0?0:-2,b=-1,at=x=>`translateY(${x/N*100}%)`;
 if(!calm){for(let i=0;i<5;i++)tone(330+i*70,.09,i*.09,'triangle',.07);await st_.animate([{transform:at(a)},{transform:at(b)}],{duration:620,easing:'cubic-bezier(.45,0,.3,1.25)',fill:'both'}).finished}tone(130,.1,0,'square',.08);buzz(25);paint(o.grid)}

/* ---------- bonus rounds ---------- */
// Three bonus symbols spin the wheel. Slices are drawn at their true odds. The result is settled and saved first, then played out.
const SL=[['game',10],['cash',5,2],['free',10],['jack',5],['game',10],['cash',5,5],['free',10],['jack',5],['cash',5,3],['game',10],['cash',5,10],['jack',5],['free',10],['cash',5,8]];
// Every theme has its own round: kind, title, picture, what to do. Each kind is worth 10 bets on average.
const BON={Vegas:['match','High stakes match'],Jewels:['pick','Crack the safes','vault0','Open safes until you find Collect.'],'High roller':['climb','Dice run','dice','Keep rolling until your luck runs out.'],Fruit:['pick','Fruit harvest','grapes','Pick fruit until you find Collect.'],Egypt:['pick','Tomb raid','urn','Open urns until you find Collect.'],
 Olympus:['climb','Climb Olympus','bolt','Climb until the storm stops you.'],Pirates:['pick','Buried treasure','chest','Open chests until you find Collect.'],Ocean:['pick','Pearl dive','pearl','Open shells until you find Collect.'],'Wild West':['train','Train heist','crate','Pick a crate. Cash moves you to the next car. Collect ends the ride.'],Space:['climb','Rocket run','rocket','Fly higher until the fuel runs out.'],
 Fortune:['hold','Golden fortune','cashcoin'],Irish:['climb','Rainbow climb','pot','Climb the rainbow until it fades.'],Winter:['pick','Gift pile','gift','Unwrap gifts until you find Collect.'],Spooky:['match','Midnight match'],Music:['hold','Gold records','vinyl'],Racing:['climb','Victory lap','tire','Keep passing until the flag drops.'],Magic:['match','Crystal vision'],
 Medieval:['climb','Storm the castle','sword','Fight up the tower until you are stopped.'],Tropical:['pick','Island pick','pineapple','Pick fruit until you find Collect.'],Clockwork:['hold','Wind it up','gear'],Fire:['hold','Eruption','volcano'],Luxury:['match','Penthouse match'],'Piggy bank':['pick','Piggy smash','piggy','Smash piggy banks until you find Collect.'],
 Wild:['hold','Wild storm','bolt'],Buffalo:['hold','Thunder herd','buffalo'],Devil:['climb','Devil’s ladder','pitchfork','Climb until the devil catches you.'],Gorilla:['pick','Banana hunt','banana','Grab bananas until you find Collect.'],Fishing:['pick','Cast your line','bigfish','Reel in fish until you find Collect.'],Medusa:['match','Stone gaze']};
const PZ=[1,1,2,2,3,3,4,5,9],HV=[1,1,1,1,2,2,3],HP=HOLDP,MP=[3,6,11,20],CR=[2,3,5,8,12,18,30,50,100],CP=.6632,TV=[2,3,4,6,10,20],TP=.617;
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function planGame(t){if(t==='pick'){const a=mix([...PZ,0,0,0]);if(!a[0]){const j=a.findIndex(x=>x);[a[0],a[j]]=[a[j],a[0]]}let s=0;for(const x of a){if(!x)break;s+=x}return{t,a,mult:s}}
 if(t==='match'){const a=mix([0,0,0,1,1,1,2,2,2,3,3,3]),n=[0,0,0,0];for(const x of a)if(++n[x]===3)return{t,a,w:x,mult:MP[x]}}
 if(t==='climb'){let k=0;while(k<CR.length-1&&Math.random()<CP)k++;return{t,k,mult:CR[k]}}
 if(t==='train'){let k=1;while(k<TV.length&&Math.random()<TP)k++;return{t,k,mult:TV.slice(0,k).reduce((a,x)=>a+x)}}
 const c=Array(15).fill(0),rounds=[];mix([...c.keys()]).slice(0,4).forEach(i=>c[i]=HV[rnd(7)]);const first=c.slice();let l=3;while(l>0&&c.some(x=>!x)){const add=[];c.forEach((x,i)=>{if(!x&&Math.random()<HP){c[i]=HV[rnd(7)];add.push(i)}});l=add.length?3:l-1;rounds.push({add,left:l,c:c.slice()})}const s=c.reduce((a,b)=>a+b),full=c.every(x=>x);return{t,first,rounds,full,mult:full?s*2:s}}
function planBonus(m,bet){let u=Math.random()*100,i=0;while(u>=SL[i][1])u-=SL[i++][1];const[k,,v]=SL[i],p={i,k};
 if(k==='game')p.game=planGame(BON[m.label][0]);if(k==='jack')p.jack=planJack(bet,jt);p.mult=k==='game'?p.game.mult:k==='cash'?v:0;return p}
const tap=el=>new Promise(r=>{el.focus({preventScroll:true});el.onclick=()=>{el.onclick=null;r()}});
async function wheel(p,bet){const B=$('bonus'),d=D(),bn=BON[M().label],TX=([k,,v])=>k==='game'?bn[1]:k==='free'?`${d.n} free spins`:k==='cash'?usd(v*bet):'Jackpot',
  CL={game:['#1d5fbf','#0b2c66'],free:['#1b8a4b','#08401f'],cash:['#8c1420','#4a060d'],jack:['#ffe27a','#c98a14']};let a=0;const arc=SL.map(s=>{const f=a,t=a+=s[1]*3.6;return[f,t]}),q=(t,r)=>`${(100+r*Math.sin(t*Math.PI/180)).toFixed(2)} ${(100-r*Math.cos(t*Math.PI/180)).toFixed(2)}`;
 B.innerHTML=`<h2 class="lux">Bonus wheel</h2><div id="wheel"><svg viewBox="0 0 200 200" role="img" aria-label="Bonus wheel"><defs><linearGradient id="wm" x2="1" y2="1"><stop stop-color="#fff3c0"/><stop offset=".35" stop-color="#c98f2e"/><stop offset=".6" stop-color="#7a4b0c"/><stop offset=".8" stop-color="#f3cf6e"/><stop offset="1" stop-color="#8a5a14"/></linearGradient><radialGradient id="wh" cx=".4" cy=".32"><stop stop-color="#fff6cf"/><stop offset=".5" stop-color="#d9a13a"/><stop offset="1" stop-color="#6b3f08"/></radialGradient><radialGradient id="ws" cx=".5" cy=".5"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>${Object.keys(CL).map(k=>`<radialGradient id="w${k}" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="92"><stop offset=".2" stop-color="${CL[k][1]}"/><stop offset=".9" stop-color="${CL[k][0]}"/></radialGradient>`).join('')}</defs><circle cx="100" cy="100" r="99.500" fill="url(#wm)"/><circle cx="100" cy="100" r="92" fill="#2a1204"/><g id="wg">${SL.map((s,i)=>{const[f,t]=arc[i],c=(f+t)/2,w=t-f,z=Math.min(9.5,w*.62);return`<path d="M100 100L${q(f,90)}A90 90 0 0 1 ${q(t,90)}z" fill="url(#w${s[0]})" stroke="#f0cd72" stroke-width=".7"/><text transform="rotate(${c-90} 100 100)" x="186" y="${100+z*.35}" style="font-size:${z}px${s[0]==='jack'?';fill:#3a1504':''}">${TX(s)}</text>`}).join('')}</g><circle cx="100" cy="100" r="90" fill="url(#ws)" pointer-events="none"/>${Array.from({length:24},(_,i)=>`<circle cx="${100+95.7*Math.sin(i*Math.PI/12)}" cy="${100-95.7*Math.cos(i*Math.PI/12)}" r="2" fill="#fff3c0" stroke="#7a4b0c" stroke-width=".5"/>`).join('')}<circle cx="100" cy="100" r="15" fill="url(#wh)" stroke="#5a3506" stroke-width="1"/><path d="M100 19L92.500 1h15z" fill="url(#wh)" stroke="#3a1504" stroke-width="1"/></svg></div><p>Land on Jackpot to play for the Grand, ${jusd(jpOf(2))}</p><button class="gold">Spin the wheel</button>`;
 const b=B.querySelector('button');await tap(b);b.disabled=true;const[f,t]=arc[p.i],to=f+(t-f)*(.2+.6*Math.random()),T=calm?0:5600;$('wg').style.transform=`rotate(${360*6-to}deg)`;for(let i=0,x=0;i<36&&T;i++){x+=.05+.0055*i*(1+i/14);if(x<5.5)tone(900,.03,x,'square',.04)}await rest(T+250);tune(UP);b.outerHTML=`<p id="got"><b class="num">${TX(SL[p.i])}</b></p>`;await rest(1100)}
const GAME={
 // One car at a time. Every car has four crates: cash lets you walk on to the next car, Collect ends the heist.
 async train(p,bn,m,B){let s=0;B.innerHTML=`<h2 class="lux">${bn[1]}</h2><p id="bt">${bn[3]}</p><div id="cars">${fx_('loco')}${TV.map((v,i)=>`<div data-k="${i}"><small>Car ${i+1}</small><b>${m(v)}</b></div>`).join('')}</div><div id="car"></div><p id="tot">Total <b class="num">${usd(0)}</b></p>`;const cars=[...B.querySelectorAll('#cars div')];
  for(let k=0;;k++){cars.forEach((c,i)=>c.className=i===k?'here':i<k?'done':'');cars[k].scrollIntoView({block:'nearest',inline:'center',behavior:calm?'auto':'smooth'});const C=$('car');C.innerHTML=`<div id="crates">${Array.from({length:4},(_,i)=>`<button aria-label="Crate ${i+1}">${fx_('crate')}</button>`).join('')}</div>`;if(!calm){C.firstChild.animate([{transform:'translateX(110%)'},{transform:'none'}],{duration:650,easing:'cubic-bezier(.2,.8,.3,1)'});for(let i=0;i<4;i++)tone(150,.05,i*.15,'square',.05)}
   const bs=[...C.querySelectorAll('button')],b=await new Promise(r=>bs.forEach(x=>x.onclick=()=>r(x)));bs.forEach(x=>x.disabled=true);const ok=k<p.k,bad=bs.filter(x=>x!==b)[rnd(3)],put=(x,v,c)=>{x.className=c;x.insertAdjacentHTML('beforeend',v?`${img('cash')}<em>${m(TV[k])}</em>`:'<em>Collect</em>')};
   put(b,ok,ok?'up mine':'up mine stop');if(ok){s+=TV[k];tune([500+k*70,700+k*70,900+k*70],.07);buzz(15);$('tot').lastChild.textContent=m(s);$('bt').textContent=k+1<TV.length?`${m(TV[k])}! On to car ${k+2}.`:'You cleared the whole train!'}else{tone(180,.4,0,'sawtooth',.08);$('bt').textContent=`Collect! You keep ${m(s)}.`}
   await rest(calm?200:450);bs.forEach(x=>{if(x!==b)put(x,ok?x!==bad:true,'up dimmed')});await rest(ok?900:1500);if(!ok||k+1===TV.length)break;if(!calm)await C.firstChild.animate([{transform:'none'},{transform:'translateX(-110%)'}],{duration:350,easing:'ease-in',fill:'forwards'}).finished}await rest(500)},
 async pick(p,bn,m,B){B.innerHTML=`<h2 class="lux">${bn[1]}</h2><p>${bn[3]}</p><div id="picks">${Array.from({length:12},(_,i)=>`<button aria-label="Pick ${i+1}">${img(bn[2])}</button>`).join('')}</div><p id="bt">Total ${usd(0)}</p>`;
  let s=0;const bs=[...B.querySelectorAll('button')];await new Promise(r=>{let n=0,end=false;bs.forEach(b=>b.onclick=()=>{if(end||b.className)return;const v=p.a[n++];b.className=v?'up':'up stop';b.insertAdjacentHTML('beforeend',`<em>${v?m(v):'Collect'}</em>`);if(v){s+=v;tune([600+n*60,800+n*60],.06);$('bt').textContent='Total '+m(s)}else{end=true;tone(200,.3);r()}})});
  let k=p.a.indexOf(0)+1;bs.filter(b=>!b.className).forEach(b=>{const v=p.a[k++];b.className='up';b.style.opacity=.55;b.insertAdjacentHTML('beforeend',`<em>${v?m(v):'Collect'}</em>`)});await rest(1300)},
 async match(p,bn,m,B){const A=M().art,P=[A.F,A.A,A.P,A.L];B.innerHTML=`<h2 class="lux">${bn[1]}</h2><p>Turn over tiles. The first set of three wins.</p><div id="keyr">${P.map((x,i)=>`<span>${img(x)}<b class="num">${m(MP[i])}</b></span>`).join('')}</div><div id="picks" class="mt">${Array.from({length:12},(_,i)=>`<button aria-label="Tile ${i+1}"><span class="bk"></span></button>`).join('')}</div>`;
  const bs=[...B.querySelectorAll('button')],sh=[[],[],[],[]];await new Promise(r=>{let n=0,end=false;bs.forEach(b=>b.onclick=()=>{if(end||b.className)return;const x=p.a[n++];b.className='face';b.innerHTML=img(P[x]);sh[x].push(b);tone(480+sh[x].length*140,.12);buzz(12);if(sh[x].length===3){end=true;sh[x].forEach(e=>e.classList.add('three'));tune(UP);r()}})});await rest(1300)},
 async climb(p,bn,m,B){B.innerHTML=`<h2 class="lux">${bn[1]}</h2><p id="bt">${bn[3]}</p><ol id="rungs">${CR.map((v,i)=>`<li data-k="${i}"><b>${m(v)}</b></li>`).reverse().join('')}</ol><button class="gold">Go</button>`;const at=k=>{B.querySelectorAll('li').forEach(l=>{const n=+l.dataset.k;l.className=n===k?'here':n<k?'done':'';const i=l.querySelector('i');if(i)i.remove();if(n===k)l.insertAdjacentHTML('afterbegin',img(bn[2]))})};at(0);
  const b=B.querySelector('button');for(let k=0;;k++){await tap(b);b.disabled=true;if(!calm)for(let i=0;i<5;i++){tone(400+k*60+i*35,.05,0,'square',.04);await rest(110)}if(k===p.k){tone(160,.4,0,'sawtooth',.08);$('bt').textContent=`You stop here with ${m(CR[k])}.`;break}at(k+1);tune([500+k*70,700+k*70],.07);buzz(15);$('bt').textContent=`Up to ${m(CR[k+1])}!`;if(k+1===CR.length-1){$('bt').textContent='All the way to the top!';break}b.disabled=false}b.disabled=true;await rest(1300)},
 async hold(p,bn,m,B){const dr=(c,add=[])=>c.map((v,i)=>`<div>${v?`<span class="${add.includes(i)?'in':''}">${img(bn[2])}<em>${m(v)}</em></span>`:''}</div>`).join('');B.innerHTML=`<h2 class="lux">${bn[1]}</h2><p id="bt">Prizes stay put. A new one resets you to 3 spins. Fill all 15 to double it.</p><div id="hold">${dr(p.first)}</div><button class="gold">Spin (3 left)</button>`;const b=B.querySelector('button');
  for(const r of p.rounds){await tap(b);b.disabled=true;tone(200,.2,0,'sawtooth',.05);for(let i=0;i<5&&!calm;i++){tone(700+i*40,.03,0,'square',.03);await rest(75)}$('hold').innerHTML=dr(r.c,r.add);if(r.add.length)tune(UP,.06);b.textContent=`Spin (${r.left} left)`;$('bt').textContent=`Total ${m(r.c.reduce((a,x)=>a+x))}`;b.disabled=false}if(p.full)$('bt').textContent='Full board! Doubled.';b.disabled=true;await rest(900)}};
async function bonus(p,bet){const B=$('bonus'),bn=BON[M().label];B.style.setProperty('--bg',`url(img/${M().bg}.webp)`);B.hidden=false;tune([392,523,659,784,1047],.1);await wheel(p,bet);
 if(p.k==='jack')return jackGame(p.jack,bet);if(p.k==='game')await GAME[p.game.t](p.game,bn,x=>usd(x*bet),B);B.hidden=true;B.innerHTML='';if(p.k!=='free'){tune(WOW);await banner(p.k==='game'?bn[1]:'You win',p.win,true)}}

/* ---------- the jackpot game ---------- */
// The only way to win the Minor, Major or Grand. The bonus wheel leads here, and it can also start by itself on any spin.
// The player always turns the coins. Auto Spin waits here for as long as it takes, then carries on.
async function jackGame(p,bet){const B=$('bonus'),nm=['Cash',...JN],val=[JCASH*bet,...JN.map((_,i)=>jpOf(i))];B.style.setProperty('--bg','url(img/red.webp)');B.hidden=false;
 B.innerHTML=`<h2 class="lux">Jackpot game</h2><div id="jkey">${[3,2,1,0].map(k=>`<div class="k${k}" data-k="${k}"><small>${nm[k]}</small><b>${jusd(val[k])}</b><span><s></s><s></s><s></s></span></div>`).join('')}</div><p>Turn over coins. Three the same wins that prize.</p><div id="picks" class="jk">${Array.from({length:12},(_,i)=>`<button aria-label="Coin ${i+1}">${img('crown0')}</button>`).join('')}</div>`;
 const bs=[...B.querySelectorAll('button')],sh=[[],[],[],[]];
 await new Promise(r=>{let n=0,end=false;const turn=b=>{if(end||b.className)return;const x=p.a[n++];b.className='k'+x;b.innerHTML=`<b>${nm[x]}</b>`;b.setAttribute('aria-label',nm[x]);sh[x].push(b);const row=B.querySelector(`#jkey [data-k="${x}"]`);row.querySelectorAll('s')[sh[x].length-1].className='on';if(sh[x].length===2)row.classList.add('near');tone(420+x*110+sh[x].length*120,.14);buzz(12);
   if(sh[x].length===3){end=true;sh[x].forEach(e=>e.classList.add('three'));bs.forEach(e=>e.disabled=true);tune(UP);r()}};
  bs.forEach(b=>b.onclick=()=>turn(b));});
 await rest(1200);if(p.w)await jackWin(p.w-1,val[p.w]);B.hidden=true;B.innerHTML='';if(!p.w){tune(WOW);await banner('Cash prize',val[0],true)}}
// A jackpot takes over the whole screen, and the Grand takes the longest.
async function jackWin(i,n){const B=$('bonus'),el=$('j'+i).closest('div');el.classList.add('won');setTimeout(()=>el.classList.remove('won'),2600);
 B.innerHTML=`<div id="jwin" class="k${i+1}"><div id="rays"></div><div id="shower">${calm?'':Array.from({length:[36,56,90][i]},()=>`<div style="left:${(Math.random()*96).toFixed(1)}%;--s:${(.6+Math.random()*.9).toFixed(2)};animation-delay:-${(Math.random()*3).toFixed(2)}s;animation-duration:${(1.8+Math.random()*1.4).toFixed(2)}s">${img('K')}</div>`).join('')}</div><h2 class="lux">${JN[i]} <br>jackpot</h2><p class="num" id="jamt">${usd(0)}</p><button class="gold" disabled>Collect</button></div>`;
 const ms=[3200,4600,7000][i],b=B.querySelector('button');buzz([120,60,120,60,120,60,400]);tone(65,1.2,0,'sawtooth',.16);tune(WOW);let n_=0;const song_=calm?0:setInterval(()=>{n_++;WOW.forEach((f,q)=>tone(f*(1+n_%3*.122),.28,q*.09,'triangle',.09))},700);rush=false;
 await ramp(ms,k=>$('jamt').textContent=jusd(n*k));clearInterval(song_);$('jamt').classList.add('done');tune([1047,1319,1568,2093,2637],.07);buzz([80,40,300]);b.disabled=false;await tap(b)}

/* ---------- surprises: every theme has one, and it can hit on any spin ---------- */
// kind, title, picture, words. smash: something charges across and breaks prizes, one that is left pays. rain: tap what falls. pick: choose one of three. race: back a racer.
const EV={Vegas:['rain','Money rain','cash'],Jewels:['smash','Vault breaker','vault0'],'High roller':['race','Dice dash','dice'],Fruit:['rain','Fruit storm','grapes'],Egypt:['pick','Scarab secret','scarab'],Olympus:['smash','Thunder strike','bolt'],Pirates:['smash','Barrel blast','barrel'],Ocean:['race','Starfish sprint','starfish'],'Wild West':['smash','Runaway train','loco'],Space:['race','Rocket race','rocket'],
 Fortune:['rain','Coin storm','cashcoin'],Irish:['rain','Lucky shower','shamrock'],Winter:['pick','Secret gift','gift'],Spooky:['pick','Trick or treat','pumpkin'],Music:['pick','Mystery record','vinyl'],Racing:['race','Drag race','tire'],Magic:['pick','Hat trick','tophat'],Medieval:['smash','Shield charge','shield'],Tropical:['rain','Pineapple drop','pineapple'],Clockwork:['smash','Runaway gears','gear'],
 Fire:['smash','Fireball run','flame'],Luxury:['rain','Champagne pop','bottle'],'Piggy bank':['race','Pig race','piggy'],Wild:['rain','Lightning storm','bolt'],Buffalo:['smash','Stampede','run'],Devil:['pick','Devil’s dare','devil'],Gorilla:['smash','Gorilla rampage','gorilla'],Fishing:['race','Fish race','bigfish'],Medusa:['pick','Snake charm','snake']};
const BRD=[500,250,150,100,50,30,20,10],BW=[.003,.012,.05,.0935,.187,.23375,.23375,.187],RAIN=[2,2,3,4,5,5,6,8,10],PK=[20,20,30,30,40,50,100],RC=[80,30,20],avg=a=>a.reduce((x,y)=>x+y)/a.length;
const evText=m=>({smash:'It breaks most of the prizes on the board, and one of the prizes left standing is yours. The three biggest prizes come up about 50, 12 and 3 times in 1,000.',rain:'Tap what falls to grab the cash. Anything you miss is still yours.',pick:'Choose one of three and keep what is inside.',race:'Back one of three racers. First, second and third all pay.'})[EV[m.label][0]];
function evWorth(m){const k=EV[m.label][0];return(k==='smash'?BRD.reduce((a,x,i)=>a+x*BW[i],0):k==='rain'?avg(RAIN)*10:k==='pick'?avg(PK):avg(RC))/10}
// mult is in tenths of the bet
function planEvent(m){const t=EV[m.label][0];if(t==='rain'){const a=Array.from({length:10},()=>RAIN[rnd(RAIN.length)]);return{t,a,mult:a.reduce((x,y)=>x+y)}}
 if(t==='pick'){const a=mix(PK.slice()).slice(0,3);return{t,a,mult:a[0]}}if(t==='race'){const k=rnd(3);return{t,k,mult:RC[k]}}
 let u=Math.random(),i=0;while(i<BRD.length-1&&u>=BW[i])u-=BW[i++];const w=BRD[i];return{t,B:BRD,w,keep:[w,...mix(BRD.filter(x=>x!==w)).slice(0,2)],mult:w}}
const choice=els=>new Promise(r=>els.forEach(x=>x.onclick=()=>{els.forEach(y=>y.onclick=null);r(x)}));
async function event(p,bet){const E=$('ev'),[,title,pic]=EV[M().label],cash=v=>usd(v*bet/10),art=pic==='run'?`<span class="gal">${fx_('run0')}${fx_('run1')}</span>`:pic==='loco'?fx_('loco'):img(pic);
 E.className=p.t;E.innerHTML=`<h2 class="lux">${title}!</h2><div id="ein"></div><p id="et"></p>`;E.hidden=false;const X=$('ein'),T=$('et');tune([196,262,330,392,523,659],.07);buzz([60,40,60]);
 if(p.t==='smash'){T.textContent='Which prizes will survive?';X.innerHTML=`<div id="brd">${p.B.map((x,i)=>`<div class="${['top1','top2','top3'][i]||''}" data-i="${i}"><b>${cash(x)}</b></div>`).join('')}</div>`;const pl=[...X.querySelectorAll('#brd>div')];await rest(calm?300:900);
  const N=pic==='loco'?1:pic==='gorilla'?3:11,ltr=pic==='loco';if(!calm){const h=document.createElement('div');h.id='herd';h.innerHTML=Array.from({length:N},(_,i)=>{const r=i%4,z=N===1?1:.55+r*.18,y=N===1?30:8+r*21+Math.random()*5;return`<div class="${ltr?'ltr':''} ${['run','loco','gorilla'].includes(pic)?'':'roll'}" style="top:${y}%;--z:${z};z-index:${r};animation-duration:${(N===1?2.6:1.9+Math.random()*.7).toFixed(2)}s;animation-delay:${(N===1?0:i*.16).toFixed(2)}s">${art}</div>`}).join('');E.append(h);E.classList.add('quake');for(let i=0;i<34;i++)tone(48+Math.random()*30,.12,i*.09+Math.random()*.03,'sawtooth',.13);buzz(Array(16).fill(70));setTimeout(()=>{h.remove();E.classList.remove('quake')},4300)}
  const die=pl.filter(e=>!p.keep.includes(p.B[e.dataset.i])).sort((a,b)=>(ltr?1:-1)*(a.getBoundingClientRect().left-b.getBoundingClientRect().left));await rest(calm?200:850);for(const e of die){e.classList.add('dead');if(!calm)e.insertAdjacentHTML('beforeend',Array.from({length:9},()=>`<u style="--x:${(Math.random()-.5)*220}px;--y:${40+Math.random()*190}px;--r:${Math.random()*700}deg"></u>`).join(''));tone(140+Math.random()*80,.18,0,'square',.12);tone(2400,.05,0,'square',.03);await rest(calm?60:300)}
  await rest(calm?200:1100);T.textContent='One of these is yours...';const left=pl.filter(e=>p.keep.includes(p.B[e.dataset.i])),wi=left.findIndex(e=>p.B[e.dataset.i]===p.w),n=calm?wi:left.length*4+wi;for(let i=calm?wi:0;i<=n;i++){left.forEach((e,q)=>e.classList.toggle('lit',q===i%left.length));tone(700+i%3*120,.05,0,'square',.05);await rest(90+i*i*2.2)}left[wi].classList.add('mine');T.textContent='You win '+usd(p.win)+'!'}
 else if(p.t==='rain'){T.textContent='Tap them to grab the cash!';let s=0;await new Promise(r=>{let n=0;const got=(b,by)=>{if(b.dataset.g)return;b.dataset.g=1;s+=p.a[b.dataset.i];b.classList.add('got');b.insertAdjacentHTML('beforeend',`<em>${cash(p.a[b.dataset.i])}</em>`);tune(by?[700+n*50,950+n*50]:[420],.05);if(by)buzz(12);T.textContent='Total '+cash(s);if(++n===10)setTimeout(r,900)};
   X.innerHTML=`<div id="sky">${p.a.map((_,i)=>`<button data-i="${i}" aria-label="Grab" style="left:${3+(i*37%10)*8.6}%;animation-delay:${(i*.42).toFixed(2)}s;animation-duration:${(2.5+Math.random()).toFixed(2)}s">${art}</button>`).join('')}</div>`;X.querySelectorAll('button').forEach((b,i)=>{b.onpointerdown=b.onclick=()=>got(b,true);if(calm)setTimeout(()=>got(b,false),1500+i*250);else b.onanimationend=e=>{if(e.animationName==='drop')got(b,false)}})})}
 else if(p.t==='pick'){T.textContent='Pick one and keep what is inside.';X.innerHTML=`<div id="tri">${[0,1,2].map(i=>`<button aria-label="Choice ${i+1}">${art}</button>`).join('')}</div>`;const bs=[...X.querySelectorAll('button')],b=await choice(bs);bs.forEach(x=>x.disabled=true);let q=1;b.className='mine';b.insertAdjacentHTML('beforeend',`<em>${cash(p.a[0])}</em>`);tune(UP);await rest(650);bs.forEach(x=>{if(x!==b){x.className='out';x.insertAdjacentHTML('beforeend',`<em>${cash(p.a[q++])}</em>`)}});T.textContent='You win '+usd(p.win)+'!';await rest(500)}
 else{T.textContent='Tap the one you think will win.';X.innerHTML=`<p id="pz">1st ${cash(RC[0])} · 2nd ${cash(RC[1])} · 3rd ${cash(RC[2])}</p><div id="trk">${[1,2,3].map(i=>`<button aria-label="Racer ${i}"><span>${art}<b>${i}</b></span></button>`).join('')}</div>`;const bs=[...X.querySelectorAll('button')],b=await choice(bs);bs.forEach(x=>x.disabled=true);b.classList.add('yours');T.textContent='Go go go!';const pos=[];pos[bs.indexOf(b)]=p.k;const o=mix([0,1,2].filter(x=>x!==p.k));bs.forEach((_,i)=>{if(pos[i]===undefined)pos[i]=o.pop()});
  if(!calm){for(let i=0;i<24;i++)tone(180+i*9,.06,i*.13,'square',.05);await Promise.all(bs.map((x,i)=>{const e=x.firstChild,w=x.clientWidth-e.clientWidth-6,f=[0,.18+Math.random()*.2,.42+Math.random()*.2,.68+Math.random()*.14,1],T_=2900+pos[i]*420;return e.animate(f.map(k=>({transform:`translateX(${k*w}px)`})),{duration:T_,fill:'forwards',easing:'linear'}).finished}))}bs.forEach((x,i)=>x.insertAdjacentHTML('beforeend',`<em>${['1st','2nd','3rd'][pos[i]]}</em>`));T.textContent=`${['First','Second','Third'][p.k]} place! You win ${usd(p.win)}.`;tune(UP)}
 await rest(1100);tune(UP);await banner(title+' pays',p.win,true);E.hidden=true;E.innerHTML=''}

/* ---------- one spin ---------- */
async function spin(){
 if(busy){if(cut){stopNow=true;cut()}return}
 clearTimeout(timer);rush=false;const isFree=st.free>0;
 if(!isFree&&st.bal<st.bet){auto=0;const b=ladder(st.bal).pop();if(b){st.bet=b;say(`Bet lowered to ${usd(b)} to fit your balance.`)}else{say('Out of money.');broke()}save();ui();return}
 busy=true;stopNow=false;const m=M(),d=D(),bet=isFree?st.fb:st.bet,o=play(d,isFree,isFree&&st.stuck?st.stuck.map(x=>[+x[0],+x[2]]):null),fx=isFree?d.x:1;
 const got=o.scat>=3,plan=got&&!isFree?planBonus(m,bet):null,fs=got&&(isFree||plan.k==='free');let win=Math.round((o.nudge||o).mult*bet/10*fx);const kind=fillOf(m);lastK=[];
 if(!isFree){winM(0);JR.forEach((r,i)=>st.jp[i]+=r*bet);if(kind)st.pots[m.i]=(st.pots[m.i]||0)+bet/10}else winM(st.fw);
 // jackpots on screen keep their value until the win is shown; the money is settled now
 jv=st.jp.slice();potv=st.pots[m.i]||0;
 const jwin=p=>{if(!p.w)return JCASH*bet;st.jp[p.w-1]=0;return jpOf(p.w-1)};if(plan)plan.win=plan.jack?jwin(plan.jack):plan.mult*bet;const bw=plan?plan.win:0;
 // at most one surprise a spin: the jackpot game, a full pig or pot, or the machine's own
 const luck=!isFree&&!got,jg=luck&&rnd(JODDS)===0?planJack(bet,jt):null,jw=jg?jwin(jg):0,pot=kind&&luck&&!jg&&potv>=POTMIN*bet&&rnd(POTODDS)===0?potPays(potv):0,ev=luck&&!jg&&!pot&&rnd(EVODDS(m))===0?planEvent(m):null;if(pot)st.pots[m.i]=0;if(ev)ev.win=ev.mult*bet/10;const more=pot+jw+(ev?ev.win:0);
 if(isFree)st.free--;else{st.bal-=bet;if(auto)auto--}st.plays++;let from=st.bal;st.bal+=win+bw+more;pend=win+bw+more;if(isFree)st.fw+=win;
 if(fs){if(!isFree){st.fw=0;st.fb=bet;st.stuck=null}st.free+=d.n}const last=isFree&&!st.free,keep=o.stuck?o.stuck.map(x=>x.join('-')):null;const wasStuck=st.stuck;st.stuck=st.free?(isFree?keep:null):null;save();
 purse();ui();document.body.classList.toggle('free',isFree);lane(isFree);if(band)band.fast=isFree?1.12:1;const now=st.stuck;st.stuck=wasStuck;if(!isFree)feed();say(isFree?`Free spin. ${st.free-(fs?d.n:0)} left after this.`:'Good luck!');tone(200,.18,0,'sawtooth',.04);
 const hasL=o.land.some(c=>c.includes('L'));await reels(o.land,o.wm>1&&hasL?'x'+o.wm:'');st.stuck=now;
 if(o.wide.length){const g=o.steps[0].grid;if(o.wide.some(i=>o.land[i].some(s=>s!=='L'))){await rest(calm?0:200);paint(g);o.wide.forEach(i=>g[i].forEach((_,r)=>cellAt(i,r).classList.add('grow')));tune([392,587,784],.07);await rest(calm?0:480)}}
 let hs=[];if(o.steps.length>1){let sum=0;for(let i=0;i<o.steps.length;i++){const s=o.steps[i];if(!s.mult)break;hs.push(...s.hits);mark(s.hits);sum+=s.mult*bet/10*fx;say(s.times>1?`Chain ${s.times}, pays ${s.times} times.`:names(s.hits),usd(sum));tune([523+i*90,659+i*90],.07);glow();await rest(calm?300:750);if(o.steps[i+1])await fall(s,o.steps[i+1].grid)}}
 else hs=o.steps[0].hits;
 if(o.nudge){say('Sliding into a win!');await push(o.nudge);hs=o.nudge.hits}
 if(d.c===3)chartWin(got?[...hs.map(h=>h.who),'H']:hs.map(h=>h.who));if(hs.length&&o.steps.length<2)mark(hs);else if(got)mark([],true);
 if(win){const x=win/bet;if(x===1)say('Bet back:',usd(win));else say(o.steps.length>1?'Chain total':names(hs),usd(win));
  if(x>=12){tune(WOW);buzz([60,40,60,40,120]);await Promise.all([count(from,win),banner(x>=40?'Mega win':'Big win',win,true)])}else{tune(x>=3?UP:[523,659]);await count(from,win)}from+=win}
 else if(!got)say(isFree?`No win. ${st.free} free spins left.`:'No win this time.');
 if(pot){say(kind==='pig'?'The pig is about to burst!':'The pot is spilling over!');await burst(pot);await count(from,pot);from+=pot;say('It paid',usd(pot))}
 if(jg){say('You found the jackpot game!');tune([392,523,659,784,1047,784,1047],.11);buzz([80,60,80]);await banner('Jackpot game',0,false);await jackGame(jg,bet);await count(from,jw);from+=jw;say(jg.w?JN[jg.w-1]+' jackpot paid':'Jackpot game paid',usd(jw))}
 if(ev){await event(ev,bet);await count(from,ev.win);from+=ev.win;say(EV[m.label][1]+' paid',usd(ev.win))}
 if(got){mark(win?hs:[],true);tune([392,523,659,784,1047,784,1047],.11);buzz([80,60,80]);if(plan){say('Bonus!');await banner('Bonus',0,false);await bonus(plan,bet);if(bw){say('Bonus paid',usd(bw));await count(from,bw)}}if(fs){document.body.classList.add('free');lane(true);say(`${d.n} free spins.`,d.x>1?`Wins pay ${d.x} times.`:'');await banner(`${d.n} free spins`,0,false)}}
 if(last){const haul=st.fw;say('Free spins over. You won',usd(haul));if(haul)await banner('Free spins paid',haul,haul>=bet*12)}
 const lv=level(st.plays);if(lv>st.lv){let g=0;for(let l=st.lv+1;l<=lv;l++)g+=gift(l);st.lv=lv;st.bal+=g;pend=0;save();purse();const n=MACH.find(q=>q.need===(lv-1)*10);toast(`Level ${lv}! Bonus ${usd(g)}.${n?` ${n.name} is open.`:''}`);tune([523,659,784,1047,1319])}
 pend=0;busy=false;const out=st.bal<10&&!st.free;if(out){auto=0;say('Out of money.')}lane(st.free>0);purse();ui();adopt();if(out&&st.bal<10)broke();if(view_==='table'&&(st.free||auto))timer=setTimeout(spin,win&&!rush?750:380)}

/* ---------- buttons and screens ---------- */
const stopAuto=()=>{auto=0;if(!st.free)clearTimeout(timer);ui()};
// The big button says Stop for as long as Auto Spin is on. Pressing it ends Auto Spin and stops the reels where they are.
const press=()=>{const was=auto;if(was)stopAuto();if(!was||cut)spin()};
$('go').onclick=press;$('a').onclick=()=>{if(auto)stopAuto();else{auto=Infinity;ui();if(!busy)spin()}};
// Auto Spin runs until the player stops it, so it also stops when they leave the game.
addEventListener('visibilitychange',()=>{if(document.hidden&&auto)stopAuto()});
const setBet=n=>{st.bet=n;tone(500,.06);save();ui()};
$('less').onclick=()=>{const n=ladder(st.bet).at(-2);if(n)setBet(n)};$('more').onclick=()=>{const n=ladder(shown()).find(x=>x>st.bet);if(n)setBet(n)};$('min').onclick=()=>setBet(10);$('max').onclick=()=>{const n=ladder(shown()).pop();if(n)setBet(n)};
$('pick').onclick=()=>{const a=ladder(shown());$('bets').innerHTML=a.map(n=>`<button data-n="${n}" class="${n===st.bet?'pri':''}">${usd(n)}</button>`).join('');$('bdlg').showModal()};$('bets').onclick=e=>{const b=e.target.closest('button');if(b){setBet(+b.dataset.n);$('bdlg').close()}};
// Sound, saving and updates live behind the gear. Saving and updates show only when it is opened from the lobby.
$('gear').onclick=()=>{$('umsg').textContent='';$('setdlg').showModal()};
$('sound').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.snd=b.dataset.s!=='off';st.mus=b.dataset.s!=='fx';save();ui();tone(660);song()};$('fav').onclick=()=>{st.fav=st.fav.includes(st.m)?st.fav.filter(x=>x!==st.m):[...st.fav,st.m];save();ui()};
// Free money: offered in the lobby when low, and in a pop-up when there is too little left for the smallest bet.
function take(){const n=refillOf();if(shown()>=n/5)return;st.bal+=n;save();purse();say('Added:',usd(n)+' on the house.');toast(`${usd(n)} added. Good luck!`);tune(UP);ui()}
function broke(){$('cpic').innerHTML=img('cash');$('cp2').textContent=`Hey, you can get ${usd(refillOf())} on the house and keep playing.`;$('take').textContent=`Take ${usd(refillOf())}`;if(!$('cdlg').open)$('cdlg').showModal()}
$('offer').onclick=take;$('take').onclick=()=>{$('cdlg').close();take()};
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&view_==='table'&&$('bonus').hidden&&$('ev').hidden&&!document.querySelector('dialog[open]')&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!hurry())press()}});
$('b').onclick=()=>{const m=M(),d=D(),b=st.free?st.fb:st.bet,L=linesOf(d),h=d.c===3?['3']:['3','4','5'];$('rules').innerHTML=`<div style="--n:${h.length}"><div class="row"><span></span><span>At a ${usd(b)} bet</span>${h.map(x=>`<span>${x}</span>`).join('')}</div>${Object.keys(d.P).map(k=>`<div class="row">${img(m.art[k])}<span>${k==='L'?'Wild':''}</span>${d.P[k].map((v,i)=>`<span>${usd(v*b/10)}</span>`).join('')}</div>`).join('')}</div>
 <p>${d.f==='nudge'?'Only the middle row pays, when all 3 match. In free spins, all five lines below pay.':'Lines pay when 3 or more match from the left.'} The wild stands in for anything except the bonus symbol. A win is never less than your bet.</p><p>${INFO[d.f]}.${d.f==='drop'?' Each chain pays one more time than the last.':d.f==='nudge'?' When one reel is a single step away from a match, it lights up and slides into place by itself, and you get paid.':''}</p><p>${d.f==='nudge'?'Three':'Three or more'} ${img(m.art.H).replace('style="','style="display:inline-block;width:34px;height:34px;vertical-align:middle;')} ${d.f==='nudge'?'in a row across the middle':'anywhere'} spin the bonus wheel. It can land on ${bonusName(m)}, ${d.n} free spins${d.x>1?` paying ${d.x} times`:''}, cash, or the jackpot game. The slices are drawn at their true odds.</p><h2>The jackpots</h2><p>The Minor is ${jusd(jpOf(0))}, the Major ${jusd(jpOf(1))} and the Grand ${jusd(jpOf(2))}. You win them only in the jackpot game, never on the reels. The bonus wheel can take you there, and it can start on any spin, about once in ${JODDS}. Turn over coins until three match.</p><p>Auto Spin only spins. Whenever there is something to pick, it waits for you, then carries on. The red Stop button ends it. Tap anywhere while a win is counting up to jump to the final amount.</p><p>The amounts stay the same whatever you bet, but a bigger bet gives a better chance. At a ${usd(b)} bet, 1,000 jackpot games give about ${jackOdds(b,jt).map((x,i)=>`${Math.round(x*1000)} ${JN[i]}`).join(', ')}. The rest pay ${usd(JCASH*b)} cash.</p><p>Part of every bet makes them grow: 1% for the Minor, 1.5% for the Major and 2.5% for the Grand. They also step up when you can afford a bigger bet than ever before.</p>${fillOf(m)?`<p>${fillOf(m)==='pig'?'The glass pig':'The gold pot'} keeps a tenth of every bet. Once it holds ${POTMIN} bets or more, it can ${fillOf(m)==='pig'?'burst':'spill over'} on any spin, about once in ${POTODDS}, and pays a surprise amount: 1.2 to 10 times what is inside, usually about double.</p>`:''}<p>${EV[m.label][1]} can hit on any spin, about once in ${EVODDS(m)}. ${evText(m)}</p>
 <p>About ${Math.round(d.i[1]*100)} spins in 100 pay something, and the bonus starts about once in ${d.i[3]} spins. Over a long run this machine returns about $${Math.round((d.i[0]+JCASH*(1-jackOdds(b,jt).reduce((a,x)=>a+x))*(.15/d.i[3]+1/JODDS)+(fillOf(m)?.22:0)+evWorth(m)/EVODDS(m))*100)} for every $100 bet, before any jackpots.</p><h2>The lines</h2><div id="map">${L.map((l,i)=>`<svg viewBox="0 0 ${d.c*10} ${d.r*10}" role="img" aria-label="Line ${i+1}"><polyline points="${l.slice(0,d.c).map((y,x)=>`${x*10+5},${y*10+5}`).join(' ')}" fill="none" stroke="#ffd86b" stroke-width="4" stroke-linejoin="round"/></svg>`).join('')}</div>`;$('dlg').showModal()};

// The Android app calls this for the Back button. False means there is nothing left to close.
window.velvetBack=()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}if(!$('bonus').hidden||busy)return true;if(view_==='table'&&!$('back').disabled){go('lobby');return true}return view_==='table'};

/* ---------- backup screen ---------- */
let found=null,dls=null;
const look=()=>{found=unpack($('code').value);$('rs').disabled=!found;$('rmsg').textContent=found?`Backup found: ${usd(found.bal)}, level ${level(found.plays)}${found.t?', saved '+new Date(found.t).toLocaleDateString():''}.`:$('code').value.trim()?'That is not a complete backup code. Check that all of it was copied.':''};
$('saveb').onclick=()=>{$('setdlg').close();where();$('bmsg').textContent='';$('sdlg').showModal();send()};
$('code').oninput=look;$('fi').onchange=async e=>{const f=e.target.files[0];if(f&&f.size<1e5){$('code').value=await f.text();look()}else if(f)$('rmsg').textContent='That file is too big to be a backup.';e.target.value=''};
const swap=(s,t)=>{s.era=Date.now();load(s);save();$('rmsg').textContent=`${t} You have ${usd(st.bal)}.`};
$('rs').onclick=()=>{if(!found)return;before=clean(st);const s=found;$('code').value='';look();swap(s,'Restored.');$('undo').hidden=false};$('undo').onclick=()=>{swap(before,'Undone.');$('undo').hidden=true};
$('cp').onclick=async()=>{const c=pack();try{await navigator.clipboard.writeText(c);$('bmsg').textContent='Copied. Paste it somewhere safe.'}catch(e){$('code').value=c;look();$('code').select();$('bmsg').textContent='Copying was blocked, so the code is in the box below, selected and ready to copy.'}};
$('dl').onclick=async()=>{try{await dls.save({filename:'velvet-reels-backup.txt',data:pack()});$('bmsg').textContent='Backup file saved.'}catch(e){$('bmsg').textContent='The file was not saved. Copy the code instead.'}};
(async()=>{try{dls=window.claude&&window.claude.use?await window.claude.use('downloads'):null;// On a site you host yourself, the browser can save the file on its own.
 if(!dls&&!window.VelvetApp&&document.querySelector('link[rel=manifest]'))dls={save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}};
 $('dl').hidden=!dls}catch(e){}})();
document.documentElement.style.setProperty('--as',ATLAS.c*100+'% '+ATLAS.r*100+'%');
$('bulbs').innerHTML=Array.from({length:48},(_,i)=>{const[x,y]=i<14?[(i+.5)/14*100,0]:i<24?[100,7+(i-14)*9.55]:i<38?[(38-i-.5)/14*100,100]:[0,7+(47-i)*9.55],p=v=>v===0?'8.5px':v===100?'calc(100% - 8.5px)':v+'%';return`<i style="--k:${i%3};left:${p(x)};top:${p(y)}"></i>`}).join('');
function start(d){let s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){}const h=d&&d.st;if(okState(h)&&(!okState(s)||!newer(s,h)))s=h;if(okState(s))st=clean(s);go(st.free||(d&&d.v==='table')?'table':'lobby');purse();cloud()}
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({st,v:view_}));if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
}
