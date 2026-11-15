import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const prediction = await readFile(new URL('../prediction.json', import.meta.url));
const seal = (await readFile(new URL('../prediction.sha256', import.meta.url), 'utf8')).trim().split(/\s+/)[0];
const actual = createHash('sha256').update(prediction).digest('hex');
if (actual !== seal) throw new Error(`Sceau invalide: attendu ${seal}, calcule ${actual}`);
const parsed = JSON.parse(prediction);
if (Date.parse(parsed.deadline) <= Date.parse(parsed.issued_at)) throw new Error('Echeance invalide');
console.log(JSON.stringify({ ok: true, sha256: actual, deadline: parsed.deadline }));
