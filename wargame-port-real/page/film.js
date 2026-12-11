// LE FILM DU TOUR : ce qui a bougé entre le début du tour d'avant et maintenant, rejoué sur la carte.
//
// Le serveur garde, au début de chaque tour, une photo de la vue du camp (/api/film → { tour, avant }). Ici on compare
// cette photo à l'état présent et on le rejoue en une vingtaine de secondes, AVEC LES VRAIS PIONS de la carte :
//   · les troupes glissent de leur ancienne place à la nouvelle, une trace derrière elles ;
//   · les cavaliers (ordres et rapports) courent leur trajet ;
//   · ce que l'on vient de découvrir de l'ennemi n'apparaît qu'en cours de route ;
//   · là où l'on se bat, un marqueur de combat s'allume (épées pour la mêlée, arc pour le tir) ;
//   · les pertes s'inscrivent au-dessus de la troupe, vers la fin.
// Les troupes suivent les rues et les routes (le même calcul de chemin que l'axe de marche de la feuille d'ordres).
// Tout vient de la vue du camp : le film ne montre rien que la carte ne montre déjà.
//
//   creerFilmPage({ carte, lire, api, esc, etat: () => état, pions, marquesObs, siege, avis }) → { jouer, bouton }

const STYLE = `
/* Le lecteur se réduit à un seul bouton rond, au-dessus de la barre des zones : pause pendant le film, puis « rejouer ».
   Le curseur, le résumé et la croix restent dans la page (clavier, infobulle) mais ne prennent plus de place sur la carte. */
#film { position: fixed; left: 50%; bottom: 72px; transform: translateX(-50%); z-index: 40; display: none; align-items: center;
  padding: 3px; border-radius: 50%; background: rgba(30, 26, 22, .88); color: #f3ead8; font: 14px/1.2 inherit; box-shadow: 0 3px 12px rgba(0,0,0,.4); }
#film input[type=range], #film .quoi, #film .fermer { display: none; }
#film .lecture { width: 30px; height: 30px; padding: 0; border-radius: 50%; text-align: center; line-height: 30px; }
#film.ouvert { display: flex; }
#film button { all: unset; cursor: pointer; padding: 2px 8px; border-radius: 6px; font-size: 16px; }
#film button:hover { background: rgba(255,255,255,.15); }
#film input[type=range] { width: min(38vw, 420px); accent-color: #d9a441; }
#film .quoi { font-size: 12px; opacity: .8; white-space: nowrap; }
.film-trace { fill: none; stroke: #d9a441; stroke-width: 2.5; stroke-dasharray: 7 5; stroke-linecap: round; vector-effect: non-scaling-stroke; opacity: .85; pointer-events: none; }
.film-trace.obs { stroke: #4d7a52; opacity: .6; }
.film-trace.cavalier { stroke: #f3ead8; stroke-width: 1.5; stroke-dasharray: 2 5; opacity: .7; }
/* les pointillés coulent doucement du départ vers l'arrivée : le sens de la marche se lit d'un coup d'œil */
.film-trace { animation: film-coule 1.8s linear infinite; }
.film-trace.cavalier { animation: film-coule-cav 1.4s linear infinite; }
@keyframes film-coule { to { stroke-dashoffset: -12; } }
@keyframes film-coule-cav { to { stroke-dashoffset: -7; } }
@media (prefers-reduced-motion: reduce) { .film-trace, .film-trace.cavalier { animation: none; } }
.film-depart circle { fill: none; stroke: #d9a441; stroke-width: 2; stroke-dasharray: 4 3; }
.film-cavalier text { font-size: 20px; text-anchor: middle; dominant-baseline: central; paint-order: stroke; stroke: #1e1a16; stroke-width: 3px; }
.film-perte text { font: 700 15px sans-serif; fill: #c0392b; text-anchor: middle; paint-order: stroke; stroke: #fff; stroke-width: 3.5px; }
.film-combat circle { fill: rgba(192, 57, 43, .88); stroke: #fff; stroke-width: 2.5; }
.film-combat text { font-size: 19px; text-anchor: middle; dominant-baseline: central; }
.film-combat { animation: film-pouls .8s ease-out 3; }
.film-nouveau { animation: film-pouls .9s ease-out 2; }
@keyframes film-pouls { 0% { opacity: 0; } 40% { opacity: 1; filter: drop-shadow(0 0 9px #fff); } 100% { opacity: 1; filter: none; } }
`;
const DUREE_MS = 22000;
const SVG = 'http://www.w3.org/2000/svg';

export function creerFilmPage(d) {
  const { carte } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const panneau = Object.assign(document.createElement('div'), { id: 'film' });
  panneau.innerHTML = '<button class="lecture" title="Lecture ou pause (Espace)">⏸</button><input type="range" min="0" max="1000" value="0" aria-label="Avancement du film du tour"><span class="quoi"></span><button class="fermer" title="Fermer (Échap)">×</button>';
  document.body.appendChild(panneau);
  const curseur = panneau.querySelector('input'), bLecture = panneau.querySelector('.lecture'), quoi = panneau.querySelector('.quoi');

  let S = null;        // le scénario en cours : { marches, nouveaux, cavaliers, pertes, traces, marques }
  let t = 0, enLecture = false, dernier = 0, rafId = 0, finAuto = 0;

  const tourDe = (e) => e.partie?.tour ?? e.tour;
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const entre = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const borne = (x) => Math.max(0, Math.min(1, x));
  /** Le point à la fraction k d'une ligne brisée. */
  function surLigne(pts, k) {
    const longs = pts.slice(1).map((p, i) => dist(pts[i], p)), total = longs.reduce((s, x) => s + x, 0) || 1;
    let reste = borne(k) * total;
    for (let i = 0; i < longs.length; i++) { if (reste <= longs[i]) return entre(pts[i], pts[i + 1], longs[i] ? reste / longs[i] : 0); reste -= longs[i]; }
    return pts[pts.length - 1];
  }

  /** Ce qui a changé entre la photo et maintenant. */
  /** Le chemin d'une troupe par le réseau ; la ligne droite ne sert qu'en l'absence de chemin calculable. */
  function chemin(f, de, vers) {
    try {
      const pts = d.tracer?.(f, de, vers);
      if (Array.isArray(pts) && pts.length > 1) return [de, ...pts.slice(1, -1), vers];
    } catch { /* pas de chemin : tout droit */ }
    return [de, vers];
  }
  function scenario(avant, engages) {
    const e = d.etat(), A = new Map((avant.forces || []).map((f) => [f.id, f])), OA = new Map((avant.observations || []).map((o) => [o.id, o]));
    const marches = [], pertes = [], nouveaux = [], cavaliers = [];
    for (const f of e.forces || []) {
      const a = A.get(f.id);
      if (!a || f.a_bord_de || f.x == null || a.x == null) continue;
      const de = [a.x, a.y], vers = [f.x, f.y], l = dist(de, vers);
      if (l > 25) { const pts = chemin(f, de, vers); marches.push({ id: f.id, de, vers, pts, l: pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0), obs: false }); }
      if (a.effectif > 0 && f.effectif != null && f.effectif < a.effectif) pertes.push({ x: f.x, y: f.y, texte: `−${a.effectif - f.effectif}` });
      else if (f.etat && f.etat !== a.etat && /d[ée]route|rendu|abattu|d[ée]truit/i.test(f.etat)) pertes.push({ x: f.x, y: f.y, texte: f.etat });
    }
    for (const o of e.observations || []) {
      if (o.x == null) continue;
      const a = OA.get(o.id);
      if (!a || a.x == null) { nouveaux.push(o.id); continue; }
      const de = [a.x, a.y], vers = [o.x, o.y], l = dist(de, vers);
      if (l > 25) marches.push({ id: o.id, de, vers, pts: [de, vers], l, obs: true });
    }
    const duTour = (m) => !d.photo || (m.parti_au_tour <= tourDe(e) - 1 && m.arrive_au_tour >= tourDe(e) - 1);      // la tribune a tous les cavaliers de la partie
    for (const m of e.messagers || []) if (Array.isArray(m.trajet) && m.trajet.length > 1 && duTour(m)) cavaliers.push({ pts: m.trajet, porteur: m.porteur, camp: m.camp || e.camp });
    // les cavaliers rentrés à la fin du tour d'avant (ils sont remis au tour qui vient de se jouer, pas à celui qui s'ouvre) :
    // le cavalier d'un commandant vient de sa bataille ; le vôtre a porté l'ordre puis est revenu (aller et retour)
    const joue = tourDe(e) - 1;
    for (const r of e.cavaliers?.rapports || []) {
      if (![joue, joue + 1].includes(r.remis_au_tour) || r.vient_de?.x == null || r.arrive_a?.x == null) continue;
      const loin = [r.vient_de.x, r.vient_de.y], ici = [r.arrive_a.x, r.arrive_a.y];
      if (dist(loin, ici) < 40) continue;      // de vive voix : personne n'a chevauché
      cavaliers.push(r.genre === 'retour' ? { pts: [ici, loin, ici], aller: true, porteur: 'cavalier', camp: e.camp } : { pts: [loin, ici], retour: true, porteur: 'cavalier', camp: e.camp });
    }
    const lmax = Math.max(1, ...marches.map((m) => m.l));
    for (const m of marches) { m.t0 = 0.04; m.t1 = 0.04 + 0.78 * Math.max(0.35, m.l / lmax); }
    nouveaux.forEach((id, i) => { nouveaux[i] = { id, a: 0.4 + 0.4 * (i / Math.max(1, nouveaux.length)), fait: false }; });
    cavaliers.forEach((c) => { c.t0 = c.retour ? 0.45 : 0.02; c.t1 = c.retour || c.aller ? 0.92 : 0.5; });
    // les combats : les engagés proches les uns des autres ne font qu'un marqueur
    const combats = [];
    for (const g of engages || []) {
      const c = combats.find((k) => dist([k.x, k.y], [g.x, g.y]) < 260);
      if (c) { c.x = (c.x * c.n + g.x) / (c.n + 1); c.y = (c.y * c.n + g.y) / (c.n + 1); c.n++; if (/m[eê]l/i.test(g.genre)) c.melee = true; }
      else combats.push({ x: g.x, y: g.y, n: 1, melee: /m[eê]l/i.test(g.genre) });
    }
    return { marches, pertes, nouveaux, cavaliers, combats, traces: [], marques: [] };
  }

  function monter() {
    const parent = carte.gDessus.parentNode, g = document.createElementNS(SVG, 'g');
    g.setAttribute('class', 'film-traces');
    parent.insertBefore(g, carte.gPions || carte.gDessus);
    S.g = g;
    const ligne = (classe) => { const l = document.createElementNS(SVG, 'polyline'); l.setAttribute('class', 'film-trace ' + classe); g.appendChild(l); return l; };
    for (const m of S.marches) {
      m.trace = ligne(m.obs ? 'obs' : '');
      if (!m.obs) { const dep = carte.marque(carte.gObservations || carte.gDessus, m.de[0], m.de[1]); dep.el.setAttribute('class', 'film-depart'); dep.el.innerHTML = '<circle r="11"/>'; S.marques.push(dep); }
    }
    for (const c of S.cavaliers) {
      c.trace = ligne('cavalier');
      c.marque = carte.marque(carte.gDessus, c.pts[0][0], c.pts[0][1]); c.marque.el.setAttribute('class', 'film-cavalier');
      c.marque.el.innerHTML = c.porteur && c.porteur !== 'cavalier' ? `<text>${({ barque: '🛶', dragon: '🐉', coureur: '🏃' })[c.porteur] || '✉️'}</text>` : `<rect x="-14" y="-14" width="28" height="28" rx="6" fill="#fffdf6" stroke="#1f4a7a" stroke-width="1.5"/><image href="/pions/${c.camp || 'noirs'}/eclaireurs.svg" x="-13" y="-13" width="26" height="26"/>`;
      S.marques.push(c.marque);
    }
    for (const c of S.combats) { c.marque = carte.marque(carte.gDessus, c.x, c.y); c.marque.el.setAttribute('class', 'film-combat'); c.marque.el.innerHTML = `<title>${c.melee ? 'On se bat au corps à corps' : 'On se tire dessus'}</title><circle r="15"/><text>${c.melee ? '⚔️' : '🏹'}</text>`; c.marque.el.style.display = 'none'; S.marques.push(c.marque); }
    for (const p of S.pertes) { p.marque = carte.marque(carte.gDessus, p.x, p.y); p.marque.el.setAttribute('class', 'film-perte'); p.marque.el.innerHTML = `<text y="-30">${d.esc(p.texte)}</text>`; p.marque.el.style.display = 'none'; S.marques.push(p.marque); }
  }

  // la couche de la carte est en points d'écran : les traces se redessinent à chaque image, la carte peut bouger dessous
  const E = (p) => carte.versEcran(p[0], p[1]).map((n) => Math.round(n * 10) / 10).join(',');
  function peindre() {
    if (!S) return;
    for (const m of S.marches) {
      const k0 = borne((t - m.t0) / (m.t1 - m.t0)), k = k0 * k0 * (3 - 2 * k0), p = surLigne(m.pts, k);
      const mq = (m.obs ? d.marquesObs : d.pions).get(m.id);
      if (mq) carte.deplacerMarque(mq, p[0], p[1]);
      const n = Math.min(90, Math.max(8, m.pts.length * 2)), faits = []; for (let i = 0; i <= n; i++) if (i / n <= k) faits.push(E(surLigne(m.pts, i / n)));
      m.trace.setAttribute('points', [...faits, E(p)].join(' '));
    }
    for (const c of S.cavaliers) {
      const k = borne((t - c.t0) / (c.t1 - c.t0)), p = surLigne(c.pts, k);
      carte.deplacerMarque(c.marque, p[0], p[1]);
      c.marque.el.style.display = t < c.t0 || t > c.t1 + 0.04 ? 'none' : '';
      const faits = []; for (let i = 0; i <= 24; i++) if (i / 24 <= k) faits.push(E(surLigne(c.pts, i / 24)));
      c.trace.setAttribute('points', [...faits, E(p)].join(' '));
    }
    for (const n of S.nouveaux) {
      const el = d.marquesObs.get(n.id)?.el;
      if (!el) continue;
      if (t < n.a) { el.style.visibility = 'hidden'; el.classList.remove('film-nouveau'); n.fait = false; }
      else { el.style.visibility = ''; if (!n.fait) { n.fait = true; el.classList.add('film-nouveau'); } }
    }
    for (const c of S.combats) c.marque.el.style.display = t >= 0.62 ? '' : 'none';
    for (const p of S.pertes) p.marque.el.style.display = t >= 0.82 ? '' : 'none';
    if (document.activeElement !== curseur || enLecture) curseur.value = String(Math.round(t * 1000));
    bLecture.textContent = enLecture ? '⏸' : (t >= 1 ? '↺' : '▶');
  }

  function pas(maintenant) {
    if (!S) return;
    if (enLecture) { t = borne(t + (maintenant - dernier) / DUREE_MS); if (t >= 1) { enLecture = false; clearTimeout(finAuto); finAuto = setTimeout(() => { if (S && !enLecture && t >= 1) fermer(); }, 6000); } }      // fini : le bouton « rejouer » reste six secondes, puis la carte reprend sa place
    dernier = maintenant;
    peindre();
    rafId = requestAnimationFrame(pas);
  }
  function lecture(oui) {
    enLecture = oui;
    cancelAnimationFrame(rafId);
    if (oui && t >= 1) t = 0;
    dernier = performance.now(); rafId = requestAnimationFrame(pas);
  }
  function fermer() {
    if (!S) return;
    cancelAnimationFrame(rafId); enLecture = false; t = 1; peindre();      // tout revient à sa vraie place
    for (const n of S.nouveaux) { const el = d.marquesObs.get(n.id)?.el; if (el) { el.style.visibility = ''; el.classList.remove('film-nouveau'); } }
    for (const m of S.marques) carte.retirerMarque(m);
    S.g?.remove(); S = null;
    panneau.classList.remove('ouvert');
  }

  /** Charge la photo du tour d'avant et joue. `discret` : ne rien dire s'il n'y a rien à montrer. */
  async function jouer({ discret = false } = {}) {
    fermer();
    let r = null;
    // la tribune n'a pas de photo sur le serveur : la page donne elle-même les places d'avant (d.photo, page/table.js)
    try { r = d.photo ? await d.photo() : await d.lire(d.api('film')); } catch { /* serveur pas encore à jour */ }
    if (!r?.avant) { if (!discret) d.avis?.("Pas encore de film pour ce tour : la photo du tour d'avant n'a pas été prise. Il y en aura un au tour prochain."); return false; }
    const s = scenario(r.avant, r.engages);
    if (!s.marches.length && !s.pertes.length && !s.nouveaux.length && !s.cavaliers.length && !s.combats.length) { if (!discret) d.avis?.("Rien n'a bougé sur la carte depuis le tour d'avant."); return false; }
    S = s; t = 0;
    monter();
    const n = s.marches.filter((m) => !m.obs).length;
    panneau.title = quoi.textContent = `Tour ${r.avant.tour} → ${r.tour} · ${n} troupe${n > 1 ? 's' : ''} en marche${s.nouveaux.length ? ` · ${s.nouveaux.length} découverte${s.nouveaux.length > 1 ? 's' : ''}` : ''}${s.combats.length ? ` · ${s.combats.length} combat${s.combats.length > 1 ? 's' : ''}` : ''}${s.pertes.length ? ` · ${s.pertes.length} perte${s.pertes.length > 1 ? 's' : ''}` : ''}`;
    panneau.classList.add('ouvert');
    lecture(true);
    return true;
  }

  bLecture.addEventListener('click', () => lecture(!enLecture));
  panneau.querySelector('.fermer').addEventListener('click', fermer);
  curseur.addEventListener('input', () => { enLecture = false; t = Number(curseur.value) / 1000; });
  document.addEventListener('keydown', (ev) => {
    if (!S || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) && ev.target !== curseur) return;
    if (ev.key === 'Escape') fermer();
    else if (ev.key === ' ') { ev.preventDefault(); lecture(!enLecture); }
  });

  /** Le bouton de la barre de la carte. */
  function bouton() {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = '↺ Le tour'; b.title = "Rejouer sur la carte ce qui s'est passé au tour d'avant : marches, cavaliers, découvertes, pertes.";
    b.addEventListener('click', () => jouer());
    return b;
  }

  // À l'arrivée sur un tour neuf : le film se joue une fois, de lui-même.
  try {
    const cle = `film-vu:${d.siege}`, tour = tourDe(d.etat());
    if (Number(localStorage.getItem(cle)) !== tour) setTimeout(async () => { if (await jouer({ discret: true })) localStorage.setItem(cle, String(tour)); }, 1800);
  } catch { /* sans mémoire locale : seulement au bouton */ }

  return { jouer, bouton, fermer };
}
