import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const racine = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = new Map([['.css','text/css; charset=utf-8'],['.html','text/html; charset=utf-8'],['.json','application/json; charset=utf-8'],['.md','text/markdown; charset=utf-8'],['.mjs','text/javascript; charset=utf-8']]);
createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const fichier = resolve(racine, url === '/' ? 'index.html' : url.replace(/^\/+/, ''));
    if (fichier !== racine && !fichier.startsWith(`${racine}${sep}`)) throw new Error();
    if (!(await stat(fichier)).isFile()) throw new Error();
    res.writeHead(200, {'content-type': types.get(extname(fichier)) ?? 'application/octet-stream'});
    createReadStream(fichier).pipe(res);
  } catch { res.writeHead(404, {'content-type':'text/plain; charset=utf-8'}); res.end('Introuvable'); }
}).listen(8080, '127.0.0.1', () => console.log('Codex disponible sur http://127.0.0.1:8080'));
