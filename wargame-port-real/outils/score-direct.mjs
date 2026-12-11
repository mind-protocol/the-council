// LE SCORE EN DIRECT (tribune). Le compte du chapitre 15 n'était fait qu'à la fin, par l'arbitre (outils/resoudre.mjs
// score). Ce module le demande au moteur à tout moment, sans rien écrire (--essai), et garde le total de chaque tour
// dans etat/score.json pour dire ce qu'un tour a rapporté.
//
//   calculer(racine)              → { total, issue, lignes: [{ points, quoi }] } ou { erreur }
//   noter(racine, partie, tour)   → inscrit le total du tour (après sa résolution) et rend l'état
//   etat(racine, partie)          → { ...calculer, historique: [{ tour, total }] }
//   consigne(S)                   → le paragraphe donné au commentateur
//
// Les points sont ceux de l'ATTAQUANT (les Noirs). Le compte en direct est PROVISOIRE : il ignore ce que l'arbitre ne
// déclare qu'à la fin par drapeau (Daemon tué ou pris, Vhagar maître du ciel, trésor brûlé,
// réduit incendié). Il parle de la vérité du terrain : il ne sort que par la tribune (serveur.mjs, /api/score).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const REL = path.join('etat', 'score.json');
export const SEUILS = [{ a: 45, nom: 'Triomphe' }, { a: 35, nom: 'Victoire' }, { a: 25, nom: 'Victoire amère' }];
const HORS_COMPTE = 'Rhaenyra tuée ou prise (−10, si l\'arbitre ne l\'a pas encore notée sur Syrax), Daemon tué ou pris (−6), Vhagar maître du ciel (−6), trésor brûlé ou pillé (−2), réduit incendié (−3)';

/** Tranche de sept points non centrée sur le score : les seuils restent au cœur de leurs tranches. */
export function fourchette(total) {
  const seuil = SEUILS.find((s) => Math.abs(total - s.a) <= 3);
  const min = seuil ? seuil.a - 3 : Math.floor(total / 7) * 7;
  const max = min + 6;
  const fmt = (n) => n < 0 ? `−${Math.abs(n)}` : String(n);
  return { min, max, texte: `${fmt(min)}–${fmt(max)}` };
}

let cache = { cle: '', valeur: null };
export function calculer(racine) {
  const verite = path.join(racine, 'etat', 'verite.json');
  let cle = '';
  try {
    cle = racine + '|' + fs.statSync(verite).mtimeMs
      + '|' + fs.statSync(path.join(racine, 'outils', 'resoudre.mjs')).mtimeMs
      + '|' + fs.statSync(path.join(racine, 'outils', 'issue.mjs')).mtimeMs;
  } catch { return { erreur: 'état ou règles de score introuvables' }; }
  if (cache.cle === cle) return cache.valeur;
  const r = spawnSync(process.execPath, [path.join(racine, 'outils', 'resoudre.mjs'), 'score', '--essai'],
    { cwd: racine, env: { ...process.env, WARGAME_RACINE: racine }, encoding: 'utf8', windowsHide: true, timeout: 20000 });
  let valeur;
  const sortie = String(r.stdout || '');
  const mt = sortie.match(/^\s*total\s+(-?\d+)\s*→\s*([^(]+?)\s{2,}\(/m);
  if (r.status !== 0 || !mt) valeur = { erreur: 'le moteur n\'a pas rendu de score' };
  else {
    const lignes = [];
    for (const l of sortie.split(/\r?\n/)) {
      const m = l.match(/^\s{2,}([+\-−]?\d+)\s{2}(\S.*)$/);
      if (m && !/^total\b/.test(m[2])) lignes.push({ points: Number(m[1].replace('−', '-')), quoi: m[2].trim() });
    }
    valeur = { total: Number(mt[1]), issue: mt[2].trim(), lignes };
  }
  cache = { cle, valeur };
  return valeur;
}

function lireHistorique(racine, partie) {
  let H = null;
  try { H = JSON.parse(fs.readFileSync(path.join(racine, REL), 'utf8')); } catch { H = null; }
  if (!H || !Array.isArray(H.tours) || (partie?.id && H.partie !== partie.id) || (partie?.cree_le && H.cree_le && H.cree_le !== partie.cree_le)) H = { _: 'Le score tour par tour, pour la tribune (outils/score-direct.mjs). Points de l\'attaquant, compte provisoire.', partie: partie?.id || null, tours: [] };
  return H;
}

/** Inscrit le total du tour qui vient d'être résolu. */
export function noter(racine, partie, tour) {
  const S = calculer(racine);
  if (S.erreur || !Number.isFinite(Number(tour))) return etat(racine, partie);
  const H = lireHistorique(racine, partie), deja = H.tours.find((t) => t.tour === tour);
  if (deja) deja.total = S.total; else H.tours.push({ tour, total: S.total });
  H.tours.sort((a, b) => a.tour - b.tour);
  try { fs.writeFileSync(path.join(racine, REL), JSON.stringify(H, null, 2) + '\n'); } catch { /* la tribune se passe de l'historique */ }
  return etat(racine, partie);
}

export function etat(racine, partie) {
  return { ...calculer(racine), seuils: SEUILS, historique: lireHistorique(racine, partie).tours, hors_compte: HORS_COMPTE };
}

const signe = (n) => (n > 0 ? '+' + n : String(n));
/** Ce qu'on dit au commentateur. */
export function consigne(S) {
  if (!S || S.erreur) return '';
  const h = (S.historique || []).slice(-6).map((t) => `tour ${t.tour} : ${signe(t.total)}`).join(' ; ');
  return `\n\nLE SCORE À CET INSTANT (points de l'attaquant, les Noirs ; le public le voit à l'écran) : ${signe(S.total)} → ${S.issue}. Seuils : 25 victoire amère, 35 victoire, 45 triomphe ; en dessous de 25, la défense a gagné.\n`
    + `Le Donjon Rouge tenu est obligatoire pour les issues « Victoire » et « Triomphe » ; sans lui, l'issue est plafonnée à « Victoire amère ». Portes et quartiers partagent un plafond de 10 points, les portes étant comptées d'abord. La pression de l'ost, les lieux intérieurs tenus et la domination maritime (jusqu'à ±3 points) sont déjà compris dans le total.\n`
    + (S.lignes.length ? S.lignes.map((l) => `  ${signe(l.points).padStart(4)}  ${l.quoi}`).join('\n') + '\n' : '  (rien n\'est encore marqué)\n')
    + (h ? `Aux tours précédents : ${h}.\n` : '')
    + `Ce compte est provisoire : il ignore ce que l'arbitre ne déclare qu'à la fin (${HORS_COMPTE}). Si l'un de ces faits est arrivé, dis-le et corrige de tête.\n`;
}
