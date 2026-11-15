import test from 'node:test'; import assert from 'node:assert/strict';
import { inspectMindTransfer, MIND_MINT } from '../lib/solana.mjs';
const tx={slot:42,transaction:{message:{accountKeys:['source','destination']}},meta:{err:null,preTokenBalances:[{accountIndex:0,mint:MIND_MINT,uiTokenAmount:{amount:'15000000',decimals:6}},{accountIndex:1,mint:MIND_MINT,uiTokenAmount:{amount:'2000000',decimals:6}}],postTokenBalances:[{accountIndex:0,mint:MIND_MINT,uiTokenAmount:{amount:'5000000',decimals:6}},{accountIndex:1,mint:MIND_MINT,uiTokenAmount:{amount:'12000000',decimals:6}}]}};
test('constate un transfert de 10 MIND du mint exact',()=>{assert.deepEqual(inspectMindTransfer(tx,{source:'source',destination:'destination'}),{mint:MIND_MINT,rawAmount:'10000000',receivedRawAmount:'10000000',decimals:6,slot:42});});
test('refuse un compte absent',()=>{assert.throws(()=>inspectMindTransfer(tx,{source:'source',destination:'inconnu'}),/absents/);});
test('refuse une transaction échouée',()=>{assert.throws(()=>inspectMindTransfer({...tx,meta:{...tx.meta,err:{code:1}}},{source:'source',destination:'destination'}),/échouée/);});
