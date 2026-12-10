// Les atouts d'information : ce que le registre change, tour après tour, à ce qu'un camp voit et à ce qu'il peut ordonner.
//
// ARBITRE SEUL : ce module lit etat/verite.json et etat/atouts.json. Rien de ce qu'il imprime ne va à un joueur ;
// ce qu'un camp apprend passe par sa vue (etat/vision.json → outils/vues.mjs), jamais par cette sortie.
//
// Ce qui est codé ici (et où cela se branche, voir mise-en-place/v2/BRANCHEMENTS-ATOUTS.md) :
//   renseignements()     espions dans la place, Larys à l'œuvre : un pion adverse par tour → une retouche de vision
//   facteursVue()        nuit sans lune (toutes les portées ÷ 2), brume sur la baie (navires vus à 250 m)
//   reglagesPour()       les portées de etat/vision.json pour ce tour, à partir des portées de base
//   limiteAvecAtouts()   état-major rodé (+1 ordre au chef), chef retenu ailleurs (0 ordre au lieutenant absent)
//   orDesBanquiers()     le compteur des parts
//   ordreRetarde()       corbeaux interceptés : l'ordre de la feuille adverse qui part un tour plus tard
//   planVole()           qui lit la feuille de qui au premier tour (deux plans volés s'annulent)
//   leurresEventes()     faux roster : les leurres qu'une troupe adverse approche à 250 m
//   transfuge()          transfuge de marque : les questions qui restent
//
//   node outils/atouts-info.mjs tour [--tour N] [--nuit] [--racine <dossier>] [--essai]
//        à lancer AVANT outils/vues.mjs : tire les renseignements du tour, pose les retouches et les portées dans
//        etat/vision.json, note dans le registre ce qui a déjà été livré, et imprime le compte rendu pour l'arbitre.
//   node outils/atouts-info.mjs limite <siege> [--tour N] [--phase approche|assaut]    le plafond d'ordres d'un siège
//   node outils/atouts-info.mjs corbeaux [--tour N]                                    l'ordre retardé de chaque feuille
//
// Tous les tirages sont déterministes : ils sortent de la graine secrète de l'atout et du numéro du tour. Relancer
// l'outil pour le même tour redonne le même résultat, et l'arbitre peut le vérifier après coup.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { joue, momentDe } from './atouts-dossier.mjs';
const HEURES_DE_JOUR = 14;      // comme outils/auto.mjs (non importé ici : le serveur charge ce module, et auto.mjs tire tout le moteur)

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const AUTRE = { noirs: 'verts', verts: 'noirs' };

/** Un nombre dans [0, 1[ tiré de la graine et de clés : toujours le même pour les mêmes clés. */
export function alea(graine, ...cles) {
  const h = crypto.createHash('sha256').update([graine, ...cles].join('|')).digest();
  return h.readUInt32BE(0) / 2 ** 32;
}
const choisir = (liste, graine, ...cles) => (liste.length ? liste[Math.floor(alea(graine, ...cles) * liste.length)] : null);

const horsJeu = (p) => p.x == null || p.y == null || /absent|détruit|mort|hors jeu/.test(`${p.posture || ''} ${p.etat || ''}`);
const actifs = (registre, atout, tour) => (registre?.atouts || []).filter((e) => e.atout === atout && joue(e, tour, registre.premier_tour || 1));
const tourDeJeu = (registre, tour) => tour - ((registre?.premier_tour || 1) - 1);

// distance d'un point à la muraille (un polygone fermé de [x, y])
function distanceAuMur(x, y, mur) {
  let m = Infinity;
  for (let i = 0; i < mur.length; i++) {
    const [x1, y1] = mur[i], [x2, y2] = mur[(i + 1) % mur.length], dx = x2 - x1, dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return m;
}

// ------------------------------------------------------------------ espions dans la place, Larys à l'œuvre

/**
 * Les renseignements du tour. Rend { livres: [{ atout, entree, camp, pion, nom, secteur, effectif, x, y, raison }],
 * muets: [{ entree, camp, raison }], a_eteindre: [{ entree, raison }] }.
 *   types    donnees/types-pions.json (pour écarter les personnes, que l'arbitre seul fait connaître)
 *   carte    donnees/secteurs.json
 * Un pion déjà livré par le même atout (secret.livres) ne ressort que s'il n'y en a plus d'autre.
 */
export function renseignements(registre, verite, carte, types, { tour = 1, postes = [] } = {}) {
  const famille = {};
  for (const [f, liste] of Object.entries(types || {})) if (!f.startsWith('_')) for (const id of Object.keys(liste)) famille[id] = f;
  const dedans = new Set(carte.secteurs.filter((s) => s.dedans).map((s) => s.id));
  const candidat = (p, camp) => p.camp === AUTRE[camp] && !horsJeu(p) && !p.a_bord_de && !['personnes', 'reseaux'].includes(famille[p.type]);
  const res = { livres: [], muets: [], a_eteindre: [] };
  // UN DRAGON, OU LE POSTE D'UN CHEF (le pion d'où un souverain commande : `postes`), n'est livré qu'AU QUARTIER PRÈS :
  // les espions savent qu'il est là, pas à quel mètre. Sans cela le tirage donnait la personne du chef ennemi, que la
  // règle écarte exprès (les personnes ne sortent pas du tirage).
  const flou = (p) => famille[p.type] === 'dragons' || postes.includes(p.id);
  const fiche = (p) => (flou(p) ? { pion: p.id, nom: p.nom, secteur: p.secteur, effectif: null, x: null, y: null, flou: true }
    : { pion: p.id, nom: p.nom, secteur: p.secteur, effectif: p.effectif ?? p.nefs ?? p.engins ?? null, x: p.x, y: p.y });
  res.fiche = fiche;
  const tirer = (e, liste, raison) => {
    if (!liste.length) { res.muets.push({ entree: e.id, camp: e.camp, raison: 'aucun pion adverse à livrer ce tour' }); return; }
    const deja = new Set(e.secret?.livres || []), neufs = liste.filter((p) => !deja.has(p.id));
    const p = choisir((neufs.length ? neufs : liste).slice().sort((a, b) => a.id.localeCompare(b.id)), e.secret?.graine || e.id, 'tour', tour);
    res.livres.push({ atout: e.atout, entree: e.id, camp: e.camp, ...fiche(p), raison });
  };
  for (const e of actifs(registre, 'espions-dans-la-place', tour)) {
    const secteur = e.choix?.secteur;
    if ((verite.secteurs?.[secteur]?.feu || 0) >= 2) { res.a_eteindre.push({ entree: e.id, raison: `le secteur ${secteur} brûle au niveau 2 : les espions sont partis ou morts` }); continue; }
    tirer(e, verite.pions.filter((p) => candidat(p, e.camp) && p.secteur === secteur), `espions dans la place (${secteur})`);
  }
  for (const e of actifs(registre, 'larys-a-l-oeuvre', tour)) {
    const larys = verite.pions.find((p) => /larys/i.test(p.id) || /Larys/.test(p.nom || ''));
    if (!larys && (verite.sortis || []).some((p) => /larys/i.test(p.id) || /Larys/.test(p.nom || ''))) { res.a_eteindre.push({ entree: e.id, raison: 'lord Larys a quitté la carte' }); continue; }
    if (larys && (horsJeu(larys) || /pris|captif|otage|détenu/.test(`${larys.posture || ''} ${larys.etat || ''}`) || (larys.secteur && !dedans.has(larys.secteur)))) {
      res.a_eteindre.push({ entree: e.id, raison: 'lord Larys est pris, tué ou sorti de la ville' }); continue;
    }
    tirer(e, verite.pions.filter((p) => candidat(p, e.camp) && (dedans.has(p.secteur) || distanceAuMur(p.x, p.y, carte.muraille) <= 625)), 'Larys à l\'œuvre');
  }
  return res;
}

/** Pose les retouches du tour dans la vision (voir: oui, jusqu'à ce tour). Sans doublon. Rend le nombre posé. */
export function poserRetouches(vision, livres, tour) {
  vision.retouches ??= [];
  let n = 0;
  for (const l of livres) {
    if (vision.retouches.some((r) => r.camp === l.camp && r.pion === l.pion && r.source === l.entree && r.jusqu_au_tour === tour)) continue;
    vision.retouches.push({ camp: l.camp, pion: l.pion, voir: l.flou ? 'quartier' : 'oui', jusqu_au_tour: tour, source: l.entree, raison: `${l.raison} — tour ${tour}${l.flou ? ' (au quartier près)' : ''}` });
    n++;
  }
  return n;
}

// ------------------------------------------------------------------ nuit sans lune, brume sur la baie

/**
 * Ce que le ciel change aux portées de vue ce tour. Rend { toutes: 1 | 0.5, navires_m: null | 250, tir_batteries: 0 | -2,
 * raisons: [] }. `nuit` : l'arbitre dit si ce tour est de nuit (le code ne connaît pas l'heure).
 */
export function facteursVue(registre, { tour = 1, nuit = false } = {}) {
  const f = { toutes: 1, navires_m: null, tir_batteries: 0, raisons: [] };
  if (nuit && actifs(registre, 'nuit-sans-lune', tour).length) { f.toutes = 0.5; f.raisons.push('nuit sans lune : toutes les portées de vue divisées par deux (à marquer servie à l\'aube)'); }
  if (actifs(registre, 'brume-sur-la-baie', tour).length) { f.navires_m = 250; f.tir_batteries = -2; f.raisons.push('brume sur la baie : navires vus à 250 m, batteries à −2 sur l\'eau et les quais, appui des nefs à −2'); }
  return f;
}

const PORTEES = ['a_vue_m', 'voisin_m', 'discret_m', 'dragon_en_vol_m', 'visible_de_loin_m', 'nuit_a_vue_m', 'nuit_voisin_m', 'nuit_dragon_en_vol_m', 'nuit_visible_de_loin_m'];
/** Les réglages de vision du tour, à partir des réglages de base (ceux d'un jour clair). Ne touche pas à `base`. */
export function reglagesPour(base, f) {
  const r = { ...base };
  for (const k of PORTEES) if (typeof r[k] === 'number') r[k] = Math.round(r[k] * f.toutes);
  if (f.navires_m != null) r.navires_visibles_m = Math.round(f.navires_m * f.toutes); else delete r.navires_visibles_m;
  return r;
}

// ------------------------------------------------------------------ état-major rodé, chef retenu ailleurs

/**
 * Le plafond d'ordres d'un siège, atouts comptés. `limite` est ce que rend limiteOrdres() du serveur (80 = sans plafond).
 * Rend 0 pour le siège d'un chef absent : aucun ordre.
 * `lieutenants` : echelles/ville.json (« lieutenants » : { lieutenant: chef }).
 */
export function limiteAvecAtouts(limite, registre, { camp, siege, lieutenants = {}, tour = 1 } = {}) {
  if (!registre || !siege) return limite;
  const estLieutenant = lieutenants[siege] != null;
  // le siège du chef retenu ailleurs ne donne aucun ordre tant qu'il est absent
  if (estLieutenant && actifs(registre, 'chef-retenu-ailleurs', tour).some((e) => e.camp === camp)) return 0;    // aucun ordre
  if (!limite || limite >= 80) return limite;                                                                                  // phase de plan : pas de plafond
  if (!estLieutenant && actifs(registre, 'etat-major-rode', tour).some((e) => e.camp === camp)) return limite + 1;
  return limite;
}

// ------------------------------------------------------------------ or des banquiers, transfuge

/** Le compteur : { parts, restantes } pour un camp. Une part se dépense par `node outils/atouts.mjs servir <id>`. */
export function orDesBanquiers(registre, camp) {
  const e = (registre?.atouts || []).find((x) => x.atout === 'or-des-banquiers' && x.camp === camp && !x.secret?.dejoue);
  return e ? { entree: e.id, parts: e.quantite || 1, restantes: e.usages_restants ?? 0 } : { entree: null, parts: 0, restantes: 0 };
}
/** Le transfuge d'un camp : { entree, questions_restantes, pions_livres }. */
export function transfuge(registre, camp) {
  const e = (registre?.atouts || []).find((x) => x.atout === 'transfuge-de-marque' && x.camp === camp && !x.secret?.dejoue);
  return e ? { entree: e.id, questions_restantes: e.usages_restants ?? 0, pions_livres: (e.cibles || []).map((c) => c.id) } : null;
}

// ------------------------------------------------------------------ corbeaux interceptés, plan volé

/**
 * L'ordre de la feuille de `campVictime` qui part avec un tour de retard. `ordres` : les ordres de toutes les feuilles
 * de ce camp pour ce tour, dans l'ordre des feuilles. `aLaVoix(o)` dit si l'ordre est donné de vive voix (jamais retardé).
 * Rend null, ou { entree, index, ordre }.
 */
export function ordreRetarde(registre, campVictime, ordres, { tour = 1, aLaVoix = () => false } = {}) {
  const e = actifs(registre, 'corbeaux-interceptes', tour).find((x) => x.camp === AUTRE[campVictime]);
  if (!e) return null;
  const portes = (ordres || []).map((o, index) => ({ o, index })).filter(({ o }) => !aLaVoix(o));
  const pris = choisir(portes, e.secret?.graine || e.id, 'corbeau', tour);
  return pris ? { entree: e.id, index: pris.index, ordre: pris.o } : null;
}

/** Qui lit la feuille adverse au premier tour : { noirs: bool, verts: bool, annule: bool }. */
export function planVole(registre, { tour = 1 } = {}) {
  const a = { noirs: false, verts: false, annule: false };
  for (const e of actifs(registre, 'plan-vole', tour)) a[e.camp] = true;
  if (a.noirs && a.verts) return { noirs: false, verts: false, annule: true };
  return a;
}
/** La feuille adverse telle que le voleur la lit : sans les buts ni les conditions. */
export function feuillePourVoleur(feuille) {
  if (!feuille) return null;
  return { ...feuille, ordres: (feuille.ordres || []).map(({ but, condition, suite, arret, ...o }) => o) };
}

// ------------------------------------------------------------------ faux roster

/** Les leurres qu'une troupe du camp trompé approche à 250 m : à retirer de sa vue, et à lui dire. */
export function leurresEventes(registre, verite, { tour = 1, portee = 250 } = {}) {
  const res = [];
  for (const e of actifs(registre, 'faux-roster', tour)) {
    for (const l of e.choix?.leurres || []) {
      const cle = `${l.type}@${l.secteur}`, cible = (e.cibles || []).find((c) => c.id === cle);
      if (cible?.servi) continue;
      const pres = verite.pions.find((p) => p.camp === AUTRE[e.camp] && !horsJeu(p) && !p.a_bord_de && Math.hypot(p.x - l.x, p.y - l.y) <= portee);
      if (pres) res.push({ entree: e.id, cible: cle, camp_trompe: AUTRE[e.camp], par: pres.id, par_nom: pres.nom });
    }
  }
  return res;
}

// ------------------------------------------------------------------ le geste du tour, fait sans l'arbitre

/**
 * Tout ce que les atouts demandent à chaque tour et qui ne se juge pas. outils/vues.mjs l'appelle en commençant :
 * l'arbitre n'a plus à le lancer. On peut le relancer autant de fois qu'on veut pour le même tour : même résultat.
 *   - espions, Larys : le renseignement du tour (un seul par tour, noté dans secret.tires), sa retouche de vision ;
 *     l'atout s'éteint seul si sa condition est tombée (secteur en feu, Larys pris) ;
 *   - nuit sans lune : la nuit se lit à l'horloge de la vérité ; l'atout est servi seul à la première aube ;
 *   - brume : les portées du tour ;
 *   - faux roster : un leurre approché à 250 m est retiré de la vue du camp trompé ;
 *   - durées en tours : un atout dont le dernier tour vient d'être joué s'éteint ;
 *   - absents (chef retenu, flotte en retard) : remis à leur place de départ pour le tour où ils arrivent ;
 *   - chausse-trapes : les rues piégées sont notées dans verite.atouts_effets, où l'horloge et executer.mjs les lisent.
 * « Le tour qui s'ouvre » : si des feuilles sont rendues pour le tour N de partie.json et que l'arbitre a son dossier, il vient d'être joué
 * (les vues se calculent avant que le tour n'avance) : on prépare N+1. Sinon (mise en place) on prépare N.
 * Rend les lignes du compte rendu POUR L'ARBITRE SEUL, ou null s'il n'y a pas de registre.
 */
export function gesteDuTour(racine, { essai = false, nuit = null, tour: tourVoulu = null, reglagesDefaut = null } = {}) {
  const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const ecrire = (rel, o) => { if (!essai) fs.writeFileSync(path.join(racine, rel), JSON.stringify(o, null, 2) + '\n'); };
  const registre = lireOuNul('etat/atouts.json');
  if (!registre?.atouts?.length) return null;
  const partie = lire('partie.json'), P = partie.echelles.ville, tour = Number(tourVoulu ?? P.tour);
  const premier = registre.premier_tour || 1, deux = (k) => String(k).padStart(2, '0');
  let joue_ = false;
  for (const d of [['ordres'], ['ordres', 'ville']]) try { joue_ ||= fs.readdirSync(path.join(racine, ...d)).some((f) => f.startsWith(`tour-${deux(tour)}-`) && f.endsWith('.json')); } catch { /* pas encore de feuilles */ }
  // …et l'arbitre a commencé à le résoudre (son dossier est écrit) : une feuille rendue ne suffit pas, le tour n'est pas encore joué
  joue_ &&= fs.existsSync(path.join(racine, 'mj', `dossier-tour-${deux(tour)}.md`)) || fs.existsSync(path.join(racine, 'mj', 'evenements', `tour-${deux(tour)}.json`));
  // …et l'arbitre a commencé à le résoudre (son dossier est écrit) : une feuille rendue ne suffit pas, le tour n'est pas encore joué
  joue_ &&= fs.existsSync(path.join(racine, 'mj', `dossier-tour-${deux(tour)}.md`)) || fs.existsSync(path.join(racine, 'mj', 'evenements', `tour-${deux(tour)}.json`));
  const prochain = joue_ ? tour + 1 : tour;
  const verite = lire('etat/verite.json'), carte = lire('donnees/secteurs.json'), types = lire('donnees/types-pions.json');
  const vision = lireOuNul('etat/vision.json') || {};
  const L = [], eteindre = (e, raison) => { if (e.etat !== 'actif') return; e.etat = 'servi'; e.servi_au_tour = tour; L.push(`- ÉTEINT ${e.nom || e.atout} [${e.id}] : ${raison}`); };
  const entree = (id) => registre.atouts.find((x) => x.id === id);

  // espions, Larys
  const r = renseignements(registre, verite, carte, types, { tour, postes: Object.values(partie.sieges || {}).map((s) => s.chef?.pion).filter(Boolean) });
  for (const l of r.livres) {
    const e = entree(l.entree); e.secret ??= {}; e.secret.tires ??= {};
    const deja = e.secret.tires[tour], p = deja && deja !== l.pion ? verite.pions.find((x) => x.id === deja) : null;
    if (p) { delete l.flou; Object.assign(l, r.fiche(p)); }      // déjà tiré ce tour : on garde le même
    e.secret.tires[tour] = l.pion;
    e.secret.livres = [...new Set([...(e.secret.livres || []), l.pion])];
  }
  const poses = poserRetouches(vision, r.livres, tour);
  for (const l of r.livres) L.push(`- ${l.raison} → ${l.camp} : ${l.nom} [${l.pion}], ${l.secteur}${l.effectif != null ? `, ${l.effectif}` : ''}${l.flou ? ' (dragon ou poste de chef : au quartier près seulement)' : ''} — dans leur vue jusqu'au tour ${tour}`);
  for (const m of r.muets) L.push(`- ${m.entree} : ${m.raison}`);
  for (const x of r.a_eteindre) eteindre(entree(x.entree), x.raison);

  // les durées en tours : le dernier tour vient d'être joué
  for (const e of registre.atouts) if (e.etat === 'actif' && e.duree?.tours && momentDe(e, prochain, premier) === 'passee') eteindre(e, `sa durée (tours ${e.duree.tours[0]} à ${e.duree.tours[1]}) est passée`);

  // nuit sans lune, brume
  const NUIT = nuit ?? (!!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR);
  for (const e of actifs(registre, 'nuit-sans-lune', tour)) {
    e.secret ??= {};
    if (NUIT) e.secret.nuit_vue = true;
    else if (e.secret.nuit_vue) eteindre(e, 'la première nuit est passée, l\'aube est là');
  }
  const f = facteursVue(registre, { tour: prochain, nuit: NUIT });      // la vue qu'on calcule est celle du tour qui s'ouvre
  // Au tout premier calcul d'une partie, etat/vision.json n'a pas encore de « reglages » (outils/vues.mjs ne les y écrit
  // qu'à la fin) : on part alors de ceux que vues.mjs nous passe. Sans cela la brume et la nuit sans lune ne jouaient pas
  // dans la première vue, celle sur laquelle les joueurs écrivent leurs ordres du tour 1.
  if (!vision.reglages && reglagesDefaut) vision.reglages = { ...reglagesDefaut };
  if (vision.reglages) { vision.reglages_base ??= { ...vision.reglages }; delete vision.reglages_base.navires_visibles_m; vision.reglages = reglagesPour(vision.reglages_base, f); }
  for (const t of f.raisons) L.push(`- ciel : ${t}`);

  // faux roster : les leurres approchés
  const vuesTouchees = {};
  for (const x of leurresEventes(registre, verite, { tour })) {
    const e = entree(x.entree), c = (e.cibles || []).find((k) => k.id === x.cible);
    if (!c || c.servi) continue;
    c.servi = true; c.revele = true;
    const rel = `etat/vue-${x.camp_trompe}.json`, vue = vuesTouchees[rel] || lireOuNul(rel);
    if (vue && c.leurre) { vue.observations = (vue.observations || []).filter((o) => o.pion !== c.leurre && o.id !== 'obs-' + c.leurre); vuesTouchees[rel] = vue; }
    for (const v of verite.leurres || []) if (v.id === c.leurre) v.evente = true;
    L.push(`- LEURRE ÉVENTÉ ${c.nom || x.cible} par ${x.par_nom} : retiré de la vue des ${x.camp_trompe}. DIS-LE dans leur compte rendu (« ce n'était qu'un leurre »).`);
    if ((e.cibles || []).every((k) => k.servi)) eteindre(e, 'tous ses leurres sont éventés');
  }

  // les absents qui arrivent
  const nProchain = tourDeJeu(registre, prochain);
  for (const p of verite.pions) {
    if (p.posture !== 'absent' || p.arrive_au_tour == null || !p.arrivee || nProchain < p.arrive_au_tour) continue;
    const a = p.arrivee;
    Object.assign(p, { x: a.x, y: a.y, secteur: a.secteur, lieu: a.lieu, posture: a.posture });
    if (a.a_bord_de) p.a_bord_de = a.a_bord_de;
    delete p.arrive_au_tour; delete p.arrivee;
    L.push(`- ARRIVÉE : ${p.nom} [${p.id}] est remis à sa place de départ (${p.secteur}) pour le tour ${prochain}. Dis-le à son camp.`);
  }

  // chausse-trapes : les rues encore piégées, pour les moteurs de marche
  const rues = [];
  for (const e of registre.atouts) if (e.atout === 'chausse-trapes' && joue(e, prochain, premier)) for (const c of e.cibles || []) if (!c.servi && c.de && c.vers) rues.push({ de: c.de, vers: c.vers, pour: AUTRE[e.camp] });
  const avantEffets = JSON.stringify(verite.atouts_effets || null);
  if (rues.length) verite.atouts_effets = { _: 'Tenu par outils/atouts-info.mjs (gesteDuTour). rues_piegees : demi-vitesse pour le camp « pour ».', rues_piegees: rues }; else delete verite.atouts_effets;
  if (rues.length) L.push(`- chausse-trapes : ${rues.map((x) => `${x.de} ↔ ${x.vers}`).join(' ; ')} — demi-vitesse comptée par le moteur pour les ${rues[0].pour}. Une rue dégagée : \`node outils/atouts.mjs servir <id> --cible <rue>\`.`);

  // ce qui reste à l'arbitre, rappelé
  for (const e of actifs(registre, 'vhagar-rappele', prochain)) { const d = e.secret?.des?.tour?.total; if (d != null) L.push(`- Vhagar rappelé : tour tiré ${d} ; le tour de jeu qui s'ouvre est le ${nProchain} — il ${nProchain >= d ? 'PEUT répondre' : 'ne peut pas encore répondre'} à l'ordre du défenseur.`); }
  for (const camp of ['noirs', 'verts']) {
    const or = orDesBanquiers(registre, camp), tr = transfuge(registre, camp);
    if (or.parts) L.push(`- or des banquiers (${camp}) : ${or.restantes} part(s) sur ${or.parts}`);
    if (tr) L.push(`- transfuge (${camp}) : ${tr.questions_restantes} question(s) restante(s)`);
  }

  ecrire('etat/vision.json', vision); ecrire('etat/atouts.json', registre);
  for (const [rel, vue] of Object.entries(vuesTouchees)) ecrire(rel, vue);
  if (L.some((l) => l.startsWith('- ARRIVÉE') || l.startsWith('- LEURRE')) || avantEffets !== JSON.stringify(verite.atouts_effets || null)) ecrire('etat/verite.json', verite);
  return [`ATOUTS DU TOUR — ARBITRE SEUL (fait par le moteur, tour ${tour}${joue_ ? ` joué, on prépare le ${prochain}` : ''}${NUIT ? ', de nuit' : ''}${essai ? ' — ESSAI, rien d\'écrit' : ''}) : ${poses} retouche(s) posée(s).`, ...L];
}

// ------------------------------------------------------------------ en ligne de commande

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2), cmd = args[0];
  const opt = (nom, def = null) => { const i = args.indexOf('--' + nom); return i < 0 ? def : args[i + 1]; };
  const racine = opt('racine', process.env.WARGAME_RACINE || ICI), essai = args.includes('--essai');
  const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const ecrire = (rel, o) => { if (!essai) fs.writeFileSync(path.join(racine, rel), JSON.stringify(o, null, 2) + '\n'); };
  const registre = lireOuNul('etat/atouts.json');
  if (!registre) { console.log('Pas de registre des atouts (etat/atouts.json) : rien à faire.'); process.exit(0); }
  const partie = lire('partie.json'), P = partie.echelles.ville, tour = Number(opt('tour', P.tour));
  const n = tourDeJeu(registre, tour);

  if (cmd === 'tour') {
    // le même geste que outils/vues.mjs fait en commençant ; --nuit force la nuit (sinon : l'horloge de la vérité)
    const lignes = gesteDuTour(racine, { essai, tour, nuit: args.includes('--nuit') ? true : null });
    console.log((lignes || ['Aucun atout posé dans cette partie.']).join('\n'));
  } else if (cmd === 'limite') {
    const siege = args[1], ech = lire('echelles/ville.json'), phase = opt('phase', P.phase), camp = partie.sieges[siege]?.camp;
    if (!camp) { console.error('Siège inconnu.'); process.exit(1); }
    const lts = ech.lieutenants || {}, base = (ech.phases?.[phase]?.limite_ordres ?? ech.limite_ordres ?? 5) || 80;
    const seul = Object.keys(lts).length > 0 && !lts[siege] && !Object.values(lts).includes(siege);
    const l = seul && base < 80 ? Math.ceil(base * (ech.ordres_sans_lieutenant || 1)) : base, avec = limiteAvecAtouts(l, registre, { camp, siege, lieutenants: lts, tour });
    console.log(`${siege} (${camp}), ${phase}, tour ${tour} : ${avec === 0 ? 'aucun ordre (chef retenu ailleurs)' : avec >= 80 ? 'sans plafond' : `${avec} ordres`}${avec !== l && avec > 0 ? ` (au lieu de ${l})` : ''}`);
  } else if (cmd === 'corbeaux') {
    const deux = (k) => String(k).padStart(2, '0');
    for (const camp of ['noirs', 'verts']) {
      const ordres = [];
      for (const s of Object.keys(partie.sieges).filter((x) => partie.sieges[x].camp === camp)) for (const o of lireOuNul(path.join('ordres', 'ville', `tour-${deux(tour)}-${s}.json`))?.ordres || []) ordres.push({ ...o, _siege: s });
      const r = ordreRetarde(registre, camp, ordres, { tour });
      console.log(r ? `ARBITRE SEUL — corbeau intercepté (${r.entree}) : l'ordre n° ${r.index + 1} des ${camp} (${r.ordre._siege} → ${r.ordre.unite?.nom || r.ordre.unite?.id}, ${r.ordre.verbe}) part au tour ${tour + 1}. S'il est donné à la voix, prenez le suivant.` : `${camp} : aucun ordre retardé ce tour.`);
    }
  } else console.log('commandes : tour | limite <siege> | corbeaux   (voir l\'en-tête de outils/atouts-info.mjs)');
}
