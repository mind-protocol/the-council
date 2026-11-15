import test from 'node:test';
import assert from 'node:assert/strict';
import { sign, trade, verify, summary } from '../src/registry.js';

test('exige les signatures des deux parties', () => {
  const ledger=[]; sign(ledger,{citizen:'a',name:'A'});
  assert.throws(()=>trade(ledger,{from:'a',to:'b',cargo:'carte',value:10,proof:'preuve'}),/deux parties/);
});

test('calcule le secours et produit un récit', () => {
  const ledger=[]; sign(ledger,{citizen:'a',name:'A'}); sign(ledger,{citizen:'b',name:'B'});
  const entry=trade(ledger,{from:'a',to:'b',cargo:'carte',value:10,proof:'tx-test'});
  assert.equal(entry.relief,0.5); assert.match(entry.story,/secours/); assert.deepEqual(summary(ledger),{signatures:2,trades:1,relief:0.5}); assert.equal(verify(ledger).ok,true);
});

test('détecte une falsification', () => {
  const ledger=[]; sign(ledger,{citizen:'a',name:'A'}); ledger[0].name='Faux'; assert.equal(verify(ledger).ok,false);
});
