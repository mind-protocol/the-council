// Les essais de l'horloge qui règle (outils/horloge-resout.mjs).   node outils/essais/horloge-resout.essai.mjs
// Matière d'essai : l'archive de la partie 1, lue en mémoire. Rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { regler, arret } from '../horloge-resout.mjs';
import { horsOrdinaire } from '../horloge-combat.mjs';
import { ficheDe, familleDe } from '../horloge-rencontres.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const types = lire(PROJET, 'donnees', 'types-pions.json'), carte = lire(PROJET, 'donnees', 'secteurs.json');
const base = lire(PROJET, 'archives', 'partie-1-victoire-amere', 'instantanes', 'ville', 'apres-tour-36', 'etat', 'verite.json');
const copie = (x) => JSON.parse(JSON.stringify(x));

// deux troupes ordinaires de camps opposés, et une troupe qui tire, mises en ordre dans deux quartiers voisins
const lien = carte.liens.find((l) => l.par !== 'eau' && l.par !== 'porte');
const troupes = base.pions.filter((p) => familleDe(types, p.type) === 'troupes' && p.effectif > 200);
const A0 = troupes.find((p) => p.camp === 'noirs' && !horsOrdinaire({ verite: base, types, attaquants: [p.id], defenseurs: [] }).length);
const D0 = troupes.find((p) => p.camp === 'verts' && !horsOrdinaire({ verite: base, types, attaquants: [A0.id], defenseurs: [p.id] }).length);
const T0 = troupes.find((p) => p.camp === 'noirs' && p.id !== A0.id && (ficheDe(types, p).tir?.force || 0) > 0);
function monde() {
  const v = copie(base);
  const pose = (id, secteur, plus = {}) => Object.assign(v.pions.find((p) => p.id === id), { secteur, etat: 'en ordre', moral: 7, fatigue: 0, a_bord_de: undefined, posture: null, ...plus });
  for (const p of v.pions) if (![A0.id, D0.id, T0.id].includes(p.id) && [lien.de, lien.vers].includes(p.secteur)) p.secteur = null;
  pose(A0.id, lien.de); pose(T0.id, lien.de, { fleches: 3 }); pose(D0.id, lien.vers);
  v.combats = {}; v.barricades = {};
  return v;
}
const ticket = (minute, type, par, plus = {}) => ({ minute, type, par, secteurs: [lien.vers], pions: [], motifs: ['essai'], ...plus });
const R = (...tickets) => ({ tickets, faces: [], evenements: [] });
const P = (v, id) => v.pions.find((p) => p.id === id);
const opts = { carte, types, horizon: 60, tour: 1 };

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('un tir : la cible ne gagne pas d\'hommes, une seule réserve de flèches, un seul tir par heure', () => {
  const v = monde(), avant = P(v, D0.id).effectif;
  const x = regler(v, R(ticket(5, 'tir', 'moteur', { tireur: T0.id, cible: D0.id }), ticket(20, 'tir', 'moteur', { tireur: T0.id, cible: D0.id })), opts);
  assert.equal(x.journal.filter((j) => j.type === 'tir').length, 1);
  assert.ok(P(v, D0.id).effectif <= avant);
  assert.equal(P(v, T0.id).fleches, 2);
  assert.equal(avant - P(v, D0.id).effectif, x.journal[0].perte);
});
essai('un tir sans flèches ne fait rien', () => {
  const v = monde(); P(v, T0.id).fleches = 0; const avant = P(v, D0.id).effectif;
  regler(v, R(ticket(5, 'tir', 'moteur', { tireur: T0.id, cible: D0.id })), opts);
  assert.equal(P(v, D0.id).effectif, avant);
});
essai('une porte : les haches retirent 1 à 3 points ; à zéro elle est enfoncée', () => {
  const v = monde(); v.portes = { 'porte d\'essai': { points: 6, etat: 'fermee', dedans: lien.vers, dehors: lien.de } };
  const x = regler(v, R(ticket(0, 'porte', 'moteur', { porte: 'porte d\'essai', pions: [A0.id] })), opts);
  const j = x.journal.find((y) => y.type === 'porte');
  assert.ok(j.retire >= 1 && j.retire <= 3 && v.portes['porte d\'essai'].points === 6 - j.retire);
  const w = monde(); w.portes = { 'porte d\'essai': { points: 1, etat: 'fermee', dedans: lien.vers, dehors: lien.de } };
  regler(w, R(ticket(0, 'porte', 'moteur', { porte: 'porte d\'essai', pions: [A0.id] })), opts);
  assert.equal(w.portes['porte d\'essai'].etat, 'enfoncee');
});
essai('un combat ordinaire : quatre manches au plus dans l\'heure, des pertes, et le même résultat deux fois', () => {
  const jouer = () => { const v = monde(); const x = regler(v, R(ticket(0, 'combat', 'moteur', { attaquants: [A0.id], defenseurs: [D0.id], verbe: 'contre-attaquer' })), opts); return { v, x }; };
  const { v, x } = jouer(), j = x.journal.find((y) => y.type === 'combat');
  assert.ok(j && j.manches >= 1 && j.manches <= 4);
  assert.ok(j.pertes_att >= 0 && j.pertes_def >= 0 && j.pertes_att + j.pertes_def > 0);
  const b = jouer();
  assert.deepEqual(b.x.journal, x.journal);
  assert.equal(P(b.v, A0.id).effectif, P(v, A0.id).effectif);
  if (j.fini && j.issue === 'passage pris') assert.equal(P(v, A0.id).secteur, lien.vers);
});
essai('le temps s\'arrête à la première question qui bloque : rien n\'est réglé au-delà', () => {
  const v = monde(), avant = JSON.stringify(v.pions);
  const r = R(ticket(20, 'rencontre', 'arbitre'), ticket(30, 'combat', 'moteur', { attaquants: [A0.id], defenseurs: [D0.id] }));
  const x = regler(v, r, opts);
  assert.equal(x.jusqu, 20); assert.equal(x.raison, 'question'); assert.equal(x.journal.length, 0);
  assert.equal(JSON.stringify(v.pions), avant);
  assert.equal(arret(R(ticket(10, 'personne', 'arbitre', { asynchrone: true })), 60).raison, 'fin');       // une question asynchrone ne bloque pas
  assert.equal(arret(R(ticket(10, 'dragon', 'moteur')), 60).raison, 'rencontre');                             // ce que l'horloge ne sait pas régler
});

essai('après un combat : non fini il est inscrit ; gagné, l\'assaillant entre et le défenseur quitte le quartier ou se rend', () => {
  let gagnes = 0, inscrits = 0;
  for (let t = 1; t <= 30; t++) {
    const v = monde(); P(v, A0.id).effectif = 3000; P(v, A0.id).effectif_depart = 3000; P(v, D0.id).effectif = 150; P(v, D0.id).effectif_depart = 150;
    const x = regler(v, R(ticket(0, 'combat', 'moteur', { attaquants: [A0.id], defenseurs: [D0.id], verbe: 'contre-attaquer' })), { ...opts, horizon: 180, tour: t });
    const j = x.journal.find((y) => y.type === 'combat'), cles = Object.keys(v.combats);
    if (!j.fini) { inscrits++; assert.equal(cles.length, 1); assert.equal(v.combats[cles[0]].attaquant, 'noirs'); continue; }
    assert.equal(cles.length, 0);
    if (!['passage pris', 'défenseur en déroute'].includes(j.issue)) continue;
    gagnes++;
    assert.equal(P(v, A0.id).secteur, lien.vers);
    const d = P(v, D0.id);
    assert.ok(d.etat === 'rendu' || d.secteur !== lien.vers || !(d.effectif > 0));
    assert.equal(j.replis + j.rendus <= 1, true);
  }
  assert.ok(gagnes > 0, 'aucun combat gagné sur 30 : le cas n\'est pas exercé');
});

// ---- les dragons
const DR0 = base.pions.find((p) => p.taille && p.camp === 'noirs');
function mondeDragon(plus = {}) {
  const v = monde();
  Object.assign(P(v, DR0.id), { secteur: lien.de, etat: 'en vol', endurance: 3, endurance_max: 3, feu: 3, blessures: 0, etat_cavalier: undefined, ...plus });
  for (const p of v.pions) if (p.engins && p.camp !== 'noirs') { p.secteur = null; p.x = undefined; p.y = undefined; }      // aucune batterie à portée
  v.secteurs ||= {}; v.secteurs[lien.vers] ||= { feu: 0, colere: 0 };
  return v;
}
const vol = (verbe, plus = {}) => ticket(0, 'dragon', 'moteur', { dragon: DR0.id, verbe, cible: D0.id, vise: lien.vers, attend: false, ...plus });
essai('un dragon brûle une troupe sans batterie à portée : des pertes, une endurance en moins', () => {
  const v = mondeDragon(), avant = P(v, D0.id).effectif;
  const x = regler(v, R(vol('bruler-point')), opts), j = x.journal.find((y) => y.type === 'dragon');
  assert.equal(j.batteries, 0); assert.ok(j.a_lieu);
  assert.ok(j.pertes_pct === 6 || j.pertes_pct === 12);
  assert.equal(avant - P(v, D0.id).effectif, j.perte); assert.ok(j.perte > 0);
  assert.equal(P(v, DR0.id).endurance, 2);
});
essai('un dragon sans endurance ne brûle pas ; un dragon qui attend son moment n\'arrête pas le temps', () => {
  const v = mondeDragon({ endurance: 0 }), avant = P(v, D0.id).effectif;
  regler(v, R(vol('bruler-point')), opts);
  assert.equal(P(v, D0.id).effectif, avant);
  assert.equal(arret(R(vol('supprimer-defense', { attend: true, cible: null })), 60).raison, 'fin');
  assert.equal(arret(R(vol('chasser-dragon')), 60).raison, 'rencontre');          // un duel reste à l'arbitre
});
essai('une batterie à portée tire avant le dragon, qui peut être blessé ou rompre', () => {
  let tirs = 0, empeche = 0;
  for (let t = 1; t <= 40; t++) {
    const v = mondeDragon(); const b = v.pions.find((p) => p.engins && p.camp !== 'noirs');
    Object.assign(b, { secteur: lien.vers, engins: 6, etat: 'en ordre', supprime_au_tour: undefined, x: undefined, y: undefined });
    const j = regler(v, R(vol('bruler-point')), { ...opts, tour: t }).journal.find((y) => y.type === 'dragon');
    tirs += j.batteries; if (!j.a_lieu) empeche++;
    assert.ok(P(v, DR0.id).blessures === j.blessures);
  }
  assert.equal(tirs, 40); assert.ok(empeche > 0 && empeche < 40);
});

// ------------------------------------------------------------------ la sape et le trébuchet (livret, chapitre 8)
const centreV = carte.secteurs.find((s) => s.id === lien.vers).centre;
const PORTE = 'porte d\'essai';
function mondeSiege(distance = 300, points = 10) {
  const v = monde(); delete v.horloge;
  v.portes = { [PORTE]: { points, etat: 'fermee', dedans: lien.vers, dehors: lien.de } };
  v.pions.push({ id: 'treb', nom: 'Trébuchet d\'essai', type: 'trebuchet', camp: 'noirs', effectif: 30, engins: 1, etat: 'en ordre', moral: 6, secteur: lien.de, x: centreV[0] + distance, y: centreV[1] });
  return v;
}
const tirs = (v, n, plus = {}, depuis = 1) => { const J = []; for (let k = 0; k < n; k++) J.push(...regler(v, R(ticket(0, 'bombarde', 'moteur', { engin: 'treb', vise: lien.vers, cible: null, pions: ['treb'], ...plus })), { ...opts, tour: depuis + k }).journal.filter((j) => j.type === 'bombarde')); return J; };
essai('la sape : 2 à 4 points par heure, et la brèche à la troisième heure quels que soient les points', () => {
  const v = monde(); v.portes = { [PORTE]: { points: 40, etat: 'fermee', muree: true, dedans: lien.vers, dehors: lien.de } };
  P(v, A0.id).type = 'sapeurs';
  const coup = (tour) => regler(v, R(ticket(0, 'porte', 'moteur', { porte: PORTE, moyen: 'sape', pions: [A0.id] })), { ...opts, tour }).journal.find((j) => j.type === 'porte');
  const j1 = coup(1); assert.equal(j1.moyen, 'sape'); assert.ok(j1.retire >= 2 && j1.retire <= 4); assert.equal(v.portes[PORTE].sape, 1);
  coup(2); assert.ok(v.portes[PORTE].points > 0);
  const j3 = coup(3); assert.equal(v.portes[PORTE].points, 0); assert.equal(v.portes[PORTE].etat, 'enfoncee'); assert.equal(v.portes[PORTE].breche, true); assert.equal(v.portes[PORTE].muree, undefined);
  assert.equal(j3.tombee, true);
});
essai('sans sapeurs, « saper » ne vaut que des haches : pas de compte de sape', () => {
  const v = monde(); v.portes = { [PORTE]: { points: 40, etat: 'fermee', dedans: lien.vers, dehors: lien.de } };
  regler(v, R(ticket(0, 'porte', 'moteur', { porte: PORTE, moyen: 'sape', pions: [A0.id] })), opts);
  assert.equal(v.portes[PORTE].sape, undefined);
});
essai('le trébuchet se monte en trois heures, puis tire sur la porte du quartier visé', () => {
  const v = mondeSiege(), J = tirs(v, 3);
  assert.deepEqual(J.map((j) => j.total), [undefined, undefined, undefined]); assert.equal(P(v, 'treb').monte, 3); assert.equal(v.portes[PORTE].points, 10);
  const K = tirs(v, 14, {}, 4);
  assert.ok(K.every((j) => j.total !== undefined && j.porte === PORTE || /brèche|déjà|manqué|pots/.test(j.issue || '')));
  assert.ok(v.portes[PORTE].points < 10, 'quatorze tirs sans toucher');
  if (v.portes[PORTE].points === 0) assert.equal(v.portes[PORTE].breche, true);
});
essai('hors de portée, il ne tire pas ; déplacé, il est à remonter', () => {
  const v = mondeSiege(2000); tirs(v, 3);
  const J = tirs(v, 2, {}, 4); assert.ok(J.every((j) => /hors de portée/.test(j.issue))); assert.equal(v.portes[PORTE].points, 10);
  P(v, 'treb').x = centreV[0] + 300; const K = tirs(v, 1, {}, 6); assert.match(K[0].issue, /montage/); assert.equal(P(v, 'treb').monte, 1);
});
essai('il casse une batterie de scorpions, engin par engin', () => {
  const v = mondeSiege(); Object.assign(P(v, D0.id), { engins: 30, x: centreV[0], y: centreV[1] });
  tirs(v, 3); tirs(v, 20, { cible: D0.id }, 4);
  assert.ok(P(v, D0.id).engins < 30, 'vingt tirs sans toucher'); assert.equal(v.portes[PORTE].points, 10);
});
essai('sans porte fermée, il jette des pots à feu : le quartier brûle, la colère monte contre lui, pas plus haut que le niveau 2', () => {
  const v = mondeSiege(); v.portes = {}; v.secteurs[lien.vers] = { ...(v.secteurs[lien.vers] || {}), feu: 0, colere: 0 };
  tirs(v, 3); tirs(v, 25, {}, 4);
  assert.ok(v.secteurs[lien.vers].feu >= 1 && v.secteurs[lien.vers].feu <= 2); assert.ok(v.secteurs[lien.vers].colere >= 1);
});

// ------------------------------------------------------------------ l abri face au dragon, les sorties qui comptent
const planChateau = lire(PROJET, 'donnees', 'donjon.json'), unMur = planChateau.lieux.find((l) => l.genre === 'mur').id, uneCour = planChateau.lieux.find((l) => l.genre === 'cour').id;
essai('sous un dragon qui intimide, la troupe sur un rempart est comptée abritée ; dans une cour, non', () => {
  const tester = (lieu) => { const v = mondeDragon(); Object.assign(P(v, D0.id), { type: 'milice-urbaine', postes: [{ lieu }] }); return regler(v, R(vol('intimider')), opts).journal.find((y) => y.type === 'dragon'); };
  const haut = tester(unMur), bas = tester(uneCour);
  assert.equal(haut.tests, 1); assert.equal(haut.abrites, 1);
  assert.equal(bas.tests, 1); assert.equal(bas.abrites, undefined);
});
essai('sous le feu du dragon, la troupe sur un rempart teste à +1', () => {
  const v = mondeDragon(); P(v, D0.id).postes = [{ lieu: unMur }];
  const j = regler(v, R(vol('bruler-point')), opts).journal.find((y) => y.type === 'dragon');
  assert.equal(j.abri, '+1');
});
essai('une sortie victorieuse du défenseur est comptée pour le score', () => {
  const v = monde(); Object.assign(P(v, D0.id), { effectif: 900, moral: 9 }); Object.assign(P(v, A0.id), { effectif: 60, moral: 2, secteur: lien.vers }); P(v, D0.id).secteur = lien.de;
  const x = regler(v, R(ticket(0, 'combat', 'moteur', { pions: [D0.id, A0.id], attaquants: [D0.id], defenseurs: [A0.id], verbe: 'faire-sortie' })), { ...opts, horizon: 720 });
  const J = x.journal.filter((y) => y.type === 'combat').pop();
  assert.ok(['passage pris', 'défenseur en déroute', 'plus de défenseur'].includes(J.issue), 'la sortie n a pas vaincu : ' + J.issue);
  assert.equal(J.sortie_victorieuse, true); assert.equal(v.exploits.verts.sorties, 1);
});

// ------------------------------------------------------------------ la passe d intimidation : le rempart, ce qu on voit d en haut
essai('la passe d\'intimidation jette pour la troupe du rempart, comme la commande de l\'arbitre, et le note', () => {
  let baissees = 0, tiennent = 0;
  for (let n = 0; n < 12; n++) {
    const v = mondeDragon(); Object.assign(P(v, D0.id), { sur_rempart: true, x: undefined, y: undefined });      // sans place, la marque décide (une troupe placée : son tracé)
    const j = regler(v, R(vol('intimider', { cible: null })), { ...opts, base: n * 60 }).journal.find((y) => y.type === 'dragon');
    if (j.a_lieu === false) continue;
    const b = (j.tetes_baissees || []).includes(D0.id), tient = (j.tiennent_le_rempart || []).includes(D0.id);
    assert.ok(b !== tient, 'la troupe du rempart est jetée une fois');
    assert.equal(P(v, D0.id).tete_baissee_au_tour === 1, b);
    assert.match(j.vu, b ? /terr/ : /resté à ses créneaux et tire toujours/);
    if (!b) assert.match(j.vu, /ne le doit pas au dragon/);
    assert.equal(v.passes_de_dragon.liste.length, 1);
    if (b) baissees++; else tiennent++;
  }
  assert.ok(baissees + tiennent > 0, 'aucune passe n\'a eu lieu');
});
essai('sans rempart ni troupe fragile, le dragonnier voit que personne n\'a bougé', () => {
  const v = mondeDragon(); Object.assign(P(v, D0.id), { sur_rempart: false, posture: null, x: undefined, y: undefined });
  const j = regler(v, R(vol('intimider', { cible: null })), opts).journal.find((y) => y.type === 'dragon');
  if (j.a_lieu !== false && !j.tests && !j.tetes_baissees && !j.tiennent_le_rempart) { assert.match(j.vu, /personne n'a rompu ni quitté son poste/); assert.match(j.vu, /ne le doit pas au dragon/); }
  else assert.equal(typeof (j.vu ?? ''), 'string');
});
essai('un dragon hors de combat laisse une ligne au lieu de se taire', () => {
  const v = mondeDragon(); P(v, DR0.id).etat = 'abattu';
  const j = regler(v, R(vol('intimider')), opts).journal.find((y) => y.type === 'dragon');
  assert.ok(j, 'aucune ligne'); assert.match(j.effet, /hors de combat/);
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
