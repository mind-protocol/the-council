// Le feu dans la ville, dessiné sur la carte : un foyer à une porte, un début d'incendie dans une rue, un quartier
// entier qui brûle, et les cendres de ce qui a brûlé. Données : `etat.feux` (serveur.mjs, feuxPour), qui réunit
//   - le niveau de feu de chaque secteur, tenu par la règle dans etat/verite.json (1 foyers, 2 incendie, 3 embrasement) ;
//   - les feux que l'arbitre pose à la main dans etat/feux.json (un point et un rayon, ou un secteur entier) ;
//   - les cendres : les secteurs qui ont brûlé et ne brûlent plus (etat/cendres.json, tenu par le serveur), et les
//     feux éteints que l'arbitre laisse en cendres.
// Un feu de secteur teinte le quartier et y sème des flammes ; un feu ponctuel est un bouquet de flammes sur une
// lueur de la taille de son rayon. Chacun porte un repère à taille d'écran constante, visible de loin, et une bulle.
// Appelé par table.js : poserFeux({ carte, svg, feux, secteurs, brancherBulle }).

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MOTS = { 1: 'Foyers : fumée, des maisons prises', 2: 'Incendie : infranchissable', 3: 'Embrasement : le quartier est perdu' };
// Une flamme, base en (0,0), pointe vers +y (le nord de la carte, donc le haut de l'écran), large d'environ 2, haute de 2,5.
const LANGUE = 'M0 0C-.75 0-1.05 .75-.6 1.35C-.5 1.05-.3 .95-.2 .75C-.15 1.5 .15 1.9 .1 2.5C.7 1.95 1.05 1.2 .85 .6C.72 .22 .4 0 0 0Z';
const flammeSvg = (i = 0) => `<g class="danse" style="animation-delay:${(-(i * 0.43) % 1.9).toFixed(2)}s"><path class="f-rouge" d="${LANGUE}"/><path class="f-orange" d="${LANGUE}" transform="translate(.04 .02) scale(.66)"/><path class="f-jaune" d="${LANGUE}" transform="translate(.06 .03) scale(.36)"/></g>`;

function dedans(x, y, anneaux) {      // règle pair-impair sur tous les anneaux du contour
  let d = false;
  for (const an of anneaux) for (let i = 0, j = an.length - 1; i < an.length; j = i++) {
    const [xi, yi] = an[i], [xj, yj] = an[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
// des points semés dans un contour, toujours les mêmes pour un même secteur (pas de hasard d'un chargement à l'autre)
function semer(anneaux, n, graine) {
  const xs = anneaux.flat().map((p) => p[0]), ys = anneaux.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pts = [];
  let g = graine >>> 0 || 1;
  const alea = () => ((g = (Math.imul(g, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let essai = 0; essai < n * 60 && pts.length < n; essai++) {
    const x = x0 + alea() * (x1 - x0), y = y0 + alea() * (y1 - y0);
    if (dedans(x, y, anneaux) && pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > Math.min(x1 - x0, y1 - y0) / (2.2 + Math.sqrt(n)))) pts.push([x, y, alea()]);
  }
  return pts;
}

export function poserFeux({ carte, svg, feux, secteurs, brancherBulle }) {
  if (!feux?.length) return null;
  const gCendres = svg('g', { class: 'cendres' }), g = svg('g', { class: 'feux' });
  carte.gMonde.insertBefore(gCendres, carte.gSecteurs.nextSibling);      // les cendres : au ras du sol, sous tout le reste
  carte.gMonde.insertBefore(g, carte.gTraces);      // le feu : au-dessus du plan du château et des aplats, sous les tracés d'ordres
  gCendres.innerHTML = '<defs><pattern id="hachure-cendres" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="16" height="16" class="cendre-fond"/><line x1="0" y1="0" x2="0" y2="16" class="cendre-trait"/></pattern></defs>';
  g.innerHTML = '<defs><radialGradient id="lueur-feu"><stop offset="0" stop-color="#ffd35c" stop-opacity=".75"/><stop offset=".45" stop-color="#ff7a1a" stop-opacity=".45"/><stop offset="1" stop-color="#b3200a" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="fumee-feu"><stop offset="0" stop-color="#1b1512" stop-opacity=".5"/><stop offset="1" stop-color="#1b1512" stop-opacity="0"/></radialGradient></defs>';
  let nFlammes = 0;
  const marques = [];      // les repères posés : « retirer » les enlève avec le reste
  const lueur = (x, y, r) => svg('circle', { class: 'lueur', cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: 'url(#lueur-feu)' }, g);
  const flamme = (x, y, r) => { const f = svg('g', { class: 'flamme', transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${r.toFixed(2)})` }, g); f.innerHTML = flammeSvg(nFlammes++); };
  const contourDe = (s) => s.contour.map((an) => 'M' + an.map((p) => p.join(' ')).join('L') + 'Z').join('');
  const tailleDe = (s) => { const xs = s.contour.flat().map((p) => p[0]), ys = s.contour.flat().map((p) => p[1]); return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
  const graineDe = (t) => [...String(t)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);

  for (const f of feux) {
    const n = Math.max(1, Math.min(3, f.niveau || 1));
    let cx = f.x, cy = f.y;
    const s = f.secteur ? secteurs.find((q) => q.id === f.secteur) : null;
    if (f.cendres) {
      // ce qui a brûlé : le sol noirci, hachuré de gris, semé de décombres
      if (s?.contour) {
        svg('path', { class: 'cendres-secteur', d: contourDe(s), 'fill-rule': 'evenodd', fill: 'url(#hachure-cendres)' }, gCendres);
        const t = tailleDe(s);
        for (const [x, y, a] of semer(s.contour, 14, graineDe(f.secteur) + 3)) svg('circle', { class: 'decombre', cx: x.toFixed(1), cy: y.toFixed(1), r: (t * (0.012 + 0.02 * a)).toFixed(1) }, gCendres);
        if (cx == null && s.centre) [cx, cy] = s.centre;
      } else if (cx != null) {
        const r = f.rayon || 40;
        svg('circle', { class: 'cendres-secteur', cx, cy, r, fill: 'url(#hachure-cendres)' }, gCendres);
        for (let i = 0; i < 6; i++) svg('circle', { class: 'decombre', cx: (cx + Math.cos(i * 2.4) * r * 0.55).toFixed(1), cy: (cy + Math.sin(i * 2.4) * r * 0.55).toFixed(1), r: (r * 0.07).toFixed(1) }, gCendres);
      }
      if (cx == null) continue;
      const m = carte.marque(carte.gEtiquettes, cx, cy, (k) => k >= 0.22);
      marques.push(m);
    m.el.setAttribute('class', 'cendres-marque');
      m.el.setAttribute('data-prise', '1');
      m.el.innerHTML = `<circle r="10"/><g transform="translate(0,6.5) scale(4.6,-4.6)"><path d="${LANGUE}"/></g>`;
      brancherBulle?.(m.el, () => `<strong>Cendres — ${esc(f.nom || 'quartier brûlé')}</strong><span class="type">${esc(n === 3 ? 'Embrasé puis éteint : maisons et greniers détruits' : n === 2 ? 'Incendié puis éteint' : 'Des foyers éteints')}</span>` + (f.note ? `<span>${esc(f.note)}</span>` : ''));
      continue;
    }
    if (s?.contour) {
      // tout le quartier : sa surface se teinte, des flammes y sont semées (plus nombreuses et plus hautes à chaque niveau)
      const d = contourDe(s), t = tailleDe(s);
      if (n === 3) svg('path', { class: 'fumee-secteur', d, 'fill-rule': 'evenodd' }, g);
      svg('path', { class: `feu-secteur n${n}`, d, 'fill-rule': 'evenodd' }, g);
      const semis = semer(s.contour, [0, 6, 12, 20][n], graineDe(f.secteur)).sort((a, b) => b[1] - a[1]);      // du nord au sud : les flammes du bas passent devant
      for (const [x, y] of semis) lueur(x, y, t * [0, 0.07, 0.1, 0.13][n]);
      for (const [x, y, a] of semis) flamme(x, y, t * [0, 0.028, 0.04, 0.055][n] * (0.75 + 0.5 * a));
      if (cx == null && s.centre) [cx, cy] = s.centre;
    } else if (cx != null) {
      const r = f.rayon || [0, 25, 60, 110][n];
      if (n >= 2) svg('circle', { class: 'fumee', cx, cy, r: r * 1.7, fill: 'url(#fumee-feu)' }, g);
      lueur(cx, cy, r);
      const bouquet = n === 1 ? [[0, 0, 0.42]] : n === 2 ? [[-0.42, 0.18, 0.3], [0.4, 0.22, 0.28], [0, -0.1, 0.42]] : [[-0.55, 0.3, 0.26], [0.5, 0.34, 0.26], [-0.25, 0.05, 0.36], [0.3, 0, 0.34], [0, -0.32, 0.46]];
      for (const [dx, dy, k] of bouquet) flamme(cx + dx * r, cy + dy * r - r * 0.35, r * k);
    }
    if (cx == null) continue;
    // le repère : une flamme à taille d'écran constante, qu'on voit de toute la carte
    const m = carte.marque(carte.gEtiquettes, cx, cy);
    marques.push(m);
    m.el.setAttribute('class', `feu-marque n${n}`);
    m.el.setAttribute('data-prise', '1');
    const e = [0, 5.2, 6.6, 8][n];
    m.el.innerHTML = `<circle r="${[0, 11, 14, 17][n]}"/><g class="flamme" transform="translate(0,${(e * 1.25).toFixed(1)}) scale(${e},${-e})">${flammeSvg(0)}</g>`;
    brancherBulle?.(m.el, () => `<strong>🔥 ${esc(f.nom || 'Feu')}</strong><span class="type">${esc(MOTS[n])}</span>` + (f.note ? `<span>${esc(f.note)}</span>` : '')
      + (f.secteur ? '<span class="note">tout le quartier</span>' : f.rayon ? `<span class="note">sur environ ${Math.round(f.rayon * 2)} m</span>` : ''));
  }
  // retirer : tout enlever de la carte (table.js repose les feux quand l'état change en cours de tour)
  return { g, retirer() { for (const m of marques) carte.retirerMarque(m); g.remove(); gCendres.remove(); } };
}
