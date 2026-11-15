const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Courant } = require('./courant');

const root = path.resolve(__dirname, '..');
const dataFile = path.join(root, 'data', 'registry.json');
const port = Number(process.env.PORT || 4173);
const courant = new Courant({ timeoutMinutes: Number(process.env.COURANT_TIMEOUT_MINUTES || 60) });

try { courant.import(JSON.parse(fs.readFileSync(dataFile, 'utf8'))); } catch (error) { if (error.code !== 'ENOENT') throw error; }
function persist() {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  const temporary = `${dataFile}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(courant.export(), null, 2)}\n`);
  fs.renameSync(temporary, dataFile);
}
function json(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}
async function body(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (chunks.reduce((n, chunk) => n + chunk.length, 0) > 1_000_000) throw new Error('requête trop volumineuse');
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    if (request.method === 'GET' && url.pathname === '/') {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return fs.createReadStream(path.join(root, 'public', 'index.html')).pipe(response);
    }
    if (request.method === 'GET' && url.pathname === '/api/map') return json(response, 200, courant.inspect());
    if (request.method === 'GET' && url.pathname === '/api/events') return json(response, 200, courant.events);
    if (request.method === 'POST' && url.pathname === '/api/transmissions') {
      const input = await body(request);
      const transmission = courant.dispatch(input);
      persist();
      return json(response, 201, transmission);
    }
    const match = url.pathname.match(/^\/api\/transmissions\/([^/]+)\/acknowledge$/);
    if (request.method === 'POST' && match) {
      const input = await body(request);
      const transmission = courant.acknowledge(decodeURIComponent(match[1]), input.payload);
      persist();
      return json(response, 200, transmission);
    }
    json(response, 404, { error: 'route inconnue' });
  } catch (error) {
    json(response, 400, { error: error.message });
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Le Courant écoute sur http://127.0.0.1:${port}`));
