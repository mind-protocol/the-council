// Met la partie en place : écrit partie.json, etat/verite.json et les vues de chaque camp
// à partir de mise-en-place/pions-noirs.json, mise-en-place/pions-verts.json (la ville)
// et de donnees/theatre/situation.json (le théâtre).
//
//   node outils/installer-partie.mjs            n'écrit que ce qui manque
//   node outils/installer-partie.mjs --force    réécrit tout (la partie repart du tour 1)
//   … --de prochaine    prend les armées dans mise-en-place/prochaine/ (écrites par outils/composer.mjs)
//   … --veille          la partie commence à la veille de l'assaut : phase « plan », sans approche
//
// Après cela, c'est le MJ qui tient etat/ et qui avance le tour dans partie.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tout = process.argv.includes('--tout');           // réécrit aussi partie.json (mode, tour, sièges)
const force = tout || process.argv.includes('--force'); // réécrit l'état : la partie repart de la mise en place
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8'));
function ecrire(rel, objet, refaire = force) {
  const f = path.join(RACINE, rel);
  if (fs.existsSync(f) && !refaire) { console.log(`  (gardé)  ${rel}`); return; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(objet, null, 2) + '\n');
  console.log(`  écrit    ${rel}`);
}

const SIEGE_VERT = 'otto';
const iDe = process.argv.indexOf('--de');
const SOURCE = iDe > 0 ? `mise-en-place/${process.argv[iDe + 1]}` : 'mise-en-place';
const veille = process.argv.includes('--veille');
const noirs = lire(`${SOURCE}/pions-noirs.json`);
const verts = lire(`${SOURCE}/pions-verts.json`);
// qui tient quel siège, et le mode : on garde ce que la partie précédente avait réglé
const avant = fs.existsSync(path.join(RACINE, 'partie.json')) ? lire('partie.json') : null;
const tenu = (siege, defaut) => avant?.sieges?.[siege]?.tenu_par || defaut;
const types = lire('donnees/types-pions.json');
const familleDe = {};
for (const [famille, liste] of Object.entries(types)) if (!famille.startsWith('_'))
  for (const id of Object.keys(liste)) familleDe[id] = famille;

// ------------------------------------------------------------ partie.json
ecrire('partie.json', {
  _lisez_moi: "La partie, PUBLIQUE : mode, échelle active, tour et phase de chaque échelle, sièges. Le MJ avance echelles.<echelle>.tour / phase / moment à la fin de chaque résolution ; les pages se rechargent seules. mode : versus (tous les sièges sont tenus par des humains) | ia (les sièges « tenu_par: ia » sont joués par l'IA, lancée avant le MJ). phase de la ville : approche | assaut.",
  id: 'prise-de-port-real',
  nom: 'La prise de Port-Réal',
  variante: "Le complot des manteaux d'or a été découvert et purgé : les portes ne s'ouvriront pas seules.",
  mode: avant?.mode || 'ia',
  echelle: 'ville',
  echelles: {
    ville: veille ? { phase: 'plan', tour: 1, moment: lire('mise-en-place/catalogue.json').veille.moment } : { phase: 'approche', tour: 1, moment: "Premier jour, l'aube" },
    theatre: { phase: 'campagne', tour: 1, moment: 'Avant le départ' },
  },
  sieges: {
    rhaenyra: { nom: 'Rhaenyra Targaryen', role: 'La reine, la flotte Velaryon et les dragons de Peyredragon', camp: 'noirs', couleur: '#a3182b', tenu_par: tenu('rhaenyra', 'humain'), chef: { pion: 'syrax' } },
    daemon: { nom: 'Daemon Targaryen', role: "Le prince consort, l'ost des Conflans et Caraxès", camp: 'noirs', couleur: '#c2571a', tenu_par: tenu('daemon', 'humain'), chef: { pion: 'caraxes' } },
    [SIEGE_VERT]: { nom: 'Ser Otto Hightower', role: 'La Main du roi : le Guet, le Donjon Rouge, toute la défense', camp: 'verts', couleur: '#2f6b45', tenu_par: tenu(SIEGE_VERT, 'ia'), chef: { x: 3450, y: 1230, lieu: 'la tour de la Main, au Donjon Rouge' } },
  },
}, tout);

// ------------------------------------------------------- la ville : vérité
const courant = (p, camp) => {
  const { depart = {}, ...reste } = p;
  const depuis = {};
  if (p.effectif != null) depuis.effectif_depart = p.effectif;
  if (p.endurance != null) depuis.endurance_max = p.endurance;
  return {
    ...reste, ...depuis, camp, joueur: p.joueur || (camp === 'verts' ? SIEGE_VERT : null),
    x: depart.x ?? null, y: depart.y ?? null, secteur: depart.secteur ?? null, lieu: depart.lieu ?? null,
    posture: depart.posture ?? null, a_bord_de: depart.a_bord_de ?? null, depart,
  };
};
const pionsNoirs = noirs.pions.map((p) => courant(p, 'noirs'));
const pionsVerts = verts.pions.map((p) => courant(p, 'verts'));
ecrire('etat/verite.json', {
  _lisez_moi: "LA VÉRITÉ. Fichier du MJ seul : ni les joueurs ni l'IA ne le lisent, le serveur ne l'envoie qu'à la vue « arbitre ». x, y, secteur, posture sont l'état COURANT ; « depart » garde la mise en place. Écrit au départ par outils/installer-partie.mjs, tenu ensuite par le MJ.",
  situation: { noirs: noirs.situation, verts: verts.situation },
  pions: [...pionsNoirs, ...pionsVerts],
});

// ---------------------------------------------------------- la ville : vues
const force1 = ({ depart, connu_des_noirs, connu_des_verts, camp, ...p }) => p;   // un camp voit ses propres pions en entier
const genreDe = (type) => ({ dragons: 'dragon', personnes: type === 'tresor' ? 'lieu' : 'personne', navires: 'navires', defenses: 'engin' }[familleDe[type]] || 'troupe');
const obsDesNoirs = [];
for (const p of pionsVerts) {
  if (p.connu_des_noirs === 'non' || !p.connu_des_noirs) continue;
  const sur = p.connu_des_noirs === 'oui';
  const quoi = types[familleDe[p.type]]?.[p.type]?.nom || p.type;
  obsDesNoirs.push({
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p.type), titre: p.nom,
    estimation: sur
      ? [quoi, p.effectif ? `${p.effectif} hommes` : null, p.lieu, p.posture].filter(Boolean).join(' — ')
      : `${quoi} : on sait qu'il existe, ni où ni combien`,
    source: sur ? 'connaissance commune et réseau de Mysaria' : 'bruits de la ville',
    age: sur ? '1 jour' : 'plusieurs jours', age_heures: sur ? 24 : 96,
    certitude: sur ? 'confirmé' : 'rumeur',
    x: sur ? p.x : null, y: sur ? p.y : null, secteur: sur ? p.secteur : null,
  });
}
// Ce que les Verts savent des Noirs : champ connu_des_verts de chaque pion noir
// (« oui » = position connue ; « vaguement » = existence seule, sans lieu ni effectif ; « non » = rien).
const obsDesVerts = [];
for (const p of pionsNoirs) {
  if (!p.connu_des_verts || p.connu_des_verts === 'non') continue;
  const sur = p.connu_des_verts === 'oui', famille = familleDe[p.type];
  const quoi = types[famille]?.[p.type]?.nom || p.type;
  obsDesVerts.push({
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p.type), titre: famille === 'dragons' || sur ? p.nom : quoi,
    estimation: sur ? [quoi, p.lieu, p.posture].filter(Boolean).join(' — ') : `${quoi} : on sait qu'il est là dehors, ni où ni combien`,
    source: sur ? 'guetteurs des remparts' : 'guetteurs, fuyards et bruits de faubourg',
    age: sur ? '2 heures' : '1 jour', age_heures: sur ? 2 : 24, certitude: sur ? 'probable' : 'rumeur',
    x: sur ? p.x : null, y: sur ? p.y : null, secteur: sur ? p.secteur : null,
  });
}
const entete = (camp) => `Ce que le camp des ${camp} voit et sait. Écrit au départ par outils/installer-partie.mjs, RÉÉCRIT PAR LE MJ à chaque tour. forces : les pions du camp (joueur = le siège qui les commande ; x, y font foi). observations : ce que le camp croit savoir de l'autre (certitude : confirmé | probable | douteux | rumeur ; x, y null = sans lieu).`;
ecrire('etat/vue-noirs.json', { _lisez_moi: entete('Noirs'), camp: 'noirs', tour: 1, situation: noirs.situation, forces: pionsNoirs.map(force1), observations: obsDesNoirs });
ecrire('etat/vue-verts.json', { _lisez_moi: entete('Verts'), camp: 'verts', tour: 1, situation: verts.situation, forces: pionsVerts.map(force1), observations: obsDesVerts });

// Les tirages secrets du livret (loyautés, Vhagar, trésor, vent) : rangés dans la vérité, jamais affichés.
if (fs.existsSync(path.join(RACINE, 'outils', 'tirages.mjs')))
  execFileSync(process.execPath, [path.join(RACINE, 'outils', 'tirages.mjs')], { stdio: 'inherit' });
// Ce que chaque camp voit à l'aube (éclaireurs compris) : calculé par le script du MJ, quand l'état vient d'être refait.
if (force && fs.existsSync(path.join(RACINE, 'outils', 'vues.mjs')))
  execFileSync(process.execPath, [path.join(RACINE, 'outils', 'vues.mjs')], { stdio: 'inherit' });

// ------------------------------------------------------------- le théâtre
// La situation du théâtre ne connaît que les Noirs et leurs observations : les Verts n'y ont encore ni pions ni vue.
if (fs.existsSync(path.join(RACINE, 'donnees/theatre/situation.json'))) {
  const th = lire('donnees/theatre/situation.json');
  ecrire('etat/theatre/vue-noirs.json', {
    _lisez_moi: entete('Noirs') + ' Échelle du théâtre, en kilomètres. Tiré de donnees/theatre/situation.json.',
    camp: 'noirs', tour: 1,
    forces: th.forces.map(({ partage, commandant, repere, ...f }) => ({ ...f, chef: commandant, secteur: null })),
    observations: th.observations.map(({ visible_par, repere, ...o }) => ({ ...o, secteur: null })),
  });
  ecrire('etat/theatre/vue-verts.json', {
    _lisez_moi: entete('Verts') + ' Échelle du théâtre : VIDE pour l\'instant, les données du théâtre ne décrivent que les Noirs.',
    camp: 'verts', tour: 1, forces: [], observations: [],
  });
}

// regles.json : copie de la configuration de la ville, pour les prompts qui la citent.
const ville = lire('echelles/ville.json');
fs.writeFileSync(path.join(RACINE, 'regles.json'), JSON.stringify({ ...ville, _lisez_moi: "COPIE de echelles/ville.json, refaite par outils/installer-partie.mjs. Ne pas modifier ici : modifier echelles/ville.json." }, null, 2) + '\n');
console.log('  écrit    regles.json (copie de echelles/ville.json)');
for (const d of ['ordres', 'brouillons', 'comptes-rendus', 'chat', 'mj', 'ia']) fs.mkdirSync(path.join(RACINE, d), { recursive: true });
console.log(`Partie en place : ${pionsNoirs.length} pions noirs, ${pionsVerts.length} pions verts, ${obsDesNoirs.length} observations pour les Noirs, ${obsDesVerts.length} pour les Verts.`);
