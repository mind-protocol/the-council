// Le roster élargi de la seconde partie.
//
//   node outils/roster-v2.mjs
//
// Écrit donnees/types-pions.json (les types de la première partie, gardés dans archives/types-pions-v1.json, repris
// tels quels, plus les nouveaux) et mise-en-place/catalogue.json (le barème de la première partie, gardé dans
// archives/catalogue-v1.json, plus budgets, rôles et dragons de chaque camp). On règle ICI, puis on relance.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const abs = (...p) => path.join(RACINE, ...p);
const lire = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));

const v1 = lire('archives/types-pions-v1.json');
const cat1 = lire('archives/catalogue-v1.json');

// Le prix de base d'une troupe, formule du catalogue : effectif/100 × (mêlée + tir/2 + qualité)/2, 1 au moins.
const base = (t, effectif) => Math.max(1, Math.round((effectif / 100) * (t.melee + (t.tir?.force || 0) / 2 + t.qualite) / 2));
const LES_DEUX = ['noirs', 'verts'];

// ---------------------------------------------------------------- les types existants
// Rien n'est changé à leurs chiffres ; on leur ajoute seulement de quoi les acheter : effectif type, prix, camps.
const EXISTANTS = {
  troupes: {
    'chevaliers': { effectif_type: 200, camps: ['noirs'], monte: true },
    'eclaireurs': { effectif_type: 60, camps: LES_DEUX, monte: true },
    'hommes-d-armes': { effectif_type: 400, camps: LES_DEUX },
    'archers': { effectif_type: 300, camps: LES_DEUX },
    'levees': { effectif_type: 450, camps: LES_DEUX },
    'marins-armes': { effectif_type: 300, camps: ['noirs'] },
    'manteaux-d-or': { effectif_type: 300, camps: ['verts'] },
    'garde-de-maison': { effectif_type: 200, camps: LES_DEUX },
    'garde-royale': { effectif_type: 30, camps: ['verts'] },
    'milice-urbaine': { effectif_type: 400, camps: ['verts'] },
  },
};

const sortie = { ...v1 };
sortie._lisez_moi = [
  'LES TYPES DE PIONS, SECONDE PARTIE — engendré par outils/roster-v2.mjs : ne rien écrire ici à la main.',
  "Les types de donnees/types-pions.json sont repris tels quels (mêmes chiffres) ; s'y ajoutent les types nouveaux et, pour tous, de quoi les acheter.",
  '`prix` : en points, pour un pion à `effectif_type`. `prix_base` rappelle la formule du catalogue (effectif/100 × (mêlée + tir/2 + qualité)/2) ; `supplement_capacite` est l\'écart, le prix de la capacité (négatif : un défaut qui se paie en rabais).',
  '`prix_par_nef`, `prix_par_engin`, `prix_par_charge`, `prix_par_niveau` : le prix se multiplie par le nombre choisi, entre `*_min` et `*_max` (défaut `*_type`).',
  '`camps` : qui peut l\'acheter. `capacite` : le texte de la règle propre au type. `branchee_sur` : la mécanique existante du livret qu\'elle emploie.',
  '`monte` / `lourd` : chevaux, chariots, engins — ne s\'embarquent que sur une nef `porte_lourd` (les cogues). `sans_passagers` : n\'embarque personne. `sans_pion` : s\'achète sans se poser sur la carte. `attache` : se pose SUR une troupe, pas sur le terrain.',
];
sortie._echelles = { ...v1._echelles,
  prix: 'points de composition ; le budget de chaque camp est dans mise-en-place/catalogue.json',
  structure: "points de structure d'un engin : à 0 il est détruit",
};

sortie.troupes = {};
for (const [id, t] of Object.entries(v1.troupes)) {
  const plus = EXISTANTS.troupes[id];
  const p = base(t, plus.effectif_type);
  sortie.troupes[id] = { ...t, ...plus, prix: p, prix_base: p, supplement_capacite: 0 };
}

// ---------------------------------------------------------------- les troupes nouvelles
const V = (route, ville, assaut) => ({ route, ville, assaut });
const troupe = (nom, effectif, qualite, moral, rupture_pct, vitesse_kmh, front, melee, tirF, tirP, protection, prix, camps, capacite, branchee_sur, aptitudes, faiblesses, plus = {}) => {
  const t = { nom, qualite, moral, rupture_pct, vitesse_kmh, front, melee, tir: { force: tirF, portee_m: tirP }, protection, ...plus, aptitudes, faiblesses, effectif_type: effectif, camps, prix, capacite, branchee_sur };
  t.prix_base = base(t, effectif); t.supplement_capacite = prix - t.prix_base;
  return t;
};
Object.assign(sortie.troupes, {
  'mercenaires': troupe('Mercenaires', 300, 4, 6, 30, V(4, 2.5, 1.2), 1.2, 4, 2, 100, 4, 11, LES_DEUX,
    "Test de fidélité à chaque revers (déroute voisine, chef tué, solde menacée) : raté, ils cessent le combat et attendent l'offre. Rachetables par l'adversaire avec de l'or : celui qui met le trésor sur la table les retourne.",
    'test de moral (un revers déclenche le test, même sans pertes) ; trésor',
    ['escalade', 'tenir une rue', 'gens de métier : ne pillent que sur ordre'], ['fidélité à tester à chaque revers', "rachetables par l'adversaire"]),
  'garde-juree': troupe('Garde jurée', 100, 5, 10, 80, V(4, 2.5, 1.2), 1.2, 5, 0, 0, 5, 7, LES_DEUX,
    'Ne teste jamais le moral, ne se rend pas : elle tient ou elle meurt sur place.',
    'test de moral (dispensée) ; reddition (impossible)',
    ['tenir un passage jusqu\'au dernier', 'escorter une personne', 'contre-attaque locale'], ['cent hommes : ne tient ni un rempart ni un quartier', 'ne décroche pas, même quand il le faudrait']),
  'piquiers': troupe('Piquiers', 400, 3, 7, 35, V(3.5, 2, 1), 1.5, 3, 0, 0, 3, 12, LES_DEUX,
    'Mêlée 5 contre la cavalerie. +1 pour tenir une rue ou une porte.',
    'mêlée (force selon l\'adversaire) ; tenir une rue, tenir une porte',
    ['arrêter une charge', 'tenir une rue', 'tenir une porte'], ['lents à manœuvrer', 'la pique ne sert à rien dans une ruelle ou un escalier']),
  'arbaletriers': troupe('Arbalétriers', 200, 3, 6, 30, V(4, 2.5, 1.2), 1.0, 2, 5, 150, 3, 8, LES_DEUX,
    'Leurs carreaux ignorent 2 points de protection. Ils tirent un tour sur deux (le tour suivant, ils rechargent).',
    'tir (protection de la cible réduite de 2) ; cadence',
    ['percer les armures', 'tirer d\'un rempart ou d\'une barricade', 'couvrir une escalade'], ['un tour sur deux', 'fragiles au corps à corps']),
  'coupe-jarrets': troupe('Coupe-jarrets', 80, 3, 6, 25, V(4.5, 3.5, 2), 1.0, 3, 1, 30, 1, 5, LES_DEUX,
    'Discrets ; de nuit, invisibles tant qu\'ils n\'ont pas frappé. Mêlée 5 quand ils frappent par surprise.',
    'discrétion et vue (non repérés de nuit) ; mêlée par surprise',
    ['frapper de nuit', 'égorger un poste, ouvrir une poterne', 'se fondre dans les ruelles'], ['sans armure : écrasés en combat rangé'], { discret: true }),
  'chasseurs-de-dragons': troupe('Chasseurs de dragons', 60, 4, 8, 40, V(4, 3, 1.5), 1.0, 3, 3, 80, 2, 6, ['verts'],
    'Contre un dragon posé à 150 m ou moins : 2d6 + 3 − taille du dragon, blessure sur 9 ou plus. Discrets.',
    'dragon posé vulnérable aux hommes à pied ; blessure de dragon ; discrétion',
    ['blesser un dragon posé', 'tendre une embuscade près d\'un lieu où un dragon se pose', 'chaînes, harpons et filets'], ['soixante hommes : balayés par la troupe qui garde le dragon', 'rien contre un dragon en vol'], { discret: true, contre_dragon_pose: { portee_m: 150, des: '2d6', bonus: 3, moins: 'taille', blessure_sur: 9 } }),
  'bande-de-culpucier': troupe('Bande de Culpucier', 500, 1, 4, 15, V(3.5, 3, 1), 1.4, 1, 1, 40, 1, 3, LES_DEUX,
    "N'obéit que sur 7 ou plus (2d6) à chaque ordre ; sinon elle fait ce qui lui chante. Pille tout secteur où elle passe.",
    'test d\'obéissance ; pillage (chapitre 12) ; colère du quartier',
    ['faire nombre', 'allumer une émeute', 'connaît les ruelles'], ['n\'obéit que sur 7+', 'pille', 'fuit au premier choc']),
  'sapeurs': troupe('Sapeurs', 100, 3, 6, 25, V(3.5, 2, 1), 1.0, 2, 0, 0, 2, 6, ['noirs'],
    'Retirent 1d3+1 points par heure à une porte ou à un mur, en travaillant à couvert. Brèche praticable après trois heures de sape au même endroit.',
    'points des portes et des murs ; brèche',
    ['saper une porte ou un mur', 'combler un fossé', 'ouvrir une brèche'], ['sans défense pendant le travail', 'le tir du rempart les arrête s\'ils n\'ont pas de mantelets']),
  'train': troupe('Train de bagages', 60, 1, 4, 20, V(2.5, 1.5, 0.5), 1.0, 0, 0, 0, 1, 3, LES_DEUX,
    "Ravitaille les troupes de son camp à 250 m ou moins : une troupe qui y passe un tour sans combattre, tirer ni marcher, sans ennemi dans son secteur, retrouve ses douze tours de flèches et voit revenir une part de ses blessés. Pris, brûlé ou en déroute, il ne ravitaille plus personne.",
    'fin de tour : flèches et blessés (chapitre 14 ter)',
    ["rendre leurs flèches aux archers","soigner et renvoyer les blessés légers","suivre l'armée par les routes"], ["ne se bat pas","lent, ne quitte pas les routes et les rues","une proie : sa perte prive l'armée de flèches et de soins"]),
  'macons': troupe('Maçons et charpentiers', 150, 2, 5, 20, V(3.5, 2.5, 1), 1.0, 1, 0, 0, 1, 4, ['verts'],
    'Rendent 1d3 points par tour à une porte. Dressent une barricade en un tour.',
    'points des portes ; barricade',
    ['réparer une porte', 'barricader une rue en un tour', 'étayer un mur sapé'], ['ne se battent pas', 'fuient si on les charge']),
  'guet-et-seaux': troupe('Compagnie du guet et des seaux', 200, 2, 5, 20, V(4, 3.5, 1), 1.2, 1, 0, 0, 1, 5, ['verts'],
    'Baisse le feu de son secteur d\'un niveau par tour ; un feu de niveau 3 ne cède que sur 8 ou plus (2d6).',
    'feu des secteurs (chapitre 11)',
    ['combattre le feu', 'connaît chaque puits et chaque citerne', 'guetter'], ['ne se bat pas', 'inutile contre le feu grégeois tant qu\'il brûle']),
  'pyromanciens': troupe('Pyromanciens', 30, 3, 5, 20, V(3, 2, 1), 1.0, 1, 0, 0, 1, 5, ['verts'],
    'Chaque charge : feu grégeois de niveau 2 d\'emblée sur un point à 100 m. Sur un 2 ou un 3 (2d6), c\'est leur propre lieu qui brûle. Deux charges au plus.',
    'feu des secteurs (chapitre 11) : niveau posé d\'emblée ; accident',
    ['poser le feu grégeois', 'incendier une rue, un pont, un quai', 'tenir une charge en réserve'], ['un 2 ou un 3 : leur lieu brûle', 'trente hommes sans défense', 'une charge perdue si on les bouscule'],
    { feu_gregeois: { niveau: 2, portee_m: 100, accident_sur: [2, 3], des: '2d6' } }),
});
// Les pyromanciens se paient à la charge, pas à l'effectif.
{
  const p = sortie.troupes.pyromanciens;
  delete p.prix; delete p.prix_base; delete p.supplement_capacite;
  Object.assign(p, { prix_par_charge: 5, charges_type: 1, charges_min: 1, charges_max: 2 });
}

// ---------------------------------------------------------------- défenses et engins
sortie.defenses = { ...v1.defenses };
sortie.defenses['batterie-de-scorpions'] = { ...v1.defenses['batterie-de-scorpions'], camps: ['verts'], prix_par_engin: cat1.prix.batterie_par_engin, engins_type: 3, engins_min: 1, engins_max: 6 };

sortie.engins = {
  _: "Les engins. Échelles et bélier existaient déjà comme équipement d'une troupe (echelles/ville.json) ; ils gardent ce rôle et se posent SUR une troupe.",
  'echelles': { nom: 'Échelles', attache: 'troupe', camps: ['noirs'], prix: cat1.prix.engin_porte, capacite: 'Portées par une troupe : permettent l\'escalade d\'un rempart (à −3, trente minutes pour les dresser, perdues si l’assaut est repoussé).', branchee_sur: 'équipement « échelles » ; escalade', aptitudes: ['escalader un rempart'], faiblesses: [] },
  'belier': { nom: 'Bélier', attache: 'troupe', camps: ['noirs'], prix: cat1.prix.engin_porte, capacite: 'Porté par une troupe : enfonce une porte.', branchee_sur: 'équipement « bélier » ; points des portes', aptitudes: ['enfoncer une porte'], faiblesses: ['sous le tir du rempart (+2) sans mantelets'] },
  'mantelets': { nom: 'Mantelets', attache: 'troupe', camps: ['noirs'], prix: 1, capacite: 'Portés par une troupe : annulent le +2 du tir du rempart contre le bélier et contre les sapeurs.', branchee_sur: 'tir du rempart sur le bélier et les sapeurs', aptitudes: ['couvrir le bélier', 'couvrir les sapeurs'], faiblesses: ['brûlent', 'ralentissent la troupe qui les pousse'] },
  'tour-de-siege': { nom: 'Tour de siège', lourd: true, camps: ['noirs'], prix: 4, vitesse_kmh: { route: 0.5, ville: 0.5, assaut: 0.5 }, structure: 10, servants_par_engin: 40, protection: 4, tir: { force: 0, portee_m: 0 },
    capacite: 'Avance à 0,5 km/h ; 10 points de structure. La troupe qui l\'accompagne escalade sans le −3. Détruite par un feu de dragon.', branchee_sur: 'escalade (malus annulé) ; points de structure ; feu de dragon',
    aptitudes: ['escalade sans le −3', 'abrite la tête de colonne pendant l\'approche'], faiblesses: ['0,5 km/h', 'détruite par un feu de dragon', 'cible de tous les scorpions'] },
  'trebuchet': {"nom": "Trébuchet", "lourd": true, "camps": ["noirs"], "prix": 6, "vitesse_kmh": {"route": 1, "ville": 0.5, "assaut": 0}, "structure": 8, "servants_par_engin": 30, "protection": 2, "tir": {"force": 0, "portee_m": 0}, "trebuchet": {"montage_h": 3, "portee_m": 450, "portee_min_m": 100}, "capacite": "Se monte en trois heures là où il est, puis tire une fois par heure de 100 à 450 m : sur une batterie de scorpions (9+ : un engin détruit), sur une porte fermée (8+ : 1d6 points ; à zéro, une brèche), ou sur un quartier (7+ : pots à feu). De nuit ou dans la fumée : −2. Déplacé, il est à remonter.", "branchee_sur": "ordre « bombarder » ; points des portes ; engins des batteries ; feu d'un quartier", "aptitudes": ["tire plus loin que les scorpions", "ouvre une brèche sans approcher du mur", "casse une batterie de scorpions"], "faiblesses": ["trois heures de montage", "immobile une fois monté", "sans défense : une sortie le prend", "détruit par un feu de dragon", "8 points de structure"]},
  'scorpions-mobiles': { nom: 'Batterie de scorpions mobile', lourd: true, mobile: true, camps: ['verts'], qualite: 3, moral: 6, rupture_pct: 30, vitesse_kmh: { route: 2, ville: 1.5, assaut: 0 }, servants_par_engin: 4, tir: { force: 3, portee_m: 350 }, protection: 1,
    prix_par_engin: 4, engins_type: 2, engins_min: 1, engins_max: 4,
    contre_dragon: v1.defenses['batterie-de-scorpions'].contre_dragon,
    capacite: 'Tir 3 à 350 m, comme la batterie fixe. Bouge d\'un secteur par tour ; ne tire pas le tour où elle roule.', branchee_sur: 'tir contre dragon ; déplacement par secteurs',
    aptitudes: ['tir contre dragon en approche', 'se porter là où le dragon revient', 'tir contre colonne sur une artère'], faiblesses: ['ne tire pas le tour où elle roule', 'lente à recharger', 'prise si la rue est perdue'] },
};

// ---------------------------------------------------------------- soutiens
sortie.soutiens = {
  _: 'Sans valeur de combat : ils changent une règle, pas un rapport de forces.',
  'capitaine-de-renom': { nom: 'Capitaine de renom', attache: 'troupe', camps: LES_DEUX, prix: 4, capacite: 'Attaché à une troupe : elle a l\'initiative d\'office, +1 au moral, et il rallie les troupes amies à 200 m.', branchee_sur: 'initiative ; moral ; ralliement', aptitudes: ['initiative automatique', '+1 moral', 'rallie à 200 m'], faiblesses: ['peut être tué : la troupe teste alors son moral'] },
  'messagers': { nom: 'Messagers montés', sans_pion: true, camps: LES_DEUX, prix: 2, capacite: 'Deux cavaliers de plus à la main du souverain (camp qui commande par cavaliers) ; sinon deux ordres par tour sans délai.', branchee_sur: 'délai de transmission des ordres', aptitudes: ['deux ordres par tour sans délai'], faiblesses: ['peuvent être interceptés par des éclaireurs'] },
  'commandant': {"nom":"Commandant de bataille","sans_pion":true,"camps":["noirs","verts"],"prix":3,"exemplaires_max":4,"capacite":"Un commandant de bataille de plus. Un camp qui commande par cavaliers range ses troupes en deux batailles sans rien payer ; chaque commandant acheté lui en permet une de plus (les troupes en trop rejoignent la bataille la plus proche).","branchee_sur":"commandement par cavaliers","aptitudes":["une bataille de plus"],"faiblesses":["sans effet pour un camp qui ne commande pas par cavaliers"]},
  'septons': { nom: 'Septons et prêcheurs', camps: LES_DEUX, prix: 3, effectif_type: 20, vitesse_kmh: { route: 4, ville: 3, assaut: 1 }, capacite: 'Font monter ou descendre la colère de leur quartier de 1d3 par tour, au choix de leur camp.', branchee_sur: 'colère des quartiers', aptitudes: ['apaiser un quartier', 'soulever un quartier'], faiblesses: ['sans défense', 'une foule déjà en émeute ne les écoute plus'] },
  'eclaireurs-avances': {"nom":"Éclaireurs avancés","reco":"eclaireur","partout":true,"camps":LES_DEUX,"prix":2,"gratuits":1,"exemplaires_max":3,"capacite":"Avant la partie : posés n'importe où sur la carte, ils rapportent tout ce qui se tient à 1 000 m d'eux (500 m dans les murs), effectifs justes. Le premier parti est gratuit ; trois au plus.","branchee_sur":"reconnaissance d'avant la bataille (livret, chapitre 13)","aptitudes":["voient à 1 000 m dehors, 500 m dans les murs","comptent juste"],"faiblesses":["pris s'ils sont posés à portée d'un piquet adverse","ne voient pas ce qui est à bord","ne voient les troupes discrètes qu'à 250 m"]},
  'piquets': {"nom":"Piquets","reco":"piquet","camps":LES_DEUX,"prix":2,"gratuits":1,"exemplaires_max":3,"capacite":"Avant la partie : posés dans votre zone, ils prennent tout parti d'éclaireurs adverse posé à 1 000 m d'eux (500 m dans les murs). L'éclaireur pris est tué, ou retourné avec un faux rapport. Le premier piquet est gratuit ; trois au plus.","branchee_sur":"reconnaissance d'avant la bataille (livret, chapitre 13)","aptitudes":["prennent les éclaireurs à portée","retournent un éclaireur chacun"],"faiblesses":["ne voient pas les espions","un seul éclaireur retourné par piquet"]},
  'espion': {"nom":"Espion","reco":"espion","sans_pion":true,"camps":LES_DEUX,"prix":3,"exemplaires_max":2,"capacite":"Avant la partie : répond à une question sur un sujet (cavalerie, navires, engins de siège…). La réponse est juste et chiffrée, sans lieu. Deux au plus.","branchee_sur":"reconnaissance d'avant la bataille (livret, chapitre 13)","aptitudes":["compte ce que l'adversaire a acheté sur un sujet","voit ce qui est à bord ou dans les murs"],"faiblesses":["ne dit pas où","pris si un chasseur d'espions adverse garde ce sujet"]},
  'chasseur-d-espions': {"nom":"Chasseur d'espions","reco":"chasseur","sans_pion":true,"camps":LES_DEUX,"prix":2,"exemplaires_max":2,"capacite":"Avant la partie : garde un sujet. Un espion adverse qui pose sa question sur ce sujet est pris : tué, ou retourné avec une fausse réponse. Deux au plus.","branchee_sur":"reconnaissance d'avant la bataille (livret, chapitre 13)","aptitudes":["prend les espions sur son sujet","retourne un espion"],"faiblesses":["ne voit pas les éclaireurs","un seul sujet gardé"]},
};

// ---------------------------------------------------------------- navires
sortie.navires = {};
sortie.navires.barques = { ...v1.navires.barques, camps: LES_DEUX, prix: cat1.prix.barques, nefs_type: 6 };
sortie.navires.escadre = { ...v1.navires.escadre, camps: LES_DEUX, prix_par_nef: cat1.prix.escadre_par_nef, nefs_type: 10, nefs_min: 4, nefs_max: 16 };
const nef = (nom, qualite, moral, rupture_pct, voile, rame, cap, tirF, tirP, camps, prixNef, n, capacite, branchee_sur, aptitudes, faiblesses, plus = {}) => ({
  nom, qualite, moral, rupture_pct, vitesse_kmh: { voile, rame }, capacite_hommes_par_nef: cap, tir: { force: tirF, portee_m: tirP }, ...plus, aptitudes, faiblesses, camps,
  ...(n ? { prix_par_nef: prixNef, nefs_type: n[0], nefs_min: n[1], nefs_max: n[2] } : { prix: prixNef, unique: true, nefs_type: 1 }), capacite, branchee_sur });
Object.assign(sortie.navires, {
  'galeres': nef('Galères de guerre', 4, 7, 35, 6, 8, 80, 2, 120, LES_DEUX, 1.5, [8, 2, 16],
    'Éperon : +2 en combat naval. Indépendantes du vent : elles vont à la rame aussi vite par calme plat ou vent contraire.', 'combat naval ; vent',
    ['éperonner', 'remonter le fleuve contre le vent', 'forcer une passe'], ['peu de place à bord', 'brûlent bien']),
  'nefs-a-scorpions': nef('Nefs à scorpions', 4, 7, 35, 8, 4, 60, 3, 350, LES_DEUX, 4, [3, 1, 6],
    'Tir 3 à 350 m. Tirent sur un dragon qui vole bas, à −1.', 'tir contre dragon (à −1) ; appui au tir',
    ['tirer sur un dragon bas', 'battre un quai ou un rempart de mer'], ['chères', 'lentes à la rame', 'brûlent très bien']),
  'cogues': nef('Cogues de transport', 2, 5, 20, 6, 0, 250, 0, 0, LES_DEUX, 0.5, [6, 2, 16],
    'Portent ce que les autres nefs ne portent pas : chevaux, chariots, engins, trésor. 250 hommes par nef.', 'transport ; trésor',
    ['transporter chevaux, chariots et engins', 'emporter le trésor', 'évacuer'], ['sans rames : immobiles par calme plat', 'sans défense', 'ont besoin d\'un quai pour décharger'], { porte_lourd: true }),
  'chalands': nef('Chalands de débarquement', 2, 5, 20, 0, 4, 60, 0, 0, LES_DEUX, 0.5, [8, 2, 20],
    'Débarquent sans quai : sur une grève, une berge, un banc de vase.', 'débarquement',
    ['débarquer sur une grève', 'passer le fleuve', 'porter les échelles au pied d\'un mur d\'eau'], ['à la rame seulement', 'sans défense', 'chavirent par gros temps']),
  'brulots': nef('Brûlots', 3, 6, 100, 6, 3, 10, 0, 0, LES_DEUX, 2, [2, 1, 6],
    'Usage unique. Lancé sur des nefs à quai ou au mouillage : 1d6 nefs brûlées. Lancé sur un quai ou une porte de mer : le feu y prend au niveau 2.', 'nefs à quai ; feu des secteurs (chapitre 11)',
    ['brûler une escadre à quai', 'incendier un quai ou une porte de mer'], ['usage unique', 'le vent décide de sa route', 'coulé avant d\'arriver s\'il est vu de loin'], { sans_passagers: true }),
  'boutre': nef('Boutre de contrebandiers', 3, 6, 20, 7, 5, 20, 0, 0, LES_DEUX, 2, null,
    'Discret. Passe un blocus de nuit sur 6 ou plus (2d6). Emporte une personne.', 'blocus ; fuite des personnes clés ; discrétion',
    ['passer un blocus de nuit', 'emporter une personne', 'porter un message ou un petit trésor'], ['sans défense', 'un seul'], { discret: true }),
  'nef-amirale': nef('Nef amirale', 5, 8, 45, 8, 5, 200, 3, 150, LES_DEUX, 5, null,
    '+1 au moral des escadres amies à vue. Commande la flotte sans délai de transmission.', 'moral ; délai de transmission des ordres',
    ['commander la flotte sans délai', '+1 moral des escadres à vue', 'appuyer un quai au tir'], ['une seule', 'sa perte fait tester toute la flotte']),
});

sortie.dragons = v1.dragons; sortie.personnes = v1.personnes; sortie.reseaux = v1.reseaux;

// l'ordre des familles : comme la v1, les nouvelles à la suite des défenses
const ordre = ['_lisez_moi', '_echelles', 'troupes', 'defenses', 'engins', 'soutiens', 'navires', 'dragons', 'personnes', 'reseaux'];
const rangé = Object.fromEntries(ordre.map((k) => [k, sortie[k]]));

// Une fiche par ligne, comme la v1 : le fichier se relit et se compare d'un coup d'œil.
function ecrireTypes(o) {
  let s = '{\n';
  const cles = Object.keys(o);
  cles.forEach((k, i) => {
    const v = o[k], fin = i < cles.length - 1 ? ',' : '';
    if (Array.isArray(v)) s += `  ${JSON.stringify(k)}: [\n${v.map((l) => '    ' + JSON.stringify(l)).join(',\n')}\n  ]${fin}\n`;
    else if (k === '_echelles') s += `  ${JSON.stringify(k)}: {\n${Object.entries(v).map(([a, b]) => `    ${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n')}\n  }${fin}\n\n`;
    else s += `  ${JSON.stringify(k)}: {\n${Object.entries(v).map(([a, b]) => `    ${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n')}\n  }${fin}\n${fin ? '\n' : ''}`;
  });
  return s + '}\n';
}
fs.writeFileSync(abs('donnees/types-pions.json'), ecrireTypes(rangé));

// ---------------------------------------------------------------- le catalogue v2
// Les dragons des Noirs viennent de leur armée historique. Ceux des Verts ne sont PAS lus dans leur mise en place
// (secrète) : ce sont les deux dragons montés dont pions/index.json donne déjà l'icône, à la taille du canon.
const noirs = lire('mise-en-place/pions-noirs.json').pions.filter((p) => p.type === 'dragon');
const P = cat1.prix.dragon_par_taille_carree;
const catalogue = {
  ...cat1,
  _lisez_moi: "Le barème de la seconde partie (page/selection.html, outils/selection-serveur.mjs). Engendré par outils/roster-v2.mjs, sauf `budget` qui se règle ici à la main et que le script reprend s'il existe. Les prix des types sont dans donnees/types-pions.json. Rien ici ne décrit l'armée choisie par un camp : elle est dans mise-en-place/v2/composition-<camp>.json.",
  budget: { _: 'en points. Départ : les budgets de la première partie (outils/composer.mjs prix).', noirs: 424, verts: 338 },
  roles: { attaquant: 'noirs', defenseur: 'verts' },
  dragons: {
    _: 'Un dragon est unique. `obligatoire` : le chef du siège le monte, on ne peut pas le laisser. Prix : 4 × taille².',
    noirs: noirs.map((d) => ({ id: d.id, nom: d.nom, taille: d.taille, cavalier: d.cavalier, joueur: d.joueur, prix: P * d.taille ** 2, obligatoire: cat1.obligatoires.includes(d.id), depart: cat1.obligatoires.includes(d.id) ? { x: d.depart.x, y: d.depart.y } : undefined })),
    // Les Verts n'achètent pas de dragon : Vhagar est un tirage secret de la mise en place (outils/tirages.mjs),
    // Dreamfyre est à la chaîne et dépend du tirage d'Helaena. Ils restent des pions fixes de leur mise en place.
    verts: [],
  },
  atouts: { _: 'Otages, porte fêlée, espions… À venir : la page leur garde un onglet, vide pour le moment.', noirs: [], verts: [] },
};
try { const ancien = lire('mise-en-place/catalogue.json'); if (ancien.budget) catalogue.budget = ancien.budget; } catch { /* premier passage */ }
fs.writeFileSync(abs('mise-en-place/catalogue.json'), JSON.stringify(catalogue, null, 2) + '\n');

// ---------------------------------------------------------------- contrôle
const relu = lire('donnees/types-pions.json');
let n = 0, neufs = 0;
for (const [fam, liste] of Object.entries(relu)) {
  if (fam.startsWith('_')) continue;
  for (const [id, t] of Object.entries(liste)) {
    if (id === '_') continue;
    n++;
    const ancien = v1[fam]?.[id];
    if (ancien) { for (const [k, v] of Object.entries(ancien)) if (JSON.stringify(v) !== JSON.stringify(t[k])) throw new Error(`${id}.${k} a changé`); }
    else neufs++;
    if (['troupes', 'engins', 'soutiens', 'navires', 'defenses'].includes(fam)) {
      if (!t.camps?.length) throw new Error(`${id} : pas de camp`);
      if (!Object.keys(t).some((k) => k === 'prix' || k.startsWith('prix_par_'))) throw new Error(`${id} : pas de prix`);
      if (!ancien && !t.capacite) throw new Error(`${id} : pas de capacité`);
    }
  }
}
console.log(`${n} types écrits, dont ${neufs} nouveaux. Budgets : Noirs ${catalogue.budget.noirs}, Verts ${catalogue.budget.verts}${catalogue.budget.fortifications?.verts ? ` moins ${catalogue.budget.fortifications.verts} de fortifications` : ''}.`);
for (const [id, t] of Object.entries(relu.troupes)) if (t.prix != null) console.log(`  ${String(t.prix).padStart(3)}  (base ${String(t.prix_base).padStart(2)}, capacité ${t.supplement_capacite >= 0 ? '+' : ''}${t.supplement_capacite})  ${t.nom}`);
