// Branche le vol de reconnaissance dessiné dans les fichiers partagés. À LANCER QUAND LA VOIE EST LIBRE
// (plus personne n'édite serveur.mjs, page/index.html, outils/vues.mjs ni prompts/mj.md), serveur arrêté.
//
//   node outils/patchs/brancher-vol.mjs --essai            dit ce qui serait fait, n'écrit rien
//   node outils/patchs/brancher-vol.mjs                    applique les quatre branchements
//   node outils/patchs/brancher-vol.mjs --sans mj,vues     en laisse de côté (noms : serveur, page, vues, mj)
//   node outils/patchs/brancher-vol.mjs --racine <dossier> sur une copie du projet
//
// Ce qu'il fait — rien d'autre, et aucun fichier n'est touché si une seule ancre manque :
//   serveur.mjs      3 lignes : l'import de outils/vol-serveur.mjs, sa création, et son passage dans le gestionnaire HTTP
//                    (GET, POST, DELETE /api/vol).
//   page/index.html  2 lignes : la feuille page/vol.css et le module page/vol.js.
//   outils/vues.mjs  1 import, 1 ligne de lecture, 3 lignes dans la boucle : ce que le dragon a survolé ce tour entre
//                    dans la vue de son camp, daté de la minute du vol, quand plus personne ne voit ce pion à la fin du tour.
//   prompts/mj.md    un alinéa, après celui du « dragon envoyé en reconnaissance » : le vol tracé est déjà résolu par le
//                    moteur (tirs compris) ; l'arbitre lance « node outils/vol.mjs appliquer » et ne rejoue rien.
//                    C'EST UNE PROPOSITION DE TEXTE : la relire avant de l'appliquer (ou --sans mj).
//
// Chaque ancre doit se trouver UNE fois, sinon le script s'arrête. Un branchement déjà fait est reconnu et sauté.
// Les fins de ligne sont celles de la ligne d'ancre (CRLF ou LF) : le fichier garde les siennes.
// Les fichiers neufs (outils/vol.mjs, outils/vol-serveur.mjs, page/vol.js, page/vol-route.js, page/vol.css) sont déjà
// en place : ils ne font rien tant que ces branchements ne sont pas appliqués.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const val = (nom) => { const i = args.indexOf('--' + nom); return i >= 0 ? args[i + 1] : null; };
const RACINE = path.resolve(val('racine') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const essai = args.includes('--essai');
const sans = new Set((val('sans') || '').split(',').map((s) => s.trim()).filter(Boolean));

const MJ = [
  "- **Le vol de reconnaissance tracé** : quand un souverain a dessiné la route de son dragon, il existe",
  "  `etat/vols/tour-NN-<dragon>.json` (format `wargame-port-real/vol@1`). C'est son ordre du tour, et le seul : **un",
  "  souverain qui vole ne commande pas**. S'il a aussi rendu une feuille, n'en exécute rien ; aucun de ses cavaliers ne",
  "  part, et les rapports arrivés ce tour l'attendent : il les lira au tour suivant.",
  "  - **Ce vol est déjà résolu par le moteur** (`outils/vol.mjs`), sur les places du début du tour, avant tout autre",
  "    ordre de l'heure : la route, ce que le dragon voit minute par minute, et **les tirs de scorpions, dés compris**",
  "    (une passe par batterie à moins de 350 m d'un tronçon bas, dans l'ordre de la route ; nuit ou feu : −2 ; première",
  "    batterie sans alarme au château : −2 de surprise). **Ne rejoue aucun de ces tirs** et n'en ajoute pas.",
  "  - **En premier, avant de résoudre quoi que ce soit** : `node outils/vol.mjs appliquer`. Il écrit dans la vérité les",
  "    blessures, l'état du cavalier et la place du dragon, et tout le calcul au journal. Relancé, il ne refait rien.",
  "    `node outils/vol.mjs` (sans argument) relit le résultat.",
  "  - Les fins possibles : le dragon **se pose** au bout de sa route ; il **rompt** sous les traits (le vol s'arrête à",
  "    cette minute, il rentre se poser d'où il est parti) ; il est **abattu** ou **perd son cavalier** (il reste au point",
  "    de la route où le trait l'a pris — un dragon sans cavalier, c'est toi qui le places ensuite). Rien de ce qu'il",
  "    aurait vu après l'arrêt n'entre dans la vue de son camp.",
  "  - `vus` : **n'y touche pas** et ne le recopie nulle part : `outils/vues.mjs` le verse lui-même dans la vue du camp,",
  "    daté de la minute. La table du joueur a déjà montré le vol, tirs compris : ton récit doit dire la même chose.",
  "  - Ce vol est l'action du dragon pour ce tour : il ne fait rien d'autre. Les troupes ont ensuite bougé : ce qu'il a",
  "    vu date **du début de l'heure**.",
  "  - Dans le compte rendu de ce camp : ce que le dragon a vu, les tirs essuyés et leur effet, tels que le moteur les a",
  "    joués, et ceci, en clair : « vous étiez en vol, aucun ordre n'est parti ».",
];

// { fichier, deja (texte qui prouve que c'est fait), ancre (une ligne, ou le début d'une ligne), ou ('apres' | 'avant'), lignes }
const BRANCHEMENTS = {
  serveur: [
    { fichier: 'serveur.mjs', deja: "from './outils/vol-serveur.mjs'", ancre: "import { creerBataillesServeur } from './outils/batailles-serveur.mjs';", ou: 'apres',
      lignes: ["import { creerVolServeur } from './outils/vol-serveur.mjs';"] },
    { fichier: 'serveur.mjs', deja: 'const volServeur = creerVolServeur(', ancre: 'const bataillesServeur = creerBataillesServeur(', ou: 'apres',
      lignes: ["// le vol de reconnaissance dessiné : la table trace la route, le serveur ne rend que ce qui est déjà survolé (outils/vol-serveur.mjs)", "const volServeur = creerVolServeur({ racine: RACINE, lirePartie, tour: () => etatDuTour(lirePartie(), 'ville'), estHumain });"] },
    { fichier: 'serveur.mjs', deja: 'await volServeur.traiter(req, res, url)', ancre: '    if (await bataillesServeur.traiter(req, res, url)) return;', ou: 'apres',
      lignes: ['    if (await volServeur.traiter(req, res, url)) return;'] },
  ],
  page: [
    { fichier: 'page/index.html', deja: 'href="/page/vol.css"', ancre: '<link rel="stylesheet" href="/page/style.css">', ou: 'apres',
      lignes: ['<link rel="stylesheet" href="/page/vol.css">'] },
    { fichier: 'page/index.html', deja: 'src="/page/vol.js"', ancre: '<script type="module" src="/page/debug.js"></script>', ou: 'apres',
      lignes: ['<script type="module" src="/page/vol.js"></script>'] },
  ],
  vues: [
    { fichier: 'outils/vues.mjs', deja: "from './vol.mjs'", ancre: "pourLaVue as cavaliersPourLaVue } from './cavaliers.mjs';", ou: 'apres',
      lignes: ["import { observationDuVol, volsDuCamp } from './vol.mjs';"] },
    { fichier: 'outils/vues.mjs', deja: 'const volDuTour =', ancre: 'const bilan = {};', ou: 'avant',
      lignes: ["// Le vol de reconnaissance dessiné (outils/vol.mjs) : celui de ce tour ; à défaut celui du tour d'avant, si l'arbitre a déjà avancé le tour.",
        "const volDuTour = Object.fromEntries(['noirs', 'verts'].map((k) => [k, volsDuCamp(RACINE, tour, k, { jouer: !essai })]));      // résolus : tirs joués avant toute vue"] },
    { fichier: 'outils/vues.mjs', deja: 'duVol = !vu && !jamaisCalcule(p) ? observationDuVol(volDuTour[camp]', ancre: '    if (dit) { sorties.push(dit); n.vus++; continue; }', ou: 'apres',
      lignes: ["    // ce que le dragon a survolé pendant son vol tracé : gardé, daté de la minute du vol, si plus personne ne voit ce pion",
        "    // à la fin du tour et si le camp n'en sait rien de plus récent",
        "    { const duVol = !vu && !jamaisCalcule(p) ? observationDuVol(volDuTour[camp], p.id, { tour, connuAuTour: ancienne?.vu_au_tour, dureeTourHeures: dureeTour }) : null;",
        "      if (duVol) { sorties.push(duVol); n.vus++; continue; } }"] },
  ],
  mj: [
    { fichier: 'prompts/mj.md', deja: '**Le vol de reconnaissance tracé**', ancre: "  portée a sa passe de tir. C'est cette posture qui fait de lui les yeux du souverain dans `outils/vues.mjs`.", ou: 'apres', lignes: MJ },
  ],
};

const textes = new Map();
const lire = (rel) => { if (!textes.has(rel)) textes.set(rel, fs.readFileSync(path.join(RACINE, rel), 'utf8')); return textes.get(rel); };
const compte = (t, s) => t.split(s).length - 1;
const faits = [], erreurs = [];

for (const [nom, liste] of Object.entries(BRANCHEMENTS)) {
  if (sans.has(nom)) { faits.push(`laissé de côté : ${nom}`); continue; }
  for (const b of liste) {
    let t;
    try { t = lire(b.fichier); } catch { erreurs.push(`${b.fichier} : fichier introuvable`); continue; }
    if (t.includes(b.deja)) { faits.push(`déjà fait : ${b.fichier} — ${b.lignes[0].trim().slice(0, 70)}`); continue; }
    const n = compte(t, b.ancre);
    if (n !== 1) { erreurs.push(`${b.fichier} : l'ancre se trouve ${n} fois au lieu d'une — « ${b.ancre.trim().slice(0, 80)} »`); continue; }
    const i = t.indexOf(b.ancre);
    const debut = t.lastIndexOf('\n', i) + 1;                       // début de la ligne d'ancre
    let fin = t.indexOf('\n', i + b.ancre.length);                  // fin de la ligne d'ancre (son \n compris)
    const eol = fin > 0 && t[fin - 1] === '\r' ? '\r\n' : '\n';
    fin = fin < 0 ? t.length : fin + 1;
    const bloc = b.lignes.join(eol) + eol;
    const neuf = b.ou === 'avant' ? t.slice(0, debut) + bloc + t.slice(debut) : t.slice(0, fin) + (t.slice(0, fin).endsWith('\n') ? '' : eol) + bloc + t.slice(fin);
    textes.set(b.fichier, neuf);
    faits.push(`${essai ? 'à faire' : 'fait'} : ${b.fichier} — ${b.lignes.length} ligne(s) ${b.ou === 'avant' ? 'avant' : 'après'} « ${b.ancre.trim().slice(0, 60)} » (${eol === '\r\n' ? 'CRLF' : 'LF'})`);
  }
}

for (const f of faits) console.log('  ' + f);
if (erreurs.length) { for (const e of erreurs) console.error('  ERREUR ' + e); console.error('Rien n\'a été écrit.'); process.exit(1); }
if (!essai) for (const [rel, t] of textes) if (t !== fs.readFileSync(path.join(RACINE, rel), 'utf8')) fs.writeFileSync(path.join(RACINE, rel), t);
console.log(essai ? 'ESSAI : rien n\'a été écrit.' : `Branché dans ${RACINE}. Relancer le serveur ; vérifier avec  node outils/essais/vol.essai.mjs`);
