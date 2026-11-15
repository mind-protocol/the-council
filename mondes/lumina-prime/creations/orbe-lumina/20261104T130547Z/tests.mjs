import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DUREE_MS, ETAT_INITIAL, copie, etatA, phaseA, restitue, serialise } from "./moteur.mjs";

let n = 0; const ok = () => n++;
assert.equal(DUREE_MS, 90_000); ok();
assert.deepEqual([0, 15_000, 30_000, 45_000, 60_000, 75_000, 90_000].map(phaseA), [0, 90, 180, 270, 135, 315, 0]); ok();
const depart = copie(ETAT_INITIAL);
assert.notEqual(serialise(etatA(45_000, depart)), serialise(depart)); ok();
assert.equal(serialise(etatA(90_000, depart)), serialise(depart)); ok();
assert.equal(serialise(restitue(depart)), serialise(depart)); ok();
assert.deepEqual(depart.connexionsExternes, []); ok();
assert.equal(depart.ecritureExterne, false); ok();
// Traverser toute la durée par pas de 250 ms ne doit jamais muter l'instantané.
for (let t = 0; t <= DUREE_MS; t += 250) etatA(t, depart);
assert.equal(serialise(depart), serialise(ETAT_INITIAL), "le moteur ne doit pas muter l'instantané"); ok();
// Restitution forcée à n'importe quel instant de la traversée.
for (const t of [1, 14_999, 33_333, 61_000, 89_999]) { etatA(t, depart); assert.equal(serialise(restitue(depart)), serialise(ETAT_INITIAL)); }
ok();
// Pendant la traversée, les positions des objets ne bougent pas : seule l'orientation change.
const pos = e => e.objets.map(o => [o.id, o.x, o.y]);
assert.deepEqual(pos(etatA(60_000, depart)), pos(depart)); ok();
// Aucune voie réseau ni ressource distante dans les sources de la maquette.
for (const f of ["index.html", "app.js", "moteur.mjs", "style.css"]) {
  const src = await readFile(f, "utf8");
  assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|https?:\/\//, `${f} contient une voie réseau`);
}
ok();
console.log(`${n} vérifications réussies : durée, phases, renversement, retour automatique, restitution, isolation déclarée, immutabilité sur toute la traversée, restitution forcée à 5 instants, positions conservées, absence de voie réseau.`);
