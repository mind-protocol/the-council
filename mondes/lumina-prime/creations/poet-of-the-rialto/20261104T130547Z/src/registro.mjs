import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entriesPath = resolve(root, 'data', 'strophes.json');
const outDir = resolve(root, 'dist');

export function canonical(entry) {
  return JSON.stringify({ id: entry.id, auteur: entry.auteur, texte: entry.texte });
}

export function fingerprint(entry) {
  return createHash('sha256').update(canonical(entry), 'utf8').digest('hex');
}

export function validate(entries) {
  if (!Array.isArray(entries) || entries.length === 0) throw new Error('Le registre doit contenir au moins une strophe.');
  const ids = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') throw new Error('Entrée invalide.');
    for (const field of ['id', 'auteur', 'texte']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) throw new Error(`Champ ${field} manquant.`);
    }
    if (entry.consentement !== true) throw new Error(`Consentement absent pour ${entry.id}.`);
    if (ids.has(entry.id)) throw new Error(`Identifiant doublé : ${entry.id}.`);
    ids.add(entry.id);
  }
}

export function compile(entries) {
  validate(entries);
  const strophes = entries.map((entry) => ({
    id: entry.id,
    auteur: entry.auteur,
    texte: entry.texte,
    sha256: fingerprint(entry)
  }));
  const poem = strophes.map((s) => `${s.texte}\n— ${s.auteur} [${s.sha256.slice(0, 12)}]`).join('\n\n');
  const manifest = {
    format: 'registro-cantante/1',
    algorithme: 'sha256',
    strophes,
    empreinte_recueil: createHash('sha256').update(strophes.map((s) => s.sha256).join('\n')).digest('hex')
  };
  return { poem, manifest };
}

export function verify(entries, manifest) {
  const rebuilt = compile(entries).manifest;
  const expected = JSON.stringify(rebuilt);
  const actual = JSON.stringify(manifest);
  if (expected !== actual) throw new Error('Échec : le recueil ou son manifeste a été modifié.');
  return { ok: true, strophes: entries.length, empreinte: rebuilt.empreinte_recueil };
}

async function loadJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function build() {
  const entries = await loadJson(entriesPath);
  const { poem, manifest } = compile(entries);
  await mkdir(outDir, { recursive: true });
  await writeFile(resolve(outDir, 'poeme.txt'), `${poem}\n`, 'utf8');
  await writeFile(resolve(outDir, 'manifeste.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ action: 'build', strophes: entries.length, empreinte: manifest.empreinte_recueil, sorties: ['dist/poeme.txt', 'dist/manifeste.json'] }));
}

async function verifyFiles() {
  const result = verify(await loadJson(entriesPath), await loadJson(resolve(outDir, 'manifeste.json')));
  console.log(JSON.stringify({ action: 'verify', ...result }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const command = process.argv[2] || 'build';
  if (command === 'build') await build();
  else if (command === 'verify') await verifyFiles();
  else throw new Error(`Commande inconnue : ${command}`);
}
