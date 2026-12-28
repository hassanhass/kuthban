#!/usr/bin/env python3
"""كثبان بجوالين على الواي فاي نفسه، بلا حسابات.

التشغيل:  python3 play.py        ثم يفتح كل لاعب العنوان الظاهر في متصفح جواله.
للتجربة على هذا الجهاز وحده:  python3 play.py local

يقدّم ملفات اللعبة فقط، ويمرّر حالة النزال بين من كتبوا الكود نفسه.
"""
import base64, hashlib, json, re, socket, struct, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
FILES = {'index.html': 'text/html', 'style.css': 'text/css', **{f + '.js': 'text/javascript' for f in ('data', 'sound', 'samples', 'game', 'arsenal', 'brain', 'trip', 'road', 'link', 'net', 'ui')}}
LIMIT, SEATS, SILENCE = 16384, 6, 8  # أكبر رسالة، أكبر عدد في الغرفة، ثواني الصمت قبل اعتبار الجوال منقطعًا
rooms, lock = {}, threading.Lock()

# الواجهة نفسها التي تستعملها اللعبة على claude.ai، لكن فوق اتصال مباشر بهذا الجهاز
CLIENT = r'''const LAN=__ADDR__;
{const id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
const join=name=>new Promise((done,fail)=>{
  const ps=new Map([[id,{peer:id,sameTab:true,isMe:true,presence:{}}]]),hs=[];let ws=null,left=false,open=false,heard=0,sent=0,tm=0;
  const fire=()=>hs.forEach(h=>h({peers:[...ps.values()]})),up=()=>ws?.readyState===1;
  const flush=()=>{tm=0;sent=Date.now();if(up())ws.send(JSON.stringify(ps.get(id).presence))};
  const dial=()=>{if(left)return;const w=ws=new WebSocket(`ws://${location.host}/room?c=${name}&p=${id}`);heard=Date.now();
    w.onopen=()=>{flush();if(!open){open=true;done(room)}};
    w.onmessage=e=>{if(w!==ws)return;heard=Date.now();if(e.data==='.')return;const m=JSON.parse(e.data);if(m.bye)ps.delete(m.bye);else ps.set(m.p,{peer:m.p,sameTab:false,isMe:false,presence:m.s});fire()};
    w.onclose=()=>{if(w!==ws||left)return;if(!open){left=true;clearInterval(beat);return fail(Error('closed'))}for(const k of[...ps.keys()])if(k!==id)ps.delete(k);fire();ws=null;setTimeout(()=>ws||dial(),700)}};
  const check=()=>{if(up())ws.send('.');if(ws&&Date.now()-heard>6000){const w=ws;w.onclose?.();w.onclose=null;w.close()}},beat=setInterval(check,2000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!left)check()});
  const room={name,peers:()=>[...ps.values()],onPeers(h){hs.push(h);setTimeout(fire)},
    async presence(p){const me=ps.get(id);me.presence={...me.presence,...p};if(!tm)tm=setTimeout(flush,Math.max(0,33-(Date.now()-sent)))},
    async leave(){left=true;clearInterval(beat);clearTimeout(tm);ws?.close()}};
  dial()});
window.claude={use:async n=>n==='room'?{join}:null}}
'''


def address():
    """عنوان هذا الجهاز على الشبكة المحلية."""
    for port in ('en0', 'en1'):
        try:
            ip = subprocess.run(['ipconfig', 'getifaddr', port], capture_output=True, text=True, timeout=2).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            break
        if ip:
            return ip
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:  # لا يرسل شيئًا، يسأل النظام عن المسار فقط
        try:
            s.connect(('192.168.255.255', 9))
            return s.getsockname()[0]
        except OSError:
            return None


class Seat:
    """لاعب متصل. الرسائل حالة كاملة، فيكفي آخرها من كل لاعب إن تأخر الجوال."""
    def __init__(self, sock):
        self.sock, self.last, self.queue, self.wake, self.live = sock, None, {}, threading.Condition(), True
        threading.Thread(target=self.write, daemon=True).start()

    def put(self, key, data, op=1):
        with self.wake:
            self.queue.pop(key, None)
            self.queue[key] = (op, data)
            self.wake.notify()

    def end(self):
        with self.wake:
            self.live = False
            self.wake.notify()

    def write(self):
        try:
            while True:
                with self.wake:
                    self.wake.wait_for(lambda: self.queue or not self.live)
                    if not self.live:
                        break
                    items, self.queue = list(self.queue.values()), {}
                for op, data in items:
                    n = len(data)
                    self.sock.sendall(bytes([0x80 | op]) + (bytes([n]) if n < 126 else b'\x7e' + struct.pack('>H', n)) + data)
        except OSError:
            pass
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass


class Game(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 20

    def log_message(self, *a):
        pass

    def reply(self, code, body=b'', kind='text/plain'):
        self.send_response(code)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        name = url.path.lstrip('/') or 'index.html'
        if name == 'room':
            return self.room(parse_qs(url.query))
        if name == 'lan.js':
            return self.reply(200, CLIENT.replace('__ADDR__', json.dumps(shown(self.server.server_port))).encode(), 'text/javascript')
        if name not in FILES:
            return self.reply(404)
        body = (HERE / name).read_bytes()
        if name == 'index.html':
            body = body.replace(b'<script src="data.js">', b'<script src="lan.js"></script>\n<script src="data.js">', 1)
        self.reply(200, body, FILES[name])

    def room(self, q):
        code, me, key = q.get('c', [''])[0], q.get('p', [''])[0], self.headers.get('Sec-WebSocket-Key', '')
        mine = urlsplit(self.headers.get('Origin', '')).netloc == self.headers.get('Host')
        if not (mine and key and re.fullmatch(r'g\d{6}', code) and re.fullmatch(r'[0-9a-f]{16}', me)):
            return self.reply(400)
        self.close_connection = True
        self.connection.settimeout(SILENCE)
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        with lock:
            seats = rooms.setdefault(code, {})
            if me not in seats and len(seats) >= SEATS:
                return self.reply(503)
            accept = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
            self.wfile.write(f'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n'.encode())
            old, seat = seats.get(me), Seat(self.connection)
            seats[me] = seat
            for k, s in seats.items():
                if k != me and s.last:
                    seat.put(k, s.last)
        if old:
            old.end()
        try:
            while (text := self.read(seat)) is not None:
                if text == b'.':
                    seat.put('.', b'.')
                    continue
                json.loads(text)
                seat.last = b'{"p":"' + me.encode() + b'","s":' + text + b'}'
                self.tell(code, me, seat.last)
        except (OSError, ValueError):
            pass
        with lock:
            gone = seats.get(me) is seat
            if gone:
                del seats[me]
            if not seats and rooms.get(code) is seats:
                del rooms[code]
        if gone:
            self.tell(code, me, json.dumps({'bye': me}).encode())
        seat.end()

    def tell(self, code, me, data):
        with lock:
            for k, s in rooms.get(code, {}).items():
                if k != me:
                    s.put(me, data)

    def take(self, n):
        data = self.rfile.read(n)
        if len(data) < n:
            raise ConnectionError
        return data

    def read(self, seat):
        while True:
            a, b = self.take(2)
            n = b & 127
            if n == 126:
                n = struct.unpack('>H', self.take(2))[0]
            if not a & 128 or not b & 128 or n > LIMIT or n == 127:
                return None
            mask, data = self.take(4), self.take(n)
            data = bytes(c ^ mask[i & 3] for i, c in enumerate(data))
            if a & 15 == 1:
                return data
            if a & 15 == 9:
                seat.put('pong', data, 10)
            elif a & 15 == 8:
                return None


def shown(port):
    ip = address()
    return ip and ip + ('' if port == 80 else f':{port}')


def main():
    host = '127.0.0.1' if sys.argv[1:] == ['local'] else '0.0.0.0'
    for port in (80, 8080, 8081, 8082):
        try:
            server = ThreadingHTTPServer((host, port), Game)
            break
        except OSError:
            continue
    else:
        sys.exit('تعذّر تشغيل اللعبة: المنافذ 80 و8080 إلى 8082 كلها مشغولة.')
    where = f'127.0.0.1:{port}' if host != '0.0.0.0' else shown(port)
    if not where:
        sys.exit('هذا الجهاز غير متصل بشبكة. اتصل بالواي فاي ثم أعد التشغيل.')
    print(f'\nكثبان تعمل الآن. يفتح كل لاعب هذا العنوان في متصفح جواله:\n\n    http://{where}\n\nللإيقاف اضغط Control + C\n', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nتوقفت اللعبة.')


if __name__ == '__main__':
    main()
