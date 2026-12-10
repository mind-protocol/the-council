// LES REMPARTS — savoir quand une troupe est SUR un rempart (livret, chapitres 6 et 8).
//
// Deux murs comptent :
//   - le mur de la ville : son tracé est dans donnees/fond.json (`rempart.anneau`, un anneau de points, en mètres). Une troupe
//     est sur le rempart quand son point est à `rayon_m` (30 m) ou moins du tracé, du côté de la ville (ou sur le mur même) ;
//   - les murs du château : une troupe postée (`postes`) à un lieu du plan de genre mur, tour ou porte (donnees/donjon.json).
//
// Ce que cela change, et où c'est appliqué :
//   - le tir (outils/horloge-resout.mjs) : cible sur un rempart −2, tireur sur un rempart +1 (table du chapitre 6) ;
//   - la mêlée (outils/horloge.mjs) : qui arrive du dehors contre un rempart tenu ne se bat qu'à l'échelle (escalade, −2) ;
//     sans échelles, pas de mêlée — l'arbitre dit s'il existe une porte ou une brèche ouverte. De l'intérieur, on se bat
//     comme partout ;
//   - les tours nommées du mur de la ville (donnees/tours-rempart.json, une tous les 300 m) : à 40 m d une tour, le pion
//     porte aussi `tour` (son id) — c est là que se postent les scorpions ;
//   - le pion porte `sur_rempart: true` (outils/horloge-suit.mjs, outils/installer-partie.mjs), pour la carte et l'arbitre.
//
// Réglages : echelles/ville.json → `remparts` { actif, rayon_m }. Fonctions pures ; les fichiers de carte sont lus une fois.
// Essais : node outils/essais/remparts.essai.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// escalade_mod : le malus de l assaillant à l échelle ; escalade_front : hommes engagés par troupe à échelles ; dresser_min : minutes
// pour dresser les échelles avant la mêlée ; echelles_perdues : un assaut repoussé laisse ses échelles au pied du mur
// exposes_max : sur un rempart, une troupe est en file sur le chemin de ronde — un tir n'en prend que ce nombre d'hommes au plus
export const REGLAGES = { actif: true, rayon_m: 30, tour_m: 40, escalade_mod: -3, escalade_front: 100, dresser_min: 30, echelles_perdues: true, exposes_max: 200 };
export const GENRES_DE_MUR = ['mur', 'tour', 'porte'];
const FAMILLES = ['troupes', 'defenses', 'engins', 'soutiens'];      // ce qui peut tenir un mur
const HORS = /déroute|rendu|détruit|abattu/;

export function lireReglages(racine = process.env.WARGAME_RACINE || ICI) {
  const r = lireOuNul(path.join(racine, 'echelles', 'ville.json'))?.remparts;
  return { ...REGLAGES, ...(r && typeof r === 'object' ? r : {}) };
}

let _mur, _plan, _tours;
/** Le mur de la ville : { anneau: [[x, y]…], epaisseur } ou null. */
export function murDeLaVille() {
  if (_mur === undefined) { const r = lireOuNul(path.join(ICI, 'donnees', 'fond.json'))?.rempart; _mur = Array.isArray(r?.anneau) && r.anneau.length > 2 ? { anneau: r.anneau, epaisseur: r.epaisseur_m || 6 } : null; }
  return _mur;
}
/** Les tours nommées du mur de la ville (donnees/tours-rempart.json) : [{ id, nom, genre, x, y }]. */
export function toursDuRempart() { if (_tours === undefined) _tours = lireOuNul(path.join(ICI, 'donnees', 'tours-rempart.json'))?.tours || []; return _tours; }
/** La tour nommée la plus proche d un point, à `rayon` mètres au plus ; null sinon. */
export function tourAuPoint(x, y, { tours = toursDuRempart(), rayon = REGLAGES.tour_m } = {}) {
  let mieux = null, d0 = rayon;
  if (Number.isFinite(x) && Number.isFinite(y)) for (const t of tours) { const d = Math.hypot(t.x - x, t.y - y); if (d <= d0) { d0 = d; mieux = t; } }
  return mieux;
}
const planDuChateau = () => { if (_plan === undefined) _plan = lireOuNul(path.join(ICI, 'donnees', 'donjon.json')); return _plan; };

const auSegment = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
/** La distance d'un point au tracé du mur (anneau fermé), en mètres. */
export function distanceAuMur(x, y, anneau) { let d = Infinity; for (let i = 0; i < anneau.length; i++) d = Math.min(d, auSegment(x, y, anneau[i], anneau[(i + 1) % anneau.length])); return d; }
/**
 * Le pied du mur au plus près d'un point : { mur: [x, y] (sur le tracé), dehors: [x, y] (à `recul` m, hors la ville),
 * dedans: [x, y] (à 10 m, côté ville), ecart (m du point donné au tracé) }. Sert à l'escalade d'un pan de mur.
 */
export function piedDuMur(x, y, { mur = murDeLaVille(), recul = 25 } = {}) {
  if (!mur || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const A = mur.anneau; let mieux = null;
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = A[(i + 1) % A.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0, mx = a[0] + t * dx, my = a[1] + t * dy, d = Math.hypot(x - mx, y - my);
    if (!mieux || d < mieux.d) mieux = { d, mx, my, nx: l2 ? -dy / Math.sqrt(l2) : 0, ny: l2 ? dx / Math.sqrt(l2) : 0 };
  }
  let { mx, my, nx, ny } = mieux;
  if (dansLesMurs(mx + nx * 15, my + ny * 15, A)) { nx = -nx; ny = -ny; }      // la normale doit sortir de la ville
  const r = (v) => Math.round(v);
  return { mur: [r(mx), r(my)], dehors: [r(mx + nx * recul), r(my + ny * recul)], dedans: [r(mx - nx * 10), r(my - ny * 10)], ecart: Math.round(mieux.d) };
}
/**
 * LE BÉLIER ET LA SAPE À LA MÊME PORTE, DANS LA MÊME HEURE : on ne retient que le meilleur des deux dés. `P` : la porte
 * (etat/verite.json → portes) ; `cle` : le tour et l'heure (« 4|h2 ») ; `moyen` : 'belier' ou 'sape' ; `n` : ce que ce coup
 * retirerait seul. Rend ce qu'il retire vraiment : n, moins ce que l'autre moyen a déjà retiré dans l'heure (jamais négatif).
 * Les autres moyens (haches, dragon, trébuchet) ne sont pas concernés.
 */
export function coupRetenu(P, cle, moyen, n) {
  if (!P || (moyen !== 'belier' && moyen !== 'sape')) return n;
  if (P.coups_heure?.cle !== cle) P.coups_heure = { cle };
  const autre = Number(P.coups_heure[moyen === 'belier' ? 'sape' : 'belier']) || 0;
  P.coups_heure[moyen] = Math.max(Number(P.coups_heure[moyen]) || 0, n);
  return Math.max(0, n - autre);
}
/** Le point est-il du côté de la ville ? */
export function dansLesMurs(x, y, anneau) {
  let dedans = false;
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) { const [xi, yi] = anneau[i], [xj, yj] = anneau[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans; }
  return dedans;
}

const famille = (types, type) => { for (const [f, v] of Object.entries(types || {})) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f; return null; };

/**
 * Cette troupe est-elle sur un rempart ? `mur` et `plan` : pour les essais (à défaut, la carte et le plan du projet).
 * Une troupe en marche, à bord, en déroute ou rendue n'y est pas ; un dragon, un navire, une personne non plus.
 */
export function surRempart(p, { types = null, mur = murDeLaVille(), plan = planDuChateau(), R = REGLAGES } = {}) {
  if (!R.actif || !p || !p.camp || p.camp === 'peuple' || p.a_bord_de || p.en_marche || HORS.test(p.etat || '') || !(p.effectif > 0 || p.effectif == null)) return false;
  if (types) { const f = famille(types, p.type); if (f && !FAMILLES.includes(f)) return false; }
  else if (/dragon|personne|tresor|reseau/.test(p.type || '') || p.taille || p.nefs) return false;
  // au château : postée à un mur, une tour ou une porte du plan
  if (plan && Array.isArray(p.postes) && p.postes.some((q) => GENRES_DE_MUR.includes(plan.lieux?.find((l) => l.id === q.lieu)?.genre))) return true;
  // en ville : au bord du mur, du côté de la ville
  if (mur && Number.isFinite(p.x) && Number.isFinite(p.y)) { const d = distanceAuMur(p.x, p.y, mur.anneau); if (d <= mur.epaisseur || (d <= R.rayon_m && dansLesMurs(p.x, p.y, mur.anneau))) return true; }
  return false;
}

/** Écrit `sur_rempart` sur chaque pion (ou l'ôte). Rend le nombre de pions dont la marque a changé. */
export function marquer(pions, opts = {}) {
  let n = 0;
  for (const p of pions || []) {
    const oui = surRempart(p, opts); if (oui && !p.sur_rempart) { p.sur_rempart = true; n++; } else if (!oui && p.sur_rempart) { delete p.sur_rempart; n++; }
    // la tour nommée du mur de la ville où elle se tient (les scorpions s y postent)
    const t = oui && !(Array.isArray(p.postes) && p.postes.length) ? tourAuPoint(p.x, p.y, { tours: opts.tours ?? toursDuRempart(), rayon: (opts.R || REGLAGES).tour_m ?? REGLAGES.tour_m }) : null;
    if (t && p.tour !== t.id) { p.tour = t.id; n++; } else if (!t && p.tour) { delete p.tour; n++; }
  }
  return n;
}

/**
 * Entre-t-on PAR-DESSUS un mur en passant du quartier `de` au quartier `vers` ? Oui du dehors vers la ville autrement que
 * par une porte, et du dehors vers une enceinte close (le Donjon Rouge), où la carte ne connaît pas les portes du château.
 */
export function franchitUnMur(de, vers, lien, carte, enceintes = []) {
  if (!de || !vers || de === vers) return false;
  if (enceintes.includes(vers) && !enceintes.includes(de)) return true;
  const S = (id) => carte?.secteurs?.find((s) => s.id === id);
  return !!S(vers)?.dedans && S(de) && !S(de).dedans && S(de).nature !== 'eau' && lien?.par !== 'porte';
}
