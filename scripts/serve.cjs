const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', 'public');
const port = Number(process.env.PORT || 4173);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.mp4':'video/mp4','.webm':'video/webm','.xml':'application/xml'};
const server = http.createServer((req,res)=>{
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u.endsWith('/')) u += 'index.html';
  const file = path.resolve(root, '.' + u);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file,(err,st)=>{
    if(err || !st.isFile()) { res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}); return res.end('<h1>404 — 景霖科技</h1>'); }
    const h = {'Content-Type': mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
    const total = st.size;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        let start = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
        let end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          res.writeHead(416,{'Content-Range':'bytes */'+total}); return res.end();
        }
        h['Content-Range'] = 'bytes '+start+'-'+end+'/'+total;
        h['Content-Length'] = end - start + 1;
        res.writeHead(206,h);
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(file,{start,end}).pipe(res);
      }
    }
    h['Content-Length'] = total;
    res.writeHead(200,h);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
