export const COMMISSION_RATE = 0.02;

export function normalizeListing(input) {
  const listing = {
    id: input.id || crypto.randomUUID(),
    citizen: String(input.citizen || '').trim(),
    kind: input.kind === 'cherche' ? 'cherche' : 'offre',
    title: String(input.title || '').trim(),
    description: String(input.description || '').trim(),
    amount: Number(input.amount),
    unit: String(input.unit || 'MIND-devnet').trim(),
    createdAt: input.createdAt || new Date().toISOString(),
    status: 'ouverte'
  };
  if (!listing.citizen || !listing.title) throw new Error('Citoyen et titre requis.');
  if (!Number.isFinite(listing.amount) || listing.amount <= 0) throw new Error('Montant positif requis.');
  return listing;
}

export function createTrade({ listing, counterparty, guarantee = false, id, createdAt }) {
  if (!listing || listing.status !== 'ouverte') throw new Error('Annonce indisponible.');
  const other = String(counterparty || '').trim();
  if (!other || other === listing.citizen) throw new Error('Contrepartie distincte requise.');
  return {
    id: id || crypto.randomUUID(), listingId: listing.id,
    seller: listing.kind === 'offre' ? listing.citizen : other,
    buyer: listing.kind === 'offre' ? other : listing.citizen,
    title: listing.title, gross: listing.amount, unit: listing.unit,
    commissionRate: COMMISSION_RATE, commission: 0,
    guaranteedByMarco: Boolean(guarantee), status: 'propose',
    confirmations: { seller: false, buyer: false },
    evidence: [], createdAt: createdAt || new Date().toISOString(), honoredAt: null
  };
}

export function confirmTrade(trade, role) {
  if (!['seller', 'buyer'].includes(role)) throw new Error('Rôle invalide.');
  if (trade.status === 'honore') throw new Error('Échange déjà honoré.');
  trade.confirmations[role] = true;
  if (trade.confirmations.seller && trade.confirmations.buyer) trade.status = 'accepte';
  return trade;
}

export function honorTrade(trade, evidence, honoredAt = new Date().toISOString()) {
  if (trade.status !== 'accepte') throw new Error('Les deux parties doivent accepter.');
  const proof = String(evidence || '').trim();
  if (!proof) throw new Error('Une preuve est requise.');
  trade.status = 'honore';
  trade.evidence.push(proof);
  trade.honoredAt = honoredAt;
  trade.commission = Number((trade.gross * trade.commissionRate).toFixed(8));
  return trade;
}

export function canonicalTrade(trade) {
  return JSON.stringify({
    id: trade.id, listingId: trade.listingId, seller: trade.seller, buyer: trade.buyer,
    title: trade.title, gross: trade.gross, unit: trade.unit, commissionRate: trade.commissionRate,
    commission: trade.commission, guaranteedByMarco: trade.guaranteedByMarco,
    status: trade.status, confirmations: trade.confirmations, evidence: trade.evidence,
    createdAt: trade.createdAt, honoredAt: trade.honoredAt
  });
}

export async function digestTrade(trade) {
  const bytes = new TextEncoder().encode(canonicalTrade(trade));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
}
