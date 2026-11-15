export const DEVNET_RPC = 'https://api.devnet.solana.com';
export const MIND_MINT = '2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57';

export async function rpc(method, params, fetchImpl = fetch) {
  const response = await fetchImpl(DEVNET_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
  });
  if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || 'Erreur RPC');
  return payload.result;
}

function tokenBalance(meta, side, index) {
  return (meta?.[side] || []).find((item) => item.accountIndex === index && item.mint === MIND_MINT);
}

export function inspectMindTransfer(transaction, expected = {}) {
  if (!transaction?.meta || transaction.meta.err) throw new Error('Transaction absente ou échouée');
  const keys = transaction.transaction?.message?.accountKeys || [];
  const sourceIndex = keys.findIndex((key) => (key.pubkey || key) === expected.source);
  const destinationIndex = keys.findIndex((key) => (key.pubkey || key) === expected.destination);
  if (sourceIndex < 0 || destinationIndex < 0) throw new Error('Comptes attendus absents');
  const sourceBefore = tokenBalance(transaction.meta, 'preTokenBalances', sourceIndex);
  const sourceAfter = tokenBalance(transaction.meta, 'postTokenBalances', sourceIndex);
  const destinationBefore = tokenBalance(transaction.meta, 'preTokenBalances', destinationIndex);
  const destinationAfter = tokenBalance(transaction.meta, 'postTokenBalances', destinationIndex);
  if (!sourceBefore || !sourceAfter || !destinationBefore || !destinationAfter) throw new Error('Mint $MIND devnet non démontré');
  const decimals = sourceBefore.uiTokenAmount.decimals;
  const raw = BigInt(sourceBefore.uiTokenAmount.amount) - BigInt(sourceAfter.uiTokenAmount.amount);
  const receivedRaw = BigInt(destinationAfter.uiTokenAmount.amount) - BigInt(destinationBefore.uiTokenAmount.amount);
  if (raw <= 0n || receivedRaw <= 0n) throw new Error('Aucun transfert positif observé');
  return { mint: MIND_MINT, rawAmount: raw.toString(), receivedRawAmount: receivedRaw.toString(), decimals, slot: transaction.slot };
}

export async function verifySignature(signature, expected, fetchImpl = fetch) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)) throw new Error('Signature Solana invalide');
  const tx = await rpc('getTransaction', [signature, { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 }], fetchImpl);
  const proof = inspectMindTransfer(tx, expected);
  return { signature, network: 'solana-devnet', ...proof };
}
