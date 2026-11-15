import { readFile } from 'node:fs/promises';
import { stat } from 'node:fs/promises';
import vm from 'node:vm';

const required = ['index.html','style.css','app.js','affaire.md','la-pierre-reste-acte-I.md','registre-temoins.json','proposition-incitations.md','README.md'];
for (const file of required) await stat(file);

const [affaire, piece, rawRegistry, app] = await Promise.all([
  readFile('affaire.md','utf8'), readFile('la-pierre-reste-acte-I.md','utf8'),
  readFile('registre-temoins.json','utf8'), readFile('app.js','utf8')
]);
const registry = JSON.parse(rawRegistry);
if (!affaire.includes('30 jours') || !affaire.includes('12 témoignages') || !affaire.includes('archive consultable')) throw new Error('Objectifs incomplets');
if (!piece.includes('Bianca Rizzo — tavern_tales') || !piece.includes('4 novembre 2026') || !piece.includes('FIN DE L\'ACTE I')) throw new Error('Signature ou clôture de la pièce absente');
if (registry.temoignages.length !== 0 || registry.statut !== 'ouvert_sans_temoignage_recu') throw new Error('Le registre initial invente un témoignage');
new vm.Script(app, { filename: 'app.js' });
console.log(JSON.stringify({ ok: true, files: required.length, testimoniesInvented: 0, scriptSyntax: 'valid' }));
