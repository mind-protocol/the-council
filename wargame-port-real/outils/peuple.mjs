// LE PEUPLE (livret, chapitre 12) — tenir la ville : les gestes d'un camp pour les habitants, et l'émeute.
//
// Chaque secteur a une colère de 0 à 6 et un camp tenu pour responsable (verite.secteurs[id].colere, .contre).
//
// LES TROIS GESTES ORDONNÉS — des ordres donnés à une troupe à pied ou à cheval, avec un quartier pour lieu ; l'horloge
// les joue seule quand la troupe y est (outils/horloge-suit.mjs), comme elle joue « Réquisitionner les vivres » :
//   - distribuer-grain  : des rations prises aux magasins du camp, puis à ses trains, puis à la réserve du donjon s'il
//     tient l'enceinte et qu'elle n'est pas coupée ; un geste de faveur ;
//   - proclamer         : 2d6, 8 ou plus ; réussie : un geste de faveur ; 4 ou moins : le geste profite à l'autre camp ;
//   - pendre-pillards   : seulement là où une troupe du camp a pillé (verite.secteurs[id].pillages) ; la colère tournée
//     contre ce camp baisse de 1, et la troupe fautive teste son moral.
// Les trois demandent que le camp TIENNE SEUL le quartier (tenant() de outils/vivres.mjs), et la limite du livret vaut
// pour eux : un seul geste compte par quartier et par tour (le même champ `faveur_au_tour` que resoudre.mjs faveur).
//
// LA FAVEUR (la même règle que resoudre.mjs, gesteDeFaveur) : le geste d'un camp fait d'abord baisser de 1 la colère
// tournée contre lui ; s'il n'y en a pas, il fait monter de 1 la colère contre l'autre camp.
//
// L'ÉMEUTE : aux comptes d'aube (outils/auto.mjs), un quartier à colère 6 fait naître sa foule (500, qualité 1, moral 6,
// mêlée 1, camp « peuple ») contre le camp tenu pour responsable. Elle RETOMBE de deux façons : dispersée au combat
// (la colère redescend à 5 : le quartier est maté, pas apaisé), ou rentrée chez elle dès que la colère du quartier est
// redescendue à 4 ou moins par des gestes. Une seule foule par quartier.
// L'ÉPUISEMENT (10 décembre, suggestion de l'analyste) : à l'aube, une foule qui ne s'est pas battue depuis l'aube
// précédente rentre chez elle, et la colère de son quartier d'origine redescend à 5, comme pour un quartier maté. La faim
// et la lassitude font ce que le grain ne peut plus faire : qui compte sur une émeute doit l'entretenir (la mener au combat).
//
// Ce que la vérité porte :
//   secteurs[id].pillages     [{ pion, camp, tour, pendu_au_tour? }]   qui a pillé ici (posé par l'arbitre : « piller »)
//   secteurs[id].faveur_au_tour, .apaise_au_jour, .proclame_au_jour { <camp>: jour }, .emeute_levee_au_tour
//   peuple.gestes             [{ tour, pion, camp, secteur, geste, … }]  ce que l'horloge a fait, pour le dossier
//   le pion de foule : id « foule-<secteur> », camp « peuple », ne_de, contre, cible
//
//   node outils/peuple.mjs comptes                          des comptes seulement, sans rien nommer (lecture seule)
//   node outils/peuple.mjs etat                             ARBITRE : la colère de chaque quartier, les foules, les pillages
//   node outils/peuple.mjs piller --pion X [--secteur Y] [--colere N]   ARBITRE : marque un pillage (colère +2 contre la troupe)
//   node outils/peuple.mjs geste <verbe> --camp X --secteur Y [--pion Z] [--tenu-depuis-avant]   ARBITRE : le geste, pour un ordre en phrases
//   node outils/peuple.mjs emeutes                          ARBITRE : fait naître et retomber les foules tout de suite
//   WARGAME_RACINE : le dossier de la partie.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGLAGES as REGLAGES_VIVRES, lireReglages as reglagesVivres, initialiser, tenant, domine, enceinteCoupee, trainValide } from './vivres.mjs';
import { alea, testerMoral } from './horloge-combat.mjs';
import { ficheDe, familleDe, enEtat } from './horloge-rencontres.mjs';
import { faveurPour, monterContre } from './colere.mjs';
import { chaire as chaireDuSeptuaire } from './septuaire.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export const REGLAGES = {
  emeute_auto: true,              // les comptes d'aube font naître et retomber les foules
  proclamation_seuil: 8,          // 2d6 : à ce total ou plus, la proclamation porte
  proclamation_bevue: 4,          // à ce total ou moins, elle se retourne contre le camp
  proclamations_par_jour: 0,      // par quartier et par camp ; 0 = sans limite (10 décembre) : reste la limite d'un geste par heure
  qualite_disciplinee: 3,         // une troupe « disciplinée » : cette qualité ou plus
  pillage_colere: 2,              // ce qu'un pillage ajoute à la colère, contre la troupe
  colere_emeute: 6,               // à ce niveau, la foule se lève
  foule_effectif: 500,
  foule_rentre_a: 4,              // colère redescendue à ce niveau ou moins : la foule rentre chez elle
  colere_apres_dispersion: 5,     // une foule dispersée au combat laisse la colère à ce niveau au plus
  epuisement_foule: true,         // à l'aube, une foule qui ne s'est pas battue depuis l'aube précédente rentre chez elle
  colere_apres_epuisement: 5,     // et laisse la colère de son quartier à ce niveau au plus
  geste_pres_foule_m: 200,        // un geste fait à cette distance d'une foule debout compte aussi dans son quartier d'origine
};
export function lireReglages(racine = process.env.WARGAME_RACINE || ICI) {
  const e = lireOuNul(path.join(racine, 'echelles', 'ville.json')) || lireOuNul(path.join(ICI, 'echelles', 'ville.json')) || {};
  return { ...REGLAGES, ...(e.peuple && typeof e.peuple === 'object' ? e.peuple : {}) };
}

const CAMPS = ['noirs', 'verts'];
const AUTRE = { noirs: 'verts', verts: 'noirs' };
const d6 = (rng) => 1 + Math.floor(rng() * 6);
/** Un quartier où il y a des habitants à contenter : ni l'eau, ni la campagne. */
const habite = (c) => !!c && c.nature !== 'eau' && c.nature !== 'campagne';
const journal = (verite, ligne) => { ((verite.peuple ??= {}).gestes ??= []).push(ligne); return ligne; };

/**
 * Un geste a-t-il déjà compté CETTE HEURE dans ce quartier ? Le livret disait « par tour » quand un tour valait une heure ;
 * un tour d'accalmie en vaut deux, trois ou six, et trois heures de distribution ne valaient qu'une. `heure` : le rang de
 * l'heure dans le tour, 0 pour la première. Un tour d'une heure se comporte comme avant.
 */
export const gesteDejaCompte = (verite, id, tour, heure = 0) => { const s = verite.secteurs?.[id]; return tour != null && s?.faveur_au_tour === tour && (s.faveur_a_l_heure ?? 0) === (heure || 0); };
const marquerGeste = (s, tour, heure = 0) => { if (tour != null) { s.faveur_au_tour = tour; s.faveur_a_l_heure = heure || 0; } };

/**
 * LA FAVEUR. Le geste d'un camp : la colère tournée contre lui baisse de 1 ; s'il n'y en a pas, elle monte de 1 contre
 * l'autre. `seulementContre` : le geste ne fait que baisser la colère tournée contre ce camp (pendre ses pillards).
 * Rend { ok, effet: 'baisse' | 'monte' | 'rien', avant, colere, contre } ou { erreur }. Modifie la vérité.
 */
export function faveur(verite, id, camp, { tour = null, heure = 0, seulementContre = false } = {}) {
  const s = verite.secteurs?.[id], autre = AUTRE[camp];
  if (!s || !autre) return { erreur: 'quartier ou camp inconnu' };
  if (gesteDejaCompte(verite, id, tour, heure)) return { erreur: 'un geste a déjà compté cette heure dans ce quartier' };
  marquerGeste(s, tour, heure);
  const f = faveurPour(s, camp, { seulementContre });      // la même règle que partout (outils/colere.mjs)
  return { ok: true, effet: f.effet, avant: f.avant, colere: f.colere, contre: f.contre };
}

const verifier = (verite, camp, id, secteur, tour, heure = 0) => {
  const c = secteur(id), s = verite.secteurs?.[id];
  if (!AUTRE[camp]) return 'camp inconnu';
  if (!c || !s || !habite(c)) return 'il n\'y a pas d\'habitants ici : le geste se fait dans un quartier de la ville ou d\'un faubourg';
  // tenir SEUL n'est plus demandé : il suffit de DOMINER le quartier (seul, ou à quatre contre un — outils/vivres.mjs, domine)
  if (domine(verite, id) !== camp) return 'ce camp ne domine pas ce quartier : l\'ennemi y est en force (il faut y être seul, ou à quatre contre un), ou le quartier est à l\'autre';
  if (gesteDejaCompte(verite, id, tour, heure)) return 'un geste a déjà compté cette heure dans ce quartier';
  return null;
};

/** Ce qu'un camp peut donner tout de suite : magasins, trains, et la réserve du donjon s'il tient l'enceinte non coupée. */
export function rationsADonner(verite, camp, R = REGLAGES_VIVRES, voisins = () => []) {
  const magasins = verite.vivres?.magasins?.[camp] || 0;
  const trains = (verite.pions || []).filter((p) => p.camp === camp && trainValide(p));
  const donjon = tenant(verite, R.enceinte) === camp && !enceinteCoupee(verite, camp, R, voisins) ? verite.vivres?.donjon?.rations || 0 : 0;
  return { magasins, trains, des_trains: trains.reduce((n, p) => n + (p.rations || 0), 0), donjon };
}

/** DISTRIBUER DU GRAIN. Rend { ok, rations, pris: { magasins, trains, donjon }, effet, colere, contre } ou { erreur }. */
export function distribuerGrain(verite, camp, id, { tour = null, heure = 0, jour = null, secteur, voisins = () => [], R = REGLAGES_VIVRES } = {}) {
  initialiser(verite, R);
  const non = verifier(verite, camp, id, secteur, tour, heure);
  if (non) return { erreur: non };
  if ((verite.secteurs[id].feu || 0) >= 3) return { erreur: 'ce quartier est embrasé : il n\'y a plus personne à nourrir' };
  const n = R.distribution_rations ?? 300, D = rationsADonner(verite, camp, R, voisins);
  if (D.magasins + D.des_trains + D.donjon < n) return { erreur: `ce camp n'a pas les rations : il en faut ${n}, il en a ${D.magasins + D.des_trains + D.donjon} à donner` };
  let reste = n; const pris = { magasins: 0, trains: 0, donjon: 0 };
  pris.magasins = Math.min(reste, D.magasins); verite.vivres.magasins[camp] = D.magasins - pris.magasins; reste -= pris.magasins;
  for (const t of D.trains) { if (!reste) break; const p = Math.min(reste, t.rations || 0); t.rations -= p; pris.trains += p; reste -= p; }
  if (reste) { pris.donjon = Math.min(reste, D.donjon); verite.vivres.donjon.rations -= pris.donjon; reste -= pris.donjon; }
  const f = faveur(verite, id, camp, { tour, heure });
  if (jour != null) verite.secteurs[id].apaise_au_jour = jour;
  return { ok: true, rations: n, pris, effet: f.effet, avant: f.avant, colere: f.colere, contre: f.contre, magasins: verite.vivres.magasins[camp] };
}

/**
 * FAIRE UNE PROCLAMATION. 2d6 ; +1 si une troupe disciplinée du camp tient le quartier depuis le tour d'avant
 * (`tenu_depuis_avant`), −1 si le quartier brûle ou a brûlé. Seuil ou plus : un geste de faveur ; bévue ou moins : le
 * geste profite à l'autre camp ; entre les deux : rien. `rng` : le hasard de cet événement (semé, comme l'horloge).
 */
export function proclamer(verite, camp, id, { tour = null, heure = 0, jour = null, secteur, tenu_depuis_avant = false, rng = null, RP = REGLAGES } = {}) {
  const non = verifier(verite, camp, id, secteur, tour, heure);
  if (non) return { erreur: non };
  const s = verite.secteurs[id], faites = (s.proclame_au_jour ??= {});
  if (RP.proclamations_par_jour > 0 && jour != null && faites[camp]?.jour === jour && faites[camp].n >= RP.proclamations_par_jour) return { erreur: `ce camp a déjà fait sa proclamation dans ce quartier aujourd'hui (${RP.proclamations_par_jour} par jour)` };
  if (jour != null) faites[camp] = { jour, n: (faites[camp]?.jour === jour ? faites[camp].n : 0) + 1 };
  const mods = [];
  if (tenu_depuis_avant) mods.push([1, 'une troupe disciplinée tient le quartier depuis le tour d\'avant']);
  if ((s.feu || 0) > 0 || s.a_brule) mods.push([-1, 'le quartier a brûlé']);
  rng ||= alea(`${tour}|proclamer|${camp}|${id}` + (heure ? `|h${heure}` : ''));
  const des = [d6(rng), d6(rng)], total = des[0] + des[1] + mods.reduce((n, m) => n + m[0], 0);
  const issue = total >= RP.proclamation_seuil ? 'réussie' : total <= RP.proclamation_bevue ? 'bévue' : 'sans effet';
  // l'essai a compté : qu'elle porte ou non, plus aucun geste ne compte ce tour dans ce quartier
  let f;
  if (issue === 'réussie') { f = faveur(verite, id, camp, { tour, heure }); if (jour != null) s.apaise_au_jour = jour; }
  else if (issue === 'bévue') f = faveur(verite, id, AUTRE[camp], { tour, heure });
  else { marquerGeste(s, tour, heure); f = { effet: 'rien', avant: s.colere || 0, colere: s.colere || 0, contre: s.contre || null }; }
  return { ok: true, issue, des, mods, total, effet: f.effet, avant: f.avant, colere: f.colere, contre: f.contre };
}

/** Marque un pillage (l'arbitre, quand une troupe pille) : colère +2 contre elle, et la trace qui permettra de pendre. */
export function marquerPillage(verite, id, pionId, { tour = null, colere = REGLAGES.pillage_colere } = {}) {
  const s = verite.secteurs?.[id], p = (verite.pions || []).find((x) => x.id === pionId);
  if (!s || !p || !AUTRE[p.camp]) return { erreur: 'quartier inconnu, ou troupe qui n\'est à aucun des deux camps' };
  const c = monterContre(s, colere, p.camp);      // le compte signé (outils/colere.mjs) : le pillage retire d'abord à la colère contre l'autre camp
  (s.pillages ??= []).push({ pion: p.id, camp: p.camp, tour });
  return { ok: true, avant: c.avant, avant_contre: c.avant_contre, colere: c.colere, contre: c.contre };
}
/** Les pillages d'un camp dans un quartier dont les coupables n'ont pas encore été pendus. */
export const pillagesImpunis = (verite, id, camp) => (verite.secteurs?.[id]?.pillages || []).filter((x) => x.camp === camp && x.pendu_au_tour == null);

/**
 * PENDRE LES PILLARDS. Seulement là où une troupe du camp a pillé. La colère tournée contre ce camp baisse de 1 (rien
 * d'autre : on ne gagne pas la ville en pendant ses propres hommes), et chaque troupe fautive encore en état teste son moral.
 */
export function pendrePillards(verite, camp, id, { tour = null, heure = 0, jour = null, secteur, types = null, rng = null } = {}) {
  const non = verifier(verite, camp, id, secteur, tour, heure);
  if (non) return { erreur: non };
  const dus = pillagesImpunis(verite, id, camp);
  if (!dus.length) return { erreur: 'aucune troupe de ce camp n\'a pillé ce quartier (ou les coupables sont déjà pendus)' };
  const f = faveur(verite, id, camp, { tour, heure, seulementContre: true });
  for (const x of dus) x.pendu_au_tour = tour ?? true;
  if (jour != null) verite.secteurs[id].apaise_au_jour = jour;
  const tests = [];
  for (const pid of [...new Set(dus.map((x) => x.pion))]) {
    const p = (verite.pions || []).find((x) => x.id === pid);
    if (!p || !(p.effectif > 0) || p.moral === undefined || ['rendu', 'en déroute', 'détruite', 'hors jeu', 'pris'].includes(p.etat)) continue;
    if (!types) { tests.push({ pion: pid, issue: 'à tester' }); continue; }
    tests.push({ pion: pid, issue: testerMoral(types, p, {}, rng || alea(`${tour}|pendre|${id}|${pid}`)), moral: p.moral });
  }
  return { ok: true, effet: f.effet, avant: f.avant, colere: f.colere, contre: f.contre, fautives: tests };
}

// ------------------------------------------------------------------ l'émeute
const idFoule = (id) => `foule-${id}`;
/** La foule née de ce quartier par le moteur (jamais celle que l'arbitre a posée à la main). */
export const fouleDe = (verite, id) => (verite.pions || []).find((p) => p.camp === 'peuple' && p.ne_de === id) || null;
const fouleDebout = (p) => !!p && p.effectif > 0 && p.secteur && !['rendu', 'en déroute', 'détruite', 'hors jeu'].includes(p.etat) && !/dispers|hors jeu|rentr/i.test(p.posture || '');
/** Une foule posée à la main par l'arbitre pour ce quartier : le moteur n'en lève pas une seconde. */
const fouleALaMain = (verite, id) => (verite.pions || []).some((p) => p.camp === 'peuple' && !p.ne_de && (p.id === idFoule(id) || p.secteur === id) && fouleDebout(p));

/** La troupe du camp fautif la plus proche : dans le quartier, sinon chez ses voisins. */
export function ciblePlusProche(verite, id, camp, { secteur, voisins = () => [], types = null } = {}) {
  const c = secteur(id)?.centre || [0, 0];
  const debout = (p) => p.camp === camp && p.secteur && (types ? enEtat(types, p) && familleDe(types, p.type) !== 'defenses' : p.effectif > 0 && !p.a_bord_de && !p.nefs && p.type !== 'train' && !['rendu', 'en déroute', 'détruite', 'hors jeu', 'pris'].includes(p.etat));
  const loin = (p) => (Number.isFinite(p.x) && Number.isFinite(p.y) ? Math.hypot(p.x - c[0], p.y - c[1]) : (() => { const k = secteur(p.secteur)?.centre; return k ? Math.hypot(k[0] - c[0], k[1] - c[1]) : 1e9; })());
  const dans = (ids) => (verite.pions || []).filter((p) => debout(p) && ids.includes(p.secteur)).sort((a, b) => loin(a) - loin(b) || (a.id < b.id ? -1 : 1))[0] || null;
  return dans([id]) || dans(voisins(id) || []);
}

/**
 * LES FOULES, aux comptes d'aube. D'abord celles qui retombent, puis celles qui se lèvent. Modifie la vérité.
 * `sortie` : { dire, changer, ensuite }. Rend { nees: [ids], retombees: [{ id, comment }], passes: [secteurs] }.
 */
export function emeutes(verite, { tour = null, jour = null, secteur, voisins = () => [], types = null, RP = REGLAGES, sortie = {}, aube = false } = {}) {
  const dire = sortie.dire || (() => {}), changer = sortie.changer || (() => {}), ensuite = sortie.ensuite || (() => {});
  const res = { nees: [], retombees: [], passes: [] };
  // l'aube précédente (le tour où ce compte a tourné la dernière fois) : on la note, et on la lit pour l'épuisement
  const peuple = (verite.peuple ||= {}), aubePrecedente = aube ? peuple.aube_au_tour ?? null : null;
  if (aube && tour != null) peuple.aube_au_tour = tour;
  // 0. une foule qui a perdu son quartier d'origine (ne_de effacé en route) : il se relit dans son id « foule-<secteur> »
  for (const p of (verite.pions || []).filter((x) => x.camp === 'peuple' && !x.ne_de && !x.retombee && /^foule-/.test(x.id || ''))) {
    const o = p.id.slice('foule-'.length);
    if (verite.secteurs?.[o] && secteur(o)) { p.ne_de = o; changer(`${p.nom} : quartier d'origine relu dans son id (${o})`); }
  }
  // 1. ce qui retombe
  for (const p of (verite.pions || []).filter((x) => x.camp === 'peuple' && x.ne_de && !x.retombee)) {
    const s = verite.secteurs?.[p.ne_de];
    if (!s) continue;
    if (!fouleDebout(p)) {      // dispersée au combat : le quartier est maté, pas apaisé
      const avant = s.colere || 0; s.colere = Math.min(avant, RP.colere_apres_dispersion);
      Object.assign(p, { retombee: 'dispersée', retombee_au_tour: tour, posture: 'dispersée, hors jeu', etat: 'hors jeu' }); delete p.cible; delete s.emeute_levee_au_tour;
      changer(`${p.nom} : dispersée au combat, l'émeute est finie ; colère de ${p.ne_de} ${avant} → ${s.colere}`);
      // LA NOUVELLE DU SANG (réglage du 10 décembre) : la ville apprend qu'on a chargé la foule. +1 contre le camp qui l'a
      // dispersée (celui qu'elle combattait) dans les seuls quartiers voisins dans les murs, une fois par foule. La nouvelle
      // seule ne porte aucun quartier au-delà de 5 : elle rend les alentours prêts à se lever, elle ne lève pas de foule elle-même.
      const coupable = p.contre || null;
      if (coupable && !p.nouvelle_sue_au_tour) {
        p.nouvelle_sue_au_tour = tour;
        let n = 0;
        for (const id of new Set(voisins(p.ne_de) || [])) {
          const q = verite.secteurs?.[id];
          const c = secteur(id);
          if (id === p.ne_de || !c || !c.dedans || c.nature !== 'ville' || !q) continue;
          if ((q.colere || 0) >= 5 && q.contre === coupable) continue;      // déjà à 5 ou plus contre lui : la nouvelle n'y ajoute rien
          monterContre(q, 1, coupable);
          if (q.contre === coupable && (q.colere || 0) > 5) q.colere = 5;
          n++;
        }
        if (n) {
          changer(`LA NOUVELLE DU SANG GAGNE LES QUARTIERS VOISINS — ${p.nom} chargée et dispersée : colère +1 contre les ${coupable} dans ${n} quartier(s) voisin(s) dans les murs (jamais au-delà de 5 par la nouvelle seule)`);
          ensuite(`dis dans le compte rendu des ${coupable} que la ville sait qu'on a chargé la foule de ${p.ne_de}, et qu'elle gronde.`);
        }
      }
      res.retombees.push({ id: p.id, comment: 'dispersée' });
    } else if (aube && RP.epuisement_foule && (p.levee_au_tour ?? -1) !== tour
      && !(Math.max(p.combat_au_tour ?? -1, p.combat_arbitre_au_tour ?? -1) >= (aubePrecedente ?? p.levee_au_tour ?? Infinity))) {
      // ÉPUISÉE : pas un combat depuis l'aube précédente (depuis sa levée, la première fois) ; le quartier est maté, pas apaisé
      const avant = s.colere || 0; s.colere = Math.min(avant, RP.colere_apres_epuisement);
      Object.assign(p, { retombee: 'épuisée', retombee_au_tour: tour, posture: 'épuisée, rentrée chez elle, hors jeu', etat: 'hors jeu' }); delete p.cible; delete s.emeute_levee_au_tour;
      changer(`${p.nom} : pas un combat depuis l'aube précédente, la faim et la lassitude la renvoient chez elle ; colère de ${p.ne_de} ${avant} → ${s.colere}`);
      ensuite(`la foule de ${p.ne_de} s'est épuisée et rentre chez elle : dis-le aux camps qui la voyaient.`);
      res.retombees.push({ id: p.id, comment: 'épuisée' });
    } else if ((s.colere || 0) <= RP.foule_rentre_a) {      // la colère est redescendue : elle rentre chez elle
      Object.assign(p, { retombee: 'rentrée', retombee_au_tour: tour, posture: 'rentrée chez elle, hors jeu', etat: 'hors jeu' }); delete p.cible; delete s.emeute_levee_au_tour;
      changer(`${p.nom} : la colère de ${p.ne_de} est redescendue à ${s.colere || 0}, la foule rentre chez elle`);
      ensuite(`la foule de ${p.ne_de} s'est dispersée d'elle-même : dis-le aux camps qui la voyaient.`);
      res.retombees.push({ id: p.id, comment: 'rentrée' });
    }
  }
  // 2. ce qui se lève
  for (const [id, s] of Object.entries(verite.secteurs || {})) {
    if ((s.colere || 0) < RP.colere_emeute || !AUTRE[s.contre] || !habite(secteur(id))) continue;
    const deja = fouleDe(verite, id);
    if ((deja && fouleDebout(deja) && !deja.retombee) || fouleALaMain(verite, id) || s.emeute_levee_au_tour != null) continue;      // une seule foule par quartier
    const cible = ciblePlusProche(verite, id, s.contre, { secteur, voisins, types });
    if (!cible) {
      res.passes.push(id);
      ensuite(`ÉMEUTE à ${id} contre les ${s.contre}, qui n'ont aucune troupe dans le quartier ni chez ses voisins : les habitants passent aux ${AUTRE[s.contre]} (chapitre 12) — une porte de la ville de ce quartier qu'aucune troupe ne garde leur est ouverte, et toute milice des ${s.contre} qui y revient teste son moral à −2.`);
      continue;
    }
    const c = secteur(id), [x, y] = c?.centre || [0, 0];
    const neuve = { id: idFoule(id), nom: `Foule de ${c?.nom || id}`, type: 'milice-urbaine', chef: 'personne', effectif: RP.foule_effectif, effectif_depart: RP.foule_effectif,
      ecarts: { nom: 'Foule en émeute', qualite: 1, moral: 6, melee: 1, protection: 1, rupture_pct: 15, tir: { force: 0, portee_m: 0 } },
      notes: `Émeute levée par le moteur à l'aube${jour != null ? ` du jour ${jour}` : ''} (colère ${s.colere} contre les ${s.contre}). N'obéit à aucun camp.`,
      camp: 'peuple', joueur: null, x, y, secteur: id, lieu: `dans les rues de ${c?.nom || id}`, posture: 'attroupée, houleuse', a_bord_de: null, moral: 6, fatigue: 0, etat: 'en ordre',
      ne_de: id, contre: s.contre, cible: cible.id, levee_au_tour: tour };
    if (deja) { for (const k of Object.keys(deja)) delete deja[k]; Object.assign(deja, neuve); } else (verite.pions ||= []).push(neuve);
    s.emeute_levee_au_tour = tour ?? 0;
    changer(`ÉMEUTE à ${id} : ${neuve.nom} se lève (${RP.foule_effectif}, qualité 1, moral 6, mêlée 1) contre les ${s.contre}`);
    ensuite(`${neuve.nom} (${neuve.id}) attaque ${cible.nom || cible.id} (${cible.id}), la troupe des ${s.contre} la plus proche${cible.secteur !== id ? `, à ${cible.secteur}` : ''} : au tour qui vient, mène-la au contact et résous le combat, la foule attaquante. Dis l'émeute aux deux camps qui la voient. Elle retombe dispersée au combat, ou dès que la colère du quartier est redescendue à ${RP.foule_rentre_a} ou moins.`);
    res.nees.push(neuve.id);
  }
  if (!res.nees.length && !res.retombees.length && !res.passes.length) dire('  peuple : aucune émeute ne se lève ni ne retombe');
  return res;
}

/** Après un geste : si la colère du quartier est redescendue assez, sa foule rentre chez elle tout de suite. */
export function retomberApresGeste(verite, id, { tour = null, RP = REGLAGES } = {}) {
  const p = fouleDe(verite, id), s = verite.secteurs?.[id];
  if (!p || p.retombee || !fouleDebout(p) || !s || (s.colere || 0) > RP.foule_rentre_a) return null;
  Object.assign(p, { retombee: 'rentrée', retombee_au_tour: tour, posture: 'rentrée chez elle, hors jeu', etat: 'hors jeu' }); delete p.cible; delete s.emeute_levee_au_tour;
  return p.id;
}

/**
 * Un geste ordonné, joué par l'horloge : fait le geste, l'écrit au journal du peuple (verite.peuple.gestes), fait
 * rentrer la foule s'il y a lieu. `verbe` : distribuer-grain | proclamer | pendre-pillards. Rend le résultat du geste.
 */
export const GESTES = { 'distribuer-grain': 'grain distribué', proclamer: 'proclamation', 'pendre-pillards': 'pillards pendus' };
export function jouerGeste(verite, verbe, { pion, camp, quartier: id, tour = null, heure = 0, jour = null, secteur, voisins = () => [], types = null, tenu_depuis_avant = false, R = REGLAGES_VIVRES, RP = REGLAGES } = {}) {
  const q = verbe === 'distribuer-grain' ? (R.actif === false ? { erreur: 'les vivres sont éteints' } : distribuerGrain(verite, camp, id, { tour, heure, jour, secteur, voisins, R }))
    : verbe === 'proclamer' ? proclamer(verite, camp, id, { tour, heure, jour, secteur, tenu_depuis_avant, RP })
    : verbe === 'pendre-pillards' ? pendrePillards(verite, camp, id, { tour, heure, jour, secteur, types })
    : { erreur: 'geste inconnu' };
  if (q.erreur) return q;
  // LA CHAIRE DU VIEUX SEPTUAIRE : une proclamation réussie faite depuis l'enclos, par le camp qui le tient, porte aussi dans
  // les quartiers voisins (outils/septuaire.mjs)
  if (verbe === 'proclamer' && q.issue === 'réussie') { try { const ch = chaireDuSeptuaire(verite, (verite.pions || []).find((x) => x.id === pion), camp, { tour, heure, jour, faveur, types }); if (ch) q.chaire = ch; } catch { /* pas de plan du septuaire */ } }
  // LA FOULE À PORTÉE (réglage du 10 décembre) : le pain ou la proclamation se donnent devant la foule elle-même. Le geste
  // compte aussi sur la colère de son quartier d'origine, une fois par heure dans ce quartier, avec le même effet (une
  // bévue profite à l'autre camp) ; la foule rentre chez elle si cette colère tombe à 4 ou moins.
  const foules = [];
  if (verbe === 'distribuer-grain' || (verbe === 'proclamer' && (q.issue === 'réussie' || q.issue === 'bévue'))) {
    const qui = verbe === 'proclamer' && q.issue === 'bévue' ? AUTRE[camp] : camp, P = (verite.pions || []).find((x) => x.id === pion);
    const portee = RP.geste_pres_foule_m ?? 200;
    if (P && Number.isFinite(P.x) && Number.isFinite(P.y)) for (const f of (verite.pions || []).filter((x) => x.camp === 'peuple' && x.ne_de && x.ne_de !== id && !x.retombee && fouleDebout(x) && Number.isFinite(x.x) && Number.isFinite(x.y) && Math.hypot(x.x - P.x, x.y - P.y) <= portee)) {
      const o = f.ne_de;
      if (foules.some((x) => x.secteur === o) || gesteDejaCompte(verite, o, tour, heure)) continue;
      const r = faveur(verite, o, qui, { tour, heure });
      if (r.erreur) continue;
      const rent = retomberApresGeste(verite, o, { tour, RP });
      foules.push({ foule: f.id, secteur: o, effet: r.effet, avant: r.avant, colere: r.colere, contre: r.contre, ...(rent ? { rentree: rent } : {}) });
    }
  }
  const rentree = retomberApresGeste(verite, id, { tour, RP });
  journal(verite, { tour, ...(heure ? { heure: heure + 1 } : {}), pion, camp, secteur: id, geste: verbe, ...(q.rations ? { rations: q.rations } : {}), ...(q.issue ? { issue: q.issue, total: q.total } : {}), effet: q.effet, avant: q.avant, colere: q.colere, contre: q.contre,
    ...(q.fautives ? { fautives: q.fautives } : {}), ...(q.chaire ? { chaire: q.chaire } : {}), ...(rentree ? { foule_rentree: rentree } : {}), ...(foules.length ? { foules } : {}) });
  return { ...q, foule_rentree: rentree, ...(foules.length ? { foules } : {}) };
}

/** La phrase du dossier de l'arbitre pour un geste fait. `nom(id)` : le nom d'un pion. */
export function ligneDuDossier(g, nom = (id) => id) {
  const col = `colère du quartier ${g.avant} → ${g.colere}${g.contre ? ` contre les ${g.contre}` : ''}`;
  const tete = `${nom(g.pion)} à ${g.secteur}`;
  const queue = (g.foule_rentree ? ' ; la foule rentre chez elle' : '')
    + (g.foules || []).map((f) => ` ; devant ${nom(f.foule)}, colère de ${f.secteur} ${f.avant} → ${f.colere}${f.rentree ? ', elle rentre chez elle' : ''}`).join('');
  if (g.geste === 'distribuer-grain') return `🍞 ${tete} : ${g.rations} rations distribuées par les ${g.camp} ; ${col}${queue}`;
  if (g.geste === 'proclamer') return `📜 ${tete} : proclamation des ${g.camp} — ${g.issue} (${g.total}) ; ${col}${queue}`;
  return `🪢 ${tete} : pillards pendus par les ${g.camp} ; ${col}${(g.fautives || []).length ? ` ; moral des fautives : ${g.fautives.map((f) => `${nom(f.pion)} ${f.issue}`).join(', ')}` : ''}${queue}`;
}

/** Ce qu'un camp sait de la ville : pour sa vue. La colère de chaque quartier où il a des troupes, ou qu'il tient. */
export function pourLaVue(verite, camp, secteur) {
  const L = [];
  for (const [id, s] of Object.entries(verite.secteurs || {})) {
    if (!habite(secteur(id))) continue;
    const present = (verite.pions || []).some((p) => p.camp === camp && p.secteur === id && p.effectif > 0);
    if (!present && tenant(verite, id) !== camp) continue;
    L.push({ id, nom: secteur(id)?.nom || id, colere: s.colere || 0, contre: s.colere ? s.contre || null : null,
      etat: (s.colere || 0) >= 6 ? 'émeute' : (s.colere || 0) >= 4 ? 'troubles' : 'calme', tenu: domine(verite, id) === camp,
      pillards_a_pendre: pillagesImpunis(verite, id, camp).length > 0 });
  }
  return L;
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const racine = process.env.WARGAME_RACINE || ICI, fV = path.join(racine, 'etat', 'verite.json');
  const verite = lireOuNul(fV), carte = lireOuNul(path.join(ICI, 'donnees', 'secteurs.json')), types = lireOuNul(path.join(ICI, 'donnees', 'types-pions.json'));
  if (!verite || !carte) { console.error('vérité ou carte illisible'); process.exit(1); }
  const fiches = new Map(carte.secteurs.map((s) => [s.id, s])), secteur = (id) => fiches.get(id), RP = lireReglages(racine);
  const voisins = (id) => (carte.liens || []).filter((l) => l.de === id || l.vers === id).map((l) => (l.de === id ? l.vers : l.de));
  const tour = lireOuNul(path.join(racine, 'partie.json'))?.echelles?.ville?.tour ?? null;
  const ecrire = () => { const tmp = `${fV}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(verite, null, 2) + '\n'); fs.renameSync(tmp, fV); };
  const S = Object.entries(verite.secteurs || {});
  if (a[0] === 'comptes') {
    console.log(`émeutes par le moteur ${RP.emeute_auto ? 'allumées' : 'éteintes'} ; quartiers en troubles (4–5) : ${S.filter(([, s]) => s.colere >= 4 && s.colere < 6).length} ; en émeute (6) : ${S.filter(([, s]) => s.colere >= 6).length} ; foules debout : ${(verite.pions || []).filter((p) => p.camp === 'peuple' && fouleDebout(p)).length} ; gestes faits par l'horloge : ${(verite.peuple?.gestes || []).length}.`);
  } else if (a[0] === 'etat') {
    for (const [id, s] of S) if ((s.colere || 0) > 0 || (s.pillages || []).length) console.log(`${id} : colère ${s.colere || 0}${s.contre ? ` contre les ${s.contre}` : ''} ; tenu par ${tenant(verite, id) || 'personne'}${(s.pillages || []).length ? ` ; pillages : ${s.pillages.map((x) => `${x.pion}${x.pendu_au_tour != null ? ' (pendus)' : ''}`).join(', ')}` : ''}`);
    for (const p of (verite.pions || []).filter((x) => x.camp === 'peuple')) console.log(`foule ${p.id} : ${p.effectif} à ${p.secteur}, ${p.posture || ''}${p.cible ? `, vise ${p.cible}` : ''}`);
  } else if (a[0] === 'piller') {
    const p = (verite.pions || []).find((x) => x.id === val('--pion'));
    if (!p) { console.error('--pion <id>'); process.exit(1); }
    const r = marquerPillage(verite, val('--secteur') || p.secteur, p.id, { tour, colere: val('--colere') != null ? Number(val('--colere')) : RP.pillage_colere });
    if (r.erreur) { console.error(r.erreur); process.exit(1); }
    ecrire(); console.log(`pillage marqué : colère ${r.avant} → ${r.colere} contre les ${r.contre} ; ce camp pourra y « pendre les pillards »`);
  } else if (a[0] === 'geste') {      // pour un ordre en phrases : le même geste que celui que l'horloge joue
    const camp = val('--camp'), id = val('--secteur');
    if (!(a[1] in GESTES) || !CAMPS.includes(camp) || !id) { console.error('geste distribuer-grain|proclamer|pendre-pillards --camp noirs|verts --secteur <id> [--pion <id>] [--heure N : la Nième heure du tour, un geste compte par quartier et par heure]'); process.exit(1); }
    const la = (verite.pions || []).filter((p) => p.camp === camp && p.secteur === id && p.effectif > 0);
    const reglee = (p) => ((types ? ficheDe(types, p).qualite : null) ?? 3) >= RP.qualite_disciplinee;
    const g = jouerGeste(verite, a[1], { pion: val('--pion') || la[0]?.id || null, camp, quartier: id, tour, heure: Math.max(0, (Number(val('--heure')) || 1) - 1), jour: verite.horloge?.jour ?? null, secteur, voisins, types, tenu_depuis_avant: a.includes('--tenu-depuis-avant') && la.some(reglee), R: reglagesVivres(racine), RP });
    if (g.erreur) { console.error(`${GESTES[a[1]]} : refusé — ${g.erreur}`); process.exit(1); }
    ecrire(); console.log(ligneDuDossier(verite.peuple.gestes.at(-1), (x) => (verite.pions || []).find((p) => p.id === x)?.nom || x || 'une troupe'));
  } else if (a[0] === 'emeutes') {
    const lignes = [], note = (t) => lignes.push(t);
    emeutes(verite, { tour, jour: verite.horloge?.jour ?? null, secteur, voisins, types, RP, sortie: { dire: note, changer: note, ensuite: (t) => note('→ ' + t) } });
    ecrire(); console.log(lignes.join('\n'));
  } else console.log('usage : node outils/peuple.mjs comptes | etat | piller --pion X [--secteur Y] [--colere N] | geste <verbe> --camp X --secteur Y | emeutes');
}
// les réglages des vivres, relus ici pour qui n'a que ce module sous la main
export { reglagesVivres };
