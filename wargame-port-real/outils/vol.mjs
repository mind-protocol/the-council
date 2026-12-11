// Le vol de reconnaissance DESSINÉ : le souverain trace la route de son dragon, tronçon par tronçon, haut ou bas.
// Cet outil calcule, À PARTIR DE LA VÉRITÉ, ce que le dragon voit et à quelle minute du vol, et quelles batteries
// de scorpions l'ont à portée. LES TIRS SONT JOUÉS ICI, par le moteur (tirScorpions, outils/auto.mjs), au départ du vol :
// l'arbitre ne lance aucun dé, il reprend le résultat tel quel.
//
//   node outils/vol.mjs                         ARBITRE : les vols du tour en cours (tirs, blessures, où le dragon finit)
//   node outils/vol.mjs appliquer [--dragon syrax] ARBITRE, EN PREMIER : joue les tirs s'ils ne le sont pas encore, puis écrit le
//                                               résultat dans la vérité (blessures, cavalier, place du dragon) et au journal
//                                               des calculs. Une seule fois : relancé, il ne refait rien.
//   node outils/vol.mjs calculer --camp noirs --dragon syrax --points "6500,760 4300,2400 3100,3300" [--altitudes haut,bas]
//                                               calcule un vol sans rien écrire (ajouter --ecrire pour l'enregistrer)
//   node outils/vol.mjs interrompre --dragon syrax --minute 3 [--raison "abattue devant la porte de la Gadoue"]
//                                               ARBITRE : le vol s'arrête à cette minute ; rien de ce qui suit n'est vu
//
// Le fichier d'un vol : etat/vols/tour-NN-<dragon>.json (format « wargame-port-real/vol@1 »). ARBITRE SEUL : il porte ce que
// le dragon verra plus loin sur sa route. La table n'en reçoit, par outils/vol-serveur.mjs, que ce qui est déjà survolé.
//
// On compte en MINUTES DE JEU le long de la route (distance ÷ vitesse), pas en tours : le jour où le temps deviendra
// continu, `calculerVol` se rappellera tel quel, avec `positionA(pion, minute)` pour des troupes qui bougent.
//
// LES RÈGLES DE VUE sont celles de outils/vues.mjs (livret, ch. 13), reprises ici à l'identique pour un dragon en vol :
//   à découvert seulement (rempart, batterie, colonne, hors les murs, sur l'eau) ; rien sous les toits, rien sous bois,
//   rien de « caché », ni personnes ni réseaux ; un dragon en vol voit à dragon_en_vol_m (1 500 m ; 500 m la nuit) ;
//   navires et dragons en vol se voient à visible_de_loin_m ; effectif vu de loin faux de ± erreur_estimation (30 %).
// Elles sont RECOPIÉES, pas importées : vues.mjs est un script qui s'exécute à l'import. À fondre en un module commun
// quand la voie sera libre.
//
// CE QUI EST NEUF, et n'est écrit dans aucune règle (à valider à la table) :
//   1. Trois qualités de vue au lieu d'une :
//        « grossier » (vol haut)            : genre seul (« une troupe »), effectif en fourchette de ± 30 % autour d'une
//                                             estimation elle-même fausse de ± 30 %, pas de posture ;
//        « estimé »   (vol bas, de loin)    : la règle d'aujourd'hui (type nommé, « peut-être N hommes ») ;
//        « précis »   (vol bas, à a_vue_m)  : type, posture, « environ N hommes » à 20 près, engins comptés
//                                             — le compte d'un éclaireur. 500 m de jour, 150 m la nuit.
//   2. Un pion discret (éclaireurs, barques…) ne se voit pas d'en haut ; d'en bas, à discret_m (250 m) comme au sol.
//   3. Le dragon vole à la même vitesse haut et bas (celle de sa fiche : 110 km/h).
//   4. Une batterie tire si la route passe BAS à moins de 350 m (portée du livret), ou si le dragon se pose à moins
//      de 350 m. Une seule passe par batterie et par vol, jouée à la minute où le dragon entre dans sa portée,
//      dans l'ordre de la route. Les modificateurs du livret, déduits de l'état :
//        « fumée ou nuit » (−2) : il fait nuit, OU le secteur de la batterie brûle, OU le secteur survolé brûle ;
//        « batterie surprise » (−2) : la PREMIÈRE batterie qui tire, et seulement si l'alarme n'est pas donnée au
//                                     château (verite.alarme_au_chateau). Après le premier trait, plus personne n'est surpris.
//   5. Le vol S'ARRÊTE à la minute du tir si le dragon rompt, est abattu ou perd son cavalier : rien de ce qui suit
//      n'est vu. Une blessure seule ne l'arrête pas. Un dragon qui rompt rentre se poser d'où il est parti ; abattu
//      ou sans cavalier, il reste au point de la route où le trait l'a pris. L'ordre peut aussi demander une rupture
//      volontaire après le premier tir réel, si le dragon peut rentrer.
//   6. Le vol se joue contre les places du DÉBUT du tour : les ordres de l'heure ne sont pas encore résolus.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEURES_DE_JOUR, PORTEE_SCORPIONS, tirScorpions, campEngin, enginMuet } from './auto.mjs';
import * as moteur from './moteur.mjs';
import { postureVue } from './posture-vue.mjs';
import { courbe, longueur, pointA, altitudes as altitudesDe, POINTS_MAX, PAS_M } from '../page/vol-route.js';

export const FORMAT_VOL = 'wargame-port-real/vol@1';
const deux = (n) => String(n).padStart(2, '0');
/** Le fichier d'un vol : un par DRAGON et par tour (deux souverains d'un même camp ne s'écrasent pas). */
export const relVol = (tour, dragon) => `etat/vols/tour-${deux(tour)}-${dragon}.json`;
/** Tous les vols enregistrés de ce tour (tels quels : ARBITRE SEUL). */
export function volsDuTour(racine, tour) {
  const dossier = path.join(racine, 'etat', 'vols'), debut = `tour-${deux(tour)}-`;
  let noms = [];
  try { noms = fs.readdirSync(dossier).filter((n) => n.startsWith(debut) && n.endsWith('.json')).sort(); } catch { return []; }
  const vols = [];
  for (const n of noms) { try { const v = JSON.parse(fs.readFileSync(path.join(dossier, n), 'utf8')); if (v.format === FORMAT_VOL && v.tour === tour && n === path.basename(relVol(tour, v.dragon))) vols.push(v); } catch { /* fichier en cours d'écriture */ } }
  return vols;
}
/**
 * Pour outils/vues.mjs : les vols de ce camp, RÉSOLUS (tirs joués) — ceux de ce tour, à défaut ceux du tour d'avant
 * (l'arbitre a déjà avancé le tour). Avec `jouer`, un vol tracé que personne n'a encore résolu l'est ici, avant
 * que quoi que ce soit n'entre dans la vue ; sans `jouer` (essai), il est laissé de côté.
 */
export function volsDuCamp(racine, tour, camp, { jouer = true } = {}) {
  for (const n of [tour, tour - 1]) {
    const vols = volsDuTour(racine, n).filter((v) => v.camp === camp).map((v) => (v.resultat || !jouer ? v : partir(racine, n, v.dragon))).filter((v) => v?.resultat);
    if (vols.length) return vols;
  }
  return [];
}

// Les portées de outils/vues.mjs (mêmes valeurs par défaut) ; etat/vision.json, tenu par l'arbitre, prime.
const PORTEES = {
  a_vue_m: 500, discret_m: 250, dragon_en_vol_m: 1500, visible_de_loin_m: 3000, erreur_estimation: 0.3,
  nuit_a_vue_m: 150, nuit_dragon_en_vol_m: 500, nuit_visible_de_loin_m: 1000,
};

// ------------------------------------------------------------------ le contexte
/** Tout ce que le calcul lit, chargé une fois. `racine` : le dossier du projet. */
export function charger(racine) {
  const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  return contexte({
    verite: lire('etat/verite.json'), partie: lire('partie.json'), types: lire('donnees/types-pions.json'),
    carte: lire('donnees/secteurs.json'), echelle: lireOuNul('echelles/ville.json') || {},
    terrain: lireOuNul('donnees/terrain.json')?.elements || [], vision: lireOuNul('etat/vision.json') || {},
    eau: lireOuNul('donnees/fond.json')?.region?.eau_polygones || [],
  });
}

/** Le contexte à partir de données déjà lues (pour les essais, et pour un futur temps continu). */
export function contexte({ verite, partie, types, carte, echelle = {}, terrain = [], vision = {}, eau = [] }) {
  const R = { ...PORTEES, ...(vision.reglages || {}) };
  const secteurs = new Map(carte.secteurs.map((s) => [s.id, s]));
  const familleDe = {};
  for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) familleDe[id] = f;
  const ficheType = (p) => types[familleDe[p.type]]?.[p.type] || {};
  const P = partie.echelles.ville, tour = P.tour, phase = P.phase;
  // la durée du tour en minutes, comptée comme outils/vues.mjs et outils/preparer.mjs
  const minutesTour = phase === 'assaut' ? 60 * (Number(P.duree_tour_heures) || (tour >= (echelle.phases?.assaut?.duree_des_le_tour || 1) ? Number(echelle.phases?.assaut?.duree_tour_heures) || 1 : 1)) : 720;
  const nuit = !!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR;
  return { verite, partie, types, carte, echelle, terrain, vision, eau, R, secteurs, familleDe, ficheType, tour, phase, minutesTour, nuit };
}

// ------------------------------------------------------------------ la géométrie
function dansContour(x, y, contour) {
  let dedans = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i], [xj, yj] = contour[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
/** Le secteur d'un point : celui dont le contour le contient, sinon le disque (secteur du dehors) le plus proche. */
export function secteurDe(ctx, x, y) {
  let proche = null, dMin = Infinity;
  for (const s of ctx.carte.secteurs) {
    if (s.contour) { if (dansContour(x, y, s.contour)) return s; continue; }
    const d = Math.hypot(x - s.centre[0], y - s.centre[1]) - (s.rayon_m || 0);
    if (d < dMin) { dMin = d; proche = s; }
  }
  return proche;
}

// ------------------------------------------------------------------ qui se voit (recopié de outils/vues.mjs)
function regles(ctx) {
  const { verite, R, secteurs, familleDe, ficheType, terrain, nuit } = ctx;
  const horsJeu = (p) => p.x == null || p.y == null || !p.secteur || /absent|détruit|mort|hors jeu/.test(`${p.posture || ''} ${p.etat || ''}`);
  const enVol = (p) => familleDe[p.type] === 'dragons' && /vol/.test(p.posture || '');
  const surTerrain = (p, type) => terrain.find((e) => e.type === type && dansContour(p.x, p.y, e.contour)) || null;
  const brule = (e) => (verite.terrain?.[e.id]?.feu || 0) >= 1;
  const sousBois = (p) => { if (enVol(p) || familleDe[p.type] === 'navires') return null; const e = surTerrain(p, 'foret'); return e && !brule(e) ? e : null; };
  const dansBourg = (p) => { if (enVol(p) || familleDe[p.type] === 'navires') return null; const e = surTerrain(p, 'bourg'); return e && !brule(e) ? e : null; };
  const aDecouvert = (p) => (!secteurs.get(p.secteur)?.dedans && !dansBourg(p)) || enVol(p) || familleDe[p.type] === 'navires'
    || /rempart|courtine|batterie|barricade|en marche|colonne|assaut|déroute/.test(p.posture || '');
  const invisible = (p) => p.a_bord_de || (familleDe[p.type] === 'reseaux' && !p.decouvert);
  const jamaisCalcule = (p) => familleDe[p.type] === 'personnes';
  const JOUR_ = { a_vue: R.a_vue_m, vol: R.dragon_en_vol_m, loin: R.visible_de_loin_m };
  const NUIT_ = { a_vue: R.nuit_a_vue_m, vol: R.nuit_dragon_en_vol_m, loin: R.nuit_visible_de_loin_m };
  /** De nuit, un secteur qui brûle est éclairé : on y voit comme de jour. */
  const deNuit = (p) => nuit && !((verite.secteurs?.[p.secteur]?.feu || 0) >= 1);
  const portees = (p) => (deNuit(p) ? NUIT_ : JOUR_);
  /** Ce pion peut-il être vu d'un dragon en vol, où que passe le dragon ? Sinon il ne sort jamais de l'outil. */
  const visibleDuCiel = (p) => !horsJeu(p) && !invisible(p) && !jamaisCalcule(p) && !sousBois(p) && !p.cache && aDecouvert(p);
  /** La qualité de vue à cette distance et à cette altitude : null | 'grossier' | 'estime' | 'precis'. */
  function qualite(p, d, alt) {
    const discret = !!ficheType(p).discret, P = portees(p);
    if (familleDe[p.type] === 'navires' && R.navires_visibles_m != null && d > R.navires_visibles_m) return null;      // brume sur la baie (atout)
    const loin = enVol(p) || familleDe[p.type] === 'navires' ? Math.max(P.vol, P.loin) : P.vol;
    if (alt !== 'bas') return !discret && d <= loin ? 'grossier' : null;
    if (discret) return d <= R.discret_m ? 'precis' : null;
    return d <= P.a_vue ? 'precis' : d <= loin ? 'estime' : null;
  }
  /** Le plus loin d'où ce pion peut être vu : sert à borner le calcul, et aux essais. */
  const porteeMax = (p) => { const P = portees(p); return enVol(p) || familleDe[p.type] === 'navires' ? Math.max(P.vol, P.loin) : P.vol; };
  return { horsJeu, enVol, visibleDuCiel, qualite, porteeMax, deNuit };
}

// ------------------------------------------------------------------ ce qu'on en dit
/** La posture du dragon après son vol. Elle ne doit PAS contenir « reconn » : ce mot, dans une posture, dit que le souverain
 *  est encore en reconnaissance (outils/messages-commandants.mjs) et le priverait d'ordres au tour suivant. */
export const POSTURE_APRES_VOL = 'posé, retour de vol';
const RANG = { grossier: 1, estime: 2, precis: 3 };
export const FLOU_HAUT_M = 250;      // vu de haut : la place d'une troupe étrangère n'est connue qu'à ce pas
const arrondi = (n, pas) => Math.max(pas, Math.round(n / pas) * pas);
const GENRE_VAGUE = { troupe: 'Une troupe', engin: 'Des engins', navires: 'Des navires', dragon: 'Un dragon', personne: 'Quelqu’un', lieu: 'Un lieu' };

function parler(ctx, G) {
  const { R, secteurs, familleDe, ficheType, vision } = ctx;
  const genreDe = (p) => ({ dragons: 'dragon', personnes: p.type === 'tresor' ? 'lieu' : 'personne', navires: 'navires', defenses: 'engin', engins: 'engin' }[familleDe[p.type]] || 'troupe');
  const nomType = (p) => ficheType(p).nom || p.type;
  /** L'erreur d'estimation de ce camp sur ce pion : celle que l'arbitre a déjà tirée (etat/vision.json), sinon une
   *  erreur fixe tirée du nom du pion — le même vol recalculé donne les mêmes chiffres. On n'écrit pas vision.json. */
  function facteur(camp, id) {
    const f = vision.facteurs?.[camp]?.[id];
    if (f != null) return f;
    const h = crypto.createHash('md5').update(`${camp}/${id}`).digest();
    return Math.round((1 + ((h[0] * 256 + h[1]) / 65535 * 2 - 1) * R.erreur_estimation) * 100) / 100;
  }
  function combien(camp, p, q) {
    const fam = familleDe[p.type];
    if (fam === 'navires') return q === 'grossier' ? 'des nefs' : p.nefs ? `${p.nefs} nefs` : null;
    if (fam === 'defenses' || fam === 'engins') return q === 'precis' && p.engins ? `${p.engins} engins` : null;
    if (!['troupes', 'soutiens'].includes(fam) || !p.effectif) return null;
    if (q === 'precis') return `environ ${arrondi(p.effectif, 20)} hommes`;
    if (G.deNuit(p)) return 'nombre incertain, de nuit';
    const milieu = p.effectif * facteur(camp, p.id);
    if (q === 'estime') return `peut-être ${arrondi(milieu, 50)} hommes`;
    const centre = arrondi(milieu, 50), bas = arrondi(centre * (1 - R.erreur_estimation), 50), haut = Math.max(bas + 100, arrondi(centre * (1 + R.erreur_estimation), 50));
    return `peut-être ${centre} hommes (entre ${bas} et ${haut})`;
  }
  /** L'observation, au format de etat/vue-<camp>.json (outils/vues.mjs), plus la minute du vol et la qualité. */
  function observation(camp, p, q, minute, dragon) {
    const s = secteurs.get(p.secteur), ami = p.camp === camp, genre = genreDe(p);
    // Décision de table : même de haut, on reconnaît QUELLE troupe c'est (la carte montre son icône ordinaire, pâle). De haut,
    // restent flous : le compte (fourchette), la place (arrondie), la posture (non vue), et le nom propre de la troupe.
    const nomme = true;
    return {
      id: 'obs-' + p.id, pion: p.id, pion_type: nomme ? p.type : null, genre,
      titre: ami || q === 'precis' || genre === 'dragon' ? p.nom : nomme ? nomType(p) : GENRE_VAGUE[genre] || 'Une troupe',
      estimation: [nomme ? nomType(p) : (GENRE_VAGUE[genre] || 'Une troupe').toLowerCase(), combien(camp, p, q), s?.nom, q === 'grossier' ? null : ami ? p.posture : postureVue(p, familleDe[p.type])].filter(Boolean).join(' — '),      // d'un ennemi : seulement ce qui se voit
      source: `vu du ciel par ${dragon.nom}, ${q === 'grossier' ? 'de haut' : q === 'precis' ? 'de près' : 'en volant bas'}`,
      certitude: q === 'precis' ? 'confirmé' : 'probable',
      x: p.x, y: p.y, secteur: p.secteur,
      vu_en_vol: true, qualite: q, vu_a_la_minute: minute,
      ...(q === 'precis' && p.engage ? { engage: p.engage } : {}),
    };
  }
  return { observation, genreDe };
}

// ------------------------------------------------------------------ le dragon et sa route
/** Ce que la règle permet à ce dragon : sa vitesse, la plus longue route d'un tour, les portées qui jouent. */
export function reglagesDe(ctx, dragon) {
  const kmh = Number(ctx.ficheType(dragon || { type: 'dragon' }).vitesse_kmh) || Number(ctx.echelle.vitesses_kmh?.dragon?.ligne_droite) || 60;
  const vitesse = (kmh * 1000) / 60;
  const P = ctx.nuit ? { vue: ctx.R.nuit_dragon_en_vol_m, pres: ctx.R.nuit_a_vue_m } : { vue: ctx.R.dragon_en_vol_m, pres: ctx.R.a_vue_m };
  return {
    vitesse_kmh: kmh, vitesse_m_min: Math.round(vitesse), duree_max_min: ctx.minutesTour, longueur_max_m: Math.round(vitesse * ctx.minutesTour),
    vue_m: P.vue, vue_precise_m: P.pres, portee_scorpions_m: PORTEE_SCORPIONS, nuit: ctx.nuit, points_max: POINTS_MAX,
  };
}

/** null si ce dragon peut partir en reconnaissance, sinon la raison, en clair. */
export function refusDeVoler(ctx, dragon) {
  if (!dragon) return 'Dragon inconnu.';
  if (ctx.familleDe[dragon.type] !== 'dragons' || !(Number(ctx.ficheType(dragon).vitesse_kmh) > 0)) return `${dragon.nom} ne vole pas.`;
  if (dragon.x == null || dragon.y == null) return `${dragon.nom} n'est pas sur la carte.`;
  const dit = `${dragon.posture || ''} ${dragon.etat || ''}`;
  if (/abattu|mort|absent|hors jeu|chaîne/.test(dit) || /mort|pris/.test(dragon.etat_cavalier || '')) return `${dragon.nom} ne peut pas voler (${(dragon.etat || dragon.posture || '').trim()}).`;
  return null;
}

/** Le dragon que monte le chef de ce siège (partie.json, sieges.<siège>.chef.pion), ou null. */
export function dragonDuSiege(ctx, siege) {
  const id = ctx.partie.sieges?.[siege]?.chef?.pion;
  const p = id && ctx.verite.pions.find((x) => x.id === id);
  return p && ctx.familleDe[p.type] === 'dragons' ? p : null;
}

/**
 * Qui commande un pion : la règle de serveur.mjs (`commande`), recopiée telle quelle — son siège, le lieutenant de son
 * siège, le chef dont son siège est le lieutenant (echelles/ville.json, « lieutenants »), ou un siège d'état-major.
 */
export const commandePar = (cfg, siege, p) => !!siege && (p.joueur === siege || cfg?.lieutenants?.[siege] === p.joueur || cfg?.lieutenants?.[p.joueur] === siege || !!cfg?.etat_major?.includes(siege));
/**
 * Les dragons pour lesquels ce siège peut tracer un vol : ceux de son camp qu'il commande (commandePar), et sa monture.
 * La monture du chef d'un AUTRE siège n'y est jamais : la faire voler mettrait ce souverain en reconnaissance à sa place.
 * Chacun porte `monte` : vrai pour le dragon que monte le chef de CE siège (lui seul le met « en reconnaissance »).
 */
export function dragonsDuSiege(ctx, siege) {
  const s = ctx.partie.sieges?.[siege];
  if (!s) return [];
  const monture = dragonDuSiege(ctx, siege)?.id || null;
  const montures = new Set(Object.entries(ctx.partie.sieges || {}).filter(([k]) => k !== siege).map(([, x]) => x?.chef?.pion).filter(Boolean));
  return ctx.verite.pions
    .filter((p) => ctx.familleDe[p.type] === 'dragons' && p.camp === s.camp && (p.id === monture || (!montures.has(p.id) && commandePar(ctx.echelle, siege, p))))
    .sort((a, b) => (b.id === monture) - (a.id === monture) || String(a.nom).localeCompare(String(b.nom)))
    .map((p) => ({ pion: p, monte: p.id === monture }));
}

// ------------------------------------------------------------------ le calcul
/**
 * Calcule un vol. `ordre` : { camp, dragon (id), points [[x, y]…], altitudes ('haut' | 'bas' | une liste par tronçon), rompre_au_premier_tir? }.
 * Le premier point est remplacé par la place du dragon : une route part de là où il est.
 * `positionA(pion, minute)` (facultatif) rend la place d'un pion à cette minute du vol — par défaut, là où le dit la vérité.
 * Rend { erreur } ou le vol entier (voir l'en-tête). RIEN de ce qui n'est pas survolé n'y figure.
 */
export function calculerVol(ctx, ordre, { positionA = null } = {}) {
  const dragon = ctx.verite.pions.find((p) => p.id === ordre.dragon);
  const refus = refusDeVoler(ctx, dragon);
  if (refus) return { erreur: refus };
  const camp = ordre.camp || dragon.camp;
  if (dragon.camp !== camp) return { erreur: `${dragon.nom} n'est pas de ce camp.` };
  const recus = Array.isArray(ordre.points) ? ordre.points.map((p) => [Math.round(Number(p?.[0])), Math.round(Number(p?.[1]))]) : [];
  if (recus.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return { erreur: 'Route illisible.' };
  const points = [[dragon.x, dragon.y], ...recus.slice(1)];
  if (points.length < 2) return { erreur: 'Une route a au moins deux points : le départ et l’endroit où le dragon se pose.' };
  if (points.length > POINTS_MAX) return { erreur: `Une route a au plus ${POINTS_MAX} points.` };
  const xs = ctx.carte.secteurs.map((s) => s.centre[0]), ys = ctx.carte.secteurs.map((s) => s.centre[1]), marge = 2500;
  if (points.some((p) => p[0] < Math.min(...xs) - marge || p[0] > Math.max(...xs) + marge || p[1] < Math.min(...ys) - marge || p[1] > Math.max(...ys) + marge)) return { erreur: 'La route sort de la carte.' };

  const G = regles(ctx), D = parler(ctx, G), reg = reglagesDe(ctx, dragon);
  const alts = altitudesDe(points, ordre.altitudes);
  const C = courbe(points, PAS_M), L = longueur(C);
  if (L < 50) return { erreur: 'Route trop courte.' };
  const minuteDe = (s) => s / reg.vitesse_m_min;
  const duree = minuteDe(L);
  if (duree > reg.duree_max_min) return { erreur: `Route trop longue : ${Math.round(duree)} minutes de vol, le tour en compte ${reg.duree_max_min}.`, longueur_m: Math.round(L), duree_min: Math.round(duree * 10) / 10 };
  const m1 = (m) => Math.round(m * 10) / 10;
  const dernier = C[C.length - 1], pose = secteurDe(ctx, dernier.x, dernier.y);
  if (ctx.terrain.some((e) => e.type === 'foret' && dansContour(dernier.x, dernier.y, e.contour))) return { erreur: 'Un dragon ne se pose pas sous bois : finissez la route à la lisière.' };
  if ((ctx.eau || []).some((p) => dansContour(dernier.x, dernier.y, [p]))) return { erreur: 'Un dragon ne se pose pas sur l’eau : finissez la route à terre.' };
  const ou = (p, minute) => (positionA ? positionA(p, minute) || p : p);

  // ce que le dragon voit : pour chaque pion visible du ciel, la première minute où il entre dans le champ,
  // puis chaque minute où la vue devient meilleure (on repasse plus près, ou plus bas)
  const vus = [];
  for (const p of ctx.verite.pions) {
    if (p.id === dragon.id || !G.visibleDuCiel(p)) continue;
    let rang = 0;
    for (const e of C) {
      const minute = minuteDe(e.s), q0 = ou(p, minute);
      const q = G.qualite(p, Math.hypot(e.x - q0.x, e.y - q0.y), alts[e.seg]);
      if (!q || RANG[q] <= rang) continue;
      rang = RANG[q];
      let ici = q0 === p ? p : { ...p, x: q0.x, y: q0.y, secteur: q0.secteur || p.secteur };
      // de haut, une troupe qui n'est pas des nôtres n'est qu'une tache : sa place est arrondie à FLOU_HAUT_M
      if (q === 'grossier' && p.camp !== camp) ici = { ...ici, x: Math.round(ici.x / FLOU_HAUT_M) * FLOU_HAUT_M, y: Math.round(ici.y / FLOU_HAUT_M) * FLOU_HAUT_M };
      vus.push({ minute: m1(minute), pion: p.id, camp: p.camp || null, ami: p.camp === camp, qualite: q, x: ici.x, y: ici.y, observation: D.observation(camp, ici, q, m1(minute), dragon) });
      if (rang === 3) break;
    }
  }
  vus.sort((a, b) => a.minute - b.minute || a.pion.localeCompare(b.pion));

  // les batteries qui l'ont à portée : même filtre que le moteur (outils/auto.mjs, scorpionsAvant)
  const tirs = [];
  for (const b of ctx.verite.pions) {
    if (!b.engins || !b.camp || campEngin(b) === camp || enginMuet(b) || (G.horsJeu(b) && !b.servie_par) || b.a_bord_de) continue;
    let entree = null, pres = { d: Infinity, minute: 0 };
    for (const e of C) {
      if (alts[e.seg] !== 'bas') continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d > PORTEE_SCORPIONS) continue;
      if (entree == null) entree = minuteDe(e.s);
      if (d < pres.d) pres = { d, minute: minuteDe(e.s) };
    }
    const dPose = Math.hypot(dernier.x - b.x, dernier.y - b.y);
    if (entree == null && dPose > PORTEE_SCORPIONS) continue;
    const enPassant = entree != null;
    tirs.push({
      batterie: b.id, nom: b.nom, engins: b.engins, secteur: b.secteur, x: b.x, y: b.y,
      minute: m1(enPassant ? entree : duree), au_plus_pres_m: Math.round(enPassant ? pres.d : dPose), minute_au_plus_pres: m1(enPassant ? pres.minute : duree),
      raison: enPassant ? 'passage bas à portée' : 'le dragon se pose à portée',
    });
  }
  tirs.sort((a, b) => a.minute - b.minute);

  return {
    format: FORMAT_VOL,
    _lisez_moi: 'ARBITRE SEUL. Le vol de reconnaissance tracé par un souverain, calculé par outils/vol.mjs sur la vérité du début du tour. « vus » : ce que le dragon voit, à quelle minute du vol, avec quelle qualité (grossier | estime | precis) — la table n’en reçoit que ce qui est déjà survolé. « tirs » : les batteries qui l’ont à portée ; le moteur les joue au départ du vol (« resultat ») — NE REJOUE AUCUN TIR : lance « node outils/vol.mjs appliquer », qui écrit blessures et place du dragon dans la vérité. « interrompu_a_la_minute » : le vol s’est arrêté là, rien de ce qui suit n’entre dans la vue du camp.',
    tour: ctx.tour, camp, dragon: dragon.id, dragon_nom: dragon.nom, cavalier: dragon.cavalier || null,
    ordre: { points, altitudes: alts, rompre_au_premier_tir: ordre.rompre_au_premier_tir === true },
    depart: { x: dragon.x, y: dragon.y, secteur: dragon.secteur },
    pose: { x: Math.round(dernier.x), y: Math.round(dernier.y), secteur: pose?.id || null, nom: pose?.nom || null },
    longueur_m: Math.round(L), duree_min: m1(duree), nuit: ctx.nuit, reglages: reg,
    vole_bas: alts.includes('bas'),
    tirs, vus,
    interrompu_a_la_minute: null, resultat: null,
  };
}

// ------------------------------------------------------------------ les tirs, joués par le moteur
// La blessure d'un dragon : la même que dans outils/resoudre.mjs (qui est un script, et ne s'importe pas).
function blesser(j, d, n) {
  d.blessures = (d.blessures || 0) + n;
  d.endurance_max = Math.max(0, (d.endurance_max ?? d.endurance) - n);
  d.endurance = Math.min(d.endurance, d.endurance_max);
  d.feu = Math.max(0, (d.feu || 0) - n);
  moteur.changer(j, `${d.nom} : ${n} blessure(s) → ${d.blessures} sur une taille de ${d.taille} ; feu ${d.feu}, endurance ${d.endurance}/${d.endurance_max}`);
  if (d.blessures >= d.taille) { d.etat = 'abattu'; moteur.changer(j, `${d.nom} : ABATTU`); }
}

/**
 * Joue les tirs du vol, dans l'ordre de la route, avec le moteur (tirScorpions). Ne touche PAS à la vérité : le dragon
 * est copié, et le résultat s'écrit dans le vol (« resultat », et chaque tir). Arrête le vol au tir qui le fait rompre,
 * l'abat ou tue son cavalier. Ne rejoue jamais un vol déjà joué.
 */
export function jouerTirs(ctx, vol) {
  if (vol.resultat) return vol;
  const vrai = ctx.verite.pions.find((p) => p.id === vol.dragon);
  const d = structuredClone(vrai);
  if (d.blessures === undefined) d.blessures = 0;
  if (d.endurance_max === undefined) d.endurance_max = d.endurance;
  const j = { verite: ctx.verite, tour: vol.tour, lignes: [], des: [], changements: [], suite: [] };
  const C = courbe(vol.ordre.points, PAS_M), brule = (id) => (ctx.verite.secteurs?.[id]?.feu || 0) >= 1;
  const pointDe = (minute) => pointA(C, Math.min(longueur(C), minute * vol.reglages.vitesse_m_min)) || C[C.length - 1];
  const avant = d.blessures;
  let fin = 'pose', minuteFin = vol.duree_min, premiere = true, ruptureVolontaire = false;
  for (const t of vol.tirs) {
    if (fin !== 'pose') { t.joue = false; t.issue = 'non joué'; continue; }
    const b = ctx.verite.pions.find((x) => x.id === t.batterie), pt = pointDe(t.minute), dessous = secteurDe(ctx, pt.x, pt.y);
    const fumee = ctx.nuit ? 'nuit' : brule(b.secteur) ? 'le secteur de la batterie brûle' : brule(dessous?.id) ? 'le secteur survolé brûle' : null;
    const surprise = premiere && !ctx.verite.alarme_au_chateau;
    const nDes = j.des.length, nLignes = j.lignes.length, bl = d.blessures, cav = d.etat_cavalier || null;
    moteur.dire(j, `VOL DE RECONNAISSANCE, minute ${t.minute} — ${vol.dragon_nom} : ${t.raison} (${t.au_plus_pres_m} m au plus près)${fumee ? ' ; ' + fumee : ''}${surprise ? ' ; première batterie, alarme non donnée' : ''}`);
    const issue = tirScorpions(j, b, d, { surprise, fumee: !!fumee }, blesser);
    if (issue !== 'muette') premiere = false;
    Object.assign(t, {
      joue: true, issue, surprise, fumee,
      des: j.des.slice(nDes).map((r) => ({ formule: r.formule, des: r.des, modificateur: r.modificateur, total: r.total })),
      blessures: d.blessures - bl, cavalier: (d.etat_cavalier || null) !== cav ? d.etat_cavalier : null,
      ou: { x: Math.round(pt.x), y: Math.round(pt.y) }, lignes: j.lignes.slice(nLignes),
    });
    fin = d.etat === 'abattu' ? 'abattu' : d.etat_cavalier === 'mort' ? 'cavalier mort' : issue === 'rompt' ? 'rompt' : 'pose';
    if (fin === 'pose' && issue !== 'muette' && vol.ordre?.rompre_au_premier_tir === true && d.endurance > 0) {
      fin = 'rompt'; minuteFin = t.minute; ruptureVolontaire = true;
    }
    if (fin !== 'pose') minuteFin = t.minute;
  }
  let ou = { ...vol.pose };
  if (fin === 'rompt') ou = { x: vol.depart.x, y: vol.depart.y, secteur: vol.depart.secteur, nom: ctx.secteurs.get(vol.depart.secteur)?.nom || null };
  else if (fin !== 'pose') { const pt = pointDe(minuteFin), s = secteurDe(ctx, pt.x, pt.y); ou = { x: Math.round(pt.x), y: Math.round(pt.y), secteur: s?.id || null, nom: s?.nom || null }; }
  if (fin !== 'pose') {
    vol.interrompu_a_la_minute = minuteFin;
    vol.interrompu_raison = ruptureVolontaire ? `${vol.dragon_nom} rompt volontairement après le premier tir et rentre` : { rompt: `${vol.dragon_nom} rompt sous les traits et rentre`, abattu: `${vol.dragon_nom} est abattu`, 'cavalier mort': `${vol.cavalier || 'le cavalier'} est tué en selle` }[fin];
  }
  if (ruptureVolontaire) moteur.dire(j, `${vol.dragon_nom} rompt volontairement après ce premier tir réel et rentre ; le reste de la route et les observations ultérieures sont abandonnés`);
  vol.resultat = {
    joue_le: new Date().toISOString(), fin, minute: minuteFin, ou, blessures: d.blessures - avant,
    dragon: { blessures: d.blessures, taille: d.taille, endurance: d.endurance, endurance_max: d.endurance_max, feu: d.feu, etat: d.etat || null, etat_cavalier: d.etat_cavalier || null },
    lignes: j.lignes, des: j.des, changements: j.changements, applique_le: null,
  };
  return vol;
}

/**
 * Fait partir le vol enregistré : joue ses tirs UNE fois et l'écrit. Le serveur (quand la table regarde) et l'arbitre
 * (« appliquer ») peuvent l'appeler en même temps : un verrou garantit qu'un seul lance les dés. Rend le vol, ou null.
 */
export function partir(racine, tour, dragon, essais = 2) {
  const f = path.join(racine, relVol(tour, dragon)), verrou = f + '.verrou';
  const relire = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  let vol = relire();
  if (!vol || vol.resultat) return vol;
  let fd;
  try { fd = fs.openSync(verrou, 'wx'); } catch {
    // un autre est en train de le jouer : on attend son résultat (au plus 3 s, puis le verrou est tenu pour mort)
    for (const t0 = Date.now(); Date.now() - t0 < 3000;) { vol = relire(); if (vol?.resultat) return vol; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60); }
    if (essais <= 0) return relire();
    fs.rmSync(verrou, { force: true });
    return partir(racine, tour, dragon, essais - 1);
  }
  try {
    vol = relire();
    if (vol && !vol.resultat) { jouerTirs(charger(racine), vol); fs.writeFileSync(f + '.tmp', JSON.stringify(vol, null, 2) + '\n'); fs.renameSync(f + '.tmp', f); }
  } finally { fs.closeSync(fd); fs.rmSync(verrou, { force: true }); }
  return vol;
}

/** La dernière chose vue de chaque pion jusqu'à cette minute (et jamais au-delà d'une interruption). Map pion → événement. */
export function vusJusqua(vol, minute = Infinity) {
  const borne = Math.min(minute, vol.interrompu_a_la_minute ?? Infinity);
  const m = new Map();
  for (const v of vol.vus || []) if (v.minute <= borne) m.set(v.pion, v);
  return m;
}

/** Ce que la table peut recevoir à cette minute du vol : la route (elle est au joueur), et ce qui est déjà survolé. */
export function pourLaTable(vol, minute) {
  const borne = Math.min(minute, vol.interrompu_a_la_minute ?? Infinity, vol.duree_min);
  return {
    tour: vol.tour, dragon: vol.dragon, dragon_nom: vol.dragon_nom,
    points: vol.ordre.points, altitudes: vol.ordre.altitudes, rompre_au_premier_tir: vol.ordre.rompre_au_premier_tir === true, longueur_m: vol.longueur_m, duree_min: vol.duree_min,
    vitesse_m_min: vol.reglages.vitesse_m_min, nuit: vol.nuit, pose: vol.pose,
    interrompu_a_la_minute: vol.interrompu_a_la_minute != null && vol.interrompu_a_la_minute <= minute ? vol.interrompu_a_la_minute : null,
    interrompu_raison: vol.interrompu_a_la_minute != null && vol.interrompu_a_la_minute <= minute ? vol.interrompu_raison || null : null,
    // les tirs déjà tombés : une batterie qui tire se montre (sa place), et on voit ce que le trait a fait
    tirs: (vol.tirs || []).filter((t) => t.joue && t.minute <= borne).map((t) => ({ minute: t.minute, nom: t.nom, x: t.x, y: t.y, issue: t.issue, blessures: t.blessures || 0, cavalier: t.cavalier || null })),
    fin: vol.resultat && minute >= Math.min(vol.duree_min, vol.interrompu_a_la_minute ?? Infinity) ? { comment: vol.resultat.fin, blessures: vol.resultat.blessures, ou: vol.resultat.ou } : null,
    vus: (vol.vus || []).filter((v) => v.minute <= borne).map((v) => ({
      // de haut on reconnaît la troupe et son camp (son icône) ; le compte, la place et la posture restent flous
      minute: v.minute, id: v.observation.id, camp: v.camp, ami: v.ami, qualite: v.qualite, x: v.x, y: v.y,
      genre: v.observation.genre, pion_type: v.observation.pion_type, titre: v.observation.titre, estimation: v.observation.estimation,
    })),
  };
}

/**
 * Pour outils/vues.mjs : ce que le ou les vols (un vol, ou une liste) ont appris à ce camp sur ce pion, au format de
 * la vue, ou null. UN VOL NON RÉSOLU NE DONNE RIEN : tant que ses tirs ne sont pas joués (`resultat`), on ne sait pas
 * où il s'arrête. `tour` : le tour que l'on calcule ; `connuAuTour` : le tour où le camp a vu ce pion pour la dernière
 * fois — un vol du tour d'avant ne sert que s'il est plus récent.
 */
export function observationDuVol(vols, pionId, { tour = null, connuAuTour = null, dureeTourHeures = 1 } = {}) {
  let mieux = null;
  for (const vol of Array.isArray(vols) ? vols : [vols]) {
    if (!vol || vol.format !== FORMAT_VOL || !vol.resultat) continue;
    if (tour != null && vol.tour !== tour && (connuAuTour ?? -1) >= vol.tour) continue;
    const v = vusJusqua(vol).get(pionId);
    if (!v || v.ami) continue;
    if (!mieux || RANG[v.qualite] > RANG[mieux.v.qualite] || (RANG[v.qualite] === RANG[mieux.v.qualite] && v.minute > mieux.v.minute)) mieux = { vol, v };
  }
  if (!mieux) return null;
  const { vol, v } = mieux;
  // la vue est recalculée en fin de tour : ce qui a été vu à la minute N date de (durée du tour − N) minutes
  const ageMin = Math.max(0, dureeTourHeures * 60 - v.minute), age = Math.round((ageMin / 60) * 100) / 100;
  return {
    ...v.observation, vu_au_tour: vol.tour, age_heures: age, age: ageMin < 1.5 ? "à l'instant" : `${Math.round(ageMin)} minutes`,
    source: `${v.observation.source}, à la ${Math.max(1, Math.ceil(v.minute))}ᵉ minute du vol`,
    certitude: v.observation.certitude === 'confirmé' && ageMin > 30 ? 'probable' : v.observation.certitude,
  };
}

// ------------------------------------------------------------------ la ligne de commande (l'arbitre)
const moi = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (moi) {
  const RACINE = process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const args = process.argv.slice(2), cmd = args[0] && !args[0].startsWith('--') ? args.shift() : 'lire';
  const a = {};
  for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); a[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; }
  const ctx = charger(RACINE);
  const lireVol = (dragon) => { try { return JSON.parse(fs.readFileSync(path.join(RACINE, relVol(ctx.tour, dragon)), 'utf8')); } catch { return null; } };
  const duTour = () => volsDuTour(RACINE, ctx.tour).filter((v) => (!a.camp || v.camp === a.camp) && (!a.dragon || v.dragon === a.dragon));
  const ecrireVol = (vol) => { const f = path.join(RACINE, relVol(vol.tour, vol.dragon)); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(vol, null, 2) + '\n'); return f; };
  const dire = (vol) => {
    console.log(`\n${vol.dragon_nom} (${vol.camp}) — vol de reconnaissance du tour ${vol.tour}${vol.resultat ? '' : ' — TIRS PAS ENCORE JOUÉS (node outils/vol.mjs appliquer)'} : ${vol.longueur_m} m, ${vol.duree_min} min de jeu${vol.nuit ? ', de NUIT' : ''}.`);
    console.log(`  Tronçons : ${vol.ordre.altitudes.join(', ')}. Se pose : ${vol.pose.nom || vol.pose.secteur} (${vol.pose.x}, ${vol.pose.y}).`);
    if (!vol.tirs.length) console.log('  Aucune batterie ne l’a à portée : pas de tir.');
    for (const t of vol.tirs) console.log(`  TIR à la minute ${t.minute} — ${t.nom} (${t.engins} engins), ${t.raison}, au plus près ${t.au_plus_pres_m} m${t.joue === undefined ? '' : ' → ' + (t.joue ? `${t.issue}${t.blessures ? ', ' + t.blessures + ' blessure(s)' : ''}${t.cavalier ? ', cavalier ' + t.cavalier : ''}${t.surprise ? ' (surprise)' : ''}${t.fumee ? ' (' + t.fumee + ')' : ''}` : 'non joué, le vol était arrêté')}`);
    const n = { grossier: 0, estime: 0, precis: 0 }, der = vusJusqua(vol);
    for (const v of der.values()) n[v.qualite]++;
    console.log(`  Vu : ${der.size} pions (${n.precis} de près, ${n.estime} estimés, ${n.grossier} de haut).${vol.interrompu_a_la_minute != null ? ` VOL COUPÉ à la minute ${vol.interrompu_a_la_minute}.` : ''}`);
    const r = vol.resultat;
    if (r) console.log(`  RÉSULTAT (joué par le moteur, ne rien rejouer) : ${{ pose: 'le dragon se pose au bout de sa route', rompt: 'le dragon ROMPT et rentre d’où il est parti', abattu: 'le dragon est ABATTU', 'cavalier mort': 'le CAVALIER EST TUÉ' }[r.fin]}${r.fin === 'pose' ? '' : ' à la minute ' + r.minute} — ${r.blessures} blessure(s) ce vol ; il finit à ${r.ou.nom || r.ou.secteur} (${r.ou.x}, ${r.ou.y}).`);
    console.log(r?.applique_le ? '  Déjà écrit dans la vérité.' : '  Ensuite : node outils/vol.mjs appliquer   (écrit blessures et place du dragon dans la vérité ; aucun dé à lancer)');
  };
  // ARBITRE : reprend le résultat tel quel. Joue les tirs s'ils ne le sont pas (la table n'a pas regardé le vol partir).
  const appliquer = (v0) => {
    if (moteur.ESSAI && !v0.resultat) { console.log(`Vol de ${v0.dragon_nom} : tirs pas encore joués — un essai ne lance pas les dés.`); return true; }
    const vol = partir(RACINE, ctx.tour, v0.dragon), r = vol.resultat;
    if (r.applique_le) { console.log(`Vol de ${vol.dragon_nom} : déjà appliqué (${r.applique_le}). Rien n'est refait.`); dire(vol); return true; }
    const j = moteur.charger(), d = moteur.pion(j, vol.dragon);
    moteur.dire(j, `VOL DE RECONNAISSANCE — ${vol.dragon_nom} (${vol.camp}), tour ${vol.tour} : ${vol.longueur_m} m, ${vol.duree_min} min, tronçons ${vol.ordre.altitudes.join(', ')}. Tirs joués par le moteur le ${r.joue_le} : résultat repris tel quel.`);
    if (!vol.tirs.length) moteur.dire(j, '  aucune batterie à portée : pas de tir');
    j.lignes.push(...r.lignes); j.des.push(...r.des);
    if (r.blessures) blesser(j, d, r.blessures);
    if (r.dragon.etat_cavalier && r.dragon.etat_cavalier !== (d.etat_cavalier || null)) { d.etat_cavalier = r.dragon.etat_cavalier; moteur.changer(j, `${d.nom} : cavalier ${d.etat_cavalier}`); }
    d.x = r.ou.x; d.y = r.ou.y; if (r.ou.secteur) d.secteur = r.ou.secteur;
    if (r.fin === 'pose' || r.fin === 'rompt') d.posture = POSTURE_APRES_VOL;
    d.vol_au_tour = vol.tour;
    moteur.changer(j, `${d.nom} : ${{ pose: 'posé au bout de sa route', rompt: 'a rompu, rentré se poser d’où il est parti', abattu: 'tombé', 'cavalier mort': 'sans cavalier' }[r.fin]} — ${r.ou.nom || r.ou.secteur} (${r.ou.x}, ${r.ou.y})`);
    if (r.fin === 'cavalier mort') moteur.ensuite(j, `${d.nom} n'a plus de cavalier : il attaque ce qui l'a blessé, puis s'éloigne — à toi de le placer.`);
    moteur.ensuite(j, `ne rejoue aucun tir de ce vol. Ce vol est l'action de ${d.nom} ce tour${vol.monte === false ? " : il ne fait rien d'autre ; ce n'est pas la monture du souverain, qui commande comme d'habitude" : ", et son cavalier n'a donné aucun ordre"}. Ce qu'il a vu entre seul dans la vue de son camp (outils/vues.mjs)${vol.interrompu_a_la_minute != null ? `, jusqu'à la minute ${vol.interrompu_a_la_minute} seulement` : ''}.`);
    if (!moteur.ESSAI) { r.applique_le = new Date().toISOString(); ecrireVol(vol); }
    moteur.conclure(j, `${vol.tirs.some((t) => t.joue) ? 'scorpions ' : ''}vol-de-reconnaissance appliquer --dragon ${vol.dragon}`);
    return true;
  };
  if (cmd === 'lire') {
    const vols = duTour();
    if (!vols.length) console.log(`Aucun vol de reconnaissance tracé au tour ${ctx.tour}.`);
    vols.forEach(dire);
  } else if (cmd === 'calculer') {
    const points = String(a.points || '').trim().split(/[\s;]+/).filter(Boolean).map((t) => t.split(',').map(Number));
    const vol = calculerVol(ctx, { camp: a.camp, dragon: a.dragon, points, altitudes: a.altitudes ? String(a.altitudes).split(',') : 'haut' });
    if (vol.erreur) { console.error(vol.erreur); process.exit(1); }
    if (a.ecrire) { vol.siege = a.siege || null; console.log('écrit (tirs joués) : ' + ecrireVol(jouerTirs(ctx, vol))); }
    dire(vol);
  } else if (cmd === 'appliquer') {
    const faits = duTour().map(appliquer).filter(Boolean);
    if (!faits.length) console.log(`Aucun vol de reconnaissance tracé au tour ${ctx.tour}.`);
  } else if (cmd === 'interrompre') {
    const vol = a.dragon ? lireVol(a.dragon) : duTour().length === 1 ? duTour()[0] : null;
    if (!vol) { console.error(`Pas de vol${a.dragon ? ' de ' + a.dragon : ' unique'} au tour ${ctx.tour} : préciser --dragon.`); process.exit(1); }
    vol.interrompu_a_la_minute = Math.max(0, Number(a.minute) || 0);
    if (typeof a.raison === 'string') vol.interrompu_raison = a.raison;
    ecrireVol(vol);
    console.log(`Vol de ${vol.dragon_nom} coupé à la minute ${vol.interrompu_a_la_minute} : ${vusJusqua(vol).size} pions restent vus.`);
  } else { console.error('Commandes : (rien) | appliquer | calculer | interrompre. Voir l’en-tête de outils/vol.mjs.'); process.exit(1); }
}
