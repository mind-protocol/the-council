// Le socle commun des outils du MJ (resoudre.mjs, preparer.mjs) : lire et écrire l'état, jeter les dés,
// tenir le journal des calculs. Aucune règle ici : les tables du livret sont dans resoudre.mjs.
//
// Tout ce que ces outils font est écrit dans mj/calculs.jsonl (une ligne par commande : ce qui a été demandé,
// le calcul, les dés, ce qui a changé). C'est ce journal que la table montre en mode debug.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerSol, recalerSol, direGlissement } from './sol.mjs';

export const RACINE = process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const ESSAI = process.argv.includes('--essai');
const abs = (rel) => path.join(RACINE, rel);
export const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
export const lireLignes = (rel) => { try { return fs.readFileSync(abs(rel), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
export const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
export const ecrire = (rel, o) => { if (!ESSAI) { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); fs.writeFileSync(abs(rel), JSON.stringify(o, null, 2) + '\n'); } };
const ajouter = (rel, o) => { if (!ESSAI) { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); fs.appendFileSync(abs(rel), JSON.stringify(o) + '\n'); } };

// ------------------------------------------------------------------ arguments : --cle valeur, --drapeau
export function arguments_(argv = process.argv.slice(2)) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const m = /^--(.+)$/.exec(argv[i]);
    if (!m) { a._.push(argv[i]); continue; }
    const suivant = argv[i + 1];
    if (suivant === undefined || /^--\D/.test(suivant)) a[m[1]] = true;
    else { a[m[1]] = suivant; i++; }
  }
  return a;
}
export const liste = (v) => (typeof v === 'string' ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
export const nombre = (v, defaut = 0) => (v === undefined || v === true || Number.isNaN(Number(v)) ? defaut : Number(v));

// ------------------------------------------------------------------ la partie
export function charger() {
  const verite = lire('etat/verite.json');
  const partie = lire('partie.json');
  const types = lire('donnees/types-pions.json');
  const carte = lire('donnees/secteurs.json');
  const tour = partie.echelles?.ville?.tour ?? 0;
  const phase = partie.echelles?.ville?.phase ?? 'approche';
  const j = { verite, partie, types, carte, tour, phase, lignes: [], des: [], changements: [], suite: [] };
  assurer(j);
  return j;
}

export function famille(j, type) {
  for (const [f, v] of Object.entries(j.types)) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f;
  return null;
}
// La fiche d'un pion : les valeurs de son type, corrigées par ses écarts.
export function fiche(j, p) {
  const f = famille(j, p.type);
  return { ...(f ? j.types[f][p.type] : {}), ...(p.ecarts || {}), famille: f };
}
export function pion(j, id) {
  const p = j.verite.pions.find((x) => x.id === id);
  if (!p) throw new Error(`Pion inconnu : « ${id} ». Les identifiants sont ceux d'etat/verite.json.`);
  return p;
}
export const secteurCarte = (j, id) => j.carte.secteurs.find((s) => s.id === id);
export function voisins(j, id) {
  const v = [];
  for (const l of j.carte.liens) {
    if (l.de === id) v.push({ ...l, autre: l.vers, monte: l.denivele_m });
    else if (l.vers === id) v.push({ ...l, autre: l.de, monte: -l.denivele_m });
  }
  return v;
}

// Ce que la vérité doit porter pour que les règles s'appliquent (chapitre 16 du livret) : on l'ajoute quand il manque.
function assurer(j) {
  const v = j.verite;
  for (const p of v.pions) {
    const f = fiche(j, p);
    if (['troupes', 'defenses', 'engins', 'soutiens'].includes(f.famille)) {   // engins et soutiens (types de la seconde partie) se tiennent comme des troupes
      if (p.effectif === undefined && p.engins !== undefined) p.effectif = p.engins * (f.servants_par_engin || 4);
      if (p.effectif_depart === undefined) p.effectif_depart = p.effectif;
      if (p.moral === undefined) p.moral = f.moral ?? 6;
      if (p.fatigue === undefined) p.fatigue = 0;
      if (p.etat === undefined) p.etat = 'en ordre';
      if (p.fleches === undefined && f.tir?.force) p.fleches = 12;
    } else if (f.famille === 'navires') {
      if (p.moral === undefined) p.moral = f.moral ?? 7;
      if (p.nefs_depart === undefined) p.nefs_depart = p.nefs;
    } else if (f.famille === 'dragons' && p.taille !== undefined && p.endurance !== undefined) {
      if (p.endurance_max === undefined) p.endurance_max = p.endurance;
      if (p.blessures === undefined) p.blessures = 0;
    }
  }
  if (!v.secteurs) {
    v.secteurs = {};
    for (const s of j.carte.secteurs) v.secteurs[s.id] = { feu: 0, colere: 0, contre: null, tenu_par: null, ...(s.etat || {}) };
  }
  if (!v.portes) {
    v.portes = {};
    for (const p of j.carte.portes) v.portes[p.nom] = { dedans: p.dedans, dehors: p.dehors, points: p.points ?? 10, etat: p.etat || 'fermee' };
  }
  if (!v.combats) v.combats = {};
}
export function etatSecteur(j, id) {
  const s = j.verite.secteurs[id];
  if (!s) throw new Error(`Secteur inconnu : « ${id} ». Les identifiants sont ceux de donnees/secteurs.json.`);
  return s;
}

// ------------------------------------------------------------------ dés et journal
export function jet(j, formule, mod, motif) {
  const m = /^(\d{1,2})d(\d{1,3})$/.exec(formule);
  // UN ESSAI NE JETTE AUCUN DÉ. Il servait à vérifier une commande, et il sortait un vrai jet : l'arbitre voyait le résultat
  // avant de décider s'il le jouait, puis l'appliquait à la main, sans ligne au journal. En essai, chaque dé vaut sa valeur
  // du milieu (2d6 → 3 et 4) : on lit les modificateurs et ce que la commande écrirait, pas un résultat à garder.
  const faces = Number(m[2]);
  const des = Array.from({ length: Number(m[1]) }, (_, i) => ESSAI ? (i % 2 ? Math.ceil((faces + 1) / 2) : Math.floor((faces + 1) / 2)) : crypto.randomInt(1, faces + 1));
  const naturel = des.reduce((a, b) => a + b, 0);
  const r = { formule, des, naturel, modificateur: mod, total: naturel + mod, double: des.length === 2 && des[0] === des[1], motif };
  ajouter('mj/tirages.jsonl', { quand: new Date().toISOString(), formule, des, modificateur: mod, total: r.total, motif: `tour ${j.tour} — ${motif}`, par: 'resoudre' });
  j.des.push(r);
  dire(j, `  dé ${formule}${mod ? (mod > 0 ? ' +' : ' ') + mod : ''} → [${des.join(', ')}] = ${r.total}   (${motif})${ESSAI ? `   — ESSAI : DÉ NON JETÉ, valeur du milieu ; au vrai jet le total ira de ${des.length + mod} à ${des.length * faces + mod}` : ''}`);
  return r;
}
export const dire = (j, texte) => { j.lignes.push(texte); };
export const changer = (j, texte) => { j.changements.push(texte); };
export const ensuite = (j, texte) => { j.suite.push(texte); };

// Écrit la vérité, le journal des calculs, et affiche tout.
// Avant d'écrire : aucune troupe dans l'eau, aucune nef à terre (outils/sol.mjs). Le pion fautif glisse au plus près.
export function verifierSol(j) {
  try { for (const g of recalerSol(j.verite?.pions, chargerSol(RACINE), (t) => famille(j, t))) j.changements.push('sol — ' + direGlissement(g)); } catch { /* la vérification ne doit jamais empêcher un outil d'écrire */ }
}
export function conclure(j, commande, { ecrireVerite = true } = {}) {
  if (ecrireVerite) { verifierSol(j); ecrire('etat/verite.json', j.verite); }
  ajouter('mj/calculs.jsonl', { quand: new Date().toISOString(), tour: j.tour, commande, lignes: j.lignes, des: j.des, changements: j.changements, suite: j.suite, ...(Array.isArray(j.pionsPosesCollectivement) ? { pions_poses_collectivement: j.pionsPosesCollectivement } : {}) });
  const sortie = [...j.lignes];
  if (j.changements.length) sortie.push('', ESSAI ? 'CHANGERAIT (essai, rien d\'écrit) :' : 'ÉCRIT DANS LA VÉRITÉ :', ...j.changements.map((c) => '  · ' + c));
  if (j.suite.length) sortie.push('', 'À FAIRE ENSUITE :', ...j.suite.map((c) => '  → ' + c));
  if (ESSAI && j.des.length) sortie.push('', 'ESSAI : AUCUN DÉ N\'A ÉTÉ JETÉ (chaque dé est mis à sa valeur du milieu) et rien n\'est écrit. Ce résultat ne se joue pas et ne se reporte pas à la main : relance la même commande SANS --essai, c\'est elle qui jette le dé, écrit la vérité et laisse la ligne au journal.');
  console.log(sortie.join('\n'));
}
