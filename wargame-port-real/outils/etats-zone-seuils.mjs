// Les seuils, les étiquettes et les mots de outils/etats-zone.mjs — tout ce qui se RÈGLE, à part de ce qui se calcule.
//
// Pourquoi une pièce à part : etats-zone.mjs dit COMMENT on tire cinq états d'une vue ; ce fichier dit À PARTIR DE QUOI
// on parle de supériorité, de nouvelle périmée ou de troupe usée, quels mots de l'arbitre on reconnaît dans une
// estimation, et quelles étiquettes existent. Qui veut régler le ton du chef des armées n'ouvre que celui-ci.
// Aucune lecture de fichier ici.

// ====================================================================== LES SEUILS
// « origine » dit d'où vient la valeur : « regle » (lue dans le livret, les fiches ou un autre outil) ou « invente »
// (choisie ici, à régler en jouant). Tout est surchargeable : etatsDesZones({ ..., seuils: { … } }).
export const SEUILS = {
  // ---- le rapport de forces (nos hommes ÷ les hommes de l'ennemi, sur la fourchette)
  superiorite: 1.5,                 // INVENTÉ. Même contre l'estimation HAUTE de l'ennemi, nous sommes à trois contre deux :
                                    // la marge couvre l'erreur de comptage et l'avantage de qui défend une rue.
  equilibre: 0.8,                   // INVENTÉ. Contre l'estimation haute, nous gardons au moins quatre hommes pour cinq :
                                    // au-dessous, on parle de « risque d'infériorité ».
  inferiorite: 1 / 1.5,             // INVENTÉ (le miroir de « superiorite »). Même contre l'estimation BASSE, l'ennemi est
                                    // à trois contre deux : l'infériorité est acquise, ce n'est plus un risque.
  erreur_de_loin: 0.3,              // RÈGLE (outils/vues.mjs, erreur_estimation) : un effectif « peut-être N » est faux de ± 30 %.
  arrondi_de_loin: 25,              // RÈGLE (vues.mjs arrondit « peut-être » à 50 près : ± 25 hommes).
  arrondi_de_pres: 10,              // RÈGLE (vues.mjs arrondit « environ » à 10 ou à 20 près : ± 10 hommes au pire).
  habitants: { 'une poignée': [1, 149], 'quelques centaines': [150, 399], beaucoup: [400, null] },   // RÈGLE (vues.mjs, « au dire des habitants »)

  // ---- la fraîcheur des nouvelles (en minutes de jeu)
  nouvelle_recente_min: 60,         // INVENTÉ. Jusqu'à une heure (un tour d'assaut) : la situation n'a été résolue qu'une fois depuis.
  nouvelle_perimee_min: 180,        // RÈGLE, transposée : à 3 h sans nouvelle, vues.mjs passe une observation de « probable »
                                    // à « douteux » (la moitié de oubli_position_heures). Au-delà, on dit « périmé ».

  // ---- le ciel
  ciel_rayon_m: 500,                // RÈGLE, transposée (vues.mjs, a_vue_m : « à vue »). Un dragon à cette distance d'un quartier
                                    // de la zone est compté « au-dessus ». Plus large (1 500 m, ce qu'un dragon en vol voit),
                                    // un seul dragon serait au-dessus de toute la ville.
  portee_scorpion_m: 350,           // RÈGLE (types-pions : tir des scorpions) ; ne sert que si la fiche du type ne dit rien.
  kmh_dragon: 110,                  // RÈGLE (types-pions : dragon) ; pour dire à combien de minutes de vol sont les autres dragons.

  // ---- la portée du commandement
  message_proche_min: 30,           // INVENTÉ. Un cavalier qui arrive dans la demi-heure : l'ordre vaut pour le tour qui vient.
                                    // Au-delà, il arrive sur une situation qui a déjà bougé : « loin ».

  // ---- l'état des troupes
  fatigue_a_bout: 3,                // RÈGLE (livret : fatigue 3 ou plus, −1 au combat, « à bout »).
  fatigue_epuisee: 5,               // RÈGLE (livret : à 5, ne peut plus attaquer).
  pertes_usee_part_de_rupture: 0.5, // INVENTÉ. Une troupe qui a perdu la moitié de ce qui la ferait tester la rupture
                                    // (rupture_pct de son type) est dite « usée » ; à rupture_pct, « en rupture » (RÈGLE).
  moral_bas: 4,                     // INVENTÉ. Moral 4 ou moins (sur 10, celui d'une milice au départ) : « usée ».
  part_qui_compte: 1 / 3,           // INVENTÉ. L'étiquette de la zone est le pire état partagé par au moins un tiers de nos hommes :
                                    // une bande à bout sur dix ne fait pas une zone à bout.
};
const ORIGINE = { superiorite: 'invente', equilibre: 'invente', inferiorite: 'invente', erreur_de_loin: 'regle', arrondi_de_loin: 'regle', arrondi_de_pres: 'regle', habitants: 'regle', nouvelle_recente_min: 'invente', nouvelle_perimee_min: 'regle', ciel_rayon_m: 'regle', portee_scorpion_m: 'regle', kmh_dragon: 'regle', message_proche_min: 'invente', fatigue_a_bout: 'regle', fatigue_epuisee: 'regle', pertes_usee_part_de_rupture: 'invente', moral_bas: 'invente', part_qui_compte: 'invente' };
export const SEUILS_INVENTES = Object.keys(ORIGINE).filter((k) => ORIGINE[k] === 'invente');

// Les mots de l'arbitre qu'on lit dans une estimation ou une posture. Ce sont SES mots, tels que la vue les donne.
export const HORS_JEU = /rendu|d[ée]truit|abattu|mort|absent|hors jeu/i;
export const ENNEMI_HORS_COMBAT = /d[ée]sarm|prisonn|rendu|sous garantie|captif/i;      // vu, compté, mais ne se bat plus
export const EN_DEROUTE = /d[ée]route/i;
export const BATTERIE_MUETTE = /hors d'usage|abandonn|d[ée]truit|d[ée]band|cordes coup|prise?\b|enclou/i;
export const A_LA_CHAINE = /cha[iî]ne/i;
export const POSE = /pos[ée]/i;
export const EN_VOL = /vol/i;

export const ETIQUETTES = {
  ciel: ['superiorite', 'dispute', 'sous-scorpions', 'inferiorite', 'vide', 'inconnu'],
  forces: ['superiorite', 'equilibre', 'risque-inferiorite', 'inferiorite', 'sans-contact', 'sans-ennemi-connu', 'aucune-troupe', 'inconnu'],
  nouvelles: ['direct', 'rapport-recent', 'rapport-vieilli', 'perime', 'rien'],
  commandement: ['a-la-voix', 'proche', 'loin', 'coupe', 'sans-cavalier', 'souverain-absent', 'inconnu'],
  troupes: ['fraiches', 'entamees', 'usees', 'en-rupture', 'aucune-troupe', 'inconnu'],
};
const EN_CLAIR = {
  ciel: { superiorite: 'supériorité aérienne', dispute: 'ciel disputé', 'sous-scorpions': 'ciel sous les scorpions', inferiorite: 'infériorité aérienne', vide: 'ciel vide', inconnu: 'ciel inconnu' },
  forces: { superiorite: 'supériorité de troupes', equilibre: 'équilibre', 'risque-inferiorite': "risque d'infériorité", inferiorite: 'infériorité de troupes', 'sans-contact': 'pas de contact', 'sans-ennemi-connu': 'aucun ennemi connu', 'aucune-troupe': 'aucune troupe à nous', inconnu: 'rapport inconnu' },
  nouvelles: { direct: 'vu en direct', 'rapport-recent': 'nouvelles récentes', 'rapport-vieilli': 'nouvelles vieillies', perime: 'nouvelles périmées', rien: 'aucune nouvelle' },
  commandement: { 'a-la-voix': 'à la voix', proche: 'message proche', loin: 'message loin', coupe: 'coupé du souverain', 'sans-cavalier': 'aucun cavalier libre', 'souverain-absent': 'souverain absent', inconnu: 'portée inconnue' },
  troupes: { fraiches: 'troupes fraîches', entamees: 'troupes entamées', usees: 'troupes usées', 'en-rupture': 'troupes en rupture', 'aucune-troupe': 'aucune troupe', inconnu: 'état inconnu' },
};
export const enClair = (etat, etiquette) => EN_CLAIR[etat]?.[etiquette] || etiquette;

/**
 * Ce que dit une estimation d'effectif, en fourchette d'hommes. Rend { bas, haut, genre } ; haut null = sans plafond
 * connu ; null = l'observation ne donne aucun nombre (vu, mais pas compté).
 */
export function fourchetteDeLEstimation(texte, S = SEUILS) {
  const t = String(texte || '');
  for (const [mot, [bas, haut]] of Object.entries(S.habitants)) if (new RegExp(`${mot} d'hommes`, 'i').test(t)) return { bas, haut, genre: 'habitants' };
  const m = /(peut-être|environ)?\s*(\d[\d  ]*)\s*hommes/i.exec(t);
  if (!m) return null;
  const arr = (x) => Math.round(x);
  const n = Number(m[2].replace(/[  ]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  if (/peut-être/i.test(m[1] || '')) return { bas: Math.max(1, arr((n - S.arrondi_de_loin) / (1 + S.erreur_de_loin))), haut: arr((n + S.arrondi_de_loin) / (1 - S.erreur_de_loin)), genre: 'de loin' };
  return { bas: Math.max(1, n - S.arrondi_de_pres), haut: n + S.arrondi_de_pres, genre: 'de près' };
}
