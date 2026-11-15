import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const privateDir = path.join(root, 'private');
const ledgerFile = path.join(privateDir, 'demandes.json');
const PORT = Number(process.env.PORT || 4173);

export const MINT = '2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57';

export function parsePayment(text) {
  const normalized = String(text || '').trim();
  const match = normalized.match(/^payer\s+(\d+(?:[.,]\d+)?)\s+\$?mind\s+[àa]\s+([1-9A-HJ-NP-Za-km-z]{32,44})(?:\s+pour\s+(.+))?$/i);
  if (!match) return { ok: false, error: 'Format attendu : payer 3 MIND à <wallet> pour <motif>' };
  const amount = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Le montant doit être positif.' };
  return { ok: true, amount, recipient: match[2], purpose: match[3]?.trim() || 'sans motif déclaré', network: 'solana-devnet', mint: MINT };
}

async function readLedger() {
  if (!existsSync(ledgerFile)) return [];
  return JSON.parse(await readFile(ledgerFile, 'utf8'));
}

async function appendRequest(payload) {
  await mkdir(privateDir, { recursive: true });
  const all = await readLedger();
  const entry = {
    id: `passage-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    from: String(payload.from || '').trim(),
    to: String(payload.to || '').trim(),
    need: String(payload.need || '').trim(),
    offer: String(payload.offer || '').trim(),
    confidentiality: 'local-private-ledger'
  };
  if (!entry.from || !entry.to || !entry.need) throw new Error('Demande incomplète');
  all.push(entry);
  await writeFile(ledgerFile, `${JSON.stringify(all, null, 2)}\n`, 'utf8');
  return { id: entry.id, createdAt: entry.createdAt };
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

async function bodyJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 50_000) throw new Error('Corps trop volumineux');
  }
  return JSON.parse(raw || '{}');
}

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      if (req.method === 'POST' && req.url === '/api/demandes') {
        return send(res, 201, await appendRequest(await bodyJson(req)));
      }
      if (req.method === 'POST' && req.url === '/api/paiement/decoder') {
        const result = parsePayment((await bodyJson(req)).text);
        return send(res, result.ok ? 200 : 400, result);
      }
      if (req.method !== 'GET') return send(res, 405, { error: 'Méthode refusée' });
      const urlPath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
      const target = path.resolve(publicDir, `.${urlPath}`);
      if (!target.startsWith(publicDir)) return send(res, 403, { error: 'Accès refusé' });
      const content = await readFile(target);
      send(res, 200, content, mime[path.extname(target)] || 'application/octet-stream');
    } catch (error) {
      send(res, error.code === 'ENOENT' ? 404 : 400, { error: error.message });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(PORT, '127.0.0.1', () => console.log(`Comptoir ouvert sur http://127.0.0.1:${PORT}`));
}
