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
//   - la place d'un chef qui est un pion « personne » de la vérité.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEURES_DE_JOUR, momentDe } from './auto.mjs';
import { tempsA, effetsDe } from './meteo.mjs';
import { vuePour as vueDesAtouts } from './atouts-vue.mjs';
import { gesteDuTour } from './atouts-info.mjs';
import { confier as confierRapport, remettre as remettreRapports, deViveVoix, attendus as cavaliersAttendus, releveRapport, pourLeCommandant } from './rapports.mjs';
import { reglages as reglagesCav, actif as cavActif, souverainDe, souverainsDe, pionDuChef, bataillesDe, chevauchee, pied, stock as stockCav, cavalierDeBataille, pourLaVue as cavaliersPourLaVue, plisPourLaVue } from './cavaliers.mjs';
import { observationDuVol, volsDuCamp } from './vol.mjs';
import { lirePlan, lieuxConnus } from './lieux-chateau.mjs';
import { lireReglages as reglagesVivres, initialiser as poserVivres, pourLaVue as vivresPourLaVue } from './vivres.mjs';
import { pourLaVue as peuplePourLaVue } from './peuple.mjs';
import { chargerSol, recalerSol } from './sol.mjs';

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
  discret_m: 250,               // un pion discret (éclaireurs, barques) n'est repéré qu'à cette distance
  dragon_en_vol_m: 1500,        // un dragon en vol voit ce qui est à découvert dans ce rayon (environ trois secteurs)
  visible_de_loin_m: 3000,      // un dragon en vol ou une escadre se voient de cette distance
  erreur_estimation: 0.3,       // un effectif vu de loin est faux de plus ou moins 30 %
  oubli_position_heures: 6,     // sans nouvelle pendant ce temps, on ne sait plus où est le pion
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
  espacement_m: 45,             // deux pions d'un même quartier ne restent pas à moins de cette distance : le second est poussé à côté (0 : on ne pousse personne)    // un messager sans nouvelles depuis ce nombre de tours quitte la liste
};

// Les atouts du tour (espions, Larys, nuit sans lune, durées passées, absents qui arrivent, leurres éventés, rues piégées) :
// faits ici, avant de lire quoi que ce soit, et non plus par l'arbitre. Sans registre des atouts : rien.
try { const g = gesteDuTour(RACINE, { essai }); if (g) console.log(g.join('\n') + '\n'); } catch (e) { console.log(`! atouts du tour non faits (${e.message}) : lance « node outils/atouts-info.mjs tour » et dis-le dans tes Notes.`); }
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
  if (!['noirs', 'verts'].includes(camp) || !pion || !['oui', 'vague', 'non'].includes(voir)) { console.error(`REFUSÉ : --retouche ${r} — attendu camp:pion:oui|vague|non[:tour], camp = noirs ou verts (celui qui regarde).`); process.exit(1); }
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
const porteesPour = (cible) => (NUIT && !((verite.secteurs?.[cible.secteur]?.feu || 0) >= 1) ? NUIT_ : JOUR_);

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
for (const p of verite.pions) {
  const s = secteurs.get(p.secteur);
  if (!s) continue;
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
  if (p.x == null || p.y == null || (!auDepart && !dansSecteur(p.x, p.y, s) && !horsDeTout())) {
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
/** À découvert : hors les murs, sur un rempart, en batterie, en vol, ou sur l'eau. Sous les toits sinon. */
const aDecouvert = (p) => (!secteurs.get(p.secteur)?.dedans && !dansBourg(p)) || enVol(p) || familleDe[p.type] === 'navires'
  || /rempart|courtine|batterie|barricade|en marche|colonne|assaut|déroute/.test(p.posture || '');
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
    const dedans = (x, y) => (sec.contour ? dansContour(x, y, sec.contour) : Math.hypot(x - sec.centre[0], y - sec.centre[1]) <= (sec.rayon_m || 0) * 1.5);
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
const surLeMur = (p) => { const c = secteurs.get(p.secteur)?.contour; return !!c && /rempart|courtine|batterie|barricade/.test(p.posture || '') && auBord(p.x, p.y, c) <= (R.enceinte_mur_m ?? 60); };
// Dans l'enceinte, les cours et les murs intérieurs cachent tout sauf ce qui se bat (« engage ») et ce qui tient le même lieu.
// Les places des pions n'y sont pas justes au mètre : on compare les lieux dits (« lieu », et les « postes » du plan du château).
const normeLieu = (t) => String(t ?? '').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, ' ').trim().toLowerCase();
const lieuxDe = (p) => [p.lieu, ...(Array.isArray(p.postes) ? p.postes.map((q) => q.lieu) : [])].map(normeLieu).filter(Boolean);
const memeLieu = (o, cible) => { const a = lieuxDe(o), b = lieuxDe(cible); return a.some((x) => b.some((y) => x === y || (x.length > 5 && y.includes(x)) || (y.length > 5 && x.includes(y)))); };
/** Le mur d'une enceinte close cache-t-il cette cible à cet observateur au sol ? (Un dragon en vol voit par-dessus ; ce qui vole se voit de partout.) */
const murEntre = (o, cible) => o.secteur !== cible.secteur && !enVol(o) && !enVol(cible)
  && ((enceinteClose(cible.secteur) && !surLeMur(cible)) || (enceinteClose(o.secteur) && !surLeMur(o)));
/** Rend null, ou { niveau: 'contact' | 'vue', par: pion observateur }. */
function observe(camp, cible, filtre = null) {
  if (horsJeu(cible) || invisible(cible)) return null;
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
    const discret = !!ficheType(cible).discret;
    const P = porteesPour(cible);
    const portee = P === NUIT_ ? P.a_vue : ficheType(o).vue_m ? Math.round(ficheType(o).vue_m * F_VUE) : P.a_vue;
    // Par pluie ou brouillard, être dans le même secteur ne suffit plus : il faut être à portée de vue.
    if (o.secteur === cible.secteur && !enVol(o) && !(F_VUE < 1 && d > Math.max(P.a_vue, 60))) {
      // dans une enceinte close, être dans les murs ne suffit pas : on ne reconnaît que ce qui se bat ou tient le même lieu
      const horsDeVue = enceinteClose(cible.secteur) && !cible.engage && !memeLieu(o, cible);
      if (!horsDeVue && (!(cible.cache || discret) || d <= (discret ? R.discret_m : R.a_vue_m))) return { niveau: 'contact', par: o };
      if (horsDeVue && fam !== 'reseaux') continue;      // le reste de l'enceinte : à l'arbitre de le montrer (retouches, postes « vu »)
    }
    if (cible.cache || (discret && d > R.discret_m)) continue;
    let vu = false;
    if (fam === 'reseaux' && fouille) vu = true;                                    // le réseau voit sous les toits
    else if (familleDe[cible.type] === 'navires' && R.navires_visibles_m != null && d > R.navires_visibles_m) vu = false;   // brume sur la baie (atout)
    else if (murEntre(o, cible)) vu = false;                                        // le mur d'une enceinte close arrête le regard
    else if (aDecouvert(cible)) {
      // dans les murs, les rues et les toits bornent la vue d'une troupe au sol (les éclaireurs gardent la leur)
      const enVille = !enVol(o) && !enVol(cible) && !!secteurs.get(cible.secteur)?.dedans && !ficheType(o).vue_m;
      const porteeV = enVille ? Math.min(portee, Math.round((R.ville_a_vue_m ?? portee) * F_VUE)) : portee;
      const voisinV = enVille ? Math.min(P.voisin, Math.round((R.ville_voisin_m ?? P.voisin) * F_VUE)) : P.voisin;
      if (d <= porteeV) vu = true;
      else if (voisins.get(o.secteur)?.has(cible.secteur) && d <= Math.max(porteeV, voisinV)) vu = true;
      else if (enVol(o) && (d <= P.vol || fouille)) vu = true;
      else if ((enVol(cible) || familleDe[cible.type] === 'navires') && d <= P.loin) vu = true;
    }
    // Des éclaireurs (un type qui a « vue_m ») comptent juste : leur rapport prime sur celui d'une troupe ordinaire.
    if (vu && (!meilleur || (ficheType(o).vue_m && !ficheType(meilleur.par).vue_m))) meilleur = { niveau: 'vue', par: o };
  }
  // Les habitants d'un secteur en troubles contre ce camp disent à l'autre où sont ses troupes, toits compris.
  if (!meilleur && !filtre && !cible.cache && ['troupes', 'engins', 'soutiens'].includes(familleDe[cible.type])) {
    const s = verite.secteurs?.[cible.secteur];
    if (s && (s.colere || 0) >= R.colere_qui_renseigne && s.contre === cible.camp) meilleur = { niveau: 'vue', par: { nom: 'les habitants', habitants: true } };
  }
  return meilleur;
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

function observation(camp, p, vu, ancienne) {
  const s = secteurs.get(p.secteur);
  const contact = vu.niveau === 'contact';
  const identifie = contact || familleDe[p.type] === 'dragons' || (ancienne && ancienne.titre === p.nom);
  return {
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: identifie ? p.nom : nomType(p),
    estimation: [nomType(p), combien(camp, p, vu.niveau, vu.par), s?.nom, p.posture].filter(Boolean).join(' — '),
    source: vu.par.habitants ? 'dit par les habitants' : `${contact ? 'au contact' : 'vu par'} : ${vu.par.nom}`,
    age: texteAge(0), age_heures: 0, vu_au_tour: tour,
    certitude: contact ? 'confirmé' : 'probable',
    x: p.x, y: p.y, secteur: p.secteur,
    // le détail au château : seuls les postes que l'arbitre a marqués « vu » passent à l'autre camp, sans leur note
    ...(Array.isArray(p.postes) && p.postes.some((q) => q.vu) ? { postes: p.postes.filter((q) => q.vu).map((q) => ({ lieu: q.lieu, effectif: q.effectif ?? null, ...(q.engage ? { engage: q.engage } : {}) })) } : {}),
    ...(p.engage ? { engage: p.engage } : {}),      // au combat (« melee ») ou au tir (« tir ») : cela se voit
  };
}

function vieillir(o) {
  const age = (o.age_heures || 0) + dureeTour;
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

const force1 = (p) => ({
  ...Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('_') && !['depart', 'connu_des_noirs', 'connu_des_verts', 'camp', 'cache', 'reconnait', 'pour_les_siens', 'en_marche', 'marche_au_tour', 'suite_a_faire'].includes(k))),
  ...(p.pour_les_siens && typeof p.pour_les_siens === 'object' ? p.pour_les_siens : {}),       // ce que son camp croit de lui
});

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
    liste.push({
      id: m.id, porteur: m.porteur || 'cavalier', nom: m.nom || 'Messager', vers: m.vers, ordre: m.ordre,
      // un messager perdu reste dessiné là où le camp l'a vu pour la dernière fois, pas là où il est tombé
      x: perdu && a ? a.x : m.x ?? a?.x ?? null, y: perdu && a ? a.y : m.y ?? a?.y ?? null,
      depart: a?.depart || m.depart || `au tour ${m.parti_au_tour ?? '?'}`,
      arrivee_prevue: etat === 'arrivé' ? 'arrivé' : etat === 'sans nouvelles' ? `attendu depuis ${retard} tour${retard > 1 ? 's' : ''}` : (m.arrivee_prevue || `au tour ${prevu}`),
      etat, ...(m.trajet || a?.trajet ? { trajet: m.trajet || a.trajet } : {}),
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
function chateauPour(camp, pions = null) {
  try {
    if (!PLAN_CH || !ENC.length) return null;
    if (pions && !pions.some((p) => p && (AUTOUR_ENC.has(p.secteur) || ENC.includes(p.en_marche?.vers)))) return null;
    const lieux = lieuxConnus(PLAN_CH, camp, { points: true });
    return lieux.length ? {
      _: "Les lieux du Donjon Rouge que ton camp connaît. Au château, un ordre nomme l'un d'eux : dans `lieu`, mets son `x` et son `y` (ceux d'ici) et son `id` dans `chateau`. Un lieu qui n'est pas dans cette liste, ton camp ne le connaît pas.",
      lieux,
    } : null;
  } catch { return null; }
}

// ------------------------------------------------------------------ le commandement par cavaliers (livret, ch. 13 bis)
// Le souverain ne voit en direct que ce qui est à portée de sa personne, de ses troupes hors bataille et d'un dragon
// envoyé en reconnaissance. Le reste — l'état de ses batailles, et ce qu'elles voient de l'ennemi — lui vient des
// rapports de ses commandants, portés à cheval. Chaque commandant a sa propre vue (etat/batailles/), celle de sa bataille.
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
  const direct = (o) => tousMoi.some((m) => o.id === m.id || o.secteur === m.secteur) || (!batDe.has(o.id) && (familleDe[o.type] !== 'dragons' || /reconn/i.test(`${o.posture || ''} ${o.lieu || ''}`)));
  const yeux = verite.pions.filter((o) => o.camp === camp && !horsJeu(o) && direct(o) && familleDe[o.type] !== 'personnes');
  const vuDirect = (p) => tousMoi.some((m) => p.id === m.id) || yeux.some((o) => o.secteur === p.secteur || dist(o, p) <= (enVol(o) ? porteesPour(p).vol : porteesPour(p).a_vue));
  const s = stockCav(verite, camp, RC), rap = ((verite.rapports ||= { _: "ARBITRE SEUL. Le dernier rapport de chaque bataille parvenu à son souverain (outils/vues.mjs) : l'état de ses troupes et ce qu'elles voyaient, au tour dit." })[camp] ||= {});
  const cliche = (b) => ({
    tour, bataille: b.id, nom: b.nom, chef: b.chef.nom,
    forces: Object.fromEntries(b.membres.map((id) => [id, force1(parId.get(id))])),
    observations: Object.fromEntries(verite.pions.filter((p) => p.camp && p.camp !== camp && !jamaisCalcule(p)).map((p) => [p.id, observe(camp, p, (o) => b.membres.includes(o.id))]).filter(([, vu]) => vu).map(([id, vu]) => [id, observation(camp, parId.get(id), vu, null)])),
  });
  const livrer = (r) => { if (!rap[r.bataille] || rap[r.bataille].tour <= r.tour) rap[r.bataille] = r; };
  const releveDe = (r) => releveRapport(r, (id) => secteurs.get(id)?.nom || id);
  if (s.rapports_au_tour !== tour) {
    s.rapports_au_tour = tour; veriteTouchee = true;
    for (const b of bs) {
      const chef = parId.get(b.chef.pion);
      const mB = moiDe(b);
      if (!rap[b.id] || chef.secteur === mB.secteur) { livrer(cliche(b)); continue; }       // premier rapport, ou le commandant est auprès du souverain
      if (!cavalierDeBataille(verite, camp, b.id, tour, RC)) continue;                         // son cavalier n'est pas rentré
      const ch = chevauchee(carte, verite, camp, chef.secteur, pied(carte, mB), RC);
      if (!ch) continue;                                                                       // aucun chemin : la bataille est coupée du souverain
      const delai = Math.round(ch.minutes / MIN_TOUR);
      s.courses.push({ id: `rap-${camp[0]}-${tour}-${++s.n}`, sens: 'rapport', camp, bataille: b.id, part: tour, arrive: tour + delai, retour: tour + Math.max(1, Math.round((2 * ch.minutes) / MIN_TOUR)), minutes: ch.minutes, de: chef.secteur, vers: mB.secteur, siege: siegeDe(b), par: ch.par, prevu: { arrive: tour + delai }, ...(verite.horloge ? { horloge: { ...verite.horloge } } : {}), ...(() => { const c = cliche(b); return { charge: c, releve: releveDe(c) }; })() });
    }
    if (s.courses.length > 200) s.courses = s.courses.filter((c) => c.retour >= tour - 6 || (c.perdu && c.part >= tour - 6));
  }
  // en reconnaissance, le souverain ne reçoit personne : ni l'état chiffré ni les paroles ; tout l'attend au quartier général
  const enReco = RC.voler_ou_commander !== false && /reconn/i.test(`${moi.posture || ''}`);      // règle « voler ou commander », éteinte par commandants.voler_ou_commander: false
  if (!enReco) for (const c of s.courses) if (c.sens === 'rapport' && !c.perdu && !c.livre && c.arrive <= tour) { livrer(c.charge); c.livre = true; delete c.charge; veriteTouchee = true; }
  // ce que disent les cavaliers (outils/rapports.mjs) : d'abord ce que chaque commandant a confié au début de ce tour
  // (etat/batailles/dit-<camp>-<bataille>.json), puis la remise de ce qui est dû à la fin de ce tour
  const lieuDe = (id) => { const k = secteurs.get(id); return { secteur: id || null, nom: k?.nom || id || null, x: k?.centre?.[0] ?? null, y: k?.centre?.[1] ?? null }; };
  const ctxRapports = { nomBataille: (id) => bs.find((b) => b.id === id)?.nom || id, chefDe: (id) => bs.find((b) => b.id === id)?.chef.nom || null, lieu: lieuDe,
    souverain: { ...lieuDe(moi.secteur), x: moi.x ?? lieuDe(moi.secteur).x, y: moi.y ?? lieuDe(moi.secteur).y }, heure: (h) => momentDe(h), absent: enReco, releve: (c) => c.releve || null };
  const nRap = { confies: 0, sans_cavalier: 0, remis: 0 };
  for (const b of bs) {
    const dit = lireOuNul(`etat/batailles/dit-${camp}-${b.id}.json`);
    if (!dit || dit.tour !== tour) continue;
    const aupres = parId.get(b.chef.pion)?.secteur === moiDe(b).secteur;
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
    const rel = `etat/batailles/vue-${camp}-${b.id}.json`, avant = new Map((lireOuNul(rel)?.observations || []).map((o) => [o.pion ?? o.id, o]));
    const membre = (o) => b.membres.includes(o.id), obs = [];
    for (const p of verite.pions) {
      if (!p.camp || p.camp === camp || jamaisCalcule(p)) continue;
      const vu = observe(camp, p, membre), a = avant.get(p.id);
      if (vu) obs.push(observation(camp, p, vu, a)); else if (a) obs.push(vieillir(a));
    }
    ecrire(rel, {
      _lisez_moi: `Ce que sait ${b.chef.nom}, qui commande « ${b.nom} » pour les ${camp} : ses troupes telles qu'elles sont, ce qu'elles voient de l'ennemi, les ordres reçus de son souverain. Rien du reste de la carte. Recalculé par outils/vues.mjs.`,
      camp, tour, bataille: { id: b.id, nom: b.nom, chef: b.chef.nom, avec: b.chef.pion, ordre_de_bataille: !b.personnel }, forces: b.membres.map((id) => force1(parId.get(id))), observations: obs,
      // les lettres reçues, puis celles dont le cavalier atteindra le commandant AU COURS du tour qui s'ouvre : il écrit ses
      // ordres avec elles sous les yeux (sinon une chevauchée d'une demi-heure coûtait deux tours). Un cavalier perdu n'y est pas.
      ordres_recus: [
        ...(s.recus || []).filter((x) => x.bataille === b.id || b.membres.includes(x.cible)).slice(-RC.rapports_gardes).map((x) => ({ recu_au_tour: x.recu, parti_au_tour: x.parti, par: x.moyen, texte: x.texte, ordre: x.charge, ...(x.moyen === 'cavalier' && x.recu === tour && x.parti < x.recu ? { deja_lu: true } : {}) })),
        ...(s.courses || []).filter((c) => c.sens === 'ordre' && !c.perdu && !c.introuvable && c.arrive === tour + 1 && (c.bataille === b.id || b.membres.includes(c.cible))).map((c) => ({ recu_au_tour: tour + 1, parti_au_tour: c.part, par: 'cavalier', en_cours_de_tour: true, texte: c.texte, ordre: c.charge })),
      ],
      souverain: { nom: partie.sieges[siegeDe(b)]?.nom || siegeDe(b), dernier_lieu_connu: secteurs.get(moiDe(b).secteur)?.nom || moiDe(b).secteur },
      rapport: pourLeCommandant(s, b, tour, parId.get(b.chef.pion)?.secteur === moiDe(b).secteur),      // qui est là pour porter ce qu'il écrira (outils/rapports.mjs)
      ...(() => { const ch = chateauPour(camp, b.membres.map((id) => parId.get(id)).filter(Boolean).map((p) => ({ secteur: force1(p).secteur, en_marche: p.pour_les_siens ? null : p.en_marche }))); return ch ? { chateau: ch } : {}; })(),      // les lieux du château que son camp connaît
    });
  }
  return {
    direct,
    force: (p) => {
      const b = batDe.get(p.id);
      if (!b || vuDirect(p)) return force1(p);
      const r = rap[b.id], f = r?.forces?.[p.id];
      if (!f) return force1(p);
      return { ...f, nouvelles_du_tour: r.tour, ...(r.tour < tour ? { nouvelles: `d'après le rapport de ${r.chef}, au tour ${r.tour}` } : {}) };
    },
    rapporte: (p, ancienne) => {
      let meilleur = null;
      for (const r of Object.values(rap)) { const o = r?.observations?.[p.id]; if (o && (!meilleur || r.tour > meilleur.r.tour)) meilleur = { r, o }; }
      if (!meilleur || meilleur.r.tour <= (ancienne?.vu_au_tour ?? -1)) return null;
      const age = (tour - meilleur.r.tour) * dureeTour;
      return { ...meilleur.o, source: `rapport de ${meilleur.r.chef} (tour ${meilleur.r.tour})`, age_heures: age, age: texteAge(age), certitude: age > 0 && meilleur.o.certitude === 'confirmé' ? 'probable' : meilleur.o.certitude };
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
  const anciennes = new Map((vue.observations || []).map((o) => [o.pion ?? o.id, o]));
  const sorties = [];
  const n = { vus: 0, vieillis: 0, mj: 0, retouches: 0, perdus: 0 };
  const traites = new Set();
  for (const p of verite.pions) {
    if (p.camp === camp) continue;
    traites.add(p.id);
    const ancienne = anciennes.get(p.id);
    if (ancienne?.mj) { sorties.push(ancienne); n.mj++; continue; }          // au MJ : on n'y touche pas
    const r = retoucheDe(camp, p.id);
    if (r) {
      n.retouches++;
      if (r.voir === 'non') continue;
      if (r.voir === 'vague') { sorties.push({ id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p), titre: nomType(p), estimation: `${nomType(p)} : on sait qu'il existe, ni où ni combien`, source: r.source || 'bruits', age: texteAge(0), age_heures: 0, vu_au_tour: tour, certitude: 'rumeur', x: null, y: null, secteur: null }); continue; }
      if (!horsJeu(p)) { sorties.push(observation(camp, p, { niveau: 'contact', par: { nom: r.source || 'rapport sûr' } }, ancienne)); continue; }
    }
    const vu = jamaisCalcule(p) ? null : observe(camp, p, cav ? cav.direct : null);
    const dit = !vu && cav && !jamaisCalcule(p) ? cav.rapporte(p, ancienne) : null;      // ce qu'un rapport de bataille vient d'apprendre au souverain
    if (dit) { sorties.push(dit); n.vus++; continue; }
    // ce que le dragon a survolé pendant son vol tracé : gardé, daté de la minute du vol, si plus personne ne voit ce pion
    // à la fin du tour et si le camp n'en sait rien de plus récent
    { const duVol = !vu && !jamaisCalcule(p) ? observationDuVol(volDuTour[camp], p.id, { tour, connuAuTour: ancienne?.vu_au_tour, dureeTourHeures: dureeTour }) : null;
      if (duVol) { sorties.push(duVol); n.vus++; continue; } }
    if (vu) { sorties.push(observation(camp, p, vu, ancienne)); n.vus++; }
    else if (ancienne) {
      const v = jamaisCalcule(p) ? { ...ancienne, age_heures: (ancienne.age_heures || 0) + dureeTour, age: texteAge((ancienne.age_heures || 0) + dureeTour) } : vieillir(ancienne);
      if (ancienne.x != null && v.x == null) n.perdus++;
      sorties.push(v); n.vieillis++;
    }
  }
  // Les observations qui ne visent aucun pion de la vérité (rumeurs, leurres, lieux) restent : elles sont au MJ.
  // Sauf la troupe qui n'existe pas (rapport d'un éclaireur retourné) : dès qu'un pion du camp est à 250 m de l'endroit,
  // il n'y trouve personne et l'observation tombe.
  const personneIci = (o) => !o.mj && o.pion && o.x != null && verite.pions.some((p) => p.camp === camp && p.x != null && !p.a_bord_de && Math.hypot(p.x - o.x, p.y - o.y) <= 250);
  for (const [cle, o] of anciennes) if (!traites.has(cle) && !personneIci(o)) { sorties.push(o.mj ? o : { ...o, age_heures: (o.age_heures || 0) + dureeTour, age: texteAge((o.age_heures || 0) + dureeTour) }); n.mj++; }
  vue.camp = camp;
  vue.tour = tour;
  vue._lisez_moi = `Ce que le camp des ${camp === 'noirs' ? 'Noirs' : 'Verts'} voit et sait. forces : les pions du camp, recopiés de la vérité. observations : ce que le camp croit savoir de l'autre (certitude : confirmé | probable | douteux | rumeur ; x, y null = sans lieu). RECALCULÉ à chaque tour par outils/vues.mjs ; une observation portant "mj": true appartient au MJ et n'est jamais recalculée.`;
  vue.forces = verite.pions.filter((p) => p.camp === camp).map(cav ? cav.force : force1);
  if (cav) vue.cavaliers = cav.pourLaVue(); else delete vue.cavaliers;
  { const plis = plisPourLaVue(verite, camp, tour); if (plis) vue.plis = plis; else delete vue.plis; }      // les plis échangés avec le camp d'en face (outils/cavaliers.mjs)
  // les atouts : les siens en entier (sans les tirages de l'arbitre), ceux de l'adversaire seulement s'ils sont révélés
  { const reg = lireOuNul('etat/atouts.json'); if (reg) vue.atouts = vueDesAtouts(reg, camp); else delete vue.atouts; }
  if (Array.isArray(verite.messagers)) { vue.messagers = messagersDe(camp, vue.messagers); n.messagers = vue.messagers.length; }
  vue.chefs = chefsDe(camp, vue.chefs);
  { const ch = chateauPour(camp); if (ch) vue.chateau = ch; else delete vue.chateau; }
  try { const qp = peuplePourLaVue(verite, camp, (id) => secteurs.get(id)); if (qp.length) vue.peuple = { _: 'La colère des quartiers où vous avez des troupes ou que vous tenez : 0 à 6, et le camp qu\'elle vise. 4–5 : troubles ; 6 : émeute. « tenu » : vous y êtes seuls, vous pouvez y distribuer du grain, proclamer, pendre vos pillards.', quartiers: qp }; else delete vue.peuple; } catch { delete vue.peuple; }      // la colère des quartiers que ce camp voit (livret, chapitre 12)
  try { const RV = reglagesVivres(), cv = JSON.parse(JSON.stringify(verite)); poserVivres(cv, RV); const vv = vivresPourLaVue(cv, camp, RV, (id) => secteurs.get(id), (id) => [...(voisins.get(id) || [])]); if (vv) vue.vivres = vv; else delete vue.vivres; } catch { delete vue.vivres; }      // les vivres de ce camp, et d'eux seuls (livret, 14 bis)      // les lieux du château que ce camp connaît
  n.masques = verite.pions.filter((p) => p.camp === camp && p.pour_les_siens).length;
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
if (recales.length) console.log(`  ${recales.length} pion(s) recalé(s) au centre de leur secteur.`);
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
