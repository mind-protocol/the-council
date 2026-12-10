// LES CONSIGNES PERMANENTES — ce que fait une troupe à qui personne n'a rien ordonné (livret, chapitre 13).
//
// Une troupe sans ordre n'est pas inerte : elle applique la consigne de son type à l'endroit où elle se trouve. Trois règles :
//   - elle ne change JAMAIS de quartier (une consigne fait prendre un poste ou tirer, elle ne fait pas marcher) ;
//   - TOUT ordre la remplace : un ordre de ce tour, un ordre d'un tour passé qu'elle poursuit, une marche en cours ;
//   - elle est ÉCRITE (donnees/consignes.json) et MONTRÉE : le pion porte `consigne` { id, libelle, tour }, que son camp lit.
//
// Ce module ne joue rien lui-même : il rend des ORDRES que l'horloge exécute comme les autres (outils/chronologie.mjs,
// preparerTour, les ajoute après les ordres des feuilles). Ils valent pour les deux camps.
//
//   consignesDuTour({ verite, carte, types, ordonnes, tour })  → [{ siege: null, o, depart: 0, sans_feuille: true, consigne: id }]
//       `ordonnes` : les ids des pions qui ont un ordre (neuf ou poursuivi). Écrit `consigne` sur les pions de `verite`
//       (et l'ôte de ceux qui ont un ordre) : seul qui écrit la vérité ensuite le garde.
//   lireConsignes()  → la table, réglages compris
// Essais : node outils/essais/consignes.essai.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { surRempart, piedDuMur, murDeLaVille, dansLesMurs } from './remparts.mjs';
import { alea } from './horloge-combat.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireOuNul = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const HORS = /déroute|rendu|détruit|abattu/;
const DEFAUT = { actif: true, non_combattants: ['train', 'macons', 'guet-et-seaux', 'pyromanciens', 'sapeurs'], ecart_m: 45, consignes: [] };

export function lireConsignes(fichier = path.join(ICI, 'donnees', 'consignes.json')) {
  const c = lireOuNul(fichier);
  return { ...DEFAUT, ...(c && typeof c === 'object' ? c : {}) };
}
const familleDe = (types, type) => { for (const [f, v] of Object.entries(types || {})) if (!f.startsWith('_') && v && typeof v === 'object' && type in v) return f; return null; };

/**
 * SE REMETTRE (livret, chapitre 10). « Ébranlé » ne dure pas toute la partie : une troupe ébranlée qui passe UN TOUR ENTIER
 * sans perdre un homme redevient « en ordre ». Appelé au début de chaque tour, avant les consignes. Le pion porte
 * `ebranle` : { tour, effectif } — le tour où on l'a vue ébranlée et son effectif alors ; au début du tour suivant, si
 * l'effectif n'a pas baissé, elle est remise. Si elle a encore perdu du monde, le compte repart. Rend les troupes remises.
 */
export function seRemettre(verite, tour, moment = null, { types = null } = {}) {
  // SE REMETTRE, SE RALLIER (livret, chapitre 10). Toutes les « ebranle_heures » (2) passées SANS PERDRE UN HOMME, une troupe
  // ébranlée ou en déroute qui n'a pas d'ennemi à « ralliement_m » (200 m) teste son moral : 2d6 au plus son moral, +1 près
  // d'un train ou d'un chef de son camp. Ébranlée : réussi, elle revient EN ORDRE. En déroute : le test est à −2 ; réussi,
  // elle redevient ÉBRANLÉE (et il lui faudra un second test pour revenir en ordre). Raté : rien ne s'aggrave, elle
  // retestera deux heures plus tard. L'ennemi trop près : pas de test, elle attend qu'il s'éloigne. Le moral perdu reste perdu.
  // Le pion porte `ebranle` : { tour, effectif, heure } — le début du compte. Le dé est tiré du tour et du pion : le même
  // appel rend le même résultat (preparerTour est aussi appelé pour prévoir, sans écrire).
  let C = {}; try { C = lireConsignes() || {}; } catch { /* réglages illisibles : les valeurs par défaut */ }
  const duree = Number(C.ebranle_heures) > 0 ? Number(C.ebranle_heures) : 2, portee = Number(C.ralliement_m) > 0 ? Number(C.ralliement_m) : 200;
  const h = moment && Number.isFinite(Number(moment.heure)) ? (Number(moment.jour) || 0) * 24 + Number(moment.heure) : null;
  const ecoule = (m) => (h !== null && Number.isFinite(m.heure) ? h - m.heure : tour - m.tour);
  const marque = (p) => { p.ebranle = { tour, effectif: p.effectif, ...(h !== null ? { heure: h } : {}) }; };
  const famille = (q) => (types ? Object.keys(types).find((k) => types[k] && typeof types[k] === 'object' && types[k][q.type]) : null) || null;
  const pions = verite?.pions || [], debout = (q) => q && q.effectif > 0 && !q.a_bord_de && !/d[ée]route|rendu/i.test(q.etat || '');
  const pres = (p, q) => ([p.x, p.y, q.x, q.y].every(Number.isFinite) ? Math.hypot(p.x - q.x, p.y - q.y) <= portee : q.secteur === p.secteur);
  // LE MORAL DE DÉPART (réglage du 10 décembre) : celui du type, ou celui que donnent les écarts du pion (outils/moteur.mjs, fiche).
  // Le test se fait contre lui ; le moral perdu ne compte plus pour se rallier, seulement pour les tests du combat.
  const depart = (q) => { const e = Number(q.ecarts?.moral); if (Number.isFinite(e)) return e; if (types) for (const [k, v] of Object.entries(types)) if (!k.startsWith('_') && v && typeof v === 'object' && v[q.type] && Number.isFinite(Number(v[q.type].moral))) return Number(v[q.type].moral); return Number(q.moral) || 0; };
  const remises = [], tests = [];
  for (const p of pions) {
    if (!p) continue;
    const ebr = /[ée]branl/i.test(p.etat || ''), der = /d[ée]route/i.test(p.etat || '');
    if (!(ebr || der) || !(p.effectif > 0) || p.a_bord_de) { delete p.ebranle; continue; }
    const m = p.ebranle;
    if (!m || !Number.isFinite(m.tour)) { marque(p); continue; }
    if (tour <= m.tour) continue;
    if (p.effectif < m.effectif) { marque(p); continue; }      // encore des pertes : le compte repart
    if (ecoule(m) < duree) continue;
    // UN TEST PAR TRANCHE DE DEUX HEURES ÉCOULÉES : après un tour d'accalmie de six heures, la troupe a eu trois occasions de
    // se remettre, pas une. Le test se fait toujours au début du tour ; il rattrape les heures du tour d'avant.
    const occasions = Math.max(1, Math.min(6, Math.floor(ecoule(m) / duree)));
    const ennemi = pions.find((q) => q !== p && debout(q) && q.camp && q.camp !== p.camp && q.camp !== 'peuple' && (!types || famille(q) === 'troupes') && pres(p, q));
    if (ennemi) continue;                                         // l'ennemi est trop près : pas de test, elle attend
    const appui = pions.find((q) => q !== p && q.camp === p.camp && pres(p, q) && ((q.type === 'train' && q.effectif > 0) || famille(q) === 'personnes')) || (p.capitaine_de_renom ? p : null);
    let enDeroute = der, change = false;
    for (let k = 0; k < occasions; k++) {
      const rng = alea(`${tour}|ralliement|${p.id}` + (k ? `|${k}` : '')), d1 = 1 + Math.floor(rng() * 6), d2 = 1 + Math.floor(rng() * 6);
      const seuil = depart(p) + (appui ? 1 : 0) + (enDeroute ? -2 : 0), reussi = d1 + d2 <= seuil;
      tests.push({ pion: p.id, nom: p.nom || p.id, de: enDeroute ? 'en déroute' : 'ébranlé', des: [d1, d2], seuil, appui: appui ? (appui === p ? 'son capitaine' : appui.nom || appui.id) : null, reussi, vers: reussi ? (enDeroute ? 'ébranlé' : 'en ordre') : null, ...(occasions > 1 ? { occasion: k + 1, sur: occasions } : {}) });
      if (!reussi) continue;                                      // raté : rien ne s'aggrave, l'occasion suivante
      change = true;
      { const remonte = depart(p) - 1; if ((Number(p.moral) || 0) < remonte) p.moral = remonte; }      // ralliée : au moins son moral de départ −1
      if (enDeroute) { p.etat = 'ébranlé'; enDeroute = false; p.ralliee_au_tour = tour; }
      else { p.etat = 'en ordre'; delete p.ebranle; p.remise_au_tour = tour; break; }
    }
    if (/[ée]branl|d[ée]route/i.test(p.etat || '')) marque(p);    // encore ébranlée ou en déroute : le compte repart
    if (!change) continue;
    remises.push(p.id);
  }
  return { remises, tests };
}
export function consignesDuTour({ verite, carte, types, ordonnes = new Set(), tour = 0, reglages = lireConsignes(), mur = murDeLaVille() } = {}) {
  const C = reglages, res = [], pions = verite?.pions || [];
  if (!C.actif) { for (const p of pions) delete p.consigne; return res; }
  const ligne = (id) => (C.consignes || []).find((l) => l.id === id) || null;
  const joue = (id) => { const l = ligne(id); return !!l && l.actif !== false && !l.deja; };
  const libelle = (id, repli) => ligne(id)?.libelle || repli;
  const secteur = (id) => carte?.secteurs?.find((s) => s.id === id) || null;
  const fiche = (p) => ({ ...(types?.[familleDe(types, p.type)]?.[p.type] || {}), ...(p.ecarts || {}) });
  const debout = (q) => q.effectif > 0 && !HORS.test(q.etat || '') && !q.a_bord_de;
  // les portes de la ville, par quartier du dedans
  const portes = {};
  for (const [cle, P] of Object.entries(verite?.portes || {})) if (P?.dedans) (portes[P.dedans] ||= []).push({ cle, P });
  const differes = new Set((verite?.ordres_differes || []).map((d) => d?.pion).filter(Boolean));
  const places = {};      // combien de troupes déjà postées par la consigne à chaque porte, ce tour
  for (const p of pions) {
    if (!p || !['noirs', 'verts'].includes(p.camp)) continue;
    const libre = debout(p) && p.secteur && !p.en_marche && !p.suite_a_faire && !ordonnes.has(p.id) && !differes.has(p.id) && familleDe(types, p.type) === 'troupes';
    if (!libre) { delete p.consigne; continue; }
    const f = fiche(p), combattant = !(C.non_combattants || []).includes(p.type);
    const sur = surRempart(p, { types, mur });
    const noter = (id, repli, plus = {}) => { p.consigne = { id, libelle: libelle(id, repli), tour, ...plus }; };
    // 1. sur un rempart, avec une arme de tir : elle tire à vue
    if (sur && combattant && (f.tir?.force || 0) > 0 && joue('tir-a-vue')) {
      noter('tir-a-vue', 'tire à vue du haut du rempart');
      res.push({ siege: null, depart: 0, sans_feuille: true, consigne: 'tir-a-vue',
        o: { unite: { id: p.id, nom: p.nom }, verbe: { id: 'tirer-vue', libelle: 'Tirer à vue (consigne permanente)' }, lieu: { secteur: { id: p.secteur, nom: secteur(p.secteur)?.nom || p.secteur } }, quand: 'immédiatement', consigne: 'tir-a-vue' } });
      continue;
    }
    // UNE TROUPE ÉBRANLÉE NE PREND PAS DE POSTE (livret, chapitre 10 : elle a reculé d'un passage et reste immobile). Si elle
    // est encore au créneau, elle y tire (ligne 1, à −1) ; mais elle ne remonte pas d'elle-même au rempart : il faut un ordre.
    if (/[ée]branl/i.test(p.etat || '')) { noter('se-remet', 'ébranlée : reste où elle est et se remet'); continue; }
    // 2. dans le quartier d'une porte, dans les murs, sans ennemi dans le quartier : elle monte sur le mur de la porte
    const ici = portes[p.secteur];
    if (!sur && ici && mur && combattant && !f.monte && joue('rempart-porte')) {
      const dansVille = !Number.isFinite(p.x) || !Number.isFinite(p.y) || dansLesMurs(p.x, p.y, mur.anneau);
      const ennemi = pions.some((q) => q.secteur === p.secteur && q.camp && q.camp !== p.camp && q.camp !== 'peuple' && debout(q) && familleDe(types, q.type) === 'troupes');
      if (dansVille && !ennemi) {
        // le point de la porte : entre le centre du quartier du dedans et celui du dehors, ramené sur le tracé du mur
        const milieu = ({ P }) => { const a = secteur(P.dedans)?.centre, b = secteur(P.dehors)?.centre; return a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a || null; };
        const d2 = (m) => (m && Number.isFinite(p.x) ? Math.hypot(m[0] - p.x, m[1] - p.y) : 0);
        const porte = ici.filter((x) => milieu(x)).sort((a, b) => d2(milieu(a)) - d2(milieu(b)))[0];
        const base = porte ? piedDuMur(...milieu(porte), { mur }) : null;
        if (base) {
          // les troupes d'une même porte s'étalent le long du mur, de part et d'autre, tous les `ecart_m`
          const k = (places[porte.cle] = (places[porte.cle] || 0) + 1) - 1, pas = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Number(C.ecart_m) || 45);
          const nx = base.dehors[0] - base.dedans[0], ny = base.dehors[1] - base.dedans[1], n = Math.hypot(nx, ny) || 1;
          const pt = piedDuMur(base.mur[0] + (-ny / n) * pas, base.mur[1] + (nx / n) * pas, { mur })?.dedans || base.dedans;
          const nom = porte.P.nom || porte.cle;
          noter('rempart-porte', 'tient le rempart de la porte', { porte: porte.cle, x: pt[0], y: pt[1] });
          res.push({ siege: null, depart: 0, sans_feuille: true, consigne: 'rempart-porte',
            o: { unite: { id: p.id, nom: p.nom }, verbe: { id: 'tenir-rempart', libelle: 'Tenir le rempart (consigne permanente)' }, lieu: { secteur: { id: p.secteur, nom: secteur(p.secteur)?.nom || p.secteur }, x: pt[0], y: pt[1], texte: `le rempart, ${nom}` }, quand: 'immédiatement', consigne: 'rempart-porte' } });
          continue;
        }
      }
    }
    // 3. partout ailleurs : elle tient son quartier (le moteur le fait déjà ; la consigne est seulement montrée)
    noter('tenir-quartier', 'tient son quartier');
  }
  return res;
}
