import test from "node:test";
import assert from "node:assert/strict";
import { calculerConfiance, creerDossier } from "../lib/equation.mjs";

test("l'absence de données ne fabrique pas de confiance", () => {
  assert.equal(calculerConfiance({}).score, 0);
});

test("une tenue et un risque donnent un résultat reproductible", () => {
  assert.deepEqual(calculerConfiance({ promesses: 2, tenues: 1, risques: 1 }), {
    score: 0.5644, fiabilite: 0.3333, coefficientRisque: 1.6931, version: "equation-1/0.1"
  });
});

test("une tenue sans promesse observée est rejetée", () => {
  assert.throws(() => calculerConfiance({ promesses: 0, tenues: 1 }), /dépasser/);
});

test("un dossier exige consentement et sources", () => {
  assert.throws(() => creerDossier({ sujet: "Nova", observateur: "Sofia", consentement: false }), /consentement/);
  assert.throws(() => creerDossier({ sujet: "Nova", observateur: "Sofia", consentement: true, observations: [{ type: "promesse", description: "Répondre" }] }), /source/);
});
