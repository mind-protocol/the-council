// Les routes de vol toutes faites (donnees/routes-de-vol.json) : un siège tenu par l'IA ne dessine pas de route sur la
// carte, il en choisit une par son nom. Ici : lire la liste, et bâtir la route d'un dragon à partir de l'une d'elles.
//
//   import { lireRoutes, routePour } from './routes-vol.mjs';
//   const R = lireRoutes(racine);                        // [{ id, nom, dit, points }]
//   const { points, altitudes } = routePour(R[0], { x, y }, 'haut');   // à passer tel quel à vol.mjs, calculerVol
//
// La route d'un dragon : d'où il est → le bout de la passe le plus proche → la passe → retour d'où il est parti.
// L'aller et le retour se font de haut ; la passe à l'altitude demandée.

import fs from 'node:fs';
import path from 'node:path';

/** Les routes toutes faites, ou [] si le fichier manque ou ne se lit pas. */
export function lireRoutes(racine) {
  try {
    const o = JSON.parse(fs.readFileSync(path.join(racine, 'donnees', 'routes-de-vol.json'), 'utf8'));
    return (o.routes || []).filter((r) => r && r.id && Array.isArray(r.points) && r.points.length >= 1);
  } catch { return []; }
}

const simple = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
/** La route que ce mot désigne : son identifiant, son nom, ou l'un sans accents ni tirets. null si aucune. */
export function trouverRoute(routes, mot) {
  const m = simple(mot);
  if (!m) return null;
  return routes.find((r) => r.id === mot) || routes.find((r) => simple(r.id) === m || simple(r.nom) === m) || null;
}

/** Les points et les altitudes par tronçon du vol de ce dragon le long de cette route. */
export function routePour(route, depart, altitude = 'haut') {
  const d = (p) => Math.hypot(p[0] - depart.x, p[1] - depart.y);
  const passe = route.points.map((p) => [Math.round(p[0]), Math.round(p[1])]);
  if (passe.length > 1 && d(passe[passe.length - 1]) < d(passe[0])) passe.reverse();
  const chez = [Math.round(depart.x), Math.round(depart.y)];
  const points = [chez, ...passe, chez];
  const alt = altitude === 'bas' ? 'bas' : 'haut';
  // tronçons : l'aller (haut), la passe (altitude demandée), le retour (haut)
  const altitudes = points.slice(1).map((_, i) => (i === 0 || i === points.length - 2 ? 'haut' : alt));
  return { points, altitudes };
}
