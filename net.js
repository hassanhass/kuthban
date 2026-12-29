/* كثبان بجوالين: غرفة باسم الكود، من الرابط العام عبر link.js، أو على claude.ai، أو عبر play.py على الواي فاي (عندها يكون LAN عنوان الجهاز المشغّل). صاحب الدور يحاكي اللعب وينشر حالته، والخصم يعرضها.
   تغييرات الأرض قائمة مرقّمة: كل طرف يعلن كم وصله منها، فيُعاد إرسال الناقص تلقائيًا. */
const PH=['menu','ready','aim','retreat','settle','over'],PK=['water','sack','mine','hour'];
/* رقم النسخة يتغير كلما تغيرت الأسلحة أو شكل الرسالة، فلا يلتقي جهازان بنسختين مختلفتين */
const NETV=6,FLAGS=[['dead',1],['ground',2],['ice',4],['sh',8],['knock',16],['root',64],['diz',128],['hex',256],['th',512],['wing',1024],['chute',2048],['wet',4096]];
const few=n=>n>50?'z':Math.min(34,n|0).toString(36),many=s=>s==='z'?99:parseInt(s,36)||0;
const num=(v,a,b,d=0)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,a,b):d;
const netSay=s=>{$('netmsg').textContent=s};
const lan=typeof LAN==='undefined'?null:LAN;
let roomNs=null,netTry=0;
async function roomApi(){if(roomNs)return roomNs;if(!window.claude?.use)return typeof LINK==='undefined'?null:LINK;roomNs=await Promise.race([window.claude.use('room').catch(()=>null),new Promise(r=>setTimeout(()=>r(null),15000))]);return roomNs}
async function netOpen(code,host){
  if(net)netLeave();const mine=++netTry;netSay('جارٍ الاتصال…');
  const api=await roomApi();if(mine!==netTry)return;
  const p2p=!window.claude?.use;if(!api)return netSay('لم ينجح الاتصال. افتح رابط اللعبة على claude.ai بحساب مسجّل الدخول.');
  let r;try{r=await(p2p?api.join('g'+code,host):api.join('g'+code))}catch(e){if(mine!==netTry)return;if(p2p&&e?.code==='taken')return netOpen(netCode(),true);
    if(p2p)return netSay(e?.code==='no_route'?'وُجد النزال لكن الجوالين لم يتصلا. اتصلا بالواي فاي نفسه ثم حاولا مجددًا.':e?.code==='old'?'هذا المتصفح لا يدعم اللعب بكود. جرّب متصفحًا أحدث.':'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مجددًا.');return netSay(e?.code==='limit_reached'?'الغرف ممتلئة الآن، حاول بعد قليل.':lan?'تعذّر الاتصال. تأكد أن الجوال على الواي فاي نفسه وأن اللعبة ما زالت تعمل على الجهاز.':'تعذّر فتح الغرفة. تأكد أن اللعبة مشتركة معك وأنك مسجّل الدخول.')}
  if(mine!==netTry)return r.leave();
  net={code,r,t:host?0:null,gen:0,rev:0,ack:0,peer:null,cn:0,s:null,nm:[],bg:null,kd:null,n:0,ok:true,dirty:true,gone:0,at:Date.now()};
  try{localStorage.setItem('kuthban.code',code)}catch{}
  if(host){netSay(p2p&&location.protocol==='https:'?`يفتح صديقك \u2066${(location.host+location.pathname).replace(/\/(index\.html)?$/,'')}\u2069 ويكتب الكود. اترك هذه الصفحة مفتوحة.`:'بانتظار صديقك. اترك هذه الصفحة مفتوحة.');$('shown').textContent=code}else netSay('دخلت الغرفة، بانتظار صاحب الكود…');
  menuState();r.onPeers(c=>net?.r===r&&netPeers(c.peers),()=>{if(net?.r===r){toMenu();netSay('انقطع الاتصال بالغرفة.')}});netSend();
}
function netLeave(){const r=net?.r;net=null;netTry++;S.hold=false;netSay('');r?.leave().catch(()=>{});menuState()}
const netCode=()=>String(100000+Math.random()*9e5|0);
function netPeers(peers){
  const list=peers.filter(p=>!p.sameTab&&p.presence?.g?.v===NETV);if(!list.length&&!net.peer&&peers.some(p=>!p.sameTab&&p.presence?.g?.v))netSay('نسخة اللعبة على أحد الجهازين قديمة. حدّثا الصفحة ثم حاولا مجددًا.');let p=list.find(p=>p.peer===net.peer);
  if(!p){
    if(net.t===null){const on=list.filter(p=>p.presence.g.t===0||p.presence.g.t===1);if(on.length>1){toMenu();return netSay('هذا النزال ممتلئ.')}p=on[0]}
    else p=list.find(p=>p.presence.g.t===null||p.presence.g.t===1-net.t);
    if(!p){if(net.peer&&!net.gone)net.gone=Date.now();return}
    net.peer=p.peer;net.ack=0;net.dirty=true;if(net.t===null){net.t=1-p.presence.g.t;netSend()}
  }
  net.gone=0;if(S.hold&&S.phase!=='menu'){S.hold=false;say('عاد الخصم. '+whose(),1800)}
  netGet(p.presence.g);
}
function netStart(){net.gen++;if(S.phase!=='menu')S.cur=1-net.t;const t=net.t;fresh();S.cur=1-t;net.ack=0;net.cn=0;net.ok=true;show(true);turn()}
function netGet(g){
  if(Array.isArray(g.nm)){const nm=g.nm.slice(0,4).map(tidy);if(nm.join('|')!==net.nm.join('|')){net.nm=nm;rename()}}
  if(Array.isArray(g.kd))net.kd=crew(g.kd.map(k=>KINDS[k]?.id));
  if(Array.isArray(g.bg))net.bg=sane(g.bg.map(k=>ARMS[k]?.id));
  if(net.t===0&&net.gen===0&&S.phase==='menu'){if(num(g.gen,0,1e6)===0)return netStart()}
  const gen=num(g.gen,0,1e6),sd=num(g.sd,0,1e9);
  if(gen>net.gen||(gen===net.gen&&gen>0&&sd!==S.seed&&g.t<net.t)){
    if(!g.s||!Array.isArray(g.s.ch))return;
    net.gen=gen;net.rev=-1;net.ack=0;opt.size=num(g.z,2,4,3)|0;
    Object.assign(S,{shots:[],parts:[],picks:[],cairns:[],carves:[],wl:760,charging:false,log:blank(),turn:-1,ai:null,phase:'ready',last:[0,0]});build(sd,num(g.ev,0,ENVS.length-1)|0);
    S.chars=g.s.ch.slice(0,8).map((c,i)=>born(i,c[6]?1:0,num(c[0],-200,W+200),num(c[1],-900,H+200),c[2]<0?-1:1,KINDS[(num(c[8],0,KINDS.length)|0)-1]?.id));
    if($('help').open)$('help').close();show(true);
  }
  if(gen!==net.gen||!gen){if(net.ack){net.ack=0;net.dirty=true}return}
  const a=num(g.a,0,1e6)|0;if(a!==net.ack){net.ack=a;if(a<S.carves.length)net.dirty=true}
  if(Array.isArray(g.c)){const from=num(g.c[0],0,1e6),had=S.carves.length,fresh=g.c.length-1+from-had;
    for(let i=1;i<g.c.length;i++){if(from+i-1!==S.carves.length||!Array.isArray(g.c[i]))continue;const e=g.c[i].slice(0,6).map(v=>num(v,-3000,3000));S.carves.push(e);cut(e,fresh<16)}
    if(S.carves.length!==had)net.dirty=true}
  if(g.s&&num(g.r,0,1e9)>net.rev){net.rev=g.r;net.s=g.s;net.cn=num(g.cn,0,1e6);netState(g.s)}
  net.ok=S.carves.length>=net.cn;
}
/* السجل يسافر مع الحالة، فيكمله كل طرف في دوره. صحة الفريقين رقمان لكل فريق بالأساس 36 */
const logOut=L=>[L.d.slice(0,S.chars.length),L.k.slice(0,S.chars.length),L.hit?[L.hit.by,ARM[L.hit.arm].k,L.hit.d,L.hit.k,L.hit.turn]:0,L.hp.slice(0,99).map(p=>p.map(v=>Math.min(1295,v).toString(36).padStart(2,'0')).join('')).join('')];
function logIn(v){const L=blank();if(!Array.isArray(v))return L;const list=(a,m)=>L.d.map((_,i)=>num(a?.[i],0,m)|0);L.d=list(v[0],9999);L.k=list(v[1],8);
  const h=v[2];if(Array.isArray(h))L.hit={by:num(h[0],0,S.chars.length-1)|0,arm:ARMS[num(h[1],0,ARMS.length-1)|0].id,d:num(h[2],0,9999)|0,k:num(h[3],0,8)|0,turn:num(h[4],0,9999)|0};
  const s=String(v[3]).slice(0,396),n=i=>parseInt(s.slice(i,i+2),36)||0;for(let i=0;i+4<=s.length;i+=4)L.hp.push([n(i),n(i+2)]);return L}
function netShot(){
  const i=Math.round;return{p:PH.indexOf(S.phase),t:S.t|0,ti:S.time|0,ac:S.act,cu:S.cur,tn:S.turn,w:S.wind,l:i(S.wl),ar:ARM[S.arm].k,cg:S.charging?1:0,pw:i((S.p||0)*100),lg:logOut(S.log),la:S.last.map(v=>+v.toFixed(2)),ix:S.idx,
   am:S.ammo.map(m=>ARMS.map(a=>few(m[a.id])).join('')),
   ch:S.chars.map(c=>[i(c.x*10)/10,Math.floor(c.y*10)/10,c.face,i(c.el*100),c.hp,FLAGS.reduce((n,[k,b])=>c[k]?n|b:n,S.f-c.mv<5?32:0),c.t,(c.psn|0)+10*((c.pb??-1)+1)+100*((c.flu|0)+1),KINDS.findIndex(k=>k.id===c.kin)+1]),
   sh:S.shots.filter(q=>!(q.wait>0)).slice(0,34).map(q=>[ARM[q.id].k,i(q.x),i(q.y),i(q.vx*10),i(q.vy*10),q.age]),
   pk:S.picks.slice(0,12).map(p=>[i(p.x),i(p.y),Math.max(0,PK.indexOf(p.k)),p.on?1:0,p.due|0,(p.by??-1)+1])}}
function netState(s){
  const was=S.phase,tn=S.turn,cur=S.cur;
  S.phase=PH[num(s.p,1,5,1)|0];S.t=num(s.t,0,9999);S.time=num(s.ti,0,9999);S.act=s.ac===null?null:num(s.ac,0,7)|0;S.cur=s.cu===1?1:0;S.turn=num(s.tn,0,9999)|0;S.wind=num(s.w,-3,3);S.wl=num(s.l,-500,900,760);S.arm=ARMS[num(s.ar,0,ARMS.length-1)|0].id;S.charging=!!s.cg;S.p=num(s.pw,0,100)/100;S.log=logIn(s.lg);
  if(Array.isArray(s.la))S.last=s.la.slice(0,2).map(v=>num(v,0,1));if(Array.isArray(s.ix))S.idx=s.ix.slice(0,2).map(v=>num(v,-1,7)|0);
  if(Array.isArray(s.am))S.ammo=s.am.slice(0,2).map(m=>Object.fromEntries(ARMS.map((a,i)=>[a.id,many(String(m)[i]||'0')])));
  if(Array.isArray(s.ch))s.ch.slice(0,S.chars.length).forEach((v,i)=>{const c=S.chars[i],f=v[5]|0,hp=num(v[4],0,999)|0;c.tx=num(v[0],-300,W+300);c.ty=num(v[1],-2000,H+400);c.face=v[2]<0?-1:1;c.el=num(v[3],-160,160)/100;
    if(tn>=0&&hp<c.hp&&!(f&1&&c.ty>S.wl))ouch(c,c.hp-hp);else if(tn>=0&&hp>c.hp)gain(c,hp-c.hp);c.hp=hp;for(const[k,b]of FLAGS)if(k!=='dead')c[k]=f&b?1:0;c.walk=!!(f&32);{const n=num(v[7],0,999,100)|0;c.psn=n%10;c.pb=(n/10|0)%10-1;c.flu=(n/100|0)-1}if(c.wing)c.dig=9;else if(c.dig)c.dig=0;
    if(f&1&&!c.dead){c.dead=true;if(tn>=0){if(c.ty>S.wl){puff(c.tx,S.wl,26,E.liq[1],4.5);SFX.splash(E.shape==='cone',pan(c.tx));say('سقط '+c.n+' '+E.fall,1500)}else{c.y=c.ty;c.x=c.tx;gone(c)}}}
    if(tn<0){c.x=c.tx;c.y=c.ty}});
  const old=S.shots;S.shots=Array.isArray(s.sh)?s.sh.slice(0,40).map(v=>{const A=ALL[num(v[0],0,ALL.length-1)|0],vx=num(v[3],-400,400)/10,vy=num(v[4],-400,400)/10,q=make(A.id,num(v[1],-900,W+900),num(v[2],-3000,H+300),vx,vy);q.age=num(v[5],0,9999)|0;q.hit=[];q.ttl=200;if(q.age<(q.id==='photon'?6:45)&&!A.kid&&!/2$/.test(A.id)&&!old.some(o=>o.id===q.id&&(q.id!=='photon'||o.age<6)))SFX.launch(A.like||q.id);return q}):[];
  S.picks=Array.isArray(s.pk)?s.pk.slice(0,12).map(v=>({x:num(v[0],0,W),y:num(v[1],-900,H),k:PK[num(v[2],0,3)|0],on:v[3]?1:0,arm:0,due:num(v[4],0,9999)|0,by:(num(v[5],0,8)|0)-1})):[];
  if(S.phase==='over'){if(was!=='over'){const a=alive(0).length,b=alive(1).length;over(a?b?-1:0:b?1:-1)}return}
  if(S.turn!==tn||S.cur!==cur){for(const k in keys)keys[k]=0;cam.pan=null;S.ai=null;S.rest=REST;S.tilt=0;SFX.turn();say((cue?'أدر الجوال أفقيًا. ':'')+whose(),cue?2800:1900);cue=false}
  if(S.cur===net.t){for(const c of S.chars){c.x=c.tx??c.x;c.y=c.ty??c.y;c.vx=c.vy=c.jam=c.dig=c.wing=0;c.mv=-99}S.shots=[];S.charging=false;S.calm=S.long=0;for(const p of S.picks)if(p.k==='mine')p.arm=60}
}
function netPuppet(){
  for(const c of S.chars){if(c.shk)c.shk--;if(c.dead||c.tx===undefined)continue;const a=c.tx-c.x,b=c.ty-c.y,k=Math.hypot(a,b)>170?1:.3;c.x+=a*k;c.y+=b*k;if(c.walk){c.mv=S.f;if(S.f%11===0)SFX.walk()}}
  for(const q of S.shots){q.age++;q.x+=q.vx*.9;q.y+=(q.vy+(q.id==='dragon'?Math.cos(q.age/9)*3.2:0))*.9;fly(q)}
  for(const c of S.cairns)if(!solid(c.x,c.y+1)&&c.y<H+50)c.y+=2.5;
  if(S.phase==='aim'&&S.charging&&S.f%5===0)SFX.charge(S.p);
}
function netSend(){
  const g={v:NETV,nm:names[0],kd:squad[0].map(id=>KINDS.findIndex(k=>k.id===id)),bg:bags[0].map(id=>ARM[id].k),t:net.t,gen:net.gen,sd:S.seed,ev:S.env,z:opt.size,r:Math.max(0,net.rev),a:net.gen?S.carves.length:0,cn:net.cn,s:net.gen?net.s:null,c:[Math.min(net.ack,S.carves.length)]};
  let room=3500-JSON.stringify(g).length;for(let i=g.c[0];net.gen&&i<S.carves.length;i++){room-=JSON.stringify(S.carves[i]).length+1;if(room<0)break;g.c.push(S.carves[i])}
  net.dirty=false;net.r.presence({g}).catch(()=>{});
}
function netTick(){
  if(net.gone&&Date.now()-net.gone>2500&&!S.hold&&S.phase!=='menu'&&S.phase!=='over'){S.hold=true;for(const k in keys)keys[k]=0;S.charging=false;say('انقطع الخصم. ننتظر عودته بالكود '+net.code,9e5)}
  if(net.t===null&&Date.now()-net.at>12000){toMenu();return netSay('لا يوجد نزال بهذا الكود الآن. تأكد من الأرقام وأن صفحة خصمك مفتوحة.')}
  /* نهاية الدور تُرسل في إطارها نفسه، قبل أن يصير هذا الجوال عارضًا */
  if(++net.n%3&&!net.fin)return;
  if(net.gen&&(net.fin||(auth()&&S.phase!=='menu'))){net.fin=false;net.rev++;net.s=netShot();net.cn=S.carves.length;netSend()}else if(net.dirty)netSend();
}
