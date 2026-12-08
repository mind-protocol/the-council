// Lanceur d'essai de la page de sélection (seconde partie) : sert page/selection.html et les routes de
// outils/selection-serveur.mjs, et rien d'autre. N'a rien à voir avec serveur.mjs ni avec la partie en cours.
//
//   PORT=8150 node outils/essai-selection.mjs        (8150 par défaut ; refuse 8137, le port de la partie)
//
// À lancer depuis une COPIE du projet tant qu'une partie se joue : les compositions s'écrivent dans
// mise-en-place/v2/ du dossier où tourne ce script.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerSelection, FICHIERS } from './selection-serveur.mjs';
import { creerConseilPlacement } from './conseil-placement.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PORT = Number(process.env.PORT || 8150);
if (PORT === 8137) { console.error('  8137 est le port de la partie en cours : choisis-en un autre (PORT=8150).'); process.exit(1); }

const SIEGES_PAR_DEFAUT = {
  rhaenyra: { nom: 'Rhaenyra Targaryen', role: 'La reine, la flotte et les dragons', camp: 'noirs', couleur: '#a3182b' },
  daemon: { nom: 'Daemon Targaryen', role: "Le prince consort et l'ost des Conflans", camp: 'noirs', couleur: '#c2571a' },
  otto: { nom: 'Ser Otto Hightower', role: 'La Main du roi : toute la défense', camp: 'verts', couleur: '#2f6b45' },
};
const sieges = () => { try { return JSON.parse(fs.readFileSync(path.join(RACINE, 'partie.json'), 'utf8')).sieges; } catch { return SIEGES_PAR_DEFAUT; } };
const selection = creerSelection({ racine: RACINE, sieges });
const conseilPlacement = creerConseilPlacement({ racine: RACINE, sieges, selection });      // le chef des armées au conseil d'avant la partie

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
// De donnees/, seuls sortent les fichiers que la page de sélection lit : pas le plan du château, pas le reste.
const DONNEES = new Set([...Object.values(FICHIERS.page), FICHIERS.types, FICHIERS.zones].map((f) => '/' + f));

function servir(res, fichier) {
  fs.readFile(fichier, (err, contenu) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Introuvable.'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(contenu);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (await conseilPlacement.traiter(req, res, url)) return;
  if (await selection.traiter(req, res, url)) return;
  const chemin = decodeURIComponent(url.pathname);
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  if (chemin === '/' || chemin === '/selection') { res.writeHead(302, { Location: '/page/selection.html' + url.search }); return res.end(); }
  const permis = chemin.startsWith('/page/') || chemin.startsWith('/pions/') || DONNEES.has(chemin);
  const fichier = path.normalize(path.join(RACINE, chemin));
  if (!permis || !fichier.startsWith(RACINE + path.sep)) { res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Interdit.'); }
  servir(res, fichier);
}).listen(PORT, () => {
  console.log(`\n  Essai de la sélection — http://localhost:${PORT}/`);
  for (const [id, s] of Object.entries(sieges())) console.log(`  ${s.nom.padEnd(22)} http://localhost:${PORT}/page/selection.html?joueur=${id}`);
  console.log(`  La planche des pions   http://localhost:${PORT}/pions/planche-v2.html\n`);
});
