export const COMMISSION_RATE = 0.03;

const clean = value => String(value ?? '').trim();
const words = value => new Set(clean(value).toLocaleLowerCase('fr').split(/[^\p{L}\p{N}]+/u).filter(word => word.length > 2));

export function matchScore(a, b) {
  const aw = words(a.cherche); const bw = words(b.offre);
  const cw = words(b.cherche); const dw = words(a.offre);
  return [...aw].filter(x => bw.has(x)).length + [...cw].filter(x => dw.has(x)).length;
}

export function suggestions(entries) {
  const pairs = [];
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    const score = matchScore(entries[i], entries[j]);
    if (score) pairs.push({ a: entries[i].id, b: entries[j].id, score });
  }
  return pairs.sort((x, y) => y.score - x.score || `${x.a}:${x.b}`.localeCompare(`${y.a}:${y.b}`));
}

export function commission(value, rate = COMMISSION_RATE) {
  if (!Number.isFinite(value) || value < 0) throw new Error('Valeur invalide');
  return Math.round(value * rate * 100) / 100;
}

export function parsePayment(text) {
  const source = clean(text);
  const match = source.match(/^payer\s+([1-9]\d*(?:[.,]\d+)?)\s+mind\s+(?:à|a)\s+([1-9A-HJ-NP-Za-km-z]{32,44})(?:\s+pour\s+(.+))?$/iu);
  if (!match) return { ok: false, error: 'Forme attendue : payer 10 MIND à <adresse> pour <motif>' };
  return { ok: true, amount: Number(match[1].replace(',', '.')), mint: '2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57', network: 'solana-devnet', recipient: match[2], memo: clean(match[3]) };
}

export function validateProof(proof) {
  const ref = clean(proof);
  return ref.length >= 12 && !/^simulation|exemple|test$/iu.test(ref);
}

export function tokenDelta(transaction, recipient, mint) {
  const meta = transaction?.meta;
  if (!meta || meta.err) return 0;
  const before = new Map((meta.preTokenBalances || [])
    .filter(x => x.mint === mint && x.owner === recipient)
    .map(x => [x.accountIndex, Number(x.uiTokenAmount?.uiAmountString || 0)]));
  return (meta.postTokenBalances || [])
    .filter(x => x.mint === mint && x.owner === recipient)
    .reduce((sum, x) => sum + Number(x.uiTokenAmount?.uiAmountString || 0) - (before.get(x.accountIndex) || 0), 0);
}

export function verifiedDeal({ transaction, recipient, mint, minimum }) {
  const delta = tokenDelta(transaction, recipient, mint);
  return { verified: delta >= minimum, delta, network: 'solana-devnet' };
}
