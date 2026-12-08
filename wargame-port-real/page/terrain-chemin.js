// Le chemin HORS LES MURS, terrain compris (livret, chapitre 5, « Le terrain hors les murs »).
// Module sans écran : la table s'en sert pour tracer un axe (page/trajets.js), l'arbitre pour estimer une marche
// (outils/chemin.mjs). Une grille de 40 m posée sur l'emprise du terrain de jeu ; chaque case a un genre
// (route, chemin, ouvert, clos, bourg, bois clair, bois dense, marais, eau, murs), et l'on cherche le chemin le plus
// RAPIDE (A*), pas le plus court : une colonne fait le détour par la route si elle y gagne.
//
// Les vitesses : sur route, la vitesse de route du pion ; partout ailleurs, sa vitesse hors piste multipliée par le
// facteur du terrain pour son profil (à pied, à cheval, roulant). Un facteur nul interdit la case.

export const FACTEURS = {
  //            à pied  à cheval  roulant (engins, chariots, bétail)
  route:       { pied: 1,    cavalerie: 1,    roulant: 1 },      // × vitesse de route
  chemin:      { pied: 0.85, cavalerie: 0.85, roulant: 0.8 },    // × vitesse de route
  ouvert:      { pied: 1,    cavalerie: 1,    roulant: 0.6 },    // × vitesse hors piste, comme tout ce qui suit
  clos:        { pied: 0.8,  cavalerie: 0.6,  roulant: 0.4 },    // fermes : haies, murets, vergers
  bourg:       { pied: 0.9,  cavalerie: 0.7,  roulant: 0.7 },
  'bois-clair': { pied: 1,   cavalerie: 0.5,  roulant: 0 },      // livret 5 bis : ne gêne que les chevaux et les engins
  'bois-dense': { pied: 0.5, cavalerie: 0.35, roulant: 0 },      // livret 5 bis : ÷ 2 ; à cheval, au pas, bride en main
  marais:      { pied: 0.4,  cavalerie: 0.3,  roulant: 0 },
  eau:         { pied: 0,    cavalerie: 0,    roulant: 0 },      // on ne passe l'eau qu'où une route la passe (pont, gué)
  murs:        { pied: 0,    cavalerie: 0,    roulant: 0 },      // la ville : par les portes, c'est l'affaire du réseau des rues
};
export const NOM_GENRE = {
  route: 'route', chemin: 'chemin', ouvert: 'campagne ouverte', clos: 'clos de ferme', bourg: 'bourg',
  'bois-clair': 'bois clair', 'bois-dense': 'bois dense', marais: 'marais', eau: 'eau', murs: 'la ville',
};
const GENRES = Object.keys(FACTEURS);
const G = Object.fromEntries(GENRES.map((g, i) => [g, i]));

export function profilDe(force) {
  const t = `${force?.type || ''} ${force?.categorie || ''}`;
  if (force?.categorie === 'cavalerie' || /chevalier|cavalier|lances/i.test(t)) return 'cavalerie';
  if (force?.categorie === 'defense' || /scorpion|engin|chariot|b[ée]lier|tour-de-si|train|tr[ée]buchet|baliste/i.test(t)) return 'roulant';
  return 'pied';
}

function dansPolygone(x, y, poly) {
  let dedans = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}
// Un tracé SVG (M, L, C, Z, en mètres) rendu en suites de points ; les courbes sont découpées en petits segments.
export function pointsDuTrace(d) {
  const suites = [];
  let cur = null, x = 0, y = 0;
  const re = /([MLCZ])([^MLCZ]*)/gi;
  let m;
  while ((m = re.exec(d))) {
    const c = m[1].toUpperCase(), n = (m[2].match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi) || []).map(Number);
    if (c === 'M') { cur = []; suites.push(cur); for (let i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; cur.push([x, y]); } }
    else if (c === 'L') for (let i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; cur?.push([x, y]); }
    else if (c === 'C') for (let i = 0; i + 5 < n.length; i += 6) {
      const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
      const pas = Math.max(4, Math.ceil((Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2)) / 25));
      for (let k = 1; k <= pas; k++) {
        const t = k / pas, u = 1 - t;
        cur?.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
      }
      x = x3; y = y3;
    }
  }
  return suites.filter((s) => s.length > 1);
}

export class TerrainChemin {
  // terrain : donnees/terrain.json (elements, emprise) ; fond : donnees/fond.json (rempart, region.eau_polygones, routes, chemins, terrains)
  constructor(terrain, fond, pas = 40) {
    const [x0, y0, x1, y1] = terrain.emprise;
    this.pas = pas; this.x0 = x0; this.y0 = y0;
    this.nx = Math.ceil((x1 - x0) / pas); this.ny = Math.ceil((y1 - y0) / pas);
    this.genre = new Uint8Array(this.nx * this.ny).fill(G.ouvert);
    this.element = new Int16Array(this.nx * this.ny).fill(-1);      // l'élément nommé de la case (forêt, ferme, bourg)
    this.gue = new Uint8Array(this.nx * this.ny);                   // route posée sur l'eau : pont ou gué
    this.elements = terrain.elements || [];
    this.routes = [...(fond.region?.routes || []).map((r) => ({ nom: r.nom, genre: 'route', suites: pointsDuTrace(r.d) })),
      ...(fond.region?.chemins || []).map((r) => ({ nom: 'un chemin', genre: 'chemin', suites: pointsDuTrace(r.d) }))];
    const anneau = fond.rempart?.anneau || [], eau = fond.region?.eau_polygones || [];
    const marais = (fond.region?.terrains || []).filter((t) => t.genre === 'marais').flatMap((t) => pointsDuTrace(t.d));
    const boite = (poly) => poly.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
    const peindre = (poly, g, el = -1) => {
      const [a, b, c, d] = boite(poly);
      const i0 = Math.max(0, Math.floor((a - x0) / pas)), i1 = Math.min(this.nx - 1, Math.floor((c - x0) / pas));
      const j0 = Math.max(0, Math.floor((b - y0) / pas)), j1 = Math.min(this.ny - 1, Math.floor((d - y0) / pas));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (dansPolygone(x0 + (i + 0.5) * pas, y0 + (j + 0.5) * pas, poly)) { this.genre[j * this.nx + i] = g; if (el >= 0) this.element[j * this.nx + i] = el; }
      }
    };
    for (const p of marais) peindre(p, G.marais);
    this.elements.forEach((e, k) => {
      if (!e.contour) return;
      peindre(e.contour, e.type === 'foret' ? (e.couvert === 'clair' ? G['bois-clair'] : G['bois-dense']) : e.type === 'ferme' ? G.clos : G.bourg, k);
    });
    for (const p of eau) peindre(p, G.eau);
    if (anneau.length) peindre(anneau, G.murs);
    // les routes par-dessus tout : elles percent les bois, traversent les bourgs et passent l'eau (pont ou gué)
    for (const r of this.routes) for (const s of r.suites) for (let k = 0; k + 1 < s.length; k++) {
      const [ax, ay] = s[k], [bx, by] = s[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (pas / 3)));
      for (let q = 0; q <= n; q++) {
        const c = this.case_(ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n);
        if (c < 0 || this.genre[c] === G.murs || this.genre[c] === G.route) continue;
        if (this.genre[c] === G.eau) this.gue[c] = 1;
        if (r.genre === 'route' || this.genre[c] !== G.route) this.genre[c] = G[r.genre];
      }
    }
  }
  case_(x, y) {
    const i = Math.floor((x - this.x0) / this.pas), j = Math.floor((y - this.y0) / this.pas);
    return i < 0 || j < 0 || i >= this.nx || j >= this.ny ? -1 : j * this.nx + i;
  }
  centre(c) { return [this.x0 + ((c % this.nx) + 0.5) * this.pas, this.y0 + (Math.floor(c / this.nx) + 0.5) * this.pas]; }
  // Sur quoi se tient un point : { genre, nom du genre, element (forêt, ferme ou bourg nommé) ou null, gue }
  en(x, y) {
    const c = this.case_(x, y);
    if (c < 0) return null;
    const g = GENRES[this.genre[c]], e = this.element[c] >= 0 ? this.elements[this.element[c]] : null;
    return { genre: g, nom: NOM_GENRE[g], element: e, gue: !!this.gue[c] };
  }
  // La vitesse (km/h) d'un profil sur une case ; 0 = interdit.
  vitesse(c, profil, vit) {
    const g = GENRES[this.genre[c]], f = FACTEURS[g][profil] ?? FACTEURS[g].pied;
    return f * (g === 'route' || g === 'chemin' ? vit.route : vit.hors_piste ?? vit.route * 0.75);
  }
  // La case praticable la plus proche d'un point (un pion posé au bord de l'eau, au pied du mur).
  _libre(x, y, profil, vit) {
    const c = this.case_(x, y);
    if (c < 0) return -1;
    if (this.vitesse(c, profil, vit) > 0) return c;
    const i0 = c % this.nx, j0 = Math.floor(c / this.nx);
    let best = -1, bd = Infinity;
    for (let r = 1; r <= 8 && best < 0; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
      if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) continue;
      const k = j * this.nx + i, d = Math.hypot(i - i0, j - j0);
      if (d < bd && this.vitesse(k, profil, vit) > 0) { bd = d; best = k; }
    }
    return best;
  }
  // Le chemin le plus rapide de A à B. Rend null si un bout est hors de l'emprise ou si rien ne passe.
  // { points, distance (m), duree (h), par: [{ genre, nom, m }], traverse: [noms], gues: n, detail: texte }
  tracer(profil, A, B, vit) {
    const a = this._libre(A[0], A[1], profil, vit), b = this._libre(B[0], B[1], profil, vit);
    if (a < 0 || b < 0) return null;
    const N = this.nx * this.ny, nx = this.nx, pas = this.pas;
    const cout = new Float64Array(N).fill(Infinity), prec = new Int32Array(N).fill(-1), clos = new Uint8Array(N);
    const vmax = Math.max(vit.route || 0, vit.hors_piste || 0) * 1000;      // m/h
    const bi = b % nx, bj = Math.floor(b / nx);
    const h = (c) => (Math.hypot((c % nx) - bi, Math.floor(c / nx) - bj) * pas) / vmax;
    const tas = [[h(a), a]];      // petit tas binaire [priorité, case]
    const pousser = (e) => { let i = tas.push(e) - 1; while (i > 0) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
    const tirer = () => {
      const t = tas[0], d = tas.pop();
      if (tas.length) { tas[0] = d; let i = 0; for (;;) { let f = 2 * i + 1; if (f >= tas.length) break; if (f + 1 < tas.length && tas[f + 1][0] < tas[f][0]) f++; if (tas[f][0] >= tas[i][0]) break; [tas[f], tas[i]] = [tas[i], tas[f]]; i = f; } }
      return t;
    };
    cout[a] = 0;
    while (tas.length) {
      const [, u] = tirer();
      if (clos[u]) continue;
      clos[u] = 1;
      if (u === b) break;
      const ui = u % nx, uj = Math.floor(u / nx), vu = this.vitesse(u, profil, vit) * 1000;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ui + di, j = uj + dj;
        if (i < 0 || j < 0 || i >= nx || j >= this.ny) continue;
        const v = j * nx + i;
        if (clos[v]) continue;
        const vv = this.vitesse(v, profil, vit) * 1000;
        if (!vv) continue;
        // en diagonale, on ne coupe pas le coin d'une case interdite (un bras d'eau, l'angle du rempart)
        if (di && dj && (!this.vitesse(uj * nx + i, profil, vit) || !this.vitesse(j * nx + ui, profil, vit))) continue;
        const d = Math.hypot(di, dj) * pas, c = cout[u] + d / 2 / vu + d / 2 / vv;
        if (c < cout[v]) { cout[v] = c; prec[v] = u; pousser([c + h(v), v]); }
      }
    }
    if (!Number.isFinite(cout[b])) return null;
    const cases = [];
    for (let u = b; u >= 0; u = prec[u]) cases.push(u);
    cases.reverse();
    // la polyligne : A, le centre des cases (points alignés retirés), B
    const brut = [A, ...cases.slice(1, -1).map((c) => this.centre(c)), B];
    const points = brut.filter((p, k) => {
      if (!k || k === brut.length - 1) return true;
      const [ax, ay] = brut[k - 1], [cx, cy] = brut[k + 1];
      return Math.abs((p[0] - ax) * (cy - ay) - (p[1] - ay) * (cx - ax)) > 1;
    });
    // ce qu'on traverse
    const par = new Map(), traverse = [];
    let distance = 0, gues = 0, dansGue = false;
    for (let k = 0; k < cases.length; k++) {
      const c = cases[k], g = GENRES[this.genre[c]];
      const d = k ? Math.hypot((c % nx) - (cases[k - 1] % nx), Math.floor(c / nx) - Math.floor(cases[k - 1] / nx)) * pas : 0;
      distance += d; par.set(g, (par.get(g) || 0) + d);
      const e = this.element[c] >= 0 ? this.elements[this.element[c]] : null;
      if (e && g !== 'route' && g !== 'chemin' && !traverse.includes(e.nom)) traverse.push(e.nom);
      if (this.gue[c] && !dansGue) gues++;
      dansGue = !!this.gue[c];
    }
    const liste = [...par].filter(([, m]) => m >= pas).sort((x, y) => y[1] - x[1]).map(([genre, m]) => ({ genre, nom: NOM_GENRE[genre], m: Math.round(m) }));
    return {
      points, distance: Math.round(distance), duree: cout[b] + gues * 0.25, par: liste, traverse, gues,
      detail: liste.map((p) => `${p.nom} ${p.m >= 1000 ? (p.m / 1000).toFixed(1).replace('.', ',') + ' km' : p.m + ' m'}`).join(', '),
    };
  }
}
