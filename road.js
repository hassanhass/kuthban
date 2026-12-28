/* كثبان: شاشة الرحلة. الخريطة وحال الفريق والمكافآت. القواعد نفسها في trip.js */
const ORD=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة'],underway=()=>!!trip&&!['lost','won'].includes(trip.stage);
/* الهدف كما يظهر أثناء المحطة */
function goalText(){
  const g=S.goal,c=S.chars.find(c=>c.npc);if(!g)return'';
  return g.took?`املأ ${g.need} قِرَب. لك ${g.took[0]}، ولهم ${g.took[1]}`:g.k==='camp'?`اهدم الخيام. بقي منها ${tents()}`:g.k==='camel'?`احمِ الجمل. صحته ${c?.hp|0}`:g.until?`اصمد. الأدوار الباقية ${Math.max(0,g.until-S.turn+1)}`:LEGS[g.leg].goal}

/* ---------- الخريطة: بيئات المحطات متجاورة من اليمين إلى اليسار، والقافلة عند المحطة at، والكاميرا تتبعها ---------- */
const RISE={palm:15,tree:12,pine:13,lamp:0,candy:14,coral:12,ember:0,flag:0,crystal:12};
function plant(k,x,y,s,e){
  if(k==='palm'){line('#7a4a2c',3*s,x,y,x+3*s,y-20*s);for(const a of[-2.8,-2.2,-1.1,-.4])line('#2f7d4f',3*s,x+3*s,y-20*s,x+3*s+Math.cos(a)*12*s,y-20*s+Math.sin(a)*8*s+3*s)}
  else if(k==='tree'){line('#5c3a2a',4*s,x,y,x,y-14*s);oval(x,y-20*s,11*s,10*s,0,'#2d7a4a');oval(x+5*s,y-24*s,7*s,6*s,0,'#4aa35c')}
  else if(k==='pine')for(let i=0;i<3;i++)poly(i?'#3f7d8a':'#2d6577',x-(10-i*2.4)*s,y-i*7*s,x,y-(13+i*7)*s,x+(10-i*2.4)*s,y-i*7*s);
  else if(k==='candy'){line('#fff',2.6*s,x,y,x,y-20*s);oval(x,y-24*s,8*s,8*s,0,'#e2355b');oval(x,y-24*s,4.6*s,4.6*s,0,'#fff');oval(x,y-24*s,2.2*s,2.2*s,0,'#e2355b')}
  else if(k==='coral')for(const[a,b]of[[-7,-13],[0,-19],[7,-14]])line('#ff8a94',3.4*s,x,y,x+a*s,y+b*s);
  else if(k==='crystal'){poly('#5fd8cc',x-6*s,y,x-3*s,y-17*s,x+1*s,y);poly('#b48cff',x-1*s,y,x+5*s,y-12*s,x+8*s,y)}}
function scene(i,w,h){
  const e=ENVS[trip.envs[i]],z=w/LEGS.length,l=w-(i+1)*z,g=cx.createLinearGradient(0,0,0,h*.72),far=(x,k)=>h*(.44+k*.09)+Math.sin(x/(23+k*9)+i*2+k)*h*.05;
  cx.save();cx.beginPath();cx.moveTo(i===LEGS.length-1?0:l+9,0);cx.lineTo(i?l+z+9:w,0);cx.lineTo(i?l+z-9:w,h);cx.lineTo(i===LEGS.length-1?0:l-9,h);cx.clip();
  e.sky.forEach((c,k)=>g.addColorStop(k/3,c));cx.fillStyle=g;cx.fillRect(l-12,0,z+24,h);oval(l+z*.26,h*.2,h*.075,h*.075,0,e.sun);
  if(e.shape==='cone'){poly(e.ridge[1],l-8,h*.7,l+z*.42,h*.2,l+z*.6,h*.2,l+z+10,h*.7);poly('#ff7a2e',l+z*.42,h*.2,l+z*.6,h*.2,l+z*.55,h*.36,l+z*.5,h*.27,l+z*.46,h*.4)}
  else if(e.shape==='peaks')for(const[a,b,c]of[[.2,.26,.34],[.62,.18,.4],[.95,.3,.3]]){poly(e.ridge[1],l+(a-c)*z,h*.7,l+a*z,h*b,l+(a+c)*z,h*.7);poly('#fff',l+(a-c*.22)*z,h*(b+.11),l+a*z,h*b,l+(a+c*.22)*z,h*(b+.11),l+(a+.02)*z,h*(b+.08))}
  else for(let k=0;k<2;k++){cx.fillStyle=e.ridge[k];cx.beginPath();cx.moveTo(l-12,h);for(let x=l-12;x<=l+z+12;x+=4)cx.lineTo(x,far(x,k));cx.lineTo(l+z+12,h);cx.fill()}
  if(e.shape==='city')for(const[a,b,s]of[[.16,.36,.1],[.38,.28,.13],[.68,.33,.11],[.88,.4,.08]]){const x=l+a*z,y=h*b;cx.fillStyle=e.ridge[2];cx.fillRect(x-s*z*.8,y,s*z*1.6,h*.4);oval(x,y,s*z*.8,s*z*.8,0,e.ridge[2]);line(e.ridge[2],2,x,y-s*z,x,y-s*z-6);cx.fillStyle='#ffd98a';cx.fillRect(x-2.5,y+9,5,8)}
  if(e.shape==='isles')for(const[a,b,s]of[[.2,.42,15],[.72,.3,19]]){const x=l+a*z,y=h*b;poly(e.bands[1],x-s,y,x+s,y,x+s*.3,y+s*.9,x-s*.4,y+s*.7);oval(x,y,s,4,0,e.edge[1]);plant('tree',x+3,y,.6)}
  if(e.shape==='cave')for(let k=0;k<7;k++){const x=l+(k+.4)*z/7;poly(e.bands[3],x-9,0,x+9,0,x,h*(.12+(k*37%5)*.035))}
  /* الأرض */
  const top=x=>h*.66+Math.sin(x/31+1)*h*.028+Math.sin(x/13)*h*.008;
  if(RISE[e.decor])for(const a of[.1,.84])plant(e.decor,l+a*z,top(l+a*z)+2,h/190);
  const layer=(c,d)=>{cx.fillStyle=c;cx.beginPath();cx.moveTo(l-12,h);for(let x=l-12;x<=l+z+12;x+=3)cx.lineTo(x,top(x)+d);cx.lineTo(l+z+12,h);cx.fill()};
  layer(e.edge[0],0);layer(e.edge[1],h*.022);layer(e.bands[0],h*.045);layer(e.bands[3],h*.24);
  if(LEGS[i].id==='flood'){cx.globalAlpha=.86;cx.fillStyle=e.liq[1];cx.beginPath();cx.moveTo(l-12,h);for(let x=l-12;x<=l+z+12;x+=3)cx.lineTo(x,h*.87+Math.sin(x/7)*2);cx.lineTo(l+z+12,h);cx.fill();cx.globalAlpha=1}
  cx.restore();return top}
/* لكل محطة 190×190، ويظهر منها v بعرض النافذة. left: موضع الكاميرا إن لم تتبع القافلة */
function drawRoad(at,left){
  const to=$('rm'),is=c=>document.documentElement.classList.contains(c),v=is('slim')?460:is('land')?690:760,h=190,z=190,w=LEGS.length*z,k=Math.min(2,devicePixelRatio||1)*Math.max(.6,Math.min(1,(to.clientWidth||v)/v)),was=[cx,S.f,S.wind],X=i=>w-(i+.5)*z;
  to.style.aspectRatio=v/h;to.width=v*k;to.height=h*k;cx=to.getContext('2d');cx.scale(k,k);const lens=clamp(left??(trip.stage==='won'?0:X(at)-v*.6),0,w-v);cx.translate(-lens,0);cx.lineCap='round';S.f=20;S.wind=0;let top;
  LEGS.forEach((_,i)=>top=scene(i,w,h));const done=trip.stage==='won'?LEGS.length:trip.leg,step=trip.stage==='prize'?1:0;
  const actor=(f,s,c,x,y=top(x))=>{cx.save();cx.translate(x,y+2-10*s);cx.scale(s,s);f({x:0,y:0,vx:0,ground:true,mv:-99,hp:1,...c});cx.restore()};
  /* من ينتظر في كل محطة لم تُعبر */
  LEGS.forEach((L,i)=>{if(i<done+step)return;const x=X(i);
    if(L.id==='boss')actor(lizard,.5,{id:9,t:1,face:1},x-50);else if(L.id==='queen')actor(scorpion,.6,{id:9,t:1,face:1},x-62);
    else if(L.wells)for(const d of[-66,-18])actor(well,.62,{},x+d,top(x+d));else if(L.tents)for(const d of[-70,-26])actor(tent,.72,{id:d,t:1},x+d)});
  /* ما لم تصله القافلة معتم */
  for(let i=0;i<LEGS.length;i++)if(i>done){const l=w-(i+1)*z;poly('#270a19a8',i===LEGS.length-1?0:l+9,0,l+z+9,0,l+z-9,h,i===LEGS.length-1?0:l-9,h)}
  for(let i=1;i<LEGS.length;i++)line('#270a19',4,w-i*z+9,-2,w-i*z-9,h+2);
  for(let x=w-14;x>14;x-=13){const i=(w-x)/z-.5,past=i<=at+.02;oval(x,h*.8+Math.sin(x/47)*4,past?3.4:2.6,past?2.4:1.9,0,past?'#fff1da':'#fff1da80')}
  LEGS.forEach((_,i)=>{const x=X(i),y=h*.8+Math.sin(x/47)*4,ok=i<done+step;oval(x,y,12,9,0,'#270a19');oval(x,y,9.6,6.8,0,ok?'#ffd147':i===trip.leg?'#fff1da':'#8b4a66');if(ok){line('#270a19',2.4,x-4,y,x-1,y+3);line('#270a19',2.4,x-1,y+3,x+4.4,y-3)}});
  const x=trip.stage==='won'?92:X(at)+48,alive=trip.team.filter(m=>m.hp>0);
  if(trip.stage!=='lost'){actor(camel,.8,{id:7,t:0,npc:1,face:-1},x+22);alive.forEach((m,i)=>actor(jerboa,.74,{id:m.slot*2,t:0,kin:m.kin,hp:m.hp,gold:record.done>0,face:-1},x-10-i*20))}
  [cx,S.f,S.wind]=was}
let roadRun=0;
/* أول الرحلة تمرّ الكاميرا على الطريق كله من عرين الضبّ إلى القافلة */
function moveRoad(from){
  const to=trip.leg,id=++roadRun,t0=performance.now(),tour=trip.fresh&&trip.stage==='road'&&!calmMotion;trip.fresh=0;
  if(tour){const go=t=>{if(id!==roadRun||!$('trek').open)return;const k=clamp((t-t0-700)/2600,0,1);drawRoad(to,k<1?LEGS.length*190*k*k*(3-2*k):undefined);if(k<1)requestAnimationFrame(go)};return go(t0)}
  if(calmMotion||from===undefined||from===to)return drawRoad(to);
  const go=t=>{if(id!==roadRun||!$('trek').open)return;const k=clamp((t-t0-250)/1100,0,1);drawRoad(from+(to-from)*k*k*(3-2*k));if(k<1)requestAnimationFrame(go)};go(t0)}

/* ---------- المكافآت ---------- */
const mate=m=>called(0,m.slot);
function giftCard(o,i){
  const A=ARM[o.id],m=trip.team.find(m=>m.slot===o.slot),K=m&&kindOf(m),down=trip.team.find(m=>!m.hp);
  const[pic,name,text]=o.k==='arm'?[icon(A),A.n+(o.n>1?` ×${o.n}`:''),A.tip]:o.k==='keep'?[icon(A),A.n+(A.ammo>1?` ×${A.ammo}`:''),A.tip]:o.k==='up'?[null,`${mate(m)} أقوى`,`${K.n}: ${K.more}`]:o.k==='food'?[icon(ARM.heal),'زاد الطريق','يستعيد كل يربوع 40 من صحته'+(down?`، ويعود ${mate(down)} بصحة 40.`:'.')]:[icon(ARM.feast),'أيام راحة','تزيد صحة كل يربوع 20 حتى آخر الرحلة.'];
  const tile=node('span','tile');if(pic)tile.innerHTML=pic;else{const c=node('canvas','');c.setAttribute('aria-hidden','true');pose(c,[{id:m.slot*2,t:0,kin:m.kin,gold:record.done>0}],1.4);tile.append(c)}
  const b=node('button','gift',tile,node('b','',name),node('span','',text));
  if(o.k==='keep'){b.setAttribute('aria-pressed',trip.kept===o.id);b.onclick=()=>{trip.kept=record.keep=o.id;keepTrip();SFX.select();road();$('rc').children[i].focus({preventScroll:true})}}
  else b.onclick=()=>{const was=trip.leg;take(o);SFX.pickup?.();road(was)};return b}
function crewRow(){return trip.team.map(m=>{
  const c=node('canvas','');c.setAttribute('aria-hidden','true');pose(c,[{id:m.slot*2,t:0,kin:m.kin,gold:record.done>0,out:!m.hp}],.8);
  const bar=node('i','');bar.style.setProperty('--v',m.hp/m.max*100+'%');const li=node('li',m.hp?'':'out',c,node('bdi','',mate(m)),node('small','',m.hp?`${kindOf(m).n}، ${m.hp} من ${m.max}`:'سقط'+(trip.stage!=='lost'&&OASES.some(o=>o>trip.leg)?'، يعود عند الواحة':'')),bar);
  if(m.up&&m.hp)li.append(node('em','','قدرة أقوى'));return li})}

/* ---------- الشاشة ---------- */
/* from: المحطة التي غادرتها القافلة الآن، فيُرى سيرها */
function road(from){
  for(const k in keys)keys[k]=0;S.charging=false;if($('help').open)$('help').close();
  const st=trip.stage,L=LEGS[trip.leg],n=trip.leg,back=trip.back.map(s=>mate({slot:s})),oasis=st==='road'&&OASES.includes(n);
  $('rh').textContent=st==='prize'?`عبرتَ المحطة ${ORD[n]}`:st==='lost'?`توقفت الرحلة عند ${L.n}`:st==='won'?'وصلت القافلة!':`المحطة ${ORD[n]}: ${L.n}`;
  $('rp').textContent=st==='prize'?'اختر مكافأة واحدة قبل أن تكمل الطريق.':st==='lost'?({camel:'سقط الجمل. ',wells:'سبقك المغيرون إلى الماء. ',all:'سقط فريقك كله. '}[trip.why]||'')+'اختر سلاحًا واحدًا يبقى معك في رحلتك القادمة.':st==='won'?`هُزم الضبّ وفُتح الطريق.${record.done===1?' يلبس فريقك الوشاح الذهبي في كل رحلة من الآن.':''} اختر سلاحًا يبقى معك في رحلتك القادمة.`
    :(oasis?'استراحت القافلة في الواحة وتزوّدت بالسلاح. ':'')+(back.length?`عاد ${back.join(' و')}. `:'')+L.tip;
  $('rl').replaceChildren(...LEGS.map((l,i)=>{const li=node('li',i<n||st==='won'||i===n&&st==='prize'?'past':i===n?'now':'',node('b','',l.n),node('small','',l.goal));if(i===n&&st!=='won')li.setAttribute('aria-current','step');return li}));
  $('rm').setAttribute('aria-label',`خريطة الرحلة: ${LEGS.map((l,i)=>`${l.n} في ${ENVS[trip.envs[i]].n}`).join('، ')}`);
  $('rc').hidden=st==='road';$('rc').replaceChildren(...trip.offer.map(giftCard));
  $('rt').replaceChildren(...crewRow());const arms=ARMS.filter(a=>trip.ammo[a.id]>0);$('ra').hidden=st!=='road';
  $('ra').replaceChildren(node('h3','','مؤونة القافلة'),...arms.map(a=>{const s=node('span','');s.innerHTML=icon(a);s.append(a.n+' '+trip.ammo[a.id]);return s}),node('p','',`ومعك دائمًا: ${FREE.map(a=>a.n).join(' و')}.`));
  $('rgo').textContent=st==='road'?'انطلق':'رحلة جديدة';$('rgo').hidden=st==='prize';$('rnew').hidden=st!=='road'||!n;$('rnew').textContent='ابدأ من جديد';sure=false;
  $('rn').textContent=st==='road'&&!n&&record.keep&&trip.ammo[record.keep]?`بقي معك من رحلتك السابقة: ${ARM[record.keep].n}.`:st!=='prize'&&record.done?`أكملتَ الرحلة ${record.done===1?'مرة':record.done===2?'مرتين':record.done+' مرات'}.`:st!=='prize'&&record.best&&(n||st==='lost'||record.runs>1)?`أبعد محطة عبرتها: ${ORD[record.best-1]}.`:'';
  if(!$('trek').open)$('trek').showModal();$('trek').scrollTop=0;moveRoad(from);
  (st==='prize'?$('rc').firstElementChild:$('rgo')).focus({preventScroll:true})}
let sure=false;
function openTrip(){
  if(trip?.stage==='fight'){if(trip.save)try{return unpack(trip.save)}catch{toMenu()}trip.stage='road';trip.save=null}
  if(!trip||trip.stage==='won'&&trip.kept||trip.stage==='lost'&&trip.kept)newTrip();road()}
$('rgo').onclick=()=>{wake();if(trip.stage!=='road'){newTrip();if(S.phase==='over'){S.phase='menu';toMenu()}return road()}camp();show(true);turn()};
$('rnew').onclick=()=>{if(!sure){sure=true;return $('rnew').textContent='تنتهي هذه الرحلة. متأكد؟'}newTrip();if(S.phase==='over')toMenu();road()};
$('rx').onclick=()=>$('trek').close();
/* من أغلق الشاشة بعد محطة يعود إلى القائمة، والرحلة محفوظة */
$('trek').addEventListener('close',()=>{if($('trek').open)return;roadRun++;if(S.phase==='over')toMenu();else menuState()});
addEventListener('resize',()=>{if($('trek').open)drawRoad(trip.leg)});
