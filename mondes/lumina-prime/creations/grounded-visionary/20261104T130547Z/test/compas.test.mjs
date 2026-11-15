import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAffaire, renderSvg } from '../src/compas.mjs';

const affaire = { format:'lumina-affaire/1', maison:{id:'a',nom:'A'}, etats:[{id:'x',titre:'État cible',statut:'cible'}], dependances:[] };
test('valide une affaire minimale', () => assert.equal(validateAffaire(affaire), affaire));
test('refuse une dépendance orpheline', () => assert.throws(() => validateAffaire({...affaire, dependances:[{de:'x',vers:'y'}]}), /état absent/));
test('produit un SVG accessible et échappe le texte', () => {
  const svg = renderSvg([{...affaire, etats:[{id:'x',titre:'A & B',statut:'cible'}]}], {missing:['Maison <vide>']});
  assert.match(svg, /aria-labelledby/); assert.match(svg, /A &amp; B/); assert.match(svg, /Maison &lt;vide&gt;/);
});
