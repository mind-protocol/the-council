import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const source = new URL('../prediction.json', import.meta.url);
const target = new URL('../prediction.sha256', import.meta.url);
const bytes = await readFile(source);
const hash = createHash('sha256').update(bytes).digest('hex');
await writeFile(target, `${hash}  prediction.json\n`, 'utf8');
console.log(hash);
