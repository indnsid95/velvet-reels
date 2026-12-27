/* ---------- Sign in with Google: one save for all of a player's devices ---------- */
// Each player's save is one document, players/<their id>, that only they can read or write.
// Devices do not overwrite each other. Each remembers the last save it agreed with (ref) and sends only what changed since,
// so money won on the phone and money won on the iPad at the same moment both count.
{
const $=i=>document.getElementById(i),G=window.VelvetSave,C=window.GOOGLE_CONFIG,APP=window.VelvetApp,KEY='velvet-google',WAIT=8000;
const test=window.VelvetTestFire,on=!!(test||(C&&C.apiKey))&&(!APP||!!(APP.signIn&&APP.repo()));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// ref: this device's state when it last matched the account. mine: this device now. theirs: the account now.
function merge(ref,mine,theirs){if(mine.era!==theirs.era)return mine.era>theirs.era?mine:theirs;const o={...theirs},add=(a,b,c)=>Math.max(0,(c||0)+(b||0)-(a||0));
 for(const k of['bal','plays'])o[k]=add(ref[k],mine[k],theirs[k]);o.lv=Math.max(mine.lv,theirs.lv);o.jt=Math.max(mine.jt||0,theirs.jt||0);o.jp=theirs.jp.map((x,i)=>add(ref.jp[i],mine.jp[i],x));
 o.pots={};for(const k of new Set([...Object.keys(theirs.pots),...Object.keys(mine.pots)]))o.pots[k]=add(ref.pots[k],mine.pots[k],theirs.pots[k]);
 if(['free','fb','fw','stuck'].some(k=>!same(ref[k],mine[k])))for(const k of['free','fb','fw','stuck','m'])o[k]=mine[k];
 for(const k of['bet','snd','mus','fav'])if(!same(ref[k],mine[k]))o[k]=mine[k];o.t=Math.max(mine.t,theirs.t);return o}
if(on){
 let F=null,me=null,L=null,off=null,cloud,seen=false,sending=false,dirty=false,timer=0,last=0,asking=false,note='';
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}},read=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
 const open=d=>{if(!d||!G.fine(d.save))return null;return{n:d.n|0,ids:Array.isArray(d.ids)?d.ids:[],save:G.clean(d.save)}};
 // a send that went through, even if the reply got lost, moves ref to what was sent
 const settle=d=>{if(L.fly&&d.ids.includes(L.fly.id)){L.ref=L.fly.sent;L.fly=null}};
 function text(){G.where=true;$('gbox').hidden=false;$('gin').hidden=!!me;$('gout').hidden=!me;$('gmsg').textContent=note;$('where').textContent=me?`Signed in as ${me.name}. ${!navigator.onLine?'You are offline, so this device will catch up later.':seen?'Your money and level save to your Google sign-in and follow you to your other devices.':'Getting your save...'}`:'Right now this is saving on this device only. Sign in to play the same game on your phone, tablet and computer.';$('saveb').textContent=me?'Saved':'Save'}
 async function take(){if(!me||!cloud||asking||sending)return;if(!G.idle())return;const d=cloud;
  if(!L||L.uid!==me.uid){const mine=G.get();if(mine.plays&&mine.plays!==d.save.plays){asking=true;const who=me.uid,s=x=>`${G.usd(x.bal)}, level ${G.level(x.plays)}`;$('gk1').textContent='Google save: '+s(d.save);$('gk2').textContent='This device: '+s(mine);const c=await new Promise(r=>{$('gk1').onclick=()=>r(1);$('gk2').onclick=()=>r(2);$('gdlg').oncancel=e=>e.preventDefault();$('sdlg').open&&$('sdlg').close();$('gdlg').showModal()});$('gdlg').close();asking=false;if(!me||me.uid!==who)return;
    L={uid:me.uid,ref:null,n:-1,fly:null};if(c===2){const x=G.get();x.era=Date.now();L.ref=cloud.save;L.n=cloud.n;keep();G.put(x,true);changed(true);return}}else L={uid:me.uid,ref:null,n:-1,fly:null};
   L.ref=cloud.save;L.n=cloud.n;keep();G.put({...cloud.save},true);return}
  settle(d);if(d.n<=L.n){keep();return}const now=G.get(),x=merge(L.ref,now,d.save);if(L.fly)L.fly.sent=merge(L.ref,L.fly.sent,d.save);L.ref=d.save;L.n=d.n;const more=!same({...x,t:0,m:0},{...d.save,t:0,m:0});G.put(x,false);keep();if(more)changed()}
 function changed(soon){dirty=true;if(!me)return;if(timer&&!soon)return;clearTimeout(timer);timer=setTimeout(push,soon?50:Math.max(1200,last+WAIT-Date.now()))}
 async function push(){timer=0;if(!me||!seen||!dirty||sending||asking||(cloud&&(!L||L.uid!==me.uid)))return;if(!navigator.onLine)return;sending=true;dirty=false;last=Date.now();const uid=me.uid,sent=G.get(),id=Math.random().toString(36).slice(2,10);
  if(!L||L.uid!==uid)L={uid,ref:sent,n:-1,fly:null};
  try{const r=await F.change(uid,raw=>{const d=open(raw);if(!d){L.fly={id,sent};keep();return{n:1,ids:[id],save:sent}}settle(d);const x=G.clean(merge(L.ref,sent,d.save));L.fly={id,sent};keep();return{n:d.n+1,ids:[...d.ids.slice(-39),id],save:x}});const d=open(r);if(me&&me.uid===uid&&(!cloud||d.n>=cloud.n))cloud=d;note=''}
  catch(e){dirty=true;last=Date.now()+7000;note=e&&e.code==='permission-denied'?'Google did not allow the save. The database rules may be missing.':e&&e.code==='resource-exhausted'?'Online saving is full for today. Your game is still safe on this device.':''}
  sending=false;text();if(me&&me.uid===uid){await take();if(dirty)changed()}}
 G.changed=()=>changed();
 function user(u){if(off){off();off=null}me=u;cloud=null;seen=false;note='';clearTimeout(timer);timer=0;L=read();if(u){L=L&&L.uid===u.uid?L:null;off=F.watch(u.uid,raw=>{const d=open(raw);seen=true;if(d&&(!cloud||d.n>=cloud.n))cloud=d;text();if(d)take();else if(!raw){dirty=true;changed(true)}},e=>{note=e&&e.code==='permission-denied'?'Google did not allow the save. The database rules may be missing.':'Could not reach your save. Reload to try again.';text()})}text()}
 setInterval(()=>{if(me&&cloud&&(!L||L.n<cloud.n))take()},700);
 addEventListener('online',()=>{text();if(dirty)changed()});addEventListener('offline',text);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty){clearTimeout(timer);push()}});
 const why=e=>/popup-closed|cancelled-popup/.test(e&&e.code)?'':/popup-blocked/.test(e&&e.code)?'The sign-in window was blocked. Allow pop-ups for this page and try again.':/network/.test(e&&e.code)?'No connection. Try again when you are online.':/unauthorized-domain/.test(e&&e.code)?'This web address is not on the allowed list in Firebase yet.':'Sign-in did not work. Please try again.';
 // Google does not allow signing in inside an app's own window, so the Android app opens the browser and gets the answer back.
 window.velvetSignedIn=async(id,acc)=>{note='Signing in...';text();try{await F.token(id,acc)}catch(e){note=why(e);text()}};
 $('gin').onclick=async()=>{note='';text();if(APP){APP.signIn();return}try{await F.popup()}catch(e){note=why(e);text()}};
 $('gout').onclick=async()=>{if(dirty){clearTimeout(timer);await push()}await F.out()};
 const go=()=>{F=test||VelvetFire.open(C);F.user(user);text();if(APP&&APP.ready)APP.ready()};
 text();if(test)go();else{const s=document.createElement('script');s.src='firebase.js';s.onload=go;s.onerror=()=>{note='Google sign-in could not load.';text()};document.body.append(s)}
}
window.VelvetMerge=merge;
}
