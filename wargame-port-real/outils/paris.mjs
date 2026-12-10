// LES PARIS DE LA TRIBUNE. Le commentateur et le spectateur de la tribune parient l'un contre l'autre sur la suite de
// la partie, pour des PIÈCES (des dragons d'or). Chacun part avec BOURSE pièces.
//
//   - Le commentateur tient toujours deux ou trois paris à lui en cours ; il les pose quand il prend la parole, avec
//     sa justification et sa mise. Le spectateur dit ✓ (« ça arrivera ») ou ✕ (« non ») et mise à son tour.
//   - Le spectateur pose aussi ses propres paris (trois en cours au plus), avec sa mise ; le commentateur y répond à sa
//     prochaine prise de parole : il tient pour ou contre, mise, et dit pourquoi.
//   - Le commentateur tranche tous les paris après la résolution. Qui avait vu juste GAGNE sa mise, qui s'est trompé
//     la PERD ; un pari annulé rend les mises. Une mise engagée sur un pari en cours n'est plus disponible.
//   - LA COTE : le commentateur annonce pour chaque pari les chances qu'il donne à l'énoncé (`chances`, de 10 à 90 %).
//     Qui gagne en ayant parié sur le côté le moins probable touche davantage : « oui » rapporte mise × (100 − c) / c,
//     « non » rapporte mise × c / (100 − c). À 50 %, on double sa mise des deux côtés. Qui perd ne perd que sa mise.
//
// Tout est dans etat/paris.json, gagnés, perdus et annulés compris :
//   { partie, paris: [ { id, auteur: 'commentateur' | 'spectateur', pose_au_tour, moment, enonce, echeance_tour,
//                        etat: 'en cours' | 'gagne' | 'perdu' | 'annule',
//                        pourquoi, mise_commentateur, avis_commentateur,      ← le commentateur : sa raison, sa mise, son côté
//                        avis: 'oui' | 'non' | null, mise, justification,     ← le spectateur : son côté, sa mise, sa raison
//                        avis_au_tour, justification_au_tour, tranche_au_tour, raison } ] }
// Sur un pari du commentateur, son côté est toujours « oui » ; sur un pari du spectateur, c'est le spectateur qui dit
// « oui », et `pourquoi` porte la réponse du commentateur. « gagne » veut dire : ce que dit l'énoncé est arrivé.
// Le fichier parle de la vérité du terrain : il ne sort que par la tribune (serveur.mjs, /api/paris, arbitre seulement).
import fs from 'node:fs';
import path from 'node:path';

export const REL = path.join('etat', 'paris.json');
export const MIN_EN_COURS = 2, MAX_EN_COURS = 3, BOURSE = 100, MISE_DEFAUT = 5, MAX_SPECTATEUR = 3;
// l'échéance d'un pari : un tour, ou null — le pari ne se tranche alors qu'à la fin de la partie
const echeanceDe = (v, tour) => { if (v == null || v === '' || /fin|partie/i.test(String(v))) return null; const e = Math.round(Number(v)); return Number.isFinite(e) && e > 0 ? Math.max(e, tour) : null; };
const direEcheance = (p) => (p.echeance_tour == null ? 'à la fin de la partie' : 'fin du tour ' + p.echeance_tour);
const court = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Les paris de la partie en cours (un fichier d'une autre partie est tenu pour vide). */
export function lire(racine, partie) {
  let P = null;
  try { P = JSON.parse(fs.readFileSync(path.join(racine, REL), 'utf8')); } catch { P = null; }
  if (!P || !Array.isArray(P.paris) || (partie?.id && P.partie !== partie.id)) P = { _: 'Les paris de la tribune (outils/paris.mjs). Le commentateur voit les deux camps : ce fichier ne se montre qu\'à la tribune.', partie: partie?.id || null, paris: [] };
  return P;
}
const ecrire = (racine, P) => { fs.mkdirSync(path.join(racine, 'etat'), { recursive: true }); fs.writeFileSync(path.join(racine, REL), JSON.stringify(P, null, 2) + '\n'); };
export const enCours = (P) => P.paris.filter((p) => p.etat === 'en cours');
const duPublic = (p) => p.auteur === 'spectateur';

// le côté et la mise de chacun sur un pari
const cote = (p, qui) => (qui === 'commentateur' ? (duPublic(p) ? p.avis_commentateur || null : 'oui') : p.avis || null);
const mise = (p, qui) => (cote(p, qui) ? Math.max(0, Math.round(Number(qui === 'commentateur' ? p.mise_commentateur : p.mise) || (qui === 'commentateur' && !duPublic(p) && p.mise_commentateur == null ? 1 : p.mise == null && qui === 'spectateur' ? 1 : 0))) : 0);
const chancesDe = (v) => { const c = Math.round(Number(v)); return Number.isFinite(c) ? Math.min(90, Math.max(10, c)) : null; };
/** Ce qu'une pièce misée rapporte si l'on gagne, de ce côté : la cote. Sans chances annoncées, un pour un. */
export function rapport(p, cote_) { const c = chancesDe(p.chances); return c == null ? 1 : cote_ === 'oui' ? (100 - c) / c : c / (100 - c); }
/** Ce qu'un pari tranché rapporte à l'un des deux : sa mise fois la cote s'il avait vu juste, −mise sinon, 0 s'il est annulé ou sans avis. */
export function gain(p, qui) {
  const c = cote(p, qui), m = mise(p, qui);
  if (!c || !m || (p.etat !== 'gagne' && p.etat !== 'perdu')) return 0;
  return (c === 'oui') === (p.etat === 'gagne') ? Math.max(1, Math.round(m * rapport(p, c))) : -m;
}
/** La bourse de chacun : ce qu'il a, ce qui est engagé sur des paris en cours, ce qu'il peut encore miser. */
export function bourse(P, qui) {
  const a = BOURSE + P.paris.reduce((s, p) => s + gain(p, qui), 0), engage = enCours(P).reduce((s, p) => s + mise(p, qui), 0);
  return { pieces: a, engage, libre: Math.max(0, a - engage) };
}
// une mise demandée, ramenée à ce que la bourse permet (sans compter ce que ce pari engage déjà)
function miseAdmise(P, qui, p, voulue) {
  const libre = bourse(P, qui).libre + (p ? mise(p, qui) : 0), v = Math.round(Number(voulue));
  return Math.max(0, Math.min(libre, Number.isFinite(v) && v >= 1 ? v : MISE_DEFAUT));
}

export function scores(P) {
  const tranches = P.paris.filter((p) => p.etat === 'gagne' || p.etat === 'perdu');
  return { tranches: tranches.length, avis_donnes: tranches.filter((p) => cote(p, 'spectateur')).length, depart: BOURSE,
    commentateur: bourse(P, 'commentateur'), spectateur: bourse(P, 'spectateur') };
}

/** Ce qu'on dit au commentateur, à la suite de sa consigne du moment. */
export function consigne(P, moment, tour) {
  const c = enCours(P), siens = c.filter((p) => !duPublic(p)), autres = c.filter(duPublic), s = scores(P);
  const echue = (p) => (p.echeance_tour != null && p.echeance_tour <= tour && moment === 'apres' ? ' (ÉCHUE : à trancher maintenant)' : '');
  const ligneSien = (p) => `  - ${p.id} — « ${p.enonce} » — ta mise : ${mise(p, 'commentateur')}${p.chances ? `, chances annoncées : ${p.chances} %` : ''}${p.pourquoi ? ` — parce que : ${p.pourquoi}` : ''}${p.avis ? ` — ton public dit ${p.avis === 'oui' ? 'OUI' : 'NON'} et mise ${mise(p, 'spectateur')}${p.justification ? ` : « ${p.justification} »` : ''}` : ' — ton public n\'a pas encore parié'} — échéance : ${direEcheance(p)}${echue(p)}`;
  const ligneAutre = (p) => `  - ${p.id} — ton public affirme : « ${p.enonce} » et mise ${mise(p, 'spectateur')}${p.justification ? ` (« ${p.justification} »)` : ''} — ${p.avis_commentateur ? `tu as dit ${p.avis_commentateur === 'oui' ? 'OUI' : 'NON'} et misé ${mise(p, 'commentateur')}` : 'TU N\'AS PAS ENCORE RÉPONDU'} — échéance : ${direEcheance(p)}${echue(p)}`;
  const manque = Math.max(0, MIN_EN_COURS - siens.length), place = Math.max(0, MAX_EN_COURS - siens.length);
  let t = `\n\nLES PARIS DE LA TRIBUNE. Ton public et toi pariez l'un contre l'autre pour des PIÈCES, des dragons d'or. Chacun est parti avec ${BOURSE}. LA COTE : pour chaque pari tu annonces les chances que tu donnes à l'énoncé (champ chances, de 10 à 90 %). Qui gagne sur le côté le moins probable touche plus : « oui » rapporte mise × (100 − chances) / chances, « non » rapporte mise × chances / (100 − chances) ; qui perd ne perd que sa mise. À 80 %, ton « oui » ne te rapporte qu'un quart de ta mise, et le « non » de ton public quadruple la sienne : annonce des chances HONNÊTES, c'est toi qui tiens le livre. TA BOURSE : ${s.commentateur.pieces} pièces (${s.commentateur.engage} engagées, ${s.commentateur.libre} libres). CELLE DE TON PUBLIC : ${s.spectateur.pieces} pièces (${s.spectateur.engage} engagées).\n`;
  t += `Tes paris en cours (tu en tiens toujours ${MIN_EN_COURS} ou ${MAX_EN_COURS}) :\n${siens.length ? siens.map(ligneSien).join('\n') : '  (aucun)'}\n`;
  t += `Les paris posés par ton public :\n${autres.length ? autres.map(ligneAutre).join('\n') : '  (aucun)'}\n`;
  t += 'Ajoute à ton objet le champ `paris`: { "verdicts": [ … ], "nouveaux": [ … ], "reponses": [ … ] } (chaque liste peut être vide).\n';
  if (moment === 'apres') t += '- `verdicts` : tranche ceux que ce tour décide — les tiens COMME ceux de ton public, avec la même rigueur — et TOUS ceux dont l\'échéance est atteinte : { "id": "p3", "issue": "gagne" | "perdu" | "annule", "raison": "une phrase, avec le fait qui tranche" }. « gagne » : ce que dit l\'énoncé est arrivé ; « perdu » : c\'est manqué, ou l\'échéance est passée sans que ce soit arrivé ; « annule » : la question n\'a plus de sens (à n\'employer que par nécessité). Un pari que rien ne tranche encore reste en cours : ne le cite pas. Tu es juge et partie : sois irréprochable, même quand tu perds des pièces.\n';
  else t += '- `verdicts` : rien avant la résolution, sauf un pari que les feuilles d\'ordres rendent sans objet (« annule »).\n';
  t += `- \`nouveaux\` : ${place ? `pose ${manque ? `au moins ${manque} et ` : ''}au plus ${place} nouveau(x) pari(s) à toi, compte tenu de ceux que tu tranches` : 'tu en as déjà ' + MAX_EN_COURS + ' : n\'en pose que si tu en tranches'} : { "enonce": "…", "pourquoi": "…", "echeance_tour": N, "mise": M, "chances": C }. chances : ce que tu donnes vraiment à ton énoncé, en pour cent (10 à 90) — dis-le à voix haute (« je lui donne deux chances sur trois »). \`mise\` : de 1 à ${Math.max(1, s.commentateur.libre)} pièces, selon ta confiance — 5 pour une intuition, 15 quand tu es sûr, davantage quand tu jouerais ta chemise ; varie-les, et dis ta mise à voix haute. \`pourquoi\` est OBLIGATOIRE : ta justification en une ou deux phrases, par les faits du terrain et des feuilles d'ordres — qui va faire quoi, et ce qui empêche le contraire (« Le Donjon tient au tour 12 parce que la garnison s'y replie entière et que les Noirs n'ont plus d'engin capable d'ouvrir la herse ; les dragons ne brûlent pas la pierre. »). Un pari sans \`pourquoi\` est refusé. L'énoncé reste court et tranchable (le fait et le tour) ; l'explication va dans \`pourquoi\`, pas dans l'énoncé. Un pari est une affirmation PRÉCISE et VÉRIFIABLE sur ce qui va arriver, que TU tiens pour vraie, et qu'on tranchera par oui ou non au plus tard à la fin du tour d'échéance (à partir du tour ${tour}, AUSSI LOIN QUE TU VEUX) ; ou, avec "echeance_tour": null, seulement à LA FIN DE LA PARTIE — c'est ainsi qu'on parie sur l'issue (« Les Noirs finissent à 20 points ou plus. », « La défense gagne. », « Vhagar est encore en vie à la fin. ») : « La porte du Roi tombe avant la fin du tour ${tour + 2}. » Un pari peut courir sur PLUSIEURS TOURS : mêle un pari court (ce tour ou le suivant), des paris longs sur le cours de la partie, et de temps en temps un pari sur l'issue (« Le Donjon Rouge tient encore à la fin du tour ${tour + 8}. »). Pas de pari gagné d'avance, pas de pari qu'on ne saurait trancher, pas deux paris sur la même chose. Annonce tes paris dans ton texte, et reviens sur ceux que tu tranches.\n`;
  t += '- `reponses` : pour CHAQUE pari de ton public auquel tu n\'as pas encore répondu : { "id": "p7", "avis": "oui" | "non", "mise": M, "chances": C, "pourquoi": "…" }. `chances` : ce que tu donnes à SON énoncé, en pour cent (10 à 90) : la cote à laquelle sa mise sera payée, et la tienne aussi. « oui » : tu penses comme lui que cela arrivera ; « non » : tu paries contre lui. Mise selon ta confiance, justifie en une ou deux phrases par les faits, et réponds-lui dans ton texte — c\'est lui qui te défie. Tu vois les deux camps et lui aussi : ne te défile pas.\n';
  return t;
}

/** Applique ce que le commentateur a rendu. Rend { tranches, poses, reponses } pour le fil, ou null si rien. */
export function appliquer(racine, partie, rendu, moment, tour) {
  const P = lire(racine, partie), tranches = [], poses = [], refuses = [], reponses = [];
  const r = rendu && typeof rendu === 'object' ? rendu : {};
  for (const v of Array.isArray(r.verdicts) ? r.verdicts : []) {
    const p = P.paris.find((x) => x.id === v?.id && x.etat === 'en cours');
    if (!p || !['gagne', 'perdu', 'annule'].includes(v.issue)) continue;
    if (moment !== 'apres' && v.issue !== 'annule') continue;      // on ne gagne ni ne perd avant la résolution
    Object.assign(p, { etat: v.issue, tranche_au_tour: tour, raison: court(v.raison, 300) });
    tranches.push({ id: p.id, auteur: p.auteur || 'commentateur', enonce: p.enonce, etat: p.etat, raison: p.raison, gain_commentateur: gain(p, 'commentateur'), gain_spectateur: gain(p, 'spectateur') });
  }
  for (const a of Array.isArray(r.reponses) ? r.reponses : []) {
    const p = P.paris.find((x) => x.id === a?.id && x.etat === 'en cours' && duPublic(x) && !x.avis_commentateur);
    if (!p || !['oui', 'non'].includes(a.avis)) continue;
    p.avis_commentateur = a.avis; p.mise_commentateur = 0; p.mise_commentateur = miseAdmise(P, 'commentateur', null, a.mise);
    p.pourquoi = court(a.pourquoi, 500); p.repondu_au_tour = tour; p.chances = chancesDe(a.chances) ?? 50;
    reponses.push({ id: p.id, enonce: p.enonce, avis: p.avis_commentateur, mise: p.mise_commentateur, pourquoi: p.pourquoi });
  }
  for (const n of Array.isArray(r.nouveaux) ? r.nouveaux : []) {
    if (enCours(P).filter((p) => !duPublic(p)).length >= MAX_EN_COURS) break;
    const enonce = court(n?.enonce, 240), pourquoi = court(n?.pourquoi, 500);
    if (pourquoi.length < 20) { refuses.push({ enonce, motif: 'pas de justification' }); continue; }
    if (enonce.length < 12 || P.paris.some((x) => x.etat === 'en cours' && x.enonce.toLowerCase() === enonce.toLowerCase())) continue;
    const p = { id: 'p' + (P.paris.length + 1), auteur: 'commentateur', pose_au_tour: tour, moment, enonce, pourquoi, echeance_tour: n.echeance_tour === undefined ? tour + 1 : echeanceDe(n.echeance_tour, tour), etat: 'en cours', mise_commentateur: miseAdmise(P, 'commentateur', null, n.mise), chances: chancesDe(n.chances) ?? 50, avis: null };
    P.paris.push(p); poses.push({ id: p.id, enonce: p.enonce, pourquoi: p.pourquoi, echeance_tour: p.echeance_tour, mise: p.mise_commentateur, chances: p.chances });
  }
  if (tranches.length || poses.length || reponses.length || !fs.existsSync(path.join(racine, REL))) ecrire(racine, P);
  return tranches.length || poses.length || refuses.length || reponses.length ? { tranches, poses, ...(reponses.length ? { reponses } : {}), ...(refuses.length ? { refuses } : {}) } : null;
}

/** Ce que le spectateur fait depuis la tribune : poser un pari, donner son avis et sa mise, se justifier, retirer un pari. */
export function agir(racine, partie, c, tour) {
  const P = lire(racine, partie), t = Number.isFinite(Number(tour)) ? Number(tour) : 0;
  if (c?.nouveau && typeof c.nouveau === 'object') {
    const enonce = court(c.nouveau.enonce, 240);
    if (enonce.length < 12) return { erreur: 'Écrivez ce que vous pariez : un fait précis, et pour quand.' };
    if (enCours(P).filter(duPublic).length >= MAX_SPECTATEUR) return { erreur: `Vous avez déjà ${MAX_SPECTATEUR} paris en cours.` };
    if (bourse(P, 'spectateur').libre < 1) return { erreur: 'Votre bourse est vide : attendez qu\'un pari soit tranché.' };
    P.paris.push({ id: 'p' + (P.paris.length + 1), auteur: 'spectateur', pose_au_tour: t, moment: 'tribune', enonce, echeance_tour: echeanceDe(c.nouveau.echeance_tour, t),
      etat: 'en cours', avis: 'oui', avis_au_tour: t, mise: miseAdmise(P, 'spectateur', null, c.nouveau.mise), justification: court(c.nouveau.justification, 500) || undefined, avis_commentateur: null });
    ecrire(racine, P);
    return etat(racine, partie);
  }
  const p = P.paris.find((x) => x.id === String(c?.id || ''));
  if (!p) return { erreur: 'Pari inconnu.' };
  if (p.etat !== 'en cours') return { erreur: 'Ce pari est déjà tranché.' };
  if (c.retirer) {
    if (!duPublic(p) || p.avis_commentateur) return { erreur: 'On ne retire qu\'un pari à soi, et avant que le commentateur l\'ait relevé.' };
    P.paris.splice(P.paris.indexOf(p), 1); ecrire(racine, P);
    return etat(racine, partie);
  }
  if ('avis' in c && !duPublic(p)) {
    const avis = c.avis === 'oui' || c.avis === 'non' ? c.avis : null;
    p.avis = avis; p.avis_au_tour = avis ? t : undefined;
    if (!avis) p.mise = undefined; else if (!(Number(p.mise) >= 1)) { p.mise = 0; p.mise = miseAdmise(P, 'spectateur', null, c.mise); }
  }
  if (c.mise !== undefined && p.avis) { const avant = p.mise; p.mise = 0; p.mise = miseAdmise(P, 'spectateur', null, c.mise) || Math.min(avant || 0, bourse(P, 'spectateur').libre); }
  if (typeof c.justification === 'string') { p.justification = court(c.justification, 500) || undefined; p.justification_au_tour = p.justification ? t : undefined; }
  ecrire(racine, P);
  return etat(racine, partie);
}

/** Ce que la tribune affiche. */
export function etat(racine, partie) {
  const P = lire(racine, partie);
  return { paris: P.paris.map((p) => ({ ...p, auteur: p.auteur || 'commentateur', cote_commentateur: cote(p, 'commentateur'), mise_commentateur: mise(p, 'commentateur'), mise: mise(p, 'spectateur'), gain_commentateur: gain(p, 'commentateur'), gain_spectateur: gain(p, 'spectateur'), rapporte_oui: rapport(p, 'oui'), rapporte_non: rapport(p, 'non') })),
    scores: scores(P), en_cours: enCours(P).length, max_spectateur: MAX_SPECTATEUR, mise_defaut: MISE_DEFAUT };
}
