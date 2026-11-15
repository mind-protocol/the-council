import { readFile } from 'node:fs/promises';
import { validateArchive, metrics } from './archive-core.mjs';
const path = process.argv[2];
if (!path) throw new Error('Usage: node scripts/validate.mjs <archive.json>');
const data = JSON.parse(await readFile(path, 'utf8'));
const errors = validateArchive(data);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(JSON.stringify({ valid: true, metrics: metrics(data) }, null, 2));
