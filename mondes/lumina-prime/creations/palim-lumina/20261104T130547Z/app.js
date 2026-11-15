const load = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return path.endsWith('.json') ? response.json() : response.text();
};
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const markdown = text => text.trim().split(/\n\s*\n/).map((p, i) => i === 0 && p.startsWith('# ') ? `<h2>${escapeHtml(p.slice(2))}</h2>` : `<p>${escapeHtml(p).replaceAll('\n','<br>')}</p>`).join('');

const [pages, consents, gaps, withdrawals, charter] = await Promise.all([
  load('data/pages.json'), load('data/consentements.json'), load('data/contradictions.json'),
  load('data/retraits.json'), load('CHARTE.md')
]);
const page = pages.pages[0];
const pageText = await load(page.fichier);
const consent = consents.consentements.find(c => c.id === page.consentement_id);
const views = {
  page: () => `${markdown(pageText)}<div class="meta">Consentement : ${escapeHtml(consent.statut)} · Portée : ${escapeHtml(consent.portee)}</div>`,
  provenance: () => `<h2>Provenance</h2><p><strong>${escapeHtml(page.titre)}</strong><br>${escapeHtml(page.source)}</p><div class="meta">SHA-256<br>${escapeHtml(page.sha256)}</div><h3>Trous conservés</h3>${gaps.trous.map(g=>`<p>${escapeHtml(g.description)} <em>${escapeHtml(g.decision)}</em></p>`).join('')}`,
  charte: () => markdown(charter),
  retraits: () => `<h2>Retraits demandés</h2>${withdrawals.retraits.length ? withdrawals.retraits.map(r=>`<p>${escapeHtml(r.page_id)}</p>`).join('') : `<p class="empty">Aucune demande reçue. Cette liste vide ne limite aucun droit de retrait futur.</p>`}
};
const content = document.querySelector('#content');
document.querySelectorAll('button[data-view]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('button').forEach(b => b.classList.remove('active'));
  button.classList.add('active'); content.innerHTML = views[button.dataset.view]();
}));
content.innerHTML = views.page();
