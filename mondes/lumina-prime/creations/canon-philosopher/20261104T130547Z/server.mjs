import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join} from 'node:path';

const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const allowed = new Set(['/','/index.html','/app.js','/style.css']);
const server = createServer(async (req,res) => {
  const path = req.url === '/' ? '/index.html' : req.url;
  if (!allowed.has(path)) { res.writeHead(404); return res.end('Introuvable'); }
  try {
    const body = await readFile(join(import.meta.dirname,path.slice(1)));
    res.writeHead(200, {'content-type':types[extname(path)]}); res.end(body);
  } catch { res.writeHead(500); res.end('Erreur locale'); }
});
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => console.log('Dépôt: http://127.0.0.1:' + server.address().port));
