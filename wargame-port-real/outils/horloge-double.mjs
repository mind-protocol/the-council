// LE TOUR EN DOUBLE — la boucle par événements (outils/horloge-boucle.mjs) jouée à côté de la vraie résolution, pour la
// mesurer sur la partie vivante. ELLE N'ÉCRIT RIEN DANS LA PARTIE : elle lit la vérité et les feuilles, joue le tour sur
// une copie en mémoire, et ne laisse que ses notes sous mj/double/.
//
//   node outils/horloge-double.mjs --jouer [--tour N]      AVANT que l'arbitre résolve : joue le tour N sur une copie,
//                                                          écrit mj/double/tour-NN.json (l'état d'avant, celui de l'horloge)
//   node outils/horloge-double.mjs --comparer --tour N     APRÈS : compare à la vérité telle que l'arbitre l'a laissée,
//                                                          ajoute une ligne à mj/double/bilan.jsonl
//   node outils/horloge-double.mjs --bilan                 le tableau des tours comparés
//   WARGAME_RACINE : le dossier de la partie (par défaut celui de ce projet).
// Les sorties ne disent que des comptes : rien d'une troupe, d'un lieu ni d'un camp.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preparerTour } from './chronologie.mjs';
import { dragonsEnVol } from './cavaliers.mjs';
import { tourParEvenements } from './horloge-boucle.mjs';
import { dossier } from './horloge-suit.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
const photo = (v) => ({ pions: Object.fromEntries((v.pions || []).map((p) => [p.id, { s: p.secteur ?? null, e: p.effectif ?? null, t: p.etat ?? null }])), portes: Object.fromEntries(Object.entries(v.portes || {}).map(([k, x]) => [k, x.points ?? null])) });

export function jouer(racine, tour = null) {
  const P = preparerTour(racine, tour), avant = photo(P.verite);
  const r = tourParEvenements({ verite: structuredClone(P.verite), carte: P.carte, types: P.types, ordres: P.ordres, horizon: P.horizon, moment: P.moment, tour: P.tour, volsTraces: [...dragonsEnVol(P.tour, racine)] }, { catalogue: lireJson(path.join(racine, 'echelles', 'ville.json')) || lireJson(path.join(ICI, 'echelles', 'ville.json')) });
  const genres = {}; for (const j of r.journal) genres[j.type] = (genres[j.type] || 0) + 1;
  const note = { tour: P.tour, heures: P.heures, joue_le: new Date().toISOString(), fini: r.fini, etapes: r.etapes, arrets: r.arrets, asynchrones: r.asynchrones, regles: genres, suivi: { ...r.suivi, attentes: r.suivi.attentes.length }, avant, horloge: photo(r.verite) };
  const d = path.join(racine, 'mj', 'double');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `tour-${deux(P.tour)}.json`), JSON.stringify(note) + '\n');
  try { fs.writeFileSync(path.join(d, `dossier-tour-${deux(P.tour)}.md`), dossier({ tour: P.tour, heures: P.heures, resultat: r, verite: r.verite, types: P.types })); } catch { /* le dossier est un plus */ }
  return note;
}

export function comparer(racine, tour) {
  const d = path.join(racine, 'mj', 'double'), note = lireJson(path.join(d, `tour-${deux(tour)}.json`)), verite = lireJson(path.join(racine, 'etat', 'verite.json'));
  if (!note) throw new Error(`pas de tour ${deux(tour)} joué en double (mj/double/tour-${deux(tour)}.json)`);
  if (!verite) throw new Error('vérité illisible');
  const reel = photo(verite);
  const l = { tour, heures: note.heures, compare_le: new Date().toISOString(), fini: note.fini, etapes: note.etapes, arrets: note.arrets.length, asynchrones: note.asynchrones.length, regles: note.regles,
    retrouves: 0, manques: 0, ailleurs: 0, inventes: 0, touches_reel: 0, touches_horloge: 0, touches_deux: 0, portes_reel: 0, portes_horloge: 0, portes_deux: 0 };
  for (const [id, a] of Object.entries(note.avant.pions)) {
    const h = note.horloge.pions[id], v = reel.pions[id];
    if (a.s && h?.s && v?.s) { if (h.s === v.s) { if (v.s !== a.s) l.retrouves++; } else if (h.s === a.s) l.manques++; else if (v.s === a.s) l.inventes++; else l.ailleurs++; }
    if (a.e > 0) { const pr = a.e - (v?.e ?? 0) > 0, ph = a.e - (h?.e ?? 0) > 0; if (pr) l.touches_reel++; if (ph) l.touches_horloge++; if (pr && ph) l.touches_deux++; }
  }
  for (const [k, a] of Object.entries(note.avant.portes)) { const cr = (reel.portes[k] ?? a) !== a, ch = (note.horloge.portes[k] ?? a) !== a; if (cr) l.portes_reel++; if (ch) l.portes_horloge++; if (cr && ch) l.portes_deux++; }
  const f = path.join(d, 'bilan.jsonl');
  const autres = (() => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).filter((x) => { try { return JSON.parse(x).tour !== tour; } catch { return false; } }); } catch { return []; } })();
  fs.writeFileSync(f, [...autres, JSON.stringify(l)].join('\n') + '\n');
  return l;
}

export const bilan = (racine) => { try { return fs.readFileSync(path.join(racine, 'mj', 'double', 'bilan.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((x) => JSON.parse(x)).sort((a, b) => a.tour - b.tour); } catch { return []; } };
const phrase = (l) => `tour ${deux(l.tour)} en double : ${l.arrets} arrêt(s) du temps, ${l.asynchrones} question(s) sans arrêt, ${Object.values(l.regles || {}).reduce((a, b) => a + b, 0)} rencontre(s) réglée(s) seule(s) ; déplacements ${l.retrouves} retrouvés, ${l.manques} manqués, ${l.ailleurs} ailleurs, ${l.inventes} inventés ; troupes touchées ${l.touches_reel} en vrai, ${l.touches_horloge} selon l'horloge, ${l.touches_deux} en commun.`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), i = a.indexOf('--tour'), tour = i >= 0 ? Number(a[i + 1]) : null, racine = process.env.WARGAME_RACINE || ICI;
  if (a.includes('--jouer')) { const n = jouer(racine, tour); console.log(`Tour ${deux(n.tour)} joué en double sur une copie (mj/double/tour-${deux(n.tour)}.json) : ${n.etapes} étape(s), ${n.arrets.length} arrêt(s), ${n.asynchrones.length} question(s) sans arrêt${n.fini ? '' : ' — tour NON fini'}.`); }
  else if (a.includes('--comparer')) { if (!tour) { console.error('--comparer demande --tour N'); process.exit(1); } console.log(phrase(comparer(racine, tour))); }
  else if (a.includes('--bilan')) { const ls = bilan(racine); for (const l of ls) console.log(phrase(l)); if (!ls.length) console.log('Aucun tour comparé.'); }
  else console.log('usage : node outils/horloge-double.mjs --jouer [--tour N] | --comparer --tour N | --bilan');
}
