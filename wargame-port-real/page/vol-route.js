// La route d'un vol de dragon : quelques points posés à la main, reliés par une courbe lisse.
// Géométrie pure, sans page ni fichier : la même pour la table (page/vol.js) et pour le calcul (outils/vol.mjs),
// pour que la courbe dessinée soit exactement celle que l'arbitre calcule.
//
// Mètres, y vers le nord. Une « courbe » est une liste d'échantillons serrés :
//   { x, y, s, seg }   s = distance parcourue depuis le départ (m) ; seg = numéro du tronçon (entre le point seg et seg+1)
// Le temps ne figure pas ici : la minute d'un échantillon est s ÷ vitesse (m/min). On raisonne en minutes de jeu
// le long de la route, jamais en tours, pour que le même calcul serve un jour à un temps continu.

export const PAS_M = 25;          // écart entre deux échantillons de la courbe
export const POINTS_MAX = 12;     // au-delà, une route ne se lit plus

/** Spline de Catmull-Rom « centripète » par les points donnés : elle passe par chacun, sans boucle ni dépassement. */
export function courbe(points, pas = PAS_M) {
  const P = (points || []).map((p) => [Number(p[0]), Number(p[1])]).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  // deux points confondus casseraient la paramétrisation : on les fond
  const pts = P.filter((p, i) => i === 0 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 1);
  if (pts.length < 2) return pts.length ? [{ x: pts[0][0], y: pts[0][1], s: 0, seg: 0 }] : [];
  const sortie = [{ x: pts[0][0], y: pts[0][1], s: 0, seg: 0 }];
  const ajouter = (x, y, seg) => {
    const d = sortie[sortie.length - 1];
    const l = Math.hypot(x - d.x, y - d.y);
    if (l > 0.01) sortie.push({ x, y, s: d.s + l, seg });
  };
  const noeud = (ti, a, b) => ti + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));      // alpha = 0,5
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i], p2 = pts[i + 1];
    // aux deux bouts, un point fantôme prolonge la route en ligne droite
    const p0 = pts[i - 1] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    const p3 = pts[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const t0 = 0, t1 = noeud(t0, p0, p1), t2 = noeud(t1, p1, p2), t3 = noeud(t2, p2, p3);
    const n = Math.max(2, Math.ceil((Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.3) / pas));
    for (let k = 1; k <= n; k++) {
      const t = t1 + ((t2 - t1) * k) / n;
      const mel = (a, b, ta, tb) => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
      const a1 = mel(p0, p1, t0, t1), a2 = mel(p1, p2, t1, t2), a3 = mel(p2, p3, t2, t3);
      const b1 = mel(a1, a2, t0, t2), b2 = mel(a2, a3, t1, t3);
      const c = mel(b1, b2, t1, t2);
      ajouter(c[0], c[1], i);
    }
  }
  return sortie;
}

export const longueur = (c) => (c.length ? c[c.length - 1].s : 0);

/** L'endroit de la courbe à la distance s du départ : { x, y, seg, cap } (cap en radians, 0 = est, sens trigonométrique). */
export function pointA(c, s) {
  if (!c.length) return null;
  if (s <= 0) return { x: c[0].x, y: c[0].y, seg: c[0].seg, cap: c[1] ? Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x) : 0 };
  const fin = c[c.length - 1];
  let lo = 0, hi = c.length - 1;
  if (s >= fin.s) lo = Math.max(0, hi - 1);
  else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m].s <= s) lo = m; else hi = m; } }
  const a = c[lo], b = c[Math.min(c.length - 1, lo + 1)];
  const f = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, seg: b.seg, cap: Math.atan2(b.y - a.y, b.x - a.x) };
}

/** L'altitude de chaque tronçon : une liste (« haut » | « bas ») aussi longue que la route a de tronçons. */
export function altitudes(points, alt) {
  const n = Math.max(0, (points?.length || 0) - 1);
  const une = (a) => (a === 'bas' ? 'bas' : 'haut');
  if (Array.isArray(alt)) return Array.from({ length: n }, (_, i) => une(alt[i] ?? alt[alt.length - 1]));
  return Array.from({ length: n }, () => une(alt));
}

/** Les morceaux de la courbe d'une même altitude, pour les dessiner chacun à sa façon : [{ alt, points: [[x, y]…] }]. */
export function troncons(c, alts) {
  const sortie = [];
  for (let i = 1; i < c.length; i++) {
    const alt = alts[c[i].seg] || 'haut', d = sortie[sortie.length - 1];
    if (d && d.alt === alt) d.points.push([c[i].x, c[i].y]);
    else sortie.push({ alt, points: [[c[i - 1].x, c[i - 1].y], [c[i].x, c[i].y]] });
  }
  return sortie;
}

/** Distance du point (x, y) à la courbe, et à quelle distance du départ on en est le plus près. */
export function auPlusPres(c, x, y, filtre = null) {
  let m = { d: Infinity, s: 0, seg: 0 };
  for (const e of c) {
    if (filtre && !filtre(e)) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < m.d) m = { d, s: e.s, seg: e.seg };
  }
  return m;
}

export const minutesEnTexte = (m) => (m < 1 ? 'moins d’une minute' : m < 1.5 ? 'une minute' : `${Math.round(m)} minutes`);
