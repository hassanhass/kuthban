/* كثبان: عقل الحاسوب. يفكر في كل دور على أربع مراحل موزعة على الإطارات حتى لا تتقطع اللعبة:
   1. roam: أين يستطيع أن يقف مشيًا وقفزًا دون أن يتأذى.
   2. ideas: خيارات من كل موقف بتقدير سريع، من كل سلاح معه.
   3. dream: يجرّب أفضلها على نسخة خفية من الساحة بالفيزياء نفسها، ويحسب ما ربحه وما خسره.
   4. flee: بعد الطلقة يبتعد عن الخطر والماء.
   aim وpow: خطأ التصويب والقوة. scan: طلقات التجريب السريع لكل نوع. spots: عدد المواقف. per: أفكار كل سلاح. runs: عدد التجارب الكاملة.
   again: إعادة أفضل التجارب. whim: عشوائية القرار. mega: الدور الذي يبدأ بعده باستخدام أقوى الأسلحة.
   plain: يكتفي بما يُرمى باليد. */
const BRAIN={ms:6,lv:[
 {aim:.12,pow:.065,scan:36,spots:1,per:1,runs:7,again:0,whim:30,flee:0,mega:7,plain:1},
 {aim:.12,pow:.065,scan:50,spots:2,per:1,runs:9,again:0,whim:35,flee:1,mega:7},
 {aim:.035,pow:.02,scan:60,spots:4,per:2,runs:26,again:2,whim:8,flee:1,mega:5}]};
const MEGA=['giant','nova','blackhole','comet'],PLAIN=['kick','heal','shield'],QUIET=Object.fromEntries(Object.keys(SFX).map(k=>[k,()=>{}]));

/* ما يستخدمه الحاسوب في هذا المستوى، ومنه تُملأ حقيبته */
const knows=(A,L=BRAIN.lv[skill()])=>!PUZZLES.includes(A.id)&&(!L.plain||A.use==='charge'||PLAIN.includes(A.id));

/* ---------- التجربة الخفية ---------- */
/* ينفّذ f على نسخة من النزال ثم يعيد كل شيء كما كان */
function dream(f){
  const keep={...S},real={...SFX};dry=true;Object.assign(SFX,QUIET);
  S.chars=S.chars.map(c=>({...c}));S.picks=S.picks.map(p=>({...p}));S.ammo=S.ammo.map(a=>({...a}));S.last=[...S.last];S.shots=[];S.parts=[];S.cairns=[];if(S.goal?.took)S.goal={...S.goal,took:[...S.goal.took]};
  try{return f(me())}finally{Object.assign(S,keep);Object.assign(SFX,real);dry=false;heal()}}
/* o: {arm,face,el,p,x,y} */
function strike(c,o){
  const A=ARM[o.arm];S.phase='aim';S.arm=o.arm;S.charging=false;if(o.face)c.face=o.face;if(o.el!==undefined)c.el=o.el;
  if(A.use==='tap')return tapAt(clamp(o.x,20,W-20),o.y);if(A.use==='charge'){S.charging=true;S.p=o.p;release()}else press();return true}
/* الهدّاف يرى مسار قذيفته، فخطؤه أقل */
const wobble=(o,L,c)=>{const k=c.t===1&&S.goal?.loose;if(k)L={aim:L.aim*k,pow:L.pow*k};if(c.kin==='scope')L={aim:L.aim*.45,pow:L.pow*.45};return{...o,el:o.el===undefined?o.el:o.el+rnd(L.aim,-L.aim),p:o.p?clamp(o.p+rnd(L.pow,-L.pow),.05,1):o.p,x:o.x===undefined?o.x:o.x+rnd(300,-300)*L.aim}};
/* نتيجة الخيار: قيمة النزال بعد أن يهدأ كل شيء */
function outcome(o,L,dry1){return dream(c=>{
  if(o.spot.n){c.x=o.spot.x;c.y=o.spot.y;c.ground=true}if(o.spot.well)S.goal.took[c.t]++;
  if(o.arm){if(!strike(c,wobble(o,L,c)))return-1e3;const run=o.arm==='mine'&&{d:o.away,hop:0,s:0,k:0};
    for(let n=0,calm=0;n<760&&calm<12;n++){S.f++;physics();if(run&&n<200&&!c.dead)stride(c,run);calm=S.shots.length||S.chars.some(a=>!a.dead&&!a.ground)||S.picks.some(p=>p.k==='mine'&&p.arm)?0:calm+1}}
  /* الساعة الرملية تنفجر بعد دور الخصم، ومن لا يلعب لن يبتعد عنها */
  for(const h of S.picks.filter(p=>p.k==='hour'&&p.due>S.turn))boom(h.x,h.y,{...ARM.hour,D:ARM.hour.D*.75});
  return tally(c.t,dry1&&c.id)})}

/* ---------- القيمة ---------- */
/* كم يرتفع الماء بعد k أدوار، وبعد كم دور يلعب c */
const tide=k=>{let s=0;for(let i=1;i<=k;i++){s+=swell(S.turn+i)}return s};
const queue=c=>{const l=order(c.t);let k=S.idx[c.t],j=0;for(let i=0;i<l.length;i++){k=(k+1)%l.length;if(l[k].dead)continue;if(l[k].id===c.id)break;j++}if(c.npc)j=0;return j*2+(c.t===S.cur?2:1)};
/* 0 = آمن، 1 = يبلغه الماء بعد دوره القادم، 2 = يغرق قبل أن يلعب */
const soak=c=>{const k=queue(c),y=c.y-S.wl+8;const n=tide(k)+y>0?2:tide(k+2*alive(c.t).length)+y>0?1:0;return(c.wet|0)<lives(c)?Math.min(n,1):n};
function worth(c,safe){
  if(c.dead||c.hp<=0)return 0;const m=maxHp(c),v=45+Math.min(c.hp,m)+Math.max(0,c.hp-m)*.5+(c.sh?14:0)+(c.th?11:0)+((c.wet|0)<lives(c)&&!c.giant?10:0)-(c.ice?16:0)-(c.root?5:0)-(c.diz?9:0)-(c.hex?13:0)-(c.psn||c.flu>0?Math.min((c.psn|0)*7+Math.max(0,c.flu|0)*20,c.hp-1):0);return(safe?v:v*[1,.8,.15][soak(c)])*(c.npc?.7:1)}
function tally(t,safe){let s=0,foes=0;for(const o of S.chars){const w=worth(o,o.id===safe);if(o.t===t)s+=w*1.5;else{s-=w;foes+=w>0;if(o.npc&&!w)s+=150}}const g=S.goal;if(g?.took)s+=SIP*(g.took[t]-g.took[1-t])+(g.took[t]>=g.need?200:0);return s+(foes?0:200)}
const SIP=55;/* قيمة البئر عند الحاسوب */
const clear=(a,b)=>{const n=Math.hypot(b.x-a.x,b.y-a.y)/8|0;for(let i=2;i<n-1;i++)if(solid(a.x+(b.x-a.x)*i/n,a.y-6+(b.y-a.y)*i/n))return false;return true};
/* خطر الوقوف في مكان: من يراه، ومن يلتصق به، وماء على جانبيه */
function peril(c){
  let s=0;for(const o of alive()){if(o.id===c.id)continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(o.t===c.t)s+=d<95?5:0;else s+=(d<70?7:0)+(clear(o,c)?5:0)}
  for(const d of[-1,1]){let y=c.y;const x=clamp(c.x+d*70,0,W-1);while(y<S.wl&&!solid(x,y))y+=6;if(y>=S.wl)s+=6}
  for(const p of S.picks)if(p.k==='hour')s+=80*falloff(Math.hypot(p.x-c.x,p.y-c.y),ARM.hour);
  return s+soak(c)*30}
/* الأسلحة المحدودة لها ثمن حتى لا تُهدر على ضرر قليل */
const price=(A,foes)=>A.ammo>50?0:(A.doom?24:A.big?16:5)*(.3+.7*Math.min(1,foes.reduce((s,o)=>s+o.hp,0)/S.chars.reduce((s,o)=>s+(o.t===foes[0]?.t?maxHp(o):0),1)));

/* ---------- الحركة ---------- */
/* خطوة إطار واحد. st: {d الاتجاه، hop قفز متتابع، s محاولات، k قفزات}. ترجع false إن انسد الطريق */
function stride(c,st){
  if(!c.ground)return true;if(st.hop){if(++st.k>8)return false;c.face=st.d;jump(c);return true}
  if(walk(c,st.d)){st.s=0;return true}if(++st.s>2)return false;jump(c);return true}
/* كل المواقف التي يصلها سالمًا خلال far إطارًا. n: عدد الإطارات، فيعيد المشي الحقيقي الخطوات نفسها. well: موقف عند بئر، وعنده ينتهي الدور */
function roam(far){
  const out=[];for(const[d,hop]of[[-1,0],[1,0],[-1,1],[1,1]])dream(c=>{
    const st={d,hop,s:0,k:0},hp=c.hp;let from=c.x,got=0;const left=new Set(S.picks);
    for(let n=1;n<=far;n++){if(!stride(c,st))break;S.f++;moveChar(c);if(c.dead||c.hp<hp)break;
      let bad=false;for(const p of left){const r=Math.hypot(p.x-c.x,p.y-c.y);if(p.k==='mine')bad||=r<46;else if(p.k==='well'){if(r<20&&S.phase==='aim'){out.push({x:c.x,y:c.y,n,d,hop,got:0,well:p});bad=true}}else if(p.k!=='hour'&&p.on&&r<22){left.delete(p);got+=p.k==='water'?(c.hp<80?22:12):9}}if(bad)break;
      if(c.ground&&Math.abs(c.x-from)>18){from=c.x;out.push({x:c.x,y:c.y,n,d,hop,got})}}});
  return out}
const at=(c,s,f)=>{const{x,y}=c;c.x=s.x;c.y=s.y;const v=f(c);c.x=x;c.y=y;return v};

/* ---------- الأفكار ---------- */
function rate(x,y,A,c){
  let s=0,nr=1e9;for(const o of alive()){const d=distTo(o,x,y),h=A.D*RULES.dmg*fury(c,o)*(A.m||1)*falloff(d,A);if(o.t!==c.t){nr=Math.min(nr,d);s+=Math.min(h,o.hp)+(h>=o.hp?45:0)}else s-=h*(o===c?2:1.5)}return s+Math.max(0,9-nr/40)}
const kin=A=>[A.grav,A.v,A.wind,A.bounce,A.fuse,A.stick,A.drill,A.hop,A.home,A.apex,A.back,A.keep,A.pass,A.pierce].join();
/* يضيف الفكرة إن كانت أفضل من شبيهاتها، ويبقي n أفكار متباعدة */
function keepBest(l,o,n){const i=l.findIndex(p=>Math.hypot(p.hx-o.hx,p.hy-o.hy)<26);if(i>=0){if(l[i].s>=o.s)return;l.splice(i,1)}l.push(o);l.sort((a,b)=>b.s-a.s);if(l.length>n)l.length=n}
/* المقذوفات: مسح سريع لكل نوع حركة مشترك، ثم تدقيق حول أفضل نتيجة */
function* lobs(c,spot,L,has,out){
  const kinds={};for(const A of c.giant?[...ARMS,ARM.boulder]:ARMS)if(A.use==='charge'&&A.R&&has(A))(kinds[kin(A)]??=[]).push(A);
  for(const k in kinds){const arms=kinds[k],top=arms.map(()=>[]);
    const trial=(face,el,p)=>at(c,spot,()=>{const f=c.face,e=c.el;c.face=face;c.el=el;const q=shot(arms[0].id,c,p);c.face=f;c.el=e;let r='';for(let i=0;i<430&&!r;i++)r=moveShot(q,true);
      if(r==='boom')arms.forEach((A,i)=>keepBest(top[i],{arm:A.id,face,el,p,spot,hx:q.x,hy:q.y,s:rate(q.x,q.y,A,c)},L.per))});
    const a=Math.random(),b=Math.random();
    for(let i=0;i<L.scan;i++){trial(i%2?1:-1,1.45-(i*.7549+a)%1*1.9,.12+(i*.5698+b)%1*.88);if(i%10===9)yield}
    for(const l of top)for(const o of[...l])for(let i=0;i<8;i++){const z=.09*.72**i,g=l.find(p=>Math.hypot(p.hx-o.hx,p.hy-o.hy)<60)||o;trial(g.face,clamp(g.el+rnd(z,-z),-1.45,1.5),clamp(g.p+rnd(z,-z),.1,1))}yield;
    out.push(...top.flat())}}
/* ما يُستخدم من مكانه أو بالإشارة إلى الساحة */
function direct(c,spot,has,out,taps){at(c,spot,()=>{
  const foes=alive(1-c.t),add=(arm,s,o={})=>has(ARM[arm])&&out.push({arm,spot,s,face:c.face,...o}),to=o=>({face:o.x>c.x?1:-1,el:clamp(Math.atan2(c.y-3-o.y,Math.abs(o.x-c.x)),-1.45,1.5)});
  for(const o of foes){const d=Math.hypot(o.x-c.x,o.y-c.y),a=to(o),see=d<900&&clear(c,o);
    if(d<40)for(const el of[.25,.7,1.1])add('kick',30+el,{face:a.face,el});
    if(d<880)add('beam',44,a);if(d<700)add('ball',34-Math.abs(o.y-c.y)/12,a);if(d<850){add('dragon',34,a);add('plasma',30,a);add('photon',see?44:22,a)}
    add('prism',see?58:10,a);if(!see)for(let i=0;i<2;i++)add('prism',9,{face:a.face,el:rnd(1.3,-.6)});
    if(Math.abs(o.y-c.y)<130&&d<520)add('whirl',30-d/40,{face:a.face});if(d<210)add('roar',34,a);if(d<80)add('mine',46,{away:-a.face});
    if(d<560)for(const el of[a.el+.15,a.el+.4,a.el+.75])add('dash',32-d/40,{face:a.face,el:clamp(el,-1,1.45)})}
  const near=foes.filter(o=>o.y>S.wl-240).length;for(const face of[-1,1])add('tsunami',30*near,{face});
  /* أسلحة الأشعة والملاصقة: لكل منها مدى */
  for(const o of foes){const d=Math.hypot(o.x-c.x,o.y-c.y),a=to(o),see=clear(c,o),flat=Math.abs(o.y-c.y);
    if(see){add('sniper',50,a);if(d<240)add('shotgun',74-d/5,a);if(d<350)add('fan',44,a);if(d<430)for(const el of[a.el,a.el+.05])add('hook',22,{face:a.face,el});if(d<360)add('leech',52,a);if(d<460)add('bubble',34-d/30,a);if(d<190)for(const el of[a.el+.1,a.el+.3])add('flamer',42,{face:a.face,el})}
    if(d<62)add('sword',68,a);if(flat<100&&d<430)add('hammer',40-d/30);if(d<235)add('saturn',36);if(d<430)add('chain',44);if(d<230)add('martyr',c.hp<45?52:12)}
  if(has(ARM.bead)){let b=null;for(let i=0;i<26;i++){const face=i%2?1:-1,el=1.45-(i*.7549+Math.random())%1*2.4,f=c.face,e=c.el;c.face=face;c.el=el;const[p,q]=dirOf(c),s=make('bead',c.x+p*16,c.y-3+q*16,p*8.5,q*8.5,c.id,c.t);c.face=f;c.el=e;let r='';for(let k=0;k<290&&!r;k++)r=moveShot(s,true);const v=r==='boom'?rate(s.x,s.y,ARM.bead,c):0;if(!b||v>b.v)b={v,face,el}}if(b.v>15)add('bead',b.v,b)}
  const wide=foes.filter(o=>Math.hypot(o.x-c.x,o.y-c.y)<420).length;add('drum',15*wide);add('aurora',18*foes.length);add('sun',20*foes.length);add('rally',24*alive(c.t).length);
  add('deluge',24*foes.length);add('skyfall',22*foes.length);add('iceage',34*foes.length,{plus:12});add('levi',44*foes.length);if(taps)add('helios',34*foes.length,{x:c.x<W/2?W-60:60,y:H/2});
  for(const face of[-1,1]){add('caravan',26*foes.length,{face});add('gale',13*foes.length,{face})}
  /* ما لا يظهر أثره في الصحة يُضاف إليه تقدير ثابت */
  add('thorns',14);add('feast',16*alive(c.t).length);add('supply',22,{plus:17});if(!REFUSE.thief())add('thief',18,{plus:14});if(S.wl<700)add('ebb',18,{plus:6});
  add('gravity',22*foes.length);add('quake',14*foes.length);add('flood',8);add('heal',32);add('shield',16);
  if(!taps)return;
  for(const o of foes){for(const id of['meteor','hail','thunder','geyser','comet','orbital','saucer','rods','storm','tornado','volcano','whale','roc','locust','stomp','obelisk','acidrain','pit','minefield','nuke','icbm','moon'])for(const dx of[0,rnd(40,-40)])add(id,rate(o.x+dx,o.y,{R:Math.max(70,ARM[id].R),D:ARM[id].D,m:ARM[id].m},c)*.85,{x:o.x+dx,y:o.y});add('train',34,{x:o.x+(o.x>c.x?6:-6),y:o.y});for(const d of[-9,9])add('eagle',30,{x:o.x+d,y:o.y});add('curse',18+o.hp/20,{x:o.x,y:o.y})}
  const wet=soak(c);for(const o of alive())if(o!==c)add('swap',wet?60:6,{x:o.x,y:o.y});
  if(wet)for(let i=0;i<5;i++){const x=rnd(W-90,90)|0,y=surf(x)-R-2;if(y<c.y-40)add('mirage',70,{x,y})}})}

/* ---------- القرار ---------- */
function* muse(c,stay){
  const L=BRAIN.lv[skill()],am=S.ammo[c.t],foes=alive(1-c.t),here={x:c.x,y:c.y,n:0,got:0},has=A=>am[A.id]>0&&(c.giant?DEN[c.kin].includes(A.id):A.id!=='boulder'&&(S.goal?.k!=='boss'||c.t===0||!DEN.boss.includes(A.id))&&knows(A))&&(S.turn>L.mega||!MEGA.includes(A.id))&&armed(A),ai=S.ai;
  const all=stay?[]:roam(S.goal?.took?420:250),land=all.filter(s=>!s.well),mood=s=>s.got-s.n*.012-at(c,s,peril)*.35;yield;
  /* إن وجد مكانًا جافًا قريبًا فسيهرب إليه بعد الطلقة، فلا يحسب الماء عند المفاضلة */
  const wet=soak(c),haven=L.flee&&wet&&land.some(s=>s.n<150&&!at(c,s,soak)),spots=[here],best=land.map(s=>[mood(s),s]).sort((a,b)=>b[0]-a[0]);
  for(const gap of[90,45])for(const[,s]of best)if(spots.length<L.spots&&spots.every(p=>Math.hypot(p.x-s.x,p.y-s.y)>gap))spots.push(s);yield;
  /* الأجهزة البطيئة: كلما طال التفكير اكتفى بما وجده */
  const late=k=>ai.t>k,out=[];for(const s of spots){if(out.length&&late(90))break;yield*lobs(c,s,L,has,out);direct(c,s,has,out,s===here)}
  /* قد يستحق الخصم أن يمشي إليه ليرفسه أو يزرع عنده لغمًا */
  if(L.spots>1)for(const s of land)for(const o of foes){const d=Math.hypot(o.x-s.x,o.y-s.y),face=o.x>s.x?1:-1;if(d<34){for(const el of[.3,.9])out.push({arm:'kick',spot:s,face,el,s:30-s.n*.01});if(has(ARM.mine))out.push({arm:'mine',spot:s,face,away:-face,s:46-s.n*.01})}
    else if(d<130&&d>30&&(has(ARM.sword)&&d<54||has(ARM.shotgun)||has(ARM.flamer))&&at(c,s,k=>clear(k,o))){const el=clamp(Math.atan2(s.y-3-o.y,Math.abs(o.x-s.x)),-1.4,1.5);for(const[arm,far,v]of[['sword',54,66],['shotgun',130,60],['flamer',130,42]])if(d<far&&has(ARM[arm]))out.push({arm,spot:s,face,el,s:v-d/8-s.n*.01})}}
  if(best.length&&(wet||L.spots>1))out.push({spot:best[0][1],s:wet?99:0});
  const wells=all.filter(s=>s.well).sort((a,b)=>a.n-b.n);if(wells[0])out.push({spot:wells[0],s:120});
  /* من كل سلاح أفضل أفكاره، ثم الأفضل من الجميع */
  const rank=o=>o.s-(o.arm?price(ARM[o.arm],foes):0),seen={};out.sort((a,b)=>rank(b)-rank(a));
  const short=out.filter(o=>(seen[o.arm]=(seen[o.arm]|0)+1)<=(L.per+(o.arm==='kick'||o.arm==='dash'?3:1))).slice(0,L.runs),was=tally(c.t,haven&&c.id);yield;
  const gain=o=>outcome(o,L,haven)-was;let pool=[];
  for(const o of short){if(pool.length>5&&late(150))break;o.v=gain(o);o.k=1;pool.push(o);yield}
  const net=o=>o.v/o.k-(o.arm?price(ARM[o.arm],foes):0)+(o.plus||0)+(o.spot.n?mood(o.spot)-here.m:0)+(o.w??=rnd(L.whim,-L.whim));here.m=mood(here);
  const sort=()=>pool.sort((a,b)=>net(b)-net(a));sort();ai.best=pool[0];
  if(L.again){pool=pool.slice(0,6);for(let i=0;i<L.again;i++)for(const o of pool){if(late(180))break;o.v+=gain(o);o.k++;yield}sort()}
  const b=pool[0];return b&&net(b)>(b.arm?1:-1)?b:null}

function think(c){
  const a=S.ai??={t:0};a.t++;if(a.t<30||!c.ground&&!a.go)return;
  if(!a.plan){
    a.g??=muse(c,a.again);const t=performance.now();let r;do r=a.g.next();while(!r.done&&performance.now()-t<BRAIN.ms);
    if(!r.done&&a.t<400)return;const b=r.done?r.value:a.best;if(!b)return a.t<60?undefined:settle();
    a.plan=b;a.aim=wobble(b,BRAIN.lv[skill()],c);a.go=b.spot.n;a.st={d:b.spot.d,hop:b.spot.hop,s:0,k:0};a.t2=0}
  const b=a.plan;
  if(a.go>0){a.go--;stride(c,a.st);return}
  if(b.spot.n&&!a.there){if(!c.ground)return;a.there=1;if(Math.hypot(c.x-b.spot.x,c.y-b.spot.y)>5){Object.assign(a,{plan:null,g:null,again:true,there:0});return}}
  if(!b.arm)return settle();
  const o=a.aim;S.arm=o.arm;if(o.face)c.face=o.face;
  if(ARM[o.arm].use==='tap'){if(++a.t2>45&&!tapAt(clamp(o.x,20,W-20),o.y))settle();return}
  if(S.charging){if(S.p>=o.p){S.p=o.p;release()}return}
  if(o.el!==undefined)c.el+=clamp(o.el-c.el,-.035,.035);if((o.el===undefined||Math.abs(o.el-c.el)<.002)&&++a.t2>22){press();if(S.phase==='aim'&&!S.charging&&!c.dig)settle()}}

/* بعد الطلقة: يبتعد عن مكان انفجارها وعن اللغم والماء ومرمى الخصوم. إن تغيّرت الأرض أعاد الحساب */
function flee(c){
  const a=S.ai,L=BRAIN.lv[skill()];if(!L.flee||!a||c.dead)return;
  if(c.ground&&(!a.run||a.run.scars!==S.carves.length)&&(a.runs=(a.runs|0)+1)<5){
    const hot=a.plan?.hx!==undefined&&S.shots.length?a.plan:null,bad=s=>at(c,s,peril)+(hot&&Math.hypot(hot.hx-s.x,hot.hy-s.y)<ARM[hot.arm].R*1.5+30?40:0)+S.picks.reduce((n,p)=>n+(p.k==='mine'&&Math.hypot(p.x-s.x,p.y-s.y)<125?45:0),0)+s.n*.012-s.got;
    let b=null,v=bad({x:c.x,y:c.y,n:0,got:0})-3;for(const s of roam(Math.max(0,S.room-12))){const u=bad(s);if(u<v){v=u;b=s}}
    a.run={scars:S.carves.length,n:b?b.n:0,st:b&&{d:b.d,hop:b.hop,s:0,k:0}};if(b)S.t=Math.max(S.t,Math.min(S.room,b.n+10))}
  S.room--;if(a.run?.n>0){a.run.n--;if(!stride(c,a.run.st))a.run.n=0}}
