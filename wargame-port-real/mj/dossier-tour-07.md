# Dossier du tour 07 — phase assaut, un tour = 60 minutes

_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._

## Rhaenyra Targaryen (noirs)
Celui qui ordonne se trouve à : baraques-gue.

## Ser Otto Hightower (verts)
Celui qui ordonne se trouve à : donjon-rouge.

### Ordre 1 — reserve-hommes-d-armes, reserve-scorpions, gadoue-scorpions : Message au commandant → porte-vieille (point de l'ordre : x 1752, y 2784)
- **PARTI À CHEVAL, PAS ENCORE ARRIVÉ** (43 min, par crochet → casernes → grande-place → porte-vieille) : il arrivera au tour 8. **CET ORDRE N'EXISTE PAS ENCORE pour sa cible : ne l'applique pas ce tour.** S'il est pris en route : `node outils/cavaliers.mjs perdu cav-v-7-29`.
- **MESSAGE AU COMMANDANT de « La réserve de la grande place » (le capitaine des Hommes d'armes)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Votre mission de la Vieille Porte tient : chasser les coupe-jarrets, refermer la porte et la barricader avec les seaux. Fait nouveau : les prêcheurs ennemis ont monté le quartier de la Vieille Porte contre nous, et sa colère est au bord de l'émeute. Dès que la porte est refermée et que le quartier est à vous seuls, faites-y distribuer du grain (« Distribuer du grain ») par la troupe que vous y laissez, et cela avant l'aube. Il faut aussi chasser les prêcheurs, mais sans violence contre les habitants : aucun pillage, aucun feu. Autre fait nouveau : l'ennemi bat la porte du Roi avec deux béliers. Le prince Aemond et Vhagar frappent ce tour les béliers et les archers au pied de la porte. Votre batterie mobile et la batterie (2) continuent de tirer sur tout ce qui approche de la porte du Roi. — Limite : Ne pas sortir des murs. Pas un homme ne s'en prend aux habitants : le quartier doit se calmer, pas s'embraser. Ne pas engager les hommes d'armes sur le rempart. — Devant l'imprévu : Si la porte du Roi cède avant que vous ayez fini à la Vieille Porte : laissez cent hommes et les seaux tenir la Vieille Porte refermée, et ramenez les trois cents autres à la fourche du Pain pour tenir la rue derrière la porte du Roi avec le Guet. Si une foule se lève à la Vieille Porte : ne la chargez pas, reculez en ordre à la fourche des Tonnelles et faites-moi prévenir. Si l'armée ennemie est entrée en force par la Vieille Porte : barrez la rue aux Tavernes-Basses comme dit. — Compte rendu attendu : Dès la porte refermée, ou perdue : son état, la colère du quartier, et ce que vous savez de la porte du Roi. Ensuite à chaque alerte.
- quand : immédiatement
- but : Votre mission de la Vieille Porte tient : chasser les coupe-jarrets, refermer la porte et la barricader avec les seaux. Fait nouveau : les prêcheurs ennemis ont monté le quartier de la Vieille Porte contre nous, et sa colère est au bord de l'émeute. Dès que la porte est refermée et que le quartier est à vous seuls, faites-y distribuer du grain (« Distribuer du grain ») par la troupe que vous y laissez, et cela avant l'aube. Il faut aussi chasser les prêcheurs, mais sans violence contre les habitants : aucun pillage, aucun feu. Autre fait nouveau : l'ennemi bat la porte du Roi avec deux béliers. Le prince Aemond et Vhagar frappent ce tour les béliers et les archers au pied de la porte. Votre batterie mobile et la batterie (2) continuent de tirer sur tout ce qui approche de la porte du Roi.
- condition : Si la porte du Roi cède avant que vous ayez fini à la Vieille Porte : laissez cent hommes et les seaux tenir la Vieille Porte refermée, et ramenez les trois cents autres à la fourche du Pain pour tenir la rue derrière la porte du Roi avec le Guet. Si une foule se lève à la Vieille Porte : ne la chargez pas, reculez en ordre à la fourche des Tonnelles et faites-moi prévenir. Si l'armée ennemie est entrée en force par la Vieille Porte : barrez la rue aux Tavernes-Basses comme dit.
- arrêt : Ne pas sortir des murs. Pas un homme ne s'en prend aux habitants : le quartier doit se calmer, pas s'embraser. Ne pas engager les hommes d'armes sur le rempart.
- **Hommes d'armes** (hommes-d-armes) à porte-vieille — 400 hommes, moral 7
  - commandement : au tour suivant (4 secteurs)
- **Batterie de scorpions mobile** (scorpions-mobiles) à porte-roi — 8 hommes, moral 6
  - commandement : au tour suivant (4 secteurs)
  - trajet : porte-roi → rue-acier → grande-place → porte-vieille — 2433 m, environ 144 min ; N'ARRIVE PAS ce tour (il lui manque 84 min)
- **Batterie de scorpions (2)** (batterie-de-scorpions) à grande-place — 12 hommes, moral 6
  - commandement : au tour suivant (3 secteurs)
  - trajet : grande-place → porte-vieille — 1156 m, environ 55 min ; ARRIVE ce tour, en fin de tour

### Ordre 2 — gadoue-piques, gadoue-guet, gadoue-arbaletriers, gadoue-macons : Message au commandant → porte-roi (point de l'ordre : x 1908, y 654)
- **PAR CAVALIER** (25 min, par marche-poissons → porte-gadoue) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-v-7-30`.
- **MESSAGE AU COMMANDANT de « La garde de la porte de la Gadoue » (le capitaine des Piquiers)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : L'escorte est passée et les enfants sont sur l'autre rive : merci. Nouvelle mission : l'ennemi bat la porte du Roi au bélier, et personne n'y dresse de barricade. Envoyez-y tout de suite vos Maçons et charpentiers (2), par l'intérieur de la ville. Ils doivent dresser une barricade dans la rue derrière la porte du Roi et réparer le vantail tant qu'il tient. Votre barricade de la Gadoue est finie ; c'est la seule exception à la règle « ne pas dégarnir ». Le reste de votre garde tient la porte de la Gadoue et le mur du fleuve, comme avant. — Limite : Seuls les maçons partent. La porte de la Gadoue reste close ; personne ne sort des murs. — Devant l'imprévu : Si la Gadoue est attaquée avant le départ des maçons : ils restent et vous tenez. Si la porte du Roi est déjà tombée à leur arrivée : ils barricadent la rue plus en arrière, à la fourche du Pain, avec le Guet qui s'y repliera. Si des barques ennemies paraissent sur la Néra : prévenez-moi aussitôt. — Compte rendu attendu : Quand les maçons sont partis, puis ce que l'on voit sur le fleuve, à chaque alerte.
- quand : immédiatement
- but : L'escorte est passée et les enfants sont sur l'autre rive : merci. Nouvelle mission : l'ennemi bat la porte du Roi au bélier, et personne n'y dresse de barricade. Envoyez-y tout de suite vos Maçons et charpentiers (2), par l'intérieur de la ville. Ils doivent dresser une barricade dans la rue derrière la porte du Roi et réparer le vantail tant qu'il tient. Votre barricade de la Gadoue est finie ; c'est la seule exception à la règle « ne pas dégarnir ». Le reste de votre garde tient la porte de la Gadoue et le mur du fleuve, comme avant.
- condition : Si la Gadoue est attaquée avant le départ des maçons : ils restent et vous tenez. Si la porte du Roi est déjà tombée à leur arrivée : ils barricadent la rue plus en arrière, à la fourche du Pain, avec le Guet qui s'y repliera. Si des barques ennemies paraissent sur la Néra : prévenez-moi aussitôt.
- arrêt : Seuls les maçons partent. La porte de la Gadoue reste close ; personne ne sort des murs.
- **Piquiers (1)** (piquiers) à porte-gadoue — 400 hommes, moral 7
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → culpucier → rive-nera → porte-roi — 2346 m, environ 70 min ; N'ARRIVE PAS ce tour (il lui manque 10 min)
- **Manteaux d'or (Guet) (1)** (manteaux-d-or) à porte-gadoue — 300 hommes, moral 6
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → rive-nera → porte-roi — 1658 m, environ 28 min ; ARRIVE ce tour, il lui reste 32 min
- **Arbalétriers (2)** (arbaletriers) à porte-gadoue — 200 hommes, moral 6
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → culpucier → rive-nera → porte-roi — 2346 m, environ 56 min ; ARRIVE ce tour, en fin de tour
- **Maçons et charpentiers (2)** (macons) à porte-gadoue — 150 hommes, moral 5
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → culpucier → rive-nera → porte-roi — 2346 m, environ 56 min ; ARRIVE ce tour, en fin de tour

### Ordre 3 — vhagar : bruler-point → baraques-gue (point de l'ordre : x 1865, y 605)
- **N'EST PAS PARTI** : pas de cavalier libre : l'ordre ne part pas. Ne l'applique pas ; dis-le au souverain dans son compte rendu.
- quand : immédiatement
- but : Briser l'assaut de la porte du Roi : brûler le second bélier, les hommes d'armes qui le servent et les archers massés devant la porte, aux baraques du gué. Le feu ne doit pas toucher la porte elle-même : la flamme part du côté des champs, à quarante pas au moins du vantail. Un seul piqué bref, puis retour se poser à la Fosse aux Dragons, à l'abri des batteries.
- condition : Si un dragon ennemi est en l'air ou se montre : pas de duel. Vhagar rentre aussitôt à la Fosse, sous les scorpions. Si les scorpions ennemis ou le tir sont trop lourds au piqué, il ne repasse pas.
- **Vhagar** (dragon) à rhaenys — endurance 4/4
  - commandement : au tour suivant (2 secteurs) ; ou porté par un dragon (son action légère)
  - trajet : en vol, il y est dans le tour

### Ordre 4 — p-larys : Retourner le quartier de la Vieille Porte → porte-vieille (point de l'ordre : x 1752, y 2784)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Empêcher l'émeute de la Vieille Porte avant l'aube. Les gens de Larys font dire dans le quartier que les coupe-jarrets de la reine ont ouvert la porte pour piller les maisons, et que le pain du roi arrive. Ils nomment les prêcheurs aux hommes d'armes qui reprennent la porte, et cherchent où sont les seconds coupe-jarrets. Larys reste au château.
- condition : Larys ne sort pas du Donjon Rouge. Si ses gens sont démasqués, ils se taisent et rentrent.
- **lord Larys Fort** (personne) à donjon-rouge — valide ; connaît les passages du château
  - commandement : immédiat (même secteur)
  - trajet : donjon-rouge → crochet → casernes → grande-place → porte-vieille — 3339 m, environ 108 min ; N'ARRIVE PAS ce tour (il lui manque 48 min)

### Ordre 5 — p-aegon : rester
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Le roi reste alité à Maegor, sous la Garde Royale (1), à l'abri des pierres. Le déplacer coûte plus cher que de le garder.
- condition : Si l'ennemi est dans le Donjon Rouge, il est descendu par le passage de Maegor avec lord Larys.
- **Aegon II Targaryen** (personne) à donjon-rouge — alité, brûlé, ne marche pas seul
  - commandement : immédiat (même secteur)

## Les capitaines des Noirs (noirs)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — n2-hommes-d-armes-1, n2-levees-2, n2-hommes-d-armes-2, n2-archers-2, n2-archers-1, n2-hommes-d-armes-3, n2-trebuchet-1, n2-train-1, n2-levees-1, n2-septons-3 : Assaillir une porte → porte-roi (point de l'ordre : x 1908, y 654)
- **ORDRE DE BATAILLE « Bataille 1 »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (1), Levées (2), Hommes d'armes (2), Archers (2), Archers (1), Hommes d'armes (3), Trébuchet, Train de bagages, Levées (1), Septons et prêcheurs (3)
- rôles : Hommes d'armes (1) au bélier sous la porte. Hommes d'armes (2) au second bélier, relève les (1) dès qu'ils ont perdu un homme sur six ou flanchent. Archers (1) et (2) à 150 m tirent sur le rempart de la porte pour faire baisser la tête aux Manteaux d'or au-dessus des béliers (garder deux tours de flèches ; à court, aller au train se ravitailler). Levées (1) et (2) à 250 m derrière, prêtes à releve
- quand : immédiatement
- but : J'exécute l'ordre de la reine (tour 5) : battre la porte du Roi au bélier sans attendre le trébuchet, jusqu'à ce qu'elle cède, puis pousser vers les rues de la poterne au pied du Donjon Rouge pour y entrer discrètement et prendre le roi et sa famille vivants.
- condition : Si à la seconde heure la porte tient et que les béliers ont perdu un homme sur six, les relever par les Hommes d'armes (2) plutôt que d'insister avec des troupes épuisées ; si les deux bélier sont repoussés, repli à 400 m hors de tir et laisser le trébuchet battre la porte avant de reprendre.
- arrêt : Pas de feu, pas de pillage, aucune violence contre les habitants. Si la bataille perd le quart de ses hommes (environ 750), cesser l'assaut et se replier à 400 m. Ne pas poursuivre une sortie sous le rempart.
- **Hommes d'armes (1)** (hommes-d-armes) à baraques-gue — 391 hommes, moral 7
  - trajet : baraques-gue → porte-roi — 516 m, environ 27 min ; ARRIVE ce tour, il lui reste 33 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Levées (2)** (levees) à baraques-gue — 450 hommes, moral 5
  - trajet : baraques-gue → porte-roi — 516 m, environ 30 min ; ARRIVE ce tour, il lui reste 30 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Hommes d'armes (2)** (hommes-d-armes) à baraques-gue — 400 hommes, moral 7
  - trajet : baraques-gue → porte-roi — 516 m, environ 27 min ; ARRIVE ce tour, il lui reste 33 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Archers (2)** (archers) à baraques-gue — 300 hommes, moral 6
  - trajet : baraques-gue → porte-roi — 516 m, environ 27 min ; ARRIVE ce tour, il lui reste 33 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Archers (1)** (archers) à baraques-gue — 300 hommes, moral 6
  - trajet : baraques-gue → porte-roi — 516 m, environ 27 min ; ARRIVE ce tour, il lui reste 33 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Hommes d'armes (3)** (hommes-d-armes) à baraques-gue — 400 hommes, moral 7
  - trajet : baraques-gue → porte-roi — 516 m, environ 27 min ; ARRIVE ce tour, il lui reste 33 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Trébuchet** (trebuchet) à baraques-gue — 30 hommes, moral 6
  - trajet : baraques-gue → porte-roi — 516 m, environ 77 min ; N'ARRIVE PAS ce tour (il lui manque 17 min)
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Train de bagages** (train) à baraques-gue — 60 hommes, moral 4
  - trajet : baraques-gue → porte-roi — 516 m, environ 36 min ; ARRIVE ce tour, il lui reste 24 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Levées (1)** (levees) à baraques-gue — 450 hommes, moral 5
  - trajet : baraques-gue → porte-roi — 516 m, environ 30 min ; ARRIVE ce tour, il lui reste 30 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**
- **Septons et prêcheurs (3)** (septons) à baraques-gue — 20 hommes, moral 6
  - trajet : baraques-gue → porte-roi — 516 m, environ 25 min ; ARRIVE ce tour, il lui reste 35 min
  - **obstacle : La porte du Roi est fermée (4 points) : il faut la forcer ou escalader**

### Ordre 2 — n2-coupe-jarrets-1, n2-septons-2 : Tenir → quartiers-nord (point de l'ordre : x 2290, y 2680)
- **ORDRE DE BATAILLE « Bataille 2 »**, chef le capitaine des Coupe-jarrets : il vaut pour Coupe-jarrets (1), Septons et prêcheurs (2) ; DÉTACHÉES (par messager seulement) : Coupe-jarrets (2), Septons et prêcheurs (1)
- rôles : Septons-2 continuent de prêcher dans les quartiers du nord, sans feu, sans violence. CJ-1 les gardent sans se montrer, dans les ruelles, entre eux et les Tavernes-Basses. CJ-2 et Septons-1 ont leur propre ordre : ils sortent par la Vieille Porte.
- quand : immédiatement
- but : J'exécute l'ordre du T4 et j'improvise devant un fait nouveau : 400 hommes d'armes et le guet sont aux Tavernes-Basses. Le groupe du nord reste caché dans les quartiers du nord et continue d'y tourner la colère contre les Verts, sans combattre.
- condition : Si le groupe est découvert et attaqué, il rompt le contact et se replie par-dessus le mur sur le bois de la Butte.
- arrêt : Ne pas combattre les hommes d'armes. Ne pas aller à l'est vers la colline de Rhaenys (au-delà de x 2450). Ni feu, ni pillage, ni violence contre les habitants.
- **Coupe-jarrets (1)** (coupe-jarrets) à quartiers-nord — 80 hommes, moral 6
- **Septons et prêcheurs (2)** (septons) à quartiers-nord — 20 hommes, moral 6

### Ordre 3 — n2-coupe-jarrets-2 : Se replier → plaine-couchant (point de l'ordre : x 720, y 3620)
- quand : immédiatement
- but : J'improvise : 400 hommes d'armes et 200 du guet sont à 160 m de la porte, et 80 coupe-jarrets ne la tiendront pas contre eux. Les septons-1 sortent d'abord, puis vous les suivez jusqu'au bois de la Butte, pour sauver la troupe et pouvoir rentrer une autre nuit.
- condition : Tenir le haut du rempart et la porte jusqu'à ce que les septons-1 soient dehors, puis sortir. Si la porte est fermée, descendre par les échelles. Ne pas engager la mêlée, sauf pour se dégager.
- **Coupe-jarrets (2)** (coupe-jarrets) à plaine-couchant — 80 hommes, moral 6
  - terrain où il se tient : **Le bois de la Butte** (bois-butte) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - terrain où il va : **Le bois de la Butte** (bois-butte) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien

### Ordre 4 — n2-septons-1 : Se replier → plaine-couchant (point de l'ordre : x 720, y 3620)
- quand : immédiatement
- but : J'improvise : de fortes troupes vertes approchent de la Vieille Porte. Les septons sortent tout de suite par la porte, couverts par CJ-2, et vont au bois de la Butte pour ne pas être pris.
- condition : Si la porte est fermée, passer le rempart par les échelles de CJ-2.
- **Septons et prêcheurs (1)** (septons) à plaine-couchant — 20 hommes, moral 6
  - terrain où il se tient : **Le bois de la Butte** (bois-butte) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - terrain où il va : **Le bois de la Butte** (bois-butte) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien

### Ordre 5 — n2-eclaireurs-1, n2-eclaireurs-2 : Se porter à → plaine-nord (point de l'ordre : x 3144, y 3500)
- **ORDRE DE BATAILLE « Bataille 3 »**, chef le capitaine des Éclaireurs à cheval : il vaut pour Éclaireurs à cheval (1), Éclaireurs à cheval (2)
- rôles : Éclaireurs (1) en tête, au plus loin du mur ; éclaireurs (2) suivent à 200 m et regardent vers les murs et la route du sud. Tous restent à plus de 400 m du rempart (scorpions à la porte des Dragons).
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 2 : étape suivante de la ronde des portes hors les murs, devant la porte des Dragons, pour intercepter toute personne de rang qui fuirait la ville et la ramener vivante au camp de la reine.
- condition : Si une sortie ou une personne de rang est vue, abandonner la ronde pour la suivre de loin et donner l'alerte.
- arrêt : Jamais à moins de 350 m d'un mur. Ne pas attaquer une troupe en armes, aucun mal aux personnes royales, aucun pillage. Groupe escorté qui sort : le suivre de loin et prévenir la reine. Cavalerie en nombre : l'éviter et prévenir la bataille 1. Dragon qui descend : se disperser à couvert.
- **Éclaireurs à cheval (1)** (eclaireurs) à plaine-nord — 60 hommes, moral 6
- **Éclaireurs à cheval (2)** (eclaireurs) à plaine-nord — 60 hommes, moral 6

## Les capitaines des Verts (verts)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — fer-guet : Tirer sur une troupe → porte-roi (point de l'ordre : x 1908, y 654)
- quand : immédiatement
- but : J'exécute l'ordre du t3 : le Guet tient la porte du Roi depuis le rempart et les tours. Il tire sur les hommes d'armes qui sont au bélier, au pied de la porte, pour casser l'enfoncement. Il reste à couvert derrière le parapet et dans les tours, jamais dans la rue en face de la porte.
- condition : Si la porte du Roi cède : le Guet descend tenir la rue juste derrière la porte, en attendant la contre-attaque de la réserve. Il ne quitte jamais le secteur de la porte du Roi sans un ordre de ser Otto. S'il n'a plus de flèches, il tient le rempart à l'arme blanche.
- **Manteaux d'or (Guet) (2)** (manteaux-d-or) à porte-roi — 300 hommes, moral 6

### Ordre 2 — fer-piques : Barricader une rue → porte-fer (point de l'ordre : x 4400, y 1992)
- quand : immédiatement
- but : J'exécute l'ordre du t3 : tenir la porte de Fer. Les piques rentrent dans les murs et barrent la rue derrière la porte de Fer, pour qu'un bélier qui la passerait tombe sur un mur de piques. Je corrige leur blocage hors les murs, qui dure depuis le t4.
- condition : Ne jamais ouvrir la porte ni sortir des murs. Si l'ennemi attaque la porte de Fer avant que la barricade soit finie, les piques tiennent la porte elle-même, sans en sortir.
- **Piquiers (2)** (piquiers) à porte-fer — 400 hommes, moral 7

### Ordre 3 — gadoue-piques, gadoue-guet, gadoue-arbaletriers, gadoue-macons : Tenir un rempart → porte-gadoue (point de l'ordre : x 3384, y 612)
- **ORDRE DE BATAILLE « La garde de la porte de la Gadoue »**, chef le capitaine des Piquiers : il vaut pour Piquiers (1), Manteaux d'or (Guet) (1), Arbalétriers (2), Maçons et charpentiers (2)
- rôles : Piquiers : tiennent la porte et la poterne. Ils n'ouvrent la poterne qu'à l'escorte (deux chevaliers de la Garde Royale, deux enfants, ordre scellé de la Main), le temps du passage, puis la referment aussitôt. Arbalétriers : sur le rempart face au quai d'amont, ils couvrent l'escorte et la barque, et tirent sur toute barque ennemie qui approche. Guet : tient le mur du fleuve jusqu'au marché aux po
- quand : immédiatement
- but : J'exécute l'ordre reçu au t4 : tenir la porte de la Gadoue et le mur du fleuve, porte close, et couvrir cette nuit l'escorte de la Garde Royale jusqu'au quai d'amont puis jusqu'au milieu de la Néra. C'est la porte la plus faible de la ville : elle ne doit pas tomber par surprise.
- arrêt : En dehors de l'escorte, aucune porte ne s'ouvre et personne ne sort des murs. Si des barques ou des navires ennemis sont devant le quai d'amont, la poterne reste close et l'escorte est renvoyée au château. Si un dragon ennemi passe, tout le monde se met à couvert dans les tours et derrière le parapet. Si la porte est attaquée, on la tient, et on se replie derrière la barricade si elle cède.
- **Piquiers (1)** (piquiers) à porte-gadoue — 400 hommes, moral 7
- **Manteaux d'or (Guet) (1)** (manteaux-d-or) à porte-gadoue — 300 hommes, moral 6
- **Arbalétriers (2)** (arbaletriers) à porte-gadoue — 200 hommes, moral 6
- **Maçons et charpentiers (2)** (macons) à porte-gadoue — 150 hommes, moral 5

### Ordre 4 — gadoue-macons : Barricader une rue → porte-gadoue (point de l'ordre : x 3390, y 700)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t2 et au t4. Je dresse la barricade dans la rue derrière la porte de la Gadoue, entre la porte et la place des Entrepôts, pour que la porte tienne même enfoncée. Exception à l'ordre de bataille : rien ne me prouve qu'elle soit dressée.
- condition : Si la barricade est déjà debout, la renforcer puis rester au pied de la porte pour la réparer. Si un dragon passe : à couvert derrière la barricade.
- **Maçons et charpentiers (2)** (macons) à porte-gadoue — 150 hommes, moral 5

### Ordre 5 — dragons-guet, dragons-scorpions, dragons-macons : Tenir un rempart → porte-dragons (point de l'ordre : x 3159, y 2825)
- **ORDRE DE BATAILLE « La garde de la porte des Dragons »**, chef le capitaine des Manteaux d'or (Guet) : il vaut pour Manteaux d'or (Guet) (3), Batterie de scorpions (4), Maçons et charpentiers (3) ; DÉTACHÉES (par messager seulement) : Milice urbaine (1)
- rôles : Le Guet tient le mur à côté de la porte et poste des guetteurs face à l'ouest, le long du chemin de ronde sud. Les scorpions restent sur la tour de la porte et guettent le ciel ; eux seuls tirent sur un dragon. Les maçons tournent la barricade du Dragon-Tombé face à l'ouest, puis reviennent à la porte pour l'entretenir. La milice reste à la porte du Roi, sur le rempart.
- quand : immédiatement
- but : J'exécute l'ordre d'Otto reçu au t5 : tenir la porte des Dragons et son mur, porte fermée, sans sortie, en surveillant l'intérieur à l'ouest le long du mur du sud (Vieille Porte ouverte selon Otto).
- arrêt : Ne jamais ouvrir la porte ni sortir. Ne pas marcher sur la Vieille Porte : c'est le travail de la réserve. Si le Guet est près d'être détruit, il se replie sur la tour de la porte et tient.
- **Manteaux d'or (Guet) (3)** (manteaux-d-or) à porte-dragons — 300 hommes, moral 6
- **Batterie de scorpions (4)** (batterie-de-scorpions) à porte-dragons — 8 hommes, moral 6
- **Maçons et charpentiers (3)** (macons) à porte-dragons — 150 hommes, moral 5

### Ordre 6 — dragons-macons : Barricader une rue → porte-dragons (point de l'ordre : x 3084, y 2916)
- quand : immédiatement
- but : J'exécute l'ordre d'Otto : tourner la barricade du Dragon-Tombé face à l'ouest, contre un ennemi qui viendrait de la Vieille Porte par l'intérieur.
- condition : Une fois la barricade dressée, revenir à la porte des Dragons pour l'entretenir. Si l'ennemi arrive avant la fin du travail, se replier sur la tour de la porte.
- **Maçons et charpentiers (3)** (macons) à porte-dragons — 150 hommes, moral 5

### Ordre 7 — dragons-scorpions : Guetter le ciel → porte-dragons (point de l'ordre : x 3143, y 2967)
- quand : immédiatement
- but : J'exécute l'ordre d'Otto : la batterie garde le ciel au-dessus de la porte, et elle seule tire sur un dragon qui passe.
- condition : Ne tirer que sur un dragon à portée. Ne jamais quitter la tour de la porte.
- **Batterie de scorpions (4)** (batterie-de-scorpions) à porte-dragons — 8 hommes, moral 6

### Ordre 8 — dr-garde-a, dr-garde-b, dr-juree, dr-garde-royale-1, dr-garde-royale-2, dr-arbaletriers, dr-scorpions, dr-macons : Tenir → donjon-rouge (point de l'ordre : x 3734, y 1241)
- **ORDRE DE BATAILLE « La garnison du Donjon Rouge »**, chef le capitaine des Garde de maison : il vaut pour Garde de maison (1), Garde de maison (2), Garde jurée, Garde Royale et escorte (1), Garde Royale et escorte (2), Arbalétriers (1), Batterie de scorpions (1), Maçons et charpentiers (1) ; DÉTACHÉES (par messager seulement) : Chasseurs de dragons
- rôles : Garde de maison (1) tient la Voûte de la barbacane et la Herse. Garde jurée tient l'Escalier du boyau et couvre la Porte ferrée et la Poterne de l'ouest, sans jamais les quitter. Garde Royale (1) reste à Maegor auprès du roi, pont-levis levé. Arbalétriers tiennent la Courtine sud. Batterie de scorpions guette le ciel depuis la Tour du sud-est. Chasseurs de dragons restent cachés sur la colline de 
- quand : immédiatement
- but : J'exécute l'ordre reçu au t6 : tenir le Donjon Rouge, où sont le roi, la famille et le trésor ; aucun mur vide, chaque troupe à son lieu.
- condition : Si un passage inconnu est découvert sous le château : la troupe la plus proche le garde et les maçons le murent avant tout le reste.
- arrêt : Personne ne sort du château, hors l'escorte des enfants. On ne lève ni herse ni pont-levis pour un héraut ou un rendu. Si un dragon passe : tout le monde sous la pierre, seule la batterie tire.
- **Garde de maison (1)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
- **Garde de maison (2)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
- **Garde jurée** (garde-juree) à donjon-rouge — 100 hommes, moral 10
- **Garde Royale et escorte (1)** (garde-royale) à donjon-rouge — 30 hommes, moral 10
- **Garde Royale et escorte (2)** (garde-royale) à donjon-rouge — 30 hommes, moral 10
- **Arbalétriers (1)** (arbaletriers) à donjon-rouge — 200 hommes, moral 6
- **Batterie de scorpions (1)** (batterie-de-scorpions) à donjon-rouge — 20 hommes, moral 6
- **Maçons et charpentiers (1)** (macons) à donjon-rouge — 150 hommes, moral 5

### Ordre 9 — dr-garde-b : Tenir un rempart → crochet (point de l'ordre : x 3530, y 1391)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t6 : qu'aucun mur ne reste vide. Quarante hommes sûrs restent à Ses caves et à l'Escalier des caves ; le reste monte : cent au Mur du nord, soixante au Premier bout de mur.
- condition : Si l'ennemi débouche des caves, les quarante tiennent l'Escalier des caves et le Mur du nord en envoie cinquante à leur secours. Si un dragon passe, à couvert dans les tours du mur.
- **Garde de maison (2)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
  - trajet : donjon-rouge → crochet — 532 m, environ 13 min ; ARRIVE ce tour, il lui reste 47 min

### Ordre 10 — dr-macons : Barricader une rue → marche-poissons (point de l'ordre : x 3358, y 1137)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t6 : finir de murer Le boyau, puis aussitôt dresser la barricade derrière la Seconde porte.
- condition : Le boyau muré, passer à la Seconde porte (3587, 1194). Si des ennemis sortent du boyau, se retirer derrière la garde jurée et ne pas combattre.
- **Maçons et charpentiers (1)** (macons) à donjon-rouge — 150 hommes, moral 5
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 40 min

### Ordre 11 — dr-garde-royale-2 : Escorter → donjon-rouge (point de l'ordre : x 3379, y 1230)
- quand : cette nuit
- but : J'exécute l'ordre reçu au t6 : conduire de nuit le prince Maelor, la princesse Jaehaera et leur nourrice de Maegor par la Poterne de l'ouest jusqu'à la porte de la Gadoue et la barque de lord Larys au quai d'amont, sans torches, puis rentrer à Maegor.
- condition : S'ils entendent des rames ou voient des barques près du quai, ou trouvent la route tenue : retour à Maegor avec les enfants, sans combattre. Les enfants embarqués, rentrer à Maegor par la même route.
- **Garde Royale et escorte (2)** (garde-royale) à donjon-rouge — 30 hommes, moral 10

### Ordre 12 — reserve-hommes-d-armes, reserve-scorpions, gadoue-scorpions : Contre-attaquer → porte-vieille (point de l'ordre : x 1752, y 2784)
- **ORDRE DE BATAILLE « La réserve de la grande place »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes, Batterie de scorpions mobile, Batterie de scorpions (2) ; DÉTACHÉES (par messager seulement) : Compagnie du guet et des seaux, Milice urbaine (2)
- rôles : Les hommes d'armes (400) chargent en masse sous la voûte et dans la rue de la porte, sans monter au chemin de ronde au-delà de ce qu'il faut pour déloger ceux qui tiennent la herse et les battants. La compagnie du guet et des seaux suit à 50 m : dès que la voûte est à nous, elle ferme les battants, abaisse la herse si elle joue, et barricade derrière avec charrettes et tonneaux. La milice reste su
- quand : immédiatement
- but : J'exécute l'ordre URGENT reçu au t5 : chasser les quelque 80 coupe-jarrets et les septons qui tiennent la Vieille Porte ouverte de l'intérieur, reprendre le passage et la refermer. Une porte ouverte livre la ville : rien n'est plus important cette nuit.
- condition : Seconde heure : si la porte n'est pas reprise mais que l'ennemi n'a pas reçu de renfort, renouveler l'assaut ; si des renforts ennemis passent la porte, tenir le carrefour des Tavernes-Basses barricadé.
- arrêt : Ne pas sortir des murs pour poursuivre les fuyards. Si l'armée ennemie entre en force par la porte (plus que ces coupe-jarrets), ne pas se faire écraser : se replier et barrer la rue au carrefour des Tavernes-Basses (1812,2628), les seaux barricadant derrière, puis tenir la route de la grande place.
- **Hommes d'armes** (hommes-d-armes) à porte-vieille — 400 hommes, moral 7
- **Batterie de scorpions mobile** (scorpions-mobiles) à porte-roi — 8 hommes, moral 6
  - trajet : porte-roi → rue-acier → grande-place → porte-vieille — 2433 m, environ 144 min ; N'ARRIVE PAS ce tour (il lui manque 84 min)
- **Batterie de scorpions (2)** (batterie-de-scorpions) à grande-place — 12 hommes, moral 6
  - trajet : grande-place → porte-vieille — 1156 m, environ 55 min ; ARRIVE ce tour, en fin de tour

### Ordre 13 — reserve-scorpions : Tirer sur une colonne → porte-roi (point de l'ordre : x 1890, y 630)
- quand : immédiatement
- but : J'improvise dans l'esprit de l'ordre du t4 : on ne voit pas le trébuchet, mais un bélier bat la porte du Roi au pied du mur. Tirer sur les hommes d'armes au bélier pour casser l'assaut avant que la porte cède, puis sur le second bélier quand il relève le premier.
- condition : Si le trébuchet se montre à portée (350 m), il devient la cible. Si un dragon fond sur la batterie : tirer sur lui s'il est à portée, sinon servants à couvert dans la tour. Ne pas sortir des murs.
- **Batterie de scorpions mobile** (scorpions-mobiles) à porte-roi — 8 hommes, moral 6

### Ordre 14 — gadoue-scorpions : Guetter le ciel → grande-place (point de l'ordre : x 2376, y 1824)
- quand : à l'arrivée à la grande place
- but : J'improvise : la batterie rattachée s'installe à la grande place et garde le ciel du centre de la ville contre Syrax, perdue de vue depuis le t1.
- condition : Ne pas tirer sur une troupe au sol ; tenir la grande place.
- **Batterie de scorpions (2)** (batterie-de-scorpions) à grande-place — 12 hommes, moral 6

## Rencontres probables

### baraques-gue
- noirs : Syrax ; Hommes d'armes (1) (391) ; Hommes d'armes (2) (400) ; Archers (1) (300) ; Levées (1) (450) ; Train de bagages (60) ; Archers (2) (300) ; Trébuchet (30) ; Levées (2) (450) ; Hommes d'armes (3) (400) ; Septons et prêcheurs (3) (20)
- verts : Vhagar arrivant par ciel
- secteur : feu 0, colère 1 contre les verts

## Cavaliers des noirs
Le souverain (rhaenyra) est à baraques-gue ; 4 cavalier(s) à sa main au début du tour, 4 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Cavaliers des verts
Le souverain (otto) est à donjon-rouge ; 2 cavalier(s) à sa main au début du tour, 0 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Atouts actifs

_Arbitre seul. Un atout ne se dit à l'adversaire que lorsqu'il joue : `node outils/atouts.mjs reveler <id>`. Quand il a servi : `node outils/atouts.mjs servir <id>` (ou `eteindre`)._

### Noirs (attaquant)
- **Porte fêlée** `noirs-porte-felee` — cible : La porte du Roi — SECRET pour l'adversaire
  - Cette porte commence à la moitié de ses points (5 au lieu de 10). Le défenseur l'ignore : il ne l'apprend que si une de ses troupes inspecte la porte pendant un tour entier sans rien faire d'autre, ou quand elle cède.
- **Espions dans la place** `noirs-espions-dans-la-place` — cible : Le Donjon Rouge — SECRET pour l'adversaire
  - À chaque tour, le camp qui a l'atout apprend le poste et l'effectif exacts d'un pion adverse présent dans ce secteur, tiré au sort (outils/atouts-info.mjs le fait et l'inscrit dans la vue). Rien si le secteur est vide. L'atout s'éteint si le secteur brûle au niveau 2 ou si le contre-espionnage adverse prend les espions.
- **Poterne oubliée** `noirs-poterne-oubliee` — cible : Rues de la poterne — SECRET pour l'adversaire
  - Ce passage du château est connu de l'attaquant et inconnu du défenseur : il n'est ni gardé ni sur le plan du défenseur. Cinquante hommes au plus le franchissent par tour, à pied, sans engin. Le défenseur le découvre dès qu'une de ses troupes voit des ennemis en sortir, ou s'il fouille le lieu voisin pendant un tour entier ; le passage entre alors dans son plan (`node outils/chateau.mjs connaitre`, ou `connu_de` complété) et se garde comme une porte.
  - secret de l'arbitre — tiré au sort : passage

### Verts (defenseur)
- **Contre-espionnage** `verts-contre-espionnage` — SECRET pour l'adversaire
  - Tout jet du réseau adverse où il risque d'être découvert se fait à −2. À la mise en place, outils/atouts.mjs a jeté 1d6 en secret : sur 5 ou 6, une des intelligences achetées par l'adversaire, tirée au sort, a échoué. Son effet de départ n'a pas été appliqué et le registre la porte « déjouée » ; l'adversaire la croit en place et ne l'apprend qu'en s'en servant.
  - secret de l'arbitre — dejouer : 1d6 → 2
- **Vhagar rappelé** `verts-vhagar-rappele` — 1 usage(s) restant(s) — SECRET pour l'adversaire
  - Le corbeau est parti avant la bataille, quel que soit le tirage « Où est Vhagar ». À partir du tour d'assaut tiré en secret (2d6 + 3, rangé dans `tirages.vhagar.rappel` et dans le registre), Vhagar arrive à la fin de tout tour où le défenseur l'ordonne, sans corbeau ni roukerie. Ni le défenseur ni l'attaquant ne connaissent ce tour : le défenseur sait seulement que le rappel est fait. Un dragon de l'attaquant en patrouille au nord le voit venir un tour avant.
  - secret de l'arbitre — tour : 2d6 + 3 → 9

Servis ou éteints : Cloches d'alarme (Verts, tour 2).

## Où sont les pions (début du tour)
_Tout ce qu'il faut pour `poser` ou `ranger` sans chercher dans `etat/verite.json` : n'y va que pour un champ qui n'est pas ici._

**Ceux qui ont reçu un ordre ce tour (39)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| n2-hommes-d-armes-1 | noirs | baraques-gue | 1890 | 630 | au bélier, au pied de la porte du Roi | — | — | rhaenyra-bataille-1 |
| n2-eclaireurs-1 | noirs | plaine-nord | 3199 | 3500 | en rangs, arrivée | — | — | rhaenyra-bataille-3 |
| n2-eclaireurs-2 | noirs | plaine-nord | 3144 | 3500 | en rangs, arrivée | — | — | rhaenyra-bataille-3 |
| n2-hommes-d-armes-2 | noirs | baraques-gue | 1850 | 595 | second bélier, prêt à relever | — | — | rhaenyra-bataille-1 |
| n2-archers-1 | noirs | baraques-gue | 1790 | 570 | à 150 m du mur, tire sur le rempart | — | — | rhaenyra-bataille-1 |
| n2-levees-1 | noirs | baraques-gue | 1720 | 470 | à 250 m derrière les béliers, prêtes à relever | — | — | rhaenyra-bataille-1 |
| n2-coupe-jarrets-1 | noirs | quartiers-nord | 2300 | 2690 | fait une proclamation | — | — | rhaenyra-bataille-2 |
| n2-coupe-jarrets-2 | noirs | plaine-couchant | 720 | 3620 | repliée, en rangs | — | — | rhaenyra-bataille-2 |
| n2-train-1 | noirs | baraques-gue | 1519 | 492 | en rangs, arrivée | — | — | rhaenyra-bataille-1 |
| n2-archers-2 | noirs | baraques-gue | 1830 | 540 | à 150 m du mur, tire sur le rempart | — | — | rhaenyra-bataille-1 |
| n2-trebuchet-1 | noirs | baraques-gue | 1679 | 402 | monte le trébuchet | — | — | rhaenyra-bataille-1 |
| n2-levees-2 | noirs | baraques-gue | 1690 | 520 | à 250 m derrière les béliers, prêtes à relever | — | — | rhaenyra-bataille-1 |
| n2-hommes-d-armes-3 | noirs | baraques-gue | 1450 | 450 | en réserve | — | — | rhaenyra-bataille-1 |
| n2-septons-1 | noirs | plaine-couchant | 720 | 3620 | repliée, en rangs | — | — | rhaenyra-bataille-2 |
| n2-septons-2 | noirs | quartiers-nord | 2273 | 2620 | fait une proclamation | — | — | rhaenyra-bataille-2 |
| n2-septons-3 | noirs | baraques-gue | 1421 | 485 | en rangs, arrivée | — | — | rhaenyra-bataille-1 |
| vhagar | verts | rhaenys | 3310 | 2060 | posé à la Fosse aux Dragons, le prince Aemond en selle | — | — | — |
| p-aegon | verts | donjon-rouge | 3456 | 1150 | alité à Maegor, sous la Garde Royale | alité, brûlé, ne marche pas seul | — | — |
| p-larys | verts | donjon-rouge | 3456 | 1293 | fouille les caves et passages | valide ; connaît les passages du château | — | — |
| dr-garde-a | verts | donjon-rouge | 3735 | 1286 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-b | verts | donjon-rouge | 3530 | 1391 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-juree | verts | donjon-rouge | 3734 | 1241 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-1 | verts | donjon-rouge | 3734 | 1241 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-2 | verts | donjon-rouge | 3379 | 1230 | en escorte | — | — | otto-la-garnison-du-donjon-rouge |
| dr-arbaletriers | verts | donjon-rouge | 3734 | 1241 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-scorpions | verts | donjon-rouge | 3734 | 1241 | guette le ciel | — | — | otto-la-garnison-du-donjon-rouge |
| dr-macons | verts | donjon-rouge | 3392 | 1231 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| gadoue-piques | verts | porte-gadoue | 3414 | 640 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-guet | verts | porte-gadoue | 3384 | 780 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-arbaletriers | verts | porte-gadoue | 3384 | 710 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-scorpions | verts | grande-place | 2376 | 1824 | en marche | — | — | otto-la-reserve-de-la-grande-place |
| gadoue-macons | verts | porte-gadoue | 3499 | 640 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| fer-piques | verts | porte-fer | 4473 | 1992 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-guet | verts | porte-roi | 1908 | 654 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| dragons-guet | verts | porte-dragons | 3159 | 2825 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-scorpions | verts | porte-dragons | 3143 | 2967 | guette le ciel | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-macons | verts | porte-dragons | 3144 | 3012 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| reserve-hommes-d-armes | verts | porte-vieille | 1752 | 2770 | a repris la Vieille Porte sans combat et l'a refermée | — | — | otto-la-reserve-de-la-grande-place |
| reserve-scorpions | verts | porte-roi | 1947 | 692 | engins en place | — | — | otto-la-reserve-de-la-grande-place |

**Les autres (26)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| reseau-mysaria | noirs | culpucier | 2900 | 1000 | caché | — | — | — |
| syrax | noirs | baraques-gue | 1480 | 330 | posé près de la bataille 1, la reine en selle | — | — | — |
| caraxes | noirs | plaine-couchant | -693 | 1017 | posé | — | — | — |
| voleur-de-moutons | noirs | baie | 6560 | 860 | en vol au-dessus de l'escadre, garde | — | — | — |
| n2-escadre-1 | noirs | baie | 6588 | 809 | en panne | — | — | — |
| n2-chevaliers-1 | noirs | plaine-nord | 3201 | 4325 | au camp | — | — | — |
| n2-eclaireurs-3 | noirs | plaine-nord | 3177 | 4553 | au camp | — | — | — |
| n2-eclaireurs-4 | noirs | abords-vieille-porte | 1680 | 2950 | en reconnaissance | — | — | — |
| n2-barques-1 | noirs | nera-amont | 2412 | -105 | à la rame | — | — | — |
| dreamfyre | verts | rhaenys | 3264 | 2040 | posé, à la chaîne | — | — | — |
| shrykos | verts | rhaenys | 3263 | 1995 | à la chaîne | — | — | — |
| morghul | verts | rhaenys | 3265 | 2085 | à la chaîne | — | — | — |
| p-alicent | verts | donjon-rouge | 3460 | 1147 | à Maegor, auprès du roi | valide | — | — |
| p-otto | verts | donjon-rouge | 3450 | 1230 | — | valide ; Main du roi, il commande la défense | — | — |
| p-helaena | verts | donjon-rouge | 3452 | 1145 | à Maegor, près de ses enfants | tirage (lié à celui de Dreamfyre) | — | — |
| p-jaehaera | verts | rive-sud | 4185 | -1530 | passée la Néra en barque, vers la lisière du Bois-du-Roi | enfant | — | — |
| p-maelor | verts | rive-sud | 4175 | -1524 | passé la Néra en barque, vers la lisière du Bois-du-Roi | enfant en bas âge | — | — |
| p-tyland | verts | donjon-rouge | 3430 | 1220 | — | valide ; maître des finances, sait où est l'or | — | — |
| p-orwyle | verts | donjon-rouge | 3455 | 1228 | — | valide ; tient la roukerie et les corbeaux | — | — |
| p-tresor | verts | donjon-rouge | 3458 | 1143 | dans les caves de Maegor, sous la garde de ser Tyland | tirage : part déjà sortie de la ville | — | — |
| dr-chasseurs | verts | visenya | 1801 | 1375 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| fer-arbaletriers | verts | porte-fer | 4415 | 2062 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-scorpions | verts | porte-fer | 4376 | 2018 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| dragons-milice | verts | porte-roi | 1930 | 820 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| reserve-seaux | verts | porte-vieille | 1869 | 2622 | derrière les hommes d'armes, prêts à barricader | — | — | otto-la-reserve-de-la-grande-place |
| reserve-milice | verts | porte-dieux | 1095 | 1920 | sur le rempart | — | — | otto-la-reserve-de-la-grande-place |
