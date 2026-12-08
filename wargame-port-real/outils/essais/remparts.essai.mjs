// Les essais des remparts (outils/remparts.mjs) et de ce qu'ils changent au tir et à la mêlée.
//   node outils/essais/remparts.essai.mjs
// Matière d'essai : un mur et un plan FABRIQUÉS, et l'archive de la partie 1 lue en mémoire. Rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { surRempart, marquer, distanceAuMur, dansLesMurs, franchitUnMur, murDeLaVille, toursDuRempart, tourAuPoint, REGLAGES } from '../remparts.mjs';
import { voisins } from '../horloge.mjs';
import { tourParEvenements } from '../horloge-boucle.mjs';
import { regler } from '../horloge-resout.mjs';
import { calculer } from '../horloge-combat.mjs';
import { familleDe, ficheDe } from '../horloge-rencontres.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const types = lire(PROJET, 'donnees', 'types-pions.json'), carte = lire(PROJET, 'donnees', 'secteurs.json'), plan = lire(PROJET, 'donnees', 'donjon.json');
const base = lire(PROJET, 'archives', 'partie-1-victoire-amere', 'instantanes', 'ville', 'apres-tour-36', 'etat', 'verite.json');
const copie = (x) => JSON.parse(JSON.stringify(x));

// un mur carré de 1000 m de côté, et un plan de château de deux lieux
const MUR = { anneau: [[0, 0], [1000, 0], [1000, 1000], [0, 1000]], epaisseur: 6 };
const PLAN = { lieux: [{ id: 'courtine', nom: 'la Courtine', genre: 'mur' }, { id: 'cour', nom: 'la Cour', genre: 'cour' }] };
const O = { mur: MUR, plan: PLAN, R: REGLAGES };
const pion = (plus = {}) => ({ id: 't', nom: 'Troupe', camp: 'verts', type: 'piquiers', effectif: 300, etat: 'en ordre', x: 500, y: 500, ...plus });

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('le tracé : distance au mur, dedans et dehors', () => {
  assert.equal(distanceAuMur(500, 20, MUR.anneau), 20); assert.equal(distanceAuMur(500, -20, MUR.anneau), 20);
  assert.equal(dansLesMurs(500, 20, MUR.anneau), true); assert.equal(dansLesMurs(500, -20, MUR.anneau), false);
  assert.ok(murDeLaVille()?.anneau.length > 10, 'le mur de la ville se lit dans le fond de carte');
});
essai('en ville : sur le rempart à 30 m du mur côté ville ; au pied du mur, dehors, on n y est pas', () => {
  assert.equal(surRempart(pion({ y: 20 }), O), true);
  assert.equal(surRempart(pion({ y: 60 }), O), false, 'trop loin du mur');
  assert.equal(surRempart(pion({ y: -20 }), O), false, 'au pied du mur, côté campagne');
  assert.equal(surRempart(pion({ y: -4 }), O), true, 'sur le mur même');
});
essai('ni dragon, ni navire, ni troupe en marche, en déroute ou à bord', () => {
  assert.equal(surRempart(pion({ y: 20, type: 'dragon', taille: 3 }), O), false);
  assert.equal(surRempart(pion({ y: 20, en_marche: { vers: 'x' } }), O), false);
  assert.equal(surRempart(pion({ y: 20, etat: 'en déroute' }), O), false);
  assert.equal(surRempart(pion({ y: 20, a_bord_de: 'nef' }), O), false);
  assert.equal(surRempart(pion({ y: 20 }), { ...O, R: { ...REGLAGES, actif: false } }), false, 'réglage éteint');
});
essai('au château : postée à un mur, une tour ou une porte du plan ; pas dans une cour', () => {
  assert.equal(surRempart(pion({ postes: [{ lieu: 'courtine' }] }), O), true);
  assert.equal(surRempart(pion({ postes: [{ lieu: 'cour' }] }), O), false);
});
essai('la marque suit la troupe : posée, puis ôtée quand elle quitte le mur', () => {
  const P = [pion({ y: 20 }), pion({ id: 'u', y: 500 })];
  assert.equal(marquer(P, O), 1); assert.equal(P[0].sur_rempart, true); assert.equal(P[1].sur_rempart, undefined);
  P[0].y = 400; assert.equal(marquer(P, O), 1); assert.equal(P[0].sur_rempart, undefined);
});
essai('franchir un mur : du dehors vers la ville hors d une porte, et du dehors vers l enceinte du château', () => {
  const C = { secteurs: [{ id: 'dehors', dedans: false, nature: 'campagne' }, { id: 'ville', dedans: true, nature: 'ville' }, { id: 'donjon', dedans: true, nature: 'chateau' }] };
  assert.equal(franchitUnMur('dehors', 'ville', { par: 'porte' }, C, ['donjon']), false, 'par la porte, on ne franchit pas le mur');
  assert.equal(franchitUnMur('dehors', 'ville', { par: 'greve' }, C, ['donjon']), true);
  assert.equal(franchitUnMur('ville', 'donjon', { par: 'rue' }, C, ['donjon']), true);
  assert.equal(franchitUnMur('donjon', 'ville', { par: 'rue' }, C, ['donjon']), false, 'de l intérieur, rien à franchir');
});

essai('les tours nommées : sur le mur de la ville, à pas régulier, chacune a son nom ; la batterie posée à 40 m porte la tour', () => {
  const T = toursDuRempart(), mur = murDeLaVille();
  assert.ok(T.length >= 25, 'trop peu de tours'); assert.equal(new Set(T.map((t) => t.id)).size, T.length, 'deux tours du même nom');
  for (const t of T) assert.ok(distanceAuMur(t.x, t.y, mur.anneau) <= 15, t.nom + ' est loin du mur');
  const t = T.find((x) => x.genre === 'tour'), P = [pion({ type: 'batterie-de-scorpions', x: t.x + 10, y: t.y }), pion({ id: 'u', x: 500, y: 500 })];
  assert.equal(tourAuPoint(t.x + 10, t.y)?.id, t.id); assert.equal(tourAuPoint(t.x + 100, t.y + 100), null);
  marquer(P, { types }); assert.equal(P[0].tour, t.id); assert.equal(P[0].sur_rempart, true); assert.equal(P[1].tour, undefined);
  P[0].x += 2000; marquer(P, { types }); assert.equal(P[0].tour, undefined, 'la marque s ôte quand elle quitte la tour');
});

// ------------------------------------------------------------------ dans le moteur
const lienDonjon = voisins(carte, 'donjon-rouge').find((l) => l.par !== 'eau' && l.par !== 'porte');
const DEHORS = lienDonjon.autre;
const lieuMur = plan.lieux.find((l) => l.genre === 'mur' && !l.sans_nom && !l.connu_de), lieuCour = plan.lieux.find((l) => l.genre === 'cour' && !l.sans_nom);
const troupes = base.pions.filter((p) => familleDe(types, p.type) === 'troupes' && p.effectif > 200 && !(ficheDe(types, p).tir?.force > 0));
const A0 = troupes.find((p) => p.camp === 'noirs'), D0 = base.pions.find((p) => p.camp === 'verts' && familleDe(types, p.type) === 'troupes' && p.effectif > 200);   // le défenseur prend le type de l assaillant : pas de tir parasite
const siege = Object.entries(lire(PROJET, 'archives', 'partie-1-victoire-amere', 'partie.json').sieges || {}).find(([, s]) => s.camp === 'noirs')?.[0] || 'rhaenyra';
function monde(posteDefenseur, equipements = []) {
  const v = copie(base); delete v.horloge; delete v.treve;
  for (const p of v.pions) if (![A0.id, D0.id].includes(p.id)) p.secteur = null;
  const centre = (id) => carte.secteurs.find((s) => s.id === id).centre;
  Object.assign(v.pions.find((p) => p.id === A0.id), { secteur: DEHORS, x: centre(DEHORS)[0], y: centre(DEHORS)[1], etat: 'en ordre', moral: 7, fatigue: 0, a_bord_de: undefined, posture: null, en_marche: undefined, equipements });
  Object.assign(v.pions.find((p) => p.id === D0.id), { secteur: 'donjon-rouge', x: centre('donjon-rouge')[0], y: centre('donjon-rouge')[1], etat: 'en ordre', moral: 7, fatigue: 0, a_bord_de: undefined, posture: null, en_marche: undefined, type: A0.type, postes: [{ lieu: posteDefenseur }] });
  v.combats = {}; v.barricades = {}; v.ordres_differes = []; v.ordres_en_attente = []; v.portes = {};
  for (const k of Object.keys(v.secteurs || {})) { v.secteurs[k].feu = 0; v.secteurs[k].colere = 0; }
  return v;
}
const assaut = { siege, o: { unite: { id: A0.id }, verbe: { id: 'contre-attaquer', libelle: 'Contre-attaquer' }, lieu: { secteur: { id: 'donjon-rouge', nom: 'Le Donjon Rouge' } }, quand: 'immédiatement' } };
const jouer = (v) => tourParEvenements({ verite: v, carte, types, ordres: [assaut], horizon: 240, tour: 1 });
const questionRempart = (r) => (r.questions || []).find((q) => (q.motifs || []).some((m) => /rempart est tenu/.test(m)));

essai('la matière d essai existe : un quartier voisin du château, un mur et une cour au plan, deux troupes', () => { assert.ok(DEHORS && lieuMur && lieuCour && A0 && D0); });
essai('sans échelles contre un mur tenu : pas de mêlée, la question va à l arbitre, personne ne perd d hommes', () => {
  const v = monde(lieuMur.id), avant = [A0, D0].map((p) => v.pions.find((x) => x.id === p.id).effectif), r = jouer(v);
  assert.ok(questionRempart(r), 'aucune question sur le rempart');
  assert.ok(!(r.journal || []).some((j) => j.type === 'combat'), 'un combat a eu lieu');
  assert.deepEqual([A0, D0].map((p) => v.pions.find((x) => x.id === p.id).effectif), avant);
});
essai('avec des échelles : l escalade se joue, sans question sur le rempart', () => {
  const v = monde(lieuMur.id, ['échelles']), r = jouer(v);
  assert.equal(questionRempart(r), undefined);
  assert.ok((r.journal || []).some((j) => j.type === 'combat') || Object.keys(v.combats || {}).length > 0, 'aucun combat ouvert');
});
essai('le défenseur dans une cour, personne sur le mur : on entre et on se bat comme partout', () => {
  const v = monde(lieuCour.id), r = jouer(v);
  assert.equal(questionRempart(r), undefined);
  assert.ok((r.journal || []).some((j) => j.type === 'combat') || Object.keys(v.combats || {}).length > 0, 'aucun combat ouvert');
});
essai('le tir : la cible sur un rempart est à −2, le tireur sur un rempart à +1', () => {
  const tireur = base.pions.find((p) => familleDe(types, p.type) === 'troupes' && p.camp === 'noirs' && (ficheDe(types, p).tir?.force || 0) > 0 && p.effectif > 100);
  const tir = (posteCible, posteTireur) => {
    const v = monde(posteCible); const T = v.pions.find((p) => p.id === tireur.id);
    Object.assign(T, { secteur: DEHORS, etat: 'en ordre', a_bord_de: undefined, en_marche: undefined, fleches: 5, x: 0, y: 0, postes: posteTireur ? [{ lieu: posteTireur }] : undefined });
    const x = regler(v, { tickets: [{ minute: 0, type: 'tir', par: 'moteur', secteurs: [DEHORS], pions: [T.id, D0.id], motifs: ['essai'], tireur: T.id, cible: D0.id }], faces: [], evenements: [] }, { carte, types, horizon: 60, tour: 1 });
    return x.journal.find((j) => j.type === 'tir');
  };
  const plat = tir(lieuCour.id, null), haut = tir(lieuMur.id, null), duMur = tir(lieuCour.id, lieuMur.id), entreMurs = tir(lieuMur.id, lieuMur.id);
  assert.equal(haut.total, plat.total - 2); assert.match(haut.rempart, /−2/);
  assert.equal(duMur.total, plat.total + 1); assert.match(duMur.rempart, /\+1/);
  assert.equal(entreMurs.total, plat.total); assert.equal(entreMurs.rempart, undefined);
});

// ------------------------------------------------------------------ l escalade durcie
essai('l escalade : malus de −3, cent hommes engagés par troupe à échelles', () => {
  const A = { ...copie(A0), effectif: 400, equipements: ['échelles'], fatigue: 0 }, D = { ...copie(D0), type: A0.type, effectif: 300, fatigue: 0 };
  const c = calculer(types, [A], [D], { passage: 'escalade' });
  assert.equal(c.totA, 100); assert.ok(c.mods.some(([n, quoi]) => n === -3 && /chelle/.test(quoi)), JSON.stringify(c.mods));
});
essai('les échelles se dressent : trente minutes au pied du mur avant la première manche', () => {
  const v = monde(lieuMur.id, ['échelles']), r = jouer(v), J = (r.journal || []).find((j) => j.type === 'combat');
  assert.ok(J, 'aucun combat'); assert.equal(J.dresse_min, 30);
  const court = monde(lieuMur.id, ['échelles']), arrivee = J.minute, rc = tourParEvenements({ verite: court, carte, types, ordres: [assaut], horizon: arrivee + 30, tour: 1 }), Jc = (rc.journal || []).find((j) => j.type === 'combat');
  assert.equal(Jc?.manches || 0, 0, 'une manche a été jouée avant la fin des trente minutes');
  assert.deepEqual([A0, D0].map((p) => court.pions.find((x) => x.id === p.id).effectif), [A0, D0].map((p) => monde(lieuMur.id).pions.find((x) => x.id === p.id).effectif), 'des pertes avant la première manche');
});
essai('qui dresse ses échelles est tiré à +2', () => {
  const archer = base.pions.find((p) => familleDe(types, p.type) === 'troupes' && (ficheDe(types, p).tir?.force || 0) > 0);
  const tir = (avecEscalade) => {
    const v = monde(lieuCour.id, ['échelles']); v.pions.find((p) => p.id === D0.id).type = archer.type; v.pions.find((p) => p.id === D0.id).fleches = 5;
    const tickets = [{ minute: 0, type: 'tir', par: 'moteur', secteurs: ['donjon-rouge'], pions: [D0.id, A0.id], motifs: ['essai'], tireur: D0.id, cible: A0.id }];
    if (avecEscalade) tickets.push({ minute: 0, type: 'combat', par: 'moteur', secteurs: ['donjon-rouge'], pions: [A0.id, D0.id], motifs: ['essai'], attaquants: [A0.id], defenseurs: [D0.id], verbe: 'assaillir-rempart' });
    return regler(v, { tickets, faces: [], evenements: [] }, { carte, types, horizon: 20, tour: 1 }).journal.find((j) => j.type === 'tir');
  };
  const sans = tir(false), avec = tir(true);
  assert.equal(avec.total, sans.total + 2); assert.match(avec.echelles, /\+2/);
});
essai('un assaut à l échelle repoussé laisse ses échelles au pied du mur', () => {
  const v = monde(lieuMur.id, ['échelles']); Object.assign(v.pions.find((p) => p.id === A0.id), { effectif: 60, moral: 2 }); v.pions.find((p) => p.id === D0.id).effectif = 600;
  const r = tourParEvenements({ verite: v, carte, types, ordres: [assaut], horizon: 720, tour: 1 }), J = (r.journal || []).filter((j) => j.type === 'combat').pop();
  assert.match(J?.issue || '', /assaillant/, 'l assaut n a pas été repoussé : ' + JSON.stringify(J));
  assert.equal(J.echelles_perdues, 1); assert.ok(!(v.pions.find((p) => p.id === A0.id).equipements || []).includes('échelles'));
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
