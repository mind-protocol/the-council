// Les tours nommées du mur de la ville (donnees/tours-rempart.json, écrit par outils/tours-rempart.mjs) : une tous les
// 300 m environ entre les portes, et « les tours de <porte> » au point de chaque porte. Elles servent à poster une
// troupe sur le rempart (les batteries de scorpions du défenseur) : à 40 m d'une tour, un point se nomme d'après elle.
// Module sans état : la table (page/table.js) et l'écran de placement (page/selection.js) s'en servent tous deux.
//
//   chargerTours(lire)                 → [{ id, nom, genre: 'tour' | 'porte', x, y, sur_le_mur }] ; [] si le fichier manque
//                                      (x, y : où l'on se poste, 8 m côté ville ; sur_le_mur : le point du tracé, pour le dessin)
//   tourProche(tours, x, y, rayon)     la tour la plus proche à `rayon` mètres au plus (40), ou null
//   poserTours({ carte, svg, tours, Z })   un rond par tour de genre « tour », son nom au survol seulement
//   accrocheMur(anneau, x, y, rayon)   à `rayon` mètres du mur au plus (25) : le point du mur, 8 m côté ville ; sinon null
//   surLeRempart(anneau, x, y)         dans la ville, à 12 m au plus du tracé
export const RAYON_TOUR_M = 40;

export async function chargerTours(lire) {
  try { const d = await lire('/donnees/tours-rempart.json'); return (d?.tours || []).filter((t) => t && t.id && Number.isFinite(t.x) && Number.isFinite(t.y)); } catch { return []; }
}

export function tourProche(tours, x, y, rayon = RAYON_TOUR_M) {
  let mieux = null, d0 = rayon;
  if (Number.isFinite(x) && Number.isFinite(y)) for (const t of tours || []) { const d = Math.hypot(t.x - x, t.y - y); if (d <= d0) { d0 = d; mieux = t; } }
  return mieux;
}

// Le nom avec sa majuscule, pour une étiquette ou un début de phrase.
export const nomTour = (t) => (t?.nom ? t.nom[0].toUpperCase() + t.nom.slice(1) : '');

// Un simple rond sur le mur, visible dès que la ville se lit ; son nom ne paraît qu'au survol du rond.
// `Z` : le facteur de zoom de la page (la table divise k par lui).
export function poserTours({ carte, svg, tours, Z = 1, seuil = 0.12 }) {
  const marques = [];
  for (const t of tours || []) {
    if (t.genre !== 'tour') continue;      // celles des portes sont déjà dessinées, et nommées, par la porte
    const [mx, my] = Array.isArray(t.sur_le_mur) ? t.sur_le_mur : [t.x, t.y];      // le rond se dessine sur le tracé ; x, y est le point où l'on se poste, 8 m en dedans
    const m = carte.marque(carte.gEtiquettes, mx, my, (k) => k / Z >= seuil);
    m.el.setAttribute('class', 'repere tour-rempart');
    m.el.setAttribute('aria-label', `${nomTour(t)}${t.entre?.length === 2 ? `, sur le rempart, entre ${t.entre[0]} et ${t.entre[1]}` : ''}`);
    svg('circle', { r: 9, style: 'fill:transparent;stroke:none' }, m.el);      // la prise du survol, plus large que le rond
    svg('circle', { r: 3.6, style: 'fill:#fffdf6;stroke:#3b3430;stroke-width:1.6' }, m.el);
    const nom = svg('text', { x: 9, y: 4, style: 'font-style:italic;font-weight:600;display:none' }, m.el);
    nom.textContent = nomTour(t);
    m.el.addEventListener('pointerenter', () => { nom.style.display = ''; if (m.el.parentNode.lastElementChild !== m.el) m.el.parentNode.appendChild(m.el); });
    m.el.addEventListener('pointerleave', () => { nom.style.display = 'none'; });
    marques.push(m);
  }
  return marques;
}

// L'aimant léger du mur : à `rayon` mètres au plus (25) du tracé de l'enceinte (fond.json → rempart.anneau), le point
// s'accroche au mur, `dedans` mètres côté ville (8) : sur le tracé même il serait rattaché au quartier du dehors. Le
// moteur compte une troupe sur le rempart jusqu'à 30 m côté ville. Rend [x, y], ou null.
export const RAYON_MUR_M = 25, DEDANS_MUR_M = 8;
const dansAnneau = (anneau, x, y) => {
  let dedans = false;
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
    const [xi, yi] = anneau[i], [xj, yj] = anneau[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
};
function auPlusPresDuMur(anneau, x, y) {
  let mieux = null;
  for (let i = 0; i < anneau.length; i++) {
    const a = anneau[i], b = anneau[(i + 1) % anneau.length], vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy;
    if (!l2) continue;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / l2));
    const px = a[0] + vx * u, py = a[1] + vy * u, d = Math.hypot(px - x, py - y);
    if (!mieux || d < mieux.d) mieux = { d, px, py, nx: -vy / Math.sqrt(l2), ny: vx / Math.sqrt(l2) };
  }
  return mieux;
}
export function accrocheMur(anneau, x, y, rayon = RAYON_MUR_M, dedans = DEDANS_MUR_M) {
  if (!Array.isArray(anneau) || anneau.length < 3 || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const m = auPlusPresDuMur(anneau, x, y);
  if (!m || m.d > rayon) return null;
  const s = dansAnneau(anneau, m.px + m.nx * 2, m.py + m.ny * 2) ? 1 : -1;      // de quel côté est la ville
  return [Math.round(m.px + s * m.nx * dedans), Math.round(m.py + s * m.ny * dedans)];
}
// Ce point est-il sur le rempart au sens de la page : dans la ville, à `rayon` mètres au plus du tracé (12) ?
export function surLeRempart(anneau, x, y, rayon = 12) {
  if (!Array.isArray(anneau) || anneau.length < 3 || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const m = auPlusPresDuMur(anneau, x, y);
  return !!m && m.d <= rayon && dansAnneau(anneau, x, y);
}
