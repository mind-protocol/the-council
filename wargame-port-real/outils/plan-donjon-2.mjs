// Fabrique donnees/donjon-rouge-2.json : le plan détaillé du Donjon Rouge pour la PROCHAINE partie.
// On édite ce script, cour par cour, et on le relance : node outils/plan-donjon-2.mjs
// Unités du plan : 1 = 0,715 m ; x vers l'est, y vers le sud. Sources et choix inventés : donnees/donjon-rouge-sources.md.
import fs from 'node:fs';

const L = 'livres', I = 'inventé';      // d'où vient l'emplacement : le niveau (haut/bas) vient des livres, la place exacte est presque toujours inventée
const lieux = [];
const lieu = (id, nom, genre, forme, plus = {}) => lieux.push({ id, nom, genre, forme, ...plus });
const salle = (id, nom, rect, dans, plus = {}) => lieu(id, nom, 'salle', { rect }, { niveau: 'dedans', dans, origine: I, ...plus });

// ------------------------------------------------------------------ l'enceinte : sept tours rondes, sept courtines
const COINS = [
  ['ouest', "Tour de l'ouest", [47, 257], [8, 262], 'end'],
  ['nord-ouest', 'Tour du nord-ouest', [194, 47], [168, 30], 'end'],
  ['nord-est', 'Tour du nord-est', [522, 54], [548, 38], 'start'],
  ['est', "Tour de l'est", [550, 278], [578, 282], 'start'],
  ['sud-est', 'Tour du sud-est', [474, 481], [500, 500], 'start'],
  ['sud', 'Tour du sud', [250, 509], [250, 544], 'middle'],
  ['sud-ouest', 'Tour du sud-ouest', [103, 425], [72, 446], 'end'],
];
const enceinte = COINS.map((c) => c[2]);
COINS.forEach(([id, nom, p, et, ancre], i) => {
  const [, , q] = COINS[(i + 1) % COINS.length], suiv = COINS[(i + 1) % COINS.length][0];
  const courtine = (mid, nom, ligne, note = '') => lieu(mid, nom, 'mur', { ligne }, { sans_nom: true, origine: I, note: 'chemin de ronde à deux hommes de front ; parapet de quatre pieds, un créneau tous les cinq pieds, nids d\'archers' + note });
  // la courtine du nord est en trois morceaux : elle enjambe le mur de soutènement, puis la barbacane la coupe
  if (id === 'nord-ouest') { courtine('mur-nord-bas', 'Courtine du nord, niveau bas', [p, [300, 49]], ' ; au-dessus de la poterne du nord'); courtine('mur-nord-milieu', 'Courtine du nord, à l’ouest de la barbacane', [[300, 49], [392, 51]], ' ; passe au-dessus du mur de soutènement'); courtine('mur-nord-haut', 'Courtine du nord, à l’est de la barbacane', [[456, 53], q]); }
  else courtine(`mur-${id}`, `Courtine ${id} – ${suiv}`, [p, q]);
  lieu(`tour-${id}`, nom, 'tour', { cercle: [...p, 20] }, { etiquette: et, ancre, origine: I, note: 'grosse tour ronde ; une vis monte de la cour à la plate-forme crénelée' });
});

// ------------------------------------------------------------------ le mur entre les deux niveaux, et la serpentine
lieu('mur-soutenement', 'Mur de soutènement', 'mur', { ligne: [[300, 49], [296, 200], [310, 330], [300, 503]] }, { sans_nom: true, origine: I, note: 'sépare le niveau haut (à l\'est, sur le sommet) du niveau bas (à l\'ouest)' });
lieu('serpentine', 'La serpentine', 'escalier', { rect: [282, 322, 46, 22] }, { origine: L, etiquette: [270, 318], ancre: 'end', note: 'escalier en lacets, rude à monter ; descend vers le pont-levis de Maegor' });

// ------------------------------------------------------------------ NIVEAU HAUT : la grande porte et la cour extérieure
lieu('place-barbacane', 'Place pavée de la barbacane', 'dehors', { rect: [364, -44, 120, 44] }, { origine: L });
lieu('barbacane', 'La barbacane', 'batiment', { rect: [392, 14, 64, 44] }, { tourelles: 8, origine: L, etiquette: [424, 6], note: 'le châtelet au-dessus de la grande porte : salles de garde, treuil de la herse, plate-forme ; on y monte par une vis depuis la voûte ; têtes des traîtres sur les piques entre les créneaux' });
lieu('grande-porte', 'Grande porte de bronze', 'porte', { rect: [414, 54, 20, 8] }, { origine: L, etiquette: [424, 74], note: 'vantaux de bronze et herse, fermés la nuit' });
lieu('poterne-porte', 'Poterne de la grande porte', 'porte', { rect: [376, 48, 8, 8] }, { petite: true, sans_nom: true, origine: L, note: 'étroite, à côté des grands vantaux' });
lieu('cour-exterieure', 'La cour extérieure', 'cour', { rect: [316, 66, 214, 152] }, { origine: L, au_point: [440, 150], note: 'assez vaste pour qu\'un dragon s\'y pose ; duels et tournois' });
lieu('long-logis', 'Le long logis', 'batiment', { rect: [322, 70, 64, 20] }, { origine: L, note: 'toit d\'ardoise, derrière le septuaire' });
lieu('septuaire', 'Septuaire royal', 'batiment', { rect: [326, 94, 46, 40] }, { origine: L, note: 'hautes fenêtres à cristaux, sept autels' });
lieu('casernes', 'Casernes des manteaux d\'or', 'batiment', { rect: [470, 72, 56, 32] }, { origine: I });
lieu('ecuries', 'Écuries', 'batiment', { rect: [490, 110, 38, 58] }, { origine: I });
lieu('chenils', 'Chenils', 'batiment', { rect: [490, 174, 38, 22] }, { petite: true, origine: I });

// ------------------------------------------------------------------ NIVEAU HAUT : la cour intérieure, la Main, le trône
lieu('cour-interieure', 'La cour intérieure', 'cour', { rect: [316, 226, 74, 92] }, { origine: L, sans_nom: true });
lieu('tour-main', 'Tour de la Main', 'batiment', { rect: [322, 232, 46, 46] }, { tourelles: 6, origine: L, note: 'petite salle voûtée pour deux cents ; la chambre de la Main a une porte dérobée' });
lieu('logis-conseillers', 'Logis des conseillers', 'batiment', { rect: [324, 292, 60, 22] }, { petite: true, origine: L, note: 'en face de la tour de la Main, de l\'autre côté de la cour' });
lieu('degres-trone', 'Degrés de la grande salle', 'escalier', { rect: [408, 218, 40, 16] }, { sans_nom: true, origine: I });
lieu('portes-trone', 'Portes de chêne et de bronze', 'porte', { rect: [418, 232, 20, 8] }, { sans_nom: true, origine: L });
lieu('salle-trone', 'La grande salle', 'batiment', { rect: [396, 238, 64, 148] }, { signe: '♛', origine: L, note: 'orientée nord-sud, fenêtres hautes à l\'est et à l\'ouest, mille convives ; le trône au fond, sur une estrade à marches de fer' });
salle('trone-nef', 'La nef de la grande salle', [398, 240, 60, 118], 'salle-trone', { origine: L, note: 'mille convives ; une galerie pour le petit peuple au-dessus des portes' });
salle('trone-estrade', 'L’estrade du Trône de Fer', [398, 358, 60, 20], 'salle-trone', { origine: L, signe: '♛', note: 'haute, marches de fer raides et étroites' });
salle('trone-arriere', 'Arrière-salle du roi', [398, 378, 60, 6], 'salle-trone', { petite: true, origine: L, note: 'derrière le trône, mène à la porte du roi' });
lieu('porte-roi', 'Porte du roi', 'porte', { rect: [424, 384, 8, 8] }, { petite: true, origine: L, etiquette: [444, 398], ancre: 'start', note: 'sortie privée, derrière le trône' });

// ------------------------------------------------------------------ NIVEAU HAUT : les cuisines, la bibliothèque, l'Épée blanche
lieu('cour-cuisines', 'Cour des cuisines', 'cour', { rect: [466, 236, 68, 92] }, { sans_nom: true, origine: L });
lieu('grande-cuisine', 'Grande cuisine', 'batiment', { rect: [470, 240, 58, 28] }, { origine: L });
lieu('donjon-cuisines', 'Donjon des Cuisines', 'batiment', { rect: [470, 292, 48, 34] }, { tourelles: 5, origine: I, note: 'jardin sur le toit ; cave voûtée reliée aux souterrains (niveau non précisé par les livres)' });
lieu('bibliotheque', 'Bibliothèque', 'batiment', { rect: [464, 334, 34, 26] }, { petite: true, origine: I });
lieu('epee-blanche', "Tour de l'Épée blanche", 'tour', { cercle: [518, 362, 11] }, { etiquette: [536, 366], ancre: 'start', origine: L, note: 'élancée, quatre niveaux, dans un angle du mur au-dessus de la baie' });

// ------------------------------------------------------------------ NIVEAU HAUT : le bois sacré et le chemin vers la serpentine
lieu('bois-sacre', 'Le bois sacré', 'cour', { poly: [[384, 396], [500, 396], [474, 472], [384, 484]] }, { origine: L, au_point: [436, 436], note: 'un acre d\'ormes, d\'aulnes et de peupliers au-dessus du fleuve ; un vieux chêne pour arbre-cœur' });
lieu('promenade', 'Promenade du fleuve', 'passage', { ligne: [[384, 478], [334, 486], [318, 446], [318, 402]] }, { origine: L, au_point: [330, 470], note: 'du bois sacré vers la serpentine, le long du mur sud' });
lieu('petite-cuisine', 'Petite cuisine', 'batiment', { rect: [326, 374, 40, 24] }, { petite: true, origine: L });
lieu('cour-cochons', 'Cour aux cochons', 'cour', { rect: [316, 346, 58, 26] }, { petite: true, origine: L });

// ------------------------------------------------------------------ les degrés des remparts : par où l'on monte au chemin de ronde
for (const [id, ou, r] of [['nord', 'près de la grande porte', [458, 60, 10, 24]], ['est', 'derrière les chenils', [528, 198, 10, 20]], ['conseil', 'près de la poterne du nord', [278, 62, 10, 18]], ['ouest', 'derrière la cour d’armes', [72, 300, 10, 22]], ['sud', 'au fond de la basse-cour', [150, 426, 22, 10]]])
  lieu('degres-rempart-' + id, 'Degrés du rempart', 'escalier', { rect: r }, { sans_nom: true, origine: I, note: 'monte au chemin de ronde, ' + ou });
lieu('porte-cachots', 'Porte des cachots', 'porte', { rect: [255, 111, 8, 6] }, { petite: true, sans_nom: true, origine: L, note: 'porte de fer martelé, puis porte de bois gris' });
// ------------------------------------------------------------------ NIVEAU BAS : le nord (Conseil, roukerie, cachots, poterne)
lieu('ruelle-poterne', 'Ruelle de la poterne', 'dehors', { rect: [226, -36, 90, 40] }, { origine: L, note: 'descend au pied de la colline' });
lieu('poterne-nord', 'Poterne du nord', 'porte', { rect: [266, 44, 8, 8] }, { petite: true, origine: L, etiquette: [270, 36], note: 'dans le mur nord, donne sur la ruelle' });
lieu('cour-conseil', 'Cour du Conseil', 'cour', { poly: [[196, 60], [292, 60], [290, 198], [96, 198]] }, { origine: I, au_point: [222, 168] });
lieu('chambres-nord', 'Chambres du mur nord', 'batiment', { rect: [204, 62, 44, 16] }, { petite: true, origine: L, note: 'trois pièces aveugles sous le mur, un âtre' });
lieu('tour-cachots', 'Tour des cachots', 'tour', { cercle: [264, 98, 16] }, { origine: L, etiquette: [264, 128], note: 'trapue, en demi-cercle ; cellules de rançon en haut, geôliers au milieu, entrée des cachots au rez-de-chaussée' });
lieu('allee-traitre', 'Allée du Traître', 'passage', { ligne: [[258, 114], [250, 150], [232, 190]] }, { origine: L, au_point: [250, 152], note: 'mène à la tour des cachots' });
lieu('salle-conseil', 'Salle du Conseil', 'batiment', { rect: [176, 96, 56, 36] }, { origine: L, note: 'deux sphinx valyriens à la porte' });
lieu('roukerie', 'La roukerie', 'batiment', { rect: [128, 150, 44, 40] }, { tourelles: 5, origine: L, note: 'les corbeaux en haut, le Grand Mestre en dessous' });

// ------------------------------------------------------------------ NIVEAU BAS : la citadelle de Maegor
lieu('maegor', 'Citadelle de Maegor', 'batiment', { rect: [160, 214, 92, 92] }, { fosse: 12, tourelles: 7, origine: L, note: 'murs de douze pieds, douve sèche à pointes de fer ; appartements royaux, salle de bal de la Reine ; on n’y entre que par le pont-levis' });
// les pièces de Maegor : de vrais lieux (genre salle), montrés dans la vue « Intérieurs ». La liste vient des livres, la disposition est inventée.
salle('maegor-vestibule', 'Vestibule de Maegor', [190, 262, 32, 42], 'maegor', { note: 'derrière le pont-levis ; le grand escalier monte aux étages' });
salle('maegor-gardes', 'Salle des gardes de Maegor', [162, 262, 28, 42], 'maegor');
salle('maegor-bal', 'Salle de bal de la Reine', [222, 262, 28, 42], 'maegor', { origine: L, note: 'fenêtres en arc au mur sud, galerie des musiciens, hautes portes qu’on peut barrer, une porte de derrière' });
salle('maegor-galerie', 'Galerie de Maegor', [162, 248, 88, 14], 'maegor', { note: 'relie toutes les pièces' });
salle('maegor-roi', 'Chambre du roi', [162, 216, 44, 32], 'maegor', { origine: L, note: 'appartements royaux, deux cheminées' });
salle('maegor-reine', 'Appartements de la reine', [206, 216, 44, 32], 'maegor', { origine: L, note: 'la nourricerie est à l’étage en dessous' });
lieu('douve-maegor', 'Douve de Maegor', 'cour', { rect: [148, 306, 116, 12] }, { hors_plan: true, au_point: [240, 312], origine: L, note: 'sèche, hérissée de pointes de fer ; le pied des murs de la citadelle, sous les traits' });
lieu('pont-levis', 'Pont-levis de Maegor', 'porte', { rect: [196, 306, 20, 13] }, { chateau_au: 'n', origine: L, etiquette: [228, 326], ancre: 'start', note: 'seule entrée ; un garde royal à son bout' });
lieu('passage-douve', 'Passage de la douve', 'cour', { rect: [268, 198, 26, 134] }, { sans_nom: true, origine: I, note: 'entre la douve et le mur de soutènement' });
lieu('cour-armes', 'Cour d’armes', 'cour', { rect: [80, 226, 58, 70] }, { origine: I, note: 'le terrain du maître d’armes' });

// ------------------------------------------------------------------ NIVEAU BAS : la basse-cour
lieu('basse-cour', 'La basse-cour', 'cour', { poly: [[100, 332], [296, 332], [294, 486], [246, 492], [116, 418]] }, { origine: L, au_point: [250, 380], note: 'la cour devant Maegor : un dragon peut s’y poser' });
lieu('puits', 'Le puits', 'batiment', { cercle: [176, 356, 6] }, { petite: true, origine: L, etiquette: [176, 372] });
lieu('armurerie', 'Armurerie et forge', 'batiment', { rect: [104, 336, 44, 26] }, { petite: true, origine: I });
lieu('fort-angle', 'Fort d’angle', 'batiment', { rect: [100, 372, 40, 36] }, { tourelles: 5, origine: L, note: 'peut loger une suite entière, à l’écart' });
lieu('greniers', 'Greniers', 'batiment', { rect: [180, 424, 40, 24] }, { origine: I });
lieu('degres-cour-basse', 'Degrés de la cour basse', 'escalier', { rect: [236, 418, 22, 10] }, { petite: true, sans_nom: true, origine: I });
lieu('cour-basse', 'La petite cour en contrebas', 'cour', { rect: [230, 430, 52, 44] }, { petite: true, origine: L, note: 'encaissée, à l’écart des regards' });

// ------------------------------------------------------------------ SOUS-SOL : les cachots (quatre niveaux, dessinés côte à côte du nord au sud)
const sous = (id, nom, genre, forme, plus = {}) => lieu(id, nom, genre, forme, { niveau: 'sous', ...plus });
sous('cachots-1', 'Cachots, 1er niveau', 'cave', { rect: [250, 118, 36, 18] }, { origine: L, note: 'cellules communes, hautes fenêtres étroites' });
sous('cachots-2', 'Cachots, 2e niveau', 'cave', { rect: [250, 140, 36, 18] }, { origine: L, note: 'cellules sans fenêtre, pour les nobles' });
sous('cachots-3', 'Cellules noires', 'cave', { rect: [250, 162, 36, 18] }, { origine: L, note: 'portes de bois, aucune lumière' });
sous('cachots-4', 'Le niveau des tourments', 'cave', { rect: [250, 184, 36, 18] }, { origine: L, note: 'mieux vaut le traverser dans le noir' });

// ------------------------------------------------------------------ SOUS-SOL : les carrefours
sous('salle-mosaique', 'Salle à la mosaïque', 'cave', { rect: [333, 244, 24, 22] }, { secret: true, origine: L, note: 'dragon rouge et noir au sol ; plusieurs tunnels s’y rejoignent' });
sous('grille-mosaique', 'Grille de fer', 'porte', { rect: [325, 238, 8, 8] }, { secret: true, petite: true, sans_nom: true, origine: L });
sous('echelle-main', 'Échelle de la Main', 'echelle', { rect: [358, 246, 10, 20] }, { secret: true, longueur_m: 90, origine: L, note: '230 barreaux, puis un boyau de soixante pieds où l’on rampe, jusqu’à la chambre de la Main' });
sous('grand-puits', 'Le grand puits', 'cave', { cercle: [206, 150, 10] }, { secret: true, origine: L, etiquette: [206, 170], note: 'large de vingt pieds, des marches dans le noir ; une grande pierre peut le sceller' });
sous('cinq-portes', 'Salle aux cinq portes', 'cave', { rect: [318, 372, 26, 24] }, { secret: true, origine: L, note: 'cinq issues : le puits, la mosaïque, les cuisines, la cave humide, le fleuve' });
sous('cave-humide', 'La cave humide', 'cave', { rect: [200, 340, 34, 24] }, { secret: true, origine: L, note: 'sous la basse-cour (les livres la disent près des cachots) ; un passage en part vers l’égout' });
sous('cave-cuisines', 'Cave du Donjon des Cuisines', 'cave', { rect: [474, 296, 40, 26] }, { origine: L, note: 'voûtée, reliée aux souterrains' });
sous('escalier-lit', 'Escalier du lit de pierre', 'escalier', { rect: [226, 80, 16, 10] }, { secret: true, petite: true, origine: L, note: 'sous une dalle à contrepoids, dans les chambres du mur nord' });

// ------------------------------------------------------------------ SOUS-SOL : les galeries
const galerie = (id, nom, ligne, note, plus = {}) => sous(id, nom, 'passage', { ligne }, { secret: true, sans_nom: true, origine: I, note, ...plus });
galerie('g-lit-puits', 'Galerie du mur nord', [[234, 90], [216, 120], [208, 141]], 'de l’escalier du lit de pierre au grand puits');
galerie('g-puits-portes', 'Galerie du puits', [[212, 158], [262, 204], [298, 330], [322, 372]], 'du grand puits à la salle aux cinq portes ; pierre nue', { origine: L });
galerie('g-tourments-mosaique', 'Galerie des tourments', [[286, 194], [318, 216], [334, 246]], 'du plus bas des cachots à la salle à la mosaïque', { origine: L });
galerie('g-mosaique-portes', 'Galerie de la mosaïque', [[345, 266], [346, 330], [332, 372]], 'de la mosaïque à la salle aux cinq portes');
galerie('g-portes-cuisines', 'Galerie des cuisines', [[344, 384], [404, 402], [462, 340], [476, 318]], 'passe sous la grande salle ; terre étayée de bois');
galerie('g-portes-cave', 'Galerie de la cave', [[318, 384], [272, 372], [234, 354]], 'vers la cave humide');
galerie('g-egout', 'L’égout', [[200, 354], [152, 402], [112, 442], [82, 470]], 'de la cave humide jusqu’au fleuve ; on y marche courbé', { origine: L, sans_nom: false, au_point: [140, 414] });
galerie('g-fleuve', 'Galerie du fleuve', [[330, 396], [312, 460], [290, 520], [282, 548]], 'la cinquième porte ; n’a pas été ouverte depuis longtemps', { origine: L, sans_nom: false, au_point: [308, 470] });
galerie('boyau-ecoute', 'Boyau d’écoute', [[357, 255], [396, 268]], 'on y rampe ; on entend ce qui se dit dans la grande salle', { origine: L });
sous('bouche-egout', 'Bouche de l’égout', 'porte', { rect: [72, 466, 10, 8] }, { secret: true, petite: true, origine: L, etiquette: [60, 484], note: 'grille rouillée, au ras de l’eau ; fermée, dix minutes pour la forcer sans bruit' });
sous('sortie-fleuve', 'Sortie sur la Néra', 'porte', { rect: [277, 544, 10, 8] }, { secret: true, petite: true, origine: L, etiquette: [282, 566] });
sous('issue-maegor', 'Issue dérobée de Maegor', 'passage', { ligne: [[160, 262], [128, 262]] }, { secret: true, origine: L, au_point: [140, 252], note: 'l’unique issue cachée de la citadelle ; ne rejoint aucun autre passage ; débouche sous la cour d’armes' });

// ------------------------------------------------------------------ hors les murs : ce qui touche aux issues
lieu('rive-egout', 'Rive du fleuve, à l’ouest', 'dehors', { rect: [10, 470, 70, 40] }, { origine: I });
lieu('pied-falaise', 'Pied de la falaise', 'dehors', { rect: [230, 556, 110, 36] }, { origine: L, note: 'un sentier longe la Néra' });
lieu('prises-falaise', 'Prises de la falaise', 'echelle', { ligne: [[488, 448], [522, 478]] }, { secret: true, longueur_m: 60, origine: L, note: 'des prises taillées dans le roc, invisibles d’en bas ; du bois sacré au sentier de la Néra' });
lieu('sentier-nera', 'Sentier de la Néra', 'dehors', { rect: [510, 480, 100, 40] }, { origine: L });

const plan = {
  _lisez_moi: "Plan détaillé du Donjon Rouge pour la PROCHAINE partie. Fabriqué par outils/plan-donjon-2.mjs : ne pas l'éditer à la main. La partie en cours garde donnees/donjon.json. Aperçu : ouvrir la table avec &plan=donjon-rouge-2. Pour le jouer : echelles/ville.json, fichiers.chateau = donnees/donjon-rouge-2.json, puis redémarrer le serveur ; une fois la partie lancée, ne plus relancer le fabricant (il écraserait ce que l'arbitre a noté).",
  vue: [0, -60, 600, 640],
  nord: 'le nord est en haut — 1 unité = 0,715 m',
  niveaux: [{ id: 'surface', nom: 'la surface', bouton: '⛰ Surface' }, { id: 'dedans', nom: 'l’intérieur des bâtiments', bouton: '🏠 Intérieurs' }, { id: 'sous', nom: 'le sous-sol', bouton: '🕳 Sous-sol' }],
  enceinte_poly: enceinte,
  riche: true,      // la page dessine les décors (toits, arbres, falaise)
  decor: [{ falaise: [[84, 448], [246, 540], [488, 510], [578, 284], [548, 40]] }, { rose: [58, 96] }],
  monde: { origine: [3511.4, 1438.6], echelle: 0.715 },
  lieux,
};
// ------------------------------------------------------------------ les liaisons : par où l'on passe d'un lieu à l'autre (outils/chemin-chateau.mjs en tire les itinéraires)
// Une ligne = un lieu puis tous ceux qu'il touche. Un chiffre après un nom = le front de ce passage-là (une vis de tour : 1).
// Un passage n'est connu d'un camp que s'il connaît les deux lieux : les secrets restent secrets sans rien marquer ici.
const TOUCHE = [
  ['place-barbacane', 'grande-porte', 'poterne-porte', 'ruelle-poterne'], ['barbacane', 'cour-exterieure', 1, 'mur-nord-milieu', 'mur-nord-haut'],      // la voûte passe SOUS la barbacane : on monte au châtelet par une vis, du côté de la cour
  ['place-barbacane', 'mur-nord-milieu', { escalade: true, debit: 180 }, 'mur-nord-haut', { escalade: true, debit: 180 }], ['ruelle-poterne', 'mur-nord-bas', { escalade: true, debit: 180 }],      // six échelles de siège
  // la douve à pointes : on n'y descend et l'on n'en monte qu'à l'échelle ; aucun trajet ordinaire n'y passe
  ['douve-maegor', 'maegor', { escalade: true, debit: 60 }], ['basse-cour', 'douve-maegor', { escalade: true, debit: 120 }], ['passage-douve', 'douve-maegor', { escalade: true, debit: 120 }], ['cour-armes', 'douve-maegor', { escalade: true, debit: 120 }], ['cour-conseil', 'douve-maegor', { escalade: true, debit: 120 }], ['maegor', 'maegor-vestibule', 1], ['salle-trone', 'trone-nef', 1], ['grande-porte', 'cour-exterieure'], ['poterne-porte', 'cour-exterieure'],
  ['ruelle-poterne', 'poterne-nord', 'rive-egout'], ['sentier-nera', 'place-barbacane'],      // le tour du château par le dehors : à vol d'oiseau, la ville dira mieux
  ['poterne-nord', 'cour-conseil'],
  ['cour-exterieure', 'long-logis', 'septuaire', 'casernes', 'ecuries', 'chenils', 'degres-rempart-nord', 'degres-rempart-est', 'degres-trone', 'cour-interieure', 'cour-cuisines', 'tour-nord-est', 1],
  ['degres-rempart-nord', 'mur-nord-haut'], ['degres-rempart-est', 'mur-nord-est'],
  ['degres-trone', 'portes-trone'], ['portes-trone', 'trone-nef'], ['trone-nef', 'trone-estrade'], ['trone-estrade', 'trone-arriere'], ['trone-arriere', 'porte-roi'], ['porte-roi', 'bois-sacre'],
  ['cour-interieure', 'tour-main', 'logis-conseillers', 'serpentine', 'cour-cochons'], ['cour-cochons', 'petite-cuisine', 'promenade', 'serpentine'], ['promenade', 'bois-sacre'],
  ['cour-cuisines', 'grande-cuisine', 'donjon-cuisines', 'bibliotheque', 'epee-blanche', 'bois-sacre', 'tour-est', 1], ['epee-blanche', 'mur-est', 1],
  ['bois-sacre', 'prises-falaise', 'tour-sud-est', 1], ['prises-falaise', 'sentier-nera'], ['sentier-nera', 'pied-falaise'], ['pied-falaise', 'rive-egout'],
  ['serpentine', 'passage-douve', 'basse-cour'], ['passage-douve', 'cour-conseil', 'basse-cour'],
  ['cour-conseil', 'chambres-nord', 'salle-conseil', 'roukerie', 'allee-traitre', 'degres-rempart-conseil', 'cour-armes', 'tour-nord-ouest', 1], ['degres-rempart-conseil', 'mur-nord-bas'],
  ['allee-traitre', 'porte-cachots'], ['porte-cachots', 'tour-cachots'], ['tour-cachots', 'cachots-1'], ['cachots-1', 'cachots-2'], ['cachots-2', 'cachots-3'], ['cachots-3', 'cachots-4'],
  ['cour-armes', 'degres-rempart-ouest', 'basse-cour', 'tour-ouest', 1], ['degres-rempart-ouest', 'mur-sud-ouest'],
  ['basse-cour', 'pont-levis', 'puits', 'armurerie', 'fort-angle', 'greniers', 'degres-cour-basse', 'degres-rempart-sud', 'tour-sud', 1, 'tour-sud-ouest', 1], ['degres-cour-basse', 'cour-basse'], ['degres-rempart-sud', 'mur-sud'],
  ['pont-levis', 'maegor-vestibule'], ['maegor-vestibule', 'maegor-gardes', 'maegor-bal', 'maegor-galerie'], ['maegor-galerie', 'maegor-gardes', 'maegor-bal', 'maegor-roi', 'maegor-reine'], ['maegor-roi', 'maegor-reine'],
  ...COINS.map(([id], i) => id === 'nord-ouest' ? null : ['mur-' + id, 'tour-' + id, 'tour-' + COINS[(i + 1) % COINS.length][0]]).filter(Boolean),
  ['mur-nord-bas', 'tour-nord-ouest', 'mur-nord-milieu'], ['mur-nord-haut', 'tour-nord-est'],
  // sous terre
  ['chambres-nord', 'escalier-lit'], ['escalier-lit', 'g-lit-puits'], ['g-lit-puits', 'grand-puits'], ['grand-puits', 'g-puits-portes'], ['g-puits-portes', 'cinq-portes'],
  ['cachots-4', 'g-tourments-mosaique'], ['g-tourments-mosaique', 'grille-mosaique'], ['grille-mosaique', 'salle-mosaique'], ['salle-mosaique', 'echelle-main', 'boyau-ecoute', 'g-mosaique-portes'], ['echelle-main', 'tour-main'],
  ['cinq-portes', 'g-mosaique-portes', 'g-portes-cuisines', 'g-portes-cave', 'g-fleuve'], ['g-portes-cuisines', 'cave-cuisines'], ['cave-cuisines', 'donjon-cuisines'],
  ['g-portes-cave', 'cave-humide'], ['cave-humide', 'g-egout'], ['g-egout', 'bouche-egout'], ['bouche-egout', 'rive-egout'], ['g-fleuve', 'sortie-fleuve'], ['sortie-fleuve', 'pied-falaise'],
  ['maegor-gardes', 'issue-maegor', '>'], ['issue-maegor', 'cour-armes'],      // l'issue dérobée ne sert qu'à sortir
];
// les portes closes en temps ordinaire (l'arbitre fixe les autres à la mise en place : node outils/chateau.mjs porte …)
const ETAT_DEPART = { 'grande-porte': 'fermee', 'poterne-porte': 'fermee', 'poterne-nord': 'fermee', 'pont-levis': 'ouverte', 'bouche-egout': 'fermee', 'sortie-fleuve': 'fermee', 'grille-mosaique': 'fermee', 'porte-cachots': 'fermee' };
// les huit trajets secrets du § 6 des règles : un camp en apprend un entier (node outils/chateau.mjs connaitre <camp> <n>)
const TRAJET = {
  1: ['escalier-lit', 'g-lit-puits', 'grand-puits', 'g-puits-portes'], 2: ['g-tourments-mosaique', 'grille-mosaique', 'salle-mosaique', 'g-mosaique-portes', 'boyau-ecoute'],
  3: ['g-portes-cuisines', 'cinq-portes'], 4: ['bouche-egout', 'g-egout', 'cave-humide', 'g-portes-cave', 'cinq-portes'], 5: ['sortie-fleuve', 'g-fleuve', 'cinq-portes'],
  6: ['echelle-main', 'salle-mosaique'], 7: ['issue-maegor'], 8: ['prises-falaise'],
};
// à couvert ou à ciel ouvert, pour le feu et le tir (règles, § 4)
const ABRI = { cour: 'à ciel ouvert', escalier: 'à ciel ouvert', mur: 'à ciel ouvert', echelle: 'à ciel ouvert', dehors: 'à ciel ouvert', passage: 'à ciel ouvert', batiment: 'à couvert (les créneaux et le toit : à ciel ouvert)', tour: 'à couvert (le sommet : à ciel ouvert)', salle: 'à couvert', cave: 'à couvert', porte: 'sous voûte' };
const ENTREE = { 'maegor': 'maegor-vestibule', 'salle-trone': 'trone-nef' };      // un bâtiment découpé en pièces : on y entre par celle-ci
const SANS_LIEN = new Set(['mur-soutenement']);
{
  const par = new Map(lieux.map((l) => [l.id, l])), M = 0.715, long = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const moy = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const centre = (l) => { const f = l.forme; return f.rect ? [f.rect[0] + f.rect[2] / 2, f.rect[1] + f.rect[3] / 2] : f.cercle ? f.cercle.slice(0, 2) : l.au_point || moy(f.poly || f.ligne); };
  // Un lieu en ligne (galerie, courtine) se joint au point de la ligne le plus proche de l'autre lieu, et l'on compte
  // ce qu'il reste à parcourir jusqu'à son milieu : deux tours aux bouts d'une courtine sont séparées par toute sa longueur,
  // un escalier qui la touche en son milieu en est tout près.
  const surLigne = (p, q) => { let mieux = null, s0 = 0;
    for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, t = Math.max(0, Math.min(1, ((q[0] - ax) * (bx - ax) + (q[1] - ay) * (by - ay)) / (L * L)));
      const x = ax + t * (bx - ax), y = ay + t * (by - ay), d = Math.hypot(q[0] - x, q[1] - y); if (!mieux || d < mieux.d) mieux = { d, pt: [x, y], s: s0 + t * L }; s0 += L; }
    return mieux; };
  const vise = (l, autre) => { const p = l.forme.ligne; if (!p) return centre(l); const c = centre(autre), a = p[0], z = p[p.length - 1]; return Math.hypot(a[0] - c[0], a[1] - c[1]) <= Math.hypot(z[0] - c[0], z[1] - c[1]) ? a : z; };
  const bout = (l, autre) => { const p = l.forme.ligne; if (!p) return [centre(l), 0]; const r = surLigne(p, vise(autre, l)); return [r.pt, Math.abs(r.s - long(p) / 2)]; };
  const liens = [], vus = new Set();
  for (const [de, ...reste] of TOUCHE) for (let i = 0; i < reste.length; i++) {
    const vers = reste[i]; if (typeof vers !== 'string' || vers === '>') continue;
    const plus = {}; for (let k = i + 1; k < reste.length && (typeof reste[k] !== 'string' || reste[k] === '>'); k++) { const o = reste[k]; if (typeof o === 'number') plus.front = o; else if (o === '>') plus.sens = 'aller'; else Object.assign(plus, o); }
    if (plus.escalade) plus.sens = 'aller';
    const A = par.get(de), B = par.get(vers);
    if (!A || !B) throw new Error('liaison vers un lieu inconnu : ' + de + ' – ' + vers);
    const cle = [de, vers].sort().join('|'); if (vus.has(cle)) throw new Error('liaison en double : ' + cle); vus.add(cle);
    const [pa, ea] = bout(A, B), [pb, eb] = bout(B, A);
    const m = A.longueur_m || B.longueur_m ? (A.longueur_m || 6) / 2 + (B.longueur_m || 6) / 2 : (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) + ea + eb) * M;
    liens.push({ de, vers, m: Math.max(3, Math.round(m)), ...plus });
  }
  for (const [id, e] of Object.entries(ENTREE)) par.get(id).entree = e;
  for (const [id, e] of Object.entries(ETAT_DEPART)) par.get(id).etat = e;
  for (const [n, ids] of Object.entries(TRAJET)) for (const id of ids) { const l = par.get(id); if (!l || !l.secret) throw new Error('trajet ' + n + ' : lieu inconnu ou non secret : ' + id); l.trajets = [...(l.trajets || []), Number(n)]; }
  for (const l of lieux) { if (l.secret && !l.trajets) throw new Error('lieu secret sans trajet : ' + l.id); l.abri = l.niveau === 'sous' ? 'à couvert' : ABRI[l.genre] || 'à ciel ouvert'; }
  // tout lieu doit être joignable depuis la place de la barbacane
  const vois = new Map(); for (const l of liens) for (const [a, b] of [[l.de, l.vers], [l.vers, l.de]]) vois.set(a, [...(vois.get(a) || []), b]);
  const atteints = new Set(['place-barbacane']), file = ['place-barbacane'];
  while (file.length) for (const v of vois.get(file.shift()) || []) if (!atteints.has(v)) { atteints.add(v); file.push(v); }
  const perdus = lieux.filter((l) => !atteints.has(l.id) && !SANS_LIEN.has(l.id)).map((l) => l.id);
  if (perdus.length) throw new Error('lieux sans liaison : ' + perdus.join(', '));
  plan.liens = liens;
}
// ------------------------------------------------------------------ où écrire les noms (unités du plan), pour qu'ils ne se chevauchent pas
const NOM_EN = {
  'tour-ouest': [26, 292], 'tour-nord-ouest': [160, 28], 'tour-nord-est': [554, 32], 'tour-est': [590, 294], 'tour-sud-est': [474, 512], 'tour-sud': [250, 542], 'tour-sud-ouest': [80, 454],
  'poterne-nord': [296, 32], 'cour-conseil': [216, 188], 'allee-traitre': [272, 152], 'tour-cachots': [286, 124], 'pont-levis': [206, 328],
  'barbacane': [424, 20], 'grande-porte': [424, 78], 'salle-trone': [428, 290], 'grande-cuisine': [506, 250], 'donjon-cuisines': [502, 320], 'epee-blanche': [560, 374], 'bibliotheque': [478, 350],
  'puits': [190, 374], 'armurerie': [124, 344], 'cour-basse': [262, 462], 'prises-falaise': [528, 450], 'serpentine': [262, 336],
  'grand-puits': [186, 134], 'salle-mosaique': [322, 282], 'echelle-main': [398, 248], 'cachots-1': [306, 124], 'cachots-2': [306, 146], 'cachots-3': [314, 168], 'cachots-4': [308, 190],
  'bouche-egout': [56, 486], 'sortie-fleuve': [282, 566], 'issue-maegor': [126, 250],
};
// ------------------------------------------------------------------ les goulots : combien d'hommes de front (regles/donjon-rouge-2.md)
const FRONT = {
  'grande-porte': 8, 'poterne-porte': 1, 'poterne-nord': 1, 'serpentine': 4, 'pont-levis': 3, 'maegor-galerie': 3, 'trone-arriere': 1, 'porte-cachots': 1, 'degres-rempart-nord': 2, 'degres-rempart-est': 2, 'degres-rempart-conseil': 2, 'degres-rempart-ouest': 2, 'degres-rempart-sud': 2, 'portes-trone': 6, 'porte-roi': 1, 'degres-trone': 6, 'degres-cour-basse': 3,
  'mur-ouest': 2, 'mur-nord-bas': 2, 'mur-nord-milieu': 2, 'mur-nord-haut': 2, 'mur-nord-est': 2, 'mur-est': 2, 'mur-sud-est': 2, 'mur-sud': 2, 'mur-sud-ouest': 2,
  'allee-traitre': 3, 'promenade': 2, 'passage-douve': 4, 'echelle-main': 1, 'escalier-lit': 1, 'grille-mosaique': 1, 'prises-falaise': 1, 'bouche-egout': 1, 'sortie-fleuve': 1,
  'g-lit-puits': 1, 'g-puits-portes': 2, 'g-tourments-mosaique': 2, 'g-mosaique-portes': 2, 'g-portes-cuisines': 1, 'g-portes-cave': 2, 'g-egout': 1, 'g-fleuve': 2, 'boyau-ecoute': 1, 'issue-maegor': 1,
};
const DECOR = {
  'long-logis': 'toit-ardoise', 'salle-conseil': 'toit-ardoise', 'bibliotheque': 'toit-ardoise', 'logis-conseillers': 'toit-ardoise', 'chambres-nord': 'toit-ardoise',
  'casernes': 'toit-tuile', 'ecuries': 'toit-tuile', 'chenils': 'toit-tuile', 'grande-cuisine': 'toit-tuile', 'petite-cuisine': 'toit-tuile', 'armurerie': 'toit-tuile', 'greniers': 'toit-tuile', 'fort-angle': 'toit-tuile',
  'tour-main': 'toit-plomb', 'donjon-cuisines': 'toit-plomb', 'roukerie': 'toit-plomb', 'barbacane': 'toit-plomb', 'maegor': 'toit-plomb',
  'salle-trone': 'toit-plomb trone', 'septuaire': 'sept', 'bois-sacre': 'bois', 'serpentine': 'lacets', 'cour-armes': 'lice', 'pont-levis': 'pont',
};
const HUIS = {      // les portes des bâtiments : un point sur le mur, du côté de la cour qu'elles desservent
  'barbacane': [[424, 14]], 'long-logis': [[386, 80]], 'septuaire': [[372, 114]], 'casernes': [[470, 88], [498, 104]], 'ecuries': [[490, 128], [490, 150]], 'chenils': [[490, 185]],
  'tour-main': [[368, 255]], 'logis-conseillers': [[354, 292]], 'grande-cuisine': [[499, 268]], 'donjon-cuisines': [[494, 292]], 'bibliotheque': [[481, 334]], 'epee-blanche': [[507, 362]],
  'petite-cuisine': [[346, 374]], 'chambres-nord': [[226, 78]], 'salle-conseil': [[232, 114]], 'roukerie': [[172, 170]], 'armurerie': [[148, 349]], 'fort-angle': [[140, 390]], 'greniers': [[200, 424]],
};
// ------------------------------------------------------------------ l'intérieur des bâtiments (vue « Intérieurs ») : cloisons, escaliers, meubles, noms des pièces.
// Décor seulement : chaque bâtiment reste un seul lieu. Presque tout est inventé ; les livres donnent les pièces de Maegor, de la grande salle et de la tour de la Main.
const mur = (x1, y1, x2, y2, ...portes) => {      // une cloison, percée d'une porte de 6 à chaque distance donnée depuis son départ
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, r = (v) => Math.round(v * 10) / 10, m = []; let d = 0;
  for (const p of [...portes.sort((a, b) => a - b), null]) { const f = p == null ? L : p - 3; if (f > d) m.push(['m', r(x1 + ux * d), r(y1 + uy * d), r(x1 + ux * f), r(y1 + uy * f)]); d = p == null ? L : p + 3; }
  return m;
};
const suite = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat().filter(Boolean);
const DEDANS = {
  'maegor': [...mur(160, 248, 252, 248, 23, 69), ...mur(160, 262, 252, 262, 15, 46, 77), ...mur(206, 214, 206, 248, 26), ...mur(190, 262, 190, 306, 30), ...mur(222, 262, 222, 306, 30),
    ['e', 200, 266, 12, 14], ['c', 165, 219, 9, 13], ['c', 238, 219, 9, 13], ['o', 183, 217, 2], ['o', 229, 217, 2], ['c', 164, 296, 20, 4], ['a', 227, 268, 20, 30],
    ['t', 186, 236, 'Chambre du roi'], ['t', 231, 236, 'Reine, nourricerie'], ['t', 206, 256.5, 'Galerie'], ['t', 175, 280, 'Gardes'], ['t', 206, 298, 'Vestibule'], ['t', 237, 284, 'Bal de la Reine']],
  'salle-trone': [...mur(396, 378, 460, 378, 32), ['a', 424, 244, 8, 114], ['a', 413, 359, 30, 17], ...suite(7, (i) => [['o', 408, 254 + 16 * i, 1.8], ['o', 448, 254 + 16 * i, 1.8]]),
    ...suite(6, (i) => [['c', 399, 260 + 16 * i, 6, 2], ['c', 451, 260 + 16 * i, 6, 2]]), ['t', 416, 250, 'Galerie'], ['t', 428, 300, 'Grande salle'], ['t', 428, 356, 'Trône de Fer'], ['t', 444, 384, 'Porte du roi']],
  'tour-main': [...mur(354, 232, 354, 278, 23), ['v', 361, 240, 5], ...suite(2, (i) => [['c', 327, 240 + 6 * i, 22, 2], ['c', 327, 264 + 6 * i, 22, 2]]), ['o', 324.5, 255, 2], ['t', 338, 256.5, 'Petite salle'], ['t', 361, 270, 'Garde']],
  'septuaire': [...suite(7, (i) => { const t = Math.PI * (0.5 + (2 * i + 1) / 7); return [['c', Math.round(349 + 13 * Math.sin(t) - 2), Math.round(114 - 13 * Math.cos(t) - 2), 4, 4]]; }), ['c', 340, 108, 2, 12], ['c', 345, 108, 2, 12], ['c', 352, 108, 2, 12], ['c', 357, 108, 2, 12], ['t', 349, 131, 'Sept autels']],
  'barbacane': [...mur(414, 14, 414, 58, 22), ...mur(434, 14, 434, 58, 22), ['v', 399, 21, 4.5], ['c', 440, 40, 12, 6], ['o', 446, 24, 3], ['t', 403, 42, 'Garde'], ['t', 445, 34, 'Treuil'], ['t', 424, 37, 'Voûte']],
  'long-logis': [...mur(322, 84, 378, 84, 8, 24, 40, 54), ...mur(338, 70, 338, 84), ...mur(354, 70, 354, 84), ...mur(370, 70, 370, 84), ...suite(4, (i) => [['c', 324 + 16 * i, 72, 5, 8]])],
  'casernes': [...suite(7, (i) => [['c', 474 + 7 * i, 74, 4, 9], i === 3 || i === 4 ? null : ['c', 474 + 7 * i, 93, 4, 9]]), ['c', 521, 84, 3, 12], ['t', 496, 90, 'Dortoir']],
  'ecuries': [...suite(6, (i) => mur(512, 118 + 8 * i, 528, 118 + 8 * i)), ...mur(512, 110, 512, 168, 4, 12, 20, 28, 36, 44, 52), ['c', 492, 160, 8, 6], ['t', 501, 141, 'Stalles']],
  'chenils': [...suite(3, (i) => [...mur(500 + 8 * i, 174, 500 + 8 * i, 181), ...mur(500 + 8 * i, 189, 500 + 8 * i, 196)]), ['t', 512, 186.5, 'Chenils']],
  'logis-conseillers': [...mur(348, 292, 348, 314, 11), ...mur(360, 292, 360, 314, 11), ['e', 351, 304, 6, 8], ['c', 326, 294, 6, 9], ['c', 376, 294, 6, 9], ['t', 336, 308, 'Logis'], ['t', 371, 308, 'Logis']],
  'grande-cuisine': [['c', 474, 242, 14, 5], ['c', 492, 242, 14, 5], ['c', 510, 242, 14, 5], ['c', 482, 254, 32, 5], ['o', 522, 260, 3], ['o', 476, 262, 2.5], ['t', 486, 251.5, 'Âtres']],
  'donjon-cuisines': [...mur(500, 292, 500, 326, 17), ['v', 509, 300, 4.5], ['c', 476, 302, 16, 5], ['t', 485, 318, 'Salle basse'], ['t', 509, 318, 'Cellier']],
  'bibliotheque': [...suite(5, (i) => i === 2 ? [] : [['c', 468 + 6 * i, 342, 2, 14]]), ['c', 478, 346, 6, 8]],
  'petite-cuisine': [['c', 328, 391, 14, 5], ['c', 350, 384, 12, 4], ['o', 361, 393, 2.5]],
  'chambres-nord': [...mur(218, 62, 218, 78, 11), ...mur(234, 62, 234, 78, 11), ['c', 206, 64, 8, 5], ['c', 238, 64, 8, 5]],
  'salle-conseil': [...mur(220, 96, 220, 132, 18), ['c', 185, 111, 26, 6], ['o', 227, 108, 1.6], ['o', 227, 120, 1.6], ['o', 178.5, 114, 2], ['t', 198, 106, 'Conseil'], ['t', 226, 128, 'Sphinx']],
  'roukerie': [...mur(150, 150, 150, 190, 20), ['v', 135, 157, 4.5], ['c', 154, 180, 12, 5], ['c', 130, 178, 6, 9], ['t', 139, 172, 'Mestre'], ['t', 161, 160, 'Étude']],
  'armurerie': [...suite(5, (i) => [['c', 108 + 7 * i, 339, 2, 10]]), ['o', 112, 356, 2.6], ['c', 120, 354, 8, 4], ['t', 134, 358, 'Forge']],
  'fort-angle': [...mur(122, 372, 122, 408, 18), ...mur(100, 390, 122, 390, 11), ['v', 106, 378, 4], ['c', 102, 398, 6, 8], ['t', 111, 404, 'Suite'], ['t', 131, 382, 'Salle']],
  'greniers': [...suite(6, (i) => [['o', 184 + 6 * i, 437, 1.9], ['o', 184 + 6 * i, 443, 1.9]]), ['t', 200, 432, 'Grains']],
  'tour-cachots': [...mur(248, 98, 280, 98, 16), ['t', 264, 92, 'Geôliers']],
};
const COURT = { 'casernes': 'Casernes', 'cour-basse': 'La cour basse', 'cachots-1': 'Cachots I', 'cachots-2': 'Cachots II', 'cachots-4': 'Les tourments', 'grande-porte': 'Grande porte' };
for (const l of lieux) {
  delete l.etiquette; delete l.ancre;
  if (NOM_EN[l.id]) l.nom_en = NOM_EN[l.id];
  if (FRONT[l.id]) l.front = FRONT[l.id];
  if (DECOR[l.id]) l.decor = DECOR[l.id];
  if (HUIS[l.id]) l.huis = HUIS[l.id];
  if (DEDANS[l.id]) l.dedans = DEDANS[l.id];
  if (l.secret) l.connu_de = [];      // caché à tous tant que l'arbitre n'a pas dit qui le connaît (connu_de: ['verts'], ['noirs', 'verts']…)
  if (COURT[l.id]) { l.note = [l.id === 'casernes' ? 'les manteaux d’or' : '', l.note].filter(Boolean).join(' ; ') || undefined; l.nom = COURT[l.id]; }
}
for (const id of [...Object.keys(NOM_EN), ...Object.keys(FRONT), ...Object.keys(COURT), ...Object.keys(DECOR), ...Object.keys(HUIS), ...Object.keys(DEDANS)]) if (!lieux.some((l) => l.id === id)) throw new Error('lieu inconnu : ' + id);
const ids = new Set();
for (const l of lieux) { if (ids.has(l.id)) throw new Error('identifiant en double : ' + l.id); ids.add(l.id); }
fs.writeFileSync(new URL('../donnees/donjon-rouge-2.json', import.meta.url), JSON.stringify(plan, null, 1));
console.log(plan.liens.length, 'liaisons ;', lieux.length, 'lieux,', lieux.filter((l) => l.origine === L).length, 'placés d\'après les livres');
