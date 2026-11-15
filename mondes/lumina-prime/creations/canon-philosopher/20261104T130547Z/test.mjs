import assert from 'node:assert/strict';
import {prophecies, verdict, validLetter, distinctReporters} from './app.js';

assert.equal(prophecies.length, 3);
for (const p of prophecies) {
  assert.ok(p.id && p.text && p.proof && p.witness);
  assert.match(p.witness, /recherch/);
}
assert.equal(verdict(['pending', 'success', 'failure']).status, 'pending');
assert.equal(verdict(['failure', 'success', 'failure']).status, 'rename');
assert.equal(verdict(['success', 'success', 'failure']).status, 'kept');
assert.equal(validLetter({consent: false, recipient: 'Nova', message: 'Demain', gesture: 'Mesurer'}), false);
assert.equal(validLetter({consent: true, recipient: 'Nova', message: 'Demain', gesture: 'Mesurer'}), true);
assert.equal(distinctReporters([{reporter:'Nova'}, {reporter:' nova '}, {reporter:'Sorella'}]), 2);
console.log('9 vérifications réussies : pari, consentement des lettres et déclarants distincts.');
