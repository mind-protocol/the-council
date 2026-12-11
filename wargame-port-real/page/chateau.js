// Le plan du château, posé SUR la carte de la ville : en zoomant sur le Donjon Rouge, on voit ses murs, ses tours,
// ses escaliers, ses cours et ses souterrains, dessinés en mètres de carte. Les pions, les ordres, les dessins et les
// gestes de l'arbitre et du chef des armées s'y posent donc exactement comme partout ailleurs sur la carte.
//
// Données : GET /api/chateau (serveur.mjs), qui rend
//   plan    : donnees/donjon.json — les lieux que ce camp connaît (le reste est sous la brume, et n'est pas envoyé).
//             `monde` {origine, echelle} pose le dessin sur la carte ; chaque lieu arrive avec son `point` [X, Y] ;
//   lieux   : etat/chateau-<camp>.json — ce que ce camp sait de l'état de chaque lieu (tenu_par, note) ;
//   troupes : les pions et observations qui ont des « postes » ([{lieu, effectif, note}]) : table.js en fait des pions.
// Appelé par table.js : poserChateau({ carte, svg, d, Z }).

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pts = (l) => l.map((q) => q.join(',')).join(' ');

// L'état d'une porte : ouverte, fermee, barree, muree, feu, enfoncee, herse. L'arbitre l'écrit dans `etat` (sur le lieu
// du plan, ou dans ce que le camp en sait : etat/chateau-<camp>.json) ; à défaut on le lit dans le nom et la note.
export const ETATS_PORTE = { ouverte: 'ouverte', fermee: 'fermée', barree: 'barrée', muree: 'murée', feu: 'en flammes', enfoncee: 'enfoncée', herse: 'herse baissée' };
export function etatPorte(l, su = null) {
  if (l.genre !== 'porte') return null;
  const lire = (t) => {
    t = String(t || '').toLowerCase();
    if (/en feu|en flammes?|flambe|br[uû]le(nt)?\b|incendi/.test(t)) return 'feu';
    if (/mur[ée]e?s?\b|maçonn/.test(t)) return 'muree';
    if (/enfonc|rompue|bris[ée]e|d[ée]truite|br[uû]l[ée]e|abattue/.test(t)) return 'enfoncee';
    if (/herse/.test(t)) return 'herse';
    if (/barr[ée]e|barricad|[ée]tay/.test(t)) return 'barree';
    if (/ferm[ée]e|verrouill|close/.test(t)) return 'fermee';
    if (/ouvert/.test(t)) return 'ouverte';
    return null;
  };
  const dit = su?.etat || l.etat;
  if (dit) return ETATS_PORTE[dit] ? dit : lire(dit);
  return lire(su?.note) || lire(l.note) || lire(l.nom);
}
// le dessin tout fait de chaque état de porte, dans son rectangle (le vantail suit le grand côté)
function dessinPorte(x, y, w, h, etat) {
  const long = w >= h, cx = x + w / 2, cy = y + h / 2, L = long ? w : h, E = long ? h : w;
  const P = (a, b) => (long ? `${x + a},${y + b}` : `${x + b},${y + a}`);      // a le long du vantail, b en travers
  const axe = `<line class="vantail" x1="${long ? x : cx}" y1="${long ? cy : y}" x2="${long ? x + w : cx}" y2="${long ? cy : y + h}"/>`;
  if (etat === 'fermee') return `<path class="battant" d="M${P(0, E / 2)}L${P(L, E / 2)}"/><circle class="serrure" cx="${cx}" cy="${cy}" r="${Math.max(1.2, E * 0.12)}"/>`;
  if (etat === 'barree') return `<path class="battant" d="M${P(0, E / 2)}L${P(L, E / 2)}"/><path class="barre" d="M${P(L * 0.1, E * 0.12)}L${P(L * 0.9, E * 0.88)}M${P(L * 0.1, E * 0.88)}L${P(L * 0.9, E * 0.12)}"/>`;
  if (etat === 'muree') return `<rect class="mure" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#briques-chateau)"/>`;
  if (etat === 'feu') return `<rect class="brasier" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/><path class="battant" d="M${P(0, E / 2)}L${P(L, E / 2)}"/>`
    + [0.22, 0.5, 0.78].map((t, i) => { const [fx, fy] = long ? [x + L * t, cy] : [cx, y + L * t], r = Math.max(3, Math.min(L / 5, E * 0.55)) * (i === 1 ? 1.25 : 1);
      return `<path class="flamme" d="M${fx} ${fy - r * 1.5}C${fx + r * 0.9} ${fy - r * 0.5} ${fx + r} ${fy + r * 0.2} ${fx} ${fy + r * 0.8}C${fx - r} ${fy + r * 0.2} ${fx - r * 0.5} ${fy - r * 0.4} ${fx} ${fy - r * 1.5}Z"/><path class="flamme coeur" d="M${fx} ${fy - r * 0.6}C${fx + r * 0.45} ${fy} ${fx + r * 0.4} ${fy + r * 0.4} ${fx} ${fy + r * 0.6}C${fx - r * 0.4} ${fy + r * 0.4} ${fx - r * 0.3} ${fy} ${fx} ${fy - r * 0.6}Z"/>`; }).join('');
  if (etat === 'enfoncee') return `<path class="battant brise" d="M${P(0, E / 2)}L${P(L * 0.3, E * 0.15)}M${P(L * 0.42, E * 0.75)}L${P(L * 0.58, E * 0.3)}M${P(L, E / 2)}L${P(L * 0.72, E * 0.9)}"/>`;
  if (etat === 'herse') { let s = ''; for (let a = L / 6; a < L - 0.1; a += L / 6) s += `M${P(a, 0)}L${P(a, E)}`; return `<path class="grille" d="${s}M${P(0, E * 0.33)}L${P(L, E * 0.33)}M${P(0, E * 0.67)}L${P(L, E * 0.67)}"/>`; }
  if (etat === 'ouverte') return `<path class="battant ouvert" d="M${P(0, E / 2)}L${P(L * 0.34, -E * 0.25)}M${P(L, E / 2)}L${P(L * 0.66, -E * 0.25)}"/>`;
  return axe;
}

// ---- les décors d'un plan « riche » (plan.riche) : toits, arbres, lacets, falaise. Purement visuels ; le champ
// decor d'un lieu en nomme un ou plusieurs (« toit-plomb trone »). Ils restent translucides : la teinte de qui tient
// le lieu se lit dessous.
const alea = (graine) => { let a = (graine >>> 0) || 1; return () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296; };
const graineDe = (t) => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const dedans = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
const n1 = (v) => Math.round(v * 10) / 10;
function decor(l, etat = null) {
  const f = l.forme || {}, r = f.rect, mots = String(l.decor || '').split(' ').filter(Boolean);
  let s = '';
  for (const d of mots) {
    if (d.startsWith('toit') && r) {      // un toit à croupes : le faîtage sur le grand axe, quatre arêtiers vers les angles
      const [x, y, w, h] = r, long = w >= h, e = Math.min(w, h) / 2;
      const a = long ? [x + e, y + h / 2] : [x + w / 2, y + e], b = long ? [x + w - e, y + h / 2] : [x + w / 2, y + h - e];
      const ca = long ? [[x, y], [x, y + h]] : [[x, y], [x + w, y]], cb = long ? [[x + w, y], [x + w, y + h]] : [[x, y + h], [x + w, y + h]];
      s += '<rect class="toit ' + d + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/><path class="faitage" d="M' + a + 'L' + b + ca.map((c) => 'M' + c + 'L' + a).join('') + cb.map((c) => 'M' + c + 'L' + b).join('') + '"/>';
    }
    if (d === 'trone' && r) {      // la grande salle : ses contreforts, et le trône au fond
      const [x, y, w, h] = r;
      for (let yy = y + 12; yy < y + h - 6; yy += 19) s += '<rect class="contrefort" x="' + (x - 5) + '" y="' + n1(yy - 2.5) + '" width="5" height="5"/><rect class="contrefort" x="' + (x + w) + '" y="' + n1(yy - 2.5) + '" width="5" height="5"/>';
      const cx = x + w / 2, cy = y + h - 16, P = [];
      for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8, R = i % 2 ? 3.2 : 8; P.push([n1(cx + R * Math.sin(t)), n1(cy - R * Math.cos(t))]); }
      s += '<polygon class="trone" points="' + pts(P) + '"/>';
    }
    if (d === 'sept' && r) {      // le septuaire : un dôme à sept pans, le cristal au centre
      const [x, y, w, h] = r, cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) / 2 - 3, P = [];
      for (let i = 0; i < 7; i++) { const t = (i * 2 * Math.PI) / 7; P.push([n1(cx + R * Math.sin(t)), n1(cy - R * Math.cos(t))]); }
      s += '<polygon class="sept-dome" points="' + pts(P) + '"/><path class="sept-rayon" d="' + P.map((p) => 'M' + cx + ',' + cy + 'L' + p).join('') + '"/><circle class="cristal" cx="' + cx + '" cy="' + cy + '" r="2.6"/>';
    }
    if (d === 'bois') {      // des arbres semés dans la forme, toujours aux mêmes places ; l'arbre-cœur au point du lieu
      const poly = f.poly || (r ? [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]] : null);
      if (poly) {
        const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = alea(graineDe(l.id));
        const coeur = l.au_point || [(x0 + x1) / 2, (y0 + y1) / 2], vus = [];
        for (let i = 0, essais = 0; i < Math.round(((x1 - x0) * (y1 - y0)) / 190) && essais < 900; essais++) {
          const p = [x0 + h() * (x1 - x0), y0 + h() * (y1 - y0)], ray = 4 + h() * 3.5;
          if (!dedans(p, poly) || ![[ray, 0], [-ray, 0], [0, ray], [0, -ray]].every((o) => dedans([p[0] + o[0], p[1] + o[1]], poly))) continue;
          if (Math.hypot(p[0] - coeur[0], p[1] - coeur[1]) < 15 || vus.some((v) => Math.hypot(p[0] - v[0], p[1] - v[1]) < 7)) continue;
          vus.push(p); i++;
          s += '<circle class="arbre' + (h() > 0.5 ? ' b' : '') + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(ray) + '"/>';
        }
        s += '<circle class="arbre-coeur" cx="' + coeur[0] + '" cy="' + coeur[1] + '" r="10"/><circle class="tronc" cx="' + coeur[0] + '" cy="' + coeur[1] + '" r="2.4"/>';
      }
    }
    if (d === 'lacets' && r) {      // la serpentine : ses lacets, d'un bord à l'autre
      const [x, y, w, h] = r, long = w >= h, n = 7, P = [];
      for (let i = 0; i <= n; i++) P.push(long ? [n1(x + 3 + ((w - 6) * i) / n), i % 2 ? y + h - 3 : y + 3] : [i % 2 ? x + w - 3 : x + 3, n1(y + 3 + ((h - 6) * i) / n)]);
      s += '<polyline class="lacets" points="' + pts(P) + '"/>';
    }
    if (d === 'lice' && r) {      // la cour d'armes : la lice et trois cibles
      const [x, y, w, h] = r;
      s += '<line class="lice" x1="' + (x + 8) + '" y1="' + (y + h * 0.62) + '" x2="' + (x + w - 8) + '" y2="' + (y + h * 0.62) + '"/>' + [0.25, 0.5, 0.75].map((t) => '<circle class="cible" cx="' + n1(x + w * t) + '" cy="' + (y + 10) + '" r="3.2"/><circle class="cible-coeur" cx="' + n1(x + w * t) + '" cy="' + (y + 10) + '" r="1.1"/>').join('');
    }
    if (d === 'pont' && r) {      // le pont-levis, dessiné château au nord puis tourné (l.chateau_au : n, s, e, o) : tablier, chaînes, deux tourelles
      const [x0, y0, w0, h0] = r, cx = x0 + w0 / 2, cy = y0 + h0 / 2, c = l.chateau_au || 'n', tourne = { n: 0, e: 90, s: 180, o: 270 }[c] || 0;
      const w = tourne % 180 ? h0 : w0, h = tourne % 180 ? w0 : h0, x = cx - w / 2, y = cy - h / 2, leve = etat === 'fermee' || etat === 'barree' || etat === 'herse';
      let p = '';
      if (leve) p += '<rect class="tablier-absent" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/><rect class="tablier leve" x="' + x + '" y="' + (y - 1) + '" width="' + w + '" height="4"/>';
      else {
        let pl = ''; for (let i = 1; i < 6; i++) pl += 'M' + x + ',' + n1(y + (h * i) / 6) + 'H' + (x + w);
        p += '<rect class="tablier" x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h + 2) + '"/><path class="planche" d="' + pl + '"/>'
          + '<path class="chaine" d="M' + (x - 2) + ',' + y + 'L' + (x + 1.5) + ',' + n1(y + h * 0.8) + 'M' + (x + w + 2) + ',' + y + 'L' + (x + w - 1.5) + ',' + n1(y + h * 0.8) + '"/>';
      }
      p += '<circle class="tourelle" cx="' + (x - 3) + '" cy="' + (y - 1) + '" r="4.5"/><circle class="tourelle" cx="' + (x + w + 3) + '" cy="' + (y - 1) + '" r="4.5"/>';
      s += '<g transform="rotate(' + tourne + ' ' + cx + ' ' + cy + ')">' + p + '</g>';
    }
  }
  return s;
}
// les portes d'un bâtiment (l.huis : des points sur son mur) : une ouverture dans le trait du mur, entre deux jambages.
// Purement visuel : dit par où l'on entre. L'escalier à vis d'une tour ronde : un moyeu et ses marches en éventail.
function huis(l) {
  const f = l.forme || {}, r = f.rect, c = f.cercle; let s = '';
  for (const [px, py] of l.huis || []) {
    let tx = 1, ty = 0;      // la tangente au mur, à cet endroit
    if (c) { const dx = px - c[0], dy = py - c[1], n = Math.hypot(dx, dy) || 1; tx = -dy / n; ty = dx / n; }
    else if (r && Math.min(Math.abs(px - r[0]), Math.abs(px - r[0] - r[2])) < Math.min(Math.abs(py - r[1]), Math.abs(py - r[1] - r[3]))) { tx = 0; ty = 1; }
    const a = [n1(px - tx * 4.5), n1(py - ty * 4.5)], b = [n1(px + tx * 4.5), n1(py + ty * 4.5)], j = (q) => 'M' + n1(q[0] - ty * 3.4) + ',' + n1(q[1] + tx * 3.4) + 'L' + n1(q[0] + ty * 3.4) + ',' + n1(q[1] - tx * 3.4);
    s += '<path class="huis" d="M' + a + 'L' + b + '"/><path class="jambage" d="' + j(a) + j(b) + '"/>';
  }
  return s;
}
function vis(cx, cy, r) {
  const R = Math.min(7, r * 0.42); let p = '';
  for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4; p += 'M' + cx + ',' + cy + 'L' + n1(cx + R * Math.cos(t)) + ',' + n1(cy + R * Math.sin(t)); }
  return '<circle class="vis" cx="' + cx + '" cy="' + cy + '" r="' + n1(R) + '"/><path class="vis-marche" d="' + p + '"/><circle class="vis-moyeu" cx="' + cx + '" cy="' + cy + '" r="1.3"/>';
}
// l'intérieur d'un bâtiment (l.dedans), montré par la vue « Intérieurs » qui ôte les toits. Purement visuel.
// Chaque élément : ['m', x1, y1, x2, y2] une cloison ; ['e', x, y, w, h] un escalier droit ; ['v', x, y, r] une vis ;
// ['c', x, y, w, h] un meuble ; ['o', x, y, r] un pilier, un âtre ; ['a', x, y, w, h] un tapis, une estrade ; ['t', x, y, 'nom'] le nom d'une pièce.
function interieur(l) {
  if (!Array.isArray(l.dedans)) return '';
  let s = '', murs = '';
  for (const [k, a, b, c, d] of l.dedans) {
    if (k === 'm') murs += 'M' + a + ',' + b + 'L' + c + ',' + d;
    else if (k === 'e') { let p = ''; if (c >= d) for (let x = a + 2; x < a + c - 0.1; x += 2) p += 'M' + n1(x) + ',' + b + 'V' + (b + d); else for (let y = b + 2; y < b + d - 0.1; y += 2) p += 'M' + a + ',' + n1(y) + 'H' + (a + c);
      s += '<rect class="degre" x="' + a + '" y="' + b + '" width="' + c + '" height="' + d + '"/><path class="vis-marche" d="' + p + '"/>'; }
    else if (k === 'v') s += vis(a, b, c / 0.42);
    else if (k === 'c') s += '<rect class="meuble" x="' + a + '" y="' + b + '" width="' + c + '" height="' + d + '" rx=".6"/>';
    else if (k === 'o') s += '<circle class="pilier" cx="' + a + '" cy="' + b + '" r="' + c + '"/>';
    else if (k === 'a') s += '<rect class="tapis" x="' + a + '" y="' + b + '" width="' + c + '" height="' + d + '"/>';
    else if (k === 't') s += '<text class="piece" x="' + a + '" y="' + b + '">' + esc(c) + '</text>';
  }
  return '<g class="interieur">' + (murs ? '<path class="cloison" d="' + murs + '"/>' : '') + s + '</g>';
}
// les décors du plan lui-même (plan.decor) : une falaise hachurée, une rose des vents
function decorPlan(plan) {
  let s = '';
  const centre = (plan.enceinte_poly || [[0, 0]]).reduce((a, p, _, t) => [a[0] + p[0] / t.length, a[1] + p[1] / t.length], [0, 0]);
  for (const d of plan.decor || []) {
    if (d.falaise) {
      let p = '', k = 0;
      for (let i = 0; i < d.falaise.length - 1; i++) {
        const [ax, ay] = d.falaise[i], [bx, by] = d.falaise[i + 1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
        let nx = -uy, ny = ux; if ((ax + nx - centre[0]) ** 2 + (ay + ny - centre[1]) ** 2 < (ax - centre[0]) ** 2 + (ay - centre[1]) ** 2) { nx = -nx; ny = -ny; }      // vers le dehors
        for (let t = 0; t < L; t += 6, k++) { const x = ax + ux * t, y = ay + uy * t, len = k % 3 === 0 ? 13 : k % 3 === 1 ? 7 : 10; p += 'M' + n1(x) + ',' + n1(y) + 'l' + n1(nx * len) + ',' + n1(ny * len); }
      }
      s += '<polyline class="falaise-crete" points="' + pts(d.falaise) + '"/><path class="falaise" d="' + p + '"/>';
    }
    if (d.rose) { const [x, y] = d.rose; s += '<g class="rose" transform="translate(' + x + ',' + y + ')"><circle r="15"/><path class="aiguille" d="M0,-22L5,0L0,6L-5,0Z"/><path class="aiguille sud" d="M0,22L4,2L0,6L-4,2Z"/><path class="branche" d="M-15,0H15"/></g>'; }
  }
  return s;
}

// la forme d'un lieu, selon son genre (unités du dessin)
export function forme(l, etat = null, riche = false) {
  const f = l.forme || {}, g = l.genre;
  if (f.cercle) {
    const [cx, cy, r] = f.cercle;      // une tour ronde : le mur, le creux, les créneaux
    return ((riche && !l.niveau ? `<circle class="ombre" cx="${cx + 5}" cy="${cy + 5}" r="${r}"/>` : '') + `<circle class="mur-tour" cx="${cx}" cy="${cy}" r="${r}"/><circle class="creux" cx="${cx}" cy="${cy}" r="${Math.max(2, r - 6)}"/><circle class="creneaux" cx="${cx}" cy="${cy}" r="${r - 2}"/>`) + (riche && !l.niveau ? (g === 'tour' ? vis(cx, cy, r) : '') + interieur(l) + huis(l) : '');
  }
  if (f.ligne) {
    if (g === 'passage') return `<polyline class="couloir-bord" points="${pts(f.ligne)}"/><polyline class="couloir" points="${pts(f.ligne)}"/>`;      // un couloir : deux parois, le sol entre elles
    if (g === 'echelle') return `<polyline class="montants" points="${pts(f.ligne)}"/><polyline class="barreaux" points="${pts(f.ligne)}"/>`;
    return `<polyline class="pierre" points="${pts(f.ligne)}"/><polyline class="creneaux" points="${pts(f.ligne)}"/>`;      // une courtine et son parapet
  }
  if (f.poly) return `<polygon class="sol" points="${pts(f.poly)}"/>` + (riche && g === 'cour' && !l.decor ? `<polygon class="paves" points="${pts(f.poly)}" fill="url(#paves-chateau)"/>` : '') + (riche ? decor(l) : '');
  if (!f.rect) return '';
  const [x, y, w, h] = f.rect;
  let s = '';
  if (l.fosse) s += `<rect class="fosse" x="${x - l.fosse}" y="${y - l.fosse}" width="${w + 2 * l.fosse}" height="${h + 2 * l.fosse}" rx="3"/>` + (riche ? `<rect class="pointes" x="${x - l.fosse}" y="${y - l.fosse}" width="${w + 2 * l.fosse}" height="${h + 2 * l.fosse}" rx="3" fill="url(#pointes-chateau)"/>` : '');
  if (riche && g === 'batiment' && !l.niveau) s += `<rect class="ombre" x="${x + 5}" y="${y + 5}" width="${w}" height="${h}" rx="2"/>`;
  s += `<rect class="sol" x="${x}" y="${y}" width="${w}" height="${h}" rx="${g === 'batiment' || g === 'cave' ? 2 : 3}"/>`;
  if (g === 'cour') s += `<rect class="paves" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#paves-chateau)"/>`;
  if (g === 'escalier') {      // les marches, en travers du grand côté
    const long = w >= h, n = Math.max(3, Math.round((long ? w : h) / 8));
    for (let i = 1; i < n; i++) s += long ? `<line class="marche" x1="${x + (w * i) / n}" y1="${y + 2}" x2="${x + (w * i) / n}" y2="${y + h - 2}"/>` : `<line class="marche" x1="${x + 2}" y1="${y + (h * i) / n}" x2="${x + w - 2}" y2="${y + (h * i) / n}"/>`;
  }
  if (g === 'barricade') s += `<rect class="hachure" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#croisillons-chateau)"/>`;
  const pont = riche && / ?pont/.test(l.decor || '');      // un pont-levis se dessine en entier, levé ou baissé
  if (g === 'porte' && !pont) s += dessinPorte(x, y, w, h, etat);
  if (riche) s += decor(l, etat) + interieur(l) + huis(l);
  for (const [tx, ty] of l.tourelles ? [[x, y], [x + w, y], [x, y + h], [x + w, y + h]] : []) s += `<circle class="tourelle" cx="${tx}" cy="${ty}" r="${l.tourelles}"/>`;
  return s;
}

// Le point d'un lieu sur la carte, en mètres (le serveur le donne déjà ; ceci vaut pour un plan reçu sans lui).
export function pointLieu(plan, l) {
  if (Array.isArray(l.monde)) return l.monde;
  if (l.ailleurs || !plan.monde) return null;
  const f = l.forme || {}, moy = (q) => [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length];
  const p = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? [f.cercle[0], f.cercle[1]] : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return p ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * p[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * p[1])] : null;
}

export const MOTIF_BRIQUES = '<pattern id="briques-chateau" width="10" height="8" patternUnits="userSpaceOnUse"><rect width="10" height="8" class="brique-fond"/><path class="brique" d="M0 0H10M0 4H10M0 8H10M5 0V4M0 4V8M10 4V8"/></pattern>';

// `bouton` : { id, texte, titre, touche } — le bouton qui y mène (par défaut celui du Donjon Rouge, touche C). Le vieux
// septuaire (donnees/septuaire.json) passe par ici avec le sien.
export function poserChateau({ carte, svg, d, Z = 1, seuil = 0, seuilNoms = 0.6, bouton: B = null, classe = '' }) {      // seuil 0 : le donjon se voit de loin, à tout zoom
  const plan = d?.plan;
  if (!plan?.monde || !plan.lieux?.length) return null;
  const [ox, oy] = plan.monde.origine, s = plan.monde.echelle;
  const monde = (p) => [ox + s * p[0], oy - s * p[1]];
  const occupe = new Map();      // lieu -> camps qui y ont un détachement
  for (const t of d.troupes || []) for (const p of t.postes || []) (occupe.get(p.lieu) || occupe.set(p.lieu, new Set()).get(p.lieu)).add(t.camp);
  const tenu = (l) => {
    const dit = d.lieux?.[l.id]?.tenu_par;
    if (dit) return dit;
    const camps = occupe.get(l.id);
    return !camps ? l.tenu_par || 'inconnu' : camps.size === 1 ? [...camps][0] : 'dispute';
  };

  // ---- le dessin, dans le monde de la carte (il grossit avec le zoom, comme les rues)
  const g = svg('g', { class: `plan-chateau${plan.riche ? ' riche' : ''}${classe ? ' ' + classe : ''}`, transform: `translate(${ox},${oy}) scale(${s},${-s})` });
  carte.gMonde.insertBefore(g, carte.gTraces);      // au-dessus des aplats de puissance, sous les tracés d'ordres
  const enceinte = plan.enceinte_poly || (plan.enceinte ? [[plan.enceinte[0], plan.enceinte[1]], [plan.enceinte[0] + plan.enceinte[2], plan.enceinte[1]], [plan.enceinte[0] + plan.enceinte[2], plan.enceinte[1] + plan.enceinte[3]], [plan.enceinte[0], plan.enceinte[1] + plan.enceinte[3]]] : null);
  let h = '<defs>'
    + '<pattern id="brume-chateau" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="14" height="14" class="brume-fond"/><line x1="0" y1="0" x2="0" y2="14" class="brume-trait"/></pattern>'
    + '<pattern id="paves-chateau" width="16" height="16" patternUnits="userSpaceOnUse"><path class="pave" d="M0 8H16M4 0V8M12 8V16"/></pattern>'
    + MOTIF_BRIQUES
    + '<pattern id="pointes-chateau" width="7" height="7" patternUnits="userSpaceOnUse"><path class="pointe" d="M1.5 5.5L3.5 1.5L5.5 5.5"/></pattern>'
    + '<pattern id="croisillons-chateau" width="9" height="9" patternUnits="userSpaceOnUse"><path class="croisillon" d="M0 0L9 9M9 0L0 9"/></pattern></defs>';
  // l'assise du château cache les maisons du fond ; la brume couvre ce que les hommes n'ont pas vu
  if (enceinte) h += `<polygon class="assise" points="${pts(enceinte)}"/><polygon class="brouillard" points="${pts(enceinte)}" fill="url(#brume-chateau)"/>`;
  // du plus bas au plus haut : les cours, les souterrains, les salles, puis murs, escaliers, tours, portes
  const ordre = { cour: 1, cave: 2, passage: 3, batiment: 4, salle: 4.5, barricade: 5, escalier: 5, mur: 6, tour: 7, porte: 8, echelle: 9 };
  const dessines = plan.lieux.filter((l) => l.genre !== 'dehors' && !l.hors_plan).sort((a, b) => (ordre[a.genre] ?? 5) - (ordre[b.genre] ?? 5));
  const classeLieu = (l) => `lieu g-${l.genre} t-${tenu(l)}${l.niveau ? ' n-' + l.niveau : ''}${l.petite ? ' petite' : ''}${l.cache_aux_noirs ? ' cache' : ''}${plan.riche && l.decor ? ' ' + String(l.decor).split(' ').map((m) => 'd-' + m).join(' ') : ''}${etatPorte(l, d.lieux?.[l.id]) ? ' p-' + etatPorte(l, d.lieux?.[l.id]) : ''}`;
  const corpsLieu = (l) => forme(l, etatPorte(l, d.lieux?.[l.id]), !!plan.riche);
  for (const l of dessines) h += `<g class="${classeLieu(l)}" data-lieu="${esc(l.id)}">${corpsLieu(l)}</g>`;
  if (plan.riche) h += decorPlan(plan);
  g.innerHTML = h;

  const notes = [], noms = [];      // noms : toutes les étiquettes de lieux ; elles ne paraissent qu'au survol (table.js)
  // ---- les noms des lieux : des étiquettes de carte, à taille d'écran constante, visibles de près
  const ecrireNom = (m, l) => {
    const noteDite = d.lieux?.[l.id]?.note || l.note || '', ep = etatPorte(l, d.lieux?.[l.id]), mot = ep ? 'porte ' + ETATS_PORTE[ep] : '';
    const note = mot && !new RegExp(ETATS_PORTE[ep].split(' ').pop().slice(0, 4), 'i').test(l.nom + ' ' + noteDite) ? (noteDite ? mot + ' — ' + noteDite : mot) : noteDite;
    const haut = occupe.has(l.id) ? -34 : 4;      // au-dessus du pion qui s'y tient
    const cache = m.detail ? '' : ' style="display:none"';      // le détail d'un lieu ne paraît que lorsque le pointeur s'en approche (table.js)
    m.el.innerHTML = `<text y="${haut}"${cache}>${l.signe ? esc(l.signe) + ' ' : ''}${esc(l.nom)}</text>` + (note ? `<text class="note" y="${haut - 13}"${cache}>${esc(note)}</text>` : '');
    return !!note;
  };
  for (const l of plan.lieux) {
    if (l.sans_nom || l.hors_plan || !l.point) continue;
    const ou = Array.isArray(l.nom_en) ? monde(l.nom_en) : l.point;      // nom_en : où écrire le nom, quand le centre du lieu est encombré
    const m = carte.marque(carte.gEtiquettes, ou[0], ou[1], (k) => k / Z >= seuilNoms);
    m.el.setAttribute('class', `nom-lieu-chateau g-${l.genre} t-${tenu(l)}${l.niveau ? ' n-' + l.niveau : ''}`);
    m.ptLieu = l.point; m.lieuPlan = l; noms.push(m);
    if (ecrireNom(m, l)) notes.push(m);
  }

  // ---- le plan n'apparaît que de près ; un bouton y mène
  const xs = (enceinte || []).map((q) => monde(q)[0]), ys = (enceinte || []).map((q) => monde(q)[1]);
  const cadre = enceinte ? [Math.min(...xs) - 70, Math.min(...ys) - 45, Math.max(...xs) + 110, Math.max(...ys) + 45] : null;
  const suivre = (v) => { g.style.display = v.k / Z >= seuil ? '' : 'none'; };
  carte.on('vue', suivre); suivre(carte.vue);
  const outils = document.getElementById('outils-carte');
  if (outils && cadre) {
    const B2 = B || { id: 'bouton-chateau', texte: '🏰 Château', titre: 'Zoomer sur le Donjon Rouge : ses murs, ses tours, ses escaliers, et qui s\'y tient (touche C)', touche: 'c' };
    const bouton = Object.assign(document.createElement('button'), { type: 'button', id: B2.id, textContent: B2.texte, title: B2.titre });
    const groupe = Object.assign(document.createElement('div'), { className: 'groupe' });
    groupe.append(bouton); outils.append(groupe);
    // Un plan à plusieurs niveaux (plan.niveaux) : un second bouton passe d'un niveau au suivant (surface, intérieurs, sous-sol). Le style fait le reste (style.css).
    if (Array.isArray(plan.niveaux) && plan.niveaux.length > 1) {
      const racine = document.documentElement, bascule = Object.assign(document.createElement('button'), { type: 'button', id: 'bouton-niveau-chateau' });
      const montrer = (i) => {
        const n = plan.niveaux[i];
        racine.dataset.niveauChateau = n.id;
        bascule.textContent = n.bouton || n.nom; bascule.dataset.i = i;
        bascule.title = 'Niveau montré : ' + n.nom + ' — cliquer pour passer à : ' + plan.niveaux[(i + 1) % plan.niveaux.length].nom;
      };
      bascule.addEventListener('click', () => montrer((Number(bascule.dataset.i) + 1) % plan.niveaux.length));
      montrer(0); groupe.append(bascule);
    }
    const aller = () => carte.cadrer(...cadre, 20);
    bouton.addEventListener('click', aller);
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key.toLowerCase() === B2.touche) aller();
    });
  }
  // En cours de tour, les détachements ont bougé, une porte a cédé : qui tient chaque lieu se reteinte, chaque lieu
  // (porte ouverte, enfoncée…) et sa note se redessinent, sans refaire le plan.
  const majTenue = (d2) => {
    d = d2; occupe.clear();
    for (const t of d.troupes || []) for (const p of t.postes || []) (occupe.get(p.lieu) || occupe.set(p.lieu, new Set()).get(p.lieu)).add(t.camp);
    for (const el of g.querySelectorAll('.lieu[data-lieu]')) {
      const l = plan.lieux.find((q) => q.id === el.dataset.lieu);
      if (!l) continue;
      el.setAttribute('class', classeLieu(l));
      el.innerHTML = corpsLieu(l);
    }
    notes.length = 0;
    for (const m of noms) {
      for (const c of [...m.el.classList]) if (c.startsWith('t-')) m.el.classList.remove(c);
      m.el.classList.add('t-' + tenu(m.lieuPlan));
      if (ecrireNom(m, m.lieuPlan)) notes.push(m);
    }
  };
  return { notes, noms, cadre, monde, majTenue, nomDe: (id) => plan.lieux.find((l) => l.id === id)?.nom || id };
}
