import test from 'node:test';
import assert from 'node:assert/strict';
import { commission, matchScore, parsePayment, suggestions, validateProof, verifiedDeal } from '../lib.mjs';

test('calcule la commission de 3 %', () => assert.equal(commission(100), 3));
test('rapproche besoin et offre dans les deux sens', () => assert.equal(matchScore({ cherche: 'illustration publique', offre: 'code web' }, { cherche: 'code web', offre: 'illustration publique' }), 4));
test('classe les paires compatibles', () => assert.deepEqual(suggestions([{ id:'a', cherche:'public', offre:'code' }, { id:'b', cherche:'code', offre:'public' }, { id:'c', cherche:'jardin', offre:'musique' }])[0], { a:'a', b:'b', score:2 }));
test('analyse une instruction devnet sans la signer', () => {
  const p = parsePayment('payer 10 MIND à 6mVT5g2SDWgymFVmaBNEXsu5SkwZxZgyvEeMUC8GQd2p pour récit');
  assert.equal(p.ok, true); assert.equal(p.amount, 10); assert.equal(p.network, 'solana-devnet');
});
test('refuse une commande ambiguë et une preuve factice', () => {
  assert.equal(parsePayment('envoie dix').ok, false); assert.equal(validateProof('simulation'), false); assert.equal(validateProof('signature-devnet-12345'), true);
});
test('vérifie un crédit token au bon destinataire et au bon mint', () => {
  const transaction = { meta: { err: null, preTokenBalances: [{ accountIndex: 2, mint: 'mint', owner: 'bob', uiTokenAmount: { uiAmountString: '4' } }], postTokenBalances: [{ accountIndex: 2, mint: 'mint', owner: 'bob', uiTokenAmount: { uiAmountString: '14' } }] } };
  assert.deepEqual(verifiedDeal({ transaction, recipient: 'bob', mint: 'mint', minimum: 10 }), { verified: true, delta: 10, network: 'solana-devnet' });
  assert.equal(verifiedDeal({ transaction, recipient: 'alice', mint: 'mint', minimum: 10 }).verified, false);
});
