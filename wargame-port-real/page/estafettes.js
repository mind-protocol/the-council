// LES CAVALIERS DU SOUVERAIN, EN DIRECT SUR LA CARTE.
//
// Dès qu'une lettre (ou une réponse à une demande) est scellée et part par cavalier, un cavalier quitte le souverain et
// chevauche vers le commandant, par les routes. Ce n'est pas une règle : c'est une horloge à cheval.
//   - L'ALLER dure le temps que les commandants mettent d'habitude à écrire leurs ordres (etat.rythme.commandants_s,
//     médiane des tours passés ; une minute sans historique). Arrivé, le cavalier attend auprès du commandant.
//   - LE RETOUR suit l'arbitre : il part quand l'arbitre commence à résoudre le tour et avance comme lui
//     (tour_etat.en_cours : `ecoule_s` sur `estime_s`, ou etat.rythme.arbitre_s). Il rentre quand le tour s'ouvre.
// Le module se tient seul : il relit l'état deux fois par seconde, rien à appeler quand l'état change.
//
//   creerEstafettesPage({ carte, svg, etat: () => etat, forces: Map, bulle: (el, html) => …, esc, tracer: (A, B) => points | null })
//     → { porte(pionId), nombre() }      porte : un cavalier en direct va vers ce pion (la table ne le dessine pas deux fois)

const STYLE = `
.estafette .halo-route { fill: none; stroke: #1f4a7a; stroke-width: 3; }
.estafette { cursor: help; }
.estafette.attend { animation: estafette-attend 1.6s ease-in-out infinite; }
.estafette.retour .halo-route { stroke: #c98a2b; }
.estafette-trace { stroke: #1f4a7a; stroke-width: 2; stroke-dasharray: 2 6; opacity: .55; fill: none; vector-effect: non-scaling-stroke; stroke-linecap: round; pointer-events: none; animation: estafette-coule 1.4s linear infinite; }
.estafette-trace.retour { stroke: #7a4a1f; animation-direction: reverse; }
.estafette-trace.attend { animation: none; opacity: .3; }
@keyframes estafette-coule { to { stroke-dashoffset: -8; } }
@keyframes estafette-attend { 50% { opacity: .55; } }
@media (prefers-reduced-motion: reduce) { .estafette-trace, .estafette.attend { animation: none; } }
`;

export function creerEstafettesPage(d) {
  const { carte, svg, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const gTraces = svg('g', {}, carte.gTraces);
  const cavaliers = new Map();      // clé (tour:bataille) → { m, trace, pts, longs, total, t0, nom, pion, u }
  const ouvertA = Date.now();
  let recu = { ecoule: null, a: 0 }, boucle = 0, compte = 0;

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function chemin(de, vers) {
    try {
      const pts = d.tracer?.(de, vers);
      if (Array.isArray(pts) && pts.length > 1) {
        let l = 0; for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]);
        if (l <= 3 * dist(de, vers) + 200) return [de, ...pts.slice(1, -1), vers];
      }
    } catch { /* pas de chemin : tout droit */ }
    return [de, vers];
  }
  function point(c, u) {
    let reste = Math.max(0, Math.min(1, u)) * c.total;
    for (let i = 0; i < c.longs.length; i++) {
      if (reste <= c.longs[i] || i === c.longs.length - 1) { const k = c.longs[i] ? Math.min(1, reste / c.longs[i]) : 0; return [c.pts[i][0] + (c.pts[i + 1][0] - c.pts[i][0]) * k, c.pts[i][1] + (c.pts[i + 1][1] - c.pts[i][1]) * k]; }
      reste -= c.longs[i];
    }
    return c.pts[0];
  }
  /** Quand cette lettre est partie : retenu pour la session, pour qu'un rechargement ne fasse pas repartir le cavalier. */
  function depart(cle, scellesLe) {
    const k = 'estafette:' + cle;
    let t = null;
    try { t = Number(sessionStorage.getItem(k)) || null; } catch { /* sans mémoire */ }
    if (!t) {
      const s = Date.parse(scellesLe || '');
      t = Date.now() - ouvertA < 4000 && Number.isFinite(s) ? s : Date.now();      // page tout juste ouverte : la lettre est partie quand elle a été scellée
      try { sessionStorage.setItem(k, String(t)); } catch { /* tant pis */ }
    }
    return t;
  }
  function retirer(cle) { const c = cavaliers.get(cle); if (!c) return; carte.retirerMarque(c.m); c.trace.remove(); cavaliers.delete(cle); }

  /** Aligne les cavaliers sur l'état : un par lettre scellée ce tour qui part à cheval. */
  function accorder() {
    const e = d.etat(), sc = e?.messages_scelles, tour = e?.partie?.tour, ch = e?.chef;
    const vus = new Set();
    if (sc && Array.isArray(sc.messages) && ch?.x != null && e.tour_etat?.etape !== 'finie') {
      for (const msg of sc.messages) {
        if (msg.acheminement?.moyen !== 'cavalier' || !msg.bataille?.id) continue;
        const pion = (e.batailles || []).find((b) => b.id === msg.bataille.id)?.chef?.pion, f = pion ? d.forces.get(pion) : null;
        if (!f || f.x == null) continue;
        const cle = `${e.moi}:${tour}:${msg.bataille.id}`;
        vus.add(cle);
        let c = cavaliers.get(cle);
        const de = [ch.x, ch.y], vers = [f.x, f.y];
        if (c && (dist(c.pts[0], de) > 30 || dist(c.pts.at(-1), vers) > 30)) { retirer(cle); c = null; }      // le souverain ou le commandant a bougé
        if (c) continue;
        if (dist(de, vers) < 40) continue;
        const pts = chemin(de, vers), longs = pts.slice(1).map((q, i) => dist(pts[i], q));
        const trace = svg('path', { class: 'estafette-trace', d: 'M' + pts.map((q) => Math.round(q[0]) + ' ' + Math.round(q[1])).join('L') }, gTraces);
        const m = carte.marque(carte.gDessus, de[0], de[1]);
        m.echelle = 0.6; m.decale = [0, 0];      // à la taille des pions, en petit
        m.el.setAttribute('class', 'estafette');
        m.el.setAttribute('data-prise', '1');
        m.el.innerHTML = `<rect class="halo-route" x="-23" y="-23" width="46" height="46" rx="7"/><image href="${esc(d.image?.() || '')}" x="-20" y="-20" width="40" height="40"/>`;
        carte._placer(m);
        c = { m, trace, pts, longs, total: longs.reduce((s, l) => s + l, 0), t0: depart(cle, sc.scelles_le), nom: msg.bataille.nom || '', chef: msg.bataille.chef || '', pion, etat: '' };
        d.bulle?.(m.el, () => `<strong>Cavalier du souverain</strong><span class="type">${esc(c.etat)}</span><span>Lettre pour ${esc(typeof c.chef === 'string' ? c.chef : c.chef?.nom || 'le commandant')}${c.nom ? ' — ' + esc(c.nom) : ''}</span>`);
        cavaliers.set(cle, c);
      }
    }
    for (const cle of [...cavaliers.keys()]) if (!vus.has(cle)) retirer(cle);
    if (cavaliers.size !== compte) { compte = cavaliers.size; d.change?.(); }
    // l'horloge de l'arbitre : on note quand son compteur a été lu
    const ec = e?.tour_etat?.en_cours;
    if (ec?.quoi === 'mj' && Number.isFinite(ec.ecoule_s)) { if (ec.ecoule_s !== recu.ecoule) recu = { ecoule: ec.ecoule_s, a: Date.now() }; } else recu = { ecoule: null, a: 0 };
    if (cavaliers.size && !boucle) boucle = requestAnimationFrame(image);
  }

  function image() {
    boucle = 0;
    if (!cavaliers.size) return;
    const e = d.etat(), maintenant = Date.now(), ec = e?.tour_etat?.en_cours, mj = ec?.quoi === 'mj' || e?.tour_etat?.etape === 'mj';
    const aller = Math.max(15, Number(e?.rythme?.commandants_s) || 60) * 1000;
    const estime = (ec?.estime_s > 0 ? ec.estime_s : Number(e?.rythme?.arbitre_s) || 180) * 1000;
    const depuis = Date.parse(ec?.depuis || '');
    const ecoule = recu.ecoule != null ? recu.ecoule * 1000 + (maintenant - recu.a) : mj && Number.isFinite(depuis) ? maintenant - depuis : 0;
    const f = mj ? Math.max(0, Math.min(0.97, ecoule / estime)) : 0;      // la part du tour que l'arbitre a résolue
    for (const c of cavaliers.values()) {
      const va = Math.max(0, Math.min(1, (maintenant - c.t0) / aller));
      const u = va * (1 - f), retour = mj && f > 0, attend = !retour && va >= 1;
      const q = point(c, u);
      if (Math.abs(q[0] - c.m.x) > 0.4 || Math.abs(q[1] - c.m.y) > 0.4) {
        carte.deplacerMarque(c.m, q[0], q[1]);
      }
      const etat = retour ? 'revient avec la réponse — rentre quand l\'arbitre rend le tour' : attend ? 'lettre remise — attend auprès du commandant' : 'porte votre lettre';
      if (etat !== c.etat) {
        c.etat = etat;
        c.m.el.classList.toggle('retour', retour); c.m.el.classList.toggle('attend', attend);
        c.trace.classList.toggle('retour', retour); c.trace.classList.toggle('attend', attend);
      }
    }
    boucle = requestAnimationFrame(image);
  }

  setInterval(accorder, 500);
  accorder();
  return { porte: (pionId) => [...cavaliers.values()].some((c) => c.pion === pionId), nombre: () => cavaliers.size };
}
