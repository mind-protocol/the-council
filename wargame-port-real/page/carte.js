// La carte : un fond dessiné sur canvas (plan détaillé réel) et un calque SVG
// par-dessus (secteurs, repères, pions, tracés). Mètres, y vers le nord.
//
// Fluidité : pendant un geste, on se contente de déplacer/étirer l'image déjà
// dessinée (transformation CSS) ; le fond n'est redessiné qu'une fois le geste
// calmé, et seuls les blocs de bâtiments visibles sont dessinés.

const SVGNS = 'http://www.w3.org/2000/svg';

export function svg(nom, attrs = {}, parent = null) {
  const el = document.createElementNS(SVGNS, nom);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}

const COULEURS = {
  terre: '#e6dfca', eau: '#a8c3cc', eauBord: '#7d9fab',
  marais: '#cfd6b4', culture: '#dcd6ad', bois: '#b9c79c', arbre: '#a4b888',
  champ: '#e3d9a6', sillon: 'rgba(150, 128, 70, 0.32)', haie: 'rgba(110, 130, 80, 0.55)', placette: '#e9dfc6',
  niveau: 'rgba(120, 92, 54, 0.30)', relief: 'rgba(120, 92, 54, 0.16)',
  route: '#b89a6a', chemin: '#c9b48d',
  voie: { artere: '#fbf6e6', rue: '#f3ecd8', ruelle: '#eee6d0', escalier: '#d9cdb0', quai: '#d3c4a0', abord: '#eadfc4' },
  bati: { habitat: '#c8b899', taudis: '#ad9c80', metiers: '#bfa987', vivres: '#c9a24a', militaire: '#8e3b34', monument: '#5b4a48' },
  rempart: '#3b3430', tour: '#3b3430', quai: '#8a7755',
  toitBourg: '#a9714b', toitBourgBord: 'rgba(92, 56, 32, 0.8)',      // les maisons des bourgs et des fermes : de la tuile, pour qu'on les voie de loin
};
const LARGEUR_VOIE = { artere: 9, rue: 5, ruelle: 2.5, escalier: 2.5, quai: 8, abord: 5 };

export class Carte {
  // genre : 'ville' (plan détaillé de Port-Réal) ou 'theatre' (carte de campagne, avec son graphe de liaisons)
  constructor(conteneur, { fond, bati = null, bornes, genre = 'ville', zoomMax = 8, graphe = null, taillePionMin = null }) {
    this.conteneur = conteneur;
    this.genre = genre; this.zoomMax = zoomMax; this.graphe = graphe;
    this.fond = fond;
    this.bornes = bornes; // emprise de la carte de jeu
    this.vue = { cx: 2800, cy: 1800, k: 0.2 };
    this.marques = new Set();   // éléments tenus en coordonnées écran
    this.decalages = new Map();  // ancre → [dx, dy] en pixels : les pions écartés pour ne pas s'empiler
    this.ecartMin = 46;          // écart minimal entre deux pions, en pixels (un pion fait 40)
    this.taillePionMin = Number.isFinite(taillePionMin) ? Math.max(0.2, Math.min(1, taillePionMin)) : 0.55;
    this.taillePion = 1;         // taille des pions selon le zoom (ils rapetissent vue de loin)
    this._palierEcart = null;
    this.ecouteurs = { vue: [], clic: [], survol: [] };

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fond';
    conteneur.appendChild(this.canvas);
    this.calque = svg('svg', { class: 'calque' }, conteneur);
    this.gMonde = svg('g', { class: 'monde' }, this.calque);
    this.gSecteurs = svg('g', { class: 'secteurs' }, this.gMonde);
    this.gTraces = svg('g', { class: 'traces' }, this.gMonde);
    this.gEtiquettes = svg('g', { class: 'etiquettes' }, this.calque);
    this.gNoms = svg('g', { class: 'noms' }, this.calque);      // les noms des pions, sous tous les pions (voir nomDerriere)
    this.gObservations = svg('g', { class: 'observations' }, this.calque);
    this.gPions = svg('g', { class: 'pions' }, this.calque);
    this.gDessus = svg('g', { class: 'dessus' }, this.calque);

    this._preparerChemins(bati);
    // Le terrain hors les murs (forêts, fermes, bourgs : donnees/terrain-dessin.json, écrit par outils/terrain.mjs).
    // Il est chargé à part, pour que toute page qui montre la carte de la ville l'ait sans rien changer ;
    // s'il manque, la carte se dessine comme avant.
    this.terrain = null;
    if (genre === 'ville') fetch('/donnees/terrain-dessin.json').then((r) => (r.ok ? r.json() : null)).then((t) => {
      if (!t?.dessin) return;
      const P = (d) => new Path2D(d || '');
      this.terrain = Object.fromEntries(Object.entries(t.dessin).map(([k, d]) => [k, P(d)]));
      this._rendre();
    }).catch(() => {});
    this._brancherGestes();
    new ResizeObserver(() => this._redimensionner()).observe(conteneur);
    this._redimensionner();
  }

  // ------------------------------------------------------------ données
  _preparerChemins(bati) {
    const P = (d) => new Path2D(d);
    if (this.genre === 'theatre') {
      const f = this.fond;
      const trace = (pts) => P('M' + pts.map((p) => p[0] + ' ' + p[1]).join('L'));
      this.chemins = {
        terre: P(f.terre), cote: P(f.cote), eaux: f.eaux.map((e) => P(e.d)), cours: P(f.cours_d_eau),
        relief: f.relief.map((r) => ({ genre: r.genre, p: P(r.d) })),
        limites: f.regions.map((r) => P(r.limite || r.d)),
        routes: f.routes.map((r) => P(r.d)),
        liaisons: (this.graphe?.liaisons || []).map((l) => ({ voie: l.voie, p: trace(l.trace) })),
      };
      this.blocs = [];
      return;
    }
    const f = this.fond, r = f.region;
    this.chemins = {
      eau: P(r.eau), cote: P(f.cote),
      terrains: r.terrains.map((t) => ({ genre: t.genre, p: P(t.d) })),
      cultures: r.cultures.map((c) => P(c.d)),
      bois: P(r.bois), arbres: P(r.arbres), bourgs: P(r.bourgs),
      relief: r.relief.map((n) => P(n.d)),
      niveaux: f.niveaux.map((n) => P(n.d)),
      routes: r.routes.map((x) => P(x.d)),
      chemins: r.chemins.map((x) => P(x.d)),
      voies: Object.fromEntries(Object.entries(f.voies).map(([g, d]) => [g, P(d)])),
      courtine: P(f.rempart.courtine), tours: P(f.rempart.tours),
      quais: [...r.port.quais, ...r.port.appontements].map((q) => P(q.d)),
    };
    this.pasBloc = bati.pas_m;
    this.margeBloc = bati.marge_m || 60;
    this.blocs = bati.blocs.map((b) => ({
      x0: b.bx * bati.pas_m, y0: b.by * bati.pas_m,
      chemins: Object.entries(b.d).map(([classe, d]) => ({ classe, d, p: null })),
    }));
  }

  // --------------------------------------------------------------- vue
  on(evt, f) { this.ecouteurs[evt].push(f); }
  _emettre(evt, ...a) { for (const f of this.ecouteurs[evt]) f(...a); }

  versEcran(x, y) {
    const v = this.vue;
    return [(x - v.cx) * v.k + this.L / 2, (v.cy - y) * v.k + this.H / 2];
  }
  versMonde(sx, sy) {
    const v = this.vue;
    return [(sx - this.L / 2) / v.k + v.cx, v.cy - (sy - this.H / 2) / v.k];
  }

  _redimensionner() {
    const r = this.conteneur.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const premier = !this.L;
    this.L = r.width; this.H = r.height;
    this.calque.setAttribute('viewBox', `0 0 ${this.L} ${this.H}`);
    if (premier && this._cadrageEnAttente) { this.cadrer(...this._cadrageEnAttente); this._cadrageEnAttente = null; }
    this._rendu = null;
    // la fenêtre a changé de taille : on garde la vue, ramenée dans les limites de zoom
    this.vue.k = Math.max(this.kMin(), Math.min(this.zoomMax, this.vue.k));
    this.actualiser(true);
  }

  kMin() {
    const b = this.bornes;
    return Math.min(this.L / (b[2] - b[0]), this.H / (b[3] - b[1])) * 0.9;
  }

  definirVue(cx, cy, k) {
    const b = this.bornes;
    k = Math.max(this.kMin(), Math.min(this.zoomMax, k));
    this.vue = { cx: Math.max(b[0], Math.min(b[2], cx)), cy: Math.max(b[1], Math.min(b[3], cy)), k };
    this.actualiser();
  }

  cadrer(x0, y0, x1, y1, marge = 40) {
    if (!this.L) { this._cadrageEnAttente = [x0, y0, x1, y1, marge]; return; }
    const k = Math.min((this.L - 2 * marge) / Math.max(1, x1 - x0), (this.H - 2 * marge) / Math.max(1, y1 - y0));
    this.definirVue((x0 + x1) / 2, (y0 + y1) / 2, k);
  }

  zoomer(facteur, sx = this.L / 2, sy = this.H / 2) {
    const [mx, my] = this.versMonde(sx, sy);
    const k = Math.max(this.kMin(), Math.min(this.zoomMax, this.vue.k * facteur));
    this.definirVue(mx - (sx - this.L / 2) / k, my + (sy - this.H / 2) / k, k);
  }

  // Met à jour ce qui suit la vue ; le fond n'est redessiné qu'au calme.
  actualiser(toutDeSuite = false) {
    if (!this.L) return;
    const v = this.vue;
    this.gMonde.setAttribute('transform', `matrix(${v.k},0,0,${-v.k},${this.L / 2 - v.cx * v.k},${this.H / 2 + v.cy * v.k})`);
    this._ajusterImage();
    // Les marques (pions, étiquettes, bulles) ne sont replacées qu'une fois par image affichée : la souris envoie
    // plusieurs mouvements par image, et les replacer à chacun faisait ramer la carte.
    if (toutDeSuite) this._suivreVue();
    else if (!this._rafVue) {
      const faire = () => { if (this._rafVue) this._suivreVue(); };
      this._rafVue = requestAnimationFrame(faire);
      this._secoursVue = setTimeout(faire, 120);      // onglet en arrière-plan : pas d'image, on replace quand même
    }
    clearTimeout(this._minuterie);
    const delai = toutDeSuite ? 0 : (this._dureeRendu || 40) < 22 ? 0 : 90;
    if (delai === 0) {
      if (!this._rafRendu) this._rafRendu = requestAnimationFrame(() => { this._rafRendu = 0; this._rendre(); });
    } else this._minuterie = setTimeout(() => this._rendre(), delai);
  }

  _ajusterImage() {
    const r = this._rendu;
    if (!r) return;
    const v = this.vue, e = v.k / r.k;
    // coin haut-gauche de l'image rendue, dans la vue courante
    const [sx, sy] = this.versEcran(r.x0, r.y1);
    this.canvas.style.transform = `translate(${sx}px, ${sy}px) scale(${e})`;
  }

  // ---------------------------------------------------- rendu du fond
  _rendre() {
    if (!this.L) return;
    const t0 = performance.now();
    const v = this.vue, marge = 0.3;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lw = this.L * (1 + 2 * marge), lh = this.H * (1 + 2 * marge);
    const x0 = v.cx - lw / 2 / v.k, x1 = v.cx + lw / 2 / v.k;
    const y0 = v.cy - lh / 2 / v.k, y1 = v.cy + lh / 2 / v.k;
    const c = this.canvas;
    const W = Math.round(lw * dpr), H = Math.round(lh * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = lw + 'px'; c.style.height = lh + 'px'; }
    const g = c.getContext('2d', { alpha: false });
    const k = v.k, px = 1 / k; // un pixel écran, en mètres
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = this.genre === 'theatre' ? COULEURS.eau : COULEURS.terre;
    g.fillRect(0, 0, W, H);
    g.setTransform(k * dpr, 0, 0, -k * dpr, -x0 * k * dpr, y1 * k * dpr);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const ch = this.chemins;
    if (this.genre === 'theatre') {
      const T = (p, couleur, largeur, tirets) => { g.strokeStyle = couleur; g.lineWidth = largeur * px; g.setLineDash(tirets ? tirets.map((t) => t * px) : []); g.stroke(p); };
      g.fillStyle = COULEURS.terre; g.fill(ch.terre, 'evenodd');
      for (const r of ch.relief) { g.fillStyle = r.genre === 'montagnes' ? 'rgba(150,125,90,0.30)' : 'rgba(170,150,105,0.20)'; g.fill(r.p, 'evenodd'); }
      for (const e of ch.eaux) { g.fillStyle = COULEURS.eau; g.fill(e, 'evenodd'); T(e, COULEURS.eauBord, 1); }
      T(ch.cours, '#8fb2be', 1.4);
      for (const p of ch.limites) T(p, 'rgba(110,80,50,0.45)', 1.2, [8, 5]);
      T(ch.cote, COULEURS.eauBord, 1.4);
      for (const l of ch.liaisons) {
        if (l.voie === 'mer') T(l.p, 'rgba(50,90,110,0.55)', 1.2, [2, 5]);
        else if (l.voie === 'chemin') T(l.p, '#a88a5c', 1.6, [6, 4]);
      }
      for (const p of ch.routes) T(p, '#9a7a48', 2.6);
      this._rendu = { x0, y1, k };
      this._ajusterImage();
      this._dureeRendu = performance.now() - t0;
      return;
    }
    const trait = (p, couleur, largeur, tirets) => {
      g.strokeStyle = couleur; g.lineWidth = largeur;
      g.setLineDash(tirets ? tirets.map((t) => t * px) : []);
      g.stroke(p);
    };
    const plein = (p, couleur, regle = 'nonzero') => { g.fillStyle = couleur; g.fill(p, regle); };

    for (const t of ch.terrains) plein(t.p, t.genre === 'marais' ? COULEURS.marais : COULEURS.culture);
    for (const p of ch.cultures) plein(p, COULEURS.culture);
    plein(ch.bois, COULEURS.bois);
    if (k > 0.08) plein(ch.arbres, COULEURS.arbre);
    // le terrain de jeu autour de la ville : clos des fermes, bois et leurs arbres (sous le relief, l'eau et les routes)
    const tr = this.terrain;
    if (tr) {
      plein(tr.champs, COULEURS.champ);
      if (k > 0.12) trait(tr.sillons, COULEURS.sillon, Math.max(1.2, 0.6 * px));
      trait(tr.haies, COULEURS.haie, Math.max(2.5, 1 * px));
      plein(tr.bois, COULEURS.bois);
      if (k > 0.08) plein(tr.arbres, COULEURS.arbre);
      trait(tr.bois, 'rgba(110, 130, 80, 0.45)', 1 * px);
    }
    for (const p of ch.relief) trait(p, COULEURS.relief, 1 * px);
    plein(ch.eau, COULEURS.eau, 'evenodd');
    trait(ch.eau, COULEURS.eauBord, 1.2 * px);
    for (const p of ch.niveaux) trait(p, COULEURS.niveau, 1 * px);
    for (const p of ch.chemins) trait(p, COULEURS.chemin, Math.max(3, 1.2 * px), [5, 4]);
    for (const p of ch.routes) trait(p, COULEURS.route, Math.max(8, 2.4 * px));
    plein(ch.bourgs, COULEURS.bati.habitat);
    if (tr) {      // les maisons des bourgs et les corps de ferme, par-dessus les routes
      plein(tr.places, COULEURS.placette);
      plein(tr.maisons, COULEURS.toitBourg); trait(tr.maisons, COULEURS.toitBourgBord, Math.max(0.5, 1.1 * px));      // cernées d'au moins un pixel : le bourg reste une tache lisible vu de loin
      plein(tr.granges, COULEURS.bati.vivres); trait(tr.granges, 'rgba(120, 90, 30, 0.6)', Math.max(0.5, 0.9 * px));
      if (k > 1.6) { trait(tr.maisons, 'rgba(60,45,30,0.35)', 0.6 * px); trait(tr.granges, 'rgba(60,45,30,0.35)', 0.6 * px); }
    }

    // voies
    const ordre = ['abord', 'ruelle', 'escalier', 'rue', 'quai', 'artere'];
    for (const genre of ordre) {
      const p = ch.voies[genre];
      if (!p) continue;
      if (genre === 'ruelle' && k < 0.3) continue;
      if (genre === 'escalier' && k < 0.3) continue;
      if (genre === 'rue' && k < 0.11) continue;
      const mini = genre === 'artere' ? 1.6 : genre === 'rue' ? 0.8 : 0.6;
      trait(p, COULEURS.voie[genre], Math.max(LARGEUR_VOIE[genre], mini * px), genre === 'escalier' ? [2, 2] : null);
    }

    // bâtiments : seulement les blocs visibles
    const m = this.margeBloc, pas = this.pasBloc;
    const contour = k > 1.6;
    for (const b of this.blocs) {
      if (b.x0 + pas + m < x0 || b.x0 - m > x1 || b.y0 + pas + m < y0 || b.y0 - m > y1) continue;
      for (const e of b.chemins) {
        if (!e.p) e.p = new Path2D(e.d);
        g.fillStyle = COULEURS.bati[e.classe] || COULEURS.bati.metiers;
        g.fill(e.p);
        if (contour) { g.strokeStyle = 'rgba(60,45,30,0.35)'; g.lineWidth = 0.6 * px; g.setLineDash([]); g.stroke(e.p); }
      }
    }

    for (const p of ch.quais) trait(p, COULEURS.quai, Math.max(6, 1.5 * px));
    trait(ch.courtine, COULEURS.rempart, 1.875 * Math.max(this.fond.rempart.epaisseur_m, 2.6 * px));      // le mur se dessine près de deux fois plus large que sa mesure (1,5 × 1,25) : il se lit mieux (le tracé ne change pas)
    plein(ch.tours, COULEURS.tour);
    if (k < 0.5) trait(ch.tours, COULEURS.tour, 2.8 * px);      // de loin, les tours grossies d'autant, pour dépasser encore du mur

    this._rendu = { x0, y1, k };
    this._ajusterImage();
    this._dureeRendu = performance.now() - t0;
  }

  _suivreVue() {
    cancelAnimationFrame(this._rafVue); clearTimeout(this._secoursVue); this._rafVue = 0;
    this._ecarter();
    for (const m of this.marques) this._placer(m);
    this._emettre('vue', this.vue);
  }

  // ----------------------------------------------------------- marques
  // Une marque est un groupe SVG tenu à une position du monde, à taille d'écran constante.
  marque(parent, x, y, visible = null) {
    const el = svg('g', {}, parent);
    const m = { el, x, y, visible };
    el._marque = m;
    this.marques.add(m);
    this._placer(m);
    return m;
  }
  deplacerMarque(m, x, y) { m.x = x; m.y = y; this._placer(m); }
  retirerMarque(m) { this.marques.delete(m); m.el.remove(); m.fil?.remove(); m.jumeau?.remove(); }
  // Le nom d'un pion sort de son groupe et va dans la couche des noms, dessinée sous tous les pions : un nom ne
  // recouvre plus le pion voisin. Il suit la marque (place, taille, visibilité) ; `genre` sert au style.
  nomDerriere(m, genre) {
    const nom = m.el.querySelector('text.nom');
    if (!nom) return;
    m.jumeau = svg('g', { class: 'nom-detache ' + genre }, this.gNoms);
    m.jumeau.append(nom);
    this._placer(m);
  }
  _placer(m) {
    if (!this.L) return;
    let [sx, sy] = this.versEcran(m.x, m.y);
    const vu = m.visible ? m.visible(this.vue.k) : true;
    m.el.style.display = vu ? '' : 'none';
    if (m.jumeau) m.jumeau.style.display = vu ? '' : 'none';
    const d = m.ancre != null ? this.decalages.get(String(m.ancre)) : null;
    if (m.ecart) {
      // un pion écarté garde un fil jusqu'à sa vraie place
      if (d && vu) {
        if (!m.fil) { m.fil = svg('line', { class: 'fil-ecart' }); m.el.parentNode.insertBefore(m.fil, m.el.parentNode.firstChild); }
        m.fil.setAttribute('x1', sx.toFixed(1)); m.fil.setAttribute('y1', sy.toFixed(1));
        m.fil.setAttribute('x2', (sx + d[0]).toFixed(1)); m.fil.setAttribute('y2', (sy + d[1]).toFixed(1));
        m.fil.style.display = '';
      } else if (m.fil) m.fil.style.display = 'none';
    }
    if (d) { sx += d[0]; sy += d[1]; }
    // m.decale : une marque serrée contre son ancre (les cavaliers au pied du souverain), à quelques points d'écran, à la taille des pions
    if (m.decale) { sx += m.decale[0] * this.taillePion; sy += m.decale[1] * this.taillePion; }
    if (vu) {
      // m.echelle : la taille propre d'un pion (un personnage est plus petit qu'une troupe, un dragon plus gros) ; son nom garde la taille commune
      const ici = `translate(${sx.toFixed(1)},${sy.toFixed(1)})`, e = m.ecart || m.decale ? this.taillePion : 1, eP = e * (m.echelle || 1);
      m.el.setAttribute('transform', ici + (eP !== 1 ? ` scale(${eP.toFixed(3)})` : ''));
      m.jumeau?.setAttribute('transform', ici + (e !== 1 ? ` scale(${e.toFixed(3)})` : '') + (m.echelle ? ` translate(0,${((m.echelle - 1) * 20).toFixed(1)})` : ''));
    }
  }

  // Les pions ne s'empilent pas : ceux qui se recouvriraient à l'écran sont écartés les uns des autres, un fil
  // reliant chacun à sa vraie place ; vue de loin ils rapetissent. Une marque « ecart » est un pion ; toute marque
  // de même « ancre » (la couronne du chef, la pastille d'un ordre) suit le décalage de son pion.
  // Le calcul ne se refait que lorsque le zoom change de palier (un facteur 1,6), jamais en déplaçant la carte ni
  // à chaque cran de molette : dans un palier, chaque pion garde le même décalage et la même taille. Les décalages
  // sont calculés au zoom le plus éloigné du palier : plus près, les pions sont plus séparés encore.
  ecarter() { this._palierEcart = null; this._ecarter(); for (const m of this.marques) if (m.ancre != null) this._placer(m); }
  _ecarter() {
    if (!this.L) return;
    const palier = Math.floor(Math.log(this.vue.k) / Math.log(1.6) + 1e-9);
    if (palier === this._palierEcart) return;
    this._palierEcart = palier;
    const kP = Math.pow(1.6, palier);
    // de 55 % (toute la carte) à 100 % (six fois plus près)
    const tMin = this.taillePionMin;      // 0,55 par défaut ; une échelle peut demander plus petit vue de loin (« taille_pion_min »)
    this.taillePion = Math.max(tMin, Math.min(1, tMin + (1 - tMin) * Math.log(kP * 1.6 / this.kMin()) / Math.log(6)));
    this.decalages.clear();
    const D0 = this.ecartMin * this.taillePion, P = [];
    for (const m of this.marques) {
      if (!m.ecart || m.ancre == null || (m.visible && !m.visible(this.vue.k))) continue;      // un pion caché à ce zoom n'écarte personne
      const x = m.x * kP, y = -m.y * kP;
      // e : la taille propre du pion (un personnage, plus petit, se serre davantage) ; enclos : la salle dont il ne sort pas
      const c = m.enclos, e = m.echelle || 1, demi = 20 * this.taillePion * e;
      P.push({ cle: String(m.ancre), x0: x, y0: y, x, y, e, demi, enclos: c ? [c[0] * kP, -c[3] * kP, c[2] * kP, -c[1] * kP] : null });
    }
    const tenir = (p) => {      // ramène un pion dans sa salle (au centre si elle est plus étroite que lui)
      const c = p.enclos; if (!c) return;
      p.x = c[2] - c[0] < 2 * p.demi ? (c[0] + c[2]) / 2 : Math.max(c[0] + p.demi, Math.min(c[2] - p.demi, p.x));
      p.y = c[3] - c[1] < 2 * p.demi ? (c[1] + c[3]) / 2 : Math.max(c[1] + p.demi, Math.min(c[3] - p.demi, p.y));
    };
    for (const p of P) tenir(p);
    if (P.length < 2) { for (const p of P) { const dx = p.x - p.x0, dy = p.y - p.y0; if (Math.hypot(dx, dy) > 1) this.decalages.set(p.cle, [dx, dy]); } return; }
    P.sort((a, b) => (a.cle < b.cle ? -1 : 1));      // un ordre fixe : le même empilement s'ouvre toujours pareil
    for (let tour = 0; tour < 24; tour++) {
      let bouge = false;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const D = D0 * (a.e + b.e) / 2;      // deux petits pions se touchent de plus près que deux gros
        if (Math.abs(dx) >= D || Math.abs(dy) >= D) continue;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.5) { const ang = (i * 2.4 + j) % (2 * Math.PI); dx = Math.cos(ang); dy = Math.sin(ang); dist = 1; }
        // on pousse le long de l'axe qui les sépare, juste assez pour que les deux carrés ne se touchent plus
        const voulu = D / Math.max(Math.abs(dx), Math.abs(dy)) * dist, pas = (voulu - dist) / 2 + 0.5;
        a.x -= dx / dist * pas; a.y -= dy / dist * pas; b.x += dx / dist * pas; b.y += dy / dist * pas;
        bouge = true;
      }
      for (const p of P) tenir(p);
      if (!bouge) break;
    }
    for (const p of P) { const dx = p.x - p.x0, dy = p.y - p.y0; if (Math.hypot(dx, dy) > 1) this.decalages.set(p.cle, [dx, dy]); }
  }

  // ------------------------------------------------------------ gestes
  _brancherGestes() {
    const c = this.conteneur;
    // Les bulles, lettres et autres calques interactifs sont des frères de
    // #carte dans #zone-carte. Écouter sur leur parent garde le zoom actif
    // quand le pointeur survole ces éléments au-dessus du fond.
    const surfaceZoom = c.parentElement || c;
    surfaceZoom.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = surfaceZoom.getBoundingClientRect();
      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      this.zoomer(Math.exp(-delta * 0.0016), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    let geste = null;
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('[data-prise]')) return; // un pion gère lui-même son geste
      geste = { x: e.clientX, y: e.clientY, cx: this.vue.cx, cy: this.vue.cy, bouge: false, cible: e.target };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      if (geste) {
        const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
        if (!geste.bouge && Math.hypot(dx, dy) > 4) { geste.bouge = true; c.classList.add('saisie'); }
        if (geste.bouge) this.definirVue(geste.cx - dx / this.vue.k, geste.cy + dy / this.vue.k, this.vue.k);
      } else {
        const [x, y] = this.versMonde(e.clientX - r.left, e.clientY - r.top);
        this._emettre('survol', x, y, e);
      }
    });
    const fin = (e) => {
      if (!geste) return;
      const g = geste; geste = null;
      c.classList.remove('saisie');
      if (!g.bouge && e.type === 'pointerup') {
        const r = c.getBoundingClientRect();
        const [x, y] = this.versMonde(e.clientX - r.left, e.clientY - r.top);
        this._emettre('clic', x, y, e, g.cible);
      }
    };
    c.addEventListener('pointerup', fin);
    c.addEventListener('pointercancel', fin);
    c.addEventListener('dblclick', (e) => {
      if (e.target.closest('[data-prise]')) return;
      const r = c.getBoundingClientRect();
      this.zoomer(1.8, e.clientX - r.left, e.clientY - r.top);
    });
  }

  positionSouris(e) {
    const r = this.conteneur.getBoundingClientRect();
    return this.versMonde(e.clientX - r.left, e.clientY - r.top);
  }
}
