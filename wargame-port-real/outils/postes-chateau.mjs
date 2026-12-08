#!/usr/bin/env node
// Le tableau des postes du château, tenu par machine : qui est où, combien, et les mouvements d'un lieu à l'autre.
// Travaille sur les `postes` des pions de etat/verite.json (les mêmes que `node outils/chateau.mjs poster`), avec le
// plan de la partie et ses liaisons (outils/chemin-chateau.mjs). Outil de l'ARBITRE.
//
//   compte
//        LECTURE SEULE, sans rien nommer : par camp, combien de pions de l'enceinte close sont sans poste, avec poste,
//        combien de lieux distincts ils tiennent, et combien de points de la carte en portent deux ou plus.
//   tableau [--camp noirs|verts]
//        les postes lieu par lieu, les lieux disputés, les totaux par camp, les écarts de compte, l'état des portes.
//   deplacer <pion> <de> <vers> <N|tout> [--minutes 60] [--retard M] [--note "en bas"] [--note-arrivee "en haut"]
//            [--a-travers] [--essai] [options d'itinéraire]
//        fait marcher N hommes du pion pendant --minutes (défaut : une passe d'une heure), moins --retard (une grille
//        à forcer, un pont à abaisser). Ceux que le goulot a laissé passer sont postés à <vers> ; les autres attendent
//        en file au lieu d'avant le goulot (poste noté « en file vers … »). Une file relancée ne repaie pas la marche.
//        La troupe ne connaît que ce que connaît SON CAMP (--camp pour en changer, --connus pour ce que sait son
//        guide) et ne traverse pas un lieu tenu par un autre camp (--a-travers pour le permettre). Refuse si une porte
//        fermée coupe le chemin, et avertit si l'arrivée est tenue par l'ennemi. --note choisit le poste de départ
//        quand le pion en a plusieurs au même lieu. --essai : montre sans rien écrire.
//        Options d'itinéraire : --camp, --connus, --fermees, --ouvertes, --eviter, --escalade, --sans-lumiere.
//   pertes <pion> <lieu> <N> [--note "en bas"]      retire N hommes du poste et de l'effectif du pion
//   noter <pion> <lieu> <note|rien> [--note ancienne]   pose ou change la note d'un poste (« en haut », « aux créneaux »)
//   creer <pion> <camp> <lieu> <N> [nom…]           un pion nouveau, ou N hommes de plus pour un pion existant
//                                                    (renforts, prisonniers, fuyards ralliés)
//   passe <fichier d'ordres | -> [--minutes 60] [--essai]
//        joue une passe entière d'après une liste d'ordres (une commande par ligne). Les « deplacer » qui se suivent
//        se jouent ensemble et SE PARTAGENT les goulots ; « --depart M » fait partir une troupe à la minute M.
//        Dans une passe seulement : « --par <lieu,lieu> » impose le chemin ; « --a-travers <lieu,lieu> » ne permet de
//        traverser QUE ces lieux tenus par l'ennemi (sans liste : tous) ; « relancer <pion> » fait repartir tous ses
//        hommes « en file » ou « en route » ; au pied d'un goulot, le premier arrivé passe le premier.
//   annuler                                          revient à l'état d'avant la dernière écriture (une seule fois)
//
// Ce que l'outil NE fait PAS : résoudre les combats. Deux « deplacer » lancés à la main l'un après l'autre ne se
// partagent pas un goulot : pour cela, les mettre dans une même « passe ».
// Variables : PLAN_CHATEAU (un autre plan), VERITE_CHATEAU (un autre fichier de pions, pour un essai à blanc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chemin } from './chemin-chateau.mjs';
import { enceintesCloses, compterPostes } from './lieux-chateau.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (rel) => (path.isAbsolute(rel) ? rel : path.join(RACINE, ...rel.split('/')));
const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
const fin = (m) => { console.error(m); process.exit(1); };
const FICHIER_PLAN = process.env.PLAN_CHATEAU || lire('echelles/ville.json').fichiers?.chateau || 'donnees/donjon.json';
const FICHIER_VERITE = process.env.VERITE_CHATEAU || 'etat/verite.json', SECOURS = abs(FICHIER_VERITE) + '.avant-postes';
const plan = lire(FICHIER_PLAN), verite = lire(FICHIER_VERITE), lieux = new Map(plan.lieux.map((l) => [l.id, l]));
const norme = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(le |la |les |l['’])/, '').trim();
const trouver = (nom) => { if (lieux.has(nom)) return lieux.get(nom); const t = plan.lieux.filter((l) => norme(l.nom) === norme(nom)); if (t.length > 1) fin(`« ${nom} » désigne ${t.length} lieux : ${t.map((l) => l.id).join(', ')}. Donner l'identifiant.`); return t[0] || fin(`Lieu inconnu : ${nom}`); };
const pionDe = (id) => (verite.pions || []).find((p) => p.id === id) || fin(`Pion inconnu dans ${FICHIER_VERITE} : ${id}`);
const campDe = (p) => p.camp || '?', nomDe = (p) => p.nom || p.titre || p.id;
const postes = (p) => (Array.isArray(p.postes) ? p.postes : []);
const totaux = () => { const t = {}; for (const p of verite.pions || []) for (const q of postes(p)) t[campDe(p)] = (t[campDe(p)] || 0) + (q.effectif || 0); return t; };
const tenuPar = (id, saufCamp) => (verite.pions || []).filter((p) => campDe(p) !== saufCamp && postes(p).some((q) => q.lieu === id && (q.effectif || 0) > 0));
const moy = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
// le point d'un lieu sur la carte de la ville (comme outils/chateau.mjs), pour y poser le pion
const pointLieu = (l) => { const f = l.forme || {}, q = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? f.cercle.slice(0, 2) : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return q && plan.monde ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * q[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * q[1])] : null; };
const poserPion = (p) => { const gros = postes(p).reduce((a, b) => (!a || (b.effectif || 0) > (a.effectif || 0) ? b : a), null), pt = gros && lieux.get(gros.lieu) && pointLieu(lieux.get(gros.lieu)); if (pt) [p.x, p.y] = pt; };
const ajouter = (p, lieu, n, note) => { if (n <= 0) return; p.postes ||= []; let q = p.postes.find((x) => x.lieu === lieu && (x.note || '') === (note || '')); if (!q) { q = { lieu, effectif: 0, ...(note ? { note } : {}) }; p.postes.push(q); } q.effectif = (q.effectif || 0) + n; };
// retire n hommes des postes donnés, dans l'ordre ; les postes vidés disparaissent
const prendre = (p, lots, n) => { let reste = n; for (const q of lots) { const pris = Math.min(reste, q.effectif || 0); q.effectif -= pris; reste -= pris; } p.postes = p.postes.filter((q) => (q.effectif || 0) > 0); };
const ecrire = () => { fs.copyFileSync(abs(FICHIER_VERITE), SECOURS); fs.writeFileSync(abs(FICHIER_VERITE), JSON.stringify(verite, null, 2) + '\n'); };
const dire = (p) => `Postes de ${p.id} : ${postes(p).map((q) => `${q.lieu} ${q.effectif}${q.note ? ' (' + q.note + ')' : ''}`).join(' ; ') || 'aucun'}`;

const args = process.argv.slice(2), cmd = args.shift();
const opt = (nom) => { const i = args.indexOf('--' + nom); return i < 0 ? null : args.splice(i, 2)[1]; }, drapeau = (nom) => { const i = args.indexOf('--' + nom); if (i < 0) return false; args.splice(i, 1); return true; };
const liste = (nom) => (opt(nom) || '').split(',').map((t) => t.trim()).filter(Boolean);
// les postes d'un pion en un lieu, restreints à une note si on en donne une
const lotsDe = (p, L, note) => postes(p).filter((q) => q.lieu === L.id && (note == null || norme(q.note) === norme(note)));

if (cmd === 'compte') {
  // des nombres seulement, par camp : ni pion, ni lieu, ni effectif nommé ; n'écrit rien
  const types = (() => { try { return lire('donnees/types-pions.json'); } catch { return null; } })(), enceintes = enceintesCloses(RACINE);
  const c = compterPostes(verite, enceintes, types), camps = Object.keys(c).sort();
  console.log(`Pions dans l'enceinte close (${enceintes.length} secteur(s)) qui doivent tenir un lieu du plan :`);
  for (const k of camps) console.log(`  ${k} : ${c[k].sans} sans poste, ${c[k].avec} avec (${c[k].lieux} lieu(x) distinct(s) tenu(s)) ; ${c[k].points_partages} point(s) de la carte où se tiennent deux de ses pions ou plus`);
  if (!camps.length) console.log('  aucun');
} else if (cmd === 'tableau') {
  const camp = opt('camp'), parLieu = new Map();
  for (const p of verite.pions || []) { if (camp && campDe(p) !== camp) continue; for (const q of postes(p)) { if (!parLieu.has(q.lieu)) parLieu.set(q.lieu, []); parLieu.get(q.lieu).push({ p, q }); } }
  if (!parLieu.size) fin('Aucun pion n\'a de poste dans le château.');
  const ordre = plan.lieux.map((l) => l.id);
  for (const id of [...parLieu.keys()].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b))) {
    const l = lieux.get(id), gens = parLieu.get(id), camps = [...new Set(gens.map((g) => campDe(g.p)))];
    console.log(`${(l ? l.nom : id + ' (LIEU INCONNU DU PLAN)')}  [${id}]${l?.front ? ` front ${l.front}` : ''}${l?.niveau === 'sous' ? ' — sous terre' : ''}${l?.abri ? ' — ' + l.abri : ''}${camps.length > 1 ? '   *** DISPUTÉ ***' : ''}`);
    for (const { p, q } of gens) console.log(`    ${campDe(p).padEnd(6)} ${String(q.effectif ?? '?').padStart(5)}  ${nomDe(p)} (${p.id})${q.engage ? ' — ' + q.engage : ''}${q.note ? ' — ' + q.note : ''}`);
  }
  console.log('\nTotaux dans le château : ' + Object.entries(totaux()).filter(([c]) => !camp || c === camp).map(([c, n]) => `${c} ${n}`).join(' ; '));
  for (const p of verite.pions || []) { if (!postes(p).length || (camp && campDe(p) !== camp)) continue; const s = postes(p).reduce((a, q) => a + (q.effectif || 0), 0);
    if (Number.isFinite(p.effectif) && s !== p.effectif) console.log(`  écart : ${nomDe(p)} (${p.id}) compte ${p.effectif} hommes, ses postes en placent ${s}${s < p.effectif ? ` (${p.effectif - s} hors du château ou non postés)` : ' — TROP'}`); }
  if (!camp) console.log('\nPortes : ' + plan.lieux.filter((l) => l.genre === 'porte').map((l) => `${l.id} ${l.etat || 'ouverte (état non noté)'}${l.note_etat ? ' (' + l.note_etat + ')' : ''}`).join(' ; '));
} else if (cmd === 'deplacer') {
  const essai = drapeau('essai'), aTravers = drapeau('a-travers'), minutes = Number(opt('minutes')) || 60, retard = Number(opt('retard')) || 0, note = opt('note'), noteArrivee = opt('note-arrivee');
  const campDit = opt('camp'), o = { connus: liste('connus'), fermees: liste('fermees'), ouvertes: liste('ouvertes'), eviter: liste('eviter'), escalade: drapeau('escalade'), sansLumiere: drapeau('sans-lumiere') };
  const [idPion, de, vers, combien] = args;
  if (!idPion || !de || !vers || !combien) fin('usage : node outils/postes-chateau.mjs deplacer <pion> <de> <vers> <N|tout> [--minutes 60] [--retard M] [--note …] [--note-arrivee …] [--a-travers] [--essai] [options d\'itinéraire]');
  const p = pionDe(idPion), A = trouver(de), B = trouver(vers), camp = campDit || (campDe(p) === '?' ? 'arbitre' : campDe(p));
  // d'abord ceux qui attendaient déjà en file vers cette arrivée, puis les autres
  const ici = lotsDe(p, A, note).sort((x, y) => (y.note === `en file vers ${B.id}`) - (x.note === `en file vers ${B.id}`)), dispo = ici.reduce((a, q) => a + (q.effectif || 0), 0);
  if (!dispo) fin(`${nomDe(p)} n'a personne à « ${A.nom} »${note ? ` avec la note « ${note} »` : ''}. ${dire(p)}`);
  const n = combien === 'tout' ? dispo : Number(combien);
  if (!Number.isInteger(n) || n <= 0 || n > dispo) fin(`Effectif demandé invalide : ${combien} (${dispo} hommes à « ${A.nom} »).`);
  const temps = Math.max(0, minutes - retard);
  // on ne traverse pas l'ennemi : ses lieux sont évités, sauf le départ et l'arrivée
  const ennemis = aTravers ? [] : plan.lieux.map((l) => l.id).filter((id) => id !== A.id && id !== B.id && tenuPar(id, campDe(p)).length);
  const r = chemin(plan, A.id, B.id, { ...o, camp, eviter: [...o.eviter, ...ennemis], hommes: n, minutes: temps });
  if (r.erreur) fin(r.erreur + (ennemis.length ? `\n  (lieux tenus par l'ennemi, évités : ${ennemis.join(', ')} — --a-travers pour passer quand même, après combat)` : ''));
  if (r.coupe) fin(`Chemin coupé par : ${r.portes_fermees.join(', ')}. Rien n'a bougé. Ouvrir ou enfoncer la porte (node outils/chateau.mjs porte …), ou donner --ouvertes.`);
  // une file qui repart est déjà au pied du goulot : elle ne repaie pas la marche de la tête
  const enFile = ici.filter((q) => q.note === `en file vers ${B.id}`).reduce((a, q) => a + q.effectif, 0) >= n && r.goulot;
  const arrives = enFile ? Math.min(n, Math.floor((r.goulot.par_heure * temps) / 60)) : r.arrives, reste = n - arrives, etapes = r.etapes;
  const file = reste && r.goulot && (enFile || r.minutes_de_marche <= temps) ? etapes[Math.max(0, r.goulot.indice - 1)].id : A.id;
  console.log(`${nomDe(p)} (${camp}) : ${n} hommes, ${A.nom} → ${B.nom}, en ${temps} min${retard ? ` (${minutes} moins ${retard} de retard)` : ''}${enFile ? ' — file qui repart' : ''}`);
  console.log('  par : ' + etapes.map((e) => e.nom + (e.front ? ` [${e.front}]` : '') + (e.escalade ? ' [ESCALADE]' : '') + (e.secret ? ' [SECRET]' : '')).join(' → '));
  console.log(`  ${r.metres} m ; tête de colonne en ${r.minutes_de_marche} min ; ` + (r.goulot ? `goulot : ${r.goulot.nom}, ${r.goulot.par_heure} à l'heure` : 'pas de goulot') + ` ; tous passés en ${r.minutes_pour_tous} min`);
  console.log(`  → ${arrives} arrivés à « ${B.nom} »` + (reste ? ` ; ${reste} ${file === A.id ? 'restés à' : 'en file à'} « ${lieux.get(file).nom} »` : ''));
  const garde = tenuPar(B.id, campDe(p));
  if (garde.length) console.log(`  ATTENTION : « ${B.nom} » est tenu par ${garde.map((g) => `${nomDe(g)} (${campDe(g)}, ${postes(g).filter((q) => q.lieu === B.id).reduce((a, q) => a + q.effectif, 0)})`).join(', ')} : c'est un combat, à résoudre avant de compter ces hommes comme arrivés.`);
  if (A.genre !== 'dehors' && B.genre !== 'dehors' && etapes.length > 3 && etapes.slice(1, -1).some((e) => lieux.get(e.id).genre === 'dehors')) console.log('  ATTENTION : ce chemin sort du château et y rentre. Vérifier que c\'est bien ce que l\'ordre voulait.');
  if (essai) { console.log('  (essai : rien n\'est écrit)'); process.exit(0); }
  const avant = totaux();
  prendre(p, ici, n);
  ajouter(p, B.id, arrives, noteArrivee || '');
  if (reste) ajouter(p, file, reste, file === A.id && !r.goulot ? (note || '') : `en file vers ${B.id}`);
  poserPion(p);
  const apres = totaux();
  if (JSON.stringify(avant) !== JSON.stringify(apres)) fin(`ERREUR de compte (${JSON.stringify(avant)} → ${JSON.stringify(apres)}) : rien n'est écrit.`);
  ecrire();
  console.log(`  écrit (« annuler » pour revenir en arrière). ${dire(p)}`);
} else if (cmd === 'pertes') {
  const note = opt('note'), [idPion, ou, combien] = args, n = Number(combien);
  if (!idPion || !ou || !Number.isInteger(n) || n <= 0) fin('usage : node outils/postes-chateau.mjs pertes <pion> <lieu> <N> [--note …]');
  const p = pionDe(idPion), L = trouver(ou), ici = lotsDe(p, L, note), dispo = ici.reduce((a, q) => a + (q.effectif || 0), 0);
  if (n > dispo) fin(`${nomDe(p)} n'a que ${dispo} hommes à « ${L.nom} »${note ? ` avec la note « ${note} »` : ''}.`);
  if (note == null && ici.length > 1) console.log(`  note : ${p.id} a ${ici.length} postes à « ${L.nom} » (${ici.map((q) => q.note || 'sans note').join(', ')}) ; les pertes sont prises dans cet ordre. --note pour choisir.`);
  prendre(p, ici, n);
  if (Number.isFinite(p.effectif)) p.effectif = Math.max(0, p.effectif - n);
  poserPion(p); ecrire();
  console.log(`${nomDe(p)} : −${n} à « ${L.nom} » ; reste ${dispo - n} sur place${Number.isFinite(p.effectif) ? `, ${p.effectif} en tout` : ''}.`);
} else if (cmd === 'noter') {
  const a0 = opt('note'), ancienne = a0 === 'rien' ? '' : a0, [idPion, ou, ...mots] = args, neuve = mots.join(' ');
  if (!idPion || !ou || !neuve) fin('usage : node outils/postes-chateau.mjs noter <pion> <lieu> <note|rien> [--note ancienne]');
  const p = pionDe(idPion), L = trouver(ou), ici = lotsDe(p, L, ancienne);
  if (!ici.length) fin(`${nomDe(p)} n'a pas de poste à « ${L.nom} »${ancienne ? ` noté « ${ancienne} »` : ''}. ${dire(p)}`);
  const n = ici.reduce((a, q) => a + q.effectif, 0); prendre(p, ici, n); ajouter(p, L.id, n, neuve === 'rien' ? '' : neuve);
  ecrire(); console.log(dire(p));
} else if (cmd === 'creer') {
  const [idPion, camp, ou, combien, ...mots] = args, n = Number(combien);
  if (!idPion || !camp || !ou || !Number.isInteger(n) || n <= 0) fin('usage : node outils/postes-chateau.mjs creer <pion> <camp> <lieu> <N> [nom…]');
  const L = trouver(ou); verite.pions ||= [];
  let p = verite.pions.find((x) => x.id === idPion);
  if (p && campDe(p) !== camp) fin(`Le pion ${idPion} existe déjà, au camp ${campDe(p)}.`);
  if (!p) { p = { id: idPion, nom: mots.join(' ') || idPion, camp, effectif: 0, postes: [] }; verite.pions.push(p); }
  p.effectif = (Number(p.effectif) || 0) + n; ajouter(p, L.id, n, ''); poserPion(p); ecrire();
  console.log(`${nomDe(p)} (${camp}) : +${n} à « ${L.nom} », ${p.effectif} en tout. ${dire(p)}`);
} else if (cmd === 'annuler') {
  if (!fs.existsSync(SECOURS)) fin('Rien à annuler : aucune écriture de cet outil n\'a été gardée.');
  fs.copyFileSync(SECOURS, abs(FICHIER_VERITE)); fs.unlinkSync(SECOURS);
  console.log('Dernière écriture annulée. Relire : node outils/postes-chateau.mjs tableau');
} else if (cmd === 'passe') {
  // Une passe entière, lue dans un fichier d'ordres (ou « - » : l'entrée standard). Une ligne = une commande de cet
  // outil sans son nom : deplacer …, pertes …, noter …, creer …, et « porte <lieu> <etat> ». Le texte après # est ignoré.
  // Les lignes « deplacer » qui se suivent se jouent ENSEMBLE, minute par minute : les troupes qui passent le même
  // goulot s'en partagent le débit. Les autres lignes se jouent à leur place (pertes du dragon avant les mouvements,
  // pertes des combats après). Une seule erreur, et rien n'est écrit. « annuler » défait toute la passe.
  const essai = drapeau('essai'), minutes = Number(opt('minutes')) || 60, fichier = args[0];
  if (!fichier) fin('usage : node outils/postes-chateau.mjs passe <fichier d\'ordres | -> [--minutes 60] [--essai]');
  const texte = fichier === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(abs(fichier), 'utf8');
  const lignes = texte.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
  const mots = (l) => (l.match(/"[^"]*"|\S+/g) || []).map((m) => m.replace(/^"|"$/g, ''));
  const o1 = (a, nom) => { const k = a.indexOf('--' + nom); return k < 0 ? null : a.splice(k, 2)[1]; }, d1 = (a, nom) => { const k = a.indexOf('--' + nom); if (k < 0) return false; a.splice(k, 1); return true; };
  const l1 = (a, nom) => (o1(a, nom) || '').split(',').map((t) => t.trim()).filter(Boolean);
  const avant = totaux(), erreurs = [], ETATS = ['ouverte', 'fermee', 'barree', 'muree', 'feu', 'enfoncee', 'herse'];
  let groupe = [], planChange = false, attendu = { ...avant };
  const jouerGroupe = () => {
    if (!groupe.length) return;
    // qui tient quoi AVANT les mouvements : c'est cela qu'on évite, et non ce qui se libère en cours de passe
    const tenus = new Map(); for (const p of verite.pions || []) for (const q of postes(p)) if ((q.effectif || 0) > 0) { if (!tenus.has(q.lieu)) tenus.set(q.lieu, new Set()); tenus.get(q.lieu).add(campDe(p)); }
    const mv = [];
    for (const { a, ligne } of groupe) {
      let aTravers = false, traverses = []; { const k = a.indexOf('--a-travers'); if (k >= 0) { const v = a[k + 1]; if (v && !v.startsWith('--') && v.split(',').every((id) => lieux.has(id))) { traverses = v.split(','); a.splice(k, 2); } else { aTravers = true; a.splice(k, 1); } } }
      const par = l1(a, 'par'), depart = Number(o1(a, 'depart') ?? o1(a, 'retard')) || 0, note = o1(a, 'note'), noteArrivee = o1(a, 'note-arrivee'), campDit = o1(a, 'camp');
      const o = { connus: l1(a, 'connus'), fermees: l1(a, 'fermees'), ouvertes: l1(a, 'ouvertes'), eviter: l1(a, 'eviter'), escalade: d1(a, 'escalade'), sansLumiere: d1(a, 'sans-lumiere') };
      const [idPion, de, vers, combien] = a;
      if (!idPion || !de || !vers || !combien) { erreurs.push(ligne + '\n    → il faut : deplacer <pion> <de> <vers> <N|tout>'); continue; }
      const p = pionDe(idPion), A = trouver(de), B = trouver(vers), camp = campDit || (campDe(p) === '?' ? 'arbitre' : campDe(p));
      const ici = lotsDe(p, A, note).sort((x, y) => (y.note === 'en file vers ' + B.id) - (x.note === 'en file vers ' + B.id)), dispo = ici.reduce((t, q) => t + (q.effectif || 0), 0);
      const n = combien === 'tout' ? dispo : Number(combien);
      if (!dispo || !Number.isInteger(n) || n <= 0 || n > dispo) { erreurs.push(ligne + '\n    → ' + nomDe(p) + ' a ' + dispo + ' hommes à « ' + A.nom + ' »' + (note ? ' notés « ' + note + ' »' : '') + '. ' + dire(p)); continue; }
      const ennemis = aTravers ? [] : [...tenus].filter(([id, camps]) => id !== A.id && id !== B.id && !traverses.includes(id) && !par.includes(id) && [...camps].some((c) => c !== campDe(p))).map(([id]) => id);
      // --par : le chemin est imposé, tronçon par tronçon
      const points = [A.id, ...par.map((x) => trouver(x).id), B.id]; let r = null;
      for (let j = 0; j + 1 < points.length; j++) {
        // deux points qui se touchent : on prend la liaison directe, même si un détour est plus rapide
        const direct = par.length && (plan.liens || []).some((x) => (x.de === points[j] && x.vers === points[j + 1]) || (x.sens !== 'aller' && x.de === points[j + 1] && x.vers === points[j]));
        let t, ev = [...o.eviter, ...ennemis.filter((id) => id !== points[j] && id !== points[j + 1])];
        for (let tour = 0; tour < 8; tour++) { t = chemin(plan, points[j], points[j + 1], { ...o, camp, eviter: ev, hommes: n, minutes }); if (!direct || t.erreur || t.coupe || t.etapes.length <= 2) break; ev = [...ev, ...t.etapes.slice(1, -1).map((x) => x.id)]; }
        if (t.erreur || t.coupe) { r = t; break; }
        if (!r) r = t; else { r.etapes.push(...t.etapes.slice(1)); r.portes_fermees = [...(r.portes_fermees || []), ...(t.portes_fermees || [])]; if (t.goulot && (!r.goulot || t.goulot.par_heure < r.goulot.par_heure)) r.goulot = t.goulot; }
      }
      if (!r.erreur && !r.coupe) { const vus = new Set(); for (const x of r.etapes) { if (vus.has(x.id)) { r = { erreur: 'ce chemin imposé repasse deux fois par « ' + x.nom + ' » : le découper en deux ordres, ou revoir --par' }; break; } vus.add(x.id); } }
      if (r.erreur || r.coupe) { erreurs.push(ligne + '\n    → ' + (r.erreur || 'chemin coupé par : ' + r.portes_fermees.join(', ')) + (ennemis.length && r.erreur ? ' (lieux ennemis évités : ' + ennemis.join(', ') + ')' : '')); continue; }
      const enFile = ici.filter((q) => q.note === 'en file vers ' + B.id).reduce((t, q) => t + q.effectif, 0) >= n;
      prendre(p, ici, n);      // ces hommes sont en marche : une autre ligne ne peut plus les prendre
      const e = r.etapes, cum = [0]; for (let j = 1; j < e.length; j++) cum[j] = cum[j - 1] + e[j].min;
      // les brides du trajet, dans l'ordre ; T : la minute de marche où l'on arrive au pied de chacune
      const brides = e.map((x, j) => (x.debit != null ? { rang: j, cle: x.cle, debit: x.debit, nom: x.nom, T: j ? cum[j - 1] : 0 } : null)).filter(Boolean);
      const m = { p, A, B, n, r, e, cum, brides, depart, note, noteArrivee, total: cum[cum.length - 1], files: brides.map(() => []), passes: [], ligne, tenu: [...(tenus.get(B.id) || [])].filter((c) => c !== campDe(p)) };
      if (brides.length) m.files[0].push({ t: depart + (enFile ? 0 : brides[0].T), c: n }); else m.passes.push({ t: depart + m.total, c: n, T0: 0, quand: depart });
      mv.push(m);
    }
    // minute par minute : chaque bride laisse passer son débit, partagé entre ceux qui attendent devant
    const credit = new Map();
    for (let t = 1; t <= minutes; t++) {
      const devant = new Map();
      for (const m of mv) m.brides.forEach((b, k) => { const la = m.files[k].filter((x) => x.t <= t).reduce((s2, x) => s2 + x.c, 0); if (la) { if (!devant.has(b.cle)) devant.set(b.cle, { debit: b.debit, qui: [] }); const d = devant.get(b.cle); d.debit = Math.min(d.debit, b.debit); d.qui.push({ m, k, la }); } });
      for (const [cle, d] of devant) {
        const c = Math.min((credit.get(cle) || 0) + d.debit / 60, d.debit / 60 + 1), somme = d.qui.reduce((s2, q) => s2 + q.la, 0), lot = Math.min(Math.floor(c), somme);
        credit.set(cle, c - lot);
        // premier arrivé au pied du goulot, premier passé ; ceux qui y arrivent à la même minute se partagent le passage
        const parts = d.qui.map(() => 0), lots = d.qui.flatMap((q, j) => q.m.files[q.k].filter((x) => x.t <= t).map((x) => ({ j, t: x.t, c: x.c }))); let reste = lot;
        for (const tt of [...new Set(lots.map((x) => x.t))].sort((x, y) => x - y)) {
          if (!reste) break;
          const g = lots.filter((x) => x.t === tt), tot = g.reduce((s2, x) => s2 + x.c, 0);
          if (tot <= reste) { for (const x of g) parts[x.j] += x.c; reste -= tot; continue; }
          let donne = 0; const pg = g.map((x) => { const y = Math.floor((reste * x.c) / tot); donne += y; return y; });
          for (let i2 = 0; donne < reste; i2 = (i2 + 1) % g.length) if (pg[i2] < g[i2].c) { pg[i2]++; donne++; }
          g.forEach((x, i2) => { parts[x.j] += pg[i2]; }); reste = 0;
        }
        d.qui.forEach(({ m, k }, j) => {
          let x = parts[j]; if (!x) return;
          for (const f of m.files[k]) { if (f.t > t || !x) continue; const pris = Math.min(x, f.c); f.c -= pris; x -= pris; }
          m.files[k] = m.files[k].filter((f) => f.c > 0);
          const b = m.brides[k], suiv = m.brides[k + 1];
          if (suiv) m.files[k + 1].push({ t: t + (suiv.T - b.T), c: parts[j] }); else m.passes.push({ t: t + (m.total - b.T), c: parts[j], T0: b.T, quand: t });
        });
      }
    }
    for (const m of mv) {
      const { p, A, B, e } = m, ou = new Map(), poser = (id, c, note) => { if (c > 0) { ajouter(p, id, c, note); const cle = id + '|' + note; ou.set(cle, (ou.get(cle) || 0) + c); } };
      let arrives = 0;
      for (const x of m.passes) { if (x.t <= minutes) { arrives += x.c; continue; }
        const fait = x.T0 + (minutes - x.quand); let j = 0; while (j + 1 < e.length - 1 && m.cum[j + 1] <= fait) j++;      // encore en marche : là où la minute les trouve
        poser(e[j].id, x.c, 'en route vers ' + B.id); }
      poser(B.id, arrives, m.noteArrivee || '');
      // devant une bride : en file s'ils y sont déjà, en route s'ils marchent encore vers elle
      m.files.forEach((f, k) => { const rang = Math.max(0, m.brides[k].rang - 1), la = f.filter((x) => x.t <= minutes).reduce((s2, x) => s2 + x.c, 0), enRoute = f.filter((x) => x.t > minutes).reduce((s2, x) => s2 + x.c, 0); poser(e[rang].id, la, 'en file vers ' + B.id); poser(e[rang].id, enRoute, 'en route vers ' + B.id); });
      poserPion(p);
      const g = m.r.goulot;
      console.log(nomDe(p) + ' : ' + m.n + ' hommes, ' + A.nom + ' → ' + B.nom + (m.depart ? ' (départ à la minute ' + m.depart + ')' : ''));
      console.log('  par : ' + e.map((x) => x.nom + (x.front ? ' [' + x.front + ']' : '') + (x.escalade ? ' [ESCALADE]' : '') + (x.secret ? ' [SECRET]' : '')).join(' → '));
      const ta = m.passes.filter((x) => x.t <= minutes).map((x) => Math.ceil(x.t));
      console.log('  → ' + arrives + ' arrivés' + (ta.length ? ' (de la minute ' + Math.min(...ta) + ' à la minute ' + Math.max(...ta) + ')' : '') + [...ou].filter(([cle]) => cle !== B.id + '|' + (m.noteArrivee || '')).map(([cle, c]) => { const [id, note] = cle.split('|'); return ' ; ' + c + ' ' + (note || 'restés') + ' — à « ' + lieux.get(id).nom + ' »'; }).join('') + (g ? '   (goulot : ' + g.nom + ', ' + g.par_heure + ' à l\'heure)' : ''));
      const croises = e.slice(1, -1).filter((x) => [...(tenus.get(x.id) || [])].some((c) => c !== campDe(p))).map((x) => x.nom);
      if (croises.length) console.log('  ATTENTION : ce chemin traverse des lieux tenus par l’ennemi au début de la passe (' + croises.join(', ') + ') : combat à résoudre d’abord, ces hommes n’ont peut-être pas passé.');
      if (m.tenu.length) console.log('  ATTENTION : « ' + B.nom + ' » était tenu par ' + m.tenu.join(', ') + ' : combat à résoudre avant de compter ces hommes comme arrivés.');
    }
    groupe = [];
  };
  for (const ligne of lignes) {
    const [c, ...a] = mots(ligne);
    if (c === 'deplacer') { groupe.push({ a, ligne }); continue; }
    if (c === 'relancer') {      // relancer <pion> [options] : tous ses hommes « en file » ou « en route » repartent vers leur but
      const [idPion, ...opts] = a, p = pionDe(idPion), avantN = groupe.length;
      for (const q of postes(p)) { const but = /^en (?:file|route) vers (.+)$/.exec(q.note || ''); if (but && q.effectif > 0) groupe.push({ a: [idPion, q.lieu, but[1], String(q.effectif), '--note', q.note, ...opts], ligne: ligne + '   [' + q.effectif + ' à ' + q.lieu + ', ' + q.note + ']' }); }
      if (groupe.length === avantN) erreurs.push(ligne + ' → ' + nomDe(p) + ' n’a personne en file ni en route. ' + dire(p));
      continue;
    }
    jouerGroupe();
    if (c === 'pertes') { const note = o1(a, 'note'), [idPion, ou, combien] = a, n = Number(combien), p = pionDe(idPion), L = trouver(ou), ici = lotsDe(p, L, note), dispo = ici.reduce((t, q) => t + (q.effectif || 0), 0);
      if (!Number.isInteger(n) || n <= 0 || n > dispo) { erreurs.push(ligne + '\n    → ' + nomDe(p) + ' a ' + dispo + ' hommes à « ' + L.nom + ' ».'); continue; }
      prendre(p, ici, n); if (Number.isFinite(p.effectif)) p.effectif = Math.max(0, p.effectif - n); attendu[campDe(p)] -= n; poserPion(p);
      console.log(nomDe(p) + ' : −' + n + ' à « ' + L.nom + ' » ; reste ' + (dispo - n) + ' sur place.');
    } else if (c === 'noter') { const a0 = o1(a, 'note'), ancienne = a0 === 'rien' ? '' : a0, [idPion, ou, ...reste] = a, neuve = reste.join(' '), p = pionDe(idPion), L = trouver(ou), ici = lotsDe(p, L, ancienne);
      if (!ici.length || !neuve) { erreurs.push(ligne + '\n    → pas de poste à noter. ' + dire(p)); continue; }
      const n = ici.reduce((t, q) => t + q.effectif, 0); prendre(p, ici, n); ajouter(p, L.id, n, neuve === 'rien' ? '' : neuve); console.log(dire(p));
    } else if (c === 'creer') { const [idPion, camp, ou, combien, ...reste] = a, n = Number(combien), L = trouver(ou);
      let p = (verite.pions ||= []).find((x) => x.id === idPion);
      if (!camp || !Number.isInteger(n) || n <= 0 || (p && campDe(p) !== camp)) { erreurs.push(ligne + '\n    → il faut : creer <pion> <camp> <lieu> <N> [nom], et le camp d\'un pion existant ne change pas.'); continue; }
      if (!p) { p = { id: idPion, nom: reste.join(' ') || idPion, camp, effectif: 0, postes: [] }; verite.pions.push(p); }
      p.effectif = (Number(p.effectif) || 0) + n; ajouter(p, L.id, n, ''); attendu[camp] = (attendu[camp] || 0) + n; poserPion(p);
      console.log(nomDe(p) + ' (' + camp + ') : +' + n + ' à « ' + L.nom + ' ».');
    } else if (c === 'porte') { const [ou, etat] = a, L = trouver(ou);
      if (a.length !== 2 || L.genre !== 'porte' || (etat !== 'rien' && !ETATS.includes(etat))) { erreurs.push(ligne + '\n    → il faut : porte <une porte> <' + ETATS.join('|') + '|rien>'); continue; }
      if (etat === 'rien') delete L.etat; else L.etat = etat; planChange = true; console.log(L.nom + ' : ' + etat);
    } else erreurs.push(ligne + '\n    → commande inconnue dans une passe : ' + c);
  }
  jouerGroupe();
  const apres = totaux();
  for (const camp of new Set([...Object.keys(attendu), ...Object.keys(apres)])) if ((attendu[camp] || 0) !== (apres[camp] || 0)) erreurs.push('ERREUR de compte pour ' + camp + ' : ' + (attendu[camp] || 0) + ' attendus, ' + (apres[camp] || 0) + ' trouvés.');
  if (erreurs.length) { console.error('\nRIEN N\'EST ÉCRIT : ' + erreurs.length + ' ligne(s) à corriger :\n  ' + erreurs.join('\n  ')); process.exit(1); }
  console.log('\nTotaux : ' + Object.entries(apres).map(([c, n]) => c + ' ' + n + ((avant[c] || 0) !== n ? ' (' + (n - (avant[c] || 0) > 0 ? '+' : '') + (n - (avant[c] || 0)) + ')' : '')).join(' ; '));
  if (essai) console.log('(essai : rien n\'est écrit)');
  else { ecrire(); if (planChange) fs.writeFileSync(abs(FICHIER_PLAN), JSON.stringify(plan, null, 2) + '\n'); console.log('Écrit. « annuler » défait toute la passe' + (planChange ? ' (sauf l\'état des portes)' : '') + '. Relire : node outils/postes-chateau.mjs tableau'); }
} else fin('usage : node outils/postes-chateau.mjs compte | tableau | passe <fichier> | deplacer … | pertes … | noter … | creer … | annuler   (détail en tête du fichier)');
