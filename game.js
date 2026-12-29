/* كثبان: الساحة والفيزياء والأدوار والرسم */
const $=id=>document.getElementById(id),cv=$('cv');let cx=cv.getContext('2d');
let lastZap=0;/* لا يومض البرق الشاشة أكثر من مرة في الثانية تقريبًا */
const R=10,calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const TEAMS=[{n:'النيلي',c:'#3f3cb4',names:['وثّاب','سهيل','نسمة','غيمة']},{n:'القرمزي',c:'#cf1f47',names:['شهاب','عجاج','جمرة','لفحة']}];
const opt={mode:'cpu',level:1,size:3,env:-1};
const touch=matchMedia('(any-pointer:coarse)').matches;
const S={phase:'menu',f:0,env:0,seed:0,chars:[],shots:[],parts:[],picks:[],cairns:[],decor:[],carves:[],ammo:[{},{}],idx:[-1,-1],last:[0,0],wind:0,wl:760,turn:0,cur:0,time:0,rest:0,tilt:0,p:0,room:0,calm:0,long:0,goal:null,arm:'bolt'};
let E=ENVS[0],GR=.2,net=null,saved=null;
/* dry: يجرّب الحاسوب خياراته على نسخة خفية، فلا رسم ولا صوت ولا حفظ (انظر dream في brain.js) */
let dry=false,scar=false;
const keys={left:0,right:0,up:0,down:0};
const mask=new Uint8Array(W*H),land=document.createElement('canvas');land.width=W;land.height=H;const lx=land.getContext('2d',{willReadFrequently:false});
const solid=(x,y)=>{x|=0;y|=0;return x>=0&&x<W&&y>=0&&y<H&&mask[y*W+x]===1};
const EDGE=16;
const RING=[...Array(14)].map((_,i)=>[Math.cos(i/14*TAU)*R,Math.sin(i/14*TAU)*R]);
const hits=(x,y)=>{for(const p of RING)if(solid(x+p[0],y+p[1]))return true;return solid(x,y)};
const near=(x,y,r)=>{for(let i=0;i<10;i++)if(solid(x+Math.cos(i*.628)*r,y+Math.sin(i*.628)*r))return true;return solid(x,y)};
const normal=(x,y,r)=>{let a=0,b=0;for(let j=-r;j<=r;j+=2)for(let i=-r;i<=r;i+=2)if(i*i+j*j<=r*r&&solid(x+i,y+j)){a-=i;b-=j}const l=Math.hypot(a,b);return l?[a/l,b/l]:[0,-1]};
const me=()=>S.chars.find(c=>c.id===S.act),alive=t=>S.chars.filter(c=>!c.dead&&(t===undefined||c.t===t));
const auth=()=>!net||(net.t===S.cur&&!S.hold&&net.ok);
const human=()=>net?net.t===S.cur&&!S.hold:!(vsBot()&&S.cur===1);
/* الحاسوب هو الخصم في النزال المفرد وفي الرحلة */
const vsBot=()=>opt.mode==='cpu'||opt.mode==='trip',maxHp=c=>c.max||kindOf(c).hp;
/* من أصابه الدوار يتأرجح تصويبه في دوره */
const sway=c=>c.diz&&c.id===S.act&&(S.phase==='aim'||S.phase==='ready')?Math.sin(S.f/19)*.17+Math.sin(S.f/31)*.08:0;
const dirOf=c=>{const e=c.el+sway(c);return[c.face*Math.cos(e),-Math.sin(e)]};
const pan=x=>clamp((x-cam.x)*cam.z/(vw/2),-1,1);
/* أول سطح فوقه فراغ يكفي للوقوف */
const surf=x=>{let a=60;for(let y=0;y<H;y++){if(solid(x,y)){if(a>=50&&y>2)return y;a=0}else a++}return H};
const skyY=x=>{if(!solid(x,1))return -40;let y=1;while(y<H&&solid(x,y))y++;return y+8};

/* ---------- الأرض ---------- */
function build(seed,env){
  S.seed=seed;S.env=env;E=ENVS[env];GR=E.g;const r=seeded(seed),f=[r(),r(),r(),r()].map(v=>v*TAU),city=E.shape==='city';
  lx.globalCompositeOperation='source-over';lx.clearRect(0,0,W,H);lx.fillStyle='#000';SHAPES[E.shape](lx,r,f);lx.globalCompositeOperation='source-over';
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),bands=E.bands.map(hex),e1=hex(E.edge[0]),e2=hex(E.edge[1]),im=lx.getImageData(0,0,W,H),d=im.data;
  for(let x=0;x<W;x++){let dep=0;const wv=city?0:18*Math.sin(x/140+f[3])+7*Math.sin(x/43);
    for(let y=0;y<H;y++){const i=y*W+x,o=i*4;if(d[o+3]<128){mask[i]=0;d[o+3]=0;dep=0;continue}
      mask[i]=1;dep++;const row=y/15|0,g=(r()-.5)*11;let c=bands[city?(row*7+((x+row%2*17)/34|0)*3)%6:Math.floor((y+wv+60)/31)%6],k=1-clamp((y-430)/900,0,.42);
      if(dep<5){c=e1;k=1}else if(dep<13){c=e2;k=1}else if(city&&(y%15<2||(x+row%2*17)%34<2))k*=.78;
      if(y>=RULES.bed)k*=y<RULES.bed+3?.35:.58+((x*7+y*13)%97<9?.12:0);
      d[o]=c[0]*k+g;d[o+1]=c[1]*k*.98+g;d[o+2]=c[2]*Math.min(1.02,k*1.04)+g;d[o+3]=255}}
  lx.putImageData(im,0,0);
  S.decor=[];for(let k=0;k<16&&S.decor.length<8;k++){const x=110+r()*(W-220)|0,y=surf(x);if(y<S.wl-40&&Math.abs(surf(x+12)-y)<11&&S.decor.every(p=>Math.abs(p.x-x)>75))S.decor.push({x,y,s:.75+r()*.5,l:(r()-.5)*.5,k:r()})}
  ambience(env);
}
/* كل تغيير في الأرض سطر واحد [x,y,r,نوع,x2,y2]، ويُعاد تطبيقه عند الحفظ وعند اللعب أونلاين */
/* أنواع لا تحفر: صورة وصوت فقط */
const AIRY=[6,10,13,14,16];
function carve(...e){e=e.map(Math.round);if(!dry){S.carves.push(e);return cut(e,true)}if(AIRY.includes(e[3]))return;if(!scar){scar=true;spare.set(mask)}dig(e)}
const spare=new Uint8Array(W*H),heal=()=>{if(scar){mask.set(spare);scar=false}};
const span=(x,y,r,v)=>{for(let j=Math.max(0,Math.ceil(y-r));j<=Math.min(v?H-1:RULES.bed-1,y+r);j++){const w=Math.sqrt(Math.max(0,r*r-(j-y)**2)),a=Math.max(0,Math.ceil(x-w)),b=Math.min(W-1,Math.floor(x+w));if(b>=a)mask.fill(v,j*W+a,j*W+b+1)}};
function dig([x,y,r,k=0,x2=0,y2=0]){
  if(AIRY.includes(k))return;if(k!==3&&k!==5&&k!==8&&k!==15)return span(x,y,r,k===4?1:0);
  const n=Math.ceil(Math.hypot(x2-x,y2-y)/(r*.5))||1;for(let i=0;i<=n;i++)span(x+(x2-x)*i/n,y+(y2-y)*i/n,r,k===15?1:0)}
function cut(e,fx){
  const[x,y,r,k=0,x2=0,y2=0]=e;
  if(AIRY.includes(k)){if(fx)fxAt(e);return}
  dig(e);lx.save();lx.beginPath();lx.rect(0,0,W,k===4||k===15?H:RULES.bed);lx.clip();
  if(k===4){lx.globalCompositeOperation='destination-over';lx.fillStyle=E.edge[1];lx.beginPath();lx.arc(x,y,r,0,TAU);lx.fill()}
  else if(k===15){lx.globalCompositeOperation='destination-over';lx.lineCap='round';for(const[w,c]of[[r*2-5,E.bands[2]],[r*2,E.edge[1]]]){lx.lineWidth=Math.max(2,w);lx.strokeStyle=c;lx.beginPath();lx.moveTo(x,y);lx.lineTo(x2,y2);lx.stroke()}}
  else if(k===3||k===5||k===8){lx.globalCompositeOperation='destination-out';lx.lineCap='round';lx.lineWidth=r*2;lx.strokeStyle='#000';lx.beginPath();lx.moveTo(x,y);lx.lineTo(x2,y2);lx.stroke()}
  else{lx.globalCompositeOperation='source-atop';lx.strokeStyle='#2a0c2080';lx.lineWidth=Math.min(16,7+r/12);lx.beginPath();lx.arc(x,y,r+1,0,TAU);lx.stroke();lx.globalCompositeOperation='destination-out';lx.beginPath();lx.arc(x,y,r,0,TAU);lx.fill()}
  lx.restore();
  S.decor=S.decor.filter(p=>solid(p.x,p.y+7)||(fx&&puff(p.x,p.y-30,12,E.edge[1],3),false));
  if(fx)fxAt(e);
}
function shake(v){if(!dry)S.shake=calmMotion?0:Math.max(S.shake||0,v)}
function fxAt([x,y,r,k=0,x2,y2]){
  const p=pan(x);if(k===17)return atom(x,y,r);
  if(k===1){puff(x,y,4,E.bands[0],2.5);SFX.dig();return}
  if(k===3){S.parts.push({k:'line',x,y,x2,y2,vx:0,vy:0,l:32,m:32,r:r*1.5,c:'#fff3b8'});SFX.beam();shake(6);return}
  if(k===4){puff(x,y+20,22,E.edge[1],3);SFX.build(p);return}
  if(k===15){for(let i=0;i<=4;i++)puff(x+(x2-x)*i/4,y+(y2-y)*i/4,6,E.edge[1],3);SFX.build(p);return}
  if(k===14)return ripple(x,y,r,x2);if(k===16)return signal([x,y,r,k,x2,y2]);
  if(k===5){S.parts.push({k:'line',x,y:y-150,x2:x,y2:S.wl,vx:0,vy:0,l:42,m:42,r:r*1.3,c:E.liq[1]});for(let i=0;i<3;i++)puff(x+(i-1)*20,y-90,16,E.liq[1],5);SFX.geyser(p);shake(8);return}
  if(k===6){S.parts.push({k:'wave',x,y,vx:0,vy:0,l:34,m:34,r});if(r>600){SFX.quake();shake(22)}else{SFX.roar();shake(7)}return}
  if(k===8){puff(x2,y2,3,E.bands[1],3);puff(x,y,3,E.edge[1],3);spark(x2,y2,4,'#ffb02e',5);SFX.grind(p);shake(4);return}
  if(k===10){S.parts.push(r===5?{k:'line',x,y,x2,y2,vx:0,vy:0,l:46,m:46,r:9,c:'#ff4fa8'}:{k:'arc',x,y,x2,y2,vx:0,vy:0,l:16,m:16,j:[...Array(7)].map(()=>rnd(16,-16))});spark(x2,y2,8,r===5?'#ff7fd0':'#8ff0ff',6);S.parts.push(glow(x2,y2,60,r===5?'#ff4fa8':'#6a8bff',16));r===5?SFX.laser(p):SFX.arc(p);shake(4);return}
  if(k===11){S.parts.push({k:'shock',x,y,vx:0,vy:0,l:20,m:20,r:r*2.4,c:'#c77fff',inw:1});SFX.gulp(p,r/90);shake(3);return}
  if(k===13){for(let i=0;i<9;i++)S.parts.push({k:'streak',x:x+rnd(24,-24),y:y+rnd(20,-30),vx:0,vy:x2?rnd(15,9):-rnd(9,4),l:rnd(34,20)|0,m:34,c:x2?'#6a8bff':'#c77fff'});S.parts.push({k:'shock',x,y,vx:0,vy:0,l:24,m:24,r:70,c:'#c77fff',inw:x2?1:0});SFX.grav(x2,p);shake(x2?10:4);return}
  if(k===12){const c=HUES[x2&7];S.parts.push(glow(x,y,r>20?210:46,c,r>20?26:12));if(r>20){for(let i=0;i<40&&S.parts.length<CAP;i++){const a=i/40*TAU,v=i%2?6.5:4;S.parts.push({k:'streak',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(52,34)|0,m:52,c:i%4?c:'#ffffff',g:.06})}SFX.firework(p);shake(4)}else{spark(x,y,7,c,4);SFX.pop(p)}return}
  if(k===9){const[a,b,c]=NOVA[x2]||NOVA[0];S.flash={c:a,l:30};S.slow=calmMotion?0:46;SFX.nova(x2,p);shake(34);
   S.parts.push(glow(x,y,r*3.2,b,64),{k:'ring',x,y,vx:0,vy:0,l:40,m:40,r:r*1.1,c:a,c2:b});for(let i=0;i<3;i++)S.parts.push({k:'shock',x,y,vx:0,vy:0,l:44+i*16,m:44+i*16,r:r*(2+i*1.3),c:i%2?c:a});
   spark(x,y,60,a,17);spark(x,y,50,b,12);for(let i=0;i<34;i++){const t=i/34;smoke(x+rnd(26,-26)*(1+t),y-t*30,rnd(1.4,-1.4)*(t>.6?2.6:.6),-1.2-t*4.4,24+t*30,x2===2?'#2a1c4a':'#4a3a4e',rnd(120,80)|0)}
   puff(x,y,60,E.bands[0],15);puff(x,y,40,E.edge[1],12);return}
  if(k===7){S.parts.push({k:'ring',x,y,vx:0,vy:0,l:20,m:20,r:r*1.4,c:'#d8f6ff',c2:'#7fd6ee'});puff(x,y,34,'#c8f0fb',5);SFX.ice(p);return}
  if(k===2){if(performance.now()-lastZap>900){lastZap=performance.now();S.flash={c:'#fff6d8',l:9}}S.parts.push(glow(x,y,200,'#ffe07a',18),{k:'zap',x,y,vx:0,vy:0,l:18,m:18,r:1,j:[...Array(9)].map(()=>rnd(26,-26))});SFX.zap(p)}
  SFX.boom(r,p);shake(clamp(r/6,3,26));
  if(r>130){S.slow=calmMotion?0:26;S.flash={c:'#fff1c8',l:16}}
  S.parts.push(glow(x,y,r*2.3,'#ff9a3c',16+r/6),{k:'ring',x,y,vx:0,vy:0,l:14+r/10,m:14+r/10,r});if(r>24)S.parts.push({k:'shock',x,y,vx:0,vy:0,l:16+r/8,m:16+r/8,r:r*2.1,c:'#fff6d8'});
  spark(x,y,Math.min(34,4+r*.28),'#ffd98a',4+r/14);spark(x,y,Math.min(16,r*.14),'#ff7a2e',3+r/16);for(let i=0;i<Math.min(16,r/7);i++){const a=rnd(TAU),d=rnd(r*.6);smoke(x+Math.cos(a)*d,y+Math.sin(a)*d,Math.cos(a)*.7,-rnd(1.6,.4),rnd(r*.36,r*.16)+5,i%3?'#5a4450':'#8a6a5e',rnd(70,38)|0)}
  puff(x,y,Math.min(46,r*.45),E.edge[1],3+r/16);puff(x,y,Math.min(34,r*.3),E.bands[3],2+r/20);
}
const CAP=touch?420:760,HUES=['#ff5a7c','#ffd147','#5fe0c4','#7fb0ff','#c77fff','#ff9a3c','#9bf06a','#ff7fd0'],NOVA=[['#ffffff','#6a8bff','#8ff0ff'],['#fff6d8','#ff8a3c','#7fd6ee'],['#f0e0ff','#8a4fe0','#ff9a3c']];
const glow=(x,y,r,c,l)=>({k:'glow',x,y,vx:0,vy:0,l,m:l,r,c});
function spark(x,y,n,c,s){if(!dry)for(let i=0;i<n&&S.parts.length<CAP;i++){const a=rnd(TAU),v=rnd(s,s*.25);S.parts.push({k:'streak',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.5,l:rnd(44,16)|0,m:44,c,g:.16})}}
function smoke(x,y,vx,vy,r,c,l){if(!dry&&S.parts.length<CAP)S.parts.push({k:'smoke',x,y,vx,vy,l,m:l,r,c})}
function puff(x,y,n,c,s){if(!dry)for(let i=0;i<n&&S.parts.length<CAP;i++){const a=rnd(TAU),v=rnd(s);S.parts.push({k:'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:rnd(60,22)|0,m:60,r:rnd(5.5,1.5),c})}}

/* ---------- النزال ---------- */
const pickEnv=()=>opt.env<0?Math.random()*ENVS.length|0:opt.env%ENVS.length;
const wipe=()=>Object.assign(S,{carves:[],shots:[],parts:[],picks:[],cairns:[],wl:760,turn:0,cur:1,idx:[-1,-1],last:[0,0],wind:0,time:0,charging:false,hold:false,arm:'bolt',act:null,ai:null,goal:null,log:blank()});
function fresh(){
  wipe();rivals=anyCrew();build(Math.random()*1e9|0,pickEnv());S.ammo=[0,1].map(t=>loadout(bagOf(t)));
  const spots=spotsFor(opt.size*2),flip=Math.random()<.5?1:0;S.chars=spots.map((s,k)=>born(k,(k+flip)%2,s.x,s.y-R-2,s.x<W/2?1:-1));
}
/* أماكن وقوف متباعدة على أرض مستوية */
function spotsFor(n){
  const spots=[];
  for(let k=0;k<n;k++){let best=null;for(let q=0;q<70;q++){const x=80+(W-160)*(k+rnd(.94,.06))/n|0,y=surf(x);if(y>S.wl-40)continue;const sl=Math.abs(surf(x-9)-surf(x+9)),nr=Math.min(...spots.map(s=>Math.abs(s.x-x)),200),sc=nr-sl*6;if(!best||sc>best.sc)best={x,y,sc}}
    if(!best)for(let x=80;x<W-80&&!best;x+=7){const y=surf(x);if(y<S.wl-40&&spots.every(s=>Math.abs(s.x-x)>40))best={x,y}}
    if(best)spots.push(best)}
  return spots}
/* bags[0] حقيبتك، وbags[1] حقيبة اللاعب الثاني على الجهاز نفسه. حقيبة الخصم بالكود تصل معه */
const bags=[[...KITS[0].a],[...KITS[0].a]];
const bagOf=t=>net?fill(t===net.t?bags[0]:net.bg):vsBot()&&t===1?fill([],RACK.filter(a=>knows(a))):fill(bags[t]);
/* names[0] فريقك، وnames[1] الفريق الآخر على الجهاز نفسه. في الأونلاين تصل أسماء الخصم معه */
const names=[['','','',''],['','','','']];
const tidy=s=>typeof s==='string'?[...s.replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ')].slice(0,12).join('').trimStart():'';
const called=(t,i)=>((net?(t===net.t?names[0]:net.nm):names[t])?.[i]||'').trim()||TEAMS[t].names[i];
const rename=()=>S.chars.forEach(c=>{if(!kindOf(c).folk)c.n=called(c.t,c.slot??c.id>>1)});
/* squad[0] أنواع فريقك، وsquad[1] الفريق الآخر على الجهاز نفسه. الحاسوب ينوّع فريقه في كل نزال، وأنواع الخصم بالكود تصل معه */
const squad=[['hopper','stout','scope','medic'],['rage','diver','medic','stout']];let rivals=anyCrew();
const kinAt=(t,i)=>(net?t===net.t?squad[0]:crew(net.kd):t===1&&vsBot()?rivals:squad[t])[i];
const born=(id,t,x,y,face,kin=kinAt(t,id>>1))=>({id,t,n:called(t,id>>1),kin,hp:kindOf({kin}).hp,x,y,vx:0,vy:0,face,el:.6,ground:false,mv:-99});
function pack(){return JSON.parse(JSON.stringify({v:2,opt,seed:S.seed,env:S.env,carves:S.carves,wl:S.wl,turn:S.turn,cur:S.cur,idx:S.idx,last:S.last,wind:S.wind,log:S.log,goal:S.goal,act:S.act,ammo:S.ammo,picks:S.picks,cairns:S.cairns,chars:S.chars.map(({id,t,n,kin,wet,max,up,slot,npc,bulk,giant,mad,gold,hp,x,y,face,el,dead,ice,sh,psn,pb,flu,root,diz,hex,th,chute})=>({id,t,n,kin,wet,max,up,slot,npc,bulk,giant,mad,gold,hp,x,y:chute?surf(x|0)-R-1:y,face,el,dead,ice,sh,psn,pb,flu,root,diz,hex,th}))}))}
function store(){if(net)return;if(S.goal){if(trip){trip.save=S.phase==='over'?null:pack();keepTrip()}return}saved=S.phase==='over'?null:pack();try{saved?localStorage.setItem('kuthban.save',JSON.stringify(saved)):localStorage.removeItem('kuthban.save')}catch{}}
function unpack(d){
  Object.assign(opt,d.opt);if(opt.mode==='net')opt.mode='cpu';Object.assign(S,{wl:760,shots:[],parts:[],charging:false,arm:'bolt',time:0,hold:false,hot:0,carves:[],goal:d.goal||null,log:d.log?.d?d.log:blank(d.turn)});build(d.seed,d.env|0);
  for(const c of d.carves){S.carves.push(c);cut(c,false)}
  for(const k of['wl','turn','cur','idx','last','wind','act','ammo','picks','cairns'])S[k]=d[k];
  for(const a of S.ammo)for(const w of ARMS)a[w.id]??=0;
  S.chars=d.chars.map(c=>({...c,vx:0,vy:0,ground:true,mv:-99}));show(true);ready();
}
function begin(){fresh();show(true);turn()}
function toMenu(){if(net)netLeave();S.phase='menu';S.act=null;S.shots=[];S.charging=false;S.hold=false;if(S.goal)fresh();show(false);say('');menuState()}
function turn(note=''){
  closeTurn();const end=verdict();if(end!==null)return over(end);
  /* من سلّم الدور يعرض ما يصله من الخصم. إلى أن يصله شيء تبقى اليرابيع حيث استقرت، لا حيث كانت في آخر رسالة قديمة */
  if(net){net.fin=true;for(const c of S.chars){c.tx=c.x;c.ty=c.y;c.walk=false}}
  const was=me();if(was)was.root=was.diz=0;S.hot=0;
  S.turn++;S.cur=1-S.cur;if(S.goal&&S.cur)note+=stir();const mine=order(S.cur);let k=S.idx[S.cur],c=null;
  /* السمّ يؤلم في بداية كل دور للفريق، ولا يقتل */
  for(const o of alive(S.cur))if(o.psn){const d=Math.min(8,o.hp-1);o.psn--;if(d>0){o.hp-=d;ouch(o,d);if(S.chars[o.pb]&&S.chars[o.pb].t!==o.t)S.log.d[o.pb]+=d}}
  for(let i=0;i<mine.length;i++){k=(k+1)%mine.length;const o=mine[k];if(o.dead)continue;if(o.ice){o.ice=0;note+=o.n+' متجمد. ';continue}c=o;break}
  S.idx[S.cur]=k;if(!c)return turn(note);
  if(c.kin==='medic')for(const o of alive(S.cur)){const n=Math.min(RULES.care*(c.up?2:1),maxHp(o)-o.hp);if(n>0){gain(o,n);if(o===c)SFX.heal()}}
  note+=sneeze(S.cur);if(S.ammo[S.cur]&&!S.goal&&(S.turn===RULES.dawn||S.turn===RULES.dawn+1)&&ARMS.some(a=>a.doom&&S.ammo[S.cur][a.id]>0))note+='سلاح الدمار جاهز. ';
  if(c.kin==='queen')note+=burrow(c);
  S.act=c.id;S.wind=clamp(Math.round(rnd(1,-1)*E.wind*10)/10,-2,2);S.arm='bolt';
  const up=swell(S.turn);if(up){S.wl-=up;note+=E.rise+' ';SFX.rise()}
  else if(S.turn>1&&!S.goal?.took&&Math.random()<.5){for(let q=0;q<9;q++){const x=rnd(W-110,110)|0;if(surf(x)<S.wl-30){S.picks.push({x,y:skyY(x)+(solid(x,1)?4:20),k:Math.random()<.35?'water':'sack'});note+='هبطت مؤونة. ';break}}}
  ready(note);store();
}
/* من يلعب من الفريق بالترتيب. الجمل لا يلعب، والخيام لا تلعب، والضبّ يلعب بين كل اثنين من أعوانه */
function order(t){const l=S.chars.filter(c=>c.t===t&&!c.npc),b=l.find(c=>c.giant);return b&&l.length>1?l.filter(c=>c!==b).flatMap(c=>[b,c]):l}
/* كم يرتفع الماء في الدور n */
const swell=n=>{const g=S.goal;if(g)return n>g.flood[0]?g.flood[1]:0;const u=n-RULES.rise(opt.size);return u>0?RULES.step(u-1):0};
function ready(note=''){if(cue){cue=false;note='أدر الجوال أفقيًا. '+note}S.phase='ready';S.t=85;S.time=45*60;S.rest=REST;S.tilt=0;for(const c of S.chars)c.jam=0;S.charging=false;S.ai=null;cam.pan=null;for(const k in keys)keys[k]=0;say(note+whose(),note?2800:1900);SFX.turn()}
/* المؤقّت يتوقف ما دامت الحقيبة مفتوحة: بلا حد ضد الحاسوب، و20 ثانية في الدور ضد لاعب آخر */
const REST=20*60,resting=()=>human()&&!$('vault').hidden&&(!net&&vsBot()||S.rest-->0);
const whose=()=>(net?(net.t===S.cur?'دورك: ':'دور الخصم: '):'دور ')+(me()?.n??'')+(S.turn===1&&!S.goal?'. طلقة الافتتاح بنصف الضرر':S.turn<=opt.size*2&&!S.goal&&me()?.kin?`. ${kindOf(me()).n}: ${kindOf(me()).tip}`:'');
function over(t){
  S.phase='over';S.act=null;if(net)net.fin=true;store();const mine=net?net.t:vsBot()?0:-1,w=S.goal?t?'توقفت الرحلة هنا':'عبرت القافلة!':t<0?'تعادل':mine<0?'فاز الفريق '+TEAMS[t].n:t===mine?'فزت بالنزال!':'خسرت هذا النزال';S.win={t,w,mine};say(w,9e5);if(S.goal&&trip)landed(t===0);
  mine>=0&&t!==mine&&t>=0?SFX.lose():SFX.win();setTimeout(()=>S.phase==='over'&&finale(),1700);
}
/* ---------- سجل النزال لشاشة النهاية ---------- */
/* d: ضرر كل يربوع لخصومه، k: من أسقطهم، hp: صحة الفريقين بعد كل دور ابتداءً من الدور from، hit: أفضل ضربة.
   ضربة: كل ما ألحقه يربوع بسلاح واحد في دور واحد. من يسقط خارج الساحة تُحسب صحته الباقية لمن دفعه */
const blank=(from=0)=>{strikes={};return{d:Array(8).fill(0),k:Array(8).fill(0),hp:[],hit:null,from}};
let strikes={},deed=null;/* deed: لغم أو ساعة رملية من دور سابق، فالضرر لمن زرعه لا لصاحب الدور */
const culprit=()=>deed||{by:S.act??-1,arm:S.used};
function credit(c,d,src=culprit()){
  if(dry)return;const{by,arm}=src,f=S.chars[by];c.hb=src;c.ht=S.turn;if(!f||f.t===c.t)return null;
  S.log.d[by]+=d;const s=strikes[by+'|'+arm]??={by,arm,d:0,k:0};s.d+=d;return s}
/* من يُنسب إليه سقوط c: آخر من أصابه في هذا الدور، أو صاحب الطلقة */
const blame=c=>c.ht===S.turn?c.hb:S.used&&(S.phase==='retreat'||S.phase==='settle')?culprit():null;
function fell(c){
  if(dry)return;const src=blame(c),s=src&&credit(c,c.hp,src);if(s){s.k++;S.log.k[s.by]++}}
function closeTurn(){
  const L=S.log;for(const s of Object.values(strikes))if(s.arm&&(!L.hit||s.d>L.hit.d))L.hit={...s,turn:S.turn};strikes={};S.used=null;
  L.hp.push([0,1].map(t=>alive(t).reduce((n,c)=>n+c.hp,0)))}
function ouch(c,d){if(dry)return;c.shk=30;S.parts.push({k:'txt',x:c.x,y:c.y-34,vx:0,vy:-.55,l:75,m:75,s:'-'+d,c:'#fff'});SFX.hurt(d,pan(c.x))}
/* الغضوب: ضرره لخصومه يزيد بقدر ما خسر من صحته */
const fury=(a,c)=>!a||a.t===c?.t?1:a.kin==='rage'?1+(a.up?1:RULES.rage)*clamp(1-a.hp/maxHp(a),0,1):a.mad||a.kin==='scope'&&a.up?1.25:1;
/* البعد عن جسم c: للجمل والضبّ جسم كبير، ولليربوع نقطة */
const distTo=(c,x,y)=>c.bulk?Math.max(0,Math.hypot(c.x-x,c.y-c.bulk*.6-y)-c.bulk):Math.hypot(c.x-x,c.y-y);
function hurt(c,d,raw,src){
  if(d<1||c.dead)return;if(!raw){d*=fury(S.chars[(src||culprit()).by],c)*RULES.dmg*(S.turn===1&&!S.goal?RULES.open:1)*(S.hot?1.5:1);if(c.hex){c.hex=0;d*=2}const f=me();if(c.th&&f&&!f.dead&&S.cur!==c.t){c.th=0;d*=.5;hurt(f,d,1,{by:c.id,arm:'thorns'});SFX.block()}}if(c.sh){c.sh=0;d*=.3;SFX.block()}d=Math.max(1,Math.round(d));credit(c,Math.min(d,c.hp),src);c.hp=Math.max(0,c.hp-d);ouch(c,d);
  if(c.id===S.act&&(S.phase==='aim'||S.phase==='retreat'))settle();
}
function settle(){S.phase='settle';S.calm=S.long=0;S.charging=false}
/* لا يعلق النزال: إن مضت 30 ثانية بعد الطلقة ولم يهدأ شيء، تختفي المقذوفات ويهبط كل يربوع على أقرب أرض تحته */
function calmDown(){
  S.long=0;S.shots=[];
  for(const c of alive())if(!c.ground){c.x=clamp(c.x||W/2,EDGE,W-EDGE);c.y=surf(c.x|0)-R-1;c.dig=c.wing=c.bomb=c.jam=c.jn=0;c.y>S.wl-4?drown(c):rest(c)}}
const falloff=(d,A)=>{const g=A.R*1.5+8;return d<g?Math.min(1,(1-d/g)*1.25):0};
function boom(x,y,A,skip,kind=0){
  if(A.mound){carve(x,y-12,A.mound,4);for(const c of alive()){pop(c,0,140);c.ground=false}return}
  carve(x,y,A.R,A.soft?14:A.ice?7:A.fx||kind,A.fx===12?rnd(8)|0:A.tag==='root'?1:A.tag?2:A.pal||0);
  for(const c of alive()){if(c===skip)continue;const k=falloff(distTo(c,x,y),A);if(!k)continue;const u=Math.hypot(c.x-x,c.y-y)||1,w=kindOf(c).push,s=(2.5+7.5*k)*RULES.push*w;
    c.vx+=(c.x-x)/u*s;c.vy+=(c.y-y)/u*s-2.2*w;c.ground=false;c.knock=true;c.dig=0;c.chute=0;if(A.ice)c.ice=1;if(A.tag)c[A.tag]=1;hurt(c,A.D*k)}
  S.picks=S.picks.filter(p=>p.k==='mine'||p.k==='hour'||p.k==='well'||Math.hypot(p.x-x,p.y-y)>A.R+8);for(const p of S.picks)if(p.k==='mine'&&Math.hypot(p.x-x,p.y-y)<A.R+8){p.arm=-1;p.src=deed}
}
/* الغوّاص: يعود مرة واحدة إلى أقرب أرض جافة، ومرتين إن قويت قدرته. والزعماء والجمل يعودون دائمًا */
const lives=c=>c.giant||c.npc&&!kindOf(c).sink?99:c.kin==='diver'?1+(c.up|0):0;
function dive(c){
  if((c.wet|0)>=lives(c)||c.hp<=0)return false;const{x,y}=c;
  for(let d=0;d<W;d+=8)for(const s of[-1,1]){const u=x+d*s;if(u<40||u>W-40)continue;const v=surf(u|0)-R-2;if(v>S.wl-60||v<0||hits(u,v)||alive().some(o=>o!==c&&Math.hypot(o.x-u,o.y-v)<26))continue;
    c.wet=(c.wet|0)+1;hurt(c,Math.min(c.up?RULES.dive/2:RULES.dive,c.hp-1),1,blame(c)||{by:-1});puff(x,S.wl,22,E.liq[1],4.5);if(!dry){SFX.splash(E.shape==='cone',pan(x));say('عاد '+c.n+' إلى الساحة',1500)}
    c.ox=(c.ox||0)+x-u;c.oy=(c.oy||0)+Math.min(y,S.wl+20)-v;c.x=u;c.y=v;c.vx=c.vy=c.dig=c.wing=c.bomb=c.jam=0;c.ground=c.knock=false;if(c.id===S.act&&(S.phase==='aim'||S.phase==='retreat'))settle();return true}
  return false}
function drown(c){if(dive(c))return;fell(c);c.dead=true;c.hp=0;puff(c.x,S.wl,26,E.liq[1],4.5);SFX.splash(E.shape==='cone',pan(c.x));say((kindOf(c).sink?'سقطت ':'سقط ')+c.n+' '+E.fall,1500);if(c.id===S.act&&S.phase!=='settle')settle()}

/* ---------- الحركة ---------- */
function walk(c,d){
  c.face=d;if(!c.ground||c.root)return false;const x=c.x+d*kindOf(c).walk;
  for(let u=0;u<=4;u++)if(!hits(x,c.y-u)){let y=c.y-u,n=0;while(n<6&&!hits(x,y+1)){y++;n++}
    c.x=x;c.y=y;c.mv=S.f;if(S.f%11===0)SFX.walk();if(!hits(x,y+1)){c.ground=false;c.vx=d*1.3;c.vy=0}return true}
  return false}
function jump(c){if(!c.ground||c.root)return;c.ground=false;c.knock=false;const[a,b]=kindOf(c).jump,k=c.kin==='hopper'&&c.up?1.18:1;c.vx=c.face*a*k;c.vy=-b*k;SFX.jump()}
/* التصويب بالأزرار: اللمسة القصيرة درجة واحدة، والضغط المطوّل يبدأ بطيئًا ثم يتسارع */
const DEG=Math.PI/180,degOf=c=>Math.round(c.el/DEG);
function tilt(c){
  if(keys.up===keys.down){S.tilt=0;return}const d=keys.up?1:-1,n=S.tilt=S.tilt*d>0?S.tilt+d:d,k=Math.abs(n);
  if(k===1)c.el=clamp(degOf(c)+d,-83,86)*DEG;else if(k>15)c.el=clamp(c.el+d*Math.min(.026,(k-15)*.0007),-83*DEG,86*DEG)}
function burst(c){c.bomb=0;const x=c.x,y=c.y;c.vx*=-.3;c.vy=-3.5;boom(x,y,ARM.dash,c)}
function rest(c){c.ground=true;c.knock=false;c.chute=0;c.vx=c.vy=0}
/* من صار داخل الأرض يخرج إلى أقرب فراغ، وإلا حُفر له. side: الجانب أولى من الأعلى. ox وoy إزاحة في الرسم تتلاشى، فيُرى ينزلق ولا يقفز */
function pop(c,side=0,max=40){
  if(!hits(c.x,c.y))return false;const{x,y}=c;c.ground=false;
  for(let k=1;k<=max;k++)for(const[a,b]of side?[[-k,0],[k,0],[0,-k]]:[[0,-k],[-k/2,0],[k/2,0]])if(x+a>EDGE&&x+a<W-EDGE&&!hits(x+a,y+b)){c.x=x+a;c.y=y+b;c.ox=(c.ox||0)-a;c.oy=(c.oy||0)-b;return true}
  carve(x,y,R+5,1);return true}
/* محشور في الهواء بلا تقدّم: نوقف سرعته، ثم نوسّع حوله، ثم نقذفه نحو الوسط، ثم نضعه على السطح. بدونه يتجمد الدور */
function unjam(c){
  const d=c.x<W/2?1:-1;c.jn=0;c.jam=(c.jam|0)+1;
  if(c.jam===1)c.vx=c.vy=0;else if(c.jam===2)carve(c.x,c.y,R+6,1);else if(c.jam<5){c.vx=d*3;c.vy=-6}
  else{c.x=clamp(c.x,EDGE,W-EDGE);c.y=Math.min(surf(c.x|0)-R-1,S.wl+8);c.vx=c.vy=0;if(c.jam>6)hits(c.x,c.y+2)?rest(c):drown(c)}}
/* أهدأ ارتداد من حافة الساحة يبلغ أرضًا، فيهبط قرب الحافة ولا يعود إلى حيث كان */
function fence(c,d){
  for(const v of[2,2.8,3.6,4.5]){let x=c.x,y=c.y,q=c.vy;for(let n=0;n<260&&y<S.wl-R;n++){x+=d*v;y+=q;q+=GR;if(hits(x,y)){if(q>0&&surf(clamp(x+d*40|0,0,W-1))<S.wl-R&&normal(x,y,R+3)[0]*d>-.3)return v;break}}}
  return Math.max(4.5,Math.abs(c.vx)*RULES.edge)}
function moveChar(c){
  if(c.dead)return;if(c.shk)c.shk--;
  /* بساط الريح: يطير ثم يهبط ببطء */
  if(c.dig&&c.wing){const[a,b]=c.dd,x=c.x+a*5,y=c.y+b*5;c.dig--;c.vx=c.vy=0;c.ground=false;if(!hits(x,y)){c.x=x;c.y=y}else if(!hits(x,c.y))c.x=x;else if(!hits(c.x,y))c.y=y;else c.dig=0;c.x=clamp(c.x,EDGE,W-EDGE);if(c.y>S.wl)return drown(c);if(!c.dig){c.wing=0;c.chute=1}return}
  if(c.dig){const[a,b]=c.dd;if(c.dig%2===0)carve(c.x+a*8,c.y+b*8,15,1);c.x+=a*3.6;c.y=Math.min(c.y+b*3.6,RULES.bed-R-3);c.dig--;c.vx=c.vy=0;c.ground=false;if(c.y>S.wl)drown(c);return}
  if(c.ground){if(hits(c.x,c.y+1)){if(c.y>S.wl+2)drown(c);else pop(c);return}c.ground=false;c.vx=c.vy=0;c.still=0}
  c.vy+=GR;if(c.chute)c.vy=Math.min(c.vy,2);const n=Math.ceil(Math.max(Math.abs(c.vx),Math.abs(c.vy))/3)||1,ox=c.x,oy=c.y;
  if(c.bomb&&alive(1-c.t).some(o=>Math.hypot(o.x-c.x,o.y-c.y)<24))return burst(c);
  for(let i=0;i<n;i++){const x=c.x+c.vx/n,y=c.y+c.vy/n;
    if(!hits(x,y)){c.x=x;c.y=y;continue}
    if(c.bomb&&S.f>c.bomb+3)return burst(c);
    const[a,b]=normal(x,y,R+3),v=c.vx*a+c.vy*b;
    if(v<0){const e=c.knock?.32:0,fr=c.knock?(E.slip?.96:.82):E.slip?.8:.6;c.vx=(c.vx-(1+e)*v*a)*fr;c.vy=(c.vy-(1+e)*v*b)*fr;if(-v>RULES.fall&&!c.bomb&&c.kin!=='hopper'){hurt(c,(-v-RULES.fall)*7);puff(c.x,c.y+R,8,E.edge[1],2)}else if(-v>2.4)SFX.land()}
    if(hits(c.x,c.y)){c.x+=a;c.y+=b}
    if(b<-.3&&!hits(c.x,c.y)&&(!c.knock||Math.hypot(c.vx,c.vy)<1.3)){let k=0;while(k<5&&!hits(c.x,c.y+1)){c.y++;k++}if(hits(c.x,c.y+1))rest(c)}
    break}
  c.still=Math.hypot(c.x-ox,c.y-oy)<.35?(c.still|0)+1:0;if(c.still>25&&hits(c.x,c.y+2)){pop(c);rest(c);let k=0;while(!hits(c.x,c.y+1)&&k++<8)c.y+=.5}
  /* حافتا الساحة تردّان من يطير إليهما. من ينزلق على الساحل ببطء يسقط في الماء */
  if(RULES.edge&&(c.x<EDGE&&c.vx<-1.5||c.x>W-EDGE&&c.vx>1.5)&&!hits(c.x,c.y+5)){const d=c.x<W/2?1:-1;c.vy=Math.min(c.vy,-4*Math.sqrt(GR/.2));c.vx=d*fence(c,d);puff(c.x,c.y,10,E.edge[0],3);SFX.land()}
  if(Math.abs(c.x-c.jx)+Math.abs(c.y-c.jy)<9){if(++c.jn>80&&!c.ground)unjam(c)}else{c.jx=c.x;c.jy=c.y;c.jn=0}
  if(c.y>S.wl+6||c.x<-90||c.x>W+90)drown(c);
}
const make=(id,x,y,vx,vy,by=-1,tm=-1,wait=0)=>({id,x,y,vx,vy,by,tm,wait,age:0,n:ARM[id].hop||0,dr:0});
function shot(id,c,p,off=0,wait=0){const A=ARM[id],a=c.el+off+sway(c),v=(3+p*12.5)*(A.v||1)*(GR<.15?.82:1),dx=c.face*Math.cos(a),dy=-Math.sin(a);const l=15+(c.bulk||0);return make(id,c.x+dx*l,c.y-3-(c.bulk||0)*.6+dy*l,dx*v,dy*v,c.id,c.t,wait)}
function moveShot(q,sim){
  const A=ARM[q.id];if(q.wait>0){q.wait--;return''}q.age++;
  if(q.stuck){const c=q.on===undefined?null:S.chars[q.on];if(c&&!c.dead){q.x=c.x;q.y=c.y-9}else if(!near(q.x,q.y,7))q.stuck=0;if(!sim&&q.fz%24===0)SFX.fuse();return++q.fz>=A.fuse?'boom':''}
  let t=null;if(A.home&&q.age>24){let d=1e9;for(const c of S.chars)if(!c.dead&&c.t!==q.tm){const k=Math.hypot(c.x-q.x,c.y-q.y);if(k<d){d=k;t=c}}if(q.age>420)return'boom'}
  if(t){const h=Math.atan2(q.vy,q.vx),k=((Math.atan2(t.y-q.y,t.x-q.x)-h)%TAU+TAU+Math.PI)%TAU-Math.PI,g=h+clamp(k,-.085,.085),s=clamp(Math.hypot(q.vx,q.vy),5.5,8);q.vx=Math.cos(g)*s;q.vy=Math.sin(g)*s}
  else{q.vy+=GR*(A.grav??1);if(A.wind)q.vx+=S.wind*.055*A.wind;if(A.back){q.d??=q.vx<0?-1:1;q.vx=clamp(q.vx-q.d*A.back,-13,20)}}
  if(A.apex&&q.age>24&&q.vy>.4)return'boom';
  const n=Math.ceil(Math.max(Math.abs(q.vx),Math.abs(q.vy))/4)||1,wide=A.reach||14;
  for(let i=0;i<n;i++){const x=q.x+q.vx/n,y=q.y+q.vy/n,sd=!A.pass&&solid(x,y)&&!(A.kid&&q.age<4);
    if(A.drill&&(q.dr>0||sd)){q.dr+=Math.hypot(q.vx,q.vy)/n;q.x=x;q.y=y;if(!sim&&q.dr-(q.dc||0)>(A.bite||8)){q.dc=q.dr;carve(x,y,A.kid?7:A.bite?14:11,1)}if(q.dr>=A.drill||(q.dr>22&&!near(x,y,19)))return'boom'}
    else if(sd){
      if(A.stick){q.stuck=1;q.fz=0;q.vx=q.vy=0;if(!sim)SFX.thump();return''}
      if(!A.bounce){q.x=x;q.y=y;return'boom'}
      const[a,b]=normal(x,y,6),v=q.vx*a+q.vy*b;if(v<0){q.vx=(q.vx-(1+A.bounce)*v*a)*(A.keep||.88);q.vy=(q.vy-(1+A.bounce)*v*b)*(A.keep||.88);if(!sim&&v<-1.2&&!A.hop)SFX.bounce(q.id,pan(q.x))}else{q.x+=a;q.y+=b}
      if(A.hop){q.n--;q.vy=Math.min(q.vy,-4.6);return'boom'}break}
    else{q.x=x;q.y=y}
    if(!A.bounce||A.hop||A.pierce||A.pop)for(const c of S.chars)if(Math.abs(c.x-x)<wide+(c.bulk||0)&&!c.dead&&q.age>(c.id===q.by?c.bulk?70:14:A.kid?6:0)&&distTo(c,x,y)<wide){if(A.pierce&&!sim){const s=Math.hypot(q.vx,q.vy);if(c.id!==q.by&&gap(c,'cut',26)){shove(c,q.vx*.45,Math.min(q.vy*.3,0)-3);hurt(c,A.D*(A.fast?Math.min(1.4,s/9):1))}continue}if(A.stick){q.stuck=1;q.fz=0;q.on=c.id;return''}if(A.hop)q.n--;return'boom'}}
  if(q.y>S.wl||q.x<-300||q.x>W+300||A.grav===0&&q.vy<0&&q.y<-300)return'gone';
  return A.fuse&&!A.stick&&q.age>=A.fuse?'boom':''}
/* مقذوفات لها حركة خاصة: ترجع true عند انتهائها */
const MOVERS={
 whirl(q){if(++q.age>210)return true;const d=q.vx>0?1:-1;q.x+=q.vx;let u=0;while(u<16&&solid(q.x,q.y))q.y--,u++;if(u>15)return true;for(let k=0;k<6&&!solid(q.x,q.y+1);k++)q.y++;
  if(q.age%3===0)puff(q.x+rnd(12,-12),q.y-4,1,E.edge[1],2);
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<20&&c.y>q.y-62&&c.y<q.y+14){q.hit.push(c.id);c.vx=d*4.8;c.vy=-8.6*Math.sqrt(GR/.2);c.ground=false;c.knock=true;hurt(c,ARM.whirl.D)}
  return q.y>S.wl||q.x<-20||q.x>W+20},
 ball(q){if(++q.age>190)return true;q.x+=q.vx;q.y+=q.vy;if(q.age%3===0&&near(q.x,q.y,26)){carve(q.x,q.y,30,1);shake(4)}
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<38){q.hit.push(c.id);c.vx=q.vx*1.9;c.vy=q.vy*1.4-4.5;c.ground=false;c.knock=true;hurt(c,ARM.ball.D)}
  return q.x<-60||q.x>W+60||q.y<-300||q.y>S.wl+30},
 flame(q){if(++q.age>q.ttl||q.y>S.wl)return true;q.vy+=GR*.8;const n=Math.ceil(Math.max(Math.abs(q.vx),Math.abs(q.vy))/4)||1;for(let i=0;i<n;i++){const x=q.x+q.vx/n,y=q.y+q.vy/n;if(solid(x,y)&&q.age>3){q.vx*=.2;q.vy=0;break}q.x=x;q.y=y}
  if(q.age%50===0&&solid(q.x,q.y+3))carve(q.x,q.y+2,8,1);
  for(const c of alive())if(S.f-(c.burn??-99)>14&&Math.hypot(c.x-q.x,c.y-q.y)<18){c.burn=S.f;hurt(c,ARM.flame.D)}},
 /* مدفع مداري: تصويب ثم شعاع يزحف */
 orbital(q){const a=++q.age;if(a<48){q.y=Math.min(surf(q.x),S.wl);return}q.vx=q.d*2.1;q.x+=q.vx;
  if(a%7===0){const y0=Math.min(surf(q.x),S.wl);q.y=Math.min(y0+135,S.wl);carve(q.x,y0-6,ARM.orbital.R,8,q.x,q.y)}
  for(const c of alive())if(Math.abs(c.x-q.x)<22&&c.y<q.y+10&&S.f-(c.burn??-99)>13){c.burn=S.f;shove(c,q.d*2.5,-4);hurt(c,ARM.orbital.D)}
  return a>190||q.x<0||q.x>W},
 saucer(q){const a=++q.age,ox=q.x,oy=q.y,under=c=>Math.abs(c.x-q.x)<68&&c.y>q.y+16&&c.y<q.y+440;
  if(a<70){q.x+=(q.gx-q.x)*.075;q.y+=(q.gy-q.y)*.075}else if(a>130&&a<=200)q.y=Math.max(q.top,q.y-3.6);else if(a>236){q.x+=q.d*12;q.y-=6}
  if(a>=70&&a<=200)for(const c of alive())if(under(c)){c.ground=false;c.knock=true;c.dig=0;c.vx=(q.x-c.x)*.06;c.vy=clamp((q.y+54-c.y)*.05,-5.5,3)-GR}
  if(a===201)for(const c of alive())if(under(c)){shove(c,rnd(5,-5),3);hurt(c,ARM.saucer.D)}
  if(a===206||a===216||a===226)S.shots.push(make('orb',q.x+(a-216)*5,q.y+30,(a-216)*.16,3));
  q.vx=q.x-ox;q.vy=q.y-oy;return a>300},
 plasma(q){const a=++q.age;q.x+=q.vx;q.y+=q.vy;if(a%9===0&&near(q.x,q.y,18))carve(q.x,q.y,20,1);
  if(a%24===0)for(const c of alive().filter(c=>c.id!==q.by&&Math.hypot(c.x-q.x,c.y-q.y)<180).slice(0,3)){carve(q.x,q.y,4,10,c.x,c.y);shove(c,(c.x-q.x)*.022,-3.4);hurt(c,ARM.plasma.D)}
  if(a>230||q.y>S.wl||q.x<-30||q.x>W+30||q.y<-200){boom(q.x,q.y,{R:ARM.plasma.R,D:42});return true}},
 singular(q){const a=++q.age;if(a%14===1&&a<150)carve(q.x,q.y,18+a*.5,11);
  for(const c of alive()){const dx=q.x-c.x,dy=q.y-c.y,d=Math.hypot(dx,dy);if(d>400||d<4)continue;const k=.3+.5*(1-d/400);c.ground=false;c.knock=true;c.dig=0;c.vx=clamp(c.vx+dx/d*k,-8,8);c.vy=clamp(c.vy+dy/d*k-GR*.85,-8,8);if(d<36&&a%16===0)hurt(c,6)}
  if(a>165){boom(q.x,q.y,ARM.singular);return true}},
 gravity(q){if(++q.age===46)for(const o of alive(1-q.tm)){carve(o.x,o.y,44,13,1);shove(o,0,8.5)}return q.age>70},
 storm(q){const a=++q.age-36;if(a>=0&&a%17===0&&q.n<9){q.n++;let x=q.x+rnd(250,-250);const t=alive(1-q.tm).filter(c=>Math.abs(c.x-q.x)<290);if(t.length&&Math.random()<.45)x=t[rnd(t.length)|0].x+rnd(18,-18);x=clamp(x,4,W-4);boom(x,Math.min(surf(x),S.wl),ARM.storm,null,2)}return a>175},
 tornado(q){const a=++q.age,y0=Math.min(surf(clamp(q.x,0,W-1)),S.wl);q.x+=q.vx;q.y+=(y0-q.y)*.2;if(a%15===0&&y0<S.wl)carve(q.x,q.y+4,16,1);const end=a>270||q.x<10||q.x>W-10;
  for(const c of alive())if(c.id!==q.by&&Math.abs(c.x-q.x)<56&&c.y<q.y+26&&c.y>q.y-330){if(end){shove(c,q.d*7.5,-5);continue}c.ground=false;c.knock=true;c.dig=0;c.vx=clamp(c.vx+(q.x-c.x)*.03+Math.cos(a/5)*1.1,-6,6);c.vy=clamp(c.vy-.55-GR,-6,6);if(a%26===0)hurt(c,ARM.tornado.D)}
  return end},
 volcano(q){const a=++q.age;if(a===1){for(const[x,y,r]of[[0,-2,38],[-34,14,30],[34,14,30]])carve(q.x+x,q.y+y,r,4);q.y-=38;for(const c of alive()){pop(c,0,140);c.ground=false}}
  if(a===30)boom(q.x,q.y,{R:28,D:22});if(a>30&&a<165&&a%6===0){const k=Math.sqrt(GR/.2);S.shots.push(make('magma',q.x,q.y-12,rnd(5.8,-5.8),-rnd(11.5,7)*k));if(a%24===0)S.shots.push(Object.assign(make('flame',q.x,q.y-14,rnd(3,-3),-rnd(6,4)*k),{ttl:170}))}
  if(a>176){boom(q.x,q.y+8,{R:66,D:46});return true}},
 tsunami(q){const a=++q.age;q.x+=q.vx;q.y=S.wl-250;const d=Math.sign(q.vx);if(a%9===0&&q.x>0&&q.x<W){const y0=surf(q.x);if(y0>q.y&&y0<S.wl)carve(q.x,y0,15,1)}
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<48&&c.y>q.y){q.hit.push(c.id);shove(c,d*8.5,-5.5);hurt(c,ARM.tsunami.D)}
  return q.x<-420||q.x>W+420},
 train(q){const a=++q.age,d=Math.sign(q.vx);q.x+=q.vx;if(a%5===0&&(near(q.x+d*50,q.y,34)||near(q.x+d*95,q.y,34)))carve(q.x+d*20,q.y,36,8,q.x+d*92,q.y);
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&(c.x-q.x)*d>-60&&(c.x-q.x)*d<95&&Math.abs(c.y-q.y)<50){q.hit.push(c.id);shove(c,d*5.5,-6);hurt(c,ARM.train.D)}
  return q.x<-620||q.x>W+620},
 dragon(q){const a=++q.age;q.x+=q.vx;q.y+=q.vy+Math.cos(a/9)*3.2;if(a%6===0&&near(q.x+q.vx*3,q.y,24))carve(q.x,q.y,24,8,q.x+q.vx*6,q.y+q.vy*6);if(a%14===0)S.shots.push(Object.assign(make('flame',q.x,q.y+12,q.vx*.3,1),{ttl:130}));
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<44){q.hit.push(c.id);shove(c,q.vx*1.5,-5.5);hurt(c,ARM.dragon.D)}
  return a>250||q.x<-260||q.x>W+260||q.y>S.wl+60||q.y<-420},
 vortex(q){q.age++;for(const c of alive()){const d=Math.hypot(c.x-q.x,c.y-q.y);if(d<240&&d>6){c.ground=false;c.knock=true;c.vx=clamp(c.vx+(q.x-c.x)/d*.42,-7,7);c.vy=clamp(c.vy+(q.y-c.y)/d*.42-GR*.8,-7,7)}}if(q.age>80){boom(q.x,q.y,ARM.vortex);return true}}};
function hatch(q,A){const k=A.kids,n0=S.shots.length;for(let i=0;i<k.n;i++){if(k.rad){const a=i/k.n*TAU+rnd(.2,-.2),v=k.rad*rnd(1,.65),s=make(k.id,q.x,q.y-6,Math.cos(a)*v,Math.sin(a)*v-1);s.ttl=rnd(260,150);S.shots.push(s)}else S.shots.push(make(k.id,q.x,q.y-4,(i-(k.n-1)/2)*7/k.n+rnd(.5,-.5),-rnd(5.6,3.4)))}for(const s of S.shots.slice(n0))s.tm=q.tm}

/* ---------- استخدام السلاح ---------- */
const use=A=>{S.used=A.id;if(A.ammo<99)S.ammo[S.cur][A.id]--;if(A.doom)alarm(A)};
/* أسلحة الدمار مقفلة أول النزال. في الرحلة تُكسب مكافأة فلا قفل عليها */
const armed=A=>!A.doom||!!S.goal||S.turn>=RULES.dawn;
function retreat(t){S.phase='retreat';S.t=human()?t:50;S.room=t}
const shove=(o,vx,vy)=>{const w=kindOf(o).push;o.vx=vx*w;o.vy=vy*w;o.ground=false;o.knock=true};
const NOW={
 kick(c){const[a,b]=dirOf(c);let got=false;c.kick=16;for(const o of alive())if(o!==c&&Math.hypot(o.x-c.x-c.face*17,o.y-c.y)<28){got=true;shove(o,a*9,Math.min(b*9,-3));hurt(o,ARM.kick.D*(c.kin==='hopper'&&c.up?2:1))}SFX.kick(got);retreat(150)},
 burrow(c){c.dd=dirOf(c);c.dig=36;c.wing=0},
 whirl(c){S.shots.push(Object.assign(make('whirl',c.x+c.face*14,c.y+R-2,c.face*2.7,0,c.id),{hit:[]}));retreat(200)},
 ball(c){const[a,b]=dirOf(c);S.shots.push(Object.assign(make('ball',c.x+a*46,c.y-4+b*46,a*4.3,b*4.3,c.id),{hit:[]}));retreat(120)},
 roar(c){carve(c.x,c.y,ARM.roar.R,6);for(const o of alive()){const d=Math.hypot(o.x-c.x,o.y-c.y);if(o===c||d>ARM.roar.R)continue;const k=4+8*(1-d/ARM.roar.R);shove(o,(o.x-c.x)/d*k,(o.y-c.y)/d*k-3);hurt(o,ARM.roar.D)}retreat(150)},
 beam(c){const[a,b]=dirOf(c),x=c.x+a*16,y=c.y-3+b*16;let l=0;while(l<900&&x+a*l>-20&&x+a*l<W+20&&y+b*l>-20&&y+b*l<S.wl)l+=10;carve(x,y,ARM.beam.R,3,x+a*l,y+b*l);
  for(const o of alive()){if(o===c)continue;const u=(o.x-x)*a+(o.y-y)*b;if(u>-6&&u<l+8&&Math.abs((o.x-x)*b-(o.y-y)*a)<21){shove(o,a*4.5,b*4.5-2.5);hurt(o,ARM.beam.D)}}retreat(150)},
 dash(c){const[a,b]=dirOf(c),k=12.5*Math.sqrt(GR/.2);c.vx=a*k;c.vy=b*k;c.ground=false;c.knock=true;c.bomb=S.f+1;c.y-=2;SFX.launch('falcon');retreat(170)},
 quake(c){carve(c.x,c.y,900,6);for(let i=0;i<16;i++){const x=rnd(W-60,60),y=surf(x);if(y<S.wl)carve(x,y,rnd(34,16),1)}for(const o of alive())if(o!==c){shove(o,rnd(3.5,-3.5),-rnd(6,4));hurt(o,o.t===c.t?7:ARM.quake.D+rnd(8))}retreat(120)},
 flood(){S.wl-=55;SFX.rise();say(E.rise,1600);retreat(110)},
 mine(c){S.picks.push({x:c.x|0,y:c.y|0,k:'mine',arm:150,by:c.id});SFX.plant();retreat(240)},
 heal(c){c.hp+=40;S.parts.push({k:'txt',x:c.x,y:c.y-34,vx:0,vy:-.5,l:80,m:80,s:'+40',c:'#c8f59a'});SFX.heal();retreat(60)},
 plasma(c){const[a,b]=dirOf(c);S.shots.push(make('plasma',c.x+a*40,c.y-6+b*40,a*3.4,b*3.4,c.id,c.t));SFX.launch('plasma');retreat(150)},
 photon(c){for(let i=0;i<ARM.photon.count;i++){const e=c.el+rnd(.045,-.045),a=c.face*Math.cos(e),b=-Math.sin(e);S.shots.push(make('photon',c.x+a*20,c.y-3+b*20,a*17,b*17,c.id,c.t,1+i*6))}retreat(150)},
 prism(c){let[a,b]=dirOf(c),x=c.x+a*16,y=c.y-3+b*16;const got={};
  for(let k=0;k<8;k++){let l=0,nx=x,ny=y,wall=0;while(l<1500){nx=x+a*l;ny=y+b*l;if(nx<4||nx>W-4){wall=1;break}if(ny<4){wall=2;break}if(ny>S.wl){wall=3;break}if(l>8&&solid(nx,ny))break;l+=4}
   carve(x,y,5,10,nx,ny);for(const o of alive()){const u=(o.x-x)*a+(o.y-y)*b;if(o!==c&&(got[o.id]|0)<2&&u>-6&&u<l+8&&Math.abs((o.x-x)*b-(o.y-y)*a)<19){got[o.id]=(got[o.id]|0)+1;shove(o,a*4,b*4-3);hurt(o,ARM.prism.D*(got[o.id]>1?.5:1))}}
   if(wall===3||l>=1500)break;let m=wall===1?[nx<W/2?1:-1,0]:wall===2?[0,1]:normal(nx,ny,9);if(!wall)boom(nx,ny,{R:ARM.prism.R,D:14},c);const v=a*m[0]+b*m[1];if(v<0){a-=2*v*m[0];b-=2*v*m[1]}else{a=m[0];b=m[1]}x=nx+m[0]*7;y=ny+m[1]*7}
  retreat(150)},
 gravity(c){for(const o of alive(1-c.t)){carve(o.x,o.y,44,13,0);shove(o,rnd(.8,-.8),-9.6*Math.sqrt(GR/.2))}S.shots.push(make('gravity',c.x,c.y,0,0,c.id,c.t));retreat(120)},
 tsunami(c){const d=c.face;S.shots.push(Object.assign(make('tsunami',d>0?-300:W+300,S.wl-250,d*11,0,c.id,c.t),{hit:[]}));SFX.launch('tsunami');retreat(120)},
 dragon(c){const[a,b]=dirOf(c);S.shots.push(Object.assign(make('dragon',c.x+a*52,c.y-8+b*52,a*5.4,b*5.4,c.id,c.t),{hit:[]}));SFX.launch('dragon');retreat(140)},
 shield(c){c.sh=1;SFX.shield();retreat(60)}};
function press(){
  if(S.phase!=='aim'||S.charging)return;const c=me(),A=ARM[S.arm];if(!c||c.dig||S.ammo[S.cur][A.id]<1)return;
  if(A.use==='charge'){S.charging=true;S.p=0;cam.pan=null;return}
  if(A.use==='tap')return say(A.near?'المس يربوعًا على الساحة':'اختر المكان على الساحة',1700);
  const no=REFUSE[A.id]?.();if(no){SFX.no();return say(no,1700)}
  use(A);NOW[A.id](c);if(S.phase==='aim'&&S.ammo[S.cur][A.id]<1)S.arm='bolt';
}
function release(min=0){if(!S.charging)return;S.charging=false;if(S.p<min)return;const c=me(),A=ARM[S.arm];use(A);S.last[S.cur]=S.p;
  for(let i=0,n=A.count||1;i<n;i++)S.shots.push(shot(A.id,c,S.p*(A.gap?rnd(1.03,.97):1),A.gap?rnd(A.spread,-A.spread):(i-(n-1)/2)*(A.spread||0),i*(A.gap||0)));
  SFX.launch(A.id,S.p);retreat(A.gap?170:220)}
function tapAt(x,y){
  const c=me(),A=ARM[S.arm];if(S.phase!=='aim'||!c||c.dig||A.use!=='tap'||S.ammo[S.cur][A.id]<1)return false;const no=s=>{say(s,1500);SFX.no();return false};
  if(x<5||x>W-5)return no('اختر مكانًا داخل الساحة');
  if(A.id==='mirage'){if(y<20||y>S.wl-R-6||hits(x,y)||alive().some(o=>o!==c&&Math.hypot(o.x-x,o.y-y)<24))return no('المكان مشغول، اختر فراغًا');use(A);puff(c.x,c.y,18,'#9be8e0',3);c.x=x;c.y=y;c.ground=false;c.vx=c.vy=0;puff(x,y,18,'#9be8e0',3);SFX.mirage();settle();return true}
  if(A.id==='swap'){const o=alive().filter(o=>o!==c).sort((p,q)=>Math.hypot(p.x-x,p.y-y)-Math.hypot(q.x-x,q.y-y))[0];if(!o||Math.hypot(o.x-x,o.y-y)>60)return no('المس يربوعًا لتبادله المكان');use(A);[c.x,o.x,c.y,o.y]=[o.x,c.x,o.y,c.y];for(const k of[c,o]){k.ground=false;k.vx=k.vy=0;puff(k.x,k.y,16,'#c9c4ff',3)}SFX.mirage();retreat(170);return true}
  if(A.near){const o=alive().filter(o=>o!==c).sort((p,q)=>Math.hypot(p.x-x,p.y-y)-Math.hypot(q.x-x,q.y-y))[0];if(!o||Math.hypot(o.x-x,o.y-y)>60)return no('المس يربوعًا');use(A);SFX.launch(A.id);TAP[A.id](c,x,y,o);retreat(170);return true}
  use(A);const at=x=>{const t=skyY(clamp(x,1,W-2));return t<0?-30-rnd(70):t+6},y0=Math.min(surf(x),S.wl),side=x<W/2?-1:1;
  if(TAP[A.id])TAP[A.id](c,x,y);
  else if(A.id==='meteor')for(let i=0;i<A.fall;i++){const u=x+rnd(170,-170)-70;S.shots.push(make('rock',u,at(u),1.3,6.5,-1,-1,i*13))}
  else if(A.id==='hail')for(let i=0;i<A.fall;i++){const u=x+rnd(150,-150);S.shots.push(make('ice',u,at(u),rnd(.8,-.8),7.5,-1,-1,i*6))}
  else if(A.id==='rods')for(let i=0;i<A.fall;i++){const u=clamp(x+(i-3)*50+rnd(8,-8),6,W-6);S.shots.push(make('rods',u,at(u)-(solid(u,1)?0:260),0,19,-1,-1,1+i*13))}
  else if(A.id==='comet'){const n=(y0+460)/11;S.shots.push(solid(x,1)?make('comet',x,skyY(x)+44,0,9):make('comet',x-6*n*side,-460,6*side,11))}
  else if(A.id==='orbital')S.shots.push(Object.assign(make('orbital',clamp(x+side*150,10,W-10),y0,0,0,c.id,c.t),{d:-side}));
  else if(A.id==='saucer'){const g=skyY(x)+46;S.shots.push(Object.assign(make('saucer',side<0?-160:W+160,40,0,0,c.id,c.t),{gx:x,gy:Math.max(g,Math.min(y,y0)-210),top:Math.max(g,Math.min(y,y0)-460),d:side}))}
  else if(A.id==='storm')S.shots.push(make('storm',x,y0,0,0,c.id,c.t));
  else if(A.id==='tornado'){const f=alive(1-c.t).sort((p,q)=>Math.abs(p.x-x)-Math.abs(q.x-x))[0],d=f&&f.x<x?-1:1;S.shots.push(Object.assign(make('tornado',x,y0,d*1.8,0,c.id,c.t),{d}))}
  else if(A.id==='volcano')S.shots.push(make('volcano',x,Math.min(y0,S.wl-12),0,0,c.id,c.t));
  else if(A.id==='train'){const d=x>c.x?1:-1;S.shots.push(Object.assign(make('train',d>0?-420:W+420,clamp(y,50,S.wl-34),d*13,0,c.id,c.t),{hit:[]}))}
  else if(A.id==='thunder'){boom(x,y0,A,null,2);for(const[d,r]of[[42,28],[84,23],[122,18]])carve(x,y0+d,r,1)}
  else if(A.id==='geyser'){for(const o of alive())if(Math.abs(o.x-x)<50&&o.y>y0-90&&o.y<y0+70){shove(o,(o.x-x)*.05,-11*Math.sqrt(GR/.2));hurt(o,A.D)}carve(x,y0,A.R,5,x,S.wl+20)}
  if(A.g===4||MOVERS[A.id]||TAP[A.id])SFX.launch(A.id);retreat(170);return true}
function pick(id){if(S.phase!=='aim'||!human()||S.charging||!(S.ammo[S.cur][id]>0))return false;if(!armed(ARM[id])){SFX.no();say(`${ARM[id].n}: يُفتح بعد أن يلعب كل فريق دورين`,2200);return false}S.arm=id;SFX.select();return true}

/* ---------- خطوة واحدة (60 في الثانية) ---------- */
const HUM={saucer:18,orbital:10,plasma:22,singular:12,tornado:20,tsunami:16,train:14,dragon:30,volcano:13,comet:9,nova:20,storm:46};
const TRAIL={
 comet(q){for(let i=0;i<3;i++)S.parts.push({k:'streak',x:q.x+rnd(30,-30),y:q.y+rnd(30,-30),vx:-q.vx*.15,vy:-q.vy*.15,l:rnd(40,20)|0,m:40,c:i?'#8fe6ff':'#ffd98a'});if(S.f%3===0)smoke(q.x,q.y,0,0,26,'#6a8bbf',40)},
 swarm(q){if(S.f%2)smoke(q.x,q.y,0,-.2,3.5,'#e8e2ea',22);if(S.f%3===0)spark(q.x,q.y,1,'#ffb02e',2)},
 fireworks(q){spark(q.x,q.y,1,'#ffd147',2);if(S.f%3===0)smoke(q.x,q.y,0,0,4,'#d8cfe0',24)},
 magma(q){if(S.f%2)spark(q.x,q.y,1,'#ff8a3c',1.5);if(S.f%5===0)smoke(q.x,q.y,0,-.5,5,'#4a3440',26)},
 spark(){},
 rods(q){S.parts.push({k:'streak',x:q.x+rnd(4,-4),y:q.y,vx:0,vy:-2,l:16,m:22,c:'#ffb27a'})},
 orbital(q){if(q.age>48){spark(q.x,q.y-120,3,'#ff9ab0',7);if(S.f%3===0)smoke(q.x,q.y-130,rnd(1,-1),-1.4,10,'#6a4a5a',40)}},
 tsunami(q){const d=Math.sign(q.vx);for(let i=0;i<4;i++)S.parts.push({k:'dot',x:q.x+d*rnd(40,-60),y:q.y+rnd(30,-16),vx:d*rnd(5,1),vy:-rnd(4),l:rnd(40,18)|0,m:40,r:rnd(5,2),c:i%2?'#ffffff':E.liq[1]})},
 tornado(q){const h=rnd(300);puff(q.x+rnd(1,-1)*(14+h*.24),q.y-h,1,i2(E.edge[1],E.bands[1]),3)},
 train(q){const d=Math.sign(q.vx);if(S.f%2)smoke(q.x+d*42,q.y-58,-d*1.2,-1.4,11,'#a9e6df',50)},
 dragon(q){spark(q.x+q.vx*7,q.y,2,'#ffb02e',4);if(S.f%3===0)smoke(q.x-q.vx*4,q.y-10,0,-.8,8,'#5a3440',34)},
 volcano(q){if(q.age>24){spark(q.x,q.y-12,3,S.f%2?'#ffb02e':'#ff5a2e',8);if(S.f%3===0)smoke(q.x+rnd(16,-16),q.y-26,rnd(.8,-.8),-2.4,16,'#4a3440',80);shake(3)}},
 singular(q){const a=rnd(TAU),r=rnd(230,120);S.parts.push({k:'streak',x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r,vx:-Math.cos(a)*7-Math.sin(a)*3,vy:-Math.sin(a)*7+Math.cos(a)*3,l:26,m:30,c:S.f%2?'#ffb27a':'#d9b4ff'})}};
const i2=(a,b)=>Math.random()<.5?a:b;
function fly(q){
  if(dry)return;
  if(q.wait<=0){if(q.id==='whirl'&&q.age%16===0)SFX.whirl();if(q.id==='ball'&&q.age%9===0)SFX.roll();if(q.id==='flame'&&S.f%19===(q.x|0)%19)SFX.flame();if(q.id==='vortex'&&q.age%7===0)SFX.vortex(q.age/80);if((q.id==='jar'||q.id==='giant')&&q.age%30===0)SFX.fuse()}
  if(q.wait>0)return;const h=HUM[q.id];if(h&&q.age%h===1)SFX.hum(q.id,pan(q.x),q.age);
  if(TRAIL[q.id]){TRAIL[q.id](q);return}
  const t=ARM[q.id];if(!q.stuck&&S.f%2&&(!MOVERS[q.id]||q.id==='flame')&&!['jar','thorn','photon','pellet'].includes(q.id))S.parts.push({k:'dot',x:q.x,y:q.y,vx:0,vy:q.id==='flame'?-.6:0,l:18,m:26,r:t.kid?2:3,c:q.id==='rock'||q.id==='flame'?'#ff8a3c':q.id==='ice'?'#d8f6ff':'#fff3dc'})}
/* الأجسام وحدها: اليرابيع والمقذوفات والمؤونة، بلا أدوار */
function physics(){
  S.chars.forEach(moveChar);
  for(const q of[...S.shots]){const drop=()=>S.shots.splice(S.shots.indexOf(q),1);if(q.wait===1&&q.by>=0)q.id==='photon'?SFX.launch('photon'):SFX.shotTick();fly(q);
    if(MOVERS[q.id]){const{x,y}=q;if(MOVERS[q.id](q))drop();else if(DRIFT.has(q.id)){q.vx=q.x-x;q.vy=q.y-y}continue}
    const r=moveShot(q);if(!r){TICK[q.id]?.(q);continue}const A=ARM[q.id];if(!(r==='boom'&&q.n>0))drop();
    if(r==='gone'){if(q.y>S.wl&&q.x>0&&q.x<W){puff(q.x,S.wl,10,E.liq[1],3);SFX.splash(E.shape==='cone',pan(q.x))}continue}
    if(A.into){S.shots.push(Object.assign(make(A.into,q.x,q.y-16,0,0,q.by,q.tm),{d:q.vx<0?-1:1,hit:[]}));continue}
    if(LAND[q.id]){LAND[q.id](q);continue}
    boom(q.x,q.y,A);if(A.kids)hatch(q,A)}
  for(const p of[...S.picks]){if(!solid(p.x,p.y+11))p.y+=p.y<0||!p.on?1.9:3;else p.on=1;if(p.y>S.wl)p.x=-1e4;
    if(p.k==='mine'){if(p.arm>0){p.arm--;continue}if(p.arm<0||alive().some(o=>Math.hypot(o.x-p.x,o.y-p.y)<36)){const x=p.x;p.x=-1e4;if(x>-999){p.k='x';deed=p.arm<0?p.src:{by:p.by??-1,arm:p.due?'minefield':'mine'};boom(x,p.y+6,p.due?ARM.minefield:ARM.mine);deed=null}}continue}
    if(p.k==='hour')continue;if(p.k==='well'){drink(p);continue}
    const c=alive().find(o=>Math.hypot(o.x-p.x,o.y-p.y)<23);if(c){let s;if(p.k==='water'){c.hp+=25;s='+25'}else{const w=ARMS.filter(a=>a.ammo<99&&!(a.doom&&S.goal)),g=w[rnd(w.length)|0];S.ammo[c.t][g.id]++;s='+ '+g.n}
      S.parts.push({k:'txt',x:p.x,y:p.y-30,vx:0,vy:-.5,l:110,m:110,s,c:'#ffe58a'});p.x=-1e4;SFX.crate()}}
  S.picks=S.picks.filter(p=>p.x>-999);
  for(const c of S.cairns)if(!solid(c.x,c.y+1)&&c.y<H+50)c.y+=2.5;
}
function step(){
  S.f++;if(S.shake)S.shake=S.shake<.3?0:S.shake*.88;
  for(const p of S.parts){p.l--;p.x+=p.vx;p.y+=p.vy;if(p.k==='dot')p.vy+=GR*.45;else if(p.k==='streak'){p.vy+=p.g||0;p.vx*=.965;p.vy*=.965}else if(p.k==='smoke'){p.vx*=.97;p.vy*=.975}}if(S.flash&&--S.flash.l<=0)S.flash=null;S.parts=S.parts.filter(p=>p.l>0);
  for(const c of S.chars)if(c.ox||c.oy){c.ox*=.8;c.oy*=.8;if(Math.abs(c.ox)+Math.abs(c.oy)<.5)c.ox=c.oy=0}
  if(S.hold)return;
  if(net&&!auth())return S.phase!=='menu'&&netPuppet();
  physics();
  const c=me();
  if(S.phase==='ready'){if(--S.t<=0)S.phase='aim'}
  else if(S.phase==='aim'||S.phase==='retreat'){
    if(human()){if(!S.charging&&!c.dig){if(keys.left!==keys.right){walk(c,keys.left?-1:1);cam.pan=null}}tilt(c)}
    else if(S.phase==='retreat')flee(c);else if(!c.dig)think(c);
    if(S.phase==='aim'){if(S.charging){S.p+=1/90;if(S.f%5===0)SFX.charge(S.p);if(S.p>=1){S.p=1;release()}}else if(!resting()){if(S.time%60===0&&S.time<=480&&S.time>0)SFX.hurry();if(--S.time<=0)settle()}}
    else if(--S.t<=0)settle()}
  else if(S.phase==='settle'){
    if(++S.long>1800)calmDown();
    if(S.shots.length||S.chars.some(o=>!o.dead&&!o.ground))S.calm=0;
    else if(++S.calm>32){const d=S.chars.find(o=>!o.dead&&o.hp<=0);S.calm=0;if(d){fell(d);d.dead=true;gone(d);boom(d.x,d.y,{R:22,D:12});return}
      const h=S.picks.find(p=>p.k==='hour'&&p.due<=S.turn);if(h){const{x,y}=h;S.picks.splice(S.picks.indexOf(h),1);deed={by:h.by??-1,arm:'hour'};boom(x,y,ARM.hour);deed=null}else turn()}}
}
function gone(d){const tent=kindOf(d).sink;if(!tent)S.cairns.push({x:d.x|0,y:d.y+R|0,t:d.t});SFX.out(pan(d.x));say(tent?'انهدمت الخيمة':'خرج '+d.n+' من النزال',1400)}

/* ---------- الكاميرا ---------- */
const cam={x:W/2,y:H/2,z:.7,k:1,far:false,pan:null};let vw=800,vh=500,dpr=1,wide=false,on=false,turned=false,cue=false,upright=false;
const stage=cv.parentElement;
function layout(){
  const w=innerWidth,h=innerHeight,phone=touch&&h>w&&w<=560;turned=phone&&on&&!upright;
  const a=turned?h:w,b=turned?w:h,e=document.documentElement;wide=b<=520&&a>b;
  for(const[k,v]of Object.entries({turned,land:wide,on,touch,slim:a<=560}))e.classList.toggle(k,v);
  e.style.setProperty('--w',a+'px');e.style.setProperty('--h',b+'px');$('turnb').hidden=!(phone&&on);size()}
function size(){vw=Math.max(1,stage.clientWidth);vh=Math.max(1,stage.clientHeight);dpr=Math.min(2,devicePixelRatio||1);cv.width=vw*dpr;cv.height=vh*dpr}
const HUGE=['comet','orbital','saucer','tornado','tsunami','train','dragon','storm','singular','volcano'];
const base=()=>cam.far?Math.max(.2,vw/W):Math.max(vw/W,vh/H*.95,wide?.7:.6)*cam.k;
function follow(){
  const z=base()*(!cam.far&&S.shots.some(s=>HUGE.includes(s.id))?.8:1);cam.z+=(z-cam.z)*.12;let x=W/2,y=500;const q=S.shots.find(s=>!(s.wait>0)&&s.id!=='flame')||S.shots[0],c=me();
  if(S.phase==='menu')x=W/2+(calmMotion?0:Math.sin(S.f/500)*300);
  else if(cam.pan){x=cam.pan.x;y=cam.pan.y}else if(q){x=q.x;y=q.y}
  else{const m=S.phase==='settle'&&S.chars.find(o=>!o.dead&&!o.ground)||c;if(m){x=m.x;y=m.y;if(m===c&&S.phase==='aim'){const[a,b]=dirOf(c),l=Math.min(230,vw/z*.22);x+=a*l;y+=b*l*.5}}}
  const hw=vw/2/cam.z,hh=vh/2/cam.z;x=hw*2>=W?W/2:clamp(x,hw,W-hw);if(q&&['storm','orbital','tornado'].includes(q.id))y-=130;y=Math.min(y,H-hh+(wide&&on?64/cam.z:0));if(!cam.pan)y=Math.max(y,q||hh*2<H*.9?Math.min(H-hh,hh-160):H-hh-14);
  cam.x+=(x-cam.x)*(cam.pan?.5:.08);cam.y+=(y-cam.y)*(cam.pan?.5:.08);
}

/* ---------- الرسم ---------- */
const oval=(x,y,a,b,r,f)=>{cx.fillStyle=f;cx.beginPath();cx.ellipse(x,y,a,b,r,0,TAU);cx.fill()};
const poly=(f,...p)=>{cx.fillStyle=f;cx.beginPath();for(let i=0;i<p.length;i+=2)cx.lineTo(p[i],p[i+1]);cx.fill()};
const line=(c,w,...p)=>{cx.strokeStyle=c;cx.lineWidth=w;cx.lineCap='round';cx.beginPath();for(let i=0;i<p.length;i+=2)cx.lineTo(p[i],p[i+1]);cx.stroke()};
function ridge(par,y,amp,f,seed){cx.fillStyle=f;cx.beginPath();cx.moveTo(0,vh);const z=cam.z;for(let s=0;s<=vw+12;s+=12){const x=(s-vw/2)/z+cam.x*par+seed;cx.lineTo(s,vh/2+(y-cam.y*par+(Math.sin(x/310)+.45*Math.sin(x/137+1)+.2*Math.abs(Math.sin(x/90)))*amp)*z)}cx.lineTo(vw,vh);cx.fill()}
function sky(){
  const g=cx.createLinearGradient(0,0,0,vh*.9);E.sky.forEach((c,i)=>g.addColorStop([0,.45,.78,1][i],c));cx.fillStyle=g;cx.fillRect(0,0,vw,vh);
  if(E.air==='star'||E.shape==='city')for(let i=0;i<70;i++){const x=(i*197.3)%vw,y=(i*i*31.7)%(vh*.62);cx.globalAlpha=.35+.55*Math.abs(Math.sin(i+S.f/90));oval(x,y,i%7?1:1.8,i%7?1:1.8,0,'#fff')}cx.globalAlpha=1;
  const sx=vw*.24-cam.x*.03,sy=vh*(E.shape==='craters'?.3:.42),sr=Math.min(vw,vh)*.13;
  if(E.shape!=='cave'){oval(sx,sy,sr*1.5,sr*1.5,0,E.sun+'2e');oval(sx,sy,sr,sr,0,E.sun);if(E.shape==='craters'){cx.save();cx.beginPath();cx.arc(sx,sy,sr,0,TAU);cx.clip();oval(sx-sr*.3,sy-sr*.2,sr*.55,sr*.3,.5,'#4fae8a');oval(sx+sr*.45,sy+sr*.35,sr*.4,sr*.28,-.4,'#4fae8a');oval(sx+sr*.7,sy+sr*.2,sr*1.1,sr*1.3,0,'#0c1240a0');cx.restore()}}
  if(!['cave','craters','reef'].includes(E.shape)){cx.fillStyle='#ffffff30';for(let i=0;i<4;i++){const w=170+i*50,x=((i*430+S.f*.08*(1+i*.3)-cam.x*.1)%(vw+w*2)+vw+w*2)%(vw+w*2)-w,y=vh*(.12+i*.075);cx.beginPath();cx.roundRect(x,y,w,9,5);cx.roundRect(x+40,y-8,w*.5,9,5);cx.fill()}}
  if(E.shape==='reef'){cx.fillStyle='#ffffff12';for(let i=0;i<6;i++){const x=vw*(i/5.5)+Math.sin(S.f/160+i)*20;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x+60,0);cx.lineTo(x-60,vh);cx.lineTo(x-190,vh);cx.fill()}}
  ridge(.15,250,42,E.ridge[0],200);ridge(.3,330,46,E.ridge[1],900);ridge(.5,455,44,E.ridge[2],40)}
const DECOR={
 palm(p,l,s){cx.strokeStyle='#7a3f35';cx.lineWidth=8;cx.lineCap='round';cx.beginPath();cx.moveTo(0,0);cx.quadraticCurveTo(l*.2,-50,l,-92);cx.stroke();cx.strokeStyle='#a8604a';cx.lineWidth=3;cx.beginPath();cx.moveTo(-2,0);cx.quadraticCurveTo(l*.2-2,-50,l-2,-92);cx.stroke();
  for(let i=0;i<7;i++){const a=-Math.PI*(i+.1)/6.2,x=Math.cos(a)*50+s,y=Math.sin(a)*24;cx.fillStyle=i%2?'#1f7a55':'#2f9a66';cx.beginPath();cx.moveTo(l,-94);cx.quadraticCurveTo(l+x*.6,-112+y,l+x,-80+y*.9);cx.quadraticCurveTo(l+x*.45,-96+y,l,-94);cx.fill()}oval(l-5,-89,4,5,0,'#b3472e');oval(l+5,-88,4,5,0,'#cf6a34')},
 pine(p,l,s){line('#4a3a4a',7,0,0,0,-20);for(let i=0;i<4;i++){const y=-14-i*21,w=32-i*6.5,q=s*.2*i;poly('#2a5f6e',-w,y,w,y,q,y-36);poly('#3f7f8a',-w,y,-w*.1,y,q,y-36);poly('#f4faff',-w*.5+q*.6,y-18,w*.5+q*.6,y-18,q,y-36)}},
 tree(p,l,s){line('#5a3a2a',9,0,0,l*.4,-34,l*.8,-62);line('#5a3a2a',5,l*.4,-34,l*.4+20,-56);const g=p.k<.5?['#2f7f4a','#3f9a58','#5cb868']:['#3a7a3a','#5a9a3e','#86bf52'];oval(l-24+s*.4,-68,25,19,0,g[0]);oval(l+27+s*.4,-66,26,18,0,g[0]);oval(l+s*.7,-86,34,25,0,g[1]);oval(l-9+s,-95,18,12,0,g[2])},
 ember(p,l){line('#1c1220',8,0,0,l*.3,-34,l,-70);line('#1c1220',5,l*.3,-34,l*.3-22,-58);line('#1c1220',4,l*.7,-54,l*.7+20,-76);line('#ff7a2e',2,1,-6,l*.3+1,-32);if(Math.sin(S.f/20+p.x)>0)oval(l,-72,3,3,0,'#ffb02e')},
 flag(p){line('#d8d6e6',3,0,0,0,-58);const w=calmMotion?0:Math.sin(S.f/40+p.x)*2;poly(p.k<.5?'#8f7bff':'#ff9f6a',1,-58,34,-50+w,1,-40);oval(0,0,13,5,0,'#7d7a96')},
 coral(p,l,s){const c=p.k<.35?'#ffcf5a':p.k<.7?'#b06be0':'#ff7f6a';for(const[a,h]of[[-22,48],[-8,72],[10,60],[25,42]]){line(c,8,0,0,a*.4,-h*.5,a+s*.5,-h);oval(a+s*.5,-h,6,6,0,'#fff4dc')}},
 lamp(p){line('#3a2440',5,0,0,0,-62);line('#3a2440',3,0,-62,15,-62,15,-55);oval(15,-45,26,26,0,'#ffcf6a30');oval(15,-45,7,9,0,'#ffd98a');line('#3a2440',2,8,-54,22,-54)},
 candy(p){line('#fff',6,0,0,0,-56);const c=p.k<.5?'#e8477f':'#3fb5a8';oval(0,-72,25,25,0,c);cx.strokeStyle='#fff';cx.lineWidth=5;cx.beginPath();for(let a=0;a<15;a+=.4)cx.lineTo(Math.cos(a)*a*1.4,-72+Math.sin(a)*a*1.4);cx.stroke()},
 crystal(p){const c=p.k<.5?['#3fd0c4','#8ff0e4','#2a9a98']:['#a56be0','#d9b4ff','#7a45b4'];for(const[x,h,w,t]of[[-13,36,9,-.25],[12,46,9,.22],[0,68,12,0]]){cx.save();cx.translate(x,2);cx.rotate(t);poly(c[2],-w,0,w,0,w,-h*.75,0,-h,-w,-h*.75);poly(c[0],-w,0,w*.2,0,w*.2,-h*.8,0,-h,-w,-h*.75);poly(c[1],-w*.5,0,-w*.1,0,-w*.1,-h*.8,-w*.5,-h*.78);cx.restore()}}};
function decor(p){cx.save();cx.translate(p.x,p.y+5);cx.scale(p.s,p.s);DECOR[E.decor](p,p.l*40,calmMotion?0:Math.sin(S.f/70+p.x)*2+S.wind*5);cx.restore()}
function sprite(id,x,y,s,a){const A=ARM[id];if(!A.img?.complete||!A.img.naturalWidth)return oval(x,y,s*.35,s*.35,0,'#e2355b');cx.save();cx.translate(x,y);cx.rotate(a);cx.drawImage(A.img,-s/2,-s/2,s,s);cx.restore()}
/* زيّ كل نوع، بإحداثيات اليربوع نفسه: الرأس حول (6,-7) والقدمان عند y=10. f: موضع القدمين */
const OUTFIT={
 hopper(c,f){const wing=(...p)=>{poly('#fff8dc',...p);line('#c98a10',1.1,...p,p[0],p[1])};for(const[x,y]of f){wing(x-3,y-3,x-13,y-9,x-11,y-3,x-14,y-2,x-3,y+1);oval(x+1,y,6,3.6,0,'#ffc62e');oval(x+3,y+1.6,4,1.4,0,'#c98a10')}line('#ffc62e',3.4,-3,-11,14.5,-12.5);wing(0,-11,-17,-25,-13,-17,-19,-17,-13,-12,-16,-9,-2,-8)},
 stout(){cx.fillStyle='#8d97ad';cx.beginPath();cx.ellipse(5,-12,12,10.5,.1,Math.PI,TAU);cx.fill();line('#5b647a',3.2,-7.5,-13.2,17,-11);oval(1,-18,3.4,1.8,-.5,'#d3dae8');for(const x of[-4,5,14])oval(x,-12.2+x*.09,1.2,1.2,0,'#e8edf6')},
 scope(){cx.fillStyle='#4f7a3a';cx.beginPath();cx.ellipse(4,-13,10,6.5,.12,Math.PI,TAU);cx.fill();poly('#3a5c2a',4,-14.5,15,-13.5,23,-10,14,-11,-5,-13);oval(9.5,-8,5.6,5.6,0,'#e0a83a');oval(9.5,-8,4,4,0,'#1d4a44');oval(9.5,-8,2.6,2.6,0,'#7ff0c8');oval(10.6,-9.4,1,1,0,'#fff')},
 rage(c){const k=1+.7*clamp(1-c.hp/kindOf(c).hp,0,1),w=calmMotion?0:Math.sin(S.f/6+c.id)*1.5;cx.save();cx.translate(4,-13);cx.scale(k,k);poly('#e2401b',-8,2,-10+w,-9,-4,-5,-2+w,-15,2,-7,7+w,-13,7,-4,12+w,-6,9,3);poly('#ffb02e',-4,2,-5+w,-4,-1,-2,1+w,-8,4,-2,7,-3,6,3);cx.restore();line('#5a0c1e',2.4,4,-14,13,-10.5)},
 medic(){cx.fillStyle='#fff';cx.beginPath();cx.roundRect(-5,-19,18,8,[5,5,1,1]);cx.fill();line('#cfe3dc',1.6,-5,-11.4,13,-11.4);oval(4,-15,3.6,2.1,-.6,'#1f9a5a');line('#1f9a5a',1.3,1.5,-13,6.5,-17);line('#7a4a30',1.8,-9,-4,3,8);cx.fillStyle='#fff';cx.beginPath();cx.roundRect(-13,2,11,9,2);cx.fill();oval(-7.5,6.5,3,1.8,-.6,'#1f9a5a')},
 diver(){cx.lineJoin='round';cx.strokeStyle='#ff8a2e';cx.lineWidth=3;cx.beginPath();cx.moveTo(13,-1);cx.quadraticCurveTo(21,0,21,-8);cx.lineTo(21,-25);cx.stroke();line('#c2410c',3.4,21,-22,21,-26);line('#12586e',2.6,-3,-10,4,-9.5);cx.fillStyle='#8fe6f2a0';cx.strokeStyle='#12586e';cx.lineWidth=2;cx.beginPath();cx.roundRect(3,-14,13,10,4);cx.fill();cx.stroke();line('#fff',1.4,6,-12,8,-12)}};
function jerboa(c){
  const t=c.gold?'#eba51c':TEAMS[c.t].c,air=!c.ground,hop=c.ground&&S.f-c.mv<5?Math.abs(Math.sin(S.f/4.5))*5:calmMotion||c.ice?0:Math.sin(S.f/26+c.id*2)*.6,wag=calmMotion||c.ice?0:Math.sin(S.f/19+c.id)*4;
  cx.save();cx.translate(c.x+(c.ox||0),c.y-hop+(c.oy||0));cx.scale(c.face,1);if(c.kin==='stout'){cx.translate(0,-1.5);cx.scale(1.15,1.15)}if(c.knock)cx.rotate(clamp((c.vx||0)*.09*c.face,-.7,.7));if(c.shk)cx.translate(Math.sin(S.f)*1.5,0);
  cx.lineCap='round';cx.strokeStyle='#a8693c';cx.lineWidth=2.6;cx.beginPath();cx.moveTo(-8,6);cx.bezierCurveTo(-22,12,-20,-8,-30,-7+wag);cx.stroke();oval(-31,-8+wag,5,3,.5,'#3a1a1c');oval(-34,-10+wag,3.5,2.4,.5,'#fff');
  cx.strokeStyle='#b97a48';cx.lineWidth=4;cx.beginPath();if(air){cx.moveTo(-5,7);cx.lineTo(-10,14);cx.lineTo(-3,17)}else if(c.kick){cx.moveTo(-2,6);cx.lineTo(10,8);cx.lineTo(22,2)}else{cx.moveTo(-6,5);cx.lineTo(-7,10+hop*.6);cx.lineTo(5,10+hop)}cx.stroke();
  oval(-2,1,11.5,10,-.2,'#d9995f');oval(-6,4,7,6.5,.2,'#c58049');oval(4,4,6,6.5,0,'#fff0d8');
  oval(1,-20,4,12,-.32,'#c58049');oval(8,-21,4.2,12.5,.06,'#dfa069');oval(8.3,-20,2.2,9.5,.06,'#f3a99b');
  oval(6,-7,9.5,8,.12,'#e2a56c');oval(11,-3.5,5,3.8,.1,'#fff0d8');oval(15.5,-5,1.7,1.5,0,'#5a1c2c');
  if(c.hp<=0){line('#241015',1.8,6,-10,11,-6);line('#241015',1.8,11,-10,6,-6)}else{oval(8.5,-8,3.1,(S.f+c.id*47)%210<6?.6:3.5,0,'#241015');oval(9.6,-9.4,1.1,1.1,0,'#fff')}
  OUTFIT[c.kin]?.(c,air?[[-10,13],[-3,16]]:c.kick?[[22,2],[-3,9]]:[[-7,9+hop*.6],[5,9+hop]]);
  cx.fillStyle=t;cx.beginPath();cx.moveTo(-5,-3);cx.quadraticCurveTo(3,4,12,1);cx.lineTo(11,5);cx.quadraticCurveTo(2,8,-7,1);cx.fill();const fl=clamp(S.wind,-1,1)*c.face*5+wag*.5;cx.beginPath();cx.moveTo(-5,-2);cx.quadraticCurveTo(-13,-2+wag*.3,-17+fl,3+wag*.4);cx.lineTo(-14+fl,7+wag*.3);cx.quadraticCurveTo(-11,3,-6,2);cx.fill();
  if(c.id===S.act&&(S.phase==='aim'||S.phase==='ready')){if(S.arm==='bolt'){cx.save();cx.translate(7,1);cx.rotate(-c.el-sway(c));cx.fillStyle='#0d6f7c';cx.fillRect(-6,-4,24,8);cx.fillStyle='#ffd147';cx.fillRect(14,-5,5,10);cx.restore()}else sprite(S.arm,7+Math.cos(c.el)*13,1-Math.sin(c.el)*13,20,ARM[S.arm].dir?Math.PI/4-c.el:0)}
  if(c.ice){cx.globalAlpha=.62;poly('#a9e6f7',-20,14,-23,-12,-10,-37,14,-38,24,-14,20,14);cx.globalAlpha=1;line('#fff',2,-14,-8,-6,-26)}
  if(c.sh){cx.globalAlpha=.3;oval(0,-7,30,30,0,'#7fe6de');cx.globalAlpha=1;cx.strokeStyle='#b8fff6';cx.lineWidth=2;cx.beginPath();cx.arc(0,-7,30,0,TAU);cx.stroke()}
  marks(c);if(c.dig&&c.wing){poly('#cf1f47',-26,14,-8,18,10,13,28,17,26,22,8,18,-8,23,-28,19);line('#ffd147',2,-24,17,-8,20.5,9,15.5,26,19.5)}else if(c.chute)poly('#cf1f47',-24,15,24,15,28,19,-28,19);
  if(c.kick)c.kick--;cx.restore()}
const topY=()=>cam.y-vh/2/cam.z;
const jag=(x,y,x2,y2,w,c)=>{cx.strokeStyle=c;cx.lineWidth=w;cx.lineJoin='bevel';cx.beginPath();for(let i=0;i<=5;i++){const t=i/5,e=i%5?rnd(9,-9):0;cx.lineTo(x+(x2-x)*t+e,y+(y2-y)*t-e)}cx.stroke()};
const LOOK={
 gravity(){},
 nova(q){const s=S.f/12,k=Math.min(1,q.age/200),r=15+k*9+Math.sin(S.f/(8-k*5))*3;shine(q.x,q.y,r*5.5,'#6a8bff',.9);shine(q.x,q.y,r*2.6,'#c8e6ff');for(let i=0;i<4;i++){const a=s*.4+i*TAU/8,l=r*(2+Math.sin(s+i)*.5);line('#dff2ff',2,q.x-Math.cos(a)*l,q.y-Math.sin(a)*l,q.x+Math.cos(a)*l,q.y+Math.sin(a)*l)}oval(q.x,q.y,r*.75,r*.75,0,'#fff');label(Math.max(1,Math.ceil((200-q.age)/60)),q.x,q.y-44,'#270a19',18)},
 blackhole(q){shine(q.x,q.y,44,'#8a4fe0');oval(q.x,q.y,11,11,0,'#12061f');cx.strokeStyle='#ffb27a';cx.lineWidth=3;cx.beginPath();cx.ellipse(q.x,q.y,19,6,S.f/9,0,TAU);cx.stroke()},
 singular(q){const r=(16+Math.min(q.age,150)*.24)*(q.age>150?Math.max(.1,(166-q.age)/16):1);shine(q.x,q.y,r*6.5,'#6a2fd0',.9);const disk=(a,b)=>{for(let i=0;i<5;i++){cx.strokeStyle=['#5a2fb0','#c0508a','#ff8a3c','#ffd98a','#fffbe8'][i];cx.lineWidth=r*.17;cx.beginPath();cx.ellipse(q.x,q.y,r*(2.9-i*.31),r*(.78-i*.08),-.28+Math.sin(S.f/50)*.1,a,b);cx.stroke()}};disk(Math.PI,TAU);oval(q.x,q.y,r*1.15,r*1.15,0,'#07020f');cx.strokeStyle='#ffe9c8';cx.lineWidth=2;cx.beginPath();cx.arc(q.x,q.y,r*1.2,0,TAU);cx.stroke();disk(0,Math.PI)},
 comet(q){const l=Math.hypot(q.vx,q.vy)||1,a=q.vx/l,b=q.vy/l;for(let i=9;i>0;i--)shine(q.x-a*i*30,q.y-b*i*30,86-i*5,i<4?'#8fe6ff':'#4a7fff',.75-i*.055);shine(q.x+a*16,q.y+b*16,96,'#ffb27a',.9);cx.save();cx.translate(q.x,q.y);cx.rotate(q.age/14);poly('#54466f',-42,-10,-26,-38,8,-44,38,-24,44,10,22,40,-14,42,-40,20);poly('#7d6ca0',-30,-10,-18,-30,8,-34,26,-18,20,8,-8,16);oval(10,16,8,6,.3,'#3a2f54');oval(-14,-8,6,5,0,'#54466f');cx.restore()},
 orbital(q){const t=topY(),y=t+74/cam.z,x=q.x;poly('#2a4f9a',x-74,y-13,x-20,y-13,x-20,y+13,x-74,y+13);poly('#2a4f9a',x+74,y-13,x+20,y-13,x+20,y+13,x+74,y+13);for(const s of[-1,1])for(let i=0;i<3;i++)line('#8fb8ff',1.4,x+s*(33+i*14),y-13,x+s*(33+i*14),y+13);oval(x,y,21,18,0,'#c9ced6');oval(x,y-4,13,8,0,'#f2f0fa');oval(x,y+17,8,7,0,'#cf1f47');
  if(q.age<48){cx.globalAlpha=.4+.5*(q.age/48);line('#ff5a7c',1.5+(q.age>36?2:0),x,y+20,x,q.y);cx.globalAlpha=1;cx.strokeStyle='#ff5a7c';cx.lineWidth=2.5;const r=46-q.age*.7;cx.beginPath();cx.arc(x,q.y,r,S.f/9,S.f/9+4.4);cx.stroke()}
  else{const w=15+Math.sin(S.f*.9)*3;cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=.34;line('#ff2f6a',w*3.6,x,y+20,x,q.y);cx.globalAlpha=.6;line('#ff5a7c',w*2,x,y+20,x,q.y);cx.restore();line('#fff',w*.9,x,y+20,x,q.y);shine(x,q.y,120,'#ff5a7c');shine(x,q.y-110,150,'#ff8a5c',.8)}},
 saucer(q){const x=q.x,y=q.y,tilt=clamp(q.vx*.02,-.3,.3);if(q.age>=70&&q.age<=200){const h=430,g=cx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#b8ff8ac0');g.addColorStop(1,'#b8ff8a00');cx.fillStyle=g;cx.beginPath();cx.moveTo(x-22,y+8);cx.lineTo(x+22,y+8);cx.lineTo(x+84,y+h);cx.lineTo(x-84,y+h);cx.fill();cx.strokeStyle='#eaffd0';cx.lineWidth=2;for(let i=0;i<5;i++){const t=1-((S.f*1.6+i*60)%300)/300;cx.globalAlpha=.7*(1-t);cx.beginPath();cx.ellipse(x,y+10+t*h*.85,22+t*52,6+t*8,0,0,TAU);cx.stroke()}cx.globalAlpha=1}
  shine(x,y+8,130,'#9bf06a',.7);cx.save();cx.translate(x,y);cx.rotate(tilt);oval(0,-13,27,23,0,'#a9e6f7');oval(-7,-21,8,8,.5,'#ffffffb0');oval(0,-12,6,9,0,'#4f9a58');oval(-2.5,-15,1.8,2.6,0,'#12201a');oval(2.5,-15,1.8,2.6,0,'#12201a');oval(0,2,62,15,0,'#8f8aa8');oval(0,-2,56,11,0,'#c9c6da');oval(0,9,26,7,0,'#5a5670');for(let i=-3;i<4;i++)oval(i*15,4-Math.abs(i)*.8,3.4,3.4,0,(S.f/7+i|0)%3?'#ffd147':'#ff5a7c');cx.restore()},
 orb(q){shine(q.x,q.y,58,'#9bf06a');oval(q.x,q.y,11,11,0,'#eaffd0')},
 rods(q){shine(q.x,q.y+16,54,'#ff8a3c');line('#8a8fa0',11,q.x,q.y-64,q.x,q.y+8);line('#e8ebf2',4,q.x-2,q.y-62,q.x-2,q.y+4);poly('#ffb27a',q.x-7,q.y+6,q.x+7,q.y+6,q.x,q.y+26)},
 plasma(q){const r=24+Math.sin(S.f/4)*3;shine(q.x,q.y,r*5,'#6a4fff');shine(q.x,q.y,r*2,'#8ff0ff');oval(q.x,q.y,r,r,0,'#4a2fc0b0');for(let i=0;i<5;i++){const a=rnd(TAU);jag(q.x,q.y,q.x+Math.cos(a)*r*1.5,q.y+Math.sin(a)*r*1.5,2.2,i%2?'#dff6ff':'#8ff0ff')}oval(q.x,q.y,8,8,0,'#fff')},
 photon(q){const l=Math.hypot(q.vx,q.vy)||1,a=q.vx/l*34,b=q.vy/l*34;shine(q.x,q.y,38,'#2fb8ff');line('#5fe0ff',7,q.x-a,q.y-b,q.x,q.y);line('#fff',3,q.x-a*.8,q.y-b*.8,q.x,q.y)},
 magma(q){shine(q.x,q.y,38,'#ff5a2e');oval(q.x,q.y,10,10,0,'#7a2f2a');oval(q.x-1,q.y-1,7,7,0,'#ff8a3c');oval(q.x-2,q.y-2,3,3,0,'#fff0a8')},
 spark(q){const c=HUES[(q.vx*3+99|0)&7];shine(q.x,q.y,24,c);oval(q.x,q.y,3,3,0,'#fff')},
 storm(q){const y=Math.max(topY()+70/cam.z,q.y-560),n=calmMotion?0:Math.sin(S.f/20)*5,lit=S.flash;for(const[x,h,w,c]of[[-190,6,95,0],[190,8,100,0],[-100,-14,110,1],[105,-16,115,1],[0,-24,135,2],[-40,14,150,0],[70,16,140,0]])oval(q.x+x+n,y+h,w*Math.min(1,q.age/30),36,0,lit?['#6a6590','#8a84b0','#aaa4cc'][c]:['#241f3a','#322b4e','#423a62'][c]);if(S.f%5<2)jag(q.x+rnd(180,-180),y+20,q.x+rnd(180,-180),y+58,2,'#ffe9a8')},
 tornado(q){for(let i=0;i<20;i++){const t=i/19,h=q.y-t*340,w=11+t*t*92+t*16,o=calmMotion?0:Math.sin(S.f/7+i*.5)*(5+t*15);cx.globalAlpha=Math.min(1,q.age/24)*(.5+.24*(i%2));cx.strokeStyle=i%3===0?E.edge[0]:i%2?'#8a8498':'#c9c4d2';cx.lineWidth=17;cx.beginPath();cx.ellipse(q.x+o,h,w,7+t*9,0,S.f/5+i,S.f/5+i+4.7);cx.stroke()}cx.globalAlpha=1},
 volcano(q){if(q.age>20){shine(q.x,q.y-20,170,'#ff5a2e',.9);const h=90+Math.sin(S.f/3)*22;poly('#ff7a2ed0',q.x-15,q.y+4,q.x-24-Math.sin(S.f/4)*8,q.y-h*.8,q.x,q.y-h,q.x+24+Math.cos(S.f/5)*8,q.y-h*.75,q.x+15,q.y+4);poly('#ffe07a',q.x-7,q.y+4,q.x-8,q.y-h*.5,q.x+3,q.y-h*.72,q.x+8,q.y-h*.45,q.x+7,q.y+4)}oval(q.x,q.y+4,24,7,0,'#ff5a2e')},
 tsunami(q){const d=Math.sign(q.vx),y=q.y,b=S.wl+60;cx.save();cx.translate(q.x,0);cx.scale(d,1);const shape=(f,o,k)=>{cx.fillStyle=f;cx.beginPath();cx.moveTo(-360+o,b);cx.bezierCurveTo(-230+o,y+170,-150+o,y+20+k,-30+o,y-6+k);cx.bezierCurveTo(44+o,y-18+k,84+o,y+34+k,66+o,y+84+k);cx.bezierCurveTo(40+o,y+44+k,4+o,y+72+k,14+o,y+150);cx.bezierCurveTo(22+o,y+230,60+o,b-30,96+o,b);cx.fill()};
  cx.globalAlpha=.93;shape(E.liq[1],-26,-12);shape(E.liq[0],0,14);cx.globalAlpha=1;cx.strokeStyle='#ffffffd0';cx.lineCap='round';cx.lineWidth=9;cx.beginPath();cx.moveTo(-170,y+80);cx.bezierCurveTo(-120,y+20,-60,y-8,-30,y);cx.bezierCurveTo(44,y-8,84,y+42,66,y+94);cx.stroke();cx.lineWidth=3;cx.strokeStyle='#ffffff70';for(let i=0;i<4;i++){cx.beginPath();cx.moveTo(-230+i*46,b-10);cx.quadraticCurveTo(-140+i*40,y+150+i*16,-50+i*14,y+60+i*24);cx.stroke()}for(let i=0;i<7;i++)oval(58-i*13+Math.sin(S.f/4+i)*4,y+92-i*13+Math.cos(S.f/5+i)*4,10-i*.6,9-i*.6,0,'#fff');cx.restore()},
 train(q){const d=Math.sign(q.vx),y=q.y;shine(q.x+d*150,y-4,150,'#ffe9a8',.8);cx.save();cx.translate(q.x,y+(calmMotion?0:Math.sin(S.f/2)*1.2));cx.scale(d,1);cx.globalAlpha=.94;
  for(let i=0;i<4;i++){const x=-150-i*108;poly(i%2?'#2f8f8a':'#3fa8a0',x,-34,x+98,-34,x+98,24,x,24);poly('#1f5f66',x-3,-40,x+101,-40,x+96,-33,x+2,-33);for(let k=0;k<3;k++){oval(x+20+k*29,-9,10,11,0,'#ffe9a8');oval(x+20+k*29,-6,5,6,0,'#1f5f66');oval(x+18+k*29,-8,1.3,1.6,0,'#fff');oval(x+22+k*29,-8,1.3,1.6,0,'#fff')}for(const k of[20,78]){oval(x+k,26,11,11,0,'#143a44');oval(x+k,26,4,4,0,'#8ff0e4')}line('#143a44',5,x+98,14,x+108,14)}
  poly('#1f5f66',-44,-54,6,-54,6,24,-44,24);poly('#ffe9a8',-34,-44,-4,-44,-4,-20,-34,-20);poly('#3fa8a0',2,-28,84,-28,94,-2,84,24,2,24);poly('#143a44',34,-58,54,-58,50,-28,38,-28);oval(44,-59,14,5,0,'#1f5f66');poly('#ffd147',84,8,116,34,60,34,60,24);oval(92,-8,9,9,0,'#fff6d8');for(const k of[-24,16,54]){oval(k,27,14,14,0,'#143a44');oval(k,27,5,5,0,'#8ff0e4');line('#8ff0e4',3,k,27,k+Math.cos(S.f/3)*11,27+Math.sin(S.f/3)*11)}cx.restore()},
 dragon(q){const at=k=>[q.x-q.vx*k,q.y-q.vy*k-28.8*(Math.sin(q.age/9)-Math.sin((q.age-k)/9))],n=Math.min(26,q.age/1.6|0);shine(q.x,q.y,120,'#ff7a2e',.85);for(let i=n;i>0;i--){const[x,y]=at(i*2.6),r=19*(1-i/30);if(i%4===0)poly('#ffb02e',x-7,y-r*.6,x+3,y-r*1.75,x+8,y-r*.5);oval(x,y,r,r,0,i%2?'#cf1f47':'#e2355b');oval(x,y+r*.4,r*.62,r*.5,0,'#ffb27a')}
  const a=Math.atan2(q.vy+Math.cos(q.age/9)*3.2,q.vx),f=Math.cos(a)<0?-1:1;cx.save();cx.translate(q.x,q.y);cx.rotate(a);cx.scale(1,f);const m=6+Math.sin(S.f/5)*4;poly('#ff9a3c',30,2,96+rnd(26),-12,70,0,110+rnd(22),6,68,8,90,18+m,30,10);poly('#ffe9a8',32,3,64,-3,78,5,62,9,32,8);line('#ffd98a',5,-4,-16,-26,-36);line('#ffd98a',5,6,-18,-8,-40);oval(4,-2,25,18,0,'#e2355b');poly('#e2355b',14,-14,46,-8,48,0,14,4);poly('#b3173c',12,6,40,6+m,14,16);poly('#fff',42,-1,38,6,34,-1);poly('#fff',30,0,27,6,23,0);oval(14,-9,5,5.5,0,'#ffe07a');oval(15.5,-9,1.7,4,0,'#241015');oval(43,-6,1.7,1.3,0,'#5a0c1e');cx.restore()}};
function bullet(q){if(q.wait>0)return;if(LOOK[q.id])return LOOK[q.id](q);if(q.id==='swarm'||q.id==='fireworks')shine(q.x,q.y,26,'#ff9a3c');if(q.id==='rock')shine(q.x,q.y,64,'#ff7a2e');
  if(q.id==='whirl'){cx.lineCap='round';for(let i=0;i<8;i++){const o=calmMotion?0:Math.sin(S.f/4+i*.8)*4;cx.strokeStyle=i%2?'#f6e0b8e0':'#c98050d0';cx.lineWidth=4.5;cx.beginPath();cx.ellipse(q.x+o,q.y-i*7,4+i*2.7,3,0,0,TAU*.8);cx.stroke()}return}
  if(q.id==='flame'){const h=11+Math.sin(S.f/3+q.x)*3;oval(q.x,q.y-h*.35,5,h*.6,0,'#ff7a2e');oval(q.x,q.y-h*.2,2.8,h*.36,0,'#ffe07a');return}
  if(q.id==='vortex'){for(let i=0;i<4;i++){cx.strokeStyle=['#2a1c6a','#6a5be0','#a99bff','#f0eaff'][i];cx.lineWidth=5-i;cx.beginPath();cx.arc(q.x,q.y,30-i*7+Math.sin(S.f/5)*2,S.f/(5+i)+i,S.f/(5+i)+i+4.4);cx.stroke()}return}
  if(q.id==='ball'){cx.save();cx.translate(q.x,q.y);cx.rotate(q.age/9*Math.sign(q.vx||1));oval(0,0,30,30,0,'#8a5232');oval(-5,-6,22,20,0,'#a5653a');line('#6b3c22',3,-20,-10,-4,-2,18,-12);line('#6b3c22',3,-16,14,2,8,20,14);cx.restore();const d=Math.sign(q.vx||1);oval(q.x-d*36,q.y+16,13,10,0,'#22405e');oval(q.x-d*27,q.y+10,7,6,0,'#2f5880');line('#22405e',3,q.x-d*30,q.y+10,q.x-d*22,q.y+2);return}
  const A=ARM[q.id];sprite(q.id,q.x,q.y,A.px||24,A.dir?Math.atan2(q.vy,q.vx)+Math.PI/4:q.stuck?0:q.x/16);
  const left=A.fuse?(A.fuse-(A.stick?q.fz||0:q.age))/60:0;if(A.fuse&&(!A.stick||q.stuck)&&left>0)!A.quiet&&label(Math.ceil(left),q.x,q.y-24,'#270a19',16)}
function label(s,x,y,bg,fs){cx.font=`600 ${fs}px "Readex Pro",Tahoma,sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.direction='rtl';const w=cx.measureText(s).width+fs*.9;cx.fillStyle=bg;cx.beginPath();cx.roundRect(x-w/2,y-fs*.72,w,fs*1.44,fs*.45);cx.fill();cx.fillStyle='#fff';cx.fillText(s,x,y+fs*.06)}
function wave(y,f,o){const a=cam.x-vw/2/cam.z-10,b=cam.x+vw/2/cam.z+10;cx.fillStyle=f;cx.beginPath();cx.moveTo(a,H+900);for(let x=a;x<=b;x+=14)cx.lineTo(x,y+Math.sin(x/38+S.f/32+o)*3.5+Math.sin(x/91-S.f/50)*3);cx.lineTo(b,H+900);cx.fill()}
function weather(){if(!E.air||E.air==='star'||calmMotion)return;const f=S.f,w=S.wind;for(let i=0;i<46;i++){const k=.5+(i%5)*.2;let x=i*137.5,y=i*91.3;
  if(E.air==='snow'){x+=f*(w*2+.3)*k+Math.sin(f/40+i)*12;y+=f*1.1*k}else if(E.air==='rain'){x+=f*w*3;y+=f*11*k}else if(E.air==='ember'){x+=f*w*1.5+Math.sin(f/30+i)*10;y-=f*.9*k}else if(E.air==='bubble'){x+=Math.sin(f/35+i)*9;y-=f*.8*k}else{x+=Math.sin(f/90+i)*30;y+=Math.cos(f/110+i*2)*30}
  x=(x%vw+vw)%vw;y=(y%vh+vh)%vh;
  if(E.air==='snow')oval(x,y,1.6*k+.8,1.6*k+.8,0,'#ffffffd0');else if(E.air==='rain')line('#d8fff03a',1.3,x,y,x-w*3,y-14);else if(E.air==='ember')oval(x,y,1.8*k,1.8*k,0,i%2?'#ffb02ec0':'#ff5a2ec0');else if(E.air==='bubble'){cx.strokeStyle='#ffffff70';cx.lineWidth=1.2;cx.beginPath();cx.arc(x,y,2+k*3,0,TAU);cx.stroke()}else{cx.globalAlpha=.25+.25*Math.sin(f/30+i);oval(x,y,2.2,2.2,0,'#9ff0e4');cx.globalAlpha=1}}}
const GLOWS={},glowOf=c=>GLOWS[c]??=(()=>{const k=document.createElement('canvas');k.width=k.height=128;const g=k.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,c);r.addColorStop(.3,c+'99');r.addColorStop(.65,c+'2c');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,128,128);return k})();
function shine(x,y,r,c,a=1){cx.save();cx.globalAlpha=clamp(a,0,1);cx.globalCompositeOperation='lighter';cx.drawImage(glowOf(c),x-r,y-r,r*2,r*2);cx.restore()}
function part(p){const k=1-p.l/p.m;cx.globalAlpha=clamp(p.l/p.m*1.6,0,1);
  if(p.k==='dot')oval(p.x,p.y,p.r,p.r,0,p.c);
  else if(p.k==='glow'){const a=1-k;cx.globalAlpha=1;shine(p.x,p.y,p.r*(.7+k*.4),p.c,a*a*.9)}
  else if(p.k==='streak')line(p.c,2.6*(1-k*.7),p.x,p.y,p.x-p.vx*2.2,p.y-p.vy*2.2);
  else if(p.k==='smoke'){cx.globalAlpha=Math.min(.5,(1-k)*.62)*Math.min(1,k*9);oval(p.x,p.y,p.r*(.6+k),p.r*(.6+k),0,p.c)}
  else if(p.k==='shock'){const e=p.inw?1-k:1-(1-k)**3;cx.globalAlpha=(1-k)*.85;cx.strokeStyle=p.c;cx.lineWidth=(p.inw?5:Math.min(22,p.r*.09))*(1-k)+1.5;cx.beginPath();cx.arc(p.x,p.y,p.r*e+3,0,TAU);cx.stroke()}
  else if(p.k==='arc'){for(const[c,w]of[['#6a8bff',9],['#dff6ff',3]]){cx.strokeStyle=c;cx.lineWidth=w;cx.lineJoin='bevel';cx.beginPath();p.j.forEach((o,i)=>{const t=i/6,e=i%6?o:0;cx.lineTo(p.x+(p.x2-p.x)*t+e,p.y+(p.y2-p.y)*t-e)});cx.stroke()}}
  else if(p.k==='ring'){oval(p.x,p.y,p.r*(.55+k*.55),p.r*(.55+k*.55),0,k<.45?p.c||'#fff6d8':p.c2||'#ff8a3c');if(p.r>80&&k<.6)oval(p.x,p.y,p.r*.6*(1-k),p.r*.6*(1-k),0,'#fff')}
  else if(p.k==='mush')mushroom(p,k);
  else if(p.k==='wave'){cx.strokeStyle='#fff3b8';cx.lineWidth=12*(1-k)+1;for(const s of[1,.7,.4]){cx.beginPath();cx.arc(p.x,p.y,p.r*k*s+6,0,TAU);cx.stroke()}}
  else if(p.k==='line'){line(p.c,p.r*2*(1-k),p.x,p.y,p.x2,p.y2);line('#fff',p.r*(1-k),p.x,p.y,p.x2,p.y2)}
  else if(p.k==='zap'){for(const[c,w]of[['#ffe07a',12],['#ffffff',5]]){cx.strokeStyle=c;cx.lineWidth=w;cx.lineJoin='bevel';cx.beginPath();p.j.forEach((o,i)=>cx.lineTo(p.x+(i===8?0:o),p.y-700+i*87.5));cx.stroke()}}
  else{cx.font='600 21px "Readex Pro",Tahoma,sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.direction=/[ء-ي]/.test(p.s)?'rtl':'ltr';cx.lineWidth=5;cx.strokeStyle='#270a19';cx.lineJoin='round';cx.strokeText(p.s,p.x,p.y);cx.fillStyle=p.c;cx.fillText(p.s,p.x,p.y)}
  cx.globalAlpha=1}
/* الهدّاف: أول مسار قذيفته بالقوة التي يشحنها، أو بقوة طلقته السابقة */
function foresee(c,z){
  const q=shot(S.arm,c,S.charging?S.p:S.last[S.cur]||.6);const far=c.up?170:54;for(let i=1;i<=far;i++){if(moveShot(q,true))break;if(i%4===0&&i>6){cx.globalAlpha=1-i/far*.7;oval(q.x,q.y,4.6/z,4.6/z,0,'#270a19');oval(q.x,q.y,3.2/z,3.2/z,0,'#8fffd8')}}cx.globalAlpha=1}
function draw(){
  cx.setTransform(dpr,0,0,dpr,0,0);sky();const z=cam.z,sh=S.shake||0;
  cx.translate(vw/2+rnd(sh,-sh),vh/2+rnd(sh,-sh));cx.scale(z,z);cx.translate(-cam.x,-cam.y);
  wave(S.wl-7,E.liq[1],2);S.decor.forEach(decor);cx.drawImage(land,0,0);
  for(const c of S.cairns){oval(c.x,c.y-4,11,5,0,'#7d5a58');oval(c.x-1,c.y-12,8,4.5,.1,'#9a7470');oval(c.x+1,c.y-19,5,3.5,-.1,'#b8928a');cx.fillStyle=TEAMS[c.t].c;cx.fillRect(c.x-7,c.y-14,14,3)}
  for(const p of S.picks){if(p.k==='mine'){oval(p.x,p.y+8,12,5,0,'#3a2a4a');oval(p.x,p.y+5,8,5,0,'#5a4a6a');oval(p.x,p.y,2.6,2.6,0,p.arm>0||S.f%30<15?'#ff4a4a':'#ffd147');continue}
    if(p.k==='hour'){HOURS(p);continue}if(p.k==='well'){well(p);continue}
    if(!p.on){poly('#fff1da',p.x-20,p.y-24,p.x-10,p.y-38,p.x+10,p.y-38,p.x+20,p.y-24);line('#fff1da',1,p.x-19,p.y-24,p.x,p.y-8,p.x+19,p.y-24)}
    if(p.k==='water'){oval(p.x,p.y+1,11,9,.2,'#7b4a2e');oval(p.x+3,p.y,5,5.5,.2,'#4fc3c9');cx.fillStyle='#4a2a1c';cx.fillRect(p.x-11,p.y-10,6,6)}else{oval(p.x,p.y+2,10,9,0,'#cf1f47');cx.fillStyle='#fff1da';cx.fillRect(p.x-10,p.y,20,3);oval(p.x,p.y-8,4,5,0,'#9c1233')}}
  const list=alive(),c=me(),A=ARM[S.arm];list.forEach(folk);S.shots.forEach(bullet);
  if(c&&!c.dead&&S.phase==='aim'&&A.use!=='tap'&&!BLUNT.includes(S.arm)){const[a,b]=dirOf(c);for(let i=0;i<8;i++){const l=30+i*10,o=S.charging&&S.p*8>i;oval(c.x+a*l,c.y-3+b*l,o?3+i*.55:2.2,o?3+i*.55:2.2,0,o?(i<5?'#ffd147':'#ff5a3c'):'#fff')}
    if(c.kin==='scope'&&human()&&A.use==='charge')foresee(c,z);
    const px=n=>n/z,tag=(s,l,off,bg,fs)=>label('\u2066'+s+'\u2069',c.x+a*l+b*off*c.face,c.y-3+b*l-a*off*c.face,bg,px(fs));
    if(A.use==='charge'&&S.last[S.cur]&&human()){const l=30+S.last[S.cur]*75;line('#270a19',3,c.x+a*l-b*9,c.y-3+b*l+a*9,c.x+a*l+b*9,c.y-3+b*l-a*9);tag(Math.round(S.last[S.cur]*100)+'%',l,-24,'#270a1999',11)}
    if(human())tag(S.charging?Math.round(S.p*100)+'%':degOf(c)+'°',112+px(20),0,S.charging?'#b8123a':'#270a19',15)}
  S.parts.forEach(part);wave(S.wl,E.liq[0]+'e6',0);
  if(S.phase!=='menu'){const fs=clamp(13/z,12,22);for(const o of list)label(o.n+' '+o.hp,o.x+(o.ox||0),o.y+(o.oy||0)-40-(kindOf(o).tall||0)-fs*.5,TEAMS[o.t].c,fs);
    if(c&&!c.dead&&(S.phase==='ready'||S.phase==='aim')){const y=c.y-52-(kindOf(c).tall||0)-fs*1.4+(calmMotion?0:Math.sin(S.f/9)*4);poly('#ffd147',c.x-9,y-11,c.x+9,y-11,c.x,y+1)}}
  cx.setTransform(dpr,0,0,dpr,0,0);weather();if(S.flash){cx.globalAlpha=Math.min(calmMotion?.2:.78,S.flash.l/30);cx.fillStyle=S.flash.c;cx.fillRect(0,0,vw,vh);cx.globalAlpha=1}
  if(S.phase!=='menu')for(const o of list){const x=(o.x-cam.x)*z+vw/2,y=clamp((o.y-cam.y)*z+vh/2,130,vh-70);if(x>-8&&x<vw+8)continue;const s=x<0?1:-1,e=x<0?6:vw-6;poly('#fff',e-s*2,y,e+s*15,y-11,e+s*15,y+11);poly(TEAMS[o.t].c,e+s,y,e+s*13,y-8,e+s*13,y+8)}
}
