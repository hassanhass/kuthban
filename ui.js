/* كثبان: القوائم والتحكم والحلقة الرئيسية */
let sayT=0,seen='';
function say(s,ms=0,tip=false){if(dry)return;clearTimeout(sayT);const e=$('say');e.classList.toggle('tip',tip);if(tip){const b=document.createElement('span');b.textContent=s;e.replaceChildren(b)}else e.textContent=s;e.classList.toggle('on',!!s);if(s&&ms)sayT=setTimeout(()=>e.classList.remove('on'),ms)}
function show(v){on=v;for(const d of['bag','names'])if($(d).open)$(d).close();$('menu').hidden=$('title').hidden=v;$('play').hidden=$('hud').hidden=!v;vault(false);seen='';layout();cue=turned}

/* ---------- القائمة ---------- */
$('envs').innerHTML=[`<button data-e="-1" style="background:conic-gradient(from 40deg,#e2355b,#ffb02e,#5fae46,#1f93bd,#6a5be0,#e2355b)">عشوائي</button>`,...ENVS.map((e,i)=>`<button data-e="${i}" style="background:linear-gradient(${e.sky[0]},${e.sky[1]} 28%,${e.sky[2]} 54%,${e.edge[0]} 55%,${e.edge[1]} 62%,${e.bands[0]} 63%,${e.bands[3]})">${e.n}</button>`)].join('');
function menuState(){
  document.querySelectorAll('.seg').forEach(s=>[...s.children].forEach(b=>b.setAttribute('aria-pressed',String(opt[s.dataset.k])===b.dataset.v)));
  for(const b of $('envs').children)b.setAttribute('aria-pressed',+b.dataset.e===opt.env);
  const n=opt.mode==='net';$('lvl').hidden=opt.mode!=='cpu';$('netbox').hidden=!n;$('start').hidden=n;$('resume').hidden=n||!saved;$('bagb').hidden=!n;$('lobby').hidden=!!net;$('wait').hidden=!net;$('wait').firstElementChild.hidden=$('shown').hidden=net?.t!==0;$('copy').hidden=net?.t!==0||!!lan;
}
const keep=()=>{try{localStorage.setItem('kuthban.opt',JSON.stringify(opt))}catch{}};
document.querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;if(k==='mode'&&net)netLeave();opt[k]=k==='mode'?b.dataset.v:+b.dataset.v;menuState();keep();if(k==='size')fresh()});
$('envs').onclick=e=>{const b=e.target.closest('button');if(!b)return;wake();opt.env=+b.dataset.e;menuState();keep();fresh()};
function roster(){
  const n=opt.mode,two=n!=='net';$('np').textContent=n==='net'?'هذه أسماء فريقك، ويراها خصمك أيضًا. اترك الخانة فارغة لتبقى الأسماء الأصلية.':'تُحفظ الأسماء على هذا الجهاز. اترك الخانة فارغة ليبقى الاسم الأصلي.';
  $('roster').innerHTML=(two?[0,1]:[0]).map(t=>`<fieldset><legend>${n==='net'?'فريقك':n==='cpu'?['فريقك','فريق الحاسوب'][t]:'الفريق '+TEAMS[t].n}</legend>${TEAMS[t].names.map((d,i)=>`<label for="nm-${t}-${i}">اليربوع ${i+1}<input id="nm-${t}-${i}" maxlength="12" autocomplete="off" placeholder="${d}"></label>`).join('')}</fieldset>`).join('');
  $('roster').querySelectorAll('input').forEach(e=>{const[,t,i]=e.id.split('-');e.value=names[t][i];e.oninput=()=>{names[t][i]=tidy(e.value);keepNames()}})}
const keepNames=()=>{rename();if(net)net.dirty=true;try{localStorage.setItem('kuthban.names',JSON.stringify(names))}catch{}};
$('nameb').onclick=()=>{wake();roster();$('names').showModal()};$('nok').onclick=()=>$('names').close();
$('nreset').onclick=()=>{names.forEach(l=>l.fill(''));keepNames();roster()};
$('start').onclick=()=>{wake();packing(opt.mode==='duo'?[0,1]:[0],begin)};$('resume').onclick=()=>{wake();if(saved)unpack(saved)};
if(lan){const b=document.createElement('bdi');b.dir='ltr';b.textContent=lan;$('how').replaceChildren('يفتح صديقك ',b,' ويكتب')}
$('host').onclick=()=>{wake();firstPack(()=>netOpen(netCode(),true))};
const digits=s=>s.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/\D/g,'').slice(0,6);
$('code').oninput=()=>{const e=$('code'),v=digits(e.value);if(v!==e.value)e.value=v};
const joinNow=()=>{wake();const c=digits($('code').value);c.length===6?firstPack(()=>netOpen(c,false)):netSay('الكود من 6 أرقام.')};
$('join').onclick=joinNow;$('code').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')joinNow()};
$('cancel').onclick=()=>netLeave();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(net.code);netSay('نُسخ الكود. بانتظار الخصم…')}catch{netSay('تعذّر النسخ، اكتب الكود يدويًا.')}};

/* ---------- الأسلحة ---------- */
const icon=a=>`<svg viewBox="0 0 32 32">${a.i}</svg>`;
$('vault').innerHTML=`<header><p id="vt"></p><small id="vc"></small><button id="vx" aria-label="إغلاق"><svg viewBox="0 0 24 24" style="margin:auto" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>`+`<div class="armory">${SHOWN.map(a=>`<button class="arm" data-a="${a.id}">${icon(a)}<span>${a.n}</span><em></em></button>`).join('')}</div>`;
const slots=[...document.querySelectorAll('#vault .arm')],owned=()=>SHOWN.filter(a=>S.ammo[S.cur][a.id]>0);
function vault(v=$('vault').hidden){if(v&&(!human()||S.phase!=='aim'||S.charging))return;$('vault').hidden=!v;if(v){for(const k in keys)keys[k]=0;$('vt').textContent=ARM[S.arm].tip;seen='';$('vault').scrollTop=0;slots.find(b=>b.dataset.a===S.arm)?.focus({preventScroll:true})}}
for(const b of slots){b.onclick=()=>{if(pick(b.dataset.a)){vault(false);if(touch||wide)say(ARM[S.arm].tip,3400,true)}};b.onpointerenter=b.onfocus=()=>{const a=ARM[b.dataset.a];$('vt').textContent=a.n+': '+a.tip}}
$('vx').onclick=()=>vault(false);$('cur').onclick=$('open').onclick=()=>vault();
const HOW={charge:'اضغط المسافة أو زر الفأرة مطولًا ثم اترك.',now:'اضغط المسافة أو انقر للاستخدام.',tap:'انقر المكان على الساحة.'};
function hud(){
  if(S.phase==='menu')return;const hp=[0,1].map(t=>alive(t).reduce((s,c)=>s+c.hp,0)),sec=Math.ceil(Math.max(0,S.time)/60),am=S.ammo[S.cur],live=S.phase==='aim'&&human()&&!S.hold,k=[hp,sec,S.cur,S.wind,S.arm,S.phase,live,Object.values(am),opt.size,$('vault').hidden,Math.ceil(S.rest/60)].join();
  if(k===seen)return;seen=k;const full=opt.size*100;
  ['a','b'].forEach((x,t)=>{$('h'+x).textContent=hp[t];$('b'+x).style.width=Math.min(100,hp[t]/full*100)+'%';$('t'+x).classList.toggle('on',S.cur===t&&S.phase!=='over')});
  $('clock').textContent=S.phase==='aim'||S.phase==='ready'?sec:'–';$('clock').classList.toggle('low',sec<=8);const still=!$('vault').hidden&&live&&S.rest>0;$('clock').classList.toggle('still',still);
  $('vc').textContent=!still?'':net||opt.mode!=='cpu'?`المؤقّت متوقف ${Math.ceil(S.rest/60)} ث`:'المؤقّت متوقف';
  $('wl').style.width=clamp(-S.wind/2,0,1)*100+'%';$('wr').style.width=clamp(S.wind/2,0,1)*100+'%';const w=Math.round(S.wind*10);$('wn').textContent=w?`الرياح ${Math.abs(w)} ${w<0?'←':'→'}`:'بلا رياح';
  const A=ARM[S.arm],n=am[S.arm];$('cur').innerHTML=icon(A)+`<span>${A.n}</span><em>${n>50?'':+n}</em>`;$('open').disabled=$('cur').disabled=!live;$('cur').style.opacity=$('open').style.opacity=live?1:.5;
  $('hint').textContent=human()?A.tip+(touch?'':' '+HOW[A.use]):net?'دور الخصم':'دور الحاسوب';
  if(!live)$('vault').hidden=true;
  if(!$('vault').hidden)for(const b of slots){const n=am[b.dataset.a];b.setAttribute('aria-pressed',b.dataset.a===S.arm);b.hidden=n<1;b.lastElementChild.textContent=n>50?'':n}
}

/* ---------- الحقيبة: 8 أسلحة تُختار قبل النزال ---------- */
let packed=false,whoseBag=0;
$('kits').innerHTML=KITS.map((k,i)=>`<button data-k="${i}">${k.n}</button>`).join('');
$('tabs').innerHTML=SHELF.map(g=>`<button data-g="${g}">${GROUPS[g]}<b></b></button>`).join('');
$('stock').innerHTML=SHELF.map(g=>`<div class="armory" data-g="${g}">${RACK.filter(a=>a.g===g).map(a=>`<button class="arm" data-a="${a.id}">${icon(a)}<span>${a.n}</span><em>${a.ammo}</em>${a.big?'<i>ثقيل</i>':''}</button>`).join('')}</div>`).join('');
/* يظهر نوع واحد في كل مرة، والرقم على النوع عدد ما اخترته منه */
let shelf=SHELF[0];
function shelve(g){shelf=g;for(const e of $('stock').children)e.hidden=+e.dataset.g!==g;for(const e of $('tabs').children){const me=+e.dataset.g===g;e.setAttribute('aria-pressed',me);if(me&&$('bag').open)e.scrollIntoView({block:'nearest',inline:'center'})}$('bag').scrollTop=0}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){SFX.select();shelve(+b.dataset.g)}};shelve(shelf);
const racks=[...document.querySelectorAll('#stock .arm')],aboutArm=a=>`${a.n}: ${a.tip}`;
const keepBags=()=>{packed=true;if(net)net.dirty=true;try{localStorage.setItem('kuthban.bags',JSON.stringify(bags))}catch{}};
function bagState(note){
  const b=bags[whoseBag],heavy=b.filter(id=>ARM[id].big).length,left=RULES.bag-b.length;
  $('picked').innerHTML=Array.from({length:RULES.bag},(_,i)=>b[i]?`<button data-a="${b[i]}" aria-label="أزل ${ARM[b[i]].n}" title="${ARM[b[i]].n}">${icon(ARM[b[i]])}</button>`:'<span></span>').join('');
  for(const e of racks)e.setAttribute('aria-pressed',b.includes(e.dataset.a));
  for(const e of $('tabs').children)e.lastElementChild.textContent=b.filter(id=>ARM[id].g===+e.dataset.g).length||'';
  [...$('kits').children].forEach((e,i)=>e.setAttribute('aria-pressed',!!KITS[i].a&&KITS[i].a.length===b.length&&KITS[i].a.every(id=>b.includes(id))));
  $('bt').textContent=note||(left?`بقيت ${left===1?'خانة واحدة':left===2?'خانتان':left+' خانات'}. ما تتركه فارغًا يُملأ عشوائيًا.`:`ثقيل ${heavy} من ${RULES.heavy}. المس سلاحًا في الأعلى لتزيله. ومعك دائمًا: ${FREE.map(a=>a.n).join(' و')}.`)}
function swapArm(id){
  const b=bags[whoseBag],i=b.indexOf(id),A=ARM[id];if(i>=0){b.splice(i,1);keepBags();return bagState()}
  if(fits(b,id)){b.push(id);SFX.select();keepBags();return bagState(aboutArm(A))}
  SFX.no();bagState(b.length>=RULES.bag?`الحقيبة ممتلئة، أزل سلاحًا أولًا. ${aboutArm(A)}`:`الحد ${RULES.heavy} أسلحة ثقيلة، أزل واحدًا أولًا. ${aboutArm(A)}`)}
/* teams: من يختار بالترتيب. done: ما يحدث بعد آخر حقيبة */
function packing(teams,done){
  const[t,...rest]=teams;whoseBag=t;$('bh').textContent=opt.mode==='duo'?'حقيبة '+TEAMS[t].n:'حقيبتك';
  $('bgo').textContent=rest.length?'التالي':opt.mode==='net'?'تم':'ابدأ النزال';
  $('bgo').onclick=()=>{bags[t]=fill(bags[t]);keepBags();if(rest.length)return packing(rest,done);$('bag').close();done?.()};
  bagState();if(!$('bag').open)$('bag').showModal();$('bag').scrollTop=0;$('bgo').focus({preventScroll:true})}
const firstPack=done=>packed?done():packing([0],done);
$('picked').onclick=$('stock').onclick=e=>{const b=e.target.closest('button');if(b)swapArm(b.dataset.a)};
$('stock').onpointerover=e=>{const b=e.pointerType==='mouse'&&e.target.closest('button');if(b)$('bt').textContent=aboutArm(ARM[b.dataset.a])};
$('kits').onclick=e=>{const b=e.target.closest('button');if(!b)return;bags[whoseBag]=fill(KITS[b.dataset.k].a);SFX.select();keepBags();bagState()};
$('bagb').onclick=()=>{wake();packing([0])};$('bx').onclick=()=>$('bag').close();

/* ---------- نافذة الاستراحة ---------- */
const KEYS=touch?[['المشي والقفز','الأزرار أسفل يسار الشاشة'],['التصويب','اسحب إصبعك قرب يربوعك. لمسة زر التصويب درجة واحدة، والضغط المطوّل أسرع'],['الإطلاق','اضغط زر الإطلاق مطولًا ثم اترك'],['الأسلحة','المس السلاح أسفل الشاشة لتفتح حقيبتك'],['الساحة','اسحب بعيدًا عن يربوعك لتحريك المشهد']]
  :[['المشي','السهمان ← → أو A وD'],['القفز','Enter'],['التصويب','حرّك الفأرة، أو ↑ ↓ درجة درجة'],['الإطلاق','اضغط المسافة أو زر الفأرة مطولًا ثم اترك'],['الأسلحة','Q لفتح الحقيبة، والأرقام 1 إلى 9 لأسلحتها بالترتيب'],['الساحة','عجلة الفأرة للتقريب، والسحب بالزر الأيمن للتحريك']];
$('dk').innerHTML=KEYS.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');const rules=$('dp').textContent;
function ask(h,p){for(const k in keys)keys[k]=0;S.charging=false;const m=S.phase==='menu',o=S.phase==='over';$('dh').textContent=h||(m?'طريقة اللعب':net?'النزال مستمر':'استراحة');$('dp').textContent=p||rules;$('dk').hidden=!!h;$('back').hidden=o;$('again').hidden=m||(net&&!o);$('home').hidden=m;$('home').textContent=net?'غادر النزال':'القائمة';if(!$('help').open)$('help').showModal();$('help').scrollTop=0}
$('back').onclick=()=>$('help').close();
$('again').onclick=()=>{if(net){if(net.gone)return $('dp').textContent='غادر الخصم. ارجع إلى القائمة لبدء نزال آخر.';say('');netStart()}else{say('');begin()}$('help').close()};
$('home').onclick=()=>{toMenu();$('help').close()};$('help').addEventListener('close',()=>{if(S.phase==='over')toMenu()});
$('pause').onclick=()=>{wake();ask()};$('zoom').onclick=()=>{cam.far=!cam.far;cam.pan=null};
const sndIcon=()=>$('snd').setAttribute('d',muted?'M17 9l5 6M22 9l-5 6':'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11');
$('mute').onclick=()=>{wake();setMute(!muted);sndIcon();try{localStorage.setItem('kuthban.mute',muted?'1':'0')}catch{}};
$('turnb').onclick=()=>{upright=!upright;layout();try{localStorage.setItem('kuthban.upright',upright?'1':'0')}catch{}};addEventListener('resize',layout);
document.addEventListener('click',e=>{if(on&&!$('help').open&&$('vault').hidden)e.target.closest?.('button')?.blur()});

/* ---------- لوحة المفاتيح والأزرار ---------- */
const held={},act=(k,v)=>{if(k==='fire')v?press():release();else if(k==='jump'){if(v&&(S.phase==='aim'||S.phase==='retreat')&&!S.charging&&!me().dig)jump(me())}else if(v){keys[k]=1;held[k]=performance.now()}else{const at=held[k],l=70-(performance.now()-at);l>0?setTimeout(()=>{if(held[k]===at)keys[k]=0},l):keys[k]=0}};
const MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Enter:'jump',Space:'fire'};
addEventListener('keydown',e=>{
  if($('help').open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input'))return;if(e.code==='KeyM')return $('mute').click();if(!on)return;
  if(!$('vault').hidden){if(e.code==='Escape'||e.code==='KeyQ'){e.preventDefault();vault(false)}return}
  if(e.code==='KeyQ'){e.preventDefault();wake();return vault(true)}
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();return ask()}if(e.code==='KeyZ')return $('zoom').click();
  const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat&&human()&&me()){wake();act(k,true)}}else if(/^(Digit|Numpad)[1-9]$/.test(e.code))pick(owned()[e.code.at(-1)-1]?.id)});
addEventListener('keyup',e=>{const k=MAP[e.code];if(!k||!on||$('help').open||!$('vault').hidden)return;e.preventDefault();if(k!=='jump'&&(human()||k!=='fire'))act(k,false)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;if(human())S.charging=false});
document.querySelectorAll('#pad button').forEach(b=>{const k=b.dataset.h;b.onpointerdown=e=>{e.preventDefault();wake();try{b.setPointerCapture(e.pointerId)}catch{}if(human()&&me())act(k,true)};b.onpointerup=b.onpointercancel=()=>{if(k!=='jump'&&human())act(k,false)};b.oncontextmenu=e=>e.preventDefault()});

/* ---------- الفأرة واللمس ---------- */
const spot=e=>turned?[e.clientY-stage.offsetLeft,innerWidth-e.clientX-stage.offsetTop]:[e.clientX-stage.offsetLeft,e.clientY-stage.offsetTop];
const world=e=>{const[x,y]=spot(e);return[(x-vw/2)/cam.z+cam.x,(y-vh/2)/cam.z+cam.y]};
let ptr=null;
function aimAt(e){const c=me();if(!c||!human()||S.phase!=='aim'||c.dig||keys.left||keys.right)return;const[x,y]=world(e),dx=x-c.x,dy=c.y-3-y;if(Math.hypot(dx,dy)<14)return;c.face=dx<0?-1:1;c.el=clamp(Math.atan2(dy,Math.abs(dx)),-1.45,1.5)}
cv.onpointerdown=e=>{
  wake();if(!on)return;if(!$('vault').hidden)return vault(false);try{cv.setPointerCapture(e.pointerId)}catch{}
  const c=me(),mouse=e.pointerType==='mouse',[px,py]=spot(e),mine=c&&human()&&S.phase==='aim',tap=ARM[S.arm].use==='tap';ptr={x:px,y:py,sx:px,sy:py,m:'pan'};
  if(mouse&&e.button===0&&mine){if(tap){ptr.m='';return tapAt(...world(e))}aimAt(e);ptr.m='fire';return press()}
  if(!mouse&&mine){if(tap)ptr.tap=1;else{const[x,y]=world(e);if(Math.hypot(x-c.x,y-c.y)*cam.z<130){ptr.m='aim';aimAt(e)}}}};
cv.onpointermove=e=>{
  if(!ptr||ptr.m==='fire'||ptr.m==='aim'){if(ptr||e.pointerType==='mouse')aimAt(e);return}
  if(ptr.m!=='pan')return;const[px,py]=spot(e);if(Math.hypot(px-ptr.sx,py-ptr.sy)>9)ptr.tap=0;
  const p=cam.pan??={x:cam.x,y:cam.y};p.x=clamp(p.x-(px-ptr.x)/cam.z,0,W);p.y=clamp(p.y-(py-ptr.y)/cam.z,0,H);ptr.x=px;ptr.y=py};
cv.onpointerup=e=>{if(ptr?.m==='fire')release(.05);if(ptr?.tap)tapAt(...world(e));ptr=null};
cv.onpointercancel=()=>{if(ptr?.m==='fire')S.charging=false;ptr=null};cv.oncontextmenu=e=>e.preventDefault();
cv.addEventListener('wheel',e=>{e.preventDefault();cam.far=false;cam.k=clamp(cam.k*Math.exp(-e.deltaY*.0012),.8,2)},{passive:false});

/* ---------- الحلقة ---------- */
const watch=new ResizeObserver(size);watch.observe(stage);let prev=0,acc=0;
const tick=()=>{step();follow();if(net)netTick()};
function frame(t){acc=Math.min(100,acc+t-prev);prev=t;while(acc>=16.6){acc-=S.slow>0?(S.slow--,38):16.667;if(!$('help').open||net)tick()}draw();hud();requestAnimationFrame(frame)}
function boot(d){
  try{const o=JSON.parse(localStorage.getItem('kuthban.opt')||'{}');if(['cpu','duo','net'].includes(o.mode))opt.mode=o.mode;opt.level=num(o.level,0,2,1)|0;opt.size=num(o.size,2,4,3)|0;opt.env=num(o.env,-1,ENVS.length-1,-1)|0;saved=JSON.parse(localStorage.getItem('kuthban.save')||'null');const nm=JSON.parse(localStorage.getItem('kuthban.names')||'[]');names.forEach((l,t)=>l.forEach((_,i)=>l[i]=tidy(nm?.[t]?.[i])));muted=localStorage.getItem('kuthban.mute')==='1';upright=localStorage.getItem('kuthban.upright')==='1';const bg=JSON.parse(localStorage.getItem('kuthban.bags')||'null');if(Array.isArray(bg)){packed=true;bags.forEach((_,t)=>bags[t]=fill(bg[t]))}$('code').value=digits(localStorage.getItem('kuthban.code')||'')}catch{}
  sndIcon();layout();let live=false;if(d?.seed){try{unpack(d);live=true}catch{}}if(!live){fresh();toMenu()}
  requestAnimationFrame(t=>{prev=t;frame(t)})}
const hot=window.claude?.hot;hot?.snapshot?.(()=>net||S.phase==='menu'||S.phase==='over'?{}:saved??{});
hot?.ready?hot.ready(boot):boot(hot?.data);
