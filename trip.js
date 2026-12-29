/* كثبان: رحلة القافلة. فريق واحد يعبر سبع محطات، وما يخسره من صحة ومؤن في محطة لا يعود في التالية.
   trip: الرحلة الجارية أو null. record: ما يبقى بين الرحلات (best أبعد محطة، done كم مرة وصلت، keep سلاح من الرحلة السابقة).
   trip.stage: road قبل المحطة، fight أثناءها، prize اختيار المكافأة، lost وwon نهاية الرحلة.
   أثناء المحطة يحمل S.goal هدفها، وبقية اللعبة لا تعرف غيره. شاشات الرحلة في road.js */
let trip=null,record={v:2,best:0,done:0,runs:0,keep:null};
/* القيم الثلاث بين قوسين للمستويات: سهل، متوسط، صعب.
   ai: مستوى الحاسوب. hp: مضاعف صحة الخصوم. flood: [الدور الذي يرتفع الماء بعده، مقدار الارتفاع]. arms: كم سلاحًا مع الخصوم.
   chief: صحة زعيم المحطة. tents: صحة الخيمة. gap: كم دورًا يمضي قبل أن يخرج مغير جديد مكان من سقط */
const LEGS=[
 {id:'raid',n:'أول الطريق',goal:'أسقط المغيرَين',tip:'مغيران يسدّان الطريق. أسقطهما لتعبر القافلة.',envs:[0,7],foes:2,ai:[0,0,1],hp:[.35,.45,.65],flood:[12,14],arms:3},
 {id:'wells',n:'سباق الآبار',goal:'املأ القِرَب',tip:'سبع آبار، ومن يملأ أربع قِرَب أولًا يسبق. من يصل إلى بئر يملأ قربته وينتهي دوره، فاختر: ماء أم طلقة.',envs:[4,7],foes:2,ai:[0,0,1],hp:[.38,.48,.7],flood:[16,12],arms:3,wells:7},
 {id:'camel',n:'حارس الجمل',goal:'احمِ الجمل',tip:'يحمل الجمل زاد القافلة ولا يقاتل. أسقط المغيرين الثلاثة قبل أن يُسقطوه.',envs:[2,6],foes:3,ai:[0,0,1],hp:[.22,.28,.42],flood:[16,14],arms:4,camel:[210,185,150]},
 {id:'flood',n:'الوادي الغارق',goal:'اصمد',tip:'يرتفع الماء في كل دور. ابقَ حيًا حتى ينتهي العدّ، أو أسقط الجميع.',envs:[1,5,8],foes:3,ai:[0,1,1],hp:[.4,.5,.7],flood:[1,14],arms:6,until:[10,10,12]},
 {id:'queen',n:'وكر العقرب',goal:'اهزم أم العقارب',tip:'تغوص أم العقارب وتظهر في مكان آخر كل دور، وعقاربها تسمّم من تلسعه.',envs:[0,9],foes:1,ai:[0,0,1],hp:[1,1,1],flood:[22,12],chief:[145,215,270]},
 {id:'camp',n:'مخيّم المغيرين',goal:'اهدم الخيام',tip:'كلما سقط مغير خرج غيره من الخيام. اهدم الخيام الثلاث لينتهي الأمر.',envs:[3,6],foes:2,ai:[0,0,1],hp:[.3,.38,.6],flood:[18,14],arms:5,tents:[35,45,50],gap:[8,6,8]},
 {id:'boss',n:'عرين الضبّ',goal:'اهزم الضبّ',tip:'الضبّ الجبّار يحرس آخر الطريق. إذا نزلت صحته إلى النصف غضب واستدعى أعوانه.',envs:[3,9],foes:1,ai:[0,0,1],hp:[1,1,1],flood:[24,12],chief:[150,215,245]}];
const ROAD={rest:.5,loose:[3.2,2.6,1.4]};/* rest: ما يتعافاه كل حيّ بعد المحطة مما فقده. loose: مضاعف خطأ الخصوم في التصويب لكل مستوى */
const OASES=[2,4,6];/* واحة بعد كل محطتين، أي قبل هذه المحطات: يعود من سقط بنصف صحته، ويتعافى الباقون قليلًا، وتتزود القافلة بما في SUPPLY */
const SUPPLY={triple:2,barrel:1,heal:1};
/* أسلحة الزعيمين وعددها */
const LAIR={boss:{boulder:99,roar:3,quake:1,dash:2,meteor:1,thunder:1,stomp:1},queen:{cactus:99,scorp:6,gas:4,acid:3,dash:2}},DEN=Object.fromEntries(Object.entries(LAIR).map(([k,v])=>[k,Object.keys(v)]));
const oneOf=l=>l[Math.random()*l.length|0];
/* مستوى الحاسوب الآن: مستوى المحطة في الرحلة، وإلا فما اختاره اللاعب */
function skill(){return S.goal?.lv??opt.level}

/* ---------- الرحلة ---------- */
const GIFTS=RACK.filter(a=>!a.big&&!a.doom&&!PUZZLES.includes(a.id)&&(a.D||['heal','shield'].includes(a.id))),HEAVY=RACK.filter(a=>a.big&&a.id!=='gravity'),DOOMS=RACK.filter(a=>a.doom);
const keepTrip=()=>{try{localStorage.setItem('kuthban.trip',JSON.stringify({trip,record}))}catch{}};
function newTrip(){
  trip={v:2,lv:opt.level,leg:0,stage:'road',envs:LEGS.map(l=>oneOf(l.envs)),ammo:{triple:3,barrel:1,heal:1},offer:[],back:[],save:null,
    team:squad[0].slice(0,3).map((kin,slot)=>({slot,kin,hp:kindOf({kin}).hp,max:kindOf({kin}).hp,up:0}))};
  trip.fresh=1;if(record.keep)pouch(record.keep,ARM[record.keep].ammo);record.runs++;keepTrip()}
const pouch=(id,n)=>trip.ammo[id]=(trip.ammo[id]|0)+n;
/* رحلة محفوظة من أيام المحطات الأربع: تكمل من المحطة نفسها في الطريق الجديد */
function older(d){
  const to=[0,2,3,6],t=d.trip,r=d.record;if(r&&!r.v){r.best=[0,1,3,4,7][r.best]??0;r.v=2}
  if(t?.v!==1||t.envs?.length!==4||!(t.leg in to))return;
  t.v=2;t.leg=to[t.leg];t.envs=LEGS.map((l,i)=>to.includes(i)?t.envs[to.indexOf(i)]:oneOf(l.envs));t.save=null;if(t.stage==='fight')t.stage='road'}
/* يقرأ رحلة محفوظة، ويرفض ما لا يفهمه */
function readTrip(d){
  if(d)older(d);const r=d?.record,t=d?.trip,int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  if(r)record={v:2,best:int(r.best,0,LEGS.length)?r.best:0,done:int(r.done,0,1e6)?r.done:0,runs:int(r.runs,0,1e6)?r.runs:0,keep:GIFTS.concat(HEAVY).some(a=>a.id===r.keep)?r.keep:null};
  const fine=m=>m&&KINDS.some(k=>k.id===m.kin)&&int(m.slot,0,3)&&int(m.max,1,999)&&int(m.hp,0,m.max),gift=o=>o&&['arm','up','food','more','keep'].includes(o.k)&&(!('id'in o)||RACK.some(a=>a.id===o.id));
  trip=t?.v===2&&int(t.leg,0,LEGS.length-1)&&int(t.lv,0,2)&&['road','fight','prize','lost','won'].includes(t.stage)&&t.envs?.length===LEGS.length&&t.envs.every(e=>int(e,0,ENVS.length-1))&&t.team?.length===3&&t.team.every(fine)&&t.ammo&&Array.isArray(t.offer)&&t.offer.every(gift)&&Array.isArray(t.back)?t:null;
  if(trip)trip.ammo=Object.fromEntries(RACK.filter(a=>int(t.ammo[a.id],1,99)).map(a=>[a.id,t.ammo[a.id]]))}

/* ---------- بناء المحطة ---------- */
function camp(){
  const L=LEGS[trip.leg],lv=trip.lv,mine=trip.team.filter(m=>m.hp>0).map(m=>({...m,t:0,sh:m.kin==='stout'&&m.up?1:0}));
  const foe=(kin,slot,k)=>({t:1,kin,slot,max:Math.round(kindOf({kin}).hp*k)}),them=L.chief?[{t:1,kin:L.id,max:L.chief[lv]}]:anyCrew().filter(k=>!L.tents||k!=='medic').slice(0,L.foes).map((kin,i)=>foe(kin,i,L.hp[lv]));
  let row;
  if(L.camel){const h=Math.ceil(mine.length/2);row=[them[0],...mine.slice(0,h),{t:0,kin:'camel',max:L.camel[lv]},...mine.slice(h),them[1],them[2]]}
  else if(L.chief)row=[mine[0],them[0],...mine.slice(1)];
  else if(L.tents){const tent=()=>({t:1,kin:'tent',max:L.tents[lv]});row=[...mine,tent(),them[0],tent(),them[1],tent()]}
  else{row=[];const a=[...mine],b=[...them];while(a.length||b.length){if(a.length)row.push(a.shift());if(b.length)row.push(b.shift())}}
  if(Math.random()<.5)row.reverse();
  let spots;for(let q=0;q<8;q++){wipe();build(Math.random()*1e9|0,trip.envs[trip.leg]);spots=spotsFor(row.length).sort((a,b)=>a.x-b.x);if(spots.length===row.length&&(!L.wells||(S.picks=dug(L.wells,spots)).length===L.wells))break}
  S.goal={k:L.id,leg:trip.leg,lv:L.ai[lv],flood:L.flood,until:L.until?.[lv]||0,loose:ROAD.loose[lv],mad:0,...L.wells&&{took:[0,0],need:(S.picks.length>>1)+1},...L.gap&&{gap:L.gap[lv],next:0}};
  S.chars=spots.map((s,id)=>folkAt(id,row[id],s.x,s.y-R-2));
  const none=loadout([]);S.ammo=[{...none,...trip.ammo},L.chief?{...none,bolt:99,jar:99,...LAIR[L.id]}:loadout(fill([],RACK.filter(a=>knows(a)&&!a.doom&&(trip.leg>2||!a.big))).slice(0,L.arms))];
  trip.stage='fight';trip.save=null}
function folkAt(id,m,x,y){
  const k=kindOf(m),c=Object.assign(born(id,m.t,x,y,x<W/2?1:-1,m.kin),{hp:m.hp??m.max,max:m.max,up:m.up|0,slot:m.slot,npc:k.npc,gold:m.t===0&&record.done>0||undefined,bulk:k.bulk,giant:k.giant,sh:m.sh|0});
  c.n=k.folk||called(m.t,m.slot);return c}
/* لمن النصر؟ null: لم ينته النزال */
function verdict(){
  const a=alive(0).filter(c=>!c.npc).length,b=alive(1).length,g=S.goal;
  if(!g)return a&&b?null:a?0:b?1:-1;
  if(!a||g.k==='camel'&&!alive(0).some(c=>c.npc))return 1;
  if(g.took){const[x,y]=g.took;if(x>=g.need)return 0;if(y>=g.need)return 1;if(x!==y&&!S.picks.some(p=>p.k==='well'))return x>y?0:1}
  if(g.k==='camp'&&!tents())return 0;
  return !b||g.until&&S.turn>=g.until?0:null}
const tents=()=>alive(1).filter(c=>c.npc).length;
/* آبار متباعدة بين الواقفين، والأرض المنبسطة المنخفضة أولى لأنها أسهل وصولًا */
function dug(n,spots){
  const out=[];for(let k=0;k<n;k++){let best=null;for(let q=0;q<60;q++){const x=60+(W-120)*(k+Math.random())/n|0,y=surf(x);if(y>S.wl-70||[-14,14].some(d=>Math.abs(surf(x+d)-y)>10))continue;
    const s=Math.min(...spots.map(o=>Math.abs(o.x-x)*1.5),...out.map(o=>Math.abs(o.x-x)),170),v=s+y*.2;if(s>66&&(!best||v>best.v))best={x,y,v}}
    if(best)out.push({x:best.x,y:best.y-11,k:'well',on:1})}
  return out}
/* من يمشي إلى بئر قبل أن يطلق يملأ قربته وينتهي دوره */
function drink(p){
  const g=S.goal,c=me();if(!g?.took||!c||c.dead||p.x<0||Math.hypot(c.x-p.x,c.y-p.y)>23||(c.ground?S.f-c.mv>4:c.knock||c.dig||c.bomb||c.wing))return;
  if(S.phase==='retreat'){if(human()&&!p.told){p.told=1;say('البئر لمن يصل قبل أن يطلق',1600)}return}
  if(S.phase!=='aim'||S.charging)return;g.took[c.t]++;S.parts.push({k:'txt',x:p.x,y:p.y-34,vx:0,vy:-.5,l:110,m:110,s:'+ قِربة',c:'#9beaf0'});p.x=-1e4;SFX.crate();if(!dry)SFX.splash(false,pan(c.x));settle()}
/* أم العقارب تغوص وتظهر على بعد متوسط من أحدهم، وإن غضبت ظهرت أقرب */
const perch=x=>{let y=surf(x)-R-2;for(let k=0;k<30&&hits(x,y);k++)y--;return y};/* أقرب فراغ فوق الأرض */
function burrow(c){
  const g=S.goal,foes=alive(0),far=c.mad?300:460,l=[];if(S.turn<3||c.root)return'';
  for(let x=90;x<W-90;x+=22){const y=surf(x);if(y>S.wl-50||Math.abs(x-c.x)<180)continue;const d=Math.min(...foes.map(o=>Math.hypot(o.x-x,o.y-y)));if(d>95)l.push([x,y,d])}
  const inside=l.filter(p=>p[2]<far);if(!l.length)return'';const[x,y]=oneOf(inside.length?inside:l),near=closest({x,y},foes)[0];
  puff(c.x,c.y+8,22,E.edge[1],4);SFX.quake?.();Object.assign(c,{x,y:perch(x),vx:0,vy:0,ground:false,ox:0,oy:0,face:near.x>x?1:-1});puff(x,y,26,E.edge[1],4.5);
  if(g.dived)return'';g.dived=1;return'غاصت أم العقارب وظهرت في مكان آخر. '}
/* مكان من سقط من المغيرين يخرج غيره من خيمة قائمة */
function relief(){
  const g=S.goal,i=S.chars.findIndex(c=>c.t===1&&!c.npc&&c.dead),from=alive(1).filter(c=>c.npc);if(i<0){g.next=S.turn+g.gap;return''}
  if(S.turn<g.next||!from.length)return'';const old=S.chars[i],t=oneOf(from);
  for(const d of[38,-38,56,-56,76,-76]){const x=clamp(t.x+d,40,W-40)|0,y=surf(x);if(y>S.wl-30||Math.abs(y-t.y)>90||alive().some(o=>Math.hypot(o.x-x,o.y-y)<26))continue;
    const kin=oneOf(['hopper','rage','scope','stout'].filter(k=>k!==old.kin)),L=LEGS[g.leg];S.chars[i]=folkAt(i,{t:1,kin,slot:(old.slot+2)%4,max:Math.round(kindOf({kin}).hp*L.hp[trip?.lv??1])},x,perch(x));g.next=S.turn+g.gap;puff(x,y,12,E.edge[1],3);return'خرج مغير جديد من الخيمة. '}
  return''}
/* قبل دور الخصوم. نصف صحة الزعيم: يغضب، والضبّ يهبط معه اثنان من أعوانه */
function stir(){
  if(S.goal.gap)return relief();const g=S.goal,b=S.chars.find(c=>c.giant);if(!b||b.dead||g.mad||b.hp>b.max/2)return'';
  g.mad=b.mad=1;shake(16);SFX.roar(pan(b.x));if(b.kin==='queen')return'غضبت أم العقارب! ';
  const free=[];for(let x=110;x<W-110;x+=30){const y=surf(x);if(y<S.wl-50)free.push([Math.min(...alive().map(c=>Math.abs(c.x-x))),x])}
  free.sort((p,q)=>q[0]-p[0]);const at=[free[0],free.find(p=>Math.abs(p[1]-free[0]?.[1])>200)].filter(Boolean);
  at.forEach(([,x],i)=>{const kin=['hopper','rage'][i];S.chars.push(Object.assign(folkAt(S.chars.length,{t:1,kin,slot:i,max:[45,55,70][trip?.lv??1]},x,Math.max(20,surf(x)-260)),{chute:1}))});
  return'غضب الضبّ واستدعى أعوانه! '}

/* ---------- بعد المحطة ---------- */
function landed(win){
  const last=trip.leg===LEGS.length-1,g=S.goal;trip.save=null;trip.why=win?'':!alive(0).some(c=>!c.npc)?'all':g.took?'wells':'camel';
  for(const m of trip.team){const c=S.chars.find(c=>c.t===0&&!c.npc&&c.slot===m.slot);if(c)m.hp=c.dead?0:Math.min(c.hp,m.max)}
  if(win)for(const m of trip.team)if(m.hp>0)m.hp+=Math.round((m.max-m.hp)*ROAD.rest);
  trip.ammo=Object.fromEntries(ARMS.filter(a=>a.ammo<=50&&S.ammo[0][a.id]>0).map(a=>[a.id,S.ammo[0][a.id]]));
  if(win)record.best=Math.max(record.best,trip.leg+1);if(win&&last)record.done++;
  trip.stage=win?last?'won':'prize':'lost';trip.offer=trip.stage==='prize'?gifts():relics();keepTrip()}
/* ثلاث مكافآت مختلفة: سلاح، ثم تقوية قدرة، ثم زاد أو سلاح ثقيل. وبعد المحطة الرابعة يكون السلاح سلاح دمار شامل */
function gifts(){
  const up=trip.team.filter(m=>m.hp>0&&!m.up),weak=trip.team.some(m=>m.hp<m.max*.7),a=oneOf(GIFTS.filter(a=>!trip.ammo[a.id])),b=oneOf(HEAVY),out=[trip.leg===3?{k:'arm',id:oneOf(DOOMS).id,n:1}:{k:'arm',id:a.id,n:a.ammo+1}];
  out.push(up.length?{k:'up',slot:oneOf(up).slot}:{k:'more'});
  out.push(weak?{k:'food'}:Math.random()<.6?{k:'arm',id:b.id,n:1}:{k:'more'});
  if(out[1].k==='more'&&out[2].k==='more')out[2]={k:'arm',id:b.id,n:1};return out}
/* سلاح واحد يبقى للرحلة القادمة: مما بقي معك أولًا */
function relics(){
  const mine=Object.keys(trip.ammo).filter(id=>id!=='triple'&&!ARM[id].doom),l=[...new Set([...mine.sort(()=>Math.random()-.5),...GIFTS.map(a=>a.id).sort(()=>Math.random()-.5)])].slice(0,3);
  return l.map(id=>({k:'keep',id}))}
function take(o){
  const live=trip.team.filter(m=>m.hp>0);trip.back=[];
  if(o.k==='arm')pouch(o.id,o.n);else if(o.k==='up')trip.team.find(m=>m.slot===o.slot).up=1;
  else if(o.k==='food'){for(const m of live)m.hp=Math.min(m.max,m.hp+40);const m=trip.team.find(m=>!m.hp);if(m){m.hp=40;trip.back.push(m.slot)}}else if(o.k==='more')for(const m of live){m.max+=20;m.hp+=20}
  trip.leg++;trip.offer=[];
  if(OASES.includes(trip.leg)){for(const k in SUPPLY)pouch(k,SUPPLY[k]);for(const m of trip.team)if(m.hp>0)m.hp=Math.min(m.max,m.hp+25);else{m.hp=Math.round(m.max/2);trip.back.push(m.slot)}}
  trip.stage='road';keepTrip()}

/* ---------- رسم أهل الرحلة. القدمان عند y=10 مثل اليربوع ---------- */
const BODY={boss:c=>lizard(c),queen:c=>scorpion(c),camel:c=>camel(c),tent:c=>tent(c)};
function folk(c){(BODY[c.kin]||jerboa)(c)}
/* يبدأ الرسم من مكان الشخصية واتجاهها، وينهيه بما عليها من جليد ودرع وعلامات */
function stand2(c,k,body){
  const hop=c.ground&&S.f-c.mv<5?Math.abs(Math.sin(S.f/5))*4:0;cx.save();cx.translate(c.x+(c.ox||0),c.y+(c.oy||0)-hop);cx.scale(c.face,1);if(c.shk)cx.translate(Math.sin(S.f)*2,0);
  body(calmMotion||c.ice?0:Math.sin(S.f/21+c.id));
  if(c.ice){cx.globalAlpha=.6;poly('#a9e6f7',-24*k,14,-28*k,-14*k,-10*k,-36*k,18*k,-37*k,30*k,-14*k,24*k,14);cx.globalAlpha=1}
  if(c.sh){cx.globalAlpha=.3;oval(0,-8*k,32*k,27*k,0,'#7fe6de');cx.globalAlpha=1}
  marks(c);if(c.kick)c.kick--;cx.restore()}
const eyeOf=(c,x,y,r)=>{if(c.hp<=0){line('#241015',2,x-r,y-r,x+r,y+r);line('#241015',2,x+r,y-r,x-r,y+r);return false}return true};
function camel(c){stand2(c,1,w=>{
  const leg=(x,f,d)=>{line(f,4.6,x,-10,x+d,0,x+d*.4,8);oval(x+d*.4+1.4,9,4,2,0,'#6d4a26')};
  cx.strokeStyle='#9a6c36';cx.lineWidth=2.4;cx.beginPath();cx.moveTo(-21,-18);cx.quadraticCurveTo(-29,-12,-27+w*2,-2);cx.stroke();oval(-27+w*2,-1,2,3.4,0,'#5a3a1e');
  leg(-9,'#a2743c',-1);leg(15,'#a2743c',1);leg(-16,'#c4935a',-2);leg(9,'#c4935a',2);
  oval(0,-16,23,11.5,0,'#cf9f63');oval(-3,-25,13,12,0,'#c4935a');oval(3,-11,16,6,0,'#e6c188');
  cx.strokeStyle='#cf9f63';cx.lineWidth=9;cx.lineCap='round';cx.beginPath();cx.moveTo(18,-17);cx.quadraticCurveTo(30,-14,31,-34+w);cx.stroke();
  oval(36,-38+w,9.5,5.6,.12,'#d9ac72');oval(43,-36+w,4.6,3.8,0,'#e6c188');oval(29,-43+w,2,4,-.5,'#c4935a');line('#8a5e30',1.3,40,-34.6+w,46,-35.2+w);oval(45.4,-38+w,.9,.9,0,'#5a3a1e');
  if(eyeOf(c,36,-40+w,2)){oval(36,-40+w,1.9,2.4,0,'#241015');line('#5a3a1e',1.6,33.4,-42.6+w,38.6,-42.2+w)}
  poly('#3f3cb4',-17,-22,-13,-34,-3,-38.5,7,-34,12,-22,9,-13,-14,-13);poly('#ffd147',-14.6,-15.6,9.8,-15.6,9,-12.6,-14,-12.6);line('#ffd147',1.6,-15.6,-26,11,-26);for(const x of[-11,-5,1,7])line('#ff8a5c',1.6,x,-12.6,x,-8.6+w*.4);
  oval(-3,-41,9,5,0,'#cf1f47');oval(-3,-42,9,3.4,0,'#e8506e');oval(-15,-20,5,6.4,.2,'#7b4a2e');oval(-15,-25.6,2.4,1.8,0,'#4a2a1c');oval(12,-21,5,6,0,'#e9d3a4');line('#a5824c',1.2,8.6,-24,15.4,-24);
  line('#cf1f47',2.6,25.6,-22,33.4,-19.4)})}
function lizard(c){stand2(c,1.7,w=>{
  const mad=c.mad||c.max&&c.hp<=c.max/2,skin=mad?'#c08a3a':'#a99a4c',dark=mad?'#8f5a24':'#7d7034',pale='#ecdba0',spike='#5a4a24';
  for(let i=8;i>=0;i--){const t=i/8,x=-24-t*58,y=-9-Math.sin(t*2.7)*15+w*t*5,r=14-t*6.5;poly(spike,x-r*.75,y-r*.45,x-r*.2,y-r-7+t*2,x+r*.5,y-r*.5);poly(spike,x-r*.6,y+r*.3,x-r*.9,y+r+3,x+r*.3,y+r*.4);oval(x,y,r,r*.8,0,i%2?dark:skin)}
  const leg=(x,f,s)=>{line(f,10,x,-8,x+s*7,0,x+s*3,6);oval(x+s*3+4,8,8,3.4,0,f);for(const d of[0,4,8])line('#3d2f16',1.8,x+s*3+4+d,8,x+s*3+7+d,10)};
  leg(-18,dark,-1);leg(20,dark,1);
  oval(0,-16,35,19,-.04,skin);oval(5,-7,29,10,-.04,pale);for(const[x,y,r]of[[-20,-20,4],[-8,-26,4.6],[6,-23,4],[17,-27,3.6],[-14,-12,3],[20,-17,3]])oval(x,y,r*1.3,r,0,dark);
  for(let i=0;i<7;i++){const x=-26+i*8.6,y=-16-Math.sqrt(Math.max(0,1-(x/35)**2))*18;poly(spike,x-5,y+3,x-2,y-8-(i%2)*3,x+5,y+3)}
  leg(-25,skin,-1);leg(12,skin,1);
  oval(36,-25,16,13,.08,skin);oval(47,-21,12,8.6,.1,skin);oval(46,-16.6,12,5,.08,pale);line('#4a2c14',2,36,-16.4,47,-14.6,57,-18.4);poly('#fff',50,-16.2,52,-11.6,54,-17);poly('#fff',42,-15.4,44,-11,46,-15.2);oval(56,-24,1.7,1.3,0,'#3d2f16');
  poly(spike,26,-34,19,-43,31,-37);poly(spike,33,-37,29,-47,39,-37);
  if(eyeOf(c,42,-29,4)){oval(42,-29,5,5,0,mad?'#ff4a2e':'#ffd147');oval(43.4,-29,1.7,4,0,'#241015');line('#3d2f16',3.4,35,-36,48,-32.4)}
  poly(TEAMS[c.t].c,17,-36,26,-37,31,-13,22,-9);poly(TEAMS[c.t].c,18,-34,7,-37+w*2,3,-29+w*3,17,-27);for(let i=0;i<4;i++)oval(23.6+i*1.5,-31+i*6,2.4,2.4,0,'#ffd147');
  if(mad&&!calmMotion&&S.f%26<12){cx.globalAlpha=.55;oval(62+S.f%26,-26-(S.f%26)*.6,3+(S.f%26)*.25,2.6+(S.f%26)*.2,0,'#fff1da');cx.globalAlpha=1}})}
function scorpion(c){stand2(c,1.45,w=>{
  const mad=c.mad||c.max&&c.hp<=c.max/2,skin=mad?'#c2324f':'#8f3a6b',dark=mad?'#8a1c38':'#642650',pale=mad?'#f08a7a':'#c777a0',edge='#3a1230';
  /* الذنب يلتف فوق الظهر، ورأسه إلى الأمام */
  const tail=[[-24,-14],[-34,-24],[-37,-37],[-32,-49],[-20,-57],[-6,-58]].map(([x,y],i)=>[x+w*i*.5,y+w*i*.25]);
  tail.forEach(([x,y],i)=>{oval(x,y,9.4-i*.9,8.2-i*.7,0,edge);oval(x,y,7.8-i*.9,6.6-i*.7,0,i%2?dark:skin);oval(x-1.4,y-2,2.6,1.6,0,pale)});
  const[tx,ty]=tail[5];oval(tx+9,ty+3,7.4,6.2,.5,edge);oval(tx+9,ty+3,5.8,4.8,.5,skin);poly('#9bf06a',tx+13,ty+1,tx+22,ty+15,tx+9,ty+8.4);if(!calmMotion)oval(tx+22,ty+17+(S.f%50)*.3,1.8,2.4,0,'#9bf06a');
  for(const s of[0,1])for(let i=0;i<4;i++){const x=-17+i*9.4,f=s?skin:dark,k=s?0:3.4;line(edge,4.6,x,-12,x-6+i*3+k,-19+w*(i%2?1:-1));line(edge,4.6,x-6+i*3+k,-19+w*(i%2?1:-1),x-10+i*5+k,9);line(f,2.8,x,-12,x-6+i*3+k,-19+w*(i%2?1:-1));line(f,2.8,x-6+i*3+k,-19+w*(i%2?1:-1),x-10+i*5+k,9)}
  oval(-3,-12,27,11.6,0,edge);oval(-3,-12.4,25,10,0,skin);for(let i=0;i<5;i++){cx.strokeStyle=dark;cx.lineWidth=2;cx.beginPath();cx.ellipse(-19+i*7.6,-12.4,3.4,8.8-Math.abs(i-2)*.7,0,-1.35,1.35);cx.stroke()}oval(-6,-18,13,2.2,-.03,pale);
  const claw=(x,y,f)=>{line(edge,7,18,-11,x-7,y+5);line(f,4.8,18,-11,x-7,y+5);oval(x,y,10,7.6,-.3,edge);oval(x,y,8.4,6,-.3,f);poly(edge,x+3,y-7,x+19,y-8+w,x+9,y-.4);poly(f,x+4,y-5.6,x+16,y-7+w,x+8,y-1.4);poly(edge,x+3,y+5.4,x+18,y+2.4-w,x+7,y);poly(f,x+4,y+3.8,x+15,y+1.8-w,x+7,y+.6)};
  claw(37,-21,dark);oval(20,-13,11.4,9.6,0,edge);oval(20,-13.4,9.8,8,0,skin);claw(40,-6,skin);
  poly('#ffd147',12,-21,14,-29,18,-23.6,21,-31,24,-23.6,28,-28,28.4,-20);oval(21,-31.6,1.8,1.8,0,'#ff5a7a');
  if(eyeOf(c,24,-15,3))for(const[x,y,r]of[[21,-15,3.3],[27,-14.4,2.8]]){oval(x,y,r,r,0,mad?'#ffd147':'#fff1da');oval(x+.8,y,r*.5,r*.7,0,'#241015')}
  line(edge,1.8,22,-8.4,24,-6);line(edge,1.8,26,-8.4,25.4,-6)})}
/* بيت شعر أسود مخطط، وعليه راية فريقه. يتمزق كلما ضعف */
function tent(c){cx.save();cx.translate(c.x+(c.ox||0),c.y+(c.oy||0));if(c.shk)cx.translate(Math.sin(S.f)*2,0);
  const k=c.max?clamp(c.hp/c.max,0,1):1,w=calmMotion?0:Math.sin(S.f/17+c.id),low=k<.5;
  line('#5c3a2a',3,0,10,0,-36);poly(TEAMS[c.t].c,1,-36,20,-31+w*2,1,-25);
  line('#cbb08c',1.2,-24,-10,-35,10);line('#cbb08c',1.2,24,-10,35,10);
  poly('#241219',-29,10,-25,-9,-1,low?-22:-27,25,low?-6:-9,29,10);poly('#43222b',-29,10,-25,-9,-1,low?-22:-27,5,10);
  poly('#e9d3a4',-26.6,-1,-26,-4,2.6,-10.6,27,-4,27.6,-1,2.8,-7);poly('#cf1f47',-28,5,-27.2,1.6,3.6,-3.4,28,1.6,28.6,5,4,.6);
  poly('#120709',5,10,11,-7,19,10);poly('#e9d3a4',11,-7,19,10,22,10,13,-7.4);
  if(low){poly('#120709',-19,-10,-11,-15,-13,-4);poly('#120709',-21,3,-15,0,-16,8);line('#8a6a4a',1.4,-13,-15,-9,-19)}
  if(c.ice){cx.globalAlpha=.6;poly('#a9e6f7',-30,12,-26,-14,0,-34,26,-14,30,12);cx.globalAlpha=1}
  if(c.sh){cx.globalAlpha=.3;oval(0,-8,34,28,0,'#7fe6de');cx.globalAlpha=1}
  marks(c);cx.restore()}
/* بئر من حجر وعليها دلو، وفوقها قطرة تُرى من بعيد. القاع عند y=11 */
function well(p){cx.save();cx.translate(p.x,p.y);const w=calmMotion?0:Math.sin(S.f/16+p.x)*2;
  line('#7a4a2c',3.4,-14,2,-12,-22);line('#7a4a2c',3.4,14,2,12,-22);line('#5c3a2a',4.4,-16,-22,16,-22);oval(0,-22,4,4,0,'#8a5a34');line('#e9d3a4',1.4,0,-19,0,-11);poly('#8a5a34',-5,-12,5,-12,4,-4,-4,-4);line('#ffd147',1.4,-5,-9.6,5,-9.6);
  oval(0,0,17,5,0,'#6f6470');oval(0,0,13,3.4,0,'#2aa7b8');cx.fillStyle='#8d808c';cx.beginPath();cx.moveTo(-17,0);cx.lineTo(-15,11);cx.lineTo(15,11);cx.lineTo(17,0);cx.quadraticCurveTo(0,8,-17,0);cx.fill();
  for(const[x,y]of[[-10,6],[-2,7.6],[7,6.4]])oval(x,y,3.6,1.9,0,'#a89ba6');
  poly('#270a19',-7.4,-37+w,0,-51+w,7.4,-37+w);oval(0,-36+w,7.4,7,0,'#270a19');poly('#6fe0ec',-5.4,-37+w,0,-47+w,5.4,-37+w);oval(0,-36+w,5.4,5,0,'#6fe0ec');oval(-1.8,-36+w,1.3,2,0,'#fff');cx.restore()}
