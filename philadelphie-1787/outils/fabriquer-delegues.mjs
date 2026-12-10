// Fabrique donnees/delegues.json : les 55 délégués de la Convention de Philadelphie, avec leurs positions chiffrées
// sur les six questions du prototype.
//
//   node outils/fabriquer-delegues.mjs
//
// ATTENTION : ces fiches sont écrites DE MÉMOIRE. Les noms et les États sont sûrs ; les positions chiffrées sont une
// lecture approximative de ce que chacun a défendu, et les portraits sont des résumés. À vérifier sur les notes de
// Madison avant de s'y fier.
//
// Pour chaque question, deux nombres de 0 à 1 :
//   ideal   où il se place sur l'axe de la question (voir donnees/questions.json)
//   ferme   à quel point il y tient : 0 il suit le vent, 1 rien ne le fera bouger
// Ordre des colonnes : chambres, basse, senat, senateurs, executif, esclaves.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { alea } from './alea.mjs';

const ICI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const Q = ['chambres', 'basse', 'senat', 'senateurs', 'executif', 'esclaves'];
const C = { c: 'chambres', b: 'basse', s: 'senat', n: 'senateurs', x: 'executif', e: 'esclaves' };

const ETATS = [
  { id: 'nh', nom: 'New Hampshire', bloc: 'petits', i: [1, 0.5, 0.2, 0.2, 0.6, 0.2], f: [0.4, 0.5, 0.6, 0.5, 0.3, 0.4], instructions: '' },
  { id: 'ma', nom: 'Massachusetts', bloc: 'grands', i: [1, 1, 0.8, 0.4, 0.7, 0.2], f: [0.5, 0.8, 0.5, 0.4, 0.4, 0.5], instructions: '' },
  { id: 'ct', nom: 'Connecticut', bloc: 'petits', i: [1, 0.7, 0, 0, 0.3, 0.4], f: [0.4, 0.4, 0.9, 0.7, 0.4, 0.3], instructions: '' },
  { id: 'ny', nom: 'New York', bloc: 'petits', i: [0.4, 0.15, 0, 0, 0.3, 0.3], f: [0.5, 0.8, 0.9, 0.7, 0.5, 0.3], instructions: "L'assemblée de New York n'a autorisé qu'une révision des Articles de la Confédération." },
  { id: 'nj', nom: 'New Jersey', bloc: 'petits', i: [0.25, 0.15, 0, 0, 0.1, 0.2], f: [0.5, 0.8, 1, 0.8, 0.6, 0.4], instructions: '' },
  { id: 'pa', nom: 'Pennsylvanie', bloc: 'grands', i: [1, 1, 1, 0.8, 0.9, 0.25], f: [0.6, 0.9, 0.7, 0.4, 0.5, 0.5], instructions: '' },
  { id: 'de', nom: 'Delaware', bloc: 'petits', i: [0.8, 0.25, 0, 0, 0.5, 0.3], f: [0.3, 0.8, 1, 0.8, 0.3, 0.3], instructions: "L'assemblée du Delaware interdit à ses délégués de consentir à ce que l'État perde sa voix égale." },
  { id: 'md', nom: 'Maryland', bloc: 'petits', i: [0.7, 0.4, 0.15, 0.1, 0.5, 0.6], f: [0.3, 0.6, 0.8, 0.6, 0.3, 0.4], instructions: '' },
  { id: 'va', nom: 'Virginie', bloc: 'virginie', i: [1, 1, 1, 0.6, 0.7, 0.75], f: [0.6, 0.9, 0.8, 0.4, 0.4, 0.5], instructions: '' },
  { id: 'nc', nom: 'Caroline du Nord', bloc: 'sud', i: [1, 0.95, 0.7, 0.3, 0.6, 0.8], f: [0.4, 0.7, 0.4, 0.4, 0.3, 0.7], instructions: '' },
  { id: 'sc', nom: 'Caroline du Sud', bloc: 'sud', i: [1, 0.95, 0.8, 0.2, 0.9, 1], f: [0.4, 0.7, 0.5, 0.5, 0.5, 1], instructions: '' },
  { id: 'ga', nom: 'Géorgie', bloc: 'sud', i: [1, 0.9, 0.7, 0.3, 0.7, 1], f: [0.4, 0.7, 0.4, 0.4, 0.3, 0.9], instructions: '' },
];

// [id, nom, État, { prestige, tenor, suit, absent, joueur, i: {…}, f: {…}, portrait }]
const D = [
  ['langdon', 'John Langdon', 'nh', { absent: true }],
  ['gilman', 'Nicholas Gilman', 'nh', { absent: true }],

  ['gerry', 'Elbridge Gerry', 'ma', { prestige: 0.6, tenor: true, i: { s: 0.5, n: 0, x: 0.6, e: 0.1 }, f: { s: 0.4 },
    portrait: "Négociant de Marblehead, signataire de la Déclaration d'indépendance. Se méfie du peuple autant que du pouvoir, ombrageux, pointilleux, capable de changer d'avis en séance. Ne veut pas que les esclaves du Sud pèsent dans la représentation." }],
  ['gorham', 'Nathaniel Gorham', 'ma', { prestige: 0.5, suit: 'king' }],
  ['king', 'Rufus King', 'ma', { prestige: 0.6, tenor: true, i: { s: 0.95, e: 0.25 }, f: { s: 0.7 },
    portrait: "Jeune avocat, l'un des meilleurs orateurs de la salle. Nationaliste convaincu, tient à la représentation selon la population dans les deux chambres. Hostile à compter les esclaves." }],
  ['strong', 'Caleb Strong', 'ma', { prestige: 0.3, suit: 'gerry', i: { s: 0.45 }, f: { s: 0.3 } }],

  ['sherman', 'Roger Sherman', 'ct', { prestige: 0.75, tenor: true,
    portrait: "Ancien cordonnier devenu juge, soixante-six ans. Parle peu, gauchement, et gagne souvent. Têtu sur un point : les États doivent garder une voix égale quelque part. Propose depuis le début la population en bas, l'égalité en haut." }],
  ['ellsworth', 'Oliver Ellsworth', 'ct', { prestige: 0.6, tenor: true,
    portrait: "Juge du Connecticut, logicien sec. Défend avec Sherman un gouvernement « en partie national, en partie fédéral »." }],
  ['johnson', 'William Samuel Johnson', 'ct', { prestige: 0.5, suit: 'sherman', f: { s: 0.7 } }],

  ['hamilton', 'Alexander Hamilton', 'ny', { prestige: 0.6, tenor: true, i: { c: 1, b: 1, s: 1, n: 0.7, x: 1, e: 0.3 }, f: { b: 0.8, s: 0.6, n: 0.3, x: 0.9 },
    portrait: "Trente ans, brillant, impatient. Admire la constitution anglaise et voudrait un exécutif fort, à vie s'il le pouvait. Seul de son avis dans sa délégation, que ses deux collègues mettent en minorité à chaque vote." }],
  ['yates', 'Robert Yates', 'ny', { prestige: 0.4 }],
  ['lansing', 'John Lansing', 'ny', { prestige: 0.4 }],

  ['paterson', 'William Paterson', 'nj', { prestige: 0.65, tenor: true,
    portrait: "Petit homme tenace, avocat des petits États. Soutient que la Convention n'a aucun mandat pour créer un gouvernement national et que le New Jersey ne s'y fera jamais engloutir." }],
  ['brearley', 'David Brearley', 'nj', { prestige: 0.4, suit: 'paterson' }],
  ['livingston', 'William Livingston', 'nj', { prestige: 0.45, suit: 'paterson', i: { b: 0.3 }, f: { b: 0.5 } }],
  ['dayton', 'Jonathan Dayton', 'nj', { prestige: 0.3, suit: 'paterson' }],
  ['houston', 'William Churchill Houston', 'nj', { prestige: 0.2, suit: 'paterson' }],

  ['franklin', 'Benjamin Franklin', 'pa', { prestige: 0.9, tenor: true, i: { c: 0.2, s: 0.7, x: 0.3 }, f: { c: 0.3, s: 0.3, x: 0.3, b: 0.6 },
    portrait: "Quatre-vingt-un ans, porté à la séance en chaise. Plaisante, raconte des histoires, fait lire ses discours par un collègue. Préfère une seule chambre et un exécutif à plusieurs têtes, mais cherche avant tout l'accommodement." }],
  ['wilson', 'James Wilson', 'pa', { prestige: 0.8, tenor: true, i: { n: 1, x: 1, s: 1 }, f: { s: 0.9, n: 0.6, x: 0.7 },
    portrait: "Juriste écossais, le plus savant de la salle avec Madison et le plus démocrate : tout pouvoir doit venir directement du peuple, y compris le Sénat et l'exécutif. Intraitable sur la représentation selon la population." }],
  ['gmorris', 'Gouverneur Morris', 'pa', { prestige: 0.7, tenor: true, i: { e: 0, s: 1 }, f: { e: 0.8, s: 0.6 },
    portrait: "Grand, une jambe de bois, de la verve. Aristocrate de tempérament, nationaliste, et l'adversaire le plus violent de l'esclavage dans la salle." }],
  ['rmorris', 'Robert Morris', 'pa', { prestige: 0.5, suit: 'wilson' }],
  ['clymer', 'George Clymer', 'pa', { prestige: 0.3, suit: 'wilson' }],
  ['fitzsimons', 'Thomas Fitzsimons', 'pa', { prestige: 0.3, suit: 'wilson' }],
  ['ingersoll', 'Jared Ingersoll', 'pa', { prestige: 0.3, suit: 'wilson' }],
  ['mifflin', 'Thomas Mifflin', 'pa', { prestige: 0.3, suit: 'wilson' }],

  ['dickinson', 'John Dickinson', 'de', { prestige: 0.7, tenor: true, i: { c: 1, b: 0.7 }, f: { b: 0.4 },
    portrait: "Vieil homme prudent et respecté, auteur des premiers Articles de la Confédération. Accepte la population pour une chambre à condition que l'autre appartienne aux États à voix égale ; là-dessus il ne cédera pas." }],
  ['read', 'George Read', 'de', { prestige: 0.5, suit: 'dickinson', i: { b: 0.6, x: 0.8 }, f: { b: 0.5 } }],
  ['bedford', 'Gunning Bedford', 'de', { prestige: 0.4, f: { b: 0.9 } }],
  ['bassett', 'Richard Bassett', 'de', { prestige: 0.2, suit: 'dickinson' }],
  ['broom', 'Jacob Broom', 'de', { prestige: 0.2, suit: 'dickinson' }],

  ['lmartin', 'Luther Martin', 'md', { prestige: 0.5, tenor: true, i: { c: 0.3, b: 0.05, s: 0, n: 0, x: 0.2, e: 0.2 }, f: { b: 0.9, s: 1, n: 0.8 },
    portrait: "Procureur général du Maryland, prolixe, débraillé, souvent pris de boisson. Peut parler trois heures contre le plan de la Virginie. Défenseur acharné de la souveraineté des États." }],
  ['jenifer', 'Daniel of St. Thomas Jenifer', 'md', { prestige: 0.4, i: { b: 0.8, s: 0.5 }, f: { b: 0.4, s: 0.3 } }],
  ['mchenry', 'James McHenry', 'md', { prestige: 0.3, i: { b: 0.5, s: 0.3 }, f: { b: 0.3, s: 0.4 } }],
  ['carroll', 'Daniel Carroll', 'md', { absent: true }],
  ['mercer', 'John Francis Mercer', 'md', { absent: true }],

  ['madison', 'James Madison', 'va', { prestige: 0.8, tenor: true, joueur: true,
    portrait: "Vous. Trente-six ans, petit, la voix faible, arrivé le premier à Philadelphie avec un plan en poche. Vous prenez des notes sur tout ce qui se dit." }],
  ['washington', 'George Washington', 'va', { prestige: 0.95, tenor: true, suit: 'madison', f: { s: 0.6, b: 0.7 },
    portrait: "Le général préside la Convention. Il ne prend pas la parole dans les débats, mais il vote avec sa délégation, et chacun regarde son visage." }],
  ['randolph', 'Edmund Randolph', 'va', { prestige: 0.7, tenor: true, suit: 'madison', i: { x: 0, s: 0.8 }, f: { x: 0.8, s: 0.5 },
    portrait: "Gouverneur de Virginie, trente-trois ans, belle prestance. C'est lui qui a présenté le plan, mais il hésite facilement. Un seul homme à la tête de l'exécutif lui paraît « le germe de la monarchie »." }],
  ['mason', 'George Mason', 'va', { prestige: 0.7, tenor: true, suit: 'madison', i: { x: 0.2, n: 0.5, e: 0.5, s: 0.7 }, f: { x: 0.6, s: 0.4 },
    portrait: "Planteur, auteur de la Déclaration des droits de Virginie. Républicain soupçonneux : veut un gouvernement plus fort mais redoute tout ce qui ressemble à une couronne ou à une aristocratie." }],
  ['wythe', 'George Wythe', 'va', { prestige: 0.5, suit: 'madison' }],
  ['blair', 'John Blair', 'va', { prestige: 0.3, suit: 'madison' }],
  ['mcclurg', 'James McClurg', 'va', { prestige: 0.3, suit: 'madison', i: { x: 1 } }],

  ['williamson', 'Hugh Williamson', 'nc', { prestige: 0.55, tenor: true, i: { s: 0.6 }, f: { s: 0.3 },
    portrait: "Médecin et savant, pragmatique. Vote avec les grands États parce que la Caroline du Nord compte grandir, mais ne mourra pas pour le Sénat." }],
  ['davie', 'William Richardson Davie', 'nc', { prestige: 0.4, suit: 'williamson', i: { s: 0.45 }, f: { s: 0.3 } }],
  ['amartin', 'Alexander Martin', 'nc', { prestige: 0.3, suit: 'williamson' }],
  ['spaight', 'Richard Dobbs Spaight', 'nc', { prestige: 0.3, suit: 'williamson', i: { s: 0.8 } }],
  ['blount', 'William Blount', 'nc', { prestige: 0.3, suit: 'williamson' }],

  ['rutledge', 'John Rutledge', 'sc', { prestige: 0.7, tenor: true,
    portrait: "Ancien gouverneur, surnommé le dictateur à Charleston. Veut que la richesse compte autant que les hommes dans la représentation. Sur les esclaves il ne discute pas : sans eux dans le calcul, la Caroline du Sud s'en va." }],
  ['cpinckney', 'Charles Pinckney', 'sc', { prestige: 0.5, tenor: true, i: { x: 1 },
    portrait: "Vingt-neuf ans, vaniteux, arrivé avec son propre plan de constitution que personne n'a discuté. Nationaliste, et planteur avant tout." }],
  ['ccpinckney', 'Charles Cotesworth Pinckney', 'sc', { prestige: 0.6, suit: 'rutledge' }],
  ['butler', 'Pierce Butler', 'sc', { prestige: 0.5, suit: 'rutledge' }],

  ['baldwin', 'Abraham Baldwin', 'ga', { prestige: 0.5, tenor: true, i: { s: 0.25 }, f: { s: 0.4 },
    portrait: "Né et élevé au Connecticut, ancien de Yale, installé en Géorgie. Vote avec le Sud, mais reste proche de Sherman et ne veut pas voir les petits États quitter la salle." }],
  ['few', 'William Few', 'ga', { prestige: 0.3, suit: 'baldwin', i: { s: 0.5 }, f: { s: 0.3 } }],
  ['houstoun', 'William Houstoun', 'ga', { prestige: 0.3, i: { s: 0.85 } }],
  ['pierce', 'William Pierce', 'ga', { prestige: 0.3, i: { s: 0.8 } }],
];

const borne = (x) => Math.max(0, Math.min(1, Math.round(x * 100) / 100));
const delegues = D.map(([id, nom, etat, o]) => {
  const E = ETATS.find((e) => e.id === etat), h = alea('fiche:' + id);
  const ideal = {}, ferme = {};
  Q.forEach((q, k) => {
    const propre = Object.entries(o.i || {}).find(([c]) => C[c] === q), propreF = Object.entries(o.f || {}).find(([c]) => C[c] === q);
    // un écart léger et stable d'un homme à l'autre, sauf pour ce qui est écrit à la main
    ideal[q] = borne(propre ? propre[1] : E.i[k] + (o.tenor ? 0 : (h() - 0.5) * 0.16));
    ferme[q] = borne(propreF ? propreF[1] : E.f[k] + (o.tenor ? 0 : (h() - 0.5) * 0.1));
  });
  return { id, nom, etat, prestige: o.prestige ?? 0.3, tenor: !!o.tenor, joueur: !!o.joueur, suit: o.suit || null, absent: !!o.absent, portrait: o.portrait || '', ideal, ferme };
});

const sortie = {
  _lisez_moi: [
    'Les 55 délégués de la Convention de Philadelphie. Engendré par outils/fabriquer-delegues.mjs : ne pas modifier à la main, corriger le script et le relancer.',
    'Fiches écrites de mémoire : positions chiffrées approximatives, à vérifier sur les notes de Madison.',
    '`absent` : pas à Philadelphie pendant les six semaines du prototype (le New Hampshire arrive fin juillet).',
  ],
  etats: ETATS.map(({ id, nom, bloc, instructions }) => ({ id, nom, bloc, instructions })),
  delegues,
};
fs.mkdirSync(path.join(ICI, 'donnees'), { recursive: true });
fs.writeFileSync(path.join(ICI, 'donnees', 'delegues.json'), JSON.stringify(sortie, null, 1) + '\n');
console.log(`${delegues.length} délégués, dont ${delegues.filter((d) => !d.absent).length} présents et ${delegues.filter((d) => d.tenor).length} ténors.`);
