import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { DUREE_MS, ETAT_INITIAL, copie, etatA, restitue, serialise } from "./moteur.mjs";

const sha = value => createHash("sha256").update(serialise(value)).digest("hex");
const depart = copie(ETAT_INITIAL);
const renverse = etatA(45_000, depart);
const retour = restitue(depart);

// Journal de traversée : un relevé au début de chaque phase, puis la fin.
const instants = [0, 15_000, 30_000, 45_000, 60_000, 75_000, 89_999, DUREE_MS];
const journal = instants.map(ms => {
  const e = etatA(ms, depart);
  return { ms, angle: e.orientation.angle, gravite: e.orientation.gravite, sha256: sha(e), egal_depart: serialise(e) === serialise(depart) };
});

// Comparatif champ à champ entre deux états.
function aplatit(v, prefixe = "", acc = {}) {
  if (Array.isArray(v)) v.forEach((x, i) => aplatit(x, `${prefixe}[${x && x.id ? x.id : i}]`, acc));
  else if (v && typeof v === "object") for (const k of Object.keys(v).sort()) aplatit(v[k], prefixe ? `${prefixe}.${k}` : k, acc);
  else acc[prefixe] = v;
  return acc;
}
function diff(a, b) {
  const A = aplatit(a), B = aplatit(b);
  return [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()
    .filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k]))
    .map(k => ({ champ: k, avant: A[k], apres: B[k] }));
}
const ecartsMilieu = diff(depart, renverse);
const ecartsRetour = diff(depart, retour);

const rapport = {
  protocole: "instant-renverse/1",
  genere_le: new Date().toISOString(),
  duree_cible_ms: DUREE_MS,
  execution: "simulation déterministe hors temps réel",
  hash_depart_sha256: sha(depart),
  hash_milieu_sha256: sha(renverse),
  hash_retour_sha256: sha(retour),
  retour_identique: serialise(depart) === serialise(retour),
  milieu_distinct: serialise(depart) !== serialise(renverse),
  ecarts_depart_milieu: ecartsMilieu.length,
  ecarts_depart_retour: ecartsRetour.length,
  connexions_externes_depart: depart.connexionsExternes.length,
  ecriture_externe: depart.ecritureExterne,
  journal,
  limites: [
    "Prouve la restitution de l'état logiciel déclaré, pas celle du Bassin réel.",
    "L'absence de connexions est une propriété de cette maquette statique, pas un audit réseau municipal.",
    "Aucun coût énergétique ou urbain réel n'a été mesuré."
  ]
};

const ligne = d => `| \`${d.champ}\` | ${JSON.stringify(d.avant)} | ${JSON.stringify(d.apres)} |`;
const comparatif = `# Comparatif avant / pendant / après — L'Instant Renversé

Généré par \`npm run preuve\` le ${rapport.genere_le}. Ne pas éditer à la main.

## Empreintes SHA-256 (état sérialisé, clés triées)

| Moment | Empreinte |
|---|---|
| Départ (t = 0) | \`${rapport.hash_depart_sha256}\` |
| Milieu (t = 45 s, 270°) | \`${rapport.hash_milieu_sha256}\` |
| Retour (t ≥ 90 s) | \`${rapport.hash_retour_sha256}\` |

Retour identique au départ : **${rapport.retour_identique ? "oui" : "NON"}**.

## Départ → milieu : ${ecartsMilieu.length} champ(s) différent(s)

| Champ | Départ | Milieu |
|---|---|---|
${ecartsMilieu.map(ligne).join("\n")}

## Départ → retour : ${ecartsRetour.length} champ(s) différent(s)

${ecartsRetour.length ? "| Champ | Départ | Retour |\n|---|---|---|\n" + ecartsRetour.map(ligne).join("\n") : "Aucun écart."}

## Journal de traversée

| t (ms) | Angle | Gravité | Égal au départ | Empreinte (16 premiers) |
|---|---|---|---|---|
${journal.map(j => `| ${j.ms} | ${j.angle}° | ${j.gravite} | ${j.egal_depart ? "oui" : "non"} | \`${j.sha256.slice(0, 16)}\` |`).join("\n")}

## Portée

${rapport.limites.map(l => "- " + l).join("\n")}
`;

await mkdir("preuves", { recursive: true });
await writeFile("preuves/etat-depart.json", JSON.stringify(depart, null, 2) + "\n");
await writeFile("preuves/etat-renverse.json", JSON.stringify(renverse, null, 2) + "\n");
await writeFile("preuves/etat-retour.json", JSON.stringify(retour, null, 2) + "\n");
await writeFile("preuves/rapport.json", JSON.stringify(rapport, null, 2) + "\n");
await writeFile("preuves/comparatif.md", comparatif);
console.log(`preuves régénérées — retour identique: ${rapport.retour_identique}, écarts milieu: ${ecartsMilieu.length}, écarts retour: ${ecartsRetour.length}`);
