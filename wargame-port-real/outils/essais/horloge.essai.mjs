// Les essais du noyau du temps continu.   node outils/essais/horloge.essai.mjs
//   1. reconnaître ce qui est vraiment un combat        (outils/horloge-rencontres.mjs, outils/horloge.mjs)
//   2. un combat ordinaire par manches d'un quart d'heure (outils/horloge-combat.mjs)
//   3. les tickets                                       (outils/horloge-tickets.mjs)
//
// La matière d'essai est l'archive de la partie 1 (archives/partie-1-victoire-amere/), lue en mémoire. Le vrai outil de
// combat (outils/resoudre.mjs) est lancé avec --essai sur une copie dans un dossier temporaire (WARGAME_RACINE) : rien
// n'est lu ni écrit dans etat/, mj/ ou ordres/ de la partie en cours.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classer, verbeParDefaut, lireMoment, treveEnCours, immediat, cibleDe } from '../horloge-rencontres.mjs';
import { avancer, comparer, rejouerArchive } from '../horloge.mjs';
import { tourParEvenements } from '../horloge-boucle.mjs';
import * as C from '../horloge-combat.mjs';
import * as T from '../horloge-tickets.mjs';

const PROJET = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const ARCHIVE = path.join(PROJET, 'archives', 'partie-1-victoire-amere');
const lire = (...p) => JSON.parse(fs.readFileSync(path.join(...p), 'utf8'));
const copie = (x) => JSON.parse(JSON.stringify(x));
const types = lire(PROJET, 'donnees', 'types-pions.json'), carte = lire(PROJET, 'donnees', 'secteurs.json');
const verite36 = lire(ARCHIVE, 'instantanes', 'ville', 'apres-tour-36', 'etat', 'verite.json');
const pion = (v, id) => v.pions.find((p) => p.id === id);

const essais = [];
const essai = (nom, f) => essais.push([nom, f]);
const notes = [];

// ================================================================== 1. les rencontres
const frey = () => ({ ...copie(pion(verite36, 'n-armes-2')), etat: 'en ordre', posture: null, equipements: ['échelles'] });
const garnison = () => ({ ...copie(pion(verite36, 'v-donjon')), etat: 'en ordre', posture: null });
const voir = (o) => { const g = garnison(), ennemis = o.ennemis || [g]; return classer({ types, pion: o.pion || frey(), intention: o.intention, ennemis, treve: o.treve, arrive: o.arrive, amisSurPlace: o.amis, parId: { 'v-donjon': ennemis.find((x) => x.id === 'v-donjon') || g, ...(o.parId || {}) } }); };

essai('1. deux ennemis au même endroit sans ordre d\'attaquer : face à face, pas combat', () => {
  assert.equal(voir({ intention: { verbe: 'tenir' } }).verdict, 'face-a-face');
  assert.equal(voir({ intention: { verbe: 'marcher' }, arrive: true }).verdict, 'face-a-face');
});
essai('1. un ordre d\'assaut contre un ennemi en état : combat du moteur', () => {
  const r = voir({ intention: { verbe: 'assaillir-rempart', cible: 'v-donjon' } });
  assert.equal(r.verdict, 'combat'); assert.deepEqual(r.cibles, ['v-donjon']);
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' } }).verdict, 'combat');
});
essai('1. pas d\'ennemi en état, troupe hors d\'état, troupe ébranlée : pas de combat', () => {
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' }, ennemis: [{ ...garnison(), etat: 'en déroute' }] }).verdict, 'rien');
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' }, pion: { ...frey(), effectif: 0 } }).verdict, 'rien');
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' }, pion: { ...frey(), etat: 'ébranlé' } }).verdict, 'face-a-face');
});
essai('1. trêve en cours, foule, rempart sans échelles, cible absente : à juger', () => {
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' }, treve: { etat: 'oui', raison: 'x' } }).verdict, 'a-juger');
  assert.equal(voir({ intention: { verbe: 'contre-attaquer' }, treve: { etat: 'inconnu', raison: 'x' } }).verdict, 'a-juger');
  assert.equal(voir({ intention: { verbe: 'assaillir-rempart' }, pion: { ...frey(), equipements: [] } }).verdict, 'a-juger');
  const foule = { ...garnison(), id: 'foule', camp: 'peuple', type: 'levees' };
  assert.equal(voir({ intention: { verbe: 'contre-attaquer', cible: 'foule' }, ennemis: [foule], parId: { foule } }).verdict, 'a-juger');
  assert.equal(voir({ intention: { verbe: 'marcher' }, ennemis: [foule], arrive: true }).verdict, 'a-juger');
  assert.equal(voir({ intention: { verbe: 'contre-attaquer', cible: 'v-loin' }, parId: { 'v-loin': { ...garnison(), id: 'v-loin' } } }).verdict, 'a-juger');
  assert.equal(voir({ intention: { verbe: 'marcher' }, ennemis: [{ ...garnison(), posture: 'embusquée dans les caves' }], arrive: true }).verdict, 'a-juger');
});
essai('1. le tir : il faut une arme, des flèches et une cible ; pas de tir du chapitre 6 sur un dragon', () => {
  const archers = { ...frey(), id: 'a', type: 'archers', fleches: 6 };
  assert.equal(voir({ pion: archers, intention: { verbe: 'tirer-colonne', cible: 'v-donjon' } }).verdict, 'tir');
  assert.equal(voir({ pion: { ...archers, fleches: 0 }, intention: { verbe: 'tirer-colonne', cible: 'v-donjon' } }).verdict, 'rien');
  assert.equal(voir({ intention: { verbe: 'tirer-colonne', cible: 'v-donjon' } }).verdict, types.troupes['hommes-d-armes'].tir?.force > 0 ? 'tir' : 'rien');
  const dragon = { id: 'd', camp: 'verts', type: 'dragon', effectif: 1, secteur: 'donjon-rouge', etat: 'en ordre' };
  assert.equal(voir({ pion: archers, intention: { verbe: 'tirer-colonne', cible: 'd' }, parId: { d: dragon } }).verdict, 'rien');
});
// Une petite carte et des troupes inventées, pour les règles que l'archive ne montre pas.
const carteInv = { secteurs: [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }], liens: [{ de: 'a', vers: 'b', par: 'rue', distance_m: 200, denivele_m: 0 }] };
const troupeInv = (id, camp, type, plus = {}) => ({ id, nom: id, camp, type, effectif: 200, secteur: 'a', etat: 'en ordre', ...plus });
const ordreInv = (id, verbe, plus = {}) => ({ siege: 's', o: { unite: { id }, verbe: { id: verbe, libelle: verbe }, lieu: { secteur: { id: 'a' } }, quand: 'immédiatement', ...plus } });
const avancerInv = (pions, ordres) => avancer({ verite: { pions }, carte: carteInv, types, ordres, horizon: 60, moment: { jour: 1, heure: 3 }, tour: 2 });
essai('1. couvrir par le tir sans cible désignée : pas de tir d\'office ; un tir si l\'ennemi attaque, sinon une question', () => {
  const archers = { ...frey(), id: 'a', type: 'archers', fleches: 6 };
  assert.equal(voir({ pion: archers, intention: { verbe: 'couvrir' } }).verdict, 'tir-d-occasion');
  assert.equal(voir({ pion: archers, intention: { verbe: 'couvrir', cible: 'v-donjon' } }).verdict, 'tir');
  assert.equal(voir({ pion: archers, intention: { verbe: 'couvrir' }, ennemis: [] }).verdict, 'rien');
  const pions = () => [troupeInv('arcs', 'verts', 'archers', { fleches: 6 }), troupeInv('piques', 'noirs', 'hommes-d-armes')];
  const calme = avancerInv(pions(), [ordreInv('arcs', 'couvrir'), ordreInv('piques', 'tenir')]);
  assert.equal(calme.tickets.filter((t) => t.par === 'moteur').length, 0, 'personne n\'attaque : rien pour le moteur');
  const q = calme.tickets.filter((t) => t.par === 'arbitre');
  assert.equal(q.length, 1); assert.equal(q[0].type, 'declenchement'); assert.equal(q[0].asynchrone, true);
  assert.deepEqual(q[0].pions, ['arcs'], 'la question ne retient que la troupe qui couvre'); assert.deepEqual(q[0].en_vue, ['piques']);
  const assaut = avancerInv(pions(), [ordreInv('arcs', 'couvrir'), ordreInv('piques', 'contre-attaquer')]);
  assert.equal(assaut.tickets.filter((t) => t.par === 'moteur' && t.type === 'combat').length, 1);
  const tirs = assaut.tickets.filter((t) => t.par === 'moteur' && t.type === 'tir');
  assert.equal(tirs.length, 1); assert.equal(tirs[0].tireur, 'arcs'); assert.equal(tirs[0].cible, 'piques');
  assert.equal(assaut.tickets.filter((t) => t.par === 'arbitre').length, 0);
});
essai('1. un navire qui tient là où il est : rien à calculer ; un navire qui agit : une rencontre', () => {
  const nef = () => [{ id: 'nef', nom: 'nef', camp: 'verts', type: Object.keys(types.navires).find((k) => !k.startsWith('_')), nefs: 1, secteur: 'a' }];
  const tient = avancerInv(nef(), [ordreInv('nef', 'tenir')]);
  assert.equal(tient.tickets.length, 0);
  assert.ok(tient.evenements.some((e) => e.pion === 'nef' && /^navire : /.test(e.quoi)));
  // bloquer la rade où l'on est déjà, sans navire ennemi dans ces eaux : la flotte reste, rien à demander
  const bloque = avancerInv(nef(), [ordreInv('nef', 'bloquer-rade')]);
  assert.equal(bloque.tickets.length, 0);
  assert.ok(bloque.evenements.some((e) => e.pion === 'nef' && /déjà sur place/.test(e.quoi)));
  // un navire ennemi dans ces eaux, ou une rade où il faut se rendre : la question revient
  const ennemi = { id: 'ennemie', nom: 'ennemie', camp: 'noirs', type: nef()[0].type, nefs: 1, secteur: 'a' };
  const agit = avancerInv([...nef(), ennemi], [ordreInv('nef', 'bloquer-rade')]);
  assert.deepEqual(agit.tickets.map((t) => [t.type, t.par]), [['navire', 'moteur']]);
  assert.equal(avancerInv(nef(), [ordreInv('nef', 'bloquer-rade', { lieu: { secteur: { id: 'b' } } })]).tickets.length, 1, 'bloquer AILLEURS : il faut y aller');
  assert.equal(avancerInv(nef(), [ordreInv('nef', 'tenir', { lieu: { secteur: { id: 'b' } } })]).tickets.length, 1, 'tenir AILLEURS : il faut y aller');
});
essai('1. un dragon ennemi porte le feu sur le quartier : la clause « s\'il brûle, repli » est posée dès cette minute, la phrase du feu en tête', () => {
  const dragonType = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const pions = () => [{ id: 'drac', nom: 'drac', camp: 'noirs', type: dragonType, taille: 3, secteur: 'a', etat: 'en ordre' },
    troupeInv('garde', 'verts', 'hommes-d-armes'), troupeInv('autre', 'verts', 'hommes-d-armes')];
  const clause = { condition: 'Personne à découvert quand un dragon ennemi est en l\'air.', arret: 'Un tiers de pertes, ou dragon ennemi qui brûle la barricade : repli en ordre vers B.' };
  const r = avancerInv(pions(), [ordreInv('drac', 'bruler-point'), ordreInv('garde', 'tenir', clause), ordreInv('autre', 'tenir')]);
  const q = r.tickets.filter((t) => t.clause);
  assert.equal(q.length, 1); assert.equal(q[0].minute, 0); assert.equal(q[0].type, 'declenchement'); assert.equal(q[0].asynchrone, true);
  assert.deepEqual(q[0].pions, ['garde'], 'seule la troupe dont l\'ordre parle des dragons est retenue');
  assert.equal(q[0].feu, true);
  assert.equal(q[0].apres_passe, true, 'la clause ne joue qu\'après la passe : les pertes de ce feu sont subies d\'abord');
  assert.match(q[0].motifs[0], /APRÈS cette passe/);
  assert.match(q[0].motifs[0], /« [^»]*brûle la barricade : repli/, 'la phrase du feu et du repli vient en premier');
  // un dragon qui ne fait que passer (couvrir une colonne) ne pose pas la question
  assert.equal(avancerInv(pions(), [ordreInv('drac', 'couvrir'), ordreInv('garde', 'tenir', clause)]).tickets.filter((t) => t.clause).length, 0);
});
essai('1. un dragon qui « n\'engage qu\'avec » un dragon de son camp ne chasse pas si l\'ordre de celui-ci le mène ailleurs', () => {
  const dt = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const dr = (id, camp, secteur) => ({ id, nom: id, camp, type: dt, taille: 3, secteur, etat: 'en ordre' });
  const pions = () => [dr('Chasseur', 'noirs', 'a'), dr('Compagnon', 'noirs', 'a'), dr('Adverse', 'verts', 'b')];
  const chasse = ordreInv('Chasseur', 'chasser-dragon', { lieu: { secteur: { id: 'b' } }, condition: 'N\'engager qu\'avec Compagnon, jamais seul. Rester haut.' });
  const dragons = (r) => r.tickets.filter((t) => t.type === 'dragon' && t.dragon === 'Chasseur');
  const loin = avancerInv(pions(), [chasse, ordreInv('Compagnon', 'couvrir')]);
  assert.equal(dragons(loin).length, 0, 'le compagnon reste ailleurs : pas de rencontre');
  assert.ok(loin.evenements.some((e) => e.pion === 'Chasseur' && /n'engage qu'avec Compagnon/.test(e.quoi)));
  assert.equal(dragons(avancerInv(pions(), [chasse, ordreInv('Compagnon', 'couvrir', { lieu: { secteur: { id: 'b' } } })])).length, 1, 'le compagnon y va : la chasse a lieu');
  assert.equal(dragons(avancerInv(pions(), [ordreInv('Chasseur', 'chasser-dragon', { lieu: { secteur: { id: 'b' } } }), ordreInv('Compagnon', 'couvrir')])).length, 1, 'sans telle limite : la chasse a lieu');
});
essai('1. couvrir ou chasser sans cible là où il n\'y a personne à rencontrer : rien à calculer ; la chasse qui attend un compagnon absent non plus', () => {
  const dt = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const dr = (id, camp, secteur) => ({ id, nom: id, camp, type: dt, taille: 3, secteur, etat: 'en ordre' });
  const vers = (id, verbe, plus = {}) => ordreInv(id, verbe, { lieu: { secteur: { id: 'b' } }, ...plus });
  const tickets = (r, id) => r.tickets.filter((t) => t.type === 'dragon' && t.dragon === id);
  const vide = avancerInv([dr('Garde', 'noirs', 'a')], [vers('Garde', 'couvrir')]);
  assert.equal(tickets(vide, 'Garde').length, 0);
  assert.ok(vide.evenements.some((e) => e.pion === 'Garde' && /personne à rencontrer/.test(e.quoi)));
  assert.equal(tickets(avancerInv([dr('Garde', 'noirs', 'a'), troupeInv('t', 'verts', 'hommes-d-armes', { secteur: 'b' })], [vers('Garde', 'couvrir')]), 'Garde').length, 1, 'un ennemi y est : la rencontre se calcule');
  assert.equal(tickets(avancerInv([dr('Garde', 'noirs', 'a'), troupeInv('t', 'verts', 'hommes-d-armes', { secteur: 'b' })], [vers('Garde', 'chasser-dragon')]), 'Garde').length, 0, 'chasser : il faut un dragon adverse');
  assert.equal(tickets(avancerInv([dr('Garde', 'noirs', 'a'), dr('Proie', 'verts', 'a')], [vers('Garde', 'chasser-dragon'), vers('Proie', 'se-poser')]), 'Garde').length, 1, 'le dragon adverse y va : la chasse se calcule');
  // la chasse ne part qu'« quand le compagnon l'a rejoint », et l'ordre du compagnon le garde ailleurs
  const pions = () => [dr('Chasseur', 'noirs', 'b'), dr('Compagnon', 'noirs', 'a'), dr('Adverse', 'verts', 'b')];
  const r = avancerInv(pions(), [vers('Chasseur', 'chasser-dragon', { quand: 'quand Compagnon l\'a rejoint' }), ordreInv('Compagnon', 'se-poser')]);
  assert.equal(tickets(r, 'Chasseur').length, 0);
  assert.equal(tickets(avancerInv(pions(), [vers('Chasseur', 'chasser-dragon', { quand: 'quand Compagnon l\'a rejoint' }), vers('Compagnon', 'couvrir')]), 'Chasseur').length, 1, 'le compagnon y va : la chasse reste à calculer');
});
essai('1. les verbes que l\'arbitre donne en lisant un ordre en phrases sont connus ; un verbe inconnu n\'est demandé qu\'une fois', () => {
  const r = avancerInv([troupeInv('t', 'noirs', 'hommes-d-armes')], [ordreInv('t', 'marcher')]);
  assert.equal(r.tickets.filter((t) => t.type === 'bizarre').length, 0);
  const inconnu = (ancien) => avancerInv([troupeInv('t', 'noirs', 'hommes-d-armes')], [{ ...ordreInv('t', 'danser'), ancien }]).tickets.filter((t) => t.type === 'bizarre').length;
  assert.equal(inconnu(false), 1); assert.equal(inconnu(true), 0, 'l\'ordre d\'une heure passée : la question a déjà été posée');
});
essai('1. une troupe en déroute n\'obéit pas : elle ne marche pas où son ordre l\'envoie', () => {
  const r = avancerInv([troupeInv('fuyards', 'noirs', 'archers', { etat: 'en déroute' }), troupeInv('rangs', 'noirs', 'archers')],
    [ordreInv('fuyards', 'se-porter', { lieu: { secteur: { id: 'b' } } }), ordreInv('rangs', 'se-porter', { lieu: { secteur: { id: 'b' } } })]);
  assert.ok(!r.evenements.some((e) => e.pion === 'fuyards' && ['passe', 'arrive'].includes(e.quoi)));
  assert.ok(r.evenements.some((e) => e.pion === 'rangs' && e.quoi === 'arrive' && e.secteur === 'b'));
  assert.deepEqual(r.refus.map((x) => x.pion), ['fuyards']);
});
essai('1. fuir vers un lieu que nul chemin à pied n\'atteint (au-delà de l\'eau) n\'est pas une sortie libre : question à l\'arbitre', () => {
  const ct = { secteurs: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], liens: [{ de: 'a', vers: 'b', par: 'rue', distance_m: 200, denivele_m: 0 }, { de: 'b', vers: 'c', par: 'eau', distance_m: 300, denivele_m: 0 }] };
  const pt = Object.keys(types.personnes).find((k) => !k.startsWith('_'));
  const verite = () => ({ pions: [{ id: 'enfant', nom: 'enfant', camp: 'verts', type: pt, secteur: 'a' }], portes: { g: { nom: 'g', dedans: 'a', dehors: 'b', etat: 'ouverte', points: 5 } } });
  const fuir = (plus, tour = 5) => avancer({ verite: verite(), carte: ct, types, ordres: [{ siege: 's', o: { unite: { id: 'enfant' }, verbe: { id: 'fuir', libelle: 'fuir' }, quand: 'immédiatement', ...plus } }], horizon: 60, moment: { jour: 1, heure: 3 }, tour });
  assert.ok(fuir({}).evenements.some((e) => /sortie libre/.test(e.quoi)), 'sans lieu nommé : la sortie à pied est libre');
  // fuir n'attend plus l'alarme, mais les préparatifs prennent deux tours depuis le début de la bataille (outils/alarme.mjs)
  { const tot = fuir({}, 2); assert.ok(!tot.evenements.some((e) => /sortie libre/.test(e.quoi)), 'au tour 2, personne n\'est prêt'); assert.match(tot.refus[0]?.raison || '', /pas prêt à fuir avant le tour 3/); }
  const r = fuir({ lieu: { secteur: { id: 'c' } } });
  assert.ok(!r.evenements.some((e) => /sortie libre/.test(e.quoi)));
  const q = r.tickets.filter((t) => t.type === 'personne');
  assert.equal(q.length, 1); assert.match(q[0].chemin, /barque/);
});
essai('1. des cases cochées qui ne disent qu\'une branche d\'une phrase à alternative : question, et non attente muette', () => {
  const pions = () => [troupeInv('poste', 'verts', 'hommes-d-armes')];
  const ordre = (quand) => ordreInv('poste', 'tenir', { quand, declencheur: { tous: [{ fait: 'ennemi-dans', secteur: 'b' }] } });
  const alt = avancerInv(pions(), [ordre('dès que les nôtres se replient, ou dès que l\'ennemi paraît en B')]);
  assert.deepEqual(alt.tickets.map((t) => [t.type, t.par, t.asynchrone]), [['declenchement', 'arbitre', true]]);
  const seul = avancerInv(pions(), [ordre('dès que l\'ennemi paraît en B')]);
  assert.equal(seul.tickets.length, 0);
  assert.ok(seul.evenements.some((e) => e.pion === 'poste' && /^attend : /.test(e.quoi)));
});
essai('1. un ordre qui n\'attend que l\'ennemi dans un quartier part à la minute où l\'ennemi y arrive ; déjà vrai au début, un ordre d\'avant ne repart pas', () => {
  const dt = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const pions = (ennemiEn) => [{ id: 'gardien', nom: 'gardien', camp: 'verts', type: dt, taille: 3, secteur: 'b', etat: 'en ordre' }, troupeInv('colonne', 'noirs', 'hommes-d-armes', { secteur: ennemiEn })];
  const attente = (ancien) => ({ ...ordreInv('gardien', 'dechainer', { lieu: { secteur: { id: 'b' } }, quand: 'dès que l\'ennemi est en B', declencheur: { tous: [{ fait: 'ennemi-dans', secteur: 'b' }] } }), ancien });
  const marche = ordreInv('colonne', 'se-porter', { lieu: { secteur: { id: 'b' } } });
  const dragons = (r) => r.tickets.filter((t) => t.type === 'dragon' && t.dragon === 'gardien');
  for (const ancien of [false, true]) {
    const r = avancerInv(pions('a'), [attente(ancien), marche]);
    const arrivee = r.evenements.find((e) => e.pion === 'colonne' && e.quoi === 'arrive');
    assert.ok(arrivee && arrivee.minute > 0);
    assert.equal(dragons(r).length, 1, 'l\'ennemi arrive dans l\'heure : l\'ordre part');
    assert.equal(dragons(r)[0].minute, arrivee.minute, 'à la minute de l\'arrivée, pas avant');
    assert.ok(r.evenements.some((e) => e.pion === 'gardien' && /son ordre part/.test(e.quoi)));
  }
  assert.equal(dragons(avancerInv(pions('a'), [attente(false)])).length, 0, 'personne ne vient : il attend');
  assert.equal(dragons(avancerInv(pions('b'), [attente(false)])).length, 1, 'ordre de ce tour, déjà vrai : il part tout de suite');
  assert.equal(dragons(avancerInv(pions('b'), [attente(true)])).length, 0, 'ordre d\'avant, déjà vrai au début de l\'heure : il est parti à un tour d\'avant');
});
essai('1. une réorganisation des batailles n\'est ni un cas imprévu ni un ordre qui remplace celui de la troupe', () => {
  const pions = () => [troupeInv('chef', 'verts', 'hommes-d-armes'), troupeInv('autre', 'verts', 'hommes-d-armes')];
  const reorg = { siege: 's', o: { unite: { id: 'chef' }, verbe: { id: 'reorganiser', libelle: 'Rattacher autre' }, quand: '', lieu: null, reorganisation: { action: 'rattacher', troupe: { id: 'autre' } } } };
  const r = avancerInv(pions(), [ordreInv('chef', 'se-porter', { lieu: { secteur: { id: 'b' } } }), reorg]);
  assert.equal(r.tickets.filter((t) => t.type === 'bizarre').length, 0);
  assert.ok(r.evenements.some((e) => e.pion === 'chef' && e.quoi === 'arrive' && e.secteur === 'b'), 'la troupe suit son vrai ordre');
  assert.ok(r.evenements.some((e) => /^réorganisation des batailles/.test(e.quoi)));
  assert.ok(!r.evenements.some((e) => /^deux ordres/.test(e.quoi)));
});
essai('1. un lieu donné loin de son repère est dit tel quel, et non comme le quartier nommé', () => {
  const dt = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const lieu = (d) => ({ secteur: { id: 'b' }, texte: 'B — très loin au levant', repere: { distance_m: d } });
  const ev = (d) => avancerInv([{ id: 'd', nom: 'd', camp: 'verts', type: dt, taille: 3, secteur: 'a' }], [ordreInv('d', 'se-poser', { lieu: lieu(d) })]).evenements.find((e) => e.pion === 'd');
  assert.match(ev(1500).quoi, /loin du quartier nommé/);
  assert.doesNotMatch(ev(200).quoi, /loin du quartier nommé/);
});
essai('1. le feu en fin d\'heure : niveau 2, la troupe sort ou perd ; niveau 1 au tour pair, le jet qui peut l\'y forcer', () => {
  const fin = (feu, tour) => avancer({ verite: { pions: [troupeInv('t', 'noirs', 'hommes-d-armes')], secteurs: { a: { feu } } }, carte: carteInv, types, ordres: [ordreInv('t', 'tenir')], horizon: 60, moment: { jour: 1, heure: 3 }, tour })
    .evenements.filter((e) => e.pion === 't' && /^fin d'heure/.test(e.quoi));
  assert.equal(fin(2, 3).length, 1); assert.equal(fin(2, 3)[0].minute, 60);
  assert.equal(fin(1, 4).length, 1); assert.match(fin(1, 4)[0].quoi, /jet du feu/);
  assert.equal(fin(1, 3).length, 0, 'tour impair : pas de jet');
  assert.equal(fin(0, 4).length, 0);
});
essai('1. un ordre en phrases : son verbe par défaut (la retenue d\'abord, puis le tir, puis l\'assaut)', () => {
  assert.equal(verbeParDefaut('Reprendre la courtine par les deux bouts'), 'contre-attaquer');
  assert.equal(verbeParDefaut('Fausse attaque sur la barbacane, sans monter'), 'tenir');
  assert.equal(verbeParDefaut('Balayer le chemin de ronde', { aTir: true, cible: true }), 'tirer-colonne');
  assert.equal(verbeParDefaut('Balayer le chemin de ronde', { aTir: false }), 'tenir');
  assert.equal(verbeParDefaut('Enfoncer la porte au bélier'), 'assaillir-porte');
  assert.equal(verbeParDefaut('Faire la part du feu au nord du quartier'), 'tenir');
  assert.equal(cibleDe({ cible: { id: 'obs-n-armes-2' } }), 'n-armes-2');
  assert.ok(immediat('immédiatement') && immediat(undefined) && !immediat('au signal convenu') && !immediat('à la mi-tour'));
});
essai('1. le moment et la trêve', () => {
  assert.deepEqual(lireMoment('Troisième jour, le soir — quatorzième heure'), { jour: 3, heure: 14, heures: 1 });
  assert.deepEqual(lireMoment('Troisième jour, la nuit — deuxième heure de la nuit'), { jour: 3, heure: 16, heures: 1 });
  const treve = { conclue_au_tour: 11, jusqu_a: 'le crépuscule du deuxième jour' };
  assert.equal(treveEnCours({ treve }, { jour: 2, heure: 9 }).etat, 'oui');
  assert.equal(treveEnCours({ treve }, { jour: 3, heure: 2 }).etat, 'non');
  assert.equal(treveEnCours({ treve: { ...treve, rompue: true } }, { jour: 2, heure: 9 }).etat, 'non');
  assert.equal(treveEnCours({ treve: { jusqu_a: 'plus tard' } }, { jour: 2, heure: 9 }).etat, 'inconnu');
  assert.equal(treveEnCours({}, { jour: 2, heure: 9 }).etat, 'non');
});
essai('1. l\'approche d\'un dragon posé ennemi : une question à l\'arbitre à 250 m, une fois ; ni en vol, ni entre amis, ni entre voisins immobiles', () => {
  // trois quartiers en ligne, à 1 000 m l'un de l'autre ; le dragon posé au centre du troisième
  const carteD = { secteurs: [{ id: 'a', nom: 'A', centre: [0, 0] }, { id: 'b', nom: 'B', centre: [1000, 0] }, { id: 'c', nom: 'C', centre: [2000, 0] }],
    liens: [{ de: 'a', vers: 'b', par: 'rue', distance_m: 1000, denivele_m: 0 }, { de: 'b', vers: 'c', par: 'rue', distance_m: 1000, denivele_m: 0 }] };
  const dt = Object.keys(types.dragons).find((k) => !k.startsWith('_'));
  const dragon = (plus = {}) => ({ id: 'D', nom: 'D', camp: 'verts', type: dt, taille: 3, secteur: 'c', x: 2000, y: 0, posture: 'posé', etat: 'en ordre', ...plus });
  const troupe = (plus = {}) => troupeInv('T', 'noirs', 'hommes-d-armes', { x: 0, y: 0, ...plus });
  const va = ordreInv('T', 'se-porter', { lieu: { secteur: { id: 'c' } } });
  const av = (pions, ordres, plus = {}) => avancer({ verite: { pions }, carte: carteD, types, ordres, horizon: 600, moment: { jour: 1, heure: 3 }, tour: 2, ...plus });
  const approches = (r) => r.tickets.filter((t) => t.type === 'approche-dragon');
  // (1) elle marche vers le dragon : une question, bloquante, au point où elle franchit les 250 m, et elle s'y arrête
  const r = av([troupe(), dragon()], [va]);
  const [q] = approches(r);
  assert.equal(approches(r).length, 1);
  assert.equal(q.par, 'arbitre'); assert.ok(!q.asynchrone, 'elle arrête le temps');
  assert.deepEqual(q.pions, ['T', 'D']); assert.equal(q.secteurs[0], 'c');
  assert.match(q.motifs[0], /approche discrète d'un dragon posé/);
  assert.equal(Math.round(Math.hypot(q.point[0] - 2000, q.point[1])), 250, 'à 250 m du dragon');
  const passeB = r.evenements.find((e) => e.pion === 'T' && e.secteur === 'b'), arrive = av([troupe(), dragon({ camp: 'noirs' })], [va]).evenements.find((e) => e.pion === 'T' && e.secteur === 'c');
  assert.equal(q.minute, Math.round(passeB.minute + 0.75 * (arrive.minute - passeB.minute)), 'aux trois quarts du dernier bout de chemin');
  assert.ok(!r.evenements.some((e) => e.pion === 'T' && e.secteur === 'c'), 'elle n\'entre pas dans le quartier du dragon');
  // (2) dragon en vol, ou qu'un ordre neuf fait partir : rien
  assert.equal(approches(av([troupe(), dragon({ posture: 'en vol' })], [va])).length, 0);
  assert.equal(approches(av([troupe(), dragon()], [va, ordreInv('D', 'intimider', { lieu: { secteur: { id: 'a' } } })])).length, 0);
  // (3) même camp : rien
  assert.equal(approches(av([troupe(), dragon({ camp: 'noirs' })], [va])).length, 0);
  // (4) voisins immobiles, déjà à moins de 250 m : rien, même avec un ordre de tirer sur lui ; de plus loin, le tir demande l'approche
  assert.equal(approches(av([troupe({ secteur: 'c', x: 1850 }), dragon()], [ordreInv('T', 'tenir', { lieu: { secteur: { id: 'c' } } })])).length, 0);
  assert.equal(approches(av([troupe({ secteur: 'c', x: 1850 }), dragon()], [ordreInv('T', 'tirer-vue', { lieu: { secteur: { id: 'c' } }, cible: { id: 'D' } })])).length, 0);
  assert.equal(approches(av([troupe({ secteur: 'b', x: 1000 }), dragon()], [ordreInv('T', 'tirer-vue', { lieu: { secteur: { id: 'b' } }, cible: { id: 'D' } })])).length, 1);
  // passer à côté (destination au-delà des 250 m, autre cible) : rien ; une destination à 250 m du dragon : la question
  assert.equal(approches(av([troupe(), dragon({ secteur: 'b', x: 1000, y: 200 })], [va])).length, 0, 'elle passe à côté');
  assert.equal(approches(av([troupe(), dragon({ secteur: 'b', x: 1900, y: 0 })], [va])).length, 1, 'elle s\'arrête à 100 m de lui');
  // déjà à moins de 250 m quand sa marche vers lui commence : la question à la minute du départ, sans avancer
  const dep = av([troupe({ secteur: 'b', x: 1850 }), dragon()], [va]);
  assert.equal(approches(dep).length, 1); assert.equal(approches(dep)[0].minute, 0); assert.ok(approches(dep)[0].au_depart);
  assert.ok(!dep.evenements.some((e) => e.pion === 'T' && e.secteur === 'c'), 'elle n\'avance pas');
  const depTard = av([troupe({ secteur: 'b', x: 1850 }), dragon()], [{ ...va, depart: 20 }]);
  assert.equal(approches(depTard)[0].minute, 20, 'la minute où sa marche commence');
  // (5) à la reprise, la question déjà posée ne l'est plus : un seul arrêt pour ce couple dans le tour
  const tour = tourParEvenements({ verite: { pions: [troupe(), dragon()] }, carte: carteD, types, ordres: [va], horizon: 600, moment: { jour: 1, heure: 3 }, tour: 2 }, { suivi: false });
  assert.equal(tour.arrets.filter((a) => a.type === 'approche-dragon').length, 1);
  assert.equal(approches(av([troupe(), dragon()], [va], { dejaVu: () => true })).length, 0);
});
essai('1. sur l\'archive (tours 22 à 74) : l\'horloge n\'annonce plus de combats que l\'arbitre n\'en a lancés', async () => {
  const { tot, lignes } = await comparer(ARCHIVE);
  const n = lignes.length;
  assert.equal(n, 53);
  assert.ok(tot.av.n[0] > 5 * tot.reel[0], 'le premier pas annonçait bien plus de combats que le réel');
  assert.ok(tot.ap.n[0] <= tot.reel[0] && tot.df.n[0] <= tot.reel[0], `combats annoncés ${tot.ap.n[0]} et ${tot.df.n[0]} contre ${tot.reel[0]} réels`);
  assert.ok(tot.df.n[1] <= tot.reel[1] && tot.df.n[1] > tot.av.n[1], 'les tirs annoncés se rapprochent du réel sans le dépasser');
  for (const c of [0, 1]) for (const k of ['ap', 'df']) assert.ok(tot[k].ecart[c] < tot.av.ecart[c], `l'écart par tour (${k}, ${c ? 'tirs' : 'combats'}) doit baisser`);
  assert.ok(tot.df.toursJustes >= 40 && tot.av.toursJustes < 20);
  const h = tot.heures, l = (nom, k) => `${nom.padEnd(10)} ${String(tot[k].n[0]).padStart(3)} combats, ${String(tot[k].n[1]).padStart(2)} tirs ; par heure ${(tot[k].n[0] / h).toFixed(2)} et ${(tot[k].n[1] / h).toFixed(2)} ; écart moyen par tour ${(tot[k].ecart[0] / n).toFixed(2)} et ${(tot[k].ecart[1] / n).toFixed(2)} ; nombre de combats juste ${tot[k].toursJustes} tours sur ${n}`;
  notes.push(`Étape 1, ${n} tours, ${h} heures :\n    ${l('AVANT', 'av')}\n    ${l('APRÈS', 'ap')}\n    ${l('PAR DÉFAUT', 'df')}\n    RÉEL       ${String(tot.reel[0]).padStart(3)} combats, ${tot.reel[1]} tirs ; par heure ${(tot.reel[0] / h).toFixed(2)} et ${(tot.reel[1] / h).toFixed(2)}`);
});
essai('1. tout ticket dit qui le résout (moteur ou arbitre) et pourquoi ; rejouer deux fois donne la même chose', () => {
  const a = rejouerArchive(ARCHIVE, { de: 33, a: 40 }), b = rejouerArchive(ARCHIVE, { de: 33, a: 40 });
  assert.deepEqual(a.map((x) => x.r.tickets), b.map((x) => x.r.tickets));
  for (const x of a) for (const t of x.r.tickets) { assert.ok(['moteur', 'arbitre'].includes(t.par), `ticket sans « par » : ${JSON.stringify(t).slice(0, 120)}`); assert.ok(t.motifs?.length, 'ticket sans motif'); }
});

// ================================================================== 2. le combat par manches
const CAS = C.combatsDeLArchive(ARCHIVE, { de: 22 });
const veriteDe = (cas) => lire(cas.avant, 'etat', 'verite.json');

essai('2. les tables recopiées sont celles du moteur (outils/resoudre.mjs)', () => {
  const source = fs.readFileSync(path.join(PROJET, 'outils', 'resoudre.mjs'), 'utf8').replace(/\s+/g, '');
  for (const ligne of C.TABLE) { const texte = '[' + ligne.map(([a, d, e]) => `[${a},${d},'${e}']`).join(',') + ']'; assert.ok(source.includes(texte), `ligne de la table absente du moteur : ${texte}`); }
  for (const [k, v] of Object.entries(C.CAPACITE)) assert.ok(source.includes(`${k}:${v}`), `capacité ${k} : ${v} absente du moteur`);
  assert.ok(source.includes(`FACTEUR_PERTES=${C.FACTEUR_PERTES}`), 'facteur des pertes');
});
essai('2. sur les combats de l\'archive, mêmes engagés, même rapport, même modificateur, même colonne que le vrai outil', () => {
  assert.equal(CAS.length, 12);
  let faits = 0;
  for (const cas of CAS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'horloge-essai-'));
    try {
      fs.mkdirSync(path.join(tmp, 'etat')); fs.mkdirSync(path.join(tmp, 'mj'));
      fs.cpSync(path.join(PROJET, 'donnees'), path.join(tmp, 'donnees'), { recursive: true });
      fs.copyFileSync(path.join(cas.avant, 'etat', 'verite.json'), path.join(tmp, 'etat', 'verite.json'));
      fs.copyFileSync(path.join(cas.avant, 'partie.json'), path.join(tmp, 'partie.json'));
      const args = [];
      for (const [k, v] of Object.entries(cas.args)) { if (k === '_') continue; args.push('--' + k); if (k === 'barricade') args.push('origine'); else if (v !== true) args.push(v); }
      let sortie;
      try { sortie = execFileSync(process.execPath, [path.join(PROJET, 'outils', 'resoudre.mjs'), 'combat', ...args, '--essai'], { env: { ...process.env, WARGAME_RACINE: tmp }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
      catch (e) { notes.push(`  (tour ${cas.tour} : le vrai outil refuse ce combat sur cet instantané — ${String(e.stdout || e.message).trim().split('\n')[0].slice(0, 110)})`); continue; }
      const v = veriteDe(cas), k = C.calculer(types, cas.attaquants.map((id) => pion(v, id)), cas.defenseurs.map((id) => pion(v, id)), cas.entrees);
      const m = /engagés (\d+) contre (\d+) ; valeur (\d+) contre (\d+) ; rapport ([\d.]+)/.exec(sortie), mod = /modificateur total ([+-]?\d+)/.exec(sortie), col = /colonne ([\d:]+), total (-?\d+) → pertes (\d+) % \/ (\d+) % des engagés, effet (\S+)/.exec(sortie);
      assert.ok(m && mod, `sortie illisible (tour ${cas.tour}) :\n${sortie}`);
      assert.deepEqual([k.totA, k.totD, Math.round(k.valA), Math.round(k.valD)], m.slice(1, 5).map(Number), `tour ${cas.tour} : engagés et valeurs`);
      assert.equal(k.rapport.toFixed(2), Number(m[5]).toFixed(2), `tour ${cas.tour} : rapport`);
      assert.equal(k.mod, Number(mod[1]), `tour ${cas.tour} : modificateur\n${sortie}`);
      if (col) { assert.equal(C.COLONNES[k.colonne], col[1], `tour ${cas.tour} : colonne`); assert.deepEqual(C.lireTable(k.colonne, Number(col[2])), [Number(col[3]), Number(col[4]), col[5]], `tour ${cas.tour} : lecture de la table`); }
      faits++;
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  assert.ok(faits >= 9, `seulement ${faits} combats comparés au vrai outil`);
  notes.push(`Étape 2 : ${faits} combats de l'archive sur ${CAS.length} recalculés à l'identique du vrai outil (engagés, valeurs, rapport, modificateur, colonne, lecture de la table).`);
});
essai('2. la chance amincie : en quatre manches, un effet d\'heure arrive exactement aussi souvent qu\'en une heure', () => {
  for (const p of [0.02, 0.2, 0.5, 0.9]) assert.ok(Math.abs(1 - (1 - C.amincir(p) * p) ** 4 - p) < 1e-9);
  for (let col = 0; col < 6; col++) for (let mod = -4; mod <= 4; mod++) {
    const ch = C.chancesDesEffets(col, mod);
    assert.ok(Math.abs(Object.values(ch).reduce((a, b) => a + b, 0) - 1) < 1e-9);
    for (const effet of ['R', 'P', 'P+', 'E']) {
      const a = C.amincirLie(col, mod, effet);
      assert.ok(a >= 0 && a <= 1);
      if (!ch[effet]) continue;
      // la chance exacte, dé de l'heure par dé de l'heure
      const q = [1, 2, 3, 4, 5, 6].map((h) => [1, 2, 3, 4, 5, 6].filter((m) => C.TABLE[C.ligneTable(h + m + mod)][col][2] === effet).length / 6);
      const auMoinsUne = q.reduce((s, x) => s + (1 - (1 - a * x) ** 4), 0) / 6;
      assert.ok(Math.abs(auMoinsUne - ch[effet]) < 1e-6, `colonne ${col}, mod ${mod}, ${effet} : ${auMoinsUne} contre ${ch[effet]}`);
    }
  }
});
essai('2. le hasard est attaché à l\'événement : même combat, mêmes manches, quel que soit l\'ordre du calcul', () => {
  const cas = CAS.find((c) => c.tour === 39), jouer = (id) => { const v = copie(veriteDe(cas)); const c = C.ouvrirCombat({ id, secteur: cas.secteur, attaquants: cas.attaquants, defenseurs: cas.defenseurs, entrees: cas.entrees, camp: 'verts' }); const r = []; for (let i = 0; i < 8 && !c.fini; i++) r.push(C.manche(v, types, c)); return { r: r.map((x) => [x.effet, x.total, x.pertesA, x.pertesD]), c, v }; };
  const a = jouer('t39|bout de mur'), autre = jouer('t40|autre combat'), b = jouer('t39|bout de mur');
  assert.deepEqual(a.r, b.r);
  assert.notDeepEqual(a.r, autre.r);
  assert.equal(a.c.manches, a.r.length);
  for (const id of [...cas.attaquants, ...cas.defenseurs]) assert.ok(pion(a.v, id).effectif <= pion(veriteDe(cas), id).effectif);
});
essai('2. quatre manches valent une heure : pertes moyennes et issues, sur les 12 combats de l\'archive', () => {
  const N = 3000, lignes = [];
  for (const cas of CAS) {
    const verite = veriteDe(cas);
    const r = C.simuler({ verite, types, attaquants: cas.attaquants, defenseurs: cas.defenseurs, entrees: cas.entrees, essais: N, heures: 1, nom: `essai-t${cas.tour}` });
    const tol = (x) => Math.max(1.5, 0.06 * x);
    assert.ok(Math.abs(r.bloc.pertesAtt - r.manches.pertesAtt) <= tol(r.bloc.pertesAtt), `tour ${cas.tour} : pertes de l'assaillant ${r.bloc.pertesAtt.toFixed(1)} en bloc, ${r.manches.pertesAtt.toFixed(1)} par manches`);
    assert.ok(Math.abs(r.bloc.pertesDef - r.manches.pertesDef) <= tol(r.bloc.pertesDef), `tour ${cas.tour} : pertes du défenseur ${r.bloc.pertesDef.toFixed(1)} en bloc, ${r.manches.pertesDef.toFixed(1)} par manches`);
    // six points : par manches, le test de moral d'un repoussé tombe plus tôt dans l'heure, avant que toutes les pertes de l'heure soient comptées
    assert.ok(Math.abs(r.bloc.attRompu - r.manches.attRompu) <= 0.06, `tour ${cas.tour} : assaillant rompu ${r.bloc.attRompu} contre ${r.manches.attRompu}`);
    assert.ok(Math.abs(r.bloc.deroute - r.manches.deroute) <= 0.02, `tour ${cas.tour} : défenseur en déroute`);
    assert.ok(Math.abs(r.bloc.crans - r.manches.crans) <= 0.12, `tour ${cas.tour} : crans ${r.bloc.crans.toFixed(2)} contre ${r.manches.crans.toFixed(2)}`);
    lignes.push(`    tour ${cas.tour} ${String(cas.lieu).slice(0, 34).padEnd(34)} pertes att. ${r.bloc.pertesAtt.toFixed(1).padStart(5)} / ${r.manches.pertesAtt.toFixed(1).padStart(5)}   déf. ${r.bloc.pertesDef.toFixed(1).padStart(5)} / ${r.manches.pertesDef.toFixed(1).padStart(5)}   assaillant rompu ${(100 * r.bloc.attRompu).toFixed(0).padStart(2)} % / ${(100 * r.manches.attRompu).toFixed(0).padStart(2)} %   crans ${r.bloc.crans.toFixed(2)} / ${r.manches.crans.toFixed(2)}`);
  }
  notes.push(`Étape 2, une heure en un bloc (le moteur) / quatre manches, ${N} essais par cas :\n${lignes.join('\n')}`);
});
essai('2. les entrées par défaut : le passage vient de la carte, l\'escalade exige des échelles, rien de jugé n\'est mis d\'office', () => {
  let memes = 0;
  for (const cas of CAS) {
    const d = C.entreesParDefaut({ verite: veriteDe(cas), carte, types, attaquants: cas.attaquants, defenseurs: cas.defenseurs, secteur: cas.secteur });
    assert.ok(d.passage in C.CAPACITE || d.passage === 'escalade');
    assert.ok(!d.chefAtt && !d.chefDef && !d.flanc, 'chef à l\'avant et flanc sont des jugements');
    if (d.passage === cas.entrees.passage) memes++;
  }
  assert.ok(memes >= 9, `le passage par défaut est celui de l'arbitre dans ${memes} cas sur ${CAS.length}`);
  const v = veriteDe(CAS[0]), lien = { par: 'porte', monte: 30 };
  const d = C.entreesParDefaut({ verite: v, carte, types, attaquants: CAS[0].attaquants, defenseurs: CAS[0].defenseurs, secteur: 'donjon-rouge', lien });
  assert.equal(d.passage, 'porte'); assert.equal(d.montee, true);
  const sans = copie(v); for (const id of CAS[0].attaquants) pion(sans, id).equipements = [];
  assert.notEqual(C.entreesParDefaut({ verite: sans, carte, types, attaquants: CAS[0].attaquants, defenseurs: CAS[0].defenseurs, secteur: 'donjon-rouge', verbe: 'assaillir-rempart' }).passage, 'escalade');
  assert.deepEqual(C.horsOrdinaire({ verite: veriteDe(CAS.find((c) => c.tour === 37)), types, ...CAS.find((c) => c.tour === 37) }), ['la foule se bat']);
  notes.push(`Étape 2 : le passage par défaut est celui que l'arbitre a choisi dans ${memes} combats sur ${CAS.length}.`);
});

// ================================================================== 3. les tickets
const EXEMPLES = T.exemplesDeLArchive(ARCHIVE);
const dossierTmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'horloge-tickets-'));

essai('3. trois tickets réels de l\'archive, de trois types, complets', () => {
  assert.deepEqual(EXEMPLES.map((e) => e.ticket.type), ['interpretation', 'entrees-combat', 'personne']);
  for (const { ticket: t, verite } of EXEMPLES) {
    for (const k of ['id', 'type', 'minute', 'echeance', 'question', 'dossier', 'perimetre', 'reponses', 'defaut', 'graine']) assert.ok(t[k] !== undefined, `${t.id} : « ${k} » manque`);
    assert.ok(t.echeance > t.minute && t.perimetre.pions.length && t.perimetre.secteurs.length);
    assert.equal(t.dossier.troupes.length, t.perimetre.pions.length);
    assert.deepEqual(T.controler(verite, t, t.defaut).refus, [], 'la règle par défaut est toujours une réponse valide');
    assert.ok(!JSON.stringify(t).includes('connu_des_'), 'le dossier ne recopie que les champs utiles');
  }
  assert.equal(EXEMPLES[0].ticket.dossier.ordre.verbe.startsWith('Reprendre le bout de courtine'), true);
  assert.equal(EXEMPLES[1].ticket.dossier.raisons[0], 'la foule se bat');
});
essai('3. un fichier par ticket ; une troupe n\'attend jamais deux réponses ; pas deux fois le même ticket', () => {
  const d = dossierTmp();
  try {
    for (const { ticket } of EXEMPLES.slice(0, 2)) T.ecrireTicket(d, ticket);
    assert.deepEqual(fs.readdirSync(d).sort(), EXEMPLES.slice(0, 2).map((e) => e.ticket.id + '.json').sort());
    assert.throws(() => T.ecrireTicket(d, EXEMPLES[0].ticket), /existe déjà/);
    assert.throws(() => T.ecrireTicket(d, { ...EXEMPLES[0].ticket, id: 'autre' }), /attend déjà la réponse/);
    assert.equal(T.ticketsOuverts(d).length, 2);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
essai('3. une réponse dans le périmètre est appliquée, sur une copie ; la vérité reçue n\'est pas touchée', () => {
  const { ticket, verite } = EXEMPLES[0], avant = JSON.stringify(verite);
  const r = T.appliquerReponse(verite, ticket, { ticket: ticket.id, par: 'arbitre', intention: { verbe: 'contre-attaquer', cible: 'n-armes-2', secteur: 'donjon-rouge', quand: 'attendre' }, recit: 'Les Hightower attendent la fin du tir.' });
  assert.equal(r.ok, true); assert.equal(r.decision.intention.verbe, 'contre-attaquer');
  assert.equal(JSON.stringify(verite), avant);
  const { ticket: tc, verite: vc } = EXEMPLES[1];
  const rc = T.appliquerReponse(vc, tc, { ticket: tc.id, entrees: { passage: 'rue', mod: -1, raison_mod: 'foule sans armes' } });
  assert.equal(rc.ok, true); assert.equal(rc.decision.entrees.mod, -1);
  assert.equal(T.appliquerReponse(vc, tc, { ticket: tc.id, pas_de_combat: true, recit: 'La foule reflue.' }).ok, true);
});
essai('3. toute écriture hors périmètre est refusée, et rien n\'est écrit', () => {
  const { ticket: t, verite } = EXEMPLES[2], avant = JSON.stringify(verite);
  const refuse = (reponse, motif) => { const r = T.appliquerReponse(verite, t, { ticket: t.id, choix: t.defaut.choix, ...reponse }); assert.equal(r.ok, false, JSON.stringify(reponse)); assert.match(r.refus.join(' | '), motif); assert.equal(r.verite, verite); };
  refuse({ ecritures: [{ pion: 'v-donjon', champ: 'posture', valeur: 'aux créneaux' }] }, /hors périmètre : la troupe v-donjon/);
  refuse({ ecritures: [{ secteur: 'donjon-rouge', champ: 'colere', valeur: 3 }] }, /n'écrit pas « colere »/);
  refuse({ ecritures: [{ pion: 'p-otto', champ: 'effectif', valeur: 0 }] }, /n'écrit pas « effectif »/);
  refuse({ ecritures: [{ pion: 'p-otto', champ: 'secteur', valeur: 'porte-dragons' }] }, /ne peut être envoyé/);
  refuse({ choix: 'se rend avec tout le château' }, /choix inconnu/);
  refuse({ treve: { jusqu_a: 'l\'aube' } }, /clé « treve » non permise/);
  refuse({ ticket: 'un-autre' }, /pas «/);
  // une bonne écriture mêlée à une mauvaise : rien ne passe
  refuse({ ecritures: [{ pion: 'p-otto', champ: 'posture', valeur: 'sur la courtine sud' }, { pion: 'syrax', champ: 'posture', valeur: 'posée' }] }, /syrax/);
  assert.equal(JSON.stringify(verite), avant);
  const ok = T.appliquerReponse(verite, t, { ticket: t.id, choix: t.defaut.choix, ecritures: [{ pion: 'p-otto', champ: 'posture', valeur: 'sur la courtine sud' }] });
  assert.equal(ok.ok, true); assert.equal(pion(ok.verite, 'p-otto').posture, 'sur la courtine sud'); assert.equal(ok.journal.length, 1);
});
essai('3. combat : passage inconnu, escalade sans échelles, modificateur hors bornes ou sans raison sont refusés', () => {
  const { ticket: t, verite } = EXEMPLES[1], r = (entrees) => T.appliquerReponse(verite, t, { ticket: t.id, entrees });
  assert.match(r({ passage: 'tunnel' }).refus.join(), /passage inconnu/);
  assert.match(r({ passage: 'escalade' }).refus.join(), /échelles/);
  assert.match(r({ passage: 'rue', mod: -5, raison_mod: 'x' }).refus.join(), /hors bornes/);
  assert.match(r({ passage: 'rue', mod: 1 }).refus.join(), /se justifie/);
  assert.match(r({ passage: 'rue', surprise_totale: true }).refus.join(), /entrée de combat inconnue/);
});
essai('3. atout et cas bizarre : écritures bornées (pas de renfort, un cinquième de pertes au plus, un cran par quartier)', () => {
  const verite = veriteDe(CAS[0]), a = pion(verite, CAS[0].attaquants[0]);
  const t = T.ticketAtout({ id: 'atout-essai', minute: 30, verite, carte, types, pions: [a.id], secteurs: [a.secteur], question: 'La ruse des tonneaux réussit-elle ?' });
  assert.equal(t.defaut.verdict, 'echoue');
  const r = (ecritures, verdict = 'reussit') => T.appliquerReponse(verite, t, { ticket: t.id, verdict, ecritures });
  assert.equal(r([{ pion: a.id, champ: 'effectif', valeur: a.effectif - 10 }, { secteur: a.secteur, champ: 'colere', valeur: (verite.secteurs?.[a.secteur]?.colere ?? 0) + 1 }]).ok, true);
  assert.match(r([{ pion: a.id, champ: 'effectif', valeur: a.effectif + 50 }]).refus.join(), /pas de renfort/);
  assert.match(r([{ pion: a.id, champ: 'effectif', valeur: Math.floor(a.effectif / 2) }]).refus.join(), /20 % de pertes au plus/);
  assert.match(r([{ secteur: a.secteur, champ: 'feu', valeur: 5 }]).refus.join(), /un cran d'écart/);
  assert.match(r([], 'triomphe').refus.join(), /verdict inconnu/);
  const b = T.ticketBizarre({ id: 'bizarre-essai', minute: 30, verite, carte, types, pions: [a.id], secteurs: [a.secteur], question: 'Un pont s\'effondre sous la colonne.' });
  assert.deepEqual(b.defaut.ecritures, []);
  const rec = T.ticketRecit({ id: 'recit-essai', minute: 30, verite, carte, types, pions: [a.id], secteurs: [a.secteur], faits: ['Les échelles sont rejetées.', 'Quarante hommes tombent.'] });
  assert.match(T.appliquerReponse(verite, rec, { ticket: rec.id, recit: 'x', ecritures: [{ pion: a.id, champ: 'moral', valeur: 3 }] }).refus.join(), /non permise/);
  assert.match(T.appliquerReponse(verite, rec, { ticket: rec.id, recit: 'x'.repeat(T.RECIT_MAX + 1) }).refus.join(), /caractères au plus/);
});
essai('3. la suite d\'un combat : un ticket né du combat par manches, sa règle par défaut, un repli hors du périmètre refusé', () => {
  const cas = CAS.find((c) => c.tour === 37), verite = copie(veriteDe(cas));
  const c = C.ouvrirCombat({ id: 't37|quartier de la mer', secteur: cas.secteur, attaquants: cas.attaquants, defenseurs: cas.defenseurs, entrees: cas.entrees, camp: 'peuple' });
  for (let i = 0; i < 24 && !c.fini; i++) C.manche(verite, types, c);
  assert.ok(c.fini, 'le combat de la foule finit en six heures au plus');
  const t = T.ticketSuite({ id: 'suite-essai', minute: c.manches * 15, verite, carte, types, combat: c });
  assert.equal(t.defaut.suites.length, cas.attaquants.length + cas.defenseurs.length);
  const moi = cas.attaquants[0];
  assert.equal(T.appliquerReponse(verite, t, { ticket: t.id, suites: t.defaut.suites, ecritures: [{ pion: moi, champ: 'secteur', valeur: t.perimetre.sorties[0] }] }).ok, true);
  assert.match(T.appliquerReponse(verite, t, { ticket: t.id, suites: t.defaut.suites, ecritures: [{ pion: moi, champ: 'secteur', valeur: 'nulle-part' }] }).refus.join(), /ne peut être envoyé/);
  assert.match(T.appliquerReponse(verite, t, { ticket: t.id, suites: [{ pion: moi, choix: 'massacrer' }] }).refus.join(), /suite inconnue/);
  assert.match(T.appliquerReponse(verite, t, { ticket: t.id, suites: t.defaut.suites, ecritures: [{ pion: moi, champ: 'effectif', valeur: 1 }] }).refus.join(), /n'écrit pas « effectif »/);
});
essai('3. à l\'échéance, la règle par défaut s\'applique seule ; une réponse refusée laisse le ticket ouvert', () => {
  const d = dossierTmp();
  try {
    const { ticket, verite } = EXEMPLES[2];
    T.ecrireTicket(d, ticket);
    assert.equal(T.ticketsEchus(d, ticket.echeance - 1).length, 0);
    assert.equal(T.repondre(d, ticket.id, { ticket: ticket.id, choix: 'n\'importe quoi' }, verite).ok, false);
    assert.equal(T.ticketsOuverts(d).length, 1, 'refusée : toujours ouvert');
    const r = T.appliquerEchus(d, ticket.echeance, verite);
    assert.equal(r.faits.length, 1); assert.equal(r.faits[0].ok, true); assert.equal(r.faits[0].decision.choix, ticket.defaut.choix); assert.equal(r.faits[0].decision.par, 'règle par défaut');
    assert.equal(T.ticketsOuverts(d).length, 0);
    assert.ok(fs.existsSync(path.join(d, ticket.id + '.reponse.json')));
    assert.match(T.repondre(d, ticket.id, ticket.defaut, verite).refus.join(), /a déjà sa réponse/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

let rates = 0;
for (const [nom, f] of essais) {
  try { await f(); console.log(`  ok   ${nom}`); } catch (e) { rates++; console.log(`  RATÉ ${nom}\n       ${String(e.message).split('\n').join('\n       ')}`); }
}
for (const n of notes) console.log(n);
console.log(rates ? `${rates} essai(s) raté(s) sur ${essais.length}` : `${essais.length} essais réussis`);
process.exitCode = rates ? 1 : 0;
