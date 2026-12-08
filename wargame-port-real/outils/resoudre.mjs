// Les résolutions du livret, calculées — pour que le MJ juge et n'ait pas à compter.
//
//   node outils/resoudre.mjs <commande> [--options]     ajouter --essai pour ne rien écrire (les dés sont quand même jetés)
//
// Le MJ décide QUI, CONTRE QUI et DANS QUELLES CIRCONSTANCES ; l'outil lit les fiches, applique la table du
// livret (regles/livret.md), jette les dés, écrit le résultat dans etat/verite.json et dit ce qui reste à faire.
// Tout est consigné dans mj/calculs.jsonl ; les dés aussi dans mj/tirages.jsonl.
//
//   combat        --attaquants a,b --defenseurs c,d --passage ruelle|rue|porte|pont|artere|quai|breche|escalade|ouvert
//                 [--lieu <nom du passage disputé>] [--secteur <id>] [--barricade] [--montee] [--depuis-bateau]
//                 [--chef-att] [--chef-def] [--appui-tir] [--gene-par-tir] [--dragon-brule] [--dragon-intimide] [--flanc] [--mod N]
//                 (--barricade demande une barricade enregistrée par « barricader » ; --barricade origine pour celles de la mise en place)
//   tir           --tireur a --cible b [--exposes N] [--cible-abritee] [--cible-en-colonne] [--tireur-en-hauteur] [--fumee] [--mod N]
//   poursuite     --pion <troupe en déroute> --par <chevaliers ou dragon>          (20 % de pertes de plus, chapitre 7)
//   porte         --porte <nom ou secteur> --moyen belier|haches|dragon|reseau [--pion <id>] [--rempart-defendu] [--guet-ailleurs]
//   moral         --pion a [--chef] [--abri] [--dragon-ennemi] [--sans-retraite] [--donjon-perdu] [--quartier-daemon]
//                 [--reddition] [--lieu <passage>] [--mod N] [--voisin <le pion qui fuit sous ses yeux>]
//   scorpions     --batterie a --dragon b [--vise-batterie] [--surprise] [--fumee]
//   dragon        --dragon a --action supprimer|bruler|intimider [--cible <id>] [--secteur <id>] [--a-decouvert]
//                 [--surprise] [--fumee] [--nuit] [--sans-scorpions "raison"]   (les batteries à portée tirent d'abord)
//   duel          --a a1,a2 --b b1 [--agrippe] [--au-dessus <secteur>]
//                 [--pose]  le camp B est un dragon POSÉ : ses batteries amies à moins de 350 m tirent d'abord sur le camp A,
//                           et le camp A prend +2 de surprise, la première fois seulement et s'il n'est pas gardé
//                 [--garde] le dragon posé a une veille ordonnée (pas de surprise)   [--nuit] [--fumee] [--sans-scorpions "raison"]
//   fuite         --groupe p1,p2 [--par-eau] [--portes-tenues] [--dragon-patrouille] [--garde-royale] [--cerne] [--cache-dans <secteur>]
//   poser         --pion a [--secteur <id>] [--x N --y N] [--posture "…"] [--etat "…"] [--lieu "…"] [--a-bord-de <id>|aucun] [--statut "…"]
//                 [--pour-les-siens "ce que son camp croit" | --pour-les-siens rien]
//                 PLUSIEURS PIONS EN UN APPEL : --lot <fichier.json>, ou --lot '[{"pion":"a","secteur":"s","x":1,"y":2,"posture":"…"}, …]'
//                 (les mêmes clés que les options, sans les tirets : pion, secteur, x, y, posture, etat, lieu, statut, a-bord-de, pour-les-siens ;
//                 une option donnée sur la ligne de commande, --posture par exemple, vaut pour tous ceux du lot qui ne la disent pas)
//   ranger        --bataille <id> | --pions a,b,c   --x N --y N   [--formation ligne|colonne|assaut|defense]
//                 [--face-x N --face-y N]  le point VERS LEQUEL la bataille fait face (une porte, l'ennemi)
//                 [--secteur <id>] [--posture "…"] [--lieu "…"]
//                 chaque troupe reçoit SA place autour du point, selon son type : deux troupes ne se chevauchent jamais
//   marquer       --pion a --sommee | --enfermee | --libre                  (ce que les comptes d'aube doivent savoir)
//   apaiser       --secteur s1,s2                                           (ravitaillé ou apaisé : la colère ne monte pas à l'aube)
//   faveur        --secteur s1,s2 --camp noirs|verts [--raison "…"]        (un geste pour les habitants : feu éteint, grain, quartier
//                 protégé — livret, chapitre 12 : la colère contre ce camp baisse de 1 ; à zéro, elle monte de 1 contre l'autre camp)
//   barricader    --pion a --lieu "clé du passage"                          (un tour entier, jamais au contact)
//   fin-de-tour   [--heures N] [--regler-jour J --regler-heure H] [--sans-aube "raison"] [--terrain-lache "clé1,clé2"]
//                 [--repos a,b] [--sans-repos-auto] [--avec-combat] [--feu-combattu s1,s2] [--sans-feu-auto] [--sans-tenue-auto] [--pluie]
//                 [--date J/M | --date <saison>] pose la météo (chapitre 14 quater)   [--sans-meteo] ne la fait pas avancer ce tour
//   naviguer      --pion <navire> --vers <secteur> | --x N --y N [--heures N] [--aller]   (la route selon le vent : polaire, chapitre 7 bis)
//   score         [--daemon-perdu] [--vhagar-maitre] [--dreamfyre-prise] [--tresor-perdu] [--reduit-brule]

import { ESSAI, lireLignes, arguments_, liste, nombre, charger, fiche, pion, secteurCarte, voisins, etatSecteur, jet, dire, changer, ensuite, conclure } from './moteur.mjs';
import { momentDe, avancer, comptesDuMoment, tirScorpions, scorpionsAvant, PORTEE_SCORPIONS } from './auto.mjs';
import * as M from './meteo.mjs';
import * as ALARME from './alarme.mjs';
import { placer, faceVers, FORMATIONS } from '../page/formation.js';
import { lireOuNul, RACINE } from './moteur.mjs';
import { issueDuTotal, issuePour, LIBELLE_POINTS } from './issue.mjs';
import fs from 'node:fs';
import { lireReglages as reglagesRemparts } from './remparts.mjs';
import path from 'node:path';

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

// La colère monte de n contre un camp — moins ce que sa réserve de vivres (atout : colere_epargnee) lui épargne.
function monterColere(s, n, contre) {
  const e = contre ? s.colere_epargnee?.[contre] || 0 : 0, pris = Math.min(e, n);
  if (pris) s.colere_epargnee[contre] = e - pris;
  s.colere = Math.min(6, (s.colere || 0) + n - pris);
}

// ------------------------------------------------------------------ chapitre 11 : mettre le feu
function mettreFeu(j, id, niveau, contre, { explosion = true } = {}) {
  const s = etatSecteur(j, id);
  if (niveau <= s.feu) return;
  for (let n = s.feu + 1; n <= niveau; n++) {
    monterColere(s, [1, 1, 2][n - 1], contre);
    if (n === 3) for (const v of voisins(j, id)) { const sv = j.verite.secteurs[v.autre]; if (sv && secteurCarte(j, v.autre)?.nature !== 'eau') monterColere(sv, 1, contre); }
  }
  if (contre) s.contre = contre;
  s.feu = niveau; s.a_brule = true;
  changer(j, `secteur ${id} : feu niveau ${niveau}, colère ${s.colere}${s.contre ? ' contre les ' + s.contre : ''}`);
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
  changer(j, `ALARME au château (${raison}), tour ${j.tour} : les personnes peuvent recevoir l'ordre de fuir`);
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
const FACTEUR_PERTES = 2, PLANCHER_MALUS = -4;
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
  att.forEach((p) => libreCeTour(j, p, 'attaquer'));
  // la barricade doit exister : montée par « barricader », ou présente à la mise en place (--barricade origine)
  if (a.barricade && a.barricade !== 'origine') {
    const cleB = cleProche(a.lieu || `${a.secteur || def[0].secteur}:${passage}`);
    if (!Object.keys(j.verite.barricades || {}).some((k) => cleProche(k) === cleB))
      throw new Error(`Aucune barricade enregistrée à « ${a.lieu || cleB} »${Object.keys(j.verite.barricades || {}).length ? ' (enregistrées : ' + Object.keys(j.verite.barricades).join(' ; ') + ')' : ''}. Elle se monte avec « barricader » un tour avant ; si elle date de la mise en place : --barricade origine.`);
  }
  const fa = att.map((p) => fiche(j, p)), fd = def.map((p) => fiche(j, p));
  const presA = att.reduce((s, p) => s + p.effectif, 0), presD = def.reduce((s, p) => s + p.effectif, 0);
  let capA, capD;
  if (passage === 'escalade') {
    const echelles = att.filter((p) => (p.equipements || []).includes('échelles')).length;
    if (!echelles) throw new Error("Escalade impossible : aucun des attaquants ne porte d'échelles.");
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
  if (rapport < 0.4) { [pa, pd, effet] = [20 * FACTEUR_PERTES, 2 * FACTEUR_PERTES, 'R']; dire(j, '  rapport sous 0,4 : échec d\'office, sans jet'); }
  else {
    const col = rapport < 0.8 ? 0 : rapport < 1.25 ? 1 : rapport < 1.75 ? 2 : rapport < 2.5 ? 3 : rapport < 3.5 ? 4 : 5;
    d = jet(j, '2d6', mod, `combat ${a.lieu || passage}, colonne ${COLONNES[col]}`);
    [pa, pd, effet] = TABLE[ligneTable(d.total)][col];
    pa *= FACTEUR_PERTES; pd *= FACTEUR_PERTES;
    dire(j, `  colonne ${COLONNES[col]}, total ${d.total} → pertes ${pa} % / ${pd} % des engagés, effet ${effet} (${EFFET[effet]})`);
  }

  // pertes et fatigue
  const appliquer = (pions, eng, p, cote) => pions.forEach((x, i) => {
    const perte = Math.min(x.effectif, pct(eng[i], p));
    x.effectif -= perte;
    const releve = x.effectif + perte >= 2 * eng[i];
    const fatigue = passage === 'escalade' && cote === 'att' ? 1 : releve ? (j.tour % 2 ? 1 : 0) : 1;
    x.fatigue = Math.min(5, (x.fatigue || 0) + fatigue);
    const tues = morts(x, perte);
    changer(j, `${x.nom} : −${perte} hommes, dont ${tues} morts → ${x.effectif} (${Math.round(pertesCumulees(x))} % de pertes depuis le départ) ; fatigue ${x.fatigue}`);
  });
  appliquer(att, engA, pa, 'att'); appliquer(def, engD, pd, 'def');

  // crans, moral
  const cle = a.lieu || `${a.secteur || def[0].secteur}:${passage}`;
  const c = j.verite.combats[cle] || { crans: 0, attaquant: camp(att[0]) };
  c.tour = j.tour;
  const dus = [];
  if (effet === 'R') { c.crans = Math.max(0, c.crans - 1); att.forEach((p) => dus.push([p, 0, 'repoussé'])); }
  if (effet === 'P') { c.crans += 1; def.forEach((p) => { if (pertesCumulees(p) > (fiche(j, p).rupture_pct || 30) / 2) dus.push([p, 0, 'cède du terrain, pertes au-delà de la moitié du seuil']); }); }
  if (effet === 'P+') { c.crans += 2; def.forEach((p) => dus.push([p, -2, 'percée subie'])); }
  if (effet === 'E') {
    def.forEach((p) => { p.etat = 'en déroute'; p.moral = Math.max(0, p.moral - 3); changer(j, `${p.nom} : EN DÉROUTE, moral ${p.moral}`); });
    delete j.verite.combats[cle];
    ensuite(j, `le défenseur fuit vers son issue : replace-le (poser --pion … --secteur …) ; sans issue, il se rend. L'attaquant tient le passage.`);
    def.forEach((p) => ensuite(j, `si des chevaliers ou un dragon poursuivent ${p.nom} : node outils/resoudre.mjs poursuite --pion ${p.id} --par <le poursuivant>  (20 % de pertes de plus)`));
  } else if (c.crans >= 3) {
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
    monterColere(s, 1, camp(att[0])); s.contre = camp(att[0]);
    changer(j, `secteur ${sid} : combat de rue, colère ${s.colere} contre les ${s.contre}`);
  }
  if (d?.double && d.naturel === 2 && a['chef-att']) sortDuChef(j, 'de l\'attaquant');
  if (d?.double && d.naturel === 12 && a['chef-def']) sortDuChef(j, 'du défenseur');
}
function sortDuChef(j, qui) {
  const d = jet(j, '1d6', 0, `le chef ${qui} est touché : 1–2 tué, 3–4 blessé hors de combat, 5–6 égratigné`);
  dire(j, `  CHEF ${qui} : ${d.total <= 2 ? 'TUÉ' : d.total <= 4 ? 'blessé et hors de combat' : 'égratigné'}`);
  if (d.total <= 4) ensuite(j, `chef ${qui} perdu : test de moral pour sa troupe, et note-le dans la vérité.`);
}

// ------------------------------------------------------------------ chapitre 6 : le tir
function tir(j) {
  const t = pion(j, a.tireur), c = pion(j, a.cible), ft = fiche(j, t), fc = fiche(j, c);
  libreCeTour(j, t, 'tirer');
  const force = ft.tir?.force || 0;
  if (!force) throw new Error(`${t.nom} n'a pas d'arme de tir.`);
  if (t.fleches !== undefined && t.fleches <= 0) throw new Error(`${t.nom} n'a plus de flèches : un tour au calme près du train de bagages de son camp (à 250 m) les lui rend.`);
  const mods = [[force, `force de tir de ${t.nom}`], [-(fc.protection || 0), `protection de ${c.nom}`]];
  if (a['cible-abritee']) mods.push([-2, 'cible sur un rempart ou derrière une barricade']);
  if (a['cible-en-colonne']) mods.push([2, 'cible en colonne dans une rue ou sur une échelle']);
  if (a['tireur-en-hauteur']) mods.push([1, 'tireur sur un rempart ou un toit']);
  if (a.fumee) mods.push([-2, 'fumée ou nuit']);
  for (const [n, q] of M.effetsDe(M.tempsA(j.verite)).tirs) if (!(a.fumee && /brouillard/.test(q))) mods.push([n, q]);      // le temps qu'il fait (outils/meteo.mjs)
  if (nombre(a.mod)) mods.push([nombre(a.mod), 'modificateur donné par le MJ']);
  dire(j, `TIR — ${t.nom} sur ${c.nom} (portée utile ${ft.tir.portee_m} m : à toi de vérifier la distance et la vue)`);
  for (const [n, p] of mods) dire(j, `  ${signe(n)}  ${p}`);
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), `tir de ${t.nom} sur ${c.nom}`);
  const p = d.total >= 11 ? 9 : d.total >= 9 ? 6 : d.total >= 7 ? 3 : 0;
  if (t.fleches !== undefined) { t.fleches -= 1; changer(j, `${t.nom} : flèches pour ${t.fleches} tour(s)`); }
  if (!p) { dire(j, '  sans effet'); return; }
  // les pertes se comptent sur les hommes réellement exposés au tir (--exposes N), pas sur le pion entier
  const exposes = nombre(a.exposes) > 0 ? Math.min(c.effectif ?? 0, nombre(a.exposes)) : (c.effectif ?? 0);
  const base = exposes, perte = pct(base, p);
  if (c.effectif !== undefined) { c.effectif -= perte; const tues = morts(c, perte); changer(j, `${c.nom} : −${perte} hommes, dont ${tues} morts (${p} % de ${base} exposés) → ${c.effectif}`); }
  if (!(nombre(a.exposes) > 0)) dire(j, '  (pertes comptées sur tout le pion : donne --exposes N si une partie seulement est sous le tir)');
  dire(j, `  ${p} % de pertes — tir d'appui RÉUSSI (donne --appui-tir au combat ami contre cette cible)`);
  if (d.total >= 9 && d.total <= 10) ensuite(j, `${c.nom} attaque à −1 ce tour : si elle attaque, ajoute --gene-par-tir à son combat.`);
  if (d.total >= 11) ensuite(j, `test de moral dû — ${c.nom} : node outils/resoudre.mjs moral --pion ${c.id}`);
}

// ------------------------------------------------------------------ chapitre 8 : les portes
function trouverPorte(j, q) {
  const e = Object.entries(j.verite.portes).find(([nom, p]) => nom === q || p.dedans === q || p.dehors === q || nom.toLowerCase().includes(String(q).toLowerCase()));
  if (!e) throw new Error(`Porte inconnue : « ${q} ». Donne son nom ou son secteur.`);
  return { nom: e[0], p: e[1] };
}
function porte(j) {
  const { nom, p } = trouverPorte(j, a.porte);
  if (p.points <= 0 || ['ouverte', 'enfoncee'].includes(p.etat)) throw new Error(`${nom} est déjà ${p.etat}.`);
  dire(j, `PORTE — ${nom}, ${p.points} point(s), par ${a.moyen}`);
  let retire = 0;
  if (a.moyen === 'belier') {
    const servant = pion(j, a.pion);
    if (!(servant.equipements || []).includes('bélier')) throw new Error(`${servant.nom} n'a pas de bélier : --moyen haches.`);
    retire = jet(j, '1d6', a['rempart-defendu'] ? 0 : 2, `bélier de ${servant.nom} sur ${nom}${a['rempart-defendu'] ? ', rempart défendu et non supprimé' : ''}`).total;
    if (a['rempart-defendu']) ensuite(j, `le rempart tire sur ${servant.nom} à +2 : node outils/resoudre.mjs tir --tireur <garnison> --cible ${servant.id} --tireur-en-hauteur --mod 2`);
  } else if (a.moyen === 'haches') retire = jet(j, '1d3', 0, `haches sur ${nom}`).total;
  else if (a.moyen === 'dragon') {
    const d = pion(j, a.pion);
    actionLourde(j, d);
    if (!essuyerLesTraits(j, d, null, p.dedans)) { dire(j, '  la porte n\'est pas touchée'); return; }
    retire = jet(j, '1d6', d.taille, `feu de ${d.nom} sur ${nom}`).total;
    mettreFeu(j, p.dedans, 1, camp(d));
  } else if (a.moyen === 'reseau') {
    const seuil = a['guet-ailleurs'] ? 7 : 9;
    const d = jet(j, '2d6', 0, `le réseau ouvre ${nom} de l'intérieur : ${seuil}+ ouverte, 4 ou moins le réseau est pris`);
    if (d.total >= seuil) retire = p.points;
    else if (d.total <= 4) { const r = j.verite.pions.find((x) => x.type === 'reseau'); if (r) { r.decouvert = true; r.etat = 'pris'; changer(j, `${r.nom} : DÉCOUVERT et pris`); } }
    else dire(j, '  la porte reste fermée, le réseau n\'est pas pris');
  } else throw new Error('--moyen : belier, haches, dragon ou reseau.');
  p.points = Math.max(0, p.points - retire);
  if (p.points === 0) { p.etat = a.moyen === 'reseau' ? 'ouverte' : 'enfoncee'; alarme(j, `${nom} est tombée`); }
  changer(j, `${nom} : −${retire} → ${p.points} point(s), ${p.etat}`);
  if (p.points === 0 && etatSecteur(j, p.dedans).feu >= 2) ensuite(j, `le secteur brûle au niveau 2 : la porte est tombée mais le passage reste infranchissable tant que l'incendie dure.`);
}

// ------------------------------------------------------------------ chapitre 10 : le moral
function moral(j) {
  const p = pion(j, a.pion), f = fiche(j, p);
  if (typeof a.voisin === 'string') {
    const fuyard = pion(j, a.voisin), qf = fiche(j, fuyard).qualite || 3, qp = f.qualite || 3;
    dire(j, `MORAL — ${p.nom} voit fuir ${fuyard.nom}`);
    if (qf < qp) { dire(j, `  PAS DE TEST : ${fuyard.nom} (qualité ${qf}) vaut moins que ${p.nom} (qualité ${qp}) ; sa fuite ne l'emporte pas`); return; }
    // la contagion ne fait qu'un bond : une troupe qui a fui en voyant fuir un voisin n'entraîne plus personne
    if (fuyard.deroute_par_contagion_au_tour != null) { dire(j, `  PAS DE TEST : ${fuyard.nom} a lui-même fui par contagion ; la panique ne se propage qu'une fois`); return; }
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

// ------------------------------------------------------------------ chapitre 9 : les dragons
function scorpions(j) {
  const b = pion(j, a.batterie), d = pion(j, a.dragon);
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
  if (!secteurCarte(j, sid)?.dedans) return mettreFeu(j, sid, niveau, camp(d));
  const s = etatSecteur(j, sid);
  mettreFeu(j, sid, Math.min(3, Math.max(niveau, s.feu + 1)), camp(d));
  monterColere(s, 1, camp(d)); s.contre = camp(d);
  changer(j, `secteur ${sid} : feu de dragon dans les murs, colère +1 → ${s.colere} contre les ${s.contre}`);
  if (s.feu >= 2) ensuite(j, `le secteur ${sid} brûle au niveau ${s.feu} : infranchissable, toute troupe dedans sort ou perd 10 % — les amis aussi.`);
}
function dragon(j) {
  const d = pion(j, a.dragon);
  const cible = a.cible ? pion(j, a.cible) : null;
  const sid = a.secteur || cible?.secteur;
  dire(j, `DRAGON — ${d.nom} : ${a.action}${cible ? ' ' + cible.nom : ''}${sid ? ' (secteur ' + sid + ')' : ''}`);
  if (!['supprimer', 'bruler', 'intimider'].includes(a.action)) throw new Error('--action : supprimer, bruler ou intimider.');
  if (a.action === 'supprimer' && !cible) throw new Error('--cible : la batterie ou le pion sur le rempart.');
  if (a.action === 'intimider' && !sid) throw new Error('--secteur.');
  if (a.action === 'bruler' && !cible && !sid) throw new Error('--cible ou --secteur.');
  if (a.action !== 'intimider') actionLourde(j, d);
  if (!essuyerLesTraits(j, d, cible, sid)) { dire(j, `  l'action de ${d.nom} n'a pas lieu`); return; }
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
      const p = d.feu * (a['a-decouvert'] ? 4 : 2), perte = pct(cible.effectif, p);
      cible.effectif -= perte; changer(j, `${cible.nom} : −${perte} hommes (${p} %) → ${cible.effectif}`);
      if (!a['a-decouvert']) feuDeDragon(j, cible.secteur, 1, d);
      ensuite(j, `test de moral dû — ${cible.nom} : node outils/resoudre.mjs moral --pion ${cible.id} --mod ${a['a-decouvert'] ? -Math.floor(d.feu / 2) : -1}`);
      ensuite(j, `au combat ami contre ${cible.nom} ce tour : --dragon-brule`);
    } else if (sid) feuDeDragon(j, sid, 2, d);
    else throw new Error('--cible ou --secteur.');
  } else if (a.action === 'intimider') {
    if (!sid) throw new Error('--secteur.');
    if (secteurCarte(j, sid)?.dedans) { const s = etatSecteur(j, sid); monterColere(s, 1, camp(d)); s.contre = camp(d); changer(j, `secteur ${sid} : colère ${s.colere} contre les ${s.contre}`); }
    for (const p of j.verite.pions) if (p.secteur === sid && p.camp !== d.camp && p.effectif && (fiche(j, p).qualite || 3) <= 1 && p.etat !== 'en déroute') ensuite(j, `test de moral dû — ${p.nom} (qualité 1 sous le dragon) : node outils/resoudre.mjs moral --pion ${p.id}  (derrière un rempart ou une barricade : --abri --mod 1, soit +2)`);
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
  // Dragon posé (chapitre 9) : ses batteries amies à moins de 350 m tirent d'abord sur les assaillants ; le +2 de
  // surprise ne vaut que la première fois, et seulement s'il n'est gardé ni par une batterie ni par une veille ordonnée.
  let surprise = 0;
  if (a.pose) {
    const posé = B[0], point = Number.isFinite(posé.x) && Number.isFinite(posé.y) ? [posé.x, posé.y] : secteurCarte(j, posé.secteur)?.centre || null;
    const garde = j.verite.pions.some((b) => b.engins && b.camp === posé.camp && !['détruite', 'rendu'].includes(b.etat) && b.supprime_au_tour !== j.tour
      && (point && Number.isFinite(b.x) && Number.isFinite(b.y) ? Math.hypot(b.x - point[0], b.y - point[1]) <= PORTEE_SCORPIONS : b.secteur === posé.secteur));
    if (a['sans-scorpions']) dire(j, `  tir des batteries amies NON joué par le moteur — raison donnée par l'arbitre : ${a['sans-scorpions'] === true ? '(aucune)' : a['sans-scorpions']}`);
    else for (const d of [...A]) {
      if (!scorpionsAvant(j, d, { point, secteur: posé.secteur, fumee: !!(a.fumee || a.nuit || M.tempsA(j.verite).brouillard) }, blesser)) A.splice(A.indexOf(d), 1);
    }
    if (!A.length) { dire(j, '  aucun assaillant n\'arrive au contact : le duel n\'a pas lieu'); return; }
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

// ------------------------------------------------------------------ chapitre 14 : la fuite
function fuite(j) {
  const groupe = liste(a.groupe).map((id) => pion(j, id));
  if (!groupe.length) throw new Error('--groupe : les personnes qui fuient ensemble.');
  if (!j.verite.alarme_au_chateau) throw new Error("L'alarme n'est pas donnée au château : personne ne bouge.");
  const pasPrets = groupe.filter((p) => (p.pret_au_tour ?? Infinity) > j.tour);
  if (pasPrets.length) throw new Error(`Pas encore prêts : ${pasPrets.map((p) => `${p.nom} (tour ${p.pret_au_tour ?? '?'})`).join(', ')}. Il faut ${ALARME.delaisEnClair()} après l'alarme.`);
  const ids = groupe.map((p) => p.id), mods = [];
  if (ids.includes('p-larys')) mods.push([3, 'lord Larys les accompagne (passages secrets)']);
  if (a['par-eau'] && j.verite.pions.some((p) => p.camp === 'noirs' && p.nefs && ['embouchure', 'nera-amont'].includes(p.secteur))) mods.push([-2, 'le fleuve est fermé par une escadre']);
  if (a['portes-tenues']) mods.push([-2, 'toutes les portes sont tenues ou surveillées par les Noirs']);
  if (a['dragon-patrouille']) mods.push([-2, 'un dragon noir patrouille au-dessus de la ville']);
  if (ids.includes('p-aegon')) mods.push([-2, 'le groupe porte le roi alité']);
  if (ids.some((i) => ['p-jaehaera', 'p-maelor'].includes(i))) mods.push([-1, 'le groupe emmène un enfant']);
  if (a['garde-royale']) mods.push([1, 'la Garde Royale couvre la fuite']);
  if (a.cerne) mods.push([-3, 'le Donjon Rouge est déjà cerné']);
  dire(j, `FUITE — ${groupe.map((p) => p.nom).join(', ')}`);
  for (const [n, pq] of mods) dire(j, `  ${signe(n)}  ${pq}`);
  const d = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), 'fuite : 9+ sortis, 6–8 cachés en ville, 5 ou moins arrêtés');
  const statut = d.total >= 9 ? 'sorti de la ville' : d.total >= 6 ? 'caché en ville' : 'arrêté en chemin';
  for (const p of groupe) {
    p.statut = statut; p.dernier_test_fuite = j.tour;
    if (d.total >= 6 && d.total < 9 && typeof a['cache-dans'] === 'string') { etatSecteur(j, a['cache-dans']); p.secteur = a['cache-dans']; p.cache = true; }
    changer(j, `${p.nom} : ${statut}${p.statut === 'caché en ville' && p.cache ? ' (' + p.secteur + ')' : ''}`);
  }
  if (d.total >= 6 && d.total < 9) ensuite(j, 'nouveau test dans deux tours ; le réseau peut les trouver.');
  if (d.total < 6) ensuite(j, 'ils restent au château — ou sont pris si les Noirs tiennent le lieu.');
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
  if (s.faveur_au_tour === j.tour) { dire(j, `  secteur ${id} : un geste a déjà compté ce tour, celui-ci ne change rien`); return false; }
  s.faveur_au_tour = j.tour;
  const pq = raison ? ` (${raison})` : '';
  if ((s.colere || 0) > 0 && s.contre === camp) { s.colere -= 1; changer(j, `secteur ${id} : les habitants savent gré aux ${camp}${pq} — colère contre eux ${s.colere}`); }
  else if ((s.colere || 0) > 0 && s.contre && s.contre !== autre) dire(j, `  secteur ${id} : la colère vise un autre que les deux camps, le geste ne change rien`);
  else { s.colere = Math.min(6, (s.colere || 0) + 1); s.contre = autre; changer(j, `secteur ${id} : FAVEUR aux ${camp}${pq} — colère ${s.colere} contre les ${autre}`); }
  return true;
}
// Ce que le moteur compte SEUL de la faveur, à la fin du tour.
// Les pions mêlés à un combat ou à un tir ce tour (lus dans mj/calculs.jsonl).
function meleDuTour(j) {
  const m = new Set();
  for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && /^(combat|tir|porte|duel|fuite|dragon|scorpions|poursuite)\b/.test(String(l.commande || ''))) for (const x of String(l.commande).split(/[\s,]+/)) m.add(x);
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
    const la = j.verite.pions.filter((p) => p.secteur === id && p.camp && troupeDebout(j, p));
    const camps = [...new Set(la.map((p) => p.camp))];
    const maitre = s.tenu_par || 'verts';
    const calme = camps.length === 1 && AUTRE_CAMP[camps[0]] && !(s.feu >= 2) && !la.some((p) => mele.has(p.id)) && la.some((p) => (fiche(j, p).qualite || 3) >= 3 && !p.en_marche);
    if (!calme || camps[0] === maitre) { delete s.tenue; continue; }
    if (s.tenue?.camp !== camps[0]) { s.tenue = { camp: camps[0], depuis: j.tour }; continue; }
    if (s.tenue.vu_au_tour === j.tour || j.tour - s.tenue.depuis < 1) continue;
    s.tenue.vu_au_tour = j.tour;
    if (gesteDeFaveur(j, id, camps[0], "ils tiennent le quartier en ordre, et l'autre camp n'y est plus")) { s.tenu_par = camps[0]; delete s.tenue; }
  }
}
function faveur(j) {
  if (!liste(a.secteur).length) throw new Error('--secteur (un ou plusieurs, séparés par des virgules) et --camp.');
  for (const id of liste(a.secteur)) gesteDeFaveur(j, id, a.camp, typeof a.raison === 'string' ? a.raison : '');
}
// Une barricade : un tour entier d'un pion, jamais au contact (chapitre 8).
function barricader(j) {
  const p = pion(j, a.pion), cle = a.lieu;
  if (typeof cle !== 'string') throw new Error('--pion et --lieu "clé du passage".');
  const auContact = Object.keys(j.verite.combats).find((k) => cleProche(k) === cleProche(cle));
  if (auContact) throw new Error(`On se bat sur « ${auContact} » : une barricade ne se monte ni ne se refait au contact. Il faut un passage en arrière.`);
  if (Object.keys(j.verite.combats).length) dire(j, `  (passages où l'on se bat en ce moment : ${Object.keys(j.verite.combats).join(' ; ')} — si « ${cle} » est l'un d'eux sous un autre nom, annule)`);
  if (p.occupe_au_tour === j.tour) throw new Error(`${p.nom} a déjà son tour pris par un autre travail.`);
  p.occupe_au_tour = j.tour;
  (j.verite.barricades ??= {})[cle] = { tour: j.tour, par: p.id };
  dire(j, `BARRICADE — ${p.nom} à « ${cle} »`);
  changer(j, `barricade montée à « ${cle} » par ${p.nom}, qui ne fait rien d'autre ce tour (--barricade aux combats sur ce passage)`);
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
  for (const o of lot) poserUn(j, { ...communs, ...o, pion: o.pion ?? o.id, 'a-bord-de': o['a-bord-de'] ?? o.a_bord_de ?? communs['a-bord-de'], 'pour-les-siens': o['pour-les-siens'] ?? o.pour_les_siens ?? communs['pour-les-siens'] });
  dire(j, `  ${lot.length} pion(s) posé(s) en un appel.`);
}
function poserUn(j, a) {
  const p = pion(j, a.pion);
  // ce que son camp croit de lui : on fige ce qu'il était AVANT ce changement, avec le texte donné pour lieu
  if (a['pour-les-siens'] === 'rien') { delete p.pour_les_siens; changer(j, `${p.nom} : son camp sait désormais ce qu'il en est`); }
  else if (typeof a['pour-les-siens'] === 'string') {
    p.pour_les_siens = { secteur: p.secteur, x: p.x ?? null, y: p.y ?? null, posture: p.posture ?? null, etat: p.etat ?? null, statut: p.statut ?? null, garde: p.garde ?? null, a_bord_de: p.a_bord_de ?? null, ...(p.pour_les_siens || {}), lieu: a['pour-les-siens'] };
    changer(j, `${p.nom} : son camp le croit toujours « ${a['pour-les-siens']} » (vues.mjs le lui montrera ainsi jusqu'à --pour-les-siens rien)`);
  }
  if (typeof a.secteur === 'string') { etatSecteur(j, a.secteur); if (p.secteur !== a.secteur) { p.marche_au_tour = j.tour; delete p.en_marche; delete p.suite_a_faire; delete p.x; delete p.y; } p.secteur = a.secteur; }
  if (a.x !== undefined && a.y !== undefined) { p.x = nombre(a.x); p.y = nombre(a.y); }
  for (const c of ['posture', 'etat', 'lieu', 'statut']) if (typeof a[c] === 'string') p[c] = a[c];
  if (typeof a['a-bord-de'] === 'string') p.a_bord_de = a['a-bord-de'] === 'aucun' ? null : pion(j, a['a-bord-de']).id;
  dire(j, `POSER — ${p.nom}`);
  changer(j, `${p.nom} : secteur ${p.secteur}, posture « ${p.posture ?? ''} »${p.etat ? ', état « ' + p.etat + ' »' : ''}${p.a_bord_de ? ', à bord de ' + p.a_bord_de : ''} (vues.mjs le replacera au centre du secteur)`);
}

// ------------------------------------------------------------------ fin de tour : feu, peuple, horloges
const SOUS_LE_VENT = Object.fromEntries(['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'].map((n) => [n, M.sousLeVent(n)]));
function finDeTour(j) {
  const v = j.verite, t = v.tirages || {};
  dire(j, `FIN DU TOUR ${j.tour}`);
  // la météo (outils/meteo.mjs, chapitre 14 quater) : --date J/M ou --date <saison> la pose ; --sans-meteo la laisse où elle est
  const deMeteo = (n, motif) => jet(j, `1d${n}`, 0, motif).total;
  if (typeof a.date === 'string') { const m = M.poser(v, a.date, deMeteo); t.vent = M.ventPourLeFeu(m.vent); changer(j, `météo posée : ${M.texteDate(m.date) || 'sans date'}, ${M.SAISONS[m.saison].nom} ; ${M.texteVent(m.vent)}`); }
  const tempsDuTour = M.tempsA(v), effetsDuTour = M.effetsDe(tempsDuTour);      // le temps du tour qui s'achève
  // l'horloge (outils/auto.mjs) : --heures N (une par défaut) ; --regler-jour J --regler-heure H pour la poser ou la corriger
  if (a['regler-jour'] !== undefined) { v.horloge = { jour: nombre(a['regler-jour'], 1), heure: nombre(a['regler-heure'], 1) }; changer(j, `horloge réglée : ${momentDe(v.horloge)}`); }
  else if (!v.horloge) dire(j, '  horloge non réglée : ni aube ni ost du roi ne sont comptées. Pose-la une fois : fin-de-tour --regler-jour J --regler-heure H (heure 1 = aube, 15 = première heure de la nuit).');
  else {
    const heures = Math.max(1, nombre(a.heures, 1));
    const franchis = avancer(v.horloge, heures);
    changer(j, `horloge : +${heures} h → ${momentDe(v.horloge)} (à écrire tel quel dans partie.json, « moment »)`);
    if (a['sans-aube']) { if (franchis.length) dire(j, `  comptes d'aube NON faits par le moteur — raison donnée par l'arbitre : ${a['sans-aube'] === true ? '(aucune)' : a['sans-aube']}`); }
    else for (const m of franchis) comptesDuMoment(j, m);
  }
  if (v.meteo && v.horloge && !a['sans-meteo']) {
    const passees = a['regler-jour'] !== undefined ? 0 : Math.max(1, nombre(a.heures, 1)), vents = [];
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
  for (const [cle, c] of Object.entries(v.combats)) if (c.tour < j.tour) {
    if (laches.includes(cle)) { c.crans -= 1; if (c.crans <= 0) delete v.combats[cle]; changer(j, `passage « ${cle} » : terrain lâché par l'attaquant, un cran rendu au défenseur (${Math.max(0, c.crans)})`); }
    else dire(j, `  passage « ${cle} » : pas de combat ce tour, ${c.crans} cran(s) gardé(s) (si l'attaquant a quitté le terrain : --terrain-lache "${cle}")`);
  }
  // le feu, un tour sur deux
  if (j.tour % 2 === 0) {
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
      if (d.total >= 5 && avant < 3) mettreFeu(j, id, avant + 1, s.contre);
      if (d.total >= 6 && avant >= 2 && SOUS_LE_VENT[t.vent]) {
        const moi = secteurCarte(j, id).centre, [vx, vy] = SOUS_LE_VENT[t.vent];
        const cands = voisins(j, id).map((l) => secteurCarte(j, l.autre)).filter((sv) => sv && sv.nature !== 'eau' && sv.centre)
          .map((sv) => { const dx = sv.centre[0] - moi[0], dy = sv.centre[1] - moi[1]; return [sv.id, (dx * vx + dy * vy) / (Math.hypot(dx, dy) || 1)]; })
          .filter(([, cos]) => cos > 0.3).sort((x, y) => y[1] - x[1]);
        if (cands.length) mettreFeu(j, cands[0][0], 1, s.contre);
      }
      if (d.total <= 1 && avant > 0) { s.feu = avant - 1; changer(j, `secteur ${id} : le feu baisse au niveau ${s.feu}`); if (AUTRE_CAMP[combattuPar[id]]) gesteDeFaveur(j, id, combattuPar[id], 'ils ont fait reculer le feu'); }
    }
  } else if (Object.values(v.secteurs).some((s) => s.feu >= 1)) dire(j, '  feu : pas de jet ce tour (un tour sur deux, aux tours pairs)');
  // le quartier tenu en ordre, compté seul (--sans-tenue-auto pour l'empêcher)
  if (!a['sans-tenue-auto']) quartiersTenus(j, meleDuTour(j));
  // ce qui brûle, ce qui gronde
  for (const [id, s] of Object.entries(v.secteurs)) {
    if (s.feu >= 2) for (const p of v.pions) if (p.secteur === id && p.effectif && p.etat !== 'rendu') ensuite(j, `${p.nom} est dans ${id} qui brûle (niveau ${s.feu}) : il sort, ou perd 10 %.`);
    if (s.colere >= 6) ensuite(j, `ÉMEUTE à ${id} contre les ${s.contre || '?'} : une foule (500, qualité 1, moral 6, mêlée 1) attaque la troupe la plus proche de ce camp. S'il n'a aucune troupe dans le quartier ni chez ses voisins : les habitants passent à l'autre camp (chapitre 12, la faveur) — une porte de la ville de ce quartier qu'aucune troupe ne garde lui est ouverte, et toute milice du camp fautif qui y revient teste son moral à −2.`);
    else if (s.colere >= 4) ensuite(j, `troubles à ${id} contre les ${s.contre || '?'} : mouvement ÷ 2, les habitants renseignent l'autre camp ; une milice urbaine ou une levée de la ville du camp fautif qui s'y trouve teste son moral à −1.`);
  }
  // fatigue, dragons au repos
  const reposes = new Set(liste(a.repos));
  for (const id of reposes) { const p = pion(j, id); p.fatigue = Math.max(0, (p.fatigue || 0) - 1); changer(j, `${p.nom} : repos, fatigue ${p.fatigue}`); }
  // le repos que le moteur compte seul : fatiguée, ni combat ni tir ni marche ce tour, aucun ennemi dans son secteur (--sans-repos-auto pour l'empêcher)
  if (effetsDuTour.fatigue >= 2) dire(j, '  canicule : personne ne se repose au soleil, le repos compté par le moteur est suspendu ce tour');
  else if (!a['sans-repos-auto']) {
    const mele = new Set();
    for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && /^(combat|tir|porte|duel|fuite|dragon|scorpions)\b/.test(String(l.commande || ''))) for (const m of String(l.commande).split(/[\s,]+/)) mele.add(m);
    const hors = ['rendu', 'abattu', 'détruite'];
    for (const p of v.pions) {
      if (!p.effectif || !(p.fatigue > 0) || reposes.has(p.id) || fiche(j, p).famille !== 'troupes') continue;
      if (hors.includes(p.etat) || p.etat === 'en déroute' || mele.has(p.id) || p.marche_au_tour === j.tour || p.en_marche) continue;
      if (v.pions.some((x) => x.secteur === p.secteur && x.camp && x.camp !== p.camp && (x.effectif || x.taille) && !hors.includes(x.etat))) continue;
      p.fatigue -= 1; changer(j, `${p.nom} : un tour sans combat ni marche, loin de l'ennemi — fatigue ${p.fatigue}`);
    }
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
  // part de ses blessés revient. « Au calme » se compte comme le repos : ni combat, ni tir, ni marche ce tour, aucun
  // ennemi dans son secteur. Un train qui s'est battu ce tour, en déroute, rendu ou pris ne ravitaille pas.
  if (!a['sans-ravitaillement']) {
    const RAYON = 250, PLEIN = 12, hors = ['rendu', 'abattu', 'détruite', 'en déroute'];
    const mele = new Set();
    for (const l of lireLignes('mj/calculs.jsonl')) if (l.tour === j.tour && /^(combat|tir|porte|duel|fuite|dragon|scorpions)\b/.test(String(l.commande || ''))) for (const m of String(l.commande).split(/[\s,]+/)) mele.add(m);
    const trains = v.pions.filter((t) => t.type === 'train' && t.effectif > 0 && t.x != null && !hors.includes(t.etat) && !t.pris && !mele.has(t.id));
    if (trains.length) for (const p of v.pions) {
      if (!p.effectif || p.type === 'train' || p.x == null || fiche(j, p).famille !== 'troupes') continue;
      if (hors.includes(p.etat) || mele.has(p.id) || p.marche_au_tour === j.tour || p.en_marche) continue;
      const aSec = p.fleches !== undefined && p.fleches < PLEIN;
      // hors de combat = pertes − morts ; la moitié sont des blessés légers qui peuvent revenir (`revenus` : ceux déjà rentrés)
      const horsCombat = Math.max(0, (p.effectif_depart ?? p.effectif) - (p.effectif - (p.revenus || 0)) - (p.morts || 0));
      const reste = Math.round(horsCombat / 2) - (p.revenus || 0);
      if (!aSec && reste <= 0) continue;
      const train = trains.find((t) => t.camp === p.camp && Math.hypot(t.x - p.x, t.y - p.y) <= RAYON);
      if (!train) continue;
      if (v.pions.some((x) => x.secteur === p.secteur && x.camp && x.camp !== p.camp && (x.effectif || x.taille) && !hors.includes(x.etat))) continue;
      if (aSec) { p.fleches = PLEIN; changer(j, `${p.nom} : ravitaillée au ${train.nom} — flèches pour ${PLEIN} tours`); }
      if (reste > 0) {
        const n = Math.min(reste, Math.max(5, Math.round(horsCombat / 10)));
        p.effectif += n; p.revenus = (p.revenus || 0) + n;
        changer(j, `${p.nom} : ${n} blessés légers reviennent dans les rangs, soignés au ${train.nom} → ${p.effectif} (${reste - n} peuvent encore revenir)`);
      }
    }
  }
  for (const p of v.pions) {
    if (p.taille === undefined || p.endurance === undefined || p.etat === 'abattu') continue;
    if (/repos/i.test(p.posture || '')) {
      p.repos_tours = (p.repos_tours || 0) + 1;
      if (p.repos_tours >= 2) { p.endurance = Math.min(p.endurance_max, p.endurance + 2); p.repos_tours = 0; changer(j, `${p.nom} : deux tours de repos, endurance ${p.endurance}/${p.endurance_max}`); }
    } else { p.repos_tours = 0; if (p.endurance === 0 && p.camp) ensuite(j, `${p.nom} est à bout d'endurance : il doit se poser et se reposer (poser --pion ${p.id} --posture "posé, au repos").`); }
  }
  // l'alarme et les préparatifs de fuite
  if (v.alarme_au_chateau) for (const p of v.pions) if (fiche(j, p).famille === 'personnes' && p.type === 'personne' && p.pret_au_tour === undefined) {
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
  const livres = lireLignes('mj/calculs.jsonl').filter((l) => l.tour === j.tour && actes.includes(String(l.commande || '').split(' ')[0]));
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
  if (v.secteurs['donjon-rouge']?.tenu_par === 'noirs') pt(10, 'Donjon Rouge tenu');
  for (const p of v.pions) {
    if (p.type === 'personne' && /pris/i.test(p.statut || '')) pt(p.valeur || 0, `${p.nom} pris`);
    if (p.type === 'personne' && p.mort_par === 'noirs') pt(-Math.ceil((p.valeur || 0) / 2), `${p.nom} tué par le fait des Noirs`);
    if (p.type === 'tresor' && /pris/i.test(p.statut || '')) pt(Math.round((p.valeur || 0) * (v.tirages?.tresor?.part_presente ?? 1)), 'trésor pris, pour la part encore présente');
    if (p.camp === 'noirs' && p.taille !== undefined && p.etat === 'abattu') pt(-2 * p.taille, `${p.nom} perdu`);
  }
  if (a['dreamfyre-prise']) pt(3, 'Dreamfyre prise vivante');
  if (a['daemon-perdu']) pt(-8, 'Daemon tué ou pris');
  pt(-2 * Object.values(v.secteurs).filter((s) => s.feu >= 3).length, 'secteurs embrasés (niveau 3)');
  const colere = Object.values(v.secteurs).filter((s) => s.contre === 'noirs').reduce((s, x) => s + x.colere, 0);
  pt(-2 * Math.floor(colere / 10), `colère contre les Noirs (somme ${colere})`);
  // la ville gagnée : les quartiers passés aux Noirs (tenus en ordre, voir quartiersTenus) et qui ne brûlent pas, et la colère tournée contre les Verts
  const gagnes = Object.entries(v.secteurs).filter(([id, s]) => s.tenu_par === 'noirs' && QUARTIER_HABITE.has(secteurCarte(j, id)?.nature) && !(s.feu >= 2)).length;
  pt(Math.floor(gagnes / 4), `quartiers de la ville tenus par les Noirs (${gagnes})`);
  const colereVerts = Object.values(v.secteurs).filter((s) => s.contre === 'verts').reduce((s, x) => s + (x.colere || 0), 0);
  pt(2 * Math.floor(colereVerts / 10), `colère de la ville contre les Verts (somme ${colereVerts})`);
  const pertes = v.pions.filter((p) => p.camp === 'noirs' && p.effectif_depart).reduce((s, p) => s + p.effectif_depart - p.effectif, 0);
  pt(-Math.floor(pertes / 500), `pertes noires (${pertes} hommes)`);
  // ce que le défenseur a FAIT (et non seulement gardé) : engins de siège détruits, trains pris ou brûlés, sorties victorieuses
  const fam = (p) => { try { return fiche(j, p).famille; } catch { return null; } };
  const enginsPerdus = v.pions.filter((p) => p.camp === 'noirs' && ['tour-de-siege', 'trebuchet'].includes(p.type) && (/détruit/.test(p.etat || '') || p.structure <= 0)).length;
  pt(-2 * enginsPerdus, `engins de siège noirs détruits (${enginsPerdus})`);
  const trainsPerdus = v.pions.filter((p) => p.camp === 'noirs' && p.type === 'train' && (p.pris || p.detruit || /détruit|pris|brûl/.test(`${p.etat || ''} ${p.posture || ''}`))).length;
  pt(-trainsPerdus, `trains de vivres noirs pris ou brûlés (${trainsPerdus})`);
  const sorties = Math.min(3, (v.exploits?.verts?.sorties || 0) + (nombre(a.sorties) || 0));
  pt(-sorties, `sorties victorieuses du défenseur (${sorties}, trois au plus)`);
  if (a['vhagar-maitre']) pt(-10, 'Vhagar revenu et maître du ciel');
  if (a['tresor-perdu']) pt(-2, 'trésor brûlé ou pillé par la troupe');
  if (a['reduit-brule']) pt(-3, 'le réduit pris par le feu');
  const total = lignes.reduce((s, x) => s + x[0], 0);
  dire(j, 'SCORE');
  for (const [n, quoi] of lignes) dire(j, `  ${signe(n).padStart(4)}  ${quoi}`);
  dire(j, `  total ${total} → ${issueDuTotal(total)}   (${LIBELLE_POINTS} ; l'issue de la table est celle de l'attaquant)`);
  // le même compte, lu par chaque camp : c'est cette phrase qui va dans la section « Fin de la partie » du compte rendu de ce camp
  dire(j, `  pour les Noirs (attaquant) : ${issuePour({ issue: issueDuTotal(total) }, 'noirs')} ; pour les Verts (défenseur) : ${issuePour({ issue: issueDuTotal(total) }, 'verts')}`);
  dire(j, '  (à dire par drapeau si c\'est le cas : --dreamfyre-prise, --daemon-perdu, --vhagar-maitre, --tresor-perdu, --reduit-brule, --sorties N pour une sortie victorieuse non comptée par le moteur ; une personne tuée par le fait des Noirs porte mort_par: "noirs")');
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
const COMMANDES = { naviguer, combat, tir, poursuite, porte, moral, scorpions, dragon, duel, fuite, poser, ranger, marquer, apaiser, faveur, barricader, 'fin-de-tour': finDeTour, score };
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
