const signature = process.argv[2];
if (!signature) {
  console.error('Usage: node scripts/check-devnet.mjs <signature>');
  process.exit(2);
}
const rpc = 'https://api.devnet.solana.com';
const mint = '2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57';
const response = await fetch(rpc, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }] })
});
if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
const body = await response.json();
if (body.error) throw new Error(body.error.message);
if (!body.result) throw new Error('Transaction absente de Solana devnet');
const text = JSON.stringify(body.result);
const mentionsMint = text.includes(mint);
const ok = body.result.meta?.err === null && mentionsMint;
console.log(JSON.stringify({ ok, network: 'solana-devnet', signature, mint, slot: body.result.slot, confirmed_success: body.result.meta?.err === null, mentions_mint: mentionsMint }, null, 2));
if (!ok) process.exitCode = 1;
