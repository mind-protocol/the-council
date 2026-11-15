import test from "node:test";
import assert from "node:assert/strict";
import { analyseText, diagnostiquer } from "../src/analyse.mjs";

test("compte les traces concrètes", () => {
  const r = analyseText("Alessandro a écrit 2 fichiers le 2042-01-03 et exécuté 3 tests.");
  assert.ok(r.noms.includes("Alessandro"));
  assert.ok(r.dates.includes("2042-01-03"));
  assert.ok(r.objets.includes("fichiers"));
  assert.ok(r.actes >= 2);
});

test("une promesse seule reste peu ancrée", () => {
  const r = analyseText("Je voudrais bientôt bâtir une innovation magnifique et souhaite une transformation.");
  assert.ok(r.indice_ancrage < 0.35);
});

test("refuse la publication sans preuve de consentement", () => {
  const r = diagnostiquer({ titre: "cas", texte: "un test", consentement: { publication: true } });
  assert.equal(r.consentement.statut, "non publiable");
});

test("ne confond pas les déterminants initiaux avec des noms", () => {
  const r = analyseText("Cette méthode existe. Aucun paiement n'est affirmé.");
  assert.deepEqual(r.noms, []);
});
