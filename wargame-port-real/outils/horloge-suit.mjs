// LE SUIVI — ce que le moteur de tour (outils/executer.mjs) écrivait en plus des quartiers, repris par la boucle par
// événements (outils/horloge-tour.mjs, activée dans echelles/ville.json).
//
// L'horloge (horloge.mjs + horloge-resout.mjs) sait dans quel QUARTIER est chaque troupe à chaque minute. Le moteur de
// tour, lui, écrivait aussi :
//   - le POINT précis de l'ordre, le nom du lieu et la POSTURE de la troupe arrivée ;
//   - la FORMATION d'une bataille arrivée entière (comme « resoudre.mjs ranger ») ;
//   - la MARCHE GARDÉE d'une troupe qui n'est pas arrivée (pion.en_marche, avec le chemin déjà fait vers le quartier
//     suivant : « avance ») — c'est ce qui permet à une troupe arrêtée au milieu d'un quartier de ne pas repartir du centre ;
//   - la SUITE d'un ordre à deux maillons (pion.suite_a_faire) ;
//   - le DOSSIER du tour pour l'arbitre.
// Les ordres portés par cavalier d'un tour à l'autre sont tenus par outils/cavaliers.mjs (preparerTour(..., { ecrire: true })).
//
//   tenir(verite, r, { ordres, carte, types, jusqu, base, tour, catalogue })   après regler(), sur le même morceau de temps
//     → { poses, postures, en_marche, rangees, suites: [{ pion, ordre }], attentes: [{ pion, raison }] }
//   dossier({ tour, heures, resultat, verite })  → le texte du dossier
import { positions } from './horloge-ecrit.mjs';
import { familleDe, ficheDe } from './horloge-rencontres.mjs';
import { capVers, ventDe, vitesseNavire } from './meteo.mjs';
import { placer, faceVers, FORMATIONS } from '../page/formation.js';
import fs from 'node:fs';
import { lireReglages as reglagesVivres, requisitionner } from './vivres.mjs';
import { postesDesRoles } from './roles-chateau.mjs';
import { lireReglages as reglagesPeuple, jouerGeste, GESTES, ligneDuDossier } from './peuple.mjs';
import { marquer as marquerRemparts, lireReglages as reglagesRemparts } from './remparts.mjs';
import { lirePlan, enceintesCloses, trouverLieu, lieuAuPoint, pointLieu, connuDe, poster, sansPoste } from './lieux-chateau.mjs';
import { chargerSol } from './sol.mjs';
import { fileURLToPath } from 'node:url';

const reperesLittoraux = (() => { try { return JSON.parse(fs.readFileSync(new URL('../donnees/reperes.json', import.meta.url), 'utf8')).reperes || []; } catch { return []; } })();
const solNaval = chargerSol(fileURLToPath(new URL('..', import.meta.url)));
const DISTANCE_ACCOSTAGE_M = 200;
const platLittoral = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function lieuDeDebarquement(lieu) {
  const repere = lieu?.repere;
  if (!repere?.nom || !Number.isFinite(lieu?.x) || !Number.isFinite(lieu?.y)) return null;
  const ref = reperesLittoraux.find((r) => platLittoral(r.nom) === platLittoral(repere.nom));
  if (!ref || !Number.isFinite(ref.x) || !Number.isFinite(ref.y)) return null;
  if (Math.hypot(lieu.x - ref.x, lieu.y - ref.y) > 60) return null;
  const nature = platLittoral(`${ref.genre || ''} ${ref.nom}`);
  const quai = /quai|mole/.test(nature);
  if (!quai) return null;
  // Les repères de quai sont terrestres. La position d'approche doit rester sur l'eau,
  // sinon conclure() la recale après que l'horloge a déjà résolu le mouvement.
  const eau = solNaval?.glisser(ref.x, ref.y, 'eau');
  return { ref, quai, approche: eau ? { x: eau[0], y: eau[1] } : ref };
}
function routeAuQuai(navire, secteurBut, pointBut, { carte, types, verite, vitesseForcee = null }) {
  const centre = (id) => carte?.secteurs?.find((s) => s.id === id)?.centre;
  const origine = Number.isFinite(navire.x) && Number.isFinite(navire.y) ? [navire.x, navire.y] : centre(navire.secteur);
  if (!origine || !Number.isFinite(pointBut?.x) || !Number.isFinite(pointBut?.y)) return null;
  const but = [pointBut.x, pointBut.y];
  const vent = ventDe(verite), meilleurs = new Map([[navire.secteur, 0]]), precedents = new Map(), fermes = new Set();
  if (navire.secteur === secteurBut) {
    const cap = capVers({ x: origine[0], y: origine[1] }, { x: but[0], y: but[1] });
    const kmh = vitesseForcee ?? vitesseNavire(ficheDe(types, navire), navire.type, cap, vent).kmh;
    return kmh > 0 ? [{ de: navire.secteur, vers: secteurBut, a: origine, b: but, kmh }] : null;
  }
  while (true) {
    let u = null;
    for (const [id, cout] of meilleurs) if (!fermes.has(id) && (u === null || cout < meilleurs.get(u))) u = id;
    if (u === null || u === secteurBut) break;
    fermes.add(u);
    const A = u === navire.secteur ? origine : centre(u);
    if (!A) continue;
    for (const lien of carte.liens || []) {
      const vers = lien.de === u ? lien.vers : lien.vers === u ? lien.de : null;
      if (!vers || (lien.par !== 'eau' && !(vers === secteurBut && lien.par === 'quai'))) continue;
      const B = vers === secteurBut ? but : centre(vers);
      if (!B) continue;
      const distance = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const cap = capVers({ x: A[0], y: A[1] }, { x: B[0], y: B[1] });
      const kmh = vitesseForcee ?? vitesseNavire(ficheDe(types, navire), navire.type, cap, vent).kmh;
      if (!(kmh > 0)) continue;
      const cout = meilleurs.get(u) + distance / (kmh * 1000) * 60;
      if (cout < (meilleurs.get(vers) ?? Infinity)) { meilleurs.set(vers, cout); precedents.set(vers, { de: u, a: A, b: B, kmh }); }
    }
  }
  if (!meilleurs.has(secteurBut)) return null;
  const route = [];
  for (let v = secteurBut; v !== navire.secteur;) {
    const etape = precedents.get(v);
    if (!etape) return null;
    route.unshift({ ...etape, vers: v }); v = etape.de;
  }
  return route;
}
function avancerSurRoute(navire, route, minutes) {
  let reste = Math.max(0, minutes), ecoule = 0, terminee = true;
  const etapes = route || [];
  for (let i = 0; i < etapes.length; i++) {
    const e = etapes[i];
    if (!(reste > 0)) { terminee = false; break; }
    const distance = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
    const duree = distance / (e.kmh * 1000) * 60;
    if (reste >= duree) {
      navire.x = e.b[0]; navire.y = e.b[1]; navire.secteur = e.vers;
      reste -= duree; ecoule += duree;
    } else {
      const part = reste / duree;
      navire.x = Math.round(e.a[0] + (e.b[0] - e.a[0]) * part);
      navire.y = Math.round(e.a[1] + (e.b[1] - e.a[1]) * part);
      navire.secteur = e.de; ecoule += reste; reste = 0; terminee = false;
    }
  }
  return { ecoule, reste, terminee };
}
function distancePointSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / n));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// le plan du château et les enceintes closes, lus une fois ; `chateau: null` passé à tenir() n'écrit aucun poste
let CHATEAU = undefined;
const chateauParDefaut = () => (CHATEAU === undefined ? (CHATEAU = (() => { const plan = lirePlan(); return plan ? { plan, enceintes: enceintesCloses() } : null; })()) : CHATEAU);
/** Le lieu du plan que nomme l'ordre (son id, ou son nom au bout du texte « quartier — lieu »), sinon celui où tombe son point, à 40 m près — parmi ceux que le camp connaît. */
function lieuDeLOrdre(plan, lieu, camp) {
  if (!lieu) return { l: null, inconnu: false };
  const refs = [lieu.chateau, lieu.texte, String(lieu.texte || '').split(' — ').pop()].filter((t) => t != null && t !== '');
  for (const ref of refs) { const l = trouverLieu(plan, ref, camp); if (l) return { l, inconnu: false }; }
  const l = lieuAuPoint(plan, lieu.x, lieu.y, { camp });
  return { l, inconnu: !!lieu.chateau && !l };      // un lieu du plan que ce camp ne connaît pas : rien n'est posé
}

// les mêmes tables que outils/executer.mjs
export const POSTURE = {
  'se-porter': 'en rangs, arrivée', 'se-replier': 'repliée, en rangs', 'quitter-la-carte': 'quitte le champ de bataille', tenir: 'tient', 'tenir-rempart': 'sur le rempart',
  renforcer: 'en renfort', 'placer-reserve': 'en réserve', 'bloquer-porte': 'bloque la porte', 'couper-route': 'coupe la route',
  patrouiller: 'en patrouille', 'surveiller-route': 'surveille la route', rester: null,
  reconnaitre: 'en reconnaissance', 'avancer-artere': 'avance par l\'artère', contourner: 'contourne', 'mettre-surete': 'en sûreté',
  'engager-reserve': 'engagée', relever: 'relève', 'deplacer-engins': 'engins en place', escorter: 'en escorte',
  'preparer-echelles': 'prépare échelles et béliers', 'se-reposer': 'au repos', 'garder-tresor': 'garde le trésor',
  'securiser-greniers': 'garde les greniers', 'guetter-ciel': 'guette le ciel', 'retenir-tir': 'retient son tir',
  masquer: 'masquée', 'se-cacher': 'cachée', couvrir: 'couvre par le tir', 'bloquer-rade': 'bloque la rade',
  requisitionner: 'réquisitionne les vivres', 'ouvrir-porte': 'tient la porte ouverte aux siens',
  'distribuer-grain': 'distribue du grain', proclamer: 'fait une proclamation', 'pendre-pillards': 'pend les pillards',
};
export const MARCHES = new Set(['se-porter', 'se-replier', 'quitter-la-carte', 'renforcer', 'placer-reserve', 'bloquer-porte', 'couper-route',
  'reconnaitre', 'avancer-artere', 'contourner', 'mettre-surete', 'engager-reserve', 'relever', 'deplacer-engins', 'escorter', 'requisitionner', 'ouvrir-porte',
  'distribuer-grain', 'proclamer', 'pendre-pillards']);
const A_PIED = new Set(['troupes', 'engins', 'soutiens']);
const NOBEIT = ['en déroute', 'rendu', 'abattu', 'détruite'];
const FORMES = { ligne: 'en ligne', colonne: 'en colonne', assaut: 'en assaut', defense: 'en défense' };
const A_L_ARRIVEE = /^(une fois|d[èe]s|sit[ôo]t|apr[èe]s|[àa])[\s'’].{0,30}(arriv|en place|sur place|parvenu|rendu)/i;
const sansCondition = (si) => !String(si || '').trim() || (String(si).length <= 60 && A_L_ARRIVEE.test(String(si).trim()));
const plat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
const idsDe = (o) => [o.unite?.id, ...((o.bataille?.membres) || []).map((m) => m.id)].filter(Boolean);

/** Les libellés du catalogue d'une échelle (echelles/ville.json) → identifiant du verbe, pour lire le verbe d'une suite. */
export function libelles(catalogue) {
  const L = {};
  (function voir(x) {
    if (!x || typeof x !== 'object') return;
    if (typeof x.id === 'string' && x.id in POSTURE && typeof x.libelle === 'string') L[plat(x.libelle)] = x.id;
    for (const k in x) voir(x[k]);
  })(catalogue);
  for (const id of Object.keys(POSTURE)) L[plat(id)] ||= id;
  return L;
}

/**
 * Après regler() : écrit points, postures, formations, marches gardées et suites pour le morceau de temps [0, jusqu].
 * `ordres` : ceux passés à avancer() pour ce morceau (depart compté depuis le début du morceau). `base` : la minute du
 * tour où ce morceau commence.
 */
export function tenir(verite, r, { ordres = [], carte = null, types = null, jusqu = Infinity, base = 0, tour = 0, catalogue = null, etat = {}, chateau = undefined } = {}) {
  const suitesPrises = (etat.suites ||= new Set());
  const bilan = { poses: 0, postures: 0, en_marche: 0, rangees: 0, postees: 0, debarques: [], suites: [], attentes: [], portes: [] };
  const ch = chateau === undefined ? chateauParDefaut() : chateau;      // { plan, enceintes } : au Donjon Rouge, toute troupe tient un lieu du plan
  const L = libelles(catalogue), parId = Object.fromEntries((verite.pions || []).map((p) => [p.id, p]));
  const sect = (id) => carte?.secteurs?.find((s) => s.id === id), nomDe = (id) => sect(id)?.nom || id;
  const ou = positions(r, jusqu);
  // les troupes prises dans une question ou un combat : rien n'est écrit pour elles, l'arbitre ou le combat décide
  const prises = new Set();
  for (const t of r.tickets || []) if (t.minute <= jusqu && (t.par === 'arbitre' || t.type === 'combat' || t.type === 'porte' || t.type === 'bombarde')) for (const id of t.pions || []) prises.add(id);
  const refuses = new Set((r.refus || []).map((x) => x.pion));
  // LES PORTES OUVERTES AUX SIENS (verbe « ouvrir-porte », outils/horloge.mjs) : l'état daté de la porte, pour ce morceau.
  // Ouverte et pas encore refermée à la fin du morceau : etat « ouverte », avec qui l'a ouverte et quand. Refermée : « fermee ».
  for (const O of r.ouvertures || []) {
    const P = verite.portes?.[O.porte];
    if (!P || P.muree || O.de > jusqu) continue;
    const refermee = O.a != null && O.a <= jusqu;
    if (!refermee && P.etat === 'fermee' && P.points > 0) { P.etat = 'ouverte'; P.ouverte = { par: O.par, camp: O.camp, tour, minute: base + O.de }; bilan.portes.push({ porte: O.porte, etat: 'ouverte', minute: base + O.de, par: O.par, camp: O.camp }); }
    else if (refermee && P.etat === 'ouverte' && P.ouverte) { delete P.ouverte; P.etat = 'fermee'; bilan.portes.push({ porte: O.porte, etat: 'fermee', minute: base + O.a }); }
    if (refermee) P.derniere_ouverture = { tour, de: base + (O.suite ? 0 : O.de), a: base + O.a, par: O.par, camp: O.camp, passes: (O.passes || []).length };
  }

  // l'ordre qui vaut pour chaque troupe, par la même règle que l'horloge (outils/horloge.mjs, avancer) : le neuf avant
  // l'ancien ; à égalité, celui qui la nomme seule avant celui de sa bataille ; à rang égal, le dernier écrit
  const ordreDe = {};
  for (const x of ordres) {
    if (!x?.o || x.o.reorganisation || x.o.verbe?.id === 'reorganiser' || x.o.message?.mission) continue;
    const collectif = !!x.o.bataille;
    for (const id of idsDe(x.o)) {
      const d = ordreDe[id];
      if (!d || (d.ancien && !x.ancien)) { ordreDe[id] = x; continue; }
      if (!d.ancien && x.ancien) continue;
      if (!(collectif && !d.o.bataille)) ordreDe[id] = x;
    }
  }

  // sans ordre neuf, la troupe poursuit sa marche gardée, ou reçoit l'ordre parti au tour d'avant (comme le fait l'horloge)
  const deBut = (id, b) => {
    const repere = b.verbe === 'debarquer' ? reperesLittoraux.find((r) => platLittoral(r.nom) === platLittoral(b.lieu)) : null;
    return { siege: null, depart: 0, sans_feuille: true, o: { unite: { id }, verbe: { id: b.verbe === 'debarquer' || b.verbe in POSTURE ? b.verbe : 'se-porter' }, lieu: { secteur: { id: b.vers }, x: b.x, y: b.y, texte: b.lieu, ...(repere ? { repere: { nom: repere.nom } } : {}) } } };
  };
  for (const d of verite.ordres_differes || []) if (d?.but?.vers && (d.tour == null || d.tour === tour) && (!ordreDe[d.pion] || ordreDe[d.pion].ancien)) ordreDe[d.pion] = deBut(d.pion, d.but);
  for (const p of verite.pions || []) if (p.en_marche?.vers && (!ordreDe[p.id] || ordreDe[p.id].ancien)) ordreDe[p.id] = deBut(p.id, p.en_marche);

  // l'ordre neuf d'une troupe que le suivi n'exécute pas, et qu'aucune question ne porte déjà : dit une fois à l'arbitre
  // (comme le moteur de tour listait ses « laissés »), au lieu d'être passé sous silence
  const dits = (etat.laisses ||= {});
  // les troupes dont l'ordre attend encore son moment (« à la nuit tombée », un signal…) : l'horloge ne les a pas fait
  // partir, le suivi ne les met ni en marche ni à un autre point
  const attendent = new Set(r.attendent || []);
  // DÉBARQUER : l'ordre du passager entraîne son navire porteur jusqu'au quai, selon vent, vitesse et route maritime.
  // Une rencontre navale sur la route laisse le mouvement à l'arbitre ; le navire n'est jamais téléporté au quai.
  // Le livret limite le débarquement à deux pions par quai et par heure, même si plusieurs unités reçoivent le même ordre.
  const vus = (etat.vus ||= new Set()), mouvementsNavires = new Map(), remorqueursEngages = new Set();
  const cleQuai = (c) => c?.ref ? (c.ref.id || platLittoral(c.ref.nom)) : null;
  const destinationCommune = (navire) => {
    const passagers = Object.entries(ordreDe).filter(([pid, x]) => parId[pid]?.a_bord_de === navire.id && x.o?.verbe?.id === 'debarquer' && x.o.lieu && (x.depart || 0) <= jusqu && (parId[pid]?.effectif || 0) > 0);
    const destinations = passagers.map(([, x]) => cleQuai(lieuDeDebarquement(x.o.lieu)));
    const quais = new Set(destinations.filter(Boolean));
    if (!passagers.length) return null;
    if (destinations.some((q) => !q) || quais.size !== 1) return { conflit: true };
    return { quai: [...quais][0] };
  };
  const destinationRemorque = (navire, cible, secteurBut) => {
    // Le remorquage part du port, mais sa destination peut être un autre secteur relié par une voie d'eau
    // (notamment le môle au grain, rattaché à nera-amont). routeAuQuai valide déjà la navigabilité du trajet.
    if (navire.type !== 'cogues' || navire.secteur !== 'port') return null;
    const commun = destinationCommune(navire);
    if (!commun || commun.conflit || commun.quai !== cleQuai(cible)) return { conflit: true };
    const remorqueur = Object.entries(ordreDe).map(([id, x]) => ({ id, x, p: parId[id] }))
      .find(({ id, x, p }) => p?.camp === navire.camp && p.type === 'galeres' && !NOBEIT.includes(p.etat) && !x.ancien && !x.sans_feuille && !attendent.has(id) && (x.depart || 0) <= jusqu && x.o?.verbe?.id === 'se-porter'
        && p.secteur === 'port'
        && /remorqu/i.test([x.o.but, x.o.roles, x.o.suite].filter(Boolean).join(' '))
        && ([x.o.but, x.o.roles, x.o.suite].filter(Boolean).join(' ').match(/[\w-]+/g) || []).includes(navire.id)
        && cleQuai(lieuDeDebarquement(x.o.lieu)) === cleQuai(cible)
        && (p.nefs || 0) >= (navire.nefs || 1));
    if (!remorqueur) return null;
    if (remorqueursEngages.has(remorqueur.id)) return { conflit: true, raison: `${remorqueur.p.nom} ne peut remorquer deux groupes de cogues à la fois` };
    return remorqueur;
  };
  const signalerDebarquement = (id, raison) => {
    const cle = `debarquement-attente|${id}|${raison}`;
    if (vus.has(cle)) return;
    vus.add(cle); bilan.attentes.push({ pion: id, raison, laisse: true });
  };
  // Un ordre de débarquement du navire et un ordre de déplacement de ses passagers
  // vers des quais différents sont incompatibles : ce n'est ni un refus du quai ni
  // une route impossible. Aucun des deux ordres ne l'emporte sur l'autre.
  const destinationOrdreQuai = (x) => {
    if (!['debarquer', 'se-porter'].includes(x?.o?.verbe?.id) || !x.o.lieu) return null;
    const quai = lieuDeDebarquement(x.o.lieu);
    return quai ? cleQuai(quai) : null;
  };
  for (const navire of verite.pions || []) {
    const ordreNavire = ordreDe[navire.id];
    if (!types || familleDe(types, navire.type) !== 'navires' || ordreNavire?.o?.verbe?.id !== 'debarquer'
      || ordreNavire.ancien || ordreNavire.sans_feuille || (ordreNavire.depart || 0) > jusqu) continue;
    const quaiNavire = destinationOrdreQuai(ordreNavire);
    if (!quaiNavire) continue;
    const passagersEnConflit = Object.entries(ordreDe).filter(([pid, x]) => {
      const passager = parId[pid];
      if (passager?.a_bord_de !== navire.id || x.ancien || x.sans_feuille || (x.depart || 0) > jusqu) return false;
      const quaiPassager = destinationOrdreQuai(x);
      return quaiPassager && quaiPassager !== quaiNavire;
    });
    if (!passagersEnConflit.length) continue;
    const noms = passagersEnConflit.map(([pid]) => parId[pid]?.nom || pid).join(', ');
    const raison = `conflit de destination, pas refus d'accostage : ${navire.nom} reçoit l'ordre d'aller à ${lieuDeDebarquement(ordreNavire.o.lieu).ref.nom}, tandis que ${noms} reçoit un ordre vers un autre quai ; navire et passagers restent où ils sont jusqu'à coordination`;
    dits[navire.id] = true;
    signalerDebarquement(navire.id, raison);
    for (const [pid] of passagersEnConflit) {
      dits[pid] = true;
      signalerDebarquement(pid, raison);
    }
  }
  const candidatsDebarquement = Object.entries(ordreDe).map(([id, x], ordre) => ({ id, x, ordre }))
    .filter(({ id, x }) => ordreDe[id] === x && !dits[id] && x.o?.verbe?.id === 'debarquer' && parId[id]?.a_bord_de)
    .sort((a, b) => (a.x.depart || 0) - (b.x.depart || 0) || a.ordre - b.ordre);
  for (const [id, x] of Object.entries(ordreDe)) if (!x.sans_feuille && x.o?.verbe?.id !== 'debarquer' && parId[id]?.en_marche?.verbe === 'debarquer') delete parId[id].en_marche;
  for (const { id, x } of candidatsDebarquement) {
    const p = parId[id], o = x.o;
    if (!p || NOBEIT.includes(p.etat) || !(p.effectif > 0) || prises.has(id) || attendent.has(id) || (x.depart || 0) > jusqu) continue;
    const navire = parId[p.a_bord_de], cible = lieuDeDebarquement(o.lieu), secteur = o.lieu?.secteur?.id;
    if (!navire || !types || familleDe(types, navire.type) !== 'navires' || navire.camp !== p.camp) {
      signalerDebarquement(id, `débarquement refusé : le navire porteur « ${p.a_bord_de} » est introuvable ou n'appartient pas à ce camp`); continue;
    }
    if (!cible || !secteur) {
      signalerDebarquement(id, 'débarquement en attente : choisis un quai connu'); continue;
    }
    if (!cible.quai && !['chalands', 'barques'].includes(navire.type)) {
      signalerDebarquement(id, `débarquement refusé : ${navire.nom} ne peut débarquer qu'à un quai`); continue;
    }
    const cleMouvement = `${navire.id}|${cible.ref.id || platLittoral(cible.ref.nom)}`;
    let mouvement = mouvementsNavires.get(navire.id);
    if (mouvement && mouvement.cible !== cleMouvement) { signalerDebarquement(id, `${navire.nom} reçoit des ordres de débarquement vers plusieurs quais dans le même tour ; chaque navire ne peut suivre qu'une destination implicite à la fois`); continue; }
    if (!mouvement) {
      const commun = destinationCommune(navire);
      const remorque = destinationRemorque(navire, cible, secteur);
      mouvement = { cible: cleMouvement, atteint: false, minute: x.depart || 0, bloque: null };
      const distanceInitiale = Number.isFinite(navire.x) && Number.isFinite(navire.y) ? Math.hypot(navire.x - cible.ref.x, navire.y - cible.ref.y) : Infinity;
      if (commun?.conflit || (commun?.quai && commun.quai !== cleQuai(cible))) {
        mouvement.bloque = `${navire.nom} et ses passagers n'ont pas une destination de débarquement commune ; la première destination ne décide pas pour les autres`;
      } else if (distanceInitiale <= DISTANCE_ACCOSTAGE_M) {
        // Le quai est déjà atteint : les secteurs décrivent de grandes zones, et leur frontière ne doit pas annuler la proximité physique.
        mouvement.atteint = true;
        navire.secteur = secteur;
        navire.posture = `accosté à ${cible.ref.nom}`; navire.lieu = cible.ref.nom;
        for (const q of verite.pions || []) if (q.a_bord_de === navire.id) { q.x = navire.x; q.y = navire.y; q.secteur = secteur; q.lieu = navire.lieu; }
      }
      else if (ordreDe[navire.id] && (!remorque || remorque.conflit)) mouvement.bloque = remorque?.raison || `${navire.nom} a déjà un ordre propre ; le moteur ne détourne pas son navire pour ce débarquement`;
      else {
        if (remorque?.conflit) {
          mouvement.bloque = remorque.raison || `${navire.nom} et ses passagers n'ont pas tous reçu le même quai : le remorquage ne choisit pas à leur place`;
        }
        const route = mouvement.bloque ? null : routeAuQuai(navire, secteur, cible.approche, { carte, types, verite });
        if (!route?.length && !mouvement.bloque) mouvement.bloque = `${navire.nom} ne trouve pas de route navigable vers ${cible.ref.nom}`;
        if (mouvement.bloque && remorque && !remorque.conflit) {
          const r = remorque.p;
          if (remorqueursEngages.has(r.id)) mouvement.bloque = `${r.nom} ne peut remorquer deux groupes de cogues à la fois`;
          else {
            remorqueursEngages.add(r.id);
            const approche = routeAuQuai(r, navire.secteur, { x: navire.x, y: navire.y }, { carte, types, verite });
            if (!approche?.length && Math.hypot((r.x || 0) - (navire.x || 0), (r.y || 0) - (navire.y || 0)) > 60) mouvement.bloque = `${r.nom} ne trouve pas de route pour rejoindre ${navire.nom}`;
            else {
              const routeRemorquee = routeAuQuai(navire, secteur, cible.approche, { carte, types, verite, vitesseForcee: 1 });
              const rencontreSur = (q, chemin) => chemin?.some((e) => (verite.pions || []).some((ennemi) => ennemi.id !== q.id && ennemi.camp && ennemi.camp !== q.camp && ennemi.camp !== 'peuple' && (ennemi.effectif > 0 || ennemi.nefs > 0) && familleDe(types, ennemi.type) === 'navires' && Number.isFinite(ennemi.x) && Number.isFinite(ennemi.y) && [e.de, e.vers].includes(ennemi.secteur) && distancePointSegment([ennemi.x, ennemi.y], e.a, e.b) <= 200));
              if (!routeRemorquee?.length) mouvement.bloque = `aucune route d'eau praticable pour remorquer ${navire.nom} vers ${cible.ref.nom}`;
              else if (rencontreSur(r, approche) || rencontreSur(navire, routeRemorquee)) mouvement.bloque = `rencontre navale sur la route de remorquage de ${navire.nom} : résous d'abord le face-à-face`;
              else {
                const limite = Math.max(0, jusqu - (x.depart || 0));
                const rejoint = avancerSurRoute(r, approche || [], limite);
                const distanceRdv = Math.hypot(r.x - navire.x, r.y - navire.y);
                if (!rejoint.terminee || distanceRdv > 60) {
                r.marche_au_tour = tour; r.lieu = `${nomDe(r.secteur)} — en route pour rejoindre ${navire.nom}`;
                r.posture = `en route pour rejoindre ${navire.nom} et le remorquer`;
                mouvement.bloque = `${r.nom} n'a pas encore rejoint ${navire.nom} pour l'atteler`;
                } else {
                  const attelage = 15, reste = Math.max(0, limite - rejoint.ecoule - attelage);
                  const avance = avancerSurRoute(navire, routeRemorquee, reste);
                  r.x = navire.x; r.y = navire.y; r.secteur = navire.secteur;
                  const distanceFinale = Math.hypot(navire.x - cible.ref.x, navire.y - cible.ref.y);
                  mouvement.atteint = distanceFinale <= DISTANCE_ACCOSTAGE_M;
                  if (mouvement.atteint) { navire.secteur = secteur; r.secteur = secteur; }
                  mouvement.minute = (x.depart || 0) + rejoint.ecoule + attelage + avance.ecoule;
                  r.marche_au_tour = tour; navire.marche_au_tour = tour;
                  r.posture = `remorque ${navire.nom} vers ${cible.ref.nom}`;
                  r.lieu = navire.lieu = mouvement.atteint ? `attelé à ${cible.ref.nom}` : `${nomDe(navire.secteur)} — remorqué vers ${cible.ref.nom}`;
                  navire.posture = mouvement.atteint ? `remorqué au quai par ${r.nom}` : `remorqué vers ${cible.ref.nom} par ${r.nom}`;
                  for (const q of verite.pions || []) if (q.a_bord_de === navire.id) { q.x = navire.x; q.y = navire.y; q.secteur = navire.secteur; q.lieu = navire.lieu; }
                  if (!mouvement.atteint) mouvement.bloque = `${navire.nom}, remorqué par ${r.nom}, a avancé vers ${cible.ref.nom} mais il lui reste ${Math.round(distanceFinale)} m ; les troupes restent à bord jusqu'à l'arrivée`;
                }
              }
            }
          }
        } else if (route?.length) {
          const ennemis = (verite.pions || []).filter((q) => q.id !== navire.id && q.camp && q.camp !== navire.camp && q.camp !== 'peuple' && (q.effectif > 0 || q.nefs > 0) && familleDe(types, q.type) === 'navires' && Number.isFinite(q.x) && Number.isFinite(q.y));
          const rencontre = route.map((e) => ennemis.find((q) => [e.de, e.vers].includes(q.secteur) && distancePointSegment([q.x, q.y], e.a, e.b) <= 200)).find(Boolean);
          if (rencontre) mouvement.bloque = `la route de ${navire.nom} vers ${cible.ref.nom} passe à portée de ${rencontre.nom} ; résous d'abord la rencontre navale`;
          else {
            let reste = Math.max(0, jusqu - (x.depart || 0)), ecoule = 0;
            for (const e of route) {
              if (!reste) break;
              const distance = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), duree = distance / (e.kmh * 1000) * 60;
              if (reste >= duree) { navire.x = e.b[0]; navire.y = e.b[1]; navire.secteur = e.vers; reste -= duree; ecoule += duree; }
              else { const part = reste / duree; navire.x = Math.round(e.a[0] + (e.b[0] - e.a[0]) * part); navire.y = Math.round(e.a[1] + (e.b[1] - e.a[1]) * part); ecoule += reste; reste = 0; }
            }
            const distanceFinale = Math.hypot(navire.x - cible.ref.x, navire.y - cible.ref.y);
            mouvement.atteint = distanceFinale <= DISTANCE_ACCOSTAGE_M;
            mouvement.minute = (x.depart || 0) + ecoule;
            if (ecoule > 0) {
              if (mouvement.atteint) navire.secteur = secteur;
              navire.marche_au_tour = tour;
              navire.posture = mouvement.atteint ? `accosté à ${cible.ref.nom}` : `en route vers ${cible.ref.nom} pour débarquer`;
              navire.lieu = mouvement.atteint ? cible.ref.nom : `${nomDe(navire.secteur)} — en route vers ${cible.ref.nom}`;
              for (const q of verite.pions || []) if (q.a_bord_de === navire.id) { q.x = navire.x; q.y = navire.y; q.secteur = navire.secteur; q.lieu = navire.lieu; }
            }
            if (!mouvement.atteint) mouvement.bloque = `${navire.nom} a fait route vers ${cible.ref.nom}, mais il lui reste ${Math.round(distanceFinale)} m ; les troupes restent à bord jusqu'à l'arrivée`;
          }
        }
      }
      mouvementsNavires.set(navire.id, mouvement);
    }
    if (!mouvement.atteint) {
      if (!mouvement.ordrePropre) p.en_marche = { vers: secteur, x: cible.ref.x, y: cible.ref.y, lieu: cible.ref.nom, verbe: 'debarquer', depuis: p.en_marche?.depuis ?? tour, avance: 0 };
      signalerDebarquement(id, mouvement.bloque || `${navire.nom} n'a pas atteint ${cible.ref.nom}`); continue;
    }
    const xTerre = Number.isFinite(o.lieu.x) ? o.lieu.x : cible.ref.x, yTerre = Number.isFinite(o.lieu.y) ? o.lieu.y : cible.ref.y;
    const ennemi = (verite.pions || []).find((q) => q.id !== id && q.camp && q.camp !== p.camp && q.camp !== 'peuple' && q.effectif > 0 && !q.a_bord_de && !NOBEIT.includes(q.etat)
      && q.secteur === secteur && Number.isFinite(q.x) && Number.isFinite(q.y) && Math.hypot(q.x - xTerre, q.y - yTerre) <= 100);
    if (ennemi) { signalerDebarquement(id, `${cible.ref.nom} est contesté par ${ennemi.nom} ; le débarquement demande d'abord la résolution du combat`); continue; }
    const debut = base + Math.max(x.depart || 0, mouvement.minute), fin = Number.isFinite(jusqu) ? base + jusqu : base + 720;
    const premiereHeure = Math.floor(debut / 60), derniereHeure = Math.floor(Math.max(debut, fin - 1e-6) / 60);
    const quai = cible.ref.id || platLittoral(cible.ref.nom);
    let heure = premiereHeure;
    const cleHeure = (h) => `debarquement|${quai}|${h}`;
    const placesOccupees = (h) => [...vus].filter((v) => v === cleHeure(h) || v.startsWith(`${cleHeure(h)}|`)).length;
    while (heure <= derniereHeure && placesOccupees(heure) >= 2) heure++;
    if (heure > derniereHeure) { signalerDebarquement(id, `${cible.ref.nom} a déjà reçu deux pions cette heure ; le suivant attend l'heure prochaine`); continue; }
    vus.add(`${cleHeure(heure)}|${placesOccupees(heure)}`); dits[id] = true;
    p.x = xTerre; p.y = yTerre; p.secteur = secteur; p.lieu = o.lieu.texte || cible.ref.nom;
    delete p.a_bord_de; delete p.en_marche;
    p.posture = cible.quai ? 'débarqué au quai' : 'débarqué en désordre';
    bilan.poses++;
    bilan.debarques.push({ pion: id, navire: navire.id, lieu: p.lieu, minute: heure * 60, quai: cible.ref.nom, en_desordre: !cible.quai });
  }
  // l'état d'avant ce morceau : une troupe déjà en formation, ou déjà au lieu que dit son ordre, n'est pas replacée
  const avant = Object.fromEntries((verite.pions || []).map((p) => [p.id, { lieu: p.lieu, formation: !!p.formation }]));
  const laisser = (id, x, raison) => {
    if (x.ancien || x.sans_feuille || dits[id]) return;
    if (types && !['troupes', 'engins', 'soutiens', 'defenses'].includes(familleDe(types, parId[id]?.type))) return;      // dragons, personnes, navires : l'horloge en dit déjà le sort
    dits[id] = true;
    bilan.attentes.push({ pion: id, raison: `ordre non exécuté par l'horloge (${x.o.verbe?.libelle || x.o.verbe?.id || '?'}) : ${raison}`, laisse: true });
  };
  // CE QUE L'HORLOGE NE DÉPLACE PAS : un dragon, un navire, une troupe embarquée sans débarquement valide. Leur ordre neuf est dit une fois à
  // l'arbitre (section « à toi » du dossier) au lieu d'être passé sous silence : sans cela il croit la chose faite, et
  // ne la découvre qu'en relisant les ordres (« HORLOGE FAUSSE : le dragon n'a pas été posé », « n'a pas débarqué »).
  if (types) {
    const RESTE_LA = new Set(['tenir', 'rester', 'garder', 'se-reposer', 'se-cacher', 'se-mettre-en-surete']);
    for (const [id, x] of Object.entries(ordreDe)) {
      const p = parId[id], o = x.o, verbe = o?.verbe?.id;
      if (!p || !o || x.ancien || x.sans_feuille || dits[id] || (x.depart || 0) > jusqu || attendent.has(id)) continue;
      if (NOBEIT.includes(p.etat)) continue;
      const fam = familleDe(types, p.type), embarquee = !!p.a_bord_de;
      if (!embarquee && fam !== 'dragons' && fam !== 'navires') continue;
      if (verbe === 'debarquer') continue;      // traité plus haut avec le navire porteur et le quai demandé
      const lib = o.verbe?.libelle || verbe || '?', dest = o.lieu?.secteur?.id || p.secteur;
      const ou_ = o.lieu?.texte || o.lieu?.secteur?.nom || nomDe(dest);
      // une question à l'arbitre (ou un arrêt du temps sur un navire) porte déjà cet ordre : rien à redire
      const siens = (r.tickets || []).filter((t) => t.minute <= jusqu && (t.pions || []).includes(id));
      if (siens.some((t) => t.par === 'arbitre' || t.type === 'navire')) continue;
      const regle = siens.some((t) => t.type === 'dragon');
      // rester où l'on est, sans cible : rien à faire (sauf un dragon en vol à qui l'on dit de se poser)
      if (!embarquee && dest === p.secteur && !o.cible && (RESTE_LA.has(verbe) || (verbe === 'se-poser' && !/vol/.test(p.posture || '')))) continue;
      dits[id] = true;
      bilan.attentes.push({ pion: id, laisse: true, raison: embarquee
        ? `ordre « ${lib} » (${ou_}) : la troupe est à bord, l'horloge ne débarque personne — mets-la à terre toi-même (poser) si l'ordre le veut`
        : fam === 'dragons'
          ? `ordre « ${lib} » (${ou_}) : l'horloge ne déplace pas un dragon${regle ? " — son action est réglée (voir « réglé par l'horloge » : colère, tests et têtes baissées sont faits, ne la rejoue pas), mais lui n'a pas bougé" : ''} ; place-le toi-même (poser) et écris sa posture`
          : `ordre « ${lib} » (${ou_}) : l'horloge ne déplace pas un navire — fais-le toi-même` });
    }
  }
  for (const [id, x] of Object.entries(ordreDe)) {
    const p = parId[id], o = x.o, verbe = o.verbe?.id;
    if (!p || !p.secteur || p.a_bord_de || NOBEIT.includes(p.etat) || !(p.effectif > 0 || p.effectif == null)) continue;
    if (prises.has(id) || (x.depart || 0) > jusqu || attendent.has(id)) continue;
    if (refuses.has(id)) { laisser(id, x, (r.refus || []).find((y) => y.pion === id)?.raison || 'refusé'); continue; }
    if (verbe === 'debarquer') continue;      // déjà à terre, ou motif précis consigné par le résolveur de débarquement
    if (o.verbe?.libre) { laisser(id, x, 'ordre en phrases'); continue; }
    if (r.rangs?.[id] === 'couverture' || r.rangs?.[id] === 'réserve') continue;      // rangée par l'horloge dans l'assaut de sa bataille : elle couvre ou reste, rien à poser ni à signaler
    // UN ORDRE DE TIR : si l'horloge a ouvert le tir, l'ordre EST exécuté — le dossier disait « non exécuté » d'un tir joué
    if (['tirer-colonne', 'tirer-vue', 'couvrir'].includes(verbe) && (r.tickets || []).some((t) => t.type === 'tir' && t.tireur === id && t.minute <= jusqu)) continue;
    if (['tirer-colonne', 'tirer-vue', 'couvrir'].includes(verbe)) { laisser(id, x, "ordre de tir : l'horloge n'a trouvé aucune troupe ennemie à portée de son arme (la distance est dans les évènements de l'horloge)"); continue; }
    if (!(verbe in POSTURE)) { laisser(id, x, 'verbe que le suivi ne sait pas poser'); continue; }
    if (o.cible) { laisser(id, x, 'l\'ordre désigne une cible'); continue; }
    // UNE PERSONNE DANS SON QUARTIER : Otto passant de la tour de la Main à Maegor, 83 m plus loin, pour être à portée de voix de son
    // capitaine. Elle ne marche pas de quartier en quartier (l'arbitre en juge), mais d'un point à l'autre du même quartier, oui.
    const personneSurPlace = types && familleDe(types, p.type) === 'personnes' && (o.lieu?.secteur?.id || p.secteur) === p.secteur && Number.isFinite(o.lieu?.x) && Number.isFinite(o.lieu?.y);
    if (types && !A_PIED.has(familleDe(types, p.type)) && !personneSurPlace && (MARCHES.has(verbe) || (o.lieu?.secteur?.id || p.secteur) !== p.secteur)) { laisser(id, x, 'cette troupe ne marche pas de quartier en quartier'); continue; }
    const dest = o.lieu?.secteur?.id || p.secteur, venue = ou[id]?.secteur === p.secteur;      // entrée dans ce quartier pendant ce morceau
    const but = { vers: dest, x: o.lieu?.x ?? undefined, y: o.lieu?.y ?? undefined, lieu: o.lieu?.texte || o.lieu?.secteur?.nom || nomDe(dest), posture: POSTURE[verbe] ?? undefined, verbe };

    if (p.secteur === dest) {
      const arrivee = venue || !!p.en_marche;
      if (!arrivee && x.ancien) continue;                       // un ordre ancien déjà accompli : on ne replace pas la troupe
      if (p.en_marche) delete p.en_marche;
      // on ne replace que ce qui est ARRIVÉ, ou la troupe qu'un ordre neuf envoie à un autre lieu que celui où elle est
      // déjà posée ; déjà en formation sans avoir bougé : on ne la déplace pas (le plus prudent)
      // UN ORDRE DE BATAILLE AVEC DES RÔLES, dans une enceinte close : le lieu de l'ordre n'est pas le poste de chacun.
      // On lit les rôles (outils/roles-chateau.mjs) : nets, ils donnent les détachements de la troupe ; sinon elle GARDE
      // ses postes, au lieu d'être rangée avec toute la bataille au point unique de l'ordre.
      const enCh = !!(ch?.plan && ch.enceintes?.includes(p.secteur) && p.camp), dejaP = Array.isArray(p.postes) && p.postes.length > 0;
      const rl = enCh && o.bataille && typeof o.roles === 'string' && o.roles.trim() ? postesDesRoles(ch.plan, o.roles, p, (o.bataille.membres || []).map((m) => ({ id: m.id, nom: m.nom || parId[m.id]?.nom })), p.camp) : null;
      const parRoles = !!(rl?.postes || (rl?.garde && dejaP));
      // HORS LES MURS, UN ORDRE NEUF QUI L'ENVOIE AILLEURS LA FAIT PARTIR : une troupe en formation, ou dont le lieu porte déjà
      // le nom de l'ordre, restait sur place même à un kilomètre et demi du point ordonné. Elle s'y porte si le point est à plus
      // de ECART_PART_M, que l'ordre est de ce tour, et qu'elle n'est pas en face à face (l'ennemi à 300 m : outils/horloge.mjs).
      const ECART_PART_M = 150;
      const ecart = but.x !== undefined && but.y !== undefined && Number.isFinite(p.x) && Number.isFinite(p.y) ? Math.hypot(p.x - but.x, p.y - but.y) : 0;
      const enFace = (r.faces || []).some((f) => f.pion === id && f.minute <= jusqu);
      const part = !arrivee && !x.ancien && !x.sans_feuille && ecart > ECART_PART_M && !enFace && sect(p.secteur)?.dedans !== true;
      const garde = parRoles || (!arrivee && !part && (avant[id]?.formation || (!!avant[id]?.lieu && avant[id].lieu === but.lieu)));
      if (!garde && but.x !== undefined && but.y !== undefined && (p.x !== but.x || p.y !== but.y)) { p.x = but.x; p.y = but.y; delete p.formation; bilan.poses++; }
      if (!parRoles && (arrivee || but.x !== undefined) && !(garde && ecart > ECART_PART_M)) p.lieu = but.lieu;      // elle ne prend pas le nom d'un lieu où elle n'est pas
      // dans une enceinte close (le Donjon Rouge), la troupe tient un LIEU NOMMÉ du plan : le poste est écrit ici
      if (ch?.plan && ch.enceintes?.includes(p.secteur) && p.camp) {
        const { l, inconnu } = lieuDeLOrdre(ch.plan, o.lieu, p.camp), deja = Array.isArray(p.postes) && p.postes.length ? p.postes : null;
        if (rl?.postes) {
          const a = JSON.stringify(p.postes || null), nomL = (lid) => (ch.plan.lieux || []).find((z) => z.id === lid)?.nom || lid;
          p.postes = rl.postes;
          const gros = (ch.plan.lieux || []).find((q) => q.id === rl.postes[0].lieu), pt = gros ? pointLieu(ch.plan, gros) : null;
          if (pt) { [p.x, p.y] = pt; delete p.formation; }
          if (gros) p.lieu = gros.nom;
          if (JSON.stringify(p.postes) !== a) { bilan.postees++; bilan.attentes.push({ pion: id, raison: 'postes écrits d\'après les rôles de sa bataille (' + rl.lu + ') : ' + rl.postes.map((q) => q.effectif + ' à ' + nomL(q.lieu)).join(', '), laisse: true }); }
        } else if (rl?.garde && deja) {
          const cle = 'roles:' + tour + ':' + id;
          if (!dits[cle]) { dits[cle] = true; bilan.attentes.push({ pion: id, raison: 'garde ses postes : ' + rl.garde + ' — à placer d\'après les rôles si elle doit bouger', laisse: true }); }
        } else if (l) {
          // déjà à ce lieu : rien ; plusieurs détachements posés par l'arbitre : gardés, sauf un ordre neuf vers un autre lieu
          if (!deja?.some((q) => q.lieu === l.id) && !(deja?.length > 1 && (x.ancien || x.sans_feuille)) && poster(p, l, ch.plan)) bilan.postees++;
        } else if (inconnu) {
          if (!x.ancien && !x.sans_feuille && !dits[`poste:${id}`]) { dits[`poste:${id}`] = true; bilan.attentes.push({ pion: id, raison: 'l\'ordre nomme un lieu du château que son camp ne connaît pas : aucun poste écrit', laisse: true }); }
        } else if (venue && !deja) {
          // entrée sans lieu précis : la porte (ou la brèche) par où elle entre, la plus proche du quartier d'où elle vient
          const de = [...(r.evenements || [])].reverse().find((e) => e.pion === id && e.secteur === p.secteur && e.de && e.minute <= jusqu)?.de, c = sect(de)?.centre;
          let mieux = null;
          if (c) for (const q of ch.plan.lieux || []) {
            if (q.sans_nom || q.ailleurs || !connuDe(q, p.camp) || !(q.genre === 'porte' || /br[eè]che/i.test(`${q.id} ${q.nom}`))) continue;
            const pt = pointLieu(ch.plan, q), d = pt ? Math.hypot(pt[0] - c[0], pt[1] - c[1]) : Infinity;
            if (d < (mieux?.d ?? Infinity)) mieux = { q, d };
          }
          if (mieux && poster(p, mieux.q, ch.plan)) bilan.postees++;
        }
      }
      // RÉQUISITIONNER (livret, 14 bis) : la troupe est dans le quartier dit ; une fois par ordre neuf, ou à l'arrivée d'une marche
      if (verbe === 'requisitionner' && p.camp && (arrivee || (!x.ancien && !x.sans_feuille)) && !(etat.requis ||= {})[`${tour}:${id}`]) {
        etat.requis[`${tour}:${id}`] = true;
        const RV = reglagesVivres();
        const q = RV.actif ? requisitionner(verite, p.camp, p.secteur, { jour: verite.horloge?.jour ?? null, tour, secteur: sect, R: RV }) : { erreur: 'les vivres sont éteints' };
        if (q.erreur) bilan.attentes.push({ pion: id, raison: `réquisition refusée : ${q.erreur}`, laisse: true });
        else { (verite.vivres.faites ||= []).push({ tour, pion: id, camp: p.camp, secteur: p.secteur, rations: q.rations, colere: q.colere, contre: q.contre, colere_avant: q.colere_avant, contre_avant: q.contre_avant, magasins: q.magasins }); bilan.requisitions = (bilan.requisitions || 0) + 1; }
      }
      // LES GESTES POUR LE PEUPLE (livret, chapitre 12) : grain, proclamation, pillards pendus — comme la réquisition, une
      // fois par ordre neuf ou à l'arrivée d'une marche ; un seul geste compte par quartier et par tour
      // PAR HEURE, pas par tour : la troupe qui a cet ordre et reste dans le quartier refait le geste à chaque heure du tour
      // (trois heures de distribution ne valaient qu'une). `base` est la minute du tour où ce morceau commence.
      const heureDuTour = Math.max(0, Math.floor((base || 0) / 60));
      if (verbe in GESTES && p.camp && (arrivee || (!x.ancien && !x.sans_feuille)) && !(etat.gestes ||= {})[`${tour}:${heureDuTour}:${id}`]) {
        etat.gestes[`${tour}:${heureDuTour}:${id}`] = true;
        const RP = reglagesPeuple(), qualite = (q) => (types ? { ...(types[familleDe(types, q.type)]?.[q.type] || {}), ...(q.ecarts || {}) }.qualite : null) ?? 3;
        // « tient le quartier depuis le tour d'avant » : une troupe réglée du camp qui était déjà là au début de ce morceau
        const depuisAvant = (verite.pions || []).some((q) => q.camp === p.camp && q.secteur === p.secteur && q.effectif > 0 && !NOBEIT.includes(q.etat) && !q.en_marche
          && !ou[q.id] && (q.id !== id || !arrivee) && qualite(q) >= RP.qualite_disciplinee && (!types || A_PIED.has(familleDe(types, q.type))));
        const voisinsDe = (s) => (carte?.liens || []).filter((l) => l.de === s || l.vers === s).map((l) => (l.de === s ? l.vers : l.de));
        const g = jouerGeste(verite, verbe, { pion: id, camp: p.camp, quartier: p.secteur, tour, heure: heureDuTour, jour: verite.horloge?.jour ?? null, secteur: sect, voisins: voisinsDe, types, tenu_depuis_avant: depuisAvant, R: reglagesVivres(), RP });
        if (g.erreur) bilan.attentes.push({ pion: id, raison: `${GESTES[verbe]} : refusé — ${g.erreur}`, laisse: true });
        else bilan.gestes = (bilan.gestes || 0) + 1;
      }
      if (but.posture && p.posture !== but.posture && (arrivee || !/^(tenir|se-porter|se-replier)$/.test(verbe))) { p.posture = but.posture; bilan.postures++; }
      // le second maillon de l'ordre
      if (o.suite?.verbe && !x.suite_de && !suitesPrises.has(id) && (arrivee || !x.ancien)) {
        suitesPrises.add(id);
        const s = { verbe: o.suite.verbe, id: L[plat(o.suite.verbe)] || null, vers: o.suite.lieu?.secteur?.id, x: o.suite.lieu?.x, y: o.suite.lieu?.y,
          lieu: o.suite.lieu?.texte || o.suite.lieu?.secteur?.nom, si: o.suite.si || '', arret: o.arret || '', depuis: tour, de: p.secteur, apres: verbe, minute: base + (venue ? ou[id].minute : Math.min(jusqu, Math.max(0, x.depart || 0))) };
        const non = !sansCondition(s.si) ? `la suite attend « ${String(s.si).slice(0, 120)} »` : !MARCHES.has(verbe) ? `le premier ordre (${verbe}) n'a pas de fin que l'horloge sache voir`
          : !s.id ? 'verbe de la suite hors catalogue' : !s.vers || !sect(s.vers) ? 'lieu de la suite inconnu' : idsDe(o).length > 1 ? 'suite d\'un ordre de bataille' : null;
        if (non) { p.suite_a_faire = s; bilan.attentes.push({ pion: id, raison: non }); }
        else if (s.vers === p.secteur) { if (s.x != null && s.y != null) { p.x = s.x; p.y = s.y; } if (s.lieu) p.lieu = s.lieu; if (POSTURE[s.id]) p.posture = POSTURE[s.id]; }
        // elle repart tout de suite : le temps passé depuis l'arrivée est déjà du chemin fait vers la suite
        else p.en_marche = { vers: s.vers, x: s.x ?? undefined, y: s.y ?? undefined, lieu: s.lieu || nomDe(s.vers), posture: POSTURE[s.id] ?? undefined, verbe: s.id, depuis: tour, avance: Math.max(0, Math.round(base + Math.min(jusqu, 1e9) - s.minute)) };
        if (!non) bilan.suites.push({ pion: id, ordre: { siege: x.siege, depart: s.minute, suite_de: verbe,
          o: { unite: { id }, verbe: { id: s.id, libelle: s.verbe }, lieu: { secteur: { id: s.vers, nom: nomDe(s.vers) }, x: s.x, y: s.y, texte: s.lieu }, quand: 'immédiatement', arret: s.arret } } });
      }
      continue;
    }
    // pas arrivée : la marche est gardée, avec le chemin déjà fait vers le quartier suivant
    if (!MARCHES.has(verbe) && !o.lieu?.secteur?.id) continue;
    const deja = p.en_marche?.vers === dest ? p.en_marche.avance || 0 : 0;
    const avance = ou[id] ? Math.max(0, Math.min(jusqu, 1e9) - ou[id].minute) : deja + Math.max(0, Math.min(jusqu, 1e9) - Math.max(0, x.depart || 0));
    p.en_marche = { ...but, depuis: p.en_marche?.vers === dest ? p.en_marche.depuis ?? tour : tour, avance: Math.round(avance) };
    p.lieu = `en marche vers ${but.lieu}`; p.posture = 'en marche';
    bilan.en_marche++;
  }

  // qui est sur un rempart (mur de la ville, mur du château) : la marque suit la place de chaque troupe (outils/remparts.mjs)
  try { marquerRemparts(verite.pions, { types, R: reglagesRemparts() }); } catch { /* sans carte lisible, pas de marque */ }

  // l'ordre parti au tour d'avant est reçu : il vit désormais dans la marche gardée de sa troupe
  if (verite.ordres_differes) { verite.ordres_differes = verite.ordres_differes.filter((d) => d && d.tour != null && d.tour > tour); if (!verite.ordres_differes.length) delete verite.ordres_differes; }

  // une bataille arrivée entière au point dit : rangée en formation, comme le fait le moteur de tour
  for (const x of ordres) {
    const o = x?.o;
    if (!o?.bataille || o.reorganisation || o.lieu?.x == null || o.lieu?.y == null || !o.lieu?.secteur?.id || o.verbe?.libre || !(o.verbe?.id in POSTURE) || o.cible) continue;
    if ((x.depart || 0) > jusqu) continue;
    const dest = o.lieu.secteur.id, ids = idsDe(o);
    const membres = ids.map((id) => parId[id]).filter((p) => p && p.secteur && !NOBEIT.includes(p.etat) && !p.a_bord_de && (!types || A_PIED.has(familleDe(types, p.type))));
    if (!membres.length || membres.some((p) => ordreDe[p.id] !== x || prises.has(p.id) || p.secteur !== dest || p.en_marche)) continue;
    if (membres.some((p) => attendent.has(p.id))) continue;      // l'ordre attend encore son moment
    // pas arrivée pendant ce morceau : rangée seulement sur un ordre neuf qui la mène à un autre lieu, et jamais si l'une
    // de ses troupes est déjà en formation (le plus prudent : une bataille qui n'a pas bougé n'est pas rangée de nouveau)
    if (!membres.some((p) => ou[p.id]?.secteur === dest) && (x.ancien || membres.some((p) => avant[p.id]?.formation) || membres.every((p) => avant[p.id]?.lieu === (o.lieu.texte || o.lieu.secteur?.nom)))) continue;
    try {
      const formation = FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne', point0 = [Math.round(o.lieu.x), Math.round(o.lieu.y)], vers = o.formation?.vers;
      const face = vers && Number.isFinite(vers.x) && Number.isFinite(vers.y) ? faceVers(point0, [vers.x, vers.y]) : [0, -1];
      const troupes = membres.map((p) => ({ id: p.id, type: p.type, categorie: types ? familleDe(types, p.type) : undefined, effectif: p.effectif }));
      const amis = verite.pions.filter((q) => q.camp === membres[0].camp && !ids.includes(q.id) && q.x != null && q.y != null && !q.a_bord_de);
      let point = point0, pl = placer({ point, face, formation, troupes });
      for (let essai = 0; essai < 8; essai++) {
        if (!pl.places.some((a) => amis.some((q) => Math.hypot(a.x - q.x, a.y - q.y) < Math.max(35, a.largeur / 2)))) break;
        const pas = pl.emprise.profondeur + 30;
        point = [Math.round(point[0] - face[0] * pas), Math.round(point[1] - face[1] * pas)];
        pl = placer({ point, face, formation, troupes });
      }
      for (const a of pl.places) { const p = membres.find((q) => q.id === a.id); if (!p) continue; p.x = a.x; p.y = a.y; p.formation = { id: formation, rang: a.rang }; }
      bilan.rangees++;
    } catch { /* pas rangée : les troupes restent au point de l'ordre */ }
  }
  return bilan;
}

/** Le dossier du tour pour l'arbitre, tel que la boucle l'a joué. Il nomme troupes et lieux : pour l'arbitre seul. */
export function dossier({ tour, heures = 1, resultat, verite, chateau = undefined, types = null }) {
  const nom = (id) => verite?.pions?.find((p) => p.id === id)?.nom || id, deux = String(tour).padStart(2, '0');
  const h = (m) => `${String(Math.floor(m / 60)).padStart(1, '0')} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
  const L = [`## Le tour ${deux} joué par événements — ${heures} h`, ''];
  const arrets = (resultat.questions || []).filter((q) => !q.asynchrone), libres = (resultat.questions || []).filter((q) => q.asynchrone);
  L.push(`LE TEMPS S'EST ARRÊTÉ (${arrets.length}) — à toi de répondre, dans l'ordre :`);
  for (const q of arrets) L.push(`  ✘ ${h(q.minute)} — ${q.type}${q.raison ? ` (${q.raison})` : ''} : ${(q.motifs || []).join(' ; ') || '—'}${q.pions?.length ? ` — ${q.pions.map(nom).join(', ')}` : ''}`);
  if (!arrets.length) L.push('  (jamais)');
  L.push('', `QUESTIONS QUI N'ARRÊTENT PAS LE TEMPS (${libres.length}) — seules leurs troupes attendent :`);
  for (const q of libres) L.push(`  ? ${h(q.minute)} — ${q.type} : ${(q.motifs || []).join(' ; ') || '—'}${q.pions?.length ? ` — ${q.pions.map(nom).join(', ')}` : ''}`);
  if (!libres.length) L.push('  (aucune)');
  L.push('', `RÉGLÉ PAR L'HORLOGE (${(resultat.journal || []).length}) — c'est fait dans la vérité, ne le refais pas :`);
  for (const j of resultat.journal || []) L.push(`  ✔ ${h(j.minute)} — ${j.type}${j.dragon ? ` : ${nom(j.dragon)}, ${j.action || '?'}${j.secteur ? ` sur ${j.secteur}` : ''}${j.a_lieu === false ? ' — rompu par les batteries, sans effet' : ''}${j.effet ? ` — ${j.effet}` : ''}${j.tests != null ? ` — ${j.tests} test(s) de moral` : ''}${j.note ? ` — ${j.note}` : ''}${j.tetes_baissees?.length ? ` — têtes baissées au rempart : ${j.tetes_baissees.map(nom).join(', ')}` : ''}${j.vu ? ` — VU D'EN HAUT, à écrire au compte rendu du camp du dragon : ${j.vu}` : ''} (c'est fait, ne le rejoue pas ; le dragon lui-même n'est pas déplacé)` : ''}${j.tireur ? ` : ${nom(j.tireur)}` : ''}${j.cible ? ` sur ${nom(j.cible)}` : ''}${j.porte ? ` : ${j.porte}` : ''}${j.cle ? ` : ${j.cle}` : ''}${j.issue ? ` — ${j.issue}` : ''}`);
  if (!(resultat.journal || []).length) L.push('  (rien)');
  L.push('', `MARCHES FAITES (${(resultat.deplaces || []).length}) :`);
  for (const d of resultat.deplaces || []) L.push(`  → ${h(d.minute)} — ${nom(d.pion)} : ${d.de} → ${d.vers}${d.par ? ` (${d.par})` : ''}`);
  const enMarche = (verite?.pions || []).filter((p) => p.en_marche?.vers);
  L.push('', `ENCORE EN MARCHE (${enMarche.length}) — l'horloge poursuivra sans ordre nouveau :`);
  for (const p of enMarche) L.push(`  … ${p.nom} : vers ${p.en_marche.lieu || p.en_marche.vers}, parvenue à ${p.secteur}`);
  const S = resultat.suivi || {};
  // ce que le suivi a écrit sans marche : sans cette ligne, l'arbitre ne sait pas que les tenues sont faites
  L.push('', `TENUES POSÉES PAR L'HORLOGE — c'est fait dans la vérité, ne le refais pas : ${S.poses || 0} troupe(s) placée(s) au point de leur ordre, ${S.postures || 0} posture(s) écrite(s), ${S.rangees || 0} bataille(s) rangée(s)${S.postees ? `, ${S.postees} troupe(s) postée(s) à un lieu du château` : ''}.`);
  const laisses = (S.attentes || []).filter((s) => s.laisse), suites = (S.attentes || []).filter((s) => !s.laisse);
  L.push('', `ORDRES QUE L'HORLOGE N'A PAS EXÉCUTÉS — à toi (${laisses.length}) :`);
  for (const s of laisses) L.push(`  ✋ ${nom(s.pion)} : ${s.raison}`);
  if (!laisses.length) L.push('  (aucun)');
  if (suites.length) { L.push('', `SUITES D'ORDRE QUI ATTENDENT TON MOT (${suites.length}) :`); for (const s of suites) L.push(`  ⏳ ${nom(s.pion)} : ${s.raison}`); }
  const requis = (verite?.vivres?.faites || []).filter((q) => q.tour === tour);
  if (requis.length) { L.push('', `RÉQUISITIONS FAITES PAR L'HORLOGE (${requis.length}) — c'est fait dans la vérité (rations aux magasins, colère montée) ; dis-le au camp qui l'a ordonné, et montre la colère du quartier :`); for (const q of requis) L.push(`  🌾 ${nom(q.pion)} à ${q.secteur} : +${q.rations} rations aux magasins des ${q.camp} (total ${q.magasins}) ; colère du quartier ${q.colere} contre eux`); }
  const gestes = (verite?.peuple?.gestes || []).filter((g) => g.tour === tour);
  if (gestes.length) { L.push('', `GESTES POUR LE PEUPLE FAITS PAR L'HORLOGE (${gestes.length}) — c'est fait dans la vérité (rations données, colère changée, moral testé) ; ne le refais pas, dis-le au camp qui l'a ordonné, et à l'autre s'il voit le quartier :`); for (const g of gestes) L.push(`  ${ligneDuDossier(g, nom)}`); }
  const foules = (verite?.pions || []).filter((p) => p.camp === 'peuple' && p.ne_de && !p.retombee);
  if (foules.length) { L.push('', `FOULES EN ÉMEUTE (${foules.length}) — levées par le moteur ; l'horloge ne règle jamais seule un combat de foule, c'est à toi :`); for (const p of foules) L.push(`  ✊ ${p.nom} (${p.id}) : ${p.effectif} à ${p.secteur}, contre les ${p.contre}${p.cible ? ` — vise ${nom(p.cible)}` : ''}`); }
  L.push(...sectionSansPoste(verite, { chateau, types }));
  return L.join('\n') + '\n';
}

/**
 * Les troupes d'une enceinte close (le Donjon Rouge) qui ne tiennent aucun lieu nommé du plan : la section du dossier
 * de l'arbitre, ou [] s'il n'y en a pas. Aussi pour outils/preparer.mjs (ancien moteur).
 */
export function sectionSansPoste(verite, { chateau = undefined, types = null } = {}) {
  const ch = chateau === undefined ? chateauParDefaut() : chateau;
  if (!ch?.enceintes?.length) return [];
  const sans = sansPoste(verite, ch.enceintes, types);
  if (!sans.length) return [];
  const L = ['', `TROUPES AU CHÂTEAU SANS POSTE (${sans.length}) — poste-les avant d'écrire le compte rendu :`];
  for (const p of sans) L.push(`  ⌂ ${p.id} — ${p.nom || '?'} (${p.camp}, ${p.effectif ?? '?'} h., ${p.posture || 'sans posture'}) — lieu dit : ${p.lieu || '—'}`);
  L.push('  → node outils/chateau.mjs poster <pion> <lieu>:<effectif> [<lieu>:<effectif>…]',
    '    selon son dernier ordre et sa posture ; des défenseurs répartis sur les murs, les tours, les portes et les cours, pas tous au même lieu ;',
    '    `vu` seulement pour ce que l\'autre camp a au contact.');
  return L;
}
