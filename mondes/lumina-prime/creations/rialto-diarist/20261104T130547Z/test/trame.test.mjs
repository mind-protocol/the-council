import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../src/trame.mjs';

test('construit le graphe de démonstration et détecte blocage, orphelin et complément', async () => {
  const out = await mkdtemp(join(tmpdir(), 'trame-'));
  const g = await build('data/projets.demo.json', out);
  assert.equal(g.summary.projects, 3);
  assert.deepEqual(g.blocked, ['place-lisible']);
  assert.ok(g.orphans.includes('capteurs-core'));
  assert.deepEqual(g.complements, [{need:'visualisation', projects:['jardin-signaux','place-lisible']}]);
  assert.equal(JSON.parse(await readFile(join(out, 'graphe.json'))).schema_version, 'la-trame-graph/0.1');
});
