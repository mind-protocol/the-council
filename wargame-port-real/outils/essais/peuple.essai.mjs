// Les essais du peuple (outils/peuple.mjs) : les trois gestes, la limite d'un geste par tour, l'émeute qui naît et retombe.
//   node outils/essais/peuple.essai.mjs
// Données fabriquées : rien n'est lu ni écrit dans la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGLAGES as RV } from '../vivres.mjs';
import { REGLAGES as RP, faveur, distribuerGrain, proclamer, pendrePillards, marquerPillage, emeutes, jouerGeste, fouleDe, ciblePlusProche, pourLaVue, ligneDuDossier, lireReglages } from '../peuple.mjs';
import { comptesDuMoment } from '../auto.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const types = JSON.parse(fs.readFileSync(path.join(PROJET, 'donnees', 'types-pions.json'), 'utf8'));

// une ville de quatre quartiers à la suite, le donjon au bout, et la rade
const FICHES = {
  q1: { id: 'q1', nom: 'Le marché', dedans: true, nature: 'ville', centre: [0, 0] },
  q2: { id: 'q2', nom: 'Les tanneurs', dedans: true, nature: 'ville', centre: [500, 0] },
  q3: { id: 'q3', nom: 'Les forges', dedans: true, nature: 'ville', centre: [1000, 0] },
  'donjon-rouge': { id: 'donjon-rouge', nom: 'Le Donjon Rouge', dedans: true, nature: 'chateau', centre: [1500, 0] },
  rade: { id: 'rade', nom: 'La rade', dedans: false, nature: 'eau', centre: [0, 900] },
};
const LIENS = [['q1', 'q2'], ['q2', 'q3'], ['q3', 'donjon-rouge'], ['q1', 'rade']];
const secteur = (id) => FICHES[id];
const voisins = (id) => LIENS.filter((l) => l.includes(id)).map((l) => (l[0] === id ? l[1] : l[0]));
const troupe = (id, camp, sect, plus = {}) => ({ id, nom: id, camp, type: 'garde-de-maison', effectif: 200, effectif_depart: 200, moral: 8, etat: 'en ordre', secteur: sect, x: FICHES[sect].centre[0], y: FICHES[sect].centre[1], ...plus });
function monde(pions = [], secteurs = {}) {
  const v = { pions, secteurs: {}, horloge: { jour: 2, heure: 5 }, vivres: { donjon: { secteur: 'donjon-rouge', rations: 1000 }, magasins: { noirs: 0, verts: 0 }, quartiers: {} } };
  for (const id of Object.keys(FICHES)) v.secteurs[id] = { feu: 0, colere: 0, contre: null, tenu_par: null, ...(secteurs[id] || {}) };
  return v;
}
const des = (...faces) => { const f = [...faces]; return () => (f.shift() - 0.5) / 6; };      // un hasard qui rend ces faces de d6

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);

essai('la faveur : la colère tournée contre le camp baisse d\'abord, sinon elle monte contre l\'autre ; un seul geste par quartier et par tour', () => {
  const v = monde([], { q1: { colere: 2, contre: 'verts' } });
  assert.deepEqual([faveur(v, 'q1', 'verts', { tour: 3 }).effet, v.secteurs.q1.colere], ['baisse', 1]);
  assert.ok(faveur(v, 'q1', 'verts', { tour: 3 }).erreur, 'le second geste du tour ne compte pas');
  faveur(v, 'q1', 'verts', { tour: 4 }); assert.equal(v.secteurs.q1.colere, 0);
  assert.deepEqual([faveur(v, 'q1', 'verts', { tour: 5 }).effet, v.secteurs.q1.colere, v.secteurs.q1.contre], ['monte', 1, 'noirs']);
});

essai('distribuer du grain : les magasins d\'abord, puis les trains ; la colère contre le camp baisse ; le quartier est apaisé pour l\'aube', () => {
  const v = monde([troupe('g', 'noirs', 'q1'), { id: 't', nom: 'train', camp: 'noirs', type: 'train', effectif: 60, secteur: 'q1', rations: 1000 }], { q1: { colere: 3, contre: 'noirs' } });
  v.vivres.magasins.noirs = 100;
  const r = distribuerGrain(v, 'noirs', 'q1', { tour: 7, jour: 2, secteur, voisins, R: RV });
  assert.equal(r.ok, true); assert.deepEqual(r.pris, { magasins: 100, trains: 200, donjon: 0 });
  assert.equal(v.vivres.magasins.noirs, 0); assert.equal(v.pions[1].rations, 800);
  assert.equal(v.secteurs.q1.colere, 2); assert.equal(v.secteurs.q1.contre, 'noirs'); assert.equal(v.secteurs.q1.apaise_au_jour, 2);
});

essai('distribuer du grain : refusé sans rations, refusé si l\'ennemi est dans le quartier, refusé sur l\'eau ; rien n\'est pris', () => {
  const v = monde([troupe('g', 'noirs', 'q1')], { q1: { colere: 3, contre: 'noirs' } });
  v.vivres.magasins.noirs = 299;
  assert.match(distribuerGrain(v, 'noirs', 'q1', { tour: 1, secteur, voisins, R: RV }).erreur, /n'a pas les rations/);
  assert.equal(v.vivres.magasins.noirs, 299); assert.equal(v.secteurs.q1.colere, 3); assert.equal(v.secteurs.q1.faveur_au_tour, undefined);
  v.vivres.magasins.noirs = 900; v.pions.push(troupe('e', 'verts', 'q1'));
  assert.match(distribuerGrain(v, 'noirs', 'q1', { tour: 1, secteur, voisins, R: RV }).erreur, /ne domine pas ce quartier/);
  assert.ok(distribuerGrain(v, 'noirs', 'rade', { tour: 1, secteur, voisins, R: RV }).erreur);
  assert.equal(v.vivres.magasins.noirs, 900);
});

essai('le défenseur donne sur la réserve du donjon tant qu\'un quartier voisin du château est à lui ; plus quand l\'enceinte est coupée', () => {
  const v = monde([troupe('garnison', 'verts', 'donjon-rouge'), troupe('guet', 'verts', 'q3'), troupe('m', 'verts', 'q2')], { q2: { colere: 1, contre: 'verts' } });
  const r = distribuerGrain(v, 'verts', 'q2', { tour: 1, secteur, voisins, R: RV });
  assert.equal(r.pris.donjon, 300); assert.equal(v.vivres.donjon.rations, 700); assert.equal(v.secteurs.q2.colere, 0);
  v.pions.find((p) => p.id === 'guet').secteur = 'q2'; v.pions.push(troupe('n', 'noirs', 'q3'));      // q3 passe aux Noirs : l'enceinte est coupée
  assert.match(distribuerGrain(v, 'verts', 'q2', { tour: 2, secteur, voisins, R: RV }).erreur, /n'a pas les rations/);
  assert.equal(v.vivres.donjon.rations, 700);
});

essai('proclamer : 8 ou plus elle porte, 5 à 7 rien, 4 ou moins elle profite à l\'autre camp ; +1 quartier tenu depuis le tour d\'avant, −1 quartier brûlé', () => {
  const base = () => monde([troupe('g', 'verts', 'q1')], { q1: { colere: 2, contre: 'verts' } });
  let v = base(), r = proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur, rng: des(4, 4) });
  assert.deepEqual([r.issue, r.total, v.secteurs.q1.colere, v.secteurs.q1.apaise_au_jour], ['réussie', 8, 1, 2]);
  v = base(); r = proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur, rng: des(4, 3) });
  assert.deepEqual([r.issue, v.secteurs.q1.colere, v.secteurs.q1.faveur_au_tour], ['sans effet', 2, 1]);
  v = base(); r = proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur, rng: des(4, 3), tenu_depuis_avant: true });
  assert.deepEqual([r.issue, r.total, v.secteurs.q1.colere], ['réussie', 8, 1]);
  v = base(); v.secteurs.q1.a_brule = true; r = proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur, rng: des(4, 4) });
  assert.deepEqual([r.issue, r.total, v.secteurs.q1.colere], ['sans effet', 7, 2]);
  v = base(); r = proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur, rng: des(2, 2) });
  assert.deepEqual([r.issue, v.secteurs.q1.colere, v.secteurs.q1.contre], ['bévue', 3, 'verts']);
});

essai('proclamer : plus de limite par jour (10 décembre), un geste par heure ; le hasard est semé (même tour, même quartier : même jet)', () => {
  const v = monde([troupe('g', 'verts', 'q1')], { q1: { colere: 2, contre: 'verts' } });
  assert.ok(proclamer(v, 'verts', 'q1', { tour: 1, jour: 2, secteur }).ok);
  assert.ok(proclamer(v, 'verts', 'q1', { tour: 2, jour: 2, secteur }).ok, 'le même jour, une autre heure : admise');
  assert.match(proclamer(v, 'verts', 'q1', { tour: 2, jour: 2, secteur }).erreur, /déjà compté cette heure/);
  assert.match(proclamer(v, 'verts', 'q1', { tour: 3, jour: 2, secteur, RP: { ...RP, proclamations_par_jour: 1 } }).erreur, /déjà fait sa proclamation/, 'la limite se rallume par le réglage');
  assert.ok(proclamer(v, 'verts', 'q1', { tour: 9, jour: 3, secteur }).ok, 'le lendemain, elle peut être refaite');
  const a = proclamer(monde([troupe('g', 'verts', 'q1')]), 'verts', 'q1', { tour: 5, jour: 2, secteur }), b = proclamer(monde([troupe('g', 'verts', 'q1')]), 'verts', 'q1', { tour: 5, jour: 2, secteur });
  assert.deepEqual(a.des, b.des);
});

essai('pendre les pillards : refusé sans pillage ; après un pillage marqué, colère −1 contre le camp et la troupe fautive teste son moral', () => {
  const v = monde([troupe('prevot', 'noirs', 'q1'), troupe('levee', 'noirs', 'q1', { type: 'levees', moral: 5, effectif: 400, effectif_depart: 450 })], { q1: { colere: 1, contre: 'noirs' } });
  assert.match(pendrePillards(v, 'noirs', 'q1', { tour: 1, secteur, types }).erreur, /n'a pillé/);
  const m = marquerPillage(v, 'q1', 'levee', { tour: 1 });
  assert.deepEqual([m.colere, m.contre, v.secteurs.q1.pillages.length], [3, 'noirs', 1]);
  const r = pendrePillards(v, 'noirs', 'q1', { tour: 2, jour: 2, secteur, types, rng: des(6, 6) });
  assert.equal(r.ok, true); assert.equal(v.secteurs.q1.colere, 2); assert.equal(v.secteurs.q1.pillages[0].pendu_au_tour, 2);
  assert.deepEqual(r.fautives.map((f) => f.pion), ['levee']); assert.notEqual(r.fautives[0].issue, 'tient'); assert.ok(v.pions[1].moral < 5);
  assert.match(pendrePillards(v, 'noirs', 'q1', { tour: 3, secteur, types }).erreur, /déjà pendus/);
  // la colère vise l'autre camp : pendre ses propres hommes ne la fait pas monter contre lui
  const w = monde([troupe('prevot', 'noirs', 'q1'), troupe('levee', 'noirs', 'q1')], { q1: { colere: 2, contre: 'verts', pillages: [{ pion: 'levee', camp: 'noirs', tour: 1 }] } });
  const s = pendrePillards(w, 'noirs', 'q1', { tour: 2, secteur, types, rng: des(1, 1) });
  assert.deepEqual([s.effet, w.secteurs.q1.colere, w.secteurs.q1.contre, s.fautives[0].issue], ['rien', 2, 'verts', 'tient']);
});

essai('un seul geste compte par quartier et par tour : le grain donné, la proclamation du même tour est refusée et ne coûte rien', () => {
  const v = monde([troupe('g', 'noirs', 'q1')], { q1: { colere: 3, contre: 'noirs' } }); v.vivres.magasins.noirs = 900;
  assert.ok(jouerGeste(v, 'distribuer-grain', { pion: 'g', camp: 'noirs', quartier: 'q1', tour: 4, jour: 2, secteur, voisins, types, R: RV, RP }).ok);
  assert.match(jouerGeste(v, 'proclamer', { pion: 'g', camp: 'noirs', quartier: 'q1', tour: 4, jour: 2, secteur, voisins, types, R: RV, RP }).erreur, /déjà compté/);
  assert.match(jouerGeste(v, 'distribuer-grain', { pion: 'g', camp: 'noirs', quartier: 'q1', tour: 4, jour: 2, secteur, voisins, types, R: RV, RP }).erreur, /déjà compté/);
  assert.equal(v.vivres.magasins.noirs, 600); assert.equal(v.secteurs.q1.colere, 2); assert.equal(v.peuple.gestes.length, 1);
  assert.equal(v.secteurs.q1.proclame_au_jour, undefined, 'la proclamation refusée n\'est pas comptée pour le jour');
  assert.match(ligneDuDossier(v.peuple.gestes[0]), /300 rations distribuées/);
});

essai('l\'émeute naît : à colère 6, une foule de 500 se lève contre le camp fautif et vise sa troupe la plus proche ; pas deux fois', () => {
  const v = monde([troupe('pres', 'noirs', 'q2', { x: 520 }), troupe('loin', 'noirs', 'q2', { x: 900 }), troupe('v', 'verts', 'q3')], { q2: { colere: 6, contre: 'noirs' } });
  const dit = [], r = emeutes(v, { tour: 12, jour: 3, secteur, voisins, types, RP, sortie: { ensuite: (t) => dit.push(t) } });
  const f = fouleDe(v, 'q2');
  assert.deepEqual(r.nees, ['foule-q2']);
  assert.deepEqual([f.camp, f.effectif, f.moral, f.ecarts.qualite, f.ecarts.melee, f.secteur, f.contre, f.cible], ['peuple', 500, 6, 1, 1, 'q2', 'noirs', 'pres']);
  assert.equal(v.secteurs.q2.emeute_levee_au_tour, 12); assert.ok(dit.some((t) => /attaque pres/.test(t)));
  assert.deepEqual(emeutes(v, { tour: 13, jour: 4, secteur, voisins, types, RP }).nees, [], 'une seule foule par quartier');
  assert.equal(v.pions.filter((p) => p.camp === 'peuple').length, 1);
});

essai('l\'émeute : la troupe la plus proche peut être chez un voisin ; sans personne à portée, les habitants passent à l\'autre camp et aucune foule ne naît', () => {
  const v = monde([troupe('n', 'noirs', 'q3')], { q2: { colere: 6, contre: 'noirs' } });
  assert.equal(ciblePlusProche(v, 'q2', 'noirs', { secteur, voisins, types }).id, 'n');
  emeutes(v, { tour: 1, secteur, voisins, types, RP }); assert.equal(fouleDe(v, 'q2').cible, 'n'); assert.equal(fouleDe(v, 'q2').secteur, 'q2');
  const w = monde([troupe('n', 'noirs', 'donjon-rouge')], { q1: { colere: 6, contre: 'noirs' } }), dit = [];
  const r = emeutes(w, { tour: 1, secteur, voisins, types, RP, sortie: { ensuite: (t) => dit.push(t) } });
  assert.deepEqual([r.nees.length, r.passes], [0, ['q1']]); assert.ok(dit.some((t) => /passent aux verts/.test(t)));
});

essai('l\'émeute retombe par les gestes : la colère redescendue à 4, la foule rentre chez elle tout de suite, et le quartier peut se soulever de nouveau', () => {
  const v = monde([troupe('g', 'verts', 'q2')], { q2: { colere: 6, contre: 'verts' } }); v.vivres.magasins.verts = 900;
  emeutes(v, { tour: 1, jour: 2, secteur, voisins, types, RP });
  const f = fouleDe(v, 'q2'); f.secteur = 'q3';      // la foule est sortie du quartier : il est à qui y est seul
  assert.equal(jouerGeste(v, 'distribuer-grain', { pion: 'g', camp: 'verts', quartier: 'q2', tour: 2, jour: 2, secteur, voisins, types, R: RV, RP }).foule_rentree, null);
  assert.equal(v.secteurs.q2.colere, 5); assert.equal(f.etat, 'en ordre');
  const r = jouerGeste(v, 'distribuer-grain', { pion: 'g', camp: 'verts', quartier: 'q2', tour: 3, jour: 2, secteur, voisins, types, R: RV, RP });
  assert.equal(v.secteurs.q2.colere, 4); assert.equal(r.foule_rentree, 'foule-q2');
  assert.deepEqual([f.etat, f.retombee, f.cible], ['hors jeu', 'rentrée', undefined]); assert.equal(v.secteurs.q2.emeute_levee_au_tour, undefined);
  v.secteurs.q2.colere = 6; emeutes(v, { tour: 9, jour: 3, secteur, voisins, types, RP });
  assert.deepEqual([f.etat, f.effectif, f.retombee, f.levee_au_tour], ['en ordre', 500, undefined, 9]); assert.equal(v.pions.filter((p) => p.camp === 'peuple').length, 1);
});

essai('l\'émeute retombe au combat : la foule en déroute est dispersée à l\'aube, la colère redescend à 5, aucune foule neuve ne se lève', () => {
  const v = monde([troupe('g', 'verts', 'q2')], { q2: { colere: 6, contre: 'verts' } });
  emeutes(v, { tour: 1, jour: 2, secteur, voisins, types, RP });
  Object.assign(fouleDe(v, 'q2'), { etat: 'en déroute', effectif: 380 });
  const r = emeutes(v, { tour: 5, jour: 3, secteur, voisins, types, RP });
  assert.deepEqual(r.retombees, [{ id: 'foule-q2', comment: 'dispersée' }]); assert.deepEqual(r.nees, []);
  assert.equal(v.secteurs.q2.colere, 5); assert.equal(fouleDe(v, 'q2').etat, 'hors jeu');
});

essai('l\'émeute s\'épuise : à l\'aube, une foule qui ne s\'est pas battue depuis l\'aube précédente rentre chez elle, colère à 5 ; une foule qui s\'est battue tient', () => {
  const v = monde([troupe('g', 'verts', 'q2'), troupe('h', 'verts', 'q3')], { q2: { colere: 6, contre: 'verts' }, q3: { colere: 6, contre: 'verts' } });
  const r1 = emeutes(v, { aube: true, tour: 10, jour: 2, secteur, voisins, types, RP });
  assert.deepEqual(r1.nees.sort(), ['foule-q2', 'foule-q3']); assert.deepEqual(r1.retombees, []);      // née à l'aube : pas épuisée le jour même
  fouleDe(v, 'q3').combat_au_tour = 14;      // celle des forges s'est battue dans la journée (horloge)
  const r2 = emeutes(v, { aube: true, tour: 18, jour: 3, secteur, voisins, types, RP });
  assert.deepEqual(r2.retombees, [{ id: 'foule-q2', comment: 'épuisée' }]); assert.deepEqual(r2.nees, []);
  assert.equal(v.secteurs.q2.colere, 5); assert.equal(fouleDe(v, 'q2').etat, 'hors jeu'); assert.equal(fouleDe(v, 'q3').etat, 'en ordre');
  const r3 = emeutes(v, { aube: true, tour: 26, jour: 4, secteur, voisins, types, RP });      // pas un combat depuis le tour 18
  assert.deepEqual(r3.retombees, [{ id: 'foule-q3', comment: 'épuisée' }]);
  const w = monde([troupe('g', 'verts', 'q2')], { q2: { colere: 6, contre: 'verts' } });      // hors de l'aube (l'arbitre, à la main) : rien ne s'épuise
  emeutes(w, { tour: 1, secteur, voisins, types, RP });
  assert.deepEqual(emeutes(w, { tour: 9, secteur, voisins, types, RP }).retombees, []);
});

essai('une foule posée à la main par l\'arbitre, ou une émeute déjà marquée levée, empêche le moteur d\'en lever une autre', () => {
  const v = monde([troupe('g', 'verts', 'q2'), { id: 'foule-a-la-main', nom: 'Foule', camp: 'peuple', type: 'milice-urbaine', effectif: 500, secteur: 'q2', etat: 'en ordre', posture: 'attroupée' }], { q2: { colere: 6, contre: 'verts' } });
  assert.deepEqual(emeutes(v, { tour: 1, secteur, voisins, types, RP }).nees, []);
  const w = monde([troupe('g', 'verts', 'q2')], { q2: { colere: 6, contre: 'verts', emeute_levee_au_tour: 36 } });
  assert.deepEqual(emeutes(w, { tour: 40, secteur, voisins, types, RP }).nees, []); assert.equal(w.pions.length, 1);
});

essai('les comptes d\'aube (auto.mjs) : éteints dans le catalogue pendant la partie 2 ; le moteur ne lève la foule que si le réglage est allumé', () => {
  const R = lireReglages(PROJET);
  assert.equal(typeof R.emeute_auto, 'boolean'); assert.equal(R.proclamation_seuil, 8); assert.equal(R.foule_rentre_a, 4);
  const v = monde([troupe('g', 'verts', 'q2')], { q2: { colere: 6, contre: 'verts' } }); v.assaillant = 'noirs';
  const carte = { secteurs: Object.values(FICHES), liens: LIENS.map(([de, vers]) => ({ de, vers })) };
  const j = { verite: v, carte, types, tour: 8, lignes: [], des: [], changements: [], suite: [] };
  const racine = fs.mkdtempSync(path.join(process.env.TEMP || process.env.TMPDIR || '.', 'peuple-essai-'));
  try {
    fs.mkdirSync(path.join(racine, 'echelles'));
    const avant = process.env.WARGAME_RACINE;
    for (const allume of [false, true]) {
      fs.writeFileSync(path.join(racine, 'echelles', 'ville.json'), JSON.stringify({ vivres: { actif: false }, peuple: { emeute_auto: allume } }));
      process.env.WARGAME_RACINE = racine;
      comptesDuMoment(j, { quoi: 'aube', jour: 3 });
      assert.equal(!!fouleDe(v, 'q2'), allume, `emeute_auto ${allume}`);
    }
    if (avant === undefined) delete process.env.WARGAME_RACINE; else process.env.WARGAME_RACINE = avant;
    assert.ok(j.changements.some((t) => /ÉMEUTE à q2/.test(t))); assert.ok(j.suite.some((t) => /attaque g/.test(t)));
  } finally { fs.rmSync(racine, { recursive: true, force: true }); }
});

essai('la vue d\'un camp : la colère et le camp visé des quartiers où il est ou qu\'il tient, rien des autres', () => {
  const v = monde([troupe('g', 'verts', 'q1')], { q1: { colere: 4, contre: 'verts', pillages: [{ pion: 'g', camp: 'verts', tour: 1 }] }, q2: { colere: 6, contre: 'noirs' } });
  const vue = pourLaVue(v, 'verts', secteur);
  assert.deepEqual(vue.map((q) => q.id), ['q1']);
  assert.deepEqual([vue[0].colere, vue[0].contre, vue[0].etat, vue[0].tenu, vue[0].pillards_a_pendre], [4, 'verts', 'troubles', true, true]);
});

let rates = 0;
for (const [nom, f] of essais) { try { f(); console.log('ok   ' + nom); } catch (e) { rates++; console.log('RATÉ ' + nom + '\n     ' + String(e?.message || e).split('\n')[0]); } }
console.log(`\n${essais.length - rates}/${essais.length} essais passent.`);
process.exit(rates ? 1 : 0);
