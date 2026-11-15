import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.sha256':'text/plain; charset=utf-8' };
const server = createServer(async (req,res) => { try { const path = req.url === '/' ? '/index.html' : req.url; if (path.includes('..')) throw new Error('bad path'); const body = await readFile(join(root,path)); res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'}); res.end(body); } catch { res.writeHead(404);res.end('Not found'); } });
server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
