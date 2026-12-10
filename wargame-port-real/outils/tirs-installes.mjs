// L'ÉCHANGE DE TIRS INSTALLÉ (outils/accalmie.mjs, outils/horloge-tour.mjs). Un tir est « installé » quand le tireur tirait
// déjà au tour d'avant sans avoir bougé, et que ni lui ni sa cible n'a bougé depuis. C'est un duel qui dure : il se rejoue
// seul d'heure en heure et ne demande aucune décision. La cible peut changer d'une heure à l'autre parmi les troupes
// immobiles à portée (un ordre de tir sans cible désignée prend la plus proche). Qu'une des deux troupes marche, ou qu'une
// troupe qui se taisait ouvre le tir, et c'est un événement comme un autre.
const cle = (j) => j.tireur;
const bouges = (deplaces) => new Set((deplaces || []).map((d) => d.pion));

/** Les tireurs du tour gardé (mj/evenements/tour-NN.json) dont aucune troupe n'a bougé pendant ce tour. */
export function pairesDeTir(M) {
  const b = bouges(M?.deplaces), s = new Set();
  for (const j of M?.journal || []) if (j.type === 'tir' && j.tireur && j.cible && !b.has(j.tireur) && !b.has(j.cible)) s.add(cle(j));
  return s;
}
/** Du journal d'un tour, ce qui n'est PAS un tir installé : les seuls faits qui comptent pour couper une accalmie. */
export function horsTirsInstalles(journal, paires, deplaces) {
  const b = bouges(deplaces);
  return (journal || []).filter((j) => !(j.type === 'tir' && paires?.has(cle(j)) && !b.has(j.tireur) && !b.has(j.cible)));
}
