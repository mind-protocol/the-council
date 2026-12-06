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
//   tir           --tireur a --cible b [--cible-abritee] [--cible-en-colonne] [--tireur-en-hauteur] [--fumee] [--mod N]
//   porte         --porte <nom ou secteur> --moyen belier|haches|dragon|reseau [--pion <id>] [--rempart-defendu] [--guet-ailleurs]
//   moral         --pion a [--chef] [--abri] [--dragon-ennemi] [--sans-retraite] [--donjon-perdu] [--quartier-daemon]
//                 [--reddition] [--lieu <passage>] [--mod N]
//   scorpions     --batterie a --dragon b [--vise-batterie] [--surprise] [--fumee]
//   dragon        --dragon a --action supprimer|bruler|intimider [--cible <id>] [--secteur <id>] [--a-decouvert]
//   duel          --a a1,a2 --b b1 [--agrippe] [--au-dessus <secteur>]
//   fuite         --groupe p1,p2 [--par-eau] [--portes-tenues] [--dragon-patrouille] [--garde-royale] [--cerne] [--cache-dans <secteur>]
//   poser         --pion a [--secteur <id>] [--posture "…"] [--etat "…"] [--lieu "…"] [--a-bord-de <id>|aucun] [--statut "…"]
//   fin-de-tour   [--repos a,b] [--feu-combattu s1,s2] [--pluie]
//   score         [--daemon-perdu] [--vhagar-maitre] [--dreamfyre-prise]

import { ESSAI, arguments_, liste, nombre, charger, fiche, pion, secteurCarte, voisins, etatSecteur, jet, dire, changer, ensuite, conclure } from './moteur.mjs';

const a = arguments_();
const commande = a._[0];
const signe = (n) => (n > 0 ? `+${n}` : `${n}`);
const pct = (n, p) => Math.round((n * p) / 100);
const camp = (p) => p.camp;
const pertesCumulees = (p) => (p.effectif_depart ? 100 * (1 - p.effectif / p.effectif_depart) : 0);
const moyenne = (xs, poids) => { const s = poids.reduce((x, y) => x + y, 0) || 1; return xs.reduce((t, x, i) => t + x * poids[i], 0) / s; };

// ------------------------------------------------------------------ chapitre 11 : mettre le feu
function mettreFeu(j, id, niveau, contre, { explosion = true } = {}) {
  const s = etatSecteur(j, id);
  if (niveau <= s.feu) return;
  for (let n = s.feu + 1; n <= niveau; n++) {
    s.colere = Math.min(6, s.colere + [1, 1, 2][n - 1]);
    if (n === 3) for (const v of voisins(j, id)) { const sv = j.verite.secteurs[v.autre]; if (sv && secteurCarte(j, v.autre)?.nature !== 'eau') sv.colere = Math.min(6, sv.colere + 1); }
  }
  if (contre) s.contre = contre;
  s.feu = niveau;
  changer(j, `secteur ${id} : feu niveau ${niveau}, colère ${s.colere}${s.contre ? ' contre les ' + s.contre : ''}`);
  if (secteurCarte(j, id)?.dedans) alarme(j, 'un feu dans les murs');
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
  if (j.verite.alarme_au_chateau) return;
  j.verite.alarme_au_chateau = true;
  j.verite.alarme_au_tour = j.tour;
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
  const fa = att.map((p) => fiche(j, p)), fd = def.map((p) => fiche(j, p));
  const presA = att.reduce((s, p) => s + p.effectif, 0), presD = def.reduce((s, p) => s + p.effectif, 0);
  let capA, capD;
  if (passage === 'escalade') {
    const echelles = att.filter((p) => (p.equipements || []).includes('échelles')).length;
    if (!echelles) throw new Error("Escalade impossible : aucun des attaquants ne porte d'échelles.");
    capA = 200 * echelles; capD = 300;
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
  if (passage === 'escalade') m(-2, 'défenseur sur un rempart attaqué à l\'échelle');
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
    changer(j, `${x.nom} : −${perte} hommes → ${x.effectif} (${Math.round(pertesCumulees(x))} % de pertes depuis le départ) ; fatigue ${x.fatigue}`);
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
    s.colere = Math.min(6, s.colere + 1); s.contre = camp(att[0]);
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
  const force = ft.tir?.force || 0;
  if (!force) throw new Error(`${t.nom} n'a pas d'arme de tir.`);
  if (t.fleches !== undefined && t.fleches <= 0) throw new Error(`${t.nom} n'a plus de flèches : un tour au camp ou au train.`);
  const mods = [[force, `force de tir de ${t.nom}`], [-(fc.protection || 0), `protection de ${c.nom}`]];
  if (a['cible-abritee']) mods.push([-2, 'cible sur un rempart ou derrière une barricade']);
  if (a['cible-en-colonne']) mods.push([2, 'cible en colonne dans une rue ou sur une échelle']);
  if (a['tireur-en-hauteur']) mods.push([1, 'tireur sur un rempart ou un toit']);
  if (a.fumee) mods.push([-2, 'fumée ou nuit']);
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
  if (c.effectif !== undefined) { c.effectif -= perte; changer(j, `${c.nom} : −${perte} hommes (${p} % de ${base} exposés) → ${c.effectif}`); }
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
    retire = jet(j, '1d6', d.taille, `feu de ${d.nom} sur ${nom}`).total;
    mettreFeu(j, p.dedans, 1, camp(d));
    ensuite(j, `les scorpions à moins de 350 m tirent sur ${d.nom} : node outils/resoudre.mjs scorpions --batterie <id> --dragon ${d.id}`);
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
    ensuite(j, `replace-le vers son issue (poser …) ; sans issue, il se rend. Un voisin qui le voit fuir ne teste que s'il est de qualité égale ou inférieure à lui, et une seule fois par tour.`);
  }
}

// ------------------------------------------------------------------ chapitre 9 : les dragons
function scorpions(j) {
  const b = pion(j, a.batterie), d = pion(j, a.dragon);
  dire(j, `SCORPIONS — ${b.nom} (${b.engins} engins) sur ${d.nom} (taille ${d.taille})`);
  if (b.etat === 'détruite' || !b.engins) { dire(j, '  batterie détruite : pas de tir'); return; }
  if (b.supprime_au_tour === j.tour) { dire(j, '  batterie supprimée ce tour : pas de tir'); return; }
  const mods = [[Math.floor(b.engins / 2), 'engins ÷ 2'], [-Math.ceil(d.taille / 2), 'moitié de la taille du dragon']];
  if (a['vise-batterie']) mods.push([1, 'le dragon vise cette batterie même']);
  if (a.surprise) mods.push([-2, 'batterie surprise']);
  if (a.fumee) mods.push([-2, 'fumée ou nuit']);
  for (const [n, pq] of mods) dire(j, `  ${signe(n)}  ${pq}`);
  const r = jet(j, '2d6', mods.reduce((s, x) => s + x[0], 0), `scorpions de ${b.nom} sur ${d.nom} : 7–8 le dragon rompt, 9–10 une blessure, 11+ deux`);
  const n = r.total >= 11 ? 2 : r.total >= 9 ? 1 : 0;
  if (n) blesser(j, d, n);
  else if (r.total >= 7) { dire(j, `  ${d.nom} ROMPT : son action basse de ce tour échoue (l'endurance reste dépensée), sans blessure`); ensuite(j, `${d.nom} a rompu sous les traits : annule l'effet de son action basse de ce tour (brûler, supprimer, intimider, se poser).`); }
  else dire(j, '  manqué');
  if (r.naturel === 12) {
    const c = jet(j, '1d6', 0, `double 6 : ${d.cavalier || 'le cavalier'} est touché — 1–2 tué, 3–4 blessé, 5–6 indemne`);
    dire(j, `  CAVALIER : ${c.total <= 2 ? 'TUÉ' : c.total <= 4 ? 'blessé' : 'indemne'}`);
    if (c.total <= 2) { d.etat_cavalier = 'mort'; changer(j, `${d.nom} : cavalier mort, le dragon devient incontrôlable (il attaque ce qui l'a blessé, puis s'éloigne)`); }
    else if (c.total <= 4) { d.etat_cavalier = 'blessé'; changer(j, `${d.nom} : cavalier blessé`); }
  }
}
// Le prix du feu dans les murs (chapitre 9) : le secteur monte d'un niveau même s'il brûle déjà, et la colère
// prend +1 de plus contre le camp du dragon. Hors les murs, la table seule s'applique.
function feuDeDragon(j, sid, niveau, d) {
  if (!secteurCarte(j, sid)?.dedans) return mettreFeu(j, sid, niveau, camp(d));
  const s = etatSecteur(j, sid);
  mettreFeu(j, sid, Math.min(3, Math.max(niveau, s.feu + 1)), camp(d));
  s.colere = Math.min(6, s.colere + 1); s.contre = camp(d);
  changer(j, `secteur ${sid} : feu de dragon dans les murs, colère +1 → ${s.colere} contre les ${s.contre}`);
  if (s.feu >= 2) ensuite(j, `le secteur ${sid} brûle au niveau ${s.feu} : infranchissable, toute troupe dedans sort ou perd 10 % — les amis aussi.`);
}
function dragon(j) {
  const d = pion(j, a.dragon);
  const cible = a.cible ? pion(j, a.cible) : null;
  const sid = a.secteur || cible?.secteur;
  dire(j, `DRAGON — ${d.nom} : ${a.action}${cible ? ' ' + cible.nom : ''}${sid ? ' (secteur ' + sid + ')' : ''}`);
  if (a.action === 'supprimer') {
    if (!cible) throw new Error('--cible : la batterie ou le pion sur le rempart.');
    actionLourde(j, d);
    const r = jet(j, '2d6', d.feu, `${d.nom} supprime ${cible.nom} : 10+ supprimé, 13+ batterie détruite`);
    if (r.total >= 10) { cible.supprime_au_tour = j.tour; changer(j, `${cible.nom} : supprimé ce tour (ne tire pas, ne compte pas)`); }
    if (r.total >= 13 && cible.engins !== undefined) { cible.etat = 'détruite'; cible.engins = 0; changer(j, `${cible.nom} : batterie DÉTRUITE`); }
    if (r.total < 10) dire(j, '  la défense tient');
  } else if (a.action === 'bruler') {
    actionLourde(j, d);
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
    if (secteurCarte(j, sid)?.dedans) { const s = etatSecteur(j, sid); s.colere = Math.min(6, s.colere + 1); s.contre = camp(d); changer(j, `secteur ${sid} : colère ${s.colere} contre les ${s.contre}`); }
    for (const p of j.verite.pions) if (p.secteur === sid && p.camp !== d.camp && p.effectif && (fiche(j, p).qualite || 3) <= 1 && p.etat !== 'en déroute') ensuite(j, `test de moral dû — ${p.nom} (qualité 1 sous le dragon) : node outils/resoudre.mjs moral --pion ${p.id}  (derrière un rempart ou une barricade : --abri --mod 1, soit +2)`);
    ensuite(j, `au combat ami dans ce secteur ce tour : --dragon-intimide, seulement si le dragon reste bas tout le tour (il essuie alors les scorpions à portée)`);
  } else throw new Error('--action : supprimer, bruler ou intimider.');
  if (a.action !== 'supprimer' || cible?.engins === undefined) ensuite(j, `les scorpions à moins de 350 m tirent sur ${d.nom} : node outils/resoudre.mjs scorpions --batterie <id> --dragon ${d.id}`);
  else if (cible.etat !== 'détruite') ensuite(j, `cette batterie tire d'abord (--vise-batterie), les autres à moins de 350 m aussi : node outils/resoudre.mjs scorpions --batterie ${cible.id} --dragon ${d.id} --vise-batterie`);
}
function duel(j) {
  const A = liste(a.a).map((id) => pion(j, id)), B = liste(a.b).map((id) => pion(j, id));
  if (!A.length || !B.length) throw new Error('--a et --b : les dragons de chaque camp.');
  const valeur = (d) => 2 * d.taille + (d.experience || 0) - (d.blessures || 0);
  const cote = (ds, nom) => {
    const meilleur = [...ds].sort((x, y) => valeur(y) - valeur(x))[0];
    const autres = ds.filter((x) => x !== meilleur).reduce((s, x) => s + x.taille, 0);
    for (const d of ds) if ((d.endurance ?? 1) > 0) d.endurance -= 1;
    const r = jet(j, '2d6', valeur(meilleur) + autres, `duel, ${nom} : ${meilleur.nom} (2 × taille ${meilleur.taille} + expérience ${meilleur.experience || 0} − blessures ${meilleur.blessures || 0})${autres ? ' + taille des autres ' + autres : ''}`);
    return { meilleur, total: r.total };
  };
  dire(j, `DUEL — ${A.map((d) => d.nom).join(' + ')} contre ${B.map((d) => d.nom).join(' + ')}${a.agrippe ? ', agrippés' : ''}`);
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

// ------------------------------------------------------------------ chapitre 14 : la fuite
function fuite(j) {
  const groupe = liste(a.groupe).map((id) => pion(j, id));
  if (!groupe.length) throw new Error('--groupe : les personnes qui fuient ensemble.');
  if (!j.verite.alarme_au_chateau) throw new Error("L'alarme n'est pas donnée au château : personne ne bouge.");
  const pasPrets = groupe.filter((p) => (p.pret_au_tour ?? Infinity) > j.tour);
  if (pasPrets.length) throw new Error(`Pas encore prêts : ${pasPrets.map((p) => `${p.nom} (tour ${p.pret_au_tour ?? '?'})`).join(', ')}. Deux tours de préparation, quatre avec le roi alité.`);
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
function poser(j) {
  const p = pion(j, a.pion);
  if (typeof a.secteur === 'string') { etatSecteur(j, a.secteur); p.secteur = a.secteur; delete p.x; delete p.y; }
  for (const c of ['posture', 'etat', 'lieu', 'statut']) if (typeof a[c] === 'string') p[c] = a[c];
  if (typeof a['a-bord-de'] === 'string') p.a_bord_de = a['a-bord-de'] === 'aucun' ? null : pion(j, a['a-bord-de']).id;
  dire(j, `POSER — ${p.nom}`);
  changer(j, `${p.nom} : secteur ${p.secteur}, posture « ${p.posture ?? ''} »${p.etat ? ', état « ' + p.etat + ' »' : ''}${p.a_bord_de ? ', à bord de ' + p.a_bord_de : ''} (vues.mjs le replacera au centre du secteur)`);
}

// ------------------------------------------------------------------ fin de tour : feu, peuple, horloges
const SOUS_LE_VENT = { nord: [0, -1], est: [-1, 0], 'sud-est': [-0.7, 0.7], ouest: [1, 0] };
function finDeTour(j) {
  const v = j.verite, t = v.tirages || {};
  dire(j, `FIN DU TOUR ${j.tour}`);
  // réglage du 6 décembre : les crans restent acquis tant que l'attaquant tient le terrain gagné ; ils ne sont rendus
  // que pour les passages qu'il a lâchés (--terrain-lache "clé du passage", plusieurs séparés par des virgules)
  const laches = liste(a['terrain-lache']);
  for (const [cle, c] of Object.entries(v.combats)) if (c.tour < j.tour) {
    if (laches.includes(cle)) { c.crans -= 1; if (c.crans <= 0) delete v.combats[cle]; changer(j, `passage « ${cle} » : terrain lâché par l'attaquant, un cran rendu au défenseur (${Math.max(0, c.crans)})`); }
    else dire(j, `  passage « ${cle} » : pas de combat ce tour, ${c.crans} cran(s) gardé(s) (si l'attaquant a quitté le terrain : --terrain-lache "${cle}")`);
  }
  // le feu, un tour sur deux
  if (j.tour % 2 === 0) {
    const combattu = liste(a['feu-combattu']);
    for (const [id, s] of Object.entries(v.secteurs).filter(([, s]) => s.feu >= 1)) {
      const avant = s.feu, mods = [[secteurCarte(j, id)?.feu_mod || 0, 'caractère du secteur']];
      if (t.vent && t.vent !== 'calme') mods.push([1, `vent du ${t.vent}`]);
      if (combattu.includes(id)) mods.push([-2, 'on combat le feu']);
      if (a.pluie) mods.push([-3, 'pluie']);
      const d = jet(j, '1d6', mods.reduce((x, y) => x + y[0], 0), `feu à ${id} (niveau ${avant}) : 5+ monte, 6+ gagne le voisin sous le vent, 1 ou moins baisse`);
      if (d.total >= 5 && avant < 3) mettreFeu(j, id, avant + 1, s.contre);
      if (d.total >= 6 && avant >= 2 && SOUS_LE_VENT[t.vent]) {
        const moi = secteurCarte(j, id).centre, [vx, vy] = SOUS_LE_VENT[t.vent];
        const cands = voisins(j, id).map((l) => secteurCarte(j, l.autre)).filter((sv) => sv && sv.nature !== 'eau' && sv.centre)
          .map((sv) => { const dx = sv.centre[0] - moi[0], dy = sv.centre[1] - moi[1]; return [sv.id, (dx * vx + dy * vy) / (Math.hypot(dx, dy) || 1)]; })
          .filter(([, cos]) => cos > 0.3).sort((x, y) => y[1] - x[1]);
        if (cands.length) mettreFeu(j, cands[0][0], 1, s.contre);
      }
      if (d.total <= 1 && avant > 0) { s.feu = avant - 1; changer(j, `secteur ${id} : le feu baisse au niveau ${s.feu}`); }
    }
  } else if (Object.values(v.secteurs).some((s) => s.feu >= 1)) dire(j, '  feu : pas de jet ce tour (un tour sur deux, aux tours pairs)');
  // ce qui brûle, ce qui gronde
  for (const [id, s] of Object.entries(v.secteurs)) {
    if (s.feu >= 2) for (const p of v.pions) if (p.secteur === id && p.effectif && p.etat !== 'rendu') ensuite(j, `${p.nom} est dans ${id} qui brûle (niveau ${s.feu}) : il sort, ou perd 10 %.`);
    if (s.colere >= 6) ensuite(j, `ÉMEUTE à ${id} contre les ${s.contre || '?'} : une foule (500, qualité 1, moral 6, mêlée 1) attaque la troupe la plus proche de ce camp.`);
    else if (s.colere >= 4) ensuite(j, `troubles à ${id} contre les ${s.contre || '?'} : mouvement ÷ 2, les habitants renseignent l'autre camp.`);
  }
  // fatigue, dragons au repos
  for (const id of liste(a.repos)) { const p = pion(j, id); p.fatigue = Math.max(0, (p.fatigue || 0) - 1); changer(j, `${p.nom} : repos, fatigue ${p.fatigue}`); }
  for (const p of v.pions) {
    if (p.taille === undefined || p.endurance === undefined || p.etat === 'abattu') continue;
    if (/repos/i.test(p.posture || '')) {
      p.repos_tours = (p.repos_tours || 0) + 1;
      if (p.repos_tours >= 2) { p.endurance = Math.min(p.endurance_max, p.endurance + 2); p.repos_tours = 0; changer(j, `${p.nom} : deux tours de repos, endurance ${p.endurance}/${p.endurance_max}`); }
    } else { p.repos_tours = 0; if (p.endurance === 0 && p.camp) ensuite(j, `${p.nom} est à bout d'endurance : il doit se poser et se reposer (poser --pion ${p.id} --posture "posé, au repos").`); }
  }
  // l'alarme et les préparatifs de fuite
  if (v.alarme_au_chateau) for (const p of v.pions) if (fiche(j, p).famille === 'personnes' && p.type === 'personne' && p.pret_au_tour === undefined) {
    p.pret_au_tour = (v.alarme_au_tour ?? j.tour) + (p.id === 'p-aegon' ? 4 : 2);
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
  ensuite(j, 'node outils/vues.mjs, puis les comptes rendus, puis avancer le tour dans partie.json — en dernier.');
}

// ------------------------------------------------------------------ chapitre 15 : le score
function score(j) {
  const v = j.verite, lignes = [];
  const pt = (n, quoi) => { if (n) lignes.push([n, quoi]); };
  if (v.secteurs['donjon-rouge']?.tenu_par === 'noirs') pt(10, 'Donjon Rouge tenu');
  for (const p of v.pions) {
    if (p.type === 'personne' && /pris/i.test(p.statut || '')) pt(p.valeur || 0, `${p.nom} pris`);
    if (p.type === 'tresor' && /pris/i.test(p.statut || '')) pt(Math.round((p.valeur || 0) * (v.tirages?.tresor?.part_presente ?? 1)), 'trésor pris, pour la part encore présente');
    if (p.camp === 'noirs' && p.taille !== undefined && p.etat === 'abattu') pt(-2 * p.taille, `${p.nom} perdu`);
  }
  if (a['dreamfyre-prise']) pt(3, 'Dreamfyre prise vivante');
  if (a['daemon-perdu']) pt(-8, 'Daemon tué ou pris');
  pt(-2 * Object.values(v.secteurs).filter((s) => s.feu >= 3).length, 'secteurs embrasés (niveau 3)');
  const colere = Object.values(v.secteurs).filter((s) => s.contre === 'noirs').reduce((s, x) => s + x.colere, 0);
  pt(-2 * Math.floor(colere / 10), `colère contre les Noirs (somme ${colere})`);
  const pertes = v.pions.filter((p) => p.camp === 'noirs' && p.effectif_depart).reduce((s, p) => s + p.effectif_depart - p.effectif, 0);
  pt(-Math.floor(pertes / 500), `pertes noires (${pertes} hommes)`);
  if (a['vhagar-maitre']) pt(-10, 'Vhagar revenu et maître du ciel');
  const total = lignes.reduce((s, x) => s + x[0], 0);
  dire(j, 'SCORE');
  for (const [n, quoi] of lignes) dire(j, `  ${signe(n).padStart(4)}  ${quoi}`);
  dire(j, `  total ${total} → ${total >= 30 ? 'TRIOMPHE' : total >= 20 ? 'VICTOIRE' : total >= 10 ? 'VICTOIRE AMÈRE' : 'ÉCHEC'}`);
  dire(j, '  (à dire par drapeau si c\'est le cas : --dreamfyre-prise, --daemon-perdu, --vhagar-maitre)');
}

// ------------------------------------------------------------------
const COMMANDES = { combat, tir, porte, moral, scorpions, dragon, duel, fuite, poser, 'fin-de-tour': finDeTour, score };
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
