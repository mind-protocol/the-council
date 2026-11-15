import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { verifierRegistre } from '../cloche.mjs';

test('inscription, chaînage et détection de falsification', async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'cloche-'));
  const registre = join(dossier, 'registre.json');
  await writeFile(registre, JSON.stringify({version:1, nom:'Test', ouvrages:[]}));
  const lancer = (titre) => spawnSync(process.execPath, ['cloche.mjs','inscrire','--titre',titre,'--auteur','Artisan','--preuve','https://example.invalid/preuve','--description','Ouvrage de test'], {cwd:process.cwd(), env:{...process.env,CLOCHE_REGISTRE:registre}, encoding:'utf8'});
  assert.equal(lancer('Premier').status, 0);
  assert.equal(lancer('Second').status, 0);
  const donnees = JSON.parse(await readFile(registre, 'utf8'));
  assert.deepEqual(verifierRegistre(donnees), []);
  assert.equal(donnees.ouvrages[1].precedente, donnees.ouvrages[0].empreinte);
  donnees.ouvrages[0].titre = 'Falsifié';
  assert.match(verifierRegistre(donnees).join(' '), /empreinte invalide/);
});
