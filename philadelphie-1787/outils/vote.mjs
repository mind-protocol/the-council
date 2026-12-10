// LA RÈGLE DE VOTE. Tout vote du jeu passe par ici, et rien ici ne dépend d'une IA : un vote peut toujours être
// expliqué après coup.
//
// Une motion est soit { type: 'adopter', elements: [{ question, option }, …] } (un seul élément, ou un paquet),
// soit { type: 'renvoi', question } (renvoyer la question à un comité).
//
// Pour un délégué :
//   1. son GOÛT pour la motion : sur chaque question, il compare l'option proposée à son repli (ce qui est déjà voté,
//      sinon l'autre option la plus proche de son idée). Positif : il y gagne. Un paquet se pèse question par question,
//      chacune comptant selon ce qu'il y tient.
//   2. les PRESSIONS : sa parole donnée, le rapport d'un comité, le ténor qu'il suit, ses collègues de bloc. Elles
//      pèsent d'autant moins qu'il tient ferme à ce que la motion lui fait avaler.
//   3. un rien de hasard, reproductible.
// Il vote pour si le total est positif. Chaque délégation vote à la majorité de ses présents ; à égalité elle est
// « partagée » et ne compte pas. La motion passe si plus d'États votent pour que contre.
export const dist = (a, b) => Math.abs(a - b);
const borner = (x, m) => Math.max(-m, Math.min(m, x));

export function creerRegle(questions) {
  const Q = new Map(questions.map((q) => [q.id, q]));
  const pos = (q, o) => Q.get(q).options.find((x) => x.id === o).pos;
  const preferee = (q, ideal) => [...Q.get(q).options].sort((a, b) => dist(ideal, a.pos) - dist(ideal, b.pos))[0].id;

  function repli(q, ideal, option, e) {
    if (e?.statut === 'vote' && e.courante && e.courante !== option) return pos(q, e.courante);
    return [...Q.get(q).options].filter((o) => o.id !== option).sort((a, b) => dist(ideal, a.pos) - dist(ideal, b.pos))[0].pos;
  }
  const goutElement = (el, ideal, e) => dist(ideal, repli(el.question, ideal, el.option, e)) - dist(ideal, pos(el.question, el.option));

  /** { g, fmax } : le goût du délégué pour la motion, et ce qu'il tient le plus ferme parmi ce qu'elle lui fait avaler. */
  function gout(motion, ideal, ferme, projet) {
    if (motion.type === 'renvoi') {
      const q = motion.question, e = projet[q], ref = e.courante ?? e.proposee;
      const mecontent = (ref ? dist(ideal[q], pos(q, ref)) - 0.45 : 0.1) + (e.statut === 'bloque' ? 0.15 : 0);
      return { g: mecontent, fmax: mecontent < 0 ? ferme[q] : 0 };
    }
    let s = 0, w = 0, fmax = 0;
    for (const el of motion.elements) {
      const gi = goutElement(el, ideal[el.question], projet[el.question]), f = 0.2 + ferme[el.question];
      s += f * gi; w += f;
      if (gi < 0) fmax = Math.max(fmax, ferme[el.question]);
    }
    return { g: s / w, fmax };
  }

  /**
   * Fait voter la salle.
   *   presents   les délégués présents ({ id, etat, suit, joueur, bloc })
   *   ideal, ferme   { id: { question: nombre } }
   *   pression(d, g, fmax)   ce qui pousse ce délégué, hors ténor et bloc (parole donnée, comité…)
   *   consigne   true / false : le vote du joueur ; null s'il vote selon son goût
   *   h          le hasard (null : aucun)
   */
  function voter(motion, { presents, ideal, ferme, projet, pression = () => 0, consigne = null, h = null }) {
    const base = {}, det = {};
    for (const d of presents) {
      const { g, fmax } = gout(motion, ideal[d.id], ferme[d.id], projet);
      const p = pression(d, g, fmax);
      det[d.id] = { g, fmax, parole: p };
      base[d.id] = d.joueur && consigne !== null ? (consigne ? 1 : -1) : g + (1 - fmax) * p + (h ? (h() - 0.5) * 0.08 : 0);
    }
    // les collègues de bloc : la moyenne de ceux qui ne suivent personne
    const parBloc = {};
    for (const d of presents) if (!d.suit && !d.joueur) (parBloc[d.bloc] ||= []).push(base[d.id]);
    const moyBloc = Object.fromEntries(Object.entries(parBloc).map(([b, l]) => [b, l.reduce((a, x) => a + x, 0) / l.length]));
    const total = {};
    for (const d of presents) {
      if (d.joueur && consigne !== null) { total[d.id] = base[d.id]; continue; }
      const { fmax } = det[d.id];
      let t = base[d.id];
      if (d.suit && base[d.suit] !== undefined) { det[d.id].tenor = (1 - fmax) * 0.35 * borner(base[d.suit] / 0.4, 1); t += det[d.id].tenor; }
      else if (Math.abs(moyBloc[d.bloc] ?? 0) > 0.25) { det[d.id].bloc = (1 - fmax) * 0.15 * Math.sign(moyBloc[d.bloc]); t += det[d.id].bloc; }
      total[d.id] = t;
    }
    const parEtat = {};
    for (const d of presents) {
      const e = (parEtat[d.etat] ||= { pour: [], contre: [] });
      (total[d.id] > 0 ? e.pour : e.contre).push(d.id);
    }
    let pour = 0, contre = 0, partages = 0;
    for (const e of Object.values(parEtat)) {
      e.resultat = e.pour.length > e.contre.length ? 'pour' : e.pour.length < e.contre.length ? 'contre' : 'partage';
      if (e.resultat === 'pour') pour++; else if (e.resultat === 'contre') contre++; else partages++;
    }
    return { parEtat, total, detail: det, pour, contre, partages, adopte: pour > contre };
  }

  return { Q, pos, preferee, repli, goutElement, gout, voter };
}

/** Deux motions sont-elles la même ? */
export const cleMotion = (m) => (m.type === 'renvoi' ? 'renvoi:' + m.question : 'adopter:' + m.elements.map((e) => e.question + '=' + e.option).sort().join('+'));
