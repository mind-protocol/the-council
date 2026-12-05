// Les instantanés de la partie : une copie de tout ce qui change d'un tour à l'autre, prise après chaque
// résolution de l'arbitre. Ils servent à revenir en arrière après un accroc, à rejouer un tour autrement,
// et à reporter l'état d'une bataille dans la suivante.
//
//   node outils/instantane.mjs lister
//   node outils/instantane.mjs prendre [nom]            une copie de l'état présent (nom libre, sinon l'heure)
//   node outils/instantane.mjs restaurer <nom>          SERVEUR ARRÊTÉ : remet l'état de cet instantané
//
// Le serveur en prend un tout seul après chaque tour résolu : instantanes/<échelle>/apres-tour-NN/.
// Restaurer « apres-tour-12 » remet la partie au début du tour 13 : les feuilles, comptes rendus et dossiers
// de l'arbitre des tours 13 et suivants sont mis de côté (jamais effacés) dans instantanes/ecartes-<date>/,
// et une copie de l'état d'avant la restauration est prise d'abord. Limite : la session de l'arbitre et celle
// du chef des armées gardent le souvenir des tours effacés ; pour rejouer proprement, supprimer aussi
// mj/session.json et conseil/session-*.json, ce qui leur ouvre une session neuve.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DOSSIER = path.join(RACINE, 'instantanes');
// ce qui fait l'état d'une partie ; le reste (règles, carte, page, prompts) ne change pas d'un tour à l'autre
const QUOI = ['partie.json', 'etat', 'ia', 'conseil', 'chat', 'mj', 'brouillons'];
// ce qui s'accumule tour par tour : on ne le copie pas (il est déjà rangé par tour), on l'écarte en restaurant
const PAR_TOUR = ['ordres', 'comptes-rendus', 'mj'];
const deux = (n) => String(n).padStart(2, '0');

/** Copie l'état présent dans instantanes/<nom>. Rend le chemin, ou null si rien n'a été copié. */
export function prendre(nom, note = {}) {
  const dest = path.join(DOSSIER, nom);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  let n = 0;
  for (const q of QUOI) {
    const src = path.join(RACINE, q);
    if (!fs.existsSync(src)) continue;
    // les dossiers de l'arbitre sont déjà rangés par tour : inutile de les recopier à chaque instantané
    fs.cpSync(src, path.join(dest, q), { recursive: true, filter: (f) => !/dossier-tour-\d+/.test(path.basename(f)) });
    n++;
  }
  if (!n) { fs.rmSync(dest, { recursive: true, force: true }); return null; }
  let partie = null;
  try { partie = JSON.parse(fs.readFileSync(path.join(RACINE, 'partie.json'), 'utf8')); } catch { /* partie illisible : l'instantané vaut quand même */ }
  fs.writeFileSync(path.join(dest, 'instantane.json'), JSON.stringify({ nom, pris_le: new Date().toISOString(), echelles: partie?.echelles || null, ...note }, null, 2));
  return dest;
}

/** L'instantané que le serveur prend après la résolution d'un tour. */
export function prendreApresTour(ech, tour) {
  return prendre(path.join(ech, `apres-tour-${deux(tour)}`), { echelle: ech, apres_tour: tour });
}

export function lister() {
  const trouves = [];
  const voir = (rel) => {
    const d = path.join(DOSSIER, rel);
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (!f.isDirectory()) continue;
      const r = path.join(rel, f.name), fiche = path.join(DOSSIER, r, 'instantane.json');
      if (fs.existsSync(fiche)) { try { trouves.push({ ...JSON.parse(fs.readFileSync(fiche, 'utf8')), nom: r.replaceAll('\\', '/') }); } catch { /* fiche illisible */ } }
      else if (!rel) voir(r);
    }
  };
  voir('');
  return trouves.sort((a, b) => String(a.pris_le).localeCompare(String(b.pris_le)));
}

/** Remet l'état d'un instantané. À faire serveur arrêté. Rend ce qui a été fait. */
export function restaurer(nom) {
  const src = path.join(DOSSIER, nom), fiche = path.join(src, 'instantane.json');
  if (!fs.existsSync(fiche)) throw new Error(`Pas d'instantané « ${nom} » (voir : node outils/instantane.mjs lister).`);
  const info = JSON.parse(fs.readFileSync(fiche, 'utf8'));
  const horodate = new Date().toISOString().replace(/[:.]/g, '-');
  const sauvegarde = prendre(`avant-restauration-${horodate}`, { avant_restauration_de: nom });
  // les fichiers rangés par tour, au-delà du tour de l'instantané, sont mis de côté
  const ecartes = [];
  if (Number.isInteger(info.apres_tour)) {
    const sousDossier = info.echelle && info.echelle !== 'ville' ? info.echelle : '';
    const cote = path.join(DOSSIER, `ecartes-${horodate}`);
    for (const q of PAR_TOUR) for (const d of [path.join(q, sousDossier), path.join(q, sousDossier, 'en-cours')]) {
      const dAbs = path.join(RACINE, d);
      if (!fs.existsSync(dAbs)) continue;
      for (const f of fs.readdirSync(dAbs)) {
        const m = /^(?:dossier-)?tour-(\d+)[-.]/.exec(f);
        if (!m || Number(m[1]) <= info.apres_tour) continue;
        fs.mkdirSync(path.join(cote, d), { recursive: true });
        fs.renameSync(path.join(dAbs, f), path.join(cote, d, f));
        ecartes.push(path.join(d, f).replaceAll('\\', '/'));
      }
    }
  }
  for (const q of QUOI) {
    const s = path.join(src, q), d = path.join(RACINE, q);
    if (!fs.existsSync(s)) continue;
    if (q === 'mj') {
      // le dossier de l'arbitre garde ses dossiers par tour : on ne remet que ses fichiers courants
      for (const f of fs.readdirSync(s)) if (!/^dossier-tour-\d+/.test(f)) fs.cpSync(path.join(s, f), path.join(d, f), { recursive: true });
      continue;
    }
    fs.rmSync(d, { recursive: true, force: true });
    fs.cpSync(s, d, { recursive: true });
  }
  return { restaure: nom, info, sauvegarde, ecartes };
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , action, nom] = process.argv;
  try {
    if (action === 'lister') {
      const l = lister();
      if (!l.length) console.log('Aucun instantané.');
      for (const i of l) console.log(`${i.nom.padEnd(38)} ${String(i.pris_le).slice(0, 19).replace('T', ' ')}  ${Object.entries(i.echelles || {}).map(([e, v]) => `${e} : tour ${v.tour}, ${v.phase}`).join(' ; ')}`);
    } else if (action === 'prendre') {
      const n = nom || `a-la-main-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      console.log(prendre(n, { a_la_main: true }) ? `Instantané pris : instantanes/${n}` : 'Rien à copier.');
    } else if (action === 'restaurer' && nom) {
      const r = restaurer(nom);
      console.log(`État remis : ${r.restaure}.`);
      console.log(`L'état d'avant est gardé dans ${path.relative(RACINE, r.sauvegarde)}.`);
      if (r.ecartes.length) console.log(`${r.ecartes.length} fichier(s) des tours suivants mis de côté dans instantanes/ecartes-….`);
      console.log('Pour rejouer proprement, supprimer aussi mj/session.json et conseil/session-*.json, puis relancer le serveur.');
    } else {
      console.log('Usage : node outils/instantane.mjs lister | prendre [nom] | restaurer <nom>');
      process.exit(1);
    }
  } catch (e) { console.error(e.message); process.exit(1); }
}
