// node outils/essais/declencheurs.essai.mjs — les déclencheurs que le moteur sait vérifier (outils/declencheurs.mjs).
import assert from 'node:assert/strict';
import { normaliser, lire, pour, evaluer, dire } from '../declencheurs.mjs';

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('  ✔ ' + nom); };
const verite = {
  portes: { 'porte-dragons': { nom: 'La porte des Dragons', dedans: 'porte-dragons', dehors: 'faubourg-royal', points: 10, etat: 'fermee' }, 'porte-fer': { nom: 'La porte de Fer', dedans: 'porte-fer', dehors: 'faubourg-rosby', points: 0, etat: 'enfoncee' } },
  pions: [
    { id: 'a', camp: 'noirs', secteur: 'faubourg-royal', effectif: 300 }, { id: 'b', camp: 'noirs', secteur: 'plaine-nord', effectif: 200 },
    { id: 'v', camp: 'verts', secteur: 'porte-dragons', effectif: 150 }, { id: 'd', camp: 'verts', secteur: 'donjon-rouge', taille: 3, posture: 'posé dans la cour' },
  ],
};
const ctx = (plus = {}) => ({ verite, moment: { jour: 3, heure: 16 }, camp: 'noirs', tour: 7, signaux: {}, depuis: 6, ids: ['a'], ...plus });

essai('une phrase toute faite se lit', () => {
  assert.deepEqual(lire('à la nuit tombée'), { tous: [{ fait: 'nuit' }] });
  assert.deepEqual(lire('au signal convenu'), { tous: [{ fait: 'signal' }] });
  assert.deepEqual(lire('au signal : trois flammes'), { tous: [{ fait: 'signal', nom: 'trois flammes' }] });
  assert.equal(lire('quand la condition est remplie', 'le jour est levé'), null);
  assert.equal(lire('quand ils auront fini de souper'), null);
});
essai('un déclencheur écrit passe avant la phrase, les faits inconnus sont retirés', () => {
  assert.deepEqual(pour({ quand: 'plus tard', declencheur: { tous: [{ fait: 'jour' }, { fait: 'la lune est rousse' }] } }), { tous: [{ fait: 'jour' }] });
  assert.equal(normaliser({ tous: [{ fait: 'porte-ouverte' }] }), null);
});
essai('le jour et la nuit', () => {
  assert.equal(evaluer({ tous: [{ fait: 'nuit' }] }, ctx()).vrai, true);
  assert.equal(evaluer({ tous: [{ fait: 'jour' }] }, ctx()).vrai, false);
  assert.equal(evaluer({ tous: [{ fait: 'jour' }] }, ctx({ moment: { jour: 4, heure: 1 } })).vrai, true);
  assert.equal(evaluer({ tous: [{ fait: 'jour' }] }, ctx({ moment: null })).manque.length, 1);
});
essai('le signal : pas donné, donné avant l\'ordre, donné depuis', () => {
  const d = { tous: [{ fait: 'signal' }] };
  assert.equal(evaluer(d, ctx()).vrai, false);
  assert.equal(evaluer(d, ctx({ signaux: { noirs: [{ tour: 4 }] } })).vrai, false);
  assert.equal(evaluer(d, ctx({ signaux: { verts: [{ tour: 7 }] } })).vrai, false);
  assert.equal(evaluer(d, ctx({ signaux: { noirs: [{ tour: 7 }] } })).vrai, true);
});
essai('une porte, par son quartier ou par son nom', () => {
  assert.equal(evaluer({ tous: [{ fait: 'porte-ouverte', porte: 'porte-dragons' }] }, ctx()).vrai, false);
  assert.equal(evaluer({ tous: [{ fait: 'porte-ouverte', porte: 'la porte de Fer' }] }, ctx()).vrai, true);
  assert.equal(evaluer({ tous: [{ fait: 'porte-ouverte', porte: 'porte du Néant' }] }, ctx()).manque.length, 1);
});
essai('tout doit être vrai en même temps', () => {
  const d = { tous: [{ fait: 'signal' }, { fait: 'jour' }, { fait: 'aucun-dragon-ennemi-en-vol' }] };
  assert.equal(evaluer(d, ctx({ signaux: { noirs: [{ tour: 7 }] } })).vrai, false);                                        // il fait nuit
  assert.equal(evaluer(d, ctx({ signaux: { noirs: [{ tour: 7 }] }, moment: { jour: 4, heure: 2 } })).vrai, true);
  const enVol = { ...verite, pions: verite.pions.map((p) => (p.id === 'd' ? { ...p, posture: 'en vol au-dessus de la baie' } : p)) };
  assert.equal(evaluer(d, ctx({ verite: enVol, signaux: { noirs: [{ tour: 7 }] }, moment: { jour: 4, heure: 2 } })).vrai, false);
});
essai('l\'ennemi et les amis dans un quartier', () => {
  assert.equal(evaluer({ tous: [{ fait: 'ennemi-dans', secteur: 'porte-dragons' }] }, ctx()).vrai, true);
  assert.equal(evaluer({ tous: [{ fait: 'aucun-ennemi-dans', secteur: 'porte-dragons' }] }, ctx()).vrai, false);
  assert.equal(evaluer({ tous: [{ fait: 'ami-dans', secteur: 'faubourg-royal' }] }, ctx()).vrai, false);      // la troupe de l'ordre ne compte pas
  assert.equal(evaluer({ tous: [{ fait: 'ami-dans', secteur: 'plaine-nord' }] }, ctx()).vrai, true);
});
essai('la phrase pour l\'arbitre', () => assert.match(dire({ tous: [{ fait: 'signal' }, { fait: 'jour' }] }), /signal.* ET .*jour/));
console.log(`${n} essais réussis`);
