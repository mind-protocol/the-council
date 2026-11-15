import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePayment, createIntent, summarize, verifySignature, MINT } from '../src/core.js';

const address = 'CpWa8Ep8VLN9wS817Nn8gdiXTBgmmFNzGc72Vo6EaZhk';
const source = 'JDUU6gosJdZKDYxH8xc83uVs1yBqGsqLUbAoBxVTHVTm';
test('analyse une instruction française', () => assert.deepEqual(parsePayment(`payer 2,5 MIND à ${address} pour un rapport`), { amount: 2.5, recipient: address, purpose: 'un rapport' }));
test('refuse une instruction ambiguë', () => assert.throws(() => parsePayment('donne quelques jetons'), /Forme attendue/));
test('scelle une intention sans prétendre au paiement', () => assert.equal(createIntent(`payer 1 MIND à ${address}`, address).status, 'proposed'));
test('ne compte que le volume vérifié', () => assert.deepEqual(summarize([{status:'proposed',amount:9},{status:'verified',amount:2}]), { proposed:1, verified:1, verified_volume:2 }));
test('vérifie les champs du transfert SPL reçu du RPC', async () => {
  const signature = '1'.repeat(64);
  const replies = [
    { value:{ data:{ parsed:{ info:{ mint:MINT, owner:address } } } } },
    { slot:42,meta:{err:null},transaction:{message:{accountKeys:[{pubkey:source,signer:true}],instructions:[{parsed:{type:'transferChecked',info:{mint:MINT,source,destination:address,tokenAmount:{uiAmountString:'2'}}}}]}} },
    { value:{ data:{ parsed:{ info:{ mint:MINT, owner:source } } } } }
  ];
  const fakeFetch = async () => ({ ok:true, json:async()=>({result:replies.shift()}) });
  assert.equal((await verifySignature(signature,{mint:MINT,payer:source,recipient:address,destination:address,amount:2},fakeFetch)).verified,true);
});

test('refuse le compte token d’un autre propriétaire', async () => {
  const fakeFetch = async () => ({ ok:true, json:async()=>({result:{value:{data:{parsed:{info:{mint:MINT,owner:'11111111111111111111111111111111'}}}}}}) });
  const result = await verifySignature('1'.repeat(64), {mint:MINT,payer:source,recipient:address,destination:address,amount:2}, fakeFetch);
  assert.equal(result.verified, false);
  assert.match(result.reason, /destinataire annoncé/);
});

test('trouve un transfert SPL dans une instruction interne', async () => {
  const replies = [
    { value:{ data:{ parsed:{ info:{ mint:MINT, owner:address } } } } },
    { slot:43,meta:{err:null,innerInstructions:[{instructions:[{parsed:{type:'transferChecked',info:{mint:MINT,source,destination:address,tokenAmount:{uiAmountString:'2'}}}}]}]},transaction:{message:{accountKeys:[{pubkey:source,signer:true}],instructions:[]}} },
    { value:{ data:{ parsed:{ info:{ mint:MINT, owner:source } } } } }
  ];
  const fakeFetch = async () => ({ ok:true, json:async()=>({result:replies.shift()}) });
  assert.equal((await verifySignature('1'.repeat(64),{mint:MINT,payer:source,recipient:address,destination:address,amount:2},fakeFetch)).verified,true);
});

test('refuse une transaction que le payeur annoncé n’a pas signée', async () => {
  const replies = [
    { value:{ data:{ parsed:{ info:{ mint:MINT, owner:address } } } } },
    { slot:44,meta:{err:null},transaction:{message:{accountKeys:[],instructions:[{parsed:{type:'transferChecked',info:{mint:MINT,source,destination:address,tokenAmount:{uiAmountString:'2'}}}}]}} }
  ];
  const fakeFetch = async () => ({ ok:true, json:async()=>({result:replies.shift()}) });
  const result = await verifySignature('1'.repeat(64),{mint:MINT,payer:source,recipient:address,destination:address,amount:2},fakeFetch);
  assert.equal(result.verified,false);
  assert.match(result.reason,/n’a pas signé/);
});
