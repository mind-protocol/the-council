# Journal de l'arbitre — la prise de Port-Réal (seconde partie)

## Tour 01 — approche, de l'aube à la treizième heure du premier jour (tour sans combat)

- Jugé : les dix ordres de Daemon sont reçus (les Noirs commandent par cavaliers, le souverain n'a pas de plafond et le serveur ne les a pas écartés). En approche, un ordre parvient dans le tour (livret, ch. 13), mais un ordre porté par l'eau ou dans la ville fermée court un risque, qu'on tire : **barque d'ordres vers l'escadre, les barques et Orties, 6+ → 11, arrivée** ; **coureur vers le réseau de Mysaria, 6+ → 5, retardé d'un tour** (le réseau reste terré, l'ordre lui parvient au tour 2). Les ordres « à la nuit tombée » (coupe-jarrets, barques, fuite de Maelor, boutre) valent au tour 2 : le tour finit à la 13e heure, avant la nuit. Orwyle garde ses corbeaux jusqu'à la nuit, comme sa condition le veut, puisque Caraxès tournait au nord et à l'ouest : rien n'est parti ce tour, `corbeau_parti_au_tour` reste vide.
- Jugé : la reine Helaena tente de monter Dreamfyre (tirage de mise en place : 7, il fallait 10 ; ses enfants ne sont pas menacés). Elle échoue, Dreamfyre reste à la chaîne et la reine rentre au château avant midi. Maçons : murer deux passages et barrer une poterne en une demi-journée, à 150 hommes, est « probable » : **6+ → 5**. L'escalier des caves et le haut du boyau sont murés, la poterne de l'ouest est barrée ; la porte ferrée du bas du boyau (côté entrepôt) reste à finir au tour 2. Larys garde la poterne de l'ouest comme seule sortie (barrée de l'intérieur, dix gardes jurés). Le trésor est réparti en trois lots cachés (caves de la tour de la Main, Maegor, tour de la cuisine) : désormais, la prise d'un de ces lieux ne livre qu'un tiers du trésor. Poterne oubliée des Noirs (rues de la poterne) : travailler à la poterne voisine n'est pas une fouille d'un tour entier, donc **pas de découverte**.
- Règle tenue pour la suite : tant que l'alarme n'est pas donnée au château, aucune personne ne fuit (livret, ch. 14). Le départ de Maelor, ordonné pour la nuit, ne se fera donc pas au tour 2, et les Verts le savent. Vues : le script ne montrait pas une ligne de 2 000 hommes en rase campagne à 550 m d'une porte en plein jour, parce que la plaine du nord n'est pas voisine du secteur de la porte. Je l'ai donc forcé par des retouches (`etat/vision.json`, jusqu'au tour 1), comme la cavalerie de la route de Rosby, et j'ai donné du « vague » aux garnisons des portes vues par les Noirs. Aucune autre jet ce tour.

## Tour 02 — approche, de la 13e heure du jour 1 à l'aube du jour 2

- **Commandement.** Les lettres de la reine sont des messages : elles ne valent qu'au tour 3, quand les commandants les auront lues. Cette nuit, les batailles suivent donc les ordres de Daemon. Ceux-ci remplacent ses ordres du tour 1, qui étaient des ordres de lieutenant et non de la reine : les coupe-jarrets font les rondes au lieu de reconnaître la porte de Fer. Un cavalier qui longe le faubourg de Rosby sous le trait de la porte de Fer joue le cas « à portée de trait » : 5+ pour passer (8, 7, 6 : tous arrivent). Un ordre de Daemon donné « dans la matinée » alors que le tour commence l'après-midi s'exécute dès l'après-midi, selon son but. En approche, les ordres des Verts dans leur propre ville arrivent dans le tour (même règle qu'au tour 1), quoi qu'en dise le moteur pour la Garde de maison (7).
- **L'alarme ne se décrète pas.** Elle n'est donnée que par une porte tombée ou un feu dans les murs (ch. 14). Otto peut mettre la garnison sur le pied de guerre, mais les personnes ne fuient pas : la fuite de Maelor est refusée, et Otto sait désormais ce qu'il faudrait. **Porte étayée** (hors livret ; ch. 8 dit seulement qu'étayer suit la règle de la barricade) : un tour entier, hors du contact, par un pion, donne +2 points, une fois (porte des Dragons : 12). La barricade de la Garde de maison (8) est enregistrée. Les corbeaux d'Orwyle partent à la nuit (`corbeau_parti_au_tour` = 2) ; aucun dragon noir ne patrouillait au nord cette nuit-là, donc pas d'interception à tirer.
- **Dés.** Coureurs des Hommes d'armes (4) au trait de la porte des Dragons : 6 sur 6+, garde de maison identifiée. Réseau de Mysaria : 5 sur 6+, **fait faux** (« seul le Guet garde la porte de Fer »), donné à la reine comme vrai. Coup de main des chasseurs de dragons, de nuit, contre un camp aux écoutes : « incertain », 8+ → 8, ils arrivent. Volée : 2d6 + 3 − 3 → 7, aucune blessure. Pas de riposte : Daemon applique sa propre condition, s'élever et se reposer plus au nord. Rondes contre des fuyards dispersés : 8+ → 7, personne n'est pris. Règle à réutiliser : **une troupe discrète qui approche de nuit à 150 m d'un dragon posé, dans un camp gardé par des rondes, passe sur 8+ ; sans rondes, sur 6+.**

## Tour 03 — approche, de l'aube à la 13e heure du jour 2

- **Commandement.** Les ordres « à la nuit tombée » (marche du centre et du tir, Hommes d'armes (3)) valent au tour 4. Les coupe-jarrets avaient l'ordre de partir « immédiatement » : ils reconnaissent donc de jour. Règle : **une troupe discrète qui reconnaît de jour une porte gardée, à couvert, passe sans être vue sur 6+.** Coupe-jarrets (1) : 2, découverts sous le mur. Le tir de la Garde de maison (7) ne fait rien, mais le contact leur fait voir la garde de maison. Coupe-jarrets (2) : 5, repérés après un coup d'œil partiel. Les Chasseurs de dragons (2) s'embusquent à la Fosse dans le tour (en approche, les ordres arrivent dans le tour, quoi qu'en dise le moteur). Les rapports des coupe-jarrets vont droit à la reine à Hauteborne, puisque l'ordre de Daemon le prévoyait.
- **Les oreilles de Larys**, sans réseau acheté : un fait juste sur 8+ (« incertain »), sinon des rumeurs. 8 : les Verts apprennent que des gens de Mysaria questionnent sur la porte de Fer et sur un sergent. L'atout « porte achetée » n'est pas découvert pour autant : il faudrait encore un ordre vert qui cherche ce sergent, à juger alors. Maçons : un détachement étaye la porte de la barbacane (+2, comme au tour 2) pendant que le gros barricade la cour. Les maçons dressent une barricade même s'ils ne sont qu'une poignée, ils peuvent donc faire les deux dans le tour.
- **Parlementaires.** Le pli d'Alicent (tour 2) et celui d'Otto (tour 3) parviennent à la reine, qui est dans le même secteur que la ligne. Aucune réponse : personne ne va au rendez-vous de midi.

## Tour 04 — approche, de la 13e heure du jour 2 à l'aube du jour 3

- **Marche de nuit sans guide du pays** (ch. 5 : 8+ ou la colonne s'égare). Avoir ses propres coureurs en tête ne compte pas comme un guide ; il faut un habitant ou le réseau. Sur un échec, la colonne fait halte à mi-chemin et repart au jour, selon sa consigne. Centre : 5, tir : 7, les deux sont égarés. Les lettres de la reine (assaut à la porte des Dragons) sont des messages : lues au tour 5.
- **Le sergent acheté.** Larys le cherche à partir du fait appris au tour 3 : « probable », 6+ → 10, identifié, saisi, il avoue. **L'atout « porte achetée » est éteint et révélé aux Verts.** Il était de toute façon inutilisable tant qu'une garde de maison (qualité 4) tenait la porte. Agents du Ver blanc : 8+ → 5, ils filent. **Porte condamnée** (hors livret) : étayage +2 et voûte comblée +2, chacun une fois, par un pion de maçons en un tour, hors du contact. Porte de Fer : 14 points, herse baissée. Ce n'est pas la « porte murée » de l'atout (16 points, ne s'ouvre plus) : elle se force encore.
- **Helaena** retente sa chance : le tirage de mise en place (7 sur 10+) vaut pour toute la partie tant que ses enfants ne sont pas directement menacés ; il ne se rejoue pas. **Changement à la table** pendant le tour : `partie.json` a désormais un siège « capitaines » (deux souverains, Daemon tenu par un humain), et l'ost des Conflans de Daemon est apparu dans la plaine du couchant. Ce tour a été résolu sous l'ancienne règle du lieutenant, puisque la feuille de Daemon était celle des commandants. La nouvelle règle vaudra à partir du tour 5.

## Tour 05 — approche, de l'aube à la 13e heure du jour 3 (sans combat)

- Jugé : la feuille de Daemon reste celle des commandants (ordres « j'improvise » ou « j'exécute l'ordre de la reine »). Le centre et le tir reviennent devant la porte des Dragons ; aucune des trois flammes, donc pas d'assaut. La lettre de la reine à la cavalerie sera lue au tour 6. Les ordres des Verts arrivent dans le tour, comme en approche depuis le tour 1.
- Jugé : l'« armée de secours sur la rive sud » qu'Otto veut faire passer par la Gadoue n'existe pas (rien dans la vérité ; l'ost du roi est à trois jours et demi). Les bateaux réquisitionnés vont au Bac-du-Roi et n'y trouvent personne ; les Verts l'apprennent. Larys prépare la sortie par le fleuve sans faire bouger la cour (pas d'alarme).
- Aucun dé ce tour.

## Tour 06 — l'assaut commence (3e jour, 13e heure, une heure jouée)

- **Passage à l'assaut.** Les trois flammes de Syrax sont données dès le début du tour : c'est le signal convenu du centre, qui attaque la porte au bélier. Comme un tour long s'arrête au premier contact, ce tour d'approche est arrêté au bout de **la première heure d'assaut** (`fin-de-tour --heures 1`). On passe directement en phase `assaut`, sans phase `plan`, puisque l'assaut est lancé ; durée du tour suivant : 1 heure. Les ordres verts qui tombaient plus tard (crépuscule, nuit) n'ont pas joué : ils restent en attente, à reprendre par les feuilles suivantes.
- **Sapeurs** : 1d3 + 1 à la main (l'outil `porte` n'a pas de moyen « sape »), points et compte de sape tenus dans `portes."La porte des Dragons".sape`. Les mantelets annulent le +2 du tir du rempart sur le bélier comme sur les sapeurs : je n'ai pas relancé le tir proposé par l'outil, puisque la garde avait déjà tiré dans l'heure. Les maçons arrivés au contact ne peuvent ni étayer ni murer la porte (ch. 8).
- **Ordres « au tour suivant » du moteur.** Les Arbalétriers (2) partent de la porte de Fer : 48 minutes de route après le messager, ils arrivent à l'heure suivante. En assaut, je reprends désormais les délais du moteur.

## Tour 07 — 3e jour, 14e heure (assaut)

- **Deux souverains et Caraxès.** L'ordre de la reine à Caraxès ne vaut rien par lui-même (Caraxès est à Daemon). Mais l'ordre de Daemon garde le dragon « prêt à partir dans l'instant à sa parole » : la passe basse se fait donc, au titre de l'ordre de Daemon. Il n'y a ni scorpion ni batterie à portée.
- **Mettre le feu aux mantelets sans dragon** (hors livret) : poix, fagots et pots à feu jetés d'en haut sur des mantelets au pied du mur, « incertain », 8+. Réussi, les mantelets sont perdus ; le bélier et les sapeurs reprennent le +2 du tir du rempart à l'heure suivante, si l'assaut s'y poursuit. Cette fois : 9. **La porte tombe la même heure** : bélier 4 et sape 2 (porte à 0, écrite à la main, car l'outil `porte` ne connaît pas la sape). L'alarme est donnée à la main (`alarme_au_chateau`, tour 7) ; `fin-de-tour` a fait les préparatifs.
- Une porte qui tombe à la fin de l'heure ne s'ouvre qu'à l'heure suivante : personne n'entre ce tour.

## Tour 08 — 3e jour, 1re heure de la nuit

- **Lumière du feu** : des mantelets en feu au pied d'une porte (feu ponctuel de niveau 1) éclairent la voûte et le châtelet. Les tirs sur cette zone n'ont pas le −2 de nuit (comme pour un secteur qui brûle).
- **La rue derrière une porte enfoncée** : la colonne qui passe la voûte est « en colonne dans une rue » (+2) sous les tireurs des fenêtres et du châtelet (+1 en hauteur). Tant qu'elle n'attaque pas la barricade, il n'y a pas de combat ; seulement des tirs.
- **Messagers montés des Verts** : Otto désigne lui-même deux ordres (Gardes (4) et (3)), qui partent sans délai (livret ch. 13). Ses autres ordres suivent les délais du moteur.

## Tour 09 — 3e jour, 2e heure de la nuit

- **Vhagar rappelé** : « le tour d'assaut tiré » se compte **en tours d'assaut** depuis le premier (tour de jeu 6 = 1er tour d'assaut). Le rappel tiré à 5 tombe donc au **tour de jeu 10**. Ordonné au tour 9, il est sans effet ; l'atout reste entier.
- **Caraxès, deux souverains** : la reine ne peut pas ordonner le dragon de Daemon. La « carte blanche » renvoie au jugement de Daemon, dont l'ordre du tour est de rester en réserve : le dragon reste au sol.
- **Escaliers d'une tour défendue, montés de l'intérieur** : combat en « ruelle » (70 engagés), avec `--montee` et −1 pour les portes de tour barrées et les escaliers à vis. **Fuite** : Larys qui prépare la fuite mais reste au château ne donne pas le +3 (« les accompagne ») ; l'escadre à l'embouchure ferme le fleuve, −2 (l'outil l'applique). Maelor : 2 → arrêté en chemin.

## Tour 10 — 3e jour, 3e heure de la nuit

- **Vhagar arrive** à la fin du tour 10 (5e tour d'assaut, ordonné) : l'atout est servi. Je ne le révèle pas, puisque les Noirs ne l'ont pas encore vu. La ligne « corbeau… Vhagar ne reviendra pas » de `fin-de-tour` vient du tirage ordinaire, que l'atout remplace. **Cloches d'alarme** : servi sur la première escalade de nuit, sans effet visible (aucune surprise à annuler), non révélé.
- **Surprise de nuit** d'une bande légère sur une troupe dispersée en marche : +2 MJ au combat, comme l'embuscade. Une troupe dont l'ordre dit « découverts, rompre » rompt après le premier choc, même si elle a bloqué. **Échelles prises à une autre troupe** : on les inscrit sur le pion qui les porte (Hommes d'armes (3)).
- **Fuite** : un groupe ne teste qu'une fois tous les deux tours d'assaut (ch. 14). Maelor, testé au tour 9, ne peut pas retenter au tour 10. Jaehaera : 5, arrêtée.

## Tour 11 — 3e jour, 4e heure de la nuit

- **Interception de nuit** d'un dragon par un autre qui décolle au même moment (hors livret) : 2d6, 2-3 surpris au sol (duel sur dragon posé), 4-7 rencontre en l'air, 8+ ils se manquent dans le noir. Ici 5 : rencontre en l'air, sans duel, car aucun des deux camps ne le voulait (Vhagar rompt devant deux dragons ; les Noirs ne combattent pas sous les engins). L'atout « Vhagar rappelé » est révélé.
- **Deux souverains** : un ordre de la reine à Caraxès vaut quand l'ordre propre de Daemon le fait primer (« tout ordre nouveau de la reine prime »). **Flèches** : les réserves du camp portées au tir le remettent à 12 volées. **Vivres** : la Grange-aux-Dîmes a été prise et payée (`terrain.grange-dimes.vivres_pris`), sans colère.
- **Fuite** : Maelor, 7 → caché en ville. J'ai inventé pour Larys une cause à l'arrêt de Jaehaera (une ronde de bateliers), puisque son ordre demandait la cause ; ce n'est que de la couleur, sans autre effet.

## Tour 12 — 3e jour, 5e heure de la nuit

- **Une passe de feu sur des troupes contiguës** : une seule action « brûler » prend deux compagnies serrées l'une derrière l'autre (30 m) dans la même ligne de passe, avec les mêmes pertes et le même test de moral pour chacune. Une troisième troupe à plus de 100 m de la ligne n'est pas prise ; elle teste seulement en voisin.
- **Lueur d'un feu hors les murs** : elle n'éclaire pas la rue derrière la voûte (malus de nuit maintenu dedans), à la différence des mantelets qui brûlaient sous la porte même.
- **Un plan de fuite qui repose sur un ordre pas encore arrivé** (la barque de la Garde (6)) : le test a lieu quand même, sans aide. Jaehaera : 5, arrêtée. Caraxès, dont l'ordre attend le jour, reste au sol tant que la nuit dure (jusqu'au tour 17).

## Tour 13 — 3e jour, 6e heure de la nuit

- **Passage des Verts au commandement par cavaliers** : les ordres d'Otto du tour 12 qui devaient arriver « au tour suivant » arrivent bien au tour 13 et priment sur l'improvisation des capitaines (« faute d'ordre de ser Otto »). Les arbalétriers attendent donc la lueur d'un feu, comme Otto l'avait écrit.
- **Deux dragons qui se croisent de nuit sans se chercher** (hors livret) : 2d6, 2-7 ils se voient avant l'action basse, 8+ non. Ici 7 : Vhagar voit deux dragons en l'air et rompt sans cracher, selon sa condition. Un dragon qui rompt avant son action lourde ne dépense pas d'endurance.
- **Ralliement** : le capitaine d'une bataille n'est pas un « chef nommé » (ch. 10). Des archers en déroute sans la reine, Daemon ou un capitaine de renom auprès d'eux restent en déroute ; ils peuvent gagner leur issue. **Pavois** taillés ou portés : on les inscrit sur le pion qui les garde, ils valent mantelets pour une compagnie à l'assaut. Fuite : Maelor 6 (caché), Helaena 11 (sortie).

## Tour 14 — 3e jour, 7e heure de la nuit

- **Dragon qui plonge de nuit sur des dragons posés et gardés** (hors livret) : 2d6, 2-4 il les prend au sol (`duel --pose --garde`), 5-9 ils se lèvent avant la passe, 10+ il les manque. Ici 6 : ils se lèvent. **Poursuite d'un dragon qui rompt vers ses scorpions** : 2d6, 8+ rattrapé avant la portée des batteries (duel), sinon il s'abrite. Ici 6. Ni l'un ni l'autre ne dépense d'endurance.
- **Les ordres des commandants de bataille** (feuille du lieutenant ou des capitaines) valent tout de suite pour les troupes qui sont avec leur commandant, quel que soit le délai que le dossier calcule depuis le souverain.
- **Erreur d'arbitre** : un `fuite --essai` jette réellement les dés. Le jet d'Alicent (11) a donc été pris tel quel et appliqué à la main, sans relance. L'escorte de la Garde Royale ne compte que si l'ordre l'emmène (Alicent : deux hommes sûrs, pas de +1) → 9, sortie. Désormais, pas d'`--essai` sur une fuite.

## Tour 15 — 3e jour, 8e heure de la nuit

- **Tir de nuit** : le −2 « fumée, nuit » de la table de tir se donne par `--mod -2` (l'outil ne le met pas seul ; oublié au tour 14, sans effet sur le résultat). Poix et pierres par les assommoirs sur une troupe sous la voûte derrière ses pavois : `--cible-abritee`, 120 exposés.
- **Réseau de Larys** : sur les passages qu'il mène lui-même (qui est passé, qui attend), il sait sans jet ; le jet de 8+ ne vaut que pour l'ennemi. Ici 6 : rien. Maelor : 8, caché ; prochain test au tour 17.
- Attention : relancer `vues.mjs` dans le même tour fait varier le compte des rapports de cavaliers remis. Ne le lancer qu'une fois, après toutes les retouches.

## Tour 16 — 3e jour, 9e heure de la nuit

- Tour calme. La Garde (3) : poix de nuit sur la voûte (−2), 2, sans effet. Pavois : environ 210 sous la voûte.
- Les archers en déroute ne se rallient pas sans chef nommé ; la promesse de la reine (venir au matin) ne compte qu'à sa venue.

## Tour 17 — 3e jour, 10e heure de la nuit (aube du jour 4 en fin de tour)

- **Vivres pris à une ferme** (ch. 5 bis) : `fin-de-tour` ne les compte pas. Les 6 jours-mille de la Grange-aux-Dîmes couvrent l'aube du jour 4 pour les ~1 500 Noirs hors les murs : moral rendu à la main (+1) aux Coupe-jarrets (1) et (2), aux Levées (1) et (2), aux Chevaliers (1) et (2) et au train. Il reste environ 3 jours-mille, noté sous `terrain.grange-dimes`. À l'aube suivante, compter de même.
- Fuite de Maelor : 3, arrêté ; ramené dans Maegor (condition d'Otto). Poix de la Garde (3) : −1, sans effet.
- Chronologie : le tir des arbalétriers annoncé n'a pas lieu (leur condition interdit la volée sur une rue vide) ; Caraxès « face à un dragon en vol dans la plaine du nord » est faux (Vhagar était au-dessus du Donjon Rouge).

## Tour 18 — 4e jour, 1re heure

- **« Supprimer une défense » est un feu de dragon sur l'ouvrage** : il déclenche les conditions adverses écrites « si un dragon brûle le châtelet ». Ici, repli de toute la bataille verte de la porte des Dragons.
- **Moral d'une escadre qui perd des nefs** : l'outil ne compte pas les nefs perdues comme des pertes et la dit « intacte ». Une escadre qui a perdu des nefs part en déroute sur un raté de 4 (ch. 10) : corrigé à la main (moral 4, fuite au large).
- **Obstacle abandonné** : une troupe à qui l'ordre interdit « d'attaquer la barricade » peut l'occuper vide de sa propre initiative (jet d'audace 8+ quand l'ordre est prudent). Hommes d'armes (2) : 10.
- Les dragons qui veillent haut sans engager ne dépensent pas d'endurance (Syrax, Voleur-de-Moutons).

## Tour 19 — 4e jour, 2e heure (tour sans combat)

- Syrax et Voleur-de-Moutons n'engagent pas : leurs ordres exigent Caraxès, que l'ordre de Daemon garde au nord de la Fosse. Des dragons qui tournent haut sans engager n'essuient pas de scorpions et ne dépensent rien.
- Fuite de jour de Maelor et Jaehaera : la Garde (6) garde l'ordre de son capitaine (« aucune barque de jour ») tant qu'elle n'a pas lu la lettre d'Otto ; les enfants retournent dans Maegor, sans jet. Dreamfyre reste à la chaîne : il n'y a pas d'ennemi sur la colline.

## Tour 20 — 4e jour, 3e heure

- **Déchaîner un dragon à la Fosse** (hors livret) : 2d6, 7+ les gardiens finissent avant que l'ennemi n'atteigne les portes. Ici 7, réussi.
- **Dragon libre sans cavalier** (hors livret) : 2d6, 2-5 il reste tapi dans sa fosse, 6-9 il fuit loin de la ville, 10-12 il fond sur la troupe la plus proche. Dreamfyre : 5, elle reste. Une troupe noire qui tient les portes sans entrer ne la prend pas encore : « Dreamfyre prise vivante » (+3, ch. 15) demande un geste de prise, à juger quand il sera ordonné.
- Pour rattacher le chef d'une bataille à une autre, il faut dissoudre la sienne d'abord (verts-b4 → Garde (5) dans verts-b2).

## Tour 21 — 4e jour, 4e heure

- **Course de dragons au même instant** : 2d6, 7+ le plus proche du but (Vhagar, 800 m) agit avant que les dragons ennemis (1,5 km) n'arrivent. Ici 7. Retour sous les batteries sur 800 m : rattrapé sur 10+ (6).
- **Feu de dragon sur une esplanade dans les murs** : troupe à découvert (feu × 4 %) ; le prix du feu dans les murs ne s'applique qu'aux rues, remparts, bâtiments et quartiers. Le second feu, celui de Dreamfyre sur des hommes réfugiés sous les toits, s'y applique.
- **Dragon libre provoqué** : même table qu'au tour 20, +2 si le feu frappe à ses portes. Dreamfyre : 11, elle sort et frappe. **Dragon sans cavalier en duel** : expérience 0. L'outil marque « cavalier mort » même quand personne n'est en selle : corrigé à la main.
- **Initiative de cavaliers de dragon devant un dragon ennemi qui attaque leurs hommes** sans que leur ordre le prévoie : 8+. Ici 8. Dreamfyre est abattue : pas de « prise vivante ». La colère de la Guilde, où elle est tombée, va contre le camp qui l'a abattue.

## Tour 22 — 4e jour, 5e heure (forme courte)

- Rhaenys passe au feu 2 en fin d'heure : le centre sort plutôt que de perdre 10 %. La Fosse, de pierre, est fermée et barrée ; elle n'est pas « tenue » tant que personne n'est à ses portes.
- Larys « fait parler la ville » : 8+ pour tourner la colère de Rhaenys contre les Noirs ; 7, rien. Vhagar se repose hors carte au sud-est.

## Tour 23 — 4e jour, 6e heure (forme courte)

- Un dragon au repos hors de vue (Vhagar, loin au sud-est) n'est pas trouvé par des dragons dont l'ordre n'est pas de le chercher (Syrax et Voleur-de-Moutons couvrent l'embouchure). Pas de jet.
- Barricade des sapeurs au pied de Rhaenys (`barricader`) ; Caraxès retrouve 4/4 au repos. Les archers restent en déroute : aucun chef nommé n'est venu à eux.

## Tour 24 — 4e jour, 7e heure (forme courte)

- `executer.mjs` plante (`court` utilisé avant sa définition, ligne 151) : mouvements faits à la main avec `poser`.
- L'ordre de la reine à Caraxès (lu au ticket t24 comme « marcher vers l'embouchure ») arrive au tour 25 : non appliqué. Voleur-de-Moutons attend Caraxès posé sur la grève de la baie.
- La porte des Dragons ne garde plus que le train et les Coupe-jarrets (2) : le reste des Noirs est au rempart du levant, sur la lettre de la reine.

## Tour 25 — 4e jour, 8e heure (forme courte)

- Ordre de la reine arrivé par cavalier à Caraxès : prime sur la réserve de Daemon. **Chasse d'un dragon posé hors de vue** (hors livret) : quadriller haut est une action légère (pas d'endurance) ; 2d6 +1 si deux dragons, 10+ trouvé, 8-9 aperçu de loin, 2-7 rien. Dé 5 (+1 = 6) : rien. Les deux dragons finissent l'heure en vol au-dessus de la rive sud.
- Archers en déroute : la reine posée près de Syrax à 200 m de Hauteborne n'est pas « au contact » ; il faut qu'elle aille parmi eux un tour entier pour le test de ralliement.
- Météo de fin-de-tour : pluie battante, vent du nord-est ; les dragons, à près de 2 km de la Gadoue sous la pluie, ne sont pas vus des Verts.

## Tour 26 — 4e jour, 9e heure

- **Chasse de Vhagar** : la vue des Noirs ne le plaçait pas ; Daemon a visé l'essart du Bac (ferme à bétail) par déduction, et Vhagar y est posé à 250 m. Un dragon de taille 5 posé à 250 m d'un point qu'on survole, de jour, même sous la pluie, est trouvé : pas de jet. Voleur-de-Moutons loyal (tirage 12) : il suit. `duel --pose`, +2 de surprise (non gardé) : 26 contre 24, indécis ; Caraxès blessé, Vhagar non.
- **Un seul assaut par heure** : le duel est l'action lourde du tour, il ne reprend pas dans la même heure. La condition de Daemon (« si la première passe tourne mal, ne pas recommencer ; remonter et le suivre ») joue : les deux dragons restent haut au-dessus de lui. Vhagar est à 0 d'endurance : il se repose deux tours, ou se refait en un tour au bétail de l'essart (initiative d'Aemond, à juger au tour 27).
- **Harangue de la reine** (ticket laissé : aucun verbe) : Syrax posée parmi les archers toute l'heure, chef nommé au contact hors de vue de l'ennemi, donc test de ralliement à moral +1. Archers (2) 3 ≤ 3 : ralliés, ébranlés ; Archers (1) 6 : en déroute. La suite (se poser au rempart du levant) se fera au tour 27.

## Tour 27 — 4e jour, 10e heure

- **Ordre écrit sans chemin, donné de vive voix** : l'ordre de la reine à Voleur-de-Moutons « n'est pas parti » (fleuve), mais elle vole elle-même jusqu'à lui (ordre à Syrax) : arrivée, elle le donne à la voix. Daemon s'était lié à « trois dragons ensemble » : condition remplie, il attaque.
- **Duel à trois** contre Vhagar posé, `--garde` (déjà surpris ; Aemond éveillé, dragons ennemis au-dessus de lui depuis une heure) : 24 contre 22, indécis ; Caraxès 2e blessure, Vhagar 1re. Un dragon à 0 d'endurance posé se bat au sol sans malus (livret muet) ; il ne peut ni décoller ni fuir. Après le duel : Caraxès rompt (arrêt de Daemon), Voleur-de-Moutons à 0 se pose sur la grève, Syrax rentre.
- **Fuite d'information corrigée** : la posture d'un pion se recopie dans la vue de son camp ; un dragon coupé de son camp (Vhagar, au-delà du fleuve) doit porter `--pour-les-siens`, sinon son souverain lit ce qu'il ne peut savoir. Le premier duel a ainsi fui vers Otto au tour 26 ; corrigé à partir de ce tour.

## Tour 28 — 4e jour, 11e heure

- `executer.mjs` plante encore (`court`, ligne 151, dès qu'un ticket de lecture a une réponse) : mouvements à la main.
- **Fuite (suite)** : la vue des Verts recopie aussi `posture` et `notes_mj` de leurs propres pions ; `--pour-les-siens` ne masque que le lieu. Otto a ainsi su le second duel. Désormais, sur un pion vert coupé de son camp : posture neutre, aucune `notes_mj` (au journal). L'ordre de Larys est admis : son réseau logeait Helaena à 500 m de l'essart et pouvait le savoir par barque.
- **Initiative d'Aemond** (sans ordre) : 2d6, 5+ il nourrit Vhagar au bétail de l'essart. Dé 6 : endurance pleine (3/3), 20 têtes prises. **Homme de Larys** : 7+ il joint Aemond dans l'heure ; dé 5 : au tour 29.
- **Harangue** (hors livret) : la reine posée parmi des troupes ébranlées, test au moral +1 (chef nommé), réussi = moral +1. HdA (1) 9 échoue ; HdA (3) 2 réussit (6) ; Levées (1) 4 réussit (4). L'état ébranlé ne dure qu'un tour (livret, ch. 10) : levé sur HdA (1), HdA (3), Levées (1), Archers (2).
- **Émeutes** de fin d'heure (Guilde contre les Noirs, Rhaenys contre les Verts) : la foule doit marcher (~1 km) ; elle frappe au tour 29. Guilde : sur le train noir sous la voûte, le plus proche. Rhaenys : vers le Donjon ; une foule sans échelles n'attaque pas un mur fermé, elle s'amasse devant la barbacane.

## Tour 29 — 4e jour, 12e heure (joué par événements)

- L'horloge par événements n'a rien exécuté (aucune marche, aucune question réglée) : tout jugé ici ; `executer.mjs` non lancé, comme demandé.
- **Émeutes** (hors outil, aucun type « foule ») : une seule foule par secteur, qui agit une fois et demeure. Le rappel « ÉMEUTE » de `fin-de-tour` à chaque tour ne crée pas une foule nouvelle. Larys dans la foule de Rhaenys : 2d6+1, 9+ retournée, 6-8 divisée, 2-5 marche ; dé 4 : elle marche sur la barbacane. Une foule sans échelles ni bélier devant une porte barrée ne fait aucun dégât. Foule de la Guilde sur le train noir seul sous la voûte : 7+ il sort avec le grain, 4-6 il sort sans le grain et perd 10 %, 2-3 rejoint (30 %) ; dé 5 : grain perdu, 6 hors de combat (3 morts).
- Syrax « couvrir pendant l'avance » : la condition ne joue pas, personne n'avance. Les lettres de la reine du tour 28 sont remises, les commandants en décideront au tour 30. L'homme de Larys rejoint Aemond (jet du tour 28).

## Tour 30 — 4e jour, 13e heure (joué par événements)

- **Horloge fausse** : un ordre « à la tombée de la nuit » ne part pas à la 13e heure (la nuit est la 15e) ; `en_marche` retiré sur les Chevaliers (1), Levées (1), Coupe-jarrets (1) et (2). L'ordre direct d'un capitaine à une troupe de sa bataille prime sur l'ordre de bataille (Chasseurs (2) vers Syrax, l'horloge les faisait rentrer).
- **Approche discrète d'un dragon posé au milieu d'un camp gardé, de jour** (hors livret) : 2d6, 10+ à 150 m sans être vus, 5-9 vus à 250 m et dérobés, 2-4 surpris de près (−10 %). Dé 9 : dérobés sans tirer.
- **Pain descendu du mur** = distribution de grain (ch. 12) : colère de Rhaenys −1 (6 → 5, l'émeute cesse). Rumeur du réseau de Larys : 8+ ; dé 4, rien. Le boutre s'est déhalé sous le rocher (arrêt du temps, minute 0).

## Tour 31 — 4e jour, 14e heure (par événements, forme courte)

- Horloge fausse : les Archers (2) entrés à la porte des Dragons alors que la foule de la Guilde tient la voûte. Leur condition (« porte tenue, route barrée : s'arrêter hors de portée ») les arrête au faubourg royal. La foule reste dans la voûte et n'attaque pas de nouveau (une foule agit une fois, jurisprudence du tour 29).
- Ordres « à la tombée de la nuit » non partis (la nuit commence à l'heure suivante). L'homme de liaison va au boutre au crépuscule et revient, sans jet : aucun ennemi au quai royal.

## Tour 32 — 4e jour, 1re heure de nuit (par événements)

- **Fuite par eau** : `fuite --par-eau` compte −2 dès qu'un pion noir à nefs est à l'embouchure ; les six barques de reconnaissance ne sont pas une escadre de blocus, et la traversée se fait vers l'amont. Le −2 est retiré sans relancer : 8 −1 = 7, « cachée » (barque revenue au bruit des rames). Jaehaera d'abord (1d2 = 1) ; la seconde barque ne part pas (condition des Verts).
- **Horloge fausse** : l'escorte (Jurée (2), Garde Royale (1)) est allée à la Gadoue sans les enfants ; posés à la main au corps de garde. Arrivée du centre à la minute 55 : une seule volée d'arbalètes (de nuit −2 en `--mod`, colonne, rempart ; `--cible-abritee` donné pour les pavois), l'assaut commence au tour 33.
- **Poterne oubliée** : 50 hommes par tour (fiche), passés sans être vus dans le boyau vide (les enfants étaient déjà passés) ; atout non révélé, il n'a pas joué devant l'ennemi. **Fuite de vue** : tout pion du même secteur passe « au contact » et sa posture s'écrit dans la vue ennemie ; `cache` n'y fait rien. Il faut une retouche `voir: non` (Coupe-jarrets (2), Chevaliers (1)) et une posture sans secret.

## Tour 33 — arrêts du temps

- **Sape** (minute 0) : « saper » = travail des sapeurs à la porte (livret : 1d3+1 par tour, brèche praticable après trois tours). Porte de la barbacane créée dans la vérité à 14 points (porte de château barrée, herse ; comme la porte de Fer condamnée). Dé 2 : 12 points, 1er tour de sape. Arbalètes (2) en recharge ce tour.
- **Contre-attaques** (minute 0) : la Garde jurée (1) et la Garde (3) visaient des Coupe-jarrets « au débouché du boyau » que les Verts ne peuvent pas savoir. La fuite vient de `etat/batailles/vue-verts-*.json` (vues de bataille calculées avant ma retouche du tour 32, et qui ne lisent pas `etat/vision.json`). Ordres non appliqués, les deux troupes restent à leurs postes. Les Coupe-jarrets (2) passent au secteur crochet (entrée du passage), retouche `voir: non` prolongée. Chevaliers (1) : la porte n'a pas cédé, ils ne chargent pas.

## Tour 33 — fin (par événements)

- **Horloge fausse, défaite** : à la minute 0, tirs de toute la garnison sur les Chevaliers (1) entrés d'eux-mêmes dans la cour, combat en ruelle, tirs des Coupe-jarrets (1) et des Levées (1) sur leurs propres chevaliers. Rien de cela n'a eu lieu (décision de l'arrêt) : effectifs remis (Chevaliers (1) 200, Jurée (1) 100, Garde (3) 200), `morts` et `en_marche` retirés.
- **Coup de main par la poterne oubliée** (50 hommes) : approche discrète, hors livret, de l'intérieur jusqu'au poste du levis : +2 discrets, +2 nuit, +1 couvert, −2 château en alerte ; dé 14 → frappent la Garde (5) par surprise (`--flanc`, plus `--mod 2` pour « mêlée 5 en surprise » des coupe-jarrets). Repoussés (5), déroute au moral. Découverte du passage par des fuyards : 6+ ; dé 3, non. Atout non révélé (le passage n'a pas été vu). Gens de Larys aux passages : 7+ pour entendre les Coupe-jarrets (2) au boyau ; dé 6, rien.
- **Vues** : les pions verts du château n'ont pas de `postes` et se tiennent loin de la barbacane, donc de nuit l'outil ne voit pas le contact au pied du mur : retouches `voir: oui` posées. Relancer `vues.mjs` dans le même tour vieillit les observations des vues de bataille (« 6 heures ») : défaut de l'outil, non corrigé.

## Tour 34 — 4e jour, 3e heure de nuit (par événements)

- **Horloge** : elle refait tirer toute la garnison sur les Chevaliers (1) et compte un « combat de ruelle » de quatre manches. Les Chevaliers (1) étaient bien à l'assaut cette fois (60 à pied avec le centre) : pertes gardées comme une passe d'assaut (≈33 Noirs, ≈15 Verts), journalisé. Le bélier et la sape, qu'elle ne fait pas, sont résolus à part : `porte` 2 (12 → 10), tir de la Garde (5) sur le bélier (nuit −2, pavois = mantelets) −4, sape 3 → porte à 7 points, 2e tour de sape.
- **Boyau** : la fouille des caves ordonnée par Otto se tire de l'observation légitime (coupe-jarrets fuyant vers ces caves). La Garde (10) attaque les Coupe-jarrets (2) au pied de l'escalier (`--passage ruelle` pour un boyau à deux de front) : P, un cran aux Verts ; moral des coupe-jarrets 4, ils tiennent. Le débouché de la poterne oubliée n'est pas vu : atout non révélé.
- **Gadoue** : barque de reconnaissance 7+ pour un fleuve libre ; dé 6, personne ne part. Postes : les 24 troupes du château postées (`chateau.mjs poster`) ; retouches de contact pour les Verts, posture des Coupe-jarrets (2) rendue neutre.

## Tour 35 — 4e jour, 4e heure de nuit (par événements)

- **Horloge fausse, défaite en bloc** : « combat, passage pris », puis repli de toute la garnison au marché aux poissons et de tout le centre noir au Crochet, sans aucun ordre. Vérité remise depuis `mj/evenements/tour-35-avant.json` (copie de la version fautive gardée dans le bloc-notes) ; la sape de l'arrêt a été rejouée sans nouveau dé (porte 5, brèche praticable au 3e tour de sape, livret).
- **Poterne oubliée découverte** : les Coupe-jarrets (2) lâchent le boyau devant la Garde (10) (leur consigne : devant plus fort, se replier). Vu par où ils disparaissent : 6+ ; dé 6 → découvert, `atouts.mjs reveler`. `chateau.mjs connaitre` demande un numéro de trajet que le plan n'a pas : le passage est noté dans la vue des Verts (observation `mj`). Porte ferrée murée (`barricader`, maçons).
- **Gadoue** : barque de reconnaissance 7+ ; dé 7. Fuite de Jaehaera sans `--par-eau` (il n'y a pas d'escadre, tour 32) : 6 −1 = 5, arrêtée ; les Noirs ne tenant pas le fleuve à cet endroit, elle n'est pas prise (barque hélée, retour). La seconde ne part pas.

## Tour 36 — 4e jour, 5e heure de nuit (par événements, forme courte)

- Horloge fausse (4e fois : tirs de toute la garnison et combat sur les Chevaliers (1)) : vérité remise depuis `tour-36-avant.json`. Flamme de Syrax (ticket laissé) : selon la convention des lettres du tour 2, une flamme = « attendre sur place » → pas d'assaut de la brèche ; les Verts passent sous la pierre un moment (« flamme en plein ciel »).
- Guilde : feu combattu par les Levées (1) (`--feu-combattu guilde:noirs`), dé 3, tient à 3 ; les troupes restées dans un quartier à 3 perdent 10 % (ch. 11). Enfants rentrés par la poterne de l'ouest (rues vides) : pas de jet, aucun ennemi sur le chemin.

## Tour 37 — Quatrième jour, sixième heure de la nuit
Le centre noir (HdA1-3, sapeurs) et les Chevaliers (1) quittent la barbacane pour combattre le feu de Rhaenys. HdA4 reste devant la porte. Les Levées (1) et les Coupe-jarrets (2) luttent contre le feu de la Guilde. Les troupes au feu perdent 10 %. Les maçons verts barricadent la voûte de la barbacane. Pas de combat.
