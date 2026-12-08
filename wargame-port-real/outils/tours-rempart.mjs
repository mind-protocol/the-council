// LES TOURS DU REMPART — pose des tours NOMMÉES à intervalles réguliers sur le mur de la ville, pour y placer les scorpions.
//
//   node outils/tours-rempart.mjs            montre ce qui serait écrit
//   node outils/tours-rempart.mjs --ecrire   écrit donnees/tours-rempart.json
//
// Le tracé du mur et les portes viennent de donnees/fond.json (`rempart.anneau`, `rempart.portes`). Entre deux portes, les
// tours sont posées à pas égal, le plus près possible de PAS_M ; chaque porte a ses deux tours, comptées pour un seul lieu.
// Le fichier produit est une donnée de carte : il ne dépend d'aucune partie, et se régénère à l'identique.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PAS_M = 300, RETRAIT_M = 8;      // le point d une tour est RETRAIT_M mètres en dedans du tracé : au point exact du mur, la carte rattache au quartier du dehors
const NOMS = ['la tour du Guet', 'la tour aux Corbeaux', 'la tour du Tanneur', 'la tour Borgne', 'la tour des Trois-Sœurs', 'la tour du Veilleur', 'la tour Grise', 'la tour de l’Écorcheur',
  'la tour du Pendu', 'la tour aux Hiboux', 'la tour du Septon', 'la tour Rousse', 'la tour du Forgeron', 'la tour des Vents', 'la tour du Charbonnier', 'la tour Fendue',
  'la tour du Sergent', 'la tour aux Chats', 'la tour de la Vigie', 'la tour du Meunier', 'la tour Basse', 'la tour du Saunier', 'la tour des Noyés', 'la tour du Carrier',
  'la tour Blanche', 'la tour du Bourreau', 'la tour aux Mouettes', 'la tour du Cordier', 'la tour Penchée', 'la tour du Passeur', 'la tour des Lanternes', 'la tour du Fauconnier',
  'la tour Vieille', 'la tour du Tonnelier', 'la tour aux Rats', 'la tour du Prévôt', 'la tour Noire', 'la tour du Pêcheur', 'la tour des Archers', 'la tour du Mendiant',
  'la tour Haute', 'la tour du Boucher', 'la tour aux Cloches', 'la tour du Verrier', 'la tour Ronde', 'la tour du Fossoyeur', 'la tour des Lavandières', 'la tour du Batelier'];
const cle = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function poser(rempart, pas = PAS_M) {
  const A = rempart.anneau, n = A.length, cumul = [0];
  for (let i = 0; i < n; i++) { const b = A[(i + 1) % n]; cumul.push(cumul[i] + Math.hypot(b[0] - A[i][0], b[1] - A[i][1])); }
  const tour = cumul[n];
  const point = (s) => { s = ((s % tour) + tour) % tour; let i = 0; while (i < n - 1 && cumul[i + 1] < s) i++; const a = A[i], b = A[(i + 1) % n], t = (s - cumul[i]) / ((cumul[i + 1] - cumul[i]) || 1); return [Math.round(a[0] + t * (b[0] - a[0])), Math.round(a[1] + t * (b[1] - a[1]))]; };
  const abscisse = (x, y) => { let mieux = Infinity, s = 0; for (let i = 0; i < n; i++) { const a = A[i], b = A[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0, d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); if (d < mieux) { mieux = d; s = cumul[i] + t * Math.sqrt(l2); } } return s; };
  const dedans = (x, y) => { let d = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = A[i], [xj, yj] = A[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
  // le point du mur à l abscisse s, tiré de `retrait` mètres vers la ville (perpendiculaire au mur)
  const enDedans = (s, retrait = RETRAIT_M) => { const [x, y] = point(s), [xa, ya] = point(s - 5), [xb, yb] = point(s + 5), l = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / l, ny = (xb - xa) / l, sens = dedans(x + nx * retrait, y + ny * retrait) ? 1 : -1; return { x: Math.round(x + sens * nx * retrait), y: Math.round(y + sens * ny * retrait), sur_le_mur: [x, y] }; };
  const portes = (rempart.portes || []).map((p) => ({ ...p, s: abscisse(p.x, p.y) })).sort((a, b) => a.s - b.s);
  const tours = [];
  let k = 0;
  portes.forEach((p, i) => {
    tours.push({ id: 'tours-' + cle(p.nom), nom: 'les tours de ' + p.nom.replace(/^La /, 'la '), genre: 'porte', ...enDedans(p.s) });
    const q = portes[(i + 1) % portes.length], long = ((q.s - p.s + tour) % tour) || tour, combien = Math.max(0, Math.round(long / pas) - 1);
    for (let j = 1; j <= combien; j++) { const nom = NOMS[k++ % NOMS.length]; tours.push({ id: cle(nom.replace(/^la /, '')), nom, genre: 'tour', ...enDedans(p.s + (long * j) / (combien + 1)), entre: [p.nom, q.nom] }); }
  });
  return tours;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rempart = JSON.parse(fs.readFileSync(path.join(ICI, 'donnees', 'fond.json'), 'utf8')).rempart;
  const tours = poser(rempart);
  const doc = { _lisez_moi: `Les tours nommées du mur de la ville, posées tous les ${PAS_M} m environ entre les portes (outils/tours-rempart.mjs). Une troupe ou une batterie à ${40} m d une tour y est postée : son pion porte "tour" (outils/remparts.mjs). x, y : le point où l on se poste, ${RETRAIT_M} m en dedans du mur (le quartier de la ville, non celui du dehors) ; sur_le_mur : le point du tracé, pour le dessin. Coordonnées en mètres, comme la carte.`, pas_m: PAS_M, tours };
  if (process.argv.includes('--ecrire')) { fs.writeFileSync(path.join(ICI, 'donnees', 'tours-rempart.json'), JSON.stringify(doc, null, 1).replace(/\n {3,}/g, ' ').replace(/\n {2}\}/g, ' }') + '\n'); console.log(`${tours.length} tours écrites dans donnees/tours-rempart.json`); }
  else console.log(tours.map((t) => `${t.genre.padEnd(5)} ${String(t.x).padStart(5)},${String(t.y).padEnd(5)} ${t.nom}`).join('\n') + `\n${tours.length} tours (rien n est écrit ; --ecrire pour écrire).`);
}
