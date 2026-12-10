// UNE SEMAINE DE CONVENTION : ce que déposent les blocs, les discours, les votes, et ce qui en résulte.
//
//   pointer(P, D, motion)        le pointage du joueur : le vote tel qu'il le prévoit avec ce qu'il croit savoir
//   candidatsBloc(P, D, bloc)    ce qu'un bloc tenu par l'IA peut raisonnablement déposer cette semaine
//   cloreSemaine(P, D, { ia })   joue la semaine et écrit le film (P est modifié sur place)
//
// Les votes sont calculés par outils/vote.mjs. L'IA, quand elle est là, ne fait que choisir parmi les motions
// possibles d'un bloc et raconter la semaine ; sans elle, les blocs prennent leurs deux meilleures motions et le
// récit est un gabarit.
import { alea } from './alea.mjs';
import { cleMotion } from './vote.mjs';
import { presentsDe, ouvertes, dispositions, feuilleVierge, SEUIL_SIGNER, LIMITES } from './partie.mjs';

export const NOM_BLOC = { grands: 'les grands États', petits: 'les petits États', sud: 'le Sud', virginie: 'la Virginie' };
const ORDRE_BLOCS = ['grands', 'virginie', 'sud', 'petits'];
const TRIO = ['basse', 'senat', 'esclaves'];      // les questions de représentation, qu'un comité traite ensemble

export function titreMotion(D, m) {
  const un = (e) => { const q = D.regle.Q.get(e.question); return `${q.court} : ${q.options.find((o) => o.id === e.option).texte.toLowerCase()}`; };
  if (m.type === 'renvoi') return `Renvoyer à un comité : ${D.regle.Q.get(m.question).court.toLowerCase()}`;
  if (m.comite) return 'Rapport du comité — ' + m.elements.map(un).join(' ; ');
  return (m.elements.length > 1 ? 'Paquet — ' : '') + m.elements.map(un).join(' ; ');
}

/** Ce qui pousse un délégué hors de son goût : la parole qu'il a donnée au joueur, l'autorité d'un comité. */
function pressionDe(P, motion) {
  return (d, g, fmax) => {
    let p = motion.comite ? 0.12 : 0;
    if (motion.type === 'adopter') for (const en of P.engagements) {
      if (en.delegue !== d.id || en.il_etat !== 'en cours') continue;
      const el = motion.elements.find((e) => e.question === en.il.question);
      if (!el) continue;
      const voulu = el.option === en.il.option ? 1 : -1;
      if (Math.sign(g) !== voulu) p += voulu * Math.min(5, (Math.abs(g) + en.marge) / (1 - fmax + 0.001));
    }
    return p;
  };
}

/** Le vote de Madison, tel que la feuille le dicte. */
function consigneDe(P, motion) {
  const f = P.feuille;
  if (motion.comite) return !!f.rapport;
  if (motion.type === 'renvoi') return f.motions.some((m) => cleMotion(m) === cleMotion(motion));
  return motion.elements.every((e) => f.ligne[e.question] === e.option);
}

const questionsDe = (m) => (m.type === 'renvoi' ? [m.question] : m.elements.map((e) => e.question));

export function pointer(P, D, motion) {
  const presents = presentsDe(D);
  const ideal = {}, ferme = {};
  for (const d of presents) {
    ideal[d.id] = Object.fromEntries(D.questions.map((q) => [q.id, P.estime[d.id][q.id].v]));
    ferme[d.id] = d.etat === 'va' ? d.ferme : Object.fromEntries(D.questions.map((q) => [q.id, 0.5]));
  }
  const r = D.regle.voter(motion, { presents, ideal, ferme, projet: P.projet, pression: pressionDe(P, motion), consigne: consigneDe(P, motion) });
  const qs = questionsDe(motion), delegues = {};
  for (const d of presents) {
    const s = Math.max(...qs.map((q) => P.estime[d.id][q].s)), t = r.total[d.id];
    delegues[d.id] = { vote: t > 0 ? 'pour' : 'contre', sur: s <= 0.1 ? 'sur' : s < 0.4 && Math.abs(t) > 0.1 ? 'suppose' : 'incertain' };
  }
  return { pour: r.pour, contre: r.contre, partages: r.partages, adopte: r.adopte, delegues, parEtat: Object.fromEntries(Object.entries(r.parEtat).map(([e, x]) => [e, x.resultat])) };
}

// ------------------------------------------------------------------ les blocs
export function candidatsBloc(P, D, bloc) {
  const membres = presentsDe(D).filter((d) => d.bloc === bloc), sem = P.semaine, motions = [];
  for (const q of ouvertes(P, D)) {
    const e = P.projet[q];
    if (e.statut === 'comite') continue;
    let s = 0, w = 0;
    for (const d of membres) { s += d.ferme[q] * P.ideal[d.id][q]; w += d.ferme[q]; }
    const pref = D.regle.preferee(q, s / w), poids = w / membres.length;
    if (e.statut === 'vote' && e.courante === pref) continue;
    const rejetRecent = e.rejets.some((r) => r.option === pref && r.semaine >= sem - 1);
    if (e.statut === 'vote' || rejetRecent) {
      if (poids < 0.6) continue;
      // battu : on demande d'abord à rouvrir ; battu deux fois, on réclame un comité
      if (rejetRecent) motions.push({ type: 'renvoi', question: q, score: poids + 0.2 });
      else motions.push({ type: 'adopter', elements: [{ question: q, option: pref }], score: poids });
    } else motions.push({ type: 'adopter', elements: [{ question: q, option: pref }], score: poids + (e.proposee === pref ? 0.1 : 0) });
  }
  motions.sort((a, b) => b.score - a.score);
  motions.forEach((m, i) => { m.id = `${bloc}-${i + 1}`; m.titre = titreMotion(D, m); });
  const orateur = [...membres].filter((d) => d.tenor).sort((a, b) => b.prestige - a.prestige)[0] || membres[0];
  const cible = motions[0];
  const discours = cible && orateur ? { orateur: orateur.id, question: questionsDe(cible)[0], option: cible.type === 'adopter' ? cible.elements[0].option : D.regle.preferee(cible.question, membres.reduce((a, d) => a + P.ideal[d.id][cible.question], 0) / membres.length) } : null;
  return { bloc, motions, discours, tenors: membres.filter((d) => d.tenor).map((d) => d.nom) };
}

// ------------------------------------------------------------------ la semaine
function formerComite(P, D, q, h) {
  const sem = P.semaine, presents = presentsDe(D);
  const qs = TRIO.includes(q) ? TRIO.filter((x) => D.regle.Q.get(x).ouvre <= sem + 1) : [q];
  // un membre par État : le plus accommodant de ceux qui pensent comme la majorité de leur délégation
  const membres = D.etats.map((e) => {
    const m = presents.filter((d) => d.etat === e.id);
    if (!m.length) return null;
    const camp = D.regle.preferee(q, m.reduce((a, d) => a + P.ideal[d.id][q], 0) / m.length);
    const du = m.filter((d) => !d.joueur && D.regle.preferee(q, P.ideal[d.id][q]) === camp);
    return (du.length ? du : m.filter((d) => !d.joueur)).map((d) => [d.ferme[q] + h() * 0.2, d.id]).sort((a, b) => a[0] - b[0])[0]?.[1];
  }).filter(Boolean);
  // le comité cherche l'accord qui garde le plus d'États dans la salle ; à égalité, celui qui fâche le moins
  let paquet = null, meilleur = -1;
  const essayer = (k, choisi) => {
    if (k === qs.length) {
      const projet = { ...P.projet };
      for (const el of choisi) projet[el.question] = { ...projet[el.question], courante: el.option, statut: 'vote' };
      const disp = Object.values(dispositions(P, D, projet));
      const note = disp.filter((n) => n >= SEUIL_SIGNER).length * 1000 + disp.reduce((a, n) => a + n, 0);
      if (note > meilleur) { meilleur = note; paquet = choisi.map((el) => ({ ...el })); }
      return;
    }
    for (const o of D.regle.Q.get(qs[k]).options) essayer(k + 1, [...choisi, { question: qs[k], option: o.id }]);
  };
  essayer(0, []);
  for (const x of qs) { P.projet[x].statut_avant = P.projet[x].statut; P.projet[x].statut = 'comite'; }
  const c = { question: q, questions: qs, membres, paquet, rapport_semaine: sem + 1, rendu: false };
  P.comites.push(c);
  return c;
}

function apprendre(P, D, motion, r) {
  for (const d of presentsDe(D)) {
    if (d.etat === 'va') continue;
    const pour = r.total[d.id] > 0;
    for (const q of questionsDe(motion)) {
      const est = P.estime[d.id][q];
      if (motion.type !== 'adopter' || motion.elements.length > 1) { est.s = Math.max(0.08, est.s * 0.92); continue; }
      const el = motion.elements[0];
      const cible = pour ? D.regle.pos(q, el.option) : D.regle.repli(q, est.v, el.option, P.projet[q]);
      const prevu = D.regle.goutElement(el, est.v, P.projet[q]) > 0;
      est.v = Math.round((est.v + (prevu === pour ? 0.15 : 0.5) * (cible - est.v)) * 100) / 100;
      est.s = Math.max(0.08, Math.round(est.s * 0.75 * 100) / 100);
    }
  }
}

export async function cloreSemaine(P, D, { ia = null, journal = () => {} } = {}) {
  const sem = P.semaine, h = alea(`semaine:${P.graine}:${sem}`), presents = presentsDe(D), parId = D.parId;
  const film = { semaine: sem, discours: [], votes: [], declarations: [], notes: [], recit: '' };
  const ouv = new Set(ouvertes(P, D));

  // ---- 1. ce que chacun dépose
  const depots = { grands: [], virginie: [], sud: [], petits: [] }, paroles = [];
  const blocsIA = ['grands', 'sud', 'petits'].map((b) => candidatsBloc(P, D, b));
  const choix = await Promise.all(blocsIA.map(async (c) => {
    let motions = c.motions.slice(0, 2), parle = true, declaration = '';
    if (ia && c.motions.length) {
      try {
        const r = await ia.bloc(P, D, c);
        const pris = (r.motions || []).map((id) => c.motions.find((m) => m.id === id)).filter(Boolean).slice(0, 2);
        if (pris.length) motions = pris;
        parle = r.discours !== false; declaration = String(r.declaration || '').slice(0, 400);
      } catch (e) { journal(`bloc ${c.bloc} : l'IA n'a pas répondu (${e.message}), choix par défaut`); }
    }
    return { c, motions, parle, declaration };
  }));
  for (const { c, motions, parle, declaration } of choix) {
    depots[c.bloc] = motions.map(({ score, id, titre, ...m }) => m);
    if (parle && c.discours) paroles.push({ ...c.discours, bloc: c.bloc });
    if (declaration) film.declarations.push({ bloc: c.bloc, orateur: c.discours?.orateur || null, texte: declaration });
  }
  const f = P.feuille;
  depots.virginie = (f.motions || []).slice(0, LIMITES.motions).filter((m) => questionsDe(m).every((q) => ouv.has(q)));
  for (const d of (f.discours || []).slice(0, LIMITES.discours)) {
    const o = parId.get(d.orateur);
    if (o && o.etat === 'va' && !o.absent && o.id !== 'washington' && ouv.has(d.question)) paroles.push({ ...d, bloc: 'virginie' });
  }

  const motions = [];
  const comite = P.comites.find((c) => c.rapport_semaine === sem && !c.rendu);
  if (comite) { motions.push({ type: 'adopter', elements: comite.paquet, comite: true, auteurs: ['le comité'] }); comite.rendu = true; }
  if (sem === 3) {
    motions.push({ type: 'adopter', elements: [{ question: 'chambres', option: 'une' }, { question: 'basse', option: 'egale' }, { question: 'executif', option: 'college' }], auteurs: ['William Paterson'], evenement: 'Le plan du New Jersey' });
    film.notes.push("William Paterson dépose le plan du New Jersey : une seule chambre où chaque État a une voix, un exécutif à plusieurs têtes. La salle doit dire lequel des deux plans elle continue d'amender.");
  }
  const ordreQ = (m) => Math.min(...questionsDe(m).map((q) => D.questions.findIndex((x) => x.id === q)));
  const libres = [];
  for (const b of ORDRE_BLOCS) for (const m of depots[b]) {
    const deja = libres.find((x) => cleMotion(x) === cleMotion(m));
    if (deja) { if (!deja.auteurs.includes(NOM_BLOC[b])) deja.auteurs.push(NOM_BLOC[b]); } else libres.push({ ...m, auteurs: [NOM_BLOC[b]] });
  }
  // question par question ; sur une même question on vote d'abord le fond, et le renvoi en comité ensuite
  libres.sort((a, b) => ordreQ(a) - ordreQ(b) || (a.type === 'renvoi') - (b.type === 'renvoi'));
  motions.push(...libres);

  // ---- 2. les discours : ils déplacent un peu ceux qui écoutent
  for (const d of paroles) {
    const o = parId.get(d.orateur), pos = D.regle.pos(d.question, d.option);
    let ebranles = 0;
    for (const x of presents) {
      if (x.id === o.id || x.joueur) continue;
      const avant = P.ideal[x.id][d.question];
      if (Math.abs(avant - pos) > 0.75) continue;
      const apres = avant + Math.sign(pos - avant) * Math.min(Math.abs(pos - avant), 0.12 * o.prestige * (1 - x.ferme[d.question]));
      if (D.regle.preferee(d.question, avant) !== D.regle.preferee(d.question, apres)) ebranles++;
      P.ideal[x.id][d.question] = Math.round(apres * 1000) / 1000;
    }
    film.discours.push({ orateur: o.id, bloc: d.bloc, question: d.question, option: d.option, ebranles });
  }

  // ---- 3. les votes, l'un après l'autre
  for (const m of motions) {
    const titre = m.evenement ? `${m.evenement} — ${titreMotion(D, m)}` : titreMotion(D, m), qs = questionsDe(m);
    if (!m.comite && qs.some((q) => P.projet[q].statut === 'comite')) { film.notes.push(`« ${titre} » n'est pas mis aux voix : la question est devant un comité.`); continue; }
    if (m.type === 'adopter' && m.elements.every((e) => P.projet[e.question].statut === 'vote' && P.projet[e.question].courante === e.option)) continue;
    const prevu = pointer(P, D, m);
    const r = D.regle.voter(m, { presents, ideal: P.ideal, ferme: Object.fromEntries(presents.map((d) => [d.id, d.ferme])), projet: P.projet, pression: pressionDe(P, m), consigne: consigneDe(P, m), h });
    const v = {
      titre, type: m.type, auteurs: m.auteurs, comite: !!m.comite, elements: m.elements || null, question: m.question || null,
      parEtat: r.parEtat, pour: r.pour, contre: r.contre, partages: r.partages, adopte: r.adopte,
      pointage: { pour: prevu.pour, contre: prevu.contre, partages: prevu.partages, adopte: prevu.adopte, parEtat: prevu.parEtat },
      surprises: Object.keys(r.parEtat).filter((e) => prevu.parEtat[e] !== r.parEtat[e].resultat),
      paroles: [], vos_paroles: [],
    };
    // les paroles données
    if (m.type === 'adopter') for (const en of P.engagements) {
      const d = parId.get(en.delegue);
      const el = m.elements.find((e) => e.question === en.il.question);
      if (el && en.il_etat === 'en cours') {
        const voulu = el.option === en.il.option, tenu = (r.total[d.id] > 0) === voulu, det = r.detail[d.id];
        en.il_etat = tenu ? 'tenu' : 'trahi';
        const raison = tenu ? '' : det.fmax >= 0.9 ? "il ne pouvait pas : c'est une ligne qu'il ne franchit pas"
          : (det.tenor || 0) * (voulu ? 1 : -1) < -0.05 ? `${parId.get(d.suit).nom} votait dans l'autre sens et il l'a suivi`
            : (det.bloc || 0) * (voulu ? 1 : -1) < 0 ? 'ses collègues de bloc l\'ont repris' : 'le cœur n\'y était pas';
        v.paroles.push({ delegue: d.id, tenu, raison });
      }
      const ev = en.vous && m.elements.find((e) => e.question === en.vous.question);
      if (ev && en.vous_etat === 'en cours') {
        const voulu = ev.option === en.vous.option ? 'pour' : 'contre', tenu = r.parEtat.va.resultat === voulu;
        en.vous_etat = tenu ? 'tenu' : 'rompu';
        if (tenu) P.confiance[d.id] = Math.min(1, P.confiance[d.id] + 0.1);
        else {
          for (const x of presents) if (x.etat === d.etat) P.confiance[x.id] = Math.max(0, P.confiance[x.id] - (x.id === d.id ? 0.5 : 0.2));
          if (en.il_etat === 'en cours') en.il_etat = 'delie';
        }
        v.vos_paroles.push({ delegue: d.id, tenu });
      }
    }
    apprendre(P, D, m, r);
    // l'effet sur le projet
    if (m.type === 'renvoi') {
      if (r.adopte) { const c = formerComite(P, D, m.question, h); v.comite_forme = { membres: c.membres, questions: c.questions }; }
    } else if (r.adopte) {
      for (const e of m.elements) Object.assign(P.projet[e.question], { courante: e.option, statut: 'vote', marge: r.pour - r.contre, votee_semaine: sem });
    } else {
      for (const e of m.elements) {
        const x = P.projet[e.question];
        x.rejets.push({ option: e.option, semaine: sem });
        if (x.statut === 'comite') x.statut = x.statut_avant === 'vote' ? 'vote' : 'bloque';
        else if (x.statut !== 'vote') x.statut = 'bloque';
      }
    }
    if (m.comite && r.adopte) for (const q of qs) delete P.projet[q].statut_avant;
    film.votes.push(v);
  }

  // ---- 4. la suite
  P.dispositions = dispositions(P, D);
  film.dispositions = { ...P.dispositions };
  film.projet = JSON.parse(JSON.stringify(P.projet));
  film.recit = gabaritRecit(D, film);
  if (ia) { try { film.recit = await ia.recit(P, D, film); } catch (e) { journal(`récit : l'IA n'a pas répondu (${e.message}), récit par défaut`); } }
  P.films.push(film);
  if (sem >= D.semaines.length) {
    for (const x of Object.values(P.projet)) if (x.statut === 'comite') x.statut = x.statut_avant === 'vote' ? 'vote' : 'bloque';
    P.phase = 'fini';
    P.bilan = bilan(P, D);
  } else {
    P.semaine = sem + 1;
    P.feuille = feuilleVierge(D, P.projet, P.feuille);
  }
  return film;
}

function gabaritRecit(D, film) {
  const nomEtat = (id) => D.etats.find((e) => e.id === id).nom, l = [];
  for (const n of film.notes) l.push(n);
  for (const d of film.discours) {
    const o = D.parId.get(d.orateur), q = D.regle.Q.get(d.question);
    l.push(`${o.nom} prend la parole sur ${q.court.toLowerCase()}${d.ebranles ? ` ; ${d.ebranles} délégué${d.ebranles > 1 ? 's' : ''} en sort${d.ebranles > 1 ? 'ent' : ''} ébranlé${d.ebranles > 1 ? 's' : ''}` : ''}.`);
  }
  for (const v of film.votes) {
    l.push(`« ${v.titre} » : ${v.adopte ? 'adopté' : 'rejeté'} par ${v.pour} États contre ${v.contre}${v.partages ? `, ${v.partages} partagé${v.partages > 1 ? 's' : ''}` : ''}.`
      + (v.surprises.length ? ` Vous n'attendiez pas ce vote de : ${v.surprises.map(nomEtat).join(', ')}.` : ''));
  }
  const bas = Object.entries(film.dispositions).filter(([, n]) => n < SEUIL_SIGNER).map(([e]) => nomEtat(e));
  if (bas.length) l.push(`${bas.join(', ')} ${bas.length > 1 ? 'parlent' : 'parle'} de quitter la salle.`);
  return l.join('\n');
}

export function bilan(P, D) {
  const signataires = Object.entries(P.dispositions).filter(([, n]) => n >= SEUIL_SIGNER).map(([e]) => e);
  const objectifs = D.objectifs.map((o) => ({ ...o, atteint: o.etats ? signataires.length >= o.etats : P.projet[o.question].statut === 'vote' && P.projet[o.question].courante === o.option }));
  const texte = D.questions.map((q) => {
    const e = P.projet[q.id], o = e.courante && q.options.find((x) => x.id === e.courante);
    return { question: q.id, nom: q.nom, statut: e.statut, texte: e.statut === 'vote' ? o.texte : e.statut === 'bloque' ? 'La salle n\'a pas tranché.' : e.proposee ? `Proposé, jamais voté : ${q.options.find((x) => x.id === e.proposee).texte.toLowerCase()}.` : 'Jamais débattu.' };
  });
  const paroles = { tenues: P.engagements.filter((e) => e.il_etat === 'tenu').length, trahies: P.engagements.filter((e) => e.il_etat === 'trahi').length, rompues: P.engagements.filter((e) => e.vous_etat === 'rompu').length };
  return { signataires, partants: Object.keys(P.dispositions).filter((e) => !signataires.includes(e)), objectifs, texte, paroles, atteints: objectifs.filter((o) => o.atteint).length };
}
