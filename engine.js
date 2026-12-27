/* ---------- slot maths ---------- */
// A model m: c reels, r rows, S reel strips, L lines, P payouts, f feature, n free spins, x free-spin multiplier.
// Payouts are in tenths of the bet, so 10 = the bet back and no "win" is really a loss.
const LN={3:[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,2,1]],
 4:[[1,1,1,1,1],[2,2,2,2,2],[0,0,0,0,0],[3,3,3,3,3],[0,1,2,1,0],[3,2,1,2,3],[1,2,3,2,1],[2,1,0,1,2],[0,0,1,2,2],[3,3,2,1,1]],
 1:[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]]};
const linesOf=m=>m.c===3?LN[1]:LN[m.r];
// Nudge machines pay on the middle row only, except in free spins, where all five lines pay.
const liveLines=(m,free)=>m.f==='nudge'&&!free?1:linesOf(m).length;
const rnd=n=>Math.floor(Math.random()*n);
function score(m,g,wm,free){let mult=0;const hits=[],L=linesOf(m);
 for(let n=0;n<liveLines(m,free);n++){const ln=L[n];let w=0;while(w<m.c&&g[w][ln[w]]==='L')w++;
  let best=0,len=w,who='L';if(w>=3)best=m.P.L[w-3];
  if(w<m.c){const s=g[w][ln[w]];if(s!=='H'){let k=w,any=w>0;while(k<m.c&&(g[k][ln[k]]===s||g[k][ln[k]]==='L')){if(g[k][ln[k]]==='L')any=true;k++}
   const v=k>=3?m.P[s][k-3]*(any?wm:1):0;if(v>best){best=v;len=k;who=s}}}
  if(best){mult+=best;hits.push({n,len,who})}}
 return{mult,hits}}
function drawSym(m,c){let s;do s=m.S[c][rnd(m.S[c].length)];while(s==='H');return s}
const view=(m,k)=>m.S.map((s,c)=>Array.from({length:m.r},(_,i)=>s[(k[c]+i+s.length)%s.length]));
// One spin, start to finish. The screen only acts out what this returns.
function play(m,free,stuck){
 let k=m.S.map(s=>rnd(s.length));
 // On 3-reel machines the bonus always lines up across the middle: when all three reels stop with a bonus symbol showing, they stop with it on the middle row.
 if(m.f==='nudge'){const at=view(m,k).map(c=>c.indexOf('H'));if(!at.includes(-1))k=k.map((x,c)=>(x+at[c]-1+m.S[c].length)%m.S[c].length)}
 const g=view(m,k);if(stuck)for(const[c,r]of stuck)g[c][r]='L';
 const land=g.map(c=>c.slice());let scat=0;for(const c of g)for(const s of c)if(s==='H')scat++;
 const out={land,k,steps:[],mult:0,scat,wm:1,wide:[],nudge:null,stuck:null};let cur=g;
 if(m.f==='expand'){g.forEach((c,i)=>{if(c.includes('L')){out.wide.push(i);c.fill('L')}})}
 if(m.f==='multi'){const u=Math.random();out.wm=u<.6?2:u<.9?3:5}
 for(let d=1;;d++){const r=score(m,cur,out.wm,free);out.steps.push({grid:cur,hits:r.hits,mult:r.mult*d,times:d});out.mult+=r.mult*d;
  if(m.f!=='drop'||!r.mult||d>=5)break;
  const L=linesOf(m),dead=cur.map(()=>new Set());for(const h of r.hits)for(let i=0;i<h.len;i++)dead[i].add(L[h.n][i]);
  const from=[];cur=cur.map((c,i)=>{const keep=[];c.forEach((s,y)=>{if(!dead[i].has(y))keep.push([s,y])});const add=m.r-keep.length;from.push([...Array.from({length:add},(_,q)=>q-add),...keep.map(a=>a[1])]);return[...Array.from({length:add},()=>drawSym(m,i)),...keep.map(a=>a[0])]});
  out.steps[d-1].from=from}
 if(m.f==='stick'&&free){out.stuck=[];land.forEach((c,i)=>c.forEach((s,y)=>s==='L'&&out.stuck.push([i,y])))}
 // In free spins the machine makes the push itself (auto), so winners line up on their own.
 if(m.f==='nudge'&&!out.mult&&scat<3){let best=0;const opts=[];for(let c=0;c<m.c;c++)for(const d of[-1,1]){const q=k.slice();q[c]=(q[c]+d+m.S[c].length)%m.S[c].length;const v=view(m,q),r=score(m,v,1,free);opts.push({c,d,k:q,grid:v,hits:r.hits,mult:r.mult});if(r.mult>best)best=r.mult}
  // q sets how often a push is offered. The rest of the time the reels stop somewhere no push would help, so a near match on screen always comes with arrows.
  if(best){if(Math.random()<m.q)out.nudge={opts,best,auto:!!free};else{let o;do o=play(m,free,stuck);while(o.mult||o.nudge||o.scat>2);return o}}}
 return out}
/* ---------- jackpots ---------- */
// Minor, Major and Grand have nothing to do with the reels. They are fixed amounts of money: JX times the biggest bet the player has ever been able to make.
// Changing the bet leaves the amounts alone, and only changes the chances. They are won in the jackpot game and nowhere else.
const JX=[10,50,1000],JW=[.24,.06,.02],JCASH=5,JODDS=250,JTOP=5000;
// Chances of Minor, Major and Grand in one jackpot game. JW holds at the biggest bet; smaller bets get less, but never under a quarter of it.
const jackOdds=(bet,top)=>{const f=Math.min(1,Math.max(.25,Math.sqrt(bet/top)));return JW.map(x=>x*f)};
// The game: 12 coins face down, three each of Cash (0), Minor (1), Major (2) and Grand (3). The first set of three wins.
function planJack(bet,top){let u=Math.random(),w=0;jackOdds(bet,top).forEach((p,i)=>{if(u>=0&&u<p)w=i+1;u-=p});
 const a=[0,0,0,1,1,1,2,2,2,3,3,3];for(let i=11;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}
 const n=[0,0,0,0],first=a.find(x=>++n[x]===3);return{a:a.map(x=>x===first?w:x===w?first:x),w}}
/* ---------- the glass pig and the gold pot ---------- */
// What comes out is a surprise: 1.2 to 10 times what is inside, 2.2 times on average. Small ones are common and big ones are rare.
const potPays=inside=>Math.round(inside*Math.min(10,1.2-Math.log(1-Math.random())));
