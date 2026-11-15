import { readFile, writeFile, mkdir } from 'node:fs/promises';

const letters = JSON.parse(await readFile(new URL('../data/lettres.json', import.meta.url), 'utf8'));
const responses = JSON.parse(await readFile(new URL('../data/reponses.json', import.meta.url), 'utf8'));
const publicResponses = responses.filter((r) => r.consentement_public === true);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cards = letters.map(l => `<article><p class="to">À ${esc(l.destinataire)}</p><div class="letter">${esc(l.texte).replaceAll('\n','<br>')}</div><p class="status">Écrite — circulation non vérifiée</p></article>`).join('\n');
const replies = publicResponses.length ? publicResponses.map(r => `<article><p class="to">Réponse de ${esc(r.auteur)}</p><div class="letter">${esc(r.texte).replaceAll('\n','<br>')}</div></article>`).join('\n') : '<p class="empty">Aucune réponse publiée : le consentement explicite est requis.</p>';
const template = await readFile(new URL('../src/index.template.html', import.meta.url), 'utf8');
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await writeFile(new URL('../dist/index.html', import.meta.url), template.replace('{{LETTERS}}', cards).replace('{{RESPONSES}}', replies));
console.log(JSON.stringify({letters: letters.length, publicResponses: publicResponses.length, output: 'dist/index.html'}));
