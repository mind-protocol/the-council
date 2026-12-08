// LES BLASONS DES MAISONS, EN ÉCUS — pour la carte du royaume (page/maisons-royaume.js).
//
//   node pions/generer-blasons.mjs      → pions/blasons/<maison>.svg et pions/blasons/index.json
//
// Les émaux, les armes et les charges déjà dessinés pour le Conseil sont repris tels quels (../blasons/armes.json et
// charges.json : ce sont des tracés de deux ou trois traits, faits pour se lire tout petits). Ce fichier n'ajoute que les
// maisons qui manquaient pour la campagne, et les charges qu'elles demandent. Mêmes conventions : boîte de la charge
// x de -4 à 4, y de -5 à 3 ; partition "plain" | "pal2" | "pal3" | "fusele" | "seme" | "hermine".
// En plus ici : `ecusson` (un petit écu posé au cœur, avec son champ et sa charge), `pile` (une pointe qui descend du chef).
// `a_verifier: true` : armes dont je ne suis pas sûr — l'écu est laissé neutre plutôt qu'inventé.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(ICI, '..', '..', 'blasons', ...p), 'utf8'));
const base = lire('armes.json'), chargesBase = lire('charges.json').charges;
const E = { ...base.emaux, brun: '#7a5a3a', orange: '#d27a2c', acier: '#b9bcc0', ecarlate: '#b3261e' };

const CHARGES = {
  ...chargesBase,
  charrue: { trace: '<path d="M-3.4 1.6 2.8-3" fill="none" stroke-linecap="round"/><path d="M-.6-.4 1.8 2.4H-2z" stroke="none"/>' },
  frette: { trace: '<path d="M-4-5 4 3M-4-1 0 3M0-5 4-1M4-5-4 3M0-5-4-1M4-1 0 3" fill="none" stroke-width=".7"/>' },
  patte: { trace: '<ellipse cx="0" cy=".9" rx="2.1" ry="1.8" stroke="none"/><circle cx="-2.3" cy="-1.5" r=".75" stroke="none"/><circle cx="-.8" cy="-2.6" r=".75" stroke="none"/><circle cx=".8" cy="-2.6" r=".75" stroke="none"/><circle cx="2.3" cy="-1.5" r=".75" stroke="none"/>' },
  etoile: { trace: '<path d="M0-3.4V3.4M-2.9-1.7 2.9 1.7M-2.9 1.7 2.9-1.7" fill="none" stroke-linecap="round"/>' },
  jumelles: { trace: '<path d="M-3.6 2.6V-2.4h2.2v5zM1.4 2.6V-2.4h2.2v5z" stroke="none"/><path d="M-1.6-.9h3.2v1.3h-3.2z" stroke="none"/><path d="M-3.6-3.3h.6v.9h.5v-.9h.6v.9h.5M1.4-3.3h.6v.9h.5v-.9h.6v.9h.5" fill="none" stroke-width=".5"/>' },
  barral: { trace: '<path d="M0 2.6V-1.6M0-.4-1.8-2.4M0-.4 1.8-2.4M0-1.6V-3.4M-1.8-2.4-2.6-2.2M1.8-2.4 2.6-2.2" fill="none" stroke-linecap="round" stroke-width=".8"/>' },
  etalon: { trace: '<path d="M-2.6 2.8V.2c0-2 1.2-3 2.6-3.4l1.6-1.4.4 1.6 1.2 1.6-.8.8-1.4-.6c-.4 1.2-.6 2-.6 4z" stroke="none"/>' },
  arc: { trace: '<path d="M-1.2-4.4c4 2.2 4 6.2 0 8.4" fill="none" stroke-linecap="round"/><path d="M-1.2-4.4V4M-3.6-.2H3.4M3.4-.2 2.2-1.2M3.4-.2 2.2.8" fill="none" stroke-width=".6" stroke-linecap="round"/>' },
  trape: { trace: '<path d="M0-3.4.8-.8 3.4 0 .8.8 0 3.4-.8.8-3.4 0-.8-.8z" stroke="none"/>' },
  soleil: { trace: '<circle cx="0" cy="-1" r="1.9" stroke="none"/><path d="M0-4.6V-3.5M0 1.5V2.6M-3.6-1H-2.5M2.5-1H3.6M-2.5-3.5-1.8-2.8M1.8-2.8 2.5-3.5M-2.5 1.5-1.8.8M1.8.8 2.5 1.5" fill="none" stroke-linecap="round" stroke-width=".8"/>' },
  seiche: { trace: '<ellipse cx="0" cy="-2.6" rx="1.5" ry="2" stroke="none"/><path d="M-1-.8c-.8 1.6-3 1-2.8 3M-.4-.6c-.4 1.6-1.6 2-1.3 3.4M.4-.6c.4 1.6 1.6 2 1.3 3.4M1-.8c.8 1.6 3 1 2.8 3" fill="none" stroke-linecap="round" stroke-width=".8"/>' },
};

// Les armes : celles du Conseil (clés « maison-… » ramenées au nom), puis celles de la campagne.
const ARMES = {
  'targaryen-noir': { ...base.armes['maison-targaryen-noir'], nom: 'Targaryen (Rhaenyra)' },
  'targaryen-vert': { champ: ['nuit'], charge: 'dragon', email: 'or', nom: 'Targaryen (Aegon II)', note: 'Dragon tricéphale d’or sur champ de sable : la bannière d’Aegon II' },
  hightower: { ...base.armes['maison-hightower'], note: 'Tour blanche couronnée de flammes sur champ gris fumée' },
  velaryon: { ...base.armes['maison-velaryon'], note: 'Hippocampe d’argent sur champ vert d’eau' },
  rosby: { ...base.armes['maison-rosby'], note: 'Trois chevrons de gueules sur champ d’hermine' },
  stokeworth: { ...base.armes['maison-stokeworth'], note: 'Agneau d’argent sur champ de sinople' },
  sombrelyn: { ...base.armes['maison-darklyn'], note: 'Fuselé d’or et de sable' },
  staunton: { ...base.armes['maison-staunton'], note: 'Deux ailes de sable sur argent' },
  celtigar: { ...base.armes['maison-celtigar'], note: 'Semé de crabes de gueules sur champ d’argent' },
  'bar-emmon': { ...base.armes['maison-bar-emmon'], note: 'Espadon d’argent sur champ d’azur délavé' },
  massey: { ...base.armes['maison-massey'], note: 'Triple spirale sur champ d’argent' },
  strong: { ...base.armes['maison-strong'], note: 'Tiercé en pal d’azur, de gueules et de sinople' },
  baratheon: { ...base.armes['maison-baratheon'], note: 'Cerf couronné de sable sur champ d’or' },
  tully: { ...base.armes['maison-tully'], note: 'Truite d’argent sur champ parti de gueules et d’azur' },
  arryn: { ...base.armes['maison-arryn'], note: 'Faucon d’argent sur champ d’azur' },
  lannister: { ...base.armes['maison-lannister'], note: 'Lion d’or sur champ de gueules' },
  stark: { ...base.armes['maison-stark'], note: 'Loup-garou gris sur champ blanc de glace' },
  mouton: { champ: ['argent'], charge: 'truite', email: 'gueules', bordure: 'or', note: 'Saumon de gueules sur champ d’argent, à la bordure d’or' },
  darry: { champ: ['brun'], charge: 'charrue', email: 'sable', note: 'Laboureur de sable sur champ brun' },
  hayford: { champ: ['or'], charge: 'frette', email: 'sinople', note: 'Fretté de sinople sur champ d’or' },
  buckwell: { champ: ['azur'], charge: 'cerf', email: 'or', note: 'Ramure d’or sur champ de vair' },
  brune: { champ: ['argent'], charge: 'patte', email: 'brun', bordure: 'brun', note: 'Patte d’ours brune sur champ d’argent' },
  solverre: { champ: ['argent'], partition: 'seme', charge: 'etoile', email: 'or', note: 'Sept étoiles d’or à sept branches sur champ d’argent' },
  frey: { champ: ['acier'], charge: 'jumelles', email: 'azur', note: 'Deux tours d’azur reliées par un pont, sur champ gris argent' },
  nerbosc: { champ: ['ecarlate'], ecusson: { champ: 'nuit', charge: 'barral', email: 'argent' }, note: 'Barral mort d’argent sur écusson de sable, entouré de corbeaux, sur champ écarlate' },
  bracken: { champ: ['brun'], ecusson: { champ: 'or', charge: 'etalon', email: 'ecarlate' }, note: 'Étalon de gueules sur écusson d’or, sur champ brun' },
  grafton: { champ: ['ecarlate'], pile: 'nuit', charge: 'tour', email: 'or', note: 'Tour d’or en flammes sur une pointe de sable, sur champ rouge feu' },
  caswell: { champ: ['argent'], charge: 'arc', email: 'or', note: 'Centaure d’or à l’arc sur champ d’argent (ici : son arc)' },
  piete: { champ: ['nuit'], partition: 'seme', charge: 'trape', email: 'argent', note: 'Semé de chausse-trapes d’argent sur champ de sable' },
  martell: { champ: ['orange'], charge: 'soleil', email: 'ecarlate', lance: 'or', note: 'Soleil de gueules percé d’une lance d’or, sur champ orangé' },
  greyjoy: { champ: ['nuit'], charge: 'seiche', email: 'or', note: 'Seiche d’or sur champ de sable' },
  cox: { champ: ['fumee'], a_verifier: true, note: 'Armes non retrouvées : écu laissé neutre' },
  hogg: { champ: ['fumee'], a_verifier: true, note: 'Armes non retrouvées : écu laissé neutre' },
};
const NOMS = { 'targaryen-noir': 'Targaryen (Rhaenyra)', 'targaryen-vert': 'Targaryen (Aegon II)', sombrelyn: 'Sombrelyn', 'bar-emmon': 'Bar Emmon', piete: 'Piète' };

const ECU = 'M-5-5.8H5V.6C5 4 2.6 6 0 7.2-2.6 6-5 4-5 .6Z';
const t = (n) => E[n] || n;
function champ(a) {
  const c = (a.champ || []).map(t), p = a.partition || 'plain', r = (x, w, f) => `<rect x="${x}" y="-6" width="${w}" height="14" fill="${f}"/>`;
  if (p === 'pal3') return r(-5, 3.34, c[0]) + r(-1.67, 3.34, c[1]) + r(1.67, 3.34, c[2]);
  if (p === 'pal2') return r(-5, 5, c[0]) + r(0, 5, c[1]);
  let s = r(-5, 10, c[0]);
  if (p === 'fusele') { const d = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) d.push(`M${-3.75 + i * 2.5} ${-6 + j * 3.6}l1.25 1.8-1.25 1.8-1.25-1.8z`); s += `<path d="${d.join('')}" fill="${c[1]}"/>`; }
  if (p === 'hermine') s += `<path d="M-2.6-4v1.4M0-4.6v1.4M2.6-4v1.4M-3.4 4v1.2M3.4 4v1.2M0 4.6v1.4" stroke="${t('sable')}" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".75"/>`;
  return s;
}
const charge = (nom, email, w = 1.05) => (CHARGES[nom] ? `<g fill="${t(email)}" stroke="${t(email)}" stroke-width="${w}">${CHARGES[nom].trace}</g>` : '');
function ecu(id, a) {
  let s = champ(a);
  if (a.pile) s += `<path d="M-4.2-6H4.2L0 5.4Z" fill="${t(a.pile)}"/>`;
  if (a.ecusson) s += `<g transform="translate(0,.2) scale(.62)"><path d="${ECU}" fill="${t(a.ecusson.champ)}" stroke="#16130f" stroke-width=".5"/><g transform="translate(0,1.2) scale(.95)">${charge(a.ecusson.charge, a.ecusson.email)}</g></g>`;
  else if (a.charge) {
    const g = charge(a.charge, a.email);
    s += a.partition === 'seme' ? [[-2.4, -3.2], [2.4, -3.2], [0, -.2], [-2.2, 2.8], [2.2, 2.8]].map(([x, y]) => `<g transform="translate(${x},${y}) scale(.4)">${g}</g>`).join('') : `<g transform="translate(0,1)">${g}</g>`;
  }
  if (a.lance) s += `<path d="M-3.6 3.8 3.6-4.4" stroke="${t(a.lance)}" stroke-width=".7" stroke-linecap="round" fill="none"/>`;
  if (a.a_verifier) s += '<text x="0" y="2.6" text-anchor="middle" font-family="Georgia,serif" font-size="6" fill="#4a463f">?</text>';
  const nom = NOMS[id] || id[0].toUpperCase() + id.slice(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -7 12 15.4" width="120" height="154" role="img" aria-label="Blason ${nom}">\n<title>${nom} — ${a.note || ''}</title>\n`
    + `<defs><clipPath id="e"><path d="${ECU}"/></clipPath></defs><g clip-path="url(#e)">${s}${a.bordure ? `<path d="${ECU}" fill="none" stroke="${t(a.bordure)}" stroke-width="1.8"/>` : ''}`
    + '<path d="M-5-5.8H5V7.2H-5Z" fill="url(#o)"/></g>'
    + `<defs><linearGradient id="o" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`
    + `<path d="${ECU}" fill="none" stroke="#16130f" stroke-width=".6" stroke-linejoin="round"/>\n</svg>\n`;
}

const sortie = path.join(ICI, 'blasons');
fs.mkdirSync(sortie, { recursive: true });
const index = { _lisez_moi: 'Les blasons des maisons, en écus. Écrit par pions/generer-blasons.mjs : ne pas modifier à la main. La clé est le nom de la maison tel que dans donnees/theatre/lieux.json, en minuscules sans accents (la parenthèse ne compte que pour les Targaryen).', ecu: ECU, blasons: {} };
const plat = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const [id, a] of Object.entries(ARMES)) {
  fs.writeFileSync(path.join(sortie, id + '.svg'), ecu(id, a));
  index.blasons[plat(NOMS[id] || id)] = { fichier: `blasons/${id}.svg`, note: a.note || null, ...(a.a_verifier ? { a_verifier: true } : {}) };
}
fs.writeFileSync(path.join(sortie, 'index.json'), JSON.stringify(index, null, 1) + '\n');
console.log(`${Object.keys(ARMES).length} blasons écrits dans ${sortie}`);
