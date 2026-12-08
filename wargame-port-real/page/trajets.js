// Tracé d'un axe de marche : plus court chemin (en temps) sur le graphe réel
// des rues dans les murs, estimation simple hors les murs, ligne droite pour
// les dragons et les navires. Ce n'est qu'une estimation offerte au joueur ;
// l'arbitre reste maître des mouvements.

import { dansPolygone, segmentCoupeAnneau, distanceEnTexte, dureeEnTexte } from './geo.js';

const fr = (n) => String(n).replace('.', ',');

const ECART_HORS_MURS = 90; // m : distance à la courtine du chemin de contournement

class Tas {
  constructor(n) { this.cle = new Float64Array(n + 1); this.val = new Int32Array(n + 1); this.n = 0; }
  pousser(c, v) {
    if (this.n + 1 >= this.cle.length) {
      const c2 = new Float64Array(this.cle.length * 2); c2.set(this.cle); this.cle = c2;
      const v2 = new Int32Array(this.val.length * 2); v2.set(this.val); this.val = v2;
    }
    let i = ++this.n;
    while (i > 1) {
      const p = i >> 1;
      if (this.cle[p] <= c) break;
      this.cle[i] = this.cle[p]; this.val[i] = this.val[p]; i = p;
    }
    this.cle[i] = c; this.val[i] = v;
  }
  tirer() {
    const v = this.val[1], c = this.cle[this.n], w = this.val[this.n];
    this.dernierCout = this.cle[1];
    this.n--;
    let i = 1;
    while (true) {
      let f = i * 2;
      if (f > this.n) break;
      if (f < this.n && this.cle[f + 1] < this.cle[f]) f++;
      if (this.cle[f] >= c) break;
      this.cle[i] = this.cle[f]; this.val[i] = this.val[f]; i = f;
    }
    this.cle[i] = c; this.val[i] = w;
    return v;
  }
}

export class Reseau {
  constructor(rues, fond, regles) {
    this.regles = regles;
    this.genres = rues.genres;
    this.noms = rues.noms;
    this.xy = Float32Array.from(rues.xy);
    const N = (this.N = this.xy.length / 2);
    const A = rues.aretes, M = A.length / 5;
    // adjacence compacte
    const deg = new Int32Array(N + 1);
    for (let i = 0; i < M; i++) { deg[A[i * 5] + 1]++; deg[A[i * 5 + 1] + 1]++; }
    for (let i = 0; i < N; i++) deg[i + 1] += deg[i];
    this.debut = deg;
    const pos = Int32Array.from(deg.subarray(0, N));
    this.vers = new Int32Array(M * 2); this.long = new Float32Array(M * 2);
    this.genre = new Uint8Array(M * 2); this.nom = new Uint8Array(M * 2);
    for (let i = 0; i < M; i++) {
      const a = A[i * 5], b = A[i * 5 + 1];
      for (const [u, v] of [[a, b], [b, a]]) {
        const p = pos[u]++;
        this.vers[p] = v; this.long[p] = A[i * 5 + 2]; this.genre[p] = A[i * 5 + 3]; this.nom[p] = A[i * 5 + 4];
      }
    }
    this.anneau = fond.rempart.anneau;
    this.portes = fond.rempart.portes;
    this.eau = fond.region.eau_polygones;
    this.dedans = new Uint8Array(N);
    this.dehors = [];
    for (let i = 0; i < N; i++) {
      if (dansPolygone(this.xy[2 * i], this.xy[2 * i + 1], this.anneau)) this.dedans[i] = 1;
      else this.dehors.push(i);
    }
    // les nœuds des portes comptent des deux côtés
    this.noeudsPortes = this.portes.map((p) => this._plusProche(p.x, p.y, null, true));
    // chemin de contournement : la courtine repoussée vers l'extérieur
    const cx = this.anneau.reduce((s, p) => s + p[0], 0) / this.anneau.length;
    const cy = this.anneau.reduce((s, p) => s + p[1], 0) / this.anneau.length;
    this.tour = this.anneau.map(([x, y]) => {
      const l = Math.hypot(x - cx, y - cy);
      return [x + ((x - cx) / l) * ECART_HORS_MURS, y + ((y - cy) / l) * ECART_HORS_MURS];
    });
    // index spatial
    this.T = 80; this.seaux = new Map();
    for (let i = 0; i < N; i++) {
      const cle = Math.floor(this.xy[2 * i] / this.T) + ',' + Math.floor(this.xy[2 * i + 1] / this.T);
      let s = this.seaux.get(cle); if (!s) this.seaux.set(cle, (s = []));
      s.push(i);
    }
    this.cacheSources = new Map();
  }

  // Le Donjon Rouge : son enceinte ne se passe que par ses portes. Les rues du graphe qui tombent dedans ou qui
  // franchissent sa muraille ne comptent plus ; un point du château se rejoint par une porte de l'enceinte.
  // plan : le plan du château tel que la table le reçoit (monde, enceinte_poly, lieux avec leur point sur la carte).
  avecChateau(plan) {
    const m = plan?.monde, poly = plan?.enceinte_poly;
    if (!m || !Array.isArray(poly) || poly.length < 3) return this;
    const enceinte = poly.map(([x, y]) => [m.origine[0] + m.echelle * x, m.origine[1] - m.echelle * y]);
    const auMur = (P) => {      // distance d'un point à la muraille
      let best = Infinity;
      for (let i = 0, j = enceinte.length - 1; i < enceinte.length; j = i++) {
        const [ax, ay] = enceinte[j], [bx, by] = enceinte[i], dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((P[0] - ax) * dx + (P[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, Math.hypot(P[0] - ax - t * dx, P[1] - ay - t * dy));
      }
      return best;
    };
    let portes = (plan.lieux || []).filter((l) => l.genre === 'porte' && l.point && auMur(l.point) <= 12);
    if (portes.some((l) => l.etat !== 'muree')) portes = portes.filter((l) => l.etat !== 'muree');
    if (!portes.length) return this;
    const N = this.N, xy = this.xy, dans = new Uint8Array(N);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of enceinte) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const pres = (i) => xy[2 * i] > x0 - 300 && xy[2 * i] < x1 + 300 && xy[2 * i + 1] > y0 - 300 && xy[2 * i + 1] < y1 + 300;
    for (let i = 0; i < N; i++) if (pres(i) && dansPolygone(xy[2 * i], xy[2 * i + 1], enceinte)) dans[i] = 1;
    const barre = new Uint8Array(this.vers.length);
    for (let u = 0; u < N; u++) {
      if (!pres(u)) continue;
      for (let p = this.debut[u]; p < this.debut[u + 1]; p++) {
        const v = this.vers[p];
        if (dans[u] || dans[v] || segmentCoupeAnneau([xy[2 * u], xy[2 * u + 1]], [xy[2 * v], xy[2 * v + 1]], enceinte)) barre[p] = 1;
      }
    }
    this.barre = barre;
    // les nœuds enfermés dans le château ne servent plus de point d'entrée dans le réseau
    this.seaux = new Map();
    for (let i = 0; i < N; i++) {
      if (dans[i]) continue;
      const cle = Math.floor(xy[2 * i] / this.T) + ',' + Math.floor(xy[2 * i + 1] / this.T);
      let s = this.seaux.get(cle); if (!s) this.seaux.set(cle, (s = []));
      s.push(i);
    }
    this.dehors = this.dehors.filter((i) => !dans[i]);
    this.chateau = {
      enceinte,
      portes: portes.map((l) => { const p = this._plusProche(l.point[0], l.point[1]); return { nom: l.nom, etat: l.etat || null, point: l.point, noeud: p.noeud, distance: p.distance }; }).filter((g) => g.noeud >= 0),
    };
    if (!this.chateau.portes.length) { this.chateau = null; this.barre = null; }
    this.cacheSources.clear();
    return this;
  }
  auChateau(x, y) { return !!this.chateau && dansPolygone(x, y, this.chateau.enceinte); }

  dansLesMurs(x, y) { return dansPolygone(x, y, this.anneau); }
  surEau(x, y) { return this.eau.some((p) => dansPolygone(x, y, p)); }

  _plusProche(x, y, cote = null, brut = false) {
    // cote : 1 = dans les murs, 0 = hors les murs, null = indifférent
    const cx = Math.floor(x / this.T), cy = Math.floor(y / this.T);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= 40; r++) {
      for (let ix = cx - r; ix <= cx + r; ix++)
        for (let iy = cy - r; iy <= cy + r; iy++) {
          if (Math.max(Math.abs(ix - cx), Math.abs(iy - cy)) !== r) continue;
          const s = this.seaux.get(ix + ',' + iy);
          if (!s) continue;
          for (const i of s) {
            if (cote !== null && this.dedans[i] !== cote) continue;
            const d = Math.hypot(this.xy[2 * i] - x, this.xy[2 * i + 1] - y);
            if (d < bd) { bd = d; best = i; }
          }
        }
      if (best >= 0 && bd <= r * this.T) break;
    }
    return brut ? best : { noeud: best, distance: bd };
  }

  noeudsProches(x, y, rayon, cote) {
    const res = [];
    const r = Math.ceil(rayon / this.T), cx = Math.floor(x / this.T), cy = Math.floor(y / this.T);
    for (let ix = cx - r; ix <= cx + r; ix++)
      for (let iy = cy - r; iy <= cy + r; iy++) {
        const s = this.seaux.get(ix + ',' + iy);
        if (!s) continue;
        for (const i of s) {
          if (this.dedans[i] !== cote) continue;
          const d = Math.hypot(this.xy[2 * i] - x, this.xy[2 * i + 1] - y);
          if (d <= rayon) res.push([i, d]);
        }
      }
    return res;
  }

  // La voie nommée qui passe au plus près d'un point (ou null).
  voieNommee(x, y, rayon = 30) {
    let meilleur = null, bd = rayon;
    for (const [i, d] of this.noeudsProches(x, y, rayon, this.dansLesMurs(x, y) ? 1 : 0)) {
      if (d >= bd) continue;
      for (let p = this.debut[i]; p < this.debut[i + 1]; p++)
        if (this.nom[p]) { bd = d; meilleur = this.noms[this.nom[p]]; break; }
    }
    return meilleur;
  }

  // ---- hors les murs : chemin en ligne droite, ou en longeant la courtine
  // Renvoie, pour un point P hors les murs, une fonction (x, y) -> { d, via } donnant
  // la distance à pied depuis P jusqu'à (x, y) sans traverser la courtine.
  _depuisDehors(P) {
    const tour = this.tour, n = tour.length, an = this.anneau;
    const d0 = new Float64Array(n).fill(Infinity);
    const prec = new Int32Array(n).fill(-2); // -1 : directement depuis P
    for (let i = 0; i < n; i++)
      if (!segmentCoupeAnneau(P, tour[i], an)) { d0[i] = Math.hypot(P[0] - tour[i][0], P[1] - tour[i][1]); prec[i] = -1; }
    // propagation le long du tour (deux passes dans chaque sens suffisent pour un cycle)
    for (let passe = 0; passe < 2; passe++) {
      for (let s = 0; s < 2 * n; s++) {
        const i = s % n, j = (i + 1) % n, l = Math.hypot(tour[i][0] - tour[j][0], tour[i][1] - tour[j][1]);
        if (d0[i] + l < d0[j]) { d0[j] = d0[i] + l; prec[j] = i; }
      }
      for (let s = 2 * n; s > 0; s--) {
        const i = s % n, j = (i - 1 + n) % n, l = Math.hypot(tour[i][0] - tour[j][0], tour[i][1] - tour[j][1]);
        if (d0[i] + l < d0[j]) { d0[j] = d0[i] + l; prec[j] = i; }
      }
    }
    const chaine = (i) => { const pts = []; while (i >= 0) { pts.push(tour[i]); i = prec[i]; } return pts.reverse(); };
    return (x, y) => {
      const Q = [x, y];
      if (!segmentCoupeAnneau(P, Q, an)) return { d: Math.hypot(P[0] - x, P[1] - y), via: [] };
      let best = Infinity, bi = -1;
      for (let i = 0; i < n; i++) {
        if (d0[i] === Infinity) continue;
        const d = d0[i] + Math.hypot(tour[i][0] - x, tour[i][1] - y);
        if (d < best && !segmentCoupeAnneau(tour[i], Q, an)) { best = d; bi = i; }
      }
      return bi < 0 ? null : { d: best, via: chaine(bi) };
    };
  }

  // Points d'entrée dans le réseau pour un point P : [noeud, heures, via[]]
  _acces(P, vit) {
    const cle = P[0].toFixed(0) + ',' + P[1].toFixed(0) + ',' + vit.rue + ',' + vit.hors_piste;
    if (this.cacheSources.has(cle)) return this.cacheSources.get(cle);
    const detour = this.regles.detour_hors_piste || 1.2;
    const res = [];
    if (this.auChateau(P[0], P[1])) {
      // au château : on sort (ou on entre) par une porte de l'enceinte, puis la rue la plus proche
      const v = vit.rue * 1000 * 0.5;
      for (const g of this.chateau.portes) {
        const d = Math.hypot(P[0] - g.point[0], P[1] - g.point[1]) + g.distance;
        res.push([g.noeud, d / v, [g.point], d, g]);
      }
    } else if (this.dansLesMurs(P[0], P[1])) {
      // dans les murs : on rejoint à pied les rues toutes proches
      let proches = this.noeudsProches(P[0], P[1], 60, 1);
      if (!proches.length) { const p = this._plusProche(P[0], P[1], 1); proches = [[p.noeud, p.distance]]; }
      if (this.chateau) {      // pas à travers la muraille du château
        const libres = proches.filter(([i]) => !segmentCoupeAnneau(P, [this.xy[2 * i], this.xy[2 * i + 1]], this.chateau.enceinte));
        if (libres.length) proches = libres;
      }
      const v = vit.rue * 1000 * 0.5;
      for (const [i, d] of proches) res.push([i, d / v, []]);
    } else {
      const depuis = this._depuisDehors(P);
      const v = (vit.hors_piste * 1000) / detour;
      const candidats = new Set(this.dehors);
      for (const i of this.noeudsPortes) candidats.add(i);
      for (const i of candidats) {
        const r = depuis(this.xy[2 * i], this.xy[2 * i + 1]);
        if (r) res.push([i, r.d / v, r.via, r.d * detour]);
      }
    }
    if (this.cacheSources.size > 40) this.cacheSources.clear();
    this.cacheSources.set(cle, res);
    return res;
  }

  // Le terrain hors les murs (page/terrain-chemin.js) : avec lui, une marche dans la campagne suit les routes,
  // contourne l'eau et les marais et paie les bois, au lieu d'aller droit.
  avecTerrain(tc, profilDe) { this.terrain = tc; this.profilDe = profilDe; return this; }
  _parLeTerrain(force, A, B, vit) {
    if (!this.terrain) return null;
    try { return this.terrain.tracer(this.profilDe ? this.profilDe(force) : 'pied', A, B, vit); } catch { return null; }
  }

  // ------------------------------------------------------------ tracé
  // force : un pion tel que le serveur l'envoie (categorie, vitesses).
  tracer(force, A, B) {
    const vit = force.vitesses || this.regles.vitesses_kmh.colonne, type = force.categorie;
    if (vit.ligne_droite) return this._ligneDroite(type, A, B, vit);
    const chA = this.auChateau(A[0], A[1]), chB = this.auChateau(B[0], B[1]);
    const dedansA = chA || this.dansLesMurs(A[0], A[1]), dedansB = chB || this.dansLesMurs(B[0], B[1]);
    const detour = this.regles.detour_hors_piste || 1.2;
    const avert = [];
    if (this.surEau(B[0], B[1])) avert.push("La destination est sur l'eau.");
    if (this.surEau(A[0], A[1])) avert.push("L'unité part de l'eau : trajet à terre compté depuis sa position, sans le débarquement.");

    if (chA && chB) {
      // d'un point du château à un autre : cours, portes et escaliers, que le plan du château détaille
      const d = Math.hypot(A[0] - B[0], A[1] - B[1]) * detour;
      avert.push("Dans l'enceinte du Donjon Rouge : trajet estimé au plus court, les cours, portes et escaliers restent à l'arbitre.");
      return this._resultat('rues', [A, B], d, d / (vit.rue * 1000 * 0.5), { hors_m: d, rues_m: 0 }, [], [], avert, `${fr(vit.rue * 0.5)} km/h dans le château`);
    }

    if (!dedansA && !dedansB) {
      const t = this._parLeTerrain(force, A, B, vit);
      if (t) {
        if (t.gues) avert.push(`${t.gues} passage${t.gues > 1 ? 's' : ''} d'eau par un pont ou un gué : un quart d'heure chacun.`);
        if (t.traverse.length) avert.push(`Traverse : ${t.traverse.join(', ')}.`);
        const sur = t.par.filter((p) => p.genre === 'route' || p.genre === 'chemin').reduce((s, p) => s + p.m, 0);
        return this._resultat('hors-les-murs', t.points, t.distance, t.duree, { hors_m: t.distance - sur, rues_m: 0 }, [], [], avert,
          `${fr(vit.route)} km/h sur route, ${fr(vit.hors_piste)} km/h à travers champs, moins sous bois et au marais — ${t.detail}`);
      }
      if (this.terrain) avert.push("Aucun passage à terre trouvé jusque-là (l'eau, ou hors de la carte du terrain) : trajet estimé à vol d'oiseau.");
      // tout hors les murs, sans terrain : droit devant, ou en contournant la courtine
      const r = this._depuisDehors(A)(B[0], B[1]);
      const pts = [A, ...(r ? r.via : []), B];
      const d = (r ? r.d : Math.hypot(A[0] - B[0], A[1] - B[1])) * detour;
      const h = d / (vit.route * 1000);
      if (r && r.via.length) avert.push('Trajet estimé en longeant la courtine hors de portée de trait : à préciser par l\'arbitre.');
      return this._resultat('hors-les-murs', pts, d, h, { hors_m: d, rues_m: 0 }, [], [], avert,
        `${fr(vit.route)} km/h hors les murs, distance à vol d'oiseau majorée de ${Math.round((detour - 1) * 100)} %`);
    }

    // au moins un bout dans les murs : graphe des rues
    const sources = this._acces(A, vit), cibles = this._acces(B, vit);
    const N = this.N, dist = new Float64Array(N).fill(Infinity), prec = new Int32Array(N).fill(-1);
    const src = new Int32Array(N).fill(-1);
    const tas = new Tas(N);
    sources.forEach(([i, h], s) => { if (h < dist[i]) { dist[i] = h; src[i] = s; tas.pousser(h, i); } });
    const fv = this.genres.map((g) => vit.rue * 1000 * (this.regles.facteur_voie[g] || 0.8));
    const estCible = new Float64Array(N).fill(Infinity);
    let reste = 0;
    cibles.forEach(([i, h]) => { if (estCible[i] === Infinity) reste++; estCible[i] = Math.min(estCible[i], h); });
    let borne = Infinity;
    const barre = this.barre || null;
    while (tas.n) {
      const u = tas.tirer(), d = tas.dernierCout;
      if (d > dist[u]) continue;
      if (d > borne) break;
      if (estCible[u] < Infinity) borne = Math.min(borne, d + estCible[u]);
      for (let p = this.debut[u]; p < this.debut[u + 1]; p++) {
        if (barre && barre[p]) continue;      // la muraille du château
        const v = this.vers[p], nd = d + this.long[p] / fv[this.genre[p]];
        if (nd < dist[v]) { dist[v] = nd; prec[v] = u; src[v] = src[u]; tas.pousser(nd, v); }
      }
    }
    let best = Infinity, fin = null;
    for (const c of cibles) { const t = dist[c[0]] + c[1]; if (t < best) { best = t; fin = c; } }
    if (!fin) return null;
    // remontée du chemin
    const noeuds = [];
    for (let u = fin[0]; u >= 0; u = prec[u]) noeuds.push(u);
    noeuds.reverse();
    const debut = sources[src[noeuds[0]]];
    const pts = [A, ...debut[2]];
    let ruesM = 0;
    const rues = [];
    for (let k = 0; k < noeuds.length; k++) {
      const u = noeuds[k];
      pts.push([this.xy[2 * u], this.xy[2 * u + 1]]);
      if (k + 1 < noeuds.length) {
        for (let p = this.debut[u]; p < this.debut[u + 1]; p++)
          if (this.vers[p] === noeuds[k + 1]) {
            ruesM += this.long[p];
            const nom = this.noms[this.nom[p]];
            if (nom && rues[rues.length - 1] !== nom) rues.push(nom);
            break;
          }
      }
    }
    pts.push(...[...fin[2]].reverse(), B);
    let horsM = (debut[3] || Math.hypot(A[0] - pts[1][0], A[1] - pts[1][1])) + (fin[3] || Math.hypot(B[0] - pts[pts.length - 2][0], B[1] - pts[pts.length - 2][1]));
    // le bout de marche hors les murs (jusqu'à la porte, ou depuis elle) : par le terrain plutôt qu'en ligne droite
    const viaTerrain = [];
    const bout = (P, acces, noeud, auDebut) => {
      const Q = [this.xy[2 * noeud], this.xy[2 * noeud + 1]];
      if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 150) return;
      const t = auDebut ? this._parLeTerrain(force, P, Q, vit) : this._parLeTerrain(force, Q, P, vit);
      if (!t) return;
      const n = 1 + acces[2].length;      // P et ses points de contournement
      if (auDebut) pts.splice(0, n, ...t.points.slice(0, -1)); else pts.splice(pts.length - n, n, ...t.points.slice(1));
      best += t.duree - acces[1];
      horsM += t.distance - (acces[3] || Math.hypot(P[0] - Q[0], P[1] - Q[1]));
      viaTerrain.push(t.detail);
      if (t.traverse.length) avert.push(`Hors les murs, traverse : ${t.traverse.join(', ')}.`);
    };
    if (!dedansB) bout(B, fin, noeuds[noeuds.length - 1], false);
    if (!dedansA) bout(A, debut, noeuds[0], true);
    // portes franchies : le chemin passe à moins de 25 m d'une porte, dans l'ordre du trajet
    const passages = [];
    this.portes.forEach((p) => {
      const k = noeuds.findIndex((u) => Math.hypot(this.xy[2 * u] - p.x, this.xy[2 * u + 1] - p.y) < 25);
      if (k >= 0) passages.push([k, p.nom]);
    });
    const portes = passages.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (portes.length) avert.push(`Cet axe franchit ${portes.join(', puis ')} : il suppose la porte ouverte ou forcée.`);
    for (const g of new Set([debut[4], fin[4]])) if (g) avert.push(`Passe l'enceinte du Donjon Rouge par ${g.nom}${g.etat ? ' (' + g.etat + ')' : ''} : il suppose le passage ouvert ou forcé.`);
    return this._resultat('rues', pts, ruesM + horsM, best, { hors_m: horsM, rues_m: ruesM }, rues, portes, avert,
      `${fr(vit.rue)} km/h par les artères (moins vite par rues et ruelles), ${fr(vit.hors_piste)} km/h hors des voies${viaTerrain.length ? ' — hors les murs : ' + viaTerrain.join(' ; ') : ''}`);
  }

  _ligneDroite(type, A, B, vit) {
    const d = Math.hypot(A[0] - B[0], A[1] - B[1]);
    const avert = [];
    if (type === 'navires') {
      if (!this.surEau(B[0], B[1])) avert.push("La destination est à terre : l'arbitre comprendra un accostage au plus près.");
      // la ligne droite coupe-t-elle la terre ?
      let terre = 0; const n = Math.max(2, Math.ceil(d / 60));
      for (let i = 1; i < n; i++) { const t = i / n; if (!this.surEau(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)) terre++; }
      if (terre > 1 && this.surEau(B[0], B[1])) avert.push('La ligne droite coupe la terre : la route réelle sera plus longue.');
    }
    return this._resultat('ligne-droite', [A, B], d, d / (vit.ligne_droite * 1000), { hors_m: d, rues_m: 0 }, [], [], avert,
      `${fr(vit.ligne_droite)} km/h en ligne droite`);
  }

  _resultat(mode, pts, d, h, detail, rues, portes, avertissements, vitesseTexte) {
    // on allège la polyligne (points confondus)
    const points = [];
    for (const p of pts) {
      const q = [Math.round(p[0]), Math.round(p[1])];
      const l = points[points.length - 1];
      if (!l || l[0] !== q[0] || l[1] !== q[1]) points.push(q);
    }
    return {
      mode, points, distance: Math.round(d), duree: Math.round(h * 100) / 100,
      distance_texte: distanceEnTexte(d, 'm'), duree_texte: dureeEnTexte(h, 'h'),
      rues_m: Math.round(detail.rues_m), hors_voies_m: Math.round(detail.hors_m),
      rues, portes, avertissements, vitesse_texte: vitesseTexte,
    };
  }
}


// ---------------------------------------------------------------------------
// Échelle du théâtre : un graphe de lieux reliés par des liaisons (routes, chemins, routes de mer).
// Distances en kilomètres, durées en jours.
export class ReseauLiaisons {
  constructor(graphe, lieux, regles) {
    this.regles = regles;
    this.lieux = new Map(lieux.map((l) => [l.id, l]));
    this.liaisons = graphe.liaisons;
    this.dragon = graphe.dragon || {};
    this.adj = { terre: new Map(), mer: new Map() };
    for (const l of this.liaisons) {
      const m = this.adj[l.mode] || (this.adj[l.mode] = new Map());
      for (const [u, v, sens] of [[l.de, l.a, 1], [l.a, l.de, -1]]) {
        if (!m.has(u)) m.set(u, []);
        m.get(u).push({ vers: v, l, sens });
      }
    }
  }
  dansLesMurs() { return false; }
  voieNommee() { return null; }

  tracer(force, A, B) {
    const kmj = force.vitesses?.km_par_jour || 22;
    const droit = Math.hypot(A[0] - B[0], A[1] - B[1]);
    const fin = (mode, points, km, noms, avert, vitesseTexte) => ({
      mode, points: points.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]),
      distance: Math.round(km * 10) / 10, duree: Math.round((km / kmj) * 100) / 100,
      distance_texte: distanceEnTexte(km, 'km'), duree_texte: dureeEnTexte(km / kmj, 'j'),
      rues: noms, portes: [], avertissements: avert, vitesse_texte: vitesseTexte,
    });
    if (force.categorie === 'dragon') {
      const avert = [];
      if (this.dragon.rayon_aller_retour_km && droit > this.dragon.rayon_aller_retour_km)
        avert.push(`Au-delà de ${this.dragon.rayon_aller_retour_km} km : le dragon ne revient pas se poser le soir même.`);
      return fin('ligne-droite', [A, B], droit, [], avert, `${kmj} km par jour de vol, en ligne droite`);
    }
    const mode = force.categorie === 'navires' ? 'mer' : 'terre';
    const adj = this.adj[mode];
    const detour = mode === 'mer' ? 1 : 1.25;
    const proches = (P) => [...adj.keys()].map((id) => {
      const l = this.lieux.get(id);
      return [id, Math.hypot(l.x - P[0], l.y - P[1]) * detour];
    }).sort((a, b) => a[1] - b[1]).slice(0, 3);
    const dist = new Map(), prec = new Map();
    const ouverts = proches(A).map(([id, d]) => { dist.set(id, d); return id; });
    const vus = new Set();
    while (ouverts.length) {
      ouverts.sort((a, b) => dist.get(a) - dist.get(b));
      const u = ouverts.shift();
      if (vus.has(u)) continue;
      vus.add(u);
      for (const e of adj.get(u) || []) {
        const nd = dist.get(u) + e.l.km;
        if (nd < (dist.get(e.vers) ?? Infinity)) { dist.set(e.vers, nd); prec.set(e.vers, { de: u, e }); ouverts.push(e.vers); }
      }
    }
    // hors de portée du graphe, ou tout près : tout droit, au jugé
    let best = droit * detour * (mode === 'mer' ? 1.15 : 1), arrivee = null;
    for (const [id, d] of proches(B)) if (dist.has(id) && dist.get(id) + d < best) { best = dist.get(id) + d; arrivee = id; }
    const vt = `${kmj} km par jour ${mode === 'mer' ? 'en mer' : 'à terre'}`;
    if (!arrivee) return fin(mode === 'mer' ? 'ligne-droite' : 'a-travers-champs', [A, B], best, [],
      [mode === 'mer' ? "Trajet tout droit, hors des routes de mer connues : à préciser par l'arbitre." : "Trajet à travers champs, hors de tout chemin connu : à préciser par l'arbitre."], vt);
    const etapes = [];
    for (let u = arrivee; prec.has(u); u = prec.get(u).de) etapes.push(prec.get(u).e);
    etapes.reverse();
    const depart = etapes.length ? (etapes[0].sens > 0 ? etapes[0].l.de : etapes[0].l.a) : arrivee;
    const pts = [A, [this.lieux.get(depart).x, this.lieux.get(depart).y]], noms = [];
    for (const e of etapes) {
      pts.push(...(e.sens > 0 ? e.l.trace : [...e.l.trace].reverse()));
      const nom = e.l.nom || `${this.lieux.get(e.l.de).nom} – ${this.lieux.get(e.l.a).nom}`;
      if (noms[noms.length - 1] !== nom) noms.push(nom);
    }
    pts.push([this.lieux.get(arrivee).x, this.lieux.get(arrivee).y], B);
    const avert = [];
    const eau = Math.max(0, ...etapes.map((e) => e.l.eau_km || 0));
    if (eau > 0) avert.push(`Passage d'eau sur le trajet (jusqu'à ${eau} km d'affilée) : gué ou bac.`);
    return fin(mode === 'mer' ? 'mer' : 'routes', pts, best, noms, avert, vt);
  }
}
