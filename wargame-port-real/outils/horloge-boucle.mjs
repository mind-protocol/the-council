// LA BOUCLE PAR ÉVÉNEMENTS — troisième pièce, HORS PARTIE : rien ici n'est branché sur le serveur.
//
// Un tour n'est plus résolu d'un bloc. Le temps avance jusqu'à la première chose que l'horloge ne sait pas régler seule,
// s'arrête, pose la question, et repart de cette minute :
//   1. outils/horloge.mjs (avancer) déroule le reste du tour depuis l'état présent ;
//   2. outils/horloge-resout.mjs (regler) écrit tout ce qui précède le premier arrêt : marches, tirs, combats, portes, dragons ;
//   3. à l'arrêt, `repondre(verite, ticket, minute)` est appelé — c'est la place de l'arbitre (ou du joueur) : il écrit sa
//      réponse dans la vérité. Sans réponse, rien n'est changé et la question n'est pas reposée dans ce tour ;
//   4. on recommence depuis la minute de l'arrêt, jusqu'à la fin du tour.
// Les questions ASYNCHRONES (une personne, un « est-ce le moment ? », un ordre en phrases) n'arrêtent pas le temps : elles
// sont listées, et seules leurs troupes attendent.
//
//   tourParEvenements({ verite, carte, types, ordres, horizon, moment, tour }, { repondre, max })
//     → { fini, etapes, arrets: [{ minute, raison, type, par }], asynchrones: [...], journal, deplaces }
//   node outils/horloge-boucle.mjs --comparer <dossier> [--de 2] [--a 19]     des comptes seulement
//
// Limites connues : une troupe arrêtée au milieu d'un quartier repart du centre du quartier où elle est (elle perd le
// chemin fait depuis sa dernière entrée) ; une question sans réponse laisse sa troupe sur place jusqu'à la fin du tour.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer, rejouerArchive } from './horloge.mjs';
import { regler, cleTicket } from './horloge-resout.mjs';
import { tenir } from './horloge-suit.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

function momentA(moment, minutes) {
  if (!moment) return null;
  let heure = moment.heure + minutes / 60, jour = moment.jour;
  while (heure >= 24) { heure -= 24; if (Number.isFinite(jour)) jour += 1; }
  return { ...moment, jour, heure };
}

export function tourParEvenements({ verite, carte, types, ordres = [], horizon = 60, moment = null, tour = 0, defautLibres = false, volsTraces = [] }, { repondre = null, max = 60, suivi = true, catalogue = null, reprise = null, unArret = false } = {}) {
  // reprise { minute, etat } : le tour reprend à cette minute, avec la mémoire rendue par l'appel d'avant ; unArret : on rend la main au premier arrêt du temps
  const etat = reprise?.etat || { vus: new Set() }, arrets = [], asynchrones = [], journal = [], deplaces = [], questions = [], faces = [];
  const S = { poses: 0, postures: 0, en_marche: 0, rangees: 0, postees: 0, suites: 0, attentes: [] };
  const idsDe = (o) => [o?.unite?.id, ...((o?.bataille?.membres) || []).map((m) => m.id)].filter(Boolean);
  ordres = [...ordres];
  let m0 = reprise?.minute || 0, etapes = 0;
  while (m0 < horizon && etapes < max) {
    etapes++;
    const reste = horizon - m0;
    const duMorceau = ordres.map((x) => ({ ...x, depart: Math.max(0, (x.depart || 0) - m0) }));
    const r = avancer({ verite, carte, types, ordres: duMorceau, horizon: reste, moment: momentA(moment, m0), tour, defautLibres, volsTraces, dejaVu: (t) => !!etat.vus?.has(cleTicket(t)) });
    const x = regler(verite, r, { carte, types, horizon: reste, tour, etat, base: m0, moment });
    if (suivi) {      // points, postures, formations, marches gardées, suites (outils/horloge-suit.mjs)
      const b = tenir(verite, r, { ordres: duMorceau, carte, types, jusqu: x.jusqu, base: m0, tour, catalogue, etat });
      S.poses += b.poses; S.postures += b.postures; S.en_marche = b.en_marche; S.rangees += b.rangees; S.postees += b.postees || 0; S.attentes.push(...b.attentes);
      for (const s of b.suites) {      // le second maillon remplace le premier, à la minute de l'arrivée
        const i = ordres.findIndex((y) => !y.ancien && idsDe(y.o).length === 1 && idsDe(y.o)[0] === s.pion);
        if (i >= 0) ordres.splice(i, 1);
        ordres.push(s.ordre); S.suites++;
      }
    }
    for (const j of x.journal) journal.push({ ...j, minute: m0 + j.minute, ...(Number.isFinite(j.fin_minute) ? { fin_minute: m0 + j.fin_minute } : {}) });
    // les face-à-face : deux ennemis au contact, sans ordre d'attaquer. Rien à résoudre, mais ce n'est pas le calme
    // (outils/accalmie.mjs s'en sert pour borner un tour long). Dits une fois par troupe et par quartier.
    for (const f of r.faces || []) if (f.minute <= x.jusqu && !(etat.faces ||= new Set()).has(f.pion + '|' + f.secteur)) { etat.faces.add(f.pion + '|' + f.secteur); faces.push({ ...f, minute: m0 + Math.max(0, f.minute) }); }
    for (const d of x.deplaces) deplaces.push({ ...d, minute: m0 + d.minute });
    // les questions qui n'arrêtent pas le temps : dites une fois
    for (const t of r.tickets || []) if (t.par === 'arbitre' && t.asynchrone && t.minute <= x.jusqu && !etat.vus.has(cleTicket(t))) {
      etat.vus.add(cleTicket(t)); asynchrones.push({ minute: m0 + Math.max(0, t.minute), type: t.type });
      questions.push({ minute: m0 + Math.max(0, t.minute), asynchrone: true, type: t.type, motifs: t.motifs, pions: t.pions, secteurs: t.secteurs });
      if (repondre) repondre(verite, t, m0 + Math.max(0, t.minute), { asynchrone: true });
    }
    if (x.raison === 'fin') { m0 = horizon; break; }
    const t = x.ticket;
    etat.vus.add(cleTicket(t));
    arrets.push({ minute: m0 + x.jusqu, raison: x.raison, type: t.type, par: t.par });
    questions.push({ minute: m0 + x.jusqu, asynchrone: false, raison: x.raison, type: t.type, motifs: t.motifs, pions: t.pions, secteurs: t.secteurs });
    if (repondre) repondre(verite, t, m0 + x.jusqu, { asynchrone: false });
    m0 += x.jusqu;
    if (unArret) break;
  }
  return { fini: m0 >= horizon, etapes, arrets, asynchrones, journal, deplaces, questions, faces, suivi: S, verite, minute: Math.min(m0, horizon), etat, ordres };
}

/** Chaque tour archivé joué par la boucle, sans réponse aux questions, comparé à l'état réel d'après. */
export function comparer(dossier, { de = 2, a = 19 } = {}) {
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const inst = (n) => [String(n), String(n).padStart(2, '0')].map((x) => path.join(A, 'instantanes', 'ville', `apres-tour-${x}`)).find((d) => fs.existsSync(d));
  const lignes = [];
  for (const T of rejouerArchive(dossier, { de, a, lecture: 'defaut', moteur: (args) => tourParEvenements(args) })) {
    const depart = lireJson(path.join(inst(T.tour - 1) || '', 'etat', 'verite.json')), apres = lireJson(path.join(inst(T.tour) || '', 'etat', 'verite.json'));
    if (!depart || !apres || !T.r?.verite) continue;
    const D = new Map(depart.pions.map((p) => [p.id, p.secteur])), V = new Map(apres.pions.map((p) => [p.id, p.secteur]));
    const l = { tour: T.tour, heures: T.heures, fini: T.r.fini, etapes: T.r.etapes, arrets: T.r.arrets.length, asynchrones: T.r.asynchrones.length, regles: T.r.journal.length, ok: 0, manque: 0, trop: 0, ailleurs: 0 };
    for (const p of T.r.verite.pions) {
      const d = D.get(p.id), v = V.get(p.id), h = p.secteur;
      if (!d || !v || !h) continue;
      if (h === v) { if (v !== d) l.ok++; } else if (h === d) l.manque++; else if (v === d) l.trop++; else l.ailleurs++;
    }
    lignes.push(l);
  }
  return lignes;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  if (!arg('comparer')) { console.log('usage : node outils/horloge-boucle.mjs --comparer <dossier> [--de 2] [--a 19]'); process.exit(0); }
  const lignes = comparer(arg('comparer'), { de: Number(arg('de', 2)), a: Number(arg('a', 19)) });
  const c = (v, n) => String(v).padStart(n);
  console.log('tour | h  | étapes | arrêts | questions sans arrêt | réglé seul | déplacements : retrouvés / manqués / ailleurs / inventés');
  for (const l of lignes) console.log(`${c(l.tour, 4)} | ${c(l.heures, 2)} | ${c(l.etapes, 6)} | ${c(l.arrets, 6)} | ${c(l.asynchrones, 20)} | ${c(l.regles, 10)} | ${c(l.ok, 4)} / ${c(l.manque, 3)} / ${c(l.ailleurs, 3)} / ${c(l.trop, 3)}${l.fini ? '' : '   (tour NON fini)'}`);
  const s = (k) => lignes.reduce((t, l) => t + l[k], 0);
  console.log(`\nSur ${lignes.length} tours : ${s('arrets')} arrêts du temps, ${s('asynchrones')} questions sans arrêt, ${s('regles')} rencontres réglées seules ; ${lignes.filter((l) => !l.arrets).length} tours sans aucun arrêt, ${lignes.filter((l) => !l.fini).length} non finis.`);
  console.log(`Déplacements réels : ${s('ok')} retrouvés, ${s('manque')} manqués, ${s('ailleurs')} arrivés ailleurs ; inventés : ${s('trop')}.`);
}
