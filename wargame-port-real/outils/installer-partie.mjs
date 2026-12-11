// Met la partie en place : écrit partie.json, etat/verite.json et les vues de chaque camp
// à partir de mise-en-place/pions-noirs.json, mise-en-place/pions-verts.json (la ville)
// et de donnees/theatre/situation.json (le théâtre).
//
//   node outils/installer-partie.mjs            n'écrit que ce qui manque
//   node outils/installer-partie.mjs --force    réécrit tout (la partie repart du tour 1)
//   … --de prochaine    prend les armées dans mise-en-place/prochaine/ (écrites par outils/composer.mjs)
//   … --veille          la partie commence à la veille de l'assaut : phase « plan », sans approche
//   … --tout --compositions   prend les armées dans les compositions SCELLÉES des deux camps
//                       (mise-en-place/v2/composition-<camp>.json, écrites par la page de sélection) ; les pions fixes
//                       (personnes, trésor, réseaux, dragon à la chaîne) viennent toujours de mise-en-place/pions-<camp>.json.
//                       C'est le serveur qui le lance, quand la phase de composition se termine (outils/composition.mjs).
//
// Après cela, c'est le MJ qui tient etat/ et qui avance le tour dans partie.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lirePlan, enceintesCloses, posterALInstallation } from './lieux-chateau.mjs';
import { marquer as marquerRemparts } from './remparts.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tout = process.argv.includes('--tout');           // réécrit aussi partie.json (mode, tour, sièges)
const force = tout || process.argv.includes('--force'); // réécrit l'état : la partie repart de la mise en place
const lire = (rel) => JSON.parse(fs.readFileSync(path.join(RACINE, rel), 'utf8'));
function ecrire(rel, objet, refaire = force) {
  const f = path.join(RACINE, rel);
  if (fs.existsSync(f) && !refaire) { console.log(`  (gardé)  ${rel}`); return; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(objet, null, 2) + '\n');
  console.log(`  écrit    ${rel}`);
}

const SIEGE_VERT = 'otto';
const iDe = process.argv.indexOf('--de');
const SOURCE = iDe > 0 ? `mise-en-place/${process.argv[iDe + 1]}` : 'mise-en-place';
const veille = process.argv.includes('--veille');
const noirs = lire(`${SOURCE}/pions-noirs.json`);
const verts = lire(`${SOURCE}/pions-verts.json`);

// ------------------------------------------------- les armées composées (seconde partie)
// Une composition scellée → les pions du camp. Une unité posée devient un pion ; une unité à bord (`a_bord_de`) part
// embarquée, au point de sa nef ; une unité attachée (`attache_a`) devient un équipement de sa troupe (échelles, bélier,
// mantelets) ou son capitaine ; une unité sans pion (messagers) est notée dans `soutiens`. Les pièces de reconnaissance
// (éclaireurs, piquets, espions, chasseurs) ont déjà servi : elles ne deviennent pas des pions, leurs rapports deviennent
// des observations (mise-en-place/v2/reconnaissance.json, écrit par outils/reconnaissance.mjs).
const compositions = process.argv.includes('--compositions');
const soutiens = { noirs: [], verts: [] };
const obsReco = { noirs: [], verts: [] };      // ce que la reconnaissance d'avant la bataille a rapporté à chaque camp
if (compositions) {
  const T = lire('donnees/types-pions.json'), cat = lire('mise-en-place/catalogue.json');
  const fam = {};
  for (const [f, liste] of Object.entries(T)) if (!f.startsWith('_')) for (const [id, t] of Object.entries(liste)) if (t && typeof t === 'object') fam[id] = f;
  const achetable = (t) => !!t && Object.keys(t).some((k) => k === 'prix' || k.startsWith('prix_par_'));
  const EQUIPEMENT = { echelles: 'échelles', belier: 'bélier', mantelets: 'mantelets' };
  const autre = { noirs: 'verts', verts: 'noirs' };
  const depuis = (camp, base) => {
    const rel = `mise-en-place/v2/composition-${camp}.json`;
    if (!fs.existsSync(path.join(RACINE, rel))) throw new Error(`${rel} manque : le camp des ${camp} n'a pas composé.`);
    const comp = lire(rel);
    if (!comp.scellee) throw new Error(`${rel} n'est pas scellée.`);
    const attaquant = comp.role !== 'defenseur', dragonsVendus = new Set((cat.dragons?.[camp] || []).map((d) => d.id));
    // les pions fixes : ce que le catalogue ne vend pas
    const pions = base.pions.filter((p) => (p.type === 'dragon' ? !dragonsVendus.has(p.id) : !achetable(T[fam[p.type]]?.[p.type])));
    const parId = new Map(comp.unites.map((u) => [u.id, u])), rang = {}, combien = {};
    for (const u of comp.unites) if ((u.x != null || u.a_bord_de) && !T[fam[u.type]]?.[u.type]?.reco) combien[u.type] = (combien[u.type] || 0) + 1;
    for (const u of comp.unites) {
      const famille = u.ref.startsWith('dragon:') ? 'dragons' : fam[u.type], t = T[famille]?.[u.type] || {};
      if (u.attache_a) continue;                                             // rangé avec sa troupe, plus bas
      if (t.reco) continue;                                                  // a servi avant la bataille
      if (t.sans_pion) { soutiens[camp].push({ type: u.type, nom: u.nom, quantite: u.quantite ?? 1, capacite: t.capacite || '', ...(u.joueur ? { joueur: u.joueur } : {}) }); continue; }
      const hote = u.a_bord_de ? parId.get(u.a_bord_de) : null;
      const depart = { secteur: (hote || u).secteur ?? null, lieu: hote ? `à bord : ${hote.nom}` : u.lieu ?? null, x: (hote || u).x, y: (hote || u).y };
      if (famille === 'dragons') {
        const d = base.pions.find((p) => p.id === u.ref.slice(7));
        if (!d) throw new Error(`${u.ref} : ce dragon n'est pas dans ${SOURCE}/pions-${camp}.json.`);
        pions.push({ ...d, joueur: u.joueur || d.joueur, [`connu_des_${autre[camp]}`]: 'non', depart: { ...d.depart, ...depart } });
        continue;
      }
      rang[u.type] = (rang[u.type] || 0) + 1;
      const attaches = comp.unites.filter((x) => x.attache_a === u.id);
      const capitaine = attaches.some((x) => x.type === 'capitaine-de-renom');
      const p = { id: u.id, nom: combien[u.type] > 1 ? `${u.nom} (${rang[u.type]})` : u.nom, type: u.type, joueur: u.joueur };
      if (capitaine) { p.chef = 'un capitaine de renom'; p.capitaine_de_renom = true; }
      if (famille === 'navires') p.nefs = u.unite === 'nef' ? u.quantite : t.nefs_type ?? 1;
      else if (u.unite === 'engin') p.engins = u.quantite;
      else if (t.servants_par_engin && !t.effectif_type) p.engins = 1;
      else if (u.effectif) p.effectif = u.effectif;
      if (u.unite === 'charge') p.charges = u.quantite;
      const equipements = attaches.map((x) => EQUIPEMENT[x.type]).filter(Boolean);
      if (equipements.length) p.equipements = equipements;
      p[`connu_des_${autre[camp]}`] = 'non';
      p.depart = { ...depart, posture: hote ? 'embarqué' : famille === 'navires' ? (u.type === 'barques' || u.type === 'chalands' ? 'à la rame' : 'en panne') : famille === 'defenses' || u.type === 'scorpions-mobiles' ? 'en batterie' : attaquant ? 'au camp' : 'en garnison' };
      if (hote) p.depart.a_bord_de = hote.id;
      if (t.capacite) p.notes = t.capacite;
      pions.push(p);
    }
    return { pions, situation: attaquant
      ? "Aube. L'armée de la reine a pris ses positions pendant la nuit, hors de portée des murs. La ville est fermée ; personne ne sait encore ce que l'autre a rassemblé."
      : "Aube. La ville est fermée et ses murs sont garnis. L'ennemi a pris ses positions pendant la nuit, hors de portée ; personne ne sait encore ce qu'il a rassemblé." };
  };
  Object.assign(noirs, depuis('noirs', noirs));
  Object.assign(verts, depuis('verts', verts));
  // La reconnaissance : ce que les éclaireurs ont vu LA VEILLE (un pion déplacé depuis reste noté où il était), ce que
  // les espions ont compté, les pièces qui ne sont pas rentrées, et ce que les piquets et les chasseurs ont pris.
  // Une fausse troupe rapportée par un éclaireur retourné est une observation comme une autre : rien ne la distingue.
  const reco = fs.existsSync(path.join(RACINE, 'mise-en-place/v2/reconnaissance.json')) ? lire('mise-en-place/v2/reconnaissance.json') : null;
  if (reco?.etape === 'close') for (const camp of ['noirs', 'verts']) {
    const moi = reco.camps[camp] || {}, sorties = obsReco[camp], veille = { age: '1 jour', age_heures: 24, vu_au_tour: null };
    for (const e of moi.rapport?.eclaireurs || []) {
      if (!e.rentre) { sorties.push({ id: 'obs-reco-' + e.id, genre: 'lieu', titre: 'Éclaireurs pas rentrés', estimation: `Le parti envoyé ici (${e.lieu || 'sans repère'}) n'est pas rentré : l'ennemi garde l'endroit.`, source: 'vos éclaireurs avancés', ...veille, certitude: 'confirmé', x: e.x, y: e.y, secteur: null, mj: true }); continue; }
      for (const v of e.vus) if (!sorties.some((o) => o.pion === v.pion)) sorties.push({ id: 'obs-' + v.pion, pion: v.pion, pion_type: v.type, genre: v.genre, titre: v.nom, estimation: [v.nom, v.detail, v.lieu].filter(Boolean).join(' — '), source: 'vu par : éclaireurs avancés, la veille', ...veille, certitude: 'probable', x: v.x, y: v.y, secteur: v.secteur });
    }
    for (const e of moi.rapport?.espions || []) sorties.push({ id: 'obs-reco-' + e.id, genre: 'troupe', titre: e.rentre ? `Rapport d'espion : ${e.sujet_nom}` : 'Espion pas rentré', estimation: e.rentre ? e.texte : `Votre espion sur « ${e.sujet_nom} » n'a plus donné de nouvelles : le sujet est gardé.`, source: 'votre espion', ...veille, certitude: e.rentre ? 'probable' : 'confirmé', x: null, y: null, secteur: null, mj: true });
    for (const p of moi.prises || []) sorties.push({ id: 'obs-reco-' + p.id, genre: 'lieu', titre: p.genre === 'eclaireur' ? 'Éclaireurs ennemis pris' : 'Espion ennemi pris',
      estimation: (p.genre === 'eclaireur' ? `Un parti d'éclaireurs ennemis a été pris ici (${p.lieu || 'sans repère'}) : l'ennemi regardait de ce côté.` : `Un espion ennemi cherchait à savoir : ${p.sujet_nom}.`) + (p.decision?.sort === 'retourner' ? ' Il est reparti avec le rapport que vous lui avez dicté.' : ' Il a été tué.'),
      source: p.genre === 'eclaireur' ? 'vos piquets' : "votre chasseur d'espions", ...veille, certitude: 'confirmé', x: p.x ?? null, y: p.y ?? null, secteur: null, mj: true });
  }
}
// qui tient quel siège, et le mode : on garde ce que la partie précédente avait réglé
const avant = fs.existsSync(path.join(RACINE, 'partie.json')) ? lire('partie.json') : null;
// partie choisie « en spectateur » (serveur.mjs, prendreLaTribune) : tous les souverains sont à l'IA, y compris un siège absent pendant la composition
// (Daemon), qui sinon reviendrait « humain », sans une troupe, et bloquerait le tour.
const tenu = (siege, defaut) => (avant?.composition?.choix?.spectateur ? 'ia' : avant?.sieges?.[siege]?.tenu_par || defaut);
// Daemon tenu par l'IA dans un camp qui commande par cavaliers : il n'a plus de siège. Un lieutenant y ferait double
// emploi avec les commandants de bataille. Ses troupes et Caraxès passent à la reine ; les commandants sont joués par
// le siège « capitaines_noirs », que la table pose d'elle-même dès que le camp est rangé en batailles (outils/souverain-ia.mjs).
// En partie avec commandement par cavaliers, Daemon n'est pas un siège : ses forces relèvent des commandants.
// Une partie versus peut toujours le garder comme second souverain humain.
const daemonTenu = (avant?.mode || 'ia') === 'ia' ? 'ia' : tenu('daemon', 'humain');
const SANS_DAEMON = (avant?.mode || 'ia') === 'ia' && daemonTenu === 'ia' && (lire('echelles/ville.json').commandants?.camps || []).includes('noirs');
const siegeDe = (j) => (SANS_DAEMON && j === 'daemon' ? 'rhaenyra' : j);
if (SANS_DAEMON) for (const x of soutiens.noirs) if (x.joueur === 'daemon') x.joueur = 'rhaenyra';
const types = lire('donnees/types-pions.json');
const familleDe = {};
for (const [famille, liste] of Object.entries(types)) if (!famille.startsWith('_'))
  for (const id of Object.keys(liste)) familleDe[id] = famille;

// ------------------------------------------------------------ partie.json
ecrire('partie.json', {
  _lisez_moi: "La partie, PUBLIQUE : mode, échelle active, tour et phase de chaque échelle, sièges. Le MJ avance echelles.<echelle>.tour / phase / moment à la fin de chaque résolution ; les pages se rechargent seules. mode : versus (tous les sièges sont tenus par des humains) | ia (les sièges « tenu_par: ia » sont joués par l'IA, lancée avant le MJ). phase de la ville : approche | assaut.",
  id: 'prise-de-port-real',
  nom: 'La prise de Port-Réal',
  variante: "Le complot des manteaux d'or a été découvert et purgé : les portes ne s'ouvriront pas seules.",
  mode: avant?.mode || 'ia',
  echelle: 'ville',
  echelles: {
    ville: veille ? { phase: 'plan', tour: 1, moment: lire('mise-en-place/catalogue.json').veille.moment } : { phase: 'approche', tour: 1, moment: "Premier jour, l'aube" },
    theatre: { phase: 'campagne', tour: 1, moment: 'Avant le départ' },
  },
  sieges: {
    rhaenyra: { nom: 'Rhaenyra Targaryen', role: 'La reine, la flotte Velaryon et les dragons de Peyredragon', camp: 'noirs', couleur: '#a3182b', tenu_par: tenu('rhaenyra', 'humain'), chef: { pion: 'syrax' } },
    ...(SANS_DAEMON ? {} : { daemon: { nom: 'Daemon Targaryen', role: "Le prince consort, l'ost des Conflans et Caraxès", camp: 'noirs', couleur: '#c2571a', tenu_par: daemonTenu, chef: { pion: 'caraxes' } } }),
    // deux attaquants humains dans un camp qui commande par cavaliers : il n'y a plus de lieutenant IA pour jouer les
    // commandants de bataille, un siège d'état-major tenu par l'IA s'en charge (outils/sieges.mjs)
    ...((SANS_DAEMON || (tenu('rhaenyra', 'humain') === 'humain' && tenu('daemon', 'humain') === 'humain' && (avant?.mode || 'ia') === 'ia' && (lire('echelles/ville.json').commandants?.camps || []).includes('noirs'))
      ? { capitaines: { nom: 'Les capitaines des Noirs', role: "Les commandants de bataille des Noirs, joués par l'IA : chacun ne sait que ce que sa bataille voit", camp: 'noirs', couleur: '#6b5a4a', tenu_par: 'ia', etat_major: 'rhaenyra' } } : {})),
    [SIEGE_VERT]: { nom: 'Ser Otto Hightower', role: 'La Main du roi : le Guet, le Donjon Rouge, toute la défense', camp: 'verts', couleur: '#2f6b45', tenu_par: tenu(SIEGE_VERT, 'ia'), chef: { x: 3450, y: 1230, lieu: 'la tour de la Main, au Donjon Rouge' } },
  },
  ...(compositions ? { composition: { ouverte: false, veille, installee_le: new Date().toISOString(), ...(avant?.composition?.choix?.spectateur ? { spectateur: true } : {}) } } : {}),
  // la partie choisie « en spectateur » à l'écran de sélection reste tout en IA une fois installée (serveur.mjs, prendreLaTribune)
  ...(compositions && avant?.composition?.choix?.spectateur ? { auto: { jusqu: 9999, depuis: avant.auto?.depuis || new Date().toISOString() } } : {}),
}, tout);

// ------------------------------------------------------- la ville : vérité
const courant = (p, camp) => {
  const { depart = {}, ...reste } = p;
  const depuis = {};
  if (p.effectif != null) depuis.effectif_depart = p.effectif;
  if (p.endurance != null) depuis.endurance_max = p.endurance;
  return {
    ...reste, ...depuis, camp, joueur: siegeDe(p.joueur) || (camp === 'verts' ? SIEGE_VERT : null),
    x: depart.x ?? null, y: depart.y ?? null, secteur: depart.secteur ?? null, lieu: depart.lieu ?? null,
    posture: depart.posture ?? null, a_bord_de: depart.a_bord_de ?? null, depart,
  };
};
const pionsNoirs = noirs.pions.map((p) => courant(p, 'noirs'));
const pionsVerts = verts.pions.map((p) => courant(p, 'verts'));
// Au château, chaque troupe posée tient tout de suite un lieu nommé du plan (le plus proche de son point) ; le défenseur
// posé sur une courtine ou une tour du mur est compté DANS l'enceinte, même si ce point tombe dans le quartier voisin.
try {
  const enceintes = enceintesCloses(RACINE), defenseur = 'verts';      // l'assaillant de la partie est « noirs » (voir plus bas)
  const postees = posterALInstallation([...pionsNoirs, ...pionsVerts], lirePlan(RACINE), enceintes, { types: lire('donnees/types-pions.json'), tenuPar: Object.fromEntries(enceintes.map((e) => [e, defenseur])) });
  if (postees) console.log(`  château : ${postees} troupe(s) postée(s) à un lieu du plan dès la mise en place`);
  const surMur = marquerRemparts([...pionsNoirs, ...pionsVerts], { types: lire('donnees/types-pions.json') });
  if (surMur) console.log(`  remparts : ${surMur} troupe(s) sur un rempart dès la mise en place`);
} catch (e) { console.log('  château : postes non écrits à la mise en place — ' + (e?.message || e)); }
ecrire('etat/verite.json', {
  _lisez_moi: "LA VÉRITÉ. Fichier du MJ seul : ni les joueurs ni l'IA ne le lisent, le serveur ne l'envoie qu'à la vue « arbitre ». x, y, secteur, posture sont l'état COURANT ; « depart » garde la mise en place. Écrit au départ par outils/installer-partie.mjs, tenu ensuite par le MJ.",
  situation: { noirs: noirs.situation, verts: verts.situation },
  // l'horloge de la partie (outils/auto.mjs) : heure 1 = l'aube, 15 = première heure de la nuit ; fin-de-tour l'avance
  horloge: { jour: 1, heure: 1 },
  assaillant: 'noirs',
  ...(compositions ? { soutiens: { _: "Ce que chaque camp a acheté et qui n'a pas de pion (messagers) : l'arbitre applique leur capacité (livret, chapitre des types).", ...soutiens } } : {}),
  pions: [...pionsNoirs, ...pionsVerts],
});

// ---------------------------------------------------------- la ville : vues
const force1 = ({ depart, connu_des_noirs, connu_des_verts, camp, ...p }) => p;   // un camp voit ses propres pions en entier
const genreDe = (type) => ({ dragons: 'dragon', personnes: type === 'tresor' ? 'lieu' : 'personne', navires: 'navires', defenses: 'engin', engins: 'engin' }[familleDe[type]] || 'troupe');
const obsDesNoirs = [];
for (const p of pionsVerts) {
  if (p.connu_des_noirs === 'non' || !p.connu_des_noirs) continue;
  const sur = p.connu_des_noirs === 'oui';
  const quoi = types[familleDe[p.type]]?.[p.type]?.nom || p.type;
  obsDesNoirs.push({
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p.type), titre: p.nom,
    estimation: sur
      ? [quoi, p.effectif ? `${p.effectif} hommes` : null, p.lieu, p.posture].filter(Boolean).join(' — ')
      : `${quoi} : on sait qu'il existe, ni où ni combien`,
    source: sur ? 'connaissance commune et réseau de Mysaria' : 'bruits de la ville',
    age: sur ? '1 jour' : 'plusieurs jours', age_heures: sur ? 24 : 96,
    certitude: sur ? 'confirmé' : 'rumeur',
    x: sur ? p.x : null, y: sur ? p.y : null, secteur: sur ? p.secteur : null,
  });
}
for (const o of obsReco.noirs) if (!obsDesNoirs.some((x) => x.id === o.id)) obsDesNoirs.push(o);
// Ce que les Verts savent des Noirs : champ connu_des_verts de chaque pion noir
// (« oui » = position connue ; « vaguement » = existence seule, sans lieu ni effectif ; « non » = rien).
const obsDesVerts = [];
for (const p of pionsNoirs) {
  if (!p.connu_des_verts || p.connu_des_verts === 'non') continue;
  const sur = p.connu_des_verts === 'oui', famille = familleDe[p.type];
  const quoi = types[famille]?.[p.type]?.nom || p.type;
  obsDesVerts.push({
    id: 'obs-' + p.id, pion: p.id, pion_type: p.type, genre: genreDe(p.type), titre: famille === 'dragons' || sur ? p.nom : quoi,
    estimation: sur ? [quoi, p.lieu, p.posture].filter(Boolean).join(' — ') : `${quoi} : on sait qu'il est là dehors, ni où ni combien`,
    source: sur ? 'guetteurs des remparts' : 'guetteurs, fuyards et bruits de faubourg',
    age: sur ? '2 heures' : '1 jour', age_heures: sur ? 2 : 24, certitude: sur ? 'probable' : 'rumeur',
    x: sur ? p.x : null, y: sur ? p.y : null, secteur: sur ? p.secteur : null,
  });
}
for (const o of obsReco.verts) if (!obsDesVerts.some((x) => x.id === o.id)) obsDesVerts.push(o);
const entete = (camp) => `Ce que le camp des ${camp} voit et sait. Écrit au départ par outils/installer-partie.mjs, RÉÉCRIT PAR LE MJ à chaque tour. forces : les pions du camp (joueur = le siège qui les commande ; x, y font foi). observations : ce que le camp croit savoir de l'autre (certitude : confirmé | probable | douteux | rumeur ; x, y null = sans lieu).`;
ecrire('etat/vue-noirs.json', { _lisez_moi: entete('Noirs'), camp: 'noirs', tour: 1, situation: noirs.situation, ...(soutiens.noirs.length ? { soutiens: soutiens.noirs } : {}), forces: pionsNoirs.map(force1), observations: obsDesNoirs });
ecrire('etat/vue-verts.json', { _lisez_moi: entete('Verts'), camp: 'verts', tour: 1, situation: verts.situation, ...(soutiens.verts.length ? { soutiens: soutiens.verts } : {}), forces: pionsVerts.map(force1), observations: obsDesVerts });

// LE CHÂTEAU À NEUF. Le plan du château (donnees/donjon.json) porte aussi l'état de ses lieux — porte enfoncée, murée,
// sapée, en brèche — que l'arbitre et outils/chateau.mjs y écrivent pendant la partie. Une partie neuve part d'un château
// intact : on efface ces champs avant que les atouts ne posent les leurs.
if (force) try {
  const relPlan = lire('echelles/ville.json').fichiers?.chateau || 'donnees/donjon.json', plan = lire(relPlan);
  let n = 0;
  for (const l of plan.lieux || []) for (const k of ['etat', 'points_battus', 'sapee', 'breche']) if (l[k] !== undefined) { delete l[k]; n++; }
  if (n) { fs.writeFileSync(path.join(RACINE, relPlan), JSON.stringify(plan, null, 2) + '\n'); console.log(`  château remis à neuf : ${n} marque(s) de la partie précédente effacée(s)`); }
} catch (e) { console.log(`  château non remis à neuf : ${String(e.message || e).split('\n')[0]}`); }
// Les tirages secrets du livret (loyautés, Vhagar, trésor, vent) : rangés dans la vérité, jamais affichés.
if (fs.existsSync(path.join(RACINE, 'outils', 'tirages.mjs')))
  execFileSync(process.execPath, [path.join(RACINE, 'outils', 'tirages.mjs')], { stdio: 'inherit' });
// Les atouts achetés pendant la composition : on en fait le fichier d'achats et outils/atouts.mjs les pose (effets de départ,
// tirages secrets, registre etat/atouts.json). Un achat refusé n'arrête pas l'installation : il est dit, et rien n'est posé.
if (compositions && fs.existsSync(path.join(RACINE, 'outils', 'atouts.mjs'))) {
  try {
    const cat = lire('mise-en-place/catalogue.json'), z = lire('donnees/zones-placement.json');
    const achats = Object.fromEntries(['noirs', 'verts'].map((c) => [c, lire(`mise-en-place/v2/composition-${c}.json`).achats || []]));
    if (achats.noirs.length || achats.verts.length) {
      const rel = path.join(RACINE, 'mise-en-place', 'v2', 'achats.json');
      fs.writeFileSync(rel, JSON.stringify({ roles: z.roles, budget: cat.budget, achats }, null, 1) + '\n');
      fs.rmSync(path.join(RACINE, 'etat', 'atouts.json'), { force: true });
      execFileSync(process.execPath, [path.join(RACINE, 'outils', 'atouts.mjs'), 'appliquer', '--achats', rel, '--tolerant'], { stdio: 'inherit' });
      // les atouts d'information du premier tour (espions, transfuge…) : des retouches de vision, lues ensuite par vues.mjs
      try { execFileSync(process.execPath, [path.join(RACINE, 'outils', 'atouts-info.mjs'), 'tour'], { stdio: 'ignore' }); } catch { /* l'arbitre le relancera */ }
    }
  } catch (e) { console.log(`  ATOUTS NON POSÉS : ${String(e.message || e).split('\n')[0]} — à poser à la main : node outils/atouts.mjs appliquer --achats mise-en-place/v2/achats.json`); }
}
// Ce que chaque camp voit à l'aube (éclaireurs compris) : calculé par le script du MJ, quand l'état vient d'être refait.
if (force && fs.existsSync(path.join(RACINE, 'outils', 'vues.mjs')))
  execFileSync(process.execPath, [path.join(RACINE, 'outils', 'vues.mjs')], { stdio: 'inherit' });

// Les batailles : un premier rangement des troupes de chaque camp, par siège et par secteur (outils/batailles.mjs).
if (compositions && fs.existsSync(path.join(RACINE, 'outils', 'batailles.mjs')))
  for (const camp of ['noirs', 'verts']) { try {
    // des batailles rangées à la main pendant la préparation (page/batailles.html) : posées telles quelles
    const faites = lire(`mise-en-place/v2/composition-${camp}.json`).batailles || [];
    if (faites.length) {
      const HORS_B = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
      const vivants = new Map(lire('etat/verite.json').pions.filter((p) => p.camp === camp && !HORS_B.has(p.type)).map((p) => [p.id, p]));
      const posees = faites.map((b) => { const membres = (b.membres || []).filter((id) => vivants.has(id)); const chef = membres.includes(b.chef?.pion) ? b.chef.pion : membres[0]; return { id: b.id, nom: b.nom, siege: vivants.get(chef)?.joueur || siegeDe(b.siege), chef: { nom: b.chef?.nom || `le capitaine des ${vivants.get(chef)?.nom}`, pion: chef }, membres }; }).filter((b) => b.membres.length);
      const fb = path.join(RACINE, 'etat', 'batailles.json');
      const tout = fs.existsSync(fb) ? JSON.parse(fs.readFileSync(fb, 'utf8')) : { _lisez_moi: "Les batailles de chaque camp : un chef, la troupe avec laquelle il se tient (chef.pion), les troupes rangées sous lui (membres, la troupe du chef comprise). Tenu par outils/batailles.mjs.", noirs: [], verts: [] };
      tout[camp] = posees;
      fs.writeFileSync(fb, JSON.stringify(tout, null, 2) + '\n');
      continue;
    }
    // un camp qui commande par cavaliers n'a que deux batailles gratuites, plus une par commandant acheté
    // À plusieurs souverains (deux attaquants humains), chacun a ses deux gratuites et celles de SES commandants.
    const echV = JSON.parse(fs.readFileSync(path.join(RACINE, 'echelles', 'ville.json'), 'utf8')), cmd = echV.commandants || {};
    const { souverainsDe } = await import('./sieges.mjs');
    const souv = souverainsDe(JSON.parse(fs.readFileSync(path.join(RACINE, 'partie.json'), 'utf8')), echV, camp);
    const achetes = (siege) => soutiens[camp].filter((x) => x.type === 'commandant' && (siege == null || (x.joueur || souv[0]) === siege)).reduce((n, x) => n + (Number(x.quantite) || 1), 0);
    const plafond = !(cmd.camps || []).includes(camp) ? []
      : souv.length > 1 ? ['--max-par-siege', souv.map((s) => `${s}=${Math.min((cmd.batailles_gratuites ?? 2) + achetes(s), cmd.batailles_max ?? Infinity)}`).join(',')]
      : ['--max', String(Math.min((cmd.batailles_gratuites ?? 2) + achetes(null), cmd.batailles_max ?? Infinity))];
    execFileSync(process.execPath, [path.join(RACINE, 'outils', 'batailles.mjs'), 'auto', camp, '--ecrire', ...plafond], { stdio: 'ignore' }); } catch (e) { console.log(`  (batailles des ${camp} non rangées : ${e.message.split('\n')[0]})`); } }

// ------------------------------------------------------------- le théâtre
// La situation du théâtre ne connaît que les Noirs et leurs observations : les Verts n'y ont encore ni pions ni vue.
if (fs.existsSync(path.join(RACINE, 'donnees/theatre/situation.json'))) {
  const th = lire('donnees/theatre/situation.json');
  ecrire('etat/theatre/vue-noirs.json', {
    _lisez_moi: entete('Noirs') + ' Échelle du théâtre, en kilomètres. Tiré de donnees/theatre/situation.json.',
    camp: 'noirs', tour: 1,
    forces: th.forces.map(({ partage, commandant, repere, ...f }) => ({ ...f, chef: commandant, secteur: null })),
    observations: th.observations.map(({ visible_par, repere, ...o }) => ({ ...o, secteur: null })),
  });
  ecrire('etat/theatre/vue-verts.json', {
    _lisez_moi: entete('Verts') + ' Échelle du théâtre : VIDE pour l\'instant, les données du théâtre ne décrivent que les Noirs.',
    camp: 'verts', tour: 1, forces: [], observations: [],
  });
}

// regles.json : copie de la configuration de la ville, pour les prompts qui la citent.
const ville = lire('echelles/ville.json');
fs.writeFileSync(path.join(RACINE, 'regles.json'), JSON.stringify({ ...ville, _lisez_moi: "COPIE de echelles/ville.json, refaite par outils/installer-partie.mjs. Ne pas modifier ici : modifier echelles/ville.json." }, null, 2) + '\n');
console.log('  écrit    regles.json (copie de echelles/ville.json)');
for (const d of ['ordres', 'brouillons', 'comptes-rendus', 'chat', 'mj', 'ia']) fs.mkdirSync(path.join(RACINE, d), { recursive: true });
console.log(`Partie en place : ${pionsNoirs.length} pions noirs, ${pionsVerts.length} pions verts, ${obsDesNoirs.length} observations pour les Noirs, ${obsDesVerts.length} pour les Verts.`);
