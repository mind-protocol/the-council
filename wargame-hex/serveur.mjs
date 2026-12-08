// Sert la page du jeu. Aucune dépendance : node serveur.mjs, puis http://localhost:8141
// Toute la partie se joue dans le navigateur (règles et adversaire compris) ; le serveur ne fait que donner les fichiers.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ICI = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8141;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/plain', '.svg': 'image/svg+xml' };
const PERMIS = /^\/(page\/[\w.-]+|regles\.mjs|ia\.mjs|carte\.json|reglages\.json|REGLES\.md)$/;
http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/') u = '/page/index.html';
  if (!PERMIS.test(u)) { res.writeHead(404).end('introuvable'); return; }
  fs.readFile(path.join(ICI, u), (err, data) => {
    if (err) { res.writeHead(404).end('introuvable'); return; }
    res.writeHead(200, { 'content-type': (TYPES[path.extname(u)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(data);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`La prise de Port-Réal en hexagones : http://localhost:${PORT}`));
