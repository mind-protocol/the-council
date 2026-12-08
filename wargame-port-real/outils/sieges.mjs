// Qui est souverain, qui est lieutenant. Un siège inscrit dans echelles/<id>.json → « lieutenants » n'est le lieutenant
// de son chef QUE tant qu'il est tenu par l'IA. Dès qu'un humain le tient, il redevient un souverain à part entière :
// il compose sa propre armée, il a ses batailles, ses commandants et ses cavaliers (partie à deux attaquants humains).
// Tout le code qui lit « lieutenants » passe par ici, pour que les deux cas ne divergent pas.
//
// Les capitaines. Quand un camp n'a plus de lieutenant tenu par l'IA (ses deux souverains sont humains), il faut encore
// quelqu'un pour jouer les commandants de bataille : c'est un siège d'état-major, posé dans partie.json à l'installation
// (« etat_major »: <siège du premier souverain>). Il est toujours tenu par l'IA, n'a ni personnage ni troupes, ne compose
// rien ; il écrit la feuille des commandants de TOUTES les batailles du camp, celles des deux souverains.

/** Ce siège est-il joué par l'IA ? (en mode « versus », tous les sièges sont humains) */
export const estEtatMajor = (partie, siege) => !!partie?.sieges?.[siege]?.etat_major;
export const tenuParIA = (partie, siege) => estEtatMajor(partie, siege) || (partie?.mode === 'ia' && partie?.sieges?.[siege]?.tenu_par === 'ia');

/** { lieutenant: chef } pour les seuls lieutenants tenus par l'IA. Sans partie lisible, la table telle qu'elle est écrite. */
export function lieutenantsEffectifs(partie, echelle) {
  const tous = echelle?.lieutenants || {};
  if (!partie?.sieges) return { ...tous };
  const res = {};
  // un lieutenant dont le siège n'existe pas dans cette partie (Daemon, ôté à l'installation quand l'IA le tiendrait
  // dans un camp à cavaliers : outils/installer-partie.mjs) n'est le lieutenant de personne
  for (const [l, chef] of Object.entries(tous)) if (partie.sieges[l] && tenuParIA(partie, l)) res[l] = chef;
  for (const [s, x] of Object.entries(partie.sieges)) if (x.etat_major && partie.sieges[x.etat_major]) res[s] = x.etat_major;
  return res;
}

/** Les souverains d'un camp : ses sièges qui ne sont le lieutenant de personne, dans l'ordre de partie.json. */
export function souverainsDe(partie, echelle, camp) {
  const l = lieutenantsEffectifs(partie, echelle);
  return Object.keys(partie?.sieges || {}).filter((s) => partie.sieges[s].camp === camp && !l[s]);
}

/** La configuration d'échelle avec ses lieutenants effectifs (une copie : le fichier n'est pas touché). */
export const echelleEffective = (partie, echelle) => (echelle ? { ...echelle, lieutenants: lieutenantsEffectifs(partie, echelle) } : echelle);
