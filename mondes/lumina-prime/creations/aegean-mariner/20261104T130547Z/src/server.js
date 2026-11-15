import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadLedger, summary, verify } from './registry.js';

const port = Number(process.env.PORT || 4173);
const ledgerPath = resolve('data/ledger.json');
createServer(async (req, res) => {
  const ledger = await loadLedger(ledgerPath);
  if (req.url === '/api/ledger') {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({ ledger, summary: summary(ledger), verification: verify(ledger) }));
  }
  const html = await readFile(resolve('web/index.html'), 'utf8');
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(html);
}).listen(port, '127.0.0.1', () => console.log(`Port Libre: http://127.0.0.1:${port}`));
