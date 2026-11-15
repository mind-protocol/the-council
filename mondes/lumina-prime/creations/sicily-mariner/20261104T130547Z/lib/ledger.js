import { createHash, randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const GENESIS = '0'.repeat(64);

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}

export function digest(entry) {
  const unsigned = { ...entry };
  delete unsigned.hash;
  return createHash('sha256').update(canonical(unsigned)).digest('hex');
}

export async function readLedger(file) {
  try {
    const raw = await readFile(file, 'utf8');
    return raw.split(/\r?\n/).filter(Boolean).map((line, i) => {
      try { return JSON.parse(line); } catch { throw new Error(`Ligne ${i + 1}: JSON invalide`); }
    });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function verify(entries) {
  let previous = GENESIS;
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.sequence !== i + 1) return { ok: false, error: `Séquence brisée à ${i + 1}` };
    if (entry.previousHash !== previous) return { ok: false, error: `Chaîne brisée à ${i + 1}` };
    if (entry.hash !== digest(entry)) return { ok: false, error: `Hachage invalide à ${i + 1}` };
    previous = entry.hash;
  }
  return { ok: true, count: entries.length, head: previous };
}

export async function appendEntry(file, data, now = new Date()) {
  const entries = await readLedger(file);
  const check = verify(entries);
  if (!check.ok) throw new Error(`Refus d'écrire: ${check.error}`);
  const entry = {
    sequence: entries.length + 1,
    id: data.id || randomUUID(),
    recordedAt: now.toISOString(),
    previousHash: entries.at(-1)?.hash || GENESIS,
    ...data
  };
  entry.hash = digest(entry);
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, `${JSON.stringify(entry)}\n`, 'utf8');
  return entry;
}

export function validateCommitment(body) {
  const required = ['parties', 'object', 'terms', 'dueAt'];
  for (const key of required) if (!body[key] || (Array.isArray(body[key]) && body[key].length < 2)) throw new Error(`Champ requis: ${key}`);
  if (!Array.isArray(body.parties)) throw new Error('parties doit être une liste');
  if (Number.isNaN(Date.parse(body.dueAt))) throw new Error('Échéance invalide');
  return { type: 'commitment', parties: body.parties.map(String), object: String(body.object), terms: String(body.terms), dueAt: new Date(body.dueAt).toISOString(), consentToPublish: body.consentToPublish === true };
}
