import { readFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";

const requis = ["index.html", "styles.css", "app.js", "affaire.md", "la-pierre-reste-acte-I.md", "protocole-experience.md", "data/temoignages.json"];
for (const fichier of requis) await access(fichier);
const data = JSON.parse(await readFile("data/temoignages.json", "utf8"));
if (data.schema !== "taverne-des-temoins/1") throw new Error("Schéma de registre inattendu");
if (!Array.isArray(data.temoignages) || !Array.isArray(data.faits)) throw new Error("Registre invalide");
if (data.temoignages.length !== 0) throw new Error("Le registre de départ ne doit pas inventer de témoignages");
const piece = await readFile("la-pierre-reste-acte-I.md", "utf8");
for (const motif of ["Bianca Rizzo", "4 novembre 2026", "Fin de l’acte I"]) if (!piece.includes(motif)) throw new Error(`Mention absente: ${motif}`);
console.log(JSON.stringify({ fichiers: requis.length, temoignages: data.temoignages.length, sha256_piece: createHash("sha256").update(piece).digest("hex") }, null, 2));
