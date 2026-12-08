// Slow classroom network: caps YouTube video traffic and the lab's media downloads at KBPS; everything else full speed.
const net = require('net'), http = require('http'), fs = require('fs');
const kbps = Number(process.env.KBPS || 600), port = Number(process.env.PPORT || 8899);
const note = line => fs.appendFileSync(__dirname + '/proxy-hosts.log', line + '\n');
let budget = 0; const rate = kbps * 1024 / 8, waiters = [];
setInterval(() => { budget = Math.min(rate / 5, budget + rate / 10); while (waiters.length && budget > 0) waiters.shift()(); }, 100);
const counts = {};
setInterval(() => { if (Object.keys(counts).length) note('BYTES ' + new Date().toISOString().slice(11,19) + ' ' + JSON.stringify(counts)); for (const k in counts) delete counts[k]; }, 15000);
function throttled(src, dst, tag = 'x') {
  let pending = 0, ended = false;
  const finish = () => { if (ended && !pending) dst.end(); };
  src.on('data', chunk => {
    pending++;
    counts[tag] = (counts[tag] || 0) + chunk.length;
    src.pause();
    const send = () => {
      if (budget <= 0) return waiters.push(send);
      const n = Math.min(chunk.length, Math.max(1, Math.floor(budget)));
      budget -= n; dst.write(chunk.subarray(0, n)); chunk = chunk.subarray(n);
      if (chunk.length) waiters.push(send); else { pending--; src.resume(); finish(); }
    };
    send();
  });
  src.on('end', () => { ended = true; finish(); }); src.on('error', () => dst.destroy());
}
const slowHost = h => /googlevideo\.com$/.test(h);
const server = http.createServer((req, res) => {
  note('HTTP ' + req.url.slice(0, 90));
  const u = new URL(req.url);
  const up = http.request({ host: u.hostname, port: u.port || 80, path: u.pathname + u.search, method: req.method, headers: req.headers }, r => {
    res.writeHead(r.statusCode, r.headers);
    if (u.pathname.startsWith('/api/lab-media/')) throttled(r, res, 'lab-media'); else r.pipe(res);
  });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
});
server.on('connect', (req, client, head) => {
  note('CONNECT ' + req.url);
  const [h, p] = req.url.split(':');
  const up = net.connect(Number(p) || 443, h, () => {
    client.write('HTTP/1.1 200 OK\r\n\r\n');
    if (head.length) up.write(head);
    client.pipe(up);
    if (slowHost(h)) throttled(up, client, 'youtube-video'); else up.pipe(client);
  });
  up.on('error', () => client.destroy()); client.on('error', () => up.destroy());
});
server.listen(port, () => console.log('proxy', port, kbps, 'kbps'));
