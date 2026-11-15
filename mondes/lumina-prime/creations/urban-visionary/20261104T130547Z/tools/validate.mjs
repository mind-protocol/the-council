import { readFile } from 'node:fs/promises';
import { analyse, validate } from '../lib/atlas.mjs';
const data = JSON.parse(await readFile(new URL('../data/atlas.json', import.meta.url), 'utf8'));
const errors = validate(data);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(JSON.stringify({ valide: true, ...analyse(data) }, null, 2));
