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
// sont pas calculés), les dragons et les navires ne sont pas déplacés (ils donnent un ticket « dragon » ou « navire »).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tempsA, effetsDe } from './meteo.mjs';
import { lireReglages as reglagesRemparts, surRempart, franchitUnMur } from './remparts.mjs';
import { courrierDuTour, sortDeLOrdre } from './cavaliers.mjs';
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
const DRAGON_FEU = new Set(['bruler-point', 'supprimer-defense', 'dechainer', 'intimider']);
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
  if ((verite.secteurs?.[lien.autre]?.colere || 0) >= 4) kmh /= 2;
  if ((verite.atouts_effets?.rues_piegees || []).some((r) => r.pour === p.camp && ((r.de === lien.de && r.vers === lien.vers) || (r.de === lien.vers && r.vers === lien.de)))) kmh /= 2;      // chausse-trapes (atout)
  kmh *= effetsDe(tempsA(verite)).marche;      // chaleur, pluie, brouillard (outils/meteo.mjs)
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
  // une marche gardée (pion.en_marche) : le chemin déjà fait vers le quartier suivant n'est pas refait
  const fait = de === p?.secteur && p?.en_marche?.vers === vers && etapes.length ? Math.min(Number(p.en_marche.avance) || 0, etapes[0].minute) : 0;
  if (fait > 0) for (const e of etapes) e.minute -= fait;
  return etapes;
}
function porteFermee(verite, lien) {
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
// dejaVu : (ticket) → vrai si cette question a déjà été posée dans le tour (outils/horloge-boucle.mjs, etat.vus) ; sert à
//          ne pas reposer l'approche d'un dragon posé à la reprise.
export function avancer({ verite, carte, types, ordres = [], horizon = 60, moment = null, tour = undefined, defautLibres = false, dejaVu = null }) {
  const voisinDe = (a, b) => a === b || carte.liens.some((l) => (l.de === a && l.vers === b) || (l.de === b && l.vers === a));
  const vivants = verite.pions.filter((p) => p.secteur && p.camp && !HORS_JEU.includes(p.etat)
    && (p.effectif || p.nefs || p.taille || ['dragons', 'personnes'].includes(familleDe(types, p.type))));
  const parId = Object.fromEntries(vivants.map((p) => [p.id, p]));
  const ou = Object.fromEntries(vivants.map((p) => [p.id, p.secteur]));          // où est chaque pion à l'instant simulé
  const presents = (s, saufCamp) => vivants.filter((p) => ou[p.id] === s && p.camp !== saufCamp);
  const treve = treveEnCours(verite, moment);
  const evenements = [], tickets = [], faces = [], refus = [];      // refus : les ordres impossibles, que le moteur refuse seul
  const noter = (minute, quoi, pion, secteur) => { const ev = { minute: Math.round(minute), quoi, pion, secteur }; evenements.push(ev); return ev; };
  function ticket(minute, type, par, secteurs, pions, motif, plus = {}) {
    minute = Math.max(0, Math.round(minute));
    // deux questions de même nature au même endroit et à la même minute n'en font qu'une : pas deux tickets sur les mêmes troupes
    const meme = tickets.find((t) => t.type === type && t.par === par && Math.abs(t.minute - minute) <= 1 && t.secteurs.some((s) => secteurs.includes(s))
      && (type !== 'tir' || t.tireur === plus.tireur) && (type !== 'dragon' || t.dragon === plus.dragon) && (type !== 'bombarde' || t.engin === plus.engin) && (type !== 'porte' || t.moyen === plus.moyen) && (type !== 'interpretation' || t.pions[0] === pions[0]) && !!t.clause === !!plus.clause);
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
  for (const x of ordres) {
    if (!x?.o || x.o.message?.mission || estReorg(x.o)) continue;
    const collectif = !!(x.o.bataille && !x.o.reorganisation);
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
  for (const id of doubles) if (parId[id]) noter(0, 'deux ordres ce tour : elle suit ' + (suivi.get(id).collectif ? 'le dernier reçu' : 'celui qui la nomme, plutôt que celui de sa bataille'), id, parId[id].secteur);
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
  for (const x of ordres) {
    const { siege, o, ancien = false, depart = 0 } = x;      // depart : la minute où l'ordre parvient à la troupe (voix : 0 ; cavalier : son trajet)
    if (o?.message?.mission) continue;                       // un message au commandant n'est pas un ordre aux troupes
    // rattacher, détacher, dissoudre une bataille : la table le fait à la remise des feuilles, rien ne marche ni ne se juge,
    // et ce n'est pas un ordre qui prendrait la place de celui que la troupe a reçu
    if (estReorg(o)) { if (!ancien) noter(0, `réorganisation des batailles : ${o.verbe?.libelle || o.reorganisation?.action || 'reorganiser'}`, o.reorganisation?.troupe?.id || o.unite?.id || null, parId[o.reorganisation?.troupe?.id || o.unite?.id]?.secteur); continue; }
    const verbe = o.verbe?.id || 'autre', dest = o.lieu?.secteur?.id;
    for (const id of idsDe(o)) {
      const p = parId[id];
      if (!p || (ancien && ordreDe[id])) continue;
      if (!ancien && suivi.get(id)?.x !== x) continue;       // elle suit un autre ordre de ce tour
      const fam = familleDe(types, p.type), f = ficheDe(types, p);
      const intention = { siege, verbe, libelle: o.verbe?.libelle || verbe, libre: !!o.verbe?.libre || verbe === 'autre', cible: cibleDe(o), dest, ancien };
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
      if (anc && ((intention.libre && !defautLibres) || !aPied)) continue;   // déjà interprété, déjà posé : rien de neuf
      if (intention.libre && defautLibres && aPied) {
        if (!anc) ticket(m0, 'interpretation', 'arbitre', [p.secteur], [id, ...avecCible], `${p.nom} : « ${intention.libelle} »`, { conditionnel: false, defaut: true });
        intention.verbe = verbeParDefaut(intention.libelle, { aTir: f.tir?.force > 0, cible: !!avecCible.length, dragons: vivants.filter((x) => x.taille).map((x) => x.nom) });
        intention.libre = false; intention.par_defaut = true;
      }
      // un ordre d'assaut d'une heure passée ne se relance pas tout seul : c'est la règle de reprise du combat qui en décide
      if (anc && ASSAUT.has(intention.verbe)) continue;
      if (fam === 'dragons') {
        const seulAvec = !intention.libre && verbe === 'chasser-dragon' ? compagnonsAbsents(o, p, dest || p.secteur) : null;
        if (intention.libre) ticket(m0, 'interpretation', 'arbitre', [dest || p.secteur], [id, ...avecCible], `${p.nom} : « ${intention.libelle} »`, { conditionnel: false });
        else if (seulAvec) noter(m0, `dragon : ${intention.libelle} — n'engage qu'avec ${seulAvec.join(', ')}, que son ordre ne mène pas là : pas de rencontre`, id, dest || p.secteur);
        else if (SANS_FEU.has(verbe) && !avecCible.length && !aRencontrer(p, dest || p.secteur, verbe)) noter(m0, `dragon : ${intention.libelle} — personne à rencontrer là : rien à calculer${loinDe(o)}`, id, dest || p.secteur);
        else if (DRAGON_BAS.has(verbe)) {
          ticket(m0, 'dragon', 'moteur', [dest || p.secteur], [id, ...avecCible], `${p.nom} : ${intention.libelle}${loinDe(o)}`, { dragon: id, verbe, cible: avecCible[0] || null, vise: (avecCible.length && parId[avecCible[0]].secteur) || dest || p.secteur, attend: !!attend });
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
      const marche = dest && dest !== p.secteur && !TIR.has(verbe) && !RETIENT_TIR.has(verbe) && verbe !== 'bombarder' && !p.a_bord_de && !anc;
      const t = marche ? trajet(verite, carte, p, f, p.secteur, dest) : [];
      if (t === null) { noter(m0, `refus : aucun chemin vers ${dest}, la troupe reste où elle est`, id, p.secteur); refus.push({ pion: id, raison: `aucun chemin vers ${dest}` }); continue; }
      if (!t.length) pas.push({ minute: m0, pion: id, secteur: p.secteur, sur_place: true, dernier: true, intention });
      t.forEach((e, i) => pas.push({ minute: m0 + e.minute, pion: id, secteur: e.secteur, de: e.de, lien: e.lien, dernier: i === t.length - 1, intention, debut: m0 }));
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
    const att = presents(s).filter((p) => p.camp === c.attaquant && enEtat(types, p) && (!c.attaquants || c.attaquants.includes(p.id)));
    const r = repriseDuCombat({ c, tour, attaquantsSurPlace: att, ordreDe: (id) => (ordreDe[id] && !ordreDe[id].ancien ? ordreDe[id] : null) });
    if (r.verdict !== 'combat') { noter(0, `combat « ${cle} » : ${r.raison}`, null, s); continue; }
    const def = c.defenseurs ? c.defenseurs.filter((id) => parId[id] && enEtat(types, parId[id])) : presents(s, c.attaquant).filter((p) => p.camp !== 'peuple' && enEtat(types, p)).map((p) => p.id);
    if (!def.length) { noter(0, `combat « ${cle} » : plus de défenseur`, null, s); continue; }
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
  const dejaFait = {};       // le dernier point et la dernière minute de chaque troupe en marche
  for (let k = 0; k < pas.length; k++) {
    const e = pas[k];
    if (e.minute > horizon) continue;
    const p = parId[e.pion];
    if (arretes.has(e.pion)) continue;
    const I = e.intention, fam = familleDe(types, p.type);
    let arrive = false;
    if (!e.sur_place) {
      const porte = porteFermee(verite, e.lien);
      if (porte) {
        arretes.add(e.pion);
        // des sapeurs envoyés saper : c'est cette porte qu'ils sapent, comme s'ils étaient arrivés à son pied (le moteur compte les heures de sape)
        if (I.verbe === 'saper' && p.type === 'sapeurs' && !I.libre) ticket(e.minute - 15, 'porte', 'moteur', [e.de, e.secteur], [e.pion], `${p.nom} : ${I.libelle} — ${porte}, fermée`, { porte, moyen: 'sape' });
        // une troupe qui ne va que tenir, surveiller ou patrouiller au-delà : elle s'arrête devant la porte, sans rien demander à personne
        else if (TRANQUILLE.has(I.verbe) && !I.libre) noter(e.minute - 15, `arrêtée devant ${porte}, fermée : ${I.libelle} (elle reste de ce côté)`, e.pion, e.de);
        else ticket(e.minute - 15, 'porte', I.verbe === 'assaillir-porte' ? 'moteur' : 'arbitre', [e.de, e.secteur], [e.pion], `${p.nom} devant ${porte}, fermée`);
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
      const la = presents(e.secteur, p.camp);
      const amis = presents(e.secteur).some((x) => x.camp === p.camp && x.id !== p.id && enEtat(types, x));
      // au passage (pas encore à destination), la troupe ne veut que passer : son verbe ne vaut qu'à l'arrivée
      const r = classer({ types, pion: p, intention: e.dernier ? I : { verbe: 'se-porter' }, ennemis: la, treve, arrive: true, amisSurPlace: amis, parId });
      if (r.verdict === 'face-a-face' && !e.dernier && !amis) { arretes.add(e.pion); face(e.minute, e.pion, e.secteur, r); continue; }   // l'ennemi barre le chemin : elle s'arrête au contact
      if (r.verdict === 'a-juger' && !e.dernier) { arretes.add(e.pion); ticket(e.minute, 'rencontre', 'arbitre', [e.secteur, e.de], [e.pion, ...(r.cibles || [])], `${p.nom} à ${e.secteur} : ${r.raison}`); continue; }
      ou[e.pion] = e.secteur; arrive = true;
      if (centreDe(e.secteur)) dejaFait[e.pion] = { point: centreDe(e.secteur), minute: e.minute };
      e.note = noter(e.minute, e.dernier ? 'arrive' : 'passe', e.pion, e.secteur);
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
      if (fermee) { arretes.add(e.pion); ticket(e.minute, 'porte', 'moteur', [ici], [e.pion], `${p.nom} : ${I.libelle} — ${fermee[0]}, fermée`, { porte: fermee[0], ...(sape ? { moyen: 'sape' } : {}) }); continue; }
    }
    // le trébuchet bombarde d'où il est : le quartier (ou la batterie) que son ordre désigne (livret, chapitre 8)
    if (I.verbe === 'bombarder' && p.type === 'trebuchet') {
      arretes.add(e.pion);
      ticket(e.minute, 'bombarde', 'moteur', [ici], [e.pion], `${p.nom} : ${I.libelle}`, { engin: e.pion, vise: I.dest || null, cible: I.cible && parId[I.cible] ? I.cible : null });
      continue;
    }
    let r = classer({ types, pion: p, intention: I, ennemis: la, treve, arrive, amisSurPlace: amis, parId });
    // la portée du tir, faute de mieux : même quartier ou quartier voisin
    if (r.verdict === 'tir' && !voisinDe(ici, ou[r.cibles[0]])) r = { verdict: 'rien', raison: 'cible hors de portée (ni ce quartier ni un voisin)' };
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
      if (tenu.length && (p.equipements || []).includes('échelles')) escalade = true;
      else if (tenu.length) r = { verdict: 'a-juger', raison: `le rempart est tenu (${tenu.length} troupe(s)) et ${p.nom} n'a pas d'échelles : pas de mêlée du dehors, sauf porte ou brèche ouverte`, cibles: r.cibles };
    }
    if (arrive && e.note && ['combat', 'a-juger', 'face-a-face'].includes(r.verdict)) e.note.contact = true;
    if (r.verdict === 'combat') { arretes.add(e.pion); ticket(e.minute, 'combat', 'moteur', [ici], [e.pion, ...r.cibles], `${p.nom} : ${I.libelle} — ${r.raison}${escalade ? ' — par les échelles, le rempart est tenu' : ''}`, { attaquants: [e.pion], defenseurs: r.cibles, verbe: escalade ? 'assaillir-rempart' : I.verbe }); }
    else if (r.verdict === 'tir') ticket(e.minute, 'tir', 'moteur', [ici, ...new Set(r.cibles.map((id) => ou[id]).filter((s) => s && s !== ici))], [e.pion, ...r.cibles], `${p.nom} : ${I.libelle}`, { tireur: e.pion, cible: r.cibles[0] });
    else if (r.verdict === 'tir-d-occasion') occasions.push({ minute: e.minute, pion: e.pion, secteur: ici, cibles: r.cibles, libelle: I.libelle, ancien: !!I.ancien });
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
    if (combat) {
      const but = [...(combat.attaquants || []), ...(combat.defenseurs || [])].find(adverse);
      ticket(Math.max(c.minute, combat.minute), 'tir', 'moteur', [...new Set([c.secteur, ou[but]])], [c.pion, but], `${p.nom} : ${c.libelle} — l'ennemi attaque, elle tire`, { tireur: c.pion, cible: but });
    } else if (!c.ancien) ticket(c.minute, 'declenchement', 'arbitre', [c.secteur], [c.pion], `${p.nom} : ${c.libelle}, sans cible désignée — personne n'attaque : une troupe ennemie se découvre-t-elle à portée ? Sinon elle garde sa volée`, { en_vue: c.cibles });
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
  const valeurs = Object.values(horloges);
  return {
    evenements: evenements.sort((a, b) => a.minute - b.minute), tickets, faces, refus, horloges, treve, attendent: [...enAttente],
    canon: valeurs.length ? Math.min(...valeurs) : horizon,
    part_validee: valeurs.length ? valeurs.reduce((s, x) => s + x, 0) / (valeurs.length * horizon) : 1,
    pions: vivants.length,
  };
}
// Les verbes du catalogue que l'horloge sait ne PAS être un assaut ni un tir : des marches, des tenues, des travaux.
const VERBES_CONNUS = Object.fromEntries(['se-porter', 'se-replier', 'tenir', 'tenir-rempart', 'renforcer', 'placer-reserve', 'bloquer-porte', 'couper-route',
  'patrouiller', 'surveiller-route', 'rester', 'retenir-tir', 'relever', 'se-cacher', 'avancer-artere', 'contourner', 'masquer', 'mettre-surete', 'barricader',
  'reconnaitre', 'preparer-echelles', 'guetter-ciel', 'deplacer-engins', 'intercepter-messager', 'donner-alerte', 'sonder-rive', 'garder-tresor',
  'securiser-greniers', 'interdire-pillage', 'autoriser-pillage', 'bloquer-rade', 'tirer-dragon', 'se-poser', 'se-reposer', 'escorter', 'eteindre-feu', 'engager-reserve',
  // les verbes que l'arbitre peut donner en lisant un ordre en phrases (outils/horloge-tickets.mjs, VERBES_D_INTERPRETATION)
  'marcher', 'eteindre', 'garder', 'requisitionner',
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
      for (const o of feuille?.ordres || []) ordres.push({ siege: f.slice(8, -5), o });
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
