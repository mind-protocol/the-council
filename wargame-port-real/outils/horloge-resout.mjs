// L'HORLOGE QUI RÈGLE — deuxième pièce du jeu « par événements ».
//
// outils/horloge.mjs ANNONCE les rencontres ; outils/horloge-ecrit.mjs déplace les pions. Ce module RÈGLE, dans l'ordre du
// temps, les rencontres que le moteur sait calculer seul, et les écrit dans la vérité qu'on lui donne :
//   - un TIR      : force − protection + le temps qu'il fait, 2d6 ; 7+ 3 %, 9+ 6 %, 11+ 9 % de pertes et un test de moral ;
//                   une troupe tire une fois par heure et y laisse une réserve de flèches par appel ;
//   - un COMBAT ordinaire : par manches d'un quart d'heure (outils/horloge-combat.mjs), avec les entrées par défaut ;
//   - une PORTE   : bélier 1d6 (+2 si le rempart n'est pas défendu), haches 1d3, une fois par heure ;
//   - un DRAGON qui libère, supprime, brûle ou intimide : la libération ne déclenche ni tir ni flamme ; pour les autres,
//                   les batteries à 350 m tirent d'abord (7–8 il rompt, 9–10 une blessure, 11+ deux), puis l'action.
//                   Une troupe est « à découvert » si son quartier est hors les murs.
//                   Chasser un autre dragon (duel) et couvrir restent à l'arbitre.
// Ce sont les règles de outils/resoudre.mjs (tir, combat, porte), sans les drapeaux qui sont des jugements (cible abritée,
// tireur en hauteur, chef à l'avant, flanc) : l'arbitre les donnait à la main, l'horloge ne les devine pas.
//
// Le temps S'ARRÊTE à la première chose que l'horloge ne sait pas régler : une question à l'arbitre qui bloque, une
// rencontre d'un autre genre (dragon, navire), un combat hors de l'ordinaire. Rien n'est écrit au-delà de cette minute.
//
//   arret(r, horizon, { verite, types })      → { minute, raison: 'question' | 'rencontre' | 'combat hors ordinaire' | 'fin', ticket? }
//   regler(verite, r, { carte, types, horizon, tour, sansArret }) → { jusqu, raison, journal, deplaces, combats }
//   node outils/horloge-resout.mjs --comparer <dossier> [--de 2] [--a 18] [--sans-arret]
//        applique l'horloge à l'état d'avant chaque tour archivé et compare à l'état réel d'après. Des comptes seulement.
// Après un combat : non fini, il est inscrit dans verite.combats (crans acquis) ; le passage pris, l'assaillant entre et le
// défenseur se replie dans un quartier voisin sans ennemi (rendu s'il est en déroute sans issue, poursuivi par la cavalerie).
// Limites connues : la fuite des PERSONNES, le sort d'un chef, les effets de fin de tour restent au moteur de tour et à l'arbitre.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rejouerArchive, voisins } from './horloge.mjs';
import { positions, appliquer } from './horloge-ecrit.mjs';
import { alea, ouvrirCombat, manche, entreesParDefaut, horsOrdinaire, testerMoral, MINUTES_PAR_MANCHE, clePassage } from './horloge-combat.mjs';
import { ficheDe } from './horloge-rencontres.mjs';
import { sapeEnCours } from './posture-vue.mjs';
import { tempsA, effetsDe } from './meteo.mjs';
import { donnerAlarme, feuDonneAlarme } from './alarme.mjs';
import { HEURES_DE_JOUR, SCORPIONS_PAR_PASSE, campEngin, enginMuet } from './auto.mjs';
import { lireReglages as reglagesRemparts, surRempart, coupRetenu } from './remparts.mjs';
import { vuDenHaut } from './dragon-vu.mjs';
import { lirePlan, posteDehors, posteFour, FOUR_PCT, pointLieu, enceintesCloses } from './lieux-chateau.mjs';
const ENCEINTES_CLOSES = (() => { try { return enceintesCloses(); } catch { return ['donjon-rouge']; } })();
import { monterContre } from './colere.mjs';
import { domine as domineQuartier } from './vivres.mjs';
import { dansLeSeptuaire, sacrilege as sacrilegeSeptuaire } from './septuaire.mjs';
import { etatDeTournee, jetDePercee, payerLaPercee, ouPercer, jamaisRendue, direMods } from './encerclement.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const d6 = (rng) => 1 + Math.floor(rng() * 6);
const SAIT = new Set(['combat', 'tir', 'porte', 'bombarde', 'dragon', 'decrochage']);
// Les heures de sape déjà faites à une porte, quelle que soit la façon dont le compteur a été écrit (l'horloge, ou
// l'arbitre à la main : un nombre, « 2 », { heures: 2 }). Sans cela un compteur écrit à la main repartait de zéro.
export function heuresDeSape(P) {
  const s = P?.sape;
  if (Number.isFinite(s)) return Math.max(0, Math.floor(s));
  if (typeof s === 'string') { const m = s.match(/\d+/); return m ? Number(m[0]) : 0; }
  if (s && typeof s === 'object') { for (const k of ['heures', 'heure', 'h', 'faites', 'compte', 'n']) if (Number.isFinite(Number(s[k]))) return Math.max(0, Math.floor(Number(s[k]))); }
  return 0;
}
const SAPE_HEURES = 3;      // trois heures de sape au même endroit : la brèche (livret, chapitre 8)
const CONTACT_PORTE_M = 75; // marge pour la précision cartographique du pied de porte
const RANG = { dragon: 0, decrochage: 0, tir: 1, bombarde: 2, porte: 3, combat: 4 };
const ACTION_DRAGON = { 'supprimer-defense': 'supprimer', 'bruler-point': 'bruler', dechainer: 'liberer', intimider: 'intimider' };
const saitDragon = (t) => !!t.attend || (!!ACTION_DRAGON[t.verbe] && (ACTION_DRAGON[t.verbe] !== 'supprimer' || !!t.cible));       // un dragon qui attend son moment n'arrête rien
const profilOffensifManquant = (d) => ['endurance', 'taille', 'feu'].filter((k) => !Number.isFinite(d?.[k]));
const debout = (p) => p && p.effectif > 0 && !['en déroute', 'rendu'].includes(p.etat);
// LE CHEF NOMMÉ. Pour l'arbitre, « un chef nommé peut être à l'avant » suffit à sortir un combat de l'ordinaire. L'horloge
// prend la règle simple : le chef n'est à l'avant QUE si le pion le dit (chef_a_l_avant) ; un capitaine de renom qui n'a
// pas reçu cet ordre reste derrière ses hommes. Le sort du chef (blessé, pris) n'est pas tiré : limite connue.
const CHEF = /^un chef nommé/;
const horsOrd = (verite, types, attaquants, defenseurs) => horsOrdinaire({ verite, types, attaquants, defenseurs }).filter((x) => !CHEF.test(x));
const chefDevant = (verite, ids) => ids.some((id) => verite.pions.find((p) => p.id === id)?.chef_a_l_avant === true);

export const cleTicket = (t) => {
  // La même attaque autonome change de responsable quand on découvre une fiche incomplète.
  // Garde une clé stable pour que la réponse de l'arbitre ne soit pas redemandée en boucle.
  if (t.type === 'dragon' && t.dragon_libre && t.verbe === 'bruler-point') return `arbitre|dragon-libre|${t.dragon || t.pions?.[0] || ''}|${t.secteurs?.[0] || ''}`;
  const base = `${t.par}|${t.type}|${t.pions?.[0] || ''}|${t.secteurs?.[0] || ''}|${t.verbe || ''}`; // sans la minute
  if (t.type !== 'porte') return base;
  // Une porte déjà arbitrée reste mémorisée tant que l'ordre, l'ouvrage et la menace locale sont identiques.
  // Les ensembles sont triés : leur ordre de découverte dans la carte ne change pas la décision mémorisée.
  const menace = [...new Set([...(t.menace_locale || []), ...(t.en_vue || [])])].sort();
  const portes = [...new Set([...(t.portes_candidats || []), ...(t.porte ? [t.porte] : [])])].sort();
  return `${base}|${t.moyen || ''}|${JSON.stringify(portes)}|${JSON.stringify(t.porte_etat || null)}|${JSON.stringify(t.portes_etats || null)}|${JSON.stringify(t.ordre || null)}|${JSON.stringify(menace)}|${JSON.stringify(t.position_au_ticket || null)}`;
};
export function arret(r, horizon, { verite = null, types = null, vus = null } = {}) {
  const dans = (r.tickets || []).filter((t) => t.minute <= horizon).sort((a, b) => a.minute - b.minute || (a.par === 'arbitre' ? -1 : 1));
  for (const t of dans) {
    if (vus?.has(cleTicket(t))) continue;
    if (t.par === 'arbitre') { if (!t.asynchrone) return { minute: Math.max(0, t.minute), raison: 'question', ticket: t }; continue; }
    if (t.type === 'dragon' && t.dragon_libre && t.verbe === 'bruler-point') {
      const d = verite?.pions?.find((p) => p.id === t.dragon), manquants = profilOffensifManquant(d);
      if (manquants.length) {
        t.par = 'arbitre'; t.profil_incomplet = manquants;
        t.motifs = [`ARRÊT — ${d?.nom || t.dragon} est libre, mais son profil offensif est incomplet (${manquants.join(', ')} absent(s) de sa fiche). Complète les seules caractéristiques manquantes avant de résoudre cette passe ; aucun dégât ni dépense d’endurance n’est appliqué.`];
        return { minute: Math.max(0, t.minute), raison: 'question', ticket: t };
      }
    }
    if (!SAIT.has(t.type) || (t.type === 'dragon' && !saitDragon(t))) return { minute: Math.max(0, t.minute), raison: 'rencontre', ticket: t };
    if (t.type === 'combat' && verite && types && horsOrd(verite, types, t.attaquants || [], t.defenseurs || []).length) return { minute: Math.max(0, t.minute), raison: 'combat hors ordinaire', ticket: t };
  }
  return { minute: horizon, raison: 'fin' };
}

// etat, base : pour la boucle par événements (outils/horloge-boucle.mjs). `base` est la minute du tour où cet appel commence ;
// `etat` garde d'un appel à l'autre ce qui ne doit pas se refaire : { tirs: {id: minute}, fleches: [ids], faits: [clés], vus: Set }.
export function regler(verite, r, { carte, types, horizon = 60, tour = 0, sansArret = false, etat = null, base = 0, moment = null } = {}) {
  etat ||= {}; etat.tirs ||= {}; etat.fleches ||= []; etat.faits ||= []; etat.portes ||= {}; etat.moralTirs ||= {};
  const a = sansArret ? { minute: horizon, raison: 'fin' } : arret(r, horizon, { verite, types, vus: etat.vus || null });
  const jusqu = a.minute, journal = [], combats = [], prises = [], replis = [];
  const recents = { appui: [], gene: [], brule: [], intimide: [] }, dernierTir = etat.tirs, aTire = { has: (id) => etat.fleches.includes(id), add: (id) => etat.fleches.push(id) }, combatsFaits = new Set();
  const pion = (id) => verite.pions.find((p) => p.id === id);
  const ou = positions(r, jusqu);
  const la = (id) => ou[id]?.secteur || pion(id)?.secteur;
  const minuteAbsolue = (decalage) => Number.isFinite(moment?.jour) && Number.isFinite(moment?.heure)
    ? (moment.jour - 1) * 24 * 60 + (moment.heure - 1) * 60 + decalage
    : null;

  // les troupes qui montent à l échelle pendant ce morceau de temps (tickets de combat partis en escalade)
  const surEchelles = new Set((r.tickets || []).filter((t) => t.type === 'combat' && t.verbe === 'assaillir-rempart').flatMap((t) => t.attaquants || []));
  // L ABRI FACE AU DRAGON (livret, chapitre 10) : une troupe sur un rempart, ou postée dans un bâtiment, une tour ou une cave du
  // château, teste à +2 sous un dragon qui intimide et à +1 sous son feu ; couverte par une batterie amie en état à 350 m, +1 de plus
  const ABRI_CHATEAU = new Set(['batiment', 'tour', 'cave', 'passage', 'mur', 'porte']);
  let _planAbri;
  const abriDe = (p) => {
    if (surRempart(p, { types, R: reglagesRemparts() })) return true;
    if (!Array.isArray(p.postes) || !p.postes.length) return false;
    if (_planAbri === undefined) { try { _planAbri = JSON.parse(fs.readFileSync(path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'donnees', 'donjon.json'), 'utf8')); } catch { _planAbri = null; } }
    return !!_planAbri && p.postes.some((q) => ABRI_CHATEAU.has(_planAbri.lieux?.find((l) => l.id === q.lieu)?.genre));
  };
  const couverte = (p) => verite.pions.some((b) => b.camp === p.camp && b.id !== p.id && b.engins > 0 && !/détruit/.test(b.etat || '') && b.supprime_au_tour !== tour && (ficheDe(types, b).tir?.portee_m || 0) >= 300
    && (b.secteur === p.secteur || (Number.isFinite(b.x) && Number.isFinite(p.x) && Math.hypot(b.x - p.x, b.y - p.y) <= 350)));
  function tirer(t) {
    const T = pion(t.tireur), C = pion(t.cible);
    if (!debout(T) || !C || !(C.effectif > 0)) return;
    const conditionOrdre = `${t.ordre_condition?.quand || ''} ${t.ordre_condition?.condition || ''}`;
    const tirConditionnelSape = /\bsi\b/i.test(conditionOrdre) && /sape|mine|creus/i.test(conditionOrdre) && /visible|travail|ouvrage/i.test(conditionOrdre);
    if (tirConditionnelSape && !sapeEnCours(C)) {
      journal.push({ minute: t.minute, type: 'tir', tireur: T.id, cible: C.id, effet: `tir conditionnel annulé : ${C.nom} n'est plus au travail de sape` });
      return;
    }
    // Une consigne explicite peut réserver les traits de cette batterie aux dragons.
    // Refuser avant cadence, dé et dépense : un tir terrestre interdit ne consomme rien.
    if (T.tir_reserve === 'dragons' && C.taille === undefined) {
      journal.push({ minute: t.minute, type: 'tir', tireur: T.id, cible: C.id, effet: 'tir interdit par la réserve explicite des traits contre les dragons' });
      return;
    }
    if (t.position_tireur?.vers && Number.isFinite(t.position_tireur.vers.x) && Number.isFinite(t.position_tireur.vers.y)) {
      const { de, vers, distance_m } = t.position_tireur;
      T.x = vers.x; T.y = vers.y;
      journal.push({ minute: t.minute, type: 'avance-au-tir', pion: T.id, cible: C.id, distance_m, de, vers,
        effet: `${T.nom} avance de ${distance_m} m vers ${C.nom} pour entrer à portée` });
    }
    // DANS UNE ENCEINTE CLOSE, la portée se mesure de poste à poste sur le plan du château : « même quartier » ne suffit
    // pas (de la Poterne à la barbacane il y a plus qu'une portée d'arbalète). Hors de portée : pas de tir, pas de trait dépensé.
    if ((ENCEINTES_CLOSES.includes(T.secteur) || ENCEINTES_CLOSES.includes(C.secteur)) && ((T.postes || []).length || (C.postes || []).length)) {
      const portee = ficheDe(types, T).tir?.portee_m || 0, MARGE_LIEU_M = 40;
      let plan = null; try { plan = lirePlan(); } catch { plan = null; }
      const pts = (q) => { const l = (Array.isArray(q.postes) ? q.postes : []).map((z) => (plan?.lieux || []).find((y) => y.id === z.lieu)).filter(Boolean).map((l2) => pointLieu(plan, l2)).filter(Boolean); return l.length ? l : Number.isFinite(q.x) && Number.isFinite(q.y) ? [[q.x, q.y]] : []; };
      const A = pts(T), B = pts(C);
      if (portee > 0 && A.length && B.length) {
        let d = Infinity; for (const a of A) for (const b of B) d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1]));
        if (d > portee + MARGE_LIEU_M) { journal.push({ minute: t.minute, type: 'tir', tireur: T.id, cible: C.id, effet: 'hors de portée : ' + Math.round(d) + ' m de poste à poste, pour une portée de ' + portee + ' m (plus ' + MARGE_LIEU_M + ' m : une troupe tient un lieu, pas son centre)' }); return; }
      }
    }
    // Une fois par heure ; les arbalétriers une heure sur deux. La minute absolue sur le pion survit aux tours et aux reprises.
    const ecoule = base + t.minute, maintenantAbsolu = minuteAbsolue(ecoule), intervalle = /arbal/i.test(T.type || '') ? 120 : 60;
    const precedentAbsolu = Number.isFinite(T.a_tire_minute_absolue) ? T.a_tire_minute_absolue : null;
    if (maintenantAbsolu !== null && precedentAbsolu !== null && maintenantAbsolu - precedentAbsolu < intervalle) return;
    // Repli pour les appels sans horloge de campagne et pour deux tirs dans le même tour.
    if (dernierTir[T.id] !== undefined && ecoule - dernierTir[T.id] < intervalle) return;
    const force = ficheDe(types, T).tir?.force || 0;
    if (!force || (T.fleches !== undefined && T.fleches <= 0)) { journal.push({ minute: t.minute, type: 'tir', effet: 'pas de traits' }); return; }
    let mod = force - (ficheDe(types, C).protection || 0);
    try { for (const [n] of effetsDe(tempsA(verite)).tirs || []) mod += n; } catch { /* pas de temps connu : pas de modificateur */ }
    // le rempart (livret, chapitre 6) : cible sur un rempart −2, tireur sur un rempart +1 ; entre deux remparts, rien
    const RR = reglagesRemparts(), cibleHaut = surRempart(C, { types, R: RR }), tireurHaut = surRempart(T, { types, R: RR });
    if (cibleHaut && !tireurHaut) mod -= 2; else if (tireurHaut && !cibleHaut) mod += 1;
    // la troupe qui dresse ses échelles au pied du mur est une cible facile (table du chapitre 6 : cible sur une échelle, +2)
    if (/[ée]branl/i.test(T.etat || '')) mod -= 1;      // une troupe ébranlée tire mal (chapitre 6)
    const auxEchelles = surEchelles.has(C.id) && !cibleHaut;      // déjà sur le parapet : elle ne dresse plus rien, pas de +2
    if (auxEchelles) mod += 2;
    const rng = alea(`${tour}|tir|${T.id}|${C.id}|${base + t.minute}`), des = [d6(rng), d6(rng)], total = des[0] + des[1] + mod;
    const distance_m = [T.x, T.y, C.x, C.y].every(Number.isFinite) ? Math.round(Math.hypot(T.x - C.x, T.y - C.y)) : null;
    const p = Math.round((total >= 11 ? 9 : total >= 9 ? 6 : total >= 7 ? 3 : 0) * 1.44 * 10) / 10; // +20 % supplémentaire le 11 décembre
    dernierTir[T.id] = ecoule;
    if (maintenantAbsolu !== null) T.a_tire_minute_absolue = maintenantAbsolu;
    if (T.fleches !== undefined && !aTire.has(T.id)) { T.fleches -= 1; aTire.add(T.id); }
    let perte = 0, moral = null;
    if (p) {
      // sur un rempart, la cible est en file sur le chemin de ronde : `exposes_max` hommes au plus sont pris par le tir
      const exposes = cibleHaut && Number(RR.exposes_max) > 0 ? Math.min(C.effectif, Number(RR.exposes_max)) : C.effectif;
      perte = Math.min(C.effectif, Math.round((exposes * p) / 100));
      C.effectif -= perte; const m = Math.round(perte / 2); if (m) C.morts = (C.morts || 0) + m;
      recents.appui.push(C.id);
      if (total >= 9 && total <= 10) recents.gene.push(C.id);
      const dejaEbranlee = /[ée]branl/i.test(C.etat || '');
      const heureAbsolue = Math.floor((maintenantAbsolu ?? ecoule) / 60), derniereHeureMoral = etat.moralTirs[C.id];
      // Une salve qui reprend des hommes à une troupe déjà ébranlée force un test, même sous 11 ; une cible ne subit
      // toutefois qu'un test de moral causé par les tirs dans la même heure, quelle que soit la batterie qui tire.
      if ((total >= 11 || (dejaEbranlee && perte > 0)) && derniereHeureMoral !== heureAbsolue) {
        moral = testerMoral(types, C, {}, rng);
        etat.moralTirs[C.id] = heureAbsolue;
      }
    }
    journal.push({ minute: t.minute, ...(maintenantAbsolu !== null ? { minute_absolue: maintenantAbsolu } : {}), type: 'tir', tireur: T.id, cible: C.id, ...(la(T.id) && la(T.id) === la(C.id) ? { melee: [T.id, C.id] } : {}), des, mod, ...(distance_m !== null ? { distance_m } : {}), total, pertes_pct: p, perte, moral, ...(cibleHaut && !tireurHaut ? { rempart: 'cible sur le rempart, −2' } : tireurHaut && !cibleHaut ? { rempart: 'tireur sur le rempart, +1' } : {}), ...(auxEchelles ? { echelles: 'cible qui dresse ses échelles, +2' } : {}) });
  }

  function combattre(t) {
    const att = (t.attaquants || []).filter((id) => debout(pion(id)));
    let def = (t.defenseurs || []).filter((id) => debout(pion(id)));
    const s = t.secteurs[0];
    if (t.reprise && def.length) {
      const lieuACombat = positions(r, t.minute);
      def = def.filter((id) => {
        const p = pion(id), secteurPion = lieuACombat[id]?.secteur || p.secteur;
        if (secteurPion === s) return true;
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
        return (carte.portes || []).some((porte) => ((porte.dedans === s && porte.dehors === secteurPion) || (porte.dehors === s && porte.dedans === secteurPion))
          && Number.isFinite(porte.x) && Number.isFinite(porte.y) && Math.hypot(p.x - porte.x, p.y - porte.y) <= 100);
      });
    }
    if (!att.length || !def.length) {
      if (t.reprise && att.length) journal.push({ minute: t.minute, type: 'combat', secteur: s, laisse: 'contact rompu', attaquants: att, defenseurs: def });
      return;
    }
    const hors = horsOrd(verite, types, att, def);
    if (hors.length) { journal.push({ minute: t.minute, type: 'combat', secteur: t.secteurs[0], laisse: 'hors de l\'ordinaire', raisons: hors }); return; }   // seulement avec sansArret
    for (const id of [...att, ...def]) pion(id).combat_au_tour = tour;      // la trace d'une mêlée de l'horloge : une foule qui s'est battue ne s'épuise pas à l'aube (outils/peuple.mjs, emeutes)
    const de = la(att[0]);
    const lien = de && de !== s ? voisins(carte, de).find((l) => l.autre === s) || null : null;
    const entrees = entreesParDefaut({ verite, carte, types, attaquants: att, defenseurs: def, secteur: s, lien, verbe: t.verbe || null, recents });
    entrees.chefAtt = chefDevant(verite, att); entrees.chefDef = chefDevant(verite, def);
    // LA TROUPE TOURNÉE (outils/encerclement.mjs) : prise de face et de flanc, l'assaillant a +2 ; elle teste son moral une
    // fois par tour de combat, et se rend sur un raté (la garde jurée, jamais)
    const tourn = def.map((id) => etatDeTournee({ verite, carte, types, p: pion(id), secteur: s, attaquePar: de && de !== s ? de : null })).find((x) => x.tournee) || null;
    if (tourn) entrees.flanc = true;
    const encercles = [];
    const testerEncercles = () => {
      for (const id of def) {
        const q = pion(id);
        if (!debout(q) || jamaisRendue(q) || q.encercle_teste_au_tour === tour) continue;
        q.encercle_teste_au_tour = tour; q.encerclee_au_tour = tour;
        const res = testerMoral(types, q, {}, alea(`${tour}|encerclee|${q.id}`));
        if (res !== 'tient') q.etat = 'rendu';
        encercles.push({ pion: q.id, moral: res, rendue: res !== 'tient' });
      }
    };
    if (att.every((id) => pion(id)?.combat_arbitre_au_tour === tour) && def.some((id) => pion(id)?.combat_arbitre_au_tour === tour)) {
      journal.push({ minute: t.minute, type: 'combat', secteur: s, laisse: 'déjà réglé à la main par l\'arbitre cette heure : l\'horloge ne le rejoue pas', attaquants: att, defenseurs: def });
      return;
    }
    const clePhysique = clePassage(s, entrees.passage);
    const c = ouvrirCombat({ id: `${tour}|${clePhysique}|${att.join('+')}`, secteur: s, cle: clePhysique, attaquants: att, defenseurs: def, entrees, camp: pion(att[0]).camp, debut: t.minute });
    if (combatsFaits.has(c.cle)) return;                          // le même combat annoncé deux fois (l'ordre et la reprise)
    combatsFaits.add(c.cle);
    const deja = verite.combats?.[c.cle];                         // état canonique du passage, quel que soit le tour
    // Migration des anciens combats manuels indexés par leur libellé libre. On ne les fusionne que si le libellé nomme
    // ce passage physique et si les camps et les participants se recoupent des deux côtés.
    const normaliser = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    const nomSecteur = normaliser(carte.secteurs?.find((x) => x.id === s)?.nom || s);
    const legacy = Object.entries(verite.combats || {}).find(([k, x]) => {
      if (k === c.cle || x.secteur || x.passage || Number.isFinite(x.quarts) || !Array.isArray(x.attaquants) || !Array.isArray(x.defenseurs)) return false;
      if (!nomSecteur || !normaliser(x.nom || k).includes(nomSecteur) || x.attaquant !== pion(att[0]).camp) return false;
      const recoupe = (a, b) => a.filter((id) => b.includes(id)).length;
      return recoupe(x.attaquants, att) > 0 && recoupe(x.defenseurs, def) > 0;
    });
    if (legacy) delete verite.combats[legacy[0]];
    if (deja) {
      c.effort = deja.effort || Object.fromEntries([...att, ...def].map((id) => [id, { quarts: (deja.manches || 0) % 4, heures: Math.floor((deja.manches || 0) / 4) }]));
      c.quarts = Number.isFinite(deja.quarts) ? deja.quarts : (Number(deja.crans) || 0) * 4;
      c.manches = deja.manches || 0;
      if (deja.tour === tour && deja.prochaine !== undefined) { c.debut = deja.debut ?? c.debut; c.id = deja.id || c.id; }
    }
    if (legacy) c.quarts += (Number(legacy[1].crans) || 0) * 4;
    const avant = [...att, ...def].map((id) => pion(id).effectif);
    // l escalade commence par dresser les échelles : dresser_min minutes au pied du mur avant la première manche
    const dresser = c.passage === 'escalade' && !deja ? Number(reglagesRemparts().dresser_min) || 0 : 0;
    let m = deja && deja.tour === tour && deja.prochaine !== undefined ? deja.prochaine - base : t.minute + dresser + MINUTES_PAR_MANCHE;
    for (; m <= jusqu && !c.fini; m += MINUTES_PAR_MANCHE) { manche(verite, types, c); if (tourn) testerEncercles(); }
    c.prochaine = base + m;
    const perte = [...att, ...def].map((id, i) => avant[i] - pion(id).effectif);
    combats.push(c);
    journal.push({ minute: t.minute, fin_minute: Math.max(t.minute, m - MINUTES_PAR_MANCHE), type: 'combat', secteur: s, melee: [...def, ...att.filter((id) => la(id) === s)], acteurs: [...att, ...def], passage: c.passage, manches: c.manches, quarts: c.quarts, fini: c.fini, issue: c.issue, pertes_att: perte.slice(0, att.length).reduce((x, y) => x + y, 0), pertes_def: perte.slice(att.length).reduce((x, y) => x + y, 0) });
    const J = journal[journal.length - 1], camp = pion(att[0]).camp, cle = c.cle;
    if (dresser) J.dresse_min = dresser;
    if (tourn) J.tournee = { tenues: tourn.tenues, flanc: "défenseur tourné : pris de face et de flanc, l'assaillant a +2", moral: encercles };
    // l assaut à l échelle repoussé : les échelles restent au pied du mur
    if (c.fini && c.passage === 'escalade' && /assaillant/.test(c.issue || '') && reglagesRemparts().echelles_perdues) { for (const id of att) { const q = pion(id); if ((q.equipements || []).includes('échelles')) { q.equipements = q.equipements.filter((x) => x !== 'échelles'); J.echelles_perdues = (J.echelles_perdues || 0) + 1; } } }
    // combat de rue dans les murs : la colère du quartier monte contre l'assaillant
    const S = verite.secteurs?.[s];
    if (S && ['ruelle', 'rue', 'artere'].includes(c.passage) && carte.secteurs.find((x) => x.id === s)?.dedans) {
      if (domineQuartier(verite, s) === camp) J.colere = 'inchangée : l\'assaillant domine le quartier, il en chasse un reste';      // outils/vivres.mjs, domine
      // une foule qui attaque (camp « peuple ») : la colère monte contre ceux qui l'ont reçue, jamais contre le peuple (livret, depuis le tour 48)
      else { const contre = camp === 'peuple' ? pion(def[0]).camp : camp; colere(S, 1, contre); if (contre !== camp) J.colere = `combat lancé par une foule : +1 contre les ${contre}`; }
    }
    // SACRILÈGE : un combat dans l'enclos du vieux septuaire (outils/septuaire.mjs) — une fois par combat
    try {
      if ([...att, ...def].some((id) => dansLeSeptuaire(pion(id)))) {
        const x = sacrilegeSeptuaire(verite, camp, { tour, raison: 'combat dans le vieux septuaire', cle: `horloge|${tour}|${cle}` });
        if (x) J.sacrilege = `on s'est battu dans le vieux septuaire : colère +${x.colere} contre les ${x.camp} dans ${x.quartiers} quartiers dans les murs`;
      }
    } catch { /* pas de plan du septuaire */ }
    verite.combats ||= {};
    if (!c.fini) { verite.combats[cle] = { crans: Math.floor(c.quarts / 4), quarts: c.quarts, manches: c.manches, effort: c.effort, prochaine: c.prochaine, debut: c.debut, id: c.id, attaquant: camp, attaquants: att, defenseurs: def, tour, dernier_effet: c.dernier_effet || null }; return; }
    delete verite.combats[cle];
    if (!['passage pris', 'défenseur en déroute', 'plus de défenseur'].includes(c.issue)) return;
    // une sortie victorieuse compte au score (livret, chapitre 15 : « ce que le défenseur a fait »)
    if (t.verbe === 'faire-sortie') { verite.exploits ||= {}; (verite.exploits[camp] ||= {}).sorties = (verite.exploits[camp].sorties || 0) + 1; J.sortie_victorieuse = true; }
    prises.push({ s, att });
    // le défenseur chassé se replie dans un quartier voisin sans ennemi (de préférence auprès des siens) ; en déroute et
    // sans issue, il se rend. Des cavaliers ou un dragon parmi les assaillants poursuivent la déroute : 20 % de plus.
    const monte = att.map(pion).find((q) => debout(q) && (q.type === 'dragon' || /cheval|lance|caval/i.test(`${q.type} ${ficheDe(types, q).nom || ''} ${q.nom}`)));
    J.replis = 0; J.rendus = 0; J.poursuivis = 0;
    for (const id of def) {
      const p = pion(id); if (!p || !(p.effectif > 0)) continue;
      const libres = voisins(carte, s).filter((l) => l.par !== 'eau' && l.autre !== de && carte.secteurs.find((x) => x.id === l.autre)?.nature !== 'eau'
        && !verite.pions.some((x) => x.secteur === l.autre && x.camp !== p.camp && x.camp !== 'peuple' && debout(x)));
      const issue = libres.find((l) => verite.pions.some((x) => x.id !== p.id && x.secteur === l.autre && x.camp === p.camp && debout(x))) || libres[0];
      if (!issue) {
        if (p.etat === 'en déroute') { p.etat = 'rendu'; J.rendus++; continue; }
        if (!debout(p) || ficheDe(types, p).famille !== 'troupes') continue;
        // chassée de son quartier et TOURNÉE : elle perce (2d6 ≥ 7, −10 %) ou reste encerclée et teste son moral
        const nuitP = !!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR;
        const jp = jetDePercee({ verite, types, p, nuit: nuitP, rng: alea(`${tour}|percee-chassee|${p.id}`) });
        const P = { pion: p.id, des: jp.des, mods: direMods(jp.mods), total: jp.total, passe: jp.passe };
        (J.percees ||= []).push(P);
        if (jp.passe) { const vers = ouPercer({ verite, carte, types, p, secteur: s, sauf: de }); P.perte = payerLaPercee(p); P.vers = vers; if (vers) { replis.push({ id, vers }); J.replis++; } continue; }
        p.encerclee_au_tour = tour;
        if (jamaisRendue(p)) { P.issue = 'garde jurée : elle ne se rend pas, elle reste et se bat'; continue; }
        const res = testerMoral(types, p, {}, alea(`${tour}|encerclee|${p.id}`)); P.moral = res;
        if (res !== 'tient') { p.etat = 'rendu'; J.rendus++; P.issue = 'encerclée, elle se rend'; } else P.issue = 'encerclée, elle tient où elle est';
        continue;
      }
      if (p.etat === 'en déroute' && monte && p.poursuivi_au_tour !== tour) { const perte = Math.round(p.effectif * 0.2); p.effectif -= perte; const m = Math.round(perte / 2); if (m) p.morts = (p.morts || 0) + m; p.poursuivi_au_tour = tour; J.poursuivis++; }
      replis.push({ id, vers: issue.autre });
      J.replis++;
    }
  }

  // ---------------------------------------------------------------- les dragons (chapitre 9, comme outils/resoudre.mjs et outils/auto.mjs)
  function blesser(d, n) {
    d.blessures = (d.blessures || 0) + n;
    d.endurance_max = Math.max(0, (d.endurance_max ?? d.endurance ?? 0) - n);
    d.endurance = Math.min(d.endurance ?? 0, d.endurance_max);
    d.feu = Math.max(0, (d.feu || 0) - n);
    if (d.blessures >= d.taille) d.etat = 'abattu';
  }
  const brouillard = () => { try { return !!tempsA(verite).brouillard; } catch { return false; } };
  function scorpions(d, { point, secteur, visee }, rng) {          // rend { tirs, blessures, a_lieu }
    const batteries = verite.pions.filter((b) => {
      if (!b.engins || !b.camp || campEngin(b) === d.camp || enginMuet(b) || b.supprime_au_tour === tour) return false;
      if (b === visee) return true;
      if (point && Number.isFinite(b.x) && Number.isFinite(b.y)) return Math.hypot(b.x - point[0], b.y - point[1]) <= 350;
      return b.secteur === secteur;
    });
    if (batteries.length > SCORPIONS_PAR_PASSE) {      // tir groupé : la batterie visée, puis les plus proches ; les autres n'ont pas l'angle
      const loin = (b) => (b === visee ? -1 : point && Number.isFinite(b.x) && Number.isFinite(b.y) ? Math.hypot(b.x - point[0], b.y - point[1]) : 350);
      batteries.sort((a, b) => loin(a) - loin(b));
      batteries.length = SCORPIONS_PAR_PASSE;
    }
    // fumée ou nuit (livret, chapitre 9) : −2, une seule fois — la nuit, le brouillard, ou le feu dans le quartier de la batterie ou sous le dragon
    const nuit = !!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR, brule = (sid) => (verite.secteurs?.[sid]?.feu || 0) >= 1;
    let rompu = false, blessures = 0;
    for (const b of batteries) {
      const fumee = nuit || brouillard() || brule(b.secteur) || brule(secteur);
      const d1 = d6(rng), d2 = d6(rng), total = d1 + d2 + Math.floor(b.engins / 2) - Math.ceil((d.taille || 0) / 2) + (b === visee ? 1 : 0) + (fumee ? -2 : 0);
      const n = total >= 11 ? 2 : total >= 9 ? 1 : 0;
      if (n) { blesser(d, n); blessures += n; } else if (total >= 7) rompu = true;
      if (d1 + d2 === 12) { const c = d6(rng); if (c <= 2) d.etat_cavalier = 'mort'; else if (c <= 4) d.etat_cavalier = 'blessé'; }
      if (d.etat === 'abattu' || d.etat_cavalier === 'mort') break;
    }
    // d'où part chaque trait : le lieu où le pion est posté, à défaut son quartier (le nom d'une batterie peut dire autre chose)
    let plan = null; try { plan = lirePlan(); } catch { plan = null; }
    const depuis = batteries.map((b) => {
      const l = (Array.isArray(b.postes) ? b.postes : []).map((x) => (plan?.lieux || []).find((q) => q.id === x.lieu)).find(Boolean);
      const sect = carte.secteurs.find((x) => x.id === b.secteur)?.nom || b.secteur || null;
      return { batterie: b.id, lieu: l ? l.nom || l.id : null, secteur: sect };
    });
    return { tirs: batteries.length, depuis, blessures, a_lieu: !(rompu || d.etat === 'abattu' || d.etat_cavalier === 'mort') };
  }
  const colere = (s, n, contre) => monterContre(s, n, contre);      // le compte signé, le même partout (outils/colere.mjs)
  function feu(sid, niveau, contre) {                              // mettre le feu, sans l'explosion de la Guilde (laissée à l'arbitre)
    const s = verite.secteurs?.[sid]; if (!s || niveau <= (s.feu || 0)) return;
    if (contre === 'noirs' || contre === 'verts') s.feu_par = s.feu_par === 'noirs' ? 'noirs' : contre;      // qui a allumé (outils/resoudre.mjs, score)
    for (let n = (s.feu || 0) + 1; n <= niveau; n++) {
      colere(s, [1, 1, 2][n - 1], contre);
      if (n === 3) for (const v of voisins(carte, sid)) { const sv = verite.secteurs[v.autre]; if (sv && carte.secteurs.find((x) => x.id === v.autre)?.nature !== 'eau') colere(sv, 1, contre); }
    }
    s.feu = niveau; s.a_brule = true;
    if (feuDonneAlarme(carte.secteurs.find((x) => x.id === sid))) donnerAlarme(verite, tour);
  }
  function feuDeDragon(sid, niveau, d) {
    const s = verite.secteurs?.[sid]; if (!s) return;
    // dans une enceinte close (le château) : pas de colère, « feu_par » sur le secteur (voir outils/resoudre.mjs, feuDeDragon)
    if (ENCEINTES_CLOSES.includes(sid)) {
      const avant = s.feu || 0, n = Math.min(3, Math.max(niveau, avant + 1)), c = d.camp;
      if (n >= 3 && avant < 3) for (const v of voisins(carte, sid)) { const sv = verite.secteurs[v.autre]; if (sv && carte.secteurs.find((x) => x.id === v.autre)?.nature !== 'eau') colere(sv, 1, c); }
      s.feu = n; s.a_brule = true;
      if (c === 'noirs') s.feu_des_noirs = Math.max(s.feu_des_noirs || 0, n);
      s.feu_par = s.feu_par === 'noirs' ? 'noirs' : c;
      if (feuDonneAlarme(carte.secteurs.find((x) => x.id === sid))) donnerAlarme(verite, tour);
      return;
    }
    if (!carte.secteurs.find((x) => x.id === sid)?.dedans) return feu(sid, niveau, d.camp);
    feu(sid, Math.min(3, Math.max(niveau, (s.feu || 0) + 1)), d.camp);
    colere(s, 1, d.camp);
  }
  function voler(t) {
    const d = pion(t.dragon), action = ACTION_DRAGON[t.verbe], sid0 = t.vise || (t.cible ? pion(t.cible)?.secteur : null);
    let cible = t.cible ? pion(t.cible) : null, ciblePoint = null;
    // BRÛLER UN POINT DU CHÂTEAU : sans cible nommée, le feu prend la troupe ennemie postée au point visé (à 60 m au plus,
    // la plus proche), et non le secteur entier. Personne au point : la règle du secteur reste (le quartier brûle).
    if (d && action === 'bruler' && !cible && !t.frappe_zone && Array.isArray(t.point) && ENCEINTES_CLOSES.includes(sid0)) {
      let plan = null; try { plan = lirePlan(); } catch { plan = null; }
      const pts = (q) => { const l = (Array.isArray(q.postes) ? q.postes : []).map((z) => (plan?.lieux || []).find((y) => y.id === z.lieu)).filter(Boolean).map((l2) => pointLieu(plan, l2)).filter(Boolean); return l.length ? l : Number.isFinite(q.x) && Number.isFinite(q.y) ? [[q.x, q.y]] : []; };
      let mieux = null;
      for (const q of verite.pions) {
        if (q.secteur !== sid0 || !q.camp || q.camp === d.camp || q.camp === 'peuple' || !(q.effectif > 0) || q.etat === 'en déroute') continue;
        const dist = Math.min(...pts(q).map((c) => Math.hypot(c[0] - t.point[0], c[1] - t.point[1])), Infinity);
        if (dist <= 60 && (!mieux || dist < mieux.dist)) mieux = { q, dist };
      }
      if (mieux) { cible = mieux.q; ciblePoint = Math.round(mieux.dist); }
    }
    const sid = sid0 || cible?.secteur;
    if (t.attend || !d || !action) return;
    const fait = `dragon|${d.id}|${t.verbe}|${t.cible || t.vise || ''}`;
    if (etat.faits.includes(fait)) return;                        // déjà fait dans ce tour
    etat.faits.push(fait);
    if (action === 'bruler' && !cible && !t.frappe_zone) { journal.push({ minute: t.minute, type: 'dragon', dragon: d.id, action, secteur: sid, effet: 'aucune cible compatible confirmée : frappe annulée, pas de feu de secteur' }); return; }
    // l'horloge ne se tait plus quand elle ne fait rien : l'arbitre lisait « réglé » sans trouver quoi
    // un dragon LIBRE (outils/dragon-libre.mjs) agit sans cavalier : seul « abattu » l'arrête
    if (d.etat === 'abattu' || (d.etat_cavalier === 'mort' && !t.dragon_libre)) { journal.push({ minute: t.minute, type: 'dragon', dragon: d.id, action, secteur: sid, effet: "dragon ou cavalier hors de combat : rien n'est fait" }); return; }
    const j = { minute: t.minute, type: 'dragon', dragon: d.id, action, secteur: sid, ...(ciblePoint != null ? { cible: cible.id, cible_lue: 'la troupe postée au point visé (' + ciblePoint + ' m) : passe sur elle, pas sur tout le secteur' } : {}) };
    if (action === 'liberer') {
      const dejaLibre = d.libre === true;
      d.libre = true;
      j.effet = dejaLibre ? 'déjà libéré : aucune attaque ni flamme' : 'chaînes retirées : dragon libre, aucune attaque ni flamme';
      journal.push(j);
      return;
    }
    if (action === 'supprimer' && !cible) { journal.push({ ...j, effet: "cible introuvable : rien n'est fait" }); return; }
    if (t.dragon_libre && action === 'bruler') {
      const manquants = profilOffensifManquant(d);
      if (manquants.length) { journal.push({ ...j, effet: `profil offensif incomplet (${manquants.join(', ')} absent(s)) : passe suspendue, aucun dégât ni dépense d'endurance` }); return; }
    }
    if (action !== 'intimider') { if ((d.endurance ?? 0) <= 0) { journal.push({ ...j, effet: 'plus d\'endurance' }); return; } d.endurance -= 1; }
    const rng = alea(`${tour}|dragon|${d.id}|${t.verbe}|${base + t.minute}`);
    const point = cible && Number.isFinite(cible.x) && Number.isFinite(cible.y) ? [cible.x, cible.y] : carte.secteurs.find((x) => x.id === sid)?.centre || null;
    const sc = scorpions(d, { point, secteur: sid, visee: cible?.engins !== undefined ? cible : null }, rng);
    Object.assign(j, { batteries: sc.tirs, blessures: sc.blessures, a_lieu: sc.a_lieu });
    if (sc.tirs) j.traits_partis_de = sc.depuis;
    // intimider est léger tant que personne ne tire ; sous les traits, la passe coûte 1 d'endurance, réussie ou non
    if (action === 'intimider' && sc.tirs > 0 && d.etat !== 'abattu' && (d.endurance ?? 0) > 0) { d.endurance -= 1; j.endurance = `−1 (intimider sous les traits) → ${d.endurance}`; }
    if (!sc.a_lieu) { journal.push(j); return; }
    if (action === 'supprimer') {
      const total = d6(rng) + d6(rng) + (d.feu || 0);
      if (total >= 10) cible.supprime_au_tour = tour;
      if (total >= 13 && cible.engins !== undefined) { cible.etat = 'détruite'; cible.engins = 0; }
      j.effet = total >= 13 && cible.engins === 0 ? 'détruite' : total >= 10 ? 'supprimée' : 'tient';
    } else if (action === 'bruler') {
      if (cible && cible.nefs !== undefined) { const n = d6(rng); cible.nefs = Math.max(0, cible.nefs - n); j.nefs = n; j.moral = cible.moral !== undefined ? testerMoral(types, cible, {}, rng) : null; }
      else if (cible && cible.effectif > 0) {
        // à découvert : hors les murs, ou postée dans un lieu « dehors » du plan du château (outils/lieux-chateau.mjs)
        let lieuDehors = null; try { lieuDehors = posteDehors(lirePlan(), cible); } catch { lieuDehors = null; }
        const decouvert = !carte.secteurs.find((x) => x.id === cible.secteur)?.dedans || !!lieuDehors;
        // dans un four : un passage voûté ou une porte qui ne ferme plus, pris en enfilade (outils/lieux-chateau.mjs, posteFour)
        let lieuFour = null; if (!decouvert) { try { lieuFour = posteFour(lirePlan(), cible); } catch { lieuFour = null; } }
        const p = (d.feu || 0) * (lieuFour ? FOUR_PCT : decouvert ? 4 : 2);
        if (lieuFour) j.four = `sous la voûte de « ${lieuFour.nom || lieuFour.id} », prise en enfilade`;
        if (lieuDehors) j.decouvert = `postée à « ${lieuDehors.nom || lieuDehors.id} », sans toit`;
        if ((cible.equipements || []).some((e) => /mantelet/i.test(String(e)))) { cible.equipements = cible.equipements.filter((e) => !/mantelet/i.test(String(e))); j.mantelets = 'brûlés'; }      // ils brûlent au premier feu de dragon
        const perte = Math.min(cible.effectif, Math.round((cible.effectif * p) / 100));
        cible.effectif -= perte; const m = Math.round(perte / 2); if (m) cible.morts = (cible.morts || 0) + m;
        if (!decouvert) feuDeDragon(cible.secteur, 1, d);
        recents.brule.push(cible.id);
        const abrite = abriDe(cible);
        Object.assign(j, { perte, pertes_pct: p, ...(abrite ? { abri: '+1' } : {}), moral: testerMoral(types, cible, { mod: decouvert || lieuFour ? -Math.floor((d.feu || 0) / 2) : -1, abri: lieuFour ? false : abrite }, rng) });
      } else if (sid) { feuDeDragon(sid, 2, d); j.effet = 'quartier en feu'; }
    } else {
      const s = verite.secteurs?.[sid];
      if (s && carte.secteurs.find((x) => x.id === sid)?.dedans) colere(s, 1, d.camp);
      j.tests = 0;
      for (const p of verite.pions) if (p.secteur === sid && p.camp !== d.camp && p.effectif > 0 && (ficheDe(types, p).qualite || 3) <= 1 && p.etat !== 'en déroute') { const ab = abriDe(p), co = couverte(p); const issue = testerMoral(types, p, { abri: ab, plus: (ab ? 1 : 0) + (co ? 1 : 0) }, rng); j.tests++; if (issue === 'en déroute') j.rompues = (j.rompues || 0) + 1; else if (issue === 'ébranlé') j.ebranlees = (j.ebranlees || 0) + 1; if (ab) j.abrites = (j.abrites || 0) + 1; if (co) j.couvertes = (j.couvertes || 0) + 1; }
      if (!j.tests) j.note = 'aucune troupe de qualité 1 dans ce secteur : personne ne teste son moral';
      // « FAIRE BAISSER LA TÊTE SANS FLAMME », comme outils/resoudre.mjs (dragon --action intimider) : une troupe sur le
      // rempart sous la passe se terre sur 2d6 + taille du dragon − sa qualité, 7 ou plus ; ce tour elle ne tire pas sur le
      // pied du mur. Sans cela, la même passe ne donnait pas le même résultat selon qui la réglait.
      const sousLaPasse = verite.pions.filter((p) => p.secteur === sid && p.camp && p.camp !== d.camp && p.effectif > 0 && p.etat !== 'en déroute' && !p.engins);
      const auMur = (p) => { if (p.a_bord_de || p.en_marche || /d[ée]route|rendu/i.test(p.etat || '')) return false; const placee = (Number.isFinite(p.x) && Number.isFinite(p.y)) || (Array.isArray(p.postes) && p.postes.length > 0); try { const oui = surRempart(p, { types, R: reglagesRemparts() }); if (oui || placee) return oui; } catch { /* pas de tracé : on lit le pion */ } return p.sur_rempart === true || /sur (le|un|les) remparts?|au(x)? cr[ée]neaux?|sur (le|la) (parapet|courtine|chemin de ronde)|tient le rempart/i.test(p.posture || ''); };      // la position décide ; la marque, pour une troupe sans place (outils/resoudre.mjs, estSurRempart)
      for (const p of sousLaPasse) { if (!auMur(p)) continue; if (d6(rng) + d6(rng) + (d.taille || 0) - (ficheDe(types, p).qualite || 3) >= 7) { p.tete_baissee_au_tour = tour; (j.tetes_baissees ||= []).push(p.id); } else (j.tiennent_le_rempart ||= []).push(p.id); }
      // ce que le dragonnier a vu : à écrire au compte rendu de son camp (outils/dragon-vu.mjs)
      j.vu = vuDenHaut({ baissees: (j.tetes_baissees || []).length, tiennent: (j.tiennent_le_rempart || []).length, ebranlees: j.ebranlees || 0, rompues: j.rompues || 0, fermes: sousLaPasse.filter((p) => (ficheDe(types, p).qualite || 3) > 1).length, dedans: !!(s && carte.secteurs.find((x) => x.id === sid)?.dedans) });
      // noté pour que l'arbitre ne la rejoue pas à la main (outils/resoudre.mjs la refuse) : la colère montait deux fois
      { const P = (verite.passes_de_dragon ||= { _: "ARBITRE SEUL. Les passes d'intimidation déjà réglées par l'horloge (outils/horloge-resout.mjs) : outils/resoudre.mjs refuse de les rejouer.", liste: [] }); P.liste.push({ tour, dragon: d.id, secteur: sid }); if (P.liste.length > 30) P.liste = P.liste.slice(-30); }
      recents.intimide.push(sid);
    }
    journal.push(j);
  }

  function battre(t) {
    const P = verite.portes?.[t.porte], p = pion(t.pions?.[0]);
    if (!P || !debout(p)) return;
    const belier = (p.equipements || []).includes('bélier'), sape = t.moyen === 'sape' && p.type === 'sapeurs';
    const moyen = sape ? 'sape' : belier ? 'belier' : 'haches';
    const pied = (carte.portes || []).find((x) => x.nom === t.porte || x.id === t.porte);
    const pos = t.position_au_ticket;
    const distancePied = pied && Number.isFinite(pied.x) && Number.isFinite(pied.y) && Number.isFinite(pos?.x) && Number.isFinite(pos?.y)
      ? Math.hypot(pos.x - pied.x, pos.y - pied.y) : Infinity;
    const empechement = p.a_bord_de
      ? `${p.nom} est encore embarqué sur ${p.a_bord_de}`
      : distancePied > CONTACT_PORTE_M ? `${p.nom} n'a pas atteint le pied de ${t.porte} à la minute ${t.minute} (position horodatée absente ou à ${Math.round(distancePied)} m)` : null;
    if (empechement) {
      journal.push({ minute: t.minute, type: 'porte', porte: t.porte, moyen, coups: 0, retire: 0, reste: P.points, tombee: P.points === 0, issue: `frappe refusée : ${empechement}` });
      return;
    }
    // le rempart se compte et se fait taire, comme dans outils/resoudre.mjs (porte --rempart-defendu) : les tireurs supprimés,
    // intimidés ou cloués par un tir d'appui ce tour ne comptent pas ; moins de 50 tireurs valides ne gênent qu'à moitié
    const auRempart = verite.pions.filter((x) => x.camp !== p.camp && x.camp !== 'peuple' && x.secteur === P.dedans && debout(x) && (ficheDe(types, x).tir?.force || 0) > 0 && x.supprime_au_tour !== tour && x.tete_baissee_au_tour !== tour && x.gene_par_tir_au_tour !== tour);
    const defendu = auRempart.length > 0, peuGarni = defendu && auRempart.reduce((s, x) => s + (x.effectif || 0), 0) < 50;
    // LA SAPE S'ARRÊTE SOUS LE TIR : si des tireurs ennemis debout défendent la porte et que les sapeurs n'ont pas de
    // mantelets, l'heure ne compte pas (ni points, ni heure de sape). Faire taire les tireurs ou porter des mantelets la rétablit.
    // Les mantelets : les siens, ou ceux d'un pion ami du même secteur qui sert le bélier, sape, ou se tient à 100 m au plus
    // (la même règle que outils/resoudre.mjs, sousMantelets).
    const aMant = (q) => (q.equipements || []).some((e) => /mantelet/i.test(String(e)));
    const couvreur = aMant(p) ? p : verite.pions.find((q) => q.id !== p.id && q.camp === p.camp && q.effectif > 0 && q.secteur === p.secteur && aMant(q)
      && (/b[ée]lier|\bsap/i.test(q.posture || '') || (Number.isFinite(q.x) && Number.isFinite(p.x) && Math.hypot(q.x - p.x, q.y - p.y) <= 100))) || null;
    const sapeArretee = sape && defendu && !couvreur;
    let retire = 0, coups = 0, perdues = 0;
    const dernier = etat.portes[`${t.porte}|${p.id}`];
    for (let m = dernier !== undefined ? Math.max(t.minute, dernier + 60 - base) : t.minute; m <= jusqu && P.points > 0 && (m === t.minute || m < jusqu); m += 60) {
      etat.portes[`${t.porte}|${p.id}`] = base + m;
      const rng = alea(`${tour}|porte|${t.porte}|${p.id}|${base + m}`);
      if (sapeArretee) { perdues++; continue; }
      // la sape (chapitre 8) : 1d3 + 1 par heure ; après trois heures au même endroit, la brèche est faite quels que soient les points
      // une porte murée est de la maçonnerie : bélier à 1d3 + 1 (1d3 sous le tir), haches sans effet (comme outils/resoudre.mjs, porte)
      // bélier et sape à la même porte dans la même heure : seul le meilleur des deux dés compte (outils/remparts.mjs, coupRetenu)
      const retenu = (x) => (sape || belier ? coupRetenu(P, `${tour}|h${Math.floor((base + m) / 60) + 1}`, sape ? 'sape' : 'belier', x) : x);
      const n = retenu(sape ? 2 + Math.floor(rng() * 3) : P.muree ? (belier ? 1 + Math.floor(rng() * 3) + (defendu ? 0 : 1) : 0) : belier ? d6(rng) + (defendu ? (peuGarni ? 1 : 0) : 2) : 1 + Math.floor(rng() * 3));
      retire += Math.min(P.points, n); P.points = Math.max(0, P.points - n); coups++;
      if (sape) { P.sape = heuresDeSape(P) + 1; if (P.sape >= SAPE_HEURES) { retire += P.points; P.points = 0; } }
    }
    if (P.points === 0) { P.etat = 'enfoncee'; if (sape) { P.breche = true; delete P.muree; } }      // une brèche de sape ne se referme pas (maçons)
    journal.push({ minute: t.minute, type: 'porte', porte: t.porte, moyen, coups, retire, reste: P.points, tombee: P.points === 0, ...(sape ? { heures_de_sape: heuresDeSape(P), ...(perdues ? { heures_perdues_sous_le_tir: perdues } : {}), issue: P.points === 0 ? 'brèche ouverte' : perdues && !coups ? `sape arrêtée par le tir du rempart (pas de mantelets) : ${heuresDeSape(P)} h sur ${SAPE_HEURES}` : `sape, ${P.sape} h sur ${SAPE_HEURES}` } : {}) });
  }

  // LE TRÉBUCHET (livret, chapitre 8). Il se monte en trois heures là où il est, puis tire une fois par heure sur ce que son
  // ordre désigne, de 100 à 450 m : une batterie de scorpions (9+ : un engin détruit), sinon la porte fermée du quartier visé
  // (8+ : 1d6 points ; à zéro, une brèche), sinon le quartier lui-même (7+ : pots à feu, le feu monte d'un niveau, 2 au plus).
  // De nuit ou dans la fumée : −2. Déplacé, il est à remonter.
  function bombarder(t) {
    const T = pion(t.engin);
    if (!debout(T) || T.type !== 'trebuchet') return;
    const R = { montage_h: 3, portee_m: 450, portee_min_m: 100, ...(ficheDe(types, T).trebuchet || {}) };
    const centre = (sid) => carte.secteurs.find((x) => x.id === sid)?.centre || null, pt = (x) => (Number.isFinite(x?.x) && Number.isFinite(x?.y) ? [x.x, x.y] : centre(x?.secteur));
    const ici = pt(T), cle = `trebuchet|${T.id}`, dernier = etat.portes[cle];
    const place = `${T.secteur}|${Math.round(T.x ?? 0)}|${Math.round(T.y ?? 0)}`;
    if (T.monte_a !== place) { T.monte_a = place; T.monte = 0; }      // il a bougé : à remonter
    const nuit = !!verite.horloge && verite.horloge.heure > HEURES_DE_JOUR, brule = (sid) => (verite.secteurs?.[sid]?.feu || 0) >= 1;
    for (let m = dernier !== undefined ? Math.max(t.minute, dernier + 60 - base) : t.minute; m <= jusqu && (m === t.minute || m < jusqu); m += 60) {
      etat.portes[cle] = base + m;
      const j = { minute: m, type: 'bombarde', engin: T.id, tireur: T.id };
      if ((T.monte || 0) < R.montage_h) {
        T.monte = (T.monte || 0) + 1; T.posture = T.monte >= R.montage_h ? 'trébuchet monté' : 'monte le trébuchet';
        journal.push({ ...j, issue: T.monte >= R.montage_h ? 'monté, il tirera à l\'heure suivante' : `montage, ${T.monte} h sur ${R.montage_h}` }); continue;
      }
      const C = t.cible ? pion(t.cible) : null, batterie = C && campEngin(C) !== T.camp && C.engins > 0 && !enginMuet(C) ? C : null;
      const sid = batterie ? batterie.secteur : t.vise || C?.secteur || null;
      const porte = !batterie && sid ? Object.entries(verite.portes || {}).find(([, x]) => [x.dedans, x.dehors].includes(sid) && x.points > 0 && (x.etat === 'fermee' || x.muree)) : null;
      const but = batterie ? pt(batterie) : centre(sid), d = ici && but ? Math.hypot(ici[0] - but[0], ici[1] - but[1]) : null;
      if (!sid || d === null) { journal.push({ ...j, issue: 'aucune cible désignée' }); continue; }
      if (d > R.portee_m || d < R.portee_min_m) { journal.push({ ...j, issue: `hors de portée (${Math.round(d)} m ; il tire de ${R.portee_min_m} à ${R.portee_m} m)` }); continue; }
      const rng = alea(`${tour}|bombarde|${T.id}|${base + m}`), mod = nuit || brule(T.secteur) || brule(sid) ? -2 : 0, total = d6(rng) + d6(rng) + mod;
      Object.assign(j, { total, distance_m: Math.round(d) });
      if (batterie) {
        j.cible = batterie.id;
        if (total >= 9) { batterie.engins -= 1; if (batterie.engins <= 0) { batterie.engins = 0; batterie.etat = 'détruite'; } j.issue = batterie.engins ? `touchée : un engin détruit, il en reste ${batterie.engins}` : 'batterie détruite'; }
        else j.issue = 'manqué';
      } else if (porte) {
        const P = porte[1]; j.porte = porte[0];
        if (total >= 8) { const n = Math.min(P.points, d6(rng)); P.points -= n; if (P.points === 0) { P.etat = 'enfoncee'; P.breche = true; delete P.muree; } j.issue = P.points ? `touchée : ${n} point(s), il en reste ${P.points}` : 'brèche ouverte'; }
        else j.issue = 'manqué';
      } else if (verite.secteurs?.[sid]) {
        j.secteur = sid;
        const s = verite.secteurs[sid];
        if (total >= 7 && (s.feu || 0) < 2) { feu(sid, (s.feu || 0) + 1, T.camp); j.issue = `pots à feu : le quartier brûle (niveau ${s.feu})`; }
        else j.issue = total >= 7 ? 'touché, mais le quartier brûle déjà' : 'manqué';
      } else j.issue = 'aucune cible désignée';
      journal.push(j);
    }
  }

  const a_regler = (r.tickets || []).filter((t) => t.par !== 'arbitre' && SAIT.has(t.type) && (a.raison === 'fin' ? t.minute <= jusqu : t.minute < jusqu) && !(t.type === 'dragon' && !saitDragon(t)))
    .sort((x, y) => x.minute - y.minute || RANG[x.type] - RANG[y.type]);
  // LE DÉCROCHAGE AU CONTACT : test de moral (−1 si déjà ébranlée) ; raté, elle part en désordre et perd 5 % (livret, chapitre 10)
  function decrocher(t) {
    const p = pion(t.pion || (t.pions || [])[0]), e = pion(t.devant || (t.pions || [])[1]);
    if (!p || !(p.effectif > 0) || /d[ée]route|rendu/.test(p.etat || '')) return;
    if (t.percee) {      // tournée : la percée a été jetée quand l'ordre est parti (outils/horloge.mjs) ; ici, ce qu'elle coûte
      const jp = t.percee, j = { minute: t.minute, type: 'decrochage', pion: p.id, secteur: la(p.id), devant: e?.id || null, tournee: true, des: jp.des, mods: direMods(jp.mods || []), total: jp.total, tenues: jp.tenues || [] };
      if (jp.passe) { const perte = payerLaPercee(p); Object.assign(j, { perte, pertes_pct: 10 }); j.issue = `${p.nom}, tournée, PERCE devant ${e?.nom || "l'ennemi"} (${jp.total}, il fallait 7) : −${perte} hommes`; }
      else { p.encerclee_au_tour = tour; j.issue = `${p.nom}, tournée, NE PASSE PAS (${jp.total}, il fallait 7) : elle reste où elle est, encerclée`; }
      journal.push(j); return;
    }
    const deja = /[ée]branl/.test(p.etat || ''), rng = alea(`${tour}|decrochage|${p.id}|${base + t.minute}`);
    const res = testerMoral(types, p, { mod: deja ? -1 : 0 }, rng), j = { minute: t.minute, type: 'decrochage', pion: p.id, secteur: la(p.id), devant: e?.id || null, moral: res };
    if (res === 'tient') j.issue = `${p.nom} décroche en ordre devant ${e?.nom || "l'ennemi"}${deja ? ' (déjà ébranlée : −1)' : ''}`;
    else { const perte = Math.min(p.effectif, Math.round(p.effectif * 0.05)); p.effectif -= perte; const m = Math.round(perte / 2); if (m) p.morts = (p.morts || 0) + m;
      Object.assign(j, { perte, pertes_pct: 5 }); j.issue = `${p.nom} décroche EN DÉSORDRE devant ${e?.nom || "l'ennemi"}${deja ? ' (déjà ébranlée : −1)' : ''} : −${perte} hommes, ${res}`; }
    journal.push(j);
  }
  for (const t of a_regler) (t.type === 'decrochage' ? decrocher : t.type === 'tir' ? tirer : t.type === 'porte' ? battre : t.type === 'bombarde' ? bombarder : t.type === 'dragon' ? voler : combattre)(t);

  const { deplaces, barricades: barrees = [] } = appliquer(verite, r, { jusqu, carte });
  for (const b of barrees) journal.push({ minute: b.minute, type: 'barricade', secteur: b.secteur, pion: b.par, effet: b.sort === 'franchie' ? `barricade de « ${b.cle} » non gardée : défaite et franchie en un quart d'heure` : `barricade de « ${b.cle} » tenue par ${b.hommes} hommes : la colonne s'arrête devant` });
  for (const { s, att } of prises) {                            // le passage est pris : l'assaillant entre
    const c = carte?.secteurs?.find((x) => x.id === s);
    for (const id of att) {
      const p = pion(id);
      if (!debout(p) || p.secteur === s) continue;
      deplaces.push({ pion: id, de: p.secteur, vers: s, minute: jusqu, par: 'combat' });
      p.secteur = s; if (c?.centre) { p.x = c.centre[0]; p.y = c.centre[1]; } if (c?.nom) p.lieu = c.nom; delete p.formation;
    }
  }
  for (const { id, vers } of replis) {                           // les défenseurs chassés
    const p = pion(id), c = carte?.secteurs?.find((x) => x.id === vers);
    if (!p || !(p.effectif > 0) || p.secteur === vers) continue;
    deplaces.push({ pion: id, de: p.secteur, vers, minute: jusqu, par: 'repli' });
    p.secteur = vers; if (c?.centre) { p.x = c.centre[0]; p.y = c.centre[1]; } if (c?.nom) p.lieu = c.nom; delete p.formation;
  }
  return { jusqu, raison: a.raison, ticket: a.ticket || null, journal, deplaces, combats };
}

/** Tour par tour : ce que l'horloge règle seule, comparé à ce qui est réellement arrivé. Rien que des comptes. */
export function comparer(dossier, { de = 2, a = 18, sansArret = false } = {}) {
  const A = path.isAbsolute(dossier) ? dossier : path.join(ICI, dossier);
  const carte = lireJson(path.join(ICI, 'donnees', 'secteurs.json')), types = lireJson(path.join(ICI, 'donnees', 'types-pions.json'));
  const inst = (n) => [String(n), String(n).padStart(2, '0')].map((x) => path.join(A, 'instantanes', 'ville', `apres-tour-${x}`)).find((d) => fs.existsSync(d));
  const lignes = [];
  for (const T of rejouerArchive(dossier, { de, a, lecture: 'defaut' })) {
    const fa = path.join(inst(T.tour - 1) || '', 'etat', 'verite.json'), avant = lireJson(fa), depart = lireJson(fa), apres = lireJson(path.join(inst(T.tour) || '', 'etat', 'verite.json'));
    if (!avant || !apres) continue;
    const horizon = 60 * T.heures, x = regler(avant, T.r, { carte, types, horizon, tour: T.tour, sansArret });
    const l = { tour: T.tour, heures: T.heures, arret: x.raison === 'fin' ? 'fin' : `${x.jusqu} min (${x.raison})`, complet: x.raison === 'fin',
      tirs: x.journal.filter((j) => j.type === 'tir' && j.total !== undefined).length, combats: x.journal.filter((j) => j.type === 'combat' && !j.laisse).length, portes: x.journal.filter((j) => j.type === 'porte').length, dragons: x.journal.filter((j) => j.type === 'dragon').length,
      touches_reel: 0, touches_horloge: 0, touches_deux: 0, pertes_reel: 0, pertes_horloge: 0, portes_reel: 0, portes_horloge: 0, portes_deux: 0 };
    const D = new Map(depart.pions.map((p) => [p.id, p])), R = new Map(apres.pions.map((p) => [p.id, p]));
    for (const p of avant.pions) {
      const d = D.get(p.id), v = R.get(p.id);
      if (!d || !(d.effectif > 0)) continue;
      const pr = Math.max(0, d.effectif - (v ? v.effectif ?? 0 : 0)), ph = Math.max(0, d.effectif - (p.effectif ?? 0));
      if (pr) l.touches_reel++; if (ph) l.touches_horloge++; if (pr && ph) l.touches_deux++;
      l.pertes_reel += pr; l.pertes_horloge += ph;
    }
    for (const [nom, d] of Object.entries(depart.portes || {})) {
      const cr = (apres.portes?.[nom]?.points ?? d.points) !== d.points, ch = (avant.portes?.[nom]?.points ?? d.points) !== d.points;
      if (cr) l.portes_reel++; if (ch) l.portes_horloge++; if (cr && ch) l.portes_deux++;
    }
    lignes.push(l);
  }
  return lignes;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  if (!arg('comparer')) { console.log('usage : node outils/horloge-resout.mjs --comparer <dossier> [--de 2] [--a 18] [--sans-arret]'); process.exit(0); }
  const lignes = comparer(arg('comparer'), { de: Number(arg('de', 2)), a: Number(arg('a', 18)), sansArret: process.argv.includes('--sans-arret') });
  const c = (v, n) => String(v).padStart(n);
  console.log('tour | h  | le temps s\'arrête à            | tirs | combats | portes | troupes touchées : réel / horloge / les deux | portes entamées : réel / horloge / les deux');
  for (const l of lignes) console.log(`${c(l.tour, 4)} | ${c(l.heures, 2)} | ${l.arret.padEnd(30)} | ${c(l.tirs, 4)} | ${c(l.combats, 7)} | ${c(l.portes, 6)} | ${c(l.touches_reel, 6)} / ${c(l.touches_horloge, 3)} / ${c(l.touches_deux, 3)} | ${c(l.portes_reel, 3)} / ${c(l.portes_horloge, 3)} / ${c(l.portes_deux, 3)}`);
  const s = (k, f = () => true) => lignes.filter(f).reduce((t, l) => t + l[k], 0), complets = lignes.filter((l) => l.complet);
  console.log(`\nSur ${lignes.length} tours : ${complets.length} écrits jusqu'au bout sans arrêt, ${lignes.length - complets.length} arrêtés avant la fin.`);
  console.log(`Réglé seul : ${s('tirs')} tirs, ${s('combats')} combats, ${s('portes')} portes, ${s('dragons')} actions de dragon.`);
  console.log(`Troupes qui ont perdu des hommes : ${s('touches_reel')} en vrai, ${s('touches_horloge')} selon l'horloge, ${s('touches_deux')} en commun.`);
  const pr = s('pertes_reel'), ph = s('pertes_horloge');
  console.log(`Pertes de l'horloge rapportées aux pertes réelles : ${pr ? Math.round((100 * ph) / pr) : 0} %${complets.length ? ` (tours écrits jusqu'au bout seulement : ${s('pertes_reel', (l) => l.complet) ? Math.round((100 * s('pertes_horloge', (l) => l.complet)) / s('pertes_reel', (l) => l.complet)) : 0} %)` : ''}.`);
  console.log(`Portes entamées : ${s('portes_reel')} en vrai, ${s('portes_horloge')} selon l'horloge, ${s('portes_deux')} en commun.`);
}
