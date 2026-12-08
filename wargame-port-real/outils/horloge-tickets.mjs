// Les TICKETS de l'horloge : ce que le moteur ne sait pas trancher seul, posé à l'arbitre comme une question fermée.
//
//   node outils/horloge-tickets.mjs --exemples archives/partie-1-victoire-amere --vers <dossier>
//        écrit dans <dossier> trois tickets réels tirés de l'archive (jamais dans l'état de la partie)
//
// UN TICKET, c'est un fichier <dossier>/<id>.json :
//   id, type, minute        qui il est, et la minute de jeu où il naît
//   echeance                la minute de jeu où, sans réponse, la règle par défaut s'applique d'elle-même
//   bloque                  les troupes qui attendent la réponse (elles seules s'arrêtent ; le reste de la carte avance)
//   question                une phrase, en français simple
//   dossier                 tout ce qu'il faut pour répondre, et rien d'autre : les troupes du périmètre telles que la vérité
//                           les porte, le quartier, l'ordre en cause, le calcul du moteur
//   perimetre               { pions: [...], secteurs: [...], sorties: [...] } — ce que la réponse a le droit de toucher ;
//                           « sorties » : les quartiers voisins où une troupe du périmètre peut être envoyée
//   reponses                la forme de la réponse attendue (les clés permises, les choix possibles, les bornes)
//   defaut                  la réponse que le moteur applique à l'échéance — toujours présente, toujours valide
//   graine                  le hasard attaché à cet événement (voir horloge-combat.mjs)
// LA RÉPONSE, c'est <dossier>/<id>.reponse.json : { ticket, par, ...clés permises par le type }.
// `appliquerReponse` la contrôle ENTIÈRE avant de toucher à quoi que ce soit : une seule faute (clé inconnue, troupe ou
// quartier hors périmètre, champ non permis pour ce type, valeur hors bornes) et rien n'est écrit. C'est la même idée
// que la fusion des zones (outils/fusion-zones.mjs) : une réponse n'écrit que chez elle. Ce qui sort du périmètre se
// demande par un nouveau ticket (clé « demande », toujours permise), jamais par une écriture.
//
// Les sept types :
//   entrees-combat   les entrées d'un combat hors de l'ordinaire        → entrees { passage, barricade, montee, … }
//   interpretation   un ordre écrit en phrases                          → intention { verbe, cible, secteur, quand }
//   suite-combat     ce que font vainqueur et vaincu après un combat    → suites [{ pion, choix }]
//   personne         la décision d'une personne (parlementer, se rendre) → choix, parmi ceux du ticket
//   atout            un atout ou une ruse : réussit-il ?                → verdict + écritures bornées
//   bizarre          un cas que rien ne prévoit                         → écritures bornées + récit
//   recit            raconter ce que le moteur a calculé                → recit (aucune écriture)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ficheDe, familleDe, cibleDe, verbeParDefaut, plat } from './horloge-rencontres.mjs';
import { entreesParDefaut, horsOrdinaire, calculer, combatsDeLArchive, entreesDeLArbitre, CAPACITE, COLONNES } from './horloge-combat.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const FORMAT = 'ticket-horloge/1';
const copie = (x) => JSON.parse(JSON.stringify(x));

// ------------------------------------------------------------------ ce que chaque type a le droit de répondre
const PASSAGES = [...Object.keys(CAPACITE), 'escalade'];
const DRAPEAUX = ['barricade', 'montee', 'depuisBateau', 'chefAtt', 'chefDef', 'appuiTir', 'geneParTir', 'dragonBrule', 'dragonIntimide', 'flanc'];
const ETATS = ['en ordre', 'ébranlé', 'en déroute', 'rendu'];
export const VERBES_D_INTERPRETATION = ['tenir', 'tenir-rempart', 'marcher', 'renforcer', 'contre-attaquer', 'assaillir-rempart', 'assaillir-porte', 'faire-sortie', 'tirer-colonne', 'couvrir', 'retenir-tir', 'barricader', 'se-replier', 'se-cacher', 'eteindre', 'garder', 'parlementer'];
export const SUITES = ['tenir le passage pris', 'poursuivre', 'se reformer', 'piller', 'se replier', 'se rendre', 'fuir'];
// les champs d'une troupe ou d'un quartier qu'une écriture peut toucher, selon le type
const CHAMPS = {
  'entrees-combat': { pion: [], secteur: [] },
  interpretation: { pion: [], secteur: [] },
  recit: { pion: [], secteur: [] },
  'suite-combat': { pion: ['posture', 'lieu', 'secteur', 'etat'], secteur: [] },
  personne: { pion: ['posture', 'lieu', 'secteur', 'etat'], secteur: [] },
  atout: { pion: ['effectif', 'moral', 'etat', 'posture', 'cache', 'fatigue'], secteur: ['feu', 'colere'] },
  bizarre: { pion: ['effectif', 'moral', 'etat', 'posture', 'cache', 'fatigue', 'lieu', 'secteur'], secteur: ['feu', 'colere'] },
};
const CLES = {
  'entrees-combat': ['entrees', 'pas_de_combat'],
  interpretation: ['intention'],
  'suite-combat': ['suites', 'ecritures'],
  personne: ['choix', 'paroles', 'ecritures'],
  atout: ['verdict', 'ecritures'],
  bizarre: ['ecritures'],
  recit: [],
};
const TOUJOURS = ['ticket', 'par', 'recit', 'demande', 'raison'];
export const TYPES = Object.keys(CLES);
export const PERTE_MAX_PCT = 20;          // une écriture d'arbitre ne tue pas plus d'un cinquième d'une troupe : au-delà, c'est un combat
export const RECIT_MAX = 1200;

// ------------------------------------------------------------------ fabriquer
// Le dossier : les troupes du périmètre telles que la vérité les porte (l'arbitre voit la vérité, pas les croyances).
const CHAMPS_DU_DOSSIER = ['id', 'nom', 'camp', 'type', 'secteur', 'lieu', 'posture', 'etat', 'effectif', 'effectif_depart', 'moral', 'fatigue', 'fleches', 'equipements', 'chef', 'garde', 'a_bord_de'];
export function extraitPion(types, p) {
  const f = ficheDe(types, p), x = {};
  for (const k of CHAMPS_DU_DOSSIER) if (p[k] !== undefined && p[k] !== null) x[k] = p[k];
  x.fiche = { famille: f.famille, qualite: f.qualite, melee: f.melee, protection: f.protection, rupture_pct: f.rupture_pct, tir: f.tir || null };
  return x;
}
const voisinsDe = (carte, id) => [...new Set(carte.liens.filter((l) => l.de === id || l.vers === id).map((l) => (l.de === id ? l.vers : l.de)))];
export function perimetreDe({ carte, pions, secteurs }) {
  const S = [...new Set(secteurs)];
  return { pions: [...new Set(pions)], secteurs: S, sorties: [...new Set(S.flatMap((s) => voisinsDe(carte, s)))].filter((s) => !S.includes(s)) };
}
// La base commune. `defaut` est contrôlée tout de suite : un ticket dont la règle par défaut serait refusée n'existe pas.
export function fabriquer({ type, id, minute = 0, delai = 15, question, verite, carte, types, pions, secteurs, bloque = null, dossier = {}, reponses = {}, defaut, graine = null }) {
  if (!TYPES.includes(type)) throw new Error(`Type de ticket inconnu : ${type}`);
  const perimetre = perimetreDe({ carte, pions, secteurs });
  const t = {
    format: FORMAT, id, type, minute, echeance: minute + delai, bloque: bloque || perimetre.pions, question,
    dossier: { troupes: perimetre.pions.map((pid) => verite.pions.find((p) => p.id === pid)).filter(Boolean).map((p) => extraitPion(types, p)),
      quartiers: perimetre.secteurs.map((sid) => ({ id: sid, nom: carte.secteurs.find((s) => s.id === sid)?.nom, nature: carte.secteurs.find((s) => s.id === sid)?.nature, etat: verite.secteurs?.[sid] || null })), ...dossier },
    perimetre,
    reponses: { cles: [...CLES[type], ...TOUJOURS.filter((k) => !['ticket', 'par'].includes(k))], champs: CHAMPS[type], ...reponses },
    defaut: { ticket: id, par: 'règle par défaut', ...defaut },
    graine: graine || `${id}`,
  };
  const c = controler(verite, t, t.defaut);
  if (c.refus.length) throw new Error(`La règle par défaut du ticket ${id} serait refusée : ${c.refus.join(' ; ')}`);
  return t;
}

// --- 1. les entrées d'un combat hors de l'ordinaire
export function ticketCombat({ id, minute, verite, carte, types, attaquants, defenseurs, secteur, lieu = null, lien = null, verbe = null, recents = {}, raisons = null }) {
  const defaut = entreesParDefaut({ verite, carte, types, attaquants, defenseurs, secteur, lien, verbe, recents });
  const pourquoi = raisons || horsOrdinaire({ verite, types, attaquants, defenseurs });
  let calcul = null;
  try { const k = calculer(types, attaquants.map((x) => verite.pions.find((p) => p.id === x)), defenseurs.map((x) => verite.pions.find((p) => p.id === x)), defaut);
    calcul = { engages: [k.totA, k.totD], rapport: Math.round(k.rapport * 100) / 100, colonne: k.colonne < 0 ? "échec d'office" : COLONNES[k.colonne], modificateur: k.mod, detail: k.mods }; } catch (e) { calcul = { erreur: e.message }; }
  const { pourquoi: _p, moral: _m, ...entrees } = defaut;
  return fabriquer({ type: 'entrees-combat', id, minute, delai: 15, verite, carte, types, pions: [...attaquants, ...defenseurs], secteurs: [secteur],
    question: `Ce combat${lieu ? ` (${lieu})` : ''} sort de l'ordinaire : ${pourquoi.join(' ; ') || 'à vérifier'}. Avec quelles entrées le moteur doit-il le calculer — ou n'y a-t-il pas de combat ?`,
    dossier: { attaquants, defenseurs, lieu, raisons: pourquoi, entrees_par_defaut: entrees, d_ou_viennent_elles: defaut.pourquoi, calcul_par_defaut: calcul },
    reponses: { passages: PASSAGES, drapeaux: DRAPEAUX, mod: [-2, 2] },
    defaut: { entrees } });
}
// --- 2. un ordre écrit en phrases
export function ticketInterpretation({ id, minute, verite, carte, types, ordre }) {
  const p = verite.pions.find((x) => x.id === ordre.unite.id), f = ficheDe(types, p);
  const cible = cibleDe(ordre), sLieu = ordre.lieu?.secteur?.id || p.secteur;
  const pions = [p.id, ...(cible && verite.pions.some((x) => x.id === cible) ? [cible] : [])];
  const dragons = verite.pions.filter((x) => x.type === 'dragon').map((x) => x.id);
  const verbe = verbeParDefaut(ordre.verbe.libelle, { aTir: !!f.tir, cible: !!cible, dragons });
  return fabriquer({ type: 'interpretation', id, minute, delai: 10, verite, carte, types, pions, secteurs: [...new Set([p.secteur, sLieu])],
    question: `${p.nom} a reçu un ordre écrit en phrases : « ${ordre.verbe.libelle} ». À quel ordre du moteur revient-il, contre qui, où, et part-il tout de suite ?`,
    dossier: { ordre: { verbe: ordre.verbe.libelle, quand: ordre.quand || null, but: ordre.but || null, condition: ordre.condition || null, suite: ordre.suite || null, lieu: ordre.lieu?.texte || null, cible: ordre.cible?.nom || null } },
    reponses: { verbes: VERBES_D_INTERPRETATION, quand: ['maintenant', 'attendre'] },
    defaut: { intention: { verbe, cible: cible && pions.includes(cible) ? cible : null, secteur: sLieu, quand: /^\s*(imm|tout de suite|maintenant)/i.test(ordre.quand || 'immédiatement') ? 'maintenant' : 'attendre' } } });
}
// --- 3. la suite d'un combat
export function ticketSuite({ id, minute, verite, carte, types, combat }) {
  const tous = [...combat.attaquants, ...combat.defenseurs];
  const gagne = ['passage pris', 'défenseur en déroute', 'plus de défenseur'].includes(combat.issue);
  const suites = tous.map((pid) => {
    const p = verite.pions.find((x) => x.id === pid), att = combat.attaquants.includes(pid);
    const choix = p?.etat === 'en déroute' ? 'fuir' : att ? (gagne ? 'tenir le passage pris' : 'se reformer') : (gagne ? 'se replier' : 'se reformer');
    return { pion: pid, choix };
  });
  return fabriquer({ type: 'suite-combat', id, minute, delai: 15, verite, carte, types, pions: tous, secteurs: [combat.secteur],
    question: `Le combat « ${combat.cle} » est fini (${combat.issue}). Que fait chaque troupe dans le quart d'heure qui suit ?`,
    dossier: { combat: { cle: combat.cle, issue: combat.issue, crans: Math.floor((combat.quarts || 0) / 4), manches: combat.manches, attaquants: combat.attaquants, defenseurs: combat.defenseurs } },
    reponses: { choix: SUITES },
    defaut: { suites } });
}
// --- 4. la décision d'une personne
export function ticketPersonne({ id, minute, verite, carte, types, personne, autres = [], secteurs, question, choix, defaut, ordre = null }) {
  if (!choix.includes(defaut)) throw new Error('Le choix par défaut doit être un des choix du ticket.');
  return fabriquer({ type: 'personne', id, minute, delai: 20, verite, carte, types, pions: [personne, ...autres], secteurs, question,
    dossier: ordre ? { ordre: { verbe: ordre.verbe.libelle, quand: ordre.quand || null, but: ordre.but || null, cible: ordre.cible?.nom || null, lieu: ordre.lieu?.texte || null } } : {},
    reponses: { choix },
    defaut: { choix: defaut } });
}
// --- 5. un atout ou une ruse   6. un cas bizarre   7. le récit
export function ticketAtout({ id, minute, verite, carte, types, pions, secteurs, question, dossier = {}, defaut = 'echoue' }) {
  return fabriquer({ type: 'atout', id, minute, delai: 20, verite, carte, types, pions, secteurs, question, dossier, reponses: { verdicts: ['reussit', 'reussit-en-partie', 'echoue'], perte_max_pct: PERTE_MAX_PCT }, defaut: { verdict: defaut } });
}
export function ticketBizarre({ id, minute, verite, carte, types, pions, secteurs, question, dossier = {} }) {
  return fabriquer({ type: 'bizarre', id, minute, delai: 20, verite, carte, types, pions, secteurs, question, dossier, reponses: { perte_max_pct: PERTE_MAX_PCT }, defaut: { ecritures: [], raison: 'sans réponse : rien ne change, les troupes gardent leur ordre' } });
}
export function ticketRecit({ id, minute, verite, carte, types, pions, secteurs, faits }) {
  return fabriquer({ type: 'recit', id, minute, delai: 30, bloque: [], verite, carte, types, pions, secteurs, question: 'Raconte en quelques lignes ce que le moteur a calculé ici, sans rien y ajouter.', dossier: { faits }, reponses: { longueur_max: RECIT_MAX },
    defaut: { recit: faits.join(' ') } });
}

// ------------------------------------------------------------------ contrôler, appliquer
// Rend { refus: [...], ecritures: [...contrôlées] }. Ne touche à rien.
export function controler(verite, ticket, reponse) {
  const refus = [], non = (m) => refus.push(m);
  const P = ticket.perimetre, type = ticket.type, R = ticket.reponses || {};
  if (!reponse || typeof reponse !== 'object') return { refus: ['réponse illisible'], ecritures: [] };
  if (reponse.ticket !== ticket.id) non(`la réponse est pour le ticket « ${reponse.ticket} », pas « ${ticket.id} »`);
  for (const k of Object.keys(reponse)) if (!TOUJOURS.includes(k) && !CLES[type].includes(k)) non(`clé « ${k} » non permise pour un ticket « ${type} »`);
  if (reponse.recit !== undefined && (typeof reponse.recit !== 'string' || reponse.recit.length > RECIT_MAX)) non(`récit : du texte, ${RECIT_MAX} caractères au plus`);
  const dansPions = (id) => P.pions.includes(id), dansSecteurs = (id) => P.secteurs.includes(id);

  if (type === 'entrees-combat' && !reponse.pas_de_combat) {
    const e = reponse.entrees;
    if (!e || typeof e !== 'object') non('il faut « entrees » ou « pas_de_combat »');
    else {
      for (const k of Object.keys(e)) if (!['passage', 'mod', 'raison_mod', ...DRAPEAUX].includes(k)) non(`entrée de combat inconnue : ${k}`);
      if (!PASSAGES.includes(e.passage)) non(`passage inconnu : ${e.passage}`);
      if (e.passage === 'escalade' && !ticket.dossier.troupes.some((t) => ticket.dossier.attaquants.includes(t.id) && (t.equipements || []).includes('échelles'))) non("escalade : aucun des attaquants ne porte d'échelles");
      const m = Number(e.mod || 0);
      if (!Number.isInteger(m) || m < R.mod[0] || m > R.mod[1]) non(`modificateur libre hors bornes (${R.mod[0]} à ${R.mod[1]}) : ${e.mod}`);
      if (m && !e.raison_mod) non('un modificateur libre se justifie (raison_mod)');
    }
  }
  if (type === 'interpretation') {
    const i = reponse.intention;
    if (!i || typeof i !== 'object') non('il faut « intention »');
    else {
      if (!R.verbes.includes(i.verbe)) non(`verbe inconnu du moteur : ${i.verbe}`);
      if (i.cible !== null && i.cible !== undefined && !dansPions(i.cible)) non(`cible hors périmètre : ${i.cible}`);
      if (!dansSecteurs(i.secteur)) non(`quartier hors périmètre : ${i.secteur}`);
      if (!R.quand.includes(i.quand)) non(`« quand » doit être : ${R.quand.join(' ou ')}`);
    }
  }
  if (type === 'suite-combat') {
    if (!Array.isArray(reponse.suites)) non('il faut « suites »');
    else for (const s of reponse.suites) { if (!dansPions(s.pion)) non(`troupe hors périmètre : ${s.pion}`); if (!R.choix.includes(s.choix)) non(`suite inconnue : ${s.choix}`); }
  }
  if (type === 'personne' && !R.choix.includes(reponse.choix)) non(`choix inconnu : ${reponse.choix} (possibles : ${R.choix.join(', ')})`);
  if (type === 'atout' && !R.verdicts.includes(reponse.verdict)) non(`verdict inconnu : ${reponse.verdict}`);
  if (type === 'recit' && typeof reponse.recit !== 'string') non('il faut « recit »');

  // les écritures : une troupe ou un quartier DU PÉRIMÈTRE, un champ permis pour ce type, une valeur dans ses bornes
  const ecritures = [];
  for (const e of reponse.ecritures || []) {
    const sur = e.pion ? 'pion' : e.secteur ? 'secteur' : null, cible = e.pion || e.secteur;
    if (!sur) { non('écriture sans « pion » ni « secteur »'); continue; }
    if (sur === 'pion' && !dansPions(cible)) { non(`écriture hors périmètre : la troupe ${cible} n'est pas dans ce ticket`); continue; }
    if (sur === 'secteur' && !dansSecteurs(cible)) { non(`écriture hors périmètre : le quartier ${cible} n'est pas dans ce ticket`); continue; }
    if (!CHAMPS[type][sur].includes(e.champ)) { non(`un ticket « ${type} » n'écrit pas « ${e.champ} » sur ${sur === 'pion' ? 'une troupe' : 'un quartier'}`); continue; }
    const v = e.valeur;
    if (sur === 'pion') {
      const p = verite.pions.find((x) => x.id === cible);
      if (!p) { non(`troupe inconnue de la vérité : ${cible}`); continue; }
      if (e.champ === 'effectif') { const plancher = Math.ceil(p.effectif * (1 - PERTE_MAX_PCT / 100)); if (!Number.isInteger(v) || v > p.effectif || v < plancher) { non(`effectif de ${cible} : entre ${plancher} et ${p.effectif} (pas de renfort, ${PERTE_MAX_PCT} % de pertes au plus), reçu ${v}`); continue; } }
      if (e.champ === 'moral' && (!Number.isInteger(v) || v < 0 || v > 10 || Math.abs(v - (p.moral ?? v)) > 2)) { non(`moral de ${cible} : 0 à 10, deux points d'écart au plus, reçu ${v}`); continue; }
      if (e.champ === 'fatigue' && (!Number.isInteger(v) || v < 0 || v > 5)) { non(`fatigue de ${cible} : 0 à 5, reçu ${v}`); continue; }
      // l'état d'une troupe est un des quatre du moteur ; celui d'une personne est un texte court (« blessé », « prisonnier »…)
      const estPersonne = ticket.dossier.troupes.some((t) => t.id === cible && t.fiche.famille === 'personnes');
      if (e.champ === 'etat' && (estPersonne ? typeof v !== 'string' || v.length > 200 : !ETATS.includes(v))) { non(`état inconnu pour ${cible} : ${v}`); continue; }
      if (e.champ === 'secteur' && !dansSecteurs(v) && !P.sorties.includes(v)) { non(`${cible} ne peut être envoyé qu'en ${[...P.secteurs, ...P.sorties].join(', ')} ; reçu ${v}`); continue; }
      if (['posture', 'lieu'].includes(e.champ) && (typeof v !== 'string' || v.length > 200)) { non(`${e.champ} de ${cible} : un texte court`); continue; }
      if (e.champ === 'cache' && typeof v !== 'boolean') { non(`cache de ${cible} : oui ou non`); continue; }
    } else {
      const s = verite.secteurs?.[cible] || {};
      if (!Number.isInteger(v) || v < 0 || v > 6 || Math.abs(v - (s[e.champ] ?? 0)) > 1) { non(`${e.champ} du quartier ${cible} : un cran d'écart au plus, de 0 à 6, reçu ${v}`); continue; }
    }
    ecritures.push({ [sur]: cible, champ: e.champ, valeur: v });
  }
  return { refus, ecritures };
}
// Rend { ok, refus, verite (une COPIE modifiée, ou la vérité reçue si refus), decision, journal }.
// `decision` est ce que l'horloge reprend à son compte (les entrées du combat, l'intention, le choix…).
export function appliquerReponse(verite, ticket, reponse) {
  const { refus, ecritures } = controler(verite, ticket, reponse);
  if (refus.length) return { ok: false, refus, verite, decision: null, journal: [] };
  const v = copie(verite), journal = [];
  for (const e of ecritures) {
    const cible = e.pion ? v.pions.find((p) => p.id === e.pion) : ((v.secteurs ||= {})[e.secteur] ||= {});
    journal.push({ ...e, avant: cible[e.champ] ?? null });
    cible[e.champ] = e.valeur;
  }
  const decision = { type: ticket.type, par: reponse.par || 'arbitre' };
  for (const k of CLES[ticket.type]) if (k !== 'ecritures' && reponse[k] !== undefined) decision[k] = copie(reponse[k]);
  if (reponse.recit) decision.recit = reponse.recit;
  if (reponse.demande) decision.demande = reponse.demande;       // ce qui sort du périmètre : un nouveau ticket, pas une écriture
  return { ok: true, refus: [], verite: v, decision, journal };
}

// ------------------------------------------------------------------ les fichiers
const fichier = (dossier, id, suffixe = '') => path.join(dossier, `${String(id).replace(/[^\w.-]+/g, '_')}${suffixe}.json`);
const ecrire = (f, x) => { const tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(x, null, 2) + '\n'); fs.renameSync(tmp, f); };
export function lireTickets(dossier) {
  if (!fs.existsSync(dossier)) return [];
  return fs.readdirSync(dossier).filter((f) => f.endsWith('.json') && !f.endsWith('.reponse.json')).sort().map((f) => {
    const t = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')), r = fichier(dossier, t.id, '.reponse');
    return { ...t, ouvert: !fs.existsSync(r) };
  });
}
export const ticketsOuverts = (dossier) => lireTickets(dossier).filter((t) => t.ouvert);
export const ticketsEchus = (dossier, minute) => ticketsOuverts(dossier).filter((t) => t.echeance <= minute);
// Un fichier par ticket. Refuse un identifiant déjà pris, et une troupe déjà bloquée par un autre ticket ouvert :
// deux questions ne tiennent jamais la même troupe.
export function ecrireTicket(dossier, ticket) {
  fs.mkdirSync(dossier, { recursive: true });
  const f = fichier(dossier, ticket.id);
  if (fs.existsSync(f)) throw new Error(`Le ticket ${ticket.id} existe déjà.`);
  for (const t of ticketsOuverts(dossier)) { const commun = (t.bloque || []).filter((p) => (ticket.bloque || []).includes(p)); if (commun.length) throw new Error(`${commun.join(', ')} attend déjà la réponse du ticket ${t.id}.`); }
  ecrire(f, ticket);
  return f;
}
// Répondre : contrôle, applique sur la vérité reçue (en mémoire), et classe la réponse à côté du ticket.
// Une réponse refusée n'est PAS classée : le ticket reste ouvert, et la règle par défaut l'attend à l'échéance.
export function repondre(dossier, id, reponse, verite) {
  const t = lireTickets(dossier).find((x) => x.id === id);
  if (!t) throw new Error(`Ticket inconnu : ${id}`);
  if (!t.ouvert) return { ok: false, refus: [`le ticket ${id} a déjà sa réponse`], verite, decision: null, journal: [] };
  const r = appliquerReponse(verite, t, reponse);
  if (r.ok) ecrire(fichier(dossier, id, '.reponse'), { ...reponse, journal: r.journal });
  return r;
}
// À la minute dite : chaque ticket échu reçoit sa règle par défaut. Rend la vérité et ce qui a été décidé.
export function appliquerEchus(dossier, minute, verite) {
  const faits = [];
  for (const t of ticketsEchus(dossier, minute)) { const r = repondre(dossier, t.id, t.defaut, verite); verite = r.verite; faits.push({ ticket: t.id, ok: r.ok, decision: r.decision, refus: r.refus }); }
  return { verite, faits };
}

// ------------------------------------------------------------------ trois tickets réels de l'archive
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
export function exemplesDeLArchive(archive) {
  const A = path.isAbsolute(archive) ? archive : path.join(ICI, archive);
  const types = lire(path.join(ICI, 'donnees', 'types-pions.json')), carte = lire(path.join(ICI, 'donnees', 'secteurs.json'));
  const veriteAvant = (tour) => lire(path.join(A, 'instantanes', 'ville', `apres-tour-${tour - 1}`, 'etat', 'verite.json'));
  const ordreDe = (tour, siege, pion) => lire(path.join(A, 'ordres', `tour-${tour}-${siege}.json`)).ordres.find((o) => o.unite?.id === pion);
  const tickets = [];
  // 1. tour 39 : les Hightower reçoivent un ordre en phrases (reprendre le bout de mur pris par les Frey)
  { const verite = veriteAvant(39);
    tickets.push({ ticket: ticketInterpretation({ id: 't39-m000-interpretation-v-hightower', minute: 0, verite, carte, types, ordre: ordreDe(39, 'otto', 'v-hightower') }), verite }); }
  // 2. tour 37 : la foule se jette sur des hommes d'armes — un combat que le moteur ne règle pas seul
  { const cas = combatsDeLArchive(A, { de: 37, a: 37 })[0], verite = lire(path.join(cas.avant, 'etat', 'verite.json'));
    tickets.push({ ticket: ticketCombat({ id: 't37-m000-combat-quartier-mer', minute: 0, verite, carte, types, attaquants: cas.attaquants, defenseurs: cas.defenseurs, secteur: cas.secteur, lieu: cas.lieu }), verite, arbitre: entreesDeLArbitre(cas.args) }); }
  // 3. tour 41 : ser Otto fait sommer les hommes de Lamarck du haut de la courtine — que répond leur capitaine ?
  { const verite = veriteAvant(41), ordre = ordreDe(41, 'otto', 'p-otto'), cible = cibleDe(ordre), c = verite.pions.find((p) => p.id === cible);
    tickets.push({ ticket: ticketPersonne({ id: 't41-m060-personne-p-otto', minute: 60, verite, carte, types, personne: 'p-otto', autres: [cible], secteurs: [...new Set(['donjon-rouge', c.secteur])], ordre,
      question: `Le héraut de ser Otto somme ${c.nom} du haut de la courtine. Que fait le capitaine qui l'entend ?`,
      choix: ['écoute et fait porter les mots à son chef', 'refuse d\'écouter', 'accorde de lui-même ce qui est demandé', 'fait tirer sur le héraut'], defaut: 'écoute et fait porter les mots à son chef' }), verite }); }
  return tickets;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  if (!arg('exemples') || !arg('vers')) { console.log('usage : node outils/horloge-tickets.mjs --exemples <archive> --vers <dossier hors de la partie>'); process.exit(1); }
  const vers = path.resolve(arg('vers'));
  if (!path.relative(ICI, vers).startsWith('..') && !path.relative(ICI, vers).startsWith('atelier')) { console.log('REFUSÉ : écrire les exemples hors du projet (ou sous atelier/).'); process.exit(1); }
  for (const { ticket } of exemplesDeLArchive(arg('exemples'))) {
    if (fs.existsSync(fichier(vers, ticket.id))) fs.rmSync(fichier(vers, ticket.id));
    console.log(`${ecrireTicket(vers, ticket)}\n  ${ticket.type} — ${ticket.question}\n  périmètre : ${ticket.perimetre.pions.join(', ')} | ${ticket.perimetre.secteurs.join(', ')}\n  par défaut : ${JSON.stringify(ticket.defaut).slice(0, 300)}`);
  }
}
