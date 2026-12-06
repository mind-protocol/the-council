// Prend une image du château SUR LA VRAIE CARTE DU JEU, telle qu'un siège la voit : la page de la table, ouverte sans
// ses panneaux (?photo=chateau), cadrée sur tout le Donjon Rouge, avec le plan, l'état des portes, les pions à leurs
// postes et leurs noms, les ordres et les tracés. Pour l'arbitre et le chef des armées, qui ne voient pas la page.
//
//   node outils/photo-chateau.mjs <siège|arbitre> [sortie.png] [--port 8137] [--taille 1800x1300]
//   exemples : node outils/photo-chateau.mjs arbitre          node outils/photo-chateau.mjs rhaenyra
//
// Le serveur doit tourner (c'est lui qui applique le brouillard du camp). En mode photo, la page n'écrit rien au serveur.
// Écrit captures/chateau-<siège>-tour-<NN>.png et affiche son chemin : ouvre-le avec ton outil de lecture d'image.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const option = (nom, defaut) => { const i = args.indexOf(nom); return i >= 0 ? args.splice(i, 2)[1] : defaut; };
const port = option('--port', process.env.PORT || 8137), [L, H] = option('--taille', '1800x1300').split('x').map(Number);
const siege = args[0] || 'arbitre';

let tour = 0;
try {
  const r = await fetch(`http://localhost:${port}/api/chateau?joueur=${encodeURIComponent(siege)}`), d = await r.json();
  if (!r.ok) throw new Error(d.erreur || r.status);
  tour = d.tour;
} catch (e) { console.error(`Carte indisponible (${e.message}) : le serveur tourne-t-il sur le port ${port} ? Le siège « ${siege} » existe-t-il ?`); process.exit(1); }

const navigateur = [process.env.NAVIGATEUR, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!navigateur) { console.error("Ni Chrome ni Edge trouvé : donne son chemin dans la variable d'environnement NAVIGATEUR."); process.exit(1); }

const dossier = path.join(RACINE, 'captures');
fs.mkdirSync(dossier, { recursive: true });
const sortie = args[1] ? path.resolve(args[1]) : path.join(dossier, `chateau-${siege}-tour-${String(tour).padStart(2, '0')}.png`);
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-chateau-'));
try {
  fs.rmSync(sortie, { force: true });
  execFileSync(navigateur, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--mute-audio', `--user-data-dir=${profil}`,
    `--window-size=${L},${H}`, '--virtual-time-budget=9000', `--screenshot=${sortie}`,
    `http://localhost:${port}/?joueur=${encodeURIComponent(siege)}&photo=chateau`], { stdio: 'ignore', timeout: 90000 });
  if (!fs.existsSync(sortie)) throw new Error('aucune image écrite');
  console.log(sortie);
} catch (e) { console.error(`La capture a échoué : ${String(e.message).split('\n')[0]}`); process.exitCode = 1; }
finally { try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* le navigateur tient encore son profil */ } }
