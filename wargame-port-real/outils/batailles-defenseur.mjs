// Range les troupes d'un camp qui DÉFEND en batailles, une par poste, chacune sous son commandant — pour le
// commandement par cavaliers (livret, chapitre 13 bis). Écrit etat/batailles.json (ce camp seulement) et N'AFFICHE QUE
// DES COMPTES : on peut le lancer sans rien apprendre du camp. Le détail va au journal de l'arbitre (mj/calculs.jsonl).
//
//   node outils/batailles-defenseur.mjs                    dit ce qui serait rangé chez les Verts, n'écrit rien
//   node outils/batailles-defenseur.mjs --ecrire           l'enregistre
//   node outils/batailles-defenseur.mjs noirs --ecrire     pour un autre camp
//   --max N         N batailles au plus (hors château) : la plus petite rejoint la plus proche, ses troupes y sont détachées
//   --seul          une troupe seule à son poste reste hors bataille (par défaut elle forme la sienne, sous son capitaine)
//   --racine <dossier>   une autre copie du projet (ou la variable WARGAME_RACINE)
//
// Le rangement :
//   - LE CHÂTEAU À PART : les troupes des secteurs de nature « chateau » forment la garnison, jamais fondue dans une autre ;
//   - UNE PORTE TENUE : les troupes du secteur d'une porte (dedans ou dehors, etat/verite.json → portes) forment sa garde ;
//   - AILLEURS : une bataille par secteur ; les navires du camp forment une flotte, quel que soit leur secteur ;
//   - HORS BATAILLE : dragons, personnes, trésor, réseaux et soutiens (tout ce qui n'est ni troupe, ni défense, ni engin,
//     ni navire), les troupes rendues, détruites ou en déroute, et ce qui est embarqué. Le souverain les commande en personne.
// Le commandant se tient avec la troupe la plus nombreuse. Les identifiants sont neutres (« <camp>-b1 »…) : ils
// paraissent au journal du serveur, les noms non. Une bataille qui garde son chef garde son identifiant.
// Ensuite, réorganiser est un ordre de la feuille du souverain (rattacher, détacher), que l'arbitre applique avec
// outils/batailles.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (nom) => { const i = args.indexOf('--' + nom); return i >= 0 ? args[i + 1] : null; };
const RACINE = path.resolve(opt('racine') || process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const camp = args.find((a, i) => !a.startsWith('--') && !['--max', '--racine'].includes(args[i - 1])) || 'verts';
const ecrire = args.includes('--ecrire'), max = Number(opt('max')) || 0, seul = args.includes('--seul');
const abs = (...p) => path.join(RACINE, ...p);
const lire = (...p) => { try { return JSON.parse(fs.readFileSync(abs(...p), 'utf8')); } catch { return null; } };
const fin = (m) => { console.error(m); process.exit(1); };

const verite = lire('etat', 'verite.json'), carte = lire('donnees', 'secteurs.json'), types = lire('donnees', 'types-pions.json');
if (!verite || !carte || !types) fin('etat/verite.json, donnees/secteurs.json ou donnees/types-pions.json est introuvable.');
if (!['noirs', 'verts'].includes(camp)) fin('Camp : noirs ou verts.');
const familleDe = {};
for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) familleDe[id] = f;
const secteur = new Map(carte.secteurs.map((s) => [s.id, s]));
const porteDe = new Map();
for (const [nom, p] of Object.entries(verite.portes || {})) for (const s of [p.dedans, p.dehors]) if (s && !porteDe.has(s)) porteDe.set(s, nom);
const EN_BATAILLE = new Set(['troupes', 'defenses', 'engins', 'navires']);
const horsDeCombat = (p) => /rendu|d[ée]truit|d[ée]route|abattu|mort/i.test(`${p.etat || ''}`);
const poids = (p) => Number(p.effectif) || Number(p.nefs) || Number(p.engins) || 0;
const nomChef = (p) => p.chef || p.commandant || `le capitaine des ${p.nom}`;
const article = (nom) => String(nom || '').replace(/^L[ae]s? /, (m) => m.toLowerCase()).replace(/^L'/, "l'");

const miens = verite.pions.filter((p) => p.camp === camp);
const ranges = miens.filter((p) => EN_BATAILLE.has(familleDe[p.type]) && p.secteur && !p.a_bord_de && !horsDeCombat(p));
const groupes = new Map();      // clé → { genre, nom, pions }
const dans = (cle, genre, nom, p) => { if (!groupes.has(cle)) groupes.set(cle, { genre, nom, pions: [] }); groupes.get(cle).pions.push(p); };
for (const p of ranges) {
  const s = secteur.get(p.secteur);
  if (familleDe[p.type] === 'navires') dans('flotte', 'flotte', 'La flotte', p);
  else if (s?.nature === 'chateau') dans('chateau', 'chateau', `La garnison — ${article(s.nom)}`, p);
  else if (porteDe.has(p.secteur)) dans('porte:' + porteDe.get(p.secteur), 'porte', `La garde — ${article(porteDe.get(p.secteur))}`, p);
  else dans('secteur:' + p.secteur, 'secteur', `Le poste — ${article(s?.nom || p.secteur)}`, p);
}
let lots = [...groupes.values()];
if (seul) lots = lots.filter((g) => g.pions.length > 1 || g.genre === 'chateau');
// --max : la plus petite bataille hors château rejoint la plus proche (hors château elle aussi)
const centre = (g) => [g.pions.reduce((n, p) => n + (p.x ?? secteur.get(p.secteur)?.centre?.[0] ?? 0), 0) / g.pions.length, g.pions.reduce((n, p) => n + (p.y ?? secteur.get(p.secteur)?.centre?.[1] ?? 0), 0) / g.pions.length];
const force = (g) => g.pions.reduce((n, p) => n + poids(p), 0);
let fondues = 0;
for (let garde = 0; max > 0 && garde < 60; garde++) {
  const libres = lots.filter((g) => g.genre !== 'chateau');
  if (libres.length <= max || libres.length < 2) break;
  const petite = [...libres].sort((a, b) => a.pions.length - b.pions.length || force(a) - force(b))[0], [x, y] = centre(petite);
  const proche = libres.filter((g) => g !== petite).sort((a, b) => Math.hypot(centre(a)[0] - x, centre(a)[1] - y) - Math.hypot(centre(b)[0] - x, centre(b)[1] - y))[0];
  proche.pions.push(...petite.pions); lots = lots.filter((g) => g !== petite); fondues++;
}

const tout = lire('etat', 'batailles.json') || { _lisez_moi: "Les batailles de chaque camp : un chef, la troupe avec laquelle il se tient (chef.pion), les troupes rangées sous lui (membres, la troupe du chef comprise). Tenu par outils/batailles.mjs.", noirs: [], verts: [] };
const anciennes = Array.isArray(tout[camp]) ? tout[camp] : [], neutre = new RegExp(`^${camp}-b\\d+$`);
const pris = new Set(), siege = (ps) => ps.find((p) => p.joueur)?.joueur || null;
const rangees = lots.sort((a, b) => (a.genre === 'chateau' ? -1 : b.genre === 'chateau' ? 1 : force(b) - force(a))).map((g) => {
  const tete = [...g.pions].sort((a, b) => poids(b) - poids(a))[0];
  let id = anciennes.find((a) => a.chef?.pion === tete.id && neutre.test(a.id) && !pris.has(a.id))?.id || null;
  return { g, tete, id };
});
for (const r of rangees) if (r.id) pris.add(r.id);
let n = 0;
for (const r of rangees) if (!r.id) { do n++; while (pris.has(`${camp}-b${n}`)); r.id = `${camp}-b${n}`; pris.add(r.id); }
const batailles = rangees.map(({ g, tete, id }) => ({ id, nom: g.nom, siege: siege(g.pions), chef: { nom: nomChef(tete), pion: tete.id }, membres: g.pions.map((p) => p.id) }));

const nRanges = batailles.reduce((k, b) => k + b.membres.length, 0);
console.log(`${camp} : ${batailles.length} bataille(s), ${nRanges} troupe(s) rangée(s), ${miens.length - nRanges} pion(s) hors bataille${fondues ? `, ${fondues} poste(s) fondu(s) dans un voisin (--max ${max})` : ''}${anciennes.length ? ` ; ${anciennes.length} bataille(s) d'avant remplacée(s)` : ''}.`);
if (!ecrire) { console.log("ESSAI : rien n'a été écrit (ajouter --ecrire)."); process.exit(0); }
tout[camp] = batailles;
fs.writeFileSync(abs('etat', 'batailles.json'), JSON.stringify(tout, null, 2) + '\n');
try {
  const tour = lire('partie.json')?.echelles?.ville?.tour ?? null;
  const ligne = `Batailles des ${camp} rangées par poste (outils/batailles-defenseur.mjs) : ${batailles.map((b) => `${b.nom} [${b.id}] (${b.membres.length} troupes, chef avec ${b.chef.pion})`).join(' ; ') || 'aucune'}`;
  fs.mkdirSync(abs('mj'), { recursive: true });
  fs.appendFileSync(abs('mj', 'calculs.jsonl'), JSON.stringify({ quand: new Date().toISOString(), tour, commande: `batailles-defenseur ${camp}`, lignes: [ligne], des: [], changements: [ligne], suite: [] }) + '\n');
} catch { /* le journal n'empêche rien */ }
console.log('Écrit dans etat/batailles.json ; le détail est au journal de l\'arbitre (mj/calculs.jsonl).');
