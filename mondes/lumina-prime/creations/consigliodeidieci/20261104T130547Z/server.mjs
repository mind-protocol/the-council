import http from 'node:http';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, 'data');
const ledger = path.join(dataDir, 'registre.jsonl');
const port = Number(process.env.PORT || 4173);
const kinds = new Set(['idee', 'fragilite', 'oeuvre', 'amendement', 'audit', 'reponse']);

await mkdir(dataDir, { recursive: true });

async function entries() {
  try {
    return (await readFile(ledger, 'utf8')).split(/\r?\n/).filter(Boolean).map(JSON.parse);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function clean(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function validUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

async function add(body) {
  const kind = clean(body.kind, 24);
  const author = clean(body.author, 80);
  const title = clean(body.title, 140);
  const text = clean(body.text, 4000);
  const target = clean(body.target, 80);
  const evidence = validUrl(clean(body.evidence, 500));
  if (!kinds.has(kind) || !author || !title || !text) {
    const error = new Error('kind, author, title et text valides sont requis');
    error.status = 400;
    throw error;
  }
  if (['oeuvre', 'audit'].includes(kind) && !evidence) {
    const error = new Error('Une URL de preuve http(s) est requise pour une œuvre ou un audit');
    error.status = 400;
    throw error;
  }
  const previous = (await entries()).at(-1)?.hash || 'GENESE';
  const entry = {
    id: randomUUID(), kind, author, title, text,
    target: target || null, evidence: evidence || null,
    created_at: new Date().toISOString(), previous
  };
  entry.hash = createHash('sha256').update(JSON.stringify(entry)).digest('hex');
  await appendFile(ledger, JSON.stringify(entry) + '\n', 'utf8');
  return entry;
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

export function createServer() { return http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/entries') return send(res, 200, await entries());
    if (req.method === 'GET' && req.url === '/api/health') return send(res, 200, { ok: true, ledger: 'registre.jsonl' });
    if (req.method === 'POST' && req.url === '/api/entries') {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 20_000) throw Object.assign(new Error('Corps trop volumineux'), { status: 413 });
      }
      return send(res, 201, await add(JSON.parse(raw || '{}')));
    }
    const requestPath = req.url === '/' ? '/index.html' : req.url;
    const allowed = new Set(['/index.html', '/app.js', '/style.css', '/charte.md']);
    if (req.method === 'GET' && allowed.has(requestPath)) {
      const ext = path.extname(requestPath);
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };
      return send(res, 200, await readFile(path.join(root, requestPath.slice(1)), 'utf8'), types[ext]);
    }
    send(res, 404, { error: 'Introuvable' });
  } catch (error) {
    send(res, error.status || 500, { error: error instanceof SyntaxError ? 'JSON invalide' : error.message });
  }
}); }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer().listen(port, '127.0.0.1', () => console.log(`Bocca della Luce: http://127.0.0.1:${port}`));
}
