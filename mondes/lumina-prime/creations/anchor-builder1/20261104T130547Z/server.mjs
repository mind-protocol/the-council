import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifySignature } from './lib/solana.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };

async function body(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20_000) throw new Error('Corps trop grand'); }
  return JSON.parse(raw || '{}');
}

export const server = createServer(async (req, res) => {
  try {
    if (req.url === '/api/registry') {
      const value = await readFile(join(root, 'data', 'registry.json'));
      res.writeHead(200, { 'content-type': types['.json'] }); return res.end(value);
    }
    if (req.url === '/api/verify' && req.method === 'POST') {
      const input = await body(req);
      const proof = await verifySignature(input.signature || '', { source: input.source, destination: input.destination });
      res.writeHead(200, { 'content-type': types['.json'] }); return res.end(JSON.stringify({ ok: true, proof }));
    }
    const requested = req.url === '/' ? 'index.html' : decodeURIComponent(req.url.slice(1));
    const safe = normalize(requested).replace(/^(\.\.[\\/])+/, '');
    const base = /^plans[\\/]/.test(safe) ? root : join(root, 'public');
    const file = join(base, safe);
    if (!file.startsWith(base)) throw new Error('Chemin refusé');
    const value = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(value);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 400, { 'content-type': types['.json'] });
    res.end(JSON.stringify({ ok: false, error: error.message }));
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  server.listen(port, '127.0.0.1', () => console.log(`Atelier ouvert sur http://127.0.0.1:${port}`));
}
