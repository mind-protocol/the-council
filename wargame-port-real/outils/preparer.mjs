// Le dossier du tour — ce que le MJ n'a pas à compter avant de résoudre.
//
//   node outils/preparer.mjs            lit les feuilles du tour en cours (ordres/tour-NN-<siège>.json)
//   node outils/preparer.mjs --tour 3   un autre tour
//   node outils/preparer.mjs --court    n'affiche que le sommaire : le dossier entier est dans mj/dossier-tour-NN.md, à lire d'un seul Read
//                                       (affiché en entier, il est trop long pour revenir d'un coup à l'arbitre)
//
// Pour chaque ordre : est-il valide (pion connu, pion du siège, cinq ordres au plus, but écrit), par où passe
// le pion, quelle distance, combien de temps (chapitre 5 du livret), arrive-t-il dans le tour, qu'est-ce qui
// l'arrête (porte fermée, incendie). Puis : le délai de commandement (chapitre 13) et les secteurs où les deux
// camps vont se trouver ensemble, avec le passage par lequel l'attaquant arrive.
//
// Il ne décide rien : il écrit mj/dossier-tour-NN.md et l'affiche. Seule écriture dans la vérité : les cavaliers qui
// partent ce tour (outils/cavaliers.mjs), une fois par tour, pour un camp qui commande par cavaliers.
// Le dossier contient les ordres des DEUX camps : il est pour le MJ seul.

import fs from 'node:fs';
import path from 'node:path';
import { RACINE, arguments_, nombre, charger, fiche, voisins, secteurCarte, lireOuNul, ecrire } from './moteur.mjs';
import { courrierDuTour, sortDeLOrdre, consignerPassages, textePassage } from './cavaliers.mjs';
import { lieutenantsEffectifs } from './sieges.mjs';
import { blocDossier } from './rapports.mjs';
import { creerTerrain } from '../page/geo.js';
import { TerrainChemin, profilDe } from '../page/terrain-chemin.js';
import { blocAtouts } from './atouts-dossier.mjs';

const a = arguments_();
const j = charger();
const tour = nombre(a.tour, j.tour);
const deux = String(tour).padStart(2, '0');
// minutes ; en assaut, l'arbitre peut avoir allongé ce tour (partie.json, echelles.ville.duree_tour_heures)
// sinon la durée réglée dans echelles/ville.json (phases.assaut.duree_tour_heures, à partir du tour duree_des_le_tour)
const ASSAUT = lireOuNul('echelles/ville.json')?.phases?.assaut || {};
const HEURES = Number(j.partie.echelles?.ville?.duree_tour_heures) || (tour >= (ASSAUT.duree_des_le_tour || 1) ? Number(ASSAUT.duree_tour_heures) || 1 : 1);
const DUREE = j.phase === 'assaut' ? 60 * HEURES : 720;
const CAPACITE = { ruelle: 70, rue: 140, porte: 120, artere: 290, quai: 290 };
const L = [];
const dire = (t = '') => L.push(t);

// ------------------------------------------------------------------ le terrain hors les murs (livret, ch. 5 bis)
// donnees/terrain.json : forêts, fermes, bourgs. On dit à l'arbitre sur quoi se tient chaque pion qui reçoit un
// ordre, où il va, et si sa marche coupe un bois : c'est lui qui applique la règle.
const TERRAIN = lireOuNul('donnees/terrain.json')?.elements || [];
const terrainEn = creerTerrain(TERRAIN);
const EFFET = {
  foret: "sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien",
  ferme: "ferme : bétail (un dragon s'y nourrit en un tour), vivres à réquisitionner ou à brûler ; couvert léger",
  bourg: "bourg : abri sous les toits et barricades comme un faubourg ; des habitants (colère) ; point d'eau ; relais de messagers",
};
const etatTerrain = (e) => { const t = j.verite.terrain?.[e.id]; if (!t) return ''; const m = []; if (t.feu) m.push(`feu ${t.feu}`); if (t.colere) m.push(`colère ${t.colere}${t.contre ? ' contre ' + t.contre : ''}`); if (t.vivres_pris) m.push('vivres pris'); if (t.betail_pris) m.push(`bétail pris : ${t.betail_pris}`); if (t.barricade) m.push('barricadé'); if (t.tenu_par) m.push(`tenu par ${t.tenu_par}`); return m.length ? ` [${m.join(', ')}]` : ''; };
const direTerrain = (x, y, quoi) => { if (x == null || y == null) return; for (const e of terrainEn(x, y)) dire(`  - ${quoi} : **${e.nom}** (${e.id}) — ${EFFET[e.type]}${etatTerrain(e)}`); };
// La marche hors les murs, cherchée dans le terrain (routes, chemins, bois, marais, eau) : le même calcul que la carte.
const CFG_VILLE = lireOuNul('echelles/ville.json') || {};
let chercheur;
function marcheParLeTerrain(p, fp, lx, ly) {
  try {
    chercheur ??= new TerrainChemin(lireOuNul('donnees/terrain.json'), lireOuNul('donnees/fond.json'));
    const v = fp.vitesse_kmh, cat = fp.famille === 'cavalerie' || /chevalier|cavalier|lances/.test(p.type) ? 'cavalerie' : 'colonne';
    const vit = v && typeof v === 'object' && v.route ? { route: v.route, hors_piste: Math.round(v.route * 75) / 100 } : CFG_VILLE.vitesses_kmh?.[cat] || CFG_VILLE.vitesses_kmh?.colonne;
    if (!vit?.route) return null;
    if (chercheur.en(p.x, p.y)?.genre === 'murs' || chercheur.en(lx, ly)?.genre === 'murs') return null;      // un bout en ville : c'est l'affaire des rues
    const t = chercheur.tracer(profilDe({ type: p.type, categorie: cat === 'cavalerie' ? 'cavalerie' : fp.famille }), [p.x, p.y], [lx, ly], vit);
    if (chercheur.en(lx, ly)?.genre === 'eau' && !t) return { eau: true };
    if (!t) return { rien: true };
    const h = Math.floor(t.duree), min = Math.round((t.duree - h) * 60);
    return { texte: `${t.distance >= 1000 ? (t.distance / 1000).toFixed(1).replace('.', ',') + ' km' : t.distance + ' m'}, environ ${h ? h + ' h ' : ''}${String(min).padStart(h ? 2 : 1, '0')}${h ? '' : ' min'} sans fatigue ni rencontre — ${t.detail}${t.gues ? ` ; ${t.gues} passage(s) d'eau par pont ou gué` : ''}`, tours: t.duree / HEURES };
  } catch { return null; }
}
// les bois que coupe une marche en ligne droite, avec la longueur sous bois (un point tous les 25 m)
function boisTraverses(x0, y0, x1, y1) {
  const long = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(long / 25)), vus = new Map();
  for (let i = 0; i <= n; i++) for (const e of terrainEn(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) if (e.type === 'foret') vus.set(e, (vus.get(e) || 0) + long / n);
  return [...vus].map(([e, m]) => ({ e, m: Math.round(m / 50) * 50 })).filter((q) => q.m >= 100);
}

// ------------------------------------------------------------------ le temps de marche d'un secteur au voisin
function vitesse(p, f, lien) {
  if (f.famille === 'navires') return lien.par === 'eau' ? (f.capacite ? Math.max(f.vitesse_kmh?.voile || 0, f.vitesse_kmh?.rame || 0) || 7.5 : 7.5) : 0;   // les navires de la seconde partie (ceux qui ont une « capacite ») vont à leur vitesse
  if (lien.par === 'eau') return 0; // une troupe ne marche pas sur l'eau : elle embarque
  const v = f.vitesse_kmh || { route: 4, ville: 2.5 };
  let kmh = ['route', 'chemin', 'greve'].includes(lien.par) ? v.route : v.ville;
  if (lien.par === 'ruelle' && p.type !== 'manteaux-d-or') kmh /= 2;
  if (lien.monte > 15) kmh *= 0.7;
  if ((p.fatigue || 0) >= 3) kmh *= 0.7;
  if ((j.verite.secteurs[lien.autre]?.colere || 0) >= 4) kmh /= 2;
  return kmh;
}
function trajet(p, f, de, vers) {
  if (de === vers) return { chemin: [de], minutes: 0, distance: 0, obstacles: [], dernier: null };
  const dist = { [de]: 0 }, prec = {}, vus = new Set();
  for (;;) {
    let u = null;
    for (const k in dist) if (!vus.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === vers) break;
    vus.add(u);
    for (const l of voisins(j, u)) {
      const kmh = vitesse(p, f, l);
      if (!kmh) continue;
      const t = dist[u] + (l.distance_m / 1000 / kmh) * 60 + (l.par === 'porte' ? 15 : 0);
      if (dist[l.autre] === undefined || t < dist[l.autre]) { dist[l.autre] = t; prec[l.autre] = { de: u, lien: l }; }
    }
  }
  if (dist[vers] === undefined) return null;
  const chemin = [vers], liens = [];
  for (let k = vers; prec[k]; k = prec[k].de) { chemin.unshift(prec[k].de); liens.unshift(prec[k].lien); }
  const obstacles = [];
  for (const l of liens) {
    if ((j.verite.secteurs[l.autre]?.feu || 0) >= 2) obstacles.push(`${l.autre} brûle (niveau ${j.verite.secteurs[l.autre].feu}) : infranchissable`);
    if (l.par === 'porte') {
      const porte = Object.entries(j.verite.portes).find(([, x]) => [x.dedans, x.dehors].includes(l.de) && [x.dedans, x.dehors].includes(l.vers));
      if (porte && porte[1].points > 0 && porte[1].etat === 'fermee' && p.camp === 'noirs') obstacles.push(`${porte[0]} est fermée (${porte[1].points} points) : il faut la forcer ou escalader`);
    }
  }
  return { chemin, minutes: Math.round(dist[vers]), distance: liens.reduce((s, l) => s + l.distance_m, 0), obstacles, dernier: liens[liens.length - 1] };
}
function sauts(de, vers) { // nombre de secteurs entre deux lieux, sans égard au terrain
  if (de === vers) return 0;
  const file = [[de, 0]], vus = new Set([de]);
  while (file.length) { const [u, n] = file.shift(); for (const l of voisins(j, u)) { if (l.autre === vers) return n + 1; if (!vus.has(l.autre)) { vus.add(l.autre); file.push([l.autre, n + 1]); } } }
  return Infinity;
}

// ------------------------------------------------------------------ où est celui qui ordonne
const sieges = j.partie.sieges || {};
const LIEUTENANTS = lieutenantsEffectifs(j.partie, lireOuNul('echelles/' + (j.partie.echelle || 'ville') + '.json'));      // lieutenant seulement si l'IA tient le siège (outils/sieges.mjs)
function lieuDuChef(siege) {
  const nom = new RegExp(`\\b${siege}\\b`, 'i'); // « daemon » dans « Daemon Targaryen », « otto » dans « ser Otto Hightower »
  const p = j.verite.pions.find((x) => nom.test(x.cavalier || '')) || j.verite.pions.find((x) => nom.test(x.nom || '') && x.type === 'personne') || j.verite.pions.find((x) => nom.test(x.chef || ''));
  return p?.secteur || null;
}

// ------------------------------------------------------------------ les feuilles
dire(`# Dossier du tour ${deux} — phase ${j.phase}, un tour = ${DUREE} minutes`);
dire('');
dire('_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._');
// Le commandement par cavaliers : quels ordres du souverain passent à la voix, partent à cheval, ou ne partent pas.
const COURRIER = tour === j.tour ? courrierDuTour(j.verite, { partie: j.partie, echelle: lireOuNul('echelles/ville.json') || {}, carte: j.carte, batailles: lireOuNul('etat/batailles.json'), feuille: (s) => lireOuNul(`ordres/tour-${deux}-${s}.json`), dureeMin: DUREE }, tour) : {};
if (Object.keys(COURRIER).length) { try { consignerPassages(RACINE, j.verite, tour); } catch { /* le journal attendra */ } ecrire('etat/verite.json', j.verite); }
const arrivees = {}; // secteur → [{pion, camp, par}]
const bouge = new Set();
let feuilles = 0;
for (const siege of Object.keys(sieges)) {
  const f = lireOuNul(`ordres/tour-${deux}-${siege}.json`);
  dire(''); dire(`## ${sieges[siege].nom || siege} (${sieges[siege].camp})`);
  if (!f) { dire('Pas de feuille rendue pour ce tour.'); continue; }
  feuilles++;
  const ordres = f.ordres || [];
  const ici = lieuDuChef(siege);
  // (la limite d'ordres dépend de la phase et du siège : le serveur l'a déjà fait respecter en recevant la feuille)
  dire(`Celui qui ordonne se trouve à : ${ici || 'lieu inconnu (à toi de dire)'}.`);
  ordres.forEach((o, i) => {
    // un ordre de bataille vaut pour toutes ses troupes en ligne : on les passe toutes en revue
    const ids = o.bataille && !o.reorganisation
      ? [...new Set([o.unite?.id, ...(o.bataille.membres || []).map((m) => m.id)].filter(Boolean))]
      : [].concat(o.unite?.id || o.qui || []).filter(Boolean);
    const dest = o.lieu?.secteur?.id || o.ou?.secteur || null;
    dire(''); dire(`### Ordre ${i + 1} — ${ids.join(', ') || '?'} : ${o.verbe?.libelle || o.verbe?.id || o.quoi || '?'}${dest ? ' → ' + dest : ''}${o.lieu?.x != null && o.lieu?.y != null ? ` (point de l'ordre : x ${Math.round(o.lieu.x)}, y ${Math.round(o.lieu.y)})` : ''}`);
    { const sort = sortDeLOrdre(COURRIER, j.partie, siege, i + 1);
      if (sort?.moyen === 'cavalier' && sort.passage && !sort.passage.passe) dire(`- **CAVALIER PRIS OU TUÉ EN ROUTE** (${sort.minutes} min, par ${sort.par.join(' → ') || 'le même quartier'}) — ${textePassage(sort.passage)}. **CET ORDRE N'ARRIVE PAS : ne l'applique pas.** Son camp le croit en route : ne le lui dis pas. Dis à l'autre camp, s'il y a de quoi, qu'on a pris ou abattu un cavalier (et ce qu'il portait, si le pli a pu être lu). Déjà noté perdu (\`${sort.course}\`).`);
      else if (sort?.moyen === 'voix') dire("- **À LA VOIX** : la cible est à portée de voix du souverain (150 m), l'ordre vaut tout de suite.");
      else if (sort?.moyen === 'cavalier' && sort.arrive <= tour) dire(`- **PAR CAVALIER** (${sort.minutes} min, par ${sort.par.join(' → ') || 'le même quartier'}) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. ${sort.passage ? `Il a croisé l'ennemi et il est passé — ${textePassage(sort.passage)}.` : "Sa route ne croise aucun ennemi connu du moteur : pas de jet."} Si quelque chose que le moteur ne voit pas l'arrête (une embuscade décidée ce tour) : \`node outils/cavaliers.mjs perdu ${sort.course}\`.`);
      else if (sort?.moyen === 'cavalier') dire(`- **PARTI À CHEVAL, PAS ENCORE ARRIVÉ** (${sort.minutes} min, par ${sort.par.join(' → ')}) : il arrivera au tour ${sort.arrive}. **CET ORDRE N'EXISTE PAS ENCORE pour sa cible : ne l'applique pas ce tour.** ${sort.passage ? `Il a croisé l'ennemi et il est passé — ${textePassage(sort.passage)}.` : "Sa route ne croise aucun ennemi connu du moteur : pas de jet."} S'il est pris plus loin par ce que le moteur ne voit pas : \`node outils/cavaliers.mjs perdu ${sort.course}\`.`);
      else if (sort?.moyen === 'aucun') dire(`- **N'EST PAS PARTI** : ${sort.note}. Ne l'applique pas ; dis-le au souverain dans son compte rendu.`);
      else if (sort) dire(`- **${sort.moyen.toUpperCase()}** : ${sort.note || ''}`);
      if (sort?.moyen === 'cavalier' && sort.note) dire(`- **${sort.note}.**`); }
    if (o.message?.mission) dire(`- **MESSAGE AU COMMANDANT de « ${o.bataille?.nom || '?'} » (${o.bataille?.chef || '?'})** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. ${['Mission : ' + o.message.mission, o.message.limite && 'Limite : ' + o.message.limite, o.message.imprevu && "Devant l'imprévu : " + o.message.imprevu, o.message.compte_rendu && 'Compte rendu attendu : ' + o.message.compte_rendu].filter(Boolean).join(' — ')}`);
    else if (o.bataille && !o.reorganisation) dire(`- **ORDRE DE BATAILLE « ${o.bataille.nom} »**, chef ${o.bataille.chef || '?'} : il vaut pour ${(o.bataille.membres || []).map((m) => m.nom).join(', ') || '?'}${(o.bataille.detachees || []).length ? ` ; DÉTACHÉES (par messager seulement) : ${o.bataille.detachees.map((m) => m.nom).join(', ')}` : ''}`);
    if (o.reorganisation) dire(`- **RÉORGANISATION** : ${o.reorganisation.action} ${o.reorganisation.troupe?.nom || '?'}${o.reorganisation.de ? ` (elle quitte « ${o.reorganisation.de.nom} »)` : ''} — à appliquer avec outils/batailles.mjs quand elle prend effet ; cet ordre ne fait rien d'autre`);
    if (o.formation?.id) dire(`- **FORMATION : ${({ ligne: 'en ligne', colonne: 'en colonne', assaut: 'en assaut', defense: 'en défense' })[o.formation.id] || o.formation.id}**${o.formation.vers?.nom ? `, face à ${o.formation.vers.nom}` : ''} — à l'arrivée, \`node outils/resoudre.mjs ranger --bataille ${o.bataille?.id || '…'} --x ${Math.round(o.lieu?.x ?? 0)} --y ${Math.round(o.lieu?.y ?? 0)} --formation ${o.formation.id}${o.formation.vers ? ` --face-x ${Math.round(o.formation.vers.x)} --face-y ${Math.round(o.formation.vers.y)}` : ''}\``);
    if (o.roles) dire(`- rôles : ${o.roles}`);
    if (o.quand) dire(`- quand : ${o.quand}`);
    dire(`- but : ${o.but || '**MANQUE — un ordre sans but ne dit pas quoi faire quand il devient inapplicable**'}`);
    if (o.condition || o.si) dire(`- condition : ${o.condition || o.si}`);
    if (o.suite) dire(`- puis : ${o.suite.verbe}${o.suite.lieu?.texte ? ' — ' + o.suite.lieu.texte : ''}${o.suite.si ? ` (si : ${o.suite.si})` : ''}`);
    if (o.arret) dire(`- arrêt : ${o.arret}`);
    else if (o.bataille && !o.reorganisation) dire('- arrêt : aucun de dit — bloquée ou repoussée deux heures de suite au même passage, elle cesse de le relancer (livret, ch. 4)');
    if (o.cible) dire(`- cible : ${typeof o.cible === 'string' ? o.cible : o.cible.id || o.cible.nom || JSON.stringify(o.cible)}`);
    if (dest && !secteurCarte(j, dest)) dire(`- **INVALIDE : secteur inconnu « ${dest} »**`);
    for (const id of ids) {
      const p = j.verite.pions.find((x) => x.id === id);
      if (!p) { dire(`- **INVALIDE : pion inconnu « ${id} »**`); continue; }
      const fp = fiche(j, p);
      const aLui = sieges[siege].camp === 'verts' ? p.camp === 'verts' : p.joueur === siege || LIEUTENANTS[siege] === p.joueur || LIEUTENANTS[p.joueur] === siege || (!!sieges[siege]?.etat_major && p.camp === sieges[siege].camp);      // un lieutenant et son chef commandent les troupes l'un de l'autre
      if (!aLui) dire(`- **INVALIDE : ${p.nom} n'obéit pas à ce siège** (camp ${p.camp}, joueur ${p.joueur || '—'})`);
      const etat = [p.effectif !== undefined ? `${p.effectif} hommes` : null, p.moral !== undefined ? `moral ${p.moral}` : null, p.fatigue ? `fatigue ${p.fatigue}` : null, p.etat && p.etat !== 'en ordre' ? p.etat : null, p.endurance !== undefined ? `endurance ${p.endurance}/${p.endurance_max}` : null, p.a_bord_de ? `à bord de ${p.a_bord_de}` : null].filter(Boolean).join(', ');
      dire(`- **${p.nom}** (${p.type}) à ${p.secteur}${etat ? ' — ' + etat : ''}`);
      if (TERRAIN.length && fp.famille !== 'navires') {
        direTerrain(p.x, p.y, 'terrain où il se tient');
        const lx = o.lieu?.x, ly = o.lieu?.y;
        if (lx != null && ly != null) {
          direTerrain(lx, ly, 'terrain où il va');
          const dehors = p.x != null && !['dragons', 'navires'].includes(fp.famille) && !(typeof fp.vitesse_kmh === 'number') && Math.hypot(p.x - lx, p.y - ly) > 300 ? marcheParLeTerrain(p, fp, lx, ly) : null;
          if (dehors?.texte) dire(`  - marche la plus rapide par le terrain : ${dehors.texte}`);
          else if (dehors?.eau) dire("  - le point de l'ordre tombe dans l'eau : le comprendre au plus près sur la rive");
          else if (dehors?.rien) dire("  - aucun chemin à terre jusque-là par la campagne : l'eau barre la route (il faut des bateaux), ou le trajet passe par la ville");
          if (p.x != null && fp.famille !== 'dragons') for (const q of boisTraverses(p.x, p.y, lx, ly)) dire(`  - en ligne droite, sa marche coupe **${q.e.nom}** sur environ ${q.m} m : vitesse ÷ 2 sous bois, sauf à suivre une route`);
        }
      }
      if (['en déroute', 'rendu'].includes(p.etat)) dire(`  - **ne peut pas obéir : ${p.etat}**`);
      if (p.etat === 'ébranlé' && /assaill|attaqu|escalad|enfonc/i.test(o.verbe?.id || o.verbe?.libelle || o.quoi || '')) dire('  - **ébranlé : n\'attaque pas ce tour**');
      if ((p.fatigue || 0) >= 5) dire('  - **fatigue 5 : ne peut plus attaquer**');
      // commandement
      if (ici && p.secteur) {
        const n = sauts(ici, p.secteur);
        const mer = secteurCarte(j, p.secteur)?.nature === 'eau' || secteurCarte(j, ici)?.nature === 'eau';
        dire(`  - commandement : ${n === 0 ? 'immédiat (même secteur)' : n === 1 ? 'ce tour, à mi-tour (secteur voisin)' : `au tour suivant (${n} secteurs)`}${n > 1 && mer && !COURRIER[p.camp] ? ' — par mer : 6+ sur 2d6, sinon perdu' : ''}${fp.famille === 'dragons' && n > 0 ? ' ; ou porté par un dragon (son action légère)' : ''}`);
      }
      // trajet
      if (dest && secteurCarte(j, dest) && p.secteur && dest !== p.secteur) {
        if (fp.famille === 'dragons') { dire('  - trajet : en vol, il y est dans le tour'); (arrivees[dest] ||= []).push({ p, par: 'ciel' }); bouge.add(p.id); }
        else if (p.a_bord_de) dire(`  - trajet : il est à bord de ${p.a_bord_de} — il lui faut un débarquement`);
        else {
          const t = trajet(p, fp, p.secteur, dest);
          if (!t) dire('  - **trajet : aucun chemin praticable pour ce pion**');
          else {
            dire(`  - trajet : ${t.chemin.join(' → ')} — ${t.distance} m, environ ${t.minutes} min ; ${t.minutes <= DUREE ? 'ARRIVE ce tour' + (DUREE - t.minutes >= 10 ? `, il lui reste ${DUREE - t.minutes} min` : ', en fin de tour') : `N'ARRIVE PAS ce tour (il lui manque ${t.minutes - DUREE} min)`}`);
            for (const ob of t.obstacles) dire(`  - **obstacle : ${ob}**`);
            if (t.minutes <= DUREE && !t.obstacles.length) { (arrivees[dest] ||= []).push({ p, par: t.dernier?.par }); bouge.add(p.id); }
          }
        }
      }
    }
  });
}

// ------------------------------------------------------------------ les rencontres probables
dire(''); dire('## Rencontres probables');
const presents = {};
for (const p of j.verite.pions) if (p.secteur && !bouge.has(p.id) && (p.effectif || p.nefs || p.taille) && !['rendu', 'abattu', 'détruite'].includes(p.etat) && !/absent/.test(p.posture || '')) (presents[p.secteur] ||= []).push({ p, par: null });
let rencontres = 0;
for (const sid of new Set([...Object.keys(arrivees), ...Object.keys(presents)])) {
  const tous = [...(presents[sid] || []), ...(arrivees[sid] || [])];
  const camps = new Set(tous.map((x) => x.p.camp));
  if (camps.size < 2 || !(arrivees[sid] || []).length) continue;
  rencontres++;
  dire(''); dire(`### ${sid}`);
  for (const c of camps) dire(`- ${c} : ${tous.filter((x) => x.p.camp === c).map((x) => `${x.p.nom}${x.p.effectif ? ' (' + x.p.effectif + ')' : ''}${x.par ? ' arrivant par ' + x.par : ''}`).join(' ; ')}`);
  const par = [...new Set((arrivees[sid] || []).map((x) => x.par).filter((x) => x && x !== 'ciel'))];
  for (const x of par) if (CAPACITE[x]) dire(`- passage « ${x} » : ${CAPACITE[x]} engagés par camp et par tour → \`node outils/resoudre.mjs combat --attaquants … --defenseurs … --passage ${x} --secteur ${sid}\``);
  const s = j.verite.secteurs[sid];
  if (s && (s.feu || s.colere)) dire(`- secteur : feu ${s.feu}, colère ${s.colere}${s.contre ? ' contre les ' + s.contre : ''}`);
}
if (!rencontres) dire('Aucune : personne n\'arrive ce tour dans un secteur tenu par l\'autre camp. (Les combats déjà engagés continuent : voir « combats » dans la vérité.)');
const enCours = Object.entries(j.verite.combats || {});
if (enCours.length) { dire(''); dire('## Combats déjà engagés'); for (const [cle, c] of enCours) dire(`- « ${cle} » : ${c.crans} cran(s) sur 3 pour les ${c.attaquant} (dernier combat au tour ${c.tour})`); }

for (const [camp, c] of Object.entries(COURRIER)) {
  dire(''); dire(`## Cavaliers des ${camp}`);
  dire(`Le souverain (${c.siege}) est à ${c.ou || '?'} ; ${c.libres_au_debut} cavalier(s) à sa main au début du tour, ${c.libres_apres} après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (\`node outils/vues.mjs\` s'en charge).`);
  if (c.arrives.length) { dire('**ORDRES ARRIVÉS PAR CAVALIER CE TOUR — à appliquer comme des ordres de ce tour, ils priment sur ceux du commandant :**'); for (const x of c.arrives) dire(`- parti au tour ${x.parti}, pour ${x.bataille ? 'la bataille ' + x.bataille : x.cible} : ${x.texte}${x.charge?.message?.mission ? ' — (MESSAGE : à ne pas appliquer toi-même, le commandant en décidera à son prochain tour)' : ''}`); }
  else dire('Aucun ordre parti aux tours précédents n\'arrive ce tour.');
  for (const ligne of [...(c.reconnaissance ? blocDossier(null, tour, 'reconnaissance') : []), ...blocDossier(j.verite.cavaliers?.[camp], tour, !c.reconnaissance && !!(lireOuNul('echelles/ville.json') || {}).commandants?.bulles)]) dire(ligne);      // les cavaliers qui parleront ce tour (outils/rapports.mjs)
}
// les atouts actifs, pour l'arbitre seul (outils/atouts-dossier.mjs)
for (const ligne of blocAtouts(lireOuNul('etat/atouts.json'), { tour })) dire(ligne);
// les troupes de l'enceinte close (le Donjon Rouge) qui ne tiennent aucun lieu du plan : la même section que le dossier de l'horloge
try { const { sectionSansPoste } = await import('./horloge-suit.mjs'); for (const ligne of sectionSansPoste(j.verite, { types: j.types })) dire(ligne); } catch { /* sans plan ou sans module : rien à dire */ }
// OÙ SONT LES PIONS : la table que l'arbitre n'a plus à chercher dans la vérité. Ceux qui ont reçu un ordre ce tour d'abord.
{
  const vises = new Set();
  for (const siege of Object.keys(sieges)) for (const o of lireOuNul(`ordres/tour-${deux}-${siege}.json`)?.ordres || []) for (const id of [o.unite?.id, ...(o.bataille && !o.reorganisation ? (o.bataille.membres || []).map((m) => m.id) : []), ...[].concat(o.qui || [])]) if (id) vises.add(id);
  const batDe = new Map();
  for (const liste of Object.values(lireOuNul('etat/batailles.json') || {})) if (Array.isArray(liste)) for (const b of liste) for (const m of b.membres || []) batDe.set(typeof m === 'string' ? m : m.id, b.id);
  const ligne = (p) => `| ${p.id} | ${p.camp || '—'} | ${p.secteur || '—'} | ${p.x != null ? Math.round(p.x) : '—'} | ${p.y != null ? Math.round(p.y) : '—'} | ${String(p.posture || '—').replace(/\|/g, '/')} | ${p.etat && p.etat !== 'en ordre' ? p.etat : '—'} | ${p.a_bord_de || '—'} | ${batDe.get(p.id) || '—'} |`;
  const tete = ['| pion | camp | secteur | x | y | posture | état | à bord de | bataille |', '|---|---|---|---|---|---|---|---|---|'];
  const avec = j.verite.pions.filter((p) => vises.has(p.id)), sans = j.verite.pions.filter((p) => !vises.has(p.id));
  dire(''); dire('## Où sont les pions (début du tour)');
  dire("_Tout ce qu'il faut pour `poser` ou `ranger` sans chercher dans `etat/verite.json` : n'y va que pour un champ qui n'est pas ici._");
  if (avec.length) { dire(''); dire(`**Ceux qui ont reçu un ordre ce tour (${avec.length})**`); dire(''); for (const l of tete) dire(l); for (const p of avec) dire(ligne(p)); }
  if (sans.length) { dire(''); dire(`**Les autres (${sans.length})**`); dire(''); for (const l of tete) dire(l); for (const p of sans) dire(ligne(p)); }
}
const texte = L.join('\n') + '\n';
if (feuilles) { fs.mkdirSync(path.join(RACINE, 'mj'), { recursive: true }); fs.writeFileSync(path.join(RACINE, 'mj', `dossier-tour-${deux}.md`), texte); }
if (a.court && feuilles) {
  const lignes = texte.split('\n');
  console.log(`Dossier du tour ${deux} écrit dans mj/dossier-tour-${deux}.md : ${lignes.length} lignes, ${texte.length} caractères. LIS-LE EN ENTIER D'UN SEUL Read (sans offset) ; ne relance pas cet outil pour le voir.`);
  console.log('Sommaire :');
  for (const l of lignes) if (/^## /.test(l)) console.log('  ' + l.slice(3));
  console.log(`  ${lignes.filter((l) => /^### Ordre /.test(l)).length} ordre(s), ${lignes.filter((l) => /INVALIDE/.test(l)).length} ligne(s) « INVALIDE », ${rencontres} rencontre(s) probable(s).`);
} else console.log(texte);
