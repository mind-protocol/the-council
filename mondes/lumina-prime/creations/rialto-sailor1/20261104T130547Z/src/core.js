import { createHash, randomUUID } from 'node:crypto';

export const DEVNET = 'https://api.devnet.solana.com';
export const MINT = '2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57';

export function parsePayment(text) {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  const match = cleaned.match(/^(?:payer|paie|envoie)\s+([0-9]+(?:[.,][0-9]+)?)\s+\$?mind\s+(?:à|a|vers)\s+([1-9A-HJ-NP-Za-km-z]{32,44})(?:\s+pour\s+(.+))?$/i);
  if (!match) throw new Error('Forme attendue : payer 2 MIND à <adresse> pour <motif>');
  const amount = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Le montant doit être positif.');
  return { amount, recipient: match[2], purpose: match[3]?.trim() || 'sans motif déclaré' };
}

export function createIntent(text, payer, now = new Date()) {
  const parsed = parsePayment(text);
  const body = { id: randomUUID(), network: 'solana-devnet', mint: MINT, payer, ...parsed, created_at: now.toISOString(), status: 'proposed' };
  return { ...body, digest: createHash('sha256').update(JSON.stringify(body)).digest('hex') };
}

export function summarize(entries) {
  return entries.reduce((a, e) => {
    a[e.status] = (a[e.status] || 0) + 1;
    if (e.status === 'verified') a.verified_volume += e.amount;
    return a;
  }, { verified_volume: 0 });
}

export async function rpc(method, params, fetchImpl = fetch) {
  const response = await fetchImpl(DEVNET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error(`RPC: ${data.error.message}`);
  return data.result;
}

export async function verifySignature(signature, expected, fetchImpl = fetch) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)) throw new Error('Signature Solana invalide.');
  if (!expected.recipient) throw new Error('Le propriétaire destinataire attendu est obligatoire.');
  const account = await rpc('getAccountInfo', [expected.destination, { encoding: 'jsonParsed', commitment: 'confirmed' }], fetchImpl);
  const tokenInfo = account?.value?.data?.parsed?.info;
  if (!tokenInfo) return { verified: false, reason: 'compte token destinataire absent ou illisible' };
  if (tokenInfo.mint !== expected.mint || tokenInfo.owner !== expected.recipient) {
    return { verified: false, reason: 'le compte token ne correspond pas au mint ou au destinataire annoncé' };
  }
  const tx = await rpc('getTransaction', [signature, { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 }], fetchImpl);
  if (!tx) return { verified: false, reason: 'transaction absente ou non confirmée' };
  if (tx.meta?.err) return { verified: false, reason: 'transaction en échec' };
  const instructions = [
    ...(tx.transaction?.message?.instructions || []),
    ...(tx.meta?.innerInstructions || []).flatMap(group => group.instructions || [])
  ];
  const transfer = instructions.find(i => i.parsed?.type === 'transferChecked' &&
    i.parsed.info?.mint === expected.mint && i.parsed.info?.destination === expected.destination &&
    Number(i.parsed.info?.tokenAmount?.uiAmountString) === expected.amount);
  if (!transfer) return { verified: false, reason: 'mint, destination ou montant différents' };

  const signers = (tx.transaction?.message?.accountKeys || [])
    .filter(key => typeof key === 'object' && key.signer)
    .map(key => key.pubkey);
  if (!signers.includes(expected.payer)) return { verified: false, reason: 'le payeur annoncé n’a pas signé la transaction' };

  const source = transfer.parsed.info?.source;
  const sourceAccount = await rpc('getAccountInfo', [source, { encoding: 'jsonParsed', commitment: 'confirmed' }], fetchImpl);
  const sourceInfo = sourceAccount?.value?.data?.parsed?.info;
  if (!sourceInfo || sourceInfo.mint !== expected.mint || sourceInfo.owner !== expected.payer) {
    return { verified: false, reason: 'le compte source ne correspond pas au payeur annoncé' };
  }
  return { verified: true, slot: tx.slot, signature };
}
