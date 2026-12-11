// L'ACCALMIE, CALCULÉE — combien d'heures durera le prochain tour d'assaut (livret : « pas variable »).
//
// Jusqu'ici l'arbitre en décidait, avec la consigne « dans le doute : 1 » : en trois parties, aucun tour n'a duré plus
// d'une heure. Cet outil décide à sa place, sans jugement : il déroule les heures qui viennent sur une COPIE de la vérité,
// avec les seuls ordres déjà en cours, et regarde quand tombe la première chose qui demande un joueur ou un arbitre.
//
//   node outils/accalmie.mjs                 dit la durée du tour qui vient et pourquoi (n'écrit rien)
//   node outils/accalmie.mjs --ecrire        l'écrit dans partie.json (echelles.ville.duree_tour_heures et le « moment »)
//   WARGAME_RACINE : le dossier de la partie (par défaut celui de ce projet).
//
// Réglage : echelles/ville.json, phases.assaut.pas_variable — { auto: true, heures_permises: [1, 2, 3, 6] }.
//   auto absent ou false : l'outil ne fait rien (l'arbitre décide, comme avant).
// L'arbitre garde un frein : partie.json, echelles.ville.accalmie_max_heures (une arrivée, une heure dite, un signal qu'il
//   sait attendu). L'outil ne dépasse jamais ce nombre, et retire la clef une fois lue.
//
// La durée est la plus longue des heures permises qui tient dans TOUTES ces bornes :
//   1. le tour d'avant a été calme : ni arrêt du temps, ni tir, ni combat, ni troupe devant une porte (mj/evenements/tour-NN.json) ;
//      un guet qui attend une cible ou une personne qui se déplace ne comptent pas ;
//   2. la copie ne rencontre rien avant la fin : ni question, ni rencontre, ni tir, ni combat, ni face-à-face avec l'ennemi ;
//   3. le tour ne saute ni l'aube ni la tombée de la nuit : il s'arrête dessus au plus tard ;
//   4. le frein de l'arbitre.
// Un tour long reste sûr : outils/horloge-tour.mjs le coupe à l'heure ronde dès que quelqu'un se bat (« coupe au contact »).
// La sortie est UNE ligne de JSON : { heures, raison, bornes, ecrit }.
import { ASSAUT as ASSAUT_ACCALMIE, TIR as TIR_ACCALMIE } from './horloge-rencontres.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preparerTour } from './chronologie.mjs';
import { pairesDeTir, horsTirsInstalles } from './tirs-installes.mjs';
import { tourParEvenements } from './horloge-boucle.mjs';
import { dragonsEnVol } from './cavaliers.mjs';
import { HEURES_DE_JOUR, HEURES_PAR_JOUR } from './auto.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
// Les questions qui n'arrêtent pas le temps : une troupe devant une porte ou une bombarde qui tire, c'est déjà la bataille ;
// un guet (« couvrir par le tir, sans cible »), une personne qui se déplace, une lecture d'ordre ne le sont pas.
const COMPTE = (q) => !q.asynchrone || q.type === 'porte' || q.type === 'bombarde';
const EN_LETTRES = { 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six' };
function poser(dest, texte) {      // d'un coup : un lecteur ne voit jamais un fichier à moitié écrit
  const tmp = `${dest}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, texte);
  for (let i = 0; ; i++) { try { fs.renameSync(tmp, dest); return; } catch (e) { if (i >= 50) { fs.rmSync(tmp, { force: true }); throw e; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); } }
}

function phaseAssaut(racine) {
  const e = lireJson(path.join(racine, 'echelles', 'ville.json')) || lireJson(path.join(ICI, 'echelles', 'ville.json')) || lireJson(path.join(racine, 'regles.json')) || {};
  return e.phases?.assaut || {};
}
export function reglage(racine) { return phaseAssaut(racine).pas_variable || null; }

/** Le texte du moment sans sa durée (« … — une heure », « … — accalmie de trois heures »). */
export function momentNu(texte) {
  return String(texte || '').replace(/\s+—\s+(une heure|accalmie)[^—]*$/i, '');
}

/** Ce que le tour d'avant a vu : { arrets, regles } ou null si l'horloge par événements ne l'a pas joué. */
function tourDAvant(racine, tour) {
  const M = lireJson(path.join(racine, 'mj', 'evenements', `tour-${deux(tour - 1)}.json`));
  if (!M) return null;
  // un échange de tirs installé (les mêmes se tiraient déjà dessus au tour d'encore avant, sans bouger) ne trouble pas le calme
  const neufs = horsTirsInstalles(M.journal, pairesDeTir(lireJson(path.join(racine, 'mj', 'evenements', `tour-${deux(tour - 2)}.json`))), M.deplaces);
  return { arrets: (M.questions || []).filter(COMPTE).length, regles: neufs.length, tirs_installes: (M.journal || []).length - neufs.length, coupe: !!M.coupe, paires: pairesDeTir(M) };
}

/** La durée du tour qui vient. Ne modifie rien. `force` : calcule même si le réglage « auto » est éteint (pour les essais). */
export function calculer(racine, { force = false } = {}) {
  const partie = lireJson(path.join(racine, 'partie.json')), ech = partie?.echelles?.ville;
  if (!ech) return { heures: 1, raison: 'partie illisible', bornes: {} };
  if (ech.fin) return { heures: 1, raison: 'la partie est finie', bornes: {} };
  if (ech.phase !== 'assaut') return { heures: null, raison: `phase « ${ech.phase} » : sans objet`, bornes: {} };
  const R = reglage(racine), A = phaseAssaut(racine);
  if (!R || (!R.auto && !force)) return { heures: null, raison: 'pas variable automatique éteint (echelles/ville.json, phases.assaut.pas_variable.auto)', bornes: {} };
  const permises = [...new Set((R.heures_permises || [1, 2, 3, 6]).map(Number).filter((h) => h >= 1))].sort((a, b) => b - a);
  const max = permises[0] || 1, tour = ech.tour, bornes = {};
  const base = tour >= (A.duree_des_le_tour || 1) ? Number(A.duree_tour_heures) || 1 : 1;      // la durée ordinaire d'un tour d'assaut : jamais moins
  const rendre = (heures, raison) => ({ heures: Math.max(heures, base), raison, bornes, tour });
  if (max <= 1) return rendre(1, 'aucune durée longue permise');

  // 4. le frein de l'arbitre
  const frein = Number(ech.accalmie_max_heures);
  if (Number.isFinite(frein) && frein >= 1) bornes.arbitre = Math.floor(frein);

  // 1. le tour d'avant
  const avant = tourDAvant(racine, tour);
  if (avant) {
    const { paires: _p, ...pourMemoire } = avant; bornes.tour_d_avant = pourMemoire;
    if (avant.arrets || avant.regles || avant.coupe) return rendre(1, `le tour ${tour - 1} n'était pas calme (${avant.arrets} arrêt(s) du temps, ${avant.regles} tir(s) ou combat(s))`);
  }

  // 2. la copie : les heures qui viennent, avec les seuls ordres déjà en cours
  let P;
  try { P = preparerTour(racine, tour); } catch (e) { return rendre(1, `tour impossible à préparer (${e.message})`); }
  if (!P.moment?.heure) return rendre(1, 'heure du jour inconnue (ni horloge dans la vérité, ni moment lisible)');
  const carte = lireJson(path.join(ICI, 'donnees', 'secteurs.json')), types = lireJson(path.join(ICI, 'donnees', 'types-pions.json'));
  const catalogue = lireJson(path.join(racine, 'echelles', 'ville.json')) || lireJson(path.join(ICI, 'echelles', 'ville.json'));
  let premier = null;
  // LE FACE-À-FACE INSTALLÉ : deux troupes ennemies qui étaient déjà dans ce quartier à la fin du tour d'avant, et dont aucune
  // n'a d'ordre d'assaut ni de tir en cours. Elles se regardaient déjà : rien de neuf à décider, l'accalmie ne s'arrête pas
  // pour elles. Si l'une bouge ou attaque, la coupe au contact d'outils/horloge-tour.mjs rend la main aux joueurs.
  const ouEtait = Object.fromEntries((P.verite?.pions || []).map((p) => [p.id, p.secteur]));
  const offensifs = new Set();
  for (const x of P.ordres || []) { const o = x?.o || x; if (!(ASSAUT_ACCALMIE.has(o?.verbe?.id) || TIR_ACCALMIE.has(o?.verbe?.id))) continue; for (const id of [o.unite?.id, ...((o.bataille?.membres) || []).map((m) => m.id)].filter(Boolean)) offensifs.add(id); }
  const installe = (f) => [f.pion, ...(f.avec || [])].every((id) => ouEtait[id] === f.secteur && !offensifs.has(id));
  let installes = 0, tirsInstalles = 0;
  const pairesDAvant = avant?.paires || new Set();
  try {
    // heure par heure, comme outils/horloge-tour.mjs jouera le tour : une marche à plusieurs maillons s'y déroule comme en jeu
    const v = structuredClone(P.verite), r = { questions: [], journal: [], faces: [] };
    let minute = 0, etat = { vus: new Set() }, ordres = P.ordres;
    for (let b = 60; b <= 60 * max; b += 60) {
      const x = tourParEvenements({ verite: v, carte, types, ordres, horizon: b, moment: { ...P.moment, heures: max }, tour: P.tour, volsTraces: [...dragonsEnVol(P.tour, racine)] }, { catalogue, reprise: { minute, etat }, unArret: true });
      const neuves = (x.faces || []).filter((f) => !installe(f)); installes += (x.faces || []).length - neuves.length;
      const faits = horsTirsInstalles(x.journal, pairesDAvant, x.deplaces); tirsInstalles += x.journal.length - faits.length;
      r.questions.push(...x.questions); r.journal.push(...faits); r.faces.push(...neuves);
      if (!x.fini || faits.length || x.questions.some(COMPTE) || neuves.length) break;
      minute = x.minute; etat = x.etat; ordres = x.ordres;
    }
    const vus = [
      ...r.questions.filter(COMPTE).map((q) => ({ minute: q.minute, quoi: q.asynchrone ? `question (${q.type})` : `arrêt du temps (${q.type})` })),
      ...r.journal.map((j) => ({ minute: j.minute, quoi: j.type || 'rencontre' })),
      // deux ennemis face à face, sans ordre d'attaquer : personne ne se bat, mais les joueurs ont à en décider
      ...r.faces.map((f) => ({ minute: f.minute, quoi: 'face à face avec l\'ennemi' })),
    ].sort((a, b) => a.minute - b.minute);
    premier = vus[0] || null;
  } catch (e) { return rendre(1, `la copie n'a pas pu être déroulée (${e.message})`); }
  if (tirsInstalles) bornes.tirs_installes = tirsInstalles;      // l'échange de tirs qui dure : rejoué chaque heure, sans couper
  if (installes) bornes.faces_installees = installes;      // comptés pour mémoire : ils n'ont pas coupé l'accalmie
  bornes.premier_evenement = premier ? { minute: Math.round(premier.minute), quoi: premier.quoi } : null;
  const libres = premier ? Math.floor(Math.max(0, premier.minute) / 60) : max;

  // 3. ni l'aube ni la tombée de la nuit ne sont sautées
  const h = P.moment.heure, jusquAuSeuil = (h <= HEURES_DE_JOUR ? HEURES_DE_JOUR : HEURES_PAR_JOUR) - h + 1;
  bornes.heure = h; bornes.avant_aube_ou_nuit = jusquAuSeuil;

  const plafond = Math.min(libres, jusquAuSeuil, bornes.arbitre ?? max);
  const heures = permises.find((x) => x <= plafond) || 1;
  if (heures <= Math.max(1, base)) {
    const pourquoi = libres < 2 && premier ? `${premier.quoi} à la minute ${Math.round(premier.minute)}` : jusquAuSeuil < 2 ? (h <= HEURES_DE_JOUR ? 'la nuit tombe à la fin de cette heure' : 'l\'aube vient à la fin de cette heure') : 'frein de l\'arbitre';
    return rendre(1, pourquoi);
  }
  const borne = premier && heures === libres ? `jusqu'à ${premier.quoi}` : heures === jusquAuSeuil ? (h <= HEURES_DE_JOUR ? 'jusqu\'à la tombée de la nuit' : 'jusqu\'à l\'aube') : heures === bornes.arbitre ? 'jusqu\'au frein de l\'arbitre' : 'rien en vue';
  return rendre(heures, `accalmie de ${heures} heures : ${borne}`);
}

/** Écrit la durée dans partie.json. Rend le résultat de calculer, avec `ecrit`. */
export function ecrire(racine, options = {}) {
  const r = calculer(racine, options), f = path.join(racine, 'partie.json');
  if (r.heures == null) return { ...r, ecrit: false };
  const partie = lireJson(f), ech = partie?.echelles?.ville;
  if (!ech || ech.tour !== r.tour) return { ...r, ecrit: false, raison: `${r.raison} — le tour a changé pendant le calcul, rien n'est écrit` };
  ech.duree_tour_heures = r.heures;
  ech.moment = momentNu(ech.moment) + (r.heures > 1 ? ` — accalmie de ${EN_LETTRES[r.heures] || r.heures} heures` : ' — une heure');
  delete ech.accalmie_max_heures;
  poser(f, JSON.stringify(partie, null, 2) + '\n');
  try { fs.mkdirSync(path.join(racine, 'mj'), { recursive: true }); fs.appendFileSync(path.join(racine, 'mj', 'accalmie.jsonl'), JSON.stringify({ le: new Date().toISOString(), tour: r.tour, heures: r.heures, raison: r.raison, bornes: r.bornes }) + '\n'); } catch { /* le journal est un confort */ }
  return { ...r, ecrit: true };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), racine = process.env.WARGAME_RACINE || ICI, options = { force: a.includes('--force') };
  console.log(JSON.stringify(a.includes('--ecrire') ? ecrire(racine, options) : calculer(racine, options)));
}
