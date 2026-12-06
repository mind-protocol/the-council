// Le dossier du tour — ce que le MJ n'a pas à compter avant de résoudre.
//
//   node outils/preparer.mjs            lit les feuilles du tour en cours (ordres/tour-NN-<siège>.json)
//   node outils/preparer.mjs --tour 3   un autre tour
//
// Pour chaque ordre : est-il valide (pion connu, pion du siège, cinq ordres au plus, but écrit), par où passe
// le pion, quelle distance, combien de temps (chapitre 5 du livret), arrive-t-il dans le tour, qu'est-ce qui
// l'arrête (porte fermée, incendie). Puis : le délai de commandement (chapitre 13) et les secteurs où les deux
// camps vont se trouver ensemble, avec le passage par lequel l'attaquant arrive.
//
// Il ne décide rien et n'écrit rien dans la vérité : il écrit mj/dossier-tour-NN.md et l'affiche.
// Le dossier contient les ordres des DEUX camps : il est pour le MJ seul.

import fs from 'node:fs';
import path from 'node:path';
import { RACINE, arguments_, nombre, charger, fiche, voisins, secteurCarte, lireOuNul } from './moteur.mjs';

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

// ------------------------------------------------------------------ le temps de marche d'un secteur au voisin
function vitesse(p, f, lien) {
  if (f.famille === 'navires') return lien.par === 'eau' ? 7.5 : 0;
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
const LIEUTENANTS = lireOuNul('echelles/' + (j.partie.echelle || 'ville') + '.json')?.lieutenants || {};
function lieuDuChef(siege) {
  const nom = new RegExp(`\\b${siege}\\b`, 'i'); // « daemon » dans « Daemon Targaryen », « otto » dans « ser Otto Hightower »
  const p = j.verite.pions.find((x) => nom.test(x.cavalier || '')) || j.verite.pions.find((x) => nom.test(x.nom || '') && x.type === 'personne') || j.verite.pions.find((x) => nom.test(x.chef || ''));
  return p?.secteur || null;
}

// ------------------------------------------------------------------ les feuilles
dire(`# Dossier du tour ${deux} — phase ${j.phase}, un tour = ${DUREE} minutes`);
dire('');
dire('_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._');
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
    const ids = [].concat(o.unite?.id || o.qui || []).filter(Boolean);
    const dest = o.lieu?.secteur?.id || o.ou?.secteur || null;
    dire(''); dire(`### Ordre ${i + 1} — ${ids.join(', ') || '?'} : ${o.verbe?.libelle || o.verbe?.id || o.quoi || '?'}${dest ? ' → ' + dest : ''}`);
    if (o.quand) dire(`- quand : ${o.quand}`);
    dire(`- but : ${o.but || '**MANQUE — un ordre sans but ne dit pas quoi faire quand il devient inapplicable**'}`);
    if (o.condition || o.si) dire(`- condition : ${o.condition || o.si}`);
    if (o.cible) dire(`- cible : ${typeof o.cible === 'string' ? o.cible : o.cible.id || o.cible.nom || JSON.stringify(o.cible)}`);
    if (dest && !secteurCarte(j, dest)) dire(`- **INVALIDE : secteur inconnu « ${dest} »**`);
    for (const id of ids) {
      const p = j.verite.pions.find((x) => x.id === id);
      if (!p) { dire(`- **INVALIDE : pion inconnu « ${id} »**`); continue; }
      const fp = fiche(j, p);
      const aLui = sieges[siege].camp === 'verts' ? p.camp === 'verts' : p.joueur === siege || LIEUTENANTS[siege] === p.joueur || LIEUTENANTS[p.joueur] === siege;      // un lieutenant et son chef commandent les troupes l'un de l'autre
      if (!aLui) dire(`- **INVALIDE : ${p.nom} n'obéit pas à ce siège** (camp ${p.camp}, joueur ${p.joueur || '—'})`);
      const etat = [p.effectif !== undefined ? `${p.effectif} hommes` : null, p.moral !== undefined ? `moral ${p.moral}` : null, p.fatigue ? `fatigue ${p.fatigue}` : null, p.etat && p.etat !== 'en ordre' ? p.etat : null, p.endurance !== undefined ? `endurance ${p.endurance}/${p.endurance_max}` : null, p.a_bord_de ? `à bord de ${p.a_bord_de}` : null].filter(Boolean).join(', ');
      dire(`- **${p.nom}** (${p.type}) à ${p.secteur}${etat ? ' — ' + etat : ''}`);
      if (['en déroute', 'rendu'].includes(p.etat)) dire(`  - **ne peut pas obéir : ${p.etat}**`);
      if (p.etat === 'ébranlé' && /assaill|attaqu|escalad|enfonc/i.test(o.verbe?.id || o.verbe?.libelle || o.quoi || '')) dire('  - **ébranlé : n\'attaque pas ce tour**');
      if ((p.fatigue || 0) >= 5) dire('  - **fatigue 5 : ne peut plus attaquer**');
      // commandement
      if (ici && p.secteur) {
        const n = sauts(ici, p.secteur);
        const mer = secteurCarte(j, p.secteur)?.nature === 'eau' || secteurCarte(j, ici)?.nature === 'eau';
        dire(`  - commandement : ${n === 0 ? 'immédiat (même secteur)' : n === 1 ? 'ce tour, à mi-tour (secteur voisin)' : `au tour suivant (${n} secteurs)`}${n > 1 && mer ? ' — par mer : 6+ sur 2d6, sinon perdu' : ''}${fp.famille === 'dragons' && n > 0 ? ' ; ou porté par un dragon (son action légère)' : ''}`);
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

const texte = L.join('\n') + '\n';
if (feuilles) { fs.mkdirSync(path.join(RACINE, 'mj'), { recursive: true }); fs.writeFileSync(path.join(RACINE, 'mj', `dossier-tour-${deux}.md`), texte); }
console.log(texte);
