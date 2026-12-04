// Zero-dependency static server for local play.  Usage: node server.js [--edge] [--port=5173]
const http = require('http'), fs = require('fs'), path = require('path'), { exec } = require('child_process');
const root = __dirname, args = process.argv.slice(2);
const port = Number((args.find(a => a.startsWith('--port=')) || '').split('=')[1] || process.env.PORT || 5173);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(root, p));
  if (!f.startsWith(root) || /node_modules|\.git/.test(f)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(d); });
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: node server.js --port=${port + 1}` : e.message); process.exit(1); });
server.listen(port, () => {
  const url = `http://localhost:${port}/`; console.log(`PROJECT VELOCITY running at ${url}  (Ctrl+C to stop)`);
  if (args.includes('--edge')) {
    const cmd = process.platform === 'win32' ? `start "" msedge "${url}"` : process.platform === 'darwin' ? `open -a "Microsoft Edge" "${url}"` : `microsoft-edge "${url}"`;
    exec(cmd, err => { if (err) console.log('Could not launch Edge automatically — open the URL above in Microsoft Edge.'); });
  }
});
