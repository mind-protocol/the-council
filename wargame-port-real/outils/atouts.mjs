// Les atouts de la seconde partie : valider les achats des deux camps, appliquer leurs effets de départ,
// tirer en secret ce qui doit l'être, et écrire le registre des atouts actifs (etat/atouts.json, arbitre seul).
//
//   node outils/atouts.mjs catalogue [attaquant|defenseur]     la liste des atouts, avec prix et choix à désigner
//   node outils/atouts.mjs valider   --achats <fichier>        dit ce qui ne va pas, n'écrit rien
//   node outils/atouts.mjs appliquer --achats <fichier>        valide, applique, écrit l'état et le registre
//   node outils/atouts.mjs servir  <id> [--cible <id>]         un usage de moins ; à zéro l'atout est « servi »
//   node outils/atouts.mjs eteindre <id>                       l'atout ne joue plus (durée passée, condition perdue)
//   node outils/atouts.mjs reveler <id> [--cible <id>]         l'adversaire l'apprend : il entre dans sa vue
//   node outils/atouts.mjs registre <noirs|verts|arbitre>      ce que ce camp voit du registre
//
//   --racine <dossier>   travailler sur une autre copie du projet (ou la variable WARGAME_RACINE)
//   --essai              tout calculer, ne rien écrire
//   --tolerant           (appliquer) un achat refusé est écarté et dit, les autres sont posés (ses points restent dépensés)
//   --detail             (appliquer) afficher aussi les cibles et les tirages : POUR L'ARBITRE SEUL
//
// Le fichier d'achats :
//   { "roles": { "attaquant": "noirs", "defenseur": "verts" }, "budget": { "noirs": 160, "verts": 150 },
//     "achats": { "noirs": [ { "atout": "porte-felee", "choix": { "porte": "La porte du Roi" } },
//                            { "atout": "or-des-banquiers", "quantite": 2 } ],
//                 "verts": [ { "atout": "caches-de-feu-gregeois", "choix": { "lieux": ["culpucier", "rue-acier"] } } ] } }
//
// Il se lance UNE fois, après outils/installer-partie.mjs (et ses tirages), avant le premier tour. Il refuse de
// toucher à une partie commencée. Les défenses s'appliquent avant les intelligences : une porte murée puis fêlée
// vaut 11 points (la fêlure ne touche que le bois : 5 + 6 de mur). Sans --detail il n'affiche aucun secret : on peut le lancer devant les joueurs.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REGISTRE = 'etat/atouts.json';
const autreCamp = (c) => (c === 'noirs' ? 'verts' : 'noirs');
const norme = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(le |la |les |l')/, '').trim();
const de = (n = 1, faces = 6) => Array.from({ length: n }, () => crypto.randomInt(1, faces + 1));
const auHasard = (liste) => liste[crypto.randomInt(0, liste.length)];
function battre(t) { const r = [...t]; for (let i = r.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }

// ------------------------------------------------------------------ le catalogue
export function lireCatalogue(racine = ICI) {
  const cat = JSON.parse(fs.readFileSync(path.join(racine, 'donnees', 'atouts.json'), 'utf8'));
  cat.parId = new Map(cat.atouts.map((a) => [a.id, a]));
  return cat;
}
/** Vérifie la forme du catalogue lui-même. Rend la liste des défauts (vide = bon). */
export function verifierCatalogue(cat) {
  const d = [], vus = new Set(), GENRES = ['porte', 'secteur', 'rue', 'personne-adverse', 'personne-amie', 'troupe-amie', 'troupe-adverse', 'dragon-adverse', 'passage-chateau', 'leurre'];
  const OPS = ['detenir', 'abriter', 'absenter', 'pion', 'pions', 'pion-delta', 'porte', 'feu', 'colere', 'colere-epargnee', 'tirer-pions', 'tirer-de', 'tirages', 'retouche', 'marquer-secret', 'chateau-connu', 'leurres', 'graine', 'dejouer'];
  for (const a of cat.atouts) {
    const ou = `« ${a.id} »`;
    if (vus.has(a.id)) d.push(`${ou} : identifiant en double`); vus.add(a.id);
    for (const k of ['id', 'nom', 'famille', 'camps', 'prix', 'max', 'resume', 'choix', 'depart', 'regle', 'duree', 'connu', 'marque']) if (a[k] === undefined) d.push(`${ou} : champ « ${k} » manquant`);
    if (!cat.familles[a.famille]) d.push(`${ou} : famille inconnue`);
    if (!(a.camps || []).length || (a.camps || []).some((c) => !['attaquant', 'defenseur'].includes(c))) d.push(`${ou} : camps doit citer attaquant et/ou defenseur`);
    if ((a.prix < 0) !== (a.famille === 'handicaps')) d.push(`${ou} : seul un handicap a un prix négatif`);
    for (const c of a.choix || []) if (!GENRES.includes(c.genre) || !c.cle) d.push(`${ou} : choix mal formé (${c.cle} / ${c.genre})`);
    for (const o of a.depart || []) if (!OPS.includes(o.op)) d.push(`${ou} : opération de départ inconnue « ${o.op} »`);
    if (!['depart', 'jeu', 'jamais'].includes(a.connu)) d.push(`${ou} : connu doit valoir depart, jeu ou jamais`);
    const m = a.marque || {};
    if (!['pion', 'porte', 'lieu', 'rue', 'camp'].includes(m.cible)) d.push(`${ou} : marque.cible inconnue`);
    if (m.cible !== 'camp' && !m.de) d.push(`${ou} : marque.de manque (quelle clé donne la cible ?)`);
    if (!m.icone) d.push(`${ou} : marque.icone manque`);
  }
  return d;
}

// ------------------------------------------------------------------ le contexte : ce que le script lit de la partie
export function lireContexte(racine) {
  const lire = (rel) => JSON.parse(fs.readFileSync(path.join(racine, rel), 'utf8'));
  const lireOuNul = (rel) => { try { return lire(rel); } catch { return null; } };
  const partie = lire('partie.json'), verite = lire('etat/verite.json'), types = lire('donnees/types-pions.json'), carte = lire('donnees/secteurs.json');
  const cfg = lireOuNul('echelles/ville.json') || {};
  const relPlan = cfg.fichiers?.chateau || 'donnees/donjon.json';
  const familleDe = {};
  for (const [f, liste] of Object.entries(types)) if (!f.startsWith('_')) for (const id of Object.keys(liste)) if (id !== '_') familleDe[id] = f;
  const ctx = { racine, partie, verite, types, carte, cfg, relPlan, plan: lireOuNul(relPlan), vision: lireOuNul('etat/vision.json'), familleDe, lireOuNul };
  assurer(ctx);
  return ctx;
}
// Ce que la vérité doit porter (même règle que outils/moteur.mjs, `assurer`) : secteurs et portes, créés s'ils manquent.
function assurer({ verite: v, carte }) {
  if (!v.secteurs) { v.secteurs = {}; for (const s of carte.secteurs) v.secteurs[s.id] = { feu: 0, colere: 0, contre: null, tenu_par: null, ...(s.etat || {}) }; }
  if (!v.portes) { v.portes = {}; for (const p of carte.portes) v.portes[p.nom] = { dedans: p.dedans, dehors: p.dehors, points: p.points ?? 10, etat: p.etat || 'fermee' }; }
}
const fam = (ctx, p) => ctx.familleDe[p.type];
const enJeu = (p) => p.x != null && p.y != null && !/absent|détruit|mort|hors jeu/.test(`${p.posture || ''} ${p.etat || ''}`);
function siegesDu(ctx, camp) { return Object.entries(ctx.partie.sieges || {}).filter(([, s]) => s.camp === camp).map(([id]) => id); }
function estChefDeSiege(ctx, p) { return siegesDu(ctx, p.camp).some((s) => new RegExp(`\\b${s}\\b`, 'i').test(`${p.nom || ''} ${p.id}`)); }
function pionDuChef(ctx, siege) {
  const s = ctx.partie.sieges[siege], nom = new RegExp(`\\b${siege}\\b`, 'i');
  return ctx.verite.pions.find((p) => p.id === s?.chef?.pion) || ctx.verite.pions.find((p) => nom.test(p.cavalier || '')) || ctx.verite.pions.find((p) => nom.test(p.nom || '') && p.type === 'personne') || null;
}
function pointLieuChateau(plan, l) {
  if (Array.isArray(l.monde)) return l.monde;
  if (l.ailleurs || !plan.monde) return null;
  const f = l.forme || {}, moy = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
  const q = l.au_point || (f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? [f.cercle[0], f.cercle[1]] : f.poly ? moy(f.poly) : f.ligne ? moy(f.ligne) : null);
  return q ? [Math.round(plan.monde.origine[0] + plan.monde.echelle * q[0]), Math.round(plan.monde.origine[1] - plan.monde.echelle * q[1])] : null;
}
const passagesDuChateau = (plan) => (plan?.lieux || []).filter((l) => l.genre === 'passage' || l.secret || /poterne/i.test(`${l.id} ${l.nom}`));
const ruesDeLaCarte = (carte) => carte.liens.filter((l) => ['rue', 'artere', 'ruelle'].includes(l.par));
const idRue = (l) => `${l.de}>${l.vers}`;

// ------------------------------------------------------------------ désigner : un choix de l'acheteur → une cible
// Rend { valeur, cible } ou lève une erreur en clair. `valeur` va dans le registre ; `cible` sert à la marque.
function designer(ctx, camp, spec, voulu) {
  const adv = autreCamp(camp), { verite, carte } = ctx;
  const pionCible = (p) => ({ genre: 'pion', id: p.id, nom: p.nom });
  switch (spec.genre) {
    case 'porte': {
      const p = carte.portes.find((x) => x.nom === voulu || norme(x.nom) === norme(voulu) || x.dedans === voulu);
      if (!p) throw new Error(`porte inconnue « ${voulu} ». Portes : ${carte.portes.map((x) => x.nom).join(', ')}`);
      return { valeur: p.nom, cible: { genre: 'porte', id: p.nom, nom: p.nom, x: p.x, y: p.y } };
    }
    case 'secteur': {
      const s = carte.secteurs.find((x) => x.id === voulu || norme(x.nom) === norme(voulu));
      if (!s) throw new Error(`secteur inconnu « ${voulu} »`);
      if (spec.filtre === 'dedans' && !s.dedans) throw new Error(`${s.nom} est hors les murs : il faut un secteur dans la ville`);
      return { valeur: s.id, cible: { genre: 'lieu', sorte: 'secteur', id: s.id, nom: s.nom, x: s.centre[0], y: s.centre[1] } };
    }
    case 'rue': {
      const [a, b] = typeof voulu === 'string' ? voulu.split('>') : [voulu?.de, voulu?.vers];
      const l = ruesDeLaCarte(carte).find((x) => (x.de === a && x.vers === b) || (x.de === b && x.vers === a));
      if (!l) throw new Error(`« ${typeof voulu === 'string' ? voulu : JSON.stringify(voulu)} » n'est pas un passage par rue, artère ou ruelle entre deux secteurs voisins (forme : "secteur>secteur")`);
      const sa = carte.secteurs.find((s) => s.id === l.de), sb = carte.secteurs.find((s) => s.id === l.vers);
      return { valeur: idRue(l), cible: { genre: 'rue', id: idRue(l), nom: `${l.axes?.[0] || 'La ' + l.par}, de ${sa.nom} à ${sb.nom}`, de: l.de, vers: l.vers, x1: sa.centre[0], y1: sa.centre[1], x2: sb.centre[0], y2: sb.centre[1] } };
    }
    case 'personne-adverse': case 'personne-amie': {
      const duCamp = spec.genre === 'personne-amie' ? camp : adv;
      const candidats = verite.pions.filter((p) => p.camp === duCamp && p.type === 'personne' && (!spec.sauf_chef_de_siege || !estChefDeSiege(ctx, p)) && (spec.valeur_min == null || (p.valeur || 0) >= spec.valeur_min) && !p.detenu_par);
      const p = candidats.find((x) => x.id === voulu || norme(x.nom) === norme(voulu));
      if (!p) throw new Error(`« ${voulu} » n'est pas une personne qu'on peut désigner ici${spec.valeur_min ? ` (il faut une valeur de ${spec.valeur_min} ou plus, et pas le chef d'un siège)` : ''}. Possibles : ${candidats.map((x) => x.nom).join(', ') || 'aucune'}`);
      return { valeur: p.id, cible: pionCible(p) };
    }
    case 'troupe-amie': {
      const p = verite.pions.find((x) => x.camp === camp && fam(ctx, x) === 'troupes' && (x.id === voulu || norme(x.nom) === norme(voulu)));
      if (!p) throw new Error(`« ${voulu} » n'est pas une de vos troupes`);
      return { valeur: p.id, cible: pionCible(p) };
    }
    case 'troupe-adverse': {
      const p = verite.pions.find((x) => x.camp === adv && fam(ctx, x) === 'troupes' && (!spec.types || spec.types.includes(x.type)) && (x.id === voulu || norme(x.nom) === norme(voulu)));
      if (!p) throw new Error(`« ${voulu} » n'est pas une troupe adverse qu'on peut désigner ici`);
      return { valeur: p.id, cible: pionCible(p) };
    }
    case 'dragon-adverse': {
      const p = verite.pions.find((x) => x.camp === adv && x.type === 'dragon' && enJeu(x) && (x.id === voulu || norme(x.nom) === norme(voulu)));
      if (!p) throw new Error(`« ${voulu} » n'est pas un dragon monté de l'adversaire présent au départ`);
      return { valeur: p.id, cible: pionCible(p) };
    }
    case 'passage-chateau': {
      const l = passagesDuChateau(ctx.plan).find((x) => x.id === voulu || norme(x.nom) === norme(voulu));
      if (!l) throw new Error(`« ${voulu} » n'est pas un passage du château`);
      const pt = pointLieuChateau(ctx.plan, l);
      return { valeur: l.id, cible: { genre: 'lieu', sorte: 'chateau', id: l.id, nom: l.nom, x: pt?.[0] ?? null, y: pt?.[1] ?? null } };
    }
    case 'leurre': {
      const t = ctx.types.troupes?.[voulu?.type], s = carte.secteurs.find((x) => x.id === voulu?.secteur);
      if (!t) throw new Error(`leurre : type de troupe inconnu « ${voulu?.type} »`);
      if (!s) throw new Error(`leurre : secteur inconnu « ${voulu?.secteur} »`);
      const h = crypto.createHash('md5').update(`${camp}${voulu.type}${s.id}`).digest(), r = s.contour ? 70 : Math.min(250, (s.rayon_m || 300) * 0.4);
      const x = Math.round(s.centre[0] + ((h[0] / 255) * 2 - 1) * r), y = Math.round(s.centre[1] + ((h[1] / 255) * 2 - 1) * r);
      const effectif = Number(voulu.effectif) || (voulu.type === 'chevaliers' ? 200 : voulu.type === 'archers' ? 300 : 400);
      return { valeur: { type: voulu.type, secteur: s.id, effectif, x, y }, cible: { genre: 'lieu', sorte: 'leurre', id: `${voulu.type}@${s.id}`, nom: `Leurre : ${t.nom}, ${s.nom}`, x, y } };
    }
    default: throw new Error(`genre de choix inconnu : ${spec.genre}`);
  }
}
// Sans désignation, pour un choix facultatif : le sort. Rend l'identifiant à désigner, ou null s'il n'y a personne.
function tirerLeChoix(ctx, camp, spec) {
  const adv = autreCamp(camp), v = ctx.verite;
  const liste = spec.genre === 'troupe-adverse' ? v.pions.filter((p) => p.camp === adv && fam(ctx, p) === 'troupes' && (!spec.types || spec.types.includes(p.type)) && enJeu(p))
    : spec.genre === 'dragon-adverse' ? v.pions.filter((p) => p.camp === adv && p.type === 'dragon' && enJeu(p))
    : spec.genre === 'passage-chateau' ? passagesDuChateau(ctx.plan) : [];
  return liste.length ? auHasard(liste).id : null;
}

// Ce qu'un camp peut désigner à l'achat, pour l'onglet d'achat (page/selection-atouts.js, option `cibles`).
// Rien de secret : les portes, les secteurs et les rues sont sur la carte ; les personnes et les dragons adverses sont
// connus de nom ; les troupes adverses ne le sont pas (liste vide : l'atout tire au sort).
export function ciblesPour(ctx, camp) {
  const adv = autreCamp(camp), v = ctx.verite.pions, nomme = (p) => ({ id: p.id, nom: p.nom });
  const nomSecteur = (id) => ctx.carte.secteurs.find((s) => s.id === id)?.nom || id;
  return {
    portes: ctx.carte.portes.map((p) => p.nom),
    secteurs: ctx.carte.secteurs.map((s) => ({ id: s.id, nom: s.nom, dedans: !!s.dedans })),
    rues: ruesDeLaCarte(ctx.carte).map((l) => ({ id: idRue(l), nom: `${nomSecteur(l.de)} — ${nomSecteur(l.vers)}${l.axes?.[0] ? ` (${l.axes[0]})` : ''}` })),
    personnes_adverses: v.filter((p) => p.camp === adv && p.type === 'personne' && !estChefDeSiege(ctx, p)).map(nomme),
    personnes_amies: v.filter((p) => p.camp === camp && p.type === 'personne' && !estChefDeSiege(ctx, p)).map(nomme),
    troupes_amies: v.filter((p) => p.camp === camp && fam(ctx, p) === 'troupes').map(nomme),
    troupes_adverses: [],
    dragons_adverses: v.filter((p) => p.camp === adv && p.type === 'dragon').map(nomme),
    types_de_troupe: Object.entries(ctx.types.troupes).map(([id, t]) => ({ id, nom: t.nom })),
  };
}

// ------------------------------------------------------------------ valider et résoudre (aucune écriture)
/** Rend { erreurs: {noirs: [], verts: []}, comptes, entrees } ; `entrees` = le registre à venir, avec ses tirages. */
export function resoudre(cat, achats, ctx) {
  const erreurs = { noirs: [], verts: [] }, comptes = {}, entrees = [];
  const roles = achats.roles || {}, RC = cat.regles_communes;
  const roleDe = (camp) => (roles.attaquant === camp ? 'attaquant' : roles.defenseur === camp ? 'defenseur' : null);
  for (const camp of ['noirs', 'verts']) if (!roleDe(camp)) erreurs[camp].push(`le fichier d'achats ne dit pas si les ${camp} attaquent ou défendent (roles)`);
  // 1. les comptes : prix, exemplaires, plafond, handicaps
  for (const camp of ['noirs', 'verts']) {
    const liste = achats.achats?.[camp] || [], E = erreurs[camp], role = roleDe(camp), budget = Number(achats.budget?.[camp]);
    const choixArriveeOst = liste.filter((a) => ['avant-garde-en-avance', 'avant-garde-en-retard'].includes(a.atout));
    if (choixArriveeOst.length > 1) E.push("avant-garde royale : choisir soit l'arrivée avancée, soit le retard, jamais les deux");
    if (!Number.isFinite(budget) || budget <= 0) E.push('budget du camp manquant dans le fichier d\'achats');
    const nb = {}; let depense = 0, rendus = 0, handicaps = 0;
    for (const a of liste) {
      const f = cat.parId.get(a.atout), q = a.quantite == null ? 1 : Number(a.quantite);
      if (!f) { E.push(`atout inconnu : « ${a.atout} »`); continue; }
      if (!Number.isInteger(q) || q < 1) { E.push(`${f.nom} : quantité invalide`); continue; }
      if (role && !f.camps.includes(role)) E.push(`${f.nom} : réservé ${f.camps.includes('attaquant') ? "à l'attaquant" : 'au défenseur'}`);
      nb[f.id] = (nb[f.id] || 0) + q;
      if (f.prix < 0) { rendus += -f.prix * q; handicaps += q; } else depense += f.prix * q;
    }
    for (const [id, n] of Object.entries(nb)) { const f = cat.parId.get(id); if (n > (f.max ?? RC.exemplaires_par_defaut)) E.push(`${f.nom} : ${n} exemplaires, ${f.max} au plus`); }
    const plafond = RC.plafond_points ?? 30;
    if (depense > plafond) E.push(`atouts : ${depense} points, le plafond est de ${plafond} points par camp`);
    if (handicaps > RC.handicaps_max) E.push(`${handicaps} handicaps, ${RC.handicaps_max} au plus`);
    comptes[camp] = { role, budget, plafond, atouts: depense, handicaps: handicaps, points_rendus: rendus, reste_pour_l_armee: (budget || 0) - depense + rendus };
  }
  // 2. les choix, les préalables et les tirages. Le défenseur d'abord : ses préparatifs précèdent les intelligences.
  const ordreCamps = [roles.defenseur, roles.attaquant].filter(Boolean);
  for (const camp of ordreCamps) {
    const E = erreurs[camp], adv = autreCamp(camp), fusion = new Map();
    for (const a of achats.achats?.[camp] || []) {          // plusieurs lignes du même atout = une entrée, quantités ajoutées
      if (!cat.parId.has(a.atout)) continue;
      const e = fusion.get(a.atout) || { ...a, quantite: 0 };
      e.quantite += a.quantite == null ? 1 : Number(a.quantite) || 0; e.choix = { ...(e.choix || {}), ...(a.choix || {}) };
      fusion.set(a.atout, e);
    }
    for (const f of cat.atouts) {
      const a = fusion.get(f.id);
      if (!a) continue;
      const valeurs = {}, cibles = {}, secret = {};
      let bon = true;
      const refuser = (m) => { E.push(`${f.nom} : ${m}`); bon = false; };
      for (const spec of f.choix) {
        const n = spec.nombre || 1;
        let voulu = a.choix?.[spec.cle];
        if (voulu == null || (Array.isArray(voulu) && !voulu.length)) {
          if (!spec.facultatif) { refuser(`il faut désigner : ${spec.libelle}`); continue; }
          if (spec.genre === 'porte') continue;                  // désignation d'appoint (« près de telle porte ») : on s'en passe
          voulu = tirerLeChoix(ctx, camp, spec);
          if (voulu == null) { refuser('rien à désigner dans cette partie : l\'atout ne peut pas jouer'); continue; }
          secret.tire_au_sort = [...(secret.tire_au_sort || []), spec.cle];
        }
        const liste = n > 1 ? [].concat(voulu) : [voulu];
        if (liste.length !== n) { refuser(`${spec.libelle} : il en faut ${n}, ${liste.length} donné(s)`); continue; }
        try {
          const res = liste.map((v) => designer(ctx, camp, spec, v));
          if (new Set(res.map((r) => JSON.stringify(r.cible.id))).size !== res.length) { refuser(`${spec.libelle} : deux fois la même cible`); continue; }
          valeurs[spec.cle] = n > 1 ? res.map((r) => r.valeur) : res[0].valeur;
          cibles[spec.cle] = res.map((r) => r.cible);
        } catch (err) { refuser(err.message); }
      }
      // les tirages et les préalables des opérations de départ
      const ops = [];
      for (const o of f.depart) {
        if (!bon) break;
        if (o.op === 'tirer-pions') {
          const p = o.parmi, campVise = p.camp === '$adversaire' ? adv : camp;
          let liste = ctx.verite.pions.filter((x) => x.camp === campVise && (!p.familles || p.familles.includes(fam(ctx, x))) && (!p.types || p.types.includes(x.type)) && (enJeu(x) || fam(ctx, x) === 'reseaux'));
          if (liste.length < (o.peut_manquer ? 0 : 1)) { refuser('rien de tel chez l\'adversaire : l\'atout ne peut pas jouer'); break; }
          const porte = o.pres_de && valeurs[o.pres_de.slice(1)] ? ctx.carte.portes.find((x) => x.nom === valeurs[o.pres_de.slice(1)]) : null;
          liste = porte ? [...liste].sort((u, w) => Math.hypot(u.x - porte.x, u.y - porte.y) - Math.hypot(w.x - porte.x, w.y - porte.y)) : battre(liste);
          const pris = liste.slice(0, o.nombre || 1);
          valeurs[o.cle] = pris.map((x) => x.id); cibles[o.cle] = pris.map((x) => ({ genre: 'pion', id: x.id, nom: x.nom }));
        } else if (o.op === 'tirer-de') {
          const m = /^(\d+)d(\d+)$/.exec(o.formule), des = de(Number(m[1]), Number(m[2])), total = des.reduce((s, x) => s + x, 0) + (o.plus || 0);
          (o.arbitre_seul ? secret : valeurs)[o.cle] = total; secret.des = { ...(secret.des || {}), [o.cle]: { formule: o.formule, des, plus: o.plus || 0, total } };
        } else if (o.op === 'graine') secret.graine = crypto.randomBytes(8).toString('hex');
        else if (o.op === 'absenter') {
          const qui = pionsAAbsenter(ctx, camp, o.qui);
          if (!qui.length) { refuser(o.qui === 'second-chef' ? "ce camp n'a qu'un chef : pas de second chef à retenir" : "ce camp n'a pas de nef : rien à retarder"); break; }
          valeurs._absents = qui.map((x) => x.id);
        } else if (o.op === 'pions') {
          const p = o.parmi, campVise = p.camp === '$adversaire' ? adv : camp;
          if (!ctx.verite.pions.some((x) => x.camp === campVise && p.familles.includes(fam(ctx, x)))) { refuser('ce camp n\'a rien de tel : le handicap ne coûterait rien'); break; }
        } else if (o.op === 'tirages' && !ctx.verite.tirages) { refuser('les tirages secrets ne sont pas faits : lancer d\'abord node outils/tirages.mjs'); break; }
        else if (o.op === 'chateau-connu' && !ctx.plan) { refuser('pas de plan du château'); break; }
        ops.push(o);
      }
      if (!bon) continue;
      const m = f.marque, listeCibles = m.cible === 'camp' ? [] : (cibles[m.de] || []).map((c) => ({ ...c, servi: false, revele: false }));
      const u = f.duree || {};
      entrees.push({
        id: `${camp}-${f.id}`, atout: f.id, nom: f.nom, famille: f.famille, camp, role: roleDe(camp), prix: f.prix, quantite: a.quantite,
        etat: 'actif', usages_restants: u.usages ?? (u.usages_par_part ? a.quantite : null), duree: u,
        choix: Object.fromEntries(Object.entries(valeurs).filter(([k]) => !k.startsWith('_'))), cibles: listeCibles,
        connu: f.connu, revele: f.connu === 'depart', revele_au_tour: f.connu === 'depart' ? 0 : null,
        regle: f.regle, marque: { icone: m.icone, cible: m.cible, vue_par: m.vue_par },
        secret, _ops: ops, _valeurs: valeurs,
      });
    }
  }
  // 3. le contre-espionnage : un jet secret, et peut-être une intelligence adverse déjouée
  for (const e of entrees) for (const o of e._ops.filter((x) => x.op === 'dejouer')) {
    const jet = de(1, Number(/d(\d+)/.exec(o.de)[1]))[0], visees = entrees.filter((x) => x.camp !== e.camp && x.famille === o.famille);
    e.secret.des = { ...(e.secret.des || {}), dejouer: { formule: o.de, des: [jet], total: jet } };
    if (o.echec_sur.includes(jet) && visees.length) { const v = auHasard(visees); v.secret.dejoue = true; v.secret.dejoue_par = e.id; e.secret.a_dejoue = v.id; }
  }
  return { erreurs, comptes, entrees };
}
function pionsAAbsenter(ctx, camp, qui) {
  if (qui === 'navires') { const nefs = ctx.verite.pions.filter((p) => p.camp === camp && fam(ctx, p) === 'navires'), ids = new Set(nefs.map((p) => p.id)); return [...nefs, ...ctx.verite.pions.filter((p) => ids.has(p.a_bord_de))]; }
  if (qui === 'second-chef') {
    const lts = ctx.cfg.lieutenants || {}, second = siegesDu(ctx, camp).find((s) => lts[s]) || siegesDu(ctx, camp)[1];
    const p = second && pionDuChef(ctx, second);
    return p ? [p] : [];
  }
  return [];
}

// ------------------------------------------------------------------ appliquer (modifie le contexte en mémoire)
/** Applique les effets de départ. Rend la liste, en clair, de ce qui a changé (pour l'arbitre). */
export function appliquer(entrees, ctx) {
  const v = ctx.verite, journal = [], dire = (e, t) => journal.push(`${e.camp} · ${e.nom} : ${t}`);
  const pion = (id) => v.pions.find((p) => p.id === id);
  for (const e of entrees) {
    const adv = autreCamp(e.camp), V = e._valeurs;
    const val = (x) => (typeof x === 'string' && x.startsWith('@') ? V[x.slice(1)] : x === '$acheteur' ? e.camp : x === '$adversaire' ? adv : x);
    const champs = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, val(x)]));
    if (e.secret.dejoue) { dire(e, 'DÉJOUÉ par le contre-espionnage : effets de départ non appliqués (son camp l\'ignore)'); continue; }
    for (const o of e._ops) {
      switch (o.op) {
        case 'porte': {
          const p = v.portes[val(o.porte)], avant = p.points;
          // une porte MURÉE garde en « bois » ce que valait le vantail avant le mur : un sabotage (facteur) n'entame que ce bois,
          // pas la maçonnerie posée derrière. Murée (16) puis fêlée : 5 de bois + 6 de mur = 11.
          if (o.points != null) { if (champs(o.champs).muree && o.points > avant) p.bois = avant; p.points = o.points; }
          if (o.facteur != null) {
            if (p.muree && p.bois > 0 && p.points > p.bois) { const bois = Math.ceil(p.bois * o.facteur); p.points = bois + (p.points - p.bois); p.bois = bois; }
            else p.points = Math.ceil(p.points * o.facteur);
          }
          Object.assign(p, champs(o.champs));
          dire(e, `${val(o.porte)} : ${avant} → ${p.points} points${p.muree ? ', murée' : ''}`); break;
        }
        case 'feu': { const s = v.secteurs[val(o.secteur)]; s.feu = Math.max(s.feu || 0, o.niveau); dire(e, `secteur ${val(o.secteur)} : feu niveau ${s.feu}`); break; }
        case 'colere': {
          let n = 0;
          for (const sc of ctx.carte.secteurs) if (o.ou !== 'dedans' || sc.dedans) { const s = v.secteurs[sc.id]; s.colere = Math.max(0, Math.min(6, (s.colere || 0) + o.delta)); if (o.delta > 0) s.contre = val(o.contre); n++; }
          dire(e, `colère ${o.delta > 0 ? '+' : ''}${o.delta} dans ${n} secteurs, contre les ${val(o.contre)}`); break;
        }
        case 'colere-epargnee': {
          let n = 0;
          for (const sc of ctx.carte.secteurs) if (o.ou !== 'dedans' || sc.dedans) { const s = v.secteurs[sc.id]; s.colere_epargnee = { ...(s.colere_epargnee || {}), [val(o.camp)]: o.points }; n++; }
          dire(e, `${o.points} points de colère épargnés aux ${val(o.camp)} dans ${n} secteurs`); break;
        }
        case 'pion': { const p = pion(val(o.pion)); Object.assign(p, champs(o.champs)); dire(e, `${p.nom} : ${Object.keys(o.champs).join(', ')}`); break; }
        case 'pions': {
          const campVise = o.parmi.camp === '$adversaire' ? adv : e.camp, liste = v.pions.filter((p) => p.camp === campVise && o.parmi.familles.includes(fam(ctx, p)));
          for (const p of liste) Object.assign(p, champs(o.champs));
          dire(e, `${liste.length} pions : ${Object.entries(o.champs).map(([k, x]) => `${k} = ${x}`).join(', ')}`); break;
        }
        case 'pion-delta': { const p = pion(val(o.pion)), avant = p[o.champ]; p[o.champ] = Math.max(o.plancher ?? 0, (p[o.champ] || 0) + o.delta); dire(e, `${p.nom} : ${o.champ} ${avant} → ${p[o.champ]}`); break; }
        case 'detenir': {
          const p = pion(val(o.pion));
          p.avant_otage = { x: p.x, y: p.y, secteur: p.secteur, lieu: p.lieu, posture: p.posture, garde: p.garde ?? null };
          const chezLeDefenseur = e.role === 'defenseur', dj = ctx.carte.secteurs.find((s) => s.nature === 'chateau');
          Object.assign(p, chezLeDefenseur && dj
            ? { x: dj.centre[0], y: dj.centre[1], secteur: dj.id, lieu: `aux cellules, ${dj.nom}`, posture: 'détenue' }
            : { x: null, y: null, secteur: null, lieu: "au camp de l'attaquant, sous bonne garde", posture: 'détenue hors de la ville' },
          { etat: 'otage', detenu_par: e.camp, garde: `geôliers des ${e.camp}` });
          dire(e, `${p.nom} détenue par les ${e.camp} (${p.lieu})`); break;
        }
        case 'abriter': {
          const p = pion(val(o.pion));
          p.avant_abri = { x: p.x, y: p.y, secteur: p.secteur, lieu: p.lieu, posture: p.posture };
          Object.assign(p, { x: null, y: null, secteur: null, lieu: 'hors de Port-Réal', posture: 'absent : à l\'abri hors de la ville', etat: "à l'abri" });
          dire(e, `${p.nom} hors de la ville`); break;
        }
        case 'absenter': {
          for (const id of V._absents) { const p = pion(id); p.arrivee = { x: p.x, y: p.y, secteur: p.secteur, lieu: p.lieu, posture: p.posture, a_bord_de: p.a_bord_de ?? null }; Object.assign(p, { x: null, y: null, secteur: null, posture: 'absent', arrive_au_tour: o.jusqu_au_tour, lieu: `attendu au tour ${o.jusqu_au_tour}` }); }
          e.choix.absents = V._absents;
          dire(e, `${V._absents.length} pion(s) absents jusqu'au tour ${o.jusqu_au_tour} : ${V._absents.join(', ')}`); break;
        }
        case 'retouche': {
          ctx.vision ||= {}; ctx.vision.retouches ||= [];
          for (const id of [].concat(val(o.pions) || [])) ctx.vision.retouches.push({ camp: val(o.camp), pion: id, voir: o.voir, jusqu_au_tour: o.jusqu_au_tour, source: o.source, raison: `atout ${e.id}` });
          ctx.visionTouchee = true;
          dire(e, `${[].concat(val(o.pions) || []).length} pion(s) adverse(s) dans la vue des ${val(o.camp)} au tour ${o.jusqu_au_tour}`); break;
        }
        case 'marquer-secret': { for (const id of [].concat(val(o.pions) || [])) { const p = pion(id); p._atouts = [...new Set([...(p._atouts || []), e.id])]; } dire(e, `marque secrète sur ${[].concat(val(o.pions)).join(', ')}`); break; }
        case 'chateau-connu': {
          const l = ctx.plan.lieux.find((x) => x.id === val(o.lieu));
          l.connu_de = o.connu_de.map(val); ctx.planTouche = true;
          dire(e, `château : « ${l.id} » connu des seuls ${l.connu_de.join(', ')}`); break;
        }
        case 'tirages': {
          const cles = o.chemin.split('.'); let t = v.tirages;
          for (const k of cles.slice(0, -1)) t = (t[k] ||= {});
          t[cles.at(-1)] = Object.fromEntries(Object.entries(o.valeur).map(([k, x]) => [k, typeof x === 'string' && x.startsWith('@') ? (V[x.slice(1)] ?? e.secret[x.slice(1)]) : x]));
          dire(e, `tirages.${o.chemin} écrit (secret)`); break;
        }
        case 'leurres': {
          v.leurres ||= []; ctx.leurres ||= [];
          const amis = v.pions.filter((p) => p.camp === e.camp);
          [].concat(val(o.leurres)).forEach((l, i) => {
            // un identifiant qui ressemble à ceux du camp : rien dans la vue adverse ne doit le distinguer d'un vrai pion
            const modele = amis.find((p) => p.type === l.type)?.id || `${e.camp[0]}-${l.type}`, id = `${modele.replace(/-?\d+$/, '')}-${7 + i + v.leurres.length}`;
            const s = ctx.carte.secteurs.find((x) => x.id === l.secteur), nomType = ctx.types.troupes[l.type].nom;
            v.leurres.push({ id, camp: e.camp, atout: e.id, ...l, evente: false });
            ctx.leurres.push({ pour: adv, obs: { id: 'obs-' + id, pion: id, pion_type: l.type, genre: 'troupe', titre: nomType, estimation: [nomType, `environ ${l.effectif} hommes`, s.nom, 'au camp'].join(' — '), source: 'vu par : éclaireurs avancés', age: '1 jour', age_heures: 24, vu_au_tour: null, certitude: 'probable', x: l.x, y: l.y, secteur: l.secteur, mj: true } });
            const c = e.cibles[i]; if (c) c.leurre = id;
          });
          dire(e, `${[].concat(val(o.leurres)).length} leurres dans la vue des ${adv}`); break;
        }
        default: break;      // tirer-pions, tirer-de, graine, dejouer : déjà faits à la résolution
      }
    }
  }
  return journal;
}

/** Le registre tel qu'il s'écrit dans etat/atouts.json. */
export function registre(achats, comptes, entrees) {
  return {
    _lisez_moi: "ARBITRE SEUL. Le registre des atouts de la partie : qui possède quoi, sur quelle cible, servi ou non. Écrit par outils/atouts.mjs, tenu ensuite par l'arbitre (node outils/atouts.mjs servir | eteindre | reveler). `secret` ne sort jamais de ce fichier. Ce qu'un camp en voit : outils/atouts-vue.mjs. etat : actif | servi. `secret.dejoue` : l'atout a échoué à la mise en place et son camp l'ignore.",
    roles: achats.roles, premier_tour: 1, comptes,
    atouts: entrees.map(({ _ops, _valeurs, ...e }) => e),
  };
}

// ------------------------------------------------------------------ la ligne de commande
async function principal() {
  const argv = process.argv.slice(2), opt = {}, libres = [];
  for (let i = 0; i < argv.length; i++) { const m = /^--(.+)$/.exec(argv[i]); if (!m) libres.push(argv[i]); else if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) opt[m[1]] = true; else opt[m[1]] = argv[++i]; }
  const racine = path.resolve(opt.racine || process.env.WARGAME_RACINE || ICI), essai = !!opt.essai;
  const [cmd, ...args] = libres;
  const ecrire = (rel, o) => { if (essai) return; fs.mkdirSync(path.dirname(path.join(racine, rel)), { recursive: true }); fs.writeFileSync(path.join(racine, rel), JSON.stringify(o, null, 2) + '\n'); };
  const fin = (m) => { console.error(m); process.exit(1); };
  const cat = lireCatalogue(racine), defauts = verifierCatalogue(cat);
  if (defauts.length) fin('donnees/atouts.json est mal formé :\n  ' + defauts.join('\n  '));

  if (cmd === 'catalogue') {
    for (const [fid, fnom] of Object.entries(cat.familles)) {
      const liste = cat.atouts.filter((a) => a.famille === fid && (!args[0] || a.camps.includes(args[0])));
      if (!liste.length) continue;
      console.log(`\n${fnom}`);
      for (const a of liste) console.log(`  ${String(a.prix > 0 ? a.prix : '+' + -a.prix).padStart(3)}  ${a.nom.padEnd(34)} ${a.camps.length === 2 ? 'les deux  ' : a.camps[0].padEnd(10)} ${a.max > 1 ? `×${a.max} ` : ''}${a.choix.length ? '— à désigner : ' + a.choix.map((c) => c.libelle).join(' ; ') : ''}`);
    }
    console.log(`\n${cat.atouts.length} atouts. Plafond : ${cat.regles_communes.plafond_points ?? 30} points d'atouts par camp ; ${cat.regles_communes.handicaps_max} handicaps au plus.`);
    return;
  }
  if (cmd === 'valider' || cmd === 'appliquer') {
    if (typeof opt.achats !== 'string') fin('usage : node outils/atouts.mjs ' + cmd + ' --achats <fichier.json>');
    const achats = JSON.parse(fs.readFileSync(path.resolve(opt.achats), 'utf8'));
    const ctx = lireContexte(racine), P = ctx.partie.echelles?.ville || {};
    if (cmd === 'appliquer' && !essai) {
      if ((P.tour ?? 1) > 1 || !['plan', 'approche'].includes(P.phase)) fin(`Refus : la partie est commencée (phase ${P.phase}, tour ${P.tour}). Les atouts se posent avant le premier tour.`);
      if (fs.existsSync(path.join(racine, REGISTRE)) && !opt.force) fin(`Refus : ${REGISTRE} existe déjà, les atouts ont été posés. (--force pour refaire, sur une mise en place neuve seulement.)`);
    }
    const { erreurs, comptes, entrees } = resoudre(cat, achats, ctx);
    let refus = 0;
    for (const camp of ['noirs', 'verts']) {
      const c = comptes[camp] || {};
      console.log(`${camp.toUpperCase()} (${c.role || '?'}) — ${entrees.filter((e) => e.camp === camp).length} atout(s) retenu(s) ; ${c.atouts} points sur un plafond de ${c.plafond} ; ${c.handicaps} handicap(s) qui rendent ${c.points_rendus} ; reste pour l'armée : ${c.reste_pour_l_armee} sur ${c.budget}`);
      for (const m of erreurs[camp]) { console.log(`  REFUS — ${m}`); refus++; }
    }
    if (refus && cmd === 'appliquer' && opt.tolerant) console.log(`\n${refus} refus : ces achats sont ÉCARTÉS, les autres sont posés.`);
    else if (refus) { console.log(`\n${refus} refus : rien n'est appliqué. Corriger les achats et relancer.`); process.exit(cmd === 'valider' ? 0 : 1); }
    if (cmd === 'valider') { console.log('\nAchats valides. Rien n\'a été écrit.'); return; }
    const journal = appliquer(entrees, ctx), reg = registre(achats, comptes, entrees);
    ecrire('etat/verite.json', ctx.verite);
    ecrire(REGISTRE, reg);
    if (ctx.visionTouchee) ecrire('etat/vision.json', ctx.vision);
    if (ctx.planTouche) ecrire(ctx.relPlan, ctx.plan);
    for (const l of ctx.leurres || []) {
      const rel = `etat/vue-${l.pour}.json`, vue = ctx.lireOuNul(rel);
      if (vue) { vue.observations = [...(vue.observations || []).filter((o) => o.id !== l.obs.id), l.obs]; ecrire(rel, vue); }
    }
    const tires = entrees.filter((e) => Object.keys(e.secret).length).length;
    console.log(`\n${essai ? 'ESSAI, rien écrit — ' : ''}${entrees.length} atouts posés ; ${journal.length} effets de départ ; ${tires} atout(s) portent un tirage ou un secret (non affichés).`);
    console.log(`Écrit : etat/verite.json, ${REGISTRE}${ctx.visionTouchee ? ', etat/vision.json' : ''}${ctx.planTouche ? ', ' + ctx.relPlan : ''}${(ctx.leurres || []).length ? ', la vue du camp trompé' : ''}.`);
    console.log('Ensuite : node outils/vues.mjs pour recalculer ce que chaque camp voit.');
    if (opt.detail) {
      console.log('\n--- DÉTAIL, ARBITRE SEUL ---');
      for (const l of journal) console.log('  · ' + l);
      for (const e of entrees) if (Object.keys(e.secret).length) console.log(`  secret ${e.id} : ${JSON.stringify(e.secret)}`);
    }
    return;
  }
  if (['servir', 'eteindre', 'reveler', 'registre'].includes(cmd)) {
    const f = path.join(racine, REGISTRE);
    if (!fs.existsSync(f)) fin(`${REGISTRE} n'existe pas : aucun atout posé dans cette partie.`);
    const reg = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (cmd === 'registre') {
      if (!['noirs', 'verts', 'arbitre'].includes(args[0])) fin('usage : node outils/atouts.mjs registre <noirs|verts|arbitre>   (jamais sans camp : le registre entier est à l\'arbitre)');
      const { vuePour } = await import('./atouts-vue.mjs');
      console.log(JSON.stringify(args[0] === 'arbitre' ? reg : vuePour(reg, args[0]), null, 2));
      return;
    }
    const e = reg.atouts.find((x) => x.id === args[0]);
    if (!e) fin(`atout « ${args[0]} » inconnu du registre. Identifiants : ${reg.atouts.map((x) => x.id).join(', ')}`);
    const cible = typeof opt.cible === 'string' ? e.cibles.find((c) => c.id === opt.cible || c.leurre === opt.cible) : null;
    if (typeof opt.cible === 'string' && !cible) fin(`cible « ${opt.cible} » inconnue de cet atout. Cibles : ${e.cibles.map((c) => c.id).join(', ')}`);
    const tour = JSON.parse(fs.readFileSync(path.join(racine, 'partie.json'), 'utf8')).echelles?.ville?.tour ?? null;
    if (cmd === 'reveler') { e.revele = true; e.revele_au_tour ??= tour; for (const c of cible ? [cible] : e.cibles) c.revele = true; }
    if (cmd === 'eteindre') { e.etat = 'servi'; e.servi_au_tour = tour; }
    if (cmd === 'servir') {
      if (cible) cible.servi = true;
      else if (e.usages_restants != null) e.usages_restants = Math.max(0, e.usages_restants - 1);
      const fini = e.usages_restants != null ? e.usages_restants === 0 : e.cibles.length > 0 && e.cibles.every((c) => c.servi) && !!(e.duree.usages_par_cible);
      if (fini || (!cible && e.usages_restants == null && !e.duree.usages_par_cible)) { e.etat = 'servi'; e.servi_au_tour = tour; }
    }
    ecrire(REGISTRE, reg);
    console.log(`${e.id} : ${e.etat}${e.usages_restants != null ? `, ${e.usages_restants} usage(s) restant(s)` : ''}${e.revele ? ', connu de l\'adversaire' : ''}${cible ? ` — cible ${cible.id} : ${cible.servi ? 'servie' : 'active'}${cible.revele ? ', révélée' : ''}` : ''}`);
    return;
  }
  fin('commandes : catalogue | valider | appliquer | servir | eteindre | reveler | registre   (voir l\'en-tête de outils/atouts.mjs)');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
