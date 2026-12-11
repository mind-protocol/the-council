// Ce que chaque camp voit — calculé depuis la vérité, selon le chapitre 13 de regles/livret.md.
//
//   node outils/vues.mjs            recalcule etat/vue-noirs.json et etat/vue-verts.json
//   node outils/vues.mjs --essai    calcule et dit ce qui changerait, sans rien écrire
//   node outils/vues.mjs --voir a,b,c            dit en plus, pour chacun de ces pions, ce que l'AUTRE camp en sait à l'issue du calcul
//                                                (vu, par qui, de quand ; ou rien) : l'arbitre n'a plus à ouvrir les vues pour le vérifier
//   node outils/vues.mjs --retouche verts:n-armes-2:non[:12] [--raison "…"]    ajoute une retouche (camp qui regarde : pion : oui|vague|non
//                                                [: jusqu'au tour]) dans etat/vision.json AVANT le calcul ; plusieurs, séparées par des virgules
//
// Le MJ le lance après avoir écrit la vérité du tour. Il n'affiche que des comptes, jamais un secret.
//
// LE MJ GARDE LA MAIN, de trois façons :
//   1. etat/vision.json (MJ seul) — les réglages (portées, délais d'oubli) et la liste « retouches » :
//      forcer qu'un camp voie, voie vaguement ou ne voie pas un pion, jusqu'à un tour donné.
//   2. Dans les vues elles-mêmes — toute observation portant "mj": true lui appartient : le script ne la
//      recalcule pas, ne la vieillit pas, ne l'efface pas. C'est là qu'il écrit ce que disent le réseau,
//      les habitants, les rumeurs, les faux renseignements.
//   3. Dans la vérité — sur un pion : "cache": true (vu seulement au contact), "reconnait": ["secteur", …]
//      sur un dragon ou un réseau (ces secteurs sont fouillés ce tour, toits compris pour un réseau).
//      Un champ de pion dont le nom commence par « _ » n'est jamais recopié dans une vue.
//      "pour_les_siens": { lieu, posture, statut, secteur, x, y… } sur un pion : ce que SON camp croit de lui
//      (un roi pris sans que la Main le sache). Ces valeurs remplacent les vraies dans la vue de son camp,
//      à chaque tour, tant que le champ reste. L'arbitre l'ôte quand le camp apprend la vérité.
//
// CE QUE LE SCRIPT FAIT SEUL, que l'arbitre n'a plus à retoucher :
//   - la nuit (horloge de la vérité) : portées réduites, on ne compte plus de loin ; un secteur en feu est éclairé ;
//   - les habitants : dans un secteur en troubles (colère 4+) contre un camp, l'autre camp sait où sont ses troupes ;
//   - les messagers : la liste de chaque vue est tirée de verite.messagers (jamais « pris » ni « tué ») ;
//   - la place d'un chef qui est un pion « personne » de la vérité ;
//   - les dragons : un dragon posé au grand jour (une cour, une place, une grève) se voit du ciel comme une troupe à
//     découvert, murs d'enceinte ou non ; un dragon qui a survolé un secteur pendant le tour (« reconnait ») y a vu ce
//     qui est à découvert, même s'il s'est reposé depuis ; un dragon qui vole, se bat ou crache — ou que l'arbitre marque
//     "entendu_au_tour": N — s'entend à « dragon_entendu_m » : l'observation est rafraîchie, au quartier près.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEURES_DE_JOUR, momentDe } from './auto.mjs';
import { tempsA, effetsDe } from './meteo.mjs';
import { postureVue } from './posture-vue.mjs';
import { vuePour as vueDesAtouts } from './atouts-vue.mjs';
import { gesteDuTour } from './atouts-info.mjs';
import { tourPret as tourPretAFuir, colereDeFuite } from './alarme.mjs';
import { confier as confierRapport, remettre as remettreRapports, deViveVoix, attendus as cavaliersAttendus, releveRapport, pourLeCommandant } from './rapports.mjs';
import { reglages as reglagesCav, actif as cavActif, souverainDe, souverainsDe, pionDuChef, bataillesDe, chevauchee, pied, stock as stockCav, cavalierDeBataille, pourLaVue as cavaliersPourLaVue, plisPourLaVue, aPorteeDeVoix, porteeDeVoix, passageDuCavalier } from './cavaliers.mjs';
import { observationDuVol, volsDuCamp } from './vol.mjs';
import { lirePlan, lieuxConnus } from './lieux-chateau.mjs';
import { lireReglages as reglagesVivres, initialiser as poserVivres, pourLaVue as vivresPourLaVue } from './vivres.mjs';
import { pourLaVue as peuplePourLaVue } from './peuple.mjs';
import { chargerSol, recalerSol } from './sol.mjs';
import { etatDeTournee, PERCEE } from './encerclement.mjs';
import { lumieresDe, VUE as VUE_MOMENT } from './vue-du-moment.mjs';

const RACINE = process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const essai = process.argv.includes('--essai');
const optionDe = (nom) => { const i = process.argv.indexOf('--' + nom); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : null; };
const A_VOIR = (optionDe('voir') || '').split(',').map((s) => s.trim()).filter(Boolean), CE_QUI_EST_VU = {};
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8'));
const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
const ecrire = (rel, o) => { if (!essai) fs.mkdirSync(path.dirname(path.join(RACINE, rel)), { recursive: true }); if (!essai) fs.writeFileSync(path.join(RACINE, rel), JSON.stringify(o, null, 2) + '\n'); };

const REGLAGES = {
  _: "Portées en mètres, délais en heures de jeu. Le MJ peut les changer ; le script les relit à chaque lancement.",
  a_vue_m: 500,                 // une troupe voit ce qui est à découvert à cette distance (un type peut dire mieux : vue_m)
  voisin_m: 1000,               // d'un secteur au secteur voisin, on voit ce qui est à découvert jusqu'à cette distance
  rempart_vue_m: 1000,          // DU HAUT DU REMPART, de jour : ce qui est à découvert HORS LES MURS se voit jusqu'à cette distance, secteur voisin ou non
  discret_m: 250,               // un pion discret (éclaireurs, barques) n'est repéré qu'à cette distance, de jour
  nuit_discret_m: 150,          // …et la nuit, qu'à celle-ci (la pluie et le brouillard raccourcissent les deux)
  cache_m: 50,                  // un pion que l'arbitre dit caché ("cache": true) n'est vu que de qui tombe dessus, ou tient le même lieu
  fantome_pietine_m: 50,        // une troupe amie à cette distance du point d'une ancienne observation, qui n'y voit personne, l'efface
  sous_terre_m: 15,             // un pion sous terre (boyau, égout, souterrain, cave) n'est vu que de qui y descend
  dragon_en_vol_m: 1500,        // un dragon en vol voit ce qui est à découvert dans ce rayon (environ trois secteurs)
  visible_de_loin_m: 3000,      // un dragon en vol ou une escadre se voient de cette distance
  erreur_estimation: 0.3,       // un effectif vu de loin est faux de plus ou moins 30 %
  oubli_position_heures: 6,     // sans nouvelle pendant ce temps, on ne sait plus où est le pion
  savoir_probable_heures: 6,    // ce qu'on savait d'une personne AVANT la bataille (où loge le roi) n'est plus que « probable » après ce temps de bataille…
  savoir_douteux_heures: 24,    // …et « douteux » après celui-ci : elle a pu partir sans qu'on le sache
  nuit_a_vue_m: 150,            // la nuit : on ne voit à découvert qu'à cette distance…
  nuit_voisin_m: 0,             // …et rien d'un secteur au secteur voisin
  nuit_dragon_en_vol_m: 500,    // un dragon en vol, la nuit, ne voit que ce qu'il survole de près
  nuit_visible_de_loin_m: 1000, // un dragon en vol ou une escadre, la nuit
  colere_qui_renseigne: 4,      // à ce niveau de colère contre un camp, les habitants disent à l'autre où sont ses troupes
  foret_contact_m: 150,         // une troupe dans un bois n'est vue que d'un observateur au sol, à cette distance au plus
  ville_a_vue_m: 300,           // DANS LES MURS, une troupe au sol ne voit ce qui est à découvert qu'à cette distance (rues, toits)…
  ville_voisin_m: 500,          // …et, d'un quartier au quartier voisin, jusqu'à cette distance
  enceintes_closes: ['donjon-rouge'],   // une enceinte close : du dehors on n'y voit que ce qui garde le mur extérieur, et du dedans on ne voit dehors que depuis ce mur
  enceinte_mur_m: 60,           // « garder le mur extérieur » : en posture de rempart, à cette distance au plus du contour de l'enceinte
  messager_oublie_tours: 12,
  dragon_entendu_m: 1000,       // un dragon qui vole, se bat ou crache s'entend de cette distance, murs ou non, de jour comme de nuit : on sait vers où, pas où au juste
  espacement_m: 45,             // deux pions d'un même quartier ne restent pas à moins de cette distance : le second est poussé à côté (0 : on ne pousse personne)    // un messager sans nouvelles depuis ce nombre de tours quitte la liste
};

// Les atouts du tour (espions, Larys, nuit sans lune, durées passées, absents qui arrivent, leurres éventés, rues piégées) :
// faits ici, avant de lire quoi que ce soit, et non plus par l'arbitre. Sans registre des atouts : rien.
try { const g = gesteDuTour(RACINE, { essai, reglagesDefaut: REGLAGES }); if (g) console.log(g.join('\n') + '\n'); } catch (e) { console.log(`! atouts du tour non faits (${e.message}) : lance « node outils/atouts-info.mjs tour » et dis-le dans tes Notes.`); }
const verite = lire('etat/verite.json');
const partie = lire('partie.json');
const types = lire('donnees/types-pions.json');
const carte = lire('donnees/secteurs.json');
const echelle = lireOuNul('echelles/ville.json') || {};
const tour = partie.echelles.ville.tour;
const phase = partie.echelles.ville.phase;
const dureeTour = echelle.phases?.[phase]?.duree_tour_heures ?? (phase === 'assaut' ? 1 : 12);

const vision = lireOuNul('etat/vision.json') || {};
vision._lisez_moi ??= "MJ SEUL. Réglages et retouches de la vision ; lu et tenu par outils/vues.mjs. « retouches » : [{camp: noirs|verts, pion: id, voir: oui|vague|non, jusqu_au_tour: N (facultatif), raison}]. « facteurs » : l'erreur d'estimation tirée une fois par camp et par pion, pour qu'un effectif vu de loin ne change pas à chaque tour ; ne pas les montrer.";
vision.reglages = { ...REGLAGES, ...(vision.reglages || {}) };
vision.retouches ??= [];
for (const r of (optionDe('retouche') || '').split(',').map((s) => s.trim()).filter(Boolean)) {
  const [camp, pion, voir, jusque] = r.split(':').map((s) => s.trim());
  if (!['noirs', 'verts'].includes(camp) || !pion || !['oui', 'quartier', 'vague', 'non'].includes(voir)) { console.error(`REFUSÉ : --retouche ${r} — attendu camp:pion:oui|vague|non[:tour], camp = noirs ou verts (celui qui regarde).`); process.exit(1); }
  if (!verite.pions.some((p) => p.id === pion)) { console.error(`REFUSÉ : --retouche ${r} — pion inconnu.`); process.exit(1); }
  vision.retouches = vision.retouches.filter((x) => !(x.camp === camp && x.pion === pion));
  vision.retouches.push({ camp, pion, voir, ...(jusque && !Number.isNaN(Number(jusque)) ? { jusqu_au_tour: Number(jusque) } : {}), raison: optionDe('raison') || 'arbitre' });
}
vision.facteurs ??= { noirs: {}, verts: {} };
const R = vision.reglages;
// La nuit se lit à l'horloge de la vérité (tenue par fin-de-tour). Sans horloge, on compte comme de jour.
const NUIT = !!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR;
// La pluie et le brouillard raccourcissent toutes les portées, de jour comme de nuit (outils/meteo.mjs).
const F_VUE = effetsDe(tempsA(verite)).vue;
const parTemps = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, Math.round(x * F_VUE)]));
const JOUR_ = parTemps({ a_vue: R.a_vue_m, voisin: R.voisin_m, vol: R.dragon_en_vol_m, loin: R.visible_de_loin_m });
const NUIT_ = parTemps({ a_vue: R.nuit_a_vue_m, voisin: R.nuit_voisin_m, vol: R.nuit_dragon_en_vol_m, loin: R.nuit_visible_de_loin_m });
/** Les portées qui valent pour voir cette cible : celles de nuit, sauf si son secteur brûle (il est éclairé). */
let FORCE_JOUR = false;      // le temps d'une question : « cet endroit serait-il vu de jour ? » (nonRevuDeNuit)
const porteesPour = (cible) => (!FORCE_JOUR && NUIT && !((verite.secteurs?.[cible.secteur]?.feu || 0) >= 1) ? NUIT_ : JOUR_);

// ------------------------------------------------------------------ la carte
const secteurs = new Map(carte.secteurs.map((s) => [s.id, s]));
const voisins = new Map(carte.secteurs.map((s) => [s.id, new Set()]));
for (const l of carte.liens) { voisins.get(l.de)?.add(l.vers); voisins.get(l.vers)?.add(l.de); }
const familleDe = {};
for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) familleDe[id] = f;
const ficheType = (p) => types[familleDe[p.type]]?.[p.type] || {};
const nomType = (p) => ficheType(p).nom || p.type;

function dansContour(x, y, contour) {
  let dedans = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i], [xj, yj] = contour[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
/** Distance d'un point au bord d'un contour : un pion posté sur le rempart est à la limite de son secteur. */
function auBord(x, y, contour) {
  let m = Infinity;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [ax, ay] = contour[j], [bx, by] = contour[i];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
    m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return m;
}
const dansSecteur = (x, y, s) => (s.contour ? dansContour(x, y, s.contour) || auBord(x, y, s.contour) <= 40 : Math.hypot(x - s.centre[0], y - s.centre[1]) <= (s.rayon_m || 0) * 1.5);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Un pion dont la position ne tombe pas dans le secteur que dit la vérité est recalé au centre de ce secteur :
// le MJ peut ainsi déplacer un pion en ne changeant que son « secteur ».
const recales = [];
// UN PION HORS DU CHÂTEAU N'A PAS SON POINT DANS L'ENCEINTE DESSINÉE DU CHÂTEAU (le plan, enceinte_poly) : son secteur dit la
// ville, mais une marche ou une pose près du mur l'y avait laissé, et la table le dessinait dans les murs du château. Il est
// ramené au pied du mur, côté dehors, à `MARGE_CHATEAU_M` du tracé.
const MARGE_CHATEAU_M = 15;
const ENCEINTE_CHATEAU = (() => { try { const pl = lirePlan(RACINE); if (!pl?.monde || !Array.isArray(pl.enceinte_poly) || pl.enceinte_poly.length < 3) return null; const [ox, oy] = pl.monde.origine, k = pl.monde.echelle; return pl.enceinte_poly.map(([x, y]) => [ox + k * x, oy - k * y]); } catch { return null; } })();
const dansPoly = (x, y, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
function auPiedDuMur(x, y, P, marge) {
  let best = null;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)), qx = ax + u * dx, qy = ay + u * dy, d = Math.hypot(x - qx, y - qy);
    if (!best || d < best.d) best = { d, qx, qy };
  }
  let vx = best.qx - x, vy = best.qy - y, n = Math.hypot(vx, vy);
  if (n < 1e-6) { const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cy = P.reduce((a, q) => a + q[1], 0) / P.length; vx = best.qx - cx; vy = best.qy - cy; n = Math.hypot(vx, vy) || 1; }
  for (let m = marge; m <= marge * 8; m += marge) { const X = Math.round(best.qx + (vx / n) * m), Y = Math.round(best.qy + (vy / n) * m); if (!dansPoly(X, Y, P)) return [X, Y]; }
  return [Math.round(best.qx + (vx / n) * marge), Math.round(best.qy + (vy / n) * marge)];
}
const sortisDuChateau = [];
for (const p of verite.pions) {
  const s = secteurs.get(p.secteur);
  if (!s) continue;
  if (ENCEINTE_CHATEAU && p.x != null && p.y != null && !p.a_bord_de && familleDe[p.type] !== 'dragons' && !(R.enceintes_closes || []).includes(p.secteur) && !(Array.isArray(p.postes) && p.postes.length) && dansPoly(p.x, p.y, ENCEINTE_CHATEAU)) {
    [p.x, p.y] = auPiedDuMur(p.x, p.y, ENCEINTE_CHATEAU, MARGE_CHATEAU_M);
    if (p.point_pose) p.point_pose = { x: p.x, y: p.y, secteur: p.secteur };
    recales.push(p.id); sortisDuChateau.push(p.id);
    continue;
  }
  // …mais un point posé en rase campagne, hors du disque de tout secteur, est gardé tel quel quand le secteur dit est bien
  // le plus proche : c'est là que le joueur (écran de placement) ou l'arbitre a voulu le pion. Sans cela, une troupe placée
  // à plus d'une fois et demie le rayon du centre d'une plaine était ramenée au centre au premier calcul des vues.
  const horsDeTout = () => {
    let proche = null, d0 = Infinity;
    for (const k of secteurs.values()) {
      if (k.id !== s.id && dansSecteur(p.x, p.y, k)) return false;      // le point est chez un autre : le secteur a été changé à la main
      if (k.centre) { const d = Math.hypot(p.x - k.centre[0], p.y - k.centre[1]); if (d < d0) { d0 = d; proche = k; } }
    }
    return proche?.id === s.id;
  };
  // Et un pion encore à son point de mise en place, dans le secteur de sa mise en place, ne se recale jamais : l'écran de
  // placement inscrit le secteur d'après ses propres contours, qui ne sont pas les disques d'ici.
  const auDepart = p.depart && p.depart.x === p.x && p.depart.y === p.y && p.depart.secteur === p.secteur;
  // De même un pion que l'arbitre a posé à un point (resoudre.mjs poser → point_pose) et qui en est resté à 150 m au plus,
  // dans le secteur dit alors : c'est là qu'il l'a voulu, même hors du disque du secteur (des échelles au pied d'un pan).
  const pose = (p.point_pose && p.point_pose.secteur === p.secteur && p.x != null && p.y != null && Math.hypot(p.x - p.point_pose.x, p.y - p.point_pose.y) <= 150)
    // …ou qu'une consigne permanente a posté sur le mur de sa porte (outils/consignes.mjs)
    || (Number.isFinite(p.consigne?.x) && p.x != null && p.y != null && Math.hypot(p.x - p.consigne.x, p.y - p.consigne.y) <= 150);
  if (p.x == null || p.y == null || (!auDepart && !pose && !dansSecteur(p.x, p.y, s) && !horsDeTout())) {
    const h = crypto.createHash('md5').update(p.id).digest();
    const r = s.contour ? 60 : Math.min(200, (s.rayon_m || 100) * 0.4);
    p.x = Math.round(s.centre[0] + ((h[0] / 255) * 2 - 1) * r);
    p.y = Math.round(s.centre[1] + ((h[1] / 255) * 2 - 1) * r);
    recales.push(p.id);
  }
}

// ------------------------------------------------------------- qui voit quoi
const horsJeu = (p) => p.x == null || p.y == null || !p.secteur || /absent|détruit|mort|hors jeu/.test(`${p.posture || ''} ${p.etat || ''}`);
const enVol = (p) => familleDe[p.type] === 'dragons' && /vol/.test(p.posture || '');
// LES POSTES DU PLAN DISENT OÙ L'ON EST VRAIMENT. Un lieu « dehors » (ruelle de la poterne, place de la barbacane, pied de
// la falaise) est hors les murs : la troupe qui y est postée voit et se voit avec les règles ordinaires du quartier, comme
// dans une rue. Un lieu « mur » ou « tour » est sur l'enceinte : ses guetteurs voient au-dehors, et on les voit
// du dehors. Ce qui est dans les cours, les salles et les caves reste caché. L'assaillant arrivé dans le quartier du
// château sans y tenir de poste est au pied des murs, pas dans les cours.
const PLAN_DE_VUE = (() => { try { return lirePlan(RACINE); } catch { return null; } })();
const posteDeGenre = (p, genres) => !!PLAN_DE_VUE && (Array.isArray(p.postes) ? p.postes : []).some((x) => genres.includes((PLAN_DE_VUE.lieux || []).find((q) => q.id === x.lieu)?.genre));
const dansUneEnceinte = (p) => Array.isArray(R.enceintes_closes) && R.enceintes_closes.includes(p.secteur);
const horsLesMurs = (p) => posteDeGenre(p, ['dehors']) || (dansUneEnceinte(p) && !(Array.isArray(p.postes) && p.postes.length) && p.camp === (verite.assaillant || 'noirs') && familleDe[p.type] === 'troupes');
const posteSurLeMur = (p) => dansUneEnceinte(p) && posteDeGenre(p, ['mur', 'tour']);
/** À découvert : hors les murs, sur un rempart, en batterie, en vol, ou sur l'eau. Sous les toits sinon. */
// Un dragon posé ne tient sous aucun toit : dans une cour, sur une place ou une grève, il est à découvert. Sauf à la
// chaîne, dans la Fosse, dans un antre, ou quand l'arbitre le dit caché ("cache": true).
const dragonAuGrandJour = (p) => familleDe[p.type] === 'dragons' && !enVol(p) && !/cha[iî]ne|encha[iî]n|fosse|antre|grotte|caverne|vo[uû]te|sous terre|cach/i.test(`${p.posture || ''} ${p.lieu || ''}`);
// Un dragon qui a survolé ce secteur pendant le tour ("reconnait") l'a vu d'en haut, même s'il s'est reposé depuis.
const aSurvole = (o, cible) => familleDe[o.type] === 'dragons' && Array.isArray(o.reconnait) && o.reconnait.includes(cible.secteur);
const aDecouvert = (p) => (!secteurs.get(p.secteur)?.dedans && !dansBourg(p)) || enVol(p) || familleDe[p.type] === 'navires' || dragonAuGrandJour(p)
  || /rempart|courtine|batterie|barricade|en marche|colonne|assaut|déroute/.test(p.posture || '') || posteSurLeMur(p);
// Le terrain hors les murs (donnees/terrain.json, livret ch. 5 bis) : un bois cache, un bourg abrite comme un quartier.
const TERRAIN = lireOuNul('donnees/terrain.json')?.elements || [];
const surTerrain = (p, type) => TERRAIN.find((e) => e.type === type && dansContour(p.x, p.y, e.contour)) || null;
const brule = (e) => (verite.terrain?.[e.id]?.feu || 0) >= 1;      // un bois ou un bourg qui brûle ne cache plus rien
/** Sous le couvert d'un bois : à terre, hors des navires et des dragons en vol, et le bois ne brûle pas. */
const sousBois = (p) => { if (enVol(p) || familleDe[p.type] === 'navires') return null; const e = surTerrain(p, 'foret'); return e && !brule(e) ? e : null; };
const dansBourg = (p) => { if (enVol(p) || familleDe[p.type] === 'navires') return null; const e = surTerrain(p, 'bourg'); return e && !brule(e) ? e : null; };
const invisible = (p) => p.a_bord_de || (familleDe[p.type] === 'reseaux' && !p.decouvert);
const jamaisCalcule = (p) => familleDe[p.type] === 'personnes';   // personnes et trésor : le MJ seul dit ce qu'on en sait
// ------------------------------------------------------------- pas deux pions au même point
// Le moteur pose souvent une troupe au centre de son quartier ou au point de son ordre : dix troupes s'y empilent, et
// plus rien ne se lit sur la carte. Ici, un pion qui se trouve à moins de « espacement_m » d'un autre du même quartier
// est poussé au plus près, en spirale, sans sortir du quartier. Celui qui est seul ne bouge pas ; une troupe rangée en
// formation, en marche, embarquée ou en vol n'est jamais déplacée. Le résultat est écrit dans la vérité : il ne change plus.
const espaces = [];
{
  const E = Number(R.espacement_m) || 0;
  const fixe = (p) => !!p.formation || !!p.en_marche || !!p.a_bord_de || enVol(p);
  const concerne = (p) => !horsJeu(p) && !p.a_bord_de && !enVol(p) && !['personnes', 'reseaux', 'navires'].includes(familleDe[p.type]);
  const parSecteur = new Map();
  if (E > 0) for (const p of verite.pions) if (concerne(p)) { if (!parSecteur.has(p.secteur)) parSecteur.set(p.secteur, []); parSecteur.get(p.secteur).push(p); }
  for (const [id, liste] of parSecteur) {
    const sec = secteurs.get(id);
    if (!sec || liste.length < 2) continue;
    // écarté, un pion de la ville ne glisse pas dans l'enceinte du château (ENCEINTE_CHATEAU, plus haut)
    const dedans = (x, y) => (sec.contour ? dansContour(x, y, sec.contour) : Math.hypot(x - sec.centre[0], y - sec.centre[1]) <= (sec.rayon_m || 0) * 1.5)
      && !(ENCEINTE_CHATEAU && !(R.enceintes_closes || []).includes(id) && dansPoly(x, y, ENCEINTE_CHATEAU));
    // d'abord ceux qu'on ne déplace pas, puis les autres dans un ordre qui ne change pas d'un tour à l'autre
    const poses = liste.filter(fixe).map((p) => [p.x, p.y]);
    const libre = (x, y) => poses.every(([a, b]) => Math.hypot(x - a, y - b) >= E);
    for (const p of liste.filter((q) => !fixe(q)).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (libre(p.x, p.y)) { poses.push([p.x, p.y]); continue; }
      let trouve = null;
      for (let anneau = 1; anneau <= 12 && !trouve; anneau++) {
        const r = anneau * E, n = Math.max(6, Math.round((2 * Math.PI * r) / E));
        for (let k = 0; k < n && !trouve; k++) {
          const a = (2 * Math.PI * k) / n + anneau * 0.5, x = Math.round(p.x + r * Math.cos(a)), y = Math.round(p.y + r * Math.sin(a));
          if (dedans(x, y) && libre(x, y)) trouve = [x, y];
        }
      }
      if (trouve) { [p.x, p.y] = trouve; espaces.push(p.id); }
      poses.push([p.x, p.y]);
    }
  }
}

// Le sol (outils/sol.mjs) : après le recalage et l'espacement, aucune troupe ne reste dans l'eau, aucune nef à terre ;
// le pion fautif glisse au point permis le plus proche. Écrit dans la vérité.
let glisses = [];
try { glisses = recalerSol(verite.pions, chargerSol(RACINE), familleDe); } catch { /* jamais bloquant */ }

// L'enceinte close (le Donjon Rouge) : ses murs arrêtent le regard dans les deux sens, sauf pour qui garde le mur extérieur.
const enceinteClose = (id) => Array.isArray(R.enceintes_closes) && R.enceintes_closes.includes(id);
const surLeMur = (p) => { const c = secteurs.get(p.secteur)?.contour; return (!!c && /rempart|courtine|batterie|barricade/.test(p.posture || '') && auBord(p.x, p.y, c) <= (R.enceinte_mur_m ?? 60)) || posteSurLeMur(p); };
// Dans l'enceinte, les cours et les murs intérieurs cachent tout sauf ce qui se bat (« engage ») et ce qui tient le même lieu.
// Les places des pions n'y sont pas justes au mètre : on compare les lieux dits (« lieu », et les « postes » du plan du château).
const normeLieu = (t) => String(t ?? '').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, ' ').trim().toLowerCase();
const lieuxDe = (p) => [p.lieu, ...(Array.isArray(p.postes) ? p.postes.map((q) => q.lieu) : [])].map(normeLieu).filter(Boolean);
const memeLieu = (o, cible) => { const a = lieuxDe(o), b = lieuxDe(cible); return a.some((x) => b.some((y) => x === y || (x.length > 5 && y.includes(x)) || (y.length > 5 && x.includes(y)))); };
// `engage` peut survivre à la mêlée qui l'a posé. Il n'est observable que tant que
// sa trace date de ce tour (ou, sans trace, que la posture décrit encore un combat).
const combatActuel = (p) => {
  if (!p?.engage || /\bau repos\b|\ben repos\b|\bretir[ée]e?\b/i.test(p.posture || '')) return false;
  const traces = [p.combat_au_tour, p.combat_arbitre_au_tour].filter(Number.isFinite);
  if (traces.length) return Math.max(...traces) === tour;
  return /au contact|aux prises|en mêlée|au combat|à l'assaut|donne l'assaut|sous le tir|sous les traits|tire|tirent|charge|chargent/i.test(p.posture || '');
};
/** Le mur d'une enceinte close cache-t-il cette cible à cet observateur au sol ? (Un dragon en vol voit par-dessus ; ce qui vole se voit de partout.) */
const murEntre = (o, cible) => o.secteur !== cible.secteur && !enVol(o) && !enVol(cible)
  && ((enceinteClose(cible.secteur) && !surLeMur(cible) && !horsLesMurs(cible)) || (enceinteClose(o.secteur) && !surLeMur(o) && !horsLesMurs(o)));
/** Rend null, ou { niveau: 'contact' | 'vue', par: pion observateur }. */
// TAPIE : ce qui se cache ne se voit pas comme le reste (réglage du 9 décembre : deux bandes de coupe-jarrets tapies dans un
// boyau, de nuit, étaient comptées à l'homme près par la garnison du quartier, alors que le jet d'écoute de l'arbitre avait raté).
// Qui se bat se voit : l'engagement lève tout cela.
const sousTerre = (p) => /sous terre|souterrain|boyau|[ée]gout|tunnel|galerie|cave\b|crypte|citerne/i.test((p.posture || '') + ' ' + (p.lieu || ''));
const aFrappe = (p) => combatActuel(p) || !!p.a_frappe || p.entendu_au_tour === tour;
function observe(camp, cible, filtre = null) {
  if (horsJeu(cible) || invisible(cible)) return null;
  // PASSÉE SANS ÊTRE VUE : son jet de furtivité de ce tour a réussi (outils/resoudre.mjs furtif) — ce camp ne la voit pas, tant qu'elle ne se bat pas
  if (cible.furtif_au_tour === tour && cible.furtif_contre === camp && !combatActuel(cible)) return null;
  // DÉBUSQUÉE : une fouille, une écoute ou un jet de furtivité raté ce tour (outils/resoudre.mjs debusquer) la montre à ce camp, où qu'elle se terre
  if (cible.repere_au_tour === tour && cible.repere_par === camp) { const qui = verite.pions.find((o) => o.id === cible.repere_de && o.camp === camp && !horsJeu(o)); if (qui && !(filtre && !filtre(qui))) return { niveau: 'contact', par: qui }; }
  const nuitPour = porteesPour(cible) === NUIT_;
  // le livret (les coupe-jarrets) : de nuit, ils ne sont vus de personne tant qu'ils n'ont pas frappé
  if (nuitPour && ficheType(cible).invisible_de_nuit && !aFrappe(cible)) return null;
  const tapie = !combatActuel(cible), cachee = tapie && !!cible.cache, terree = tapie && sousTerre(cible);
  const porteeDiscret = Math.round((nuitPour ? Math.min(R.discret_m, R.nuit_discret_m ?? R.discret_m) : R.discret_m) * F_VUE);
  let meilleur = null;
  for (const o of verite.pions) {
    if (o.camp !== camp || horsJeu(o) || o.a_bord_de || /déroute|rendu/.test(o.etat || '')) continue;
    if (filtre && !filtre(o)) continue;                 // commandement par cavaliers : seuls certains yeux comptent
    const fam = familleDe[o.type];
    if (fam === 'personnes' || fam === 'dragons' && /chaîne/.test(o.posture || '')) continue;
    const d = dist(o, cible);
    // Sous bois : vue seulement par un observateur au sol, de tout près. Ni de loin, ni d'un dragon en vol, ni par
    // les secteurs voisins. (Le réseau et les habitants gardent leurs yeux : ils sont traités plus bas.)
    if (sousBois(cible)) {
      if (!enVol(o) && d <= R.foret_contact_m && familleDe[o.type] !== 'reseaux') return { niveau: 'contact', par: o };
      if (!(familleDe[o.type] === 'reseaux' && Array.isArray(o.reconnait) && o.reconnait.includes(cible.secteur))) continue;
    }
    const fouille = Array.isArray(o.reconnait) && o.reconnait.includes(cible.secteur);
    // Au contact : même secteur, et l'observateur est au sol (un dragon en vol ne compte pas les hommes sous les toits).
    const discret = tapie && !!ficheType(cible).discret;
    const porteeTapie = terree ? (R.sous_terre_m ?? 15) : cachee ? (R.cache_m ?? 50) : porteeDiscret;
    const P = porteesPour(cible);
    // LES LUMIÈRES (outils/vue-du-moment.mjs) : de nuit, une troupe qui travaille ou se bat se voit à 300 m
    const portee = P === NUIT_ ? (lumieresDe(cible, { verite, tour }) ? Math.max(P.a_vue, Math.round(VUE_MOMENT.lumieres_m * F_VUE)) : P.a_vue) : ficheType(o).vue_m ? Math.round(ficheType(o).vue_m * F_VUE) : P.a_vue;
    // Par pluie ou brouillard, être dans le même secteur ne suffit plus : il faut être à portée de vue.
    if (o.secteur === cible.secteur && !enVol(o) && !(F_VUE < 1 && d > Math.max(P.a_vue, 60))) {
      // dans une enceinte close, être dans les murs ne suffit pas : on ne reconnaît que ce qui se bat ou tient le même lieu
      // … sauf une troupe hors les murs, que voient ceux qui sont dehors comme elle et les guetteurs du mur
      const horsDeVue = enceinteClose(cible.secteur) && !combatActuel(cible) && !memeLieu(o, cible) && !(horsLesMurs(cible) && (horsLesMurs(o) || surLeMur(o)));
      if (!horsDeVue && (!(cachee || terree || discret) || d <= porteeTapie || (cachee && !terree && memeLieu(o, cible)))) return { niveau: 'contact', par: o };
      if (horsDeVue && fam !== 'reseaux') continue;      // le reste de l'enceinte : à l'arbitre de le montrer (retouches, postes « vu »)
    }
    if (cachee || terree || (discret && d > porteeDiscret)) continue;
    let vu = false;
    if (fam === 'reseaux' && fouille) vu = true;                                    // le réseau voit sous les toits
    else if (familleDe[cible.type] === 'navires' && R.navires_visibles_m != null && d > R.navires_visibles_m) vu = false;   // brume sur la baie (atout)
    else if (murEntre(o, cible) && !aSurvole(o, cible)) vu = false;                 // le mur d'une enceinte close arrête le regard (pas celui d'un dragon qui l'a survolée)
    else if (aDecouvert(cible)) {
      // dans les murs, les rues et les toits bornent la vue d'une troupe au sol (les éclaireurs gardent la leur)
      const enVille = !enVol(o) && !enVol(cible) && !!secteurs.get(cible.secteur)?.dedans && !ficheType(o).vue_m;
      const porteeV = enVille ? Math.min(portee, Math.round((R.ville_a_vue_m ?? portee) * F_VUE)) : portee;
      const voisinV = enVille ? Math.min(P.voisin, Math.round((R.ville_voisin_m ?? P.voisin) * F_VUE)) : P.voisin;
      if (d <= porteeV) vu = true;
      else if (voisins.get(o.secteur)?.has(cible.secteur) && d <= Math.max(porteeV, voisinV)) vu = true;
      // le guetteur sur la courtine : de jour, une troupe en plaine à moins d'un kilomètre se voit, quel que soit le découpage des secteurs
      else if (P === JOUR_ && R.rempart_vue_m > 0 && !enVol(o) && surLeMur(o) && !secteurs.get(cible.secteur)?.dedans && d <= Math.round(R.rempart_vue_m * F_VUE)) vu = true;
      else if ((enVol(o) && (d <= P.vol || fouille)) || aSurvole(o, cible)) vu = true;
      else if ((enVol(cible) || familleDe[cible.type] === 'navires') && d <= P.loin) vu = true;
    }
    // Des éclaireurs (un type qui a « vue_m ») comptent juste : leur rapport prime sur celui d'une troupe ordinaire.
    if (vu && (!meilleur || (ficheType(o).vue_m && !ficheType(meilleur.par).vue_m))) meilleur = { niveau: 'vue', par: o };
  }
  // Les habitants d'un secteur en troubles contre ce camp disent à l'autre où sont ses troupes, toits compris.
  if (!meilleur && !filtre && !cachee && !terree && ['troupes', 'engins', 'soutiens'].includes(familleDe[cible.type])) {
    const s = verite.secteurs?.[cible.secteur];
    if (s && (s.colere || 0) >= R.colere_qui_renseigne && s.contre === cible.camp) meilleur = { niveau: 'vue', par: { nom: 'les habitants', habitants: true } };
  }
  return meilleur;
}

// UN DRAGON S'ENTEND. Quand personne ne le voit, un dragon qui vole, se bat, crache ou rugit ce tour (ou que l'arbitre
// marque "entendu_au_tour": N) est entendu par tout pion du camp à « dragon_entendu_m », murs ou non, de jour comme de
// nuit. On sait vers où (le quartier), pas où au juste : l'observation est rafraîchie, au centre du quartier, « douteux ».
const bruyant = (p) => enVol(p) || !!p.engage || p.entendu_au_tour === tour || /rugi|crach|flamm|br[uû]l|combat|attaqu|piqu|se poser|s.est pos|d[ée]coll|atterri|a vol[ée]/i.test(p.posture || '');
function entendu(camp, cible, filtre = null) {
  if (familleDe[cible.type] !== 'dragons' || horsJeu(cible) || invisible(cible) || !bruyant(cible)) return null;
  const portee = Number(R.dragon_entendu_m) || 0;
  let par = null, d0 = Infinity;
  for (const o of verite.pions) {
    if (o.camp !== camp || horsJeu(o) || o.a_bord_de || /déroute|rendu/.test(o.etat || '') || familleDe[o.type] === 'personnes') continue;
    if (filtre && !filtre(o)) continue;
    const d = dist(o, cible);
    if (d <= portee && d < d0) { d0 = d; par = o; }
  }
  return par;
}
function observationEntendue(p, par, ancienne) {
  const s = secteurs.get(p.secteur), connu = ancienne && ancienne.titre === p.nom;
  return {
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: connu ? p.nom : nomType(p),
    estimation: [nomType(p), `entendu du côté de ${s?.nom || 'on ne sait où'}, pas vu`].join(' — '),
    source: `entendu par : ${par.nom}`, age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'douteux', entendu: true,
    x: s?.centre?.[0] ?? null, y: s?.centre?.[1] ?? null, secteur: s ? p.secteur : null,
  };
}

function facteur(camp, id) {
  const f = (vision.facteurs[camp] ??= {});
  if (f[id] == null) f[id] = Math.round((1 + (crypto.randomInt(0, 2001) / 1000 - 1) * R.erreur_estimation) * 100) / 100;
  return f[id];
}
const arrondi = (n, pas) => Math.max(pas, Math.round(n / pas) * pas);
const texteAge = (h) => (h <= 0 ? "à l'instant" : h < 1.5 ? 'une heure' : h < 24 ? `${Math.round(h)} heures` : h < 48 ? '1 jour' : `${Math.round(h / 24)} jours`);
const genreDe = (p) => ({ dragons: 'dragon', personnes: p.type === 'tresor' ? 'lieu' : 'personne', navires: 'navires', defenses: 'engin', engins: 'engin' }[familleDe[p.type]] || 'troupe');

function combien(camp, p, niveau, par) {
  const juste = niveau === 'contact' || !!(par && ficheType(par).vue_m);
  const fam = familleDe[p.type];
  if (fam === 'navires') return p.nefs ? `${p.nefs} nefs` : null;
  if (fam === 'defenses' || fam === 'engins') return juste && p.engins ? `${p.engins} engins` : null;
  if (!['troupes', 'soutiens'].includes(fam) || !p.effectif) return null;
  if (niveau === 'contact') return `environ ${arrondi(p.effectif, 10)} hommes`;
  if (par?.habitants) return `${p.effectif < 150 ? 'une poignée' : p.effectif < 400 ? 'quelques centaines' : 'beaucoup'} d'hommes, au dire des habitants`;
  if (!juste && porteesPour(p) === NUIT_) return 'nombre incertain, de nuit';
  if (!juste && F_VUE <= 0.35) return 'nombre incertain, on n\'y voit pas';
  return juste ? `environ ${arrondi(p.effectif, 20)} hommes` : `peut-être ${arrondi(p.effectif * facteur(camp, p.id), 50)} hommes`;
}

// UNE FOULE CRIE CONTRE QUI ELLE EST LEVÉE (réglage du 10 décembre) : toute la rue l'entend, les deux camps le savent.
// Pas sa cible : seulement le camp qu'elle maudit. Une foule levée contre l'autre camp n'est pas une menace pour vous.
function foulecrie(camp, p) {
  if (p.camp !== 'peuple' || !p.contre) return null;
  const nom = { verts: 'les Verts', noirs: 'les Noirs' }[p.contre] || `les ${p.contre}`;
  return p.contre === camp ? 'foule levée contre vous' : `foule levée contre ${nom}, pas contre vous`;
}
function observation(camp, p, vu, ancienne) {
  const s = secteurs.get(p.secteur);
  const contact = vu.niveau === 'contact';
  const identifie = contact || familleDe[p.type] === 'dragons' || (ancienne && ancienne.titre === p.nom);
  return {
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: identifie ? p.nom : nomType(p),
    // la posture est une note de l'arbitre (elle dit l'intention) : l'ennemi n'en reçoit que ce qui se voit (outils/posture-vue.mjs)
    estimation: [nomType(p), combien(camp, p, vu.niveau, vu.par), s?.nom, postureVue(p, familleDe[p.type]), foulecrie(camp, p)].filter(Boolean).join(' — '),
    ...(p.camp === 'peuple' && p.contre ? { contre: p.contre === camp ? 'vous' : p.contre } : {}),      // une foule crie contre qui elle est levée
    source: vu.par.habitants ? 'dit par les habitants' : `${contact ? 'au contact' : 'vu par'} : ${vu.par.nom}`,
    age: texteAge(0), age_heures: 0, vu_au_tour: tour,
    certitude: contact ? 'confirmé' : 'probable',
    x: p.x, y: p.y, secteur: p.secteur,
    // le détail au château : seuls les postes que l'arbitre a marqués « vu » passent à l'autre camp, sans leur note
    ...(Array.isArray(p.postes) && p.postes.some((q) => q.vu) ? { postes: p.postes.filter((q) => q.vu).map((q) => ({ lieu: q.lieu, effectif: q.effectif ?? null, ...(combatActuel(q) ? { engage: q.engage } : {}) })) } : {}),
    ...(combatActuel(p) ? { engage: p.engage } : {}),      // au combat (« melee ») ou au tir (« tir ») : cela se voit
  };
}

// VU EN MARCHE. Les vues ne regardent que la fin du tour : une troupe qui longeait l'ennemi pendant l'heure et s'arrêtait
// hors de vue n'était vue de personne. La chronologie du tour (mj/chronologie-tour-NN.json, écrite par l'horloge) note
// chaque quartier traversé, à la minute. Si plus personne ne voit la troupe à la fin, on la repose au centre de chaque
// quartier qu'elle a traversé, du plus récent au plus ancien, et on demande aux yeux du camp s'ils l'y auraient vue
// (mêmes règles : nuit, pluie, murs, rues). Vue : on sait par où elle est passée et vers où, pas où elle s'est arrêtée.
// On ne garde les passages que si la troupe a bien fini dans un quartier de cette route : une marche que l'arbitre a
// défaite ne compte pas. Les yeux sont pris là où ils sont à la fin du tour.
const PASSAGES = (() => {
  const m = new Map();
  try {
    const c = lireOuNul(`mj/chronologie-tour-${String(tour).padStart(2, '0')}.json`);
    for (const e of c?.evenements || []) {
      if (!e || !e.pion || !e.secteur || !(e.quoi === 'passe' || e.quoi === 'arrive')) continue;
      if (!m.has(e.pion)) m.set(e.pion, []);
      m.get(e.pion).push({ secteur: e.secteur, minute: e.minute ?? null });
    }
  } catch { /* pas de chronologie : rien n'est vu en marche */ }
  return m;
})();
function vuEnMarche(camp, p, filtre, ancienne) {
  try {
    const route = PASSAGES.get(p.id);
    if (!route || horsJeu(p) || invisible(p) || p.a_bord_de || !['troupes', 'soutiens', 'engins', 'navires'].includes(familleDe[p.type])) return null;
    const fin = route.map((e) => e.secteur).lastIndexOf(p.secteur);
    if (fin < 1) return null;                         // elle n'a pas fini sur cette route, ou n'a rien traversé avant
    for (let i = fin - 1; i >= 0; i--) {
      const s = secteurs.get(route[i].secteur);
      if (!s?.centre) continue;
      const vu = observe(camp, { ...p, x: s.centre[0], y: s.centre[1], secteur: route[i].secteur, cache: false, engage: null, lieu: null, postes: null, sur_rempart: false }, filtre);
      if (!vu) continue;
      const vers = secteurs.get(route[i + 1]?.secteur)?.nom;
      const identifie = vu.niveau === 'contact' || (ancienne && ancienne.titre === p.nom);
      return {
        id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: identifie ? p.nom : nomType(p),
        estimation: [nomType(p), combien(camp, p, vu.niveau, vu.par), `vu en marche à travers ${s.nom || route[i].secteur}${vers ? ', allant vers ' + vers : ''}${route[i].minute != null ? ' (minute ' + route[i].minute + ')' : ''} ; on ne sait pas où il s'est arrêté`].filter(Boolean).join(' — '),
        source: vu.par.habitants ? 'dit par les habitants' : `vu passer par : ${vu.par.nom}`,
        age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'probable', vu_en_marche: true,
        x: s.centre[0], y: s.centre[1], secteur: route[i].secteur,
      };
    }
  } catch { /* une chronologie mal faite ne casse pas les vues */ }
  return null;
}

// LE SAVOIR D'AVANT LA BATAILLE VIEILLIT AUSSI. Où loge le roi, où est le trésor : on le savait en arrivant, personne ne
// l'a vu depuis. Le lieu reste dit (c'est le dernier connu), la certitude baisse : la personne a pu partir.
// ON VIEILLIT UNE FOIS PAR TOUR, PAS UNE FOIS PAR LANCEMENT. L'arbitre relance ce calcul plusieurs fois dans un même tour
// (après une retouche, pour vérifier) : chaque fichier de vue porte le tour de son dernier calcul (« tour ») ; s'il est
// déjà celui-ci, ses observations ont déjà pris leur heure et le pas vaut zéro.
let pasAge = dureeTour;
const pasPour = (fichier) => { pasAge = fichier && fichier.tour === tour ? 0 : dureeTour; };
const debutBataille = new Map();      // âge de l'observation la première fois qu'on la voit vieillir pendant ce calcul
function vieillirSavoir(o) {
  const age = (o.age_heures || 0) + pasAge;
  const v = { ...o, age_heures: age, age: texteAge(age) };
  if (o.vu_au_tour != null) return v;                              // vue ou apprise pendant la bataille : elle vieillit, sans plus
  const enBataille = Math.max(0, tour) * dureeTour;                 // le temps de bataille écoulé, à la mesure du tour
  const probable = Number(R.savoir_probable_heures) || 6, douteux = Number(R.savoir_douteux_heures) || 24;
  if (v.certitude === 'confirmé' && enBataille > probable) v.certitude = 'probable';
  if (v.certitude === 'probable' && enBataille > douteux) {
    v.certitude = 'douteux';
    if (!/sans nouvelles/.test(v.estimation || '')) v.estimation = `${String(o.estimation ?? '').split(' — ')[0]} — sans nouvelles depuis le début de la bataille`;
  }
  return v;
}
// CE QUE LE RÉSEAU A APPRIS : une personne sortie de la ville (resoudre.mjs fin-de-tour note sur le pion
// "sortie_connue_de": { <camp>: tour }). Le camp sait qu'elle est partie, pas où elle est.
function sortieSue(camp, p, ancienne) {
  const t0 = p.sortie_connue_de?.[camp];
  if (t0 == null) return null;
  const age = Math.max(0, tour - t0) * dureeTour;
  const v = { ...(ancienne || { id: 'obs-' + p.id, pion: p.id, pion_type: p.type, titre: p.nom }), estimation: `${p.nom} : a quitté la ville — su par le réseau au tour ${t0} ; on ne sait pas où`,
    source: 'le réseau', age: texteAge(age), age_heures: age, vu_au_tour: t0, certitude: 'confirmé', x: null, y: null, secteur: null };
  delete v.engage; delete v.postes;
  return v;
}

// LE DÉMENTI. Une observation ancienne plaçait l'ennemi quelque part ; ce tour, des yeux du camp voient cet endroit — ils y
// verraient cette troupe si elle y était encore — et elle n'y est plus (elle est à plus de 100 m de là). On ne sait pas où
// elle est allée, mais on sait qu'elle est partie : sans cela trois batailles gardaient six heures une place vide.
// Le « fantôme » est le pion lui-même reposé à l'ancien endroit : mêmes règles de vue (discrétion, nuit, bois, pluie).
function dementir(camp, p, o, filtre = null) {
  try {
    if (!o || o.x == null || o.y == null || o.vu_au_tour == null || o.vu_au_tour >= tour || o.mj || horsJeu(p) || invisible(p)) return null;
    // ON SE TIENT DESSUS (réglage du 9 décembre) : une troupe du camp est sur le point même et le camp ne voit pas ce pion.
    // L'observation tombe, que la troupe soit partie ou qu'elle se terre là sans être vue : c'est l'effet voulu de la cachette.
    const dessus = verite.pions.find((q) => q.camp === camp && !horsJeu(q) && !q.a_bord_de && !enVol(q) && !/déroute|rendu/.test(q.etat || '')
      && ['troupes', 'soutiens', 'engins'].includes(familleDe[q.type]) && (!filtre || filtre(q)) && Math.hypot(q.x - o.x, q.y - o.y) <= (R.fantome_pietine_m ?? 50));
    if (!dessus && p.x != null && Math.hypot(p.x - o.x, p.y - o.y) <= 100) return null;      // elle y est toujours : cachée, pas partie
    const temoin = dessus ? { par: dessus } : observe(camp, { ...p, x: o.x, y: o.y, secteur: o.secteur ?? p.secteur }, filtre);
    if (!temoin) return null;
    const lieu = secteurs.get(o.secteur)?.nom;
    return { ...vieillir(o), x: null, y: null, secteur: null, certitude: 'rumeur', dementi_au_tour: tour,
      estimation: `${String(o.estimation).split(' — ')[0]} : n'est plus là où on l'avait vu${lieu ? ` (${lieu})` : ''} — parti on ne sait où`,
      source: `${dessus ? 'lieu tenu, personne' : 'lieu revu vide'}${temoin.par?.nom ? ` par ${temoin.par.nom}` : ''} au tour ${tour}` };
  } catch { return null; }
}

// LE DÉMENTI PAR LES SIENS. La vue du souverain lui montre une de ses troupes posée À L'ENDROIT MÊME d'une observation
// plus ancienne que les nouvelles qu'il a de cette troupe. Il n'a pas besoin du rapport de sa bataille pour conclure :
// si l'ennemi y était encore, sa troupe ne serait pas debout dessus. Sans cela Otto a envoyé sa meilleure troupe
// « achever » des hommes partis depuis une heure, avec ses propres 400 hommes dessinés à sept mètres d'eux.
// On ne lit que ce que la vue montre : la place de la troupe amie telle que le souverain la connaît (rendre(q)), et le
// tour de ses nouvelles. La cible doit être réellement partie (à plus de 100 m), comme pour le démenti ordinaire.
const DEMENTI_DEBOUT_M = 60;
function dementirParLesSiens(camp, p, o, rendre) {
  try {
    if (!o || o.x == null || o.y == null || o.vu_au_tour == null || o.vu_au_tour >= tour || o.mj || horsJeu(p) || invisible(p)) return null;
    if (p.x != null && Math.hypot(p.x - o.x, p.y - o.y) <= 100) return null;
    for (const q of verite.pions) {
      if (q.camp !== camp || horsJeu(q) || q.a_bord_de || !(q.effectif > 0) || familleDe[q.type] === 'dragons' || familleDe[q.type] === 'reseaux') continue;
      const r = rendre(q);
      if (!r || r.x == null || r.y == null || Math.hypot(r.x - o.x, r.y - o.y) > DEMENTI_DEBOUT_M) continue;
      if ((r.nouvelles_du_tour ?? tour) <= o.vu_au_tour) continue;      // ses nouvelles ne sont pas plus fraîches que l'observation
      const lieu = secteurs.get(o.secteur)?.nom;
      return { ...vieillir(o), x: null, y: null, secteur: null, certitude: 'rumeur', dementi_au_tour: tour,
        estimation: `${String(o.estimation).split(' — ')[0]} : n'est plus là où on l'avait vu${lieu ? ` (${lieu})` : ''} — parti on ne sait où`,
        source: `${r.nom || q.nom} tient la place au tour ${r.nouvelles_du_tour ?? tour} : l'ennemi n'y est plus` };
    }
  } catch { /* dans le doute : le souvenir reste */ }
  return null;
}

function vieillir(o) {
  const age = (o.age_heures || 0) + pasAge;
  const v = { ...o, age_heures: age, age: texteAge(age) };
  delete v.engage;      // on ne sait plus si une troupe perdue de vue se bat encore
  delete v.postes;      // le détail au château ne vaut qu'à l'instant où on le voit
  if (o.vu_au_tour == null) return v;            // savoir d'avant la bataille : il vieillit, sans plus
  if (v.certitude === 'confirmé') v.certitude = 'probable';
  const sansNouvelle = o.vu_au_tour == null ? null : age;
  if (v.x != null && sansNouvelle != null && sansNouvelle > R.oubli_position_heures) {
    Object.assign(v, { x: null, y: null, secteur: null, certitude: 'rumeur', estimation: `${String(o.estimation).split(' — ')[0]} : perdu de vue` });
  } else if (v.x != null && v.certitude === 'probable' && age > R.oubli_position_heures / 2) v.certitude = 'douteux';
  return v;
}

// NON REVU DEPUIS LA NUIT. De nuit on voit à 150 m au lieu de 500 : une troupe vue le soir sortait de la vue sans avoir bougé,
// et au bout de six heures la vue disait « perdu de vue » — un port vide, un rempart évacué. Un chef sait qu'il fait noir.
// Si L'ENDROIT de l'observation serait vu DE JOUR par les mêmes yeux, et ne l'est pas parce qu'il fait nuit, l'observation
// reste à sa place et le dit. On repose le fantôme à l'ANCIEN endroit, jamais là où le pion est vraiment : la mention ne dit
// donc rien de son mouvement, seulement que la nuit cache cet endroit. « Parti » reste le mot du démenti.
const MENTION_NUIT = ' — non revu depuis la nuit';
function nonRevuDeNuit(camp, p, o, filtre, v) {
  const sans = (x) => { if (!x?.non_revu_nuit) return x; const { non_revu_nuit: _n, ...r } = x; if (typeof r.estimation === 'string' && r.estimation.includes(MENTION_NUIT)) r.estimation = r.estimation.split(MENTION_NUIT)[0]; return r; };
  try {
    if (!v || v.dementi_au_tour === tour) return sans(v);
    if (!NUIT || !o || o.x == null || o.y == null || o.vu_au_tour == null || o.mj || horsJeu(p) || invisible(p)) return sans(v);
    if (familleDe[p.type] === 'dragons') return sans(v);      // un dragon ne reste pas où on l'a vu : pas de place gardée pour lui
    let temoin = null;
    FORCE_JOUR = true;
    // les yeux du chef d'abord ; à défaut ceux de tout son camp : ce qu'il sait d'un endroit lui vient aussi de ses batailles
    const fantome = { ...p, x: o.x, y: o.y, secteur: o.secteur ?? p.secteur, cache: false, engage: null };
    try { temoin = observe(camp, fantome, filtre) || (filtre ? observe(camp, fantome, null) : null); } finally { FORCE_JOUR = false; }
    if (!temoin) return sans(v);
    const base = String(o.estimation).split(' — ')[0];
    return { ...v, x: o.x, y: o.y, secteur: o.secteur ?? null, certitude: v.certitude === 'rumeur' ? 'douteux' : v.certitude, non_revu_nuit: true,
      estimation: base + MENTION_NUIT + " : il fait noir, on ne voit plus cet endroit ; rien ne dit qu'il en soit parti" };
  } catch { FORCE_JOUR = false; return v; }
}


// À COURT DE TRAITS : une ligne par troupe du camp à 3 tours de traits ou moins, avec le train le plus proche et ce qu'il
// faut pour se ravitailler (livret, chapitre 14 ter : un tour au calme à 250 m d'un train de son camp). Ses propres
// troupes et ses propres trains : rien n'en fuit pour le brouillard.
const TRAITS_BAS = 3, RAYON_TRAIN = 250;
function alertesTraits(camp, ids = null) {
  const trains = verite.pions.filter((t) => t.camp === camp && t.type === 'train' && t.effectif > 0 && Number.isFinite(t.x) && !horsJeu(t) && !/d[ée]route|rendu|pris|br[uû]l/i.test(t.etat || '') && !t.pris);
  const out = [];
  for (const p of verite.pions) {
    if (p.camp !== camp || p.fleches === undefined || p.fleches > TRAITS_BAS || !(p.effectif > 0) || horsJeu(p) || (ids && !ids.includes(p.id))) continue;
    const d = (t) => Number.isFinite(p.x) ? Math.round(Math.hypot(t.x - p.x, t.y - p.y)) : null;
    const t = trains.map((x) => [x, d(x)]).filter(([, m]) => m !== null).sort((a, b) => a[1] - b[1])[0];
    const reste = p.fleches <= 0 ? 'PLUS DE TRAITS : elle ne tire plus' : `${p.fleches} tour${p.fleches > 1 ? 's' : ''} de traits`;
    const train = !t ? 'aucun train de ton camp : pas de ravitaillement possible'
      : t[1] <= RAYON_TRAIN ? `le ${t[0].nom} est à ${t[1]} m : un tour au calme (ni tir, ni combat, ni marche, aucun ennemi dans son quartier) lui rend ses douze tours`
      : `train le plus proche : ${t[0].nom}, à ${t[1]} m — il faut ${RAYON_TRAIN} m au plus, et un tour au calme`;
    out.push(`${p.nom} [${p.id}] : ${reste} ; ${train}.`);
  }
  return out.length ? { _: `Troupes à ${TRAITS_BAS} tours de traits ou moins. Chaque heure de tir en coûte un ; tirer empêche de se ravitailler.`, lignes: out } : null;
}
const force1 = (p) => ({
  ...Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('_') && !['depart', 'connu_des_noirs', 'connu_des_verts', 'camp', 'cache', 'reconnait', 'pour_les_siens', 'en_marche', 'marche_au_tour', 'suite_a_faire'].includes(k))),
  ...(p.pour_les_siens && typeof p.pour_les_siens === 'object' ? p.pour_les_siens : {}),       // ce que son camp croit de lui
  ...tourneeVue(p),
});
// TOURNÉE (outils/encerclement.mjs) : une troupe dont toutes les issues sont tenues le sait — ses éclaireurs butent partout
function tourneeVue(p) {
  try {
    if (p.pour_les_siens) return {};
    const T = etatDeTournee({ verite, carte, types, p });
    if (!T.tournee) return {};
    const noms = T.tenues.map((id) => secteurs.get(id)?.nom || id).join(', ');
    return { tournee: `TOURNÉE : l'ennemi tient toutes ses issues (${noms}). Attaquée, elle se bat à −2 et peut se rendre ; pour partir, elle doit percer (2d6, ${PERCEE.seuil} ou plus, −${PERCEE.perte_pct} %), sinon elle reste encerclée. Un secours qui chasse l'ennemi d'un quartier voisin la dégage.` };
  } catch { return {}; }
}

// Les messagers d'un camp, tels qu'il les connaît : en route, arrivé, ou sans nouvelles — jamais pris ni tué.
function messagersDe(camp, anciens) {
  const avant = new Map((anciens || []).map((m) => [m.id, m]));
  const liste = [];
  for (const m of verite.messagers || []) {
    if (m.camp !== camp) continue;
    const a = avant.get(m.id);
    const prevu = m.arrive_au_tour ?? m.parti_au_tour ?? tour;
    // un messager laissé « en route » dans la vérité est arrivé à son heure : l'arbitre ne note que ce qui tourne mal
    const arrive = m.sort === 'arrivé' || ((m.sort || 'en route') === 'en route' && prevu <= tour);
    if (arrive && prevu < tour) continue;                                   // arrivé depuis un tour : on l'ôte
    const retard = tour - prevu;
    if (!arrive && retard > R.messager_oublie_tours) continue;              // sans nouvelles depuis trop longtemps
    const etat = arrive ? 'arrivé' : retard > 0 ? 'sans nouvelles' : 'en route';
    const perdu = !arrive && !['en route', 'retardé'].includes(m.sort || 'en route');
    let x = perdu && a ? a.x : m.x ?? a?.x ?? null, y = perdu && a ? a.y : m.y ?? a?.y ?? null;
    // La position vient de l'horloge du monde et du temps de chevauchée inscrit au départ.
    // Aucune interpolation côté navigateur : les vues de tous les camps lisent la même unité au même endroit.
    const route = m.trajet || a?.trajet, depart = m.depart_horloge;
    if (!perdu && arrive && Array.isArray(route) && route.length > 1) { x = route.at(-1)[0]; y = route.at(-1)[1]; }
    if (!perdu && etat === 'en route' && Number(m.minutes) > 0 && depart && Array.isArray(route) && route.length > 1 && verite.horloge) {
      const debut = Number(depart.jour || 0) * 1440 + Number(depart.heure || 0) * 60 + Number(depart.minute || 0);
      const maintenant = Number(verite.horloge.jour || 0) * 1440 + Number(verite.horloge.heure || 0) * 60 + Number(verite.horloge.minute || 0);
      const f = Math.max(0, Math.min(1, (maintenant - debut) / Number(m.minutes)));
      const longueurs = route.slice(1).map((q, i) => Math.hypot(q[0] - route[i][0], q[1] - route[i][1]));
      let reste = f * longueurs.reduce((n, v) => n + v, 0), i = 0;
      for (; i < longueurs.length - 1 && reste > longueurs[i]; i++) reste -= longueurs[i];
      const t = longueurs[i] ? Math.min(1, reste / longueurs[i]) : 0;
      x = route[i][0] + (route[i + 1][0] - route[i][0]) * t; y = route[i][1] + (route[i + 1][1] - route[i][1]) * t;
    }
    liste.push({
      id: m.id, porteur: m.porteur || 'cavalier', nom: m.nom || 'Messager', vers: m.vers, ordre: m.ordre,
      x, y, progression: !perdu && etat === 'en route' && Number(m.minutes) > 0 && depart && verite.horloge ? Math.max(0, Math.min(100, Math.round(((Number(verite.horloge.jour || 0) * 1440 + Number(verite.horloge.heure || 0) * 60 + Number(verite.horloge.minute || 0)) - (Number(depart.jour || 0) * 1440 + Number(depart.heure || 0) * 60 + Number(depart.minute || 0))) / Number(m.minutes) * 100))) : null,
      depart: a?.depart || m.depart || `au tour ${m.parti_au_tour ?? '?'}`,
      arrivee_prevue: etat === 'arrivé' ? 'arrivé' : etat === 'sans nouvelles' ? `attendu depuis ${retard} tour${retard > 1 ? 's' : ''}` : (m.arrivee_prevue || `au tour ${prevu}`),
      etat, ...(route ? { trajet: route } : {}),
    });
  }
  return liste;
}
// La place d'un chef qui est un pion « personne » de son camp (Otto) : elle suit le pion. Les autres restent à l'arbitre.
function chefsDe(camp, anciens) {
  const chefs = { ...(anciens || {}) };
  for (const [siege, s] of Object.entries(partie.sieges || {})) {
    if (s.camp !== camp || chefs[siege]?.mj) continue;
    const nom = new RegExp('(^|[^a-zà-ÿ])' + siege + '([^a-zà-ÿ]|$)', 'i');
    const p = verite.pions.find((x) => x.camp === camp && x.type === 'personne' && nom.test(x.nom || ''));
    if (p && p.x != null && !horsJeu(p)) chefs[siege] = { x: p.x, y: p.y, lieu: p.lieu || secteurs.get(p.secteur)?.nom || p.secteur };
  }
  return chefs;
}
const retoucheDe = (camp, id) => vision.retouches.find((r) => r.camp === camp && r.pion === id && (r.jusqu_au_tour == null || tour <= r.jusqu_au_tour));

// LE PLAN DU CHÂTEAU POUR CEUX QUI Y COMMANDENT (outils/lieux-chateau.mjs) : les lieux que SON CAMP connaît (connu_de),
// pour qu'un ordre en nomme un ; jamais un autre. Dans la vue du camp toujours ; dans celle d'une bataille, si l'une de
// ses troupes est dans une enceinte close, y marche, ou se tient dans un quartier qui la touche.
const PLAN_CH = (() => { try { return lirePlan(RACINE); } catch { return null; } })();
const ENC = Array.isArray(R.enceintes_closes) ? R.enceintes_closes : [];
const AUTOUR_ENC = new Set([...ENC, ...(carte.liens || []).flatMap((l) => (ENC.includes(l.de) ? [l.vers] : ENC.includes(l.vers) ? [l.de] : []))]);
// L'ÉTAT D'UN LIEU DU CHÂTEAU (porte enfoncée, passage muré, mur battu ou en brèche) : su de qui y est posté ou se tient
// à CHATEAU_A_VUE_M du lieu ; les autres gardent ce qu'ils en savaient, daté (`etat_vu_au_tour`). Un lieu sans rien de
// particulier ne porte pas d'`etat`.
const CHATEAU_A_VUE_M = 150;
const motLieu = (L) => {
  const e = String(L.etat || '');
  if (/enfonc/.test(e)) return 'enfoncé : on passe';
  if (/mur[ée]e?/.test(e)) return 'muré : on ne passe pas';
  if (/ouvert/.test(e)) return 'ouvert : on passe';
  if (L.breche) return 'en brèche : on passe';
  if (L.sapee) return 'sapé : il peut céder';
  if (Number(L.points_battus) > 0) return 'battu, entamé';
  return e || null;
};
function chateauPour(camp, pions = null, filtre = null, avant = null) {
  try {
    if (!PLAN_CH || !ENC.length) return null;
    if (pions && !pions.some((p) => p && (AUTOUR_ENC.has(p.secteur) || ENC.includes(p.en_marche?.vers)))) return null;
    const lieux = lieuxConnus(PLAN_CH, camp, { points: true });
    const su = new Map((Array.isArray(avant) ? avant : []).filter((x) => x.etat).map((x) => [x.id, x]));
    const yeux = verite.pions.filter((o) => o.camp === camp && !horsJeu(o) && !o.a_bord_de && (!filtre || filtre(o)) && AUTOUR_ENC.has(o.secteur));
    for (const l of lieux) {
      const L = PLAN_CH.lieux.find((x) => x.id === l.id);
      const vu = yeux.some((o) => (Array.isArray(o.postes) && o.postes.some((q) => q.lieu === l.id)) || (Number.isFinite(l.x) && Math.hypot(o.x - l.x, o.y - l.y) <= CHATEAU_A_VUE_M));
      if (vu) { const m = L ? motLieu(L) : null; if (m) { l.etat = m; l.etat_vu_au_tour = tour; } }
      else if (su.has(l.id)) { l.etat = su.get(l.id).etat; l.etat_vu_au_tour = su.get(l.id).etat_vu_au_tour ?? null; }
    }
    return lieux.length ? {
      _: "Les lieux du Donjon Rouge que ton camp connaît. Au château, un ordre nomme l'un d'eux : dans `lieu`, mets son `x` et son `y` (ceux d'ici) et son `id` dans `chateau`. Un lieu qui n'est pas dans cette liste, ton camp ne le connaît pas. Un lieu qui porte `etat` (enfoncé, muré, en brèche, battu) a été vu ainsi au tour `etat_vu_au_tour` par une de tes troupes postée là ou à 150 m.",
      lieux,
    } : null;
  } catch { return null; }
}

// ------------------------------------------------------------------ le commandement par cavaliers (livret, ch. 13 bis)
// Le souverain ne voit en direct que ce qui est à portée de sa personne, de ses troupes hors bataille et d'un dragon
// envoyé en reconnaissance. Le reste — l'état de ses batailles, et ce qu'elles voient de l'ennemi — lui vient des
// rapports de ses commandants, portés à cheval. Chaque commandant a sa propre vue (etat/batailles/), celle de sa bataille.
// L'ÉTAT DES PORTES. Aucune vue ne le portait : un capitaine posté sur une porte tombée continuait de tirer sur des
// sapeurs qui avaient fini. Une porte se voit de ses deux quartiers (dedans, dehors) et à 300 m : qui y a un œil sait si
// elle tient, si elle est entamée, murée, enfoncée ou ouverte en brèche. Les autres gardent ce qu'ils en savaient, daté.
// Des mots, pas des points : le moteur seul compte les points.
const PORTE_A_VUE_M = 300;
const motPorte = (P) => {
  if (P.points <= 0 || P.etat === 'enfoncee') return { etat: P.breche ? 'brèche' : 'enfoncée', on_passe: true, dit: `${P.breche ? 'la sape y a ouvert une brèche' : 'elle est enfoncée'} : on passe${P.tombee_au_tour != null ? ` (tombée au tour ${P.tombee_au_tour})` : ''}` };
  if (P.etat === 'ouverte') return { etat: 'ouverte', on_passe: true, dit: 'elle est ouverte : on passe' };
  const usure = P.points >= 10 ? 'intacte' : P.points <= 3 ? 'près de céder' : 'entamée';
  return { etat: 'fermée', on_passe: false, dit: `fermée${P.muree ? ', murée' : ''}, ${usure}${P.sape ? ' ; on sape à son pied' : ''}` };
};
function portesVues(camp, filtre, anciennes) {
  const avant = new Map((Array.isArray(anciennes) ? anciennes : []).map((x) => [x.porte, x])), out = [];
  for (const [nom, P] of Object.entries(verite.portes || {})) {
    const K = (carte.portes || []).find((x) => x.nom === nom);
    const oeil = verite.pions.find((o) => o.camp === camp && !horsJeu(o) && !o.a_bord_de && (!filtre || filtre(o)) && ([P.dedans, P.dehors].includes(o.secteur) || (K && Number.isFinite(K.x) && dist(o, K) <= PORTE_A_VUE_M)));
    if (oeil) out.push({ porte: nom, quartier: secteurs.get(P.dedans)?.nom || P.dedans, ...motPorte(P), vu_au_tour: tour, source: `vu par : ${oeil.nom}`, age: texteAge(0) });
    else if (avant.has(nom)) { const a = avant.get(nom); out.push({ ...a, age: texteAge(Math.max(0, tour - (a.vu_au_tour ?? tour)) * dureeTour) }); }
  }
  return out;
}
const BATS = lireOuNul('etat/batailles.json'), RC = reglagesCav(echelle);
// la durée du tour en minutes, comptée comme outils/preparer.mjs (l'arbitre peut l'avoir allongée)
const MIN_TOUR = phase === 'assaut' ? 60 * (Number(partie.echelles.ville.duree_tour_heures) || (tour >= (echelle.phases?.assaut?.duree_des_le_tour || 1) ? Number(echelle.phases?.assaut?.duree_tour_heures) || 1 : 1)) : 720;
let veriteTouchee = false;
const bilanRapports = {};
function commandement(camp) {
  if (!cavActif(echelle, camp, BATS)) return null;
  // À plusieurs souverains (deux attaquants humains), la vue du camp est commune : elle réunit ce que chacun voit de sa
  // personne et ce que ses propres commandants lui rapportent. Chaque bataille rend compte à SON souverain (son « siege »
  // dans etat/batailles.json) ; « moi » est le premier souverain encore en jeu, qui sert de repli.
  const souv = souverainsDe(partie, echelle, camp);
  const mois = souv.map((sg) => [sg, pionDuChef(verite, sg)]).filter(([, p]) => p && !horsJeu(p));
  const siege = mois[0]?.[0] || souverainDe(partie, echelle, camp), moi = mois[0]?.[1] || null;
  if (!moi || horsJeu(moi)) return null;
  const moiParSiege = new Map(mois), tousMoi = mois.map(([, p]) => p), siegeDeBat = new Map((BATS?.[camp] || []).map((b) => [b.id, b.siege]));
  const siegeDe = (b) => (moiParSiege.has(siegeDeBat.get(b.id)) ? siegeDeBat.get(b.id) : siege);
  const moiDe = (b) => moiParSiege.get(siegeDe(b)) || moi;
  const bs = bataillesDe(verite, BATS, partie, echelle, camp), parId = new Map(verite.pions.map((p) => [p.id, p]));
  const batDe = new Map();
  for (const b of bs) for (const id of b.membres) batDe.set(id, b);
  // L'ŒIL DIRECT : la personne du souverain, ce qui se tient dans son quartier ou à portée de sa voix, et un dragon hors
  // bataille envoyé en reconnaissance. Une troupe hors bataille ailleurs, une personne, un réseau NE SONT PLUS des yeux
  // directs : ce qu'ils voient part avec un messager (plus bas, « guet »), qui met le temps du trajet et peut être pris.
  const direct = (o) => tousMoi.some((m) => o.id === m.id || o.secteur === m.secteur || (!batDe.has(o.id) && aPorteeDeVoix(m, o, porteeDeVoix(echelle))))
    || (!batDe.has(o.id) && familleDe[o.type] === 'dragons' && /reconn/i.test(`${o.posture || ''} ${o.lieu || ''}`));
  const yeux = verite.pions.filter((o) => o.camp === camp && !horsJeu(o) && direct(o) && familleDe[o.type] !== 'personnes');
  const vuDirect = (p) => tousMoi.some((m) => p.id === m.id) || yeux.some((o) => o.secteur === p.secteur || dist(o, p) <= (enVol(o) ? porteesPour(p).vol : porteesPour(p).a_vue));
  const s = stockCav(verite, camp, RC), rap = ((verite.rapports ||= { _: "ARBITRE SEUL. Le dernier rapport de chaque bataille parvenu à son souverain (outils/vues.mjs) : l'état de ses troupes et ce qu'elles voyaient, au tour dit." })[camp] ||= {});
  const cliche = (b) => ({
    tour, bataille: b.id, nom: b.nom, chef: b.chef.nom,
    forces: Object.fromEntries(b.membres.map((id) => [id, force1(parId.get(id))])),
    observations: Object.fromEntries(verite.pions.filter((p) => p.camp && p.camp !== camp && !jamaisCalcule(p)).map((p) => [p.id, observe(camp, p, (o) => b.membres.includes(o.id))]).map(([id, vu]) => [id, vu ? observation(camp, parId.get(id), vu, null) : vuEnMarche(camp, parId.get(id), (o) => b.membres.includes(o.id), null)]).filter(([, o]) => o)),
    portes: portesVues(camp, (o) => b.membres.includes(o.id), null),      // les portes que la bataille a sous les yeux
    // (ci-dessous : ce que la bataille a vu passer pendant le tour entre aussi dans son rapport)
  });
  const livrer = (r) => { if (!rap[r.bataille] || rap[r.bataille].tour <= r.tour) rap[r.bataille] = r; };
  const releveDe = (r) => releveRapport(r, (id) => secteurs.get(id)?.nom || id);
  if (s.rapports_au_tour !== tour) {
    s.rapports_au_tour = tour; veriteTouchee = true;
    for (const b of bs) {
      const chef = parId.get(b.chef.pion);
      const mB = moiDe(b);
      if (chef.secteur === mB.secteur) { livrer(cliche(b)); continue; }                        // le commandant est auprès du souverain
      if (!rap[b.id]) livrer(cliche(b));                                                       // ouverture : le souverain connaît l'état de départ, et le cavalier part quand même, avec ce que le commandant écrit ce tour
      if (!cavalierDeBataille(verite, camp, b.id, tour, RC)) continue;                         // son cavalier n'est pas rentré
      const ch = chevauchee(carte, verite, camp, chef.secteur, pied(carte, mB), RC, { depuis: chef, jusqua: mB });      // d'un navire : en barque jusqu'à la rive amie, puis à cheval
      if (!ch) continue;                                                                       // aucun chemin : la bataille est coupée du souverain
      const delai = Math.round(ch.minutes / MIN_TOUR);
      s.courses.push({ id: `rap-${camp[0]}-${tour}-${++s.n}`, sens: 'rapport', camp, bataille: b.id, part: tour, arrive: tour + delai, retour: tour + Math.max(1, Math.round((2 * ch.minutes) / MIN_TOUR)), minutes: ch.minutes, de: chef.secteur, vers: mB.secteur, siege: siegeDe(b), par: ch.par, prevu: { arrive: tour + delai }, ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}), ...(() => { const c = cliche(b); return { charge: c, releve: releveDe(c) }; })() });
    }
    if (s.courses.length > 200) s.courses = s.courses.filter((c) => c.retour >= tour - 6 || (c.perdu && c.part >= tour - 6));
  }
  // L'HEURE, PAS LE TOUR. Le trajet d'un cavalier était converti en tours au départ, avec la durée du tour où il partait :
  // parti à la fin d'un tour d'une heure pour une chevauchée de deux heures, il était attendu « dans deux tours » — douze
  // heures plus tard si ces deux tours étaient des accalmies de six heures ; parti à la fin d'un tour de six heures, il
  // arrivait dans l'instant, même après trois heures de route. On garde les champs en tours (tout le reste s'en sert),
  // mais on les RECALE à chaque calcul sur l'horloge : s.fin_des_tours[T] est l'heure absolue de la fin du tour T, le
  // cavalier est parti à la fin du tour « part », il arrive quand ses minutes sont écoulées (à la demi-heure près, comme
  // l'arrondi d'avant), et il est rentré au double.
  const recalerSurLHorloge = () => {
    if (!verite.horloge || !Number.isFinite(Number(verite.horloge.heure))) return;
    const fins = (s.fin_des_tours ||= {}), maintenant = (Number(verite.horloge.jour) || 0) * 24 + Number(verite.horloge.heure);
    if (fins[tour] !== maintenant) { fins[tour] = maintenant; veriteTouchee = true; }
    for (const k of Object.keys(fins)) if (Number(k) < tour - 40) delete fins[k];
    for (const c of s.courses) {
      if ((c.sens !== 'rapport' && c.sens !== 'guet') || c.perdu || !Number.isFinite(c.minutes) || !Number.isFinite(fins[c.part])) continue;
      // UN CAVALIER TOUTES LES DEUX HEURES dans un tour long : le premier part à la deuxième heure. Le dernier rapport du tour a
      // donc eu jusqu'à (durée − 2) heures de route avant la fin. Un tour long est une accalmie : ce qu'il porte vaut l'état de la fin.
      const duree = Number.isFinite(fins[c.part - 1]) ? fins[c.part] - fins[c.part - 1] : (c.part === tour ? MIN_TOUR / 60 : 1), avance = Math.max(0, duree - 2);
      const ecoule = maintenant - fins[c.part] + avance, aller = c.minutes / 60;
      if (!c.livre) {
        const arrive = ecoule >= aller - 0.5 ? Math.min(c.arrive, tour) : Math.max(c.arrive, tour + 1);
        if (arrive !== c.arrive) { if (c.prevu && c.prevu.arrive === c.arrive) c.prevu.arrive = arrive; c.arrive = arrive; c.recale = true; veriteTouchee = true; }
      }
      if (c.retour > tour || ecoule < 2 * aller - 0.5) {
        const retour = ecoule >= 2 * aller - 0.5 ? Math.max(c.part + 1, Math.min(c.retour, tour)) : Math.max(c.retour, tour + 1);
        if (retour !== c.retour) { c.retour = Math.max(retour, c.arrive); c.recale = true; veriteTouchee = true; }
      }
    }
  };
  recalerSurLHorloge();
  // en reconnaissance, le souverain ne reçoit personne : ni l'état chiffré ni les paroles ; tout l'attend au quartier général
  const enReco = RC.voler_ou_commander !== false && /reconn/i.test(`${moi.posture || ''}`);      // règle « voler ou commander », éteinte par commandants.voler_ou_commander: false
  if (!enReco) for (const c of s.courses) if (c.sens === 'rapport' && !c.perdu && !c.livre && c.arrive <= tour) { livrer(c.charge); c.livre = true; delete c.charge; veriteTouchee = true; }
  // LES YEUX HORS BATAILLE (troupes détachées, personnes, réseau). Chacun a son propre messager, comme une bataille a son
  // cavalier : s'il voit l'ennemi et que son messager est là, il l'envoie au souverain avec ce qu'il voit à cet instant.
  // Le messager met le temps de la chevauchée (arrondi au tour, comme un rapport de bataille), il peut être pris en route
  // (passageDuCavalier), et le suivant ne part qu'à son retour ; perdu, il est remplacé au bout de trois tours. Sans
  // chemin (une porte fermée, un mur), rien ne part — sauf pour un RÉSEAU, dont le passeur trouve toujours une issue mais
  // met un tour entier : un réseau ne renseigne jamais dans l'heure. Ces messagers ne prennent pas sur les cavaliers du souverain.
  const guets = ((verite.guets ||= { _: "ARBITRE SEUL. Ce que les yeux hors bataille de chaque camp (troupes détachées, personnes, réseau) ont fait porter à leur souverain, par messager : le dernier arrivé de chacun (outils/vues.mjs)." })[camp] ||= {});
  if (s.guets_au_tour !== tour) {
    s.guets_au_tour = tour; veriteTouchee = true;
    for (const o of verite.pions) {
      if (o.camp !== camp || horsJeu(o) || o.a_bord_de || batDe.has(o.id) || direct(o) || familleDe[o.type] === 'dragons') continue;
      if (s.courses.some((c) => c.sens === 'guet' && c.source === o.id && (c.perdu ? c.part + 3 > tour : c.retour > tour))) continue;      // son messager n'est pas rentré
      const obs = Object.fromEntries(verite.pions.filter((p) => p.camp && p.camp !== camp && !jamaisCalcule(p)).map((p) => [p.id, observe(camp, p, (x) => x.id === o.id)]).filter(([, vu]) => vu).map(([id, vu]) => [id, observation(camp, parId.get(id), vu, null)]));
      if (!Object.keys(obs).length) continue;                                                    // rien à dire : personne ne part
      const reseau = familleDe[o.type] === 'reseaux';
      let ch = null;
      try { ch = chevauchee(carte, verite, camp, o.secteur, pied(carte, moi), RC, { depuis: o }); } catch { ch = null; }
      if (!ch && !reseau) continue;                                                              // coupé du souverain : il ne sait rien de ce côté
      const minutes = ch ? ch.minutes : MIN_TOUR, delai = Math.max(reseau ? 1 : 0, Math.round(minutes / MIN_TOUR));
      const course = { id: `guet-${camp[0]}-${tour}-${++s.n}`, sens: 'guet', remis: tour, camp, source: o.id, part: tour, arrive: tour + delai, retour: tour + Math.max(1, delai, Math.round((2 * minutes) / MIN_TOUR)), minutes, de: o.secteur, vers: moi.secteur, par: ch?.par || [], siege,
        charge: { tour, par: reseau ? 'votre réseau' : `un messager de ${o.nom}`, observations: obs } };
      if (ch) { const pas = passageDuCavalier(verite, { carte, racine: RACINE }, camp, course, { x: o.x, y: o.y }, { x: moi.x, y: moi.y }, !!ch.barque_min); if (pas) { course.passage = pas; if (!pas.passe) course.perdu = true; } }
      s.courses.push(course);
    }
  }
  recalerSurLHorloge();      // les messagers de guet partis à l'instant
  if (!enReco) for (const c of s.courses) if (c.sens === 'guet' && !c.perdu && !c.livre && c.arrive <= tour) { if (!guets[c.source] || guets[c.source].tour <= c.charge.tour) guets[c.source] = c.charge; c.livre = true; delete c.charge; veriteTouchee = true; }
  // ce que disent les cavaliers (outils/rapports.mjs) : d'abord ce que chaque commandant a confié au début de ce tour
  // (etat/batailles/dit-<camp>-<bataille>.json), puis la remise de ce qui est dû à la fin de ce tour
  const lieuDe = (id) => { const k = secteurs.get(id); return { secteur: id || null, nom: k?.nom || id || null, x: k?.centre?.[0] ?? null, y: k?.centre?.[1] ?? null }; };
  const ctxRapports = { nomBataille: (id) => bs.find((b) => b.id === id)?.nom || id, chefDe: (id) => bs.find((b) => b.id === id)?.chef.nom || null, lieu: lieuDe,
    souverain: { ...lieuDe(moi.secteur), x: moi.x ?? lieuDe(moi.secteur).x, y: moi.y ?? lieuDe(moi.secteur).y }, heure: (h) => momentDe(h), absent: enReco, releve: (c) => c.releve || null };
  const nRap = { confies: 0, sans_cavalier: 0, remis: 0 };
  for (const b of bs) {
    const dit = lireOuNul(`etat/batailles/dit-${camp}-${b.id}.json`);
    if (!dit || dit.tour !== tour) continue;
    const aupres = aPorteeDeVoix(moiDe(b), parId.get(b.chef.pion), porteeDeVoix(echelle));
    const fait = confierRapport(s, b, tour, dit, { aupres });
    const voix = !fait.rapport && aupres ? deViveVoix(s, b, tour, dit, ctxRapports) : null;
    if (fait.rapport || fait.reponses.length || fait.attend || voix) { nRap.confies++; veriteTouchee = true; }
    else if (!(s.bulles || []).some((x) => x.bataille === b.id && x.remis_au_tour === tour)) nRap.sans_cavalier++;      // écrit, mais aucun cavalier pour le porter
  }
  { const neuves = remettreRapports(s, tour, ctxRapports); nRap.remis = (s.bulles || []).filter((x) => x.remis_au_tour === tour).length; if (neuves.length) veriteTouchee = true;
    // un cavalier du souverain qui a rendu compte n'est plus « en route » sur la carte de son camp
    for (const x of neuves) if (x.genre === 'retour' && !x.trouve && Array.isArray(verite.messagers)) verite.messagers = verite.messagers.filter((m) => m.id !== x.course); }
  bilanRapports[camp] = nRap;
  // tout ce que les cavaliers ont dit à ce camp depuis le début : la table en fait son fil (outils/rapports-serveur.mjs)
  { const rel = `etat/batailles/bulles-${camp}.json`, tout = new Map((lireOuNul(rel)?.bulles || []).map((x) => [x.id, x]));
    for (const x of s.bulles || []) tout.set(x.id, x);
    if (tout.size) ecrire(rel, { _: `Ce que les cavaliers ont dit au souverain des ${camp}, dans l'ordre (outils/rapports.mjs). Écrit par outils/vues.mjs.`, bulles: [...tout.values()].sort((a, b) => a.remis_au_tour - b.remis_au_tour) }); }
  // la vue de chaque commandant : ses troupes telles qu'elles sont, ce qu'elles voient, les ordres qu'il a reçus
  for (const b of bs) {
    const rel = `etat/batailles/vue-${camp}-${b.id}.json`, vueB = lireOuNul(rel), avant = new Map((vueB?.observations || []).map((o) => [o.pion ?? o.id, o]));
    pasPour(vueB);
    const membre = (o) => b.membres.includes(o.id), obs = [];
    const navires = new Set(b.membres.filter((id) => familleDe[parId.get(id)?.type] === 'navires'));
    const passagers = new Map([...navires].map((id) => [id, []]));
    const quaiDemandeRecu = (p) => {
      const m = p.en_marche;
      if (m?.verbe !== 'debarquer' || !m.vers) return null;
      const recu = Number.isFinite(m.depuis) ? m.depuis : tour;
      const age = Math.max(0, tour - recu) * dureeTour;
      return {
        secteur: m.vers, lieu: m.lieu || secteurs.get(m.vers)?.nom || m.vers,
        recu_au_tour: recu, age: texteAge(age), age_heures: age,
      };
    };
    for (const p of verite.pions) {
      if (p.camp !== camp || horsJeu(p) || !navires.has(p.a_bord_de)) continue;
      const rattachement = batDe.get(p.id);
      passagers.get(p.a_bord_de).push({
        id: p.id, nom: p.nom, type: p.type, effectif: p.effectif ?? null,
        bataille: rattachement ? { id: rattachement.id, nom: rattachement.nom } : null,
        dernier_quai_demande: quaiDemandeRecu(p),
      });
    }
    for (const p of verite.pions) {
      if (!p.camp || p.camp === camp || jamaisCalcule(p)) continue;
      const vu = observe(camp, p, membre), a = avant.get(p.id);
      const ouie = !vu ? entendu(camp, p, membre) : null;      // pas vu, mais entendu par cette bataille : on sait vers où
      if (vu) obs.push(observation(camp, p, vu, a)); else if (ouie) obs.push(observationEntendue(p, ouie, a)); else if (a) obs.push(nonRevuDeNuit(camp, p, a, membre, dementir(camp, p, a, membre) || vieillir(a)));
      if (!vu && !ouie) { const marche = vuEnMarche(camp, p, membre, a); if (marche) { if (a) obs.pop(); obs.push(marche); } }      // vue passer par cette bataille
    }
    // OUVRAGES AMIS : un commandant ne connaît que ceux construits par ses membres dans un secteur
    // qu'une de ses troupes occupe encore. Une fois le secteur quitté, le dernier constat reste daté.
    const ouvragesAmis = { ...(vueB?.ouvrages_amis || {}) };
    for (const [id, bar] of Object.entries(verite.barricades || {})) {
      const constructrice = bar?.par && b.membres.includes(bar.par);
      const occupants = b.membres.map((m) => parId.get(m)).filter((p) => p && !horsJeu(p) && p.secteur === bar?.secteur);
      if (!constructrice || bar.camp !== camp || !occupants.length) continue;
      ouvragesAmis[id] = {
        id, secteur: bar.secteur, par: bar.par, etat: bar.etat,
        tour_construction: bar.tour, heures: bar.heures, heures_dues: bar.heures_dues,
        vu_au_tour: tour, occupants: occupants.map((p) => p.id),
      };
    }
    ecrire(rel, {
      _lisez_moi: `Ce que sait ${b.chef.nom}, qui commande « ${b.nom} » pour les ${camp} : ses troupes telles qu'elles sont, ce qu'elles voient de l'ennemi, les ouvrages amis de sa bataille constatés dans les secteurs encore occupés (les ouvrages quittés restent datés), et les ordres reçus de leur souverain. Sur chacun de ses navires, passagers liste seulement les unités amies physiquement embarquées (identifiant, nom, type, effectif, bataille de rattachement et dernier quai de débarquement déjà inscrit dans leur marche, avec son tour de réception et son ancienneté). Les ordres frais ou futurs ne sont pas repris ici. Rien d'autre du reste de la carte. Recalculé par outils/vues.mjs.`,
      camp, tour, bataille: { id: b.id, nom: b.nom, chef: b.chef.nom, avec: b.chef.pion, ordre_de_bataille: !b.personnel }, ...(alertesTraits(camp, b.membres) ? { a_court_de_traits: alertesTraits(camp, b.membres) } : {}), forces: b.membres.map((id) => {
        const f = force1(parId.get(id));
        return navires.has(id) ? { ...f, passagers: passagers.get(id) } : f;
      }), observations: obs, ouvrages_amis: ouvragesAmis,
      portes: portesVues(camp, membre, vueB?.portes),      // l'état des portes que ses troupes voient ; les autres, comme il les a vues la dernière fois
      // les lettres reçues, puis celles dont le cavalier atteindra le commandant AU COURS du tour qui s'ouvre : il écrit ses
      // ordres avec elles sous les yeux (sinon une chevauchée d'une demi-heure coûtait deux tours). Un cavalier perdu n'y est pas.
      ordres_recus: [
        ...(s.recus || []).filter((x) => x.bataille === b.id || b.membres.includes(x.cible)).slice(-RC.rapports_gardes).map((x) => ({ recu_au_tour: x.recu, parti_au_tour: x.parti, par: x.moyen, texte: x.texte, ordre: x.charge, ...(x.nouvelles?.length ? { nouvelles: x.nouvelles } : {}), ...(x.moyen === 'cavalier' && x.recu === tour && x.parti < x.recu ? { deja_lu: true } : {}) })),
        ...(s.courses || []).filter((c) => c.sens === 'ordre' && !c.perdu && !c.introuvable && c.arrive === tour + 1 && (c.bataille === b.id || b.membres.includes(c.cible))).map((c) => ({ recu_au_tour: tour + 1, parti_au_tour: c.part, par: 'cavalier', en_cours_de_tour: true, texte: c.texte, ordre: c.charge, ...(c.nouvelles?.length ? { nouvelles: c.nouvelles } : {}) })),
      ],
      souverain: { nom: partie.sieges[siegeDe(b)]?.nom || siegeDe(b), dernier_lieu_connu: secteurs.get(moiDe(b).secteur)?.nom || moiDe(b).secteur },
      rapport: pourLeCommandant(s, b, tour, aPorteeDeVoix(moiDe(b), parId.get(b.chef.pion), porteeDeVoix(echelle)), cavalierDeBataille(verite, camp, b.id, tour, RC)),      // qui est là pour porter ce qu'il écrira (outils/rapports.mjs)
      ...(() => { const ch = chateauPour(camp, b.membres.map((id) => parId.get(id)).filter(Boolean).map((p) => ({ secteur: force1(p).secteur, en_marche: p.pour_les_siens ? null : p.en_marche })), membre, vueB?.chateau?.lieux); return ch ? { chateau: ch } : {}; })(),      // les lieux du château que son camp connaît
    });
  }
  return {
    direct,
    // les portes dont un rapport de bataille a parlé au souverain, datées du tour du rapport
    portesRapportees: () => Object.values(rap).flatMap((r) => (Array.isArray(r?.portes) ? r.portes : []).map((x) => ({ ...x, source: `rapport de ${r.chef} (tour ${r.tour})`, age: texteAge(Math.max(0, tour - x.vu_au_tour) * dureeTour) }))),
    force: (p) => {
      const b = batDe.get(p.id);
      if (!b || vuDirect(p)) return force1(p);
      const r = rap[b.id], f = r?.forces?.[p.id];
      if (!f) return force1(p);
      return { ...f, nouvelles_du_tour: r.tour, ...(r.tour < tour ? { nouvelles: `d'après le rapport de ${r.chef}, au tour ${r.tour}` } : {}) };
    },
    rapporte: (p, ancienne) => {
      let meilleur = null;
      for (const r of [...Object.values(rap), ...Object.values(guets)]) { const o = r?.observations?.[p.id]; if (o && (!meilleur || r.tour > meilleur.r.tour)) meilleur = { r, o }; }
      if (!meilleur) return null;
      const age = (tour - meilleur.r.tour) * dureeTour;
      const source = meilleur.r.par ? `${meilleur.r.par} (tour ${meilleur.r.tour})` : `rapport de ${meilleur.r.chef} (tour ${meilleur.r.tour})`;
      // UNE SECONDE PASSE DANS LE MÊME TOUR (pasAge vaut 0) retrouve le rapport déjà rangé dans la vue. Il n'est pas « plus
      // vieux que ce qu'on sait » : c'est lui qu'on sait. Sans cela la seconde passe le faisait vieillir comme un souvenir
      // (« confirmé » devenait « probable », l'engagement et les postes tombaient) et le bilan disait « 0 vus ce tour ».
      const dejaRange = pasAge === 0 && ancienne && meilleur.r.tour === ancienne.vu_au_tour && ancienne.source === source && ancienne.range_au_tour === tour;
      if (meilleur.r.tour <= (ancienne?.vu_au_tour ?? -1) && !dejaRange) return null;
      return { range_au_tour: tour, ...meilleur.o, source: meilleur.r.par ? `${meilleur.r.par} (tour ${meilleur.r.tour})` : `rapport de ${meilleur.r.chef} (tour ${meilleur.r.tour})`, age_heures: age, age: texteAge(age), certitude: age > 0 && meilleur.o.certitude === 'confirmé' ? 'probable' : meilleur.o.certitude };
    },
    pourLaVue: () => ({ ...cavaliersPourLaVue(verite, camp, tour, RC, souv),
      // ce que les cavaliers ont dit en arrivant (les deux voix : « commandant » et « cavalier »), et qui est encore en route
      bulles: !!RC.bulles, en_reconnaissance: enReco,      // en reconnaissance : aucun cavalier reçu ce tour, ils attendent au quartier général
      // vrai : les rapports sont livrés à part et le compte rendu de l'arbitre est réduit
      rapports: (s.bulles || []).filter((x) => x.remis_au_tour >= tour - RC.rapports_gardes),
      attendus: cavaliersAttendus(s, tour, bs, (id) => rap[id]?.tour ?? null),
      batailles: bs.map((b) => ({ id: b.id, nom: b.nom, chef: b.chef.nom, rapport_du_tour: rap[b.id]?.tour ?? null, cavalier_en_route: !cavalierDeBataille(verite, camp, b.id, tour, RC) })) }),
  };
}

// Le vol de reconnaissance dessiné (outils/vol.mjs) : celui de ce tour ; à défaut celui du tour d'avant, si l'arbitre a déjà avancé le tour.
const volDuTour = Object.fromEntries(['noirs', 'verts'].map((k) => [k, volsDuCamp(RACINE, tour, k, { jouer: !essai })]));      // résolus : tirs joués avant toute vue
const bilan = {};
for (const camp of ['noirs', 'verts']) {
  const cav = commandement(camp);
  const rel = `etat/vue-${camp}.json`;
  const vue = lireOuNul(rel) || { camp, observations: [] };
  pasPour(vue);
  const anciennes = new Map((vue.observations || []).map((o) => [o.pion ?? o.id, o]));
  const sorties = [];
  const n = { vus: 0, vieillis: 0, mj: 0, retouches: 0, perdus: 0 };
  const traites = new Set();
  for (const p of verite.pions) {
    if (p.camp === camp) continue;
    traites.add(p.id);
    const ancienne = anciennes.get(p.id);
    if (ancienne?.mj) { sorties.push(ancienne); n.mj++; continue; }          // au MJ : on n'y touche pas
    { const su = sortieSue(camp, p, ancienne); if (su) { sorties.push(su); n.vus++; continue; } }      // le réseau sait qu'elle est sortie
    const r = retoucheDe(camp, p.id);
    if (r) {
      n.retouches++;
      if (r.voir === 'non') continue;
      if (r.voir === 'vague') { sorties.push({ id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: nomType(p), estimation: `${nomType(p)} : on sait qu'il existe, ni où ni combien`, source: r.source || 'bruits', age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'rumeur', x: null, y: null, secteur: null }); continue; }
      // « quartier » : on sait qu'il est dans ce quartier, pas où au juste ni combien (espions et Larys, pour un dragon ou un poste de chef)
      if (r.voir === 'quartier' && !horsJeu(p)) { const sq = secteurs.get(p.secteur); sorties.push({ id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: familleDe[p.type] === 'dragons' ? p.nom : nomType(p), estimation: `${nomType(p)} — quelque part dans ${sq?.nom || 'la ville'} : ni où au juste, ni combien`, source: r.source || 'espions', age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'probable', au_quartier_pres: true, x: sq?.centre?.[0] ?? null, y: sq?.centre?.[1] ?? null, secteur: sq ? p.secteur : null }); continue; }
      if (!horsJeu(p)) { sorties.push(observation(camp, p, { niveau: 'contact', par: { nom: r.source || 'rapport sûr' } }, ancienne)); continue; }
    }
    const vu = jamaisCalcule(p) ? null : observe(camp, p, cav ? cav.direct : null);
    const dit = !vu && cav && !jamaisCalcule(p) ? cav.rapporte(p, ancienne) : null;      // ce qu'un rapport de bataille vient d'apprendre au souverain
    if (dit) { sorties.push(dit); n.vus++; continue; }
    // UN DRAGON ADVERSE VU AGIR pendant ce tour (outils/resoudre.mjs, vuAgir) et que plus personne ne voit à la fin : on
    // sait où il a frappé, pas où il est reparti. Sans cela le camp d'en face oubliait un dragon qui venait de l'attaquer.
    if (!vu && !jamaisCalcule(p) && p.vu_agir?.tour === tour && !horsJeu(p) && familleDe[p.type] === 'dragons') {
      const sa = secteurs.get(p.vu_agir.secteur);
      sorties.push({ id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: p.nom,
        estimation: `${nomType(p)} — vu ${p.vu_agir.quoi || 'agir'}${sa?.nom ? ` au-dessus de ${sa.nom}` : ''} pendant ce tour ; reparti on ne sait où`,
        source: 'vu agir ce tour', age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'confirmé', vu_agir: true,
        x: p.vu_agir.x ?? sa?.centre?.[0] ?? null, y: p.vu_agir.y ?? sa?.centre?.[1] ?? null, secteur: sa ? p.vu_agir.secteur : null });
      n.vus++; continue;
    }
    // ce que le dragon a survolé pendant son vol tracé : gardé, daté de la minute du vol, si plus personne ne voit ce pion
    // à la fin du tour et si le camp n'en sait rien de plus récent
    { const duVol = !vu && !jamaisCalcule(p) ? observationDuVol(volDuTour[camp], p.id, { tour, connuAuTour: ancienne?.vu_au_tour, dureeTourHeures: dureeTour }) : null;
      if (duVol) { sorties.push(duVol); n.vus++; continue; } }
    // vue en marche pendant le tour, par des yeux devant qui elle est passée (voir vuEnMarche)
    { const marche = !vu && !jamaisCalcule(p) ? vuEnMarche(camp, p, cav ? cav.direct : null, ancienne) : null;
      if (marche) { sorties.push(marche); n.vus++; n.en_marche = (n.en_marche || 0) + 1; continue; } }
    const oreille = !vu && !jamaisCalcule(p) ? entendu(camp, p, cav ? cav.direct : null) : null;      // pas vu, mais entendu : on sait vers où
    if (vu) { sorties.push(observation(camp, p, vu, ancienne)); n.vus++; }
    else if (oreille) { sorties.push(observationEntendue(p, oreille, ancienne)); n.vus++; n.entendus = (n.entendus || 0) + 1; }
    else if (ancienne) {
      const v = jamaisCalcule(p) ? vieillirSavoir(ancienne) : nonRevuDeNuit(camp, p, ancienne, cav ? cav.direct : null, dementir(camp, p, ancienne, cav ? cav.direct : null) || dementirParLesSiens(camp, p, ancienne, cav ? cav.force : force1) || vieillir(ancienne));
      if (ancienne.x != null && v.x == null) n.perdus++;
      sorties.push(v); n.vieillis++;
    }
  }
  // Ceux qui ont quitté la carte (verite.sortis, outils/sortie.mjs) : ce que le camp en savait vieillit comme le reste —
  // une troupe est perdue de vue, une personne devient douteuse — sauf si son réseau a appris la sortie.
  for (const p of verite.sortis || []) {
    if (p.camp === camp || traites.has(p.id)) continue;
    const ancienne = anciennes.get(p.id);
    if (ancienne?.mj) continue;
    const su = sortieSue(camp, p, ancienne);
    if (su) { traites.add(p.id); sorties.push(su); n.vus++; continue; }
    if (!ancienne) continue;
    traites.add(p.id);
    const v = jamaisCalcule(p) ? vieillirSavoir(ancienne) : vieillir(ancienne);
    if (ancienne.x != null && v.x == null) n.perdus++;
    sorties.push(v); n.vieillis++;
  }
  // Les observations qui ne visent aucun pion de la vérité (rumeurs, leurres, lieux) restent : elles sont au MJ.
  // Sauf la troupe qui n'existe pas (rapport d'un éclaireur retourné) : dès qu'un pion du camp est à 250 m de l'endroit,
  // il n'y trouve personne et l'observation tombe.
  const personneIci = (o) => !o.mj && o.pion && o.x != null && verite.pions.some((p) => p.camp === camp && p.x != null && !p.a_bord_de && Math.hypot(p.x - o.x, p.y - o.y) <= 250);
  for (const [cle, o] of anciennes) if (!traites.has(cle) && !personneIci(o)) { sorties.push(o.mj ? o : { ...o, age_heures: (o.age_heures || 0) + pasAge, age: texteAge((o.age_heures || 0) + pasAge) }); n.mj++; }
  vue.camp = camp;
  vue.tour = tour;
  vue._lisez_moi = `Ce que le camp des ${camp === 'noirs' ? 'Noirs' : 'Verts'} voit et sait. forces : les pions du camp, recopiés de la vérité. observations : ce que le camp croit savoir de l'autre (certitude : confirmé | probable | douteux | rumeur ; x, y null = sans lieu). RECALCULÉ à chaque tour par outils/vues.mjs ; une observation portant "mj": true appartient au MJ et n'est jamais recalculée.`;
  // en tête de la vue, juste après son mode d'emploi (la vue garde l'ordre de ses clés d'un tour à l'autre : on le refait)
  { const al = alertesTraits(camp); delete vue.a_court_de_traits; if (al) { const reste = { ...vue }; for (const k of Object.keys(vue)) delete vue[k]; Object.assign(vue, { camp: reste.camp, tour: reste.tour, _lisez_moi: reste._lisez_moi, a_court_de_traits: al }, reste); } }
  vue.forces = verite.pions.filter((p) => p.camp === camp).map(cav ? cav.force : force1);
  if (cav) vue.cavaliers = cav.pourLaVue(); else delete vue.cavaliers;
  { const plis = plisPourLaVue(verite, camp, tour); if (plis) vue.plis = plis; else delete vue.plis; }      // les plis échangés avec le camp d'en face (outils/cavaliers.mjs)
  // les atouts : les siens en entier (sans les tirages de l'arbitre), ceux de l'adversaire seulement s'ils sont révélés
  { const reg = lireOuNul('etat/atouts.json'); if (reg) vue.atouts = vueDesAtouts(reg, camp); else delete vue.atouts; }
  if (Array.isArray(verite.messagers)) { vue.messagers = messagersDe(camp, vue.messagers); n.messagers = vue.messagers.length; }
  vue.chefs = chefsDe(camp, vue.chefs);
  // la fuite des personnes (livret, chapitre 14) : qui est prêt, et ce que fuir coûte
  { const gens = verite.pions.filter((p) => p.camp === camp && p.type === 'personne' && p.secteur && secteurs.get(p.secteur)?.dedans && !/mort|pris|rendu/i.test(`${p.etat || ''} ${p.statut || ''}`));
    if (gens.length) vue.fuite = { _: "Fuir la ville (ordre « Fuir la ville ») est permis à tout moment, sans attendre qu'une porte tombe, dès que la personne est prête : `prete_au_tour`. L'arbitre jette le test. Ce que cela coûte : si la nouvelle se sait (tentative arrêtée en chemin, ou réseau adverse qui apprend le départ), la colère monte contre vous dans chaque quartier dans les murs, de `colere_si_su` ; à 6, le quartier se soulève.",
      personnes: gens.map((p) => { const t = Math.min(p.pret_au_tour ?? Infinity, tourPretAFuir(verite, p, tour)); return { id: p.id, nom: p.nom, prete_au_tour: t, colere_si_su: colereDeFuite(p) }; }) };
    else delete vue.fuite; }
  { const ch = chateauPour(camp, null, cav ? cav.direct : null, vue.chateau?.lieux); if (ch) vue.chateau = ch; else delete vue.chateau; }
  try { const qp = peuplePourLaVue(verite, camp, (id) => secteurs.get(id)); if (qp.length) vue.peuple = { _: 'La colère des quartiers où vous avez des troupes ou que vous tenez : 0 à 6, et le camp qu\'elle vise. 4–5 : troubles ; 6 : émeute. « tenu » : vous y êtes seuls, ou à quatre contre un : vous pouvez y distribuer du grain, proclamer, pendre vos pillards SANS attendre d\'avoir chassé le dernier ennemi. Un combat de rue monte la colère de 1 contre l\'assaillant, sauf s\'il domine déjà le quartier ainsi.', quartiers: qp }; else delete vue.peuple; } catch { delete vue.peuple; }      // la colère des quartiers que ce camp voit (livret, chapitre 12)
  try { const RV = reglagesVivres(), cv = JSON.parse(JSON.stringify(verite)); poserVivres(cv, RV); const vv = vivresPourLaVue(cv, camp, RV, (id) => secteurs.get(id), (id) => [...(voisins.get(id) || [])]); if (vv) vue.vivres = vv; else delete vue.vivres; } catch { delete vue.vivres; }      // les vivres de ce camp, et d'eux seuls (livret, 14 bis)      // les lieux du château que ce camp connaît
  n.masques = verite.pions.filter((p) => p.camp === camp && p.pour_les_siens).length;
  // l'état des portes : ce que le souverain voit lui-même, puis ce que ses rapports lui en ont dit de plus récent
  { const P = new Map(portesVues(camp, cav ? cav.direct : null, vue.portes).map((x) => [x.porte, x]));
    if (cav) for (const x of cav.portesRapportees()) { const a = P.get(x.porte); if (!a || (a.vu_au_tour ?? -1) < x.vu_au_tour) P.set(x.porte, x); }
    if (P.size) vue.portes = [...P.values()]; else delete vue.portes; }
  vue.observations = sorties;
  for (const id of A_VOIR) (CE_QUI_EST_VU[id] ||= {})[camp] = sorties.find((o) => o.pion === id) || null;
  ecrire(rel, vue);
  bilan[camp] = n;
}
ecrire('etat/vision.json', vision);
if (recales.length || espaces.length || glisses.length || veriteTouchee) ecrire('etat/verite.json', verite);

const dire = (c) => `${bilan[c].vus} vus ce tour, ${bilan[c].vieillis} qui vieillissent (${bilan[c].perdus} perdus de vue), ${bilan[c].mj} tenus par le MJ, ${bilan[c].retouches} retouches, ${bilan[c].messagers ?? '—'} messagers${bilan[c].masques ? `, ${bilan[c].masques} pion(s) montré(s) aux siens autrement qu'ils ne sont` : ''}`;
console.log(`${essai ? 'ESSAI, rien écrit — ' : ''}Vues du tour ${tour} (${phase}, ${dureeTour} h) — ${verite.horloge ? momentDe(verite.horloge) + (NUIT ? ' : portées de NUIT' : ' : portées de jour') : 'horloge non réglée : portées de jour'}.`);
console.log(`  Noirs : ${dire('noirs')}`);
console.log(`  Verts : ${dire('verts')}`);
if (glisses.length) console.log(`  ${glisses.length} pion(s) glissé(s) hors de l'eau ou remis à l'eau (${glisses.filter((g) => g.sol === 'terre').length} troupe(s), ${glisses.filter((g) => g.sol === 'eau').length} nef(s)).`);
if (espaces.length) console.log(`  ${espaces.length} pion(s) poussé(s) pour ne pas s'empiler.`);
if (recales.length) console.log(`  ${recales.length} pion(s) recalé(s)${sortisDuChateau.length ? ` (dont ${sortisDuChateau.length} ramené(s) au pied du mur du château : leur secteur dit la ville)` : ''}.`);
for (const id of A_VOIR) {
  const p = verite.pions.find((x) => x.id === id);
  if (!p) { console.log(`  --voir ${id} : pion inconnu.`); continue; }
  const autre = p.camp === 'noirs' ? 'verts' : p.camp === 'verts' ? 'noirs' : null;
  for (const c of autre ? [autre] : ['noirs', 'verts']) {
    const o = CE_QUI_EST_VU[id]?.[c], r = retoucheDe(c, id);
    console.log(`  --voir ${id} (${p.camp || 'sans camp'}, ${p.secteur || '?'}) — les ${c} : ${o ? `${o.mj ? 'observation tenue par le MJ' : o.vu_au_tour === tour ? 'VU ce tour' : `souvenir du tour ${o.vu_au_tour ?? '?'}`}, ${o.certitude || 'certitude non dite'}, source « ${o.source || '—'} »${o.x == null ? ', sans lieu' : ''}` : "N'EN SAVENT RIEN"}${r ? ` [retouche : ${r.voir}${r.jusqu_au_tour != null ? " jusqu'au tour " + r.jusqu_au_tour : ''}]` : ''}`);
  }
}
for (const [c, n] of Object.entries(bilanRapports)) console.log(`  Cavaliers des ${c} : ${n.remis} rapport(s) remis ce tour, ${n.confies} commandant(s) ont confié un texte${n.sans_cavalier ? `, ${n.sans_cavalier} texte(s) sans cavalier pour les porter` : ''}.`);
