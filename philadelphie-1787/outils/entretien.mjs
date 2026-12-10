// LES ENTRETIENS : le joueur va parler à un délégué, le sonde, lui propose un échange de voix.
//
// La DÉCISION du délégué est calculée ici, par règle (elle doit être juste et explicable). L'IA, quand elle est là,
// ne fait que lui donner sa voix ; sans elle, il répond par une phrase toute faite.
//
//   sonder      { question }                        il dit où il en est : le joueur le sait désormais précisément
//   offre       { il: { question, option },         « votez ceci »
//                 vous: { question, option } | null }   « et la Virginie votera cela » (null : simple prière)
//   (rien)      conversation libre, sans effet mécanique
import { alea } from './alea.mjs';
import { LIMITES } from './partie.mjs';

const mots = (D, q, ideal, ferme) => {
  const Q = D.regle.Q.get(q), o = Q.options.find((x) => x.id === D.regle.preferee(q, ideal));
  const ecart = Math.abs(ideal - o.pos);
  const tenue = ferme >= 0.9 ? 'et rien ne l\'en fera démordre' : ferme >= 0.65 ? 'et il y tient' : ferme >= 0.4 ? 'sans en faire une affaire d\'honneur' : 'mais il suivra le vent';
  return `${Q.court} : il penche pour « ${o.texte.toLowerCase()} »${ecart > 0.25 ? ' sans enthousiasme' : ''}, ${tenue}`;
};

/** Peut-on encore lui parler cette semaine ? null si oui, sinon la raison. */
export function refusDeParler(P, D, id) {
  const d = D.parId.get(id);
  if (!d || d.absent) return 'Il n\'est pas à Philadelphie.';
  if (d.joueur) return 'C\'est vous.';
  if (P.phase !== 'ordres') return 'La semaine est close.';
  const sem = (P.entretiens[P.semaine] ||= {}), fil = sem[id] || [];
  if (fil.filter((m) => m.de === 'vous').length >= LIMITES.repliques * (d.etat === 'va' ? 2 : 1)) return 'Vous l\'avez assez retenu cette semaine.';
  if (d.etat !== 'va' && !sem[id] && Object.keys(sem).filter((x) => D.parId.get(x).etat !== 'va').length >= LIMITES.entretiens) return `Vous n'avez le temps que de ${LIMITES.entretiens} entretiens hors de votre délégation par semaine.`;
  return null;
}

/** Tranche ce que le délégué répond. Modifie P (estimations, engagements). */
export function decider(P, D, id, { sonder = null, offre = null } = {}) {
  const d = D.parId.get(id), ideal = P.ideal[id], conf = P.confiance[id], faits = [];
  let decision = { type: 'causer' };
  if (sonder && D.regle.Q.has(sonder.question)) {
    const q = sonder.question;
    // on ne se livre pas à quelqu'un dont on se défie
    if (conf < 0.25) decision = { type: 'sonde', question: q, mur: true, dit: 'Il élude : il ne vous fait plus confiance.' };
    else { P.estime[id][q] = { v: ideal[q], s: 0.05 }; decision = { type: 'sonde', question: q, dit: mots(D, q, ideal[q], d.ferme[q]) }; }
    faits.push(decision.dit);
  }
  if (offre?.il && D.regle.Q.has(offre.il.question)) {
    const il = offre.il, vous = offre.vous && D.regle.Q.has(offre.vous.question) ? offre.vous : null;
    const txt = (e) => `« ${D.regle.Q.get(e.question).options.find((o) => o.id === e.option).texte.toLowerCase()} » (${D.regle.Q.get(e.question).court.toLowerCase()})`;
    const g = D.regle.goutElement(il, ideal[il.question], P.projet[il.question]);
    const cout = Math.max(0, -g) * (0.2 + d.ferme[il.question]);
    if (g >= 0) {
      P.estime[id][il.question] = { v: ideal[il.question], s: 0.05 };
      decision = { type: 'acquis', il, dit: `Il votera ${txt(il)} de toute façon : inutile de rien lui donner.` };
    } else if (d.ferme[il.question] >= 0.9) {
      P.estime[id][il.question] = { v: ideal[il.question], s: 0.05 };
      const instr = D.etats.find((e) => e.id === d.etat).instructions;
      decision = { type: 'refus', il, dit: `Il refuse net de voter ${txt(il)} : ${instr ? 'ses instructions le lui interdisent' : 'c\'est pour lui une question de principe'}.` };
    } else {
      let gain = 0, deja = false;
      if (vous) {
        const madison = D.delegues.find((x) => x.joueur);
        deja = D.regle.preferee(vous.question, madison.ideal[vous.question]) === vous.option;
        gain = Math.max(0, D.regle.goutElement(vous, ideal[vous.question], P.projet[vous.question])) * (0.2 + d.ferme[vous.question]) * 1.2 * (deja ? 0.3 : 1);
      }
      // un échange : ce qu'il gagne doit valoir ce qu'il cède, pesé par sa confiance. Une prière : il ne cède que peu de chose.
      const prix = vous ? cout : cout - 0.03 - (d.etat === 'va' ? 0.12 : 0.05) * conf;
      const accepte = vous ? gain * (0.5 + 0.5 * conf) > prix : prix <= 0;
      P.estime[id][il.question].s = Math.min(P.estime[id][il.question].s, 0.12);
      if (accepte) {
        const h = alea(`parole:${P.graine}:${P.semaine}:${id}:${il.question}`);
        for (const e of P.engagements) if (e.delegue === id && e.il.question === il.question && e.il_etat === 'en cours') e.il_etat = 'remplace';
        const en = { id: `e${P.engagements.length + 1}`, delegue: id, il, vous, semaine: P.semaine, marge: Math.round((0.02 + h() * 0.28) * 100) / 100, il_etat: 'en cours', vous_etat: vous ? 'en cours' : null };
        P.engagements.push(en);
        decision = { type: 'accord', il, vous, engagement: en.id, dit: vous ? `Il accepte : il votera ${txt(il)}, et la Virginie votera ${txt(vous)}.` : `Il se laisse convaincre : il votera ${txt(il)}.` };
      } else {
        const pourquoi = !vous ? 'il lui en coûterait trop pour une simple prière' : conf < 0.4 ? 'il ne vous fait plus assez confiance' : deja ? 'vous lui offrez ce que la Virginie fait déjà' : gain <= 0 ? 'ce que vous offrez ne l\'intéresse pas' : 'ce que vous offrez ne vaut pas ce que vous demandez';
        decision = { type: 'refus', il, vous, dit: `Il refuse de voter ${txt(il)} : ${pourquoi}.` };
      }
    }
    faits.push(decision.dit);
  }
  return { decision, faits };
}

/** La réplique par défaut, sans IA. */
export function repliqueToute(D, id, decision) {
  const d = D.parId.get(id);
  if (decision.type === 'causer') return `${d.nom} vous écoute poliment, parle du temps qu'il fait à Philadelphie, et ne s'engage à rien.`;
  return `${d.nom} — ${decision.dit}`;
}
