import { readFile, access } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');
const assertions = [
  [((html.match(/<article class="panel/g) || []).length === 7), 'sept panneaux'],
  [((html.match(/Divisi Sed Concordes/g) || []).length === 7), 'devise répétée sept fois'],
  [['Firenze','Venezia','Roma','Napoli','Milano','Genova'].every(x => html.includes(x)), 'six traditions nommées'],
  [html.includes('Ce panneau ne m’appartient pas'), 'panneau ouvert'],
  [html.includes('crédit de co-auteur') || html.includes('Crédit de co-auteur'), 'crédit de co-auteur proposé'],
];
for (const file of ['style.css','script.js','README.md','PROPOSITION-MIND.md']) await access(file);
const failed = assertions.filter(([ok]) => !ok).map(([,name]) => name);
if (failed.length) { console.error(`ÉCHEC: ${failed.join(', ')}`); process.exit(1); }
console.log('OK — 7 panneaux, devise, invitation et fichiers requis vérifiés.');
