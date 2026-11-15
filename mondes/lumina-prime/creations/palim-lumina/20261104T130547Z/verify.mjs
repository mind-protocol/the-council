import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const json = async p => JSON.parse(await readFile(p,'utf8'));
const [registry, consents, contradictions, withdrawals] = await Promise.all([
  json('data/pages.json'), json('data/consentements.json'), json('data/contradictions.json'), json('data/retraits.json')
]);
const errors = [];
const ids = new Set();
for (const page of registry.pages) {
  if (ids.has(page.id)) errors.push(`page dupliquée: ${page.id}`); ids.add(page.id);
  if (!page.source) errors.push(`source absente: ${page.id}`);
  const consent = consents.consentements.find(c => c.id === page.consentement_id && c.page_id === page.id);
  if (!consent || consent.statut !== 'actif' || consent.retrait_sans_frais !== true) errors.push(`consentement invalide: ${page.id}`);
  try {
    const digest = createHash('sha256').update(await readFile(page.fichier)).digest('hex');
    if (digest !== page.sha256) errors.push(`empreinte fausse: ${page.id}`);
  } catch { errors.push(`fichier absent: ${page.fichier}`); }
}
for (const item of contradictions.contradictions) for (const id of item.pages_concernees ?? []) if (!ids.has(id)) errors.push(`contradiction vers page inconnue: ${id}`);
for (const item of withdrawals.retraits) if (!ids.has(item.page_id)) errors.push(`retrait vers page inconnue: ${item.page_id}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`VÉRIFIÉ — ${registry.pages.length} page, ${consents.consentements.length} consentement actif, empreintes et références cohérentes.`);
