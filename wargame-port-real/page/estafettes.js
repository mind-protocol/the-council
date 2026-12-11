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
.estafette-lettres { position: absolute; inset: 0; z-index: 4; overflow: hidden; pointer-events: none; }
.estafette-lettres svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.estafette-lettres .fil { stroke: #1f4a7a; stroke-width: 1.5; stroke-dasharray: 3 3; }
.estafette-lettre { display: none; position: absolute; left: 0; top: 0; transform: translate(-50%, -100%); width: min(310px, 42vw); max-height: 126px; overflow: hidden; pointer-events: auto; cursor: pointer; padding: 7px 9px; border: 2px solid #1f4a7a; border-radius: 9px; background: color-mix(in srgb, #eef3f8 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); color: color-mix(in srgb, #251f19 var(--part-texte, 100%), var(--nuit-texte, #efe7d6)); box-shadow: 0 2px 8px #0005; font-size: 11px; line-height: 1.3; }
.estafette-lettre .entete { display: flex; align-items: center; gap: 6px; font-weight: 700; }
.estafette-lettre .entete img { width: 25px; height: 29px; object-fit: contain; flex: 0 0 auto; }
.estafette-lettre .entete small { display: block; font-weight: 400; opacity: .8; }
.estafette-lettre .statuts { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 5px; }
.estafette-lettre .statut { display: inline-flex; gap: 4px; padding: 2px 5px; border: 1px solid #aebdca; border-radius: 10px; background: #fff9; white-space: nowrap; }
.estafette-lettre .statut b { font-weight: 700; }
.estafette-lettre[data-etat="attend"] { border-color: #9b711e; }
.estafette-lettre[data-etat="retour"] { border-color: #7a4a1f; }
.estafette-lettre .extrait { display: block; margin-top: 3px; }
.estafette-lettre.ouverte { display: block; width: min(430px, 72vw); max-height: min(64vh, 560px); overflow: auto; cursor: default; }
.estafette-lettre.ouverte .extrait { display: none; }
.estafette-lettre .badge-etat { margin-left: auto; padding: 2px 6px; border-radius: 10px; background: #dce8f2; color: #1f4a7a; white-space: nowrap; }
.estafette-lettre[data-etat="attend"] .badge-etat { background: #f3e7c9; color: #73520b; }
.estafette-lettre[data-etat="retour"] .badge-etat { background: #ead9c8; color: #7a4a1f; }
.estafette-lettre .champs { display: none; }
.estafette-lettre.ouverte .champs { display: block; margin-top: 7px; }
.estafette-lettre .champs label { display: block; margin-top: 5px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.estafette-lettre .champs textarea { display: block; width: 100%; min-height: 42px; padding: 4px 6px; resize: vertical; border: 1px solid #aebdca; border-radius: 4px; background: #fffdf6; color: #251f19; font: inherit; font-size: 12px; line-height: 1.35; }
.estafette-lettre .actions { display: flex; gap: 6px; align-items: center; margin-top: 7px; }
.estafette-lettre .actions button { padding: 4px 8px; border: 1px solid #8095a8; border-radius: 4px; background: #fffdf6; cursor: pointer; }
.estafette-lettre .actions button.sauver { background: #1f4a7a; color: white; }
.estafette-lettre .actions small { flex: 1; }
@keyframes estafette-coule { to { stroke-dashoffset: -8; } }
@keyframes estafette-attend { 50% { opacity: .55; } }
@media (prefers-reduced-motion: reduce) { .estafette-trace, .estafette.attend { animation: none; } }
`;

export function creerEstafettesPage(d) {
  const { carte, svg, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const gTraces = svg('g', {}, carte.gTraces);
  const cavaliers = new Map();      // clé (tour:bataille) → { m, trace, lettre, pts, longs, total, t0, nom, pion, u }
  const hLettres = Object.assign(document.createElement('div'), { className: 'estafette-lettres' });
  const liensLettres = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); hLettres.append(liensLettres);
  document.getElementById('zone-carte')?.append(hLettres);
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
  function retirer(cle) { const c = cavaliers.get(cle); if (!c) return; carte.retirerMarque(c.m); c.trace.remove(); c.lettre?.remove(); c.lienLettre?.remove(); cavaliers.delete(cle); }

  function placerLettre(c) {
    if (!c.lettre?.isConnected || !hLettres.isConnected) return;
    const [sx, sy] = carte.versEcran(c.m.x, c.m.y), w = c.lettre.offsetWidth, h = c.lettre.offsetHeight;
    if (!w || !h) return;
    const L = carte.L || hLettres.clientWidth, H = carte.H || hLettres.clientHeight;
    const x = Math.max(4, Math.min(sx - w / 2, L - w - 4));
    const y = Math.max(42, Math.min(sy - h - 24 >= 42 ? sy - h - 24 : sy + 24, H - h - 4));
    c.lettre.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
    c.lienLettre.setAttribute('x1', sx.toFixed(1)); c.lienLettre.setAttribute('y1', sy.toFixed(1));
    c.lienLettre.setAttribute('x2', Math.max(x + 8, Math.min(sx, x + w - 8)).toFixed(1));
    c.lienLettre.setAttribute('y2', (y < sy ? y + h : y).toFixed(1));
  }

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
        const commandant = d.commandant?.(msg.bataille.id), chef = commandant?.nom || (typeof msg.bataille.chef === 'string' ? msg.bataille.chef : msg.bataille.chef?.nom || 'le commandant');
        const lettre = document.createElement('div'); lettre.className = 'estafette-lettre'; lettre.dataset.etat = 'route';
        const t0 = depart(cle, sc.scelles_le);
        const trajetMin = Math.max(1, Number(msg.acheminement?.minutes) || Number(msg.acheminement?.tours) * 60 || 60);
        const agitAuTour = Number(msg.acheminement?.agit_au_tour);
        const attenteTours = Number.isFinite(agitAuTour) ? Math.max(0, agitAuTour - Number(tour || 0)) : 0;
        const tArrivee = t0 + trajetMin * 60_000;
        const tRetour = tArrivee + attenteTours * 3_600_000 + Math.max(60, Number(e.rythme?.arbitre_s) || 180) * 1000;
        const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        const champ = (k, titre, n) => `<label>${titre}<textarea data-champ="${k}" maxlength="${n}">${esc(msg[k] || '')}</textarea></label>`;
        lettre.innerHTML = `<span class="entete">${commandant ? `<img src="/page/icones-commandants/${encodeURIComponent(commandant.id)}.svg" alt="">` : '✉'}<span>${esc(chef)}<small>${esc(commandant?.titre || msg.bataille.nom || '')} · ${esc(msg.bataille.nom || '')}</small></span><span class="badge-etat" data-badge-etat>En route</span></span>`
          + `<span class="statuts"><span class="statut"><b>Départ</b> ${heure(t0)}</span><span class="statut"><b>Arrivée estimée</b> ${heure(tArrivee)}</span><span class="statut"><b>Retour estimé</b> ${heure(tRetour)}</span></span>`
          + `<span class="extrait">${esc(String(msg.mission || '').replace(/\s+/g, ' ').slice(0, 135))}${String(msg.mission || '').length > 135 ? '…' : ''} · cliquer pour cadrer le trajet et ouvrir la lettre</span>`
          + `<span class="champs">${champ('mission', 'Mission', 900)}${champ('limite', 'Limite à ne pas franchir', 600)}${champ('imprevu', 'Devant l’imprévu', 900)}${champ('compte_rendu', 'Compte rendu attendu', 400)}<span class="actions"><button type="button" class="sauver" data-enregistrer>Enregistrer la lettre</button><button type="button" data-fermer>Fermer</button><small aria-live="polite"></small></span></span>`;
        lettre.title = 'Cliquer pour cadrer le trajet et ouvrir ou replier la lettre';
        lettre.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (ev.target.closest('textarea,button')) return;
          d.focusPath?.(c.pts);
          lettre.classList.toggle('ouverte'); placerLettre(c);
        });
        lettre.querySelector('[data-fermer]').addEventListener('click', (ev) => { ev.stopPropagation(); lettre.classList.remove('ouverte'); placerLettre(c); });
        lettre.querySelector('[data-enregistrer]').addEventListener('click', async (ev) => {
          ev.stopPropagation(); const bouton = ev.currentTarget, statut = lettre.querySelector('.actions small');
          bouton.disabled = true; statut.textContent = 'Enregistrement…';
          try {
            const champs = Object.fromEntries([...lettre.querySelectorAll('textarea[data-champ]')].map((x) => [x.dataset.champ, x.value]));
            await d.modifierMessage?.(msg.bataille.id, champs);
            statut.textContent = 'Lettre enregistrée';
          } catch (err) { statut.textContent = err?.message || 'Échec de l’enregistrement'; }
          finally { bouton.disabled = false; }
        });
        hLettres.append(lettre);
        const lienLettre = document.createElementNS('http://www.w3.org/2000/svg', 'line'); lienLettre.setAttribute('class', 'fil'); liensLettres.append(lienLettre);
        c = { m, trace, lettre, lienLettre, pts, longs, total: longs.reduce((s, l) => s + l, 0), t0, tArrivee, tRetour, bataille: msg.bataille.id, nom: msg.bataille.nom || '', chef, pion, etat: '' };
        m.el.addEventListener('click', (ev) => { ev.stopPropagation(); ouvrir(c.bataille); });
        d.bulle?.(m.el, () => `<strong>Cavalier du souverain</strong><span class="type">${esc(({ route: 'porte votre lettre', attend: 'lettre remise · attend le retour', retour: 'revient avec la réponse' })[c.etat] || 'porte votre lettre')}</span><span>Lettre pour ${esc(typeof c.chef === 'string' ? c.chef : c.chef?.nom || 'le commandant')}${c.nom ? ' — ' + esc(c.nom) : ''}</span>`);
        cavaliers.set(cle, c);
        placerLettre(c);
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
      placerLettre(c);
      const etat = retour ? 'retour' : attend ? 'attend' : 'route';
      if (etat !== c.etat) {
        c.etat = etat;
        c.lettre.dataset.etat = etat;
        const badge = c.lettre.querySelector('[data-badge-etat]');
        if (badge) badge.textContent = retour ? 'Retour en cours' : attend ? 'Remise au commandant' : 'En route';
        c.m.el.classList.toggle('retour', retour); c.m.el.classList.toggle('attend', attend);
        c.trace.classList.toggle('retour', retour); c.trace.classList.toggle('attend', attend);
        d.onStatusChange?.();
      }
    }
    boucle = requestAnimationFrame(image);
  }

  setInterval(accorder, 500);
  carte.on('vue', () => { for (const c of cavaliers.values()) placerLettre(c); });
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { for (const c of cavaliers.values()) placerLettre(c); }).observe(hLettres);
  accorder();
  function ouvrir(bataille) {
    const c = [...cavaliers.values()].find((x) => x.bataille === bataille);
    if (!c) return false;
    d.focusPath?.(c.pts);
    for (const x of cavaliers.values()) x.lettre?.classList.toggle('ouverte', x === c);
    placerLettre(c);
    return true;
  }
  function info(bataille) {
    const c = [...cavaliers.values()].find((x) => x.bataille === bataille);
    return c ? { etat: c.etat, depart: c.t0, arrivee: c.tArrivee, retour: c.tRetour } : null;
  }
  return { porte: (pionId) => [...cavaliers.values()].some((c) => c.pion === pionId), nombre: () => cavaliers.size, ouvrir, info };
}
