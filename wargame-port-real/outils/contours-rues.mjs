// Recale le contour des quartiers (donnees/secteurs.json) sur le tracé des rues (donnees/rues.json).
//
//   node outils/contours-rues.mjs            calcule, contrôle, écrit
//   node outils/contours-rues.mjs --essai    calcule et contrôle sans rien écrire
//   node outils/contours-rues.mjs --retour   remet les contours d'origine (les polygones bruts)
//
// Les polygones d'origine n'ont que cinq à dix sommets et coupent droit à travers les pâtés de maisons. Ici, chaque
// limite entre deux quartiers suit la rue la plus directe d'un sommet à l'autre : on cherche dans le graphe des rues le
// chemin le plus court qui reste près de la ligne droite, en préférant les artères et les rues aux ruelles. Les bords
// qui ne touchent qu'un seul quartier (la muraille, la rive) ne bougent pas. Une limite est calculée une seule fois et
// sert aux deux quartiers qu'elle sépare : pas de trou ni de recouvrement entre voisins.
// Le polygone d'origine est gardé dans `contour_brut` : le script repart toujours de lui, on peut le relancer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const essai = process.argv.includes('--essai'), retour = process.argv.includes('--retour');
const brutTexte = fs.readFileSync(abs('donnees', 'secteurs.json'), 'utf8');
const S = JSON.parse(brutTexte);
const polys = S.secteurs.filter((s) => Array.isArray(s.contour_brut || s.contour) && (s.contour_brut || s.contour).length > 3);

if (retour) {
  const aireDe = (c) => { let a = 0; for (let i = 0, j = c.length - 1; i < c.length; j = i++) a += c[j][0] * c[i][1] - c[i][0] * c[j][1]; return Math.abs(a) / 2; };
  for (const s of polys) if (s.contour_brut) { s.contour = s.contour_brut; delete s.contour_brut; s.surface_ha = s.surface_brute_ha ?? Math.round(aireDe(s.contour) / 1000) / 10; delete s.surface_brute_ha; }
  S._lisez_moi = S._lisez_moi.filter((l) => !l.startsWith('Les contours suivent'));
  fs.writeFileSync(abs('donnees', 'secteurs.json'), JSON.stringify(S, null, 1) + '\n');
  console.log('Contours d\'origine remis.');
  process.exit(0);
}

// ---- le graphe des rues
const G = JSON.parse(fs.readFileSync(abs('donnees', 'rues.json'), 'utf8'));
const N = G.xy.length / 2, X = (i) => G.xy[2 * i], Y = (i) => G.xy[2 * i + 1];
const POIDS = { artere: 0.55, rue: 1, quai: 0.8, ruelle: 1.7, escalier: 3, abord: 2.2 };
const voisins = Array.from({ length: N }, () => []);
for (let i = 0; i < G.aretes.length; i += 5) {
  const a = G.aretes[i], b = G.aretes[i + 1], l = G.aretes[i + 2], w = POIDS[G.genres[G.aretes[i + 3]]] ?? 1.5;
  voisins[a].push([b, l, w]); voisins[b].push([a, l, w]);
}
const PAS = 60, grille = new Map(), cle = (x, y) => Math.floor(x / PAS) + ':' + Math.floor(y / PAS);
for (let i = 0; i < N; i++) { if (!voisins[i].length) continue; const k = cle(X(i), Y(i)); if (!grille.has(k)) grille.set(k, []); grille.get(k).push(i); }
// le nœud où poser un sommet : un vrai carrefour de rues s'il y en a un tout près, sinon le nœud le plus proche
function noeudPres(x, y) {
  let mieux = -1, dm = Infinity;
  for (let r = 1; r <= 6 && mieux < 0; r++) {
    for (let gx = -r; gx <= r; gx++) for (let gy = -r; gy <= r; gy++) {
      for (const i of grille.get((Math.floor(x / PAS) + gx) + ':' + (Math.floor(y / PAS) + gy)) || []) {
        const d = Math.hypot(X(i) - x, Y(i) - y), carrefour = voisins[i].length >= 3 && voisins[i].some((v) => v[2] <= 1);
        const note = d * (carrefour ? 0.7 : 1);
        if (note < dm) { dm = note; mieux = i; }
      }
    }
  }
  return mieux;
}
const distSegment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
// le chemin de rues de `de` à `vers` qui colle à la droite A–B (tas binaire, couloir autour de la droite)
function chemin(de, vers, A, B, serre = 1, cote = 0) {      // cote : +1 ou -1 pour tenir le tracé d'un seul côté de la droite
  const vx = B[0] - A[0], vy = B[1] - A[1], lv = Math.hypot(vx, vy) || 1;
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), couloir = Math.max(160, 0.45 * L), ecart = Math.max(28, 0.05 * L) * serre;
  const cout = new Map([[de, 0]]), avant = new Map(), tas = [[0, de]];
  const pousser = (e) => { tas.push(e); let i = tas.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const tirer = () => {
    const t = tas[0], f = tas.pop();
    if (tas.length) { tas[0] = f; let i = 0; for (;;) { const g = 2 * i + 1, d = g + 1; let m = i; if (g < tas.length && tas[g][0] < tas[m][0]) m = g; if (d < tas.length && tas[d][0] < tas[m][0]) m = d; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } }
    return t;
  };
  while (tas.length) {
    const [c, u] = tirer();
    if (u === vers) break;
    if (c > (cout.get(u) ?? Infinity)) continue;
    for (const [v, l, w] of voisins[u]) {
      const d = distSegment((X(u) + X(v)) / 2, (Y(u) + Y(v)) / 2, A[0], A[1], B[0], B[1]);
      if (d > couloir) continue;
      const mx = (X(u) + X(v)) / 2, my = (Y(u) + Y(v)) / 2, signe = (vx * (my - A[1]) - vy * (mx - A[0])) / lv;
      const n = c + l * w * (1 + (d / ecart) ** 2) * (cote && signe * cote < -6 ? 30 : 1);
      if (n < (cout.get(v) ?? Infinity)) { cout.set(v, n); avant.set(v, u); pousser([n, v]); }
    }
  }
  if (!cout.has(vers)) return null;
  const pts = [];
  for (let u = vers; u !== undefined; u = avant.get(u)) pts.push([X(u), Y(u)]);
  return pts.reverse();
}
// on allège un tracé sans le déformer (Douglas-Peucker)
function alleger(pts, tol = 5) {
  if (pts.length < 3) return pts;
  const garde = new Array(pts.length).fill(false); garde[0] = garde[pts.length - 1] = true;
  const pile = [[0, pts.length - 1]];
  while (pile.length) {
    const [a, b] = pile.pop(); let im = -1, dm = tol;
    for (let i = a + 1; i < b; i++) { const d = distSegment(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > dm) { dm = d; im = i; } }
    if (im > 0) { garde[im] = true; pile.push([a, im], [im, b]); }
  }
  return pts.filter((_, i) => garde[i]);
}

// ---- les sommets et les limites des polygones d'origine
const K = (p) => p[0] + ',' + p[1];
const bruts = new Map(polys.map((s) => { const c = s.contour_brut || s.contour; return [s.id, K(c[0]) === K(c[c.length - 1]) ? c.slice(0, -1) : c.slice()]; }));
const usage = new Map();      // limite (sans sens) -> quartiers qui la portent
for (const [id, c] of bruts) for (let i = 0; i < c.length; i++) { const k = [K(c[i]), K(c[(i + 1) % c.length])].sort().join('|'); usage.set(k, [...(usage.get(k) || []), id]); }
const fixes = new Set();      // sommets d'un bord extérieur (muraille, rive) : ils ne bougent pas
for (const [k, ids] of usage) if (ids.length === 1) for (const s of k.split('|')) fixes.add(s);
const pose = new Map();       // sommet intérieur -> le nœud de rue où il se pose
const noeudDe = (p) => { const k = K(p); if (!pose.has(k)) pose.set(k, noeudPres(p[0], p[1])); return pose.get(k); };
// Les ancres : ce qui ne doit pas changer de quartier quand une limite bouge — les repères de la carte, le centre de
// chaque quartier, l'enceinte du château et la place de chaque pion (lue ici sans rien en montrer).
const dansPoly = (x, y, c) => { let d = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const [xi, yi] = c[i], [xj, yj] = c[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
const lireOuNul = (...p) => { try { return JSON.parse(fs.readFileSync(abs(...p), 'utf8')); } catch { return null; } };
const ancres = [];
{ const R = lireOuNul('donnees', 'reperes.json'); for (const r of R?.reperes || R?.lieux || []) if (r.x != null) ancres.push([r.x, r.y]);
  for (const q of S.secteurs) if (Array.isArray(q.centre)) ancres.push(q.centre);
  const P = lireOuNul('donnees', 'donjon.json'); if (P?.monde) for (const [x, y] of P.enceinte_poly || []) ancres.push([P.monde.origine[0] + P.monde.echelle * x, P.monde.origine[1] - P.monde.echelle * y]);
  for (const p of lireOuNul('etat', 'verite.json')?.pions || []) if (p.x != null) ancres.push([p.x, p.y]); }
// une limite déplacée fait changer de quartier ce qui se trouve entre l'ancienne droite et le nouveau tracé
// (une ancre posée sur la limite même, à moins de 8 m, n'a pas de côté : elle ne compte pas)
const genes = (pts, A, B) => { const lentille = [A, ...pts, B]; return ancres.filter(([x, y]) => distSegment(x, y, A[0], A[1], B[0], B[1]) > 8 && dansPoly(x, y, lentille)).length; };
// (le contrôle se fait sur le tracé définitif, allégé et arrondi : un carrefour posé sur la rue suivie a ainsi un côté net)
const traces = new Map();     // limite partagée -> tracé de A vers B (A, B dans l'ordre de la clé)
let droites = 0, resserrees = 0, gardees = 0;
for (const [k, ids] of usage) {
  if (ids.length < 2) continue;
  const [A, B] = k.split('|').map((t) => t.split(',').map(Number));
  const na = noeudDe(A), nb = noeudDe(B);
  let pts = null;
  const fini = (t) => alleger(t).map((p) => [Math.round(p[0]), Math.round(p[1])]);
  // le tracé libre d'abord ; s'il fait changer une ancre de quartier, on le tient d'un côté de la droite, puis de l'autre
  if (na >= 0 && nb >= 0 && na !== nb) for (const [serre, cote] of [[1, 0], [1, 1], [1, -1], [0.4, 1], [0.4, -1]]) {
    const t = chemin(na, nb, A, B, serre, cote);
    if (!t) continue;
    const f = fini(t);
    if (!genes(f, A, B)) { pts = f; if (cote) resserrees++; break; }
  }
  if (!pts) {      // pas de chemin, ou aucun qui respecte les ancres : la limite reste droite, à sa place d'origine
    droites++; pts = [];
  }
  pts = alleger(pts);
  pts.unshift(A); pts.push(B);      // les sommets gardent leur place : la limite part du sommet, rejoint la rue la plus proche et la suit
  traces.set(k, pts.map((p) => [Math.round(p[0]), Math.round(p[1])]));
}

// ---- les nouveaux contours
const aire = (c) => { let a = 0; for (let i = 0, j = c.length - 1; i < c.length; j = i++) a += c[j][0] * c[i][1] - c[i][0] * c[j][1]; return Math.abs(a) / 2; };
const dedans = (x, y, c) => { let d = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const [xi, yi] = c[i], [xj, yj] = c[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
const neufs = new Map();
for (const [id, c] of bruts) {
  const out = [];
  for (let i = 0; i < c.length; i++) {
    const A = c[i], B = c[(i + 1) % c.length], k = [K(A), K(B)].sort().join('|'), t = traces.get(k);
    let seg = t ? (k.startsWith(K(A) + '|') ? t : [...t].reverse()) : [A, B];
    for (const p of seg) if (!out.length || K(out[out.length - 1]) !== K(p)) out.push(p);
  }
  if (out.length > 1 && K(out[0]) === K(out[out.length - 1])) out.pop();
  out.push(out[0]);
  neufs.set(id, out);
}

// ---- le contrôle : chaque point de la ville doit rester dans un quartier et un seul
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
for (const c of bruts.values()) for (const [x, y] of c) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
let total = 0, change = 0, vide = 0, double = 0;
for (let x = x0 + 12; x < x1; x += 25) for (let y = y0 + 12; y < y1; y += 25) {
  const avant = [...bruts].filter(([, c]) => dedans(x, y, c)).map(([id]) => id);
  if (!avant.length) continue;
  total++;
  const apres = [...neufs].filter(([, c]) => dedans(x, y, c)).map(([id]) => id);
  if (!apres.length) vide++; else if (apres.length > 1) double++; else if (apres[0] !== avant[0]) change++;
}
console.log(`${polys.length} quartiers, ${traces.size} limites entre quartiers : ${traces.size - droites - gardees} suivent les rues (dont ${resserrees} tenues d'un côté pour ne déplacer aucune ancre), ${droites + gardees} restées droites, ${[...usage.values()].filter((v) => v.length === 1).length} bords extérieurs inchangés.`);
console.log(`Contrôle sur ${total} points de la ville : ${change} changent de quartier (${(100 * change / total).toFixed(1)} %), ${vide} sans quartier, ${double} dans deux quartiers.`);
{ const surLimite = ([x, y]) => [...bruts.values()].some((c) => c.some((p, i) => distSegment(x, y, p[0], p[1], c[(i + 1) % c.length][0], c[(i + 1) % c.length][1]) <= 8));
  const nettes = ancres.filter((a) => !surLimite(a));
  const ou = (x, y, M) => [...M].filter(([, c]) => dansPoly(x, y, c)).map(([id]) => id).join('+');
  console.log(`Ancres (repères, centres, château, pions) : ${nettes.filter(([x, y]) => ou(x, y, bruts) !== ou(x, y, neufs)).length} sur ${nettes.length} changent de quartier (${ancres.length - nettes.length} autres sont posées sur une limite).`); }
for (const s of polys) { const a = aire(bruts.get(s.id)), b = aire(neufs.get(s.id)); console.log(`  ${s.id.padEnd(18)} ${String(bruts.get(s.id).length).padStart(2)} -> ${String(neufs.get(s.id).length - 1).padStart(3)} sommets, surface ${(a / 1e4).toFixed(1)} -> ${(b / 1e4).toFixed(1)} ha (${b >= a ? '+' : ''}${(100 * (b - a) / a).toFixed(0)} %)`); }

if (essai) { console.log('Essai : rien écrit.'); process.exit(0); }
if (!polys.some((s) => s.contour_brut)) fs.writeFileSync(abs('donnees', 'secteurs.avant-rues.json'), brutTexte);      // la copie de l'original, une seule fois
for (const s of polys) { if (!s.contour_brut) { s.contour_brut = s.contour; s.surface_brute_ha = s.surface_ha; } s.contour = neufs.get(s.id); s.surface_ha = Math.round(aire(s.contour) / 1000) / 10; }
S._lisez_moi = [...S._lisez_moi.filter((l) => !l.startsWith('Les contours suivent')), 'Les contours suivent les rues : recalés par outils/contours-rues.mjs à partir de `contour_brut` (le polygone d\'origine).'];
fs.writeFileSync(abs('donnees', 'secteurs.json'), JSON.stringify(S, null, 1) + '\n');
console.log('Écrit : donnees/secteurs.json (copie de l\'ancien : donnees/secteurs.avant-rues.json).');
