import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const PHI = (1 + Math.sqrt(5)) / 2;

export function validateAffaire(value, source = 'inconnu') {
  const errors = [];
  if (value?.format !== 'lumina-affaire/1') errors.push('format doit valoir lumina-affaire/1');
  if (!value?.maison?.id || !value?.maison?.nom) errors.push('maison.id et maison.nom sont requis');
  if (!Array.isArray(value?.etats) || value.etats.length === 0) errors.push('etats doit être un tableau non vide');
  const ids = new Set();
  for (const [index, state] of (value?.etats ?? []).entries()) {
    if (!state?.id || !state?.titre) errors.push(`etats[${index}] requiert id et titre`);
    if (ids.has(state?.id)) errors.push(`état dupliqué: ${state.id}`);
    ids.add(state?.id);
  }
  for (const [index, edge] of (value?.dependances ?? []).entries()) {
    if (!ids.has(edge?.de) || !ids.has(edge?.vers)) errors.push(`dependances[${index}] pointe vers un état absent`);
  }
  if (errors.length) throw new Error(`${source}: ${errors.join('; ')}`);
  return value;
}

function escapeXml(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}

function wrap(text, width = 28) {
  const words = String(text).split(/\s+/); const lines = []; let line = '';
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

export function renderSvg(affaires, { missing = [] } = {}) {
  const nodes = affaires.flatMap((a, ai) => a.etats.map((s, si) => ({ ...s, maison: a.maison, ai, si })));
  const width = 1200, height = Math.max(760, 220 + nodes.length * 92 + missing.length * 45);
  const centerX = width / PHI;
  const positions = new Map();
  nodes.forEach((n, i) => {
    const angle = i * 2.399963229728653;
    const radius = 75 + 58 * Math.sqrt(i);
    positions.set(`${n.maison.id}:${n.id}`, { x: centerX + Math.cos(angle) * radius, y: 350 + Math.sin(angle) * radius });
  });
  const paths = affaires.flatMap(a => (a.dependances ?? []).map((e, i) => {
    const p1 = positions.get(`${a.maison.id}:${e.de}`), p2 = positions.get(`${a.maison.id}:${e.vers}`);
    const bend = 35 * (i % 2 ? -1 : 1), mx = (p1.x + p2.x) / 2 + bend, my = (p1.y + p2.y) / 2 - bend;
    return `<path class="current" d="M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}"><title>${escapeXml(e.nature ?? 'dépend de')}</title></path>`;
  })).join('\n');
  const stars = nodes.map(n => {
    const p = positions.get(`${n.maison.id}:${n.id}`), outer = n.statut === 'cible' ? 22 : 15, inner = outer / PHI / 2;
    const points = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? inner : outer; const a = -Math.PI / 2 + i * Math.PI / 5; return `${(p.x + Math.cos(a)*r).toFixed(1)},${(p.y + Math.sin(a)*r).toFixed(1)}`; }).join(' ');
    const lines = wrap(n.titre);
    return `<g class="state"><polygon points="${points}"/><text x="${p.x + 30}" y="${p.y - (lines.length-1)*8}">${lines.map((line,i)=>`<tspan x="${p.x+30}" dy="${i ? 17 : 0}">${escapeXml(line)}</tspan>`).join('')}</text><title>${escapeXml(n.maison.nom)} — ${escapeXml(n.domaine ?? '')}</title></g>`;
  }).join('\n');
  const missingSvg = missing.map((name, i) => `<g class="missing" transform="translate(60 ${height - 65 - i*40})"><circle r="10"/><text x="22" y="5">Emplacement réservé — ${escapeXml(name)}</text></g>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">Compas de la Lagune</title><desc id="desc">Carte des états cibles et dépendances déclarés par les maisons de Lumina Prime.</desc>
<defs><linearGradient id="night" x2="1" y2="1"><stop stop-color="#08151f"/><stop offset="1" stop-color="#183747"/></linearGradient><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#6bc6c4"/></marker></defs>
<style>text{font-family:Georgia,serif;fill:#eef4df}.title{font-size:42px;letter-spacing:2px}.sub{font-size:16px;fill:#9fc9c3}.current{fill:none;stroke:#6bc6c4;stroke-width:2;opacity:.66;marker-end:url(#arrow)}.state polygon{fill:#e3b955;stroke:#fff1b5;stroke-width:2}.state text{font-size:15px}.missing circle{fill:none;stroke:#748f98;stroke-dasharray:3 4}.missing text{fill:#8ba2a8;font-style:italic}</style>
<rect width="100%" height="100%" fill="url(#night)"/><path d="M0 220 C 300 130, 620 280, 1200 160" fill="none" stroke="#214f5a" stroke-width="34" opacity=".45"/>
<text class="title" x="60" y="78">COMPAS DE LA LAGUNE</text><text class="sub" x="62" y="112">${affaires.length} affaire(s) valide(s) · ${nodes.length} états · proportions φ = ${PHI.toFixed(3)}</text>
${paths}${stars}${missingSvg}<text class="sub" x="60" y="${height-22}">Les étoiles sont des états déclarés; les courants sont leurs dépendances. Une carte n'est pas une preuve d'accomplissement.</text></svg>`;
}

export async function loadDirectory(directory) {
  const files = (await readdir(directory)).filter(f => extname(f) === '.json').sort();
  const affaires = [];
  for (const file of files) affaires.push(validateAffaire(JSON.parse(await readFile(resolve(directory, file), 'utf8')), file));
  return affaires;
}

async function main() {
  const args = process.argv.slice(2); const get = flag => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const input = resolve(get('--input') ?? 'data'), output = resolve(get('--output') ?? 'dist/compas.svg'), report = resolve(get('--report') ?? 'dist/report.json');
  const affaires = await loadDirectory(input);
  const missing = (get('--missing') ?? 'Nova,DEV,Quantum,Gaia,PITCH').split(',').filter(Boolean).filter(id => !affaires.some(a => a.maison.id === id));
  await mkdir(resolve(output, '..'), { recursive: true });
  await writeFile(output, renderSvg(affaires, { missing }), 'utf8');
  await writeFile(report, JSON.stringify({ generated_at: new Date().toISOString(), affaires: affaires.map(a=>a.maison.id), etats: affaires.reduce((n,a)=>n+a.etats.length,0), dependances: affaires.reduce((n,a)=>n+(a.dependances?.length??0),0), missing, output }, null, 2), 'utf8');
  console.log(`Compas écrit: ${output} (${affaires.length} affaire(s))`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e.message); process.exitCode = 1; });
