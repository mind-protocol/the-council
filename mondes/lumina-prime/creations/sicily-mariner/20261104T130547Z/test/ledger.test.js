import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendEntry, readLedger, verify } from '../lib/ledger.js';

test('append-only chain verifies and detects tampering', async () => {
  const dir=await mkdtemp(join(tmpdir(),'grand-livre-')), file=join(dir,'ledger.jsonl');
  await appendEntry(file,{type:'commitment',parties:['A','B'],object:'livrer',terms:'un objet',dueAt:'2042-01-03T00:00:00.000Z'});
  await appendEntry(file,{type:'settlement',commitmentId:'x',outcome:'kept',evidence:'preuve'});
  const entries=await readLedger(file); assert.equal(verify(entries).ok,true); entries[0].terms='mensonge'; assert.equal(verify(entries).ok,false);
  assert.match(await readFile(file,'utf8'),/"previousHash"/);
});
