// L'issue de la partie, dite du point de vue de celui qui la lit.
//
// Le compte du chapitre 15 (outils/resoudre.mjs score) se fait pour l'ATTAQUANT, les Noirs : « Échec » y veut dire que
// la défense a tenu. L'objet `fin` de partie.json ({ tour, vainqueur, issue, points }) garde cette forme ; ce module ne
// change que la façon de l'afficher.
//
//   issueDuTotal(total)     → 'TRIOMPHE' | 'VICTOIRE' | 'VICTOIRE AMÈRE' | 'ÉCHEC' (la table du chapitre 15)
//   issuePour(fin, camp)    → la phrase pour un lecteur de ce camp (« Victoire de la défense », « Défaite », …)
//   issueDesDeux(fin)       → la phrase pour tous (palmarès) : « Échec des Noirs — victoire de la défense »
//   LIBELLE_POINTS          → le libellé du total

export const ATTAQUANT = 'noirs', DEFENSEUR = 'verts';
export const LIBELLE_POINTS = "points de l'attaquant (les Noirs)";

export const issueDuTotal = (total) => (total >= 45 ? 'TRIOMPHE' : total >= 35 ? 'VICTOIRE' : total >= 25 ? 'VICTOIRE AMÈRE' : 'ÉCHEC');

// Le score peut monter grâce aux quartiers et aux portes avant que le Donjon tombe ; ces points
// donnent une victoire amère, jamais le trône. Les deux issues hautes exigent le Donjon tenu.
export const issueAuSiege = (total, donjonTenu) => donjonTenu ? issueDuTotal(total) : (total >= 25 ? 'VICTOIRE AMÈRE' : 'ÉCHEC');

const sansAccent = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// le grade de la table, lu dans le texte de l'issue (écrit par l'arbitre, en capitales ou non)
function grade(issue) {
  const t = sansAccent(issue);
  if (/victoire (de la defense|des verts)/.test(t)) return 'echec';      // déjà dite du côté vert
  if (/triomphe/.test(t)) return 'triomphe';
  if (/victoire amere/.test(t)) return 'amere';
  if (/echec/.test(t)) return 'echec';
  if (/victoire/.test(t)) return 'victoire';
  return null;
}
const POUR_ATTAQUANT = { triomphe: 'Triomphe', victoire: 'Victoire', amere: 'Victoire amère', echec: 'Échec' };
const POUR_DEFENSEUR = {
  triomphe: 'Défaite de la défense : triomphe des Noirs',
  victoire: 'Défaite de la défense : victoire des Noirs',
  amere: 'Défaite de la défense, chèrement vendue : victoire amère des Noirs',
  echec: 'Victoire de la défense : échec des Noirs',
};
const NOM = { noirs: 'Noirs', verts: 'Verts' };

// fin : l'objet de partie.json (ou une simple chaîne d'issue) ; camp : 'noirs' | 'verts' | autre (arbitre)
export function issuePour(fin, camp) {
  const f = fin && typeof fin === 'object' ? fin : { issue: fin };
  const g = grade(f.issue);
  // le vainqueur déclaré contredit la table (une retraite générale, par exemple) : il l'emporte, le compte reste dit
  if (g && NOM[f.vainqueur] && (f.vainqueur === DEFENSEUR) !== (g === 'echec') && (camp === ATTAQUANT || camp === DEFENSEUR))
    return `${f.vainqueur === camp ? 'Victoire' : 'Défaite'} — au compte des points : ${POUR_ATTAQUANT[g].toLowerCase()} des Noirs`;
  if (camp === ATTAQUANT && g) return POUR_ATTAQUANT[g];
  if (camp === DEFENSEUR && g) return POUR_DEFENSEUR[g];
  if (!camp || (camp !== ATTAQUANT && camp !== DEFENSEUR)) return issueDesDeux(f);
  // une issue hors de la table (« Abandon », …) : c'est le vainqueur déclaré qui parle
  const brut = String(f.issue || '').trim(), v = f.vainqueur;
  const dit = v === camp ? 'Victoire' : NOM[v] ? 'Défaite' : v === 'aucun' ? 'Ni vainqueur ni vaincu' : '';
  return [brut, dit].filter(Boolean).join(' : ') || 'Fin de la partie';
}

export function issueDesDeux(fin) {
  const f = fin && typeof fin === 'object' ? fin : { issue: fin };
  const g = grade(f.issue);
  if (g && NOM[f.vainqueur] && (f.vainqueur === DEFENSEUR) !== (g === 'echec')) return `Victoire des ${NOM[f.vainqueur]} — au compte des points : ${POUR_ATTAQUANT[g].toLowerCase()} des Noirs`;
  if (g) return `${POUR_ATTAQUANT[g]} des Noirs — ${g === 'echec' ? 'victoire de la défense' : 'défaite de la défense'}`;
  const brut = String(f.issue || '').trim(), v = f.vainqueur;
  return [brut, NOM[v] ? `victoire des ${NOM[v]}` : v === 'aucun' ? 'ni vainqueur ni vaincu' : ''].filter(Boolean).join(' — ') || 'Fin de la partie';
}
