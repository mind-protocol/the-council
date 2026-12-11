// Itinéraire détaillé des messagers à Port-Réal : le graphe réel des rues
// remplace le saut de centre de quartier à centre de quartier intramuros.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dansContour, dansPolygone } from '../page/geo.js';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FACTEUR_VOIE = { artere: 1, rue: 0.8, ruelle: 0.5, escalier: 0.5, quai: 0.8, abord: 0.5 };
let reseau;
const secteursMemo = new WeakMap();

function lireReseau() {
  if (reseau) return reseau;
  const rues = JSON.parse(fs.readFileSync(path.join(RACINE, 'donnees', 'rues.json'), 'utf8'));
  const n = rues.xy.length / 2, adj = Array.from({ length: n }, () => []), A = rues.aretes;
  for (let i = 0; i < A.length; i += 5) {
    const a = A[i], b = A[i + 1], distance = A[i + 2], genre = rues.genres[A[i + 3]];
    adj[a].push({ vers: b, distance, genre }); adj[b].push({ vers: a, distance, genre });
  }
  reseau = { xy: rues.xy, adj, genres: rues.genres };
  return reseau;
}

function secteursDesNoeuds(carte, xy) {
  let indices = secteursMemo.get(carte);
  if (indices) return indices;
  const dedans = carte.secteurs.filter((s) => s.dedans && s.centre);
  const dehors = carte.secteurs.filter((s) => !s.dedans && s.centre);
  const contourDe = (s) => Array.isArray(s.contour?.[0]?.[0]) ? s.contour : Array.isArray(s.contour) ? [s.contour] : [];
  const limites = new Map(carte.secteurs.map((s) => {
    const points = contourDe(s).flat();
    return [s.id, points.length ? [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))] : null];
  }));
  const centre = dedans.length ? [0, 1].map((k) => dedans.reduce((n, s) => n + s.centre[k], 0) / dedans.length) : [0, 0];
  const rayon = Math.max(1, ...dedans.map((s) => Math.hypot(s.centre[0] - centre[0], s.centre[1] - centre[1])));
  const muraille = carte.muraille;
  indices = new Array(xy.length / 2);
  for (let i = 0; i < indices.length; i++) {
    const x = xy[2 * i], y = xy[2 * i + 1];
    const dans = Array.isArray(muraille) && muraille.length >= 3
      ? dansPolygone(x, y, muraille)
      : Math.hypot(x - centre[0], y - centre[1]) <= rayon;
    const candidats = dans ? dedans : (dehors.length ? dehors : carte.secteurs);
    let meilleur = null, d2 = Infinity;
    for (const s of candidats) {
      const b = limites.get(s.id), contours = contourDe(s);
      const couvre = b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]
        && (contours.length > 1 ? dansContour(x, y, contours) : contours[0]?.length >= 3 && dansPolygone(x, y, contours[0]));
      if (couvre) {
        const d = (s.centre[0] - x) ** 2 + (s.centre[1] - y) ** 2;
        if (d < d2) { d2 = d; meilleur = s; }
      }
    }
    if (meilleur) { indices[i] = meilleur.id; continue; }
    for (const s of candidats) {
      const d = (s.centre[0] - x) ** 2 + (s.centre[1] - y) ** 2;
      if (d < d2) { d2 = d; meilleur = s; }
    }
    indices[i] = meilleur?.id || null;
  }
  secteursMemo.set(carte, indices);
  return indices;
}

function tasAjouter(tas, entree) {
  let i = tas.length; tas.push(entree);
  while (i) { const p = (i - 1) >> 1; if (tas[p].f <= entree.f) break; tas[i] = tas[p]; i = p; }
  tas[i] = entree;
}
function tasRetirer(tas) {
  const premier = tas[0], dernier = tas.pop();
  if (tas.length) {
    let i = 0;
    while (true) {
      let c = i * 2 + 1; if (c >= tas.length) break;
      if (c + 1 < tas.length && tas[c + 1].f < tas[c].f) c++;
      if (tas[c].f >= dernier.f) break;
      tas[i] = tas[c]; i = c;
    }
    tas[i] = dernier;
  }
  return premier;
}

const xyDu = (p, secteur) => Number.isFinite(p?.x) && Number.isFinite(p?.y) ? [p.x, p.y] : secteur?.centre || null;

/** A* intramuros pondéré par le risque. Le coût prudent choisit la route ; minutes reste la durée réelle. */
export function itineraireIntramuros(carte, de, vers, depuis, jusqua, reglages, ennemis) {
  const secteurDe = carte.secteurs.find((s) => s.id === de), secteurVers = carte.secteurs.find((s) => s.id === vers);
  if (!secteurDe?.dedans || !secteurVers?.dedans || secteurDe.nature === 'chateau' || secteurVers.nature === 'chateau') return null;
  const A = xyDu(depuis, secteurDe), B = xyDu(jusqua, secteurVers);
  if (!A || !B) return null;

  const g = lireReseau(), secteurNoeud = secteursDesNoeuds(carte, g.xy);
  const dedans = carte.secteurs.filter((s) => s.dedans && s.centre);
  const centre = [0, 1].map((k) => dedans.reduce((n, s) => n + s.centre[k], 0) / dedans.length);
  const rayon = Math.max(1, ...dedans.map((s) => Math.hypot(s.centre[0] - centre[0], s.centre[1] - centre[1])));
  const kmh = Math.max(1, Number(reglages.kmh?.ville) || 6), minuteParKm = 60 / kmh;
  const proche = (P) => {
    let id = -1, best = Infinity;
    for (let i = 0; i < g.xy.length / 2; i++) {
      const d = (g.xy[2 * i] - P[0]) ** 2 + (g.xy[2 * i + 1] - P[1]) ** 2;
      if (d < best) { best = d; id = i; }
    }
    return id;
  };
  const depart = proche(A), arrivee = proche(B);
  if (depart < 0 || arrivee < 0) return null;
  if (depart === arrivee) return { points: [A, B], minutes: Math.hypot(B[0] - A[0], B[1] - A[1]) / 1000 * minuteParKm, par: vers === de ? [] : [vers] };

  const inf = Infinity, cout = new Float64Array(g.adj.length).fill(inf), reel = new Float64Array(g.adj.length).fill(inf), prec = new Int32Array(g.adj.length).fill(-1), ferme = new Uint8Array(g.adj.length), tas = [];
  const distance = (u, v) => Math.hypot(g.xy[2 * u] - g.xy[2 * v], g.xy[2 * u + 1] - g.xy[2 * v + 1]);
  const h = (u) => distance(u, arrivee) / 1000 * minuteParKm;
  const marcheDepart = Math.hypot(g.xy[2 * depart] - A[0], g.xy[2 * depart + 1] - A[1]) / 1000 * minuteParKm;
  const marcheArrivee = Math.hypot(g.xy[2 * arrivee] - B[0], g.xy[2 * arrivee + 1] - B[1]) / 1000 * minuteParKm;
  cout[depart] = marcheDepart; reel[depart] = marcheDepart; tasAjouter(tas, { i: depart, f: marcheDepart + h(depart) });
  while (tas.length) {
    const { i: u } = tasRetirer(tas);
    if (ferme[u]) continue;
    if (u === arrivee) break;
    ferme[u] = 1;
    for (const e of g.adj[u]) {
      if (ferme[e.vers]) continue;
      const facteur = FACTEUR_VOIE[e.genre] || 0.5;
      const pas = e.distance / 1000 * minuteParKm / facteur;
      const mx = (g.xy[2 * u] + g.xy[2 * e.vers]) / 2, my = (g.xy[2 * u + 1] + g.xy[2 * e.vers + 1]) / 2;
      const profondeur = Math.max(0, 1 - Math.hypot(mx - centre[0], my - centre[1]) / rayon);
      const secteur = secteurNoeud[e.vers];
      const risque = ennemis?.seul?.has(secteur) ? 12 : ennemis?.dispute?.has(secteur) ? 5 : 0;
      const pondere = pas * (1 + 1.8 * profondeur + risque);
      const suivant = cout[u] + pondere;
      if (suivant >= cout[e.vers]) continue;
      cout[e.vers] = suivant; reel[e.vers] = reel[u] + pas; prec[e.vers] = u;
      tasAjouter(tas, { i: e.vers, f: suivant + h(e.vers) });
    }
  }
  if (!Number.isFinite(reel[arrivee])) return null;
  const noeuds = [];
  for (let i = arrivee; i >= 0; i = prec[i]) { noeuds.push(i); if (i === depart) break; }
  if (noeuds.at(-1) !== depart) return null;
  noeuds.reverse();
  const points = [A, ...noeuds.map((i) => [Math.round(g.xy[2 * i]), Math.round(g.xy[2 * i + 1])]), B];
  const par = [];
  for (const i of noeuds) { const id = secteurNoeud[i]; if (id && id !== de && par.at(-1) !== id) par.push(id); }
  if (par.at(-1) !== vers) par.push(vers);
  return { points, minutes: reel[arrivee] + marcheArrivee, par };
}
