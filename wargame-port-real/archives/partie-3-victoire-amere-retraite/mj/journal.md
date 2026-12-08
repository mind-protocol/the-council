# Journal de l'arbitre

## Tour 01 — premier jour, aube → treizième heure (approche, 12 h, sans combat)

- Jugé : la feuille de Daemon vaut feuille des commandants de bataille (effet immédiat pour les batailles) ; ses ordres directs hors bataille (Fumée-des-Mers, réseau de Mysaria) partent par barque, au tour suivant. **Règle réutilisable : « un pion par quai et par tour » (ch. 7 bis) se lit, en approche, un pion par quai et par heure ; le port a plusieurs quais : quatre pions débarquent dans un tour d'approche.** Gadoue : débarquement fait, puis sa suite (bélier, mantelets, échelles à ~600 m de la porte) ; flotte : suite « bloquer la rade » jouée (colonne à terre), escadre, galères et nefs à scorpions à l'embouchure, cogues au port. Suites Fer et feinte du nord laissées au moteur pour le tour 02 (préparatifs finis ; la nuit tombe au tour 02). Toutes les troupes vertes sans ordre se gardent (initiative, cas 4, sans jet d'audace). Vision : retouche « Daemon voit les éclaireurs verts » (420 m, de jour, à découvert ; chasseurs discrets à 500 m non vus).
- Dés : cav-v-1-4 traverse le faubourg royal, pris sur 2-4 → 10, passe. Messager de Daemon → Fumée-des-Mers par mer, 6+ → 7, arrive au tour 02. Messager de Daemon → Mysaria par mer, 6+ → 10, arrive au tour 02.
- Horloge corrigée : Syrax non déplacé par l'horloge (posé au-dessus du port) ; les cinq troupes de la colonne de Fer avaient été placées dans l'eau (ramenées à terre par `poser`). Atout « brume sur la baie » actif, non révélé.

## Tour 02 — arrêts du temps

- Minute 0, embouchure, « rencontre » navire (escadre, galères, nefs à scorpions : bloquer la rade) : aucun navire vert n'existe dans la vérité ni à l'embouchure. Ce n'est pas une rencontre : le blocus est en place depuis le tour 01 et le reste, sans combat ni dé. Rien n'est changé dans la vérité.

## Tour 02 — résolution (une heure seulement, passage à l'assaut)

- **Règle réutilisable : un tour d'approche s'arrête à la fin de l'heure où une troupe attaque une porte, un rempart ou un quai ; la phase passe à `assaut`, sans tour de plan (l'assaut est commencé), et le tour suivant dure une heure.** Ici le bélier frappe la porte de la Gadoue vers la demi-heure : on ne joue que la treizième heure (`fin-de-tour --heures 1`).
- Feuille de Daemon = commandants de bataille (immédiat). Les messagers du tour 01 arrivent : Fumée-des-Mers va couvrir le port, et Mysaria se cache place des Entrepôts (elle fouille porte-gadoue et le Crochet). L'ordre de la reine à Fumée-des-Mers ne part pas (dossier). La lettre de la reine à la colonne de la Gadoue n'est pas appliquée ; l'ordre du commandant suffit.
- Gadoue : rempart sans défenseur (aucun pion vert dans le secteur, batteries du Donjon à plus de 500 m). Bélier 1d6+2 → 6 contre 5 points : la porte est enfoncée et l'alarme sonne au château. L'atout porte fêlée est révélé et servi. Le secteur passe aux Noirs sans combat.
- Fer : la sape commence vers la demi-heure. La première heure n'est pas complète : aucun point retiré, l'horloge comptera les heures suivantes. Tirs : archers noirs sur Archers (2) → 8, 3 %. Archers (2) sur les sapeurs (`--cible-abritee` pour les mantelets) → 7, 3 %. L'outil n'a pas appliqué le −2 du rempart au tir sur Archers (2) (jet non rejoué).
- Barricades montées : Guet (4) à la porte des Dragons, Levées vertes à la porte de Fer.
- Plaine du nord : Caraxès s'envole à la minute 0, avant que les chasseurs n'arrivent (il leur fallait 8 min). Ils renoncent selon leur arrêt et rentrent avec les éclaireurs par la Vieille Porte. Pas de jet d'approche discrète.
- HORLOGE : les Manteaux d'or (2) et la Garde Royale avaient marché à la nuit tombée vers la porte du Lion, sans les personnes. C'était hors de l'heure jouée, et contraire au ch. 14 : pas de mouvement de personnes avant l'alarme et la préparation (2 h, 4 h avec le roi). Je les ai ramenés à leurs postes du Donjon. `fin-de-tour` compte la préparation : prêts au tour 4, le roi au tour 6.
- Dés : aucun hors outil.

## Tour 03 — arrêts du temps

- Minute 0, embouchure, « rencontre » navire (bloquer la rade) : comme au tour 02, aucun navire vert n'existe. Le blocus tient, sans combat ni dé ; rien n'est changé dans la vérité. (Jurisprudence : cet arrêt revient à chaque tour tant que l'ordre court ; il se règle toujours ainsi s'il n'y a pas de navire vert.)

## Tour 03 — résolution (quatorzième heure)

- Commandement : la lettre de la reine à la colonne de la Gadoue (cavalier) n'est pas appliquée. Son ordre direct au réseau arrive en 16 min et vaut. Le dragon de Daemon reconnaît Rhaenys et la Vieille Porte : aucune batterie à 350 m, pas de tir. Syrax se pose à la porte de la Gadoue, à environ 600 m des batteries du Donjon, hors de portée.
- Réseau de Mysaria, reconnaissance du Boyau (hors livret, jet fixé avant) : 2-4 agent surpris (le Boyau reste ignoré), 5-8 Boyau libre et gardes de Maegor aperçus, 9+ en plus la place du roi → 10. Rapport porté à la reine de vive voix, observations `mj` dans la vue des Noirs.
- **Sape (règle réutilisable)** : la demi-heure de mise en place du tour 02 ne compte pas. Tour 03 = première heure de sape, 1d3+1 → 3, porte de Fer de 10 à 7 points. Les heures se comptent à la main dans `portes."La porte de Fer".sape_heures` (l'horloge n'a pas joué l'ordre « Saper »). La brèche viendra à la fin de la troisième heure entière (tour 05), si la sape n'est pas interrompue.
- **Correction de l'outil** : `tir` n'applique pas le −2 « cible sur le rempart » quand la cible a `sur_rempart: true` (Archers (2) à la porte de Fer). J'ai rejoué les deux tirs des archers noirs, celui du tour 02 (8 → 6) et celui de ce tour (7 → 5), avec le même dé et le −2 : sans effet. Archers (2) rétablis à 300, sans morts. **Désormais, je donne `--mod -2` à la main pour tout tir sur une troupe au rempart, tant que l'outil ne le fait pas.**
- Tirs : Archers (2) sur les sapeurs → 6, sans effet. Seconde barricade de la milice (1) à la fourche des Courtines. Atout « brume » éteint.
- `fin-de-tour` : le vent tourne au nord, la nuit tombe. Aucun mouvement des personnes : la sortie part à la nuit, au tour 04, selon la préparation.

## Tour 04 — résolution (première heure de la nuit)

- **Signal donné de vive voix (règle réutilisable)** : quand un ordre de bataille attend « le signal de la reine » et que la reine, à portée de voix du commandant, lui dit d'agir maintenant, sa parole est le signal. L'ordre de bataille se déclenche, même si le reste de son « message » ne sera lu qu'au tour suivant. Ici : la garde de maison entre par le Boyau, et les Hommes d'armes (2) avec les marins font la fausse escalade au Pied de la courtine sud.
- Boyau (atout « poterne oubliée ») : 50 hommes passés dans l'heure, à l'Escalier du boyau ; 150 attendent à l'entrepôt de la rive. Ni les uns ni les autres ne sont vus. Aucun poste vert à l'Escalier du boyau ni à la Porte ferrée.
- HORLOGE corrigée : l'ordre de bataille « Escorter → porte du Lion » avait fait marcher toute la bataille du Donjon, sans les personnes. Seuls les Manteaux d'or (2) (l'avant-garde, selon les rôles) partent. La Garde Royale reste avec le roi, qui n'est prêt qu'au tour 6 (la règle : « la Garde Royale ne quitte jamais les personnes royales »). Les Manteaux d'or (1) reviennent à la Herse, la garde jurée à la Poterne de l'ouest ; scorpions, train et Manteaux d'or (3) reviennent au château.
- Initiative des Manteaux d'or (3) (échelles vues au pied de la courtine sud) : audace 9, toute la troupe monte sur la courtine sud. Tir de nuit sur les Hommes d'armes (2), `--mod +1` (tireur au rempart) → 3, sans effet. Le livret ne donne pas de modificateur de nuit au tir : les cibles sont éclairées par leurs propres torches.
- **Sortie de nuit des coupe-jarrets (hors livret, jet fixé avant)** : 2d6 +3 (nuit +2, discrets +2, archers ennemis qui veillent −1). 9+ surprise complète, mêlée 5, donnée en `--mod +2`. 6-8 combat ordinaire. 2-5 repérés, pas de combat. Jet 7+3 = 10. Combat P : sapeurs −16, ébranlés. **Une sape attaquée dans l'heure ne compte pas cette heure** : `sape_heures` reste à 1, la porte de Fer reste à 7 points.
- Retour des coupe-jarrets avant les chevaliers (400 m, alertés) : 6+ rentrés, 2-5 rattrapés → 3. Les chevaliers chargent (4:1, 12, E) et les coupe-jarrets rentrent en déroute, à 33. Pas de poursuite au-delà du pied du mur : l'ordre des chevaliers l'interdit. Les Archers (2) tirent sur les chevaliers (`--mod +1`) → 9 % ; le moral des chevaliers tient. Les archers noirs tirent sur le rempart (`--mod -2`), sans effet.
- Le Guet (5) avait l'ordre de monter une barricade : celle de la porte des Dragons existe depuis le tour 02 (Guet (4)). Rien de nouveau. L'ordre de la reine à Fumée-des-Mers n'est pas parti, faute de cavalier libre.

## Tour 05 — résolution (deuxième heure de la nuit)

- HORLOGE corrigée (deuxième fois) : l'ordre de bataille « Tenir un rempart → courtine sud » avait mis toute la bataille du Donjon (train, scorpions, garde jurée) au point de la courtine sud. La Garde Royale était repartie vers la porte du Lion alors que son ordre dit « dès que le roi peut être porté » (le roi n'est prêt qu'au tour 06). Chacun est remis à son rôle : les Manteaux d'or (3) sur la courtine sud et l'escalier sud, les Manteaux d'or (1) à la Herse (200) et à la Seconde porte (100, barricade), la garde jurée à la poterne, les scorpions sur leurs tours, le train dans la grande cour, la Garde Royale à Maegor. **Règle : un ordre de bataille vers un point n'y envoie que les troupes que ses rôles y mettent ; les autres gardent leur poste.**
- Boyau : 50 hommes de plus, 100 à l'Escalier du boyau. Le déclenchement (« dès qu'une centaine… ») joue au début du tour 06, à la même minute que la préparation du roi. Les Hommes d'armes (2) suivent l'ordre de leur commandant (attendre à l'entrepôt de la rive). La lettre de la reine qui les gardait au pied du mur ne sera lue qu'au tour 06.
- **Sapeurs ébranlés (règle réutilisable)** : une troupe ébranlée ne reprend pas la sape au pied d'une porte au tour suivant, car la sape vaut un assaut. Pas d'heure de sape ; la porte de Fer reste à 7 points, une heure comptée.
- Tirs : Archers (2) sur les Levées (1) à 100 m (`--mod +1`) → 10, 6 %. Archers (1) sur le rempart (`--mod -2`) → 4, sans effet. Barricade des Manteaux d'or (1) à la Seconde porte.
- Fumée-des-Mers : l'ordre de la reine arrive par cavalier en 16 min ; elle tient haut le ciel du quartier de la mer, à plus de 350 m des batteries.

## Tour 06 — résolution (troisième heure de la nuit)

- **Sortie du Boyau contre la sortie du roi (hors livret, jet fixé avant)** : 2d6 +2 (nuit +2, passage inconnu +1, guides de Mysaria +1, château éveillé et garde jurée à 50 m −2). 9+ surprise sur la colonne (flanc, +2) ; 6-8 vus à la sortie, la Garde Royale fait demi-tour, combat ordinaire au Pont-levis de Maegor ; 2-5 vus dans l'escalier, la garde jurée tient la bouche. Jet 4+2 = 6. Combat au pont (garde de maison contre Garde Royale et garde jurée) : 1:1, 10, P, Noirs 1 cran sur 3. La Garde Royale ramène les personnes dans Maegor et lève le pont : elles sont indemnes et non prises.
- Le Boyau est découvert (des ennemis en sont sortis sous les yeux des Verts) : atout révélé. La garde jurée, selon son ordre, occupe l'Escalier du boyau après le combat. Les 50 hommes de l'heure étaient déjà passés ; les 50 restants sont coupés à l'entrepôt.
- HORLOGE corrigée (troisième fois) : la Garde Royale marchait seule vers la porte du Lion. Elle est remise à Maegor.
- Tirs : Manteaux d'or (3) sur les Hommes d'armes (2) → 3 %. Archers (2) sur les Levées (1) → 15, 9 %, moral tenu. Archers (1) sur le rempart (`--mod -2`) → 11, 9 %, moral tenu (`--abri`). Les sapeurs restent à 60 m, sans heure de sape.

## Tour 07 — résolution (quatrième heure de la nuit)

- L'horloge a joué elle-même la charge des Manteaux d'or (1) sur la garde de maison au pied du Pont-levis de Maegor (passage « ruelle ») : Manteaux d'or (1) −31, garde de maison −4, aucun cran. Je ne l'ai pas rejouée.
- **Escalier tenu d'en haut (hors livret, jet fixé avant)** : 50 gardes de maison montent le Boyau contre la garde jurée qui tient l'Escalier du boyau. 2d6 −2 (escalier tenu d'en haut, défenseur d'élite). 9+ ils forcent (−5 de part et d'autre), 5-8 repoussés (−10 / −4), 2-4 repoussés durement (−20 / −2). Jet 11 −2 = 9 : ils forcent. Pertes portées à la main : garde de maison 177 (13 morts), garde jurée 77 (12 morts).
- HORLOGE corrigée (quatrième fois) : les scorpions, le train et les Manteaux d'or (3) avaient été rapprochés de la courtine sud, et les Manteaux d'or (1) postés sur la courtine. Chacun est remis à son poste. Les Manteaux d'or (1) restent dans la grande cour, au contact.
- **Ralliement (règle réutilisable)** : une troupe ébranlée qui passe deux tours entiers sans combat hors du contact se reprend et redevient « en ordre ». Les sapeurs, ébranlés au tour 04, se reprennent au tour 07 et retournent à la sape : deuxième heure, 1d3+1 → 2, porte de Fer à 5 points. La brèche viendra à la fin de la troisième heure entière.
- Tirs : Manteaux d'or (3) → 3, sans effet. Archers (2) sur les sapeurs (`--cible-abritee`, `--mod +1`) → 6, sans effet. Archers (1) sur le rempart (`--mod -2`) → 2, sans effet. Caraxès est posé en veille au-dessus de la Fosse, sur l'ordre de la reine arrivé ce tour.

## Tour 08 — résolution (cinquième heure de la nuit)

- L'horloge a joué elle-même, sans que je les rejoue : l'intimidation de Fumée-des-Mers sur la courtine sud (Manteaux d'or (3) en déroute) ; le combat de la garde de maison montée par l'Escalier de la courtine sud contre les Manteaux d'or (1), la garde jurée et la Garde Royale (1 cran aux Noirs ; Manteaux d'or (1) et Garde Royale ébranlés) ; les tirs de riposte.
- Courtine sud vidée par la déroute : la condition des Hommes d'armes (2) et des marins (« si la courtine se vide d'elle-même, monter sans attendre l'arbalète ») joue. Rempart sans défenseur, franchi dans l'heure sans combat (ch. 8). Courtine sud et escalier sud aux Noirs. Le reste de l'ordre (descendre dans la grande cour) attendra le tour 09.
- **Sape interrompue par le tir (règle réutilisable, complète celle du tour 04)** : des sapeurs ébranlés par le tir dans l'heure ne font pas l'heure de sape. L'horloge avait compté −3 points : annulé, porte de Fer à 5 points, deux heures comptées (champ `sape` de l'horloge aligné à 2). Archers (2) → 11, 9 % ; moral des sapeurs raté de 3.
- Mysaria : l'Escalier du boyau est gardé (garde jurée), le réseau revient selon sa condition. Tir des Archers (1) (`--mod -2`) → 4, sans effet.

## Tour 09 — résolution (sixième heure de la nuit)

- Lecture : l'ordre « rejoindre Dreamfyre et la monter » est laissé à l'arbitre (aucun verbe du moteur).
- Arrêt de la minute 43 : les Manteaux d'or (4) et (5) passent à 250 m de Syrax sans la viser. **Règle : la règle de l'approche discrète d'un dragon posé ne vaut que pour une troupe qui cherche ce dragon ; une colonne qui passe n'en relève pas.** Pas de jet.
- Helaena (livret, ch. 3) : tirage de mise en place 4 (non). Enfants directement menacés (ennemi au pied de Maegor) : relance à 8+ → 7, non. Selon sa condition, elle rentre à Maegor par les passages, avec Larys.
- Corbeau : ordre vert, roukerie tenue, Orwyle libre. Départ au tour 9 (`corbeau_parti_au_tour`). Pas de jet d'interception : Caraxès veille au-dessus de la Fosse et ne patrouille pas au nord. Vhagar au-dessus de la ville au tour 15 (calcul de `fin-de-tour`).
- Otto : sort par la poterne vers la porte du Lion (préparé depuis le tour 4). À la fin de l'heure, il est à la grande place. Son compte rendu se limite à ce qu'il a vu au départ et en route.
- L'horloge a réglé le combat des Hommes d'armes (2) dans la grande cour et la passe de Fumée-des-Mers. Les arbalétriers sur la courtine (`--mod +1`) → 12, 9 % sur les Manteaux d'or (1) ; moral tenu (`--chef`). Les Manteaux d'or (1) rompent et tiennent la Seconde porte (ordre des capitaines). Audace des marins vers la batterie du sud-est → 5 : ils ne la prennent pas.
- Pied de la courtine sud : les Manteaux d'or (4) et (5) n'ont pas d'échelles, donc pas de mêlée. Tirs croisés sans effet (marins `--mod +1` → 5 ; Manteaux d'or (5) `--mod -2` → 3). Les sapeurs, encore ébranlés, ne sapent pas.

## Tour 10 — résolution (septième heure de la nuit)

- Arrêt de la minute 0 : les marins vont de la courtine à la Tour du sud-est par le chemin de ronde. Ils n'ont pas besoin d'échelles. Le combat se règle comme un combat d'intérieur et donne P+ aux Noirs. Les trois scorpions de la batterie (2) sont pris intacts (`engins` 0 côté vert, note posée), et ses servants fuient en déroute dans les cours. Postes : 100 marins sur la courtine sud, 196 dans la tour.
- Arrêt de la rade : aucune nef verte ne se présente, rien ne change.
- Fumée-des-Mers (« intimider ») : l'horloge n'a fait aucun test, et c'est juste. L'intimidation ne fait tester que les troupes de qualité 1, et les Manteaux d'or sont au-dessus. La clause « sous les toits » des Manteaux d'or (4) et (5) joue après la passe : ils se couvrent et reviennent, sans autre effet. Fumée remonte au-dessus du port selon son ordre.
- Questions : la porte de Fer tient, donc les Volants ne se déclenchent pas. Les arbalétriers ont tiré au tour 9 et rechargent. La porte du Lion est une porte amie : elle s'ouvre pour les éclaireurs. La condition « dragon en l'air » ne joue pas, parce que de nuit, à plus de 2 km, rien n'est vu de la porte du Lion.
- HORLOGE FAUSSE : les Chasseurs de dragons marchaient vers le faubourg du Lion. Leur rôle les tient sous la voûte de la porte, et je les ai reposés à la porte du Lion. L'horloge avait aussi laissé les Archers (1) et (3) au Crochet alors qu'ils arrivent dans l'heure : je les ai posés au pied de la courtine sud.
- Tirs : Archers (1) sur les marins (`--cible-abritee --exposes 100`) → 7, −3. Archers (3) → 6, sans effet. Riposte des marins (`--tireur-en-hauteur`) → 12, Archers (1) −27. Moral tenu (`--chef`) → 6.
- Sapeurs : ébranlés au tour 8, ils passent les tours 9 et 10 au calme. Ils redeviennent en ordre au tour 11 (règle du ralliement). Pas de sape cette heure, la porte de Fer reste à 5 points. Les archers noirs du Fer gardent leurs volées (condition : seulement quand les sapeurs sont au pied).
- Ordres de Daemon « au tour suivant » (levées qui tirent, éclaireurs du nord à 160 m) : ils ne valent qu'au tour 11. Les messages au commandant (reine → colonne de la Gadoue, Otto → Volants) ne s'appliquent pas ce tour.
- Otto passe de la grande place à la porte du Lion (posé).
- Atout « Mestre et barbiers » (secret) : les coupe-jarrets ont passé l'heure au repos derrière la barricade, hors de vue. Ils récupèrent ¼ de 47 pertes, soit +11, ce qui les porte à 44 (`soignee: true`). **Règle : l'arbitre applique cet atout de lui-même, une troupe par tour, quand une troupe y a droit.**

## Tour 11 — résolution (huitième heure de la nuit)

- **Feuille de Daemon = ordres des commandants de bataille (règle réutilisable, déjà suivie au tour 10)** : chacun commande ses troupes sur place, et l'ordre vaut tout de suite. Le délai « au tour suivant » que le dossier calcule depuis Rhaenys ne s'applique pas. C'est pourquoi l'horloge a eu raison d'amener les Levées (2) devant la Vieille Porte.
- Vieille Porte : aucune troupe verte ne la garde, mais elle est fermée (10 points). L'ordre des levées exclut l'escalade, et la lettre de la reine qui la permet n'arrive qu'au tour 12. Elles attendent devant la porte.
- Arbalétriers : leur volée de la minute 0 sur les Manteaux d'or (1) (horloge) tient. Elle était chargée contre la Seconde porte, et le nouvel objectif (le Guet du pied du mur) vaudra pour la prochaine volée, car ils rechargent un tour sur deux.
- Tirs : Archers (1) et (3) sur les arbalétriers (`--cible-abritee`) → 6 et 6, sans effet. Marins (`--tireur-en-hauteur`) sur Archers (3) → 11, −27. Moral (`--chef`) → 7, tenu. Levées (1) noires sur Archers (2) → 4, sans effet. Leur portée est de 60 m : je tiens qu'elles se sont avancées pour tirer, puis ont reculé.
- Sapeurs : ralliés (ébranlés au tour 8, calmes aux tours 9 et 10). Ils sont posés en ordre derrière le bélier, à 4660,2060, selon leur ordre de repos.
- Volants : leur commandant a écrit l'ordre « monter au Donjon » sur la lettre d'Otto arrivée ce tour. Il est sur place, donc l'ordre vaut tout de suite. L'horloge les a laissés au Crochet à la minute 28. Je fais la fin de la marche : crochet → cours, 26 minutes. Les Manteaux d'or (7) et (6) entrent dans les cours vers la minute 54 ; la milice (2), à qui il manque 3 minutes, est sous la voûte. Pas de combat. Les Noirs n'en ont qu'une rumeur, une colonne et ses torches entendues de la Tour du sud-est (retouche « vague »).
- HORLOGE FAUSSE : en rangeant la bataille « Donjon » au point de son ordre, l'horloge a posté la Garde Royale à la Seconde porte, la garde jurée tout près et la batterie (1) au même point. Je les ai remises en place : Maegor (23), escalier du boyau 30 et poterne 36, Tour côté barbacane.
- HORLOGE FAUSSE : la marche des Chasseurs de dragons vers le faubourg du Lion était restée inscrite (`en_marche`), car `poser` ne l'efface que si le secteur change. Je l'ai retirée à la main de la vérité.
- Barbiers (atout secret) : la Garde Royale, au repos dans Maegor, récupère ¼ de 9 pertes, soit +2, ce qui la porte à 23 (`soignee: true`). La garde jurée n'y a pas droit : elle est de garde, pas au repos.

## Tour 12 — résolution (neuvième heure de la nuit)

- Combat de la grande cour (horloge, minute 0, `donjon-rouge:ruelle`) : les Volants attaquent la garde, les Hommes d'armes (2), les arbalétriers et les marins. 4 manches, 0 cran, pas fini. Pertes : Verts −14, Noirs −6 (2 chacun pour la garde, les Hommes d'armes (2) et les marins). Je le garde tel quel. La trêve demandée par Otto n'est pas conclue : la réponse de la reine (pli-n-12-8) n'arrive qu'au tour 13.
- HORLOGE FAUSSE : les arbalétriers ont tiré deux tours de suite. Ils ont tiré au tour 11, et leur fiche comme leur ordre (« rechargent cette heure ») l'interdisent. Tir annulé : Manteaux d'or (1) +6, ce qui les remet à 204, morts −3 ; un carreau rendu.
- HORLOGE FAUSSE : les Manteaux d'or (1) ont tiré sur les marins de la courtine. Leur rôle dit « pas sur la courtine, seulement sur ce qui touche la porte ». Tir annulé : marins +26 (291, les 2 du combat restant perdus), morts −13, moral 7, en ordre ; une flèche rendue aux Manteaux d'or (1). Les dés de ces tirs ne sont pas rejoués : ils ne sont tout simplement pas comptés. Le tir des marins sur la Seconde porte (sans effet) reste dépensé.
- HORLOGE FAUSSE : pour la seconde fois, la bataille « Donjon » a été rangée au point de la Seconde porte, emportant la Garde Royale, la garde jurée et la batterie (1). Je les ai remises à Maegor, à l'escalier du boyau et à la poterne, et sur la Tour côté barbacane.
- HORLOGE FAUSSE : les Chasseurs de dragons, détachés de la bataille « Éclaireurs », ont de nouveau reçu sa marche vers le faubourg du Lion. J'ai retiré `en_marche` à la main.
- Vieille Porte (ordre des levées, valant tout de suite selon la règle du tour 11) : les éclaireurs reconnaissent le mur, vide, en un quart d'heure. Les levées font 130 m (environ 15 min), puis dressent leurs échelles en 30 min (règle du ch. 8). Les premiers hommes montent à la fin de l'heure. Le rempart et la porte seront à elles au tour 13, sans combat si personne ne vient. Pas de jet : aucun défenseur.
- Troubles au Donjon Rouge, désormais contre les Verts : la Milice urbaine (2) teste à −1 → 6, ratée de 3. Elle est ébranlée et recule des cours à la Herse.
- Barbiers (secret) : les Manteaux d'or (3), au repos dans les cours, récupèrent ¼ de 6 pertes, soit +1, ce qui les porte à 295 (`soignee`).
- Le vent tourne au sud-est (fin-de-tour) : je l'ai dit aux deux camps.

## Tour 13 — résolution (dixième heure de la nuit → aube du jour 2)

- Grande cour (horloge, minute 0) : le combat continue, 1 cran aux Verts. Pertes : Noirs −9, Verts −8. Je le garde tel quel.
- Arbalétriers (minute 0) sur les Manteaux d'or (1) → 9, −12 : je le garde. C'était la volée chargée, et la cible fixée au tour 11 est tenue jusqu'au tir. Même règle qu'au tour 11 : une volée déjà chargée part sur l'ancienne cible.
- HORLOGE FAUSSE : les marins de la Tour du sud-est ont tiré sur la Seconde porte, à 107 m pour une portée de 80. Tir annulé : Manteaux d'or (1) +12, ce qui les remet à 192 ; un trait rendu.
- HORLOGE FAUSSE : les Manteaux d'or (1) ont tiré sur les arbalétriers, contre leur rôle (« seulement sur qui touche la porte »). Tir annulé : arbalétriers +6, ce qui les remet à 186 ; une flèche rendue.
- HORLOGE FAUSSE (troisième fois) : la Garde Royale, la garde jurée et la batterie (1) ont été posées à la Seconde porte. Je les ai repostées. Les chasseurs de dragons ont de nouveau reçu `en_marche` : retiré.
- Fumée-des-Mers (minute 16) : la batterie (1) tire sans effet, et une troupe teste (la milice, qualité 1). La clause des Volants (« sous les voûtes ») joue après la passe, sans autre effet : le combat de l'heure était déjà joué.
- Archers (1) sur les arbalétriers → 4, sans effet. Marins du parapet sur les Archers (1) (ils répondent à qui tire) → 9, −16. Une seule compagnie a tiré : les rôles disent « à tour de rôle, une compagnie à la fois ».
- Mysaria : l'ordre arrive vers la minute 17. L'Escalier du boyau est gardé par la garde jurée (30) depuis le tour 6. La condition « gardé : se retirer » joue, comme au tour 8. Pas de jet.
- Vieille Porte : sans défenseur, les levées montent par les échelles dressées au tour 12, descendent et ouvrent. Porte `ouverte`, `tenu_par: noirs`. Les Levées (2) sont posées dans `porte-vieille`. Pas de jet : personne ne s'y oppose.
- Réorganisations de la reine : les chevaliers sont rattachés à la Gadoue. Pour les Hommes d'armes (3), il a fallu d'abord passer le chef de la colonne de Fer aux Levées (1) (`batailles.mjs chef`), car il marchait avec eux.
- Barbiers (secret) : les servants de la batterie (2), au repos dans les cours, récupèrent ¼ de 4 pertes, soit +1, ce qui les porte à 9.
- Aube du jour 2 (fin-de-tour) : ost du roi à 4,5–5 jours, recopié dans les deux comptes rendus. Émeute contre les Noirs au Donjon Rouge (colère 6) : `emeute_auto` est éteint, et `peuple.mjs emeutes` n'a pas pu être lancé (approbation refusée par l'environnement). **La foule (500, qualité 1, moral 6, mêlée 1) se lève à l'aube. Elle sera posée et menée au contact au tour 14, contre la troupe noire la plus proche, la garde au pied du Pont-levis de Maegor ou les Hommes d'armes (2) dans la grande cour.**

## Tour 14 — résolution (première heure du jour 2)

- Questions. Les arbalétriers ont tiré au tour 13 : ils rechargent et ne tirent pas. La garde fait la sommation de l'aube au pied du pont de Maegor ; la Garde Royale ne répond pas (son ordre l'interdit sans écrit d'Otto), et je l'ai marquée `--sommee`. Fumée-des-Mers intimide le marché sans test (aucune troupe de qualité 1). La clause « sous les toits » des archers et des Guets joue après la passe, sans effet.
- HORLOGE FAUSSE : les marins ont tiré sur la Seconde porte, à plus de 100 m pour une portée de 80 (sans effet, un trait rendu). Les Manteaux d'or (1) ont tiré sur eux contre leur rôle : marins +9, ce qui les remet à 287 ; une flèche rendue. L'ordre des marins sur les Manteaux d'or (6) n'est pas exécuté : la grande cour est hors de leur portée de 80 m, et les Manteaux d'or (6) décrochent vers la Seconde porte.
- HORLOGE FAUSSE : l'ordre « Tenir » de la colonne de la Gadoue (point : la grande cour) a mis en marche vers le château les Hommes d'armes (1) et (3), le train et les chevaliers. Le but de leur capitaine dit pourtant « les renforts ne partent pas encore », et la lettre de la reine n'est pas un ordre aux troupes. J'ai retiré les quatre `en_marche` à la main.
- HORLOGE FAUSSE (quatrième fois) : les chasseurs de dragons ont encore reçu une marche ; retirée. La bataille « Donjon » a de nouveau été repostée.
- Les Volants rompent la mêlée sur la lettre d'Otto (trêve) : `--terrain-lache "donjon-rouge:ruelle"`.
- **Émeute (hors moteur, `emeute_auto` éteint)** : j'ai posé à la main un pion `foule-donjon-rouge` (500, qualité 1, moral 6, mêlée 1, camp peuple), sur le modèle de `peuple.mjs`. Les Noirs sont tous derrière les murs du château : la foule doit d'abord passer la barbacane et la Herse tenues par les Verts. Jet 2d6, 8+ la milice de la ville la laisse passer → 9. Elle attaque les Hommes d'armes (2) dans la grande cour : rapport 0,25, échec d'office, foule −56 et Hommes d'armes (2) −6. Moral 7, ratée de 1 : ébranlée, elle reflue aux cours. **L'outil de combat avait écrit la colère du quartier « contre les peuple » : remise à la main contre les Noirs.**
- Vhagar (corbeau du tour 9, fin-de-tour) : posé au tour 14, en vol au-dessus de la porte du Lion, pour être en jeu au tour 15. Les deux camps le voient.

## Tour 15 — résolution (deuxième heure du jour 2)

- Arrêt de la minute 0 : les cogues font voile vers l'embouchure (`naviguer`, vent debout, 1 746 m, arrivée en fin d'heure). Elles rejoignent la flotte amie : aucune rencontre ennemie.
- HORLOGE FAUSSE : passe d'intimidation de Caraxès sur la grande cour à la minute 0. Daemon, qui le monte, l'a suspendue tant que Vhagar est en l'air. L'ordre de la reine, arrivé ce tour, porte la même condition (« si un dragon vert s'élève, remonter »). Passe annulée : le moral de la foule (4 → 5) et de la milice (2) est rétabli ; tir de la batterie sans effet.
- HORLOGE FAUSSE : les arbalétriers ont tiré sur les Manteaux d'or (1). Leur ordre visait le Guet du pied du mur, à 250 m pour une portée de 150 m : il n'y a donc pas de tir. Manteaux d'or (1) +12, ce qui les remet à 192, et la volée reste chargée. Le tir des Manteaux d'or (1) sur les arbalétriers, contraire à leur rôle, est annulé (sans effet, une flèche rendue).
- Combat du marché aux poissons (horloge, minute 14, `marche-poissons:artere`) : les chevaliers chargent ; 3 manches, Noirs −28, Verts −22, pas fini. Je le garde. **L'horloge n'a pas joué les Hommes d'armes (3)**, que leur rôle met pourtant en tête. Je les ai engagés à la minute 16 contre le Guet (5) (`combat --passage artere`) → 6 au dé (−1 Guet dans ses rues), effet B : Hommes d'armes (3) −58, Guet (5) −35, bloqués.
- **Trêve** : Otto la tient pour conclue jusqu'à midi ; la reine la tient pour rompue depuis le tour 13. Les Verts attaqués au marché se défendent : leurs ordres le prévoient (« la trêve est rompue de son fait »). Je n'ai fait aucun jet pour la parole donnée : il n'y a eu ni pli trahi ni messager retenu.
- Les marins descendent dans la grande cour (ordre de leur capitaine, valant tout de suite). La Tour du sud-est et ses scorpions pris restent sans servants.
- Vhagar se pose à la porte du Lion (ordre d'Otto à la voix). La Vieille Porte est refermée et barrée par les Levées (2) (`etat fermee`, `tenu_par noirs`).
- HORLOGE FAUSSE (cinquième fois) : la marche des chasseurs de dragons, retirée. La bataille « Donjon » a de nouveau été repostée.
- Mysaria (ordre de reconnaissance) : `reconnait` marche-poissons.

## Tour 16 — résolution (troisième heure du jour 2)

- Arrêt de la minute 0 (Vhagar chasse Caraxès au-dessus de la Fosse, hors livret) : Caraxès part au même instant vers le port, sur l'ordre de la reine. Jet 2d6−1 (Caraxès plus vif et déjà en route), 10+ = interception → 4 : pas de duel. **Règle : un dragon qui en chasse un autre déjà en partance ne le rattrape que sur 10+ (2d6, ±1 selon la vivacité et l'avance).** Vhagar tient la Fosse, Caraxès rejoint le port.
- Combat du marché (horloge, minute 0, `marche-poissons:rue`) : contre-attaque verte, Verts −29, Noirs −15. Je le garde. Les Hommes d'armes (3) et les chevaliers sont DÉTACHÉS de la colonne de la Gadoue (pas dans le secteur du chef) : ils n'ont pas reçu l'ordre de repli de leur capitaine et gardent leur ordre d'attaque.
- HORLOGE FAUSSE : les arbalétriers ont tiré sur les Manteaux d'or (1) au lieu du Guet (5) de leur ordre, et les Manteaux d'or (1) ont répondu contre leur rôle. Les deux tirs, sans effet, sont annulés et le trait rendu. Les arbalétriers tirent sur le Guet (5) à 107 m (`--tireur-en-hauteur --exposes 111`, les rangs arrière hors mêlée) → 15, −10. Moral 8 : ébranlé. L'arrêt de la bataille « Dragons » (« une troupe ébranlée : toute la bataille se replie aux Fours-Bas ») joue. Le marché reste aux Noirs, et `--terrain-lache "marche-poissons:rue"`.
- Note : l'outil `tir` n'a pas appliqué la capacité des arbalétriers (« ignorent 2 points de protection »). Sans conséquence ici (le tir a donné 9 %, le plus haut palier).
- HORLOGE FAUSSE (sixième fois) : la marche des chasseurs de dragons, retirée. La bataille « Donjon » a été repostée.
- Barbiers (secret) : Manteaux d'or (7), +1, ce qui les porte à 294.
- La foule reste ébranlée dans les cours : elle n'attaque pas.

## Tour 17 — résolution (quatrième heure du jour 2)

- Arbalétriers (question) : rien à portée (Fours-Bas à 325 m) : ils gardent leur volée.
- Foule : ébranlée au tour 14, au calme aux tours 15 et 16, elle se rallie (règle du ralliement) et attaque de nouveau les Hommes d'armes (2), par le chemin ouvert au tour 14 (jet du tour 14). Échec d'office (rapport 0,25) : foule −56 (388), Hommes d'armes (2) −6. Moral 5 −2 → raté : ébranlée. La colère, que l'outil avait retournée « contre les peuple », est remise contre les Noirs.
- Mysaria : l'Escalier du boyau est gardé (garde jurée 30), comme aux tours 8 et 13. Condition « gardé : ressortir » → rentrent à l'entrepôt. Le détachement de 50 hommes d'armes n'existe que dans la lettre de la reine au commandant (message, non appliqué) : il ne part pas.
- Archers (1) noirs : leur point visé était dans la baie, sans chemin. Je les ai posés à 4700,2260, hors de portée, selon le but de leur ordre.
- HORLOGE FAUSSE : l'ordre de bataille « Tenir » de la Gadoue (point : le marché) a mis en marche les Hommes d'armes (1) et le train, alors que leur rôle les garde à la porte. J'ai retiré les deux `en_marche`. Pour la septième fois, les chasseurs de dragons : retiré aussi.
- Vhagar : l'ordre d'Otto (intimidation au marché) n'arrive qu'au tour 18. Son ordre du tour 16 est accompli : Caraxès est chassé de la Fosse. Il tient donc au-dessus de la Fosse.
- Barbiers : aucune troupe verte n'y a droit ce tour (pas de troupe ayant des pertes au repos hors de vue).

## Tour 18 — résolution (cinquième heure du jour 2)

- Vhagar (horloge, minute 0) intimide le marché aux poissons, sans test (aucune troupe de qualité 1). Je l'ai remonté au-dessus de la porte du Lion, selon sa condition. Les conditions noires jouent : les chevaliers rentrent à la porte de la Gadoue, les Hommes d'armes (3) se collent aux murs puis reviennent. Syrax décolle bas sur l'eau (condition « Vhagar vient vers la Gadoue », passage à 200 m) et revient se poser une fois Vhagar reparti.
- Grande cour (horloge) : tirs de la garde, des arbalétriers et des marins sur les Manteaux d'or (7) (−26 aux arbalétriers, ébranlés), puis mêlée (`donjon-rouge:ruelle`, 4 manches, Verts −12, Noirs −11, 0 cran). Je la garde. Note : les Manteaux d'or (7), ébranlés par le tir de la même minute, n'auraient pas dû compter comme attaquants. L'effet est faible et le combat n'est pas tranché, donc je ne corrige pas.
- Coup du boyau (question de l'horloge, ordre du capitaine) : le détachement de 50 hommes trouve l'Escalier du boyau gardé. Sa condition le fait ressortir sans combat. Pas de jet.
- HORLOGE FAUSSE : le train de la Gadoue a été mis en marche vers le marché (point « Tenir » de la bataille), contre la lettre de la reine et son rôle à la porte. Je l'ai reposé à la porte. Pour la huitième fois, les chasseurs de dragons : marche retirée.
- **La colère du Donjon Rouge, retournée « contre les verts » par l'outil après la charge du Guet, est remise contre les Noirs.** **Règle : l'outil ne garde qu'une colère par quartier et l'attribue au dernier attaquant d'un combat de rue. Je la remets au camp que la foule combat, tant que rien d'autre ne retourne le quartier.**
- La réorganisation des sapeurs (rattachés à la Gadoue) attend leur arrivée à la porte de la Gadoue.

## Tour 19 — résolution (sixième heure du jour 2)

- HORLOGE FAUSSE : les arbalétriers ont tiré deux tours de suite (ils avaient tiré au tour 18). Volée annulée : Manteaux d'or (1) +12, ce qui les remet à 192 ; un carreau rendu. Le tir des marins (sur la Seconde porte, hors portée) et celui des Manteaux d'or (1) (contre leur rôle), sans effet tous deux, sont annulés et le trait rendu.
- Grande cour (horloge) : les Manteaux d'or (6) attaquent, ébranlés après 1 manche (Verts −9, Noirs −15). Leur arrêt (« s'ils flanchent, se reformer à la Seconde porte ») joue. `--terrain-lache "donjon-rouge:ruelle"`.
- Caraxès : l'ordre de la reine (passe sur la grande cour) arrive, mais sa condition (« pas si le grand dragon vert est en l'air à moins d'une lieue ») joue : Vhagar est à 2,5 km. Pas de passe.
- Éclaireurs verts au port : seuls (les chasseurs, détachés, ne reçoivent l'ordre du capitaine que par messager). Leur arrêt joue (porte de la Gadoue tenue en force) : ils s'arrêtent à couvert aux hangars.
- Chevaliers : l'horloge les a laissés « en marche ». Arrivés à la minute 57 (ordre à mi-tour + 27 min), je les ai posés sur la place.
- La colère du Donjon Rouge, de nouveau mise « contre les verts » par le combat, est remise contre les Noirs (règle du tour 18). La foule, ébranlée depuis le tour 17, se ralliera au tour 20.

## Tour 20 — résolution (septième heure du jour 2, midi)

- Arrêt de la minute 58 : la Milice urbaine (1) passe à 250 m de Syrax sans la chercher. Pas d'approche discrète (règle du tour 9).
- Questions. Les arbalétriers n'ont personne à portée : ils gardent leur volée. La bataille des archers verts est à plus de 180 m des Noirs : elle ne tire pas. Otto marche vers la Fosse (lecture : `marcher`).
- Foule : ralliée (calme aux tours 18 et 19), elle attaque une troisième fois les Hommes d'armes (2). Échec d'office : foule −56 (332), Hommes d'armes (2) −6. Moral 11 : en déroute, elle sort par la barbacane. La colère, que l'outil avait remise « contre les peuple », est remise contre les Noirs. La foule se dispersera à l'aube.
- HORLOGE FAUSSE : l'ordre de bataille « Tenir » de la colonne de Fer a ramené les sapeurs du quai royal au faubourg de Rosby. Leur rôle et leur ordre du tour 19 les envoient à la Gadoue (1 523 m, 61 min). Je les ai posés à la porte de la Gadoue en fin d'heure et rattachés à la colonne de la Gadoue (réorganisation de la reine du tour 18).
- Milice urbaine (1) : arrivée aux Fours-Bas (le pied de la courtine est tenu par l'ennemi : condition « ne pas l'engager »). Les troubles du marché sont contre les Verts : test à −1 → 11, ébranlée.
- Otto : posé à mi-chemin, au quartier des Guildes. **`poser` a effacé sa marche : au tour 21, sa marche vers la Fosse est à reprendre à la main s'il ne reçoit pas d'autre ordre.**
- Caraxès : Vhagar est encore en l'air, donc pas de passe (condition de Daemon).

## Tour 21 — résolution (huitième heure du jour 2)

- Tirs de l'horloge, des Fours-Bas sur les Hommes d'armes (3) : −39 (292), sans test. Je les garde.
- Volants : leur « se porter » au point de la grande cour, que l'ennemi tient, est une charge (rôles et arrêt l'écrivent). Je la résous. Les Manteaux d'or (7), ébranlés au tour 18, ont eu deux heures au calme : ils sont ralliés (règle du tour 17). Les Manteaux d'or (6), ébranlés au tour 19, peuvent attaquer : le livret ne l'interdit qu'au tour qui suit.
- Question des arbalétriers : une troupe ennemie se découvre bien (la charge débouche dans la grande cour, à 100 m). Ils lâchent leur volée sur les Manteaux d'or (7), 150 hommes exposés : 10, −9, gêne. Leur volée était chargée depuis le tour 18.
- Combat de la Seconde porte (passage porte, lieu « grande cour ») : 6, B. Verts −24, Noirs −12. L'outil a compté −2 « défenseur dans une porte ». **Règle : déboucher d'un goulet dans une cour tenue vaut un assaut de porte.** Arrêt des Volants non atteint : ils restent au contact.
- HORLOGE FAUSSE : l'horloge a mené les 400 Hommes d'armes (1) par le Crochet. Leur rôle en laisse environ 200 à la Gadoue, et l'autre moitié passe par le marché et l'Escalier de la courtine sud, avec les sapeurs. J'ai posté 200 au pied du pont et 200 à la Gadoue. Ils arrivent en fin d'heure avec les sapeurs. La relève de la garde est faite en fin d'heure ; la garde partira à l'heure qui vient.
- Sapeurs : arrêtés au marché par l'horloge (« saper », verbe inconnu). Il leur restait 19 minutes pour l'escalier : je les ai posés au pied du pont. **La sape commence au tour 22** et compte trois heures.
- Chasseurs (question : porte du Lion fermée) : leur route est hors les murs, ils n'ont pas à passer la porte. Je les ai posés sur la berge, aux baraques du gué, environ 2,3 km faits dans l'heure, et j'ai remis leur marche vers le quai d'amont.
- Otto : il reprend sa marche et arrive à la Fosse aux Dragons.
- Troubles au marché (contre les Verts) : la Milice urbaine (1) teste à −1 (9, raté) ; elle est ébranlée et recule à la fourche des Meuniers. L'émeute du Donjon Rouge est la foule déjà levée, en déroute, qui se disperse à l'aube : je n'en pose pas de seconde.
- Barbiers : la Milice urbaine (2), au repos à la Herse, hors de vue, récupère 1 homme (395) ; je note `soignee`.

## Tour 22 — résolution (neuvième heure du jour 2)

- Arrêt de la minute 0 (sapeurs, « saper ») : **le Pont-levis de Maegor est une porte de 10 points, inscrite dans `portes` de la vérité. Sape à la main : 1d3+1 par heure, brèche à la troisième heure.** 1d3+1 = 2 → 8 points, 1 heure sur 3. La brèche viendra au tour 24 si la sape n'est pas interrompue.
- Caraxès : l'ordre de la reine (passe sans flamme), arrivé à la minute 16, prime sur la réserve de Daemon. Sa condition ne l'arrête pas : le Guet tient toujours la Seconde porte au contact, la cour n'est pas « calme ». La batterie (1) tire d'abord : 9, une blessure. Intimidation : la Milice urbaine (2), sous la voûte de la Herse (abri, +1 MJ), fait 10 → déroute. Elle sort par la barbacane vers la rue de Fer. Ses voisins, de meilleure qualité, ne testent pas.
- Arbalétriers (question) : ils ont tiré au tour 21, donc ils rechargent (un tour sur deux), comme le dit aussi leur ordre.
- Grande cour : aucun des deux camps n'attaque (les Volants tiennent, les Noirs tiennent). Pas de combat.
- HORLOGE FAUSSE : le train de la Gadoue a été mis en marche vers la grande cour, pour la troisième fois contre son rôle. Je l'ai reposé à la porte. L'horloge avait aussi posté la garde jurée et la milice (2) à la Seconde porte, contre leur rôle : je les ai remises au boyau, à la poterne et à la Herse.
- En déroute (coupe-jarrets, Manteaux d'or (3), batterie (2)) : aucun chef nommé au contact, donc pas de ralliement (livret, ch. 10).
- Barbiers : la garde jurée, au repos hors de vue, récupère 8 hommes (¼ de 34) : 74.

## Tour 23 — résolution (dixième heure du jour 2)

- Arrêts de la minute 41 : les Manteaux d'or (2) passent à 250 m de Syrax sans la chercher, donc pas d'approche discrète (règle du tour 20). Le « chemin de ronde de la Tour du sud-est » est la trace d'un combat ancien : rien à résoudre.
- Caraxès (horloge, minute 0, intimidation du port) : aucun test. Chasseurs et éclaireurs sont découverts : leur arrêt les replie par la berge aux baraques du gué.
- Fumée-des-Mers : sa condition joue (Vhagar en l'air à 2,4 km du château, moins d'une lieue). Pas de passe.
- Arbalétriers et marins (question) : rien ne menace la cour ni la sape. Ils gardent leurs traits, comme le dit leur ordre.
- Éclaireurs noirs devant la Vieille Porte : c'est une porte amie, on la leur ouvre.
- Manteaux d'or (2) : leur condition (« ennemi sur le chemin : s'arrêter à couvert ») joue à la lisière du marché.
- Sape du pont de Maegor, deuxième heure : 1d3+1 = 4, il reste 4 points (2 heures sur 3).
- Mysaria : le boyau et la poterne sont gardés, personne ne sort. Son homme le dit à la reine.
- HORLOGE FAUSSE : le train de la Gadoue est reparti vers la grande cour (quatrième fois). Je l'ai reposé.
- Barbiers : les Manteaux d'or (6), au repos à la Herse, récupèrent 15 hommes (¼ de 62) : 253.

## Tour 24 — résolution (onzième heure du jour 2)

- Arrêt de la minute 0 (Tour du sud-est) : trace ancienne, rien à résoudre. Otto (lecture `marcher`) est posé aux casernes.
- Approche discrète (hors livret) de Syrax, à la place des Entrepôts, par les chasseurs : ils cherchent bien un dragon posé. Modificateurs : +2 discrets, +1 à couvert, −2 gardé (Hommes d'armes (1) de la porte), −1 la reine auprès, soit 0. Résultat **4 : surpris de près**. −10 % (6, dont 3 morts : 54). Syrax s'envole, la reine en selle, selon sa condition (« chasseurs à moins de 300 m »). L'arrêt des chasseurs joue : repli aux baraques du gué avec les éclaireurs.
- Arbalétriers et marins (question) : rien ne paraît aux créneaux de Maegor, ni dans la cour. Ils gardent leurs traits.
- **Sape du Pont-levis de Maegor, troisième heure sans interruption : brèche ouverte à la fin de l'heure** (règle du tour 22). La porte est notée « enfoncée », connue des deux camps. Personne n'entre : la lettre de la reine (attendre son signal) ne sera lue qu'au tour 25, et les ordres en cours (« brèche faite : on la tient ») l'interdisent.
- HORLOGE FAUSSE : le train de la Gadoue est reparti vers la grande cour (cinquième fois). Les éclaireurs noirs rentraient par la Vieille Porte, contre leur rôle (« dehors »). J'ai corrigé les deux.
- Barbiers : aucune troupe n'y a droit ce tour (pas de troupe blessée au repos et hors de vue qui n'ait déjà été soignée).

## Tour 25 — résolution (douzième heure du jour 2)

- HORLOGE FAUSSE : Vhagar (ordre d'Otto « brûler un point… détruire les troupes ennemies ») a brûlé le secteur sans toucher les troupes. Je garde le feu du faubourg (niveau 2) comme effet de la passe, et je résous la flamme sur sa cible, les Levées (1), à découvert : −77 (20 %), moral −2 → 12, déroute. L'endurance comptée deux fois est rendue (3/4). Les Archers (1), de qualité supérieure, ne testent pas (contagion). Les deux sortent du faubourg en feu vers le quai royal.
- **Signal de la reine : je le tiens pour donné** à la minute 0. Ses ordres de ce tour le supposent (Syrax « visible pendant que le signal est donné », Caraxès « pendant que la colonne entre par la brèche »), et elle l'avait réglé au tour 24 avec la garnison de la Gadoue. L'ordre de bataille de Daemon (« Saisir une personne, au signal ») part donc.
- Entrée de Maegor (passage porte, la brèche) : 200 Hommes d'armes (1) contre la Garde Royale, 23 hommes ébranlés. 6, P : Garde −6 (17), Noirs −12. **L'outil n'a pas donné le cran de plus qu'un défenseur ébranlé cède (livret, ch. 7) : je l'ajoute, 3 crans.** La Garde Royale est chassée de l'entrée (moral 4, elle tient) et se replie dans les appartements. Les personnes ne sont pas prises : leur garde n'est ni défaite ni rendue. Elles ne fuient pas : aucun ordre de fuite (ch. 14).
- Garde de maison : sa fatigue l'empêche d'attaquer. Elle suit à la tête du pont. Manteaux d'or (7) : leur patrouille trouve la cour tenue et rentre (leur condition). Caraxès : la cour est sous la batterie (170 m), donc pas de passe (sa condition).
- HORLOGE FAUSSE : le train (sixième fois) et les éclaireurs noirs (deuxième fois) sont remis à leur place.

## Tour 26 — résolution (treizième heure du jour 2)

- Arrêts de la minute 0 : la Tour du sud-est est une trace ancienne. Caraxès : l'ordre de la reine (couvrir le quai royal, donné à la voix) prime sur celui de Daemon.
- Contre-attaque de la Garde jurée (horloge : tirs, puis mêlée `donjon-rouge:ruelle`, 4 manches, pas finie) : je la garde. Garde jurée 59, Noirs −12. Les Manteaux d'or (1) et la Garde Royale, ébranlés, n'attaquent pas.
- « Saisir une personne » (Daemon, au signal donné au tour 25) : les Hommes d'armes (1) poussent aux appartements de Maegor (passage porte) contre la Garde Royale, 17 ébranlés. 7, P+ : Garde −5 (12), Noirs −10. Avec le cran de l'ébranlé, 3 crans : elle est chassée. Moral −2 : 8, ébranlée. Elle s'enferme avec la famille royale dans la dernière chambre. **Règle : une garde chassée qui garde ses personnes avec elle n'est ni défaite ni rendue, donc rien n'est pris (ch. 14).** L'arrêt des Noirs (« si la Garde menace d'entraîner les royaux dans le combat, on cerne ») joue : ils cernent la chambre.
- Manteaux d'or (2) : entrés par l'Escalier du boyau (ordre de leur capitaine). Mysaria les voit passer.
- Fumée-des-Mers : l'ordre de la reine ne part pas (pas de chemin) ; il reste au-dessus de la flotte de lui-même.
- HORLOGE FAUSSE : train (septième fois), éclaireurs noirs (troisième fois). La colère du Donjon Rouge, retournée par l'outil, est remise contre les Noirs (règle du tour 18).

## Tour 27 — résolution (quatorzième heure du jour 2)

- Arrêt de la minute 26 : les Manteaux d'or (2) attaquent de l'intérieur (Salle du Trône), donc pas de rempart. Combat de flanc à la tête du pont : 9, P, 1 cran. Verts −19, garde −12, sapeurs −7. Sapeurs : 7, déroute. Garde de maison : tient. L'horloge a aussi compté une mêlée dans la cour à la minute 26 (`donjon-rouge:ruelle`, Garde jurée contre Hommes d'armes (2)). Je la garde : elle est distincte.
- HORLOGE FAUSSE : la garde de maison a tiré sur les Hommes d'armes (2), ses alliés (−10). C'est annulé : 311, 5 morts rendus. Les arbalétriers et les marins avaient aussi « tiré » sur eux, sans effet.
- Maegor : quartier offert à la Garde Royale (moral --reddition, sans retraite : 4, elle tient). La porte de la chambre est forcée (passage porte) : −1, B. Noirs −19, Garde −1 (11). La chambre reste cernée, les personnes ne sont pas prises.
- Syrax : sa condition (« hors de portée des scorpions ») la place au-dessus du marché, pas au-dessus de la courtine, qui est à 230 m de la batterie (1).
- HORLOGE FAUSSE : les Archers (1) sont partis seuls à la Gadoue alors que leur rôle les met en arrière-garde des levées, qui sont en déroute et ne bougent pas. Je les ai remis au quai royal. Éclaireurs noirs : marche retirée (quatrième fois).
- Levées (1) : pas de ralliement, Vhagar est en vue (ch. 10, « hors de vue de l'ennemi »).

## Tour 28 — résolution (première heure de la nuit, jour 2)

- Arrêts : la Tour du sud-est est une trace ancienne. Les Hommes d'armes (3) ne montent pas du dehors (rôle : tenir le pied de la courtine, pas d'échelles).
- HORLOGE FAUSSE : le pion des Hommes d'armes (1) était au point 3632,1243 (dans les cours, déplacé par le calcul des vues). L'horloge l'y a fait tirer par les Manteaux d'or (6) (21), par ses propres arbalétriers (30) et par ses marins (9). Les 60 pertes sont annulées (349). J'ai remis le pion dans Maegor (poste principal 179). L'état ébranlé est gardé : il vient aussi d'une mêlée.
- HORLOGE FAUSSE : les Hommes d'armes (3), en déroute, marchaient vers le Crochet pour gagner le pont. Je les ai posés en fuite vers la Gadoue. Éclaireurs noirs : marche retirée (cinquième fois).
- Combats de l'horloge gardés : tête du pont (Manteaux d'or (2) contre garde de maison, deux fois, pas tranchés) et marché (Dragons contre chevaliers, deux fois, pas tranchés). Les Noirs, tous à fatigue 5, n'attaquent pas : la contre-attaque de Daemon ne part pas. Chevaliers par le Boyau : leur condition joue (les Fours-Bas sortent), ils ne partent pas.
- Marché aux poissons : colère 6 contre les Verts. La foule se lèvera à l'aube (règle de l'émeute à l'aube).

## Tour 29 — résolution (deuxième heure de la nuit, jour 2)

- Dragons (horloge, minute 0) : Caraxès (ordre de la reine, arrivé ce tour) intimide le Donjon Rouge et Syrax le marché ; aucun test. L'intimidation de Syrax retourne la colère du marché contre les Noirs : je la garde, c'est l'effet écrit de l'outil.
- Combat de la tête du pont (horloge, `ruelle`, passage pris) : les Noirs prennent la tête du pont (Noirs −13, Verts −19). **HORLOGE FAUSSE** : le combat a sorti du château neuf troupes des deux camps (Garde Royale, Manteaux d'or (2) et (7) et Garde jurée vers le quartier de la Mer ; Hommes d'armes (1), garde, Hommes d'armes (2), arbalétriers et marins vers le Crochet). Annulé. Chacun est remis à son poste selon sa condition : le Guet (2), rejeté, tient les Portes de la salle du Trône ; la Garde jurée se retire sur la Seconde porte. Les Hommes d'armes (2), en déroute, fuient au pied de la courtine sud.
- HORLOGE FAUSSE : tir des arbalétriers noirs sur leur propre garde de maison (−7, annulé : 117). Les autres tirs « amis » sont sans effet.
- La bataille des Dragons entre par la Poterne de l'ouest (amie et ouverte) : posée dans les cours. La Milice urbaine (1), ébranlée, s'arrête (sa condition) ; sa marche, qui passait par la Gadoue, est retirée. Éclaireurs noirs : marche retirée (sixième fois).
- Chevaliers : 50 à pied passent par le Boyau dans Maegor (ordre de Daemon ; les Fours-Bas ne sont pas sortis sur le marché).

## Tour 30 — résolution (troisième heure de la nuit, jour 2)

- **Fuite du roi** (ordre d'Otto à Larys, arrivé par cavalier à la minute 24 ; lecture laissée au jugement) : test du chapitre 14. +3 Larys, −2 dragon noir en patrouille (Syrax au-dessus du marché, Caraxès), −2 roi alité, −1 enfants, +1 Garde Royale ; « Donjon cerné » non compté, car les Verts tiennent les cours et la poterne. **Le dé est parti par erreur lors d'un `--essai`** (l'outil jette quand même) : 8. Je le garde, il ne se rejoue pas. « Cachés en ville » : les six personnes sont posées cachées aux casernes, auprès d'Otto (`statut`, `cache`, nouveau test possible dans deux tours). La Garde Royale les suit, ses postes au château sont retirés. **Règle : pour une fuite qui ne vise qu'un lieu de la ville, 6+ l'y amène caché ; 9+ la ferait sortir de la ville.**
- Les Noirs cernent la chambre sans la forcer (ordre de Daemon : tenir ; la lettre de la reine n'est qu'un message) : ils n'ont rien vu.
- Manteaux d'or (2) : fixation à la tête du pont (horloge), pas tranchée, −39.
- Chevaliers : 50 de plus par le Boyau, 100 dans Maegor au total (Boyau non découvert).
- La colère du Donjon Rouge, retournée par l'outil, est remise contre les Noirs. Éclaireurs noirs : marche retirée.

## Tour 31 — résolution (quatrième heure de la nuit, jour 2)

- Chambre royale : les Noirs la forcent au bélier (ordre de Daemon, sans résistance). Elle est vide. Ils fouillent Maegor sans trouver le passage (pas de jet, rien dans l'ordre ne cherche un passage). Le capitaine sait que le roi n'est plus dans Maegor, mais pas où il est (écrit dans la posture des Hommes d'armes (1)). La garde, les arbalétriers et les marins restent à leurs postes.
- Fuite vers Visenya (ordres d'Otto à la voix) : le roi, Helaena, les enfants et Larys sont au vieux septuaire avec la Garde Royale ; Otto et Alicent sont au sommet de Visenya. Ils n'ont pas eu de rencontre, donc pas de jet ; « cachés en ville » est maintenu. La Garde Royale « à crochet » était déjà au point du groupe (3195,1340), elle part avec lui.
- Trésor : la condition de Tyland joue (la place des Officiers, au marché, est sous les yeux des Noirs). Le trésor reste dans les caves, avec Tyland.
- La clause des Dragons et des Volants contre Caraxès : à couvert sur place, sans repli. La suite « Portes du Trône cèdent » ne part pas. Milice (1) : sa condition la retient, des dragons sont en vol. Éclaireurs et chasseurs verts : leur ordre du port ne part pas, le ciel n'étant pas vide.
- HORLOGE FAUSSE : Archers (2) et Levées vertes, sans ordre qui les vise (l'ordre 5 des capitaines ne vise que la Milice (1)), quittaient la porte de Fer vers le marché aux poissons. Je les ai remis en garnison à la porte de Fer, marche retirée.
- HORLOGE FAUSSE : éclaireurs noirs, marche vers la Vieille Porte retirée (septième fois).
- HORLOGE FAUSSE : postes des Hommes d'armes (1) réécrits en pont-maegor 346. Je les ai remis à maegor 164 et gadoue 150 (314).
- La fin de tour demande une émeute au Donjon Rouge contre les Noirs : je la reporte à l'aube (règle de l'émeute à l'aube).

## Tour 32 — résolution (cinquième heure de la nuit, jour 2)

- HORLOGE FAUSSE : l'ordre « Tenir » de Daemon vise le point 3456,1147, qui est Maegor, mais l'horloge l'a lu comme le marché aux poissons. Elle y a fait passer les Hommes d'armes (1), la garde, les arbalétriers et les marins (et le secteur des chevaliers). Je les ai remis au donjon-rouge, à leurs postes : Maegor 164 et Gadoue 150, pont 117 et 260, courtine sud 172, chevaliers Maegor 134.
- HORLOGE FAUSSE : éclaireurs noirs, marche vers la Vieille Porte retirée (huitième fois).
- **Réseau qui cherche une trace (hors livret, règle réutilisable)** : 2d6, avec +2 si la fuite a traversé les rues écoutées, +1 pour une litière, −2 pour la nuit et les petits groupes sans torches, −1 par heure écoulée. Sur 10+, la direction et le quartier de destination ; sur 7-9, la direction seulement ; sur 6 ou moins, rien. Mysaria : mod 0, dé 11. Elle apprend « vers l'ouest par la rue de l'Acier, vers Visenya », sans le lieu exact, et le rapporte à la reine dans l'heure.
- **Fouille d'un lieu pour un passage dérobé (hors livret, règle réutilisable)** : 2d6, +1 pour une fouille ordonnée et systématique. Sur 9+, l'entrée est trouvée ; sur 7-8, des traces et un témoin ; sur 6 ou moins, rien. Maegor : dé 10+1 = 11, l'entrée est trouvée. J'ai ajouté le lieu `passage-maegor` au plan, connu des deux camps, et dans `chateau-noirs.json`. Les Noirs ne s'y engagent pas ce tour.
- Tirs des Dragons (rôle : une volée par heure sur la tête du pont) : marins −7, moral tenu ; garde, sans effet. Larys : il reconnaît les portes, rien de noir à l'ouest. Éclaireurs et chasseurs verts : la porte du Roi, amie, s'ouvre ; je les ai posés à Visenya. Hommes d'armes (2) et (3) en déroute : je les ai posés à la place des Entrepôts (ordres de Daemon). La Batterie de scorpions (3) reste sur sa tour dans le faubourg royal en feu : −1. Émeute du Donjon Rouge reportée à l'aube.

## Tour 33 — résolution (sixième heure de la nuit, jour 2)

- **Fuite de la famille royale** (ordres d'Otto, de vive voix) par la porte des Dieux. Test du chapitre 14 avec l'outil : +3 Larys, −2 dragon noir en patrouille (Syrax et Caraxès en l'air au-dessus de la ville, comme au tour 30), −2 roi alité, −1 enfants, +1 Garde Royale. Ni « portes tenues » (les Noirs ne tiennent que la Vieille Porte et la Gadoue), ni « cerné », puisque la colonne est déjà en ville. Dé 10, total 9 : **sortis de la ville**. Je les ai posés dans la plaine du couchant, à la lisière de la futaie de la Crête, avec la Garde Royale, les chasseurs et les éclaireurs verts (escorte). Ils sont hors jeu, sauf poursuite ordonnée. Aucun Noir ne les a vus.
- La Garde Royale, que l'horloge avait menée seule devant la porte du Lion fermée, suit la litière par la porte des Dieux (ordre d'Otto).
- HORLOGE FAUSSE : même erreur qu'au tour 32 (l'ordre « Tenir » de Daemon, au point de Maegor, lu comme le marché). J'ai remis au donjon-rouge les Hommes d'armes (1), la garde, les arbalétriers et les marins, et reposté tout le monde. Les chevaliers n'explorent pas le passage : l'ordre de Daemon n'arrive qu'au tour suivant, et la lettre de la reine ne s'applique pas.
- HORLOGE FAUSSE : éclaireurs noirs, marche retirée (neuvième fois).
- Tirs des Dragons : marins −5 (248), garde −2 (115). Les Archers (1), à 2 volées, cessent le tir. Caraxès en reconnaissance haute sur la rue de Fer : il ne voit rien de la fuite. Batterie (3) : −1 au feu. « Grande cour » soldée (`--terrain-lache`). Émeute reportée à l'aube.

## Tour 34 — résolution (septième heure de la nuit, jour 2 ; forme courte)

- Jugé : la colonne royale va à la ferme de la Crête et Vhagar se pose à la futaie ; je les ai posés, il n'y a pas eu de rencontre. Le Guet (4) tâte le pont sans combat. HORLOGE FAUSSE : l'horloge avait posé la bataille des Dragons au point de la tête du pont, au milieu des Noirs ; je l'ai remise à la Seconde porte, au Premier bout et à la Poterne. Les éclaireurs noirs ne bougent pas : l'ordre de Daemon ne leur parvient qu'au tour suivant, et je leur laisse la marche que l'horloge reprendra.
- Dés (hors livret, règles du tour 32) : Mysaria à Visenya, mod 0, dé 3 : rien. Chevaliers à la sortie du passage (caves de la tour de la Main), mod −2 (trésor caché exprès, une lanterne), dé 2−2 = 0 : cave vide ; dix hommes gardent la sortie. Tyland les a vus.
- Feux : faubourg royal 3, plaine du nord 1 ; la Batterie (3) −1 (9). Émeutes reportées à l'aube.

## Tour 35 — résolution (huitième heure de la nuit, jour 2)

- **Vhagar emporte le roi** (ordre d'Otto en phrases, laissé à la lecture). Je n'ai pas fait de jet : aucun dragon ennemi n'était à moins de 5 km, la nuit était noire, et aucune troupe noire n'était à moins de 2 km. Vhagar, le plus grand des dragons, prend Aegon (sanglé dans sa litière), Helaena, Jaehaera, Maelor et Alicent. **Tous sont hors de la carte** (posés à x −4000, « à bord de » Vhagar), et Vhagar avec eux. **Règle** : une personne emportée hors de la carte par un dragon ne peut plus être prise et ne compte plus au score ; Vhagar parti ne compte pas comme « revenu et maître du ciel ». Otto, Larys, la Garde Royale, les chasseurs et les éclaireurs restent à la ferme de la Crête.
- **Fin de partie (chapitre 15)** : la partie continue. Le Donjon Rouge reste à prendre, et les Noirs ont encore les moyens de le prendre (Maegor, le pont et la courtine sont tenus, trois dragons, des troupes fraîches). Le roi parti réduit seulement ce que la prise peut rapporter.
- Caves : le Guet (4) barricade la sortie du passage (`barricader`). Les dix chevaliers noirs se replient dans le passage sans combattre : leur arrêt interdit de se battre au débouché. `chateau-noirs.json` est mis à jour (sortie barrée, caves tenues par les Verts).
- Grain : l'outil `peuple.mjs geste` m'a été refusé à l'appel. J'ai passé `faveur` à la main (colère contre les Noirs au marché : 4). Les 300 rations ne sont pas décomptées du train noir : à rectifier si `vivres.mjs` le permet.
- La Batterie (3) perd encore 1 homme au feu (8). Émeutes reportées à l'aube.

## Fin de la partie — retraite générale d'Otto (avant le tour 36)

- Les Verts abandonnent. Je juge que le Donjon Rouge est rendu (`tenu_par` noirs). Ce que la retraite ne peut emporter est pris : le trésor, laissé dans les caves (2 km/h, sans chariot), et Dreamfyre, enchaînée et sans cavalière (`--dreamfyre-prise`). Tyland et Orwyle partent avec la garnison : ils ne sont pas pris. Les royaux partis sur Vhagar ne comptent pas.
- Score : 13, Victoire amère des Noirs (pour les Verts : défaite de la défense, chèrement vendue). Le vainqueur est noirs, puisque celui qui abandonne ne gagne pas. `partie.json` : `echelles.ville.fin` est écrit.
