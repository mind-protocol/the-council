// Les icônes des commandants nommés : un écu par personnage, aux couleurs de sa maison, dessiné ici (rien n'est téléchargé).
//   node outils/icones-commandants.mjs      écrit page/icones-commandants/<id>.svg
// L'écu tient dans 48 × 56 : il se lit à 20 px sur la carte (à la place du fanion) et à 56 px sur l'écran de sélection.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = process.env.WARGAME_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ECU = 'M4 4H44V29C44 41 34 49 24 53C14 49 4 41 4 29Z';
const N = '#1b1512';

// les pastilles de Cole : dix, rangées 4, 3, 2, 1
const pastilles = () => [[4, 13], [3, 22], [2, 31], [1, 40]].flatMap(([n, y]) => Array.from({ length: n }, (_, i) => `<circle cx="${24 + (i - (n - 1) / 2) * 9}" cy="${y}" r="3.4"/>`)).join('');
// les fusées de Darklyn : un semis de losanges noirs sur or
const fusees = () => { const l = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const x = c * 12, y = -4 + r * 20; l.push(`M${x} ${y}l6 10l-6 10l-6-10z`); } return `<path d="${l.join('')}" fill="${N}"/>`; };
// la crinière du lion : une étoile à douze pointes
const criniere = (cx, cy, R, r) => 'M' + Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, k = i % 2 ? r : R; return `${(cx + Math.sin(a) * k).toFixed(1)} ${(cy - Math.cos(a) * k).toFixed(1)}`; }).join('L') + 'Z';

const ECUS = {
  // Velaryon : hippocampe d'argent sur vert de mer
  'corlys-velaryon': { champ: '#1f7a78', meuble: `<g fill="none" stroke="#f4f1e6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M33 15L25 13C20 13 17 17 18 21C19 24 23 25 23 29C23 34 17 35 17 40C17 44 21 46 24 44C26 42 25 39 23 39"/><path d="M19 22L13 25M21 30L15 33" stroke-width="2.6"/></g><circle cx="24.5" cy="16.5" r="1.3" fill="${N}"/>` },
  // Darklyn : fuselé d'or et de sable, un écusson d'argent
  'steffon-darklyn': { champ: '#d9a520', meuble: `${fusees()}<path d="M17 18H31V28C31 33 27 36 24 37C21 36 17 33 17 28Z" fill="#f4f1e6" stroke="${N}" stroke-width="1.6"/>` },
  // Largent : la herse des portes de la ville, sur l'or des manteaux du Guet
  'luthor-largent': { champ: '#e0b030', meuble: `<g fill="none" stroke="${N}" stroke-width="3.2" stroke-linecap="square"><path d="M13 13V37M20.3 13V40M27.7 13V40M35 13V37M11 16H37M11 24H37M11 32H37"/></g><path d="M11 37h4l-2 6zM18.3 40h4l-2 6zM25.7 40h4l-2 6zM33 37h4l-2 6z" fill="${N}"/>` },
  // Celtigar : crabe de gueules sur argent
  'bartimos-celtigar': { champ: '#f1ede0', meuble: `<g fill="#b3202a" stroke="${N}" stroke-width="1.2" stroke-linejoin="round"><ellipse cx="24" cy="29" rx="9.5" ry="7"/><path d="M12 17a4.6 4.6 0 1 1 6 4l-1.5-3.6zM36 17a4.6 4.6 0 1 0-6 4l1.5-3.6z"/></g><g fill="none" stroke="#b3202a" stroke-width="2.4" stroke-linecap="round"><path d="M17 24L15 20M31 24L33 20M15 29L9 28M33 29L39 28M15.5 33L10 36M32.5 33L38 36M18 36L14 41M30 36L34 41"/></g>` },
  // Marbrand : arbre ardent sur fumée
  'lorent-marbrand': { champ: '#6b6b72', meuble: `<path d="M22 44V32L17 27M26 44V32L31 27M22 44H26" fill="none" stroke="#3a2a1c" stroke-width="3" stroke-linecap="round"/><path d="M24 8C29 15 35 18 34 26C33.500 32 29 35 24 35C19 35 14.500 32 14 26C13.500 21 17 19 18 14C20 17 21 18 22 18C22 14 23 11 24 8Z" fill="#ef7d1a" stroke="${N}" stroke-width="1.3" stroke-linejoin="round"/><path d="M24 18C27 22 29 24 28.500 28C28 31 26 32 24 32C22 32 20 31 19.500 28C19.200 25 22 23 24 18Z" fill="#f9cf4a"/>` },
  // Cole : dix tourteaux de sable sur écarlate
  'criston-cole': { champ: '#b3202a', meuble: `<g fill="${N}">${pastilles()}</g>` },
  // Hightower : tour d'argent couronnée de flammes, sur fumée
  'gwayne-hightower': { champ: '#80838c', meuble: `<path d="M19 46V22H17V16H20V19H22.500V16H25.500V19H28V16H31V22H29V46Z" fill="#f4f1e6" stroke="${N}" stroke-width="1.4" stroke-linejoin="round"/><path d="M22.500 46V39a1.500 1.500 0 0 1 3 0V46M24 26V31" fill="none" stroke="${N}" stroke-width="1.4"/><path d="M24 5C27 9 28.500 10.500 28 13.500C27.600 15.500 26 16 24 16C22 16 20.400 15.500 20 13.500C19.700 11.500 21.500 10.500 22 8.500C23 10 23.500 9 24 5Z" fill="#ef7d1a" stroke="${N}" stroke-width="1"/>` },
  // Lannister : lion d'or sur gueules
  'tyland-lannister': { champ: '#9b1b1f', meuble: `<path d="${criniere(24, 25, 17, 12.5)}" fill="#d99a1c" stroke="${N}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="26" r="9.5" fill="#f2c230" stroke="${N}" stroke-width="1.2"/><path d="M15.500 18.500l2-4.500 4 2.500M32.500 18.500l-2-4.500-4 2.500" fill="#f2c230" stroke="${N}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="20.500" cy="24" r="1.300" fill="${N}"/><circle cx="27.500" cy="24" r="1.300" fill="${N}"/><path d="M22 28h4l-2 2.400zM24 30.400V32.500M20.500 33C22 34.500 23 34 24 32.500C25 34 26 34.500 27.500 33" fill="${N}" stroke="${N}" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"/>` },
  // Thorne : la ronce de sable sur le blanc du manteau de la Garde Royale
  'rickard-thorne': { champ: '#f4f1e6', meuble: `<g fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round"><path d="M11 12C18 20 30 34 37 43M37 12C30 20 18 34 11 43"/></g><g fill="${N}"><path d="M16 17l6-2-3 5zM32 17l-6-2 3 5zM20 30l-6 1 4 3.500zM28 30l6 1-4 3.500zM24 21l-2.500-5h5zM17 39l1-6 4 4zM31 39l-1-6-4 4z"/></g>` },
  // Fell : sapin d'argent sur sinople
  'willis-fell': { champ: '#2f6b3a', meuble: `<path d="M24 7L31 18H27.500L34 28H29L36 39H12L19 28H14L20.500 18H17Z" fill="#f4f1e6" stroke="${N}" stroke-width="1.300" stroke-linejoin="round"/><path d="M22 39H26V46H22Z" fill="#f4f1e6" stroke="${N}" stroke-width="1.300" stroke-linejoin="round"/>` },
};

export function svg(id) {
  const e = ECUS[id];
  if (!e) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56" width="48" height="56"><defs><clipPath id="ecu"><path d="${ECU}"/></clipPath></defs>`
    + `<path d="${ECU}" fill="${e.champ}"/><g clip-path="url(#ecu)">${e.meuble}<path d="M4 4H44V10H4Z" fill="#fff" opacity=".08"/></g>`
    + `<path d="${ECU}" fill="none" stroke="#fffdf6" stroke-width="4.5" stroke-linejoin="round"/><path d="${ECU}" fill="none" stroke="${N}" stroke-width="2" stroke-linejoin="round"/></svg>\n`;
}
export const IDS = Object.keys(ECUS);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const d = path.join(RACINE, 'page', 'icones-commandants');
  fs.mkdirSync(d, { recursive: true });
  for (const id of IDS) fs.writeFileSync(path.join(d, `${id}.svg`), svg(id));
  console.log(`${IDS.length} icônes écrites dans page/icones-commandants/`);
}
