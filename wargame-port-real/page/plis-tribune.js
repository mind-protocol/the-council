// LES LETTRES DES DEUX CAMPS, VUES DE LA TRIBUNE.
//
// Dès qu'un souverain rend sa feuille, chacune de ses lettres à un commandant de bataille (un ordre qui porte
// « message », outils/messages-commandants.mjs) part sur la carte : un cavalier quitte le souverain et chevauche vers
// le commandant, par les routes, et la lettre se lit dans une bulle au-dessus de lui. Un commandant à portée de voix
// n'a pas de cavalier : la bulle se pose sur lui. Ce n'est pas une règle, c'est un affichage : l'aller dure une minute,
// puis le cavalier reste auprès du commandant jusqu'à la fin du tour. Seule la tribune (l'arbitre) s'en sert : elle
// voit les feuilles des deux camps (etat.feuilles).
//   clic sur une bulle : elle se replie en une petite enveloppe (et se rouvre) ; le texte entier au survol
//   pendant un déroulé du commentateur, les bulles s'effacent (règle « .deroule .parole » de style.css)
//
//   creerPlisTribune({ carte, svg, esc, etat: () => etat, forces: Map, brancherBulle, couleurDe, tracer, image: (camp) => url })
//     → { nombre() }

const STYLE = `
#plis-tribune, .calendrier-souverain { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 3; }
#plis-tribune.masque { display: none; }
.calendrier-souverain.masque { display: none; }
.calendrier-souverain .chemin-victoire { margin-top: .7em; padding-top: .5em; border-top: 1px solid rgba(0,0,0,.15); }
.calendrier-souverain .cap { font-style: italic; }
#plis-tribune .liens, .calendrier-souverain .liens { position: absolute; inset: 0; width: 100%; height: 100%; }
#plis-tribune .liens line, .calendrier-souverain .liens line { stroke-width: 1.5; stroke-dasharray: 3 3; }
.parole.pli-tribune { max-width: 300px; text-align: left; border-width: 2px; cursor: pointer; font-size: 12px; line-height: 1.3; }
.parole.pli-tribune .rang { left: 8px; top: -10px; max-width: 210px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.parole.pli-tribune .dit { margin-top: 5px; display: block !important; -webkit-line-clamp: unset !important; max-height: none !important; overflow: visible !important; white-space: normal; }
.parole.pli-tribune .etat { display: block; margin-top: 3px; font-size: 10.5px; font-style: italic; opacity: .75; }
.parole.pli-tribune.plie { padding: 2px 6px; }
.parole.pli-tribune.plie .dit, .parole.pli-tribune.plie .etat { display: none !important; }
.parole.pli-tribune.plie .rang { position: static; display: inline-block; max-width: 120px; }
.parole.pli-tribune .complet { display: none; margin-top: 5px; }
.parole.pli-tribune .complet p { margin: 0 0 5px; }
.parole.pli-tribune.entier { max-width: 420px; max-height: min(65vh, 520px); box-sizing: border-box; overflow-y: auto; overscroll-behavior: contain; z-index: 6; }
.parole.pli-tribune.entier .dit { display: none !important; }
.parole.pli-tribune.entier .complet { display: block; }
.parole.pli-tribune.entier .rang { position: static; display: inline-block; max-width: 380px; }
.parole.pli-tribune:hover { z-index: 5; }
.pli-cavalier .halo-route { fill: #fffdf8; stroke-width: 3; }
.pli-trace { stroke-width: 2; stroke-dasharray: 2 6; opacity: .6; fill: none; vector-effect: non-scaling-stroke; stroke-linecap: round; pointer-events: none; }
`;
const NS = 'http://www.w3.org/2000/svg';
const ALLER_MS = 60000, LECTURE_MS = 5000;      // chaque lettre se lit en entier cinq secondes, l'une après l'autre, puis se replie
const coupe = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function creerPlisTribune(d) {
  const { carte, svg, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const hote = Object.assign(document.createElement('div'), { id: 'plis-tribune' });
  const liens = document.createElementNS(NS, 'svg');
  liens.setAttribute('class', 'liens');
  hote.append(liens);
  const gTraces = svg('g', {}, carte.gTraces);
  const plis = new Map();      // clé (tour:siège:bataille) → { el, lien, m, trace, pts, longs, total, t0, x, y, arrive }
  const ouvertA = Date.now();
  let boucle = 0, minuterieImage = 0, prochain = 0;      // prochain : l'heure où la lettre suivante pourra s'ouvrir

  const monter = () => { if (hote.isConnected) return true; const z = document.getElementById('zone-carte'); if (!z) return false; z.append(hote); return true; };
  function chemin(de, vers) {
    try {
      const pts = d.tracer?.(de, vers);
      if (Array.isArray(pts) && pts.length > 1) return [de, ...pts.slice(1, -1), vers];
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
  /** Quand la lettre est partie : à la remise de la feuille ; retenu pour la session, pour qu'un rechargement ne fasse pas repartir le cavalier. */
  function depart(cle, renduLe) {
    const k = 'pli-tribune:' + cle;
    let t = null;
    try { t = Number(sessionStorage.getItem(k)) || null; } catch { /* sans mémoire */ }
    if (!t) {
      const s = Date.parse(renduLe || '');
      t = Date.now() - ouvertA < 4000 && Number.isFinite(s) ? s : Date.now();      // page tout juste ouverte : la lettre est partie quand la feuille a été rendue
      try { sessionStorage.setItem(k, String(t)); } catch { /* tant pis */ }
    }
    return t;
  }
  function retirer(cle) {
    const c = plis.get(cle); if (!c) return;
    c.el.remove(); c.lien.remove();
    if (c.m) carte.retirerMarque(c.m);
    c.trace?.remove();
    plis.delete(cle);
  }

  /** Chaque bulle au-dessus de son cavalier (ou de son commandant), reliée à lui. */
  function placer() {
    if (!hote.isConnected) return;
    const L = carte.L || hote.clientWidth, H = carte.H || hote.clientHeight;
    for (const c of plis.values()) {
      const [sx, sy] = carte.versEcran(c.x, c.y), w = c.el.offsetWidth, h = c.el.offsetHeight;
      const hors = !w || sx < -40 || sy < -40 || sx > L + 40 || sy > H + 40;
      c.el.style.visibility = hors && w ? 'hidden' : '';
      c.lien.style.display = hors ? 'none' : '';
      if (hors) continue;
      const x = Math.max(4, Math.min(sx - w / 2, L - w - 4));
      const y = Math.max(44, Math.min(sy - h - 24 >= 44 ? sy - h - 24 : sy + 24, H - h - 6));      // jamais coupée par le bord de la carte
      c.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
      for (const [k, v] of Object.entries({ x1: sx, y1: sy, x2: Math.max(x + 8, Math.min(sx, x + w - 8)), y2: y < sy ? y + h : y })) c.lien.setAttribute(k, v.toFixed(1));
    }
  }

  /** Où se tient le souverain de ce siège : son pion (un dragon, une personne) ou son lieu. */
  function lieuDuSouverain(e, siege) {
    const ch = e.sieges?.[siege]?.chef, f = ch?.pion ? d.forces.get(ch.pion) : null;
    if (f?.x != null) return [f.x, f.y];
    return ch?.x != null ? [ch.x, ch.y] : null;
  }

  /** Aligne les lettres sur l'état : une par lettre des feuilles rendues ce tour. */
  function accorder() {
    const e = d.etat(), tour = e?.partie?.tour, vus = new Set();
    if (e?.feuilles && e.tour_etat?.etape !== 'finie' && monter()) {
      for (const [siege, f] of Object.entries(e.feuilles)) {
        if (!f || f.provisoire) continue;
        const de = lieuDuSouverain(e, siege), couleur = d.couleurDe?.(siege) || '#6b5a36', nomS = e.sieges?.[siege]?.nom || siege;
        for (const o of f.ordres || []) {
          if (!o?.message?.mission || !o.bataille?.id) continue;
          const pion = d.forces.get(o.unite?.id) || (o.bataille.membres || []).map((m) => d.forces.get(m.id)).find((x) => x?.x != null);
          if (!pion || pion.x == null) continue;
          const cle = `${tour}:${siege}:${o.bataille.id}`;
          vus.add(cle);
          if (plis.has(cle)) continue;
          const vers = [pion.x, pion.y], aCheval = !!de && dist(de, vers) >= 60;
          const chefB = typeof o.bataille.chef === 'string' ? o.bataille.chef : o.bataille.chef?.nom || 'le commandant';
          const el = document.createElement('div');
          el.className = 'parole pli-tribune';
          el.style.borderColor = couleur;
          el.innerHTML = `<span class="rang" style="background:${esc(couleur)}">✉ ${esc(coupe(o.bataille.nom || chefB, 28))}</span>`
            + `<span class="dit">${esc(coupe(o.message.mission, 340))}</span><span class="complet"><p><b>De ${esc(nomS)}, pour ${esc(chefB)}.</b></p><p><b>Mission.</b> ${esc(o.message.mission)}</p>${o.message.limite ? `<p><b>Limite à ne pas franchir.</b> ${esc(o.message.limite)}</p>` : ''}${o.message.imprevu ? `<p><b>Devant l'imprévu.</b> ${esc(o.message.imprevu)}</p>` : ''}${o.message.compte_rendu ? `<p><b>Compte rendu attendu.</b> ${esc(o.message.compte_rendu)}</p>` : ''}</span><span class="etat"></span>`;
          // un clic : la lettre ENTIÈRE (mission, limite, imprévu, compte rendu) ; un second clic la replie en enveloppe
          const basculer = () => { const ouvrir = !el.classList.contains('entier'); el.classList.toggle('entier', ouvrir); el.classList.toggle('plie', !ouvrir); el.style.maxHeight = ouvrir ? Math.max(120, (carte.H || hote.clientHeight) - 56) + 'px' : ''; placer(); };
          el.addEventListener('click', basculer);
          hote.append(el);
          const lien = document.createElementNS(NS, 'line');
          lien.setAttribute('stroke', couleur);
          liens.append(lien);
          const c = { el, lien, m: null, trace: null, pts: [vers, vers], longs: [0], total: 0, t0: 0, x: vers[0], y: vers[1], aCheval, dit: '' };
          if (aCheval) {
            c.pts = chemin(de, vers); c.longs = c.pts.slice(1).map((q, i) => dist(c.pts[i], q)); c.total = c.longs.reduce((s, l) => s + l, 0);
            c.trace = svg('path', { class: 'pli-trace', stroke: couleur, d: 'M' + c.pts.map((q) => Math.round(q[0]) + ' ' + Math.round(q[1])).join('L') }, gTraces);
            c.m = carte.marque(carte.gDessus, de[0], de[1]);
            c.m.echelle = 0.6; c.m.decale = [0, 0];
            c.m.el.setAttribute('class', 'pli-cavalier');
            c.m.el.setAttribute('data-prise', '1');
            c.m.el.innerHTML = `<rect class="halo-route" stroke="${esc(couleur)}" x="-23" y="-23" width="46" height="46" rx="7"/><image href="${esc(d.image?.(e.sieges?.[siege]?.camp) || '')}" x="-20" y="-20" width="40" height="40"/>`;
            carte._placer(c.m);
            [c.x, c.y] = de;
          }
          const entier = () => `<strong>Lettre de ${esc(nomS)}</strong><span class="type">pour ${esc(chefB)} — « ${esc(o.bataille.nom || '')} » · ${esc(c.dit)}</span>`
            + `<span class="note"><b>Mission :</b> ${esc(o.message.mission)}</span>`
            + (o.message.limite ? `<span class="note"><b>Limite :</b> ${esc(o.message.limite)}</span>` : '')
            + (o.message.imprevu ? `<span class="note"><b>Devant l'imprévu :</b> ${esc(o.message.imprevu)}</span>` : '')
            + (o.message.compte_rendu ? `<span class="note"><b>Compte rendu attendu :</b> ${esc(o.message.compte_rendu)}</span>` : '');
          d.brancherBulle?.(el, entier);
          if (c.m) { d.brancherBulle?.(c.m.el, entier); c.m.el.addEventListener('click', () => { c.touchee = true; basculer(); }); }
          // une par une, les deux camps confondus : elle s'ouvre à son tour, cinq secondes, puis se replie en enveloppe
          c.t0 = Math.max(depart(cle, f.rendu_le), prochain); prochain = c.t0 + LECTURE_MS;
          el.addEventListener('click', () => { c.touchee = true; });
          plis.set(cle, c);
        }
      }
    }
    for (const cle of [...plis.keys()]) if (!vus.has(cle)) retirer(cle);
    if (plis.size && !boucle && !minuterieImage) boucle = requestAnimationFrame(image);
  }

  function image() {
    boucle = 0;
    if (!plis.size) return;
    const maintenant = Date.now();
    let bouge = false;
    for (const c of plis.values()) {
      const u = c.aCheval ? Math.max(0, Math.min(1, (maintenant - c.t0) / ALLER_MS)) : 1;
      const attend = maintenant < c.t0;      // pas encore son tour : ni cavalier ni bulle
      const lue = maintenant >= c.t0 + LECTURE_MS;      // lue : repliée, sauf si on y a touché
      if (lue && !c.repliee) { c.repliee = true; if (!c.touchee) { c.el.classList.add("plie"); bouge = true; } }
      if (attend !== !!c.attend) { c.attend = attend; c.el.style.display = c.lien.style.visibility = attend ? "none" : ""; if (attend) c.lien.style.visibility = "hidden"; if (c.m) c.m.el.style.display = attend ? "none" : ""; if (c.trace) c.trace.style.display = attend ? "none" : ""; bouge = true; }
      const dit = !c.aCheval ? 'dite de vive voix' : u >= 1 ? 'lettre remise' : 'en route, à cheval';
      if (dit !== c.dit) { c.dit = dit; c.el.querySelector('.etat').textContent = dit; bouge = true; }
      if (!c.m) continue;
      const q = point(c, u);
      if (Math.abs(q[0] - c.x) > 0.4 || Math.abs(q[1] - c.y) > 0.4) { carte.deplacerMarque(c.m, q[0], q[1]); [c.x, c.y] = q; bouge = true; }
    }
    if (bouge) placer();
    const prochainEvenement = [...plis.values()].reduce((t, c) => {
      if (maintenant < c.t0) return Math.min(t, c.t0);
      if (!c.repliee && maintenant < c.t0 + LECTURE_MS) return Math.min(t, c.t0 + LECTURE_MS);
      return t;
    }, Infinity);
    const trajetEnCours = [...plis.values()].some((c) => c.aCheval && maintenant >= c.t0 && maintenant < c.t0 + ALLER_MS);
    if (trajetEnCours) boucle = requestAnimationFrame(image);
    else if (Number.isFinite(prochainEvenement)) minuterieImage = setTimeout(() => { minuterieImage = 0; if (!boucle) boucle = requestAnimationFrame(image); }, Math.max(1, prochainEvenement - maintenant));
  }

  try { carte.on('vue', placer); } catch { /* carte sans événements : les bulles se replacent en avançant */ }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => placer()).observe(hote);
  setInterval(accorder, 500);
  accorder();

  /** La case de la barre de la carte : montrer ou masquer les lettres. */
  function caseCalque() {
    const label = document.createElement('label');
    label.title = 'Les lettres des souverains à leurs commandants, sur leur cavalier. Un clic sur une bulle ou sur son cavalier ouvre la lettre entière ; un second clic la replie.';
    label.innerHTML = '<input type="checkbox" checked> Lettres';
    label.querySelector('input').addEventListener('change', (ev) => { hote.classList.toggle('masque', !ev.target.checked); if (ev.target.checked) placer(); });
    return label;
  }
  return { caseCalque, nombre: () => plis.size };
}

/** Le calendrier privé du souverain, présenté comme une lettre sur sa propre carte. */
export function creerCalendrierSouverain(d) {
  const esc = d.esc || ((t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));      // donné par table.js, comme aux plis
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const hote = Object.assign(document.createElement('div'), { id: `calendrier-souverain-${d.siege}`, className: 'calendrier-souverain' });
  const liens = document.createElementNS(NS, 'svg'); liens.setAttribute('class', 'liens'); hote.append(liens);
  const lien = document.createElementNS(NS, 'line'); lien.setAttribute('stroke', d.couleurDe?.(d.siege) || '#1f4a7a'); liens.append(lien);
  const bulle = document.createElement('div'); bulle.className = 'parole pli-tribune entier'; hote.append(bulle);
  const z = document.getElementById('zone-carte'); if (z) z.append(hote);
  let signature = '', tourAffiche = null;

  function placer() {
    if (!hote.isConnected) return;
    const e = d.etat(), ch = e?.chef || e?.sieges?.[d.siege]?.chef;
    const f = ch?.pion ? d.forces.get(ch.pion) : null;
    const px = f?.x ?? ch?.x, py = f?.y ?? ch?.y;
    const L = d.carte.L || hote.clientWidth, H = d.carte.H || hote.clientHeight;
    if (px == null || py == null) { bulle.style.display = 'none'; lien.style.visibility = 'hidden'; return; }
    bulle.style.display = '';
    const [sx, sy] = d.carte.versEcran(px, py), w = bulle.offsetWidth, h = bulle.offsetHeight;
    if (!w || !L || !H) return;
    const hors = sx < 0 || sy < 0 || sx > L || sy > H;
    // Garder le calendrier accessible même si le souverain a quitté le cadrage : la bulle
    // se pose au bord correspondant et son titre signale que le pion est hors champ.
    const ax = Math.max(4, Math.min(sx, L - 4)), ay = Math.max(44, Math.min(sy, H - 4));
    bulle.style.visibility = '';
    bulle.title = hors ? `${e?.sieges?.[d.siege]?.chef?.pion || d.siege} hors champ` : '';
    lien.style.visibility = '';
    const x = Math.max(4, Math.min(ax - w / 2, L - w - 4));
    const ySource = hors ? ay : sy;
    const y = Math.max(44, Math.min(ySource - h - 24 >= 44 ? ySource - h - 24 : ySource + 24, H - h - 6));
    bulle.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
    for (const [k, v] of Object.entries({ x1: ax, y1: ay, x2: Math.max(x + 8, Math.min(ax, x + w - 8)), y2: y < ay ? y + h : y })) lien.setAttribute(k, v.toFixed(1));
  }

  function actualiser() {
    const e = d.etat(), cal = e?.arbitre ? e.calendriers_campagne?.[d.siege] : e?.calendrier_campagne;
    if (!cal?.lignes?.length) { hote.hidden = true; return; }
    hote.hidden = false;
    const sig = JSON.stringify(cal);
    if (sig !== signature) {
      signature = sig; tourAffiche = cal.tour ?? null;
      delete bulle.dataset.touchee;
      const couleur = d.couleurDe?.(d.siege) || '#1f4a7a';
      const nom = e?.sieges?.[d.siege]?.nom || d.siege;
      bulle.style.borderColor = couleur;
      // le chemin vers la victoire (serveur.mjs, cheminVictoire) : le cap du camp, puis ce que le barème lui demande
      const v = cal.victoire, voie = !v ? '' : `<p class="chemin-victoire"><b>Le chemin vers la victoire</b></p>`
        + (v.cap || []).map((x) => `<p class="cap">${esc(x)}</p>`).join('') + (v.bareme || []).map((x) => `<p class="bareme">${esc(x)}</p>`).join('');
      const voieNote = !v ? '' : `<span class="note"><b>Le chemin vers la victoire</b></span>` + [...(v.cap || []), ...(v.bareme || [])].map((x) => `<span class="note">${esc(x)}</span>`).join('');
      bulle.innerHTML = `<span class="rang" style="background:${esc(couleur)}">✉ Calendrier · ${esc(nom)}</span>`
        + `<span class="dit">${esc(coupe(cal.lignes[0], 300))}</span>`
        + `<span class="complet"><p><b>${tourAffiche == null ? 'Calendrier du camp' : `Calendrier actualisé au tour ${esc(tourAffiche)}`}</b></p>${cal.lignes.map((x) => `<p>${esc(x)}</p>`).join('')}${voie}</span>`
        + `<span class="etat">Prévision du camp · blocs de 6 h</span>`;
      bulle.classList.add('plie'); bulle.classList.remove('entier');
      d.brancherBulle?.(bulle, () => `<strong>Calendrier · ${esc(nom)}</strong><span class="type">${tourAffiche == null ? 'Prévision du camp' : `actualisé au tour ${tourAffiche}`}</span>${cal.lignes.map((x) => `<span class="note">${esc(x)}</span>`).join('')}${voieNote}`);
    }
    placer();
  }
  bulle.addEventListener('click', () => {
    bulle.dataset.touchee = '1';
    const ouvrir = !bulle.classList.contains('entier');
    bulle.classList.toggle('entier', ouvrir); bulle.classList.toggle('plie', !ouvrir); placer();
  });
  try { d.carte.on('vue', placer); } catch { /* carte sans événements */ }
  if (typeof ResizeObserver === 'function') new ResizeObserver(placer).observe(hote);
  setInterval(actualiser, 1000); actualiser();
  return { actualiser };
}
