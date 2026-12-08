// SUR LA CARTE DU ROYAUME : QUI TIENT QUOI.
//
// Chaque place de donnees/theatre/lieux.json porte sa maison et son parti au départ de la campagne (`maison`, `camp` :
// noirs | verts | dispute | inconnu ; écrits dans outils/export-theatre.tables.py). Ici :
//   - le blason de la maison posé sur la place (pions/blasons/, écrits par pions/generer-blasons.mjs), cerné de la couleur
//     du parti, et le nom de la maison dessous ; sans blason connu : un simple anneau de cette couleur ;
//   - les royaumes hors carte (lieux de genre « sortie » qui ont une maison : le Nord, l'Ouest, le Bief, Dorne, les Îles de
//     Fer) en cartouche sur le bord par où leurs osts entrent.
// Rien de secret : c'est la même carte pour les deux camps.
//
//   creerMaisonsRoyaume({ carte, svg, reperes, bornes })

const CAMP = {
  noirs: { c: '#a3182b', mot: 'pour Rhaenyra' },
  verts: { c: '#2e7d32', mot: 'pour Aegon II' },
  dispute: { c: '#c58a00', mot: 'hésite : à gagner' },
  inconnu: { c: '#77706a', mot: 'à l’écart' },
};
const STYLE = `
.maison-royaume circle { fill: none; stroke-width: 3; }
.maison-royaume path.cerne { fill: #fffdf6; stroke-linejoin: round; }
.maison-royaume text { font-size: 10.5px; font-weight: 700; paint-order: stroke; stroke: #fffdf6; stroke-width: 3px; stroke-linejoin: round; }
.royaume-hors-carte rect { fill: #fffdf6; stroke-width: 2; }
.royaume-hors-carte text { font-size: 11px; fill: #1b1512; }
.royaume-hors-carte text.titre { font-size: 12px; font-weight: 700; }
html[data-ciel="nuit"] .maison-royaume text { stroke: rgba(20, 18, 28, .9); }
.masquer-reperes .maison-royaume, .masquer-reperes .royaume-hors-carte { display: none; }
`;

const plat = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cleDe = (maison) => (/^targaryen/i.test(maison) ? plat(maison) : plat(maison.replace(/\s*\(.*\)$/, '')));

export async function creerMaisonsRoyaume({ carte, svg, reperes, bornes }) {
  let blasons = {}, ECU = '';
  try { const j = await (await fetch('/pions/blasons/index.json')).json(); blasons = j.blasons || {}; ECU = j.ecu || ''; } catch { /* sans blasons : des anneaux */ }
  // un écu de largeur l (pixels), son coin haut-gauche en (x, y) : le cerne de la couleur du parti, puis l'image
  const ecu = (el, b, x, y, l, couleur) => {
    const k = l / 12;
    svg('path', { class: 'cerne', d: ECU, transform: `translate(${x + 6 * k},${y + 7 * k}) scale(${k})`, stroke: couleur, 'stroke-width': 3.2 / k }, el);
    svg('image', { href: '/pions/' + b.fichier, x, y, width: l, height: l * 15.4 / 12 }, el);
  };
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const [x0, y0, x1, y1] = bornes;
  for (const r of reperes) {
    if (!r.maison || r.genre === 'mer') continue;
    const camp = CAMP[r.camp] || CAMP.inconnu;
    const m = carte.marque(carte.gEtiquettes, r.x, r.y);
    const titre = svg('title', {}, m.el);
    const b = ECU ? blasons[cleDe(r.maison)] : null;
    titre.textContent = `${r.nom} — maison ${r.maison}, ${camp.mot}.${b?.note ? ' Armes : ' + b.note + '.' : ''}${r.note ? ' ' + r.note : ''}`;
    if (r.genre !== 'sortie') {
      m.el.setAttribute('class', 'maison-royaume');
      const imp = r.importance ?? 1, l = imp >= 3 ? 24 : imp === 2 ? 19 : 14;
      if (b) ecu(m.el, b, -l / 2, -l * 0.62, l, camp.c); else svg('circle', { r: imp >= 3 ? 7.5 : 6, stroke: camp.c }, m.el);
      if (imp >= 2) { const t = svg('text', { x: b ? l / 2 + 3 : 9, y: 16, fill: camp.c }, m.el); t.textContent = r.maison.replace(/\s*\(.*\)$/, ''); }
      continue;
    }
    // un royaume hors carte : un cartouche, poussé vers l'intérieur de la carte depuis le bord où il se tient
    m.el.setAttribute('class', 'royaume-hors-carte');
    const g = b ? 24 : 0, l1 = r.nom.replace(/,.*$/, ''), l2 = `${r.maison} · ${camp.mot}`, w = Math.max(l1.length * 7.4, l2.length * 6.1) + 16 + g, h = 34;
    const ouest = r.x - x0 < 3, est = x1 - r.x < 3, nord = y1 - r.y < 3, sud = r.y - y0 < 3;
    const dx = ouest ? 8 : est ? -w - 8 : -w / 2, dy = nord ? 8 : sud ? -h - 8 : -h / 2;
    svg('rect', { x: dx, y: dy, width: w, height: h, rx: 6, stroke: camp.c }, m.el);
    if (b) ecu(m.el, b, dx + 6, dy + 4.5, 19.5, camp.c);
    svg('text', { x: dx + 8 + g, y: dy + 14, class: 'titre' }, m.el).textContent = l1;
    svg('text', { x: dx + 8 + g, y: dy + 28, fill: camp.c }, m.el).textContent = l2;
  }
}
