// LES VIVRES (livret, chapitre 14 bis) — une seule unité : la RATION, un homme nourri un jour.
// Chaque aube, chaque camp doit trouver autant de rations qu'il a d'hommes. Le moteur fait ce compte lui-même
// (outils/auto.mjs, comptes d'aube) ; rien ne se compte entre deux aubes.
//
// LES SOURCES
//   - la réserve du DONJON : une somme fixe, qui ne se refait pas. Seules les troupes du camp qui tient l'enceinte,
//     et qui sont dedans, y puisent — et elles ne puisent nulle part ailleurs.
//   - les QUARTIERS dans les murs : chaque quartier tenu donne à qui le tient une part gratuite par jour, qui revient
//     à l'aube. Les FAUBOURGS et le PORT, hors les murs, en donnent la moitié (part gratuite et réquisition). Au-delà on RÉQUISITIONNE : chaque réquisition donne des rations tout de suite, monte la colère de 1
//     contre le camp, et entame la part gratuite des jours suivants. Un quartier embrasé ne donne plus rien.
//   - le TRAIN de bagages : des rations sur le pion. Pris, rendu, en déroute ou détruit : perdues.
//   - les MAGASINS du camp : ce qu'il a réquisitionné et pas encore mangé (et ce que l'arbitre y verse : fermes, convoi).
//
// LA FAIM, par paliers (jours de suite sans manger) : 1 jour, moral −1 ; 2 jours, moral −1 encore et la troupe ne se
// repose plus ; 3 jours et plus, moral −1 et un homme sur dix déserte. Une troupe qui a mangé repart de zéro.
//
// L'état est dans etat/verite.json, clé « vivres » (posée d'elle-même au premier compte) :
//   { donjon: { secteur, rations }, magasins: { noirs, verts }, quartiers: { <id>: { entame, requisitions_au_jour, jour } } }
// et sur chaque train : « rations ». Sur chaque troupe : « faim » (jours de suite), ôté quand elle mange.
//
//   node outils/vivres.mjs etat [--camp noirs|verts]          ARBITRE : les stocks et le besoin (avec --camp : ceux de ce camp seul)
//   node outils/vivres.mjs comptes                             des comptes seulement, sans rien nommer (lecture seule)
//   node outils/vivres.mjs requisitionner --camp X --secteur Y ARBITRE : une réquisition, écrite dans la vérité
//   node outils/vivres.mjs verser --camp X --rations N         ARBITRE : ajoute N rations aux magasins du camp (ferme, convoi)
//   WARGAME_RACINE : le dossier de la partie.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monterContre } from './colere.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export const REGLAGES = {
  actif: true,
  enceinte: 'donjon-rouge',       // le secteur de la réserve fixe
  donjon_rations: 12000,          // la réserve du donjon au premier compte : trois jours pour quatre mille hommes
  jours_achetes: 5,               // avec chaque troupe on achète ses vivres : tant de jours par homme, chargés sur les trains du camp qui n'a pas l'enceinte (0 : forfait par train)
  train_rations: 6000,            // ce que porte un train qui n'a pas encore de « rations »
  quartier_gratuit: 300,          // par quartier tenu et par jour, sans colère
  requisition_rations: 300,       // ce que donne une réquisition
  faubourg_gratuit: 150,          // la part gratuite d'un faubourg ou du port, hors les murs (0 : rien)
  faubourg_requisition: 150,      // ce qu'y donne une réquisition (0 : refusée)
  requisitions_max_par_jour: 3,   // par quartier et par jour
  entame_par_requisition: 100,    // ce qu'une réquisition retire à la part gratuite des jours suivants
  retour_par_jour: 100,           // ce que le quartier retrouve de sa part gratuite à chaque aube
  desertion_pct: 10,              // au troisième jour de faim et au-delà
  distribution_rations: 300,      // ce que coûte « Distribuer du grain » dans un quartier (outils/peuple.mjs)
};
export function lireReglages(racine = process.env.WARGAME_RACINE || ICI) {
  const e = lireOuNul(path.join(racine, 'echelles', 'ville.json')) || lireOuNul(path.join(ICI, 'echelles', 'ville.json')) || {};
  return { ...REGLAGES, ...(e.vivres && typeof e.vivres === 'object' ? e.vivres : {}) };
}

const CAMPS = ['noirs', 'verts'];
const HORS = ['rendu', 'en déroute', 'détruite', 'pris', 'prise'];
/** Une troupe qui mange : des hommes, en état, sur la carte, pas à bord (une nef nourrit ses marins), pas un train. */
export const mange = (p) => (p.effectif || 0) > 0 && CAMPS.includes(p.camp) && !HORS.includes(p.etat) && !p.a_bord_de && !p.nefs && p.type !== 'train' && p.secteur;
export const trainValide = (p) => p.type === 'train' && CAMPS.includes(p.camp) && !HORS.includes(p.etat) && !/déroute|rendu|pris|brûl/.test(`${p.etat || ''} ${p.posture || ''}`);

/** Pose l'état des vivres s'il manque. Rend true s'il vient d'être posé. */
export function initialiser(verite, R = REGLAGES) {
  let neuf = false;
  if (!verite.vivres || typeof verite.vivres !== 'object') { verite.vivres = { donjon: { secteur: R.enceinte, rations: R.donjon_rations }, magasins: { noirs: 0, verts: 0 }, quartiers: {} }; neuf = true; }
  const V = verite.vivres;
  V.donjon ??= { secteur: R.enceinte, rations: R.donjon_rations }; V.magasins ??= { noirs: 0, verts: 0 }; V.quartiers ??= {};
  if (neuf && R.jours_achetes > 0) for (const camp of CAMPS) {      // l'armée venue du dehors a amené ses vivres ; la garnison a la réserve
    if (tenant(verite, R.enceinte) === camp) continue;
    const total = (verite.pions || []).filter((p) => p.camp === camp && mange(p)).reduce((n, p) => n + p.effectif, 0) * R.jours_achetes;
    const trains = (verite.pions || []).filter((p) => p.type === 'train' && p.camp === camp && p.rations == null && !p.pris && !p.detruit);
    if (trains.length) trains.forEach((t, i) => { t.rations = Math.floor(total / trains.length) + (i === 0 ? total % trains.length : 0); });
    else V.magasins[camp] = (V.magasins[camp] || 0) + total;
  }
  for (const p of verite.pions || []) if (p.type === 'train' && CAMPS.includes(p.camp) && p.rations == null) p.rations = R.train_rations;
  return neuf;
}

/**
 * QUI TIENT un secteur, pour les vivres : le camp qui y a seul des troupes ; si les deux y sont, personne (on s'y bat) ;
 * si aucun n'y est, le dernier qui l'a tenu (mémoire `vivres.tenus`), à défaut ce que dit l'arbitre (`tenu_par`).
 * Une garnison qui se retire garde donc ses quartiers vides jusqu'à ce que l'autre y entre.
 */
export function tenant(verite, id) {
  const la = new Set((verite.pions || []).filter((p) => p.secteur === id && mange(p)).map((p) => p.camp));
  if (la.size === 1) return [...la][0];
  if (la.size > 1) return null;
  const t = verite.vivres?.tenus?.[id] ?? verite.secteurs?.[id]?.tenu_par;
  return CAMPS.includes(t) ? t : null;
}
/**
 * QUI DOMINE un secteur, pour les gestes envers le peuple et la colère des combats de rue : le camp qui le tient seul, ou
 * celui qui y a au moins `ratio` fois les hommes de l'autre (4 par défaut). Un reste d'ennemi — 74 arbalétriers dans un
 * quartier où l'on est 800 — n'empêche ni de nourrir les habitants ni de se dire maître de la rue. Rend le camp, ou null.
 */
export const DOMINE_RATIO = 4;
export function domine(verite, id, ratio = DOMINE_RATIO) {
  const t = tenant(verite, id);
  const n = { noirs: 0, verts: 0 };
  for (const p of verite.pions || []) if (p.secteur === id && mange(p)) n[p.camp] += p.effectif || 0;
  if (n.noirs > 0 && n.verts > 0) return n.noirs >= ratio * n.verts ? 'noirs' : n.verts >= ratio * n.noirs ? 'verts' : null;
  return t;
}
/** Retient qui tient chaque secteur à cet instant (appelé à chaque aube et à chaque réquisition). */
export function noterTenants(verite) {
  const T = (verite.vivres.tenus ??= {});
  for (const id of Object.keys(verite.secteurs || {})) { const la = new Set((verite.pions || []).filter((p) => p.secteur === id && mange(p)).map((p) => p.camp)); if (la.size === 1) T[id] = [...la][0]; }
}
/** L'enceinte est-elle COUPÉE pour ce camp ? Oui si aucun secteur voisin n'est tenu par lui : plus rien n'y entre. */
export const enceinteCoupee = (verite, camp, R, voisins) => !(voisins(R.enceinte) || []).some((id) => tenant(verite, id) === camp);

/** Les greniers d'un lieu : 'ville' (quartier dans les murs), 'faubourg' (faubourg ou port, hors les murs), sinon null. */
export const grenier = (c, id, R) => (!c || c.nature === 'eau' || id === R.enceinte ? null : c.dedans ? 'ville' : (c.nature === 'faubourg' || c.nature === 'port') ? 'faubourg' : null);

/** La part gratuite d'un quartier aujourd'hui, pour qui le tient. `secteur(id)` rend sa fiche de carte. */
export function partGratuite(verite, id, R, secteur) {
  const c = secteur(id), s = verite.secteurs?.[id], g = grenier(c, id, R);
  if (!g || !s) return 0;
  if ((s.feu || 0) >= 3) return 0;                                   // embrasé : greniers détruits
  const plein = g === 'ville' ? R.quartier_gratuit : R.faubourg_gratuit || 0;
  const base = s.a_brule ? plein / 2 : plein;
  return Math.max(0, Math.round(base - (verite.vivres?.quartiers?.[id]?.entame || 0)));
}

/** Ce qu'un camp a devant lui, et ce qu'il lui faut par jour. Ne modifie rien. */
export function bilan(verite, camp, R, secteur, voisins = () => []) {
  const tientDonjon = tenant(verite, R.enceinte) === camp, coupee = tientDonjon && enceinteCoupee(verite, camp, R, voisins);
  // dans l'enceinte ET coupée du dehors : la réserve seule. Tant qu'un quartier voisin est à elle, la garnison mange comme les autres, et la réserve en dernier.
  const dansEnceinte = (p) => p.secteur === R.enceinte && tientDonjon && coupee;
  const troupes = (verite.pions || []).filter((p) => p.camp === camp && mange(p));
  const dedans = troupes.filter(dansEnceinte), dehors = troupes.filter((p) => !dansEnceinte(p));
  const som = (l) => l.reduce((n, p) => n + p.effectif, 0);
  const quartiers = Object.keys(verite.secteurs || {}).filter((id) => tenant(verite, id) === camp && partGratuite(verite, id, R, secteur) > 0);
  const gratuit = quartiers.reduce((n, id) => n + partGratuite(verite, id, R, secteur), 0);
  const trains = (verite.pions || []).filter((p) => p.camp === camp && trainValide(p));
  const enTrain = trains.reduce((n, p) => n + (p.rations || 0), 0), magasins = verite.vivres?.magasins?.[camp] || 0;
  const donjon = tientDonjon ? verite.vivres?.donjon?.rations || 0 : 0;
  const besoinDedans = som(dedans), besoinDehors = som(dehors);
  return {
    camp, besoin: besoinDedans + besoinDehors, besoin_dans_l_enceinte: besoinDedans, besoin_dehors: besoinDehors,
    donjon: tientDonjon ? donjon : null, enceinte_coupee: tientDonjon ? coupee : null, quartiers_tenus: quartiers.length, part_gratuite_du_jour: gratuit, magasins, trains: trains.length, rations_des_trains: enTrain,
    // combien d'aubes encore : dedans sur la réserve seule ; dehors, la part gratuite revient chaque jour
    jours_dans_l_enceinte: besoinDedans ? Math.floor(donjon / besoinDedans) : null,
    jours_dehors: besoinDehors ? (gratuit >= besoinDehors ? null : Math.floor((magasins + enTrain + (tientDonjon && !coupee ? donjon : 0)) / (besoinDehors - gratuit))) : null,
    troupes: { dedans, dehors }, pions_trains: trains,
  };
}

/**
 * LE COMPTE DE L'AUBE. Modifie la vérité. `sortie` : { dire(texte), changer(texte), ensuite(texte) } — ce que le moteur écrit.
 * Rend { par_camp: { <camp>: { besoin, mange, affames } } }.
 */
export function compteAube(verite, { jour, secteur, voisins = () => [], R = REGLAGES, sortie = {} }) {
  const dire = sortie.dire || (() => {}), changer = sortie.changer || (() => {}), ensuite = sortie.ensuite || (() => {});
  if (initialiser(verite, R)) dire(`  vivres : premier compte — réserve du donjon ${R.donjon_rations} rations ; l'armée du dehors a ${R.jours_achetes} jours de vivres par homme sur ses trains`);
  const V = verite.vivres, res = { par_camp: {} };
  noterTenants(verite);
  // les quartiers retrouvent un peu de leur part gratuite
  for (const [id, q] of Object.entries(V.quartiers)) { q.entame = Math.max(0, (q.entame || 0) - R.retour_par_jour); q.requisitions_au_jour = 0; q.jour = jour; if (!q.entame) delete V.quartiers[id]; }
  for (const camp of CAMPS) {
    const B = bilan(verite, camp, R, secteur, voisins);
    if (!B.besoin) continue;
    let mange_ = 0; const affames = [];
    const nourrir = (p) => { if (p.faim) changer(`${p.nom} : a mangé, la faim cesse`); delete p.faim; mange_ += p.effectif; };
    const jeuner = (p) => {
      p.faim = (p.faim || 0) + 1; affames.push(p);
      if (p.moral !== undefined) p.moral = Math.max(0, p.moral - 1);
      if (p.faim === 1) changer(`${p.nom} : n'a pas mangé ce matin, moral ${p.moral ?? '—'}`);
      else if (p.faim === 2) { changer(`${p.nom} : deux jours sans manger, moral ${p.moral ?? '—'} ; elle ne se repose plus`); ensuite(`${p.nom} a faim depuis deux jours : pas de repos ni de fatigue rendue tant qu'elle n'a pas mangé.`); }
      else {
        const perdus = Math.max(1, Math.round((p.effectif * R.desertion_pct) / 100));
        p.effectif = Math.max(0, p.effectif - perdus);
        changer(`${p.nom} : ${p.faim} jours sans manger, moral ${p.moral ?? '—'} ; ${perdus} hommes désertent (reste ${p.effectif})`);
        ensuite(`${p.nom} meurt de faim : elle parlemente si on lui offre quartier, et ne se bat plus qu'attaquée.`);
      }
    };
    // 1. dans l'enceinte : la réserve fixe, et rien d'autre
    if (B.troupes.dedans.length) {
      const avant = V.donjon.rations;
      for (const p of [...B.troupes.dedans].sort((a, b) => (a.id < b.id ? -1 : 1))) {
        const pris = Math.min(V.donjon.rations, p.effectif); V.donjon.rations -= pris;      // elle mange ce qui reste ; à moins d'une ration par homme, elle a faim
        if (pris >= p.effectif) nourrir(p); else jeuner(p);
      }
      dire(`  vivres, ${camp}, dans l'enceinte COUPÉE du dehors : ${B.besoin_dans_l_enceinte} bouches, réserve ${avant} → ${V.donjon.rations}`);
      if (avant !== V.donjon.rations) changer(`réserve du donjon : ${avant} → ${V.donjon.rations} rations`);
    }
    // 2. hors de l'enceinte : la part gratuite des quartiers tenus, puis les magasins, puis les trains
    if (B.troupes.dehors.length) {
      let gratuit = B.part_gratuite_du_jour;
      const prendre = (n) => {      // rend ce qui a pu être pris
        let reste = n; const p1 = Math.min(reste, gratuit); gratuit -= p1; reste -= p1;
        const p2 = Math.min(reste, V.magasins[camp] || 0); V.magasins[camp] = (V.magasins[camp] || 0) - p2; reste -= p2;
        for (const t of B.pions_trains) { if (!reste) break; const p3 = Math.min(reste, t.rations || 0); t.rations -= p3; reste -= p3; }
        if (reste && B.donjon != null && !B.enceinte_coupee) { const p4 = Math.min(reste, V.donjon.rations || 0); V.donjon.rations -= p4; reste -= p4; }      // la réserve en dernier, tant que l'enceinte n'est pas coupée
        return n - reste;
      };
      const dispo = gratuit + (V.magasins[camp] || 0) + B.rations_des_trains;
      // dans les murs d'abord (là où sont les greniers), puis dehors ; à rang égal, par identifiant
      const rang = (p) => (secteur(p.secteur)?.dedans ? 0 : 1);
      for (const p of [...B.troupes.dehors].sort((a, b) => rang(a) - rang(b) || (a.id < b.id ? -1 : 1))) {
        if (prendre(p.effectif) >= p.effectif) nourrir(p); else jeuner(p);      // elle mange ce qui reste ; à moins d'une ration par homme, elle a faim
      }
      dire(`  vivres, ${camp}, hors de l'enceinte : ${B.besoin_dehors} bouches ; ${B.quartiers_tenus} quartier(s) tenu(s) donnent ${B.part_gratuite_du_jour}, magasins et trains ${dispo - B.part_gratuite_du_jour}`);
    }
    if (affames.length) dire(`  vivres, ${camp} : ${affames.length} troupe(s) n'ont pas mangé`);
    res.par_camp[camp] = { besoin: B.besoin, mange: mange_, affames: affames.length };
  }
  return res;
}

/** Une réquisition dans un quartier tenu. Rend { ok, rations, colere } ou { erreur }. Modifie la vérité. */
export function requisitionner(verite, camp, id, { jour = null, tour = null, secteur, R = REGLAGES }) {
  initialiser(verite, R); noterTenants(verite);
  const c = secteur(id), s = verite.secteurs?.[id], g = grenier(c, id, R);
  const rations = g === 'ville' ? R.requisition_rations : g === 'faubourg' ? R.faubourg_requisition || 0 : 0;
  if (!s || !rations) return { erreur: 'on ne réquisitionne que là où l\'on habite : un quartier dans les murs, un faubourg ou le port' };
  if ((s.feu || 0) >= 3) return { erreur: 'ce quartier est embrasé : il ne reste rien à prendre' };
  if (tenant(verite, id) !== camp) return { erreur: 'ce camp ne tient pas ce quartier seul : l\'ennemi y est, ou il est à l\'autre' };
  const q = (verite.vivres.quartiers[id] ??= { entame: 0, requisitions_au_jour: 0, jour });
  if (jour != null && q.jour !== jour) { q.requisitions_au_jour = 0; q.jour = jour; }
  if (q.requisitions_au_jour >= R.requisitions_max_par_jour) return { erreur: `ce quartier a déjà été réquisitionné ${R.requisitions_max_par_jour} fois aujourd'hui` };
  // une seule par quartier et par heure : sans cela, plusieurs troupes dans le même quartier le retournent en un tour
  if (tour != null && q.tour === tour) return { erreur: 'ce quartier a déjà été réquisitionné cette heure-ci : une seule réquisition par quartier et par heure' };
  if (tour != null) q.tour = tour;
  q.requisitions_au_jour += 1; q.entame = (q.entame || 0) + R.entame_par_requisition;
  verite.vivres.magasins[camp] = (verite.vivres.magasins[camp] || 0) + rations;
  // la colère est un compte signé (outils/colere.mjs) : si le quartier en voulait à l'autre camp, la réquisition lui
  // retire 1 et il ne se retourne qu'en passant par zéro ; sinon elle ajoute 1 contre le camp qui prend
  const k = monterContre(s, 1, camp);
  return { ok: true, rations, colere: k.colere, contre: k.contre, colere_avant: k.avant, contre_avant: k.avant_contre, magasins: verite.vivres.magasins[camp] };
}

/** Ce qu'un camp sait de ses propres vivres : pour sa vue. Rien de l'autre camp. */
export function pourLaVue(verite, camp, R, secteur, voisins = () => []) {
  if (!R.actif) return null;
  const B = bilan(verite, camp, R, secteur, voisins);
  return {
    _: 'Vos vivres. Une ration nourrit un homme un jour ; le compte se fait à chaque aube. Une troupe qui ne mange pas perd du moral. Hors enceinte isolée, les rations des magasins et trains nourrissent collectivement votre camp à l’aube, sans condition de distance ; un train local vide ne signifie pas que ses voisins auront faim.',
    besoin_par_jour: B.besoin, dans_l_enceinte: B.besoin_dans_l_enceinte, hors_de_l_enceinte: B.besoin_dehors,
    reserve_du_donjon: B.donjon, enceinte_coupee: B.enceinte_coupee, quartiers_tenus: B.quartiers_tenus, part_gratuite_par_jour: B.part_gratuite_du_jour,
    magasins: B.magasins, rations_des_trains: B.rations_des_trains,
    jours_dans_l_enceinte: B.jours_dans_l_enceinte, jours_hors_de_l_enceinte: B.jours_dehors,
    affamees: (verite.pions || []).filter((p) => p.camp === camp && p.faim).map((p) => ({ id: p.id, nom: p.nom, jours: p.faim })),
  };
}

// ------------------------------------------------------------------ en ligne de commande
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const racine = process.env.WARGAME_RACINE || ICI, fV = path.join(racine, 'etat', 'verite.json');
  const verite = lireOuNul(fV), carte = lireOuNul(path.join(ICI, 'donnees', 'secteurs.json'));
  if (!verite || !carte) { console.error('vérité ou carte illisible'); process.exit(1); }
  const fiches = new Map(carte.secteurs.map((s) => [s.id, s])), secteur = (id) => fiches.get(id), R = lireReglages(racine);
  const voisins = (id) => (carte.liens || []).filter((l) => l.de === id || l.vers === id).map((l) => (l.de === id ? l.vers : l.de));
  const pose = !!verite.vivres, copie = JSON.parse(JSON.stringify(verite));
  initialiser(copie, R);
  if (a[0] === 'comptes') {      // rien n'est nommé : des nombres de camps et de troupes seulement
    console.log(`vivres ${R.actif ? 'allumés' : 'éteints'} ; état ${pose ? 'posé' : 'pas encore posé (il le sera au premier compte d\'aube)'} ; jour ${verite.horloge?.jour ?? '?'}, heure ${verite.horloge?.heure ?? '?'}.`);
    console.log(`troupes qui ont faim : ${(verite.pions || []).filter((p) => p.faim).length} ; quartiers entamés : ${Object.keys(verite.vivres?.quartiers || {}).length}.`);
  } else if (a[0] === 'etat') {
    for (const camp of val('--camp') ? [val('--camp')] : CAMPS) {
      const B = bilan(copie, camp, R, secteur, voisins);
      console.log(`${camp} : ${B.besoin} bouches par jour (${B.besoin_dans_l_enceinte} dans l'enceinte, ${B.besoin_dehors} dehors) ; réserve du donjon ${B.donjon ?? '—'}${B.enceinte_coupee ? ' (enceinte coupée)' : ''} ; ${B.quartiers_tenus} quartier(s) tenus donnent ${B.part_gratuite_du_jour} par jour ; magasins ${B.magasins} ; ${B.trains} train(s), ${B.rations_des_trains} rations ; tient ${B.jours_dans_l_enceinte ?? '—'} jour(s) dans l'enceinte, ${B.jours_dehors ?? 'sans limite'} dehors.`);
    }
  } else if (a[0] === 'requisitionner' || a[0] === 'verser') {
    const camp = val('--camp');
    if (!CAMPS.includes(camp)) { console.error('--camp noirs|verts'); process.exit(1); }
    let dit;
    if (a[0] === 'verser') { const n = Number(val('--rations')); if (!(n > 0)) { console.error('--rations N'); process.exit(1); } initialiser(verite, R); verite.vivres.magasins[camp] = (verite.vivres.magasins[camp] || 0) + n; dit = `${n} rations versées aux magasins des ${camp} (total ${verite.vivres.magasins[camp]})`; }
    else { const r = requisitionner(verite, camp, val('--secteur'), { jour: verite.horloge?.jour ?? null, secteur, R }); if (r.erreur) { console.error(r.erreur); process.exit(1); } dit = `réquisition : +${r.rations} rations aux magasins des ${camp} (total ${r.magasins}) ; colère du quartier ${r.colere_avant}${r.contre_avant ? ` contre les ${r.contre_avant}` : ''} → ${r.colere}${r.contre ? ` contre les ${r.contre}` : ''}`; }
    const tmp = `${fV}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(verite, null, 2) + '\n'); fs.renameSync(tmp, fV);
    console.log(dit);
  } else console.log('usage : node outils/vivres.mjs etat [--camp X] | comptes | requisitionner --camp X --secteur Y | verser --camp X --rations N');
}
