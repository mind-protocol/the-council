import test from 'node:test';import assert from 'node:assert/strict';import { analyse,validate } from '../lib/atlas.mjs';
const base={citoyens:[{id:'a'},{id:'b'},{id:'c'}],projets:[],flux:[{id:'1',type:'besoin',ressource:'x',citoyen:'a',source:'s'},{id:'2',type:'besoin',ressource:'x',citoyen:'b',source:'s'}],echanges:[]};
test('détecte un goulet après deux demandes sans offre',()=>assert.deepEqual(analyse(base).goulets,[{ressource:'x',demandes:2}]));
test('une offre supprime le goulet et crée des alliances',()=>{const d=structuredClone(base);d.flux.push({id:'3',type:'offre',ressource:'x',citoyen:'c',source:'s'});assert.equal(analyse(d).goulets.length,0);assert.equal(analyse(d).alliances.length,2)});
test('un règlement sans preuve est rejeté',()=>{const d=structuredClone(base);d.echanges=[{id:'e',statut:'regle'}];assert.match(validate(d).join(),/preuve/);assert.equal(analyse(d).circulationProuvee.length,0)});
