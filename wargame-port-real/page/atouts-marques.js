// Les marques des atouts sur la carte : un petit sceau à six pans sur un pion, une porte, un lieu ou une rue.
//
// Ce module ne sait rien de la carte : on lui donne de quoi poser un groupe SVG à un point du monde. Il dessine à
// partir de la VUE d'un camp (outils/atouts-vue.mjs, `vue.marques`), jamais du registre entier : ce qu'un camp n'a pas
// le droit de voir n'arrive pas jusqu'ici.
//
//   import { chargerIcones, poserMarques, bandeauAtouts } from './atouts-marques.js';
//   const icones = await chargerIcones();                       // pions/atouts/index.json
//   poserMarques({ marques: etat.atouts.marques, icones,
//     poser: (x, y) => carte.marque(carte.gDessus, x, y).el,    // un <g> tenu au point (x, y), à taille d'écran constante
//     trait: (x1, y1, x2, y2) => …,                             // (facultatif) un <line> en coordonnées du monde, pour une rue
//     pions: new Map([[id, { x, y }], …]),                      // où sont les pions que ce camp voit (forces et observations)
//   });
//   bandeauAtouts(document.getElementById('atouts'), etat.atouts, icones);   // les atouts sans place sur la carte
//
// Une marque à soi a le bord plein ; une marque de l'adversaire (révélée) a le bord pointillé et un point rouge ;
// une marque servie est pâle. Plusieurs marques sur la même cible se rangent côte à côte.

const NS = 'http://www.w3.org/2000/svg';
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HEX = 'M-6.6 -12 H6.6 L13.4 0 L6.6 12 H-6.6 L-13.4 0 Z';
const CAMP = { noirs: '#b3261e', verts: '#c9a227' };

export async function chargerIcones(base = '/pions/atouts/') {
  const index = await (await fetch(base + 'index.json')).json();
  index.base = base;
  index.parId = new Map(index.atouts.map((a) => [a.id, a]));
  return index;
}

/** Le dessin d'un sceau de marque, centré en (0, 0), environ 27 px de large. Rend le texte SVG. */
export function sceauSvg(m, icones) {
  const ic = icones.parId.get(m.icone) || icones.parId.get(m.atout);
  const fam = icones.familles[ic?.famille] || { accent: '#d9a92b' };
  const etrangere = !m.a_soi, servie = m.etat === 'servi';
  const usage = m.usages_restants == null ? '' : `${m.usages_restants} usage${m.usages_restants > 1 ? 's' : ''} restant${m.usages_restants > 1 ? 's' : ''}`;
  const description = [m.nom, m.cible?.nom || (m.cible?.genre === 'camp' ? 'effet sur le camp' : ''), etrangere ? 'atout adverse révélé' : m.revele ? 'connu de l’ennemi' : '', servie ? 'servi' : '', usage, m.regle].filter(Boolean).join(' — ');
  return `<g class="marque-atout${etrangere ? ' adverse' : ''}${servie ? ' servie' : ''}" opacity="${servie ? 0.45 : 1}" tabindex="0" role="img" aria-label="${esc(description)}">`
    + `<title>${esc(description)}</title>`
    + `<path d="${HEX}" transform="scale(1.16)" fill="${CAMP[m.camp] || '#000'}" opacity="0.9"/>`
    + `<path d="${HEX}" fill="${icones.fond}" stroke="${fam.accent}" stroke-width="1.6" stroke-linejoin="round"${etrangere ? ' stroke-dasharray="3 2"' : ''}/>`
    + `<g transform="translate(-8.6 -8.6) scale(0.27)">${ic?.glyphe || ''}</g>`
    + (etrangere ? '<circle cx="10.5" cy="-10" r="3.2" fill="#e5402f" stroke="#1a1010" stroke-width="1"/>' : '')
    + (m.usages_restants != null && m.cible?.genre === 'camp' ? `<text x="11" y="12" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" font-weight="700" fill="#fff4e6" stroke="#16181c" stroke-width="2.4" paint-order="stroke">${m.usages_restants}</text>` : '')
    + '</g>';
}

// où poser la marque d'une cible : rend { x, y, dx, dy } (dx, dy = décalage d'écran, en pixels) ou null si on ne sait pas
function placeDe(c, pions) {
  if (c.genre === 'pion') { const p = pions?.get(c.id); return p && p.x != null ? { x: p.x, y: p.y, dx: 15, dy: -15 } : null; }   // au coin du pion
  if (c.genre === 'porte') return c.x != null ? { x: c.x, y: c.y, dx: 0, dy: -19 } : null;                                         // au-dessus de la porte
  if (c.genre === 'rue') return { x: (c.x1 + c.x2) / 2, y: (c.y1 + c.y2) / 2, dx: 0, dy: 0 };
  if (c.genre === 'lieu') return c.x != null ? { x: c.x, y: c.y, dx: 0, dy: c.sorte === 'secteur' ? 22 : 0 } : null;             // sous le nom du secteur
  return null;
}

/**
 * Pose les marques qui ont une place sur la carte. Rend { posees, sans_place } : les marques sans place (cible « camp »,
 * ou pion que ce camp ne voit pas) sont à donner à bandeauAtouts.
 */
export function poserMarques({ marques, icones, poser, trait = null, pions = null, campPoint = null }) {
  styles();
  const posees = [], sansPlace = [], rang = new Map();
  for (const m of marques || []) {
    const c = m.cible || { genre: 'camp' }, place = c.genre === 'camp' && campPoint?.x != null && campPoint?.y != null
      ? { x: campPoint.x, y: campPoint.y, dx: 0, dy: -20 }
      : placeDe(c, pions);
    if (!place) { sansPlace.push(m); continue; }
    const cle = `${c.genre}:${c.id}`, n = rang.get(cle) || 0;
    rang.set(cle, n + 1);
    if (c.genre === 'rue' && trait) {
      // le tiers du milieu du passage, en pointillé : la rue piégée, pas tout le trajet entre deux centres de secteur
      const l = trait(c.x1 + (c.x2 - c.x1) / 3, c.y1 + (c.y2 - c.y1) / 3, c.x1 + (2 * (c.x2 - c.x1)) / 3, c.y1 + (2 * (c.y2 - c.y1)) / 3);
      l?.setAttribute('class', 'rue-atout' + (m.etat === 'servi' ? ' servie' : ''));
    }
    const g = poser(place.x, place.y);
    if (c.genre === 'camp' && campPoint?.pion && g?._marque) g._marque.ancre = campPoint.pion;
    g.classList?.add('porte-marque-atout');
    const interieur = document.createElementNS(NS, 'g');
    interieur.setAttribute('transform', `translate(${place.dx + n * 25} ${place.dy})`);
    interieur.innerHTML = sceauSvg(m, icones);
    g.appendChild(interieur);
    posees.push({ marque: m, el: g });
  }
  return { posees, sans_place: sansPlace };
}

/** Le bandeau des atouts d'un camp : tous ses atouts (ceux de la carte aussi), puis ce qu'il sait de ceux de l'adversaire. */
export function bandeauAtouts(conteneur, vue, icones) {
  styles();
  const puce = (e, aSoi) => {
    const ic = icones.parId.get(e.marque?.icone || e.atout), servi = e.etat === 'servi';
    const cibles = (e.cibles || []).map((c) => `<span class="${c.servi ? 'servie' : ''}">${esc(c.nom || c.id)}</span>`).join(', ');
    const compte = e.usages_restants != null ? `<em>${e.usages_restants} ${e.quantite > 1 ? `sur ${e.quantite}` : 'usage' + (e.usages_restants > 1 ? 's' : '')}</em>` : '';
    return `<li class="${servi ? 'servi' : ''}${aSoi ? '' : ' adverse'}" title="${esc(e.regle)}"><img src="${icones.base}${ic?.fichier || ''}" alt="" width="38" height="38"><div><b>${esc(e.nom)}</b>${compte}${cibles ? `<small>${cibles}</small>` : ''}${servi ? '<small>servi</small>' : ''}${aSoi && e.revele ? '<small class="su">l\'adversaire le sait</small>' : ''}</div></li>`;
  };
  const miens = (vue.atouts || []).map((e) => puce(e, true)).join(''), autres = (vue.adverses || []).map((e) => puce(e, false)).join('');
  conteneur.classList.add('bandeau-atouts');
  conteneur.innerHTML = `<h3>Vos atouts</h3><ul>${miens || '<li class="rien">Aucun.</li>'}</ul>`
    + `<h3>Ce que vous savez de ceux de l'adversaire</h3><ul>${autres || '<li class="rien">Rien encore : un atout ne se révèle que lorsqu\'il joue.</li>'}</ul>`;
}

let stylesPoses = false;
function styles() {
  if (stylesPoses) return; stylesPoses = true;
  const s = document.createElement('style');
  s.textContent = `.bandeau-atouts h3{font:600 12px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#a9a391;margin:14px 0 6px}
.bandeau-atouts ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.bandeau-atouts li{display:flex;gap:9px;align-items:center;background:#1d2026;border:1px solid #2c313a;border-radius:7px;padding:5px 8px}
.bandeau-atouts li.adverse{border-style:dashed;border-color:#7a3a33}.bandeau-atouts li.servi{opacity:.5}.bandeau-atouts li.rien{color:#a9a391;font-style:italic;border:0;background:none;padding:0}
.bandeau-atouts b{display:block;font:600 14px Georgia,serif;color:#e8e4da}.bandeau-atouts small{display:block;font:12px/1.3 system-ui,sans-serif;color:#a9a391}
.bandeau-atouts small .servie{text-decoration:line-through}.bandeau-atouts small.su{color:#e0a15a}.bandeau-atouts em{font:600 11.5px system-ui,sans-serif;font-style:normal;color:color-mix(in srgb, #16181c var(--part-texte, 100%), var(--nuit-texte, #efe7d6));background:color-mix(in srgb, #d9a92b var(--part-jour, 100%), var(--nuit-fond, #1c1917));border-radius:9px;padding:0 7px}
.marque-atout{cursor:help;pointer-events:all}.marque-atout:focus{filter:drop-shadow(0 0 3px #fff);outline:none}
.rue-atout{stroke:#8fb7a2;stroke-width:5;stroke-dasharray:3 7;stroke-linecap:round;fill:none}.rue-atout.servie{opacity:.4}`;
  document.head.appendChild(s);
}
