// Essai du commandement par cavaliers pour un souverain tenu par l'IA (Otto).   node outils/essais/otto-cavaliers.essai.mjs
//
// Tout se passe sur une COPIE, dans le dossier temporaire du système : les outils, le serveur et la carte du projet,
// avec une PETITE PARTIE INVENTÉE (une douzaine de pions posés au centre de quelques secteurs). Rien n'est lu dans
// etat/, ordres/, mj/ ni chat/ du vrai projet, et rien n'y est écrit. Le serveur de la copie écoute sur un port libre,
// jamais le 8137. Aucune IA ne tourne : de petits scripts jouent Otto, la reine, les commandants et l'arbitre.
//
// Ce qui est joué, de bout en bout :
//   tour 3  les Verts commandent à l'ancienne (« commandants.camps » : noirs seulement). Otto rend une feuille par troupe.
//           On inscrit « verts » pendant que la reine réfléchit encore : la table pose le siège des capitaines, Otto
//           refait sa feuille, qui porte cette fois des LETTRES ; les capitaines, sans vue de bataille, ne rendent rien.
//           L'arbitre : la lettre à la garnison passe à la voix, celle de la porte part à cheval.
//   tour 4  les commandants verts écrivent leurs ordres (verbes du catalogue) et leur rapport.
//   tour 5  le commandant de la porte a reçu sa lettre : son rapport le dit, son cavalier le porte à Otto.
//   tour 6  la vue d'Otto porte ce rapport, daté. On ôte « verts » : le siège des capitaines disparaît, Otto refait
//           sa feuille à l'ancienne.
// Et à chaque étape : rien de ce qui est aux Verts ne paraît chez les Noirs, ni l'inverse.   --montrer : affiche les rapports.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const MONTRER = process.argv.includes('--montrer');
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const lireOuNul = (f) => { try { return lire(f); } catch { return null; } };
const ecrire = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o, null, 2) + '\n'); };
if (!fs.existsSync(path.join(PROJET, 'outils', 'souverain-ia.mjs')) || !fs.readFileSync(path.join(PROJET, 'serveur.mjs'), 'utf8').includes('souverainIA.accorder('))
  { console.error("Le projet n'est pas patché : lancer d'abord  node outils/patchs/otto-cavaliers.mjs"); process.exit(1); }
const { accordEtatMajor, convertir, siegeCapitaines } = await import('../souverain-ia.mjs');

// ------------------------------------------------------------------ la copie
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'essai-otto-cavaliers-'));
const t = (...p) => path.join(T, ...p);
const sansImages = (f) => !/\.(png|jpe?g|webp|svg|mp3|wav|py)$/i.test(f);
for (const d of ['outils', 'donnees', 'prompts', 'regles']) fs.cpSync(path.join(PROJET, d), t(d), { recursive: true, filter: (f) => sansImages(f) && !/[\\/](essais|patchs)([\\/]|$)/.test(f) });
fs.cpSync(path.join(PROJET, 'page'), t('page'), { recursive: true, filter: (f) => !path.extname(f) || /\.js$/i.test(f) });
fs.mkdirSync(t('voix'));
for (const f of fs.readdirSync(path.join(PROJET, 'voix'))) if (f.endsWith('.mjs')) fs.copyFileSync(path.join(PROJET, 'voix', f), t('voix', f));      // jamais les réglages secrets de la voix
for (const f of ['serveur.mjs', 'package.json', 'regles.json', 'echelles/ville.json']) { fs.mkdirSync(path.dirname(t(f)), { recursive: true }); fs.copyFileSync(path.join(PROJET, f), t(f)); }

// ------------------------------------------------------------------ la petite partie inventée
const carte = lire(t('donnees/secteurs.json')), centre = (id) => carte.secteurs.find((s) => s.id === id).centre;
const CHATEAU = carte.secteurs.find((s) => s.nature === 'chateau').id, PORTE = carte.portes.find((p) => p.dedans === 'porte-dieux') || carte.portes[0];
const ecart = (a, b) => Math.hypot(centre(a)[0] - centre(b)[0], centre(a)[1] - centre(b)[1]);
// un quartier loin de la porte et du château : ce qui s'y tient ne voit ni l'une ni l'autre
const AUTRE = carte.secteurs.filter((s) => s.dedans && s.nature === 'ville' && !carte.portes.some((p) => p.dedans === s.id)).sort((a, b) => Math.min(ecart(b.id, PORTE.dedans), ecart(b.id, CHATEAU)) - Math.min(ecart(a.id, PORTE.dedans), ecart(a.id, CHATEAU)))[0].id;
const DEHORS = PORTE.dehors, LOIN = carte.secteurs.find((s) => s.nature === 'campagne').id;
let rang = 0;
const pion = (id, type, camp, joueur, secteur, plus = {}) => { const [x, y] = centre(secteur), k = rang++; return { id, nom: plus.nom || id, type, camp, joueur, secteur, x: x + (k % 3) * 20, y: y + (k % 2) * 20, posture: 'en garde', etat: 'en ordre', moral: 8, fatigue: 0, ...plus }; };
const verite = {
  _lisez_moi: 'Partie inventée pour outils/essais/otto-cavaliers.essai.mjs.', horloge: { jour: 2, heure: 6 }, assaillant: 'noirs',
  soutiens: { noirs: [], verts: [] }, messagers: [], combats: {}, secteurs: {},
  portes: Object.fromEntries(carte.portes.map((p) => [p.nom, { dedans: p.dedans, dehors: p.dehors, points: 10, etat: 'fermee' }])),
  pions: [
    pion('p-otto', 'personne', 'verts', 'otto', CHATEAU, { nom: 'Ser Otto Hightower', posture: 'à son poste' }),
    pion('v-garde', 'garde-royale', 'verts', 'otto', CHATEAU, { nom: 'Garde du château', effectif: 100 }),
    pion('v-armes', 'hommes-d-armes', 'verts', 'otto', CHATEAU, { nom: "Hommes d'armes du château", effectif: 200 }),
    pion('v-guet-porte', 'manteaux-d-or', 'verts', 'otto', PORTE.dedans, { nom: 'Guet de la porte', effectif: 300, posture: 'au rempart' }),
    pion('v-arcs-porte', 'archers', 'verts', 'otto', PORTE.dedans, { nom: 'Archers de la porte', effectif: 150, posture: 'au rempart' }),
    pion('v-guet-ville', 'manteaux-d-or', 'verts', 'otto', AUTRE, { nom: 'Guet de la ville', effectif: 200 }),
    pion('v-reseau', 'reseau', 'verts', 'otto', AUTRE, { nom: 'Les oreilles de la Main' }),
    pion('syrax', 'dragon', 'noirs', 'rhaenyra', LOIN, { nom: 'Syrax', cavalier: 'Rhaenyra Targaryen', posture: 'posée', taille: 3, endurance: 10, endurance_max: 10 }),
    pion('n-armes', 'hommes-d-armes', 'noirs', 'rhaenyra', LOIN, { nom: 'Hommes de la reine', effectif: 300 }),
    pion('n-chev', 'chevaliers', 'noirs', 'rhaenyra', LOIN, { nom: 'Chevaliers de la reine', effectif: 100 }),
    pion('caraxes', 'dragon', 'noirs', 'daemon', DEHORS, { nom: 'Caraxès', cavalier: 'Daemon Targaryen', posture: 'posé', taille: 3, endurance: 10, endurance_max: 10 }),
    pion('n-levees', 'levees', 'noirs', 'rhaenyra', DEHORS, { nom: 'Levées du faubourg', effectif: 500 }),
    pion('n-arcs', 'archers', 'noirs', 'rhaenyra', DEHORS, { nom: 'Archers du faubourg', effectif: 200 }),
  ],
};
ecrire(t('etat/verite.json'), verite);
const TOUR0 = 3;
ecrire(t('partie.json'), {
  id: 'essai-otto-cavaliers', nom: 'Essai', mode: 'ia', echelle: 'ville',
  echelles: { ville: { phase: 'assaut', tour: TOUR0, moment: 'essai', duree_tour_heures: 1 } },
  sieges: {
    rhaenyra: { nom: 'Rhaenyra Targaryen', camp: 'noirs', couleur: '#a3182b', tenu_par: 'ia', chef: { pion: 'syrax' } },
    daemon: { nom: 'Daemon Targaryen', camp: 'noirs', couleur: '#c2571a', tenu_par: 'ia', chef: { pion: 'caraxes' } },
    otto: { nom: 'Ser Otto Hightower', camp: 'verts', couleur: '#2f6b45', tenu_par: 'ia', chef: { x: centre(CHATEAU)[0], y: centre(CHATEAU)[1], lieu: 'au château' } },
  },
  composition: { ouverte: false },
});
ecrire(t('etat/batailles.json'), { noirs: [
  { id: 'noirs-plaine', nom: 'Bataille de la plaine', siege: 'rhaenyra', chef: { nom: 'le capitaine de la plaine', pion: 'n-armes' }, membres: ['n-armes', 'n-chev'] },
  { id: 'noirs-faubourg', nom: 'Bataille du faubourg', siege: 'rhaenyra', chef: { nom: 'le capitaine du faubourg', pion: 'n-levees' }, membres: ['n-levees', 'n-arcs'] },
], verts: [] });
const camps = (liste) => { const e = lire(t('echelles/ville.json')); e.commandants = { ...(e.commandants || {}), camps: liste, bulles: false }; e.lieutenants = { daemon: 'rhaenyra' }; e.arbitres_par_zone = { actif: false }; e.tour_par_evenements = { actif: false }; e.lecture_des_ordres = { actif: false };      // le faux arbitre avance le tour à chaque appel : un arrêt de l'horloge ou la lecture des ordres le ferait avancer deux fois
  ecrire(t('echelles/ville.json'), e); };
camps(['noirs']);

// ------------------------------------------------------------------ les faux joueurs
// La fausse IA lit sa consigne sur l'entrée standard, dans son bac, et rend feuille.json selon le rôle qu'on lui dit.
const FAUSSE_IA = [
  "import fs from 'node:fs'; import path from 'node:path';",
  "const T = process.argv[2], consigne = fs.readFileSync(0, 'utf8');",
  "const siege = (/ia\\/bac-(\\w+)\\//.exec(consigne) || [])[1] || '?', camp = (/Tu joues le camp \\*\\*(\\w+)\\*\\*/.exec(consigne) || [])[1], tour = Number((/le tour \\*\\*(\\d+)\\*\\*/.exec(consigne) || [])[1]);",
  "const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));",
  "const tout = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? tout(path.join(d, f.name), base) : [path.relative(base, path.join(d, f.name)).replaceAll('\\\\', '/')]);",
  "const vue = lire(path.join('etat', 'vue-' + camp + '.json'));",
  "const commandant = /QUI COMMANDE « /.test(consigne), souverain = /^TU COMMANDES PAR CAVALIERS/m.test(consigne);",
  "const role = commandant ? 'commandant-' + vue.bataille.id : souverain ? 'souverain' : 'ancien';",
  "fs.mkdirSync(path.join(T, 'essai', 'bacs'), { recursive: true });",
  "fs.writeFileSync(path.join(T, 'essai', 'bacs', [siege, tour, role].join('~') + '.json'), JSON.stringify({ siege, camp, tour, role, fichiers: tout('.'), consigne }));",
  "const fini = () => fs.existsSync(path.join(T, 'essai', 'fin'));",
  "if (fs.existsSync(path.join(T, 'essai', 'attendre-' + siege))) for (let n = 0; n < 480 && !fini() && !fs.existsSync(path.join(T, 'essai', 'feu-' + siege + '-' + tour)); n++) await new Promise((ok) => setTimeout(ok, 250));",
  "if (fini()) process.exit(1);",
  "let feuille;",
  "if (commandant) {",
  "  const b = vue.bataille, recus = (vue.ordres_recus || []).filter((o) => o.ordre && o.ordre.message), f0 = vue.forces[0];",
  "  const ordre = b.ordre_de_bataille === false ? { unite: f0.id } : { bataille: b.id };",
  "  feuille = { ordres: [{ ...ordre, verbe: { id: 'tenir' }, lieu: { x: f0.x, y: f0.y }, but: recus.length ? 'j exécute la lettre reçue' : 'sans lettre, je tiens', arret: 'un tiers de pertes' }],",
  "    rapport: { texte: recus.length ? 'REÇU : ' + recus[recus.length - 1].ordre.message.mission : 'RIEN REÇU', intention: 'tenir', demande: '' } };",
  "} else if (souverain) {",
  "  const ids = [...consigne.matchAll(/^- `([^`]+)` — «/gm)].map((m) => m[1]);",
  "  const directs = (/Ce que tu commandes en personne[^\\n]*/.exec(consigne) || [''])[0], libre = (/\\[([^\\]]+)\\]/.exec(directs) || [])[1];",
  "  const rangee = vue.forces.map((f) => f.id).find((id) => !directs.includes('[' + id + ']'));",
  "  feuille = { lettres: ids.map((id) => ({ bataille: id, mission: 'MISSION-' + id + '-T' + tour, limite: 'ne pas sortir', imprevu: 'si la porte tombe, se replier', compte_rendu: 'chaque heure' })),",
  "    ordres: [libre && { unite: libre, verbe: { id: 'tenir', libelle: 'Tenir' }, but: 'rester en place' }, rangee && { unite: rangee, verbe: { id: 'tenir', libelle: 'Tenir' }, but: 'ordre direct à une troupe rangée : doit être écarté' }].filter(Boolean) };",
  "} else {",
  "  const f0 = vue.forces.find((f) => f.effectif) || vue.forces[0];",
  "  feuille = { ordres: [{ unite: f0.id, verbe: { id: 'tenir', libelle: 'Tenir' }, lieu: { x: f0.x, y: f0.y }, but: 'ANCIEN COMMANDEMENT' }] };",
  "}",
  "fs.writeFileSync('feuille.json', JSON.stringify(feuille));",
  "console.log('rendu');",
].join('\n');
// Le faux arbitre ne résout rien : il fait ce que le vrai fait autour du combat — le dossier (les cavaliers partent), les vues (les rapports), le tour.
const FAUX_ARBITRE = [
  "import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';",
  "const T = process.argv[2]; fs.readFileSync(0, 'utf8');",
  "const lire = (f) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')), ecrire = (f, o) => fs.writeFileSync(path.join(T, f), JSON.stringify(o, null, 2) + '\\n');",
  "const tour = lire('partie.json').echelles.ville.tour;",
  "for (const outil of ['preparer.mjs', 'vues.mjs']) {",
  "  const r = spawnSync(process.execPath, [path.join(T, 'outils', outil)], { cwd: T, env: { ...process.env, WARGAME_RACINE: T }, encoding: 'utf8' });",
  "  fs.writeFileSync(path.join(T, 'essai', outil + '-' + tour + '.txt'), (r.stdout || '') + (r.stderr || ''));",
  "  if (r.status !== 0) { console.error(outil + ' : ' + r.stderr); process.exit(1); }",
  "}",
  "const v = lire('etat/verite.json'); v.horloge.heure += 1; ecrire('etat/verite.json', v);",
  "const p = lire('partie.json'); p.echelles.ville.tour = tour + 1; ecrire('partie.json', p);",
  "console.log('tour ' + tour + ' résolu');",
].join('\n');
ecrire(t('essai/fausse-ia.mjs'), FAUSSE_IA); ecrire(t('essai/faux-arbitre.mjs'), FAUX_ARBITRE);
const chemin = (f) => t('essai', f).replaceAll('\\', '/');
ecrire(t('lanceur.json'), { actif: true, ia: { commande: 'node', arguments: [chemin('fausse-ia.mjs'), T.replaceAll('\\', '/')], minutes: 3 }, mj: { commande: 'node', arguments: [chemin('faux-arbitre.mjs'), T.replaceAll('\\', '/')], minutes: 3 } });
ecrire(t('essai/attendre-rhaenyra'), 'la reine réfléchit : sa fausse IA attend essai/feu-rhaenyra-<tour>\n');

// ------------------------------------------------------------------ les petites fonctions, sans serveur
const outil = (nom, ...args) => { const r = spawnSync(process.execPath, [t('outils', nom), ...args], { cwd: T, env: { ...process.env, WARGAME_RACINE: T }, encoding: 'utf8' }); assert.equal(r.status, 0, `${nom} ${args.join(' ')} : ${r.stderr || r.stdout}`); return r.stdout; };
// le rangement du défenseur : à blanc il n'écrit rien, et il ne dit que des comptes
const blanc = outil('batailles-defenseur.mjs', 'verts');
assert.deepEqual(lire(t('etat/batailles.json')).verts, [], 'sans --ecrire, le rangement ne touche pas etat/batailles.json');
const dit = outil('batailles-defenseur.mjs', 'verts', '--ecrire');
for (const sortie of [blanc, dit]) for (const p of verite.pions) assert.ok(!sortie.includes(p.id) && !sortie.includes(p.nom), 'le rangement ne nomme aucun pion');
const BV = lire(t('etat/batailles.json')).verts, parMembre = (id) => BV.find((b) => b.membres.includes(id));
assert.equal(BV.length, 3, 'trois batailles vertes : la garnison, la garde de la porte, le poste de la ville');
assert.deepEqual(parMembre('v-garde').membres.sort(), ['v-armes', 'v-garde'], 'la garnison du château est à part');
assert.deepEqual(parMembre('v-guet-porte').membres.sort(), ['v-arcs-porte', 'v-guet-porte'], 'une bataille par porte tenue');
assert.deepEqual(parMembre('v-guet-ville').membres, ['v-guet-ville'], 'une troupe seule à son poste forme sa bataille');
assert.ok(!parMembre('p-otto') && !parMembre('v-reseau'), 'personnes et réseaux restent hors bataille');
assert.ok(BV.every((b) => /^verts-b\d+$/.test(b.id) && b.chef.pion && b.chef.nom), 'identifiants neutres, un commandant chacune');
assert.equal(lire(t('etat/batailles.json')).noirs.length, 2, 'les batailles des Noirs ne sont pas touchées');
const GARNISON = parMembre('v-garde').id, GARDE = parMembre('v-guet-porte').id, POSTE = parMembre('v-guet-ville').id;
outil('batailles-defenseur.mjs', 'verts', '--ecrire');
assert.deepEqual(lire(t('etat/batailles.json')).verts.map((b) => b.id), BV.map((b) => b.id), 'relancé, le rangement garde les mêmes identifiants');

outil('vues.mjs');      // les premières vues, Verts éteints : ce que la table a d'ordinaire en début de tour
assert.equal(lire(t('etat/vue-verts.json')).cavaliers, undefined, 'éteint : la vue des Verts est directe, sans cavaliers');
assert.ok(!fs.readdirSync(t('etat/batailles')).some((f) => f.includes('-verts')), 'éteint : aucune vue de commandant vert');

// l'interrupteur, en fonction pure
{ const partie = lire(t('partie.json')), bats = lire(t('etat/batailles.json')), ech = (liste) => ({ commandants: { camps: liste }, lieutenants: { daemon: 'rhaenyra' } });
  assert.deepEqual(accordEtatMajor(partie, ech(['noirs']), bats), { poser: [], oter: [] }, 'éteint : rien ne change aux sièges');
  assert.deepEqual(accordEtatMajor(partie, ech(['noirs', 'verts']), bats), { poser: [{ id: siegeCapitaines('verts'), camp: 'verts', chef: 'otto' }], oter: [] }, 'allumé : un siège de capitaines pour les Verts, aucun pour les Noirs (Daemon est lieutenant)');
  assert.deepEqual(accordEtatMajor(partie, ech(['noirs', 'verts']), { ...bats, verts: [] }).poser, [], 'sans batailles, le camp ne passe pas aux cavaliers');
  const avec = { ...partie, sieges: { ...partie.sieges, capitaines_verts: { camp: 'verts', etat_major: 'otto', pose_par: 'commandants', tenu_par: 'ia' }, capitaines: { camp: 'noirs', etat_major: 'rhaenyra', tenu_par: 'ia' } } };
  assert.deepEqual(accordEtatMajor(avec, ech(['noirs', 'verts']), bats), { poser: [], oter: [] }, 'déjà posé : rien à faire');
  assert.deepEqual(accordEtatMajor(avec, ech([]), bats), { poser: [], oter: ['capitaines_verts'] }, "on n'ôte que le siège posé par la table, jamais celui de l'installation"); }
// la feuille d'un souverain IA : les lettres deviennent des messages, le reste est trié sans faire refuser la feuille
{ const miennes = new Map(verite.pions.filter((p) => p.camp === 'verts').map((p) => [p.id, p])), hors = new Set(['dragon', 'dragon-enchaine', 'personne', 'tresor', 'reseau']);
  const batailles = BV.map((b) => ({ ...b, a_moi: true, membres: b.membres.map((id) => ({ id })) }));
  const r = convertir({ lettres: [{ bataille: GARDE, mission: 'Tenir la porte', limite: 'ne pas sortir' }, { bataille: GARDE, mission: 'doublon' }, { bataille: 'inconnue', mission: 'x' }, { bataille: POSTE }],
    ordres: [{ unite: 'p-otto', verbe: 'Rester', but: 'tenir conseil' }, { unite: 'v-garde', verbe: 'Sortir', but: 'x' }, { bataille: GARNISON, verbe: 'Tenir', but: 'x' }, { unite: 'syrax', verbe: 'Voler', but: 'x' },
      { bataille: GARDE, reorganisation: { action: 'rattacher', troupe: 'v-guet-ville' } }, { reorganisation: { action: 'detacher', troupe: 'v-arcs-porte' } }, { bataille: GARDE, reorganisation: { action: 'rattacher', troupe: 'p-otto' } }] },
    { batailles, miennes, hors, limite: 12 });
  assert.equal(r.ordres.length, 4, 'une lettre, un ordre direct, deux réorganisations');
  assert.deepEqual(r.ordres[0].message, { mission: 'Tenir la porte', limite: 'ne pas sortir', imprevu: '', compte_rendu: '' });
  assert.equal(r.ordres[0].bataille, GARDE); assert.equal(r.ordres[0].but, 'Tenir la porte');
  assert.equal(r.ordres[1].unite, 'p-otto');
  assert.deepEqual(r.ordres.slice(2).map((o) => o.reorganisation.action), ['rattacher', 'detacher'], 'il réorganise par ordre, comme les Noirs');
  assert.equal(r.avertissements.length, 7, 'chaque lettre ou ordre écarté est dit');
  assert.equal(r.lettres, undefined);
  assert.equal(convertir({ lettres: BV.map((b) => ({ bataille: b.id, mission: 'm' })) }, { batailles, miennes, hors, limite: 2 }).ordres.length, 2, 'la limite coupe sans faire refuser'); }

// ------------------------------------------------------------------ le serveur de la copie
const port = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
assert.notEqual(port, 8137);
const env = { ...process.env, PORT: String(port), WARGAME_RACINE: T }; delete env.PLAN_CHATEAU;
const serveur = spawn(process.execPath, ['serveur.mjs'], { cwd: T, env, stdio: ['ignore', 'pipe', 'pipe'] });
let journal = '';
serveur.stdout.on('data', (d) => { journal += d; }); serveur.stderr.on('data', (d) => { journal += d; });
const ATELIER = path.join(os.tmpdir(), 'wargame-port-real', crypto.createHash('sha1').update(T).digest('hex').slice(0, 10));
const fermer = () => { try { ecrire(t('essai/fin'), 'fin\n'); } catch { /* copie déjà ôtée */ } try { serveur.kill(); } catch { /* déjà arrêté */ } };
process.on('exit', fermer);
const attendre = async (quoi, vrai, secondes = 60) => {
  for (const fin = Date.now() + secondes * 1000; Date.now() < fin;) { let r = null; try { r = vrai(); } catch { r = null; } if (r) return r; if (serveur.exitCode != null) break; await new Promise((ok) => setTimeout(ok, 200)); }
  fermer();
  assert.fail(`on attendait : ${quoi}\n--- journal du serveur de la copie ---\n${journal.slice(-3000)}`);
};
const partie = () => lire(t('partie.json')), tourCourant = () => partie().echelles.ville.tour;
const feuille = (tour, siege) => lireOuNul(t('ordres', `tour-${String(tour).padStart(2, '0')}-${siege}.json`));
const feu = (siege, ...tours) => { for (const n of tours) ecrire(t('essai', `feu-${siege}-${n}`), 'va\n'); };
const bacs = () => fs.existsSync(t('essai/bacs')) ? fs.readdirSync(t('essai/bacs')).map((f) => lire(t('essai/bacs', f))) : [];
const lettresDe = (f) => (f?.ordres || []).filter((o) => o.message?.mission);
const CAP = siegeCapitaines('verts');

try {
  // ---------------------------------------------------------------- tour 3 : éteint, puis allumé pendant le tour
  const ancienne = await attendre("la feuille d'Otto du tour 3, à l'ancienne", () => feuille(TOUR0, 'otto'));
  assert.equal(lettresDe(ancienne).length, 0); assert.equal(ancienne.ordres[0].but, 'ANCIEN COMMANDEMENT', 'éteint : Otto ordonne troupe par troupe');
  assert.ok(!partie().sieges[CAP], 'éteint : pas de siège de capitaines chez les Verts');
  assert.ok(!bacs().some((b) => b.siege === 'otto' && b.role !== 'ancien'), "éteint : Otto n'a reçu que l'ancienne consigne");
  camps(['noirs', 'verts']);      // LA BASCULE : rien d'autre
  await attendre('le siège des capitaines verts posé par la table (au plus vingt secondes)', () => partie().sieges[CAP]);
  assert.equal(partie().sieges[CAP].etat_major, 'otto'); assert.equal(partie().sieges[CAP].pose_au_tour, TOUR0);
  const lettres3 = await attendre("la feuille d'Otto refaite, en lettres", () => { const f = feuille(TOUR0, 'otto'); return lettresDe(f).length ? f : null; });
  assert.deepEqual(lettresDe(lettres3).map((o) => o.bataille.id).sort(), [GARNISON, GARDE, POSTE].sort(), 'une lettre par bataille');
  assert.match(lettresDe(lettres3)[0].message.mission, /^MISSION-verts-b\d+-T3$/);
  assert.equal(lettresDe(lettres3)[0].verbe.libelle, 'Message au commandant');
  assert.ok(lettres3.ordres.some((o) => !o.bataille && ['p-otto', 'v-reseau'].includes(o.unite.id)), 'un ordre direct à ce qui est hors bataille');
  assert.ok(!lettres3.ordres.some((o) => !o.bataille && parMembre(o.unite.id)), "l'ordre direct à une troupe rangée est écarté");
  assert.ok(lettres3.avertissements.some((a) => /ordre direct écarté/.test(a)), 'et la feuille le dit');
  const vide = await attendre('la feuille vide des capitaines au tour de la bascule', () => feuille(TOUR0, CAP));
  assert.deepEqual(vide.ordres, [], 'sans vue de bataille, les capitaines ne rendent rien : les batailles gardent leurs ordres');
  feu('rhaenyra', 3, 4, 5);
  await attendre('la résolution du tour 3', () => tourCourant() === 4);
  { const v = lire(t('etat/verite.json')), s = v.cavaliers.verts, voix = (s.recus || []).find((x) => x.bataille === GARNISON);
    assert.ok(voix && voix.moyen === 'voix' && voix.recu === 3, 'la lettre à la garnison passe à la voix : Otto est au château');
    const course = s.courses.find((c) => c.sens === 'ordre' && c.bataille === GARDE);
    assert.ok(course && course.minutes > 0 && course.de === CHATEAU && course.vers === PORTE.dedans, 'la lettre à la garde de la porte part à cheval, du château');
    assert.equal(s.total, 2, 'deux cavaliers, comme le souverain des Noirs');
    assert.equal(s.courses.filter((c) => c.sens === 'ordre' && c.part === 3).length, 2, 'deux lettres à cheval, deux cavaliers partis');
    assert.equal(s.courrier.libres_apres, 0);
    const dossier = fs.readFileSync(t('mj/dossier-tour-03.md'), 'utf8');
    assert.match(dossier, /## Cavaliers des verts/); assert.match(dossier, /## Cavaliers des noirs/);
    assert.match(dossier, /MESSAGE AU COMMANDANT/);
    for (const id of [GARNISON, GARDE, POSTE]) assert.ok(lireOuNul(t(`etat/batailles/vue-verts-${id}.json`))?.forces.length, `la vue du commandant de ${id} est écrite`);
    assert.match(lire(t(`etat/batailles/vue-verts-${GARNISON}.json`)).ordres_recus.at(-1).ordre.message.mission, /^MISSION-/, 'le commandant de la garnison a la lettre dans sa vue'); }

  // ---------------------------------------------------------------- tours 4 et 5 : les commandants ordonnent et rapportent
  await attendre('la résolution du tour 4', () => tourCourant() === 5);
  { const f = feuille(4, CAP);
    assert.ok(f.ordres.length >= 3, 'un ordre par bataille verte');
    assert.ok(f.ordres.every((o) => o.verbe.id === 'tenir' && o.verbe.libre === false && o.bataille), 'des verbes du catalogue, par bataille');
    assert.match(lire(t(`etat/batailles/dit-verts-${GARNISON}.json`)).texte, /^REÇU : MISSION-/, 'le commandant de la garnison a lu sa lettre et le rapporte');
    const dossier = fs.readFileSync(t('mj/dossier-tour-04.md'), 'utf8'), section = dossier.split(/^## /m).find((x) => x.startsWith('Les capitaines des Verts'));
    assert.ok(section && !/INVALIDE/.test(section), "l'arbitre lit la feuille des capitaines verts sans rien y trouver d'invalide"); }
  await attendre('la résolution du tour 5', () => tourCourant() === 6);
  { const s = lire(t('etat/verite.json')).cavaliers.verts;      // les mêmes comptes que chez les Noirs : un cavalier en course n'est pas libre
    for (const n of [4, 5]) { const pris = s.courses.filter((c) => c.sens === 'ordre' && c.part < n && c.retour > n).length, partis = s.courses.filter((c) => c.sens === 'ordre' && c.part === n).length; assert.equal(partis, Math.min(2 - pris, 2), `tour ${n} : ${2 - pris} cavalier(s) libre(s), autant de lettres parties`); } }
  assert.match(lire(t(`etat/batailles/dit-verts-${GARDE}.json`)).texte, /^REÇU : MISSION-/, 'la lettre à cheval est arrivée : le commandant de la porte le rapporte');

  // ---------------------------------------------------------------- tour 6 : ce qu'Otto sait, il le sait par ses cavaliers
  { const vue = lire(t('etat/vue-verts.json')), cav = vue.cavaliers;
    assert.ok(cav && cav.total === 2 && Array.isArray(cav.rapports) && cav.attendus, 'la vue d\'Otto porte ses cavaliers');
    const duCheval = cav.rapports.filter((b) => b.bataille === GARDE && b.genre === 'rapport' && b.commandant?.texte);
    assert.ok(duCheval.length, 'le cavalier de la porte a parlé à Otto');
    assert.match(duCheval.at(-1).commandant.texte, /^(REÇU : MISSION-|RIEN REÇU)/);
    assert.ok(cav.rapports.some((b) => b.bataille === GARNISON && b.genre === 'voix'), 'le commandant de la garnison lui parle de vive voix');
    const loin = vue.forces.find((f) => f.id === 'v-guet-porte'), pres = vue.forces.find((f) => f.id === 'v-garde');
    assert.ok(loin.nouvelles_du_tour != null && loin.nouvelles_du_tour <= 5, 'la garde de la porte : connue par le dernier rapport, daté');
    assert.equal(pres.nouvelles_du_tour, undefined, 'la garnison : vue en direct');
    if (MONTRER) for (const b of cav.rapports) console.log(`  [tour ${b.remis_au_tour}] ${b.qui} (${b.bataille}, ${b.genre}) : ${b.commandant?.texte || '—'}`);
    assert.ok(bacs().some((b) => b.siege === CAP && b.tour >= 4 && b.role === 'commandant-' + GARDE), 'les commandants verts sont joués un par un'); }

  // ---------------------------------------------------------------- rien ne passe d'un camp à l'autre
  { const texte = (f) => fs.readFileSync(t(f), 'utf8'), DES_VERTS = /verts-b\d|MISSION-verts|cav-v-|rap-v-|v-reseau|v-garde|v-armes|v-guet-ville/, DES_NOIRS = /noirs-plaine|noirs-faubourg|MISSION-noirs|cav-n-|rap-n-|chef-daemon/;
    assert.ok(!DES_VERTS.test(texte('etat/vue-noirs.json')), 'dans la vue des Noirs : rien du commandement des Verts, ni des pions verts qu\'ils ne voient pas');
    assert.ok(!DES_NOIRS.test(texte('etat/vue-verts.json')), 'rien du commandement des Noirs dans la vue des Verts');
    for (const f of fs.readdirSync(t('etat/batailles'))) { const c = /-(noirs|verts)[-.]/.exec(f)?.[1]; assert.ok(c, `etat/batailles/${f} porte son camp dans son nom`); assert.ok(!(c === 'noirs' ? DES_VERTS : DES_NOIRS).test(texte(`etat/batailles/${f}`)), `etat/batailles/${f} ne porte rien de l'autre camp`); }
    const etat = async (siege) => (await fetch(`http://127.0.0.1:${port}/api/etat?joueur=${siege}&echelle=ville`)).text();
    const chezLaReine = await etat('rhaenyra'), chezOtto = await etat('otto');
    assert.ok(chezLaReine.length > 1000 && !DES_VERTS.test(chezLaReine), "l'état servi aux Noirs ne porte rien des Verts");
    assert.ok(chezOtto.includes(GARDE) && !DES_NOIRS.test(chezOtto), "l'état servi aux Verts porte leurs batailles et rien du commandement des Noirs");
    const interdit = { verts: /vue-noirs|noirs\.jsonl|carnet-noirs|-noirs\.md|tour-\d+-(rhaenyra|daemon|capitaines)\.json|verite|^mj\/|batailles\.json|dit-|bulles-/, noirs: /vue-verts|verts\.jsonl|carnet-verts|-verts\.md|tour-\d+-(otto|capitaines_verts)\.json|verite|^mj\/|batailles\.json|dit-|bulles-/ };
    for (const b of bacs()) {
      const fuite = b.fichiers.filter((f) => interdit[b.camp].test(f));
      assert.deepEqual(fuite, [], `le bac de ${b.siege} (${b.role}, tour ${b.tour}) ne contient rien d'interdit`);
      if (b.role.startsWith('commandant-')) assert.deepEqual(b.fichiers.filter((f) => f.startsWith('etat/') || f.startsWith('ordres/') || f.startsWith('comptes-rendus/') || f.startsWith('chat/') || f === 'partie.json'), [`etat/vue-${b.camp}.json`], `le commandant ${b.role} n'a que la vue de sa bataille`);
      if (b.role === 'souverain') assert.ok(!b.fichiers.some((f) => /tour-\d+-(daemon|capitaines\w*)\.json$/.test(f)), `le souverain ${b.siege} ne lit pas les feuilles de ses commandants : il a leurs rapports`);
      assert.ok(!(b.camp === 'noirs' ? DES_VERTS : DES_NOIRS).test(b.consigne), `la consigne de ${b.siege} (${b.role}) ne porte rien de l'autre camp`);
    }
    assert.ok(bacs().some((b) => b.siege === 'rhaenyra' && b.role === 'souverain') && bacs().some((b) => b.siege === 'daemon' && b.role.startsWith('commandant-')), 'les Noirs suivent la même règle quand l\'IA tient la reine');
    assert.ok(!/MISSION-|La garde|La garnison|Le poste/.test(journal), 'le journal du serveur ne dit ni les lettres ni les noms des batailles'); }

  // ---------------------------------------------------------------- on éteint : tout revient
  await attendre("la feuille d'Otto du tour 6, en lettres", () => lettresDe(feuille(6, 'otto')).length);
  camps(['noirs']);
  await attendre('le siège des capitaines verts ôté (au plus vingt secondes)', () => !partie().sieges[CAP]);
  const retour = await attendre("la feuille d'Otto du tour 6 refaite à l'ancienne", () => { const f = feuille(6, 'otto'); return f && !lettresDe(f).length ? f : null; });
  assert.equal(retour.ordres[0].but, 'ANCIEN COMMANDEMENT', 'éteint : Otto ordonne de nouveau troupe par troupe');
  assert.deepEqual(Object.keys(partie().sieges), ['rhaenyra', 'daemon', 'otto'], 'les sièges sont ceux du début');
} finally {
  fermer();
  await new Promise((ok) => setTimeout(ok, 600));
  if (!process.argv.includes('--garder')) for (const d of [T, ATELIER]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* un faux joueur écrit encore : le dossier temporaire sera vidé par le système */ } }
  else console.log(`copie gardée : ${T}`);
}
console.log('otto-cavaliers : tout passe (bascule, lettres, chevauchée, ordres des commandants, rapports, étanchéité, retour).');
