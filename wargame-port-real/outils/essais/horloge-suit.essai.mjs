// Les essais du suivi (outils/horloge-suit.mjs) : points, postures, marches gardées, suites, dossier.
//   node outils/essais/horloge-suit.essai.mjs
// Matière d'essai : l'archive de la partie 1, lue en mémoire. Rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rejouerArchive, voisins } from '../horloge.mjs';
import { tourParEvenements } from '../horloge-boucle.mjs';
import { dossier } from '../horloge-suit.mjs';
import { familleDe } from '../horloge-rencontres.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const ARCHIVE = path.join(PROJET, 'archives', 'partie-1-victoire-amere');
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const types = lire(PROJET, 'donnees', 'types-pions.json'), carte = lire(PROJET, 'donnees', 'secteurs.json');
const base = lire(ARCHIVE, 'instantanes', 'ville', 'apres-tour-36', 'etat', 'verite.json');
const copie = (x) => JSON.parse(JSON.stringify(x));

// une troupe seule sur la carte, et une chaîne de trois quartiers de terre : A — B — C
const terre = (l) => l.par !== 'eau' && l.par !== 'porte' && l.par !== 'breche';
let A, B, C;
for (const s of carte.secteurs) {
  const v1 = voisins(carte, s.id).filter(terre);
  for (const l1 of v1) { const l2 = voisins(carte, l1.autre).filter(terre).find((l) => l.autre !== s.id && !v1.some((y) => y.autre === l.autre)); if (l2) { A = s.id; B = l1.autre; C = l2.autre; break; } }
  if (A) break;
}
const T0 = base.pions.find((p) => familleDe(types, p.type) === 'troupes' && p.effectif > 200);
function monde() {
  const v = copie(base);
  for (const p of v.pions) if (p.id !== T0.id) p.secteur = null;
  Object.assign(v.pions.find((p) => p.id === T0.id), { secteur: A, etat: 'en ordre', moral: 7, fatigue: 0, a_bord_de: undefined, posture: null, en_marche: undefined, suite_a_faire: undefined, x: 1, y: 1 });
  v.combats = {}; v.barricades = {}; v.ordres_differes = []; v.ordres_en_attente = [];
  for (const k of Object.keys(v.secteurs || {})) { v.secteurs[k].feu = 0; v.secteurs[k].colere = 0; }
  return v;
}
const siege = Object.entries(lire(ARCHIVE, 'partie.json').sieges || {}).find(([, s]) => s.camp === T0.camp)?.[0] || 'rhaenyra';
const ordre = (verbe, vers, plus = {}) => ({ siege, o: { unite: { id: T0.id }, verbe: { id: verbe, libelle: verbe }, lieu: { secteur: { id: vers, nom: vers }, x: 1234, y: 567, texte: 'le point dit' }, quand: 'immédiatement', ...plus } });
const jouer = (v, o, horizon, opts = {}) => tourParEvenements({ verite: v, carte, types, ordres: [o], horizon, tour: 1 }, opts);
const P = (v) => v.pions.find((p) => p.id === T0.id);

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('la matière d\'essai existe : une troupe, trois quartiers à la suite', () => { assert.ok(T0 && A && B && C); });
essai('arrivée : la troupe est au point de l\'ordre, avec sa posture, sans marche gardée', () => {
  const v = monde(), r = jouer(v, ordre('se-porter', B), 720);
  assert.equal(r.fini, true); assert.equal(P(v).secteur, B);
  assert.equal(P(v).x, 1234); assert.equal(P(v).y, 567); assert.equal(P(v).lieu, 'le point dit'); assert.equal(P(v).posture, 'en rangs, arrivée');
  assert.equal(P(v).en_marche, undefined);
});
essai('sans le suivi, rien de tout cela n\'est écrit (la boucle d\'avant)', () => {
  const v = monde(); jouer(v, ordre('se-porter', B), 720, { suivi: false });
  assert.equal(P(v).secteur, B); assert.notEqual(P(v).x, 1234); assert.notEqual(P(v).posture, 'en rangs, arrivée');
});
essai('pas arrivée : la marche est gardée avec le chemin déjà fait, et le tour suivant la finit sans ordre nouveau', () => {
  const v = monde(); jouer(v, ordre('se-porter', C), 5);
  assert.equal(P(v).secteur, A); assert.equal(P(v).en_marche?.vers, C); assert.equal(P(v).en_marche.avance, 5); assert.equal(P(v).posture, 'en marche');
  const r = tourParEvenements({ verite: v, carte, types, ordres: [], horizon: 720, tour: 2 });
  assert.equal(r.fini, true); assert.equal(P(v).secteur, C);
});
essai('le chemin fait n\'est pas perdu : par morceaux de 5 minutes, elle arrive aussi tôt que d\'une traite', () => {
  const v1 = monde(), r1 = jouer(v1, ordre('se-porter', B), 720), t1 = r1.deplaces.find((d) => d.vers === B).minute;
  const v2 = monde(); let minutes = 0;
  for (let i = 0; i < 200 && P(v2).secteur !== B; i++) { tourParEvenements({ verite: v2, carte, types, ordres: i ? [] : [ordre('se-porter', B)], horizon: 5, tour: 1 + i }); minutes += 5; }
  assert.equal(P(v2).secteur, B);
  assert.ok(minutes <= t1 + 5, `d'une traite ${t1} min, par morceaux ${minutes} min`);
});
essai('une suite sans condition part dès l\'arrivée ; une suite qui attend un fait est gardée pour l\'arbitre', () => {
  const v = monde(), r = jouer(v, ordre('se-porter', B, { suite: { verbe: 'tenir', lieu: { secteur: { id: C, nom: C }, x: 50, y: 60, texte: 'plus loin' } } }), 720);
  assert.equal(r.suivi.suites, 1); assert.equal(P(v).en_marche?.vers, C); assert.ok(P(v).en_marche.avance > 0);
  tourParEvenements({ verite: v, carte, types, ordres: [], horizon: 720, tour: 2 });
  assert.equal(P(v).secteur, C); assert.equal(P(v).x, 50); assert.equal(P(v).posture, 'tient'); assert.equal(P(v).en_marche, undefined);
  const w = monde(), s = jouer(w, ordre('se-porter', B, { suite: { verbe: 'tenir', si: 'si la porte tombe', lieu: { secteur: { id: C, nom: C } } } }), 720);
  assert.equal(s.suivi.suites, 0); assert.equal(s.suivi.attentes.length, 1); assert.equal(P(w).secteur, B); assert.equal(P(w).suite_a_faire?.vers, C);
});
essai('le dossier du tour dit les arrêts, ce qui est réglé, les marches et ce qui marche encore', () => {
  const v = monde(), r = jouer(v, ordre('se-porter', C), 5), texte = dossier({ tour: 1, heures: 1, resultat: r, verite: v });
  for (const mot of ['LE TEMPS S\'EST ARRÊTÉ', 'RÉGLÉ PAR L\'HORLOGE', 'MARCHES FAITES', 'ENCORE EN MARCHE (1)']) assert.ok(texte.includes(mot), mot);
});
essai('l\'ordre qui nomme la troupe seule passe avant celui de sa bataille, dans quelque ordre qu\'ils soient écrits', () => {
  const seul = ordre('tenir', A, { lieu: { secteur: { id: A, nom: A }, x: 777, y: 888, texte: 'son point à elle' } });
  const bataille = { siege, o: { bataille: { id: 'b', membres: [{ id: T0.id }] }, verbe: { id: 'tenir-rempart', libelle: 'tenir-rempart' }, lieu: { secteur: { id: A, nom: A }, x: 1234, y: 567, texte: 'le point de la bataille' }, quand: 'immédiatement' } };
  for (const liste of [[bataille, seul], [seul, bataille]]) {
    const v = monde();
    tourParEvenements({ verite: v, carte, types, ordres: liste, horizon: 60, tour: 1 });
    assert.equal(P(v).x, 777, 'au point de son ordre à elle'); assert.equal(P(v).y, 888); assert.notEqual(P(v).posture, 'sur le rempart');
  }
});
essai('un ordre qui attend son moment (la nuit, de jour) ne met pas la troupe en marche', () => {
  const v = monde();
  const o = ordre('se-porter', B, { quand: 'à la tombée de la nuit, pas avant', declencheur: { tous: [{ fait: 'nuit' }] } });
  tourParEvenements({ verite: v, carte, types, ordres: [o], horizon: 60, tour: 1, moment: { jour: 1, heure: 3 } });
  assert.equal(P(v).secteur, A); assert.equal(P(v).en_marche, undefined); assert.equal(P(v).x, 1); assert.notEqual(P(v).posture, 'en marche');
  const nuit = monde();
  tourParEvenements({ verite: nuit, carte, types, ordres: [o], horizon: 60, tour: 1, moment: { jour: 1, heure: 16 } });
  assert.ok(nuit.pions.find((p) => p.id === T0.id).secteur !== A || nuit.pions.find((p) => p.id === T0.id).en_marche, 'la nuit venue, elle part');
});
essai('une bataille qui n\'a pas changé de quartier et qui est déjà en formation n\'est ni replacée ni rangée de nouveau', () => {
  const bat = (texte, x, y) => ({ siege, o: { bataille: { id: 'b', membres: [{ id: T0.id }] }, verbe: { id: 'tenir-rempart', libelle: 'tenir-rempart' }, lieu: { secteur: { id: A, nom: A }, x, y, texte }, quand: 'immédiatement' } });
  const v = monde();
  Object.assign(P(v), { x: 50, y: 60, formation: { id: 'ligne', rang: 1 }, lieu: 'ailleurs dans le quartier' });
  const r = tourParEvenements({ verite: v, carte, types, ordres: [bat('un autre point', 1234, 567)], horizon: 60, tour: 1 });
  assert.equal(P(v).x, 50); assert.equal(P(v).y, 60); assert.ok(P(v).formation); assert.equal(r.suivi.rangees, 0);
  // même ordre que celui qu'elle tient déjà (même lieu), sans formation : pas replacée non plus
  const w = monde();
  Object.assign(P(w), { x: 70, y: 80, lieu: 'le même point' });
  tourParEvenements({ verite: w, carte, types, ordres: [bat('le même point', 1234, 567)], horizon: 60, tour: 1 });
  assert.equal(P(w).x, 70);
  // un ordre neuf vers un autre lieu, sans formation : elle y est placée
  const z = monde();
  Object.assign(P(z), { x: 70, y: 80, lieu: 'l\'ancien point' });
  tourParEvenements({ verite: z, carte, types, ordres: [bat('le nouveau point', 1234, 567)], horizon: 60, tour: 1 });
  assert.notEqual(P(z).x, 70);
});
essai('un ordre neuf que le suivi n\'exécute pas est dit à l\'arbitre dans le dossier, une fois', () => {
  const D = base.pions.find((p) => familleDe(types, p.type) === 'defenses');
  assert.ok(D, 'une défense dans l\'archive');
  const v = monde();
  Object.assign(v.pions.find((p) => p.id === D.id), { secteur: A, etat: 'en ordre', a_bord_de: undefined, effectif: D.effectif || 10 });
  const o = { siege, o: { unite: { id: D.id }, verbe: { id: 'deplacer-engins', libelle: 'deplacer-engins' }, lieu: { secteur: { id: A, nom: A }, x: 10, y: 20 }, quand: 'immédiatement' } };
  const r = tourParEvenements({ verite: v, carte, types, ordres: [o], horizon: 60, tour: 1 }, { max: 60 });
  const laisses = r.suivi.attentes.filter((s) => s.laisse);
  assert.equal(laisses.length, 1); assert.equal(laisses[0].pion, D.id);
  const texte = dossier({ tour: 1, resultat: { questions: r.questions, journal: r.journal, deplaces: r.deplaces, suivi: r.suivi }, verite: v });
  assert.ok(texte.includes('ORDRES QUE L\'HORLOGE N\'A PAS EXÉCUTÉS — à toi (1)'));
  assert.ok(texte.includes('TENUES POSÉES PAR L\'HORLOGE'));
});
essai('sur l\'archive, la boucle avec suivi finit chaque tour et ne déplace pas autrement les troupes d\'un quartier à l\'autre au premier tour', () => {
  const avec = rejouerArchive(ARCHIVE, { de: 30, a: 40, moteur: (args) => tourParEvenements(args) }).map((T) => T.r);
  for (const r of avec) assert.equal(r.fini, true);
  assert.ok(avec.reduce((n, r) => n + r.suivi.poses + r.suivi.postures, 0) > 0, 'le suivi n\'a rien écrit sur dix tours');
});
const Q = carte.secteurs.find((s) => s.dedans && s.nature !== 'eau' && s.id !== 'donjon-rouge')?.id;
essai('réquisitionner : la troupe dans son quartier prend 300 rations, la colère monte, le dossier le dit', () => {
  const v = monde(); P(v).secteur = Q; v.secteurs[Q] ||= {}; v.secteurs[Q].colere = 0; v.vivres = { donjon: { secteur: 'donjon-rouge', rations: 0 }, magasins: { noirs: 0, verts: 0 }, quartiers: {} };
  const r = jouer(v, ordre('requisitionner', Q), 60);
  assert.equal(v.vivres.magasins[T0.camp], 300); assert.equal(v.secteurs[Q].colere, 1); assert.equal(v.secteurs[Q].contre, T0.camp);
  assert.equal(P(v).posture, 'réquisitionne les vivres'); assert.equal(v.vivres.faites.length, 1);
  assert.ok(dossier({ tour: 1, heures: 1, resultat: r, verite: v, chateau: null, types }).includes('RÉQUISITIONS FAITES'));
  assert.ok(!(r.questions || []).some((q) => q.type === 'bizarre'), 'l horloge connaît le verbe');
});
essai('réquisitionner là où l ennemi se tient aussi : refusé, dit à l arbitre, rien n est pris', () => {
  const v = monde(); P(v).secteur = Q; v.vivres = { donjon: { secteur: 'donjon-rouge', rations: 0 }, magasins: { noirs: 0, verts: 0 }, quartiers: {} };
  const autre = v.pions.find((p) => ['noirs', 'verts'].includes(p.camp) && p.camp !== T0.camp && familleDe(types, p.type) === 'troupes' && p.effectif > 0);
  Object.assign(autre, { secteur: Q, etat: 'en ordre', a_bord_de: undefined, x: 5000, y: 5000 });
  const r = jouer(v, ordre('requisitionner', Q), 60);
  assert.equal(v.vivres?.magasins?.[T0.camp] || 0, 0);
  assert.ok(r.suivi.attentes.some((a) => /réquisition refusée/.test(a.raison)) || (r.questions || []).length > 0);
});
essai('le trébuchet bombarde d où il est : il ne marche pas vers sa cible, se monte en trois tours, et l horloge ne demande rien', () => {
  const v = monde(); delete v.horloge; Object.assign(P(v), { type: 'trebuchet', engins: 1 });
  const rs = [1, 2, 3].map((tour) => tourParEvenements({ verite: v, carte, types, ordres: [ordre('bombarder', B)], horizon: 60, tour }));
  assert.equal(P(v).secteur, A); assert.equal(P(v).monte, 3); assert.equal(P(v).en_marche, undefined);
  assert.ok(rs.every((r) => r.fini && !(r.questions || []).length), 'une question a été posée');
  assert.ok(rs.every((r) => (r.journal || []).some((j) => j.type === 'bombarde')));
});
essai('des sapeurs au pied d une porte fermée : l horloge compte la sape, la brèche est ouverte au troisième tour', () => {
  const v = monde(); delete v.horloge; P(v).type = 'sapeurs';
  v.portes = { 'porte d essai': { points: 40, etat: 'fermee', dedans: B, dehors: A } };
  const o = { siege, o: { unite: { id: T0.id }, verbe: { id: 'saper', libelle: 'Saper un mur ou une porte' }, lieu: { secteur: { id: A, nom: A } }, quand: 'immédiatement' } };
  for (const tour of [1, 2]) tourParEvenements({ verite: v, carte, types, ordres: [o], horizon: 60, tour });
  assert.equal(v.portes['porte d essai'].sape, 2); assert.ok(v.portes['porte d essai'].points > 0);
  tourParEvenements({ verite: v, carte, types, ordres: [o], horizon: 60, tour: 3 });
  assert.equal(v.portes['porte d essai'].points, 0); assert.equal(v.portes['porte d essai'].breche, true); assert.equal(P(v).secteur, A);
});

// ---- les gestes pour le peuple (livret, chapitre 12 ; outils/peuple.mjs) : grain, proclamation, pillards pendus
const vivresVides = (v, magasin = 0) => { v.vivres = { donjon: { secteur: 'donjon-rouge', rations: 0 }, magasins: { noirs: 0, verts: 0 }, quartiers: {} }; v.vivres.magasins[T0.camp] = magasin; for (const p of v.pions) if (p.type === 'train') p.rations = 0; };
const auQuartier = (colere, contre = T0.camp) => { const v = monde(); P(v).secteur = Q; v.secteurs[Q] = { ...(v.secteurs[Q] || {}), feu: 0, colere, contre, a_brule: false }; delete v.secteurs[Q].faveur_au_tour; delete v.secteurs[Q].proclame_au_jour; delete v.secteurs[Q].pillages; v.horloge = { jour: 2, heure: 5 }; return v; };
const habiteDansLesMurs = (id) => { const s = carte.secteurs.find((x) => x.id === id); return s && s.dedans && s.nature !== 'eau' && s.id !== 'donjon-rouge'; };
essai('distribuer du grain : 300 rations quittent les magasins, la colère contre le camp baisse, le dossier le dit, l\'horloge connaît le verbe', () => {
  const v = auQuartier(3); vivresVides(v, 900);
  const r = jouer(v, ordre('distribuer-grain', Q), 60);
  assert.equal(v.vivres.magasins[T0.camp], 600); assert.equal(v.secteurs[Q].colere, 2); assert.equal(v.secteurs[Q].contre, T0.camp);
  assert.equal(P(v).posture, 'distribue du grain'); assert.equal(v.peuple.gestes.length, 1); assert.equal(v.secteurs[Q].apaise_au_jour, 2);
  const texte = dossier({ tour: 1, heures: 1, resultat: r, verite: v, chateau: null, types });
  assert.ok(texte.includes('GESTES POUR LE PEUPLE FAITS PAR L\'HORLOGE (1)')); assert.ok(texte.includes('300 rations distribuées'));
  assert.ok(!(r.questions || []).some((q) => q.type === 'bizarre'), 'l horloge connaît le verbe');
});
essai('distribuer du grain sans rations, ou là où l\'ennemi se tient aussi : refusé, dit à l\'arbitre, rien ne change', () => {
  const v = auQuartier(3); vivresVides(v, 299);
  const r = jouer(v, ordre('distribuer-grain', Q), 60);
  assert.equal(v.vivres.magasins[T0.camp], 299); assert.equal(v.secteurs[Q].colere, 3);
  assert.ok(r.suivi.attentes.some((a) => a.laisse && /grain distribué : refusé — .*n'a pas les rations/.test(a.raison)));
  const w = auQuartier(3); vivresVides(w, 900);
  const autre = w.pions.find((p) => ['noirs', 'verts'].includes(p.camp) && p.camp !== T0.camp && familleDe(types, p.type) === 'troupes' && p.effectif > 0);
  Object.assign(autre, { secteur: Q, etat: 'en ordre', a_bord_de: undefined, x: 5000, y: 5000 });
  const s = jouer(w, ordre('distribuer-grain', Q), 60);
  assert.equal(w.vivres.magasins[T0.camp], 900); assert.equal(w.secteurs[Q].colere, 3);
  assert.ok(s.suivi.attentes.some((a) => /refusé/.test(a.raison)) || (s.questions || []).length > 0);
});
essai('distribuer du grain dans un autre quartier : la troupe y marche, et le geste se fait à l\'arrivée, une seule fois', () => {
  const lien = carte.liens.find((l) => terre(l) && habiteDansLesMurs(l.de) && habiteDansLesMurs(l.vers));
  assert.ok(lien, 'deux quartiers habités voisins');
  const v = monde(); P(v).secteur = lien.de; v.horloge = { jour: 2, heure: 5 }; vivresVides(v, 900);
  v.secteurs[lien.vers] = { ...(v.secteurs[lien.vers] || {}), feu: 0, colere: 2, contre: T0.camp }; delete v.secteurs[lien.vers].faveur_au_tour;
  const r = jouer(v, ordre('distribuer-grain', lien.vers), 720);
  assert.equal(r.fini, true); assert.equal(P(v).secteur, lien.vers);
  assert.equal(v.secteurs[lien.vers].colere, 1); assert.equal(v.vivres.magasins[T0.camp], 600); assert.equal(v.peuple.gestes.length, 1);
});
essai('proclamer : un jet semé, écrit au dossier ; le même ordre rejoué donne le même jet ; une seule par tour et par troupe', () => {
  const une = () => { const v = auQuartier(3); const r = jouer(v, ordre('proclamer', Q), 60); return { v, r }; };
  const a = une(), b = une(), g = a.v.peuple.gestes[0];
  assert.equal(a.v.peuple.gestes.length, 1); assert.ok(['réussie', 'sans effet', 'bévue'].includes(g.issue));
  assert.equal(g.total, b.v.peuple.gestes[0].total); assert.equal(a.v.secteurs[Q].colere, b.v.secteurs[Q].colere);
  assert.equal(a.v.secteurs[Q].colere, g.issue === 'réussie' ? 2 : g.issue === 'bévue' ? 4 : 3);
  assert.equal(P(a.v).posture, 'fait une proclamation'); assert.equal(a.v.secteurs[Q].faveur_au_tour, 1);
  assert.ok(dossier({ tour: 1, heures: 1, resultat: a.r, verite: a.v, chateau: null, types }).includes('proclamation des'));
});
essai('pendre les pillards : refusé là où le camp n\'a pas pillé ; après un pillage marqué, la colère contre lui baisse et la fautive teste son moral', () => {
  const v = auQuartier(3), r = jouer(v, ordre('pendre-pillards', Q), 60);
  assert.equal(v.secteurs[Q].colere, 3); assert.ok(r.suivi.attentes.some((a) => a.laisse && /pillards pendus : refusé/.test(a.raison)));
  const w = auQuartier(3); w.secteurs[Q].pillages = [{ pion: T0.id, camp: T0.camp, tour: 0 }];
  const s = jouer(w, ordre('pendre-pillards', Q), 60), g = w.peuple.gestes[0];
  assert.equal(w.secteurs[Q].colere, 2); assert.equal(w.secteurs[Q].pillages[0].pendu_au_tour, 1);
  assert.equal(g.fautives.length, 1); assert.equal(g.fautives[0].pion, T0.id); assert.ok(['tient', 'ébranlé', 'en déroute'].includes(g.fautives[0].issue));
  assert.ok(dossier({ tour: 1, heures: 1, resultat: s, verite: w, chateau: null, types }).includes('pillards pendus par les'));
});
essai('le dossier liste les foules levées par le moteur, pour que l\'arbitre règle leur combat', () => {
  const v = auQuartier(6); v.pions.push({ id: `foule-${Q}`, nom: 'Foule d\'essai', camp: 'peuple', type: 'milice-urbaine', effectif: 500, secteur: null, etat: 'en ordre', ne_de: Q, contre: T0.camp, cible: T0.id });
  const r = jouer(v, ordre('tenir', Q), 5);
  assert.ok(dossier({ tour: 1, heures: 1, resultat: r, verite: v, chateau: null, types }).includes('FOULES EN ÉMEUTE (1)'));
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
