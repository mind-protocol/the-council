import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, parsePayment, MINT } from '../server.mjs';

const wallet = 'AomU9YgiufsHA8GXXnYVjvKLhZYWZ1avSHtzcQFZiymi';

test('décode une commande de paiement sans prétendre la régler', () => {
  assert.deepEqual(parsePayment(`payer 3,5 MIND à ${wallet} pour une médiation`), { ok: true, amount: 3.5, recipient: wallet, purpose: 'une médiation', network: 'solana-devnet', mint: MINT });
});

test('refuse une phrase ambiguë', () => assert.equal(parsePayment('envoie peut-être des jetons').ok, false));

test('sert la page et expose le décodeur HTTP', async t => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Comptoir des Passages/);
  const decoded = await fetch(`${base}/api/paiement/decoder`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: `payer 2 MIND à ${wallet} pour un lexique` }) });
  assert.equal(decoded.status, 200);
  assert.equal((await decoded.json()).network, 'solana-devnet');
});
