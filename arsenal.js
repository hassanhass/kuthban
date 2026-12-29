/* كثبان: سلوك الأسلحة الخاصة. لكل سلاح هنا قاعدة لا يشاركه فيها غيره.
   MOVERS: ما يتحرك وحده، ويرجع true عند انتهائه. NOW: الاستخدام الفوري. TAP: ما يُختار مكانه.
   LAND: ما يحدث عند نزول المقذوف بدل الانفجار المعتاد. TICK: ما يحدث له كل إطار في الهواء.
   اليربوع قد يحمل: psn سمّ (عدد الأدوار)، root شبكة، diz دوار، hex عين الحسود، th أشواك. */
const up=()=>Math.sqrt(GR/.2),gap=(c,k,n)=>S.f-(c[k]??-999)>n&&(c[k]=S.f,true);
const closest=(q,l)=>l.reduce((b,c)=>{const d=Math.hypot(c.x-q.x,c.y-q.y);return d<b[1]?[c,d]:b},[null,1e9]);
const prey=q=>S.chars.filter(c=>!c.dead&&c.t!==q.tm);
const above=x=>{const t=skyY(clamp(x,1,W-2));return t<0?-30:t+6},ground=x=>Math.min(surf(clamp(x,0,W-1)|0),S.wl);
const gain=(c,n,s='+'+n)=>{c.hp+=n;S.parts.push({k:'txt',x:c.x,y:c.y-34,vx:0,vy:-.5,l:80,m:80,s,c:'#c8f59a'})};
/* إشارة تظهر عند الطرفين دون أن تحفر: style ثم نقطة ثانية (انظر signal) */
const mark=(x,y,style,x2=0,y2=0)=>carve(x,y,style,16,x2,y2);
/* أول ما يقابله خط مستقيم: تراب أو يربوع */
function ray(x,y,a,b,far,skip,wide=14){
  for(let l=0;l<far;l+=4){const u=x+a*l,v=y+b*l;if(solid(u,v)||v>S.wl||u<-20||u>W+20)return{x:u,y:v,l};for(const o of S.chars)if(!o.dead&&o!==skip&&Math.hypot(o.x-u,o.y-v)<wide)return{x:u,y:v,l,o}}
  return{x:x+a*far,y:y+b*far,l:far}}
const sees=(x,y,o)=>{const d=Math.hypot(o.x-x,o.y-y)||1,n=d/6|0;for(let i=1;i<n-1;i++)if(solid(x+(o.x-x)*i/n,y+(o.y-y)*i/n))return false;return true};
/* جسم صغير على الأرض: يصعد حتى rise لكل 3 نقاط، وينزل مع المنحدر، ويسقط إن غاب ما تحته */
function tread(q,vx,rise=5){
  const n=Math.ceil(Math.abs(vx)/3)||1;for(let i=0;i<n;i++){const x=q.x+vx/n;let u=0;while(u<=rise&&solid(x,q.y-u))u++;if(u>rise)return'wall';q.x=x;q.y-=u}
  if(!q.fall)for(let k=0;k<8;k++)if(solid(q.x,q.y+k+1)){q.y+=k;return'ground'}
  q.fall=Math.min((q.fall||0)+GR,9);for(let k=0;k<q.fall;k++){if(solid(q.x,q.y+1)){q.fall=0;return'ground'}q.y++}return'air'}
const slope=q=>{const h=x=>{let y=q.y-12;while(y<q.y+14&&!solid(x,y))y++;return y};return h(q.x+7)-h(q.x-7)};
const gone2=q=>q.y>S.wl+4||q.x<-60||q.x>W+60;
/* يرفع من غطّاه تراب جديد */
/* side: من انغرس فيه عمود يُدفع إلى جانبه، فلا يصعد إلى رأسه */
const lift=(vy=0,side=0)=>{for(const c of alive())if(pop(c,side,140)&&vy)c.vy=vy};
/* ما يحمل صورة حركته: يُرسل فرق الموضع بدل السرعة ليبدو سلسًا عند الخصم */
const DRIFT=new Set(['ostrich2','scorp2','snake2','snow2','saw2','gas2','camel','shock','ringrock','eagle','whale','roc','locust','bubble','sun','stomp','acidrain','drop']);

Object.assign(MOVERS,{
 ostrich2(q){
  const a=++q.age,[t,d]=closest(q,prey(q));if(!t||d<30||a>330||(q.j|0)>7){boom(q.x,q.y-8,ARM.ostrich);return true}
  const f=Math.abs(t.x-q.x)<5?q.f||1:q.f=t.x>q.x?1:-1;
  if(q.u!==undefined){q.u+=GR;const y=q.y+q.u;if(!solid(q.x+f*3.6,q.y-3))q.x+=f*3.6;if(q.u>0&&solid(q.x,y)||q.u<0&&solid(q.x,y-16)){if(q.u>0)q.u=undefined;else q.u=0}else q.y=y}
  else if(tread(q,f*4.4,6)==='wall'){q.j=(q.j|0)+1;q.u=-7.6*up()}
  return gone2(q)},
 scorp2(q){
  const a=++q.age,[t,d]=closest(q,prey(q));if(!t||a>330||q.y>S.wl)return true;if(d<21){hurt(t,ARM.scorp.D);t.psn=3;t.pb=q.by;shove(t,0,-3);mark(t.x,t.y,6,6,1);return true}
  /* في الهواء يسقط، ثم يلتصق بأول سطح ويتبعه */
  if(!near(q.x,q.y,7)){q.fall=Math.min((q.fall||0)+GR,8);for(let k=0;k<q.fall&&!near(q.x,q.y,5);k++)q.y++;return gone2(q)}
  q.fall=0;q.w??=t.x>q.x?1:-1;for(let i=0;i<3;i++){const[m,n]=normal(q.x,q.y,9);q.x-=n*q.w;q.y+=m*q.w;for(let k=0;k<6&&solid(q.x,q.y);k++){q.x+=m;q.y+=n}for(let k=0;k<4&&!near(q.x,q.y,4);k++){q.x-=m;q.y-=n}}
  return gone2(q)},
 snake2(q){
  const a=++q.age,[t,d]=closest(q,prey(q));if(!t||a>190)return true;q.h??=Math.PI/2;const w=Math.atan2(t.y+12-q.y,t.x-q.x),k=((w-q.h)%TAU+TAU+Math.PI)%TAU-Math.PI;q.h+=clamp(k,-.12,.12);
  q.x+=Math.cos(q.h)*4.2;q.y=Math.min(q.y+Math.sin(q.h)*4.2,Math.min(S.wl-12,RULES.bed-10));if(a%3===0&&near(q.x,q.y,9))carve(q.x,q.y,11,1);
  if(d<24){hurt(t,ARM.snake.D);shove(t,Math.cos(q.h)*2.5,-8.2*up());return true}return q.x<-30||q.x>W+30},
 snow2(q){
  const a=++q.age,g=Math.min(1,a/170),r=11+g*30;q.s??=q.d*2.8;const w=tread(q,q.s,7);if(w==='ground'){q.s=clamp((q.s+slope(q)*.045)*.994,-7,7);q.slow=Math.abs(q.s)<.5?(q.slow|0)+1:0}
  if(q.y>S.wl)return true;if(w==='wall'||q.slow>24||a>300||alive().some(c=>(c.id!==q.by||a>40)&&Math.hypot(c.x-q.x,c.y-q.y+r*.6)<r+9)){boom(q.x,q.y-8,{R:50+g*44,D:56+g*48});return true}return gone2(q)},
 turret2(q){
  const a=++q.age;tread(q,0);if(gone2(q))return true;q.n|=0;if(a>40&&a%15===0){const[t]=closest(q,prey(q).filter(o=>Math.hypot(o.x-q.x,o.y-q.y)<640&&sees(q.x,q.y-20,o)));
   if(t){const h=Math.atan2(t.y-q.y+20,t.x-q.x)+rnd(.05,-.05);q.n++;S.shots.push(make('pellet',q.x+Math.cos(h)*20,q.y-20+Math.sin(h)*20,Math.cos(h)*13,Math.sin(h)*13,q.by,q.tm));SFX.gun(pan(q.x))}}
  return q.n>=10||a>260},
 light2(q){
  const a=++q.age;tread(q,0);if(gone2(q))return true;if(a<30)return;const h=(a-30)*.062;q.got??={};
  for(const s of[0,Math.PI])for(const c of alive()){const d=Math.hypot(c.x-q.x,c.y-q.y+30),k=(((Math.atan2(c.y-q.y+30,c.x-q.x)-h-s)%TAU)+TAU+Math.PI)%TAU-Math.PI;
   if(d<430&&Math.abs(k)<.045+9/d&&gap(c,'lit',22)&&sees(q.x,q.y-30,c)&&(q.got[c.id]=(q.got[c.id]|0)+1)<3){shove(c,(c.x-q.x)/d*3,-3);hurt(c,ARM.light.D)}}
  return a>132},
 saw2(q){
  const a=++q.age;if(tread(q,q.d*4.3,12)==='wall'){carve(q.x+q.d*10,q.y-9,19,1);q.x+=q.d*3}else if(a%6===0)carve(q.x+q.d*6,q.y+3,9,1);
  for(const c of alive())if((c.id!==q.by||a>30)&&!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y+10)<30){q.hit.push(c.id);shove(c,q.d*4,-5.5*up());hurt(c,ARM.saw.D)}
  return a>135||gone2(q)},
 pulsar2(q){
  const a=++q.age;if(a===1)q.y-=22;if(a%34===20){carve(q.x,q.y,135,14,3);for(const c of alive()){const dx=c.x-q.x,dy=c.y-q.y,d=Math.hypot(dx,dy)||1;if(d>150)continue;shove(c,dx/d*4.6,dy/d*3-3);hurt(c,24*(1-d/260))}}return a>140},
 gas2(q){
  const a=++q.age;q.x+=S.wind*.9+q.d*.35;const y=ground(q.x)-34;q.y+=clamp(y-q.y,-1.2,1.2);
  for(const c of alive())if(Math.hypot(c.x-q.x,c.y-q.y)<72&&gap(c,'gas',56)){c.psn=3;c.pb=q.by;hurt(c,ARM.gas.D*.3)}
  return a>230},
 bee(q){
  const a=++q.age;if(a>330||q.y>S.wl)return true;if(a<18){q.vy+=.1;if(!solid(q.x+q.vx,q.y+q.vy)){q.x+=q.vx;q.y+=q.vy}else q.vy=-2;return}
  const[t,d]=closest(q,prey(q));if(!t)return true;if(d<17){hurt(t,ARM.bee.D);t.vy-=.4;return true}
  q.vx=clamp(q.vx+(t.x-q.x)/d*.5+rnd(.5,-.5),-4.6,4.6);q.vy=clamp(q.vy+(t.y-q.y)/d*.5+rnd(.5,-.5),-4.6,4.6);
  if(solid(q.x+q.vx*2,q.y+q.vy*2)){q.vy=-3.6;if(solid(q.x+q.vx,q.y+q.vy)){q.vx*=-.6;if(solid(q.x,q.y+q.vy))q.vy=2;return}}q.x+=q.vx;q.y+=q.vy},
 drop(q){
  if(++q.age>210||(q.n|0)>3||gone2(q))return true;
  if(q.s===undefined){q.u=(q.u??q.vy)+GR;q.v??=q.vx;if(solid(q.x+q.v,q.y+q.u)){q.s=q.v*.7;while(solid(q.x,q.y))q.y--}else{q.x+=q.v;q.y+=q.u}}
  else{const w=tread(q,q.s,5);if(w==='wall')q.s*=-.5;else q.s=clamp((q.s+slope(q)*.06)*.985,-6,6);if(Math.abs(q.s)<.12&&q.age>60)return true}
  const d=(q.s??q.v)<0?-1:1;for(const c of alive())if(Math.abs(c.x-q.x)<17&&Math.abs(c.y-q.y)<20&&S.f%4===q.age%4){q.n=(q.n|0)+1;c.ground=false;c.knock=true;c.vx=clamp(c.vx+d*1.9,-7,7);c.vy=Math.min(c.vy,-1.6)}},
 camel(q){
  q.age++;const d=q.d;q.x+=d*7;const y=ground(q.x)-2;q.y+=clamp(y-q.y,-16,16);
  for(const c of alive())if(c.id!==q.by&&(q.got[c.id]|0)<2&&!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<24&&c.y>q.y-60&&c.y<q.y+16){q.hit.push(c.id);q.got[c.id]=(q.got[c.id]|0)+1;shove(c,d*4.6,-4.8*up());hurt(c,ARM.caravan.D)}
  return d>0?q.x>W+60:q.x<-60},
 shock(q){
  const a=++q.age;if(tread(q,q.d*4.6,9)==='wall')return true;if(a%3===0)puff(q.x,q.y,3,E.edge[1],4);
  for(const c of alive())if(c.id!==q.by&&!q.hit.includes(c.id)&&Math.abs(c.x-q.x)<17&&Math.abs(c.y-q.y)<30){q.hit.push(c.id);shove(c,q.d*2,-6.6*up());hurt(c,ARM.hammer.D)}
  return a>95||gone2(q)},
 ringrock(q){
  const a=++q.age,r=30+a*1.15,h=q.h+a*.062;q.x=q.ox+Math.cos(h)*r;q.y=q.oy+Math.sin(h)*r*.8;if(a%5===0&&near(q.x,q.y,11))carve(q.x,q.y,14,1);
  for(const c of alive())if(c.id!==q.by&&(q.got[c.id]|0)<2&&!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<25){q.hit.push(c.id);q.got[c.id]=(q.got[c.id]|0)+1;shove(c,Math.cos(h)*5,-5);hurt(c,ARM.saturn.D)}
  return a>165},
 eagle(q){
  const a=++q.age,o=S.chars[q.on];if(a<34){q.x+=(o.x-q.x)*.16;q.y+=(o.y-24-q.y)*.16;return o.dead}
  if(a===34){if(o.dead)return true;mark(o.x,o.y,6,1,4);hurt(o,ARM.eagle.D)}
  if(!q.off&&!o.dead){const rise=a<104,x=o.x+(rise?q.d*.5:q.d*4.6),y=o.y-(rise?3.9:.4);if(!hits(x,o.y)&&x>14&&x<W-14)o.x=x;else if(!rise)q.off=1;if(!hits(o.x,y)&&y>-200)o.y=y;else if(rise)q.age=Math.max(a,103);
   o.ground=false;o.knock=true;o.vx=o.vy=0;o.jn=0;o.still=0;q.x=o.x;q.y=o.y-24;if(a>140||q.off){q.off=1;shove(o,q.d*3.4,1)}}
  else{q.x+=q.d*5;q.y-=7}return a>190},
 whale(q){
  const a=++q.age,T=128,u=2*a/T-1,yb=S.wl+80;q.x=q.gx+u*330*q.d;q.y=yb-(yb-q.gy)*(1-u*u);if(a%5===0&&near(q.x,q.y,40)){carve(q.x,q.y,42,1);shake(6)}if(a===4||a===T-6){mark(q.x,S.wl,7);}
  for(const c of alive())if(!q.hit.includes(c.id)&&Math.hypot(c.x-q.x,c.y-q.y)<58){q.hit.push(c.id);shove(c,q.d*3.4,-7*up());hurt(c,ARM.whale.D)}return a>T},
 roc(q){q.age++;q.x+=q.d*12;return q.age>130},
 locust(q){
  const a=++q.age;q.x+=q.d*2.2;const y=ground(q.x);q.y+=(y-30-q.y)*.1;if(a%7===0&&y<S.wl)carve(q.x+rnd(44,-44),ground(q.x+rnd(30,-30))+2,rnd(16,11),1);
  for(const c of alive())if(Math.abs(c.x-q.x)<62&&Math.abs(c.y-q.y-20)<75&&gap(c,'bug',20))hurt(c,ARM.locust.D*.32);return a>155},
 bubble(q){
  const a=++q.age;if(q.on===undefined){q.x+=q.a*3;q.y+=q.b*3;if(solid(q.x,q.y)||a>200||gone2(q)){mark(q.x,q.y,6,3,5);return true}
   const o=alive().find(c=>c.id!==q.by&&Math.hypot(c.x-q.x,c.y-q.y)<30);if(o){q.on=o.id;q.at=a;hurt(o,ARM.bubble.D)}return}
  const o=S.chars[q.on],k=a-q.at,x=o.x+S.wind*.9+q.a*.8,y=o.y-2.7;if(o.dead)return true;if(!hits(x,o.y)&&x>12&&x<W-12)o.x=x;const stop=hits(o.x,y);if(!stop)o.y=y;o.vx=o.vy=0;o.ground=false;o.knock=true;o.jn=0;o.still=0;q.x=o.x;q.y=o.y-4;
  if(k>118||stop&&k>20){mark(q.x,q.y,6,3,5);return true}},
 flamer(q){if(++q.age%2)for(let i=0;i<2;i++){const e=q.e+rnd(.16,-.16),v=rnd(7.4,3.4);S.shots.push(Object.assign(make('flame',q.x,q.y,q.d*Math.cos(e)*v,-Math.sin(e)*v),{ttl:rnd(130,80)}))}return q.age>22},
 fan(q){
  const a=++q.age,e=q.e-.62+a/44*1.24;q.vx=q.d*Math.cos(e);q.vy=-Math.sin(e);const r=ray(q.x,q.y,q.vx,q.vy,340,S.chars[q.by],0);if(a%4===0&&r.l<336)carve(r.x,r.y,7,1);
  for(const c of alive()){if(c.id===q.by||q.hit.includes(c.id))continue;const l=(c.x-q.x)*q.vx+(c.y-q.y)*q.vy;if(l>0&&l<r.l+12&&Math.abs((c.x-q.x)*q.vy-(c.y-q.y)*q.vx)<14){q.hit.push(c.id);shove(c,q.vx*4,-3.4);hurt(c,ARM.fan.D)}}return a>44},
 aurora(q){if(++q.age===56)for(const c of prey(q)){mark(c.x,c.y,6,2,0);shove(c,0,-2.6);hurt(c,ARM.aurora.D)}return q.age>118},
 sun(q){
  q.age++;q.x+=q.d*8.6;const y=above(q.x)+66;q.y+=clamp(y-q.y,-9,9);for(const c of alive())if(Math.abs(c.x-q.x)<620&&gap(c,'tan',34)&&sees(q.x,q.y+(solid(q.x,q.y)?60:0),c)){puff(c.x,c.y-10,6,'#ff9a3c',2);hurt(c,ARM.sun.D*(c.t===q.tm?.5:1))}
  return q.d>0?q.x>W+80:q.x<-80},
 stomp(q){
  const a=++q.age;if(!q.at){q.y=Math.min(q.y+25,q.ty);if(q.y<q.ty)return;q.at=a;carve(q.x-64,q.ty-4,24,8,q.x+64,q.ty-4);carve(q.x,q.ty,110,16,8);
   for(const c of alive()){const d=Math.abs(c.x-q.x);if(d<100&&c.y>q.ty-90&&c.y<q.ty+60){shove(c,(c.x<q.x?-1:1)*5,-5*up());hurt(c,ARM.stomp.D*(1-d/190))}}}
  else if(a>q.at+26)q.y-=15;return a>q.at+90},
 obelisk(q){
  q.age++;q.s=(q.s||9)+.5;q.y+=q.s;if(q.y<q.ty)return;boom(q.x,q.ty,ARM.obelisk);carve(q.x,q.ty+34,13,15,q.x,q.ty-96);lift(-3,1);return true},
 acidrain(q){const a=++q.age;q.x+=q.d*2.3;if(a>16&&a%8===0&&a<150){const x=clamp(q.x+rnd(34,-34),2,W-2);S.shots.push(make('drip',x,above(x),0,6))}return a>160},
 drum(q){if(++q.age%36===2){mark(q.x,q.y,6,5,2);for(const c of prey(q))if(Math.hypot(c.x-q.x,c.y-q.y)<420){shove(c,rnd(3.4,-3.4),-5.4*up());hurt(c,ARM.drum.D)}}return q.age>80}});

/* المقذوف الواحد يصير اثنين، ثم أربعة، ثم ثمانية */
const TICK={split(q){if(q.age%20||(q.g|0)>=ARM.split.split)return;q.g=(q.g|0)+1;const v=Math.hypot(q.vx,q.vy),h=Math.atan2(q.vy,q.vx),z=.2/q.g;S.shots.push(Object.assign(make('split',q.x,q.y,Math.cos(h+z)*v,Math.sin(h+z)*v,q.by,q.tm),{age:q.age,g:q.g}));q.vx=Math.cos(h-z)*v;q.vy=Math.sin(h-z)*v;SFX.tick()}};
const LAND={
 boomer(q){puff(q.x,q.y,6,'#c9803f',2)},
 hour(q){let y=q.y;for(let k=0;k<20&&solid(q.x,y+8);k++)y--;S.picks.push({x:clamp(q.x,4,W-4)|0,y:y|0,k:'hour',due:S.turn+1,by:q.by});SFX.plant();say('ستنفجر الساعة في نهاية دور الخصم',1800)},
 stake(q){const v=Math.hypot(q.vx,q.vy)||1,a=q.vx/v,b=q.vy/v,[o,d]=closest(q,alive().filter(c=>c.id!==q.by||q.age>14));if(o&&d<24){shove(o,a*4,b*3-3);hurt(o,ARM.stake.D);mark(q.x,q.y,6,0,4)}else{carve(q.x+a*8,q.y+b*8,5,15,q.x-a*34,q.y-b*34);lift(0,1)}},
 dice(q){const n=1+rnd(6)|0;S.parts.push({k:'txt',x:q.x,y:q.y-40,vx:0,vy:-.6,l:100,m:100,s:'🎲 '+n,c:'#ffd147'});boom(q.x,q.y,{R:24+n*16,D:24+n*12})},
 genie(q){
  const x=clamp(q.x,20,W-20),y=q.y,k=rnd(6)|0;mark(x,y,6,4,0);say(['أمطر الجني نيازك!','استدعى الجني عاصفة!','أطلق الجني إعصارًا!','فتح الجني ثقبًا أسود!','فجّر الجني نجمًا!','أشعل الجني السماء!'][k],1800);
  if(k===0)for(let i=0;i<7;i++){const u=x+rnd(110,-110);S.shots.push(make('rock',u,above(u),.6,6.5,-1,-1,10+i*11))}
  else if(k===1)S.shots.push(make('storm',x,ground(x),0,0,q.by,q.tm));
  else if(k===2){const[f]=closest(q,prey(q)),d=f&&f.x<x?-1:1;S.shots.push(Object.assign(make('tornado',x,ground(x),d*1.8,0,q.by,q.tm),{d}))}
  else if(k===3)S.shots.push(make('singular',x,y-16,0,0));else if(k===4)boom(x,y,{R:118,D:88,fx:9,pal:1});
  else{boom(x,y,{R:44,D:40});for(let i=0;i<20;i++){const h=i/20*TAU,v=rnd(9,5);S.shots.push(make('spark',x,y-6,Math.cos(h)*v,Math.sin(h)*v-2))}}}};

/* ما يمنع الاستخدام دون أن يستهلك السلاح */
const REFUSE={ebb:()=>S.wl>=760&&'الماء في أدنى مستوى له الآن',thief:()=>!loot().length&&'لا شيء يُسرق من حقيبة خصمك',spice:()=>S.hot&&'سلاحك التالي متبّل بالفعل'};
const loot=()=>ARMS.filter(a=>a.ammo<99&&S.ammo[1-S.cur][a.id]>0);
const muzzle=c=>{const[a,b]=dirOf(c);return[a,b,c.x+a*16,c.y-3+b*16]};
const push=(c,id,o)=>S.shots.push(Object.assign(make(id,c.x,c.y,0,0,c.id,c.t),{hit:[],d:c.face},o));
Object.assign(NOW,{
 caravan(c){const got={};for(let i=0;i<5;i++)push(c,'camel',{x:(c.face>0?-30:W+30)-c.face*i*64,y:H,got});SFX.launch('caravan');retreat(150)},
 bubble(c){const[a,b,x,y]=muzzle(c);push(c,'bubble',{x:x+a*14,y:y+b*14,a,b});SFX.launch('bubble');retreat(150)},
 sniper(c){const[a,b,x,y]=muzzle(c),r=ray(x,y,a,b,1800,c);mark(x,y,0,r.x,r.y);if(r.o){shove(r.o,a*4,b*4-2);hurt(r.o,ARM.sniper.D)}else if(r.l<1800&&r.y<S.wl)carve(r.x,r.y,7,1);retreat(150)},
 shotgun(c){const[,,x,y]=muzzle(c),e=c.el+sway(c),n={};for(let i=0;i<9;i++){const h=e+(i-4)*.075+rnd(.02,-.02),a=c.face*Math.cos(h),b=-Math.sin(h),r=ray(x,y,a,b,250,c);mark(x,y,i?3:4,r.x,r.y);if(r.o)n[r.o.id]=(n[r.o.id]|0)+1;else if(r.l<246&&r.y<S.wl)carve(r.x,r.y,8,1)}
  for(const id in n){const o=S.chars[id];shove(o,c.face*(2+n[id]*.6),-3);hurt(o,n[id]*ARM.shotgun.D)}retreat(150)},
 fan(c){const[,,x,y]=muzzle(c);push(c,'fan',{x,y,e:c.el+sway(c)});SFX.launch('fan');retreat(130)},
 hook(c){const[a,b,x,y]=muzzle(c),r=ray(x,y,a,b,440,c);mark(x,y,1,r.x,r.y);if(r.o){const d=Math.abs(r.o.x-c.x);shove(r.o,-Math.sign(a||1)*Math.min(8.5,d/36+1.5),-5.2*up());hurt(r.o,ARM.hook.D)}retreat(170)},
 chain(c){let p=c,far=430;const seen=[];for(let i=0;i<3;i++){const[o,d]=closest(p,alive(1-c.t).filter(o=>!seen.includes(o)));if(!o||d>far)break;carve(p.x,p.y-4,4,10,o.x,o.y);shove(o,Math.sign(o.x-p.x)*2,-3);hurt(o,ARM.chain.D*[1,.7,.5][i]);seen.push(o);p=o;far=300}if(!seen.length)mark(c.x,c.y,6,1,0);retreat(150)},
 flamer(c){const[a,b,x,y]=muzzle(c);push(c,'flamer',{x:x+a*8,y:y+b*8,e:c.el+sway(c)});SFX.launch('flamer');retreat(150)},
 bead(c){const[a,b,x,y]=muzzle(c);S.shots.push(make('bead',x,y,a*8.5,b*8.5,c.id,c.t));SFX.launch('bead');retreat(200)},
 saturn(c){const got={};for(let i=0;i<6;i++)push(c,'ringrock',{ox:c.x,oy:c.y-6,h:i*TAU/6,got});SFX.launch('saturn');retreat(120)},
 aurora(c){push(c,'aurora',{});SFX.launch('aurora');retreat(120)},
 sun(c){const d=c.x<W/2?-1:1;push(c,'sun',{x:d>0?-60:W+60,y:60,d});SFX.launch('sun');retreat(220)},
 sword(c){const[a,b]=dirOf(c);mark(c.x,c.y-3,5,a*100,b*100);c.kick=16;for(const o of alive()){const d=Math.hypot(o.x-c.x,o.y-c.y);if(o!==c&&d<58&&((o.x-c.x)*a+(o.y-c.y)*b)>d*.35){shove(o,a*6,Math.min(b*5,0)-3.4);hurt(o,ARM.sword.D)}}retreat(150)},
 hammer(c){for(const d of[-1,1])push(c,'shock',{x:c.x+d*12,y:c.y+R-2,d});carve(c.x,c.y+R,70,16,8);retreat(150)},
 leech(c){const[a,b,x,y]=muzzle(c),r=ray(x,y,a,b,370,c);mark(x,y,2,r.x,r.y);if(r.o){const h=r.o.hp;hurt(r.o,ARM.leech.D);const n=h-r.o.hp;if(n>0)gain(c,n);shove(r.o,-a*1.5,-2.4)}retreat(150)},
 carpet(c){c.dd=dirOf(c);c.dig=48;c.wing=1;SFX.launch('carpet')},
 martyr(c){boom(c.x,c.y,ARM.martyr,c);c.hp=0;settle()},
 gale(c){const d=c.face;carve(c.x,c.y,60,16,9,d);for(const o of alive()){if(o===c||[20,34,48,62].some(k=>solid(o.x-d*k,o.y-4)))continue;shove(o,d*4.8,-3*up());hurt(o,ARM.gale.D)}retreat(130)},
 drum(c){push(c,'drum',{});retreat(130)},
 thief(c){const got=[];for(let i=0;i<2;i++){const l=loot();if(!l.length)break;const a=l[rnd(l.length)|0];S.ammo[1-S.cur][a.id]--;S.ammo[S.cur][a.id]++;got.push(a.n)}mark(c.x,c.y,6,1,3);say('سُرق: '+got.join(' و'),2200);S.parts.push({k:'txt',x:c.x,y:c.y-34,vx:0,vy:-.5,l:110,m:110,s:'+ '+got.join(' + '),c:'#ffe58a'});retreat(90)},
 spice(c){S.hot=1;mark(c.x,c.y,6,0,0);say('سلاحك التالي أقوى بمقدار النصف',1700)},
 rally(c){alive(c.t).filter(o=>!o.npc).forEach((o,i)=>{const[f]=closest(o,alive(1-c.t));if(!f)return;let best=null,bd=1e9;for(const T of[26,38,52,68,86,106]){const vx=(f.x-o.x)/T,vy=(f.y-o.y+3)/T-GR*(T+1)/2,l=Math.hypot(vx,vy)||1,q=make('shell',o.x+vx/l*15,o.y-3+vy/l*15,vx,vy,o.id,o.t);if(l>17)continue;let r='';const p={...q};for(let k=0;k<200&&!r;k++)r=moveShot(p,true);const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<bd-8){bd=d;best=q}}if(best){best.wait=1+i*16;S.shots.push(best)}});SFX.launch('rally');retreat(160)},
 thorns(c){c.th=1;mark(c.x,c.y,6,5,4);retreat(60)},
 feast(c){for(const o of alive(c.t)){gain(o,20);o.psn=0;if(o.flu>0)o.flu=-1}mark(c.x,c.y,6,6,1);retreat(60)},
 supply(c){for(let i=0;i<4;i++)S.picks.push({x:clamp(c.x+(i-1.5)*62+rnd(14,-14),20,W-20)|0,y:Math.max(above(c.x)+8,c.y-190-i*26)|0,k:Math.random()<.4?'water':'sack'});SFX.launch('supply');retreat(200)},
 ebb(c){S.wl=Math.min(760,S.wl+75);mark(c.x,S.wl,7);say('انحسر الماء',1500);retreat(70)},
 tent(c){const x=c.x,y=c.y;carve(x-46,y-30,7,15,x,y-60);carve(x,y-60,7,15,x+46,y-30);lift();retreat(110)},
 bridge(c){const[a,b]=dirOf(c),x=c.x+c.face*4,y=c.y+R+7;carve(x,y,7,15,x+a*200,y+b*200);lift()}});

const TAP={
 eagle(c,x,y,o){push(c,'eagle',{on:o.id,x:o.x+(x<o.x?1:-1)*260,y:o.y-300,d:x===o.x?c.face:x<o.x?-1:1})},
 curse(c,x,y,o){mark(o.x,o.y,6,3,0);hurt(o,ARM.curse.D);o.hex=1},
 whale(c,x,y){const d=x<W/2?1:-1;push(c,'whale',{gx:x,gy:clamp(y,S.wl-600,S.wl-70),x:x-330*d,y:S.wl+80,d})},
 roc(c,x){const d=x<c.x?-1:1;push(c,'roc',{x:x-d*620,y:0,d});for(let i=0;i<6;i++){const u=clamp(x+d*(i-2.5)*54,3,W-3);S.shots.push(make('egg',u,above(u),d*.8,5,-1,-1,34+i*7))}},
 locust(c,x){const d=x<c.x?-1:1;push(c,'locust',{x:x-d*170,y:ground(x)-60,d})},
 stomp(c,x){push(c,'stomp',{x,y:-260,ty:ground(x)})},
 obelisk(c,x){push(c,'obelisk',{x,y:above(x)-60,ty:ground(x)})},
 acidrain(c,x){const d=x<c.x?-1:1;push(c,'acidrain',{x:x-d*185,y:ground(x),d})},
 pit(c,x){const y=ground(x);for(const o of alive())if(Math.abs(o.x-x)<44&&Math.abs(o.y-y)<60){o.ground=false;hurt(o,ARM.pit.D)}carve(x,y-6,34,8,x,Math.min(y+190,RULES.bed))},
 pillar(c,x){const y=ground(x);carve(x,y+20,22,15,x,y-100);lift(-4)},
 minefield(c,x){for(let i=0;i<4;i++){const u=clamp(x+(i-1.5)*58+rnd(12,-12),8,W-8)|0;S.picks.push({x:u,y:Math.max(above(u)+10,ground(u)-170)|0,k:'mine',arm:100,due:1,by:c.id})}}};

/* ---------- الإشارات: نوع 16 ---------- */
function signal([x,y,s,,x2,y2]){
  const p=pan(x),ln=(c,r,l)=>S.parts.push({k:'line',x,y,x2,y2,vx:0,vy:0,l,m:l,r,c});
  if(s===8){const A=ARMS[x2];if(A){S.flash={c:'#ff2f4a',l:14};say('إنذار! '+A.n,2400);SFX.siren()}return}if(s===9)return omen(x,y,x2);
  if(s===0){ln('#ff5a7c',4,26);spark(x2,y2,10,'#ffd98a',5);SFX.crack(p);shake(3)}
  else if(s===1){ln('#c98a52',4,34);spark(x2,y2,6,'#e8ebf2',4);SFX.hook(p)}
  else if(s===2){ln('#e2355b',7,40);S.parts.push(glow(x2,y2,60,'#ff5a7c',26),glow(x,y,60,'#ff5a7c',36));SFX.sip(p)}
  else if(s===3||s===4){ln('#ffd147',2.4,12);spark(x2,y2,3,'#ffe9a8',3);if(s===4){SFX.blast(p);shake(5)}}
  else if(s===5){const h=Math.atan2(y2,x2);for(let i=0;i<16;i++){const a=h-1+i/8,r=30+i%3*7;S.parts.push({k:'streak',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,vx:-Math.sin(a)*4,vy:Math.cos(a)*4,l:10+i,m:26,c:i%3?'#dff6ff':'#ffffff'})}SFX.slash(p)}
  else if(s===6){const c=HUES[x2&7];S.parts.push(glow(x,y,90,c,26),{k:'shock',x,y,vx:0,vy:0,l:24,m:24,r:56,c});spark(x,y,16,c,4);[SFX.magic,SFX.heal,SFX.drum,SFX.grab,SFX.slash,SFX.pop1][y2]?.(p)}
  else if(s===7){puff(x,y,34,E.liq[1],6);SFX.splash(E.shape==='cone',p)}
  else if(x2===8){S.parts.push({k:'wave',x,y,vx:0,vy:0,l:30,m:30,r:s});puff(x,y,40,E.edge[1],7);SFX.stomp(p);shake(s>90?20:9)}
  else if(x2===9){for(let i=0;i<60&&S.parts.length<CAP;i++)S.parts.push({k:'streak',x:cam.x+rnd(vw,-vw)/cam.z*.6,y:cam.y+rnd(vh,-vh)/cam.z*.5,vx:y2*rnd(16,9),vy:rnd(1,-1),l:rnd(60,30)|0,m:60,c:i%2?'#e8c890':E.edge[1]});SFX.gust(p);shake(7)}}
/* موجة بلا حفر: نوع 14 */
function ripple(x,y,r,k){const c=['#5fe0c4','#ffffff','#5a4bb0','#8f7fff'][k]||'#5fe0c4';for(const u of[1,.66,.36])S.parts.push({k:'shock',x,y,vx:0,vy:0,l:26,m:26,r:r*u*1.3,c});S.parts.push(glow(x,y,r*1.5,k===2?'#2a1c4a':c,20));if(k===2)puff(x,y,40,'#2a1c4a',6);if(k===1)puff(x,y,24,'#ffffff',5);SFX.pulse(pan(x),k)}

/* ---------- الرسم ---------- */
const stand=(id,x,y,s,f=1,a=0)=>{cx.save();cx.translate(x,y);cx.scale(f<0?-1:1,1);sprite(id,0,0,s,a);cx.restore()};
const trot=q=>calmMotion?0:Math.abs(Math.sin(q.age/3))*5;
Object.assign(LOOK,{
 ostrich2(q){const f=q.vx<0?-1:1,k=Math.sin(q.age/2.2)*9;cx.save();cx.translate(q.x,q.y-trot(q));cx.scale(f,1);line('#f0a99b',3,-2,-16,k,-7,k-2,0);line('#f0a99b',3,2,-16,-k,-7,-k-2,0);oval(0,-22,14,10,-.1,'#3a2a3a');oval(-13,-25,8,5,.6,'#fff1da');line('#f0a99b',4,9,-26,14,-38,13,-46);oval(15,-48,5,4,0,'#f0a99b');poly('#ffb02e',19,-50,27,-47,19,-46);oval(16,-49,1.4,1.4,0,'#241015');cx.restore()},
 scorp2(q){const[a,b]=normal(q.x,q.y,9),f=(q.vx*-b+q.vy*a)>=0?1:-1;cx.save();cx.translate(q.x,q.y);cx.rotate(Math.atan2(a,-b));cx.scale(f,1);const k=Math.sin(q.age/2)*2;for(const i of[-6,-1,4])line('#7a2f5a',2,i,-5,i+k,1);oval(0,-7,10,5,0,'#a8447a');line('#a8447a',4,-9,-8,-16,-16,-10,-24);poly('#9bf06a',-10,-28,-2,-22,-10,-20);line('#a8447a',3,8,-7,15,-11);oval(16,-11,3.6,2.8,0,'#7a2f5a');cx.restore()},
 snake2(q){const l=Math.hypot(q.vx,q.vy)||1,a=q.vx/l,b=q.vy/l;for(let i=9;i>=0;i--){const w=Math.sin((q.age-i*2)/3)*4;oval(q.x-a*i*7-b*w,q.y-b*i*7+a*w,8-i*.6,8-i*.6,0,i%2?'#3f8f4a':'#5fae46')}oval(q.x+a*3-b*3,q.y+b*3+a*3,1.8,1.8,0,'#ffd147');line('#e2355b',1.6,q.x+a*8,q.y+b*8,q.x+a*16,q.y+b*16)},
 snow2(q){const r=11+Math.min(1,q.age/170)*30;cx.save();cx.translate(q.x,q.y-r+3);cx.rotate(q.x/r);oval(0,0,r,r,0,'#cfe6f8');oval(-r*.25,-r*.25,r*.66,r*.62,0,'#fff');line('#a9c8e6',2.5,-r*.7,r*.2,0,r*.55,r*.6,r*.3);cx.restore()},
 turret2(q){line('#5a5670',4,q.x,q.y-12,q.x-11,q.y);line('#5a5670',4,q.x,q.y-12,q.x+11,q.y);oval(q.x,q.y-20,11,9,0,'#8f8aa8');oval(q.x,q.y-20,4,4,0,S.f%16<8?'#ff5a7c':'#ffd147');if(q.age%15<4&&q.age>40)shine(q.x,q.y-20,40,'#ffd147')},
 light2(q){const h=Math.max(0,q.age-30)*.062;stand('light',q.x,q.y-20,44);if(q.age>30)for(const s of[0,Math.PI]){const a=Math.cos(h+s),b=Math.sin(h+s),r=ray(q.x+a*6,q.y-30+b*6,a,b,430,null,0);cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=.3;line('#ffd147',26,q.x,q.y-30,r.x,r.y);cx.globalAlpha=.7;line('#ffe9a8',9,q.x,q.y-30,r.x,r.y);cx.restore();line('#fff',3,q.x,q.y-30,r.x,r.y);shine(r.x,r.y,40,'#ffd147')}},
 saw2(q){cx.save();cx.translate(q.x,q.y-13);cx.rotate(q.age*.6*(q.vx<0?-1:1));sprite('saw',0,0,40,0);cx.restore()},
 pulsar2(q){const k=1-(q.age+14)%34/34;shine(q.x,q.y,70+k*60,'#6a4fff');shine(q.x,q.y,34,'#dfe0ff');oval(q.x,q.y,9+k*4,9+k*4,0,'#fff');for(let i=0;i<4;i++){const a=q.age/22+i*TAU/4;line('#dfe0ff',2,q.x+Math.cos(a)*14,q.y+Math.sin(a)*14,q.x+Math.cos(a)*(26+k*14),q.y+Math.sin(a)*(26+k*14))}},
 gas2(q){cx.globalAlpha=Math.min(1,q.age/20,(232-q.age)/40)*.6;for(let i=0;i<9;i++){const a=i*TAU/9+q.age/70,r=i%3?42:20;oval(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r*.62,30+Math.sin(q.age/14+i)*4,26,0,['#7a4fae','#8f5fc4','#a87fd8'][i%3])}cx.globalAlpha=1;oval(q.x-12,q.y-6,4,6,0,'#241015');oval(q.x+12,q.y-6,4,6,0,'#241015')},
 bee(q){const w=S.f%4<2?6:3,f=q.vx<0?-1:1;oval(q.x-2,q.y-5,3,w,.3,'#dff6ffb0');oval(q.x+2,q.y-5,3,w,-.3,'#dff6ffb0');oval(q.x,q.y,6,4,0,'#ffd147');line('#241015',1.8,q.x-1,q.y-3.4,q.x-1,q.y+3.4);line('#241015',1.8,q.x+2.4*f,q.y-3,q.x+2.4*f,q.y+3)},
 drop(q){oval(q.x,q.y-4,8,6,0,E.liq[1]);oval(q.x-2,q.y-6,3,2,0,'#ffffffb0')},
 pellet(q){const l=Math.hypot(q.vx,q.vy)||1;line('#ffd147',3.4,q.x-q.vx/l*14,q.y-q.vy/l*14,q.x,q.y)},
 camel(q){const f=q.vx<0?-1:1,k=Math.sin(q.age/2.6)*8;cx.save();cx.translate(q.x,q.y-trot(q));cx.scale(f,1);for(const[x,s]of[[-14,k],[-8,-k],[12,-k],[17,k]])line('#b87a3a',4,x,-22,x+s*.6,-10,x+s,0);oval(0,-28,22,11,0,'#d99a52');oval(-3,-38,10,9,0,'#d99a52');poly('#cf1f47',-14,-38,8,-38,12,-24,-16,-24);line('#ffd147',2,-15,-28,11,-28);line('#d99a52',7,18,-30,27,-38,29,-48);oval(33,-50,8,5,.1,'#d99a52');oval(33,-52,1.5,1.5,0,'#241015');cx.restore()},
 shock(q){for(let i=0;i<4;i++){const h=26-i*6;poly(i%2?E.edge[0]:E.bands[1],q.x-10+i*5,q.y+2,q.x-4+i*5+Math.sin(q.age+i)*3,q.y-h,q.x+4+i*5,q.y+2)}},
 ringrock(q){shine(q.x,q.y,34,'#ffe9c8');cx.save();cx.translate(q.x,q.y);cx.rotate(q.age/8);poly('#a9a6ba',-12,-3,-6,-12,6,-11,13,-2,7,11,-7,10);oval(-2,-3,4,3,0,'#7d7a96');cx.restore()},
 eagle(q){const w=Math.sin(S.f/4)*16,f=q.vx<0?-1:1;cx.save();cx.translate(q.x,q.y-8);cx.scale(f,1);poly('#6b4a34',-4,-4,-26,-16-w,-52,-4-w,-28,0,-6,6);poly('#8a6040',4,-4,26,-16-w,52,-4-w,28,0,6,6);oval(0,0,14,9,0,'#54382a');poly('#54382a',-12,0,-26,6,-12,7);oval(13,-6,7,6,0,'#fff1da');poly('#ffb02e',18,-7,27,-3,18,-2);oval(15,-7,1.4,1.4,0,'#241015');line('#ffb02e',3,-3,8,-5,17);line('#ffb02e',3,4,8,6,17);cx.restore()},
 whale(q){const a=Math.atan2(q.vy,q.vx),f=q.vx<0?-1:1;cx.save();cx.translate(q.x,q.y);cx.rotate(a);cx.scale(1,f);const t=Math.sin(S.f/6)*8;poly('#2f6fa8',-56,-6,-92,-30+t,-84,0+t*.5,-94,24+t,-54,10);oval(0,0,66,34,0,'#2f6fa8');oval(6,12,56,22,0,'#cfe6f4');oval(2,-4,62,27,0,'#2f6fa8');for(let i=0;i<4;i++)line('#9fc4de',2,20+i*9,15,34+i*9,12);oval(42,-4,4,4.5,0,'#12203a');oval(43.5,-5.5,1.4,1.4,0,'#fff');poly('#255a8c',6,14,-6,42,-22,38,-14,12);cx.restore()},
 roc(q){const y=topY()+64/cam.z,w=Math.sin(S.f/7)*26,f=q.vx<0?-1:1;cx.save();cx.translate(q.x,y);cx.scale(f*1.5,1.5);poly('#8a3a5a',-6,-6,-60,-30-w,-120,-8-w*1.4,-62,4-w*.4,-10,12);poly('#a84a6e',6,-6,60,-30-w,120,-8-w*1.4,62,4-w*.4,10,12);oval(0,2,32,14,0,'#6a2a48');poly('#6a2a48',-26,0,-58,12,-26,14);oval(32,-6,13,10,0,'#e2a0b4');poly('#ffb02e',42,-9,60,-1,42,2);oval(36,-8,2,2,0,'#241015');cx.restore()},
 locust(q){for(let i=0;i<42;i++){const a=i*2.4+S.f/(5+i%4),r=16+(i*17)%58,x=q.x+Math.cos(a)*r*1.1,y=q.y+Math.sin(a*1.3)*r*.62;line(i%3?'#7fae3a':'#4f7a24',3,x-3,y,x+3,y-1.5);if((S.f+i)%3)line('#dff2c8a0',1.4,x,y-1,x-3,y-6)}},
 bubble(q){const r=26+Math.sin(S.f/9)*1.5;oval(q.x,q.y,r,r,0,'#8fe0f038');cx.strokeStyle='#dff6ff';cx.lineWidth=2.4;cx.beginPath();cx.arc(q.x,q.y,r,0,TAU);cx.stroke();oval(q.x-10,q.y-12,6,3.5,-.6,'#ffffffd0')},
 flamer(){},drum(){},
 fan(q){const l=Math.hypot(q.vx,q.vy)||1,a=q.vx/l,b=q.vy/l,r=ray(q.x,q.y,a,b,340,null,0);cx.save();cx.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const h=Math.atan2(b,a)+(a<0?1:-1)*-.09*i;cx.globalAlpha=.5-i*.11;line(HUES[i*2],10,q.x,q.y,q.x+Math.cos(h)*r.l,q.y+Math.sin(h)*r.l)}cx.restore();line('#fff',4,q.x,q.y,r.x,r.y);shine(r.x,r.y,44,'#ffd147')},
 aurora(q){const k=Math.min(1,q.age/30,(118-q.age)/30),t=topY(),w=vw/cam.z;cx.save();cx.globalCompositeOperation='lighter';for(let j=0;j<4;j++){cx.globalAlpha=k*.34;cx.fillStyle=['#5fe0c4','#9bf06a','#c77fff','#7fb0ff'][j];cx.beginPath();const y0=t+(60+j*34)/cam.z;cx.moveTo(cam.x-w/2,y0);for(let i=0;i<=16;i++)cx.lineTo(cam.x-w/2+w*i/16,y0+Math.sin(i*.7+S.f/26+j)*26);for(let i=16;i>=0;i--)cx.lineTo(cam.x-w/2+w*i/16,y0+150/cam.z+Math.sin(i*.9+S.f/20+j*2)*40);cx.fill()}cx.restore()},
 sun(q){shine(q.x,q.y,320,'#ff9a3c',.8);shine(q.x,q.y,130,'#ffe07a');for(let i=0;i<12;i++){const a=i*TAU/12+S.f/60,r=50+Math.sin(S.f/6+i)*7;line('#ffb02e',5,q.x+Math.cos(a)*42,q.y+Math.sin(a)*42,q.x+Math.cos(a)*r*1.25,q.y+Math.sin(a)*r*1.25)}oval(q.x,q.y,36,36,0,'#ffd147');oval(q.x-4,q.y-4,24,24,0,'#fff0a8')},
 stomp(q){const t=Math.min(topY()-40,q.y-300);poly('#c98a52',q.x-34,t,q.x+34,t,q.x+30,q.y-70,q.x-30,q.y-70);oval(q.x,q.y-70,34,30,0,'#c98a52');poly('#b87a42',q.x-40,q.y-62,q.x+40,q.y-62,q.x+84,q.y-6,q.x-84,q.y-6);oval(q.x-36,q.y-18,46,22,0,'#d99a62');oval(q.x+36,q.y-18,46,22,0,'#d99a62');poly('#8a5232',q.x-84,q.y-6,q.x+84,q.y-6,q.x+78,q.y+4,q.x-78,q.y+4);line('#8a5232',4,q.x,q.y-46,q.x,q.y-4)},
 obelisk(q){poly('#e0b878',q.x-13,q.y,q.x-10,q.y-96,q.x,q.y-118,q.x,q.y);poly('#b88a4f',q.x+13,q.y,q.x+10,q.y-96,q.x,q.y-118,q.x,q.y);for(let i=0;i<4;i++)line('#7a5230',2,q.x-6,q.y-22-i*18,q.x+5,q.y-22-i*18)},
 acidrain(q){const y=Math.max(topY()+66/cam.z,Math.min(q.y-420,above(q.x)+500)),n=Math.sin(S.f/16)*4;for(const[x,h,w,c]of[[-70,4,52,0],[70,6,54,0],[-26,-14,56,1],[34,-12,52,1],[0,8,78,2]])oval(q.x+x+n,y+h,w*Math.min(1,q.age/16),24,0,['#4f7a34','#7fae4a','#94c45a'][c])}});
const HOURS=p=>{const t=calmMotion?0:Math.sin(S.f/7)*.06;cx.save();cx.translate(p.x,p.y-6);cx.rotate(t);shine(0,0,46+Math.sin(S.f/9)*8,'#ff9a3c',.7);sprite('hour',0,0,34,0);cx.restore()};
/* ما على اليربوع من أثر، داخل إحداثياته */
function marks(c){
  if(c.psn){cx.globalAlpha=.32;oval(0,-3,15,17,0,'#7fd03a');cx.globalAlpha=1;for(let i=0;i<3;i++){const t=(S.f/50+i/3)%1;oval(-10+i*10,-22-t*18,2.8*(1-t*.5),2.8*(1-t*.5),0,'#9bf06a')}}
  ill(c);
  if(c.root){for(let i=0;i<4;i++){const a=i*Math.PI/4;line('#ffffffd0',1.3,-Math.cos(a)*22,-3-Math.sin(a)*22,Math.cos(a)*22,-3+Math.sin(a)*22)}cx.strokeStyle='#ffffffc0';cx.lineWidth=1.2;for(const r of[8,15,21]){cx.beginPath();for(let i=0;i<=8;i++)cx.lineTo(Math.cos(i*Math.PI/4)*r,-3+Math.sin(i*Math.PI/4)*r);cx.stroke()}}
  if(c.diz)for(let i=0;i<3;i++){const a=S.f/16+i*TAU/3;oval(5+Math.cos(a)*16,-36+Math.sin(a)*4,3.2,3.2,0,i?'#6a5be0':'#2a1c4a')}
  if(c.hex){const y=-50+Math.sin(S.f/20)*2;oval(0,y,9,5.5,0,'#fff');oval(0,y,4.6,4.6,0,'#1f6fc4');oval(0,y,2,2.6,0,'#0f1f4a')}
  if(c.th)for(let i=0;i<9;i++){const a=-Math.PI*(.02+i*.12);line('#5a3a2a',3,Math.cos(a)*15,-4+Math.sin(a)*17,Math.cos(a)*24,-4+Math.sin(a)*27)}}

/* ---------- الأصوات ---------- */
Object.assign(SFX,{
 gun(p=0){play('shot',{v:.3,rate:rr(1.5,1.8),pan:p})},tick(){play('tek',{v:.2,rate:1.8})},
 crack(p=0){play('shot',{v:.9,rate:1.5,pan:p,rev:.5});play('whoosh',{v:.4,rate:2.4,pan:p})},blast(p=0){play('cannon',{v:.7,rate:1.25,pan:p});play('shot',{v:.6,rate:.8,pan:p,rev:.3})},
 hook(p=0){play('whoosh',{v:.6,rate:1.7,pan:p});play('tek',{t:.12,v:.5,rate:.8,pan:p})},sip(p=0){play('suck',{v:.7,rate:1.2,pan:p,rev:.3});play('wub',{v:.3,rate:1.2,pan:p})},
 slash(p=0){play('whoosh',{v:.7,rate:2,pan:p});play('tek',{t:.06,v:.35,rate:1.5,rev:.5,pan:p})},grab(p=0){play('sand',{v:.5,rate:1.2,pan:p});play('yay',{t:.12,v:.2,rate:1.3})},
 magic(p=0){tune('dfaD',.05,{v:.3,rev:.9});play('rise',{v:.2,rate:1.6,pan:p,rev:.7})},drum(p=0){play('dum',{v:1,rate:.8,pan:p,rev:.3});play('tek',{t:.16,v:.6,pan:p});play('tek',{t:.26,v:.6,pan:p})},
 pop1(p=0){play('boom00',{v:.25,rate:2.2,pan:p});play('splash',{v:.25,rate:1.8,pan:p})},pulse(p=0,k=0){play('throb',{v:.75,rate:k===2?.7:1.1,pan:p,rev:.6});play(k===1?'whoosh':'surge',{v:.4,rate:1.6,pan:p})},
 stomp(p=0){play('slam',{v:1,rate:.7,pan:p,rev:.4});play('quake',{v:.6,rate:.9,pan:p});play('debris',{t:.15,v:.5,pan:p})},gust(p=0){play('gale',{v:.95,rate:.8,rev:.3});play('surge',{v:.5,rate:1.4,pan:p})}});
/* صوت الإطلاق لكل سلاح، وصوته ما دام يتحرك */
const CRY={
 ostrich(){play('whoosh',{v:.5});play('yip2',{v:.5,rate:.6,rev:.3})},scorp(){play('whoosh',{v:.5,rate:1.3});play('tek',{v:.3,rate:2})},snake(){play('sizzle',{v:.55,rate:1.6});play('whoosh',{v:.4})},hive(){play('whoosh',{v:.5});play('ufo',{v:.12,rate:2.6})},
 eagle(){[0,.2].forEach(t=>play('yip1',{t,v:.5,rate:1.3,rev:.9}));play('whoosh',{t:.3,v:.6,rate:.8})},whale(){play('growl',{v:.7,rate:.5,rev:.9});play('surge',{t:.2,v:.7,rate:1.1})},roc(){play('roar',{v:.6,rate:1.5,rev:.8});play('gale',{v:.5,rate:1.2})},
 caravan(){play('growl',{v:.6,rate:.8,rev:.4});play('quake',{v:.4,rate:1.4})},locust(){play('sizzle',{v:.5,rate:1.8});play('gale',{v:.3,rate:1.6})},bubble(){play('wub',{v:.4,rate:1.8});play('splash',{v:.25,rate:1.7})},
 boomer(){play('whoosh',{v:.8,rate:.9});play('whoosh',{t:.25,v:.5,rate:1.1})},snow(){play('whoosh',{v:.5,rate:.8});play('ice',{v:.25,rate:1.3})},balloon(){play('wub',{v:.35,rate:2.2});play('yay',{v:.15})},rubber(){play('wub',{v:.5,rate:2});play('shot',{v:.4,rate:1.5})},
 split(){play('shot',{v:.6,rate:1.2});play('pipe',{v:.3,rate:1.2})},ghost(){play('wail',{v:.4,rate:.7,rev:1});play('whoosh',{v:.35,rate:.6,rev:.8})},stake(){play('whoosh',{v:.7,rate:1.6});play('thud',{v:.4})},skin(){play('whoosh',{v:.5});play('splash',{v:.4,rate:1.4})},
 light(){play('shot',{v:.5,rate:.8});play('rise',{v:.25,rate:1.3})},pulse(){play('throb',{v:.5,rate:1.4,rev:.5});play('shot',{v:.4})},fan(){play('beam',{v:.8,rate:1.4});play('rise',{v:.3,rate:2})},flamer(){play('fire',{v:1,rate:1.2});play('roar',{v:.2,rate:2})},
 bead(){play('pew',{v:.55,rate:.7,rev:.5})},pellet(){SFX.gun()},saturn(){play('rise',{v:.4,rate:.9,rev:.7});play('quake',{v:.4,rate:1.5})},pulsar(){play('throb',{v:.6,rate:1.8,rev:.7});play('shot',{v:.4,rate:.7})},aurora(){tune('dfaDFA',.09,{v:.3,rev:1});play('rise',{v:.2,rate:.7,rev:1})},sun(){play('fire',{v:.8,rate:.6});play('rise',{v:.35,rate:.6,rev:.6})},
 stomp(){play('fall',{v:.35,rate:.6,rev:.4})},obelisk(){play('fall',{v:.3,rate:.8,rev:.4})},acidrain(){play('gale',{v:.4,rate:.7});play('sizzle',{t:.3,v:.5,rate:.9})},pit(){play('suck',{v:.6,rate:.7});play('sand',{v:.8,rate:.6})},gas(){play('whoosh',{v:.5});play('sizzle',{v:.3,rate:.6})},
 carpet(){play('whoosh',{v:.7,rate:.6});tune('dga',.07,{v:.25,rev:.8})},web(){play('whoosh',{v:.6,rate:1.9})},ink(){play('splash',{v:.4,rate:.7});play('whoosh',{v:.4})},curse(){play('throb',{v:.5,rate:.8,rev:.8})},dice(){[0,.07,.15].forEach((t,i)=>play('tek',{t,v:.45,rate:1+i*.2}));play('whoosh',{v:.4})},genie(){play('whoosh',{v:.5});play('ice',{v:.2,rate:1.4,rev:.9,syn:1})},
 rally(){play('whistle',{v:.4,rate:1.3,rev:.6});play('dum',{t:.1,v:.7})},supply(){play('gale',{v:.3,rate:1.3});tune('dfa',.08,{v:.25})},pillar(){play('quake',{v:.7,rate:1.3})},minefield(){play('fall',{v:.2,rate:1.2});play('tek',{v:.3})}};
const BUZZ={
 ostrich2:[9,o=>play('sand',{...o,v:.3,rate:1.4})],scorp2:[10,o=>play('tek',{...o,v:.14,rate:2.4})],snake2:[14,o=>play('crunch',{...o,v:.4,rate:.9})],snow2:[14,o=>play('thud',{...o,v:.3,rate:.8})],light2:[24,o=>play('beam',{...o,v:.4,rate:1.1})],saw2:[12,o=>play('crunch',{...o,v:.5,rate:1.7})],gas2:[50,o=>play('sizzle',{...o,v:.2,rate:.5})],bee:[70,o=>play('ufo',{...o,v:.05,rate:3})],
 camel:[20,o=>play('thud',{...o,v:.35,rate:1.1})],shock:[9,o=>play('thud',{...o,v:.5,rate:.8})],ringrock:[40,o=>play('whoosh',{...o,v:.3,rate:.7})],whale:[40,o=>play('surge',{...o,v:.5,rate:1.2})],roc:[30,o=>play('gale',{...o,v:.4,rate:1.1})],locust:[22,o=>play('sizzle',{...o,v:.35,rate:2})],bubble:[44,o=>play('wub',{...o,v:.12,rate:2.4})],sun:[26,o=>play('fire',{...o,v:.6,rate:.7})],acidrain:[40,o=>play('sizzle',{...o,v:.3,rate:.8})],drop:[90,o=>play('splash',{...o,v:.12,rate:1.6})]};
for(const k in BUZZ)HUM[k]=BUZZ[k][0];
HUGE.push('whale','roc','stomp','sun','locust','acidrain','camel');
/* ما لا يحتاج إلى خط تصويب */
const BLUNT=['whirl','quake','flood','mine','heal','shield','roar','gravity','tsunami','caravan','chain','saturn','aurora','sun','hammer','martyr','gale','drum','thief','spice','rally','thorns','feast','supply','ebb','tent'];
