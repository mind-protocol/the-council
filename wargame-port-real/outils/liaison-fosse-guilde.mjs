// Variante tactique légère de Port-Réal : une poterne fermée relie la Fosse aux Dragons à la Guilde.
// Rejouable après l'export de la carte : `node outils/liaison-fosse-guilde.mjs`.
// La porte est inscrite dans le graphe des secteurs et le graphe des rues rend son approche visible.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8'));
const ecrire = (rel, objet, joli = false) => fs.writeFileSync(path.join(RACINE, rel), JSON.stringify(objet, null, joli ? 1 : 0) + (joli ? '\n' : ''));
const MARQUE = 'outils/liaison-fosse-guilde.mjs';
const NOM = 'La poterne de la Guilde';
const DISTANCE_M = 410;
const ALTITUDES = { guilde: 27.7, 'fosse-dragons': 48.6 };
const POINTS_RUE = { guilde: [2863.4, 1914.2], fosse: [3205, 2148] };

const secteurs = lire('donnees/secteurs.json');
const guilde = secteurs.secteurs.find((s) => s.id === 'guilde');
const fosse = secteurs.secteurs.find((s) => s.id === 'fosse-dragons');
if (!guilde || !fosse) throw new Error('La Guilde et la Fosse aux Dragons doivent exister dans donnees/secteurs.json.');

const lienSecteur = {
  de: 'guilde', vers: 'fosse-dragons', par: 'porte', porte: NOM, distance_m: DISTANCE_M,
  denivele_m: Math.round((ALTITUDES['fosse-dragons'] - ALTITUDES.guilde) * 10) / 10,
  arteres: 0, rues: 0, ruelles: 1, axes: [NOM], ajoute_par: MARQUE,
};
secteurs.liens = (secteurs.liens || []).filter((l) => l.ajoute_par !== MARQUE && !(
  (l.de === 'guilde' && l.vers === 'fosse-dragons') || (l.de === 'fosse-dragons' && l.vers === 'guilde')
));
secteurs.liens.push(lienSecteur);
secteurs.portes = (secteurs.portes || []).filter((p) => p.ajoute_par !== MARQUE && p.nom !== NOM);
secteurs.portes.push({
  nom: NOM, x: 3205, y: 2148, dedans: 'fosse-dragons', dehors: 'guilde', points: 10, etat: 'fermee', ajoute_par: MARQUE,
});
fosse.note = "Le grand dôme où l'on enchaîne les dragons. Deux accès défendus : la porte de la Fosse et la poterne de la Guilde, à forcer comme des portes (bélier, haches, sape). Un dragon vert enchaîné ici est pris dès qu'une troupe noire est debout dans la Fosse.";

const rues = lire('donnees/rues.json');
const noeudProche = (xy, p) => {
  let id = -1, ecart = Infinity;
  for (let i = 0; i < xy.length / 2; i++) {
    const d = Math.hypot(xy[i * 2] - p[0], xy[i * 2 + 1] - p[1]);
    if (d < ecart) { id = i; ecart = d; }
  }
  if (ecart > 50) throw new Error(`Aucun nœud de rue près de ${p.join(', ')} (${Math.round(ecart)} m).`);
  return id;
};
const noeudGuilde = noeudProche(rues.xy, POINTS_RUE.guilde);
const noeudFosse = noeudProche(rues.xy, POINTS_RUE.fosse);
if (noeudGuilde === noeudFosse) throw new Error('Les extrémités de la nouvelle ruelle se confondent.');
let indexNom = rues.noms.indexOf(NOM);
if (indexNom < 0) { rues.noms.push(NOM); indexNom = rues.noms.length - 1; }
const indexRuelle = rues.genres.indexOf('ruelle');
if (indexRuelle < 0) throw new Error('Le graphe des rues ne contient pas le genre « ruelle ».');
const aretes = [];
for (let i = 0; i < rues.aretes.length; i += 5) {
  const [de, vers, distance, genre, nom] = rues.aretes.slice(i, i + 5);
  if (nom === indexNom || ((de === noeudGuilde && vers === noeudFosse) || (de === noeudFosse && vers === noeudGuilde))) continue;
  aretes.push(de, vers, distance, genre, nom);
}
aretes.push(noeudGuilde, noeudFosse, DISTANCE_M, indexRuelle, indexNom);
rues.aretes = aretes;
rues.n_aretes = aretes.length / 5;

ecrire('donnees/secteurs.json', secteurs, true);
ecrire('donnees/rues.json', rues);
console.log(`${NOM} ajoutée : accès fermé entre la Guilde et la Fosse, ${DISTANCE_M} m, en pente.`);
