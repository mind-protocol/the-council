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
import { fileURLToPath } from 'node:url';
import { creerRattacheur } from './page/geo.js';
import { traiterTranscription, prechaufferVoix } from './voix/voix.mjs';
import { traiterDire } from './voix/dire.mjs';
import { prendreApresTour } from './outils/instantane.mjs';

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
  fs.writeFileSync(abs(rel), jsonLisible(objet));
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
const relConseil = (camp) => path.join('chat', `conseil-${camp}.jsonl`);   // le fil du conseiller de guerre du camp

const lirePartie = () => lireJson('partie.json');
// « Tout en IA » : partie.auto = { jusqu: N } fait jouer TOUS les sièges par l'IA tant que le tour de l'échelle
// active ne dépasse pas N (N = le tour en cours pour un seul tour, 9999 pour enchaîner). Rien d'autre ne change :
// dès que l'arbitre ouvre le tour N+1, chaque siège revient à qui le tenait.
const autoActif = (partie) => !!partie.auto && (partie.echelles[partie.echelle]?.tour ?? 0) <= (partie.auto.jusqu ?? 0);
const estHumain = (partie, siege) => !autoActif(partie) && (partie.mode !== 'ia' || partie.sieges[siege].tenu_par !== 'ia');

// ------------------------------------------------------- contexte d'une échelle
const contextes = new Map();
function contexte(ech) {
  const cfg = lireJson('echelles', `${ech}.json`);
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

const CATEGORIE = { troupes: 'colonne', defenses: 'defense', navires: 'navires', dragons: 'dragon', personnes: 'personne', reseaux: 'agents' };
function categorieDe(c, type) {
  if (c.cfg.categorie_des_types?.[type]) return c.cfg.categorie_des_types[type];
  if (type === 'chevaliers') return 'cavalerie';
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
function dessinDe(c, camp, o) {
  const essais = [o.pion, `dragon:${o.id}`, o.pion_ref && `dragon:${o.pion_ref}`,
    `personne:${PERSONNES[o.pion_ref || o.id] || String(o.pion_ref || o.id).replace(/^p-/, '')}`,
    o.type === 'dragon-enchaine' && 'dragon:dragon-enchaine', `${camp}:${o.type}`];
  for (const e of essais) if (e && c.dessins.has(e)) return c.dessins.get(e);
  return null;
}
const lieuDe = (c, o) => (o.x == null || o.y == null ? null : c.rattacher(o.x, o.y));

// Qui commande une troupe : son siège, le lieutenant de son siège, ou le chef dont son siège est le lieutenant
// (echelles/<id>.json, « lieutenants »). Entre deux ordres pour la même troupe, celui du chef l'emporte.
const commande = (cfg, siege, f) => !!siege && (f.joueur === siege || cfg.lieutenants?.[siege] === f.joueur || cfg.lieutenants?.[f.joueur] === siege);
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
    age: o.age || '', age_heures: o.age_heures ?? 0, certitude: o.certitude || 'douteux',
    x: o.x ?? null, y: o.y ?? null, lieu: lieuDe(c, o), engage: o.engage || null,
    dessin: dessinDe(c, campVu, { pion: typeof o.pion === 'string' && o.pion.includes(':') ? o.pion : null, pion_ref: o.pion, id: o.id, type: o.pion_type }),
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
    for (const o of f?.ordres || []) res[o.unite.id] = { tour: t, verbe: o.verbe, lieu: o.lieu, cible: o.cible, axe: o.axe && { points: o.axe.points }, quand: o.quand, but: o.but, condition: o.condition };
  }
  return res;
}

// Les ordres en cours des autres sièges du même camp : la carte les montre, pour qu'on voie ce que fera toute l'armée.
function ordresAllies(partie, ech, tour, siege) {
  const camp = partie.sieges[siege]?.camp, res = {};
  for (const [s, d] of Object.entries(partie.sieges)) {
    if (s === siege || d.camp !== camp) continue;
    // la feuille que notre lieutenant vient de rendre pour ce tour se voit tout de suite : son chef peut la corriger d'un ordre à lui
    const lieutenant = contexte(ech).cfg.lieutenants?.[s] === siege;
    for (const [id, o] of Object.entries(ordresEnCours(ech, tour + (lieutenant ? 1 : 0), s))) res[id] = { ...o, siege: s };
  }
  return res;
}

// La limite d'ordres se lit par phase (0 ou null : sans plafond, un ordre par unité).
function limiteOrdres(cfg, phase, siege = null) {
  const l = cfg.phases?.[phase]?.limite_ordres ?? cfg.limite_ordres ?? 5;
  if (!l) return 80;
  // un siège sans lieutenant, et qui n'en est pas un, commande seul tout son camp : il a droit à plus d'ordres
  const lts = cfg.lieutenants || {}, seul = !!siege && Object.keys(lts).length > 0 && !lts[siege] && !Object.values(lts).includes(siege);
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

function etatPour(siege, ech) {
  const partie = lirePartie();
  const arbitre = siege === 'arbitre';
  if (!arbitre && !partie.sieges[siege]) return null;
  const c = contexte(ech);
  const P = partie.echelles[ech];
  const camp = arbitre ? null : partie.sieges[siege].camp;
  const autreCamp = camp === 'noirs' ? 'verts' : 'noirs';
  let forces = [], observations = [], messagers = [], chef = null;
  if (arbitre) {
    const verite = ech === 'ville' ? lireOuNul('etat', 'verite.json') : null;
    const pions = verite ? verite.pions : ['noirs', 'verts'].flatMap((k) => (lireOuNul(relVue(ech, k))?.forces || []).map((f) => ({ ...f, camp: k })));
    forces = pions.map((f) => force(c, f, f.camp, null, P.phase));
    messagers = verite?.messagers || [];
  } else {
    const vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
    forces = vue.forces.map((f) => force(c, f, camp, siege, P.phase));
    observations = vue.observations.map((o) => observation(c, o, autreCamp));
    messagers = vue.messagers || [];          // un camp ne voit que ses propres messagers
    chef = chefDe(partie, siege, vue);
  }
  const etat = {
    partie: { id: partie.id, nom: partie.nom, variante: partie.variante, mode: partie.mode, echelle_active: partie.echelle, ...P },
    echelle: c.cfg, echelles: ECHELLES.filter((e) => existe('echelles', `${e}.json`)).map((e) => ({ id: e, bouton: lireJson('echelles', `${e}.json`).bouton })),
    sieges: partie.sieges, moi: siege, camp, arbitre,
    forces, observations,
    rendues: rendues(partie, ech), tour_etat: etatDuTour(partie, ech),
    feuille: arbitre ? null : lireOuNul(relFeuille(ech, P.tour, siege)),
    brouillon: arbitre ? null : lireOuNul(relBrouillon(ech, P.tour, siege)),
    ordres_en_cours: arbitre ? {} : ordresEnCours(ech, P.tour, siege),
    ordres_allies: arbitre ? {} : ordresAllies(partie, ech, P.tour, siege),
    messagers, chef, plan: arbitre ? null : planDe(ech, P.tour, siege),
    feux: feuxPour(c, ech, camp, arbitre),
    limite_ordres: limiteOrdres(c.cfg, P.phase, arbitre ? null : siege),
  };
  if (arbitre) {
    etat.feuilles = {};
    for (const s of Object.keys(partie.sieges)) etat.feuilles[s] = lireOuNul(relFeuille(ech, P.tour, s));
  }
  return etat;
}

// ------------------------------------------------------------- les feuilles
// les textes d'ordres (but, condition) portent des conditions entières : 4 000 caractères, pas 600
const LONG = 4000;
const texte = (v, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const nombre = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);

function nettoyerLieu(c, l) {
  if (!l || !Number.isFinite(l.x) || !Number.isFinite(l.y)) return null;
  const frais = c.rattacher(l.x, l.y); // le serveur refait la traduction : le nom ne dépend pas du navigateur
  if (l.voie) frais.voie = texte(l.voie, 80);
  return frais;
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
  if (corps.tour != null && corps.tour !== tour) return [409, { erreur: `Cette feuille est pour le tour ${corps.tour}, or la partie en est au tour ${tour}. Rechargez la page.` }];
  if (existe(relFeuille(ech, tour, siege))) return [409, { erreur: 'La feuille de ce tour est déjà rendue : elle est verrouillée.' }];
  const liste = Array.isArray(corps.ordres) ? corps.ordres : [];
  const limite = limiteOrdres(c.cfg, P.phase, siege);
  if (liste.length > limite) return [400, { erreur: `En phase « ${P.phase} », une feuille porte au plus ${limite} ordres.` }];
  const camp = partie.sieges[siege].camp;
  const vue = lireOuNul(relVue(ech, camp)) || { forces: [] };
  const miennes = new Map(vue.forces.filter((f) => commande(c.cfg, siege, f)).map((f) => [f.id, f]));
  const ordres = [];
  for (const [i, o] of liste.entries()) {
    const f = miennes.get(o?.unite?.id ?? o?.unite);
    if (!f) return [400, { erreur: `Ordre ${i + 1} : l'unité n'appartient pas à ce siège.` }];
    const v = typeof o.verbe === 'string' ? { libelle: o.verbe, libre: true } : o.verbe || {};
    const libelle = texte(v.libelle, 120);
    if (!libelle) return [400, { erreur: `Ordre ${i + 1} : il manque le verbe.` }];
    const but = texte(o.but, LONG);
    if (!but) return [400, { erreur: `Ordre ${i + 1} : il manque le but.` }];
    const cible = o.cible;
    ordres.push({
      rang: i + 1,
      unite: { id: f.id, nom: f.nom, type: f.type, categorie: categorieDe(c, f.type), commandant: f.chef || f.cavalier || f.commandant || '', position: lieuDe(c, f) },
      verbe: { id: v.libre || !v.id ? 'autre' : texte(v.id, 60), libelle, libre: !!v.libre || !v.id, lourd: !!v.lourd },
      lieu: nettoyerLieu(c, o.lieu),
      cible: cible && cible.id ? { genre: texte(cible.genre, 30), id: texte(cible.id, 80), nom: texte(cible.nom, 160) } : null,
      axe: nettoyerAxe(c, o.axe),
      quand: texte(o.quand, 160),
      but,
      condition: texte(o.condition, LONG),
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
    ordres,
  }];
}

function enregistrerFeuille(siege, ech, corps) {
  const [code, feuille] = composerFeuille(siege, ech, corps);
  if (code !== 200) return [code, feuille];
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
let enCours = null;            // { quoi, siege, depuis } : un seul lancement à la fois
const file = [];               // travaux en attente
const erreurs = [];

function etatDuTour(partie, ech) {
  const r = rendues(partie, ech), sieges = Object.keys(partie.sieges);
  const humains = sieges.filter((s) => estHumain(partie, s)), ias = sieges.filter((s) => !estHumain(partie, s));
  const lanceur = lireOuNul('lanceur.json') || {};
  let etape = 'ordres';
  if (humains.every((s) => r[s])) etape = ias.some((s) => !r[s]) ? 'ia' : 'mj';
  if (etape !== 'ordres' && !lanceur.actif) etape = etape === 'ia' ? 'attente-ia' : 'attente-mj';
  return {
    tour: partie.echelles[ech].tour, etape, rendues: r,
    attend: etape === 'ordres' ? humains.filter((s) => !r[s]) : ias.filter((s) => !r[s]),
    en_cours: enCours || (iasEnCours.size ? { quoi: 'ia', siege: [...iasEnCours.keys()][0] } : null), ia_en_cours: [...iasEnCours.keys()],
    en_file: file.length, erreurs: erreurs.slice(-3), lanceur_actif: !!lanceur.actif,
    auto: autoActif(partie) ? { jusqu: partie.auto.jusqu, continu: partie.auto.jusqu >= 9999 } : null,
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
function noterLancement(t, champs) {
  const r = lireOuNul(REL_LANCEMENTS) || {};
  r[cleLancement(t)] = { ...(r[cleLancement(t)] || {}), ...champs, ...(champs.debut ? { serveur: BOOT, pid: null, pids: [] } : {}) };
  ecrireJson(REL_LANCEMENTS, r);
}
function oublierLancement(t) {
  const r = lireOuNul(REL_LANCEMENTS) || {};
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
function apresArbitre(t) {
  // une copie de l'état après chaque tour résolu : de quoi revenir en arrière ou reporter l'état ailleurs
  try { prendreApresTour(t.ech, t.tour); } catch (err) { console.error(`  instantané manqué : ${err.message}`); }
  commenter('apres', t.ech, t.tour); ouvrirConseils(t.ech, t.tour);
}

// Appelé au démarrage, à chaque feuille rendue, après chaque lancement, et de temps en temps.
// En mode « contre l'IA », l'IA joue EN MÊME TEMPS que les humains : elle est lancée dès l'ouverture du tour.
// Le double aveugle tient parce que son bac ne contient jamais les feuilles de l'autre camp.
function suivreLeTour(ech) {
  const partie = lirePartie();
  const e = etatDuTour(partie, ech);
  ecrireJson(relTour(ech), { ...e, ecrit_le: new Date().toISOString() });
  if (!e.lanceur_actif || ech !== partie.echelle) return;   // seule l'échelle active de la partie se joue
  const lanceur = lireOuNul('lanceur.json') || {};
  if (solderArbitreOrphelin(ech, e.tour)) return;
  rattraperOuverture(ech, e, partie);
  const sieges = Object.keys(partie.sieges);
  for (const s of sieges) {
    if (estHumain(partie, s) || e.rendues[s]) continue;
    const t = { quoi: 'ia', siege: s, ech, tour: e.tour };
    if (!dejaLance(t, lanceur.ia?.minutes || 20)) lancerIA(t);
  }
  if (sieges.every((s) => e.rendues[s])) {
    const t = { quoi: 'mj', ech, tour: e.tour };
    if (!dejaLance(t, lanceur.mj?.minutes || 40)) planifier(t);
    commenter('avant', ech, e.tour);      // pendant que l'arbitre résout, le commentateur fait ses pronostics
  }
}
// Les IA jouent en parallèle, hors de la file : chacune a son bac fermé, aucune n'attend l'autre ni ne bloque
// le chef des armées. Le registre des lancements garantit toujours une seule IA par tour et par siège.
const iasEnCours = new Map();
function lancerIA(t) {
  if (iasEnCours.has(t.siege)) return;
  const debut = new Date().toISOString();
  noterLancement(t, { debut, fin: null });
  const fini = (champs) => {
    iasEnCours.delete(t.siege);
    noterLancement(t, { fin: new Date().toISOString(), ...champs });
    try { ecrireJson(relTour(t.ech), { ...etatDuTour(lirePartie(), t.ech), ecrit_le: new Date().toISOString() }); suivreLeTour(t.ech); } catch (err) { console.error(err.message); }
  };
  iasEnCours.set(t.siege, jouerIA(t, (champs) => noterLancement(t, champs)).then(() => fini({ ok: true }), (e) => {
    console.error(`  échec (ia, ${t.siege}) : ${e.message}`);
    erreurs.push({ quand: new Date().toISOString(), quoi: 'ia', siege: t.siege, message: e.message.slice(0, 400) });
    fini({ ok: false, message: e.message.slice(0, 400) });
  }));
}
// L'arbitre vient de rendre un tour : le chef des armées de chaque siège humain prend aussitôt la parole sur le
// tour qui s'ouvre (ce qui a changé, ce qui presse, ses propositions), sans attendre qu'on l'interroge.
function ouvrirConseils(ech, tourResolu) {
  try {
    const lanceur = lireOuNul('lanceur.json') || {}, partie = lirePartie(), tour = partie.echelles[ech]?.tour;
    if (!lanceur.actif || !lanceur.conseiller || !(tour > tourResolu)) return;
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
      if (enCours?.quoi === 'conseil' || file.some((t) => t.quoi === 'conseil' && t.siege === siege)) continue;
      ouverturesTentees.add(cle);
      let dite = false;
      try { dite = fs.readFileSync(abs(relConseil(camp)), 'utf8').split(/\r?\n/).slice(-200).some((l) => { try { const o = JSON.parse(l); return o.tour === e.tour && o.de === 'conseiller' && o.pour === siege; } catch { return false; } }); } catch { /* pas encore de fil */ }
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
  try { ecrireJson(REL_FILE, [enCours, ...file].filter(aGarder).map(({ depuis, ...t }) => t)); } catch (e) { console.error(`  file d'attente non gardée : ${e.message}`); }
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
  if (enCours || !file.length) return;
  const t = file.shift();
  enCours = { ...t, depuis: new Date().toISOString() };
  const suivi = t.quoi === 'ia' || t.quoi === 'mj';
  if (suivi) noterLancement(t, { debut: enCours.depuis, fin: null });
  try {
    const surDepart = (champs) => noterLancement(t, champs);
    if (t.quoi === 'ia') await jouerIA(t, surDepart);
    if (t.quoi === 'mj') await resoudreMJ(t, surDepart);
    if (t.quoi === 'question') await repondreMJ(t);
    if (t.quoi === 'conseil') await repondreConseil(t);
    if (t.quoi === 'parole') await repondreParole(t);
    if (suivi) noterLancement(t, { fin: new Date().toISOString(), ok: true });
    if (t.quoi === 'mj') apresArbitre(t);
  } catch (e) {
    if (suivi) noterLancement(t, { fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 400) });
    console.error(`  échec (${t.quoi}) : ${e.message}`);
    erreurs.push({ quand: new Date().toISOString(), quoi: t.quoi, siege: t.siege || null, message: e.message.slice(0, 400) });
    if (t.quoi === 'question') ajouterAuFil(t.camp, { tour: t.tour, de: 'table', texte: `Le MJ n'a pas pu répondre : ${e.message.slice(0, 200)}` });
    if (t.quoi === 'parole') ajouterAuFil(t.camp, { tour: t.tour, de: 'table', texte: `${t.vers.nom} n'a pas pu répondre : ${e.message.slice(0, 200)}` });
    if (t.quoi === 'conseil') ajouterLigne(relConseil(t.camp), { tour: t.tour, de: 'table', pour: t.siege, texte: `Le chef des armées n'a pas pu répondre : ${e.message.slice(0, 200)}` });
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

// Lance une commande de lanceur.json, le prompt sur l'entrée standard. Rend la sortie standard.
function lancer(conf, prompt, cwd, marques, surDepart) {
  return new Promise((ok, ko) => {
    const args = [];
    for (const a of conf.arguments || []) {
      const v = a.replace(/\{(\w+)\}/g, (m, k) => (k in marques ? marques[k] : m));
      args.push(v);
    }
    const win = process.platform === 'win32';
    const p = win
      ? spawn([conf.commande, ...args.map((a) => `"${a.replaceAll('"', '\\"')}"`)].join(' '), { cwd, shell: true, windowsHide: true })
      : spawn(conf.commande, args, { cwd });
    let clos = false;
    if (surDepart && p.pid) {
      try { surDepart({ pid: p.pid }); } catch { /* le registre attendra */ }
      for (const s of [3, 20, 60]) setTimeout(() => { if (!clos) descendance(p.pid).then((pids) => { if (!clos && pids.length) surDepart({ pids }); }).catch(() => {}); }, s * 1000).unref();
    }
    let sortie = '', err = '';
    const garde = setTimeout(() => { tuer(p.pid); ko(new Error(`délai dépassé (${conf.minutes || 20} min)`)); }, (conf.minutes || 20) * 60000);
    p.stdout.on('data', (d) => { sortie += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { clos = true; clearTimeout(garde); ko(e); });
    p.on('close', (code) => {
      clos = true; clearTimeout(garde);
      if (code === 0) ok(sortie.trim()); else ko(new Error(`la commande s'est arrêtée avec le code ${code} : ${(err || sortie).trim().slice(-300)}`));
    });
    p.stdin.end(prompt);
  });
}

// L'IA joue dans un bac fermé, hors du projet : elle n'y trouve que des copies de ce qu'elle a le droit de lire.
function remplirBac(siege, ech, tour, nomBac = `bac-${siege}`) {
  const partie = lirePartie(), camp = partie.sieges[siege].camp, cfg = contexte(ech).cfg;
  const bac = path.join(ATELIER, nomBac);
  fs.rmSync(bac, { recursive: true, force: true });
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
  const dOrdres = path.join('ordres', sous(ech));
  if (existe(dOrdres)) for (const f of fs.readdirSync(abs(dOrdres))) {
    const m = /^tour-(\d+)-(\w+)\.json$/.exec(f);
    if (!m || !allies.includes(m[2])) continue;
    let plan = false;
    try { plan = lireJson(path.join(dOrdres, f)).phase === 'plan'; } catch { /* feuille illisible : on ne la donne pas */ }
    if (Number(m[1]) < Number(tour) || plan) copier(path.join(dOrdres, f));
  }
  fs.mkdirSync(path.join(bac, 'ia'), { recursive: true });
  return { bac, camp };
}

// Un siège lieutenant (echelles/<id>.json, « lieutenants ») ne joue pas ses troupes à lui : il fait agir celles que son chef laisse sans rien à faire.
function consigneLieutenant(siege, ech, tour) {
  const partie = lirePartie(), chef = contexte(ech).cfg.lieutenants?.[siege];
  if (!chef || !partie.sieges[chef]) return '';
  const camp = partie.sieges[siege].camp, vue = lireOuNul(relVue(ech, camp)) || { forces: [] };
  const nomDe = new Map(vue.forces.map((f) => [f.id, f.nom]));
  const enCours = Object.entries(ordresEnCours(ech, tour, chef)).map(([id, o]) => `- ${nomDe.get(id) || id} (${id}) — tour ${o.tour} : ${o.verbe?.libelle || o.verbe} ; but : ${o.but || '—'}${o.condition ? ' ; condition : ' + o.condition : ''}`);
  return [
    '', '---',
    `TON RÔLE A CHANGÉ : TU ES LE LIEUTENANT DE ${partie.sieges[chef].nom.toUpperCase()} (siège « ${chef} »).`,
    "Tu n'as plus de troupes à toi. Tu peux donner un ordre à N'IMPORTE QUELLE troupe de ton camp (tous les pions de ta vue, quel que soit leur champ « joueur »), et ton travail est qu'aucune ne reste à ne rien faire.",
    "- Ton chef commande d'abord. S'il donne ce tour un ordre à une troupe, le tien pour cette troupe est annulé : tu ne vois pas sa feuille du tour, donc ne compte pas sur une troupe qu'il a l'habitude de mener lui-même (son dragon, sa garde).",
    "- Ses ordres encore en cours (ci-dessous) restent valables tant qu'ils ne sont pas accomplis ou devenus sans objet. Ne les contredis pas : ne redonne un ordre à l'une de ces troupes que si le sien est manifestement accompli ou caduc, et dis-le dans le but (« son ordre de prendre la porte est accompli : … »).",
    "- Vise d'abord les troupes inactives : celles qui n'ont aucun ordre en cours, ou dont l'ordre est accompli. Fais-les pousser là où l'ennemi a cédé, soutenir celles qui se battent, tenir ce qui est pris, se reposer quand elles sont épuisées (un ordre de repos est un ordre).",
    "- Sers le plan de ton chef, tel que le montrent ses feuilles passées, le plan d'assaut et les comptes rendus. Tu n'ouvres pas une autre bataille que la sienne, et tu ne risques ni sa personne ni son dragon.",
    "- Dans le but de chaque ordre, écris en un mot pourquoi tu le donnes à sa place.",
    `- Tu as droit à autant d'ordres que ton chef, pas un de plus : ${limiteOrdres(contexte(ech).cfg, partie.echelles[ech].phase, siege)} ce tour-ci. Choisis les troupes inactives où un ordre change le plus de choses.`,
    'Ordres en cours de ton chef :', ...(enCours.length ? enCours : ['(aucun)']), '',
  ].join('\n');
}
// La limite d'ordres de ce siège pour ce tour, dite en clair : elle dépend de la phase et de qui a un lieutenant.
function consigneLimite(siege, ech) {
  const partie = lirePartie(), cfg = contexte(ech).cfg, phase = partie.echelles[ech].phase, lim = limiteOrdres(cfg, phase, siege), base = limiteOrdres(cfg, phase);
  if (lim >= 80) return '';
  return `
LIMITE D'ORDRES DE CE TOUR : ${lim} ordres au plus sur ta feuille (ce chiffre remplace tout autre chiffre lu plus haut)${lim > base ? ` — ${base} pour un siège ordinaire, mais tu commandes seul tout ton camp, sans lieutenant, et tu as droit à moitié plus` : ''}. Une feuille qui en porte davantage est refusée en entier.
`;
}
async function jouerIA({ siege, ech, tour }, surDepart) {
  const lanceur = lireJson('lanceur.json');
  const { bac, camp } = remplirBac(siege, ech, tour);
  const prompt = fs.readFileSync(abs('prompts', 'ia-adverse.md'), 'utf8')
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{tour}}', String(tour))
    .replaceAll('{{rendre}}', "écris-la dans le fichier `feuille.json`, à la racine de ton dossier de travail : un objet JSON `{ \"ordres\": [ … ] }`, chaque ordre avec `unite` (identifiant du pion), `verbe` (`{\"id\": …, \"libelle\": …}` ou un texte libre), `lieu` (`{\"x\": …, \"y\": …}`), `cible` facultative (`{\"genre\": \"observation\" | \"force\", \"id\": …, \"nom\": …}`), `quand`, `but`, `condition`. La table la vérifie et l'enregistre à ta place.")
    + `\n\n---\nTon dossier de travail ne contient que ce que tu as le droit de lire, aux chemins du tableau ci-dessus. Échelle : ${ech}.\n`;
  console.log(`  IA : ${siege} joue le tour ${tour} dans ${bac}`);
  await lancer(lanceur.ia, prompt + consigneLimite(siege, ech) + consigneLieutenant(siege, ech, tour), bac, { projet: PROJET, bac: bac.replaceAll('\\', '/') }, surDepart);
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
  const [code, rep] = enregistrerFeuille(siege, ech, { ...corps, tour });
  if (code !== 200) throw new Error(`feuille de l'IA refusée : ${rep.erreur}`);
  const carnet = path.join(bac, 'ia', `carnet-${camp}.md`);
  if (fs.existsSync(carnet)) { fs.mkdirSync(abs('ia'), { recursive: true }); fs.copyFileSync(carnet, abs('ia', `carnet-${camp}.md`)); }
}

// Le MJ est UNE session, reprise à chaque fois, lancée depuis un dossier fixe hors du dépôt.
function sessionMJ() {
  const s = lireOuNul('mj', 'session.json');
  if (s) return { ...s, reprise: '--resume' };
  const neuf = { id: crypto.randomUUID(), cree_le: new Date().toISOString() };
  return { ...neuf, reprise: '--session-id', neuve: true };
}
async function appelerMJ(message, surDepart) {
  const lanceur = lireJson('lanceur.json');
  const s = sessionMJ();
  const cwd = path.join(ATELIER, 'mj');
  fs.mkdirSync(cwd, { recursive: true });
  const entete = `DOSSIER DU PROJET : ${PROJET}\nTous les chemins de ce texte sont relatifs à ce dossier. Les dés se lancent par : node ${PROJET}/outils/de.mjs …\n\n`;
  const sortie = await lancer(lanceur.mj, entete + message, cwd, { projet: PROJET, session: s.id, reprise: s.reprise }, surDepart);
  if (s.neuve) ecrireJson(path.join('mj', 'session.json'), { id: s.id, cree_le: s.cree_le });
  return sortie;
}
async function resoudreMJ({ ech, tour }, surDepart) {
  console.log(`  MJ : résolution du tour ${tour} (${ech})`);
  const prompt = fs.readFileSync(abs('prompts', 'mj.md'), 'utf8').replaceAll('{{tour}}', deux(tour))
    + `\n\n---\nÉchelle : ${ech}. Le tour, la phase et le moment s'avancent dans partie.json (echelles.${ech}), pas ailleurs.\n`;
  const sortie = await appelerMJ(prompt, surDepart);
  fs.mkdirSync(abs('mj'), { recursive: true });
  fs.appendFileSync(abs('mj', 'reponses.md'), `\n## Tour ${deux(tour)} (${ech}) — ${new Date().toISOString()}\n\n${sortie}\n`);
}
async function repondreMJ({ camp, siege, tour, ech, texte: question }) {
  const sortie = await appelerMJ(`QUESTION D'UN JOUEUR\n${JSON.stringify({ camp, joueur: siege, tour, echelle: ech, texte: question })}\n\nRéponds à ce camp, et à lui seul, comme le dit ta section « Quand un joueur te pose une question ». Ta réponse entière sera affichée telle quelle dans son fil : n'y mets rien d'autre.`);
  ajouterAuFil(camp, { tour, de: 'mj', texte: sortie });
}

// ------------------------------------------------------------- la parole
// De vive voix : un joueur peut parler à un personnage important qui se tient à portée de voix de lui (echelles/<id>.json,
// « parole.portee_m », 150 m à défaut) — un personnage ennemi qu'il voit, ou le chef d'un siège allié. Le message part
// tout de suite à l'IA qui tient ce personnage, avec le contexte ; sa réponse revient dans le fil. Les deux camps gardent
// l'échange dans leur fil (chat/<camp>.jsonl) : l'arbitre le lit, et le chef des armées en est informé.
function ouEst(o, camp) { const q = pointDuPoste(o, camp); return q ? { x: q.x, y: q.y } : { x: o.x, y: o.y }; }
function voixDe(siege, ech) {
  const partie = lirePartie(), camp = partie.sieges[siege].camp, c = contexte(ech);
  const vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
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
const aCommenter = (partie, tour) => { const l = lireOuNul('lanceur.json') || {}; return !!l.actif && !!l.commentateur && (!!l.commentateur.toujours || (!!partie.auto && tour <= (partie.auto.jusqu ?? 0))); };
let filCommentaire = Promise.resolve();
function commenter(moment, ech, tour) {
  if (!aCommenter(lirePartie(), tour)) return;
  const t = { quoi: 'commentaire-' + moment, ech, tour };
  if (dejaLance(t, 8)) return;
  noterLancement(t, { debut: new Date().toISOString(), fin: null });
  filCommentaire = filCommentaire.then(async () => {
    try { await direCommentaire(moment, ech, tour); noterLancement(t, { fin: new Date().toISOString(), ok: true }); }
    catch (e) { console.error(`  commentateur (${moment}, tour ${tour}) : ${e.message.slice(0, 200)}`); noterLancement(t, { fin: new Date().toISOString(), ok: false, message: e.message.slice(0, 300) }); }
  });
}
async function direCommentaire(moment, ech, tour) {
  const lanceur = lireJson('lanceur.json'), c = contexte(ech), cfg = c.cfg;
  const bac = path.join(ATELIER, 'tribune');
  fs.mkdirSync(bac, { recursive: true });
  for (const f of fs.readdirSync(bac)) fs.rmSync(path.join(bac, f), { recursive: true, force: true });
  const copier = (rel) => { if (!existe(rel)) return; fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true }); fs.cpSync(abs(rel), path.join(bac, rel), { recursive: true }); };
  copier('regles.json'); copier('partie.json');
  for (const k of ['secteurs', 'reperes', 'types']) if (cfg.fichiers[k]) copier(cfg.fichiers[k]);
  copier('donnees/fiches-terrain.json'); copier('donnees/savoir-capitaine.md');
  copier(path.join('etat', sous(ech), 'verite.json')); copier(relVue(ech, 'noirs')); copier(relVue(ech, 'verts'));
  for (const d of [path.join('ordres', sous(ech)), 'comptes-rendus']) if (existe(d)) for (const f of fs.readdirSync(abs(d))) if (/^tour-\d+-\w+\.(json|md)$/.test(f)) copier(path.join(d, f));
  copier(relCommentaire);
  const relSession = path.join('conseil', 'session-commentateur.json');
  const consignes = fs.readFileSync(abs('prompts', 'commentateur.md'), 'utf8');
  const empreinte = crypto.createHash('sha1').update(consignes).digest('hex').slice(0, 12);
  const ancienne = lireOuNul(relSession), connue = ancienne && ancienne.consignes === empreinte ? ancienne : null;
  const session = connue || { id: crypto.randomUUID(), cree_le: new Date().toISOString(), consignes: empreinte };
  const P = lirePartie().echelles[ech];
  const suite = moment === 'avant'
    ? `\n\n---\nAVANT LA RÉSOLUTION DU TOUR ${tour}. Les feuilles d'ordres des deux camps viennent d'être rendues (ordres/tour-${deux(tour)}-*.json) ; l'arbitre n'a encore rien résolu. Présente la situation à ton public, analyse ce que chaque général tente, juge ses choix, et donne tes pronostics pour ce tour.\n`
    : `\n\n---\nAPRÈS LA RÉSOLUTION DU TOUR ${tour}. L'arbitre a tranché : la vérité du terrain est à jour (etat/verite.json), les comptes rendus des deux camps sont dans comptes-rendus/tour-${deux(tour)}-*.md. Raconte à ton public ce qui s'est passé, dis ce que valaient tes pronostics d'avant, juge les deux généraux, et annonce ce qu'il faut surveiller au tour suivant (phase : ${P.phase}).\n`;
  const debut = Date.now();
  const sortie = await lancer(lanceur.commentateur, (connue ? 'Rappel : tu es le commentateur de la tribune ; tu réponds par le seul objet JSON { texte, gestes }, trois à six passages terminés chacun par un renvoi [n].' : consignes.replaceAll('{{tour}}', String(tour))) + suite, bac,
    { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id' });
  if (!connue) ecrireJson(relSession, session);
  const i = sortie.indexOf('{'), j = sortie.lastIndexOf('}');
  let d = null;
  if (i >= 0 && j > i) { try { d = JSON.parse(sortie.slice(i, j + 1)); } catch { d = null; } }
  if (!d || typeof d.texte !== 'string') d = { texte: sortie, gestes: [] };
  // il montre ce qu'il veut de la vérité : tous les pions des deux camps sont désignables
  const verite = lireOuNul(path.join('etat', sous(ech), 'verite.json'));
  const pions = verite?.pions || ['noirs', 'verts'].flatMap((k) => lireOuNul(relVue(ech, k))?.forces || []);
  const rejets = [];
  const gestes = validerGestes(c, { forces: pions, observations: [] }, d.gestes, rejets, 16);
  ajouterLigne(relCommentaire, { tour, de: 'commentateur', moment, texte: texte(d.texte, 6000), gestes, rejets, duree_s: Math.round((Date.now() - debut) / 1000) });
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
function remplirBacConseil(camp, ech) {
  const partie = lirePartie(), cfg = contexte(ech).cfg;
  const bac = path.join(ATELIER, `conseil-${camp}`);
  fs.mkdirSync(bac, { recursive: true });
  for (const f of fs.readdirSync(bac)) fs.rmSync(path.join(bac, f), { recursive: true, force: true });
  const copier = (rel) => {
    if (!existe(rel)) return;
    fs.mkdirSync(path.dirname(path.join(bac, rel)), { recursive: true });
    fs.cpSync(abs(rel), path.join(bac, rel), { recursive: true });
  };
  copier('regles.json'); copier('partie.json'); copier(path.join('echelles', `${ech}.json`));
  for (const k of ['secteurs', 'reperes', 'types']) if (cfg.fichiers[k]) copier(cfg.fichiers[k]);
  copier('donnees/fiches-terrain.json'); copier('donnees/savoir-capitaine.md');
  copier(relVue(ech, camp)); copier(relConseil(camp));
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
  for (const m of lireLignes(relConseil(camp))) {
    if (m.de !== 'conseiller' || m.pour !== siege || (tour != null && m.tour !== tour)) continue;
    for (const id of m.carte?.retirer || []) vivantes.delete(id);
    for (const pr of m.carte?.ajouter || []) vivantes.set(pr.id, pr);
  }
  for (const id of Object.keys(sorts)) vivantes.delete(id);
  return vivantes;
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
  const vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
  const forces = new Map(vue.forces.map((f) => [f.id, f]));
  const miennes = new Map(vue.forces.filter((f) => commande(c.cfg, siege, f)).map((f) => [f.id, f]));
  const observations = new Map((vue.observations || []).map((o) => [o.id, o]));
  const verbes = c.cfg.verbes[P.phase] || Object.values(c.cfg.verbes)[0];
  const tonDe = (t) => (['alerte', 'suggestion'].includes(t) ? t : 'info');
  const texteDit = texte(typeof d.texte === 'string' ? d.texte : '', 3000);

  // ---- la carte : propositions ajoutées (ou corrigées, même id) et retirées
  const brouillonLu = lireOuNul(relBrouillon(ech, P.tour, siege));
  const vivantes = propositionsVivantes(camp, siege, P.tour);
  const ajouter = [];
  const servies = new Set((brouillonLu?.ordres || []).map((o) => o.unite));
  let places = limiteOrdres(c.cfg, P.phase, siege) - (brouillonLu?.ordres || []).length;
  for (const o of Array.isArray(d.carte?.ajouter) ? d.carte.ajouter.slice(0, 14) : []) {
    const f = miennes.get(o?.unite?.id ?? o?.unite);
    if (!f) continue;                                   // il ne propose que pour les pions du siège qui demande
    const liste = verbes[categorieDe(c, f.type)] || verbes.colonne || [];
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
      lieu: resoudreLieu(c, o.lieu, camp), cible: o.cible && o.cible.id ? { genre: texte(o.cible.genre, 30), id: texte(o.cible.id, 80), nom: texte(o.cible.nom, 160) } : null,
      quand: texte(o.quand, 160), but: texte(o.but, LONG), condition: texte(o.condition, LONG), risque: texte(o.risque, 300),
    });
  }
  const retirer = (Array.isArray(d.carte?.retirer) ? d.carte.retirer : []).map((x) => String(x)).filter((id) => vivantes.has(id)).slice(0, 30);
  const connues = new Set([...vivantes.keys(), ...ajouter.map((x) => x.id)]);

  // ---- la surbrillance : ce dont il parle
  const surbrillance = [], vus = new Set(), rejets = [];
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
  return { texte: texteDit, surbrillance, gestes, carte: { ajouter, retirer }, verification: { rejets, surbrillances_ajoutees: completes, champs_manquants: ['texte', 'surbrillance', 'carte'].filter((k) => !(k in d)) } };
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
    while (enCours?.quoi === 'conseil' && enCours.camp === camp) await dormir(1000);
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
      const sur = resoudreRef(c, vue, g.sur);
      if (sur && (type !== 'etiquette' || mot)) gestes.push({ n, type, sur, texte: mot, ton });
      else rejets.push(`geste ${n} (${type}) : « ${JSON.stringify(g.sur)} » inconnu ou hors de la vue du camp`);
    } else if (type === 'zone') {
      const zones = (Array.isArray(g.secteurs) ? g.secteurs : [g.sur?.secteur ?? g.sur]).map((x) => resoudreRef(c, vue, { secteur: x })).filter(Boolean).slice(0, 8);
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
  const ech = lirePartie().echelle, c = contexte(ech), vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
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
  if (genre === 'reaction' && mode === 'proposer') return;      // en mode « Proposer », il ne commente pas chaque geste
  const avant = dernierVu.get(siege) || [], maintenant = resumeBrouillon(ech, tour, siege);
  if (genre === 'reaction' && JSON.stringify(avant) === JSON.stringify(maintenant) && !question) return;
  const bac = remplirBacConseil(camp, ech);
  const relSession = path.join('conseil', `session-${camp}.json`);
  // la session est reprise tant que ses consignes n'ont pas changé : un prompt réécrit ouvre une session neuve
  const consignes = fs.readFileSync(abs('prompts', 'conseiller.md'), 'utf8');
  const empreinte = crypto.createHash('sha1').update(consignes).digest('hex').slice(0, 12);
  const ancienne = lireOuNul(relSession);
  const connue = ancienne && ancienne.consignes === empreinte ? ancienne : null;
  const session = connue || { id: crypto.randomUUID(), cree_le: new Date().toISOString(), consignes: empreinte };
  const base = consignes
    .replaceAll('{{camp}}', camp).replaceAll('{{joueur}}', siege).replaceAll('{{joueur_nom}}', partie.sieges[siege].nom)
    .replaceAll('{{tour}}', String(tour)).replaceAll('{{phase}}', partie.echelles[ech].phase).replaceAll('{{echelle}}', ech)
    .replaceAll('{{mode}}', mode).replaceAll('{{mode_nom}}', c.cfg.conseiller?.modes?.[mode]?.nom || mode);
  const vivantes = [...propositionsVivantes(camp, siege, tour).values()].map((p) => `${p.id} : ${p.unite} — ${p.verbe.libelle} — ${p.lieu?.texte || ''}`);
  const lim = limiteOrdres(c.cfg, partie.echelles[ech].phase, siege), dejaLa = (lireOuNul(relBrouillon(ech, tour, siege))?.ordres || []).length;
  let suite = `\n\n---\nMODE : ${mode}.\nFeuille : ${dejaLa} ordre(s) inscrit(s)${lim < 80 ? `, limite de la phase : ${lim}` : ', un par unité, sans plafond'}.\nPropositions encore en attente sur la carte : ${vivantes.length ? '\n- ' + vivantes.join('\n- ') : 'aucune'}\n`;
  { const dits = parolesRecentes(camp, tour);
    if (dits.length) suite += `\nPAROLES ÉCHANGÉES DE VIVE VOIX (ton chef et des personnages à portée de voix ; tu en es témoin, tiens-en compte) :\n${dits.map((m) => `- tour ${m.tour}, ${m.de === 'parole' ? m.nom : (partie.sieges[m.de]?.nom || m.de) + ' à ' + (m.vers?.nom || '?')} : ${m.texte}`).join('\n')}\n`; }
  suite += `
INITIATIVE DES CAPITAINES (livret, chapitre 4) : une troupe dont l'ordre est accompli ou qui n'en a pas agit d'elle-même — elle pousse quand l'obstacle ou l'ennemi d'en face cède, soutient l'ami qui se bat à 200 m, poursuit le fuyard dans son secteur, sinon se garde. Inutile donc d'écrire un ordre pour l'évident ; écris-en un pour ce qui s'en écarte, et « tenir » (ou une condition) pour une troupe qui ne doit pas bouger.
`;
  { const lts = Object.entries(contexte(ech).cfg.lieutenants || {}).filter(([, ch]) => ch === siege).map(([l]) => lirePartie().sieges[l]?.nom).filter(Boolean);
    if (lts.length) suite += '\nLIEUTENANT : ' + lts.join(', ') + " n'a plus de troupes à lui. Ton chef commande TOUTES les troupes du camp ; son lieutenant donne chaque tour des ordres aux troupes restées inactives, et un ordre de ton chef passe toujours avant celui du lieutenant. Les ordres du lieutenant sont dans ses feuilles (ordres/…-<son siège>.json) : tiens-en compte, et dis à ton chef quand l'un d'eux te paraît à corriger.\n"; }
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
Lis d'abord le compte rendu \`comptes-rendus/tour-${deux(tour - 1)}-${camp}.md\` et la vue à jour. Puis prends la parole DE TOI-MÊME devant ${partie.sieges[siege].nom} (siège « ${siege} »), sans attendre qu'on t'interroge, dans cet ordre :
1. en deux phrases, ce qui a changé pour nous depuis l'heure d'avant (ne répète pas le récit de l'arbitre : dis ce que ça change) ;
2. ce qui presse ce tour-ci, et ce qui peut attendre ;
3. tes propositions d'ordres pour ce tour, dans la limite de la phase, posées sur la carte avec leur prix. Ce sont des PROPOSITIONS à valider d'un clic : n'inscris rien dans la feuille tant que ton souverain n'a rien dit. En mode « veiller », pas de proposition : seulement ce qui manque ou menace.
Reste bref : c'est une ouverture, la discussion vient ensuite.
` + (() => { const a = c.cfg.phases?.assaut || {}, h = partie.echelles[ech].duree_tour_heures || (tour >= (a.duree_des_le_tour || 1) ? a.duree_tour_heures : 1);
      return partie.echelles[ech].phase === 'assaut' && h > 1 ? `CE TOUR DURE ${h} HEURES : l'arbitre résout ${h} passes d'une heure sans rendre la main entre elles. Dis-le en une phrase à ton souverain la première fois, et donne à chaque ordre proposé sa consigne pour la suite (« si c'est repoussé, … »). Le tour s'arrêtera après une heure si un assaut est repoussé avec des pertes sérieuses, si un passage tombe, ou si la reine ou un dragon est en péril.\n` : ''; })();
  else if (genre === 'plan') suite += `\nLE JOUEUR DEMANDE TON PLAN (${partie.sieges[siege].nom}, siège « ${siege} ») : construis le plan AVEC elle ou lui : pose la première question (l'effort principal), avec deux ou trois options et leur prix. N'inscris rien encore.\n`;
  else suite += `\nTON SOUVERAIN TE PARLE (${partie.sieges[siege].nom}, siège « ${siege} ») :\n${question}\n`
    + (c.cfg.conseiller?.reponse_breve ? `\nRÉPONSE BRÈVE DEMANDÉE. Si tu inscris ou retires des ordres : DEUX LIGNES au plus dans \`texte\`. La première dit ce qui est inscrit, en une phrase, sans redétailler chaque ordre (ils sont sur la carte, avec leurs gestes). La seconde dit le prix, ou ce qui reste aux mains d'un autre siège. Rien d'autre : ni rappel du plan, ni ce que tu guettes. S'il t'a posé une question, réponds-y normalement, court.\n` : '');
  const debut = Date.now();
  // la première fois, tout le prompt ; ensuite la session le connaît déjà : on ne renvoie que la suite
  const sortie = await lancer(lanceur.conseiller, (connue ? `Rappel : tu es le chef des armées des ${camp}, tu réponds par l'objet JSON (texte, gestes, surbrillance, carte) ; tout lieu, toute troupe, toute distance que tu cites a son geste.` : base) + suite, bac,
    { projet: PROJET, bac: bac.replaceAll('\\', '/'), session: session.id, reprise: connue ? '--resume' : '--session-id' });
  if (!connue) ecrireJson(relSession, session);
  // une réponse en retard sur le brouillon est abandonnée plutôt qu'affichée
  // fin de tour : si le compte rendu est déjà là ou si le tour a avancé, son commentaire tombe
  if (genre === 'fin') {
    const P2 = lirePartie().echelles[ech];
    if (P2.tour !== tour || existe(path.join('comptes-rendus', `tour-${deux(tour)}-${camp}.md`))) { console.log(`  chef des armées : commentaire de fin de tour abandonné (${siege}, la partie a avancé)`); return; }
    const repFin = lireReponseConseil(c, sortie, siege, ech);
    if (repFin.texte && !/^\s*ras\.?\s*$/i.test(repFin.texte)) ajouterLigne(relConseil(camp), { tour, de: 'conseiller', pour: siege, genre, mode, ...repFin, carte: { ajouter: [], retirer: [] }, duree_s: Math.round((Date.now() - debut) / 1000) });
    return;
  }
  if (genre === 'reaction' && JSON.stringify(resumeBrouillon(ech, tour, siege)) !== JSON.stringify(maintenant)) {
    console.log(`  conseiller : réponse abandonnée (le brouillon de ${siege} a encore changé)`);
    return;
  }
  dernierVu.set(siege, maintenant);
  const rep = lireReponseConseil(c, sortie, siege, ech);
  if (mode === 'veiller') rep.carte = { ajouter: [], retirer: rep.carte.retirer };
  if (genre === 'ouverture' && lirePartie().echelles[ech].tour !== tour) { console.log(`  chef des armées : ouverture abandonnée (${siege}, la partie a avancé)`); return; }
  if (genre === 'reaction' && (!rep.texte || /^\s*ras\.?\s*$/i.test(rep.texte))) return;      // rien à signaler : il se tait
  ajouterLigne(relConseil(camp), { tour, de: 'conseiller', pour: siege, genre, mode, ...rep, duree_s: Math.round((Date.now() - debut) / 1000) });
}

// Le brouillon a changé : après quelques secondes de calme, le conseiller prend la parole (une seule réaction en attente par siège).
const minuteries = new Map();
function annoncerChangement(siege, ech, fait = '') {
  const lanceur = lireOuNul('lanceur.json') || {};
  if (!lanceur.actif || !lanceur.conseiller) return;
  const partie = lirePartie(), cfg = contexte(ech).cfg;
  if (!estHumain(partie, siege) || modeDe(siege, cfg) === 'proposer') return;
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
  // les dépêches : pendant qu'il résout, l'arbitre écrit une dépêche par zone et par camp (comptes-rendus/en-cours/)
  const dossier = path.join('comptes-rendus', 'en-cours');
  if (existe(dossier)) for (const f of fs.readdirSync(abs(dossier)).sort()) {
    const m = f.match(/^tour-(\d+)-(\w+)-(\d+)\.json$/);
    if (!m || m[2] !== camp) continue;
    const st = fs.statSync(abs(dossier, f)), cle = 'depeche|' + f + '|' + st.mtimeMs;
    if (!presentations.has(cle)) {
      const d = lireOuNul(path.join(dossier, f));      // illisible : il est en train de l'écrire, on la lira au prochain passage
      if (!d || typeof d.texte !== 'string' || !d.texte.trim()) continue;
      const ech = lirePartie().echelle, c = contexte(ech), vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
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
  const etat = `Tour ${tour.tour ?? '?'}, étape « ${tour.etape ?? '?'} »${tour.en_cours ? ', en cours : ' + (tour.en_cours.quoi || JSON.stringify(tour.en_cours)) : ''}${(tour.attend || []).length ? ', on attend : ' + tour.attend.join(', ') : ''}.`;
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

const serveur = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const chemin = decodeURIComponent(url.pathname);
    const siege = (url.searchParams.get('joueur') || '').toLowerCase();
    const partie = lirePartie();
    let ech = (url.searchParams.get('echelle') || partie.echelle || 'ville').toLowerCase();
    if (!ECHELLES.includes(ech) || !existe('echelles', `${ech}.json`)) ech = 'ville';
    const corps = async () => { try { return await lireCorps(req); } catch { return null; } };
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
      ecrireJson('partie.json', partie);
      for (const e of ECHELLES) if (existe('echelles', `${e}.json`)) suivreLeTour(e);
      return repondre(res, 200, { ok: true, mode: partie.mode, sieges: partie.sieges, auto: autoActif(partie) ? partie.auto : null });
    }
    if (chemin === '/api/etat' && req.method === 'GET') {
      const etat = etatPour(siege, ech);
      return etat ? repondre(res, 200, etat) : repondre(res, 400, { erreur: `Siège inconnu. Sièges : ${Object.keys(partie.sieges).join(', ')}, ou arbitre.` });
    }
    // Le château en détail : le plan (donnees/donjon.json), ce que ce camp sait de l'état des lieux
    // (etat/chateau-<camp>.json, tenu par l'arbitre) et les postes de chaque troupe, lus dans la vue du camp.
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
        const vue = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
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
      const [code, rep] = enregistrerFeuille(siege, ech, c);
      if (code === 200) { fs.rmSync(abs(relBrouillon(ech, rep.feuille.tour, siege)), { force: true }); commenterFinDeTour(siege, ech, rep.feuille.tour); }
      return repondre(res, code, rep);
    }
    if (chemin === '/api/brouillon' && req.method === 'PUT') {
      // tout ce que le joueur fait sur la table est écrit sur disque, pas seulement dans la page
      const c = await corps();
      if (!c || !siegeValide()) return repondre(res, 400, { erreur: 'Brouillon refusé.' });
      const tour = partie.echelles[ech].tour;
      if (existe(relFeuille(ech, tour, siege))) return repondre(res, 409, { erreur: 'Feuille déjà rendue.' });
      const ancien = JSON.stringify((lireOuNul(relBrouillon(ech, tour, siege)) || {}).ordres || []);
      const change = JSON.stringify(Array.isArray(c.ordres) ? c.ordres.slice(0, 80) : []) !== ancien;
      ecrireJson(relBrouillon(ech, tour, siege), { siege, echelle: ech, tour, ecrit_le: new Date().toISOString(), ordres: Array.isArray(c.ordres) ? c.ordres.slice(0, 80) : [], cours: c.cours || null, signaux: Array.isArray(c.signaux) ? c.signaux.slice(0, 12) : [] });
      // seulement si la feuille change, pas à chaque frappe ; et pas quand c'est le chef des armées qui vient d'y inscrire ses ordres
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
    if (chemin === '/api/chat' && req.method === 'GET') {
      // la tribune (page de l'arbitre) : le fil du commentateur, qui voit tout. Aucun siège ne le reçoit.
      if (siege === 'arbitre') return repondre(res, 200, { camp: 'tribune', tribune: true, conseiller: false, sorts: {}, mj_occupe: !!enCours, occupe_a: enCours?.quoi || null,
        lanceur_actif: !!(lireOuNul('lanceur.json') || {}).actif, messages: lireLignes(relCommentaire).map((m) => ({ ...m, fil: 'commentaire' })) });
      if (!siegeValide()) return repondre(res, 400, { erreur: 'Siège inconnu.' });
      const camp = partie.sieges[siege].camp;
      const messages = [...lireFil(camp).map((m) => ({ ...m, fil: 'mj' })),
        ...lireLignes(relConseil(camp)).filter((m) => m.de === 'table' || !m.pour || m.pour === siege || m.de === siege).map((m) => ({ ...m, fil: 'conseiller' }))]
        .sort((a, b) => a.quand.localeCompare(b.quand));
      const cfgC = contexte(ech).cfg.conseiller || {};
      const voix = voixDe(siege, ech);
      return repondre(res, 200, { camp, messages, parole: { portee_m: voix.portee_m, empeche: voix.empeche, interlocuteurs: voix.liste.map((p) => ({ id: p.id, nom: p.nom, camp: p.camp, distance_m: p.distance_m })) }, conseiller: true, mode: modeDe(siege, contexte(ech).cfg), modes: cfgC.modes || {}, sorts: lireOuNul(relSorts(siege)) || {}, mj_occupe: !!enCours, occupe_a: enCours?.quoi || null, en_file: file.length, lanceur_actif: !!(lireOuNul('lanceur.json') || {}).actif });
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
    if (chemin === '/api/chat' && req.method === 'POST') {
      const c = await corps();
      const question = texte(c?.texte, 2000);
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
        const ctx = contexte(ech), vueCamp = lireOuNul(relVue(ech, camp)) || { forces: [], observations: [] };
        const montre = (Array.isArray(c.montre) ? c.montre.slice(0, 12) : []).map((r) => resoudreRef(ctx, vueCamp, r)).filter(Boolean);
        ajouterLigne(relConseil(camp), { tour, de: siege, texte: question, ...(montre.length ? { surbrillance: montre.map((m) => ({ ...m, ton: 'info' })) } : {}) });
        const repA = texte(c.reponse_a, 300);
        const suffixe = (repA ? `\n\nIl ou elle répond, SUR LA CARTE, à ce passage précis de ton dernier message : « ${repA} »` : '') + (!montre.length ? '' : `\n\nEn parlant, il ou elle MONTRE SUR LA CARTE, dans cet ordre : ${montre.map((m, i) => `${i + 1}. ${m.genre} « ${m.nom} » (id : ${m.id})`).join(' ; ')}.` );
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

    if (chemin === '/' || chemin === '/index.html') return servirFichier(req, res, abs('page', 'index.html'));
    // Seuls page/, donnees/ et pions/ sont servis tels quels. L'état, les ordres, le fil et la mise en place
    // ne sortent que par /api, filtrés selon le siège.
    for (const prefixe of ['/page/', '/donnees/', '/pions/']) {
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
  for (const [s, info] of Object.entries(partie.sieges)) console.log(`  ${info.nom.padEnd(20)} http://localhost:${PORT}/?joueur=${s}`);
  console.log(`  ${"L'arbitre".padEnd(20)} http://localhost:${PORT}/?joueur=arbitre`);
  for (const liste of Object.values(os.networkInterfaces()))
    for (const i of liste || []) if (i.family === 'IPv4' && !i.internal) console.log(`  (réseau local : http://${i.address}:${PORT}/ )`);
  const actif = (lireOuNul('lanceur.json') || {}).actif;
  console.log(`\n  Lanceur de l'IA et du MJ : ${actif ? 'ACTIF' : 'inactif (lanceur.json → "actif": true pour que « Fin du tour » les déclenche)'}`);
  console.log('  Ctrl+C pour arrêter.\n');
  const veiller = () => { for (const e of ECHELLES) if (existe('echelles', `${e}.json`)) { try { suivreLeTour(e); } catch (err) { console.error(err.message); } } };
  veiller();
  try { reprendreLaFile(); } catch (err) { console.error(err.message); }
  // le tour peut aussi être avancé à la main dans partie.json : on regarde de temps en temps
  setInterval(() => { if (!enCours) veiller(); }, 20000);
});
