// LE TOUR PAR ÉVÉNEMENTS, POUR DE VRAI — la boucle (outils/horloge-boucle.mjs) jouée sur etat/verite.json.
// ÉTEINT PAR DÉFAUT : le serveur ne le lance que si echelles/ville.json dit « tour_par_evenements »: { "actif": true }.
// Il remplace alors outils/executer.mjs : marches, points, postures, tirs, combats ordinaires, portes, dragons.
//
//   node outils/horloge-tour.mjs --tour N [--sans-arret]
//       Avance le tour N jusqu'au premier arrêt du temps (ou jusqu'au bout), ÉCRIT la vérité, et garde sa mémoire dans
//       mj/evenements/tour-NN.json. Relancé, il reprend à la minute de l'arrêt, sur la vérité telle que l'arbitre l'a
//       laissée. --sans-arret : finit le tour sans plus s'arrêter (les questions restantes vont au dossier).
//       Au premier appel, la vérité d'avant est gardée dans mj/evenements/tour-NN-avant.json.
//       Tour fini : verite.execute_au_tour = N (outils/executer.mjs refusera de rejouer) et mj/evenements/dossier-tour-NN.md.
//   node outils/horloge-tour.mjs --annuler --tour N
//       Remet la vérité d'avant et efface la mémoire du tour.
//   node outils/horloge-tour.mjs --bilan
//       La mesure, tour par tour : des comptes seulement (lecture seule).
//   WARGAME_RACINE : le dossier de la partie (par défaut celui de ce projet).
// La sortie est UNE ligne de JSON : { fini, minute, horizon, arret, comptes } — et `coupe` { heures, prevues } si une accalmie a été rompue. `arret` nomme troupes et lieux : pour l'arbitre seul.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preparerTour } from './chronologie.mjs';
import { dragonsEnVol } from './cavaliers.mjs';
import { pairesDeTir, horsTirsInstalles } from './tirs-installes.mjs';
import { tourParEvenements } from './horloge-boucle.mjs';
import { dossier } from './horloge-suit.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const deux = (n) => String(n).padStart(2, '0');
function poser(dest, texte) {      // d'un coup : un lecteur ne voit jamais un fichier à moitié écrit
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, texte);
  for (let i = 0; ; i++) { try { fs.renameSync(tmp, dest); return; } catch (e) { if (i >= 50) { fs.rmSync(tmp, { force: true }); throw e; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); } }
}
// LA TRACE AU JOURNAL DE L'ARBITRE (mj/calculs.jsonl) : chaque chose que l'horloge règle seule — tir, combat, porte, dragon,
// bombarde — y est écrite, une ligne par chose, à côté des commandes de l'arbitre. Sans cela, la plus grosse perte d'un tour
// pouvait n'être écrite nulle part où l'on relit la partie. La commande commence par « horloge : » : le moteur
// (outils/resoudre.mjs), qui relit ce journal pour savoir ce que l'ARBITRE a lancé, ne prend pas ces lignes pour les siennes.
function tracer(racine, tour, entrees, verite) {
  if (!entrees.length) return 0;
  const nom = (id) => verite?.pions?.find((p) => p.id === id)?.nom || id;
  const h = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
  const dit = (v) => (typeof v === 'string' ? nom(v) : Array.isArray(v) ? v.map(dit).join(', ') : v && typeof v === 'object' ? JSON.stringify(v) : String(v));
  const lignes = entrees.map((j) => {
    const qui = j.type === 'tir' ? `${nom(j.tireur)} sur ${nom(j.cible)}` : j.type === 'dragon' ? `${nom(j.dragon)}, ${j.action || '?'}${j.cible ? ' sur ' + nom(j.cible) : j.secteur ? ' sur ' + j.secteur : ''}` : j.type === 'porte' ? `${j.porte} (${j.moyen || '?'})` : j.secteur || j.cle || '';
    const reste = Object.entries(j).filter(([k, v]) => !['minute', 'type', 'tireur', 'cible', 'dragon', 'action', 'porte', 'moyen', 'melee', 'des', 'mod', 'acteurs'].includes(k) && v !== null && v !== undefined && v !== '').map(([k, v]) => `${k} : ${dit(v)}`);
    const texte = `HORLOGE — ${String(j.type || '?').toUpperCase()} à ${h(j.minute || 0)} — ${qui}`;
    return { quand: new Date().toISOString(), tour, commande: `horloge : ${j.type || '?'} ${qui}`.trim(), source: 'horloge', ...(Array.isArray(j.melee) ? { melee: j.melee } : {}), acteurs: [...new Set([j.tireur, j.cible, j.pion, j.dragon, j.devant, ...(j.acteurs || [])].filter((x) => typeof x === 'string'))], minute: j.minute || 0, lignes: [texte, ...reste.map((x) => '  ' + x)], des: Array.isArray(j.des) ? [{ formule: `${j.des.length}d6`, des: j.des, naturel: j.des.reduce((x, y) => x + y, 0), modificateur: j.mod ?? null, total: j.total ?? null, motif: `horloge : ${j.type}` }] : [], changements: j.perte ? [`${nom(j.cible || j.pion)} : −${j.perte} hommes (${j.pertes_pct} %)`] : [], suite: [] };
  });
  fs.mkdirSync(path.join(racine, 'mj'), { recursive: true });
  fs.appendFileSync(path.join(racine, 'mj', 'calculs.jsonl'), lignes.map((l) => JSON.stringify(l)).join('\n') + '\n');
  return lignes.length;
}
/** Ôte du journal les lignes de l'horloge pour ce tour (le tour est annulé : il sera rejoué). */
function detracer(racine, tour) {
  const f = path.join(racine, 'mj', 'calculs.jsonl');
  if (!fs.existsSync(f)) return;
  const L = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean);
  const gardees = L.filter((l) => { try { const o = JSON.parse(l); return !(o.source === 'horloge' && o.tour === tour); } catch { return true; } });
  if (gardees.length !== L.length) poser(f, gardees.length ? gardees.join('\n') + '\n' : '');
}
const AU_CONTACT = (q) => !q.asynchrone || q.type === 'porte' || q.type === 'bombarde';      // les mêmes que outils/accalmie.mjs
// LES ENSEMBLES DE LA MÉMOIRE (vus, suites, faces) s'enregistrent en listes. « faces » ne l'était pas : un Set s'écrit {} en JSON,
// et toute reprise après un arrêt plantait (etat.faces.has is not a function) ; le serveur annulait alors le tour entier.
// Une mémoire déjà abîmée ({} au lieu d'une liste) se relit en ensemble vide.
const ENSEMBLES = ['vus', 'suites', 'faces'], liste = (x) => (x instanceof Set || Array.isArray(x) ? [...x] : []);
export const enJson = (etat) => ({ ...etat, ...Object.fromEntries(ENSEMBLES.map((k) => [k, liste(etat?.[k])])) });
export const deJson = (e) => ({ ...e, ...Object.fromEntries(ENSEMBLES.map((k) => [k, new Set(liste(e?.[k]))])) });

export function avancerLeTour(racine, tour = null, { sansArret = false } = {}) {
  const fVerite = path.join(racine, 'etat', 'verite.json');
  if (tour == null) tour = lireJson(path.join(racine, 'partie.json'))?.echelles?.ville?.tour;
  const d = path.join(racine, 'mj', 'evenements'), fMemoire = path.join(d, `tour-${deux(tour)}.json`), fAvant = path.join(d, `tour-${deux(tour)}-avant.json`);
  let M = lireJson(fMemoire), verite;
  if (M?.fini) return { fini: true, minute: M.horizon, horizon: M.horizon, arret: null, comptes: M.comptes, deja: true };
  const carte = lireJson(path.join(ICI, 'donnees', 'secteurs.json')), types = lireJson(path.join(ICI, 'donnees', 'types-pions.json'));
  if (!M) {
    const brut = fs.readFileSync(fVerite, 'utf8'), avaitSignaux = 'signaux' in JSON.parse(brut);
    if (JSON.parse(brut).execute_au_tour === tour) throw new Error(`le tour ${tour} est déjà exécuté par le moteur de tour`);
    poser(fAvant, brut);
    const P = preparerTour(racine, tour, { ecrire: true });
    verite = P.verite;
    M = { tour: P.tour, heures: P.heures, horizon: P.horizon, moment: P.moment, ordres: P.ordres, minute: 0, etat: enJson({}), questions: [], journal: [], deplaces: [], arrets: 0, sans_signaux: !avaitSignaux, suivi: { poses: 0, postures: 0, rangees: 0, suites: 0, attentes: [] } };
  } else {
    verite = lireJson(fVerite);
    if (!verite) throw new Error('vérité illisible');
    if (M.sans_signaux && !verite.signaux) { const sg = lireJson(path.join(racine, 'etat', 'signaux.json')); if (sg) verite.signaux = sg; }
  }
  const catalogue = lireJson(path.join(racine, 'echelles', 'ville.json')) || lireJson(path.join(ICI, 'echelles', 'ville.json'));
  // LA COUPE AU CONTACT — l'approche (12 heures) et les tours d'accalmie longs se jouent heure par heure.
  // Au premier contact d'une heure, on termine cette heure puis rend la main : le MJ peut passer à l'assaut.
  // En assaut, la durée ordinaire du tour reste incompressible ; seules les heures d'accalmie ajoutées peuvent être coupées.
  const partie = lireJson(path.join(racine, 'partie.json'));
  const phase = partie?.echelles?.ville?.phase;
  const approche = phase === 'approche';
  const parHeure = M.horizon > 60 && (approche || phase === 'assaut');
  const A = catalogue?.phases?.assaut || {}, base = approche ? 1 : M.tour >= (A.duree_des_le_tour || 1) ? Number(A.duree_tour_heures) || 1 : 1;      // l'approche et le tour ordinaire ne sont jamais coupés avant une heure
  let r; const regle = [];      // ce que l'horloge règle pendant cet appel : écrit au journal de l'arbitre à la fin
  for (;;) {
    const borne = parHeure ? Math.min(M.horizon, Math.max(60 * base, (Math.floor(M.minute / 60) + 1) * 60)) : M.horizon;
    r = tourParEvenements({ verite, carte, types, ordres: M.ordres, horizon: borne, moment: M.moment, tour: M.tour, volsTraces: [...dragonsEnVol(M.tour, racine)] },
      { catalogue, reprise: { minute: M.minute, etat: deJson(M.etat) }, unArret: !sansArret });
    M.minute = r.minute; M.etat = enJson(r.etat); M.ordres = r.ordres; M.fini = r.fini; M.arrets += r.arrets.length;
    M.questions.push(...r.questions); M.journal.push(...r.journal); M.deplaces.push(...r.deplaces); regle.push(...r.journal);
    for (const k of ['poses', 'postures', 'rangees', 'postees', 'suites']) M.suivi[k] = (M.suivi[k] || 0) + (r.suivi[k] || 0);
    M.suivi.attentes.push(...r.suivi.attentes); M.suivi.en_marche = r.suivi.en_marche;
    if (!r.fini || borne >= M.horizon) break;      // un arrêt du temps (l'arbitre répond, puis on reprend), ou le bout du tour
    // un échange de tirs installé (les mêmes se tiraient déjà dessus au tour d'avant, sans bouger) ne coupe pas : il se rejoue chaque heure
    const pairesDAvant = pairesDeTir(lireJson(path.join(racine, 'mj', 'evenements', `tour-${deux(M.tour - 1)}.json`)));
    if (horsTirsInstalles(M.journal, pairesDAvant, M.deplaces).length || r.questions.some(AU_CONTACT)) {      // seules les questions nouvelles de cette heure signalent un contact ; celles déjà arbitrées ne recoupent pas le tour
      M.coupe = { heures: borne / 60, prevues: M.heures };
      M.horizon = borne; M.heures = borne / 60; if (M.moment) M.moment = { ...M.moment, heures: M.heures };
      break;
    }
    M.fini = false;      // heure calme : on enchaîne sur la suivante
  }
  if (M.coupe && r.fini && partie?.echelles?.ville && partie.echelles.ville.tour === M.tour && Number(partie.echelles.ville.duree_tour_heures) !== M.heures) {
    // la durée réelle du tour, pour tout ce qui la lit après (vues, messages, fin de tour)
    const ech = partie.echelles.ville;
    ech.duree_tour_heures = M.heures;
    const suffixe = approche
      ? ` — approche interrompue après ${M.heures} heure${M.heures > 1 ? 's' : ''} au contact`
      : M.heures > 1 ? ` — accalmie rompue après ${M.heures} heures` : ' — une heure (accalmie rompue)';
    ech.moment = String(ech.moment || '').replace(/\s+—\s+(une heure|accalmie|approche interrompue)[^—]*$/i, '') + suffixe;
    poser(path.join(racine, 'partie.json'), JSON.stringify(partie, null, 2) + String.fromCharCode(10));
  }
  M.comptes = { arrets: M.arrets, questions_sans_arret: M.questions.filter((q) => q.asynchrone).length, regles: M.journal.length, marches: M.deplaces.length, poses: M.suivi.poses, rangees: M.suivi.rangees };
  if (r.fini) verite.execute_au_tour = M.tour;
  if (M.sans_signaux) delete verite.signaux;
  poser(fVerite, JSON.stringify(verite, null, 2) + '\n');
  poser(fMemoire, JSON.stringify(M) + '\n');
  try { tracer(racine, M.tour, regle, verite); } catch { /* le journal est une trace : il ne bloque jamais le tour */ }
  if (r.fini) poser(path.join(d, `dossier-tour-${deux(M.tour)}.md`), dossier({ tour: M.tour, heures: M.heures, resultat: { questions: M.questions, journal: M.journal, deplaces: M.deplaces, suivi: M.suivi }, verite, types }));
  const q = r.fini ? null : M.questions.filter((x) => !x.asynchrone).at(-1), nom = (id) => verite.pions?.find((p) => p.id === id)?.nom || id;
  return { fini: r.fini, minute: M.minute, horizon: M.horizon, comptes: M.comptes, ...(M.coupe ? { coupe: M.coupe } : {}),
    arret: q ? { minute: q.minute, type: q.type, raison: q.raison, motifs: q.motifs || [], troupes: (q.pions || []).map(nom), quartiers: q.secteurs || [] } : null };
}

export function annulerLeTour(racine, tour) {
  const d = path.join(racine, 'mj', 'evenements'), fAvant = path.join(d, `tour-${deux(tour)}-avant.json`);
  if (!fs.existsSync(fAvant)) return false;
  poser(path.join(racine, 'etat', 'verite.json'), fs.readFileSync(fAvant, 'utf8'));
  try { detracer(racine, tour); } catch { /* trace seulement */ }
  fs.rmSync(path.join(d, `tour-${deux(tour)}.json`), { force: true }); fs.rmSync(fAvant, { force: true });
  return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), i = a.indexOf('--tour'), tour = i >= 0 ? Number(a[i + 1]) : null, racine = process.env.WARGAME_RACINE || ICI;
  if (a.includes('--bilan')) {      // la mesure : des comptes seulement, et les lignes « HORLOGE FAUSSE » de l'arbitre comptées par tour
    const d = path.join(racine, 'mj', 'evenements'), fausses = {};
    let t = null;
    try { for (const l of fs.readFileSync(path.join(racine, 'mj', 'reponses.md'), 'utf8').split(String.fromCharCode(10))) { const m = /^## Tour ([0-9]+)/.exec(l); if (m) t = Number(m[1]); else if (t != null && /HORLOGE FAUSSE/.test(l)) fausses[t] = (fausses[t] || 0) + 1; } } catch { /* pas de réponses */ }
    const fichiers = fs.existsSync(d) ? fs.readdirSync(d).filter((x) => /^tour-[0-9]+[.]json$/.test(x)).sort() : [];
    for (const x of fichiers) { const M = lireJson(path.join(d, x)); if (!M) continue; const c = M.comptes || {}; console.log(`tour ${deux(M.tour)} par événements${M.fini ? '' : ' (NON fini)'} : ${c.arrets ?? 0} arrêt(s) du temps, ${c.questions_sans_arret ?? 0} question(s) sans arrêt, ${c.regles ?? 0} rencontre(s) réglée(s) seule(s), ${c.marches ?? 0} marche(s), ${c.poses ?? 0} troupe(s) placée(s), ${c.rangees ?? 0} bataille(s) rangée(s) ; erreurs signalées par l'arbitre : ${fausses[M.tour] || 0}.`); }
    if (!fichiers.length) console.log('Aucun tour joué par événements.');
  }
  else if (a.includes('--annuler')) { if (!tour) { console.error('--annuler demande --tour N'); process.exit(1); } console.log(JSON.stringify({ annule: annulerLeTour(racine, tour) })); }
  else console.log(JSON.stringify(avancerLeTour(racine, tour, { sansArret: a.includes('--sans-arret') })));
}
