// L'ÉTAT D'UNE PARTIE : sa création, sa lecture, son écriture, et ce que le joueur a le droit d'en voir.
//
// partie/etat.json contient la VÉRITÉ (les idées réelles de chaque délégué). Le joueur n'en reçoit que la vue :
// ce qu'il CROIT savoir de chacun (`estime`), qui se précise par les entretiens et par les votes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { alea } from './alea.mjs';
import { creerRegle, dist } from './vote.mjs';

export const RACINE = process.env.PHILADELPHIE_RACINE || path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8').replace(/^﻿/, ''));
const FICHIER = () => path.join(RACINE, 'partie', 'etat.json');

export const LIMITES = { motions: 2, discours: 2, entretiens: 3, repliques: 5 };
export const SEUIL_SIGNER = 35;
const borne = (x) => Math.max(0, Math.min(1, x));

/** Les données fixes : questions, États, délégués, et la règle de vote bâtie dessus. */
export function donnees() {
  const q = lire('donnees/questions.json'), d = lire('donnees/delegues.json');
  const etats = new Map(d.etats.map((e) => [e.id, e]));
  const delegues = d.delegues.map((x) => ({ ...x, bloc: etats.get(x.etat).bloc }));
  return { questions: q.questions, semaines: q.semaines, objectifs: q.objectifs, etats: d.etats, delegues, parId: new Map(delegues.map((x) => [x.id, x])), regle: creerRegle(q.questions) };
}

export function nouvellePartie(D, graine = String(Date.now())) {
  const h = alea('partie:' + graine);
  const presents = D.delegues.filter((d) => !d.absent);
  const ideal = {}, estime = {}, confiance = {};
  // la réputation d'une délégation : la moyenne de ses membres, que tout le monde connaît à peu près
  const reputation = {};
  for (const e of D.etats) {
    const m = presents.filter((d) => d.etat === e.id);
    reputation[e.id] = Object.fromEntries(D.questions.map((q) => [q.id, m.length ? m.reduce((a, d) => a + d.ideal[q.id], 0) / m.length : 0.5]));
  }
  for (const d of presents) {
    ideal[d.id] = { ...d.ideal };
    confiance[d.id] = d.etat === 'va' ? 1 : 0.7;
    estime[d.id] = {};
    for (const q of D.questions) {
      if (d.etat === 'va') estime[d.id][q.id] = { v: d.ideal[q.id], s: 0 };
      else if (d.tenor) estime[d.id][q.id] = { v: borne(d.ideal[q.id] + (h() - 0.5) * 0.24), s: 0.15 };
      else estime[d.id][q.id] = { v: borne(reputation[d.etat][q.id] + (h() - 0.5) * 0.3), s: 0.3 };
    }
  }
  const projet = Object.fromEntries(D.questions.map((q) => [q.id, { courante: null, proposee: q.virginie, statut: q.virginie ? 'propose' : 'ouvert', rejets: [], marge: null, votee_semaine: null }]));
  const P = {
    graine, semaine: 1, phase: 'ordres', projet, ideal, estime, confiance,
    engagements: [], entretiens: {}, films: [], comites: [], bilan: null,
    feuille: feuilleVierge(D, projet),
  };
  P.dispositions = dispositions(P, D);
  return P;
}

export function feuilleVierge(D, projet, avant = null) {
  // la ligne de la Virginie : par défaut ce qui est voté, sinon le plan, sinon l'idée de Madison
  const madison = D.delegues.find((d) => d.joueur);
  const ligne = Object.fromEntries(D.questions.map((q) => [q.id, avant?.ligne?.[q.id] || q.virginie || D.regle.preferee(q.id, madison.ideal[q.id])]));
  return { ligne, motions: [], discours: [], rapport: avant?.rapport ?? false };
}

export const presentsDe = (D) => D.delegues.filter((d) => !d.absent);
export const ouvertes = (P, D) => D.questions.filter((q) => q.ouvre <= P.semaine).map((q) => q.id);

/**
 * L'humeur de chaque délégation devant un projet : 100 ravie, 0 prête à claquer la porte. Elle tient pour une part à
 * l'ensemble du texte, et pour une plus grande part à son pire grief : un État ne se console pas d'avoir perdu ce
 * à quoi il tenait le plus. Ce qui n'est que proposé pèse moins que ce qui est voté.
 */
export function dispositions(P, D, projet = P.projet) {
  const res = {};
  for (const e of D.etats) {
    const m = presentsDe(D).filter((d) => d.etat === e.id);
    if (!m.length) continue;
    let s = 0, w = 0, pire = 0;
    for (const q of D.questions) {
      const ideal = m.reduce((a, d) => a + P.ideal[d.id][q.id], 0) / m.length, ferme = m.reduce((a, d) => a + d.ferme[q.id], 0) / m.length;
      const x = projet[q.id], ref = x.courante ?? x.proposee;
      const grief = ferme * (ref ? dist(ideal, D.regle.pos(q.id, ref)) * (x.statut === 'vote' ? 1 : 0.6) : 0.2);
      s += grief; w += ferme; pire = Math.max(pire, grief);
    }
    res[e.id] = Math.max(0, Math.round(100 - 100 * (0.4 * s / w + 0.6 * pire)));
  }
  return res;
}

export function lirePartie() { try { return JSON.parse(fs.readFileSync(FICHIER(), 'utf8')); } catch { return null; } }
export function ecrirePartie(P) {
  fs.mkdirSync(path.dirname(FICHIER()), { recursive: true });
  fs.writeFileSync(FICHIER() + '.tmp', JSON.stringify(P, null, 1) + '\n');
  fs.renameSync(FICHIER() + '.tmp', FICHIER());
}

/** Ce que le joueur voit. Jamais `ideal`. */
export function vueJoueur(P, D, extra = {}) {
  const sem = D.semaines.find((s) => s.n === P.semaine) || D.semaines[D.semaines.length - 1];
  return {
    semaine: P.semaine, semaines: D.semaines.length, dates: sem.dates, phase: P.phase,
    questions: D.questions, objectifs: D.objectifs, limites: LIMITES, seuil_signer: SEUIL_SIGNER,
    projet: P.projet, ouvertes: ouvertes(P, D),
    etats: D.etats.map((e) => ({ ...e, disposition: P.dispositions[e.id] ?? null, absent: !(e.id in P.dispositions) })),
    delegues: D.delegues.map((d) => ({
      id: d.id, nom: d.nom, etat: d.etat, prestige: d.prestige, tenor: d.tenor, joueur: d.joueur, absent: d.absent, portrait: d.portrait,
      suit: d.etat === 'va' ? d.suit : null, estime: P.estime[d.id] || null, confiance: P.confiance[d.id] ?? null,
    })),
    feuille: P.feuille,
    engagements: P.engagements,
    entretiens: P.entretiens[P.semaine] || {},
    comite: P.comites.find((c) => c.rapport_semaine === P.semaine && !c.rendu) ? { ...P.comites.find((c) => c.rapport_semaine === P.semaine && !c.rendu), paquet: undefined } : null,
    films: P.films, bilan: P.bilan,
    ...extra,
  };
}
