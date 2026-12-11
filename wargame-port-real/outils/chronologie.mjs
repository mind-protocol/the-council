// LA CHRONOLOGIE DU TOUR — l'horloge (outils/horloge.mjs) déroulée sur la partie EN COURS, avant que l'arbitre résolve.
//
// Elle ne change rien à la partie : elle lit la vérité et les feuilles du tour, fait marcher chaque troupe minute par
// minute sur une copie, et écrit pour l'arbitre ce qui arrive et quand — qui arrive où, qui rencontre qui, ce que le
// moteur sait calculer seul, et les seules questions qui demandent un jugement, dans l'ordre du temps.
//
//   node outils/chronologie.mjs [--tour N]      écrit mj/chronologie-tour-NN.md (et .json) ; n'affiche que des comptes
//   WARGAME_RACINE : le dossier de la partie (par défaut celui de ce projet).
//
//   chronologie(racine, tour) → { tour, heures, moment, r (ce que rend avancer), cav, texte }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer } from './horloge.mjs';
import { lireMoment } from './horloge-rencontres.mjs';
import { courrierDuTour, sortDeLOrdre, dragonsEnVol } from './cavaliers.mjs';
import { lecturesDe, lire as lireOrdre } from './lecture-ordres.mjs';
import { lirePlan, enceintesCloses, recentrerOrdres } from './lieux-chateau.mjs';
import { consignesDuTour, seRemettre } from './consignes.mjs';
import { dragonsLibres } from './dragon-libre.mjs';
import { apaiser as apaiserSeptuaire, oublierSiPerdu as oublierSeptuaire } from './septuaire.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
const idsDe = (o) => [o.unite?.id, ...((o.bataille?.membres) || []).map((m) => m.id)].filter(Boolean);
const NOM_TYPE = { declenchement: 'est-ce le moment ?', interpretation: 'ordre en phrases', personne: 'personne', navire: 'navire', porte: 'porte', bizarre: 'cas imprévu', combat: 'combat', tir: 'tir', dragon: 'dragon', 'cible-dragon': 'cible du feu du dragon', 'reconnaissance-dragon': 'route de reconnaissance du dragon', atout: 'atout' };

function feuilles(racine, partie, tour) {
  const res = [];
  for (const siege of Object.keys(partie.sieges || {})) {
    const f = lireJson(path.join(racine, 'ordres', `tour-${deux(tour)}-${siege}.json`));
    const L = lecturesDe(racine, tour);
    // parvient_min : l'ordre d'un commandant donné à l'arrivée d'un cavalier ne part qu'à cette minute (serveur.mjs, jouerCommandants)
    (f?.ordres || []).forEach((o, i) => res.push({ siege, rang: i + 1, o: L ? lireOrdre(o, siege, i + 1, L) : o, ...(o?.parvient_min > 0 ? { depart: Math.round(o.parvient_min) } : {}) }));
  }
  return res;
}

/** Tout ce qu'il faut pour dérouler un tour de la partie : la vérité, les ordres parvenus (cavaliers comptés) et ceux qu'on poursuit. Ne modifie rien. */
export function preparerTour(racine, tour = null, { ecrire = false } = {}) {      // ecrire : les cavaliers avancent dans la vérité rendue (pour qui joue le tour pour de vrai), et non sur une copie
  const partie = lireJson(path.join(racine, 'partie.json')), verite = lireJson(path.join(racine, 'etat', 'verite.json'));
  const carte = lireJson(path.join(ICI, 'donnees', 'secteurs.json')), types = lireJson(path.join(ICI, 'donnees', 'types-pions.json'));
  if (!partie || !verite || !carte || !types) throw new Error('partie, vérité, carte ou types illisibles');
  const ech = partie.echelles?.ville || {};
  tour ??= ech.tour;
  const heures = ech.phase === 'approche' ? 12 : Number(ech.duree_tour_heures) || 1, horizon = 60 * heures;
  const lu = lireMoment(ech.moment || '');
  const moment = verite.horloge?.heure ? { jour: verite.horloge.jour, heure: verite.horloge.heure, heures } : lu ? { ...lu, heures } : null;
  if (!verite.signaux) { const sg = lireJson(path.join(racine, 'etat', 'signaux.json')); if (sg) verite.signaux = sg; }

  const ordres = feuilles(racine, partie, tour), cav = { voix: 0, ce_tour: 0, plus_tard: 0, pas: 0, arrives: 0 };
  // les cavaliers : un ordre du souverain ne parvient à la troupe qu'après le trajet de son cavalier (sur une copie)
  try {
    const courrier = courrierDuTour(ecrire ? verite : structuredClone(verite), { partie, echelle: lireJson(path.join(racine, 'echelles', 'ville.json')) || lireJson(path.join(ICI, 'echelles', 'ville.json')) || {}, carte,
      batailles: lireJson(path.join(racine, 'etat', 'batailles.json')), feuille: (s) => lireJson(path.join(racine, 'ordres', `tour-${deux(tour)}-${s}.json`)), dureeMin: horizon, racine }, tour);
    for (let i = ordres.length - 1; i >= 0; i--) {
      const x = ordres[i], sort = sortDeLOrdre(courrier, partie, x.siege, x.rang);
      if (!sort) continue;
      if (sort.moyen === 'aucun') { ordres.splice(i, 1); cav.pas++; }
      else if (sort.moyen === 'cavalier') { if (sort.arrive > tour || sort.minutes >= horizon) { ordres.splice(i, 1); cav.plus_tard++; } else { x.depart = sort.minutes; cav.ce_tour++; } }
      else if (sort.moyen === 'voix') cav.voix++;
    }
    for (const c of Object.values(courrier)) for (const y of c.arrives || []) if (!y.charge?.message?.mission) { ordres.push({ siege: y.siege, o: y.charge, depart: 0 }); cav.arrives++; }
  } catch (e) { cav.erreur = String(e?.message || e); }

  // l'ordre d'un tour passé, que la troupe poursuit faute d'ordre nouveau
  const neufs = new Set(ordres.flatMap((x) => idsDe(x.o))), suivis = [], vus = new Set();
  for (let t = tour - 1; t >= Math.max(1, tour - 8); t--) {
    for (const x of feuilles(racine, partie, t)) {
      if (x.o?.message?.mission || x.o?.reorganisation) continue;      // une réorganisation des batailles n'est pas un ordre à poursuivre
      const ids = idsDe(x.o).filter((id) => !neufs.has(id) && !vus.has(id));
      if (!ids.length) continue;
      for (const id of idsDe(x.o)) vus.add(id);
      suivis.push({ siege: x.siege, o: x.o, ancien: true, du_tour: t });
    }
  }
  // au château, une troupe envoyée à une tour, un mur ou une porte du plan reste dans l'enceinte (outils/lieux-chateau.mjs)
  try { cav.recentres = recentrerOrdres([...ordres, ...suivis], { verite, partie, plan: lirePlan(racine) || lirePlan(ICI), enceintes: enceintesCloses(racine), carte }); } catch (e) { cav.recentres_erreur = String(e?.message || e); }
  // LES CONSIGNES PERMANENTES (outils/consignes.mjs, donnees/consignes.json) : une troupe sans ordre neuf ni ordre poursuivi
  // applique la consigne de son type là où elle est ; l'horloge la joue comme un ordre, sans cavalier.
  let consignes = [];
  try {
    const rem = seRemettre(verite, tour, moment, { types }); cav.remises = rem.remises.length; cav.ralliements = rem.tests;
    if (ecrire && rem.tests.length) fs.appendFileSync(path.join(racine, 'mj', 'calculs.jsonl'), rem.tests.map((x) => JSON.stringify({ quand: new Date().toISOString(), tour, commande: `horloge : ralliement ${x.nom}`, source: 'horloge', minute: 0,
      lignes: [`HORLOGE — RALLIEMENT au début du tour — ${x.nom} (${x.de}) : 2d6 = ${x.des[0]} + ${x.des[1]} pour ${x.seuil} ou moins${x.appui ? ` (+1 : ${x.appui})` : ''}${x.de === 'en déroute' ? ' (−2 : en déroute)' : ''} → ${x.reussi ? 'RÉUSSI, ' + x.vers : 'raté, nouveau test dans deux heures'}`], des: [], changements: x.reussi ? [`${x.nom} : ${x.de} → ${x.vers}`] : [], suite: [] })).join('\n') + '\n');
  } catch (e) { cav.remises_erreur = String(e?.message || e); }
  // LE VIEUX SEPTUAIRE tenu par les Verts apaise son quartier et ses voisins (outils/septuaire.mjs)
  try { oublierSeptuaire(verite, { types }); cav.septuaire_apaise = apaiserSeptuaire(verite, tour, moment, { types }); } catch (e) { cav.septuaire_erreur = String(e?.message || e); }      // les troupes ébranlées qui se remettent
  try { consignes = consignesDuTour({ verite, carte, types, ordonnes: new Set([...neufs, ...vus]), tour }); cav.consignes = consignes.length; } catch (e) { cav.consignes_erreur = String(e?.message || e); }
  // LE DRAGON LIBRE (outils/dragon-libre.mjs) : hors de chaîne et sans cavalier, il n'obéit plus ; 2d6 chaque heure décident de lui
  let tous = [...ordres, ...suivis, ...consignes];
  try {
    const dl = dragonsLibres({ verite, carte, types, tour, heures, ordres: tous });
    tous = [...dl.ordres, ...dl.ajout]; cav.dragons_libres = dl.faits;
    if (ecrire && dl.faits.length) fs.appendFileSync(path.join(racine, 'mj', 'calculs.jsonl'), dl.faits.map((x) => JSON.stringify({ quand: new Date().toISOString(), tour, commande: `horloge : dragon libre ${x.nom}`, source: 'horloge', minute: x.heure * 60,
      lignes: [`HORLOGE — DRAGON LIBRE — ${x.nom}, heure ${x.heure + 1} du tour : 2d6 = ${x.des[0]} + ${x.des[1]}${x.appel ? ' +2 (on l\'appelle depuis son antre)' : ''} = ${x.total} → ${x.issue}${x.ordres_ignores ? ` ; ${x.ordres_ignores} ordre(s) qui le nommaient NON exécuté(s) : sans cavalier, il n'obéit pas` : ''}`] })).join('\n') + '\n');
  } catch (e) { cav.dragons_libres_erreur = String(e?.message || e); }
  return { partie, ech, verite, carte, types, ordres: tous, horizon, moment, tour, heures, cav };
}

export function chronologie(racine, tour = null) {
  const P = preparerTour(racine, tour), { ech, verite, carte, types, horizon, moment, heures, cav } = P;
  tour = P.tour;
  const r = avancer({ verite, carte, types, ordres: P.ordres, horizon, moment, tour, volsTraces: [...dragonsEnVol(tour, racine)] });

  const nom = (id) => verite.pions.find((p) => p.id === id)?.nom || id, sec = (id) => carte.secteurs.find((s) => s.id === id)?.nom || id;
  const hm = (m) => (heures > 1 ? `${Math.floor(m / 60)} h ${deux(m % 60)}` : `minute ${m}`);
  const ligneTicket = (t) => `- **${hm(t.minute)}** — ${NOM_TYPE[t.type] || t.type} — ${t.motifs.join(' / ')} — à ${t.secteurs.map(sec).join(', ')}${t.pions.length > 1 ? ` ; en cause : ${t.pions.map(nom).join(', ')}` : ''}${t.en_vue?.length ? ` ; ennemis au même endroit : ${t.en_vue.map(nom).join(', ')}` : ''}${t.chemin ? ` ; ${t.chemin}` : ''}`;
  const arb = r.tickets.filter((t) => t.par === 'arbitre').sort((a, b) => a.minute - b.minute), mot = r.tickets.filter((t) => t.par !== 'arbitre').sort((a, b) => a.minute - b.minute);
  const texte = [
    `# Chronologie du tour ${deux(tour)}`, '',
    `Le tour dure ${heures} heure(s)${ech.moment ? `, à partir de : ${ech.moment}` : ''}. L'horloge a fait marcher chaque troupe minute par minute, d'après la vérité et les feuilles, SANS rien écrire dans la partie.`,
    "Elle ne remplace pas ton jugement : si elle contredit ce que tu constates, c'est toi qui as raison.", '',
    `## 1. Ce que tu dois juger — ${arb.length} question(s), dans l'ordre du temps`, '',
    ...(arb.length ? arb.map(ligneTicket) : ['Rien : aucun ordre de ce tour ne demande de jugement selon l\'horloge.']), '',
    `## 2. Ce que le moteur calcule seul — ${mot.length} rencontre(s) : lance l'outil, ne juge pas`, '',
    ...(mot.length ? mot.map(ligneTicket) : ['Rien.']), '',
    `## 3. Face à face sans combat — ${r.faces.length}`, '',
    ...(r.faces.length ? r.faces.slice().sort((a, b) => a.minute - b.minute).map((f) => `- ${hm(f.minute)} — ${nom(f.pion)} à ${sec(f.secteur)}${f.avec?.length ? `, face à ${f.avec.map(nom).join(', ')}` : ''} : ${f.raison || 'pas d\'ordre d\'attaquer'}`) : ['Aucun.']), '',
    '## 4. Minute par minute', '',
    // le lieu se dit AVEC le pion, avant le fait : placé en fin de ligne, il se lisait comme le lieu du dernier mot du fait
    // (« attend : un dragon adverse en vol (tel quartier) » — or c'est le quartier de celui qui attend, pas de l'autre)
    ...r.evenements.map((e) => (e.pion ? `- ${hm(e.minute)} — ${nom(e.pion)}${e.secteur ? `, à ${sec(e.secteur)}` : ''} : ${e.quoi}` : `- ${hm(e.minute)} — ${e.quoi}${e.secteur ? ` (${sec(e.secteur)})` : ''}`)), '',
    `Ordres des souverains : ${cav.voix} de vive voix, ${cav.ce_tour} portés par cavalier dans le tour, ${cav.plus_tard} qui arriveront plus tard, ${cav.pas} jamais partis ; ${cav.arrives} reçus d'un tour d'avant.${cav.erreur ? ` (cavaliers non comptés : ${cav.erreur})` : ''}`, '',
  ].join('\n');
  return { tour, heures, moment, r, cav, texte, a_juger: arb.length, au_moteur: mot.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), i = a.indexOf('--tour'), racine = process.env.WARGAME_RACINE || ICI;
  const c = chronologie(racine, i >= 0 ? Number(a[i + 1]) : null), d = path.join(racine, 'mj');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `chronologie-tour-${deux(c.tour)}.md`), c.texte);
  fs.writeFileSync(path.join(d, `chronologie-tour-${deux(c.tour)}.json`), JSON.stringify({ tour: c.tour, heures: c.heures, moment: c.moment, cav: c.cav, tickets: c.r.tickets, faces: c.r.faces, evenements: c.r.evenements, part_validee: c.r.part_validee }, null, 2) + '\n');
  // rien de la partie sur la sortie : des comptes seulement
  console.log(`Chronologie du tour ${deux(c.tour)} écrite (mj/chronologie-tour-${deux(c.tour)}.md) : ${c.a_juger} question(s) à juger, ${c.au_moteur} rencontre(s) pour le moteur, ${c.r.faces.length} face à face, ${c.r.evenements.length} événements sur ${c.heures} heure(s).`);
}
