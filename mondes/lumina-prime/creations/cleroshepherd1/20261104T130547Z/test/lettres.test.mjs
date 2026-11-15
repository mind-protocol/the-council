import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const letters = JSON.parse(await readFile(new URL('../data/lettres.json', import.meta.url), 'utf8'));
test('sept lettres distinctes sont réellement écrites', () => {
  assert.equal(letters.length, 7);
  assert.equal(new Set(letters.map(x => x.citoyen_id)).size, 7);
});
test('chaque lettre contient question et offre concrète', () => {
  for (const l of letters) {
    assert.match(l.question, /\?$/);
    assert.match(l.offre, /heure/i);
    assert.ok(l.texte.includes(l.question));
    assert.ok(l.texte.includes(l.offre));
  }
});
