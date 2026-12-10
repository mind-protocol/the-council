// LE VIEUX SEPTUAIRE (donnees/septuaire.json) : un lieu nommé sur la colline de Visenya, qui n'est pas un quartier de plus.
// On le prend par surprise ou sur un poste dégarni ; qui l'a se défend avec la colère de la ville plutôt qu'avec des piques.
//
//   TENU      le camp qui a dans l'enclos une garnison en ordre (ni ébranlée ni en déroute) d'au moins `garnison_min` hommes,
//             et que l'autre camp n'y a pas. Aux Noirs : +`tenu_points` au score (resoudre.mjs, score).
//   CHAIRE    une proclamation réussie faite DEPUIS l'enclos par le camp qui le tient porte aussi, comme un geste de faveur,
//             dans les `chaire_quartiers` quartiers voisins les plus proches (peuple.mjs, jouerGeste), `chaire_par_jour` fois par jour.
//   SACRILÈGE un combat dans l'enclos (horloge-resout.mjs et resoudre.mjs, combat) ou un feu que l'arbitre y constate
//             (node outils/septuaire.mjs sacrilege <camp>) monte la colère de `sacrilege_colere` CONTRE l'attaquant dans tous
//             les quartiers dans les murs. Une fois par combat.
//   APAISER   tenu par les Verts, le septuaire apaise : toutes les `apaise_heures` heures de jeu, la colère contre les Verts
//             baisse de 1 dans son quartier et ses quartiers voisins (chronologie.mjs, au début du tour).
//
// En ligne de commande (arbitre) :
//   node outils/septuaire.mjs                      qui le tient, et ce qui s'y est passé
//   node outils/septuaire.mjs sacrilege <noirs|verts> ["raison"]   un feu (ou un acte) sacrilège : la colère monte contre ce camp
//   node outils/septuaire.mjs porte <ouverte|fermee|barree|enfoncee|feu>   l'état de la porte de l'enclos
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { monterContre, AUTRE } from './colere.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const racine = () => process.env.WARGAME_RACINE || ICI;
const lire = (...p) => { try { return JSON.parse(fs.readFileSync(path.join(racine(), ...p), 'utf8')); } catch { return null; } };

export const DEFAUT = { garnison_min: 150, tenu_points: 3, chaire_quartiers: 3, chaire_par_jour: 1, sacrilege_colere: 2, apaise_heures: 3 };
export function lirePlan() { return lire('donnees', 'septuaire.json'); }
export const regles = (plan = lirePlan()) => ({ ...DEFAUT, ...(plan?.regles || {}) });

// l'enclos, en mètres de carte
export function enclos(plan = lirePlan()) {
  if (!plan?.monde || !Array.isArray(plan.enceinte_poly)) return null;
  const [ox, oy] = plan.monde.origine, s = plan.monde.echelle;
  return plan.enceinte_poly.map(([x, y]) => [ox + s * x, oy - s * y]);
}
function dansPoly(x, y, P) {
  let d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
export function dansLeSeptuaire(p, plan = lirePlan()) {
  const E = enclos(plan);
  return !!E && Number.isFinite(p?.x) && Number.isFinite(p?.y) && !p.a_bord_de && dansPoly(p.x, p.y, E);
}

const famille = (types, q) => (types ? Object.keys(types).find((k) => types[k] && typeof types[k] === 'object' && types[k][q.type]) : null);
const enOrdre = (p) => p.effectif > 0 && !/[ée]branl|d[ée]route|rendu|abattu|d[ée]truit/i.test(p.etat || '');
/** Le camp qui tient le septuaire : 'noirs', 'verts', 'dispute' (garnisons des deux), ou null. */
export function tenant(verite, { types = lire('donnees', 'types-pions.json'), plan = lirePlan() } = {}) {
  const R = regles(plan), camps = new Set();
  for (const p of verite?.pions || []) {
    if (!AUTRE[p.camp] || !enOrdre(p) || p.effectif < R.garnison_min) continue;
    if (types && famille(types, p) !== 'troupes') continue;
    if (dansLeSeptuaire(p, plan)) camps.add(p.camp);
  }
  return camps.size === 2 ? 'dispute' : camps.size ? [...camps][0] : null;
}

// les quartiers de la carte (donnees/secteurs.json) : dans les murs, et les voisins les plus proches du septuaire
const carteSecteurs = () => lire('donnees', 'secteurs.json');
export function quartiersVoisins(n = regles().chaire_quartiers, plan = lirePlan(), carte = carteSecteurs()) {
  const sid = plan?.secteur, S = carte?.secteurs || [], c = S.find((x) => x.id === sid)?.centre;
  if (!sid || !c) return [];
  const ids = [...new Set((carte.liens || []).filter((l) => l.de === sid || l.vers === sid).map((l) => (l.de === sid ? l.vers : l.de)))];
  return ids.map((id) => S.find((x) => x.id === id)).filter((x) => x && x.dedans && x.nature === 'ville' && x.centre)
    .sort((a, b) => Math.hypot(a.centre[0] - c[0], a.centre[1] - c[1]) - Math.hypot(b.centre[0] - c[0], b.centre[1] - c[1])).slice(0, n).map((x) => x.id);
}
const quartiersDansLesMurs = (carte = carteSecteurs()) => (carte?.secteurs || []).filter((x) => x.dedans && x.nature === 'ville').map((x) => x.id);

const memoire = (verite) => (verite.septuaire ||= { _: 'ARBITRE SEUL. Ce que le vieux septuaire a vu (outils/septuaire.mjs).' });

/** SACRILÈGE : la colère monte contre `camp` dans tous les quartiers dans les murs. `cle` : une fois par combat. */
export function sacrilege(verite, camp, { tour = null, raison = 'combat dans le septuaire', cle = null, plan = lirePlan() } = {}) {
  if (!AUTRE[camp]) return null;
  const M = memoire(verite), n = regles(plan).sacrilege_colere;
  M.sacrileges ||= [];
  if (cle && M.sacrileges.some((x) => x.cle === cle)) return null;
  const touches = [];
  for (const id of quartiersDansLesMurs()) { const s = verite.secteurs?.[id]; if (!s) continue; monterContre(s, n, camp); touches.push(id); }
  const x = { tour, camp, raison, ...(cle ? { cle } : {}), quartiers: touches.length, colere: n };
  M.sacrileges.push(x);
  return x;
}

/** CHAIRE : après une proclamation réussie faite depuis l'enclos par le camp qui le tient. Rend les quartiers touchés. */
export function chaire(verite, pion, camp, { tour = null, heure = 0, jour = null, faveur, types } = {}) {
  const plan = lirePlan(), R = regles(plan);
  if (!pion || !dansLeSeptuaire(pion, plan) || tenant(verite, { types, plan }) !== camp) return null;
  const M = memoire(verite), k = (M.chaire ||= {})[camp];
  if (jour != null && k?.jour === jour && k.n >= R.chaire_par_jour) return { refus: `la chaire a déjà parlé pour les ${camp} aujourd'hui` };
  M.chaire[camp] = { jour, n: (k?.jour === jour ? k.n : 0) + 1, tour };
  const portes = [];
  for (const id of quartiersVoisins(R.chaire_quartiers, plan)) { const f = faveur(verite, id, camp, { tour, heure }); portes.push({ quartier: id, effet: f.erreur ? 'rien (' + f.erreur + ')' : f.effet, colere: f.colere, contre: f.contre }); }
  return { quartiers: portes };
}

/** APAISER : tenu par les Verts, toutes les `apaise_heures` heures, −1 à la colère contre les Verts dans le quartier et ses voisins. */
export function apaiser(verite, tour, moment = null, { types } = {}) {
  const plan = lirePlan(), R = regles(plan);
  if (!plan || tenant(verite, { types, plan }) !== 'verts') return [];
  const h = moment && Number.isFinite(Number(moment.heure)) ? (Number(moment.jour) || 0) * 24 + Number(moment.heure) : tour;
  const M = memoire(verite);
  if (Number.isFinite(M.apaise_h) && h - M.apaise_h < R.apaise_heures) return [];
  if (!Number.isFinite(M.apaise_h)) { M.apaise_h = h; return []; }      // le compte commence quand les Verts le tiennent
  M.apaise_h = h;
  const faits = [];
  for (const id of [plan.secteur, ...quartiersVoisins(R.chaire_quartiers, plan)]) {
    const s = verite.secteurs?.[id];
    if (s && s.contre === 'verts' && (s.colere || 0) > 0) { s.colere -= 1; if (!s.colere) s.contre = null; faits.push(id); }
  }
  return faits;
}
/** Le compte de l'apaisement repart quand les Verts ne le tiennent plus. */
export function oublierSiPerdu(verite, { types } = {}) { if (verite.septuaire && tenant(verite, { types }) !== 'verts') delete verite.septuaire.apaise_h; }

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = path.join(racine(), 'etat', 'verite.json'), verite = JSON.parse(fs.readFileSync(f, 'utf8'));
  const tourCourant = () => lire('partie.json')?.echelles?.ville?.tour ?? null;
  const [cmd, a, ...reste] = process.argv.slice(2);
  if (!cmd) {
    const M = verite.septuaire || {};
    console.log(`LE VIEUX SEPTUAIRE — tenu par : ${tenant(verite) || 'personne'} ; porte : ${M.porte || lirePlan()?.lieux?.find((l) => l.genre === 'porte')?.etat || '?'}`);
    console.log(`  quartiers voisins (chaire, apaisement) : ${quartiersVoisins().join(', ')}`);
    for (const x of M.sacrileges || []) console.log(`  sacrilège au tour ${x.tour} : ${x.raison} — colère +${x.colere} contre les ${x.camp} dans ${x.quartiers} quartiers`);
  } else if (cmd === 'sacrilege') {
    const x = sacrilege(verite, a, { tour: tourCourant(), raison: reste.join(' ') || 'feu dans le septuaire' });
    if (!x) { console.error('usage : node outils/septuaire.mjs sacrilege <noirs|verts> ["raison"]'); process.exit(1); }
    fs.writeFileSync(f, JSON.stringify(verite, null, 2) + '\n');
    console.log(`Sacrilège : colère +${x.colere} contre les ${a} dans ${x.quartiers} quartiers dans les murs.`);
  } else if (cmd === 'porte') {
    if (!/^(ouverte|fermee|barree|enfoncee|feu)$/.test(a || '')) { console.error('usage : node outils/septuaire.mjs porte <ouverte|fermee|barree|enfoncee|feu>'); process.exit(1); }
    memoire(verite).porte = a; fs.writeFileSync(f, JSON.stringify(verite, null, 2) + '\n');
    console.log(`Porte du septuaire : ${a}.`);
  } else { console.error('commandes : (rien) | sacrilege <camp> ["raison"] | porte <etat>'); process.exit(1); }
}
