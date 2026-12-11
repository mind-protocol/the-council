// Ce que le moteur applique de lui-même, sans attendre que l'arbitre y pense (réglage du 6 décembre) :
//   - l'horloge de la partie (jour, heure), avancée par fin-de-tour ;
//   - le jet horaire d'arrivée de l'ost du roi ; les comptes d'aube : vivres, colère des secteurs occupés,
//     le moral de la garnison enfermée et sommée (livret, chapitres 3 et 14 bis) ;
//   - le tir des scorpions AVANT l'action basse d'un dragon (chapitre 9).
// L'arbitre garde la main : chaque automatisme a son drapeau pour le couper, avec la raison, notée au journal des calculs.

import { dire, changer, ensuite, jet, secteurCarte, lireOuNul, ecrire } from './moteur.mjs';
import { pointDEntree } from './sortie.mjs';
import { compteAube, lireReglages as reglagesVivres } from './vivres.mjs';
import { lirePlan } from './lieux-chateau.mjs';
import { monterContre, direColere } from './colere.mjs';
import { emeutes, lireReglages as reglagesPeuple } from './peuple.mjs';

// ------------------------------------------------------------------ l'horloge
// Un jour compte 24 heures : 14 heures de jour (1 à 14), puis 10 heures de nuit (15 à 24). L'aube est l'heure 1.
export const HEURES_DE_JOUR = 14, HEURES_PAR_JOUR = 24;
const ORD_M = ['Premier', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième', 'Huitième', 'Neuvième', 'Dixième', 'Onzième', 'Douzième'];
const ORD_F = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième', 'onzième', 'douzième', 'treizième', 'quatorzième'];
export function momentDe(h) {
  const jour = `${ORD_M[h.jour - 1] || h.jour + 'e'} jour`;
  if (h.heure === 1) return `${jour}, l'aube — première heure du jour`;
  if (h.heure <= HEURES_DE_JOUR) return `${jour}, ${ORD_F[h.heure - 1]} heure du jour`;
  return `${jour}, la nuit — ${ORD_F[h.heure - HEURES_DE_JOUR - 1]} heure de la nuit`;
}
// Avance l'horloge de n heures. Rend chaque heure franchie, avec les marqueurs d'aube et de soir.
export function avancer(h, n) {
  const franchis = [];
  for (let i = 0; i < n; i++) {
    h.heure += 1;
    let quoi = 'heure';
    if (h.heure > HEURES_PAR_JOUR) { h.heure = 1; h.jour += 1; quoi = 'aube'; }
    else if (h.heure === HEURES_DE_JOUR + 1) quoi = 'soir';
    franchis.push({ quoi, jour: h.jour, heure: h.heure });
  }
  return franchis;
}

const autreCamp = (c) => (c === 'noirs' ? 'verts' : 'noirs');
const vivant = (p) => p.effectif > 0 && !['rendu', 'en déroute', 'détruite'].includes(p.etat);

// ------------------------------------------------------------------ l'ost du roi (chapitre 3)
// Les demi-journées se comptent depuis l'aube du premier jour : matin du jour J = 2 × (J − 1), soir = + 1.
// Composition de la pointe montée : trois unités de 300 lances et 120 éclaireurs.
// Le fichier JSON sert aussi à l'entrée sur la carte avec outils/resoudre.mjs.
export function ost(j, moment) {
  const o = j.verite.tirages?.ost;
  if (!o || o.arrivee_au_jour) return;
  const arrivee = 2 * (o.jour_avant_garde - 1) + (o.demi_journee === 'soir' ? 1 : 0) + (o.retards_demi_journees || 0);
  const premiereHeure = (o.jour_avant_garde - 1) * 24 + (o.demi_journee === 'soir' ? 14 : 0) + (o.retards_demi_journees || 0) * 12;
  const maintenantHeure = (moment.jour - 1) * 24 + ((moment.heure || (moment.quoi === 'soir' ? 15 : 1)) - 1);
  if (maintenantHeure >= premiereHeure) {
    const jetArrivee = jet(j, '1d6', 0, `arrivée de l'avant-garde verte à l'heure ${moment.heure || '?'} : arrivée sur 5+`);
    if (jetArrivee.total >= 5) {
      o.arrivee_au_jour = moment.jour;
      o.arrivee_moment = moment.quoi === 'soir' ? 'soir' : 'aube';
      o.arrivee_heure = moment.heure || (moment.quoi === 'soir' ? 15 : 1);
      const bord = 'plaine-nord';
      const lot = lireOuNul('donnees/lot-avant-garde-royale.json');
      const bornes = lireOuNul('echelles/ville.json')?.bornes || null;
      if (!Array.isArray(lot) || !lot.length || !secteurCarte(j, bord)) throw new Error('Arrivée de l’ost : lot ou bord d’entrée invalide.');
      const batailleId = 'avant-garde-ost';
      if (j.verite.pions.some((p) => lot.some((x) => x.id === p.id))) throw new Error('Arrivée de l’ost : au moins un pion existe déjà avant le jet réussi.');
      const autre = 'noirs';
      const arrivants = lot.map((x, i) => {
        const pt = pointDEntree(j.carte, bornes, bord, i);
        const p = { moral: 7, fatigue: 0, etat: 'en ordre', a_bord_de: null, ...x, effectif_depart: x.effectif_depart ?? x.effectif,
          camp: 'verts', secteur: bord, posture: 'entre sur la carte', arrive_au_tour: j.tour, marche_au_tour: j.tour, entre_par: bord,
          [`connu_des_${autre}`]: x[`connu_des_${autre}`] ?? 'non', ...(pt ? { x: pt.x, y: pt.y } : {}) };
        j.verite.pions.push(p);
        return p;
      });
      const batailles = lireOuNul('etat/batailles.json') || { noirs: [], verts: [] };
      batailles.noirs ||= []; batailles.verts ||= [];
      if (!batailles.verts.some((b) => b.id === batailleId)) batailles.verts.push({ id: batailleId, nom: 'Avant-garde royale', siege: 'otto', chef: { nom: 'Lord Ormund Hightower', pion: 'v-ost-lances-1' }, membres: arrivants.map((p) => p.id) });
      ecrire('etat/batailles.json', batailles);
      const affectations = lireOuNul('etat/commandants.json') || { partie: j.partie?.id || 'prise-de-port-real', noirs: {}, verts: {} };
      affectations.verts ||= {};
      affectations.verts[batailleId] = 'ormund-hightower';
      ecrire('etat/commandants.json', affectations);
      changer(j, `L'OST DU ROI ARRIVE : ${arrivants.map((p) => `${p.nom} (${p.effectif})`).join(', ')} entre par ${bord} (${moment.quoi === 'soir' ? 'soir' : 'jour'} ${moment.jour}, heure ${o.arrivee_heure}; jet ${jetArrivee.total}/6). Avant-garde royale formée sous Lord Ormund Hightower.`);
      ensuite(j, `dis l'arrivée aux DEUX camps : l'avant-garde verte est entrée par ${bord}, avec trois colonnes de 300 lances et 120 éclaireurs montés, sous Lord Ormund Hightower. Elle est posée au bord ; sa marche vers la ville se fait ensuite par ses ordres.`);
      return;
    }
    if (moment.quoi === 'aube' || moment.quoi === 'soir') dire(j, `  ost du roi — l'avant-garde n'est pas encore arrivée ; la marche continue et un nouveau jet sera fait à l'heure suivante`);
    return;
  }
  const maintenant = 2 * (moment.jour - 1) + (moment.quoi === 'soir' ? 1 : 0);
  const reste = arrivee - maintenant;      // en demi-journées
  // La veille de la première heure d'arrivée possible : ses feux se voient, sans certitude sur l'heure.
  if (moment.quoi === 'soir' && reste === 1) {
    dire(j, `  ost du roi — À DIRE AUX DEUX CAMPS ce soir : « on voit les feux de l'avant-garde du roi ; elle peut atteindre la ville dès l'aube, mais son arrivée n'est pas certaine »`);
    ensuite(j, `écris la nouvelle de l'ost dans les DEUX comptes rendus : ses feux sont en vue ; l'avant-garde peut atteindre la ville dès l'aube, mais son arrivée n'est pas certaine.`);
    return;
  }
  if (moment.quoi !== 'aube') return;      // les autres nouvelles ne viennent qu'à l'aube
  // L'ANNONCE SE PRÉCISE à mesure que l'ost approche : vague de loin, sûre de près
  if (reste === 1) {                       // premier essai ce soir : ses coureurs sont en vue
    dire(j, `  ost du roi — À DIRE AUX DEUX CAMPS ce matin : « les coureurs de l'avant-garde du roi sont en vue ; elle est attendue devant la ville ce soir, sans certitude sur l'heure »`);
    ensuite(j, `écris la nouvelle de l'ost dans les DEUX comptes rendus : ses coureurs sont en vue ; l'avant-garde est attendue devant la ville ce soir, sans certitude sur l'heure.`);
    return;
  }
  if (reste >= 6) {                        // à trois jours ou plus : une rumeur, à un jour près
    const j0 = reste / 2, bas0 = jet(j, '1d6', 0, "nouvelles de l'ost, de loin : la fourchette de deux jours se place sur 1–3 en dessous, 4–6 au-dessus").total <= 3;
    const de0 = Math.max(1, Math.floor(bas0 ? j0 - 1.5 : j0 - 0.5)), a0 = de0 + 2;
    dire(j, `  ost du roi (vérité : avant-garde dans ${j0} jour(s)) — À DIRE AUX DEUX CAMPS ce matin : « on dit l'ost du roi à ${de0} ou ${a0} jours de marche ; rien de sûr »`);
    ensuite(j, `écris la nouvelle de l'ost dans les DEUX comptes rendus, comme une rumeur : à ${de0} ou ${a0} jours de marche, rien de sûr. Une reconnaissance ou un corbeau réussi donne le jour.`);
    return;
  }
  const jours = reste / 2;
  const bas = jet(j, '1d6', 0, "nouvelles de l'ost : la fourchette d'une demi-journée se place sur 1–3 en dessous, 4–6 au-dessus").total <= 3;
  const de = bas ? Math.max(0, jours - 0.5) : jours, a = bas ? jours : jours + 0.5;
  const dit = (x) => String(x).replace('.5', ' et demi').replace(/^0 et demi$/, 'une demi-journée');
  dire(j, `  ost du roi (vérité : avant-garde dans ${jours} jour(s)) — À DIRE AUX DEUX CAMPS ce matin : « l'avant-garde du roi est à ${dit(de)} à ${dit(a)} jour(s) de marche »`);
  ensuite(j, `écris la nouvelle de l'ost dans les DEUX comptes rendus : l'avant-garde est à ${dit(de)} à ${dit(a)} jour(s) de marche. Une reconnaissance ou un corbeau réussi donne l'heure à deux heures près.`);
}

// ------------------------------------------------------------------ les comptes d'aube (chapitre 14 bis)
function vivres(j, jour, assaillant) {
  if (jour < 3) return;
  const v = j.verite;
  // « tient le port avec sa flotte » : le port ou le quai à lui, ET des nefs à lui encore à flot
  const flotte = v.pions.some((p) => p.camp === assaillant && (p.nefs || 0) > 0 && !['détruite', 'rendu', 'coulée'].includes(p.etat));
  const parEau = flotte && ['port', 'quai-royal'].find((id) => v.secteurs[id]?.tenu_par === assaillant);
  const parPorte = Object.entries(v.portes || {}).find(([, p]) => ['ouverte', 'enfoncee'].includes(p.etat) && p.dedans !== p.dehors
    && secteurCarte(j, p.dehors)?.dedans === false && v.secteurs[p.dedans]?.tenu_par === assaillant);
  if (parEau || parPorte) { dire(j, `  vivres : les ${assaillant} sont ravitaillés (${parEau ? 'le port est à eux' : parPorte[0] + ' est ouverte aux chariots'}) — aucune perte de moral`); return; }
  let n = 0;
  for (const p of v.pions) {
    if (p.camp !== assaillant || !vivant(p) || p.moral === undefined || p.a_bord_de) continue;
    const s = secteurCarte(j, p.secteur);
    if (!s || s.dedans !== false || s.nature === 'eau') continue;
    p.moral = Math.max(0, p.moral - 1); n++;
    changer(j, `${p.nom} : campe hors les murs sans ravitaillement, moral ${p.moral}`);
  }
  if (!n) dire(j, '  vivres : aucune troupe hors les murs');
}
// Réglage ralenti (6 décembre) : un secteur occupé prend +1 de colère une aube sur deux, chaque aube s'il a brûlé ;
// l'occupation seule ne mène pas à l'émeute : elle s'arrête aux troubles (4). Au-delà, il faut un acte (feu, combat, pillage).
const PLAFOND_OCCUPATION = 4;
function colere(j, jour, assaillant) {
  for (const [id, s] of Object.entries(j.verite.secteurs)) {
    if (s.feu > 0) s.a_brule = true;
    if (s.tenu_par !== assaillant || !secteurCarte(j, id)?.dedans) { delete s.aubes_occupe; continue; }
    if ((s.apaise_au_jour ?? -9) >= jour - 1) { s.aubes_occupe = 0; dire(j, `  secteur ${id} : apaisé ou ravitaillé la veille, la colère ne monte pas`); continue; }
    s.aubes_occupe = (s.aubes_occupe || 0) + 1;
    const avant = s.colere || 0;
    if (avant >= PLAFOND_OCCUPATION && s.contre === assaillant) continue;      // le plafond ne vaut que pour la colère tournée contre l'occupant
    if (!s.a_brule && s.aubes_occupe % 2) continue;      // quartier intact : une aube sur deux
    // le compte signé (outils/colere.mjs) : la réserve de vivres (atout) épargne d'abord ; sinon l'occupation retire à la
    // colère que le quartier avait contre l'autre camp, et il ne se retourne contre l'occupant qu'en passant par zéro
    const dAvant = direColere(s), c = monterContre(s, 1, assaillant);
    if (c.epargne) { changer(j, `secteur ${id} : la réserve de vivres épargne la colère (reste ${s.colere_epargnee?.[assaillant] || 0})`); continue; }
    changer(j, `secteur ${id} : occupé${s.a_brule ? ' et brûlé' : ' depuis deux jours'}, 1 de plus contre les ${assaillant} : ${dAvant} → ${direColere(s)}`);
  }
}
function garnison(j, jour, assaillant) {
  const v = j.verite, defenseur = autreCamp(assaillant);
  const dragonLibre = (p) => !/abattu|enfui/i.test(p.etat || '') && (p.libre === true || (p.type === 'dragon' && !/absent|cha[iî]ne/i.test(p.posture || '')));
  const dragonAmi = v.pions.some((p) => p.camp === defenseur && dragonLibre(p));
  for (const p of v.pions) {
    if (p.camp !== defenseur || !vivant(p) || p.moral === undefined || !p.sommee || p.enfermee_au_jour == null) continue;
    const jours = Math.max(0, jour - p.enfermee_au_jour);
    const mods = [[1, 'derrière ses murs'], [-jours, `${jours} jour(s) d'enfermement`]];
    if (!dragonAmi && v.pions.some((d) => d.camp === assaillant && dragonLibre(d) && d.secteur === p.secteur)) mods.push([-1, 'dragon ennemi à vue, aucun dragon ami']);
    const seuil = p.moral + mods.reduce((s, x) => s + x[0], 0);
    dire(j, `  GARNISON ENFERMÉE — ${p.nom}, moral ${p.moral} (${mods.map(([n, q]) => (n >= 0 ? '+' : '') + n + ' ' + q).join(', ')})`);
    const ecart = jet(j, '2d6', 0, `aube du jour ${jour}, ${p.nom} enfermée et sommée : tient à ${seuil} ou moins`).total - seuil;
    if (ecart <= 0) continue;
    p.moral = Math.max(0, p.moral - 1);
    if (ecart <= 3) changer(j, `${p.nom} : la garnison murmure (raté de ${ecart}), moral ${p.moral}`);
    else {
      p.etat = 'parlemente';
      changer(j, `${p.nom} : PARLEMENTE D'ELLE-MÊME (raté de ${ecart}), moral ${p.moral}`);
      ensuite(j, `${p.nom} parlemente par-dessus son chef : elle ouvre si on lui offre quartier (moral --pion ${p.id} --reddition), sinon elle ne se bat plus qu'attaquée.`);
    }
  }
}
export function comptesDuMoment(j, moment) {
  const assaillant = j.verite.assaillant || 'noirs';
  if (moment.quoi === 'aube') dire(j, `AUBE DU JOUR ${moment.jour} — le temps qui presse (chapitre 14 bis)`);
  ost(j, moment);
  if (moment.quoi !== 'aube') return;
  // les vivres : le compte des rations (outils/vivres.mjs) quand il est allumé, sinon l'ancienne règle de l'assaillant hors les murs
  const RV = reglagesVivres();
  if (RV.actif) compteAube(j.verite, { jour: moment.jour, secteur: (id) => secteurCarte(j, id), voisins: (id) => (j.carte?.liens || []).filter((l) => l.de === id || l.vers === id).map((l) => (l.de === id ? l.vers : l.de)), R: RV, sortie: { dire: (t) => dire(j, t), changer: (t) => changer(j, t), ensuite: (t) => ensuite(j, t) } });
  else vivres(j, moment.jour, assaillant);
  colere(j, moment.jour, assaillant);
  // l'émeute (chapitre 12 ; outils/peuple.mjs) : les foules qui retombent, puis celles qui se lèvent dans un quartier à colère 6
  const RP = reglagesPeuple();
  if (RP.emeute_auto) emeutes(j.verite, { aube: true, tour: j.tour, jour: moment.jour, secteur: (id) => secteurCarte(j, id), voisins: (id) => (j.carte?.liens || []).filter((l) => l.de === id || l.vers === id).map((l) => (l.de === id ? l.vers : l.de)), types: j.types, RP, sortie: { dire: (t) => dire(j, t), changer: (t) => changer(j, t), ensuite: (t) => ensuite(j, t) } });
  garnison(j, moment.jour, assaillant);
}

// ------------------------------------------------------------------ les scorpions tirent d'abord (chapitre 9)
// Un tir de batterie sur un dragon. Rend 'rompt', 'blesse', 'manque' ou 'muette'.
// D'où part le trait : le lieu où le pion est posté (plan du château), à défaut son quartier. Le nom d'une batterie
// peut dire un autre endroit que celui où elle se trouve ; c'est ce lieu-ci que le récit doit reprendre.
export function lieuDeTir(j, b) {
  let lieu = null;
  try { const plan = lirePlan(); for (const x of Array.isArray(b.postes) ? b.postes : []) { const l = (plan.lieux || []).find((q) => q.id === x.lieu); if (l) { lieu = l.nom || l.id; break; } } } catch { lieu = null; }
  let sect = b.secteur || null;
  try { sect = b.secteur ? secteurCarte(j, b.secteur)?.nom || b.secteur : null; } catch { /* un vol tracé sans la carte (outils/vol.mjs) : le nom du quartier manque, son identifiant suffit */ }
  return lieu ? `${lieu}${sect ? ` (${sect})` : ''}` : sect || 'lieu inconnu';
}
// Combien de batteries ont tiré sur la dernière passe (lu par resoudre.mjs : une intimidation sous les traits coûte).
export const dernierePasse = { batteries: 0 };
export function tirScorpions(j, b, d, { vise = false, surprise = false, fumee = false } = {}, blesser) {
  dire(j, `SCORPIONS — ${b.nom} (${b.engins} engins) sur ${d.nom} (taille ${d.taille})`);
  dire(j, `  le trait part de : ${lieuDeTir(j, b)}`);
  if (b.etat === 'détruite' || !b.engins) { dire(j, '  batterie détruite : pas de tir'); return 'muette'; }
  if (b.supprime_au_tour === j.tour) { dire(j, '  batterie supprimée ce tour : pas de tir'); return 'muette'; }
  const mods = [[Math.floor(b.engins / 2), 'engins ÷ 2'], [-Math.ceil(d.taille / 2), 'moitié de la taille du dragon']];
  if (vise) mods.push([1, 'le dragon vise cette batterie même']);
  if (surprise) mods.push([-2, 'batterie surprise']);
  if (fumee) mods.push([-2, 'fumée ou nuit']);
  for (const [n, pq] of mods) dire(j, `  ${n >= 0 ? '+' : ''}${n}  ${pq}`);
  const r = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), `scorpions de ${b.nom} sur ${d.nom} : 7–8 le dragon rompt, 9–10 une blessure, 11+ deux`);
  const n = r.total >= 11 ? 2 : r.total >= 9 ? 1 : 0;
  let issue = 'manque';
  if (n) { blesser(j, d, n); issue = 'blesse'; }
  else if (r.total >= 7) { dire(j, `  ${d.nom} ROMPT sous les traits, sans blessure`); issue = 'rompt'; }
  else dire(j, '  manqué');
  if (r.naturel === 12) {
    const c = jet(j, '1d6', 0, `double 6 : ${d.cavalier || 'le cavalier'} est touché — 1–2 tué, 3–4 blessé, 5–6 indemne`);
    dire(j, `  CAVALIER : ${c.total <= 2 ? 'TUÉ' : c.total <= 4 ? 'blessé' : 'indemne'}`);
    if (c.total <= 2) { d.etat_cavalier = 'mort'; changer(j, `${d.nom} : cavalier mort, le dragon devient incontrôlable (il attaque ce qui l'a blessé, puis s'éloigne)`); }
    else if (c.total <= 4) { d.etat_cavalier = 'blessé'; changer(j, `${d.nom} : cavalier blessé`); }
  }
  return issue;
}
// Toutes les batteries ennemies à moins de 350 m du point visé tirent AVANT l'action basse du dragon.
// Rend true si l'action a lieu, false si le dragon a rompu, est abattu, ou a perdu son cavalier.
export const PORTEE_SCORPIONS = 350;
// UN ENGIN PRIS ET RETOURNÉ. Une batterie prise garde le `camp` de ceux qui l'ont perdue et l'état « rendu » : elle
// est muette. Si le preneur y met des servants, l'arbitre le note sur le pion (`servie_par`: "noirs" | "verts",
// resoudre.mjs poser --servie-par) : elle tire alors POUR ce camp, garde ses dragons posés, et tire CONTRE l'autre.
export const campEngin = (b) => b.servie_par || b.camp;
export const enginMuet = (b) => b.etat === 'détruite' || (b.etat === 'rendu' && !b.servie_par);
// Le tir groupé : sur une même passe, seules les batteries les plus proches ont l'angle. Les autres ne tirent pas.
export const SCORPIONS_PAR_PASSE = 4;
export function scorpionsAvant(j, d, { point, secteur, visee = null, surprise = false, fumee = false }, blesser) {
  dernierePasse.batteries = 0;
  const batteries = j.verite.pions.filter((b) => {
    if (!b.engins || campEngin(b) === d.camp || !b.camp || enginMuet(b)) return false;
    if (b === visee) return true;
    if (point && Number.isFinite(b.x) && Number.isFinite(b.y)) return Math.hypot(b.x - point[0], b.y - point[1]) <= PORTEE_SCORPIONS;
    return b.secteur === secteur;      // sans coordonnées : la batterie du même secteur
  });
  if (!batteries.length) { dire(j, `  aucune batterie ennemie à moins de ${PORTEE_SCORPIONS} m : ${d.nom} agit sans essuyer de trait`); return true; }
  if (batteries.length > SCORPIONS_PAR_PASSE) {      // la batterie visée d'abord, puis les plus proches du point
    const loin = (b) => (b === visee ? -1 : point && Number.isFinite(b.x) && Number.isFinite(b.y) ? Math.hypot(b.x - point[0], b.y - point[1]) : PORTEE_SCORPIONS);
    batteries.sort((a, b) => loin(a) - loin(b));
    const sans = batteries.splice(SCORPIONS_PAR_PASSE);
    dire(j, `  ${sans.length} autre(s) batterie(s) à portée n'ont pas l'angle sur cette passe et ne tirent pas (${SCORPIONS_PAR_PASSE} au plus par passe)`);
  }
  dernierePasse.batteries = batteries.length;
  dire(j, `  ${batteries.length} batterie(s) à portée tirent d'abord : ${batteries.map((b) => `${b.nom} [depuis ${lieuDeTir(j, b)}]`).join(', ')}`);
  let rompu = false;
  for (const b of batteries) {
    const issue = tirScorpions(j, b, d, { vise: b === visee, surprise, fumee }, blesser);
    if (issue === 'rompt') rompu = true;
    if (d.etat === 'abattu' || d.etat_cavalier === 'mort') break;
  }
  if (d.etat === 'abattu') { dire(j, `  ${d.nom} est abattu avant d'avoir agi`); return false; }
  if (d.etat_cavalier === 'mort') { dire(j, `  ${d.nom} n'a plus de cavalier : l'action n'a pas lieu`); return false; }
  if (rompu) { changer(j, `${d.nom} : a ROMPU sous les traits, son action basse de ce tour échoue (l'endurance reste dépensée)`); return false; }
  return true;
}
