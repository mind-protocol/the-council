import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, fingerprint, verify } from '../src/registro.mjs';

const entry = { id: 'a', auteur: 'A', texte: 'Une strophe.', consentement: true };

test('la compilation est déterministe et vérifiable', () => {
  const first = compile([entry]);
  const second = compile([entry]);
  assert.deepEqual(first, second);
  assert.equal(verify([entry], first.manifest).ok, true);
});

test('une altération est détectée', () => {
  const { manifest } = compile([entry]);
  assert.throws(() => verify([{ ...entry, texte: 'Strophe changée.' }], manifest), /modifié/);
});

test('une contribution sans consentement est refusée', () => {
  assert.throws(() => compile([{ ...entry, consentement: false }]), /Consentement/);
});

test('l’empreinte dépend de l’identité, de l’auteur et du texte', () => {
  assert.notEqual(fingerprint(entry), fingerprint({ ...entry, auteur: 'B' }));
});
