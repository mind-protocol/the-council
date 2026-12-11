// Serveur de la table de jeu « La prise de Port-Réal ».
//   node serveur.mjs            (port 8137, ou variable d'environnement PORT)
// Aucun paquet tiers. Il sert la page et les données, n'envoie à un siège que la vue de son camp,
// écrit sur disque tout ce que le joueur fait (brouillons, feuilles, questions), et, quand un tour
// est fini, lance l'IA adverse puis le MJ si lanceur.json le demande. Il ne résout rien lui-même.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { creerRattacheur } from './page/geo.js';
import { traiterTranscription, prechaufferVoix } from './voix/voix.mjs';
import { traiterDire } from './voix/dire.mjs';
import { prendreApresTour } from './outils/instantane.mjs';
import { creerComposition } from './outils/composition.mjs';
import { peindreTour } from './outils/image-tour.mjs';
import * as paris from './outils/paris.mjs';
import * as pouces from './outils/pouces.mjs';
import * as scoreDirect from './outils/score-direct.mjs';
import { avertir as avertirRoutes } from './outils/routes-feuille.mjs';
import { impossibles as impossiblesRemise } from './outils/remise-feuille.mjs';
import { creerSelection } from './outils/selection-serveur.mjs';
import { vuePour as vueDesAtouts } from './outils/atouts-vue.mjs';
import { limiteAvecAtouts } from './outils/atouts-info.mjs';
import { reglages as reglagesCav, actif as cavActif, souverainDe, courrierDuTour, nouvellesDesAutres } from './outils/cavaliers.mjs';
import { creerMessages, texteDuMessage } from './outils/messages-commandants.mjs';
import * as verbesCmd from './outils/verbes-commandant.mjs';
import * as declencheurs from './outils/declencheurs.mjs';
import { synchroniser as synchroTheatre } from './outils/synchro-theatre.mjs';
import { creerRapportsServeur } from './outils/rapports-serveur.mjs';
import { creerConseilPlacement } from './outils/conseil-placement.mjs';
import { creerBataillesServeur } from './outils/batailles-serveur.mjs';
import { creerCommandantsNommes } from './outils/commandants-nommes.mjs';
import { creerVolServeur } from './outils/vol-serveur.mjs';
import * as souffleurIO from './outils/souffleur.mjs';
import { calculerZones, pionsDeLaVue, pionsDeLaVerite } from './outils/zones.mjs';
import { lieutenantsEffectifs, souverainsDe } from './outils/sieges.mjs';
import { creerSouverainIA } from './outils/souverain-ia.mjs';
import * as aidesIA from './outils/aides-ia.mjs';
import { registreDesReconnaissances } from './outils/reconnaissances-ouvertes.mjs';
import { issuePour } from './outils/issue.mjs';
import { toursDuRempart } from './outils/remparts.mjs';
import { publique as meteoPublique, ventDe, texteVent } from './outils/meteo.mjs';

const RACINE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8137);
const FORMAT = 'wargame-port-real/ordres@1';
const ECHELLES = ['ville', 'theatre'];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/plain; charset=utf-8',
};

const abs = (...p) => path.join(RACINE, ...p);
const existe = (...p) => fs.existsSync(abs(...p));
const lireJson = (...p) => JSON.parse(fs.readFileSync(abs(...p), 'utf8'));
const lireOuNul = (...p) => { try { return lireJson(...p); } catch { return null; } };
// Le plan du château de la partie : echelles/ville.json, fichiers.chateau (à défaut donnees/donjon.json). Changer ce
// réglage suffit à jouer sur un autre plan (donnees/donjon-rouge-2.json pour le château détaillé).
const fichierPlanChateau = () => process.env.PLAN_CHATEAU || lireOuNul('echelles', 'ville.json')?.fichiers?.chateau || 'donnees/donjon.json';
const lirePlanChateau = () => lireOuNul(...fichierPlanChateau().split('/'));
function ecrireJson(rel, objet) {
  fs.mkdirSync(path.dirname(abs(rel)), { recursive: true });
  // Windows : un fichier lu au même instant par un autre programme (un outil, un antivirus) refuse l'écriture une fraction
  // de seconde (EBUSY, EPERM, UNKNOWN). Le serveur en est tombé le 9 décembre sur etat/tour.json : on réessaie avant de céder.
  const texte = jsonLisible(objet);
  for (let essai = 0; ; essai++) {
    try { fs.writeFileSync(abs(rel), texte); return; }
    catch (e) { if (essai >= 8 || !['EBUSY', 'EPERM', 'EACCES', 'UNKNOWN'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (essai + 1)); }
  }
}
// JSON indenté, mais les couples [x, y] des tracés restent sur une ligne.
function jsonLisible(objet) {
  return JSON.stringify(objet, null, 2)
    .replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]')
    .replace(/\](,)\s+\[(?=-?\d)/g, '], [') + '\n';
}
const deux = (n) => String(n).padStart(2, '0');
// Les fichiers d'une échelle : à la racine des dossiers pour la ville, dans un sous-dossier sinon.
const sous = (ech) => (ech === 'ville' ? '' : ech);
const relVue = (ech, camp) => path.join('etat', sous(ech), `vue-${camp}.json`);
const relFeuille = (ech, tour, siege) => path.join('ordres', sous(ech), `tour-${deux(tour)}-${siege}.json`);
const relBrouillon = (ech, tour, siege) => path.join('brouillons', sous(ech), `tour-${deux(tour)}-${siege}.json`);
const relTour = (ech) => path.join('etat', sous(ech), 'tour.json');
const relChat = (camp) => path.join('chat', `${camp}.jsonl`);
// Le chef des armées sert UN joueur. Quand un camp a deux souverains (deux attaquants humains), chacun a le sien : son
// fil, sa mémoire de session, son dossier de travail et son plan. La clé est le camp pour le premier souverain (ses
// fichiers d'avant restent les siens) et « camp-siège » pour les suivants. Sans siège, ou à un seul souverain : le camp.
function cleConseil(camp, siege) {
  if (!siege) return camp;
  try { const p = lirePartie(), s = souverainsDe(p, lireOuNul('echelles', `${p.echelle}.json`), camp); return s.length > 1 && s.indexOf(siege) > 0 ? `${camp}-${siege}` : camp; } catch { return camp; }
}
const relConseil = (camp, siege) => path.join('chat', `conseil-${cleConseil(camp, siege)}.jsonl`);   // le fil du chef des armées de ce joueur

const lirePartie = () => lireJson('partie.json');
// Avant la partie : composer et placer son armée (page/selection.html), avec le chef des armées en conseil de guerre.
// Les atouts achetés retirent leurs points au budget de l'armée (un handicap en rend). Mêmes comptes que outils/atouts.mjs.
function coutAtouts(camp, achats) {
  const cat = lireOuNul('donnees', 'atouts.json');
  if (!cat || !achats?.length) return 0;
  const RC = cat.regles_communes || {}, role = Object.entries(lireOuNul('donnees', 'zones-placement.json')?.roles || {}).find(([, c]) => c === camp)?.[0];
  const nb = {}; let depense = 0, rendus = 0, handicaps = 0;
  for (const a of achats) {
    const f = cat.atouts.find((x) => x.id === a.atout), q = a.quantite == null ? 1 : Number(a.quantite);
    if (!f) throw new Error(`atout inconnu : « ${a.atout} »`);
    if (!Number.isInteger(q) || q < 1) throw new Error(`${f.nom} : quantité invalide`);
    if (role && !f.camps.includes(role)) throw new Error(`${f.nom} : réservé ${f.camps.includes('attaquant') ? "à l'attaquant" : 'au défenseur'}`);
    nb[f.id] = (nb[f.id] || 0) + q;
    if (nb[f.id] > (f.max ?? RC.exemplaires_par_defaut ?? 1)) throw new Error(`${f.nom} : ${nb[f.id]} exemplaires, ${f.max ?? 1} au plus`);
    if (f.prix < 0) { rendus += -f.prix * q; handicaps += q; } else depense += f.prix * q;
  }
  if (depense > (RC.plafond_points ?? 30)) throw new Error(`${depense} points d'atouts, le plafond est de ${RC.plafond_points ?? 30}`);
  if (handicaps > (RC.handicaps_max ?? 2)) throw new Error(`${handicaps} handicaps, ${RC.handicaps_max ?? 2} au plus`);
  return depense - rendus;
}
const selection = creerSelection({ racine: RACINE, sieges: () => lirePartie().sieges, lieutenants: () => lieutenantsEffectifs(lirePartie(), lireOuNul('echelles', 'ville.json')), coutAtouts,
  estHumain: (siege) => estHumain(lirePartie(), siege), ouverte: () => !!lirePartie().composition?.ouverte });      // pour les réglages de la partie (taille, difficulté)
const rapportsCav = creerRapportsServeur({ abs, lireOuNul });      // ce que les cavaliers disent en arrivant (outils/rapports.mjs)
// Les messages aux commandants de bataille, l'hypothèse sur l'ennemi, la fin de tour automatique (outils/messages-commandants.mjs).
const messagesCmd = creerMessages({
  lireOuNul: (...p) => lireOuNul(...p), lireJson: (...p) => lireJson(...p), ecrireJson: (rel, o) => ecrireJson(rel, o), supprimer: (rel) => fs.rmSync(abs(rel), { force: true }),
  lirePartie: () => lirePartie(), contexte: (ech) => contexte(ech), lireVue: (ech, camp) => lireVue(ech, camp), lireLignes: (rel) => lireLignes(rel),
  chefDe: (...a) => chefDe(...a), bataillesPour: (...a) => bataillesPour(...a), resoudreLieu: (...a) => resoudreLieu(...a), resoudreRef: (...a) => resoudreRef(...a),
  texte: (v, max) => texte(v, max), ajouterLigne: (rel, m) => ajouterLigne(rel, m), relConseil: (camp, siege) => relConseil(camp, siege),
  feuilleRendue: (ech, tour, siege) => existe(relFeuille(ech, tour, siege)), estHumain: (partie, siege) => estHumain(partie, siege),
  cavaliersAuDepart: (cfg, camp) => cavaliersAuDepart(cfg, camp), brouillon: (ech, tour, siege) => lireOuNul(relBrouillon(ech, tour, siege)),
  lirePlan: (camp, siege) => lirePlan(camp, siege), ecrirePlan: (camp, plan, siege) => ecrireJson(relPlan(camp, siege), plan),
  conseilEnCours: (siege) => [enCours, ...aCotes.values(), ...file].some((t) => t && t.quoi === 'conseil' && t.siege === siege && (!t.genre || t.genre === 'messages')),
});
// Le souverain tenu par l'IA dans un camp qui commande par cavaliers (outils/souverain-ia.mjs) : ses lettres, sa consigne, et le
// siège des capitaines que la table pose ou ôte selon echelles/ville.json → « commandants.camps ». Rien ne change pour un camp non inscrit.
const souverainIA = creerSouverainIA({
  lirePartie: () => lirePartie(), lireOuNul: (...p) => lireOuNul(...p), ecrireJson: (rel, o) => ecrireJson(rel, o), abs: (...p) => abs(...p),
  contexte: (ech) => contexte(ech), lireVue: (ech, camp) => lireVue(ech, camp), bataillesPour: (...a) => bataillesPour(...a), commande: (...a) => commande(...a),
  get horsBataille() { return HORS_BATAILLE; }, limiteOrdres: (...a) => limiteOrdres(...a), acheminement: (...a) => messagesCmd.acheminement(...a), cavaliersAuDepart: (cfg, camp) => cavaliersAuDepart(cfg, camp),
  // l'arbitre de ce tour est lancé, en file, ou a déjà tourné : la bascule attend le tour suivant
  arbitreLance: (ech, tour) => enCours?.quoi === 'mj' || file.some((t) => t.quoi === 'mj') || !!(lireOuNul(REL_LANCEMENTS) || {})[cleLancement({ quoi: 'mj', ech, tour })],
  // ce siège IA refait sa feuille du tour (écrite selon l'autre règle) : comme un lieutenant quand le plan change
  refaire: (ech, tour, siege) => {
    if (iasEnCours.has(siege)) { aRefaire.add(siege); return; }
    fs.rmSync(abs(relFeuille(ech, tour, siege)), { force: true });
    oublierLancement({ quoi: 'ia', siege, ech, tour });
  },
});
let bataillesServeur = null;
const conseilPlacement = creerConseilPlacement({ racine: RACINE, sieges: () => lirePartie().sieges, selection, lancer: (conf, prompt, cwd, marques) => lancer(conf, prompt, cwd, marques), lecons: (siege) => consigneLeconsChef(siege), rangerBatailles: (...a) => bataillesServeur?.rangerPourIA(...a), commandants: () => cmdNommes });
// « Tout en IA » : partie.auto = { jusqu: N } fait jouer TOUS les sièges par l'IA tant que le tour de l'échelle
// active ne dépasse pas N (N = le tour en cours pour un seul tour, 9999 pour enchaîner). Rien d'autre ne change :
// dès que l'arbitre ouvre le tour N+1, chaque siège revient à qui le tenait.
const autoActif = (partie) => !!partie.auto && (partie.echelles[partie.echelle]?.tour ?? 0) <= (partie.auto.jusqu ?? 0);
const estHumain = (partie, siege) => !partie.sieges[siege]?.etat_major && !autoActif(partie) && (partie.mode !== 'ia' || partie.sieges[siege].tenu_par !== 'ia');      // un siège d'état-major (les capitaines) est toujours à l'IA

// ------------------------------------------------------- contexte d'une échelle
const contextes = new Map();
function contexte(ech) {
  const cfg = lireJson('echelles', `${ech}.json`);
  // un siège n'est lieutenant que tant que l'IA le tient : tenu par un humain, c'est un second souverain (outils/sieges.mjs)
  try { const p = lirePartie(); cfg.lieutenants = lieutenantsEffectifs(p, cfg); cfg.etat_major = Object.keys(p.sieges).filter((s) => p.sieges[s].etat_major); } catch { /* partie illisible : la table telle qu'elle est écrite */ }
  const date = ['secteurs', 'reperes', 'fond'].map((k) => fs.statSync(abs(cfg.fichiers[k])).mtimeMs).join('/');
  let c = contextes.get(ech);
  if (!c || c.date !== date) {
    const secteurs = lireJson(cfg.fichiers.secteurs).secteurs;
    const rep = lireJson(cfg.fichiers.reperes);
    const fond = lireJson(cfg.fichiers.fond);
    const types = lireOuNul(cfg.fichiers.types) || {};
    const familleDe = {}, ficheDe = {};
    for (const [famille, liste] of Object.entries(types)) if (!famille.startsWith('_'))
      for (const [id, fiche] of Object.entries(liste)) if (typeof fiche === 'object') { familleDe[id] = famille; ficheDe[id] = fiche; }
    const index = lireOuNul('pions', 'index.json');
    c = {
      date, familleDe, ficheDe, secteurs, reperes: rep.reperes || rep.lieux,
      dessins: new Map((index?.pions || []).map((p) => [p.id, p.fichier])),
      rattacher: creerRattacheur({
        secteurs, reperes: rep.reperes || rep.lieux,
        anneau: fond.rempart?.anneau || null, eau: fond.region?.eau_polygones || null, unite: cfg.unites.distance,
      }),
    };
    contextes.set(ech, c);
  }
  c.cfg = cfg;
  return c;
}

const CATEGORIE = { troupes: 'colonne', defenses: 'defense', engins: 'colonne', soutiens: 'colonne', navires: 'navires', dragons: 'dragon', personnes: 'personne', reseaux: 'agents' };
function categorieDe(c, type) {
  if (c.cfg.categorie_des_types?.[type]) return c.cfg.categorie_des_types[type];
  if (type === 'chevaliers' || (c.ficheDe[type]?.monte && c.familleDe[type] === 'troupes')) return 'cavalerie';
  if (c.familleDe[type]) return CATEGORIE[c.familleDe[type]] || 'colonne';
  return c.cfg.types_unite?.[type] ? type : 'colonne';
}
function vitessesDe(c, type, categorie, phase) {
  if (c.cfg.unites.duree === 'j') return c.cfg.vitesses?.[categorie] || c.cfg.vitesses?.colonne;
  const v = c.ficheDe[type]?.vitesse_kmh;
  if (v && typeof v === 'object' && v.route) return { rue: phase === 'assaut' ? v.assaut ?? v.ville : v.ville, route: v.route, hors_piste: Math.round(v.route * 75) / 100 };
  if (v && typeof v === 'object' && v.voile) return { ligne_droite: v.voile };
  if (typeof v === 'number' && v > 0) return { ligne_droite: v };
  return c.cfg.vitesses_kmh?.[categorie] || c.cfg.vitesses_kmh?.colonne;
}
const PERSONNES = { 'p-aegon': 'aegon-ii', 'p-jaehaera': 'enfants-royaux', 'p-maelor': 'enfants-royaux', 'p-tresor': 'tresor' };
// La foule n’est d’aucun camp : un pion gris à elle (pions/peuple/foule.svg), que ce soit la vérité (camp « peuple »,
// outils/peuple.mjs) ou ce qu’un camp en a vu (une observation dont l’id ou le titre la nomme).
const DESSIN_FOULE = 'peuple/foule.svg';
const estFoule = (camp, o) => camp === 'peuple' || o.camp === 'peuple' || /^foule-/.test(String(o.id || '')) || /^foule-/.test(String(o.pion_ref || '')) || /^foule/i.test(String(o.nom || o.titre || ''));
function dessinDe(c, camp, o) {
  if (estFoule(camp, o) && existe('pions', 'peuple', 'foule.svg')) return DESSIN_FOULE;
  const essais = [o.pion, `dragon:${o.id}`, o.pion_ref && `dragon:${o.pion_ref}`,
    `personne:${PERSONNES[o.pion_ref || o.id] || String(o.pion_ref || o.id).replace(/^p-/, '')}`,
    o.type === 'dragon-enchaine' && 'dragon:dragon-enchaine', `${camp}:${o.type}`];
  for (const e of essais) if (e && c.dessins.has(e)) return c.dessins.get(e);
  return null;
}
const lieuDe = (c, o) => (o.x == null || o.y == null ? null : c.rattacher(o.x, o.y));

// Qui commande une troupe : son siège, le lieutenant de son siège, ou le chef dont son siège est le lieutenant
// (echelles/<id>.json, « lieutenants »). Entre deux ordres pour la même troupe, celui du chef l'emporte.
// Un siège d'état-major (les capitaines, outils/sieges.mjs) commande toutes les troupes de son camp.
const commande = (cfg, siege, f) => !!siege && (f.joueur === siege || cfg.lieutenants?.[siege] === f.joueur || cfg.lieutenants?.[f.joueur] === siege || !!cfg.etat_major?.includes(siege));
// Les batailles (etat/batailles.json, tenu par outils/batailles.mjs) : des troupes rangées sous un chef, qui reçoivent
// un seul ordre pour toutes. Une troupe hors du secteur de la troupe du chef est détachée. Sans ce fichier, la partie
// se joue sans batailles et rien ne change.
const HORS_BATAILLE = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
function bataillesPour(c, camp, brutes, siege) {
  const tout = lireOuNul('etat', 'batailles.json');
  if (!tout) return [];
  const parId = new Map(brutes.map((f) => [f.id, f]));
  return (camp ? [camp] : ['noirs', 'verts']).flatMap((k) => (tout[k] || []).map((b) => {
    const chef = parId.get(b.chef?.pion);
    return {
      id: b.id, nom: b.nom, camp: k, siege: b.siege || chef?.joueur || null,
      chef: { nom: b.chef?.nom || '', pion: b.chef?.pion || null },
      a_moi: !!(siege && chef && commande(c.cfg, siege, chef)),
      membres: (b.membres || []).filter((id) => parId.has(id)).map((id) => { const m = parId.get(id); return { id, nom: m.nom, detachee: !!chef && m.secteur !== chef.secteur && !(m.x != null && chef.x != null && Math.hypot(m.x - chef.x, m.y - chef.y) <= (c.cfg?.commandants?.etendue_bataille_m ?? 0)) }; }),      // en ligne : même secteur, ou à etendue_bataille_m de la troupe du chef
    };
  }));
}
// Le plan de campagne d'un camp (etat/plan-<camp>.json) : ce que fait chaque bataille, où est l'effort, ce qui
// arrête tout. Le chef du camp l'adopte (une proposition du chef des armées, amendée ou non) ; son lieutenant le
// traduit en ordres à chaque tour. Sans batailles il n'y a pas de plan.
const relPlan = (camp, siege) => path.join('etat', `plan-${cleConseil(camp, siege)}.json`);      // un plan par joueur (cleConseil)
const lirePlan = (camp, siege) => (camp ? lireOuNul(relPlan(camp, siege)) : null);
function nettoyerCalendrier(xs) {
  return (Array.isArray(xs) ? xs.slice(0, 8) : []).map((b) => ({
    dans_h: Number.isInteger(Number(b?.dans_h)) && Number(b.dans_h) >= 0 && Number(b.dans_h) <= 42 && Number(b.dans_h) % 6 === 0 ? Number(b.dans_h) : null,
    but: texte(b?.but, 240), actions: texte(b?.actions, 360), si: texte(b?.si, 240), repli: texte(b?.repli, 240),
  })).filter((b) => b.dans_h !== null && b.but && b.actions).sort((a, b) => a.dans_h - b.dans_h).filter((b, i, a) => i === 0 || b.dans_h !== a[i - 1].dans_h);
}
function ancrerCalendrier(plan, tour) {
  const h = lireOuNul('etat', 'verite.json')?.horloge;
  if (!plan || !Number.isInteger(Number(h?.jour)) || !Number.isInteger(Number(h?.heure))) return plan;
  plan.calendrier_base = { jour: Number(h.jour), heure: Number(h.heure) };
  plan.calendrier_tour = tour;
  return plan;
}
// LE CHEMIN VERS LA VICTOIRE, joint au calendrier : le cap que le camp s'est donné (son plan, ou la section « Cap » /
// « Plan » de son carnet) et ce que le barème lui demande, d'après le score en direct (outils/score-direct.mjs).
function cheminVictoire(camp, siege) {
  const cap = [];
  const idee = texte(lirePlan(camp, siege)?.idee, 300);
  if (idee) cap.push(idee);
  else try {
    const carnet = fs.readFileSync(abs('ia', `carnet-${camp}.md`), 'utf8');
    const e = /^## (?:Cap|Plan|But|Objectifs?)\b[^\r\n]*\r?\n/im.exec(carnet);
    if (e) cap.push(...carnet.slice(e.index + e[0].length).split(/^## /m, 1)[0].split(/\r?\n/).map((x) => x.trim().replace(/^[-*]\s*/, '').replace(/\*\*/g, '')).filter(Boolean).slice(0, 4).map((x) => texte(x, 420)));
  } catch { /* pas de carnet : le barème seul */ }
  const bareme = [];
  let S = null; try { S = scoreDirect.calculer(RACINE); } catch { S = null; }
  if (S && !S.erreur) {
    const t = S.total, sg = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0'), pts = (n) => `${n} point${Math.abs(n) > 1 ? 's' : ''}`;
    const lp = S.lignes.filter((l) => /^portes?\b|^quartiers\b/i.test(l.quoi)), pq = lp.reduce((n, l) => n + l.points, 0);
    const garnis = /(\d+) garnis ; (\d+) comptés/.exec(S.lignes.find((l) => /^quartiers\b/i.test(l.quoi))?.quoi || '');
    const colere = (qui) => S.lignes.find((l) => new RegExp('colère[^,]*contre les ' + qui, 'i').test(l.quoi))?.points || 0;
    if (camp === 'noirs') {
      bareme.push(`Score ${sg(t)}. ` + (t < 20 ? `Victoire amère à 20 : encore ${pts(20 - t)}.` : t < 35 ? 'Victoire amère acquise ; victoire à 35, Donjon Rouge tenu.' : t < 45 ? 'Victoire à portée si le Donjon Rouge est tenu ; triomphe à 45.' : 'Triomphe, si le Donjon Rouge est tenu.'));
      bareme.push(pq >= 10 ? 'Portes et quartiers au plafond (10 sur 10) : les points viendront d\'ailleurs, de la colère de la ville contre les Verts, de la pression de l\'ost et des lieux intérieurs.' : `Portes et quartiers : ${pq} sur 10, encore ${pts(10 - pq)} à prendre.`);
      if (colere('noirs') < 0) bareme.push(`La colère de la ville contre eux coûte déjà ${pts(-colere('noirs'))}.`);
      bareme.push('Sans le Donjon Rouge, l\'issue s\'arrête à « victoire amère ». Rhaenyra tuée ou prise : −10 ; Daemon : −6.');
    } else {
      bareme.push(`Score des Noirs ${sg(t)}. ` + (t < 20 ? `La défense tient tant qu'ils restent sous 20 : marge de ${pts(20 - t)}.` : `Il faut leur reprendre ${pts(t - 19)} pour que la défense tienne.`));
      if (garnis && Number(garnis[1]) > Number(garnis[2])) bareme.push(`Ils tiennent ${garnis[1]} quartiers garnis et le plafond n'en compte que ${garnis[2]} : en reprendre un seul ne baisse pas leur score.`);
      if (colere('verts') > 0) bareme.push(`La colère de la ville contre les Verts leur vaut ${sg(colere('verts'))} : c'est le levier à faire baisser.`);
      bareme.push('Garder le Donjon Rouge plafonne leur issue à « victoire amère ». Rhaenyra tuée ou prise : −10 pour eux ; Daemon : −6 ; Vhagar maîtresse du ciel : −6.');
    }
  }
  return cap.length || bareme.length ? { cap, bareme } : null;
}
function calendrierPourVue(camp, siege) {
  const cal = calendrierBrut(camp, siege);
  return cal ? { ...cal, victoire: cheminVictoire(camp, siege) } : cal;
}
function calendrierBrut(camp, siege) {
  const plan = lirePlan(camp, siege);
  if (Array.isArray(plan?.calendrier) && plan.calendrier.length) {
    const fmt = (h) => {
      const n = (Number(plan.calendrier_base?.jour || 1) - 1) * 24 + Number(plan.calendrier_base?.heure || 1) - 1 + h;
      return `J${Math.floor(n / 24) + 1} h${(n % 24) + 1}`;
    };
    return { tour: plan.calendrier_tour ?? plan.pose_au_tour ?? null, lignes: plan.calendrier.map((b) => {
      const plage = plan.calendrier_base ? `${fmt(b.dans_h)} → ${fmt(b.dans_h + 6)}` : `H+${b.dans_h}–H+${b.dans_h + 6}`;
      return `${plage} — ${b.but}. ${b.actions}${b.si ? ` Si ${b.si}.` : ''}${b.repli ? ` Repli : ${b.repli}.` : ''}`;
    }) };
  }
  // Sans plan adopté, le calendrier reste une prévision de campagne tenue par le chef
  // pour ce souverain. On le lit dans son propre fil de conseil, sans créer de faux plan.
  try {
    const m = lireLignes(relConseil(camp, siege)).reverse().find((x) => x.de === 'conseiller' && x.genre === 'ouverture' && Array.isArray(x.calendrier) && x.calendrier.length);
    if (m) {
      const fmt = (h) => {
        const n = (Number(m.calendrier_base?.jour || 1) - 1) * 24 + Number(m.calendrier_base?.heure || 1) - 1 + h;
        return `J${Math.floor(n / 24) + 1} h${(n % 24) + 1}`;
      };
      return { tour: m.tour ?? null, lignes: m.calendrier.map((b) => {
        const plage = m.calendrier_base ? `${fmt(b.dans_h)} → ${fmt(b.dans_h + 6)}` : `H+${b.dans_h}–H+${b.dans_h + 6}`;
        return `${plage} — ${b.but}. ${b.actions}${b.si ? ` Si ${b.si}.` : ''}${b.repli ? ` Repli : ${b.repli}.` : ''}`;
      }) };
    }
  } catch { /* le carnet reste la source de repli */ }
  try {
    const carnet = fs.readFileSync(abs('ia', `carnet-${camp}.md`), 'utf8');
    const entete = /^## (Calendrier[^\r\n]*)\r?\n/im.exec(carnet);
    if (entete) {
      const suite = carnet.slice(entete.index + entete[0].length).split(/^## /m, 1)[0];
      const lignes = suite.split(/\r?\n/).map((x) => x.trim()).filter((x) => /^(?:[-*]\s*)?(?:J\d+\b|H\+\d+\s*[–-]|Glissement\s*:)/i.test(x)).map((x) => x.replace(/^[-*]\s*/, '')).slice(0, 9);
      if (lignes.length) {
        const numero = /\bT(\d+)\b/i.exec(carnet.slice(0, entete.index));
        return { tour: numero ? Number(numero[1]) : null, lignes };
      }
    }
  } catch { /* pas encore de calendrier dans le carnet */ }
  // Le calendrier établi pendant la pose reste la première prévision visible sur la carte principale
  // tant qu'aucun calendrier de plan ou de conseil de partie ne l'a remplacé.
  try {
    const pose = lireOuNul('mise-en-place', 'v2', `calendrier-${camp}.json`);
    if (pose?.siege === siege && Array.isArray(pose.blocs) && pose.blocs.length) {
      return { tour: null, lignes: pose.blocs.map((b) => `H+${b.dans_h}–H+${Number(b.dans_h) + 6} — ${b.but}. ${b.actions}${b.si ? ` Si ${b.si}.` : ''}${b.repli ? ` Repli : ${b.repli}.` : ''}`) };
    }
  } catch { /* pas de calendrier de pose pour ce siège */ }
  return null;
}
function nettoyerPlan(c, camp, siege, p, vue) {
  if (!p || typeof p !== 'object') return null;
  const bs = bataillesPour(c, camp, vue.forces, siege);
  const miennes = new Map(vue.forces.filter((x) => commande(c.cfg, siege, x)).map((x) => [x.id, x]));
  const lieuP = (l) => { try { return l ? resoudreLieu(c, l, camp) : null; } catch { return null; } };
  const verbeP = (v) => texte(typeof v === 'string' ? v : v?.libelle, 160);
  const suiteP = (sv) => (sv && typeof sv === 'object' && verbeP(sv.verbe) ? { verbe: verbeP(sv.verbe), lieu: lieuP(sv.lieu), si: texte(sv.si ?? sv.condition, 300) } : null);
  const batailles = [], vues = new Set();
  for (const o of Array.isArray(p.batailles) ? p.batailles.slice(0, 8) : []) {
    const b = bs.find((x) => x.id === (o?.bataille?.id ?? o?.bataille));
    if (!b || vues.has(b.id) || !verbeP(o.verbe)) continue;
    vues.add(b.id);
    batailles.push({ bataille: { id: b.id, nom: b.nom, siege: b.siege }, verbe: verbeP(o.verbe), lieu: lieuP(o.lieu), but: texte(o.but, 400), roles: texte(o.roles, 300), suite: suiteP(o.suite), arret: texte(o.arret, 300) });
  }
  const directs = [];
  for (const o of Array.isArray(p.directs) ? p.directs.slice(0, 6) : []) {
    const u = miennes.get(o?.unite?.id ?? o?.unite);
    if (!u || !verbeP(o.verbe)) continue;
    directs.push({ unite: { id: u.id, nom: u.nom }, verbe: verbeP(o.verbe), lieu: lieuP(o.lieu), but: texte(o.but, 300) });
  }
  if (!batailles.length && !directs.length) return null;
  return {
    id: texte(String(p.id || ''), 12).replace(/[^\w-]/g, '') || 'A', nom: texte(p.nom, 80) || 'Plan', idee: texte(p.idee, 400), effort: texte(p.effort, 200),
    batailles, directs, calendrier: nettoyerCalendrier(p.calendrier), refus: texte(p.refus, 300), hypotheses: texte(p.hypotheses, 400), cavaliers: texte(p.cavaliers, 300), prix: texte(p.prix, 300),
    sans_role: bs.filter((b) => !vues.has(b.id)).map((b) => b.nom),
  };
}
// Les plans de tous les souverains du camp, chacun sous le nom du sien : ce que lisent les capitaines, qui servent les deux.
function plansDuCamp(camp) {
  let souv = [];
  try { const p = lirePartie(); souv = souverainsDe(p, lireOuNul('echelles', `${p.echelle}.json`), camp).map((s) => [s, p.sieges[s]?.nom || s]); } catch { /* un seul plan */ }
  if (souv.length < 2) return textePlan(camp);
  return souv.map(([s, nom]) => { const t = textePlan(camp, s); return t ? `PLAN DE ${nom.toUpperCase()} (pour SES batailles) :\n${t}` : ''; }).filter(Boolean).join('\n\n');
}
function textePlan(camp, siege) {
  const p = lirePlan(camp, siege);
  if (!p) return '';
  const lieuT = (l) => (l?.texte ? ` — ${l.texte}` : '');
  const plage = (b) => {
    const fmt = (h) => {
      const n = (Number(p.calendrier_base?.jour || 1) - 1) * 24 + Number(p.calendrier_base?.heure || 1) - 1 + h;
      return `J${Math.floor(n / 24) + 1} h${(n % 24) + 1}`;
    };
    return p.calendrier_base ? `${fmt(b.dans_h)} → ${fmt(b.dans_h + 6)}` : `H+${b.dans_h}–H+${b.dans_h + 6}`;
  };
  const dernier = (p.historique || []).at(-1);
  return [
    `PLAN EN COURS « ${p.nom} » (adopté au tour ${p.pose_au_tour})${p.idee ? ' : ' + p.idee : ''}`,
    p.effort ? `Effort principal : ${p.effort}` : '',
    ...p.batailles.map((b) => `- ${b.bataille.nom} [${b.bataille.id}] : ${b.verbe}${lieuT(b.lieu)}${b.but ? ' ; but : ' + b.but : ''}${b.roles ? ' ; rôles : ' + b.roles : ''}${b.suite ? ` ; PUIS ${b.suite.verbe}${lieuT(b.suite.lieu)}${b.suite.si ? ' (si ' + b.suite.si + ')' : ''}` : ''}${b.arret ? ' ; ARRÊT : ' + b.arret : ''}`),
    ...(p.directs || []).map((d) => `- ${d.unite.nom} [${d.unite.id}], ordre direct du chef : ${d.verbe}${lieuT(d.lieu)}${d.but ? ' ; but : ' + d.but : ''}`),
    ...(p.calendrier || []).length ? [`CALENDRIER GLISSANT (prévision, blocs de 6 h ; actualisé au tour ${p.calendrier_tour ?? p.pose_au_tour}) :`, ...p.calendrier.map((b) => `- ${plage(b)} : ${b.but} ; actions : ${b.actions}${b.si ? ' ; si : ' + b.si : ''}${b.repli ? ' ; repli : ' + b.repli : ''}`)] : [],
    p.refus ? `Ce qu'on refuse : ${p.refus}` : '', p.hypotheses ? `Ce qu'on suppose de l'ennemi : ${p.hypotheses}` : '',
    dernier ? `Dernier point (tour ${dernier.tour}) : le plan ${dernier.etat}${dernier.note ? ' — ' + dernier.note : ''}` : '',
  ].filter(Boolean).join('\n');
}
function force(c, f, camp, siege, phase) {
  const categorie = categorieDe(c, f.type);
  const fiche = c.ficheDe[f.type];
  return {
    id: f.id, joueur: f.joueur, camp, type: f.type, categorie, nom: f.nom,
    commandant: f.chef || f.cavalier || f.commandant || '',
    effectif: f.effectif ?? f.nefs ?? null,
    effectif_texte: f.effectif_texte || (f.effectif ? `${f.effectif} hommes` : f.nefs ? `${f.nefs} nefs` : '') ,
    type_nom: fiche?.nom || c.cfg.types_unite?.[categorie]?.nom || f.type,
    x: f.x ?? null, y: f.y ?? null, lieu: lieuDe(c, f),
    etat: f.etat || f.posture || '', a_bord_de: f.a_bord_de || null,
    ...(f.nouvelles ? { nouvelles: f.nouvelles } : {}), ...(f.nouvelles_du_tour != null ? { nouvelles_du_tour: f.nouvelles_du_tour } : {}),      // commandement par cavaliers : état connu par un rapport daté
    equipements: f.equipements || [], notes: f.notes || '',
    dessin: dessinDe(c, camp, f), vitesses: vitessesDe(c, f.type, categorie, phase),
    lourdes_par_tour: fiche?.actions_lourdes_par_tour ?? null,
    a_moi: commande(c.cfg, siege, f),
    fiche: f, // le pion tel qu'il est dans la vue du camp (moral, fatigue, pertes… pour page/etats.js)
  };
}
function observation(c, o, campVu) {
  return {
    id: o.id, genre: o.genre || 'troupe', titre: o.titre, estimation: o.estimation || '', source: o.source || '',
    age: o.age || '', age_heures: o.age_heures ?? 0, vu_au_tour: o.vu_au_tour ?? null, certitude: o.certitude || 'douteux',
    x: o.x ?? null, y: o.y ?? null, lieu: lieuDe(c, o), engage: o.engage || null,
    dessin: dessinDe(c, campVu, { pion: typeof o.pion === 'string' && o.pion.includes(':') ? o.pion : null, pion_ref: o.pion, id: o.id, type: o.pion_type, titre: o.titre }),
  };
}

// Le feu dans la ville, tel que la carte le dessine (page/feu.js). Un incendie se voit de partout : les deux camps
// reçoivent les mêmes feux, sauf ceux que l'arbitre réserve (`connu_de`). Deux sources : le niveau de feu de chaque
// secteur, tenu par la règle dans etat/verite.json, et les feux posés à la main dans etat/feux.json.
function feuxPour(c, ech, camp, arbitre) {
  if (ech !== 'ville') return [];
  const ETATS = ['', 'Foyers', 'Incendie', 'Embrasement'], niveauDe = (v) => Math.max(0, Math.min(3, Math.round(Number(v) || 0)));
  const parSecteur = new Map(), feux = [];
  const poserSecteur = (sid, n, nom, note) => {
    const s = c.secteurs.find((x) => x.id === sid);
    if (!s || n < 1) return;
    const deja = parSecteur.get(sid);
    if (deja && deja.niveau >= n && !note) return;
    parSecteur.set(sid, { id: 'secteur:' + sid, secteur: sid, niveau: Math.max(n, deja?.niveau || 0), nom: nom || s.nom, etat: ETATS[n], note: note || deja?.note || '', x: s.centre?.[0] ?? null, y: s.centre?.[1] ?? null });
  };
  // Les cendres : le serveur retient dans etat/cendres.json chaque secteur qu'il a vu brûler (son pire niveau, le
  // dernier tour où il brûlait). Un secteur retenu qui ne brûle plus se dessine en cendres.
  const memoire = lireOuNul('etat', 'cendres.json') || { _lisez_moi: "Les secteurs qui ont brûlé : tenu par le serveur (feuxPour), d'après le niveau de feu des secteurs dans etat/verite.json. Par secteur : niveau_max (le pire niveau atteint) et dernier_tour (le dernier tour où il brûlait). Un secteur listé ici qui ne brûle plus se dessine en cendres sur la carte. On peut y ajouter à la main un quartier brûlé avant que ce fichier existe.", secteurs: {} };
  memoire.secteurs ||= {};
  const tourIci = lireOuNul('etat', 'tour.json')?.tour ?? null, avant = JSON.stringify(memoire.secteurs), cendres = [];
  const verSecteurs = lireOuNul('etat', 'verite.json')?.secteurs || {};
  for (const [sid, e] of Object.entries(verSecteurs)) {
    const n = niveauDe(e?.feu);
    if (n >= 1) { const m = memoire.secteurs[sid] || {}; memoire.secteurs[sid] = { niveau_max: Math.max(n, m.niveau_max || 0), dernier_tour: tourIci ?? m.dernier_tour ?? null }; }
    poserSecteur(sid, n);
  }
  if (JSON.stringify(memoire.secteurs) !== avant) { try { fs.writeFileSync(abs('etat', 'cendres.json'), JSON.stringify(memoire, null, 2) + '\n'); } catch { /* la carte se passe de la mémoire des cendres */ } }
  for (const [sid, m] of Object.entries(memoire.secteurs)) {
    const s = c.secteurs.find((x) => x.id === sid);
    if (!s || niveauDe(verSecteurs[sid]?.feu) >= 1) continue;
    cendres.push({ id: 'cendres:' + sid, cendres: true, secteur: sid, niveau: niveauDe(m.niveau_max) || 2, nom: s.nom, note: m.dernier_tour != null ? `brûlait encore au tour ${m.dernier_tour}` : '', x: s.centre?.[0] ?? null, y: s.centre?.[1] ?? null });
  }
  (lireOuNul('etat', 'feux.json')?.feux || []).forEach((f, i) => {
    if (!f || (!arbitre && Array.isArray(f.connu_de) && !f.connu_de.includes(camp))) return;
    const n = niveauDe(f.niveau ?? 1);
    if (n < 1) return;
    let x = Number(f.x), y = Number(f.y);
    if ((!Number.isFinite(x) || !Number.isFinite(y)) && f.lieu) { const l = resoudreLieu(c, f.lieu, arbitre ? 'arbitre' : camp); x = l?.x; y = l?.y; }
    if (!Number.isFinite(x) || !Number.isFinite(y)) { if (f.secteur && !f.cendres) poserSecteur(String(f.secteur), n, texte(f.nom, 80), texte(f.note, 240)); return; }
    if (f.cendres) { cendres.push({ id: 'cendres:' + (f.id || i), cendres: true, x, y, rayon: Math.max(8, Math.min(600, Number(f.rayon_m) || 40)), niveau: n, nom: texte(f.nom, 80) || 'Feu éteint', note: texte(f.note, 240) }); return; }
    feux.push({ id: 'feu:' + (f.id || i), x, y, rayon: Math.max(8, Math.min(600, Number(f.rayon_m) || [0, 25, 60, 110][n])), niveau: n, nom: texte(f.nom, 80) || 'Feu', etat: ETATS[n], note: texte(f.note, 240) });
  });
  return [...cendres, ...parSecteur.values(), ...feux];
}

function rendues(partie, ech) {
  const tour = partie.echelles[ech].tour, r = {};
  for (const s of Object.keys(partie.sieges)) r[s] = existe(relFeuille(ech, tour, s));
  return r;
}

// Un ordre court tant qu'il n'est pas remplacé : pour chaque pion du siège, le dernier ordre donné
// aux tours précédents (tel qu'il a été écrit ; c'est le MJ qui sait ce qu'il en reste).
function ordresEnCours(ech, tour, siege) {
  const res = {};
  for (let t = 1; t < tour; t++) {
    const f = lireOuNul(relFeuille(ech, t, siege));
    const court = (o) => ({ tour: t, verbe: o.verbe, lieu: o.lieu, cible: o.cible, axe: o.axe && { points: o.axe.points }, formation: o.formation || null, quand: o.quand, but: o.but, condition: o.condition, suite: o.suite || null, arret: o.arret || '' });
    // l'ordre d'une bataille vaut pour toutes ses troupes en ligne ; un ordre direct à l'une d'elles, sur la même feuille, prime
    for (const o of f?.ordres || []) if (o.bataille && !o.reorganisation) for (const m of o.bataille.membres || []) res[m.id] = { ...court(o), bataille: { id: o.bataille.id, nom: o.bataille.nom }, par_bataille: m.id !== o.unite.id };
    for (const o of f?.ordres || []) if (!o.bataille) res[o.unite.id] = court(o);
  }
  return res;
}

// Les ordres en cours des autres sièges du même camp : la carte les montre, pour qu'on voie ce que fera toute l'armée.
function ordresAllies(partie, ech, tour, siege) {
  const camp = partie.sieges[siege]?.camp, res = {};
  for (const [s, d] of Object.entries(partie.sieges)) {
    if (s === siege || d.camp !== camp) continue;
    // la feuille que notre lieutenant vient de rendre pour ce tour se voit tout de suite : son chef peut la corriger d'un ordre à lui
    const lieutenant = contexte(ech).cfg.lieutenants?.[s] === siege || !!contexte(ech).cfg.etat_major?.includes(s);      // les capitaines écrivent pour les batailles des deux souverains
    // commandement par cavaliers : ce que décident les commandants (siège tenu par l'IA) ne se sait que par leurs rapports, pas en lisant leur feuille
    if (contexte(ech).cfg.commandants?.camps?.includes(camp) && contexte(ech).cfg.commandants?.ordres_caches !== false && d.tenu_par === 'ia') continue;
    for (const [id, o] of Object.entries(ordresEnCours(ech, tour + (lieutenant ? 1 : 0), s))) res[id] = { ...o, siege: s };
  }
  return res;
}

// La limite d'ordres se lit par phase (0 ou null : sans plafond, un ordre par unité).
// Les atouts peuvent changer le plafond d'un siège (état-major rodé : un ordre de plus ; chef retenu ailleurs : aucun).
function limiteOrdres(cfg, phase, siege = null) {
  const l = limiteDeBase(cfg, phase, siege);
  if (!siege) return l;
  // commandement par cavaliers : plus de plafond pour ce camp — la voix et les cavaliers limitent le souverain,
  // et le lieutenant écrit pour tous les commandants de bataille
  try {
    const partie = lirePartie(), camp = partie.sieges[siege]?.camp;
    if (phase !== 'plan' && cavActif(cfg, camp, lireOuNul('etat', 'batailles.json'))) return souverainsDe(partie, cfg, camp).includes(siege) ? reglagesCav(cfg).ordres_du_souverain : 60;
  } catch { /* on garde la limite ordinaire */ }
  try {
    const partie = lirePartie(), reg = lireOuNul('etat', 'atouts.json');
    if (!reg) return l;
    return limiteAvecAtouts(l, reg, { camp: partie.sieges[siege]?.camp, siege, lieutenants: cfg.lieutenants || {}, tour: partie.echelles.ville.tour });
  } catch { return l; }
}
function limiteDeBase(cfg, phase, siege = null) {
  const l = cfg.phases?.[phase]?.limite_ordres ?? cfg.limite_ordres ?? 5;
  if (!l) return 80;
  // un siège sans lieutenant, et qui n'en est pas un, commande seul tout son camp : il a droit à plus d'ordres
  const lts = cfg.lieutenants || {}, seul = !!siege && Object.keys(lts).length > 0 && !lts[siege] && !Object.values(lts).includes(siege);
  if (siege && lts[siege]) {
    try {
      const camp = lirePartie().sieges[siege]?.camp, n = (lireOuNul('etat', 'batailles.json')?.[camp] || []).filter((b) => b.siege === siege).length;
      if (n && lirePlan(camp, siege)) return Math.max(l, n + (cfg.plan?.ordres_lieutenant_en_plus ?? 2));
    } catch { /* pas de plan : la limite ordinaire */ }
  }
  return seul ? Math.ceil(l * (cfg.ordres_sans_lieutenant || 1)) : l;
}
// Où est le chef d'un siège : la vue du camp peut le déplacer (chefs.<siège>), sinon partie.json le dit.
function chefDe(partie, siege, vue) {
  const def = vue?.chefs?.[siege] || partie.sieges[siege]?.chef;
  if (!def) return null;
  if (def.pion) {
    const f = (vue?.forces || []).find((x) => x.id === def.pion);
    return f && f.x != null ? { pion: f.id, x: f.x, y: f.y, nom: `avec ${f.nom}` } : null;
  }
  return def.x != null ? { pion: null, x: def.x, y: def.y, nom: def.lieu || 'à son poste' } : null;
}
// Le plan d'assaut d'un siège : sa dernière feuille rendue en phase « plan ».
function planDe(ech, tour, siege) {
  for (let t = tour - 1; t >= 1; t--) {
    const f = lireOuNul(relFeuille(ech, t, siege));
    if (f?.phase === 'plan') return { tour: t, signaux: f.signaux || [], ordres: f.ordres.length };
  }
  return null;
}

// Le ciel du moment, pour que la carte se teinte : aube | jour | crepuscule | nuit. L'heure est publique (seule l'horloge
// est lue dans la vérité, rien d'autre) ; sans horloge réglée, on lit le texte du moment.
function cielDe(ech, P) {
  const h = ech === 'ville' ? lireOuNul('etat', 'verite.json')?.horloge : null;
  if (h?.heure) return h.heure === 1 ? 'aube' : h.heure <= 13 ? 'jour' : h.heure === 14 ? 'crepuscule' : h.heure === 24 ? 'aube' : 'nuit';
  const m = String(P?.moment || '').toLowerCase();
  if (/aube|première lumière|point du jour/.test(m)) return 'aube';
  if (/crépuscule|tombée|soir/.test(m)) return 'crepuscule';
  if (/nuit|minuit/.test(m)) return 'nuit';
  return 'jour';
}

// Les places des pions de la vue du camp au début du tour d'avant, lues dans l'instantané pris deux tours plus tôt :
// la table en trace le déplacement du tour d'avant (page/table.js, « d'où vient chaque pion »). Rien que ce que ce
// camp savait alors ; null s'il n'y a pas d'instantané.
function placesAvant(ech, camp, tour) {
  const vue = lireOuNul('instantanes', ech, `apres-tour-${String(tour - 2).padStart(2, '0')}`, relVue(ech, camp));
  if (!vue) return null;
  const places = (liste) => Object.fromEntries((liste || []).filter((p) => p.id && p.x != null && p.y != null && !p.a_bord_de).map((p) => [p.id, [Math.round(p.x), Math.round(p.y)]]));
  return { tour: tour - 1, forces: places(vue.forces), observations: places(vue.observations) };
}
// LE FILM DU TOUR (page/film.js). Au début de chaque tour, la première fois qu'un siège du camp regarde la table sans
// que l'arbitre travaille, on garde une photo de la VUE DU CAMP (rien que ce qu'il sait : ses troupes, ses observations).
// La page rejoue ensuite le passage de la photo du tour d'avant à l'état présent. Rien n'est lu dans la vérité.
const relFilm = (camp, tour) => path.join('etat', 'film', `${camp}-tour-${String(tour).padStart(2, '0')}.json`);
function photoDuFilm(ech, camp, tour, vue) {
  if (ech !== 'ville' || !camp || !vue || enCours?.quoi === 'mj' || enCours?.quoi === 'arbitre' || existe(relFilm(camp, tour))) return;
  try {
    fs.mkdirSync(abs('etat', 'film'), { recursive: true });
    fs.writeFileSync(abs(relFilm(camp, tour)), JSON.stringify({
      camp, tour, pris_le: new Date().toISOString(),
      forces: (vue.forces || []).map((f) => ({ id: f.id, x: f.x, y: f.y, secteur: f.secteur, effectif: f.effectif ?? null, etat: f.etat ?? null, posture: f.posture ?? null, a_bord_de: f.a_bord_de ?? null })),
      observations: (vue.observations || []).map((o) => ({ id: o.id, pion: o.pion ?? null, x: o.x, y: o.y })),
    }));
  } catch { /* le film est un agrément : jamais une panne */ }
}
function etatPour(siege, ech) {
  const partie = lirePartie();
  const arbitre = siege === 'arbitre';
  if (!arbitre && !partie.sieges[siege]) return null;
  const c = contexte(ech);
  const P = partie.echelles[ech];
  const camp = arbitre ? null : partie.sieges[siege].camp;
  const autreCamp = camp === 'noirs' ? 'verts' : 'noirs';
  let forces = [], observations = [], messagers = [], chef = null, brutes = [], batailleEnCours = null;
  if (arbitre) {
    const verite = ech === 'ville' ? lireOuNul('etat', 'verite.json') : null;
    const pions = verite ? verite.pions : ['noirs', 'verts'].flatMap((k) => (lireVue(ech, k)?.forces || []).map((f) => ({ ...f, camp: k })));
    forces = pions.map((f) => force(c, f, f.camp, null, P.phase)); brutes = pions;
    messagers = verite?.messagers || [];
  } else {
    const vue = lireVue(ech, camp) || { forces: [], observations: [] };
    // la carte du royaume suit la bataille en cours : les forces du camp engagées dans la ville sont montrées à Port-Réal,
    // avec ce qui leur reste (outils/synchro-theatre.mjs ; deux vues du MÊME camp, rien d'autre)
    if (ech === 'theatre' && partie.echelle === 'ville') {
      try { const vueVille = lireVue('ville', camp); let bats = []; try { bats = bataillesPour(contexte('ville'), camp, vueVille?.forces || [], siege) || []; } catch { /* sans batailles : réparti par ost */ } const r = synchroTheatre({ forces: vue.forces, vueVille, partieVille: partie.echelles.ville, lieux: lireOuNul('donnees', 'theatre', 'lieux.json')?.lieux || [], batailles: bats, camp }); vue.forces = r.forces; batailleEnCours = r.bataille; }
      catch (e) { console.error(`  carte du royaume : synchronisation avec la bataille manquée : ${e.message}`); }
    }
    photoDuFilm(ech, camp, P.tour, vue);
    forces = vue.forces.map((f) => force(c, f, camp, siege, P.phase)); brutes = vue.forces;
    observations = vue.observations.map((o) => observation(c, o, autreCamp));
    messagers = vue.messagers || [];          // un camp ne voit que ses propres messagers
    chef = chefDe(partie, siege, vue);
  }
  const etat = {
    partie: { id: partie.id, nom: partie.nom, variante: partie.variante, mode: partie.mode, echelle_active: partie.echelle, ...P, ciel: cielDe(ech, P), meteo: ech === 'ville' ? meteoPublique(lireOuNul('etat', 'verite.json')) : null },      // le temps qu'il fait et le vent : publics, jamais la suite
    echelle: c.cfg, echelles: ECHELLES.filter((e) => existe('echelles', `${e}.json`)).map((e) => ({ id: e, bouton: lireJson('echelles', `${e}.json`).bouton })),
    sieges: partie.sieges, moi: siege, camp, arbitre,
    forces, observations,
    calendriers_campagne: arbitre && ech === 'ville' ? Object.fromEntries(['noirs', 'verts']
      .flatMap((k) => souverainsDe(partie, c.cfg, k).map((s) => [s, calendrierPourVue(k, s)]))
      .filter(([, cal]) => cal?.lignes?.length)) : null,
    avant: arbitre ? null : placesAvant(ech, camp, P.tour),      // d'où vient chaque pion : ses places au début du tour d'avant
    rendues: rendues(partie, ech), tour_etat: pourLeSiege(etatDuTour(partie, ech), ech, camp, arbitre),
    rythme: arbitre ? null : rythmeDuCamp(partie, ech, camp),
    feuille: arbitre ? null : lireOuNul(relFeuille(ech, P.tour, siege)),
    brouillon: arbitre ? null : lireOuNul(relBrouillon(ech, P.tour, siege)),
    // pendant qu'un tour se résout par zones, le siège prépare déjà le tour suivant (PUT /api/brouillon avec « tour » : le tour suivant)
    ...(!arbitre && zonesDuTour?.ech === ech && zonesDuTour.tour === P.tour ? { brouillon_suivant: lireOuNul(relBrouillon(ech, P.tour + 1, siege)) || { tour: P.tour + 1, ordres: [] } } : {}),
    ordres_en_cours: arbitre ? {} : ordresEnCours(ech, P.tour, siege),
    ordres_allies: arbitre ? {} : ordresAllies(partie, ech, P.tour, siege),
    messagers, chef, plan: arbitre ? null : planDe(ech, P.tour, siege),
    calendrier_campagne: arbitre || ech !== 'ville' ? null : calendrierPourVue(camp, siege),
    feux: feuxPour(c, ech, camp, arbitre),
    limite_ordres: limiteOrdres(c.cfg, P.phase, arbitre ? null : siege),
    // commandement par cavaliers : combien le souverain en a sous la main, et de quand datent les nouvelles de chaque bataille
    cavaliers: ech === 'ville' && !arbitre ? cavaliersDuSiege(lireVue(ech, camp)?.cavaliers || cavaliersAuDepart(c.cfg, camp), siege) : null,
    // L'arbitre voit les courriers des deux camps sur sa carte ; chaque joueur ne reçoit que ceux de sa propre vue.
    correspondances_commandants: arbitre && ech === 'ville' ? (() => {
      const sieges = Object.keys(partie.sieges).filter((s) => !partie.sieges[s]?.etat_major);
      const camps = ['noirs', 'verts'].map((k) => [k, lireVue(ech, k)?.cavaliers || {}]);
      return {
        messages: sieges.flatMap((s) => { const sc = messagesCmd.scelles(ech, s); return (sc?.messages || []).map((m) => ({ ...m, siege: s, parti_au_tour: sc.tour })); }),
        rentres: camps.flatMap(([k, cv]) => (cv.rentres || []).map((x) => ({ ...x, camp: k }))),
        rapports: camps.flatMap(([k, cv]) => (cv.rapports || []).map((x) => ({ ...x, camp: k }))),
      };
    })() : null,
    // les vivres du camp (outils/vivres.mjs, écrits dans sa vue) : pour le souverain seulement, et rien de l'autre camp
    vivres: ech === 'ville' && !arbitre ? (() => { try { const s = souverainsDe(partie, c.cfg, camp); return !s.length || s.includes(siege) ? lireVue(ech, camp)?.vivres || null : null; } catch { return null; } })() : null,
    // les zones de combat : celles que la vue du camp permet de connaître (l'arbitre a les vraies)
    zones: zonesPour(ech, camp, arbitre),
    // les atouts : un camp ne reçoit que ce qu'il a le droit d'en voir (outils/atouts-vue.mjs) ; l'arbitre, le registre entier
    atouts: ech !== 'ville' ? null : arbitre ? lireOuNul('etat', 'atouts.json') : (lireOuNul('etat', 'atouts.json') ? vueDesAtouts(lireOuNul('etat', 'atouts.json'), camp) : null),
    batailles: ech === 'ville' ? bataillesPour(c, camp, brutes, arbitre ? null : siege) : [],
    plan_campagne: arbitre ? { noirs: lirePlan('noirs'), verts: lirePlan('verts') } : lirePlan(camp, siege),
    // les messages aux commandants : ceux que ce siège a scellés ce tour, et le réglage de la fin de tour automatique
    ...(arbitre ? {} : messagesCmd.pourEtat(ech, siege, c.cfg)),
    // ce que les commandants à portée de voix ont en tête, dès qu'ils l'ont écrit (commandants.reaction_immediate)
    intentions: arbitre ? null : intentionsPour(c, ech, camp, siege),
    // sur la carte du royaume, pendant que la partie se joue dans la ville : le résumé de la bataille, vu de ce camp
    bataille_en_cours: batailleEnCours,
    // le signal convenu : donné ou non ce tour par ce camp
    signal: arbitre ? null : signalPour(ech, camp),
  };
  if (arbitre) {
    etat.feuilles = {};
    for (const s of Object.keys(partie.sieges)) etat.feuilles[s] = lireOuNul(relFeuille(ech, P.tour, s));
    // LES COMMANDANTS DE BATAILLE écrivent chacun leur part (etat/batailles/rendu-<camp>-<bataille>.json) avant que la
    // feuille de leur siège soit rendue, quand TOUS ont fini : la tribune montre chaque part dès qu'elle est écrite,
    // mise en forme comme une feuille (composerFeuille, qui n'écrit rien). `provisoire` : pas encore rendue.
    for (const [s, d] of Object.entries(partie.sieges)) {
      if (etat.feuilles[s] || !d.etat_major) continue;
      try {
        const parts = ((lireOuNul('etat', 'batailles.json') || {})[d.camp] || []).map((b) => lireOuNul(relRendu(d.camp, b.id)))
          .filter((r) => r?.tour === P.tour).map((r) => r.rendus?.[r.dernier]?.ordres || []).filter((l) => l.length);
        if (!parts.length) continue;
        let [code, f] = composerFeuille(s, ech, { ordres: parts.flat(), tour: P.tour });
        if (code !== 200) {      // une part refusée ne cache pas les autres
          const bons = parts.flatMap((l) => { const [c2, f2] = composerFeuille(s, ech, { ordres: l, tour: P.tour }); return c2 === 200 ? f2.ordres : []; });
          f = bons.length ? { ordres: bons } : null;
        }
        if (f?.ordres?.length) etat.feuilles[s] = { ...f, provisoire: true, commandants: parts.length };
      } catch { /* la feuille rendue le dira */ }
    }
  }
  return etat;
}

// ------------------------------------------------------------- les feuilles
// les textes d'ordres (but, condition) portent des conditions entières : 4 000 caractères, pas 600
const LONG = 4000;
const texte = (v, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const nombre = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);

function nettoyerLieu(c, l, camp = null) {
  // un lieu du plan du château nommé par son id ou son nom (`chateau`), parmi ceux que CE camp connaît : il l'emporte sur
  // x, y (son point), et son id reste dans l'ordre pour que l'horloge y poste la troupe (outils/horloge-suit.mjs)
  const lc = camp && l && (typeof l.chateau === 'string' || typeof l.chateau === 'number') ? lieuChateau(texte(String(l.chateau), 80), camp) : null;
  if (lc) l = { ...l, x: lc.point[0], y: lc.point[1] };
  // une tour nommée du mur de la ville (donnees/tours-rempart.json), par son id : le point est le sien, le texte la nomme
  const lt = !lc && l && typeof l.tour === 'string' ? toursDuRempart().find((t) => t.id === l.tour) || null : null;
  if (lt) l = { ...l, x: lt.x, y: lt.y };
  if (!l || !Number.isFinite(l.x) || !Number.isFinite(l.y)) return null;
  const frais = c.rattacher(l.x, l.y); // le serveur refait la traduction : le nom ne dépend pas du navigateur
  if (l.voie) frais.voie = texte(l.voie, 80);
  if (lc) { frais.chateau = lc.id; frais.texte = `${frais.secteur ? frais.secteur.nom : 'Le Donjon Rouge'} — ${lc.nom}`; }
  if (lt) { frais.tour = lt.id; frais.texte = `${lt.nom[0].toUpperCase()}${lt.nom.slice(1)}, sur le rempart`; }      // le mur borde deux quartiers : on ne nomme que la tour
  return frais;
}
// La formation d'un ordre de bataille (page/formation.js) : son nom, et le point vers lequel la bataille fait face.
function nettoyerFormation(f) {
  if (!f || !['ligne', 'colonne', 'assaut', 'defense'].includes(f.id)) return null;
  const v = f.vers && Number.isFinite(f.vers.x) && Number.isFinite(f.vers.y) ? { x: Math.round(f.vers.x), y: Math.round(f.vers.y), nom: texte(f.vers.nom, 80) } : null;
  return { id: f.id, vers: v };
}
function nettoyerAxe(c, a) {
  if (!a || !Array.isArray(a.points) || a.points.length < 2) return null;
  const km = c.cfg.unites.distance === 'km';
  const liste = (l, n, max) => (Array.isArray(l) ? l.slice(0, n).map((r) => texte(r, max)) : []);
  return {
    mode: texte(a.mode, 40),
    ...(km ? { distance_km: nombre(a.distance), duree_j: nombre(a.duree) } : { distance_m: nombre(a.distance), duree_h: nombre(a.duree) }),
    distance_texte: texte(a.distance_texte, 40), duree_texte: texte(a.duree_texte, 40),
    vitesse_texte: texte(a.vitesse_texte, 160),
    depart: nettoyerLieu(c, a.depart), arrivee: nettoyerLieu(c, a.arrivee),
    rues: liste(a.rues, 30, 80), portes: liste(a.portes, 7, 80), avertissements: liste(a.avertissements, 8, 240),
    points: a.points.slice(0, 4000).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map((p) => (km ? [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] : [Math.round(p[0]), Math.round(p[1])])),
  };
}

// Comment l'ordre atteint l'unité (calculé par la page, à titre d'estimation ; le MJ tranche).
function nettoyerTransmission(t) {
  if (!t || typeof t !== 'object' || !t.mode) return null;
  const pt = (q) => (q && Number.isFinite(q.x) && Number.isFinite(q.y) ? { x: Math.round(q.x), y: Math.round(q.y) } : null);
  return {
    mode: texte(t.mode, 20),                         // voix | messager | dragon | signal
    porteur: texte(t.porteur, 80), depart: pt(t.depart),
    distance_m: nombre(t.distance), duree_h: nombre(t.duree),
    distance_texte: texte(t.distance_texte, 40), duree_texte: texte(t.duree_texte, 40),
    dans_le_tour: t.dans_le_tour == null ? null : !!t.dans_le_tour,
    texte: texte(t.texte, 240),
    points: Array.isArray(t.points) ? t.points.slice(0, 2000).filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map((q) => [Math.round(q[0]), Math.round(q[1])]) : [],
  };
}

// Vérifie et met en forme une feuille. Sert aux humains (POST) comme à l'IA (feuille.json de son bac).
function composerFeuille(siege, ech, corps) {
  const partie = lirePartie();
  if (!partie.sieges[siege]) return [400, { erreur: 'Siège inconnu.' }];
  const c = contexte(ech), P = partie.echelles[ech], tour = P.tour;
  if (finDePartie(partie, ech)) return [409, { erreur: "La partie est terminée : l'arbitre a rendu son compte final." }];
  if (corps.tour != null && corps.tour !== tour) return [409, { erreur: `Cette feuille est pour le tour ${corps.tour}, or la partie en est au tour ${tour}. Rechargez la page.` }];
  if (existe(relFeuille(ech, tour, siege))) return [409, { erreur: 'La feuille de ce tour est déjà rendue : elle est verrouillée.' }];
  const liste = Array.isArray(corps.ordres) ? corps.ordres : [];
  const limite = limiteOrdres(c.cfg, P.phase, siege);
  if (liste.length > limite) return [400, { erreur: `En phase « ${P.phase} », une feuille porte au plus ${limite} ordres.` }];
  const camp = partie.sieges[siege].camp;
  const vue = lireVue(ech, camp) || { forces: [] };
  const miennes = new Map(vue.forces.filter((f) => commande(c.cfg, siege, f)).map((f) => [f.id, f]));
  const batailles = ech === 'ville' ? bataillesPour(c, camp, vue.forces, siege) : [], servies = new Set();
  const ordres = [];
  for (const [i, o] of liste.entries()) {
    // un ordre à une bataille s'adresse à son chef : il vaut pour toutes ses troupes en ligne
    let bat = null, reorg = null;
    const idBat = o?.bataille?.id ?? o?.bataille;
    if (idBat) {
      bat = batailles.find((b) => b.id === idBat);
      if (!bat) return [400, { erreur: `Ordre ${i + 1} : la bataille « ${texte(String(idBat), 60)} » n'existe pas dans ce camp.` }];
      if (!bat.a_moi) return [400, { erreur: `Ordre ${i + 1} : la bataille « ${bat.nom} » n'est pas commandée par ce siège.` }];
    }
    // réorganiser coûte un ordre : rattacher une troupe à une bataille, ou l'en détacher
    if (o?.reorganisation) {
      const action = o.reorganisation.action === 'detacher' ? 'detacher' : 'rattacher';
      const tr = miennes.get(o.reorganisation.troupe?.id ?? o.reorganisation.troupe);
      if (!tr) return [400, { erreur: `Ordre ${i + 1} : la troupe à ${action} n'appartient pas à ce siège.` }];
      if (HORS_BATAILLE.has(tr.type)) return [400, { erreur: `Ordre ${i + 1} : ${tr.nom} n'entre dans aucune bataille.` }];
      const dedans = batailles.find((b) => b.membres.some((m) => m.id === tr.id));
      if (action === 'detacher') { bat = dedans; if (!bat) return [400, { erreur: `Ordre ${i + 1} : ${tr.nom} n'est dans aucune bataille.` }]; }
      else if (!bat) return [400, { erreur: `Ordre ${i + 1} : il manque la bataille à laquelle rattacher ${tr.nom}.` }];
      else if (dedans?.id === bat.id) return [400, { erreur: `Ordre ${i + 1} : ${tr.nom} est déjà dans « ${bat.nom} ».` }];
      if (bat.chef.pion === tr.id && action === 'detacher') return [400, { erreur: `Ordre ${i + 1} : ${tr.nom} porte le chef de « ${bat.nom} ».` }];
      reorg = { action, troupe: { id: tr.id, nom: tr.nom }, de: dedans && dedans.id !== bat.id ? { id: dedans.id, nom: dedans.nom } : null };
      const lib = action === 'detacher' ? `Détacher ${tr.nom} de « ${bat.nom} »` : `Rattacher ${tr.nom} à « ${bat.nom} »`;
      o.verbe = { id: 'reorganiser', libelle: lib }; o.but = o.but || lib;
    } else if (bat) {
      if (servies.has(bat.id)) return [400, { erreur: `Ordre ${i + 1} : la bataille « ${bat.nom} » a déjà son ordre sur cette feuille (un ordre par bataille et par tour).` }];
      servies.add(bat.id);
    }
    const f = miennes.get(bat ? bat.chef.pion : (o?.unite?.id ?? o?.unite));
    if (!f) return [400, { erreur: `Ordre ${i + 1} : l'unité n'appartient pas à ce siège.` }];
    const v = typeof o.verbe === 'string' ? { libelle: o.verbe, libre: true } : o.verbe || {};
    const libelle = texte(v.libelle, 120);
    if (!libelle) return [400, { erreur: `Ordre ${i + 1} : il manque le verbe.` }];
    const but = texte(o.but, LONG);
    if (!but) return [400, { erreur: `Ordre ${i + 1} : il manque le but.` }];
    // le second maillon de l'ordre (« puis… ») et ce qui l'arrête : dits à part, pour ne plus les noyer dans la condition
    const sv = o.suite && typeof o.suite === 'object' ? o.suite : null;
    const suite = sv && texte(typeof sv.verbe === 'string' ? sv.verbe : sv.verbe?.libelle, 160)
      ? { verbe: texte(typeof sv.verbe === 'string' ? sv.verbe : sv.verbe.libelle, 160), lieu: nettoyerLieu(c, sv.lieu, camp), si: texte(sv.si ?? sv.condition, 400) } : null;
    const cible = o.cible;
    let cibleCanonique = cible && cible.id ? { genre: texte(cible.genre, 30), id: texte(cible.id, 80), nom: texte(cible.nom, 160) } : null;
    const idObservation = cible && typeof cible === 'object'
      ? (cible.observation ?? (cible.genre === 'observation' ? cible.id : null))
      : null;
    if (idObservation != null) {
      const observation = (vue.observations || []).find((x) => x.id === String(idObservation));
      if (!observation) return [400, { erreur: `Ordre ${i + 1} : l'observation « ${texte(String(idObservation), 80)} » n'est pas présente dans la vue actuelle de ce siège.` }];
      cibleCanonique = { genre: 'observation', id: observation.id, nom: texte(observation.titre || observation.nom || observation.id, 160) };
    }
    ordres.push({
      rang: i + 1,
      unite: { id: f.id, nom: f.nom, type: f.type, categorie: categorieDe(c, f.type), commandant: f.chef || f.cavalier || f.commandant || '', position: lieuDe(c, f) },
      verbe: { id: v.libre || !v.id ? 'autre' : texte(v.id, 60), libelle, libre: !!v.libre || !v.id, lourd: !!v.lourd },
      lieu: nettoyerLieu(c, o.lieu, camp),
      cible: cibleCanonique,
      axe: nettoyerAxe(c, o.axe),
      formation: nettoyerFormation(o.formation),
      quand: texte(o.quand, 160),
      ...(() => { const sl = nettoyerLieu(c, o.lieu, camp)?.secteur?.id, d = declencheurs.normaliser(o.declencheur); if (!d) return {}; const tous = d.tous.map((l) => ({ ...l, ...(l.porte === '@lieu' ? { porte: sl } : {}), ...(l.secteur === '@lieu' ? { secteur: sl } : {}) })).filter((l) => (!('porte' in l) || l.porte) && (!('secteur' in l) || l.secteur)); return tous.length ? { declencheur: { tous } } : {}; })(),      // ce que l'ordre attend, vérifiable par le moteur (outils/declencheurs.mjs)
      but,
      condition: texte(o.condition, LONG),
      suite, arret: texte(o.arret, LONG), roles: texte(o.roles, LONG),
      // un message au commandant (et non un ordre aux troupes) : ses quatre parties, telles que le souverain les a scellées
      ...messagesCmd.champMessage(o, !!bat && !reorg),
      bataille: bat ? { id: bat.id, nom: bat.nom, chef: bat.chef.nom, membres: bat.membres.filter((m) => !m.detachee).map((m) => ({ id: m.id, nom: m.nom })), detachees: bat.membres.filter((m) => m.detachee).map((m) => ({ id: m.id, nom: m.nom })) } : null,
      reorganisation: reorg,
      transmission: nettoyerTransmission(o.transmission),
      porte_ordre: Number.isInteger(o.porte_ordre) && o.porte_ordre >= 1 && o.porte_ordre <= liste.length ? o.porte_ordre : null,
    });
  }
  return [200, {
    format: FORMAT, partie: partie.id, echelle: ech, tour, phase: P.phase, moment: P.moment,
    joueur: siege, joueur_nom: partie.sieges[siege].nom, camp,
    rendu_par: estHumain(partie, siege) ? 'humain' : 'ia',
    rendu_le: new Date().toISOString(),
    avertissements: Array.isArray(corps.avertissements) ? corps.avertissements.slice(0, 10).map((a) => texte(a, 300)) : [],
    signaux: Array.isArray(corps.signaux) ? corps.signaux.slice(0, 12).map((a) => texte(a, 160)).filter(Boolean) : [],
    // LE SIGNAL DONNÉ CE TOUR, écrit sur la feuille : il n'était noté que dans etat/signaux.json, et la feuille n'en gardait rien.
    // L'IA le donne par `"signal": true` ; l'humain par son bouton, déjà noté quand il rend sa feuille.
    ...(ech === 'ville' ? (() => { const s = estHumain(partie, siege) ? (signalPour(ech, camp)?.donne ? signalPour(ech, camp).nom || true : null) : (nomsDeSignal(corps).length ? (nomsDeSignal(corps).filter(Boolean).join(' ; ') || true) : null); return s ? { signal: s } : {}; })() : {}),
    ...(ech === 'ville' ? { plis: plisDeLaFeuille(partie, siege, tour, corps) } : {}),
    ordres,
  }];
}

// LE PLI AU CAMP D'EN FACE (outils/cavaliers.mjs, plisDuTour ; page/pli.js). Un souverain écrit au chef adverse : le texte
// est gardé en brouillon (etat/plis/tour-NN-<siège>.json) tant que sa feuille n'est pas rendue, puis il entre dans la
// feuille (« plis ») et part avec un de ses cavaliers quand le tour se résout. Un par tour et par souverain.
const relPli = (tour, siege) => path.join('etat', 'plis', `tour-${deux(tour)}-${siege}.json`);
const peutEcrireUnPli = (partie, siege) => { const camp = partie.sieges[siege]?.camp; return !!camp && souverainsDe(partie, lireOuNul('echelles', 'ville.json') || {}, camp).includes(siege); };
function plisDeLaFeuille(partie, siege, tour, corps) {
  if (!peutEcrireUnPli(partie, siege)) return [];
  const brut = Array.isArray(corps.plis) ? corps.plis[0]?.texte ?? corps.plis[0] : lireOuNul(relPli(tour, siege))?.texte;
  const t = texte(typeof brut === 'string' ? brut : '', 1200);
  return t ? [{ texte: t }] : [];
}
function etatDuPli(siege) {
  const partie = lirePartie(), s = partie.sieges[siege];
  if (!s) return [400, { erreur: 'Siège inconnu.' }];
  const tour = partie.echelles.ville?.tour, camp = s.camp, cfg = lireOuNul('echelles', 'ville.json') || {};
  const autre = Object.values(partie.sieges).map((x) => x.camp).find((c) => c && c !== camp);
  const vers = autre ? souverainsDe(partie, cfg, autre).map((sg) => partie.sieges[sg]?.nom || sg).join(' ou ') : '';
  const vue = lireVue('ville', camp) || {}, rendue = existe(relFeuille('ville', tour, siege));
  const possible = peutEcrireUnPli(partie, siege) && !finDePartie(partie, 'ville');
  const cav = vue.cavaliers?.par_siege?.[siege] || vue.cavaliers || null;
  return [200, {
    tour, siege, camp, possible, vers,
    raison: possible ? null : finDePartie(partie, 'ville') ? 'La partie est terminée.' : "Seul le souverain d'un camp écrit au camp d'en face.",
    fige: rendue ? 'Votre feuille est rendue : le pli de ce tour ne se change plus.' : null,
    brouillon: (rendue ? lireOuNul(relFeuille('ville', tour, siege))?.plis?.[0]?.texte : lireOuNul(relPli(tour, siege))?.texte) || '',
    cavaliers_libres: cav ? cav.libres ?? null : null,
    recus: vue.plis?.recus || [], envoyes: (vue.plis?.envoyes || []).filter((p) => !p.siege || p.siege === siege || !peutEcrireUnPli(partie, p.siege)),
  }];
}
// LE CHEF DES ARMÉES ET LES PLIS. Il lit les plis reçus et envoyés, et peut en PROPOSER un : `"pli_propose": "…"` dans sa
// réponse. Le texte se place dans le brouillon du souverain (la zone de texte de page/pli.js), qui le corrige ou l'efface ;
// rien ne part sans sa feuille. En mode aide de camp (aucun avis), il n'en écrit un que si son souverain le lui demande.
function consignePlisAuChef(siege, mode, genre) {
  try {
    const [code, e] = etatDuPli(siege);
    if (code !== 200 || (!e.possible && !e.recus.length && !e.envoyes.length)) return '';
    const NL = String.fromCharCode(10), court = (t) => texte(String(t || '').replace(/\s+/g, ' '), 500);
    const lignes = ['', `PLIS ÉCHANGÉS AVEC LE CAMP D'EN FACE. Ton souverain peut écrire à ${e.vers || "au chef d'en face"} : un pli par tour, porté par un de ses cavaliers sous drapeau blanc (un cavalier de moins tant qu'il n'est pas rentré ; l'ennemi peut retenir le messager). Un pli ne change rien par lui-même, mais l'arbitre juge sur pièces un accord conclu puis tenu ou trahi.`];
    lignes.push(e.recus.length ? 'Reçus :' : 'Reçus : aucun.');
    for (const p of e.recus.slice(-4)) lignes.push(`- de ${p.de}, reçu au tour ${p.recu_au_tour} (son messager : ${p.messager}) : « ${court(p.texte)} »`);
    lignes.push(e.envoyes.length ? 'Envoyés :' : 'Envoyés : aucun.');
    for (const p of e.envoyes.slice(-4)) lignes.push(`- parti au tour ${p.parti_au_tour}, ${p.etat} : « ${court(p.texte)} »`);
    if (e.brouillon) lignes.push(`Pli écrit pour ce tour${e.fige ? ' (la feuille est rendue : il part)' : ' (pas encore parti)'} : « ${court(e.brouillon)} »`);
    if (e.possible && !e.fige && genre !== 'fin') lignes.push(mode === MODE_ADC
      ? 'Si ton souverain te demande d\'écrire au camp d\'en face, mets le texte dans `"pli_propose": "…"` (1 200 caractères au plus) : il se place dans sa zone de texte, il le corrige ou l\'efface, et il part avec sa feuille. N\'en écris pas de toi-même.'
      : 'Tu peux PROPOSER un pli : `"pli_propose": "…"` dans ta réponse (1 200 caractères au plus, écrit à la première personne de ton souverain). Il se place dans sa zone de texte ; il le corrige ou l\'efface, et rien ne part sans sa feuille. Dis-le en une phrase dans `texte`, avec ce que tu en attends et ce qu\'il coûte (un cavalier). N\'en propose que si la parole sert le plan : gagner du temps, répondre à une offre, sommer, obtenir un sauf-conduit. Si un pli reçu attend une réponse, dis-le.');
    return lignes.join(NL) + NL;
  } catch (e) { console.error(`  chef des armées : plis non dits (${siege}) : ${e.message}`); return ''; }
}
function pliProposeParLeChef(sortie, siege, mode, genre) {
  try {
    const i = sortie.indexOf('{'), j = sortie.lastIndexOf('}');
    if (i < 0 || j <= i) return null;
    const t = texte(JSON.parse(sortie.slice(i, j + 1))?.pli_propose, 1200);
    if (!t || genre === 'fin' || (mode === MODE_ADC && genre !== 'reponse')) return null;
    const [code, e] = etatDuPli(siege);
    if (code !== 200 || !e.possible || e.fige) return null;
    if (e.brouillon && genre !== 'reponse') return null;      // il n'écrase pas ce que le souverain a écrit, sauf à sa demande
    const [code2] = ecrireLePli(siege, { texte: t });
    if (code2 !== 200) return null;
    console.log(`  chef des armées : pli proposé à ${siege} (dans sa zone de texte, pas encore parti)`);
    return t;
  } catch { return null; }
}
function ecrireLePli(siege, corps) {
  const [code, e] = etatDuPli(siege);
  if (code !== 200) return [code, e];
  if (!e.possible) return [403, { erreur: e.raison }];
  if (e.fige) return [409, { erreur: e.fige }];
  const t = texte(corps?.texte, 1200);
  if (t) ecrireJson(relPli(e.tour, siege), { _: "Brouillon du pli de ce souverain au chef du camp d'en face, pour ce tour (serveur.mjs). Il part avec la feuille.", tour: e.tour, siege, texte: t, ecrit_le: new Date().toISOString() });
  else fs.rmSync(abs(relPli(e.tour, siege)), { force: true });
  return etatDuPli(siege);
}

// LE CONTRÔLE À LA REMISE (IA). Avant de prendre la feuille d'une IA, la table la compose à blanc et relève ce qui fera
// qu'un ordre ne s'exécute pas : une feuille que la table refuserait (tout le tour perdu), une route qui bute sur une porte
// fermée (outils/routes-feuille.mjs), un ordre sans effet (outils/remise-feuille.mjs). S'il y en a, la feuille est renvoyée
// UNE fois à son auteur, dans le même tour. Rien n'est écrit. S'éteint par « remise »: { "relecture": false } dans l'échelle.
function avantRemise(siege, ech, corps, forces = null) {
  try {
    if (ech !== 'ville' || contexte(ech).cfg.remise?.relecture === false) return [];
    const partie = lirePartie(), tour = partie.echelles[ech].tour, camp = partie.sieges[siege]?.camp;
    const [code, f] = composerFeuille(siege, ech, { ...corps, tour });
    if (code === 400) return [`La table REFUSERA cette feuille telle quelle, et tous ses ordres seront perdus : ${f.erreur}`];
    if (code !== 200) return [];
    const c = contexte(ech).cfg, verite = lireOuNul(path.join('etat', sous(ech), 'verite.json')), carte = lireOuNul(c.fichiers.secteurs), types = lireOuNul(c.fichiers.types);
    if (!verite || !carte || !types) return [];
    return [...avertirRoutes(RACINE, f, { verite, carte, types }), ...impossiblesRemise(f, { forces: forces || lireVue(ech, camp)?.forces || [], verite, types, tour, batailles: lireOuNul('etat', sous(ech), 'batailles.json')?.[camp] || null })];
  } catch (e) { console.error(`  contrôle à la remise de ${siege} : ${String(e.message).slice(0, 160)}`); return []; }
}
const texteRemise = (phrases) => `\n\n---\nLA TABLE A LU TA FEUILLE AVANT DE LA PRENDRE. feuille.json est dans ton dossier, telle que tu viens de l'écrire. ${phrases.length} point(s) feront qu'un ordre ne s'exécutera pas comme tu le crois :\n${phrases.map((p) => '- ' + p).join('\n')}\nRécris feuille.json EN ENTIER : les mêmes ordres, sauf ceux-là, que tu corriges, remplaces, ou gardes en connaissance de cause. Ne refais pas ton plan et ne touche pas au reste. C'est la seule relecture : la feuille part ensuite telle quelle.\n`;
async function relireAvantRemise({ siege, ech }, bac, jouer) {
  try {
    const fichier = path.join(bac, 'feuille.json'), avant = fs.readFileSync(fichier, 'utf8');
    const phrases = avantRemise(siege, ech, souverainIA.feuille(siege, ech, JSON.parse(avant)));
    if (!phrases.length) return;
    console.log(`  IA : la feuille de ${siege} porte ${phrases.length} ordre(s) sans effet ou refusé(s) — renvoyée une fois`);
    try { await jouer(texteRemise(phrases)); JSON.parse(fs.readFileSync(fichier, 'utf8')); }
    catch (e) { fs.writeFileSync(fichier, avant); console.log(`  IA : relecture de la feuille de ${siege} manquée (${String(e.message).slice(0, 120)}) — la première feuille est gardée`); }
  } catch { /* pas de feuille lisible : recueillirIA le dira */ }
}
function enregistrerFeuille(siege, ech, corps) {
  const [code, feuille] = composerFeuille(siege, ech, corps);
  if (code !== 200) return [code, feuille];
  // LES ROUTES : la route que l'horloge ferait prendre à chaque troupe ; une porte fermée ou une impasse est dite au
  // joueur dans les avertissements de sa feuille (outils/routes-feuille.mjs). Rien n'est refusé.
  if (ech === 'ville') {
    try {
      const c = contexte(ech).cfg, verite = lireOuNul(path.join('etat', sous(ech), 'verite.json'));
      const carte = lireOuNul(c.fichiers.secteurs), types = lireOuNul(c.fichiers.types);
      if (verite && carte && types) {
        const routes = avertirRoutes(RACINE, feuille, { verite, carte, types });
        if (routes.length) { feuille.avertissements = [...(feuille.avertissements || []), ...routes].slice(0, 14); console.log(`  feuille de ${siege} : ${routes.length} avertissement(s) de route`); }
        const sansEffet = impossiblesRemise(feuille, { forces: lireVue(ech, lirePartie().sieges[siege]?.camp)?.forces || [], verite, types, tour: feuille.tour, batailles: lireOuNul('etat', sous(ech), 'batailles.json')?.[lirePartie().sieges[siege]?.camp] || null });
        if (sansEffet.length) { feuille.avertissements = [...(feuille.avertissements || []), ...sansEffet].slice(0, 14); console.log(`  feuille de ${siege} : ${sansEffet.length} ordre(s) sans effet, dit(s) dans ses avertissements`); }
      }
    } catch (e) { console.error(`  routes de la feuille de ${siege} : ${String(e.message).slice(0, 160)}`); }
  }
  const rel = relFeuille(ech, feuille.tour, siege);
  fs.mkdirSync(path.dirname(abs(rel)), { recursive: true });
  try {
    fs.writeFileSync(abs(rel), jsonLisible(feuille), { flag: 'wx' });
  } catch (e) {
    if (e.code === 'EEXIST') return [409, { erreur: 'La feuille de ce tour est déjà rendue : elle est verrouillée.' }];
    throw e;
  }
  console.log(`  feuille rendue : ${rel} (${feuille.ordres.length} ordres)`);
  setImmediate(() => suivreLeTour(ech));
  return [200, { ok: true, fichier: rel.replaceAll('\\', '/'), feuille }];
}

// --------------------------------------------- la fin du tour : IA, puis MJ
// etat/tour.json dit où en est le tour. etape : ordres (on attend des feuilles) | ia | mj | attente-mj
// (toutes les feuilles sont là, mais lanceur.json n'est pas actif : à résoudre à la main).
const lectureTot = { enCours: null, faits: new Set() };
let enCours = null;            // { quoi, siege, depuis } : un seul lancement à la fois (arbitre, question à l'arbitre, abandon)
// Le chef des armées et les paroles ne font pas la queue : ils répondent À CÔTÉ, pendant que l'arbitre résout ou répond.
// Une voie par chef (camp) et par personnage qui répond : deux demandes au même attendent l'une derrière l'autre.
const aCotes = new Map();      // voie -> { quoi, camp, siege, depuis, … }
const voieDe = (t) => (t.quoi === 'conseil' ? `conseil|${t.camp}` : `parole|${t.repondant || ''}`);
const file = [];               // travaux en attente
const erreurs = [];

const finDePartie = (partie, ech) => { const f = partie.echelles?.[ech]?.fin; return f && typeof f === 'object' ? f : f ? { raison: String(f) } : null; };
// Pour le compteur de la table (« arbitre : encore environ N min ») : `ecoule_s`, secondes depuis le tout premier départ de la
// résolution du tour (relances et passages compris), et `estime_s`, médiane des résolutions réussies des tours d'avant
// (absent sans historique). Une durée ne dit rien des zones : tous les sièges la reçoivent.
function avecDurees(t) {
  if (!t || t.quoi !== 'mj') return t;
  try {
    const reg = lireOuNul(REL_LANCEMENTS) || {}, moi = cleLancement(t);
    const debut = Date.parse(reg[moi]?.premier_debut || t.depuis);
    const durees = Object.entries(reg).filter(([c, l]) => c !== moi && c.startsWith(t.ech + '|') && c.endsWith('|mj') && l.ok && l.fin)
      .map(([, l]) => (Date.parse(l.fin) - Date.parse(l.premier_debut || l.debut)) / 1000).filter((d) => d > 0).sort((a, b) => a - b);
    const n = durees.length, mediane = n ? (n % 2 ? durees[(n - 1) / 2] : (durees[n / 2 - 1] + durees[n / 2]) / 2) : null;
    return { ...t, ecoule_s: Math.max(0, Math.round((Date.now() - debut) / 1000)), ...(mediane ? { estime_s: Math.round(mediane) } : {}) };
  } catch { return t; }
}
// Pour les cavaliers de la table (page/estafettes.js) : le temps que mettent d'habitude les commandants du camp à écrire
// leurs ordres, et l'arbitre à résoudre un tour (médianes des lancements réussis). Rien de l'autre camp.
function rythmeDuCamp(partie, ech, camp) {
  try {
    const reg = lireOuNul(REL_LANCEMENTS) || {}, miens = Object.keys(partie.sieges).filter((s) => partie.sieges[s].camp === camp && !estHumain(partie, s));
    const mediane = (v) => { v = v.filter((d) => d > 0).sort((a, b) => a - b); const n = v.length; return n ? Math.round(n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
    const duree = (l) => (Date.parse(l.fin) - Date.parse(l.debut)) / 1000;
    const faits = Object.entries(reg).filter(([c, l]) => c.startsWith(ech + '|') && l.ok && l.fin);
    return { commandants_s: mediane(faits.filter(([c]) => miens.some((s) => c.endsWith('|ia|' + s))).slice(-8).map(([, l]) => duree(l))), arbitre_s: mediane(faits.filter(([c]) => c.endsWith('|mj')).slice(-8).map(([, l]) => (Date.parse(l.fin) - Date.parse(l.premier_debut || l.debut)) / 1000)) };
  } catch { return null; }
}
// OÙ EN EST L'ARBITRE, étape par étape (tour_etat.progression), pour la barre de la table. Rien de ce qu'il règle n'y
// figure : seulement le nom des étapes, la minute du tour et le nombre d'arrêts. progresMJ est tenu par resoudreMJ.
let progresMJ = null;      // { ech, tour, depuis (ms), etape: 'lecture' | 'horloge' | 'conclusion', minute, horizon, arrets, sans_horloge }
function progressionMJ(partie, ech) {
  try {
    const p = progresMJ;
    if (!p || p.ech !== ech) return null;
    const NN = deux(p.tour), rang = { lecture: 0, horloge: 1, conclusion: 2 }[p.etape] ?? 0;
    const frais = (...rel) => { try { return fs.statSync(abs(...rel)).mtimeMs >= p.depuis; } catch { return false; } };
    const camps = [...new Set(Object.values(partie.sieges).map((s) => s.camp).filter(Boolean))];
    const tourAvance = partie.echelles[ech].tour > p.tour;
    let finDeTour = tourAvance;
    if (!finDeTour && rang === 2) try {
      const txt = fs.readFileSync(abs('mj', 'calculs.jsonl'), 'utf8'), fin = txt.slice(-200000).split(String.fromCharCode(10)).filter(Boolean);
      finDeTour = fin.some((l) => { try { const o = JSON.parse(l); return o.tour === p.tour && String(o.commande || '').startsWith('fin-de-tour') && Date.parse(o.quand) >= p.depuis; } catch { return false; } });
    } catch { /* pas de journal */ }
    const vues = tourAvance || (rang === 2 && camps.length > 0 && camps.every((c) => frais('etat', `vue-${c}.json`)));
    const crs = camps.filter((c) => frais('comptes-rendus', `tour-${NN}-${c}.md`)).length;
    // compté en ITEMS : la lecture, chaque question laissée à l'arbitre (arrêts du temps, puis questions qui n'arrêtent
    // pas le temps), la fin du tour, les vues, un compte rendu par camp. Le nombre de questions est d'abord celui que la
    // chronologie a prévu (p.prevues), puis le vrai dès que l'horloge a fini (p.sans_arret).
    const reglees = finDeTour ? null : Math.max(0, (p.arrets || 0) - (rang === 1 && p.en_arret ? 1 : 0));
    const connues = (p.arrets || 0) + (p.sans_arret ?? 0);
    const questions = Math.max(p.sans_arret != null ? connues : Math.max(p.prevues || 0, connues), finDeTour ? 0 : 1);
    const qFaites = finDeTour ? questions : Math.min(questions, reglees);
    const items = [
      { nom: 'Lecture des ordres', total: 1, fait: rang > 0 ? 1 : 0 },
      { nom: "Questions laissées à l'arbitre", total: questions, fait: qFaites, compte: true,
        detail: rang === 1 && p.horizon ? `minute ${Math.round(p.minute || 0)} sur ${p.horizon}` : '' },
      { nom: 'Fin du tour', total: 1, fait: finDeTour ? 1 : 0 },
      { nom: 'Ce que chaque camp voit', total: 1, fait: vues ? 1 : 0 },
      { nom: 'Comptes rendus', total: Math.max(1, camps.length), fait: tourAvance ? Math.max(1, camps.length) : crs, compte: true },
    ];
    const total = items.reduce((n, e) => n + e.total, 0), faits = items.reduce((n, e) => n + Math.min(e.total, e.fait), 0);
    let vu = false;
    return { tour: p.tour, faits, total, f: Math.round((faits / total) * 1000) / 1000,
      etapes: items.map((e) => {
        const etat = e.fait >= e.total ? 'fait' : !vu ? 'en_cours' : 'a_faire'; if (etat === 'en_cours') vu = true;
        const detail = [e.compte && e.total > 1 ? `${Math.min(e.total, e.fait)} sur ${e.total}` : '', e.detail || ''].filter(Boolean).join(', ');
        return { nom: e.nom, etat, ...(detail ? { detail } : {}) };
      }) };
  } catch { return null; }
}
function etatDuTour(partie, ech) {
  const r = rendues(partie, ech), sieges = Object.keys(partie.sieges);
  const humains = sieges.filter((s) => estHumain(partie, s)), ias = sieges.filter((s) => !estHumain(partie, s));
  const tour = partie.echelles[ech].tour;
  const lanceur = lireOuNul('lanceur.json') || {};
  let etape = 'ordres';
  if (humains.every((s) => r[s])) etape = ias.some((s) => !r[s]) ? 'ia' : 'mj';
  if (etape !== 'ordres' && !lanceur.actif) etape = etape === 'ia' ? 'attente-ia' : 'attente-mj';
  // L'arbitre a déclaré la fin (partie.json, echelles.<ech>.fin) : plus aucun tour ne s'ouvre, plus rien n'est lancé.
  const fin = finDePartie(partie, ech);
  if (fin) etape = 'finie';
  return {
    tour, etape, rendues: r, fin,
    attend: fin ? [] : etape === 'ordres' ? humains.filter((s) => !r[s]) : ias.filter((s) => !r[s]),
    en_cours: avecDurees(enCours) || (iasEnCours.size ? { quoi: 'ia', siege: [...iasEnCours.keys()][0] } : null), ia_en_cours: [...iasEnCours.keys()],
    ...(voixAuTravail.size ? { tribune_en_cours: { voix: voixQuiTravaillent() } } : {}),      // la tribune réfléchit : les voix au travail, ensemble
    en_file: file.length, erreurs: erreurs.filter((e) => e.ech === ech && e.tour === tour).slice(-3), lanceur_actif: !!lanceur.actif, ...(lanceur.actif && Number.isFinite(lanceur.pause_apres_tour) ? { pause_apres_tour: lanceur.pause_apres_tour } : {}), ...(lectureTot.enCours ? { lecture_en_cours: true } : {}),
    // un tour résolu par zones : lesquelles sont publiées, lesquelles tournent encore (pourLeSiege en donne à chaque camp sa version)
    ...(zonesDuTour?.ech === ech && zonesDuTour.tour === partie.echelles[ech].tour ? { zones: zonesDuTour.zones } : {}),
    auto: autoActif(partie) ? { jusqu: partie.auto.jusqu, continu: partie.auto.jusqu >= 9999 } : null,
    ...(enCours?.quoi === 'mj' && progressionMJ(partie, ech) ? { progression: progressionMJ(partie, ech) } : {}),
    ...(enCours?.quoi === 'fin' || file.some((t) => t.quoi === 'fin') ? { abandon_en_cours: true, ...(enCours?.table || file.some((t) => t.quoi === 'fin' && t.table) ? { arret_table: true } : {}) } : {}),
    ...(fin ? { palmares: palmaresAJour() ? '/palmares/index.html' : null, palmares_en_cours: palmaresEnCours, prochaine: { possible: !refusProchaine(partie, ech), attend: refusProchaine(partie, ech) } } : {}),
  };
}

// Registre des lancements (etat/lancements.json) : une IA n'est lancée qu'une fois par tour et par siège,
// le MJ qu'une fois par tour, même si le serveur redémarre. Pour forcer un nouvel essai après un échec :
// supprimer l'entrée (ou le fichier).
const REL_LANCEMENTS = path.join('etat', 'lancements.json');
const cleLancement = (t) => [t.ech, deux(t.tour), t.quoi, t.siege || ''].filter(Boolean).join('|');
// Chaque démarrage du serveur a son identifiant : une entrée sans `fin` qui en porte un autre est un ORPHELIN,
// un agent lancé avant une relance. Son numéro de processus (`pid`) dit s'il travaille encore.
const BOOT = crypto.randomUUID().slice(0, 8);
// La boîte noire : chaque fin du serveur qu'il peut voir lui-même est notée dans journal-serveur/sorties.log. Une fin
// qui n'y laisse rien est un arrêt forcé venu du dehors (taskkill, relance).
{
  const noterFin = (quoi) => { try { fs.appendFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'journal-serveur', 'sorties.log'), `${new Date().toISOString()} ${BOOT} pid ${process.pid} : ${quoi}\n`); } catch { /* rien */ } };
  noterFin('démarrage');
  process.on('exit', (code) => noterFin(`sortie, code ${code}`));
  process.on('uncaughtException', (e) => { noterFin(`exception non rattrapée : ${e?.stack || e}`); console.error(e); process.exit(1); });
  process.on('unhandledRejection', (e) => { noterFin(`promesse rejetée sans suite : ${e?.stack || e}`); console.error(e); });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(s, () => { noterFin(`signal ${s}`); process.exit(0); });
}
const unVivant = (pid) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// Sous Windows l'agent est lancé à travers une invite de commandes, qui meurt avec le serveur alors que l'agent,
// lui, continue : on retient donc aussi les processus qu'elle a engendrés (`pids`), relevés peu après le départ.
const tousLesPids = (e) => [e.pid, ...(e.pids || [])].filter(Boolean);
const vivant = (e) => tousLesPids(e).some(unVivant);
// Un arbitre lancé dans les trois secondes qui précèdent une relance n'a pas encore ses `pids` au registre : on le
// retrouve à sa session (son identifiant est sur sa ligne de commande), sinon deux arbitres résoudraient le même tour.
function pidsDeSession(id) {
  if (process.platform !== 'win32' || !/^[0-9a-f-]{36}$/.test(String(id || ''))) return [];
  try {
    const r = spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match '${id}' } | ForEach-Object { $_.ProcessId }`], { windowsHide: true, encoding: 'utf8', timeout: 20000 });
    return String(r.stdout || '').split(/\s+/).map(Number).filter(Boolean);
  } catch { return []; }
}
function completerOrphelin(t, e) {
  if (t.quoi !== 'mj' || !e || e.fin || e.serveur === BOOT) return e;
  const pids = pidsDeSession(lireOuNul('mj', 'session.json')?.id).filter((p) => !tousLesPids(e).includes(p));
  if (!pids.length) return e;
  const complet = { ...e, pids: [...(e.pids || []), ...pids] };
  noterLancement(t, { pids: complet.pids });
  console.log(`  reprise : arbitre du tour ${t.tour} retrouvé à sa session (${pids.length} processus)`);
  return complet;
}
function descendance(pid) {
  return new Promise((ok) => {
    if (process.platform !== 'win32') return ok([]);
    const p = spawn('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId)" }'], { windowsHide: true });
    let sortie = '';
    p.stdout.on('data', (d) => { sortie += d; });
    p.on('error', () => ok([]));
    p.on('close', () => {
      const enfants = new Map();
      for (const l of sortie.split(/\r?\n/)) { const [a, b] = l.trim().split(' ').map(Number); if (a && b) enfants.set(b, [...(enfants.get(b) || []), a]); }
      const tous = [], aVoir = [pid];
      while (aVoir.length) for (const f of enfants.get(aVoir.pop()) || []) if (!tous.includes(f)) { tous.push(f); aVoir.push(f); }
      ok(tous);
    });
  });
}
function tuer(pid) {
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    else process.kill(pid);
  } catch { /* déjà mort */ }
}
function dejaLance(t, minutes) {
  const e = completerOrphelin(t, (lireOuNul(REL_LANCEMENTS) || {})[cleLancement(t)]);
  if (!e) return false;
  if (e.fin) return true;                                   // fait, ou échoué : on ne relance pas tout seul
  const dansLesTemps = Date.now() - Date.parse(e.debut) < (minutes + 2) * 60000;
  if (e.serveur === BOOT || !e.pid) return dansLesTemps;    // lancé par ce serveur, ou sans pid connu : on patiente
  // Un orphelin d'avant la relance. S'il travaille encore, on le laisse finir : sa feuille sera recueillie.
  if (vivant(e) && dansLesTemps) return true;
  tousLesPids(e).filter(unVivant).forEach(tuer);
  if (t.quoi === 'ia') {
    try {
      recueillirIA(t, e.debut);
      noterLancement(t, { fin: new Date().toISOString(), ok: true, repris: BOOT });
      console.log(`  reprise : feuille de ${t.siege} (tour ${t.tour}) recueillie après la relance`);
      return true;
    } catch (err) { console.log(`  reprise : ${err.message}`); }
  }
  console.log(`  reprise : ${t.quoi}${t.siege ? ' ' + t.siege : ''} du tour ${t.tour} interrompu par la relance, relancé`);
  oublierLancement(t);
  return false;
}
const premiersDeparts = new Map();      // le premier départ d'un lancement oublié pour être relancé (reprise après une relance du serveur)
function noterLancement(t, champs) {
  const r = lireOuNul(REL_LANCEMENTS) || {};
  const avant = r[cleLancement(t)] || {};
  // premier_debut : le tout premier départ, gardé à travers les relances (la durée de toute la résolution se compte de là)
  r[cleLancement(t)] = { ...avant, ...champs, ...(champs.debut ? { serveur: BOOT, pid: null, pids: [], premier_debut: avant.premier_debut || premiersDeparts.get(cleLancement(t)) || champs.debut } : {}) };
  ecrireJson(REL_LANCEMENTS, r);
}
function oublierLancement(t) {
  const r = lireOuNul(REL_LANCEMENTS) || {};
  { const e = r[cleLancement(t)]; if (e?.premier_debut || e?.debut) premiersDeparts.set(cleLancement(t), e.premier_debut || e.debut); }
  delete r[cleLancement(t)];
  ecrireJson(REL_LANCEMENTS, r);
}
// L'arbitre lancé avant une relance a peut-être fini seul (il avance le tour lui-même) : ce que le serveur fait
// d'habitude après lui (instantané, commentaire, ouverture du chef des armées) reste alors à faire.
// Rend true s'il travaille encore : on n'ouvre pas le tour suivant dans son dos.
function solderArbitreOrphelin(ech, tour) {
  const t = { quoi: 'mj', ech, tour: tour - 1 };
  const e = completerOrphelin(t, (lireOuNul(REL_LANCEMENTS) || {})[cleLancement(t)]);
  if (!e || e.fin || e.serveur === BOOT) return false;
  const lanceur = lireOuNul('lanceur.json') || {};
  if (vivant(e) && Date.now() - Date.parse(e.debut) < ((lanceur.mj?.minutes || 40) + 2) * 60000) return true;
  tousLesPids(e).filter(unVivant).forEach(tuer);
  noterLancement(t, { fin: new Date().toISOString(), ok: true, repris: BOOT });
  console.log(`  reprise : l'arbitre avait fini le tour ${t.tour} pendant la relance`);
  apresArbitre(t);
  return false;
}
// LA RETRAITE GÉNÉRALE (POST /api/abandon). Un souverain humain abandonne : l'arbitre ne résout pas le tour ouvert, il
// fait le compte final (livret, chapitre 15) et déclare la fin dans partie.json. Viennent ensuite, comme pour toute fin :
// les leçons de chaque IA et du chef des armées (memoire/, redonnées aux parties suivantes) et le palmarès illustré.
function demanderAbandon(siege, ech, corps) {
  const partie = lirePartie(), camp = partie.sieges[siege]?.camp, tour = partie.echelles[ech]?.tour;
  if (!camp || ech !== 'ville') return [400, { erreur: 'Demande refusée.' }];
  if (!estHumain(partie, siege)) return [403, { erreur: "Ce siège est tenu par l'IA." }];
  if (corps?.confirmer !== true) return [400, { erreur: 'Abandon non confirmé.' }];
  if (finDePartie(partie, ech)) return [409, { erreur: 'La partie est déjà terminée.' }];
  if (!(lireOuNul('lanceur.json') || {}).actif) return [409, { erreur: "Le lancement automatique est coupé : l'arbitre ne peut pas être appelé." }];
  if (enCours?.quoi === 'mj' || file.some((t) => t.quoi === 'mj')) return [409, { erreur: "L'arbitre résout le tour : attendez qu'il ait fini pour sonner la retraite." }];
  if (enCours?.quoi === 'fin' || file.some((t) => t.quoi === 'fin')) return [200, { ok: true, deja: true }];
  planifier({ quoi: 'fin', siege, camp, ech, tour });
  return [200, { ok: true }];
}
// LA FIN DÉCIDÉE PAR LA TABLE (POST /api/fin-partie, tribune seule). Celui qui regarde arrête la partie : personne
// n'abandonne, l'arbitre ne résout pas le tour ouvert, il fait le compte final sur le dernier tour résolu (chapitre 15)
// et déclare la fin. Possible même en pause. Viennent ensuite, comme pour toute fin, les leçons et le palmarès.
function demanderFinTable(ech, corps) {
  const partie = lirePartie(), tour = partie.echelles[ech]?.tour;
  if (ech !== 'ville' || tour == null) return [400, { erreur: 'Demande refusée.' }];
  if (corps?.confirmer !== true) return [400, { erreur: 'Fin de partie non confirmée.' }];
  if (finDePartie(partie, ech)) return [409, { erreur: 'La partie est déjà terminée.' }];
  if (enCours?.quoi === 'mj' || file.some((t) => t.quoi === 'mj')) return [409, { erreur: "L'arbitre résout le tour : attendez qu'il ait fini pour arrêter la partie." }];
  if (enCours?.quoi === 'fin' || file.some((t) => t.quoi === 'fin')) return [200, { ok: true, deja: true }];
  planifier({ quoi: 'fin', table: true, siege: 'arbitre', ech, tour });
  return [200, { ok: true }];
}
async function finirParLaTable({ ech, tour }) {
  const NL = String.fromCharCode(10), dernier = Math.max(1, tour - 1), avant = deux(dernier);
  console.log(`  fin décidée par la table au tour ${tour} — l'arbitre fait la fin de partie`);
  try {
    await appelerMJ([
      `LA TABLE ARRÊTE LA PARTIE — celui qui regarde depuis la tribune met fin à la partie, au tour ${deux(tour)}, avant sa résolution (échelle ${ech}). Personne n'abandonne.`,
      `Ne résous PAS le tour ${deux(tour)} : aucun de ses ordres n'est joué. Ne lance ni preparer.mjs, ni executer.mjs, ni fin-de-tour, ni vues.mjs. N'avance ni l'heure ni le tour.`,
      'Arrête la partie maintenant, comme le dit le chapitre 15 du livret :',
      "1. Fais le compte : node outils/resoudre.mjs score (avec ses drapeaux s'il y a lieu).",
      `2. À la FIN du compte rendu du dernier tour résolu de CHAQUE camp (comptes-rendus/tour-${avant}-<camp>.md), ajoute une section « Fin de la partie » : la partie est arrêtée par la table, comment elle a tourné en quelques lignes, le compte ligne à ligne, l'issue. Écris chaque section du point de vue du camp qui la lit : les points et l'issue sont ceux de l'attaquant (les Noirs) ; pour les Verts, dis-la comme le fait la ligne « pour les Verts (défenseur) » de score.`,
      `3. Écris dans partie.json, à echelles.${ech}.fin : { "tour": ${dernier}, "vainqueur": "noirs" | "verts" | "aucun" selon l'issue que donne la table du chapitre 15 pour ce total, "issue": "<cette issue>", "points": <le total>, "raison": "arrêt décidé par la table" }.`,
      "Réponds en quelques lignes : le total, l'issue, et ce que tu as écrit.",
    ].join(NL), undefined, { tour, etape: 'fin de partie décidée par la table' });
  } catch (e) { console.error(`  fin décidée par la table : l'arbitre n'a pas répondu (${e.message})`); }
  // l'arbitre n'a pas écrit la fin : la table la pose elle-même, pour que plus rien ne se lance
  const p2 = lirePartie();
  if (!finDePartie(p2, ech)) { p2.echelles[ech].fin = { tour: dernier, vainqueur: 'aucun', issue: 'Arrêt', raison: 'arrêt décidé par la table' }; ecrireJson('partie.json', p2); console.log("  fin décidée par la table : fin posée par la table (l'arbitre ne l'avait pas écrite)"); }
  finDeLaPartie(ech);
}
async function finirParAbandon({ siege, camp, ech, tour }) {
  const partie = lirePartie(), nom = partie.sieges[siege]?.nom || siege, autre = camp === 'noirs' ? 'verts' : 'noirs', NL = String.fromCharCode(10), avant = deux(Math.max(1, tour - 1));
  console.log(`  retraite générale : ${nom} (${camp}) abandonne au tour ${tour} — l'arbitre fait la fin de partie`);
  await appelerMJ([
    `LA RETRAITE GÉNÉRALE — ${nom} (les ${camp}) sonne la retraite générale et abandonne la partie, au tour ${deux(tour)}, avant sa résolution (échelle ${ech}).`,
    `Ne résous PAS le tour ${deux(tour)} : aucun de ses ordres n'est joué. Ne lance ni preparer.mjs, ni executer.mjs, ni fin-de-tour, ni vues.mjs. N'avance ni l'heure ni le tour.`,
    'Arrête la partie maintenant, comme le dit le chapitre 15 du livret :',
    "1. Fais le compte : node outils/resoudre.mjs score (avec ses drapeaux s'il y a lieu).",
    `2. À la FIN du compte rendu du dernier tour résolu de CHAQUE camp (comptes-rendus/tour-${avant}-<camp>.md), ajoute une section « Fin de la partie » : la retraite, comment la partie a tourné en quelques lignes, le compte ligne à ligne, l'issue. Écris chaque section du point de vue du camp qui la lit : les points sont ceux de l'attaquant (les Noirs), et l'issue de la table aussi ; pour les Verts, dis-la comme le fait la ligne « pour les Verts (défenseur) » de score (un « Échec » des Noirs est une « Victoire de la défense »). La partie est finie : tu peux dire à chacun l'essentiel de ce qu'il ignorait.`,
    `3. Écris dans partie.json, à echelles.${ech}.fin : { "tour": ${Math.max(1, tour - 1)}, "vainqueur": "${autre}" ou "aucun" selon ton jugement (celui qui abandonne ne gagne pas), "issue": "<l'issue lue dans la table du chapitre 15>", "points": <le total>, "raison": "retraite générale de ${nom}" }.`,
    'Réponds en quelques lignes : le total, l\'issue, et ce que tu as écrit.',
  ].join(NL), undefined, { tour, etape: 'fin de partie — retraite générale' });
  // l'arbitre n'a pas écrit la fin : la table la pose elle-même, pour que plus rien ne se lance
  const p2 = lirePartie();
  if (!finDePartie(p2, ech)) { p2.echelles[ech].fin = { tour: Math.max(1, tour - 1), vainqueur: autre, issue: 'Abandon', raison: `retraite générale de ${nom}` }; ecrireJson('partie.json', p2); console.log("  retraite générale : fin posée par la table (l'arbitre ne l'avait pas écrite)"); }
  finDeLaPartie(ech);
}
// Ce qui suit toute fin de partie, une seule fois : les leçons (débrief) et le palmarès illustré (outils/palmares.mjs,
// qui écrit palmares/ : cinq moments racontés et peints, les scores). Le palmarès est servi par /palmares/ une fois la partie finie.
let palmaresEnCours = false, palmaresTente = false;      // une seule tentative par démarrage du serveur : un échec ne se relance pas en boucle
// Le palmarès présent est-il celui de CETTE partie ? palmares/ ne porte pas le nom de sa partie : on le reconnaît à sa date.
// Écrit avant le premier compte rendu de la partie en cours, c'est celui d'une partie d'avant : on ne le montre pas, on le refait.
function palmaresAJour() {
  try {
    const ecrit = fs.statSync(abs('palmares', 'index.html')).mtimeMs;
    const debuts = fs.readdirSync(abs('comptes-rendus')).filter((f) => f.startsWith('tour-01-')).map((f) => fs.statSync(abs('comptes-rendus', f)).mtimeMs);
    return !debuts.length || ecrit >= Math.min(...debuts);
  } catch { return false; }
}
function rangerVieuxPalmares() {
  try {
    if (!existe('palmares') || palmaresAJour()) return;
    const d = new Date(fs.statSync(abs('palmares')).mtimeMs), p2 = (n) => String(n).padStart(2, '0');
    const dest = abs('archives', `palmares-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`);
    fs.mkdirSync(abs('archives'), { recursive: true });
    fs.renameSync(abs('palmares'), dest);
    console.log(`  palmarès d'une partie précédente rangé dans ${path.relative(RACINE, dest)}`);
  } catch (e) { console.error(`  vieux palmarès non rangé : ${e.message}`); }
}
function finDeLaPartie(ech) {
  debrieferLesIA(ech);
  try {
    if (palmaresEnCours || palmaresTente || palmaresAJour() || !finDePartie(lirePartie(), ech)) return;
    rangerVieuxPalmares();
    palmaresEnCours = true; palmaresTente = true;
    console.log('  fin de partie : le chroniqueur écrit le palmarès (palmares/)');
    lancerOutil('outils/palmares.mjs', [])
      .then((s) => console.log(`  palmarès : ${String(s).split(String.fromCharCode(10)).pop()}`), (e) => { console.error(`  palmarès manqué : ${e.message.slice(0, 300)}`); erreurs.push({ quand: new Date().toISOString(), quoi: 'palmarès', siege: null, ech, tour: lirePartie().echelles[ech].tour, message: e.message.slice(0, 300) }); })
      .finally(() => { palmaresEnCours = false; });
  } catch (e) { console.error(`  palmarès non lancé : ${e.message}`); }
}
// POSER LA PROCHAINE PARTIE (POST /api/prochaine-partie, le bouton de la table une fois la partie finie). Ranger une partie
// déplace ses dossiers : cela se fait serveur arrêté. La table lance donc outils/prochaine-partie.mjs DÉTACHÉ, répond, puis
// s'arrête ; l'outil attend que le port soit libre, range la partie dans archives/ (avec son palmarès), ouvre la composition
// de la suivante et relance la table. La page attend son retour et passe à l'écran de sélection.
let prochaineEnCours = false;
function refusProchaine(partie, ech) {
  if (!finDePartie(partie, ech)) return "La partie n'est pas terminée.";
  if (prochaineEnCours) return 'La partie est déjà en train d\'être rangée.';
  if (enCours || file.length || iasEnCours.size) return "L'arbitre ou une IA travaille encore.";
  if (palmaresEnCours) return 'Le chroniqueur écrit encore le palmarès.';
  if (debriefsEnCours.size) return 'Les leçons de la partie sont encore en cours d\'écriture.';
  return null;
}
function poserLaProchaine(siege, ech, corps) {
  const partie = lirePartie();
  if (siege !== 'arbitre' && (!partie.sieges[siege] || partie.sieges[siege].etat_major)) return [400, { erreur: 'Siège inconnu.' }];
  if (corps?.confirmer !== true) return [400, { erreur: 'Demande non confirmée.' }];
  const refus = refusProchaine(partie, ech);
  if (refus) return [409, { erreur: refus }];
  prochaineEnCours = true;
  console.log(`  prochaine partie : demandée par ${siege} — la partie est rangée, la table s'arrête et sera relancée`);
  spawn(process.execPath, [abs('outils', 'prochaine-partie.mjs'), '--attendre', '--relancer'], { cwd: RACINE, detached: true, windowsHide: true, stdio: 'ignore', env: process.env }).unref();
  setTimeout(() => process.exit(0), 500);      // le temps que la réponse parte
  return [200, { ok: true }];
}
function apresArbitre(t) {
  // une copie de l'état après chaque tour résolu : de quoi revenir en arrière ou reporter l'état ailleurs
  try { prendreApresTour(t.ech, t.tour); } catch (err) { console.error(`  instantané manqué : ${err.message}`); }
  if (t.ech === 'ville') { try { scoreDirect.noter(RACINE, lirePartie(), t.tour); } catch { /* la tribune se passe du score */ } }
  commenter('apres', t.ech, t.tour); ouvrirConseils(t.ech, t.tour);
  finDeLaPartie(t.ech);      // sans effet tant que l'arbitre n'a pas déclaré la fin
}

// ------------------------------------------------------- le débrief de fin de partie
// L'arbitre a déclaré la fin : chaque IA relit sa partie et écrit ses leçons (prompts/debrief.md). Elles sont gardées
// HORS des dossiers de la partie (memoire/lecons-<siège>.md) : elles survivent à l'archivage et lui sont redonnées à
// chaque tour des parties suivantes. Une fois par partie et par siège, hors de la file.
const relLecons = (siege) => path.join('memoire', `lecons-${siege}.md`);
const debriefsEnCours = new Set();
function debrieferLesIA(ech) {
  try {
    const partie = lirePartie(), lanceur = lireOuNul('lanceur.json') || {}, fin = finDePartie(partie, ech);
    if (!fin || !lanceur.actif || !lanceur.ia) return;
    const tour = partie.echelles[ech].tour;
    for (const siege of Object.keys(partie.sieges)) {
      // un siège humain : c'est son chef des armées qui écrit ses leçons (memoire/lecons-chef-<siège>.md), s'il a servi
      const chef = estHumain(partie, siege), cle = (chef ? 'chef-' : '') + siege;
      if (debriefsEnCours.has(cle) || (chef && !existe(relConseil(partie.sieges[siege].camp, siege)))) continue;
      const t = { quoi: 'debrief', siege: cle, ech, tour: Number(fin.tour) || tour };
      if (dejaLance(t, 12)) continue;
      debriefsEnCours.add(cle);
      noterLancement(t, { debut: new Date().toISOString(), fin: null });
      debriefer(siege, ech, tour, fin, chef)
        .then(async () => {
          const rel = chef
            ? path.join('conseil', `session-${cleConseil(partie.sieges[siege].camp, siege)}.json`)
            : relSessionSouverain(siege);
          const session = lireOuNul(rel)?.id || (lireOuNul('etat', 'sessions-souverains.json') || {})[siege]?.id;
          const cwdSession = chef
            ? path.join(ATELIER, `conseil-${cleConseil(partie.sieges[siege].camp, siege)}`)
            : path.join(ATELIER, `bac-${siege}`);
          await compacterSessionApresPartie(session, lanceur.conseiller || lanceur.ia, cwdSession);
          noterLancement(t, { fin: new Date().toISOString(), ok: true });
        },
          (e) => { console.error(`  débrief (${cle}) : ${e.message.slice(0, 200)}`); noterLancement(t, { fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 300) }); })
        .finally(() => debriefsEnCours.delete(cle));
    }
    // les commandants nommés écrivent le récit de leur partie et leurs leçons, chacun dans sa session (outils/commandants-nommes.mjs)
    for (const { perso, fiche: fc } of cmdNommes.aDebriefer(partie)) {
      const cle = 'cmd-' + perso.id;
      if (debriefsEnCours.has(cle)) continue;
      const t = { quoi: 'debrief', siege: cle, ech, tour: Number(fin.tour) || tour };
      if (dejaLance(t, 12)) continue;
      debriefsEnCours.add(cle);
      noterLancement(t, { debut: new Date().toISOString(), fin: null });
      debrieferCommandant(perso, fc, ech, Number(fin.tour) || tour, fin)
        .then(async () => {
          await compacterSessionApresPartie(fc.session?.id, lanceur.commandants || lanceur.ia, path.join(ATELIER, `cmd-${perso.id}`));
          noterLancement(t, { fin: new Date().toISOString(), ok: true });
        },
          (e) => { console.error(`  débrief (${cle}) : ${e.message.slice(0, 200)}`); noterLancement(t, { fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 300) }); })
        .finally(() => debriefsEnCours.delete(cle));
    }
  } catch (e) { console.error(`  débrief de fin de partie non lancé : ${e.message}`); }
}
// Le débrief d'un commandant nommé : dans SA session, reprise une dernière fois. Il rend le récit de sa partie et ses
// leçons refondues ; les deux entrent dans le portrait qu'il recevra au début de sa prochaine partie.
async function debrieferCommandant(perso, fc, ech, tour, fin) {
  const lanceur = lireJson('lanceur.json'), partie = lirePartie();
  const bac = path.join(ATELIER, `cmd-${perso.id}`);
  fs.mkdirSync(bac, { recursive: true });
  const conf0 = lanceur.commandants || lanceur.ia;
  const conf = { ...conf0, minutes: Math.min(conf0.minutes || 15, 10),
    arguments: (conf0.arguments || []).includes('{session}') ? conf0.arguments : (() => { const a = [...(conf0.arguments || [])], i = a.indexOf('-p'); a.splice(i + 1, 0, '{reprise}', '{session}'); return a; })() };
  console.log(`  débrief : ${perso.nom} écrit le récit de sa partie et ses leçons`);
  const issue = fin.issue || fin.vainqueur ? issuePour(fin, fc.camp) : null;
  const sortie = await lancer(conf, cmdNommes.consigneDebrief(perso, fc, { issue, tour, fin }), bac, { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: fc.session.id, reprise: '--resume' });
  cmdNommes.clore(perso, { partie, sortie, issue, tour });
  console.log(`  débrief : leçons de ${perso.nom} gardées (memoire/commandants/${perso.id}.md)`);
}
async function debriefer(siege, ech, tour, fin, chef = false) {
  const partie = lirePartie(), lanceur = lireJson('lanceur.json');
  const { bac, camp } = remplirBac(siege, ech, tour, `debrief-${chef ? 'chef-' : ''}${siege}`);
  const relL = chef ? relLeconsChef(siege) : relLecons(siege);
  if (chef) { try { fs.mkdirSync(path.dirname(path.join(bac, relConseil(camp))), { recursive: true }); fs.cpSync(abs(relConseil(camp, siege)), path.join(bac, relConseil(camp))); } catch { /* pas de fil : il fera avec les comptes rendus */ } }
  // LA PARTIE EST FINIE : le fil de la tribune (le commentateur et l'analyste, qui voyaient les deux camps et le moteur)
  // est ouvert aux joueurs pour leurs leçons. Pendant la partie il leur était fermé ; maintenant il n'y a plus rien à cacher.
  let tribune = '';
  try {
    const fil = fs.readFileSync(abs('chat', 'commentaire.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((m) => m && m.mode !== 'coach_mj' && typeof m.texte === 'string' && m.texte.trim());
    if (fil.length) {
      const qui = (m) => (m.de === 'public' ? 'Question du public' : m.de === 'table' ? 'La table' : m.mode === 'coach_mj' ? 'Le coach du MJ' : m.mode === 'analyste' ? 'L\'analyste' : m.mode === 'coach' ? 'Le coach' : 'Le commentateur');
      const quand = (m) => (m.moment === 'avant' ? ', avant la résolution' : m.moment === 'apres' ? ', après la résolution' : m.moment === 'question' ? ', en réponse' : '');
      const texte = ['# Le fil de la tribune', '', 'Écrit pendant la partie par les voix de la tribune. Les voix techniques voyaient les DEUX camps. Tu ne l\'avais pas pendant la partie.', '',
        ...fil.map((m) => `## Tour ${m.tour ?? '?'} — ${qui(m)}${quand(m)}\n\n${m.texte.trim()}\n`)].join('\n');
      fs.mkdirSync(path.join(bac, 'tribune'), { recursive: true });
      fs.writeFileSync(path.join(bac, 'tribune', 'fil-de-la-tribune.md'), texte);
      tribune = `\n\n---\nLE FIL DE LA TRIBUNE T'EST OUVERT : \`tribune/fil-de-la-tribune.md\` (${fil.length} prises de parole, ${Math.round(texte.length / 1000)} milliers de signes). Pendant la partie, un commentateur et un analyste regardaient les DEUX camps et le moteur ; tu ne pouvais pas les lire. Lis ce fil, au moins les passages de l'analyste et les tours qui ont décidé de la partie : il te dit ce que l'adversaire faisait vraiment quand tu le devinais, ce que tu croyais à tort, les ordres que le moteur n'a pas exécutés comme tu le pensais et pourquoi, et ce que le barème récompensait. Compare-le à ton carnet : là où tu t'es trompé sur l'ennemi ou sur une règle, écris-le dans tes erreurs, et tires-en une consigne pour la prochaine fois. Ne recopie pas le fil : n'en garde que ce qui changera ta façon de jouer. Ce que tu y apprends sur les armées de CETTE partie ne vaudra plus à la suivante ; ce que tu y apprends sur les règles et sur l'adversaire, si.\n`;
    }
  } catch { /* pas de fil de tribune : le débrief se fait sans lui */ }
  const humains = Object.keys(partie.sieges).filter((x) => estHumain(partie, x));
  const chefAllie = humains.find((x) => partie.sieges[x].camp === camp);
  const noms = (l) => l.map((x) => partie.sieges[x].nom).join(', ');
  const role = chef
    ? `Tu n'étais pas un joueur : tu étais le CHEF DES ARMÉES de ${partie.sieges[siege].nom}, un joueur humain. Tu le conseillais et tu rédigeais ses ordres. Ta conversation avec lui est dans ${relConseil(camp).replaceAll('\\', '/')} : relis-la en entier, c'est ta matière première. Le portrait à dresser est le sien : comment il décide, ce qu'il te demande, ce qu'il ne te demande jamais, où tu l'as mal servi (trop long, trop tard, sans plan, sans contradiction).`
    : chefAllie
    ? `Tu servais ${partie.sieges[chefAllie].nom}, un joueur humain, comme lieutenant. Le portrait à dresser est le sien : comment commande-t-il, que veut-il de toi, où t'es-tu trouvé à contre-pied de ses ordres.`
    : `Ton adversaire était un joueur humain (${noms(humains.filter((x) => partie.sieges[x].camp !== camp))}). Tu le retrouveras. Le portrait à dresser est le sien : il faut que tu sois sur tes gardes, et que tu puisses le surprendre.`;
  const anciennes = existe(relL) ? fs.readFileSync(abs(relL), 'utf8').slice(-8000) : '';
  const prompt = fs.readFileSync(abs('prompts', 'debrief.md'), 'utf8')
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege)
    .replaceAll('{{vue}}', relVue(ech, camp).replaceAll('\\', '/')).replaceAll('{{chat}}', relChat(camp).replaceAll('\\', '/'))
    .replaceAll('{{role}}', role)
    .replaceAll('{{titre_portrait}}', chef ? 'Le portrait de ton souverain' : chefAllie ? 'Le portrait de ton chef' : 'Le portrait de ton adversaire')
    .replaceAll('{{consigne_suite}}', chef ? 'Comment mieux le conseiller : ce qu\'il faut lui dire plus tôt, plus court, ou contre son avis.' : chefAllie ? 'Comment mieux le servir, ce qu\'il ne faut plus attendre de lui, ce qu\'il faut prendre sur toi.' : 'Ce qu\'il attend de toi et que tu ne feras plus ; ce qu\'il ne t\'a jamais vu faire ; où le prendre à contre-pied.')
    + `\n\n---\nLa fin déclarée par l'arbitre : ${JSON.stringify(fin)}\n`
    + `(« issue » et « points » y sont comptés pour l'attaquant, les Noirs. Pour ton camp, les ${camp}, l'issue se lit : ${issuePour(fin, camp)}.)\n`
    + (anciennes ? `\nTes leçons des parties d'avant (ne les répète pas : dis ce qui se confirme et ce qui change) :\n${anciennes}\n` : '')
    + tribune;
  console.log(`  débrief : ${siege} écrit ses leçons de la partie${tribune ? ' (fil de la tribune ouvert)' : ''}`);
  const sortie = String(await lancer({ ...lanceur.ia, minutes: Math.min(lanceur.ia.minutes || 15, 12) }, prompt, bac, { projet: PROJET, bac: bac.replaceAll('\\', '/') }) || '').trim();
  if (sortie.length < 300) throw new Error('note de débrief vide ou trop courte');
  fs.mkdirSync(abs('memoire'), { recursive: true });
  fs.appendFileSync(abs(relL), `\n\n## Partie « ${partie.nom || partie.id} », close au tour ${fin.tour || tour} (${new Date().toISOString().slice(0, 10)})${fin.issue || fin.vainqueur ? ' — ' + issuePour(fin, camp) : ''}\n\n${sortie.slice(0, 12000)}\n`);
  console.log(`  débrief : leçons de ${siege} gardées dans ${relL}`);
}
// Ce que le chef des armées reçoit en plus de sa consigne : l'heure qu'il est, le plan convenu au conseil d'avant
// partie, et ses propres leçons des parties passées (memoire/lecons-chef-<siège>.md).
function consigneTemps(ech) {
  const h = ech === 'ville' ? lireOuNul('etat', 'verite.json')?.horloge : null;      // l'heure est publique : on ne lit que l'horloge
  if (!h?.heure) return '';
  const moment = h.heure > 14 ? `${h.heure - 14}e heure de la nuit, l'aube dans ${25 - h.heure} h` : `${h.heure}e heure du jour, la nuit dans ${15 - h.heure} h`;
  return `\nHORLOGE : jour ${h.jour}, ${moment}. À chaque aube tombent les nouvelles de l'ost du roi, les vivres, la colère des quartiers occupés (donnees/savoir-capitaine.md, « Le temps qui presse »).\n`;
}
function consignePlanAvantPartie(camp) {
  try {
    const fil = fs.readFileSync(abs(conseilPlacement.relFil(camp)), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const plan = [...fil].reverse().find((m) => m.de === 'conseiller' && typeof m.plan === 'string' && m.plan.trim())?.plan;
    return plan ? `\nPLAN CONVENU AU CONSEIL D'AVANT PARTIE (décidé avec ton souverain en composant l'armée ; l'armée a été achetée et placée pour lui) : ${plan.trim().slice(0, 900)}\nTant qu'aucun plan de campagne n'est adopté, c'est de lui que tu pars : ton premier plan proposé le reprend, le second en est une vraie variante. Si tu t'en écartes, dis pourquoi.\n` : '';
  } catch { return ''; }
}
const relLeconsChef = (siege) => path.join('memoire', `lecons-chef-${siege}.md`);
function consigneLeconsChef(siege) {
  try {
    if (!existe(relLeconsChef(siege))) return '';
    const l = fs.readFileSync(abs(relLeconsChef(siege)), 'utf8').trim();
    return l ? `\n\n---\nTES LEÇONS DES PARTIES PRÉCÉDENTES AU SERVICE DE CE SOUVERAIN (sers-t'en, sans les réciter) :\n${l.slice(-7000)}\n` : '';
  } catch { return ''; }
}
// Les leçons des parties passées, redonnées à l'IA à chaque tour.
function consigneLecons(siege) {
  try {
    if (!existe(relLecons(siege))) return '';
    const l = fs.readFileSync(abs(relLecons(siege)), 'utf8').trim();
    return l ? `\n\n---\nTES LEÇONS DES PARTIES PRÉCÉDENTES (écrites par toi à la fin de chacune ; sers-t'en, sans les réciter) :\n${l.slice(-9000)}\n` : '';
  } catch { return ''; }
}


// Appelé au démarrage, à chaque feuille rendue, après chaque lancement, et de temps en temps.
// En mode « contre l'IA », l'IA joue EN MÊME TEMPS que les humains : elle est lancée dès l'ouverture du tour.
// Le double aveugle tient parce que son bac ne contient jamais les feuilles de l'autre camp.
function suivreLeTour(ech) {
  if (composition.suivre()) return;      // avant le tour 1 : tant que les armées ne sont pas toutes scellées, rien d'autre ne se joue
  souverainIA.accorder(ech);      // commandement par cavaliers : le siège des capitaines suit « commandants.camps » (outils/souverain-ia.mjs)
  const partie = lirePartie();
  // « Reprendre pour 1 tour » : le tour ouvert est résolu (l'échelle active a avancé) → la partie se remet en pause.
  // Ce qui tourne déjà va à son terme ; rien de nouveau ne part.
  { const l = lireOuNul('lanceur.json') || {};
    if (l.actif && Number.isFinite(l.pause_apres_tour) && ech === partie.echelle && (partie.echelles[ech]?.tour ?? 0) > l.pause_apres_tour) {
      const { pause_apres_tour: _p, ...sans } = l;
      ecrireJson('lanceur.json', { ...sans, actif: false });
      console.log(`  Tribune : le tour ${l.pause_apres_tour} est résolu, partie remise en pause`);
    } }
  const e = etatDuTour(partie, ech);
  ecrireJson(relTour(ech), { ...e, ecrit_le: new Date().toISOString() });
  if (!e.lanceur_actif || ech !== partie.echelle) return;   // seule l'échelle active de la partie se joue
  const lanceur = lireOuNul('lanceur.json') || {};
  if (solderArbitreOrphelin(ech, e.tour)) return;
  if (e.etape === 'finie') { finDeLaPartie(ech); return; }                          // partie terminée : ni IA, ni arbitre, ni chef des armées
  rattraperOuverture(ech, e, partie);
  const sieges = Object.keys(partie.sieges);
  for (const s of sieges) {
    if (estHumain(partie, s) || e.rendues[s]) continue;
    const t = { quoi: 'ia', siege: s, ech, tour: e.tour };
    if (!dejaLance(t, lanceur.ia?.minutes || 20)) lancerIA(t);
  }
  if (!sieges.every((s) => e.rendues[s]) && sieges.some((s) => !estHumain(partie, s)) && sieges.every((s) => estHumain(partie, s) || e.rendues[s])) lancerLectureTot(ech, e.tour);
  if (sieges.every((s) => e.rendues[s])) {
    const t = { quoi: 'mj', ech, tour: e.tour };
    if (!dejaLance(t, lanceur.mj?.minutes || 40)) planifier(t);
    commenter('avant', ech, e.tour);      // pendant que l'arbitre résout, le commentateur fait ses pronostics
  }
}
// Les IA jouent en parallèle, hors de la file : chacune a son bac fermé, aucune n'attend l'autre ni ne bloque
// le chef des armées. Le registre des lancements garantit toujours une seule IA par tour et par siège.
const iasEnCours = new Map();
const aRefaire = new Set();      // sièges dont la feuille en cours d'écriture est périmée (le plan a changé)
function refaireLieutenants(ech, chef) {
  const partie = lirePartie(), cfg = contexte(ech).cfg, tour = partie.echelles[ech].tour, refaits = [];
  const camp = partie.sieges[chef]?.camp;
  const commandants = cavActif(cfg, camp, lireOuNul('etat', 'batailles.json'))
    ? Object.entries(partie.sieges).filter(([, s]) => s.etat_major && s.camp === camp).map(([s]) => s)
    : [];
  const sieges = new Set([
    ...Object.entries(cfg.lieutenants || {}).filter(([, de]) => de === chef).map(([s]) => s),
    ...commandants,
  ]);
  for (const s of sieges) {
    if (!partie.sieges[s] || estHumain(partie, s)) continue;
    const t = { quoi: 'ia', siege: s, ech, tour };
    if (iasEnCours.has(s)) { aRefaire.add(s); refaits.push(s); continue; }
    if (existe(relFeuille(ech, tour, s))) { fs.rmSync(abs(relFeuille(ech, tour, s)), { force: true }); refaits.push(s); }
    oublierLancement(t);
  }
  if (refaits.length) console.log(`  plan adopté par ${chef} : ${refaits.join(', ')} refait sa feuille du tour ${tour}`);
  setImmediate(() => { try { suivreLeTour(ech); } catch (err) { console.error(err.message); } });
  return refaits;
}
function lancerIA(t) {
  if (iasEnCours.has(t.siege)) return;
  const debut = new Date().toISOString();
  noterLancement(t, { debut, fin: null });
  const fini = (champs) => {
    iasEnCours.delete(t.siege);
    if (champs.ok) {
      for (let i = erreurs.length - 1; i >= 0; i--) {
        const e = erreurs[i];
        if (e.quoi === 'ia' && e.siege === t.siege && (!e.ech || e.ech === t.ech)) erreurs.splice(i, 1);
      }
    }
    noterLancement(t, { fin: new Date().toISOString(), ...champs });
    if (aRefaire.delete(t.siege)) {      // le plan a changé pendant qu'il écrivait : sa feuille est périmée, il recommence
      try { fs.rmSync(abs(relFeuille(t.ech, t.tour, t.siege)), { force: true }); oublierLancement(t); } catch (err) { console.error(err.message); }
    }
    try { ecrireJson(relTour(t.ech), { ...etatDuTour(lirePartie(), t.ech), ecrit_le: new Date().toISOString() }); suivreLeTour(t.ech); } catch (err) { console.error(err.message); }
  };
  iasEnCours.set(t.siege, jouerIA(t, (champs) => noterLancement(t, champs)).then(() => fini({ ok: true }), (e) => {
    console.error(`  échec (ia, ${t.siege}) : ${e.message}`);
    erreurs.push({ quand: new Date().toISOString(), quoi: 'ia', siege: t.siege, ech: t.ech, tour: t.tour, message: e.message.slice(0, 400) });
    fini({ ok: false, message: e.message.slice(0, 400) });
  }));
}
// L'arbitre vient de rendre un tour : le chef des armées de chaque siège humain prend aussitôt la parole sur le
// tour qui s'ouvre (ce qui a changé, ce qui presse, ses propositions), sans attendre qu'on l'interroge.
function ouvrirConseils(ech, tourResolu) {
  try {
    const lanceur = lireOuNul('lanceur.json') || {}, partie = lirePartie(), tour = partie.echelles[ech]?.tour;
    if (!lanceur.actif || !lanceur.conseiller || !(tour > tourResolu) || finDePartie(partie, ech)) return;
    for (const siege of Object.keys(partie.sieges)) {
      if (!estHumain(partie, siege)) continue;
      planifier({ quoi: 'conseil', genre: 'ouverture', camp: partie.sieges[siege].camp, siege, tour, ech, texte: '', id: 'ouverture-' + siege });
    }
  } catch (e) { console.error(`  chef des armées : ouverture de tour non lancée : ${e.message}`); }
}
// Filet : si le tour s'est ouvert sans que le chef des armées ait pris la parole (arbitre rendu avant que le tour
// n'avance, relance du serveur au mauvais moment), on le lance, une seule fois par tour et par siège.
const ouverturesTentees = new Set();
function rattraperOuverture(ech, e, partie) {
  try {
    const lanceur = lireOuNul('lanceur.json') || {};
    if (!lanceur.actif || !lanceur.conseiller || !(e.tour > 1) || e.etape !== 'ordres') return;
    const mj = (lireOuNul(REL_LANCEMENTS) || {})[cleLancement({ quoi: 'mj', ech, tour: e.tour - 1 })];
    if (!mj || !mj.fin || mj.ok === false || Date.now() - Date.parse(mj.fin) > 30 * 60000) return;
    for (const siege of Object.keys(partie.sieges)) {
      const cle = [ech, e.tour, siege].join('|');
      if (!estHumain(partie, siege) || e.rendues[siege] || ouverturesTentees.has(cle)) continue;
      const camp = partie.sieges[siege].camp;
      if (enCours?.quoi === 'conseil' || aCotes.has(`conseil|${camp}`) || file.some((t) => t.quoi === 'conseil' && t.siege === siege)) continue;
      ouverturesTentees.add(cle);
      let dite = false;
      try { dite = fs.readFileSync(abs(relConseil(camp, siege)), 'utf8').split(/\r?\n/).slice(-200).some((l) => { try { const o = JSON.parse(l); return o.tour === e.tour && o.de === 'conseiller' && o.pour === siege; } catch { return false; } }); } catch { /* pas encore de fil */ }
      if (dite) continue;
      console.log(`  chef des armées : ouverture du tour ${e.tour} rattrapée (${siege})`);
      planifier({ quoi: 'conseil', genre: 'ouverture', camp, siege, tour: e.tour, ech, texte: '', id: 'ouverture-' + siege });
    }
  } catch (err) { console.error(`  chef des armées : rattrapage de l'ouverture : ${err.message}`); }
}
function planifier(travail) {
  const cle = (t) => [t.quoi, t.siege || '', t.ech, t.tour, t.id || ''].join('|');
  if ((enCours && cle(enCours) === cle(travail)) || file.some((t) => cle(t) === cle(travail))) return;
  file.push(travail);
  garderLaFile();
  avancerLaFile();
}
// Les demandes des joueurs (question au MJ, au chef des armées, parole) sont gardées sur disque tant qu'elles n'ont pas
// leur réponse : un redémarrage du serveur ne les perd plus. Les IA et le MJ ont déjà leur registre (etat/lancements.json).
const REL_FILE = path.join('etat', 'file-attente.json');
const aGarder = (t) => t && ['question', 'conseil', 'parole'].includes(t.quoi);
function garderLaFile() {
  try { ecrireJson(REL_FILE, [enCours, ...aCotes.values(), ...file].filter(aGarder).map(({ depuis, ...t }) => t)); } catch (e) { console.error(`  file d'attente non gardée : ${e.message}`); }
}
function reprendreLaFile() {
  const gardees = lireOuNul('etat', 'file-attente.json');
  if (!Array.isArray(gardees) || !gardees.length) return;
  if (!(lireOuNul('lanceur.json') || {}).actif) return;
  const partie = lirePartie();
  for (const t of gardees) {
    if (!aGarder(t) || partie.echelles[t.ech]?.tour !== t.tour) continue;      // une demande d'un tour passé n'a plus de sens
    console.log(`  reprise après redémarrage : ${t.quoi} de ${t.siege || '?'} (tour ${t.tour})`);
    planifier(t);
  }
  garderLaFile();
}
async function avancerLaFile() {
  // tour résolu par zones : le chef des armées et les paroles répondent à côté de l'arbitre, sans attendre la fin
  for (let i = 0; i < file.length; i++) {
    const x = file[i];
    if ((x.quoi !== 'conseil' && x.quoi !== 'parole') || aCotes.has(voieDe(x))) continue;
    file.splice(i--, 1); repondreACote(x);
  }
  if (enCours || !file.length) return;
  const t = file.shift();
  enCours = { ...t, depuis: new Date().toISOString() };
  const suivi = t.quoi === 'ia' || t.quoi === 'mj';
  if (suivi) noterLancement(t, { debut: enCours.depuis, fin: null });
  try {
    const surDepart = (champs) => noterLancement(t, champs);
    if (t.quoi === 'ia') await jouerIA(t, surDepart);
    if (t.quoi === 'mj') await resoudreMJ(t, surDepart);
    if (t.quoi === 'fin') await (t.table ? finirParLaTable(t) : finirParAbandon(t));
    if (t.quoi === 'question') await repondreMJ(t);
    if (t.quoi === 'conseil') await repondreConseil(t);
    if (t.quoi === 'parole') await repondreParole(t);
    if (suivi) noterLancement(t, { fin: new Date().toISOString(), ok: true });
    if (t.quoi === 'mj') apresArbitre(t);
  } catch (e) {
    if (suivi) noterLancement(t, { fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 400) });
    console.error(`  échec (${t.quoi}) : ${e.message}`);
    erreurs.push({ quand: new Date().toISOString(), quoi: t.quoi, siege: t.siege || null, ech: t.ech, tour: t.tour, message: e.message.slice(0, 400) });
    if (t.quoi === 'question') ajouterAuFil(t.camp, { tour: t.tour, de: 'table', texte: `Le MJ n'a pas pu répondre : ${e.message.slice(0, 200)}` });
    if (t.quoi === 'parole') ajouterAuFil(t.camp, { tour: t.tour, de: 'table', texte: `${t.vers.nom} n'a pas pu répondre : ${e.message.slice(0, 200)}` });
    if (t.quoi === 'conseil') ajouterLigne(relConseil(t.camp, t.siege), { tour: t.tour, de: 'table', pour: t.siege, texte: `Le chef des armées n'a pas pu répondre : ${e.message.slice(0, 200)}` });
  }
  enCours = null;
  garderLaFile();
  ecrireJson(relTour(t.ech), { ...etatDuTour(lirePartie(), t.ech), ecrit_le: new Date().toISOString() });
  // après l'IA : toutes les feuilles sont peut-être là ; après le MJ : un tour neuf s'est ouvert, l'IA peut jouer
  if (suivi) { try { suivreLeTour(t.ech); } catch (err) { console.error(err.message); } }
  avancerLaFile();
}

const ATELIER = path.join(os.tmpdir(), 'wargame-port-real', crypto.createHash('sha1').update(RACINE).digest('hex').slice(0, 10));
const PROJET = RACINE.replaceAll('\\', '/');

// CE QU'UNE IA A DÉJÀ EN MAIN (ajouté à la fin de sa consigne) : la liste des fichiers de son dossier, son carnet, son
// dernier compte rendu et les repères utiles. Chaque lecture qu'on lui épargne est un aller-retour de moins. Rien ici
// ne sort de son dossier : on ne recopie que ce qu'elle a le droit de lire. `points` : [[x, y], …] autour desquels
// chercher les repères ; `tous` : un chef de camp reçoit la liste entière.
function dossierEnMain(bac, { camp, points = null, tous = false } = {}) {
  try {
    const NL = String.fromCharCode(10), lire = (rel) => { try { return fs.readFileSync(path.join(bac, rel), 'utf8'); } catch { return null; } };
    // le carnet est recopié ci-dessous puis ôté du dossier : l'IA peut ainsi l'écrire d'un seul Write, sans devoir le lire d'abord
    // (sans nouveau carnet rendu, celui du projet reste tel quel)
    const carnet = lire(`ia/carnet-${camp}.md`);
    if (carnet != null) fs.rmSync(path.join(bac, 'ia', `carnet-${camp}.md`), { force: true });
    const fichiers = [];
    const voir = (dir) => { for (const e of fs.readdirSync(path.join(bac, dir), { withFileTypes: true })) { const rel = dir ? dir + '/' + e.name : e.name; if (e.isDirectory()) voir(rel); else if (e.name !== 'feuille.json') { let lignes = null; if (/\.(json|md|jsonl)$/.test(e.name)) { try { const s = fs.statSync(path.join(bac, rel)); if (s.size < 4e6) lignes = fs.readFileSync(path.join(bac, rel), 'utf8').split(NL).length; } catch { /* illisible : sans compte */ } } fichiers.push(lignes ? `${rel} (${lignes} lignes)` : rel); } } };
    voir('');
    const L = ['', 'CE QUE TU AS DÉJÀ EN MAIN — ne refais pas ces lectures, chaque appel d’outil te coûte du temps.',
      `- Les fichiers de ton dossier de travail (inutile de les lister avec Glob) : ${fichiers.join(' ; ')}.`,
      '- Un fichier de plus de 900 lignes ne se lit pas d’un seul appel : lis-le par tranches de 800 lignes (offset 1, 801, 1601… et limit 800), une seule fois chacune.'];
    const absents = ['comptes-rendus', 'ordres'].filter((d) => !fs.existsSync(path.join(bac, d)));
    if (absents.length) L.push(`- Ton dossier ne contient pas de ${absents.map((d) => '`' + d + '/`').join(' ni de ')} : ne les cherche pas, tout ce que tu sais est dans ta vue et dans ton carnet.`);
    const coupe = (s, n) => (s.length > n ? s.slice(0, n) + NL + '[… la suite est dans le fichier]' : s);
    L.push(carnet && carnet.trim() ? `- Ton carnet (\`ia/carnet-${camp}.md\`), tel que tu l’as laissé. Le fichier n’est plus dans ton dossier : pour garder des notes, écris-le EN ENTIER d’un seul Write à ce chemin (ce que tu n’y recopies pas est perdu ; si tu n’écris rien, il reste tel quel) :${NL}<carnet>${NL}${coupe(carnet.trim(), 6000)}${NL}</carnet>` : `- Ton carnet (\`ia/carnet-${camp}.md\`) est vide ou n’existe pas encore : crée-le si tu veux te laisser des notes.`);
    if (tous) {
      let dernier = null;
      try { dernier = fs.readdirSync(path.join(bac, 'comptes-rendus')).filter((n) => n.endsWith(`-${camp}.md`)).sort().pop() || null; } catch { /* aucun compte rendu */ }
      const cr = dernier && lire('comptes-rendus/' + dernier);
      if (cr && cr.trim()) L.push(`- Le dernier compte rendu de l’arbitre pour ton camp (\`comptes-rendus/${dernier}\`) — inutile de le relire :${NL}<compte-rendu>${NL}${coupe(cr.trim(), 6000)}${NL}</compte-rendu>`);
    }
    let reperes = [];
    try { reperes = JSON.parse(lire('donnees/reperes.json') || '{}').reperes || []; } catch { /* sans repères */ }
    reperes = reperes.filter((r) => r && r.x != null && r.y != null);
    const pts = (points || []).filter((p) => p && p[0] != null && p[1] != null);
    if (reperes.length && (tous || pts.length)) {
      const choisis = tous ? reperes : reperes.map((r) => ({ r, d: Math.min(...pts.map((p) => Math.hypot(r.x - p[0], r.y - p[1]))) })).sort((a, b) => a.d - b.d).slice(0, 18).map((x) => x.r);
      L.push(`- ${tous ? 'Les repères de la carte' : 'Les repères les plus proches de tes troupes, de ce qu’elles voient et des lieux de tes ordres'} (identifiant — nom — x, y), pour nommer un lieu sans chercher dans \`donnees/reperes.json\`${tous ? '' : ' (n’y va que pour un lieu plus lointain)'} :${NL}${choisis.map((r) => `  ${r.id} — ${r.nom}${r.genre ? ' (' + r.genre + ')' : ''} — ${Math.round(r.x)}, ${Math.round(r.y)}`).join(NL)}`);
    }
    return NL + L.join(NL) + NL;
  } catch (e) { console.error(`  IA : dossier en main non dit (${e.message})`); return ''; }
}

// Lance une commande de lanceur.json, le prompt sur l'entrée standard. Rend la sortie standard.
async function compacterSessionApresPartie(sessionJeu, conf, cwd) {
  if (!sessionJeu) return;
  let codexThreads = {}, claudeSessions = {};
  try { codexThreads = lireJson('memoire', 'sessions-codex.json'); } catch { /* aucun fil Codex connu */ }
  try { claudeSessions = lireJson('memoire', 'sessions-claude.json'); } catch { /* aucun fil Claude suivi auparavant */ }

  // Claude conserve son identifiant de session comme identifiant logique. Les vieilles sessions
  // antérieures au registre sont reconnues lorsqu'aucun fil Codex n'existe sous cette clé.
  const claudeSession = claudeSessions[sessionJeu] || (!codexThreads[sessionJeu] ? sessionJeu : null);
  if (claudeSession) {
    try {
      const args = [...(conf?.arguments || [])].filter((a) => !['{reprise}', '{session}', '--resume', '--session-id'].includes(a));
      const i = args.indexOf('-p');
      if (i < 0) throw new Error('profil Claude sans mode -p, impossible de reprendre la session');
      args.splice(i + 1, 0, '--resume', '{session}');
      await lancer({ ...conf, arguments: args, minutes: Math.min(conf?.minutes || 15, 10) },
        '/compact Garde ton identité, les consignes durables et les leçons utiles à la prochaine partie. Écarte les détails de cette partie qui ne se répéteront pas.',
        cwd, { session: claudeSession }, null, null, 'claude');
      console.log('  compact : session Claude préparée pour la prochaine partie');
    } catch (e) { console.error(`  compact Claude ignoré : ${e.message.slice(0, 250)}`); }
  }

  const threadId = codexThreads[sessionJeu];
  if (!threadId) return;
  try {
    await compacterFilCodex(threadId, cwd);
    console.log('  compact : fil Codex préparé pour la prochaine partie');
  } catch (e) { console.error(`  compact Codex ignoré : ${e.message.slice(0, 250)}`); }
}

async function compacterFilCodex(threadId, cwd) {
  const cfg = lireOuNul('lanceur.json') || {}, commande = cfg.codex?.commande || 'codex';
  const win = process.platform === 'win32';
  const p = win
    ? spawn(`"${commande}" app-server --listen stdio://`, { cwd, shell: true, windowsHide: true })
    : spawn(commande, ['app-server', '--listen', 'stdio://'], { cwd });
  let seq = 0, buffer = '', stderr = '', clos = false;
  const pending = new Map(), events = [];
  const eventWaiters = [];
  const send = (payload) => { if (!p.stdin.destroyed) p.stdin.write(JSON.stringify(payload) + '\n'); };
  const route = (msg) => {
    if (msg.id != null && pending.has(msg.id)) {
      const waiter = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? waiter.reject(new Error(msg.error.message || JSON.stringify(msg.error))) : waiter.resolve(msg.result);
      return;
    }
    if (msg.method && msg.id != null) { send({ id: msg.id, result: {} }); return; }
    if (!msg.method) return;
    const at = eventWaiters.findIndex((w) => w.predicate(msg));
    if (at >= 0) eventWaiters.splice(at, 1)[0].resolve(msg); else events.push(msg);
  };
  p.stdout.on('data', (d) => {
    buffer += d.toString(); const lignes = buffer.split(/\r?\n/); buffer = lignes.pop() || '';
    for (const l of lignes) { try { route(JSON.parse(l)); } catch { /* ignore les lignes non JSON */ } }
  });
  p.stderr.on('data', (d) => { stderr += d.toString(); });
  p.on('error', (e) => { clos = true; for (const w of pending.values()) w.reject(e); pending.clear(); for (const w of eventWaiters.splice(0)) w.reject(e); });
  p.on('close', (code) => { clos = true; const e = new Error(`app-server fermé (${code})${stderr ? ': ' + stderr.trim().slice(-300) : ''}`); for (const w of pending.values()) w.reject(e); pending.clear(); for (const w of eventWaiters.splice(0)) w.reject(e); });
  const request = (method, params = {}) => {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { pending.delete(id); reject(new Error(`délai dépassé sur ${method}`)); }, 30000);
      pending.set(id, { resolve: (v) => { clearTimeout(t); resolve(v); }, reject: (e) => { clearTimeout(t); reject(e); } });
      send({ id, method, params });
    });
  };
  const attendre = (predicate, timeout = 120000) => {
    const i = events.findIndex(predicate); if (i >= 0) return Promise.resolve(events.splice(i, 1)[0]);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { const i = eventWaiters.findIndex((w) => w.resolve === fin); if (i >= 0) eventWaiters.splice(i, 1); reject(new Error('délai dépassé pendant le compactage')); }, timeout);
      const fin = (v) => { clearTimeout(t); resolve(v); };
      eventWaiters.push({ predicate, resolve: fin, reject });
    });
  };
  const garde = setTimeout(() => { try { p.kill(); } catch { /* déjà fermé */ } }, 180000);
  try {
    await request('initialize', { clientInfo: { name: 'le_conseil', title: 'Le Conseil', version: '1.0.0' } });
    send({ method: 'initialized', params: {} });
    await request('thread/resume', { threadId, excludeTurns: true });
    await request('thread/compact/start', { threadId });
    const started = await attendre((m) => m.method === 'turn/started' && m.params?.threadId === threadId);
    const turnId = started.params?.turn?.id;
    const completed = await attendre((m) => m.method === 'turn/completed' && m.params?.threadId === threadId && (!turnId || m.params?.turn?.id === turnId));
    if (completed.params?.turn?.status !== 'completed') throw new Error(`compactage terminé avec le statut ${completed.params?.turn?.status || 'inconnu'}`);
  } finally {
    clearTimeout(garde);
    if (!clos) { try { p.stdin.end(); } catch { /* déjà fermé */ } }
  }
}

const codexEnCoursParSession = new Map();
function lancer(conf, prompt, cwd, marques, surDepart, env = null, fournisseurForce = null) {
  const configLanceur = lireOuNul('lanceur.json') || {};
  const fournisseur = fournisseurForce || (configLanceur.fournisseur === 'codex' ? 'codex' : 'claude');
  const cleSession = fournisseur === 'codex' && marques?.session ? String(marques.session) : null;
  if (!cleSession) return lancerSansVerrou(conf, prompt, cwd, marques, surDepart, env, fournisseurForce);
  const precedent = codexEnCoursParSession.get(cleSession) || Promise.resolve();
  const appel = precedent.catch(() => {}).then(() => lancerSansVerrou(conf, prompt, cwd, marques, surDepart, env, fournisseurForce));
  let verrou;
  verrou = appel.finally(() => { if (codexEnCoursParSession.get(cleSession) === verrou) codexEnCoursParSession.delete(cleSession); });
  codexEnCoursParSession.set(cleSession, verrou);
  return verrou;
}

function lancerSansVerrou(conf, prompt, cwd, marques, surDepart, env = null, fournisseurForce = null) {
  try {      // pour le coach : la dernière demande faite à chaque IA, un fichier par dossier de travail
    const nomD = path.basename(String(cwd || ''));
    if (nomD && !nomD.startsWith('tribune') && path.resolve(String(cwd)).startsWith(path.resolve(ATELIER))) {
      fs.mkdirSync(path.join(ATELIER, 'demandes'), { recursive: true });
      fs.writeFileSync(path.join(ATELIER, 'demandes', nomD + '.md'), '<!-- demande envoyée le ' + new Date().toISOString() + ' · dossier de travail : ' + nomD + ' -->\n\n' + String(prompt));
    }
  } catch { /* le coach s'en passera */ }
  return new Promise((ok, ko) => {
    const configLanceur = lireOuNul('lanceur.json') || {};
    const fournisseur = fournisseurForce || (configLanceur.fournisseur === 'codex' ? 'codex' : 'claude');
    const optionsCodex = configLanceur.codex || {};
    const profilCodex = conf?.codex || {};
    let commande = conf.commande;
    let modele = null;
    let argsSource = conf.arguments || [];
    let sessionCodex = null;
    let fichierSortieCodex = null;
    if (fournisseur === 'codex') {
      commande = profilCodex.commande || optionsCodex.commande || 'codex';
      modele = profilCodex.modele || optionsCodex.modele || 'gpt-6.2-astra';
      const sessionJeu = marques?.session;
      let sessions = {};
      try { sessions = JSON.parse(fs.readFileSync(abs('memoire', 'sessions-codex.json'), 'utf8')); } catch { /* première session Codex */ }
      sessionCodex = sessionJeu ? sessions[sessionJeu] : null;
      const sandbox = profilCodex.sandbox || 'workspace-write';
      const effort = profilCodex.effort || optionsCodex.effort;
      const serviceTier = profilCodex.service_tier;
      // La CLI actuelle ne reconnaît --sandbox et --add-dir qu'avant la sous-commande `resume`.
      // Les placer après `exec resume` fait échouer la reprise avant même de lire le prompt.
      argsSource = ['exec', '--ignore-user-config', '--json', '--sandbox', sandbox, '--config', 'approval_policy="never"', '--skip-git-repo-check', '--model', modele];
      if (serviceTier === 'fast' || serviceTier === 'priority') argsSource.push('--enable', 'fast_mode', '--config', `service_tier=${JSON.stringify(serviceTier)}`);
      for (const dossier of profilCodex.add_dirs || []) argsSource.push('--add-dir', dossier);
      if (effort) argsSource.push('--config', `model_reasoning_effort=${JSON.stringify(effort)}`);
      if (marques?.systeme) argsSource.push('--config', `model_instructions_file=${JSON.stringify(marques.systeme)}`);
      if (sessionCodex) argsSource.push('resume', sessionCodex);
      fichierSortieCodex = path.join(ATELIER, `sortie-codex-${crypto.randomUUID()}.txt`);
      argsSource.push('--output-last-message', fichierSortieCodex, '-');
    }
    const args = [];
    for (const a of argsSource) {
      const v = a.replace(/\{(\w+)\}/g, (m, k) => (k in (marques || {}) ? marques[k] : m));
      args.push(v);
    }
    const win = process.platform === 'win32';
    const milieu = env ? { env: { ...process.env, ...env } } : {};      // un arbitre de zone : ses outils écrivent dans SON dossier (WARGAME_RACINE)
    const p = win
      ? spawn([commande, ...args.map((a) => `"${a.replaceAll('"', '\\"')}"`)].join(' '), { cwd, shell: true, windowsHide: true, ...milieu })
      : spawn(commande, args, { cwd, ...milieu });
    let clos = false;
    if (surDepart && p.pid) {
      try { surDepart({ pid: p.pid }); } catch { /* le registre attendra */ }
      for (const s of [3, 20, 60]) setTimeout(() => { if (!clos) descendance(p.pid).then((pids) => { if (!clos && pids.length) surDepart({ pids }); }).catch(() => {}); }, s * 1000).unref();
    }
    let sortie = '', err = '', sortieFinaleCodex = '', filCodex = '';
    const memoriserSessionCodex = (ligne) => {
      try {
        const evenement = JSON.parse(ligne);
        if (evenement.type !== 'thread.started' || !evenement.thread_id || !marques?.session) return;
        let sessions = {};
        const fichier = abs('memoire', 'sessions-codex.json');
        try { sessions = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { /* première session Codex */ }
        sessions[marques.session] = evenement.thread_id;
        fs.mkdirSync(path.dirname(fichier), { recursive: true });
        fs.writeFileSync(fichier, JSON.stringify(sessions, null, 2) + '\n');
      } catch { /* événement JSON incomplet ou non reconnu */ }
    };
    const garde = setTimeout(() => { tuer(p.pid); ko(new Error(`délai dépassé (${conf.minutes || 20} min)`)); }, (conf.minutes || 20) * 60000);
    p.stdout.on('data', (d) => {
      const morceau = d.toString();
      if (fournisseur !== 'codex') { sortie += morceau; return; }
      filCodex += morceau;
      const lignes = filCodex.split(/\r?\n/); filCodex = lignes.pop() || '';
      for (const ligne of lignes) memoriserSessionCodex(ligne);
    });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { clos = true; clearTimeout(garde); ko(e); });
    p.on('close', (code) => {
      clos = true; clearTimeout(garde);
      if (fournisseur === 'codex') {
        memoriserSessionCodex(filCodex);
        try { sortieFinaleCodex = fs.readFileSync(fichierSortieCodex, 'utf8').trim(); } catch { /* rapporté par le code de sortie */ }
        try { fs.rmSync(fichierSortieCodex, { force: true }); } catch { /* temporaire */ }
        if (code === 0) ok(sortieFinaleCodex); else ko(new Error(`Codex s'est arrêté avec le code ${code} : ${(err || filCodex || sortieFinaleCodex).trim().slice(-500)}`));
      } else if (code === 0) {
        if (marques?.session) {
          try {
            const fichier = abs('memoire', 'sessions-claude.json');
            let sessions = {};
            try { sessions = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { /* premier fil Claude suivi */ }
            sessions[marques.session] = marques.session;
            fs.mkdirSync(path.dirname(fichier), { recursive: true });
            fs.writeFileSync(fichier, JSON.stringify(sessions, null, 2) + '\n');
          } catch { /* le registre de fournisseur est un confort ; le lancement est déjà réussi */ }
        }
        ok(sortie.trim());
      } else ko(new Error(`la commande s'est arrêtée avec le code ${code} : ${(err || sortie).trim().slice(-300)}`));
    });
    p.stdin.end(prompt);
  });
}

// LE PROMPT SYSTÈME D'UNE IA. Tout passait par l'entrée standard : 27 000 caractères de consignes pour un commandant et
// 69 000 pour un souverain, en MESSAGE, redonnés à chaque tour — et empilés tour après tour dans une session reprise. Les
// consignes FIXES (les règles, la forme de la feuille, le rôle, les leçons) vont dans un fichier passé par
// --append-system-prompt-file ; le message ne porte plus que ce qui change. « --system-prompt-snapshot off » : le fichier est
// relu à chaque appel, pour qu'une consigne corrigée en cours de partie vaille dès le tour suivant, session reprise ou non.
// Le texte doit rester LE MÊME d'un tour à l'autre (pas de numéro de tour dedans) : c'est ce qui garde le cache.
const TOUR_DIT_AU_MESSAGE = 'NN — le numéro du tour en cours, donné en tête du message de chaque tour';
function confAvecSysteme(conf, avecSession) {
  if ((lireOuNul('lanceur.json') || {}).fournisseur === 'codex') return conf;
  const a = [...(conf?.arguments || [])], i = a.indexOf('-p');
  if (i < 0) return null;      // un autre lanceur que « claude -p » : tout reste dans le message
  const plus = [];
  if (avecSession && !a.includes('{session}')) plus.push('{reprise}', '{session}');
  if (!a.includes('{systeme}')) plus.push('--append-system-prompt-file', '{systeme}', '--system-prompt-snapshot', 'off');
  a.splice(i + 1, 0, ...plus);
  return { ...conf, arguments: a };
}
function ecrireSysteme(nom, texte) {
  const d = path.join(ATELIER, 'systeme');
  fs.mkdirSync(d, { recursive: true });
  const fichier = path.join(d, nom + '.md');
  fs.writeFileSync(fichier, texte);
  try { fs.mkdirSync(path.join(ATELIER, 'demandes'), { recursive: true }); fs.writeFileSync(path.join(ATELIER, 'demandes', nom + '.systeme.md'), texte); } catch { /* le coach s'en passera */ }
  return fichier.replaceAll('\\', '/');
}
// CE QUE L'HORLOGE AVAIT NOTÉ DES TROUPES D'UN JOUEUR au tour d'avant (mj/chronologie-tour-NN.json) : « attend », « deux
// ordres ce tour », « assaut de sa bataille : en réserve », un refus, un combat. Seulement ses propres troupes, et seulement
// ce qui explique qu'un ordre n'ait pas été exécuté ; « arrive », « tient », « passe » ne disent rien de tel.
function notesDeLHorloge(tour, ids) {
  const notes = {};
  try {
    const j = lireOuNul('mj', 'chronologie-tour-' + deux(tour) + '.json'); if (!j) return notes;
    const dire = (id, s) => { if (ids.has(id) && s) (notes[id] ||= []).push(String(s).replace(/\s+/g, ' ').slice(0, 160)); };
    const visages = new Set((j.faces || []).map((f) => f.pion).filter(Boolean));
    for (const e of j.evenements || []) if (!/^(arrive|tient|passe|poursuit sa marche|navire|face à face)/.test(String(e.quoi || '')) && !visages.has(e.pion)) dire(e.pion, e.quoi);
    const secteurs = new Map((lireOuNul('donnees', 'secteurs.json')?.secteurs || []).map((s) => [s.id, s.nom]));
    for (const f of j.faces || []) {
      if (!f.pion) continue;
      const lieu = secteurs.get(f.secteur) || f.secteur || 'lieu non précisé';
      const raison = /sans ordre d'attaquer/i.test(String(f.raison || ''))
        ? "opposition rencontrée, aucun ordre d'attaquer"
        : 'opposition rencontrée, arrêt au contact';
      dire(f.pion, `progression arrêtée à la minute ${f.minute}, près de « ${lieu} » : ${raison}`);
    }
    for (const k of j.tickets || []) for (const id of k.pions || []) dire(id, k.type === 'combat' ? 'prise dans un combat vers la minute ' + k.minute + ' (réglé à part : sa place après le combat dépend de son issue)' : k.type === 'porte' ? 'arrêtée devant une porte fermée vers la minute ' + k.minute : null);
  } catch { /* sans chronologie : pas de notes */ }
  return notes;
}
// La dernière feuille d'un siège, réduite aux ordres qui touchent ces troupes (ou cette bataille).
function ordresDAvant(ech, tour, siege, ids, bataille = null) {
  try {
    const rel = relFeuille(ech, Number(tour) - 1, siege); if (!existe(rel)) return null;
    const fe = lireJson(rel);
    return { tour: Number(tour) - 1, ordres: (fe.ordres || []).filter((o) => (bataille && o?.bataille?.id === bataille) || ids.has(o?.unite?.id ?? o?.unite)) };
  } catch { return null; }
}

// LA SESSION D'UN SOUVERAIN IA : UNE par siège, reprise de tour en tour ET DE PARTIE EN PARTIE (memoire/souverains/<siege>.json,
// comme les commandants nommés). Il se souvient de ce qu'il a lu, pensé et ordonné — et de ses parties d'avant. La même session
// joue la composition de son armée, ses éclaireurs, son redéploiement, puis ses tours : tout se fait dans le même dossier de
// travail (bac-<siege>), car une session Claude tient au dossier où elle est née.
const idDeLaPartie = (p) => String(p?.id || p?.nom || 'partie');
const relSessionSouverain = (siege) => path.join('memoire', 'souverains', siege + '.json');
function sessionSouverain(siege) {
  // (repli : la session ouverte le 9 décembre sous l'ancien rangement, etat/sessions-souverains.json)
  const s = lireOuNul('memoire', 'souverains', siege + '.json') || (lireOuNul('etat', 'sessions-souverains.json') || {})[siege];
  if (!s?.id) return { id: crypto.randomUUID(), reprise: '--session-id', neuve: true, nouvellePartie: false };
  return { id: s.id, reprise: '--resume', neuve: false, nouvellePartie: s.partie !== idDeLaPartie(lirePartie()) };
}
function noterSessionSouverain(siege, ses, quoi) {
  const avant = lireOuNul('memoire', 'souverains', siege + '.json') || {}, pid = idDeLaPartie(lirePartie());
  const parties = Array.isArray(avant.parties) ? avant.parties : [];
  if (!parties.includes(pid)) parties.push(pid);
  ecrireJson(relSessionSouverain(siege), { _: "La session Claude de ce souverain IA, gardée d'une partie à l'autre (serveur.mjs). Effacer ce fichier : il repart d'une session neuve, sans mémoire.",
    siege, id: ses.id, cree_le: avant.id === ses.id ? avant.cree_le : new Date().toISOString(), partie: pid, parties, dernier_appel: quoi, dernier_appel_le: new Date().toISOString() });
}
function oublierSessionSouverain(siege) { try { fs.rmSync(abs(relSessionSouverain(siege)), { force: true }); } catch { /* rien à oublier */ } }
const MOT_NOUVELLE_PARTIE = "UNE NOUVELLE PARTIE COMMENCE. Ce que ta mémoire garde des parties d'avant est ton expérience : sers-t'en pour mieux jouer, mais la carte, les armées et l'ennemi de CETTE partie ne sont que dans ton dossier de travail. ";
// LES PHASES D'AVANT LE PREMIER TOUR (outils/composition.mjs, outils/reconnaissance.mjs) : composer l'armée, envoyer ses éclaireurs,
// redéployer. Elles reçoivent ce lanceur-ci : quand le dossier de travail est celui d'un souverain (bac-<siege>), l'appel se
// fait DANS SA SESSION. La consigne de la phase reste dans le message : elle ne vaut qu'une fois.
function lancerPhaseSouverain(conf, prompt, cwd, marques, surDepart, env) {
  let siege = null, c = null;
  try {
    siege = /^bac-(\w+)$/.exec(path.basename(String(cwd || '')))?.[1] || null;
    const partie = siege ? lirePartie() : null;
    if (!siege || !partie?.sieges?.[siege] || contexte('ville').cfg.lieutenants?.[siege]) siege = null;
    if (siege) { const a = [...(conf?.arguments || [])], i = a.indexOf('-p'); if (i >= 0 && !a.includes('{session}')) { a.splice(i + 1, 0, '{reprise}', '{session}'); c = { ...conf, arguments: a }; } }
  } catch { siege = null; }
  if (!siege || !c) return lancer(conf, prompt, cwd, marques, surDepart, env);
  let ses = sessionSouverain(siege);
  const partieSouverain = lirePartie(), campSouverain = partieSouverain.sieges[siege].camp;
  const nomS = partieSouverain.sieges[siege].nom || siege;
  const fixeSouverain = fs.readFileSync(abs('prompts', 'ia-adverse.md'), 'utf8')
    .replaceAll('{{camp}}', campSouverain).replaceAll('{{joueur}}', siege).replaceAll('{{tour}}', TOUR_DIT_AU_MESSAGE)
    .replaceAll('{{rendre}}', 'écris ta réponse dans le fichier attendu par cette phase, à la racine de ton dossier de travail.');
  const systeme = ecrireSysteme('souverain-' + siege, fixeSouverain);
  const tete = () => (ses.neuve ? '' : 'Tu es toujours ' + nomS + '. ' + (ses.nouvellePartie ? MOT_NOUVELLE_PARTIE : '') + "Voici une phase d'avant le premier tour ; ta consigne pour elle suit, et ton dossier de travail a été refait pour elle." + String.fromCharCode(10, 10));
  const phase = phaseSouffleur();
  const consigneSouffleur = siege && souffleurActif(partie) ? souffleurIO.consigne(RACINE, partie, siege, phase) : '';
  const appel = (depart) => lancer(c, tete() + consigneSouffleur + prompt, cwd, { ...marques, session: ses.id, reprise: ses.reprise, systeme }, depart, env);
  return appel(surDepart).catch((e) => {
    if (ses.neuve) throw e;
    console.log('  IA : la session de ' + siege + ' ne se reprend pas (' + String(e.message).slice(0, 100) + ') — session neuve');
    oublierSessionSouverain(siege); ses = sessionSouverain(siege);
    return appel();
  }).then((r) => { noterSessionSouverain(siege, ses, 'phase d’avant le premier tour'); return r; });
}

// L'IA joue dans un bac fermé, hors du projet : elle n'y trouve que des copies de ce qu'elle a le droit de lire.
function remplirBac(siege, ech, tour, nomBac = `bac-${siege}`) {
  const partie = lirePartie(), camp = partie.sieges[siege].camp, cfg = contexte(ech).cfg;
  const bac = path.join(ATELIER, nomBac);
  // Windows relâche parfois avec retard le dossier de travail d'un processus IA terminé. Une suppression immédiate
  // échoue alors en EPERM et fait tomber tout le prochain lancement de ce siège ; laisser fs.rm retenter ces verrous brefs.
  fs.rmSync(bac, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  const copier = (rel, vers = rel) => {
    if (!existe(rel)) return;
    fs.mkdirSync(path.dirname(path.join(bac, vers)), { recursive: true });
    fs.cpSync(abs(rel), path.join(bac, vers), { recursive: true });
  };
  copier('regles.json'); copier('partie.json');
  copier(path.join('echelles', `${ech}.json`));
  for (const f of Object.values(cfg.fichiers)) copier(f);
  copier('donnees/relief-ville.json');
  copier(relVue(ech, camp));
  copier(relChat(camp));
  copier(path.join('ia', `carnet-${camp}.md`));
  for (const d of ['comptes-rendus', path.join('ordres', sous(ech))]) {
    if (!existe(d)) continue;
    for (const f of fs.readdirSync(abs(d))) {
      const mien = d === 'comptes-rendus' ? f.endsWith(`-${camp}.md`) : f.endsWith(`-${siege}.json`);
      if (mien) copier(path.join(d, f));
    }
  }
  // Les feuilles des alliés (même camp, autre siège) : celles des tours passés, et leur plan d'assaut dès qu'il
  // est scellé — le plan se fait en conseil, l'allié doit bâtir dessus et non à côté. Jamais celles de l'autre camp.
  const allies = Object.keys(partie.sieges).filter((s) => s !== siege && partie.sieges[s].camp === camp);
  // un souverain IA qui commande par cavaliers ne lit pas les feuilles de ses commandants : il a leurs rapports (outils/souverain-ia.mjs)
  if (souverainIA.pourSiege(siege, ech)) for (let i = allies.length - 1; i >= 0; i--) if (cfg.lieutenants?.[allies[i]]) allies.splice(i, 1);
  const dOrdres = path.join('ordres', sous(ech));
  if (existe(dOrdres)) for (const f of fs.readdirSync(abs(dOrdres))) {
    const m = /^tour-(\d+)-(\w+)\.json$/.exec(f);
    if (!m || !allies.includes(m[2])) continue;
    let plan = false;
    try { plan = lireJson(path.join(dOrdres, f)).phase === 'plan'; } catch { /* feuille illisible : on ne la donne pas */ }
    if (Number(m[1]) < Number(tour) || plan) copier(path.join(dOrdres, f));
  }
  fs.mkdirSync(path.join(bac, 'ia'), { recursive: true });
  // les deux aides (outils/aides-ia.mjs) : la table des portées et « ce qui a changé depuis ta dernière feuille », tirées de la vue du bac
  if (nomBac.startsWith('bac-')) {
    const derniere = (() => { try { return lireJson(relFeuille(ech, Number(tour) - 1, siege)); } catch { return null; } })();
    const idsVue = new Set(((lireVue(ech, camp) || {}).forces || []).map((x) => x.id));
    aidesIA.ecrireAides(bac, relVue(ech, camp), { types: lireOuNul('donnees', 'types-pions.json'), memoire: path.join(ATELIER, 'vues-d-avant'), cle: nomBac, feuille: derniere, notes: notesDeLHorloge(Number(tour) - 1, idsVue), margePorteeM: ech === 'ville' ? 40 : 0 });
    // LE REGISTRE DES RECONNAISSANCES OUVERTES, pour un souverain (outils/reconnaissances-ouvertes.mjs) : ce qu'il a demandé de voir et que personne n'a vu
    if (!partie.sieges[siege].etat_major) {
      try { const r = registreDesReconnaissances({ racine: RACINE, ech, siege, tour: Number(tour), cfg }); if (r) fs.writeFileSync(path.join(bac, path.dirname(relVue(ech, camp)), 'reconnaissances.md'), r + '\n'); }
      catch (e) { console.error('  registre des reconnaissances (' + siege + ') : ' + String(e.message).slice(0, 160)); }
    }
  }
  return { bac, camp };
}

// Un siège lieutenant (echelles/<id>.json, « lieutenants ») ne joue pas ses troupes à lui : il fait agir celles que son chef laisse sans rien à faire.
function consigneLieutenant(siege, ech, tour) {
  const partie = lirePartie(), chef = contexte(ech).cfg.lieutenants?.[siege];
  if (!chef || !partie.sieges[chef]) return '';
  const camp = partie.sieges[siege].camp, vue = lireVue(ech, camp) || { forces: [] };
  const nomDe = new Map(vue.forces.map((f) => [f.id, f.nom]));
  const enCours = Object.entries(ordresEnCours(ech, tour, chef)).map(([id, o]) => `- ${nomDe.get(id) || id} (${id}) — tour ${o.tour} : ${o.verbe?.libelle || o.verbe} ; but : ${o.but || '—'}${o.condition ? ' ; condition : ' + o.condition : ''}`);
  return [
    '', '---',
    `TON RÔLE A CHANGÉ : TU ES LE LIEUTENANT DE ${partie.sieges[chef].nom.toUpperCase()} (siège « ${chef} »).`,
    "Tu n'as plus de troupes à toi. Tu peux donner un ordre à N'IMPORTE QUELLE troupe de ton camp (tous les pions de ta vue, quel que soit leur champ « joueur »), et ton travail est qu'aucune ne reste à ne rien faire.",
    "- Ton chef commande d'abord. S'il donne ce tour un ordre à une troupe, le tien pour cette troupe est annulé : tu ne vois pas sa feuille du tour, donc ne compte pas sur une troupe qu'il a l'habitude de mener lui-même (son dragon, sa garde).",
    "- Ses ordres encore en cours (ci-dessous) restent valables tant qu'ils ne sont pas accomplis ou devenus sans objet. Ne les contredis pas : ne redonne un ordre à l'une de ces troupes que si le sien est manifestement accompli ou caduc, et dis-le dans le but (« son ordre de prendre la porte est accompli : … »).",
    "- Vise d'abord les troupes inactives : celles qui n'ont aucun ordre en cours, ou dont l'ordre est accompli. Fais-les pousser là où l'ennemi a cédé, soutenir celles qui se battent, tenir ce qui est pris, se reposer quand elles sont épuisées (un ordre de repos est un ordre).",
    "- Sers le plan de ton chef, tel que le montrent ses feuilles passées, le plan d'assaut et les comptes rendus. Tu n'ouvres pas une autre bataille que la sienne. Tu SUIS LA REINE : ce qu'elle veut, tu le fais faire, avec la même audace qu'elle ; tu n'es pas là pour la retenir.",
    "- Dans le but de chaque ordre, écris en un mot pourquoi tu le donnes à sa place.",
    `- Tu as droit à autant d'ordres que ton chef, pas un de plus : ${limiteOrdres(contexte(ech).cfg, partie.echelles[ech].phase, siege)} ce tour-ci. Choisis les troupes inactives où un ordre change le plus de choses.`,
    'Ordres en cours de ton chef :', ...(enCours.length ? enCours : ['(aucun)']), '',
    ...(plansDuCamp(camp) ? [
      '---', 'TON CHEF A ADOPTÉ UN PLAN : TON PREMIER TRAVAIL EST DE LE TRADUIRE EN ORDRES, bataille par bataille.', plansDuCamp(camp), '',
      "- Pour chaque bataille du plan QUE TU COMMANDES (les autres, ton chef les ordonne en personne : n'y touche pas), UN ordre de bataille (champ `bataille`) qui dit en détail ce que le plan dit en gros : qui tire, qui monte, qui reste en réserve (`roles`), les seuils, les relèves. Reprends son `suite` et son `arret` tels quels, en les précisant si besoin.",
      "- Lis où en est chaque bataille : si le premier maillon est accompli, donne l'ordre du second (« puis ») ; si l'arrêt est atteint, fais-la tenir et dis-le dans le but. Si elle exécute déjà exactement cet ordre depuis un tour précédent, ne le redonne pas.",
      "- NE L'ADOUCIS PAS. Si le plan dit d'attaquer, l'ordre attaque ; n'ajoute ni « sans risque », ni « si possible », ni condition qui le vide, ni arrêt de ton cru : l'`arret` est celui du plan, mot pour mot. Tu ne juges pas le plan et tu ne le commentes pas : tu l'exécutes comme la reine l'a voulu.",
      "- Les ordres directs du plan (dragons, troupes hors bataille) sont à ton chef : ne les donne pas à sa place, sauf si le plan te les confie nommément.",
      "- Ce qu'il te reste d'ordres va aux troupes hors bataille qui ne font rien (garde, repos, police), comme avant.", '',
    ] : []),
  ].join('\n');
}
// La limite d'ordres de ce siège pour ce tour, dite en clair : elle dépend de la phase et de qui a un lieutenant.
function texteBatailles(siege, ech) {
  const partie = lirePartie(), c = contexte(ech), camp = partie.sieges[siege].camp;
  const vue = lireVue(ech, camp) || { forces: [] };
  const bs = ech === 'ville' ? bataillesPour(c, camp, vue.forces, siege) : [];
  if (!bs.length) return '';
  const dedans = new Set(bs.flatMap((b) => b.membres.map((m) => m.id)));
  const libres = vue.forces.filter((f) => commande(c.cfg, siege, f) && !dedans.has(f.id) && !HORS_BATAILLE.has(f.type));
  return [
    'LES BATAILLES DE TON CAMP (livret, chapitre 4). Une bataille reçoit UN ordre pour toutes ses troupes en ligne : c\'est ainsi qu\'on coordonne.',
    ...bs.map((b) => `- ${b.id} — « ${b.nom} », chef ${b.chef.nom}${b.a_moi ? '' : ' (commandée par un autre siège)'} : ${b.membres.map((m) => m.nom + (m.detachee ? ' [DÉTACHÉE : hors du secteur du chef, ne reçoit l\'ordre que par messager]' : '')).join(' ; ')}`),
    libres.length ? `Hors bataille (ordre direct) : ${libres.map((f) => f.nom).join(' ; ')}. Les dragons se commandent toujours directement.` : 'Les dragons se commandent toujours directement.',
  ].join('\n');
}
function consigneBatailles(siege, ech) {
  const t = texteBatailles(siege, ech);
  if (!t) return '';
  return `

---
${t}
Dans ta feuille :
- un ordre de bataille : \`{ "bataille": "<id>", "verbe": …, "lieu": …, "but": …, "roles": "qui tire, qui monte, qui reste en réserve (facultatif : par défaut les arcs couvrent, les hommes d'armes montent, la troupe la plus fraîche en tête)", "suite": { "verbe": "ce qu'elle fait ensuite", "lieu": …, "si": "à quelle condition elle y passe" }, "arret": "ce qui arrête tout : pertes de la bataille entière, deux échecs de suite au même passage…" }\`. Pas de champ \`unite\`. UN ordre par bataille et par tour ; donne toujours \`arret\`.
- un ordre direct à une troupe d'une bataille reste permis (il prime pour elle), mais il casse la coordination : garde-le pour une exception.
- réorganiser coûte un ordre : \`{ "bataille": "<id>", "reorganisation": { "action": "rattacher", "troupe": "<pion>" } }\` ou \`{ "reorganisation": { "action": "detacher", "troupe": "<pion>" } }\`. L'arbitre l'applique quand la troupe a rejoint.
`;
}
function consigneLimite(siege, ech) {
  const partie = lirePartie(), cfg = contexte(ech).cfg, phase = partie.echelles[ech].phase, lim = limiteOrdres(cfg, phase, siege), base = limiteOrdres(cfg, phase);
  if (lim >= 80) return '';
  return `
LIMITE D'ORDRES DE CE TOUR : ${lim} ordres au plus sur ta feuille (ce chiffre remplace tout autre chiffre lu plus haut)${lim > base ? ` — ${base} pour un siège ordinaire, mais tu commandes seul tout ton camp, sans lieutenant, et tu as droit à moitié plus` : ''}. Une feuille qui en porte davantage est refusée en entier.
`;
}
// Commandement par cavaliers : le lieutenant ne joue plus d'un bloc. Chaque bataille a son commandant, qui ne lit
// que la vue de sa bataille (etat/batailles/vue-<camp>-<id>.json, outils/vues.mjs) et les ordres reçus du souverain.
function vuesDesCommandants(siege, ech) {
  if (ech !== 'ville') return null;
  const partie = lirePartie(), cfg = contexte(ech).cfg, camp = partie.sieges[siege]?.camp;
  // Le siège des capitaines est un état-major (`sieges.<id>.etat_major`), pas un
  // lieutenant de `cfg.lieutenants` : exiger cette dernière clé renvoyait toujours
  // null et laissait l'ancien chemin sans vue rendre une feuille vide.
  if (!partie.sieges[siege]?.etat_major || !cavActif(cfg, camp, lireOuNul('etat', 'batailles.json'))) return null;
  const dir = abs('etat', 'batailles');
  if (!fs.existsSync(dir)) return null;
  const vues = fs.readdirSync(dir).filter((f) => f.startsWith(`vue-${camp}-`) && f.endsWith('.json')).map((f) => lireOuNul('etat', 'batailles', f)).filter((v) => v?.bataille?.id && (v.forces || []).length && v.tour >= partie.echelles[ech].tour - 1);
  const batailles = lireOuNul('etat', 'batailles.json')?.[camp] || [];
  const attendues = batailles.filter((b) => b.siege === siege);
  // Ne transmet jamais une vue partielle : le commandant doit avoir l'état de chaque unité de sa bataille.
  if (attendues.some((b) => {
    const v = vues.find((x) => x.bataille.id === b.id);
    const ids = new Set((v?.forces || []).map((f) => f.id));
    return !v || !Array.isArray(b.membres) || b.membres.some((id) => !ids.has(id));
  })) return null;      // jouerIA déclenchera le recalcul des vues avant de lancer les capitaines
  return vues.length ? vues : null;
}
// LA RÉACTION IMMÉDIATE (echelles/ville.json → commandants.reaction_immediate). Les commandants écrivent leurs ordres dès
// l'ouverture du tour, pendant que le souverain réfléchit. Quand le chef des armées fait partir une lettre vers un
// commandant qui est à portée de voix, ce commandant (lui seul) refait aussitôt sa feuille avec la lettre sous les
// yeux : ses ordres changent dès ce tour, et ce qu'il en dit est montré au souverain (intentionsPour → /api/etat).
//   etat/batailles/voix-<camp>.json        les lettres dites de vive voix ce tour, par souverain et par bataille
//   etat/batailles/rendu-<camp>-<id>.json  ce que le commandant a rendu ce tour, pour chaque état de son courrier
const relVoix = (camp) => path.join('etat', 'batailles', `voix-${camp}.json`);
const relRendu = (camp, id) => path.join('etat', 'batailles', `rendu-${camp}-${id}.json`);
function voixDuTour(ech, camp) { const tour = lirePartie().echelles[ech].tour, f = lireOuNul(relVoix(camp)); return f && f.tour === tour && f.par ? f : { tour, par: {} }; }
const messagesDeVoix = (ech, camp, idBataille) => Object.values(voixDuTour(ech, camp).par).map((m) => m[idBataille]).filter(Boolean);
function reagirAuxMessages(ech, siege) {
  try {
    const partie = lirePartie(), cfg = contexte(ech).cfg, camp = partie.sieges[siege]?.camp;
    if (ech !== 'ville' || !camp || cfg.commandants?.reaction_immediate !== true) return;
    const sc = messagesCmd.scelles(ech, siege), f = voixDuTour(ech, camp);
    const neuf = Object.fromEntries((sc?.messages || []).filter((m) => m.acheminement?.moyen === 'voix').map((m) => [m.bataille.id, { mission: m.mission, limite: m.limite || '', imprevu: m.imprevu || '', compte_rendu: m.compte_rendu || '' }]));
    // de vive voix, le souverain dit aussi ce qu'il sait des autres batailles (outils/cavaliers.mjs, nouvellesDesAutres)
    try {
      const ver = lireOuNul(path.join('etat', sous(ech), 'verite.json')), ctxN = { partie, echelle: cfg, carte: lireOuNul(cfg.fichiers.secteurs), batailles: lireOuNul('etat', 'batailles.json') };
      const duTour = (sc?.messages || []).map((m) => ({ bataille: m.bataille.id, message: { mission: m.mission } }));
      for (const id of Object.keys(neuf)) { const nv = ver ? nouvellesDesAutres(ver, ctxN, camp, id, partie.echelles[ech].tour, duTour) : []; if (nv.length) neuf[id].nouvelles = nv; }
    } catch { /* sans nouvelles : la lettre seule */ }
    if (JSON.stringify(f.par[siege] || {}) === JSON.stringify(neuf)) return;
    f.par[siege] = neuf;
    ecrireJson(relVoix(camp), f);
    console.log(`  commandants : ${Object.keys(neuf).length} lettre(s) de vive voix de ${siege} — les commandants concernés refont leur feuille`);
    refaireLieutenants(ech, siege);
  } catch (e) { console.error(`  commandants : réaction aux lettres manquée (${e.message})`); }
}
// LE SOUVERAIN TENU PAR L'IA rend ses lettres dans sa feuille (outils/souverain-ia.mjs), pas par /api/messages : sans
// ceci la réaction immédiate ne jouait jamais dans une partie tout en IA. Quand sa feuille arrive, les lettres dont le
// commandant est à portée de voix (250 m) sont dites aussitôt, et ce commandant refait sa feuille dans le tour.
function reagirAuxLettresIA(ech, siege, ordres) {
  try {
    const partie = lirePartie(), c = contexte(ech), camp = partie.sieges[siege]?.camp;
    if (ech !== 'ville' || !camp || c.cfg.commandants?.reaction_immediate !== true) return;
    const vue = lireVue(ech, camp) || { forces: [] }, bs = bataillesPour(c, camp, vue.forces || [], siege), f = voixDuTour(ech, camp);
    const neuf = {};
    for (const o of ordres || []) {
      const b = o?.message?.mission && o.bataille ? bs.find((x) => x.id === (o.bataille?.id ?? o.bataille)) : null;
      if (!b?.chef?.pion || messagesCmd.acheminement(c, ech, camp, siege, vue, b)?.moyen !== 'voix') continue;
      neuf[b.id] = { mission: o.message.mission, limite: o.message.limite || '', imprevu: o.message.imprevu || '', compte_rendu: o.message.compte_rendu || '' };
    }
    // LES LETTRES À CHEVAL QUI ARRIVENT DANS LE TOUR : le courrier vrai (outils/cavaliers.mjs), compté sur une copie de la
    // vérité — cavaliers libres, portes fermées, trajet réel. Le commandant refait sa feuille avec la lettre, et ses ordres
    // ne partent qu'à la minute où le cavalier l'atteint (jouerCommandants : `parvient_min`).
    let aCheval = 0;
    try {
      const tourC = partie.echelles[ech].tour, P = partie.echelles[ech], dureeMin = 60 * (P.phase === 'approche' ? 12 : Number(P.duree_tour_heures) || 1);
      const copie = structuredClone(lireOuNul(path.join('etat', sous(ech), 'verite.json')));
      for (const x of Object.values(copie.cavaliers || {})) if (x?.courrier) delete x.courrier;
      const feuilleDe = (s) => lireOuNul(relFeuille(ech, tourC, s)), rendue = feuilleDe(siege)?.ordres || [];
      const cr = courrierDuTour(copie, { partie, echelle: c.cfg, carte: lireOuNul(c.cfg.fichiers.secteurs), batailles: lireOuNul('etat', 'batailles.json'), feuille: feuilleDe, dureeMin, racine: RACINE }, tourC)[camp];
      const sorts = cr?.siege === siege || !cr?.siege ? cr?.ordres : cr?.par_siege?.[siege]?.ordres;
      for (const x of sorts || []) {
        const o = rendue[x.rang - 1];
        if (x.moyen !== 'cavalier' || !x.bataille || !o?.message?.mission || neuf[x.bataille]) continue;
        if (x.passage && !x.passage.passe) continue;      // le cavalier est pris en route (outils/cavaliers.mjs, passageDuCavalier) : la lettre n'arrive pas
        if (x.arrive !== tourC || !(Number(x.minutes) >= 0) || x.minutes >= dureeMin) continue;      // il arrive à un tour d'après : rien ne change (0 minute : un cavalier tout proche, il arrive dans le tour comme les autres)
        neuf[x.bataille] = { mission: o.message.mission, limite: o.message.limite || '', imprevu: o.message.imprevu || '', compte_rendu: o.message.compte_rendu || '', minutes: Math.max(1, Math.round(x.minutes)) };      // au moins 1 : c'est un cavalier, pas la voix
        aCheval++;
      }
      // ce que le porteur (ou le souverain, de vive voix) dit des autres batailles : compté par le courrier, sur la copie
      const sC = copie.cavaliers?.[camp];
      for (const id of Object.keys(neuf)) { const nv = [...(sC?.courses || []), ...(sC?.recus || [])].filter((k) => k.bataille === id && (k.part ?? k.parti) === tourC && k.nouvelles?.length).at(-1)?.nouvelles; if (nv) neuf[id].nouvelles = nv; }
    } catch (e) { console.error(`  commandants : lettres à cheval de ${siege} non comptées (${String(e.message).slice(0, 140)})`); }
    if (JSON.stringify(f.par[siege] || {}) === JSON.stringify(neuf)) return;
    f.par[siege] = neuf;
    ecrireJson(relVoix(camp), f);
    console.log(`  commandants : ${Object.keys(neuf).length - aCheval} lettre(s) de vive voix et ${aCheval} à cheval remise(s) dans le tour, de ${siege} (souverain IA) — les commandants concernés refont leur feuille`);
    // les capitaines du camp tiennent un siège d'état-major : sa feuille du tour est reprise, et jouerCommandants ne relance
    // que ceux dont le courrier a changé (les autres gardent ce qu'ils ont rendu)
    const tour = partie.echelles[ech].tour;
    for (const [s, sg] of Object.entries(partie.sieges)) {
      if (!sg.etat_major || sg.camp !== camp || estHumain(partie, s)) continue;
      if (iasEnCours.has(s)) { aRefaire.add(s); continue; }
      if (existe(relFeuille(ech, tour, s))) fs.rmSync(abs(relFeuille(ech, tour, s)), { force: true });
      oublierLancement({ quoi: 'ia', siege: s, ech, tour });
    }
    refaireLieutenants(ech, siege);
  } catch (e) { console.error(`  commandants : réaction aux lettres du souverain IA manquée (${e.message})`); }
}
// Ce que les commandants à portée de voix ont en tête, pour la table de leur souverain.
function intentionsPour(c, ech, camp, siege) {
  try {
    if (ech !== 'ville' || c.cfg.commandants?.reaction_immediate !== true || !messagesCmd.pourSiege(ech, siege)) return null;
    const tour = lirePartie().echelles[ech].tour, vue = lireVue(ech, camp) || { forces: [] }, parId = new Map((vue.forces || []).map((f) => [f.id, f]));
    return ((lireOuNul('etat', 'batailles.json') || {})[camp] || []).map((b) => {
      const f = parId.get(b.chef?.pion);
      if (!f || messagesCmd.acheminement(c, ech, camp, siege, vue, b).moyen !== 'voix') return null;
      const dit = lireOuNul('etat', 'batailles', `dit-${camp}-${b.id}.json`), rendu = lireOuNul(relRendu(camp, b.id));
      const recu = messagesDeVoix(ech, camp, b.id).length > 0, repond = recu && rendu?.tour === tour && rendu.a_message === true, frais = dit?.tour === tour;
      if (!frais && !recu) return null;
      return { bataille: { id: b.id, nom: b.nom, chef: b.chef.nom, pion: b.chef.pion }, x: f.x, y: f.y, tour, lit: recu && !repond, repond, texte: frais ? dit.texte || '' : '', intention: frais ? dit.intention || '' : '', demande: frais ? dit.demande || '' : '' };
    }).filter(Boolean);
  } catch { return null; }
}
// LE SIGNAL CONVENU. Le souverain d'un camp le donne d'un bouton (POST /api/signal) ; il est noté dans etat/signaux.json
// et le moteur fait partir, à la résolution du tour, tous les ordres de son camp qui l'attendaient (outils/executer.mjs,
// outils/declencheurs.mjs). Un signal se voit des deux camps : l'arbitre le lit dans son dossier.
const REL_SIGNAUX = path.join('etat', 'signaux.json');
function signalPour(ech, camp) {
  if (ech !== 'ville') return null;
  const tour = lirePartie().echelles[ech].tour, s = ((lireOuNul(REL_SIGNAUX) || {})[camp] || []).find((x) => x?.tour === tour);
  return { donne: !!s, nom: s?.nom || null, par: s?.par || null };
}
function donnerSignal(siege, ech, corps) {
  const partie = lirePartie(), camp = partie.sieges[siege]?.camp;
  if (!camp || ech !== 'ville') return [400, { erreur: 'Demande refusée.' }];
  if (!estHumain(partie, siege)) return [403, { erreur: "Ce siège est tenu par l'IA." }];
  const tour = partie.echelles[ech].tour, tout = lireOuNul(REL_SIGNAUX) || {}, liste = (Array.isArray(tout[camp]) ? tout[camp] : []).filter((x) => x?.tour !== tour);
  if (existe(relFeuille(ech, tour, siege))) return [409, { erreur: 'La feuille de ce tour est déjà rendue : le signal ne peut plus être donné ni repris ce tour.' }];
  if (corps?.annuler) {
    tout[camp] = liste; ecrireJson(REL_SIGNAUX, tout);
    ajouterLigne(relConseil(camp, siege), { tour, de: 'table', pour: siege, texte: 'Signal repris : il ne sera pas donné ce tour.' });
    return [200, { ok: true, signal: signalPour(ech, camp) }];
  }
  const nom = texte(corps?.nom, 80);
  tout[camp] = [...liste, { tour, par: siege, nom: nom || null, quand: new Date().toISOString() }].slice(-40);
  ecrireJson(REL_SIGNAUX, tout);
  ajouterLigne(relConseil(camp, siege), { tour, de: 'table', pour: siege, texte: `Signal donné${nom ? ` : « ${nom} »` : ''}. À la résolution de ce tour, les troupes qui l'attendaient partent. Il se voit de loin : l'ennemi le voit aussi.` });
  return [200, { ok: true, signal: signalPour(ech, camp) }];
}
// Un souverain tenu par l'IA n'a pas de bouton : il donne le signal en écrivant `"signal": true` sur sa feuille.
// Une feuille refaite sans cette ligne reprend le signal qu'il avait donné ce tour.
// Les signaux qu'une feuille donne : `"signal": true` (général, sans nom), `"signal": "feux-port"`, ou `"signaux": ["feux-port", "cor-nord"]`.
// Rend la liste des noms ; null y tient lieu du signal général.
function nomsDeSignal(corps) {
  const l = [];
  for (const x of Array.isArray(corps?.signaux) ? corps.signaux : []) { const n = typeof x === 'string' ? texte(x, 80) : ''; if (n) l.push(n); }
  if (typeof corps?.signal === 'string' && texte(corps.signal, 80)) l.push(texte(corps.signal, 80));
  else if (corps?.signal === true || (corps?.signal && typeof corps.signal !== 'string')) l.push(null);
  return [...new Set(l)].slice(0, 6);
}
function signalDeLIA(siege, ech, tour, voulu) {
  try {
    const camp = lirePartie().sieges[siege]?.camp;
    if (!camp || ech !== 'ville') return;
    const noms = Array.isArray(voulu) ? voulu : voulu ? [typeof voulu === 'string' ? texte(voulu, 80) || null : null] : [];
    const tout = lireOuNul(REL_SIGNAUX) || {}, avant = Array.isArray(tout[camp]) ? tout[camp] : [];
    const liste = avant.filter((x) => !(x?.tour === tour && x?.par === siege));
    if (!noms.length && liste.length === avant.length) return;
    for (const nom of noms) if (!liste.some((x) => x?.tour === tour && (x?.nom || null) === nom)) liste.push({ tour, par: siege, nom, quand: new Date().toISOString() });
    tout[camp] = liste.slice(-60); ecrireJson(REL_SIGNAUX, tout);
    console.log(`  IA : ${siege} ${noms.length ? 'donne' : 'reprend'} ${noms.length > 1 ? noms.length + ' signaux' : 'le signal'} au tour ${tour}`);
  } catch (e) { console.error(`  IA : signal de ${siege} non noté : ${e.message}`); }
}
const CONSIGNE_SIGNAL_IA = [
  '', 'LES SIGNAUX CONVENUS.',
  "- Tu peux convenir d'un signal avec tes commandants : écris dans ta lettre qu'ils attendent tel signal pour telle action. Leur ordre reste alors gardé par le moteur, tour après tour, et part de lui-même le tour où tu donnes ce signal, sans cavalier : un signal se voit de loin.",
  "- DONNE UN NOM À CHAQUE SIGNAL, un par bataille ou par action : « trois feux au port » pour l'une, « le cor au nord » pour l'autre. Écris ce nom dans la lettre, en toutes lettres. Tu peux ainsi tenir plusieurs coups armés à la fois et les lâcher séparément.",
  '- Pour DONNER un signal ce tour, ajoute à la racine de ta feuille.json, à côté de `lettres` et `ordres` : `"signaux": ["trois feux au port"]` (un ou plusieurs noms, les mêmes mots que dans ta lettre). Seuls les ordres qui attendent ce signal-là partent. `"signal": true` reste permis : c’est le signal GÉNÉRAL, qui fait partir TOUS les ordres en attente d’un signal. Un signal vaut pour ce tour seulement, et l’ennemi le voit aussi. Sans cette ligne, aucun signal n’est donné.',
  "- Ne donne un signal que si tu as bien écrit auparavant à tes commandants de l'attendre ; sinon il ne déclenche rien. Un signal convenu par une lettre qui n'est pas arrivée ne sera pas compris : regarde l'état de ta lettre (cavalier rentré ou non) avant de compter dessus.",
].join(String.fromCharCode(10));
// Les tours où le signal d'un camp a été donné. Un signal se voit de loin : tout le camp le sait.
function toursDuSignal(camp) { return [...new Set(((lireOuNul(REL_SIGNAUX) || {})[camp] || []).map((x) => x?.tour).filter(Number.isFinite))].sort((a, b) => a - b); }
// LES PLIS, EN TÊTE DE LA DEMANDE. Un pli n'était que dans la vue (plis.recus) et dans etat/changements.md : un souverain
// qui ne les ouvrait pas ne le lisait jamais, et celui qui l'avait écrit prenait ce silence pour un refus. On le met donc
// dans le message lui-même, avec l'heure où il a été remis : reçu ce tour, ou resté sans réponse (huit tours). L'expéditeur,
// lui, lit le sort apparent des siens (en route, remis, sans nouvelles, pas parti). Un pli est fait pour être lu.
// LE SCORE, DIT À CHAQUE SOUVERAIN À CHAQUE TOUR. Le réveil ne livre pas le total ni les lignes exactes : seulement une
// tranche de sept points, décalée de sorte que le milieu ne restitue pas le total, et une distance en fourchette vers le palier suivant. Le score complet
// reste à la tribune et à l'arbitre. Vide hors de la ville ou si le moteur ne rend rien.
function scoreDitAuSouverain(camp) {
  const NL = String.fromCharCode(10);      // NL n'existe qu'à l'intérieur de jouerSouverainIA
  let S; try { S = scoreDirect.etat(RACINE, lirePartie()); } catch { return ''; }
  if (!S || S.erreur || !Number.isFinite(S.total)) return '';
  const noirs = camp === 'noirs', f = scoreDirect.fourchette(S.total);
  // Le prochain palier se déduit de la tranche montrée, jamais du total exact : les bornes n'ont pas de milieu révélateur.
  const prochain = [20, 35, 45].find((seuil) => f.min < seuil);
  const fourchetteEncadreProchain = prochain !== undefined && f.max >= prochain;
  const distance = prochain === undefined ? null : `${Math.max(0, prochain - f.max)} à ${prochain - f.min}`;
  const tendance = (S.historique || []).slice(-4).map((x) => `T${x.tour} ${scoreDirect.fourchette(x.total).texte}`).join(' ; ');
  const borneActuelle = f.texte;
  let consequence;
  if (noirs) {
    consequence = prochain === undefined
      ? 'Le palier de triomphe est dans la zone immédiate ; garde ce que tu tiens et considère l’objectif du Donjon.'
      : fourchetteEncadreProchain
        ? `La fourchette encadre le prochain seuil (${prochain}) : il peut être tout proche. Les seuils ne terminent pas la partie ; sans Donjon tenu, l’issue reste plafonnée à une victoire amère.`
        : `Il te manque environ ${distance} point(s) pour le prochain seuil (${prochain}). Les seuils ne terminent pas la partie ; sans Donjon tenu, l’issue reste plafonnée à une victoire amère.`;
  } else {
    consequence = f.max < 20
      ? 'Dans cette estimation, les Noirs restent sous le seuil de 20 ; leur objectif reste toutefois le Donjon Rouge.'
      : f.min >= 20
        ? 'Les Noirs sont estimés au seuil de 20 ou au-dessus ; garder le Donjon empêche une Victoire ou un Triomphe, quel que soit leur total.'
        : 'La fourchette des Noirs encadre le seuil de 20 ; garder le Donjon empêche une Victoire ou un Triomphe.';
  }
  return `ESTIMATION DU SCORE ACTUEL : ${borneActuelle} points pour les Noirs (attaquant). Tranche de sept points arrondie, sans total exact ni milieu calculable ; le détail exact ne figure pas dans ce réveil.` + NL
    + `Seuils connus : 20 victoire amère, 35 victoire, 45 triomphe. Sans Donjon Rouge tenu par les Noirs, l’issue est plafonnée à victoire amère. ` + consequence + NL
    + 'Portes et quartiers partagent un plafond de 10 points, les portes étant comptées d’abord ; les cours et bâtiments intérieurs rapportent jusqu’à 3 points. La relève du roi fait peser un malus croissant sur l’attente sans pied solide dans le Donjon.' + NL
    + (tendance ? `Estimations précédentes : ${tendance}.` + NL : '')
    + 'Le compte final peut aussi varier avec les faits qui ne se comptent qu’à la fin (Daemon, Vhagar, trésor, réduit). Rhaenyra tuée ou prise coûte 10 points aux Noirs et arrête la partie.' + NL + NL;
}
function plisDitsAuSouverain(siege, camp, tour) {
  try {
    const plis = lireVue('ville', camp)?.plis; if (!plis) return '';
    const NL = String.fromCharCode(10), L = [];
    const miens = (plis.envoyes || []).filter((p) => !p.siege || p.siege === siege);
    const partis = miens.filter((p) => !/n'est pas parti/.test(p.etat || ''));
    for (const p of plis.recus || []) {
      const recu = p.recu_au_tour ?? 0, age = tour - recu, repondu = partis.some((e) => (e.parti_au_tour ?? -1) >= recu);
      if (age < 0 || age > 8 || (repondu && age > 0)) continue;
      L.push('PLI DE ' + String(p.de || "du chef d'en face").toUpperCase() + ', remis ' + (p.remis_a?.dit ? 'le ' + p.remis_a.dit + ' ' : '') + '(tour ' + recu + ') — son messager : ' + (p.messager || '?') + ' :',
        '  « ' + String(p.texte || '').replace(/\s+/g, ' ').trim() + ' »',
        age > 0 ? "  TU N'Y AS PAS RÉPONDU depuis " + age + ' tour' + (age > 1 ? 's' : '') + ". Celui qui l'a écrit peut lire ton silence comme un refus et agir. Réponds par \"pli\": \"…\" sur ta feuille, ou écris dans ton carnet que tu te tais exprès."
          : "  Tu viens de le recevoir : dis ce que tu en fais (répondre par \"pli\": \"…\" sur ta feuille, te taire exprès, retenir le messager). Un pli ne change rien par lui-même.");
    }
    for (const p of miens.filter((x) => tour - (x.parti_au_tour ?? 0) <= 8).slice(-3)) {
      const reponse = (plis.recus || []).some((r) => (r.parti_au_tour ?? -1) >= (p.arrivee_prevue ?? p.parti_au_tour ?? 0));
      L.push('TON PLI du tour ' + p.parti_au_tour + ' à ' + (p.vers || "au chef d'en face") + ' : ' + (p.etat || '?') + (p.arrivee_prevue ? ' (arrivée prévue au tour ' + p.arrivee_prevue + ')' : '') + '. '
        + (reponse ? "Il t'a écrit depuis (ci-dessus)." : /remis/.test(p.etat || '') ? "Pas de réponse à ce jour : « remis » veut dire que le cavalier l'a porté et qu'il est rentré, PAS que ton adversaire l'a lu ni qu'il refuse. Compte le temps d'une réponse (un tour pour l'écrire, puis la chevauchée) avant d'en conclure quoi que ce soit." : ''));
    }
    return L.length ? '---' + NL + "LES PLIS ÉCHANGÉS AVEC LE CAMP D'EN FACE (à lire avant tout le reste)" + NL + L.join(NL) + NL : '';
  } catch (e) { console.error('  IA : plis non dits à ' + siege + ' : ' + e.message); return ''; }
}
// Les signaux donnés, avec leur nom : « tour 12 « trois feux au port » ; tour 14 (signal général) ».
function signauxDonnesDits(camp) {
  return ((lireOuNul(REL_SIGNAUX) || {})[camp] || []).filter((x) => Number.isFinite(x?.tour)).sort((a, b) => a.tour - b.tour).slice(-10)
    .map((x) => 'tour ' + x.tour + (x.nom ? ' « ' + x.nom + ' »' : ' (signal général, sans nom)')).join(' ; ');
}
function signalDitAuSouverain(camp) {
  const t = toursDuSignal(camp);
  return String.fromCharCode(10) + (t.length
    ? "- Tes signaux déjà donnés dans cette partie : " + signauxDonnesDits(camp) + ". Chacun a bien été vu : le tour même, il a fait partir les ordres de ton camp qui l'attendaient (ceux qui attendaient CE signal-là, ou tous pour un signal général), et tes commandants savent lequel a été donné. Ne redonne pas le même pour la même action : un signal redonné chaque tour ne veut plus rien dire. Redonne-le seulement pour une action NOUVELLE, que tu as demandé d'attendre APRÈS ton dernier signal."
    : "- Tu n'as encore donné aucun signal dans cette partie.");
}
function signalDitAuCommandant(camp) {
  const t = toursDuSignal(camp);
  return "- LES SIGNAUX de ton souverain se voient de loin : tu sais toujours lesquels ont été donnés. " + (t.length
    ? "Ont été donnés : " + signauxDonnesDits(camp) + ". Si un ordre reçu te dit d'attendre un signal, regarde si c'est CELUI-LÀ (ou un signal général) qui a été donné le tour où cet ordre t'est parvenu ou après : alors le moment EST VENU, agis en « immédiatement », n'écris plus « au signal » pour cette action. Un signal qui porte un autre nom que le tien vaut pour une autre bataille : il ne te concerne pas. "
    : "Aucun n'a encore été donné. ")
    + "Un ordre que tu écris « au signal » n'attend qu'un signal À VENIR (ce tour compris) : tes troupes ne bougent pas tant qu'il n'est pas donné de nouveau. Si la lettre nomme ton signal, mets ce nom dans le `declencheur` (`{\"fait\":\"signal\",\"nom\":\"…\"}`).";
}
// LA DURÉE DU TOUR, EN HEURES, dite à ceux qui écrivent des ordres (souverains et commandants tenus par l'IA) : un tour
// d'approche vaut douze heures, et le livret compte tout par heure. Vide pour un tour d'une heure.
// L'HORLOGE DITE. Un chef ne sait pas l'heure à la minute, mais il sait si la nuit est longue ou courte. Sans cela les deux
// souverains ont attendu l'aube cinq tours « à une heure de là » : rien ne disait que la nuit compte dix heures.
function ligneHorloge(tour, heuresDuTour) {
  try {
    const h = lireOuNul('etat', 'verite.json')?.horloge;      // l'heure est publique : on ne lit que l'horloge
    if (!h?.heure) return '';
    const JOUR = 14, NUIT = 10, d = Math.max(1, heuresDuTour || 1), nuit = h.heure > JOUR;
    const reste = nuit ? 25 - h.heure : JOUR + 1 - h.heure;      // heures avant l'aube (de nuit) ou avant la nuit (de jour)
    const tours = Math.ceil(reste / d), auTour = Number.isFinite(tour) ? tour + tours : null;
    const ou = nuit ? (h.heure - JOUR) + 'e heure de la nuit, qui en compte ' + NUIT : h.heure + 'e heure du jour, qui en compte ' + JOUR;
    const quoi = nuit ? "L'AUBE vient" : 'LA NUIT tombe';
    return "L'HEURE QU'IL EST : jour " + h.jour + ', ' + ou + '. ' + quoi + ' dans ' + reste + ' heure' + (reste > 1 ? 's' : '')
      + (auTour ? ', soit au début du tour ' + auTour + (d > 1 ? '' : ' si les tours restent d\'une heure') : '') + '. '
      + (nuit ? 'Puis ' + JOUR + ' heures de jour.' : 'Puis ' + NUIT + ' heures de nuit.')
      + " Un ordre « à l'aube » ou « à la nuit » ne part qu'à ce moment-là : compte les tours qui t'en séparent avant de tout y remettre.";
  } catch { return ''; }
}
function consigneDuree() {
  try {
    const partie = lirePartie(), ech = partie.echelle_active || 'ville', P = partie.echelles?.[ech] || {};
    if (ech !== 'ville') return '';
    const A = lireOuNul('echelles', 'ville.json')?.phases?.assaut || {};
    const h = P.phase === 'approche' ? 12 : P.phase === 'assaut' ? Number(P.duree_tour_heures) || ((P.tour || 1) >= (A.duree_des_le_tour || 1) ? Number(A.duree_tour_heures) || 1 : 1) : 0;
    const NL = String.fromCharCode(10), horlogeDite = ligneHorloge(Number(P.tour) || null, h);
    if (!(h > 1)) return horlogeDite ? NL + '---' + NL + horlogeDite + NL : '';
    const debut = Number(lireOuNul('etat', 'verite.json')?.horloge?.heure) || null, JOUR = 14;
    let ciel = '';
    if (debut) {
      const heures = Array.from({ length: h }, (_, i) => ((debut - 1 + i) % 24) + 1), nuit = heures.map((x) => x > JOUR);
      const n = nuit.filter(Boolean).length;
      ciel = n === 0 ? ' Tout le tour se joue de jour.' : n === h ? ' Tout le tour se joue de nuit.'
        : ` ${nuit[0] ? "L'aube vient" : 'La nuit tombe'} après l'heure ${nuit.findIndex((x) => x !== nuit[0])} de ce tour : ${n} heure(s) de nuit sur ${h} (de nuit on voit et on tire moins loin, et une surprise est possible).`;
    }
    return NL + '---' + NL + `LE TEMPS SE COMPTE EN HEURES. Ce tour dure ${h} heures.${ciel}` + NL + (horlogeDite ? horlogeDite + NL : '')
      + `- Ce que le livret compte « par tour » se compte par heure : deux pions par quai, une frappe de bélier sur une porte, une action lourde de dragon, la fatigue. En ${h} heures, cela se joue ${h} fois.` + NL
      + '- Quand tu écris « à la deuxième heure », « dès la quatrième heure », c\'est une heure de CE tour, comptée depuis son début. Ne raisonne pas comme si le tour ne durait qu\'une heure : dis ce qui doit être fait d\'ici la fin de ces heures, et dans quel ordre.' + NL;
  } catch { return ''; }
}

function consigneCommandant(v, siege, perso = null) {
  const recus = (v.ordres_recus || []).map((o, i, a) => messagesCmd.ligneRecue(o, v.tour, i === a.length - 1));      // les nouvelles des autres batailles : celles du dernier porteur seulement
  // L'ÂGE DE LA LETTRE ET LE TEMPS QU'IL FAIT : un commandant suivait une lettre de la veille (« avant que la brume se
  // lève ») sans savoir que la brume était levée. On lui dit de quand date sa lettre et ce qu'est le ciel à présent.
  let present = '';
  try {
    const dernier = (v.ordres_recus || []).at(-1);
    const ecritAu = dernier ? Number(dernier.par === 'voix' ? dernier.recu_au_tour : dernier.parti_au_tour ?? dernier.recu_au_tour) : NaN;
    const age = Number.isFinite(ecritAu) && Number.isFinite(Number(v.tour)) ? Number(v.tour) - ecritAu : null;
    const temps = meteoPublique(lireOuNul('etat', 'verite.json'))?.texte || '';
    const lignes = [];
    if (temps) lignes.push(`- LE TEMPS QU'IL FAIT À PRÉSENT, au début de ce tour : ${temps}`);
    if (age != null && age >= 1) lignes.push(`- TA DERNIÈRE LETTRE A ÉTÉ ÉCRITE IL Y A ${age} TOUR${age > 1 ? 'S' : ''} (au tour ${ecritAu} ; nous sommes au tour ${v.tour}). Ce qu'elle dit de l'heure, du temps et de l'ennemi était vrai quand ton souverain l'a écrite, pas forcément maintenant. Avant d'écrire, relis-la phrase par phrase contre ce que tu as sous les yeux : une condition qu'elle suppose (« avant que la brume se lève », « de nuit », « tant que la porte est faible ») tient-elle encore ? Si elle ne tient plus, ne la recopie pas dans tes ordres : sers ce que la lettre VOULAIT avec les conditions d'aujourd'hui, et dis dans ton rapport ce qui a changé.`);
    present = lignes.join('\n');
  } catch { present = ''; }
  return [
    '', '---',
    `TON RÔLE A CHANGÉ : TU ES ${String(perso?.nom || v.bataille.chef).toUpperCase()}, QUI COMMANDE « ${v.bataille.nom} » POUR ${String(v.souverain?.nom || 'ton souverain').toUpperCase()}.`,
    "Tu n'es pas le chef du camp et tu ne vois pas la carte entière. Ta vue (`etat/vue-" + v.camp + ".json`) ne contient QUE ta bataille : tes troupes telles qu'elles sont, ce qu'elles voient de l'ennemi, et les ordres que ton souverain t'a fait parvenir. Seule exception matérielle : le champ `passagers` de chacun de tes navires donne l'identifiant, le nom, le type ou équipement, l'effectif et la bataille de rattachement des troupes amies physiquement à bord ; il ne révèle ni leurs observations ni leurs ordres, et ne les place pas sous tes ordres. Des autres batailles et de ce que ton souverain voit ailleurs, tu ne sais que ce que le porteur de sa dernière lettre t'en a dit (plus bas, s'il t'en a dit quelque chose) : c'est daté de son départ, n'invente rien de plus.",
    "Ton dernier rapport de bataille et les états de tes troupes sont déjà dans ta vue locale, sous `rapport` et `forces`. N'ouvre pas les fichiers `etat/batailles/dit-*.json` du dépôt principal ni un chemin absolu pour les retrouver : utilise `etat/vue-" + v.camp + ".json` ou sa copie locale `etat/batailles/vue-" + v.camp + "-" + v.bataille.id + ".json`.",
    `Tes troupes : ${v.forces.map((f) => `${f.nom} [${f.id}]`).join(' ; ')}. Tu ne donnes d'ordres qu'à elles.`,
    recus.length ? 'Les derniers ordres reçus de ton souverain (le plus récent en dernier) :' : "Tu n'as reçu aucun ordre de ton souverain pour l'instant.", ...recus,
    ...(present ? [present] : []),
    "- Le dernier ordre reçu reste ta mission tant qu'il n'est pas accompli : traduis-le en ordres pour tes troupes (qui tire, qui monte, qui reste en réserve), tour après tour, sans attendre qu'on te le redise. MAIS TU ES SUR PLACE ET TON SOUVERAIN NE L'EST PAS : si ce que tu as sous les yeux a dépassé l'ordre (l'ennemi visé n'est plus là, la porte est déjà tombée, l'ordre te mène à ta perte pour rien, une meilleure prise s'offre), sers ce que ton souverain VOULAIT plutôt que ce qu'il a écrit, et dis-le dans ton rapport : ce que tu as vu, ce que tu as fait à la place, pourquoi.",
    messagesCmd.CONSIGNE_COMMANDANT,
    signalDitAuCommandant(v.camp),
    "- Sans ordre, ou l'ordre accompli, ou face à ce que ton souverain ne pouvait pas prévoir (une porte qui cède, un ennemi qui débouche, tes troupes à bout) : IMPROVISE comme un capitaine d'expérience. Si ta mission est offensive et que l'objectif reste accessible, attaque ou rapproche réellement ta bataille chaque tour ; ne remplace pas l'assaut par une préparation répétée, sauf ordre explicite ou nécessité concrète. Un tir ennemi ou un risque ordinaire ne suffit pas à suspendre l'effort. Après un assaut repoussé, regroupe les troupes qui en ont réellement besoin puis reprends dès qu'elles peuvent agir. Saisis ce qui s'offre devant toi, replie-toi si tu vas être détruit. L'initiative est à toi : poursuis un ennemi qui cède, prends une porte, un pont ou un passage laissé ouvert à ta portée, porte secours à un voisin ami que tu vois en difficulté, change de position si la tienne ne sert plus à rien. Une seule borne : reste dans ton coin de la bataille, ne pars pas en ouvrir une autre à l'autre bout de la ville.",
    "- Un ordre de ton souverain peut être en route sans que tu le saches. S'il arrive pendant le tour, l'arbitre l'applique et il prime sur ce que tu as écrit : c'est normal.",
    v.bataille.ordre_de_bataille === false
      ? "- Donne des ordres directs à tes pions (champ `unite`)."
      : `- Pour agir ensemble, donne UN ordre de bataille : \`{ "bataille": "${v.bataille.id}", "verbe": …, "lieu": …, "but": …, "roles": "…", "suite": {…}, "arret": "…" }\`. Un ordre direct à l'une de tes troupes (champ \`unite\`) reste permis pour une exception. ATTENTION : hors d'une enceinte close (le château), l'ordre de bataille porte TOUTES tes troupes au \`lieu\` de l'ordre, quoi que disent tes \`roles\` — bagages, réserve et machines comprises, au pied du mur si c'est là que tu assailles. Les \`roles\` disent à l'arbitre qui fait quoi une fois sur place ; ils ne laissent personne en arrière. Pour garder une réserve, tenir le train loin des coups ou poster une troupe ailleurs, donne à CETTE troupe un ordre direct (champ \`unite\`, avec son propre \`lieu\`) en plus de l'ordre de bataille : l'ordre direct l'emporte pour elle.`,
    "- Dans le but de chaque ordre, dis en quelques mots si tu exécutes l'ordre reçu ou si tu improvises, et pourquoi.",
    "- Ton carnet (`ia/carnet-" + v.camp + ".md`) est à toi seul : notes-y ce que tu veux te rappeler au tour suivant.",
  ].join('\n');
}
async function jouerCommandants({ siege, ech, tour }, vues, surDepart) {
  const lanceur = lireJson('lanceur.json'), partie = lirePartie(), camp = partie.sieges[siege].camp, ctx = contexte(ech), cfg = ctx.cfg;
  const veriteCourante = lireJson('etat', 'verite.json'), ventCourant = ventDe(veriteCourante), tempsPublic = meteoPublique(veriteCourante);
  const gabaritAu = (tourDit) => fs.readFileSync(abs('prompts', 'ia-adverse.md'), 'utf8')
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{tour}}', tourDit)
    .replaceAll('{{rendre}}', "écris-la dans le fichier `feuille.json`, à la racine de ton dossier de travail : un objet JSON `{ \"ordres\": [ … ] }`")
    + `\n\n---\nTon dossier de travail ne contient que ce que tu as le droit de lire. Échelle : ${ech}.\n`;
  const gabarit = gabaritAu(String(tour));
  console.log(`  IA : ${siege} joue le tour ${tour} par commandants : ${vues.map((v) => v.bataille.id).join(', ')}`);
  let premier = true;
  const reac = cfg.commandants?.reaction_immediate === true;
  const rendus = await Promise.allSettled(vues.map(async (v) => {
    const navires = (v.forces || []).filter((f) => categorieDe(ctx, f.type) === 'navires');
    if (navires.length) v = { ...v, conditions_navigation: {
      date: { ...veriteCourante.horloge },
      vent: tempsPublic?.vent?.texte || texteVent(ventCourant),
      navires: navires.map((f) => {
        const rame = Number(ctx.ficheDe?.[f.type]?.vitesse_kmh?.rame) || 0;
        return { id: f.id, nom: f.nom, type: f.type, consequence: ventCourant.force <= 0
          ? rame > 0 ? `calme plat ; mobile à la rame (${rame} km/h)` : 'calme plat ; immobile, sans vent ni rames'
          : `vent actuel ; vitesse à la voile variable selon le cap${rame > 0 ? `, rame ${rame} km/h` : ', sans propulsion à la rame'}` };
      }),
    } };
    const voix = reac ? messagesDeVoix(ech, camp, v.bataille.id) : [];
    // une lettre à cheval remise dans le tour porte `minutes` : les ordres du commandant ne partent qu'à cette minute
    const parvient = voix.length && voix.every((m) => m.minutes > 0) ? Math.max(...voix.map((m) => m.minutes)) : 0;
    if (voix.length) v = { ...v, ordres_recus: [...(v.ordres_recus || []), ...voix.map(({ minutes, ...m }) => ({ recu_au_tour: tour, parti_au_tour: tour, par: minutes > 0 ? 'cavalier' : 'voix', ...(minutes > 0 ? { arrive_min: minutes } : {}), texte: texteDuMessage(m, ' — '), ordre: { message: m } }))] };
    const cle = crypto.createHash('sha1').update(JSON.stringify([tour, v.ordres_recus || []])).digest('hex'), dejaRendu = reac ? lireOuNul(relRendu(camp, v.bataille.id)) : null;
    const noter = (ordres, rapport) => { if (reac) ecrireJson(relRendu(camp, v.bataille.id), { tour, dernier: cle, a_message: voix.length > 0, rendus: { ...(dejaRendu?.tour === tour ? dejaRendu.rendus : {}), [cle]: { ordres, rapport: rapport || null } } }); };
    if (dejaRendu?.tour === tour && dejaRendu.rendus?.[cle]) {      // son courrier n'a pas changé : sa feuille tient, on ne le dérange pas
      const r = dejaRendu.rendus[cle];
      if (r.rapport) rapportsCav.poser(camp, v.bataille.id, tour, r.rapport);
      noter(r.ordres, r.rapport);
      return r.ordres;
    }
    const id = v.bataille.id, perso = cmdNommes.pour(camp, id), dossierStable = path.join(ATELIER, perso ? `cmd-${perso.id}` : `bac-${siege}-${id}`), carnet = path.join('ia', 'commandants', `${camp}-${id}.md`);      // un commandant nommé garde le MÊME dossier : sa session s'y reprend
    let bac = dossierStable;
    try { fs.rmSync(bac, { recursive: true, force: true }); }
    catch (e) {
      if (!['EPERM', 'EBUSY'].includes(e.code)) throw e;
      bac = path.join(ATELIER, `bac-${siege}-${id}-t${tour}-${crypto.randomUUID().slice(0, 8)}`);
      console.log(`  IA : dossier de travail de ${perso?.nom || id} verrouillé (${e.code}) — nouveau dossier isolé pour le tour ${tour}`);
    }
    const copier = (rel, vers = rel) => { if (existe(rel)) { fs.mkdirSync(path.dirname(path.join(bac, vers)), { recursive: true }); fs.cpSync(abs(rel), path.join(bac, vers), { recursive: true }); } };
    copier('regles.json'); copier(path.join('echelles', `${ech}.json`));
    for (const f of Object.values(cfg.fichiers)) copier(f);
    copier('donnees/relief-ville.json'); copier('regles/livret.md');
    fs.mkdirSync(path.join(bac, 'etat'), { recursive: true }); fs.mkdirSync(path.join(bac, 'ia'), { recursive: true });
    fs.writeFileSync(path.join(bac, 'etat', `vue-${camp}.json`), JSON.stringify(v, null, 1));
    // Garder aussi le chemin canonique attendu par les anciens outils et les reprises de session.
    fs.mkdirSync(path.join(bac, 'etat', 'batailles'), { recursive: true });
    fs.writeFileSync(path.join(bac, 'etat', 'batailles', `vue-${camp}-${id}.json`), JSON.stringify(v, null, 1));
    { const idsCmd = new Set((v.forces || []).map((x) => x.id));
      aidesIA.ecrireAides(bac, path.join('etat', `vue-${camp}.json`), { types: lireOuNul('donnees', 'types-pions.json'), memoire: path.join(ATELIER, 'vues-d-avant'), cle: perso ? `cmd-${perso.id}` : path.basename(bac), feuille: ordresDAvant(ech, tour, siege, idsCmd, id), notes: notesDeLHorloge(Number(tour) - 1, idsCmd), tourOrdres: tour, margePorteeM: ech === 'ville' ? 40 : 0 }); }
    copier(carnet, path.join('ia', `carnet-${camp}.md`));
    const depart = premier ? surDepart : undefined; premier = false;
    // les commandants ne rendent que des verbes du catalogue (outils/verbes-commandant.mjs) : c'est ce qui laisse le moteur exécuter sans arbitre
    const typeDe = new Map(v.forces.map((f) => [f.id, f.type])), cheminBac = { projet: PROJET, bac: bac.replaceAll('\\', '/') };
    const catDe = (o) => categorieDe(ctx, typeDe.get(o?.unite?.id ?? o?.unite) ?? typeDe.get(v.bataille.avec) ?? v.forces[0]?.type);
    const strict = cfg.commandants?.verbes_libres !== true;
    // UN COMMANDANT NOMMÉ est une session reprise : toutes les consignes au début de la partie (et tous les huit tours, au
    // cas où sa mémoire aurait été resserrée), un rappel sinon. Ses leçons sont les siennes, dans son portrait.
    let ses = perso ? cmdNommes.session(perso, partie, id) : null;
    if (ses && tour % 8 === 0) ses.complet = true;
    const confCmd = lanceur.commandants || lanceur.ia;
    const confSes = !perso || (confCmd.arguments || []).includes('{session}') ? confCmd
      : { ...confCmd, arguments: (() => { const a = [...(confCmd.arguments || [])], i = a.indexOf('-p'); a.splice(i + 1, 0, '{reprise}', '{session}'); return a; })() };
    // UN COMMANDANT NOMMÉ : ses consignes fixes (les règles, son portrait et ses leçons, la forme du rapport, les ordres à
    // déclencheur) sont son PROMPT SYSTÈME ; le message du tour ne porte que son rôle du moment, ses lettres, le temps et ses verbes.
    const confSys = perso ? confAvecSysteme(confSes, false) : null;
    const systemeTexteCmd = gabaritAu(TOUR_DIT_AU_MESSAGE) + aidesIA.CONSIGNE + rapportsCav.consigne() + String.fromCharCode(10) + declencheurs.CONSIGNE;
    const texteSystemeNomme = gabaritAu(TOUR_DIT_AU_MESSAGE) + cmdNommes.portrait(perso, v.bataille) + aidesIA.CONSIGNE + rapportsCav.consigne() + String.fromCharCode(10) + declencheurs.CONSIGNE;
    const sysC = confSys ? ecrireSysteme(path.basename(bac), texteSystemeNomme) : null;
    const systemeCodexCmd = (lireOuNul('lanceur.json') || {}).fournisseur === 'codex'
      ? ecrireSysteme(path.basename(bac), perso ? texteSystemeNomme : systemeTexteCmd)
      : null;
    const rappelC = 'Ton dossier de travail a été refait pour ce tour : lis etat/changements.md et etat/portees.md si ces aides sont présentes, puis ta vue de bataille et son champ rapport. Leur absence ne bloque pas ton travail. Rends ta feuille dans feuille.json, à la racine du dossier : un objet JSON { "ordres": [ … ] }, avec ton rapport.' + String.fromCharCode(10);
    const enTete = () => !perso ? gabarit : !sysC ? (ses.complet ? gabarit + cmdNommes.portrait(perso, v.bataille) : 'TOUR ' + tour + '. Tu es toujours ' + perso.nom + ', à la tête de « ' + v.bataille.nom + ' ». Les règles du jeu et la forme de la feuille données au début de cette partie tiennent toujours. ' + rappelC)
      : 'TOUR ' + deux(tour) + '. Tu es ' + (ses.complet ? '' : 'toujours ') + perso.nom + ', à la tête de « ' + v.bataille.nom + ' ». ' + (ses.complet ? 'NOUVELLE PARTIE ou nouvelle bataille : ce que ta mémoire garde des précédentes ne vaut que comme expérience. ' : '') + 'Tes consignes (les règles, ton portrait, la forme de la feuille et du rapport) sont dans ton prompt système et tiennent. ' + rappelC;
    const fichierFeuille = path.join(bac, 'feuille.json');
    let derniereSuite = '';
    const estErreurFichierTransitoire = (e) => ['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES', 'EIO', 'ENOENT'].includes(e?.code)
      || /(?:UNKNOWN|EBUSY|EPERM|EACCES|EIO):|unknown error,\s*open|ENOENT: no such file or directory,\s*open/i.test(String(e?.message || e));
    const lancerCmd = async (suite, depart) => {
      derniereSuite = suite;
      const marquer = () => ({ ...cheminBac, ...(perso ? { session: ses.id, reprise: ses.reprise } : {}), ...((sysC || systemeCodexCmd) ? { systeme: sysC || systemeCodexCmd } : {}) });
      const envoyer = async (ajout = '', debut = depart) => lancer(confSys || confSes, enTete() + consigneC + suite + ajout, bac, marquer(), debut);
      try { await envoyer(); }
      catch (e) {
        if (estErreurFichierTransitoire(e)) {
          console.log(`  IA : accès fichier transitoire chez ${perso?.nom || id} (${String(e.message).slice(0, 100)}) — relance ciblée`);
          if (perso) {
            // Une session nommée peut conserver le chemin absolu qui vient d'échouer et le rouvrir malgré la consigne.
            // Repartir tout de suite sur un fil propre évite une seconde tentative avec le même contexte fautif.
            cmdNommes.oublierSession(perso);
            ses = { ...cmdNommes.session(perso, partie, id), complet: true };
          }
          await new Promise((resolve) => setTimeout(resolve, 180));
          try {
            await envoyer('\n\n---\nLa tentative précédente a rencontré une erreur temporaire d’accès à un fichier. Ne rouvre aucun chemin absolu du dépôt principal : ta vue locale `etat/vue-' + camp + '.json` contient déjà les informations de ta bataille et son champ `rapport`. Reprends ta décision depuis cette vue et rends la feuille complète dans `feuille.json`.');
          } catch (relance) {
            if (!perso || !estErreurFichierTransitoire(relance)) throw relance;
            console.log(`  IA : l’accès fichier échoue encore chez ${perso.nom} (${String(relance.message).slice(0, 100)}) — session neuve pour cette bataille`);
            cmdNommes.oublierSession(perso);
            ses = { ...cmdNommes.session(perso, partie, id), complet: true };
            await envoyer('\n\n---\nTa session précédente est abandonnée après plusieurs erreurs d’accès fichier. Cette session repart avec le dossier et la vue du tour présents ici. N’ouvre aucun chemin absolu ni fichier `etat/batailles/dit-*.json` du dépôt principal : lis le champ `rapport` de ta vue locale, puis rends la feuille complète dans `feuille.json`.');
          }
        } else {
          if (!perso || ses.neuve) throw e;      // une session reprise qui ne répond plus : on en ouvre une neuve, avec tout
          console.log(`  IA : la session de ${perso.nom} ne se reprend pas (${String(e.message).slice(0, 100)}) — session neuve`);
          cmdNommes.oublierSession(perso); ses = { ...cmdNommes.session(perso, partie, id), complet: true };
          await envoyer();
        }
      }
      if (perso) { cmdNommes.noter(perso, { session: ses, partie, camp, bataille: id, bataille_nom: v.bataille.nom, tour }); ses = { id: ses.id, reprise: '--resume', neuve: false, complet: false }; }
    };
    const lireFeuille = async () => {
      try { return JSON.parse(fs.readFileSync(fichierFeuille, 'utf8')); }
      catch (e) {
        if (!estErreurFichierTransitoire(e)) throw e;
        console.log(`  IA : feuille momentanément indisponible chez ${perso?.nom || id} (${String(e.message).slice(0, 100)}) — nouvelle demande`);
        await new Promise((resolve) => setTimeout(resolve, 180));
        await lancerCmd(derniereSuite + '\n\n---\nTon fichier `feuille.json` n’est pas lisible après la tentative précédente. Reprends les décisions de ta vue locale `etat/vue-' + camp + '.json` — sans ouvrir de chemin absolu du dépôt principal — et écris à nouveau la feuille JSON complète à la racine de ton dossier.');
        return JSON.parse(fs.readFileSync(fichierFeuille, 'utf8'));
      }
    };
    const consigneC = consigneCommandant(v, siege, perso) + (sysC ? '' : aidesIA.CONSIGNE) + consigneDuree() + (strict ? '\n' + verbesCmd.consigne(cfg, v.forces.map((f) => categorieDe(ctx, f.type))) : '') + (sysC ? '' : rapportsCav.consigne() + String.fromCharCode(10) + declencheurs.CONSIGNE) + (perso ? '' : consigneLecons(siege))
      + (parvient ? `\n- UN CAVALIER DE TON SOUVERAIN T'ATTEINT À LA MINUTE ${parvient} DE CE TOUR, avec le message qui est le dernier de la liste ci-dessus. Les ordres que tu écris maintenant sont ceux que tu donnes EN LE RECEVANT : ils ne partent qu'à cette minute. Jusque-là ta bataille reste comme elle est et ne sait rien de ce message ; ne compte donc que sur le temps qui reste au tour après la minute ${parvient}. Dans ta lettre de rapport, en prose libre ou dans le champ facultatif \`intention\`, dis ce que tu fais de ce message ; si tu ne peux pas l'exécuter tel quel, explique pourquoi et ce que tu fais à la place.`
        : voix.length ? "\n- UN MESSAGE DE TON SOUVERAIN VIENT DE T'ÊTRE DIT DE VIVE VOIX, CE TOUR MÊME (le dernier de la liste ci-dessus). Tes ordres de ce tour en tiennent compte dès maintenant. Dans ta lettre de rapport, en prose libre ou dans le champ facultatif `intention`, dis ce que tu fais de ce message ; si tu ne peux pas l'exécuter tel quel, explique pourquoi et ce que tu fais à la place." : '');
    const ptsC = [...(v.forces || []), ...(v.observations || [])].map((o) => [o.x, o.y]);
    for (const r of v.ordres_recus || []) { const l = r?.ordre?.lieu || r?.ordre?.message?.lieu || r?.lieu; if (l?.x != null) ptsC.push([l.x, l.y]); }
    await lancerCmd(dossierEnMain(bac, { camp, points: ptsC }), depart);      // les commandants de bataille ont leur propre réglage (lanceur.json → « commandants »), sinon celui des IA
    let corps = await lireFeuille();
    const ordresDuCorps = (x) => Array.isArray(x) ? x : Array.isArray(x?.ordres) ? x.ordres : [];
    const problemeDuCorps = (x) => Array.isArray(x) ? '' : String(x?.probleme_technique || '');
    const accesSignale = (s) => /inaccessibl|absen[st]|illisible|permission denied|E(?:PERM|ACCES|NOENT)|failed to (?:read|open)|impossible (?:de )?(?:lire|ouvrir|acc[eé]der)/i.test(s);
    const vueLocale = path.join('etat', `vue-${camp}.json`);
    const vueAbsolue = path.join(bac, vueLocale);
    const ordresInitiaux = ordresDuCorps(corps), problemeInitial = problemeDuCorps(corps);
    if (v.forces?.length && ordresInitiaux.length === 0 && accesSignale(problemeInitial)) {
      let vueVerifiee = false;
      try {
        const locale = JSON.parse(fs.readFileSync(vueAbsolue, 'utf8'));
        const idsLocaux = new Set((locale.forces || []).map((f) => f?.id));
        vueVerifiee = locale.camp === camp && locale.tour === v.tour && locale.bataille?.id === v.bataille.id
          && Array.isArray(locale.forces) && locale.forces.length === v.forces.length && v.forces.every((f) => idsLocaux.has(f.id));
      } catch { /* vue absente ou illisible dans le bac : le rendu reste un blocage technique */ }
      if (!vueVerifiee) {
        signalerProblemeTechnique(camp, tour, `Commandant ${perso?.nom || v.bataille.chef} — ${v.bataille.nom}`, problemeInitial);
        throw new Error(`Rendu vide avec dossier déclaré inaccessible : vue locale absente, illisible ou étrangère à la bataille (${vueLocale.replaceAll(path.sep, '/')}).`);
      }
      const cheminVue = vueLocale.replaceAll(path.sep, '/');
      console.log(`  IA : rendu vide et blocage d'accès déclaré chez ${perso?.nom || id} — vue locale vérifiée, une relecture ciblée demandée`);
      try {
        await lancerCmd(derniereSuite + `\n\n---\nLa table a vérifié que ta vue locale existe, se lit comme du JSON et correspond à ta bataille : relis précisément \`${cheminVue}\`, relatif à la racine de ton dossier. Tes troupes et le rapport reçu y figurent. Réévalue ton rendu à partir de cette vue. Une feuille sans ordre reste valable si c'est ton choix tactique ; aucune attaque ne t'est imposée. Ne conserve un \`probleme_technique\` que si tu ne peux réellement pas lire cette vue, et décris alors l'échec de lecture constaté. Rends la feuille complète dans \`feuille.json\`.`);
        corps = await lireFeuille();
      } catch (e) {
        signalerProblemeTechnique(camp, tour, `Commandant ${perso?.nom || v.bataille.chef} — ${v.bataille.nom}`, problemeInitial);
        throw new Error(`Relecture ciblée de ${cheminVue} échouée après le rendu vide : ${String(e.message || e).slice(0, 220)}`);
      }
      if (ordresDuCorps(corps).length === 0 && accesSignale(problemeDuCorps(corps))) {
        signalerProblemeTechnique(camp, tour, `Commandant ${perso?.nom || v.bataille.chef} — ${v.bataille.nom}`, problemeDuCorps(corps));
        throw new Error(`Rendu toujours vide après relecture de ${cheminVue}, avec blocage d'accès confirmé : ${problemeDuCorps(corps).slice(0, 220)}`);
      }
    }
    signalerProblemeTechnique(camp, tour, `Commandant ${perso?.nom || v.bataille.chef} — ${v.bataille.nom}`, problemeDuCorps(corps));
    if (strict) {
      const lus = () => verbesCmd.verifier(Array.isArray(corps) ? corps : corps.ordres || [], cfg, catDe);
      let r = lus();
      if (r.hors.length) {      // une seule seconde demande : au-delà, la feuille part telle quelle et l'arbitre interprète
        console.log(`  IA : le commandant de ${id} a rendu ${r.hors.length} verbe(s) hors catalogue — feuille renvoyée une fois`);
        try { await lancerCmd(verbesCmd.correction(r.hors, cfg)); corps = await lireFeuille(); r = lus(); } catch (e) { console.log(`  IA : seconde demande au commandant de ${id} échouée (${String(e.message).slice(0, 120)})`); }
        if (r.hors.length) console.log(`  IA : il reste ${r.hors.length} verbe(s) hors catalogue chez le commandant de ${id} : l'arbitre les interprétera`);
      }
      if (Array.isArray(corps)) corps = r.ordres; else corps.ordres = r.ordres;
    }
    const miens = new Set(v.forces.map((f) => f.id));
    // LE CONTRÔLE À LA REMISE : ce que la table sait déjà qui ne s'exécutera pas, dit au commandant dans le tour (avantRemise)
    { const garde = (o) => ((o?.bataille?.id ?? o?.bataille) === id && v.bataille.ordre_de_bataille !== false) || miens.has(o?.unite?.id ?? o?.unite) || miens.has(o?.reorganisation?.troupe?.id ?? o?.reorganisation?.troupe);
      const lus = () => (Array.isArray(corps) ? corps : corps.ordres || []).filter(garde), sansEffet = avantRemise(siege, ech, { ordres: lus() }, v.forces);
      if (sansEffet.length) {
        console.log(`  IA : la feuille du commandant de ${id} porte ${sansEffet.length} ordre(s) sans effet ou refusé(s) — renvoyée une fois`);
        const avant = corps;
        try {
          await lancerCmd(texteRemise(sansEffet)); corps = await lireFeuille();
          if (strict) { const r2 = verbesCmd.verifier(Array.isArray(corps) ? corps : corps.ordres || [], cfg, catDe); if (Array.isArray(corps)) corps = r2.ordres; else corps.ordres = r2.ordres; }
        } catch (e) { corps = avant; console.log(`  IA : relecture du commandant de ${id} manquée (${String(e.message).slice(0, 120)}) — sa première feuille est gardée`); }
      } }
    const ordres = (Array.isArray(corps) ? corps : corps.ordres || []).filter((o) => ((o?.bataille?.id ?? o?.bataille) === id && v.bataille.ordre_de_bataille !== false) || miens.has(o?.unite?.id ?? o?.unite) || miens.has(o?.reorganisation?.troupe?.id ?? o?.reorganisation?.troupe));
    // Une feuille de commandants est composée de plusieurs auteurs. Valider chaque lot
    // avant la fusion permet de renvoyer le défaut à son auteur, sans perdre les autres
    // batailles si une troupe a changé de siège ou si son identifiant est périmé.
    let ordresValidables = ordres;
    let [codeValidation, erreurValidation] = composerFeuille(siege, ech, { ordres: ordresValidables, tour });
    if (codeValidation !== 200) {
      const consigneCorrection = (erreur) => `\n\n---\nLa table ne peut pas prendre ton lot tel quel : ${erreur}. Corrige précisément cet ordre et rends la feuille complète dans feuille.json. Tes troupes autorisées dans cette bataille sont : ${v.forces.map((f) => `${f.nom} [${f.id}]`).join(' ; ') || '(aucune)'}. N'emploie aucun autre identifiant. Si l'ordre visait une bataille dont le chef n'est plus dans cette liste, remplace-le par un ordre direct à une troupe autorisée, ou retire cet ordre. Conserve tous les autres ordres valides et ne refais pas ton plan.`;
      console.log(`  IA : lot du commandant de ${id} invalide (${erreurValidation.erreur}) — correction ciblée demandée`);
      try {
        await lancerCmd(consigneCorrection(erreurValidation.erreur));
        const corrige = await lireFeuille();
        let candidats = Array.isArray(corrige) ? corrige : corrige.ordres || [];
        if (strict) candidats = verbesCmd.verifier(candidats, cfg, catDe).ordres;
        candidats = candidats.filter((o) => ((o?.bataille?.id ?? o?.bataille) === id && v.bataille.ordre_de_bataille !== false) || miens.has(o?.unite?.id ?? o?.unite) || miens.has(o?.reorganisation?.troupe?.id ?? o?.reorganisation?.troupe));
        [codeValidation, erreurValidation] = composerFeuille(siege, ech, { ordres: candidats, tour });
        if (codeValidation === 200) ordresValidables = candidats;
        else console.log(`  IA : correction du commandant de ${id} encore invalide (${erreurValidation.erreur}) — conservation des seuls ordres composables`);
      } catch (e) { console.log(`  IA : correction du commandant de ${id} échouée (${String(e.message).slice(0, 120)}) — conservation des seuls ordres composables`); }
      if (codeValidation !== 200) {
        ordresValidables = [];
        for (const candidat of ordres) {
          const essai = [...ordresValidables, candidat];
          if (composerFeuille(siege, ech, { ordres: essai, tour })[0] === 200) ordresValidables = essai;
          else console.log(`  IA : ordre écarté chez ${id}, toujours invalide après correction (${erreurValidation.erreur})`);
        }
      }
    }
    ordresValidables = ordresValidables.map((o) => ({ ...o }));
    ordres.length = 0; ordres.push(...ordresValidables);
    if (parvient) for (const o of ordres) o.parvient_min = parvient;
    const c = path.join(bac, 'ia', `carnet-${camp}.md`);
    if (fs.existsSync(c)) { fs.mkdirSync(abs('ia', 'commandants'), { recursive: true }); fs.copyFileSync(c, abs(carnet)); }
    // ce qu'il confie à son cavalier (outils/rapports.mjs) : son rapport, ET les ordres qu'il vient de donner — son souverain ne les apprend que par là
    const enClair = ordres.map((o) => [o.bataille ? 'toute la bataille' : (o.unite?.nom || o.unite?.id || o.unite || ''), o.verbe?.libelle || o.verbe?.id || '', o.lieu?.texte || o.lieu?.secteur?.nom || '', o.but ? '— ' + o.but : ''].filter(Boolean).join(' ').trim()).filter(Boolean);
    const rapportC = Array.isArray(corps) ? null : corps.rapport;
    const confie = enClair.length ? { ...(typeof rapportC === 'string' ? { texte: rapportC } : rapportC || {}), ordres: enClair } : rapportC;
    if (confie) rapportsCav.poser(camp, id, tour, confie);
    noter(ordres, confie);
    return ordres;
  }));
  // Un seul ordre par bataille et par tour : si un commandant en a écrit deux (un pour maintenant, un qui attend), la table
  // garde le DERNIER (celui qu'il a écrit en se ravisant) au lieu de refuser la feuille de tout le camp. Vaut aussi pour une feuille reprise du cache.
  const batDe = (o) => (o?.bataille && !o.reorganisation ? (o.bataille.id ?? o.bataille) : null);
  const dernierParBataille = (liste) => liste.filter((o, n) => { const b = batDe(o); if (b == null || !liste.some((x, m) => m > n && batDe(x) === b)) return true; console.log(`  IA : la bataille ${b} a reçu deux ordres sur la même feuille, le dernier est gardé`); return false; });
  const echecs = rendus.flatMap((r, i) => r.status === 'rejected' ? [{ bataille: vues[i].bataille.id, erreur: String(r.reason?.message || r.reason).slice(0, 240) }] : []);
  if (echecs.length) {
    const detail = echecs.map((e) => `${e.bataille}: ${e.erreur}`).join(' | ');
    console.error(`  IA : feuille de ${siege} incomplète au tour ${tour} ; aucun nouvel ordre n'est validé. Relancer les commandants ou décider explicitement de conserver les anciens ordres. ${detail}`);
    throw new Error(`Feuille de commandants incomplète (${echecs.length}/${vues.length} échec(s)) : ${detail}`);
  }
  // Une liste vide rendue sans erreur est un choix valide. Seuls les rejets techniques bloquent la feuille commune.
  const ordres = rendus.flatMap((r) => dernierParBataille(r.value));
  // la feuille commune du lieutenant : c'est elle que l'arbitre lit, et qu'une relance du serveur sait reprendre
  const commun = path.join(ATELIER, `bac-${siege}`);
  fs.mkdirSync(commun, { recursive: true });
  fs.writeFileSync(path.join(commun, 'feuille.json'), JSON.stringify({ ordres }, null, 1));
  const [code, rep] = enregistrerFeuille(siege, ech, { ordres, tour });
  if (code !== 200) throw new Error(`feuille des commandants refusée : ${rep.erreur}`);
  // LA MINUTE OÙ L'ORDRE PARVIENT : reportée sur la feuille enregistrée (la table la recompose et n'en garde pas ce champ) ;
  // l'horloge la lit comme le départ de l'ordre (outils/chronologie.mjs, outils/horloge.mjs).
  try {
    const cleDe = (o) => (batDe(o) != null ? 'b:' + batDe(o) : 'u:' + (o?.unite?.id ?? o?.unite));
    const min = new Map(ordres.filter((o) => o.parvient_min > 0).map((o) => [cleDe(o), o.parvient_min]));
    if (min.size) {
      const rel = relFeuille(ech, tour, siege), f = lireOuNul(rel);
      let n = 0;
      for (const o of f?.ordres || []) { const m = min.get(cleDe(o)); if (m) { o.parvient_min = m; n++; } }
      if (n) { ecrireJson(rel, f); console.log(`  commandants : ${n} ordre(s) de ${siege} ne partent qu'à l'arrivée du cavalier (${[...new Set(min.values())].join(', ')} min)`); }
    }
  } catch (e) { console.error(`  commandants : minute d'arrivée non reportée (${String(e.message).slice(0, 140)})`); }
}
// Un souverain tenu par l'IA, dans un camp qui commande par cavaliers (outils/souverain-ia.mjs) : même bac, même prompt,
// mais il rend des lettres à ses commandants et des ordres directs pour ce qui est hors bataille, pas des ordres par troupe.
// Les ordres directs du souverain IA (personnes, agents, dragons, ce qui n'est dans aucune bataille) : les verbes du
// catalogue, par sorte de pion. Un verbe du catalogue, le moteur sait souvent l'exécuter seul ; une phrase va à l'arbitre.
function consigneVerbesDirects(siege, ech) {
  try {
    const directs = souverainIA.directs(siege, ech);
    if (!directs.length) return '';
    const cfg = lireJson('echelles', `${ech}.json`), ctx = contexte(ech), NL = String.fromCharCode(10);
    const parCat = new Map();
    for (const f of directs) { const cat = categorieDe(ctx, f.type); if (!parCat.has(cat)) parCat.set(cat, []); parCat.get(cat).push(f.nom); }
    const lignes = [...parCat].map(([cat, noms]) => { const vs = [...verbesCmd.verbesDe(cfg, cat)]; return vs.length ? `  - ${cat} (${noms.slice(0, 6).join(', ')}${noms.length > 6 ? '…' : ''}) : ${vs.map(([id, lib]) => '`' + id + '` (' + lib + ')').join(', ')}` : null; }).filter(Boolean);
    if (!lignes.length) return '';
    return [
      '', 'LES VERBES DE TES ORDRES DIRECTS.',
      '- Dans un ordre direct, `verbe` est `{ "id": "<identifiant>" }`, pris dans la liste ci-dessous selon le pion. Un verbe de la liste est exécuté tout de suite par le moteur chaque fois que rien ne s’y oppose (rester, se mettre en sûreté, se cacher, fuir la ville par une sortie libre…) ; un verbe en phrases attend le jugement de l’arbitre, et c’est plus lent et moins sûr.',
      ...lignes,
      '- Tout ce que le verbe ne dit pas va en phrases dans `but`. N’écris un verbe libre que si rien dans la liste ne s’approche de ce que tu veux (une ruse, une négociation).',
    ].join(NL) + NL;
  } catch (e) { console.error(`  IA : verbes des ordres directs de ${siege} non dits : ${e.message}`); return ''; }
}
async function jouerSouverainIA({ siege, ech, tour }, surDepart) {
  const lanceur = lireJson('lanceur.json'), NL = String.fromCharCode(10);
  const { bac, camp } = remplirBac(siege, ech, tour);
  const nomS = lirePartie().sieges?.[siege]?.nom || siege;
  // LE FIXE (prompt système) : les règles, la forme de la feuille, le commandement par cavaliers, les signaux, les leçons.
  const cs = souverainIA.consigne(siege, ech), coupe = cs.indexOf('TA SITUATION DE COMMANDEMENT');
  const regleCav = coupe > 0 ? cs.slice(0, coupe) : '', situation = coupe > 0 ? cs.slice(coupe) : cs;
  const fixe = fs.readFileSync(abs('prompts', 'ia-adverse.md'), 'utf8')
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{tour}}', TOUR_DIT_AU_MESSAGE).replaceAll('{{rendre}}', souverainIA.RENDRE)
    + NL + NL + '---' + NL + 'Ton dossier de travail ne contient que ce que tu as le droit de lire, aux chemins du tableau ci-dessus. Échelle : ' + ech + '.' + NL
    + aidesIA.CONSIGNE + regleCav + CONSIGNE_SIGNAL_IA + NL + declencheurs.CONSIGNE + consigneLecons(siege)
    + [ '', '---', 'TU JOUES EN SESSION CONTINUE.',
      "Tu es la même personne d'un tour à l'autre : ce que tu as lu, pensé et ordonné aux tours d'avant est dans ta mémoire, plus haut dans cette conversation. Sers-t'en : tiens ton plan, relève ce que tes ordres ont donné, ne redécouvre pas la partie.",
      "À chaque tour un message te donne le numéro du tour, sa durée et ta situation de commandement. Ton dossier de travail est REFAIT à chaque tour : ta vue, les aides, tes feuilles et tes comptes rendus y sont à jour ; ce que tu as lu d'un fichier à un tour d'avant est périmé, relis-le.",
      "Ta mémoire peut être resserrée en cours de partie : ton carnet (redonné dans chaque message) reste ce qui ne se perd jamais. Tiens-le.", '' ].join(NL);
  // LE VARIABLE (message) : le tour, sa durée, la situation de commandement, les verbes de ses troupes, ses signaux, ses vols, son carnet.
  const registreReco = () => { try { const t = fs.readFileSync(path.join(bac, path.dirname(relVue(ech, camp)), 'reconnaissances.md'), 'utf8').trim(); return t ? NL + '---' + NL + t + NL : ''; } catch { return ''; } };      // remplirBac l'a écrit, s'il y a quelque chose d'ouvert
  const variable = () => NL + souffleurIO.consigne(RACINE, lirePartie(), siege, 'partie') + (ech === 'ville' ? scoreDitAuSouverain(camp) : '') + plisDitsAuSouverain(siege, camp, tour) + registreReco() + consigneDuree() + NL + '---' + NL + situation + consigneVerbesDirects(siege, ech) + signalDitAuSouverain(camp) + NL + (ech === 'ville' ? volServeur.consigneIA(siege) : '') + dossierEnMain(bac, { camp, tous: true });
  const conf = confAvecSysteme(lanceur.ia, true);
  if (!conf) {      // lanceur sans « -p » : comme avant, tout dans le message, sans session
    console.log('  IA : ' + siege + ' joue le tour ' + tour + ' en souverain, par lettres, dans ' + bac);
    const jouerTout = (suite = '', depart) => lancer(lanceur.ia, fixe.replaceAll(TOUR_DIT_AU_MESSAGE, String(tour)) + variable() + suite, bac, { projet: PROJET, bac: bac.replaceAll('\\', '/') }, depart);
    await jouerTout('', surDepart);
    await relireAvantRemise({ siege, ech }, bac, jouerTout);
    recueillirIA({ siege, ech, tour });
    return;
  }
  const systeme = ecrireSysteme('bac-' + siege, fixe);
  let ses = sessionSouverain(siege);
  console.log('  IA : ' + siege + ' joue le tour ' + tour + ' en souverain, par lettres, dans ' + bac + ' (session ' + (ses.neuve ? 'neuve' : 'reprise') + ', consignes en prompt système : ' + fixe.length + ' caractères)');
  const enTete = () => 'TOUR ' + deux(tour) + '. ' + (ses.neuve
    ? 'Tu es ' + nomS + '. Tes consignes sont dans ton prompt système. Ton dossier de travail est prêt : lis d’abord etat/changements.md et etat/portees.md, puis ta vue. Rends UNE feuille pour ce tour, puis arrête-toi.'
    : 'Tu es toujours ' + nomS + '. ' + (ses.nouvellePartie ? MOT_NOUVELLE_PARTIE : '') + 'Tes consignes (prompt système) tiennent. Ton dossier de travail a été refait pour ce tour : lis d’abord etat/changements.md (ce qui a changé depuis ta dernière feuille) et etat/portees.md, puis ce qu’il te faut de ta vue. Reprends ton plan là où tu l’as laissé. Rends UNE feuille pour ce tour, comme avant, puis arrête-toi.') + NL;
  const jouer = async (suite = '', depart) => {
    const marques = () => ({ projet: PROJET, bac: bac.replaceAll('\\', '/'), session: ses.id, reprise: ses.reprise, systeme });
    try { await lancer(conf, enTete() + variable() + suite, bac, marques(), depart); }
    catch (e) {
      if (ses.neuve) throw e;      // une session reprise qui ne répond plus : on en ouvre une neuve, avec son dossier et son carnet
      console.log('  IA : la session de ' + siege + ' ne se reprend pas (' + String(e.message).slice(0, 100) + ') — session neuve');
      oublierSessionSouverain(siege); ses = sessionSouverain(siege);
      await lancer(conf, enTete() + variable() + suite, bac, marques());
    }
    noterSessionSouverain(siege, ses, 'tour ' + tour);
    ses = { id: ses.id, reprise: '--resume', neuve: false, nouvellePartie: false };
  };
  await jouer('', surDepart);
  await relireAvantRemise({ siege, ech }, bac, jouer);      // le contrôle à la remise : une relecture, dans le tour (même session)
  recueillirIA({ siege, ech, tour });
}
const vuesDuPremierTour = {};      // tour → le calcul des vues lancé pour des capitaines sans vue (un seul pour les deux camps)
async function jouerIA({ siege, ech, tour }, surDepart) {
  const commandants = vuesDesCommandants(siege, ech);
  if (commandants) return jouerCommandants({ siege, ech, tour }, commandants, surDepart);
  // commandement par cavaliers (outils/souverain-ia.mjs). Des capitaines sans vue de bataille (le tour où leur camp bascule) ne
  // rendent rien : les batailles gardent leurs ordres. Un souverain tenu par l'IA écrit des lettres.
  if (souverainIA.capitainesSansVue(siege, ech, commandants)) {
    // AU PREMIER TOUR les vues de bataille n'existent pas encore : outils/vues.mjs ne les écrivait qu'après une
    // résolution. Les capitaines rendaient donc une feuille vide et aucune troupe ne bougeait de tout le tour, lettres
    // en main. On calcule les vues une fois (les deux camps partagent le même calcul), puis ils jouent comme aux autres tours.
    let cause;
    if (enCours?.quoi === 'mj') {
      cause = `le calcul des vues est différé pendant la résolution de l'arbitre (${enCours.ech ?? ech}, tour ${enCours.tour ?? '?'})`;
    } else {
      try {
        vuesDuPremierTour[tour] ||= lancerOutil('outils/vues.mjs', []);
        await vuesDuPremierTour[tour];
        const neuves = vuesDesCommandants(siege, ech);
        if (neuves) { console.log(`  IA : ${siege} n'avait pas de vue de bataille au tour ${tour} : vues calculées, les commandants jouent`); return jouerCommandants({ siege, ech, tour }, neuves, surDepart); }
        cause = `outils/vues.mjs a terminé, mais aucune vue de bataille exploitable n'est disponible pour ${siege}`;
      } catch (e) {
        cause = `échec du calcul des vues : ${String(e?.message || e).slice(0, 240)}`;
      }
    }
    throw new Error(`Vues des commandants indisponibles — siège ${siege}, échelle ${ech}, tour ${tour} : ${cause}. Aucune feuille vide n'a été validée. Relancer le calcul des vues ou demander une décision explicite à l'arbitre.`);
  }
  if (souverainIA.pourSiege(siege, ech)) return jouerSouverainIA({ siege, ech, tour }, surDepart);
  const lanceur = lireJson('lanceur.json');
  const { bac, camp } = remplirBac(siege, ech, tour);
  const prompt = fs.readFileSync(abs('prompts', 'ia-adverse.md'), 'utf8')
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{tour}}', String(tour))
    .replaceAll('{{rendre}}', "écris-la dans le fichier `feuille.json`, à la racine de ton dossier de travail : un objet JSON `{ \"ordres\": [ … ], \"probleme_technique\": null }`, chaque ordre avec `unite` (identifiant du pion), `verbe` (`{\"id\": …, \"libelle\": …}` ou un texte libre), `lieu` (`{\"x\": …, \"y\": …}`), `cible` facultative (`{\"genre\": \"observation\" | \"force\", \"id\": …, \"nom\": …}`), `quand`, `but`, `condition`. Si tu rencontres un blocage technique concret, remplace `null` par une explication courte ; sinon laisse `null`. La table vérifie les ordres et les enregistre à ta place.")
    + `\n\n---\nTon dossier de travail ne contient que ce que tu as le droit de lire, aux chemins du tableau ci-dessus. Échelle : ${ech}.\n` + aidesIA.CONSIGNE;
  console.log(`  IA : ${siege} joue le tour ${tour} dans ${bac}`);
  const jouer = (suite = '', depart) => lancer(lanceur.ia, prompt + consigneDuree() + consigneLimite(siege, ech) + consigneBatailles(siege, ech) + consigneLieutenant(siege, ech, tour) + String.fromCharCode(10) + declencheurs.CONSIGNE + (ech === 'ville' ? volServeur.consigneIA(siege) : '') + consigneLecons(siege) + dossierEnMain(bac, { camp, tous: true }) + suite, bac, { projet: PROJET, bac: bac.replaceAll('\\', '/') }, depart);
  await jouer('', surDepart);
  await relireAvantRemise({ siege, ech }, bac, jouer);      // le contrôle à la remise : une relecture, dans le tour
  recueillirIA({ siege, ech, tour });
}
// Lit la feuille que l'IA a laissée dans son bac et l'enregistre. `depuis` (une date) : n'accepter qu'une feuille
// écrite après, pour reprendre le travail d'une IA lancée avant une relance du serveur.
function recueillirIA({ siege, ech, tour }, depuis) {
  const bac = path.join(ATELIER, `bac-${siege}`), camp = lirePartie().sieges[siege].camp;
  const fichier = path.join(bac, 'feuille.json');
  if (depuis && !(fs.existsSync(fichier) && fs.statSync(fichier).mtimeMs > Date.parse(depuis))) throw new Error(`pas de feuille de ${siege} depuis ${depuis}`);
  let corps;
  try { corps = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { throw new Error(`l'IA de ${siege} n'a pas rendu de feuille.json lisible`); }
  signalerProblemeTechnique(camp, tour, `Souverain ${lirePartie().sieges[siege].nom || siege}`, corps?.probleme_technique);
  const pliDemande = typeof corps?.pli === 'string' ? corps.pli.trim() : typeof corps?.pli?.texte === 'string' ? corps.pli.texte.trim() : '';      // un pli au chef du camp d'en face (outils/cavaliers.mjs, plisDuTour)
  const volsDemandes = Array.isArray(corps?.vols) ? corps.vols : [];      // les vols de reconnaissance sur route toute faite (outils/vol-serveur.mjs, tracerPourIA)
  corps = souverainIA.feuille(siege, ech, corps);      // un souverain IA par cavaliers rend des lettres : mises au format commun (outils/souverain-ia.mjs)
  const [code, rep] = enregistrerFeuille(siege, ech, { ...corps, plis: pliDemande ? [{ texte: pliDemande }] : [], tour });
  if (code !== 200) throw new Error(`feuille de l'IA refusée : ${rep.erreur}`);
  if (pliDemande && rep.feuille?.plis?.length) console.log(`  IA : ${siege} envoie un pli au camp d'en face`);
  if (souverainIA.pourSiege(siege, ech)) { signalDeLIA(siege, ech, tour, nomsDeSignal(corps)); reagirAuxLettresIA(ech, siege, corps?.ordres); }
  if (ech === 'ville') {
    const lignesVols = volServeur.tracerPourIA(siege, volsDemandes);
    for (const ligne of lignesVols) console.log(`  IA : ${ligne}`);
    // les vols demandés sont INSCRITS dans la feuille enregistrée (« vols ») : la tribune et les relectures les y trouvent,
    // avec ce que la table en a fait (« suite » : tracé, ou refusé et pourquoi). Une demande, une ligne, dans l'ordre.
    if (volsDemandes.length) try {
      const fF = abs(relFeuille(ech, tour, siege)), jF = JSON.parse(fs.readFileSync(fF, 'utf8'));
      jF.vols = volsDemandes.slice(0, 6).map((d, i) => ({ dragon: String(d?.dragon ?? ''), route: String(d?.route ?? ''), altitude: d?.altitude === 'bas' ? 'bas' : 'haut', rompre_au_premier_tir: d?.rompre_au_premier_tir === true, suite: lignesVols[i] || null }));
      fs.writeFileSync(fF, JSON.stringify(jF, null, 1) + '\n');
    } catch (e) { console.log(`  IA : vols non inscrits dans la feuille de ${siege} : ${e.message}`); }
  }
  const carnet = path.join(bac, 'ia', `carnet-${camp}.md`);
  if (fs.existsSync(carnet)) { fs.mkdirSync(abs('ia'), { recursive: true }); fs.copyFileSync(carnet, abs('ia', `carnet-${camp}.md`)); }
}

// Le MJ garde une session pendant le tour, puis en ouvre une neuve au tour suivant.
function sessionMJ(tour) {
  const s = lireOuNul('mj', 'session.json');
  if (s && (tour == null || s.tour === tour)) return { ...s, reprise: '--resume' };
  const neuf = { id: crypto.randomUUID(), cree_le: new Date().toISOString(), ...(tour == null ? {} : { tour }) };
  ecrireJson(path.join('mj', 'session.json'), neuf);
  return { ...neuf, reprise: '--session-id', neuve: true };
}
function modeRPNarratifActif() {
  try { return JSON.parse(fs.readFileSync(abs('mise-en-place', 'v2', 'reglages-partie.json'), 'utf8')).mode_mj === 'rp'; }
  catch { return false; }
}
function promptMJActif() {
  return fs.readFileSync(abs('prompts', modeRPNarratifActif() ? 'mj-rp.md' : 'mj.md'), 'utf8');
}
function repereSuiviRPNarratif(ech, tour) {
  const partie = lireOuNul('partie.json') || {}, origine = partie.composition?.installee_le || partie.installee_le || partie.id || 'partie';
  const partieId = crypto.createHash('sha1').update(`${partie.id || ''}|${origine}`).digest('hex').slice(0, 10);
  return `<!-- suivi-rp:${partieId}-${String(ech || 'ville').replace(/[^a-z0-9_-]/gi, '')}-tour-${deux(tour)} -->`;
}
async function appelerMJ(message, surDepart, { tot = false, tour = null, etape = null, ech = null } = {}) {
  if (!tot && lectureTot.enCours) { try { await lectureTot.enCours; } catch { /* elle ne bloque jamais */ } }
  const lanceur = lireJson('lanceur.json');
  const s = sessionMJ(tour);
  const cwd = path.join(ATELIER, 'mj');
  fs.mkdirSync(cwd, { recursive: true });
  const entete = `DOSSIER DU PROJET : ${PROJET}\nTous les chemins de ce texte sont relatifs à ce dossier. Les dés se lancent par : node ${PROJET}/outils/de.mjs …\n\n`;
  const partieCourante = lireOuNul('partie.json') || {};
  const fixeMJ = promptMJActif().replaceAll('{{tour}}', TOUR_DIT_AU_MESSAGE)
    .replaceAll('{{repere_suivi_rp}}', tour == null ? '(aucun repère de suivi pour cet appel)' : repereSuiviRPNarratif(ech || partieCourante.echelle || 'ville', tour));
  const systeme = ecrireSysteme('arbitre-mj', fixeMJ);
  const confMJ = confAvecSysteme(lanceur.mj, true) || lanceur.mj;
  const debut = Date.now();
  const label = etape || (tot ? 'lecture anticipée' : progresMJ?.tour === tour ? progresMJ.en_arret ? `arrêt ${progresMJ.arrets}` : progresMJ.etape : 'appel MJ');
  if (progresMJ && progresMJ.tour === tour) progresMJ.appels = (progresMJ.appels || 0) + 1;
  const sortie = await lancer(confMJ, entete + message, cwd, { projet: PROJET, session: s.id, reprise: s.reprise, systeme }, surDepart);
  console.log(`  MJ${tour == null ? '' : ` tour ${tour}`}${progresMJ?.tour === tour ? ` appel ${progresMJ.appels}` : ''} — ${label} : ${Math.round((Date.now() - debut) / 1000)} s`);

  return sortie;
}
async function assurerSuiviRPNarratif({ ech, tour }, surDepart) {
  if (!modeRPNarratifActif()) return;
  const repere = repereSuiviRPNarratif(ech, tour), f = abs('mj', 'suivi-narratif-rp.md');
  let contenu = '';
  try { contenu = fs.readFileSync(f, 'utf8'); } catch { /* premier tour RP */ }
  if (contenu.includes(repere)) return;
  const prompt = [
    `SUIVI PRIVÉ RP MANQUANT — tour ${deux(tour)} (${ech}).`,
    `La résolution complète de ce tour est terminée, mais ${path.relative(RACINE, f).replaceAll('\\', '/')} ne porte pas encore son entrée. Écris-la maintenant en appliquant strictement la section « Suivi privé de la chronique — à chaque tour complet » de ton prompt.`,
    `Repère exact à inclure dans l'entrée : ${repere}`,
    'Lis la vérité actuelle, les deux feuilles d’ordres de ce tour, sa chronologie, les comptes rendus des camps et le suivi précédent. Ajoute une seule entrée pour ce tour. Ne relance aucun calcul, ne modifie aucun fichier du monde, aucune vérité, aucun rapport de camp ni partie.json. Ne réponds pas au joueur ; cette note reste privée.',
  ].join('\n\n');
  try {
    const sortie = await appelerMJ(prompt, surDepart, { tour, ech, etape: 'suivi narratif RP' });
    fs.mkdirSync(abs('mj'), { recursive: true });
    fs.appendFileSync(abs('mj', 'reponses.md'), `\n## Tour ${deux(tour)} (${ech}), suivi narratif RP — ${new Date().toISOString()}\n\n${sortie}\n`);
    contenu = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    if (!contenu.includes(repere)) console.error(`  suivi narratif RP : le tour ${tour} n'a pas été inscrit dans ${path.relative(RACINE, f)}`);
  } catch (e) { console.error(`  suivi narratif RP, tour ${tour} : ${e.message}`); }
}
// LA LECTURE DES ORDRES (éteinte par défaut : echelles/ville.json, « lecture_des_ordres »). Avant la résolution, l'arbitre
// lit les ordres écrits en phrases et dit à quel ordre du moteur chacun revient (outils/lecture-ordres.mjs,
// prompts/mj-lecture.md). Un échec ici ne bloque jamais le tour : les ordres restent des phrases, comme avant.
// LA LECTURE ANTICIPÉE (echelles/ville.json, « lecture_des_ordres.tot », allumée sauf si false). Dès que tous les sièges
// tenus par une IA ont rendu leur feuille, l'arbitre lit LEURS ordres en phrases pendant que les humains écrivent encore :
// à la résolution il ne lui reste que les feuilles arrivées depuis. Elle tourne à côté de la file (le chef des armées
// n'attend pas) ; tout autre appel à l'arbitre l'attend (appelerMJ). Une feuille réécrite entre-temps est relue en entier.
const dossierLecture = (tour) => abs('mj', 'lecture', `tour-${deux(tour)}`);
const empreintesFeuilles = (tour) => {
  const r = {}, d = abs('ordres'), debut = `tour-${deux(tour)}-`;
  try { for (const f of fs.readdirSync(d)) if (f.startsWith(debut) && f.endsWith('.json')) r[f.slice(debut.length, -5)] = crypto.createHash('sha1').update(fs.readFileSync(path.join(d, f))).digest('hex'); } catch { /* pas de feuilles */ }
  return r;
};
// les tickets du tour : { id, siege, repondu } ; « repondu » : une réponse écrite, ou un ticket laissé exprès (.laisse)
function ticketsDeLecture(tour) {
  const d = dossierLecture(tour), debut = `t${deux(tour)}-lecture-`;
  try {
    return fs.readdirSync(d).filter((f) => f.startsWith(debut) && f.endsWith('.json') && !f.endsWith('.reponse.json')).map((f) => {
      const id = f.slice(0, -5);
      return { id, siege: id.slice(debut.length).replace(/-\d+$/, ''), repondu: fs.existsSync(path.join(d, `${id}.reponse.json`)) || fs.existsSync(path.join(d, `${id}.laisse`)) };
    });
  } catch { return []; }
}
// les feuilles qui ont changé depuis la lecture anticipée : leurs tickets et leurs réponses sont jetés, pour être relus
function jeterLecturesPerimees(tour) {
  const d = dossierLecture(tour), avant = lireOuNul('mj', 'lecture', `tour-${deux(tour)}`, 'tot.etat');
  if (!avant?.feuilles) return 0;
  const maintenant = empreintesFeuilles(tour);
  let n = 0;
  for (const t of ticketsDeLecture(tour)) {
    if (avant.feuilles[t.siege] && avant.feuilles[t.siege] === maintenant[t.siege]) continue;
    if (!avant.feuilles[t.siege] && !t.repondu) continue;      // une feuille arrivée après : son ticket est neuf, rien à jeter
    for (const x of [`${t.id}.json`, `${t.id}.reponse.json`, `${t.id}.laisse`]) { try { fs.unlinkSync(path.join(d, x)); } catch { /* absent */ } }
    n++;
  }
  return n;
}
const consigneLecture = (tour, restent, deja) => fs.readFileSync(abs('prompts', 'mj-lecture.md'), 'utf8').replaceAll('{{tour}}', deux(tour))
  + (deja ? `\n\n---\n${deja} ticket(s) de ce dossier ont déjà leur réponse (lus plus tôt dans le tour) : n'y touche pas, ne les relis pas. Il te reste à lire seulement : ${restent.join(', ')}.\n` : '');
function lancerLectureTot(ech, tour) {
  const cle = `${ech}|${tour}`, reglage = (lireOuNul('echelles', 'ville.json') || {}).lecture_des_ordres;
  if (ech !== 'ville' || !reglage?.actif || reglage.tot === false || lectureTot.faits.has(cle) || lectureTot.enCours) return;
  if (enCours?.quoi === 'mj' || enCours?.quoi === 'question' || file.some((t) => t.quoi === 'mj' || t.quoi === 'question')) return;      // l'arbitre est pris : on réessaiera
  lectureTot.faits.add(cle);
  if (fs.existsSync(path.join(dossierLecture(tour), 'tot.etat'))) return;      // déjà faite avant une relance du serveur
  lectureTot.enCours = (async () => {
    const debut = Date.now();
    try {
      const feuilles = empreintesFeuilles(tour);
      console.log(`  lecture anticipée — ${await lancerOutil('outils/lecture-ordres.mjs', ['--preparer', '--tour', String(tour)])}`);
      fs.writeFileSync(path.join(dossierLecture(tour), 'tot.etat'), JSON.stringify({ tour, feuilles, ecrit_le: new Date().toISOString() }, null, 2));
      const restent = ticketsDeLecture(tour).filter((t) => !t.repondu).map((t) => t.id);
      if (!restent.length) return;
      await appelerMJ(consigneLecture(tour, restent, 0), () => {}, { tot: true, tour, etape: 'lecture anticipée des ordres' });
      // ce que l'arbitre a laissé exprès (aucun verbe ne convient) ne lui sera pas redemandé
      for (const t of ticketsDeLecture(tour)) if (!t.repondu && restent.includes(t.id)) fs.writeFileSync(path.join(dossierLecture(tour), `${t.id}.laisse`), '');
      console.log(`  lecture anticipée du tour ${tour} : ${restent.length} ordre(s) passés à l'arbitre en ${Math.round((Date.now() - debut) / 1000)} s, pendant la phase d'ordres`);
    } catch (e) { console.error(`  lecture anticipée du tour ${tour} : ${e.message} — la lecture se fera à la résolution`); }
    finally { lectureTot.enCours = null; }
  })();
}
async function lireLesOrdres({ ech, tour }, surDepart) {
  try {
    if (ech !== 'ville' || !(lireOuNul('echelles', 'ville.json') || {}).lecture_des_ordres?.actif) return;
    if (lectureTot.enCours) { try { await lectureTot.enCours; } catch { /* sans effet */ } }
    const jetes = jeterLecturesPerimees(tour);
    if (jetes) console.log(`  lecture des ordres : ${jetes} ticket(s) d'une feuille réécrite depuis la lecture anticipée, à relire`);
    const prepare = await lancerOutil('outils/lecture-ordres.mjs', ['--preparer', '--tour', String(tour)]);
    console.log(`  ${prepare}`);
    if (/ 0 ordre/.test(prepare)) return;
    const tous = ticketsDeLecture(tour), restent = tous.filter((t) => !t.repondu).map((t) => t.id);
    if (restent.length) await appelerMJ(consigneLecture(tour, restent, tous.length - restent.length), surDepart, { tour, etape: 'lecture des ordres' });
    else console.log(`  lecture des ordres : tout a été lu pendant la phase d'ordres, l'arbitre n'est pas rappelé`);
    console.log(`  ${await lancerOutil('outils/lecture-ordres.mjs', ['--appliquer', '--tour', String(tour)])}`);
  } catch (e) { console.error(`  lecture des ordres du tour ${tour} : ${e.message} — le tour se résout sans elle`); }
}
// LA CHRONOLOGIE DU TOUR (echelles/ville.json, « chronologie_du_tour »). Avant la résolution, l'horloge déroule le tour
// minute par minute sur une copie (outils/chronologie.mjs) et l'écrit pour l'arbitre : il résout dans l'ordre du temps et
// ne juge que les questions qu'elle lui laisse. Un échec ici ne bloque jamais le tour. Rend la consigne à ajouter, ou ''.
async function chronologieDuTour({ ech, tour }) {
  try {
    if (ech !== 'ville' || !(lireOuNul('echelles', 'ville.json') || {}).chronologie_du_tour?.actif) return '';
    console.log(`  ${await lancerOutil('outils/chronologie.mjs', ['--tour', String(tour)])}`);
    return [
      '', '---', `CHRONOLOGIE DU TOUR. Avant tout, lis le fichier mj/chronologie-tour-${deux(tour)}.md : l’horloge y a déroulé ce tour minute par minute, sans rien écrire dans la partie.`,
      "- Résous le tour DANS L'ORDRE DU TEMPS qu'elle donne. Sa section 1 liste les seules questions qui demandent ton jugement ; sa section 2, les rencontres que le moteur calcule (lance l'outil, ne juge pas) ; le reste se déroule sans toi.",
      "- Elle ne remplace pas ton jugement. Si elle se trompe (une rencontre manquée, un combat annoncé qui n'a pas lieu, une heure fausse), fais ce qui est juste, et écris dans ta réponse une ligne par erreur, commençant par « CHRONOLOGIE FAUSSE : ». Ces lignes servent à la corriger.",
      "- Dans les comptes rendus, date les faits par leur minute ou leur heure quand la chronologie la donne.", '',
    ].join(String.fromCharCode(10));
  } catch (e) { console.error(`  chronologie du tour ${tour} : ${e.message} — le tour se résout sans elle`); return ''; }
}
// LE TOUR EN DOUBLE (echelles/ville.json, « tour_en_double »). La boucle par événements (outils/horloge-boucle.mjs) joue le
// tour sur une copie AVANT l'arbitre, puis est comparée à ce qu'il a fait APRÈS (outils/horloge-double.mjs). Elle n'écrit
// rien dans la partie, seulement ses notes sous mj/double/. Un échec ici ne bloque jamais le tour.
async function tourEnDouble(quoi, { ech, tour }) {
  try {
    if (ech !== 'ville' || !(lireOuNul('echelles', 'ville.json') || {}).tour_en_double?.actif) return;
    console.log(`  ${await lancerOutil('outils/horloge-double.mjs', [quoi, '--tour', String(tour)])}`);
  } catch (e) { console.error(`  tour ${tour} en double (${quoi}) : ${e.message} — sans effet sur le tour`); }
}
// LE TOUR PAR ÉVÉNEMENTS (echelles/ville.json, « tour_par_evenements », ÉTEINT PAR DÉFAUT). Allumé, l'horloge joue le tour
// POUR DE VRAI à la place d'outils/executer.mjs (outils/horloge-tour.mjs) : elle écrit marches, points, tirs, combats
// ordinaires, et S'ARRÊTE à chaque chose qu'elle ne sait pas régler. À chaque arrêt l'arbitre règle cette seule chose,
// puis le temps reprend. Le tour fini, l'arbitre le conclut comme d'habitude (questions restantes, comptes rendus, fin de tour).
// Un échec remet la vérité d'avant et le tour se résout à l'ancienne. Rend le texte à joindre à la consigne, ou null.
async function tourParLesEvenements({ ech, tour }, surDepart) {
  const reglage = { arrets_max: 8, ...((lireOuNul('echelles', 'ville.json') || {}).tour_par_evenements || {}) };
  if (ech !== 'ville' || !reglage.actif) return null;
  // combien de questions l'horloge prévoit de laisser à l'arbitre (sur une copie, rien n'est écrit dans la partie) : pour la barre de la table
  try { const m = /(\d+) question/.exec(await lancerOutil('outils/chronologie.mjs', ['--tour', String(tour)])); if (m && progresMJ) progresMJ.prevues = Number(m[1]); } catch { /* la barre s'en passe */ }
  const NL = String.fromCharCode(10), max = Math.max(0, Number(reglage.arrets_max) || 0);
  try {
    for (let i = 0; ; i++) {
      const r = JSON.parse((await lancerOutil('outils/horloge-tour.mjs', ['--tour', String(tour), ...(i >= max ? ['--sans-arret'] : [])])).trim().split(NL).pop());
      console.log(`  tour ${tour} par événements : minute ${Math.round(r.minute)} sur ${r.horizon}, ${r.fini ? 'fini' : `arrêt (${r.arret?.type || '?'})`}`);
      if (progresMJ) Object.assign(progresMJ, { etape: 'horloge', minute: r.fini ? r.horizon : Math.round(r.arret?.minute ?? r.minute), horizon: r.horizon, arrets: i + (r.fini ? 0 : 1), en_arret: !r.fini, ...(r.fini ? { sans_arret: Number(r.comptes?.questions_sans_arret) || 0 } : {}) });
      if (r.fini) return [
        ...(r.horizon > 60 ? ['', '---', r.coupe
          ? `ACCALMIE ROMPUE : ce tour devait durer ${r.coupe.prevues} heures ; on s'y est battu, l'horloge l'a arrêté au bout de ${r.coupe.heures} heure(s). Il n'a duré que cela : lance fin-de-tour avec --heures ${r.coupe.heures}, et dis-le dans les comptes rendus.`
          : `TOUR D'ACCALMIE : ce tour a duré ${r.horizon / 60} heures, sans combat. Lance fin-de-tour avec --heures ${r.horizon / 60} ; ce qui se compte par heure s'applique une fois par heure écoulée.`] : []),
        '', '---', `CE TOUR A ÉTÉ JOUÉ PAR ÉVÉNEMENTS. Lis d'abord mj/evenements/dossier-tour-${deux(tour)}.md : l'horloge a déroulé le tour minute par minute et l'a ÉCRIT dans la vérité.`,
        "- Ne lance PAS outils/executer.mjs : son travail est fait (il refusera). Les marches, tirs, combats, portes et actions de dragon listés dans ce dossier sont faits : ne les refais pas.",
        "- Les arrêts du temps, tu les as déjà réglés un à un. Il te reste : les « questions qui n'arrêtent pas le temps » du dossier, les suites d'ordre qui attendent ton mot, ce que seul ton jugement voit, puis les comptes rendus et la fin du tour, comme d'habitude.",
        "- Si l'horloge s'est trompée, corrige avec poser, et écris dans ta réponse une ligne par erreur, commençant par « HORLOGE FAUSSE : ».", '',
      ].join(NL);
      const a = r.arret || {};
      await appelerMJ([
        `LE TEMPS S'EST ARRÊTÉ — tour ${deux(tour)}, minute ${Math.round(a.minute ?? r.minute)} sur ${r.horizon} (échelle ${ech}).`,
        "Ce tour se joue par événements : l'horloge a déjà écrit dans la vérité tout ce qui précède cette minute (marches, tirs, combats ordinaires). Elle s'arrête sur une chose qu'elle ne sait pas régler seule :",
        `- nature : ${a.type || '?'}${a.raison ? ` (${a.raison})` : ''}`, `- ce qui se passe : ${(a.motifs || []).join(' ; ') || '—'}`, `- troupes : ${(a.troupes || []).join(', ') || '—'}`, `- quartiers : ${(a.quartiers || []).join(', ') || '—'}`,
        `Les ordres du tour sont dans ordres/tour-${deux(tour)}-*.json. Règle CETTE chose, et elle seule, telle qu'elle se présente à cette minute, avec tes outils habituels (resoudre.mjs, poser…).`,
        "N'avance ni l'heure ni le tour. Ne lance ni preparer.mjs, ni executer.mjs, ni fin-de-tour, ni vues.mjs. N'écris aucun compte rendu : le temps reprendra dès ta réponse, et tu concluras le tour ensuite.",
        'Réponds en deux ou trois lignes : ce que tu as décidé et écrit.',
      ].join(NL), surDepart, { tour, etape: `arrêt ${i + 1}` });
    }
  } catch (e) {
    // UN PLANTAGE APRÈS UN ARRÊT N'ANNULE PLUS RIEN. L'horloge a déjà écrit dans la vérité ce qu'elle a joué, et l'arbitre y a
    // ajouté ses décisions aux arrêts : remettre la vérité du début du tour effaçait tout cela (tours 28, 31 et 32 du 9 décembre).
    // On garde la vérité ; l'arbitre joue à la main ce qui reste du tour. On n'annule qu'au tout début, quand rien n'est joué.
    const M = lireOuNul('mj', 'evenements', `tour-${deux(tour)}.json`), cause = String(e.message || e).split(NL).find((l) => /Error/.test(l)) || String(e.message || e).split(NL)[0];
    if (M && !M.fini && (Number(M.minute) > 0 || Number(M.arrets) > 0)) {
      const m = Math.round(Number(M.minute) || 0);
      console.error(`  tour ${tour} par événements : ${cause} — l'horloge avait joué ${m} minutes sur ${M.horizon} : la vérité est GARDÉE, l'arbitre finit le tour à la main`);
      return ['', '---', `CE TOUR A COMMENCÉ PAR ÉVÉNEMENTS, PUIS L'HORLOGE S'EST ARRÊTÉE SUR UNE ERREUR, à la minute ${m} sur ${M.horizon}.`,
        `- Tout ce qui précède cette minute est joué et ÉCRIT dans la vérité : marches, tirs, combats, et tes décisions aux arrêts. Ne le refais pas. Ne lance PAS outils/executer.mjs : il rejouerait le tour depuis le début.`,
        `- Joue à la main ce qui reste du tour, de la minute ${m} à la fin, d'après les ordres (ordres/tour-${deux(tour)}-*.json), avec tes outils habituels (resoudre.mjs, poser…). Puis les comptes rendus et la fin du tour, comme d'habitude.`,
        `- Écris dans ta réponse une ligne « HORLOGE ARRÊTÉE À LA MINUTE ${m} », avec ce que tu as joué à la main.`, ''].join(NL);
    }
    console.error(`  tour ${tour} par événements : ${e.message} — la vérité d'avant est remise, le tour se résout à l'ancienne`);
    try { await lancerOutil('outils/horloge-tour.mjs', ['--annuler', '--tour', String(tour)]); } catch (e2) { console.error(`  tour ${tour} par événements : annulation impossible (${e2.message})`); }
    return null;
  }
}
async function resoudreMJ({ ech, tour }, surDepart) {
  progresMJ = { ech, tour, depuis: Date.now(), etape: 'lecture', minute: 0, horizon: 0, arrets: 0, appels: 0 };
  try { return await resoudreMJSuivi({ ech, tour }, surDepart); } finally { progresMJ = null; }
}
async function resoudreMJSuivi({ ech, tour }, surDepart) {
  await lireLesOrdres({ ech, tour }, surDepart);
  if (progresMJ) progresMJ.etape = 'horloge';
  const decoupe = decoupeEnZones(ech, tour);      // null tant que « arbitres_par_zone » est éteint : rien ne change
  const parEvenements = decoupe ? null : await tourParLesEvenements({ ech, tour }, surDepart);      // null tant que « tour_par_evenements » est éteint : rien ne change
  if (!parEvenements) await tourEnDouble('--jouer', { ech, tour });
  const chrono = parEvenements || await chronologieDuTour({ ech, tour });
  if (progresMJ) Object.assign(progresMJ, { etape: 'conclusion', sans_horloge: !parEvenements });
  if (decoupe) {
    await resoudreParZones({ ech, tour }, surDepart, decoupe);
    await assurerSuiviRPNarratif({ ech, tour }, surDepart);
    return;
  }
  console.log(`  MJ : résolution du tour ${tour} (${ech})`);
  const prompt = promptMJActif().replaceAll('{{tour}}', deux(tour))
    + `\n\n---\nÉchelle : ${ech}. Le tour, la phase et le moment s'avancent dans partie.json (echelles.${ech}), pas ailleurs.\n` + chrono;
  const sortie = await appelerMJ(prompt, surDepart, { tour, ech, etape: 'conclusion' });
  fs.mkdirSync(abs('mj'), { recursive: true });
  fs.appendFileSync(abs('mj', 'reponses.md'), `\n## Tour ${deux(tour)} (${ech}) — ${new Date().toISOString()}\n\n${sortie}\n`);
  await rappelDuJournal({ ech, tour }, surDepart);
  if (!parEvenements) await tourEnDouble('--comparer', { ech, tour });
  await accalmieDuTourSuivant({ ech, tour });
  await assurerSuiviRPNarratif({ ech, tour }, surDepart);
}
// La durée du tour qui s'ouvre (outils/accalmie.mjs) : calculée, non plus décidée par l'arbitre. Sans effet tant que
// echelles/ville.json ne dit pas phases.assaut.pas_variable.auto. Un échec ne bloque jamais le tour : il dure alors ce que partie.json dit.
// LE JOURNAL DE L'ARBITRE FAIT JURISPRUDENCE (prompts/mj.md). Depuis que l'horloge joue l'essentiel du tour, l'arbitre
// concluait sans y écrire (rien du tour 35 au tour 39, le 9 décembre). Un tour conclu sans entrée « ## Tour N » : on le lui
// redemande une fois, aussitôt, dans sa session. Un échec ne bloque jamais le tour.
async function rappelDuJournal({ ech, tour }, surDepart) {
  try {
    let texte = ''; try { texte = fs.readFileSync(abs('mj', 'journal.md'), 'utf8'); } catch { /* pas encore de journal */ }
    if (new RegExp(`^##+\\s*Tour\\s+0*${Number(tour)}\\b`, 'mi').test(texte)) return;
    console.log(`  MJ : pas d'entrée au journal pour le tour ${tour} : rappel`);
    const sortie = await appelerMJ([`RAPPEL DU JOURNAL — tour ${deux(tour)} (${ech}).`,
      `mj/journal.md n'a pas d'entrée « ## Tour ${deux(tour)} ». Ajoute-la maintenant : tes décisions de ce tour et leurs raisons, en quelques lignes (ce que tu as jugé aux arrêts, ce que tu as corrigé, ce que tu as tranché sans règle écrite). Si tu n'as rien eu à juger, écris-le : « rien à juger, l'horloge a tout réglé ».`,
      "N'avance ni l'heure ni le tour ; ne relance aucun outil de résolution. Réponds en une ligne."].join(String.fromCharCode(10)), surDepart, { tour, etape: 'rappel du journal' });
    fs.appendFileSync(abs('mj', 'reponses.md'), `\n## Tour ${deux(tour)} (${ech}), rappel du journal — ${new Date().toISOString()}\n\n${sortie}\n`);
  } catch (e) { console.error(`  rappel du journal : ${e.message}`); }
}
async function accalmieDuTourSuivant({ ech, tour }) {
  if (ech !== 'ville') return;
  try {
    const p = lirePartie()?.echelles?.[ech];
    if (!p || p.fin || p.phase !== 'assaut' || !(p.tour > tour)) return;      // l'arbitre n'a pas avancé le tour : rien à calculer
    const r = JSON.parse((await lancerOutil('outils/accalmie.mjs', ['--ecrire'])).trim().split(String.fromCharCode(10)).pop());
    if (r.heures != null) console.log(`  tour ${r.tour} : ${r.heures} heure(s) — ${r.raison}`);
  } catch (e) { console.error(`  accalmie : ${e.message}`); }
}
async function repondreMJ({ camp, siege, tour, ech, texte: question }) {
  const sortie = await appelerMJ(`QUESTION D'UN JOUEUR\n${JSON.stringify({ camp, joueur: siege, tour, echelle: ech, texte: question })}\n\nRéponds à ce camp, et à lui seul, comme le dit ta section « Quand un joueur te pose une question ». Ta réponse entière sera affichée telle quelle dans son fil : n'y mets rien d'autre.`, undefined, { tour, etape: 'question du joueur' });
  ajouterAuFil(camp, { tour, de: 'mj', texte: sortie });
}

// ------------------------------------------------------ un arbitre par zone
// ÉTEINT PAR DÉFAUT (echelles/ville.json, « arbitres_par_zone »). Quand il est allumé et que le tour compte assez de
// zones de combat, la résolution se fait ainsi, tout étant rangé sous atelier/zones/tour-NN/ :
//   a. l'arbitre principal règle ce qui traverse la carte et écrit principal.md ;
//   b. outils/dossier-zone.mjs prépare un dossier par zone (index.json, <zone>/…) ; ce que le premier passage a
//      changé est aussitôt montré aux camps (publierVues) ;
//   c. un arbitre par zone, plusieurs à la fois, chacun dans son dossier (ses outils y écrivent : WARGAME_RACINE),
//      consigne prompts/mj-zone.md, session neuve ; il termine par <zone>/resultat.md et, pour chaque camp qui en
//      sait quelque chose, <zone>/compte-rendu-<camp>.md ;
//   d. DÈS QU'UNE ZONE EST FINIE, sans attendre les autres, elle est PUBLIÉE : outils/fusion-zones.mjs reporte cette
//      zone seule dans etat/verite.json (ou la refuse, sans rien écrire), les vues des camps sont recalculées, et
//      ses comptes rendus partent dans le fil de chaque camp (comptes-rendus/en-cours/, comme les dépêches).
//      Les publications se font l'une après l'autre, jamais deux à la fois ;
//   e. quand toutes les zones sont publiées (ou refusées), l'arbitre principal reprend la main : il tranche les
//      refus et ce qui a quitté une zone, finit le tour et écrit une synthèse d'ensemble.
// avancement.json dit ce qui est fait : après une relance du serveur, on reprend où l'on en était.
//
// Les vues pendant la résolution. etat/vue-<camp>.json n'est PAS touché avant la fin du tour : outils/vues.mjs vieillit
// les observations et coupe les rapports des commandants une fois par tour, il ne doit donc tourner sur le projet
// qu'une fois, à la fin (l'arbitre principal). Entre-temps, chaque publication calcule les vues dans une copie
// (publie/calcul/, à partir des vues d'avant le tour et de la vérité du moment) et pose le résultat dans
// publie/vue-<camp>.json : c'est ce fichier que la table et le chef des armées lisent (lireVue) tant que le tour
// n'est pas avancé.
const relZones = (tour, ...p) => path.join('atelier', 'zones', `tour-${deux(tour)}`, ...p);
let zonesDuTour = null;      // { ech, tour, zones: [{ id, nom, secteurs, etat: en_cours | publiee, note? }] } pendant qu'un tour se résout par zones
function vuePubliee(ech, camp) {
  if (ech !== 'ville') return null;
  try { const rel = relZones(lirePartie().echelles.ville.tour, 'publie', `vue-${camp}.json`); return existe(rel) ? rel : null; } catch { return null; }
}
function lireVue(ech, camp) { return lireOuNul(vuePubliee(ech, camp) || relVue(ech, camp)); }
// Ce que chaque siège lit de l'avancement. L'arbitre a les vraies zones. Un camp n'a que les zones que SA vue lui
// fait connaître (celles de « zones » dans son état, mêmes identifiants), chacune « publiee » ou « en_cours » ; il ne
// lit ni le compte des vraies zones, ni celles qu'il ignore.
function pourLeSiege(e, ech, camp, arbitre) {
  // la fin déclarée, dite pour le camp qui lit (l'issue de partie.json est comptée pour l'attaquant) : fin.issue_lue
  if (e.fin && !arbitre && camp) e = { ...e, fin: { ...e.fin, issue_lue: issuePour(e.fin, camp) } };
  if (arbitre || (!e.zones && !(e.en_cours && 'detail_arbitre' in e.en_cours))) return e;
  const r = { ...e };
  if (r.en_cours) { const { zones, detail_arbitre, ...reste } = r.en_cours; r.en_cours = reste; }
  if (e.zones) {
    const ouvertes = e.zones.filter((z) => z.etat !== 'publiee');
    r.zones = (zonesPour(ech, camp, false)?.zones || []).map((z) => ({ id: z.id, nom: z.nom, etat: !e.zones.length || ouvertes.some((v) => (v.secteurs || []).some((s) => z.secteurs.includes(s))) ? 'en_cours' : 'publiee' }));      // rien de découpé encore : tout est en cours
  }
  return r;
}
function decoupeEnZones(ech, tour) {
  try {
    if (ech !== 'ville') return null;
    const reglage = { zones_min: 2, en_parallele_max: 4, ...(lireOuNul('echelles', 'ville.json')?.arbitres_par_zone || {}) };
    const avancement = lireOuNul(relZones(tour, 'avancement.json'));
    if (avancement?.decoupe) return { reglage, avancement };      // un tour commencé par zones se finit par zones
    if (!reglage.actif) return null;
    const promptZone = modeRPNarratifActif() ? 'prompts/mj-zone-rp.md' : 'prompts/mj-zone.md';
    const manque = ['outils/dossier-zone.mjs', 'outils/fusion-zones.mjs', promptZone].filter((f) => !existe(f));
    if (manque.length) { console.log(`  arbitres par zone : ${manque.join(', ')} manque, l'arbitre unique résout le tour`); return null; }
    const z = zonesPour(ech, null, true);
    if (!z || z.zones.length < Math.max(1, Number(reglage.zones_min) || 2)) return null;
    return { reglage, avancement: {}, zones: z.zones, calme: z.calme };
  } catch (e) { console.error(`  arbitres par zone : ${e.message} ; l'arbitre unique résout le tour`); return null; }
}
// Un outil sans IA, lancé comme le ferait l'arbitre. Rejette si le code n'est pas 0.
function lancerOutil(rel, args, racine = RACINE) {
  return new Promise((ok, ko) => {
    const p = spawn(process.execPath, [path.join(racine, rel), ...args], { cwd: racine, windowsHide: true, env: { ...process.env, WARGAME_RACINE: racine } });
    let sortie = '', err = '';
    p.stdout.on('data', (d) => { sortie += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', ko);
    p.on('close', (code) => (code === 0 ? ok(sortie.trim()) : ko(new Error(`${rel} s'est arrêté avec le code ${code} : ${(err || sortie).trim().slice(-600)}`))));
  });
}
function texteZones(zones, calme) {
  const l = (zones || []).map((z) => `- \`${z.id}\` — « ${z.nom || z.id} » : ${(z.noms || z.secteurs || z.quartiers || []).join(', ')}`);
  if (calme?.secteurs?.length) l.push(`- quartiers calmes (à toi) : ${calme.secteurs.join(', ')}`);
  return l.join('\n');
}
// Remplace un fichier d'un coup (un lecteur ne voit jamais un fichier à moitié écrit).
function poserFichier(dest, contenu) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, contenu);
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, dest); return; } catch (e) {
      if (i >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; }
      spawnSync(process.execPath, ['-e', 'setTimeout(()=>{},40)'], { windowsHide: true });      // sous Windows, un lecteur tient parfois le fichier un instant
    }
  }
}
// Ce que chaque camp voit de la vérité du moment, sans toucher à etat/ : calculé dans une copie, posé dans publie/.
async function publierVues(tour) {
  const base = abs(relZones(tour, 'publie')), calcul = path.join(base, 'calcul');
  if (!fs.existsSync(path.join(calcul, 'outils', 'vues.mjs'))) {
    for (const d of ['outils', 'page', 'donnees', 'regles', 'echelles']) if (existe(d)) fs.cpSync(abs(d), path.join(calcul, d), { recursive: true, filter: (f) => !/\.(png|jpe?g|webp|svg|mp3|wav)$/i.test(f) });
    for (const f of ['package.json', 'regles.json']) if (existe(f)) fs.cpSync(abs(f), path.join(calcul, f));
  }
  fs.rmSync(path.join(calcul, 'etat'), { recursive: true, force: true });
  fs.cpSync(abs('etat'), path.join(calcul, 'etat'), { recursive: true, filter: (f) => path.basename(f) !== 'theatre' });      // la vérité du moment, les vues d'avant le tour
  fs.cpSync(abs('partie.json'), path.join(calcul, 'partie.json'));
  const sortie = await lancerOutil(path.join('outils', 'vues.mjs'), [], calcul);
  for (const camp of ['noirs', 'verts']) {
    const f = path.join(calcul, 'etat', `vue-${camp}.json`);
    if (fs.existsSync(f)) poserFichier(path.join(base, `vue-${camp}.json`), fs.readFileSync(f));
  }
  return sortie;
}
async function resoudreParZones({ ech, tour }, surDepart, d) {
  const NN = deux(tour), t = { quoi: 'mj', ech, tour }, dossier = relZones(tour), relD = dossier.replaceAll('\\', '/');
  const lanceur = lireJson('lanceur.json');
  fs.mkdirSync(abs(dossier), { recursive: true });
  const av = { decoupe: true, tour, zones: {}, ...d.avancement };
  const noter = (champs) => { Object.assign(av, champs); ecrireJson(path.join(dossier, 'avancement.json'), av); };
  noter({ commence_le: av.commence_le || new Date().toISOString() });
  zonesDuTour = { ech, tour, zones: [] };
  // où l'on en est : dans l'état du tour (etat/tour.json, et la table) ; le compte des zones est pour l'arbitre seul
  const dire = (detail, compte = null) => {
    if (enCours?.quoi === 'mj') { enCours.detail = compte ? 'les arbitres de zone travaillent' : detail; enCours.detail_arbitre = detail; if (compte) enCours.zones = compte; else delete enCours.zones; }
    try { ecrireJson(relTour(ech), { ...etatDuTour(lirePartie(), ech), ecrit_le: new Date().toISOString() }); } catch { /* l'état sera réécrit à la fin */ }
    console.log(`  MJ : tour ${tour}, ${detail}`);
  };
  const journal = (titre, sortie) => { fs.mkdirSync(abs('mj'), { recursive: true }); fs.appendFileSync(abs('mj', 'reponses.md'), `\n## Tour ${NN} (${ech}), ${titre} — ${new Date().toISOString()}\n\n${sortie}\n`); };
  const signaler = (quoi, message) => { console.error(`  ${quoi} : ${message}`); erreurs.push({ quand: new Date().toISOString(), quoi, siege: null, ech, tour, message: message.slice(0, 400) }); };
  try {
    // a. l'arbitre principal : ce qui traverse la carte
    if (!existe(dossier, 'principal.md')) {
      dire('arbitre principal : ce qui traverse la carte');
      const z = d.zones ? d : zonesPour(ech, null, true) || {};
      const prompt = promptMJActif().replaceAll('{{tour}}', NN)
        + `\n\n---\nÉchelle : ${ech}. Le tour, la phase et le moment s'avancent dans partie.json (echelles.${ech}), pas ailleurs.\n`
        + `\n---\nCE TOUR EST DÉCOUPÉ EN ZONES : PREMIER PASSAGE.\nTu es l'arbitre principal. Applique ta section « Quand tu es l'arbitre principal d'un tour découpé en zones », premier passage, et rien d'autre : tu ne résous aucun combat de zone, tu ne lances ni \`fin-de-tour\` ni \`outils/vues.mjs\`, tu n'écris aucun compte rendu, tu n'avances pas partie.json.\n`
        + `Les zones de combat de ce tour, calculées à l'instant :\n${texteZones(z.zones, z.calme)}\n`
        + `Termine en écrivant \`${relD}/principal.md\` (ce fichier, écrit en dernier, dit à la table que ton premier passage est fini), avec une section \`## Partout\` puis une section par zone, titrée exactement \`## <id de la zone> — <son nom>\`.\n`;
      const sortie = await appelerMJ(prompt, surDepart, { tour, ech, etape: 'arbitre principal — premier passage' });
      journal('arbitre principal, premier passage', sortie);
      if (!existe(dossier, 'principal.md')) {
        signaler('arbitre principal', `premier passage du tour ${tour} : principal.md n'a pas été écrit, sa réponse en tient lieu`);
        fs.writeFileSync(abs(dossier, 'principal.md'), `# Tour ${NN} — ce que l'arbitre principal a tranché\n\n## Partout\n\nL'arbitre principal n'a pas écrit ce fichier. Sa réponse :\n\n${sortie}\n`);
      }
    }

    // b. les dossiers de zone ; puis ce que le premier passage a changé est montré aux camps
    if (!av.dossiers) {
      dire('préparation des dossiers de zone');
      try { await lancerOutil('outils/dossier-zone.mjs', ['--tour', String(tour)]); noter({ dossiers: new Date().toISOString() }); }
      catch (e) { noter({ dossiers: 'échec' }); signaler('dossiers de zone', `tour ${tour} : ${e.message} ; l'arbitre principal résout tout le tour`); }
    }
    const index = (av.dossiers !== 'échec' && lireOuNul(dossier, 'index.json')) || {};
    const dossierDe = (z) => {
      const candidats = [z.dossier && path.isAbsolute(z.dossier) ? z.dossier : null, z.dossier ? abs(z.dossier) : null, z.dossier ? abs(dossier, z.dossier) : null, abs(dossier, z.id)].filter(Boolean);
      return candidats.find((c) => fs.existsSync(path.join(c, 'zone.json'))) || candidats.find((c) => fs.existsSync(c)) || candidats.at(-1);
    };
    const zones = (Array.isArray(index.zones) ? index.zones : []).filter((z) => z && z.id).map((z) => ({ id: z.id, nom: z.nom || z.id, secteurs: z.quartiers || z.secteurs || [], cwd: dossierDe(z) }));
    const finie = (z) => fs.existsSync(path.join(z.cwd, 'resultat.md'));
    const publiee = (z) => !!av.zones[z.id]?.publiee;
    const reglee = (z) => publiee(z) || av.zones[z.id]?.fusion?.ok === false || av.zones[z.id]?.ok === false;      // publiée, refusée, ou arbitre en échec
    const montrer = () => {
      zonesDuTour = { ech, tour, zones: zones.map((z) => ({ id: z.id, nom: z.nom, secteurs: z.secteurs, etat: publiee(z) ? 'publiee' : 'en_cours', ...(av.zones[z.id]?.fusion?.ok === false ? { note: 'fusion refusée' } : av.zones[z.id]?.ok === false ? { note: 'arbitre en échec' } : {}) })) };
      const c = { publiees: zones.filter(publiee).length, faites: zones.filter(publiee).length, total: zones.length };
      dire(`zones : ${c.publiees} sur ${c.total} publiées`, c);
    };
    if (zones.length && !av.premiere_publication) {
      montrer();
      try { await publierVues(tour); noter({ premiere_publication: new Date().toISOString() }); } catch (e) { signaler('vues', `tour ${tour}, après le premier passage : ${e.message}`); }
    }

    // d. la publication d'une zone : fusion de cette zone seule, vues, comptes rendus de zone. Une à la fois.
    let fusionModule = null;
    const appliquer = async (z) => {
      const rel = 'outils/fusion-zones.mjs';
      if (fusionModule === null) {
        const source = fs.readFileSync(abs(rel), 'utf8');      // on n'importe qu'un module qui ne fait rien à l'import
        fusionModule = /^export\s/m.test(source) && source.includes('process.argv[1]') ? await import(`${pathToFileURL(abs(rel)).href}?v=${fs.statSync(abs(rel)).mtimeMs}`) : false;
      }
      const une = async () => {
        if (typeof fusionModule?.appliquerZone === 'function') return (await fusionModule.appliquerZone({ racine: RACINE, tour, zone: z.id })) || {};
        try { await lancerOutil(rel, ['--tour', String(tour), '--zone', z.id]); return { ok: true }; } catch (e) { return { ok: false, refus: [{ texte: e.message }] }; }
      };
      // un serveur arrêté en pleine fusion laisse son verrou : l'outil l'oublie après trente secondes, on réessaie une fois
      try { return await une(); } catch (e) { if (!/fusion est en cours/.test(e.message)) return { ok: false, refus: [{ texte: e.message }] }; await dormir(20000); try { return await une(); } catch (e2) { return { ok: false, refus: [{ texte: e2.message }] }; } }
    };
    const depeches = (z) => {
      const ecrites = {};
      for (const camp of ['noirs', 'verts']) {
        const j = lireOuNul(path.relative(RACINE, path.join(z.cwd, `compte-rendu-${camp}.json`)));
        let md = ''; try { md = fs.readFileSync(path.join(z.cwd, `compte-rendu-${camp}.md`), 'utf8').replace(/^﻿/, '').trim(); } catch { /* ce camp ne sait rien de cette zone */ }
        const corps = typeof j?.texte === 'string' && j.texte.trim() ? j.texte.trim() : md;
        if (!corps) continue;
        const dir = path.join('comptes-rendus', 'en-cours');
        fs.mkdirSync(abs(dir), { recursive: true });
        const pris = fs.readdirSync(abs(dir)).map((f) => f.match(new RegExp(`^tour-${NN}-${camp}-(\\d+)\\.json$`))).filter(Boolean).map((m) => Number(m[1]));
        const f = path.join(dir, `tour-${NN}-${camp}-${Math.max(0, ...pris) + 1}.json`);
        poserFichier(abs(f), jsonLisible({ zone: z.nom, zone_id: z.id, texte: corps, gestes: Array.isArray(j?.gestes) ? j.gestes : [] }));
        ecrites[camp] = f.replaceAll('\\', '/');
      }
      return ecrites;
    };
    let filePublication = Promise.resolve();
    const publier = (z) => (filePublication = filePublication.then(async () => {
      if (publiee(z) || av.zones[z.id]?.fusion?.ok === false) return;
      try {
        const r = await appliquer(z), refus = (Array.isArray(r.refus) ? r.refus : []).filter((x) => x?.genre !== 'deja-appliquee');      // déjà fusionnée avant une relance : il reste à la publier
        if (r.ok === false && refus.length) {
          const lignes = refus.map((x) => (typeof x === 'string' ? x : x?.texte || x?.message || x?.raison || JSON.stringify(x)));
          av.zones[z.id] = { ...av.zones[z.id], fusion: { quand: new Date().toISOString(), ok: false, refus: lignes } }; noter({});
          signaler('fusion des zones', `zone « ${z.nom} » (tour ${tour}), ${lignes.length} refus, rien de cette zone n'est reporté dans la vérité : ${lignes.join(' ; ')}`);
          return;
        }
        av.zones[z.id] = { ...av.zones[z.id], fusion: { quand: new Date().toISOString(), ok: true, sorties: (r.sorties || []).length } }; noter({});
        const vuesAvant = Object.fromEntries(['noirs', 'verts'].map((k) => [k, lireOuNul(relVue(ech, k))]));
        try { await publierVues(tour); } catch (e) { signaler('vues', `zone « ${z.nom} » (tour ${tour}) fusionnée, mais les vues n'ont pas pu être recalculées : ${e.message}`); }
        let ecrites = {}; try { ecrites = depeches(z); } catch (e) { signaler('comptes rendus de zone', `zone « ${z.nom} » (tour ${tour}) : ${e.message}`); }
        av.zones[z.id] = { ...av.zones[z.id], publiee: new Date().toISOString(), depeches: ecrites }; noter({});
        console.log(`  MJ : tour ${tour}, zone « ${z.nom} » publiée (${Object.keys(ecrites).join(', ') || 'aucun'} compte rendu de zone)`);
        montrer();
        try { annoncerZoneAuChef(ech, tour, z, vuesAvant, ecrites); } catch (e) { signaler('chef des armées', `zone « ${z.nom} » (tour ${tour}) : il n'a pas pu être prévenu : ${e.message}`); }
      } catch (e) { signaler('publication de zone', `zone « ${z.nom} » (tour ${tour}) : ${e.message}`); }
      finally { montrer(); }
    }));

    // c. un arbitre par zone, plusieurs à la fois ; chacun est publié dès qu'il a fini
    for (const z of zones) if (finie(z) && !reglee(z)) publier(z);      // finies avant une relance du serveur, pas encore publiées
    if (zones.some((z) => !finie(z) && !reglee(z))) {
      const conf = lanceur.mj_zone || lanceur.mj, consigne = fs.readFileSync(abs('prompts', modeRPNarratifActif() ? 'mj-zone-rp.md' : 'mj-zone.md'), 'utf8');
      // les processus des arbitres de zone s'ajoutent à ceux de l'arbitre au registre des lancements
      const surDepartZone = (c) => { const e = (lireOuNul(REL_LANCEMENTS) || {})[cleLancement(t)] || {}; noterLancement(t, { pids: [...new Set([...(e.pids || []), c.pid, ...(c.pids || [])].filter(Boolean))] }); };
      const arbitrer = async (z) => {
        const dejaCommencee = av.zones[z.id]?.session || null;
        for (const reprise of dejaCommencee ? [true, false] : [false]) {
          const session = reprise ? dejaCommencee : crypto.randomUUID(), cwd = z.cwd.replaceAll('\\', '/');
          av.zones[z.id] = { session, debut: new Date().toISOString(), fin: null }; noter({});
          // pour lui, « le projet » est le dossier de sa zone : une petite copie, avec ses propres outils (outils/dossier-zone.mjs)
          const prompt = `DOSSIER DE TA ZONE : ${cwd}\nTous les chemins de ce texte sont relatifs à ce dossier, et tu n'en sors pas. Les outils se lancent par : node ${cwd}/outils/<outil>.mjs … (la copie qui est dans ton dossier : elle lit et écrit ici).\n\n`
            + (reprise ? 'Tu avais commencé cette zone et tu as été interrompu : reprends où tu en étais, sans rejouer un seul dé.\n\n'
              : dejaCommencee ? "Un autre arbitre avait commencé cette zone et s'est interrompu : lis `mj/calculs.jsonl` dans ton dossier pour savoir ce qui est déjà jeté et écrit, et ne le rejoue pas.\n\n" : '')
            + consigne.replaceAll('{{tour}}', NN).replaceAll('{{zone}}', z.id).replaceAll('{{nom}}', z.nom);
          try {
            const systeme = ecrireSysteme('arbitre-zone-' + z.id, consigne.replaceAll('{{tour}}', NN).replaceAll('{{zone}}', z.id).replaceAll('{{nom}}', z.nom));
            const confZoneBase = { ...conf, codex: { ...(conf.codex || {}), add_dirs: [] } };
            const confZone = confAvecSysteme(confZoneBase, true) || confZoneBase;
            const sortie = await lancer(confZone, prompt, z.cwd, { projet: cwd, session, reprise: reprise ? '--resume' : '--session-id', zone: cwd, systeme }, surDepartZone, { WARGAME_RACINE: z.cwd });
            try { fs.writeFileSync(path.join(z.cwd, 'reponse.md'), sortie + '\n'); } catch { /* sans importance */ }
            av.zones[z.id] = { ...av.zones[z.id], fin: new Date().toISOString(), ok: finie(z), ...(finie(z) ? {} : { message: "l'arbitre de zone a fini sans écrire resultat.md" }) };
            break;
          } catch (e) {
            av.zones[z.id] = { ...av.zones[z.id], fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 400) };
            if (!reprise) break;      // une reprise manquée : on réessaie une fois, avec une session neuve
          }
        }
        noter({});
        if (av.zones[z.id].ok) publier(z);      // sans attendre les autres zones
        else { signaler('arbitre de zone', `zone « ${z.nom} » (tour ${tour}) : ${av.zones[z.id].message}`); montrer(); }
      };
      montrer();
      const attente = zones.filter((z) => !finie(z) && !reglee(z)), max = Math.max(1, Math.floor(Number(d.reglage.en_parallele_max)) || 4);
      await Promise.all(Array.from({ length: Math.min(max, attente.length) }, async () => { while (attente.length) await arbitrer(attente.shift()); }));
    }
    await filePublication;
    for (let n = 0; n < 3 && zones.some((z) => finie(z) && !reglee(z)); n++) { for (const z of zones) if (finie(z) && !reglee(z)) publier(z); await filePublication; }

    // e. l'arbitre principal reprend la main : les refus, ce qui a quitté une zone, la fin du tour, la synthèse
    dire('arbitre principal : refus, fin du tour et synthèse');
    const refusees = zones.filter((z) => av.zones[z.id]?.fusion?.ok === false), manquantes = zones.filter((z) => !publiee(z) && !refusees.includes(z));
    const chemin = (z) => `\`${path.relative(RACINE, z.cwd).replaceAll('\\', '/')}/resultat.md\``;
    const prompt = `CE TOUR EST DÉCOUPÉ EN ZONES : SECOND PASSAGE (tour ${NN}, échelle ${ech}).\nApplique ta section « Quand tu es l'arbitre principal d'un tour découpé en zones », second passage.\n`
      + (!zones.length ? "Il n'y a eu ni arbitre de zone ni publication (plus aucune zone de combat après ton premier passage, ou leurs dossiers n'ont pas pu être préparés). Résous toi-même tout ce qui reste du tour et écris les comptes rendus complets, comme d'ordinaire.\n"
        : `ZONES PUBLIÉES (${zones.filter(publiee).length} sur ${zones.length}) : ${zones.filter(publiee).map((z) => `${z.id} « ${z.nom} »`).join(', ') || 'aucune'}. Leur résultat est déjà dans \`etat/verite.json\`, et chaque camp a déjà lu le compte rendu de ces zones : ne les rejoue pas, ne les réécris pas. Lis \`${relD}/resultats.md\` (le récit de chaque zone) et \`${relD}/fusion.json\` (\`sorties\` : ce qui a quitté une zone).\n`)
      + (refusees.length ? `ZONES DONT LA FUSION A ÉTÉ REFUSÉE (rien d'elles n'est dans la vérité, aucun camp n'a rien lu d'elles) :\n${refusees.map((z) => `- ${z.id} « ${z.nom} », récit ${chemin(z)} :\n${av.zones[z.id].fusion.refus.map((r) => `    - ${r}`).join('\n')}`).join('\n')}\nTranche chaque refus, reporte dans la vérité ce que dit le récit de la zone sans rejouer aucun dé déjà jeté, et dis à chaque camp ce qu'il en sait dans ta synthèse.\n` : '')
      + (manquantes.length ? `ZONES SANS RÉSULTAT (leur arbitre a échoué ou n'a pas fini) : ${manquantes.map((z) => `${z.id} « ${z.nom} »`).join(', ')}. Résous-les toi-même, entièrement, et raconte-les à chaque camp dans ta synthèse.\n` : '')
      + `Puis finis le tour : \`fin-de-tour\`, les atouts, \`node outils/vues.mjs\`, la synthèse de chaque camp (\`comptes-rendus/tour-${NN}-<camp>.md\`), le journal, et en tout dernier partie.json.\n`;
    const sortie = await appelerMJ(prompt, surDepart, { tour, ech, etape: 'arbitre principal — second passage' });
    journal('arbitre principal, second passage', sortie);
    // la synthèse de l'arbitre principal est suivie des comptes rendus de zone déjà lus : le fichier du tour reste complet
    // pour ceux qui ne lisent que lui (l'IA adverse, le chef des armées, les archives)
    for (const camp of ['noirs', 'verts']) {
      try {
        const f = abs('comptes-rendus', `tour-${NN}-${camp}.md`), parts = zones.map((z) => [z, lireOuNul(av.zones[z.id]?.depeches?.[camp] || 'rien')]).filter(([, x]) => x?.texte);
        if (!parts.length || !fs.existsSync(f)) continue;
        const md = fs.readFileSync(f, 'utf8');
        if (!md.includes('## Zone par zone')) fs.writeFileSync(f, `${md.trimEnd()}\n\n## Zone par zone\n\n_Ce que vous avez reçu pendant la résolution, zone après zone._\n\n${parts.map(([z, x]) => `### ${z.nom}\n\n${x.texte.trim()}`).join('\n\n')}\n`);
      } catch (e) { console.error(`  compte rendu des ${camp} : ${e.message}`); }
    }
    noter({ fini_le: new Date().toISOString() });
  } finally { zonesDuTour = null; }
}
// Pendant qu'un tour se résout par zones, le chef des armées et les paroles n'attendent pas la fin de la résolution :
// ils ont leur propre session, et répondent à côté de l'arbitre, un à la fois.
async function repondreACote(t) {
  const voie = voieDe(t);
  const moi = { ...t, depuis: new Date().toISOString(), attente: true };
  aCotes.set(voie, moi);
  garderLaFile();
  // le mot de fin de tour du chef passe d'abord ; tant qu'on l'attend, lui ne nous attend pas (sinon chacun attendrait l'autre)
  if (t.quoi === 'conseil') while (finsEnCours.has(t.camp)) await dormir(500);
  moi.attente = false;
  // l'arbitre est en train de résoudre : le chef ne voit encore que le début du tour, il faut qu'il le sache
  if (t.quoi === 'conseil' && t.texte && enCours?.quoi === 'mj' && enCours.tour === t.tour) t = { ...t, texte: t.texte + `\n\n(Au moment où il ou elle te parle, l'arbitre RÉSOUT le tour ${t.tour} : les feuilles sont rendues, le compte rendu n'est pas arrivé. Tu ne vois encore que la situation du début de ce tour : dis-le si la question porte sur ce qui se joue, et ne propose aucun ordre pour ce tour.)` };
  try {
    if (t.quoi === 'conseil') await repondreConseil(t); else await repondreParole(t);
  } catch (e) {
    console.error(`  échec (${t.quoi}) : ${e.message}`);
    erreurs.push({ quand: new Date().toISOString(), quoi: t.quoi, siege: t.siege || null, ech: t.ech, tour: t.tour, message: e.message.slice(0, 400) });
    if (t.quoi === 'parole') ajouterAuFil(t.camp, { tour: t.tour, de: 'table', texte: `${t.vers.nom} n'a pas pu répondre : ${e.message.slice(0, 200)}` });
    if (t.quoi === 'conseil') ajouterLigne(relConseil(t.camp, t.siege), { tour: t.tour, de: 'table', pour: t.siege, texte: `Le chef des armées n'a pas pu répondre : ${e.message.slice(0, 200)}` });
  }
  aCotes.delete(voie);
  garderLaFile();
  avancerLaFile();
}

// ------------------------------------------------------------- la parole
// De vive voix : un joueur peut parler à un personnage important qui se tient à portée de voix de lui (echelles/<id>.json,
// « parole.portee_m », 150 m à défaut) — un personnage ennemi qu'il voit, ou le chef d'un siège allié. Le message part
// tout de suite à l'IA qui tient ce personnage, avec le contexte ; sa réponse revient dans le fil. Les deux camps gardent
// l'échange dans leur fil (chat/<camp>.jsonl) : l'arbitre le lit, et le chef des armées en est informé.
function ouEst(o, camp) { const q = pointDuPoste(o, camp); return q ? { x: q.x, y: q.y } : { x: o.x, y: o.y }; }
function voixDe(siege, ech) {
  const partie = lirePartie(), camp = partie.sieges[siege].camp, c = contexte(ech);
  const vue = lireVue(ech, camp) || { forces: [], observations: [] };
  const portee = c.cfg.parole?.portee_m ?? 150, autre = camp === 'noirs' ? 'verts' : 'noirs';
  const chefIci = (s) => {
    const ch = chefDe(partie, s, vue);
    if (!ch) return null;
    const f = ch.pion ? (vue.forces || []).find((x) => x.id === ch.pion) : null;
    return { ...ch, ...(f ? ouEst(f, camp) : {}), en_vol: !!f && /en vol/i.test(f.posture || ''), monture: f?.nom || null };
  };
  const moi = chefIci(siege);
  if (!moi) return { portee_m: portee, empeche: 'votre position est inconnue', moi: null, liste: [] };
  if (moi.en_vol) return { portee_m: portee, empeche: `vous êtes en vol sur ${moi.monture}`, moi, liste: [] };
  const liste = [];
  for (const o of vue.observations || []) {
    if (o.genre !== 'personne' || o.x == null) continue;
    const p = ouEst(o, camp), d = Math.hypot(p.x - moi.x, p.y - moi.y);
    if (d <= portee) liste.push({ id: o.id, nom: o.titre, camp: autre, pion: typeof o.pion === 'string' ? o.pion : null, distance_m: Math.round(d), x: p.x, y: p.y });
  }
  for (const s of Object.keys(partie.sieges)) {
    if (s === siege || partie.sieges[s].camp !== camp) continue;
    const ch = chefIci(s);
    if (!ch || ch.en_vol) continue;
    const d = Math.hypot(ch.x - moi.x, ch.y - moi.y);
    if (d <= portee) liste.push({ id: 'siege:' + s, nom: partie.sieges[s].nom, camp, siege: s, distance_m: Math.round(d), x: ch.x, y: ch.y });
  }
  return { portee_m: portee, empeche: null, moi, liste: liste.sort((a, b) => a.distance_m - b.distance_m) };
}
// Qui répond pour ce personnage : le siège allié lui-même, sinon le siège du camp d'en face qui porte son nom, sinon le premier.
function repondantDe(partie, vers) {
  if (vers.siege) return vers.siege;
  const sieges = Object.keys(partie.sieges).filter((s) => partie.sieges[s].camp === vers.camp);
  const mots = (t) => String(t || '').toLowerCase().split(/[^a-zà-ÿ]+/).filter((m) => m.length > 3);
  return sieges.find((s) => mots(partie.sieges[s].nom).some((m) => mots(vers.nom).includes(m))) || sieges[0] || null;
}
const estParole = (m) => !!m && (m.parole === true || m.de === 'parole');
function parolesRecentes(camp, tour, n = 12) { return lireLignesFil(camp).filter((m) => estParole(m) && m.tour >= tour - 1).slice(-n); }
function lireLignesFil(camp) { return lireLignes(relChat(camp)); }
async function repondreParole({ camp, siege, tour, ech, texte: dit, vers, repondant }) {
  const partie = lirePartie(), lanceur = lireJson('lanceur.json'), c = contexte(ech), P = partie.echelles[ech];
  const campR = partie.sieges[repondant].camp, qui = partie.sieges[siege].nom;
  const { bac } = remplirBac(repondant, ech, tour, `parole-${repondant}`);
  const lieu = (p) => { try { return lieuDe(c, p)?.texte || ''; } catch { return ''; } };
  const v = voixDe(siege, ech), moi = v.moi;
  const avant = parolesRecentes(campR, tour).slice(0, -1).map((m) => `- ${m.de === 'parole' ? m.nom : (partie.sieges[m.de]?.nom || m.de) + (m.vers?.nom ? ' à ' + m.vers.nom : '')} : ${m.texte}`);
  const scene = [
    `${qui} (camp des ${camp})${moi ? `, qui se tient ${moi.nom}${lieu(moi) ? ' — ' + lieu(moi) : ''} (carte : ${Math.round(moi.x)}, ${Math.round(moi.y)})` : ''}, s'adresse de vive voix à ${vers.nom}${vers.pion && campR !== camp ? ` (ton pion « ${vers.pion} »)` : ''}.`,
    campR === camp ? `Vous êtes du même camp : ${vers.nom} est le personnage que tu joues, à ${vers.distance_m} m de là.`
      : `Son camp croit ${vers.nom} à environ ${vers.distance_m} m de là (carte : ${Math.round(vers.x)}, ${Math.round(vers.y)}). À toi de savoir où il est vraiment.`,
    avant.length ? `\nCe qui s'est déjà dit de vive voix, ce tour et le précédent :\n${avant.join('\n')}` : '',
    `\n${qui} dit :\n« ${dit} »`,
  ].filter(Boolean).join('\n');
  const prompt = fs.readFileSync(abs('prompts', 'parole.md'), 'utf8')
    .replaceAll('{{camp}}', campR).replaceAll('{{joueur}}', repondant).replaceAll('{{tour}}', String(tour)).replaceAll('{{moment}}', P.moment || '')
    .replaceAll('{{vue}}', relVue(ech, campR).replaceAll('\\', '/')).replaceAll('{{chat}}', relChat(campR).replaceAll('\\', '/')).replaceAll('{{scene}}', scene);
  console.log(`  parole : ${siege} parle à ${vers.nom}, ${repondant} répond`);
  const sortie = await lancer({ ...lanceur.ia, minutes: Math.min(lanceur.ia.minutes || 15, 6) }, prompt, bac, { projet: PROJET, bac: bac.replaceAll('\\', '/') });
  const rep = texte(sortie, 1500), muet = !rep || /^\W*(ABSENT|SILENCE)\W*$/i.test(rep);
  ajouterAuFil(camp, { tour, de: 'parole', personnage: vers.id, nom: vers.nom, texte: muet ? 'Pas de réponse.' : rep, ...(muet ? { silence: true } : {}) });
  if (campR !== camp && !muet) ajouterAuFil(campR, { tour, de: repondant, parole: true, vers: { nom: qui }, au_nom_de: vers.nom, texte: rep });
}

// ------------------------------------------------------- le commentateur
// Il commente la partie comme un match, pour un public : il voit TOUT (la vérité du terrain, les ordres des deux
// camps), donc on ne l'entend que depuis la tribune (la page de l'arbitre), jamais sur la page d'un siège.
// Deux prises de parole par tour, hors de la file : « avant » (les feuilles sont rendues : analyse et pronostic)
// et « après » (l'arbitre a résolu : ce qui s'est passé, et ce que valaient ses pronostics).
const relCommentaire = path.join('chat', 'commentaire.jsonl');
// LA TRIBUNE A QUATRE VOIX, au choix du spectateur (POST /api/tribune-mode) : le COMMENTATEUR, l'ANALYSTE des
// mécaniques, le COACH des joueurs IA et le COACH DU MJ (prompts/coach-mj.md). Même fil, mêmes bulles ; chacun sa session.
const relModeTribune = path.join('conseil', 'mode-tribune.json');
const voixTribune = () => { const m = lireOuNul(relModeTribune) || {}; return ['commentateur', 'analyste', 'coach', 'coach_mj'].some((k) => typeof m[k] === 'boolean') ? { commentateur: !!m.commentateur, analyste: !!m.analyste, coach: !!m.coach, coach_mj: !!m.coach_mj } : { commentateur: m.mode === 'commentateur', analyste: m.mode === 'analyste', coach: false, coach_mj: false }; };
// LE COACH DES JOUEURS (prompts/coach.md) examine leurs ordres ; le COACH DU MJ (prompts/coach-mj.md) examine les
// arbitrages et leurs effets sur le réalisme, la stratégie et l'intérêt de la partie.
const nomVoix = (v) => (v === 'analyste' ? "L'analyste" : v === 'coach' ? 'Le coach' : v === 'coach_mj' ? 'Le coach du MJ' : 'Le commentateur');
// Chaque voix a son interrupteur ; plusieurs voix peuvent parler au même tour, ou toutes rester silencieuses.
const voixActives = () => { const v = voixTribune(); return ['commentateur', 'coach', 'analyste', 'coach_mj'].filter((k) => v[k]); };
const modeTribune = () => { const v = voixTribune(); return v.analyste && !v.commentateur ? 'analyste' : 'commentateur'; };      // pour une page d'avant les deux interrupteurs
const aCommenter = (partie, tour) => { const l = lireOuNul('lanceur.json') || {}; return !!l.actif && !!l.commentateur && (!!l.commentateur.toujours || (!!partie.auto && tour <= (partie.auto.jusqu ?? 0)) || Object.values(partie.sieges || {}).every((s) => s.tenu_par === 'ia')); };      // une partie sans aucun joueur humain est une partie de tribune, même si « tout en IA » a été arrêté
// LES VOIX DE LA TRIBUNE TRAVAILLENT EN PARALLÈLE : chacune a sa file, sa session et son dossier de travail.
const filsVoix = {};      // voix → la promesse de sa dernière prise de parole
const voixAuTravail = new Map();      // voix → nombre de prises de parole en cours ou en attente dans sa file (tour_etat.tribune_en_cours)
function parlerVoix(voix, fn) {
  voixAuTravail.set(voix, (voixAuTravail.get(voix) || 0) + 1);
  const p = (filsVoix[voix] || Promise.resolve()).then(fn).finally(() => { const n = (voixAuTravail.get(voix) || 1) - 1; if (n > 0) voixAuTravail.set(voix, n); else voixAuTravail.delete(voix); });
  filsVoix[voix] = p.catch(() => {});
  return p;
}
const voixQuiTravaillent = () => ['commentateur', 'coach', 'analyste', 'coach_mj'].filter((v) => voixAuTravail.has(v));
function commenter(moment, ech, tour) {
  if (!aCommenter(lirePartie(), tour)) return;
  if (!voixActives().length) return;      // les voix sont éteintes : la tribune se tait
  const t = { quoi: 'commentaire-' + moment, ech, tour };
  if (dejaLance(t, 8)) return;
  noterLancement(t, { debut: new Date().toISOString(), fin: null });
  const dejaParle = (voix) => lireLignes(relCommentaire).some((m) => m.de === 'commentateur' && m.moment === moment && Number(m.tour) === Number(tour) && (voix === 'commentateur' ? !m.mode || m.mode === 'commentateur' : m.mode === voix));
  const rendus = voixActives().filter((voix) => !(voix === 'coach_mj' && moment === 'avant') && !dejaParle(voix)).map((voix) => parlerVoix(voix, () => direCommentaire(moment, ech, tour, '', voix))
    .catch((e) => { console.error(`  ${voix} (${moment}, tour ${tour}) : ${e.message.slice(0, 200)}`); throw e; }));
  Promise.allSettled(rendus).then((r) => {
    const rate = r.find((x) => x.status === 'rejected')?.reason;
    noterLancement(t, rate ? { fin: new Date().toISOString(), ok: false, message: String(rate.message || rate).slice(0, 300) } : { fin: new Date().toISOString(), ok: true });
  });
}
// LE COMMENTAIRE D'APRÈS-TOUR MANQUÉ. Une pause de la tribune au moment où l'arbitre finit, ou une relance du serveur
// pendant que le commentateur parle, et le tour reste sans commentaire d'après — donc sans image. À la reprise et au
// démarrage, on regarde le dernier tour résolu : s'il n'a pas eu sa prise de parole d'après, elle part maintenant.
function rattraperCommentaire() {
  try {
    const partie = lirePartie(), ech = partie.echelle || 'ville', tour = Number(partie.echelles?.[ech]?.tour) - 1;
    if (!(tour >= 1) || !aCommenter(partie, tour) || !voixActives().length) return;
    if (!fs.readdirSync(abs('comptes-rendus')).some((f) => f.startsWith('tour-' + deux(tour) + '-'))) return;      // pas encore résolu
    if (!voixActives().some((voix) => !lireLignes(relCommentaire).some((l) => l.de === 'commentateur' && l.moment === 'apres' && Number(l.tour) === tour && (voix === 'commentateur' ? !l.mode || l.mode === 'commentateur' : l.mode === voix)))) return;
    const c = { quoi: 'commentaire-apres', ech, tour }, e = (lireOuNul(REL_LANCEMENTS) || {})[cleLancement(c)];
    if (e && e.serveur === BOOT) return;      // il parle en ce moment, ou il a déjà essayé depuis ce démarrage : pas de relance en boucle
    if (e) oublierLancement(c);
    console.log('  tribune : le tour ' + tour + " n'a pas eu son commentaire d'après, il part maintenant");
    commenter('apres', ech, tour);
  } catch (err) { console.error('  tribune : rattrapage du commentaire manqué (' + String(err.message).slice(0, 140) + ')'); }
}
let commentateurOccupe = 0;
// Un spectateur de la tribune parle au commentateur : la question entre dans le fil, la réponse la suit.
// Hors de « tout en IA » aussi : la tribune voit déjà tout, il n'y a rien à lui cacher.
function questionAuCommentateur(ech, tour, question, vers = null) {      // vers : une voix, 'deux', 'tous' ; sinon les voix actives
  ajouterLigne(relCommentaire, { tour, de: 'public', texte: question, ...(vers ? { vers } : {}) });      // vers : à qui la question est adressée, pour que le fil le dise
  const actives = vers === 'tous' ? ['commentateur', 'coach', 'analyste', 'coach_mj'] : vers === 'deux' ? ['commentateur', 'analyste'] : ['commentateur', 'analyste', 'coach', 'coach_mj'].includes(vers) ? [vers] : voixActives();
  commentateurOccupe++;
  Promise.allSettled((actives.length ? actives : ['commentateur']).map((voix) => parlerVoix(voix, () => direCommentaire('question', ech, tour, question, voix))
    .catch((e) => { console.error(`  ${voix} (question, tour ${tour}) : ${e.message.slice(0, 200)}`); ajouterLigne(relCommentaire, { tour, de: 'table', texte: nomVoix(voix) + " n'a pas répondu : " + e.message.slice(0, 200) }); })))
    .finally(() => { commentateurOccupe--; });
}
async function direCommentaire(moment, ech, tour, question = '', voix = modeTribune()) {
  const lanceur = lireJson('lanceur.json'), c = contexte(ech), cfg = c.cfg;
  const bac = path.join(ATELIER, 'tribune-' + voix);      // un dossier par voix : elles travaillent en même temps
  fs.mkdirSync(bac, { recursive: true });
  for (const f of fs.readdirSync(bac)) fs.rmSync(path.join(bac, f), { recursive: true, force: true });
  const copier = (rel) => { if (!existe(rel)) return; fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true }); fs.cpSync(abs(rel), path.join(bac, rel), { recursive: true }); };
  copier('regles.json'); copier('partie.json');
  for (const k of ['secteurs', 'reperes', 'types']) if (cfg.fichiers[k]) copier(cfg.fichiers[k]);
  copier('donnees/fiches-terrain.json'); copier('donnees/savoir-capitaine.md');
  copier(path.join('etat', sous(ech), 'verite.json')); copier(relVue(ech, 'noirs')); copier(relVue(ech, 'verts'));
  copier(path.join('etat', sous(ech), 'batailles.json')); copier(path.join('etat', sous(ech), 'batailles'));
  for (const d of [path.join('ordres', sous(ech)), 'comptes-rendus']) if (existe(d)) for (const f of fs.readdirSync(abs(d))) if (/^tour-\d+-\w+\.(json|md)$/.test(f)) copier(path.join(d, f));
  copier(relCommentaire); copier(paris.REL);
  if (voix === 'commentateur' && modeRPNarratifActif()) copier('mj/suivi-narratif-rp.md');
  for (const k of ['noirs', 'verts']) copier(path.join('ia', `carnet-${k}.md`));
  const analyste = voix === 'analyste', coach = voix === 'coach', coachMJ = voix === 'coach_mj', technique = analyste || coach || coachMJ;
  if (technique) {      // le livret, le moteur, les consignes de chaque IA, le travail de l'arbitre, et qui reçoit quoi
    copier('regles'); copier('prompts'); copier('serveur.mjs'); copier('ia');
    if (existe('outils')) for (const f of fs.readdirSync(abs('outils'))) if (/\.mjs$/.test(f)) copier(path.join('outils', f));
    if (existe('mj')) for (const f of fs.readdirSync(abs('mj'))) { try { if (fs.statSync(abs('mj', f)).isFile()) copier(path.join('mj', f)); } catch { /* fichier parti entre-temps */ } }
  }
  if (coachMJ && (moment === 'question' || (moment === 'apres' && finDePartie(lirePartie(), ech)))) copier('export-analyse-arbitre-txt');
  if (coach) {
    try {      // la demande exacte envoyée à chaque IA à son dernier lancement (notée par lancer)
      const dD = path.join(ATELIER, 'demandes');
      if (fs.existsSync(dD)) fs.cpSync(dD, path.join(bac, 'demandes'), { recursive: true });
    } catch (err) { console.error('  coach : demandes (' + String(err.message).slice(0, 120) + ')'); }
    try {      // les outils de chaque rôle : la commande et ses arguments, rien d'autre du lanceur
      const outilsRoles = {};
      for (const [k, v] of Object.entries(lanceur)) if (v && typeof v === 'object' && v.commande) outilsRoles[k] = { commande: v.commande, arguments: v.arguments || [], minutes: v.minutes ?? null };
      fs.writeFileSync(path.join(bac, 'lanceur-outils.json'), JSON.stringify(outilsRoles, null, 2));
    } catch (err) { console.error('  coach : outils (' + String(err.message).slice(0, 120) + ')'); }
    try {      // ce que chaque IA trouve dans son dossier de travail : les noms et les tailles, pas le contenu
      const lignes = ['# Les dossiers de travail des IA', '', 'Ce que chaque IA trouvait dans son dossier à son dernier lancement : chemin et taille (octets). Le contenu de ces fichiers est, pour l’essentiel, celui que tu as ici sous le même nom ; la demande qui l’accompagnait est dans demandes/<dossier>.md.', ''];
      const lister = (dir, pre, sortie) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (sortie.length >= 400) return; const p = path.join(dir, e.name); if (e.isDirectory()) lister(p, pre + e.name + '/', sortie); else sortie.push('- ' + pre + e.name + ' (' + fs.statSync(p).size + ')'); } };
      for (const d of fs.readdirSync(ATELIER, { withFileTypes: true })) {
        if (!d.isDirectory() || d.name.startsWith('tribune') || d.name === 'demandes') continue;
        const sortie = []; lister(path.join(ATELIER, d.name), '', sortie);
        lignes.push('## ' + d.name, '', ...sortie, '');
      }
      fs.writeFileSync(path.join(bac, 'dossiers-des-ia.md'), lignes.join('\n'));
    } catch (err) { console.error('  coach : dossiers (' + String(err.message).slice(0, 120) + ')'); }
  }
  let scoreDit = '';
  if (ech === 'ville') { try { scoreDit = scoreDirect.consigne(scoreDirect.etat(RACINE, lirePartie())); } catch { scoreDit = ''; } }
  const bilan = moment === 'apres' && finDePartie(lirePartie(), ech) ? "\n\nLA PARTIE EST FINIE. Cette prise de parole est ton BILAN, pas un commentaire de tour : l'issue et le score final ligne par ligne, le tournant de la partie, le meilleur coup et la pire erreur de chaque camp, l'homme de la partie, ce que chaque général aurait dû faire autrement, et le compte final de tes paris contre ceux de ton public. Tranche TOUS les paris en cours, les tiens et ceux de ton public, y compris ceux qui n'avaient pour échéance que la fin de la partie ; n'en pose pas de nouveau. Six à neuf passages.\n" : '';
  const bilanCoachMJ = moment === 'apres' && finDePartie(lirePartie(), ech) ? `\n\nLA PARTIE EST FINIE. Fais le bilan des tendances du MJ sur cette partie : ses bases d'arbitrage récurrentes, les effets sur réalisme, stratégie et intérêt, les contre-exemples, les limites des traces, puis jusqu'à trois modifications classées par priorité et justifiées.\n` : '';
  const clePrompt = coachMJ ? 'coach-mj' : coach ? 'coach' : analyste ? 'analyste' : 'commentateur';
  const relSession = path.join('conseil', `session-${clePrompt}.json`);
  const consignes = fs.readFileSync(abs('prompts', `${clePrompt}.md`), 'utf8');
  const empreinte = crypto.createHash('sha1').update(consignes).digest('hex').slice(0, 12);
  // LA SESSION NE SE JETTE PLUS QUAND LA CONSIGNE CHANGE. Une consigne retouchée (elles le sont à chaque séance) ouvrait une
  // session neuve : la voix perdait la mémoire de la partie en cours. La consigne est maintenant son PROMPT SYSTÈME, relu à
  // chaque appel : la voix garde sa mémoire et suit la consigne nouvelle dès la prise de parole suivante.
  const ancienne = lireOuNul(relSession), connue = ancienne?.id ? ancienne : null;
  // LE MODÈLE DE CHAQUE VOIX : lanceur.json, commentateur.modeles { commentateur, analyste, coach, coach_mj }. Sans entrée pour une voix,
  // elle garde les arguments communs (le modèle par défaut de la commande).
  const lanceurCommun = confAvecSysteme(lanceur.commentateur, false) || lanceur.commentateur;
  const cleVoix = coachMJ ? 'coach_mj' : coach ? 'coach' : analyste ? 'analyste' : 'commentateur';
  const modeleVoix = lanceur.fournisseur === 'codex' ? lanceur.commentateur.modeles_codex?.[cleVoix] : lanceur.commentateur.modeles?.[cleVoix];
  const lanceurVoix = modeleVoix
    ? lanceur.fournisseur === 'codex'
      ? { ...lanceurCommun, codex: { ...(lanceurCommun.codex || {}), modele: String(modeleVoix) } }
      : { ...lanceurCommun, arguments: [...(lanceurCommun.arguments || []).filter((x, i, t) => x !== '--model' && t[i - 1] !== '--model'), '--model', String(modeleVoix)] }
    : lanceurCommun;
  const sysVoix = ecrireSysteme('tribune-' + clePrompt, consignes.replaceAll('{{tour}}', TOUR_DIT_AU_MESSAGE));
  const session = connue || { id: crypto.randomUUID(), cree_le: new Date().toISOString(), consignes: empreinte };
  const P = lirePartie().echelles[ech];
  const suite = moment === 'question'
    ? `

---
UN SPECTATEUR DE LA TRIBUNE TE PARLE (tour ${tour}, phase ${P.phase}). Il voit les deux camps comme toi : tu ne lui caches rien. Réponds-lui directement, de ta voix de commentateur, en un à quatre passages ; montre sur la carte ce dont tu parles par des gestes quand cela aide. Les batailles et ce que leurs commandants savent sont dans etat/batailles.json et etat/batailles/. Même format que d'habitude : le seul objet JSON { texte, gestes }, avec le champ paris décrit plus bas. S'il te parle de paris, ne te contente pas d'en parler : POSE-les dans le champ paris (nouveaux), ou relève les siens (reponses) — un pari seulement dit dans ton texte n'existe pas.

Ce qu'il te dit : « ${question} »
`
    : moment === 'avant'
    ? `\n\n---\nAVANT LA RÉSOLUTION DU TOUR ${tour}. Les feuilles d'ordres des deux camps viennent d'être rendues (ordres/tour-${deux(tour)}-*.json) ; l'arbitre n'a encore rien résolu. Présente la situation à ton public, analyse ce que chaque général tente, juge ses choix, et donne tes pronostics pour ce tour.\n`
    : `\n\n---\nAPRÈS LA RÉSOLUTION DU TOUR ${tour}. L'arbitre a tranché : la vérité du terrain est à jour (etat/verite.json), les comptes rendus des deux camps sont dans comptes-rendus/tour-${deux(tour)}-*.md. Raconte à ton public ce qui s'est passé, dis ce que valaient tes pronostics d'avant, juge les deux généraux, et annonce ce qu'il faut surveiller au tour suivant (phase : ${P.phase}). L'IMAGE DU TOUR : ajoute à ton objet le champ \`image\`: { "scene": …, "legende": … }. \`scene\` : EN ANGLAIS, 40 à 90 mots, UN instant précis de ce tour tel qu'un photographe de plateau l'aurait saisi — qui (décris les gens par leur allure, leur âge, leur armure, leurs couleurs : le peintre ne connaît aucun nom), où (le lieu tel qu'on le voit), ce qui se passe, l'heure et la lumière, le temps qu'il fait ; rien d'écrit dans l'image. \`legende\` : en français, une ou deux phrases pour ton public, qui disent ce que l'on voit et pourquoi c'est l'instant du tour.\n`;
  const debut = Date.now();
  const suiteAnalyste = moment === 'question'
    ? `\n\n---\nL'AUTEUR DU JEU TE PARLE (tour ${tour}, phase ${P.phase}). Réponds-lui directement, en analyste : va lire dans le moteur, les prompts et le travail de l'arbitre ce qu'il faut pour répondre juste, cite le fichier et la fonction, et propose un changement s'il y a lieu (un seul). Un à quatre passages, même format : le seul objet JSON { texte, gestes }.\n\nCe qu'il te dit : « ${question} »\n`
    : moment === 'avant'
    ? `\n\n---\nAVANT LA RÉSOLUTION DU TOUR ${tour}. Les feuilles d'ordres des deux camps viennent d'être rendues (ordres/tour-${deux(tour)}-*.json) ; l'arbitre n'a encore rien résolu. Analyse ce que ces ordres révèlent du jeu : ce que chaque général et chaque commandant savait en les écrivant et d'où il le tenait, ce que le barème et les règles le poussent à faire, les choix que le jeu lui laisse ou lui retire. Dis quelles résolutions de ce tour mériteront d'être regardées de près.\n`
    : `\n\n---\nAPRÈS LA RÉSOLUTION DU TOUR ${tour}. L'arbitre a tranché : la vérité est à jour (etat/verite.json), son travail est dans mj/ (calculs.jsonl, chronologie-tour-${deux(tour)}.md), les comptes rendus dans comptes-rendus/tour-${deux(tour)}-*.md. Démonte les résolutions qui comptent, pièce par pièce, dans le moteur ; dis ce qui est réaliste et ce qui ne l'est pas, ce que chaque camp a su du résultat, ce que le score a bougé et ce que cela incite à faire. Termine par ta suggestion, une seule (phase suivante : ${P.phase}).\n`;
  const suiteCoach = moment === 'question'
    ? `\n\n---\nL'AUTEUR DU JEU TE PARLE (tour ${tour}, phase ${P.phase}). Réponds-lui directement, en coach : va lire les ordres, les lettres, les demandes faites aux IA (demandes/), leurs consignes (prompts/) et leurs dossiers pour répondre juste, cite l'écrit, le fichier et la phrase, et propose un changement s'il y a lieu (un seul). Un à quatre passages, même format : le seul objet JSON { texte, gestes }.\n\nCe qu'il te dit : « ${question} »\n`
    : moment === 'avant'
    ? `\n\n---\nAVANT LA RÉSOLUTION DU TOUR ${tour}. Les feuilles d'ordres des deux camps viennent d'être rendues (ordres/tour-${deux(tour)}-*.json), avec les lettres aux commandants ; l'arbitre n'a encore rien résolu. Décortique CHAQUE ordre et CHAQUE lettre de ce tour, des deux camps : l'intention, ce qui le rend exécutable ou non, ce que son auteur savait en l'écrivant et ce qu'il n'a pas regardé, ce qu'on lui avait demandé (demandes/), les outils qu'il avait et n'a pas employés. Retiens les écrits les plus instructifs et dis ce qu'il faut changer pour que ces chefs écrivent mieux. Termine par ta proposition, une seule.\n`
    : `\n\n---\nAPRÈS LA RÉSOLUTION DU TOUR ${tour}. L'arbitre a tranché : la vérité est à jour (etat/verite.json), les comptes rendus sont dans comptes-rendus/tour-${deux(tour)}-*.md, ce que les commandants ont fait et rendu dans etat/batailles/. Reprends chaque ordre et chaque lettre du tour à la lumière du résultat : ce qui a été compris, exécuté, déformé ou ignoré, ce que valait la décision avec l'information du moment, ce que chaque chef a appris du résultat et ce qu'il en fera. Dis ce que l'adversaire a offert et qui n'a pas été saisi. Termine par ta proposition, une seule (phase suivante : ${P.phase}).\n`;
  const suiteCoachMJ = moment === 'question'
    ? `\n\n---\nL'AUTEUR DU JEU TE PARLE (tour ${tour}, phase ${P.phase}). Réponds directement à sa question en examinant les arbitrages du MJ. Pour comparer des parties, consulte l'index et les volumes du dossier export-analyse-arbitre-txt; distingue les règles archivées du code actuel. Cite les tours et les fichiers, qualifie le niveau de preuve, et propose au plus une modification ciblée si les éléments l'appellent. Réponds par le seul objet JSON { texte, gestes }, un à quatre passages.\n\nQuestion : « ${question} »\n`
    : moment === 'apres'
    ? `\n\n---\nAPRÈS LA RÉSOLUTION DU TOUR ${tour}. N'analyse que les arbitrages effectivement tranchés. Relie les ordres et les faits connus du MJ à la règle applicable, au dossier, à la chronologie, aux calculs et dés, à l'état produit et aux rapports des camps. Sépare les choix du MJ des effets automatiques du moteur. Examine réalisme, espace stratégique et intérêt ludique, y compris les compromis. Nomme les bases observables du jugement (texte, but de la règle, moteur, réalisme, précédent, cohérence dramatique) et le degré de preuve. Retient un à trois cas révélateurs, pas un résumé du tour ; propose une modification précise seulement si les preuves le justifient.\n`
    : '';
  const demandeCoach = !coach ? '' : (connue ? "Rappel : tu es le coach de la tribune ; tu parles à l'auteur du jeu, des joueurs IA (les deux souverains et leurs commandants) : tu décortiques chaque ordre et chaque lettre du tour, tu dis ce que le chef savait, ce qui lui manquait, ce qu'on lui a demandé et les outils qu'il avait, avec UNE SEULE proposition concrète par réponse au plus (la plus utile, en dernier), pour plus de niveau stratégique et de réalisme ; tu réponds par le seul objet JSON { texte, gestes }, trois à six passages terminés chacun par un renvoi [n]." : consignes.replaceAll('{{tour}}', String(tour))) + suiteCoach + (bilan ? "\n\nLA PARTIE EST FINIE. Cette prise de parole est ton BILAN DE COACH : pour chaque souverain et pour les commandants de chaque camp, ce qu'ils ont bien fait, leur défaut récurrent d'un tour à l'autre (dans leurs ordres et leurs lettres), ce qui leur a manqué (information, outil, consigne), et la liste ordonnée des changements que tu ferais à ce qu'ils reçoivent avant la prochaine partie." : '');
  const demandeCoachMJ = !coachMJ ? '' : (connue ? "Rappel : tu es le coach du MJ. Distingue choix discrétionnaire, application ou interprétation de règle, calcul du moteur et jet. Évalue les effets sur le réalisme, les choix stratégiques et l'intérêt de la partie. Cite les pièces, indique les limites des traces et ne propose qu'une modification ciblée si elle est justifiée. Tu réponds par le seul objet JSON { texte, gestes } ; gestes seulement pour la carte actuelle." : consignes.replaceAll('{{tour}}', String(tour))) + suiteCoachMJ + bilanCoachMJ;
  if (technique) {      // ni pari, ni image, ni pouces : une analyse, plus longue à préparer (il lit le moteur)
    const sortieA = await lancer({ ...lanceurVoix, minutes: (coachMJ && lanceur.commentateur.minutes_coach_mj) || (coach && lanceur.commentateur.minutes_coach) || lanceur.commentateur.minutes_analyste || Math.max(15, lanceur.commentateur.minutes || 8) },
      coachMJ ? demandeCoachMJ : coach ? demandeCoach : ((connue ? "Rappel : tu es l'analyste de la tribune ; tu parles à l'auteur du jeu, des mécaniques à l'œuvre (résolutions lues dans le moteur, incitations du barème, qui savait quoi et pourquoi), avec UNE SEULE suggestion concrète par réponse au plus (la plus importante, en dernier), pour un jeu réaliste et intéressant tactiquement ; tu réponds par le seul objet JSON { texte, gestes }, trois à six passages terminés chacun par un renvoi [n]." : consignes.replaceAll('{{tour}}', String(tour))) + suiteAnalyste + scoreDit + (bilan ? "\n\nLA PARTIE EST FINIE. Cette prise de parole est ton BILAN D'ANALYSTE : les trois mécaniques qui ont le plus pesé sur l'issue, ce que le barème a récompensé et puni, ce qui a manqué de réalisme, et la liste ordonnée des changements que tu ferais avant la prochaine partie." : '')), bac,
      { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id', systeme: sysVoix });
    if (!connue) ecrireJson(relSession, session);
    const iA = sortieA.indexOf('{'), jA = sortieA.lastIndexOf('}');
    let dA = null;
    if (iA >= 0 && jA > iA) { try { dA = JSON.parse(sortieA.slice(iA, jA + 1)); } catch { dA = null; } }
    if (!dA || typeof dA.texte !== 'string') dA = { texte: sortieA, gestes: [] };
    const veriteA = lireOuNul(path.join('etat', sous(ech), 'verite.json'));
    const rejetsA = [], gestesA = validerGestes(c, { forces: veriteA?.pions || ['noirs', 'verts'].flatMap((k) => lireVue(ech, k)?.forces || []), observations: [] }, dA.gestes, rejetsA, 16);
    ajouterLigne(relCommentaire, { tour, de: 'commentateur', mode: voix, moment, texte: texte(dA.texte, 9000), gestes: gestesA, rejets: rejetsA, duree_s: Math.round((Date.now() - debut) / 1000) });
    return;
  }
  const sortie = await lancer(lanceurVoix, (connue ? 'Rappel : tu es le commentateur de la tribune ; tu réponds par le seul objet JSON { texte, gestes }, quatre à sept passages terminés chacun par un renvoi [n] ; pioche dans ton répertoire (chiffres, prévision, autre stratégie, parties passées, drôlerie) ce qui convient à ce tour, et varie.' : consignes.replaceAll('{{tour}}', String(tour))) + suite + scoreDit + bilan + (ech !== 'ville' ? '' : paris.consigne(paris.lire(RACINE, lirePartie()), moment, tour)) + pouces.consigne(pouces.lire(RACINE, lirePartie())), bac,
    { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id', systeme: sysVoix });
  if (!connue) ecrireJson(relSession, session);
  const i = sortie.indexOf('{'), j = sortie.lastIndexOf('}');
  let d = null;
  if (i >= 0 && j > i) { try { d = JSON.parse(sortie.slice(i, j + 1)); } catch { d = null; } }
  if (!d || typeof d.texte !== 'string') d = { texte: sortie, gestes: [] };
  // il montre ce qu'il veut de la vérité : tous les pions des deux camps sont désignables
  const verite = lireOuNul(path.join('etat', sous(ech), 'verite.json'));
  const pions = verite?.pions || ['noirs', 'verts'].flatMap((k) => lireVue(ech, k)?.forces || []);
  const rejets = [];
  const gestes = validerGestes(c, { forces: pions, observations: [] }, d.gestes, rejets, 16);
  // l'image du tour : une scène décrite par le commentateur après la résolution, peinte par Ideogram (outils/image-tour.mjs).
  // Un échec ne retient pas le commentaire : il part sans image, et le journal dit pourquoi.
  // ses paris : ceux qu'il tranche, ceux qu'il pose (outils/paris.mjs, etat/paris.json)
  const sesParis = ech !== 'ville' ? null : paris.appliquer(RACINE, lirePartie(), d.paris, moment, tour);
  let image = null;
  const scene = moment === 'apres' && d.image && typeof d.image.scene === 'string' ? d.image.scene : '';
  if (scene && lanceur.commentateur.image !== false) {
    try { image = { url: '/' + await peindreTour({ racine: RACINE, tour, scene }), legende: texte(d.image.legende, 600) }; }
    catch (e) { console.error(`  commentateur : image du tour ${tour} non peinte — ${String(e.message).slice(0, 200)}`); }
  }
  ajouterLigne(relCommentaire, { tour, de: 'commentateur', moment, texte: texte(d.texte, 6000), gestes, rejets, ...(image ? { image } : {}), ...(sesParis ? { paris: sesParis } : {}), duree_s: Math.round((Date.now() - debut) / 1000) });
}

// ------------------------------------------------------- le conseiller de guerre
// Un par camp. Il aide le joueur à bâtir ses ordres : un court texte, et des propositions au format d'un
// ordre, que la page dessine en pointillé. Il tourne dans un dossier fermé (lecture seule) qui ne contient
// que la vue de son camp, la carte, les fiches de terrain, les règles de table, les feuilles et brouillons
// de son camp, et son propre fil. Jamais la vérité, ni mj/, ni l'autre camp, ni le livret.
function ajouterLigne(rel, message) {
  fs.mkdirSync(path.dirname(abs(rel)), { recursive: true });
  fs.appendFileSync(abs(rel), JSON.stringify({ quand: new Date().toISOString(), ...message }) + '\n');
}
function lireLignes(rel) {
  try { return fs.readFileSync(abs(rel), 'utf8').split('\n').filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; }
}
function copierImageCodexDuChef(chemin, tour, camp) {
  const dossierGenere = path.resolve(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'generated_images');
  const source = path.resolve(String(chemin || ''));
  const relatif = path.relative(dossierGenere, source);
  if (!relatif || relatif.startsWith('..') || path.isAbsolute(relatif)) throw new Error('chemin image hors de CODEX_HOME/generated_images');
  const ext = path.extname(source).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || !fs.existsSync(source)) throw new Error('fichier image Codex introuvable ou format refusé');
  const nom = `chef-${camp}-tour-${deux(tour)}${ext}`;
  const destination = path.join(abs('tribune'), nom);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  if (!fs.existsSync(destination)) fs.copyFileSync(source, destination);
  return `tribune/${nom}`;
}
function remplirBacConseil(camp, ech, siege = null) {
  const partie = lirePartie(), cfg = contexte(ech).cfg;
  const bac = path.join(ATELIER, `conseil-${cleConseil(camp, siege)}`);      // un dossier par joueur : deux chefs peuvent travailler en même temps
  fs.mkdirSync(bac, { recursive: true });
  for (const f of fs.readdirSync(bac)) fs.rmSync(path.join(bac, f), { recursive: true, force: true });
  const copier = (rel) => {
    if (!existe(rel)) return;
    fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true });
    fs.cpSync(abs(rel), path.join(bac, rel), { recursive: true });
  };
  copier('regles.json'); copier('partie.json'); copier(path.join('echelles', `${ech}.json`));
  for (const k of ['secteurs', 'reperes', 'types']) if (cfg.fichiers[k]) copier(cfg.fichiers[k]);
  copier('donnees/fiches-terrain.json'); copier('donnees/savoir-capitaine.md'); copier('regles/atouts.md');
  copier(relVue(ech, camp));
  if (existe(relConseil(camp, siege))) { fs.mkdirSync(path.dirname(path.join(bac, relConseil(camp))), { recursive: true }); fs.cpSync(abs(relConseil(camp, siege)), path.join(bac, relConseil(camp))); }
  { const zc = zonesPourLeChef(ech, camp);
    if (zc) { fs.mkdirSync(path.join(bac, 'etat'), { recursive: true }); fs.writeFileSync(path.join(bac, 'etat', `zones-${camp}.json`), JSON.stringify(zc, null, 2) + '\n'); } }
  { const p = vuePubliee(ech, camp); if (p) fs.cpSync(abs(p), path.join(bac, relVue(ech, camp))); }      // tour résolu par zones : la vue du moment
  // Avant le premier calcul des vues (tour 1), la vue ne dit rien des cavaliers : le chef des armées lirait « deux » dans
  // les règles sans voir les messagers achetés. On inscrit le compte du départ dans SA copie de la vue, jamais dans la vraie.
  try {
    const fv = path.join(bac, relVue(ech, camp));
    if (ech === 'ville' && fs.existsSync(fv)) {
      const vue = JSON.parse(fs.readFileSync(fv, 'utf8'));
      const cav = !vue.cavaliers && cavaliersAuDepart(cfg, camp);
      if (cav) { vue.cavaliers = { ...cav, _note: "compte du départ : aucun cavalier n'est encore parti" }; fs.writeFileSync(fv, JSON.stringify(vue, null, 2) + '\n'); }
    }
  } catch { /* la vue reste telle quelle */ }
  for (const sg of Object.keys(partie.sieges)) if (partie.sieges[sg].camp === camp) copier(relSorts(sg));
  const sieges = Object.keys(partie.sieges).filter((s) => partie.sieges[s].camp === camp);
  for (const d of [path.join('ordres', sous(ech)), path.join('brouillons', sous(ech)), 'comptes-rendus']) {
    if (!existe(d)) continue;
    for (const f of fs.readdirSync(abs(d))) {
      const mien = d === 'comptes-rendus' ? f.endsWith(`-${camp}.md`) : sieges.some((s) => f.endsWith(`-${s}.json`));
      if (mien) copier(path.join(d, f));
    }
  }
  return bac;
}
// Le plan du château (donnees/donjon.json) est posé sur la carte : chaque lieu a un point en mètres de carte.
function pointLieuChateau(plan, l) {
  if (Array.isArray(l.monde)) return l.monde;
  if (l.ailleurs || !plan.monde) return null;
  const f = l.forme || {}, moy = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
  const p = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? [f.cercle[0], f.cercle[1]] : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return p ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * p[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * p[1])] : null;
}
// Les lieux du château qu'un camp connaît ('arbitre' : tous ; sans camp : ceux que tout le monde connaît), avec leur point.
function lieuxChateau(camp = null) {
  const plan = lirePlanChateau();
  if (!plan?.monde) return [];
  const connu = (l) => camp === 'arbitre' || !Array.isArray(l.connu_de) || (camp ? l.connu_de.includes(camp) : false);
  return plan.lieux.filter((l) => connu(l) && !l.sans_nom).map((l) => ({ id: l.id, nom: l.nom, point: pointLieuChateau(plan, l) })).filter((l) => l.point);
}
function lieuChateau(nom, camp = null) {
  if (nom == null) return null;
  const norme = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(le |la |les |l')/, '').trim();
  return lieuxChateau(camp).find((l) => l.id === nom || norme(l.nom) === norme(nom)) || null;
}
// Où la page pose le pion d'une troupe qui a des « postes » au château : au point de son poste le plus nombreux (parmi
// les lieux que le camp connaît). Les gestes doivent viser ce point-là, pas la position brute de la vue. « voulu » : un
// détachement précis, par le nom ou l'id de son lieu.
function pointDuPoste(o, camp, voulu = null) {
  if (!Array.isArray(o?.postes) || !o.postes.length) return null;
  const plan = lirePlanChateau();
  if (!plan?.monde) return null;
  const connu = (l) => camp === 'arbitre' || !Array.isArray(l.connu_de) || (camp ? l.connu_de.includes(camp) : false);
  const lieux = new Map(plan.lieux.filter(connu).map((l) => [l.id, l])), places = o.postes.filter((p) => lieux.has(p.lieu));
  if (!places.length) return null;
  const rendre = (p, precis) => { const l = lieux.get(p.lieu), pt = pointLieuChateau(plan, l); return pt ? { x: pt[0], y: pt[1], lieu: l.nom, ...(precis ? { poste: l.id } : {}) } : null; };
  if (voulu != null) { const lc = lieuChateau(String(voulu), camp), p = lc && places.find((q) => q.lieu === lc.id); if (p) return rendre(p, true); }
  return rendre(places.reduce((a, b) => ((b.effectif || 0) > (a.effectif || 0) ? b : a)), false);
}
// Un lieu désigné par le conseiller : des coordonnées, un repère par son nom, ou un secteur par son id ou son nom.
function resoudreLieu(c, l, camp = null) {
  if (!l) return null;
  const norme = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  if (typeof l === 'string') l = { repere: l, secteur: l };
  if (Number.isFinite(l.x) && Number.isFinite(l.y)) return c.rattacher(l.x, l.y);
  const r = l.repere && c.reperes.find((x) => norme(x.nom) === norme(l.repere));
  if (r) return c.rattacher(r.x, r.y);
  const s = l.secteur && c.secteurs.find((x) => x.id === l.secteur || norme(x.nom) === norme(l.secteur));
  if (s && s.centre) return c.rattacher(s.centre[0], s.centre[1]);
  const lc = lieuChateau(l.chateau ?? l.repere ?? l.secteur, camp);      // un lieu du plan du château, par son nom ou son id
  if (lc) {      // le lieu de l'ordre se lit « Le Donjon Rouge — Escalier de la courtine », et garde l'id du lieu du plan
    const r = c.rattacher(lc.point[0], lc.point[1]);
    r.repere = { nom: lc.nom, distance_m: 0, distance_texte: '', direction: null };
    r.chateau = lc.id;
    r.texte = `${r.secteur ? r.secteur.nom : 'Le Donjon Rouge'} — ${lc.nom}`;
    return r;
  }
  return null;
}
// Une chose qu'on montre sur la carte, désignée par son identifiant : pion du camp, observation du camp, secteur,
// repère. Rend { genre, id, nom, x, y }, ou null si cela n'existe pas ou si le camp ne le voit pas.
function resoudreRef(c, vue, r) {
  if (r == null) return null;
  const forces = new Map((vue.forces || []).map((f) => [f.id, f])), observations = new Map((vue.observations || []).map((o) => [o.id, o]));
  const lcDe = (n) => { const lc = lieuChateau(n, vue.camp || null); return lc ? { genre: 'repere', id: lc.nom, nom: lc.nom, x: lc.point[0], y: lc.point[1] } : null; };
  if (typeof r === 'string' && !forces.has(r) && !observations.has(r) && lcDe(r)) return lcDe(r);
  if (r.chateau != null) return lcDe(String(r.chateau));
  if (typeof r === 'string') r = forces.has(r) ? { unite: r } : observations.has(r) ? { observation: r } : c.secteurs.some((s) => s.id === r) ? { secteur: r } : { repere: r };
  if (r.genre && r.id != null) r = { [r.genre]: r.id };
  if (r.unite != null) {
    const f = forces.get(String(r.unite)), p = f?.a_bord_de ? forces.get(f.a_bord_de) : f;
    if (!f || !p || p.x == null) return null;
    const q = f.a_bord_de ? null : pointDuPoste(f, vue.camp || null, r.poste ?? r.lieu ?? null);
    return { genre: 'unite', id: f.id, nom: f.nom, x: q?.x ?? p.x, y: q?.y ?? p.y, ...(q ? { lieu: q.lieu } : {}), ...(q?.poste ? { poste: q.poste } : {}) };
  }
  if (r.observation != null) {
    const o = observations.get(String(r.observation));
    if (!o || o.x == null) return null;
    const q = pointDuPoste(o, vue.camp || null, r.poste ?? r.lieu ?? null);
    return { genre: 'observation', id: o.id, nom: o.titre, x: q?.x ?? o.x, y: q?.y ?? o.y, ...(q ? { lieu: q.lieu } : {}), ...(q?.poste ? { poste: q.poste } : {}) };
  }
  if (r.secteur != null) {
    const l = resoudreLieu(c, { secteur: String(r.secteur) });
    return l?.secteur ? { genre: 'secteur', id: l.secteur.id, nom: l.secteur.nom, x: l.x, y: l.y } : null;
  }
  if (r.repere != null) {
    const l = resoudreLieu(c, { repere: String(r.repere) });
    return l?.repere ? { genre: 'repere', id: l.repere.nom, nom: l.repere.nom, x: l.x, y: l.y } : lcDe(String(r.repere));
  }
  return null;
}
// Le mode « aide de camp » du chef des armées : il informe et il écrit sous la dictée, il ne conseille pas. La consigne est
// ajoutée À LA FIN de ce qu'il reçoit (elle prime sur le reste), et le serveur ôte de sa réponse ce qui serait un avis.
const MODE_ADC = 'aide-de-camp';
const CONSIGNE_ADC = `
=== MODE « AIDE DE CAMP » — CETTE CONSIGNE PRIME SUR TOUT CE QUI PRÉCÈDE ===
Ton souverain commande SEUL. Tu es ses yeux, sa mémoire et sa plume. Tu ne donnes AUCUN avis, AUCUNE suggestion.
CE QUE TU DONNES DE TOI-MÊME, sans qu'on te le demande, pour qu'il n'ait rien à chercher :
- les rapports des cavaliers : qui, de quand, écrit avant ou après quel événement, et ce que chaque commandant a ordonné à sa bataille ;
- ce qui a changé depuis l'heure d'avant, en faits ;
- les demandes des commandants, telles qu'ils les ont dites ;
- ce qui attend sa main : ordres posés non validés, batailles sans mission, lettres non parties, cavaliers libres, délai avant qu'une lettre agisse ;
- ce qu'on ne sait pas (de quand date la dernière vue de tel lieu, ce qu'aucun rapport ne couvre) ;
- les faits de règle qui touchent ce qu'il regarde ou ordonne : portées, durées, coûts, conditions d'un atout. Des chiffres, sans verdict.
CE QUE TU NE FAIS JAMAIS : recommander, déconseiller, classer des options, dire ce qui presse ou ce qu'il faudrait faire, écrire « je prendrais », « je conseille », « il faut », « mieux vaut », « je vous garderais ». Aucun plan de ton cru (\`plans\` absent, sauf s'il te dicte le sien : tu l'écris tel qu'il le dit). Aucun ordre ni aucune lettre de ton initiative. Pas de \`plan_etat\`, pas de \`hypothese\`. À la place de « ce qui presse », tu dis « ce qui attend votre main ».
QUAND IL ORDONNE : respecte exactement son objectif, ses priorités et les limites qu'il nomme. Distingue la dictée de la délégation de rédaction. S'il dicte une phrase ou une condition précise, conserve-la sans l'affaiblir. S'il demande d'« écrire », « détailler », « compléter » ou « reformuler » une lettre, il te délègue sa rédaction : pars de son intention, du plan choisi, de la lettre existante et des faits connus ; écris les quatre champs de façon complète et opérationnelle. Ajoute des précisions de conduite et de compte rendu qui servent cette mission, sans inventer de fait, de chiffre, de nouvel objectif ni de décision stratégique. Ne laisse pas les champs vides par simple littéralisme ; si une limite ou un imprévu ne peut pas être déduit sans changer l'intention, reste prudent et formule une règle conditionnelle simple. Pose UNE question seulement si la bataille, l'objectif ou un choix stratégique manque réellement.
RÉVISION DES LETTRES : les lettres visibles dans le panneau restent modifiables par le joueur avant qu'il rende sa feuille. S'il demande de les détailler ou de corriger une lettre déjà écrite, reprends la lettre concernée et renvoie-la dans \`messages\` pour la même bataille : elle remplace la version précédente. Ne réponds pas qu'elle est irrévocablement partie et ne lui demande pas de redonner les éléments déjà présents. Dans ton texte, dis brièvement ce que tu as complété et pour quelle bataille. Si le commandant a déjà reçu un message de vive voix, présente la nouvelle version comme une précision qui lui sera transmise, jamais comme si l'ancienne n'avait pas existé.
MISE EN FORME DES LETTRES : dans les champs de lettre, utilise avec mesure \`**gras**\` pour les consignes, limites et échéances décisives, et \`*italique*\` pour une réserve ou une condition. Un ou deux emojis bien choisis peuvent servir de repères (⚠️ limite, ⏳ échéance), mais restent facultatifs. Pas de décoration à chaque phrase, pas de balises HTML : les champs restent du texte JSON simple.
FORME DE TA RÉPONSE AU SOUVERAIN : réponds d'abord à sa demande, dans une voix directe et naturelle. Pour un ordre exécuté, indique en une ou deux phrases ce que tu as écrit, à qui, et le délai utile ; ne récite pas tout le rapport du tour. Ne transforme pas une instruction claire en question et ne fais pas attendre le souverain pour un détail que tu peux tirer de son plan ou de la situation connue.
S'IL TE DEMANDE TON AVIS : tu réponds en une phrase que dans ce mode tu ne conseilles pas, puis tu donnes les faits utiles à sa décision.
DEMANDES DES COMMANDANTS : DIS-LES DANS TON TEXTE, jamais « trois demandes attendent votre réponse » sans les dire. Une phrase par commandant, avec ses mots, à la suite de son rapport : qui demande quoi. Ne retiens que les demandes PERTINENTES : laisse de côté celles qui n'en sont pas (« rien de pressant », « je ne demande rien »), celles qui ont déjà reçu réponse, et celles qu'une lettre déjà partie règle. Quand ce qu'on sait dépasse une demande, dis le fait à côté (« il demande si Dreamfyre est encore dans la Fosse : elle est morte, il l'ignore ») ; quand une demande dépend d'un fait que tu connais, donne ce fait (« il demande des flèches : le train en porte, il est à la Grange »). Tu ne dis jamais quoi répondre. Mets ces mêmes demandes, et elles seules, dans \`reponses\` avec "reponse": "à écrire" et sans "avis" : c'est lui qui écrit la réponse.
S'il te parle en cours de tour et qu'une demande pertinente reste sans réponse, rappelle-la en une phrase à la fin.
`;
// Le mode d'écoute de chaque siège, et ce que le joueur a fait de chaque proposition (acceptée, refusée…).
const relModes = path.join('conseil', 'modes.json');
const relSorts = (siege) => path.join('conseil', `sorts-${siege}.json`);
function modeDe(siege, cfg) {
  const m = (lireOuNul(relModes) || {})[siege];
  return cfg.conseiller?.modes?.[m] ? m : cfg.conseiller?.defaut || 'conseiller';
}
// Les propositions encore sur la carte pour un siège : on rejoue le fil (ajouts, corrections, retraits), moins ce que le joueur a réglé.
function propositionsVivantes(camp, siege, tour = null) {
  const vivantes = new Map(), sorts = lireOuNul(relSorts(siege)) || {};
  for (const m of lireLignes(relConseil(camp, siege))) {
    if (m.de !== 'conseiller' || m.pour !== siege || (tour != null && m.tour !== tour)) continue;
    for (const id of m.carte?.retirer || []) vivantes.delete(id);
    for (const pr of m.carte?.ajouter || []) vivantes.set(pr.id, pr);
  }
  for (const id of Object.keys(sorts)) vivantes.delete(id);
  return vivantes;
}
function propositionsReglees(ech, camp, siege, tour) {
  const ids = new Map(), sorts = lireOuNul(relSorts(siege)) || {};
  for (const m of lireLignes(relConseil(camp, siege))) {
    if (m.de !== 'conseiller' || m.pour !== siege || m.tour !== tour) continue;
    for (const id of m.carte?.retirer || []) ids.set(id, { retiree: true });
    for (const pr of m.carte?.ajouter || []) ids.set(pr.id, { proposition: pr });
  }
  const brouillon = lireOuNul(relBrouillon(ech, tour, siege));
  const rendue = lireOuNul(relFeuille(ech, tour, siege));
  return [...ids].flatMap(([id, x]) => {
    const statut = sorts[id];
    if (!statut && !x.retiree) return [];
    const p = x.proposition || {};
    const correspond = (o) => o?.unite?.id === p.unite && (!p.verbe?.id || o?.verbe?.id === p.verbe.id);
    const etat = statut || 'retirée du fil';
    const suite = etat === 'validée'
      ? rendue?.ordres?.some(correspond) ? 'présente dans la feuille rendue' : (brouillon?.ordres || []).some(correspond) ? 'inscrite au brouillon, pas dans la dernière feuille rendue' : 'validée, mais absente du brouillon et de la dernière feuille rendue'
      : etat;
    return [`${id} — ${p.unite_nom || p.unite || 'ordre'} : ${suite}`];
  }).slice(-12);
}
const sansAccents = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Un message du conseiller est un objet à champs toujours présents : texte, surbrillance, carte.
// On le vérifie comme une feuille : identifiants existants, et seulement ce que le camp a le droit de voir.
function lireReponseConseil(c, sortie, siege, ech) {
  const i = sortie.indexOf('{'), j = sortie.lastIndexOf('}');
  let d = null;
  if (i >= 0 && j > i) { try { d = JSON.parse(sortie.slice(i, j + 1)); } catch { d = null; } }
  if (!d || typeof d !== 'object') d = { texte: sortie, surbrillance: [], carte: {} };
  const partie = lirePartie(), camp = partie.sieges[siege].camp, P = partie.echelles[ech];
  const vue = lireVue(ech, camp) || { forces: [], observations: [] };
  const forces = new Map(vue.forces.map((f) => [f.id, f]));
  const miennes = new Map(vue.forces.filter((f) => commande(c.cfg, siege, f)).map((f) => [f.id, f]));
  const observations = new Map((vue.observations || []).map((o) => [o.id, o]));
  const cibleVisible = (brute) => {
    if (!brute || typeof brute !== 'object') return null;
    const genre = sansAccents(brute.genre || (brute.observation != null ? 'observation' : brute.force != null || brute.unite != null ? 'force' : ''));
    const id = String(brute.id ?? brute.observation ?? brute.force ?? brute.unite ?? '');
    if (genre === 'observation' && observations.has(id)) return { genre: 'observation', id, nom: texte(brute.nom, 160) || observations.get(id).titre };
    if (genre === 'force' && forces.has(id)) return { genre: 'force', id, nom: texte(brute.nom, 160) || forces.get(id).nom };
    return null;
  };
  const cibleDeProposition = (o, uniteId) => {
    const directe = cibleVisible(o?.cible);
    if (o?.cible != null) return directe;
    // Le chef indique souvent sa cible par une flèche plutôt que dans la carte de l'ordre.
    // On ne rattache cette cible que si une seule flèche part de l'unité concernée.
    const fleches = (Array.isArray(d.gestes) ? d.gestes : []).filter((g) => sansAccents(g?.type) === 'fleche'
      && String(g?.de?.id ?? g?.de?.unite ?? '') === String(uniteId));
    const cibles = [...new Map(fleches.map((g) => cibleVisible(g?.vers)).filter(Boolean).map((x) => [`${x.genre}|${x.id}`, x])).values()];
    return cibles.length === 1 ? cibles[0] : null;
  };
  const verbes = c.cfg.verbes[P.phase] || Object.values(c.cfg.verbes)[0];
  const tonDe = (t) => (['alerte', 'suggestion'].includes(t) ? t : 'info');
  const texteDit = texte(typeof d.texte === 'string' ? d.texte : '', 3000);

  // ---- la carte : propositions ajoutées (ou corrigées, même id) et retirées
  const brouillonLu = lireOuNul(relBrouillon(ech, P.tour, siege));
  const vivantes = propositionsVivantes(camp, siege, P.tour);
  const ajouter = [];
  const servies = new Set((brouillonLu?.ordres || []).map((o) => o.unite));
  let places = limiteOrdres(c.cfg, P.phase, siege) - (brouillonLu?.ordres || []).length;
  const bataillesChef = ech === 'ville' ? bataillesPour(c, camp, vue.forces, siege) : [];
  // camp qui écrit à ses commandants : une troupe de bataille ne reçoit plus d'ordre du chef des armées, sa bataille reçoit un message
  const parMessages = messagesCmd.pourSiege(ech, siege), enBataille = new Set(bataillesChef.flatMap((b) => b.membres.map((m) => m.id))), refusBataille = [];
  for (const o of Array.isArray(d.carte?.ajouter) ? d.carte.ajouter.slice(0, 14) : []) {
    const batP = o?.bataille ? bataillesChef.find((b) => b.id === (o.bataille.id ?? o.bataille) && b.a_moi) : null;
    const f = miennes.get(batP ? batP.chef.pion : (o?.unite?.id ?? o?.unite));
    if (!f) continue;                                   // il ne propose que pour les pions du siège qui demande
    if (parMessages && !o.action && (batP || enBataille.has(f.id))) { refusBataille.push(`ordre « ${texte(String(o.id || ''), 24)} » écarté : ${f.nom} est dans une bataille, on écrit à son commandant`); continue; }
    const liste = (verbes[categorieDe(c, f.type)] || verbes.colonne || []).filter((x) => !Array.isArray(x.types) || x.types.includes(f.type));      // « types » : un verbe réservé à certains pions
    const vid = typeof o.verbe === 'string' ? o.verbe : o.verbe?.id;
    const v = liste.find((x) => x.id === vid) || liste.find((x) => sansAccents(x.libelle) === sansAccents(vid || o.verbe?.libelle));
    const id = texte(String(o.id || ''), 24).replace(/[^\w-]/g, '') || crypto.randomUUID().slice(0, 8);
    // une proposition peut aussi modifier ou retirer un ordre déjà dans la feuille (désigné par son rang)
    const rang = Number(o.ordre), vise = Number.isInteger(rang) ? brouillonLu?.ordres?.[rang - 1] : null;
    const action = vise && ['remplacer', 'retirer'].includes(o.action) ? o.action : 'ajouter';
    // la limite d'ordres de la phase : un ordre de plus que la feuille n'en peut tenir reste une proposition
    let hors_limite = false;
    if (action === 'retirer') places++;
    else if (action === 'ajouter' && !servies.has(f.id)) { if (places > 0) { places--; servies.add(f.id); } else hors_limite = true; }
    ajouter.push({
      id, action, hors_limite, ordre: vise ? rang : null, ordre_cle: vise?.cle || null,
      option: texte(o.option, 60), unite: action === 'ajouter' ? f.id : (miennes.get(vise.unite)?.id || f.id), unite_nom: action === 'ajouter' ? f.nom : (miennes.get(vise.unite)?.nom || f.nom),
      verbe: v ? { id: v.id, libelle: v.libelle, libre: false } : { id: 'autre', libelle: texte(typeof o.verbe === 'string' ? o.verbe : o.verbe?.libelle, 120) || 'À préciser', libre: true },
      lieu: resoudreLieu(c, o.lieu, camp), cible: cibleDeProposition(o, f.id),
      quand: texte(o.quand, 160), but: texte(o.but, LONG), condition: texte(o.condition, LONG), risque: texte(o.risque, 300),
      bataille: batP ? { id: batP.id, nom: batP.nom } : null, roles: texte(o.roles, 300), arret: texte(o.arret, 300),
      suite: o.suite && typeof o.suite === 'object' && texte(typeof o.suite.verbe === 'string' ? o.suite.verbe : o.suite.verbe?.libelle, 160)
        ? { verbe: texte(typeof o.suite.verbe === 'string' ? o.suite.verbe : o.suite.verbe.libelle, 160), lieu: resoudreLieu(c, o.suite.lieu, camp), si: texte(o.suite.si ?? o.suite.condition, 300) } : null,
    });
  }
  const retirer = (Array.isArray(d.carte?.retirer) ? d.carte.retirer : []).map((x) => String(x)).filter((id) => vivantes.has(id)).slice(0, 30);
  const connues = new Set([...vivantes.keys(), ...ajouter.map((x) => x.id)]);

  // ---- la surbrillance : ce dont il parle
  const surbrillance = [], vus = new Set(), rejets = [...refusBataille];
  const poser = (e) => { const cle = e.genre + '|' + e.id; if (!vus.has(cle)) { vus.add(cle); surbrillance.push(e); } };
  const brouillon = lireOuNul(relBrouillon(ech, P.tour, siege));
  for (const e of Array.isArray(d.surbrillance) ? d.surbrillance.slice(0, 24) : []) {
    const genre = sansAccents(e?.genre), id = e?.id, ton = tonDe(e?.ton);
    if (genre === 'unite' && forces.has(id)) poser({ genre: 'unite', id, ton, nom: forces.get(id).nom });
    else if (genre === 'observation' && observations.has(id)) poser({ genre: 'observation', id, ton, nom: observations.get(id).titre });
    else if (genre === 'secteur' || genre === 'repere') {
      const l = resoudreLieu(c, genre === 'secteur' ? { secteur: id } : { repere: id });
      if (l) poser({ genre, id: genre === 'secteur' ? l.secteur?.id : l.repere?.nom, ton, nom: genre === 'secteur' ? l.secteur?.nom : l.repere?.nom, x: l.x, y: l.y }); else rejets.push(`${genre} « ${id} » inconnu`);
    } else if (genre === 'axe') {
      const l = resoudreLieu(c, e.vers, camp), f = forces.get(e.de ?? id);
      if (f && l) poser({ genre: 'axe', id: f.id + '>' + l.x + ',' + l.y, ton, de: f.id, nom: `${f.nom} → ${l.texte}`, x: l.x, y: l.y }); else rejets.push('axe illisible');
    } else if (genre === 'proposition' && connues.has(String(id))) poser({ genre: 'proposition', id: String(id), ton });
    else if (genre === 'ordre' && Number.isInteger(Number(id)) && brouillon?.ordres?.[Number(id) - 1]) poser({ genre: 'ordre', id: Number(id), ton, de: brouillon.ordres[Number(id) - 1].unite });
    else rejets.push(`${e?.genre} « ${id} » inconnu ou hors de la vue du camp`);
  }
  // Il nomme une unité ou un lieu sans le désigner : la table complète elle-même la surbrillance (ton « info »).
  const dit = sansAccents(texteDit);
  let completes = 0;
  for (const f of forces.values()) if (f.nom.length > 5 && dit.includes(sansAccents(f.nom)) && !vus.has('unite|' + f.id)) { poser({ genre: 'unite', id: f.id, ton: 'info', nom: f.nom, ajoute_par_la_table: true }); completes++; }
  for (const r of c.reperes) if (r.nom.length > 8 && (r.importance || 1) >= 2 && dit.includes(sansAccents(r.nom)) && !vus.has('repere|' + r.nom)) { poser({ genre: 'repere', id: r.nom, ton: 'info', nom: r.nom, x: r.x, y: r.y, ajoute_par_la_table: true }); completes++; }
  // ---- les gestes : ce qu'il montre du doigt en parlant (flèche, rond, croix, zone, mesure, étiquette)
  const gestes = validerGestes(c, vue, d.gestes, rejets);
  const plans = (Array.isArray(d.plans) ? d.plans.slice(0, 3) : []).map((p, i) => { const n = nettoyerPlan(c, camp, siege, p, vue); if (n && !p.id) n.id = 'ABC'[i]; return n; }).filter(Boolean);
  const calendrier = ech === 'ville' ? nettoyerCalendrier(d.calendrier) : [];
  const planEtat = ['tient', 'glisse', 'mort'].includes(d.plan_etat) ? { etat: d.plan_etat, note: texte(d.plan_note, 240) } : null;
  const messages = parMessages ? messagesCmd.nettoyer(c, ech, camp, siege, d.messages, vue, rejets) : [], hypothese = messagesCmd.nettoyerHypothese(c, vue, d.hypothese);
  const reponses = parMessages ? messagesCmd.nettoyerReponses(c, camp, siege, d.reponses, vue) : [];
  const image = d.image && typeof d.image.path === 'string' ? { path: texte(d.image.path, 1000), legende: texte(d.image.legende, 600) } : null;
  return { ...(image?.path ? { image } : {}), ...(reponses.length ? { reponses } : {}), ...(plans.length ? { plans } : {}), ...(calendrier.length ? { calendrier } : {}), ...(parMessages && d.plan_adopte ? { plan_adopte: texte(String(d.plan_adopte), 40) } : {}), ...(planEtat ? { plan_etat: planEtat } : {}), ...(hypothese.length ? { hypothese } : {}), ...(messages.length ? { messages } : {}), texte: texteDit, surbrillance, gestes, carte: { ajouter, retirer }, verification: { rejets, surbrillances_ajoutees: completes, champs_manquants: ['texte', 'surbrillance', 'carte'].filter((k) => !(k in d)) } };
}

// Ce que dit le brouillon, en une ligne par ordre : sert à dire au conseiller ce qui vient de changer.
function resumeBrouillon(ech, tour, siege) {
  const b = lireOuNul(relBrouillon(ech, tour, siege));
  return (b?.ordres || []).map((o, i) => `${i + 1}. ${o.unite} — ${o.verbe === 'autre' ? o.verbeLibre : o.verbe} — ${o.lieu?.texte || 'sans lieu'}${o.axe ? ` (${o.axe.distance_texte}, ${o.axe.duree_texte})` : ''} — ${o.but || ''}`);
}
const dernierVu = new Map();      // siège -> le brouillon tel que le conseiller l'a vu la dernière fois

// Fin du tour : le chef des armées dit de lui-même deux ou trois phrases pendant que l'IA et l'arbitre travaillent.
// Hors de la file (il ne retarde rien), une fois par tour et par siège, noté dans etat/lancements.json.
const finsEnCours = new Map();      // camp -> la promesse du commentaire en cours (une seule reprise de session à la fois)
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
function commenterFinDeTour(siege, ech, tour) {
  const lanceur = lireOuNul('lanceur.json') || {}, partie = lirePartie();
  if (!lanceur.actif || !lanceur.conseiller || !estHumain(partie, siege)) return;
  if (contexte(ech).cfg.conseiller?.fin_de_tour === false) return;      // réglage : pas de commentaire une fois la feuille rendue
  const t = { quoi: 'fin-conseil', siege, ech, tour }, camp = partie.sieges[siege].camp;
  if (dejaLance(t, 5)) return;
  noterLancement(t, { debut: new Date().toISOString(), fin: null });
  clearTimeout(minuteries.get(siege)); minuteries.delete(siege);      // plus de réaction au brouillon : la feuille est rendue
  const suite = (finsEnCours.get(camp) || Promise.resolve()).then(async () => {
    while ((enCours?.quoi === 'conseil' && enCours.camp === camp) || (aCotes.has(`conseil|${camp}`) && !aCotes.get(`conseil|${camp}`).attente)) await dormir(1000);
    try { await repondreConseil({ camp, siege, tour, ech, texte: '', genre: 'fin' }); noterLancement(t, { fin: new Date().toISOString(), ok: true }); }
    catch (e) { console.log(`  chef des armées, fin de tour (${siege}) : ${e.message.slice(0, 200)}`); noterLancement(t, { fin: new Date().toISOString(), ok: false, erreur: e.message.slice(0, 300) }); }
  });
  finsEnCours.set(camp, suite);
  suite.finally(() => { if (finsEnCours.get(camp) === suite) finsEnCours.delete(camp); });
}

// Les gestes d'un message (chef des armées ou arbitre), vérifiés : identifiants seulement, et seulement ce que le camp voit.
function validerGestes(c, vue, liste, rejets = [], max = 14) {
  const gestes = [], tonDe = (t) => (['alerte', 'suggestion'].includes(t) ? t : 'info');
  for (const g of Array.isArray(liste) ? liste.slice(0, max) : []) {
    const type = sansAccents(g?.type), n = Number.isInteger(Number(g?.n)) && Number(g.n) > 0 ? Number(g.n) : gestes.length + 1;
    const mot = texte(g?.texte, 40), ton = tonDe(g?.ton);
    if (type === 'fleche' || type === 'mesure') {
      const de = resoudreRef(c, vue, g.de), vers = resoudreRef(c, vue, g.vers);
      if (de && vers) gestes.push({ n, type, de, vers, texte: mot, ton, distance_m: Math.round(Math.hypot(vers.x - de.x, vers.y - de.y)) });
      else rejets.push(`geste ${n} (${type}) : « ${JSON.stringify(!de ? g.de : g.vers)} » inconnu ou hors de la vue du camp`);
    } else if (type === 'rond' || type === 'croix' || type === 'etiquette') {
      // tolérant : il lui arrive d'écrire la cible ailleurs que dans « sur » (« cible », « lieu », ou la référence à plat dans le geste)
      const ref = g.sur ?? g.cible ?? g.lieu ?? g.ou ?? g.de ?? g.vers ?? (['unite', 'observation', 'secteur', 'repere', 'chateau', 'bataille'].some((k) => g[k] != null) || (g.genre && g.id != null) ? g : g.id ?? g.nom ?? undefined);
      const sur = resoudreRef(c, vue, ref);
      if (sur && (type !== 'etiquette' || mot)) gestes.push({ n, type, sur, texte: mot, ton });
      else rejets.push(`geste ${n} (${type}) : « ${JSON.stringify(ref ?? g).slice(0, 160)} » inconnu ou hors de la vue du camp`);
    } else if (type === 'zone') {
      const zones = (Array.isArray(g.secteurs) ? g.secteurs : [g.sur?.secteur ?? g.sur ?? g.secteur ?? g.zone ?? g.cible?.secteur ?? g.cible ?? g.lieu?.secteur ?? g.lieu]).map((x) => resoudreRef(c, vue, { secteur: x })).filter(Boolean).slice(0, 8);
      if (zones.length) gestes.push({ n, type, secteurs: zones, texte: mot, ton }); else rejets.push(`geste ${n} (zone) : aucun secteur connu`);
    } else rejets.push(`geste de type « ${g?.type} » inconnu`);
  }
  return gestes;
}

// Le compte rendu de l'arbitre se présente sur la carte comme un message du chef des armées : des passages, chacun
// posé là où cela s'est passé. Si l'arbitre a écrit comptes-rendus/tour-NN-<camp>.json ({ texte avec renvois [n],
// gestes }), on s'en sert (après vérification) ; sinon la table déduit les lieux des noms cités dans le texte.
const presentations = new Map();      // fichier|date -> { texte, gestes }
function presenterCompteRendu(camp, tour, md, cle) {
  if (presentations.has(cle)) return presentations.get(cle);
  const ech = lirePartie().echelle, c = contexte(ech), vue = lireVue(ech, camp) || { forces: [], observations: [] };
  let rendu = null;
  const ecrit = lireOuNul(path.join('comptes-rendus', `tour-${deux(tour)}-${camp}.json`));
  if (ecrit && typeof ecrit.texte === 'string' && Array.isArray(ecrit.gestes)) {
    const gestes = validerGestes(c, vue, ecrit.gestes, [], 24);
    if (gestes.length) rendu = { texte: texte(ecrit.texte, 12000), gestes, presente_par: 'arbitre' };
  }
  if (!rendu) {
    const norme = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const sansArticle = (t) => norme(t).replace(/^(le |la |les |l')/, '');
    const choses = [];
    for (const f of vue.forces || []) choses.push({ cle: norme(f.nom), ref: { unite: f.id } });
    for (const o of vue.observations || []) choses.push({ cle: norme(o.titre), ref: { observation: o.id } });
    for (const r of c.reperes) if ((r.importance || 1) >= 2) choses.push({ cle: sansArticle(r.nom), ref: { repere: r.nom } });
    for (const z of c.secteurs) choses.push({ cle: sansArticle(z.nom), ref: { secteur: z.id } });
    const utiles = choses.filter((x) => x.cle.length >= 6);
    const gestes = [], blocs = [];
    for (const bloc of String(md).split(/\n\s*\n/)) {
      if (!bloc.trim()) continue;
      const lu = norme(bloc), vus = [];
      for (const x of utiles) { const i = lu.indexOf(x.cle); if (i >= 0) vus.push({ i, x }); }
      vus.sort((p, q) => p.i - q.i || q.x.cle.length - p.x.cle.length);
      const renvois = [];
      for (const { x } of vus) {
        if (renvois.length >= 2 || gestes.length >= 20) break;
        const sur = resoudreRef(c, vue, x.ref);
        if (!sur || gestes.some((g) => renvois.includes(g.n) && Math.hypot(g.sur.x - sur.x, g.sur.y - sur.y) < 60)) continue;
        gestes.push({ n: gestes.length + 1, type: 'rond', sur, texte: '', ton: 'info' });
        renvois.push(gestes.length);
      }
      blocs.push(bloc.trimEnd() + renvois.map((n) => ` [${n}]`).join(''));
    }
    rendu = { texte: blocs.join('\n\n'), gestes, presente_par: 'table' };
  }
  presentations.set(cle, rendu);
  return rendu;
}

async function repondreConseil({ camp, siege, tour, ech, texte: question, genre = 'reponse' }) {
  if (genre !== 'fin') while (finsEnCours.has(camp)) await dormir(1000);
  const lanceur = lireJson('lanceur.json');
  if (!lanceur.conseiller) throw new Error('lanceur.json ne dit pas comment lancer le conseiller');
  const c = contexte(ech), partie = lirePartie();
  const mode = modeDe(siege, c.cfg);
  if (genre === 'reaction' && (mode === 'proposer' || mode === MODE_ADC)) return;      // en mode « Proposer », il ne commente pas chaque geste
  const avant = dernierVu.get(siege) || [], maintenant = resumeBrouillon(ech, tour, siege);
  if (genre === 'reaction' && JSON.stringify(avant) === JSON.stringify(maintenant) && !question) return;
  const bac = remplirBacConseil(camp, ech, siege);
  const relSession = path.join('conseil', `session-${cleConseil(camp, siege)}.json`);      // sa mémoire à lui
  // la session est reprise tant que ses consignes n'ont pas changé : un prompt réécrit ouvre une session neuve
  const consignes = fs.readFileSync(abs('prompts', 'conseiller.md'), 'utf8');
  const empreinte = crypto.createHash('sha1').update(consignes).digest('hex').slice(0, 12);
  const ancienne = lireOuNul(relSession);
  const connue = ancienne?.id ? ancienne : null;      // la session se garde quand la consigne change : elle est en prompt système (voir la tribune)
  const session = connue || { id: crypto.randomUUID(), cree_le: new Date().toISOString(), consignes: empreinte };
  const base = consignes
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{joueur_nom}}', partie.sieges[siege].nom)
    .replaceAll('{{tour}}', String(tour)).replaceAll('{{phase}}', partie.echelles[ech].phase).replaceAll('{{echelle}}', ech)
    .replaceAll('{{mode}}', mode).replaceAll('{{mode_nom}}', c.cfg.conseiller?.modes?.[mode]?.nom || mode);
  const vivantes = [...propositionsVivantes(camp, siege, tour).values()].map((p) => `${p.id} : ${p.unite} — ${p.verbe.libelle} — ${p.lieu?.texte || ''}`);
  const reglees = propositionsReglees(ech, camp, siege, tour);
  const lim = limiteOrdres(c.cfg, partie.echelles[ech].phase, siege), dejaLa = (lireOuNul(relBrouillon(ech, tour, siege))?.ordres || []).length;
  let suite = `\n\n---\nMODE : ${mode}.\nFeuille : ${dejaLa} ordre(s) inscrit(s)${lim < 80 ? `, limite de la phase : ${lim}` : ', un par unité, sans plafond'}.\nPropositions encore en attente sur la carte : ${vivantes.length ? '\n- ' + vivantes.join('\n- ') : 'aucune'}\nPropositions réglées ce tour : ${reglees.length ? '\n- ' + reglees.join('\n- ') : 'aucune'}\n`;
  suite += '\nSIGNAL TECHNIQUE : si un blocage technique concret t’empêche d’agir (fichier ou donnée nécessaire absent/illisible, format accepté insuffisant, incohérence du moteur), ajoute au JSON supérieur `probleme_technique` avec une description factuelle courte ; sinon `null`. N’y signale jamais une difficulté tactique ou un choix stratégique. Le serveur l’affichera en rouge dans le chat de l’arbitre et de ton camp.\n';
  // le rôle du camp : les exemples des consignes sont écrits pour l'assaillant, avec leur pendant côté défense
  suite += camp === 'verts'
    ? `Ton camp DÉFEND la ville : tu sers ${partie.sieges[siege].nom}. Suis les exemples « côté défense » de tes consignes (tenir, garder un passage, sauver les personnes royales), pas ceux de l'assaut.\n`
    : `Ton camp ATTAQUE la ville : tu sers ${partie.sieges[siege].nom}.\n`;
  suite += consigneTemps(ech);
  if (!lirePlan(camp, siege)) suite += consignePlanAvantPartie(camp);
  const parMsg = messagesCmd.pourSiege(ech, siege);
  if (mode !== MODE_ADC && (parMsg || texteBatailles(siege, ech))) suite += `
INITIATIVE DU CHEF DES ARMÉES : quand l'objectif de ${partie.sieges[siege].nom} est offensif, recommande au moins un plan qui engage l'ennemi ou gagne du terrain dès le premier bloc (dans_h: 0). La reconnaissance, le regroupement, le bombardement et l'attente de rapports peuvent accompagner l'assaut, pas le retarder si une attaque est praticable. Si ton plan préféré prépare d'abord, propose aussi une option qui attaque tout de suite et compare honnêtement le prix du délai. Après un repoussement, adapte l'axe, le passage ou le soutien et cherche la prochaine fenêtre au lieu d'installer une pause indéfinie. Respecte les limites explicites du souverain, les impossibilités mécaniques et les objectifs défensifs ; n'invente pas de permission ni d'interdiction stratégique.
`;
  if (parMsg) suite += messagesCmd.consignePlan({ c, camp, siege, vue: lireVue(ech, camp), textePlan: textePlan(camp, siege), texteBatailles: texteBatailles(siege, ech), ouverture: genre === 'ouverture' });
  else if (texteBatailles(siege, ech)) {
    const tp = textePlan(camp, siege), ouverture = genre === 'ouverture';
    suite += tp
      ? `\n${tp}\nLE PLAN, MODE D'EMPLOI. ${ouverture ? "C'est l'ouverture du tour : commence par juger le plan. Donne" : 'Si ce que tu apprends change le sort du plan, donne'} dans ta réponse \`"plan_etat": "tient" | "glisse" | "mort"\` et \`"plan_note"\` (UNE phrase : ce qui le confirme, le retarde ou le casse). À chaque ouverture, rends aussi \`calendrier\` au premier niveau : remplace tout le calendrier par quatre à huit blocs de six heures recalés depuis l'heure actuelle, ou jusqu'à l'événement décisif plus proche. Le premier bloc couvre les six prochaines heures ; les ordres de la prochaine heure restent dans la feuille, séparés de cette prévision. Le lieutenant traduit le plan en ordres : tu n'as PAS à reproposer les ordres des batailles. S'il TIENT ou GLISSE : ton texte fait 60 mots au plus ; tu ne proposes dans \`carte.ajouter\` que les ordres directs de ton chef qui comptent ce tour (dragons, réserve, signal), deux au plus. MAIS si tu vois MIEUX que le plan en cours, même s'il tient (une occasion qui s'ouvre, une faiblesse découverte, un moyen neuf, un pari tombé) : dis-le en deux phrases avec le prix du changement, et mets le plan amendé ou le nouveau plan dans \`plans\` (un seul suffit) — on ne garde pas un plan par fidélité, on prend le meilleur à chaque tour. S'il est MORT, ou si ton chef te demande un autre plan : dis en une phrase ce qui l'a tué, puis propose DEUX plans dans \`plans\`.\n`
      : `\nAUCUN PLAN N'EST ADOPTÉ. ${ouverture ? "Propose DEUX plans dans \`plans\`" : "Si ton chef veut un plan, ou te dicte le sien, mets-le dans \`plans\`"} : c'est sur un plan que se fait la discussion, pas ordre par ordre. ${ouverture ? "Rends aussi au premier niveau un calendrier de campagne provisoire pour ce souverain dans \`calendrier\` : quatre à huit blocs de six heures depuis maintenant, fondés sur sa direction actuelle et les faits connus. C’est une prévision à réviser, pas un plan adopté ni un ordre." : ''}\n`;
    suite += `FORMAT D'UN PLAN (champ \`plans\` de ta réponse, deux plans réellement différents, ou un seul si ton chef dicte le sien) : \`{ "id": "A", "nom": "trois mots", "idee": "une phrase : comment on gagne", "effort": "quelle bataille porte l'effort", "batailles": [ { "bataille": "<id>", "verbe": "ce qu'elle fait", "lieu": <lieu>, "but": "…", "roles": "facultatif", "suite": { "verbe": "ce qu'elle fait ensuite", "lieu": <lieu>, "si": "condition de passage" }, "arret": "ce qui l'arrête" } ], "directs": [ { "unite": "<pion>", "verbe": "…", "lieu": <lieu>, "but": "…" } ], "calendrier": [ { "dans_h": 0, "but": "…", "actions": "…", "si": "condition de poursuite", "repli": "…" }, { "dans_h": 6, "but": "…", "actions": "…", "si": "…", "repli": "…" }, { "dans_h": 12, "but": "…", "actions": "…", "si": "…", "repli": "…" }, { "dans_h": 18, "but": "…", "actions": "…", "si": "…", "repli": "…" } ], "refus": "ce qu'on s'interdit", "hypotheses": "ce qu'on suppose de l'ennemi, vérifiable", "prix": "ce que ce plan coûte ou risque" }\`. Chaque plan donne quatre à huit blocs successifs de six heures, actualisés à chaque tour jusqu'aux prochaines 24 à 48 heures ou au prochain événement décisif. Chaque bloc donne le but, les actions principales, la condition de poursuite et le repli. C'est une prévision, pas un ordre. Chaque bataille que tu commandes y a son rôle (attaquer, fixer, réserve, tenir) ; deux maillons au plus ; \`arret\` toujours. Les \`directs\` sont les ordres que ton chef donnera en personne (dragons, réserve). Quand tu proposes des plans, ton texte ne les décrit pas : il dit lequel tu prends et pourquoi, en deux phrases.\n`;
  }
  { const tb = parMsg ? '' : texteBatailles(siege, ech);
    if (tb) suite += `\n${tb}\nBATAILLES — comment proposer : raisonne par bataille, pas troupe par troupe. Dans \`carte.ajouter\`, un ordre de bataille s'écrit \`{ "bataille": "<id>", "verbe": …, "lieu": …, "but": …, "roles": "facultatif", "suite": { "verbe": "ce qu'elle fait ensuite", "lieu": …, "si": "condition de passage" }, "arret": "ce qui arrête tout" }\` (pas de \`unite\`). Un ordre par bataille et par tour ; donne toujours \`arret\`. Un plan dit ce que fait CHAQUE bataille et où est l'effort. Les dragons et les troupes hors bataille gardent des ordres directs. Changer une troupe de bataille coûte un ordre.\n`; }
  { const dits = parolesRecentes(camp, tour);
    if (dits.length) suite += `\nPAROLES ÉCHANGÉES DE VIVE VOIX (ton chef et des personnages à portée de voix ; tu en es témoin, tiens-en compte) :\n${dits.map((m) => `- tour ${m.tour}, ${m.de === 'parole' ? m.nom : (partie.sieges[m.de]?.nom || m.de) + ' à ' + (m.vers?.nom || '?')} : ${m.texte}`).join('\n')}\n`; }
  // À l'ouverture, c'est le chef des armées qui présente sur la carte ce que les cavaliers ont rapporté : la page joue
  // son message toute seule, passage par passage. Éteindre : "nouvelles_des_cavaliers": false sous conseiller (echelles).
  if (genre === 'ouverture' && c.cfg.conseiller?.nouvelles_des_cavaliers !== false) {
    const arrives = (lireVue(ech, camp)?.cavaliers?.rapports || []).filter((b) => b.remis_au_tour === tour - 1 && (b.genre !== 'retour' || !b.trouve));
    if (arrives.length) suite += `
LES NOUVELLES DES CAVALIERS — À PRÉSENTER D'ABORD, SUR LA CARTE. (Quand un rapport porte \`commandant.ordres\`, ce sont les ordres que ce commandant a donnés à sa bataille en l'écrivant : dis-les en une phrase et dis s'ils servent le plan. Tu ne connais les décisions d'un commandant que par là.) POUR CHAQUE DEMANDE d'un commandant dans ces rapports (\`commandant.demande\`), propose une réponse dans le champ \`reponses\` de ta réponse : \`[{ "bataille": "<id de sa bataille>", "demande": "sa demande en dix mots", "avis": "oui" | "non" | "plus tard", "reponse": "deux phrases au plus, adressées au commandant, qui tranchent" }]\`. Ces réponses NE PARTENT PAS : ton souverain valide chacune d'un clic. Ne les répète pas dans \`messages\`, et ne les détaille pas dans ton texte : dis seulement combien de demandes attendent une réponse. ${arrives.length} rapport(s) viennent d'arriver à ton souverain (vue, clé \`cavaliers.rapports\`, ceux dont \`remis_au_tour\` vaut ${tour - 1}) : ${arrives.map((b) => `${b.bataille_nom || b.bataille} (${b.commandant_nom || 'son commandant'}, parti ${b.heure_depart || 'au tour ' + b.parti_au_tour})`).join(' ; ')}. Ton souverain ne les a pas lus : c'est toi qui les lui présentes, et ton \`texte\` COMMENCE par là, avant le plan. Un passage par bataille, deux phrases au plus : où elle est et ce qu'elle fait, ce que son commandant demande ou craint, l'ennemi qu'il a vu. MONTRE-LE : chaque passage porte un renvoi \`[n]\` vers un geste — un \`rond\` sur la troupe de tête de la bataille (\`{ "unite": "<id>" }\`), une \`fleche\` de là où elle est vers là où elle dit aller, une \`croix\` ou un \`rond\` sur l'ennemi qu'elle signale, une \`zone\` sur le quartier dont elle parle. Dis l'heure de la nouvelle quand elle date (« à l'aube », « hier soir ») : c'était vrai au départ du cavalier, pas maintenant. Ne recopie pas le rapport, ne dis pas « ordre remis » pour chaque cavalier : seulement ce qui compte, et en dernier, d'une phrase, ce qu'un commandant te DEMANDE et qui attend la réponse de ton souverain. Ces passages ne comptent pas dans la limite de mots du plan ; vingt-cinq mots au plus par bataille.
`;
  }
  suite += `
INITIATIVE DES CAPITAINES (livret, chapitre 4) : une troupe dont l'ordre est accompli ou qui n'en a pas agit d'elle-même — elle pousse quand l'obstacle ou l'ennemi d'en face cède, soutient l'ami qui se bat à 200 m, poursuit le fuyard dans son secteur, sinon se garde. Inutile donc d'écrire un ordre pour l'évident ; écris-en un pour ce qui s'en écarte, et « tenir » (ou une condition) pour une troupe qui ne doit pas bouger.
`;
  { const cfgL = contexte(ech).cfg, partieL = lirePartie();      // les capitaines (siège d'état-major) servent les deux souverains du camp
    const lts = Object.entries(cfgL.lieutenants || {}).filter(([l, ch]) => ch === siege || (cfgL.etat_major?.includes(l) && partieL.sieges[l]?.camp === partieL.sieges[siege]?.camp)).map(([l]) => partieL.sieges[l]?.nom).filter(Boolean);
    if (lts.length && parMsg) suite += '\nCOMMANDANTS : chaque bataille a son commandant (joué par l\'IA, sous ' + lts.join(', ') + '). Il ne sait que ce que sa bataille voit et les messages qu\'il a reçus ; il décide seul des gestes de ses troupes. Ce que tu veux d\'une bataille, tu l\'écris à son commandant.\n';
    else if (lts.length) suite += '\nLIEUTENANT : ' + lts.join(', ') + " n'a plus de troupes à lui. Ton chef commande TOUTES les troupes du camp ; son lieutenant donne chaque tour des ordres aux troupes restées inactives, et un ordre de ton chef passe toujours avant celui du lieutenant. Les ordres du lieutenant sont dans ses feuilles (ordres/…-<son siège>.json) : tiens-en compte, et dis à ton chef quand l'un d'eux te paraît à corriger.\n"; }
  if (lieuxChateau(camp).length) suite += `
GESTES AU CHÂTEAU : un geste sur une troupe ou une observation postée au château tombe sur son pion, c'est-à-dire sur son poste principal (le plus nombreux). Pour viser un détachement précis : {"unite": "<id>", "poste": "<lieu>"} (ou "observation"). Pour viser un lieu du château (porte, escalier, salle, tour), donne son nom ou son id comme un repère : une flèche va donc d'une troupe à un lieu, ou d'un lieu à un lieu, au mètre près.
`;
  if (genre === 'reaction') suite += `\nLE BROUILLON VIENT DE CHANGER (${partie.sieges[siege].nom}, siège « ${siege} »). Tu prends la parole de toi-même : une à trois phrases.\nAvant :\n${avant.join('\n') || '(vide)'}\nMaintenant :\n${maintenant.join('\n') || '(vide)'}\n${question ? '\nAutre fait : ' + question + '\n' : ''}`;
  else if (genre === 'fin') {
    const f = lireOuNul(relFeuille(ech, tour, siege));
    const lignes = (f?.ordres || []).map((o, i) => `${i + 1}. ${o.unite?.nom || o.unite} — ${o.verbe?.libelle || o.verbe} — ${o.lieu?.texte || 'sans lieu'} — ${o.but || ''}`);
    suite += `
FIN DU TOUR ${tour}. ${partie.sieges[siege].nom} (siège « ${siege} ») vient de sceller ses ordres :
${lignes.join('\n') || '(aucun ordre : nos troupes poursuivent leur mouvement)'}

La feuille est rendue : on attend l'ennemi et l'arbitre. Dis-lui de toi-même, en personnage, DEUX OU TROIS PHRASES : ce que tu en penses, ce que tu guettes, ou ce que tu supposes que l'ennemi va faire. Tu conjectures à partir de ce que sait notre camp, et tu le dis comme une supposition (« je gage que », « si j'étais à leur place »). AUCUNE question, AUCUN ordre, AUCUNE proposition (carte vide). Un ou deux gestes au plus, pour montrer ce que tu guettes.
`;
  }
  else if (genre === 'ouverture') suite += (() => { const lx = lieuxChateau(camp); return lx.length ? `
LE PLAN DU CHÂTEAU est désormais dessiné sur la carte même, en zoomant sur le Donjon Rouge : murs, tours, escaliers, cours, avec chaque détachement à son poste. Tu peux désigner ces lieux dans tes gestes et dans le lieu d'un ordre exactement comme un repère, par leur nom ou leur id ("lieu": "Escalier de la courtine", ou "lieu": {"chateau": "escalier-est"}) : l'ordre est alors posé au point exact du lieu. Pour VOIR le château (plan, portes, qui est où), lance : node "${abs('outils', 'photo-chateau.mjs')}" ${siege} — puis ouvre le PNG dont il affiche le chemin. Les lieux : ${lx.map((l) => `${l.nom} (${l.point[0]}, ${l.point[1]})`).join(' ; ')}.
` : ''; })() + `
L'ARBITRE VIENT DE RENDRE LE TOUR ${tour - 1} : LE TOUR ${tour} S'OUVRE (${partie.echelles[ech].moment || ''}, phase ${partie.echelles[ech].phase}).
Lis d'abord le compte rendu \`comptes-rendus/tour-${deux(tour - 1)}-${camp}.md\` et la vue à jour — dans la vue, \`cavaliers.rapports\` : ce que les cavaliers arrivés ont dit (les nouvelles des batailles sont là, pas dans le compte rendu), et \`cavaliers.attendus\` : ceux qu'on attend encore. Puis prends la parole DE TOI-MÊME devant ${partie.sieges[siege].nom} (siège « ${siege} »), sans attendre qu'on t'interroge, dans cet ordre :
1. TON JUGEMENT, en deux phrases au plus : ce que la situation nous permet ou nous interdit maintenant, et que le compte rendu NE DIT PAS (une occasion, un danger, une intention que tu prêtes à l'ennemi, un pari à prendre ou à lâcher). ${partie.sieges[siege].nom} VIENT DE LIRE le compte rendu, il l'a sous les yeux : ne raconte RIEN de ce qui s'est passé, ne cite ni pertes, ni mouvements, ni résultats de combat pour eux-mêmes. Un fait du tour passé n'a sa place que comme raison d'un conseil, en quelques mots à l'intérieur de la phrase (« puisque la porte tient, … »), jamais comme une phrase à lui seul. Épreuve avant d'envoyer : toute phrase que ton souverain aurait pu écrire lui-même après avoir lu l'arbitre, supprime-la. Si rien n'a changé qui compte, dis-le en six mots et passe au point 2 ;
2. ce qui presse ce tour-ci, et ce qui peut attendre ;
${parMsg ? messagesCmd.consigneOuverture : `3. tes propositions d'ordres pour ce tour, dans la limite de la phase, posées sur la carte avec leur prix. Ce sont des PROPOSITIONS à valider d'un clic : n'inscris rien dans la feuille tant que ton souverain n'a rien dit. En mode « veiller », pas de proposition : seulement ce qui manque ou menace.`}
Reste bref : c'est une ouverture, la discussion vient ensuite.
` + (() => { const a = c.cfg.phases?.assaut || {}, h = partie.echelles[ech].duree_tour_heures || (tour >= (a.duree_des_le_tour || 1) ? a.duree_tour_heures : 1);
      return partie.echelles[ech].phase === 'assaut' && h > 1 ? `CE TOUR DURE ${h} HEURES : l'arbitre résout ${h} passes d'une heure sans rendre la main entre elles. Dis-le en une phrase à ton souverain la première fois, et donne à chaque ordre proposé sa consigne pour la suite (« si c'est repoussé, … »). Le tour s'arrêtera après une heure si un assaut est repoussé avec des pertes sérieuses, si un passage tombe, ou si la reine ou un dragon est en péril.\n` : ''; })();
  else if (genre === 'zone') suite += `
L'ARBITRE VIENT DE PUBLIER UNE ZONE DE COMBAT, pendant que le tour ${tour} se résout encore ailleurs.
${question}

Relis \`etat/zones-${camp}.json\` et la vue à jour, puis prends la parole DE TOI-MÊME devant ${partie.sieges[siege].nom} (siège « ${siege} »), sur CETTE ZONE SEULE, dans cet ordre :
1. en deux phrases, ce que ces nouvelles changent pour nous, en disant de quand elles datent (vu en direct, ou rapport de tel cavalier) ;
2. ce que tu avais proposé ou inscrit pour cette zone AVANT ces nouvelles : ce qui tient, ce qui tombe (retire ou corrige ce qui tombe) ;
3. tes propositions pour la suite dans cette zone, par bataille, en comptant les cavaliers libres. Marque d'un mot ce qui dépend d'une zone encore chez son arbitre.
Ne traite pas les autres zones : une phrase au plus si l'une d'elles change ce que tu proposes ici. Reste bref.
`;
  else if (genre === 'messages') suite += messagesCmd.consigneRediger(partie.sieges[siege].nom, siege, question);
  else if (genre === 'plan') suite += `\nLE JOUEUR DEMANDE TON PLAN (${partie.sieges[siege].nom}, siège « ${siege} ») : construis le plan AVEC elle ou lui : pose la première question (l'effort principal), avec deux ou trois options et leur prix. N'inscris rien encore.\n`;
  else suite += `\nTON SOUVERAIN TE PARLE (${partie.sieges[siege].nom}, siège « ${siege} ») :\n${question}\n`
    + (c.cfg.conseiller?.reponse_breve ? `\nRÉPONSE BRÈVE DEMANDÉE. Si tu inscris ou retires des ordres : DEUX LIGNES au plus dans \`texte\`. La première dit ce qui est inscrit, en une phrase, sans redétailler chaque ordre (ils sont sur la carte, avec leurs gestes). La seconde dit le prix, ou ce qui reste aux mains d'un autre siège. Rien d'autre : ni rappel du plan, ni ce que tu guettes. S'il t'a posé une question, réponds-y normalement, court.\n` : '');
  if (genre === 'fin' && lanceur.fournisseur === 'codex') suite += `\nIMAGE DE FIN DE TOUR : utilise le skill \`imagegen\` et son outil natif de génération d'image Codex pour créer une image photoréaliste, cinématographique, format paysage 16:9, montrant un instant précis et plausible de ce tour vu par notre camp. Appuie-toi seulement sur les faits et suppositions que notre camp connaît ; n'invente ni résultat ni information cachée. Moyen Âge tardif, textures réalistes, lumière naturelle, sans texte ni filigrane. Après la génération, ajoute à l'objet JSON le champ \`image\`: { "path": "chemin exact du fichier généré sous CODEX_HOME/generated_images", "legende": "une phrase en français adressée à ton souverain" }.\n`;
  if (mode === MODE_ADC) suite += CONSIGNE_ADC;
  if (ech === 'ville') suite += consignePlisAuChef(siege, mode, genre);
  const debut = Date.now();
  // la première fois, tout le prompt ; ensuite la session le connaît déjà : on ne renvoie que la suite
  const lanceurChef = confAvecSysteme(lanceur.conseiller, false) || lanceur.conseiller;
  const sysChef = ecrireSysteme('conseil-' + cleConseil(camp, siege), base + consigneLeconsChef(siege));
  const sortie = await lancer(lanceurChef, (connue ? `Rappel : tu es le chef des armées des ${camp}, tu réponds par l'objet JSON (texte, gestes, surbrillance, carte ; hypothese, plans, messages quand il y a lieu ; probleme_technique: null ou description courte) ; tout lieu, toute troupe, toute distance que tu cites a son geste. FORMAT DES GESTES, à respecter à la lettre : { "n": 1, "type": "rond" | "croix" | "etiquette", "sur": <référence>, "texte": "…" } ; { "n": 2, "type": "fleche" | "mesure", "de": <référence>, "vers": <référence> } ; { "n": 3, "type": "zone", "secteurs": ["<id de secteur>"] }. Une <référence> est { "unite": "<id>" }, { "observation": "<id>" }, { "secteur": "<id>" } ou { "repere": "<nom>" }. Chaque renvoi [n] du texte a son geste de même n.` : base + consigneLeconsChef(siege)) + suite, bac,
    { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id', systeme: sysChef });
  signalerProblemeTechnique(camp, tour, `Chef des armées — ${partie.sieges[siege].nom}`, problemeTechniqueDans(sortie));
  if (!connue) ecrireJson(relSession, session);
  // une réponse en retard sur le brouillon est abandonnée plutôt qu'affichée
  // fin de tour : si le compte rendu est déjà là ou si le tour a avancé, son commentaire tombe
  if (genre === 'fin') {
    const P2 = lirePartie().echelles[ech];
    if (P2.tour !== tour || existe(path.join('comptes-rendus', `tour-${deux(tour)}-${camp}.md`))) { console.log(`  chef des armées : commentaire de fin de tour abandonné (${siege}, la partie a avancé)`); return; }
    const repFin = lireReponseConseil(c, sortie, siege, ech);
    if (repFin.texte && !/^\s*ras\.?\s*$/i.test(repFin.texte)) {
      let image = null;
      const dejaIllustre = fs.readdirSync(abs('chat')).filter((n) => n.startsWith(`conseil-${camp}-`) && n.endsWith('.jsonl'))
        .some((n) => lireLignes(path.join('chat', n)).some((m) => m.tour === tour && m.genre === 'fin' && m.image?.url));
      if (lanceur.fournisseur === 'codex' && lanceur.conseiller.image !== false && !dejaIllustre && repFin.image?.path) {
        try { image = { url: '/' + copierImageCodexDuChef(repFin.image.path, tour, camp), legende: repFin.image.legende }; }
        catch (e) { console.error(`  chef des armées ${camp} : image Codex du tour ${tour} non publiée — ${String(e.message).slice(0, 200)}`); }
      }
      const messageFin = { ...repFin };
      delete messageFin.image;
      ajouterLigne(relConseil(camp, siege), { tour, de: 'conseiller', pour: siege, genre, mode, ...messageFin, ...(image ? { image } : {}), carte: { ajouter: [], retirer: [] }, plans: undefined, messages: undefined, duree_s: Math.round((Date.now() - debut) / 1000) });
    }
    return;
  }
  if (genre === 'reaction' && JSON.stringify(resumeBrouillon(ech, tour, siege)) !== JSON.stringify(maintenant)) {
    console.log(`  conseiller : réponse abandonnée (le brouillon de ${siege} a encore changé)`);
    return;
  }
  dernierVu.set(siege, maintenant);
  const rep = lireReponseConseil(c, sortie, siege, ech);
  if (mode === 'veiller') { rep.carte = { ajouter: [], retirer: rep.carte.retirer }; if (genre !== 'messages') delete rep.messages; }
  if (mode === MODE_ADC) {      // aide de camp : aucun avis ne passe, les réponses aux commandants restent à écrire
    delete rep.hypothese; delete rep.plan_etat; delete rep.calendrier;
    if (Array.isArray(rep.reponses)) rep.reponses = rep.reponses.map((r) => ({ ...r, avis: null, reponse: '' }));
    if (genre === 'ouverture' || genre === 'zone') { rep.carte = { ajouter: [], retirer: rep.carte?.retirer || [] }; delete rep.plans; delete rep.messages; }
  }
  if (genre === 'ouverture' && lirePartie().echelles[ech].tour !== tour) { console.log(`  chef des armées : ouverture abandonnée (${siege}, la partie a avancé)`); return; }
  if (genre === 'reaction' && (!rep.texte || /^\s*ras\.?\s*$/i.test(rep.texte))) return;      // rien à signaler : il se tait
  if (ech === 'ville') { const p = pliProposeParLeChef(sortie, siege, mode, genre); if (p) rep.pli_propose = p; }
  messagesCmd.apresReponse(c, ech, camp, siege, rep);
  if (ech === 'ville') {
    const plan = lirePlan(camp, siege);
    if (plan && genre === 'ouverture' && rep.calendrier?.length) {
      plan.calendrier = rep.calendrier;
      ancrerCalendrier(plan, tour);
      ecrireJson(relPlan(camp, siege), plan);
      rep.calendrier_base = plan.calendrier_base;
    } else if (genre === 'ouverture' && rep.calendrier?.length) {
      // Même sans plan formel, le calendrier appartient au joueur et se garde dans
      // le message du chef (qui sert déjà de journal), avec son heure de référence.
      const h = lireOuNul('etat', 'verite.json')?.horloge;
      if (Number.isInteger(Number(h?.jour)) && Number.isInteger(Number(h?.heure))) rep.calendrier_base = { jour: Number(h.jour), heure: Number(h.heure) };
    } else if (plan && rep.plan_adopte && !plan.calendrier_base) {
      ancrerCalendrier(plan, tour);
      ecrireJson(relPlan(camp, siege), plan);
    }
  }
  if (rep.partis) reagirAuxMessages(ech, siege);      // un commandant à portée de voix refait aussitôt sa feuille
  // ses messages aux commandants partent d'eux-mêmes (jamais en reconnaissance)
  ajouterLigne(relConseil(camp, siege), { tour, de: 'conseiller', pour: siege, genre, mode, ...rep, duree_s: Math.round((Date.now() - debut) / 1000) });
  // son jugement sur le plan est gardé avec le plan : on voit depuis quand il tient, glisse ou est mort
  if (rep.plan_etat) { const p = lirePlan(camp, siege); if (p) { p.historique = [...(p.historique || []).filter((h) => h.tour !== tour), { tour, ...rep.plan_etat }].slice(-12); ecrireJson(relPlan(camp, siege), p); } }
}

// Le brouillon a changé : après quelques secondes de calme, le conseiller prend la parole (une seule réaction en attente par siège).
const minuteries = new Map();
// Avant le premier calcul des vues (tour 1), la vue ne dit rien des cavaliers : on compte ceux du souverain d'après
// les réglages et les messagers achetés. Tous sont libres, aucun rapport n'est encore parti. Rien n'est écrit.
// À plusieurs souverains, la vue du camp range le compte de chacun dans « par_siege » : la table montre à chacun le sien.
function cavaliersDuSiege(cav, siege) {
  const mien = cav?.par_siege?.[siege];
  return mien ? { ...cav, ...mien, par_siege: undefined, allies: Object.fromEntries(Object.entries(cav.par_siege).filter(([s]) => s !== siege).map(([s, x]) => [s, { total: x.total, libres: x.libres }])) } : cav;
}
function cavaliersAuDepart(cfg, camp) {
  try {
    if (!cavActif(cfg, camp, lireOuNul('etat', 'batailles.json'))) return null;
    const R = reglagesCav(cfg), v = lireOuNul('etat', 'verite.json') || {};
    const dejaComptes = v.cavaliers?.[camp]?.total;
    const achats = (v.soutiens?.[camp] || []).filter((s) => s.type === 'messagers').reduce((n, s) => n + (Number(s.quantite) || 1), 0);
    const total = dejaComptes ?? (R.cavaliers_du_souverain + achats * R.cavaliers_par_achat);
    const souv = souverainsDe(lirePartie(), cfg, camp);
    if (souv.length > 1 && dejaComptes == null) {
      const lots = (sg) => (v.soutiens?.[camp] || []).filter((s) => s.type === 'messagers' && (s.joueur && souv.includes(s.joueur) ? s.joueur : souv[0]) === sg).reduce((n, s) => n + (Number(s.quantite) || 1), 0);
      const par_siege = Object.fromEntries(souv.map((sg) => { const t = R.cavaliers_du_souverain + lots(sg) * R.cavaliers_par_achat; return [sg, { total: t, libres: t, en_course: [] }]; }));
      const somme = Object.values(par_siege).reduce((n, x) => n + x.total, 0);
      return { total: somme, libres: somme, en_course: [], batailles: [], par_siege };
    }
    return { total, libres: total, en_course: [], batailles: [] };
  } catch { return null; }
}
// Les zones de combat (outils/zones.mjs), recalculées à chaque demande : un camp n'a que celles que SA vue permet de
// connaître ; l'arbitre a les vraies. Rien n'est écrit.
function zonesPour(ech, camp, arbitre) {
  if (ech !== 'ville') return null;
  try {
    const carte = lireJson(contexte(ech).cfg.fichiers.secteurs), bat = lireOuNul('etat', 'batailles.json') || {};
    const batailles = (arbitre ? ['noirs', 'verts'] : [camp]).flatMap((k) => (Array.isArray(bat[k]) ? bat[k] : []).map((x) => ({ id: x.id, camp: k, membres: x.membres || [] })));
    let pions, combats = [];
    if (arbitre) { const v = lireOuNul('etat', 'verite.json'); if (!v) return null; pions = pionsDeLaVerite(v); combats = Object.keys(v.combats || {}); }
    else { const vue = lireVue(ech, camp); if (!vue) return null; pions = pionsDeLaVue(vue, camp); }
    const avant = lireOuNul('etat', arbitre ? 'zones.json' : `zones-${camp}.json`)?.zones || [];
    const r = calculerZones(pions, carte, { combats, batailles, avant });
    const nomS = (id) => carte.secteurs.find((s) => s.id === id)?.nom || id;
    return { zones: r.zones.map((z) => ({ ...z, noms: z.secteurs.map(nomS) })), calme: r.calme };
  } catch { return null; }
}
// Les zones pour le chef des armées : celles de la vue de son camp, avec de quand datent les nouvelles de chaque
// bataille et, quand l'arbitre travaille zone par zone, lesquelles sont publiées.
function zonesPourLeChef(ech, camp) {
  const zs = zonesPour(ech, camp, false);
  if (!zs) return null;
  const cav = lireOuNul(relVue(ech, camp))?.cavaliers || null;
  const enCoursDeTour = zonesDuTour && zonesDuTour.ech === ech ? zonesDuTour.zones : [];
  return {
    _lisez_moi: `Les zones de combat telles que les ${camp} peuvent les connaître, d'après leur vue (outils/zones.mjs). « nouvelles » : d'où vient ce qu'on sait de chaque bataille de la zone. « etat » n'existe que pendant qu'un tour se résout zone par zone.`,
    zones: zs.zones.map((z) => {
      // la zone de l'arbitre qui recouvre le plus celle-ci (les zones vraies et celles de la vue ne se superposent pas toujours)
      const vraie = enCoursDeTour.map((q) => ({ q, n: (q.secteurs || []).filter((s) => z.secteurs.includes(s)).length })).sort((a, b) => b.n - a.n)[0];
      return {
        id: z.id, nom: z.nom, quartiers: z.noms, secteurs: z.secteurs, batailles: z.batailles,
        nous: z.camps[camp], ennemi_vu: z.camps[camp === 'noirs' ? 'verts' : 'noirs'],
        nouvelles: !cav ? 'en direct' : (cav.batailles || []).filter((b) => z.batailles.includes(b.id)).map((b) => ({ bataille: b.id, ...b })),
        ...(vraie && vraie.n ? { etat: vraie.q.etat } : {}),
      };
    }),
    calme: zs.calme,
  };
}
// Ce qui a changé, pour un camp, dans les quartiers d'une zone, entre deux de ses vues. Rien que ce que le camp voit.
function changementsDeVue(avant, apres, secteurs, nomSecteur = (s) => s) {
  const S = new Set(secteurs), dans = (x) => !!x && S.has(x.secteur), L = [];
  const comparer = (A, B, cle, decrire) => {
    const a = new Map((A || []).map((x) => [cle(x), x])), b = new Map((B || []).map((x) => [cle(x), x]));
    for (const [id, y] of b) {
      const x = a.get(id);
      if (!dans(y) && !dans(x)) continue;
      if (!x) { L.push(`+ ${decrire(y)} : nouveau, ${nomSecteur(y.secteur)}`); continue; }
      const d = [];
      if (x.secteur !== y.secteur) d.push(`${nomSecteur(x.secteur)} → ${nomSecteur(y.secteur)}`);
      for (const k of ['effectif', 'estimation', 'etat', 'posture', 'moral', 'fatigue', 'certitude']) if ((x[k] ?? null) !== (y[k] ?? null) && (x[k] != null || y[k] != null)) d.push(`${k} : ${x[k] ?? '—'} → ${y[k] ?? '—'}`);
      if (JSON.stringify(x.nouvelles ?? null) !== JSON.stringify(y.nouvelles ?? null)) d.push(y.nouvelles ? `connu par un rapport : ${typeof y.nouvelles === 'string' ? y.nouvelles : JSON.stringify(y.nouvelles)}` : 'vu en direct');
      if (d.length) L.push(`~ ${decrire(y)} : ${d.join(' ; ')}`);
    }
    for (const [id, x] of a) if (!b.has(id) && dans(x)) L.push(`- ${decrire(x)} : n'est plus sur notre carte (était à ${nomSecteur(x.secteur)})`);
  };
  comparer(avant?.forces, apres?.forces, (f) => f.id, (f) => `${f.nom || f.id} (${f.id})`);
  comparer(avant?.observations, apres?.observations, (o) => o.id || o.pion, (o) => `ENNEMI ${o.nom || o.genre || ''} (${o.id || o.pion})`);
  return L;
}
// Une zone vient d'être publiée : le chef des armées de chaque siège humain prend la parole sur elle, avec ce qui a
// changé pour son camp. Il ne parle pas d'une zone dont son camp n'a rien appris.
function annoncerZoneAuChef(ech, tour, z, vuesAvant, depeches = {}) {
  const lanceur = lireOuNul('lanceur.json') || {};
  if (!lanceur.actif || !lanceur.conseiller) return;
  const partie = lirePartie(), c = contexte(ech);
  const nomS = (id) => c.secteurs.find((s) => s.id === id)?.nom || id;
  for (const siege of Object.keys(partie.sieges)) {
    if (!estHumain(partie, siege) || c.cfg.lieutenants?.[siege]) continue;
    const camp = partie.sieges[siege].camp;
    const lignes = changementsDeVue(vuesAvant[camp], lireOuNul(relVue(ech, camp)), z.secteurs, nomS);
    let depeche = '';
    try { if (depeches[camp]) depeche = String(lireJson(depeches[camp]).texte || '').trim(); } catch { /* pas de compte rendu de zone pour ce camp */ }
    if (!lignes.length && !depeche) { console.log(`  chef des armées : zone « ${z.nom} » publiée, rien de neuf pour les ${camp}, il se tait`); continue; }
    const autres = (zonesDuTour?.zones || []).filter((q) => q.id !== z.id);
    const texte = [
      `Zone publiée : « ${z.nom} » (id ${z.id}) — quartiers : ${z.secteurs.map(nomS).join(', ')}.`,
      autres.length ? `Les autres zones de ce tour : ${autres.map((q) => `« ${q.nom} » ${q.etat === 'publiee' ? 'déjà publiée' : 'encore chez son arbitre'}`).join(' ; ')}.` : '',
      lignes.length ? `CE QUI A CHANGÉ DANS NOTRE VUE DE CETTE ZONE (+ nouveau, ~ changé, - disparu) :\n${lignes.join('\n')}` : "Notre vue de cette zone n'a pas changé : aucun rapport n'est arrivé, rien n'y est vu en direct.",
      depeche ? `CE QUE L'ARBITRE DE LA ZONE NOUS EN DIT :\n${depeche}` : '',
    ].filter(Boolean).join('\n\n');
    planifier({ quoi: 'conseil', genre: 'zone', camp, siege, tour, ech, texte, zone: z.id, id: `zone-${siege}-${z.id}` });
  }
}
function annoncerChangement(siege, ech, fait = '') {
  const lanceur = lireOuNul('lanceur.json') || {};
  if (!lanceur.actif || !lanceur.conseiller) return;
  const partie = lirePartie(), cfg = contexte(ech).cfg;
  if (!estHumain(partie, siege) || ['proposer', MODE_ADC].includes(modeDe(siege, cfg))) return;
  clearTimeout(minuteries.get(siege));
  minuteries.set(siege, setTimeout(() => {
    minuteries.delete(siege);
    planifier({ quoi: 'conseil', genre: 'reaction', camp: partie.sieges[siege].camp, siege, tour: partie.echelles[ech].tour, ech, texte: fait, id: 'reaction-' + siege });
  }, (cfg.conseiller?.delai_s || 12) * 1000));
}

// ------------------------------------------------------------------ le fil
function ajouterAuFil(camp, message) {
  fs.mkdirSync(abs('chat'), { recursive: true });
  fs.appendFileSync(abs(relChat(camp)), JSON.stringify({ quand: new Date().toISOString(), ...message }) + '\n');
}
function signalerProblemeTechnique(camp, tour, role, valeur) {
  const details = texte(valeur, 700).replace(/\s+/g, ' ');
  if (!details) return;
  const lignes = lireLignes(relChat(camp));
  if (lignes.some((m) => m.technique && m.tour === tour && m.role === role && m.texte === details)) return;
  ajouterAuFil(camp, { tour, de: 'technique', technique: true, role: texte(role, 100), texte: details });
  console.log(`  signalement technique (${camp}, ${role}, tour ${tour}) : ${details.slice(0, 180)}`);
}
function problemeTechniqueDans(sortie) {
  if (sortie && typeof sortie === 'object') return texte(sortie.probleme_technique, 700);
  const brut = String(sortie || ''), i = brut.indexOf('{'), j = brut.lastIndexOf('}');
  if (i < 0 || j <= i) return '';
  try { return texte(JSON.parse(brut.slice(i, j + 1))?.probleme_technique, 700); } catch { return ''; }
}
function lireFil(camp) {
  const messages = [];
  try {
    for (const l of fs.readFileSync(abs(relChat(camp)), 'utf8').split('\n')) if (l.trim()) { try { messages.push(JSON.parse(l)); } catch { /* ligne abîmée */ } }
  } catch { /* pas encore de fil */ }
  // les comptes rendus du MJ sont des messages du MJ
  if (existe('comptes-rendus')) for (const f of fs.readdirSync(abs('comptes-rendus'))) {
    const m = f.match(/^tour-(\d+)-(\w+)\.md$/);
    if (!m || m[2] !== camp) continue;
    const st = fs.statSync(abs('comptes-rendus', f));
    const md = fs.readFileSync(abs('comptes-rendus', f), 'utf8');
    let pres = { texte: md, gestes: [] };
    try { pres = presenterCompteRendu(camp, Number(m[1]), md, f + '|' + st.mtimeMs + '|' + (fs.statSync(abs('comptes-rendus', f.replace(/\.md$/, '.json')), { throwIfNoEntry: false })?.mtimeMs || 0)); } catch (e) { console.log('  présentation du compte rendu : ' + e.message.slice(0, 160)); }
    messages.push({ quand: st.mtime.toISOString(), tour: Number(m[1]), de: 'mj', compte_rendu: true, ...pres });
  }
  // ce que les cavaliers ont dit en arrivant : des bulles, rangées juste avant le compte rendu du même tour
  messages.push(...rapportsCav.pourLeFil(camp, (t) => { const m = messages.find((x) => x.compte_rendu && x.tour === t); return m ? new Date(m.quand) : null; }));
  // les dépêches : pendant qu'il résout, l'arbitre écrit une dépêche par zone et par camp (comptes-rendus/en-cours/)
  const dossier = path.join('comptes-rendus', 'en-cours');
  if (existe(dossier)) for (const f of fs.readdirSync(abs(dossier)).sort()) {
    const m = f.match(/^tour-(\d+)-(\w+)-(\d+)\.json$/);
    if (!m || m[2] !== camp) continue;
    const st = fs.statSync(abs(dossier, f)), cle = 'depeche|' + f + '|' + st.mtimeMs;
    if (!presentations.has(cle)) {
      const d = lireOuNul(path.join(dossier, f));      // illisible : il est en train de l'écrire, on la lira au prochain passage
      if (!d || typeof d.texte !== 'string' || !d.texte.trim()) continue;
      const ech = lirePartie().echelle, c = contexte(ech), vue = lireVue(ech, camp) || { forces: [], observations: [] };
      const rejets = [];
      presentations.set(cle, { zone: texte(d.zone, 80), texte: texte(d.texte, 4000), gestes: validerGestes(c, vue, d.gestes, rejets, 12), rejets });
    }
    messages.push({ quand: st.mtime.toISOString(), tour: Number(m[1]), de: 'mj', depeche: true, rang: Number(m[3]), ...presentations.get(cle) });
  }
  return messages.sort((a, b) => a.quand.localeCompare(b.quand) || (a.rang || 0) - (b.rang || 0));
}

// ------------------------------------------------------------------ le journal de debug
// Rassemble, par ordre de date : les lancements (IA, MJ), les calculs des outils du MJ (mj/calculs.jsonl),
// les dés jetés à la main (mj/tirages.jsonl) et les décisions du MJ (mj/journal.md). Dit la vérité : mise au point seulement.
function journalDebug() {
  const lignes = (...p) => { try { return fs.readFileSync(abs(...p), 'utf8').split('\n').filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
  const entrees = [];
  for (const c of lignes('mj', 'calculs.jsonl')) entrees.push({ genre: 'calcul', ...c });
  for (const d of lignes('mj', 'tirages.jsonl')) if (d.par !== 'resoudre') entrees.push({ genre: 'dé', ...d }); // ceux de resoudre.mjs sont déjà dans leur calcul
  for (const [cle, l] of Object.entries(lireOuNul('etat', 'lancements.json') || {})) {
    if (!l || !l.debut) continue;
    entrees.push({ genre: 'lancement', quand: l.debut, quoi: cle, fin: l.fin || null, ok: l.ok !== false, erreur: l.erreur || null, duree_s: l.fin ? Math.round((new Date(l.fin) - new Date(l.debut)) / 1000) : null });
  }
  try {
    const st = fs.statSync(abs('mj', 'journal.md'));
    entrees.push({ genre: 'journal', quand: st.mtime.toISOString(), texte: 'mj/journal.md — fin du journal du MJ :\n' + fs.readFileSync(abs('mj', 'journal.md'), 'utf8').slice(-3000) });
  } catch { /* pas encore de journal */ }
  const tour = lireOuNul('etat', 'tour.json') || {};
  for (const e of tour.erreurs || []) entrees.push({ genre: 'erreur', quand: e.quand || tour.ecrit_le || '', texte: typeof e === 'string' ? e : JSON.stringify(e) });
  entrees.sort((a, b) => String(a.quand).localeCompare(String(b.quand)));
  const etat = `Tour ${tour.tour ?? '?'}, étape « ${tour.etape ?? '?'} »${tour.en_cours ? ', en cours : ' + (tour.en_cours.quoi || JSON.stringify(tour.en_cours)) + (tour.en_cours.detail_arbitre || tour.en_cours.detail ? ` (${tour.en_cours.detail_arbitre || tour.en_cours.detail})` : '') : ''}${(tour.attend || []).length ? ', on attend : ' + tour.attend.join(', ') : ''}.`;
  return { etat, entrees: entrees.slice(-300) };
}

// ------------------------------------------------------------------ HTTP
const cacheGzip = new Map();
function servirFichier(req, res, fichier) {
  let stat;
  try { stat = fs.statSync(fichier); } catch { return repondre(res, 404, { erreur: 'Introuvable.' }); }
  if (!stat.isFile()) return repondre(res, 404, { erreur: 'Introuvable.' });
  const type = MIME[path.extname(fichier).toLowerCase()] || 'application/octet-stream';
  const entetes = { 'Content-Type': type, 'Cache-Control': 'no-cache' };
  if (stat.size > 20000 && /json|javascript|css|html|svg/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    let c = cacheGzip.get(fichier);
    if (!c || c.mtime !== stat.mtimeMs) {
      c = { mtime: stat.mtimeMs, corps: zlib.gzipSync(fs.readFileSync(fichier), { level: 6 }) };
      cacheGzip.set(fichier, c);
    }
    res.writeHead(200, { ...entetes, 'Content-Encoding': 'gzip', 'Content-Length': c.corps.length });
    return res.end(c.corps);
  }
  res.writeHead(200, { ...entetes, 'Content-Length': stat.size });
  fs.createReadStream(fichier).pipe(res);
}
function repondre(res, code, objet) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(objet));
}
function lireCorps(req) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on('data', (m) => { taille += m.length; if (taille > 3e6) { ko(new Error('trop gros')); req.destroy(); } else morceaux.push(m); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(morceaux).toString('utf8') || '{}')); } catch (e) { ko(e); } });
    req.on('error', ko);
  });
}

// La phase de composition, avant le tour 1 (outils/composition.mjs) : chaque camp compose et place son armée en secret
// sur page/selection.html, la scelle, et la partie s'installe quand toutes le sont. Le camp tenu par l'IA compose seul.
// LE CHOIX DU SIÈGE, à l'écran de sélection. Tant que la composition est ouverte et que personne n'a choisi, l'IA ne
// compose rien (tous les sièges comptent comme humains pour la composition) : c'est le premier siège pris qui dit quel
// camp est à l'humain. Prendre un siège : il passe à « humain », les souverains de l'AUTRE camp passent à « ia », le mode
// à « ia » ; les sièges de son propre camp ne changent pas. Ensuite seulement l'IA compose. partie.json, composition.choix.
const choixAFaire = (partie) => !!partie.composition?.ouverte && !partie.composition?.choix;
const REL_SOUFFLEUR = path.join('etat', 'souffleur.json');
const etatSouffleur = () => lireOuNul(REL_SOUFFLEUR) || {};
const souffleurActif = (partie = lirePartie()) => !!(etatSouffleur().active && etatSouffleur().partie === partie?.id);
const phaseSouffleur = () => {
  const partie = lirePartie();
  if (!partie.composition?.ouverte) return 'partie';
  const e = composition?.etat?.();
  if (!e?.toutes_scellees) return 'pose';
  return e.reconnaissance?.etape === 'close' ? 'partie' : 'eclaireur';
};
const controleSouffleur = { actif: () => souffleurActif(), phaseCourante: phaseSouffleur, phaseAutorisee: () => etatSouffleur().autorisee || null };
const composition = creerComposition({ racine: RACINE, lirePartie, selection, estHumain: (partie, siege) => choixAFaire(partie) || estHumain(partie, siege), lancer: lancerPhaseSouverain, atelier: ATELIER, consigneLecons,
  rangerBatailles: (camp, siege, liste) => bataillesServeur.rangerPourIA(camp, siege, liste), souffleur: controleSouffleur });      // l'IA range ses batailles en composant (outils/batailles-serveur.mjs)
function choixSouffleurInfo(partie) {
  if (!partie.composition?.choix?.spectateur || !souffleurActif(partie)) return null;
  const phase = phaseSouffleur();
  return { actif: true, phase, autorisee: etatSouffleur().autorisee || null, composition_ouverte: !!partie.composition.ouverte,
    tour: partie.echelles?.[partie.echelle]?.tour || 1,
    cibles: Object.entries(partie.sieges || {}).filter(([, s]) => !s.etat_major).map(([id, s]) => ({ id, nom: s.nom || id, camp: s.camp })) };
}
function etatDuChoix() {
  const partie = lirePartie();
  const echelle = lireOuNul('echelles', `${partie.echelle || 'ville'}.json`), lieutenants = lieutenantsEffectifs(partie, echelle);
  const lieutenantsIA = partie.mode === 'ia' ? (echelle?.lieutenants || {}) : {};
  return { ouverte: !!partie.composition?.ouverte, a_faire: choixAFaire(partie), choix: partie.composition?.choix || null,
    sieges: Object.fromEntries(Object.entries(partie.sieges).filter(([id, x]) => !x.etat_major && !lieutenants[id] && !lieutenantsIA[id]).map(([id, x]) => [id, { nom: x.nom, role: x.role, camp: x.camp, tenu_par: partie.mode === 'ia' && x.tenu_par === 'ia' ? 'ia' : 'humain', compose: selection.compositeurs(x.camp).includes(id) }])) };
}
// LE SPECTATEUR : personne ne prend de siège. Tous les souverains passent à l'IA et la partie est « tout en IA » d'un
// bout à l'autre (partie.auto) : les deux IA composent et placent, font leur reconnaissance et redéploient, la partie
// s'installe (outils/installer-partie.mjs garde partie.auto), puis se joue seule ; on la regarde de la tribune.
function prendreLaTribune(modeSouffleur = false) {
  const partie = lirePartie();
  if (!partie.composition?.ouverte) return [409, { erreur: 'La partie est commencée : suivez-la de la tribune.' }];
  const deja = partie.composition.choix;
  if (deja?.spectateur) return [200, { ok: true, ...etatDuChoix() }];
  if (deja) return [409, { erreur: `Le siège de ${partie.sieges[deja.siege]?.nom || deja.siege} a déjà été pris : pour regarder une partie tout en IA, il faut rouvrir la composition.` }];
  if (!(lireOuNul('lanceur.json') || {}).actif) return [409, { erreur: 'Les IA sont coupées (lanceur.json, « actif ») : personne ne composerait les armées.' }];
  for (const x of Object.values(partie.sieges)) if (!x.etat_major) x.tenu_par = 'ia';
  partie.mode = 'ia';
  partie.auto = { jusqu: 9999, depuis: new Date().toISOString() };
  partie.composition.choix = { spectateur: true, le: new Date().toISOString() };
  ecrireJson(REL_SOUFFLEUR, { partie: partie.id, session: crypto.randomUUID(), active: !!modeSouffleur, autorisee: null, depuis: new Date().toISOString() });
  ecrireJson('partie.json', partie);
  console.log('  sièges : personne ne joue — partie tout en IA, suivie de la tribune');
  setImmediate(() => { try { composition.suivre(); } catch (e) { console.error(e.message); } });
  return [200, { ok: true, ...etatDuChoix() }];
}
function prendreLeSiege(siege, modeSouffleur = false) {
  if (siege === 'spectateur') return prendreLaTribune(modeSouffleur);
  const partie = lirePartie(), s = partie.sieges[siege];
  if (!s || s.etat_major) return [400, { erreur: 'Siège inconnu.' }];
  const echelle = lireOuNul('echelles', `${partie.echelle || 'ville'}.json`), lieutenants = lieutenantsEffectifs(partie, echelle);
  if (lieutenants[siege] || (partie.mode === 'ia' && echelle?.lieutenants?.[siege])) return [400, { erreur: 'Ce siège est un lieutenant et ne peut pas être choisi comme personnage joueur.' }];
  if (!partie.composition?.ouverte) return [409, { erreur: 'La partie est commencée : les sièges ne se choisissent plus ici.' }];
  const deja = partie.composition.choix;
  if (deja?.spectateur) return [409, { erreur: 'Cette partie se joue tout en IA, vous la regardez de la tribune. Pour prendre un siège, il faut rouvrir la composition.' }];
  if (deja) {
    // un second humain du même camp peut encore s'asseoir (deux souverains) ; changer de camp, non : l'IA compose déjà
    if (partie.sieges[deja.siege]?.camp === s.camp) { if (s.tenu_par !== 'humain') { s.tenu_par = 'humain'; ecrireJson('partie.json', partie); console.log(`  sièges : ${siege} est pris par un humain, aux côtés de ${deja.siege}`); } return [200, { ok: true, ...etatDuChoix() }]; }
    return [409, { erreur: `Le siège de ${partie.sieges[deja.siege]?.nom || deja.siege} a déjà été choisi : l'autre camp est à l'IA, qui compose son armée. Pour changer de camp, il faut rouvrir la composition.` }];
  }
  const autres = Object.keys(partie.sieges).filter((id) => partie.sieges[id].camp !== s.camp && !partie.sieges[id].etat_major);
  s.tenu_par = 'humain';
  for (const id of autres) partie.sieges[id].tenu_par = 'ia';
  partie.mode = 'ia';
  partie.composition.choix = { siege, camp: s.camp, le: new Date().toISOString() };
  ecrireJson(REL_SOUFFLEUR, { partie: partie.id, session: crypto.randomUUID(), active: false, autorisee: null, depuis: new Date().toISOString() });
  ecrireJson('partie.json', partie);
  console.log(`  sièges : ${siege} est pris par l'humain ; à l'IA : ${autres.join(', ') || 'personne'}`);
  setImmediate(() => { try { composition.suivre(); } catch (e) { console.error(e.message); } });
  return [200, { ok: true, ...etatDuChoix() }];
}
// Les batailles rangées à la main (page/batailles.html) : pendant la préparation, puis au premier tour avant la feuille.
 bataillesServeur = creerBataillesServeur({ racine: RACINE, lirePartie, selection, preparation: () => composition.ouverte(), tour: () => etatDuTour(lirePartie(), 'ville') });
// les commandants nommés : cinq personnages par camp, une session chacun, reprise de partie en partie (outils/commandants-nommes.mjs, page/commandants.html)
const cmdNommes = creerCommandantsNommes({ racine: RACINE, lirePartie, selection, preparation: () => composition.ouverte() });
// le vol de reconnaissance dessiné : la table trace la route, le serveur ne rend que ce qui est déjà survolé (outils/vol-serveur.mjs)
const volServeur = creerVolServeur({ racine: RACINE, lirePartie, tour: () => etatDuTour(lirePartie(), 'ville'), estHumain });

const serveur = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const chemin = decodeURIComponent(url.pathname);
    const siege = (url.searchParams.get('joueur') || '').toLowerCase();
    const corps = async () => { try { return await lireCorps(req); } catch { return null; } };
    if (await bataillesServeur.traiter(req, res, url)) return;
    if (await cmdNommes.traiter(req, res, url)) return;
    if (await volServeur.traiter(req, res, url)) return;
    if (chemin === '/api/siege-choisi' && req.method === 'GET') return repondre(res, 200, etatDuChoix());
    if (chemin === '/api/siege-choisi' && req.method === 'POST') return repondre(res, ...prendreLeSiege((url.searchParams.get('joueur') || '').toLowerCase(), url.searchParams.get('souffleur') === '1'));
    if (chemin === '/api/souffleur') {
      if (siege !== 'arbitre') return repondre(res, 403, { erreur: 'Le souffleur se commande depuis la tribune.' });
      const courant = lirePartie(), choix = courant.composition?.choix;
      if (!choix?.spectateur || !souffleurActif(courant)) return repondre(res, 409, { erreur: 'Le mode souffleur n’est pas activé pour cette partie.' });
      const cibles = Object.entries(courant.sieges || {}).filter(([, s]) => !s.etat_major).map(([id, s]) => ({ id, nom: s.nom || id, camp: s.camp }));
      if (req.method === 'GET') return repondre(res, 200, { actif: true, phase: phaseSouffleur(), autorisee: etatSouffleur().autorisee || null, composition_ouverte: !!courant.composition?.ouverte, tour: courant.echelles?.[courant.echelle]?.tour || 1, cibles,
        lanceur_actif: !!(lireOuNul('lanceur.json') || {}).actif,
        messages: cibles.flatMap((s) => souffleurIO.lire(RACINE, s.id, courant).map((m) => ({ ...m, cible: s.id, cible_nom: s.nom }))).sort((a, b) => String(a.quand).localeCompare(String(b.quand))) });
      if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non permise.' });
      const c = await corps();
      if (c?.action === 'message') {
        const cible = courant.sieges?.[c.vers], message = texte(c.texte, 1200);
        if (!cible || cible.etat_major || cible.tenu_par !== 'ia') return repondre(res, 400, { erreur: 'Choisissez un souverain tenu par une IA.' });
        if (!message) return repondre(res, 400, { erreur: 'La consigne est vide.' });
        const phase = phaseSouffleur();
        souffleurIO.ajouter(RACINE, c.vers, courant, { quand: new Date().toISOString(), tour: courant.echelles?.[courant.echelle]?.tour || 1, phase, texte: message });
        return repondre(res, 200, { ok: true, phase, vers: c.vers });
      }
      if (c?.action === 'continuer') {
        const phase = phaseSouffleur();
        if (courant.composition?.ouverte) {
          ecrireJson(REL_SOUFFLEUR, { ...etatSouffleur(), autorisee: phase });
          setImmediate(() => { try { composition.suivre(); } catch (e) { console.error('souffleur : ' + e.message); } });
          return repondre(res, 200, { ok: true, phase, lancement: 'phase' });
        }
        const l = lireOuNul('lanceur.json') || {}, tour = courant.echelles?.[courant.echelle]?.tour || 1;
        ecrireJson('lanceur.json', { ...l, actif: true, pause_apres_tour: tour });
        for (const e of ECHELLES) if (existe('echelles', `${e}.json`)) suivreLeTour(e);
        return repondre(res, 200, { ok: true, phase, lancement: 'tour', tour });
      }
      return repondre(res, 400, { erreur: 'Action de souffleur inconnue.' });
    }
    if (await composition.traiter(req, res, url)) return;
    if (chemin.startsWith('/api/selection') && !composition.ouverte() && req.method !== 'GET') return repondre(res, 409, { erreur: 'La composition est close : la partie est commencée.' });
    // la sélection et le placement d'avant la partie ; le conseil d'abord, son chemin commence comme celui de la sélection
    if (await conseilPlacement.traiter(req, res, url)) return;
    if (await selection.traiter(req, res, url)) return;
    const partie = lirePartie();
    let ech = (url.searchParams.get('echelle') || partie.echelle || 'ville').toLowerCase();
    if (!ECHELLES.includes(ech) || !existe('echelles', `${ech}.json`)) ech = 'ville';
    const siegeValide = () => !!partie.sieges[siege];

    if (chemin === '/api/partie' && req.method === 'GET')
      return repondre(res, 200, { id: partie.id, nom: partie.nom, mode: partie.mode, echelle: partie.echelle, echelles: partie.echelles, sieges: partie.sieges });
    if (chemin === '/api/partie' && req.method === 'POST') {
      // seuls réglages ouverts depuis la table : le mode de partie et qui tient un siège
      const c = await corps();
      if (!c) return repondre(res, 400, { erreur: 'Corps de requête illisible.' });
      if (['versus', 'ia'].includes(c.mode)) partie.mode = c.mode;
      if (c.siege && partie.sieges[c.siege] && ['humain', 'ia'].includes(c.tenu_par)) partie.sieges[c.siege].tenu_par = c.tenu_par;
      // « tout en IA » : un tour ('tour'), en continu ('continu'), ou on arrête ('stop')
      const tourActif = partie.echelles[partie.echelle]?.tour ?? 1;
      if (c.auto === 'tour') partie.auto = { jusqu: tourActif, depuis: new Date().toISOString() };
      else if (c.auto === 'continu') partie.auto = { jusqu: 9999, depuis: new Date().toISOString() };
      else if (c.auto === 'stop') delete partie.auto;
      // LA PAUSE, depuis la tribune : on coupe ou on rallume le lancement automatique (lanceur.json, actif). Ce qui tourne
      // déjà (une IA qui écrit, l'arbitre qui résout) va à son terme ; rien de nouveau ne part tant que c'est coupé.
      if (['pause', 'reprise', 'reprise-tour'].includes(c.lanceur)) {
        if (siege !== 'arbitre') return repondre(res, 403, { erreur: 'La pause ne se commande que depuis la tribune.' });
        const l = lireOuNul('lanceur.json') || {};
        // « reprise-tour » : on rallume jusqu'à la fin du tour ouvert ; suivreLeTour remet la pause quand l'arbitre l'a résolu
        const { pause_apres_tour: _p, ...sans } = l;
        ecrireJson('lanceur.json', { ...sans, actif: c.lanceur !== 'pause', ...(c.lanceur === 'reprise-tour' ? { pause_apres_tour: partie.echelles[partie.echelle]?.tour ?? 1 } : {}) });
        console.log(`  Tribune : lancement automatique ${c.lanceur === 'reprise' ? 'rallumé' : c.lanceur === 'reprise-tour' ? `rallumé pour le tour ${partie.echelles[partie.echelle]?.tour ?? 1}` : 'mis en pause'}`);
      }
      ecrireJson('partie.json', partie);
      for (const e of ECHELLES) if (existe('echelles', `${e}.json`)) suivreLeTour(e);
      if (c.lanceur === 'reprise' || c.lanceur === 'reprise-tour') rattraperCommentaire();
      return repondre(res, 200, { ok: true, mode: partie.mode, sieges: partie.sieges, auto: autoActif(partie) ? partie.auto : null });
    }
    if (chemin === '/api/etat' && req.method === 'GET') {
      const etat = etatPour(siege, ech);
      return etat ? repondre(res, 200, etat) : repondre(res, 400, { erreur: `Siège inconnu. Sièges : ${Object.keys(partie.sieges).join(', ')}, ou arbitre.` });
    }
    // Le château en détail : le plan (donnees/donjon.json), ce que ce camp sait de l'état des lieux
    // (etat/chateau-<camp>.json, tenu par l'arbitre) et les postes de chaque troupe, lus dans la vue du camp.
    if (chemin === '/api/film' && req.method === 'GET') {
      if (!siegeValide()) return repondre(res, 400, { erreur: 'Siège inconnu.' });
      const t = partie.echelles[ech]?.tour, k = partie.sieges[siege].camp;
      // où l'on se bat, d'après la vue du camp : ses troupes engagées et les ennemis qu'il voit engagés
      const vueK = ech === 'ville' ? lireVue(ech, k) : null;
      const engages = [...(vueK?.forces || []).filter((f) => f.engage && f.x != null && !f.a_bord_de).map((f) => ({ x: f.x, y: f.y, genre: f.engage, mien: true })),
        ...(vueK?.observations || []).filter((o) => o.engage && o.x != null).map((o) => ({ x: o.x, y: o.y, genre: o.engage, mien: false }))];
      return repondre(res, 200, { tour: t, avant: ech === 'ville' ? lireOuNul(relFilm(k, t - 1)) : null, engages });
    }
    if (chemin === '/api/chateau' && req.method === 'GET') {
      const arbitre = siege === 'arbitre';
      if (!arbitre && !partie.sieges[siege]) return repondre(res, 400, { erreur: 'Siège inconnu.' });
      const plan = lirePlanChateau();
      if (!plan) return repondre(res, 404, { erreur: 'Pas de plan du château.' });
      const camp = arbitre ? null : partie.sieges[siege].camp;
      const poste = (p, genre, c2) => ({ id: p.id, nom: p.nom || p.titre, type: p.type || p.pion_type, camp: c2, genre, effectif: p.effectif ?? null, etat: p.etat || null, joueur: p.joueur || null, postes: Array.isArray(p.postes) ? p.postes : [] });
      let troupes = [], lieux = {};
      if (arbitre) {
        troupes = (lireOuNul('etat', 'verite.json')?.pions || []).filter((p) => Array.isArray(p.postes) && p.postes.length).map((p) => poste(p, 'force', p.camp));
        for (const k of ['verts', 'noirs']) Object.assign(lieux, lireOuNul('etat', `chateau-${k}.json`)?.lieux || {});
      } else {
        const vue = lireVue(ech, camp) || { forces: [], observations: [] };
        const autre = camp === 'noirs' ? 'verts' : 'noirs';
        troupes = [...vue.forces.filter((f) => Array.isArray(f.postes) && f.postes.length).map((f) => poste(f, 'force', camp)),
          ...vue.observations.filter((o) => Array.isArray(o.postes) && o.postes.length).map((o) => poste(o, 'observation', autre))];
        lieux = lireOuNul('etat', `chateau-${camp}.json`)?.lieux || {};
      }
      // le brouillard : `connu_de` absent = connu de tous ; sinon le lieu n'est envoyé qu'aux camps cités (l'arbitre voit tout)
      const connu = (l) => arbitre || !Array.isArray(l.connu_de) || l.connu_de.includes(camp);
      const visibles = new Set(plan.lieux.filter(connu).map((l) => l.id));
      const planVu = { ...plan, _lisez_moi: undefined, liens: (plan.liens || []).filter((x) => visibles.has(x.de) && visibles.has(x.vers)), lieux: plan.lieux.filter(connu).map((l) => { const { connu_de, ...reste } = l; reste.point = pointLieuChateau(plan, l); return arbitre && Array.isArray(connu_de) && !connu_de.includes('noirs') ? { ...reste, cache_aux_noirs: true } : reste; }) };
      troupes = troupes.map((t) => ({ ...t, postes: t.postes.filter((p) => visibles.has(p.lieu)) })).filter((t) => t.postes.length);
      lieux = Object.fromEntries(Object.entries(lieux).filter(([id]) => visibles.has(id)));
      return repondre(res, 200, { plan: planVu, lieux, troupes, camp, tour: partie.echelles[ech]?.tour, cache: arbitre ? 0 : plan.lieux.length - visibles.size > 0 });
    }
    if (chemin === '/api/ordres' && req.method === 'POST') {
      const c = await corps();
      if (!c) return repondre(res, 400, { erreur: 'Corps de requête illisible.' });
      if (siegeValide() && !estHumain(partie, siege)) return repondre(res, 403, { erreur: "Ce siège est tenu par l'IA dans ce mode de partie." });
      const refusLettres = siegeValide() ? messagesCmd.refusDeRendre(ech, siege, c) : null;      // des lettres seraient perdues sans le dire
      if (refusLettres) return repondre(res, 409, refusLettres);
      const [code, rep] = enregistrerFeuille(siege, ech, messagesCmd.avec(ech, siege, c));      // avec les messages scellés pour les commandants
      if (code === 200) { fs.rmSync(abs(relBrouillon(ech, rep.feuille.tour, siege)), { force: true }); fs.rmSync(abs(messagesCmd.rel(siege)), { force: true }); commenterFinDeTour(siege, ech, rep.feuille.tour); }
      return repondre(res, code, rep);
    }
    // Les messages aux commandants : les sceller (ils partent quand la feuille est rendue), ou les reprendre.
    if (chemin === '/api/prochaine-partie' && req.method === 'POST') { const [code, rep] = poserLaProchaine(siege, ech, await corps()); return repondre(res, code, rep); }
    if (chemin === '/api/fin-partie' && req.method === 'POST') { if (siege !== 'arbitre') return repondre(res, 403, { erreur: "La fin de partie ne se décide que depuis la tribune." }); const [code, rep] = demanderFinTable(ech, await corps()); return repondre(res, code, rep); }
    if (chemin === '/api/abandon' && req.method === 'POST') { const [code, rep] = demanderAbandon(siege, ech, await corps()); return repondre(res, code, rep); }
    if (chemin === '/api/signal' && req.method === 'POST') { const [code, rep] = donnerSignal(siege, ech, await corps()); return repondre(res, code, rep); }
    if (chemin === '/api/reponse' && req.method === 'POST') { const [code, rep] = messagesCmd.repondreDemande(siege, ech, await corps()); if (code === 200) reagirAuxMessages(ech, siege); return repondre(res, code, rep); }
    if (chemin === '/api/messages' && req.method === 'POST') { const [code, rep] = messagesCmd.sceller(siege, ech, await corps()); if (code === 200) reagirAuxMessages(ech, siege); return repondre(res, code, rep); }
    if (chemin === '/api/pli' && req.method === 'GET') return repondre(res, ...etatDuPli(siege));
    if (chemin === '/api/pli' && req.method === 'PUT') return repondre(res, ...ecrireLePli(siege, await corps()));
    if (chemin === '/api/brouillon' && req.method === 'PUT') {
      // tout ce que le joueur fait sur la table est écrit sur disque, pas seulement dans la page
      const c = await corps();
      if (!c || !siegeValide()) return repondre(res, 400, { erreur: 'Brouillon refusé.' });
      let tour = partie.echelles[ech].tour;
      // tour résolu par zones : la feuille du tour est rendue, mais le siège peut déjà préparer le tour suivant
      const suivant = c.tour === tour + 1 && zonesDuTour?.ech === ech && zonesDuTour.tour === tour;
      if (suivant) tour += 1;
      if (existe(relFeuille(ech, tour, siege))) return repondre(res, 409, { erreur: 'Feuille déjà rendue.' });
      const ancien = JSON.stringify((lireOuNul(relBrouillon(ech, tour, siege)) || {}).ordres || []);
      const change = JSON.stringify(Array.isArray(c.ordres) ? c.ordres.slice(0, 80) : []) !== ancien;
      ecrireJson(relBrouillon(ech, tour, siege), { siege, echelle: ech, tour, ecrit_le: new Date().toISOString(), ordres: Array.isArray(c.ordres) ? c.ordres.slice(0, 80) : [], cours: c.cours || null, signaux: Array.isArray(c.signaux) ? c.signaux.slice(0, 12) : [] });
      // seulement si la feuille change, pas à chaque frappe ; et pas quand c'est le chef des armées qui vient d'y inscrire ses ordres
      if (suivant) return repondre(res, 200, { ok: true, tour });
      if (change && c.par_chef) dernierVu.set(siege, resumeBrouillon(ech, tour, siege));
      else if (change) annoncerChangement(siege, ech);
      return repondre(res, 200, { ok: true });
    }
    // Le mode debug (page/debug.js) : tout ce qui se passe en coulisse, les deux camps confondus.
    // Il montre la vérité des deux camps : « "debug": false » dans partie.json le réserve à l'arbitre.
    if (chemin === '/api/debug' && req.method === 'GET') {
      if (partie.debug === false && siege !== 'arbitre') return repondre(res, 403, { erreur: 'Le mode debug est coupé pour les joueurs (partie.json).' });
      return repondre(res, 200, journalDebug());
    }
    // les paris de la tribune (outils/paris.mjs) : ils parlent de la vérité du terrain, seul l'arbitre les lit
    // le score en direct (outils/score-direct.mjs) : il parle de la vérité du terrain, seul l'arbitre le lit
    if (chemin === '/api/score' && req.method === 'GET') {
      // la tribune, et aussi chaque joueur : le même compte que celui que reçoit le souverain IA (scoreDitAuSouverain) ; un
      // joueur ne voit que les signaux de son propre camp
      const campScore = siege === 'arbitre' ? null : (partie.sieges?.[siege]?.camp || null);
      if (siege !== 'arbitre' && !campScore) return repondre(res, 403, { erreur: 'Le score se lit depuis la tribune ou la page d\'un camp.' });
      const signauxScore = campScore ? { [campScore]: toursDuSignal(campScore) } : { noirs: toursDuSignal('noirs'), verts: toursDuSignal('verts') };
      return repondre(res, 200, { ...scoreDirect.etat(RACINE, partie), signaux: signauxScore, tour: partie.echelles?.ville?.tour ?? null });
    }
    // les pouces du spectateur sur les commentaires (outils/pouces.mjs) : la tribune seulement
    if (chemin === '/api/pouces' && req.method === 'POST') {
      if (siege !== 'arbitre') return repondre(res, 403, { erreur: 'Les pouces ne se donnent que depuis la tribune.' });
      const c = await corps();
      const r = pouces.noter(RACINE, partie, lireLignes(relCommentaire).find((m) => m.de === 'commentateur' && m.quand === c?.quand), { passage: c?.passage ?? null, avis: c?.avis === 'haut' || c?.avis === 'bas' ? c.avis : null, extrait: typeof c?.extrait === 'string' ? c.extrait : '' });
      return repondre(res, r.erreur ? 409 : 200, r);
    }
    if (chemin === '/api/paris') {
      if (siege !== 'arbitre') return repondre(res, 403, { erreur: 'Les paris ne se lisent que depuis la tribune.' });
      if (req.method === 'GET') return repondre(res, 200, { ...paris.etat(RACINE, partie), tour: partie.echelles[ech]?.tour ?? null });
      if (req.method === 'POST') {
        const c = await corps();
        const r = paris.agir(RACINE, partie, c && typeof c === 'object' ? c : {}, partie.echelles[ech]?.tour);
        return repondre(res, r.erreur ? 409 : 200, r.erreur ? r : { ...r, tour: partie.echelles[ech]?.tour ?? null });
      }
    }
    if (chemin === '/api/chat' && req.method === 'GET') {
      // la tribune (page de l'arbitre) : le fil du commentateur, qui voit tout. Aucun siège ne le reçoit.
      if (siege === 'arbitre') return repondre(res, 200, { camp: 'tribune', tribune: true, mode_tribune: modeTribune(), voix_tribune: voixTribune(), conseiller: false, sorts: {}, mj_occupe: !!enCours || commentateurOccupe > 0 || voixAuTravail.size > 0, occupe_a: commentateurOccupe > 0 || voixAuTravail.size > 0 ? 'commentaire' : enCours?.quoi || null, voix_occupee: commentateurOccupe > 0 || voixAuTravail.size > 0 ? voixQuiTravaillent()[0] || null : null, voix_occupees: commentateurOccupe > 0 || voixAuTravail.size > 0 ? voixQuiTravaillent() : [],
        souffleur: choixSouffleurInfo(partie), lanceur_actif: !!(lireOuNul('lanceur.json') || {}).actif, messages: [...(souffleurActif(partie) ? Object.entries(partie.sieges || {}).filter(([, s]) => !s.etat_major).flatMap(([id, s]) => souffleurIO.lire(RACINE, id, partie).map((m) => ({ ...m, quand: m.quand, de: 'souffleur', nom: 'Souffleur', vers: s.nom || id, tour: m.tour, texte: m.texte }))) : []), ...[...new Set(Object.values(partie.sieges).map((s) => s.camp))].flatMap((k) => lireFil(k).filter((m) => m.technique).map((m) => ({ ...m, fil: 'technique', pour_camp: k }))), ...(() => { const mis = pouces.parMessage(pouces.lire(RACINE, partie)); return lireLignes(relCommentaire).map((m) => ({ ...m, fil: 'commentaire', ...(mis[m.quand] ? { pouces: mis[m.quand] } : {}) })); })(),
          // ce que l'arbitre a rendu à chaque camp (comptes rendus et dépêches) : la tribune lit les deux
          ...[...new Set(Object.values(partie.sieges).map((s) => s.camp))].flatMap((k) => lireFil(k).filter((m) => m.de === 'mj' && (m.compte_rendu || m.depeche)).map((m, i, tous) => ({ ...m, fil: 'mj', pour_camp: k, quand: String(m.quand || '') + '#' + k + '-' + (m.tour ?? '') + (m.zone ? '-' + m.zone : '') })))]
          .sort((a, b) => (Number(a.tour) || 0) - (Number(b.tour) || 0) || String(a.quand || '').localeCompare(String(b.quand || ''))) });
      if (!siegeValide()) return repondre(res, 400, { erreur: 'Siège inconnu.' });
      const camp = partie.sieges[siege].camp;
      const messages = [...lireFil(camp).map((m) => ({ ...m, fil: 'mj' })),
        ...lireLignes(relConseil(camp, siege)).filter((m) => m.de === 'table' || !m.pour || m.pour === siege || m.de === siege).map((m) => ({ ...m, fil: 'conseiller' }))]
        .sort((a, b) => a.quand.localeCompare(b.quand));
      const cfgC = contexte(ech).cfg.conseiller || {};
      const voix = voixDe(siege, ech);
      return repondre(res, 200, { camp, messages, parole: { portee_m: voix.portee_m, empeche: voix.empeche, interlocuteurs: voix.liste.map((p) => ({ id: p.id, nom: p.nom, camp: p.camp, distance_m: p.distance_m })) }, conseiller: true, mode: modeDe(siege, contexte(ech).cfg), modes: cfgC.modes || {}, sorts: lireOuNul(relSorts(siege)) || {}, ...(() => { const mien = [...aCotes.values()].find((x) => x.siege === siege); return { mj_occupe: !!(mien || enCours), occupe_a: mien?.quoi || enCours?.quoi || null }; })(), en_file: file.length, lanceur_actif: !!(lireOuNul('lanceur.json') || {}).actif });
    }
    if (chemin === '/api/plan' && req.method === 'POST') {
      const c = await corps();
      if (!c || !siegeValide()) return repondre(res, 400, { erreur: 'Demande refusée.' });
      if (!estHumain(partie, siege)) return repondre(res, 403, { erreur: "Ce siège est tenu par l'IA." });
      const cx = contexte(ech), camp = partie.sieges[siege].camp, tour = partie.echelles[ech].tour;
      if (cx.cfg.lieutenants?.[siege]) return repondre(res, 403, { erreur: "Un lieutenant n'adopte pas de plan : c'est son chef qui décide." });
      const vue = lireVue(ech, camp) || { forces: [] };
      if (!bataillesPour(cx, camp, vue.forces, siege).length) return repondre(res, 400, { erreur: 'Cette partie se joue sans batailles : pas de plan.' });
      if (!c.abandonner && messagesCmd.enReconnaissance(ech, siege, vue)) return repondre(res, 409, { erreur: messagesCmd.REFUS_RECO });
      let plan = null;
      if (c.abandonner) { fs.rmSync(abs(relPlan(camp, siege)), { force: true }); }
      else {
        let source = c.plan;
        if (c.quand && c.id) {      // un plan proposé par le chef des armées, désigné par son message et sa lettre
          const m = lireLignes(relConseil(camp, siege)).find((x) => x.quand === c.quand && Array.isArray(x.plans));
          source = m?.plans.find((p) => p.id === c.id);
          if (!source) return repondre(res, 404, { erreur: 'Ce plan proposé est introuvable.' });
          if (c.amender && typeof c.amender === 'object') source = { ...source, ...c.amender };
        }
        const net = nettoyerPlan(cx, camp, siege, source, vue);
        if (!net) return repondre(res, 400, { erreur: 'Plan illisible : il lui faut au moins une bataille de ce camp avec son verbe.' });
        const ancien = lirePlan(camp, siege);
        plan = ancrerCalendrier({ camp, par: siege, pose_au_tour: tour, ...net, precedent: ancien ? { nom: ancien.nom, pose_au_tour: ancien.pose_au_tour } : null, historique: [] }, tour);
        ecrireJson(relPlan(camp, siege), plan);
        ajouterLigne(relConseil(camp, siege), { tour, de: 'table', pour: siege, texte: `Plan adopté : « ${plan.nom} ».` });
      }
      // le lieutenant traduit le plan : s'il a déjà écrit sa feuille de ce tour, il la refait (tant que l'arbitre n'a pas commencé)
      const resolu = enCours?.quoi === 'mj' || !!(lireOuNul(REL_LANCEMENTS) || {})[cleLancement({ quoi: 'mj', ech, tour })];
      // camp qui commande par cavaliers : le plan n'atteint les commandants que par messages, que le chef des armées rédige aussitôt
      const parMsg = messagesCmd.pourSiege(ech, siege), lanceurP = lireOuNul('lanceur.json') || {};
      const refaits = resolu || parMsg ? [] : refaireLieutenants(ech, siege);
      if (plan && parMsg) { if (lanceurP.actif && lanceurP.conseiller) planifier({ quoi: 'conseil', genre: 'messages', camp, siege, tour, ech, texte: plan.nom, id: 'messages-' + siege }); }
      else if (plan) annoncerChangement(siege, ech, `ton chef a adopté le plan « ${plan.nom} »`);
      return repondre(res, 200, { ok: true, plan, refaits, effet: resolu ? 'au tour suivant' : 'ce tour', ...(parMsg ? { messages: true } : {}) });
    }
    if (chemin === '/api/conseil' && req.method === 'POST') {
      // le mode d'écoute du conseiller, et ce que le joueur fait de ses propositions
      const c = await corps();
      if (!c || !siegeValide()) return repondre(res, 400, { erreur: 'Demande refusée.' });
      const camp = partie.sieges[siege].camp, tour = partie.echelles[ech].tour, cfg = contexte(ech).cfg;
      const actif = !!(lireOuNul('lanceur.json') || {}).actif;
      if (c.mode && cfg.conseiller?.modes?.[c.mode]) {
        ecrireJson(relModes, { ...(lireOuNul(relModes) || {}), [siege]: c.mode });
        if (false) planifier({ quoi: 'conseil', genre: 'plan', camp, siege, tour, ech, texte: '', id: 'plan-' + siege });
      }
      if (c.sort && c.sort.id) {
        const tous = { ...(lireOuNul(relSorts(siege)) || {}) }, cleSort = String(c.sort.id).slice(0, 40);
        if (texte(c.sort.valeur, 40)) tous[cleSort] = texte(c.sort.valeur, 40); else delete tous[cleSort];     // valeur vide : le joueur a annulé son geste
        ecrireJson(relSorts(siege), tous);
        if (/refus|supprim/i.test(c.sort.valeur || '')) annoncerChangement(siege, ech, `ton chef a supprimé la proposition ${c.sort.id}`);
        if (!c.sort.valeur) annoncerChangement(siege, ech, `ton chef est revenu sur son geste pour la proposition ${c.sort.id} : elle est de nouveau sur la carte`);
      }
      return repondre(res, 200, { ok: true, mode: modeDe(siege, cfg) });
    }
    if (chemin === '/api/tribune-mode' && req.method === 'POST') {      // la bascule commentateur / analyste : elle vaut pour la prochaine prise de parole
      if (siege !== 'arbitre') return repondre(res, 403, { erreur: 'Seule la tribune choisit sa voix.' });
      const c = await corps(), v = voixTribune();
      if (c?.voix === 'commentateur' || c?.voix === 'analyste' || c?.voix === 'coach' || c?.voix === 'coach_mj') v[c.voix] = !!c.actif;      // un interrupteur par voix
      else { v.analyste = c?.mode === 'analyste'; v.commentateur = !v.analyste; }           // l'ancienne bascule : cette voix seule
      ecrireJson(relModeTribune, { ...v, depuis: new Date().toISOString() });
      return repondre(res, 200, { ok: true, mode: modeTribune(), voix: v });
    }
    if (chemin === '/api/chat' && req.method === 'POST') {
      const c = await corps();
      const question = texte(c?.texte, 2000);
      if (siege === 'arbitre') {
        if (!question) return repondre(res, 400, { erreur: 'Question vide.' });
        const l = lireOuNul('lanceur.json') || {};
        // la tribune répond même quand la partie est en pause : la pause arrête les IA et l'arbitre, pas la conversation
        if (!l.commentateur) return repondre(res, 409, { erreur: "Le commentateur n'est pas lancé : lanceur.json ne dit pas comment le lancer." });
        questionAuCommentateur(ech, partie.echelles[ech].tour, question, typeof c?.a === 'string' ? c.a : null);
        return repondre(res, 200, { ok: true });
      }
      if (!siegeValide() || !question) return repondre(res, 400, { erreur: 'Question vide ou siège inconnu.' });
      const camp = partie.sieges[siege].camp, tour = partie.echelles[ech].tour;
      const actif = !!(lireOuNul('lanceur.json') || {}).actif;
      if (c.a === 'parole') {
        // de vive voix, à un personnage à portée : le message part aussitôt à l'IA qui le tient, sa réponse revient dans le fil
        const vers = voixDe(siege, ech).liste.find((p) => p.id === c.vers);
        if (!vers) return repondre(res, 400, { erreur: "Ce personnage n'est pas, ou n'est plus, à portée de voix." });
        const repondant = repondantDe(partie, vers), campR = repondant ? partie.sieges[repondant].camp : vers.camp;
        ajouterAuFil(camp, { tour, de: siege, parole: true, vers: { id: vers.id, nom: vers.nom }, texte: question });
        if (campR !== camp) ajouterAuFil(campR, { tour, de: 'parole', nom: partie.sieges[siege].nom, a: vers.nom, texte: question });
        const ia = !!repondant && !estHumain(partie, repondant);
        if (actif && ia) planifier({ quoi: 'parole', camp, siege, tour, ech, texte: question, vers, repondant, id: crypto.randomUUID() });
        else ajouterAuFil(camp, { tour, de: 'table', texte: ia ? 'Lancement automatique coupé : la parole est notée, la réponse viendra quand on le lancera.' : `Vos mots sont portés à ${vers.nom} : sa réponse dépend du joueur qui le tient.` });
        return repondre(res, 200, { ok: true, transmis: actif && ia });
      }
      if (c.a === 'conseiller') {
        // une demande au conseiller fait la queue comme une question au MJ ; elle ne change ni le tour ni l'état
        const ctx = contexte(ech), vueCamp = lireVue(ech, camp) || { forces: [], observations: [] };
        const montre = (Array.isArray(c.montre) ? c.montre.slice(0, 12) : []).map((r) => resoudreRef(ctx, vueCamp, r)).filter(Boolean);
        ajouterLigne(relConseil(camp, siege), { tour, de: siege, texte: question, ...(montre.length ? { surbrillance: montre.map((m) => ({ ...m, ton: 'info' })) } : {}) });
        const repA = texte(c.reponse_a, 300);
        // le chef des armées suit la zone de combat que le joueur a sous les yeux
        const zs = c.zone ? zonesPour(ech, camp, false) : null, zVue = zs?.zones.find((z) => z.id === c.zone);
        const suffixeZone = !zVue ? '' : `\n\nIl ou elle a SOUS LES YEUX la zone de combat « ${zVue.nom} » (quartiers : ${zVue.noms.join(', ')}${zVue.batailles.length ? ` ; batailles : ${zVue.batailles.join(', ')}` : ''}) : c'est d'elle qu'on parle, sauf mention contraire.${zs.zones.length > 1 ? ` Autres zones de combat en cours : ${zs.zones.filter((z) => z !== zVue).map((z) => `« ${z.nom} »`).join(', ')}.` : ''}`;
        const suffixe = suffixeZone + (repA ? `\n\nIl ou elle répond, SUR LA CARTE, à ce passage précis de ton dernier message : « ${repA} »` : '') + (!montre.length ? '' : `\n\nEn parlant, il ou elle MONTRE SUR LA CARTE, dans cet ordre : ${montre.map((m, i) => `${i + 1}. ${m.genre} « ${m.nom} » (id : ${m.id})`).join(' ; ')}.` );
        if (actif) planifier({ quoi: 'conseil', camp, siege, tour, ech, texte: question + suffixe, id: crypto.randomUUID() });
        return repondre(res, 200, { ok: true, transmis: actif });
      }
      ajouterAuFil(camp, { tour, de: siege, texte: question });
      // une question fait la queue derrière une résolution en cours ; elle ne change ni le tour ni l'état
      if (actif) planifier({ quoi: 'question', camp, siege, tour, ech, texte: question, id: crypto.randomUUID() });
      return repondre(res, 200, { ok: true, transmis: actif });
    }
    // La dictée (voix/voix.mjs) : l'audio du micro est transcrit par Whisper local, rien n'est gardé.
    if (chemin === '/api/transcrire' && req.method === 'POST') {
      if (url.searchParams.has('chauffe')) { prechaufferVoix(); return repondre(res, 200, { ok: true }); }
      return traiterTranscription(req, res, repondre);
    }
    // La lecture à voix haute des bulles (voix/dire.mjs) : le texte part chez ElevenLabs, le son revient ; la clé reste ici.
    if (chemin === '/api/dire' && (req.method === 'POST' || req.method === 'GET')) return traiterDire(req, res, repondre);
    if (req.method !== 'GET') return repondre(res, 405, { erreur: 'Méthode non permise.' });

    // Tant que la composition est ouverte, la table renvoie chaque siège vers la sélection.
    if (['/', '/index.html', '/page/index.html'].includes(chemin) && composition.ouverte()) { res.writeHead(302, { Location: '/page/selection.html' + url.search, 'Cache-Control': 'no-store' }); return res.end(); }
    if (chemin === '/' || chemin === '/index.html') return servirFichier(req, res, abs('page', 'index.html'));
    // Seuls page/, donnees/ et pions/ sont servis tels quels. L'état, les ordres, le fil et la mise en place
    // ne sortent que par /api, filtrés selon le siège.
    // le palmarès de fin (récit et images, brouillard levé) : seulement une fois la partie finie
    if (chemin.startsWith('/palmares/')) {
      const base = abs('palmares'), fichier = path.normalize(path.join(RACINE, chemin)), p0 = lirePartie();
      if (!fichier.startsWith(base) || !finDePartie(p0, p0.echelle || 'ville')) return repondre(res, 403, { erreur: 'Le palmarès ne se lit qu\'une fois la partie finie.' });
      return servirFichier(req, res, fichier);
    }
    for (const prefixe of ['/page/', '/donnees/', '/pions/', '/tribune/']) {
      if (chemin.startsWith(prefixe)) {
        const base = abs(prefixe.slice(1));
        const fichier = path.normalize(path.join(RACINE, chemin));
        if (!fichier.startsWith(base)) return repondre(res, 403, { erreur: 'Interdit.' });
        // Le plan du château de la partie porte ce que l'arbitre cache à un camp : il ne sort que par /api/chateau, filtré.
        if (fichier === path.normalize(abs(...fichierPlanChateau().split('/')))) return repondre(res, 403, { erreur: 'Le plan du château se lit par /api/chateau.' });
        return servirFichier(req, res, fichier);
      }
    }
    repondre(res, 404, { erreur: 'Introuvable.' });
  } catch (e) {
    console.error(e);
    repondre(res, 500, { erreur: 'Erreur du serveur : ' + e.message });
  }
});

if (!existe('partie.json')) {
  console.error('\n  Partie pas encore installée : lancez d\'abord  node outils/installer-partie.mjs\n');
  process.exit(1);
}
serveur.listen(PORT, () => {
  const partie = lirePartie(), P = partie.echelles[partie.echelle];
  console.log(`\n  ${partie.nom} — table de jeu (${partie.echelle} : ${P.phase}, tour ${P.tour} ; mode ${partie.mode})\n`);
  for (const [s, info] of Object.entries(partie.sieges).filter(([id]) => estHumain(partie, id))) console.log(`  ${info.nom.padEnd(20)} http://localhost:${PORT}/?joueur=${s}`);
  console.log(`  ${"L'arbitre".padEnd(20)} http://localhost:${PORT}/?joueur=arbitre`);
  for (const liste of Object.values(os.networkInterfaces()))
    for (const i of liste || []) if (i.family === 'IPv4' && !i.internal) console.log(`  (réseau local : http://${i.address}:${PORT}/ )`);
  const actif = (lireOuNul('lanceur.json') || {}).actif;
  console.log(`\n  Lanceur de l'IA et du MJ : ${actif ? 'ACTIF' : 'inactif (lanceur.json → "actif": true pour que « Fin du tour » les déclenche)'}`);
  console.log('  Ctrl+C pour arrêter.\n');
  const veiller = () => { for (const e of ECHELLES) if (existe('echelles', `${e}.json`)) { try { suivreLeTour(e); } catch (err) { console.error(err.message); } } };
  veiller();
  try { reprendreLaFile(); } catch (err) { console.error(err.message); }
  setTimeout(rattraperCommentaire, 5000);      // un commentaire d'après-tour coupé par la relance
  // le tour peut aussi être avancé à la main dans partie.json : on regarde de temps en temps
  setInterval(() => { if (!enCours) veiller(); rattraperCommentaire(); }, 20000);      // le rattrapage aussi : une pause levée en éditant lanceur.json ne passe par aucune route
});
