// Les essais des rapports de cavaliers (outils/rapports.mjs, cavaliers.mjs, vues.mjs).   node outils/essais/rapports.essai.mjs
//
// Tout se passe sur une COPIE, dans le dossier temporaire du système : un instantané de la partie 1 (archives/) sert
// de vérité, on y range trois batailles noires à la main, et l'on joue les rôles de la table (qui pose ce que les
// commandants confient) et de l'arbitre (qui dit ce que le cavalier a vu, qui le perd, qui ne trouve pas le commandant).
// Rien n'est lu ni écrit dans etat/, mj/, ordres/ ou atelier/ du vrai projet. Aucune IA ne tourne : les textes des
// commandants et de l'arbitre sont écrits ici, à la main.   --montrer : affiche les bulles et la liste des attendus.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { courrierDuTour } from '../cavaliers.mjs';
import { normaliserDit, deuxLignes, tourDeRemise, blocDossier } from '../rapports.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const SOURCE = path.join(PROJET, 'archives', 'partie-1-victoire-amere', 'instantanes', 'ville', 'apres-tour-30');
const MONTRER = process.argv.includes('--montrer');
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ecrire = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o, null, 2) + '\n'); };

// --- la copie
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'essai-rapports-'));
const t = (...p) => path.join(T, ...p);
for (const d of ['outils', 'donnees', 'echelles']) fs.cpSync(path.join(PROJET, d), t(d), { recursive: true, filter: (f) => !/\.(png|jpe?g|webp|svg|mp3|wav|py)$/i.test(f) && !/[\\/]essais([\\/]|$)/.test(f) });
// les outils importent des pièces de la page (géométrie, route de vol…) : la copie les emporte, sans les images
fs.cpSync(path.join(PROJET, 'page'), t('page'), { recursive: true, filter: (f) => !path.extname(f) || /\.js$/i.test(f) });
for (const f of ['etat/verite.json', 'etat/vision.json', 'partie.json']) fs.cpSync(path.join(SOURCE, f), t(f));
const BATAILLES = { noirs: [
  { id: 'vieille', nom: 'Bataille de la porte Vieille', chef: { nom: 'ser Harys, chevalier fieffé', pion: 'n-levees-1' }, membres: ['n-levees-1', 'n-archers-2', 'n-levees-3'] },
  { id: 'crochet', nom: 'Bataille du Crochet', chef: { nom: 'le capitaine des Piper', pion: 'n-armes-3' }, membres: ['n-armes-3', 'n-archers-1'] },
  { id: 'gadoue', nom: 'Bataille de la Gadoue', chef: { nom: 'le capitaine des Velaryon', pion: 'n-debarq-3' }, membres: ['n-debarq-3', 'n-debarq-4'] },
] };
ecrire(t('etat/batailles.json'), BATAILLES);
// l'essai éprouve la règle « voler ou commander » : il l'allume dans sa copie, quel que soit le réglage de la partie
{ const e = lire(t('echelles/ville.json')); e.commandants = { ...(e.commandants || {}), voler_ou_commander: true }; ecrire(t('echelles/ville.json'), e); }
const echelle = lire(t('echelles/ville.json')), carte = lire(t('donnees/secteurs.json'));
assert.ok(echelle.commandants?.camps?.includes('noirs'), 'les Noirs commandent par cavaliers dans echelles/ville.json');

const verite = () => lire(t('etat/verite.json')), partie = () => lire(t('partie.json'));
let tour = partie().echelles.ville.tour;
{ const v = verite(); v.horloge = { jour: 2, heure: 6 }; ecrire(t('etat/verite.json'), v); }
const outil = (nom, ...args) => { const r = spawnSync(process.execPath, [t('outils', nom), ...args], { cwd: T, env: { ...process.env, WARGAME_RACINE: T }, encoding: 'utf8' }); assert.equal(r.status, 0, `${nom} ${args.join(' ')} : ${r.stderr || r.stdout}`); return r.stdout; };
const vues = () => outil('vues.mjs');
const vueNoirs = () => lire(t('etat/vue-noirs.json'));
/** La table pose ce qu'un commandant a écrit dans le champ « rapport » de sa feuille, au début de ce tour. */
const confier = (bataille, rapport) => ecrire(t(`etat/batailles/dit-noirs-${bataille}.json`), { tour, ...rapport });
/** Le souverain donne des ordres : ils partent à cheval (ce que fait outils/preparer.mjs au début de la résolution). */
function ordonner(ordres) {
  const v = verite();
  const r = courrierDuTour(v, { partie: partie(), echelle, carte, batailles: BATAILLES, feuille: (s) => (s === 'rhaenyra' ? { ordres } : null), dureeMin: 60 }, tour);
  ecrire(t('etat/verite.json'), v);
  return r.noirs.ordres;
}
function tourSuivant() {
  const p = partie(); p.echelles.ville.tour = ++tour; ecrire(t('partie.json'), p);
  const v = verite(); v.horloge.heure += 1; ecrire(t('etat/verite.json'), v);
}
const courses = () => verite().cavaliers.noirs.courses;
const ordre = (bataille, libelle, lieu, but) => ({ bataille: { id: bataille }, verbe: { libelle }, lieu: { texte: lieu }, but });

// --- les petites fonctions
assert.equal(normaliserDit({ texte: '  ', intention: '' }), null, 'un rapport vide ne vaut rien');
assert.deepEqual(normaliserDit('Reçu.'), { texte: 'Reçu.' });
assert.equal(deuxLignes('a\n\nb\nc').split('\n').length, 2, 'deux lignes au plus pour le cavalier');
assert.equal(tourDeRemise({ sens: 'rapport', part: 5, arrive: 5 }), 6, 'un rapport ne parle pas avant que le commandant ait écrit');
assert.equal(tourDeRemise({ sens: 'ordre', part: 5, arrive: 5, retour: 6 }), 6);

// --- tour A : premières vues. Chaque bataille livre son état d'ouverture ET son cavalier part ; personne ne parle encore.
const A = tour;
vues();
assert.deepEqual(vueNoirs().cavaliers.rapports, [], 'aucune bulle au premier calcul');
assert.equal(vueNoirs().cavaliers.attendus.des_batailles.length, 3);
assert.equal(courses().filter((c) => c.sens === 'rapport' && c.part === A).length, 3, 'dès l\'ouverture, un cavalier part de chaque bataille');
assert.equal(lire(t('etat/batailles/vue-noirs-vieille.json')).rapport.part, true, 'dès l\'ouverture, le commandant sait que son cavalier attend son texte');

// --- tour A+1 : la reine envoie deux cavaliers ; les commandants, eux, n'ont rien écrit (leur cavalier part à la fin du tour)
tourSuivant();
const partis = ordonner([
  ordre('crochet', 'Tenir', 'la poterne du Crochet', 'ne laissez sortir personne par la poterne'),
  ordre('gadoue', 'Avancer', 'la porte de la Gadoue', 'prenez pied sur le rempart avant la nuit'),
]);
assert.deepEqual(partis.map((o) => o.moyen), ['cavalier', 'cavalier'], `les deux ordres partent à cheval (${JSON.stringify(partis)})`);
const [cCrochet, cGadoue] = partis.map((o) => o.course);
// l'arbitre : le cavalier envoyé à la Gadoue ne trouve pas le commandant
outil('cavaliers.mjs', 'introuvable', cGadoue, 'Le quai est vide et la porte de la Gadoue fermée. Des hommes de Lamarck disent que leur capitaine est monté au rempart ; je ne l\'ai pas trouvé.');
vues();
const rapA1 = courses().filter((c) => c.sens === 'rapport' && c.part === tour);
assert.equal(rapA1.length, 3, 'un cavalier part de chaque bataille');
assert.ok(rapA1.every((c) => c.horloge && c.releve && c.prevu), 'chaque course garde son heure de départ, son relevé et ce que le camp attend');
const rapDe = (b) => rapA1.find((c) => c.bataille === b).id;
const vueCmd = lire(t('etat/batailles/vue-noirs-vieille.json'));
assert.equal(vueCmd.rapport.part, true, 'le commandant sait que son cavalier attend son texte');
assert.equal(lire(t('etat/batailles/vue-noirs-gadoue.json')).ordres_recus.length, 0, 'un ordre dont le porteur n\'a pas trouvé le commandant n\'est pas reçu');

// --- tour A+2 : les commandants écrivent (début du tour), l'arbitre dit ce que les cavaliers ont vu, puis les vues
tourSuivant();
const COMPLET = {
  texte: 'Nous tenons la porte Vieille et le rempart de part et d\'autre. Le feu du faubourg est contenu, les levées de Viergétang y ont laissé une quarantaine d\'hommes brûlés ou étouffés. Les archers ont encore la moitié de leurs flèches. Rien n\'a bougé devant nous depuis deux heures : ni sortie, ni bannière sur la rue.',
  intention: 'Je garde la porte fermée et je fais reposer la 1re bande par moitiés. Je ne pousse pas vers la colline de Rhaenys sans ordre.',
  demande: 'Des flèches, et dites-moi qui tient la porte des Dragons sur ma droite.',
};
confier('vieille', COMPLET);
const COURT = { texte: 'Reçu. J\'exécute : la poterne est barrée, personne ne sort.' };
confier('crochet', { texte: 'Rien de neuf. Nous tenons le Crochet, les archers sur les toits.' });      // l'ordre de la reine n'est pas encore arrivé
confier('gadoue', { texte: 'Nous sommes sur le rempart de la Gadoue. Rien à signaler.' });
outil('cavaliers.mjs', 'vu', rapDe('vieille'), 'De la fumée noire sur la rue des Sœurs, et des bourgeois qui fuient vers le nord avec des charrettes.\nPas un manteau d\'or sur ma route.');
outil('cavaliers.mjs', 'perdu', rapDe('gadoue'));
// la reine écrit à la porte Vieille pendant ce tour : le rapport qu'elle recevra a été écrit avant
const [versVieille] = ordonner([ordre('vieille', 'Pousser', 'la colline de Rhaenys', 'prenez Fossedragon')]);
vues();

// --- on laisse passer les tours jusqu'à ce que tout ce qui doit parler ait parlé
const gadoueSilence = [];
for (let n = 0; n < 6; n++) {
  const v = vueNoirs().cavaliers;
  gadoueSilence.push(v.attendus.des_batailles.find((b) => b.bataille === 'gadoue'));
  if (['vieille', 'crochet'].every((b) => v.rapports.some((x) => x.genre === 'rapport' && x.bataille === b)) && [cCrochet, cGadoue].every((id) => v.rapports.some((x) => x.course === id))) break;
  tourSuivant();
  confier('crochet', COURT);      // un commandant écrit à chaque tour : sa réponse part avec le cavalier arrivé au tour d'avant
  vues();
}
const cav = vueNoirs().cavaliers, bulles = cav.rapports;
const bulle = (f) => bulles.find(f);

// 1. un rapport complet, en deux voix, daté
const complet = bulle((x) => x.genre === 'rapport' && x.bataille === 'vieille' && x.commandant);      // le cavalier de l'ouverture est arrivé avant, sans texte : personne n'avait écrit
assert.ok(complet, 'le rapport de la porte Vieille est remis');
assert.equal(complet.commandant.texte, COMPLET.texte);
assert.equal(complet.commandant.intention, COMPLET.intention);
assert.equal(complet.commandant.demande, COMPLET.demande);
assert.match(complet.cavalier, /fumée noire/);
assert.equal(complet.cavalier.split('\n').length, 2);
assert.equal(complet.parti_au_tour, A + 1);
assert.match(complet.heure_depart, /heure/, 'le rapport dit l\'heure du départ');
assert.ok(complet.releve && /troupes/.test(complet.releve), 'le relevé chiffré accompagne le rapport');
assert.ok(complet.vient_de.nom && complet.arrive_a.x != null, 'la bulle sait d\'où vient le cavalier et où il arrive');
assert.ok(complet.remis_au_tour >= A + 2, 'pas avant que le commandant ait écrit');
// 1 bis. écrit avant que l'ordre de la reine arrive : la bulle le dit
assert.equal(versVieille.moyen, 'cavalier');
assert.deepEqual(complet.ecrit_avant_ordre?.map((o) => o.course), [versVieille.course], 'le rapport dit qu\'il a été écrit avant l\'ordre parti depuis');

// 2. un rapport court : le cavalier de la reine revient avec « reçu, j'exécute »
const courtR = bulle((x) => x.course === cCrochet);
assert.ok(courtR, 'le cavalier envoyé au Crochet est revenu');
assert.equal(courtR.genre, 'retour'); assert.equal(courtR.trouve, true);
// un texte, une bulle : la réponse du commandant voyage avec son propre cavalier, celui de la reine y renvoie
assert.equal(courtR.commandant, null, 'le cavalier de la reine ne répète pas le texte du commandant');
const porteuse = bulle((x) => x.id === courtR.reponse_dans);
assert.ok(porteuse && porteuse.genre === 'rapport' && porteuse.bataille === 'crochet', 'il renvoie au rapport du Crochet');
assert.match(porteuse.commandant.texte, /^Reçu\. J'exécute/);
{ const vus = new Map();
  for (const x of bulles) if (x.commandant?.texte) { const k = x.remis_au_tour + '|' + x.bataille + '|' + x.commandant.texte; assert.ok(!vus.has(k), 'le même texte en deux bulles : ' + vus.get(k) + ' et ' + x.id); vus.set(k, x.id); } }
assert.equal(courtR.cavalier, null, 'il n\'a rien vu en route : rien');
assert.match(courtR.ordre, /Tenir/);
assert.match(courtR.heure_depart, /heure/);

// 3. le cavalier qui n'a pas trouvé le commandant : sa seule voix
const perduDeVue = bulle((x) => x.course === cGadoue);
assert.ok(perduDeVue, 'le cavalier envoyé à la Gadoue est revenu');
assert.equal(perduDeVue.trouve, false); assert.equal(perduDeVue.commandant, null);
assert.match(perduDeVue.cavalier, /je ne l'ai pas trouvé/);
assert.match(perduDeVue.heure_depart, /heure/);
assert.ok(!(vueNoirs().messagers || []).some((m) => m.id === cGadoue), 'il n\'est plus dessiné en route');

// 4. le cavalier perdu : aucune bulle, et le silence se compte
assert.ok(!bulles.some((x) => x.course === rapDe('gadoue')), 'un cavalier perdu ne parle pas');
assert.ok(gadoueSilence.some((g) => g.cavalier === rapDe('gadoue') && g.etat === 'sans nouvelles' && g.silence_tours >= 1), `le silence de la Gadoue est signalé (${JSON.stringify(gadoueSilence)})`);
assert.ok(!/perdu|pris|tué/.test(JSON.stringify(cav.attendus)), 'la vue ne dit jamais qu\'un cavalier est perdu');

// 5. rien ne se dit deux fois, et l'autre camp n'en voit rien
const avant = bulles.length; vues();
assert.equal(vueNoirs().cavaliers.rapports.length, avant, 'relancer les vues ne répète aucune bulle');
assert.equal(new Set(bulles.map((x) => x.id)).size, bulles.length);
assert.equal(lire(t('etat/vue-verts.json')).cavaliers, undefined, 'les Verts ne commandent pas par cavaliers : rien pour eux');
assert.ok(!JSON.stringify(lire(t('etat/vue-verts.json'))).includes('Reçu. J\'exécute'), 'pas un mot des rapports noirs chez les Verts');
// le dossier de l'arbitre nomme les cavaliers à faire parler, seulement quand le réglage « bulles » est allumé
{ const s = { courses: [{ id: 'rap-x', sens: 'rapport', bataille: 'vieille', part: 4, arrive: 4, de: 'porte-vieille', par: ['rhaenys'] }] };
  assert.deepEqual(blocDossier(s, 5, false), [], 'réglage éteint : le dossier ne demande rien à l\'arbitre');
  const b = blocDossier(s, 5, true);
  assert.match(b[0], /^\*\*RAPPORTS EN BULLES/); assert.ok(b.some((l) => /rap-x/.test(l) && /porte-vieille → rhaenys/.test(l)));
  assert.equal(blocDossier(s, 4, true).length, 2, 'rien à dire avant le tour de remise'); }
assert.equal(vueNoirs().cavaliers.bulles, false, 'la vue dit si les rapports sont livrés en bulles');
assert.match(outil('cavaliers.mjs'), /NOIRS — \d+ cavaliers du souverain/);

// 6. en reconnaissance OU au quartier général, jamais les deux : montée sur Syrax, la reine ne reçoit ni n'envoie rien
const poserSyrax = (posture) => { const v = verite(); v.pions.find((p) => p.id === 'syrax').posture = posture; ecrire(t('etat/verite.json'), v); };
tourSuivant(); vues();                      // un tour ordinaire : des cavaliers repartent des batailles
const connues = new Set(vueNoirs().cavaliers.rapports.map((x) => x.id));
tourSuivant();
const enVol = ordonner([{ unite: { id: 'syrax' }, verbe: { libelle: 'Reconnaissance' }, lieu: { texte: 'la colline de Rhaenys' } }, ordre('crochet', 'Tenir', 'le Crochet', 'tenez')]);
assert.equal(enVol[1].moyen, 'aucun'); assert.match(enVol[1].note, /reconnaissance/, 'en reconnaissance, aucun ordre ne part');
assert.equal(verite().cavaliers.noirs.courrier.reconnaissance, true);
poserSyrax('en vol, reconnaissance');
confier('vieille', { texte: 'La porte Vieille tient toujours.' });
vues();
assert.equal(vueNoirs().cavaliers.en_reconnaissance, true);
assert.ok(vueNoirs().cavaliers.rapports.every((x) => connues.has(x.id)), 'en reconnaissance, aucun cavalier ne parle : ils attendent au quartier général');
const tourReco = tour;
poserSyrax('en vol, haut');
tourSuivant(); vues();
const rendus = vueNoirs().cavaliers.rapports.filter((x) => !connues.has(x.id));
assert.ok(rendus.length >= 1, 'au retour de la reine, les cavaliers qui attendaient parlent');
const vieux = rendus.find((x) => x.bataille === 'vieille' && x.attendait_depuis_tour === tourReco);
assert.ok(vieux, `le rapport arrivé pendant le vol dit depuis quand il attend (${JSON.stringify(rendus.map((x) => [x.id, x.attendait_depuis_tour]))})`);
assert.equal(vieux.commandant.texte, 'La porte Vieille tient toujours.');
assert.equal(vieux.parti_au_tour, tourReco - 1, 'il garde son heure de départ d\'origine');
assert.deepEqual(rendus.map((x) => x.attendait_depuis_tour ?? tour), [...rendus.map((x) => x.attendait_depuis_tour ?? tour)].sort((a, b) => a - b), 'dans l\'ordre d\'arrivée');
assert.match(blocDossier(null, tour, 'reconnaissance')[0], /EN RECONNAISSANCE CE TOUR/);

if (MONTRER) {
  const ligne = (x) => [
    `── ${x.qui}${x.genre === 'retour' ? `, de retour de ${x.vient_de.nom}` : x.genre === 'voix' ? ', de vive voix' : `, venu de ${x.vient_de.nom}`} — parti au tour ${x.parti_au_tour}${x.heure_depart ? ` (${x.heure_depart})` : ''}, entendu à la fin du tour ${x.remis_au_tour}, à ${x.arrive_a.nom}`,
    x.genre === 'retour' ? `   ordre porté : ${x.ordre}` : null,
    x.genre === 'retour' && !x.trouve ? '   IL N\'A PAS TROUVÉ LE COMMANDANT : l\'ordre n\'est pas remis.' : null,
    x.ecrit_avant_ordre ? `   (écrit avant de recevoir votre ordre parti au tour ${x.ecrit_avant_ordre.map((o) => `${o.parti_au_tour} : « ${o.ordre} »`).join(' ; ')})` : null,
    x.commandant ? `   ${x.commandant_nom} m'a confié : « ${x.commandant.texte || ''} »` : x.genre === 'retour' && x.trouve ? `   Ordre remis à ${x.commandant_nom} ; il ne m'a rien confié.` : null,
    x.commandant?.intention ? `      son intention : ${x.commandant.intention}` : null,
    x.commandant?.demande ? `      il demande : ${x.commandant.demande}` : null,
    x.releve ? `      relevé : ${x.releve}` : null,
    x.cavalier ? `   J'ai vu moi-même : ${x.cavalier.replace(/\n/g, '\n                     ')}` : null,
  ].filter(Boolean).join('\n');
  console.log(`\nLES BULLES (vue des Noirs, fin du tour ${tour})\n`);
  for (const x of bulles) console.log(ligne(x) + '\n');
  console.log('EN ROUTE, VU DE LA REINE');
  for (const x of cav.attendus.les_miens) console.log(`  votre cavalier ${x.id} (${x.ordre}) : ${x.etat}, attendu de retour à la fin du tour ${x.attendu_au_tour}${x.silence_tours ? `, ${x.silence_tours} tour(s) de silence` : ''}`);
  for (const x of cav.attendus.des_batailles) console.log(`  ${x.nom} : dernier rapport du tour ${x.dernier_rapport_au_tour} ; ${x.cavalier ? `${x.etat}, attendu à la fin du tour ${x.attendu_au_tour}${x.silence_tours ? `, ${x.silence_tours} tour(s) de silence` : ''}` : x.etat}`);
  console.log('\nLE SILENCE DE LA GADOUE, TOUR APRÈS TOUR : ' + gadoueSilence.map((g) => `${g.etat}${g.silence_tours ? ' (' + g.silence_tours + ')' : ''}`).join(' → '));
}
// --garder : laisse la copie en place et dit où elle est (pour y poser un serveur d'essai)
if (process.argv.includes('--garder')) console.log('COPIE GARDÉE : ' + T); else fs.rmSync(T, { recursive: true, force: true });
console.log('rapports.essai : tout passe (rapport complet, rapport court, commandant introuvable, cavalier perdu, écrit avant l\'ordre).');

// --- le premier rapport de la partie (sans fichier : les fonctions seules). Au tour 2, aucun cavalier n'est parti au
// tour 1 : ce que le commandant écrit attend le cavalier qui part à la fin du tour 2, et arrive avec lui.
{ const { confier, remettre, attendus } = await import('../rapports.mjs');
  const ctx = { nomBataille: (id) => id, chefDe: () => 'ser Essai', lieu: (x) => ({ secteur: x, nom: x, x: 0, y: 0 }), souverain: { secteur: 'qg', nom: 'qg', x: 0, y: 0 }, heure: () => 'une heure', releve: () => null };
  const b = { id: 'b1', nom: 'Bataille un', chef: { nom: 'ser Essai' }, membres: [] };
  // proche : le cavalier arrive dans le tour, la bulle tombe à la fin du tour 2
  let s = { bulles: [], courses: [] };
  assert.equal(attendus(s, 2, [b], () => 1).des_batailles[0].premier_cavalier_a_venir, true, 'avant le premier départ, la vue dit pourquoi rien n\'est en route');
  s.courses.push({ id: 'r2', sens: 'rapport', bataille: 'b1', part: 2, arrive: 2, retour: 3, de: 'x', vers: 'qg' });
  assert.equal(confier(s, b, 2, { texte: 'Premier mot.' }).attend, 'r2');
  let n = remettre(s, 2, ctx);
  assert.equal(n.length, 1, 'le premier texte arrive à la fin du tour 2'); assert.equal(n[0].commandant.texte, 'Premier mot.'); assert.equal(n[0].commandant.ecrit_au_tour, 2);
  // loin : encore en route au début du tour 3, il reçoit le texte plus frais, et ne parle qu'une fois
  s = { bulles: [], courses: [{ id: 'r2', sens: 'rapport', bataille: 'b1', part: 2, arrive: 3, retour: 4, de: 'x', vers: 'qg' }] };
  confier(s, b, 2, { texte: 'Premier mot.' });
  assert.equal(remettre(s, 2, ctx).length, 0, 'pas arrivé : rien à la fin du tour 2');
  assert.equal(confier(s, b, 3, { texte: 'Second mot.' }).rapport, 'r2');
  n = remettre(s, 3, ctx);
  assert.equal(n.length, 1); assert.equal(n[0].commandant.texte, 'Second mot.'); assert.equal(n[0].commandant.ecrit_au_tour, undefined);
  assert.equal(remettre(s, 4, ctx).length, 0, 'une course ne parle qu\'une fois');
  console.log('rapports.essai : le premier rapport part avec le premier cavalier.'); }
