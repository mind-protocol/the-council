import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBook, metrics, validateArchive } from '../scripts/archive-core.mjs';

const base = { version: 1, stories: [], links: [], readings: [] };
test('une archive vide est valide et honnête', () => assert.deepEqual(validateArchive(base), []));
test('un récit sans consentement ne paraît pas dans le livre', () => {
  const data = { ...base, stories: [{ id:'s1', author:'A', title:'Secret', text:'Texte privé', state:'review' }] };
  assert.equal(buildBook(data).includes('Texte privé'), false);
});
test('un récit approuvé exige une date de consentement', () => {
  const data = { ...base, stories: [{ id:'s1', author:'A', title:'R', text:'T', state:'approved', consent:{} }] };
  assert.ok(validateArchive(data).some(e => e.includes('consentement daté')));
});
test('les critères observables comptent seulement des faits établis', () => {
  const data = { version:1, stories:[{ id:'s1', author:'A', title:'R', text:'T', state:'approved', consent:{approvedAt:'2042-01-02'} }], links:[], readings:[{id:'v1',date:'2042-01-03',place:'Place',storyIds:['s1'],status:'planned'}] };
  assert.deepEqual(metrics(data), { collected:1, public:1, establishedLinks:0, publicReadingsHeld:0 });
});
