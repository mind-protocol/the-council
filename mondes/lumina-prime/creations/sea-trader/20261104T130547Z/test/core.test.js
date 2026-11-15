import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeListing, createTrade, confirmTrade, honorTrade, digestTrade } from '../core.js';

test('la commission reste nulle avant honneur puis vaut 2 %', () => {
  const listing=normalizeListing({id:'l1',citizen:'Marco',kind:'offre',title:'Acheminement',amount:10,unit:'MIND-devnet'});
  const trade=createTrade({listing,counterparty:'Ada',id:'t1',createdAt:'2026-11-04T00:00:00Z'});
  assert.equal(trade.commission,0);
  confirmTrade(trade,'seller'); confirmTrade(trade,'buyer');
  assert.equal(trade.status,'accepte'); assert.equal(trade.commission,0);
  honorTrade(trade,'tx-devnet-123','2026-11-04T01:00:00Z');
  assert.equal(trade.status,'honore'); assert.equal(trade.commission,0.2);
});

test('un échange ne peut être honoré sans double confirmation ni preuve', () => {
  const listing=normalizeListing({citizen:'Marco',title:'Route',amount:3});
  const trade=createTrade({listing,counterparty:'Nova'});
  assert.throws(()=>honorTrade(trade,'preuve'));
  confirmTrade(trade,'seller'); confirmTrade(trade,'buyer');
  assert.throws(()=>honorTrade(trade,''));
});

test('l’empreinte est stable pour un échange inchangé', async () => {
  const listing=normalizeListing({id:'l',citizen:'A',title:'Objet',amount:1,createdAt:'x'});
  const trade=createTrade({listing,counterparty:'B',id:'t',createdAt:'x'});
  assert.equal(await digestTrade(trade),await digestTrade(trade));
});
