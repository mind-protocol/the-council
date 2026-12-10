// Les lieux du plan du château (donnees/donjon.json, ou echelles/ville.json « fichiers.chateau ») et les POSTES des
// troupes, en module sans ligne de commande : outils/chateau.mjs exécute la sienne à l'import, d'où cette copie.
// Sert au moteur (outils/horloge-suit.mjs, outils/executer.mjs), au dossier de l'arbitre, à outils/vues.mjs et à
// outils/postes-chateau.mjs.
//
//   lirePlan(racine)                          le plan, ou null
//   pointLieu(plan, lieu)                     son point (x, y) sur la carte de la ville, ou null (même calcul que chateau.mjs)
//   connuDe(lieu, camp)                       ce camp connaît-il ce lieu ? (`connu_de` absent : tout le monde)
//   trouverLieu(plan, ref, camp)              par son id ou son nom, parmi ceux que ce camp connaît (camp null : tous)
//   lieuAuPoint(plan, x, y, { camp, rayon })  le lieu connu dont le point est le plus proche, à `rayon` m près (40)
//   enceintesCloses(racine)                   les secteurs où toute troupe doit tenir un lieu nommé (etat/vision.json)
//   sansPoste(verite, enceintes, types)       les pions d'une enceinte close qui n'ont pas de `postes`
//   compterPostes(verite, enceintes, types)   par camp, des nombres seulement : sans poste, avec, lieux tenus, points partagés
//   lieuxConnus(plan, camp, { points })       les lieux qu'un camp connaît : { id, nom, genre[, x, y] }, pour ses commandants
//   recentrerOrdres(ordres, { verite, partie, plan, enceintes, carte })   avant l'horloge : l'ordre d'une troupe du
//                                             château vers une tour, un mur, une porte du plan ne la fait pas sortir de l'enceinte
//   poster(pion, lieu, plan)                  un seul poste, toute la troupe : postes, x, y au point, lieu = son nom
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
export const ENCEINTES_PAR_DEFAUT = ['donjon-rouge'];
export const RAYON_LIEU_M = 40;
const HORS_POSTE = ['dragons', 'navires', 'personnes', 'reseaux'];

export function lirePlan(racine = process.env.WARGAME_RACINE || ICI) {
  const rel = process.env.PLAN_CHATEAU || lireOuNul(path.join(racine, 'echelles', 'ville.json'))?.fichiers?.chateau || 'donnees/donjon.json';
  return lireOuNul(path.isAbsolute(rel) ? rel : path.join(racine, ...rel.split('/')));
}
const moy = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
export function pointLieu(plan, l) {
  if (!l) return null;
  if (Array.isArray(l.monde)) return l.monde;
  if (l.ailleurs || !plan?.monde) return null;
  const f = l.forme || {};
  const q = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? [f.cercle[0], f.cercle[1]] : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return q ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * q[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * q[1])] : null;
}
export const connuDe = (l, camp) => !camp || camp === 'arbitre' || !Array.isArray(l.connu_de) || l.connu_de.includes(camp);
export const normeLieu = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(le |la |les |l['’])/, '').trim();
export function trouverLieu(plan, ref, camp = null) {
  if (!plan || ref == null || ref === '') return null;
  const n = normeLieu(ref), connus = (plan.lieux || []).filter((l) => !l.sans_nom && connuDe(l, camp));
  return connus.find((l) => l.id === ref) || connus.find((l) => normeLieu(l.nom) === n) || null;
}
export function lieuAuPoint(plan, x, y, { camp = null, rayon = RAYON_LIEU_M } = {}) {
  if (!plan || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  let mieux = null;
  for (const l of plan.lieux || []) {
    if (l.sans_nom || !connuDe(l, camp)) continue;
    const pt = pointLieu(plan, l);
    if (!pt) continue;
    const d = Math.hypot(pt[0] - x, pt[1] - y);
    if (d <= rayon && (!mieux || d < mieux.d)) mieux = { l, d };
  }
  return mieux?.l || null;
}
export function enceintesCloses(racine = process.env.WARGAME_RACINE || ICI) {
  const r = lireOuNul(path.join(racine, 'etat', 'vision.json'))?.reglages?.enceintes_closes;
  return Array.isArray(r) ? r : ENCEINTES_PAR_DEFAUT;
}
const familleDe = (types, type) => { for (const [f, v] of Object.entries(types || {})) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f; return null; };
const HORS_JEU = /détruit|détruite|rendu|abattu|mort|absent|hors jeu/;
/** Doit-il tenir un poste ? Une troupe, un engin, une défense, un soutien — en jeu, à terre, dans une enceinte close. */
export function doitTenirPoste(p, enceintes, types = null) {
  if (!p?.camp || !enceintes.includes(p.secteur) || p.a_bord_de || HORS_JEU.test(`${p.etat || ''} ${p.posture || ''}`)) return false;
  const f = types ? familleDe(types, p.type) : null;
  if (f) return !HORS_POSTE.includes(f);
  return !/dragon|personne|tresor|reseau/.test(p.type || '') && (p.effectif == null || p.effectif > 0);
}
/**
 * À LA MISE EN PLACE : une troupe posée au château reçoit tout de suite son lieu du plan — le lieu nommé le plus proche
 * de son point, parmi ceux que son camp connaît (ni « dehors », ni hors du plan). Le camp qui TIENT l'enceinte est aussi
 * rattaché à elle quand il est posé à `rayon` mètres d'un lieu dont le point tombe dans le quartier voisin (une courtine,
 * une tour du mur) : sans cela un défenseur mis sur son rempart serait compté dehors. L'autre camp n'est jamais ramené
 * dedans. Rend le nombre de troupes postées.
 */
// À DÉCOUVERT SOUS UN DRAGON : une troupe postée dans un lieu « dehors » du plan (le pied d'un mur, le devant de la
// barbacane) n'a pas de toit, même si son secteur est « dans les murs ». Le feu de dragon la prend à découvert
// (outils/resoudre.mjs, dragon ; outils/horloge-resout.mjs, voler). Rend le lieu, ou null.
export function posteDehors(plan, p) {
  if (!plan || !p) return null;
  for (const x of Array.isArray(p.postes) ? p.postes : []) { const l = (plan.lieux || []).find((q) => q.id === x.lieu); if (l?.genre === 'dehors') return l; }
  return null;
}
// DANS UN FOUR : une troupe postée dans un passage voûté (genre « passage ») ou sous la voûte d'une porte qui ne ferme
// plus (enfoncée, ouverte, en brèche) est prise en enfilade par la flamme : la voûte ne l'abrite pas, elle la cuit. Une
// porte encore fermée protège ceux qui sont derrière : ce n'est pas un four. « abri_du_feu »: true sur un lieu l'exclut
// (un coude, une chicane). Le feu de dragon y compte FOUR_PCT % par point de feu. Rend le lieu, ou null.
export const FOUR_PCT = 6;
export function posteFour(plan, p) {
  if (!plan || !p) return null;
  for (const x of Array.isArray(p.postes) ? p.postes : []) {
    const l = (plan.lieux || []).find((q) => q.id === x.lieu);
    if (!l || l.abri_du_feu) continue;
    if (l.genre === 'passage') return l;
    if (l.genre === 'porte' && (l.breche || /enfonc|ouvert|br[èe]che/i.test(String(l.etat || '')))) return l;
  }
  return null;
}
export const PAS_UN_POSTE_DE_DEPART = ['dehors', 'escalier', 'echelle'];      // on ne campe pas dans un escalier : ce sont des passages
export function posterALInstallation(pions, plan, enceintes, { types = null, tenuPar = {}, rayon = RAYON_LIEU_M } = {}) {
  if (!plan || !enceintes?.length) return 0;
  const lieux = (camp) => (plan.lieux || []).filter((l) => !l.sans_nom && !l.ailleurs && !l.hors_plan && !PAS_UN_POSTE_DE_DEPART.includes(l.genre) && connuDe(l, camp)).map((l) => ({ l, pt: pointLieu(plan, l) })).filter((x) => x.pt);
  let n = 0;
  for (const p of pions || []) {
    if (!p?.camp || !Number.isFinite(p.x) || !Number.isFinite(p.y) || (Array.isArray(p.postes) && p.postes.length)) continue;
    let mieux = null;
    for (const x of lieux(p.camp)) { const d = Math.hypot(x.pt[0] - p.x, x.pt[1] - p.y); if (!mieux || d < mieux.d) mieux = { ...x, d }; }
    if (!mieux) continue;
    const dedans = enceintes.includes(p.secteur);
    if (!dedans) {
      const enc = enceintes.find((e) => tenuPar[e] === p.camp);
      if (!enc || mieux.d > rayon || !doitTenirPoste({ ...p, secteur: enc }, enceintes, types)) continue;
      p.secteur = enc;
    } else if (!doitTenirPoste(p, enceintes, types)) continue;
    if (poster(p, mieux.l, plan)) n++;
  }
  return n;
}
export const sansPoste = (verite, enceintes, types = null) => (verite?.pions || []).filter((p) => doitTenirPoste(p, enceintes, types) && !(Array.isArray(p.postes) && p.postes.length));
/**
 * Des NOMBRES seulement, par camp, pour les pions qui doivent tenir un poste : { sans, avec, lieux (distincts tenus),
 * points_partages (points de la carte où se tiennent au moins deux de ces pions du camp) }. Ne nomme rien.
 */
export function compterPostes(verite, enceintes, types = null) {
  const parCamp = {};
  for (const p of verite?.pions || []) {
    if (!doitTenirPoste(p, enceintes, types)) continue;
    const c = (parCamp[p.camp] ||= { sans: 0, avec: 0, lieux: new Set(), points: new Map() });
    if (Array.isArray(p.postes) && p.postes.length) { c.avec++; for (const q of p.postes) if (q?.lieu) c.lieux.add(q.lieu); } else c.sans++;
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) { const k = `${Math.round(p.x)},${Math.round(p.y)}`; c.points.set(k, (c.points.get(k) || 0) + 1); }
  }
  return Object.fromEntries(Object.entries(parCamp).map(([camp, c]) => [camp, { sans: c.sans, avec: c.avec, lieux: c.lieux.size, points_partages: [...c.points.values()].filter((n) => n > 1).length }]));
}
/**
 * Les lieux du château qu'un camp connaît, pour ses commandants : { id, nom, genre } (et x, y, le point sur la carte,
 * avec `points`). Ni lieu sans nom, ni lieu sans place (`ailleurs`), ni lieu `hors_plan` (ailleurs en ville).
 */
export function lieuxConnus(plan, camp, { points = false } = {}) {
  const res = [];
  for (const l of plan?.lieux || []) {
    if (l.sans_nom || l.ailleurs || l.hors_plan || !connuDe(l, camp)) continue;
    const pt = points ? pointLieu(plan, l) : null;
    if (points && !pt) continue;
    res.push({ id: l.id, nom: l.nom, genre: l.genre, ...(pt ? { x: pt[0], y: pt[1] } : {}) });
  }
  return res;
}
export const RAYON_EXACT_M = 5;
/**
 * Avant l'horloge (outils/chronologie.mjs, preparerTour) : l'ordre d'une troupe DÉJÀ dans une enceinte close (toutes
 * ses troupes, pour une bataille) qui vise un lieu du plan — son `chateau` (id ou nom connu du camp), ou son point à
 * RAYON_EXACT_M près — garde l'enceinte pour quartier, même quand le point d'une tour, d'un mur ou d'une porte tombe
 * dans le quartier voisin : sans cela, la troupe sortirait du château pour gagner son créneau. Un lieu « dehors » et une
 * troupe du dehors ne sont pas touchés. L'id du lieu reconnu est écrit dans `chateau`. Rend le nombre de lieux recentrés.
 */
export function recentrerOrdres(ordres, { verite, partie, plan, enceintes, carte = null }) {
  if (!plan || !enceintes?.length) return 0;
  const parId = new Map((verite?.pions || []).map((p) => [p.id, p]));
  let n = 0;
  for (const x of ordres || []) {
    const o = x?.o;
    if (!o || o.reorganisation || o.message?.mission) continue;
    const camp = partie?.sieges?.[x.siege]?.camp;
    const ps = [o.unite?.id ?? o.unite, ...((o.bataille?.membres) || []).map((m) => m?.id)].filter((id) => typeof id === 'string').map((id) => parId.get(id)).filter(Boolean);
    if (!camp || !ps.length || !ps.every((p) => p.camp === camp && enceintes.includes(p.secteur) && !p.a_bord_de)) continue;
    const enc = ps[0].secteur;
    if (!ps.every((p) => p.secteur === enc)) continue;
    const nom = carte?.secteurs?.find((s) => s.id === enc)?.nom || enc;
    for (const lieu of [o.lieu, o.suite?.lieu]) {
      if (!lieu || typeof lieu !== 'object') continue;
      const parNom = lieu.chateau != null ? trouverLieu(plan, String(lieu.chateau), camp) : null;
      const l = parNom || lieuAuPoint(plan, lieu.x, lieu.y, { camp, rayon: RAYON_EXACT_M });
      if (!l || l.genre === 'dehors' || l.hors_plan || l.ailleurs) continue;
      lieu.chateau = l.id;
      if (parNom) { const pt = pointLieu(plan, l); if (pt) [lieu.x, lieu.y] = pt; }
      if (lieu.secteur?.id !== enc) { lieu.secteur = { id: enc, nom }; n++; }
    }
  }
  return n;
}
/** Toute la troupe à un seul lieu. Rend vrai si quelque chose a changé. */
export function poster(p, l, plan) {
  const pt = pointLieu(plan, l), avant = JSON.stringify([p.postes, p.x, p.y, p.lieu]);
  p.postes = [{ lieu: l.id, ...(Number.isFinite(p.effectif) ? { effectif: p.effectif } : {}) }];
  if (pt) { [p.x, p.y] = pt; delete p.formation; }
  p.lieu = l.nom;
  return JSON.stringify([p.postes, p.x, p.y, p.lieu]) !== avant;
}
