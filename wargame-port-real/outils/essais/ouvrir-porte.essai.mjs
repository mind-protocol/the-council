// Les essais du verbe « ouvrir-porte » (outils/horloge.mjs, outils/horloge-suit.mjs).   node outils/essais/ouvrir-porte.essai.mjs
// Données fabriquées : rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer, OUVERTURE } from '../horloge.mjs';
import { tenir } from '../horloge-suit.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const types = JSON.parse(fs.readFileSync(path.join(PROJET, 'donnees', 'types-pions.json'), 'utf8'));
const carte = {
  secteurs: [{ id: 'a', nom: 'Dedans', centre: [0, 0] }, { id: 'b', nom: 'Dehors', centre: [500, 0] }, { id: 'c', nom: 'Loin', centre: [3000, 0] }],
  liens: [{ de: 'a', vers: 'b', par: 'porte', distance_m: 200, denivele_m: 0 }, { de: 'b', vers: 'c', par: 'route', distance_m: 2500, denivele_m: 0 }],
};
const monde = (plus = {}) => ({
  secteurs: { a: { tenu_par: 'verts' }, b: {}, c: {} },
  portes: { 'La porte de la Gadoue': { dedans: 'a', dehors: 'b', etat: 'fermee', points: 10, ...(plus.porte || {}) } },
  pions: [
    { id: 'garde', nom: 'Maçons', camp: 'verts', type: 'hommes-d-armes', effectif: 200, moral: 7, etat: 'en ordre', secteur: 'a', x: 0, y: 0 },
    { id: 'ost', nom: 'Chevaliers du roi', camp: 'verts', type: 'chevaliers', effectif: 600, moral: 8, etat: 'en ordre', secteur: 'b', x: 500, y: 0 },
    ...(plus.pions || []),
  ],
});
const ordre = (id, verbe, secteur, plus = {}) => ({ siege: 's', ...(plus.depart ? { depart: plus.depart } : {}), o: { unite: { id }, verbe: { id: verbe, libelle: verbe }, lieu: { secteur: { id: secteur } }, quand: 'immédiatement' } });
const jouer = (v, ordres, horizon = 60) => avancer({ verite: v, carte, types, ordres, horizon, moment: { jour: 1, heure: 3 }, tour: 2 });
const entre = (r, id = 'ost') => r.evenements.find((e) => e.pion === id && e.secteur === 'a' && /arrive|passe/.test(e.quoi));
const noir = (secteur, x, plus = {}) => ({ id: 'noir', nom: 'Piques noires', camp: 'noirs', type: 'hommes-d-armes', effectif: 400, moral: 7, etat: 'en ordre', secteur, x, y: 0, ...plus });

const essais = []; const essai = (nom, f) => essais.push([nom, f]);

essai('sans ouvrir-porte, la colonne amie s arrête devant la porte fermée : question à l arbitre', () => {
  const r = jouer(monde(), [ordre('garde', 'renforcer', 'a'), ordre('ost', 'se-porter', 'a')]);
  assert.ok(!entre(r)); assert.ok(r.tickets.some((t) => t.type === 'porte' && t.par === 'arbitre' && t.pions.includes('ost')));
  assert.equal(r.ouvertures.length, 0);
});
essai('ouvrir-porte : la porte s ouvre après le délai, la colonne entre sans question, la porte se referme derrière elle', () => {
  const r = jouer(monde(), [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a')]);
  assert.equal(r.tickets.filter((t) => t.type === 'porte').length, 0, JSON.stringify(r.tickets.map((t) => t.motifs)));
  const e = entre(r); assert.ok(e, 'la colonne est entrée');
  const O = r.ouvertures[0];
  assert.equal(O.porte, 'La porte de la Gadoue'); assert.equal(O.de, OUVERTURE.delai_min); assert.equal(O.par, 'garde'); assert.equal(O.camp, 'verts');
  assert.equal(O.passes.length, 1); assert.equal(O.passes[0].pion, 'ost');
  assert.equal(O.a, e.minute + Math.ceil(600 / OUVERTURE.debit_par_min), 'refermée quand le dernier ami est passé');
  assert.ok(!r.tickets.some((t) => t.type === 'bizarre'), 'le verbe est connu de l horloge');
});
essai('la colonne arrivée avant l ouverture attend au pied du mur', () => {
  const r = jouer(monde(), [ordre('garde', 'ouvrir-porte', 'a', { depart: 40 }), ordre('ost', 'se-porter', 'a')]);
  assert.ok(r.evenements.some((e) => e.pion === 'ost' && /attend devant/.test(e.quoi)));
  assert.equal(entre(r).minute, 40 + OUVERTURE.delai_min);
});
essai('le débit : deux colonnes ne passent pas en même temps', () => {
  const v = monde({ pions: [{ id: 'ost2', nom: 'Seconde lance', camp: 'verts', type: 'chevaliers', effectif: 500, moral: 8, etat: 'en ordre', secteur: 'b', x: 500, y: 0 }] });
  const r = jouer(v, [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a'), ordre('ost2', 'se-porter', 'a')]);
  const a = entre(r, 'ost').minute, b = entre(r, 'ost2').minute;
  assert.equal(Math.abs(a - b), a < b ? Math.ceil(600 / OUVERTURE.debit_par_min) : Math.ceil(500 / OUVERTURE.debit_par_min));
  assert.equal(r.ouvertures[0].passes.length, 2);
});
essai('jamais si l ennemi est en vue : dans un quartier de la porte, ou à 300 m — la porte reste fermée, question à l arbitre', () => {
  for (const ennemi of [noir('b', 900), noir('c', 250)]) {
    const r = jouer(monde({ pions: [ennemi] }), [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a')]);
    assert.equal(r.ouvertures.length, 0);
    const q = r.tickets.find((t) => t.type === 'porte' && t.moyen === 'ouverture');
    assert.ok(q && q.par === 'arbitre' && q.en_vue.includes('noir') && q.pions.includes('garde'));
  }
  const loin = jouer(monde({ pions: [noir('c', 3000)] }), [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a')]);
  assert.equal(loin.ouvertures.length, 1, 'un ennemi loin n empêche rien');
});
essai('un ennemi qui arrive en vue de la porte ouverte, puis s y présente : deux questions à l arbitre, il n entre pas de lui-même', () => {
  // l'ennemi vient par une autre route (d), après le passage de l'ost ; une seconde colonne amie, plus lente, tient la porte ouverte
  const ct = { secteurs: [...carte.secteurs, { id: 'd', nom: 'Autre route', centre: [500, 4600] }], liens: [...carte.liens, { de: 'b', vers: 'd', par: 'route', distance_m: 4600, denivele_m: 0 }] };
  const v = monde({ pions: [noir('d', 500, { type: 'chevaliers', y: 4600 }), { id: 'ost2', nom: 'Gens de pied du roi', camp: 'verts', type: 'chevaliers', effectif: 500, moral: 8, etat: 'en ordre', secteur: 'c', x: 9000, y: 0 }] });
  ct.liens[1] = { ...ct.liens[1], distance_m: 7000 };      // la seconde colonne vient de loin
  const r = avancer({ verite: v, carte: ct, types, ordres: [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a'), ordre('ost2', 'se-porter', 'a'), ordre('noir', 'se-porter', 'a')], horizon: 240, moment: { jour: 1, heure: 3 }, tour: 2 });
  const q = r.tickets.filter((t) => t.type === 'porte' && t.moyen === 'ouverture');
  assert.ok(q.some((t) => (t.en_vue || []).includes('noir') && t.pions.includes('garde')), 'en vue : la question à qui tient la porte — ' + JSON.stringify(r.tickets.map((t) => t.motifs[0])));
  assert.ok(q.some((t) => t.pions.includes('noir') && /OUVERTE/.test(t.motifs[0])), 'devant la porte ouverte : entre-t-il ?');
  assert.ok(!entre(r, 'noir'), 'l ennemi n entre pas de lui-même');
  assert.ok(entre(r, 'ost'), 'l ost, lui, est entré');
});
essai('une porte murée ne s ouvre pas ; hors du quartier de la porte, refus', () => {
  const r = jouer(monde({ porte: { muree: true } }), [ordre('garde', 'ouvrir-porte', 'a')]);
  assert.equal(r.ouvertures.length, 0); assert.ok(r.refus.some((x) => x.pion === 'garde' && /murée/.test(x.raison)));
  const v = monde(); v.pions[0].secteur = 'c';
  const r2 = jouer(v, [ordre('garde', 'ouvrir-porte', 'c')]);
  assert.ok(r2.refus.some((x) => x.pion === 'garde' && /aucune porte/.test(x.raison)));
});
essai('le suivi date l état de la porte : ouverte tant que tous ne sont pas passés, refermée ensuite', () => {
  const v = monde(), ordres = [ordre('garde', 'ouvrir-porte', 'a'), ordre('ost', 'se-porter', 'a')];
  const r = jouer(v, ordres);
  const P = v.portes['La porte de la Gadoue'];
  const b1 = tenir(v, r, { ordres, carte, types, jusqu: 10, base: 0, tour: 2, chateau: null });
  assert.equal(P.etat, 'ouverte'); assert.equal(P.ouverte.par, 'garde'); assert.equal(P.ouverte.minute, OUVERTURE.delai_min); assert.equal(b1.portes[0].etat, 'ouverte');
  const b2 = tenir(v, r, { ordres, carte, types, jusqu: 60, base: 0, tour: 2, chateau: null });
  assert.equal(P.etat, 'fermee'); assert.equal(P.ouverte, undefined); assert.equal(P.derniere_ouverture.passes, 1); assert.equal(b2.portes[0].etat, 'fermee');
  assert.equal(P.points, 10, 'la porte n a rien perdu');
});
essai('une porte restée ouverte aux siens à la fin d un morceau se referme au morceau suivant si plus personne ne vient', () => {
  const v = monde({ porte: { etat: 'ouverte', ouverte: { par: 'garde', camp: 'verts', tour: 2, minute: 55 } } });
  v.pions.find((p) => p.id === 'ost').secteur = 'a';      // elle est déjà entrée
  const r = jouer(v, []);
  assert.equal(r.ouvertures[0].suite, true); assert.equal(r.ouvertures[0].a, OUVERTURE.attente_min);
  tenir(v, r, { ordres: [], carte, types, jusqu: 60, base: 0, tour: 3, chateau: null });
  assert.equal(v.portes['La porte de la Gadoue'].etat, 'fermee');
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n').slice(0, 3).join('\n     ')); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
