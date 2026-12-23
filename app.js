'use strict';
const $=id=>document.getElementById(id);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const nice=s=>new Date(s+'T12:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
const clock=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const cyc=e=>e.seq.reduce((s,x)=>s+x[2],0);
const lib=it=>EX[it.ex]||{name:it.name||it.ex,cues:it.cues||[],seq:null};
const label=it=>it.seconds?(it.seconds>=60&&it.seconds%60===0?it.seconds/60+' min':it.seconds+' s')+(it.side?' each side':''):(it.sets>1?it.sets+' × ':'')+it.reps+(it.side?' each side':'');

// ---- turn a session into a flat list of timed steps ----
function compile(ses){
  const out=[],rounds=ses.rounds||1,n=ses.items.length;
  for(let r=0;r<rounds;r++)ses.items.forEach((it,k)=>{
    const e=lib(it),sets=it.sets||1,sides=it.side&&!e.alt?2:1;
    const base={it,e,k,sets:rounds>1?rounds:sets,word:rounds>1?'Round':'Set'};
    const first=!out.length;
    out.push({...base,kind:'ready',set:rounds>1?r+1:1,dur:(it.setup??(first?10:rounds>1?20:60))*1000});
    for(let s=0;s<sets;s++){
      if(s)out.push({...base,kind:'rest',set:s+1,dur:(it.rest??75)*1000});
      for(let d=0;d<sides;d++){
        if(d)out.push({...base,kind:'switch',set:s+1,side:2,dur:8000});
        const cycle=e.seq?cyc(e):4000;
        out.push({...base,kind:'work',set:rounds>1?r+1:s+1,side:sides>1?d+1:0,cycle,dur:it.seconds?it.seconds*1000:it.reps*cycle});
      }
    }
  });
  return out;
}
const minutes=ses=>Math.round(compile(ses).reduce((s,x)=>s+x.dur,0)/60000);
// Rests and walking/running keep real time while the phone is away; sets wait for you.
const rolls=s=>s.kind!=='work'||!!s.e.clock;

// ---- state ----
let plan=window.PLAN||store.get('plan')||{days:[]},day=null,which='main',steps=[],st=null,last=0,lastDraw=0,lastSec=-1,pausedAt=0;
let sound=store.get('sound')!==false;
const save=()=>{if(st)store.set('run',{date:day.date,which,i:st.i,el:st.el,cd:st.cd,paused:st.paused,ts:Date.now(),sig:JSON.stringify(pick())})};
const pick=()=>which==='b'?day.planB:day;

// ---- screen awake: held while running, let go two minutes into a pause ----
let lock=null,asking=false;
async function awake(){if(lock||asking||!navigator.wakeLock||document.hidden||!st)return;asking=true;try{const l=await navigator.wakeLock.request('screen');if(!st)l.release();else{lock=l;l.addEventListener('release',()=>{if(lock===l)lock=null})}}catch(e){}asking=false}
function sleepOk(){if(lock){lock.release().catch(()=>{});lock=null}}

// ---- quiet beeps that mix with music ----
let ac=null;
function audio(){if(!sound)return;try{if(navigator.audioSession)navigator.audioSession.type='ambient';ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{})}catch(e){}}
function beep(f,len){if(!sound||!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}

// ---- home ----
function choose(){
  const t=iso(new Date()),ds=(plan.days||[]).slice().sort((a,b)=>a.date<b.date?-1:1);
  day=ds.find(d=>d.date===t)||null;const isToday=!!day;
  if(!day)day=ds.filter(d=>d.date<t&&d.items?.length).pop()||ds.find(d=>d.items?.length)||null;
  if(day&&!day.planB)which='main';
  return isToday;
}
function home(note){
  st=null;sleepOk();$('play').hidden=true;$('home').hidden=false;
  const isToday=choose(),ses=day&&pick(),has=!!ses?.items?.length;
  $('ttl').textContent=note||(!day?'No workout yet':!isToday?'Nothing planned today':ses.title);
  $('meta').textContent=!day?'Open this once with a connection to load your plan.':(isToday?nice(day.date):'Last one: '+ses.title+', '+nice(day.date))+(has?' · about '+minutes(ses)+' min':'')+(ses.effort?' · '+ses.effort:'');
  $('list').replaceChildren(...(has?ses.items:[]).map((it,k)=>{const li=document.createElement('li'),b=document.createElement('button'),a=document.createElement('span'),c=document.createElement('span');a.textContent=lib(it).name;c.textContent=label(it);b.append(a,c);b.onclick=()=>start(k);li.append(b);return li}));
  $('go').hidden=!has;$('go').textContent=note?'Do it again':isToday?'Start':'Do it today';
  $('alt').hidden=!day?.planB;$('alt').textContent=which==='b'?'Full session':'Short version';
  $('snd').textContent=sound?'Beeps on':'Beeps off';
}
function start(k){
  steps=compile(pick());const i=Math.max(0,steps.findIndex(s=>s.k===k));
  st={i,el:0,cd:0,paused:false};audio();show();awake();
}
function show(){$('home').hidden=true;$('play').hidden=false;enter()}

// ---- player ----
const P=a=>a[0].toFixed(1)+' '+a[1].toFixed(1);
let fig=null,seg=-1;
function setFig(e){
  if(fig&&fig.e===e)return;fig={e,keys:e.seq?e.keys.map(norm):null,total:e.seq?cyc(e):0};seg=-1;
  $('fig').style.visibility=e.seq?'':'hidden';if(!e.seq)return;
  $('fl').setAttribute('y1',e.floor);$('fl').setAttribute('y2',e.floor);$('eq').innerHTML=e.equip||'';$('view').textContent=e.view||'';
  $('cb').style.display=e.cable||e.cableUp?'':'none';$('gp').style.display=e.cable||e.cableUp||e.grip?'':'none';
}
function draw(ms){
  const e=fig.e;if(!e.seq)return'';let t=ms%fig.total,i=0;while(t>e.seq[i][2]){t-=e.seq[i][2];i++}
  const s=e.seq[i],f=t/s[2],u=s[0]===s[1]?0:e.lin?f:(1-Math.cos(Math.PI*f))/2;
  if(!(s[0]===s[1]&&seg===i)){ // nothing moves during a hold, so don't redraw
    const J=fk(lerp(fig.keys[s[0]],fig.keys[s[1]],u));
    const back=J.mid?`M${P(J.hip)}Q${P(J.mid)} ${P(J.neck)}`:`M${P(J.hip)}L${P(J.neck)}`;
    $('bd').setAttribute('d',`${back}M${P(J.neck)}L${P(J.elbow)}L${P(J.hand)}M${P(J.hip)}L${P(J.knee)}L${P(J.ankle)}L${P(J.toe)}`);
    $('far').setAttribute('d',`M${P(J.neck)}L${P(J.elbowB)}L${P(J.handB)}M${P(J.hip)}L${P(J.kneeB)}L${P(J.ankleB)}L${P(J.toeB)}`);
    $('hd').setAttribute('cx',J.head[0]);$('hd').setAttribute('cy',J.head[1]);
    $('gp').setAttribute('cx',J.hand[0]);$('gp').setAttribute('cy',J.hand[1]);
    const a=e.cable||[J.hand[0],0],c=$('cb');c.setAttribute('x1',a[0]);c.setAttribute('y1',a[1]);c.setAttribute('x2',J.hand[0]);c.setAttribute('y2',J.hand[1]);
  }
  seg=i;return(LAB[fig.e.id]||[])[i]||'';
}
for(const k in EX)EX[k].id=k;
function enter(){
  const s=steps[st.i],n=pick().items.length;lastSec=-1;setFig(s.e);
  $('flip').setAttribute('transform',s.side===2?'translate(240 0) scale(-1 1)':'');
  $('nm').textContent=s.e.name;$('pos').textContent=(s.k+1)+' of '+n;
  $('sub').textContent=[s.sets>1?s.word+' '+s.set+' of '+s.sets:'',s.side?(s.side===1?'first side':'other side'):'',s.kind==='ready'?label(s.it):''].filter(Boolean).join(' · ').replace(/^f/,'F').replace(/^o/,'O');
  $('cues').replaceChildren(...[s.it.note,...s.e.cues].filter(Boolean).slice(0,4).map(c=>{const li=document.createElement('li');li.textContent=c;return li}));
  const cu=$('cues');while(cu.childElementCount>1&&cu.scrollHeight>cu.clientHeight)cu.lastChild.remove(); // whole lines only
  $('prog').replaceChildren(...pick().items.map((_,k)=>{const x=document.createElement('i');x.className=k<s.k?'d':k===s.k?'c':'';return x}));
  sync();paint();save();
}
function sync(){$('pp').textContent=st.paused?'Resume':'Pause'}
function big(a,b){const n=$('num'),k=a+'|'+b;if(n.dataset.k===k)return;n.dataset.k=k;n.textContent=a;if(b){const m=document.createElement('small');m.textContent=b;n.append(m)}}
function paint(){
  const s=steps[st.i],left=(s.dur-st.el)/1000,work=s.kind==='work';
  // before a set the figure previews the move; during it, it sets the pace
  const phase=draw(st.el);
  let head=st.paused?'Paused':st.cd>0?'Starting again':work?phase||(s.e.clock?'Keep going':'Go'):{ready:'Get set up',rest:'Rest',switch:'Switch sides'}[s.kind];
  if($('ph').textContent!==head)$('ph').textContent=head;
  if(st.cd>0)big(Math.ceil(st.cd/1000),'');
  else if(work&&s.it.reps)big(Math.min(s.it.reps,Math.floor(st.el/s.cycle)+1),'of '+s.it.reps);
  else big(clock(left),'');
  const c=st.cd>0?Math.ceil(st.cd/1000):Math.ceil(left);
  if(c!==lastSec){if(!st.paused&&lastSec!==-1&&c<=3&&c>0&&(st.cd>0||!work||s.it.seconds))beep(660,.12);lastSec=c}
}
function go(d,byHand){
  const i=st.i+d;if(i<0){st.el=0;return enter()}
  if(i>=steps.length)return finish();
  st.i=i;st.el=0;st.cd=0;if(byHand&&st.paused)resume();
  if(!byHand)beep(steps[i].kind==='work'?990:520,.35);
  enter();
}
function finish(){beep(990,.6);store.del('run');home('Session done')}
function pause(){st.paused=true;pausedAt=Date.now();sync();paint();save()}
function resume(){st.paused=false;if(!rolls(steps[st.i])&&st.el>0)st.cd=3000;last=performance.now();audio();awake();sync();save()}
const toggle=()=>st.paused?resume():pause();

function frame(now){
  requestAnimationFrame(frame);
  if(!st||document.hidden){last=now;return}
  if(st.paused){last=now;if(lock&&Date.now()-pausedAt>120000)sleepOk();return}
  if(now-lastDraw<40)return; // about 25 drawings a second is enough, and saves battery
  lastDraw=now;let dt=Math.min(now-last,1000);last=now;
  if(st.cd>0){st.cd=Math.max(0,st.cd-dt)}else st.el+=dt;
  if(st.el>=steps[st.i].dur)return go(1);
  paint();if(Date.now()-(frame.s||0)>5000){frame.s=Date.now();save()}
}
// ---- coming back after a lock, a call, or iOS closing the app ----
function back(away){
  if(st.paused)return;
  let s=steps[st.i],long=away>600000;
  if(rolls(s)){
    st.cd=0;
    while(rolls(s)){
      const left=s.dur-st.el;if(away<left){st.el+=away;break}
      away-=left;if(st.i+1>=steps.length){st.el=s.dur;break}
      s=steps[++st.i];st.el=0;if(!rolls(s))st.cd=3000;
    }
  }else st.cd=3000;
  if(long&&!s.e.clock){st.paused=true;pausedAt=Date.now()}
}
function restore(){
  const r=store.get('run');if(!r||r.date===undefined)return false;
  choose();if(!day||day.date!==r.date||Date.now()-r.ts>6*3600e3){store.del('run');return false}
  which=r.which;if(which==='b'&&!day.planB||JSON.stringify(pick())!==r.sig){which='main';store.del('run');return false}
  steps=compile(pick());if(!steps[r.i])return false;
  st={i:r.i,el:r.el,cd:r.cd,paused:r.paused};back(Date.now()-r.ts);show();awake();return true;
}
let hid=0;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){hid=Date.now();save();return}
  last=performance.now();
  if(st){if(hid)back(Date.now()-hid);hid=0;enter();if(!st.paused)awake()}else refresh();
});
addEventListener('pagehide',()=>{if(!document.hidden)save()});

// ---- taps and swipes ----
let p0=null;const pl=$('play');
pl.addEventListener('pointerdown',e=>{p0={x:e.clientX,y:e.clientY,b:!!e.target.closest('button')};if(st&&!st.paused)awake();audio()});
pl.addEventListener('pointerup',e=>{
  if(!p0||!st)return;const dx=e.clientX-p0.x,dy=e.clientY-p0.y,b=p0.b;p0=null;
  if(Math.abs(dy)>50&&Math.abs(dy)>Math.abs(dx))go(dy<0?1:-1,true);
  else if(Math.abs(dx)>60)go(dx<0?1:-1,true);
  else if(!b&&Math.hypot(dx,dy)<12)toggle();
});
pl.addEventListener('pointercancel',()=>p0=null);
$('next').onclick=()=>st&&go(1,true);$('prev').onclick=()=>st&&go(-1,true);$('pp').onclick=()=>st&&toggle();
$('quit').onclick=()=>{store.del('run');home()};
$('go').onclick=()=>start(0);
$('alt').onclick=()=>{which=which==='b'?'main':'b';home()};
$('snd').onclick=()=>{sound=!sound;store.set('sound',sound);audio();home();setTimeout(()=>beep(660,.15),80)};

// ---- plan: use the saved copy at once, then fetch the newest ----
async function refresh(){
  if(window.PLAN)return;
  try{const r=await fetch('plan.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const p=await r.json();if(!Array.isArray(p.days))return;const changed=JSON.stringify(p)!==JSON.stringify(plan);plan=p;store.set('plan',p);
    // tonight's plan can use a drawing this saved copy doesn't have yet: fetch it and reload once
    if(!st&&!sessionStorage.fresh&&p.days.some(d=>[...(d.items||[]),...(d.planB?.items||[])].some(i=>!EX[i.ex]&&!i.name))){sessionStorage.fresh=1;await fetch('exercises.js?fresh='+Date.now());return location.reload()}
    if(!st&&(changed||!day||day.date!==iso(new Date())))home()}catch(e){}
}
if(!restore())home();
refresh();requestAnimationFrame(frame);
if('serviceWorker'in navigator&&!window.PLAN)navigator.serviceWorker.register('sw.js').catch(()=>{});
