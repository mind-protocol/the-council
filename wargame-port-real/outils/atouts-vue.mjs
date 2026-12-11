// Ce qu'un camp a le droit de voir du registre des atouts (etat/atouts.json).
//
// Le registre entier est à l'arbitre. Un camp voit :
//   - SES atouts, en entier, sauf le champ `secret` (tirages de l'arbitre, atout déjoué à son insu) ;
//   - de l'adversaire, seulement les atouts RÉVÉLÉS (`revele: true` : connus dès le départ, ou révélés par l'arbitre
//     quand ils ont joué), sans prix, sans choix, sans secret, et pour un atout révélé en cours de partie seulement
//     les cibles elles-mêmes révélées.
// Module sans dépendance : le serveur l'importe, et rien n'empêche une page de l'importer aussi.
//
//   import { vuePour, marquesPour } from './outils/atouts-vue.mjs';
//   const vu = vuePour(registre, 'noirs');        // à mettre dans la réponse de /api/etat (etat.atouts)

const sansSecret = ({ secret, ...e }) => e;

/** Le registre filtré pour un camp ('noirs' | 'verts'). Pour l'arbitre, donner le registre tel quel. */
export function vuePour(registre, camp) {
  if (!registre || !['noirs', 'verts'].includes(camp)) return { camp, atouts: [], adverses: [], marques: [] };
  const miens = registre.atouts.filter((e) => e.camp === camp).map(sansSecret);
  const adverses = registre.atouts.filter((e) => e.camp !== camp && e.revele).map((e) => ({
    id: e.id, atout: e.atout, nom: e.nom, famille: e.famille, camp: e.camp, etat: e.etat, regle: e.regle,
    revele_au_tour: e.revele_au_tour ?? null, marque: e.marque,
    cibles: (e.cibles || []).filter((c) => e.connu === 'depart' || c.revele).map(({ leurre, ...c }) => c),
  }));
  const vu = { camp, role: registre.comptes?.[camp]?.role ?? null, compte: registre.comptes?.[camp] ?? null, atouts: miens, adverses };
  vu.marques = marquesPour(vu);
  return vu;
}

/** La liste à plat des marques à dessiner, à partir d'une vue (jamais du registre entier). */
export function marquesPour(vu) {
  const liste = [];
  const pousser = (e, aSoi) => {
    const base = { atout: e.atout, entree: e.id, nom: e.nom, icone: e.marque?.icone || e.atout, camp: e.camp, a_soi: aSoi, revele: e.revele === true, etat: e.etat, regle: e.regle, usages_restants: e.usages_restants ?? null, quantite: e.quantite ?? 1 };
    if (e.marque?.cible === 'camp' || !(e.cibles || []).length) liste.push({ ...base, cible: { genre: 'camp' } });
    else for (const c of e.cibles) liste.push({ ...base, cible: c, etat: c.servi ? 'servi' : e.etat });
  };
  for (const e of vu.atouts || []) pousser(e, true);
  for (const e of vu.adverses || []) pousser(e, false);
  return liste;
}

/** Vérifie qu'une vue ne laisse rien passer de l'autre camp : rend la liste des fuites (vide = bon). Sert aux essais. */
export function fuites(registre, camp) {
  const texte = JSON.stringify(vuePour(registre, camp)), f = [];
  if (/"secret"/.test(texte)) f.push('le champ secret est sorti');
  for (const e of registre.atouts) if (e.camp !== camp && !e.revele && texte.includes(`"${e.id}"`)) f.push(`atout adverse non révélé visible : ${e.id}`);
  return f;
}
