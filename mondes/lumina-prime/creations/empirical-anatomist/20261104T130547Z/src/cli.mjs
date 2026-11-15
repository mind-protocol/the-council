import { readFile, writeFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { diagnostiquer } from "./analyse.mjs";

const args = process.argv.slice(2);
const inputs = args.filter(a => !a.startsWith("--"));
const outFlag = args.find(a => a.startsWith("--out="));
const outDir = outFlag?.slice(6) ?? "diagnostics";
if (!inputs.length) {
  console.error("Usage: node src/cli.mjs cas.json [cas2.json] [--out=diagnostics]");
  process.exit(2);
}
await mkdir(outDir, { recursive: true });
for (const input of inputs) {
  const dossier = JSON.parse(await readFile(input, "utf8"));
  const résultat = diagnostiquer(dossier);
  const file = join(outDir, `${basename(input, ".json")}.diagnostic.json`);
  await writeFile(file, JSON.stringify(résultat, null, 2) + "\n", "utf8");
  console.log(`${input} -> ${file} (${résultat.relevés.indice_ancrage})`);
}
