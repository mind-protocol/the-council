// Le conseil de guerre d'avant la partie : la conversation avec le chef des armées, dans la page de sélection.
// Il parle du plan, et il achète, pose, déplace et revend lui-même (routes : outils/conseil-placement.mjs).
// S'accroche à page/selection.js par window.__selection (remplacer, carte, choisir), sans rien lui imposer.
import { svg } from './carte.js';
import './voix.js';      // la dictée : un micro sur le champ du conseil, comme à la table (le son part à /api/transcrire)

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const miseEnForme = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(«"'’])\*([^*\s][^*]*?)\*(?=[\s.,;:!?»)"'’]|$)/g, '$1<em>$2</em>');
const siege = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = `/api/selection/conseil?joueur=${encodeURIComponent(siege)}`;
const AMORCES = ['Quel est notre plan ?'];
const prix = (p) => `${String(Math.round(p * 10) / 10).replace('.', ',')} pt${p >= 2 ? 's' : ''}`;

if (siege) (window.__selection ? demarrer() : window.addEventListener('selection-prete', demarrer, { once: true }));

async function demarrer() {
  const S = window.__selection, boite = $('conseil');
  if (!S || !boite) return;
  boite.hidden = false;
  boite.innerHTML = `
    <header><button type="button" id="conseil-plier" aria-expanded="true" title="Replier ou déplier le conseil">Conseil de guerre <span class="chevron" aria-hidden="true">▾</span></button></header>
    <div id="conseil-corps">
      <div id="conseil-plan"><strong>Plan de campagne</strong><p>Le chef des armées n'a pas encore établi son plan.</p></div>
      <details id="conseil-calendrier" open><summary>Calendrier de campagne · blocs de 6 h</summary><p class="calendrier-vide">Le chef n'a pas encore établi le calendrier.</p><ol></ol></details>
      <ol id="conseil-fil" aria-live="polite"></ol>
      <div id="conseil-amorces"></div>
      <form id="conseil-form">
        <label class="conseil-destinataire" for="conseil-destinataire">À
          <select id="conseil-destinataire" aria-label="Destinataire du message"><option value="">Chef des armées</option></select>
        </label>
        <textarea id="conseil-texte" rows="2" placeholder="Parlez du plan à votre chef des armées…" aria-label="Votre message au chef des armées"></textarea>
        <button type="submit" id="conseil-envoyer">Dire</button>
      </form>
    </div>`;
  // Le plan et le calendrier restent affichés à droite ; le fil du conseil garde sa place sur la carte.
  const logePlan = document.querySelector('#armee .tete-armee');
  if (logePlan) { logePlan.after($('conseil-plan')); $('conseil-plan').after($('conseil-calendrier')); }
  const fil = $('conseil-fil'), champ = $('conseil-texte'), bouton = $('conseil-envoyer');
  let marques = [], attente = false;

  const plier = (replie) => { boite.classList.toggle('replie', replie); $('conseil-plier').setAttribute('aria-expanded', String(!replie)); try { localStorage.setItem('conseil-replie', replie ? '1' : ''); } catch { /* tant pis */ } };
  $('conseil-plier').addEventListener('click', () => plier(!boite.classList.contains('replie')));
  try { if (localStorage.getItem('conseil-replie')) plier(true); } catch { /* tant pis */ }
  const catalogue = $('catalogue'), boutonCatalogue = $('catalogue-plier');
  const plierCatalogue = (replie) => {
    catalogue.classList.toggle('replie', replie);
    boutonCatalogue.setAttribute('aria-expanded', String(!replie));
    boutonCatalogue.setAttribute('aria-label', replie ? 'Déplier le catalogue' : 'Replier le catalogue');
    boutonCatalogue.querySelector('span').textContent = replie ? '›' : '‹';
    try { localStorage.setItem('catalogue-replie', replie ? '1' : ''); } catch { /* tant pis */ }
  };
  boutonCatalogue.addEventListener('click', () => plierCatalogue(!catalogue.classList.contains('replie')));
  try { if (localStorage.getItem('catalogue-replie')) plierCatalogue(true); } catch { /* tant pis */ }
  const menuArmee = $('armee'), boutonArmee = $('armee-plier');
  const plierArmee = (replie) => {
    menuArmee.classList.toggle('replie', replie);
    boutonArmee.setAttribute('aria-expanded', String(!replie));
    boutonArmee.setAttribute('aria-label', replie ? 'Déplier le menu de pose' : 'Replier le menu de pose');
    boutonArmee.querySelector('span').textContent = replie ? '‹' : '›';
    try { localStorage.setItem('pose-armee-replie', replie ? '1' : ''); } catch { /* tant pis */ }
  };
  boutonArmee.addEventListener('click', () => plierArmee(!menuArmee.classList.contains('replie')));
  try { if (localStorage.getItem('pose-armee-replie')) plierArmee(true); } catch { /* tant pis */ }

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

  // Le conseil se joue aussi sur la carte : une bulle à la fois, ancrée au lieu
  // de son geste, et ses flèches restent visibles pendant tout le passage.
  const zoneCarte = $('zone-carte'), calqueParoles = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  calqueParoles.setAttribute('class', 'conseil-gestes');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'), marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  marker.setAttribute('id', 'conseil-fleche'); marker.setAttribute('viewBox', '0 0 10 10'); marker.setAttribute('refX', '8'); marker.setAttribute('refY', '5'); marker.setAttribute('markerWidth', '7'); marker.setAttribute('markerHeight', '7'); marker.setAttribute('orient', 'auto-start-reverse');
  const pointe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pointe.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z'); marker.append(pointe); defs.append(marker); calqueParoles.append(defs); zoneCarte.append(calqueParoles);
  const bulleCarte = document.createElement('div'); bulleCarte.className = 'parole courante'; bulleCarte.id = 'conseil-bulle-carte'; bulleCarte.hidden = true; zoneCarte.append(bulleCarte);
  let serieCarte = [], indexCarte = 0, reactionsCarte = new Map();
  const ancreDe = (g) => g?.vers || g?.sur || g?.de || null;
  const pointEcran = (p) => {
    if (!p || p.x == null || p.y == null) return null;
    const r = $('carte').getBoundingClientRect(), z = zoneCarte.getBoundingClientRect(), [x, y] = S.carte.versEcran(p.x, p.y);
    return { x: r.left - z.left + x, y: r.top - z.top + y };
  };
  function tracerGestes(gestes) {
    calqueParoles.replaceChildren(defs.cloneNode(true));
    for (const g of gestes) {
      const a = pointEcran(g.de), b = pointEcran(g.vers || g.sur);
      if ((g.type === 'fleche' || g.type === 'mesure') && a && b) {
        const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        for (const [k, v] of Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })) l.setAttribute(k, v);
        l.setAttribute('class', `conseil-trace ${g.type}`); if (g.type === 'fleche') l.setAttribute('marker-end', 'url(#conseil-fleche)'); calqueParoles.append(l);
      }
      const p = g.sur || g.vers;
      if (p && (g.type === 'rond' || g.type === 'croix' || g.type === 'etiquette')) {
        const q = pointEcran(p); if (!q) continue;
        const el = document.createElementNS('http://www.w3.org/2000/svg', g.type === 'rond' ? 'circle' : 'text');
        if (g.type === 'rond') { el.setAttribute('cx', q.x); el.setAttribute('cy', q.y); el.setAttribute('r', '25'); }
        else { el.setAttribute('x', q.x); el.setAttribute('y', q.y); el.textContent = g.type === 'croix' ? '×' : g.texte || ''; }
        el.setAttribute('class', `conseil-marque ${g.type}`); calqueParoles.append(el);
      }
    }
  }
  function segmentsConseil(m) {
    const gestes = m.gestes || [], parN = new Map(gestes.map((g) => [g.n, g])), segs = [], cour = [];
    const phrases = String(m.texte || '').split(/(?<=[.!?…»])\s+|\n+/).filter((x) => x.trim());
    for (const texte of phrases) {
      cour.push(texte);
      const n = [...texte.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).find((x) => parN.has(x));
      if (cour.length >= 2 || n) {
        segs.push({ texte: cour.join(' '), geste: n ? parN.get(n) : null });
        cour.length = 0;
      }
    }
    if (cour.length) segs.push({ texte: cour.join(' '), geste: null });
    const premier = m.montrer?.[0] || ancreDe(gestes[0]) || { x: S.carte.vue.cx, y: S.carte.vue.cy };
    return segs.map((s, i) => ({ ...s, ancre: ancreDe(s.geste) || (i ? segs[i - 1]?.ancre : null) || premier }));
  }
  function placerBulle() {
    const s = serieCarte[indexCarte]; if (!s || bulleCarte.hidden) return;
    const w = bulleCarte.offsetWidth || 280, h = bulleCarte.offsetHeight || 90;
    const point = pointEcran(s.ancre) || { x: zoneCarte.clientWidth / 2, y: zoneCarte.clientHeight / 2 };
    const x = Math.max(8, Math.min(zoneCarte.clientWidth - w - 8, point.x + 22));
    const y = Math.max(48, Math.min(zoneCarte.clientHeight - h - 8, point.y - h - 24));
    bulleCarte.style.left = `${x}px`; bulleCarte.style.top = `${y}px`;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const lignes = calqueParoles.querySelectorAll('.bulle-lien'); lignes.forEach((v) => v.remove());
    l.setAttribute('class', 'bulle-lien'); l.setAttribute('x1', point.x); l.setAttribute('y1', point.y);
    l.setAttribute('x2', x + Math.min(w / 2, Math.max(8, point.x - x))); l.setAttribute('y2', y + h); calqueParoles.append(l);
  }
  function cadrerSegment(s) {
    const ps = [s.geste?.de, s.geste?.vers, s.geste?.sur].filter((p) => p?.x != null && p?.y != null);
    if (!ps.length && s.ancre) ps.push(s.ancre);
    if (!ps.length) return;
    const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y), marge = Math.max(450, (Math.max(...xs) - Math.min(...xs)) * .35, (Math.max(...ys) - Math.min(...ys)) * .35);
    S.carte.cadrer(Math.min(...xs) - marge, Math.min(...ys) - marge, Math.max(...xs) + marge, Math.max(...ys) + marge, 55);
  }
  function afficherSegment() {
    const s = serieCarte[indexCarte];
    if (!s) { bulleCarte.hidden = true; zoneCarte.classList.remove('deroule'); calqueParoles.replaceChildren(); return; }
    const dit = miseEnForme(s.texte).replace(/\s*\[\d+\]/g, '');
    const reaction = reactionsCarte.get(indexCarte) || {}, avis = reaction.avis === 'oui' ? '✓ D’accord' : reaction.avis === 'non' ? '✗ Pas d’accord' : reaction.texte ? 'Réponse notée' : '';
    const fin = indexCarte === serieCarte.length - 1, total = reactionsCarte.size;
    bulleCarte.className = 'parole courante arrive';
    bulleCarte.innerHTML = `<span class="rang">${indexCarte + 1}/${serieCarte.length}</span><div class="dit">${dit}</div><div class="pied commandes">${avis ? `<span class="reaction">${avis}${reaction.texte ? ` · ${esc(reaction.texte)}` : ''}</span>` : ''}<span class="compte">${indexCarte + 1} / ${serieCarte.length}</span><button type="button" class="oui" data-reaction="oui" aria-label="D’accord" title="D’accord">✓</button><button type="button" class="non" data-reaction="non" aria-label="Pas d’accord" title="Pas d’accord">✗</button><button type="button" data-reaction="dire" aria-label="Répondre à ce passage à la voix ou au clavier" title="Répondre à ce passage à la voix ou au clavier">🎙</button><button type="button" class="suite" data-suite="avant" ${indexCarte === 0 ? 'disabled' : ''} aria-label="Passage précédent">←</button><button type="button" class="suite" data-suite="apres">${fin ? (total ? `Envoyer (${total})` : 'Fin') : '→'}</button></div>`;
    bulleCarte.hidden = false; zoneCarte.classList.add('deroule'); cadrerSegment(s); tracerGestes(serieCarte.map((x) => x.geste).filter(Boolean)); placerBulle();
  }
  function jouerSurCarte(m) {
    serieCarte = segmentsConseil(m); indexCarte = 0; reactionsCarte = new Map();
    tracerGestes(m.gestes || []);
    if (serieCarte.length) afficherSegment(); else { bulleCarte.hidden = true; zoneCarte.classList.remove('deroule'); calqueParoles.replaceChildren(); }
  }
  function reactionsEnTexte() {
    return [...reactionsCarte.entries()].sort((a, b) => a[0] - b[0]).map(([i, r]) => {
      const extrait = serieCarte[i].texte.replace(/\s*\[\d+\]/g, '').trim();
      return `- Sur « ${extrait.length > 110 ? extrait.slice(0, 109) + '…' : extrait} » : ${[r.avis === 'oui' ? 'd’accord' : r.avis === 'non' ? 'pas d’accord' : '', r.texte].filter(Boolean).join(' — ')}`;
    }).join('\n');
  }
  async function terminerDeroule() {
    const texte = reactionsEnTexte(); bulleCarte.hidden = true; zoneCarte.classList.remove('deroule');
    if (texte) await dire(`Mes réactions, passage par passage :\n${texte}`);
  }
  function noterReaction(patch) { reactionsCarte.set(indexCarte, { ...(reactionsCarte.get(indexCarte) || {}), ...patch }); }
  function ouvrirReponse() {
    const s = serieCarte[indexCarte]; if (!s) return;
    bulleCarte.querySelector('.commandes').innerHTML = `<textarea rows="2" placeholder="Votre réponse à ce passage…" aria-label="Votre réponse à ce passage"></textarea><button type="button" data-note>Noter</button><button type="button" data-annuler>Annuler</button>`;
    const zone = bulleCarte.querySelector('textarea');
    const noter = () => { const texte = zone.value.trim(); if (!texte) return afficherSegment(); noterReaction({ texte }); afficherSegment(); };
    bulleCarte.querySelector('[data-note]').addEventListener('click', noter);
    bulleCarte.querySelector('[data-annuler]').addEventListener('click', afficherSegment);
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); noter(); } else if (e.key === 'Escape') { e.preventDefault(); afficherSegment(); } e.stopPropagation(); });
    zone.focus(); setTimeout(() => bulleCarte.querySelector('.voix-micro')?.click(), 120);
  }
  bulleCarte.addEventListener('click', (e) => {
    const avis = e.target.closest('[data-reaction]')?.dataset.reaction;
    if (avis === 'oui' || avis === 'non') { noterReaction({ avis }); if (indexCarte < serieCarte.length - 1) { indexCarte++; afficherSegment(); } else afficherSegment(); return; }
    if (avis === 'dire') { ouvrirReponse(); return; }
    const suite = e.target.closest('[data-suite]')?.dataset.suite;
    if (suite === 'avant') { indexCarte = Math.max(0, indexCarte - 1); afficherSegment(); }
    else if (suite === 'apres') { if (indexCarte < serieCarte.length - 1) { indexCarte++; afficherSegment(); } else void terminerDeroule(); }
  });
  document.addEventListener('keydown', (e) => {
    if (bulleCarte.hidden || e.target.closest?.('input, textarea, button')) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); noterReaction({ avis: e.key === 'ArrowUp' ? 'oui' : 'non' }); if (indexCarte < serieCarte.length - 1) { indexCarte++; afficherSegment(); } else afficherSegment(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); if (indexCarte < serieCarte.length - 1) { indexCarte++; afficherSegment(); } else void terminerDeroule(); }
    else if (e.key === 'ArrowLeft' && indexCarte > 0) { e.preventDefault(); indexCarte--; afficherSegment(); }
    else if (e.key === 'Escape') { bulleCarte.hidden = true; zoneCarte.classList.remove('deroule'); }
  });
  S.carte.on('vue', placerBulle);

  // ---- le fil
  function ligne(m) {
    const li = document.createElement('li');
    const qui = m.de === 'commandant' ? 'commandant' : m.vers_commandant ? 'moi commandant-sortant' : m.de === 'conseiller' ? 'chef' : m.de === 'table' ? 'table' : 'moi';
    li.className = `de-${qui} message-conseil`;
    const titre = m.de === 'commandant' ? `${m.commandant_nom || 'Commandant'} · ${m.bataille_nom || m.bataille || ''}` : m.vers_commandant ? `${m.de === 'conseiller' ? 'Chef des armées' : 'Vous'} → ${m.vers_commandant.nom} · ${m.vers_commandant.bataille_nom || ''}` : m.de === 'conseiller' ? 'Chef des armées' : m.de === 'table' ? 'Table' : 'Vous';
    const portrait = (id) => id ? `<img class="blason-commandant" src="/page/icones-commandants/${encodeURIComponent(id)}.svg" alt="Blason" loading="lazy">` : '';
    let html = `${m.de === 'commandant' ? portrait(m.commandant_id) : m.vers_commandant ? portrait(m.vers_commandant.id) : ''}<span class="rang">${esc(titre)}</span><p class="dit">${miseEnForme(m.texte).replace(/\n/g, '<br>')}</p>`;
    if (m.faits?.length) html += `<ul class="faits">${m.faits.map((f) => `<li><button type="button" class="fait" data-id="${esc(f.geste === 'revendu' ? '' : f.id)}"><strong>${esc(f.geste)}</strong> ${esc(f.nom)}${f.quantite ? ` × ${f.quantite}` : ''}${f.lieu ? ` — ${esc(f.lieu)}` : ''} <span class="prix">${f.geste === 'déplacé' || f.prix == null ? '' : prix(f.prix)}</span></button></li>`).join('')}</ul>`;
    if (m.rejets?.length) html += `<ul class="rejets">${m.rejets.map((r) => `<li>Refusé par la table : ${esc(r)}</li>`).join('')}</ul>`;
    if (m.batailles?.length) {
      const resume = m.batailles.map((b) => `${b.nom} — chef : ${b.chef} — ${b.membres.length} troupe(s)`).join(' ; ');
      html += `<p class="proposition-batailles"><strong>Organisation appliquée :</strong> ${esc(resume)}</p>`;
    }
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
    $('conseil-plan').querySelector('p').innerHTML = miseEnForme(etat.plan || "Le chef des armées n'a pas encore établi son plan.").replace(/\n/g, '<br>');
    const calendrier = etat.calendrier || [], blocCalendrier = $('conseil-calendrier'), listeCalendrier = blocCalendrier.querySelector('ol');
    blocCalendrier.querySelector('.calendrier-vide').hidden = calendrier.length > 0;
    listeCalendrier.replaceChildren(...calendrier.map((b) => {
      const li = document.createElement('li'), debut = Number(b.dans_h) || 0;
      li.className = 'bloc-calendrier';
      li.innerHTML = `<div class="bloc-heure"><strong>H+${debut}–H+${debut + 6}</strong><span>6 heures</span></div><div class="bloc-detail"><p class="bloc-but">${miseEnForme(b.but)}</p><p><strong>Actions</strong> ${miseEnForme(b.actions)}</p>${b.si ? `<p class="bloc-condition"><strong>Si</strong> ${miseEnForme(b.si)}</p>` : ''}${b.repli ? `<p class="bloc-repli"><strong>Repli</strong> ${miseEnForme(b.repli)}</p>` : ''}</div>`;
      return li;
    }));
    const amorces = etat.fil.length ? AMORCES.slice(1) : AMORCES;
    $('conseil-amorces').hidden = !amorces.length;
    $('conseil-amorces').replaceChildren(...amorces.map((a) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a; b.addEventListener('click', () => dire(a)); return b; }));
    const destinataire = $('conseil-destinataire'), conserve = destinataire.value;
    destinataire.replaceChildren(new Option('Chef des armées', ''), ...(etat.commandants || []).filter((c) => c.personnage).map((c) => new Option(`${c.personnage.nom} · ${c.nom}`, c.personnage.id)));
    if ([...destinataire.options].some((o) => o.value === conserve)) destinataire.value = conserve;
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
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texte, ...( $('conseil-destinataire').value ? { commandant_id: $('conseil-destinataire').value } : {}) }) });
      const j = await r.json().catch(() => ({}));
      attente = false;
      if (j.fil) { etat = j; dessiner(etat); }
      if (!r.ok && !j.fil) { etat.fil = [...etat.fil, { de: 'table', texte: j.erreur || `Erreur ${r.status}` }]; dessiner(etat); }
      if (j.achats) S.atouts.remplacer?.(j.achats, j.reserve_atouts);      // il a pris ou rendu des atouts : l'onglet et le budget suivent
      if (j.unites) S.remplacer(j.unites, 'Composition mise à jour par le chef des armées');
      if (j.message?.montrer?.length) eclairer(j.message.montrer);
      if (j.message?.de === 'conseiller') jouerSurCarte(j.message);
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
  // Comme dans le déroulé de la partie, la dernière parole du chef reste consultable après un rechargement.
  const derniereReponse = [...etat.fil].reverse().find((m) => m.de === 'conseiller');
  if (derniereReponse) jouerSurCarte(derniereReponse);
}
