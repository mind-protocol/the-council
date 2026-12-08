# Dossier du tour 01 — phase approche, un tour = 720 minutes

_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._

## Rhaenyra Targaryen (noirs)
Celui qui ordonne se trouve à : plaine-couchant.

### Ordre 1 — n2-eclaireurs-4 : Reconnaître → abords-vieille-porte (point de l'ordre : x 1680, y 2950)
- **PAR CAVALIER** (33 min, par faubourg-rose → abords-vieille-porte → plaine-nord) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-n-1-1`.
- quand : dès le début du tour
- but : Compter les hommes et les engins sur le rempart de la Vieille Porte avant la nuit
- condition : Rester à plus de 350 m du mur ; sous le tir, rompre et revenir
- **Éclaireurs à cheval (4)** (eclaireurs) à abords-vieille-porte — 60 hommes, moral 6
  - commandement : au tour suivant (2 secteurs)

### Ordre 2 — voleur-de-moutons : Couvrir une colonne → baie (point de l'ordre : x 6600, y 800)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : dès le début du tour
- but : Garder l'escadre contre un dragon ennemi
- condition : Si un grand dragon paraît, ne pas l'engager seule : rester sur la flotte et prévenir
- **Voleur-de-Moutons** (dragon) à plaine-couchant — endurance 3/3
  - terrain où il se tient : **La saulaie du Gué** (saulaie-gue) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - commandement : immédiat (même secteur)
  - trajet : en vol, il y est dans le tour

### Ordre 3 — n2-coupe-jarrets-1, n2-septons-1, n2-septons-2 : Message au commandant → porte-vieille (point de l'ordre : x 1752, y 2784)
- **PAR CAVALIER** (33 min, par faubourg-rose → abords-vieille-porte → plaine-nord) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-n-1-2`.
- **MESSAGE AU COMMANDANT de « Bataille 2 » (le capitaine des Coupe-jarrets)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Envoyez votre propre messager à vos coupe-jarrets détachés près de notre camp du couchant. Rassemblez toute la bataille, septons compris, sous le couvert du bois de la Butte avant la nuit du jour 1 : le bois est à environ 900 m de la Vieille Porte. La nuit tombée, montez au rempart près de la Vieille Porte avec vos échelles et ouvrez-la de l'intérieur : la bataille 1 attend dehors pour entrer. Ensuite, gardez vos septons pendant qu'ils tournent contre les Verts la colère du quartier de la Vieille Porte, puis celle des quartiers du nord, un par un. — Limite : Ne montez pas de jour, et ne montez pas si le rempart est garni et en éveil. Pas de feu, pas de pillage, aucune violence contre les habitants : c'est leur colère que nous voulons tourner contre l'ennemi. N'allez pas au-delà des quartiers du nord vers la colline de Rhaenys. — Devant l'imprévu : Si votre détachement n'a pas rejoint à la nuit, ne montez avec ce que vous avez que si le rempart est presque vide ; sinon, attendez-le et montez la nuit suivante. Si l'on vous découvre et vous repousse, redescendez et repliez-vous sur le bois. Si la porte ne s'ouvre pas de l'intérieur, tenez le haut du rempart et faites-le savoir à la bataille 1 : elle viendra au bélier. Sans nouvelles de moi, cette mission vaut jusqu'à l'aube du jour 3. — Compte rendu attendu : Un rapport quand la bataille est rassemblée au bois, avec ce que vous voyez sur le rempart. Un autre dès que la porte est ouverte, ou que l'escalade a échoué.
- quand : immédiatement
- but : Envoyez votre propre messager à vos coupe-jarrets détachés près de notre camp du couchant. Rassemblez toute la bataille, septons compris, sous le couvert du bois de la Butte avant la nuit du jour 1 : le bois est à environ 900 m de la Vieille Porte. La nuit tombée, montez au rempart près de la Vieille Porte avec vos échelles et ouvrez-la de l'intérieur : la bataille 1 attend dehors pour entrer. Ensuite, gardez vos septons pendant qu'ils tournent contre les Verts la colère du quartier de la Vieille Porte, puis celle des quartiers du nord, un par un.
- condition : Si votre détachement n'a pas rejoint à la nuit, ne montez avec ce que vous avez que si le rempart est presque vide ; sinon, attendez-le et montez la nuit suivante. Si l'on vous découvre et vous repousse, redescendez et repliez-vous sur le bois. Si la porte ne s'ouvre pas de l'intérieur, tenez le haut du rempart et faites-le savoir à la bataille 1 : elle viendra au bélier. Sans nouvelles de moi, cette mission vaut jusqu'à l'aube du jour 3.
- arrêt : Ne montez pas de jour, et ne montez pas si le rempart est garni et en éveil. Pas de feu, pas de pillage, aucune violence contre les habitants : c'est leur colère que nous voulons tourner contre l'ennemi. N'allez pas au-delà des quartiers du nord vers la colline de Rhaenys.
- **Coupe-jarrets (1)** (coupe-jarrets) à plaine-nord — 80 hommes, moral 6
  - commandement : au tour suivant (3 secteurs)
  - trajet : plaine-nord → abords-vieille-porte → porte-vieille — 2255 m, environ 46 min ; ARRIVE ce tour, il lui reste 674 min
  - **obstacle : La Vieille Porte est fermée (10 points) : il faut la forcer ou escalader**
- **Septons et prêcheurs (1)** (septons) à plaine-nord — 20 hommes, moral 6
  - terrain où il se tient : **Hauteborne** (hauteborne) — bourg : abri sous les toits et barricades comme un faubourg ; des habitants (colère) ; point d'eau ; relais de messagers
  - commandement : au tour suivant (3 secteurs)
  - trajet : plaine-nord → abords-vieille-porte → porte-vieille — 2255 m, environ 50 min ; ARRIVE ce tour, il lui reste 670 min
  - **obstacle : La Vieille Porte est fermée (10 points) : il faut la forcer ou escalader**
- **Septons et prêcheurs (2)** (septons) à plaine-nord — 20 hommes, moral 6
  - commandement : au tour suivant (3 secteurs)
  - trajet : plaine-nord → abords-vieille-porte → porte-vieille — 2255 m, environ 50 min ; ARRIVE ce tour, il lui reste 670 min
  - **obstacle : La Vieille Porte est fermée (10 points) : il faut la forcer ou escalader**

### Ordre 4 — n2-hommes-d-armes-1, n2-levees-2, n2-hommes-d-armes-2, n2-archers-2, n2-archers-1, n2-hommes-d-armes-3, n2-trebuchet-1, n2-train-1, n2-levees-1, n2-septons-3 : Message au commandant → abords-vieille-porte (point de l'ordre : x 1680, y 2950)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- **MESSAGE AU COMMANDANT de « Bataille 1 » (le capitaine des Hommes d'armes)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Portez la bataille devant la Vieille Porte avant la nuit du jour 1 et tenez-vous à environ 400 m, hors de tir, le bélier prêt. Cette nuit, la bataille 2 montera au rempart et ouvrira la porte de l'intérieur. Entrez alors et tenez le quartier de la Vieille Porte : c'est notre entrée dans la ville, et c'est là que nos septons commenceront leur travail. — Limite : N'approchez pas à moins de 350 m de la porte tant qu'elle n'est pas ouverte. Pas de feu, pas de pillage. Ne dépassez pas le quartier de la Vieille Porte sans un ordre de moi. — Devant l'imprévu : Si la bataille 2 vous fait savoir qu'elle tient le rempart mais que la porte reste fermée, venez au bélier. Si l'escalade échoue, ou si rien n'est ouvert à l'aube du jour 2, restez hors de tir et attendez mes ordres. Si une troupe sort contre vous, faites-lui face, mais ne la poursuivez pas sous le rempart. — Compte rendu attendu : Un rapport quand vous êtes en place, un autre dès que vous avez passé la porte.
- quand : immédiatement
- but : Portez la bataille devant la Vieille Porte avant la nuit du jour 1 et tenez-vous à environ 400 m, hors de tir, le bélier prêt. Cette nuit, la bataille 2 montera au rempart et ouvrira la porte de l'intérieur. Entrez alors et tenez le quartier de la Vieille Porte : c'est notre entrée dans la ville, et c'est là que nos septons commenceront leur travail.
- condition : Si la bataille 2 vous fait savoir qu'elle tient le rempart mais que la porte reste fermée, venez au bélier. Si l'escalade échoue, ou si rien n'est ouvert à l'aube du jour 2, restez hors de tir et attendez mes ordres. Si une troupe sort contre vous, faites-lui face, mais ne la poursuivez pas sous le rempart.
- arrêt : N'approchez pas à moins de 350 m de la porte tant qu'elle n'est pas ouverte. Pas de feu, pas de pillage. Ne dépassez pas le quartier de la Vieille Porte sans un ordre de moi.
- **Hommes d'armes (1)** (hommes-d-armes) à plaine-couchant — 400 hommes, moral 7
  - terrain où il se tient : **La futaie de la Crête** (futaie-crete) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - marche la plus rapide par le terrain : 2,7 km, environ 48 min sans fatigue ni rencontre — campagne ouverte 1,5 km, route 1,1 km, bois clair 113 m
  - en ligne droite, sa marche coupe **La futaie de la Crête** sur environ 200 m : vitesse ÷ 2 sous bois, sauf à suivre une route
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min
- **Levées (2)** (levees) à plaine-couchant — 450 hommes, moral 5
  - terrain où il se tient : **Le moulin du Gué** (moulin-gue) — ferme : bétail (un dragon s'y nourrit en un tour), vivres à réquisitionner ou à brûler ; couvert léger
  - marche la plus rapide par le terrain : 2,8 km, environ 1 h 04 sans fatigue ni rencontre — campagne ouverte 2,3 km, route 250 m, clos de ferme 200 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 44 min ; ARRIVE ce tour, il lui reste 676 min
- **Hommes d'armes (2)** (hommes-d-armes) à plaine-couchant — 400 hommes, moral 7
  - terrain où il se tient : **Le moulin du Gué** (moulin-gue) — ferme : bétail (un dragon s'y nourrit en un tour), vivres à réquisitionner ou à brûler ; couvert léger
  - marche la plus rapide par le terrain : 2,8 km, environ 55 min sans fatigue ni rencontre — campagne ouverte 2,3 km, route 250 m, clos de ferme 200 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min
- **Archers (2)** (archers) à plaine-couchant — 300 hommes, moral 6
  - marche la plus rapide par le terrain : 2,6 km, environ 51 min sans fatigue ni rencontre — campagne ouverte 2,3 km, route 306 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min
- **Archers (1)** (archers) à plaine-couchant — 300 hommes, moral 6
  - marche la plus rapide par le terrain : 2,9 km, environ 56 min sans fatigue ni rencontre — campagne ouverte 2,6 km, route 306 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min
- **Hommes d'armes (3)** (hommes-d-armes) à plaine-couchant — 400 hommes, moral 7
  - marche la plus rapide par le terrain : 3,0 km, environ 58 min sans fatigue ni rencontre — campagne ouverte 2,7 km, route 306 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min
- **Trébuchet** (trebuchet) à plaine-couchant — 30 hommes, moral 6
  - marche la plus rapide par le terrain : 3,4 km, environ 6 h 12 sans fatigue ni rencontre — campagne ouverte 2,3 km, route 1,0 km
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 155 min ; ARRIVE ce tour, il lui reste 565 min
- **Train de bagages** (train) à plaine-couchant — 60 hommes, moral 4
  - terrain où il se tient : **La futaie de la Crête** (futaie-crete) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - marche la plus rapide par le terrain : 2,6 km, environ 1 h 60 sans fatigue ni rencontre — campagne ouverte 2,0 km, route 553 m
  - en ligne droite, sa marche coupe **La futaie de la Crête** sur environ 100 m : vitesse ÷ 2 sous bois, sauf à suivre une route
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 62 min ; ARRIVE ce tour, il lui reste 658 min
- **Levées (1)** (levees) à plaine-couchant — 450 hommes, moral 5
  - terrain où il se tient : **La futaie de la Crête** (futaie-crete) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - marche la plus rapide par le terrain : 2,8 km, environ 58 min sans fatigue ni rencontre — campagne ouverte 1,6 km, route 793 m, bois clair 339 m
  - en ligne droite, sa marche coupe **La futaie de la Crête** sur environ 250 m : vitesse ÷ 2 sous bois, sauf à suivre une route
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 44 min ; ARRIVE ce tour, il lui reste 676 min
- **Septons et prêcheurs (3)** (septons) à plaine-couchant — 20 hommes, moral 6
  - marche la plus rapide par le terrain : 3,4 km, environ 1 h 11 sans fatigue ni rencontre — campagne ouverte 2,9 km, route 346 m, marais 160 m
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-rose → abords-vieille-porte — 2575 m, environ 39 min ; ARRIVE ce tour, il lui reste 681 min

### Ordre 5 — n2-eclaireurs-1, n2-eclaireurs-2 : Message au commandant → porte-roi (point de l'ordre : x 1908, y 654)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- **MESSAGE AU COMMANDANT de « Bataille 3 » (le capitaine des Éclaireurs à cheval)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Surveillez le rempart du couchant, de la porte du Roi à la porte des Dieux, le jour comme la nuit. Vous couvrez le flanc de la bataille 1 pendant qu'elle marche sur la Vieille Porte : signalez toute sortie. — Limite : Aucun assaut contre un mur. Restez à plus de 200 m du rempart. Ne vous attardez pas devant la porte du Roi : l'ennemi ne doit pas croire qu'elle nous intéresse. — Devant l'imprévu : Si de la cavalerie sort en nombre, repliez-vous vers la bataille 1 en la prévenant. Si une troupe à pied sort, harcelez-la sans vous engager. Sans nouvelles de moi, cette mission vaut jusqu'à l'aube du jour 2. — Compte rendu attendu : Un rapport à midi et un à la nuit. Un autre aussitôt si quelqu'un sort.
- quand : immédiatement
- but : Surveillez le rempart du couchant, de la porte du Roi à la porte des Dieux, le jour comme la nuit. Vous couvrez le flanc de la bataille 1 pendant qu'elle marche sur la Vieille Porte : signalez toute sortie.
- condition : Si de la cavalerie sort en nombre, repliez-vous vers la bataille 1 en la prévenant. Si une troupe à pied sort, harcelez-la sans vous engager. Sans nouvelles de moi, cette mission vaut jusqu'à l'aube du jour 2.
- arrêt : Aucun assaut contre un mur. Restez à plus de 200 m du rempart. Ne vous attardez pas devant la porte du Roi : l'ennemi ne doit pas croire qu'elle nous intéresse.
- **Éclaireurs à cheval (1)** (eclaireurs) à plaine-couchant — 60 hommes, moral 6
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-lion → baraques-gue → porte-roi — 3059 m, environ 40 min ; ARRIVE ce tour, il lui reste 680 min
  - **obstacle : La porte du Roi est fermée (5 points) : il faut la forcer ou escalader**
- **Éclaireurs à cheval (2)** (eclaireurs) à plaine-couchant — 60 hommes, moral 6
  - commandement : immédiat (même secteur)
  - trajet : plaine-couchant → faubourg-lion → baraques-gue → porte-roi — 3059 m, environ 40 min ; ARRIVE ce tour, il lui reste 680 min
  - **obstacle : La porte du Roi est fermée (5 points) : il faut la forcer ou escalader**

## Ser Otto Hightower (verts)
Celui qui ordonne se trouve à : donjon-rouge.

### Ordre 1 — dr-garde-a, dr-garde-b, dr-juree, dr-garde-royale-1, dr-garde-royale-2, dr-arbaletriers, dr-scorpions, dr-macons : Message au commandant → donjon-rouge (point de l'ordre : x 3589, y 1259)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- **MESSAGE AU COMMANDANT de « La garnison du Donjon Rouge » (le capitaine des Garde de maison)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Tenir le Donjon Rouge à tout prix : c'est là que sont le roi, la famille royale et le trésor. Garnir la Voûte de la barbacane, la Herse, la Seconde porte, la Tour côté barbacane, le Premier bout de mur, le Second bout de parapet, la Courtine sud et le Mur du nord ; la batterie reste sur la Tour du sud-est, à couvert, pour garder le ciel au-dessus des cours. Dès ce tour, les maçons dressent une barricade dans Les cours derrière la Voûte, puis une seconde devant la Seconde porte. Faire garder en permanence, par des hommes sûrs, chaque débouché par-dessous : Ses caves (sous la tour de la Main), l'Escalier des caves, l'Escalier du boyau, la Porte ferrée et la Poterne de l'ouest ; lord Larys va fouiller les caves et passages, et tout souterrain qu'il signale doit être muré par les maçons ou gardé jour et nuit. La Garde Royale ne quitte pas la personne du roi et des enfants. Les chasseurs de d — Limite : Personne ne sort du château pour combattre en ville. On ne baisse ni la herse ni le pont pour un héraut, un rendu ou une foule sans mon ordre. Les chasseurs ne tirent jamais sur un dragon en vol. — Devant l'imprévu : Si un dragon ennemi survole le château : tout le monde à couvert sous la pierre, la batterie tire, personne ne court. Si des ennemis apparaissent dans une cave ou un passage : les y enfermer, les chasser, puis murer, avant toute autre chose — c'est le coup qui compte, pas l'échelle qu'on montre au mur. Si les chasseurs sont repérés, ils se replient vers le château par les ruelles. — Compte rendu attendu : À chaque tour : ce que Larys a trouvé sous le château, l'état des barricades, et tout dragon ou troupe ennemie vu depuis les tours.
- quand : immédiatement
- but : Tenir le Donjon Rouge à tout prix : c'est là que sont le roi, la famille royale et le trésor. Garnir la Voûte de la barbacane, la Herse, la Seconde porte, la Tour côté barbacane, le Premier bout de mur, le Second bout de parapet, la Courtine sud et le Mur du nord ; la batterie reste sur la Tour du sud-est, à couvert, pour garder le ciel au-dessus des cours. Dès ce tour, les maçons dressent une barricade dans Les cours derrière la Voûte, puis une seconde devant la Seconde porte. Faire garder en permanence, par des hommes sûrs, chaque débouché par-dessous : Ses caves (sous la tour de la Main), l'Escalier des caves, l'Escalier du boyau, la Porte ferrée et la Poterne de l'ouest ; lord Larys va fouiller les caves et passages, et tout souterrain qu'il signale doit être muré par les maçons ou gardé jour et nuit. La Garde Royale ne quitte pas la personne du roi et des enfants. Les chasseurs de d
- condition : Si un dragon ennemi survole le château : tout le monde à couvert sous la pierre, la batterie tire, personne ne court. Si des ennemis apparaissent dans une cave ou un passage : les y enfermer, les chasser, puis murer, avant toute autre chose — c'est le coup qui compte, pas l'échelle qu'on montre au mur. Si les chasseurs sont repérés, ils se replient vers le château par les ruelles.
- arrêt : Personne ne sort du château pour combattre en ville. On ne baisse ni la herse ni le pont pour un héraut, un rendu ou une foule sans mon ordre. Les chasseurs ne tirent jamais sur un dragon en vol.
- **Garde de maison (1)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
  - commandement : immédiat (même secteur)
- **Garde de maison (2)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
  - commandement : immédiat (même secteur)
- **Garde jurée** (garde-juree) à donjon-rouge — 100 hommes, moral 10
  - commandement : immédiat (même secteur)
- **Garde Royale et escorte (1)** (garde-royale) à donjon-rouge — 30 hommes, moral 10
  - commandement : immédiat (même secteur)
- **Garde Royale et escorte (2)** (garde-royale) à donjon-rouge — 30 hommes, moral 10
  - commandement : immédiat (même secteur)
- **Arbalétriers (1)** (arbaletriers) à donjon-rouge — 200 hommes, moral 6
  - commandement : immédiat (même secteur)
- **Batterie de scorpions (1)** (batterie-de-scorpions) à donjon-rouge — 20 hommes, moral 6
  - commandement : immédiat (même secteur)
- **Maçons et charpentiers (1)** (macons) à donjon-rouge — 150 hommes, moral 5
  - commandement : immédiat (même secteur)

### Ordre 2 — reserve-hommes-d-armes, reserve-scorpions : Message au commandant → marche-chevaux (point de l'ordre : x 1440, y 1812)
- **PAR CAVALIER** (46 min, par crochet → casernes → grande-place → marche-chevaux → porte-lion) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-v-1-1`.
- **MESSAGE AU COMMANDANT de « La réserve de la grande place » (le capitaine des Hommes d'armes)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Être la réserve de toute la ville, tournée vers le couchant où l'ennemi s'est rassemblé (portes du Lion, des Dieux, du Roi). Les hommes d'armes se tiennent prêts à contre-attaquer toute troupe qui franchirait une porte ou une brèche à l'ouest ; la batterie mobile se tient où elle peut couvrir de son tir le ciel au-dessus de ces portes ; la compagnie des seaux reste derrière la ligne pour éteindre tout feu dans les quartiers ; la milice tient la porte des Dieux. Durer, sans pertes inutiles : le temps travaille pour nous. — Limite : Ne pas sortir des murs. Ne pas engager la réserve entière sur une fausse alerte : une porte qui tient n'a pas besoin de renfort. — Devant l'imprévu : Si un feu prend en ville : les seaux y vont aussitôt, c'est le geste qui garde le peuple avec nous. Si une porte cède : contre-attaque immédiate des hommes d'armes, puis barricade dans la rue derrière. Si un dragon brûle une troupe à découvert : la mettre à couvert, sous les toits ou contre le mur. — Compte rendu attendu : Dès la première heure, puis à chaque attaque : où l'ennemi se montre devant les portes de l'ouest, s'il amène son trébuchet, et où il le monte.
- quand : immédiatement
- but : Être la réserve de toute la ville, tournée vers le couchant où l'ennemi s'est rassemblé (portes du Lion, des Dieux, du Roi). Les hommes d'armes se tiennent prêts à contre-attaquer toute troupe qui franchirait une porte ou une brèche à l'ouest ; la batterie mobile se tient où elle peut couvrir de son tir le ciel au-dessus de ces portes ; la compagnie des seaux reste derrière la ligne pour éteindre tout feu dans les quartiers ; la milice tient la porte des Dieux. Durer, sans pertes inutiles : le temps travaille pour nous.
- condition : Si un feu prend en ville : les seaux y vont aussitôt, c'est le geste qui garde le peuple avec nous. Si une porte cède : contre-attaque immédiate des hommes d'armes, puis barricade dans la rue derrière. Si un dragon brûle une troupe à découvert : la mettre à couvert, sous les toits ou contre le mur.
- arrêt : Ne pas sortir des murs. Ne pas engager la réserve entière sur une fausse alerte : une porte qui tient n'a pas besoin de renfort.
- **Hommes d'armes** (hommes-d-armes) à porte-lion — 400 hommes, moral 7
  - commandement : au tour suivant (5 secteurs)
  - trajet : porte-lion → marche-chevaux — 641 m, environ 15 min ; ARRIVE ce tour, il lui reste 705 min
- **Batterie de scorpions mobile** (scorpions-mobiles) à porte-lion — 8 hommes, moral 6
  - commandement : au tour suivant (5 secteurs)
  - trajet : porte-lion → marche-chevaux — 641 m, environ 26 min ; ARRIVE ce tour, il lui reste 694 min

### Ordre 3 — p-aegon : mettre-surete → marche-poissons (point de l'ordre : x 3456, y 1147)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Porter le roi, alité, dans la citadelle de Maegor, le lieu le plus fort du château, avec la Garde Royale et la reine Alicent à son côté.
- condition : Ne quitter Maegor que sur mon ordre.
- **Aegon II Targaryen** (personne) à donjon-rouge — alité, brûlé, ne marche pas seul
  - commandement : immédiat (même secteur)
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 700 min

### Ordre 4 — p-alicent : mettre-surete → marche-poissons (point de l'ordre : x 3456, y 1147)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Rester auprès du roi dans Maegor et tenir la maison royale en ordre.
- condition : Ne quitter Maegor que sur mon ordre.
- **Alicent Hightower** (personne) à donjon-rouge — valide
  - commandement : immédiat (même secteur)
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 700 min

### Ordre 5 — p-tresor : mettre-surete → marche-poissons (point de l'ordre : x 3456, y 1147)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Descendre ce qui reste du trésor dans les caves de Maegor, sous la garde de ser Tyland et de la garnison, pour qu'aucun coup de main par les caves de la tour de la Main ne l'atteigne.
- condition : Ne déplacer l'or que sur mon ordre.
- **Le trésor royal** (tresor) à donjon-rouge — tirage : part déjà sortie de la ville
  - commandement : immédiat (même secteur)
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 700 min

### Ordre 6 — p-larys : Fouiller les passages du château → donjon-rouge (point de l'ordre : x 3456, y 1293)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Fouiller toutes les caves, souterrains et passages du Donjon Rouge, y compris ceux que la garnison ignore (sous la tour de la Main d'abord), et désigner aux maçons et à la garnison chaque débouché à murer ou à garder, avant la première nuit.
- condition : Ne jamais révéler le passage de Maegor à qui que ce soit hors de la famille royale ; si des ennemis sont trouvés dessous, se retirer et donner l'alarme.
- **lord Larys Fort** (personne) à donjon-rouge — valide ; connaît les passages du château
  - commandement : immédiat (même secteur)

### Ordre 7 — p-maelor : fuir → rive-sud (point de l'ordre : x 4175, y -1524)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : à la tombée de la première nuit
- but : Mettre le prince hors de la ville avant l'encerclement : de nuit, par le quai d'amont et une barque, passer la Néra et gagner la lisière du Bois-du-Roi au levant, avec sa nourrice et quelques chevaliers de la Garde, loin de l'ost ennemi du couchant et de sa flotte de la baie.
- condition : Si des navires ennemis sont sur le fleuve ou si un dragon ennemi est en vol, rester à Maegor et réessayer la nuit suivante.
- **le prince Maelor** (personne) à donjon-rouge — enfant en bas âge
  - terrain où il va : **Le Bois-du-Roi, lisière du levant** (bois-du-roi-levant) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - en ligne droite, sa marche coupe **Le Bois-du-Roi, lisière du levant** sur environ 100 m : vitesse ÷ 2 sous bois, sauf à suivre une route
  - commandement : immédiat (même secteur)
  - **trajet : aucun chemin praticable pour ce pion**

### Ordre 8 — p-jaehaera : fuir → rive-sud (point de l'ordre : x 4175, y -1524)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : à la tombée de la première nuit
- but : Mettre la princesse hors de la ville avant l'encerclement, avec son frère et la même escorte : de nuit, barque depuis le quai d'amont, passer la Néra et gagner la lisière du Bois-du-Roi au levant.
- condition : Si des navires ennemis sont sur le fleuve ou si un dragon ennemi est en vol, rester à Maegor et réessayer la nuit suivante.
- **la princesse Jaehaera** (personne) à donjon-rouge — enfant
  - terrain où il va : **Le Bois-du-Roi, lisière du levant** (bois-du-roi-levant) — sous bois : vu seulement au contact (150 m, observateur au sol), invisible d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; brûle bien
  - en ligne droite, sa marche coupe **Le Bois-du-Roi, lisière du levant** sur environ 100 m : vitesse ÷ 2 sous bois, sauf à suivre une route
  - commandement : immédiat (même secteur)
  - **trajet : aucun chemin praticable pour ce pion**

### Ordre 9 — p-helaena : mettre-surete → marche-poissons (point de l'ordre : x 3456, y 1147)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Garder la reine en sûreté dans Maegor, près de ses enfants jusqu'à leur départ ; elle ne monte pas Dreamfyre sans mon ordre.
- condition : Ne quitter Maegor que sur mon ordre.
- **Helaena Targaryen** (personne) à donjon-rouge — tirage (lié à celui de Dreamfyre)
  - commandement : immédiat (même secteur)
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 700 min

### Ordre 10 — p-orwyle : envoyer-corbeau
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Avertir l'ost du roi que Port-Réal est investie par l'ost et la flotte de Rhaenyra, que la ville et le château tiennent, et presser sa marche au plus court.
- condition : Garder la roukerie en état et des oiseaux en réserve.
- **le Grand Mestre Orwyle** (personne) à donjon-rouge — valide ; tient la roukerie et les corbeaux
  - commandement : immédiat (même secteur)

## Les capitaines des Noirs (noirs)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

## Les capitaines des Verts (verts)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

## Rencontres probables
Aucune : personne n'arrive ce tour dans un secteur tenu par l'autre camp. (Les combats déjà engagés continuent : voir « combats » dans la vérité.)

## Cavaliers des noirs
Le souverain (rhaenyra) est à plaine-couchant ; 4 cavalier(s) à sa main au début du tour, 2 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Cavaliers des verts
Le souverain (otto) est à donjon-rouge ; 2 cavalier(s) à sa main au début du tour, 1 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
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
- **Cloches d'alarme** `verts-cloches-d-alarme` — 1 usage(s) restant(s) — SECRET pour l'adversaire
  - Au premier assaut donné de nuit contre un rempart, une porte ou un quai, l'attaquant n'a aucun bonus de surprise (pas de +2 au combat, pas de −2 aux batteries surprises) et l'alarme du château est donnée aussitôt. Servi après ce premier assaut de nuit.
- **Vhagar rappelé** `verts-vhagar-rappele` — 1 usage(s) restant(s) — SECRET pour l'adversaire
  - Le corbeau est parti avant la bataille, quel que soit le tirage « Où est Vhagar ». À partir du tour d'assaut tiré en secret (2d6 + 3, rangé dans `tirages.vhagar.rappel` et dans le registre), Vhagar arrive à la fin de tout tour où le défenseur l'ordonne, sans corbeau ni roukerie. Ni le défenseur ni l'attaquant ne connaissent ce tour : le défenseur sait seulement que le rappel est fait. Un dragon de l'attaquant en patrouille au nord le voit venir un tour avant.
  - secret de l'arbitre — tour : 2d6 + 3 → 9

## Où sont les pions (début du tour)
_Tout ce qu'il faut pour `poser` ou `ranger` sans chercher dans `etat/verite.json` : n'y va que pour un champ qui n'est pas ici._

**Ceux qui ont reçu un ordre ce tour (35)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| voleur-de-moutons | noirs | plaine-couchant | -702 | 405 | posé | — | — | — |
| n2-hommes-d-armes-1 | noirs | plaine-couchant | -484 | 1883 | au camp | — | — | rhaenyra-bataille-1 |
| n2-eclaireurs-1 | noirs | plaine-couchant | -706 | 2660 | au camp | — | — | rhaenyra-bataille-3 |
| n2-eclaireurs-2 | noirs | plaine-couchant | -464 | 3004 | au camp | — | — | rhaenyra-bataille-3 |
| n2-hommes-d-armes-2 | noirs | plaine-couchant | 491 | 698 | au camp | — | — | rhaenyra-bataille-1 |
| n2-archers-1 | noirs | plaine-couchant | 211 | 722 | au camp | — | — | rhaenyra-bataille-1 |
| n2-levees-1 | noirs | plaine-couchant | -446 | 1583 | au camp | — | — | rhaenyra-bataille-1 |
| n2-coupe-jarrets-1 | noirs | plaine-nord | 3030 | 4520 | au camp | — | — | rhaenyra-bataille-2 |
| n2-train-1 | noirs | plaine-couchant | -319 | 1619 | au camp | — | — | rhaenyra-bataille-1 |
| n2-archers-2 | noirs | plaine-couchant | 91 | 1022 | au camp | — | — | rhaenyra-bataille-1 |
| n2-trebuchet-1 | noirs | plaine-couchant | 47 | 536 | au camp | — | — | rhaenyra-bataille-1 |
| n2-levees-2 | noirs | plaine-couchant | 400 | 680 | au camp | — | — | rhaenyra-bataille-1 |
| n2-hommes-d-armes-3 | noirs | plaine-couchant | -39 | 680 | au camp | — | — | rhaenyra-bataille-1 |
| n2-septons-1 | noirs | plaine-nord | 3242 | 4280 | au camp | — | — | rhaenyra-bataille-2 |
| n2-septons-2 | noirs | plaine-nord | 3311 | 4256 | au camp | — | — | rhaenyra-bataille-2 |
| n2-eclaireurs-4 | noirs | abords-vieille-porte | 1680 | 2950 | en reconnaissance | — | — | — |
| n2-septons-3 | noirs | plaine-couchant | -142 | 398 | au camp | — | — | rhaenyra-bataille-1 |
| p-aegon | verts | donjon-rouge | 3440 | 1250 | — | alité, brûlé, ne marche pas seul | — | — |
| p-alicent | verts | donjon-rouge | 3440 | 1250 | — | valide | — | — |
| p-helaena | verts | donjon-rouge | 3440 | 1250 | — | tirage (lié à celui de Dreamfyre) | — | — |
| p-jaehaera | verts | donjon-rouge | 3440 | 1250 | — | enfant | — | — |
| p-maelor | verts | donjon-rouge | 3440 | 1250 | — | enfant en bas âge | — | — |
| p-larys | verts | donjon-rouge | 3430 | 1220 | — | valide ; connaît les passages du château | — | — |
| p-orwyle | verts | donjon-rouge | 3420 | 1235 | — | valide ; tient la roukerie et les corbeaux | — | — |
| p-tresor | verts | donjon-rouge | 3430 | 1215 | — | tirage : part déjà sortie de la ville | — | — |
| dr-garde-a | verts | donjon-rouge | 3734 | 1241 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-b | verts | donjon-rouge | 3587 | 1194 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-juree | verts | donjon-rouge | 3674 | 1341 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-1 | verts | donjon-rouge | 3735 | 1286 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-2 | verts | donjon-rouge | 3566 | 1352 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-arbaletriers | verts | donjon-rouge | 3379 | 1230 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| dr-scorpions | verts | donjon-rouge | 3674 | 1175 | en batterie | — | — | otto-la-garnison-du-donjon-rouge |
| dr-macons | verts | donjon-rouge | 3673 | 1130 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| reserve-hommes-d-armes | verts | porte-lion | 1280 | 1400 | en garnison | — | — | otto-la-reserve-de-la-grande-place |
| reserve-scorpions | verts | porte-lion | 1350 | 1350 | en batterie | — | — | otto-la-reserve-de-la-grande-place |

**Les autres (30)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| reseau-mysaria | noirs | culpucier | 2900 | 1000 | caché | — | — | — |
| syrax | noirs | plaine-couchant | -554 | 664 | en vol | — | — | — |
| caraxes | noirs | plaine-couchant | -693 | 1017 | posé | — | — | — |
| n2-coupe-jarrets-2 | noirs | plaine-couchant | -247 | 1561 | au camp | — | — | rhaenyra-bataille-2 |
| n2-escadre-1 | noirs | baie | 6588 | 809 | en panne | — | — | — |
| n2-chevaliers-1 | noirs | plaine-nord | 3201 | 4325 | au camp | — | — | — |
| n2-eclaireurs-3 | noirs | plaine-nord | 3177 | 4553 | au camp | — | — | — |
| n2-barques-1 | noirs | nera-amont | 2412 | -105 | à la rame | — | — | — |
| vhagar | verts | — | — | — | absent | — | — | — |
| dreamfyre | verts | rhaenys | 3264 | 2040 | posé, à la chaîne | — | — | — |
| shrykos | verts | rhaenys | 3263 | 1995 | à la chaîne | — | — | — |
| morghul | verts | rhaenys | 3265 | 2085 | à la chaîne | — | — | — |
| p-otto | verts | donjon-rouge | 3450 | 1230 | — | valide ; Main du roi, il commande la défense | — | — |
| p-tyland | verts | donjon-rouge | 3430 | 1220 | — | valide ; maître des finances, sait où est l'or | — | — |
| dr-chasseurs | verts | visenya | 1800 | 1330 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| gadoue-piques | verts | porte-gadoue | 3400 | 800 | en garnison | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-guet | verts | porte-gadoue | 3200 | 700 | en garnison | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-arbaletriers | verts | porte-gadoue | 3200 | 800 | en garnison | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-scorpions | verts | porte-roi | 1880 | 780 | en batterie | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-macons | verts | porte-gadoue | 3000 | 600 | en garnison | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| fer-piques | verts | porte-lion | 1250 | 1300 | en garnison | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-guet | verts | porte-roi | 1980 | 880 | en garnison | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-arbaletriers | verts | porte-lion | 1300 | 1500 | en garnison | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-scorpions | verts | porte-fer | 4200 | 2400 | en batterie | — | — | otto-la-garde-de-la-porte-de-fer |
| dragons-guet | verts | porte-dragons | 3200 | 3000 | en garnison | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-milice | verts | porte-roi | 1930 | 820 | en garnison | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-scorpions | verts | porte-dragons | 3000 | 3000 | en batterie | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-macons | verts | porte-dragons | 3200 | 2800 | en garnison | — | — | otto-la-garde-de-la-porte-des-dragons |
| reserve-seaux | verts | grande-place | 2200 | 1800 | en garnison | — | — | otto-la-reserve-de-la-grande-place |
| reserve-milice | verts | porte-dieux | 1270 | 2000 | en garnison | — | — | otto-la-reserve-de-la-grande-place |
