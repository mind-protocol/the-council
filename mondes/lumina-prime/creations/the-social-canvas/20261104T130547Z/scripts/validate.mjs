import { readFile } from 'node:fs/promises';

const required = ['index.html', 'styles.css', 'app.js', 'data/citizens.json', 'docs/vision.md', 'docs/proposition-financement.md'];
for (const file of required) {
  const content = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
  if (!content.trim()) throw new Error(`${file} est vide`);
}

const people = JSON.parse(await readFile(new URL('../data/citizens.json', import.meta.url), 'utf8'));
if (people.length < 2) throw new Error('Deux portraits au minimum sont requis');
for (const person of people) {
  for (const key of ['id', 'name', 'motto', 'traits', 'palette', 'acts']) {
    if (!(key in person)) throw new Error(`${person.id ?? 'portrait'} : champ ${key} absent`);
  }
  if (person.palette.length < 3) throw new Error(`${person.id} : palette insuffisante`);
  for (const act of person.acts) {
    if (!act.label || !act.source || typeof act.verified !== 'boolean') throw new Error(`${person.id} : preuve mal formée`);
  }
}

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
if (!app.includes("fetch('data/citizens.json')")) throw new Error('La galerie ne charge pas son jeu de données');
console.log(JSON.stringify({ ok: true, portraits: people.length, preuves_verifiees: people.flatMap((p) => p.acts).filter((a) => a.verified).length }));
