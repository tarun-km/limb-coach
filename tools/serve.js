// Tiny static server for this folder. This computer only. Usage: node tools/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
function serve(port) {
  const server = http.createServer((req, res) => {
    let file;
    try { file = path.join(root, decodeURIComponent(req.url.split('?')[0])); } catch (e) { res.writeHead(400).end(); return; }
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(root + path.sep) || !TYPES[path.extname(file)]) { res.writeHead(404).end('Not found'); return; }
    fs.readFile(file, (err, data) => (err ? res.writeHead(404).end('Not found') : res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] + '; charset=utf-8' }).end(data)));
  });
  return new Promise((ok, no) => { server.on('error', no); server.listen(port, '127.0.0.1', () => ok(server)); });
}
module.exports = serve;
if (require.main === module) {
  serve(Number(process.argv[2]) || 8080).then((s) => console.log('LimbCoach: http://localhost:' + s.address().port + '\nDemo data: http://localhost:' + s.address().port + '/?demo=1'),
    (e) => { console.error(e.code === 'EADDRINUSE' ? 'That port is busy. Try: node tools/serve.js 8090' : e.message); process.exit(1); });
}
