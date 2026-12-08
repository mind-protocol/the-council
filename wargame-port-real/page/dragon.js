// Déplacer son dragon d'un geste. Module à part : il se greffe sur la table (window.__table) sans rien y changer.
//
//   1. Un clic sur un dragon que ce siège commande ouvre un petit menu près du pion : « Se poser », les autres
//      verbes du dragon pour la phase, et le vol de reconnaissance.
//   2. « Se poser » : un trait suit le curseur depuis le dragon, avec la distance et le temps de vol.
//      Clic = il se pose là, et l'ordre est inscrit sur la feuille tout de suite. Ctrl+clic = une étape, et l'on
//      continue. Clic droit = ôter la dernière étape. Échap = tout annuler.
//   3. Un nouveau « Se poser » pour le même dragon remplace le précédent.
//
// COMMENT L'ORDRE EST INSCRIT : par le chemin ordinaire de la feuille. Le module remplit l'ordre en rédaction de la
// table (window.__table.cours) puis presse son bouton « Ajouter à la feuille » : c'est donc la table qui l'écrit,
// l'enregistre et le dessine, comme un ordre saisi à la main. Les étapes sont portées par l'axe de l'ordre
// (axe.points : départ, étapes, arrivée ; axe.rues : le nom des étapes) et redites en clair dans le but.

import { svg } from './carte.js';
import { distanceEnTexte, dureeEnTexte, texteLieu } from './geo.js';

const joueur = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const VERBE = 'se-poser';
const ETAPES_MAX = 10;
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const attendreTable = () => new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__table?.carte) { clearInterval(t); ok(window.__table); } else if (++n > 200) { clearInterval(t); ok(null); } }, 150); });

const STYLE = `
#dragon-menu { position: absolute; z-index: 30; width: 250px; background: color-mix(in srgb, #fffdf6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid var(--filet); border-left: 5px solid var(--moi); border-radius: 4px; padding: 8px 10px; box-shadow: 0 3px 14px rgba(0,0,0,.28); font-size: 13px; }
#dragon-menu h3 { margin: 0 0 6px; font-family: Georgia, serif; font-size: 15px; }
#dragon-menu button { display: block; width: 100%; text-align: left; margin: 3px 0; padding: 5px 8px; border: 1px solid var(--filet); border-radius: 4px; background: color-mix(in srgb, #fff var(--part-jour, 100%), var(--nuit-fond, #1c1917)); cursor: pointer; font: inherit; }
#dragon-menu button:hover:not(:disabled), #dragon-menu button:focus-visible { background: var(--papier-fonce); }
#dragon-menu button.principal { border-color: var(--moi); font-weight: 700; padding: 7px 8px; }
#dragon-menu button.principal small { display: block; font-weight: 400; color: var(--encre-douce); }
#dragon-menu button:disabled { opacity: .55; cursor: default; }
#dragon-menu .autres { margin-top: 6px; padding-top: 5px; border-top: 1px solid var(--filet); }
#dragon-menu summary { cursor: pointer; padding: 3px 0; color: var(--encre-douce); }
#dragon-menu .note { margin: 4px 0; color: var(--encre-douce); font-size: 12px; }
#dragon-menu .inscrit { margin: 4px 0; padding: 4px 6px; background: color-mix(in srgb, #eaf3e6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border-radius: 3px; font-size: 12px; }
#dragon-menu .inscrit button { display: inline; width: auto; margin: 0 0 0 4px; padding: 1px 6px; font-size: 12px; }
#dragon-menu .empeche { margin: 4px 0; padding: 5px 7px; background: var(--fond-alerte); color: var(--alerte); border-radius: 3px; }
#dragon-bulle { position: absolute; z-index: 29; pointer-events: none; padding: 5px 9px; background: rgba(42,36,32,.92); color: #f4efe2; border-radius: 4px; font-size: 13px; white-space: nowrap; }
#dragon-bulle small { display: block; opacity: .8; font-size: 11.5px; }
#dragon-avis { position: absolute; z-index: 28; left: 50%; top: 58px; transform: translateX(-50%); max-width: min(560px, calc(100% - 40px)); padding: 7px 12px; background: color-mix(in srgb, #eaf3e6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); border: 1px solid #2f6b45; border-radius: 4px; box-shadow: 0 3px 12px rgba(0,0,0,.22); font-size: 13.5px; }
#dragon-avis.erreur { background: var(--fond-alerte); border-color: var(--alerte); }
#dragon-avis button { margin-left: 8px; font: inherit; font-size: 12px; cursor: pointer; }
#zone-carte.dragon-pose #carte { cursor: crosshair; }
.dragon-geste path { fill: none; vector-effect: non-scaling-stroke; pointer-events: none; stroke-linecap: round; stroke-linejoin: round; }
.dragon-geste .lisere { stroke: #fffdf6; stroke-width: 7; opacity: .9; }
.dragon-geste .fixe { stroke: var(--moi); stroke-width: 3.5; }
.dragon-geste .elastique { stroke: var(--moi); stroke-width: 3; stroke-dasharray: 9 6; }
.dragon-etape { pointer-events: none; }
.dragon-etape circle { fill: #fffdf6; stroke: var(--moi); stroke-width: 2.5; }
.dragon-etape text { fill: var(--moi); stroke: none; font-size: 11px; font-weight: 700; text-anchor: middle; }
.dragon-etape.inscrite circle { fill: var(--moi); stroke: #fff; stroke-width: 1.5; }
.dragon-etape.inscrite text { fill: #fff; }
.dragon-inscrit path { fill: none; vector-effect: non-scaling-stroke; pointer-events: none; stroke-linecap: round; stroke-linejoin: round; }
.dragon-inscrit .lisere { stroke: #fffdf6; stroke-width: 7; opacity: .85; }
.dragon-inscrit .trait { stroke: var(--moi); stroke-width: 3.5; }
.masquer-feuille .dragon-inscrit { display: none; }
.dragon-arrivee { pointer-events: none; }
.dragon-arrivee rect { fill: #2f6b45; stroke: #fff; stroke-width: 1.2; }
.dragon-arrivee text { fill: #fff; stroke: none; font-size: 11px; font-weight: 700; text-anchor: middle; }
.masquer-feuille .dragon-etape.inscrite, .masquer-feuille .dragon-arrivee { display: none; }
#ordres li.dragon-eclair { animation: dragon-eclair 2.4s ease-out 1; }
@keyframes dragon-eclair { 0%, 40% { box-shadow: 0 0 0 3px #2f6b45; background: color-mix(in srgb, #eaf3e6 var(--part-jour, 100%), var(--nuit-fond, #1c1917)); } 100% { box-shadow: 0 0 0 0 transparent; } }
`;

async function demarrer() {
  if (!joueur || joueur === 'arbitre') return;
  const table = await attendreTable();
  if (!table) return;
  const carte = table.carte, zone = $('zone-carte');
  if (!zone || !$('verbe') || !$('ajouter')) return;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));

  const forceDe = (id) => (table.etat?.forces || []).find((f) => f.id === id) || null;
  const estMonDragon = (f) => !!f && f.a_moi && f.categorie === 'dragon' && f.x != null && !f.a_bord_de;
  const idDuPion = (el) => { const p = el?.closest?.('g.pion'); return p?._marque?.ancre != null ? String(p._marque.ancre) : null; };
  const pionDe = (id) => [...zone.querySelectorAll('g.pion')].find((p) => String(p._marque?.ancre) === id) || null;
  const rangPose = (id) => table.ordres.findIndex((o) => o.unite === id && o.verbe === VERBE && !o.reorganisation);
  const lieuDe = (x, y) => { const l = table.rattacher(x, y); const v = table.reseau.voieNommee?.(x, y); if (v) { l.voie = v; l.texte = texteLieu(l); } return l; };
  const nomCourt = (p) => { const l = table.rattacher(p[0], p[1]); return l.secteur?.nom || l.texte || 'hors de la carte'; };
  // le nom d'une étape : précis (« 600 m au nord de : la porte de Fer »), pour que deux étapes d'un même secteur ne se confondent pas
  const nomEtape = (p) => { const l = table.rattacher(p[0], p[1]); return texteLieu({ ...l, secteur: null }).replace(/^Hors de la carte de jeu( — )?/, '') || l.secteur?.nom || 'hors de la carte'; };
  const longueur = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const kmh = (f) => f.vitesses?.ligne_droite || 110;
  const trace = (pts) => (pts.length < 2 ? '' : 'M' + pts.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L'));

  // ------------------------------------------------------------------ l'avis (ce qui vient d'être fait)
  const elAvis = Object.assign(document.createElement('div'), { id: 'dragon-avis', hidden: true });
  zone.appendChild(elAvis);
  let minuterieAvis = 0;
  function avis(html, { erreur = false, duree = 9000 } = {}) {
    elAvis.className = erreur ? 'erreur' : '';
    elAvis.innerHTML = html; elAvis.hidden = false;
    clearTimeout(minuterieAvis);
    minuterieAvis = setTimeout(() => { elAvis.hidden = true; }, duree);
  }
  elAvis.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.retirer) retirer(b.dataset.retirer);
    elAvis.hidden = true;
  });
  function retirer(id) {
    const j = rangPose(id);
    if (j >= 0) document.querySelector(`#ordres button[data-act="supprimer"][data-i="${j}"]`)?.click();
    setTimeout(majInscrits, 50);
  }

  // ------------------------------------------------------------------ le menu
  const menu = Object.assign(document.createElement('div'), { id: 'dragon-menu', hidden: true });
  menu.setAttribute('role', 'menu');
  zone.appendChild(menu);
  let menuPour = null, brouillonAvant = null;
  function fermerMenu() { menu.hidden = true; menuPour = null; }

  // Les vols dessinés (page/vol.js) : un par dragon. Un serveur d'avant n'en connaît qu'un, celui de la monture du
  // souverain (info.dragon, sans liste « dragons ») : on retombe alors exactement sur l'ancien comportement.
  const volDe = (id) => {
    const info = window.__vol?.info;
    if (Array.isArray(info?.dragons)) return info.dragons.find((d) => d.id === id) || null;
    return info?.dragon?.id === id ? { id, monte: true, vol: info.vol } : null;
  };
  const traçable = (id) => { const v = volDe(id); return !!$('bouton-vol') && !!v && (v.possible !== false || !!v.vol); };      // qui peut voler, ou qui vole déjà
  const monture = () => { const info = window.__vol?.info; return Array.isArray(info?.dragons) ? info.dragons.find((d) => d.monte) || null : info?.dragon ? { id: info.dragon.id, monte: true, vol: info.vol } : null; };
  function empechement(f) {
    if (/abattu|mort|tué/i.test(f.etat || '')) return { texte: `${f.nom} ne peut plus voler (${f.etat}).` };
    if ($('redaction')?.hidden || table.cours.unite !== f.id) {
      const rendue = !!table.etat?.tour_etat?.rendues?.[joueur];
      return { texte: rendue ? 'Votre feuille est rendue : plus aucun ordre ce tour. Le dragon bougera au tour suivant.' : "Ce siège ne donne pas d'ordre en ce moment." };
    }
    // le souverain vole (sa monture a un vol tracé) : il ne commande pas, aucun de ses dragons ne reçoit d'ordre
    if (monture()?.vol || table.etat?.en_reconnaissance) return { texte: 'Un vol de reconnaissance est tracé pour ce tour : un tour où vous volez, vous ne commandez pas. Renoncez au vol pour donner un ordre.', vol: !!volDe(f.id)?.vol };
    // un autre dragon qui a son vol tracé : il ne fait rien d'autre ce tour
    if (volDe(f.id)?.vol) return { texte: 'Un vol de reconnaissance est tracé pour ce dragon : il ne fera rien d’autre ce tour. Renoncez au vol pour lui donner un ordre.', vol: true };
    return null;
  }
  const ouvrirVol = (id) => (window.__vol?.ouvrirPour ? window.__vol.ouvrirPour(id) : $('bouton-vol')?.click());

  function ouvrirMenu(id) {
    const f = forceDe(id), pion = pionDe(id);
    if (!estMonDragon(f) || !pion || zone.classList.contains('vol-trace') || mode === 'lieu') return;
    menuPour = id;
    const emp = empechement(f);
    const boutonVol = traçable(id), monte = !!volDe(id)?.monte;
    let html = `<h3>${esc(f.nom)}</h3>`;
    if (emp) {
      html += `<p class="empeche">${esc(emp.texte)}</p>` + (emp.vol && boutonVol ? '<button type="button" data-a="vol">Voir le vol de reconnaissance</button>' : '');
    } else {
      const options = [...$('verbe').options].filter((o) => o.value && o.value !== 'autre');
      const pose = options.find((o) => o.value === VERBE), j = rangPose(id);
      const pleine = j < 0 && $('ajouter').disabled;
      if (j >= 0) html += `<p class="inscrit">Déjà inscrit (ordre ${j + 1}) : se pose — ${esc(table.ordres[j].lieu?.secteur?.nom || table.ordres[j].lieu?.texte || '?')}.<button type="button" data-a="retirer">Retirer</button></p>`;
      if (pose) html += `<button type="button" class="principal" data-a="poser" ${pleine ? 'disabled' : ''}>🛬 ${j >= 0 ? 'Se poser ailleurs' : 'Se poser'}…<small>${pleine ? 'Feuille pleine : retirez un ordre d’abord.' : 'puis cliquez le lieu — Ctrl+clic pour passer par des étapes'}</small></button>`;
      const autres = options.filter((o) => o.value !== VERBE);
      if (autres.length) html += `<details class="autres"><summary>Autres ordres du dragon (${autres.length})</summary><p class="note">Le verbe est choisi ici ; le lieu et le but se finissent dans la feuille.</p>${autres.map((o) => `<button type="button" data-verbe="${esc(o.value)}">${esc(o.textContent)}</button>`).join('')}</details>`;
      if (boutonVol) html += `<div class="autres"><button type="button" data-a="vol">🔭 Vol de reconnaissance dessiné…</button><p class="note">${monte ? 'Un tour où vous volez, vous ne commandez pas.' : 'Ce dragon ne fera rien d’autre ce tour.'}</p></div>`;
    }
    menu.innerHTML = html;
    menu.hidden = false;
    // près du pion, sans sortir de la carte
    const rz = zone.getBoundingClientRect(), rp = pion.getBoundingClientRect();
    let x = rp.right - rz.left + 10, y = rp.top - rz.top - 6;
    if (x + menu.offsetWidth > rz.width - 8) x = rp.left - rz.left - menu.offsetWidth - 10;
    y = Math.max(8, Math.min(y, rz.height - menu.offsetHeight - 8));
    menu.style.left = Math.max(8, x) + 'px'; menu.style.top = y + 'px';
  }

  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const id = menuPour;
    fermerMenu();
    if (b.dataset.a === 'poser') return commencer(id);
    if (b.dataset.a === 'retirer') return retirer(id);
    if (b.dataset.a === 'vol') return ouvrirVol(id);
    if (b.dataset.verbe) {
      // un autre verbe : la feuille ordinaire, le dragon et le verbe déjà choisis
      const sel = $('verbe');
      if (table.cours.unite !== id) return;
      sel.value = b.dataset.verbe;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      avis(`${esc(forceDe(id)?.nom)} — ${esc(b.textContent)} : <strong>clic droit</strong> sur la carte pour désigner le lieu, puis écrivez le but dans la feuille.`, { duree: 7000 });
      $('but')?.focus({ preventScroll: true });
    }
  });
  for (const evt of ['pointerdown', 'pointerup', 'contextmenu', 'wheel']) menu.addEventListener(evt, (e) => e.stopPropagation());

  // ------------------------------------------------------------------ choisir le lieu
  let mode = 'repos';                 // repos | lieu
  let dragon = null, etapes = [], curseur = null, marques = [], clicsDeLaTable = null;
  const gGeste = svg('g', { class: 'dragon-geste' }, carte.gTraces);
  const pLisere = svg('path', { class: 'lisere' }, gGeste), pFixe = svg('path', { class: 'fixe' }, gGeste), pElastique = svg('path', { class: 'elastique' }, gGeste);
  const bulle = Object.assign(document.createElement('div'), { id: 'dragon-bulle', hidden: true });
  zone.appendChild(bulle);
  const AIDE = 'Clic : se poser ici · Ctrl+clic : étape · clic droit : ôter · Échap : annuler';

  function redessiner() {
    const A = [dragon.x, dragon.y], fixes = [A, ...etapes];
    pFixe.setAttribute('d', trace(fixes));
    pElastique.setAttribute('d', curseur ? trace([fixes[fixes.length - 1], curseur]) : '');
    pLisere.setAttribute('d', trace(curseur ? [...fixes, curseur] : fixes));
    for (const m of marques) carte.retirerMarque(m);
    marques = etapes.map((p, i) => {
      const m = carte.marque(carte.gDessus, p[0], p[1]);
      m.el.setAttribute('class', 'dragon-etape');
      m.el.innerHTML = `<circle r="9"/><text y="4">${i + 1}</text>`;
      return m;
    });
  }
  function majBulle(e) {
    if (!curseur) { bulle.hidden = true; return; }
    const D = longueur([[dragon.x, dragon.y], ...etapes, curseur]), h = D / (kmh(dragon) * 1000);
    bulle.innerHTML = `<strong>${esc(distanceEnTexte(D, 'm'))}</strong> · ${esc(dureeEnTexte(h, 'h'))} de vol${etapes.length ? ` · ${etapes.length} étape${etapes.length > 1 ? 's' : ''}` : ''} — ${esc(nomCourt(curseur))}<small>${AIDE}</small>`;
    bulle.hidden = false;
    if (e) {
      const r = zone.getBoundingClientRect();
      const x = Math.min(e.clientX - r.left + 16, r.width - bulle.offsetWidth - 6), y = Math.min(e.clientY - r.top + 18, r.height - bulle.offsetHeight - 6);
      bulle.style.left = Math.max(6, x) + 'px'; bulle.style.top = Math.max(6, y) + 'px';
    }
  }

  function commencer(id) {
    const f = forceDe(id);
    if (!estMonDragon(f) || empechement(f)) return;
    dragon = f; etapes = []; curseur = null; mode = 'lieu';
    // pendant le choix du lieu, les clics sur la carte sont pour le dragon : ceux de la table attendent
    clicsDeLaTable = carte.ecouteurs.clic; carte.ecouteurs.clic = [clicLieu];
    zone.classList.add('dragon-pose');
    elAvis.hidden = true;
    $('fiche') && ($('fiche').hidden = true);
    redessiner();
    bulle.innerHTML = `<strong>${esc(f.nom)} — se poser</strong><small>${AIDE}</small>`;
    bulle.hidden = false; bulle.style.left = '12px'; bulle.style.top = '58px';
  }
  function quitter() {
    if (mode !== 'lieu') return;
    mode = 'repos';
    if (clicsDeLaTable) { carte.ecouteurs.clic = clicsDeLaTable; clicsDeLaTable = null; }
    zone.classList.remove('dragon-pose');
    for (const m of marques) carte.retirerMarque(m);
    marques = []; etapes = []; curseur = null;
    for (const p of [pLisere, pFixe, pElastique]) p.setAttribute('d', '');
    bulle.hidden = true;
  }

  function clicLieu(x, y, e) {
    if (mode !== 'lieu') return;
    const P = [Math.round(x), Math.round(y)];
    if (e && (e.ctrlKey || e.metaKey)) {
      if (etapes.length >= ETAPES_MAX) { avis(`Pas plus de ${ETAPES_MAX} étapes : cliquez sans Ctrl pour poser le dragon.`, { erreur: true, duree: 5000 }); return; }
      etapes.push(P); curseur = P;
      redessiner(); majBulle(e);
      return;
    }
    if (table.reseau.surEau?.(P[0], P[1])) { avis('Un dragon ne se pose pas sur l’eau : choisissez un point à terre.', { erreur: true, duree: 5000 }); return; }
    inscrire(P);
  }

  // ------------------------------------------------------------------ inscrire l'ordre sur la feuille
  function inscrire(B) {
    const f = dragon, pas = etapes.map((p) => [...p]), avant = brouillonAvant;
    quitter();
    const emp = empechement(f);
    if (emp) { avis(esc(emp.texte), { erreur: true }); return; }
    const A = [Math.round(f.x), Math.round(f.y)], pts = [A, ...pas, B];
    const D = longueur(pts), h = D / (kmh(f) * 1000);
    let axe = null;
    try { if (!pas.length) axe = table.reseau.tracer(f, A, B); } catch { axe = null; }
    const noms = pas.map(nomEtape);
    if (!axe || pas.length) axe = {
      mode: 'ligne-droite', points: pts, distance: Math.round(D), duree: Math.round(h * 100) / 100,
      distance_texte: distanceEnTexte(D, 'm'), duree_texte: dureeEnTexte(h, 'h'), rues_m: 0, hors_voies_m: Math.round(D),
      rues: noms, portes: [], avertissements: [], vitesse_texte: `${kmh(f)} km/h en ligne droite`,
    };
    const lieu = lieuDe(B[0], B[1]);
    const ou = lieu.secteur?.nom || lieu.texte || 'ce point';
    const j = rangPose(f.id), bouton = $('ajouter');
    if (j < 0 && bouton.disabled) { avis('Feuille pleine : retirez un ordre avant d’en ajouter un.', { erreur: true }); return; }
    const c = table.cours;
    Object.assign(c, {
      cle: j >= 0 ? table.ordres[j].cle : Math.random().toString(36).slice(2, 10), modif: j >= 0 ? j : null,
      porte: null, unite: f.id, verbe: VERBE, verbeLibre: '', lieu, cible: null, axe, quand: '0', quandLibre: '',
      but: `Changer de place : se poser à ${ou}` + (noms.length ? `, en passant par : ${noms.join(' ; puis ')}` : '') + '.',
      condition: '', bataille: null, formation: null, roles: '', suite: null, arret: '',
    });
    bouton.disabled = false;
    bouton.click();                  // la table écrit l'ordre, l'enregistre et le dessine
    const k = rangPose(f.id), fait = k >= 0 && table.ordres[k].lieu?.x === lieu.x && table.ordres[k].lieu?.y === lieu.y;
    if (!fait) { avis(`L'ordre n'a pas pu être inscrit. ${esc($('manque')?.textContent || '')}`, { erreur: true }); return; }
    // l'ordre que le joueur écrivait pour une autre troupe avant de cliquer le dragon lui est rendu
    if (avant && avant.unite && avant.unite !== f.id && avant.modif == null && (avant.but?.trim() || avant.lieu || avant.verbe)) {
      Object.assign(table.cours, avant);
      const q = $('quand'); q.value = avant.quand; q.dispatchEvent(new Event('change', { bubbles: true }));
    }
    avis(`✓ <strong>Ordre ${k + 1} inscrit</strong>${j >= 0 ? ' (il remplace le précédent)' : ''} — ${esc(f.nom)} se pose : ${esc(ou)} (${esc(axe.distance_texte)}, ${esc(axe.duree_texte)} de vol${noms.length ? `, ${noms.length} étape${noms.length > 1 ? 's' : ''}` : ''}). Rien à valider : il part avec votre feuille.<button type="button" data-retirer="${esc(f.id)}">Retirer</button><button type="button">OK</button>`);
    majInscrits();
    const li = document.querySelector(`#ordres li.carte-ordre[data-i="${k}"]`);
    if (li) { li.classList.add('dragon-eclair'); li.scrollIntoView({ block: 'nearest' }); }
  }

  // ------------------------------------------------------------------ ce qui est inscrit, sur la carte
  // La table trace déjà l'ordre (trait, numéro, emoji). On y ajoute les étapes numérotées et la mention « inscrit ».
  const gInscrit = svg('g', { class: 'dragon-inscrit' }, carte.gTraces);
  let inscrits = [], signature = '';
  function majInscrits() {
    const liste = table.ordres.map((o, i) => ({ o, i })).filter(({ o }) => o.verbe === VERBE && o.lieu && forceDe(o.unite)?.categorie === 'dragon');
    const depart = (o) => { const f = forceDe(o.unite); return [f.x, f.y]; };
    const s = JSON.stringify(liste.map(({ o, i }) => [i, o.unite, depart(o), o.lieu.x, o.lieu.y, o.axe?.points]));
    if (s === signature) return;
    signature = s;
    for (const m of inscrits) carte.retirerMarque(m);
    inscrits = [];
    gInscrit.replaceChildren();
    for (const { o } of liste) {
      const pts = o.axe?.points?.length > 1 ? o.axe.points : [depart(o), [o.lieu.x, o.lieu.y]];
      svg('path', { class: 'lisere', d: trace(pts) }, gInscrit); svg('path', { class: 'trait', d: trace(pts) }, gInscrit);
      pts.slice(1, -1).forEach((p, n) => {
        const m = carte.marque(carte.gDessus, p[0], p[1]);
        m.el.setAttribute('class', 'dragon-etape inscrite');
        m.el.innerHTML = `<title>Étape ${n + 1} de ${esc(forceDe(o.unite)?.nom)}</title><circle r="7.5"/><text y="3.8">${n + 1}</text>`;
        inscrits.push(m);
      });
      const m = carte.marque(carte.gDessus, o.lieu.x, o.lieu.y);
      m.el.setAttribute('class', 'dragon-arrivee');
      m.el.innerHTML = `<title>${esc(forceDe(o.unite)?.nom)} se pose ici — ordre inscrit sur la feuille</title><g transform="translate(0,22)"><rect x="-27" y="-8" width="54" height="15" rx="7.5"/><text y="3.5">✓ inscrit</text></g>`;
      inscrits.push(m);
    }
  }
  setInterval(majInscrits, 700);
  majInscrits();

  // ------------------------------------------------------------------ les gestes
  let appui = null;                   // un appui sur un dragon (pour le menu), ou sur un pion pendant le choix du lieu
  zone.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (mode === 'lieu') {
      // un pion ou une marque sous le curseur : le clic est pour le dragon, pas pour eux
      if (e.target.closest?.('[data-prise]')) { e.stopPropagation(); e.preventDefault(); appui = { lieu: true, x: e.clientX, y: e.clientY }; }
      return;
    }
    const id = idDuPion(e.target);
    if (id && estMonDragon(forceDe(id)) && !e.shiftKey) {
      let avant = null;
      try { avant = structuredClone(table.cours); } catch { avant = null; }
      appui = { id, x: e.clientX, y: e.clientY, avant };
    }
  }, true);
  document.addEventListener('pointerup', (e) => {
    const a = appui; appui = null;
    if (!a || e.button !== 0 || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 6) return;
    if (a.lieu) { avale = performance.now(); if (mode === 'lieu') clicLieu(...carte.positionSouris(e), e); return; }
    if (e.shiftKey) return;
    // après la table : elle a choisi le dragon et rempli la liste de ses verbes
    setTimeout(() => { brouillonAvant = a.avant; ouvrirMenu(a.id); }, 0);
  }, true);
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target)) fermerMenu(); }, true);
  let avale = 0;                      // le clic qui suit un appui pris au pion : il n'est pour personne
  zone.addEventListener('click', (e) => { if (performance.now() - avale < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  zone.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || mode === 'lieu') return;
    const id = idDuPion(e.target);
    if (id && estMonDragon(forceDe(id))) { let avant = null; try { avant = structuredClone(table.cours); } catch { avant = null; } setTimeout(() => { brouillonAvant = avant; ouvrirMenu(id); }, 0); }
  });
  zone.addEventListener('pointermove', (e) => {
    if (mode !== 'lieu') return;
    const [x, y] = carte.positionSouris(e);
    curseur = [x, y];
    pElastique.setAttribute('d', trace([etapes[etapes.length - 1] || [dragon.x, dragon.y], curseur]));
    pLisere.setAttribute('d', trace([[dragon.x, dragon.y], ...etapes, curseur]));
    majBulle(e);
  });
  zone.addEventListener('contextmenu', (e) => {
    if (mode !== 'lieu') return;
    e.preventDefault(); e.stopPropagation();
    if (etapes.length) { etapes.pop(); redessiner(); majBulle(e); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (mode === 'lieu') { e.stopPropagation(); quitter(); avis('Déplacement annulé : rien n’a été inscrit.', { duree: 3500 }); return; }
    if (!menu.hidden) fermerMenu();
  }, true);
  carte.on('vue', () => { if (!menu.hidden) fermerMenu(); });
  // le vol de reconnaissance prend la carte : on lui laisse la place
  document.addEventListener('click', (e) => { if (mode === 'lieu' && e.target.closest?.('#bouton-vol')) quitter(); }, true);

  window.__dragon = { ouvrirMenu, commencer, clicLieu, quitter, get mode() { return mode; }, get etapes() { return etapes; } };      // pour les essais depuis la console
}

demarrer().catch((err) => console.error('dragon.js', err));
