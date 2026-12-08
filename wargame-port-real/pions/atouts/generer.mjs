// Engendre une icône SVG par atout (120 × 120), l'index et la planche d'aperçu.
//
//   node pions/atouts/generer.mjs
//
// Tout ce qui est dans pions/atouts/ (sauf ce fichier) est réécrit : on règle ICI. Même principe que pions/generer.py.
// Un atout n'est pas un pion : il a sa forme à lui, un SCEAU à six pans, pour qu'on ne le prenne jamais pour une unité
// (carré = troupe ou navire, losange = dragon, rond = personne). Le bord dit la famille ; un handicap a le bord rompu.
// Un dessin tient dans une boîte 64 × 64 et reçoit trois couleurs : I l'encre, A l'accent de la famille, F le fond.
// index.json porte aussi le dessin nu (`glyphe`) : page/atouts-marques.js s'en sert pour les marques de la carte.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const cat = JSON.parse(fs.readFileSync(path.join(ICI, '..', '..', 'donnees', 'atouts.json'), 'utf8'));

const FOND = '#201c18', FOND2 = '#2e2822', ENCRE = '#f1e8cc';
const FAMILLES = {
  personnes: { accent: '#b08be0', texte: '#16101f' },
  intelligences: { accent: '#d9a92b', texte: '#1a1408' },
  preparatifs: { accent: '#8fb7a2', texte: '#0f1a14' },
  renseignement: { accent: '#d8cfb4', texte: '#1a1710' },
  ciel: { accent: '#6fb3d9', texte: '#0b1820' },
  handicaps: { accent: '#c0473c', texte: '#fff1ea' },
};
const T = (d, c, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra ? ' ' + extra : ''}/>`;
const P = (d, c, extra = '') => `<path d="${d}" fill="${c}"${extra ? ' ' + extra : ''}/>`;
const C = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const O = (x, y, r, c, w = 3, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"${extra ? ' ' + extra : ''}/>`;
const E = (x, y, rx, ry, fill, stroke, w = 2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const ARCHE = 'M14 58 V26 Q14 8 32 8 Q50 8 50 26 V58 Z';
const OEIL = 'M8 32 Q32 10 56 32 Q32 54 8 32 Z';

const DESSINS = {
  'otage-de-sang-royal': (I, A) => P('M17 23 L21 9 L27 18 L32 7 L37 18 L43 9 L47 23 Z', A) + T('M14 30 H50 M14 57 H50', I, 3.4) + T('M21 30 V57 M32 30 V57 M43 30 V57', I, 3.4),
  'otage-de-maison': (I, A) => P('M21 6 h22 v9 q0 10 -11 14 q-11 -4 -11 -14 Z', A) + T('M14 35 H50 M14 58 H50', I, 3.4) + T('M21 35 V58 M32 35 V58 M43 35 V58', I, 3.4),
  'personne-a-l-abri': (I, A) => T('M8 30 L32 9 L56 30', A, 4) + C(32, 35, 6.5, I) + P('M19 59 Q19 44 32 44 Q45 44 45 59 Z', I),
  'transfuge-de-marque': (I, A) => C(21, 19, 6.5, I) + P('M9 45 Q9 30 21 30 Q33 30 33 45 Z', I) + T('M36 23 H55 M48 16 L55 23 L48 30', A, 3.4) + T('M55 48 H36 M43 41 L36 48 L43 55', A, 3.4),
  champion: (I, A) => T('M15 52 Q6 34 17 16 M49 52 Q58 34 47 16', A, 2.8) + P('M30.3 5 h3.4 v35 h-3.4 Z', I) + P('M32 2 l2.6 4.5 h-5.2 Z', I) + P('M22 40 h20 v3.6 h-20 Z', A) + P('M30.3 43.6 h3.4 v9 h-3.4 Z', I) + C(32, 56, 3.4, A),
  'mestre-et-barbiers': (I, A) => P('M26 9 h12 v15 h15 v12 h-15 v15 h-12 v-15 h-15 v-12 h15 Z', I) + C(32, 30, 4.5, A),
  'porte-felee': (I, A, F) => P(ARCHE, I) + T('M35 9 L27 23 L37 34 L26 46 L33 58', F, 4.6) + T('M35 9 L27 23 L37 34 L26 46 L33 58', A, 2.2),
  'porte-achetee': (I, A, F) => P(ARCHE, I) + T('M32 9 V58', F, 2) + C(43, 45, 12, F) + C(43, 45, 10, A) + O(43, 45, 5.5, F, 2),
  'espions-dans-la-place': (I, A, F) => T(OEIL, I, 3.4) + C(32, 32, 8.5, A) + C(32, 32, 3.2, F),
  'capitaine-retourne': (I, A, F) => P('M17 8 h30 v20 q0 20 -15 26 q-15 -6 -15 -26 Z', A) + T('M23 30 a9 9 0 1 1 9 9', F, 3.4) + P('M33 33 l-8 6 l8 6 Z', F),
  'poterne-oubliee': (I, A, F) => P('M8 58 V18 h7 v6 h7 v-6 h7 v6 h6 v-6 h7 v6 h7 v-6 h7 V58 Z', I) + P('M25 58 V43 q0 -8 7 -8 q7 0 7 8 V58 Z', A) + C(35, 49, 1.9, F),
  'feu-aux-greniers': (I, A) => P('M32 5 C39 17 49 24 45 38 C43 46 37 50 32 50 C27 50 19 46 19 36 C19 30 23 27 25 21 C27 27 30 27 30 23 C30 17 30 11 32 5 Z', A) + T('M10 58 H54', I, 4) + T('M17 58 V52 M47 58 V52', I, 3.2),
  'caches-de-feu-gregeois': (I, A, F) => P('M32 3 C37 11 41 13 39 20 C38 23 35 24 32 24 C29 24 25 22 26 17 C27 13 31 10 32 3 Z', A) + P('M27 24 h10 v6 h-10 Z', I) + P('M24 30 h16 l6 10 v12 q0 6 -6 6 h-16 q-6 0 -6 -6 v-12 Z', I) + T('M23 46 q4.5 -4 9 0 t9 0', F, 2.4),
  'porte-muree': (I, A, F) => P(ARCHE, I) + T('M14 26 H50 M14 36 H50 M14 46 H50', F, 2.2) + T('M24 15 V26 M40 15 V26 M32 26 V36 M22 36 V46 M42 36 V46 M32 46 V58', F, 2.2) + T('M10 58 H54', A, 3.4),
  'chausse-trapes': (I, A) => T('M32 28 L32 8 M32 28 L13 39 M32 28 L51 39', I, 4) + C(32, 28, 4.5, I) + E(15, 53, 7.5, 4.5, 'none', A, 2.8) + E(32, 53, 7.5, 4.5, 'none', A, 2.8) + E(49, 53, 7.5, 4.5, 'none', A, 2.8),
  'larys-a-l-oeuvre': (I, A) => C(9, 32, 4.5, I) + T('M18 24 q7 8 0 16 M26 18 q12 14 0 28 M34 12 q18 20 0 40', A, 3.2) + T('M50 19 q8 2 8 13 q0 8 -6 12 q-2 7 -7 7', I, 3.4),
  'contre-espionnage': (I, A, F) => T(OEIL, I, 3.4) + C(32, 32, 8.5, I) + C(32, 32, 3.2, F) + T('M12 55 L52 9', F, 7) + T('M12 55 L52 9', A, 3.8),
  'reserve-de-vivres': (I, A, F) => P('M26 9 q6 4 12 0 l-2 9 h-8 Z', I) + P('M20 24 q12 -6 24 0 q9 14 6 29 q-18 8 -36 0 q-3 -15 6 -29 Z', I) + T('M24 22 q8 4 16 0', A, 3.2) + T('M32 34 V53 M32 41 l-6 -4 M32 41 l6 -4 M32 48 l-6 -4 M32 48 l6 -4', F, 2.4),
  'cloches-d-alarme': (I, A) => P('M32 7 q4 0 4 4 q12 4 12 20 v10 l6 8 H10 l6 -8 v-10 q0 -16 12 -20 q0 -4 4 -4 Z', I) + C(32, 55, 4.6, A) + T('M6 20 q-4 9 0 18 M58 20 q4 9 0 18', A, 2.8),
  'plan-vole': (I, A, F) => P('M12 10 h30 v40 h-30 Z', I) + T('M18 20 h18 M18 28 h18 M18 36 h11', F, 2.4) + T('M36 42 L56 58', F, 7) + T('M36 42 L56 58 M56 58 h-10 M56 58 v-10', A, 3.6),
  'faux-roster': (I, A) => T('M15 59 V8', I, 3.4) + P('M15 8 h19 l-5.5 7.5 l5.5 7.5 h-19 Z', I) + T('M41 59 V16', A, 2.6, 'stroke-dasharray="3.5 4"') + T('M41 16 h17 l-5 7 l5 7 h-17', A, 2.6, 'stroke-dasharray="3.5 4"'),
  'corbeaux-interceptes': (I, A, F) => P('M7 33 q9 -15 24 -11 l11 -9 l-2 11 q11 4 13 17 q-13 -5 -21 0 q-11 6 -19 1 q6 -4 4 -9 Z', I) + C(35, 25, 1.8, F) + T('M12 55 H50 M41 48 L50 55 L41 62', A, 3.4) + T('M22 49 V61', A, 3.4),
  'etat-major-rode': (I, A) => T('M13 24 L32 12 L51 24', A, 4.6) + T('M13 38 L32 26 L51 38 M13 52 L32 40 L51 52', I, 4.6),
  'or-des-banquiers': (I, A, F) => E(26, 50, 15, 6, A, F, 2) + E(26, 42, 15, 6, A, F, 2) + E(26, 34, 15, 6, A, F, 2) + E(26, 26, 15, 6, A, F, 2) + C(47, 43, 11, F) + C(47, 43, 9.5, I) + O(47, 43, 5, F, 2),
  'vhagar-rappele': (I, A) => P('M5 38 Q19 8 59 9 Q47 15 45 25 Q53 23 57 29 Q45 29 41 39 Q47 39 49 45 Q37 41 29 49 Q21 41 5 38 Z', I) + T('M14 58 H46 M38 51 L46 58', A, 3.6),
  'dragon-affame': (I, A) => T('M18 44 L44 18', I, 6.5) + C(14, 41, 5.5, I) + C(21, 48, 5.5, I) + C(41, 14, 5.5, I) + C(48, 21, 5.5, I) + T('M40 52 h16', A, 4.4),
  'nuit-sans-lune': (I, A) => O(29, 31, 17, I, 3.2, 'stroke-dasharray="5 5"') + P('M50 8 l2.6 5.4 l5.4 2.6 l-5.4 2.6 l-2.6 5.4 l-2.6 -5.4 l-5.4 -2.6 l5.4 -2.6 Z', A) + P('M52 42 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 Z', A) + P('M10 50 l1.6 3.4 l3.4 1.6 l-3.4 1.6 l-1.6 3.4 l-1.6 -3.4 l-3.4 -1.6 l3.4 -1.6 Z', A),
  'brume-sur-la-baie': (I, A) => T('M6 18 q8.5 -7 17 0 t17 0 t17 0', I, 3.4) + T('M6 33 q8.5 -7 17 0 t17 0 t17 0', A, 3.4) + T('M6 48 q8.5 -7 17 0 t17 0 t17 0', I, 3.4),
  'vent-contraire': (I, A) => T('M57 21 H23 q-8 0 -8 -6.5 q0 -6 6 -6 q5 0 5 5', I, 3.4) + T('M57 36 H12 M21 28 L12 36 L21 44', A, 3.8) + T('M57 51 H31 q-6 0 -6 4.5', I, 3.4),
  'chef-retenu-ailleurs': (I, A) => P('M19 6 h26 v5 l-9.5 21 l9.5 21 v5 h-26 v-5 l9.5 -21 l-9.5 -21 Z', I) + P('M25 52 h14 l-7 -13 Z', A) + P('M27 14 h10 l-5 9 Z', A),
  'flotte-en-retard': (I, A) => P('M5 42 h40 l-6 13 h-28 Z', I) + T('M24 42 V13', I, 3.2) + P('M26 15 l13 22 h-13 Z', I) + O(49, 18, 9.5, A, 3) + T('M49 12 V18 L53.5 21', A, 2.8),
  'solde-impayee': (I, A, F) => T('M22 23 q-13 14 -8 29 q18 8 36 0 q5 -15 -8 -29 Z', I, 3.4) + T('M22 23 q10 -5 20 0 M26 15 l-4 8 M38 15 l4 8', I, 3.2) + T('M12 57 L52 13', F, 7) + T('M12 57 L52 13', A, 3.8),
  'ville-affamee': (I, A) => T('M9 34 h46 q-2 20 -23 20 q-21 0 -23 -20 Z', I, 3.6) + T('M21 9 L43 25 M43 9 L21 25', A, 4),
  'arsenal-vide': (I, A) => T('M16 55 V18 M32 55 V18 M48 55 V18', I, 3.6) + P('M16 7 l5 11 h-10 Z', A) + P('M32 7 l5 11 h-10 Z', A) + P('M48 7 l5 11 h-10 Z', A) + T('M9 57 H55', I, 3.6),
};
// le nom court qui tient dans le bandeau du sceau
const COURT = {
  'otage-de-sang-royal': 'Otage royal', 'otage-de-maison': 'Otage', 'personne-a-l-abri': "À l'abri", 'transfuge-de-marque': 'Transfuge', champion: 'Champion', 'mestre-et-barbiers': 'Mestre',
  'porte-felee': 'Fêlée', 'porte-achetee': 'Achetée', 'espions-dans-la-place': 'Espions', 'capitaine-retourne': 'Retourné', 'poterne-oubliee': 'Poterne', 'feu-aux-greniers': 'Greniers',
  'caches-de-feu-gregeois': 'Grégeois', 'porte-muree': 'Murée', 'chausse-trapes': 'Chaînes', 'larys-a-l-oeuvre': 'Larys', 'contre-espionnage': 'Contre-esp.', 'reserve-de-vivres': 'Vivres', 'cloches-d-alarme': 'Cloches',
  'plan-vole': 'Plan volé', 'faux-roster': 'Faux roster', 'corbeaux-interceptes': 'Corbeaux', 'etat-major-rode': 'État-major', 'or-des-banquiers': 'Or',
  'vhagar-rappele': 'Vhagar', 'dragon-affame': 'Affamé', 'nuit-sans-lune': 'Sans lune', 'brume-sur-la-baie': 'Brume', 'vent-contraire': 'Vent',
  'chef-retenu-ailleurs': 'Chef retenu', 'flotte-en-retard': 'Flotte', 'solde-impayee': 'Solde', 'ville-affamee': 'Faim', 'arsenal-vide': 'Arsenal',
};
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function sceau(a) {
  const f = FAMILLES[a.famille], handicap = a.famille === 'handicaps';
  const HEX = 'M31 5 H89 L116 60 L89 115 H31 L4 60 Z', HEX2 = 'M35 12 H85 L108.5 60 L85 108 H35 L11.5 60 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${esc(a.nom)}">
<title>${esc(a.nom)}</title>
<path d="${HEX}" fill="${FOND}" stroke="${f.accent}" stroke-width="5" stroke-linejoin="round"${handicap ? ' stroke-dasharray="14 6"' : ''}/><path d="${HEX2}" fill="${FOND2}" stroke="${f.accent}" stroke-width="1" opacity="0.9"/>
<path d="M18.5 89.5 H101.5 L89.8 113.5 H30.2 Z" fill="${f.accent}"/>
<g transform="translate(29 16) scale(0.97)">${DESSINS[a.marque.icone](ENCRE, f.accent, FOND2)}</g>
<text x="60" y="105" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${COURT[a.id].length > 10 ? 8.6 : COURT[a.id].length > 8 ? 9.6 : 10.5}" font-weight="700" letter-spacing="0.2" fill="${f.texte}">${esc(COURT[a.id])}</text>
</svg>
`;
}

const index = { _lisez_moi: "Une icône par atout, 120 × 120, en forme de sceau à six pans. Engendré par pions/atouts/generer.mjs : ne rien écrire ici à la main. `glyphe` : le dessin nu, boîte 64 × 64, pour les marques de la carte (page/atouts-marques.js).", fond: FOND, fond2: FOND2, encre: ENCRE, familles: FAMILLES, atouts: [] };
const manquants = cat.atouts.filter((a) => !DESSINS[a.marque.icone] || !COURT[a.id]).map((a) => a.id);
if (manquants.length) { console.error('Dessin ou nom court manquant pour : ' + manquants.join(', ')); process.exit(1); }
for (const a of cat.atouts) {
  fs.writeFileSync(path.join(ICI, `${a.marque.icone}.svg`), sceau(a));
  index.atouts.push({ id: a.id, nom: a.nom, court: COURT[a.id], famille: a.famille, fichier: `${a.marque.icone}.svg`, cible: a.marque.cible, glyphe: DESSINS[a.marque.icone](ENCRE, FAMILLES[a.famille].accent, FOND2) });
}
fs.writeFileSync(path.join(ICI, 'index.json'), JSON.stringify(index, null, 1) + '\n');

// la planche : tout voir d'un coup, par famille, avec le prix, le camp et la cible de la marque
const CIBLE = { pion: 'sur un pion', porte: 'sur une porte', lieu: 'sur un lieu', rue: 'sur une rue', camp: 'au bandeau du camp' };
const camps = (a) => (a.camps.length === 2 ? 'les deux camps' : a.camps[0] === 'attaquant' ? 'attaquant' : 'défenseur');
const planche = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Planche des atouts</title>
<style>body{font:15px/1.45 Georgia,'Times New Roman',serif;background:#16181c;color:#e8e4da;margin:0;padding:22px 26px 60px}h1{font-size:23px;margin:0 0 4px}h2{font-size:17px;margin:26px 0 10px;padding-bottom:5px;border-bottom:1px solid #3a3f49}p.chapeau{color:#a9a391;margin:0 0 6px;max-width:900px}
.grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.carte{display:flex;gap:12px;background:#1d2026;border:1px solid #2c313a;border-radius:8px;padding:10px 12px}.carte img{width:84px;height:84px;flex:none}
.carte b{display:block;font-size:15px}.carte small{color:#a9a391;display:block;font:12.5px/1.35 system-ui,sans-serif}.prix{font:600 12.5px system-ui,sans-serif;color:#16181c;background:#d9a92b;border-radius:10px;padding:1px 8px;display:inline-block;margin:3px 0}.prix.rend{background:#c0473c;color:#fff1ea}
.petits{display:flex;gap:18px;align-items:center;margin:8px 0 0;color:#a9a391;font:13px system-ui,sans-serif}.petits img{vertical-align:middle}</style>
<h1>Les atouts — planche des marques</h1>
<p class="chapeau">Un sceau à six pans par atout : jamais un pion. Le bord dit la famille ; un bord rompu, un handicap. Engendré par <code>pions/atouts/generer.mjs</code> à partir de <code>donnees/atouts.json</code> (${cat.atouts.length} atouts).</p>
<p class="petits">Sur la carte, à taille de marque : ${[26, 34, 44].map((t) => `<span><img src="porte-felee.svg" width="${t}" height="${t}" alt=""> <img src="caches-de-feu-gregeois.svg" width="${t}" height="${t}" alt=""> <img src="chef-retenu-ailleurs.svg" width="${t}" height="${t}" alt=""> ${t} px</span>`).join('')}</p>
${Object.entries(cat.familles).map(([fid, fnom]) => `<h2>${esc(fnom)}</h2>\n<div class="grille">\n${cat.atouts.filter((a) => a.famille === fid).map((a) => `<div class="carte"><img src="${a.marque.icone}.svg" alt="${esc(a.nom)}"><div><b>${esc(a.nom)}</b><span class="prix${a.prix < 0 ? ' rend' : ''}">${a.prix < 0 ? 'rend ' + -a.prix : a.prix} pts${a.max > 1 ? ' la part, ' + a.max + ' au plus' : ''}</span><small>${camps(a)} — marque ${CIBLE[a.marque.cible]}</small><small>${esc(a.resume)}</small></div></div>`).join('\n')}\n</div>`).join('\n')}
</html>
`;
fs.writeFileSync(path.join(ICI, 'planche.html'), planche);
console.log(`${cat.atouts.length} icônes, index.json et planche.html écrits dans pions/atouts/.`);
