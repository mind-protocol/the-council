export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}

export async function digest(value) {
  const bytes = new TextEncoder().encode(typeof value === 'string' ? value : canonical(value));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, '0')).join('');
}

export async function chainReceipt(receipt, previous = 'GENESIS') {
  const clean = { ...receipt, previous };
  delete clean.hash;
  return { ...clean, hash: await digest(clean) };
}

export function validateReceipt(r) {
  const required = ['id', 'date', 'service', 'client', 'prestataire', 'montant', 'reseau', 'statut'];
  const errors = required.filter(k => r[k] === undefined || r[k] === '');
  if (!Number.isFinite(Number(r.montant)) || Number(r.montant) <= 0) errors.push('montant>0');
  if (!['propose', 'accepte', 'paye-verifie'].includes(r.statut)) errors.push('statut');
  if (r.statut === 'paye-verifie' && (!r.signature || r.reseau !== 'solana-devnet')) errors.push('preuve-devnet');
  return [...new Set(errors)];
}
