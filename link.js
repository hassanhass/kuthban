/* كثبان: اللعب بالكود من الرابط العام بلا خادم خاص. خدمة PeerJS تعرّف الجوالين ببعضهما بالكود، ثم يتبادلان حالة النزال مباشرة عبر WebRTC.
   من يحجز الكود أولًا ينتظر، والثاني يتصل به. إن انقطع أحدهما حجزه الباقي وانتظر عودته.
   الواجهة نفسها التي تقدّمها غرف claude.ai وplay.py، فلا يعرف net.js الفرق. */
let peerLib=null;
const peerLoad=()=>peerLib||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>ok(window.Peer);s.onerror=()=>{peerLib=null;s.remove();no(Error('offline'))};document.head.append(s)});
const LINK={async join(name,host){
  if(navigator.onLine===false)throw Error('offline');const Peer=await peerLoad();
  return new Promise((done,fail)=>{
    const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join(''),key='kuthban-'+name,opt={debug:0,token:id};
    const me={peer:id,sameTab:true,isMe:true,presence:{}},hs=[],t0=Date.now();
    let p=null,c=null,who=null,third=null,hub=false,open=false,left=false,seen=false,heard=0,sent=0,last=t0,tm=0,again=0;
    const fire=()=>{for(const h of hs)h({peers:[me,who,third].filter(Boolean)})};
    const ready=()=>{if(!open){open=true;done(room)}};
    const quit=()=>{left=true;clearInterval(beat);clearTimeout(tm);clearTimeout(again);removeEventListener('pagehide',bye);removeEventListener('pageshow',back)};
    const stop=code=>{quit();p?.destroy();fail(Object.assign(Error(code),{code}))};
    const redial=()=>{clearTimeout(again);if(!left)again=setTimeout(dial,500+Math.random()*700)};
    const lost=()=>{c=null;third=null;if(who){who=null;fire()}if(!hub)redial()};
    /* الرسالة حالة كاملة، فيكفي إرسال آخرها، ويؤجَّل الإرسال إن امتلأ الاتصال */
    const flush=()=>{tm=0;if(!c?.open)return;if(c.dataChannel?.bufferedAmount>48e3){tm=setTimeout(flush,60);return}sent=Date.now();c.send({p:id,s:me.presence})};
    const take=n=>{
      const old=c;c=n;heard=Date.now();old?.close();
      n.on('open',()=>{if(c!==n)return;heard=Date.now();ready();flush()});
      n.on('data',m=>{if(c!==n)return;heard=Date.now();if(!m||typeof m!=='object')return;if(m.bye){n.close();return}
        const seat=v=>({peer:String(v.p).slice(0,32),sameTab:false,isMe:false,presence:v.s&&typeof v.s==='object'?v.s:{}});who=seat(m);third=m.x&&typeof m.x==='object'?seat(m.x):null;fire()});
      n.on('close',()=>{if(c===n)lost()});n.on('error',()=>{if(c===n&&!n.open){n.close();if(c===n)lost()}});
    };
    /* لاعب ثالث بالكود نفسه: نريه المقعدين المشغولين فيعرف أن النزال ممتلئ */
    const knock=n=>{if(n.serialization!=='json')return n.close();
      if(c&&who&&n.metadata!==who.peer&&Date.now()-heard<3000){n.on('open',()=>{n.send({p:id,s:me.presence,x:{p:who?.peer,s:who?.presence}});setTimeout(()=>n.close(),1500)});return}take(n)};
    const guest=()=>{hub=false;const q=p=new Peer(opt);
      q.on('open',()=>{if(q!==p||left||c)return;const n=q.connect(key,{reliable:true,serialization:'json',metadata:id});take(n);setTimeout(()=>{if(c===n&&!n.open){n.close();if(c===n)lost()}},7000)});
      q.on('error',()=>{if(q!==p||left||c?.open)return;c=null;redial()})};
    const dial=()=>{if(left)return;const old=p;p=null;old?.destroy();if(!open&&Date.now()-t0>(seen?16000:7000))return stop(seen?'no_route':'offline');
      hub=true;const q=p=new Peer(key,opt);
      q.on('open',()=>{if(q===p&&!left)ready()});q.on('connection',n=>{if(q===p&&!left)knock(n);else n.close()});
      q.on('disconnected',()=>setTimeout(()=>{if(q===p&&!left&&q.disconnected&&!q.destroyed)q.reconnect()},1200));
      q.on('error',e=>{if(q!==p||left)return;
        if(e.type==='browser-incompatible')return stop('old');
        if(e.type!=='unavailable-id'){setTimeout(()=>{if(q===p&&q.destroyed)redial()});return}
        seen=true;if(host&&!open)return stop('taken');if(c?.open)return;p=null;q.destroy();guest()})};
    /* نبضة كل ثانية تعيد إرسال الحالة، فيتعافى الطرفان وحدهما إن ضاعت رسالة. فجوة طويلة بينها تعني أن هذا الجوال كان نائمًا، فيُمهل الطرف الآخر */
    const beat=setInterval(()=>{const now=Date.now();if(now-last>4000)heard=Math.max(heard,now-3000);last=now;if(!open&&now-t0>(seen?22000:11000))return stop(seen?'no_route':'offline');if(!c?.open)return;
      if(now-heard>7000){const n=c;c=null;n.close();return lost()}if(now-sent>900)flush()},1000);
    const bye=()=>{if(c?.open)c.send({bye:1});p?.destroy()},back=e=>{if(e.persisted){c=null;who=null;fire();dial()}};
    addEventListener('pagehide',bye);addEventListener('pageshow',back);
    const room={name,peers:()=>[me,who].filter(Boolean),onPeers(h){hs.push(h);setTimeout(fire)},
      async presence(v){me.presence={...me.presence,...v};if(!tm)tm=setTimeout(flush,Math.max(0,33-(Date.now()-sent)))},
      async leave(){quit();if(c?.open)c.send({bye:1});const q=p;setTimeout(()=>q?.destroy(),250)}};
    dial()})}};
