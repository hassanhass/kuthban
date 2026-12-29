/* كثبان: أسلحة الدمار الشامل. واحد لكل فريق في خانة وحده، ولا يُفتح قبل الدور RULES.dawn (انظر armed في game.js).
   كلها تصيب فريقك أيضًا: بعضها كاملًا، وبعضها بنصف الأذى (half).
   البنية كما في arsenal.js: MOVERS للحركة، وNOW وTAP للاستخدام، وLAND للنزول، وLOOK للرسم.
   اليربوع قد يحمل flu: أدوار الزكام الباقية، و-1 لمن شُفي فلا يُعدى ثانية. */
const half=(q,c)=>c.t===q.tm?.5:1,MOON=84;
/* إنذار يراه الطرفان ويسمعانه قبل كل سلاح منها */
const alarm=A=>mark(me()?.x??W/2,me()?.y??H/2,8,A.k);
/* زكام الجمل: لا يصيب الخيام، ولا من شُفي منه */
const sick=(c,by)=>{if(c.flu||kindOf(c).sink)return;c.flu=3;c.pb=by;mark(c.x,c.y,6,6,5)};
/* في بداية دور الفريق: من به زكام يعطس فيتألم ويُعدي من بجانبه من الفريقين */
function sneeze(t){
  const near=[],who=alive(t).filter(c=>c.flu>0);
  for(const c of who){const d=Math.min(20,c.hp-1);if(--c.flu<1)c.flu=-1;if(d>0){c.hp-=d;ouch(c,d);if(S.chars[c.pb]&&S.chars[c.pb].t!==c.t)S.log.d[c.pb]+=d}
    mark(c.x+c.face*14,c.y-6,9,2);for(const o of alive())if(o!==c&&Math.hypot(o.x-c.x,o.y-c.y)<160)near.push([o,c.pb])}
  for(const[o,by]of near)sick(o,by);
  return who.length?`عطس ${who.map(c=>c.n).join(' و')}. `:''}

Object.assign(MOVERS,{
 nuke(q){
  q.age++;for(let i=0;i<4;i++){q.y+=q.vy/4;if(solid(q.x,q.y+16)||q.y>=S.wl-6||q.age>20&&alive().some(c=>distTo(c,q.x,q.y+8)<18)){
    boom(q.x,Math.min(q.y+10,S.wl),ARM.nuke);for(const c of alive())if(Math.hypot(c.x-q.x,c.y-q.y)<430){c.psn=Math.max(c.psn|0,3);c.pb=q.by}return true}}},
 icbm(q){
  const a=++q.age;if(a<=96){q.vy-=.16;q.y+=q.vy;if(a%3===0&&near(q.x,q.y-10,12))carve(q.x,q.y-14,16,1);return}
  if(a<116)return;for(let i=-2;i<3;i++){const u=clamp(q.gx+i*92+rnd(16,-16),14,W-14),y=above(u);S.shots.push(make('head',u,y<0?-260:y,0,16,q.by,q.tm,1+(i+2)*9))}return true},
 moon(q){
  const a=++q.age,strike2=k=>{for(const c of alive())if(!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<MOON+k){q.hit.push(c.id);shove(c,(q.at===a?Math.sign(c.x-q.x)||1:q.d)*6.4,-6*up());hurt(c,ARM.moon.D)}};
  if(!q.at){q.s=Math.min((q.s||2)+.24,15);const g=ground(q.x)-44;q.y=Math.min(q.y+q.s,g);if(q.y<g)return;q.at=a;carve(q.x,q.y,MOON,1);carve(q.x,q.y+MOON*.6,120,16,8);return strike2(46)}
  /* يتدحرج فوق ما أمامه فيسوّيه */
  q.x+=q.d*4.8;q.y=Math.min(q.y+clamp(ground(clamp(q.x+q.d*90,0,W-1))-46-q.y,-5,6),S.wl-20);if(a%4===0&&near(q.x,q.y,MOON-6))carve(q.x,q.y,MOON,1);strike2(16);
  if(a-q.at<118&&q.x>46&&q.x<W-46)return;boom(q.x,q.y,{R:128,D:70,fx:9,pal:1});return true},
 helios(q){
  const a=++q.age;if(a<44)return;q.x+=q.d*7.4;const x=clamp(q.x,2,W-3);
  if(a%5===0||!q.g){const g=q.g=ground(x);if(q.x>0&&q.x<W&&g<S.wl)carve(x,g-6,20,8,x,Math.min(g+66,S.wl))}q.y=Math.min(q.g+82,S.wl);
  for(const c of alive())if(!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<28&&c.y<q.y+8){q.hit.push(c.id);const h=half(q,c);shove(c,q.d*3*h,-5*up()*h);hurt(c,ARM.helios.D*h)}
  return q.d>0?q.x>W+50:q.x<-50},
 /* موجتان تلتقيان في الوسط، والماء يرتفع تحتهما. من يقف أعلى منهما ينجو */
 torrent(q){
  const a=++q.age;if(q.d>0&&a<=80)S.wl--;q.x+=q.vx;q.y=S.wl-265;if(a%9===0&&q.x>0&&q.x<W){const y=surf(q.x);if(y>q.y&&y<S.wl)carve(q.x,y,17,1)}
  for(const c of alive())if(!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<50&&c.y>q.y){q.hit.push(c.id);const h=half(q,c);shove(c,q.d*4.6*h,-7.4*up()*(h+1)/2);hurt(c,ARM.deluge.D*h)}
  if((q.x-W/2)*q.d<-24||a<82)return;if(q.d>0){mark(W/2,S.wl-60,7);mark(W/2,S.wl-10,120,8)}return true},
 iceage(q){
  const a=++q.age;if(a===1)mark(q.x,q.y,9,0);if(a===40)for(const c of prey(q)){mark(c.x,c.y,6,3,5);c.ice=1;hurt(c,ARM.iceage.D)}
  if(a>44&&a<150&&a%7===0){const l=prey(q),x=clamp(l.length&&Math.random()<.35?l[rnd(l.length)|0].x+rnd(60,-60):rnd(W),4,W-4);S.shots.push(make('ice',x,above(x),rnd(1,-1),8))}return a>170},
 /* تلتف حول هدفها ثم تنقضّ، وكلما طال بحثها اشتد التفافها */
 levi(q){
  const a=++q.age,[t]=closest(q,prey(q).filter(c=>!q.hit.includes(c.id))),out=!t||a>420;q.z=(q.z|0)+1;q.h??=-Math.PI/2;
  const w=out?Math.PI/2:Math.atan2(t.y-q.y,t.x-q.x),k=((w-q.h)%TAU+TAU+Math.PI)%TAU-Math.PI,r=.06+Math.min(q.z,90)*.0012;q.h+=clamp(k,-r,r);
  q.x=clamp(q.x+Math.cos(q.h)*10,-80,W+80);q.y+=Math.sin(q.h)*10;if(a%3===0&&near(q.x,q.y,28))carve(q.x,q.y,31,1);
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<40){q.hit.push(c.id);if(c===t)q.z=0;shove(c,Math.cos(q.h)*4,-7.4*up());hurt(c,ARM.levi.D*half(q,c))}
  return out&&q.y>S.wl+200||a>620}});

const DOOM={
 deluge(c){const hit=[];for(const d of[-1,1])push(c,'torrent',{x:d>0?-260:W+260,y:S.wl-230,vx:d*10,d,hit});retreat(150)},
 skyfall(c){for(let i=0;i<32;i++){const l=alive(1-c.t),x=clamp(i%2&&l.length?l[rnd(l.length)|0].x+rnd(54,-54):rnd(W),4,W-4),y=above(x);S.shots.push(make('star',x,y<0?-60:y,rnd(1.6,-1.6),8.5,-1,-1,1+i*8))}retreat(150)},
 iceage(c){push(c,'iceage',{x:W/2,y:330});retreat(130)},
 levi(c){const d=c.x<W/2?1:-1;push(c,'levi',{x:d>0?40:W-40,y:S.wl+140,d});retreat(130)}};
for(const k in DOOM)NOW[k]=c=>{DOOM[k](c);SFX.launch(k)};
Object.assign(TAP,{
 nuke(c,x){const y=above(x);push(c,'nuke',{x,y:y<0?-80:y+10,vy:3.5})},
 icbm(c,x){push(c,'icbm',{gx:x,y:c.y-30})},
 moon(c,x){const[f]=closest({x,y:c.y},alive(1-c.t).filter(o=>Math.abs(o.x-x)>90));push(c,'moon',{x:clamp(x,60,W-60),y:-190,d:f?Math.sign(f.x-x)||1:x<W/2?1:-1})},
 helios(c,x){const d=x<W/2?1:-1;push(c,'helios',{x:d>0?-40:W+40,y:H/2,d})}});
Object.assign(LAND,{
 neutron(q){mark(q.x,q.y,9,1);boom(q.x,q.y,ARM.neutron)},
 flu(q){boom(q.x,q.y,ARM.flu);for(const c of alive())if(Math.hypot(c.x-q.x,c.y-q.y)<175)sick(c,q.by)}});

/* ---------- الإشارات ---------- */
/* الانفجار النووي: نوع 17 في carve */
function atom(x,y,r){
  const p=pan(x);S.flash={c:'#ffffff',l:36};S.slow=calmMotion?0:60;shake(38);SFX.atom(p);
  S.parts.push(glow(x,y,r*3.6,'#ffb02e',90),{k:'mush',x,y,vx:0,vy:0,l:250,m:250,r});for(let i=0;i<4;i++)S.parts.push({k:'shock',x,y,vx:0,vy:0,l:46+i*18,m:46+i*18,r:r*(2.2+i*1.5),c:i%2?'#ffb02e':'#fff6d8'});
  spark(x,y,70,'#fff0a8',19);spark(x,y,50,'#ff7a2e',13);puff(x,y,60,E.bands[0],16);puff(x,y,44,E.edge[1],12);
  /* الغبار */
  for(let i=0;i<70&&S.parts.length<CAP;i++)S.parts.push({k:'smoke',x:x+rnd(430,-430),y:y-rnd(420,120),vx:rnd(.5,-.5),vy:rnd(1.5,.6),l:rnd(300,150)|0,m:300,r:rnd(9,4),c:'#a9c06a'})}
function omen(x,y,k){
  if(k===2){for(let i=0;i<14&&S.parts.length<CAP;i++)S.parts.push({k:'dot',x,y,vx:rnd(6,-6),vy:rnd(1,-4),l:rnd(40,20)|0,m:40,r:rnd(4,1.5),c:i%3?'#b8e86a':'#f0ffd0'});return SFX.sneeze(pan(x))}
  if(k===1){S.flash={c:'#d9c4ff',l:26};S.slow=calmMotion?0:40;shake(20);for(let i=0;i<5;i++)S.parts.push({k:'shock',x,y,vx:0,vy:0,l:40+i*14,m:40+i*14,r:180+i*90,c:i%2?'#8f7fff':'#dff6ff'});S.parts.push(glow(x,y,620,'#8a4fe0',60));spark(x,y,50,'#c9b4ff',18);return SFX.neutron(pan(x))}
  S.flash={c:'#dff6ff',l:24};for(let i=0;i<90&&S.parts.length<CAP;i++)S.parts.push({k:'streak',x:cam.x+rnd(vw,-vw)/cam.z*.6,y:cam.y+rnd(vh,-vh)/cam.z*.5,vx:-rnd(17,9),vy:rnd(4,1),l:rnd(90,40)|0,m:90,c:i%3?'#dff6ff':'#8fd6ee'})}
/* فطر الانفجار: ساق ثم قبعة تصعد وتبرد من الأبيض إلى الدخان */
function mushroom(p,k){
  const e=1-(1-k)**3,r=p.r*(.3+.62*e),top=p.y-p.r*1.75*e,b=p.y+p.r*.82,w=p.r*(.2+.07*Math.sin(k*9)),hot=clamp(1-k*1.7,0,1),roll=calmMotion?0:S.f/14;cx.globalAlpha=k<.76?1:(1-k)/.24;
  const tone=(a,c)=>{cx.globalAlpha=(k<.76?1:(1-k)/.24)*a;return c},blob=(f,s,dy)=>{for(let i=0;i<7;i++){const a=i/6*Math.PI,x=p.x-Math.cos(a)*r*.86*s;oval(x,top+dy-Math.sin(a)*r*.42*s+Math.sin(roll+i*1.7)*r*.02,r*.42*s,r*.36*s,0,f)}oval(p.x,top+dy,r*s,r*.4*s,0,f)};
  const stem=(f,s)=>{cx.fillStyle=f;cx.beginPath();cx.moveTo(p.x-w*2.1*s,b);cx.bezierCurveTo(p.x-w*s*.7,b-p.r*.3,p.x-w*s,top+r*.4,p.x-w*1.5*s,top+r*.1);cx.lineTo(p.x+w*1.5*s,top+r*.1);cx.bezierCurveTo(p.x+w*s,top+r*.4,p.x+w*s*.7,b-p.r*.3,p.x+w*2.1*s,b);cx.fill()};
  stem('#4a2f3e',1);stem('#8a4a3e',.74);if(hot>0)stem(tone(hot,'#ffb02e'),.42);tone(1);
  for(const[s,c]of[[1,'#6a4550'],[.72,'#9a6a5e']])for(let i=-3;i<4;i++)oval(p.x+i*p.r*.17*(.4+e*.6),b-Math.abs(i)*p.r*.035-p.r*.03/s,p.r*.17*s,p.r*(.15-Math.abs(i)*.02)*s,0,c);
  oval(p.x,top+r*.62,r*.62,r*.12,0,'#c98a6a');blob('#4a2f3e',1.06,r*.06);blob('#8a4a3e',.94,-r*.02);blob('#c9683e',.76,-r*.08);if(hot>0){blob(tone(hot,'#ffb02e'),.6,-r*.1);blob(tone(hot,'#fff0a8'),.36,-r*.12)}cx.globalAlpha=1}

/* ---------- الرسم ---------- */
/* جسم الأفعى: آخر مواضع رأسها. يُحفظ هنا لا في المقذوف، فلا يُرسل ولا يُحفظ */
const TRACE=[];
Object.assign(LOOK,{
 nuke(q){const s=calmMotion?0:Math.sin(q.age/16)*.12;cx.save();cx.translate(q.x,q.y);cx.rotate(s);for(const x of[-30,-11,11,30])line('#e0c8a0',1.6,x*.3,-26,x*1.35,-72);
  cx.beginPath();cx.moveTo(-44,-70);cx.bezierCurveTo(-42,-124,42,-124,44,-70);cx.quadraticCurveTo(33,-79,22,-70);cx.quadraticCurveTo(11,-79,0,-70);cx.quadraticCurveTo(-11,-79,-22,-70);cx.quadraticCurveTo(-33,-79,-44,-70);cx.fillStyle='#fff1da';cx.fill();
  cx.beginPath();cx.moveTo(-22,-70);cx.bezierCurveTo(-20,-116,20,-116,22,-70);cx.quadraticCurveTo(11,-79,0,-70);cx.quadraticCurveTo(-11,-79,-22,-70);cx.fillStyle='#cf1f47';cx.fill();
  poly('#5a4030',-17,-32,-6,-20,-13,-10);poly('#5a4030',17,-32,6,-20,13,-10);poly('#7a5a3a',-5,-34,5,-34,8,-18,-8,-18);oval(0,-4,17,22,0,'#4f5a34');oval(-4,-7,11,17,.1,'#6f7f45');cx.fillStyle='#ffc62e';cx.fillRect(-16.6,-9,33.2,9);for(let i=-2;i<3;i++)poly('#241015',i*7-3,0,i*7,-9,i*7+3.5,-9,i*7+.5,0);if(S.f%20<10)shine(0,14,34,'#ff4a4a');oval(0,15,3.4,3.4,0,'#ff4a4a');cx.restore()},
 icbm(q){if(q.age>104)return;const h=30+rnd(16);shine(q.x,q.y+34,90,'#ff9a3c',.9);poly('#ff7a2e',q.x-9,q.y+26,q.x,q.y+34+h,q.x+9,q.y+26);poly('#ffe9a8',q.x-5,q.y+26,q.x,q.y+28+h*.6,q.x+5,q.y+26);poly('#cf1f47',q.x-9,q.y+4,q.x-20,q.y+28,q.x-8,q.y+24);poly('#cf1f47',q.x+9,q.y+4,q.x+20,q.y+28,q.x+8,q.y+24);
  cx.fillStyle='#e8e2ea';cx.beginPath();cx.moveTo(q.x-10,q.y+27);cx.lineTo(q.x-10,q.y-16);cx.quadraticCurveTo(q.x-9,q.y-36,q.x,q.y-46);cx.quadraticCurveTo(q.x+9,q.y-36,q.x+10,q.y-16);cx.lineTo(q.x+10,q.y+27);cx.fill();poly('#cf1f47',q.x-9,q.y-24,q.x,q.y-46,q.x+9,q.y-24);oval(q.x,q.y-8,5,5,0,'#2a4f9a');oval(q.x-1.5,q.y-9.5,1.8,1.8,0,'#bfe0ff');line('#b8b0c4',2,q.x-10,q.y+12,q.x+10,q.y+12)},
 head(q){for(let i=6;i>0;i--)shine(q.x-q.vx*i,q.y-i*17,42-i*4,i<3?'#ffe07a':'#ff5a2e',.8-i*.09);poly('#4a4456',q.x-10,q.y-26,q.x+10,q.y-26,q.x+7,q.y+6,q.x,q.y+20,q.x-7,q.y+6);poly('#cf1f47',q.x-9.6,q.y-16,q.x+9.6,q.y-16,q.x+9,q.y-9,q.x-9,q.y-9);shine(q.x,q.y+16,40,'#ffb27a')},
 star(q){const l=Math.hypot(q.vx,q.vy)||1,a=q.vx/l,b=q.vy/l;for(let i=6;i>0;i--)shine(q.x-a*i*15,q.y-b*i*15,40-i*4,i<3?'#ffd98a':'#ff5a2e',.75-i*.09);cx.save();cx.translate(q.x,q.y);cx.rotate(q.age/6);poly('#5a3440',-13,-4,-6,-13,7,-12,14,-1,8,12,-7,11);oval(-3,-3,5,4,0,'#8a5a4e');cx.restore();shine(q.x+a*6,q.y+b*6,26,'#ffb02e')},
 moon(q){shine(q.x,q.y,MOON*2.1,'#dfe0ff',.55);cx.save();cx.translate(q.x,q.y);const f=q.vx<0?-1:1;cx.rotate(q.x*f>0&&q.vx?q.x/MOON:.3);oval(0,0,MOON,MOON,0,'#c9c4d6');oval(-7,-9,MOON*.88,MOON*.86,0,'#e8e4f0');for(const[x,y,r]of[[-30,-28,17],[26,-38,10],[34,12,20],[-12,30,15],[-48,14,9],[4,-6,8],[14,54,9],[-26,58,6]]){oval(x,y,r,r*.92,0,'#a9a3bc');oval(x+r*.16,y+r*.18,r*.76,r*.68,0,'#beb8ce')}cx.restore();
  if(q.age>40&&Math.abs(q.vx)>1)for(let i=0;i<3;i++)oval(q.x-f*(MOON*.5+i*22),q.y+MOON*.72-i*4,20-i*4,13-i*3,0,'#ffffff30')},
 helios(q){const t=topY(),z=cam.z,y=t+92/z,x=q.x,k=Math.min(1,q.age/44);cx.save();cx.translate(x,y);cx.scale(1/Math.max(z,.55),1/Math.max(z,.55));shine(0,0,210,'#ffb02e',.5+.4*k);oval(0,0,96,30,0,'#b87a1c');oval(0,-3,92,27,0,'#ffcf5a');oval(0,2,78,20,0,'#fff6d0');oval(-26,-2,26,7,-.1,'#ffffff');for(let i=0;i<14;i++){const a=i/14*TAU+S.f/70;poly('#ffb02e',Math.cos(a)*98,Math.sin(a)*32,Math.cos(a+.13)*98,Math.sin(a+.13)*32,Math.cos(a+.065)*122,Math.sin(a+.065)*44)}cx.restore();
  if(q.age<44){cx.globalAlpha=k*.6;line('#ffe07a',2,x,y+16,x,H);cx.globalAlpha=1;return}const w=20+Math.sin(S.f*.8)*3;cx.save();cx.globalCompositeOperation='lighter';for(const[a,m,c]of[[.2,5,'#ff7a2e'],[.35,3,'#ff9a3c'],[.6,1.8,'#ffd147']]){cx.globalAlpha=a;poly(c,x-w*m*.5-20,y+10,x+w*m*.5+20,y+10,x+w*m*.5,q.y,x-w*m*.5,q.y)}cx.restore();poly('#fffbe8',x-16,y+10,x+16,y+10,x+w*.5,q.y,x-w*.5,q.y);shine(x,q.y,150,'#ffb02e');shine(x,q.y-80,170,'#ff8a3c',.8)},
 torrent(q){LOOK.tsunami(q)},
 iceage(q){const k=Math.min(1,q.age/30,(172-q.age)/30),w=vw/cam.z,h=vh/cam.z,x0=cam.x-w/2,y0=topY();cx.globalAlpha=k*.26;cx.fillStyle='#bfe9f8';cx.fillRect(x0,y0,w,h);cx.globalAlpha=k*.8;for(let i=0;i<60;i++){const s=8+i%5*3,x=x0+((i*173-S.f*s)%w+w)%w,y=y0+((i*97+S.f*s*.3)%h+h)%h;line(i%3?'#ffffff':'#8fd6ee',1.6+i%3*.7,x,y,x+s*3,y-s*.9)}
  cx.lineWidth=5;cx.strokeStyle='#ffffff';const x=cam.x,y=y0+150/cam.z;for(let i=0;i<6;i++){const a=i*Math.PI/3+S.f/90,p=Math.cos(a),r=Math.sin(a);line('#ffffff',5,x,y,x+p*54,y+r*54);for(const s of[-1,1])line('#dff6ff',3.4,x+p*32,y+r*32,x+p*32+Math.cos(a+s*.8)*18,y+r*32+Math.sin(a+s*.8)*18)}cx.globalAlpha=1},
 levi(q){
  if(q.age<4||TRACE[0]&&Math.hypot(TRACE[0][0]-q.x,TRACE[0][1]-q.y)>90)TRACE.length=0;if(TRACE.f!==S.f){TRACE.f=S.f;TRACE.unshift([q.x,q.y]);if(TRACE.length>76)TRACE.length=76}
  const n=TRACE.length;for(let i=n-1;i>1;i-=2){const[x,y]=TRACE[i],r=30*(1-(i/80)**2);oval(x,y,r+3,r+3,0,'#5a2f24')}
  /* m,w: الاتجاه الذي فوق ظهرها. الأشواك عليه، والبطن الفاتح عكسه */
  for(let i=n-1;i>1;i-=2){const[x,y]=TRACE[i],[u,v]=TRACE[i-2],r=30*(1-(i/80)**2),d=Math.hypot(u-x,v-y)||1,a=(u-x)/d,b=(v-y)/d,m=a>0?b:-b,w=a>0?-a:a;if(i%6<2)poly('#ffb02e',x-a*10+m*r*.8,y-b*10+w*r*.8,x-a*8+m*(r+17),y-b*8+w*(r+17),x+a*10+m*r*.8,y+b*10+w*r*.8);oval(x,y,r,r,0,i%8<4?'#b8572f':'#d98a4a');oval(x-m*r*.42,y-w*r*.42,r*.55,r*.5,0,'#f0c890')}
  const l=Math.hypot(q.vx,q.vy)||1,h=Math.atan2(q.vy/l,q.vx/l),f=q.vx<0?-1:1,m=.24+Math.abs(Math.sin(S.f/7))*.3;cx.save();cx.translate(q.x,q.y);cx.rotate(h);cx.scale(1,f);
  cx.save();cx.rotate(m);poly('#8a3a2a',-10,2,58,2,66,14,40,24,-8,28);poly('#fff',30,3,35,-9,40,3);poly('#fff',48,4,53,-6,58,5);cx.restore();poly('#cf1f47',4,-4,52,2,8,12);cx.save();cx.rotate(-m*.7);poly('#c96a3a',-22,-26,8,-36,44,-26,72,-8,66,2,-10,6);poly('#fff',44,0,50,14,55,0);poly('#fff',60,0,64,10,67,-2);poly('#5a2f24',-20,-26,-46,-46,-4,-34);poly('#5a2f24',-6,-34,-22,-62,14,-36);oval(16,-20,8.5,8,0,'#ffe07a');oval(18,-20,2.6,7,0,'#241015');oval(60,-10,2.4,1.8,0,'#5a1c1c');cx.restore();cx.restore()}});
/* الأنف الأحمر والرذاذ لمن به زكام */
const ill=c=>{if(!(c.flu>0))return;oval(15.6,-5,3.6,3.2,0,'#ff4a4a');oval(14.8,-6,1,1,0,'#ffc0c0');const t=(S.f/46+c.id*.3)%1;oval(16.5,-1+t*11,1.7,2.4*(1-t*.4),0,'#b8e86a');for(let i=0;i<3;i++){const u=(S.f/60+i/3)%1;cx.globalAlpha=1-u;oval(-9+i*9,-24-u*15,2.6,2.6,0,'#b8e86a')}cx.globalAlpha=1};
Object.assign(TRAIL,{
 nuke(){},iceage(){},
 icbm(q){if(q.age<104)for(let i=0;i<3;i++)smoke(q.x+rnd(9,-9),q.y+46+rnd(12),rnd(1.2,-1.2),rnd(2,.4),rnd(17,9),i?'#d8cfe0':'#ffb27a',rnd(80,44)|0)},
 head(q){if(S.f%2)smoke(q.x,q.y-30,0,0,9,'#8a6a6e',34)},star(q){spark(q.x,q.y,1,'#ffb02e',2);if(S.f%3===0)smoke(q.x,q.y,0,0,8,'#5a4450',34)},
 moon(q){if(q.age>40&&S.f%2){puff(q.x,q.y+MOON*.8,2,E.edge[1],5);smoke(q.x-q.vx*8,q.y+MOON*.7,rnd(.6,-.6),-.7,20,'#8a7a80',50);shake(5)}},
 helios(q){if(q.age>44){spark(q.x,q.y-60,4,'#ffd147',8);if(S.f%2)smoke(q.x,q.y-80,rnd(1,-1),-1.8,14,'#6a4a4a',50);shake(4)}},
 torrent(q){TRAIL.tsunami(q)},
 levi(q){if(near(q.x,q.y,34)){puff(q.x,q.y,4,E.edge[1],6);shake(5)}else if(q.y>S.wl-30&&q.y<S.wl+20)puff(q.x,S.wl,8,E.liq[1],6)}});

/* ---------- الأصوات ---------- */
Object.assign(SFX,{
 siren(){for(let i=0;i<3;i++){osc({t:i*.5,type:'sawtooth',f:380,to:760,a:.1,d:.36,v:.075,rev:.6});osc({t:i*.5,type:'square',f:383,to:766,a:.1,d:.36,v:.03,rev:.6})}play('throb',{v:.5,rate:.7,rev:.5})},
 atom(p=0){play('nova',{v:1.2,rate:.72,rev:.5});play('boom30',{v:1.1,rate:.72,rev:.5,pan:p});play('slam',{v:.9,rate:.5});play('thunder',{t:.5,v:.8,rate:.6,rev:.6});play('quake',{t:.2,v:.9,rate:.7});play('debris',{t:1,v:.6,rate:.7,rev:.5});play('gale',{t:.7,v:.7,rate:.6,rev:.5});duck(1)},
 neutron(p=0){play('throb',{v:1,rate:.6,pan:p,rev:.8});play('laser',{v:.6,rate:.5,rev:.9});play('nova',{t:.05,v:.7,rate:1.3,rev:.6});play('wail',{t:.3,v:.2,rate:.6,rev:1});duck(.8)},
 sneeze(p=0){play('yip2',{v:.5,rate:.8,pan:p});play('splash',{t:.1,v:.4,rate:1.9,pan:p});play('whoosh',{t:.08,v:.5,rate:1.9,pan:p})}});
Object.assign(CRY,{
 nuke(){play('fall',{v:.4,rate:.55,rev:.8});play('gale',{v:.4,rate:.8})},icbm(){play('roar',{v:.8,rate:.7,rev:.4});play('fire',{v:.9,rate:.6});play('quake',{v:.5,rate:1.2})},head(){play('fall',{v:.2,rate:1.1,rev:.6})},star(){play('fall',{v:.12,rate:1.3,rev:.6})},
 moon(){play('fall',{v:.4,rate:.45,rev:.8});play('throb',{v:.6,rate:.6,rev:.8})},helios(){play('rise',{v:.5,rate:.6,rev:.7});play('fire',{t:.5,v:.7,rate:.7});tune('dfaD',.12,{v:.3,rev:.9})},
 torrent(){play('surge',{v:1,rate:.7,rev:.4});play('quake',{v:.5,rate:.8})},skyfall(){[0,.5,1].forEach((t,i)=>play('fall',{t,v:.25,rate:.7+i*.15,rev:.7}));play('thunder',{v:.5,rate:.8,rev:.5})},
 iceage(){play('gale',{v:1,rate:.7,rev:.5});play('ice',{t:.3,v:.7,rate:.6,rev:.9});play('surge',{v:.5,rate:1.4})},levi(){play('growl',{v:1,rate:.45,rev:.7});play('quake',{v:.8,rate:.9});play('roar',{t:.4,v:.6,rate:.6,rev:.6})},
 neutron(){play('whoosh',{v:.5});play('rise',{v:.3,rate:1.1,rev:.7})},flu(){play('whoosh',{v:.5,rate:1.2});play('splash',{v:.3,rate:1.5})}});
Object.assign(BUZZ,{
 nuke:[34,(o,a)=>play('fall',{...o,v:.12,rate:.7+a/400})],icbm:[12,o=>play('fire',{...o,v:.7,rate:.8})],moon:[13,(o,a)=>a>40&&play('quake',{...o,v:.4,rate:1.3})],helios:[12,(o,a)=>a>44&&(play('beam',{...o,v:.6,rate:.8}),play('fire',{...o,v:.4,rate:.8}))],
 torrent:[16,o=>play('surge',{...o,v:.5,rate:1.4})],iceage:[26,o=>play('gale',{...o,v:.6,rate:.8})],levi:[24,(o,a)=>play(a%72===1?'growl':'crunch',{...o,v:.7,rate:a%72===1?.6:.7})]});
for(const k in BUZZ)HUM[k]=BUZZ[k][0];
HUGE.push('nuke','icbm','head','star','moon','helios','torrent','iceage','levi');BLUNT.push(...Object.keys(DOOM));
DRIFT.add('nuke').add('moon').add('helios').add('levi').add('icbm');
