import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { relier, enMarkdown } from './relieur.mjs';

const r = relier(JSON.parse(await readFile(new URL('./exemples/FICTIF-gabarit.json', import.meta.url), 'utf8')));
assert.deepEqual(r.retenues.map(c => c.id), ['t-a', 't-b', 't-c']);
assert.deepEqual(r.ecartees.map(e => e.id).sort(), ['t-retire', 't-sans']);
assert.equal(r.contradictions.length, 1);
assert.equal(r.contradictions[0].versions.length, 2);
assert.deepEqual(r.trous.map(t => [t.debut, t.fin]), [['2026-10-04', '2026-10-06'], ['2026-10-09', '2026-10-10']]);
assert.deepEqual(r.par_provenance.inconnue, ['t-c']);
assert.ok(r.alertes.some(a => a.startsWith('t-c')));
assert.ok(!('valeur_retenue' in r.contradictions[0]), 'le relieur ne doit jamais trancher');
assert.ok(enMarkdown(r).includes('Place laissée vide'));

const vide = relier({ contributions: [] });
assert.equal(vide.retenues.length, 0);
assert.ok(vide.alertes.some(a => a.includes('Aucune période')));
console.log('TESTS RELIEUR OK — classement, écarts, contradiction, deux trous, aucune valeur tranchée.');
