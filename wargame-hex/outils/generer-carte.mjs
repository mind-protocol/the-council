// Engendre carte.json : le plateau en hexagones, tiré des données de wargame-port-real (secteurs, rempart, eau, portes).
// node outils/generer-carte.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ICI, '..', '..', 'wargame-port-real', 'donnees');
const lire = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
const secteurs = lire('secteurs.json').secteurs, fond = lire('fond.json'), reperes = lire('reperes.json').reperes;

const R = 235;                                   // rayon d'un hexagone (du centre à un sommet), en mètres
const BORNES = [150, -500, 6100, 4000];           // x min, y min, x max, y max
const dans = (p, poly) => { let d = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) d = !d; } return d; };
const distSegment = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const anneau = fond.rempart.anneau;
const distRempart = (p) => Math.min(...anneau.map((a, i) => distSegment(p, a, anneau[(i + 1) % anneau.length])));
const eaux = fond.region.eau_polygones.map((e) => (Array.isArray(e[0]) ? e : e.points || e.contour));
const contourDe = (s) => (s.contour ? (Array.isArray(s.contour[0][0]) ? s.contour[0] : s.contour) : null);

// grille « pointe en haut », coordonnées axiales (q, r)
const centre = (q, r) => [BORNES[0] + R * Math.sqrt(3) * (q + r / 2), BORNES[1] + R * 1.5 * r];
const hexs = [];
for (let r = 0; centre(0, r)[1] <= BORNES[3]; r++) for (let q = -Math.floor(r / 2); ; q++) {
  const [x, y] = centre(q, r);
  if (x > BORNES[2]) break;
  const p = [x, y];
  const dedans = dans(p, anneau), dr = distRempart(p);
  const sect = secteurs.find((s) => contourDe(s) && dans(p, contourDe(s)))
    || secteurs.filter((s) => !contourDe(s) || !dedans).sort((a, b) => Math.hypot(a.centre[0] - x, a.centre[1] - y) - Math.hypot(b.centre[0] - x, b.centre[1] - y))[0];
  let terrain;
  if (dr < R * 0.87) terrain = 'rempart';
  else if (dedans) terrain = sect?.nature === 'chateau' ? 'chateau' : 'ville';
  else if (eaux.some((e) => dans(p, e))) terrain = 'eau';
  else terrain = 'campagne';
  hexs.push({ q, r, x: Math.round(x), y: Math.round(y), terrain, secteur: terrain === 'eau' || !sect ? null : sect.id, nom: sect?.nom || '' });
}
const cle = (q, r) => q + ',' + r;
const index = new Map(hexs.map((h) => [cle(h.q, h.r), h]));
const VOISINS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const voisins = (h) => VOISINS.map(([dq, dr]) => index.get(cle(h.q + dq, h.r + dr))).filter(Boolean);

// les portes : l'hexagone de rempart le plus proche de chaque porte
for (const p of reperes.filter((x) => x.genre === 'porte')) {
  const h = hexs.filter((x) => x.terrain === 'rempart').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  h.terrain = 'porte'; h.nom = p.nom; h.porte = p.id || p.nom;
}
// le château : trois cases closes autour du Donjon Rouge, une porte sur une seule arête, tournée vers la ville
const donjon = reperes.find((x) => x.genre === 'donjon');
for (const h of hexs) if (h.terrain === 'chateau') h.terrain = 'ville';
const villes = hexs.filter((x) => x.terrain === 'ville');
const cx = villes.reduce((t, h) => t + h.x, 0) / villes.length, cy = villes.reduce((t, h) => t + h.y, 0) / villes.length;
const loin = (h) => Math.hypot(h.x - cx, h.y - cy), adj = (u, v) => voisins(u).includes(v);
const hd = [...villes].sort((u, v) => Math.hypot(u.x - donjon.x, u.y - donjon.y) - Math.hypot(v.x - donjon.x, v.y - donjon.y))[0];
const vv = voisins(hd).filter((v) => v.terrain === 'ville');
let paire = null;
for (const u of vv) for (const v of vv) if (u !== v && adj(u, v) && (!paire || loin(u) + loin(v) > loin(paire[0]) + loin(paire[1]))) paire = [u, v];
const chateau = [hd, ...paire];
for (const h of chateau) { h.terrain = 'chateau'; h.nom = 'Le Donjon Rouge'; }
let arete = null;
for (const c of chateau) for (const v of voisins(c)) if (v.terrain === 'ville' && (!arete || loin(v) < loin(arete[1]))) arete = [c, v];
const coeur = [...chateau].sort((u, v) => Math.hypot(v.x - arete[1].x, v.y - arete[1].y) - Math.hypot(u.x - arete[1].x, u.y - arete[1].y))[0];
coeur.objectif = true;
const donjonJson = { hexs: chateau.map((h) => cle(h.q, h.r)), porte: arete.map((h) => cle(h.q, h.r)), coeur: cle(coeur.q, coeur.r) };

// contrôle : le rempart est-il étanche ? On part du bord de la carte sans passer par rempart ni porte.
const vus = new Set(), file = hexs.filter((h) => voisins(h).length < 6 && h.terrain !== 'rempart' && h.terrain !== 'porte');
for (const h of file) vus.add(h);
while (file.length) for (const v of voisins(file.pop())) if (!vus.has(v) && v.terrain !== 'rempart' && v.terrain !== 'porte') { vus.add(v); file.push(v); }
const fuite = hexs.filter((h) => (h.terrain === 'ville' || h.terrain === 'chateau') && vus.has(h));
for (const h of hexs) h.dedans = (h.terrain === 'ville' || h.terrain === 'chateau') && !vus.has(h);
// ce qui est hors les murs mais pris pour de la ville par le tracé devient campagne
for (const h of fuite) if (!dans([h.x, h.y], anneau)) h.terrain = 'campagne';

fs.writeFileSync(path.join(ICI, '..', 'carte.json'), JSON.stringify({ _lisez_moi: 'Engendré par outils/generer-carte.mjs. Hexagones « pointe en haut », coordonnées axiales q, r ; x, y en mètres (y vers le nord).', rayon: R, donjon: donjonJson, hexs }, null, 0).replace(/\},\{/g, '},\n{') + '\n');
const compte = {}; for (const h of hexs) compte[h.terrain] = (compte[h.terrain] || 0) + 1;
console.log(hexs.length, 'hexagones', compte, JSON.stringify(donjonJson), 'fuites', fuite.filter((h) => h.terrain !== 'campagne').length);
const L = { ville: '.', rempart: '#', porte: 'P', eau: '~', campagne: ' ', chateau: 'D' };
const rmax = Math.max(...hexs.map((h) => h.r));
for (let r = rmax; r >= 0; r--) console.log((r % 2 ? ' ' : '') + hexs.filter((h) => h.r === r).map((h) => L[h.terrain]).join(' '));
