import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = process.cwd();
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/markdown; charset=utf-8'};
createServer(async (req,res) => {
  try {
    const raw = decodeURIComponent(new URL(req.url,'http://local').pathname);
    const rel = raw === '/' ? 'index.html' : raw.slice(1);
    const file = normalize(join(root,rel));
    if (!file.startsWith(root)) throw new Error('outside root');
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    res.writeHead(200,{'content-type':types[extname(file)] || 'application/octet-stream'});
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Introuvable'); }
}).listen(4173,'127.0.0.1',()=>console.log('Recueil ouvert sur http://127.0.0.1:4173'));
