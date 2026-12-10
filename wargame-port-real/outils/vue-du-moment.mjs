// LA VUE DU MOMENT (livret, chapitre 6 : « On ne tire que sur ce qu'on voit » ; chapitre 13 : la nuit).
//
// À quelle distance une troupe en voit une autre, à découvert, à l'heure qu'il est : 500 m de jour, 150 m de nuit, raccourcis
// par la pluie ou le brouillard (le facteur de vue de la météo) ; un quartier qui brûle s'éclaire comme en plein jour.
// LES LUMIÈRES : de nuit, une troupe qui travaille (sape, mine, bélier, barricade, feu à combattre) ou qui se bat porte des
// torches et fait du bruit : on la voit jusqu'à 300 m.
//
// Une seule règle pour trois lecteurs : les vues des camps (outils/vues.mjs), les tirs que l'horloge règle seule
// (outils/horloge.mjs) et la commande de l'arbitre (outils/resoudre.mjs tir). Les chiffres de jour et de nuit restent
// ceux des vues (leurs réglages a_vue_m et nuit_a_vue_m) ; ce module ne fixe que les lumières.

export const VUE = { jour_m: 500, nuit_m: 150, lumieres_m: 300 };
const TRAVAIL = /\bsap(e|ent|ant|er)\b|\bmin(e|ent|ant|er)\b|b[ée]lier|barricad|creus|terrass|[ée]teind|pompier|combat(tent|tant)? le feu|travaill/i;
const SANS = /sans b[ée]lier|attend|au repos|se repose/i;

/** Pourquoi une troupe porte des lumières de nuit, ou null. */
export function lumieresDe(p, { verite = null, tour = null } = {}) {
  if (!p) return null;
  const post = String(p.posture || '');
  if (p.engage) return 'elle se bat';
  if (verite?.combats && Object.values(verite.combats).some((c) => c && (c.attaquants || []).concat(c.defenseurs || []).includes(p.id))) return 'elle se bat';
  if (tour != null && p.occupe_au_tour === tour) return 'elle monte une barricade';
  if (TRAVAIL.test(post) && !SANS.test(post)) return 'elle travaille';
  return null;
}

/**
 * La distance de vue sur la cible, en mètres. nuit : booléen ; facteur : le facteur de vue de la météo (1 par défaut) ;
 * jour_m, nuit_m : pour reprendre les réglages des vues s'ils diffèrent.
 */
export function vueSur(cible, { verite = null, tour = null, nuit = false, facteur = 1, secteur = null, jour_m = VUE.jour_m, nuit_m = VUE.nuit_m } = {}) {
  const s = secteur || cible?.secteur, f = Number(facteur) > 0 ? Number(facteur) : 1;
  if (!nuit) return { m: Math.round(jour_m * f), pourquoi: 'de jour' };
  if ((verite?.secteurs?.[s]?.feu || 0) >= 1) return { m: Math.round(jour_m * f), pourquoi: 'de nuit, mais le quartier brûle et éclaire' };
  const l = lumieresDe(cible, { verite, tour });
  if (l) return { m: Math.round(Math.max(nuit_m, VUE.lumieres_m) * f), pourquoi: `de nuit, mais ${l} : elle porte des lumières`, lumieres: l };
  return { m: Math.round(nuit_m * f), pourquoi: 'de nuit' };
}
