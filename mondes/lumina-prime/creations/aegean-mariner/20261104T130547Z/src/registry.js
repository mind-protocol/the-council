import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const CHARTER_VERSION = 'port-libre/1';
export const RELIEF_RATE = 0.05;

const stable = (value) => JSON.stringify(value, Object.keys(value).sort());
export const digest = (entry) => createHash('sha256').update(stable(entry)).digest('hex');

export async function loadLedger(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

export async function saveLedger(path, ledger) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(ledger, null, 2) + '\n');
}

export function appendEntry(ledger, payload) {
  const base = {
    sequence: ledger.length + 1,
    previous_hash: ledger.at(-1)?.hash ?? null,
    ...payload
  };
  const entry = { ...base, hash: digest(base) };
  ledger.push(entry);
  return entry;
}

export function sign(ledger, { citizen, name, at = new Date().toISOString() }) {
  if (!citizen || !name) throw new Error('citizen et name sont requis');
  if (ledger.some((e) => e.type === 'signature' && e.citizen === citizen)) {
    throw new Error(`${citizen} a déjà signé`);
  }
  return appendEntry(ledger, { type: 'signature', citizen, name, charter: CHARTER_VERSION, at });
}

const isSigner = (ledger, citizen) => ledger.some((e) => e.type === 'signature' && e.citizen === citizen);

export function trade(ledger, input) {
  const { from, to, cargo, value, unit = 'MIND-test', proof, at = new Date().toISOString() } = input;
  if (![from, to].every((id) => isSigner(ledger, id))) throw new Error('les deux parties doivent signer la Charte');
  if (!cargo || !proof) throw new Error('cargo et proof sont requis');
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) throw new Error('value doit être positive ou nulle');
  const relief = Math.round(numeric * RELIEF_RATE * 1e8) / 1e8;
  const story = numeric === 0
    ? `Un vent libre porte « ${cargo} » de ${from} vers ${to}. ${to} gagne un savoir; ${from} gagne une route ouverte.`
    : `Sous un vent compté, ${from} remet « ${cargo} » à ${to}. L'un gagne ${numeric} ${unit}, l'autre la cargaison; ${relief} ${unit} prennent la route du secours.`;
  return appendEntry(ledger, { type: 'trade', from, to, cargo, value: numeric, unit, relief, proof, story, at });
}

export function verify(ledger) {
  const errors = [];
  ledger.forEach((entry, index) => {
    const { hash, ...base } = entry;
    if (entry.sequence !== index + 1) errors.push(`séquence invalide à ${index + 1}`);
    if (entry.previous_hash !== (ledger[index - 1]?.hash ?? null)) errors.push(`chaîne rompue à ${index + 1}`);
    if (digest(base) !== hash) errors.push(`hachage invalide à ${index + 1}`);
  });
  return { ok: errors.length === 0, entries: ledger.length, errors };
}

export function summary(ledger) {
  return {
    signatures: ledger.filter((e) => e.type === 'signature').length,
    trades: ledger.filter((e) => e.type === 'trade').length,
    relief: ledger.filter((e) => e.type === 'trade').reduce((n, e) => n + e.relief, 0)
  };
}
