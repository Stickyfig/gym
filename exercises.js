// Stick-figure drawings, form cues and posture checks.
//
// A pose is a set of numbers. Angles are in degrees: 0 points down, 90 right (the way the figure faces), 180 up, -90 left.
//   h hip position; t torso (hip to neck); hd head; sp spine bend (+ rounds the back, - arches it)
//   a1,a2 near upper arm and forearm; l1,l2,l3 near thigh, shin and foot; b1,b2 and m1,m2,m3 the same for the far side (default: same as near)
//   hn/hnB and ft/ftB pin a hand or ankle to a point instead; el/kn say which way that elbow or knee bends (1 or -1)
// An exercise has:
//   keys = poses, seq = [[from pose, to pose, ms], ...] for one rep, LAB = the word shown for each part of seq
//   checks = the one or two posture points that matter most: {bad: pose, good: pose, part: what to colour, no: '...', yes: '...'}
//   trail = a joint whose path is drawn as a dotted line; headTop = draw the head over the near arm
//   fk = a pose function of its own for figures drawn in 3D, with mat = its floor mat (x from, x to, z from, z to)
//   vb = the part of the drawing to show (viewBox), so small figures fill the screen
const L={T:50,H:19,UA:28,FA:26,TH:40,SH:38,FT:11};
const dir=a=>{const r=a*Math.PI/180;return[Math.sin(r),Math.cos(r)]};
const add=(p,a,len)=>{const d=dir(a);return[p[0]+d[0]*len,p[1]+d[1]*len]};
// two-bone reach: where the elbow or knee goes when the hand or ankle is pinned
function reach(a,b,l1,l2,s){
  let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;const ux=dx/d,uy=dy/d;d=Math.min(d,l1+l2-.01);
  const c=(l1*l1+d*d-l2*l2)/(2*l1*d),q=Math.sqrt(Math.max(0,1-c*c))*s;
  return[[a[0]+l1*(ux*c-uy*q),a[1]+l1*(uy*c+ux*q)],[a[0]+ux*d,a[1]+uy*d]];
}
function norm(p){const q={...p};q.b1??=q.a1;q.b2??=q.a2;q.m1??=q.l1;q.m2??=q.l2;q.m3??=q.l3;q.hd??=q.t;q.sp??=0;if(q.hn)q.hnB??=q.hn;if(q.ft&&q.ftB===undefined)q.ftB=q.ft;return q}
function fk(p){
  const hip=p.h,neck=add(hip,p.t,L.T),head=add(neck,p.hd,L.H),pd=dir(p.t+90);
  const mid=[(hip[0]+neck[0])/2+pd[0]*p.sp*2,(hip[1]+neck[1])/2+pd[1]*p.sp*2];
  const limb=(o,pin,a,b,l1,l2,s)=>{if(pin)return reach(o,pin,l1,l2,s);const j=add(o,a,l1);return[j,add(j,b,l2)]};
  const [e1,w1]=limb(neck,p.hn,p.a1,p.a2,L.UA,L.FA,p.el??1),[e2,w2]=limb(neck,p.hnB,p.b1,p.b2,L.UA,L.FA,p.el??1);
  const [k1,n1]=limb(hip,p.ft,p.l1,p.l2,L.TH,L.SH,p.kn??-1),[k2,n2]=limb(hip,p.ftB,p.m1,p.m2,L.TH,L.SH,p.kn??-1);
  return{head,neck,nose:add(head,p.hd-90,10),mid,hip,elbow:e1,hand:w1,elbowB:e2,handB:w2,knee:k1,ankle:n1,toe:add(n1,p.l3,L.FT),kneeB:k2,ankleB:n2,toeB:add(n2,p.m3,L.FT)};
}
function lerp(a,b,u){const o={};for(const k in {...a,...b}){const x=a[k]??b[k],y=b[k]??a[k];o[k]=Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*u):x+(y-x)*u}return o}

// ---- the clam is modelled in 3D, because a flat side view hides what matters ----
// x runs from head to feet, y is up, z comes toward you. The camera stands in front of you, near your head.
const CAM={yaw:-32,tilt:22,s:1.2,x:112,y:112};
function cam([x,y,z]){const a=CAM.yaw*Math.PI/180,b=CAM.tilt*Math.PI/180,X=x*Math.cos(a)-z*Math.sin(a),d=x*Math.sin(a)+z*Math.cos(a);return[CAM.x+X*CAM.s,CAM.y+(d*Math.sin(b)-y*Math.cos(b))*CAM.s]}
function clamFk(p){ // open = how far the top knee lifts, roll = how far the top hip tips back, gap = feet apart
  const W=20,r=p.roll*Math.PI/180,rs=r*.8;
  const hb=[0,7,0],ht=[0,7+W*Math.cos(r),-W*Math.sin(r)],sb=[-50,7,0],st=[-50,7+(W+3)*Math.cos(rs),-(W+3)*Math.sin(rs)];
  const kb=[29,4,28],ab=[56,4,1],at=[56,13+p.gap,1-p.gap*.2];
  // swing the top knee around the line from top hip to top ankle
  const ax=at.map((v,i)=>v-ht[i]),n=Math.hypot(...ax),u=ax.map(v=>v/n),mid=ht.map((v,i)=>v+u[i]*n*.51),R=28,th=(p.open-12)*Math.PI/180;
  const f=[0,0,1],dt=f[2]*u[2],e1=f.map((v,i)=>v-u[i]*dt),el=Math.hypot(...e1),a=e1.map(v=>v/el),b=[u[1]*a[2]-u[2]*a[1],u[2]*a[0]-u[0]*a[2],u[0]*a[1]-u[1]*a[0]],sg=b[1]<0?-1:1;
  const kt=mid.map((v,i)=>v+R*(a[i]*Math.cos(th)+sg*b[i]*Math.sin(th)));
  const o={sb,st,hb,ht,neckA:[-58,15,0],head:[-73,16,2],nose:[-73,16,12],elbow:[-28,40*Math.cos(rs),-40*Math.sin(rs)+4],hand:[-6,ht[1]+3,ht[2]+3],elbowB:[-72,3,22],handB:[-88,4,2],knee:kt,ankle:at,toe:[64,13+p.gap,9],kneeB:kb,ankleB:ab,toeB:[64,4,9]};
  for(const k in o)o[k]=cam(o[k]);
  o.neck=o.st;o.hip=o.ht;return o;
}
function bookFk(p){ // turn = arm angle (0 in front, 90 up, 180 behind), chest and look = how far the chest and face turn, lift = top knee and hip rolling back
  const R=Math.PI/180,c=p.chest*R,h=p.lift*R,W=20,at=(o,a,n)=>[o[0],o[1]+Math.sin(a*R)*n,o[2]+Math.cos(a*R)*n];
  const hb=[0,7,0],ht=[0,7+W*Math.cos(h*.8),-W*Math.sin(h*.8)],sb=[-50,7,0],st=[-50,7+23*Math.cos(c),-23*Math.sin(c)],kt=at(ht,p.lift*1.1-13,40),head=[-74,15,2];
  const o={sb,st,hb,ht,head,nose:at(head,p.look,10),elbow:at(st,p.turn,28),hand:at(st,p.turn,54),elbowB:[-50,4,28],handB:[-50,4,54],
    knee:kt,ankle:[38,kt[1]*.55+6,kt[2]-1],toe:[41,kt[1]*.55+5,kt[2]+9],kneeB:[2,5,40],ankleB:[40,5,40],toeB:[43,5,50]};
  for(const k in o)o[k]=cam(o[k]);
  o.neck=o.st;o.hip=o.ht;return o;
}
const matPath=(x0,x1,z0,z1)=>'M'+[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]].map(p=>cam(p).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';

const mix=(a,b)=>({...a,...b});
const seat='<rect x="58" y="120" width="56" height="9" rx="4"/><path d="M84 129V150M68 150H102"/>';
// ---- starting poses ----
const ROW={h:[92,111],t:178,a1:86,a2:90,l1:78,l2:80,l3:165},ROW2=mix(ROW,{t:182,a1:-38,a2:72});
const PRS={h:[90,111],t:180,a1:-50,a2:92,l1:88,l2:4,l3:90},PRS2=mix(PRS,{a1:96,a2:86});
const PUL={h:[90,111],t:190,a1:170,a2:176,l1:88,l2:4,l3:90},PUL2=mix(PUL,{a1:8,a2:166});
const BEX={h:[126,76],t:135,a1:-38,a2:128,l1:-45,l2:-45,l3:20},BEX2=mix(BEX,{t:42,a1:-131,a2:35});
const BRG={h:[106,142],t:-88,hd:-92,a1:92,a2:90,ft:[142,147],l3:90},BRG2=mix(BRG,{h:[102.5,124],t:-69,hd:-90,a1:88,a2:90});
const BUG={h:[118,143],t:-90,hd:-92,a1:180,a2:180,b1:180,b2:180,l1:180,l2:90,l3:165,m1:180,m2:90,m3:165};
const BUG2=mix(BUG,{a1:262,a2:266,m1:98,m2:96}),BUG3=mix(BUG,{b1:262,b2:266,l1:98,l2:96});
const BRD={h:[100,107],t:101,hd:88,a1:0,a2:0,b1:0,b2:0,l1:0,l2:-88,l3:-92,m1:0,m2:-88,m3:-92};
const BRD2=mix(BRD,{a1:98,a2:98,m1:-84,m2:-84,m3:-20}),BRD3=mix(BRD,{b1:98,b2:98,l1:-84,l2:-84,l3:-20});
const WAL={h:[119.7,84.1],t:145,hn:[201,48],el:1,ft:[75,148],l3:90},WAL2=mix(WAL,{h:[130.2,92.8],t:135});
const WLK={h:[115,82],t:178,a1:-25,a2:-5,b1:25,b2:45,l1:25,l2:10,l3:100,m1:-20,m2:-35,m3:60};
const RUN={h:[112,80],t:172,a1:-55,a2:40,b1:30,b2:120,l1:38,l2:-5,l3:95,m1:-22,m2:-80,m3:10};
const RUNL={h:[112,79],t:172,a1:-35,a2:60,b1:10,b2:100,l1:16,l2:-14,l3:88,m1:5,m2:-88,m3:0};
const CAT={h:[98,108],t:101,hn:[147.5,150],el:1,l1:0,l2:-88,l3:-92};
const CATUP=mix(CAT,{sp:10,hd:35}),CATDN=mix(CAT,{sp:-7,hd:128});
const HFX={h:[106,110],t:180,a1:-38,a2:48,ft:[150,150],l3:90,m1:-4,m2:-88,m3:-90,ftB:null},HFX2=mix(HFX,{h:[120,114],m1:-24});

const SHG={h:[90,109],t:180,a1:16,a2:152,l1:86,l2:2,l3:90},SHG2=mix(SHG,{t:126,a1:-38,a2:98});
const FLX={h:[106,143],t:91,hd:98,a1:-92,a2:-90,l1:-90,l2:-90,l3:-90},FLX2=mix(FLX,{t:106,sp:-3,hd:106,a1:-84,a2:-86});
const BOOK={turn:0,chest:0,look:0,lift:0},BOOK2={turn:158,chest:58,look:105,lift:0};

const EX={
row:{name:'Seated cable row',floor:154,cable:[212,98],vb:'36 22 196 138',
  equip:seat+'<path d="M166 96L174 134"/><rect x="206" y="40" width="16" height="114" rx="3"/>',
  keys:[ROW,ROW2],seq:[[0,1,1100],[1,1,500],[1,0,1900],[0,0,500]],
  checks:[{part:['back'],bad:mix(ROW,{t:148,sp:9,hd:120,a1:72,a2:80}),good:ROW,no:'Rounding forward',yes:'Sit tall, chest up'},
    {part:['back'],bad:mix(ROW2,{t:212,a1:-15,a2:92}),good:ROW2,no:'Leaning back to pull',yes:'Body still, elbows go back'}],
  cues:['Knees soft, feet flat on the plate.','Pull the handle to your belly button, elbows close to your sides.','Squeeze your shoulder blades together for a beat.','Let it out slowly.']},
press:{name:'Chest press machine',floor:154,grip:1,vb:'36 22 196 138',
  equip:seat+'<rect x="69" y="44" width="11" height="74" rx="4"/>',
  keys:[PRS,PRS2],seq:[[0,1,1100],[1,1,400],[1,0,1900],[0,0,500]],
  checks:[{part:['back'],bad:mix(PRS2,{h:[95,111],t:172,sp:-9,hd:165}),good:PRS2,no:'Arching off the pad',yes:'Shoulder blades on the pad'},
    {part:['arm'],bad:mix(PRS,{a1:-62,a2:140}),good:PRS,no:'Hands too high',yes:'Hands level with mid-chest'}],
  cues:['Set the seat so the handles are level with mid-chest.','Push out until your arms are nearly straight. Don\'t snap the elbows.','Two seconds back in.','Wrists straight, shoulders down.']},
pulldown:{name:'Lat pulldown, palms facing',floor:154,cableUp:1,grip:1,vb:'22 -12 196 172',
  equip:seat+'<rect x="112" y="92" width="26" height="11" rx="5"/><path d="M125 103V112"/><path d="M60 -8H150"/>',
  keys:[PUL,PUL2],seq:[[0,1,1100],[1,1,500],[1,0,1900],[0,0,500]],
  checks:[{part:['back'],bad:mix(PUL2,{t:222,a1:30,a2:170}),good:PUL2,no:'Swinging back',yes:'Small lean, then stay still'},
    {part:['arm'],bad:mix(PUL2,{t:176,hd:148,a1:-42,a2:172}),good:PUL2,no:'Pulling behind your neck',yes:'Down to your upper chest'}],
  cues:['Pads snug on your thighs. Palms face each other.','Shoulders down first, then pull.','Drive your elbows down to your sides.','Let the arms rise slowly. No jerking.']},
backext:{name:'Back extension (45° bench)',trail:'head',floor:154,vb:'36 -10 180 170',
  equip:'<path d="M64 154H176M74 154L70 134M130 154L128 100"/><rect x="-15" y="-6" width="30" height="12" rx="5" transform="translate(126 98) rotate(-45)"/><path d="M60 138L84 146"/><circle cx="68" cy="121" r="5"/>',
  keys:[BEX,BEX2],seq:[[0,1,1900],[1,1,400],[1,0,1200],[0,0,700]],
  checks:[{part:['back'],bad:mix(BEX,{t:160,sp:-9,hd:180,a1:-10,a2:155}),good:BEX,no:'Bending back past straight',yes:'Stop at one straight line'},
    {part:['back'],bad:mix(BEX2,{t:52,sp:12,hd:-5}),good:BEX2,no:'Curling your back down',yes:'Back long, fold at the hips'}],
  cues:['Pad just below the crease of your hips, so you can fold.','Arms crossed on your chest.','Lower slowly, then rise by squeezing your buttocks.','No swinging.']},
bridge:{name:'Glute bridge',floor:152,vb:'18 66 156 98',
  keys:[BRG,BRG2],seq:[[0,1,1100],[1,1,900],[1,0,1600],[0,0,600]],
  checks:[{part:['back'],bad:mix(BRG2,{h:[100,112],t:-57,sp:-9}),good:BRG2,no:'Arching your lower back',yes:'Straight, shoulders to knees'},
    {part:['foot'],bad:mix(BRG2,{ft:[143,138],l3:42}),good:BRG2,no:'Pushing through your toes',yes:'Push through your heels'}],
  cues:['Feet flat, hip-width apart, heels under your knees.','Breathe out and lift.','Squeeze your buttocks at the top, then stop. Higher isn\'t better.','Lower slowly.']},
clam:{name:'Side-lying clam',fk:clamFk,mat:[-98,78,-22,46],vb:'14 38 196 116',trail:'knee',
  keys:[{open:0,roll:0,gap:0},{open:64,roll:0,gap:0}],seq:[[0,1,1000],[1,1,700],[1,0,1500],[0,0,500]],
  checks:[{part:['hips'],bad:{open:88,roll:42,gap:0},good:{open:64,roll:0,gap:0},no:'Top hip rolling back',yes:'Hips stacked, top hip still'},
    {part:['feet'],bad:{open:50,roll:0,gap:20},good:{open:64,roll:0,gap:0},no:'Feet coming apart',yes:'Heels stay together'}],
  cues:['On your side, head on your arm, knees bent to a right angle, heels in line with your back.','Top hand on your hip, so you feel it if the hip tips.','Lift only the top knee, like a shell opening. Small is fine.']},
deadbug:{name:'Dead bug',headTop:1,floor:152,vb:'2 58 208 106',alt:1,
  keys:[BUG,BUG2,BUG3],seq:[[0,1,1600],[1,1,500],[1,0,1300],[0,2,1600],[2,2,500],[2,0,1300]],
  checks:[{part:['back'],bad:mix(BUG2,{sp:-9}),good:BUG2,no:'Lower back lifting off',yes:'Lower back pressed down'},
    {part:['arm','legB','leg'],bad:mix(BUG,{a1:262,a2:266,l1:98,l2:96}),good:BUG2,no:'Same arm and leg',yes:'Opposite arm and leg'}],
  cues:['On your back, arms to the ceiling, knees above your hips.','Reach one arm back and the opposite leg out, slowly. Breathe out.','If your back lifts, reach less far.','One reach on each side counts as one rep.']},
birddog:{name:'Bird dog',headTop:1,floor:154,vb:'8 52 216 110',alt:1,
  keys:[BRD,BRD2,BRD3],seq:[[0,1,1400],[1,1,700],[1,0,1200],[0,2,1400],[2,2,700],[2,0,1200]],
  checks:[{part:['back','arm','legB'],bad:mix(BRD2,{m1:-122,m2:-125,m3:-60,sp:-9}),good:BRD2,no:'Leg too high, back sagging',yes:'Arm, back and leg in one line'},
    {part:['head'],bad:mix(BRD2,{hd:150}),good:BRD2,no:'Looking up',yes:'Eyes on the floor'}],
  cues:['Hands under shoulders, knees under hips.','Reach one arm forward and the opposite leg back.','Keep your hips level, as if a glass of water sits on your back.','Pause, return, switch sides.']},
wallpush:{name:'Wall push-up',floor:153,vb:'44 6 176 152',
  equip:'<path d="M208 -20V153"/>',
  keys:[WAL,WAL2],seq:[[0,1,1700],[1,1,300],[1,0,1100],[0,0,600]],
  checks:[{part:['back','leg'],bad:mix(WAL2,{h:[137,101],t:147,sp:-6}),good:WAL2,no:'Hips sagging',yes:'Straight line, head to heels'},
    {part:['head'],bad:mix(WAL2,{hd:108}),good:WAL2,no:'Head poking forward',yes:'Chin gently tucked'}],
  cues:['Hands on the wall at shoulder height, a little wider than your shoulders.','Bend your elbows to bring your chest to the wall.','Elbows angle down, not straight out.','Push back until your arms are nearly straight.']},
openbook:{name:'Open book',fk:bookFk,mat:[-98,62,-52,60],vb:'-20 22 234 142',trail:'hand',
  keys:[BOOK,BOOK2],seq:[[0,1,2200],[1,1,1800],[1,0,2000],[0,0,500]],
  checks:[{part:['leg','knees'],bad:mix(BOOK2,{lift:42}),good:BOOK2,no:'Knees rolling open',yes:'Knees together, on the floor'},
    {part:['back','head'],bad:mix(BOOK2,{chest:0,look:0,turn:140}),good:BOOK2,no:'Only the arm moving',yes:'Chest turns, eyes follow hand'}],
  cues:['On your side, head supported, hips and knees bent to right angles.','Arms straight out in front, palms together.','Breathe out as you open the top arm up and over.','Go only as far as your knees stay down. Your hand need not reach the floor.']},
seathinge:{name:'Seated hip hinge',floor:152,vb:'34 26 168 132',trail:'head',
  equip:'<rect x="34" y="118" width="86" height="10" rx="4"/><path d="M48 128V152M104 128V152"/>',
  keys:[SHG,SHG2],seq:[[0,1,1900],[1,1,500],[1,0,1300],[0,0,600]],
  checks:[{part:['back'],bad:mix(SHG2,{t:128,sp:12,hd:72}),good:SHG2,no:'Rounding your back',yes:'Back flat, fold at the hips'},
    {part:['head'],bad:mix(SHG2,{hd:172}),good:SHG2,no:'Craning your neck up',yes:'Neck in line with your back'}],
  cues:['Sit near the front of a bench, feet flat and wider than your hips.','Arms crossed on your chest.','Tip forward from your hips, only as far as your back stays flat.','Press your feet down and sit tall again.']},
floorext:{name:'Floor back extension',floor:153,vb:'8 78 188 84',headTop:1,
  keys:[FLX,FLX2],seq:[[0,1,1300],[1,1,1200],[1,0,1500],[0,0,600]],
  checks:[{part:['back'],bad:mix(FLX2,{t:130,sp:-12,hd:140}),good:FLX2,no:'Arching as high as you can',yes:'Small lift, hips stay down'},
    {part:['head'],bad:mix(FLX2,{hd:158}),good:FLX2,no:'Looking up',yes:'Neck long, eyes on the floor'}],
  cues:['Face down, legs straight, arms by your sides.','Squeeze your buttocks and press your hips into the floor.','Lift your chest a few centimetres, slowly. No jerking.','Lower slowly. Stop if your lower back hurts.']},
walk:{name:'Easy walk',floor:156,clock:1,lin:1,vb:'36 -4 156 166',
  keys:[WLK,{h:[115,78],t:178,a1:0,a2:20,b1:0,b2:20,l1:0,l2:0,l3:90,m1:20,m2:-30,m3:70},mix(WLK,{a1:25,a2:45,b1:-25,b2:-5,l1:-20,l2:-35,l3:60,m1:25,m2:10,m3:100}),{h:[115,78],t:178,a1:0,a2:20,b1:0,b2:20,l1:20,l2:-30,l3:70,m1:0,m2:0,m3:90}],
  seq:[[0,1,300],[1,2,300],[2,3,300],[3,0,300]],
  checks:[{part:['back','head'],bad:mix(WLK,{t:160,sp:8,hd:115}),good:WLK,no:'Slumping, looking down',yes:'Stand tall, eyes ahead'}],
  cues:['Easy pace. You could chat in full sentences.','Let your arms swing.']},
run:{name:'Easy run',floor:156,clock:1,lin:1,vb:'32 -6 160 168',
  keys:[RUN,{h:[112,78],t:172,a1:-15,a2:80,b1:-10,b2:80,l1:4,l2:-14,l3:85,m1:30,m2:-65,m3:30},mix(RUN,{a1:30,a2:120,b1:-55,b2:40,l1:-22,l2:-80,l3:10,m1:38,m2:-5,m3:95}),{h:[112,78],t:172,a1:-10,a2:80,b1:-15,b2:80,l1:30,l2:-65,l3:30,m1:4,m2:-14,m3:85}],
  seq:[[0,1,170],[1,2,170],[2,3,170],[3,0,170]],
  checks:[{part:['leg'],bad:mix(RUNL,{h:[112,86],l1:38,l2:32,l3:118}),good:RUNL,no:'Foot landing far in front',yes:'Foot lands close to under you'},
    {part:['back','head'],bad:mix(RUNL,{t:154,sp:7,hd:120}),good:RUNL,no:'Hunched over',yes:'Tall, lean from the ankles'}],
  cues:['Relaxed shoulders, light quick steps.','Full sentences should still be possible.','Slow to a walk any time you need to.']},
catcow:{name:'Cat-cow',floor:155,vb:'32 56 168 106',
  keys:[CATUP,CATDN],seq:[[0,1,2000],[1,1,500],[1,0,2000],[0,0,500]],
  checks:[{part:['arm'],bad:mix(CATDN,{hn:[180,150],h:[106,110],l1:-9}),good:CATDN,no:'Hands too far forward',yes:'Hands under your shoulders'}],
  cues:['Knees under your hips.','Breathe out and round your back up, chin to chest.','Breathe in, let your belly sink and look ahead.','Move slowly, only as far as is comfortable.']},
hipflex:{name:'Kneeling hip stretch',floor:155,vb:'36 16 156 146',
  keys:[HFX,HFX2],seq:[[0,1,2500],[1,1,5000],[1,0,1500],[0,0,500]],
  checks:[{part:['back'],bad:mix(HFX2,{t:192,sp:-10}),good:HFX2,no:'Arching your lower back',yes:'Stay tall, squeeze that buttock'}],
  cues:['One knee down, the other foot flat in front.','Shift your hips forward until the front of the kneeling hip stretches.','Breathe slowly. A gentle pull, never sharp.']}
};
const LAB={row:['Pull','Squeeze','Slowly back','Reset'],press:['Push','Hold','Slowly back','Reset'],pulldown:['Pull down','Squeeze','Slowly up','Reset'],backext:['Lower slowly','Pause','Rise','Top'],bridge:['Lift','Squeeze','Lower slowly','Reset'],clam:['Open','Hold','Close slowly','Reset'],deadbug:['Reach','Hold','Back','Other side','Hold','Back'],birddog:['Reach','Hold','Back','Other side','Hold','Back'],wallpush:['Lower slowly','Hold','Push away','Reset'],catcow:['Look up','Hold','Round up','Hold'],openbook:['Open slowly','Breathe out','Slowly back','Reset'],seathinge:['Tip forward','Hold','Sit tall','Reset'],floorext:['Lift a little','Hold','Lower slowly','Reset'],hipflex:['Ease forward','Hold and breathe','Ease back','Reset']};

// ---- drawing ----
const GOOD='#3ddc84',BAD='#ff5a52';
const pt=a=>a[0].toFixed(1)+' '+a[1].toFixed(1);
class Fig{
  constructor(g){
    this.g=g;
    g.innerHTML='<path class="mat"/><path class="fl"/><g class="eq"></g><path class="cb"/><path class="tr"/><path class="far"/><path class="halo t"/><path class="torso"/><g class="head"><circle r="9.5"/><circle r="3.2"/></g><path class="halo"/><path class="near"/><path class="halo"/><path class="near"/><circle class="gp" r="4"/><path class="mk"/><circle class="mr"/><circle class="mr"/>';
    const c=[...g.children];[this.mat,this.fl,this.eq,this.cb,this.tr,this.far,this.th,this.torso,this.head,this.lh,this.leg,this.ah,this.arm,this.gp,this.mk,this.r1,this.r2]=c;
  }
  set(e){
    this.e=e;this.keys=e.keys.map(e.fk?x=>x:norm);
    this.checks=(e.checks||[]).map(c=>({...c,bad:e.fk?c.bad:norm(c.bad),good:e.fk?c.good:norm(c.good)}));
    this.eq.innerHTML=e.equip||'';
    this.mat.setAttribute('d',e.fk?matPath(...e.mat):'');
    this.fl.setAttribute('d',e.fk?'':`M-200 ${e.floor}H440`);
    this.cb.style.display=e.cable||e.cableUp?'':'none';this.gp.style.display=e.cable||e.grip?'':'none';
    // dotted path of the part that moves most
    let d='';if(e.trail)for(let i=0;i<=12;i++)d+=(i?'L':'M')+pt((e.fk||fk)(lerp(this.keys[0],this.keys[1],i/12))[e.trail]);this.tr.setAttribute('d',d);
    this.g.insertBefore(this.head,e.headTop?this.gp:this.lh);
    this.torso.style.strokeWidth=e.fk?9:15;this.th.style.strokeWidth=e.fk?0:20;
  }
  // pose from a to b (u from 0 to 1); parts in `mark` are coloured, everything else stays white
  pose(a,b,u,mark,color){
    const e=this.e,J=(e.fk||fk)(lerp(a,b,u)),S=(n,k,v)=>n.setAttribute(k,v);
    const torso=e.fk?`M${pt(J.sb)}L${pt(J.st)}L${pt(J.ht)}L${pt(J.hb)}Z`:`M${pt(J.hip)}Q${pt(J.mid)} ${pt(J.neck)}`;
    const arm=`M${pt(J.neck)}L${pt(J.elbow)}L${pt(J.hand)}`,leg=`M${pt(J.hip)}L${pt(J.knee)}L${pt(J.ankle)}L${pt(J.toe)}`;
    const armB=`M${pt(e.fk?J.sb:J.neck)}L${pt(J.elbowB)}L${pt(J.handB)}`,legB=`M${pt(e.fk?J.hb:J.hip)}L${pt(J.kneeB)}L${pt(J.ankleB)}L${pt(J.toeB)}`;
    S(this.far,'d',armB+legB);S(this.torso,'d',torso);S(this.th,'d',torso);S(this.arm,'d',arm);S(this.leg,'d',leg);
    // the dark outline starts a little way down the limb, so limbs join the body but stand out where they cross it
    const off=(a,b,n)=>{const k=n/(Math.hypot(b[0]-a[0],b[1]-a[1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
    S(this.ah,'d',`M${pt(off(J.neck,J.elbow,11))}L${pt(J.elbow)}L${pt(J.hand)}`);S(this.lh,'d',`M${pt(off(J.hip,J.knee,11))}L${pt(J.knee)}L${pt(J.ankle)}L${pt(J.toe)}`);
    for(const [n,q] of [[this.head.children[0],J.head],[this.head.children[1],J.nose]]){S(n,'cx',q[0]);S(n,'cy',q[1])}S(this.gp,'cx',J.hand[0]);S(this.gp,'cy',J.hand[1]);
    if(e.cable||e.cableUp){const c=e.cable||[J.hand[0],-8];S(this.cb,'d',`M${pt(c)}L${pt(J.hand)}`)}
    this.tr.style.display=color===BAD?'none':'';
    const has=k=>mark&&mark.includes(k),paint=(n,on)=>n.style.stroke=on?color:'';
    paint(this.torso,has('back'));this.torso.style.fill=e.fk?has('back')?color:'var(--ink)':'none';paint(this.arm,has('arm'));paint(this.leg,has('leg'));
    this.head.style.fill=has('head')?color:'';
    let d='';if(has('armB'))d+=armB;if(has('legB'))d+=legB;if(has('hips'))d+=`M${pt(J.hb)}L${pt(J.ht)}`;if(has('foot'))d+=`M${pt(J.ankle)}L${pt(J.toe)}`;if(has('feet'))d+=`M${pt(J.ankle)}L${pt(J.toe)}M${pt(J.ankleB)}L${pt(J.toeB)}`;
    S(this.mk,'d',d);this.mk.style.stroke=color||'';
    const ring=has('foot')?[J.ankle,15]:has('feet')?[[(J.ankle[0]+J.ankleB[0]+J.toe[0])/3,(J.ankle[1]+J.ankleB[1]+J.toe[1])/3],19]:has('knees')?[J.knee,18]:has('hips')?[[(J.hb[0]+J.ht[0])/2,(J.hb[1]+J.ht[1])/2],21]:null;
    this.r1.style.display=ring?'':'none';this.r2.style.display='none';
    if(ring){S(this.r1,'cx',ring[0][0]);S(this.r1,'cy',ring[0][1]);S(this.r1,'r',ring[1]);this.r1.style.stroke=color}
  }
}
