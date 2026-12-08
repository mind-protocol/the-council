// Le terrain hors les murs : forêts, fermes et bourgs autour de Port-Réal.
//
//   node outils/terrain.mjs            écrit donnees/terrain.json et met à jour les repères nommés de donnees/reperes.json
//   node outils/terrain.mjs --essai    calcule et contrôle, n'écrit rien
//
// Chaque élément a une existence dans les données, pas seulement dans le dessin : un identifiant, un `type`
// (`foret`, `ferme`, `bourg`), un `contour` (un anneau de points, mètres, x vers l'est, y vers le nord), un `centre`,
// le `secteur` où la table le range, et ses attributs de jeu. Pour savoir sur quoi se tient une troupe :
// `creerTerrain(elements)(x, y)` dans page/geo.js rend les éléments dont le contour contient le point.
//
// Aucun secteur existant n'est touché, ni son identifiant ni son contour. Le terrain est une couche de plus, posée
// par-dessus les secteurs. L'outil ajoute seulement le secteur `rive-sud` (la rive sud de la Néra n'en avait pas). Les éléments nommés deviennent aussi des repères (donnees/reperes.json, champ `terrain`) :
// après un nouvel export (outils/exporter.py récrit reperes.json), relancer cet outil.
//
// Les emplacements sont choisis à la main, sur ce que la carte dit déjà : les routes des portes (fond.json,
// region.routes), les rives (region.eau_polygones), le relief (region.relief), l'enceinte (secteurs.json, muraille).
// L'outil vérifie que rien ne tombe dans l'eau, dans la bande du défenseur ni sur une route, et s'arrête sinon.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dansPolygone, creerRattacheur, normaliserSecteur } from '../page/geo.js';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
const ESSAI = process.argv.includes('--essai');

const fond = lire('donnees/fond.json'), dSecteurs = lire('donnees/secteurs.json'), dReperes = lire('donnees/reperes.json');
const echelle = lire('echelles/ville.json');
const [X0, Y0, X1, Y1] = echelle.bornes;
const EAU = fond.region.eau_polygones, MUR = dSecteurs.muraille;
const GLACIS = 380;      // rien de boisé ni de bâti à moins de 380 m du rempart : la bande du défenseur (300 m) reste nue

// ---------------------------------------------------------------- géométrie
const enEau = (x, y) => EAU.some((p) => dansPolygone(x, y, p));
const distSeg = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
const distLigne = (x, y, pts, ferme = false) => {
  let d = Infinity;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distSeg(x, y, pts[i], pts[i + 1]));
  if (ferme && pts.length > 1) d = Math.min(d, distSeg(x, y, pts.at(-1), pts[0]));
  return d;
};
const distMur = (x, y) => (dansPolygone(x, y, MUR) ? 0 : distLigne(x, y, MUR, true));
const distEau = (x, y) => (enEau(x, y) ? 0 : Math.min(...EAU.map((p) => distLigne(x, y, p, true))));
const aire = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const arr = (v) => Math.round(v * 10) / 10;

// Une route de fond.json est une courbe (M … C …) : on l'échantillonne en points, tous les 25 m environ.
function echantillonner(d) {
  const n = d.match(/[MLC]|-?\d+(?:\.\d+)?/g), pts = [];
  let i = 0, cur = null;
  const lu = () => [Number(n[i++]), Number(n[i++])];
  let cmd = 'M';
  while (i < n.length) {
    if (/[MLC]/.test(n[i])) cmd = n[i++];
    if (cmd === 'M' || cmd === 'L') { cur = lu(); pts.push(cur); if (cmd === 'M') cmd = 'L'; }
    else {
      const a = cur, b = lu(), c = lu(), e = lu();
      const pas = Math.max(2, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]) + Math.hypot(e[0] - c[0], e[1] - c[1])) / 25));
      for (let k = 1; k <= pas; k++) {
        const t = k / pas, u = 1 - t;
        pts.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1]]);
      }
      cur = e;
    }
  }
  return pts;
}
const ROUTES = fond.region.routes.map((r) => ({ id: r.id, nom: r.nom, pts: echantillonner(r.d) }));
const distRoute = (x, y) => Math.min(...ROUTES.map((r) => distLigne(x, y, r.pts)));
// Le point d'une route le plus proche d'un point donné, et la direction de la route à cet endroit.
function surRoute(idRoute, x, y) {
  const r = ROUTES.find((q) => q.id === idRoute);
  let best = 0, d = Infinity;
  r.pts.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; best = i; } });
  const a = r.pts[Math.max(0, best - 2)], b = r.pts[Math.min(r.pts.length - 1, best + 2)];
  return { point: r.pts[best], angle: Math.atan2(b[1] - a[1], b[0] - a[0]), route: r };
}

// Un hasard reproductible par élément : relancer l'outil redonne exactement la même carte.
function hasard(graine) {
  let h = 2166136261;
  for (const c of graine) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Une tache boisée : un ovale au bord irrégulier. Chaque sommet qui tomberait dans l'eau, trop près du rempart
// ou sur une route est ramené vers le centre jusqu'à tenir.
function tache(id, cx, cy, rx, ry, angle = 0, { rive = 70, route = 55 } = {}) {
  const r = hasard(id), n = 22, ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const ca = Math.cos(angle), sa = Math.sin(angle), pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const bosse = 1 + 0.13 * Math.sin(2 * t + ph[0]) + 0.09 * Math.sin(3 * t + ph[1]) + 0.06 * Math.sin(5 * t + ph[2]);
    let f = bosse, x, y;
    for (let essai = 0; essai < 40; essai++) {
      const ex = Math.cos(t) * rx * f, ey = Math.sin(t) * ry * f;
      x = cx + ex * ca - ey * sa; y = cy + ex * sa + ey * ca;
      if (!enEau(x, y) && distEau(x, y) >= rive && distMur(x, y) >= GLACIS && distRoute(x, y) >= route) break;
      f *= 0.93;
    }
    pts.push([arr(x), arr(y)]);
  }
  return pts;
}
// La lisière du Bois-du-Roi : la rive sud de la Néra, de x0 à x1. Le bois vient jusqu'à `greve` mètres de l'eau
// et se prolonge au sud, hors de la carte.
function lisiere(x0, x1, greve = 90) {
  const nord = [];
  for (let x = x0; x <= x1 + 1; x += 150) {
    let y = Y0 - 400;      // on part du sud de la carte et l'on monte jusqu'à l'eau
    while (y < 600 && !enEau(x, y + 20)) y += 20;
    nord.push([x, arr(y - greve - 25 * Math.sin(x / 260))]);
  }
  return [[x0, Y0 - 400], ...nord, [x1, Y0 - 400]].map((p) => [arr(p[0]), arr(p[1])]);
}
function rectangle(cx, cy, w, h, angle) {
  const ca = Math.cos(angle), sa = Math.sin(angle);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [arr(cx + x * ca - y * sa), arr(cy + x * sa + y * ca)]);
}
const chemin = (pts) => 'M' + pts.map((p) => arr(p[0]) + ' ' + arr(p[1])).join('L') + 'Z';

// ---------------------------------------------------------------- les éléments, placés à la main
const elements = [];
const dessin = { bois: [], arbres: [], champs: [], sillons: [], haies: [], maisons: [], granges: [], places: [] };

// ---- les forêts : sur les hauteurs, et le Bois-du-Roi au sud de la Néra
const FORETS = [
  { id: 'bois-du-roi-couchant', nom: 'Le Bois-du-Roi, lisière du couchant', contour: lisiere(X0, 2050), couvert: 'dense', importance: 3,
    note: "La grande forêt royale, sur la rive sud de la Néra : elle se prolonge au sud, bien au-delà de la carte." },
  { id: 'bois-du-roi-levant', nom: 'Le Bois-du-Roi, lisière du levant', contour: lisiere(3050, 5300), couvert: 'dense', importance: 3,
    note: "La même forêt, à l'est de la clairière du Bac-du-Roi, jusqu'à l'estuaire." },
  { id: 'bois-corneille', nom: 'Le bois de la Corneille', contour: tache('bois-corneille', 4250, 5020, 560, 330, 0.25), couvert: 'dense', importance: 2,
    note: "Sur la croupe au nord-est, à l'ouest de la route de Rosby (30 à 40 m d'altitude)." },
  { id: 'bois-hautes-garennes', nom: 'Le bois des Hautes-Garennes', contour: tache('bois-hautes-garennes', 6080, 4900, 330, 250, -0.2), couvert: 'clair', importance: 2,
    note: "Le haut de la même croupe, entre la route de Rosby et la côte (jusqu'à 55 m)." },
  { id: 'bois-butte', nom: 'Le bois de la Butte', contour: tache('bois-butte', 720, 3620, 620, 290, 0.12), couvert: 'dense', importance: 2,
    note: "La butte au nord-ouest de la ville, à 900 m de la Vieille Porte (20 m d'altitude)." },
  { id: 'futaie-crete', nom: 'La futaie de la Crête', contour: tache('futaie-crete', -470, 1700, 230, 330, 0.05), couvert: 'clair', importance: 2,
    note: "La crête du couchant, entre la route du Lion et la route de la Rose (20 m)." },
  { id: 'saulaie-gue', nom: 'La saulaie du Gué', contour: tache('saulaie-gue', -950, 420, 520, 95, 0.08, { rive: 35 }), couvert: 'clair', importance: 2,
    note: "Saules et aulnes des prés bas, le long de la rive nord en amont." },
];
for (const f of FORETS) {
  const r = hasard(f.id + '/arbres'), xs = f.contour.map((p) => p[0]), ys = f.contour.map((p) => p[1]);
  const bx0 = Math.max(X0 - 100, Math.min(...xs)), bx1 = Math.min(X1 + 100, Math.max(...xs)), by0 = Math.min(...ys), by1 = Math.max(...ys);
  const pas = f.couvert === 'dense' ? 34 : 46, arbres = [];
  for (let y = by0; y <= by1; y += pas) for (let x = bx0; x <= bx1; x += pas) {
    const ax = x + (r() - 0.5) * pas * 0.9, ay = y + (r() - 0.5) * pas * 0.9, rayon = 9 + r() * 7;
    if (!dansPolygone(ax, ay, f.contour) || distLigne(ax, ay, f.contour, true) < rayon * 0.6) continue;
    const pts = []; for (let k = 0; k < 7; k++) { const t = (k / 7) * 6.283 + r(); pts.push([ax + Math.cos(t) * rayon * (0.85 + r() * 0.3), ay + Math.sin(t) * rayon * (0.85 + r() * 0.3)]); }
    arbres.push(chemin(pts));
  }
  dessin.bois.push(chemin(f.contour)); dessin.arbres.push(...arbres);
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length, cy = Math.max(Y0 + 60, ys.reduce((a, b) => a + b, 0) / ys.length);
  elements.push({ id: f.id, type: 'foret', nom: f.nom, centre: [arr(cx), arr(cy)], contour: f.contour, surface_ha: arr(aire(f.contour) / 10000),
    couvert: f.couvert, brule: true, importance: f.importance, note: f.note });
}

// ---- les fermes : le long des routes et de la rivière. Un clos de champs, un corps de ferme, du bétail, des vivres.
const FERMES = [
  { id: 'ferme-clos', nom: 'La ferme des Clos', x: 2520, y: 4080, w: 420, h: 300, angle: 0.15, betail: 90, vivres: 3, culture: 'cereale', note: "À l'ouest de la route royale, dans les clos de la porte des Dragons." },
  { id: 'grange-dimes', nom: 'La Grange-aux-Dîmes', x: 3830, y: 3950, w: 380, h: 320, angle: -0.2, betail: 40, vivres: 6, culture: 'cereale', note: "À l'est de la route royale : la grange où l'on serre le grain de la Couronne." },
  { id: 'metairie-saline', nom: 'La métairie de la Saline', x: 4310, y: 3340, w: 320, h: 240, angle: 0.35, betail: 60, vivres: 2, culture: 'pature', note: "Entre la route de Rosby et la grève, à 600 m de la porte de Fer." },
  { id: 'ferme-puits-blanc', nom: 'La ferme du Puits-Blanc', x: 1900, y: 3760, w: 400, h: 280, angle: -0.1, betail: 70, vivres: 3, culture: 'cereale', note: "Au pied du bois de la Butte, au nord de la Vieille Porte." },
  { id: 'ferme-rosiers', nom: 'La ferme des Rosiers', x: 90, y: 2420, w: 420, h: 280, angle: 0.08, betail: 50, vivres: 3, culture: 'verger', note: "Au nord de la route de la Rose : vergers et ruches." },
  { id: 'bergerie-lion', nom: 'La bergerie du Lion', x: -260, y: 820, w: 400, h: 260, angle: -0.12, betail: 220, vivres: 1, culture: 'pature', note: "Entre la route du Lion et la route du gué : moutons en pâture." },
  { id: 'moulin-gue', nom: 'Le moulin du Gué', x: 520, y: 800, w: 300, h: 220, angle: 0.1, betail: 20, vivres: 5, culture: 'cereale', note: "Sur la route du gué, à 1,3 km de la porte du Roi : meules et farine." },
  { id: 'ferme-crete', nom: 'La ferme de la Crête', x: -1300, y: 1760, w: 420, h: 300, angle: 0.2, betail: 80, vivres: 3, culture: 'cereale', note: "Au couchant, derrière la futaie de la Crête." },
  { id: 'essart-bac', nom: "L'essart du Bac", x: 2235, y: -1625, w: 290, h: 190, angle: 0.02, betail: 30, vivres: 1, culture: 'pature', note: "Une clairière défrichée dans le Bois-du-Roi, à côté du Bac-du-Roi." },
];
for (const f of FERMES) {
  const r = hasard(f.id), contour = rectangle(f.x, f.y, f.w, f.h, f.angle), ca = Math.cos(f.angle), sa = Math.sin(f.angle);
  const versMonde = (u, v) => [f.x + u * ca - v * sa, f.y + u * sa + v * ca];
  // des parcelles en lanières, avec leurs sillons
  const nb = 3 + Math.floor(r() * 2);
  for (let i = 0; i < nb; i++) {
    const u0 = -f.w / 2 + (f.w / nb) * i + 6, u1 = -f.w / 2 + (f.w / nb) * (i + 1) - 6;
    dessin.champs.push(chemin([versMonde(u0, -f.h / 2 + 6), versMonde(u1, -f.h / 2 + 6), versMonde(u1, f.h / 2 - 6), versMonde(u0, f.h / 2 - 6)]));
    if (f.culture !== 'pature') for (let v = -f.h / 2 + 22; v < f.h / 2 - 12; v += 26) { const a = versMonde(u0 + 8, v), b = versMonde(u1 - 8, v); dessin.sillons.push(`M${arr(a[0])} ${arr(a[1])}L${arr(b[0])} ${arr(b[1])}`); }
  }
  dessin.haies.push(chemin(contour));
  // le corps de ferme : un logis et deux granges autour d'une cour, dans un coin du clos
  const cu = (r() < 0.5 ? -1 : 1) * (f.w / 2 - 55), cv = (r() < 0.5 ? -1 : 1) * (f.h / 2 - 50);
  const bat = (u, v, w, h) => chemin([versMonde(cu + u - w / 2, cv + v - h / 2), versMonde(cu + u + w / 2, cv + v - h / 2), versMonde(cu + u + w / 2, cv + v + h / 2), versMonde(cu + u - w / 2, cv + v + h / 2)]);
  dessin.maisons.push(bat(0, 14, 26, 11)); dessin.granges.push(bat(-22, -10, 12, 28), bat(22, -10, 12, 24));
  const corps = versMonde(cu, cv);
  elements.push({ id: f.id, type: 'ferme', nom: f.nom, centre: [arr(corps[0]), arr(corps[1])], contour, surface_ha: arr(aire(contour) / 10000),
    culture: f.culture, betail: f.betail, vivres_jours_pour_1000: f.vivres, brule: true, importance: 1, note: f.note });
}

// ---- les bourgs : sur les routes des portes, et le bac de la rive sud. Deux rangs de maisons le long de la route.
const BOURGS = [
  { id: 'hauteborne', nom: 'Hauteborne', route: 'royale', x: 3216, y: 4344, long: 420, habitants: 380, relais: true, note: "Sur la route royale, à 1,3 km au nord de la porte des Dragons : le premier relais vers le nord." },
  { id: 'trois-ormes', nom: 'Les Trois-Ormes', route: 'rosby', x: 4680, y: 3720, long: 340, habitants: 260, relais: true, note: "Sur la route de Rosby, à 1,7 km de la porte de Fer." },
  { id: 'pas-de-la-rose', nom: 'Le Pas-de-la-Rose', route: 'rose', x: -912, y: 2184, long: 380, habitants: 300, relais: true, note: "Sur la route de la Rose, à 2 km de la porte des Dieux." },
  { id: 'vieux-gue', nom: 'Vieux-Gué', route: 'gue', x: -1080, y: 708, long: 320, habitants: 220, relais: true, note: "Sur la route du gué, à 3 km de la porte du Roi." },
  { id: 'croix-du-lion', nom: 'La Croix-du-Lion', route: 'lion', x: -1040, y: 1218, long: 300, habitants: 190, relais: true, note: "Sur la route du Lion, à 2 km de la porte du Lion : le dernier bourg avant les collines du couchant." },
  { id: 'haye-le-roi', nom: 'La Haye-le-Roi', route: 'royale', x: 3288, y: 5040, long: 320, habitants: 240, relais: true, note: "Sur la route royale, à 2 km au nord de la porte des Dragons : qui le tient voit venir tout ce qui descend du nord." },
  { id: 'les-garennes', nom: 'Les Garennes', route: 'rosby', x: 5280, y: 4800, long: 300, habitants: 170, relais: true, note: "Sur la route de Rosby, à 3 km de la porte de Fer, entre le bois de la Corneille et les Hautes-Garennes." },
  { id: 'port-aux-sels', nom: 'Port-aux-Sels', route: null, x: 5560, y: 4380, long: 260, angle: 0.59, habitants: 120, relais: false, note: "Un hameau de pêcheurs et de sauniers sur la baie, à trois kilomètres au nord-est de la ville : des barques, une grève où l'on peut débarquer sans quai." },
  { id: 'bac-du-roi', nom: 'Le Bac-du-Roi', route: null, x: 2560, y: -1480, long: 300, angle: 0.03, habitants: 140, relais: false, note: "Sur la rive sud de la Néra, face à la ville : le hameau des passeurs, dans une clairière du Bois-du-Roi." },
];
for (const b of BOURGS) {
  const r = hasard(b.id), sr = b.route ? surRoute(b.route, b.x, b.y) : null;
  const [cx, cy] = sr ? sr.point : [b.x, b.y], angle = sr ? sr.angle : b.angle || 0, ca = Math.cos(angle), sa = Math.sin(angle);
  const versMonde = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  let maisons = 0;
  for (const cote of [-1, 1]) for (const rang of [0, 1]) {
    for (let u = -b.long / 2 + 14; u < b.long / 2 - 10;) {
      const w = 11 + r() * 9, h = 8 + r() * 5, recul = 17 + rang * 26 + r() * 6;
      if (r() > (rang ? 0.45 : 0.86) || Math.abs(u) < 16) { u += w + 5; continue; }      // des trous, et la placette au milieu
      const c0 = versMonde(u + w / 2, cote * (recul + h / 2)), t = (r() - 0.5) * 0.18, cb = Math.cos(angle + t), sb = Math.sin(angle + t);
      const coin = (du, dv) => [c0[0] + du * cb - dv * sb, c0[1] + du * sb + dv * cb];
      (r() < 0.12 ? dessin.granges : dessin.maisons).push(chemin([coin(-w / 2, -h / 2), coin(w / 2, -h / 2), coin(w / 2, h / 2), coin(-w / 2, h / 2)]));
      maisons++; u += w + 3 + r() * 5;
    }
  }
  dessin.places.push(chemin([versMonde(-15, -13), versMonde(15, -13), versMonde(15, 13), versMonde(-15, 13)]));
  const contour = []; for (let k = 0; k < 14; k++) { const t = (k / 14) * 6.283; contour.push(versMonde(Math.cos(t) * (b.long / 2 + 18), Math.sin(t) * 78).map(arr)); }
  elements.push({ id: b.id, type: 'bourg', nom: b.nom, centre: [arr(cx), arr(cy)], contour, surface_ha: arr(aire(contour) / 10000),
    route: b.route, habitants: b.habitants, maisons, point_eau: true, relais: b.relais, barricades: true, brule: true, importance: 3, note: b.note });
}

// ---------------------------------------------------------------- le secteur de la rive sud
// La rive sud de la Néra n'avait aucun secteur de terre : tout ce qu'on y posait était rattaché, à tort, à la plaine
// du couchant ou au port. On l'ajoute ici : un polygone qui suit la rive (10 m en retrait de l'eau) et descend sous
// le bord de la carte. Il est écrit dans donnees/secteurs.json avec la marque `ajoute_par`, sans toucher aux autres.
const RIVE_SUD = (() => {
  const nord = [];
  for (let x = X0 - 200; x <= 5700; x += 100) {
    let y = Y0 - 400;
    while (y < 600 && !enEau(x, y + 10)) y += 10;
    if (y > Y0 - 390) nord.push([x, y - 10]);
  }
  const contour = [[nord[0][0], Y0 - 400], ...nord, [nord.at(-1)[0], Y0 - 400]].map((p) => [arr(p[0]), arr(p[1])]);
  const dansLaCarte = contour.map((p) => [Math.max(X0, Math.min(X1, p[0])), Math.max(Y0, p[1])]);
  return { id: 'rive-sud', nom: 'La rive sud de la Néra', dedans: false, centre: [2400, -1560], altitude_m: 5, batiments: 0, contour,
    surface_ha: arr(aire(dansLaCarte) / 10000), nature: 'campagne', part_bois: 0.8, part_riche: 0, feu_mod: 1, richesse: 0, notables: {}, reperes: [],
    etat: { feu: 0, colere: 0, contre: null, tenu_par: null }, ajoute_par: 'outils/terrain.mjs' };
})();
const LIENS_RIVE_SUD = [
  { de: 'rive-sud', vers: 'nera-amont', par: 'eau', distance_m: 1300, denivele_m: -5, ajoute_par: 'outils/terrain.mjs' },
  { de: 'rive-sud', vers: 'embouchure', par: 'eau', distance_m: 3200, denivele_m: -5, ajoute_par: 'outils/terrain.mjs' },
];
const secteursDeBase = dSecteurs.secteurs.filter((s) => s.ajoute_par !== 'outils/terrain.mjs');
const liensDeBase = (dSecteurs.liens || []).filter((l) => l.ajoute_par !== 'outils/terrain.mjs');
dSecteurs.secteurs = [...secteursDeBase, RIVE_SUD];
dSecteurs.liens = [...liensDeBase, ...LIENS_RIVE_SUD];

// ---------------------------------------------------------------- le secteur de chaque élément
const reperesDeBase = (dReperes.reperes || []).filter((r) => !r.terrain);
const rattacher = creerRattacheur({ secteurs: dSecteurs.secteurs.map(normaliserSecteur), reperes: reperesDeBase, anneau: fond.rempart?.anneau || null, eau: EAU, unite: 'm' });
const secteurDe = new Map(dSecteurs.secteurs.map((s) => [s.id, s]));
for (const e of elements) {
  const l = rattacher(e.centre[0], e.centre[1]), s = secteurDe.get(l.secteur?.id);
  // la table range tout point hors de la ville dans le secteur le plus proche : on dit s'il y est vraiment
  const dedans = !!s && (s.contour ? dansPolygone(e.centre[0], e.centre[1], s.contour) : Math.hypot(e.centre[0] - s.centre[0], e.centre[1] - s.centre[1]) <= s.rayon_m);
  e.secteur = l.secteur?.id || null;
  e.dans_le_secteur = dedans;
  if (!dedans) e.secteur_note = 'Hors du disque du secteur : la table le rattache au secteur le plus proche.';
  e.lieu = l.texte;
}

// ---------------------------------------------------------------- contrôles : on s'arrête plutôt que d'écrire une carte fausse
const fautes = [];
for (const e of elements) {
  const dansCarte = (p) => p[1] >= Y0 && p[1] <= Y1 && p[0] >= X0 && p[0] <= X1;
  const sommets = e.contour.filter(dansCarte);
  if (enEau(...e.centre)) fautes.push(`${e.id} : centre dans l'eau`);
  for (const p of sommets) {
    if (enEau(p[0], p[1])) fautes.push(`${e.id} : sommet dans l'eau (${p})`);
    if (distMur(p[0], p[1]) < GLACIS) fautes.push(`${e.id} : sommet à ${Math.round(distMur(p[0], p[1]))} m du rempart (${p})`);
  }
  if (e.type === 'foret' && sommets.some((p) => distRoute(p[0], p[1]) < 40)) fautes.push(`${e.id} : le bois mord sur une route`);
  if (e.type !== 'bourg' && ROUTES.some((r) => r.pts.some((p) => dansPolygone(p[0], p[1], e.contour)))) fautes.push(`${e.id} : une route le traverse`);
}
for (let i = 0; i < elements.length; i++) for (let j = i + 1; j < elements.length; j++) {
  const a = elements[i], b = elements[j];
  if (a.contour.some((p) => dansPolygone(p[0], p[1], b.contour)) || b.contour.some((p) => dansPolygone(p[0], p[1], a.contour))) fautes.push(`${a.id} et ${b.id} se chevauchent`);
}
if (new Set(elements.map((e) => e.id)).size !== elements.length) fautes.push('identifiants en double');
if (RIVE_SUD.contour.some((p) => enEau(p[0], p[1]))) fautes.push("rive-sud : un sommet du secteur est dans l'eau");
const dejaPris = new Set([...dSecteurs.secteurs.map((s) => s.id), ...reperesDeBase.map((r) => r.id).filter(Boolean)]);
for (const e of elements) if (dejaPris.has(e.id)) fautes.push(`${e.id} : identifiant déjà pris par un secteur ou un repère`);

for (const e of elements) console.log(`${e.type.padEnd(6)} ${e.id.padEnd(22)} ${String(e.surface_ha).padStart(6)} ha  ${String(e.secteur).padEnd(22)} ${e.dans_le_secteur ? 'dedans' : 'proche'}  ${e.nom}`);
if (fautes.length) { console.error('\nFAUTES :\n- ' + [...new Set(fautes)].join('\n- ')); process.exit(1); }

// ---------------------------------------------------------------- écriture
const sortie = {
  _lisez_moi: [
    "LE TERRAIN HORS LES MURS : forêts, fermes et bourgs autour de Port-Réal. Engendré par outils/terrain.mjs : ne pas retoucher à la main, changer les emplacements dans l'outil et le relancer.",
    "Repère de la carte : mètres, x vers l'est, y vers le nord. `contour` : un anneau de points [x, y] ; `centre` : le point où se pose le nom (le corps de ferme, la placette du bourg).",
    "Une troupe est SUR un élément quand son point est dans le contour : creerTerrain(elements)(x, y) dans page/geo.js rend la liste des éléments qui le contiennent (vide en rase campagne).",
    "`secteur` : le secteur où la table range le centre (donnees/secteurs.json, inchangé). `dans_le_secteur` : faux quand le centre est hors du disque de ce secteur — la table rattache alors au plus proche ; la rive sud de la Néra n'a aucun secteur de terre.",
    "Les chiffres de jeu (habitants, bétail, vivres) sont des valeurs de départ inventées pour ce jeu, à régler dans le livret. L'état qui change en partie (brûlé, réquisitionné, barricadé) n'est pas ici : il va dans la vérité de la partie.",
    "Le dessin (bois, arbres, clos, maisons) est à part, dans donnees/terrain-dessin.json, pour que ce fichier-ci reste court.",
    "Le secteur `rive-sud` de donnees/secteurs.json est ajouté par le même outil (marque `ajoute_par`).",
  ],
  emprise: echelle.bornes,
  glacis_m: GLACIS,
  types: {
    foret: { nom: 'Forêt', champs: { couvert: 'dense | clair', brule: 'peut brûler' } },
    ferme: { nom: 'Ferme', champs: { culture: 'cereale | pature | verger', betail: 'têtes de bétail', vivres_jours_pour_1000: "jours de vivres pour mille hommes, à réquisitionner ou à brûler", brule: 'peut brûler' } },
    bourg: { nom: 'Bourg', champs: { habitants: 'habitants', maisons: 'maisons dessinées', route: "la route qui le traverse (id de fond.json, region.routes)", point_eau: "un puits ou une fontaine", relais: 'relais de messagers', barricades: 'se barricade comme un faubourg', brule: 'peut brûler' } },
  },
  elements,
};
const sortieDessin = {
  _lisez_moi: "Les tracés du terrain hors les murs, peints par page/carte.js. Engendré par outils/terrain.mjs en même temps que donnees/terrain.json (les données de jeu) : ne pas retoucher à la main.",
  dessin: Object.fromEntries(Object.entries(dessin).map(([k, v]) => [k, v.join('')])),
};
const nouveauxReperes = elements.filter((e) => e.nom).map((e) => ({ nom: e.nom, x: e.centre[0], y: e.centre[1], genre: e.type === 'foret' ? 'bois' : e.type, importance: e.importance, id: e.id, terrain: e.id }));
console.log(`\n${elements.length} éléments (${elements.filter((e) => e.type === 'foret').length} forêts, ${elements.filter((e) => e.type === 'ferme').length} fermes, ${elements.filter((e) => e.type === 'bourg').length} bourgs), ${nouveauxReperes.length} repères, ${dessin.arbres.length} arbres, ${dessin.maisons.length + dessin.granges.length} bâtiments.`);
if (ESSAI) { console.log("Essai : rien n'est écrit."); process.exit(0); }
fs.writeFileSync(abs('donnees/terrain.json'), JSON.stringify(sortie, null, 1));
fs.writeFileSync(abs('donnees/terrain-dessin.json'), JSON.stringify(sortieDessin));
fs.writeFileSync(abs('donnees/secteurs.json'), JSON.stringify(dSecteurs, null, 1));
fs.writeFileSync(abs('donnees/reperes.json'), JSON.stringify({ ...dReperes, reperes: [...reperesDeBase, ...nouveauxReperes] }));
console.log('Écrit : donnees/terrain.json, donnees/terrain-dessin.json, donnees/reperes.json (repères de terrain remplacés), donnees/secteurs.json (secteur rive-sud ajouté ou remplacé, les autres inchangés).');
