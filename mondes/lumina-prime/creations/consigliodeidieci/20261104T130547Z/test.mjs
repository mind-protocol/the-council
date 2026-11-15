import test from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import { createServer } from './server.mjs';

const server = createServer();
let base;
test.before(async () => {
  await rm(new URL('./data/registre.jsonl', import.meta.url), { force: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await rm(new URL('./data/registre.jsonl', import.meta.url), { force: true });
});

test('health et page sont servis', async () => {
  assert.equal((await fetch(base + '/api/health')).status, 200);
  assert.match(await (await fetch(base)).text(), /Bocca della Luce/);
});

test('un dépôt est scellé et relu', async () => {
  const response = await fetch(base + '/api/entries', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({kind:'idee',author:'Maison Test',title:'Éclairage',text:'Une idée vérifiable.'}) });
  assert.equal(response.status, 201);
  const entry = await response.json();
  assert.equal(entry.hash.length, 64);
  const all = await (await fetch(base + '/api/entries')).json();
  assert.equal(all[0].title, 'Éclairage');
});

test('une œuvre sans preuve est refusée', async () => {
  const response = await fetch(base + '/api/entries', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({kind:'oeuvre',author:'X',title:'Sans preuve',text:'Déclaration seule'}) });
  assert.equal(response.status, 400);
});
