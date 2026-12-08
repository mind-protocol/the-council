// LA VÉRIFICATION DU SOL : PAS DE TROUPE DANS L'EAU, PAS DE NEF SUR LA TERRE.
//
// Le moteur, l'arbitre ou un joueur posent parfois un pion au mauvais endroit : le centre d'un secteur qui tombe dans le
// fleuve, le point d'un ordre cliqué dans la rade, une nef « au quai » dessinée sur le quai. Ce module ne refuse rien :
// il FAIT GLISSER le pion au point permis le plus proche (la rive pour une troupe, l'eau libre pour une nef), et dit ce
// qu'il a fait. Il passe partout où la vérité est écrite par un outil (outils/moteur.mjs → conclure : ordres exécutés,
// résolutions) et à chaque calcul des vues (outils/vues.mjs : placement de départ, retouches de l'arbitre à la main).
//
// Qui est concerné, d'après la famille du type (donnees/types-pions.json) :
//   à terre : troupes, défenses, engins, soutiens, personnes ;      sur l'eau : navires ;
//   jamais touchés : dragons, réseaux, types inconnus (la chaîne du port…), pions embarqués (a_bord_de), hors jeu, sans x/y.
// Une troupe sur l'eau à moins de `pont_m` d'une route ou d'un chemin est sur un pont ou à un gué : elle y reste.
//
//   creerSol({ eau, voies, secteurs }) → { surEau(x, y), surPont(x, y), solide(x, y), libre(x, y), glisser(x, y, 'terre' | 'eau') }
//   chargerSol(racine)                 → le même, lu dans donnees/fond.json et donnees/secteurs.json (null s'il manque le fond)
//   recalerSol(pions, sol, familleDe)  → [{ id, nom, de, vers, metres, secteur_avant, secteur }] ; MODIFIE x, y (et secteur) des pions

import fs from 'node:fs';
import path from 'node:path';
import { dansPolygone } from '../page/geo.js';
import { pointsDuTrace } from '../page/terrain-chemin.js';

const A_TERRE = new Set(['troupes', 'defenses', 'engins', 'soutiens', 'personnes']);
const REGLAGES = { pont_m: 35, marge_m: 12, pas_m: 15, portee_m: 4000 };

export function creerSol({ eau = [], voies = [], secteurs = [], reglages = {} } = {}) {
  const R = { ...REGLAGES, ...reglages };
  const boites = eau.map((p) => p.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]));
  const surEau = (x, y) => eau.some((p, i) => x >= boites[i][0] && x <= boites[i][2] && y >= boites[i][1] && y <= boites[i][3] && dansPolygone(x, y, p));
  const surPont = (x, y) => {
    for (const s of voies) for (let i = 1; i < s.length; i++) {
      const [ax, ay] = s[i - 1], [bx, by] = s[i], l2 = (bx - ax) ** 2 + (by - ay) ** 2;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
      if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= R.pont_m) return true;
    }
    return false;
  };
  const autour = (x, y, f) => f(x, y) && f(x + R.marge_m, y) && f(x - R.marge_m, y) && f(x, y + R.marge_m) && f(x, y - R.marge_m);
  /** Terre ferme, avec une marge : le point et quatre points autour sont hors de l'eau. */
  const solide = (x, y) => autour(x, y, (a, b) => !surEau(a, b));
  /** Eau libre, avec une marge. */
  const libre = (x, y) => autour(x, y, surEau);
  /** Le point permis le plus proche de (x, y) : on cherche par anneaux de plus en plus larges. null si rien à portée. */
  function glisser(x, y, veut) {
    const bon = veut === 'eau' ? libre : solide;
    for (let r = R.pas_m; r <= R.portee_m; r += R.pas_m) {
      const n = Math.max(12, Math.round((2 * Math.PI * r) / R.pas_m));
      let mieux = null;
      for (let k = 0; k < n; k++) {
        const a = (2 * Math.PI * k) / n, px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (bon(px, py)) { mieux = [Math.round(px), Math.round(py)]; break; }
      }
      if (mieux) return mieux;
    }
    return null;
  }
  /** Le secteur qui contient ce point, de la nature voulue (eau ou non). */
  function secteurEn(x, y, veut) {
    const va = (s) => (veut === 'eau') === (s.nature === 'eau');
    return secteurs.find((s) => va(s) && s.contour && dansPolygone(x, y, s.contour))
      || secteurs.filter((s) => va(s) && !s.contour && s.centre && Math.hypot(x - s.centre[0], y - s.centre[1]) <= (s.rayon_m || 0) * 1.5)
        .sort((a, b) => Math.hypot(x - a.centre[0], y - a.centre[1]) - Math.hypot(x - b.centre[0], y - b.centre[1]))[0] || null;
  }
  const resteDans = (id, x, y, veut) => {
    const s = secteurs.find((t) => t.id === id);
    if (!s || (veut === 'eau') !== (s.nature === 'eau')) return false;
    return s.contour ? dansPolygone(x, y, s.contour) : !!s.centre && Math.hypot(x - s.centre[0], y - s.centre[1]) <= (s.rayon_m || 0) * 1.5;
  };
  return { surEau, surPont, solide, libre, glisser, secteurEn, resteDans };
}

export function chargerSol(racine) {
  try {
    const lire = (...p) => JSON.parse(fs.readFileSync(path.join(racine, ...p), 'utf8'));
    const fond = lire('donnees', 'fond.json');
    const eau = fond.region?.eau_polygones;
    if (!Array.isArray(eau) || !eau.length) return null;
    const voies = [...(fond.region.routes || []), ...(fond.region.chemins || [])].flatMap((r) => (r.d ? pointsDuTrace(r.d) : []));
    let secteurs = [];
    try { secteurs = lire('donnees', 'secteurs.json').secteurs || []; } catch { /* sans secteurs : on glisse sans changer de secteur */ }
    return creerSol({ eau, voies, secteurs });
  } catch { return null; }
}

// hors jeu, embarqué, ou nef tirée au sec : on n'y touche pas
const horsJeu = (p) => p.x == null || p.y == null || !!p.a_bord_de || /absent|détruit|mort|hors jeu|embarqu|à bord|échou|au sec|à sec|coulé/.test(`${p.posture || ''} ${p.etat || ''}`);

/** Fait glisser chaque pion mal posé. `familleDe` : type → famille (ou une fonction). Rend la liste de ce qui a bougé. */
export function recalerSol(pions, sol, familleDe) {
  if (!sol || !Array.isArray(pions)) return [];
  const fam = typeof familleDe === 'function' ? familleDe : (t) => familleDe?.[t];
  const bouges = [];
  for (const p of pions) {
    if (horsJeu(p)) continue;
    const f = fam(p.type), veut = f === 'navires' ? 'eau' : A_TERRE.has(f) ? 'terre' : null;
    if (!veut) continue;
    const mouille = sol.surEau(p.x, p.y);
    if (veut === 'terre' ? !mouille || sol.surPont(p.x, p.y) : mouille) continue;
    const q = sol.glisser(p.x, p.y, veut);
    if (!q) continue;
    const de = [p.x, p.y], avant = p.secteur || null;
    [p.x, p.y] = q;
    // le secteur ne change que si le point d'arrivée n'est plus dans le sien (ou si le sien n'est pas de la bonne nature)
    if (!sol.resteDans(p.secteur, q[0], q[1], veut)) { const s = sol.secteurEn(q[0], q[1], veut); if (s) p.secteur = s.id; }
    bouges.push({ id: p.id, nom: p.nom || p.id, de, vers: q, metres: Math.round(Math.hypot(q[0] - de[0], q[1] - de[1])), sol: veut, secteur_avant: avant, secteur: p.secteur || null });
  }
  return bouges;
}
export const direGlissement = (b) => `${b.nom} : ${b.sol === 'terre' ? 'était dans l’eau, ramené à terre' : 'était à terre, remis à l’eau'} à ${b.metres} m${b.secteur !== b.secteur_avant ? ` (secteur ${b.secteur_avant || '?'} → ${b.secteur})` : ''}`;
