// LES VOLS DE RECONNAISSANCE, VUS DE LA TRIBUNE.
//
// Un souverain tenu par l'IA demande ses vols dans sa feuille (outils/vol-serveur.mjs, tracerPourIA) ; le dragon part,
// suit sa route et revient se poser dans le tour : son pion ne bouge pas, et sans ce module la tribune n'en voyait rien.
// Ici, la route de chaque vol du tour est tracée sur la carte, à la couleur du siège, avec un dragon posé au point le
// plus lointain ; au survol, ce qu'on sait du vol. Les vols du tour d'avant restent, pâles, avec leur issue.
// Ce n'est qu'un affichage, pour l'arbitre seul : GET /api/vols?joueur=arbitre (refusé à tout autre siège).
//
//   creerVolsTribune({ carte, svg, esc, couleurDe, brancherBulle, nomSiege }) → { voir() }

import { courbe } from './vol-route.js';

const STYLE = `
.vol-trace { fill: none; stroke-width: 2.5; stroke-dasharray: 10 6; opacity: .85; vector-effect: non-scaling-stroke; stroke-linecap: round; pointer-events: none; }
.vol-trace.ancien { opacity: .3; stroke-width: 1.5; stroke-dasharray: 3 7; }
.vol-etiquette text { font-size: 22px; text-anchor: middle; dominant-baseline: central; cursor: help; paint-order: stroke; stroke: #fffdf8; stroke-width: 4px; }
.vol-etiquette.ancien { opacity: .45; }
`;
const nb = (n, d = 0) => Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const FINS = { pose: 'revenu se poser', abattu: 'abattu', blesse: 'revenu blessé', interrompu: 'vol interrompu' };

export function creerVolsTribune(d) {
  const { carte, svg, esc } = d;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const g = svg('g', { class: 'vols-tribune' }, carte.gTraces);
  let vu = '', marques = [];

  function dire(v, tour) {
    const alt = (v.altitudes || []).includes('bas') ? 'en partie bas' : 'haut';
    const issue = v.fin ? `${FINS[v.fin] || v.fin}${v.minute != null ? ` à la minute ${nb(v.minute, 1)}` : ''} ; ${v.vus} troupe${v.vus > 1 ? 's' : ''} survolée${v.vus > 1 ? 's' : ''}${v.tirs ? ` ; ${v.tirs} tir${v.tirs > 1 ? 's' : ''} de scorpions` : ''}`
      : 'pas encore parti : il vole quand le tour se résout';
    return `<strong>Vol de reconnaissance — ${esc(v.dragon_nom || v.dragon)}</strong>`
      + `<span class="type">tour ${esc(v.tour)}${v.tour !== tour ? " (le tour d'avant)" : ''} · ${esc(d.nomSiege?.(v.siege) || v.siege || v.camp || '')}${v.route ? ` · route « ${esc(v.route)} »` : ''} · ${alt}</span>`
      + `<span class="note">${nb(v.longueur_m)} m, ${nb(v.duree_min, 1)} min — ${esc(issue)}</span>`;
  }

  async function voir() {
    let r = null;
    try { const x = await fetch('/api/vols?joueur=arbitre', { cache: 'no-store' }); if (x.ok) r = await x.json(); } catch { /* table absent un instant */ }
    if (!r || !Array.isArray(r.vols)) return;
    const s = JSON.stringify(r);
    if (s === vu) return;
    vu = s;
    g.replaceChildren();
    for (const m of marques) carte.retirerMarque(m);
    marques = [];
    for (const v of r.vols) {
      const pts = courbe(v.points || []);
      if (pts.length < 2) continue;
      const ancien = v.tour !== r.tour, couleur = d.couleurDe?.(v.siege) || '#6b5a36';
      svg('path', { class: 'vol-trace' + (ancien ? ' ancien' : ''), stroke: couleur, d: 'M' + pts.map((q) => Math.round(q.x) + ' ' + Math.round(q.y)).join('L') }, g);
      let loin = pts[0], dmax = 0;
      for (const q of pts) { const l = Math.hypot(q.x - pts[0].x, q.y - pts[0].y); if (l > dmax) { dmax = l; loin = q; } }
      const m = carte.marque(carte.gDessus, loin.x, loin.y);
      m.el.setAttribute('class', 'vol-etiquette' + (ancien ? ' ancien' : ''));
      m.el.innerHTML = '<text>🐉</text>';
      d.brancherBulle?.(m.el, () => dire(v, r.tour));
      marques.push(m);
    }
  }
  setInterval(voir, 4000);
  voir();
  return { voir };
}
