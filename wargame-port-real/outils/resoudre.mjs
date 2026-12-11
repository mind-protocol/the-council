// Les résolutions du livret, calculées — pour que le MJ juge et n'ait pas à compter.
//
//   node outils/resoudre.mjs <commande> [--options]     --minute M (début effectif de precher ; sinon ticket de chronologie) ; ajouter --essai pour ne rien écrire
//                                                       (AUCUN dé n'est jeté : chaque dé vaut sa valeur du milieu)
//
// Le MJ décide QUI, CONTRE QUI et DANS QUELLES CIRCONSTANCES ; l'outil lit les fiches, applique la table du
// livret (regles/livret.md), jette les dés, écrit le résultat dans etat/verite.json et dit ce qui reste à faire.
// Tout est consigné dans mj/calculs.jsonl ; les dés aussi dans mj/tirages.jsonl.
//
//   combat        --attaquants a,b --defenseurs c,d --passage ruelle|rue|porte|pont|artere|quai|breche|escalade|ouvert [--minute M]
//                 [--lieu <libellé du passage>] [--secteur <id>] [--barricade] [--montee] [--depuis-bateau]
//                 [--chef-att] [--chef-def] [--appui-tir] [--gene-par-tir] [--dragon-brule] [--dragon-intimide] [--flanc] [--mod N]
//                 (--barricade demande une barricade enregistrée par « barricader » ; --barricade origine pour celles de la mise en place)
//   tir           --tireur a --cible b [--minute M] [--exposes N] [--cible-abritee] [--cible-en-colonne] [--tireur-en-hauteur] [--fumee] [--mod N] [--vue "comment elle est vue"]
//                 (LA VUE SE LIT SEULE : 500 m de jour, 150 m de nuit, 300 m de nuit sur une troupe qui travaille ou se bat (lumières),
//                  le jour entier si son quartier brûle, moins par pluie ou brouillard ; une cible cachée ou passée sans être vue ne se
//                  vise pas. Hors de vue : refusé, sauf --vue "comment" — un guetteur, une fouille, un feu que l'outil ne voit pas)
//                 (le rempart se lit seul sur les pions : cible au mur −2, tireur au mur +1 ; --cible-abritee reste pour une barricade, --tireur-en-hauteur "<le toit ou la tour>" pour un tireur perché ailleurs qu'au mur : le lieu se nomme)
//   poursuite     --pion <troupe en déroute> --par <chevaliers ou dragon>          (20 % de pertes de plus, chapitre 7)
//   escalade      --pion a --x N --y N [--depuis-minute M] [--heures N] [--pan N]
//                 un PAN DE MUR hors des portes, à l'échelle : la marche par l'extérieur jusqu'au pied, les échelles à dresser,
//                 puis — pan vide (personne sur le rempart à --pan mètres, 100 par défaut) : la troupe est posée SUR le mur, alarme ;
//                 pan tenu : elle reste au pied, et l'outil donne le combat à jouer (--passage escalade)
//                 --moyen sape --pion <sapeurs> : 1d3 + 1 par heure, brèche à la 3e heure de sape ; refusée sous le tir du rempart
//                 sans mantelets (les siens, ou ceux d'un pion ami au pied de la même porte). Bélier et sape à la même porte dans
//                 la même heure : seul le meilleur des deux dés compte (--heure N dit l'heure du tour, 1 par défaut).
//   porte         --porte <nom ou secteur> --moyen belier|haches|sape|dragon|reseau [--pion <id>] [--rempart-defendu [--garnison a,b]] [--guet-ailleurs]
//                 (LE REMPART SE LIT SEUL : l'outil compte les tireurs ennemis postés sur le mur dans le secteur intérieur de
//                  la porte ; aucun = rempart tu, moins de 50 = demi-gêne. Un tir d'appui réussi, un dragon qui supprime ou
//                  intimide les fait taire pour le tour ; des arbalétriers qui rechargent ne comptent pas.
//                  --rempart-defendu [--garnison a,b] ne sert plus qu'à nommer une garnison que l'outil ne voit pas au mur)
//                 [--heures N] bélier ou haches : N frappes, une par heure du tour ; s'arrête quand la porte tombe et dit à quelle heure
//   moral         --pion a [--chef] [--abri] [--dragon-ennemi] [--sans-retraite] [--donjon-perdu] [--quartier-daemon]
//                 [--reddition] [--lieu <passage>] [--mod N] [--voisin <le pion qui fuit sous ses yeux>]
//                 (des mercenaires testent à CHAQUE revers ; raté, ils cessent le combat et attendent l'offre)
//   racheter      --pion <mercenaires qui attendent l'offre> [--par <le trésor>] [--prix N] [--sans-distance]   (chapitre 10)
//   scorpions     --batterie a --dragon b [--vise-batterie] [--surprise] [--fumee]
//   dragon        --dragon a --action supprimer|bruler|intimider|liberer [--cible <id>] [--secteur <id>] [--a-decouvert] [--en-enfilade] [--a-couvert]
//                 [--surprise] [--fumee] [--nuit] [--sans-scorpions "raison"]   (les batteries à portée tirent d'abord)
//   duel          --a a1,a2 --b b1 [--agrippe] [--au-dessus <secteur>]
//                 [--pose]  le camp B est un dragon POSÉ : ses batteries amies à moins de 350 m tirent d'abord sur le camp A,
//                           et le camp A prend +2 de surprise, la première fois seulement et s'il n'est pas gardé
//                 [--garde] le dragon posé a une veille ordonnée : jet de décollage (2d6 + expérience, −2 de nuit, 8+), sinon duel posé sans surprise   [--nuit] [--fumee] [--sans-scorpions "raison"]
//   fuite         --groupe p1,p2 [--par-eau] [--portes-tenues] [--dragon-patrouille] [--garde-royale] [--cerne] [--cache-dans <secteur>]
//                 [--sur-le-chemin <pion>] une troupe adverse EN ÉTAT tient ou guette un LIEU de la route (le lieu traversé, pas seulement le quartier) : −1, et sur un échec net le groupe est PRIS PAR elle
//   sortir        --pions a,b [--par "le bord nord"] [--raison "…"] [--force "pourquoi tu passes outre"]
//                 le pion QUITTE LA CARTE pour de bon (outils/sortie.mjs) : il faut être dans un quartier de bord (campagne, eau), sans
//                 ennemi au contact ; un dragon en vol sort de partout ; les passagers suivent leur navire. Rangé dans verite.sortis.
//   poser         --pion a [--secteur <id>] [--x N --y N] [--posture "…"] [--etat "…"] [--lieu "…"] [--a-bord-de <id>|aucun] [--statut "…"]
//                 [--pour-les-siens "ce que son camp croit" | --pour-les-siens rien] [--tir-reserve dragons|aucun]
//                 [--servie-par noirs|verts|aucun]  une batterie PRISE que le preneur sert : elle tire pour lui (scorpions, duel, vols)
//                 PLUSIEURS PIONS EN UN APPEL : --lot <fichier.json>, ou --lot '[{"pion":"a","secteur":"s","x":1,"y":2,"posture":"…"}, …]'
//                 (les mêmes clés que les options, sans les tirets : pion, secteur, x, y, posture, etat, lieu, statut, a-bord-de, pour-les-siens, tir-reserve ;
//                 une option donnée sur la ligne de commande, --posture par exemple, vaut pour tous ceux du lot qui ne la disent pas)
//   ranger        --bataille <id> | --pions a,b,c   --x N --y N   [--formation ligne|colonne|assaut|defense]
//                 [--face-x N --face-y N]  le point VERS LEQUEL la bataille fait face (une porte, l'ennemi)
//                 [--secteur <id>] [--posture "…"] [--lieu "…"]
//                 chaque troupe reçoit SA place autour du point, selon son type : deux troupes ne se chevauchent jamais
//   marquer       --pion a --sommee | --enfermee | --libre                  (ce que les comptes d'aube doivent savoir)
//   apaiser       --secteur s1,s2                                           (ravitaillé ou apaisé : la colère ne monte pas à l'aube)
//   faveur        --secteur s1,s2 --camp noirs|verts [--raison "…"]        (un geste pour les habitants : feu éteint, grain, quartier
//                 protégé — livret, chapitre 12 : la colère contre ce camp baisse de 1 ; à zéro, elle monte de 1 contre l'autre camp)
//   debusquer     --pion <chercheurs> [--ecoute] [--cible <id>] [--nuit]      (chercher une troupe tapie à 150 m : fouille du tour entier 9+, ou écoute 10+ ; trouvée, elle est vue ce tour)
//   combat-issue  --passage <secteur>:<type> --effet B|P|P+|R|E [--tour N] [--crans 0..2] [--attaquant noirs|verts]  l'issue d'un combat réglé à la main
//   furtif        --pion <caché> --contre <troupe ennemie> --pour passer|sortir [--torches] [--fouille] [--pres] [--nuit|--jour]
//                 (la troupe CACHÉE qui bouge à portée de l'ennemi : 2d6, 8+ ; +2 nuit, +1 discret, −1 par centaine, −2 fouille ou torches à 50 m ;
//                 raté : perd sa cache, l'adversaire a l'initiative ; raté de 4 : surprise. Rester tapi ne jette rien : voir debusquer)
//   precher       --pion <septons> --sens attiser|apaiser [--contre noirs|verts]   (septons et prêcheurs, dans le quartier habité où ils
//                 se tiennent, hors du combat : 1d3 de colère en plus contre l'autre camp, ou en moins ; une fois par tour et par pion ;
//                 ce n'est PAS le geste de faveur du quartier, les deux se cumulent)
//   barricader    --pion a --lieu "clé du passage" [--heures N]             (100 hommes ou des maçons ; 1 heure avec maçons, 2 sans ; jamais au contact)
//   fin-de-tour   [--heures N] [--regler-jour J --regler-heure H] [--sans-aube "raison"] [--terrain-lache "clé1,clé2"]
//                 [--repos a,b] [--sans-repos-auto] [--avec-combat] [--feu-combattu s1,s2] [--sans-feu-auto] [--sans-tenue-auto] [--pluie]
//                 [--date J/M | --date <saison>] pose la météo (chapitre 14 quater)   [--sans-meteo] ne la fait pas avancer ce tour
//   naviguer      --pion <navire> --vers <secteur> | --x N --y N [--heures N] [--aller]   (la route selon le vent : polaire, chapitre 7 bis)
//   score         [--rhaenyra-perdue] [--daemon-perdu] [--vhagar-maitre] [--dreamfyre-prise] [--tresor-perdu] [--reduit-brule]
//   repli         --pion a [--lieu <secteur où elle va>] [--nuit] [--attaque-par <secteur d'où vient l'assaut>] [--force "raison"]
//                 une troupe TOURNÉE (toutes ses issues par terre tenues par l'ennemi, livret chapitre 10) qui veut partir : 2d6,
//                 +1 de nuit, +1 amie en ordre à 200 m, −1 ébranlée ; 7+ elle passe (−10 %, posée à --lieu ou là où l'ennemi
//                 est le moins nombreux), sinon elle reste, ENCERCLÉE. Non tournée : refusé (un repli ordinaire est un ordre).

import { ESSAI, lireLignes, arguments_, liste, nombre, charger, fiche, pion, secteurCarte, voisins, etatSecteur, jet, dire, changer, ensuite, conclure } from './moteur.mjs';
import { monterContre, faveurPour, direColere } from './colere.mjs';
import { domine as domineQuartier } from './vivres.mjs';
import { lirePlan, posteDehors, posteFour, FOUR_PCT, enceintesCloses, trouverLieu, pointLieu } from './lieux-chateau.mjs';
const ENCEINTES_FEU = (() => { try { return enceintesCloses(); } catch { return ['donjon-rouge']; } })();
import { momentDe, avancer, comptesDuMoment, tirScorpions, scorpionsAvant, PORTEE_SCORPIONS, campEngin, enginMuet, dernierePasse, HEURES_DE_JOUR } from './auto.mjs';
import * as M from './meteo.mjs';
import * as ALARME from './alarme.mjs';
import { placer, faceVers, FORMATIONS } from '../page/formation.js';
import { lireOuNul, RACINE } from './moteur.mjs';
import { issueAuSiege, issuePour, LIBELLE_POINTS } from './issue.mjs';
import fs from 'node:fs';
import { lireReglages as reglagesRemparts, surRempart, piedDuMur, murDeLaVille, dansLesMurs, coupRetenu } from './remparts.mjs';
import { vuDenHaut } from './dragon-vu.mjs';
import { familleDe as familleDeType } from './horloge-rencontres.mjs';
import { POSTURE as POSTURE_ARRIVEE } from './horloge-suit.mjs';
import path from 'node:path';
import * as SORTIE from './sortie.mjs';
import { ecrire as ecrireFichier } from './moteur.mjs';
import { etatDeTournee, modsDePercee, payerLaPercee, ouPercer, PERCEE, direMods } from './encerclement.mjs';
import { vueSur } from './vue-du-moment.mjs';
import { tenant as tenantSeptuaire, regles as reglesSeptuaire, dansLeSeptuaire, sacrilege as sacrilegeSeptuaire } from './septuaire.mjs';
import { compterHeureEffort, clePassage } from './horloge-combat.mjs';

const a = arguments_();
const commande = a._[0];
const signe = (n) => (n > 0 ? `+${n}` : `${n}`);
const pct = (n, p) => Math.round((n * p) / 100);
const camp = (p) => p.camp;
const pertesCumulees = (p) => (p.effectif_depart ? 100 * (1 - p.effectif / p.effectif_depart) : 0);
// La moitié des pertes sont des morts (chapitre 7) : le reste est hors de combat. On tient le compte sur le pion.
const morts = (p, perte) => { const m = Math.round(perte / 2); if (m) p.morts = (p.morts || 0) + m; return m; };
// Un pion qui a monté une barricade ce tour n'a rien fait d'autre (chapitre 8).
const libreCeTour = (j, p, quoi) => { if (p.occupe_au_tour === j.tour) throw new Error(`${p.nom} a passé ce tour à monter une barricade : il ne peut pas ${quoi}.`); };
const cleProche = (x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
const moyenne = (xs, poids) => { const s = poids.reduce((x, y) => x + y, 0) || 1; return xs.reduce((t, x, i) => t + x * poids[i], 0) / s; };
function migrerCombatLibelle(j, cle, attaquants = null, defenseurs = null, campAttaquant = null) {
  if (j.verite.combats?.[cle] || !cle.includes(':')) return j.verite.combats?.[cle] || null;
  const secteur = cle.slice(0, cle.lastIndexOf(':'));
  const normaliser = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const nomSecteur = normaliser(secteurCarte(j, secteur)?.nom || secteur);
  const recoupe = (a, b) => Array.isArray(a) && Array.isArray(b) && a.some((id) => b.includes(id));
  const anciens = Object.entries(j.verite.combats || {}).filter(([k, x]) => !x.secteur && !x.passage && !Number.isFinite(x.quarts)
    && Array.isArray(x.attaquants) && Array.isArray(x.defenseurs) && normaliser(x.nom || k).includes(nomSecteur)
    && (!campAttaquant || x.attaquant === campAttaquant)
    && (!attaquants || recoupe(x.attaquants, attaquants)) && (!defenseurs || recoupe(x.defenseurs, defenseurs)));
  if (anciens.length !== 1) return null;
  const c = anciens[0][1];
  c.quarts = Number.isFinite(c.quarts) ? c.quarts : (Number(c.crans) || 0) * 4;
  c.crans = Math.floor(c.quarts / 4); c.secteur = secteur; c.passage = cle.slice(cle.lastIndexOf(':') + 1);
  j.verite.combats[cle] = c; delete j.verite.combats[anciens[0][0]];
  return c;
}

// La colère monte de n contre un camp — moins ce que sa réserve de vivres (atout : colere_epargnee) lui épargne.
// Le compte est signé (outils/colere.mjs) : ce qui fâche contre un camp retire d'abord à la colère contre l'autre.
function monterColere(s, n, contre) { return monterContre(s, n, contre); }

// ------------------------------------------------------------------ chapitre 11 : mettre le feu
function mettreFeu(j, id, niveau, contre, { explosion = true, par = contre } = {}) {
  const s = etatSecteur(j, id);
  if (niveau <= s.feu) return;
  // « feu_par » : le camp qui a allumé (les Noirs priment) — au score, seul le feu des Noirs coûte (voir score)
  if (par === 'noirs' || par === 'verts') s.feu_par = s.feu_par === 'noirs' ? 'noirs' : par;
  for (let n = s.feu + 1; n <= niveau; n++) {
    monterColere(s, [1, 1, 2][n - 1], contre);
    if (n === 3) for (const v of voisins(j, id)) { const sv = j.verite.secteurs[v.autre]; if (sv && secteurCarte(j, v.autre)?.nature !== 'eau') monterColere(sv, 1, contre); }
  }
  s.feu = niveau; s.a_brule = true;
  changer(j, `secteur ${id} : feu niveau ${niveau}, ${direColere(s)}`);
  if (ALARME.feuDonneAlarme(secteurCarte(j, id))) alarme(j, 'un feu dans les murs');
  if (explosion && id === 'guilde' && niveau >= 2) {
    const d = jet(j, '1d6', 0, 'la Guilde des Alchimistes brûle : explosion sur 5+');
    if (d.total >= 5) {
      dire(j, '  EXPLOSION de la Guilde : niveau 3 ici, niveau 2 chez tous les voisins.');
      mettreFeu(j, id, 3, contre, { explosion: false });
      for (const v of voisins(j, id)) if (secteurCarte(j, v.autre)?.nature !== 'eau') mettreFeu(j, v.autre, 2, contre, { explosion: false });
    }
  }
}
function alarme(j, raison) {
  if (!ALARME.donnerAlarme(j.verite, j.tour)) return;
  changer(j, `ALARME au château (${raison}), tour ${j.tour}`);
}
function blesser(j, d, n) {
  d.blessures = (d.blessures || 0) + n;
  d.endurance_max = Math.max(0, (d.endurance_max ?? d.endurance) - n);
  d.endurance = Math.min(d.endurance, d.endurance_max);
  d.feu = Math.max(0, (d.feu || 0) - n);
  changer(j, `${d.nom} : ${n} blessure(s) → ${d.blessures} sur une taille de ${d.taille} ; feu ${d.feu}, endurance ${d.endurance}/${d.endurance_max}`);
  if (d.blessures >= d.taille) { d.etat = 'abattu'; changer(j, `${d.nom} : ABATTU (ou en fuite sans retour, à ton choix selon l'endroit)`); }
}
function actionLourde(j, d) {
  if ((d.endurance ?? 0) <= 0) throw new Error(`${d.nom} n'a plus d'endurance : il doit se poser et se reposer deux tours.`);
  d.endurance -= 1;
  changer(j, `${d.nom} : endurance ${d.endurance}/${d.endurance_max}${d.endurance === 0 ? ' — doit se poser et se reposer deux tours' : ''}`);
}

// ------------------------------------------------------------------ chapitre 7 : le combat
const CAPACITE = { ruelle: 70, rue: 140, porte: 120, pont: 120, artere: 290, quai: 290, breche: 190, ouvert: Infinity };
const COLONNES = ['1:2', '1:1', '3:2', '2:1', '3:1', '4:1'];
const TABLE = [ // [pertes att %, pertes déf %, effet] par colonne
  [[20, 2, 'R'], [15, 3, 'R'], [15, 4, 'R'], [12, 5, 'R'], [10, 5, 'B'], [8, 6, 'B']],      // 2 ou moins
  [[15, 3, 'R'], [12, 4, 'R'], [12, 5, 'B'], [10, 6, 'B'], [8, 8, 'B'], [6, 10, 'P']],      // 3–4
  [[12, 4, 'R'], [10, 5, 'B'], [10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P']],      // 5–6
  [[10, 5, 'B'], [10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P'], [4, 15, 'P+']],     // 7
  [[10, 6, 'B'], [8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P'], [4, 15, 'P+'], [3, 18, 'P+']],    // 8–9
  [[8, 8, 'P'], [6, 10, 'P'], [5, 12, 'P+'], [4, 15, 'P+'], [3, 18, 'E'], [2, 20, 'E']],    // 10–11
  [[6, 10, 'P'], [5, 12, 'P+'], [4, 15, 'P+'], [3, 18, 'E'], [2, 20, 'E'], [2, 25, 'E']],   // 12 ou plus
];
// Réglages du 6 décembre (après la première partie) : la table donne les pertes d'origine, on les double à la lecture ;
// les malus cumulés de l'attaquant ne descendent pas sous −4.
// Réglages successifs : +20 % le 8 décembre, +20 % le 10, puis +20 % supplémentaires le 11.
// Le facteur cumulé des combats passe de 2,88 à 3,456 ; arrondi au dixième à la lecture.
const FACTEUR_PERTES = 3.456, FACTEUR_TIRS = 1.44, PLANCHER_MALUS = -4;
const dixieme = (x) => Math.round(x * 10) / 10;
const ligneTable = (t) => (t <= 2 ? 0 : t <= 4 ? 1 : t <= 6 ? 2 : t === 7 ? 3 : t <= 9 ? 4 : t <= 11 ? 5 : 6);
const EFFET = { R: 'Repoussé', B: 'Bloqué', P: 'Progression', 'P+': 'Percée', E: 'Enfoncé' };

function repartir(pions, total) { // les engagés, au prorata des effectifs
  const somme = pions.reduce((s, p) => s + p.effectif, 0) || 1;
  return pions.map((p) => Math.min(p.effectif, Math.round((total * p.effectif) / somme)));
}
function combat(j) {
  const att = liste(a.attaquants).map((id) => pion(j, id));
  const def = liste(a.defenseurs).map((id) => pion(j, id));
  const passage = a.passage;
  if (!att.length || !def.length || !(passage in CAPACITE || passage === 'escalade')) throw new Error('Il faut --attaquants, --defenseurs et --passage (ruelle, rue, porte, pont, artere, quai, breche, escalade, ouvert).');
  const campsAtt = new Set(att.map(camp)), campsDef = new Set(def.map(camp));
  if (campsAtt.size !== 1 || campsDef.size !== 1 || campsAtt.has(undefined) || campsDef.has(undefined) || [...campsAtt].some((c) => campsDef.has(c)))
    throw new Error(`Combat refusé avant tout jet : attaquants (${[...campsAtt].join(', ')}) et défenseurs (${[...campsDef].join(', ')}) doivent former deux camps distincts et homogènes.`);
  att.forEach((p) => libreCeTour(j, p, 'attaquer'));
  // la barricade doit exister : montée par « barricader », ou présente à la mise en place (--barricade origine)
  if (a.barricade && a.barricade !== 'origine') {
    const cleB = cleProche(a.lieu || `${a.secteur || def[0].secteur}:${passage}`);
    const kB = Object.keys(j.verite.barricades || {}).find((k) => cleProche(k) === cleB), bB = kB ? j.verite.barricades[kB] : null;
    if (bB?.etat === 'commencee') throw new Error(`La barricade de « ${kB} » n'est que commencée (${bB.heures} heure sur ${bB.heures_dues}) : elle ne compte pas au combat.`);
    if (bB?.secteur && !def.some((q) => q.secteur === bB.secteur)) throw new Error(`La barricade de « ${kB} » n'est tenue par aucun des défenseurs (elle est dans ${bB.secteur}) : non gardée, elle ne compte pas — l'ennemi la franchit en un quart d'heure.`);
    if (!kB)
      throw new Error(`Aucune barricade enregistrée à « ${a.lieu || cleB} »${Object.keys(j.verite.barricades || {}).length ? ' (enregistrées : ' + Object.keys(j.verite.barricades).join(' ; ') + ')' : ''}. Elle se monte avec « barricader » un tour avant ; si elle date de la mise en place : --barricade origine.`);
  }
  const fa = att.map((p) => fiche(j, p)), fd = def.map((p) => fiche(j, p));
  const presA = att.reduce((s, p) => s + p.effectif, 0), presD = def.reduce((s, p) => s + p.effectif, 0);
  const fatigueAvant = new Map([...att, ...def].map((p) => [p.id, p.fatigue || 0]));
  let capA, capD;
  if (passage === 'escalade') {
    const echelles = att.filter((p) => (p.equipements || []).includes('échelles')).length;
    if (!echelles) throw new Error("Escalade impossible : aucun des attaquants ne porte d'échelles.");
    for (const p of att) p.escalade_au_tour = j.tour;      // un fait que l'ennemi voit (outils/posture-vue.mjs) ; effacé par la fin du tour suivant
    capA = (reglagesRemparts().escalade_front ?? 200) * echelles; capD = 300;
  } else capA = capD = CAPACITE[passage];
  const engA = repartir(att, Math.min(presA, capA)), engD = repartir(def, Math.min(presD, capD));
  const totA = engA.reduce((x, y) => x + y, 0), totD = engD.reduce((x, y) => x + y, 0);
  const valA = engA.reduce((s, e, i) => s + e * (fa[i].melee || 1), 0), valD = engD.reduce((s, e, i) => s + e * (fd[i].melee || 1), 0);
  const rapport = valA / (valD || 1);
  dire(j, `COMBAT — ${att.map((p) => p.nom).join(' + ')} contre ${def.map((p) => p.nom).join(' + ')}, par ${passage}${a.lieu ? ' (' + a.lieu + ')' : ''}`);
  dire(j, `  présents ${presA} contre ${presD} ; engagés ${totA} contre ${totD} ; valeur ${valA} contre ${valD} ; rapport ${rapport.toFixed(2)}`);

  // les modificateurs
  const mods = [];
  const m = (n, pourquoi) => { if (n) mods.push([n, pourquoi]); };
  if (passage === 'escalade') m(reglagesRemparts().escalade_mod ?? -2,'défenseur sur un rempart attaqué à l\'échelle');
  if (passage === 'porte') m(-2, 'défenseur dans une porte');
  if (a.barricade) m(-2, 'défenseur derrière une barricade');
  if (a.montee) m(-1, 'attaque en montée');
  if (a['depuis-bateau']) m(-1, 'attaque depuis un bateau');
  const q = Math.round(moyenne(fa.map((f) => f.qualite || 3), engA) - moyenne(fd.map((f) => f.qualite || 3), engD));
  m(q, `qualité (${signe(q)} point d'écart)`);
  if (a['chef-att']) m(1, 'chef nommé à l\'avant, attaquant');
  if (a['chef-def']) m(-1, 'chef nommé à l\'avant, défenseur');
  const releveA = presA >= 2 * totA, releveD = presD >= 2 * totD;
  if (releveA && !releveD) m(1, 'relève : l\'attaquant a deux fois plus d\'hommes que d\'engagés');
  if (releveD && !releveA) m(-1, 'relève : le défenseur a deux fois plus d\'hommes que d\'engagés');
  if (a['appui-tir']) m(1, 'tir d\'appui réussi ce tour');
  if (a['gene-par-tir']) m(-1, 'attaquant gêné par un tir reçu ce tour');
  if (a['dragon-brule']) m(2, 'dragon ami qui a brûlé ou supprimé le défenseur lui-même');
  if (a['dragon-intimide']) m(1, 'dragon ami qui intimide');
  if (a.flanc) m(2, 'attaque de flanc, de dos, ou surprise');
  if (att.some((p) => (p.fatigue || 0) >= 3)) m(-1, 'attaquant fatigué (3 ou plus)');
  if (def.some((p) => (p.fatigue || 0) >= 3)) m(1, 'défenseur fatigué (3 ou plus)');
  const prot = moyenne(fa.map((f) => f.protection || 0), engA) - moyenne(fd.map((f) => f.protection || 0), engD);
  if (prot >= 2) m(1, 'attaquant mieux protégé'); else if (prot <= -2) m(-1, 'défenseur mieux protégé');
  if (['ruelle', 'rue', 'artere'].includes(passage)) {
    if (def.some((p) => p.type === 'manteaux-d-or')) m(-1, 'manteaux d\'or dans leurs rues (défenseur)');
    if (att.some((p) => p.type === 'manteaux-d-or')) m(1, 'manteaux d\'or dans leurs rues (attaquant)');
  }
  m(nombre(a.mod), 'modificateur donné par le MJ');
  const brut = mods.reduce((s, x) => s + x[0], 0);
  const mod = Math.max(PLANCHER_MALUS, brut);   // sans plafond vers le haut ; plancher à −4 vers le bas
  for (const [n, pourquoi] of mods) dire(j, `  ${signe(n)}  ${pourquoi}`);
  dire(j, `  modificateur total ${signe(mod)}${brut < mod ? ` (somme ${signe(brut)}, ramenée au plancher de ${PLANCHER_MALUS})` : ''}`);

  let pa, pd, effet, d = null;
  if (rapport < 0.4) { [pa, pd, effet] = [dixieme(20 * FACTEUR_PERTES), dixieme(2 * FACTEUR_PERTES), 'R']; dire(j, '  rapport sous 0,4 : échec d\'office, sans jet'); }
  else {
    const col = rapport < 0.8 ? 0 : rapport < 1.25 ? 1 : rapport < 1.75 ? 2 : rapport < 2.5 ? 3 : rapport < 3.5 ? 4 : 5;
    d = jet(j, '2d6', mod, `combat ${a.lieu || passage}, colonne ${COLONNES[col]}`);
    [pa, pd, effet] = TABLE[ligneTable(d.total)][col];
    pa = dixieme(pa * FACTEUR_PERTES); pd = dixieme(pd * FACTEUR_PERTES);
    dire(j, `  colonne ${COLONNES[col]}, total ${d.total} → pertes ${pa} % / ${pd} % des engagés, effet ${effet} (${EFFET[effet]})`);
  }

  // pertes et fatigue
  const appliquer = (pions, eng, p, cote) => pions.forEach((x, i) => {
    const perte = Math.min(x.effectif, pct(eng[i], p));
    x.effectif -= perte;
    const tues = morts(x, perte);
    changer(j, `${x.nom} : −${perte} hommes, dont ${tues} morts → ${x.effectif} (${Math.round(pertesCumulees(x))} % de pertes depuis le départ)`);
  });
  appliquer(att, engA, pa, 'att'); appliquer(def, engD, pd, 'def');

  // crans, moral
  const secteurCombat = a.secteur || def[0].secteur;
  const cle = clePassage(secteurCombat, passage);
  let c = migrerCombatLibelle(j, cle, att.map((p) => p.id), def.map((p) => p.id), camp(att[0]));
  c ||= { crans: 0, quarts: 0, attaquant: camp(att[0]) };
  c.quarts = Number.isFinite(c.quarts) ? c.quarts : (Number(c.crans) || 0) * 4;
  c.manches = Number.isFinite(c.manches) ? c.manches : 0;
  c.heure = Number.isFinite(c.heure) ? c.heure : 1;
  c.passage = passage;
  if (!c.effort || !Object.keys(c.effort).length) c.effort = Object.fromEntries([...att, ...def].map((p) => [p.id, { quarts: c.manches % 4, heures: Math.floor(c.manches / 4) }]));
  // La résolution manuelle compte une heure dans le même compteur par unité que les manches de l'horloge.
  // Le marqueur combat_arbitre_au_tour empêche ensuite l'horloge de rejouer cette période.
  compterHeureEffort(c, att, def, engA, engD);
  c.manches += 4;
  for (const p of [...att, ...def]) changer(j, `${p.nom} : fatigue ${fatigueAvant.get(p.id)} → ${p.fatigue || 0} ; effort de combat cumulé ${p.effort_combat?.heures || 0} h${p.effort_combat?.quarts ? ` + ${p.effort_combat.quarts} quarts` : ''}`);
  c.secteur = secteurCombat;
  if (a.lieu) c.nom = a.lieu;
  c.tour = j.tour;
  c.dernier_effet = effet;      // l'issue de cette heure : l'horloge la lit à la reprise (outils/horloge-rencontres.mjs, repriseDuCombat)
  // la trace que lit l'horloge à la reprise : ces troupes se sont battues cette heure par la main de l'arbitre, elle ne
  // rejoue pas leur mêlée (outils/horloge-resout.mjs), et elle les sait engagées l'une contre l'autre (outils/horloge.mjs)
  for (const p of [...att, ...def]) p.combat_arbitre_au_tour = j.tour;
  c.attaquants = att.map((p) => p.id); c.defenseurs = def.map((p) => p.id);
  const dus = [];
  if (effet === 'R') { c.quarts = Math.max(0, c.quarts - 4); att.forEach((p) => dus.push([p, 0, 'repoussé'])); }
  if (effet === 'P') { c.quarts += 4; def.forEach((p) => { if (pertesCumulees(p) > (fiche(j, p).rupture_pct || 30) / 2) dus.push([p, 0, 'cède du terrain, pertes au-delà de la moitié du seuil']); }); }
  if (effet === 'P+') { c.quarts += 8; def.forEach((p) => dus.push([p, -2, 'percée subie'])); }
  c.crans = Math.floor(c.quarts / 4);
  if (effet === 'E') {
    def.forEach((p) => { p.etat = 'en déroute'; p.moral = Math.max(0, p.moral - 3); changer(j, `${p.nom} : EN DÉROUTE, moral ${p.moral}`); });
    delete j.verite.combats[cle];
    ensuite(j, `le défenseur fuit vers son issue : replace-le (poser --pion … --secteur …) ; sans issue, il se rend. L'attaquant tient le passage.`);
    def.forEach((p) => ensuite(j, `si des chevaliers ou un dragon poursuivent ${p.nom} : node outils/resoudre.mjs poursuite --pion ${p.id} --par <le poursuivant>  (20 % de pertes de plus)`));
  } else if (c.quarts >= 12) {
    delete j.verite.combats[cle];
    changer(j, `passage « ${cle} » : troisième cran, le défenseur est CHASSÉ`);
    ensuite(j, `le défenseur se replie en ordre dans un secteur voisin de son choix, l'attaquant entre : replace-les (poser …).`);
  } else {
    j.verite.combats[cle] = c;
    changer(j, `passage « ${cle} » : ${c.crans} cran(s) sur 3 pour les ${c.attaquant}`);
  }
  for (const [p, mm, pourquoi] of dus) ensuite(j, `test de moral dû — ${p.nom} (${pourquoi}) : node outils/resoudre.mjs moral --pion ${p.id}${mm ? ' --mod ' + mm : ''}${effet !== 'R' ? ' --lieu "' + cle + '"' : ''}  (+ --chef, --abri… selon le cas)`);

  // le peuple, les chefs
  const sid = a.secteur || def[0].secteur;
  if (['ruelle', 'rue', 'artere'].includes(passage) && secteurCarte(j, sid)?.dedans) {
    const s = etatSecteur(j, sid);
    // l'assaillant qui DOMINE déjà le quartier (seul, ou à quatre contre un) n'y livre pas une bataille de rue : il en chasse un reste
    if (domineQuartier(j.verite, sid) === camp(att[0])) changer(j, `secteur ${sid} : combat de rue contre un reste d'ennemi, les ${camp(att[0])} dominent le quartier — la colère ne monte pas (${direColere(s)})`);
    // une foule qui attaque (camp « peuple ») : la colère monte contre ceux qui l'ont reçue, jamais contre le peuple (livret, depuis le tour 48)
    else { const contre = camp(att[0]) === 'peuple' ? camp(def[0]) : camp(att[0]); monterColere(s, 1, contre); changer(j, `secteur ${sid} : combat de rue${contre !== camp(att[0]) ? `, lancé par une foule — contre les ${contre}` : ''}, ${direColere(s)}`); }
  }
  // SACRILÈGE : on s'est battu dans l'enclos du vieux septuaire (outils/septuaire.mjs)
  try {
    if ([...att, ...def].some((p) => dansLeSeptuaire(p))) {
      const x = sacrilegeSeptuaire(j.verite, camp(att[0]), { tour: j.tour, raison: 'combat dans le vieux septuaire', cle: `combat|${j.tour}|${att.map((p) => p.id).join(',')}` });
      if (x) changer(j, `SACRILÈGE : on s'est battu dans le vieux septuaire — colère +${x.colere} contre les ${x.camp} dans ${x.quartiers} quartiers dans les murs`);
    }
  } catch { /* pas de plan du septuaire */ }
  if (d?.double && d.naturel === 2 && a['chef-att']) sortDuChef(j, 'de l\'attaquant');
  if (d?.double && d.naturel === 12 && a['chef-def']) sortDuChef(j, 'du défenseur');
}
function sortDuChef(j, qui) {
  const d = jet(j, '1d6', 0, `le chef ${qui} est touché : 1–2 tué, 3–4 blessé hors de combat, 5–6 égratigné`);
  dire(j, `  CHEF ${qui} : ${d.total <= 2 ? 'TUÉ' : d.total <= 4 ? 'blessé et hors de combat' : 'égratigné'}`);
  if (d.total <= 4) ensuite(j, `chef ${qui} perdu : test de moral pour sa troupe, et note-le dans la vérité.`);
}

// ------------------------------------------------------------------ chapitre 6 : le tir
// QUI TRAVAILLE AU PIED D'UN MUR (chapitre 8) : des sapeurs qui sapent, une troupe qui sert le bélier. Ils ne se couvrent
// pas en travaillant : le tir les prend à +2, sauf s'ils portent des mantelets (`equipements`), et ils ne sont jamais
// « abrités ». Le moteur le lit sur le pion : l'arbitre n'a pas à s'en souvenir.
const aLOuvrage = (c) => {
  const post = c.posture || '';
  if (c.type === 'sapeurs' && /\bsap(e|ent|ant|er)\b|\bmin(e|ent|ant|er)\b/i.test(post)) return 'elle sape au pied du mur';
  if (/b[ée]lier/i.test(post) && !/sans b[ée]lier|attend/i.test(post)) return 'elle sert le bélier au pied de la porte';
  return null;
};
const aDesMantelets = (c) => (c.equipements || []).some((e) => /mantelet/i.test(String(e)));
// LES MANTELETS PARTAGÉS (chapitre 8) : une troupe au pied d'un mur est couverte par les siens, ou par ceux d'un pion ami
// du même secteur qui travaille au même ouvrage ou se tient à 100 m au plus. La même règle pour la sape et pour le tir,
// ici comme dans l'horloge (outils/horloge-resout.mjs, battre). Rend le pion qui couvre, ou null.
const sousMantelets = (j, c) => aDesMantelets(c) ? c : j.verite.pions.find((q) => q.id !== c.id && q.camp === c.camp && q.effectif > 0 && q.secteur === c.secteur && aDesMantelets(q) && (aLOuvrage(q) || (Number.isFinite(q.x) && Number.isFinite(c.x) && Math.hypot(q.x - c.x, q.y - c.y) <= 100))) || null;
// QUI EST SUR UN REMPART (chapitre 6 : cible sur un rempart −2, tireur sur un rempart +1 ; entre deux remparts, rien).
// Le moteur le lit sur le pion, comme l'horloge (outils/horloge-resout.mjs) : sa place au mur (outils/remparts.mjs), sa
// marque `sur_rempart`, ou sa posture. Sans cela, un arbitre qui oubliait --cible-abritee faisait perdre aux défenseurs
// derrière leurs créneaux trois fois plus qu'aux assaillants au pied du mur.
const estSurRempart = (p) => {
  if (!p || p.a_bord_de || p.en_marche || /d[ée]route|rendu/i.test(p.etat || '')) return false;
  // LA POSITION DÉCIDE. Une troupe qui a une place (x, y) ou des postes au château est sur le rempart si le tracé le dit, et
  // seulement alors : la marque `sur_rempart` ne se rafraîchit qu'au suivi de l'horloge, et une troupe déplacée à la main
  // (poser) la gardait, d'où un +1 de tireur sur un rempart derrière une barricade. Marque et posture : pour une troupe sans place.
  const placee = (Number.isFinite(p.x) && Number.isFinite(p.y)) || (Array.isArray(p.postes) && p.postes.length > 0);
  try { const oui = surRempart(p, { R: reglagesRemparts() }); if (oui || placee) return oui; } catch { /* pas de tracé du mur : on lit le pion */ }
  return p.sur_rempart === true || /sur (le|un|les) remparts?|au(x)? cr[ée]neaux?|sur (le|la) (parapet|courtine|chemin de ronde)|tient le rempart/i.test(p.posture || '');
};
// LE REMPART QU'ON FAIT TAIRE. Une garnison ne tire pas sur qui travaille au pied du mur quand, ce tour, un dragon l'a
// supprimée (`supprime_au_tour`), une passe d'intimidation lui a fait baisser la tête (`tete_baissee_au_tour`), ou un
// tir d'appui l'a touchée (`gene_par_tir_au_tour`). `porte --rempart-defendu` compte les tireurs qui restent.
const SEUIL_REMPART_GARNI = 50;      // en dessous de 50 tireurs valides, le rempart ne gêne le bélier qu'à moitié
const teteBaissee = (p, tour) => p.supprime_au_tour === tour ? 'supprimée par un dragon' : p.tete_baissee_au_tour === tour ? 'tête baissée sous le dragon' : p.gene_par_tir_au_tour === tour ? 'clouée par le tir d\'appui' : null;
// QUI RECHARGE. Les arbalétriers tirent un tour sur deux (chapitre 6) : `tir` note le tour du tir (`a_tire_au_tour`), et
// le tour suivant ils ne comptent pas parmi les tireurs du rempart. La note `recharge` de l'arbitre vaut aussi.
// UNE HEURE SUR DEUX, pas un tour sur deux : après un tour de deux heures ou plus, la recharge est faite dans le tour même.
const heuresDuTour = () => { const e = lireOuNul('partie.json')?.echelles?.ville; return e?.phase === 'assaut' ? Math.max(1, Math.floor(Number(e.duree_tour_heures) || 1)) : 1; };
const dureeDuTourEnHeures = () => heuresDuTour();      // pour finDeTour, où « heuresDuTour » est le nom d'une variable locale
const rechargeEncore = (p, tour) => /arbal/i.test(p.type || '') && p.a_tire_au_tour === tour - 1 && (p.a_tire_heures || 1) <= 1;
const minuteAbsolueDuMoment = (v) => Number.isFinite(v?.horloge?.jour) && Number.isFinite(v?.horloge?.heure)
  ? (v.horloge.jour - 1) * 24 * 60 + (v.horloge.heure - 1) * 60
  : null;
const enRecharge = (p, tour) => !!p.recharge || /recharg/i.test(p.posture || '') || rechargeEncore(p, tour);
function tir(j) {
  const t = pion(j, a.tireur), c = pion(j, a.cible), ft = fiche(j, t), fc = fiche(j, c);
  libreCeTour(j, t, 'tirer');
  if (t.camp && c.camp === t.camp) throw new Error(`Tir refusé avant tout jet : ${t.nom} et ${c.nom} appartiennent tous deux aux ${t.camp}.`);
  const force = ft.tir?.force || 0;
  if (!force) throw new Error(`${t.nom} n'a pas d'arme de tir.`);
  // LA DISTANCE, mesurée sur les pions : « à toi de vérifier » ne suffisait pas. Les troupes à postes (enceinte close) se
  // mesurent de poste à poste : pas ici.
  const distance = [t, c].every((q) => Number.isFinite(q.x) && Number.isFinite(q.y) && !(q.postes || []).length) ? Math.round(Math.hypot(t.x - c.x, t.y - c.y)) : null;
  if (distance !== null && ft.tir?.portee_m && distance > ft.tir.portee_m + 40 && !a['distance-verifiee'])
    throw new Error(`${t.nom} est à ${distance} m de ${c.nom}, pour une portée de ${ft.tir.portee_m} m : hors de portée, pas de tir. Si l'une des deux a bougé pendant ce tour et que le tir part d'ailleurs, pose-la d'abord ou ajoute --distance-verifiee.`);
  // LA VUE (chapitre 6) : on ne tire que sur ce qu'on voit, à l'heure qu'il est (outils/vue-du-moment.mjs, comme l'horloge)
  {
    const nuit = !!j.verite.horloge && j.verite.horloge.heure > HEURES_DE_JOUR;
    let fv = 1; try { fv = M.effetsDe(M.tempsA(j.verite)).vue || 1; } catch { fv = 1; }
    const V = vueSur(c, { verite: j.verite, tour: j.tour, nuit, facteur: fv });
    const cachee = c.cache && !c.engage ? `${c.nom} est cachée` : c.furtif_au_tour === j.tour && c.furtif_contre === t.camp && !c.engage ? `${c.nom} est passée sans être vue des ${t.camp} ce tour` : null;
    const loin = distance !== null && distance > V.m + 40 ? `${distance} m, et l'on ne voit qu'à ${V.m} m (${V.pourquoi})` : null;
    if ((cachee || loin) && typeof a.vue !== 'string') throw new Error(`${t.nom} ne voit pas ${c.nom} : ${cachee || loin}. On ne tire pas sur ce qu'on ne voit pas. Si elle est vue autrement (un guetteur, une fouille, un feu que l'outil ne voit pas), ajoute --vue "comment".`);
    if (cachee || loin) dire(j, `  VUE DITE PAR LE MJ : « ${a.vue} » (l'outil disait : ${cachee || loin})`);
    else if (distance !== null) dire(j, `  en vue : ${distance} m, on voit à ${V.m} m (${V.pourquoi})`);
  }
  if (t.fleches !== undefined && t.fleches <= 0) throw new Error(`${t.nom} n'a plus de flèches : un tour au calme près du train de bagages de son camp (à 250 m) les lui rend.`);
  const mods = [[force, `force de tir de ${t.nom}`], [-(fc.protection || 0), `protection de ${c.nom}`]];
  const ouvrage = aLOuvrage(c);
  const mantelets = ouvrage ? sousMantelets(j, c) : null;
  if (ouvrage && !mantelets) mods.push([2, `cible à découvert : ${ouvrage}, sans mantelets (ni les siens, ni ceux d'un ami à 100 m)`]);
  // LA HAUTEUR SE NOMME. Le rempart se lit sur le pion ; le drapeau ne vaut que pour un toit ou une tour, et il doit dire
  // lequel. Donné nu, il a servi par habitude à des arbalétriers derrière une barricade (+1 à tort).
  const haut = a['tireur-en-hauteur'];
  if (haut === true || (haut && /barricad|rempart|muraill|\bmur\b|chauss[ée]e|\brue\b/i.test(String(haut))))
    throw new Error(`--tireur-en-hauteur REFUSÉ pour ${t.nom} : le rempart se lit seul sur le pion, et une barricade abrite mais ne donne aucune hauteur. Ce drapeau ne vaut que pour un tireur perché sur un toit ou une tour, et il nomme le lieu : --tireur-en-hauteur "toit de la halle". Sinon, retire-le. Aucun dé n'a été jeté.`);
  const cibleHaut = !ouvrage && estSurRempart(c), tireurHaut = estSurRempart(t);
  const abriLu = cibleHaut && !tireurHaut && !a['cible-abritee'], hauteurLue = tireurHaut && !cibleHaut && !a['tireur-en-hauteur'];
  if (abriLu) mods.push([-2, `cible sur un rempart (lu sur le pion : ${c.nom} tient le mur)`]);
  if (hauteurLue) mods.push([1, `tireur sur un rempart (lu sur le pion : ${t.nom} tient le mur)`]);
  if (cibleHaut && tireurHaut && !a['cible-abritee'] && !a['tireur-en-hauteur']) dire(j, '  les deux sont sur un rempart : ni abri ni hauteur.');
  if (a['cible-abritee'] && ouvrage) dire(j, `  --cible-abritee REFUSÉ : ${c.nom} travaille au pied du mur (${ouvrage}), elle n'est pas abritée${mantelets ? ' ; les mantelets lui épargnent seulement le +2' : ''}.`);
  else if (a['cible-abritee']) mods.push([-2, 'cible sur un rempart ou derrière une barricade']);
  else if (ouvrage && mantelets) dire(j, `  ${c.nom} travaille sous ${mantelets === c ? 'ses mantelets' : 'les mantelets de ' + mantelets.nom} : pas de +2.`);
  if (a['cible-en-colonne']) mods.push([2, 'cible en colonne dans une rue ou sur une échelle']);
  if (haut && tireurHaut) dire(j, `  --tireur-en-hauteur ignoré : ${t.nom} tient déjà le mur, sa hauteur est comptée une fois.`);
  else if (haut) mods.push([1, `tireur en hauteur : ${haut} (dit par le MJ)`]);
  if (/[ée]branl/i.test(t.etat || '')) mods.push([-1, `${t.nom} est ébranlée : elle tire mal`]);      // chapitre 6
  if (a.fumee) mods.push([-2, 'fumée ou nuit']);
  for (const [n, q] of M.effetsDe(M.tempsA(j.verite)).tirs) if (!(a.fumee && /brouillard/.test(q))) mods.push([n, q]);      // le temps qu'il fait (outils/meteo.mjs)
  if (nombre(a.mod)) mods.push([nombre(a.mod), 'modificateur donné par le MJ']);
  dire(j, `TIR — ${t.nom} sur ${c.nom} (portée utile ${ft.tir.portee_m} m${distance !== null ? `, distance mesurée ${distance} m` : ' : distance non mesurable, à toi de la vérifier'} ; la vue reste à ton jugement)`);
  for (const [n, p] of mods) dire(j, `  ${signe(n)}  ${p}`);
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), `tir de ${t.nom} sur ${c.nom}`);
  const p = dixieme((d.total >= 11 ? 9 : d.total >= 9 ? 6 : d.total >= 7 ? 3 : 0) * FACTEUR_TIRS); // +20 % supplémentaire le 11 décembre
  if (t.fleches !== undefined) { t.fleches -= 1; changer(j, `${t.nom} : flèches pour ${t.fleches} tour(s)`); }
  if (rechargeEncore(t, j.tour)) dire(j, `  RAPPEL : ${t.nom} a tiré à l'heure précédente — des arbalétriers rechargent une heure sur deux (chapitre 6) ; ce tir n'aurait pas dû partir.`);
  t.a_tire_au_tour = j.tour; t.a_tire_heures = heuresDuTour();
  const minuteTir = minuteAbsolueDuMoment(j.verite);
  if (minuteTir !== null) t.a_tire_minute_absolue = minuteTir;
  if (/arbal/i.test(t.type || '')) changer(j, t.a_tire_heures > 1 ? `${t.nom} : a tiré ce tour (${t.a_tire_heures} heures : la recharge se fait dans le tour, elle comptera au rempart au tour ${j.tour + 1})` : `${t.nom} : a tiré cette heure, recharge au tour ${j.tour + 1} (ne comptera pas au rempart)`);
  if (!p) { dire(j, '  sans effet'); return; }
  // les pertes se comptent sur les hommes réellement exposés au tir (--exposes N), pas sur le pion entier
  // SUR UN REMPART, la troupe est en file sur le chemin de ronde : un tir n'en prend que `exposes_max` hommes au plus (chapitre 6)
  const plafondMur = estSurRempart(c) ? Number(reglagesRemparts().exposes_max) || 0 : 0;
  const exposes = nombre(a.exposes) > 0 ? Math.min(c.effectif ?? 0, nombre(a.exposes)) : plafondMur ? Math.min(c.effectif ?? 0, plafondMur) : (c.effectif ?? 0);
  if (!(nombre(a.exposes) > 0) && plafondMur && (c.effectif ?? 0) > plafondMur) dire(j, `  ${c.nom} est en file sur le rempart : ${plafondMur} hommes exposés au plus, sur ${c.effectif}`);
  const base = exposes, perte = pct(base, p);
  if (c.effectif !== undefined) { c.effectif -= perte; const tues = morts(c, perte); changer(j, `${c.nom} : −${perte} hommes, dont ${tues} morts (${p} % de ${base} exposés) → ${c.effectif}`); }
  if (!(nombre(a.exposes) > 0) && !(plafondMur && base < (c.effectif ?? 0) + perte)) dire(j, '  (pertes comptées sur tout le pion : donne --exposes N si une partie seulement est sous le tir)');
  dire(j, `  ${p} % de pertes — tir d'appui RÉUSSI (donne --appui-tir au combat ami contre cette cible)`);
  if (estSurRempart(c)) { c.gene_par_tir_au_tour = j.tour; changer(j, `${c.nom} : clouée derrière son parapet par ce tir — ce tour, elle ne compte pas parmi les tireurs du rempart contre un bélier (porte --rempart-defendu)`); }
  if (d.total >= 9 && d.total <= 10) ensuite(j, `${c.nom} attaque à −1 ce tour : si elle attaque, ajoute --gene-par-tir à son combat.`);
  if (d.total >= 11) ensuite(j, `test de moral dû — ${c.nom} : node outils/resoudre.mjs moral --pion ${c.id}`);
}

// ------------------------------------------------------------------ la fouille d'un lieu du château (atout « poterne oubliée »)
// Le défenseur qui soupçonne un passage oublié fait fouiller un lieu. Ce n'est plus une découverte certaine : la troupe y
// passe le tour entier sans rien faire d'autre, et le moteur jette. 2d6, trouvé sur 9+ si un passage inconnu de son camp
// est à 150 m au plus du lieu fouillé ; +1 à 50 hommes, +2 à 150 ; +1 si un maître-espion la mène (--avec) ; +1 par tour
// déjà passé à fouiller ce même lieu. Loin de tout passage, le jet est lancé quand même et ne trouve rien.
const FOUILLE_SEUIL = 9, FOUILLE_RAYON_M = 150;
function fouille(j) {
  const t = pion(j, a.pion), plan = lirePlan(RACINE), lieu = trouverLieu(plan, a.lieu);
  if (!lieu) throw new Error(`Lieu du château inconnu : « ${a.lieu} ». Donne son identifiant du plan (donnees/donjon.json).`);
  if (t.fouille_au_tour === j.tour) throw new Error(`${t.nom} a déjà fouillé ce tour : une fouille prend le tour entier.`);
  const relReg = path.join(RACINE, 'etat', 'atouts.json'), reg = lireOuNul('etat/atouts.json');
  const ici = pointLieu(plan, lieu), mods = [];
  const n = t.effectif ?? 0;
  if (n >= 150) mods.push([2, `${n} hommes fouillent`]); else if (n >= 50) mods.push([1, `${n} hommes fouillent`]);
  if (a.avec) { const chef = pion(j, a.avec); if (/larys|chuchot|espion|ma[iî]tre/i.test(`${chef.nom || ''} ${chef.titre || ''} ${chef.role || ''}`)) mods.push([1, `${chef.nom} mène la fouille`]); }
  const passages = (reg?.atouts || []).filter((e) => e.atout === 'poterne-oubliee' && e.etat === 'actif' && e.camp !== t.camp);
  const proche = ici ? passages.find((e) => (e.cibles || []).some((c) => Number.isFinite(c.x) && Math.hypot(c.x - ici[0], c.y - ici[1]) <= FOUILLE_RAYON_M)) : null;
  const cle = `${t.camp}|${lieu.id}`, deja = Math.min(3, Number(reg?.fouilles?.[cle]) || 0);
  if (deja) mods.push([deja, `${deja} tour(s) déjà passé(s) à fouiller ce lieu`]);
  dire(j, `FOUILLE — ${t.nom} fouille ${lieu.nom} tout le tour (il fallait ${FOUILLE_SEUIL}+)`);
  for (const [k, q] of mods) dire(j, `  ${signe(k)}  ${q}`);
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), `fouille de ${lieu.nom} par ${t.nom}`);
  t.fouille_au_tour = j.tour; changer(j, `${t.nom} : a passé le tour à fouiller ${lieu.nom}, rien d'autre`);
  if (reg && !ESSAI) { (reg.fouilles ||= { _: 'Tours passés à fouiller un lieu du château, par camp et par lieu (outils/resoudre.mjs fouille).' })[cle] = (Number(reg.fouilles[cle]) || 0) + 1; fs.writeFileSync(relReg, JSON.stringify(reg, null, 2) + '\n'); }
  if (proche && d.total >= FOUILLE_SEUIL) {
    const c = proche.cibles[0];
    dire(j, `  TROUVÉ : ${c.nom || c.id}`);
    ensuite(j, `le passage entre dans le plan des ${t.camp} : node outils/chateau.mjs connaitre (ou complète connu_de), puis révèle l'atout (node outils/atouts.mjs reveler ${proche.id}). Dis-le aux deux camps. Le murer ou le garder demande un ordre du tour suivant.`);
  } else {
    dire(j, proche ? '  rien trouvé cette fois : il y a quelque chose, ils ne l\'ont pas vu' : '  rien trouvé : il n\'y a rien à trouver ici');
    ensuite(j, `dis seulement aux ${t.camp} que la fouille n'a rien donné ; ne dis pas s'il y avait quelque chose.`);
  }
}
// ------------------------------------------------------------------ débusquer une troupe tapie (réglage du 9 décembre)
// Une troupe cachée, discrète ou sous terre ne se voit plus de loin (outils/vues.mjs). Pour la trouver, il faut la chercher :
// FOUILLER les alentours le tour entier (9+), ou ÉCOUTER sans s'arrêter (10+). Le jet est lancé même s'il n'y a rien.
const DEBUSQUER_RAYON_M = 150, TERREE = /sous terre|souterrain|boyau|[ée]gout|tunnel|galerie|cave\b|crypte|citerne/i;
function debusquer(j) {
  const t = pion(j, a.pion), ecoute = !!a.ecoute, seuil = ecoute ? 10 : 9, mods = [];
  if (!(t.effectif > 0) || HORS_JEU.includes(t.etat) || t.a_bord_de) throw new Error(t.nom + " n'est pas en état de chercher.");
  if (!ecoute && t.fouille_au_tour === j.tour) throw new Error(t.nom + ' a déjà fouillé ce tour : une fouille prend le tour entier.');
  const loin = (q) => Math.hypot(q.x - t.x, q.y - t.y);
  const tapies = j.verite.pions.filter((q) => q.camp !== t.camp && q.effectif > 0 && q.x != null && !q.a_bord_de && !q.engage && !HORS_JEU.includes(q.etat)
    && (q.cache || fiche(j, q).discret || TERREE.test((q.posture || '') + ' ' + (q.lieu || ''))) && loin(q) <= DEBUSQUER_RAYON_M);
  const c = a.cible ? tapies.find((q) => q.id === a.cible) : tapies.sort((x, y) => loin(x) - loin(y))[0];
  const n = t.effectif ?? 0, nuit = !!a.nuit || (j.verite.horloge?.heure ?? 0) >= 15;
  if (n >= 150) mods.push([2, n + ' hommes cherchent']); else if (n >= 50) mods.push([1, n + ' hommes cherchent']);
  if (nuit) mods.push([-1, 'de nuit']);
  // ce qui tient à la troupe tapie tient en un seul chiffre : le détail ne doit rien apprendre à qui n'a rien trouvé
  let secret = 0;
  if (c) { if ((c.effectif || 0) >= 100) secret += 1; if (c.en_marche || c.marche_au_tour === j.tour) secret += 1; if (TERREE.test((c.posture || '') + ' ' + (c.lieu || ''))) secret -= 1; }
  dire(j, (ecoute ? 'ÉCOUTE — ' + t.nom + " tend l'oreille autour de lui" : 'FOUILLE — ' + t.nom + ' fouille les alentours tout le tour') + ' (il fallait ' + seuil + '+, dans ' + DEBUSQUER_RAYON_M + ' m)');
  for (const [k, q] of mods) dire(j, '  ' + signe(k) + '  ' + q);
  if (secret) dire(j, '  ' + signe(secret) + '  ce qui tient à ce qui se cache (ne le dis pas au chercheur)');
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0) + secret, (ecoute ? 'écoute' : 'fouille des alentours') + ' par ' + t.nom);
  if (!ecoute) { t.fouille_au_tour = j.tour; changer(j, t.nom + " : a passé le tour à fouiller, rien d'autre"); }
  if (c && d.total >= seuil) {
    c.repere_au_tour = j.tour; c.repere_par = t.camp; c.repere_de = t.id;
    changer(j, c.nom + ' : débusqué par ' + t.nom + ' (vu des ' + t.camp + ' ce tour)');
    dire(j, '  TROUVÉ : ' + c.nom);
    ensuite(j, 'relance node outils/vues.mjs : les ' + t.camp + ' voient ' + c.nom + ' ce tour. Dis-le aux ' + t.camp + ' ; la troupe débusquée le sait aussi.');
  } else {
    dire(j, c ? "  rien trouvé cette fois : il y a quelque chose, ils ne l'ont pas vu" : "  rien trouvé : il n'y a rien à trouver ici");
    ensuite(j, 'dis seulement aux ' + t.camp + " qu'on n'a rien trouvé ni entendu ; ne dis pas s'il y avait quelque chose. Les vues ne montreront rien : ne le raconte pas autrement.");
  }
}
// ------------------------------------------------------------------ la furtivité : une troupe cachée qui BOUGE près de l'ennemi
// « debusquer » est le jet de celui qui cherche une troupe qui reste tapie. Ici c'est l'inverse : la troupe cachée PASSE à
// portée d'une troupe ennemie, ou SORT de sa cache près d'elle. 2d6, 8 ou plus : elle reste cachée. +2 de nuit ; +1 type
// discret ; −1 par centaine d'hommes ; −2 si l'adversaire fouille ce tour ou porte des torches, à 50 m au plus. Raté : elle
// perd sa cache, l'adversaire la voit et a l'initiative. Raté de 4 ou plus : elle est surprise.
// ------------------------------------------------------------------ combat-issue : l'issue d'un combat réglé à la main
// L'arbitre a tranché un combat sans passer par `combat` (un récit, des pertes posées à la main) : il dit ici comment
// l'heure s'est finie, pour que l'horloge sache si l'assaut se poursuit. B ou P : il continue de lui-même tant que
// l'assaillant est là, en état et sans autre ordre ; R : repoussé, il s'arrête ; P+ : percée ; E : le défenseur a fui
// (le combat est effacé). --crans N fixe les crans acquis (0 à 2) ; sans lui, ils ne bougent pas.
function combatIssue(j) {
  const cle = a.passage || a.lieu, effet = String(a.effet || '').toUpperCase(), connus = Object.keys(j.verite.combats || {});
  if (!cle) throw new Error('Il faut --passage <le passage du combat>. En cours : ' + (connus.join(' ; ') || 'aucun'));
  if (!['B', 'P', 'P+', 'R', 'E'].includes(effet)) throw new Error('--effet B (bloqué), P (pied gagné), P+ (percée), R (repoussé) ou E (défenseur en fuite).');
  let c = j.verite.combats[cle] || migrerCombatLibelle(j, cle);
  if (!c) {
    if (!a.attaquant) throw new Error('Aucun combat inscrit sous « ' + cle + ' » (en cours : ' + (connus.join(' ; ') || 'aucun') + '). Pour l\'ouvrir, ajoute --attaquant noirs|verts.');
    if (!['noirs', 'verts'].includes(a.attaquant)) throw new Error('--attaquant noirs ou verts.');
    c = { crans: 0, attaquant: a.attaquant };
  }
  if (a.crans !== undefined) { const n = Number(a.crans); if (!(n >= 0 && n <= 2)) throw new Error('--crans de 0 à 2 (au troisième, le défenseur est chassé : replace les troupes).'); c.crans = n; c.quarts = n * 4; }
  else { c.quarts = Number.isFinite(c.quarts) ? c.quarts : (Number(c.crans) || 0) * 4; c.crans = Math.floor(c.quarts / 4); }
  if (cle.includes(':')) { c.secteur = cle.slice(0, cle.lastIndexOf(':')); c.passage = cle.slice(cle.lastIndexOf(':') + 1); }
  if (effet === 'E') { delete j.verite.combats[cle]; changer(j, 'passage « ' + cle + ' » : le défenseur a fui, le combat est clos'); return; }
  const duTour = a.tour !== undefined ? Number(a.tour) : j.tour;
  if (!(duTour >= 1 && duTour <= j.tour)) throw new Error('--tour : le tour où ce combat a eu lieu, de 1 à ' + j.tour + '.');
  c.dernier_effet = effet; c.tour = duTour; j.verite.combats[cle] = c;
  changer(j, 'passage « ' + cle + ' » : issue de cette heure ' + effet + ', ' + (c.crans || 0) + ' cran(s) pour les ' + c.attaquant + ' — ' + (['B', 'P', 'P+'].includes(effet) ? "l'assaut se poursuit de lui-même l'heure prochaine, si l'assaillant reste, en état et sans autre ordre" : "l'assaillant est repoussé : pas de reprise sans un nouvel ordre d'assaut"));
}
const FURTIF_SEUIL = 8, FURTIF_PRES_M = 50;
function furtif(j) {
  const p = pion(j, a.pion), y = pion(j, a.contre), pour = String(a.pour || '');
  if (pour === 'rester') throw new Error("Une troupe qui RESTE tapie ne jette rien : c'est celui qui la cherche qui jette (node outils/resoudre.mjs debusquer --pion " + y.id + ' [--ecoute]). Sans recherche, elle reste cachée.');
  if (!['passer', 'sortir'].includes(pour)) throw new Error('--pour passer (elle se glisse à portée de ' + y.nom + ') ou --pour sortir (elle quitte sa cache près de lui).');
  if (p.camp === y.camp) throw new Error(p.nom + ' et ' + y.nom + ' sont du même camp.');
  if (!(p.effectif > 0) || HORS_JEU.includes(p.etat)) throw new Error(p.nom + " n'est pas en état.");
  const mods = [], nuit = !a.jour && (!!a.nuit || (j.verite.horloge?.heure ?? 0) >= 15), n = p.effectif || 0, centaines = Math.floor(n / 100);
  // UNE TROUPE DISCRÈTE, de jour comme de nuit (la nuit donne +2), se juge comme une troupe cachée (réglage du 9 décembre) : sans cela 160 coupe-jarrets allaient
  // compter l'ennemi à cinquante pas d'une barricade gardée et revenaient d'office, « non vus de nuit, sans jet ».
  const discrete = !!fiche(j, p).discret;
  if (!p.cache && !discrete) throw new Error(p.nom + " n'est ni caché (marque « cache ») ni une troupe discrète : il n'y a rien à jeter, l'adversaire le voit selon les vues.");
  const d = [p.x, p.y, y.x, y.y].every(Number.isFinite) ? Math.round(Math.hypot(p.x - y.x, p.y - y.y)) : null;
  if (nuit) mods.push([2, 'de nuit']);
  if (fiche(j, p).discret) mods.push([1, 'troupe discrète']);
  if (centaines) mods.push([-centaines, n + ' hommes (−1 par centaine)']);
  if (/barricade|rempart|courtine|guet|garde|poste|sentinelle/i.test((y.posture || '') + ' ' + (y.lieu || ''))) mods.push([-1, y.nom + ' est en garde (barricade, rempart, poste)']);
  const fouille = !!a.fouille || y.fouille_au_tour === j.tour, torches = !!a.torches;
  if (fouille || torches) {
    if (d == null || d <= FURTIF_PRES_M || a.pres) mods.push([-2, y.nom + (fouille ? ' fouille' : ' porte des torches') + (d != null ? ' à ' + d + ' m' : ' tout près')]);
    else dire(j, '  (' + y.nom + (fouille ? ' fouille' : ' porte des torches') + ', mais à ' + d + ' m : au-delà de ' + FURTIF_PRES_M + " m cela ne compte pas ; --pres si la troupe passe plus près que son point de départ)");
  }
  dire(j, 'FURTIVITÉ — ' + p.nom + (pour === 'passer' ? ' se glisse à portée de ' : ' sort de sa cache près de ') + y.nom + (d != null ? ' (' + d + ' m)' : '') + ' (il fallait ' + FURTIF_SEUIL + '+)');
  for (const [k, q] of mods) dire(j, '  ' + signe(k) + '  ' + q);
  const r = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), 'furtivité de ' + p.nom + ' contre ' + y.nom + ' (' + pour + ')');
  if (r.total >= FURTIF_SEUIL) {
    dire(j, '  PAS VU : ' + p.nom + ' reste caché');
    p.furtif_au_tour = j.tour; p.furtif_contre = y.camp; changer(j, p.nom + ' : passé sans être vu des ' + y.camp + ' ce tour');
    ensuite(j, 'ne dis RIEN aux ' + y.camp + ' : ni la troupe, ni le jet. Les vues ne la montrent pas.');
    return;
  }
  const surpris = r.total <= FURTIF_SEUIL - 4;
  delete p.cache; p.repere_au_tour = j.tour; p.repere_par = y.camp; p.repere_de = y.id;
  changer(j, p.nom + ' : découvert par ' + y.nom + ', perd sa cache' + (surpris ? ' — SURPRIS' : ''));
  dire(j, '  VU : ' + y.nom + " a l'initiative" + (surpris ? ' et ' + p.nom + ' est SURPRIS (raté de ' + (FURTIF_SEUIL - r.total) + ')' : ''));
  ensuite(j, 'relance node outils/vues.mjs : les ' + y.camp + ' voient ' + p.nom + '. ' + y.nom + " choisit : attaquer, tirer, donner l'alarme ou laisser passer." + (surpris ? " S'il attaque, c'est une surprise : node outils/resoudre.mjs combat … --flanc (+2)." : " S'il attaque, c'est un combat ordinaire, sans surprise pour personne."));
}
// ------------------------------------------------------------------ chapitre 8 : les portes
function trouverPorte(j, q) {
  const e = Object.entries(j.verite.portes).find(([nom, p]) => nom === q || p.dedans === q || p.dehors === q || nom.toLowerCase().includes(String(q).toLowerCase()));
  if (!e) throw new Error(`Porte inconnue : « ${q} ». Donne son nom ou son secteur.`);
  return { nom: e[0], p: e[1] };
}
// ------------------------------------------------------------------ l'escalade d'un pan de mur
// La carte ne connaît le mur qu'à ses portes : aucun chemin ne mène à un pan de courtine. Cette commande compte donc
// elle-même la marche (à vol d'oiseau × 1,25, par l'extérieur), les échelles (remparts.dresser_min), et regarde qui tient
// le pan. Elle ne joue pas le combat : pan tenu, elle donne la commande ; pan vide, elle pose la troupe sur le mur.
function escalade(j) {
  const p = pion(j, a.pion), R = reglagesRemparts(), mur = murDeLaVille();
  if (!mur) throw new Error('pas de tracé du mur de la ville (donnees/fond.json → rempart).');
  if (!(p.equipements || []).includes('échelles')) throw new Error(`${p.nom} n'a pas d'échelles : pas d'escalade (preparer-echelles, ou une porte).`);
  if (!(p.effectif > 0) || p.a_bord_de) throw new Error(`${p.nom} n'est pas à terre et en état.`);
  const x = Number(a.x), y = Number(a.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('--x et --y : le point du rempart visé, en mètres (celui de l\'ordre).');
  const pied = piedDuMur(x, y, { mur });
  if (pied.ecart > 150) throw new Error(`le point (${x}, ${y}) est à ${pied.ecart} m du mur : donne un point du rempart.`);
  const S = j.carte.secteurs, centre = (s) => s?.centre || [0, 0];
  const ici = Number.isFinite(p.x) && Number.isFinite(p.y) ? [p.x, p.y] : centre(secteurCarte(j, p.secteur));
  if (dansLesMurs(ici[0], ici[1], mur.anneau) || secteurCarte(j, p.secteur)?.dedans) throw new Error(`${p.nom} est déjà dans les murs : l'escalade se fait du dehors.`);
  const pan = Number(a.pan) > 0 ? Number(a.pan) : 100;
  dire(j, `ESCALADE — ${p.nom} (${p.effectif} h, échelles) sur le pan de mur à (${pied.mur[0]}, ${pied.mur[1]})${pied.ecart > 5 ? `, à ${pied.ecart} m du point donné` : ''}`);
  // la marche jusqu'au pied, par l'extérieur
  const f = fiche(j, p), dist = Math.round(Math.hypot(pied.dehors[0] - ici[0], pied.dehors[1] - ici[1]) * 1.25);
  let kmh = f.vitesse_kmh?.route || 4;
  if ((p.fatigue || 0) >= 3) kmh *= 0.7;
  try { kmh *= M.effetsDe(M.tempsA(j.verite)).marche || 1; } catch { /* pas de temps connu */ }
  const depart = Math.max(0, Number(a['depuis-minute']) || 0), duree = Math.max(1, Math.floor(Number(a.heures) || 1)) * 60;
  const marche = dist <= 60 ? 0 : Math.round((dist / 1000 / kmh) * 60), auPied = depart + marche, dressees = auPied + (Number(R.dresser_min) || 0);
  dire(j, `  marche par l'extérieur : ${dist} m à ${kmh.toFixed(1)} km/h, ${marche} min — au pied du mur à la minute ${auPied}`);
  dire(j, `  échelles dressées en ${R.dresser_min} min : prêtes à la minute ${dressees} (ce tour compte ${duree} min${a.heures ? '' : ' ; donne --heures N pour un tour plus long'})`);
  const dehors = S.filter((s) => !s.dedans && s.nature !== 'eau').sort((u, v) => Math.hypot(centre(u)[0] - pied.dehors[0], centre(u)[1] - pied.dehors[1]) - Math.hypot(centre(v)[0] - pied.dehors[0], centre(v)[1] - pied.dehors[1]))[0];
  const auPiedDuMur = (posture) => { p.x = pied.dehors[0]; p.y = pied.dehors[1]; if (dehors) p.secteur = dehors.id; p.posture = posture; p.lieu = `au pied du rempart (${pied.mur[0]}, ${pied.mur[1]})`; delete p.en_marche; };
  if (auPied > duree) {
    dire(j, `  ${p.nom} n'atteint pas le mur ce tour : elle marche encore. Rejoue l'escalade au tour suivant.`);
    ensuite(j, `${p.nom} est en marche vers le pan de mur : place-la sur son chemin (poser), et rejoue « escalade » au tour suivant.`);
    return;
  }
  p.escalade_au_tour = j.tour;      // elle est au mur avec ses échelles : cela se voit (outils/posture-vue.mjs)
  // qui tient ce pan ?
  const tenu = j.verite.pions.filter((q) => q.camp && q.camp !== p.camp && q.camp !== 'peuple' && q.effectif > 0 && !q.a_bord_de && estSurRempart(q) && Number.isFinite(q.x) && Number.isFinite(q.y) && Math.hypot(q.x - pied.mur[0], q.y - pied.mur[1]) <= pan);
  if (dressees > duree) {
    auPiedDuMur('dresse ses échelles au pied du mur');
    changer(j, `${p.nom} : au pied du mur à la minute ${auPied}, échelles encore à dresser en fin de tour (${dressees - duree} min manquent)`);
    ensuite(j, `au tour suivant : node outils/resoudre.mjs escalade --pion ${p.id} --x ${pied.mur[0]} --y ${pied.mur[1]} — elle est déjà au pied.`);
    return;
  }
  if (tenu.length) {
    auPiedDuMur('monte à l\'échelle');
    dire(j, `  LE PAN EST TENU (à ${pan} m) : ${tenu.map((q) => `${q.nom}, ${q.effectif} h`).join(' ; ')}`);
    changer(j, `${p.nom} : au pied du mur, échelles dressées à la minute ${dressees}`);
    ensuite(j, `l'assaut à l'échelle, à la minute ${dressees} : node outils/resoudre.mjs combat --attaquants ${p.id} --defenseurs ${tenu.map((q) => q.id).join(',')} --passage escalade --lieu "rempart (${pied.mur[0]}, ${pied.mur[1]})"`);
    ensuite(j, `pendant qu'elle dresse ses échelles, le rempart tire sur elle : tir --tireur <garnison> --cible ${p.id} --cible-en-colonne`);
    return;
  }
  // le pan est vide : elle passe
  const dedans = S.filter((s) => s.dedans).sort((u, v) => Math.hypot(centre(u)[0] - pied.dedans[0], centre(u)[1] - pied.dedans[1]) - Math.hypot(centre(v)[0] - pied.dedans[0], centre(v)[1] - pied.dedans[1]))[0];
  dire(j, `  LE PAN EST VIDE : personne sur le rempart à ${pan} m. Ni combat ni jet : ${p.nom} monte.`);
  p.x = pied.dedans[0]; p.y = pied.dedans[1]; if (dedans) p.secteur = dedans.id; p.sur_rempart = true; delete p.en_marche;
  p.posture = 'sur le rempart, pris à l\'échelle'; p.lieu = `rempart (${pied.mur[0]}, ${pied.mur[1]})`;
  changer(j, `${p.nom} : SUR LE REMPART à la minute ${dressees}, à (${p.x}, ${p.y}), secteur ${p.secteur} — ${Math.max(0, duree - dressees)} min lui restent ce tour`);
  alarme(j, `${p.nom} a pris pied sur le rempart`);
  const voisins = j.verite.pions.filter((q) => q.camp && q.camp !== p.camp && q.camp !== 'peuple' && q.effectif > 0 && Number.isFinite(q.x) && Math.hypot(q.x - pied.mur[0], q.y - pied.mur[1]) <= 600).sort((u, v) => Math.hypot(u.x - pied.mur[0], u.y - pied.mur[1]) - Math.hypot(v.x - pied.mur[0], v.y - pied.mur[1]));
  if (voisins.length) ensuite(j, `à moins de 600 m du pan : ${voisins.slice(0, 5).map((q) => `${q.nom} [${q.id}] à ${Math.round(Math.hypot(q.x - pied.mur[0], q.y - pied.mur[1]))} m`).join(' ; ')} — qui l'a vue monter, qui réagit, qui tire sur elle sur le chemin de ronde ?`);
  ensuite(j, `${p.nom} tient un pan de mur : elle n'est pas encore dans les rues. Ce qu'elle fait de ses minutes restantes (descendre, prendre une porte à revers, tenir le pan pour les suivants) suit son ordre ; les autres troupes à échelles passent par le même pan avec la même commande.`);
}

function porte(j) {
  // LE LIVRET COMPTE LA PORTE PAR HEURE : dans un tour de plusieurs heures, --heures N joue une frappe par heure.
  const heuresDeFrappe = Math.max(1, Math.min(24, Math.floor(Number(a.heures) || 1)));
  if (heuresDeFrappe > 1) {
    if (!['belier', 'haches', 'sape'].includes(a.moyen)) throw new Error('--heures ne vaut que pour le bélier, les haches et la sape (une frappe par heure).');
    const voulu = a.heures, heureVoulue = a.heure, h0 = Math.max(1, Math.floor(Number(a.heure) || 1));
    a.heures = 1;
    try {
      for (let h = 1; h <= heuresDeFrappe; h++) {
        a.heure = h0 + h - 1;      // l'heure du tour : c'est elle qui dit si le bélier et la sape ont frappé « dans la même heure »
        dire(j, `— heure ${h} sur ${heuresDeFrappe} —`);
        porte(j);
        const vue = trouverPorte(j, a.porte);
        if (vue.p.points <= 0) { dire(j, `  ${vue.nom} tombe à l'heure ${h} de la frappe${h < heuresDeFrappe ? ` : il reste ${heuresDeFrappe - h} heure(s) de ce tour, porte ouverte` : ''}`); break; }
        if (h === heuresDeFrappe) dire(j, `  ${vue.nom} tient encore après ${heuresDeFrappe} heures : ${vue.p.points} point(s)`);
      }
    } finally { a.heures = voulu; a.heure = heureVoulue; }
    return;
  }
  const { nom, p } = trouverPorte(j, a.porte);
  const cleHeure = `${j.tour}|h${Math.max(1, Math.floor(Number(a.heure) || 1))}`;
  let breche = false;
  if (p.points <= 0 || ['ouverte', 'enfoncee'].includes(p.etat)) throw new Error(`${nom} est déjà ${p.etat}.`);
  dire(j, `PORTE — ${nom}, ${p.points} point(s), par ${a.moyen}`);
  let retire = 0;
  if (a.moyen === 'belier') {
    const servant = pion(j, a.pion);
    if (!(servant.equipements || []).includes('bélier')) throw new Error(`${servant.nom} n'a pas de bélier : --moyen haches.`);
    // UNE PORTE MURÉE est de la maçonnerie : le bélier n'y mord qu'à 1d3 + 1 (1d3 sous le tir du rempart), au lieu de 1d6 + 2.
    // LE REMPART AU-DESSUS : combien de tireurs valides ? --garnison a,b les nomme ; sinon l'outil prend les tireurs ennemis
    // du secteur de la porte (comme l'horloge). Aucun valide : le rempart est tu, le bélier frappe à plein. Moins de
    // SEUIL_REMPART_GARNI : gêne de moitié sur une porte de bois (+1 au lieu de +2). Sinon : rempart défendu, comme avant.
    // SANS DRAPEAU, le moteur lit lui-même : les tireurs ennemis du secteur intérieur qui tiennent le mur (estSurRempart).
    // --rempart-defendu reste pour une garnison qu'il ne voit pas au mur (pion mal placé) : il prend alors tout le secteur.
    const drapeau = !!a['rempart-defendu'];
    let rempart = 'aucun', valides = [], garnie = false;
    {
      const nommes = String(a.garnison || '').split(',').map((x) => x.trim()).filter(Boolean);
      const tireur = (q) => q.effectif > 0 && !q.engins && (fiche(j, q).tir?.force || 0) > 0 && !/d[ée]route|rendu/i.test(q.etat || '') && (q.fleches === undefined || q.fleches > 0);
      const garnison = nommes.length ? nommes.map((id) => pion(j, id)) : j.verite.pions.filter((q) => q.camp && q.camp !== 'peuple' && q.camp !== servant.camp && q.secteur === p.dedans && tireur(q) && (drapeau || estSurRempart(q)));
      if (!nommes.length && !garnison.length && drapeau) { rempart = 'plein'; dire(j, `  --rempart-defendu : aucun tireur ennemi trouvé dans le secteur de ${nom} ; je te crois (rempart défendu), mais nomme-les : --garnison <id,id>`); }
      else if (!garnison.length) dire(j, `  rempart lu sur les pions : aucun tireur ennemi posté sur le mur de ${nom} — le bélier frappe à plein (une garnison que je ne vois pas au mur : --rempart-defendu --garnison <id,id>)`);
      else {
        garnie = true;
        if (!drapeau) dire(j, '  rempart lu sur les pions (sans drapeau) :');
        for (const q of garnison) { const tu = teteBaissee(q, j.tour) || (enRecharge(q, j.tour) ? 'elle recharge ses arbalètes' : null); dire(j, `  rempart : ${q.nom}, ${q.effectif} h${!tireur(q) ? ' — ne tire pas (sans arme de tir, sans flèches ou hors de combat)' : tu ? ' — ' + tu + ' : ne tire pas ce tour' : ''}`); if (tireur(q) && !tu) valides.push(q); }
        const n = valides.reduce((s, q) => s + q.effectif, 0);
        rempart = n === 0 ? 'aucun' : n < SEUIL_REMPART_GARNI ? 'demi' : 'plein';
        dire(j, `  ${n} tireur(s) valide(s) au rempart : ${rempart === 'aucun' ? 'le rempart est TU, le bélier frappe à plein' : rempart === 'demi' ? `moins de ${SEUIL_REMPART_GARNI}, le rempart ne gêne qu'à moitié` : 'rempart défendu'}`);
      }
    }
    const bonusBelier = p.muree ? (rempart === 'plein' ? 0 : 1) : rempart === 'plein' ? 0 : rempart === 'demi' ? 1 : 2;
    if (p.muree) dire(j, `  ${nom} est murée : le bélier frappe de la maçonnerie, 1d3${bonusBelier ? ' + 1' : ''} au lieu de 1d6${bonusBelier ? ' + 2' : ''}`);
    retire = jet(j, p.muree ? '1d3' : '1d6', bonusBelier, `bélier de ${servant.nom} sur ${nom}${p.muree ? ' (murée)' : ''}${rempart === 'plein' ? ', rempart défendu et non supprimé' : rempart === 'demi' ? ', rempart peu garni' : garnie ? ', rempart réduit au silence' : ''}`).total;
    if (rempart !== 'aucun') ensuite(j, `le rempart tire sur ${servant.nom} à +2 : node outils/resoudre.mjs tir --tireur ${valides[0]?.id || '<garnison>'} --cible ${servant.id} --mod 2${valides.length > 1 ? ` (puis ${valides.slice(1).map((q) => q.id).join(', ')})` : ''}`);
    if (rempart !== 'aucun') dire(j, '  pour faire taire ce rempart : un tir d\'appui qui touche la garnison (tir), un dragon qui la supprime, ou qui passe bas pour l\'intimider (dragon --action intimider) — puis rejoue la porte.');
    { const seul = retire; retire = coupRetenu(p, cleHeure, 'belier', seul); if (retire < seul) dire(j, `  la sape a déjà mordu cette porte de ${seul - retire} dans la même heure : même pan de maçonnerie, seul le meilleur des deux compte — le bélier n'ajoute que ${retire}`); }
  } else if (a.moyen === 'sape') {
    // LA SAPE (chapitre 8) : des sapeurs au pied de la porte, 1d3 + 1 par heure ; trois heures au même endroit font la brèche.
    // Sous le tir du rempart, sans mantelets (les leurs, ou ceux d'un pion ami qui travaille au pied de la même porte), l'heure
    // est perdue : ni points, ni heure de sape. Le compteur `sape` de la porte est tenu ici, comme par l'horloge.
    const s = pion(j, a.pion);
    if (s.type !== 'sapeurs') throw new Error(`${s.nom} n'est pas une troupe de sapeurs : --moyen belier ou haches.`);
    if (!(s.effectif > 0)) throw new Error(`${s.nom} n'a plus personne pour saper.`);
    const tireur = (q) => q.effectif > 0 && !q.engins && (fiche(j, q).tir?.force || 0) > 0 && !/d[ée]route|rendu/i.test(q.etat || '') && (q.fleches === undefined || q.fleches > 0);
    const nommes = String(a.garnison || '').split(',').map((x) => x.trim()).filter(Boolean);
    const garnison = (nommes.length ? nommes.map((id) => pion(j, id)) : j.verite.pions.filter((q) => q.camp && q.camp !== 'peuple' && q.camp !== s.camp && q.secteur === p.dedans && (a['rempart-defendu'] || estSurRempart(q)))).filter((q) => tireur(q) && !teteBaissee(q, j.tour) && !enRecharge(q, j.tour));
    const couvert = sousMantelets(j, s);
    if (!/\bsap/i.test(s.posture || '')) { s.posture = `sape au pied de ${nom}`; changer(j, `${s.nom} : posture « ${s.posture} »`); }
    if (garnison.length && !couvert) {
      dire(j, `  SAPE REFUSÉE cette heure : ${garnison.reduce((n, q) => n + q.effectif, 0)} tireur(s) du rempart sur ${s.nom}, sans mantelets (ni les siens, ni ceux d'un ami au pied de la même porte). Ni points, ni heure de sape.`);
      dire(j, '  pour saper : des mantelets, ou faire taire le rempart (tir d\'appui, dragon qui supprime ou intimide).');
      ensuite(j, `le rempart tire sur ${s.nom} à découvert : node outils/resoudre.mjs tir --tireur ${garnison[0].id} --cible ${s.id}`);
      return;
    }
    if (garnison.length) dire(j, `  ${s.nom} sape sous les mantelets ${couvert === s ? 'qu\'elle porte' : 'de ' + couvert.nom} : le tir du rempart ne l'arrête pas`);
    const fait = (Number.isFinite(p.sape) ? p.sape : Number(String(p.sape?.heures ?? p.sape ?? '').match(/\d+/)?.[0]) || 0) + 1;
    p.sape = fait;
    const seul = jet(j, '1d3', 1, `sape de ${s.nom} sous ${nom}, ${fait}e heure`).total;
    retire = coupRetenu(p, cleHeure, 'sape', seul);
    if (retire < seul) dire(j, `  le bélier a déjà mordu cette porte de ${seul - retire} dans la même heure : même pan de maçonnerie, seul le meilleur des deux compte — la sape n'ajoute que ${retire}`);
    changer(j, `${nom} : ${fait} heure(s) de sape`);
    if (fait >= 3) { retire = p.points; breche = true; dire(j, `  TROISIÈME HEURE DE SAPE au même endroit : la brèche est faite, quels que soient les points restants`); }
    else if (garnison.length) ensuite(j, `le rempart tire sur ${s.nom} (sous mantelets : pas de +2) : node outils/resoudre.mjs tir --tireur ${garnison[0].id} --cible ${s.id}`);
  } else if (a.moyen === 'haches') {
    if (p.muree) dire(j, `  ${nom} est murée : les haches n'entament pas la maçonnerie (il faut un bélier, la sape, un trébuchet ou un dragon)`);
    else retire = jet(j, '1d3', 0, `haches sur ${nom}`).total;
  }
  else if (a.moyen === 'dragon') {
    const d = pion(j, a.pion);
    vuAgir(j, d, { secteur: p.secteur || d.secteur, x: p.x, y: p.y, quoi: 'brûler une porte' });
    actionLourde(j, d);
    if (!essuyerLesTraits(j, d, null, p.dedans)) { dire(j, '  la porte n\'est pas touchée'); return; }
    retire = jet(j, '1d6', d.taille, `feu de ${d.nom} sur ${nom}`).total;
    mettreFeu(j, p.dedans, 1, camp(d));
  } else if (a.moyen === 'reseau') {
    if (p.muree) throw new Error(`${nom} est murée : aucun réseau ne l'ouvre de l'intérieur. On ne la passe qu'en la détruisant.`);
    const seuil = a['guet-ailleurs'] ? 7 : 9;
    const d = jet(j, '2d6', 0, `le réseau ouvre ${nom} de l'intérieur : ${seuil}+ ouverte, 4 ou moins le réseau est pris`);
    if (d.total >= seuil) retire = p.points;
    else if (d.total <= 4) { const r = j.verite.pions.find((x) => x.type === 'reseau'); if (r) { r.decouvert = true; r.etat = 'pris'; changer(j, `${r.nom} : DÉCOUVERT et pris`); } }
    else dire(j, '  la porte reste fermée, le réseau n\'est pas pris');
  } else throw new Error('--moyen : belier, haches, sape, dragon ou reseau.');
  p.points = Math.max(0, p.points - retire);
  if (p.points === 0 && (breche || a.moyen === 'sape')) { p.breche = true; delete p.muree; }      // une brèche de sape ne se referme pas (maçons)
  if (p.points === 0) { p.etat = a.moyen === 'reseau' ? 'ouverte' : 'enfoncee'; alarme(j, `${nom} est tombée`); }
  changer(j, `${nom} : −${retire} → ${p.points} point(s), ${p.etat}`);
  if (p.points === 0 && etatSecteur(j, p.dedans).feu >= 2) ensuite(j, `le secteur brûle au niveau 2 : la porte est tombée mais le passage reste infranchissable tant que l'incendie dure.`);
}

// ------------------------------------------------------------------ chapitre 10 : le moral
function moral(j) {
  const p = pion(j, a.pion), f = fiche(j, p);
  if (p.etat === 'en déroute') {
    dire(j, `MORAL — ${p.nom} est déjà en déroute : aucun nouveau test ni perte de moral. Le ralliement relève de la procédure dédiée.`);
    return;
  }
  // les mercenaires testent à chaque revers, même devant la fuite d'une troupe qui vaut moins qu'eux (chapitre 10)
  const merc = p.type === 'mercenaires';
  if (typeof a.voisin === 'string') {
    const fuyard = pion(j, a.voisin), qf = fiche(j, fuyard).qualite || 3, qp = f.qualite || 3;
    dire(j, `MORAL — ${p.nom} voit fuir ${fuyard.nom}`);
    if (qf < qp && !merc) { dire(j, `  PAS DE TEST : ${fuyard.nom} (qualité ${qf}) vaut moins que ${p.nom} (qualité ${qp}) ; sa fuite ne l'emporte pas`); return; }
    // la contagion ne fait qu'un bond : une troupe qui a fui en voyant fuir un voisin n'entraîne plus personne
    if (!merc && fuyard.deroute_par_contagion_au_tour != null) { dire(j, `  PAS DE TEST : ${fuyard.nom} a lui-même fui par contagion ; la panique ne se propage qu'une fois`); return; }
    if (p.test_voisin_au_tour === j.tour) { dire(j, `  PAS DE TEST : ${p.nom} a déjà testé ce tour pour un voisin en déroute (un seul par tour)`); return; }
    p.test_voisin_au_tour = j.tour;
  }
  const mods = [];
  if (a.chef) mods.push([1, 'chef nommé présent']);
  if (a.abri) mods.push([1, 'derrière un rempart ou une barricade']);
  if (pertesCumulees(p) > (f.rupture_pct || 30)) mods.push([-2, `pertes au-delà du seuil de rupture (${Math.round(pertesCumulees(p))} % pour ${f.rupture_pct} %)`]);
  if (a['dragon-ennemi']) mods.push([-1, 'dragon ennemi à vue, aucun dragon ami']);
  if (a['sans-retraite']) mods.push([(f.qualite || 3) >= 4 ? 1 : (f.qualite || 3) <= 2 ? -1 : 0, 'aucune retraite possible']);
  if (a['donjon-perdu']) mods.push([-2, 'leur camp a perdu le Donjon Rouge']);
  if (a['quartier-daemon']) mods.push([-2, 'quartier offert par Daemon aux manteaux d\'or']);
  if (nombre(a.mod)) mods.push([nombre(a.mod), 'modificateur donné par le MJ']);
  const seuil = p.moral + mods.reduce((s, x) => s + x[0], 0);
  dire(j, `MORAL — ${p.nom}, moral ${p.moral}`);
  for (const [n, pq] of mods) if (n) dire(j, `  ${signe(n)}  ${pq}`);
  const d = jet(j, '2d6', 0, `moral de ${p.nom} : réussi à ${seuil} ou moins`);
  const ecart = d.total - seuil;
  if (ecart <= 0) { dire(j, '  TIENT'); return; }
  if (a.reddition) { p.etat = 'rendu'; changer(j, `${p.nom} : SE REND`); return; }
  // MERCENAIRES : raté, ils ne fuient pas et ne se rendent pas ; ils cessent le combat sur place et attendent l'offre.
  if (merc) {
    const acheteur = camp(p) === 'noirs' ? 'verts' : 'noirs';
    p.etat = 'rendu'; p.attend_offre = { depuis: j.tour }; p.statut = "ont cessé le combat : attendent l'offre";
    changer(j, `${p.nom} : CESSENT LE COMBAT (raté de ${ecart}) et ATTENDENT L'OFFRE — à vendre au camp des ${acheteur}`);
    ensuite(j, `DIS-LE AUX DEUX CAMPS qui les voient, avec le mot « offre » : les ${acheteur} peuvent les racheter s'ils ont leur trésor à 500 m ou moins (prix 4, pris sur le trésor) : node outils/resoudre.mjs racheter --pion ${p.id}. Sans offre au bout de deux tours, ils quittent le combat.`);
    return;
  }
  // une troupe qui n'a encore perdu personne ne part pas en déroute : elle n'est qu'ébranlée
  const intacte = pertesCumulees(p) <= 0;
  if (ecart > 3 && intacte) dire(j, `  raté de ${ecart}, mais la troupe est intacte : ébranlée seulement`);
  if (ecart <= 3 || intacte) {
    p.moral = Math.max(0, p.moral - 1); p.etat = 'ébranlé';
    changer(j, `${p.nom} : ÉBRANLÉ (raté de ${ecart}), moral ${p.moral} — recule d'un passage, n'attaque pas au prochain tour`);
    const c = a.lieu && j.verite.combats[a.lieu];
    if (c && c.attaquant !== camp(p)) { c.crans += 1; changer(j, `passage « ${a.lieu} » : un cran de plus, ${c.crans} sur 3${c.crans >= 3 ? ' — le défenseur est CHASSÉ' : ''}`); if (c.crans >= 3) delete j.verite.combats[a.lieu]; }
  } else {
    p.moral = Math.max(0, p.moral - 3); p.etat = 'en déroute';
    changer(j, `${p.nom} : EN DÉROUTE (raté de ${ecart}), moral ${p.moral} — fuit vers son issue, ne combat plus tant qu'il n'est pas rallié`);
    ensuite(j, `replace-le vers son issue (poser …) ; sans issue, il se rend. S'il est poursuivi par des chevaliers ou un dragon : node outils/resoudre.mjs poursuite --pion ${p.id} --par <le poursuivant>.`);
    if (typeof a.voisin === 'string') { p.deroute_par_contagion_au_tour = j.tour; dire(j, `  la contagion s'arrête là : ${p.nom} a fui en voyant fuir un voisin, sa fuite ne fait tester personne`); }
    else ensuite(j, `pour chaque voisin ami qui le voit fuir : node outils/resoudre.mjs moral --pion <voisin> --voisin ${p.id}  (l'outil ne fait tester que si le fuyard vaut au moins le voisin, une seule fois par tour, et la panique ne se propage qu'une fois)`);
  }
}

// LE RACHAT DES MERCENAIRES (chapitre 10). Des mercenaires qui attendent l'offre passent au camp d'en face s'il met de
// l'or sur la table : son trésor, ni pris ni embarqué, à 500 m ou moins. Le prix (4, le prix d'achat de la troupe) est
// retiré de la valeur du trésor. Ils changent de camp à la fin du tour (finDeTour, ci-dessous).
function racheter(j) {
  const p = pion(j, a.pion);
  if (p.type !== 'mercenaires') throw new Error(`${p.nom} ne se rachète pas : seuls des mercenaires se vendent.`);
  if (!p.attend_offre) throw new Error(`${p.nom} n'attend aucune offre : ils se battent encore pour qui les paie.`);
  if (p.rachete) throw new Error(`${p.nom} est déjà racheté par les ${p.rachete.par}.`);
  const acheteur = camp(p) === 'noirs' ? 'verts' : 'noirs';
  const t = typeof a.par === 'string' ? pion(j, a.par) : j.verite.pions.find((x) => x.type === 'tresor' && camp(x) === acheteur);
  if (!t || t.type !== 'tresor' || camp(t) !== acheteur) throw new Error(`Les ${acheteur} n'ont pas de trésor à mettre sur la table.`);
  if (/pris|perdu|br[ûu]l|pill/i.test(`${t.statut || ''}`) || t.a_bord_de) throw new Error(`Le trésor des ${acheteur} n'est pas sous leur main (pris, perdu ou embarqué).`);
  const d = [t.x, t.y, p.x, p.y].every(Number.isFinite) ? Math.round(Math.hypot(t.x - p.x, t.y - p.y)) : null;
  if (!a['sans-distance'] && (d === null || d > 500)) throw new Error(`Le trésor est ${d === null ? 'en un lieu inconnu' : 'à ' + d + ' m'} : il faut de l'or à 500 m ou moins (--sans-distance si tu juges qu'une part a été portée jusqu'à eux).`);
  const prix = nombre(a.prix, 4);
  if ((t.valeur || 0) < prix) throw new Error(`Le trésor ne vaut plus que ${t.valeur || 0} : pas de quoi payer ${prix}.`);
  t.valeur = (t.valeur || 0) - prix;
  p.rachete = { par: acheteur, joueur: t.joueur || null, prix, au_tour: j.tour };
  p.statut = `rachetés par les ${acheteur} : changent de camp à la fin du tour`;
  dire(j, `RACHAT — ${p.nom}, payés ${prix} sur le trésor des ${acheteur}${d === null ? '' : ` (à ${d} m)`}`);
  changer(j, `${p.nom} : RACHETÉS par les ${acheteur} ; le trésor vaut maintenant ${t.valeur}. Ils passent à leur nouveau maître à la fin du tour.`);
  ensuite(j, 'dis-le aux deux camps : l\'ancien maître apprend qu\'ils l\'ont quitté, le nouveau qu\'ils sont à lui au tour suivant.');
}
function mercenairesFinDeTour(j) {
  for (const p of j.verite.pions) {
    if (p.rachete && !p.rachete.fait) {
      p.camp = p.rachete.par; if (p.rachete.joueur) p.joueur = p.rachete.joueur;
      p.etat = 'en ordre'; p.rachete.fait = j.tour; delete p.attend_offre; delete p.statut;
      changer(j, `${p.nom} : passent aux ${p.camp} (rachetés au tour ${p.rachete.au_tour}) — en ordre, aux ordres de leur nouveau camp dès le tour suivant`);
      ensuite(j, `${p.nom} n'est dans aucune bataille de son nouveau camp : son souverain leur donne un ordre direct, ou les range dans une bataille.`);
    } else if (p.attend_offre && !p.rachete && j.tour - p.attend_offre.depuis >= 2) {
      delete p.attend_offre; p.etat = 'en déroute'; p.statut = "sans offre : ont quitté le combat";
      changer(j, `${p.nom} : aucune offre en deux tours — ils QUITTENT LE COMBAT et s'en vont`);
      ensuite(j, `fais-les sortir par l'issue libre la plus proche (sortir …) ; sans issue, ils restent désarmés sur place.`);
    }
  }
}

// ------------------------------------------------------------------ chapitre 9 : les dragons
// UN DRAGON QUI AGIT EST VU. Les vues se calculent sur les positions de fin de tour : un dragon sorti brûler, piquer ou
// se battre puis rentré n'y laissait aucune trace, et le camp d'en face gardait un souvenir vieux de vingt tours. Chaque
// action résolue ici note donc sur son pion où et quand on l'a vu faire ; outils/vues.mjs en tire l'observation de l'adversaire.
function vuAgir(j, d, { secteur = null, x = null, y = null, quoi = 'agir' } = {}) {
  if (!d || d.taille === undefined) return;
  const sid = secteur || d.secteur || null, c = sid ? secteurCarte(j, sid)?.centre : null;
  d.vu_agir = { tour: j.tour, secteur: sid, x: Number.isFinite(x) ? Math.round(x) : c?.[0] ?? null, y: Number.isFinite(y) ? Math.round(y) : c?.[1] ?? null, quoi };
}
function scorpions(j) {
  const b = pion(j, a.batterie), d = pion(j, a.dragon);
  vuAgir(j, d, { secteur: b.secteur, x: b.x, y: b.y, quoi: 'essuyer le tir des scorpions' });
  const issue = tirScorpions(j, b, d, { vise: !!a['vise-batterie'], surprise: !!a.surprise, fumee: !!(a.fumee || M.tempsA(j.verite).brouillard) }, blesser);
  if (issue === 'rompt') ensuite(j, `${d.nom} a rompu sous les traits : annule l'effet de son action basse de ce tour (brûler, supprimer, intimider, se poser).`);
}
// Les batteries à portée tirent AVANT l'action basse (moteur, outils/auto.mjs). --sans-scorpions "raison" coupe l'automatisme.
function essuyerLesTraits(j, d, cible, sid) {
  if (a['sans-scorpions']) { dire(j, `  tir des scorpions NON joué par le moteur — raison donnée par l'arbitre : ${a['sans-scorpions'] === true ? '(aucune)' : a['sans-scorpions']}`); return true; }
  const point = cible && Number.isFinite(cible.x) && Number.isFinite(cible.y) ? [cible.x, cible.y] : secteurCarte(j, sid)?.centre || null;
  return scorpionsAvant(j, d, { point, secteur: sid, visee: cible?.engins !== undefined ? cible : null, surprise: !!a.surprise, fumee: !!(a.fumee || a.nuit || M.tempsA(j.verite).brouillard) }, blesser);
}
// Le prix du feu dans les murs (chapitre 9) : le secteur monte d'un niveau même s'il brûle déjà, et la colère
// prend +1 de plus contre le camp du dragon. Hors les murs, la table seule s'applique.
function feuDeDragon(j, sid, niveau, d) {
  // DANS UNE ENCEINTE CLOSE (le château) : pas d'habitants à retourner, donc pas de colère. Le feu monte comme ailleurs
  // dans les murs, et le secteur garde « feu_par » : le camp qui l'a allumé (les Noirs priment, pour le score). Au
  // niveau 3 le feu gagne les quartiers voisins, où la colère joue normalement contre le camp du dragon.
  if (ENCEINTES_FEU.includes(sid)) {
    const s = etatSecteur(j, sid), avant = s.feu || 0, n = Math.min(3, Math.max(niveau, avant + 1)), c = camp(d);
    if (n >= 3 && avant < 3) for (const v of voisins(j, sid)) { const sv = j.verite.secteurs[v.autre]; if (sv && secteurCarte(j, v.autre)?.nature !== 'eau') monterColere(sv, 1, c); }
    s.feu = n; s.a_brule = true;
    if (c === 'noirs') s.feu_des_noirs = Math.max(s.feu_des_noirs || 0, n);
    s.feu_par = s.feu_par === 'noirs' ? 'noirs' : c;
    changer(j, `secteur ${sid} : feu de dragon dans le château, niveau ${n}, allumé par les ${c} (feu_par) — pas de colère dans une enceinte close`);
    if (ALARME.feuDonneAlarme(secteurCarte(j, sid))) alarme(j, 'un feu dans les murs');
    if (n >= 2) ensuite(j, `le secteur ${sid} brûle au niveau ${n} : infranchissable, toute troupe dedans sort ou perd 10 % — les amis aussi.`);
    return;
  }
  if (!secteurCarte(j, sid)?.dedans) return mettreFeu(j, sid, niveau, camp(d));
  const s = etatSecteur(j, sid);
  mettreFeu(j, sid, Math.min(3, Math.max(niveau, s.feu + 1)), camp(d));
  monterColere(s, 1, camp(d));
  changer(j, `secteur ${sid} : feu de dragon dans les murs, 1 de plus contre les ${camp(d)} → ${direColere(s)}`);
  if (s.feu >= 2) ensuite(j, `le secteur ${sid} brûle au niveau ${s.feu} : infranchissable, toute troupe dedans sort ou perd 10 % — les amis aussi.`);
}
function dragon(j) {
  const d = pion(j, a.dragon);
  const cible = a.cible ? pion(j, a.cible) : null;
  const sid = a.secteur || cible?.secteur;
  dire(j, `DRAGON — ${d.nom} : ${a.action}${cible ? ' ' + cible.nom : ''}${sid ? ' (secteur ' + sid + ')' : ''}`);
  if (!['supprimer', 'bruler', 'intimider', 'liberer'].includes(a.action)) throw new Error('--action : supprimer, bruler, intimider ou liberer.');
  if (a.action === 'liberer') {
    d.libre = true;
    changer(j, `${d.nom} : libéré, sans attaque ni flamme ; son comportement ultérieur relève de l'horloge des dragons libres`);
    return;
  }
  if (a.action === 'supprimer' && !cible) throw new Error('--cible : la batterie ou le pion sur le rempart.');
  if (a.action === 'intimider' && !sid) throw new Error('--secteur.');
  if (a.action === 'bruler' && !cible && !sid) throw new Error('--cible ou --secteur.');
  vuAgir(j, d, { secteur: sid, x: cible?.x, y: cible?.y, quoi: a.action === 'bruler' ? 'cracher le feu' : a.action === 'supprimer' ? 'fondre sur une batterie' : 'passer bas pour intimider' });
  if (a.action !== 'intimider') actionLourde(j, d);
  dernierePasse.batteries = 0;
  const passe = essuyerLesTraits(j, d, cible, sid);
  // Intimider est une action légère… tant que personne ne tire. Sous les traits, la passe basse coûte 1 d'endurance,
  // qu'elle réussisse ou que le dragon rompe : une intimidation ratée n'est plus gratuite.
  if (a.action === 'intimider' && dernierePasse.batteries > 0 && d.etat !== 'abattu') {
    if ((d.endurance ?? 0) > 0) { d.endurance -= 1; changer(j, `${d.nom} : endurance ${d.endurance}/${d.endurance_max} — intimider sous les traits de ${dernierePasse.batteries} batterie(s) coûte 1${d.endurance === 0 ? ' ; il doit se poser et se reposer deux tours' : ''}`); }
    else dire(j, `  ${d.nom} n'a plus d'endurance à dépenser : il doit se poser et se reposer deux tours`);
  }
  if (!passe) { dire(j, `  l'action de ${d.nom} n'a pas lieu`); return; }
  if (a.action === 'supprimer') {
    const r = jet(j, '2d6', d.feu, `${d.nom} supprime ${cible.nom} : 10+ supprimé, 13+ batterie détruite`);
    if (r.total >= 10) { cible.supprime_au_tour = j.tour; changer(j, `${cible.nom} : supprimé ce tour (ne tire pas, ne compte pas)`); }
    if (r.total >= 13 && cible.engins !== undefined) { cible.etat = 'détruite'; cible.engins = 0; changer(j, `${cible.nom} : batterie DÉTRUITE`); }
    if (r.total < 10) dire(j, '  la défense tient');
  } else if (a.action === 'bruler') {
    if (cible && cible.nefs !== undefined) {
      const r = jet(j, '1d6', 0, `${d.nom} brûle ${cible.nom} : nefs perdues`);
      cible.nefs = Math.max(0, cible.nefs - r.total); changer(j, `${cible.nom} : −${r.total} nefs → ${cible.nefs}`);
      ensuite(j, `test de moral dû — ${cible.nom} : node outils/resoudre.mjs moral --pion ${cible.id}`);
    } else if (cible) {
      // À DÉCOUVERT : le moteur le lit sur la cible — son quartier est hors les murs, ou elle est postée dans un lieu
      // « dehors » du plan du château (le pied d'un mur, le devant d'une porte). --a-decouvert reste admis pour le reste.
      let dehors = null; try { dehors = posteDehors(lirePlan(), cible); } catch { dehors = null; }
      const horsMurs = !!cible.secteur && secteurCarte(j, cible.secteur) && !secteurCarte(j, cible.secteur).dedans;
      const decouvert = !!a['a-decouvert'] || !!dehors || horsMurs;
      if (decouvert) dire(j, `  ${cible.nom} est à découvert (${dehors ? `postée à « ${dehors.nom || dehors.id} », sans toit` : horsMurs ? 'hors les murs' : "dit par l'arbitre"}) : feu × 4 %, et le quartier ne prend pas feu`);
      // DANS UN FOUR : un passage voûté ou une porte qui ne ferme plus, pris en enfilade (outils/lieux-chateau.mjs, posteFour). --a-couvert l'écarte.
      let four = null; if (!decouvert && !a['a-couvert']) { try { four = posteFour(lirePlan(), cible); } catch { four = null; } }
      if (!four && a['en-enfilade']) four = { nom: "dit par l'arbitre" };
      if (four) dire(j, `  ${cible.nom} est sous une voûte prise en enfilade (« ${four.nom || four.id} ») : la flamme s'y engouffre, feu × ${FOUR_PCT} %`);
      const p = d.feu * (four ? FOUR_PCT : decouvert ? 4 : 2), perte = pct(cible.effectif, p);
      cible.effectif -= perte; changer(j, `${cible.nom} : −${perte} hommes (${p} %) → ${cible.effectif}`);
      // les mantelets brûlent au premier feu de dragon (chapitre 8)
      if ((cible.equipements || []).some((e) => /mantelet/i.test(String(e)))) { cible.equipements = cible.equipements.filter((e) => !/mantelet/i.test(String(e))); changer(j, `${cible.nom} : ses mantelets ont brûlé`); }
      if (!decouvert) feuDeDragon(j, cible.secteur, 1, d);
      ensuite(j, `test de moral dû — ${cible.nom} : node outils/resoudre.mjs moral --pion ${cible.id} --mod ${decouvert || four ? -Math.floor(d.feu / 2) : -1}`);
      ensuite(j, `au combat ami contre ${cible.nom} ce tour : --dragon-brule`);
    } else if (sid) feuDeDragon(j, sid, 2, d);
    else throw new Error('--cible ou --secteur.');
  } else if (a.action === 'intimider') {
    if (!sid) throw new Error('--secteur.');
    // déjà réglée par l'horloge ce tour : la rejouer montait la colère une seconde fois (--encore pour une seconde passe voulue)
    if (!a.encore && (j.verite.passes_de_dragon?.liste || []).some((x) => x.tour === j.tour && x.dragon === d.id && x.secteur === sid)) throw new Error(`${d.nom} a déjà fait cette passe sur ${sid} ce tour : l'horloge l'a réglée (colère montée, tests de moral et têtes baissées jetés ; son effet est dans le dossier, « RÉGLÉ PAR L'HORLOGE »). Ne la rejoue pas. Pour une seconde passe voulue : --encore.`);
    let nBaissees = 0, nTiennent = 0;
    if (secteurCarte(j, sid)?.dedans) { const s = etatSecteur(j, sid); monterColere(s, 1, camp(d)); changer(j, `secteur ${sid} : 1 de plus contre les ${camp(d)} → ${direColere(s)}`); }
    const sous = j.verite.pions.filter((p) => p.secteur === sid && p.camp !== d.camp && p.effectif && p.etat !== 'en déroute' && !p.engins);
    const fragiles = sous.filter((p) => (fiche(j, p).qualite || 3) <= 1);
    // « FAIRE BAISSER LA TÊTE SANS FLAMME » : une troupe sur le rempart sous la passe se terre derrière son parapet sur
    // 2d6 + taille du dragon − sa qualité, 7 ou plus. Elle ne perd personne et ne teste pas son moral, mais ce tour elle ne
    // tire pas sur qui travaille au pied du mur : le bélier frappe comme sous un rempart tu.
    for (const p of sous.filter((q) => estSurRempart(q))) {
      const r = jet(j, '2d6', (d.taille || 0) - (fiche(j, p).qualite || 3), `${p.nom} sur le rempart sous la passe de ${d.nom} : 7+ elle baisse la tête`);
      if (r.total >= 7) { nBaissees++; p.tete_baissee_au_tour = j.tour; changer(j, `${p.nom} : tête baissée derrière le parapet ce tour (ne tire pas sur le pied du mur ; porte --rempart-defendu ne la compte plus)`); }
      else { nTiennent++; dire(j, `  ${p.nom} tient ses créneaux et continue de tirer`); }
    }
    if (!fragiles.length) dire(j, `  aucune troupe de qualité 1 dans ce secteur (${sous.length} troupe(s) ennemie(s), toutes de qualité 2 ou plus) : personne ne teste son moral. Il ne reste de cette passe que le +1 au combat ami, et la colère du quartier`);
    for (const p of j.verite.pions) if (p.secteur === sid && p.camp !== d.camp && p.effectif && (fiche(j, p).qualite || 3) <= 1 && p.etat !== 'en déroute') ensuite(j, `test de moral dû — ${p.nom} (qualité 1 sous le dragon) : node outils/resoudre.mjs moral --pion ${p.id}  (derrière un rempart ou une barricade : --abri --mod 1, soit +2)`);
    ensuite(j, `À ÉCRIRE au compte rendu du camp du dragon — vu d'en haut : ${vuDenHaut({ baissees: nBaissees, tiennent: nTiennent, moralDu: fragiles.length, fermes: sous.length - fragiles.length, dedans: !!secteurCarte(j, sid)?.dedans })}`);
    ensuite(j, `au combat ami dans ce secteur ce tour : --dragon-intimide, seulement si le dragon reste bas tout le tour (il essuie alors les scorpions à portée)`);
  } else throw new Error('--action : supprimer, bruler ou intimider.');
}
function duel(j) {
  const A = liste(a.a).map((id) => pion(j, id)), B = liste(a.b).map((id) => pion(j, id));
  if (!A.length || !B.length) throw new Error('--a et --b : les dragons de chaque camp.');
  const valeur = (d) => 2 * d.taille + (d.experience || 0) - (d.blessures || 0);
  const cote = (ds, nom) => {
    const meilleur = [...ds].sort((x, y) => valeur(y) - valeur(x))[0];
    const autres = ds.filter((x) => x !== meilleur).reduce((s, x) => s + x.taille, 0);
    for (const d of ds) if ((d.endurance ?? 1) > 0) d.endurance -= 1;
    const bonus = nom === 'camp A' ? surprise : 0;
    const r = jet(j, '2d6', valeur(meilleur) + autres + bonus, `duel, ${nom} : ${meilleur.nom} (2 × taille ${meilleur.taille} + expérience ${meilleur.experience || 0} − blessures ${meilleur.blessures || 0})${autres ? ' + taille des autres ' + autres : ''}${bonus ? ' + 2 de surprise sur un dragon posé' : ''}`);
    return { meilleur, total: r.total };
  };
  dire(j, `DUEL — ${A.map((d) => d.nom).join(' + ')} contre ${B.map((d) => d.nom).join(' + ')}${a.agrippe ? ', agrippés' : ''}${a.pose ? ' (le camp B est posé)' : ''}`);
  { const lieu = typeof a['au-dessus'] === 'string' ? a['au-dessus'] : B[0].secteur || A[0].secteur; for (const d of [...A, ...B]) vuAgir(j, d, { secteur: lieu, x: a.pose ? B[0].x : null, y: a.pose ? B[0].y : null, quoi: 'se battre contre un autre dragon' }); }
  // Dragon posé (chapitre 9) : ses batteries amies à moins de 350 m tirent d'abord sur les assaillants ; le +2 de
  // surprise ne vaut que la première fois, et seulement s'il n'est gardé ni par une batterie ni par une veille ordonnée.
  let surprise = 0, veilleJouee = false;
  if (a.pose) {
    const posé = B[0], point = Number.isFinite(posé.x) && Number.isFinite(posé.y) ? [posé.x, posé.y] : secteurCarte(j, posé.secteur)?.centre || null;
    const garde = j.verite.pions.some((b) => b.engins && campEngin(b) === posé.camp && !enginMuet(b) && b.supprime_au_tour !== j.tour
      && (point && Number.isFinite(b.x) && Number.isFinite(b.y) ? Math.hypot(b.x - point[0], b.y - point[1]) <= PORTEE_SCORPIONS : b.secteur === posé.secteur));
    if (a['sans-scorpions']) dire(j, `  tir des batteries amies NON joué par le moteur — raison donnée par l'arbitre : ${a['sans-scorpions'] === true ? '(aucune)' : a['sans-scorpions']}`);
    else for (const d of [...A]) {
      if (!scorpionsAvant(j, d, { point, secteur: posé.secteur, fumee: !!(a.fumee || a.nuit || M.tempsA(j.verite).brouillard) }, blesser)) A.splice(A.indexOf(d), 1);
    }
    if (!A.length) { dire(j, '  aucun assaillant n\'arrive au contact : le duel n\'a pas lieu'); return; }
    // LA VEILLE ORDONNÉE (--garde) ne fait pas décoller d'office : il faut qu'elle voie venir à temps. Un jet, que nulle
    // clause de joueur ne remplace : 2d6 + expérience du dragon posé, −2 de nuit, 8+. Réussi, le dragon est en l'air et il
    // n'y a pas de duel posé ; raté, le duel posé a lieu, sans surprise (et sans le second jet de décollage).
    if (a.garde) {
      const nuit = !!a.nuit || (j.verite.horloge?.heure ?? 0) >= 15;
      veilleJouee = true;
      const r = jet(j, '2d6', (posé.experience || 0) - (nuit ? 2 : 0), `la veille de ${posé.nom} voit venir à temps, il décolle sur 8+ (2d6 + expérience ${posé.experience || 0}${nuit ? ' − 2 de nuit' : ''})`);
      if (r.total >= 8) {
        dire(j, `  ${posé.nom} est en l'air à temps : il n'y a pas de duel posé`);
        ensuite(j, `${posé.nom} a décollé. Selon ses ordres, il accepte le combat (relance : duel --a … --b … SANS --pose) ou il le refuse et rompt (poser). Une clause de joueur décide de cela seulement, jamais du jet.`);
        return;
      }
      dire(j, `  la veille ne l'a pas vu à temps : ${posé.nom} est pris au sol`);
    }
    if (garde || a.garde) dire(j, `  pas de surprise : ${posé.nom} est gardé (${garde ? 'batterie amie à portée' : 'veille ordonnée'})`);
    else if (posé.surpris_pose) dire(j, `  pas de surprise : ${posé.nom} a déjà été surpris posé une fois`);
    else { surprise = 2; posé.surpris_pose = true; changer(j, `${posé.nom} : surpris posé (le +2 de surprise ne vaudra plus contre lui)`); }
  }
  const ra = cote(A, 'camp A'), rb = cote(B, 'camp B');
  const ecart = Math.abs(ra.total - rb.total);
  const [gagnant, perdant] = ra.total >= rb.total ? [ra.meilleur, rb.meilleur] : [rb.meilleur, ra.meilleur];
  dire(j, `  écart ${ecart}`);
  const abattre = (d) => {
    d.etat = 'abattu'; changer(j, `${d.nom} : ABATTU`);
    const s = jet(j, '2d6', 0, `${d.cavalier || 'le cavalier'} de ${d.nom} survit à la chute sur 10+`);
    d.etat_cavalier = s.total >= 10 ? 'vivant, à terre' : 'mort'; changer(j, `${d.nom} : cavalier ${d.etat_cavalier}`);
    if (a['au-dessus']) {
      const vs = voisins(j, a['au-dessus']).filter((v) => secteurCarte(j, v.autre)?.nature !== 'eau');
      const v = vs.length ? vs[jet(j, `1d${vs.length}`, 0, `où tombe ${d.nom}, parmi les voisins de ${a['au-dessus']}`).total - 1].autre : a['au-dessus'];
      mettreFeu(j, v, 2, null);
      const sv = etatSecteur(j, v); sv.colere = Math.min(6, sv.colere + 2); changer(j, `${d.nom} tombe sur ${v} : colère ${sv.colere}`);
    }
  };
  if (ecart <= 2) {
    dire(j, '  INDÉCIS : chacun prend une blessure sur 4+ ; le duel reprend si les deux le veulent');
    for (const d of [ra.meilleur, rb.meilleur]) if (jet(j, '1d6', 0, `${d.nom} blessé sur 4+`).total >= 4) blesser(j, d, 1);
  } else if (ecart <= 5) { dire(j, `  ${perdant.nom} prend deux blessures et rompt`); blesser(j, perdant, 2); }
  else if (a.pose && !a.agrippe && !veilleJouee && perdant === rb.meilleur
    && jet(j, '2d6', perdant.experience || 0, `${perdant.nom}, posé, décolle et rompt sur 8+ (2d6 + expérience ${perdant.experience || 0})`).total >= 8) {
    // LE DRAGON POSÉ QUI PERD n'est pas condamné sur un seul jet : il peut s'arracher du sol. Réussi, l'« abattu »
    // devient deux blessures et il rompt (il a quitté sa place : à l'arbitre de dire où il fuit).
    dire(j, `  ${perdant.nom} s'arrache du sol : deux blessures au lieu d'être abattu, et il rompt`);
    blesser(j, perdant, 2);
    if (perdant.etat === 'abattu') { dire(j, `  ses blessures l'achèvent : ${perdant.nom} retombe`); abattre(perdant); }      // un petit dragon ne survit pas à deux blessures : la chute et son cavalier se jouent comme pour un abattu
    else ensuite(j, `${perdant.nom} a décollé et rompu : dis où il fuit (poser) ; il ne revient pas au combat ce tour`);
  }
  else { dire(j, `  ${perdant.nom} est abattu`); abattre(perdant); if (ecart <= 8) blesser(j, gagnant, 1); }
  if (a.agrippe) {
    for (const d of [ra.meilleur, rb.meilleur]) if (d.etat !== 'abattu') blesser(j, d, 1);
    const tombes = [ra.meilleur, rb.meilleur].filter((d) => d.etat === 'abattu');
    if (tombes.length === 1) {
      const survivant = tombes[0] === ra.meilleur ? rb.meilleur : ra.meilleur;
      if (jet(j, '2d6', survivant.taille, `${survivant.nom}, agrippé, se dégage sur 8+`).total < 8) { dire(j, `  ${survivant.nom} tombe avec lui`); abattre(survivant); }
    }
  }
}

// ------------------------------------------------------------------ chapitre 7 : la poursuite
// Une troupe en déroute qui a une issue perd encore 20 % si des chevaliers ou un dragon la poursuivent.
function poursuite(j) {
  const p = pion(j, a.pion);
  if (typeof a.par !== 'string') throw new Error('--pion <la troupe en déroute> --par <le poursuivant : chevaliers ou dragon>.');
  const q = pion(j, a.par), fq = fiche(j, q);
  if (p.etat !== 'en déroute') throw new Error(`${p.nom} n'est pas en déroute (état : ${p.etat || 'en ordre'}).`);
  if (p.poursuivi_au_tour === j.tour) throw new Error(`${p.nom} a déjà été poursuivi ce tour.`);
  const monte = q.type === 'dragon' || /cheval|lance|caval/i.test(`${q.type} ${fq.nom || ''} ${q.nom}`);
  if (!monte && !a.force) throw new Error(`${q.nom} n'est ni de la cavalerie ni un dragon : il ne poursuit pas (si c'en est une malgré son nom, --force).`);
  libreCeTour(j, q, 'poursuivre');
  const perte = pct(p.effectif, 20), tues = morts(p, perte);
  p.effectif -= perte; p.poursuivi_au_tour = j.tour;
  dire(j, `POURSUITE — ${q.nom} sur ${p.nom}, en déroute`);
  changer(j, `${p.nom} : −${perte} hommes, dont ${tues} morts (20 % dans la poursuite) → ${p.effectif}`);
  if (p.effectif <= 0) changer(j, `${p.nom} : DÉTRUIT dans la poursuite`);
}

// ------------------------------------------------------------------ chapitre 10 : la troupe tournée qui perce
function repli(j) {
  const p = pion(j, a.pion);
  const attaquePar = typeof a['attaque-par'] === 'string' ? a['attaque-par'] : null;
  const T = etatDeTournee({ verite: j.verite, carte: j.carte, types: j.types, p, attaquePar });
  if (!T.tournee && !a.force) throw new Error(`${p.nom} n'est pas tournée : ${T.contact ? 'issues libres : ' + T.issues.join(', ') : "pas d'ennemi à son contact"}. Un repli ordinaire est un ordre (ou --force "raison").`);
  const nuit = !!a.nuit || (!!j.verite.horloge && j.verite.horloge.heure > 14);
  const mods = modsDePercee({ verite: j.verite, types: j.types, p, nuit }), mod = mods.reduce((t, [n]) => t + n, 0);
  dire(j, `PERCÉE — ${p.nom}, tournée (l'ennemi tient : ${T.tenues.join(', ') || '—'}) : ${direMods(mods)}`);
  const r = jet(j, '2d6', mod, `percée de ${p.nom}`);
  if (r.total >= PERCEE.seuil) {
    const vers = typeof a.lieu === 'string' ? a.lieu : ouPercer({ verite: j.verite, carte: j.carte, types: j.types, p, sauf: attaquePar });
    const perte = payerLaPercee(p);
    changer(j, `${p.nom} : PERCE (${r.total}, il fallait ${PERCEE.seuil}) : −${perte} hommes → ${p.effectif}`);
    const c = vers ? secteurCarte(j, vers) : null;
    if (c) { p.secteur = vers; if (c.centre) { p.x = c.centre[0]; p.y = c.centre[1]; } if (c.nom) p.lieu = c.nom; delete p.formation; changer(j, `${p.nom} : passe à ${c.nom || vers}`); }
    else ensuite(j, `pose ${p.nom} là où elle est passée (poser --pion ${p.id} --secteur …)`);
  } else {
    p.encerclee_au_tour = j.tour;
    changer(j, `${p.nom} : NE PASSE PAS (${r.total}, il fallait ${PERCEE.seuil}) : ENCERCLÉE, elle reste où elle est`);
    ensuite(j, `attaquée, elle combat à −2 (donne --flanc à l'assaillant) et teste son moral (moral --pion ${p.id}) ; raté, elle se rend${p.type === 'garde-juree' ? ' — sauf la garde jurée, qui ne se rend jamais' : ''}`);
  }
}

// ------------------------------------------------------------------ chapitre 14 : la fuite
// Un échec net (5 ou moins) coûte : pas de nouvel essai avant FUITE_ARRETEE_TOURS tours, les Noirs en sont avertis, et
// les essais suivants du groupe se font à −1. Cachés en ville (6–8) : nouvel essai deux tours plus tard.
const FUITE_ARRETEE_TOURS = 4;
// LA NOUVELLE D'UNE FUITE. Fuir est permis à tout moment ; ce qui retient, c'est la ville. Quand elle apprend qu'une
// personne l'a quittée ou a tenté de le faire (tentative arrêtée en chemin ; réseau adverse qui l'apprend et le répand ;
// poser --sortie-connue-de), la colère monte contre son camp dans chaque quartier dans les murs : 1, 2 pour le roi
// (outils/alarme.mjs, colereDeFuite). Une seule fois par personne (`fuite_sue_au_tour`).
function nouvelleDeFuite(j, personnes, comment) {
  const neufs = personnes.filter((p) => p && p.type === 'personne' && p.camp && p.fuite_sue_au_tour == null);
  for (const p of neufs) p.fuite_sue_au_tour = j.tour;
  for (const c of [...new Set(neufs.map((p) => p.camp))]) {
    const eux = neufs.filter((p) => p.camp === c), n = Math.max(...eux.map((p) => ALARME.colereDeFuite(p)));
    if (!(n > 0)) continue;
    const quartiers = j.carte.secteurs.filter((s) => s.dedans && s.nature === 'ville');
    for (const q of quartiers) monterColere(etatSecteur(j, q.id), n, c);
    changer(j, `LA NOUVELLE COURT EN VILLE (${comment}) — ${eux.map((p) => p.nom).join(', ')} : colère +${n} contre les ${c} dans les ${quartiers.length} quartiers dans les murs`);
    ensuite(j, `dis dans le compte rendu des ${c} que la ville sait et gronde ; le peuple (émeutes à 6) se compte à l'aube.`);
  }
}
function fuite(j) {
  const groupe = liste(a.groupe).map((id) => pion(j, id));
  if (!groupe.length) throw new Error('--groupe : les personnes qui fuient ensemble.');
  // fuir n'attend plus l'alarme (8 décembre) : il faut seulement que les préparatifs soient faits
  const pretAu = (p) => Math.min(p.pret_au_tour ?? Infinity, ALARME.tourPret(j.verite, p, j.tour));
  const pasPrets = groupe.filter((p) => pretAu(p) > j.tour);
  if (pasPrets.length) throw new Error(`Pas encore prêts : ${pasPrets.map((p) => `${p.nom} (tour ${pretAu(p)})`).join(', ')}. Il faut ${ALARME.delaisEnClair()}.`);
  const tropTot = groupe.filter((p) => (p.prochain_test_fuite ?? 0) > j.tour);
  if (tropTot.length && !a.force) throw new Error(`Trop tôt pour un nouvel essai : ${tropTot.map((p) => `${p.nom} (pas avant le tour ${p.prochain_test_fuite})`).join(', ')}. Deux tours après s'être cachés en ville, ${FUITE_ARRETEE_TOURS} après avoir été arrêtés en chemin. Si tu juges qu'ils tentent quand même, ajoute --force "ta raison".`);
  const ids = groupe.map((p) => p.id), mods = [];
  if (groupe.some((p) => p.fuite_eventee_au_tour != null)) mods.push([-1, 'les Noirs sont en alerte depuis une tentative manquée']);
  if (ids.includes('p-larys')) mods.push([3, 'lord Larys les accompagne (passages secrets)']);
  if (a['par-eau'] && j.verite.pions.some((p) => p.camp === 'noirs' && p.nefs && ['embouchure', 'nera-amont'].includes(p.secteur))) mods.push([-2, 'le fleuve est fermé par une escadre']);
  if (a['portes-tenues']) mods.push([-2, 'toutes les portes sont tenues ou surveillées par les Noirs']);
  if (a['dragon-patrouille']) mods.push([-2, 'un dragon noir patrouille au-dessus de la ville']);
  if (ids.includes('p-aegon')) mods.push([-2, 'le groupe porte le roi alité']);
  if (ids.some((i) => ['p-jaehaera', 'p-maelor'].includes(i))) mods.push([-1, 'le groupe emmène un enfant']);
  if (a['garde-royale']) mods.push([1, 'la Garde Royale couvre la fuite']);
  if (a.cerne) mods.push([-3, 'le Donjon Rouge est déjà cerné']);
  // L'INTERCEPTION : une troupe adverse postée dans un lieu que la route traverse. C'est l'arbitre qui dit que la route y
  // passe ; l'outil vérifie seulement que c'est bien une troupe de l'autre camp, et qu'elle est en état d'arrêter quelqu'un.
  let guetteur = null;
  if (a['sur-le-chemin'] != null) {
    if (typeof a['sur-le-chemin'] !== 'string') throw new Error('--sur-le-chemin <pion> : la troupe adverse qui tient ou guette un lieu de la route.');
    guetteur = pion(j, a['sur-le-chemin']);
    if (groupe.some((p) => p.camp === guetteur.camp)) throw new Error(`${guetteur.nom} est du camp de ceux qui fuient : elle ne les arrête pas.`);
    if (['personne', 'tresor'].includes(guetteur.type) || /dragon/.test(guetteur.type || '')) throw new Error(`${guetteur.nom} n'est pas une troupe : --sur-le-chemin veut une troupe postée sur la route (un dragon se dit par --dragon-patrouille).`);
    if (!((guetteur.effectif ?? 1) > 0) || /d[ée]route|rendu|d[ée]truit|an[ée]anti/i.test(`${guetteur.etat || ''} ${guetteur.statut || ''}`)) throw new Error(`${guetteur.nom} n'est pas en état d'arrêter quelqu'un (${guetteur.etat || guetteur.statut || 'plus personne'}).`);
    mods.push([-1, `${guetteur.nom} tient ou guette un lieu de la route`]);
  }
  dire(j, `FUITE — ${groupe.map((p) => p.nom).join(', ')}`);
  for (const [n, pq] of mods) dire(j, `  ${signe(n)}  ${pq}`);
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), 'fuite : 9+ sortis, 6–8 cachés en ville, 5 ou moins arrêtés');
  const statut = d.total >= 9 ? 'sorti de la ville' : d.total >= 6 ? 'caché en ville' : guetteur ? `pris par ${guetteur.nom}` : 'arrêté en chemin';
  if (d.total >= 9) {
    for (const p of groupe) p.dernier_test_fuite = j.tour;
    quitterLaCarte(j, ids, { par: a['par-eau'] ? 'le fleuve' : 'une porte de la ville', raison: 'fuite réussie', statut });
    return;
  }
  for (const p of groupe) {
    p.statut = statut; p.dernier_test_fuite = j.tour;
    p.prochain_test_fuite = j.tour + (d.total >= 6 ? 2 : FUITE_ARRETEE_TOURS);
    if (d.total < 6) p.fuite_eventee_au_tour = j.tour;
    if (d.total < 6 && guetteur) { p.pris_par = guetteur.id; p.pris_au_tour = j.tour; }
    if (d.total >= 6 && d.total < 9 && typeof a['cache-dans'] === 'string') { etatSecteur(j, a['cache-dans']); p.secteur = a['cache-dans']; p.cache = true; }
    changer(j, `${p.nom} : ${statut}${p.statut === 'caché en ville' && p.cache ? ' (' + p.secteur + ')' : ''}`);
  }
  if (d.total >= 6 && d.total < 9) ensuite(j, 'nouveau test dans deux tours ; le réseau peut les trouver.');
  if (d.total < 6) {
    changer(j, `tentative éventée : pas de nouvel essai avant le tour ${j.tour + FUITE_ARRETEE_TOURS}, et −1 aux suivants (les Noirs sont en alerte)`);
    nouvelleDeFuite(j, groupe, 'une fuite arrêtée en chemin');
    if (guetteur) ensuite(j, `PRIS : ${guetteur.nom} les a arrêtés sur la route et les tient. Pose-les là où elle est (poser --pion … --secteur ${guetteur.secteur}) ; le score les compte « pris ». Dis-le aux deux camps : celui qui a pris sait qui il tient.`);
    else ensuite(j, 'ils restent au château — ou sont pris si les Noirs tiennent le lieu.');
    ensuite(j, "L'ALARME CHEZ LES NOIRS : la tentative a fait du bruit (une poterne rouverte, des cavaliers, une barque). Dis-le dans le compte rendu des Noirs — on a tenté de faire sortir quelqu'un du château, par où, sans dire qui si rien ne permet de le savoir — et pose l'observation dans leur vue (\"mj\": true).");
  }
}

// ------------------------------------------------------------------ quitter la carte (outils/sortie.mjs)
// Ôte les pions de la vérité (rangés dans verite.sortis) et des batailles, et le dit.
function quitterLaCarte(j, ids, o) {
  const r = SORTIE.sortir(j.verite, ids, { tour: j.tour, ...o });
  for (const l of r.lignes) changer(j, l);
  const partis = r.sortis.map((p) => p.id);
  if (partis.length) {
    const b = lireOuNul('etat/batailles.json');
    if (b) { const l = SORTIE.retirerDesBatailles(b, partis, { pions: [...j.verite.pions, ...r.sortis] }); if (l.length) { ecrireFichier('etat/batailles.json', b); for (const x of l) changer(j, x); } }
    ensuite(j, "dis la sortie dans le compte rendu de son camp ; l'autre camp ne l'apprend que s'il a pu la voir. Relance vues.mjs.");
  }
  return r;
}
function sortir(j) {
  const ids = liste(a.pions ?? a.pion);
  if (!ids.length) throw new Error('--pions a,b : ceux qui quittent la carte.');
  const pions = ids.map((id) => pion(j, id));
  dire(j, `SORTIE DE CARTE — ${pions.map((p) => p.nom).join(', ')}`);
  const force = typeof a.force === 'string' ? a.force : null;
  for (const p of pions) {
    if (p.a_bord_de && ids.includes(p.a_bord_de)) continue;      // il part avec son navire
    const non = SORTIE.empechement(j.verite, j.carte, p, { dragon: fiche(j, p).famille === 'dragons' });
    if (non && !force) throw new Error(`${non}. Si tu juges qu'il sort quand même, ajoute --force "ta raison".`);
    if (non) dire(j, `  passé outre (${force}) : ${non}`);
  }
  quitterLaCarte(j, ids, { par: typeof a.par === 'string' ? a.par : null, raison: typeof a.raison === 'string' ? a.raison : force });
}
// ENTRER SUR LA CARTE : une troupe qui arrive (l'ost du roi, un renfort, une flotte) entre par un BORD, comme on en sort.
//   entrer --bord <quartier de bord> --camp noirs|verts --lot '[{"id":"…","nom":"…","type":"…","effectif":200, …}]' | fichier.json
//   entrer --bord <quartier de bord> --pions a,b        (des pions déjà dans la vérité, tenus hors carte jusque-là)
// L'outil les pose lui-même SUR le bord de la carte : la marche vers la ville reste à faire, à vue de tous.
function entrer(j) {
  const bord = typeof a.bord === 'string' ? a.bord : null;
  if (!bord) throw new Error(`--bord <quartier> : le quartier de bord par où l'on entre (${SORTIE.bords(j.carte).join(', ')}).`);
  etatSecteur(j, bord);
  const force = typeof a.force === 'string' ? a.force : null;
  if (!SORTIE.estBord(j.carte, bord)) {
    if (!force) throw new Error(`« ${bord} » ne touche pas le bord de la carte : on n'entre que par ${SORTIE.bords(j.carte).join(', ')}. Si tu juges qu'une troupe paraît ailleurs (un souterrain, une trahison), ajoute --force "ta raison".`);
  }
  const bornes = lireOuNul('echelles/ville.json')?.bornes || null;
  let arrivants = [];
  if (a.lot !== undefined) {
    let lot;
    try { const brut = String(a.lot).trim(); lot = JSON.parse(brut.startsWith('[') ? brut : fs.readFileSync(path.isAbsolute(brut) ? brut : path.join(RACINE, brut), 'utf8')); }
    catch (e) { throw new Error(`--lot : ni un fichier JSON lisible ni une liste JSON (${e.message}).`); }
    if (!Array.isArray(lot) || !lot.length) throw new Error('--lot : une liste [{"id":"…","nom":"…","type":"…","effectif":N}, …] est attendue.');
    const camp = a.camp;
    if (!['noirs', 'verts'].includes(camp)) throw new Error('--camp noirs | verts : le camp des arrivants.');
    // tout le lot ou rien
    for (const o of lot) {
      if (!o.id || !o.nom || !o.type) throw new Error('--lot : chaque arrivant porte id, nom et type.');
      if (j.verite.pions.some((p) => p.id === o.id) || lot.filter((x) => x.id === o.id).length > 1) throw new Error(`Le pion « ${o.id} » existe déjà.`);
      if (!fiche(j, o).famille) throw new Error(`Type inconnu : « ${o.type} » (pion ${o.id}).`);
      if (!(nombre(o.effectif, 0) > 0)) throw new Error(`--lot : effectif attendu pour ${o.id}.`);
    }
    const autre = camp === 'noirs' ? 'verts' : 'noirs';
    for (const o of lot) {
      const p = { moral: 7, fatigue: 0, etat: 'en ordre', a_bord_de: null, ...o, effectif: nombre(o.effectif), effectif_depart: nombre(o.effectif_depart, nombre(o.effectif)), camp, [`connu_des_${autre}`]: o[`connu_des_${autre}`] ?? 'non' };
      j.verite.pions.push(p); arrivants.push(p);
    }
  } else {
    const ids = liste(a.pions ?? a.pion);
    if (!ids.length) throw new Error('--lot […] pour des pions nouveaux, ou --pions a,b pour des pions déjà dans la vérité.');
    arrivants = ids.map((id) => pion(j, id));
  }
  dire(j, `ENTRÉE SUR LA CARTE — ${arrivants.map((p) => p.nom).join(', ')}`);
  if (force && !SORTIE.estBord(j.carte, bord)) dire(j, `  passé outre (${force}) : « ${bord} » n'est pas un quartier de bord`);
  arrivants.forEach((p, i) => {
    const pt = SORTIE.estBord(j.carte, bord) ? SORTIE.pointDEntree(j.carte, bornes, bord, i) : null;
    p.secteur = bord; delete p.en_marche; delete p.suite_a_faire; delete p.lieu;
    if (pt) { p.x = pt.x; p.y = pt.y; } else { delete p.x; delete p.y; }
    p.posture = typeof a.posture === 'string' ? a.posture : (p.posture && p.posture !== 'absent' ? p.posture : 'entre sur la carte');
    p.arrive_au_tour = j.tour; p.marche_au_tour = j.tour; p.entre_par = bord; delete p.arrivee;
    changer(j, `${p.nom} : entre par ${bord}${pt?.cote ? ' (bord ' + pt.cote + ')' : ''}${pt ? ', à ' + pt.x + ', ' + pt.y : ''}`);
  });
  ensuite(j, "dis l'arrivée dans le compte rendu de son camp ; l'autre camp ne l'apprend que par ce qu'il voit (relance vues.mjs). Les arrivants sont AU BORD : leur marche vers la ville se fait par leurs ordres, tour après tour, et se voit.");
}
// À la fin du tour : un pion arrivé ce tour ailleurs qu'à un bord, sans être passé par `entrer`, est signalé.
function arriveesHorsBord(j) {
  const mal = j.verite.pions.filter((p) => p.arrive_au_tour === j.tour && !p.entre_par && p.secteur && !p.a_bord_de && !SORTIE.estBord(j.carte, p.secteur));
  if (!mal.length) return;
  dire(j, `  ARRIVÉE HORS DU BORD : ${mal.map((p) => p.nom + ' (' + p.secteur + ')').join(', ')} — on n'entre sur la carte que par un bord.`);
  ensuite(j, `fais entrer ces arrivants par un bord : node outils/resoudre.mjs entrer --bord <${SORTIE.bords(j.carte).join(' | ')}> --pions ${mal.map((p) => p.id).join(',')}`);
}
// À la fin du tour : les troupes qui ont reçu l'ordre de quitter le champ de bataille et qui sont au bord, sans ennemi au contact, sortent.
function sortiesOrdonnees(j) {
  const NN = String(j.tour).padStart(2, '0'), veulent = new Set();
  let fichiers = []; try { fichiers = fs.readdirSync(path.join(RACINE, 'ordres')).filter((f) => f.startsWith(`tour-${NN}-`) && f.endsWith('.json')); } catch { /* pas d'ordres */ }
  for (const f of fichiers) for (const o of (lireOuNul(`ordres/${f}`)?.ordres || [])) {
    if (o?.verbe?.id !== 'quitter-la-carte') continue;
    for (const id of [o.unite?.id, ...((o.bataille?.membres) || []).map((m) => m?.id ?? m)].filter(Boolean)) veulent.add(id);
  }
  // un ordre d'un tour passé tient encore : la troupe en garde la posture
  for (const p of j.verite.pions) if (p.posture === 'quitte le champ de bataille') veulent.add(p.id);
  for (const id of veulent) {
    const p = j.verite.pions.find((x) => x.id === id);
    if (!p || p.a_bord_de) continue;
    const non = SORTIE.empechement(j.verite, j.carte, p, { dragon: fiche(j, p).famille === 'dragons' });
    if (non) { dire(j, `  ${p.nom} veut quitter la carte, pas encore : ${non}`); continue; }
    quitterLaCarte(j, [id], { raison: 'a quitté le champ de bataille sur ordre' });
  }
}

// Le réseau d'un camp peut apprendre qu'une personne clé de l'autre camp a quitté la ville : un jet par tour et par camp
// qui a un réseau debout. 2d6, 9 ou plus ; +1 si la sortie a six tours, +2 si elle en a douze (la nouvelle court).
// Réussi : chaque personne sortie depuis un tour au moins est notée « sortie_connue_de » pour ce camp (outils/vues.mjs).
function reseauxApprennent(j) {
  const v = j.verite, tous = [...v.pions, ...(v.sortis || [])];
  const sortieAu = (p) => p.sorti?.tour ?? p.dernier_test_fuite ?? j.tour - 12;
  for (const campR of ['noirs', 'verts']) {
    const reseau = v.pions.find((p) => p.camp === campR && fiche(j, p).famille === 'reseaux' && !/pris|détruit|démantel|mort|rendu/i.test(`${p.etat || ''} ${p.statut || ''} ${p.posture || ''}`));
    if (!reseau) continue;
    const partis = tous.filter((p) => p.camp && p.camp !== campR && p.type === 'personne' && (p.sorti || /sorti de la ville/i.test(p.statut || '')) && p.sortie_connue_de?.[campR] == null && j.tour - sortieAu(p) >= 1);
    if (!partis.length) continue;
    const depuis = Math.max(...partis.map((p) => j.tour - sortieAu(p))), mod = depuis >= 12 ? 2 : depuis >= 6 ? 1 : 0;
    dire(j, `  le réseau des ${campR} (${reseau.nom}) cherche qui a quitté la ville${mod ? ` : ${signe(mod)}, la sortie a ${depuis} tours` : ''}`);
    const d = jet(j, '2d6', mod, `réseau des ${campR} : 9+ il apprend les sorties`);
    if (d.total < 9) continue;
    for (const p of partis) { (p.sortie_connue_de ||= {})[campR] = j.tour; changer(j, `${p.nom} : les ${campR} savent par leur réseau qu'il a quitté la ville (pas où il est)`); }
    ensuite(j, `dis-le dans le compte rendu des ${campR} : leur réseau a appris ces départs. vues.mjs le montrera.`);
    nouvelleDeFuite(j, partis, `le réseau des ${campR} l'a appris et le répand`);
  }
}

// ------------------------------------------------------------------ poser un pion
// Les marques dont les comptes d'aube ont besoin : troupe sommée, troupe enfermée, secteur apaisé.
function marquer(j) {
  const p = pion(j, a.pion), jour = j.verite.horloge?.jour ?? null;
  dire(j, `MARQUER — ${p.nom}`);
  if (a.sommee) { p.sommee = true; changer(j, `${p.nom} : sommée`); }
  if (a.enfermee) { if (jour == null) throw new Error("Horloge non réglée : fin-de-tour --regler-jour J --regler-heure H."); if (p.enfermee_au_jour == null) { p.enfermee_au_jour = jour; changer(j, `${p.nom} : enfermée depuis le jour ${jour}`); } else dire(j, `  déjà enfermée depuis le jour ${p.enfermee_au_jour}`); }
  if (a.libre) { delete p.enfermee_au_jour; delete p.sommee; changer(j, `${p.nom} : plus enfermée ni sommée`); }
  if (!a.sommee && !a.enfermee && !a.libre) throw new Error('--sommee, --enfermee ou --libre.');
}
function apaiser(j) {
  const jour = j.verite.horloge?.jour;
  if (jour == null) throw new Error("Horloge non réglée : fin-de-tour --regler-jour J --regler-heure H.");
  for (const id of liste(a.secteur)) { const s = etatSecteur(j, id); s.apaise_au_jour = jour; changer(j, `secteur ${id} : apaisé ou ravitaillé au jour ${jour} (la colère ne montera pas à la prochaine aube)`); }
  if (!liste(a.secteur).length) throw new Error('--secteur (un ou plusieurs, séparés par des virgules).');
}
// LA FAVEUR DU PEUPLE (chapitre 12). Un geste d'un camp pour les habitants d'un quartier : la colère tournée contre lui
// baisse de 1 ; s'il n'y en a pas (ou plus), elle monte de 1 contre l'AUTRE camp. Un seul geste compte par quartier et par tour.
const AUTRE_CAMP = { noirs: 'verts', verts: 'noirs' };
function gesteDeFaveur(j, id, camp, raison) {
  const autre = AUTRE_CAMP[camp];
  if (!autre) throw new Error('--camp noirs ou verts.');
  const s = etatSecteur(j, id);
  const hGeste = Math.max(0, Math.floor(Number(a.heure) || 1) - 1);      // --heure N : la Nième heure du tour (un geste compte par quartier et par heure)
  if (s.faveur_au_tour === j.tour && (s.faveur_a_l_heure ?? 0) === hGeste) { dire(j, `  secteur ${id} : un geste a déjà compté cette heure${heuresDuTour() > 1 ? ` (le tour en dure ${heuresDuTour()} : --heure N pour une autre)` : ''}, celui-ci ne change rien`); return false; }
  s.faveur_au_tour = j.tour; s.faveur_a_l_heure = hGeste;
  const pq = raison ? ` (${raison})` : '';
  const f = faveurPour(s, camp);      // la même règle que partout (outils/colere.mjs)
  if (f.effet === 'baisse') changer(j, `secteur ${id} : les habitants savent gré aux ${camp}${pq} — colère contre eux ${s.colere}`);
  else if (f.effet === 'rien') dire(j, `  secteur ${id} : la colère vise un autre que les deux camps, le geste ne change rien`);
  else changer(j, `secteur ${id} : FAVEUR aux ${camp}${pq} — colère ${s.colere} contre les ${autre}`);
  return true;
}
// Ce que le moteur compte SEUL de la faveur, à la fin du tour.
// Les pions mêlés à un combat ou à un tir ce tour (lus dans mj/calculs.jsonl).
function meleDuTour(j) {
  const m = new Set();
  // EN MÊLÉE CE TOUR (pour la tenue des quartiers et le feu combattu) : on se bat DANS un quartier, pas de loin.
  // Un tir ne compte que si le tireur et la cible sont dans le même quartier ; un combat, ses défenseurs, et ses assaillants
  // s'ils se battent dans leur propre quartier. Les lignes de l'horloge (source « horloge ») disent elles-mêmes qui (melee).
  const ou = (id) => j.verite.pions.find((p) => p.id === id)?.secteur || null;
  const ids = (c, opt) => (new RegExp(`--${opt}\\s+(\\S+)`).exec(c)?.[1] || '').split(',').filter(Boolean);
  for (const l of lireLignes('mj/calculs.jsonl')) {
    if (l.tour !== j.tour) continue;
    if (Array.isArray(l.melee)) { for (const x of l.melee) m.add(x); continue; }
    const c = String(l.commande || '');
    if (/^tir\b/.test(c)) { const [t] = ids(c, 'tireur'), [k] = ids(c, 'cible'); if (t && k && ou(t) && ou(t) === ou(k)) { m.add(t); m.add(k); } continue; }
    if (/^combat\b/.test(c)) { const def = ids(c, 'defenseurs'), att = ids(c, 'attaquants'), s = ids(c, 'secteur')[0] || ou(def[0]); for (const x of def) m.add(x); for (const x of att) if (!s || ou(x) === s) m.add(x); continue; }
    if (/^(porte|duel|fuite|dragon|scorpions|poursuite)\b/.test(c)) for (const x of c.split(/[\s,]+/)) m.add(x);
  }
  return m;
}
const HORS_JEU = ['rendu', 'abattu', 'détruite', 'en déroute'];
const troupeDebout = (j, p) => p.effectif > 0 && !HORS_JEU.includes(p.etat) && !p.a_bord_de && fiche(j, p).famille === 'troupes';
// Qui combat le feu : les troupes qui ont reçu ce tour l'ordre « éteindre le feu » (feuilles du tour), debout, hors combat,
// dans un quartier qui brûle. Rend { secteur: camp } ; 'deux' si les deux camps s'y emploient (le feu est combattu, personne n'en a le mérite).
function pompiersDuTour(j, mele) {
  const NN = String(j.tour).padStart(2, '0'), par = {};
  let noms = [];
  try { noms = fs.readdirSync(path.join(RACINE, 'ordres')).filter((n) => n.startsWith(`tour-${NN}-`) && n.endsWith('.json')); } catch { return par; }
  for (const n of noms) {
    const feuille = lireOuNul(`ordres/${n}`);
    for (const o of feuille?.ordres || []) {
      if (o?.verbe?.id !== 'eteindre-feu') continue;
      const ids = o.bataille?.membres?.length ? o.bataille.membres.map((m) => m.id) : [o.unite?.id];
      for (const id of ids) {
        const p = j.verite.pions.find((x) => x.id === id);
        if (!p || !troupeDebout(j, p) || mele.has(p.id) || !(j.verite.secteurs[p.secteur]?.feu >= 1)) continue;
        par[p.secteur] = par[p.secteur] && par[p.secteur] !== p.camp ? 'deux' : p.camp;
      }
    }
  }
  return par;
}
// Le quartier tenu : un camp seul dans un quartier de la ville, avec une troupe réglée (qualité 3 ou plus), sans combat et sans
// incendie, deux fins de tour de suite, alors que le quartier n'était pas à lui : un geste, une fois par changement de mains.
// Au départ la ville est au défenseur (les Verts) : il n'y gagne rien à tenir ce qui est déjà à lui.
const QUARTIER_HABITE = new Set(['ville', 'faubourg', 'port']);
function quartiersTenus(j, mele) {
  for (const [id, s] of Object.entries(j.verite.secteurs)) {
    if (!QUARTIER_HABITE.has(secteurCarte(j, id)?.nature)) continue;
    // QUI LE TIENT : le camp qui le DOMINE — seul, ou à quatre contre un (outils/vivres.mjs, domine : la même règle que pour
    // nourrir les habitants) —, avec une troupe réglée (qualité 3 ou plus), en ordre et à l'arrêt.
    const la = j.verite.pions.filter((p) => p.secteur === id && p.camp && troupeDebout(j, p));
    const dom = la.length ? domineQuartier(j.verite, id) : null;
    const camps = dom ? [dom] : [];
    const maitre = s.tenu_par || 'verts';
    const tient = camps.length === 1 && AUTRE_CAMP[camps[0]] && la.some((p) => p.camp === camps[0] && (fiche(j, p).qualite || 3) >= 3 && !p.en_marche && !/[ée]branl/i.test(p.etat || ''));
    const trouble = s.feu >= 2 || la.some((p) => mele.has(p.id));
    if (!tient || camps[0] === maitre) { delete s.tenue; continue; }
    if (s.tenue?.camp !== camps[0]) { if (!trouble) s.tenue = { camp: camps[0], depuis: j.tour }; else delete s.tenue; continue; }
    // UN TOUR DE COMBAT OU DE FEU SUSPEND LA TENUE, il ne l'efface pas : il faut deux fins de tour calmes, pas forcément de suite
    if (trouble) { if (s.tenue.suspendue_au_tour !== j.tour) { s.tenue.suspendue_au_tour = j.tour; s.tenue.depuis += 1; } continue; }
    if (s.tenue.vu_au_tour === j.tour || j.tour - s.tenue.depuis < 1) continue;
    s.tenue.vu_au_tour = j.tour;
    if (gesteDeFaveur(j, id, camps[0], "ils tiennent le quartier en ordre, et l'autre camp n'y est plus qu'un reste")) { s.tenu_par = camps[0]; delete s.tenue; }
  }
}
// LES SEPTONS ET PRÊCHEURS (livret, soutiens). Dans le quartier habité où ils se tiennent, hors du combat, ils font monter
// ou descendre sa colère de 1d3 par tour. Ils n'agissent que là où ils sont : un ordre qui les laisse au camp ne fait rien.
// Une foule déjà en émeute (colère 5 ou plus) ne les écoute plus. Ce n'est pas le geste de faveur du quartier.
function precher(j) {
  const p = pion(j, a.pion);
  if (p.type !== 'septons') throw new Error(`${p.nom} ne prêche pas : --pion doit être un pion de septons et prêcheurs.`);
  if (!(p.effectif > 0) || HORS_JEU.includes(p.etat) || p.a_bord_de) throw new Error(`${p.nom} n'est pas en état de prêcher.`);
  if (p.en_marche) throw new Error(`${p.nom} est en marche : on ne prêche qu'arrêté, dans le quartier où l'on est.`);
  if (p.preche_au_tour === j.tour) throw new Error(`${p.nom} a déjà prêché ce tour.`);
  const sens = String(a.sens || '');
  if (!['attiser', 'apaiser'].includes(sens)) throw new Error('--sens attiser (la colère monte contre l\'autre camp) ou apaiser (elle baisse).');
  const id = p.secteur, nature = secteurCarte(j, id)?.nature;
  dire(j, `PRÊCHE — ${p.nom} ${sens === 'attiser' ? 'attise' : 'apaise'} le secteur ${id}`);
  if (!QUARTIER_HABITE.has(nature)) { dire(j, `  ${id} n'est pas un quartier habité (${nature || 'inconnu'}) : il n'y a personne à prêcher ici. Les septons n'agissent que dans le quartier, le faubourg ou le port où ils se tiennent`); ensuite(j, `dis aux ${p.camp} que leurs septons n'ont personne à qui parler là où ils sont : il faut d'abord les y mener.`); return; }
  const mele = meleDuTour(j);
  if (j.verite.pions.some((q) => q.secteur === id && mele.has(q.id))) { dire(j, `  on se bat dans ${id} ce tour : personne n'écoute un prêche`); return; }
  const s = etatSecteur(j, id);
  p.preche_au_tour = j.tour;
  // La chronologie date le début effectif d'un prêche ; sans --minute, on reprend son ticket par pion.
  const dureeTour = heuresDuTour();
  const chrono = lireOuNul(`mj/chronologie-tour-${String(j.tour).padStart(2, '0')}.json`);
  const ticket = chrono?.tickets?.find((t) => t.pions?.includes(p.id) && (t.motifs || []).some((m) => /pr[ée]cher/i.test(m)));
  const minuteBrute = a.minute === undefined ? Number(ticket?.minute ?? 0) : nombre(a.minute, 0);
  const minuteDebut = Math.max(0, Math.min(dureeTour * 60, Math.floor(Number.isFinite(minuteBrute) ? minuteBrute : 0)));
  // Un jet par heure COMPLÈTE de prêche après son début ; un ordre tardif ne reçoit pas l'heure déjà écoulée.
  // Le prêche s'arrête quand la foule est en émeute (elle n'écoute plus) ou quand il n'y a plus de colère à apaiser.
  const demandees = Math.max(0, Math.min(24, Math.floor(nombre(a.heures, dureeTour))));
  const disponibles = Math.floor((dureeTour * 60 - minuteDebut) / 60);
  const H = Math.min(demandees, disponibles);
  if (H === 0) { dire(j, `  prêche commencé à la minute ${minuteDebut} : il ne reste aucune heure complète sur les ${dureeTour} h du tour ; aucun jet`); return; }
  if (H > 1) dire(j, `  il reste ${H} heures complètes de prêche sur les ${dureeTour} heures du tour : un jet par heure`);
  else if (H < dureeTour) dire(j, `  prêche commencé à la minute ${minuteDebut} : ${H} heure complète de prêche reste sur les ${dureeTour} h du tour`);
  for (let h = 1; h <= H; h++) {
    const tete = H > 1 ? `heure ${h} : ` : '';
    if ((s.colere || 0) >= 6) { dire(j, `  ${tete}${direColere(s)} : la foule est en émeute et n'écoute plus les septons`); return; }
    if (sens !== 'attiser' && !(s.colere > 0)) { dire(j, `  ${tete}le quartier est calme : il n'y a plus rien à apaiser`); return; }
    const d = jet(j, '1d3', 0, `prêche de ${p.nom} dans ${id}${H > 1 ? `, heure ${h}` : ''}`).total;
    if (sens === 'attiser') {
      const contre = AUTRE_CAMP[a.contre] ? a.contre : AUTRE_CAMP[p.camp];
      monterColere(s, d, contre);
      changer(j, `secteur ${id} : ${tete}les septons des ${p.camp} attisent la colère contre les ${contre}, +${d} → ${direColere(s)}`);
    } else {
      s.colere = Math.max(0, (s.colere || 0) - d); if (!s.colere) s.contre = null;
      changer(j, `secteur ${id} : ${tete}les septons des ${p.camp} apaisent le quartier, −${d} → ${direColere(s)}`);
    }
  }
}
function faveur(j) {
  if (!liste(a.secteur).length) throw new Error('--secteur (un ou plusieurs, séparés par des virgules) et --camp.');
  for (const id of liste(a.secteur)) gesteDeFaveur(j, id, a.camp, typeof a.raison === 'string' ? a.raison : '');
}
// Une barricade : des heures de travail d'une troupe, jamais au contact (chapitre 8).
const BARRICADE = { hommes: 100, heures_avec_macons: 1, heures_sans_macons: 2 };
function barricader(j) {
  const p = pion(j, a.pion), cle = a.lieu;
  if (typeof cle !== 'string') throw new Error('--pion et --lieu "clé du passage".');
  const auContact = Object.keys(j.verite.combats).find((k) => cleProche(k) === cleProche(cle));
  if (auContact) throw new Error(`On se bat sur « ${auContact} » : une barricade ne se monte ni ne se refait au contact. Il faut un passage en arrière.`);
  if (Object.keys(j.verite.combats).length) dire(j, `  (passages où l'on se bat en ce moment : ${Object.keys(j.verite.combats).join(' ; ')} — si « ${cle} » est l'un d'eux sous un autre nom, annule)`);
  if (p.occupe_au_tour === j.tour) throw new Error(`${p.nom} a déjà son tour pris par un autre travail.`);
  // LE PRIX. Une troupe d'au moins BARRICADE.hommes (des maçons, même une poignée), et des heures de travail : une avec
  // des maçons (la troupe en est, ou il y en a de son camp dans le quartier), deux sans. Les heures du tour comptent
  // toutes : un tour d'accalmie de deux heures finit une barricade, un tour d'une heure sans maçons la commence.
  const macon = (q) => q.type === 'macons';
  if (!macon(p) && !(p.effectif >= BARRICADE.hommes)) throw new Error(`${p.nom} n'a que ${p.effectif || 0} hommes : une barricade demande une troupe d'au moins ${BARRICADE.hommes} hommes, ou des maçons.`);
  if (HORS_JEU.includes(p.etat) || p.a_bord_de || p.en_marche) throw new Error(`${p.nom} n'est pas en état de barricader (en marche, à bord ou hors de combat).`);
  const avecMacons = macon(p) || j.verite.pions.some((q) => macon(q) && q.camp === p.camp && q.secteur === p.secteur && q.effectif > 0 && !HORS_JEU.includes(q.etat));
  const B = (j.verite.barricades ??= {}), k = Object.keys(B).find((x) => cleProche(x) === cleProche(cle)) || cle, deja = B[k];
  if (deja && deja.etat !== 'commencee') throw new Error(`Il y a déjà une barricade à « ${k} » (montée au tour ${deja.tour}).`);
  const dues = avecMacons ? BARRICADE.heures_avec_macons : BARRICADE.heures_sans_macons, H = Math.max(1, Math.floor(Number(a.heures) || heuresDuTour()));
  const faites = (deja?.heures || 0) + H, finie = faites >= dues;
  p.occupe_au_tour = j.tour;
  B[k] = { tour: j.tour, par: p.id, camp: p.camp, secteur: p.secteur, etat: finie ? 'finie' : 'commencee', heures: Math.min(faites, dues), heures_dues: dues };
  dire(j, `BARRICADE — ${p.nom} à « ${k} » : ${dues} heure(s) de travail (${avecMacons ? 'avec des maçons' : 'sans maçons'}), ${Math.min(faites, dues)} faite(s)`);
  if (finie) changer(j, `barricade FINIE à « ${k} » par ${p.nom}, qui ne fait rien d'autre ce tour. Elle ne compte au combat que tenue par une troupe (--barricade) ; non gardée, l'ennemi la défait en entrant`);
  else { changer(j, `barricade COMMENCÉE à « ${k} » par ${p.nom} (${faites} heure sur ${dues}) : elle ne compte pas encore au combat`); ensuite(j, `la finir au tour prochain : la même commande, si ${p.nom} y reste et que l'on ne s'y bat pas`); }
}
// Ranger une bataille en formation autour d'un point (page/formation.js). Si des troupes amies tiennent déjà la place,
// la bataille se range derrière elles.
function ranger(j) {
  if (a.x === undefined || a.y === undefined) throw new Error('--x N --y N : le point de l\'ordre.');
  const formation = typeof a.formation === 'string' ? a.formation : 'ligne';
  if (!FORMATIONS[formation]) throw new Error(`--formation : ${Object.keys(FORMATIONS).join(', ')}.`);
  let ids = liste(a.pions), nom = 'les troupes désignées';
  if (typeof a.bataille === 'string') {
    const B = lireOuNul('etat/batailles.json') || {};
    const b = [...(B.noirs || []), ...(B.verts || [])].find((x) => x.id === a.bataille);
    if (!b) throw new Error(`Bataille inconnue : ${a.bataille}.`);
    ids = b.membres; nom = `« ${b.nom} »`;
  }
  if (!ids.length) throw new Error('--bataille <id> ou --pions a,b,c.');
  const tous = ids.map((id) => pion(j, id));
  const hors = (p) => ['en déroute', 'rendu', 'détruit', 'détruite'].includes(p.etat) || p.a_bord_de || !p.secteur;
  const dest = typeof a.secteur === 'string' ? a.secteur : null;
  if (dest) etatSecteur(j, dest);
  // sans --secteur, on ne range que les troupes déjà dans le quartier de la troupe de tête : les autres sont encore en route
  const tete = tous.find((p) => !hors(p));
  if (!tete) throw new Error('Aucune troupe de cette bataille n\'est en état d\'être rangée.');
  const la = tous.filter((p) => !hors(p) && (dest || p.secteur === tete.secteur));
  const pas = tous.filter((p) => !la.includes(p));
  const point0 = [nombre(a.x), nombre(a.y)];
  const centre = (p) => (p.x != null && p.y != null ? [p.x, p.y] : secteurCarte(j, p.secteur)?.centre || point0);
  let face;
  if (a['face-x'] !== undefined && a['face-y'] !== undefined) face = faceVers(point0, [nombre(a['face-x']), nombre(a['face-y'])]);
  else {
    // à défaut : dans le sens de la marche (du milieu de la bataille vers le point) ; sur place, vers le nord
    const m = la.map(centre).reduce((s, c) => [s[0] + c[0] / la.length, s[1] + c[1] / la.length], [0, 0]);
    face = Math.hypot(point0[0] - m[0], point0[1] - m[1]) > 60 ? faceVers(m, point0) : [0, -1];
  }
  const troupes = la.map((p) => ({ id: p.id, type: p.type, categorie: fiche(j, p).famille, effectif: p.effectif }));
  const amis = j.verite.pions.filter((q) => q.camp === tete.camp && !ids.includes(q.id) && q.x != null && q.y != null && !q.a_bord_de);
  let point = point0, r = placer({ point, face, formation, troupes }), recule = 0;
  for (let essai = 0; essai < 8; essai++) {
    const gene = r.places.some((pl) => amis.some((q) => Math.hypot(pl.x - q.x, pl.y - q.y) < Math.max(35, pl.largeur / 2)));
    if (!gene) break;
    const pasR = r.emprise.profondeur + 30; recule += pasR;
    point = [Math.round(point[0] - face[0] * pasR), Math.round(point[1] - face[1] * pasR)];
    r = placer({ point, face, formation, troupes });
  }
  dire(j, `RANGER — ${nom}, ${FORMATIONS[formation].nom.toLowerCase()} (${FORMATIONS[formation].dit}) : front ${r.emprise.front} m, profondeur ${r.emprise.profondeur} m${recule ? ` ; la place est tenue par des troupes amies, la bataille se range ${recule} m derrière` : ''}`);
  for (const pl of r.places) {
    const p = la.find((x) => x.id === pl.id);
    if (dest && p.secteur !== dest) { p.marche_au_tour = j.tour; delete p.en_marche; delete p.suite_a_faire; p.secteur = dest; }
    p.x = pl.x; p.y = pl.y; p.formation = { id: formation, rang: pl.rang };
    for (const c of ['posture', 'lieu']) if (typeof a[c] === 'string') p[c] = a[c];
    changer(j, `${p.nom} : ${pl.rang}, à ${pl.x}, ${pl.y}`);
  }
  if (pas.length) dire(j, `  pas rangées (ailleurs, à bord ou hors de combat) : ${pas.map((p) => p.nom).join(', ')}`);
}
function poser(j) {
  if (a.lot === undefined) return poserUn(j, a);
  let lot;
  try { const brut = String(a.lot).trim(); lot = JSON.parse(brut.startsWith('[') ? brut : fs.readFileSync(path.isAbsolute(brut) ? brut : path.join(RACINE, brut), 'utf8')); }
  catch (e) { throw new Error(`--lot : ni un fichier JSON lisible ni une liste JSON (${e.message}).`); }
  if (!Array.isArray(lot) || !lot.length) throw new Error('--lot : une liste [{"pion":"…", …}, …] est attendue.');
  const communs = Object.fromEntries(Object.entries(a).filter(([k]) => !['_', 'lot', 'pion', 'essai'].includes(k)));
  // tout le lot ou rien : un pion inconnu arrête avant la première écriture
  for (const o of lot) pion(j, o.pion ?? o.id);
  j.pionsPosesCollectivement = [];
  for (const o of lot) {
    const id = o.pion ?? o.id;
    poserUn(j, { ...communs, ...o, pion: id, 'a-bord-de': o['a-bord-de'] ?? o.a_bord_de ?? communs['a-bord-de'], 'pour-les-siens': o['pour-les-siens'] ?? o.pour_les_siens ?? communs['pour-les-siens'] });
    j.pionsPosesCollectivement.push(id);
  }
  dire(j, `  ${lot.length} pion(s) posé(s) en un appel.`);
}
function poserUn(j, a) {
  const p = pion(j, a.pion);
  const avantPose = { x: p.x, y: p.y, secteur: p.secteur };      // pour savoir si un dragon a volé (plus bas)
  // CONSIGNE EXÉCUTABLE : une batterie peut garder ses traits pour les dragons ; l'arbitre
  // pose ou lève cette restriction au moment où il applique la consigne reçue.
  if (a['tir-reserve'] !== undefined) {
    if (!/scorpion/i.test(String(p.type || '')) || !p.engins) throw new Error(`${p.nom} n'est pas une batterie de scorpions : --tir-reserve ne s'applique qu'à elle.`);
    if (a['tir-reserve'] === 'dragons') { p.tir_reserve = 'dragons'; changer(j, `${p.nom} : traits réservés aux dragons ; aucun tir contre une cible terrestre`); }
    else if (a['tir-reserve'] === 'aucun') { delete p.tir_reserve; changer(j, `${p.nom} : réserve de tirs levée explicitement`); }
    else throw new Error('--tir-reserve dragons | aucun.');
  }
  // ce que son camp croit de lui : on fige ce qu'il était AVANT ce changement, avec le texte donné pour lieu
  if (a['pour-les-siens'] === 'rien') { delete p.pour_les_siens; changer(j, `${p.nom} : son camp sait désormais ce qu'il en est`); }
  else if (typeof a['pour-les-siens'] === 'string') {
    p.pour_les_siens = { secteur: p.secteur, x: p.x ?? null, y: p.y ?? null, posture: p.posture ?? null, etat: p.etat ?? null, statut: p.statut ?? null, garde: p.garde ?? null, a_bord_de: p.a_bord_de ?? null, ...(p.pour_les_siens || {}), lieu: a['pour-les-siens'] };
    changer(j, `${p.nom} : son camp le croit toujours « ${a['pour-les-siens']} » (vues.mjs le lui montrera ainsi jusqu'à --pour-les-siens rien)`);
  }
  if (typeof a.secteur === 'string') { etatSecteur(j, a.secteur); if (p.secteur !== a.secteur) { p.marche_au_tour = j.tour; delete p.en_marche; delete p.suite_a_faire; delete p.x; delete p.y; } p.secteur = a.secteur; }
  if (a.x !== undefined && a.y !== undefined) { p.x = nombre(a.x); p.y = nombre(a.y); }
  // UN PION N'A DE POSTES QUE DANS LE CHÂTEAU : reposé ailleurs (secteur ou point), ses postes du plan (outils/chateau.mjs) ne valent
  // plus — sinon le dessin et vues.mjs le croient encore à son ancien poste
  if ((typeof a.secteur === 'string' || (a.x !== undefined && a.y !== undefined)) && Array.isArray(p.postes) && p.postes.length && !ENCEINTES_FEU.includes(p.secteur)) { delete p.postes; changer(j, `${p.nom} : posé hors du château — ses postes du plan sont retirés`); }
  // LE POINT POSÉ : là où l'arbitre a mis ou laissé le pion. vues.mjs ne le ramène pas au centre du secteur tant que le
  // pion est resté près de ce point, dans ce secteur — même si le point tombe hors du disque du secteur (pied d'un mur).
  if (Number.isFinite(p.x) && Number.isFinite(p.y)) p.point_pose = { x: p.x, y: p.y, secteur: p.secteur }; else delete p.point_pose;
  for (const c of ['posture', 'etat', 'lieu', 'statut']) if (typeof a[c] === 'string') p[c] = a[c];
  // ce que l'ennemi voit de cette troupe quand il la voit (outils/posture-vue.mjs) : « aucune » = rien ; « auto » = déduit de la posture
  if (typeof a['posture-vue'] === 'string') { if (a['posture-vue'] === 'auto') delete p.posture_vue; else p.posture_vue = a['posture-vue']; changer(j, `${p.nom} : l'ennemi qui le voit lit « ${p.posture_vue ?? 'déduit de la posture'} »`); }
  // un camp apprend qu'une personne a quitté la ville (outils/vues.mjs, sortieSue)
  if (typeof a['sortie-connue-de'] === 'string') {
    if (!['noirs', 'verts'].includes(a['sortie-connue-de'])) throw new Error('--sortie-connue-de noirs | verts.');
    (p.sortie_connue_de ||= {})[a['sortie-connue-de']] = j.tour;
    changer(j, `${p.nom} : les ${a['sortie-connue-de']} savent qu'il a quitté la ville (pas où il est)`);
    if (p.camp && p.camp !== a['sortie-connue-de']) nouvelleDeFuite(j, [p], `les ${a['sortie-connue-de']} l'ont appris et le répandent`);
  }
  // un engin pris que le preneur sert : il tire désormais pour ce camp (outils/auto.mjs, campEngin)
  if (typeof a['servie-par'] === 'string') {
    if (a['servie-par'] === 'aucun') { delete p.servie_par; changer(j, `${p.nom} : plus personne ne la sert`); }
    else {
      if (!['noirs', 'verts'].includes(a['servie-par'])) throw new Error('--servie-par noirs | verts | aucun.');
      if (!p.engins) throw new Error(`${p.nom} n'a pas d'engins : --servie-par ne vaut que pour une batterie.`);
      p.servie_par = a['servie-par'];
      changer(j, `${p.nom} : servie par les ${p.servie_par} — elle tire pour eux et garde leurs dragons posés`);
    }
  }
  if (typeof a['a-bord-de'] === 'string') p.a_bord_de = a['a-bord-de'] === 'aucun' ? null : pion(j, a['a-bord-de']).id;
  // UN DRAGON DÉPLACÉ A VOLÉ : il s'entend ce tour (outils/vues.mjs, dragon_entendu_m), même reposé à la fin du tour et même de
  // nuit. On sait vers où, pas où au juste. Sans cette marque, seule la prose de la posture le disait, et « posée rive sud » se taisait.
  if (fiche(j, p).famille === 'dragons' && !a.silence) {
    const d = [avantPose.x, avantPose.y, p.x, p.y].every(Number.isFinite) ? Math.hypot(p.x - avantPose.x, p.y - avantPose.y) : null;
    if (avantPose.secteur !== p.secteur || (d != null && d > 150)) { p.entendu_au_tour = j.tour; changer(j, p.nom + ' : a volé ce tour' + (d != null ? ' (' + Math.round(d) + ' m)' : '') + " — il s'entend à la ronde, les vues le diront à qui est à portée d'oreille"); }
  }
  dire(j, `POSER — ${p.nom}`);
  changer(j, `${p.nom} : secteur ${p.secteur}, posture « ${p.posture ?? ''} »${p.etat ? ', état « ' + p.etat + ' »' : ''}${p.a_bord_de ? ', à bord de ' + p.a_bord_de : ''} (${Number.isFinite(p.x) && Number.isFinite(p.y) ? `point ${a.x !== undefined && a.y !== undefined ? 'donné' : 'gardé'} : ${Math.round(p.x)}, ${Math.round(p.y)} — vues.mjs ne le déplacera pas` : 'nouveau secteur sans point : vues.mjs le mettra au centre du secteur ; donne --x --y pour un point précis'})`);
}

// ------------------------------------------------------------------ fin de tour : feu, peuple, horloges
const SOUS_LE_VENT = Object.fromEntries(['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'].map((n) => [n, M.sousLeVent(n)]));
// LE VOL COÛTE (chapitre 9) : un point d'endurance par tranche de VOL_HEURES_PAR_POINT heures passées en l'air, comptées
// ici, à la fin du tour. Le compte (« vol_heures ») ne s'efface pas quand le dragon se pose : seul un repos mené au bout
// (deux tours) ou un repas le remet à zéro. Un dragon qui tient l'air en permanence s'use donc sans rien faire.
const VOL_HEURES_PAR_POINT = 4;
const dragonEnVol = (p) => /vol/i.test(p.posture || '') && !/^\s*(pos[ée]|au sol)|repos|reprend (son )?souffle/i.test(p.posture || '');
// Les tickets datent le départ d'une couverture ; si aucun atterrissage daté ne suit, elle dure jusqu'à la clôture.
// Les passes offensives ne sont pas des intervalles de vol : leur coût d'endurance est déjà appliqué par leurs jets.
function intervallesDeVolDragon(j, p, chronologie, calculs, minutesFin, postureProuveLeVol = true) {
  const intervalles = [];
  const ajouter = (debut, fin) => {
    debut = Math.max(0, Math.min(minutesFin, Number(debut)));
    fin = Math.max(debut, Math.min(minutesFin, Number(fin)));
    if (Number.isFinite(debut) && Number.isFinite(fin) && fin > debut) intervalles.push([debut, fin]);
  };
  const preuveCouverture = /couvert|couverture|patrouill|en vol/i.test(String(p.posture || ''))
    || calculs.some((l) => l.tour === j.tour && (l.changements || []).some((s) => String(s).includes(p.nom) && /couvert|couverture|patrouill|en vol/i.test(s)));
  if (chronologie?.tour === j.tour && Array.isArray(chronologie.tickets) && preuveCouverture) {
    for (const t of chronologie.tickets) {
      if (t.couverture_aerienne !== true || (t.dragon !== p.id && !(t.pions || []).includes(p.id))) continue;
      const debut = Number(t.minute);
      if (!Number.isFinite(debut)) continue;
      let fin = minutesFin;
      for (const e of chronologie.evenements || []) {
        const m = Number(e.minute), quoi = String(e.quoi || '');
        if (e.pion === p.id && Number.isFinite(m) && m > debut && m < fin && /(?:se pose|atterr|rompt|revient au sol|fin du vol)/i.test(quoi)) fin = m;
      }
      // Une pose manuelle est à la clôture, sauf si l'arbitre a daté explicitement sa minute.
      for (const l of calculs) {
        const c = String(l.commande || ''), id = p.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (l.tour !== j.tour || !/^poser\b/i.test(c) || !new RegExp(`(?:--pion\\s+|--pion=)${id}(?:\\s|$)`, 'i').test(c)) continue;
        const minute = c.match(/--minute(?:=|\s+)(\d+(?:\.\d+)?)/i);
        if (minute && Number(minute[1]) > debut && Number(minute[1]) < fin && /posé|posée|au sol|repos/i.test(c)) fin = Number(minute[1]);
      }
      ajouter(debut, fin);
    }
  }
  // Le vol de reconnaissance a sa durée propre, déjà calculée par le moteur ; on ne le confond pas avec une passe offensive.
  try {
    const f = path.join(RACINE, 'etat', 'vols', `tour-${String(j.tour).padStart(2, '0')}-${p.id}.json`);
    const vol = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (vol.format === 'wargame-port-real/vol@1' && vol.tour === j.tour && vol.resultat?.applique_le) {
      ajouter(0, Math.min(Number(vol.duree_min), Number(vol.interrompu_a_la_minute ?? Infinity)));
    }
  } catch { /* pas de vol de reconnaissance persistant pour ce dragon */ }
  if (!intervalles.length && postureProuveLeVol && dragonEnVol(p)) ajouter(0, minutesFin);
  intervalles.sort((a, b) => a[0] - b[0]);
  const fusionnes = [];
  for (const i of intervalles) {
    const dernier = fusionnes.at(-1);
    if (dernier && i[0] <= dernier[1]) dernier[1] = Math.max(dernier[1], i[1]);
    else fusionnes.push([...i]);
  }
  return fusionnes;
}
function dragonAAgitCeTour(j, p, calculs) {
  return calculs.some((l) => {
    const commande = String(l.commande || '').replace(/^horloge\s*:\s*/i, '').trim();
    const acteur = (l.acteurs || []).includes(p.id) || commande.split(/[\s,]+/).some((x) => x.toLowerCase() === String(p.id).toLowerCase());
    if (!acteur || !/^(duel|scorpions|combat|dragon)\b/i.test(commande)) return false;
    if (/^(duel|scorpions|combat)\b/i.test(commande)) return true;
    if (!/\b(?:br[uû]ler|supprimer|intimider)\b/i.test(commande)) return false;
    if (l.source === 'horloge' && /^dragon\s+libre\b/i.test(commande)) return false;
    if (/\beffet\s*:\s*plus d['’]endurance\b/i.test((l.lignes || []).join(' '))) return false;
    return true;
  }) || (j.verite.passes_de_dragon?.liste || []).some((x) => x.tour === j.tour && x.dragon === p.id);
}
// LES ORDRES RESTÉS SANS RÉSOLUTION. Une passe de dragon racontée aux deux camps mais jamais lancée, un prêche « écouté »
// sans jet : rien au journal des dés, donc ni l'effet ni le coût. Avant de clore le tour, on relit les feuilles : tout ordre
// de dragon à action basse (intimider, supprimer, brûler) et tout prêche de septons doit avoir laissé une trace — une ligne
// de mj/calculs.jsonl, une passe réglée par l'horloge, ou la marque du pion. Sinon fin-de-tour refuse, et dit quoi lancer.
// LES VOLS DE RECONNAISSANCE TRACÉS. Le serveur calcule le vol et joue ses tirs dès que l'ordre est rendu (etat/vols/) ; il
// reste à l'arbitre de l'écrire dans la vérité (blessures, place du dragon) et de le raconter : node outils/vol.mjs appliquer.
// Oublié, le dragon n'a pas bougé, ses blessures n'existent pas et le compte rendu dit « aucun dragon n'a volé ».
function volsSansApplication(j) {
  const manque = [];
  const annulations = new Map();
  if (a['vol-annule'] === true) throw new Error('--vol-annule doit nommer le dragon et la raison : --vol-annule "dragon:raison".');
  for (const item of (typeof a['vol-annule'] === 'string' ? a['vol-annule'].split(';') : [])) {
    const sep = item.indexOf(':'), dragon = (sep < 0 ? '' : item.slice(0, sep)).trim(), raison = (sep < 0 ? '' : item.slice(sep + 1)).trim();
    if (!dragon || !raison) throw new Error('--vol-annule attend un ou plusieurs couples dragon:raison séparés par des points-virgules ; chaque vol annulé doit avoir sa propre raison.');
    if (annulations.has(dragon)) throw new Error(`Le vol de ${dragon} est indiqué deux fois dans --vol-annule.`);
    annulations.set(dragon, raison);
  }
  const annulationsRestantes = new Set(annulations.keys());
  try {
    const dossier = path.join(RACINE, 'etat', 'vols'), nn = String(j.tour).padStart(2, '0');
    for (const f of (fs.existsSync(dossier) ? fs.readdirSync(dossier) : [])) {
      if (!f.startsWith('tour-' + nn + '-') || !f.endsWith('.json')) continue;
      let vol;
      try { vol = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); }
      catch (e) { throw new Error(`Impossible de vérifier le vol ${f} avant la clôture : ${e.message}`); }
      if (vol.format !== 'wargame-port-real/vol@1' || vol.tour !== j.tour) throw new Error(`Le fichier de vol ${f} n'est pas lisible au format attendu ; corrige-le avant la clôture.`);
      if (vol.resultat?.applique_le) continue;
      if (annulations.has(vol.dragon)) {
        annulationsRestantes.delete(vol.dragon);
        dire(j, `  ${vol.dragon_nom || vol.dragon} : vol tracé explicitement annulé par l'arbitre — ${annulations.get(vol.dragon)} (les tirs déjà calculés ne sont pas rejoués).`);
        continue;
      }
      const d = j.verite.pions.find((x) => x.id === vol.dragon);
      if (!d || /abattu|mort/.test((d.etat || '') + ' ' + (d.etat_cavalier || ''))) continue;
      manque.push((vol.dragon_nom || vol.dragon) + ' : vol de reconnaissance tracé ce tour (' + (vol.longueur_m || '?') + ' m), jamais écrit dans la vérité. Lance : node outils/vol.mjs appliquer --dragon ' + vol.dragon + '   (aucun dé à lancer : les tirs sont déjà joués) ; puis raconte le vol aux deux camps. Si ce vol est réellement sans objet, annule-le explicitement avec fin-de-tour --vol-annule "' + vol.dragon + ':<raison propre à ce vol>".');
    }
  } catch (e) { throw e; }
  if (annulationsRestantes.size) throw new Error(`--vol-annule ne désigne aucun vol tracé non appliqué du tour ${j.tour} : ${[...annulationsRestantes].join(', ')}.`);
  return manque;
}
function ordresSansResolution(j) {
  const manque = [];
  try {
    const dossier = path.join(RACINE, 'ordres'), nn = String(j.tour).padStart(2, '0'), ecartes = new Set(liste(a.sans)), raison = typeof a.raison === 'string' ? a.raison.trim() : '';
    if (!fs.existsSync(dossier)) return manque;
    const calculs = (() => { try { return fs.readFileSync(path.join(RACINE, 'mj', 'calculs.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((l) => l && l.tour === j.tour).map((l) => String(l.commande || '')); } catch { return []; } })();
    const horloge = (() => { const vus = new Set(); try { (function voir(x) { if (Array.isArray(x)) x.forEach(voir); else if (x && typeof x === 'object') { if (x.type === 'dragon' && x.dragon && (x.action || x.effet) && !x.motifs) vus.add(x.dragon); Object.values(x).forEach(voir); } })(JSON.parse(fs.readFileSync(path.join(RACINE, 'mj', `chronologie-tour-${nn}.json`), 'utf8'))); } catch { /* pas de chronologie */ } return vus; })();
    const ACT = { 'supprimer-defense': 'supprimer', 'bruler-point': 'bruler', dechainer: 'liberer', intimider: 'intimider' };
    const idsDe = (o) => [...new Set([o.unite?.id ?? (typeof o.unite === 'string' ? o.unite : null), ...((o.bataille && !o.reorganisation ? o.bataille.membres : []) || []).map((m) => m?.id)].filter(Boolean))];
    const textesPreche = (o) => `${o.verbe?.id || ''} ${o.verbe?.libelle || ''} ${o.but || ''} ${o.condition || ''} ${o.arret || ''}`;
    const estOrdrePreche = (o) => /pr[eê]ch|attis|apais/i.test(`${o.verbe?.id || ''} ${o.verbe?.libelle || ''}`);
    const arretAtteint = (p, o) => {
      const colere = Number(j.verite.secteurs?.[p.secteur]?.colere || 0), texte = textesPreche(o);
      if (colere >= 6) return `la colère de ${p.secteur} a atteint ${colere} : la foule est en émeute et n'écoute plus`;
      if (colere <= 0 && /apais/i.test(texte) && !/attiser/i.test(texte)) return `il n'y a plus de colère à apaiser dans ${p.secteur}`;
      return null;
    };
    const verifierPreche = (p, o) => {
      const ref = `preche:${p.id}`;
      if (arretAtteint(p, o)) { dire(j, `  ${ref} : mission arrêtée — ${arretAtteint(p, o)}.`); return; }
      if (p.preche_au_tour === j.tour || calculs.some((c) => /^precher\b/.test(c) && c.includes(p.id))) return;
      if (ecartes.has(ref)) {
        if (raison) { dire(j, `  ${ref} : arrêté par l'arbitre — raison : ${raison}`); return; }
        manque.push(`${ref} : --sans demande sa raison (--raison "…")`); return;
      }
      manque.push(`${p.nom} : mission de prêche encore active${o.tour ? ` (ordre du tour ${o.tour})` : ''} — aucun calcul de ce tour. Lance node outils/resoudre.mjs precher --pion ${p.id} --sens attiser|apaiser, ou justifie l'arrêt : fin-de-tour --sans ${ref} --raison "…"`);
    };
    const fichiers = fs.readdirSync(dossier).filter((f) => /^tour-\d+-[\w-]+\.json$/.test(f)).sort((x, y) => Number(x.match(/^tour-(\d+)-/)?.[1]) - Number(y.match(/^tour-(\d+)-/)?.[1]) || x.localeCompare(y));
    const ordresCourants = new Set(), derniersOrdres = new Map();
    for (const f of fichiers) {
      const tourFichier = Number(f.match(/^tour-(\d+)-/)?.[1]);
      if (!Number.isFinite(tourFichier) || tourFichier > j.tour) continue;
      let feuille; try { feuille = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); } catch { continue; }
      for (const o of feuille.ordres || []) {
        if (o.message?.mission || o.reorganisation) continue;
        const ids = idsDe(o);
        if (tourFichier === j.tour) for (const id of ids) ordresCourants.add(id);
        else for (const id of ids) derniersOrdres.set(id, { o, tour: tourFichier });
        if (tourFichier !== j.tour) continue;
        const id = o.unite?.id ?? (typeof o.unite === 'string' ? o.unite : null), p = id && j.verite.pions.find((x) => x.id === id), verbe = o.verbe?.id || '';
        if (!p || o.verbe?.libre) continue;
        if (ACT[verbe] && p.taille) {
          if (/abattu|mort/.test(`${p.etat || ''} ${p.etat_cavalier || ''}`)) continue;
          const fait = calculs.some((c) => /^(dragon|porte)\b/.test(c) && c.includes(id)) || horloge.has(id) || (j.verite.passes_de_dragon?.liste || []).some((x) => x.tour === j.tour && x.dragon === id);
          if (!fait) manque.push(`${p.nom} : « ${o.verbe?.libelle || verbe} »${o.quand ? ' (son ordre attendait un moment)' : ''} — aucune ligne « dragon » au journal de ce tour. S'il a agi : node outils/resoudre.mjs dragon --dragon ${id} --action ${ACT[verbe]}${o.cible?.id ? ' --cible ' + o.cible.id : ''}${o.lieu?.secteur?.id ? ' --secteur ' + o.lieu.secteur.id : ''}`);
        } else if (verbe === 'barricader') {
          const fait = Object.values(j.verite.barricades || {}).some((b) => b.tour === j.tour && b.par === id) || calculs.some((c) => /^barricader\b/.test(c) && c.includes(id));
          if (!fait) manque.push(`${p.nom} : « ${o.verbe?.libelle || verbe} » — aucune barricade écrite ce tour. Si elle y a travaillé : node outils/resoudre.mjs barricader --pion ${id} --lieu "clé du passage"`);
        } else if (p.type === 'septons' && estOrdrePreche(o)) verifierPreche(p, { ...o, tour: tourFichier });
      }
    }
    for (const [id, precedent] of derniersOrdres) {
      if (ordresCourants.has(id)) continue;      // un ordre ultérieur remplace la mission héritée
      const p = j.verite.pions.find((x) => x.id === id);
      if (!p || p.type !== 'septons' || !estOrdrePreche(precedent.o)) continue;
      verifierPreche(p, precedent);
    }
  } catch { /* un contrôle, jamais un obstacle par accident */ }
  return manque;
}
// LES PORTES ET LES SAPES CONFIÉES AU MOTEUR. La chronologie du tour (mj/chronologie-tour-NN.json) range parmi « ce que le
// moteur calcule seul » la troupe arrivée devant une porte fermée pour l'assaillir, et les sapeurs envoyés la saper. Une sape
// racontée sans `porte --moyen sape` ne tient pas son compte d'heures ; une porte « battue » sans jet ne perd aucun point.
// Avant de clore, chaque ticket de ce genre doit avoir sa ligne au journal des dés : pour une sape, une ligne `porte` qui
// dit « sape » ; pour une porte, une ligne `porte`, `combat` ou `escalade` qui nomme la porte ou la troupe. Sans objet (la
// porte est tombée ou ouverte, la troupe n'est plus en état) : rien n'est demandé. Autrement : --sans <ticket> --raison "…".
function portesSansResolution(j) {
  const manque = [];
  try {
    let chrono; try { chrono = JSON.parse(fs.readFileSync(path.join(RACINE, 'mj', `chronologie-tour-${String(j.tour).padStart(2, '0')}.json`), 'utf8')); } catch { return manque; }
    const calculs = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour).map((l) => String(l.commande || ''));
    const ecartes = new Set(liste(a.sans)), raison = typeof a.raison === 'string' ? a.raison.trim() : '', vus = new Set();
    for (const t of chrono.tickets || []) {
      if (t.type !== 'porte' || t.par !== 'moteur') continue;
      const troupes = (t.pions || []).map((id) => j.verite.pions.find((x) => x.id === id)).filter((p) => p && p.effectif > 0 && !/d[ée]route|rendu/i.test(p.etat || ''));
      const cle = t.porte || null, sape = t.moyen === 'sape', ref = `porte:${cle || troupes[0]?.id}${sape ? ':sape' : ''}`;
      if (!troupes.length || vus.has(ref)) continue;
      vus.add(ref);
      const P = cle ? j.verite.portes?.[cle] : null;
      if (P && (P.points === 0 || /ouverte|enfonc/i.test(P.etat || ''))) continue;
      // la porte dite dans une commande : par son nom, un bout de son nom, ou l'un de ses deux quartiers (comme trouverPorte)
      const ditePorte = (k) => { const m = / --porte (.+?)(?= --|$)/.exec(k), q = m ? m[1].trim() : ''; return !!q && !!cle && (q === cle || cle.toLowerCase().includes(q.toLowerCase()) || (!!P && (P.dedans === q || P.dehors === q))); };
      const touche = (k) => ditePorte(k) || troupes.some((p) => k.split(/[\s,]+/).includes(p.id));
      if (calculs.some((k) => (sape ? /^porte\b/.test(k) && /sape/.test(k) : /^(porte|combat|escalade)\b/.test(k)) && touche(k))) continue;
      if (ecartes.has(ref)) { if (raison) { dire(j, `  ${ref} : laissé sans résolution par l'arbitre — raison : ${raison}`); continue; } manque.push(`${ref} : --sans demande sa raison (--raison "…")`); continue; }
      const qui = troupes.map((p) => p.nom).join(', ');
      manque.push(sape
        ? `${qui} : sape de ${cle || 'la porte'} — aucune ligne « porte … sape » au journal de ce tour. S'ils ont sapé : node outils/resoudre.mjs porte --porte "${cle || '<porte>'}" --moyen sape --pion ${troupes[0].id}  (plusieurs heures : --heures N). Sans objet : --sans ${ref} --raison "…"`
        : `${qui} : devant ${cle || 'une porte'} fermée, pour l'assaillir — aucune ligne « porte », « combat » ou « escalade » au journal de ce tour. Lance la commande qui convient (porte --moyen belier|haches, escalade, combat). Sans objet : --sans ${ref} --raison "…"`);
    }
  } catch { /* un contrôle, jamais un obstacle par accident */ }
  return manque;
}
// LES ARRIVÉES DE LA CHRONOLOGIE. En mode chronologie l'horloge tourne à blanc : elle dit à quelle minute chaque troupe
// arrive, mais n'écrit rien. Une troupe arrivée sans qu'un combat soit réglé restait donc à son point de départ, avec sa
// vieille posture, et les deux camps bâtissaient le tour suivant sur ce fantôme. À la clôture :
//   - une marche que rien n'a arrêtée (ni ticket, ni contact) est POSÉE par le moteur, comme il le ferait en jouant le tour ;
//   - une arrivée prise dans une question ou un combat est un jugement : la clôture est refusée tant que l'arbitre n'a pas
//     dit où est la troupe (une commande du tour qui la nomme), sauf --sans arrivee:<pion> --raison "…".
// Rend les refus ; ne touche pas une troupe déjà au lieu dit, déjà bougée ce tour, ou nommée dans un calcul du tour.
function arriveesDeLaChronologie(j) {
  const manque = [];
  try {
    const NN = String(j.tour).padStart(2, '0');
    let chrono; try { chrono = JSON.parse(fs.readFileSync(path.join(RACINE, 'mj', `chronologie-tour-${NN}.json`), 'utf8')); } catch { return manque; }
    const calculsTour = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour);
    const calculs = calculsTour.map((l) => String(l.commande || '').split(/[\s,"'\[\]{}:]+/));
    const posesCollectives = new Set(calculsTour.flatMap((l) => Array.isArray(l.pions_poses_collectivement) ? l.pions_poses_collectivement.map(String) : []));
    const nomme = (id) => calculs.some((mots) => mots.includes(id));
    const ecartes = new Set(liste(a.sans)), raison = typeof a.raison === 'string' ? a.raison.trim() : '';
    const dernier = {};      // pion → son dernier pas de la chronologie
    for (const e of chrono.evenements || []) if (e?.pion && e.secteur && (e.quoi === 'arrive' || e.quoi === 'passe')) dernier[e.pion] = e;
    const prises = new Set();
    for (const t of chrono.tickets || []) if (t.par === 'arbitre' || ['combat', 'porte', 'bombarde'].includes(t.type)) for (const id of t.pions || []) prises.add(id);
    for (const f of chrono.faces || []) if (f?.pion) prises.add(f.pion);
    // l'ordre du tour qui envoyait la troupe là : son point, le nom du lieu, la posture du verbe
    const ordreDe = {};
    let fichiers = []; try { fichiers = fs.readdirSync(path.join(RACINE, 'ordres')).filter((f) => f.startsWith(`tour-${NN}-`) && f.endsWith('.json')); } catch { /* pas d'ordres */ }
    for (const f of fichiers) for (const o of (lireOuNul(`ordres/${f}`)?.ordres || [])) {
      if (!o || o.message || o.reorganisation) continue;
      if (o.unite?.id) ordreDe[o.unite.id] = { o, seule: true };
      for (const m of o.bataille?.membres || []) if (m?.id && !ordreDe[m.id]) ordreDe[m.id] = { o, seule: false };
    }
    let poses = 0;
    for (const [id, e] of Object.entries(dernier)) {
      const p = j.verite.pions.find((x) => x.id === id);
      if (!p || !p.secteur || p.a_bord_de || p.secteur === e.secteur || p.marche_au_tour === j.tour) continue;
      if (!(p.effectif > 0 || p.effectif == null) || /d[ée]route|rendu|abattu|d[ée]truit/i.test(p.etat || '')) continue;
      if (!['troupes', 'engins', 'soutiens'].includes(familleDeType(j.types, p.type))) continue;
      if (posesCollectives.has(id)) continue;      // une pose collective de l'arbitre prime sur l'arrivée automatique à la clôture
      if (nomme(id)) continue;      // l'arbitre l'a jouée ce tour : il sait où elle est
      const ou = secteurCarte(j, e.secteur)?.nom || e.secteur;
      if (prises.has(id) || e.contact) {
        const ref = `arrivee:${id}`;
        if (ecartes.has(ref)) { if (raison) { dire(j, `  ${ref} : laissée où elle était par l'arbitre — raison : ${raison}`); continue; } manque.push(`${ref} : --sans demande sa raison (--raison "…")`); continue; }
        manque.push(`${p.nom} : la chronologie l'amène à ${ou} à la minute ${e.minute}, au contact, et elle est toujours à son point de départ. Dis où elle finit le tour : node outils/resoudre.mjs poser --pion ${id} --secteur ${e.secteur} --posture "…"  (ou le lieu où tu l'arrêtes). Restée sur place : --sans ${ref} --raison "…"`);
        continue;
      }
      const x = ordreDe[id], vise = x && (x.o.lieu?.secteur?.id ?? x.o.lieu?.secteur) === e.secteur, arrivee = e.quoi === 'arrive';
      etatSecteur(j, e.secteur);
      p.secteur = e.secteur; p.marche_au_tour = j.tour;
      delete p.point_pose; delete p.formation; delete p.suite_a_faire;
      if (arrivee && vise && x.seule && Number.isFinite(x.o.lieu?.x) && Number.isFinite(x.o.lieu?.y)) { p.x = x.o.lieu.x; p.y = x.o.lieu.y; } else { delete p.x; delete p.y; }
      if (arrivee) { delete p.en_marche; p.posture = (vise && POSTURE_ARRIVEE[x.o.verbe?.id]) || 'en rangs, arrivée'; if (vise && (x.o.lieu?.texte || x.o.lieu?.secteur?.nom)) p.lieu = x.o.lieu.texte || x.o.lieu.secteur.nom; else delete p.lieu; }
      else { p.posture = 'en marche'; delete p.lieu; }
      changer(j, `${p.nom} : ${arrivee ? 'arrivée à' : 'en marche, parvenue à'} ${ou} (minute ${e.minute} de la chronologie), posée par la clôture`);
      poses++;
    }
    if (poses) ensuite(j, `${poses} marche(s) de la chronologie posée(s) par la clôture : relance vues.mjs, et dis l'arrivée dans le compte rendu du camp.`);
  } catch (e) { dire(j, `  (arrivées de la chronologie non lues : ${String(e.message).slice(0, 120)})`); }
  return manque;
}
// Une batterie ne recharge que si elle a passé une heure entière au calme et à portée de son train.
// Les lignes sans minute (ou absentes de la chronologie) ne prouvent pas une heure calme : on refuse alors
// le bénéfice et on indique à l'arbitre quelle portion du temps manque.
function heureCalmeRecharge(j, pionRecharge, train, chronologie, calculs, debut, fin) {
  if (!chronologie || chronologie.tour !== j.tour || !Array.isArray(chronologie.evenements))
    return { ok: false, raison: 'chronologie de ce tour absente ou illisible' };
  if (Number(chronologie.heures) * 60 < fin)
    return { ok: false, raison: 'la chronologie ne couvre pas l’intervalle demandé' };
  const mouvement = (e) => {
    const q = String(e.quoi || '').toLowerCase();
    return /marche|arrive|passe|en route|se d[eé]place/.test(q) || !!e.de;
  };
  const arrive = (e) => /^arrive\b/i.test(String(e.quoi || ''));
  for (const p of [pionRecharge, train]) {
    const id = String(p.id);
    const evs = chronologie.evenements.filter((e) => e?.pion === id && Number.isFinite(Number(e.minute)))
      .sort((a, b) => Number(a.minute) - Number(b.minute));
    let mobile = false, stableDepuis = 0, dernierSecteur = null;
    for (const e of evs) {
      const m = Number(e.minute);
      if (e.secteur) dernierSecteur = e.secteur;
      if (mouvement(e)) {
        if (arrive(e)) { mobile = false; stableDepuis = m; }
        else { mobile = true; stableDepuis = Infinity; }
      }
      if (m >= debut && m <= fin && mouvement(e) && !(arrive(e) && m === debut))
        return { ok: false, raison: `${p.nom} a bougé à la minute ${m}` };
    }
    if ((p.marche_au_tour === j.tour || p.en_marche) && !evs.some((e) => mouvement(e)))
      return { ok: false, raison: `déplacement de ${p.nom} sans heure connue dans la chronologie` };
    if (mobile || stableDepuis > debut)
      return { ok: false, raison: `${p.nom} n'était pas immobile depuis le début de l'heure finale` };
    if (dernierSecteur && p.secteur && dernierSecteur !== p.secteur)
      return { ok: false, raison: `position finale de ${p.nom} non confirmée par la chronologie` };
  }

  const ids = [String(pionRecharge.id), String(train.id)];
  const activite = /^(tir|combat|porte|bombarde|duel|fuite|dragon|scorpions)\b/i;
  const concerne = (x) => {
    const s = JSON.stringify(x || {});
    return ids.some((id) => s.includes(id));
  };
  for (const t of chronologie.tickets || []) {
    if (!activite.test(String(t.type || '')) || !concerne(t)) continue;
    const m = Number(t.minute);
    if (!Number.isFinite(m)) return { ok: false, raison: 'action de combat sans minute connue' };
    if (m >= debut && m <= fin) return { ok: false, raison: `action ${t.type} à la minute ${m}` };
  }
  for (const f of chronologie.faces || []) if (concerne(f)) {
    const m = Number(f.minute);
    if (!Number.isFinite(m)) return { ok: false, raison: 'rencontre sans minute connue' };
    if (m >= debut && m <= fin) return { ok: false, raison: `rencontre signalée à la minute ${m}` };
  }
  for (const e of chronologie.evenements || []) {
    if (!concerne(e) || !/tir|combat|bataille|assaill/i.test(String(e.quoi || ''))) continue;
    const m = Number(e.minute);
    if (!Number.isFinite(m)) return { ok: false, raison: 'activité sans minute connue dans la chronologie' };
    if (m >= debut && m <= fin) return { ok: false, raison: `activité signalée à la minute ${m}` };
  }

  const ticketCouvre = (l) => {
    const type = String(l.commande || '').match(/^(\S+)/)?.[1]?.toLowerCase();
    const types = type === 'dragon' ? ['dragon', 'scorpions'] : [type];
    return (chronologie.tickets || []).some((t) => types.includes(String(t.type || '').toLowerCase()) && concerne(t));
  };
  for (const l of calculs) {
    const c = String(l.commande || '');
    if (!activite.test(c) || !ids.some((id) => c.includes(id)) || ticketCouvre(l)) continue;
    const mm = c.match(/--(?:minute|depuis-minute)\s+(\d+)/i);
    const minute = Number.isFinite(Number(l.minute)) ? Number(l.minute) : mm ? Number(mm[1]) : null;
    if (minute === null) return { ok: false, raison: `heure de « ${c.slice(0, 60)} » inconnue` };
    const genre = c.match(/^(\S+)/)?.[1]?.toLowerCase();
    const declaree = c.match(/--heures\s+(\d+)/i);
    const duree = declaree ? Number(declaree[1]) * 60 : ['tir', 'scorpions', 'dragon'].includes(genre) ? 1 : 60;
    if (minute < fin && minute + Math.max(1, duree) > debut)
      return { ok: false, raison: `« ${c.slice(0, 48)} » dans l'heure finale` };
  }
  return { ok: true };
}
// Une clôture sans chronologie transforme une absence de preuve en pénalité logistique.
// Vérifier le document et les actes manuels avant de toucher à la vérité ou au journal.
function verifierChronologieCloture(j, heures) {
  const fichier = path.join(RACINE, 'mj', `chronologie-tour-${String(j.tour).padStart(2, '0')}.json`);
  let c;
  try { c = JSON.parse(fs.readFileSync(fichier, 'utf8')); }
  catch { throw new Error(`FIN DE TOUR REFUSÉE : chronologie datée absente ou illisible pour le tour ${j.tour}. Établis une chronologie couvrant ${heures} h, avec les heures de combat, de retraite et de calme, y compris les actions arbitrées à la main, puis relance fin-de-tour.`); }
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error(`FIN DE TOUR REFUSÉE : chronologie illisible pour le tour ${j.tour}. Établis une chronologie datée couvrant ${heures} h, puis relance fin-de-tour.`);
  const horizon = heures * 60, manque = [];
  if (c.tour !== j.tour) manque.push(`le fichier indique le tour ${c.tour ?? 'inconnu'}, attendu ${j.tour}`);
  if (!Number.isFinite(Number(c.heures)) || Number(c.heures) * 60 < horizon) manque.push(`elle couvre ${c.heures ?? 'une durée inconnue'} h, le tour en exige ${heures}`);
  if (!Array.isArray(c.evenements) || !Array.isArray(c.tickets) || !Array.isArray(c.faces)) manque.push('les événements, tickets et face-à-face datés ne sont pas tous présents');
  for (const [type, lignes] of [['événement', c.evenements], ['ticket', c.tickets], ['face-à-face', c.faces]]) {
    for (const e of Array.isArray(lignes) ? lignes : []) {
      const m = Number(e?.minute);
      if (!Number.isFinite(m) || m < 0 || m > horizon) manque.push(`${type} sans minute exploitable${e?.pion ? ` (${e.pion})` : ''}`);
    }
  }
  let calculs = [];
  try { calculs = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour && l.source !== 'horloge'); } catch { /* l'absence de journal ne crée pas d'acte manuel */ }
  const actionsDatees = /^(combat|tir|porte|poursuite|scorpions|dragon|duel|fuite|naviguer)\b/i;
  const calendrier = [...(c.evenements || []), ...(c.tickets || []), ...(c.faces || [])];
  for (const l of calculs) {
    const commande = String(l.commande || '');
    if (!actionsDatees.test(commande)) continue;
    const mArg = commande.match(/--(?:minute|depuis-minute)\s+(\d+)/i);
    const minute = Number.isFinite(l.minute) ? l.minute : mArg ? Number(mArg[1]) : null;
    if (minute === null || minute < 0 || minute >= horizon) {
      manque.push(`action manuelle non datée dans le tour : « ${commande.slice(0, 90)} » (ajoute sa minute, de 0 à ${horizon - 1})`);
      continue;
    }
    const ids = (j.verite.pions || []).map((p) => p.id).filter((id) => id && commande.includes(id));
    const genre = commande.match(actionsDatees)?.[1]?.toLowerCase();
    const motif = ({ combat: /combat|bataill|assaill/i, tir: /tir|vol[ée]e/i, porte: /porte|b[ée]lier|sape|hache/i,
      poursuite: /poursuit/i, scorpions: /scorpion|tir/i, dragon: /dragon|br[uû]ler|intimid/i, duel: /duel|dragon/i,
      fuite: /fuite|retrait|retraite|d[ée]route/i, naviguer: /navig|route|marche|arriv|d[ée]plac/i })[genre];
    const inscrite = calendrier.some((e) => Number(e.minute) === minute && ids.some((id) => JSON.stringify(e).includes(id))
      && motif?.test(`${e.type || ''} ${e.quoi || ''}`));
    if (!inscrite) manque.push(`action manuelle à la minute ${minute} absente de la chronologie : « ${commande.slice(0, 90)} » (inscris-la parmi les événements datés)`);
  }
  if (manque.length) throw new Error(`FIN DE TOUR REFUSÉE : chronologie incomplète ; aucune clôture ni modification n'a été appliquée.\n${manque.map((x) => `  - ${x}`).join('\n')}\nComplète mj/chronologie-tour-${String(j.tour).padStart(2, '0')}.json avec les heures réelles et les actions manuelles, puis relance fin-de-tour.`);
  return c;
}
function finDeTour(j) {
  // Ce contrôle précède toute mutation : pas de clôture ni de pénalité logistique faute de chronologie.
  const heuresDuTour = Math.max(1, Math.floor(nombre(a.heures, dureeDuTourEnHeures())));
  verifierChronologieCloture(j, heuresDuTour);
  for (const p of j.verite.pions || []) if (Number.isFinite(p.escalade_au_tour) && p.escalade_au_tour < j.tour) delete p.escalade_au_tour;      // l'escalade d'un tour passé ne se voit plus
  const arriveesEnSuspens = arriveesDeLaChronologie(j);      // pose les marches libres ; rend celles qui demandent un jugement
  const volsEnSuspens = volsSansApplication(j);      // contrôle toujours actif, même avec --ordres-vus
  if (volsEnSuspens.length) throw new Error(`FIN DE TOUR REFUSÉE : ${volsEnSuspens.length} vol(s) de reconnaissance tracé(s) n'ont pas été appliqué(s) ni explicitement annulé(s).\n` + volsEnSuspens.map((m) => '  - ' + m).join('\n') + '\nAucun tir ne sera recalculé : applique le résultat déjà joué, ou annule chaque vol avec --vol-annule "dragon:raison".');
  if (!a['ordres-vus']) {
    const manque = [...ordresSansResolution(j), ...portesSansResolution(j), ...arriveesEnSuspens];
    if (manque.length) throw new Error(`FIN DE TOUR REFUSÉE : ${manque.length} ordre(s) ou mission(s) en cours n'ont laissé aucune résolution au journal des dés.\n` + manque.map((m) => '  - ' + m).join('\n') + `\nUn effet raconté sans jet n'existe pas : ni son bénéfice, ni son coût. Lance la commande, puis rejoue ce qui en dépendait, et relance fin-de-tour. Si tu as JUGÉ qu'un ordre ou une mission ne s'exécute pas ce tour (le moment n'est pas venu, la troupe ne peut pas), dis-le dans ton journal et relance fin-de-tour avec --ordres-vus.`);
  }
  const v = j.verite, t = v.tirages || {};
  // LES HEURES DU TOUR : --heures N, sinon la durée écrite dans partie.json. Tout ce qui suit se compte par heure : repos,
  // blessés rentrés, repos des dragons, feu. Un tour d'accalmie de six heures ne passe plus comme une seule.
  dire(j, `FIN DU TOUR ${j.tour}${heuresDuTour > 1 ? ` — ${heuresDuTour} heures : repos, blessés, dragons et feu sont comptés pour chacune` : ''}`);
  mercenairesFinDeTour(j);
  sortiesOrdonnees(j);
  reseauxApprennent(j);
  arriveesHorsBord(j);
  // la météo (outils/meteo.mjs, chapitre 14 quater) : --date J/M ou --date <saison> la pose ; --sans-meteo la laisse où elle est
  const deMeteo = (n, motif) => jet(j, `1d${n}`, 0, motif).total;
  if (typeof a.date === 'string') { const m = M.poser(v, a.date, deMeteo); t.vent = M.ventPourLeFeu(m.vent); changer(j, `météo posée : ${M.texteDate(m.date) || 'sans date'}, ${M.SAISONS[m.saison].nom} ; ${M.texteVent(m.vent)}`); }
  const tempsDuTour = M.tempsA(v), effetsDuTour = M.effetsDe(tempsDuTour);      // le temps du tour qui s'achève
  // l'horloge (outils/auto.mjs) : --heures N (une par défaut) ; --regler-jour J --regler-heure H pour la poser ou la corriger
  if (a['regler-jour'] !== undefined) { v.horloge = { jour: nombre(a['regler-jour'], 1), heure: nombre(a['regler-heure'], 1) }; changer(j, `horloge réglée : ${momentDe(v.horloge)}`); }
  else if (!v.horloge) dire(j, '  horloge non réglée : ni aube ni ost du roi ne sont comptées. Pose-la une fois : fin-de-tour --regler-jour J --regler-heure H (heure 1 = aube, 15 = première heure de la nuit).');
  else {
    const heures = heuresDuTour;
    const franchis = avancer(v.horloge, heures);
    changer(j, `horloge : +${heures} h → ${momentDe(v.horloge)} (à écrire tel quel dans partie.json, « moment »)`);
    if (a['sans-aube']) {
      if (franchis.some((m) => m.quoi === 'aube')) dire(j, `  comptes d'aube NON faits par le moteur — raison donnée par l'arbitre : ${a['sans-aube'] === true ? '(aucune)' : a['sans-aube']}`);
      for (const m of franchis) { if (m.quoi === 'aube') ost(j, m); else comptesDuMoment(j, m); }
    }
    else for (const m of franchis) comptesDuMoment(j, m);
  }
  if (v.meteo && v.horloge && !a['sans-meteo']) {
    const passees = a['regler-jour'] !== undefined ? 0 : heuresDuTour, vents = [];
    for (let i = 0; i < passees; i++) { const c = M.ventDUneHeure(v.meteo, deMeteo); if (c) vents.push(c); }
    M.assurer(v.meteo, v.horloge.jour, deMeteo);
    const apres = M.tempsA(v), avantTxt = M.texteTemps(tempsDuTour), apresTxt = M.texteTemps(apres), eff = M.lignesEffets(apres);
    if (apres.pluie >= 2 && tempsDuTour.pluie < 2 && v.meteo.vent.force < 2) { v.meteo.vent.force = 2; vents.push('la pluie battante amène des rafales'); }
    t.vent = M.ventPourLeFeu(v.meteo.vent);
    dire(j, `  météo (${M.SAISONS[v.meteo.saison].nom}) : ${apresTxt} ; ${M.texteVent(v.meteo.vent)}${eff.length ? ' — ' + eff.join(' ; ') : ''}`);
    if (apresTxt !== avantTxt) { changer(j, `LE TEMPS CHANGE : ${avantTxt} → ${apresTxt}`); ensuite(j, `le temps a changé, dis-le dans les DEUX comptes rendus : « ${apresTxt} »${eff.length ? ' (' + eff.join(' ; ') + ')' : ''}. Tout le monde le sent ; personne ne sait combien de temps cela durera.`); }
    if (vents.length) { changer(j, `LE VENT : ${vents.join(' ; ')} — à présent ${M.texteVent(v.meteo.vent)}`); ensuite(j, `le vent a changé (${M.texteVent(v.meteo.vent)}) : dis-le aux camps qui ont des navires en route ou un incendie sous les yeux.`); }
  }
  // réglage du 6 décembre : les crans restent acquis tant que l'attaquant tient le terrain gagné ; ils ne sont rendus
  // que pour les passages qu'il a lâchés (--terrain-lache "clé du passage", plusieurs séparés par des virgules)
  const laches = liste(a['terrain-lache']);
  for (const cle of laches) migrerCombatLibelle(j, cle);
  for (const [cle, c] of Object.entries(v.combats)) if (c.tour < j.tour) {
    if (laches.includes(cle)) {
      c.quarts = Math.max(0, (Number.isFinite(c.quarts) ? c.quarts : (Number(c.crans) || 0) * 4) - 4);
      c.crans = Math.floor(c.quarts / 4);
      if (c.crans <= 0) delete v.combats[cle];
      changer(j, `passage « ${cle} » : terrain lâché par l'attaquant, un cran rendu au défenseur (${Math.max(0, c.crans)})`);
    }
    else dire(j, `  passage « ${cle} » : pas de combat ce tour, ${c.crans} cran(s) gardé(s) (si l'attaquant a quitté le terrain : --terrain-lache "${cle}")`);
  }
  // le feu : un jet toutes les DEUX HEURES (c'était « un tour sur deux » quand un tour valait une heure) ; l'heure en trop est gardée
  const heuresDeFeu = (v.feu_heures || 0) + heuresDuTour, jetsDeFeu = Math.floor(heuresDeFeu / 2); v.feu_heures = heuresDeFeu % 2;
  for (let kFeu = 0; kFeu < jetsDeFeu; kFeu++) {
    // « id » ou « id:camp » : avec le camp, celui qui fait reculer le feu y gagne la faveur des habitants (chapitre 12)
    const combattuPar = Object.fromEntries(liste(a['feu-combattu']).map((x) => String(x).split(':')));
    // les troupes qui ont l'ordre d'éteindre le feu comptent seules (--sans-feu-auto pour l'empêcher) ; ce que dit l'arbitre passe devant
    if (!a['sans-feu-auto']) for (const [id, c] of Object.entries(pompiersDuTour(j, meleDuTour(j)))) if (!(id in combattuPar)) { combattuPar[id] = c; dire(j, `  feu à ${id} : combattu sur ordre (${c === 'deux' ? 'les deux camps' : 'les ' + c})`); }
    const combattu = Object.keys(combattuPar);
    for (const [id, s] of Object.entries(v.secteurs).filter(([, s]) => s.feu >= 1)) {
      const avant = s.feu, mods = [[secteurCarte(j, id)?.feu_mod || 0, 'caractère du secteur']];
      if (t.vent && t.vent !== 'calme') mods.push([1, `vent du ${t.vent}`]);
      if (combattu.includes(id)) mods.push([-2, 'on combat le feu']);
      if (a.pluie || effetsDuTour.feu) mods.push([-3, 'pluie']);
      const d = jet(j, '1d6', mods.reduce((x, y) => x + y[0], 0), `feu à ${id} (niveau ${avant}) : 5+ monte, 6+ gagne le voisin sous le vent, 1 ou moins baisse`);
      if (d.total >= 5 && avant < 3) mettreFeu(j, id, avant + 1, s.contre, { par: s.feu_par || null });
      if (d.total >= 6 && avant >= 2 && SOUS_LE_VENT[t.vent]) {
        const moi = secteurCarte(j, id).centre, [vx, vy] = SOUS_LE_VENT[t.vent];
        const cands = voisins(j, id).map((l) => secteurCarte(j, l.autre)).filter((sv) => sv && sv.nature !== 'eau' && sv.centre)
          .map((sv) => { const dx = sv.centre[0] - moi[0], dy = sv.centre[1] - moi[1]; return [sv.id, (dx * vx + dy * vy) / (Math.hypot(dx, dy) || 1)]; })
          .filter(([, cos]) => cos > 0.3).sort((x, y) => y[1] - x[1]);
        if (cands.length) mettreFeu(j, cands[0][0], 1, s.contre, { par: s.feu_par || null });
      }
      if (d.total <= 1 && avant > 0) { s.feu = avant - 1; changer(j, `secteur ${id} : le feu baisse au niveau ${s.feu}`); if (AUTRE_CAMP[combattuPar[id]]) gesteDeFaveur(j, id, combattuPar[id], 'ils ont fait reculer le feu'); }
    }
  }
  if (!jetsDeFeu && Object.values(v.secteurs).some((s) => s.feu >= 1)) dire(j, '  feu : pas de jet cette heure (un jet toutes les deux heures)');
  // le quartier tenu en ordre, compté seul (--sans-tenue-auto pour l'empêcher)
  if (!a['sans-tenue-auto']) quartiersTenus(j, meleDuTour(j));
  // ce qui brûle, ce qui gronde
  for (const [id, s] of Object.entries(v.secteurs)) {
    if (s.feu >= 2) for (const p of v.pions) {
      if (p.secteur !== id || !(p.effectif > 0) || ['rendu', 'détruite', 'détruit', 'abattu', 'hors jeu'].includes(p.etat)) continue;
      const base = p.effectif, perte = Math.min(base, pct(base, 10)), tues = morts(p, perte);
      if (perte) { p.effectif -= perte; changer(j, `${p.nom} : feu de niveau ${s.feu}, −${perte} hommes dont ${tues} morts (10 %) → ${p.effectif}`); }
      else dire(j, `  ${p.nom} : feu de niveau ${s.feu}, pertes arrondies à zéro (${base} hommes).`);
      if (p.etat === 'en déroute') { dire(j, `  ${p.nom} : déjà en déroute, pas de nouveau test de moral dans le feu.`); continue; }
      const f = fiche(j, p), rupture = f.rupture_pct || 30;
      let seuil = (Number.isFinite(p.moral) ? p.moral : f.moral || 6) - 1;
      if (pertesCumulees(p) > rupture) seuil -= 2;
      const d = jet(j, '2d6', 0, `moral de ${p.nom} dans le feu de ${id} : tient à ${seuil} ou moins`), ecart = d.total - seuil;
      if (ecart <= 0) { dire(j, `  ${p.nom} : tient dans le feu (moral ${p.moral ?? f.moral ?? 6}, seuil ${seuil}).`); continue; }
      if (p.type === 'mercenaires') {
        const acheteur = camp(p) === 'noirs' ? 'verts' : 'noirs';
        p.etat = 'rendu'; p.attend_offre = { depuis: j.tour }; p.statut = "ont cessé le combat : attendent l'offre";
        changer(j, `${p.nom} : cède dans le feu et cesse le combat, attend une offre des ${acheteur}.`);
        ensuite(j, `DIS-LE AUX DEUX CAMPS qui les voient : les ${acheteur} peuvent racheter ${p.nom} avec node outils/resoudre.mjs racheter --pion ${p.id}.`);
      } else if (ecart <= 3 || pertesCumulees(p) <= 0) {
        p.moral = Math.max(0, (p.moral ?? f.moral ?? 6) - 1); p.etat = 'ébranlé';
        changer(j, `${p.nom} : ébranlé par le feu (raté de ${ecart}), moral ${p.moral}.`);
      } else {
        p.moral = Math.max(0, (p.moral ?? f.moral ?? 6) - 3); p.etat = 'en déroute';
        changer(j, `${p.nom} : en déroute dans le feu (raté de ${ecart}), moral ${p.moral}.`);
        ensuite(j, `replace ${p.nom} vers une issue sûre (poser --pion ${p.id} --secteur …) ; sans issue, il se rend.`);
      }
    }
    if (s.colere >= 6) ensuite(j, `ÉMEUTE à ${id} contre les ${s.contre || '?'} : une foule (500, qualité 1, moral 6, mêlée 1) attaque la troupe la plus proche de ce camp. S'il n'a aucune troupe dans le quartier ni chez ses voisins : les habitants passent à l'autre camp (chapitre 12, la faveur) — une porte de la ville de ce quartier qu'aucune troupe ne garde lui est ouverte, et toute milice du camp fautif qui y revient teste son moral à −2.`);
    else if (s.colere >= 4) ensuite(j, `troubles à ${id} contre les ${s.contre || '?'} : mouvement ÷ 2, les habitants renseignent l'autre camp ; une milice urbaine ou une levée de la ville du camp fautif qui s'y trouve teste son moral à −1.`);
  }
  // fatigue, dragons au repos
  const reposes = new Set(liste(a.repos));
  const reposEffectif = new Set(reposes);
  for (const id of reposes) { const p = pion(j, id); p.fatigue = Math.max(0, (p.fatigue || 0) - heuresDuTour); changer(j, `${p.nom} : repos${heuresDuTour > 1 ? ` de ${heuresDuTour} heures` : ''}, fatigue ${p.fatigue}`); }
  // le repos que le moteur compte seul : fatiguée, ni combat ni tir ni marche ce tour, aucun ennemi dans son secteur (--sans-repos-auto pour l'empêcher)
  if (effetsDuTour.fatigue >= 2) dire(j, '  canicule : personne ne se repose au soleil, le repos compté par le moteur est suspendu ce tour');
  else if (!a['sans-repos-auto']) {
    const mele = new Set();
    for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && /^(combat|tir|porte|duel|fuite|dragon|scorpions)\b/.test(String(l.commande || ''))) for (const m of String(l.commande).split(/[\s,]+/)) mele.add(m);
    // ce que l'horloge a réglé seule (ses tirs, ses combats) : ses lignes disent qui a agi (acteurs)
    for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && l.source === 'horloge' && Array.isArray(l.acteurs)) for (const m of l.acteurs) mele.add(m);
    const hors = ['rendu', 'abattu', 'détruite'];
    const position = (p) => Number.isFinite(p.x) && Number.isFinite(p.y) ? [p.x, p.y] : secteurCarte(j, p.secteur)?.centre || null;
    const nuit = !!v.horloge && v.horloge.heure > HEURES_DE_JOUR;
    const facteurVue = effetsDuTour.vue || 1;
    const tireurVoisinEnMenace = (cible) => {
      if (!cible.secteur) return null;
      const liens = voisins(j, cible.secteur);
      const actifs = v.pions.filter((t) => t.camp && t.camp !== cible.camp && t.camp !== 'peuple' && t.effectif > 0
        && !hors.includes(t.etat) && t.etat !== 'en déroute' && t.secteur && t.secteur !== cible.secteur);
      for (const t of actifs) {
        const arme = fiche(j, t).tir || {};
        if (!(arme.force > 0) || !(arme.portee_m > 0) || (t.fleches !== undefined && t.fleches <= 0)) continue;
        const lien = liens.find((l) => l.autre === t.secteur);
        if (!lien) continue;       // même théâtre de secteur voisin que les tirs automatiques de l'horloge
        if (lien.par === 'porte') {
          const porte = v.portes?.[lien.porte];
          const etatPorte = String(porte?.etat || 'fermee').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          if (!porte || !(porte.breche || porte.points <= 0 || /^(ouverte|enfoncee|breche)$/.test(etatPorte))) continue;
        }
        const A = position(t), B = position(cible);
        if (!A || !B) continue;
        const distance = Math.hypot(A[0] - B[0], A[1] - B[1]);
        if (distance > arme.portee_m + 40) continue;
        if (distance > vueSur(cible, { verite: v, tour: j.tour, nuit, facteur: facteurVue }).m + 40) continue;
        return t;
      }
      return null;
    };
    for (const p of v.pions) {
      if (!p.effectif || reposes.has(p.id) || fiche(j, p).famille !== 'troupes') continue;
      if (hors.includes(p.etat) || p.etat === 'en déroute' || mele.has(p.id) || p.marche_au_tour === j.tour || p.en_marche) continue;
      if (v.pions.some((x) => x.secteur === p.secteur && x.camp && x.camp !== p.camp && (x.effectif || x.taille) && !hors.includes(x.etat))) continue;
      const menace = tireurVoisinEnMenace(p);
      if (menace) { if (p.fatigue > 0) dire(j, `  ${p.nom} : pas de repos automatique — ${menace.nom} tient une ligne de tir à portée depuis le secteur voisin ${menace.secteur}`); continue; }
      reposEffectif.add(p.id);
      if (!(p.fatigue > 0)) continue;
      p.fatigue = Math.max(0, p.fatigue - heuresDuTour); changer(j, `${p.nom} : ${heuresDuTour > 1 ? heuresDuTour + ' heures' : 'une heure'} sans combat ni marche, loin de l'ennemi — fatigue ${p.fatigue}`);
    }
  }
  // Un vrai repos efface les quarts d'heure d'effort incomplets ; changer de tour, à lui seul, ne les efface pas.
  for (const id of reposEffectif) {
    const p = pion(j, id); if (p) delete p.effort_combat;
    for (const c of Object.values(v.combats || {})) if (c.effort?.[id]) delete c.effort[id];
  }
  // la chaleur (chapitre 14 quater) : marcher ou combattre fatigue plus vite — un tour sur deux par forte chaleur, à chaque tour en canicule
  if (effetsDuTour.fatigue && (effetsDuTour.fatigue >= 2 || j.tour % 2 === 0)) {
    const effort = new Set();
    for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && /^(combat|porte|poursuite)\b/.test(String(l.commande || ''))) for (const m of String(l.commande).split(/[\s,]+/)) effort.add(m);
    for (const p of v.pions) {
      if (!p.effectif || fiche(j, p).famille !== 'troupes' || ['rendu', 'abattu', 'détruite'].includes(p.etat) || p.a_bord_de || (p.fatigue || 0) >= 5) continue;
      if (!(effort.has(p.id) || p.marche_au_tour === j.tour || p.en_marche)) continue;
      p.fatigue = (p.fatigue || 0) + 1; changer(j, `${p.nom} : ${tempsDuTour.chaleur >= 2 ? 'canicule' : 'forte chaleur'}, l'effort pèse — fatigue ${p.fatigue}`);
    }
  }
  // le ravitaillement (chapitre 14 ter) : une troupe au calme à 250 m d'un train de son camp retrouve ses flèches, et une
  // part de ses blessés revient. Chaque heure de proximité calme doit être prouvée par la chronologie (positions,
  // mouvements, tirs et combats) ; les traits exigent toujours la dernière heure entière.
  const calculsTour = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour);
  let chronologie = null;
  try { chronologie = JSON.parse(fs.readFileSync(path.join(RACINE, 'mj', `chronologie-tour-${String(j.tour).padStart(2, '0')}.json`), 'utf8')); } catch { /* les bénéfices qui en dépendent resteront suspendus */ }
  const minutesFin = heuresDuTour * 60, minutesDebut = Math.max(0, minutesFin - 60);
  if (!a['sans-ravitaillement']) {
    const RAYON = 250, PLEIN = 12, hors = ['rendu', 'abattu', 'détruite', 'en déroute'];
    const mele = new Set();
    for (const l of calculsTour) if (/^(combat|tir|porte|duel|fuite|dragon|scorpions)\b/.test(String(l.commande || ''))) for (const m of String(l.commande).split(/[\s,]+/)) mele.add(m);
    // ce que l'horloge a réglé seule (ses tirs, ses combats) : ses lignes disent qui a agi (acteurs)
    for (const l of calculsTour) if (l.source === 'horloge' && Array.isArray(l.acteurs)) for (const m of l.acteurs) mele.add(m);
    const trains = v.pions.filter((t) => t.type === 'train' && t.effectif > 0 && t.x != null && !hors.includes(t.etat) && !t.pris);
    if (trains.length) for (const p of v.pions) {
      // les troupes, et les batteries et engins qui tirent des traits (ceux-là pour leurs traits seulement)
      const famR = fiche(j, p).famille;
      if (!p.effectif || p.type === 'train' || p.x == null || (famR !== 'troupes' && p.fleches === undefined)) continue;
      if (hors.includes(p.etat)) continue;
      const aSec = p.fleches !== undefined && p.fleches < PLEIN;
      // hors de combat = pertes − morts ; la moitié sont des blessés légers qui peuvent revenir (`revenus` : ceux déjà rentrés)
      const horsCombat = Math.max(0, (p.effectif_depart ?? p.effectif) - (p.effectif - (p.revenus || 0)) - (p.morts || 0));
      const reste = famR === 'troupes' ? Math.round(horsCombat / 2) - (p.revenus || 0) : 0;
      if ((!aSec || p.fleches >= PLEIN) && reste <= 0) continue;
      const train = trains.find((t) => t.camp === p.camp && Math.hypot(t.x - p.x, t.y - p.y) <= RAYON);
      if (!train) continue;
      if (v.pions.some((x) => x.secteur === p.secteur && x.camp && x.camp !== p.camp && (x.effectif || x.taille) && !hors.includes(x.etat))) continue;
      let heuresCalmes = 0, raisonCalme = null;
      if (reste > 0) for (let debut = 0; debut + 60 <= minutesFin; debut += 60) {
        const calme = heureCalmeRecharge(j, p, train, chronologie, calculsTour, debut, debut + 60);
        if (calme.ok) heuresCalmes++;
        else raisonCalme ||= calme.raison;
      }
      if (aSec && p.fleches < PLEIN) {
        const calme = heureCalmeRecharge(j, p, train, chronologie, calculsTour, minutesDebut, minutesFin);
        if (calme.ok) { p.fleches = PLEIN; changer(j, `${p.nom} : une heure continue au calme à portée du ${train.nom} — flèches pour ${PLEIN} tours`); }
        else dire(j, `  ${p.nom} : pas de recharge des traits — heure continue non établie (${calme.raison})`);
      }
      if (reste > 0 && heuresCalmes > 0) {
        const n = Math.min(reste, heuresCalmes * Math.max(1, Math.round(horsCombat / 20)));      // environ 5 % des pertes hors combat par heure calme près du train
        p.effectif += n; p.revenus = (p.revenus || 0) + n;
        changer(j, `${p.nom} : ${n} blessés légers reviennent dans les rangs, soignés au ${train.nom} → ${p.effectif} (${reste - n} peuvent encore revenir)`);
      } else if (reste > 0) dire(j, `  ${p.nom} : pas de blessés revenus — aucune heure entière de proximité calme établie${raisonCalme ? ` (${raisonCalme})` : ''}.`);
    }
  }
  for (const p of v.pions) {
    if (p.taille === undefined || p.endurance === undefined || p.etat === 'abattu') continue;
    const aAgi = dragonAAgitCeTour(j, p, calculsTour);
    const intervallesVol = intervallesDeVolDragon(j, p, chronologie, calculsTour, minutesFin, !aAgi);
    const minutesEnVol = intervallesVol.reduce((n, i) => n + i[1] - i[0], 0);
    if (minutesEnVol > 0) {
      p.vol_heures = Math.round(((p.vol_heures || 0) + minutesEnVol / 60) * 10000) / 10000;
      const points = Math.floor((p.vol_heures + 1e-8) / VOL_HEURES_PAR_POINT);
      if (points > 0) {
        p.vol_heures = Math.round((p.vol_heures - points * VOL_HEURES_PAR_POINT) * 10000) / 10000;
        if (p.endurance > 0) { p.endurance = Math.max(0, p.endurance - points); changer(j, `${p.nom} : ${points * VOL_HEURES_PAR_POINT} heures de vol cumulées, endurance ${p.endurance}/${p.endurance_max}${p.endurance === 0 ? ' — doit se poser et se reposer deux tours' : ''}`); }
      }
      if (p.endurance > 0 && p.vol_heures > 0) dire(j, `  ${p.nom} : ${Math.round((minutesEnVol / 60) * 100) / 100} h de vol ce tour, ${p.vol_heures} h sur ${VOL_HEURES_PAR_POINT} avant le prochain point d'endurance (${p.endurance}/${p.endurance_max}).`);
    }
    // AU REPOS : posé, et il n'a ni volé bas ni combattu ce tour — que sa posture dise « au repos » ou seulement « posé ».
    // Caraxès, « posé hors de la porte de Fer » depuis sa passe manquée, restait à 2 d'endurance faute du mot « repos ».
    if (!dragonEnVol(p) && !aAgi) {
      // DEUX HEURES de repos rendent 2 points (« repos_tours » compte des heures : le nom date du temps où un tour en valait une)
      const finDuDernierVol = intervallesVol.at(-1)?.[1] ?? 0;
      const heuresRepos = intervallesVol.length ? Math.max(0, (minutesFin - finDuDernierVol) / 60) : heuresDuTour;
      if (intervallesVol.length) p.repos_tours = 0;      // le vol interrompt le repos continu ; seul le temps posé après l'atterrissage compte
      p.repos_tours = Math.round(((p.repos_tours || 0) + heuresRepos) * 10000) / 10000;
      while (p.repos_tours >= 2) {
        p.repos_tours -= 2; p.vol_heures = 0;
        if (p.endurance >= p.endurance_max) { p.repos_tours = 0; break; }
        p.endurance = Math.min(p.endurance_max, p.endurance + 2); changer(j, `${p.nom} : deux heures de repos, endurance ${p.endurance}/${p.endurance_max}`);
      }
    } else { p.repos_tours = 0; if (p.endurance === 0 && p.camp) ensuite(j, `${p.nom} est à bout d'endurance : il doit se poser et se reposer (poser --pion ${p.id} --posture "posé, au repos").${dragonEnVol(p) ? ' Il ne tient plus l\'air : pose-le dès ce tour, là où il est ou au plus près, et dis-le dans le compte rendu de son camp.' : ''}`); }
  }
  // l'alarme et les préparatifs de fuite
  for (const p of v.pions) if (fiche(j, p).famille === 'personnes' && p.type === 'personne' && p.pret_au_tour === undefined) {
    p.pret_au_tour = ALARME.tourPret(v, p, j.tour);
    changer(j, `${p.nom} : prêt à fuir au tour ${p.pret_au_tour}`);
  }
  // le corbeau et Vhagar
  const vh = t.vhagar;
  if (vh && vh.corbeau_parti_au_tour != null) {
    if (vh.corbeau_tours == null) dire(j, '  corbeau parti, mais Aemond est introuvable : Vhagar ne reviendra pas de la journée');
    else {
      const recu = vh.corbeau_parti_au_tour + vh.corbeau_tours, retour = recu + vh.vol_tours;
      dire(j, `  corbeau parti au tour ${vh.corbeau_parti_au_tour} : reçu au tour ${recu}, Vhagar au-dessus de la ville au tour ${retour}`);
      if (j.tour + 1 >= retour) ensuite(j, `VHAGAR ARRIVE au tour ${retour} : pose-le (poser --pion vhagar --secteur … --posture "en vol").`);
    }
  }
  // le vent, toutes les trois heures
  if (t.vent && j.tour % 3 === 0 && jet(j, '1d6', 0, 'le vent tourne sur 6').total === 6) {
    t.vent = ['nord', 'est', 'sud-est', 'sud-est', 'ouest', 'calme'][jet(j, '1d6', 0, 'nouveau vent : 1 nord, 2 est, 3–4 sud-est, 5 ouest, 6 calme').total - 1];
    changer(j, `le vent tourne : ${t.vent}`);
  }
  // un tour où l'on n'a lancé ni combat, ni tir, ni porte, ni dragon, ni moral, ni fuite : le compte rendu prend la forme courte
  const actes = ['combat', 'tir', 'porte', 'duel', 'dragon', 'scorpions', 'moral', 'fuite'];
  const commandeArmee = (l) => String(l.commande || '').replace(/^horloge\s*:\s*/i, '').trim().split(/\s+/)[0];
  const livres = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour && actes.includes(commandeArmee(l)));
  if (!livres.length && !a['avec-combat']) {
    dire(j, 'TOUR SANS COMBAT : aucune résolution armée ce tour.');
    ensuite(j, 'FORME COURTE (prompts/mj.md, « Tour sans combat ») : pas de dépêches par zone, pas de .json de gestes ; un compte rendu de huit lignes au plus par camp ; trois lignes au journal.');
  }
  ensuite(j, 'node outils/vues.mjs, puis les comptes rendus, puis avancer le tour dans partie.json — en dernier.');
}

// ------------------------------------------------------------------ chapitre 15 : le score
function score(j) {
  const v = j.verite, lignes = [];
  const pt = (n, quoi) => { if (n) lignes.push([n, quoi]); };
  const donjonTenu = v.secteurs['donjon-rouge']?.tenu_par === 'noirs';
  let pointsPortes = 0;
  // LE DONJON EN DEUX TEMPS : 6 points dès que les Noirs ont pris pied dans l'enceinte (une troupe noire debout dans le
  // château, qui n'est pas encore à eux), 18 en tout quand il est tenu. Le reste (personnes sorties, trésor) attend la prise.
  if (donjonTenu) pt(18, 'Donjon Rouge tenu');
  else if (v.pions.some((p) => p.camp === 'noirs' && p.secteur === 'donjon-rouge' && troupeDebout(j, p))) pt(6, 'les Noirs ont pris pied dans l\'enceinte du Donjon Rouge (il n\'est pas encore tenu)');
  // Progression à l'intérieur : les lieux tenus donnent chacun un point, jusqu'à trois.
  // Il faut au moins 100 hommes noirs en ordre au poste et aucun poste vert au même lieu.
  {
    let plan = { lieux: [] };
    try { plan = lirePlan(); } catch { /* partie sans plan détaillé du château */ }
    const lieux = new Map((plan.lieux || []).filter((l) => ['cour', 'batiment'].includes(l.genre) && !l.hors_plan && !l.ailleurs).map((l) => [l.id, l]));
    const noirs = new Set(), verts = new Set();
    for (const p of v.pions) {
      if (!troupeDebout(j, p)) continue;
      for (const q of p.postes || []) if ((q.effectif || 0) >= 100 && lieux.has(q.lieu)) {
        if (p.camp === 'noirs') noirs.add(q.lieu);
        else if (p.camp === 'verts') verts.add(q.lieu);
      }
    }
    const tenus = [...noirs].filter((id) => !verts.has(id)).slice(0, 3);
    pt(tenus.length, `lieux intérieurs du Donjon tenus (${tenus.length}/3 : ${tenus.map((id) => lieux.get(id).nom || id).join(', ') || 'aucun'})`);
  }
  // Pression de relève : à partir de la première aube située dans les 24 h avant l'ost,
  // −1 par aube avant son arrivée, puis −2 par aube après. Le coût cesse dès qu'une force
  // noire d'au moins 150 hommes en ordre a pris pied dans le Donjon ; plafond : −8.
  {
    const o = v.tirages?.ost, h = v.horloge || {}, jour = Number(h.jour), heure = Number(h.heure);
    const jourOst = o?.arrivee_au_jour || o?.jour_avant_garde;
    if (Number.isFinite(jour) && Number.isFinite(heure) && Number.isFinite(jourOst) && !donjonTenu) {
      const heureOst = o?.arrivee_au_jour ? (Number.isFinite(o.arrivee_heure) ? o.arrivee_heure - 1 : (o.arrivee_moment === 'soir' ? 14 : 0)) : (o.demi_journee === 'soir' ? 14 : 0);
      const arrivee = (jourOst - 1) * 24 + heureOst + (o?.arrivee_au_jour ? 0 : (o.retards_demi_journees || 0) * 12);
      const maintenant = (jour - 1) * 24 + Math.max(0, heure - 1), debut = arrivee - 24;
      const piedSolide = v.pions.some((p) => p.camp === 'noirs' && p.secteur === 'donjon-rouge' && (p.effectif || 0) >= 150 && troupeDebout(j, p));
      let malus = 0;
      if (!piedSolide) for (let d = 1; d <= jour; d++) {
        const aube = (d - 1) * 24;
        if (aube < debut || aube > maintenant) continue;
        malus += aube >= arrivee ? 2 : 1;
      }
      pt(-Math.min(8, malus), `relève du roi : attente sans pied solide dans le Donjon (−${Math.min(8, malus)}, plafond −8)`);
    }
  }
  // UNE PORTE DE LA VILLE FORCÉE ET TENUE : enfoncée, ouverte en brèche ou ouverte, avec une troupe noire debout dans son
  // quartier intérieur. 2 points pour chacune des deux premières, 1 point pour chaque suivante.
  {
    const forcees = Object.entries(v.portes || {}).filter(([, P]) => P.dedans && P.dedans !== P.dehors && secteurCarte(j, P.dedans)?.nature !== 'fosse' && (P.points <= 0 || ['enfoncee', 'ouverte'].includes(P.etat) || P.breche) && v.pions.some((p) => p.camp === 'noirs' && p.secteur === P.dedans && troupeDebout(j, p)));
    // 2 points pour chacune des deux premières, 1 point pour chaque porte suivante : au-delà de la deuxième, une porte gardait
    // zéro valeur, donc l'attaquant n'en essayait pas une troisième et le défenseur dégarnissait les autres sans rien payer.
    pointsPortes = Math.min(10, 2 * Math.min(2, forcees.length) + Math.max(0, forcees.length - 2));
    if (forcees.length) pt(pointsPortes, `porte(s) de la ville forcée(s) et tenue(s) : ${forcees.map(([n]) => n).join(', ')}${forcees.length > 2 ? ' (2 points pour chacune des deux premières, 1 pour chaque suivante)' : ''}`);
  }
  for (const p of v.pions) {
    if (p.type === 'personne' && /pris/i.test(p.statut || '')) pt(p.valeur || 0, `${p.nom} pris`);
    if (p.type === 'personne' && p.mort_par === 'noirs') pt(-Math.ceil((p.valeur || 0) / 2), `${p.nom} tué par le fait des Noirs`);
    if (p.type === 'tresor' && /pris/i.test(p.statut || '')) pt(Math.round((p.valeur || 0) * (v.tirages?.tresor?.part_presente ?? 1)), 'trésor pris, pour la part encore présente');
    if (p.camp === 'noirs' && p.taille !== undefined && p.etat === 'abattu') pt(-2 * p.taille, `${p.nom} perdu`);
  }
  // CHAQUE DRAGON VERT PRIS VIVANT rapporte sa taille : son `statut` contient « pris ». Abattu, il rapporte aussi
  // sa taille, comme un dragon capturé, et n'est pas compté deux fois. --dreamfyre-prise reste admis si le statut n'est pas noté.
  // UNE PERSONNE SORTIE DE LA VILLE (verite.sortis) n'est pas prise, mais elle a abandonné la capitale : si le Donjon Rouge
  // tombe, elle vaut aux Noirs la moitié de sa `valeur` (arrondie au-dessus). Si le Donjon tient, sa sortie ne coûte rien.
  // (rangée dans verite.sortis par le moteur, ou restée parmi les pions avec le statut « sorti de la ville »)
  const partis = new Map([...(v.sortis || []), ...v.pions.filter((p) => /sorti/i.test(p.statut || ''))].map((p) => [p.id, p]));
  if (v.secteurs['donjon-rouge']?.tenu_par === 'noirs') for (const p of partis.values()) {
    if (p.type === 'personne' && p.camp !== 'noirs' && !p.mort_par && !/pris/i.test(p.statut || '')) pt(Math.ceil((p.valeur || 0) / 2), `${p.nom} a fui la capitale, et le Donjon est tombé (la moitié de sa valeur)`);
  }
  // LE TRÉSOR SORTI, comme les personnes : s'il a quitté la ville (rangé parmi les sortis, statut « sorti », embarqué,
  // ou posé hors les murs) et que le Donjon Rouge tombe, il vaut aux Noirs la MOITIÉ de ce qu'il aurait valu pris
  // (sa valeur × la part encore présente), arrondie au-dessus. Jamais en plus de « trésor pris » ni de --tresor-perdu.
  if (v.secteurs['donjon-rouge']?.tenu_par === 'noirs' && !a['tresor-perdu']) {
    const tresors = new Map([...(v.sortis || []), ...v.pions].filter((p) => p.type === 'tresor').map((p) => [p.id, p]));
    for (const p of tresors.values()) {
      if (p.camp === 'noirs' || /pris|perdu|br[ûu]l|pill/i.test(p.statut || '')) continue;
      const dansSortis = (v.sortis || []).some((x) => x.id === p.id), c = p.secteur ? secteurCarte(j, p.secteur) : null;
      const dehors = dansSortis || !!p.sorti || /sorti/i.test(p.statut || '') || !!p.a_bord_de || (!!c && !c.dedans);
      if (!dehors) continue;
      const pris = (p.valeur || 0) * (v.tirages?.tresor?.part_presente ?? 1);
      pt(Math.ceil(pris / 2), `${p.nom || 'le trésor'} a quitté la ville, et le Donjon est tombé (la moitié de ce qu'il valait pris)`);
    }
  }
  const estDreamfyre = (p) => /dreamfyre/i.test(`${p.nom || ''} ${p.id || ''}`);
  const dragonsVerts = v.pions.filter((p) => p.camp === 'verts' && p.taille !== undefined);
  // Abattre un dragon vert rapporte aux Noirs sa taille, comme le prendre vivant : sinon la voie la plus meurtrière
  // valait moins que la capture, alors qu'elle retire définitivement la bête du conflit.
  for (const p of dragonsVerts.filter((p) => p.etat === 'abattu')) pt(p.taille, `${p.nom} abattu (sa taille)`);
  // un dragon ENCHAÎNÉ est pris dès que les Noirs tiennent son secteur : le moteur le voit seul
  // LA FOSSE AUX DRAGONS (réglage du 10 décembre) : un dragon enchaîné (type, ou posture « à la chaîne ») dans un secteur de
  // nature « fosse » est pris dès qu'une troupe noire y est debout — il faut d'abord forcer la porte de la Fosse.
  const enchaine = (p) => p.libre !== true && (p.type === 'dragon-enchaine' || /cha[iî]n|encha[iî]n/i.test(p.posture || ''));
  const dansLaFosse = (p) => secteurCarte(j, p.secteur)?.nature === 'fosse' && v.pions.some((q) => q.camp === 'noirs' && q.secteur === p.secteur && troupeDebout(j, q));
  const dragonsPris = dragonsVerts.filter((p) => p.etat !== 'abattu' && (/\bpris/i.test(p.statut || '') || (p.libre !== true && p.type === 'dragon-enchaine' && v.secteurs[p.secteur]?.tenu_par === 'noirs') || (enchaine(p) && dansLaFosse(p))));
  for (const p of dragonsPris) pt(p.taille, `${p.nom} pris vivant (sa taille)`);
  if (a['dreamfyre-prise'] && !dragonsPris.some(estDreamfyre)) pt(dragonsVerts.find(estDreamfyre)?.taille ?? 3, 'Dreamfyre prise vivante (sa taille)');
  if (a['daemon-perdu']) pt(-6, 'Daemon tué ou pris');
  // LA REINE PERDUE (réglage du 10 décembre). Rhaenyra n'a pas de pion : elle monte Syrax. Sa mort ou sa prise arrête la
  // partie (livret, chapitre 15) ET coûte 10 points : sans cela, une reine qui se pose au front ne risquait rien au compte.
  // Lue seule sur le dragon qu'elle monte (`etat_cavalier`, que le moteur écrit lui-même quand le cavalier tombe, ou `cavalier_etat` : « tuée », « morte », « prise », « captive »), ou dite par drapeau.
  if (a['rhaenyra-perdue'] || v.pions.some((p) => /rhaenyra/i.test(p.cavalier || '') && /tu[ée]|mort|pris|captiv/i.test(`${p.cavalier_etat || ''} ${p.etat_cavalier || ''}`))) pt(-10, 'Rhaenyra tuée ou prise');
  // seul le feu des NOIRS coûte : un feu vert se paie déjà par la colère et l'émeute (feu_par, posé par mettreFeu)
  pt(-2 * Object.values(v.secteurs).filter((s) => s.feu >= 3 && s.feu_par === 'noirs').length, 'secteurs embrasés par les Noirs (niveau 3)');
  // LA COLÈRE NE COMPTE QUE DANS LES MURS (réglage du 9 décembre) : hors de la ville, 0 point. Sans cela neuf faubourgs vides
  // occupés deux heures par de la cavalerie valaient +2, sans un combat.
  const colereDansLesMurs = (camp) => Object.entries(v.secteurs).filter(([id, s]) => s.contre === camp && secteurCarte(j, id)?.dedans).reduce((s, [, x]) => s + (x.colere || 0), 0);
  const colere = colereDansLesMurs('noirs');
  // par pas de cinq : un point par tranche de 5 (même pente que 2 par 10, mais un geste ou une proclamation se voit au compte)
  pt(-Math.floor(colere / 5), `colère contre les Noirs, dans les murs (somme ${colere})`);
  // la ville gagnée : les quartiers passés aux Noirs (tenus en ordre, voir quartiersTenus) et qui ne brûlent pas, et la colère tournée contre les Verts
  // Seuls comptent les quartiers DANS LES MURS (les faubourgs et le port se prennent sans combat), et seulement s'ils
  // sont TENUS DEDANS (réglage du 10 décembre) : une GARNISON, troupe noire en ordre (ni ébranlée ni en déroute) d'au moins
  // 150 hommes, dans le quartier même. Une troupe dans un quartier voisin ne suffit plus : chaque point coûte une garnison,
  // et une garnison mince est une cible pour les sorties. Un point par quartier, 12 au plus.
  const GARNISON_MIN = 150;
  const garnisons = new Set(v.pions.filter((p) => p.camp === 'noirs' && troupeDebout(j, p) && p.effectif >= GARNISON_MIN && !/[ée]branl|d[ée]route/i.test(p.etat || '')).map((p) => p.secteur));
  const garde = (id) => garnisons.has(id);
  const aEux = Object.entries(v.secteurs).filter(([id, s]) => s.tenu_par === 'noirs' && !(s.feu >= 2) && secteurCarte(j, id)?.nature === 'ville' && secteurCarte(j, id)?.dedans);
  const gagnes = aEux.filter(([id]) => garde(id)).length;
  const pointsQuartiers = Math.min(gagnes, Math.max(0, 10 - pointsPortes));
  pt(pointsQuartiers, `quartiers dans les murs tenus par les Noirs avec une garnison dedans (${gagnes} garnis ; ${pointsQuartiers} comptés après les portes, plafond partagé de 10 points)`);
  // LE VIEUX SEPTUAIRE (outils/septuaire.mjs) : tenu par une garnison noire en ordre de 150 hommes, sans Verts dedans
  try { if (tenantSeptuaire(v) === 'noirs') { const n = reglesSeptuaire().tenu_points; pt(n, `le vieux septuaire tenu par les Noirs (+${n})`); } } catch { /* pas de plan du septuaire */ }
  const colereVerts = colereDansLesMurs('verts');
  pt(Math.floor(colereVerts / 5), `colère de la ville contre les Verts, dans les murs (somme ${colereVerts})`);
  // LES TROUPES MISES HORS DE COMBAT (réglage du 10 décembre), à la place des pertes noires par 500 hommes. Par PION, et des
  // deux côtés : chaque pion de troupe d'un camp rendu, détruit ou en déroute À LA CLÔTURE vaut 1 point à l'autre camp, cinq
  // au plus par camp. Cela se lit sur la carte, ne pousse pas à saigner une garnison au scorpion, et un ralliement rend le point.
  const horsDeCombat = (camp) => v.pions.filter((p) => p.camp === camp && fiche(j, p)?.famille === 'troupes'
    // seulement DÉTRUITE (plus un homme, ou « détruite ») ou PARTIE DE LA CARTE (« hors jeu », « hors de la carte », « a quitté la carte ») :
    // une troupe en déroute ou rendue ne compte plus — elle peut encore se rallier, ou se paie ailleurs
    && (/d[ée]truit|abattu/i.test(p.etat || '') || /hors jeu|hors de la carte|quitt\S* la carte|a fui la carte/i.test(`${p.etat || ''} ${p.posture || ''} ${p.lieu || ''}`) || (p.effectif_depart > 0 && !(p.effectif > 0))));
  const hdcVerts = horsDeCombat('verts'), hdcNoirs = horsDeCombat('noirs');
  const nomsHdc = (l) => l.map((p) => p.nom || p.id).join(', ');
  if (hdcVerts.length) pt(Math.min(5, hdcVerts.length), `troupes vertes détruites ou parties de la carte : ${hdcVerts.length}${hdcVerts.length > 5 ? ', cinq comptées' : ''} — ${nomsHdc(hdcVerts)}`);
  if (hdcNoirs.length) pt(-Math.min(5, hdcNoirs.length), `troupes noires détruites ou parties de la carte : ${hdcNoirs.length}${hdcNoirs.length > 5 ? ', cinq comptées' : ''} — ${nomsHdc(hdcNoirs)}`);
  // ce que le défenseur a FAIT (et non seulement gardé) : engins de siège détruits, trains pris ou brûlés, sorties victorieuses
  const fam = (p) => { try { return fiche(j, p).famille; } catch { return null; } };
  const enginsPerdus = v.pions.filter((p) => p.camp === 'noirs' && ['tour-de-siege', 'trebuchet'].includes(p.type) && (/détruit/.test(p.etat || '') || p.structure <= 0)).length;
  pt(-2 * enginsPerdus, `engins de siège noirs détruits (${enginsPerdus})`);
  const trainsPerdus = v.pions.filter((p) => p.camp === 'noirs' && p.type === 'train' && (p.pris || p.detruit || /détruit|pris|brûl/.test(`${p.etat || ''} ${p.posture || ''}`))).length;
  pt(-trainsPerdus, `trains de vivres noirs pris ou brûlés (${trainsPerdus})`);
  const sorties = Math.min(3, (v.exploits?.verts?.sorties || 0) + (nombre(a.sorties) || 0));
  pt(-sorties, `sorties victorieuses du défenseur (${sorties}, trois au plus)`);
  if (a['vhagar-maitre']) pt(-6, 'Vhagar revenu et maître du ciel');
  if (a['tresor-perdu']) pt(-2, 'trésor brûlé ou pillé par la troupe');
  // LE RÉDUIT INCENDIÉ : seulement par le feu des Noirs. Le moteur le lit sur « feu_par » / « feu_des_noirs » des enceintes closes
  // (feu de dragon noir monté au niveau 2 au moins) ; --reduit-brule le dit à la main (un feu noir sans dragon), sauf si le
  // seul feu du château est celui de son défenseur.
  {
    const enc = ENCEINTES_FEU.map((id) => v.secteurs?.[id]).filter(Boolean);
    const noir = enc.some((s) => (s.feu_des_noirs || 0) >= 2), vertSeul = enc.some((s) => s.feu_par === 'verts') && !enc.some((s) => s.feu_par === 'noirs');
    if (noir) pt(-3, 'le réduit pris par le feu des Noirs');
    else if (a['reduit-brule'] && vertSeul) pt(0, 'le réduit a brûlé du feu de son défenseur : rien à retirer aux Noirs');
    else if (a['reduit-brule']) pt(-3, 'le réduit pris par le feu');
  }
  // DOMINATION MARITIME : trois voies utiles à l'assaut. Les navires de combat comptent par coques
  // opérationnelles × qualité ; transports, chalands et brûlots ne suffisent pas à tenir une voie.
  {
    const voies = [['baie', 'la baie'], ['embouchure', "l'embouchure"], ['nera-amont', 'la Néra en amont']];
    const combatNaval = new Set(['escadre', 'galeres', 'nefs-a-scorpions', 'nef-amirale']);
    const puissance = (c, secteur) => v.pions
      .filter((p) => p.camp === c && p.secteur === secteur && combatNaval.has(p.type)
        && (p.nefs || 0) > 0 && !/d[ée]truit|coul[ée]|pris|captur|hors jeu|en fuite|en d[ée]route|rendu|sorti/i.test(`${p.etat || ''} ${p.statut || ''}`))
      .reduce((n, p) => n + p.nefs * (fiche(j, p).qualite || 1), 0);
    const noirs = [], verts = [];
    for (const [id, nom] of voies) {
      const n = puissance('noirs', id), v = puissance('verts', id);
      if (n > 0 && n >= 2 * v) noirs.push(nom);
      else if (v > 0 && v >= 2 * n) verts.push(nom);
    }
    const maritime = noirs.length - verts.length;
    if (maritime) pt(maritime, `domination maritime : ${noirs.length ? `Noirs ${noirs.length}/3 (${noirs.join(', ')})` : ''}${noirs.length && verts.length ? ' ; ' : ''}${verts.length ? `Verts ${verts.length}/3 (${verts.join(', ')})` : ''}`);
  }
  const total = lignes.reduce((s, x) => s + x[0], 0);
  const issue = issueAuSiege(total, donjonTenu);
  dire(j, 'SCORE');
  for (const [n, quoi] of lignes) dire(j, `  ${signe(n).padStart(4)}  ${quoi}`);
  dire(j, `  total ${total} → ${issue}${!donjonTenu && total >= 35 ? ' (plafonnée : Donjon Rouge non tenu)' : ''}   (${LIBELLE_POINTS} ; l'issue de la table est celle de l'attaquant)`);
  // le même compte, lu par chaque camp : c'est cette phrase qui va dans la section « Fin de la partie » du compte rendu de ce camp
  dire(j, `  pour les Noirs (attaquant) : ${issuePour({ issue }, 'noirs')} ; pour les Verts (défenseur) : ${issuePour({ issue }, 'verts')}`);
  dire(j, '  (un dragon vert pris vivant se note sur son pion, statut « pris » ; pris vivant ou abattu, il rapporte sa taille ; à dire par drapeau si c\'est le cas : --rhaenyra-perdue (ou cavalier_etat « tuée » / « prise » sur Syrax), --daemon-perdu, --vhagar-maitre, --tresor-perdu, --reduit-brule, --sorties N pour une sortie victorieuse non comptée par le moteur ; une personne tuée par le fait des Noirs porte mort_par: "noirs")');
}

// ------------------------------------------------------------------ chapitre 7 bis : la route d'un navire, selon le vent
function naviguer(j) {
  const p = pion(j, a.pion), f = fiche(j, p);
  if (f.famille !== 'navires') throw new Error(`${p.nom} n'est pas un navire.`);
  const centre = (id) => { const c = secteurCarte(j, id)?.centre; return c ? { x: c[0], y: c[1] } : null; };
  const ici = Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : centre(p.secteur);
  const but = a.x !== undefined && a.y !== undefined ? { x: nombre(a.x), y: nombre(a.y) } : typeof a.vers === 'string' ? centre(a.vers) : null;
  if (!ici || !but) throw new Error('naviguer : il faut --vers <secteur> ou --x N --y N, et un navire posé sur la carte.');
  const vent = M.ventDe(j.verite), cap = M.capVers(ici, but), r = M.vitesseNavire(f, p.type, cap, vent);
  const heures = Math.max(0.25, nombre(a.heures, 1)), dist = Math.hypot(but.x - ici.x, but.y - ici.y), fait = Math.min(dist, r.kmh * 1000 * heures);
  const k = dist ? fait / dist : 1, x = Math.round(ici.x + (but.x - ici.x) * k), y = Math.round(ici.y + (but.y - ici.y) * k);
  dire(j, `NAVIGUER — ${p.nom} vers ${typeof a.vers === 'string' ? a.vers : `${but.x}, ${but.y}`} : ${Math.round(dist)} m, cap au ${M.nomVent(cap)}`);
  dire(j, `  ${M.texteVent(vent)} ; allure : ${r.allure} (${Math.round(r.angle)}° du lit du vent, voile ${r.greement})`);
  dire(j, `  ${r.moyen === 'aucun' ? 'IMMOBILE : ni vent ni rames' : `${r.kmh} km/h ${r.moyen === 'voile' ? `à la voile (${Math.round(r.part * 100)} % de sa vitesse de voile)` : 'à la rame'}`} → ${Math.round(fait)} m en ${heures} h${fait >= dist ? ' : ARRIVE' : r.kmh ? `, reste ${Math.round(dist - fait)} m (${Math.ceil((dist - fait) / (r.kmh * 1000 * heures))} tour(s) encore si le vent tient)` : ''}`);
  if (a.aller && fait > 0) {
    p.x = x; p.y = y; p.marche_au_tour = j.tour;
    if (fait >= dist && typeof a.vers === 'string') { etatSecteur(j, a.vers); p.secteur = a.vers; }
    changer(j, `${p.nom} : fait route ${r.moyen === 'voile' ? 'à la voile' : 'à la rame'}, ${Math.round(fait)} m → ${x}, ${y}${fait >= dist ? ` (arrivé${typeof a.vers === 'string' ? ' à ' + a.vers : ''})` : ''}`);
  } else if (fait > 0) dire(j, `  rien n'est déplacé : relance avec --aller, ou pose-le toi-même (poser --pion ${p.id} --x ${x} --y ${y}).`);
}

// ------------------------------------------------------------------
const COMMANDES = { 'combat-issue': combatIssue, naviguer, repli, combat, tir, poursuite, escalade, porte, moral, racheter, scorpions, dragon, duel, fuite, fouille, debusquer, furtif, sortir, entrer, poser, ranger, marquer, apaiser, faveur, precher, barricader, 'fin-de-tour': finDeTour, score };
if (!COMMANDES[commande]) {
  console.error(`Commandes : ${Object.keys(COMMANDES).join(', ')}. Le mode d'emploi est en tête de outils/resoudre.mjs.`);
  process.exit(2);
}
try {
  const j = charger();
  COMMANDES[commande](j);
  conclure(j, process.argv.slice(2).filter((x) => x !== '--essai').join(' '), { ecrireVerite: commande !== 'score' });
} catch (e) {
  console.error(`REFUSÉ : ${e.message}`);
  process.exit(1);
}
