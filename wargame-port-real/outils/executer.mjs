// Ce que le moteur exécute seul, avant l'arbitre : les ordres qui ne demandent aucun jugement.
//
//   node outils/executer.mjs [--tour N] [--encore] [--essai]
//
// À lancer juste après preparer.mjs. Pour chaque ordre du tour, il dit l'une de ces trois choses :
//   EXÉCUTÉ   — une troupe qui reste où elle est, ou qui marche vers un lieu, loin de tout ennemi :
//               le moteur la déplace lui-même (secteur, point, posture), heure par heure de marche.
//   DIFFÉRÉ   — l'ordre met un tour à parvenir (chef à deux secteurs ou plus) : le moteur le garde
//               et l'exécute au tour suivant si la troupe n'a rien reçu d'autre.
//   À L'ARBITRE — tout le reste, avec la raison (ennemi sur le chemin, verbe libre, cible, porte fermée…).
//
// Une troupe qui n'arrive pas dans le tour garde sa marche (« en_marche ») : le moteur la poursuit au tour
// suivant sans nouvel ordre. Tout ordre nouveau pour elle annule la marche et l'ordre différé.
//
// Le moteur ne lit pas les conditions : il n'exécute que si AUCUN ennemi n'est dans les secteurs traversés
// et qu'aucun ordre ennemi ne les vise. La condition est recopiée à l'arbitre, qui reste maître de défaire
// (poser) ce que le tour, une fois résolu, aurait empêché.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RACINE, ESSAI, arguments_, nombre, charger, fiche, voisins, secteurCarte, lireOuNul, dire, changer, ensuite, conclure } from './moteur.mjs';
import { courrierDuTour, sortDeLOrdre } from './cavaliers.mjs';
import { lieutenantsEffectifs } from './sieges.mjs';
import * as D from './declencheurs.mjs';
import { tempsA, effetsDe } from './meteo.mjs';
import { lecturesDe, lire as lireOrdre } from './lecture-ordres.mjs';
import { placer, faceVers, FORMATIONS } from '../page/formation.js';

const a = arguments_();
const j = charger();
const v = j.verite;
const tour = nombre(a.tour, j.tour);
const deux = String(tour).padStart(2, '0');
const ASSAUT = lireOuNul('echelles/ville.json')?.phases?.assaut || {};
const HEURES = Number(j.partie.echelles?.ville?.duree_tour_heures) || (tour >= (ASSAUT.duree_des_le_tour || 1) ? Number(ASSAUT.duree_tour_heures) || 1 : 1);
const DUREE = j.phase === 'assaut' ? 60 * HEURES : 720;
const sieges = j.partie.sieges || {};
const LIEUTENANTS = lieutenantsEffectifs(j.partie, lireOuNul('echelles/' + (j.partie.echelle || 'ville') + '.json'));      // lieutenant seulement si l'IA tient le siège (outils/sieges.mjs)

// Les verbes que le moteur sait faire : aller quelque part, ou y rester. Le reste est à l'arbitre.
const POSTURE = {
  'se-porter': 'en rangs, arrivée', 'se-replier': 'repliée, en rangs', 'quitter-la-carte': 'quitte le champ de bataille', tenir: 'tient', 'tenir-rempart': 'sur le rempart',
  renforcer: 'en renfort', 'placer-reserve': 'en réserve', 'bloquer-porte': 'bloque la porte', 'couper-route': 'coupe la route',
  patrouiller: 'en patrouille', 'surveiller-route': 'surveille la route', rester: null,
  // des marches sous un autre nom : le moteur les fait tant qu'aucun ennemi n'est sur le chemin ni à l'arrivée
  reconnaitre: 'en reconnaissance', 'avancer-artere': 'avance par l\'artère', contourner: 'contourne', 'mettre-surete': 'en sûreté',
  'engager-reserve': 'engagée', relever: 'relève', 'deplacer-engins': 'engins en place', escorter: 'en escorte',
  // des tenues et des travaux sans combat : la troupe reste où elle est (ou s'y rend) et prend la posture
  'preparer-echelles': 'prépare échelles et béliers', 'se-reposer': 'au repos', 'garder-tresor': 'garde le trésor',
  'securiser-greniers': 'garde les greniers', 'guetter-ciel': 'guette le ciel', 'retenir-tir': 'retient son tir',
  masquer: 'masquée', 'se-cacher': 'cachée', couvrir: 'couvre par le tir', 'bloquer-rade': 'bloque la rade',
};
const A_PIED = new Set(['troupes', 'engins', 'soutiens']);   // ce qui marche de secteur en secteur : les troupes, et les engins et soutiens de la seconde partie
const IMMEDIAT = /^\s*(imm[ée]diat|d[èe]s (le d[ée]but|la r[ée]ception|r[ée]ception)|[àa] la r[ée]ception|tout de suite|sans d[ée]lai)/i;
const HORS_JEU = ['rendu', 'abattu', 'détruite'];

// La suite d'un ordre (« puis… ») : le moteur la fait lui-même quand c'est encore une marche ou une tenue du
// catalogue, que la troupe est ARRIVÉE par ses soins au premier lieu, et que la suite n'attend rien d'autre que
// cette arrivée. Une suite qui dépend d'un fait (« si la porte tombe ») reste à l'arbitre, rappelée chaque tour.
const plat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
const LIBELLES = {};
(function voir(x) {
  if (!x || typeof x !== 'object') return;
  if (typeof x.id === 'string' && x.id in POSTURE && typeof x.libelle === 'string') LIBELLES[plat(x.libelle)] = x.id;
  for (const k in x) voir(x[k]);
})(lireOuNul('echelles/' + (j.partie.echelle || 'ville') + '.json'));
for (const id of Object.keys(POSTURE)) LIBELLES[plat(id)] ||= id;
const verbeDuCatalogue = (t) => LIBELLES[plat(t)] || null;
const MARCHES = new Set(['se-porter', 'se-replier', 'quitter-la-carte', 'renforcer', 'placer-reserve', 'bloquer-porte', 'couper-route',
  'reconnaitre', 'avancer-artere', 'contourner', 'mettre-surete', 'engager-reserve', 'relever', 'deplacer-engins', 'escorter']);
const A_L_ARRIVEE = /^(une fois|d[èe]s|sit[ôo]t|apr[èe]s|[àa])[\s'’].{0,30}(arriv|en place|sur place|parvenu|rendu)/i;
const sansCondition = (si) => !String(si || '').trim() || (String(si).length <= 60 && A_L_ARRIVEE.test(String(si).trim()));

if (v.execute_au_tour === tour && !a.encore) {
  console.log(`Les ordres simples du tour ${deux} sont déjà exécutés (voir mj/dossier-tour-${deux}.md). Pour le refaire malgré tout : --encore.`);
  process.exit(0);
}

// ------------------------------------------------------------------ marcher
function vitesse(p, f, lien) {
  if (lien.par === 'eau') return 0;
  const vk = f.vitesse_kmh || { route: 4, ville: 2.5 };
  let kmh = ['route', 'chemin', 'greve'].includes(lien.par) ? vk.route : vk.ville;
  if (lien.par === 'ruelle' && p.type !== 'manteaux-d-or') kmh /= 2;
  if (lien.monte > 15) kmh *= 0.7;
  if ((p.fatigue || 0) >= 3) kmh *= 0.7;
  if ((v.secteurs[lien.autre]?.colere || 0) >= 4) kmh /= 2;
  if ((v.atouts_effets?.rues_piegees || []).some((r) => r.pour === p.camp && ((r.de === lien.de && r.vers === lien.vers) || (r.de === lien.vers && r.vers === lien.de)))) kmh /= 2;      // chausse-trapes (atout)
  kmh *= effetsDe(tempsA(v)).marche;      // chaleur, pluie, brouillard (outils/meteo.mjs)
  return kmh;
}
// Le chemin le plus court en temps : les étapes, avec la minute où chacune est atteinte.
function trajet(p, f, de, vers) {
  if (de === vers) return { etapes: [], obstacles: [], minutes: 0 };
  const dist = { [de]: 0 }, prec = {}, vus = new Set();
  for (;;) {
    let u = null;
    for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === vers) break;
    vus.add(u);
    for (const l of voisins(j, u)) {
      const kmh = vitesse(p, f, l);
      if (!kmh) continue;
      const t = dist[u] + (l.distance_m / 1000 / kmh) * 60 + (l.par === 'porte' ? 15 : 0);
      if (dist[l.autre] === undefined || t < dist[l.autre]) { dist[l.autre] = t; prec[l.autre] = { de: u, lien: l }; }
    }
  }
  if (dist[vers] === undefined) return null;
  const etapes = [];
  for (let k = vers; prec[k]; k = prec[k].de) etapes.unshift({ secteur: k, minute: dist[k], lien: prec[k].lien });
  const obstacles = [];
  for (const e of etapes) {
    if ((v.secteurs[e.secteur]?.feu || 0) >= 2) obstacles.push(`${e.secteur} brûle (niveau ${v.secteurs[e.secteur].feu})`);
    if (e.lien.par === 'porte') {
      const porte = Object.entries(v.portes).find(([, x]) => [x.dedans, x.dehors].includes(e.lien.de) && [x.dedans, x.dehors].includes(e.lien.vers));
      // une porte fermée arrête quiconque n'en est pas le maître : on la laisse à l'arbitre dans tous les cas
      if (porte && porte[1].points > 0 && (porte[1].etat === 'fermee' || porte[1].muree)) obstacles.push(`${porte[0]} est ${porte[1].muree ? 'murée' : 'fermée'}`);
    }
  }
  return { etapes, obstacles, minutes: Math.round(dist[vers]) };
}
function sauts(de, vers) {
  if (de === vers) return 0;
  const file = [[de, 0]], vus = new Set([de]);
  while (file.length) { const [u, n] = file.shift(); for (const l of voisins(j, u)) { if (l.autre === vers) return n + 1; if (!vus.has(l.autre)) { vus.add(l.autre); file.push([l.autre, n + 1]); } } }
  return Infinity;
}
function lieuDuChef(siege) {
  const nom = new RegExp(`\\b${siege}\\b`, 'i');
  const p = v.pions.find((x) => nom.test(x.cavalier || '')) || v.pions.find((x) => nom.test(x.nom || '') && x.type === 'personne') || v.pions.find((x) => nom.test(x.chef || ''));
  return p?.secteur || null;
}
const nomSecteur = (id) => secteurCarte(j, id)?.nom || id;
const obeit = (siege, p) => (sieges[siege]?.camp === 'verts' ? p.camp === 'verts' : p.joueur === siege || LIEUTENANTS[siege] === p.joueur || LIEUTENANTS[p.joueur] === siege || (!!sieges[siege]?.etat_major && p.camp === sieges[siege].camp));

// ------------------------------------------------------------------ les ordres du tour
// Le commandement par cavaliers (outils/cavaliers.mjs) : un ordre du souverain qui chevauche encore n'existe pas ce tour.
const COURRIER = courrierDuTour(v, { partie: j.partie, echelle: lireOuNul('echelles/' + (j.partie.echelle || 'ville') + '.json') || {}, carte: j.carte, batailles: lireOuNul('etat/batailles.json'), feuille: (s) => lireOuNul(`ordres/tour-${deux}-${s}.json`), dureeMin: DUREE }, tour);
const enSelle = [];
const idsDe = (o) => (o.bataille && !o.reorganisation
  ? [...new Set([o.unite?.id, ...(o.bataille.membres || []).map((m) => m.id)].filter(Boolean))]
  : [].concat(o.unite?.id || []).filter(Boolean));
const ordres = []; // { siege, o, ids, cav }
const LECTURES = (() => { try { return lecturesDe(process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url))), tour); } catch { return null; } })(), lusAvant = [];
const estMessage = (o) => !!o?.message?.mission;      // un message au commandant (outils/messages-commandants.mjs) n'est pas un ordre aux troupes
for (const siege of Object.keys(sieges)) {
  const f = lireOuNul(`ordres/tour-${deux}-${siege}.json`);
  (f?.ordres || []).forEach((o0, i) => {
    // un ordre en phrases que l'arbitre a lu à sa remise (outils/lecture-ordres.mjs) est déjà un ordre du moteur
    const o = LECTURES ? lireOrdre(o0, siege, i + 1, LECTURES) : o0;
    if (o !== o0) lusAvant.push(`${o.unite?.nom || o.bataille?.nom || '?'} (${siege}) : « ${court(o.verbe.phrase, 70)} » → ${o.verbe.id}${o.lieu?.secteur?.id ? ' à ' + o.lieu.secteur.id : ''} (lu par ${o.verbe.lu_par})`);
    const sort = sortDeLOrdre(COURRIER, j.partie, siege, i + 1);
    if (estMessage(o)) { enSelle.push(`${sort?.titre || o.bataille?.nom || '?'} (${siege}) : message au commandant${sort?.moyen === 'cavalier' ? `, par cavalier, reçu au tour ${sort.arrive}` : sort?.moyen === 'voix' ? ', de vive voix' : sort?.moyen === 'aucun' ? ' — ' + sort.note : ''} : il ne s'applique pas aux troupes, le commandant en décide`); return; }
    if (sort?.moyen === 'cavalier' && sort.arrive > tour) { enSelle.push(`${sort.titre} (${siege}) : le cavalier arrivera au tour ${sort.arrive}`); return; }
    if (sort?.moyen === 'aucun') { enSelle.push(`${sort.titre} (${siege}) : ${sort.note}`); return; }
    ordres.push({ siege, o, ids: idsDe(o), cav: sort ? (sort.moyen === 'cavalier' ? 1 : 0) : null });
  });
}
for (const c of Object.values(COURRIER)) for (const x of c.arrives) if (!estMessage(x.charge)) ordres.push({ siege: x.siege, o: x.charge, ids: idsDe(x.charge), cav: 0 });
// ------------------------------------------------------------------ les ordres qui attendent (outils/declencheurs.mjs)
// Un ordre qui attend une heure, un signal, une porte ouverte… et le dit de façon vérifiable n'a plus besoin de l'arbitre :
// le moteur le garde (verite.ordres_en_attente), le relit à chaque tour, et le fait partir comme un ordre immédiat dès
// que tout est vrai. Un ordre nouveau pour la même troupe l'efface. Une condition en phrases reste à l'arbitre.
const SIGNAUX = lireOuNul('etat/signaux.json') || {};
const MOMENT = v.horloge?.heure != null ? { jour: v.horloge.jour, heure: v.horloge.heure } : null;
const estDragon = (p) => fiche(j, p).famille === 'dragons';
const attentes = [], reveils = [];
{
  const nomDe = (ids) => v.pions.find((x) => x.id === ids[0])?.nom || ids[0] || '?';
  const peser = (w) => D.evaluer(w.declencheur, { verite: v, moment: MOMENT, camp: w.camp, tour, signaux: SIGNAUX, depuis: w.depuis, ids: w.ids, estDragon });
  const neufs = new Set(ordres.flatMap((x) => x.ids)), gardes = [], reveilles = [];
  for (const w of v.ordres_en_attente || []) {
    if (!w?.ids?.length || w.ids.some((id) => neufs.has(id))) continue;      // un ordre nouveau l'efface
    if (!w.ids.some((id) => { const q = v.pions.find((x) => x.id === id); return q && q.secteur && !HORS_JEU.includes(q.etat); })) continue;
    const r = peser(w);
    if (r.vrai) {
      reveilles.push({ siege: w.siege, o: { ...w.o, quand: 'immédiatement' }, ids: w.ids, cav: 0 });
      reveils.push(`${nomDe(w.ids)} (${w.siege}) : son ordre du tour ${w.depuis} PART — ${r.lignes.map((l) => l.dit).join(' ; ')}`);
      changer(j, `${nomDe(w.ids)} : ce qu'elle attendait est arrivé, son ordre du tour ${w.depuis} part`);
    } else { gardes.push(w); attentes.push(`${nomDe(w.ids)} (${w.siege}) attend depuis le tour ${w.depuis} : ${r.manque.length ? r.manque.join(' ; ') : r.lignes.filter((l) => !l.vrai).map((l) => l.dit).join(' ; ')}`); }
  }
  for (let i = ordres.length - 1; i >= 0; i--) {
    const x = ordres[i], o = x.o;
    if (IMMEDIAT.test(o.quand || 'immédiatement') || o.reorganisation) continue;
    const declencheur = D.pour(o);
    if (!declencheur) continue;                                             // une phrase : l'arbitre en juge, comme avant
    const w = { siege: x.siege, ids: x.ids, camp: v.pions.find((q) => q.id === x.ids[0])?.camp || sieges[x.siege]?.camp, depuis: tour, declencheur, o };
    const r = peser(w);
    if (r.manque.length) continue;                                         // un fait que le moteur ne sait pas vérifier ici : à l'arbitre
    if (r.vrai) { x.o = { ...o, quand: 'immédiatement' }; reveils.push(`${nomDe(x.ids)} (${x.siege}) : ce qu'elle attendait est déjà vrai, l'ordre part tout de suite — ${r.lignes.map((l) => l.dit).join(' ; ')}`); continue; }
    ordres.splice(i, 1);
    gardes.push(w);
    attentes.push(`${nomDe(x.ids)} (${x.siege}) attend : ${D.dire(declencheur)} — pour l'instant ${r.lignes.filter((l) => !l.vrai).map((l) => l.dit).join(' ; ')}`);
    changer(j, `${nomDe(x.ids)} : ordre gardé en attente (${D.dire(declencheur)})`);
  }
  ordres.push(...reveilles);
  if (gardes.length) v.ordres_en_attente = gardes; else delete v.ordres_en_attente;
}
const ordonnes = {}; // pion → nombre d'ordres reçus ce tour
for (const x of ordres) for (const id of x.ids) ordonnes[id] = (ordonnes[id] || 0) + 1;

// Où est chaque camp, et où chaque camp veut aller : c'est ce qui décide si un mouvement est sans risque.
const present = {}; // secteur → [pions qui comptent]
for (const p of v.pions) if (p.secteur && p.camp && (p.effectif || p.nefs || p.taille) && !HORS_JEU.includes(p.etat) && !/absent/.test(p.posture || '')) (present[p.secteur] ||= []).push(p);
const vise = {}; // secteur → Set des camps dont un ordre y mène
for (const { o, ids } of ordres) {
  const dest = o.lieu?.secteur?.id;
  for (const id of ids) {
    const p = v.pions.find((x) => x.id === id);
    if (!p || !p.camp || !dest) continue;
    (vise[dest] ||= new Set()).add(p.camp);
    const t = p.secteur && dest !== p.secteur && A_PIED.has(fiche(j, p).famille) ? trajet(p, fiche(j, p), p.secteur, dest) : null;
    for (const e of t?.etapes || []) (vise[e.secteur] ||= new Set()).add(p.camp);
  }
}
for (const p of v.pions) if (p.en_marche && p.camp && !ordonnes[p.id]) (vise[p.en_marche.vers] ||= new Set()).add(p.camp);
for (const p of v.pions) if (p.suite_a_faire?.vers && p.camp && !ordonnes[p.id]) (vise[p.suite_a_faire.vers] ||= new Set()).add(p.camp);

function ennemiDans(p, secteurs_) {
  for (const s of secteurs_) {
    const la = (present[s] || []).filter((x) => x.camp !== p.camp);
    if (la.length) return `${la.slice(0, 3).map((x) => x.nom).join(', ')} ${la.length > 1 ? 'sont' : 'est'} à ${nomSecteur(s)}`;
    if ([...(vise[s] || [])].some((c) => c !== p.camp)) return `un ordre ennemi mène à ${nomSecteur(s)}`;
  }
  return null;
}

// ------------------------------------------------------------------ faire marcher une troupe (ou la laisser où elle est)
// rend { fait: 'texte' } ou { arbitre: 'raison' }
// le premier maillon est accompli : on garde le second pour le tour suivant
function garderLaSuite(p, but_) {
  if (!but_.suite) return;
  p.suite_a_faire = { ...but_.suite, depuis: tour, de: p.secteur, apres: but_.verbe };
  changer(j, `${p.nom} : premier maillon accompli, suite gardée (« ${but_.suite.verbe} »)`);
}
function marcher(p, but_, minutes) {
  const f = fiche(j, p);
  const dest = but_.vers;
  if (dest === p.secteur) {
    const g = ennemiDans(p, [p.secteur]);
    if (g) return { arbitre: g };
    garderLaSuite(p, but_);
    if (but_.x !== undefined && (p.x !== but_.x || p.y !== but_.y)) { p.x = but_.x; p.y = but_.y; if (but_.lieu) p.lieu = but_.lieu; if (but_.posture) p.posture = but_.posture; changer(j, `${p.nom} : se place à ${but_.lieu || nomSecteur(dest)}`); return { fait: `se place à ${but_.lieu || nomSecteur(dest)} (même secteur)` }; }
    if (but_.posture && p.posture !== but_.posture && !/^(tenir|se-porter|se-replier)$/.test(but_.verbe)) { p.posture = but_.posture; changer(j, `${p.nom} : posture « ${but_.posture} »`); return { fait: `reste à ${nomSecteur(dest)}, posture « ${but_.posture} »` }; }
    return { fait: `reste à ${nomSecteur(dest)} — rien à résoudre` };
  }
  const t = trajet(p, f, p.secteur, dest);
  if (!t) return { arbitre: 'aucun chemin praticable' };
  if (t.obstacles.length) return { arbitre: t.obstacles.join(' ; ') };
  const g = ennemiDans(p, [p.secteur, ...t.etapes.map((e) => e.secteur)]);
  if (g) return { arbitre: g };
  minutes += but_.avance || 0; // ce qu'elle avait déjà marché vers le secteur suivant, au tour d'avant
  const atteintes = t.etapes.filter((e) => e.minute <= minutes);
  p.marche_au_tour = tour;
  if (atteintes.length === t.etapes.length) {
    p.secteur = dest;
    if (but_.x !== undefined) { p.x = but_.x; p.y = but_.y; } else { delete p.x; delete p.y; }
    p.lieu = but_.lieu || nomSecteur(dest);
    if (but_.posture) p.posture = but_.posture;
    delete p.en_marche;
    garderLaSuite(p, but_);
    changer(j, `${p.nom} : arrive à ${p.lieu} (${t.minutes} min de marche), posture « ${p.posture || ''} »`);
    return { fait: `arrive à ${p.lieu} par ${t.etapes.map((e) => e.secteur).join(' → ')} (${t.minutes} min)` };
  }
  const ou = atteintes.length ? atteintes[atteintes.length - 1].secteur : p.secteur;
  const reste = Math.round(t.minutes - minutes);
  if (ou !== p.secteur) { p.secteur = ou; const c = secteurCarte(j, ou)?.centre; if (c) { p.x = c[0]; p.y = c[1]; } else { delete p.x; delete p.y; } }
  p.lieu = `en marche vers ${but_.lieu || nomSecteur(dest)}`;
  p.posture = 'en marche';
  p.en_marche = { ...but_, depuis: but_.depuis ?? tour, avance: Math.round(minutes - (atteintes.length ? atteintes[atteintes.length - 1].minute : 0)) };
  changer(j, `${p.nom} : en marche vers ${nomSecteur(dest)}, parvenue à ${nomSecteur(ou)} (encore ${reste} min)`);
  return { fait: `marche vers ${nomSecteur(dest)}, parvenue à ${nomSecteur(ou)} ; encore ${reste} min — le moteur poursuivra au tour suivant` };
}
const suiteDe = (o) => (o.suite?.verbe ? {
  verbe: o.suite.verbe, id: verbeDuCatalogue(o.suite.verbe), vers: o.suite.lieu?.secteur?.id, x: o.suite.lieu?.x, y: o.suite.lieu?.y,
  lieu: o.suite.lieu?.texte || o.suite.lieu?.secteur?.nom, si: o.suite.si || '', arret: o.arret || '',
} : undefined);
const surPlace = (o, p) => ({ vers: p.secteur, posture: POSTURE[o.verbe.id] ?? undefined, verbe: o.verbe.id, suite: suiteDe(o) });
const butDe = (o) => ({ vers: o.lieu.secteur.id, x: o.lieu.x, y: o.lieu.y, lieu: o.lieu.texte || o.lieu.secteur.nom, posture: POSTURE[o.verbe.id] ?? undefined, verbe: o.verbe.id, suite: suiteDe(o) });

// ------------------------------------------------------------------ l'approche : marcher jusqu'au contact
// Un ordre de combat reste à l'arbitre, mais pas la marche qui y mène : le moteur amène la troupe jusqu'au dernier
// secteur libre avant l'ennemi (ou avant la porte fermée, le feu), et l'arbitre ne juge plus que le combat.
// Jamais si l'ordre attend un moment, un signal ou une condition : une troupe qui attend ne bouge pas.
const COMBATS = new Set(['assaillir-porte', 'assaillir-rempart', 'tirer-colonne', 'saper', 'poursuivre', 'contre-attaquer', 'faire-sortie', 'saisir-personne']);
function etapeBloquee(e) {
  if ((v.secteurs[e.secteur]?.feu || 0) >= 2) return true;
  if (e.lien.par !== 'porte') return false;
  const porte = Object.values(v.portes).find((x) => [x.dedans, x.dehors].includes(e.lien.de) && [x.dedans, x.dehors].includes(e.lien.vers));
  return !!(porte && porte.points > 0 && (porte.etat === 'fermee' || porte.muree));
}
function approcher(siege, o, p, minutes) {
  if (!p || !p.secteur || p.a_bord_de || HORS_JEU.includes(p.etat) || ['en déroute', 'rendu'].includes(p.etat)) return null;
  if (!obeit(siege, p) || ordonnes[p.id] > 1 || !A_PIED.has(fiche(j, p).famille)) return null;
  const dest = o.lieu.secteur.id;
  if (dest === p.secteur || ennemiDans(p, [p.secteur])) return null;
  const t = trajet(p, fiche(j, p), p.secteur, dest);
  if (!t) return null;
  let arret = null;
  for (const e of t.etapes) { if (etapeBloquee(e) || ennemiDans(p, [e.secteur])) break; arret = e.secteur; }
  if (!arret) return null;
  const but = arret === dest ? { vers: dest, x: o.lieu.x, y: o.lieu.y, lieu: o.lieu.texte || o.lieu.secteur.nom, posture: 'en approche', verbe: 'se-porter' } : { vers: arret, lieu: nomSecteur(arret), posture: 'en approche', verbe: 'se-porter' };
  const r = marcher(p, but, minutes);
  return r.fait ? `${p.nom} ${r.fait}` : null;
}

// ------------------------------------------------------------------ la fuite : « Fuir la ville »
// Fuir, c'est gagner le dehors d'une porte. Le moteur le fait tant que personne ne peut l'empêcher : aucun ennemi là où
// l'on est, ni sur le chemin, ni dehors, et une porte qui n'est pas fermée. Sinon il mène le fuyard jusqu'au dernier
// endroit libre, et l'arbitre ne juge plus que la sortie elle-même (pris, passé, refoulé). Sans lieu dit : la sortie
// libre la plus proche ; avec un lieu hors les murs : celui-là.
const DEHORS = new Set(Object.values(v.portes || {}).map((x) => x.dehors).filter(Boolean));
function fuir(siege, o, p, minutes) {
  if (!p) return { arbitre: 'pion inconnu' };
  if (!obeit(siege, p)) return { arbitre: 'ce pion n\'obéit pas à ce siège' };
  if (ordonnes[p.id] > 1) return { arbitre: 'plusieurs ordres pour ce pion' };
  if (!p.secteur || p.a_bord_de || HORS_JEU.includes(p.etat) || p.etat === 'rendu') return { arbitre: 'pas en état de fuir par ses propres moyens' };
  if (DEHORS.has(p.secteur)) return { arbitre: 'déjà hors les murs : à toi de dire où il va' };
  const ici = ennemiDans(p, [p.secteur]);
  if (ici) return { arbitre: `fuite à juger sur place — ${ici}` };
  const f = fiche(j, p), dit = o.lieu?.secteur?.id;
  const sorties = dit && DEHORS.has(dit) ? [dit] : [...DEHORS];
  const routes = sorties.map((s) => ({ s, t: trajet(p, f, p.secteur, s) })).filter((r) => r.t).sort((x, y) => x.t.minutes - y.t.minutes);
  if (!routes.length) return { arbitre: 'aucun chemin vers une sortie' };
  const libre = routes.find((r) => !r.t.obstacles.length && !ennemiDans(p, r.t.etapes.map((e) => e.secteur)));
  if (libre) {
    const r = marcher(p, { vers: libre.s, lieu: `hors les murs, ${nomSecteur(libre.s)}`, posture: 'a fui la ville', verbe: 'se-porter' }, minutes);
    return r.fait ? { fait: `FUIT — ${r.fait}` } : r;
  }
  // aucune sortie libre : on l'amène au plus près de la plus proche, le reste est à juger
  const r0 = routes[0];
  let arret = null, pourquoi = r0.t.obstacles[0] || '';
  for (const e of r0.t.etapes) { const g = etapeBloquee(e) ? (pourquoi || 'passage fermé') : ennemiDans(p, [e.secteur]); if (g) { pourquoi = g; break; } arret = e.secteur; }
  const amene = arret ? marcher(p, { vers: arret, lieu: nomSecteur(arret), posture: 'en fuite', verbe: 'se-porter' }, minutes) : null;
  return { arbitre: `sortie à juger par ${nomSecteur(r0.s)} (${pourquoi || 'aucune sortie libre'})${amene?.fait ? ` — LA MARCHE EST FAITE par le moteur, ne la refais pas : ${p.nom} ${amene.fait}` : ''}` };
}

// ------------------------------------------------------------------ classer et exécuter
const faits = [], differes = [], laisses = [];
const court = (t, n = 220) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// Pourquoi un ordre ne peut pas être fait par le moteur (null s'il le peut).
// Un ordre de bataille qui désigne un point : le geste tout prêt pour ranger la bataille à l'arrivée (resoudre.mjs ranger).
const FORMES = { ligne: 'en ligne', colonne: 'en colonne', assaut: 'en assaut', defense: 'en défense' };
function rangerDe(o) {
  if (!o.bataille || o.reorganisation || o.lieu?.x == null || o.lieu?.y == null) return '';
  const f = FORMES[o.formation?.id] ? o.formation.id : 'ligne', vers = o.formation?.vers;
  const face = vers && Number.isFinite(vers.x) && Number.isFinite(vers.y) ? ` --face-x ${Math.round(vers.x)} --face-y ${Math.round(vers.y)}` : '';
  return `\n    formation ${o.formation?.id ? 'ORDONNÉE' : 'par défaut'} : ${FORMES[f]}${vers?.nom ? `, face à ${vers.nom}` : ''} — quand la bataille arrive, range-la : node outils/resoudre.mjs ranger --bataille ${o.bataille.id} --x ${Math.round(o.lieu.x)} --y ${Math.round(o.lieu.y)} --formation ${f}${face}${o.lieu.secteur?.id ? ` --secteur ${o.lieu.secteur.id}` : ''}`;
}
function refus(siege, o, ids, p, enBataille = false) {
  if (o.reorganisation) return 'ordre de bataille';
  if (o.bataille && !enBataille) return 'ordre de bataille' + rangerDe(o);
  if (!p) return 'pion inconnu';
  if (!obeit(siege, p)) return 'ce pion n\'obéit pas à ce siège';
  if (ordonnes[p.id] > 1) return 'plusieurs ordres pour ce pion';
  const f = fiche(j, p);
  // ce qui ne marche pas de secteur en secteur (engin de rempart, navire, dragon, personne) peut au moins RESTER et prendre une posture
  if (!A_PIED.has(f.famille) && (MARCHES.has(o.verbe?.id) || (o.lieu?.secteur?.id || p.secteur) !== p.secteur)) return `${f.famille || 'pion'} : pas une troupe à pied ou à cheval`;
  if (o.verbe?.libre || !(o.verbe?.id in POSTURE)) return `verbe « ${court(o.verbe?.libelle || o.verbe?.id, 60)} » : à juger`;
  if (o.cible) return 'l\'ordre désigne une cible';
  if (!IMMEDIAT.test(o.quand || 'immédiatement')) return `à exécuter « ${court(o.quand, 50)} »`;
  if (['en déroute', 'rendu'].includes(p.etat)) return `la troupe est ${p.etat}`;
  if (p.a_bord_de) return 'la troupe est à bord';
  if (!p.secteur) return 'position inconnue';
  if (!o.lieu?.secteur?.id && !MARCHES.has(o.verbe.id)) return null;      // une tenue sans lieu : là où elle est
  if (!o.lieu?.secteur?.id || !secteurCarte(j, o.lieu.secteur.id)) return 'lieu inconnu';
  return null;
}
// Un ordre de bataille que le moteur fait seul : chaque troupe de la bataille marche (ou reste), puis la bataille est
// rangée en formation au point dit, comme le ferait « resoudre.mjs ranger ». Tout ou rien : un seul ennemi sur le chemin
// d'une seule troupe, une porte fermée, et l'ordre entier va à l'arbitre.
function executerBataille(siege, o, ids, minutes) {
  const membres = ids.map((id) => v.pions.find((x) => x.id === id)).filter((p) => p && p.secteur && !HORS_JEU.includes(p.etat) && !['en déroute', 'rendu'].includes(p.etat) && !p.a_bord_de);
  const dest = o.lieu?.secteur?.id;
  const marcheurs = membres.filter((p) => A_PIED.has(fiche(j, p).famille) || !dest || dest === p.secteur);
  const restent = membres.filter((p) => !marcheurs.includes(p));
  if (!marcheurs.length) return { arbitre: 'aucune troupe de la bataille en état de marcher' };
  for (const p of marcheurs) { const non = refus(siege, o, ids, p, true); if (non) return { arbitre: `${p.nom} : ${non}` }; }
  for (const p of marcheurs) {      // à blanc d'abord : le chemin de chacune doit être libre
    const d = dest || p.secteur;
    if (d === p.secteur) { const g = ennemiDans(p, [d]); if (g) return { arbitre: g }; continue; }
    const t = trajet(p, fiche(j, p), p.secteur, d);
    if (!t) return { arbitre: `${p.nom} : aucun chemin praticable` };
    if (t.obstacles.length) return { arbitre: t.obstacles.join(' ; ') };
    const g = ennemiDans(p, [p.secteur, ...t.etapes.map((e) => e.secteur)]);
    if (g) return { arbitre: g };
  }
  const dits = [];
  for (const p of marcheurs) {
    const b = dest ? butDe(o) : surPlace(o, p);
    const r = marcher(p, b, minutes);
    if (r.arbitre) return { arbitre: `${p.nom} : ${r.arbitre}` };
    dits.push(`${p.nom} ${r.fait}`);
  }
  // rangée au point dit, si toutes y sont
  const tous = dest && marcheurs.every((p) => p.secteur === dest && !p.en_marche);
  let range = '';
  if (tous && o.lieu?.x != null && o.lieu?.y != null) {
    try {
      const formation = FORMATIONS[o.formation?.id] ? o.formation.id : 'ligne', point0 = [Math.round(o.lieu.x), Math.round(o.lieu.y)], vers = o.formation?.vers;
      const face = vers && Number.isFinite(vers.x) && Number.isFinite(vers.y) ? faceVers(point0, [vers.x, vers.y]) : [0, -1];
      const troupes = marcheurs.map((p) => ({ id: p.id, type: p.type, categorie: fiche(j, p).famille, effectif: p.effectif }));
      const amis = v.pions.filter((q) => q.camp === marcheurs[0].camp && !ids.includes(q.id) && q.x != null && q.y != null && !q.a_bord_de);
      let point = point0, r = placer({ point, face, formation, troupes });
      for (let essai = 0; essai < 8; essai++) {
        if (!r.places.some((pl) => amis.some((q) => Math.hypot(pl.x - q.x, pl.y - q.y) < Math.max(35, pl.largeur / 2)))) break;
        const pas = r.emprise.profondeur + 30;
        point = [Math.round(point[0] - face[0] * pas), Math.round(point[1] - face[1] * pas)];
        r = placer({ point, face, formation, troupes });
      }
      for (const pl of r.places) { const p = marcheurs.find((x) => x.id === pl.id); if (!p) continue; p.x = pl.x; p.y = pl.y; p.formation = { id: formation, rang: pl.rang }; }
      changer(j, `« ${o.bataille.nom || o.bataille.id} » : rangée ${FORMES[formation]} à ${point[0]}, ${point[1]}`);
      range = ` ; rangée ${FORMES[formation]}`;
    } catch (e) { range = ` ; PAS rangée (${e.message})` + rangerDe(o); }
  } else if (dest && !tous) range = ' ; pas encore toutes arrivées' + rangerDe(o);
  return { fait: `bataille « ${o.bataille.nom || o.bataille.id} » — ${dits.join(' ; ')}${range}${restent.length ? ` ; À TOI : ${restent.map((p) => p.nom).join(', ')} ne ${restent.length > 1 ? 'marchent' : 'marche'} pas de secteur en secteur` : ''}` };
}

// « à la mi-tour », « à la deuxième heure » : l'ordre part ce tour, avec la moitié du temps — exactement comme un ordre
// reçu à mi-tour. Seule la phrase exacte de la feuille est lue ; toute autre phrase reste à l'arbitre.
const MI_TOUR = /^\s*[àa] (la )?(mi-tour|deuxi[èe]me heure)\s*\.?\s*$/i;
for (const ordre of ordres) {
  const { siege, ids } = ordre;
  let { o, cav } = ordre;
  const p = v.pions.find((x) => x.id === ids[0]);
  if (!o.reorganisation && MI_TOUR.test(o.quand || '')) {
    const chef0 = lieuDuChef(siege), n0 = cav != null ? cav : chef0 && p?.secteur ? sauts(chef0, p.secteur) : 0;
    cav = Math.max(Number.isFinite(n0) ? n0 : 0, 1);
    o = { ...o, quand: 'immédiatement' };
  }
  const titre = `${p?.nom || ids.join(', ') || '?'} (${siege}) — ${o.verbe?.libelle ? court(o.verbe.libelle, 60) : o.verbe?.id || '?'}${o.lieu?.secteur?.id ? ' → ' + o.lieu.secteur.id : ''}`;
  // un ordre nouveau annule la marche en cours et l'ordre différé de la troupe
  for (const id of ids) { const q = v.pions.find((x) => x.id === id); if (q?.en_marche) { delete q.en_marche; changer(j, `${q.nom} : nouvelle consigne, la marche en cours est abandonnée`); } if (q?.suite_a_faire) delete q.suite_a_faire; }
  if (v.ordres_differes) v.ordres_differes = v.ordres_differes.filter((d) => !ids.includes(d.pion));
  if (o.bataille && !o.reorganisation && o.verbe?.id in POSTURE && !o.verbe.libre && !o.cible && IMMEDIAT.test(o.quand || 'immédiatement') && (cav ?? 0) <= 1) {
    const r = executerBataille(siege, o, ids, cav === 1 ? DUREE / 2 : DUREE);
    if (r.arbitre) laisses.push(`${titre} : ordre de bataille — ${r.arbitre}` + rangerDe(o));
    else faits.push(`${titre} : ${r.fait}${cav === 1 ? ' (ordre reçu à mi-tour)' : ''}\n    condition à garder en tête : ${court(o.condition) || '—'}`);
    continue;
  }
  if (COMBATS.has(o.verbe?.id) && !o.verbe.libre && !o.reorganisation && IMMEDIAT.test(o.quand || 'immédiatement') && !String(o.condition || '').trim() && o.lieu?.secteur?.id && secteurCarte(j, o.lieu.secteur.id)) {
    const chefA = lieuDuChef(siege), nA = cav != null ? cav : chefA && p?.secteur ? sauts(chefA, p.secteur) : 0;
    const amenes = nA > 1 ? [] : ids.map((id) => approcher(siege, o, v.pions.find((x) => x.id === id), nA === 1 ? DUREE / 2 : DUREE)).filter(Boolean);
    laisses.push(`${titre} : ${o.bataille ? 'ordre de bataille, ' : ''}combat à juger${amenes.length ? ` — LA MARCHE EST FAITE par le moteur, ne la refais pas : ${amenes.join(' ; ')}` : ''}${o.bataille ? rangerDe(o) : ''}`);
    continue;
  }
  if (o.verbe?.id === 'fuir' && !o.verbe.libre && !o.bataille && !o.reorganisation && !o.cible && IMMEDIAT.test(o.quand || 'immédiatement') && (cav ?? 0) <= 1) {
    const r = fuir(siege, o, p, cav === 1 ? DUREE / 2 : DUREE);
    if (r.arbitre) laisses.push(`${titre} : ${r.arbitre}`);
    else faits.push(`${titre} : ${r.fait}\n    condition à garder en tête : ${court(o.condition) || '—'}`);
    continue;
  }
  const non = refus(siege, o, ids, p);
  if (non) { laisses.push(`${titre} : ${non}`); continue; }
  // le délai du commandement : même secteur, tout de suite ; voisin, à mi-tour ; plus loin, au tour suivant
  const chef = lieuDuChef(siege);
  const n = cav != null ? cav : chef ? sauts(chef, p.secteur) : 0;      // par cavaliers : le délai est déjà compté
  if (n > 1) {
    const mer = secteurCarte(j, p.secteur)?.nature === 'eau' || secteurCarte(j, chef)?.nature === 'eau';
    if (mer) { laisses.push(`${titre} : ordre porté par mer (6+ sur 2d6)`); continue; }
    (v.ordres_differes ||= []).push({ pion: p.id, tour: tour + 1, siege, but: o.lieu?.secteur?.id ? butDe(o) : surPlace(o, p), condition: court(o.condition, 400) });
    changer(j, `${p.nom} : ordre en chemin, il prendra effet au tour ${tour + 1}`);
    differes.push(`${titre} : l'ordre met un tour à parvenir (${n} secteurs) — le moteur l'exécutera au tour ${tour + 1}`);
    continue;
  }
  const r = marcher(p, o.lieu?.secteur?.id ? butDe(o) : surPlace(o, p), n === 1 ? DUREE / 2 : DUREE);
  if (r.arbitre) laisses.push(`${titre} : ${r.arbitre}`);
  else faits.push(`${titre} : ${r.fait}${n === 1 ? ' (ordre reçu à mi-tour)' : ''}\n    condition à garder en tête : ${court(o.condition) || '—'}`);
}

// les ordres différés arrivés à leur tour
for (const d of [...(v.ordres_differes || [])]) {
  if (d.tour > tour) continue;
  v.ordres_differes = v.ordres_differes.filter((x) => x !== d);
  const p = v.pions.find((x) => x.id === d.pion);
  if (!p || !p.secteur || ['en déroute', 'rendu'].includes(p.etat)) continue;
  const titre = `${p.nom} (${d.siege}) — ordre reçu ce tour : ${d.but.verbe} → ${d.but.vers}`;
  const r = marcher(p, d.but, DUREE);
  if (r.arbitre) laisses.push(`${titre} : ${r.arbitre}`);
  else faits.push(`${titre} : ${r.fait}\n    condition à garder en tête : ${d.condition || '—'}`);
}
if (v.ordres_differes && !v.ordres_differes.length) delete v.ordres_differes;

// les marches en cours, sans ordre nouveau
for (const p of v.pions) {
  if (!p.en_marche || ordonnes[p.id] || p.marche_au_tour === tour) continue;
  if (['en déroute', 'rendu'].includes(p.etat)) { delete p.en_marche; continue; }
  const titre = `${p.nom} — poursuit sa marche vers ${p.en_marche.vers}`;
  const r = marcher(p, p.en_marche, DUREE);
  if (r.arbitre) laisses.push(`${titre} : ${r.arbitre} — elle s'arrête où elle est, à toi de dire`);
  else faits.push(`${titre} : ${r.fait}`);
}

// les suites : le second maillon d'un ordre dont le moteur a accompli le premier, sans ordre nouveau depuis
for (const p of v.pions) {
  const s = p.suite_a_faire;
  if (!s || s.depuis === tour) continue;                 // arrivée ce tour : la suite commence au tour suivant
  if (['en déroute', 'rendu'].includes(p.etat) || HORS_JEU.includes(p.etat) || !p.secteur || p.a_bord_de) { delete p.suite_a_faire; continue; }
  if (s.vers && s.vers !== s.de && p.secteur === s.vers) { delete p.suite_a_faire; continue; } // déjà faite à la main
  const titre = `${p.nom} — suite de son ordre : ${court(s.verbe, 60)}${s.vers ? ' → ' + s.vers : ''}`;
  const garde = s.arret ? `\n    arrêt à garder en tête : ${court(s.arret)}` : '';
  if (!sansCondition(s.si)) { laisses.push(`${titre} : la suite attend « ${court(s.si, 120)} » — à toi de dire si c'est le cas (alors fais-la avec poser)${garde}`); continue; }
  if (!MARCHES.has(s.apres)) { laisses.push(`${titre} : le premier ordre (${s.apres}) n'a pas de fin que le moteur sache voir — à toi de dire quand la suite commence${garde}`); continue; }
  if (!s.id) { laisses.push(`${titre} : verbe hors catalogue, à juger${garde}`); continue; }
  if (!s.vers || !secteurCarte(j, s.vers)) { laisses.push(`${titre} : lieu de la suite inconnu${garde}`); continue; }
  if (p.marche_au_tour === tour) continue;
  const r = marcher(p, { vers: s.vers, x: s.x, y: s.y, lieu: s.lieu, posture: POSTURE[s.id] ?? undefined, verbe: s.id }, DUREE);
  if (r.arbitre) { laisses.push(`${titre} : ${r.arbitre}${garde}`); continue; }
  delete p.suite_a_faire;
  faits.push(`${titre} : ${r.fait}${garde}`);
}

// ------------------------------------------------------------------ rendre compte
v.execute_au_tour = tour;
dire(j, `ORDRES SIMPLES DU TOUR ${deux} — un tour = ${DUREE} minutes`);
dire(j, '');
dire(j, `EXÉCUTÉ PAR LE MOTEUR (${faits.length}) — c'est fait dans la vérité, ne le refais pas :`);
for (const x of faits) dire(j, '  ✔ ' + x);
if (!faits.length) dire(j, '  (rien)');
differes.push(...enSelle);
if (reveils.length) { dire(j, ''); dire(j, `ORDRES QUI PARTENT PARCE QUE LEUR CONDITION EST REMPLIE (${reveils.length}) — le moteur les traite comme des ordres immédiats, ci-dessus ou ci-dessous :`); for (const x of reveils) dire(j, '  ⏰ ' + x); }
if (attentes.length) { dire(j, ''); dire(j, `EN ATTENTE, SURVEILLÉ PAR LE MOTEUR (${attentes.length}) — rien à juger : ces troupes ne partent pas ce tour, et le moteur les fera partir seul quand ce sera vrai :`); for (const x of attentes) dire(j, '  ⏳ ' + x); }
if (lusAvant.length) { dire(j, ''); dire(j, 'ORDRES EN PHRASES DÉJÀ LUS À LEUR REMISE — le moteur les traite comme des ordres du catalogue ; la phrase d’origine fait foi si la lecture te semble fausse :'); for (const l of lusAvant) dire(j, `  ✎ ${l}`); }
{ const sg = Object.entries(SIGNAUX).flatMap(([camp, l]) => (Array.isArray(l) ? l : []).filter((x) => x?.tour === tour).map((x) => `les ${camp} ont donné le signal${x.nom ? ` « ${x.nom} »` : ''} ce tour : il se voit ou s'entend de loin, des deux camps`)); if (sg.length) { dire(j, ''); dire(j, 'SIGNAUX DONNÉS CE TOUR :'); for (const x of sg) dire(j, '  ⚑ ' + x); } }
if (differes.length) { dire(j, ''); dire(j, `EN CHEMIN (${differes.length}) — rien à faire ce tour :`); for (const x of differes) dire(j, '  … ' + x); }
dire(j, '');
dire(j, `LAISSÉ À L'ARBITRE (${laisses.length}) :`);
for (const x of laisses) dire(j, '  ✘ ' + x);
if (!laisses.length) dire(j, '  (rien)');
if (faits.length) ensuite(j, 'Si le tour, une fois résolu, contredit un de ces mouvements (une condition qui joue, une embuscade), défais-le avec poser.');

if (!ESSAI) {
  const dossier = path.join(RACINE, 'mj', `dossier-tour-${deux}.md`);
  if (fs.existsSync(dossier)) fs.appendFileSync(dossier, '\n## Ce que le moteur a déjà exécuté\n\n```\n' + j.lignes.join('\n') + '\n```\n');
}
conclure(j, `executer --tour ${tour}`);
