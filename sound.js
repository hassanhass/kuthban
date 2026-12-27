/* كثبان: محرك الصوت. المؤثرات تسجيلات حقيقية من samples.js، وأصوات اليرابيع والعود والدربكة وما لا تسجيل له محسوبة هنا.
   الوصفات (RECIPE) تُحسب مرة واحدة ثم تُشغَّل بطبقات وسرعات مختلفة، وتحل محل أي تسجيل لم يُحمَّل بعد. فيها حضور قوي بين 200 و4000 هرتز لأن سماعة الجوال لا تُخرج ما تحتها. */
let ac=null,bus,verb,vg,amb,white,brown,muted=false,ambient=null;
const rr=(a,b)=>a+Math.random()*(b-a),nz=()=>Math.random()*2-1,bank={},pick1=a=>a[Math.random()*a.length|0];

/* ---------- الحساب ----------
   كل ما يلزم داخل دالة واحدة لتعمل كما هي في خيط منفصل (Worker) فلا تتقطع اللعبة أثناء التحضير */
function DSP(){
const rr=(a,b)=>a+Math.random()*(b-a),nz=()=>Math.random()*2-1,PI2=Math.PI*2;
const reso=(f,q,n)=>{const r=Math.exp(-Math.PI*f/q/n),c=2*r*Math.cos(PI2*f/n),k=(1-r*r)*.7;let a=0,b=0;return x=>{const y=k*x+c*a-r*r*b;b=a;a=y;return y}};
const sweep=n=>{let lo=0,ba=0;return(x,f,q)=>{const k=2*Math.sin(Math.PI*Math.min(f,n/7)/n);lo+=k*ba;const hi=x-lo-ba/q;ba+=k*hi;return ba}};
const run=(L,R,n,f)=>{for(let i=0;i<L.length;i++)f(i,i/n,i/L.length)};
/* انفجار: طقطقة أولى، جسم مضطرب يهبط تردده، هدير طويل، ضربة عميقة مشبّعة، ثم حطام يتساقط */
function blast(L,R,n,k){
  const len=L.length,sub=new Float32Array(len);let ph=0;for(let i=0;i<len;i++){const t=i/n,f=44+(210-70*k)*Math.exp(-t*(15-8*k));ph+=PI2*f/n;sub[i]=Math.tanh(Math.sin(ph)*3.4)*Math.exp(-t*(6.5-3.8*k))}
  for(const d of[L,R]){let a=0,l1=0,l2=0,br=0,hp=0,turb=1,goal=1,left=0,c1=1,c2=1,re=rr(.02,.035),re2=rr(.055,.09);const mid=reso(rr(330,460),2.2,n);
    for(let i=0;i<len;i++){const t=i/n,w=nz();
      if(!(i&31)){a=1-Math.exp(-PI2*(230+(7200-1800*k)*Math.exp(-t*(8.5-5*k)))/n);c1=Math.exp(-t*150)+(t>re?.75*Math.exp(-(t-re)*95):0)+(t>re2?.5*Math.exp(-(t-re2)*60):0);c2=Math.exp(-t*(4.6-3.2*k))}
      if(--left<=0){left=n/rr(16,46);goal=rr(.35,1.5)}turb+=(goal-turb)*.0016;
      l1+=a*(w-l1);l2+=a*(l1-l2);hp=w-l1;br=(br+.02*w)/1.02;
      d[i]=Math.tanh((hp*c1*.6+l2*turb*c2*3.4+mid(l1)*c2*turb*3.6+br*c2*(2.4+3*k)+sub[i]*.55)*1.8)}}
  for(let g=10+k*46|0;g--;){const s=(.1+Math.random()**1.6*.7)*len|0,f=rr(420,3600),q=reso(f,rr(3,12),n),m=n*rr(.015,.07)|0,v=rr(.05,.24)*(1-s/len),p=Math.random();for(let i=0;i<m&&s+i<len;i++){const y=q(nz())*Math.exp(-i/m*5)*v*4;L[s+i]+=y*(1-p);R[s+i]+=y*p}}
}
/* وتر عود مزدوج (كاربلس–سترونغ) مع رنين الصندوق */
const string=f=>[1.7,(L,R,n)=>{for(const[d,m]of[[L,1],[R,1.003]]){const N=n/(f*m)-.5,z=Math.floor(N),fr=N-z,b=new Float32Array(z+1),B1=reso(210,3,n),B2=reso(430,4,n);let l=0,p=0,v=0;for(let i=0;i<=z;i++){l+=.5*(nz()-l);b[i]=l}for(let i=0;i<=z;i++)b[i]-=.6*b[(i+z*.2|0)%(z+1)];
  for(let i=0;i<d.length;i++){const y=b[p]*fr+b[(p+1)%(z+1)]*(1-fr);b[p]=.4975*(y+v);v=y;p=(p+1)%(z+1);d[i]=y+B1(y)*1.6+B2(y)*1.1+(i<n*.006?nz()*.12:0)}}}];
/* صوت يربوع: نبرة تنزلق عبر رنينَي فم صغير */
const squeak=(f0,f1,f2,d,wob=0)=>[d,(L,R,n)=>{const a=reso(1350,5,n),b=reso(2900,7,n),c=reso(4300,8,n);let ph=0;run(L,R,n,(i,t,u)=>{const f=(u<.22?f0+(f1-f0)*u/.22:f1+(f2-f1)*((u-.22)/.78))*(1+wob*Math.sin(t*PI2*24));ph+=f/n;const x=(2*(ph%1)-1)*.55+Math.sin(PI2*ph)*.6,e=Math.min(1,u*18)*(1-u)**1.2;L[i]=R[i]=(a(x)*1.3+b(x)+c(x)*.5+x*.2+nz()*.03)*e})}];
/* ضجيج يمر بمرشّح متحرك: f وv دالتان في الزمن النسبي */
const wind=(secs,f,v,q=1.4,low=0)=>[secs,(L,R,n)=>{for(const d of[L,R]){const s=sweep(n);let b=0;for(let i=0;i<d.length;i++){const u=i/d.length,w=nz();b=(b+.02*w)/1.02;d[i]=s(low?b*5:w,f(u,i/n),q)*v(u,i/n)}}}];
const arch=(u,a=.2)=>u<a?u/a:((1-u)/(1-a))**1.5;
const RECIPE={
  dum:[.55,(L,R,n)=>{let p=0;const b=reso(240,3,n);run(L,R,n,(i,t)=>{p+=PI2*(92+75*Math.exp(-t*42))/n;const c=nz()*Math.exp(-t*170);L[i]=R[i]=Math.tanh(Math.sin(p)*Math.exp(-t*9)*2)+b(c)*2.2+c*.25})}],
  tek:[.28,(L,R,n)=>{const a=reso(920,9,n),b=reso(1730,10,n),c=reso(3400,4,n);run(L,R,n,(i,t)=>{const x=nz()*Math.exp(-t*(t<.004?0:120));L[i]=R[i]=(a(x)*1.2+b(x)+c(x)*1.3)*Math.exp(-t*16)})}],
  thud:[.3,(L,R,n)=>{let l=0,p=0;run(L,R,n,(i,t)=>{l+=.09*(nz()-l);p+=PI2*(150*Math.exp(-t*18)+58)/n;L[i]=R[i]=Math.tanh(l*7*Math.exp(-t*26)+Math.sin(p)*Math.exp(-t*19)*1.5)})}],
  sand:[.13,(L,R,n)=>{const a=reso(1500,1.4,n);run(L,R,n,(i,t,u)=>{const x=nz()*(Math.random()<.35?1:.25)*Math.exp(-u*5)*Math.min(1,u*12);L[i]=R[i]=a(x)+x*.12})}],
  crunch:[.34,(L,R,n)=>{for(const d of[L,R]){let l=0,g=0;for(let i=0;i<d.length;i++){const t=i/n;if(Math.random()<.012)g=rr(.4,1.4);g*=.985;l+=.24*(nz()-l);d[i]=Math.tanh(l*g*7*Math.exp(-t*8))}}}],
  shot:[.5,(L,R,n)=>{let p=0;const s=sweep(n);run(L,R,n,(i,t)=>{p+=PI2*(62+330*Math.exp(-t*34))/n;const w=nz();L[i]=R[i]=Math.tanh(Math.sin(p)*Math.exp(-t*13)*2.4+w*Math.exp(-t*95)*.9+s(w,700+5200*Math.exp(-t*16),1.1)*Math.exp(-t*12)*1.1)})}],
  cannon:[.9,(L,R,n)=>blast(L,R,n,.12)],
  whoosh:wind(.65,u=>500+2600*arch(u,.35),u=>arch(u,.3)*2.4,1.6),
  fall:[1.5,(L,R,n)=>{let p=0;run(L,R,n,(i,t,u)=>{p+=PI2*(1750-1150*u)*(1+.012*Math.sin(t*38))/n;L[i]=(Math.sin(p)+.3*Math.sin(p*2))*Math.min(1,u*5)*(1-u*.3)*(u>.97?(1-u)/.03:1)*.6+nz()*.03*u;R[i]=L[i]})}],
  splash:[1.3,(L,R,n)=>{for(const d of[L,R]){const s=sweep(n);let l=0;for(let i=0;i<d.length;i++){const t=i/n,w=nz();l+=.05*(w-l);d[i]=s(w,700+2900*Math.exp(-(((t-.16)/.17)**2)),.9)*(Math.exp(-t*4.4)*Math.min(1,t*50))*1.5+l*6*Math.exp(-t*11)}for(let g=22;g--;){const s0=rr(.12,1)*n|0,f=rr(420,1100),m=n*rr(.03,.09)|0,v=rr(.05,.2);let p=0;for(let i=0;i<m&&s0+i<d.length;i++){p+=PI2*f*(1+i/m*1.1)/n;d[s0+i]+=Math.sin(p)*v*Math.sin(i/m*Math.PI)}}}}],
  sizzle:wind(1.6,(u,t)=>2400+1500*Math.sin(t*31),(u,t)=>Math.exp(-u*3.2)*(Math.random()<.02?3.5:1.2),.9),
  thunder:[4,(L,R,n)=>{for(const d of[L,R]){const hit=[0,.03,.07,.12].map(t=>[t+rr(0,.012),rr(.6,1),70]).concat([...Array(9)].map((_,i)=>[.16+i*.3+rr(0,.22),rr(.35,1)*(1-i/11),4]));let l=0,m=0,e=0,c=0,a=0;for(let i=0;i<d.length;i++){const t=i/n,w=nz();if(!(i&15)){e=c=0;for(const[s,v,k]of hit)if(t>s){const x=v*Math.exp(-(t-s)*k);k>9?c+=x:e+=x*Math.min(1,(t-s)*30)}a=.045+.17*Math.exp(-t*1.7)}l+=a*(w-l);m+=a*(l-m);d[i]=Math.tanh(w*c*.95+(l*3+m*5)*e*1.5)*(1-t/4)}}}],
  arc:[.34,(L,R,n)=>{for(const d of[L,R]){let g=0,p=0;const h=reso(3100,2,n);for(let i=0;i<d.length;i++){const t=i/n;if(Math.random()<.006)g=1;g*=.992;p+=PI2*110/n;d[i]=Math.tanh((h(nz())*2.4*g+Math.sign(Math.sin(p))*.25*g)*2)*Math.exp(-t*7)}}}],
  pew:[.3,(L,R,n)=>{let p=0,m=0,q=0;run(L,R,n,(i,t)=>{const f=170+3300*Math.exp(-t*17);m+=PI2*f*1.41/n;p+=PI2*f/n;q+=PI2*f*1.006/n;const e=Math.exp(-t*13)*Math.min(1,t*700);L[i]=Math.tanh(Math.sin(p+Math.sin(m)*1.7)*2)*e;R[i]=Math.tanh(Math.sin(q+Math.sin(m)*1.7)*2)*e})}],
  laser:[1.1,(L,R,n)=>{let p=0,q=0,m=0;run(L,R,n,(i,t)=>{const f=230+1500*Math.exp(-t*5);p+=PI2*f/n;q+=PI2*f*1.008/n;m+=PI2*f*2.01/n;const e=Math.exp(-t*4.2)*Math.min(1,t*300),b=.75+.25*Math.sin(t*PI2*31);L[i]=Math.tanh((Math.sin(p+Math.sin(m)*2.4)+.4*nz()*Math.exp(-t*22))*2.3)*e*b;R[i]=Math.tanh((Math.sin(q+Math.sin(m)*2.4)+.4*nz()*Math.exp(-t*22))*2.3)*e*b})}],
  beam:[.36,(L,R,n)=>{let p=0,q=0,l=0;run(L,R,n,(i,t,u)=>{p+=PI2*96/n;q+=PI2*97.3/n;l+=.3*(nz()-l);const e=Math.sin(Math.PI*u);L[i]=Math.tanh((Math.sin(p+3*Math.sin(p*3))+l*1.5)*2)*e;R[i]=Math.tanh((Math.sin(q+3*Math.sin(q*3))+l*1.5)*2)*e})}],
  rise:[1.25,(L,R,n)=>{let p=0,q=0;run(L,R,n,(i,t,u)=>{p+=PI2*(180+1900*u*u)/n;q+=PI2*(181+1960*u*u)/n;const e=u*u*(u>.96?(1-u)/.04:1)*(.7+.3*Math.sin(t*PI2*(6+26*u)));L[i]=(Math.sin(p)+.4*Math.sin(p*2.01)+nz()*.16)*e;R[i]=(Math.sin(q)+.4*Math.sin(q*2.01)+nz()*.16)*e})}],
  suck:[1.1,(L,R,n)=>{for(const d of[L,R]){const s=sweep(n);let p=0;for(let i=0;i<d.length;i++){const u=i/d.length;p+=PI2*(68+130*u*u)/n;d[i]=Math.tanh((s(nz(),160+1500*u**3,2.4)*1.6+Math.sin(p)*.9)*1.5)*u**1.6*(u>.97?(1-u)/.03:1)}}}],
  nova:[4.8,(L,R,n)=>{blast(L,R,n,1);let p=0,dp=0,e=0,w=0;const o=[196,247,294,392,494,587].map(f=>[f,Math.random()*9]);run(L,R,n,(i,t)=>{if(!(i&15)){dp=PI2*(30+120*Math.exp(-t*3))/n;e=Math.exp(-t*.85)*Math.min(1,t*5)*(1-t/4.8)*.045;w=Math.exp(-t*1.4)*.7}p+=dp;let s=0;const q=PI2*t*(1-t*.018);for(const[f,k]of o)s+=Math.sin(q*f+k);L[i]=Math.tanh(L[i]*1.1+Math.sin(p)*w+s*e);R[i]=Math.tanh(R[i]*1.1+Math.sin(p+.5)*w+s*e)})}],
  ufo:[.62,(L,R,n)=>{let p=0;run(L,R,n,(i,t,u)=>{p+=PI2*(520+150*Math.sin(u*PI2*2))/n;const e=Math.sin(Math.PI*u)**.6;L[i]=(Math.sin(p)+.35*Math.sin(p*2+1)+.14*Math.sin(p*3))*e;R[i]=(Math.sin(p+.7)+.35*Math.sin(p*2+2)+.14*Math.sin(p*3))*e})}],
  growl:[1.7,(L,R,n)=>{let p=0;const A=[reso(430,4,n),reso(1050,5,n),reso(2300,5,n)],b=sweep(n);run(L,R,n,(i,t,u)=>{const f=(92+46*Math.sin(Math.PI*Math.min(1,u*1.7)))*(1+.09*nz());p+=f/n;const x=((2*(p%1)-1)*(.55+.45*Math.sin(PI2*t*31))+nz()*.45);const y=A[0](x)*1.7+A[1](x)*1.3+A[2](x)*.6+b(x,380+900*Math.sin(Math.PI*u),1.2)*.6;L[i]=Math.tanh(y*3.2)*arch(u,.13);R[i]=L[i]})}],
  fire:wind(.7,(u,t)=>520+380*Math.sin(t*23),u=>arch(u,.25)*(Math.random()<.015?5:2),.8),
  whistle:[2.1,(L,R,n)=>{const F=[311,370,415,494,622],p=F.map(()=>0);run(L,R,n,(i,t,u)=>{const on=(t<.55?arch(t/.55,.08)**.4:t>.7?Math.min(1,(t-.7)*16)*Math.min(1,(2.1-t)*2):0),b=1-.05*Math.exp(-(t>.7?t-.7:t)*18);let s=0;F.forEach((f,k)=>{p[k]+=PI2*f*b/n;s+=Math.sin(p[k])+.35*Math.sin(p[k]*2)+.16*Math.sin(p[k]*3)});L[i]=Math.tanh(s*.34+nz()*.16)*on;R[i]=Math.tanh(s*.34+nz()*.16)*on})}],
  chug:[.26,(L,R,n)=>{const a=reso(520,1.6,n);let l=0;run(L,R,n,(i,t,u)=>{l+=.2*(nz()-l);const x=(l*2.5+a(nz())*2)*arch(u,.12);L[i]=R[i]=Math.tanh(x*1.7)})}],
  surge:wind(3,u=>260+1500*Math.sin(Math.PI*Math.min(1,u*1.15)),(u,t)=>Math.sin(Math.PI*u)**1.3*(2.6+.7*Math.sin(t*9)),.8),
  gale:wind(1.1,(u,t)=>420+330*Math.sin(t*5.2)+90*Math.sin(t*17),u=>Math.sin(Math.PI*u)*2.6,4),
  quake:[2.8,(L,R,n)=>{for(const d of[L,R]){let b=0,l=0,g=1,z=1;const a=reso(190,1.6,n),c=reso(620,2,n);for(let i=0;i<d.length;i++){const t=i/n,w=nz();if(Math.random()<14/n)g=rr(.5,1.7);z+=(g-z)*.002;b=(b+.02*w)/1.02;l+=.06*(w-l);d[i]=Math.tanh((b*7+a(w)*2.3+c(l)*3)*z*1.6)*arch(t/2.8,.08)}}}],
  ice:[1.4,(L,R,n)=>{for(let g=26;g--;){const s=Math.random()**2*.6*n|0,f=rr(1900,6800),m=n*rr(.12,.7)|0,v=rr(.05,.2),p=Math.random();for(let i=0;i<m&&s+i<L.length;i++){const y=(Math.sin(PI2*f*i/n)+.4*Math.sin(PI2*f*2.76*i/n))*Math.exp(-i/m*6)*v;L[s+i]+=y*(1-p);R[s+i]+=y*p}}run(L,R,n,(i,t)=>{const y=nz()*Math.exp(-t*24)*.6;L[i]+=y;R[i]+=y})}],
  pipe:[.9,(L,R,n)=>{let p=0;run(L,R,n,(i,t,u)=>{p+=PI2*(700+2300*u*u)*(1+.01*Math.sin(t*60))/n;L[i]=R[i]=(Math.sin(p)*.5+nz()*.13)*Math.min(1,u*9)*(1-u*.4)*(u>.96?(1-u)/.04:1)})}],
  crackle:[1.5,(L,R,n)=>{for(let g=95;g--;){const s=(.02+Math.random()**.8*.9)*L.length|0,m=n*rr(.002,.012)|0,h=reso(rr(1500,6000),2,n),v=rr(.2,1),p=Math.random();for(let i=0;i<m&&s+i<L.length;i++){const y=h(nz())*Math.exp(-i/m*4)*v*3;L[s+i]+=y*(1-p);R[s+i]+=y*p}}}],
  wub:[.75,(L,R,n)=>{let p=0;run(L,R,n,(i,t,u)=>{p+=PI2*(70+190*u)/n;L[i]=R[i]=Math.tanh(Math.sin(p+1.6*Math.sin(p*.5))*2.4)*Math.sin(Math.PI*u)*(.6+.4*Math.sin(t*PI2*13))})}],
  slam:[1,(L,R,n)=>{blast(L,R,n,.25)}]};
for(let s=0;s<4;s++)for(let v=0;v<2;v++)RECIPE['boom'+s+v]=[[.8,1.5,2.5,3.8][s],(L,R,n)=>blast(L,R,n,s/3)];
[[760,1500,620,.24],[900,1750,820,.2],[680,1320,520,.28,.05],[1000,1600,700,.22,.03]].forEach((a,i)=>RECIPE['yip'+i]=squeak(...a));RECIPE.wail=squeak(980,1450,260,.85,.05);RECIPE.yay=squeak(620,1250,1650,.34);
const NOTE={d:146.8,e:155.6,f:185,g:196,a:220,b:233.1,c:261.6,D:293.7,E:311.1,F:370,G:392,A:440};for(const k in NOTE)RECIPE['s'+k]=string(NOTE[k]);
/* الأصوات الطويلة الداكنة بنصف الدقة: نصف الحساب ولا فرق يُسمع */
const HALF=/^(thunder|nova|quake|boom[23]|surge|growl)/;
const render=(name,rate)=>{const n=HALF.test(name)?22050:rate,[secs,f]=RECIPE[name],L=new Float32Array(n*secs|0),R=new Float32Array(L.length);f(L,R,n);
  let m=1e-6;for(const d of[L,R]){let x=0,y=0;const k=1-160/n;for(let i=0;i<d.length;i++){const v=d[i];y=k*(y+v-x);x=v;d[i]=y}}for(let i=0;i<L.length;i++)m=Math.max(m,Math.abs(L[i]),Math.abs(R[i]));
  const e=n*.02|0;for(let i=0;i<L.length;i++){const g=.92/m*Math.min(1,(L.length-i)/e);L[i]*=g;R[i]*=g}return{name,n,L,R}};
return{names:Object.keys(RECIPE),render}}
let dsp=null;const kit=()=>dsp||=DSP();
function stock({name,n,L,R}){if(bank[name]||!ac)return bank[name];const b=ac.createBuffer(2,L.length,n);b.getChannelData(0).set(L);b.getChannelData(1).set(R);return bank[name]=b}
const sample=name=>bank[name]||stock(kit().render(name,ac.sampleRate));
function bakeAll(){
  const first=['shot','sand','thud','yip0','sD','sF','boom10','boom00','tek','dum'],rate=ac.sampleRate;let got=0,done=0;
  const slow=()=>{if(done++)return;const q=[...first,...kit().names],next=()=>{let k;while((k=q.shift())&&bank[k]);if(!k||!ac)return;sample(k);setTimeout(next,24)};setTimeout(next,60)};
  try{const u=URL.createObjectURL(new Blob([`const k=(${DSP})();for(const x of new Set([...${JSON.stringify(first)},...k.names])){const o=k.render(x,${rate});postMessage(o,[o.L.buffer,o.R.buffer])}postMessage(0)`],{type:'text/javascript'})),w=new Worker(u),end=()=>{w.terminate();URL.revokeObjectURL(u)};
    w.onmessage=e=>{if(e.data){got++;stock(e.data)}else{done=1;end()}};w.onerror=()=>{end();slow()};setTimeout(()=>got||slow(),4000)}catch{slow()}
}

/* ---------- التسجيلات الحقيقية ----------
   real[اسم] = نسخ متعددة من المقطع نفسه تتناوب حتى لا يتكرر الصوت */
const real={},ALT={debris:'crunch',zap:'arc',throb:'wub',trainrun:'chug',roar:'growl',volcano:'quake',twister:'gale',burst:'cannon'};let taking=false;
async function takes(){
  if(!ac||taking||typeof TAKES==='undefined')return;taking=true;
  for(const name in TAKES){for(const t of TAKES[name])try{
      const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
      const b=await new Promise((ok,no)=>ac.decodeAudioData(u.buffer,ok,no)),d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.004)i++;
      (real[name]||=[]).push({b,at:name==='desert'?0:Math.max(0,i/b.sampleRate-.002)})}catch{}
    TAKES[name]=[];if(name==='desert'&&real.desert&&ambient&&ambient.e%6===0)ambience(ambient.e)}
}

/* ---------- المسار ---------- */
/* صدى كل بيئة: مدة، سطوع، كمية */
const ROOM=[[1.5,.3,.55],[2.4,.55,.7],[1.3,.22,.6],[1.9,.25,.65],[2.8,.12,.5],[2.2,.1,.8],[1.7,.5,.8],[1.4,.5,.6],[2.6,.35,.45],[3.4,.6,1.05]];
function room(e){const[secs,br,wet]=ROOM[e]??ROOM[0],n=ac.sampleRate,b=ac.createBuffer(2,n*secs|0,n);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=n*.011|0;i<d.length;i++){const u=i/d.length;l+=(br*(1-u)+.04)*(nz()-l);d[i]=l*Math.exp(-u*6.2)}for(let k=0;k<7;k++)d[n*rr(.012,.09)|0]+=rr(-.55,.55)}
  const v=ac.createConvolver(),old=verb;v.buffer=b;v.connect(vg);vg.gain.setTargetAtTime(wet,ac.currentTime,.1);verb=v;if(old)setTimeout(()=>{try{old.disconnect()}catch{}},4000)}
function wake(){
  try{
    if(!ac){
      ac=new AudioContext();const n=ac.sampleRate,glue=ac.createDynamicsCompressor(),lim=ac.createDynamicsCompressor(),end=ac.createGain();
      glue.threshold.value=-11;glue.knee.value=10;glue.ratio.value=2.4;glue.attack.value=.006;glue.release.value=.2;lim.threshold.value=-5;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.12;end.gain.value=.8;
      bus=ac.createGain();bus.gain.value=muted?0:1;bus.connect(glue).connect(lim).connect(end).connect(ac.destination);amb=ac.createGain();amb.gain.value=1;amb.connect(bus);vg=ac.createGain();vg.connect(bus);
      white=ac.createBuffer(1,n*2,n);brown=ac.createBuffer(1,n*4,n);let w=white.getChannelData(0),b=brown.getChannelData(0),l=0;for(let i=0;i<w.length;i++)w[i]=nz();for(let i=0;i<b.length;i++){l=(l+.02*nz())/1.02;b[i]=l*3.5}
      ambience(typeof S!=='undefined'?S.env:0);bakeAll();takes();
    }
    if(ac.state!=='running')ac.resume();
  }catch{}
}
const setMute=m=>{muted=m;if(ac)bus.gain.setTargetAtTime(m?0:1,ac.currentTime,.03)};
function out(g,rev,pan){let n=g;if(pan&&ac.createStereoPanner){n=ac.createStereoPanner();n.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(n)}n.connect(bus);if(rev){const s=ac.createGain();s.gain.value=rev;n.connect(s).connect(verb)}}
/* تشغيل عيّنة: rate يغيّر الحجم والطبقة، وlp يكتم اللمعان */
/* مرجع لكل صوت حتى ينتهي: بدونه قد يحذفه المتصفح من الذاكرة قبل أن يبلغ بنهايته فيبقى محسوبًا */
const sounding=new Set(),load=()=>{if(sounding.size>40)for(const n of sounding)if(n.until<ac.currentTime)sounding.delete(n);return sounding.size};
function play(name,o={}){
  if(!ac||muted||load()>48)return;const big=/^boom/.test(name),r=o.syn?0:real[big?name.slice(0,5):name];if(!r)return emit(sample(ALT[name]||name),0,o);
  const k=r[r.i=((r.i??-1)+1)%r.length];emit(k.b,k.at,o);
  /* طبقة محسوبة خفيفة تحت الانفجار تزيد حدّة ضربته الأولى */
  if((big||name==='nova')&&sounding.size<28)emit(sample(name),0,{...o,v:(o.v??1)*.3,rev:0})}
function emit(buf,at,o){const{t=0,v=1,rate=1,pan=0,rev=.25,lp=0}=o,s=ac.currentTime+t,n=ac.createBufferSource(),g=ac.createGain();n.buffer=buf;n.playbackRate.value=rate;g.gain.value=v;if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n.connect(f).connect(g)}else n.connect(g);out(g,rev,pan);n.until=s+(buf.duration-at)/rate+.1;sounding.add(n);n.onended=()=>sounding.delete(n);n.start(s,at)}
const duck=v=>{if(!ac)return;const t=ac.currentTime;amb.gain.cancelScheduledValues(t);amb.gain.setTargetAtTime(1-v,t,.02);amb.gain.setTargetAtTime(1,t+.5,.5)};
function shape(g,t,a,v,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(o){if(!ac||muted)return;const{t=0,type='sine',f=440,to=f,d=.2,v=.2,a=.004,rev=0,pan=0,vib=0}=o,s=ac.currentTime+t,n=ac.createOscillator(),g=ac.createGain();n.type=type;n.frequency.setValueAtTime(f,s);n.frequency.exponentialRampToValueAtTime(Math.max(18,to),s+a+d);if(vib){const l=ac.createOscillator(),k=ac.createGain();l.frequency.value=vib;k.gain.value=f*.05;l.connect(k).connect(n.frequency);l.start(s);l.stop(s+a+d)}shape(g,s,a,v,d);n.connect(g);out(g,rev,pan);n.start(s);n.stop(s+a+d+.05)}
function air(o){if(!ac||muted)return;const{t=0,d=.3,v=.2,a=.003,f=1200,to=f,type='lowpass',q=.8,rev=0,pan=0,low=0}=o,s=ac.currentTime+t,n=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();n.buffer=low?brown:white;n.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,s);b.frequency.exponentialRampToValueAtTime(Math.max(30,to),s+a+d);shape(g,s,a,v,d);n.connect(b).connect(g);out(g,rev,pan);n.start(s,Math.random()*1.5);n.stop(s+a+d+.05)}
const tune=(s,gap,o={})=>[...s].forEach((c,i)=>c!=='.'&&play('s'+c,{t:i*gap,v:o.v??.5,rev:o.rev??.4,rate:o.rate??1}));
let lastBoom=0,crowd=0;

/* ---------- المؤثرات ---------- */
const SHOT={bolt:1,jar:.85,rumman:.9,cluster:.8,drill:1.1,hop:1.25,honey:.8,hole:.7,cactus:.95,naft:.8,acid:.9,frost:1.15,dune:.75};
const SFX={
 boom(r,p=0){if(!ac)return;const now=ac.currentTime;crowd=now-lastBoom<.09?crowd+1:0;lastBoom=now;if(crowd>5)return;const s=r<32?0:r<72?1:r<132?2:3,k=1/(1+crowd*.45);
  play('boom'+s+(Math.random()*2|0),{v:[.5,.78,.95,1.05][s]*k,rate:rr(.92,1.08)*(s?1:1.12),pan:p*.7,rev:[.14,.22,.34,.45][s]});if(s>1&&crowd<2)play('debris',{t:.18,v:.42+.1*(s-2),rate:rr(.8,1),pan:p,rev:.3});if(s===3&&!crowd)play('thunder',{t:.3,v:.3,rate:.8,rev:.4});duck(s*.25)},
 nova(kind,p=0){play('nova',{v:1.15,rate:kind===2?.86:1,rev:.4});play('slam',{v:.7,rate:.6});play('thunder',{t:.4,v:.6,rate:.72,rev:.5,pan:p*.4});play('debris',{t:.7,v:.45,rate:.75,rev:.4});if(!kind)play('ice',{t:.1,v:.4,rate:.55,rev:.9,syn:1});duck(.9)},
 thump(p=0){play('thud',{v:.4,rate:rr(.95,1.15),pan:p})},
 launch(id,k=.5){
  if(CRY[id])return CRY[id](k);
  if(id==='lance')play('whoosh',{v:.7,rate:1.8}),play('tek',{v:.35,rate:.7});
  else if(id==='barrel'||id==='giant')play('cannon',{v:.8,rate:.85}),play('thud',{v:.7,rate:.6});
  else if(id==='falcon')[0,.16].forEach((t,i)=>play('yip1',{t,v:.5,rate:i?1.15:1.5,rev:.8})),play('whoosh',{v:.5,rate:1.1});
  else if(id==='burst'||id==='triple')play('shot',{v:.7,rate:1.3});
  else if(id==='photon')play('pew',{v:.42,rate:rr(.94,1.08),rev:.3});
  else if(id==='swarm'||id==='fireworks')play('pipe',{v:.3,rate:rr(.85,1.15),rev:.5}),play('shot',{v:.4,rate:1.3});
  else if(id==='nova')play('shot',{v:.6,rate:.7}),play('rise',{v:.35,rev:.7});
  else if(id==='blackhole')play('throb',{v:.7,rev:.6}),play('shot',{v:.4,rate:.6});
  else if(id==='comet')play('fall',{v:.32,rate:.72,rev:.8}),play('surge',{v:.7,rate:1.5});
  else if(id==='rods')for(let i=0;i<3;i++)play('fall',{t:i*.35,v:.2,rate:1.25-i*.1,rev:.6});
  else if(id==='orbital')for(let i=0;i<4;i++)osc({t:i*.18,type:'square',f:1180,d:.06,v:.05,rev:.5});
  else if(id==='saucer')play('ufo',{v:.3,rate:.8,rev:.7});
  else if(id==='plasma')play('rise',{v:.4,rate:1.5}),play('arc',{t:.1,v:.5});
  else if(id==='train')play('whistle',{v:.55,rev:.6}),real.trainrun&&play('trainrun',{t:.25,v:.8,rate:1.1});
  else if(id==='dragon')play('growl',{v:.9,rev:.5}),play('roar',{v:.5,rate:.8}),play('fire',{t:.3,v:.6});
  else if(id==='tsunami')play('surge',{v:.9,rate:.8,rev:.4}),play('quake',{v:.4,rate:.8});
  else if(id==='tornado')play('twister',{v:.75}),play('surge',{v:.4,rate:1.2});
  else if(id==='volcano')play('volcano',{v:.95,rev:.35}),play('quake',{v:.5,rate:.8});
  else if(id==='storm')play('thunder',{v:.55,rate:.75,lp:900,rev:.6});
  else if(id==='meteor'||id==='hail')play('fall',{v:.2,rate:id==='hail'?1.4:.95,rev:.6});
  else play('shot',{v:.48+.22*k,rate:(SHOT[id]||1)*rr(.96,1.05)}),play('whoosh',{t:.03,v:.28+.2*k,rate:1.1})},
 /* أصوات مستمرة لما يعبر الساحة */
 hum(id,p=0,a=0){const o={pan:p,rev:.3};if(BUZZ[id])return BUZZ[id][1](o,a);
  if(id==='saucer')play('ufo',{...o,v:.17,rate:a>70&&a<200?1.25:.85,rev:.6});else if(id==='orbital')a>46&&(play('beam',{...o,v:.6}),play('crunch',{...o,v:.35}));
  else if(id==='plasma')play('beam',{...o,v:.3,rate:1.6}),Math.random()<.5&&play('arc',{...o,v:.3,rate:1.3});else if(id==='singular')play('wub',{...o,v:.3,rate:.7+a/170}),a%48===1&&play('throb',{...o,v:.6,rate:.9+a/200}),a===121&&play('suck',{v:.9,rate:1.5});
  else if(id==='tornado')play('gale',{...o,v:.6,rate:rr(.75,1.1)});else if(id==='tsunami')play('surge',{...o,v:.5,rate:1.6});else if(id==='train')real.trainrun||play('chug',{...o,v:.7,rate:rr(.95,1.05)}),play('thud',{...o,v:.35,rate:1.4});
  else if(id==='dragon')play(a%60===1?'growl':'fire',{...o,v:a%60===1?.7:.6,rate:rr(.9,1.15)});else if(id==='volcano')a>26&&(play('fire',{...o,v:.6,rate:.7}),play('shot',{...o,v:.4,rate:rr(.55,.8)}));
  else if(id==='comet')play('fire',{...o,v:.5,rate:.6});else if(id==='nova')a<190&&play('rise',{...o,v:.08+a/700,rate:2.2+a/110,rev:.5});else if(id==='storm')play('gale',{...o,v:.3,rate:.6})},
 grind(p=0){play('crunch',{v:.42,rate:rr(.75,1.1),pan:p,rev:.15})},laser(p=0){play('laser',{v:.42,rate:rr(.9,1.3),pan:p,rev:.45})},arc(p=0){play('arc',{v:.75,rate:rr(.85,1.2),pan:p,rev:.4})},
 gulp(p=0,k=0){play('wub',{v:.4,rate:.6+k*.4,pan:p,rev:.4})},grav(down,p=0){down?(play('slam',{v:.7,rate:.8,pan:p}),play('thud',{v:.8,rate:.6,pan:p})):play('suck',{v:.6,rate:1.4,pan:p,rev:.5})},
 firework(p=0){play('burst',{v:.75,rate:rr(.95,1.15),pan:p,rev:.6});play('crackle',{t:.12,v:.7,pan:p,rev:.5})},pop(p=0){if(ac&&ac.currentTime-lastBoom>.03){lastBoom=ac.currentTime;play('boom00',{v:.3,rate:rr(1.5,2.1),pan:p})}},
 shotTick(){play('shot',{v:.3,rate:rr(1.3,1.5)})},
 charge(p){osc({type:'triangle',f:180+p*420,to:200+p*450,d:.1,v:.05+.05*p});air({d:.07,v:.04+.05*p,f:700+p*2200,type:'bandpass',q:4})},
 bounce(id,p=0){if(id==='jar')play('tek',{v:.34,rate:rr(.75,.95),pan:p}),play('thud',{v:.18,rate:1.6,pan:p});else SFX.thump(p)},
 fuse(){play('tek',{v:.13,rate:1.7,rev:.1});air({d:.05,v:.06,f:5200,type:'highpass'})},
 hurt(d=20,p=0){play('yip'+(Math.random()*4|0),{v:.3+Math.min(.25,d/200),rate:rr(.92,1.12),pan:p,rev:.25});play('thud',{v:.45,rate:1.3,pan:p})},
 out(p=0){play('wail',{v:.55,pan:p,rev:.6});play('dum',{t:.75,v:.6})},
 jump(){play('yip1',{v:.14,rate:1.3,rev:.1});play('sand',{v:.16})},land(){play('thud',{v:.2,rate:1.25,rev:.08});play('sand',{v:.16,rev:.05})},walk(){play('sand',{v:.11,rate:rr(.8,1.3),rev:.05})},
 splash(hot,p=0){if(hot)play('sizzle',{v:.8,pan:p,rev:.4}),play('fire',{v:.7,pan:p,rate:.7});else play('splash',{v:.85,rate:rr(.9,1.1),pan:p,rev:.35})},
 dig(){play('crunch',{v:.32,rate:rr(.9,1.3),rev:.1})},
 zap(p=0){play('thunder',{v:.95,rate:rr(.92,1.1),pan:p*.6,rev:.5});play('zap',{v:.6,rate:rr(.95,1.2),pan:p,rev:.4});play('arc',{v:.6,rate:.8,pan:p,rev:.4});duck(.6)},
 beam(){play('laser',{v:.65,rate:.8,rev:.5});play('beam',{v:.6,rate:1.3})},
 geyser(p=0){play('surge',{v:.7,rate:2,pan:p,rev:.35});play('sizzle',{v:.8,rate:1.1,pan:p,rev:.3});play('splash',{t:.15,v:.7,rate:.8,pan:p});play('thud',{v:.7,rate:.7,pan:p})},
 roar(){play('roar',{v:1,rate:.95,rev:.6});play('growl',{v:.55,rate:.8,rev:.4})},quake(){play('quake',{v:1.05,rev:.35});play('debris',{t:.4,v:.6,rate:.8});duck(.7)},
 ice(p=0){play('ice',{v:.75,pan:p,rev:.7});play('crunch',{v:.3,rate:1.8,pan:p})},build(p=0){play('quake',{v:.45,rate:1.7,pan:p});play('crunch',{t:.1,v:.4,rate:.8,pan:p})},
 whirl(){play('gale',{v:.28,rate:1.5})},roll(){play('chug',{v:.5,rate:.6});play('thud',{v:.4,rate:.8})},vortex(k){play('wub',{v:.32,rate:.9+k*.9,rev:.4})},flame(){play('fire',{v:.1,rate:rr(1.1,1.7)})},
 kick(hit){play('whoosh',{v:.5,rate:2.2});if(hit)play('thud',{v:1,rate:.9}),play('tek',{v:.5,rate:.6})},
 heal(){tune('DFA',.08,{v:.26});play('yay',{t:.2,v:.2})},shield(){tune('dDA',.05,{v:.4,rev:.8});play('ice',{v:.25,rate:.7,rev:.8,syn:1})},block(){play('ice',{v:.5,rate:.6,rev:.6,syn:1});play('tek',{v:.7,rate:.5})},
 crate(){tune('DG',.08,{v:.26});play('yay',{t:.1,v:.18})},plant(){play('tek',{v:.3,rate:.8});play('tek',{t:.12,v:.3,rate:1.2})},
 mirage(){play('suck',{v:.45,rate:2.2,rev:.6});play('whoosh',{t:.4,v:.5,rate:1.5,rev:.7});play('ice',{t:.35,v:.2,rate:.9,rev:.9,syn:1})},
 select(){play('tek',{v:.16,rate:1.35,rev:.08})},no(){play('dum',{v:.3,rate:1.3});play('dum',{t:.11,v:.24,rate:1.1})},
 turn(){play('dum',{v:.28});play('tek',{t:.13,v:.16});tune('.Df',.13,{v:.2})},hurry(){play('tek',{v:.24,rate:1.1})},rise(){play('surge',{v:.7,rate:.9});play('quake',{v:.35,rate:.7});tune('ed',.35,{v:.45})},
 win(){tune('dfgaDFGA',.12,{v:.5});[0,.24,.36,.6,.84,.96].forEach((t,i)=>play(i%3?'tek':'dum',{t,v:.6}));play('yay',{t:.95,v:.45});play('yay',{t:1.12,v:.4,rate:1.15})},lose(){tune('agfed',.24,{v:.5});play('dum',{t:0,v:.6});play('dum',{t:.96,v:.7,rate:.8});play('wail',{t:.5,v:.25,rate:.8})}};
/* جو كل بيئة: ريح مستمرة ولمسات متفرقة */
const AIRS=[[340,.13],[620,.16],[900,.07],[150,.34],[90,.18],[230,.24],[280,.1],[520,.06],[480,.2],[130,.16]];
function ambience(e){
  if(!ac)return;if(ambient){const o=ambient;o.g.gain.setTargetAtTime(.0001,ac.currentTime,.4);clearTimeout(o.tm);setTimeout(()=>{try{o.n.stop();o.l.stop();o.w?.stop()}catch{}},2000)}room(e);
  const[f,v]=AIRS[e]??AIRS[0],n=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();n.buffer=brown;n.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=.7;g.gain.value=.0001;g.gain.setTargetAtTime(v,ac.currentTime,1.2);l.frequency.value=.11;lg.gain.value=f*.4;l.connect(lg).connect(b.frequency);n.connect(b).connect(g).connect(amb);n.start();l.start();
  const me=ambient={n,l,g,e,tm:0},p=()=>rr(-.8,.8),spot=[()=>play('gale',{v:.13,rate:rr(.5,.8),pan:p(),rev:.4}),()=>play('gale',{v:.16,rate:rr(.8,1.1),pan:p(),rev:.7}),
   ()=>{const k=rr(1700,2900),x=p();for(let i=0;i<rr(2,6);i++)osc({t:i*.13,f:k,to:k*rr(1.1,1.5),d:.07,v:.035,pan:x,rev:.5})},()=>{play('quake',{v:.16,rate:.6,pan:p(),lp:500});play('fire',{t:rr(0,.6),v:.12,rate:.6,pan:p()})},
   ()=>osc({f:rr(180,420),d:2.8,v:.028,a:1,rev:.9,pan:p()}),()=>{const x=p();for(let i=0;i<rr(3,8);i++)osc({t:i*rr(.06,.12),f:rr(350,700),to:rr(900,1500),d:.06,v:.04,pan:x,rev:.4})},
   ()=>{const x=p();for(let i=0;i<9;i++)osc({t:i*.055,f:4300,d:.03,v:.015,pan:x})},()=>play('s'+pick1(['D','F','G','A']),{v:.1,rate:2,rev:.9,pan:p()}),()=>play('gale',{v:.18,rate:rr(.6,.9),pan:p(),rev:.4}),()=>{osc({f:rr(1100,1700),to:rr(700,900),d:.09,v:.07,rev:1,pan:p()})}][e];
  /* ريح صحراوية مسجّلة تدور بلا فاصل في الكثبان والمدينة القديمة */
  const wd=e%6===0&&real.desert?.[0];if(wd){const w=me.w=ac.createBufferSource(),wg=ac.createGain();w.buffer=wd.b;w.loop=true;w.loopStart=.2;w.loopEnd=7.2;wg.gain.value=e?.45:.8;w.connect(wg).connect(g);g.gain.setTargetAtTime(.5,ac.currentTime,1.2);w.start(0,rr(.3,6));n.disconnect()}
  const again=()=>{me.tm=setTimeout(()=>{if(!document.hidden)spot?.();again()},rr(1800,5200))};again()}
