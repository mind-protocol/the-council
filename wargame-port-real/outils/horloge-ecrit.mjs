// L'HORLOGE QUI ÉCRIT — première pièce du jeu « par événements ».
//
// outils/horloge.mjs (avancer) ANNONCE ce qui arrive ; ce module l'APPLIQUE à une vérité : il déplace les pions jusqu'à
// une minute donnée, et dit où le temps doit s'arrêter. Il ne lit ni n'écrit jamais la partie en cours de lui-même :
// `appliquer` travaille sur l'objet qu'on lui donne, et `--comparer` sur les instantanés archivés.
//
//   prochainArret(r, horizon)          → { minute, raison: 'question' | 'rencontre' | 'fin', ticket? }
//        la première chose qui arrête le temps : une question à l'arbitre, sinon une rencontre que le moteur calcule
//        (tir, combat, porte, dragon), sinon la fin de l'horizon.
//   appliquer(verite, r, { jusqu, carte }) → { deplaces: [{ pion, de, vers, minute }], arretes: [...] }
//        déplace dans `verite` chaque pion là où l'horloge le voit à la minute `jusqu` (par défaut : tout l'horizon).
//   node outils/horloge-ecrit.mjs --comparer <dossier> [--de 2] [--a 17]
//        pour chaque tour archivé : applique les mouvements de l'horloge à l'état d'avant, et compare, quartier par
//        quartier, à l'état réel d'après. N'affiche que des comptes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rejouerArchive } from './horloge.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export function prochainArret(r, horizon) {
  const dans = (r.tickets || []).filter((t) => t.minute <= horizon).sort((a, b) => a.minute - b.minute || (a.par === 'arbitre' ? -1 : 1));
  const t = dans[0];
  if (!t) return { minute: horizon, raison: 'fin' };
  return { minute: Math.max(0, t.minute), raison: t.par === 'arbitre' ? 'question' : 'rencontre', ticket: t };
}

/** Où l'horloge voit chaque pion à la minute `jusqu` : le dernier quartier où elle l'a fait passer ou arriver. */
export function positions(r, jusqu = Infinity) {
  // Une troupe qui entre dans un quartier où elle trouve l'ennemi n'y est pas encore : elle est AU CONTACT, dans le
  // quartier d'avant, tant que la rencontre (combat, question, face-à-face) n'est pas réglée. C'est la règle du moteur
  // de tour (outils/executer.mjs, approcher) : la marche s'arrête au dernier quartier libre.
  // C'est l'horloge qui le dit, troupe par troupe (evenements[].contact) : chaque membre d'une bataille qui attaque est au
  // contact, pas seulement le premier nommé du ticket — les autres passaient pour entrés dans le quartier.
  const ou = {};
  for (const e of r.evenements || []) {
    if (!e.pion || !e.secteur || e.minute > jusqu) continue;
    if (!(e.quoi === 'arrive' || e.quoi === 'passe' || (/^personne : /.test(e.quoi) && /arrivée par un chemin libre/.test(e.quoi)))) continue;
    if (e.contact) { if (ou[e.pion]) ou[e.pion].au_contact = e.secteur; else ou[e.pion] = { secteur: null, minute: e.minute, au_contact: e.secteur }; continue; }
    ou[e.pion] = { secteur: e.secteur, minute: e.minute, arrive: e.quoi !== 'passe' };
  }
  for (const id of Object.keys(ou)) if (!ou[id].secteur) delete ou[id];      // au contact dès le premier pas : elle n'a pas bougé
  return ou;
}

export function appliquer(verite, r, { jusqu = Infinity, carte = null } = {}) {
  const ou = positions(r, jusqu), deplaces = [];
  for (const p of verite.pions || []) {
    const n = ou[p.id];
    if (!n || n.secteur === p.secteur) continue;
    deplaces.push({ pion: p.id, de: p.secteur, vers: n.secteur, minute: n.minute });
    p.secteur = n.secteur;
    const c = carte?.secteurs?.find((s) => s.id === n.secteur);
    if (c?.centre) { p.x = c.centre[0]; p.y = c.centre[1]; }
    if (c?.nom) p.lieu = c.nom;
    if (!n.arrive) p.posture = 'en marche';
    delete p.formation;
  }
  return { deplaces };
}

/** Compare, tour par tour, les quartiers où l'horloge met les pions à ceux où ils sont réellement après le tour. */
export function comparer(dossier, { de = 2, a = 17, lecture = 'defaut' } = {}) {
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const inst = (n) => [String(n), String(n).padStart(2, '0')].map((x) => path.join(A, 'instantanes', 'ville', `apres-tour-${x}`)).find((d) => fs.existsSync(d));
  const lignes = [], tot = { pions: 0, pareil: 0, immobile_ok: 0, mouvement_ok: 0, manque: 0, en_trop: 0, ailleurs: 0 };
  for (const T of rejouerArchive(dossier, { de, a, lecture })) {
    const avant = lireJson(path.join(inst(T.tour - 1) || '', 'etat', 'verite.json')), apres = lireJson(path.join(inst(T.tour) || '', 'etat', 'verite.json'));
    if (!avant || !apres) continue;
    const reel = new Map(apres.pions.map((p) => [p.id, p.secteur]));
    appliquer(avant, T.r);
    const depart = new Map(lireJson(path.join(inst(T.tour - 1), 'etat', 'verite.json')).pions.map((p) => [p.id, p.secteur]));
    const l = { tour: T.tour, heures: T.heures, pions: 0, immobile_ok: 0, mouvement_ok: 0, manque: 0, en_trop: 0, ailleurs: 0 };
    for (const p of avant.pions) {
      const d = depart.get(p.id), h = p.secteur, v = reel.get(p.id);
      if (!d || !v) continue;                                   // à bord, hors carte, ou disparu : pas comparable
      l.pions++;
      if (h === v) { if (v === d) l.immobile_ok++; else l.mouvement_ok++; }
      else if (h === d) l.manque++;                              // il a bougé en vrai, l'horloge l'a laissé sur place
      else if (v === d) l.en_trop++;                             // l'horloge l'a fait bouger, il est resté
      else l.ailleurs++;                                         // les deux l'ont fait bouger, pas au même endroit
    }
    lignes.push(l);
    for (const k of Object.keys(tot)) if (k in l) tot[k] += l[k];
  }
  tot.pareil = tot.immobile_ok + tot.mouvement_ok;
  return { lignes, tot };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  if (!arg('comparer')) { console.log('usage : node outils/horloge-ecrit.mjs --comparer <dossier> [--de 2] [--a 17]'); process.exit(0); }
  const { lignes, tot } = comparer(arg('comparer'), { de: Number(arg('de', 2)), a: Number(arg('a', 17)) });
  console.log('tour | h  | pions | restés (juste) | déplacés (juste) | manqués | en trop | ailleurs');
  for (const l of lignes) console.log(`${String(l.tour).padStart(4)} | ${String(l.heures).padStart(2)} | ${String(l.pions).padStart(5)} | ${String(l.immobile_ok).padStart(14)} | ${String(l.mouvement_ok).padStart(16)} | ${String(l.manque).padStart(7)} | ${String(l.en_trop).padStart(7)} | ${String(l.ailleurs).padStart(8)}`);
  const bouges = tot.mouvement_ok + tot.manque + tot.ailleurs;
  console.log(`\nSur ${lignes.length} tours : ${tot.pions} positions comparées, ${tot.pareil} dans le même quartier que la vraie partie (${Math.round((100 * tot.pareil) / (tot.pions || 1))} %).`);
  console.log(`Parmi les ${bouges} déplacements réels : ${tot.mouvement_ok} retrouvés (${Math.round((100 * tot.mouvement_ok) / (bouges || 1))} %), ${tot.manque} manqués, ${tot.ailleurs} arrivés ailleurs. Déplacements que l'horloge invente : ${tot.en_trop}.`);
}
