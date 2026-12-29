/* كثبان: القوائم والتحكم والحلقة الرئيسية */
let sayT=0,seen='';
function say(s,ms=0,tip=false){if(dry)return;clearTimeout(sayT);const e=$('say');e.classList.toggle('tip',tip);if(tip){const b=document.createElement('span');b.textContent=s;e.replaceChildren(b)}else e.textContent=s;e.classList.toggle('on',!!s);if(s&&ms)sayT=setTimeout(()=>e.classList.remove('on'),ms)}
function show(v){on=v;for(const d of['bag','names','end','trek'])if($(d).open)$(d).close();$('menu').hidden=$('title').hidden=v;$('play').hidden=$('hud').hidden=!v;if(!v)$('goal').hidden=true;vault(false);seen='';layout();cue=turned}

/* ---------- القائمة ---------- */
$('envs').innerHTML=[`<button data-e="-1" style="background:conic-gradient(from 40deg,#e2355b,#ffb02e,#5fae46,#1f93bd,#6a5be0,#e2355b)">عشوائي</button>`,...ENVS.map((e,i)=>`<button data-e="${i}" style="background:linear-gradient(${e.sky[0]},${e.sky[1]} 28%,${e.sky[2]} 54%,${e.edge[0]} 55%,${e.edge[1]} 62%,${e.bands[0]} 63%,${e.bands[3]})">${e.n}</button>`)].join('');
function menuState(){
  teamBadge();
  document.querySelectorAll('.seg').forEach(s=>[...s.children].forEach(b=>b.setAttribute('aria-pressed',String(opt[s.dataset.k])===b.dataset.v)));
  for(const b of $('envs').children)b.setAttribute('aria-pressed',+b.dataset.e===opt.env);
  const n=opt.mode==='net';const go=opt.mode==='trip',far=go&&underway();$('lvl').hidden=!vsBot()||far;$('envf').hidden=$('szf').hidden=go;$('start').textContent=far?'أكمل الرحلة':go?'ابدأ الرحلة':'ابدأ النزال';$('netbox').hidden=!n;$('start').hidden=n;$('resume').hidden=n||go||!saved;$('bagb').hidden=!n;$('lobby').hidden=!!net;$('wait').hidden=!net;$('wait').firstElementChild.hidden=$('shown').hidden=net?.t!==0;$('copy').hidden=net?.t!==0||!!lan;
}
const keep=()=>{try{localStorage.setItem('kuthban.opt',JSON.stringify(opt))}catch{}};
document.querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;if(k==='mode'&&net)netLeave();opt[k]=k==='mode'?b.dataset.v:+b.dataset.v;menuState();keep();if(k==='size')fresh()});
$('envs').onclick=e=>{const b=e.target.closest('button');if(!b)return;wake();opt.env=+b.dataset.e;menuState();keep();fresh()};
/* ---------- فريقك: لكل يربوع اسم ونوع. النوع لا يتكرر، فاختيار نوع عند يربوع آخر يبدّل بينهما ---------- */
let side=0,slot=0;
const seats=()=>opt.mode==='net'?4:opt.mode==='trip'?3:opt.size,foeCrew=()=>side===1&&opt.mode==='cpu';
const portrait=(t,i,k,kin=squad[t][i])=>{const c=node('canvas','');c.setAttribute('aria-hidden','true');pose(c,[{id:i*2+t,t,kin:t===1&&opt.mode==='cpu'?'':kin}],k);return c};
function roster(note){
  const n=opt.mode,t=side,l=squad[t],foe=foeCrew(),sides=n==='net'||n==='trip'?[]:n==='cpu'?['فريقك','فريق الحاسوب']:TEAMS.map(T=>T.n);slot=Math.min(slot,seats()-1);
  $('ns').hidden=!sides.length;$('ns').replaceChildren(...sides.map((s,i)=>{const b=node('button','',s);b.setAttribute('aria-pressed',i===t);b.onclick=()=>{side=i;slot=0;roster()};return b}));
  $('slots').replaceChildren(...Array.from({length:seats()},(_,i)=>{const b=node('button','',portrait(t,i,1),node('bdi','',names[t][i].trim()||TEAMS[t].names[i]),node('small','',foe?'؟':KINDS.find(k=>k.id===l[i]).n));b.setAttribute('aria-pressed',i===slot);b.onclick=()=>{slot=i;SFX.select();roster()};return b}));
  $('nm').value=names[t][slot];$('nm').placeholder=TEAMS[t].names[slot];$('breeds').hidden=$('nmix').hidden=foe;$('nreset').hidden=!names.flat().some(s=>s.trim());
  $('np').textContent=note||(foe?'يختار الحاسوب أنواعًا مختلفة في كل نزال. يمكنك تغيير الأسماء فقط.':n==='net'?'يرى خصمك الأسماء والأنواع. من أنشأ الكود يحدد عدد اليرابيع، ويلعب الأوائل من اليمين.':n==='trip'&&underway()?'الأسماء تتغير الآن، والأنواع في رحلتك القادمة.':'اختر يربوعًا، ثم نوعه. لا يتكرر النوع في الفريق.');
  $('breeds').replaceChildren(...KINDS.map(k=>{const at=l.indexOf(k.id),b=node('button','',portrait(t,slot,1,k.id),node('b','',k.n),node('em','',`صحته ${k.hp}`),node('span','',k.tip));if(at>=0&&at!==slot&&at<seats())b.append(node('small','','مع '+(names[t][at].trim()||TEAMS[t].names[at])));b.setAttribute('aria-pressed',at===slot);b.onclick=()=>choose(k);return b}))}
function choose(k){const l=squad[side],at=l.indexOf(k.id);if(at===slot)return;if(at>=0)l[at]=l[slot];l[slot]=k.id;SFX.select();keepSquad();const f=document.activeElement?.parentElement===$('breeds');roster(`${k.n}: ${k.tip}`);if(f)$('breeds').children[KINDS.indexOf(k)].focus({preventScroll:true})}
/* في القائمة تتغير اليرابيع المعروضة فورًا. وأثناء النزال لا يتغير نوع أحد */
const keepSquad=()=>{if(S.phase==='menu')for(const c of S.chars){c.kin=kinAt(c.t,c.id>>1);c.hp=kindOf(c).hp}if(net)net.dirty=true;teamBadge();try{localStorage.setItem('kuthban.squad',JSON.stringify(squad))}catch{}};
const teamBadge=()=>pose($('nameb').firstElementChild,squad[0].slice(0,seats()).map((kin,i)=>({id:i*2,t:0,kin})),.72);
const keepNames=()=>{rename();if(net)net.dirty=true;try{localStorage.setItem('kuthban.names',JSON.stringify(names))}catch{}};
$('nm').oninput=()=>{names[side][slot]=tidy($('nm').value);keepNames();$('nreset').hidden=!names.flat().some(s=>s.trim());$('slots').children[slot].children[1].textContent=names[side][slot].trim()||TEAMS[side].names[slot]};$('nm').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')$('names').close()};
$('nameb').onclick=()=>{wake();side=slot=0;roster();$('names').showModal();$('names').scrollTop=0;$('nok').focus({preventScroll:true})};$('nok').onclick=()=>$('names').close();
$('nmix').onclick=()=>{squad[side]=anyCrew();SFX.select();keepSquad();roster()};
$('nreset').onclick=()=>{names.forEach(l=>l.fill(''));keepNames();roster()};
$('start').onclick=()=>{wake();if(opt.mode==='trip')return openTrip();packing(opt.mode==='duo'?[0,1]:[0],begin)};$('resume').onclick=()=>{wake();if(saved)unpack(saved)};
if(lan){const b=document.createElement('bdi');b.dir='ltr';b.textContent=lan;$('how').replaceChildren('يفتح صديقك ',b,' ويكتب')}
$('host').onclick=()=>{wake();firstPack(()=>netOpen(netCode(),true))};
const digits=s=>s.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/\D/g,'').slice(0,6);
$('code').oninput=()=>{const e=$('code'),v=digits(e.value);if(v!==e.value)e.value=v};
const joinNow=()=>{wake();const c=digits($('code').value);c.length===6?firstPack(()=>netOpen(c,false)):netSay('الكود من 6 أرقام.')};
$('join').onclick=joinNow;$('code').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')joinNow()};
$('cancel').onclick=()=>netLeave();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(net.code);netSay('نُسخ الكود. بانتظار الخصم…')}catch{netSay('تعذّر النسخ، اكتب الكود يدويًا.')}};

/* ---------- الأسلحة ---------- */
const icon=a=>`<svg viewBox="0 0 32 32">${a.i}</svg>`;
$('vault').innerHTML=`<header><p id="vt"></p><small id="vc"></small><button id="vx" aria-label="إغلاق"><svg viewBox="0 0 24 24" style="margin:auto" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>`+`<div class="armory">${SHOWN.map(a=>`<button class="arm" data-a="${a.id}">${icon(a)}<span>${a.n}</span><em></em></button>`).join('')}</div>`;for(const e of document.querySelectorAll('#vault .arm'))e.classList.toggle('doom',!!ARM[e.dataset.a].doom);
const slots=[...document.querySelectorAll('#vault .arm')],owned=()=>SHOWN.filter(a=>S.ammo[S.cur][a.id]>0);
function vault(v=$('vault').hidden){if(v&&(!human()||S.phase!=='aim'||S.charging))return;$('vault').hidden=!v;if(v){for(const k in keys)keys[k]=0;$('vt').textContent=ARM[S.arm].tip;seen='';$('vault').scrollTop=0;slots.find(b=>b.dataset.a===S.arm)?.focus({preventScroll:true})}}
for(const b of slots){b.onclick=()=>{if(pick(b.dataset.a)){vault(false);if(touch||wide)say(ARM[S.arm].tip,3400,true)}};b.onpointerenter=b.onfocus=()=>{const a=ARM[b.dataset.a];$('vt').textContent=a.n+': '+a.tip}}
$('vx').onclick=()=>vault(false);$('cur').onclick=$('open').onclick=()=>vault();
const HOW={charge:'اضغط المسافة أو زر الفأرة مطولًا ثم اترك.',now:'اضغط المسافة أو انقر للاستخدام.',tap:'انقر المكان على الساحة.'};
function hud(){
  if(S.phase==='menu')return;const hp=[0,1].map(t=>alive(t).reduce((s,c)=>s+(c.npc?0:c.hp),0)),aim=goalText(),sec=Math.ceil(Math.max(0,S.time)/60),am=S.ammo[S.cur],live=S.phase==='aim'&&human()&&!S.hold,k=[hp,sec,S.cur,S.wind,S.arm,S.phase,live,Object.values(am),opt.size,$('vault').hidden,Math.ceil(S.rest/60),aim].join();
  if(k===seen)return;seen=k;const full=[0,1].map(t=>S.chars.reduce((s,c)=>s+(c.t===t&&!c.npc?maxHp(c):0),0));
  $('goal').hidden=!aim;$('goal').textContent=aim;['a','b'].forEach((x,t)=>$('t'+x).querySelector('bdi').textContent=!S.goal?TEAMS[t].n:t?{boss:'الضبّ',queen:'أم العقارب'}[S.goal.k]||'المغيرون':'القافلة');
  ['a','b'].forEach((x,t)=>{$('h'+x).textContent=hp[t];$('b'+x).style.width=Math.min(100,hp[t]/full[t]*100)+'%';$('t'+x).classList.toggle('on',S.cur===t&&S.phase!=='over')});
  $('clock').textContent=S.phase==='aim'||S.phase==='ready'?sec:'–';$('clock').classList.toggle('low',sec<=8);const still=!$('vault').hidden&&live&&S.rest>0;$('clock').classList.toggle('still',still);
  $('vc').textContent=!still?'':net||!vsBot()?`المؤقّت متوقف ${Math.ceil(S.rest/60)} ث`:'المؤقّت متوقف';
  $('wl').style.width=clamp(-S.wind/2,0,1)*100+'%';$('wr').style.width=clamp(S.wind/2,0,1)*100+'%';const w=Math.round(S.wind*10);$('wn').textContent=w?`الرياح ${Math.abs(w)} ${w<0?'←':'→'}`:'بلا رياح';
  const A=ARM[S.arm],n=am[S.arm];$('cur').innerHTML=icon(A)+`<span>${A.n}</span><em>${n>50?'':+n}</em>`;$('open').disabled=$('cur').disabled=!live;$('cur').style.opacity=$('open').style.opacity=live?1:.5;
  $('hint').textContent=human()?A.tip+(touch?'':' '+HOW[A.use]):net?'دور الخصم':'دور الحاسوب';
  if(!live)$('vault').hidden=true;
  if(!$('vault').hidden)for(const b of slots){const n=am[b.dataset.a];b.setAttribute('aria-pressed',b.dataset.a===S.arm);const shut=!armed(ARM[b.dataset.a]);b.hidden=n<1;b.classList.toggle('shut',shut);b.lastElementChild.textContent=shut?'بعد '+(RULES.dawn-S.turn):n>50?'':n}
}

/* ---------- الحقيبة: 8 أسلحة تُختار قبل النزال، وخانة تاسعة لسلاح الدمار ---------- */
let packed=false,whoseBag=0;
$('kits').innerHTML=KITS.map((k,i)=>`<button data-k="${i}">${k.n}</button>`).join('');
/* سلاح الدمار أول ما يُعرض لأنه خانة وحده */
const SHOW=[8,...SHELF.filter(g=>g!==8)];
$('tabs').innerHTML=SHOW.map(g=>`<button data-g="${g}">${GROUPS[g]}<b></b></button>`).join('');
$('stock').innerHTML=SHELF.map(g=>`<div class="armory" data-g="${g}">${RACK.filter(a=>a.g===g).map(a=>`<button class="arm" data-a="${a.id}">${icon(a)}<span>${a.n}</span><em>${a.ammo}</em>${a.big?'<i>ثقيل</i>':''}</button>`).join('')}</div>`).join('');for(const e of document.querySelectorAll('#stock .arm'))e.classList.toggle('doom',!!ARM[e.dataset.a].doom);
/* يظهر نوع واحد في كل مرة، والرقم على النوع عدد ما اخترته منه */
let shelf=SHOW[0];
function shelve(g){shelf=g;for(const e of $('stock').children)e.hidden=+e.dataset.g!==g;for(const e of $('tabs').children){const me=+e.dataset.g===g;e.setAttribute('aria-pressed',me);if(me&&$('bag').open)e.scrollIntoView({block:'nearest',inline:'center'})}$('bag').scrollTop=0}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){SFX.select();shelve(+b.dataset.g)}};shelve(shelf);
const racks=[...document.querySelectorAll('#stock .arm')],aboutArm=a=>`${a.n}: ${a.tip}`;
const keepBags=()=>{packed=true;if(net)net.dirty=true;try{localStorage.setItem('kuthban.bags',JSON.stringify(bags))}catch{}};
function bagState(note){
  const all=bags[whoseBag],b=plain(all),wild=all.find(id=>ARM[id].doom),heavy=b.filter(id=>ARM[id].big).length,left=RULES.bag-b.length,tile=id=>`<button data-a="${id}" aria-label="أزل ${ARM[id].n}" title="${ARM[id].n}"${ARM[id].doom?' class="doom"':''}>${icon(ARM[id])}</button>`;
  $('picked').innerHTML=Array.from({length:RULES.bag},(_,i)=>b[i]?tile(b[i]):'<span></span>').join('')+(wild?tile(wild):'<span class="doom" title="خانة سلاح الدمار"></span>');
  for(const e of racks)e.setAttribute('aria-pressed',all.includes(e.dataset.a));
  for(const e of $('tabs').children)e.lastElementChild.textContent=all.filter(id=>ARM[id].g===+e.dataset.g).length||'';
  [...$('kits').children].forEach((e,i)=>e.setAttribute('aria-pressed',!!KITS[i].a&&KITS[i].a.length===b.length&&KITS[i].a.every(id=>b.includes(id))));
  $('bt').textContent=note||(left?`بقيت ${left===1?'خانة واحدة':left===2?'خانتان':left+' خانات'}. ما تتركه فارغًا يُملأ عشوائيًا.`:!wild?'اختر سلاح دمار شامل واحدًا للخانة الحمراء، أو اتركها فيُختار لك عشوائيًا.':`ثقيل ${heavy} من ${RULES.heavy}. المس سلاحًا في الأعلى لتزيله. ومعك دائمًا: ${FREE.map(a=>a.n).join(' و')}.`)}
function swapArm(id){
  const b=bags[whoseBag],i=b.indexOf(id),A=ARM[id];if(i>=0){b.splice(i,1);keepBags();return bagState()}
  if(A.doom&&!fits(b,id))b.splice(b.findIndex(k=>ARM[k].doom),1);
  if(fits(b,id)){b.push(id);SFX.select();keepBags();return bagState(aboutArm(A))}
  SFX.no();bagState(plain(b).length>=RULES.bag?`الحقيبة ممتلئة، أزل سلاحًا أولًا. ${aboutArm(A)}`:`الحد ${RULES.heavy} أسلحة ثقيلة، أزل واحدًا أولًا. ${aboutArm(A)}`)}
/* teams: من يختار بالترتيب. done: ما يحدث بعد آخر حقيبة */
function packing(teams,done){
  const[t,...rest]=teams;whoseBag=t;$('bh').textContent=opt.mode==='duo'?'حقيبة '+TEAMS[t].n:'حقيبتك';
  $('bgo').textContent=rest.length?'التالي':opt.mode==='net'?'تم':'ابدأ النزال';
  $('bgo').onclick=()=>{bags[t]=fill(bags[t]);keepBags();if(rest.length)return packing(rest,done);$('bag').close();done?.()};
  bagState();if(!$('bag').open)$('bag').showModal();$('bag').scrollTop=0;$('bgo').focus({preventScroll:true})}
const firstPack=done=>packed?done():packing([0],done);
$('picked').onclick=$('stock').onclick=e=>{const b=e.target.closest('button');if(b)swapArm(b.dataset.a)};
$('stock').onpointerover=e=>{const b=e.pointerType==='mouse'&&e.target.closest('button');if(b)$('bt').textContent=aboutArm(ARM[b.dataset.a])};
$('kits').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=KITS[b.dataset.k].a;bags[whoseBag]=fill(k&&[...k,...bags[whoseBag].filter(id=>ARM[id].doom)]);SFX.select();keepBags();bagState()};
$('bagb').onclick=()=>{wake();packing([0])};$('bx').onclick=()=>$('bag').close();

/* ---------- نافذة الاستراحة ---------- */
const KEYS=touch?[['المشي والقفز','الأزرار أسفل يسار الشاشة'],['التصويب','اسحب إصبعك قرب يربوعك. لمسة زر التصويب درجة واحدة، والضغط المطوّل أسرع'],['الإطلاق','اضغط زر الإطلاق مطولًا ثم اترك'],['الأسلحة','المس السلاح أسفل الشاشة لتفتح حقيبتك'],['الساحة','اسحب بعيدًا عن يربوعك لتحريك المشهد']]
  :[['المشي','السهمان ← → أو A وD'],['القفز','Enter'],['التصويب','حرّك الفأرة، أو ↑ ↓ درجة درجة'],['الإطلاق','اضغط المسافة أو زر الفأرة مطولًا ثم اترك'],['الأسلحة','Q لفتح الحقيبة، والأرقام 1 إلى 9 لأسلحتها بالترتيب'],['الساحة','عجلة الفأرة للتقريب، والسحب بالزر الأيمن للتحريك']];
$('dk').innerHTML=KEYS.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
const ABOUT=[$('dp').textContent,'لكل محطة هدف مكتوب في أعلى الشاشة. الجروح والأسلحة تنتقل معك إلى المحطة التالية، ومن سقط يعود عند الواحة. بعد كل محطة تختار مكافأة. تُحفظ الرحلة بعد كل دور، فاخرج وأكملها متى شئت.'];
function ask(){if(S.phase==='over')return finale();for(const k in keys)keys[k]=0;S.charging=false;const m=S.phase==='menu';$('dh').textContent=m?'طريقة اللعب':net?'النزال مستمر':'استراحة';$('again').hidden=m||!!net||!!S.goal;$('home').hidden=m;$('home').textContent=net?'غادر النزال':'القائمة';$('dp').textContent=ABOUT[S.goal||m&&opt.mode==='trip'?1:0];if(!$('help').open)$('help').showModal();$('help').scrollTop=0}
$('back').onclick=()=>$('help').close();
$('again').onclick=()=>{say('');begin();$('help').close()};
$('home').onclick=()=>{toMenu();$('help').close()};
$('pause').onclick=()=>{wake();ask()};$('zoom').onclick=()=>{cam.far=!cam.far;cam.pan=null};
const sndIcon=()=>$('snd').setAttribute('d',muted?'M17 9l5 6M22 9l-5 6':'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11');
$('mute').onclick=()=>{wake();setMute(!muted);sndIcon();try{localStorage.setItem('kuthban.mute',muted?'1':'0')}catch{}};
$('turnb').onclick=()=>{upright=!upright;layout();try{localStorage.setItem('kuthban.upright',upright?'1':'0')}catch{}};addEventListener('resize',layout);
document.addEventListener('click',e=>{if(on&&!$('help').open&&$('vault').hidden)e.target.closest?.('button')?.blur()});

/* ---------- شاشة النهاية ---------- */
/* الأسماء يكتبها اللاعبون، ومنهم الخصم، فتوضع نصًا لا HTML */
const node=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids);return e};
const counted=(n,[one,two,few,many])=>n===1?one:n===2?two:n+' '+(n%100>2&&n%100<11?few:many);
const TURNS=['دور واحد','دورين','أدوار','دورًا'],FOES=['خصمًا','خصمين','خصوم','خصمًا'];
/* يرسم يرابيع واقفة على لوحة صغيرة بالرسم نفسه المستخدم في الساحة */
function pose(to,list,k){
  const w=(68+48*(list.length-1))*k,h=52*k,was=cx,f=S.f;to.width=w*2;to.height=h*2;to.style.width=w+'px';cx=to.getContext('2d');cx.scale(2*k,2*k);S.f=20;
  list.forEach((c,i)=>jerboa({id:c.id,t:c.t,kin:c.kin,gold:c.gold,hp:c.out?0:kindOf(c).hp,x:43+48*i,y:39,face:1,ground:true,mv:-99}));cx=was;S.f=f}
function prize(title,pic,big,...lines){
  const tile=node('div','tile'),text=node('div','',node('h3','',title));if(typeof pic==='string')tile.innerHTML=pic;else tile.append(pic);
  if(big)text.append(node('p','big',node('b','',String(big)),' ضرر'));for(const l of lines)if(l)text.append(node('p','',...l));return node('section','prize',tile,text)}
function chart(L,hit){
  const n=L.hp.length,box=document.querySelector('#eg .plot'),full=Math.max(...L.hp.flat(),1),X=i=>100-100*i/(n-1),Y=v=>100-100*v/full;$('eg').hidden=n<2;if(n<2)return;
  document.querySelector('#eg .keys').replaceChildren(...TEAMS.map((T,t)=>node('li','t'+t,T.n)));
  const line=t=>`<polyline class="t${t}" points="${L.hp.map((p,i)=>X(i).toFixed(2)+','+Y(p[t]).toFixed(2)).join(' ')}"/>`,end=L.hp[n-1],near=Math.abs(Y(end[0])-Y(end[1]));
  const area=node('div','area');area.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(0)}${line(1)}</svg>`;
  const at=(e,x,y)=>{if(x!==null)e.style.left=x+'%';if(y!==null)e.style.top=y+'%';return e};
  end.forEach((v,t)=>{area.append(at(node('i','dot t'+t),0,Y(v)));if(t&&near<1)return;const b=at(node('b','val',String(v)),null,Y(v));if(near<18&&near>=1)b.classList.add(v>end[1-t]?'over':'under');area.append(b)});
  area.append(at(node('span','tick',String(full)),null,0),at(node('span','tick','0'),null,100));
  const first=node('span','from','البداية'),last=node('span','to','النهاية'),hi=hit?hit.turn-L.from:-1;area.append(first,last);
  if(hi>0&&hi<n){const m=at(node('span','mark'),X(hi),null);m.innerHTML=icon(ARM[hit.arm]);area.append(m);first.hidden=X(hi)>76;last.hidden=X(hi)<24}
  const cross=node('i','cross'),tip=node('div','tip');cross.hidden=tip.hidden=true;area.append(cross,tip);
  const cols=node('div','cols',...L.hp.map((_,i)=>{const c=node('i','');c.style.flexGrow=i&&i<n-1?2:1;c.onpointerenter=c.onpointerdown=()=>read(i);return c}));area.append(cols);
  let now=-1;const read=i=>{now=i;const x=X(i),p=L.hp[i];cross.hidden=tip.hidden=i<0;if(i<0)return;at(cross,x,null);at(tip,x,null);tip.style.transform=`translateX(${-x}%)`;
    tip.replaceChildren(node('span','',i+L.from?'بعد الدور '+(i+L.from):'البداية'),...TEAMS.map((T,t)=>node('span','t'+t,node('b','',String(p[t])),' '+T.n)));if(i===hi)tip.append(node('span','','أفضل ضربة'))};
  area.onpointerleave=box.onblur=()=>read(-1);box.onkeydown=e=>{const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(!d)return;e.preventDefault();read(now<0?(d>0?0:n-1):clamp(now+d,0,n-1))};
  box.setAttribute('aria-label',`صحة الفريقين بعد كل دور. في النهاية: ${TEAMS.map((T,t)=>T.n+' '+end[t]).join('، ')}. استخدم السهمين للتنقل بين الأدوار.`);box.replaceChildren(area)}
function finale(){
  if(S.goal)return trip?road():toMenu();
  if($('end').open)return;for(const k in keys)keys[k]=0;S.charging=false;if($('help').open)$('help').close();
  const{t,w,mine}=S.win,L=S.log,hit=L.hit&&S.chars[L.hit.by]&&L.hit,rank=[...S.chars].sort((a,b)=>L.d[b.id]-L.d[a.id]||L.k[b.id]-L.k[a.id]),best=rank[0],most=Math.max(1,L.d[best.id]),name=c=>node('bdi','',c.n);
  $('eb').dataset.t=t;$('eh').textContent=w;$('ep').textContent=`${E.n}، بعد ${counted(S.turn,TURNS)}`;$('er').firstElementChild.textContent='ضرر كل يربوع لخصومه'+(L.from?` منذ الدور ${L.from}`:'');
  const stay=alive(t);$('ec').hidden=t<0||!stay.length;if(!$('ec').hidden)pose($('ec'),stay,1.5);
  const face=node('canvas','');pose(face,[best],1.4);
  $('ea').replaceChildren(
    hit?prize('أفضل ضربة',icon(ARM[hit.arm]),hit.d,[name(S.chars[hit.by]),' بسلاح ',node('b','',ARM[hit.arm].n)],[`في الدور ${hit.turn}`+(hit.k?`، وأسقطت ${counted(hit.k,FOES)}`:'')]):prize('أفضل ضربة',icon(ARM.bolt),0,['لم تصب أي ضربة خصمًا.']),
    L.d[best.id]?prize('أكثر يربوع أذى',face,L.d[best.id],[name(best),best.kin?` ال${kindOf(best).n}`:'',' من الفريق ',TEAMS[best.t].n],L.k[best.id]&&[`أسقط ${counted(L.k[best.id],FOES)}`]):prize('أكثر يربوع أذى',face,0,['لم يؤذِ أحد خصمه.']));
  chart(L,hit);
  document.querySelector('#er .ranks').replaceChildren(...[0,1].map(q=>{const tb=node('table','t'+q);tb.createCaption().append(TEAMS[q].n+(q===mine?' (فريقك)':''));
    for(const c of rank.filter(c=>c.t===q)){const d=L.d[c.id],bar=node('i','');bar.style.width=`calc((100% - 38px)*${(d/most).toFixed(3)})`;const th=node('th','',name(c));if(L.k[c.id])th.append(node('small','',`أسقط ${counted(L.k[c.id],FOES)}`));th.scope='row';
      tb.append(node('tr','',th,node('td','',node('span','',bar,node('b','',String(d))))))}return tb}));
  $('leave').textContent=net?'غادر النزال':'القائمة';$('en').textContent='';$('end').showModal();$('end').scrollTop=0}
$('more').onclick=()=>{if(net?.gone)return $('en').textContent='غادر الخصم. ارجع إلى القائمة لبدء نزال آخر.';say('');net?netStart():begin()};
$('leave').onclick=()=>toMenu();$('end').addEventListener('close',()=>{if(S.phase==='over')toMenu()});

/* ---------- لوحة المفاتيح والأزرار ---------- */
const held={},act=(k,v)=>{if(k==='fire')v?press():release();else if(k==='jump'){if(v&&(S.phase==='aim'||S.phase==='retreat')&&!S.charging&&!me().dig)jump(me())}else if(v){keys[k]=1;held[k]=performance.now()}else{const at=held[k],l=70-(performance.now()-at);l>0?setTimeout(()=>{if(held[k]===at)keys[k]=0},l):keys[k]=0}};
const MAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Enter:'jump',Space:'fire'};
addEventListener('keydown',e=>{
  if($('help').open||$('end').open||$('trek').open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input'))return;if(e.code==='KeyM')return $('mute').click();if(!on)return;
  if(!$('vault').hidden){if(e.code==='Escape'||e.code==='KeyQ'){e.preventDefault();vault(false)}return}
  if(e.code==='KeyQ'){e.preventDefault();wake();return vault(true)}
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();return ask()}if(e.code==='KeyZ')return $('zoom').click();
  const k=MAP[e.code];if(k){e.preventDefault();if(!e.repeat&&human()&&me()){wake();act(k,true)}}else if(/^(Digit|Numpad)[1-9]$/.test(e.code))pick(owned()[e.code.at(-1)-1]?.id)});
addEventListener('keyup',e=>{const k=MAP[e.code];if(!k||!on||$('help').open||$('end').open||!$('vault').hidden)return;e.preventDefault();if(k!=='jump'&&(human()||k!=='fire'))act(k,false)});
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
  try{const o=JSON.parse(localStorage.getItem('kuthban.opt')||'{}');if(['trip','cpu','duo','net'].includes(o.mode))opt.mode=o.mode;opt.level=num(o.level,0,2,1)|0;opt.size=num(o.size,2,4,3)|0;opt.env=num(o.env,-1,ENVS.length-1,-1)|0;saved=JSON.parse(localStorage.getItem('kuthban.save')||'null');const nm=JSON.parse(localStorage.getItem('kuthban.names')||'[]');names.forEach((l,t)=>l.forEach((_,i)=>l[i]=tidy(nm?.[t]?.[i])));const sq=JSON.parse(localStorage.getItem('kuthban.squad')||'null');if(Array.isArray(sq))squad.forEach((_,t)=>squad[t]=crew(sq[t]));muted=localStorage.getItem('kuthban.mute')==='1';upright=localStorage.getItem('kuthban.upright')==='1';const bg=JSON.parse(localStorage.getItem('kuthban.bags')||'null');if(Array.isArray(bg)){packed=true;bags.forEach((_,t)=>bags[t]=fill(bg[t]))}$('code').value=digits(localStorage.getItem('kuthban.code')||'');readTrip(JSON.parse(localStorage.getItem('kuthban.trip')||'null'))}catch{}
  sndIcon();layout();let live=false;if(d?.seed){try{unpack(d);live=true}catch{}}if(!live){fresh();toMenu()}
  requestAnimationFrame(t=>{prev=t;frame(t)})}
const hot=window.claude?.hot;hot?.snapshot?.(()=>net||S.phase==='menu'||S.phase==='over'?{}:(S.goal?trip?.save:saved)??{});
hot?.ready?hot.ready(boot):boot(hot?.data);
