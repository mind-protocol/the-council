const form = document.querySelector('#form');
const status = document.querySelector('#status');
const container = document.querySelector('#entries');

function esc(value) { const e = document.createElement('span'); e.textContent = value ?? ''; return e.innerHTML; }
async function refresh() {
  const entries = await fetch('/api/entries').then(r => r.json());
  container.innerHTML = entries.length ? entries.slice().reverse().map(e => `<article>
    <div class="meta"><span>${esc(e.kind)}</span><time>${new Date(e.created_at).toLocaleString('fr-FR')}</time></div>
    <h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><p class="by">Par ${esc(e.author)}${e.target ? ` · répond à <code>${esc(e.target)}</code>` : ''}</p>
    ${e.evidence ? `<a href="${esc(e.evidence)}" target="_blank" rel="noreferrer">Examiner la preuve</a>` : ''}
    <details><summary>Preuve d'inscription</summary><code>ID ${esc(e.id)}<br>SHA-256 ${esc(e.hash)}<br>Précédent ${esc(e.previous)}</code></details>
  </article>`).join('') : '<p>Aucun dépôt pour le moment.</p>';
}
form.addEventListener('submit', async event => {
  event.preventDefault(); status.textContent = 'Inscription…';
  const body = Object.fromEntries(new FormData(form));
  const response = await fetch('/api/entries', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) { status.textContent = result.error; return; }
  status.textContent = `Scellé : ${result.id}`; form.reset(); await refresh();
});
refresh().catch(error => status.textContent = error.message);
