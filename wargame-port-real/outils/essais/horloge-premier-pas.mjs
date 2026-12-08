// L'horloge par événements : le noyau du temps continu.
//
//   node outils/horloge.mjs --rejouer archives/partie-1-victoire-amere [--de 22] [--a 74] [--detail 30]
//
// Ce module ne joue pas la partie : il prend un état (la vérité), les ordres connus, et fait avancer le temps
// minute par minute SANS arbitre, jusqu'à l'horizon demandé. Il rend :
//   - les événements mécaniques (une troupe change de quartier, arrive, un combat en cours reprend) ;
//   - les TICKETS : ce qui demande une résolution, avec la minute exacte, le type, le périmètre (les pions
//     et les quartiers que la réponse a le droit de toucher) et qui peut le résoudre :
//       « moteur »  : un calcul du moteur suffit (combat ordinaire, tir, porte, dragon contre scorpions) ;
//       « arbitre » : il faut un jugement (ordre en phrases, personne, foule, cas que le script ne classe pas) ;
//   - l'HORLOGE DE CHAQUE PION : la minute jusqu'à laquelle son sort est certain sans arbitre ;
//   - le CANON : la plus petite de ces horloges, en dessous de laquelle tout est validé.
//
// Il ne lit ni n'écrit la partie en cours : --rejouer travaille sur une archive, et `avancer` est une fonction pure.
// Limites connues, voulues pour ce premier pas : pas de résolution des combats (le ticket « moteur » s'arrête au
// contact), pas de délai de transmission des ordres, pas de vue par camp (les arrêts « pour le joueur » ne sont
// pas calculés), les dragons et les navires ne sont pas déplacés (ils donnent un ticket « dragon » ou « navire »).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const lireOuNul = (f) => { try { return lire(f); } catch { return null; } };

// ------------------------------------------------------------------ les verbes
const TENUE = new Set(['se-porter', 'se-replier', 'tenir', 'tenir-rempart', 'renforcer', 'placer-reserve', 'bloquer-porte', 'couper-route',
  'patrouiller', 'surveiller-route', 'rester', 'retenir-tir', 'relever', 'se-cacher', 'avancer-artere', 'contourner', 'masquer', 'mettre-surete', 'barricader']);
const COMBAT = new Set(['assaillir-rempart', 'assaillir-porte', 'contre-attaquer', 'engager-reserve', 'tirer-colonne', 'couvrir', 'supprimer-defense', 'debarquer']);
const PERSONNE = new Set(['parlementer', 'sommer', 'saisir-personne', 'fuir', 'diversion']);
const COURRIER = new Set(['envoyer-corbeau', 'porter-message', 'porter-ordre']);
const HORS_JEU = ['rendu', 'abattu', 'détruite'];
const CAMPS = ['noirs', 'verts'];

// ------------------------------------------------------------------ la carte et les fiches
function familleDe(types, type) {
  for (const [f, v] of Object.entries(types)) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f;
  return null;
}
function voisins(carte, id) {
  const v = [];
  for (const l of carte.liens) {
    if (l.de === id) v.push({ ...l, autre: l.vers, monte: l.denivele_m });
    else if (l.vers === id) v.push({ ...l, autre: l.de, monte: -l.denivele_m });
  }
  return v;
}
// Mêmes vitesses que outils/executer.mjs.
function vitesse(verite, p, f, lien) {
  if (lien.par === 'eau') return 0;
  const vk = f.vitesse_kmh || { route: 4, ville: 2.5 };
  let kmh = ['route', 'chemin', 'greve'].includes(lien.par) ? vk.route : vk.ville;
  if (lien.par === 'ruelle' && p.type !== 'manteaux-d-or') kmh /= 2;
  if (lien.monte > 15) kmh *= 0.7;
  if ((p.fatigue || 0) >= 3) kmh *= 0.7;
  if ((verite.secteurs?.[lien.autre]?.colere || 0) >= 4) kmh /= 2;
  return kmh;
}
function trajet(verite, carte, p, f, de, vers) {
  if (de === vers) return [];
  const dist = { [de]: 0 }, prec = {}, vus = new Set();
  for (;;) {
    let u = null;
    for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === vers) break;
    vus.add(u);
    for (const l of voisins(carte, u)) {
      const kmh = vitesse(verite, p, f, l);
      if (!kmh) continue;
      const t = dist[u] + (l.distance_m / 1000 / kmh) * 60 + (l.par === 'porte' ? 15 : 0);
      if (dist[l.autre] === undefined || t < dist[l.autre]) { dist[l.autre] = t; prec[l.autre] = { de: u, lien: l }; }
    }
  }
  if (dist[vers] === undefined) return null;
  const etapes = [];
  for (let k = vers; prec[k]; k = prec[k].de) etapes.unshift({ secteur: k, de: prec[k].de, minute: dist[k], lien: prec[k].lien });
  return etapes;
}
function porteFermee(verite, lien) {
  if (lien.par !== 'porte') return null;
  const e = Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(lien.de) && [x.dedans, x.dehors].includes(lien.vers));
  return e && e[1].points > 0 && (e[1].etat === 'fermee' || e[1].muree) ? e[0] : null;
}

// ------------------------------------------------------------------ avancer
// ordres : [{ siege, o }] au format des feuilles (o.unite.id, o.bataille.membres, o.verbe, o.lieu, o.cible).
export function avancer({ verite, carte, types, ordres = [], horizon = 60 }) {
  const vivants = verite.pions.filter((p) => p.secteur && p.camp && (p.effectif || p.nefs || p.taille || familleDe(types, p.type) === 'dragons') && !HORS_JEU.includes(p.etat));
  const parId = Object.fromEntries(vivants.map((p) => [p.id, p]));
  const ou = Object.fromEntries(vivants.map((p) => [p.id, p.secteur]));          // où est chaque pion à l'instant simulé
  const presents = (s, saufCamp) => vivants.filter((p) => ou[p.id] === s && p.camp !== saufCamp);
  const evenements = [], tickets = [];
  const noter = (minute, quoi, pion, secteur) => evenements.push({ minute: Math.round(minute), quoi, pion, secteur });
  function ticket(minute, type, par, secteurs, pions, motif) {
    minute = Math.max(0, Math.round(minute));
    // deux questions au même endroit et à la même minute n'en font qu'une : pas deux tickets sur les mêmes troupes
    const meme = tickets.find((t) => t.type === type && t.par === par && Math.abs(t.minute - minute) <= 1 && t.secteurs.some((s) => secteurs.includes(s)));
    if (meme) { for (const id of pions) if (!meme.pions.includes(id)) meme.pions.push(id); for (const s of secteurs) if (!meme.secteurs.includes(s)) meme.secteurs.push(s); meme.motifs.push(motif); return meme; }
    const t = { minute, type, par, secteurs: [...secteurs], pions: [...new Set(pions)], motifs: [motif] };
    tickets.push(t);
    return t;
  }

  // 1. ce que chaque pion veut faire
  const pas = [];        // { minute, pion, secteur, de, lien, dernier, intention }
  const arretes = new Set();
  const idsDe = (o) => [...new Set([o.unite?.id, ...((o.bataille && !o.reorganisation ? o.bataille.membres : []) || []).map((m) => m.id)].filter(Boolean))];
  for (const { siege, o } of ordres) {
    if (o?.message?.mission) continue;                       // un message au commandant n'est pas un ordre aux troupes
    const verbe = o.verbe?.id || 'autre', dest = o.lieu?.secteur?.id;
    for (const id of idsDe(o)) {
      const p = parId[id];
      if (!p) continue;
      const fam = familleDe(types, p.type), f = { ...(fam ? types[fam][p.type] : {}), ...(p.ecarts || {}) };
      const intention = { siege, verbe, libelle: o.verbe?.libelle || verbe, libre: !!o.verbe?.libre || verbe === 'autre', cible: o.cible?.id || null, dest };
      if (fam === 'dragons') { ticket(0, 'dragon', 'moteur', [dest || p.secteur], [id, ...(o.cible?.id ? [o.cible.id] : [])], `${p.nom} : ${intention.libelle}`); continue; }
      if (fam === 'navires') { ticket(0, 'navire', intention.libre ? 'arbitre' : 'moteur', [dest || p.secteur], [id], `${p.nom} : ${intention.libelle}`); continue; }
      if (COURRIER.has(verbe)) { noter(0, `courrier : ${intention.libelle}`, id, p.secteur); continue; }
      const t = dest && dest !== p.secteur ? trajet(verite, carte, p, f, p.secteur, dest) : [];
      if (t === null) { ticket(0, 'bizarre', 'arbitre', [p.secteur], [id], `${p.nom} : aucun chemin vers ${dest}`); continue; }
      if (!t.length) pas.push({ minute: 0, pion: id, secteur: p.secteur, sur_place: true, dernier: true, intention });
      t.forEach((e, i) => pas.push({ minute: e.minute, pion: id, secteur: e.secteur, de: e.de, lien: e.lien, dernier: i === t.length - 1, intention }));
    }
  }
  // un combat déjà engagé reprend à la première minute
  for (const [s, c] of Object.entries(verite.combats || {})) if (c && typeof c === 'object') ticket(0, 'combat', 'moteur', [s], presents(s).filter((p) => CAMPS.includes(p.camp)).map((p) => p.id), `combat en cours à ${s}`);

  // 2. le temps passe : on traite les pas dans l'ordre des minutes
  pas.sort((a, b) => a.minute - b.minute);
  for (const e of pas) {
    if (e.minute > horizon) continue;
    const p = parId[e.pion];
    if (arretes.has(e.pion)) continue;
    const I = e.intention;
    if (!e.sur_place) {
      const porte = porteFermee(verite, e.lien);
      if (porte) { arretes.add(e.pion); ticket(e.minute - 15, 'porte', COMBAT.has(I.verbe) ? 'moteur' : 'arbitre', [e.de, e.secteur], [e.pion], `${p.nom} devant ${porte}, fermée`); continue; }
      const ennemis = presents(e.secteur, p.camp).filter((x) => CAMPS.includes(x.camp) && CAMPS.includes(p.camp));
      const foule = presents(e.secteur, p.camp).filter((x) => x.camp === 'peuple');
      if (ennemis.length) {
        arretes.add(e.pion);
        for (const x of ennemis) arretes.add(x.id);
        ticket(e.minute, 'combat', 'moteur', [e.secteur, e.de], [e.pion, ...ennemis.map((x) => x.id), ...presents(e.secteur).filter((x) => x.camp === p.camp).map((x) => x.id)], `${p.nom} rencontre ${ennemis.map((x) => x.nom).slice(0, 2).join(', ')} à ${e.secteur}`);
        continue;
      }
      if (foule.length) { arretes.add(e.pion); ticket(e.minute, 'foule', 'arbitre', [e.secteur], [e.pion, ...foule.map((x) => x.id)], `${p.nom} tombe sur ${foule[0].nom}`); continue; }
      ou[e.pion] = e.secteur;
      noter(e.minute, e.dernier ? 'arrive' : 'passe', e.pion, e.secteur);
    }
    if (!e.dernier) continue;
    // arrivée (ou ordre à exécuter sur place) : que fait la troupe ?
    const ici = ou[e.pion];
    const ennemisIci = presents(ici, p.camp).filter((x) => CAMPS.includes(x.camp) && CAMPS.includes(p.camp));
    if (PERSONNE.has(I.verbe) || familleDe(types, p.type) === 'personnes') ticket(e.minute, 'personne', 'arbitre', [ici], [e.pion, ...(I.cible && parId[I.cible] ? [I.cible] : [])], `${p.nom} : ${I.libelle}`);
    else if (I.libre) ticket(e.minute, 'interpretation', 'arbitre', [ici], [e.pion, ...(I.cible && parId[I.cible] ? [I.cible] : [])], `${p.nom} : « ${I.libelle} »`);
    else if (COMBAT.has(I.verbe)) ticket(e.minute, ennemisIci.length || I.cible ? 'combat' : 'tir', 'moteur', [ici], [e.pion, ...ennemisIci.map((x) => x.id)], `${p.nom} : ${I.libelle}`);
    else if (TENUE.has(I.verbe)) { if (e.sur_place) noter(0, 'tient', e.pion, ici); }
    else ticket(e.minute, 'bizarre', 'arbitre', [ici], [e.pion], `${p.nom} : verbe « ${I.verbe} » que l'horloge ne connaît pas`);
  }

  // 3. les horloges : jusqu'à quand le sort de chaque pion est certain sans arbitre
  tickets.sort((a, b) => a.minute - b.minute);
  const horloges = {};
  for (const p of vivants) horloges[p.id] = horizon;
  for (const t of tickets.filter((x) => x.par === 'arbitre' && x.minute <= horizon)) {
    // la réponse peut toucher tout ce qui est dans les quartiers du ticket
    const touches = new Set([...t.pions, ...vivants.filter((p) => t.secteurs.includes(ou[p.id])).map((p) => p.id)]);
    for (const id of touches) if (id in horloges) horloges[id] = Math.min(horloges[id], t.minute);
  }
  const valeurs = Object.values(horloges);
  return {
    evenements: evenements.sort((a, b) => a.minute - b.minute), tickets, horloges,
    canon: valeurs.length ? Math.min(...valeurs) : horizon,
    part_validee: valeurs.length ? valeurs.reduce((s, x) => s + x, 0) / (valeurs.length * horizon) : 1,
    pions: vivants.length,
  };
}

// ------------------------------------------------------------------ rejouer une archive
function rejouer(dossier, de, a, detail) {
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const carte = lire(path.join(ICI, 'donnees', 'secteurs.json')), types = lire(path.join(ICI, 'donnees', 'types-pions.json'));
  const calculs = (() => { try { return fs.readFileSync(path.join(A, 'mj', 'calculs.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })();
  const tot = { tours: 0, ordres: 0, moteur: 0, arbitre: 0, arrets: 0, part: 0, sans_arbitre: 0, types: {}, reel: {} };
  console.log('tour | ordres | tickets moteur | tickets arbitre | arrêts | 1er arrêt | part validée sans arbitre | dans la vraie partie');
  for (let t = de; t <= a; t++) {
    const verite = lireOuNul(path.join(A, 'instantanes', 'ville', `apres-tour-${t - 1}`, 'etat', 'verite.json'));
    if (!verite) continue;
    const NN = String(t).padStart(2, '0'), ordres = [];
    for (const f of fs.readdirSync(path.join(A, 'ordres'))) {
      const m = new RegExp(`^tour-${NN}-(\\w+)\\.json$`).exec(f);
      if (m) for (const o of lireOuNul(path.join(A, 'ordres', f))?.ordres || []) ordres.push({ siege: m[1], o });
    }
    const r = avancer({ verite, carte, types, ordres, horizon: 60 });
    const mo = r.tickets.filter((x) => x.par === 'moteur'), ar = r.tickets.filter((x) => x.par === 'arbitre');
    const arrets = new Set(ar.map((x) => x.minute)).size;
    const reel = {};
    for (const l of calculs) if (l.tour === t) { const k = String(l.commande || '').split(/\s+/)[0]; reel[k] = (reel[k] || 0) + 1; }
    for (const x of r.tickets) tot.types[`${x.par}:${x.type}`] = (tot.types[`${x.par}:${x.type}`] || 0) + 1;
    for (const k in reel) tot.reel[k] = (tot.reel[k] || 0) + reel[k];
    tot.tours++; tot.ordres += ordres.length; tot.moteur += mo.length; tot.arbitre += ar.length; tot.arrets += arrets; tot.part += r.part_validee; if (!ar.length) tot.sans_arbitre++;
    console.log(`${NN}   | ${String(ordres.length).padStart(6)} | ${String(mo.length).padStart(14)} | ${String(ar.length).padStart(15)} | ${String(arrets).padStart(6)} | ${String(ar.length ? ar[0].minute + ' min' : '—').padStart(9)} | ${String(Math.round(r.part_validee * 100) + ' %').padStart(25)} | ${Object.entries(reel).filter(([k]) => !['fin-de-tour', 'score'].includes(k)).map(([k, n]) => `${k} ${n}`).join(', ')}`);
    if (detail === t) {
      console.log('\n  --- détail du tour ' + NN);
      for (const x of r.tickets) console.log(`  ${String(x.minute).padStart(2)} min  [${x.par}] ${x.type} — ${x.motifs[0]}${x.motifs.length > 1 ? ` (+${x.motifs.length - 1})` : ''}  | ${x.pions.length} pion(s), ${x.secteurs.join(', ')}`);
      console.log('  événements mécaniques : ' + r.evenements.length + ' ; canon ' + r.canon + ' min\n');
    }
  }
  const n = tot.tours || 1;
  console.log(`\nSur ${tot.tours} heures de jeu : ${tot.ordres} ordres (${(tot.ordres / n).toFixed(1)} par heure).`);
  console.log(`Tickets que le moteur résout seul : ${tot.moteur} (${(tot.moteur / n).toFixed(1)} par heure). Tickets à l'arbitre : ${tot.arbitre} (${(tot.arbitre / n).toFixed(1)} par heure).`);
  console.log(`Arrêts de l'horloge pour un jugement : ${(tot.arrets / n).toFixed(1)} par heure ; heures sans aucun jugement : ${tot.sans_arbitre} sur ${tot.tours}.`);
  console.log(`Part du temps des troupes validée sans arbitre : ${Math.round((tot.part / n) * 100)} %.`);
  console.log('Par type : ' + Object.entries(tot.types).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Dans la vraie partie, sur les mêmes heures, commandes du moteur lancées par l\'arbitre : ' + Object.entries(tot.reel).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const dossier = arg('rejouer');
  if (!dossier) { console.log('usage : node outils/horloge.mjs --rejouer archives/partie-1-victoire-amere [--de 22] [--a 74] [--detail 30]'); process.exit(1); }
  rejouer(dossier, Number(arg('de', 22)), Number(arg('a', 74)), Number(arg('detail', 0)));
}
