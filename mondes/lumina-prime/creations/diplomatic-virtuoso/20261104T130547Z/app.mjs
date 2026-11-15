const etat = document.querySelector('#etat');
const liste = document.querySelector('#traites');
try {
  const r = await fetch('./registre/traites.json');
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  etat.textContent = `${data.traites.length} traité${data.traites.length === 1 ? '' : 's'} inscrit${data.traites.length === 1 ? '' : 's'}.`;
  if (!data.traites.length) liste.innerHTML = '<p class="vide">Le registre est prêt. Aucun accord n’est encore signé.</p>';
  for (const t of data.traites) {
    const article = document.createElement('article');
    const h = document.createElement('h3'); h.textContent = t.titre;
    const p = document.createElement('p'); p.textContent = `${t.statut} — ${t.parties.join(' · ')}`;
    article.append(h, p); liste.append(article);
  }
} catch (e) { etat.textContent = `Registre indisponible : ${e.message}`; }
