// Le vol de reconnaissance dessiné, côté table. Module à part : il se greffe sur la carte de page/table.js
// (window.__table) sans rien y changer.
//
//   1. TRACER : le joueur pose quelques points ; la page les relie par une courbe lisse (page/vol-route.js, la même que
//      celle de l'arbitre), dit la longueur et la durée en minutes de jeu, et laisse choisir haut ou bas par tronçon.
//   2. SUIVRE : quand le tour se résout, le dragon avance sur sa courbe, d'une traite et à vitesse fixe ; les troupes
//      apparaissent une à une, et chaque tir de scorpions se montre à l'instant où il tombe (le serveur l'a déjà joué).
//
// LE BROUILLARD : cette page ne calcule RIEN de ce qui est vu. Elle demande au serveur (GET /api/vol) ce qui a déjà été
// survolé à l'instant montré, et ne reçoit rien d'autre. Elle ne peut ni avancer l'horloge du vol ni demander plus loin.

import { svg } from './carte.js';
import { courbe, longueur, pointA, altitudes as altitudesDe, troncons, auPlusPres, POINTS_MAX } from './vol-route.js';

const joueur = (new URLSearchParams(location.search).get('joueur') || '').toLowerCase();
const API = '/api/vol' + location.search;
// PLUSIEURS DRAGONS : le serveur rend « dragons », tous ceux du siège, chacun avec son vol ; la page en suit un à la fois
// (« courant », passé en ?dragon=…), trace l'un après l'autre et montre la route des autres. Un serveur d'avant ne rend
// qu'un « dragon », sans liste : la page fait alors exactement ce qu'elle faisait (le dragon du souverain seul).
let courant = null, plusieurs = false;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nb = (n, d = 0) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const km = (m) => (m < 1000 ? `${nb(Math.round(m / 10) * 10)} m` : `${nb(m / 1000, 1)} km`);
const minutes = (m) => (m < 1 ? 'moins d’une minute' : m < 1.5 ? '1 minute' : `${nb(m, m < 10 ? 1 : 0)} minutes`);

async function appeler(methode = 'GET', corps = null) {
  const url = API + (plusieurs && courant ? `${API.includes('?') ? '&' : '?'}dragon=${encodeURIComponent(courant)}` : '');
  const r = await fetch(url, { method: methode, cache: 'no-store', ...(corps ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {}) });
  const j = await r.json().catch(() => ({ erreur: 'Réponse illisible.' }));
  if (!r.ok && !j.erreur) j.erreur = `Erreur ${r.status}.`;
  return j;
}

const attendreTable = () => new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__table?.carte) { clearInterval(t); ok(window.__table); } else if (++n > 200) { clearInterval(t); ok(null); } }, 150); });

async function demarrer() {
  if (!joueur || joueur === 'arbitre') return;
  const table = await attendreTable();
  if (!table || table.carte.genre !== 'ville') return;
  let info = await appeler().catch(() => null);
  if (info && !info.erreur && Array.isArray(info.dragons)) {
    plusieurs = true;
    // pas de monture : le premier de ses dragons qui vole déjà ou qui peut voler
    if (!info.dragon && info.dragons.length) { courant = (info.dragons.find((d) => d.vol) || info.dragons.find((d) => d.possible) || info.dragons[0]).id; info = await appeler().catch(() => null); }
  }
  if (!info || info.erreur || !info.dragon) return;        // ce siège n'a pas de dragon : rien à montrer
  courant = info.dragon.id;
  const monteIci = () => info.monte !== false;             // un serveur d'avant ne dit pas « monte » : c'est la monture
  const regle = () => (monteIci() ? 'Un tour où vous volez, vous ne commandez pas : ni ordres, ni messagers.' : 'Ce dragon ne fera rien d’autre ce tour ; vous gardez vos ordres et vos messagers.');
  // le choix du dragon, quand le siège en a plusieurs
  const choixDragons = () => '';      // le choix du dragon est sur le bouton « Vol de reconnaissance » (le sélecteur à côté)
  const carte = table.carte, zone = document.getElementById('zone-carte');
  const dessins = await fetch('/pions/index.json').then((r) => r.json()).then((i) => new Map((i.pions || []).map((p) => [p.id, p.fichier]))).catch(() => new Map());
  const dessinDragon = () => table.etat?.forces?.find((f) => f.id === info.dragon.id)?.dessin || null;

  // ------------------------------------------------------------------ ce qu'on dessine
  const gRoute = svg('g', { class: 'vol-route' }, carte.gTraces);              // en mètres : suit la carte
  const gCouloir = svg('g', { class: 'vol-couloir' }, gRoute), gPortees = svg('g', { class: 'vol-portees' }, gRoute);
  const gFait = svg('path', { class: 'vol-fait' }, gRoute), gTrait = svg('g', { class: 'vol-trait' }, gRoute);      // le chemin déjà fait luit sous le trait
  const cercleVue = svg('circle', { class: 'vol-vue', r: 0 }, gRoute), cerclePres = svg('circle', { class: 'vol-vue pres', r: 0 }, gRoute);
  const tracé = (pts) => 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
  // la route des AUTRES dragons du siège qui ont un vol ce tour : un trait pâle, sans rien de ce qu'ils voient
  const gAutres = svg('g', { class: 'vol-route vol-autres', opacity: 0.45 }, carte.gTraces);
  function dessinerAutres() {
    gAutres.replaceChildren();
    if (!plusieurs) return;
    for (const d of info.dragons) {
      if (d.id === courant || !d.vol?.points?.length) continue;
      const c = courbe(d.vol.points);
      if (c.length < 2) continue;
      for (const t of troncons(c, d.vol.altitudes)) svg('path', { class: 'trait ' + t.alt, d: tracé(t.points) }, gAutres);
      svg('title', {}, gAutres.lastChild).textContent = `${d.nom} — vol de reconnaissance`;
    }
  }
  dessinerAutres();

  const panneau = document.createElement('div');
  panneau.id = 'vol'; panneau.hidden = true;
  zone.appendChild(panneau);
  const groupe = document.createElement('div');
  groupe.className = 'groupe';
  groupe.innerHTML = '<button type="button" id="bouton-vol" title="Tracer la route de votre dragon, puis le suivre pendant que le tour se résout">Vol de reconnaissance</button>';
  document.getElementById('outils-carte')?.appendChild(groupe);
  const bouton = groupe.firstChild;
  // le sélecteur du dragon, à côté du bouton : il ne paraît que si le siège a plusieurs dragons
  const selecteur = document.createElement('select');
  selecteur.id = 'choix-vol'; selecteur.title = 'Quel dragon part en reconnaissance'; selecteur.hidden = true;
  groupe.appendChild(selecteur);
  function majSelecteur() {
    const liste = plusieurs && Array.isArray(info?.dragons) ? info.dragons : [];
    selecteur.hidden = liste.length < 2;
    if (selecteur.hidden) return;
    const voulu = selecteur.dataset.voulu || courant;
    selecteur.innerHTML = liste.map((d) => `<option value="${esc(d.id)}" ${!d.vol && d.possible === false ? 'disabled' : ''}>${esc(d.nom)}${d.monte ? ' (vous)' : ''}${d.vol ? ' 🔭' : ''}</option>`).join('');
    selecteur.value = liste.some((d) => d.id === voulu) ? voulu : courant;
  }

  // ------------------------------------------------------------------ l'état de la page
  let mode = 'ferme';                 // ferme | trace | suivi
  let points = [], alts = [];         // la route en cours de tracé
  let rompreAuPremierTir = false;
  let poignees = [];                  // les marques des points
  let message = '';
  const depart = () => [info.dragon.x, info.dragon.y];
  const C = () => courbe(points);

  // les batteries que le camp connaît déjà (sa propre vue) : la page prévient, elle ne révèle rien
  const batteriesConnues = () => (table.etat?.observations || []).filter((o) => o.x != null && /scorpion/i.test(`${o.titre} ${o.estimation}`) && !/abandonn|détruit|pris|rendu|débandé/i.test(o.estimation || ''));

  // ------------------------------------------------------------------ tracer
  function redessinerRoute(c = C(), a = alts, { couloir = true } = {}) {
    gTrait.replaceChildren(); gCouloir.replaceChildren(); gPortees.replaceChildren();
    if (c.length < 2) return;
    const R = info.reglages;
    troncons(c, a).forEach((t) => {
      if (couloir) svg('path', { class: 'couloir ' + t.alt, d: tracé(t.points), 'stroke-width': 2 * (t.alt === 'bas' ? R.vue_precise_m : R.vue_m) }, gCouloir);
      svg('path', { class: 'lisere', d: tracé(t.points) }, gTrait);
      svg('path', { class: 'trait ' + t.alt, d: tracé(t.points) }, gTrait);
    });
    if (mode === 'trace') {
      // une prise large et invisible par tronçon : un clic dessus le fait passer de haut à bas
      for (let i = 0; i < points.length - 1; i++) {
        const pts = c.filter((e, k) => e.seg === i || (c[k + 1] && c[k + 1].seg === i)).map((e) => [e.x, e.y]);
        if (pts.length < 2) continue;
        const prise = svg('path', { class: 'prise', d: tracé(pts), 'data-prise': '1' }, gTrait);
        svg('title', {}, prise).textContent = `Tronçon ${i + 1} : ${a[i] === 'bas' ? 'bas' : 'haut'} — cliquer pour changer`;
        prise.addEventListener('click', (e) => { e.stopPropagation(); alts[i] = alts[i] === 'bas' ? 'haut' : 'bas'; majTrace(); });
      }
      for (const b of batteriesConnues()) svg('circle', { class: 'portee', cx: b.x, cy: b.y, r: R.portee_scorpions_m }, gPortees);
    }
  }

  function poserPoignees() {
    for (const m of poignees) carte.retirerMarque(m);
    poignees = points.map((p, i) => {
      const m = carte.marque(carte.gDessus, p[0], p[1]);
      const dernier = i === points.length - 1 && i > 0;
      m.el.setAttribute('class', 'vol-poignee' + (i === 0 ? ' depart' : dernier ? ' pose' : ''));
      m.el.innerHTML = `<circle r="${i === 0 ? 6 : 9}"/>` + (i === 0 ? '' : `<text y="4">${i}</text>`) + (dernier ? '<text class="note" y="24">se pose ici</text>' : '');
      if (i > 0) {
        m.el.setAttribute('data-prise', '1');
        let tire = false;
        m.el.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; tire = true; m.el.setPointerCapture(e.pointerId); e.stopPropagation(); });
        m.el.addEventListener('pointermove', (e) => {
          if (!tire) return;
          const [x, y] = carte.positionSouris(e);
          points[i] = [Math.round(x), Math.round(y)];
          carte.deplacerMarque(m, x, y);
          redessinerRoute(); majChiffres();
        });
        const fin = () => { if (tire) { tire = false; majTrace(); } };
        m.el.addEventListener('pointerup', fin); m.el.addEventListener('pointercancel', fin);
      }
      return m;
    });
  }

  function avertissements(c) {
    const R = info.reglages, L = longueur(c), duree = L / R.vitesse_m_min, liste = [];
    if (duree > R.duree_max_min) liste.push(`Route trop longue : ${minutes(duree)} de vol, le tour en compte ${R.duree_max_min}.`);
    const bas = (e) => alts[e.seg] === 'bas';
    const sous = batteriesConnues().filter((b) => auPlusPres(c, b.x, b.y, bas).d <= R.portee_scorpions_m);
    if (sous.length) liste.push(`Vous passez bas à moins de ${R.portee_scorpions_m} m de : ${sous.map((b) => b.titre).join(', ')}. Chacune tirera ; un trait qui porte peut blesser le dragon ou le faire rompre, et le vol s'arrête là.`);
    else if (alts.includes('bas')) liste.push(`En volant bas, toute batterie à moins de ${R.portee_scorpions_m} m tire — y compris celles que vous ne connaissez pas.`);
    if (R.nuit) liste.push(`Il fait nuit : le dragon ne voit qu'à ${R.vue_m} m, et ne compte de près qu'à ${R.vue_precise_m} m.`);
    return { liste, trop: duree > R.duree_max_min };
  }

  function majChiffres() {
    const c = C(), R = info.reglages, el = panneau.querySelector('.chiffres');
    if (!el) return;
    if (c.length < 2) { el.innerHTML = '<em>Posez au moins un point sur la carte.</em>'; return; }
    const L = longueur(c), duree = L / R.vitesse_m_min;
    el.innerHTML = `<strong>${km(L)}</strong> · <strong>${minutes(duree)}</strong> de vol <span class="aide">(à ${R.vitesse_kmh} km/h ; le tour compte ${R.duree_max_min} minutes)</span>`;
    const av = avertissements(c);
    panneau.querySelector('.alertes').innerHTML = av.liste.map((t) => `<p>${esc(t)}</p>`).join('');
    const ok = panneau.querySelector('#vol-lancer');
    if (ok) ok.disabled = points.length < 2 || av.trop;
  }

  function majTrace() {
    alts = altitudesDe(points, alts.length ? alts : 'haut');
    redessinerRoute(); poserPoignees();
    const R = info.reglages;
    const lignes = alts.map((a, i) => `<li>Tronçon ${i + 1} <span class="bascule-alt"><button type="button" data-i="${i}" data-alt="haut" class="${a === 'haut' ? 'actif' : ''}">Haut</button><button type="button" data-i="${i}" data-alt="bas" class="${a === 'bas' ? 'actif' : ''}">Bas</button></span></li>`).join('');
    panneau.innerHTML = `<h2>Vol de reconnaissance — ${esc(info.dragon.nom)}</h2>${choixDragons()}
      <p class="aide"><strong>Cliquez</strong> sur la carte pour poser les points de la route ; <strong>tirez</strong> un point pour le déplacer ; <strong>clic droit</strong> pour ôter le dernier. Le dernier point est l'endroit où ${esc(info.dragon.nom)} se pose.</p>
      <p class="chiffres"></p>
      ${alts.length ? `<ol class="troncons">${lignes}</ol><p class="petits"><button type="button" data-tout="haut">Tout haut</button><button type="button" data-tout="bas">Tout bas</button></p>` : ''}
      <p class="legende"><span class="trait-haut"></span> <strong>Haut</strong> : hors de portée des scorpions ; on voit à ${nb(R.vue_m)} m, mais le compte est grossier.<br><span class="trait-bas"></span> <strong>Bas</strong> : compte précis à ${nb(R.vue_precise_m)} m ; toute batterie à ${R.portee_scorpions_m} m tire.<br>Ce qui est sous un toit ou sous bois ne se voit pas.</p>
      <label class="regle"><input type="checkbox" id="vol-rompre-premier-tir" ${rompreAuPremierTir ? 'checked' : ''}> Rompre après le premier tir réel et rentrer, si le dragon le peut. Les observations après ce tir seront perdues.</label>
      <div class="alertes"></div>
      <p class="regle">${esc(regle())}</p>
      ${message ? `<p class="erreur">${esc(message)}</p>` : ''}
      <div class="boutons"><button type="button" id="vol-lancer" class="principal">Voler ce tour</button><button type="button" id="vol-effacer">Effacer la route</button><button type="button" id="vol-fermer">Fermer</button></div>`;
    majChiffres();
  }

  let clicsDeLaTable = null;
  const clicTrace = (x, y) => {
    if (points.length >= POINTS_MAX) { message = `Une route a au plus ${POINTS_MAX} points.`; return majTrace(); }
    message = '';
    points.push([Math.round(x), Math.round(y)]);
    majTrace();
  };
  const clicDroit = (e) => {
    if (mode !== 'trace') return;
    e.preventDefault(); e.stopPropagation();
    if (points.length > 1) { points.pop(); alts.length = Math.max(0, points.length - 1); majTrace(); }
  };
  zone.addEventListener('contextmenu', clicDroit, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mode === 'trace') fermer(); });

  function ouvrirTrace() {
    mode = 'trace'; message = '';
    if (info.vol && !info.vol.parti) { points = info.vol.points.map((p) => [...p]); alts = [...info.vol.altitudes]; rompreAuPremierTir = !!info.vol.rompre_au_premier_tir; }
    else if (points.length < 1) { points = [depart()]; alts = []; rompreAuPremierTir = false; }
    points[0] = depart();
    // pendant le tracé, les clics sur la carte sont pour la route : ceux de la table attendent
    if (!clicsDeLaTable) { clicsDeLaTable = carte.ecouteurs.clic; carte.ecouteurs.clic = [clicTrace]; }
    zone.classList.add('vol-trace');
    panneau.hidden = false; bouton.classList.add('actif');
    majTrace();
  }
  function quitterTrace() {
    if (clicsDeLaTable) { carte.ecouteurs.clic = clicsDeLaTable; clicsDeLaTable = null; }
    zone.classList.remove('vol-trace');
    for (const m of poignees) carte.retirerMarque(m);
    poignees = [];
  }
  function fermer() {
    quitterTrace(); mode = 'ferme';
    panneau.hidden = true; bouton.classList.remove('actif');
    if (info.vol) montrerVol(false); else { gTrait.replaceChildren(); gCouloir.replaceChildren(); gPortees.replaceChildren(); }
  }

  // ------------------------------------------------------------------ suivre
  const vus = new Map();              // id d'observation → { marque, evt }
  let dragonM = null, horloge = null, journal = [], tirsMontres = new Set();
  const gTirs = svg('g', { class: 'vol-tirs' }, gRoute);
  const texteTir = (t) => (t.issue === 'muette' ? 'ne tire pas' : t.blessures ? `${t.blessures === 1 ? 'une blessure' : t.blessures + ' blessures'}` : t.issue === 'rompt' ? 'le dragon rompt' : 'manqué') + (t.cavalier ? ` — cavalier ${t.cavalier}` : '');
  function montrerTir(t, p) {
    // la batterie se montre : un trait de sa place au dragon, qui s'efface, et une marque qui reste
    const g = svg('g', { class: 'tir ' + (t.blessures || t.cavalier ? 'touche' : t.issue === 'rompt' ? 'rompt' : 'manque') }, gTirs);
    if (p) svg('line', { class: 'trait-tir', x1: t.x, y1: t.y, x2: p.x, y2: p.y }, g);
    svg('circle', { class: 'batterie', cx: t.x, cy: t.y, r: 60 }, g);
    svg('title', {}, g).textContent = `${t.nom} — ${texteTir(t)} (minute ${t.minute})`;
  }
  let rejoue = null;                  // { t0 } : on revoit le vol, sans rien redemander au serveur
  let recu = { minute: 0, a: 0 };     // la dernière minute rendue par le serveur, et quand on l'a reçue
  const ACCELERATION_VISUELLE_VOL = 1.5; // lecture 50 % plus rapide ; les minutes et la vitesse du moteur restent inchangées

  function marqueVue(v) {
    const ancien = vus.get(v.id);
    if (ancien) carte.retirerMarque(ancien.marque);
    const m = carte.marque(carte.gObservations, v.x, v.y);
    m.el.setAttribute('class', `vu-vol ${v.qualite} camp-${v.camp || 'autre'}${v.ami ? ' ami' : ''} arrive`);
    const fichier = !v.ami && v.pion_type ? dessins.get(`${v.camp}:${v.pion_type}`) || (v.genre === 'dragon' ? dessins.get(`dragon:${v.id.replace(/^obs-/, '')}`) : null) : null;
    const forme = v.genre === 'navires' ? '<rect class="corps" x="-15" y="-10" width="30" height="20" rx="10"/>' : v.genre === 'engin' ? '<path class="corps" d="M0-13L14 10H-14Z"/>' : v.genre === 'dragon' ? '<path class="corps" d="M0-15L18 0L0 15L-18 0Z"/>' : '<rect class="corps" x="-15" y="-10" width="30" height="20" rx="2"/>';
    const n = /(\d[\d \s]*)\s*(hommes|engins|nefs)/.exec(v.estimation || '');
    m.el.innerHTML = v.ami ? '<circle class="coche" r="24"/>'
      : `<circle class="halo" r="26"/>${fichier ? `<image href="/pions/${esc(fichier)}" x="-20" y="-20" width="40" height="40"/>` : forme}`
        + (n ? `<g class="effectif" transform="translate(0,19)"><rect x="-19" y="-7" width="38" height="13" rx="3"/><text y="3.5">${v.qualite === 'precis' ? '' : '~'}${esc(n[1].replace(/\s/g, ''))}</text></g>` : '')
        + `<text class="nom" y="-25">${esc(v.titre)}</text>`;
    svg('title', {}, m.el).textContent = `${v.titre} — ${v.estimation}\nVu à la ${Math.max(1, Math.ceil(v.minute))}ᵉ minute du vol, ${v.qualite === 'grossier' ? 'de haut' : v.qualite === 'precis' ? 'de près' : 'en volant bas'}.`;
    setTimeout(() => m.el.classList.remove('arrive'), 1600);
    vus.set(v.id, { marque: m, evt: v });
  }
  function effacerVus() { for (const x of vus.values()) carte.retirerMarque(x.marque); vus.clear(); journal = []; tirsMontres = new Set(); gTirs.replaceChildren(); }

  function placerDragon(vol, c, minute) {
    const s = Math.min(longueur(c), minute * vol.vitesse_m_min), p = pointA(c, s);
    if (!p) return;
    if (!dragonM) {
      dragonM = carte.marque(carte.gDessus, p.x, p.y);
      dragonM.el.setAttribute('class', 'vol-dragon');
      const d = dessinDragon();
      dragonM.el.innerHTML = `<circle class="ombre" r="24"/>` + (d ? `<image href="/pions/${esc(d)}" x="-22" y="-22" width="44" height="44"/>` : '<path class="corps" d="M0-17L20 0L0 17L-20 0Z"/>') + '<path class="cap" d="M30 0L22 -5V5Z"/>';
    }
    carte.deplacerMarque(dragonM, p.x, p.y);
    dragonM.el.querySelector('.cap').setAttribute('transform', `rotate(${(-p.cap * 180) / Math.PI})`);
    const alt = vol.altitudes[p.seg] || 'haut', R = info.reglages;
    dragonM.el.classList.toggle('bas', alt === 'bas');
    for (const [el, r] of [[cercleVue, R.vue_m], [cerclePres, alt === 'bas' ? R.vue_precise_m : 0]]) { el.setAttribute('cx', p.x); el.setAttribute('cy', p.y); el.setAttribute('r', r); }
    gFait.setAttribute('d', tracé(c.filter((e) => e.s <= s).map((e) => [e.x, e.y]).concat([[p.x, p.y]])));
    return alt;
  }

  function majSuivi(vol, minute, alt) {
    const fin = Math.min(vol.duree_min, vol.interrompu_a_la_minute ?? Infinity), fini = minute >= fin;
    const barre = panneau.querySelector('.barre > span'), tete = panneau.querySelector('.minute');
    if (!barre) return;
    barre.style.width = `${Math.min(100, (minute / vol.duree_min) * 100)}%`;
    tete.textContent = !vol.parti ? `${info.dragon.nom} attend : le vol partira quand le tour se résoudra.`
      : fini && vol.interrompu_a_la_minute != null ? `Le vol s'est arrêté à la minute ${nb(vol.interrompu_a_la_minute, 1)}${vol.interrompu_raison ? ' : ' + vol.interrompu_raison : ''}.`
        : fini ? `${info.dragon.nom} est au sol${vol.pose?.nom ? ' — ' + vol.pose.nom : ''}, après ${minutes(vol.duree_min)} de vol${vol.fin?.blessures ? ` — ${vol.fin.blessures} blessure(s)` : ''}.`
          : `Minute ${nb(minute, 1)} sur ${nb(vol.duree_min, 1)} — ${alt === 'bas' ? 'vole BAS' : 'vole haut'}`;
    const ol = panneau.querySelector('.journal');
    if (ol.childElementCount !== journal.length) {
      ol.innerHTML = journal.map((v) => v.tir ? `<li class="tir ${v.blessures || v.cavalier ? 'touche' : v.issue}"><span class="min">min ${Math.max(1, Math.ceil(v.minute))}</span> TIR — ${esc(v.nom)} <span class="est">${esc(texteTir(v))}</span></li>` : `<li class="${v.qualite}${v.ami ? ' ami' : ''}"><span class="min">min ${Math.max(1, Math.ceil(v.minute))}</span> ${esc(v.ami ? `Les vôtres : ${v.titre}` : v.mieux ? `De plus près : ${v.titre}` : v.titre)} <span class="est">${esc(v.estimation.split(' — ').slice(1).join(' — '))}</span></li>`).join('');
      ol.scrollTop = ol.scrollHeight;
    }
    panneau.querySelector('.bilan').textContent = journal.length ? `${new Set(journal.filter((v) => !v.ami && !v.tir).map((v) => v.id)).size} troupes ennemies ou inconnues repérées.` : vol.parti ? 'Rien en vue pour l’instant.' : '';
  }

  function montrerVol(ouvrirPanneau = true) {
    const vol = info.vol;
    if (!vol) return;
    quitterTrace(); mode = 'suivi';
    const c = courbe(vol.points);
    redessinerRoute(c, vol.altitudes, { couloir: false });
    if (ouvrirPanneau) { panneau.hidden = false; bouton.classList.add('actif'); }
    panneau.innerHTML = `<h2>Vol de reconnaissance — ${esc(info.dragon.nom)}</h2>${choixDragons()}
      <p class="minute"></p><div class="barre"><span></span></div>
      <p class="chiffres"><strong>${km(vol.longueur_m)}</strong> · <strong>${minutes(vol.duree_min)}</strong> de vol${vol.nuit ? ' · de nuit' : ''}</p>
      <ol class="journal"></ol><p class="bilan aide"></p>
      <p class="regle">${vol.parti ? 'Ce qui a été vu restera sur votre carte, daté de la minute du vol.' : esc(regle())}</p>
      <div class="boutons">${vol.parti ? '<button type="button" id="vol-revoir">Revoir le vol</button>' : info.fige ? '' : '<button type="button" id="vol-retracer">Retracer</button><button type="button" id="vol-renoncer">Renoncer au vol</button>'}<button type="button" id="vol-fermer">Fermer</button></div>`;
    // l'horloge du vol : celle du serveur, prolongée ici entre deux lectures (jamais au-delà de ce qu'il a déjà rendu)
    recu = { minute: vol.minute, a: performance.now() };
    clearInterval(horloge);
    const battre = () => {
      const v = info.vol;
      if (!v || mode !== 'suivi') return clearInterval(horloge);
      const fin = Math.min(v.duree_min, v.interrompu_a_la_minute ?? Infinity);
      const minute = rejoue ? Math.min(fin, (performance.now() - rejoue.t0) / 1000 / v.secondes_par_minute * ACCELERATION_VISUELLE_VOL)
        : !v.parti ? 0 : Math.min(fin, v.fini ? fin : recu.minute + (performance.now() - recu.a) / 1000 / v.secondes_par_minute * ACCELERATION_VISUELLE_VOL);
      for (const e of v.vus) {
        const avant = vus.get(e.id)?.evt;
        if (e.minute > minute || (avant && avant.minute >= e.minute)) continue;
        marqueVue(e);
        // au journal : la première vue de chaque troupe, puis seulement ce qui en apprend plus sur l'ennemi
        if (!avant || (!e.ami && avant.estimation !== e.estimation)) journal.push({ ...e, mieux: !!avant });
      }
      const alt = placerDragon(v, c, minute);
      for (const t of v.tirs || []) {
        const cle = t.minute + '/' + t.nom;
        if (t.minute > minute || tirsMontres.has(cle)) continue;
        tirsMontres.add(cle);
        montrerTir(t, pointA(c, Math.min(longueur(c), t.minute * v.vitesse_m_min)));
        journal.push({ ...t, tir: true });
      }
      // un dragon qui a rompu rentre : à la fin, sa marque retourne d'où il est parti
      if (v.fin?.comment === 'rompt' && minute >= fin && !rejoue && dragonM) carte.deplacerMarque(dragonM, v.points[0][0], v.points[0][1]);
      majSuivi(v, minute, alt);
      if (rejoue && minute >= fin) rejoue = null;
    };
    battre();
    horloge = setInterval(battre, 60);
  }

  // on relit le serveur : avant le départ pour savoir quand il part, puis pendant le vol pour ce qui vient d'être survolé
  async function relire() {
    if (mode === 'trace' || rejoue) return;
    const avant = info.vol, autres = plusieurs && info.dragons.some((d) => d.id !== courant && d.vol && !d.vol.fini);
    if ((!avant || avant.fini) && !autres) return;
    const neuf = await appeler().catch(() => null);
    if (!neuf || neuf.erreur || neuf.dragon?.id !== courant || mode === 'trace') return;      // on a changé de dragon entre-temps
    info = neuf; dessinerAutres();
    if (!avant || avant.fini) return;
    if (!info.vol) { effacerVus(); if (mode === 'suivi') fermer(); return; }
    // rien n'a changé d'état : on recale seulement l'horloge, le panneau reste tel quel
    if (mode === 'suivi' && info.vol.parti === avant.parti && (info.vol.interrompu_a_la_minute ?? null) === (avant.interrompu_a_la_minute ?? null)) { recu = { minute: info.vol.minute, a: performance.now() }; return; }
    if (mode === 'suivi' || (info.vol.parti && !avant.parti)) montrerVol(true);
  }
  setInterval(relire, 1000);

  // ------------------------------------------------------------------ les boutons
  panneau.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.alt) { alts[Number(b.dataset.i)] = b.dataset.alt; return majTrace(); }
    if (b.dataset.tout) { alts = alts.map(() => b.dataset.tout); return majTrace(); }
    if (b.dataset.dragon) return ouvrirPour(b.dataset.dragon);
    if (b.id === 'vol-fermer') return fermer();
    if (b.id === 'vol-effacer') { points = [depart()]; alts = []; message = ''; return majTrace(); }
    if (b.id === 'vol-retracer') return ouvrirTrace();
    if (b.id === 'vol-revoir') { effacerVus(); rejoue = { t0: performance.now() }; return; }
    if (b.id === 'vol-renoncer') {
      const r = await appeler('DELETE');
      if (r.erreur) { message = r.erreur; return; }
      info = r; effacerVus(); dessinerAutres(); if (dragonM) { carte.retirerMarque(dragonM); dragonM = null; } gFait.setAttribute('d', ''); cercleVue.setAttribute('r', 0); cerclePres.setAttribute('r', 0);
      points = [depart()]; alts = []; rompreAuPremierTir = false;
      return fermer();
    }
    if (b.id === 'vol-lancer') {
      const bout = points[points.length - 1];
      if (bout && points.length > 1 && window.__table?.reseau?.surEau?.(bout[0], bout[1])) { message = 'Un dragon ne se pose pas sur l’eau : finissez la route à terre.'; return majTrace(); }
      b.disabled = true;
      const r = await appeler('POST', { points, altitudes: alts, rompre_au_premier_tir: rompreAuPremierTir });
      if (r.erreur) { message = r.erreur; return majTrace(); }
      info = r; effacerVus(); dessinerAutres();
      return montrerVol();
    }
  });
  panneau.addEventListener('change', (e) => {
    if (e.target?.id === 'vol-rompre-premier-tir') rompreAuPremierTir = e.target.checked;
  });
  function ouvrir() {
    if (info.vol) return montrerVol();
    if (!info.possible || info.fige) {
      panneau.hidden = false; bouton.classList.add('actif');
      panneau.innerHTML = `<h2>Vol de reconnaissance — ${esc(info.dragon.nom)}</h2>${choixDragons()}<p class="erreur">${esc(info.raison || info.fige)}</p><div class="boutons"><button type="button" id="vol-fermer">Fermer</button></div>`;
      return;
    }
    ouvrirTrace();
  }
  /** Passer à un autre dragon du siège : on range ce qui est montré du premier, on lit le second. */
  async function choisir(id) {
    if (!plusieurs || id === courant) return true;
    const avant = courant;
    courant = id;
    const neuf = await appeler().catch(() => null);
    if (!neuf || neuf.erreur || !neuf.dragon) { courant = avant; message = neuf?.erreur || ''; return false; }
    quitterTrace(); clearInterval(horloge); rejoue = null; mode = 'ferme';
    effacerVus(); if (dragonM) { carte.retirerMarque(dragonM); dragonM = null; }
    gFait.setAttribute('d', ''); cercleVue.setAttribute('r', 0); cerclePres.setAttribute('r', 0);
    gTrait.replaceChildren(); gCouloir.replaceChildren(); gPortees.replaceChildren();
    info = neuf; points = []; alts = []; rompreAuPremierTir = false; message = '';
    dessinerAutres();
    return true;
  }
  /** Ouvrir le vol d'un dragon précis (le menu du dragon, page/dragon.js ; le choix en tête du panneau). */
  async function ouvrirPour(id) {
    if (plusieurs && !(await choisir(id))) return;
    selecteur.dataset.voulu = id;
    ouvrir(); majSelecteur();
  }
  // le bouton général : il ouvre le vol du dragon choisi dans le sélecteur (sans sélecteur : la monture, comme avant)
  bouton.addEventListener('click', async () => {
    if (!panneau.hidden) return fermer();
    const voulu = !selecteur.hidden && selecteur.value ? selecteur.value : (plusieurs ? info.dragons.find((d) => d.monte)?.id : null);
    if (voulu && voulu !== courant && !(await choisir(voulu))) { majSelecteur(); return; }
    ouvrir(); majSelecteur();
  });
  // changer de dragon dans le sélecteur : si le panneau est ouvert on passe à son vol, sinon on retient le choix
  selecteur.addEventListener('change', async () => {
    selecteur.dataset.voulu = selecteur.value;
    if (!panneau.hidden) { await ouvrirPour(selecteur.value); }
    majSelecteur();
  });
  setInterval(() => { if (document.activeElement !== selecteur) majSelecteur(); }, 5000);      // les 🔭 suivent les vols tracés
  majSelecteur();

  // un vol déjà tracé (page rechargée) : on le remontre là où il en est, sans ouvrir le panneau
  // Un vol déjà terminé garde son journal visible au rechargement : les observations sont son résultat.
  if (info.vol) { montrerVol(!!info.vol.parti); if (panneau.hidden) bouton.classList.remove('actif'); }
  window.__vol = { get info() { return info; }, get points() { return points; }, get courant() { return courant; }, ouvrirTrace, ouvrirPour, choisir, fermer, clicTrace };      // pour les essais depuis la console, et le menu du dragon
}

demarrer();
