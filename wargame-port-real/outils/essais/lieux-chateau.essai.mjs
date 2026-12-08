// Les essais des postes du château : le suivi (outils/horloge-suit.mjs, tenir) écrit le poste d'une troupe de l'enceinte
// close d'après son ordre, et le dossier de l'arbitre liste celles qui n'en ont pas.
//   node outils/essais/lieux-chateau.essai.mjs
// Matière d'essai : un plan et des pions FABRIQUÉS ici. Rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import { tenir, dossier, sectionSansPoste } from '../horloge-suit.mjs';
import { trouverLieu, lieuAuPoint, pointLieu, sansPoste, compterPostes, lieuxConnus, recentrerOrdres, posterALInstallation } from '../lieux-chateau.mjs';

// un plan à l'échelle 1 : le point d'un lieu sur la carte = origine + (x, -y)
const PLAN = {
  monde: { origine: [1000, 1000], echelle: 1 },
  lieux: [
    { id: 'tour-a', nom: 'la Tour du Guet', genre: 'tour', forme: { rect: [0, 0, 20, 20] } },              // point 1010, 990
    { id: 'cour-b', nom: 'la Cour Basse', genre: 'cour', forme: { cercle: [200, 100, 30] } },               // point 1200, 900
    { id: 'porte-c', nom: 'la Porte du Fleuve', genre: 'porte', forme: { rect: [400, 0, 10, 10] } },        // point 1405, 995
    { id: 'passage-x', nom: 'le Passage Dérobé', genre: 'passage', forme: { cercle: [300, 300, 5] }, connu_de: ['noirs'] },   // point 1300, 700
    { id: 'rien', nom: 'un recoin', genre: 'mur', forme: { cercle: [600, 600, 5] }, sans_nom: true },
  ],
};
const CH = { plan: PLAN, enceintes: ['donjon'] };
const R0 = { evenements: [], tickets: [], refus: [] };
const pion = (plus = {}) => ({ id: 't1', nom: 'Troupe essai', camp: 'verts', type: 'piquiers', secteur: 'donjon', effectif: 300, etat: 'en ordre', x: 5, y: 5, lieu: 'quelque part', ...plus });
const ordre = (lieu, plus = {}) => ({ siege: 's', o: { unite: { id: 't1' }, verbe: { id: 'tenir', libelle: 'tenir' }, lieu: { secteur: { id: 'donjon', nom: 'Donjon' }, ...lieu }, quand: 'immédiatement' }, ...plus });
const jouer = (p, ordres, autres = []) => { const v = { pions: [p, ...autres] }; const b = tenir(v, R0, { ordres, chateau: CH, tour: 1 }); return { v, b, p: v.pions[0] }; };

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('le module : un lieu par son id ou son nom, parmi ceux que le camp connaît ; jamais un lieu sans nom', () => {
  assert.equal(trouverLieu(PLAN, 'tour-a', 'verts')?.id, 'tour-a');
  assert.equal(trouverLieu(PLAN, 'Tour du Guet', 'verts')?.id, 'tour-a');
  assert.equal(trouverLieu(PLAN, 'passage-x', 'verts'), null);
  assert.equal(trouverLieu(PLAN, 'passage-x', 'noirs')?.id, 'passage-x');
  assert.equal(trouverLieu(PLAN, 'rien', null), null);
  assert.deepEqual(pointLieu(PLAN, PLAN.lieux[1]), [1200, 900]);
  assert.equal(lieuAuPoint(PLAN, 1300, 700, { camp: 'verts' }), null);
});
essai('un ordre qui nomme un lieu du plan (par son id) : poste écrit, la troupe au point du lieu', () => {
  const { p, b } = jouer(pion(), [ordre({ chateau: 'cour-b', x: 1, y: 1, texte: 'Donjon — ailleurs' })]);
  assert.deepEqual(p.postes, [{ lieu: 'cour-b', effectif: 300 }]);
  assert.equal(p.x, 1200); assert.equal(p.y, 900); assert.equal(p.lieu, 'la Cour Basse'); assert.equal(b.postees, 1);
});
essai('un ordre qui nomme un lieu par son nom au bout du texte « quartier — lieu » : même chose', () => {
  const { p } = jouer(pion(), [ordre({ texte: 'Donjon — la Porte du Fleuve' })]);
  assert.equal(p.postes?.[0]?.lieu, 'porte-c'); assert.equal(p.x, 1405); assert.equal(p.y, 995);
});
essai('un ordre vers un point à moins de 40 m d\'un lieu : posté à ce lieu, au point du lieu', () => {
  const { p } = jouer(pion(), [ordre({ x: 1225, y: 915, texte: 'près de la cour' })]);      // 29 m de la cour
  assert.equal(p.postes?.[0]?.lieu, 'cour-b'); assert.equal(p.x, 1200); assert.equal(p.y, 900);
  const loin = jouer(pion(), [ordre({ x: 1260, y: 900, texte: 'plus loin' })]).p;               // 60 m : rien
  assert.equal(loin.postes, undefined); assert.equal(loin.x, 1260);
});
essai('un lieu que le camp ne connaît pas : ni poste, ni nom du lieu ; l\'arbitre est prévenu sans le nom', () => {
  const { p, b } = jouer(pion(), [ordre({ chateau: 'passage-x', x: 1300, y: 700, texte: 'Donjon — par là' })]);
  assert.equal(p.postes, undefined); assert.notEqual(p.lieu, 'le Passage Dérobé');
  const dit = JSON.stringify(b);
  assert.ok(!dit.includes('passage-x') && !dit.includes('Dérobé'), 'le nom du lieu a fui dans le bilan');
  assert.equal(b.attentes.filter((a) => a.laisse && /ne connaît pas/.test(a.raison)).length, 1);
  // le camp qui le connaît y est posté
  const noir = jouer(pion({ camp: 'noirs' }), [ordre({ chateau: 'passage-x' })]).p;
  assert.equal(noir.postes?.[0]?.lieu, 'passage-x');
});
essai('un pion à plusieurs détachements posés par l\'arbitre n\'est pas écrasé sans ordre neuf ; un ordre neuf vers un autre lieu le reposte', () => {
  const deux = () => pion({ postes: [{ lieu: 'tour-a', effectif: 100 }, { lieu: 'porte-c', effectif: 200 }], en_marche: { vers: 'donjon', x: 1200, y: 900, lieu: 'Donjon — la Cour Basse', verbe: 'tenir' } });
  const garde = jouer(deux(), []).p;      // la marche gardée arrive : ordre « sans feuille »
  assert.equal(garde.postes.length, 2);
  const ancien = jouer(pion({ postes: [{ lieu: 'tour-a', effectif: 100 }, { lieu: 'porte-c', effectif: 200 }] }), [ordre({ chateau: 'cour-b' }, { ancien: true })]).p;
  assert.equal(ancien.postes.length, 2);
  const neuf = jouer(pion({ postes: [{ lieu: 'tour-a', effectif: 100 }, { lieu: 'porte-c', effectif: 200 }] }), [ordre({ chateau: 'cour-b' })]).p;
  assert.deepEqual(neuf.postes, [{ lieu: 'cour-b', effectif: 300 }]);
  // déjà au lieu de l'ordre : ses détachements restent
  const meme = jouer(pion({ postes: [{ lieu: 'cour-b', effectif: 100 }, { lieu: 'porte-c', effectif: 200 }] }), [ordre({ chateau: 'cour-b' })]).p;
  assert.equal(meme.postes.length, 2);
});
essai('hors de l\'enceinte close, aucun poste n\'est écrit', () => {
  const { p } = jouer(pion({ secteur: 'ailleurs' }), [{ siege: 's', o: { unite: { id: 't1' }, verbe: { id: 'tenir', libelle: 'tenir' }, lieu: { secteur: { id: 'ailleurs' }, chateau: 'cour-b', x: 1200, y: 900 }, quand: 'immédiatement' } }]);
  assert.equal(p.postes, undefined);
});
essai('le dossier liste les troupes du château sans poste, et se tait quand il n\'y en a pas', () => {
  const resultat = { questions: [], journal: [], deplaces: [], suivi: {} };
  const v = { pions: [pion(), pion({ id: 't2', nom: 'Deuxième', postes: [{ lieu: 'tour-a', effectif: 50 }] }), pion({ id: 't3', secteur: 'ailleurs' }), pion({ id: 't4', type: 'dragon' })] };
  const texte = dossier({ tour: 1, resultat, verite: v, chateau: CH });
  assert.ok(texte.includes('TROUPES AU CHÂTEAU SANS POSTE (1)'), texte);
  assert.ok(texte.includes('t1 — Troupe essai')); assert.ok(!texte.includes('t2 — ')); assert.ok(!texte.includes('t3 — '));
  v.pions[0].postes = [{ lieu: 'cour-b', effectif: 300 }];
  assert.ok(!dossier({ tour: 1, resultat, verite: v, chateau: CH }).includes('SANS POSTE'));
  assert.deepEqual(sectionSansPoste(v, { chateau: CH }), []);
  assert.deepEqual(sectionSansPoste(v, { chateau: null }), []);
});
essai('le compte par camp ne dit que des nombres', () => {
  const v = { pions: [pion(), pion({ id: 't2', postes: [{ lieu: 'tour-a', effectif: 50 }] }), pion({ id: 't5', camp: 'noirs', postes: [{ lieu: 'tour-a', effectif: 9 }] }), pion({ id: 't6', camp: 'noirs', x: 5, y: 5 })] };
  const c = compterPostes(v, ['donjon']);
  assert.deepEqual(c.verts, { sans: 1, avec: 1, lieux: 1, points_partages: 1 });
  assert.deepEqual(c.noirs, { sans: 1, avec: 1, lieux: 1, points_partages: 1 });
  assert.equal(sansPoste(v, ['donjon']).length, 2);
});
essai('la liste des lieux pour un commandant : seulement ceux que son camp connaît, ni sans nom ni ailleurs', () => {
  const verts = lieuxConnus(PLAN, 'verts').map((l) => l.id), noirs = lieuxConnus(PLAN, 'noirs').map((l) => l.id);
  assert.deepEqual(verts, ['tour-a', 'cour-b', 'porte-c']);
  assert.ok(noirs.includes('passage-x')); assert.ok(!noirs.includes('rien'));
  assert.deepEqual(Object.keys(lieuxConnus(PLAN, 'verts')[0]).sort(), ['genre', 'id', 'nom']);
});
essai('avant l\'horloge : une troupe du château envoyée à une tour dont le point tombe dans le quartier voisin reste dans l\'enceinte', () => {
  const plan = { ...PLAN, lieux: [...PLAN.lieux, { id: 'pied', nom: 'le Pied du Mur', genre: 'dehors', forme: { cercle: [500, 500, 5] } }] };
  const partie = { sieges: { s: { camp: 'verts' } } }, carte = { secteurs: [{ id: 'donjon', nom: 'Donjon' }, { id: 'voisin', nom: 'Voisin' }] };
  const vers = (x, y, plus = {}) => ({ siege: 's', o: { unite: { id: 't1' }, verbe: { id: 'tenir' }, lieu: { secteur: { id: 'voisin', nom: 'Voisin' }, x, y, ...plus } } });
  const dedans = { pions: [pion()] }, dehors = { pions: [pion({ secteur: 'voisin' })] };
  const a = vers(1010, 990); assert.equal(recentrerOrdres([a], { verite: dedans, partie, plan, enceintes: ['donjon'], carte }), 1);
  assert.equal(a.o.lieu.secteur.id, 'donjon'); assert.equal(a.o.lieu.chateau, 'tour-a');
  const b = vers(5, 5, { chateau: 'Tour du Guet' }); recentrerOrdres([b], { verite: dedans, partie, plan, enceintes: ['donjon'], carte });
  assert.equal(b.o.lieu.secteur.id, 'donjon'); assert.equal(b.o.lieu.x, 1010); assert.equal(b.o.lieu.y, 990);
  const c = vers(1010, 990); recentrerOrdres([c], { verite: dehors, partie, plan, enceintes: ['donjon'], carte });
  assert.equal(c.o.lieu.secteur.id, 'voisin', 'la troupe du dehors n\'est pas mise dedans');
  const d = vers(1030, 990); recentrerOrdres([d], { verite: dedans, partie, plan, enceintes: ['donjon'], carte });
  assert.equal(d.o.lieu.secteur.id, 'voisin', 'un point à 20 m n\'est pas le lieu');
  const e = vers(1500, 500); recentrerOrdres([e], { verite: dedans, partie, plan, enceintes: ['donjon'], carte });
  assert.equal(e.o.lieu.secteur.id, 'voisin', 'un lieu « dehors » est dehors');
  const f = vers(1300, 700); recentrerOrdres([f], { verite: dedans, partie, plan, enceintes: ['donjon'], carte });
  assert.equal(f.o.lieu.secteur.id, 'voisin'); assert.equal(f.o.lieu.chateau, undefined, 'un lieu que le camp ne connaît pas n\'est pas reconnu');
  // puis le suivi la poste à la tour
  const v = { pions: [pion()] }; tenir(v, R0, { ordres: [a], chateau: CH, tour: 1 });
  assert.equal(v.pions[0].postes?.[0]?.lieu, 'tour-a'); assert.equal(v.pions[0].secteur, 'donjon');
});
essai('à la mise en place : la troupe posée au château tient le lieu nommé le plus proche, que son camp connaît', () => {
  const P = [pion({ id: 'a', x: 1015, y: 985 }), pion({ id: 'b', x: 1290, y: 705 }), pion({ id: 'c', camp: 'noirs', x: 1290, y: 705 })];
  const n = posterALInstallation(P, PLAN, ['donjon'], { tenuPar: { donjon: 'verts' } });
  assert.equal(n, 3);
  assert.equal(P[0].postes[0].lieu, 'tour-a'); assert.deepEqual([P[0].x, P[0].y], [1010, 990]); assert.equal(P[0].lieu, 'la Tour du Guet');
  assert.equal(P[1].postes[0].lieu, 'cour-b', 'les Verts ne connaissent pas le passage : le lieu connu le plus proche');
  assert.equal(P[2].postes[0].lieu, 'passage-x');
});
essai('à la mise en place : le défenseur posé sur son mur est compté dedans ; l assaillant au pied du mur reste dehors ; un dragon n est pas posté', () => {
  const P = [pion({ id: 'a', secteur: 'voisin', x: 1400, y: 1000 }), pion({ id: 'b', camp: 'noirs', secteur: 'voisin', x: 1400, y: 1000 }),
    pion({ id: 'c', secteur: 'voisin', x: 1500, y: 1200 }), pion({ id: 'd', type: 'dragon', x: 1010, y: 990 }), pion({ id: 'e', x: 1010, y: 990, postes: [{ lieu: 'cour-b' }] })];
  const n = posterALInstallation(P, PLAN, ['donjon'], { tenuPar: { donjon: 'verts' } });
  assert.equal(n, 1);
  assert.equal(P[0].secteur, 'donjon'); assert.equal(P[0].postes[0].lieu, 'porte-c');
  assert.equal(P[1].secteur, 'voisin'); assert.equal(P[1].postes, undefined);
  assert.equal(P[2].secteur, 'voisin', 'trop loin de tout lieu : elle reste dans le quartier voisin'); assert.equal(P[2].postes, undefined);
  assert.equal(P[3].postes, undefined); assert.equal(P[4].postes[0].lieu, 'cour-b', 'un poste déjà écrit est gardé');
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
