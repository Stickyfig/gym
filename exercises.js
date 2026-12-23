// Stick-figure drawings and form cues. Add a new exercise to EX and its phase labels to LAB.
// Exercise data and stick-figure kinematics. Angles in degrees: 0 points down, 90 points right (forward), 180 up, -90 left.
const L={T:50,H:13,UA:28,FA:26,TH:40,SH:38,FT:11};
const dir=a=>{const r=a*Math.PI/180;return[Math.sin(r),Math.cos(r)]};
const add=(p,a,len)=>{const d=dir(a);return[p[0]+d[0]*len,p[1]+d[1]*len]};
const KEYS=['t','hd','a1','a2','b1','b2','l1','l2','l3','m1','m2','m3','ls'];
function norm(p){if(p.pts)return p;const q={...p};q.b1??=q.a1;q.b2??=q.a2;q.m1??=q.l1;q.m2??=q.l2;q.m3??=q.l3;q.hd??=q.t;q.ls??=1;return q}
function fk(p){
  if(p.pts)return p.pts;
  const hip=p.h,neck=add(hip,p.t,L.T),head=add(neck,p.hd,L.H);
  const e1=add(neck,p.a1,L.UA),w1=add(e1,p.a2,L.FA),e2=add(neck,p.b1,L.UA),w2=add(e2,p.b2,L.FA);
  const k1=add(hip,p.l1,L.TH*p.ls),n1=add(k1,p.l2,L.SH),f1=add(n1,p.l3,L.FT);
  const k2=add(hip,p.m1,L.TH*p.ls),n2=add(k2,p.m2,L.SH),f2=add(n2,p.m3,L.FT);
  return{head,neck,hip,elbow:e1,hand:w1,elbowB:e2,handB:w2,knee:k1,ankle:n1,toe:f1,kneeB:k2,ankleB:n2,toeB:f2};
}
function lerp(a,b,u){
  if(a.pts){const o={};for(const k in a.pts)o[k]=[a.pts[k][0]+(b.pts[k][0]-a.pts[k][0])*u,a.pts[k][1]+(b.pts[k][1]-a.pts[k][1])*u];return{pts:o}}
  const o={h:[a.h[0]+(b.h[0]-a.h[0])*u,a.h[1]+(b.h[1]-a.h[1])*u]};
  for(const k of KEYS)o[k]=a[k]+(b[k]-a[k])*u;return o;
}
const EX={
row:{name:'Seated cable row',floor:148,
  equip:'<rect x="56" y="116" width="50" height="32" rx="4"/><line x1="172" y1="98" x2="172" y2="140"/>',
  cable:[206,122],
  keys:[{h:[90,112],t:175,a1:95,a2:92,l1:85,l2:75,l3:170},{h:[90,112],t:182,a1:-30,a2:80,l1:85,l2:75,l3:170}],
  seq:[[0,1,1100],[1,1,500],[1,0,1900],[0,0,500]],
  cues:['Sit tall, chest up, knees soft.','Pull the handle to your belly button, elbows close to your sides.','Squeeze your shoulder blades together for a beat.','Let it out slowly; don\'t round your back.']},
press:{name:'Chest press machine',floor:148,
  equip:'<rect x="68" y="38" width="10" height="74" rx="3"/><rect x="60" y="114" width="50" height="34" rx="4"/>',
  grip:1,
  keys:[{h:[90,108],t:180,a1:-55,a2:88,l1:88,l2:5,l3:90},{h:[90,108],t:180,a1:100,a2:95,l1:88,l2:5,l3:90}],
  seq:[[0,1,1100],[1,1,400],[1,0,1900],[0,0,500]],
  cues:['Back flat on the pad, handles level with mid-chest.','Push out until the arms are nearly straight; don\'t lock the elbows.','Two seconds back in.','Shoulders down, away from your ears.']},
pulldown:{name:'Lat pulldown, palms facing',floor:148,
  equip:'<rect x="60" y="114" width="50" height="34" rx="4"/><rect x="112" y="92" width="30" height="8" rx="3"/>',
  cableUp:1,grip:1,
  keys:[{h:[90,108],t:188,a1:172,a2:176,l1:88,l2:5,l3:90},{h:[90,108],t:188,a1:12,a2:172,l1:88,l2:5,l3:90}],
  seq:[[0,1,1100],[1,1,500],[1,0,1900],[0,0,500]],
  cues:['Handles with palms facing each other.','Lean back a little, chest up.','Pull your elbows down to your sides until your hands reach your upper chest.','Let the arms rise slowly. No jerking.']},
backext:{name:'Back extension (45° bench)',floor:148,
  equip:'<line x1="60" y1="148" x2="150" y2="148"/><line x1="138" y1="100" x2="96" y2="148"/><circle cx="140" cy="97" r="7"/><circle cx="84" cy="139" r="5"/>',
  keys:[{h:[130,90],t:135,a1:-45,a2:135,l1:-45,l2:-45,l3:-80},{h:[130,90],t:30,a1:-150,a2:30,l1:-45,l2:-45,l3:-80}],
  seq:[[0,1,1900],[1,1,400],[1,0,1200],[0,0,700]],
  cues:['Pad just below your hip bones, so you bend at the hips.','Arms crossed on your chest.','Lower slowly, then rise until your body is one straight line.','Don\'t lean back past straight. Squeeze your glutes at the top.']},
bridge:{name:'Glute bridge',floor:153,
  keys:[{h:[103,141],t:-87,hd:-90,a1:93,a2:90,l1:137,l2:18.4,l3:90},{h:[99.9,125],t:-68,hd:-90,a1:92,a2:90,l1:112,l2:8,l3:90}],
  seq:[[0,1,1100],[1,1,900],[1,0,1600],[0,0,600]],
  cues:['Feet flat, hip-width, heels near your hands.','Push through your heels and lift until shoulders, hips and knees line up.','Squeeze your glutes at the top for a second.','Ribs down: don\'t arch your lower back.']},
clam:{name:'Side-lying clam',floor:153,
  keys:[{pts:{head:[38,138],neck:[54,141],hip:[106,140],elbow:[78,134],hand:[100,132],elbowB:[46,124],handB:[34,132],knee:[138,141],ankle:[112,147],toe:[104,149],kneeB:[138,147],ankleB:[112,150],toeB:[104,151]}},
        {pts:{head:[38,138],neck:[54,141],hip:[106,140],elbow:[78,134],hand:[100,132],elbowB:[46,124],handB:[34,132],knee:[130,111],ankle:[112,147],toe:[104,149],kneeB:[138,147],ankleB:[112,150],toeB:[104,151]}}],
  seq:[[0,1,1000],[1,1,700],[1,0,1500],[0,0,500]],
  view:'Seen from the front',
  cues:['Lie on your side, hips stacked, knees bent, heels together.','Lift the top knee like a clamshell opening; feet stay touching.','Don\'t let your top hip roll back.','You should feel it in the side of your hip and buttock.']},
deadbug:{name:'Dead bug',floor:153,
  keys:[{h:[120,144],t:-90,hd:-90,a1:180,a2:180,l1:180,l2:90,l3:170},
        {h:[120,144],t:-90,hd:-90,a1:265,a2:268,b1:180,b2:180,l1:180,l2:90,l3:170,m1:97,m2:97,m3:170},
        {h:[120,144],t:-90,hd:-90,a1:180,a2:180,b1:265,b2:268,l1:97,l2:97,l3:170,m1:180,m2:90,m3:170}],
  seq:[[0,1,1600],[1,1,500],[1,0,1300],[0,2,1600],[2,2,500],[2,0,1300]],
  cues:['On your back, arms up to the ceiling, knees bent over hips.','Press your lower back into the floor and keep it there.','Reach one arm back and the opposite leg out, slowly. Breathe out.','Come back and switch sides. One reach per side counts as one rep.']},
birddog:{name:'Bird dog',floor:152,
  keys:[{h:[100,106],t:100,a1:0,a2:0,l1:0,l2:-90,l3:-95},
        {h:[100,106],t:100,a1:95,a2:95,b1:0,b2:0,l1:0,l2:-90,l3:-95,m1:-88,m2:-90,m3:-10},
        {h:[100,106],t:100,a1:0,a2:0,b1:95,b2:95,l1:-88,l2:-90,l3:-10,m1:0,m2:-90,m3:-95}],
  seq:[[0,1,1400],[1,1,700],[1,0,1200],[0,2,1400],[2,2,700],[2,0,1200]],
  cues:['Hands under shoulders, knees under hips.','Reach one arm forward and the opposite leg back until both are level.','Keep your hips square, as if a glass of water sits on your back.','Pause, return, switch sides.']},
wallpush:{name:'Wall push-up',floor:152,
  equip:'<line x1="210" y1="0" x2="210" y2="152"/>',
  keys:[{h:[124.8,84.1],t:145,a1:82.6,a2:82.6,l1:-35,l2:-35,l3:90},{h:[137,94.8],t:133,a1:60.8,a2:160,l1:-47,l2:-47,l3:90}],
  seq:[[0,1,1700],[1,1,300],[1,0,1100],[0,0,600]],
  cues:['Hands on the wall at shoulder height, a little wider than your shoulders.','Body in one straight line from head to heels.','Bend your elbows to bring your chest toward the wall, elbows angled down.','Push back to straight arms.']}
};

// ---- timed moves and stretches ----
Object.assign(EX,{
walk:{name:'Easy walk',floor:156,clock:1,lin:1,
  keys:[{h:[115,82],t:177,a1:-25,a2:-5,b1:25,b2:45,l1:25,l2:10,l3:100,m1:-20,m2:-35,m3:60},
        {h:[115,78],t:177,a1:0,a2:20,b1:0,b2:20,l1:0,l2:0,l3:90,m1:20,m2:-30,m3:70},
        {h:[115,82],t:177,a1:25,a2:45,b1:-25,b2:-5,l1:-20,l2:-35,l3:60,m1:25,m2:10,m3:100},
        {h:[115,78],t:177,a1:0,a2:20,b1:0,b2:20,l1:20,l2:-30,l3:70,m1:0,m2:0,m3:90}],
  seq:[[0,1,300],[1,2,300],[2,3,300],[3,0,300]],
  cues:['Easy pace. You could chat in full sentences.','Stand tall, let the arms swing.']},
run:{name:'Easy run',floor:156,clock:1,lin:1,
  keys:[{h:[112,80],t:172,a1:-55,a2:40,b1:30,b2:120,l1:38,l2:-5,l3:95,m1:-22,m2:-80,m3:10},
        {h:[112,78],t:172,a1:-15,a2:80,b1:-10,b2:80,l1:4,l2:-14,l3:85,m1:30,m2:-65,m3:30},
        {h:[112,80],t:172,a1:30,a2:120,b1:-55,b2:40,l1:-22,l2:-80,l3:10,m1:38,m2:-5,m3:95},
        {h:[112,78],t:172,a1:-10,a2:80,b1:-15,b2:80,l1:30,l2:-65,l3:30,m1:4,m2:-14,m3:85}],
  seq:[[0,1,170],[1,2,170],[2,3,170],[3,0,170]],
  cues:['Relaxed shoulders, light quick steps.','Full sentences should still be possible.','Slow to a walk any time you need to.']},
catcow:{name:'Cat-cow',floor:152,
  keys:[-1,1].map(s=>({pts:{head:s<0?[160,122]:[163,94],neck:[149,106],mid:[125,s<0?80:124],hip:[100,106],elbow:[149,129],hand:[149,151],elbowB:[145,129],handB:[145,151],knee:[100,146],ankle:[63,149],toe:[53,150],kneeB:[96,146],ankleB:[59,149],toeB:[49,150]}})),
  seq:[[0,1,2000],[1,1,500],[1,0,2000],[0,0,500]],
  cues:['Hands under shoulders, knees under hips.','Breathe out and round your back up, chin to chest.','Breathe in, let your belly sink and look ahead.','Move slowly, only as far as is comfortable.']},
hipflex:{name:'Kneeling hip stretch',floor:154,
  keys:[{h:[108,112],t:180,a1:-35,a2:45,l1:90,l2:0,l3:90,m1:-6,m2:-90,m3:-90},{h:[121,115],t:180,a1:-35,a2:45,l1:87,l2:-14,l3:90,m1:-25,m2:-90,m3:-90}],
  seq:[[0,1,2500],[1,1,5000],[1,0,1500],[0,0,500]],
  cues:['One knee down, the other foot flat in front.','Squeeze the buttock of the kneeling leg.','Shift your hips forward until the front of that hip stretches.','Stay tall. Don\'t arch your lower back.']}
});
EX.deadbug.alt=EX.birddog.alt=1; // one cycle already does both sides
const LAB={row:['Pull','Squeeze','Slowly back','Reset'],press:['Push','Hold','Slowly back','Reset'],pulldown:['Pull down','Squeeze','Slowly up','Reset'],backext:['Lower slowly','Pause','Rise','Top'],bridge:['Lift','Squeeze','Lower slowly','Reset'],clam:['Open','Hold','Close slowly','Reset'],deadbug:['Reach','Hold','Back','Reach other side','Hold','Back'],birddog:['Reach','Hold','Back','Other side','Hold','Back'],wallpush:['Lower slowly','Hold','Push away','Reset'],catcow:['Look up','Hold','Round up','Hold'],hipflex:['Ease forward','Hold and breathe','Ease back','Reset']};
