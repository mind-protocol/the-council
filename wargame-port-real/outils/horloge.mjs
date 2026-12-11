// L'horloge par événements : le noyau du temps continu.
//
//   node outils/horloge.mjs --rejouer archives/partie-1-victoire-amere [--de 22] [--a 74] [--detail 30]
//   node outils/horloge.mjs --comparer archives/partie-1-victoire-amere      le tableau avant / après de la règle des rencontres
//
// Ce module ne joue pas la partie : il prend un état (la vérité), les ordres connus, et fait avancer le temps
// minute par minute SANS arbitre, jusqu'à l'horizon demandé. Il rend :
//   - les événements mécaniques (une troupe change de quartier, arrive, s'arrête au contact) ;
//   - les TICKETS : ce qui demande une résolution, avec la minute exacte, le type, le périmètre (les pions
//     et les quartiers que la réponse a le droit de toucher) et qui peut le résoudre :
//       « moteur »  : un calcul du moteur suffit (combat ordinaire, tir, porte, dragon contre scorpions) ;
//       « arbitre » : il faut un jugement (ordre en phrases, personne, foule, trêve à rompre, cas non classé) ;
//   - les FACE À FACE : deux camps au même endroit sans que personne attaque — rien à résoudre ;
//   - l'HORLOGE DE CHAQUE PION : la minute jusqu'à laquelle son sort est certain sans arbitre ;
//   - le CANON : la plus petite de ces horloges, en dessous de laquelle tout est validé.
//
// Ce qui décide entre combat, face à face et jugement : outils/horloge-rencontres.mjs (la règle y est écrite en clair).
// Ce qui résout un combat ordinaire par manches d'un quart d'heure : outils/horloge-combat.mjs.
// Ce qui fabrique et applique les tickets de l'arbitre : outils/horloge-tickets.mjs.
//
// Il ne lit ni n'écrit la partie en cours : --rejouer travaille sur une archive, et `avancer` est une fonction pure.
// Limites connues : pas de délai de transmission des ordres, pas de vue par camp (les arrêts « pour le joueur » ne
// sont pas calculés), les dragons et les ordres navals directs ne sont pas déplacés (ils donnent un ticket « dragon » ou « navire »).
// Exception : le suivi peut conduire automatiquement un navire porteur vers un quai explicitement visé par « débarquer ».

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tempsA, effetsDe } from './meteo.mjs';
import { lireReglages as reglagesRemparts, surRempart, franchitUnMur, piedDuMur } from './remparts.mjs';
import { etatDeTournee, jetDePercee } from './encerclement.mjs';
import { vueSur } from './vue-du-moment.mjs';
import { alea } from './horloge-combat.mjs';
import { courrierDuTour, sortDeLOrdre } from './cavaliers.mjs';
import { lirePlan as lirePlanChateau } from './lieux-chateau.mjs';
import { tourPret as tourPretAFuir } from './alarme.mjs';
import { familleDe as familleFormation } from '../page/formation.js';
import { dansContour, dansPolygone } from '../page/geo.js';
import { lecturesDe, lecturesParDefaut, lire as lireOrdre } from './lecture-ordres.mjs';
import { ASSAUT, TIR, RETIENT_TIR, PERSONNE, COURRIER, DRAGON_BAS, familleDe, ficheDe, cibleDe, enEtat, classer, treveEnCours, lireMoment, secteurDuCombat, repriseDuCombat, plat, immediat, verbeParDefaut, declencheur, TRANQUILLE } from './horloge-rencontres.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const lireOuNul = (f) => { try { return lire(f); } catch { return null; } };

const HORS_JEU = ['rendu', 'abattu', 'détruite'];
const CAMPS = ['noirs', 'verts'];
const estReorg = (o) => !!(o?.reorganisation || o?.verbe?.id === 'reorganiser');
const NOBEIT = ['en déroute', 'rendu'];      // une troupe dans cet état n'exécute aucun ordre (outils/executer.mjs)
// Ce qu'un dragon fait CONTRE un quartier ou une troupe (couvrir une colonne, chasser un autre dragon n'en sont pas).
const DRAGON_FEU = new Set(['bruler-point', 'supprimer-defense', 'intimider']);
const SANS_FEU = new Set(['couvrir', 'chasser-dragon']);      // ce qu'un dragon fait sans porter le feu nulle part
// Ce qu'une clause dit du feu d'un dragon (texte sans accents) et de ce qu'on fait alors (repli, mise à couvert).
const FEU_DIT = /brul|flamm|incendi|embras|(?<!sans )crach|\bfeu\b/;
const REPLI_DIT = /repli|quitter|rejoindre|rompre|se retirer|a couvert|sous les/;
// Les phrases des clauses qui parlent des dragons, celles qui parlent de leur FEU d'abord (c'est le feu qui tombe), puis
// celles qui disent un repli ; une phrase trop longue est coupée autour de ce qu'elle dit du feu, pas à son début.
function phrasesDuFeu(clauses, parle) {
  const vues = [];
  for (const c of clauses) for (const s of String(c).split(/(?<=[.;])\s+|\s+—\s+/)) {
    const t = s.replace(/^[\s—–-]+/, '').trim(), p = plat(t);
    if (!t || !parle(t)) continue;
    const feu = FEU_DIT.exec(p), score = (feu ? 2 : 0) + (REPLI_DIT.test(p) ? 1 : 0);
    let court = t;
    if (t.length > 160) { const i = Math.max(0, (feu ? feu.index : p.search(/dragon/)) - 60); court = (i ? '…' : '') + t.slice(i, i + 160).trim() + (i + 160 < t.length ? '…' : ''); }
    if (!vues.some((v) => v.t === court)) vues.push({ t: court, score, rang: vues.length });
  }
  return vues.sort((a, b) => b.score - a.score || a.rang - b.rang).map((v) => v.t);
}

// ------------------------------------------------------------------ la carte
export function voisins(carte, id) {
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
  // la foule en troubles ne barre la rue qu'au camp contre qui elle est tournée (ou à tous, si elle ne vise personne)
  { const sc = verite.secteurs?.[lien.autre]; if ((sc?.colere || 0) >= 4 && (!sc.contre || sc.contre === p.camp)) kmh /= 2; }
  if ((verite.atouts_effets?.rues_piegees || []).some((r) => r.pour === p.camp && ((r.de === lien.de && r.vers === lien.vers) || (r.de === lien.vers && r.vers === lien.de)))) kmh /= 2;      // chausse-trapes (atout)
  kmh *= effetsDe(tempsA(verite)).marche;      // chaleur, pluie, brouillard (outils/meteo.mjs)
  return kmh;
}
export function trajet(verite, carte, p, f, de, vers) {
  if (de === vers) return [];
  const dist = { [de]: 0 }, prec = {}, vus = new Set();
  // LA PREMIÈRE ÉTAPE PART DU POINT DU PION. La longueur d'un lien va d'un quartier à l'autre ; une troupe déjà au pied d'une
  // porte ou d'une brèche ne refait pas ce chemin. Depuis le quartier où elle est : jusqu'à la porte (plus 50 m pour la passer),
  // ou jusqu'au centre du quartier voisin — jamais plus que la longueur du lien.
  const ici = de === p?.secteur && Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const longueur = (u, l) => {
    if (u !== de || !ici) return l.distance_m;
    if (l.par === 'porte') {
      const K = (carte.portes || []).find((x) => [x.dedans, x.dehors].includes(u) && [x.dedans, x.dehors].includes(l.autre));
      if (K && Number.isFinite(K.x) && Number.isFinite(K.y)) return Math.min(l.distance_m, Math.hypot(p.x - K.x, p.y - K.y) + 50);
    }
    const c = carte.secteurs?.find?.((s) => s.id === l.autre)?.centre;
    return Array.isArray(c) ? Math.max(50, Math.min(l.distance_m, Math.hypot(p.x - c[0], p.y - c[1]))) : l.distance_m;
  };
  // LE DÉFILÉ PAR UNE PORTE : 15 minutes pour passer sous une porte intacte (ouverte ou tenue). Une brèche, une porte tombée ou
  // détruite n'a plus de battants ni de voûte à passer en colonne : pas de délai.
  const defile = (u, l) => {
    if (l.par !== 'porte') return 0;
    const P = Object.values(verite.portes || {}).find((x) => [x.dedans, x.dehors].includes(u) && [x.dedans, x.dehors].includes(l.autre));
    return P && (P.breche || P.tombee_au_tour != null || !(P.points > 0)) ? 0 : 15;
  };
  for (;;) {
    let u = null;
    for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === vers) break;
    vus.add(u);
    for (const l of voisins(carte, u)) {
      const kmh = vitesse(verite, p, f, l);
      if (!kmh) continue;
      const t = dist[u] + (longueur(u, l) / 1000 / kmh) * 60 + defile(u, l);
      if (dist[l.autre] === undefined || t < dist[l.autre]) { dist[l.autre] = t; prec[l.autre] = { de: u, lien: l }; }
    }
  }
  if (dist[vers] === undefined) return null;
  const etapes = [];
  for (let k = vers; prec[k]; k = prec[k].de) etapes.unshift({ secteur: k, de: prec[k].de, minute: dist[k], lien: prec[k].lien });
  // une marche gardée (pion.en_marche) : le chemin déjà fait vers le quartier suivant n'est pas refait
  const fait = de === p?.secteur && p?.en_marche?.vers === vers && etapes.length ? Math.min(Number(p.en_marche.avance) || 0, etapes[0].minute) : 0;
  if (fait > 0) for (const e of etapes) e.minute -= fait;
  return etapes;
}
export function porteFermee(verite, lien) {
  if (lien.par !== 'porte') return null;
  const e = Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(lien.de) && [x.dedans, x.dehors].includes(lien.vers));
  return e && e[1].points > 0 && (e[1].etat === 'fermee' || e[1].muree) ? e[0] : null;
}

// ------------------------------------------------------------------ avancer
// ordres : [{ siege, o, ancien? }] au format des feuilles (o.unite.id, o.bataille.membres, o.verbe, o.lieu, o.cible).
//          ancien : l'ordre d'une heure passée que la troupe poursuit faute d'ordre nouveau (livret, chapitre 4).
// moment : { jour, heure } (heure 1 = l'aube, 15 = première de la nuit) — sert à la trêve ;  tour : le numéro du tour, pour les combats engagés.
// defautLibres : true pour voir ce que donne la partie si AUCUN ticket d'interprétation ne reçoit de réponse — chaque ordre
//          en phrases prend alors le verbe par défaut (horloge-rencontres.mjs, verbeParDefaut). Le ticket est émis quand même.
// Ce que l'arbitre tranche sans arrêter le temps des autres : la décision d'une personne, une attente, une porte fermée, un ordre à lire.
const REMPARTS = reglagesRemparts(), ENCEINTES = ['donjon-rouge'];      // les remparts (outils/remparts.mjs) ; l'enceinte close du château
export const ASYNCHRONES = new Set(['personne', 'declenchement', 'porte', 'bombarde', 'interpretation']);
// Ouvrir une porte aux siens (verbe « ouvrir-porte ») : le temps de lever les barres, ce qui passe par minute, combien de
// temps elle reste ouverte sans que personne passe, et à quelle distance un ennemi interdit de l'ouvrir.
export const OUVERTURE = { delai_min: 5, debit_par_min: 100, attente_min: 10, rayon_ennemi_m: 300 };
// dejaVu : (ticket) → vrai si cette question a déjà été posée dans le tour (outils/horloge-boucle.mjs, etat.vus) ; sert à
//          ne pas reposer l'approche d'un dragon posé à la reprise.
export function avancer({ verite, carte, types, ordres = [], horizon = 60, moment = null, tour = undefined, defautLibres = false, dejaVu = null, volsTraces = [] }) {
  const voisinDe = (a, b) => a === b || carte.liens.some((l) => (l.de === a && l.vers === b) || (l.de === b && l.vers === a));
  const planVue = lirePlanChateau();
  const posteDeGenre = (p, genres) => (p.postes || []).some((x) => genres.includes(planVue?.lieux?.find((l) => l.id === x.lieu)?.genre));
  const enceinteClose = (s) => ENCEINTES.includes(s);
  const horsLesMurs = (p) => posteDeGenre(p, ['dehors']) || (enceinteClose(p.secteur) && !(p.postes || []).length && p.camp === (verite.assaillant || 'noirs') && familleDe(types, p.type) === 'troupes');
  const surLeMur = (p) => {
    const contour = carte.secteurs?.find((s) => s.id === p.secteur)?.contour;
    let auBord = false;
    if (contour?.length > 1 && /rempart|courtine|batterie|barricade/.test(p.posture || '') && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      let d = Infinity;
      for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
        const [ax, ay] = contour[j], [bx, by] = contour[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / l2)) : 0;
        d = Math.min(d, Math.hypot(p.x - ax - t * dx, p.y - ay - t * dy));
      }
      auBord = d <= (REMPARTS.enceinte_mur_m ?? 60);
    }
    return auBord || (enceinteClose(p.secteur) && posteDeGenre(p, ['mur', 'tour']));
  };
  // Même barrière de regard que vues.mjs : la proximité seule ne traverse pas l'enceinte close.
  const murEntre = (a, b) => a.secteur !== b.secteur
    && ((enceinteClose(b.secteur) && !surLeMur(b) && !horsLesMurs(b)) || (enceinteClose(a.secteur) && !surLeMur(a) && !horsLesMurs(a)));
  const vivants = verite.pions.filter((p) => p.secteur && p.camp && !HORS_JEU.includes(p.etat)
    && (p.effectif || p.nefs || p.taille || ['dragons', 'personnes'].includes(familleDe(types, p.type))));
  const parId = Object.fromEntries(vivants.map((p) => [p.id, p]));
  const ou = Object.fromEntries(vivants.map((p) => [p.id, p.secteur]));          // où est chaque pion à l'instant simulé
  const presents = (s, saufCamp) => vivants.filter((p) => ou[p.id] === s && p.camp !== saufCamp);
  const treve = treveEnCours(verite, moment);
  const dragonsTraces = new Set(volsTraces);
  const evenements = [], tickets = [], faces = [], refus = [];      // refus : les ordres impossibles, que le moteur refuse seul
  const noter = (minute, quoi, pion, secteur) => { const ev = { minute: Math.round(minute), quoi, pion, secteur }; evenements.push(ev); return ev; };
  function ticket(minute, type, par, secteurs, pions, motif, plus = {}) {
    minute = Math.max(0, Math.round(minute));
    // deux questions de même nature au même endroit et à la même minute n'en font qu'une : pas deux tickets sur les mêmes troupes
    const meme = tickets.find((t) => t.type === type && t.par === par && Math.abs(t.minute - minute) <= 1 && t.secteurs.some((s) => secteurs.includes(s))
      && (type !== 'tir' || (t.tireur === plus.tireur && t.cible === plus.cible && JSON.stringify(t.ordre_condition ?? null) === JSON.stringify(plus.ordre_condition ?? null) && JSON.stringify(t.position_tireur ?? null) === JSON.stringify(plus.position_tireur ?? null))) && (!['dragon', 'reconnaissance-dragon'].includes(type) || t.dragon === plus.dragon) && (type !== 'bombarde' || t.engin === plus.engin)
      && (type !== 'porte' || ['moyen', 'porte', 'porte_etat', 'portes_candidats', 'portes_etats', 'menace_locale', 'en_vue', 'ordre', 'position_au_ticket'].every((k) => JSON.stringify(t[k] ?? null) === JSON.stringify(plus[k] ?? null)))
      && (type !== 'decrochage' || t.pion === plus.pion) && (type !== 'interpretation' || t.pions[0] === pions[0]) && !!t.clause === !!plus.clause);
    if (meme) {
      for (const id of pions) if (!meme.pions.includes(id)) meme.pions.push(id);
      for (const s of secteurs) if (!meme.secteurs.includes(s)) meme.secteurs.push(s);
      for (const k of ['attaquants', 'defenseurs']) for (const id of plus[k] || []) if (!(meme[k] ||= []).includes(id)) meme[k].push(id);
      meme.motifs.push(motif);
      return meme;
    }
    // Une question ASYNCHRONE ne retient que ses propres pions : le reste de la carte avance sans attendre la réponse, et
    // sans réponse à l'échéance la règle par défaut du ticket s'applique (outils/horloge-tickets.mjs).
    const t = { minute, type, par, secteurs: [...secteurs], pions: [...new Set(pions)], motifs: [motif], ...(par === 'arbitre' && ASYNCHRONES.has(type) ? { asynchrone: true } : {}), ...plus };
    // Une porte déjà arbitrée ne redemande rien si l'ordre, la porte et la menace n'ont pas changé.
    // La clé de cleTicket porte ces trois conditions ; une reconnaissance ou un assaut nouveau la renouvelle.
    if (type === 'porte' && par === 'arbitre' && dejaVu?.(t)) return t;
    tickets.push(t);
    return t;
  }
  const face = (minute, pion, secteur, r) => { faces.push({ minute: Math.round(minute), pion, secteur, avec: r.cibles || [], raison: r.raison }); noter(minute, 'face à face', pion, secteur); };

  // 1. ce que chaque pion veut faire
  const pas = [];        // { minute, pion, secteur, de, lien, dernier, intention }
  const arretes = new Set(), ordreDe = {};
  const occasions = [];  // les tirs de couverture sans cible désignée : décidés à la fin, quand on sait si l'ennemi attaque
  const idsDe = (o) => [...new Set([o.unite?.id, ...((o.bataille && !o.reorganisation ? o.bataille.membres : []) || []).map((m) => m.id)].filter(Boolean))];
  // Une troupe qui reçoit DEUX ordres dans le même tour n'en suit qu'un : celui qui la nomme seule passe avant celui de sa
  // bataille, et à rang égal le dernier écrit l'emporte. Sans cela elle marchait, tenait et tirait deux fois dans la même heure.
  // (outils/executer.mjs laisse ce cas à l'arbitre : « plusieurs ordres pour ce pion ».)
  // clausesDe : ce que les ordres de la troupe disent de faire « si… » (condition, arrêt) — celles de sa bataille comprises.
  const suivi = new Map(), clausesDe = {}, doubles = new Set();
  const directsParPion = new Map();
  for (const x of ordres) {
    if (!x?.o || x.o.message?.mission || estReorg(x.o)) continue;
    const collectif = !!(x.o.bataille && !x.o.reorganisation);
    if (!x.ancien && x.o.unite?.id) {
      const directs = directsParPion.get(x.o.unite.id) || [];
      directs.push(x.o);
      directsParPion.set(x.o.unite.id, directs);
    }
    for (const id of idsDe(x.o)) {
      if (x.ancien && suivi.has(id)) continue;                // un ordre neuf efface celui d'une heure passée, clauses comprises
      const texte = [x.o.condition, x.o.arret].filter((t) => String(t || '').trim()).join(' — ');
      if (texte && !(clausesDe[id] ||= []).includes(texte)) clausesDe[id].push(texte);
      if (x.ancien) continue;
      const deja = suivi.get(id);
      if (deja) doubles.add(id);
      if (!deja || !(collectif && !deja.collectif)) suivi.set(id, { x, collectif });
    }
  }
  // Plusieurs ordres directs peuvent décrire une séquence voulue (reconnaître, puis capturer) ou se contredire.
  // Ne la réduis pas silencieusement au dernier : expose ensemble horaires, buts et conditions à l'arbitre.
  // La sélection existante garde sa priorité : un ordre direct l'emporte toujours sur un ordre de bataille collectif.
  for (const [id, liste] of directsParPion) {
    const p = parId[id];
    if (!p || liste.length < 2) continue;
    const details = liste.map((o, i) => ({
      rang: i + 1,
      horaire: o.quand || 'immédiatement',
      but: o.but || o.lieu?.texte || o.lieu?.repere?.nom || o.lieu?.secteur?.nom || o.lieu?.secteur?.id || null,
      cible: o.cible?.nom || o.cible?.id || o.cible || null,
      ordre: o.verbe?.libelle || o.verbe?.id || null,
      condition: o.condition || null,
      arret: o.arret || null,
    }));
    const secteurs = [...new Set([p.secteur, ...liste.map((o) => o.lieu?.secteur?.id).filter((s) => carte.secteurs.some((q) => q.id === s))])];
    const motif = `${p.nom} reçoit ${liste.length} ordres directs. À l'arbitre d'établir la séquence et ses horaires, ou de constater qu'elle manque de temps : `
      + details.map((d) => `${d.rang}) ${d.horaire} ; but ${d.but || 'non précisé'} ; cible ${d.cible || 'aucune'} ; ordre ${d.ordre || 'non précisé'} ; condition ${d.condition || 'aucune'} ; arrêt ${d.arret || 'aucun'}`).join(' | ');
    ticket(0, 'interpretation', 'arbitre', secteurs, [id], motif, { ordres_directs: details });
    arretes.add(id);      // seul ce pion attend l'arbitrage ; les autres ordres du tour continuent
    noter(0, 'plusieurs ordres directs : attend le séquencement de l’arbitre', id, p.secteur);
  }
  const directsDoubles = new Set([...directsParPion].filter(([, liste]) => liste.length > 1).map(([id]) => id));
  for (const id of doubles) if (parId[id] && !directsDoubles.has(id)) noter(0, 'deux ordres ce tour : elle suit ' + (suivi.get(id).collectif ? 'le dernier reçu' : 'celui qui la nomme, plutôt que celui de sa bataille'), id, parId[id].secteur);
  // Un dragon dont l'ordre dit « n'engager qu'avec X » / « que si X vole avec vous » (X, un dragon de son camp) : si aucun
  // de ces compagnons n'est mené par son propre ordre là où il chasse, il n'engage pas — pas de rencontre à calculer.
  // Rend les noms des compagnons absents, ou null (pas de telle limite, ou un compagnon sera là).
  const compagnonsAbsents = (o, p, vise) => {
    const amis = vivants.filter((x) => x.id !== p.id && x.camp === p.camp && familleDe(types, x.type) === 'dragons' && plat(x.nom).length >= 4);
    const nommes = new Set();
    for (const s of [o.condition, o.arret].filter(Boolean).join('. ').split(/[.;]/).map(plat)) {
      if (!/engag|combat|affront|attaqu/.test(s) || !/\bqu'|\bque si\b|\bque\b.*\bavec\b|jamais seul|seulement (si|avec)/.test(s)) continue;
      for (const x of amis) if (s.includes(plat(x.nom))) nommes.add(x);
    }
    // de même quand l'ordre ne part qu'au moment où ce compagnon le rejoint (« quand X l'a rejoint », « dès que X vole avec lui »)
    if (!immediat(o.quand)) for (const s of String(o.quand).split(/[.;,]/).map(plat)) {
      if (!/rejoin|avec|aupres|cote|vole|en l'air|arrive/.test(s)) continue;
      for (const x of amis) if (s.includes(plat(x.nom))) nommes.add(x);
    }
    if (!nommes.size) return null;
    const ira = (x) => suivi.get(x.id)?.x?.o?.lieu?.secteur?.id || x.secteur;
    return [...nommes].some((x) => ira(x) === vise) ? null : [...nommes].map((x) => x.nom);
  };
  // Couvrir une colonne ou chasser un dragon sans cible désignée ne demande un calcul que s'il y a quelqu'un à rencontrer
  // là où il vole : une troupe, un engin ou un dragon adverse (pour la chasse, un dragon adverse), qui y est ou que son
  // ordre y mène.
  const aRencontrer = (p, vise, verbe) => vivants.some((x) => x.camp !== p.camp && x.camp !== 'peuple'
    && (verbe !== 'chasser-dragon' || familleDe(types, x.type) === 'dragons')
    && (x.secteur === vise || suivi.get(x.id)?.x?.o?.lieu?.secteur?.id === vise));
  const feux = [];       // les dragons qui portent le feu ou la peur sur un quartier : { minute, dragon, secteur }
  const attentes = [];   // les ordres qui n'attendent plus que l'ennemi dans un quartier : { id, secteur, camp, depart }
  const enAttente = new Set();      // les pions dont l'ordre attend son moment (rendu : `attendent`, pour que le suivi ne le fasse pas partir)
  // Un lieu donné loin de son repère (un kilomètre et plus) n'est pas dans le quartier nommé par la feuille, qui n'est que
  // le plus proche : on le dit, plutôt que de mettre le pion dans ce quartier.
  const loinDe = (o) => (o?.lieu?.repere?.distance_m >= 1000 && o.lieu.texte ? ` — vers « ${String(o.lieu.texte).slice(0, 120)} », loin du quartier nommé` : '');
  // UN ORDRE DE BATAILLE D'ASSAUT RANGE LA BATAILLE au lieu de l'empiler (la formation « assaut » de page/formation.js :
  // le génie et les plus lourds devant, les tireurs en couverture). Chaque troupe reçoit un rang d'après son type :
  //   tête           qui porte le bélier ou les échelles, le génie, l'infanterie lourde : elle monte, comme avant ;
  //   seconde vague  les légers et les levées : elles montent aussi, mais n'arrivent que cinq minutes après la tête ;
  //   couverture     les tireurs : ils s'arrêtent un quartier avant le but et couvrent par le tir au lieu de monter ;
  //   réserve        la cavalerie devant un mur (rempart, porte), et qui ne se bat pas (train, maçons… : mêlée 1 ou moins) : elle reste où elle est.
  // Sans personne pour la tête, la seconde vague la remplace ; sans personne pour monter, rien n'est rangé. Une troupe
  // qui a reçu son propre ordre le suit, comme toujours : c'est par là que le commandant fait l'exception.
  const RANGE_ASSAUT = new Set(['assaillir-rempart', 'assaillir-porte', 'contre-attaquer', 'faire-sortie']), rangsRendus = {};
  // L'AVANCE VERS L'ENNEMI. Un ordre de bataille d'avance (« avancer par l'artère », « contourner ») dont le but est un quartier
  // que l'ennemi tient se range comme un assaut : sans cela toute la bataille entrait en bloc, le train avec, et s'arrêtait
  // « au contact, sans ordre d'attaquer ». La tête et la seconde vague y vont pour se battre ; les tireurs couvrent ; le train
  // et les ouvriers restent où ils sont. Une troupe qui a son propre ordre le suit : c'est par là que le commandant l'empêche.
  const AVANCE = new Set(['avancer-artere', 'contourner']);
  // LE DÉCROCHAGE AU CONTACT (livret, chapitre 10). Une troupe qui reçoit CE TOUR l'ordre de s'en aller alors qu'une troupe
  // ennemie sous ordre d'assaut est à 100 m ne rompt pas gratuitement : test de moral (−1 si elle est déjà ébranlée) ; raté,
  // elle part en désordre et perd 5 %. Un engin ou une batterie ne s'emmène pas sous l'assaut : il reste sur place. Un repli
  // ordonné AVANT le contact est libre : on regarde où est l'ennemi quand l'ordre arrive, pas ensuite.
  const DECROCHE = new Set(['se-replier', 'se-porter', 'quitter-la-carte', 'mettre-surete']), DECROCHAGE_M = 100;
  const assaillants = new Set();
  for (const x of ordres) { const v = x?.o?.verbe?.id; if (x?.o && !x.o.verbe?.libre && (ASSAUT.has(v) || AVANCE.has(v)) && (x.ancien || immediat(x.o.quand))) for (const id of idsDe(x.o)) assaillants.add(id); }
  const assaillantPres = (p) => (verite.pions || []).find((q) => q && assaillants.has(q.id) && q.camp && q.camp !== p.camp && q.camp !== 'peuple' && q.effectif > 0 && !q.a_bord_de && !NOBEIT.includes(q.etat) && familleDe(types, q.type) === 'troupes'
    && ([p.x, p.y, q.x, q.y].every(Number.isFinite) ? Math.hypot(p.x - q.x, p.y - q.y) <= DECROCHAGE_M : q.secteur === p.secteur)) || null;
  const tenuParLEnnemi = (camp, sid) => !!sid && (verite.pions || []).some((q) => q && q.secteur === sid && q.camp && q.camp !== camp && q.camp !== 'peuple' && q.effectif > 0 && !q.a_bord_de && !NOBEIT.includes(q.etat) && familleDe(types, q.type) === 'troupes');
  const rangsDAssaut = (x) => {
    const o = x.o, dest = o.lieu?.secteur?.id;
    const premier = idsDe(o).map((id) => parId[id]).find(Boolean), avance = AVANCE.has(o.verbe?.id) && !!premier && dest !== premier.secteur && tenuParLEnnemi(premier.camp, dest);
    if (!o.bataille || o.reorganisation || o.verbe?.libre || !(RANGE_ASSAUT.has(o.verbe?.id) || avance) || !dest) return null;
    const membres = idsDe(o).map((id) => parId[id]).filter((p) => p && (x.ancien || suivi.get(p.id)?.x === x));
    if (membres.length < 2) return null;
    const R = {};
    for (const p of membres) {
      if (familleDe(types, p.type) !== 'troupes') continue;      // engins, personnes, dragons : leur ordre tel quel
      const f = ficheDe(types, p), F = familleFormation({ type: p.type }), tir = f.tir?.force || 0, melee = f.melee ?? 2;
      const MURS = new Set(['assaillir-rempart', 'assaillir-porte']);      // la cavalerie ne monte pas à un mur ; ailleurs, elle charge en tête
      const outil = (p.equipements || []).some((e) => /b[ée]lier|[ée]chelles/i.test(String(e)));
      R[p.id] = { rang: outil ? 'tête' : melee <= 1 && !tir ? 'réserve' : tir > 0 && (F === 'tir' || tir > melee) ? 'couverture' : F === 'cavalerie' && MURS.has(o.verbe?.id) ? 'réserve' : F === 'leger' || F === 'levee' ? 'seconde vague' : 'tête' };
    }
    const de = (rang) => membres.filter((p) => R[p.id]?.rang === rang);
    if (!de('tête').length) for (const p of de('seconde vague')) R[p.id].rang = 'tête';
    if (!de('tête').length) return null;
    if (avance) for (const p of membres) if (R[p.id]) R[p.id].avance = true;
    if (!x.ancien) {
      const duree = (p) => { const t = trajet(verite, carte, p, ficheDe(types, p), p.secteur, dest); return t === null ? null : t.length ? t[t.length - 1].minute : 0; };
      const tete = de('tête').map(duree).filter((n) => n !== null), apres = tete.length ? Math.max(...tete) + 5 : 0;
      for (const p of de('seconde vague')) { const d = duree(p); if (d !== null) R[p.id].retard = Math.max(0, Math.round(apres - d)); }
    }
    return R;
  };
  for (const x of ordres) {
    const { siege, o, ancien = false, depart = 0, du_tour = null } = x;      // depart : la minute où l'ordre parvient à la troupe (voix : 0 ; cavalier : son trajet)
    if (o?.message?.mission) continue;                       // un message au commandant n'est pas un ordre aux troupes
    // rattacher, détacher, dissoudre une bataille : la table le fait à la remise des feuilles, rien ne marche ni ne se juge,
    // et ce n'est pas un ordre qui prendrait la place de celui que la troupe a reçu
    if (estReorg(o)) { if (!ancien) noter(0, `réorganisation des batailles : ${o.verbe?.libelle || o.reorganisation?.action || 'reorganiser'}`, o.reorganisation?.troupe?.id || o.unite?.id || null, parId[o.reorganisation?.troupe?.id || o.unite?.id]?.secteur); continue; }
    const verbe = o.verbe?.id || 'autre', dest = o.lieu?.secteur?.id;
    const rangs = rangsDAssaut(x);
    for (const id of idsDe(o)) {
      const p = parId[id];
      if (!p || (ancien && ordreDe[id])) continue;
      if (!ancien && suivi.get(id)?.x !== x) continue;       // elle suit un autre ordre de ce tour
      const fam = familleDe(types, p.type), f = ficheDe(types, p);
      const intention = { siege, verbe, libelle: o.verbe?.libelle || verbe, libre: !!o.verbe?.libre || verbe === 'autre', cible: cibleDe(o), dest, point: Number.isFinite(o.lieu?.x) && Number.isFinite(o.lieu?.y) ? [o.lieu.x, o.lieu.y] : null, quand: o.quand || '', condition: o.condition || '', ancien, du_tour, texte: plat([o.lieu?.texte, o.lieu?.repere?.nom, o.lieu?.secteur?.nom, o.verbe?.libelle].filter((t) => typeof t === 'string').join(' ')) };
      ordreDe[id] = intention;
      const avecCible = intention.cible && parId[intention.cible] ? [intention.cible] : [];
      const aPied = fam === 'troupes' || fam === 'defenses' || fam === 'engins';
      // une troupe en déroute ou rendue n'obéit à aucun ordre (même règle que outils/executer.mjs) : elle ne marche ni ne tire
      if (aPied && NOBEIT.includes(p.etat)) { if (!ancien) { noter(0, `refus : la troupe est ${p.etat}, elle n'obéit pas`, id, p.secteur); refus.push({ pion: id, raison: `troupe ${p.etat}` }); } continue; }
      // un ordre qui attend un signal, une heure ou un fait ne s'exécute pas seul : « est-ce le moment ? » est une question à l'arbitre
      // un ordre qui attend une heure, un signal ou un fait : le moteur lit ce qu'il sait lire (horloge-rencontres.mjs,
      // declencheur). « Attend » ne demande aucun jugement ; seule une condition en phrases va à l'arbitre.
      let m0 = Math.max(0, Math.round(depart) || 0), anc = ancien, attend = false;
      if (!immediat(o.quand)) {
        const d = declencheur(o, { verite, moment, horizon, camp: p.camp, tour, ancien });
        if (d.etat === 'attend') {
          if (!ancien) noter(0, `attend : ${d.raison}`, id, p.secteur);
          if (d.ennemiDans) attentes.push({ id, secteur: d.ennemiDans, camp: p.camp, depart: ancien ? 0 : m0 });      // un ordre d'avant est déjà entre ses mains      // il part si l'ennemi y arrive dans l'heure
          enAttente.add(id);
          continue;
        }
        if (d.etat === 'maintenant' && d.deja) { /* parti à un tour d'avant : il se poursuit comme un ordre ancien */ }
        else if (d.etat === 'maintenant') { m0 = Math.max(m0, d.minute); anc = false; intention.ancien = false; }
        else {
          if (!ancien && aPied) ticket(0, 'declenchement', 'arbitre', [p.secteur, ...(dest && dest !== p.secteur ? [dest] : [])], [id, ...avecCible], `${p.nom} : ${intention.libelle} — « ${String(o.quand).slice(0, 60)} »`);
          else if (!ancien) noter(0, `attend : ${String(o.quand).slice(0, 40)}`, id, p.secteur);
          attend = true;      // l'ordre attend un moment que l'horloge ne sait pas lire : la personne ne part pas d'elle-même
          enAttente.add(id);
          if (aPied || ancien) continue;
        }
      }
      // son rang dans l'assaut de sa bataille (rangsDAssaut, plus haut)
      const rg = rangs?.[id] || null, enReserve = rg?.rang === 'réserve', enCouverture = rg?.rang === 'couverture';
      if (rg) { rangsRendus[id] = rg.rang; intention.rang = rg.rang; }
      // l'avance vers un quartier tenu : qui monte y va pour se battre (le tour où l'ordre part ; ensuite, la règle de reprise du combat)
      if (rg?.avance && !anc && (rg.rang === 'tête' || rg.rang === 'seconde vague')) { intention.verbe = 'contre-attaquer'; intention.avance_rangee = true; noter(m0, `avance de sa bataille vers un quartier tenu par l'ennemi : rangée comme un assaut, elle est en ${rg.rang} et attaque à l'arrivée`, id, p.secteur); }
      if (enReserve) { intention.verbe = 'tenir'; intention.dest = p.secteur; if (!anc) noter(m0, 'assaut de sa bataille : en réserve, elle reste où elle est', id, p.secteur); }
      if (enCouverture) { intention.verbe = 'couvrir'; if (!anc) noter(m0, 'assaut de sa bataille : en couverture, elle tire au lieu de monter', id, p.secteur); }
      if (!anc && !attend && aPied && !rg && DECROCHE.has(intention.verbe) && ((intention.dest && intention.dest !== p.secteur) || (intention.point && [p.x, p.y].every(Number.isFinite) && Math.hypot(intention.point[0] - p.x, intention.point[1] - p.y) > DECROCHAGE_M))) {
        const e = assaillantPres(p);
        if (e && fam !== 'troupes') { noter(m0, `décrochage au contact : ${e.nom} attaque à ${DECROCHAGE_M} m, un engin ne s'emmène pas — il reste sur place (à l'arbitre de dire s'il est pris ou mis hors d'usage)`, id, p.secteur); intention.verbe = 'tenir'; intention.dest = p.secteur; intention.point = null; intention.reste_au_contact = true; }
        else if (e) {
          // TOURNÉE (outils/encerclement.mjs) : toutes ses issues tenues, elle doit percer — 2d6 ≥ 7, sinon elle reste, encerclée
          const T = etatDeTournee({ verite, carte, types, p });
          if (T.tournee) {
            const jp = jetDePercee({ verite, types, p, nuit: !!moment && moment.heure > 14, rng: alea(`${tour}|percee|${id}`) });
            if (!jp.passe) { intention.verbe = 'tenir'; intention.dest = p.secteur; intention.point = null; intention.reste_au_contact = true; }
            ticket(m0, 'decrochage', 'moteur', [p.secteur], [id, e.id], `${p.nom}, tournée, tente de percer devant ${e.nom} (${intention.libelle})`, { pion: id, devant: e.id, percee: { ...jp, tenues: T.tenues } });
          } else ticket(m0, 'decrochage', 'moteur', [p.secteur], [id, e.id], `${p.nom} décroche au contact de ${e.nom} (${intention.libelle})`, { pion: id, devant: e.id });
        }
      }
      if (rg?.retard && !anc) { noter(m0, `assaut de sa bataille : seconde vague, elle part ${rg.retard} min après pour arriver derrière la tête`, id, p.secteur); m0 += rg.retard; }
      if (anc && ((intention.libre && !defautLibres) || !aPied)) continue;   // déjà interprété, déjà posé : rien de neuf
      if (intention.libre && defautLibres && aPied) {
        if (!anc) ticket(m0, 'interpretation', 'arbitre', [p.secteur], [id, ...avecCible], `${p.nom} : « ${intention.libelle} »`, { conditionnel: false, defaut: true });
        intention.verbe = verbeParDefaut(intention.libelle, { aTir: f.tir?.force > 0, cible: !!avecCible.length, dragons: vivants.filter((x) => x.taille).map((x) => x.nom) });
        intention.libre = false; intention.par_defaut = true;
      }
      // un ordre d'assaut d'une heure passée ne se relance pas tout seul : c'est la règle de reprise du combat qui en décide
      if (anc && ASSAUT.has(intention.verbe)) continue;
      // LA FURTIVITÉ : une troupe cachée dont l'ordre la fait partir ou arriver à 100 m d'une troupe ennemie. Ce jet-là était
      // improvisé par l'arbitre, d'un barème à l'autre : c'est une question, avec la commande qui le jette (resoudre.mjs furtif).
      // … et une troupe DISCRÈTE de nuit (coupe-jarrets, éclaireurs) : des sentinelles n'ont pas besoin d'ordre pour l'entendre.
      const discreteDeNuit = !!f.discret;      // de jour aussi : la nuit n'est qu'un bonus du jet
      if ((p.cache || discreteDeNuit) && !anc && fam !== 'dragons' && fam !== 'navires' && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        const but = Number.isFinite(o.lieu?.x) && Number.isFinite(o.lieu?.y) ? [o.lieu.x, o.lieu.y] : null;
        if ((dest && dest !== p.secteur) || (but && Math.hypot(but[0] - p.x, but[1] - p.y) > 30)) {
          const pres = (pt) => vivants.filter((q) => q.camp !== p.camp && q.camp !== 'peuple' && q.effectif > 0 && familleDe(types, q.type) === 'troupes' && Number.isFinite(q.x) && Number.isFinite(q.y))
            .map((q) => ({ q, d: Math.hypot(q.x - pt[0], q.y - pt[1]) }))
            .filter((x) => x.d <= 100 && (!murEntre(x.q, p) || (p.repere_au_tour === tour && p.repere_par === x.q.camp && p.repere_de === x.q.id)))
            .sort((u, w) => u.d - w.d)[0];
          const auDepart = pres([p.x, p.y]), aLArrivee = !auDepart && but ? pres(but) : null, vu = auDepart || aLArrivee;
          if (vu) ticket(m0, 'interpretation', 'arbitre', [p.secteur], [id, vu.q.id], `${p.nom} est ${p.cache ? 'CACHÉ' : 'une troupe DISCRÈTE'} et son ordre (« ${intention.libelle} ») le fait ${auDepart ? 'sortir de sa cache' : 'passer'} à ${Math.round(vu.d)} m de ${vu.q.nom}. Ne décide pas à la main s'il est vu : node outils/resoudre.mjs furtif --pion ${id} --contre ${vu.q.id} --pour ${auDepart ? 'sortir' : 'passer'}  (ajoute --torches ou --fouille si l'adversaire en a ou en fait ; 8+ il reste caché, raté il perd sa cache et l'adversaire a l'initiative).`, { conditionnel: false });
        }
      }
      if (fam === 'dragons') {
        const cibleZoneExplicite = (o.cible?.genre === 'lieu' && o.cible?.sorte === 'secteur')
          || /\bfrappe de zone\b/i.test([o.verbe?.libelle, o.but, o.condition].filter(Boolean).join(' '));
        const actionAvecCible = verbe === 'bruler-point' || verbe === 'supprimer-defense';
        const cibleAttendue = avecCible.length ? parId[avecCible[0]] : null;
        const cibleEpuisee = cibleAttendue && ((cibleAttendue.effectif != null && cibleAttendue.effectif <= 0)
          || (cibleAttendue.engins != null && cibleAttendue.engins <= 0) || cibleAttendue.etat === 'en déroute');
        const cibleHorsObjectif = cibleAttendue && dest && cibleAttendue.secteur !== dest;
        const cibleIndisponible = actionAvecCible && (!avecCible.length || !cibleAttendue || cibleAttendue.camp === p.camp || cibleEpuisee || cibleHorsObjectif);
        const cibleAArbitrer = cibleIndisponible && (verbe === 'supprimer-defense' || !cibleZoneExplicite);
        const seulAvec = !intention.libre && verbe === 'chasser-dragon' ? compagnonsAbsents(o, p, dest || p.secteur) : null;
        if (!intention.libre && verbe === 'reconnaitre' && !dragonsTraces.has(id)) {
          const secteursVol = [...new Set([p.secteur, dest].filter(Boolean))];
          arretes.add(id);
          ticket(m0, 'reconnaissance-dragon', 'arbitre', secteursVol, [id], `${p.nom} reçoit « ${intention.libelle} », mais aucun vol n'est tracé pour ce tour. ARRÊT : avant toute observation ou tout tir, choisis et trace ses points de route avec l'altitude de chaque tronçon : approche haute, passe basse brève sur la zone à reconnaître, puis retour haut vers son point de départ. Calcule et enregistre le vol par « node outils/vol.mjs calculer --camp ${p.camp} --dragon ${id} --points \"x,y ...\" --altitudes haut,bas,haut --ecrire », puis applique-le avec « node outils/vol.mjs appliquer --dragon ${id} ». Le calcul du vol accordera alors seulement les observations, les tirs à portée et leurs conséquences. Sans route enregistrée, n'accorde ni observation ni tir.`, { dragon: id, verbe: 'reconnaitre' });
          noter(m0, `${p.nom} attend la route de reconnaissance et ses altitudes`, id, p.secteur);
        }
        else if (verbe === 'couvrir') {
          const secteursCouverture = [...new Set([p.secteur, dest].filter(Boolean))];
          ticket(m0, 'interpretation', 'arbitre', secteursCouverture, [id, ...avecCible], `${p.nom} reçoit « ${intention.libelle} »${loinDe(o)}. Même sans ennemi présent, arbitre cette couverture aérienne : décide si le dragon décolle, quelle zone il surveille et où et quand il revient. Ne lance aucun combat, tir, intimidation ou interception par défaut ; ne révèle que ce qui est effectivement visible. La couverture n'accorde pas automatiquement la maîtrise du ciel.`, { conditionnel: false, dragon: id, verbe: 'couvrir', couverture_aerienne: true });
          noter(m0, `${p.nom} attend l'arbitrage de sa couverture aérienne`, id, dest || p.secteur);
        }
        else if (intention.libre) ticket(m0, 'interpretation', 'arbitre', [dest || p.secteur], [id, ...avecCible], `${p.nom} : « ${intention.libelle} »`, { conditionnel: false });
        else if (seulAvec) noter(m0, `dragon : ${intention.libelle} — n'engage qu'avec ${seulAvec.join(', ')}, que son ordre ne mène pas là : pas de rencontre`, id, dest || p.secteur);
        else if (SANS_FEU.has(verbe) && !avecCible.length && !aRencontrer(p, dest || p.secteur, verbe)) noter(m0, `dragon : ${intention.libelle} — personne à rencontrer là : rien à calculer${loinDe(o)}`, id, dest || p.secteur);
        else if (DRAGON_BAS.has(verbe) && attend) {
          // SON ORDRE ATTEND UN MOMENT que l'horloge ne sait pas lire (« quand le bélier frappe ») : elle ne le jouera pas. Rangé
          // parmi « ce que le moteur calcule seul », il était raconté aux deux camps et jamais résolu. C'est une question à
          // l'arbitre, avec la commande à lancer si le moment est venu.
          const sdr = (avecCible.length && parId[avecCible[0]]?.secteur) || dest || p.secteur;
          const verifierCible = cibleAArbitrer ? ` Si le moment est venu, vérifie la cible préférée (${cibleAttendue?.nom || 'aucune cible nommée'}) et l'objectif écrit : choisis une cible ennemie visible du même rôle si elle remplit le même but, sinon annule et fais rompre le dragon. Un nom exact ne prime pas sur le rôle ; une cible d'un autre rôle ne lui est pas substituable.` : '';
          ticket(m0, 'declenchement', 'arbitre', [sdr], [id, ...avecCible], `${p.nom} : ${intention.libelle} — son ordre ATTEND SON MOMENT (« ${String(o.quand || o.condition || '').replace(/\s+/g, ' ').slice(0, 90)} ») : l'horloge ne le jouera PAS seule. Est-ce le moment ce tour ?${verifierCible} Si non, dis-le dans ton journal${loinDe(o)}`, { dragon: id, verbe });
        }
        else if (cibleAArbitrer) {
          const point = intention.point?.map(Math.round).join(', '), secteur = dest || p.secteur;
          const prefere = cibleAttendue ? `${cibleAttendue.nom} (${cibleAttendue.id})` : 'aucune cible désignée';
          ticket(m0, 'cible-dragon', 'arbitre', [secteur], [id, ...avecCible], `${p.nom} reçoit « ${intention.libelle} » vers ${point ? `le point ${point}` : secteur}. Cible préférée : ${prefere}. But de l'ordre : « ${String(o.but || '').slice(0, 300)} ». Conditions : « ${String(o.condition || '').slice(0, 300)} ». ARRÊT avant l'action : interprète le but comme un effet tactique et la cible comme un rôle, pas comme un nom exact. Si le but est de faire taire les tireurs du rempart, des archers visibles au même objectif peuvent remplacer des arbalétriers absents ; désigne leur pion et consigne la substitution. Un but visant le train de vivres n'autorise pas à choisir une troupe à sa place. N'emploie qu'une cible ennemie effectivement visible, du rôle utile et dans la zone visée ; respecte les exclusions (amis, civils, mêlée, axe, zone interdite). Si aucune cible compatible n'est visible, annule l'action et fais rompre le dragon. L'absence de cible ne devient jamais un incendie de secteur : une frappe de zone doit être explicite.`, { dragon: id, verbe, ...(point ? { point: intention.point } : {}), cible_absente: !avecCible.length, ...(avecCible.length ? { cible_attendue: avecCible[0] } : {}) });
          noter(m0, `${p.nom} attend la vérification de sa cible et de son objectif`, id, secteur);
        }
        else if (DRAGON_BAS.has(verbe)) {
          ticket(m0, 'dragon', 'moteur', [dest || p.secteur], [id, ...avecCible], `${p.nom} : ${intention.libelle}${loinDe(o)}`, { dragon: id, verbe, ...(o.dragon_libre ? { dragon_libre: true } : {}), cible: avecCible[0] || null, vise: (avecCible.length && parId[avecCible[0]]?.secteur) || dest || p.secteur, attend: !!attend, frappe_zone: verbe === 'bruler-point' && cibleZoneExplicite, ...(Number.isFinite(o.lieu?.x) && Number.isFinite(o.lieu?.y) ? { point: [o.lieu.x, o.lieu.y] } : {}) });
          if (DRAGON_FEU.has(verbe) && !attend) feux.push({ minute: m0, dragon: id, verbe, secteur: (avecCible.length && parId[avecCible[0]].secteur) || dest || p.secteur });
        }
        else noter(m0, `dragon : ${intention.libelle}${loinDe(o)}`, id, dest || p.secteur);
        continue;
      }
      // un navire qui tient, reste ou se cache là où il est déjà : rien à calculer, donc pas de rencontre pour le moteur
      if (fam === 'navires' && TRANQUILLE.has(verbe) && !intention.libre && (!dest || dest === p.secteur) && !avecCible.length) { noter(m0, `navire : ${intention.libelle}, reste où il est`, id, p.secteur); continue; }
      // de même pour le blocus : une flotte qui bloque la rade où elle se trouve déjà, sans cible et sans navire ennemi dans ces eaux,
      // ne fait que rester ; la question ne revient que si un navire ennemi y paraît, ou si elle doit s'y rendre
      if (fam === 'navires' && verbe === 'bloquer-rade' && !intention.libre && (!dest || dest === p.secteur) && !avecCible.length && !presents(p.secteur, p.camp).some((x) => x.camp !== 'peuple' && familleDe(types, x.type) === 'navires')) { noter(m0, `navire : ${intention.libelle}, déjà sur place et sans navire ennemi`, id, p.secteur); continue; }
      if (fam === 'navires') { ticket(m0, 'navire', intention.libre ? 'arbitre' : 'moteur', [dest || p.secteur], [id], `${p.nom} : ${intention.libelle}`); continue; }
      if (COURRIER.has(verbe)) { noter(m0, `courrier : ${intention.libelle}`, id, p.secteur); continue; }
      if (fam === 'personnes' || fam === 'reseaux' || PERSONNE.has(verbe)) {
        // une personne qui reste, se cache ou se met en sûreté, loin de tout ennemi : rien à juger
        if (TRANQUILLE.has(verbe) && !intention.libre && (!dest || dest === p.secteur) && !avecCible.length && !presents(p.secteur, p.camp).some((x) => x.camp !== 'peuple' && enEtat(types, x))) { noter(m0, `personne : ${intention.libelle}, loin de tout ennemi`, id, p.secteur); continue; }
        // fuir la ville par une sortie libre (même règle que outils/executer.mjs, fuir) : aucun ennemi ici, ni sur le chemin, ni dehors, porte non fermée
        let chemin = null;      // pourquoi la personne ne s'y rend pas seule (dit à l'arbitre)
        // fuir est permis à tout moment, mais pas avant que les préparatifs soient faits (outils/alarme.mjs)
        if (verbe === 'fuir' && fam === 'personnes' && !intention.libre && Number.isFinite(tour)) {
          const tp = Math.min(p.pret_au_tour ?? Infinity, tourPretAFuir(verite, p, tour));
          if (tp > tour) { noter(m0, `refus : ${p.nom} ne sera prêt à fuir qu'au tour ${tp} (préparatifs)`, id, p.secteur); refus.push({ pion: id, raison: `pas prêt à fuir avant le tour ${tp} (préparatifs)` }); continue; }
        }
        if (verbe === 'fuir' && !intention.libre && !avecCible.length) {
          const hostile = (sec) => presents(sec, p.camp).some((x) => x.camp !== 'peuple' && enEtat(types, x));
          const dehors = [...new Set(Object.values(verite.portes || {}).map((x) => x.dehors).filter(Boolean))];
          // une fuite VERS un lieu nommé que nul chemin à pied n'atteint (au-delà de l'eau) n'est pas une sortie libre :
          // elle demande une barque, et qui la passe ou non est un jugement
          const parEau = !!(dest && dest !== p.secteur && !p.a_bord_de && trajet(verite, carte, p, f, p.secteur, dest) === null);
          if (parEau) chemin = 'aucun chemin à pied vers le lieu de la fuite : il faut une barque';
          const libre = !parEau && !dehors.includes(p.secteur) && !hostile(p.secteur) && dehors.some((sortie) => { const t = trajet(verite, carte, p, f, p.secteur, sortie); return t && t.length && t.every((e) => !porteFermee(verite, e.lien) && !hostile(e.secteur)); });
          if (libre) { noter(m0, 'personne : fuit la ville par une sortie libre', id, p.secteur); continue; }
        }
        // une personne qui va tenir, se cacher ou se mettre en sûreté AILLEURS, par un chemin sans ennemi ni porte fermée : elle s'y rend, rien à juger
        if (TRANQUILLE.has(verbe) && !intention.libre && dest && dest !== p.secteur && !avecCible.length && !attend && o.verbe?.lu_par !== 'défaut') {      // une lecture par défaut ne fait marcher personne
          const hostile = (sec) => presents(sec, p.camp).some((x) => x.camp !== 'peuple' && enEtat(types, x));
          const t = p.a_bord_de || hostile(p.secteur) ? null : trajet(verite, carte, p, f, p.secteur, dest);
          // une porte fermée s'ouvre pour une personne du camp qui tient le quartier intérieur, s'il n'y a d'ennemi ni dedans ni dehors
          const passe = (e) => { const cle = porteFermee(verite, e.lien); if (!cle) return true; const x = verite.portes[cle]; return !x.muree && verite.secteurs?.[x.dedans]?.tenu_par === p.camp && !hostile(x.dedans) && !hostile(x.dehors); };
          chemin = p.a_bord_de ? 'à bord' : hostile(p.secteur) ? 'ennemi sur place' : !t ? 'aucun chemin' : t.some((e) => !passe(e)) ? 'porte fermée' : t.some((e) => hostile(e.secteur)) ? 'ennemi sur le chemin' : null;
          if (!p.a_bord_de && !hostile(p.secteur) && t === null) { noter(m0, `refus : aucun chemin vers ${dest}, la personne reste où elle est`, id, p.secteur); refus.push({ pion: id, raison: `aucun chemin vers ${dest}` }); continue; }
          if (t && t.length && t.every((e) => passe(e) && !hostile(e.secteur))) { noter(m0 + t[t.length - 1].minute, `personne : ${intention.libelle}, arrivée par un chemin libre`, id, dest); ou[id] = dest; continue; }
        }
        ticket(m0, 'personne', 'arbitre', [p.secteur, ...(dest && dest !== p.secteur ? [dest] : [])], [id, ...avecCible], `${p.nom} : ${intention.libelle}`, { verbe, libre: intention.libre, famille: fam, bouge: !!(dest && dest !== p.secteur), ennemi_ici: presents(p.secteur, p.camp).some((x) => x.camp !== 'peuple' && enEtat(types, x)), vise: avecCible.length > 0, camp: p.camp, ...(chemin ? { chemin } : {}) }); continue;
      }
      // une troupe à bord, rendue, en déroute ne marche pas ; une troupe qui tire le fait d'où elle est
      const marche = !enReserve && !intention.reste_au_contact && dest && dest !== p.secteur && !TIR.has(verbe) && !RETIENT_TIR.has(verbe) && verbe !== 'bombarder' && !p.a_bord_de && !anc;
      const t = marche ? trajet(verite, carte, p, f, p.secteur, dest) : [];
      if (t === null) { noter(m0, `refus : aucun chemin vers ${dest}, la troupe reste où elle est`, id, p.secteur); refus.push({ pion: id, raison: `aucun chemin vers ${dest}` }); continue; }
      // en couverture : elle s'arrête un quartier avant le but, d'où elle tire (la portée du tir : ce quartier ou un voisin)
      const tc = enCouverture && t.length ? t.slice(0, -1) : t;
      if (enCouverture) intention.dest = tc.length ? tc[tc.length - 1].secteur : p.secteur;
      if (!tc.length) pas.push({ minute: m0, pion: id, secteur: p.secteur, sur_place: true, dernier: true, intention });
      tc.forEach((e, i) => pas.push({ minute: m0 + e.minute, pion: id, secteur: e.secteur, de: e.de, lien: e.lien, dernier: i === tc.length - 1, intention, debut: m0 }));
    }
  }
  // Une marche commencée à un tour d'avant se poursuit (verite.pions[].en_marche, posé par outils/executer.mjs), et un
  // ordre porté de loin prend effet ce tour (verite.ordres_differes) — tant que la troupe n'a pas reçu d'ordre neuf.
  {
    const suite = (id, vers, quoi) => {
      const p = parId[id];
      if (!p || !vers || vers === p.secteur || p.a_bord_de || NOBEIT.includes(p.etat) || (ordreDe[id] && !ordreDe[id].ancien) || pas.some((x) => x.pion === id && !x.intention?.ancien)) return;
      const fam = familleDe(types, p.type);
      if (!(fam === 'troupes' || fam === 'engins' || fam === 'soutiens')) return;
      const t = trajet(verite, carte, p, ficheDe(types, p), p.secteur, vers);
      if (!t || !t.length) return;
      const intention = { siege: null, verbe: 'se-porter', libelle: quoi, libre: false, cible: null, dest: vers, ancien: false };
      ordreDe[id] = intention;
      for (let i = pas.length - 1; i >= 0; i--) if (pas[i].pion === id) pas.splice(i, 1);      // l'ordre ancien qu'elle tenait sur place cède à la marche
      noter(0, quoi, id, p.secteur);
      t.forEach((e, i) => pas.push({ minute: e.minute, pion: id, secteur: e.secteur, de: e.de, lien: e.lien, dernier: i === t.length - 1, intention, debut: 0 }));
    };
    for (const d of verite.ordres_differes || []) if (d && (d.tour == null || tour == null || d.tour === tour)) suite(d.pion, d.but?.vers, 'reçoit un ordre parti au tour d’avant');
    for (const p of vivants) if (p.en_marche?.vers) suite(p.id, p.en_marche.vers, 'poursuit sa marche');
  }
  // un combat déjà engagé ne reprend de lui-même que si l'assaillant n'a pas été repoussé et n'a pas d'ordre contraire
  for (const [cle, c] of Object.entries(verite.combats || {})) {
    if (!c || typeof c !== 'object') continue;
    const s = secteurDuCombat(cle, c, verite, types);
    if (!s) { ticket(0, 'bizarre', 'arbitre', [], [], `combat « ${cle} » : quartier introuvable`); continue; }
    // Au passage, une ligne peut rester au débouché d'une porte depuis l'un ou l'autre côté ; elle ne
    // participe à la reprise que si sa position est encore dans le secteur du combat ou près de ce passage.
    const auPassageDuCombat = (p) => {
      const secteurPion = ou[p.id] || p.secteur;
      if (secteurPion === s) return true;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
      return (carte.portes || []).some((porte) => ((porte.dedans === s && porte.dehors === secteurPion) || (porte.dehors === s && porte.dedans === secteurPion))
        && Number.isFinite(porte.x) && Number.isFinite(porte.y) && Math.hypot(p.x - porte.x, p.y - porte.y) <= 100);
    };
    const candidats = c.attaquants
      ? c.attaquants.map((id) => parId[id]).filter(Boolean)
      : presents(s).filter((p) => p.camp === c.attaquant);
    const att = candidats.filter((p) => p.camp === c.attaquant && enEtat(types, p) && auPassageDuCombat(p));
    const defenseursCandidats = c.defenseurs
      ? c.defenseurs.map((id) => parId[id]).filter((p) => p && enEtat(types, p))
      : presents(s, c.attaquant).filter((p) => p.camp !== 'peuple' && enEtat(types, p));
    const def = defenseursCandidats.filter(auPassageDuCombat).map((p) => p.id);
    if (!def.length) { noter(0, `combat « ${cle} » : contact rompu, aucun défenseur n'est encore au passage`, null, s); continue; }
    // l'ordre qui commande la troupe : celui de ce tour, ou celui d'un tour passé qu'elle poursuit (à elle ou à sa bataille)
    const r = repriseDuCombat({ c, tour, attaquantsSurPlace: att, ordreDe: (id) => (ordreDe[id] && !ordreDe[id].ancien ? ordreDe[id] : null), ordreSuivi: (id) => ordreDe[id] || null });
    if (r.verdict === 'a-juger') { ticket(0, 'interpretation', 'arbitre', [s], r.pions, `combat « ${cle} » : ${r.raison}`); continue; }
    if (r.verdict !== 'combat') { noter(0, `combat « ${cle} » : ${r.raison}`, null, s); continue; }
    ticket(0, 'combat', 'moteur', [s], [...r.attaquants, ...def], `combat en cours à « ${cle} » : ${r.raison}`, { attaquants: r.attaquants, defenseurs: def, cle, reprise: true });
  }

  // 2. le temps passe : on traite les pas dans l'ordre des minutes
  pas.sort((a, b) => a.minute - b.minute);
  // Un ordre qui n'attendait que l'ennemi dans un quartier part à la minute où l'ennemi y arrive : un dragon y agit, une
  // troupe se met en marche (ses pas sont rangés dans la file à leur minute). Une personne ou un ordre en phrases : la note.
  const partir = (a, m, k) => {
    a.parti = true; enAttente.delete(a.id);
    const p = parId[a.id], I = ordreDe[a.id], fam = familleDe(types, p.type);
    if (!I) return;
    I.ancien = false;
    m = Math.max(Math.round(m), a.depart || 0);
    noter(m, `son ordre part : l'ennemi est arrivé à ${a.secteur}`, a.id, ou[a.id]);
    if (fam === 'dragons') {
      if (I.libre || !DRAGON_BAS.has(I.verbe)) return;
      const vise = (I.cible && parId[I.cible]?.secteur) || I.dest || p.secteur;
      ticket(m, 'dragon', 'moteur', [vise], [a.id, ...(I.cible && parId[I.cible] ? [I.cible] : [])], `${p.nom} : ${I.libelle} — l'ennemi est arrivé à ${a.secteur}`, { dragon: a.id, verbe: I.verbe, cible: I.cible && parId[I.cible] ? I.cible : null, vise, attend: false });
      if (DRAGON_FEU.has(I.verbe)) feux.push({ minute: m, dragon: a.id, verbe: I.verbe, secteur: vise });
      return;
    }
    if (I.libre || !['troupes', 'defenses', 'engins'].includes(fam)) return;
    const t = I.dest && I.dest !== ou[a.id] && !TIR.has(I.verbe) && !RETIENT_TIR.has(I.verbe) && !p.a_bord_de ? trajet(verite, carte, p, ficheDe(types, p), ou[a.id], I.dest) : [];
    if (t === null) return;
    const neufs = t.length ? t.map((x, i) => ({ minute: m + x.minute, pion: a.id, secteur: x.secteur, de: x.de, lien: x.lien, dernier: i === t.length - 1, intention: I, debut: m }))
      : [{ minute: m, pion: a.id, secteur: ou[a.id], sur_place: true, dernier: true, intention: I }];
    for (const n of neufs) { let j = k + 1; while (j < pas.length && pas[j].minute <= n.minute) j++; pas.splice(j, 0, n); }
  };
  // L'APPROCHE D'UN DRAGON POSÉ ENNEMI (prompts/mj.md, « l'approche discrète d'un dragon posé ») : une troupe au sol qui, en
  // marchant, entre à 250 m ou moins d'un dragon adverse posé s'arrête au point où elle franchit les 250 m (dans le quartier
  // d'où elle vient, ou dans celui où elle entre si le point en est plus près et que ni le dragon ni l'ennemi n'y sont) ;
  // l'arbitre fait le jet. Seulement si elle va à lui : destination dans son quartier ou à 250 m de lui, ou lui pour cible —
  // passer à côté ne compte pas. Déjà à 250 m quand sa marche vers lui commence : la question au départ, sans avancer.
  // Une troupe dont l'ordre est de tirer sur ce dragon, à plus de 250 m, de même. Une fois par couple
  // troupe-dragon et par tour (dejaVu). Rien sans coordonnées (ni x, y, ni centre de quartier) : pas de distance, pas de question.
  const RAYON_APPROCHE = 250;
  const RAISON_APPROCHE = 'approche d\'un dragon posé ennemi — règle « l\'approche discrète d\'un dragon posé » de prompts/mj.md';
  const RESTE_POSE = new Set(['se-poser', 'se-reposer', 'rester', 'tenir', 'garder']);
  const centreDe = (s) => carte.secteurs?.find((x) => x.id === s)?.centre || null;
  const pointDe = (x) => (Number.isFinite(x.x) && Number.isFinite(x.y) ? [x.x, x.y] : centreDe(x.secteur));
  const piedDePorte = (nom) => { const p = (carte.portes || []).find((x) => x.nom === nom || x.id === nom); return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null; };
  // posé : pas « vol » dans sa posture (même lecture que outils/vues.mjs), et pas d'ordre neuf qui le fait partir ce tour
  const sEnvole = (d) => { const I = ordreDe[d.id]; if (!I || I.ancien) return false; if (I.dest && I.dest !== d.secteur) return true; return !I.libre && !RESTE_POSE.has(I.verbe); };
  const cleApproche = (id, d) => ({ par: 'arbitre', type: 'approche-dragon', pions: [id], secteurs: [d.secteur], verbe: `approche:${d.id}` });
  const auxPrises = (id, did) => tickets.some((t) => t.type !== 'approche-dragon' && t.pions.includes(id) && t.pions.includes(did))
    || Object.values(verite.combats || {}).some((c) => { const l = c && typeof c === 'object' ? [...(c.attaquants || []), ...(c.defenseurs || [])] : []; return l.includes(id) && l.includes(did); });
  const dragonsPosesFace = (p) => (familleDe(types, p.type) !== 'troupes' || p.camp === 'peuple' || !enEtat(types, p)) ? []
    : vivants.filter((d) => d.camp !== p.camp && d.camp !== 'peuple' && familleDe(types, d.type) === 'dragons' && !/vol/.test(d.posture || '') && !sEnvole(d)
      && pointDe(d) && !auxPrises(p.id, d.id) && !(dejaVu && dejaVu(cleApproche(p.id, d))));
  // la plus petite fraction du segment A→B où il entre dans le cercle (D, R) ; null s'il n'y entre pas, ou s'il y est déjà en A
  const franchit = (A, B, D, R) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], fx = A[0] - D[0], fy = A[1] - D[1], c = fx * fx + fy * fy - R * R, a = dx * dx + dy * dy;
    if (c <= 0 || !a) return null;
    const b = 2 * (fx * dx + fy * dy), disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    return t >= 0 && t <= 1 ? t : null;
  };
  const approcher = (minute, p, d, I, plus) => ticket(minute, 'approche-dragon', 'arbitre', [d.secteur, ou[p.id]], [p.id, d.id],
    `${p.nom} : ${I.libelle} — à ${RAYON_APPROCHE} m de ${d.nom}, dragon ennemi posé : ${RAISON_APPROCHE}`, { verbe: `approche:${d.id}`, dragon: d.id, raison: RAISON_APPROCHE, distance_m: RAYON_APPROCHE, ...plus });
  // OUVRIR UNE PORTE AUX SIENS (verbe « ouvrir-porte », livret chapitre 8). La troupe qui tient la porte l'ouvre du dedans,
  // cinq minutes après y être : les siens passent (débit compté), l'ennemi qui s'y présente pendant qu'elle est ouverte est
  // une question à l'arbitre, et elle se referme d'office quand le dernier ami est passé. Jamais si l'ennemi est en vue :
  // la question va alors à l'arbitre et la porte reste fermée. `ouvertures` : porte → { de, camp, par, libre_a, jusqu, passes }.
  const porteDuLien = (lien) => (lien?.par !== 'porte' ? null : (Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(lien.de) && [x.dedans, x.dehors].includes(lien.vers)) || [null])[0]);
  const etatPorte = (cle) => { const x = verite.portes?.[cle]; return x ? { dedans: x.dedans || null, dehors: x.dehors || null, etat: x.etat || null, muree: !!x.muree, points: Number(x.points) || 0 } : null; };
  const etatsPortes = (cles) => Object.fromEntries([...cles].sort().map((cle) => [cle, etatPorte(cle)]));
  const ordrePorte = (I) => JSON.stringify({ verbe: I?.verbe || null, libelle: I?.libelle || null, cible: I?.cible || null, dest: I?.dest || null, point: I?.point || null, texte: I?.texte || null, ancien: !!I?.ancien, du_tour: I?.du_tour ?? null });
  const menaceLocalePorte = (cle, camp) => {
    const x = verite.portes?.[cle]; if (!x) return [];
    return vivants.filter((q) => q.camp !== camp && q.camp !== 'peuple' && enEtat(types, q) && [x.dedans, x.dehors].includes(ou[q.id] || q.secteur)).map((q) => q.id).sort();
  };
  const ouvertures = {};
  // une porte restée ouverte aux siens à la fin du morceau d'avant (verite.portes[..].ouverte) : elle l'est encore à la minute 0
  for (const [cle, x] of Object.entries(verite.portes || {})) if (x?.etat === 'ouverte' && x.ouverte?.camp) ouvertures[cle] = { de: 0, camp: x.ouverte.camp, par: x.ouverte.par || null, libre_a: 0, jusqu: OUVERTURE.attente_min, passes: [], suite: true, alerte: false };
  for (const [id, I] of Object.entries(ordreDe)) {
    if (I.verbe !== 'ouvrir-porte' || I.libre || I.ancien) continue;
    const p = parId[id], fin = pas.find((x) => x.pion === id && x.dernier);
    if (!p || !fin || !['troupes', 'defenses', 'engins', 'soutiens'].includes(familleDe(types, p.type)) || !enEtat(types, p)) continue;
    const s = fin.secteur, m = Math.round(fin.minute) + OUVERTURE.delai_min;
    let cand = Object.entries(verite.portes || {}).filter(([, x]) => x && [x.dedans, x.dehors].includes(s));
    if (cand.length > 1) { const dites = cand.filter(([k, x]) => { const n = plat(x.nom || k).replace(/^(la|le|les) /, ''); return n && (I.texte || '').includes(n); }); if (dites.length) cand = dites; }
    if (!cand.length) { noter(m, 'refus : aucune porte à ouvrir dans ce quartier', id, s); refus.push({ pion: id, raison: 'aucune porte à ouvrir dans ce quartier' }); continue; }
    if (cand.length > 1) {
      const portes = cand.map(([k]) => k).sort(), menace = [...new Set(portes.flatMap((k) => menaceLocalePorte(k, p.camp)))].sort();
      ticket(m, 'porte', 'arbitre', [s], [id], `${p.nom} : ${I.libelle} — plusieurs portes ici (${portes.join(', ')}) : laquelle ouvre-t-elle ?`, { moyen: 'ouverture', portes_candidats: portes, portes_etats: etatsPortes(portes), menace_locale: menace, ordre: ordrePorte(I) });
      continue;
    }
    const [cle, x] = cand[0];
    if (ouvertures[cle]) { noter(m, `${cle} est déjà ouverte aux siens`, id, s); continue; }
    if (x.muree) { noter(m, `refus : ${cle} est murée, elle ne s'ouvre pas`, id, s); refus.push({ pion: id, raison: `${cle} est murée` }); continue; }
    if (!(x.points > 0) || x.etat !== 'fermee') { noter(m, `${cle} n'est pas fermée : rien à ouvrir`, id, s); continue; }
    if (s !== x.dedans && verite.secteurs?.[x.dedans]?.tenu_par !== p.camp) { noter(m, `refus : ${cle} ne s'ouvre que du dedans, ou si les siens tiennent le quartier intérieur`, id, s); refus.push({ pion: id, raison: `${cle} ne s'ouvre que du dedans` }); continue; }
    // la clause de reconnaissance : un ennemi en état dans l'un des deux quartiers de la porte, ou à 300 m de la troupe qui ouvre
    const ici = fin.sur_place ? pointDe(p) : centreDe(s);
    const enVue = vivants.filter((q) => q.camp !== p.camp && q.camp !== 'peuple' && enEtat(types, q)
      && ([x.dedans, x.dehors].includes(ou[q.id]) || (ici && Number.isFinite(q.x) && Number.isFinite(q.y) && Math.hypot(q.x - ici[0], q.y - ici[1]) <= OUVERTURE.rayon_ennemi_m)));
    if (enVue.length) {
      ticket(m, 'porte', 'arbitre', [x.dedans, x.dehors], [id], `${p.nom} : ${I.libelle} — ${cle} : l'ennemi est en vue (${enVue.slice(0, 3).map((q) => q.nom).join(', ')}${enVue.length > 3 ? '…' : ''}) ; la porte reste fermée, sauf décision de l'arbitre`, { porte: cle, porte_etat: etatPorte(cle), moyen: 'ouverture', en_vue: enVue.map((q) => q.id), menace_locale: enVue.map((q) => q.id).sort(), ordre: ordrePorte(I) });
      continue;
    }
    ouvertures[cle] = { de: m, camp: p.camp, par: id, libre_a: m, jusqu: m + OUVERTURE.attente_min, passes: [], alerte: false };
    noter(m, `ouvre ${cle} aux siens`, id, s);
  }
  // des amis doivent-ils encore passer cette porte, après le pas k ?
  const attendus = (cle, k) => { const O = ouvertures[cle]; for (let j = k + 1; j < pas.length; j++) { const y = pas[j]; if (!y.sur_place && y.lien && !arretes.has(y.pion) && parId[y.pion]?.camp === O.camp && porteDuLien(y.lien) === cle) return true; } return false; };
  // retarde le pas k et tous les pas suivants de la même troupe, puis remet la file dans l'ordre des minutes
  const retarder = (k, delta) => { const id = pas[k].pion; for (let j = k; j < pas.length; j++) if (pas[j].pion === id) pas[j].minute += delta; const queue = pas.splice(k).sort((a, b) => a.minute - b.minute); pas.push(...queue); };
  const dejaFait = {};       // le dernier point et la dernière minute de chaque troupe en marche
  // LE FACE À FACE EN MARCHE SE MESURE EN MÈTRES, HORS LES MURS. Une troupe qui traverse une plaine ou un faubourg n'est
  // arrêtée que par l'ennemi qui est à RAYON_FACE ou moins d'elle ou de son chemin (ce bout-ci, et le suivant) : soixante
  // éclaireurs à deux kilomètres dans le même secteur ne barrent rien. Dans les murs, une rue est une rue : la règle du
  // secteur tient. À l'arrivée aussi : l'ordre nomme le quartier où elle va.
  const RAYON_FACE = 300;
  const dansLesMurs = (s) => carte.secteurs?.find((x) => x.id === s)?.dedans === true;
  const ouEst = (x) => dejaFait[x.id]?.point || (ou[x.id] === x.secteur ? pointDe(x) : centreDe(ou[x.id]));
  // LA PORTÉE EN MÈTRES. « Même quartier ou quartier voisin » ne dit rien d'une portée d'arc : deux troupes du même quartier
  // peuvent être à 400 m. Tout tir que l'horloge ouvre d'elle-même passe par ici ; la marge est celle du tir lui-même (une
  // troupe tient un lieu, pas un point). Dans une enceinte close, les troupes à postes se mesurent de poste à poste
  // (outils/horloge-resout.mjs) : on ne les juge pas ici.
  const AVANCEE_TIR_MAX_M = 30;
  let F_VUE_TIR = 1; try { F_VUE_TIR = effetsDe(tempsA(verite)).vue || 1; } catch { F_VUE_TIR = 1; }
  const NUIT_DU_TIR = !!moment && moment.heure > 14;      // outils/auto.mjs, HEURES_DE_JOUR
  const VUE_DU_MOMENT_M = (secteur) => (NUIT_DU_TIR && !((verite.secteurs?.[secteur]?.feu || 0) >= 1) ? 150 : 500) * F_VUE_TIR;
  const horsPortee = (T, C) => {
    const portee = T && ficheDe(types, T).tir?.portee_m || 0;
    if (!portee || !C || (T.postes || []).length || (C.postes || []).length) return null;
    const A = ouEst(T), B = ouEst(C); if (!A || !B) return null;
    const d = Math.hypot(A[0] - B[0], A[1] - B[1]);
    // ET LA VUE DU MOMENT (outils/vues.mjs, mêmes chiffres) : la nuit on ne voit à découvert qu'à 150 m, sauf un quartier
    // qui brûle ; la pluie et le brouillard raccourcissent. On ne tire pas sur ce qu'on ne voit pas.
    // les lumières (outils/vue-du-moment.mjs) : de nuit, une troupe qui travaille ou se bat se voit à 300 m
    const vue = vueSur(C, { verite, tour, nuit: NUIT_DU_TIR, facteur: F_VUE_TIR, secteur: ou[C.id] || C.secteur }).m;
    if (d > vue) return { d: Math.round(d), portee, vue, dit: `hors de vue : ${Math.round(d)} m, et l'on ne voit qu'à ${vue} m à cette heure` };
    return d > portee ? { d: Math.round(d), portee, vue, dit: `hors de portée : ${Math.round(d)} m pour une portée de ${portee} m` } : null;
  };
  // Quand une troupe à pied a explicitement reçu l'ordre de tirer sur une cible presque à portée,
  // elle avance juste assez pour entrer dans sa portée réelle. Le déplacement reste dans son secteur.
  const avanceeCourteAuTir = (T, C, secteurT, secteurC, minute = null, appliquer = false) => {
    const portee = T && ficheDe(types, T).tir?.portee_m || 0;
    if (!portee || !['troupes', 'defenses'].includes(familleDe(types, T.type)) || !C || (T.postes || []).length || (C.postes || []).length
      || dansLesMurs(secteurT) !== dansLesMurs(secteurC)) return null;
    const A = dejaFait[T.id]?.point || pointDe(T), B = ouEst(C);
    if (!A || !B) return null;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (d <= portee || d > portee + AVANCEE_TIR_MAX_M) return null;
    const avance = d - portee + 1, ratio = avance / d;
    const point = [A[0] + (B[0] - A[0]) * ratio, A[1] + (B[1] - A[1]) * ratio];
    const contour = carte.secteurs?.find((s) => s.id === secteurT)?.contour;
    if (contour?.length && !dansContour(point[0], point[1], contour)) return null;
    const resultat = { de: { x: A[0], y: A[1] }, vers: { x: point[0], y: point[1] }, distance_m: Math.round(avance) };
    if (appliquer) dejaFait[T.id] = { point, minute };
    return resultat;
  };
  const distSegment = (P, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / l2)) : 0; return Math.hypot(P[0] - A[0] - t * dx, P[1] - A[1] - t * dy); };
  const surLeChemin = (k, e, p, liste) => {
    if (e.dernier || dansLesMurs(e.secteur)) return { la: liste, loin: [] };
    const A = dejaFait[e.pion]?.point || pointDe(p), B = centreDe(e.secteur);
    if (!A || !B) return { la: liste, loin: [] };
    let C = null;
    for (let j = k + 1; j < pas.length; j++) if (pas[j].pion === e.pion) { C = centreDe(pas[j].secteur); break; }
    const pres = (x) => { const X = ouEst(x); return !X || distSegment(X, A, B) <= RAYON_FACE || (!!C && distSegment(X, B, C) <= RAYON_FACE); };
    return { la: liste.filter(pres), loin: liste.filter((x) => !pres(x)) };
  };
  for (let k = 0; k < pas.length; k++) {
    const e = pas[k];
    if (e.minute > horizon) continue;
    const p = parId[e.pion];
    if (arretes.has(e.pion)) continue;
    const I = e.intention, fam = familleDe(types, p.type);
    let arrive = false;
    if (!e.sur_place) {
      let porte = porteFermee(verite, e.lien);
      const cleO = porteDuLien(e.lien), O = cleO ? ouvertures[cleO] : null;
      if (O) {      // une porte que les siens ouvrent (ouvrir-porte)
        const ami = p.camp === O.camp;
        if (ami && e.minute < O.de) { noter(e.minute, `attend devant ${cleO} qu'on l'ouvre`, e.pion, e.de); retarder(k, O.de - e.minute); k--; continue; }
        const ouverte = e.minute >= O.de && (ami || e.minute <= O.jusqu || attendus(cleO, k));
        if (!ouverte) porte = cleO;      // refermée (ou pas encore ouverte) : fermée pour lui
        else if (!ami && p.camp !== 'peuple') {      // l'ennemi la trouve ouverte : la fenêtre à saisir, à l'arbitre de dire s'il entre
          arretes.add(e.pion);
          ticket(e.minute - 15, 'porte', 'arbitre', [e.de, e.secteur], [e.pion, ...(O.par ? [O.par] : [])], `${p.nom} devant ${cleO}, OUVERTE aux ${O.camp} depuis la minute ${O.de} : entre-t-elle avant qu'on la referme ?`, { porte: cleO, porte_etat: etatPorte(cleO), moyen: 'ouverture', menace_locale: [e.pion].sort(), ordre: ordrePorte(I) });
          continue;
        } else {
          if (e.minute < O.libre_a) { retarder(k, O.libre_a - e.minute); k--; continue; }      // le débit : elle attend que ceux d'avant soient passés
          O.libre_a = e.minute + Math.ceil((p.effectif || 0) / OUVERTURE.debit_par_min);
          if (ami) O.jusqu = Math.max(O.jusqu, O.libre_a);
          O.passes.push({ pion: e.pion, minute: Math.round(e.minute), effectif: p.effectif || 0 });
          porte = null;
        }
      }
      if (porte) {
        arretes.add(e.pion);
        // des sapeurs envoyés saper : c'est cette porte qu'ils sapent, comme s'ils étaient arrivés à son pied (le moteur compte les heures de sape)
        if (I.verbe === 'saper' && p.type === 'sapeurs' && !I.libre) ticket(e.minute - 15, 'porte', 'moteur', [e.de, e.secteur], [e.pion], `${p.nom} : ${I.libelle} — ${porte}, fermée`, { porte, moyen: 'sape', position_au_ticket: piedDePorte(porte) });
        // une troupe qui ne va que tenir, surveiller ou patrouiller au-delà : elle s'arrête devant la porte, sans rien demander à personne
        else if (TRANQUILLE.has(I.verbe) && !I.libre) noter(e.minute - 15, `arrêtée devant ${porte}, fermée : ${I.libelle} (elle reste de ce côté)`, e.pion, e.de);
        else {
          // « ASSAILLIR UN REMPART » à un point du mur, avec des échelles : ce n'est pas la porte qu'elle veut. La carte ne mène
          // au mur que par ses portes ; la marche par l'extérieur et les échelles se comptent dans `resoudre.mjs escalade`.
          let pan = null;
          if (I.verbe === 'assaillir-rempart' && !I.libre && I.point && (p.equipements || []).includes('échelles')) { try { const q = piedDuMur(I.point[0], I.point[1]); if (q && q.ecart <= 150) pan = q; } catch { pan = null; } }
          if (pan) ticket(Math.max(0, e.minute - 15), 'escalade', 'arbitre', [e.de, e.secteur], [e.pion], `${p.nom} : ${I.libelle} à (${pan.mur[0]}, ${pan.mur[1]}), un pan de mur hors des portes — elle n'a PAS à passer ${porte} : elle longe le mur par l'extérieur. Joue : node outils/resoudre.mjs escalade --pion ${e.pion} --x ${pan.mur[0]} --y ${pan.mur[1]} (la commande compte la marche, les échelles, et dit si le pan est tenu)`, { pan: pan.mur });
          else ticket(e.minute - 15, 'porte', I.verbe === 'assaillir-porte' ? 'moteur' : 'arbitre', [e.de, e.secteur], [e.pion], `${p.nom} devant ${porte}, fermée`, { porte, porte_etat: etatPorte(porte), menace_locale: menaceLocalePorte(porte, p.camp), ordre: ordrePorte(I), position_au_ticket: piedDePorte(porte) });
        }
        continue;
      }
      {      // l'approche d'un dragon posé ennemi, sur ce bout de chemin
        const A = dejaFait[e.pion]?.point || pointDe(p), B = centreDe(e.secteur), m1 = dejaFait[e.pion]?.minute ?? e.debut ?? e.minute;
        let pres = null;
        const lui = (d) => I.dest === d.secteur || I.cible === d.id;      // elle va au dragon : son quartier, ou lui pour cible
        // seulement les dragons où elle va : son quartier, sa cible, ou une destination à 250 m ou moins ; passer à côté ne compte pas
        const vises = A && B ? dragonsPosesFace(p).filter((d) => { const D = pointDe(d), C = centreDe(I.dest); return lui(d) || (C && Math.hypot(C[0] - D[0], C[1] - D[1]) <= RAYON_APPROCHE); }) : [];
        // déjà à 250 m ou moins quand sa marche vers lui commence : la question au départ, sans avancer
        const depart = !dejaFait[e.pion] && vises.find((d) => lui(d) && Math.hypot(A[0] - pointDe(d)[0], A[1] - pointDe(d)[1]) <= RAYON_APPROCHE);
        if (depart) { arretes.add(e.pion); approcher(e.debut ?? m1, p, depart, I, { point: A.map(Math.round), au_depart: true }); continue; }
        for (const d of vises) { const f = franchit(A, B, pointDe(d), RAYON_APPROCHE); if (f !== null && (!pres || f < pres.f)) pres = { f, d }; }
        if (pres) {
          const { f, d } = pres, minute = m1 + f * (e.minute - m1), point = [Math.round(A[0] + f * (B[0] - A[0])), Math.round(A[1] + f * (B[1] - A[1]))];
          const entre = f >= 0.5 && e.secteur !== d.secteur && !presents(e.secteur, p.camp).some((x) => x.camp !== 'peuple' && enEtat(types, x));
          arretes.add(e.pion);
          if (entre) { ou[e.pion] = e.secteur; noter(minute, 'passe', e.pion, e.secteur); }
          approcher(minute, p, d, I, { point });
          continue;
        }
      }
      const { la, loin } = surLeChemin(k, e, p, presents(e.secteur, p.camp));
      const amis = presents(e.secteur).some((x) => x.camp === p.camp && x.id !== p.id && enEtat(types, x));
      // au passage (pas encore à destination), la troupe ne veut que passer : son verbe ne vaut qu'à l'arrivée
      const r = classer({ types, pion: p, intention: e.dernier ? I : { verbe: 'se-porter' }, ennemis: la, treve, arrive: true, amisSurPlace: amis, parId });
      if (r.verdict === 'face-a-face' && !e.dernier && !amis) { arretes.add(e.pion); face(e.minute, e.pion, e.secteur, r); continue; }   // l'ennemi barre le chemin : elle s'arrête au contact
      if (r.verdict === 'a-juger' && !e.dernier) { arretes.add(e.pion); ticket(e.minute, 'rencontre', 'arbitre', [e.secteur, e.de], [e.pion, ...(r.cibles || [])], `${p.nom} à ${e.secteur} : ${r.raison}`); continue; }
      ou[e.pion] = e.secteur; arrive = true;
      // un ennemi arrive en vue d'une porte ouverte aux siens : une fois par porte, la question à l'arbitre (elle ne retient que la troupe qui tient la porte)
      if (p.camp !== 'peuple' && enEtat(types, p)) for (const [cle, O] of Object.entries(ouvertures)) {
        const x = verite.portes[cle];
        if (O.alerte || !O.par || p.camp === O.camp || ![x.dedans, x.dehors].includes(e.secteur) || e.minute < O.de || !(e.minute <= O.jusqu || attendus(cle, k))) continue;
        O.alerte = true;
        ticket(e.minute, 'porte', 'arbitre', [x.dedans, x.dehors], [O.par], `${p.nom} arrive en vue de ${cle}, ouverte aux ${O.camp} : la referme-t-on avant que tous soient passés ?`, { porte: cle, moyen: 'ouverture', en_vue: [e.pion] });
      }
      if (centreDe(e.secteur)) dejaFait[e.pion] = { point: centreDe(e.secteur), minute: e.minute };
      e.note = noter(e.minute, e.dernier ? 'arrive' : 'passe', e.pion, e.secteur);
      if (loin.some((x) => x.camp !== 'peuple' && enEtat(types, x))) e.note.au_large = loin.filter((x) => x.camp !== 'peuple' && enEtat(types, x)).map((x) => x.id);      // l'ennemi du secteur resté à plus de 300 m de son chemin : elle passe
      if (e.de) e.note.de = e.de;      // d'où elle entre : la porte de l'enceinte close qu'elle prend (outils/horloge-suit.mjs)
      if (p.camp !== 'peuple' && enEtat(types, p)) for (const a of attentes) if (!a.parti && a.secteur === e.secteur && a.camp !== p.camp) partir(a, e.minute, k);
    }
    if (!e.dernier) continue;
    // tirer sur un dragon posé ennemi à plus de 250 m : il faut l'approcher, l'arbitre fait le jet
    if (e.sur_place && !I.libre && (TIR.has(I.verbe) || I.verbe === 'tirer-dragon') && I.cible && parId[I.cible]) {
      const d = dragonsPosesFace(p).find((x) => x.id === I.cible), A = pointDe(p);
      if (d && A && Math.hypot(A[0] - pointDe(d)[0], A[1] - pointDe(d)[1]) > RAYON_APPROCHE) { arretes.add(e.pion); approcher(e.minute, p, d, I, { point: A.map(Math.round), tir: true }); continue; }
    }
    // arrivée (ou ordre à exécuter sur place) : que fait la troupe ?
    const ici = ou[e.pion];
    const la = presents(ici, p.camp);
    const amis = presents(ici).some((x) => x.camp === p.camp && x.id !== p.id && enEtat(types, x));
    if (I.libre) {
      // un ordre en phrases : à l'arbitre de dire quel verbe du catalogue c'est. S'il vise un ennemi en état, il peut devenir un combat ou un tir.
      const cible = I.cible ? parId[I.cible] : null;
      const conditionnel = !!(cible && cible.camp !== p.camp && cible.camp !== 'peuple' && enEtat(types, cible) && enEtat(types, p));
      ticket(e.minute, 'interpretation', 'arbitre', [ici], [e.pion, ...(cible ? [cible.id] : [])], `${p.nom} : « ${I.libelle} »`, { conditionnel });
      continue;
    }
    if (!['troupes', 'defenses', 'engins'].includes(fam)) continue;
    // assaillir une porte encore fermée : c'est la porte qu'on bat, pas l'ennemi (chapitre 8)
    // saper (des sapeurs, au pied d'une porte fermée ou murée) : la même porte, par un autre moyen ; l'horloge compte les heures de sape
    const sape = I.verbe === 'saper' && p.type === 'sapeurs';
    if (I.verbe === 'assaillir-porte' || sape) {
      const fermee = Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(ici) && x.points > 0 && (x.etat === 'fermee' || x.muree));
      if (fermee) { arretes.add(e.pion); ticket(e.minute, 'porte', 'moteur', [ici], [e.pion], `${p.nom} : ${I.libelle} — ${fermee[0]}, fermée`, { porte: fermee[0], ...(sape ? { moyen: 'sape' } : {}), position_au_ticket: dejaFait[e.pion]?.point ? { x: dejaFait[e.pion].point[0], y: dejaFait[e.pion].point[1] } : Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null }); continue; }
    }
    // le trébuchet bombarde d'où il est : le quartier (ou la batterie) que son ordre désigne (livret, chapitre 8)
    if (I.verbe === 'bombarder' && p.type === 'trebuchet') {
      arretes.add(e.pion);
      ticket(e.minute, 'bombarde', 'moteur', [ici], [e.pion], `${p.nom} : ${I.libelle}`, { engin: e.pion, vise: I.dest || null, cible: I.cible && parId[I.cible] ? I.cible : null });
      continue;
    }
    let r = classer({ types, pion: p, intention: I, ennemis: la, treve, arrive, amisSurPlace: amis, parId });
    if (r.verdict === 'face-a-face' && !dansLesMurs(ici)) {
      const A = dejaFait[e.pion]?.point || pointDe(p), L = suivi.get(e.pion)?.x?.o?.lieu;
      const B = L && Number.isFinite(L.x) && Number.isFinite(L.y) && (L.secteur?.id ?? ici) === ici ? [L.x, L.y] : A;
      const pres = A ? la.filter((x) => { const X = ouEst(x); return !X || distSegment(X, A, B) <= RAYON_FACE; }) : la;
      if (pres.length < la.length) {
        const r2 = classer({ types, pion: p, intention: I, ennemis: pres, treve, arrive, amisSurPlace: amis, parId });
        if (r2.verdict !== 'face-a-face') noter(e.minute, `l'ennemi du secteur est à plus de ${RAYON_FACE} m d'elle et de son chemin : pas de face à face`, e.pion, ici);
        r = r2;
      }
    }
    // UN ORDRE DE TIR SANS CIBLE DÉSIGNÉE, ET PERSONNE DANS SON QUARTIER. « Tirer sur une troupe », point au pied de la porte :
    // l'ennemi est sur le parapet, donc dans le quartier d'à côté, et le classement ne regarde que le sien. L'horloge disait
    // « tient », et l'arbitre refaisait le tir à la main, heure après heure — le tour où il l'oubliait, les archers se
    // taisaient sans que personne l'ait décidé. La troupe prend la plus proche des troupes ennemies À PORTÉE de son arme,
    // dans un quartier voisin. À travers le mur de la ville, seule une troupe postée sur le rempart se voit (ou toutes,
    // si c'est le tireur qui est sur le rempart).
    let tirRetenu = null; const r0cible = r.verdict === 'tir' ? r.cibles[0] : null;
    let avanceeTir = null;
    if (r.verdict === 'tir') {
      const cibleTir = parId[r.cibles[0]];
      let h = horsPortee(p, cibleTir);
      if (h?.dit?.startsWith('hors de portée') && I.cible === r.cibles[0]) {
        avanceeTir = avanceeCourteAuTir(p, cibleTir, ici, ou[cibleTir.id], e.minute, true);
        if (avanceeTir) { noter(e.minute, `avance de ${avanceeTir.distance_m} m vers ${cibleTir.nom} pour entrer à portée`, e.pion, ici); h = horsPortee(p, cibleTir); }
      }
      if (h && I.cible === r.cibles[0]) { noter(e.minute, `ordre de tir non joué sur ${parId[r.cibles[0]].nom} — ${h.dit}`, e.pion, ici); r = { verdict: 'rien', raison: `cible désignée, ${h.dit}` }; }
      else if (h) { r = { verdict: 'rien', raison: 'aucune cible' }; tirRetenu = { h, nom: parId[r0cible]?.nom }; } }
    if (r.verdict === 'rien' && r.raison === 'aucune cible' && (I.verbe === 'tirer-colonne' || I.verbe === 'tirer-vue') && !I.libre) {
      const portee = ficheDe(types, p).tir?.portee_m || 0, A = dejaFait[e.pion]?.point || pointDe(p);
      let mieux = null, proche = null;
      if (portee > 0 && A) for (const q of verite.pions) {
        if (!q.camp || q.camp === p.camp || q.camp === 'peuple' || q.a_bord_de || !enEtat(types, q) || familleDe(types, q.type) === 'dragons') continue;
        const s = ou[q.id]; if (!s || !voisinDe(ici, s)) continue;
        const X = ouEst(q); if (!X) continue;
        const d = Math.hypot(X[0] - A[0], X[1] - A[1]); if (!proche || d < proche.d) proche = { q, d };
        if (d > portee + AVANCEE_TIR_MAX_M) continue;
        const hors = horsPortee(p, q);
        if (hors && !(hors.dit.startsWith('hors de portée') && avanceeCourteAuTir(p, q, ici, s))) continue;
        if (dansLesMurs(ici) !== dansLesMurs(s) && !surRempart(q, { types, R: REMPARTS }) && !surRempart(p, { types, R: REMPARTS })) continue;
        if (!mieux || d < mieux.d) mieux = { q, d };
      }
      if (mieux) {
        avanceeTir = avanceeCourteAuTir(p, mieux.q, ici, ou[mieux.q.id], e.minute, true);
        if (avanceeTir) noter(e.minute, `avance de ${avanceeTir.distance_m} m vers ${mieux.q.nom} pour entrer à portée`, e.pion, ici);
        noter(e.minute, `ordre de tir sans cible désignée : elle prend la troupe ennemie la plus proche${avanceeTir ? ` après l'avance de ${avanceeTir.distance_m} m` : ''} (${mieux.q.nom}, ${Math.round(mieux.d)} m au départ)`, e.pion, ici);
        r = treve.etat === 'oui' ? { verdict: 'a-juger', raison: `tirer romprait la trêve (${treve.raison})`, cibles: [mieux.q.id] } : { verdict: 'tir', raison: 'ordre de tir, cible à portée dans le quartier voisin', cibles: [mieux.q.id] };
      } else if (e.dernier !== false) noter(e.minute, proche ? `ordre de tir non joué : personne à portée ni en vue (la troupe ennemie la plus proche est à ${Math.round(proche.d)} m ; portée ${portee} m, vue ${Math.round(VUE_DU_MOMENT_M(ou[proche.q.id]))} m)` : 'ordre de tir non joué : aucune troupe ennemie dans ce quartier ni un voisin', e.pion, ici);
    }
    // la portée du tir, faute de mieux : même quartier ou quartier voisin
    if (r.verdict === 'tir' && (!voisinDe(ici, ou[r.cibles[0]]) || horsPortee(p, parId[r.cibles[0]]))) r = { verdict: 'rien', raison: 'cible hors de portée' };
    if (tirRetenu && r.verdict === 'rien' && !evenements.some((v) => v.pion === e.pion && /^ordre de tir non joué/.test(v.quoi))) noter(e.minute, `ordre de tir non joué sur ${tirRetenu.nom} — ${tirRetenu.h.dit}`, e.pion, ici);
    // Elle entre dans un quartier où elle trouve l'ennemi et aucun ami : tant que la rencontre n'est pas réglée, elle est AU
    // CONTACT, encore dans le quartier d'avant (outils/horloge-ecrit.mjs, positions). Dit pour chaque troupe, et non pour la
    // première du ticket : les autres membres d'une bataille qui attaque ne sont pas plus entrés qu'elle.
    // Même quand les siens tiennent déjà une part du quartier : y entrer ou rester dehors est alors un jugement (mesuré sur
    // la partie en cours : l'arbitre l'a laissée dehors deux fois sur trois), et l'horloge ne le devance pas.
    // UN REMPART TENU ne se prend pas à pied (livret, chapitre 8) : qui arrive du dehors par-dessus un mur ne se bat qu'à
    // l'échelle (escalade) ; sans échelles, pas de mêlée — à l'arbitre de dire s'il y a une porte ou une brèche ouverte
    let escalade = false;
    if (r.verdict === 'combat' && REMPARTS.actif && e.de && franchitUnMur(e.de, ici, e.lien, carte, ENCEINTES)) {
      const tenu = (r.cibles || []).filter((id) => surRempart(parId[id], { types, R: REMPARTS }));
      // PAS D'ÉCHELLE QUAND LA VOIE EST OUVERTE : une porte de cette enceinte enfoncée, ouverte ou en brèche, ou des troupes
      // du camp déjà postées dedans (ailleurs qu'au pied des murs). On entre alors par là, et ce qui s'y passe se juge lieu
      // par lieu — l'horloge ne lance l'escalade que si l'ordre la demande en toutes lettres (« assaillir le rempart »).
      let voie = null;
      if (tenu.length && I.verbe !== 'assaillir-rempart') {
        const porte = Object.entries(verite.portes || {}).find(([, x]) => x && x.dedans === ici && !x.muree && (x.breche || (x.points ?? 1) <= 0 || ['enfoncee', 'enfoncée', 'ouverte', 'breche', 'brèche', 'prise'].includes(x.etat)));
        if (porte) voie = porte[0] + ' est ouverte ou enfoncée';
        else {
          let plan = null; try { plan = lirePlanChateau(); } catch { plan = null; }
          const dehors = new Set((plan?.lieux || []).filter((l) => l.genre === 'dehors').map((l) => l.id));
          const dedans = (verite.pions || []).find((x) => x.camp === p.camp && x.id !== p.id && x.secteur === ici && enEtat(types, x) && (x.postes || []).some((q) => q?.lieu && !dehors.has(q.lieu)));
          if (dedans) voie = 'les siens tiennent déjà un lieu de l\'enceinte';
        }
      }
      if (voie) r = { verdict: 'a-juger', raison: 'pas d\'escalade : ' + voie + ' — ' + p.nom + ' entre par là, et le combat se juge au lieu que dit son ordre (' + (I.libelle || I.verbe) + '), contre ceux qui y sont postés', cibles: r.cibles };
      else if (tenu.length && (p.equipements || []).includes('échelles')) escalade = true;
      else if (tenu.length) r = { verdict: 'a-juger', raison: `le rempart est tenu (${tenu.length} troupe(s)) et ${p.nom} n'a pas d'échelles : pas de mêlée du dehors, sauf porte ou brèche ouverte`, cibles: r.cibles };
    }
    if (arrive && e.note && ['combat', 'a-juger', 'face-a-face'].includes(r.verdict)) e.note.contact = true;
    if (r.verdict === 'combat') { arretes.add(e.pion); ticket(e.minute, 'combat', 'moteur', [ici], [e.pion, ...r.cibles], `${p.nom} : ${I.libelle} — ${r.raison}${escalade ? ' — par les échelles, le rempart est tenu' : ''}`, { attaquants: [e.pion], defenseurs: r.cibles, verbe: escalade ? 'assaillir-rempart' : I.verbe }); }
    else if (r.verdict === 'tir') ticket(e.minute, 'tir', 'moteur', [ici, ...new Set(r.cibles.map((id) => ou[id]).filter((s) => s && s !== ici))], [e.pion, ...r.cibles], `${p.nom} : ${I.libelle}`, { tireur: e.pion, cible: r.cibles[0], ordre_condition: { quand: I.quand, condition: I.condition }, ...(avanceeTir ? { position_tireur: avanceeTir } : {}) });
    else if (r.verdict === 'tir-d-occasion') occasions.push({ minute: e.minute, pion: e.pion, secteur: ici, cibles: r.cibles, libelle: I.libelle, ancien: !!I.ancien });
    // en couverture d'un assaut de sa bataille, sans ennemi dans son propre quartier : elle garde sa volée pour le combat des siens à côté
    else if (r.verdict === 'rien' && r.raison === 'aucune cible' && I.rang === 'couverture' && e.dernier) occasions.push({ minute: e.minute, pion: e.pion, secteur: ici, cibles: [], libelle: I.libelle, ancien: !!I.ancien, sans_question: true });
    else if (r.verdict === 'a-juger') { arretes.add(e.pion); ticket(e.minute, 'rencontre', 'arbitre', [ici], [e.pion, ...(r.cibles || [])], `${p.nom} : ${I.libelle} — ${r.raison}`); }
    else if (r.verdict === 'face-a-face') face(e.minute, e.pion, ici, r);
    else if (e.sur_place && !I.ancien) noter(0, 'tient', e.pion, ici);
    if (r.verdict !== 'a-juger' && !I.ancien && !ASSAUT.has(I.verbe) && !TIR.has(I.verbe) && !(I.verbe in VERBES_CONNUS)) ticket(e.minute, 'bizarre', 'arbitre', [ici], [e.pion], `${p.nom} : verbe « ${I.verbe} » que l'horloge ne connaît pas`);
  }

  // 3. la riposte : une troupe armée de traits, attaquée ou prise sous le tir, tire en retour — sauf ordre de retenir son tir.
  for (const t of tickets.filter((x) => x.par === 'moteur' && ['combat', 'tir'].includes(x.type))) {
    const assaillants = t.type === 'combat' ? t.attaquants : [t.tireur];
    for (const id of t.type === 'combat' ? t.defenseurs : [t.cible]) {
      const d = parId[id], but = parId[assaillants[0]];
      if (!d || !but || !enEtat(types, d) || !(ficheDe(types, d).tir?.force > 0) || (d.fleches !== undefined && d.fleches <= 0)) continue;
      if (ordreDe[id] && (RETIENT_TIR.has(ordreDe[id].verbe) || (ordreDe[id].libre && /cesser|retenir|debande|garder les fleches|sans tirer/.test(plat(ordreDe[id].libelle))))) continue;
      if (tickets.some((x) => x.type === 'tir' && x.tireur === id)) continue;       // elle tire déjà
      if (treve.etat === 'oui') continue;
      const portee = ficheDe(types, d).tir.portee_m || 0;
      const loin = Number.isFinite(d.x) && Number.isFinite(but.x) ? Math.hypot(d.x - but.x, d.y - but.y) : (ou[id] === ou[but.id] ? 0 : Infinity);
      if (ou[id] !== ou[but.id] && loin > portee) continue;
      { const h = horsPortee(d, but); if (h) { noter(t.minute, `pas de riposte sur ${but.nom} — ${h.dit}`, id, ou[id]); continue; } }
      ticket(t.minute, 'tir', 'moteur', [ou[id]], [id, but.id], `${d.nom} riposte sur ${but.nom}`, { tireur: id, cible: but.id, riposte: true });
    }
  }

  // 3 bis. couvrir par le tir sans cible désignée : la troupe garde sa volée. Si un combat du moteur engage son camp dans son
  // quartier ou un voisin, elle tire sur l'ennemi qui s'y bat ; sinon, savoir si une cible se découvre est un jugement
  // (question qui ne retient qu'elle). Un ordre d'une heure passée ne repose pas la question : elle continue de couvrir.
  for (const c of occasions) {
    if (tickets.some((x) => x.type === 'tir' && x.tireur === c.pion)) continue;       // elle riposte déjà
    const p = parId[c.pion];
    const adverse = (id) => parId[id] && parId[id].camp !== p.camp && parId[id].camp !== 'peuple';
    const combat = tickets.find((x) => x.par === 'moteur' && x.type === 'combat' && x.minute <= horizon && x.secteurs.some((s) => voisinDe(c.secteur, s))
      && [...(x.attaquants || []), ...(x.defenseurs || [])].some((id) => parId[id]?.camp === p.camp) && [...(x.attaquants || []), ...(x.defenseurs || [])].some(adverse));
    const but = combat ? [...(combat.attaquants || []), ...(combat.defenseurs || [])].find((id) => adverse(id) && !horsPortee(p, parId[id])) : null;
    if (combat && !but) noter(Math.max(c.minute, combat.minute), "couvre par le tir : l'ennemi attaque, mais hors de portée ou hors de vue de son arme — elle garde sa volée", c.pion, c.secteur);
    if (combat && but) {
      ticket(Math.max(c.minute, combat.minute), 'tir', 'moteur', [...new Set([c.secteur, ou[but]])], [c.pion, but], `${p.nom} : ${c.libelle} — l'ennemi attaque, elle tire`, { tireur: c.pion, cible: but });
    } else if (!c.ancien && !c.sans_question) ticket(c.minute, 'declenchement', 'arbitre', [c.secteur], [c.pion], `${p.nom} : ${c.libelle}, sans cible désignée — personne n'attaque : une troupe ennemie se découvre-t-elle à portée ? Sinon elle garde sa volée`, { en_vue: c.cibles });
    else noter(c.minute, 'couvre par le tir, garde sa volée', c.pion, c.secteur);
  }

  // 3 ter. un dragon ennemi agit sur un quartier : les troupes qui s'y trouvent et dont l'ordre PARLE des dragons (« si un
  // dragon brûle le châtelet, repli vers… », « à couvert tant qu'un dragon est en l'air ») ont une clause qui peut jouer dès
  // cette minute. L'horloge ne lit pas la phrase et ne déplace personne : elle pose la question, qui ne retient que ces troupes.
  {
    const nomsDragons = vivants.filter((x) => familleDe(types, x.type) === 'dragons').map((x) => plat(x.nom)).filter((n) => n.length >= 4);
    const parle = (t) => { const s = plat(t); return /dragon/.test(s) || nomsDragons.some((n) => s.includes(n)); };
    for (const fx of feux) {
      const d = parId[fx.dragon];
      const la = vivants.filter((x) => x.camp !== d.camp && x.camp !== 'peuple' && ou[x.id] === fx.secteur && enEtat(types, x) && (clausesDe[x.id] || []).some(parle));
      if (!la.length) continue;
      const phrases = phrasesDuFeu(la.flatMap((x) => clausesDe[x.id].filter(parle)), parle);
      ticket(fx.minute, 'declenchement', 'arbitre', [fx.secteur], la.map((x) => x.id), `${d.nom} ${fx.verbe === 'intimider' ? 'agit' : 'porte le feu'} sur ce quartier dès la minute ${fx.minute}, et l'ordre de ${la.map((x) => x.nom).join(', ')} parle des dragons (« ${phrases.slice(0, 2).join(' » ; « ')} »${phrases.length > 2 ? '…' : ''}) : la clause joue-t-elle (repli, mise à couvert) ? Elle ne joue qu'APRÈS cette passe : les pertes de ce feu-ci sont subies d'abord`, { clause: true, apres_passe: true, feu: phrases.some((t) => FEU_DIT.test(plat(t))) });
    }
  }

  // 3 quater. le feu en fin d'heure (même règle que la fin de tour, outils/resoudre.mjs) : une troupe dans un quartier qui
  // brûle au niveau 2 ou plus en sort, ou perd 10 % ; aux tours pairs, un quartier au niveau 1 tire son jet de feu, et à 5+
  // il passe au niveau 2 — ses troupes devront alors en sortir. L'horloge ne lance pas le dé : elle dit ce qui menace.
  for (const [sid, s] of Object.entries(verite.secteurs || {})) {
    if (!(s?.feu >= 1)) continue;
    const dedans = vivants.filter((x) => ou[x.id] === sid && x.effectif > 0 && x.etat !== 'rendu');
    if (s.feu >= 2) for (const x of dedans) noter(horizon, `fin d'heure : le quartier brûle (niveau ${s.feu}) — elle en sort, ou perd 10 %`, x.id, sid);
    else if (Number.isInteger(tour) && tour % 2 === 0) for (const x of dedans) noter(horizon, 'fin d\'heure : jet du feu de ce quartier (niveau 1, tour pair) — à 5+ il passe au niveau 2, et elle en sort ou perd 10 %', x.id, sid);
  }

  // 4. les horloges : jusqu'à quand le sort de chaque pion est certain sans arbitre
  tickets.sort((a, b) => a.minute - b.minute);
  const horloges = {};
  for (const p of vivants) horloges[p.id] = horizon;
  for (const t of tickets.filter((x) => x.par === 'arbitre' && x.minute <= horizon)) {
    // la réponse peut toucher tout ce qui est dans les quartiers du ticket
    const touches = new Set([...t.pions, ...(t.asynchrone ? [] : vivants.filter((p) => t.secteurs.includes(ou[p.id])).map((p) => p.id))]);
    for (const id of touches) if (id in horloges) horloges[id] = Math.min(horloges[id], t.minute);
  }
  // les portes ouvertes aux siens pendant ce morceau : de quand à quand (a : null si des amis doivent encore passer après l'horizon)
  const ouverturesDites = Object.entries(ouvertures).map(([porte, O]) => {
    const reste = pas.some((y) => y.minute > horizon && !y.sur_place && y.lien && !arretes.has(y.pion) && parId[y.pion]?.camp === O.camp && porteDuLien(y.lien) === porte);
    return { porte, de: O.de, a: reste ? null : Math.round(O.jusqu), camp: O.camp, par: O.par, passes: O.passes, ...(O.suite ? { suite: true } : {}) };
  });
  const valeurs = Object.values(horloges);
  return {
    evenements: evenements.sort((a, b) => a.minute - b.minute), tickets, faces, refus, horloges, treve, attendent: [...enAttente], rangs: rangsRendus,
    canon: valeurs.length ? Math.min(...valeurs) : horizon,
    part_validee: valeurs.length ? valeurs.reduce((s, x) => s + x, 0) / (valeurs.length * horizon) : 1,
    pions: vivants.length,
    ouvertures: ouverturesDites,
  };
}
// Les verbes du catalogue que l'horloge sait ne PAS être un assaut ni un tir : des marches, des tenues, des travaux.
const VERBES_CONNUS = Object.fromEntries(['se-porter', 'se-replier', 'quitter-la-carte', 'tenir', 'tenir-rempart', 'renforcer', 'placer-reserve', 'bloquer-porte', 'couper-route',
  'patrouiller', 'surveiller-route', 'rester', 'retenir-tir', 'relever', 'se-cacher', 'avancer-artere', 'contourner', 'masquer', 'mettre-surete', 'barricader',
  'reconnaitre', 'preparer-echelles', 'guetter-ciel', 'deplacer-engins', 'intercepter-messager', 'donner-alerte', 'sonder-rive', 'garder-tresor',
  'securiser-greniers', 'interdire-pillage', 'autoriser-pillage', 'bloquer-rade', 'tirer-dragon', 'se-poser', 'se-reposer', 'escorter', 'eteindre-feu', 'engager-reserve',
  // les verbes que l'arbitre peut donner en lisant un ordre en phrases (outils/horloge-tickets.mjs, VERBES_D_INTERPRETATION)
  'marcher', 'eteindre', 'garder', 'requisitionner', 'ouvrir-porte',
  // les gestes pour le peuple (livret, chapitre 12 ; outils/peuple.mjs)
  'distribuer-grain', 'proclamer', 'pendre-pillards'].map((v) => [v, true]));

// ------------------------------------------------------------------ rejouer une archive
// Rend, tour par tour, ce que l'horloge annonce et ce que l'arbitre a réellement lancé. `moteur` : la fonction avancer à essayer.
export function rejouerArchive(dossier, { de = 22, a = 74, moteur = avancer, anciens = true, defautLibres = false, lecture = null } = {}) {      // lecture : 'defaut' (l'arbitre a lu les ordres à leur remise, règle par défaut) | 'fichier' (mj/lecture/tour-NN/lecture.json)
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const carte = lire(path.join(ICI, 'donnees', 'secteurs.json')), types = lire(path.join(ICI, 'donnees', 'types-pions.json'));
  const calculs = (() => { try { return fs.readFileSync(path.join(A, 'mj', 'calculs.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })();
  const tours = [], dernier = {};       // dernier : le dernier ordre reçu par chaque pion (il le poursuit faute de mieux)
  for (let t = de; t <= a; t++) {
    const avant = [String(t - 1), String(t - 1).padStart(2, '0')].map((n) => path.join(A, 'instantanes', 'ville', `apres-tour-${n}`)).find((d) => fs.existsSync(d)) || path.join(A, 'instantanes', 'ville', `apres-tour-${t - 1}`);
    const verite = lireOuNul(path.join(avant, 'etat', 'verite.json'));
    if (!verite) continue;
    const NN = String(t).padStart(2, '0'), ordres = [], cav = { voix: 0, ce_tour: 0, plus_tard: 0, pas: 0, arrives: 0 };
    let texteMoment = '';
    for (const f of fs.readdirSync(path.join(A, 'ordres'))) {
      if (!f.startsWith(`tour-${NN}-`) || !f.endsWith('.json')) continue;
      const feuille = lireOuNul(path.join(A, 'ordres', f));
      texteMoment ||= feuille?.moment || '';
      for (const o of feuille?.ordres || []) ordres.push({ siege: f.slice(8, -5), o, ...(o?.parvient_min > 0 ? { depart: Math.round(o.parvient_min) } : {}) });
    }
    const partieAvant = lireOuNul(path.join(avant, 'partie.json')), ech = partieAvant?.echelles?.ville || {};
    const moment = lireMoment(texteMoment || ech.moment || '');
    if (lecture) {
      const rg = {}; for (const x of ordres) x.rang ??= (rg[x.siege] = (rg[x.siege] || 0) + 1);
      const L = lecture === 'fichier' ? lecturesDe(A, t) : lecturesParDefaut(ordres, { verite, carte, types, tour: t });
      if (L) for (const x of ordres) { const lu = lireOrdre(x.o, x.siege, x.rang, L); if (lu !== x.o) { x.o = lu; cav.lus = (cav.lus || 0) + 1; } }
    }
    const neufs = new Set();
    for (const { o } of ordres) for (const id of [o.unite?.id, ...((o.bataille?.membres) || []).map((m) => m.id)].filter(Boolean)) neufs.add(id);
    const suivis = anciens ? Object.entries(dernier).filter(([id]) => !neufs.has(id)).map(([, x]) => ({ ...x, ancien: true })) : [];
    // La vraie durée du tour : une demi-journée (12 heures) à l'approche, la durée dite par la partie à l'assaut.
    const heures = ech.phase === 'approche' ? 12 : Number(ech.duree_tour_heures) || moment?.heures || 1;
    if (moment) moment.heures = heures;
    // Le signal noté par la table (etat/signaux.json), que la vérité ne porte pas.
    if (!verite.signaux) { const sg = lireOuNul(path.join(A, 'etat', 'signaux.json')); if (sg) verite.signaux = sg; }
    // Les cavaliers : un ordre du souverain ne parvient à la troupe qu'après le trajet de son cavalier (outils/cavaliers.mjs).
    // Calculé sur une copie de la vérité : le courrier y note ses courses, l'horloge ne doit rien en garder.
    try {
      const copie = structuredClone(verite); if (copie.cavaliers) for (const c of Object.values(copie.cavaliers)) if (c?.courrier) delete c.courrier;
      const feuilleDe = (sg) => lireOuNul(path.join(A, 'ordres', `tour-${NN}-${sg}.json`));
      const courrier = courrierDuTour(copie, { partie: partieAvant, echelle: lireOuNul(path.join(ICI, 'echelles', 'ville.json')) || {}, carte, batailles: lireOuNul(path.join(avant, 'etat', 'batailles.json')), feuille: feuilleDe, dureeMin: 60 * heures, racine: A }, t);      // les vols tracés : ceux de l'archive, jamais ceux de la partie en cours
      const rangs = {};
      for (const x of ordres) { x.rang = rangs[x.siege] = (rangs[x.siege] || 0) + 1; }
      for (let i = ordres.length - 1; i >= 0; i--) {
        const x = ordres[i], sort = sortDeLOrdre(courrier, partieAvant, x.siege, x.rang);
        if (!sort) continue;
        if (sort.moyen === 'aucun') { ordres.splice(i, 1); cav.pas++; }
        // même lecture que outils/chronologie.mjs et outils/executer.mjs : un cavalier dit « arrive au tour d'après » ne remet rien ce tour
        else if (sort.moyen === 'cavalier') { if (sort.arrive > t || sort.minutes >= 60 * heures) { ordres.splice(i, 1); cav.plus_tard++; } else { x.depart = sort.minutes; cav.ce_tour++; } }
        else if (sort.moyen === 'voix') cav.voix++;
      }
      for (const c of Object.values(courrier)) for (const y of c.arrives || []) if (!y.charge?.message?.mission) { ordres.push({ siege: y.siege, o: y.charge, depart: 0 }); cav.arrives++; }
    } catch (e) { cav.erreur = String(e?.message || e); }
    const r = moteur({ verite, carte, types, ordres: [...ordres, ...suivis], horizon: 60 * heures, moment, tour: t, defautLibres });
    for (const x of ordres) if (!x.o?.message?.mission && !estReorg(x.o)) for (const id of [x.o.unite?.id, ...((x.o.bataille?.membres) || []).map((m) => m.id)].filter(Boolean)) dernier[id] = x;
    const reel = {};
    for (const l of calculs) if (l.tour === t) { const k = String(l.commande || '').split(/\s+/)[0]; reel[k] = (reel[k] || 0) + 1; }
    tours.push({ tour: t, heures, moment, cav, ordres: ordres.length, r, reel, commandes: calculs.filter((l) => l.tour === t).map((l) => l.commande) });
  }
  return tours;
}
function rejouer(dossier, de, a, detail) {
  const tours = rejouerArchive(dossier, { de, a });
  const tot = { tours: 0, heures: 0, ordres: 0, moteur: 0, arbitre: 0, arrets: 0, part: 0, sans_arbitre: 0, faces: 0, types: {}, reel: {} };
  console.log('tour | h | ordres | tickets moteur | tickets arbitre | face à face | arrêts | 1er arrêt | part validée sans arbitre | dans la vraie partie');
  for (const { tour: t, heures, ordres, r, reel } of tours) {
    const NN = String(t).padStart(2, '0');
    const mo = r.tickets.filter((x) => x.par === 'moteur'), ar = r.tickets.filter((x) => x.par === 'arbitre');
    const arrets = new Set(ar.filter((x) => !x.asynchrone).map((x) => x.minute)).size;
    tot.asynchrones = (tot.asynchrones || 0) + ar.filter((x) => x.asynchrone).length; tot.refus = (tot.refus || 0) + (r.refus || []).length;
    for (const x of r.tickets) tot.types[`${x.par}:${x.type}`] = (tot.types[`${x.par}:${x.type}`] || 0) + 1;
    for (const k in reel) tot.reel[k] = (tot.reel[k] || 0) + reel[k];
    tot.tours++; tot.heures += heures; tot.ordres += ordres; tot.moteur += mo.length; tot.arbitre += ar.length; tot.arrets += arrets; tot.part += r.part_validee; tot.faces += r.faces.length; if (!ar.length) tot.sans_arbitre++;
    console.log(`${NN}   | ${heures} | ${String(ordres).padStart(6)} | ${String(mo.length).padStart(14)} | ${String(ar.length).padStart(15)} | ${String(r.faces.length).padStart(11)} | ${String(arrets).padStart(6)} | ${String(ar.length ? ar[0].minute + ' min' : '—').padStart(9)} | ${String(Math.round(r.part_validee * 100) + ' %').padStart(25)} | ${Object.entries(reel).filter(([k]) => !['fin-de-tour', 'score'].includes(k)).map(([k, n]) => `${k} ${n}`).join(', ')}`);
    if (detail === t) {
      console.log(`\n  --- détail du tour ${NN} (trêve : ${r.treve.etat} — ${r.treve.raison})`);
      for (const x of r.tickets) console.log(`  ${String(x.minute).padStart(3)} min  [${x.par}] ${x.type} — ${x.motifs[0]}${x.motifs.length > 1 ? ` (+${x.motifs.length - 1})` : ''}  | ${x.pions.length} pion(s), ${x.secteurs.join(', ')}`);
      for (const x of r.faces) console.log(`  ${String(x.minute).padStart(3)} min  [personne] face à face — ${x.pion} à ${x.secteur} : ${x.raison}`);
      console.log('  événements mécaniques : ' + r.evenements.length + ' ; canon ' + r.canon + ' min\n');
    }
  }
  const n = tot.heures || 1;
  { const c = { voix: 0, ce_tour: 0, plus_tard: 0, pas: 0, arrives: 0 }, err = new Set(); for (const T of tours) { for (const k in c) c[k] += T.cav?.[k] || 0; if (T.cav?.erreur) err.add(T.cav.erreur); }
    console.log(`Ordres des souverains : ${c.voix} de vive voix, ${c.ce_tour} portés par cavalier dans le tour, ${c.plus_tard} arrivant à un tour suivant, ${c.pas} jamais partis ; ${c.arrives} reçus d'un tour d'avant.${err.size ? ' ERREUR cavaliers : ' + [...err].join(' | ') : ''}`); }
  console.log(`\nSur ${tot.tours} tours (${tot.heures} heures de jeu) : ${tot.ordres} ordres (${(tot.ordres / n).toFixed(1)} par heure).`);
  console.log(`Tickets que le moteur résout seul : ${tot.moteur} (${(tot.moteur / n).toFixed(1)} par heure). Tickets à l'arbitre : ${tot.arbitre} (${(tot.arbitre / n).toFixed(1)} par heure). Face à face sans combat : ${tot.faces}.`);
  console.log(`Questions à l'arbitre qui n'arrêtent que leurs propres pions (asynchrones) : ${tot.asynchrones || 0} ; ordres impossibles refusés par le moteur : ${tot.refus || 0}.`);
  console.log(`Arrêts de l'horloge pour un jugement : ${(tot.arrets / n).toFixed(1)} par heure ; tours sans aucun jugement : ${tot.sans_arbitre} sur ${tot.tours}.`);
  console.log(`Part du temps des troupes validée sans arbitre : ${Math.round((tot.part / (tot.tours || 1)) * 100) } %.`);
  console.log('Par type : ' + Object.entries(tot.types).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Dans la vraie partie, sur les mêmes heures, commandes du moteur lancées par l\'arbitre : ' + Object.entries(tot.reel).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '));
}

// ------------------------------------------------------------------ comparer : avant / après la règle des rencontres
// Ce que l'horloge ANNONCE (combats et tirs du moteur) contre ce que l'arbitre a LANCÉ (mj/calculs.jsonl), tour par tour.
export async function comparer(dossier, { de = 22, a = 74 } = {}) {
  const { avancer: premierPas } = await import('./essais/horloge-premier-pas.mjs');
  const avant = rejouerArchive(dossier, { de, a, moteur: premierPas, anciens: false }), apres = rejouerArchive(dossier, { de, a }), defaut = rejouerArchive(dossier, { de, a, defautLibres: true });
  const compte = (r, type) => r.tickets.filter((x) => x.par === 'moteur' && x.type === type).length;
  const zero = () => ({ n: [0, 0], ecart: [0, 0], toursJustes: 0 });
  const lignes = [], tot = { heures: 0, av: zero(), ap: zero(), df: zero(), reel: [0, 0], faces: 0, juger: 0, attente: 0, phrases: 0 };
  apres.forEach((T, i) => {
    const reel = [T.reel.combat || 0, T.reel.tir || 0];
    const l = { tour: T.tour, heures: T.heures, reel, treve: T.r.treve.etat, faces: T.r.faces.length,
      juger: T.r.tickets.filter((x) => x.type === 'rencontre').length, attente: T.r.tickets.filter((x) => x.type === 'declenchement').length,
      phrases: T.r.tickets.filter((x) => x.type === 'interpretation').length };
    for (const [k, R] of [['av', avant[i]], ['ap', T], ['df', defaut[i]]]) {
      l[k] = [compte(R.r, 'combat'), compte(R.r, 'tir')];
      for (const c of [0, 1]) { tot[k].n[c] += l[k][c]; tot[k].ecart[c] += Math.abs(l[k][c] - reel[c]); }
      if (l[k][0] === reel[0]) tot[k].toursJustes++;
    }
    lignes.push(l);
    tot.heures += T.heures; tot.faces += l.faces; tot.juger += l.juger; tot.attente += l.attente; tot.phrases += l.phrases;
    for (const c of [0, 1]) tot.reel[c] += reel[c];
  });
  return { lignes, tot };
}
function afficherComparaison({ lignes, tot }) {
  console.log('Combats et tirs que le moteur résoudrait seul, annoncés par l\'horloge, contre ce que l\'arbitre a lancé (combats / tirs).');
  console.log('AVANT : le premier pas (toute rencontre est un combat).  APRÈS : la règle des rencontres, ordres en phrases laissés à l\'arbitre.');
  console.log('PAR DÉFAUT : la même, si aucun ticket d\'interprétation ne reçoit de réponse (chaque phrase prend son verbe par défaut).\n');
  console.log('tour | h | AVANT | APRÈS | PAR DÉFAUT | RÉEL  | phrases | attentes | face à face | à juger');
  const cc = (x) => `${x[0]} / ${x[1]}`;
  for (const l of lignes) console.log(`${String(l.tour).padStart(4)} | ${l.heures} | ${cc(l.av).padStart(5)} | ${cc(l.ap).padStart(5)} | ${cc(l.df).padStart(10)} | ${cc(l.reel).padStart(5)} | ${String(l.phrases).padStart(7)} | ${String(l.attente).padStart(8)} | ${String(l.faces).padStart(11)} | ${l.juger}`);
  const h = tot.heures, n = lignes.length, pm = (x) => (x / h).toFixed(2);
  console.log(`\nSur ${n} tours, ${h} heures de jeu :`);
  console.log('                 | combats | tirs | combats/heure | tirs/heure | écart moyen par tour, combats | écart moyen par tour, tirs | tours où le nombre de combats est juste');
  for (const [nom, k] of [['AVANT', 'av'], ['APRÈS', 'ap'], ['PAR DÉFAUT', 'df']]) console.log(`  ${nom.padEnd(14)} | ${String(tot[k].n[0]).padStart(7)} | ${String(tot[k].n[1]).padStart(4)} | ${pm(tot[k].n[0]).padStart(13)} | ${pm(tot[k].n[1]).padStart(10)} | ${(tot[k].ecart[0] / n).toFixed(2).padStart(29)} | ${(tot[k].ecart[1] / n).toFixed(2).padStart(26)} | ${tot[k].toursJustes} sur ${n}`);
  console.log(`  RÉEL (arbitre) | ${String(tot.reel[0]).padStart(7)} | ${String(tot.reel[1]).padStart(4)} | ${pm(tot.reel[0]).padStart(13)} | ${pm(tot.reel[1]).padStart(10)} |`);
  console.log(`  APRÈS : ${tot.phrases} ordres en phrases et ${tot.attente} ordres en attente d'un signal vont à l'arbitre ; ${tot.faces} face à face sans combat ; ${tot.juger} rencontres à juger.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  if (arg('comparer')) afficherComparaison(await comparer(arg('comparer'), { de: Number(arg('de', 22)), a: Number(arg('a', 74)) }));
  else if (arg('rejouer')) rejouer(arg('rejouer'), Number(arg('de', 22)), Number(arg('a', 74)), Number(arg('detail', 0)));
  else { console.log('usage : node outils/horloge.mjs --rejouer archives/partie-1-victoire-amere [--de 22] [--a 74] [--detail 30]\n        node outils/horloge.mjs --comparer archives/partie-1-victoire-amere'); process.exit(1); }
}
