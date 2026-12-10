# Dossier du tour 10 — phase assaut, un tour = 60 minutes

_Pour le MJ seul : ce dossier contient les ordres des deux camps. Il ne décide rien._

## Rhaenyra Targaryen (noirs)
Celui qui ordonne se trouve à : baraques-gue.

### Ordre 1 — syrax : Brûler un point → porte-roi (point de l'ordre : x 1908, y 654)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Brûler les Manteaux d'or et les troupes à la porte du Roi
- **Syrax** (dragon) à baraques-gue — endurance 1/3
  - commandement : immédiat (même secteur)
  - trajet : en vol, il y est dans le tour

### Ordre 2 — caraxes : Brûler un point → porte-roi (point de l'ordre : x 1908, y 654)
- **À LA VOIX** : la cible est dans le secteur du souverain, l'ordre vaut tout de suite.
- quand : immédiatement
- but : Avec la reine, brûler les Manteaux d'or et les troupes à la porte du Roi
- **Caraxès** (dragon) à baraques-gue — endurance 2/4
  - commandement : immédiat (même secteur)
  - trajet : en vol, il y est dans le tour

## Ser Otto Hightower (verts)
Celui qui ordonne se trouve à : donjon-rouge.

### Ordre 1 — gadoue-piques, gadoue-guet, gadoue-arbaletriers : Message au commandant → porte-roi (point de l'ordre : x 2043, y 769)
- **PAR CAVALIER** (25 min, par marche-poissons → porte-gadoue) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-v-10-47`.
- **MESSAGE AU COMMANDANT de « La garde de la porte de la Gadoue » (le capitaine des Piquiers)** — ce n'est PAS un ordre aux troupes : ne l'applique pas toi-même et il ne prime sur rien. Le commandant le lira à son prochain tour et écrira lui-même les ordres de sa bataille, qui garde jusque-là ce qu'il a déjà ordonné. Mission : Fait nouveau : la porte du Roi est enfoncée, et l'ennemi se bat sous sa voûte. Le Guet (2), la milice (1) et vos maçons, qui barricadent la fourche du Pain, y tiennent seuls la rue jusqu'à l'arrivée de la réserve des hommes d'armes. Envoyez-y tout de suite vos Piquiers (1), par l'intérieur de la ville, à la fourche du Pain. Ils doivent tenir la rue derrière la barricade : c'est le verrou de la route de la grande place et du château. Une fois sur place, ils se règlent sur le capitaine des Hommes d'armes, qui commande à la porte du Roi. Le Guet (1) et les arbalétriers (2) gardent la Gadoue close et le mur du fleuve, derrière la barricade déjà dressée. — Limite : Seuls les piquiers partent. La porte de la Gadoue reste close, et personne ne sort des murs. À la porte du Roi, les piquiers tiennent la rue : ils ne sortent pas par la voûte pour poursuivre. — Devant l'imprévu : Si des barques ou une troupe ennemie se montrent devant la Gadoue avant le départ des piquiers : ils restent, vous tenez, et vous me prévenez. Si la fourche du Pain est déjà perdue quand ils arrivent : ils barrent la rue plus en arrière, devant la grande place, avec ce qui reflue, sans se faire tourner. Si un dragon ennemi passe : à couvert, et on laisse tirer les batteries. — Compte rendu attendu : Dites-moi l'heure de départ des piquiers. Puis, dès leur arrivée, ce qu'ils trouvent à la fourche du Pain. Et ce que l'on voit sur la Néra, à chaque alerte.
- quand : immédiatement
- but : Fait nouveau : la porte du Roi est enfoncée, et l'ennemi se bat sous sa voûte. Le Guet (2), la milice (1) et vos maçons, qui barricadent la fourche du Pain, y tiennent seuls la rue jusqu'à l'arrivée de la réserve des hommes d'armes. Envoyez-y tout de suite vos Piquiers (1), par l'intérieur de la ville, à la fourche du Pain. Ils doivent tenir la rue derrière la barricade : c'est le verrou de la route de la grande place et du château. Une fois sur place, ils se règlent sur le capitaine des Hommes d'armes, qui commande à la porte du Roi. Le Guet (1) et les arbalétriers (2) gardent la Gadoue close et le mur du fleuve, derrière la barricade déjà dressée.
- condition : Si des barques ou une troupe ennemie se montrent devant la Gadoue avant le départ des piquiers : ils restent, vous tenez, et vous me prévenez. Si la fourche du Pain est déjà perdue quand ils arrivent : ils barrent la rue plus en arrière, devant la grande place, avec ce qui reflue, sans se faire tourner. Si un dragon ennemi passe : à couvert, et on laisse tirer les batteries.
- arrêt : Seuls les piquiers partent. La porte de la Gadoue reste close, et personne ne sort des murs. À la porte du Roi, les piquiers tiennent la rue : ils ne sortent pas par la voûte pour poursuivre.
- **Piquiers (1)** (piquiers) à porte-gadoue — 400 hommes, moral 7
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → culpucier → rive-nera → porte-roi — 2346 m, environ 92 min ; N'ARRIVE PAS ce tour (il lui manque 32 min)
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Manteaux d'or (Guet) (1)** (manteaux-d-or) à porte-gadoue — 300 hommes, moral 6
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → rive-nera → porte-roi — 1658 m, environ 41 min ; ARRIVE ce tour, il lui reste 19 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Arbalétriers (2)** (arbaletriers) à porte-gadoue — 200 hommes, moral 6
  - commandement : au tour suivant (2 secteurs)
  - trajet : porte-gadoue → culpucier → rive-nera → porte-roi — 2346 m, environ 74 min ; N'ARRIVE PAS ce tour (il lui manque 14 min)
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**

### Ordre 2 — vhagar : Se poser → donjon-rouge (point de l'ordre : x 3589, y 1146)
- **PAR CAVALIER** (25 min, par rue-fer → rhaenys) : il arrive dans le tour ; l'ordre vaut ce tour, reçu en cours de tour. S'il traverse l'ennemi, juge s'il est pris : `node outils/cavaliers.mjs perdu cav-v-10-48`.
- quand : immédiatement
- but : Ramener Vhagar dans la grande cour du Donjon Rouge, sous les batteries du château et à portée de ma voix. Ainsi, mes ordres lui parviennent sans cavalier, et il peut frapper à l'aube, dès que les deux dragons ennemis se seront posés ou éloignés.
- condition : Ne pas engager Syrax ni Caraxès : s'ils approchent, rester posé sous la pierre et laisser tirer les scorpions. Si la grande cour est impraticable, se poser dans les cours.
- **Vhagar** (dragon) à rhaenys — endurance 3/4
  - commandement : au tour suivant (2 secteurs) ; ou porté par un dragon (son action légère)
  - trajet : en vol, il y est dans le tour

## Les capitaines des Noirs (noirs)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — n2-hommes-d-armes-1, n2-levees-2, n2-hommes-d-armes-2, n2-archers-2, n2-archers-1, n2-hommes-d-armes-3, n2-trebuchet-1, n2-train-1, n2-levees-1, n2-septons-3 : Assaillir une porte → porte-roi (point de l'ordre : x 1908, y 654)
- **ORDRE DE BATAILLE « Bataille 1 »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes (1), Levées (2), Hommes d'armes (2), Archers (2), Archers (1), Hommes d'armes (3), Trébuchet, Train de bagages, Levées (1), Septons et prêcheurs (3)
- rôles : Hommes d'armes (1) : au bélier et au corps à corps dans le passage, chassent le Guet de la voûte et prennent pied derrière la porte. Hommes d'armes (3) (capitaine de renom) : restent la réserve de la reine, collés à 50 m derrière la porte ; ils n'entrent dans la mêlée que si les Hommes d'armes (1) plient ou tombent sous 250 hommes, pour reprendre le passage, puis tiennent la porte quand les (1) av
- quand : immédiatement
- but : J'exécute l'ordre de la reine (tour 2, précisé au tour 5) : la porte du Roi est enfoncée, il faut maintenant chasser le Guet du passage et tenir la porte pour pousser vers les rues de la poterne. Sans la porte tenue, rien ne passe.
- condition : Seconde heure : si le passage n'est pas pris à la première, les Hommes d'armes (3) relèvent les (1) dans la voûte et les (1) se reforment derrière eux ; si les deux sont repoussés, tenir hors de tir à (1820, 590) et attendre.
- arrêt : Pas de feu, pas de pillage, aucune violence contre les habitants. Si la bataille a perdu le quart de ses hommes (environ 700 tués ou hors de combat), ou si Vhagar frappe de nouveau la porte, cesser l'assaut : les Hommes d'armes (1) et (3) se replient à 400 m hors de tir vers le train. Ne pas poursuivre sous le rempart.
- **Hommes d'armes (1)** (hommes-d-armes) à baraques-gue — 324 hommes, moral 7
  - trajet : baraques-gue → porte-roi — 516 m, environ 40 min ; ARRIVE ce tour, il lui reste 20 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Levées (2)** (levees) à baraques-gue — 450 hommes, moral 3, ébranlé
  - **ébranlé : n'attaque pas ce tour**
  - trajet : baraques-gue → porte-roi — 516 m, environ 46 min ; ARRIVE ce tour, il lui reste 14 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Hommes d'armes (2)** (hommes-d-armes) à baraques-gue — 325 hommes, moral 3, ébranlé
  - **ébranlé : n'attaque pas ce tour**
  - trajet : baraques-gue → porte-roi — 516 m, environ 40 min ; ARRIVE ce tour, il lui reste 20 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Archers (2)** (archers) à baraques-gue — 300 hommes, moral 4, ébranlé
  - **ébranlé : n'attaque pas ce tour**
  - trajet : baraques-gue → porte-roi — 516 m, environ 40 min ; ARRIVE ce tour, il lui reste 20 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Archers (1)** (archers) à baraques-gue — 296 hommes, moral 5
  - trajet : baraques-gue → porte-roi — 516 m, environ 40 min ; ARRIVE ce tour, il lui reste 20 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Hommes d'armes (3)** (hommes-d-armes) à baraques-gue — 391 hommes, moral 7
  - trajet : baraques-gue → porte-roi — 516 m, environ 40 min ; ARRIVE ce tour, il lui reste 20 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Trébuchet** (trebuchet) à baraques-gue — 30 hommes, moral 6
  - trajet : baraques-gue → porte-roi — 516 m, environ 139 min ; N'ARRIVE PAS ce tour (il lui manque 79 min)
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Train de bagages** (train) à baraques-gue — 60 hommes, moral 4
  - trajet : baraques-gue → porte-roi — 516 m, environ 56 min ; ARRIVE ce tour, en fin de tour
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Levées (1)** (levees) à baraques-gue — 450 hommes, moral 3, ébranlé
  - **ébranlé : n'attaque pas ce tour**
  - trajet : baraques-gue → porte-roi — 516 m, environ 46 min ; ARRIVE ce tour, il lui reste 14 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Septons et prêcheurs (3)** (septons) à porte-roi — 20 hommes, moral 6

### Ordre 2 — n2-coupe-jarrets-1, n2-septons-2 : Faire une proclamation → quartiers-nord (point de l'ordre : x 2270, y 2650)
- **ORDRE DE BATAILLE « Bataille 2 »**, chef le capitaine des Coupe-jarrets : il vaut pour Coupe-jarrets (1), Septons et prêcheurs (2) ; DÉTACHÉES (par messager seulement) : Coupe-jarrets (2), Septons et prêcheurs (1)
- rôles : Septons (1) et Septons (2) prêchent dans deux rues différentes du quartier, contre les Verts. Coupe-jarrets (1) et (2) les gardent à couvert, discrets, sans se montrer et sans frapper. Ils veillent sur les rues qui viennent de la Vieille Porte, au sud-ouest.
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 4 : la bataille est réunie aux quartiers du nord, que nous tenons seuls. Les septons y prêchent et tournent contre les Verts la colère du quartier. Ni feu, ni pillage, ni violence contre les habitants.
- condition : Au contact d'une grosse troupe verte, cesser de prêcher et se replier vers le mur nord. On ne frappe que par surprise, et seulement pour dégager les septons.
- arrêt : Si une troupe verte nombreuse marche sur le quartier, les septons partent d'abord vers le mur nord avec les échelles. Les coupe-jarrets couvrent, puis ils suivent. On ne livre pas de combat ouvert. Pas de feu, pas de pillage.
- **Coupe-jarrets (1)** (coupe-jarrets) à quartiers-nord — 80 hommes, moral 6
- **Septons et prêcheurs (2)** (septons) à quartiers-nord — 20 hommes, moral 6

### Ordre 3 — n2-eclaireurs-1, n2-eclaireurs-2 : Se porter à → abords-vieille-porte (point de l'ordre : x 1752, y 3250)
- **ORDRE DE BATAILLE « Bataille 3 »**, chef le capitaine des Éclaireurs à cheval : il vaut pour Éclaireurs à cheval (1), Éclaireurs à cheval (2)
- rôles : Éclaireurs (1) en tête, les yeux sur le rempart et les portes ; Éclaireurs (2) à 200 m derrière, prêts à suivre ou porter l'alerte.
- quand : immédiatement
- but : J'exécute l'ordre reçu au tour 2 : ronde des portes hors les murs, retour vers l'ouest. Étape suivante : la Vieille Porte, à 450 m au nord du mur, pour y guetter toute personne de rang qui fuirait la ville et la ramener vivante au camp de la reine.
- condition : Si un groupe escorté sort : le suivre de loin et prévenir la reine aussitôt. Si de la cavalerie sort en nombre : l'éviter et prévenir la bataille 1. Si un dragon descend : se disperser à couvert.
- arrêt : Jamais à moins de 350 m d'un mur (on garde 400-450 m). Aucune attaque contre une troupe en armes, aucun mal aux personnes royales, aucun pillage des faubourgs.
- **Éclaireurs à cheval (1)** (eclaireurs) à abords-vieille-porte — 60 hommes, moral 6
- **Éclaireurs à cheval (2)** (eclaireurs) à abords-vieille-porte — 60 hommes, moral 6

## Les capitaines des Verts (verts)
Celui qui ordonne se trouve à : lieu inconnu (à toi de dire).

### Ordre 1 — fer-piques, fer-arbaletriers, fer-scorpions : Tenir un rempart → porte-fer (point de l'ordre : x 4425, y 1992)
- **ORDRE DE BATAILLE « La garde de la porte de Fer »**, chef le capitaine des Piquiers : il vaut pour Piquiers (2), Arbalétriers (3), Batterie de scorpions (3) ; DÉTACHÉES (par messager seulement) : Manteaux d'or (Guet) (2)
- rôles : Piquiers (2) : en dedans de la porte de Fer, au passage, front tourné vers la porte, sans jamais l'ouvrir. Arbalétriers (3) : au rempart à 70 m au nord de la porte (4415,2062), tirent sur toute troupe qui approche du fossé, de préférence les hommes cuirassés, puis rechargent. Batterie de scorpions (3) : au rempart près de la porte (4376,2018), guettent le ciel ; tirent sur un dragon qui passe à po
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t3 : tenir la porte de Fer et son mur, durer. Les piques rentrent EN DEDANS de la porte (côté ville, à 15 m du mur) : à 4473 elles semblent hors les murs, ce que la limite d'Otto interdit.
- condition : Si un dragon brûle le rempart, arbalétriers et scorpions restent derrière le parapet (abri), ils ne descendent pas dans la rue.
- arrêt : Ne jamais ouvrir la porte ni sortir des murs. Ne pas quitter le quartier de la porte de Fer sans ordre d'Otto.
- **Piquiers (2)** (piquiers) à porte-fer — 400 hommes, moral 7
- **Arbalétriers (3)** (arbaletriers) à porte-fer — 200 hommes, moral 6
- **Batterie de scorpions (3)** (batterie-de-scorpions) à porte-fer — 12 hommes, moral 6

### Ordre 2 — fer-guet : Tenir → porte-roi (point de l'ordre : x 1908, y 654)
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t3 (porte du Roi enfoncée) : le Guet bouche la porte enfoncée et le passage juste derrière, en gardant l'abri des tours et du parapet contre Syrax et Caraxès, en attendant la contre-attaque des hommes d'armes promise par Otto.
- condition : S'il est repoussé de la porte ou si les hommes d'armes de réserve ennemis (≈400, à 150 m) entrent à leur tour : se replier en ordre au carrefour des Cruches (1944,732) et y tenir la rue. Ne jamais quitter le quartier de la porte du Roi sans ordre d'Otto. Ne pas sortir des murs pour poursuivre.
- **Manteaux d'or (Guet) (2)** (manteaux-d-or) à porte-roi — 285 hommes, moral 6

### Ordre 3 — gadoue-piques, gadoue-guet, gadoue-arbaletriers : Tenir un rempart → porte-gadoue (point de l'ordre : x 3384, y 612)
- **ORDRE DE BATAILLE « La garde de la porte de la Gadoue »**, chef le capitaine des Piquiers : il vaut pour Piquiers (1), Manteaux d'or (Guet) (1), Arbalétriers (2) ; DÉTACHÉES (par messager seulement) : Maçons et charpentiers (2)
- rôles : Piquiers (1) à la porte et à la poterne, derrière la barricade. Arbalétriers (2) sur le rempart face au quai d'amont et à la Néra, ils tirent sur toute barque ou troupe qui approche puis rechargent. Guet (1) sur le mur du fleuve jusqu'au marché aux poissons, il guette la Néra en amont et en aval. Les Maçons (2) ne sont pas concernés : ils ont leur propre ordre à la porte du Roi.
- quand : immédiatement
- but : J'exécute l'ordre reçu au t7 : la porte de la Gadoue reste close et tenue, avec le mur du fleuve, le quai d'amont et le marché aux poissons sous surveillance jour et nuit. Je ne la dégarnis pas pour la porte du Roi : c'est la porte faible du bord de l'eau.
- arrêt : Ne jamais ouvrir la porte, ne sortir des murs sous aucun prétexte, ne quitter la porte pour aucune alerte venue d'ailleurs. Si la porte cède, se replier derrière la barricade de la rue, à la place des Entrepôts (3339,684), et la tenir.
- **Piquiers (1)** (piquiers) à porte-gadoue — 400 hommes, moral 7
- **Manteaux d'or (Guet) (1)** (manteaux-d-or) à porte-gadoue — 300 hommes, moral 6
- **Arbalétriers (2)** (arbaletriers) à porte-gadoue — 200 hommes, moral 6

### Ordre 4 — gadoue-macons : Barricader une rue → porte-roi (point de l'ordre : x 2043, y 769)
- quand : immédiatement
- but : J'exécute le cas prévu par l'ordre du t7 : la porte du Roi est tombée, donc on barricade la fourche du Pain pour que le Guet de la porte du Roi s'y replie et que l'ennemi entré par la porte ne file pas dans la ville.
- condition : Si des hommes d'armes ennemis débouchent sur la fourche avant que la barricade tienne, ou si les maçons sont chargés, ils ne se battent pas : ils se replient sur la place des Brasseurs (2148,852) et y dressent la barricade à la place. Ils ignorent les septons, qui ne se battent pas.
- **Maçons et charpentiers (2)** (macons) à porte-roi — 146 hommes, moral 5

### Ordre 5 — dragons-guet, dragons-scorpions, dragons-macons : Tenir un rempart → porte-dragons (point de l'ordre : x 3159, y 2825)
- **ORDRE DE BATAILLE « La garde de la porte des Dragons »**, chef le capitaine des Manteaux d'or (Guet) : il vaut pour Manteaux d'or (Guet) (3), Batterie de scorpions (4), Maçons et charpentiers (3) ; DÉTACHÉES (par messager seulement) : Milice urbaine (1)
- rôles : Le Guet tient le mur au-dessus du Dragon-Tombé, face à l'ouest et au dehors. Les scorpions restent sur la tour de la porte, guettent le ciel et ne tirent que sur un dragon. Les maçons ont leur ordre à part.
- quand : immédiatement
- but : J'exécute l'ordre reçu au t5 : tenir la porte des Dragons et son mur, porte fermée, en gardant le flanc ouest (Vieille Porte) le long du mur du sud.
- arrêt : Ne jamais ouvrir la porte ni sortir. Ne pas marcher sur la Vieille Porte : la réserve s'en charge.
- **Manteaux d'or (Guet) (3)** (manteaux-d-or) à porte-dragons — 300 hommes, moral 6
- **Batterie de scorpions (4)** (batterie-de-scorpions) à porte-dragons — 8 hommes, moral 6
- **Maçons et charpentiers (3)** (macons) à porte-dragons — 150 hommes, moral 5

### Ordre 6 — dragons-macons : Se porter à → porte-dragons (point de l'ordre : x 3084, y 2916)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t5 (barricade du Dragon-Tombé face à l'ouest). Exception : les maçons sont restés à la porte malgré trois ordres de barricader ; je les déplace d'abord au carrefour, la barricade suivra.
- condition : Arrivés au carrefour, dresser la barricade en travers de la rue, face à l'ouest. Si l'ennemi bat la porte des Dragons du dehors, revenir réparer la porte.
- **Maçons et charpentiers (3)** (macons) à porte-dragons — 150 hommes, moral 5

### Ordre 7 — dragons-milice : Tenir un rempart → porte-roi (point de l'ordre : x 1930, y 820)
- quand : immédiatement
- but : J'exécute l'ordre reçu au t5 : la milice reste à la porte du Roi, sous la réserve. Elle tient le mur et tire sur les hommes d'armes qui se battent au pied de la porte enfoncée, pour aider la réserve à la refermer.
- condition : Si les flèches sont épuisées, si la réserve lâche la porte ou si l'ennemi passe la porte en force : se replier en ordre sur le carrefour des Cruches (1944,732) sans s'engager en mêlée, et y tenir. Sous un dragon, rester à couvert sur le rempart.
- **Milice urbaine (1)** (milice-urbaine) à porte-roi — 391 hommes, moral 4

### Ordre 8 — dr-macons : Barricader une rue → marche-poissons (point de l'ordre : x 3358, y 1137)
- quand : immédiatement
- but : J'exécute l'ordre d'Otto du t6, qui n'a pas pris : les maçons sont toujours à la Voûte. Ils vont murer Le boyau, le seul passage par-dessous qu'on connaisse, avant toute autre chose.
- condition : Une fois le boyau muré, ils vont barricader la Seconde porte. Si un dragon passe, ils se mettent sous la pierre au boyau. Ils ne sortent pas du château.
- **Maçons et charpentiers (1)** (macons) à donjon-rouge — 150 hommes, moral 5
  - trajet : donjon-rouge → marche-poissons — 842 m, environ 20 min ; ARRIVE ce tour, il lui reste 40 min

### Ordre 9 — dr-scorpions : Guetter le ciel → donjon-rouge (point de l'ordre : x 3676, y 1290)
- quand : immédiatement
- but : J'exécute l'ordre du t9. La batterie s'installe sur la Tour côté barbacane, d'où elle couvre la Voûte, la Herse et le Mur du nord. Elle ne tire que sur un dragon.
- condition : Si un dragon passe, seule la batterie tire et tout le reste se met à couvert. Elle ne quitte la tour que si celle-ci est prise.
- **Batterie de scorpions (1)** (batterie-de-scorpions) à donjon-rouge — 20 hommes, moral 6

### Ordre 10 — dr-garde-b : Tenir un rempart → crochet (point de l'ordre : x 3530, y 1391)
- rôles : 160 au Mur du nord. 40 à Ses caves et à l'Escalier des caves, qui ne quittent pas ce poste, même pour monter au mur.
- quand : immédiatement
- but : J'exécute l'ordre du t6. Le gros de la troupe tient le Mur du nord, mais quarante hommes sûrs descendent garder Ses caves et l'Escalier des caves, pour qu'aucun débouché par-dessous ne reste sans garde.
- condition : Si des échelles se dressent, le mur tient et appelle les arbalétriers. Les quarante des caves ne bougent pas. Si un dragon passe, tout le monde se met à couvert derrière le parapet.
- **Garde de maison (2)** (garde-de-maison) à donjon-rouge — 200 hommes, moral 8
  - trajet : donjon-rouge → crochet — 532 m, environ 13 min ; ARRIVE ce tour, il lui reste 47 min

### Ordre 11 — reserve-hommes-d-armes, reserve-seaux : Se porter à → porte-roi (point de l'ordre : x 2043, y 769)
- **ORDRE DE BATAILLE « La réserve de la grande place »**, chef le capitaine des Hommes d'armes : il vaut pour Hommes d'armes, Compagnie du guet et des seaux ; DÉTACHÉES (par messager seulement) : Batterie de scorpions mobile, Milice urbaine (2), Batterie de scorpions (2)
- rôles : Hommes d'armes : toute la troupe marche sur la fourche du Pain, puis se poste en travers de la rue, derrière la barricade des maçons, face au carrefour des Cruches. Les seaux ne suivent pas (ordre à part).
- quand : immédiatement
- but : J'exécute la lettre partie au tour 9 : la porte du Roi a cédé, tout notre effort passe derrière elle. Les hommes d'armes, en entier, gagnent au plus vite la fourche du Pain pour tenir la rue entre le carrefour des Cruches et la fourche, avec le Guet (2), la milice (1) et les maçons qui barricadent. Je ne divise pas la troupe : ce sont les seaux qui gardent seuls la Vieille Porte, où les coupe-jarrets ont disparu.
- condition : Si une armée ennemie entre en force par la Vieille Porte pendant la marche : barrer la rue aux Tavernes-Basses à la place.
- arrêt : Ne jamais sortir des murs, même derrière un ennemi qui fuit. Ne pas lâcher la fourche du Pain. Si la rue est perdue et que l'ennemi entre en force : décrocher en ordre jusqu'à la grande place et la barrer, sans se faire tourner. Si un dragon ennemi passe bas : à couvert dans les maisons et derrière la barricade, ne pas charger. Aucun feu, aucune violence contre les habitants.
- **Hommes d'armes** (hommes-d-armes) à rue-acier — 400 hommes, moral 7
  - trajet : rue-acier → porte-roi — 744 m, environ 36 min ; ARRIVE ce tour, il lui reste 24 min
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**
- **Compagnie du guet et des seaux** (guet-et-seaux) à porte-vieille — 200 hommes, moral 5
  - trajet : porte-vieille → grande-place → rue-acier → porte-roi — 2433 m, environ 54 min ; ARRIVE ce tour, en fin de tour
  - **obstacle : porte-roi brûle (niveau 3) : infranchissable**

### Ordre 12 — reserve-seaux : Bloquer une porte → porte-vieille (point de l'ordre : x 1752, y 2784)
- quand : immédiatement
- but : J'exécute la lettre du tour 9 : les seaux referment la Vieille Porte, la barricadent et la gardent seuls, pendant que les hommes d'armes partent pour la porte du Roi. Le grain est en cours de distribution depuis le tour d'avant. Pas de second grain ce tour.
- condition : Si une foule se lève dans le quartier : ne pas la charger, reculer en ordre à la fourche des Tonnelles et redonner du grain dès que possible. Si une troupe ennemie en force passe la porte : se replier sur les Tavernes-Basses sans se battre. Aucun feu, aucune violence contre les habitants.
- **Compagnie du guet et des seaux** (guet-et-seaux) à porte-vieille — 200 hommes, moral 5

### Ordre 13 — reserve-scorpions : Tirer à vue → porte-roi (point de l'ordre : x 1947, y 692)
- quand : immédiatement
- but : J'exécute la lettre : la batterie mobile tire d'abord sur tout dragon ennemi qui s'approche à 350 m (Syrax et Caraxès sont posés aux baraques du gué, à 300 m), puis sur les hommes d'armes ennemis qui passent la voûte ou sur leur réserve qui s'avance. Elle ne tire pas dans la mêlée où se trouvent le Guet et la milice.
- condition : Si l'ennemi perce sous la voûte et arrive à moins de 80 m des engins : déplacer les engins sur la fourche du Pain derrière la barricade, plutôt que de les perdre.
- **Batterie de scorpions mobile** (scorpions-mobiles) à porte-roi — 8 hommes, moral 6

## Rencontres probables

### porte-roi
- noirs : Septons et prêcheurs (3) (20) ; Syrax arrivant par ciel ; Caraxès arrivant par ciel
- verts : Batterie de scorpions (2) (12) ; Maçons et charpentiers (2) (146) ; Manteaux d'or (Guet) (2) (285) ; Milice urbaine (1) (391) ; Batterie de scorpions mobile (8)
- secteur : feu 3, colère 6 contre les noirs

## Combats déjà engagés
- « porte-roi:porte » : 0 cran(s) sur 3 pour les noirs (dernier combat au tour 10)

## Cavaliers des noirs
Le souverain (rhaenyra) est à baraques-gue ; 4 cavalier(s) à sa main au début du tour, 4 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
Aucun ordre parti aux tours précédents n'arrive ce tour.

## Cavaliers des verts
Le souverain (otto) est à donjon-rouge ; 2 cavalier(s) à sa main au début du tour, 0 après les départs. Ses commandants ne savent que ce que leur bataille voit ; lui ne sait d'une bataille que le dernier rapport arrivé (`node outils/vues.mjs` s'en charge).
**ORDRES ARRIVÉS PAR CAVALIER CE TOUR — à appliquer comme des ordres de ce tour, ils priment sur ceux du commandant :**
- parti au tour 9, pour la bataille otto-la-reserve-de-la-grande-place : MESSAGE AU COMMANDANT — MISSION : Fait nouveau : la porte du Roi a cédé à la septième heure (son vantail était fêlé d'avance). Une bannière d'hommes d'armes ennemie, environ 350, se bat sous la voûte contre le Guet (2) et la milice (1). Le reste de leur assaut a reculé : Vhagar a mis en fuite la bannière de relève, et leurs archers comme leurs levées se sont repliés derrière les levées de terre. Votre effort passe tout entier derrière la porte du Roi. Il faut tenir la rue entre le carrefour des Cruches et la fourche du Pain, avec le Guet (2), la milice (1) et les maçons (2) qui y sont déjà : laissez les maçons barricader à la fourche du Pain, puis rejetez dehors ce qui est entré si l'ennemi s'use. Vos deux batteries tirent sur ce qui passe la voûte et sur tout dragon. À la Vieille Porte, cent hommes et les seaux tiennent la porte refermée, et le grain est donné si ce n'est pas fait. Il faut tenir jusqu'au jour : chaque h — LIMITE : Ne pas sortir des murs, même derrière un ennemi qui fuit. Ne pas lâcher la fourche du Pain : derrière elle, la route de la grande place et du château est ouverte. Aucun feu, aucune violence contre les habitants. — DEVANT L'IMPRÉVU : Si la rue est perdue et que l'ennemi entre en force : décrochez en ordre jusqu'à la grande place et barrez-la, sans vous faire tourner ni écraser. Si un dragon ennemi paraît : tout le monde à couvert, et seules les batteries tirent. Si une foule se lève à la Vieille Porte : vous ne la chargez pas, vous reculez à la fourche des Tonnelles et vous redonnez du grain dès que vous le pouvez. — COMPTE RENDU ATTENDU : Dès cette lettre reçue, dites-moi qui tient la rue derrière la porte du Roi, ce que l'ennemi a fait entrer, vos pertes et l'état de la barricade. Ensuite, un rapport à chaque heure. — (MESSAGE : à ne pas appliquer toi-même, le commandant en décidera à son prochain tour)

## Atouts actifs

_Arbitre seul. Un atout ne se dit à l'adversaire que lorsqu'il joue : `node outils/atouts.mjs reveler <id>`. Quand il a servi : `node outils/atouts.mjs servir <id>` (ou `eteindre`)._

### Noirs (attaquant)
- **Porte fêlée** `noirs-porte-felee` — cible : La porte du Roi — connu de l'adversaire depuis le tour 8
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

**Ceux qui ont reçu un ordre ce tour (35)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| syrax | noirs | baraques-gue | 1695 | 525 | couvre par le tir | — | — | — |
| caraxes | noirs | baraques-gue | 1694 | 480 | couvre par le tir | — | — | — |
| n2-hommes-d-armes-1 | noirs | baraques-gue | 1895 | 640 | au pied de la porte du Roi enfoncée | — | — | rhaenyra-bataille-1 |
| n2-eclaireurs-1 | noirs | abords-vieille-porte | 1807 | 3250 | en rangs, arrivée | — | — | rhaenyra-bataille-3 |
| n2-eclaireurs-2 | noirs | abords-vieille-porte | 1752 | 3250 | en rangs, arrivée | — | — | rhaenyra-bataille-3 |
| n2-hommes-d-armes-2 | noirs | baraques-gue | 1500 | 420 | en déroute, brûlé par Vhagar, reflue vers le camp | ébranlé | — | rhaenyra-bataille-1 |
| n2-archers-1 | noirs | baraques-gue | 1739 | 492 | ralliés sous la reine, derrière les levées | — | — | rhaenyra-bataille-1 |
| n2-levees-1 | noirs | baraques-gue | 1620 | 420 | ébranlées, reculées vers la réserve | ébranlé | — | rhaenyra-bataille-1 |
| n2-coupe-jarrets-1 | noirs | quartiers-nord | 2300 | 2690 | fait une proclamation | — | — | rhaenyra-bataille-2 |
| n2-train-1 | noirs | baraques-gue | 1519 | 492 | en rangs, arrivée | — | — | rhaenyra-bataille-1 |
| n2-archers-2 | noirs | baraques-gue | 1808 | 484 | ébranlés, reculés derrière les levées | ébranlé | — | rhaenyra-bataille-1 |
| n2-trebuchet-1 | noirs | baraques-gue | 1679 | 402 | trébuchet monté | — | — | rhaenyra-bataille-1 |
| n2-levees-2 | noirs | baraques-gue | 1600 | 470 | ébranlées, reculées vers la réserve | ébranlé | — | rhaenyra-bataille-1 |
| n2-hommes-d-armes-3 | noirs | baraques-gue | 1820 | 590 | en réserve à 150 m de la porte du Roi | — | — | rhaenyra-bataille-1 |
| n2-septons-2 | noirs | quartiers-nord | 2273 | 2620 | fait une proclamation | — | — | rhaenyra-bataille-2 |
| n2-septons-3 | noirs | porte-roi | 1979 | 896 | en rangs, arrivée | — | — | rhaenyra-bataille-1 |
| vhagar | verts | rhaenys | 3310 | 2060 | posé à la Fosse aux Dragons, revenu sans attaquer | — | — | — |
| dr-garde-b | verts | donjon-rouge | 3530 | 1391 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-scorpions | verts | donjon-rouge | 3676 | 1290 | guette le ciel | — | — | otto-la-garnison-du-donjon-rouge |
| dr-macons | verts | donjon-rouge | 3783 | 1317 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| gadoue-piques | verts | porte-gadoue | 3414 | 640 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-guet | verts | porte-gadoue | 3384 | 780 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-arbaletriers | verts | porte-gadoue | 3384 | 710 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| gadoue-macons | verts | porte-roi | 1931 | 865 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-la-gadoue |
| fer-piques | verts | porte-fer | 4473 | 1992 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-guet | verts | porte-roi | 1908 | 654 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-arbaletriers | verts | porte-fer | 4415 | 2062 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| fer-scorpions | verts | porte-fer | 4425 | 1992 | sur le rempart | — | — | otto-la-garde-de-la-porte-de-fer |
| dragons-guet | verts | porte-dragons | 3159 | 2825 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-milice | verts | porte-roi | 1930 | 820 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-scorpions | verts | porte-dragons | 3160 | 2870 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| dragons-macons | verts | porte-dragons | 3144 | 3012 | sur le rempart | — | — | otto-la-garde-de-la-porte-des-dragons |
| reserve-hommes-d-armes | verts | rue-acier | 2200 | 1380 | en marche | — | — | otto-la-reserve-de-la-grande-place |
| reserve-scorpions | verts | porte-roi | 1947 | 692 | engins en place | — | — | otto-la-reserve-de-la-grande-place |
| reserve-seaux | verts | porte-vieille | 1752 | 2784 | bloque la porte | — | — | otto-la-reserve-de-la-grande-place |

**Les autres (30)**

| pion | camp | secteur | x | y | posture | état | à bord de | bataille |
|---|---|---|---|---|---|---|---|---|
| reseau-mysaria | noirs | culpucier | 2900 | 1000 | caché | — | — | — |
| voleur-de-moutons | noirs | baie | 6560 | 860 | en vol au-dessus de l'escadre, garde | — | — | — |
| n2-coupe-jarrets-2 | noirs | quartiers-nord | 2250 | 2690 | descendus du mur sans être vus, arrivés par les ruelles aux quartiers du nord | — | — | rhaenyra-bataille-2 |
| n2-septons-1 | noirs | quartiers-nord | 2221 | 2628 | arrivés aux quartiers du nord sous la garde des coupe-jarrets | — | — | rhaenyra-bataille-2 |
| n2-escadre-1 | noirs | baie | 4972 | 1152 | en panne | — | — | — |
| n2-chevaliers-1 | noirs | plaine-nord | 4433 | 3310 | au camp | — | — | — |
| n2-eclaireurs-3 | noirs | plaine-nord | 4662 | 2708 | au camp | — | — | — |
| n2-eclaireurs-4 | noirs | abords-vieille-porte | 1680 | 2950 | en reconnaissance | — | — | — |
| n2-barques-1 | noirs | nera-amont | 3248 | 79 | à la rame | — | — | — |
| dreamfyre | verts | rhaenys | 3264 | 2040 | posé, à la chaîne | — | — | — |
| shrykos | verts | rhaenys | 3263 | 1995 | à la chaîne | — | — | — |
| morghul | verts | rhaenys | 3265 | 2085 | à la chaîne | — | — | — |
| p-aegon | verts | donjon-rouge | 3456 | 1150 | alité à Maegor, sous la Garde Royale | alité, brûlé, ne marche pas seul | — | — |
| p-alicent | verts | donjon-rouge | 3460 | 1147 | à Maegor, auprès du roi | valide | — | — |
| p-otto | verts | donjon-rouge | 3450 | 1230 | — | valide ; Main du roi, il commande la défense | — | — |
| p-helaena | verts | donjon-rouge | 3452 | 1145 | à Maegor, près de ses enfants | tirage (lié à celui de Dreamfyre) | — | — |
| p-jaehaera | verts | rive-sud | 4185 | -1530 | passée la Néra en barque, vers la lisière du Bois-du-Roi | enfant | — | — |
| p-maelor | verts | rive-sud | 4175 | -1524 | passé la Néra en barque, vers la lisière du Bois-du-Roi | enfant en bas âge | — | — |
| p-larys | verts | donjon-rouge | 3456 | 1293 | fouille les caves et passages | valide ; connaît les passages du château | — | — |
| p-tyland | verts | donjon-rouge | 3430 | 1220 | — | valide ; maître des finances, sait où est l'or | — | — |
| p-orwyle | verts | donjon-rouge | 3455 | 1228 | — | valide ; tient la roukerie et les corbeaux | — | — |
| p-tresor | verts | donjon-rouge | 3458 | 1143 | dans les caves de Maegor, sous la garde de ser Tyland | tirage : part déjà sortie de la ville | — | — |
| dr-garde-a | verts | donjon-rouge | 3735 | 1286 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-juree | verts | donjon-rouge | 3407 | 1276 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-1 | verts | donjon-rouge | 3456 | 1147 | en renfort | — | — | otto-la-garnison-du-donjon-rouge |
| dr-garde-royale-2 | verts | donjon-rouge | 3379 | 1230 | en escorte | — | — | otto-la-garnison-du-donjon-rouge |
| dr-arbaletriers | verts | donjon-rouge | 3523 | 1067 | sur le rempart | — | — | otto-la-garnison-du-donjon-rouge |
| dr-chasseurs | verts | visenya | 1801 | 1375 | en garnison | — | — | otto-la-garnison-du-donjon-rouge |
| gadoue-scorpions | verts | porte-roi | 1929 | 775 | en batterie à la grande place, guette le ciel | — | — | otto-la-reserve-de-la-grande-place |
| reserve-milice | verts | porte-dieux | 1095 | 1920 | sur le rempart | — | — | otto-la-reserve-de-la-grande-place |
