import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bilan, auteur, usagesTiers } from './bilan.mjs';

// Le lexique réel : trois mots de VOX, aucun emploi, cible J3 non atteinte.
const reel = JSON.parse(await readFile('lexicon.json', 'utf8'));
const b0 = bilan(reel, { naissance: '2026-11-04', jour: '2026-11-06' });
assert.equal(b0.mots, 3);
assert.equal(b0.manquent, 9);
assert.equal(b0.venus_d_autrui, 0);
assert.deepEqual(b0.vivants, []);
assert.equal(b0.cible_troisieme_jour, false);

assert.equal(auteur('VOX, pour Nova'), 'vox');

// Un auteur qui emploie son propre mot ne le fait pas vivre.
const soi = [{ word: 'a', author: 'VOX', uses: [{ sentence: 's', author: 'vox', at: '2026-11-05T10:00:00Z' }] }];
assert.equal(usagesTiers(soi[0]).length, 0);
assert.equal(bilan(soi).attestations_de_soi_ignorees, 1);

// Un emploi par autrui au troisième jour remplit la cible.
const autrui = [{ word: 'a', author: 'VOX', uses: [{ sentence: 's', author: 'Lyra', at: '2026-11-06T18:00:00Z' }] }];
const b1 = bilan(autrui, { naissance: '2026-11-04', jour: '2026-11-06' });
assert.deepEqual(b1.vivants, ['a']);
assert.equal(b1.cible_troisieme_jour, true);

// Un emploi hors fenêtre ne compte pas pour la cible du troisième jour.
const tard = [{ word: 'a', author: 'VOX', uses: [{ sentence: 's', author: 'Lyra', at: '2026-11-09T18:00:00Z' }] }];
assert.equal(bilan(tard, { naissance: '2026-11-04', jour: '2026-11-06' }).cible_troisieme_jour, false);

console.log(JSON.stringify({ ok: true, tests: 9 }));
