// LA COLÈRE D'UN QUARTIER : UN SEUL COMPTE, SIGNÉ. Un quartier a une colère (0 à 6) et le camp qu'elle vise (`contre`).
// Les deux camps tirent sur la même corde : ce qui fâche le quartier contre un camp commence par retirer à la colère
// qu'il avait contre l'autre, et il ne se retourne que si elle passe par zéro. Tout ce qui compte la colère passe par
// ici — la réquisition (vivres.mjs), le feu, le dragon et le combat de rue (resoudre.mjs, horloge-resout.mjs), les
// gestes de faveur (resoudre.mjs, peuple.mjs) — pour que tous comptent de la même façon.
//
//   monterContre(s, n, camp)   la colère monte de n CONTRE camp.   → { avant, avant_contre, colere, contre, epargne, retourne }
//   faveurPour(s, camp)        un geste de camp POUR les habitants. → { effet: 'baisse' | 'monte' | 'rien', avant, colere, contre }
export const AUTRE = { noirs: 'verts', verts: 'noirs' };
export const PLAFOND = 6;

export function monterContre(s, n, camp) {
  const avant = s.colere || 0, avant_contre = avant > 0 ? s.contre || null : null;
  // la réserve de vivres (atout : colere_epargnee) épargne d'abord la colère à ce camp
  const e = camp ? s.colere_epargnee?.[camp] || 0 : 0, epargne = Math.min(e, Math.max(0, n));
  if (epargne) s.colere_epargnee[camp] = e - epargne;
  const reste = n - epargne;
  let retourne = false;
  if (reste > 0) {
    if (!camp) s.colere = Math.min(PLAFOND, avant + reste);                         // un feu sans coupable : la colère monte, sans changer de cible
    else if (avant > 0 && avant_contre && avant_contre === AUTRE[camp]) {            // le quartier en voulait à l'autre : on retire d'abord
      const net = avant - reste;
      if (net > 0) s.colere = net;
      else if (net === 0) { s.colere = 0; s.contre = null; }
      else { s.colere = Math.min(PLAFOND, -net); s.contre = camp; retourne = true; }
    } else { s.colere = Math.min(PLAFOND, avant + reste); s.contre = camp; }
  }
  return { avant, avant_contre, colere: s.colere || 0, contre: (s.colere || 0) > 0 ? s.contre || null : null, epargne, retourne };
}

export function faveurPour(s, camp, { seulementContre = false } = {}) {
  const autre = AUTRE[camp], avant = s.colere || 0;
  let effet = 'rien';
  if (avant > 0 && s.contre === camp) { s.colere = avant - 1; effet = 'baisse'; if (!s.colere) s.contre = null; }
  else if (seulementContre || (avant > 0 && s.contre && s.contre !== autre)) effet = 'rien';
  else { s.colere = Math.min(PLAFOND, avant + 1); s.contre = autre; effet = 'monte'; }
  return { effet, avant, colere: s.colere || 0, contre: s.contre || null };
}

// « colère 3 contre les verts » / « colère 0 »
export const direColere = (s) => `colère ${s.colere || 0}${(s.colere || 0) > 0 && s.contre ? ` contre les ${s.contre}` : ''}`;
