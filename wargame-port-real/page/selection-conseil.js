// Le conseil de guerre d'avant la partie : la conversation avec le chef des armées, dans la page de sélection.
// Il parle du plan, et il achète, pose, déplace et revend lui-même (routes : outils/conseil-placement.mjs).
// S'accroche à page/selection.js par window.__selection (remplacer, carte, choisir), sans rien lui imposer.
import { svg } from './carte.js';
import './voix.js';      // la dictée : un micro sur le champ du conseil, comme à la table (le son part à /api/transcrire)

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const siege = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = `/api/selection/conseil?joueur=${encodeURIComponent(siege)}`;
const AMORCES = ['Quel est notre plan ?', "Que fera l'ennemi, à ton avis ?", 'Propose-moi une armée pour ce plan.', 'Résume le plan.'];
const prix = (p) => `${String(Math.round(p * 10) / 10).replace('.', ',')} pt${p >= 2 ? 's' : ''}`;

if (siege) (window.__selection ? demarrer() : window.addEventListener('selection-prete', demarrer, { once: true }));

async function demarrer() {
  const S = window.__selection, boite = $('conseil');
  if (!S || !boite) return;
  boite.hidden = false;
  boite.innerHTML = `
    <header><button type="button" id="conseil-plier" aria-expanded="true" title="Replier ou déplier le conseil">Conseil de guerre <span class="chevron" aria-hidden="true">▾</span></button></header>
    <div id="conseil-corps">
      <div id="conseil-plan" hidden><strong>Le plan</strong><p></p></div>
      <ol id="conseil-fil" aria-live="polite"></ol>
      <div id="conseil-amorces"></div>
      <form id="conseil-form">
        <textarea id="conseil-texte" rows="2" placeholder="Parlez du plan à votre chef des armées…" aria-label="Votre message au chef des armées"></textarea>
        <button type="submit" id="conseil-envoyer">Dire</button>
      </form>
    </div>`;
  // Le plan ne loge plus dans le conseil : il s'affiche à droite, en tête du panneau de l'armée, pour laisser tout le
  // panneau à la conversation.
  const logePlan = document.querySelector('#armee .tete-armee');
  if (logePlan) logePlan.after($('conseil-plan'));
  const fil = $('conseil-fil'), champ = $('conseil-texte'), bouton = $('conseil-envoyer');
  let marques = [], attente = false;

  const plier = (replie) => { boite.classList.toggle('replie', replie); $('conseil-plier').setAttribute('aria-expanded', String(!replie)); try { localStorage.setItem('conseil-replie', replie ? '1' : ''); } catch { /* tant pis */ } };
  $('conseil-plier').addEventListener('click', () => plier(!boite.classList.contains('replie')));
  try { if (localStorage.getItem('conseil-replie')) plier(true); } catch { /* tant pis */ }

  // ---- la carte : les lieux dont il parle
  function eclairer(lieux) {
    for (const m of marques) S.carte.retirerMarque(m);
    marques = (lieux || []).map((l) => {
      const m = S.carte.marque(S.carte.gDessus, l.x, l.y);
      m.el.setAttribute('class', 'lieu-conseil');
      svg('circle', { r: 13 }, m.el);
      const t = svg('text', { y: -19, 'text-anchor': 'middle' }, m.el); t.textContent = l.nom || '';
      return m;
    });
    if (!lieux?.length) return;
    const xs = lieux.map((l) => l.x), ys = lieux.map((l) => l.y), marge = Math.max(500, (Math.max(...xs) - Math.min(...xs)) * 0.4, (Math.max(...ys) - Math.min(...ys)) * 0.4);
    S.carte.cadrer(Math.min(...xs) - marge, Math.min(...ys) - marge, Math.max(...xs) + marge, Math.max(...ys) + marge, 30);
  }

  // ---- le fil
  function ligne(m) {
    const li = document.createElement('li');
    const qui = m.de === 'conseiller' ? 'chef' : m.de === 'table' ? 'table' : 'moi';
    li.className = `de-${qui}`;
    let html = `<p class="dit">${esc(m.texte).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')}</p>`;
    if (m.faits?.length) html += `<ul class="faits">${m.faits.map((f) => `<li><button type="button" class="fait" data-id="${esc(f.geste === 'revendu' ? '' : f.id)}"><strong>${esc(f.geste)}</strong> ${esc(f.nom)}${f.quantite ? ` × ${f.quantite}` : ''}${f.lieu ? ` — ${esc(f.lieu)}` : ''} <span class="prix">${f.geste === 'déplacé' || f.prix == null ? '' : prix(f.prix)}</span></button></li>`).join('')}</ul>`;
    if (m.rejets?.length) html += `<ul class="rejets">${m.rejets.map((r) => `<li>Refusé par la table : ${esc(r)}</li>`).join('')}</ul>`;
    if (m.montrer?.length) html += `<button type="button" class="voir-lieux">Voir sur la carte</button>`;
    li.innerHTML = html;
    li.querySelector('.voir-lieux')?.addEventListener('click', () => eclairer(m.montrer));
    for (const b of li.querySelectorAll('.fait')) b.addEventListener('click', () => { if (b.dataset.id) S.choisir(b.dataset.id, true); });
    return li;
  }
  function dessiner(etat) {
    fil.replaceChildren(...etat.fil.map(ligne));
    if (attente || etat.en_cours) { const li = document.createElement('li'); li.className = 'de-chef attente'; li.innerHTML = '<p class="dit">Le chef des armées réfléchit…</p>'; fil.append(li); }
    fil.scrollTop = fil.scrollHeight;
    $('conseil-plan').hidden = !etat.plan;
    $('conseil-plan').querySelector('p').textContent = etat.plan || '';
    $('conseil-amorces').replaceChildren(...(etat.fil.length ? AMORCES.slice(1) : AMORCES).map((a) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a; b.addEventListener('click', () => dire(a)); return b; }));
  }

  let etat = { fil: [], plan: '', en_cours: null };
  const charger = async () => { const r = await fetch(API, { cache: 'no-cache' }); if (r.ok) { etat = await r.json(); dessiner(etat); } };

  async function dire(texte) {
    texte = texte.trim();
    if (!texte || attente) return;
    attente = true; bouton.disabled = true; champ.value = '';
    etat.fil = [...etat.fil, { de: siege, texte }];
    dessiner(etat);
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texte }) });
      const j = await r.json().catch(() => ({}));
      attente = false;
      if (j.fil) { etat = j; dessiner(etat); }
      if (!r.ok && !j.fil) { etat.fil = [...etat.fil, { de: 'table', texte: j.erreur || `Erreur ${r.status}` }]; dessiner(etat); }
      if (j.achats) S.atouts.remplacer?.(j.achats, j.reserve_atouts);      // il a pris ou rendu des atouts : l'onglet et le budget suivent
      if (j.unites) S.remplacer(j.unites, 'Composition mise à jour par le chef des armées');
      if (j.message?.montrer?.length) eclairer(j.message.montrer);
    } catch (e) {
      attente = false;
      etat.fil = [...etat.fil, { de: 'table', texte: `Le chef des armées est injoignable : ${e.message}` }];
      dessiner(etat);
    }
    bouton.disabled = false; champ.focus();
  }

  $('conseil-form').addEventListener('submit', (ev) => { ev.preventDefault(); dire(champ.value); });
  champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); dire(champ.value); } ev.stopPropagation(); });
  // Espace, hors d'un champ : ouvre ou ferme le micro du conseil, comme à la table. Le texte dicté se relit avant « Dire ».
  document.addEventListener('keydown', (ev) => {
    if (ev.code !== 'Space' || ev.ctrlKey || ev.altKey || ev.metaKey || boite.classList.contains('replie')) return;
    const ecoute = boite.querySelector('.voix-micro[data-etat="ecoute"]');
    if (!ecoute && ev.target.closest?.('input, textarea, select, button, [contenteditable]')) return;
    const micro = ecoute || boite.querySelector('.voix-micro');
    if (!micro || micro.dataset.etat === 'calcul') return;
    ev.preventDefault(); micro.click();
  });
  await charger().catch(() => {});
  dessiner(etat);
}
