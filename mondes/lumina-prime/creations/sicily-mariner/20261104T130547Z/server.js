import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendEntry, readLedger, validateCommitment, verify } from './lib/ledger.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const ledgerFile = join(root, 'data', 'ledger.jsonl');
const port = Number(process.env.PORT || 4173);
const json = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); };
const body = async req => { const chunks=[]; for await (const c of req) chunks.push(c); return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === '/api/ledger' && req.method === 'GET') {
      const entries = await readLedger(ledgerFile); return json(res, 200, { entries, verification: verify(entries) });
    }
    if (url.pathname === '/api/commitments' && req.method === 'POST') {
      return json(res, 201, await appendEntry(ledgerFile, validateCommitment(await body(req))));
    }
    if (url.pathname.startsWith('/api/commitments/') && url.pathname.endsWith('/settle') && req.method === 'POST') {
      const id = url.pathname.split('/')[3], payload = await body(req);
      const entries = await readLedger(ledgerFile);
      if (!entries.some(e => e.type === 'commitment' && e.id === id)) return json(res, 404, { error: 'Engagement inconnu' });
      if (!['kept','broken'].includes(payload.outcome)) throw new Error('Issue attendue: kept ou broken');
      const evidence = String(payload.evidence || '').trim();
      if (!evidence) throw new Error('Une preuve ou observation est requise');
      return json(res, 201, await appendEntry(ledgerFile, { type: 'settlement', commitmentId: id, outcome: payload.outcome, evidence }));
    }
    const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!['index.html','app.js','style.css'].includes(path)) return json(res, 404, { error: 'Introuvable' });
    const content = await readFile(join(root, 'public', path));
    const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8' };
    res.writeHead(200, { 'content-type': types[extname(path)] }); res.end(content);
  } catch (error) { json(res, 400, { error: error.message }); }
}).listen(port, '127.0.0.1', () => console.log(`Grand Livre: http://127.0.0.1:${port}`));
