import { resolve } from 'node:path';
import { appendFile, readFile } from 'node:fs/promises';
import { loadLedger, saveLedger, sign, trade, verify, summary } from './registry.js';

const ledgerPath = resolve('data/ledger.json');
const command = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).map((arg) => {
  const [key, ...rest] = arg.replace(/^--/, '').split('='); return [key, rest.join('=')];
}));
const ledger = await loadLedger(ledgerPath);

if (command === 'init') {
  if (ledger.length) throw new Error('registre déjà initialisé');
  sign(ledger, { citizen: 'aegean_mariner', name: 'Filippo Malipiero', at: '2042-01-01T00:00:00.000Z' });
  sign(ledger, { citizen: 'port-libre-public', name: 'Domaine public du Port Libre', at: '2042-01-01T00:01:00.000Z' });
  trade(ledger, { from: 'aegean_mariner', to: 'port-libre-public', cargo: 'Portulan ouvert des routes de l’Est', value: 0, unit: 'MIND-test', proof: 'data/portulan.json', at: '2042-01-01T00:02:00.000Z' });
  await saveLedger(ledgerPath, ledger);
  console.log(JSON.stringify({ initialized: true, ...summary(ledger), verification: verify(ledger) }, null, 2));
} else if (command === 'sign') {
  sign(ledger, { citizen: args.citizen, name: args.name }); await saveLedger(ledgerPath, ledger); console.log(JSON.stringify(ledger.at(-1), null, 2));
} else if (command === 'trade') {
  trade(ledger, args); await saveLedger(ledgerPath, ledger); await appendFile(resolve('data/carte-des-vents.md'), `\n- ${ledger.at(-1).story}\n`); console.log(JSON.stringify(ledger.at(-1), null, 2));
} else if (command === 'verify') {
  const result = verify(ledger); console.log(JSON.stringify({ ...result, ...summary(ledger) }, null, 2)); process.exitCode = result.ok ? 0 : 1;
} else if (command === 'export') {
  console.log(await readFile(ledgerPath, 'utf8'));
} else {
  console.log('Commandes: init | sign --citizen=id --name=Nom | trade --from=id --to=id --cargo=... --value=10 --proof=txid-ou-chemin | verify | export');
}
