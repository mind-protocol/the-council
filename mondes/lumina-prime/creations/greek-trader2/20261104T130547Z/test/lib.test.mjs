import test from 'node:test';
import assert from 'node:assert/strict';
import { canonical, chainReceipt, validateReceipt } from '../lib.mjs';

test('canonicalise les objets indépendamment de l’ordre des clés', () => assert.equal(canonical({b:2,a:1}), canonical({a:1,b:2})));
test('chaîne un reçu avec une empreinte SHA-256', async () => { const r=await chainReceipt({id:'r1'},'GENESIS'); assert.equal(r.previous,'GENESIS'); assert.match(r.hash,/^[a-f0-9]{64}$/); });
test('refuse de déclarer payé sans signature devnet', () => { const r={id:'1',date:'x',service:'s',client:'c',prestataire:'p',montant:2,reseau:'solana-devnet',statut:'paye-verifie'}; assert.ok(validateReceipt(r).includes('preuve-devnet')); });
test('accepte un reçu proposé sans feindre un paiement', () => { const r={id:'1',date:'x',service:'s',client:'c',prestataire:'p',montant:2,reseau:'solana-devnet',statut:'propose'}; assert.deepEqual(validateReceipt(r),[]); });
