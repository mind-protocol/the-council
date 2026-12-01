// Les dés de l'arbitre.
//   node outils/de.mjs 2d6 "tour 3 — assaut de la porte du Roi"
//   node outils/de.mjs 1d6+1 "propagation du feu vers Culpucier"
// Tire avec le générateur cryptographique du système, affiche le résultat et l'ajoute à mj/tirages.jsonl.
// Le motif est obligatoire : un dé sans question posée d'avance n'arbitre rien.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [formule, ...reste] = process.argv.slice(2);
const motif = reste.join(' ').trim();
const m = /^(\d{1,2})d(\d{1,3})([+-]\d{1,3})?$/i.exec(formule || '');

if (!m || !motif) {
  console.error('Usage : node outils/de.mjs <N>d<F>[+M] "<motif>"   (ex. 2d6 "tour 3 — moral du Guet, porte du Roi")');
  process.exit(2);
}

const n = Number(m[1]);
const faces = Number(m[2]);
const mod = Number(m[3] || 0);
if (n < 1 || faces < 2) {
  console.error('Il faut au moins un dé, et au moins deux faces.');
  process.exit(2);
}

const des = Array.from({ length: n }, () => crypto.randomInt(1, faces + 1));
const total = des.reduce((a, b) => a + b, 0) + mod;
const ligne = { quand: new Date().toISOString(), formule: formule.toLowerCase(), des, modificateur: mod, total, motif };

fs.mkdirSync(path.join(RACINE, 'mj'), { recursive: true });
fs.appendFileSync(path.join(RACINE, 'mj', 'tirages.jsonl'), JSON.stringify(ligne) + '\n');

console.log(`${ligne.formule} → [${des.join(', ')}]${mod ? (mod > 0 ? ' +' : ' ') + mod : ''} = ${total}   (${motif})`);
