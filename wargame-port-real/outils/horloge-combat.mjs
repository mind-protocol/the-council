// Un combat ordinaire résolu sans arbitre, par MANCHES d'un quart d'heure.
//
//   node outils/horloge-combat.mjs --simuler archives/partie-1-victoire-amere [--essais 4000] [--heures 3]
//   node outils/horloge-combat.mjs --entrees archives/partie-1-victoire-amere      les entrées par défaut contre celles de l'arbitre
//
// COMMENT LE MOTEUR CALCULE UNE HEURE DE COMBAT (outils/resoudre.mjs, commande « combat », livret chapitre 7) :
//   1. les engagés de chaque camp = le plus petit de ses présents et de la capacité du passage (ruelle 70, rue 140,
//      porte et pont 120, artère et quai 290, brèche 190, terrain ouvert tout le monde ; escalade 200 par troupe à échelles, 300 en face) ;
//   2. le rapport = engagés × mêlée de l'attaquant ÷ ceux du défenseur → une colonne (1:2 … 4:1 ; sous 0,4 échec d'office) ;
//   3. un jet 2d6 + modificateurs (plancher −4) → une ligne : pertes des deux camps en % des engagés (doublées), et un effet
//      R repoussé, B bloqué, P progression (1 cran), P+ percée (2 crans, moral à −2), E enfoncé (déroute). Trois crans : passage pris.
// CE QUE L'ARBITRE LUI DONNE : qui attaque, qui défend, le passage, et des drapeaux — barricade, montée, depuis un bateau,
//   chef à l'avant (chaque camp), tir d'appui réussi, attaquant gêné par un tir, dragon qui a brûlé ou qui intimide, flanc ou
//   surprise, et un modificateur libre. `entreesParDefaut` fournit chacune de ces entrées à partir de la carte et de l'état.
//
// LES MANCHES. Quatre manches valent une heure :
//   - chaque manche jette ses 2d6 sur la MÊME table, avec les mêmes engagés ; les pertes lues sont divisées par 4
//     (arrondi tiré au sort, pour que la moyenne soit exacte même sur de petits nombres) ;
//   - les crans se comptent en QUARTS : P +1 quart, P+ +2, R −1 ; le passage est pris à 12 quarts (3 crans) ;
//   - ce qui, dans l'heure, n'arrive qu'une fois (le test de moral dû à un R, à un P ou à un P+ ; l'enfoncement) n'est retenu
//     dans une manche qu'avec la chance a(p) = (1 − (1 − p)^¼) ÷ p, où p est la chance de cet effet sur une heure dans cette
//     colonne avec ce modificateur : ainsi la chance qu'il arrive au moins une fois en quatre manches est exactement p.
//     Une seule fois par heure de combat et par effet. Un E non retenu vaut un P+ (2 quarts, sans test) ;
//   - une manche qui finit le combat (enfoncé, passage pris, assaillant ébranlé ou en déroute, défenseur en déroute) arrête
//     les pertes et les effets : les manches suivantes ne sont pas jouées ;
//   - la fatigue se compte à la fin de chaque heure de combat (ou à la fin du combat), comme le moteur.
// Le hasard est attaché à l'événement : la graine d'une manche est « identité du combat | numéro de manche », quel que
// soit l'ordre dans lequel on calcule les combats.
//
// Les tables sont RECOPIÉES de resoudre.mjs (qui n'exporte rien et qu'on ne modifie pas) ; l'essai
// outils/essais/horloge-combat.essai.mjs vérifie qu'elles lui sont identiques et que `calculer` rend, sur les combats de
// l'archive, les mêmes engagés, le même rapport et le même modificateur que le vrai outil.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ficheDe, familleDe, plat } from './horloge-rencontres.mjs';
import { lireReglages as reglagesRemparts, surRempart } from './remparts.mjs';
let _RR; const RR = () => (_RR ||= reglagesRemparts());      // l escalade : malus et front (echelles/ville.json → remparts)

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// ------------------------------------------------------------------ les tables du moteur (recopie de resoudre.mjs)
export const CAPACITE = { ruelle: 70, rue: 140, porte: 120, pont: 120, artere: 290, quai: 290, breche: 190, ouvert: Infinity };
export const COLONNES = ['1:2', '1:1', '3:2', '2:1', '3:1', '4:1'];
export const TABLE = [
  [[20, 2, 'R'], [15, 3, 'R'], [15, 4, 'R'], [12, 5, 'R'], [10, 5, 'B'], [8, 6, 'B']],
  [[15, 3, 'R'], [12, 4, 'R'], [12, 5, 'B'], [10, 6, 'B'], [8, 8, 'B'], [6, 10, 'P']],
  [[12, 4, 'R'], [10, 5, 'B'], [10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P']],
  [[10, 5, 'B'], [10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P'], [4, 15, 'P+']],
  [[10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P'], [4, 15, 'P+'], [3, 18, 'P+']],
  [[8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P+'], [4, 15, 'P+'], [3, 18, 'E'], [2, 20, 'E']],
  [[6, 10, 'P'], [5, 12, 'P+'], [4, 15, 'P+'], [3, 18, 'E'], [2, 20, 'E'], [2, 25, 'E']],
];
export const FACTEUR_PERTES = 3.456, PLANCHER_MALUS = -4;     // +20 % supplémentaire le 11 décembre, comme outils/resoudre.mjs
const dixieme = (x) => Math.round(x * 10) / 10;
export const ligneTable = (t) => (t <= 2 ? 0 : t <= 4 ? 1 : t <= 6 ? 2 : t === 7 ? 3 : t <= 9 ? 4 : t <= 11 ? 5 : 6);
export const MANCHES_PAR_HEURE = 4, MINUTES_PAR_MANCHE = 15, QUARTS_POUR_PRENDRE = 12;

// ------------------------------------------------------------------ le hasard, attaché à l'événement
export function graine(texte) {       // FNV-1a, 32 bits
  let h = 0x811c9dc5;
  for (const c of String(texte)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function alea(texte) {         // mulberry32
  let a = graine(texte);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const d6 = (rng) => 1 + Math.floor(rng() * 6);
const deuxD6 = (rng) => d6(rng) + d6(rng);
const arrondiTire = (x, rng) => Math.floor(x) + (rng() < x - Math.floor(x) ? 1 : 0);
const P2D6 = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((n) => n / 36);       // chance de chaque total naturel

// ------------------------------------------------------------------ le calcul sans dé (même chose que le moteur)
const moyenne = (xs, poids) => { const s = poids.reduce((x, y) => x + y, 0) || 1; return xs.reduce((t, x, i) => t + x * poids[i], 0) / s; };
const repartir = (pions, total) => { const somme = pions.reduce((s, p) => s + p.effectif, 0) || 1; return pions.map((p) => Math.min(p.effectif, Math.round((total * p.effectif) / somme))); };
const pertesCumulees = (p) => (p.effectif_depart ? 100 * (1 - p.effectif / p.effectif_depart) : 0);

// att, def : les pions (objets de la vérité) ;  e : les entrées (voir entreesParDefaut)
export function calculer(types, att, def, e) {
  const passage = e.passage;
  if (!att.length || !def.length || !(passage in CAPACITE || passage === 'escalade')) throw new Error('Il faut des attaquants, des défenseurs et un passage connu.');
  const fa = att.map((p) => ficheDe(types, p)), fd = def.map((p) => ficheDe(types, p));
  const presA = att.reduce((s, p) => s + p.effectif, 0), presD = def.reduce((s, p) => s + p.effectif, 0);
  let capA, capD;
  if (passage === 'escalade') {
    const echelles = att.filter((p) => (p.equipements || []).includes('échelles')).length;
    if (!echelles) throw new Error("Escalade impossible : aucun des attaquants ne porte d'échelles.");
    capA = (RR().escalade_front ?? 200) * echelles; capD = 300;
  } else capA = capD = CAPACITE[passage];
  const engA = repartir(att, Math.min(presA, capA)), engD = repartir(def, Math.min(presD, capD));
  const totA = engA.reduce((x, y) => x + y, 0), totD = engD.reduce((x, y) => x + y, 0);
  const valA = engA.reduce((s, x, i) => s + x * (fa[i].melee || 1), 0), valD = engD.reduce((s, x, i) => s + x * (fd[i].melee || 1), 0);
  const rapport = valA / (valD || 1);
  const mods = [], m = (n, pourquoi) => { if (n) mods.push([n, pourquoi]); };
  if (passage === 'escalade') m(RR().escalade_mod ?? -2,'défenseur sur un rempart attaqué à l\'échelle');
  if (passage === 'porte') m(-2, 'défenseur dans une porte');
  if (e.barricade && passage !== 'porte') m(-2, 'défenseur derrière une barricade');
  if (e.montee) m(-1, 'attaque en montée');
  if (e.depuisBateau) m(-1, 'attaque depuis un bateau');
  const q = Math.round(moyenne(fa.map((f) => f.qualite || 3), engA) - moyenne(fd.map((f) => f.qualite || 3), engD));
  m(q, 'qualité');
  if (e.chefAtt) m(1, 'chef nommé à l\'avant, attaquant');
  if (e.chefDef) m(-1, 'chef nommé à l\'avant, défenseur');
  const releveA = presA >= 2 * totA, releveD = presD >= 2 * totD;
  if (releveA && !releveD) m(1, 'relève : l\'attaquant a deux fois plus d\'hommes que d\'engagés');
  if (releveD && !releveA) m(-1, 'relève : le défenseur a deux fois plus d\'hommes que d\'engagés');
  if (e.appuiTir) m(1, 'tir d\'appui réussi');
  if (e.geneParTir) m(-1, 'attaquant gêné par un tir reçu');
  if (e.dragonBrule) m(2, 'dragon ami qui a brûlé ou supprimé le défenseur');
  if (e.dragonIntimide) m(1, 'dragon ami qui intimide');
  if (e.flanc) m(2, 'attaque de flanc, de dos, ou surprise');
  if (att.some((p) => (p.fatigue || 0) >= 3)) m(-1, 'attaquant fatigué (3 ou plus)');
  if (def.some((p) => (p.fatigue || 0) >= 3)) m(1, 'défenseur fatigué (3 ou plus)');
  const prot = moyenne(fa.map((f) => f.protection || 0), engA) - moyenne(fd.map((f) => f.protection || 0), engD);
  if (prot >= 2) m(1, 'attaquant mieux protégé'); else if (prot <= -2) m(-1, 'défenseur mieux protégé');
  if (['ruelle', 'rue', 'artere'].includes(passage)) {
    if (def.some((p) => p.type === 'manteaux-d-or')) m(-1, 'manteaux d\'or dans leurs rues (défenseur)');
    if (att.some((p) => p.type === 'manteaux-d-or')) m(1, 'manteaux d\'or dans leurs rues (attaquant)');
  }
  m(Number(e.mod) || 0, e.raison_mod || 'modificateur');
  const brut = mods.reduce((s, x) => s + x[0], 0), mod = Math.max(PLANCHER_MALUS, brut);
  const colonne = rapport < 0.4 ? -1 : rapport < 0.8 ? 0 : rapport < 1.25 ? 1 : rapport < 1.75 ? 2 : rapport < 2.5 ? 3 : rapport < 3.5 ? 4 : 5;
  return { presA, presD, engA, engD, totA, totD, valA, valD, rapport, mods, brut, mod, colonne };
}
// La ligne lue pour un total donné : [pertes att %, pertes déf %, effet], pertes déjà doublées.
export function lireTable(colonne, total) {
  if (colonne < 0) return [dixieme(20 * FACTEUR_PERTES), dixieme(2 * FACTEUR_PERTES), 'R'];
  const [pa, pd, effet] = TABLE[ligneTable(total)][colonne];
  return [dixieme(pa * FACTEUR_PERTES), dixieme(pd * FACTEUR_PERTES), effet];
}
// La chance de chaque effet sur un jet, dans cette colonne avec ce modificateur.
export function chancesDesEffets(colonne, mod) {
  const p = { R: 0, B: 0, P: 0, 'P+': 0, E: 0 };
  if (colonne < 0) { p.R = 1; return p; }
  for (let n = 2; n <= 12; n++) p[TABLE[ligneTable(n + mod)][colonne][2]] += P2D6[n];
  return p;
}
// Ce qui arrive une fois dans l'heure avec la chance p n'est retenu, dans une manche où il est lu, qu'avec cette chance-ci.
export const amincir = (p, n = MANCHES_PAR_HEURE) => (p <= 0 ? 0 : (1 - (1 - p) ** (1 / n)) / p);
// La même chose quand les quatre manches partagent un dé (le dé de l'heure) : on cherche la chance a telle que
// « l'effet est lu et retenu au moins une fois en quatre manches » ait exactement la chance p de l'heure du moteur.
const memoAmincir = new Map();
export function amincirLie(colonne, mod, effet, n = MANCHES_PAR_HEURE) {
  const cle = `${colonne}|${mod}|${effet}|${n}`;
  if (memoAmincir.has(cle)) return memoAmincir.get(cle);
  const p = chancesDesEffets(colonne, mod)[effet] || 0;
  let a = 0;
  if (p > 0 && colonne < 0) a = amincir(p, n);
  else if (p > 0) {
    const q = [1, 2, 3, 4, 5, 6].map((h) => [1, 2, 3, 4, 5, 6].filter((m) => TABLE[ligneTable(h + m + mod)][colonne][2] === effet).length / 6);   // chance par manche, selon le dé de l'heure
    const auMoinsUne = (x) => q.reduce((s, qd) => s + (1 - (1 - x * qd) ** n), 0) / 6;
    let bas = 0, haut = 1;
    for (let i = 0; i < 40; i++) { const mi = (bas + haut) / 2; if (auMoinsUne(mi) < p) bas = mi; else haut = mi; }
    a = (bas + haut) / 2;
  }
  memoAmincir.set(cle, a);
  return a;
}

// ------------------------------------------------------------------ le moral (même test que le moteur, entrées par défaut)
// mods par défaut : abri (+1) si le défenseur est derrière une barricade, dans une porte ou sur un rempart ; pertes au-delà
// du seuil (−2) ; dragon ennemi à vue sans dragon ami (−1) et Donjon Rouge perdu (−2, Verts) : donnés par e.moral[camp].
// Pas de chef (+1) : c'est un jugement. Garde jurée et garde royale tiennent toujours (moral 10, rupture 80 %).
export function testerMoral(types, p, { mod = 0, abri = false, plus = 0 }, rng) {
  const f = ficheDe(types, p);
  let seuil = p.moral + mod + plus + (abri ? 1 : 0);
  if (pertesCumulees(p) > (f.rupture_pct || 30)) seuil -= 2;
  const ecart = deuxD6(rng) - seuil;
  if (ecart <= 0) return 'tient';
  const intacte = pertesCumulees(p) <= 0;
  if (ecart <= 3 || intacte) { p.moral = Math.max(0, p.moral - 1); p.etat = 'ébranlé'; return 'ébranlé'; }
  p.moral = Math.max(0, p.moral - 3); p.etat = 'en déroute'; return 'en déroute';
}

// ------------------------------------------------------------------ l'état d'un combat
// { id, secteur, cle, passage, attaquants: [ids], defenseurs: [ids], entrees, camp_attaquant, quarts, manches,
//   effort: { [pion]: { quarts, heures } }, debut, fini, issue }
export function ouvrirCombat({ id, secteur, cle, attaquants, defenseurs, entrees, camp, debut = 0, heure = 1 }) {
  return { id, secteur, cle: cle || clePassage(secteur, entrees.passage), passage: entrees.passage, attaquants: [...attaquants], defenseurs: [...defenseurs], entrees: { ...entrees }, camp_attaquant: camp, debut, heure,
    quarts: 0, manches: 0, effort: {}, fini: false, issue: null, dernier_effet: null, faits_cette_heure: {} };
}
const pionsDe = (verite, ids) => ids.map((id) => verite.pions.find((p) => p.id === id)).filter((p) => p && p.effectif > 0 && !['en déroute', 'rendu'].includes(p.etat));
function perdre(p, perte) { perte = Math.min(p.effectif, perte); p.effectif -= perte; const m = Math.round(perte / 2); if (m) p.morts = (p.morts || 0) + m; return perte; }
function ajouterQuartsEffort(c, p, eng, cote, quarts, finCombat = false) {
  c.effort ||= {};
  const local = c.effort[p.id] ||= { quarts: 0, heures: 0 };
  // Le pion porte le compteur entre plusieurs passages ; l'état du combat en garde une copie
  // pour qu'une reprise de l'horloge poursuive exactement le même décompte.
  const global = p.effort_combat ||= { quarts: local.quarts || 0, heures: local.heures || 0 };
  global.quarts = Math.max(0, Number(global.quarts) || 0) + quarts;
  const consommerHeure = () => {
    global.quarts -= MANCHES_PAR_HEURE;
    const releve = p.effectif >= 2 * eng;
    const fatigue = c.passage === 'escalade' && cote === 'att' ? 1 : releve ? ((1 + (Number(global.heures) || 0)) % 2) : 1;
    p.fatigue = Math.min(5, (p.fatigue || 0) + fatigue);
    global.heures = (Number(global.heures) || 0) + 1;
  };
  while (global.quarts >= MANCHES_PAR_HEURE) consommerHeure();
  // Si le combat s'achève avant la quatrième manche, le temps réellement combattu compte tout de même.
  if (finCombat && global.quarts > 0) { global.quarts = 0; consommerHeure(); }
  local.quarts = global.quarts;
  local.heures = global.heures;
}
function compterEffort(c, att, def, engA, engD) {
  att.forEach((p, i) => ajouterQuartsEffort(c, p, engA[i] || 0, 'att', 1, c.fini));
  def.forEach((p, i) => ajouterQuartsEffort(c, p, engD[i] || 0, 'def', 1, c.fini));
}
/** Une résolution complète représente quatre manches et alimente le même compteur d'effort que l'horloge. */
export function compterHeureEffort(c, att, def, engA, engD) {
  att.forEach((p, i) => ajouterQuartsEffort(c, p, engA[i] || 0, 'att', MANCHES_PAR_HEURE));
  def.forEach((p, i) => ajouterQuartsEffort(c, p, engD[i] || 0, 'def', MANCHES_PAR_HEURE));
}
const abriDe = (c) => c.passage === 'escalade' || c.passage === 'porte' || !!c.entrees.barricade;

// Une progression est attachée au passage physique, jamais au nom libre du compte rendu.
export const clePassage = (secteur, passage) => `${secteur}:${passage}`;

// ------------------------------------------------------------------ une HEURE d'un seul bloc (la référence : ce que fait le moteur)
// Modifie les pions de `verite` et le combat. Les tests de moral dus sont joués aussitôt, avec les entrées par défaut.
export function heureEnBloc(verite, types, c, rng) {
  const att = pionsDe(verite, c.attaquants), def = pionsDe(verite, c.defenseurs);
  if (!att.length || !def.length) { c.fini = true; c.issue = att.length ? 'plus de défenseur' : 'plus d\'assaillant'; return { effet: null }; }
  const k = calculer(types, att, def, c.entrees);
  const total = k.colonne < 0 ? null : deuxD6(rng) + k.mod;
  const [pa, pd, effet] = lireTable(k.colonne, total);
  const pertesA = att.map((x, i) => perdre(x, Math.round((k.engA[i] * pa) / 100))), pertesD = def.map((x, i) => perdre(x, Math.round((k.engD[i] * pd) / 100)));
  compterHeureEffort(c, att, def, k.engA, k.engD);
  c.manches += MANCHES_PAR_HEURE; c.dernier_effet = effet;
  const moral = [];
  const mA = c.entrees.moral?.[att[0].camp] || 0, mD = c.entrees.moral?.[def[0].camp] || 0;
  if (effet === 'R') { c.quarts = Math.max(0, c.quarts - 4); for (const p of att) moral.push([p.id, testerMoral(types, p, { plus: mA }, rng)]); }
  if (effet === 'P') { c.quarts += 4; for (const p of def) if (pertesCumulees(p) > (ficheDe(types, p).rupture_pct || 30) / 2) moral.push([p.id, testerMoral(types, p, { abri: abriDe(c), plus: mD }, rng)]); }
  if (effet === 'P+') { c.quarts += 8; for (const p of def) moral.push([p.id, testerMoral(types, p, { mod: -2, abri: abriDe(c), plus: mD }, rng)]); }
  if (effet === 'E') for (const p of def) { p.etat = 'en déroute'; p.moral = Math.max(0, p.moral - 3); }
  conclure(c, att, def, moral);
  return { effet, total, pertesA, pertesD, moral, calcul: k };
}
function conclure(c, att, def, moral) {
  for (const [id, r] of moral) if (r === 'ébranlé' && c.defenseurs.includes(id)) c.quarts += 4;      // un défenseur ébranlé cède un cran de plus
  if (def.every((p) => p.etat === 'en déroute')) { c.fini = true; c.issue = 'défenseur en déroute'; }
  else if (c.quarts >= QUARTS_POUR_PRENDRE) { c.fini = true; c.issue = 'passage pris'; }
  else if (att.every((p) => ['ébranlé', 'en déroute'].includes(p.etat))) { c.fini = true; c.issue = att.some((p) => p.etat === 'en déroute') ? 'assaillant en déroute' : 'assaillant ébranlé'; }
}

// ------------------------------------------------------------------ une MANCHE d'un quart d'heure
// rng : le hasard de CETTE manche (alea(`${c.id}|${c.manches + 1}`)). Modifie les pions de `verite` et le combat.
export function manche(verite, types, c, rng = alea(`${c.id}|${c.manches + 1}`)) {
  if (c.fini) return { effet: null };
  const att = pionsDe(verite, c.attaquants), def = pionsDe(verite, c.defenseurs);
  if (!att.length || !def.length) { c.fini = true; c.issue = att.length ? 'plus de défenseur' : 'plus d\'assaillant'; return { effet: null }; }
  const rang = c.manches % MANCHES_PAR_HEURE;                 // 0 à 3 dans l'heure de combat
  if (rang === 0) c.faits_cette_heure = {};
  const k = calculer(types, att, def, c.entrees);
  // la colonne et le modificateur sont ceux du DÉBUT de l'heure de combat (tant que les mêmes troupes se battent) :
  // le moteur ne les recalcule pas non plus au milieu de son heure
  const qui = [...att, ...def].map((p) => p.id).join(',');
  if (rang === 0 || !c.gel || c.gel.qui !== qui) c.gel = { qui, colonne: k.colonne, mod: k.mod };
  k.colonne = c.gel.colonne; k.mod = c.gel.mod;
  // un dé de l'HEURE (le même pour ses quatre manches) + un dé de la manche : chaque manche reste un vrai 2d6,
  // mais une heure a sa pente — sans quoi quatre manches se compensent et plus rien de tranché n'arrive
  const deHeure = d6(alea(`${c.id}|heure ${Math.floor(c.manches / MANCHES_PAR_HEURE) + 1}`));
  const total = k.colonne < 0 ? null : deHeure + d6(rng) + k.mod;
  const [pa, pd, lu] = lireTable(k.colonne, total);
  // ce qui n'arrive qu'une fois par heure : retenu avec la chance amincie, et une seule fois par heure de combat
  const retenu = (effet) => { if (c.faits_cette_heure[effet]) return false; const oui = rng() < amincirLie(k.colonne, k.mod, effet); if (oui) c.faits_cette_heure[effet] = true; return oui; };
  let effet = lu;
  if (lu === 'E' && !retenu('E')) effet = 'P+*';              // enfoncement non retenu : deux quarts de cran, sans test
  const part = (eng, pc, n) => arrondiTire((eng * pc * n) / (100 * MANCHES_PAR_HEURE), rng);
  const pertesA = att.map((x, i) => perdre(x, part(k.engA[i], pa, 1))), pertesD = def.map((x, i) => perdre(x, part(k.engD[i], pd, 1)));
  c.manches += 1; c.dernier_effet = effet === 'P+*' ? 'P+' : effet;
  const moral = [];
  const mA = c.entrees.moral?.[att[0].camp] || 0, mD = c.entrees.moral?.[def[0].camp] || 0;
  if (effet === 'R') { c.quarts = Math.max(0, c.quarts - 1); if (retenu('R')) for (const p of att) moral.push([p.id, testerMoral(types, p, { plus: mA }, rng)]); }
  if (effet === 'P') { c.quarts += 1; if (def.some((p) => pertesCumulees(p) > (ficheDe(types, p).rupture_pct || 30) / 2) && retenu('P')) for (const p of def) if (pertesCumulees(p) > (ficheDe(types, p).rupture_pct || 30) / 2) moral.push([p.id, testerMoral(types, p, { abri: abriDe(c), plus: mD }, rng)]); }
  if (effet === 'P+') { c.quarts += 2; if (retenu('P+')) for (const p of def) moral.push([p.id, testerMoral(types, p, { mod: -2, abri: abriDe(c), plus: mD }, rng)]); }
  if (effet === 'P+*') c.quarts += 2;
  if (effet === 'E') for (const p of def) { p.etat = 'en déroute'; p.moral = Math.max(0, p.moral - 3); }
  conclure(c, att, def, moral);
  // Le combat a réellement cessé : aucune perte ni aucun effet n'est imputé aux manches non jouées.
  compterEffort(c, att, def, k.engA, k.engD);
  return { effet, lu, total, pertesA, pertesD, moral, calcul: k, minute: c.debut + c.manches * MINUTES_PAR_MANCHE };
}

// ------------------------------------------------------------------ LES ENTRÉES PAR DÉFAUT, à partir de la carte et de l'état
// lien   : le lien de la carte par lequel l'assaillant arrive (null s'il était déjà dans le quartier) ;
// verbe  : le verbe de son ordre ;  recents : ce qui s'est passé depuis une heure (tirs réussis, dragons), tenu par l'horloge :
//          { appui: [ids de défenseurs touchés par un tir ami de l'assaillant], gene: [ids d'assaillants touchés 9–10],
//            brule: [ids de défenseurs brûlés ou supprimés], intimide: [quartiers où un dragon ami de l'assaillant reste bas] }
const PASSAGE_DU_LIEN = { porte: 'porte', ruelle: 'ruelle', rue: 'rue', artere: 'artere', quai: 'quai', route: 'ouvert', chemin: 'ouvert', greve: 'ouvert' };
const PASSAGE_DU_QUARTIER = { chateau: 'ruelle', ville: 'rue', faubourg: 'rue', port: 'quai', campagne: 'ouvert' };
export function entreesParDefaut({ verite, carte, types, attaquants, defenseurs, secteur, lien = null, verbe = null, recents = {} }) {
  const att = attaquants.map((id) => verite.pions.find((p) => p.id === id)).filter(Boolean), def = defenseurs.map((id) => verite.pions.find((p) => p.id === id)).filter(Boolean);
  const S = carte.secteurs.find((s) => s.id === secteur) || {};
  const pourquoi = {};
  let passage;
  if (verbe === 'assaillir-rempart') { passage = 'escalade'; pourquoi.passage = 'ordre d\'assaillir un rempart'; }
  else if (verbe === 'assaillir-porte') {
    // L'ordre nomme l'objectif (la porte), mais une brèche explicitement ouverte
    // dans ce passage est le front physique de l'assaut. Un battant détruit sans
    // marqueur `breche` reste une porte.
    const brècheDuPassage = Object.values(verite.portes || {}).some((P) => P?.breche === true
      && (P.dedans === secteur || P.dehors === secteur)
      && (!lien || [P.dedans, P.dehors].includes(lien.autre)));
    passage = brècheDuPassage ? 'breche' : 'porte';
    pourquoi.passage = brècheDuPassage
      ? 'ordre d\'assaillir une porte dont la brèche est explicitement ouverte'
      : 'ordre d\'assaillir une porte';
  }
  else if (lien && PASSAGE_DU_LIEN[lien.par]) { passage = PASSAGE_DU_LIEN[lien.par]; pourquoi.passage = `l'assaillant arrive par ${lien.par}`; }
  else { passage = PASSAGE_DU_QUARTIER[S.nature] || 'rue'; pourquoi.passage = `combat dans le quartier (${S.nature || 'nature inconnue'}) : son passage ordinaire`; }
  // DÉJÀ SUR LE MUR : une troupe qui tient le parapet n'a plus d'échelle à dresser, même si son ordre dit encore « assaillir
  // le rempart ». Elle se bat sur le chemin de ronde, étroit comme une ruelle : ni malus d'escalade, ni demi-heure à dresser.
  if (passage === 'escalade' && att.length && att.every((p) => surRempart(p, { types, R: RR() }))) { passage = 'ruelle'; pourquoi.passage = 'l\'assaillant est déjà sur le rempart : plus d\'échelle, on se bat sur le chemin de ronde'; }
  if (passage === 'escalade' && !att.some((p) => (p.equipements || []).includes('échelles'))) { passage = PASSAGE_DU_QUARTIER[S.nature] || 'rue'; pourquoi.passage = 'pas d\'échelles : pas d\'escalade, le passage ordinaire du quartier'; }
  // La barricade ne se cumule pas avec une porte : ce sont deux obstacles successifs, et la porte suffit pour cette mêlée.
  // Sinon, elle est enregistrée dans la vérité pour ce quartier, ou dite dans la posture ou le lieu du défenseur.
  // une barricade seulement commencée ne compte pas ; celle qui a un quartier écrit (outils/resoudre.mjs, barricader) compte dans ce quartier
  const enregistree = Object.keys(verite.barricades || {}).find((k) => verite.barricades[k]?.etat !== 'commencee' && (verite.barricades[k]?.secteur === secteur || plat(k).includes(plat(secteur)) || plat(k).includes(plat(S.nom))));
  const dite = def.find((p) => /barricad/.test(plat(`${p.posture} ${p.lieu}`)));
  const barricade = passage !== 'escalade' && passage !== 'porte' && (enregistree ? true : dite ? 'origine' : false);
  if (barricade) pourquoi.barricade = enregistree ? `barricade enregistrée : ${enregistree}` : `le défenseur ${dite.nom} est dit barricadé`;
  const montee = !!(lien && lien.monte > 15);
  if (montee) pourquoi.montee = `le lien monte de ${Math.round(lien.monte)} m`;
  const depuisBateau = att.some((p) => p.a_bord_de) || /^debarquer/.test(verbe || '') || verbe === 'forcer-quais';
  // piquiers qui tiennent une rue, une porte ou une brèche : +1 pour eux (livret, types de la seconde partie)
  const piquiers = ['ruelle', 'rue', 'porte', 'breche', 'pont', 'artere'].includes(passage) && def.some((p) => p.type === 'piquiers');
  // le moral par camp : dragon ennemi à vue sans dragon ami, Donjon Rouge perdu
  const dragons = (camp) => verite.pions.some((p) => familleDe(types, p.type) === 'dragons' && p.type === 'dragon' && p.camp === camp && p.secteur === secteur && p.etat !== 'abattu');
  const moral = {};
  for (const p of [...att, ...def]) if (!(p.camp in moral)) {
    const autres = [...att, ...def].filter((x) => x.camp !== p.camp).map((x) => x.camp);
    moral[p.camp] = (autres.some((c) => dragons(c)) && !dragons(p.camp) ? -1 : 0) + (p.camp === 'verts' && verite.secteurs?.['donjon-rouge']?.tenu_par === 'noirs' ? -2 : 0);
  }
  return {
    passage, barricade, montee, depuisBateau,
    chefAtt: false, chefDef: false, flanc: false,          // des jugements : jamais par défaut
    appuiTir: def.some((p) => (recents.appui || []).includes(p.id)),
    geneParTir: att.some((p) => (recents.gene || []).includes(p.id)),
    dragonBrule: def.some((p) => (recents.brule || []).includes(p.id)),
    dragonIntimide: (recents.intimide || []).includes(secteur),
    mod: piquiers ? -1 : 0, raison_mod: piquiers ? 'piquiers qui tiennent le passage' : '',
    moral, pourquoi,
  };
}
// Un combat est ORDINAIRE — le moteur le résout seul — si rien de ce que la règle par défaut ne sait pas voir n'est en jeu.
// Sinon c'est un ticket « combat hors de l'ordinaire » : l'arbitre corrige les entrées, et le dit.
export function horsOrdinaire({ verite, types, attaquants, defenseurs }) {
  const tous = [...attaquants, ...defenseurs].map((id) => verite.pions.find((p) => p.id === id)).filter(Boolean);
  const raisons = [];
  if (tous.some((p) => p.camp === 'peuple')) raisons.push('la foule se bat');
  if (tous.some((p) => p.type === 'coupe-jarrets')) raisons.push('coupe-jarrets : la surprise est un jugement');
  if (tous.some((p) => p.type === 'mercenaires')) raisons.push('mercenaires : fidélité à tester à chaque revers');
  if (tous.some((p) => p.capitaine_de_renom || p.chef_a_l_avant)) raisons.push('un chef nommé peut être à l\'avant');
  if (tous.some((p) => familleDe(types, p.type) === 'personnes')) raisons.push('une personne est dans la mêlée');
  if (tous.some((p) => p.type === 'chevaliers') && tous.some((p) => p.type === 'piquiers')) raisons.push('piquiers contre cavalerie : mêlée 5');
  return raisons;
}

// ------------------------------------------------------------------ les combats réels d'une archive
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
// « combat --attaquants a,b --lieu deux mots --barricade » → { attaquants: 'a,b', lieu: 'deux mots', barricade: true }
export function lireCommande(commande) {
  const a = { _: commande.split(/\s+--/)[0].split(/\s+/) };
  for (const bout of commande.split(/\s+--/).slice(1)) { const i = bout.indexOf(' '); if (i < 0) a[bout] = true; else a[bout.slice(0, i)] = bout.slice(i + 1).trim(); }
  return a;
}
export const entreesDeLArbitre = (a) => ({ passage: a.passage, barricade: a.barricade ? (a.barricade === true ? 'origine' : a.barricade) : false, montee: !!a.montee, depuisBateau: !!a['depuis-bateau'], chefAtt: !!a['chef-att'], chefDef: !!a['chef-def'],
  appuiTir: !!a['appui-tir'], geneParTir: !!a['gene-par-tir'], dragonBrule: !!a['dragon-brule'], dragonIntimide: !!a['dragon-intimide'], flanc: !!a.flanc, mod: Number(a.mod) || 0 });
export function combatsDeLArchive(dossier, { de = 1, a = 99 } = {}) {
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const cas = [];
  for (const ligne of fs.readFileSync(path.join(A, 'mj', 'calculs.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean)) {
    const l = JSON.parse(ligne);
    if (!/^combat /.test(l.commande || '') || l.tour < de || l.tour > a) continue;
    const args = lireCommande(l.commande);
    const avant = path.join(A, 'instantanes', 'ville', `apres-tour-${l.tour - 1}`);
    if (!fs.existsSync(path.join(avant, 'etat', 'verite.json'))) continue;
    cas.push({ tour: l.tour, commande: l.commande, args, avant, attaquants: args.attaquants.split(','), defenseurs: args.defenseurs.split(','), secteur: args.secteur, lieu: args.lieu, entrees: entreesDeLArbitre(args), lignes: l.lignes });
  }
  return cas;
}

// ------------------------------------------------------------------ simuler : une heure d'un bloc contre quatre manches
export function simuler({ verite, types, attaquants, defenseurs, entrees, secteur = 'x', essais = 4000, heures = 1, nom = 'cas' }) {
  const stat = () => ({ pA: 0, pD: 0, pA2: 0, pD2: 0, deroute: 0, pris: 0, attRompu: 0, quarts: 0, n: 0 });
  const S = { bloc: stat(), manches: stat() };
  const depart = (ids) => ids.reduce((s, id) => s + (verite.pions.find((p) => p.id === id)?.effectif || 0), 0);
  for (const mode of ['bloc', 'manches']) for (let i = 0; i < essais; i++) {
    const v = { pions: [...attaquants, ...defenseurs].map((id) => ({ ...verite.pions.find((p) => p.id === id) })) };
    for (const p of v.pions) { p.effectif_depart ??= p.effectif; p.moral ??= ficheDe(types, p).moral ?? 6; p.fatigue ??= 0; if (!['en ordre', 'ébranlé'].includes(p.etat)) p.etat = 'en ordre'; if (p.etat === 'ébranlé') p.etat = 'en ordre'; }
    const c = ouvrirCombat({ id: `${nom}#${i}`, secteur, attaquants, defenseurs, entrees, camp: v.pions[0].camp });
    const a0 = depart(attaquants), d0 = depart(defenseurs);
    if (mode === 'bloc') { const rng = alea(`${c.id}|bloc`); for (let h = 0; h < heures && !c.fini; h++) heureEnBloc(v, types, c, rng); }
    else for (let m = 0; m < heures * MANCHES_PAR_HEURE && !c.fini; m++) manche(v, types, c);
    const s = S[mode], a1 = v.pions.filter((p) => attaquants.includes(p.id)).reduce((x, p) => x + p.effectif, 0), d1 = v.pions.filter((p) => defenseurs.includes(p.id)).reduce((x, p) => x + p.effectif, 0);
    s.n++; s.pA += a0 - a1; s.pD += d0 - d1; s.pA2 += (a0 - a1) ** 2; s.pD2 += (d0 - d1) ** 2; s.quarts += c.quarts;
    if (c.issue === 'défenseur en déroute') s.deroute++; if (c.issue === 'passage pris') s.pris++; if (/assaillant/.test(c.issue || '')) s.attRompu++;
  }
  const fin = (s) => ({ pertesAtt: s.pA / s.n, pertesDef: s.pD / s.n, ecartTypeAtt: Math.sqrt(Math.max(0, s.pA2 / s.n - (s.pA / s.n) ** 2)), ecartTypeDef: Math.sqrt(Math.max(0, s.pD2 / s.n - (s.pD / s.n) ** 2)),
    deroute: s.deroute / s.n, pris: s.pris / s.n, attRompu: s.attRompu / s.n, crans: s.quarts / s.n / 4 });
  return { bloc: fin(S.bloc), manches: fin(S.manches) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const types = lire(path.join(ICI, 'donnees', 'types-pions.json')), carte = lire(path.join(ICI, 'donnees', 'secteurs.json'));
  const f1 = (x) => x.toFixed(1).padStart(6), pc = (x) => (Math.round(x * 1000) / 10 + ' %').padStart(7);
  if (arg('simuler')) {
    const essais = Number(arg('essais', 4000));
    for (const heures of [1, Number(arg('heures', 3))]) {
      console.log(`\n${heures} heure(s) de combat — ${essais} essais par cas — un bloc par heure (le moteur) contre ${heures * 4} manches d'un quart d'heure`);
      console.log('tour | combat                                   | col.  mod | pertes att. bloc/manches | pertes déf. bloc/manches | écart-type att. | déf. en déroute | passage pris | assaillant rompu');
      for (const cas of combatsDeLArchive(arg('simuler'), { de: 22 })) {
        const verite = lire(path.join(cas.avant, 'etat', 'verite.json'));
        const k = calculer(types, cas.attaquants.map((id) => verite.pions.find((p) => p.id === id)), cas.defenseurs.map((id) => verite.pions.find((p) => p.id === id)), cas.entrees);
        const r = simuler({ verite, types, attaquants: cas.attaquants, defenseurs: cas.defenseurs, entrees: cas.entrees, essais, heures, nom: `t${cas.tour}` });
        console.log(`${String(cas.tour).padStart(4)} | ${String(cas.lieu).slice(0, 40).padEnd(40)} | ${(k.colonne < 0 ? 'off.' : COLONNES[k.colonne]).padEnd(4)} ${String(k.mod).padStart(3)} | ${f1(r.bloc.pertesAtt)} / ${f1(r.manches.pertesAtt)}          | ${f1(r.bloc.pertesDef)} / ${f1(r.manches.pertesDef)}          | ${f1(r.bloc.ecartTypeAtt)}/${f1(r.manches.ecartTypeAtt)} | ${pc(r.bloc.deroute)}/${pc(r.manches.deroute)} | ${pc(r.bloc.pris)}/${pc(r.manches.pris)} | ${pc(r.bloc.attRompu)}/${pc(r.manches.attRompu)}`);
      }
    }
  } else if (arg('entrees')) {
    console.log('Les entrées que la règle par défaut aurait données, contre celles que l\'arbitre a choisies (archive).');
    for (const cas of combatsDeLArchive(arg('entrees'), { de: 22 })) {
      const verite = lire(path.join(cas.avant, 'etat', 'verite.json'));
      const d = entreesParDefaut({ verite, carte, types, attaquants: cas.attaquants, defenseurs: cas.defenseurs, secteur: cas.secteur });
      const ecarts = Object.keys(cas.entrees).filter((k) => String(!!d[k] && d[k] !== 0 ? (k === 'passage' || k === 'mod' ? d[k] : true) : (k === 'mod' ? 0 : false)) !== String(k === 'passage' || k === 'mod' ? cas.entrees[k] : !!cas.entrees[k]));
      const att = cas.attaquants.map((id) => verite.pions.find((p) => p.id === id)), def = cas.defenseurs.map((id) => verite.pions.find((p) => p.id === id));
      let kd = null, ka = null; try { kd = calculer(types, att, def, d); ka = calculer(types, att, def, cas.entrees); } catch (e) { kd = { erreur: e.message }; }
      console.log(`tour ${cas.tour} — ${cas.lieu} : défaut ${d.passage}${d.barricade ? ' + barricade' : ''}${d.montee ? ' + montée' : ''} (mod ${kd?.mod ?? '?'}) ; arbitre ${cas.entrees.passage}${cas.entrees.barricade ? ' + barricade' : ''}${cas.entrees.montee ? ' + montée' : ''} (mod ${ka?.mod ?? '?'}) ; écarts : ${ecarts.join(', ') || 'aucun'}`);
    }
  } else { console.log('usage : node outils/horloge-combat.mjs --simuler <archive> [--essais 4000] [--heures 3]\n        node outils/horloge-combat.mjs --entrees <archive>'); process.exit(1); }
}
