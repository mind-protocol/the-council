// La reconnaissance d'avant la bataille : éclaireurs et piquets (par zone), espions et chasseurs d'espions (par sujet).
// Règles partagées par la page (page/selection.js, page/selection-reco.js) et le serveur (outils/reconnaissance.mjs).
// Module ES sans dépendance. Tout se résout sans arbitre : des distances et des comptes.
import { dansPolygone } from './geo.js';

export const RECO = {
  portee_m: 1000,            // ce qu'un parti d'éclaireurs voit dehors, et la portée d'un piquet dehors
  portee_ville_m: 500,       // la même chose dans les murs : les rues coupent la vue
  portee_discret_m: 250,     // une troupe discrète ne se voit que de près
  part_redeploiement: 1 / 3, // après le rapport, un camp déplace au plus cette part de ses pions
  fausses_troupes_max: 3,    // ce qu'un éclaireur retourné peut « avoir vu » en plus
};

// Les sujets : une liste FERMÉE. `de(e)` dit si une entrée du catalogue (page/selection-regles.js) relève du sujet.
const TRAIT = ['archers', 'arbaletriers'];
const SIEGE = ['echelles', 'belier', 'mantelets', 'tour-de-siege', 'trebuchet', 'sapeurs'];
const CONTRE_DRAGONS = ['batterie-de-scorpions', 'scorpions-mobiles', 'nefs-a-scorpions', 'chasseurs-de-dragons'];
const FEU = ['pyromanciens', 'brulots'];
export const SUJETS = [
  { id: 'dragons', nom: 'Les dragons', question: 'Quels dragons ont-ils ?', de: (e) => e.famille === 'dragons' },
  { id: 'cavalerie', nom: 'La cavalerie', question: 'Ont-ils de la cavalerie ?', de: (e) => !!e.monte },
  { id: 'trait', nom: 'Les gens de trait', question: 'Combien d\'archers et d\'arbalétriers ?', de: (e) => TRAIT.includes(e.ref) },
  { id: 'siege', nom: 'Les engins de siège', question: 'Qu\'ont-ils pour passer un mur ?', de: (e) => SIEGE.includes(e.ref) },
  { id: 'contre-dragons', nom: 'Scorpions et chasseurs de dragons', question: 'Qu\'ont-ils contre un dragon ?', de: (e) => CONTRE_DRAGONS.includes(e.ref) },
  { id: 'navires', nom: 'La flotte', question: 'Quels navires ont-ils ?', de: (e) => e.famille === 'bateaux' },
  { id: 'feu', nom: 'Le feu', question: 'Ont-ils du feu grégeois ou des brûlots ?', de: (e) => FEU.includes(e.ref) },
  { id: 'discrets', nom: 'Les troupes discrètes', question: 'Ont-ils des coupe-jarrets, des barques, un boutre ?', de: (e) => !!e.discret && !e.reco },
];
export const sujetDe = (id) => SUJETS.find((s) => s.id === id) || null;
// Les sujets sur lesquels un catalogue a quelque chose à vendre : on n'espionne pas ce que l'autre ne peut pas acheter.
export const sujetsDuCatalogue = (liste) => SUJETS.filter((s) => liste.some((e) => s.de(e))).map((s) => ({ id: s.id, nom: s.nom, question: s.question }));

export const dansLesMurs = (enceinte, x, y) => !!enceinte && dansPolygone(x, y, enceinte);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Un parti d'éclaireurs posé en (x, y) voit-il une unité ? L'unité : { x, y, discret }. Ce qui est dans les murs ne se voit qu'à 500 m.
export function voit(eclaireur, unite, enceinte) {
  if (unite.x == null || unite.y == null) return false;
  const portee = unite.discret ? RECO.portee_discret_m : dansLesMurs(enceinte, unite.x, unite.y) ? RECO.portee_ville_m : RECO.portee_m;
  return dist(eclaireur, unite) <= portee;
}
// Un piquet posé en (x, y) prend-il ce parti d'éclaireurs ? Un éclaireur entré dans les murs ne se prend qu'à 500 m.
export function prend(piquet, eclaireur, enceinte) {
  return dist(piquet, eclaireur) <= (dansLesMurs(enceinte, eclaireur.x, eclaireur.y) ? RECO.portee_ville_m : RECO.portee_m);
}
// Le rayon à dessiner autour d'une pièce posée (éclaireur ou piquet).
export const rayonDe = (enceinte, x, y) => (dansLesMurs(enceinte, x, y) ? RECO.portee_ville_m : RECO.portee_m);

// Combien de pions un camp peut déplacer après le rapport : un tiers de ceux qui sont posés (hors pièces de reconnaissance).
export const deplacementsPermis = (unites, entrees) => Math.ceil(unites.filter((u) => u.x != null && !entrees.get(u.ref)?.reco).length * RECO.part_redeploiement);
