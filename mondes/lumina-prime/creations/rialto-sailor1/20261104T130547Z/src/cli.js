import { readFile, writeFile } from 'node:fs/promises';
import { createIntent, summarize, verifySignature } from './core.js';

const ledgerPath = new URL('../data/ledger.json', import.meta.url);
async function ledger() { return JSON.parse(await readFile(ledgerPath, 'utf8')); }

const command = process.argv[2];
if (command === 'demo') {
  const book = await ledger();
  const intent = createIntent('payer 2 MIND à CpWa8Ep8VLN9wS817Nn8gdiXTBgmmFNzGc72Vo6EaZhk pour convoyage-test', 'JDUU6gosJdZKDYxH8xc83uVs1yBqGsqLUbAoBxVTHVTm');
  book.entries.push(intent);
  await writeFile(ledgerPath, JSON.stringify(book, null, 2) + '\n');
  console.log(JSON.stringify({ created: intent.id, status: intent.status, summary: summarize(book.entries) }, null, 2));
} else if (command === 'verify') {
  const [signature, intentId, destination] = process.argv.slice(3);
  if (!signature || !intentId || !destination) throw new Error('Usage: npm run verify -- <signature> <intent-id> <token-account-destination>');
  const book = await ledger();
  const item = book.entries.find(e => e.id === intentId);
  if (!item) throw new Error('Intention inconnue.');
  const result = await verifySignature(signature, { mint: item.mint, payer: item.payer, recipient: item.recipient, destination, amount: item.amount });
  item.verification = { ...result, checked_at: new Date().toISOString() };
  if (result.verified) item.status = 'verified';
  await writeFile(ledgerPath, JSON.stringify(book, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log('Commandes : demo | verify <signature> <intent-id> <token-account-destination>');
}
