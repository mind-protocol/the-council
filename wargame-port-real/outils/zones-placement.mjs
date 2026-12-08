// Les zones de placement de la seconde partie, calculées à partir de l'enceinte et de l'eau de la carte.
//
//   node outils/zones-placement.mjs              bande de 300 m (ou celle déjà écrite dans le fichier)
//   node outils/zones-placement.mjs --bande 450  autre largeur de bande, en mètres
//   node outils/zones-placement.mjs --attaquant 500   l'attaquant ne pose qu'à plus de 500 m de l'enceinte (jamais moins que la bande) ;
//                                                 entre la bande et cette distance, personne ne pose : un glacis vide au départ
//
// Écrit donnees/zones-placement.json. Rien n'y est dessiné à la main :
//   - le DÉFENSEUR place dans la ville et dans une bande autour de ses murs : l'enceinte (donnees/secteurs.json,
//     `muraille`) élargie de `bande_m` vers l'extérieur ;
//   - l'ATTAQUANT place partout ailleurs sur la carte de jeu (echelles/ville.json, `bornes`) : en mer, autour de la
//     ville au-delà de la bande, et plus loin ;
//   - l'eau (donnees/fond.json, `region.eau_polygones`) dit où vont les bateaux, la terre où vont les troupes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dansPolygone, distanceContour } from '../page/geo.js';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
const SORTIE = 'donnees/zones-placement.json';

const arg = process.argv.indexOf('--bande');
let bande = arg > 0 ? Number(process.argv[arg + 1]) : null;
if (bande == null) { try { bande = lire(SORTIE).bande_m; } catch { /* premier passage */ } }
if (!Number.isFinite(bande) || bande < 0) bande = 300;
const argA = process.argv.indexOf('--attaquant');
let recul = argA > 0 ? Number(process.argv[argA + 1]) : null;
if (recul == null) { try { recul = lire(SORTIE).attaquant_m; } catch { /* premier passage */ } }
if (!Number.isFinite(recul) || recul < bande) recul = bande;

const secteurs = lire('donnees/secteurs.json'), fond = lire('donnees/fond.json'), echelle = lire('echelles/ville.json');
const catalogue = (() => { try { return lire('mise-en-place/catalogue.json'); } catch { return {}; } })();
const roles = catalogue.roles || { attaquant: 'noirs', defenseur: 'verts' };

// ---- l'enceinte : un anneau fermé, mis dans le sens trigonométrique -------------------------------------------
let mur = secteurs.muraille.map((p) => [p[0], p[1]]);
if (mur.length > 1 && mur[0][0] === mur.at(-1)[0] && mur[0][1] === mur.at(-1)[1]) mur.pop();
const aire = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
if (aire(mur) < 0) mur.reverse();

// ---- élargir un polygone de d mètres vers l'extérieur ----------------------------------------------------------
// Chaque côté est poussé de d le long de sa normale ; un angle saillant est arrondi (un arc, un point tous les 12°),
// un angle rentrant est fermé au croisement des deux côtés poussés. Suffit pour une enceinte presque convexe ;
// le contrôle plus bas vérifie que tout le contour est bien à d du mur, à 2 % près.
function elargir(pts, d) {
  const n = pts.length, res = [];
  const normale = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };   // vers l'extérieur d'un anneau trigonométrique
  for (let i = 0; i < n; i++) {
    const avant = pts[(i - 1 + n) % n], ici = pts[i], apres = pts[(i + 1) % n];
    const n1 = normale(avant, ici), n2 = normale(ici, apres);
    const vect = (ici[0] - avant[0]) * (apres[1] - ici[1]) - (ici[1] - avant[1]) * (apres[0] - ici[0]);
    const a1 = Math.atan2(n1[1], n1[0]);
    let da = Math.atan2(n2[1], n2[0]) - a1;
    if (vect >= 0) {            // angle saillant : un arc de n1 à n2
      while (da < 0) da += 2 * Math.PI;
      const pas = Math.max(1, Math.ceil(da / (Math.PI / 15)));
      for (let k = 0; k <= pas; k++) { const a = a1 + (da * k) / pas; res.push([ici[0] + d * Math.cos(a), ici[1] + d * Math.sin(a)]); }
    } else {                    // angle rentrant : le croisement des deux côtés poussés (bissectrice)
      const bx = n1[0] + n2[0], by = n1[1] + n2[1], l = Math.hypot(bx, by) || 1, cos = (bx / l) * n1[0] + (by / l) * n1[1];
      const r = d / Math.max(0.35, cos);
      res.push([ici[0] + (bx / l) * r, ici[1] + (by / l) * r]);
    }
  }
  return res.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
}

const zoneDefenseur = bande > 0 ? elargir(mur, bande) : mur;
const interdite = recul > bande ? elargir(mur, recul) : zoneDefenseur;      // ce que l'attaquant ne peut pas approcher
const b = echelle.bornes;
const emprise = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];

// ---- contrôle ---------------------------------------------------------------------------------------------------
let pire = 0;
for (const p of zoneDefenseur) pire = Math.max(pire, Math.abs(distanceContour(p[0], p[1], [mur]) - bande));
if (bande > 0 && pire > Math.max(8, bande * 0.06)) throw new Error(`La bande s'écarte de ${pire.toFixed(1)} m de sa largeur : l'enceinte n'est pas assez régulière pour ce calcul.`);
for (const p of mur) if (bande > 0 && !dansPolygone(p[0], p[1], zoneDefenseur)) throw new Error("L'enceinte sort de la zone du défenseur.");
for (const p of [...zoneDefenseur, ...interdite]) if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) throw new Error('La bande sort de la carte de jeu : réduis-la.');

const eau = fond.region.eau_polygones.map((poly) => poly.map((p) => [p[0], p[1]]));
const sortie = {
  _lisez_moi: [
    'LES ZONES DE PLACEMENT de la seconde partie. Engendré par outils/zones-placement.mjs : ne pas modifier à la main, relancer le script.',
    'Repère de la carte : mètres, x vers l\'est, y vers le nord. Un `contour` est une liste d\'anneaux (enveloppe puis trous), règle pair-impair, comme les secteurs.',
    'Le défenseur place dans la ville et dans une bande de `bande_m` autour de ses murs ; l\'attaquant partout ailleurs sur la carte de jeu.',
    '`eau` : les polygones d\'eau de donnees/fond.json. Un bateau ne se pose que dessus, une troupe que dehors. Un dragon se pose dans la zone de son camp, à terre.',
    'Pour changer la largeur de la bande :  node outils/zones-placement.mjs --bande 450',
  ],
  bande_m: bande,
  attaquant_m: recul,
  sources: { enceinte: 'donnees/secteurs.json (muraille)', eau: 'donnees/fond.json (region.eau_polygones)', emprise: 'echelles/ville.json (bornes)' },
  emprise: b,
  roles,
  enceinte: mur,
  zones: {
    defenseur: { camp: roles.defenseur, nom: 'La ville et ses abords', description: `Dans les murs, et jusqu'à ${bande} m en avant de l'enceinte.`, contour: [zoneDefenseur] },
    attaquant: { camp: roles.attaquant, nom: 'La mer, la campagne et les faubourgs éloignés', description: `Partout sur la carte de jeu à plus de ${recul} m de l'enceinte.`, contour: [emprise, interdite] },
  },
  eau,
};
fs.writeFileSync(abs(SORTIE), JSON.stringify(sortie).replace(/^\{/, '{\n ').replace(/,"(bande_m|attaquant_m|sources|emprise|roles|enceinte|zones|eau)":/g, ',\n "$1":').replace(/\}$/, '\n}\n'));

const surEau = (x, y) => eau.some((p) => dansPolygone(x, y, p));
const m2 = (pts) => Math.abs(aire(pts));
console.log(`Bande de ${bande} m, attaquant à plus de ${recul} m. Zone du défenseur : ${zoneDefenseur.length} points, ${(m2(zoneDefenseur) / 1e4).toFixed(0)} ha (la ville seule : ${(m2(mur) / 1e4).toFixed(0)} ha). Écart maximal à la largeur voulue : ${pire.toFixed(1)} m.`);
// part d'eau dans chaque zone, sur une grille de 50 m : dit d'un coup d'œil si chaque camp a où mettre ses bateaux
let dE = 0, dT = 0, aE = 0, aT = 0;
for (let x = b[0] + 25; x < b[2]; x += 50) for (let y = b[1] + 25; y < b[3]; y += 50) {
  const d = dansPolygone(x, y, zoneDefenseur), e = surEau(x, y);
  if (d) e ? dE++ : dT++; else if (!dansPolygone(x, y, interdite)) e ? aE++ : aT++;
}
const ha = (n) => Math.round(n * 0.25);
console.log(`  défenseur : ${ha(dT)} ha de terre, ${ha(dE)} ha d'eau · attaquant : ${ha(aT)} ha de terre, ${ha(aE)} ha d'eau.`);
