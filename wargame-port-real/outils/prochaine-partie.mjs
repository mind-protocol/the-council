// POSER LA PROCHAINE PARTIE : range la partie finie dans archives/ et ouvre la composition de la suivante.
// C'est ce que fait le bouton « Poser la prochaine partie » de la table (serveur.mjs, POST /api/prochaine-partie) :
// le serveur lance cet outil détaché, puis s'arrête ; l'outil attend que le port soit libre, range, ouvre, et relance la table.
//
//   node outils/prochaine-partie.mjs                        serveur arrêté : range et ouvre la composition
//   node outils/prochaine-partie.mjs --attendre --relancer  attend l'arrêt du serveur (20 s au plus), puis le relance à la fin
//   node outils/prochaine-partie.mjs --essai                dit le nom de l'archive et ce qui serait rangé, sans rien toucher
//
// Dans l'ordre :
//   1. outils/archiver-partie.mjs --nom partie-<N>-<issue> --sans-installer   (tout ce qui appartient à la partie, déplacé sans être lu)
//   2. le palmarès illustré (palmares/) rejoint l'archive, pour ne pas ressortir à la fin de la partie suivante
//   3. conseil/modes.json (le réglage du chef des armées) est remis en place : c'est un réglage, pas un reste de partie
//   4. outils/composition.mjs ouvrir   (tour 1, phase de composition ; chacun choisit son siège sur la page de sélection)
// Quoi qu'il arrive, avec --relancer la table est relancée à la fin ; le déroulé est écrit dans archives/prochaine-partie.log.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const arg = (n) => process.argv.includes(n);
const PORT = Number(process.env.PORT || 8137);
const NL = String.fromCharCode(10);
const journal = abs('archives', 'prochaine-partie.log');
const dire = (m) => { console.log(m); try { fs.mkdirSync(abs('archives'), { recursive: true }); fs.appendFileSync(journal, `${new Date().toISOString()}  ${m}${NL}`); } catch { /* le journal n'est qu'un confort */ } };

const portOuvert = () => new Promise((ok) => {
  const s = net.connect({ port: PORT, host: '127.0.0.1' });
  s.setTimeout(800);
  s.on('connect', () => { s.destroy(); ok(true); });
  s.on('error', () => ok(false));
  s.on('timeout', () => { s.destroy(); ok(false); });
});
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));

// le nom de l'archive : partie-<numéro>-<issue>[-retraite], à la suite de celles qui y sont déjà
function nomDArchive(partie) {
  const fin = partie.echelles?.[partie.echelle]?.fin || {};
  const deja = fs.existsSync(abs('archives')) ? fs.readdirSync(abs('archives')).map((f) => Number(/^partie-(\d+)-/.exec(f)?.[1])).filter(Number.isFinite) : [];
  const n = (deja.length ? Math.max(...deja) : 0) + 1;
  const plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const issue = plat(typeof fin === 'object' ? fin.issue : '') || 'finie';
  const retraite = /retraite|abandon/i.test(String(fin.raison || '')) && !/retraite|abandon/.test(issue) ? '-retraite' : '';
  let nom = `partie-${n}-${issue}${retraite}`;
  for (let i = 2; fs.existsSync(abs('archives', nom)); i++) nom = `partie-${n}-${issue}${retraite}-${i}`;
  return nom;
}

function relancer() {
  const d = new Date(), p2 = (x) => String(x).padStart(2, '0');
  const date = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}`;
  fs.mkdirSync(abs('journal-serveur'), { recursive: true });
  const out = fs.openSync(abs('journal-serveur', `${date}.log`), 'a'), err = fs.openSync(abs('journal-serveur', `${date}.err`), 'a');
  spawn(process.execPath, ['serveur.mjs'], { cwd: RACINE, detached: true, windowsHide: true, stdio: ['ignore', out, err], env: process.env }).unref();
  dire(`table relancée (port ${PORT})`);
}

let code = 0;
try {
  if (arg('--attendre')) { for (let i = 0; i < 40 && await portOuvert(); i++) await attendre(500); }
  const partie = JSON.parse(fs.readFileSync(abs('partie.json'), 'utf8'));
  const E = partie.echelles?.[partie.echelle] || {};
  if (!E.fin) throw new Error(`la partie n'est pas déclarée finie (tour ${E.tour}) : rien n'est rangé`);
  const nom = nomDArchive(partie), node = process.execPath;
  if (arg('--essai')) {
    console.log(`  ESSAI — la partie irait dans archives/${nom}/`);
    execFileSync(node, [abs('outils', 'archiver-partie.mjs'), '--essai', '--nom', nom], { cwd: RACINE, stdio: 'inherit' });
    process.exit(0);
  }
  if (await portOuvert()) throw new Error(`la table tourne encore (port ${PORT}) : rien n'est rangé`);
  dire(`partie finie au tour ${E.tour} → archives/${nom}/`);
  // 1. ranger
  const sortie = execFileSync(node, [abs('outils', 'archiver-partie.mjs'), '--nom', nom, '--sans-installer'], { cwd: RACINE, encoding: 'utf8' });
  dire(sortie.trim().split(NL).filter((l) => /rangés dans/.test(l)).map((l) => l.trim()).join(' ; ') || 'partie rangée');
  const dest = abs('archives', nom);
  // 2. le palmarès suit la partie
  if (fs.existsSync(abs('palmares')) && fs.readdirSync(abs('palmares')).length) {
    fs.renameSync(abs('palmares'), path.join(dest, 'palmares'));
    fs.mkdirSync(abs('palmares'), { recursive: true });
    dire('palmarès rangé avec la partie');
  }
  // 3. le réglage du chef des armées reste
  if (fs.existsSync(path.join(dest, 'conseil', 'modes.json'))) { fs.mkdirSync(abs('conseil'), { recursive: true }); fs.copyFileSync(path.join(dest, 'conseil', 'modes.json'), abs('conseil', 'modes.json')); }
  // 4. ouvrir la composition de la suivante
  dire(execFileSync(node, [abs('outils', 'composition.mjs'), 'ouvrir'], { cwd: RACINE, encoding: 'utf8' }).trim().split(NL).pop());
} catch (e) {
  code = 1;
  dire(`ÉCHEC : ${String(e.stderr || e.message || e).trim().slice(0, 600)}`);
} finally {
  if (arg('--relancer') && !arg('--essai')) { try { relancer(); } catch (e) { dire(`table NON relancée : ${e.message}`); code = 1; } }
}
process.exit(code);
