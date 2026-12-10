// L'ALARME AU CHÂTEAU (livret, « La fuite des personnes »). Un seul endroit pour dire ce qui la donne et ce qu'elle
// déclenche : outils/resoudre.mjs (les commandes de l'arbitre) et outils/horloge-resout.mjs (la résolution
// automatique) passent tous deux par ici.
//
//   Ce qui donne l'alarme : une porte de la ville qui tombe (enfoncée, ou ouverte par un réseau), ou un feu dans un
//   secteur à l'intérieur des murs, quelle qu'en soit la cause (dragon, grégeois, incendie).
//   Ce qu'elle ne fait plus (8 décembre) : elle n'ouvre plus le droit de fuir. Une personne peut recevoir l'ordre de
//   fuir à tout moment, une fois prête (tourPret : les préparatifs se comptent depuis le début de la bataille). Ce qui
//   retient de fuir, c'est la ville : quand la nouvelle se sait, la colère monte (colereDeFuite, outils/resoudre.mjs).
//
// Les délais se règlent dans echelles/ville.json → « alarme » :
//   pret_apres_tours   le délai ordinaire, en tours
//   par_pion           { <id du pion>: <tours> } pour ceux qui en demandent plus (le roi alité)
// Un pion qui porte lui-même « pret_apres_tours » passe devant les deux.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export const REGLAGES = { pret_apres_tours: 2, par_pion: { 'p-aegon': 4 }, des_le_tour: 1, colere_fuite: 1, colere_fuite_par_pion: { 'p-aegon': 2 } };

export function lireReglages(racine = process.env.WARGAME_RACINE || ICI) {
  const r = lireOuNul(path.join(racine, 'echelles', 'ville.json'))?.alarme;
  return { ...REGLAGES, ...(r && typeof r === 'object' ? r : {}) };
}

/** Donne l'alarme si elle ne l'est pas déjà. Rend true quand elle vient d'être donnée. */
export function donnerAlarme(verite, tour) {
  if (verite.alarme_au_chateau) return false;
  verite.alarme_au_chateau = true;
  verite.alarme_au_tour = tour;
  return true;
}

/** Un feu dans ce secteur (tel que la carte le décrit) donne-t-il l'alarme ? Oui s'il est dans les murs. */
export const feuDonneAlarme = (secteurDeLaCarte) => !!secteurDeLaCarte?.dedans;

/** Le nombre de tours qu'il faut à ce pion pour être prêt à fuir, une fois l'alarme donnée. */
export function delaiDeFuite(pion, R = lireReglages()) {
  const n = Number.isFinite(pion?.pret_apres_tours) ? pion.pret_apres_tours : R.par_pion?.[pion?.id];
  return Number.isFinite(n) ? n : R.pret_apres_tours;
}

/** Le tour à partir duquel ce pion peut fuir : les préparatifs se comptent depuis le début de la bataille, alarme ou non. */
export const tourPret = (verite, pion, tour, R = lireReglages()) => (Number.isFinite(R.des_le_tour) ? R.des_le_tour : 1) + delaiDeFuite(pion, R);

/** De combien la colère monte dans chaque quartier dans les murs quand la ville apprend la fuite de ce pion. */
export function colereDeFuite(pion, R = lireReglages()) {
  const n = R.colere_fuite_par_pion?.[pion?.id];
  return Number.isFinite(n) ? n : Number.isFinite(R.colere_fuite) ? R.colere_fuite : 1;
}

/** Les délais dits en clair, pour un message d'erreur ou une consigne. */
export function delaisEnClair(R = lireReglages()) {
  const plus = Object.entries(R.par_pion || {}).map(([id, n]) => `${n} pour ${id}`);
  return `${R.pret_apres_tours} tour${R.pret_apres_tours > 1 ? 's' : ''} de préparation depuis le début de la bataille${plus.length ? ' (' + plus.join(', ') + ')' : ''}`;
}
