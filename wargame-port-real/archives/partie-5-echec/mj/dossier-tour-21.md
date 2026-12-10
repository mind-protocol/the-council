# Dossier du tour 21 — phase assaut, un tour = 60 minutes

_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._

## Rhaenyra Targaryen (noirs)
Celui qui ordonne se trouve à : embouchure.

### Ordre 1 — port-hda : Détacher Coupe-jarrets de « Le débarquement du port »
- **PAR CAVALIER** (28 min, par faubourg-rosby → porte-fer → rue-fer) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-n-21-96`.
- **RÉORGANISATION** : detacher Coupe-jarrets — à appliquer avec outils/batailles.mjs quand elle prend effet ; cet ordre ne fait rien d'autre
- but : Détacher Coupe-jarrets de « Le débarquement du port »
- **Hommes d'armes (3)** (hommes-d-armes) à rue-fer — 345 hommes, moral 6, fatigue 1, ébranlé
  - commandement : au tour suivant (4 secteurs) — par mer : 6+ sur 2d6, sinon perdu

### Ordre 2 — reseau-mysaria : reconnaitre → crochet (point de l'ordre : x 3305, y 1229)
- **PARTI À CHEVAL, PAS ENCORE ARRIVÉ** (32 min, par faubourg-rosby → porte-fer → rue-fer → crochet) : il arrivera au tour 22. **CET ORDRE N'EXISTE PAS ENCORE pour sa cible : ne l'applique pas ce tour.** S'il est pris en route : `node outils/cavaliers.mjs perdu cav-n-21-97`.
- quand : immédiatement
- but : Sans se montrer : savoir si le passage des Rues de la poterne est toujours libre et inconnu du château, où se tiennent exactement le roi Aegon et sa famille (salle du Trône, Maegor, tour de la Main), où Vhagar est posé et qui le garde, et si une litière, un convoi ou des chevaux se préparent à la poterne ou à la barbacane.
- condition : Si une litière, un convoi ou un membre de la famille sort : le suivre et m'envoyer un homme sur l'heure. Si le réseau est découvert : se disperser plutôt que se battre.
- **Les gens de Mysaria** (reseau) à crochet
  - commandement : au tour suivant (4 secteurs) — par mer : 6+ sur 2d6, sinon perdu

### Ordre 3 — septons-1 : Prêcher contre les usurpateurs → rue-fer (point de l'ordre : x 3829, y 1850)
- **PAR CAVALIER** (28 min, par faubourg-rosby → porte-fer → rue-fer) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-n-21-98`.
- quand : immédiatement
- but : Les septons prêchent dans la rue de Fer contre les Verts (leur capacité : faire monter la colère du quartier, ici contre les Verts) : que les habitants refusent vivres, eau et aide aux hommes des barricades du Puits-de-Fer et du sud, et que la colère, déjà à 5 contre eux, passe à 6. Jamais d'appel au feu ni au pillage : la ville doit rester entière.
- condition : Si la foule se lève, les septons restent derrière nos lignes au Petit-Septuaire et ne la mènent pas contre nos propres troupes. Si les Verts viennent les prendre, se retirer vers le marché de Fer.
- **Septons et prêcheurs** (septons) à rue-fer — 20 hommes, moral 6
  - commandement : au tour suivant (4 secteurs) — par mer : 6+ sur 2d6, sinon perdu

### Ordre 4 — caraxes : couvrir → porte-fer (point de l'ordre : x 3969, y 1863)
- **PAR CAVALIER** (20 min, par faubourg-rosby → porte-fer) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-n-21-99`.
- quand : immédiatement
- but : Tourner haut, hors de portée des scorpions, au-dessus du marché de Fer et de la porte de Fer : couvrir la colonne de Fer et le port contre Vhagar et contre toute sortie de la barricade, sans feu sur la ville.
- condition : Si Vhagar décolle et pique sur nos troupes : s'interposer en restant haut, sans l'engager seul ; si Vhagar brûle une de nos positions, l'en chasser avec Syrax qui viendra. Si rien ne bouge, ne pas descendre.
- **Caraxès** (dragon) à porte-fer — endurance 3/4
  - commandement : au tour suivant (3 secteurs) — par mer : 6+ sur 2d6, sinon perdu ; ou porté par un dragon (son action légère)

## Ser Otto Hightower (verts)
Celui qui ordonne se trouve à : donjon-rouge.

### Ordre 1 — dr-garde-maison, dr-garde-royale, dr-garde-juree, dr-arbaletriers, dr-scorpions-b, dr-train : Message au commandant → donjon-rouge (point de l'ordre : x 3459, y 1201)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- **MESSAGE AU COMMANDANT de « La garnison du Donjon Rouge » (le capitaine des Garde de maison)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Tous les postes restent tels qu'ils sont : Voûte de la barbacane, Herse, Salle des assommoirs, Ses caves, Tour du sud-est, Courtine sud, Escalier du boyau, Poterne de l'ouest, Porte ferrée ; batterie (2) au ciel de La grande cour. Fait nouveau pour la Garde Royale : dès la nuit tombée, si aucun dragon ennemi n'est en l'air et si le fleuve est vide en amont, elle mène le trésor et ser Tyland de Maegor par Le passage dérobé de Maegor jusqu'à la barque, les voit passer le fleuve vers l'essart du Bac, puis revient tenir Le passage dérobé de Maegor et le Pont-levis de Maegor. Le trésor et ser Tyland ont reçu de moi l'ordre de partir à cette heure-là. — Limite : Rien ne part de jour. On ne passe jamais par le Crochet ni par la Poterne de l'ouest : les coupe-jarrets les guettent. Aucune sortie de la garnison. Le Pont-levis de Maegor se relève derrière le trésor. — Devant l'imprévu : Si une barque, une nef ou un dragon paraît sur le fleuve ou sur la rive sud à l'heure du départ : on renonce, le trésor rentre à Maegor et le pont se relève ; on retentera la nuit suivante. Si l'ennemi sort des Rues de la poterne ou force la Porte ferrée pendant le passage : la Garde Royale ramène le trésor à Maegor avant tout, et la Garde jurée bouche le passage. Si l'ennemi débarque au Pied de la courtine sud : la Herse renforce la Courtine sud, comme prévu. — Compte rendu attendu : Chaque heure, comme d'habitude. Et dès que c'est fait : le trésor et ser Tyland sont-ils passés, la Garde Royale est-elle rentrée, ou bien a-t-on renoncé, et pourquoi.
- quand : immédiatement
- but : Tous les postes restent tels qu'ils sont : Voûte de la barbacane, Herse, Salle des assommoirs, Ses caves, Tour du sud-est, Courtine sud, Escalier du boyau, Poterne de l'ouest, Porte ferrée ; batterie (2) au ciel de La grande cour. Fait nouveau pour la Garde Royale : dès la nuit tombée, si aucun dragon ennemi n'est en l'air et si le fleuve est vide en amont, elle mène le trésor et ser Tyland de Maegor par Le passage dérobé de Maegor jusqu'à la barque, les voit passer le fleuve vers l'essart du Bac, puis revient tenir Le passage dérobé de Maegor et le Pont-levis de Maegor. Le trésor et ser Tyland ont reçu de moi l'ordre de partir à cette heure-là.
- condition : Si une barque, une nef ou un dragon paraît sur le fleuve ou sur la rive sud à l'heure du départ : on renonce, le trésor rentre à Maegor et le pont se relève ; on retentera la nuit suivante. Si l'ennemi sort des Rues de la poterne ou force la Porte ferrée pendant le passage : la Garde Royale ramène le trésor à Maegor avant tout, et la Garde jurée bouche le passage. Si l'ennemi débarque au Pied de la courtine sud : la Herse renforce la Courtine sud, comme prévu.
- arrêt : Rien ne part de jour. On ne passe jamais par le Crochet ni par la Poterne de l'ouest : les coupe-jarrets les guettent. Aucune sortie de la garnison. Le Pont-levis de Maegor se relève derrière le trésor.
- **Garde de maison** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
  - commandement : immédiat (même secteur)
- **Garde Royale et escorte** (garde-royale) à donjon-rouge — 30 hommes, moral 10
  - commandement : immédiat (même secteur)
- **Garde jurée** (garde-juree) à donjon-rouge — 100 hommes, moral 10
  - commandement : immédiat (même secteur)
- **Arbalétriers (1)** (arbaletriers) à donjon-rouge — 200 hommes, moral 6
  - commandement : immédiat (même secteur)
- **Batterie de scorpions (2)** (batterie-de-scorpions) à donjon-rouge — 16 hommes, moral 6
  - commandement : immédiat (même secteur)
- **Train de bagages** (train) à donjon-rouge — 60 hommes, moral 4
  - commandement : immédiat (même secteur)

### Ordre 2 — p-tresor : Fuir la ville → rive-sud (point de l'ordre : x 2146, y -1672)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : à la nuit, quand aucun dragon ennemi n'est en l'air
- but : Mettre le trésor hors de prise en rejoignant le roi à l'essart du Bac, par Le passage dérobé de Maegor et la barque, sous l'escorte de la Garde Royale, avant que l'ennemi n'atteigne le château.
- condition : Si une barque, une nef ou un dragon ennemi paraît sur le fleuve ou sur la rive sud, on renonce et le trésor rentre à Maegor derrière le pont-levis. Jamais de jour, jamais par le Crochet.
- **Le trésor royal** (tresor) à donjon-rouge — tirage : part déjà sortie de la ville
  - terrain où il va : **L'essart du Bac** (essart-bac) — ferme : bétail (un dragon s'y nourrit en un tour), vivres à réquisitionner ou à brûler ; couvert léger
  - commandement : immédiat (même secteur)
  - **trajet : aucun chemin praticable pour ce pion**

### Ordre 3 — p-tyland : Fuir la ville → rive-sud (point de l'ordre : x 2146, y -1672)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : à la nuit, quand aucun dragon ennemi n'est en l'air
- but : Ser Tyland accompagne le trésor jusqu'à l'essart du Bac : il sait où est l'or et ne doit pas être pris.
- condition : Il suit le trésor en tout : si le trésor rentre à Maegor, il rentre avec lui.
- **ser Tyland Lannister** (personne) à donjon-rouge — valide ; maître des finances, sait où est l'or
  - terrain où il va : **L'essart du Bac** (essart-bac) — ferme : bétail (un dragon s'y nourrit en un tour), vivres à réquisitionner ou à brûler ; couvert léger
  - commandement : immédiat (même secteur)
  - **trajet : aucun chemin praticable pour ce pion**

## Les capitaines des Noirs (noirs)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — fer-hda-1, fer-sapeurs, fer-train-1, fer-train-2 : Couvrir par le tir → crochet (point de l'ordre : x 3592, y 1700)
- **ORDRE DE BATAILLE « La colonne de Fer »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (1), Sapeurs, Train de bagages (1), Train de bagages (2) ; DÉTACHÉES (par messager seulement) : Hommes d'armes (2), Mercenaires, Arbalétriers (1), Garde jurée
- rôles : Les arbalétriers (1) tirent depuis le Petit-Septuaire sur les arbalétriers et les hommes d'armes verts derrière la barricade du Puits, à l'heure où ceux du port rechargent, puis ils rechargent. Les mercenaires restent en seconde ligne derrière les hommes d'armes (3) du port, vers 3690,1770, et n'entrent dans la place que si elle cède. Les hommes d'armes (2) et la garde jurée font face à la barrica
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 19 : soutenir par le tir l'assaut du port sur la barricade du Puits-de-Fer, et fixer la barricade du sud pour qu'elle ne tombe pas sur leur flanc. On ne charge pas : ce sont les hommes du port qui donnent l'assaut.
- condition : Si la barricade du sud sort sur le flanc du port, les arbalétriers et les jurés la tiennent au tir et les mercenaires la rejettent, sans la poursuivre. Si l'assaut du port échoue, chacun revient à son poste et tient : marché de Fer, Petit-Septuaire et porte de Fer. Si Vhagar paraît, tout le monde se met à couvert dans les maisons et sur le rempart, et personne n'attaque cette heure-là. Si une litière, un convoi ou des cavaliers passent, on les arrête sans faire de mal aux personnes.
- arrêt : Aucun feu, aucun pillage, aucun mal aux habitants. N'assaillir ni la barricade du sud ni aucune autre. Ne pas dépasser le Puits-de-Fer. Ne jamais dégarnir la porte de Fer ni le marché de Fer.
- **Hommes d'armes (1)** (hommes-d-armes) à porte-fer — 373 hommes, moral 6, ébranlé
  - trajet : porte-fer → rue-fer → crochet — 1280 m, environ 68 min ; N'ARRIVE PAS ce tour (il lui manque 8 min)
- **Sapeurs** (sapeurs) à porte-fer — 100 hommes, moral 6
  - trajet : porte-fer → rue-fer → crochet — 1280 m, environ 85 min ; N'ARRIVE PAS ce tour (il lui manque 25 min)
- **Train de bagages (1)** (train) à porte-fer — 60 hommes, moral 4
  - trajet : porte-fer → rue-fer → crochet — 1280 m, environ 113 min ; N'ARRIVE PAS ce tour (il lui manque 53 min)
- **Train de bagages (2)** (train) à porte-fer — 60 hommes, moral 4
  - trajet : porte-fer → rue-fer → crochet — 1280 m, environ 113 min ; N'ARRIVE PAS ce tour (il lui manque 53 min)

### Ordre 2 — fer-sapeurs : Réquisitionner les vivres → porte-fer (point de l'ordre : x 4403, y 2060)
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 19 : c'est la seconde et dernière réquisition du jour, dans le quartier de la porte de Fer, pour que l'armée mange à l'aube. Les rations vont au train (2).
- condition : Si la colère monte à la porte de Fer ou si l'ennemi entre dans le quartier, ne pas réquisitionner, rester avec le train (2) et le garder. Ne jamais faire une troisième réquisition.
- **Sapeurs** (sapeurs) à porte-fer — 100 hommes, moral 6

### Ordre 3 — flotte-escadre, flotte-galeres, flotte-scorpions : Bloquer la rade → embouchure (point de l'ordre : x 4700, y -30)
- **ORDRE DE BATAILLE « La flotte »**, chef le capitaine des Escadre de nefs de guerre : il vaut pour Escadre de nefs de guerre, Galères de guerre, Nefs à scorpions
- rôles : Les galères tiennent la ligne en travers du chenal à (4700,-30) et prennent toute barque ou nef qui tente de sortir, sans faire de mal aux personnes à bord. Les nefs à scorpions restent sur la ligne, en batterie, prêtes à tirer sur un dragon qui volerait bas. L'escadre reste en réserve à (4850,-90), derrière les galères, et ne vient sur la ligne que si une sortie en force déborde les galères.
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 16 : le blocus du chenal devant le mole des marchands ne se dégarnit jamais, rien ne sort du port par l'eau. Le déchargement est fini : l'escadre reste en réserve juste derrière la ligne.
- condition : Si Vhagar paraît au-dessus du port ou de la flotte : les nefs s'écartent les unes des autres, et les scorpions tirent s'il vole bas. Si une flotte ennemie arrive par la mer : les galères éperonnent, l'escadre vient sur la ligne.
- arrêt : Ne pas remonter la Néra au-delà du quai d'aval. Rester à plus de 350 m de la porte de la Gadoue. Aucun feu, aucun pillage, aucun combat à terre.
- **Escadre de nefs de guerre** (escadre) à embouchure — moral 7
- **Galères de guerre** (galeres) à embouchure — moral 7
- **Nefs à scorpions** (nefs-a-scorpions) à embouchure — moral 7

### Ordre 4 — couchant-chev-1, couchant-chev-2 : Couper une route → plaine-couchant (point de l'ordre : x 568, y 1650)
- **ORDRE DE BATAILLE « La garde du couchant »**, chef le capitaine des Chevaliers et lances : il vaut pour Chevaliers et lances (1), Chevaliers et lances (2) ; DÉTACHÉES (par messager seulement) : Éclaireurs à cheval
- rôles : Chevaliers (1) tiennent la route à (568,1650), à plus de 450 m des portes du Lion et des Dieux. Chevaliers (2) en réserve de poursuite à (473,1650). Éclaireurs à (1250,550) : surveillent la porte du Roi et la route de la Néra vers le Vieux-Gué, jour et nuit, à plus de 450 m des murs.
- quand : immédiatement
- but : J'exécute l'ordre reçu de la reine (tour 7) : fermer les sorties de l'ouest (portes du Lion et des Dieux, routes de la Rose, de la Croix-du-Lion, du Vieux-Gué) et surveiller la porte du Roi et la Néra en amont, pour que ni le roi ni sa famille ne fuient vers l'ouest ou le sud.
- arrêt : Jamais à moins de 450 m des murs, aucun assaut de porte, pas d'entrée en ville, ni feu ni pillage. Troupe ennemie plus forte : repli vers la futaie de la Crête (-470,1700), contact gardé par les éclaireurs. Dragon ennemi au-dessus : dispersion dans les bois et alerte à la reine.
- **Chevaliers et lances (1)** (chevaliers) à plaine-couchant — 200 hommes, moral 8
- **Chevaliers et lances (2)** (chevaliers) à plaine-couchant — 200 hommes, moral 8

### Ordre 5 — port-hda, port-marins-2, port-arb : Tenir → rue-fer (point de l'ordre : x 3760, y 1790)
- **ORDRE DE BATAILLE « Le débarquement du port »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (3), Marins armés (2), Arbalétriers (2) ; DÉTACHÉES (par messager seulement) : Marins armés (1), Coupe-jarrets
- rôles : Hommes d'armes (3) : en ligne à couvert des maisons vers (3760,1790), se refont, tiennent la rue face à la barricade ; ils ne chargent pas. Marins (2) : derrière eux, à couvert, se refont et gardent le flanc nord de la rue contre les piquiers vus sur la place. Arbalétriers (2) : à couvert vers (3700,1770), tirent sur la barricade et sur toute troupe qui en sort quand ils sont chargés, rechargent à
- quand : immédiatement
- but : J'exécute l'ordre reçu (lettre du tour 19, cas prévu) : le second assaut a été repoussé, donc on fixe la barricade du Puits-de-Fer à portée d'arbalète, à couvert des maisons, sans troisième assaut, et on ménage les hommes. Tenir la rue de Fer entre le Petit-Septuaire et la place pour que la barricade reste clouée et que la route du marché de Fer reste fermée aux Verts.
- arrêt : Aucun troisième assaut sur la barricade. Aucun feu, aucun pillage, aucun mal aux habitants ni à la famille royale. Ne pas dépasser le Puits-de-Fer ni le carrefour des Cuisines ; n'approcher ni la barbacane ni les murs du Donjon Rouge. Si Vhagar paraît : tout le monde à couvert dans les maisons. Si une troupe est menacée d'être détruite : repli en ordre vers le Petit-Septuaire, jamais au-delà du ma
- **Hommes d'armes (3)** (hommes-d-armes) à rue-fer — 345 hommes, moral 6, fatigue 1, ébranlé
- **Marins armés (2)** (marins-armes) à rue-fer — 268 hommes, moral 6, fatigue 1, ébranlé
- **Arbalétriers (2)** (arbaletriers) à rue-fer — 200 hommes, moral 6

## Les capitaines des Verts (verts)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — fer-hommes-d-armes, fer-arbaletriers, fer-macons : Tenir → rue-fer (point de l'ordre : x 3592, y 1696)
- **ORDRE DE BATAILLE « La garde de la porte de Fer »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (1), Arbalétriers (3), Maçons et charpentiers (3) ; DÉTACHÉES (par messager seulement) : Batterie de scorpions (4)
- rôles : Hommes d'armes (1) : en soutien derrière les piques, se refont ; ils montent à la barricade seulement si un assaut y prend pied, et redescendent aussitôt après. Arbalétriers (3) : derrière la barricade, ne tirent que sur une troupe qui monte à l'assaut, d'abord sur les Hommes d'armes (3) ou les mercenaires de tête quand ils sont à moins de 100 m ; pas un carreau sur les arbalétriers ennemis à couv
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t17 : tenir la barricade du Puits-de-Fer avec les Piquiers, qui ferme le chemin du château jusqu'à l'ost du roi. Deux assauts repoussés ; des mercenaires frais sont arrivés en seconde ligne, le troisième assaut viendra avec eux : il doit se briser sur la barricade.
- condition : Si Caraxès plonge ou brûle sur la place : à couvert dans les maisons, puis reprendre la barricade dès qu'il remonte. Si la barricade est forcée ou si les piques rompent : repli en ordre sur le carrefour des Cuisines (3488,1576) avec les Piquiers, les arbalétriers d'abord, les hommes d'armes en arrière-garde. Si les Hommes d'armes (2) amis refluent vers nous : les recueillir derrière la barricade.
- arrêt : Aucune sortie à l'est du Puits-de-Fer, même contre des marins qui reculent. Repli seulement sur les Cuisines, puis le Crochet, jamais au-delà.
- **Hommes d'armes (1)** (hommes-d-armes) à rue-fer — 356 hommes, moral 6, fatigue 3, ébranlé
- **Arbalétriers (3)** (arbaletriers) à rue-fer — 178 hommes, moral 5, fatigue 3, ébranlé
- **Maçons et charpentiers (3)** (macons) à crochet — 135 hommes, moral 2, fatigue 3, en déroute
  - **ne peut pas obéir : en déroute**
  - trajet : crochet → rue-fer — 447 m, environ 31 min ; ARRIVE ce tour, il lui reste 29 min

### Ordre 2 — fer-macons : Se reposer → crochet (point de l'ordre : x 3488, y 1576)
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t17 : rallier les maçons, toujours en déroute, au carrefour des Cuisines. Ils doivent ensuite achever la barricade des Cuisines, qui sera notre ligne de recueil.
- condition : Dès qu'ils ne sont plus en déroute : dresser la barricade du carrefour des Cuisines, face à l'est, sur place. Si l'ennemi déborde le Puits-de-Fer : laisser passer nos troupes derrière la barricade puis refluer vers le Crochet (3374,1503), jamais au-delà.
- **Maçons et charpentiers (3)** (macons) à crochet — 135 hommes, moral 2, fatigue 3, en déroute
  - **ne peut pas obéir : en déroute**

### Ordre 3 — gad-piquiers : Tenir → crochet (point de l'ordre : x 3560, y 1700)
- **ORDRE DE BATAILLE « La garde de la porte de la Gadoue »**, chef le capitaine des Piquiers : il vaut pour Piquiers ; DÉTACHÉES (par messager seulement) : Arbalétriers (2), Batterie de scorpions (3), Maçons et charpentiers (2)
- rôles : Piquiers en tête sur la barricade, Arbalétriers (3) du château laissés se refaire derrière eux. À la Gadoue (troupes détachées, sur leurs ordres en cours) : Arbalétriers (2) à la tour, couvrent les quais et toute barque qui approche, en ménageant les carreaux ; scorpions au mur, tirent à vue ; maçons achèvent la barricade de la rue derrière la porte puis renforcent la porte.
- quand : immédiatement
- but : J'exécute l'ordre reçu aux t17-18 : les Piquiers tiennent la barricade du Puits-de-Fer, front de la rue, et brisent l'assaut de la colonne du port. Ils restent sur place, hors de marche, piques basses derrière la barricade.
- condition : Si la barricade cède, si les Piquiers tombent sous 260 hommes ou sont ébranlés : repli en ordre sur le Coude de la Geôle (3396,1356) en couvrant l'Escalier du boyau, et tenir là.
- arrêt : Pas un pas à l'est du Puits-de-Fer ; aucune poursuite dans la rue de Fer ni dans les maisons. La Gadoue n'ouvre à personne et ne sort pas ; les Piquiers ne la rejoignent pas.
- **Piquiers** (piquiers) à rue-fer — 382 hommes, moral 7, fatigue 1
  - trajet : rue-fer → crochet — 447 m, environ 13 min ; ARRIVE ce tour, il lui reste 47 min

### Ordre 4 — drg-manteaux, drg-arbaletriers, drg-scorpions, drg-macons : Tenir un rempart → porte-dragons (point de l'ordre : x 3176, y 2870)
- **ORDRE DE BATAILLE « La garde de la porte des Dragons »**, chef le capitaine des Manteaux d'or (Guet) : il vaut pour Manteaux d'or (Guet), Arbalétriers (4), Batterie de scorpions (5), Maçons et charpentiers (4)
- rôles : Le Guet tient le mur au-dessus de la porte. Les arbalétriers tirent depuis la tour (3103,2849), sur des troupes cuirassées en priorité, puis rechargent. La batterie (3177,2915) guette le ciel et tire d'abord sur des sapeurs ou un bélier devant la porte, puis sur un dragon qui passe à sa portée. Les maçons restent à la porte (3144,3012) pour réparer et entretenir la barricade (3110,2960).
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t8 : tenir la porte des Dragons et son mur, sans sortie et sans ouvrir à personne, et garder la barricade à deux faces prête si l'ennemi vient de Rhaenys ou de la Fosse.
- arrêt : Aucune sortie hors des murs, on n'ouvre à personne. Si nous sommes pris entre deux feux et ne tenons plus, repli en ordre vers la Fosse et la rue de Fer, jamais vers l'ouest.
- **Manteaux d'or (Guet)** (manteaux-d-or) à porte-dragons — 300 hommes, moral 6
- **Arbalétriers (4)** (arbaletriers) à porte-dragons — 200 hommes, moral 6
- **Batterie de scorpions (5)** (batterie-de-scorpions) à porte-dragons — 12 hommes, moral 6
- **Maçons et charpentiers (4)** (macons) à porte-dragons — 150 hommes, moral 5

### Ordre 5 — dr-scorpions-b : Guetter le ciel → donjon-rouge (point de l'ordre : x 3734, y 1241)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t16 et au t18 : la batterie (2) reste à la Voûte de la barbacane et garde le ciel au-dessus de la grande cour, où se tient Vhagar, et du fleuve, pour savoir si un dragon ennemi le survole (ce qui interdit le départ du trésor cette nuit).
- condition : Si Caraxès ou un autre dragon ennemi plonge sur le château ou sur la grande cour, tirer sur lui avant tout. Ne jamais quitter la Voûte.
- **Batterie de scorpions (2)** (batterie-de-scorpions) à donjon-rouge — 16 hommes, moral 6

### Ordre 6 — dr-arbaletriers : Tenir un rempart → donjon-rouge (point de l'ordre : x 3379, y 1230)
- quand : immédiatement
- but : J'exécute l'ordre reçu : les arbalétriers tiennent la Poterne de l'ouest à demeure et battent les Rues de la poterne, où 80 coupe-jarrets guettent depuis les maisons du Crochet. La poterne ne s'ouvre à personne.
- condition : Tirer seulement si les coupe-jarrets sortent des maisons vers la poterne ou attaquent ; les arrêter sur place, sans sortie ni poursuite dans les maisons. Ne jamais quitter la poterne, même pour le mur.
- **Arbalétriers (1)** (arbaletriers) à donjon-rouge — 200 hommes, moral 6

### Ordre 7 — res-hommes-d-armes, res-chasseurs : Tenir → rue-fer (point de l'ordre : x 3625, y 1996)
- **ORDRE DE BATAILLE « La réserve de la rue de Fer »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (2), Chasseurs de dragons ; DÉTACHÉES (par messager seulement) : Batterie de scorpions mobile
- rôles : Hommes d'armes (2) : tiennent la barricade de la rue de Fer, à couvert, aucune sortie ni poursuite, même si la colonne du port recule ou si le Petit-Septuaire est lâché. Chasseurs de dragons : restent cachés près de la Fosse (3400,2020), ne bougent pas et ne tirent que sur un dragon posé à 150 m ou moins. Batterie mobile : reste en batterie sur Rhaenys (3280,2240), guette le ciel et tire sur tout 
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 17 : tenir la barricade de l'embranchement tant qu'elle coûte plus à l'ennemi qu'à nous, pour couvrir la Fosse aux Dragons. La colonne du port a été repoussée deux fois ; on la laisse s'user contre la barricade, sans sortir.
- condition : Seconde heure : si la première heure a coûté plus d'un homme sur six, si l'effectif tombe sous 200, ou si un dragon brûle la barricade, la suite part (à couvert sous les toits d'abord si c'est le feu, puis repli en ordre). Sinon on tient la même ligne la seconde heure.
- arrêt : Aucune sortie devant la barricade, aucune poursuite vers le Petit-Septuaire ou le marché de Fer. On ne se laisse pas couper : on recule en ordre, on ne meurt pas sur place.
- **Hommes d'armes (2)** (hommes-d-armes) à rue-fer — 339 hommes, moral 7
- **Chasseurs de dragons** (chasseurs-de-dragons) à rue-fer — 60 hommes, moral 8

## Rencontres probables

### rue-fer
- noirs : Hommes d'armes (2) (269) ; Mercenaires (300) ; Arbalétriers (1) (200) ; Garde jurée (71) ; Septons et prêcheurs (20) ; Hommes d'armes (3) (345) ; Marins armés (2) (268) ; Arbalétriers (2) (200)
- verts : Hommes d'armes (1) (356) ; Arbalétriers (3) (178) ; Hommes d'armes (2) (339) ; Chasseurs de dragons (60) ; Maçons et charpentiers (3) (135) arrivant par rue
- passage « rue » : 140 engagés par camp et par tour → `node outils/resoudre.mjs combat --attaquants … --defenseurs … --passage rue --secteur rue-fer`
- secteur : feu 0, colère 5 contre les verts

### crochet
- noirs : Coupe-jarrets (80)
- verts : Maçons et charpentiers (1) (150) ; Piquiers (382) arrivant par rue
- passage « rue » : 140 engagés par camp et par tour → `node outils/resoudre.mjs combat --attaquants … --defenseurs … --passage rue --secteur crochet`

## Combats déjà engagés
- « La rue de Fer, au nord du Puits-de-Fer » : 0 cran(s) sur 3 pour les noirs (dernier combat au tour 10)
- « La place du Puits-de-Fer » : 0 cran(s) sur 3 pour les noirs (dernier combat au tour 20)

## Cavaliers des noirs
Le souverain (rhaenyra) est à quai-royal ; 6 cavalier(s) à sa main au début du tour, 2 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Cavaliers des verts
Le souverain (otto) est à donjon-rouge ; 4 cavalier(s) à sa main au début du tour, 4 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Atouts actifs

_Arbitre seul. Un atout ne se dit à l'adversaire que lorsqu'il joue : `node outils/atouts.mjs reveler <id>`. Quand il a servi : `node outils/atouts.mjs servir <id>` (ou `eteindre`)._

### Noirs (attaquant)
Aucun atout actif.

### Verts (defenseur)
- **Larys à l'œuvre** `verts-larys-a-l-oeuvre` — SECRET pour l'adversaire
  - Tant que lord Larys est libre et dans la ville, le défenseur reçoit à chaque tour un renseignement vrai : le poste et l'effectif exacts d'un pion adverse tiré au sort parmi ceux qui sont dans les murs ou à moins de 625 m (outils/atouts-info.mjs). Avant le premier tour, il sait où se tient un agent du réseau adverse (déjà dans sa vue). L'atout s'éteint si Larys est pris, tué ou sorti de la ville.

Servis ou éteints : Vhagar rappelé (Verts, tour 10) ; Porte fêlée (Noirs, tour 2) ; Poterne oubliée (Noirs, tour 6) ; Corbeaux interceptés (Noirs, tour 3).

## Où sont les pions (début du tour)
_Tout ce qu'il faut pour `poser` ou `ranger` sans chercher dans `etat/verite.json` : n'y va que pour un champ qui n'est pas ici._

**Ceux qui ont reçu un ordre ce tour (33)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| reseau-mysaria | noirs | crochet | 3320 | 1330 | caché dans les maisons du Crochet, guette la Poterne de l'ouest et les Rues de la poterne | — | — | — |
| caraxes | noirs | porte-fer | 3969 | 1863 | couvre par le tir | — | — | — |
| fer-hda-1 | noirs | porte-fer | 4440 | 1992 | en marche | ébranlé | — | rhaenyra-la-colonne-de-fer |
| fer-sapeurs | noirs | porte-fer | 4403 | 2060 | réquisitionne les vivres | — | — | rhaenyra-la-colonne-de-fer |
| fer-train-1 | noirs | porte-fer | 3990 | 1885 | en marche | — | — | rhaenyra-la-colonne-de-fer |
| fer-train-2 | noirs | porte-fer | 4351 | 2057 | en marche | — | — | rhaenyra-la-colonne-de-fer |
| septons-1 | noirs | rue-fer | 3837 | 1762 | prêchent au Petit-Septuaire, derrière les lignes | — | — | — |
| flotte-escadre | noirs | embouchure | 4850 | -90 | bloque la rade | — | — | rhaenyra-la-flotte |
| flotte-galeres | noirs | embouchure | 4700 | -30 | bloque la rade | — | — | rhaenyra-la-flotte |
| flotte-scorpions | noirs | embouchure | 4700 | -30 | bloque la rade | — | — | rhaenyra-la-flotte |
| port-hda | noirs | rue-fer | 3790 | 1805 | repoussés une seconde fois, fixent la barricade à 150 m, à couvert | ébranlé | — | rhaenyra-le-debarquement-du-port |
| port-marins-2 | noirs | rue-fer | 3810 | 1820 | ébranlés, reculent à couvert des maisons | ébranlé | — | rhaenyra-le-debarquement-du-port |
| port-arb | noirs | rue-fer | 3700 | 1770 | à couvert des maisons, rechargent | — | — | rhaenyra-le-debarquement-du-port |
| couchant-chev-1 | noirs | plaine-couchant | 568 | 1650 | coupe la route | — | — | rhaenyra-la-garde-du-couchant |
| couchant-chev-2 | noirs | plaine-couchant | 473 | 1650 | coupe la route | — | — | rhaenyra-la-garde-du-couchant |
| p-tyland | verts | donjon-rouge | 3456 | 1147 | à Maegor, avec le trésor | valide ; maître des finances, sait où est l'or | — | — |
| p-tresor | verts | donjon-rouge | 3456 | 1147 | à Maegor, derrière le pont-levis ; la barque n'a pu le prendre | tirage : part déjà sortie de la ville | — | — |
| dr-garde-maison | verts | donjon-rouge | 3734 | 1241 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale | verts | donjon-rouge | 3456 | 1147 | garde le trésor | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-juree | verts | donjon-rouge | 3393 | 1276 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| dr-arbaletriers | verts | donjon-rouge | 3379 | 1230 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-scorpions-b | verts | donjon-rouge | 3783 | 1317 | guette le ciel | — | — | otto-la-garnison-du-donjon-rouge |
| dr-train | verts | donjon-rouge | 3733 | 1196 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| gad-piquiers | verts | rue-fer | 3560 | 1700 | en marche | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| fer-hommes-d-armes | verts | rue-fer | 3592 | 1720 | à la barricade de la place du Puits-de-Fer | ébranlé | — | otto-la-garde-de-la-porte-de-fer |
| fer-arbaletriers | verts | rue-fer | 3575 | 1690 | derrière la barricade de la place du Puits-de-Fer | ébranlé | — | otto-la-garde-de-la-porte-de-fer |
| fer-macons | verts | crochet | 3488 | 1576 | en déroute, refluent au carrefour des Cuisines | en déroute | — | otto-la-garde-de-la-porte-de-fer |
| drg-manteaux | verts | porte-dragons | 3176 | 2870 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| drg-arbaletriers | verts | porte-dragons | 3103 | 2849 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| drg-scorpions | verts | porte-dragons | 3177 | 2915 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| drg-macons | verts | porte-dragons | 3144 | 3012 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| res-hommes-d-armes | verts | rue-fer | 3625 | 1996 | tient la barricade de la rue de Fer, au contact | — | — | otto-la-reserve-de-la-rue-de-fer |
| res-chasseurs | verts | rue-fer | 3400 | 2020 | cachés près de la Fosse aux Dragons, guettent un dragon posé | — | — | otto-la-reserve-de-la-rue-de-fer |

**Les autres (28)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| syrax | noirs | embouchure | 5199 | -235 | couvre par le tir | — | — | — |
| fumee-des-mers | noirs | plaine-nord | 4400 | 3600 | en vol hors de portée des scorpions, attend que Caraxès les fasse taire | — | — | — |
| fer-hda-2 | noirs | rue-fer | 3913 | 1909 | reformés au Petit-Septuaire, face à l'ouest et au sud | — | — | rhaenyra-la-colonne-de-fer |
| fer-merc | noirs | rue-fer | 3721 | 1835 | en seconde ligne derrière le port, arrivés en fin d'heure | — | — | rhaenyra-la-colonne-de-fer |
| fer-arb | noirs | rue-fer | 3848 | 1879 | tirent sur le Puits-de-Fer à l'heure où ceux du port rechargent | — | — | rhaenyra-la-colonne-de-fer |
| fer-jures | noirs | rue-fer | 3750 | 1905 | arrière-garde dans la rue, face à la barricade du sud | — | — | rhaenyra-la-colonne-de-fer |
| port-marins-1 | noirs | porte-fer | 4317 | 2094 | sur le rempart | — | — | rhaenyra-le-debarquement-du-port |
| port-coupe | noirs | crochet | 3290 | 1300 | cachés dans les maisons du Crochet, guettent la Poterne de l'ouest | — | — | rhaenyra-le-debarquement-du-port |
| couchant-eclaireurs | noirs | baraques-gue | 1250 | 550 | surveille la route | — | — | rhaenyra-la-garde-du-couchant |
| vhagar | verts | donjon-rouge | 3589 | 1146 | rentré se poser dans la grande cour après une passe sur la rue de Fer | — | — | — |
| dreamfyre | verts | rhaenys | 3264 | 2040 | posé, à la chaîne | — | — | — |
| shrykos | verts | rhaenys | 3263 | 1995 | à la chaîne | — | — | — |
| morghul | verts | rhaenys | 3265 | 2085 | à la chaîne | — | — | — |
| p-aegon | verts | rive-sud | 2146 | -1672 | a passé le fleuve en litière, à l'essart du Bac avec ses enfants | alité, brûlé, ne marche pas seul | — | — |
| p-alicent | verts | rive-sud | 2140 | -1680 | a passé le fleuve derrière le roi | valide | — | — |
| p-otto | verts | donjon-rouge | 3450 | 1230 | — | valide ; Main du roi, il commande la défense | — | — |
| p-helaena | verts | rive-sud | 2150 | -1665 | a passé le fleuve avec le roi, auprès de ses enfants | tirage (lié à celui de Dreamfyre) | — | — |
| p-jaehaera | verts | rive-sud | 2146 | -1672 | passée le fleuve avec son frère, vers l'essart du Bac et le Bois-du-Roi | enfant | — | — |
| p-maelor | verts | rive-sud | 2146 | -1672 | passé le fleuve, vers l'essart du Bac et le Bois-du-Roi | enfant en bas âge | — | — |
| p-larys | verts | donjon-rouge | 3455 | 1228 | — | valide ; connaît les passages du château | — | — |
| p-orwyle | verts | donjon-rouge | 3420 | 1235 | — | valide ; tient la roukerie et les corbeaux | — | — |
| dr-scorpions-a | verts | porte-lion | 1300 | 1480 | en batterie | — | — | otto-la-garnison-du-donjon-rouge |
| dr-macons | verts | crochet | 3407 | 1276 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| gad-arbaletriers | verts | porte-gadoue | 3384 | 625 | couvre par le tir | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gad-scorpions | verts | porte-gadoue | 3296 | 631 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gad-macons | verts | porte-gadoue | 3423 | 672 | en renfort | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| fer-scorpions | verts | porte-fer | 4368 | 2143 | prise sur le rempart | rendu | — | otto-la-garde-de-la-porte-de-fer |
| res-scorpions-mobiles | verts | rhaenys | 3280 | 2240 | guette le ciel | — | — | otto-la-reserve-de-la-rue-de-fer |
