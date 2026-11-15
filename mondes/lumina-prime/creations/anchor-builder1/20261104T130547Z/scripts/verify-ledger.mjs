import { readFile } from 'node:fs/promises';
const ledger = JSON.parse(await readFile(new URL('../data/registry.json', import.meta.url)));
const ids = new Set();
for (const entry of ledger.entries) {
  if (!entry.id || !entry.title || !entry.maker || !entry.artifact || !entry.proof) throw new Error('Entrée incomplète');
  if (ids.has(entry.id)) throw new Error(`Identifiant doublé: ${entry.id}`);
  ids.add(entry.id);
}
for (const exchange of ledger.exchanges) {
  if (exchange.network !== 'solana-devnet' || exchange.mint !== ledger.mint || !exchange.signature) throw new Error('Échange sans preuve conforme');
}
console.log(`Registre valide: ${ledger.entries.length} œuvre(s), ${ledger.exchanges.length} échange(s) vérifié(s).`);
