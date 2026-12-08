// LA LECTURE DES ORDRES — l'arbitre lit les ordres écrits en phrases AU MOMENT OÙ ILS SONT DONNÉS, pas quand le temps s'arrête.
//
// Un ordre dont le verbe est une phrase (« verbe libre ») arrête aujourd'hui l'horloge à la minute zéro : il faut le
// comprendre avant de pouvoir l'exécuter. Ici, on pose ces questions en une fois, juste après les feuilles : un ticket
// « interpretation » par ordre (outils/horloge-tickets.mjs), l'arbitre répond { verbe, cible, secteur, quand }, la
// réponse est contrôlée, et l'ordre devient un ordre que le moteur et l'horloge exécutent seuls. Sans réponse, la
// règle par défaut du ticket s'applique : le temps ne dépend jamais d'une réponse.
//
//   node outils/lecture-ordres.mjs --preparer [--tour N]     écrit les tickets dans mj/lecture/tour-NN/ et LISEZ-MOI.md
//   node outils/lecture-ordres.mjs --appliquer [--tour N]    contrôle les réponses, écrit mj/lecture/tour-NN/lecture.json
//        [--defaut]                                          les tickets sans réponse prennent la règle par défaut (sinon ils restent à lire)
//   WARGAME_RACINE : le dossier de la partie (par défaut celui de ce projet).
//
//   preparer(racine, tour, { verite })  → { dossier, tickets: n }
//   appliquer(racine, tour, { defaut }) → { lus, par_defaut, refuses: [...], restent }
//   lecturesDe(racine, tour)            → les lectures du tour ({ "<siège>#<rang>": intention }) ou null
//   lire(o, siege, rang, lectures)      → l'ordre tel que l'arbitre l'a lu (inchangé s'il n'a pas de lecture)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ticketInterpretation, controler, lireTickets } from './horloge-tickets.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
export const dossierDe = (racine, tour) => path.join(racine, 'mj', 'lecture', `tour-${deux(tour)}`);
const cle = (siege, rang) => `${siege}#${rang}`;
const estLibre = (o) => !!o && !o.reorganisation && !o.message?.mission && (!!o.verbe?.libre || !o.verbe?.id || typeof o.verbe === 'string');
const libelleDe = (o) => (typeof o.verbe === 'string' ? o.verbe : o.verbe?.libelle || o.verbe?.id || '');
const premier = (o) => o.unite?.id || (o.bataille?.membres || [])[0]?.id || null;

/** Les feuilles du tour : [{ siege, rang, o }] — le rang est celui de l'ordre sur sa feuille (1, 2, 3…). */
export function ordresDuTour(racine, tour) {
  const d = path.join(racine, 'ordres'), NN = deux(tour), res = [];
  if (!fs.existsSync(d)) return res;
  for (const f of fs.readdirSync(d).sort()) {
    if (!f.startsWith(`tour-${NN}-`) || !f.endsWith('.json')) continue;
    (lireJson(path.join(d, f))?.ordres || []).forEach((o, i) => res.push({ siege: f.slice(8, -5), rang: i + 1, o }));
  }
  return res;
}

export function preparer(racine, tour, { verite = null } = {}) {
  const carte = lireJson(path.join(ICI, 'donnees', 'secteurs.json')), types = lireJson(path.join(ICI, 'donnees', 'types-pions.json'));
  verite ||= lireJson(path.join(racine, 'etat', 'verite.json'));
  if (!verite || !carte || !types) throw new Error('vérité, carte ou types illisibles');
  const dossier = dossierDe(racine, tour), index = [];
  fs.mkdirSync(dossier, { recursive: true });
  for (const { siege, rang, o } of ordresDuTour(racine, tour)) {
    if (!estLibre(o)) continue;
    const id = premier(o), p = id && verite.pions.find((x) => x.id === id);
    if (!p || !p.secteur) continue;                                    // ni troupe ni lieu : l'arbitre le verra à la résolution
    const tid = `t${deux(tour)}-lecture-${siege}-${rang}`, f = path.join(dossier, `${tid}.json`);
    if (fs.existsSync(f)) { index.push(tid); continue; }
    try {
      const t = ticketInterpretation({ id: tid, minute: 0, verite, carte, types, ordre: { ...o, unite: { id }, verbe: { libelle: libelleDe(o) } } });
      fs.writeFileSync(f, JSON.stringify({ ...t, feuille: { siege, rang, bataille: o.bataille?.id || null } }, null, 2) + '\n');
      index.push(tid);
    } catch { /* un ordre que le ticket ne sait pas poser reste à l'arbitre, comme avant */ }
  }
  fs.writeFileSync(path.join(dossier, 'LISEZ-MOI.md'), [
    `# Lecture des ordres du tour ${deux(tour)}`, '',
    `${index.length} ordre(s) écrit(s) en phrases. Pour chacun, un fichier \`<id>.json\` dans ce dossier pose la question et donne le dossier.`,
    "Réponds en écrivant, à côté, `<id>.reponse.json` : `{ \"ticket\": \"<id>\", \"par\": \"arbitre\", \"intention\": { \"verbe\": …, \"cible\": … ou null, \"secteur\": …, \"quand\": \"maintenant\" | \"attendre\" }, \"raison\": \"une ligne\" }`.",
    'Le verbe est pris dans `reponses.verbes` du ticket, le quartier et la cible dans son `perimetre`. Une réponse hors de ces bornes est refusée, et la règle par défaut du ticket (`defaut`) s\'applique.', '',
    ...index.map((i) => `- ${i}`), '',
  ].join('\n'));
  return { dossier, tickets: index.length };
}

export function appliquer(racine, tour, { defaut = false, verite = null } = {}) {
  const dossier = dossierDe(racine, tour), lectures = {}, refuses = [];
  let lus = 0, parDefaut = 0, restent = 0;
  verite ||= lireJson(path.join(racine, 'etat', 'verite.json')) || { pions: [] };
  for (const t of lireTickets(dossier)) {
    if (t.type !== 'interpretation' || !t.feuille) continue;
    const rep = lireJson(path.join(dossier, `${t.id}.reponse.json`));
    let intention = null;
    if (rep) { const c = controler(verite, t, rep); if (c.refus.length) refuses.push(`${t.id} : ${c.refus.join(' ; ')}`); else { intention = rep.intention; lus++; } }
    if (!intention && (defaut || rep)) { intention = t.defaut.intention; parDefaut++; }
    if (!intention) { restent++; continue; }
    lectures[cle(t.feuille.siege, t.feuille.rang)] = { ...intention, ticket: t.id, par: rep && intention === rep.intention ? 'arbitre' : 'défaut' };
  }
  fs.mkdirSync(dossier, { recursive: true });
  fs.writeFileSync(path.join(dossier, 'lecture.json'), JSON.stringify({ tour, ecrit_le: new Date().toISOString(), lectures }, null, 2) + '\n');
  return { lus, par_defaut: parDefaut, refuses, restent };
}

/** Les lectures par défaut, calculées en mémoire, sans rien écrire : ce que donne le tour si l'arbitre ne répond à rien. */
export function lecturesParDefaut(ordres, { verite, carte, types, tour }) {
  const lectures = {};
  for (const { siege, rang, o } of ordres) {
    if (!estLibre(o)) continue;
    const id = premier(o), p = id && verite.pions.find((x) => x.id === id);
    if (!p || !p.secteur) continue;
    try { lectures[cle(siege, rang)] = { ...ticketInterpretation({ id: `t${deux(tour)}-lecture-${siege}-${rang}`, minute: 0, verite, carte, types, ordre: { ...o, unite: { id }, verbe: { libelle: libelleDe(o) } } }).defaut.intention, par: 'défaut' }; } catch { /* reste à l'arbitre */ }
  }
  return lectures;
}

export const lecturesDe = (racine, tour) => lireJson(path.join(dossierDe(racine, tour), 'lecture.json'))?.lectures || null;

/** L'ordre tel que l'arbitre l'a lu. La phrase d'origine reste dans `verbe.libelle` et `verbe.phrase`. */
export function lire(o, siege, rang, lectures) {
  const i = lectures?.[cle(siege, rang)];
  if (!i || !estLibre(o)) return o;
  const phrase = libelleDe(o);
  return {
    ...o,
    verbe: { id: i.verbe, libelle: phrase, phrase, lu_par: i.par },
    lieu: { ...(o.lieu || {}), secteur: { ...(o.lieu?.secteur?.id === i.secteur ? o.lieu.secteur : {}), id: i.secteur } },
    cible: i.cible ? (o.cible?.id && String(o.cible.id).replace(/^obs-/, '') === i.cible ? o.cible : { genre: 'force', id: i.cible }) : null,
    ...(i.quand === 'maintenant' ? { quand: 'immédiatement' } : {}),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), arg = (n) => { const i = a.indexOf('--' + n); return i < 0 ? null : a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : true; };
  const racine = process.env.WARGAME_RACINE || ICI;
  const tour = Number(arg('tour')) || lireJson(path.join(racine, 'partie.json'))?.echelles?.ville?.tour;
  if (arg('preparer')) { const r = preparer(racine, tour); console.log(`Lecture du tour ${deux(tour)} : ${r.tickets} ordre(s) en phrases à lire, dans ${path.relative(racine, r.dossier).replaceAll('\\', '/')}/ (voir LISEZ-MOI.md).`); }
  else if (arg('appliquer')) { const r = appliquer(racine, tour, { defaut: !!arg('defaut') }); console.log(`Lecture du tour ${deux(tour)} : ${r.lus} lu(s) par l'arbitre, ${r.par_defaut} par la règle par défaut, ${r.restent} sans réponse${r.refuses.length ? ` ; ${r.refuses.length} réponse(s) refusée(s) :\n  ${r.refuses.join('\n  ')}` : ''}.`); }
  else console.log('usage : node outils/lecture-ordres.mjs --preparer | --appliquer [--defaut] [--tour N]');
}
