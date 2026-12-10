# Le Donjon Rouge détaillé — règles pour la prochaine partie

Projet du 6 décembre 2026. Ces règles vont avec le plan `donnees/donjon-rouge-2.json` (fabriqué par
`outils/plan-donjon-2.mjs`). Elles **ne s'appliquent pas à la partie en cours** et ne sont pas encore dans le livret :
on les y versera après un essai à blanc. Les chiffres sont des points de départ, à corriger après l'essai.

## 1. Deux niveaux, trois goulots

Le château a un **niveau haut** (à l'est, sur le sommet : grande porte, cour extérieure, grande salle, tour de la Main)
et un **niveau bas** (à l'ouest : Maegor, basse-cour, Conseil, cachots). Un mur de soutènement les sépare.

- On passe de l'un à l'autre par **la serpentine** (quatre de front). Le **chemin de ronde** fait aussi le tour, par
  le nord et par l'est et le sud, mais à deux de front : qui tient la serpentine sans tenir les courtines se fait
  contourner (vu au troisième essai).
- On entre dans **Maegor** par **le pont-levis**, et par lui seul.
- On entre dans le château par **la grande porte** (niveau haut) ou par **la poterne du nord** (niveau bas).

- On monte au chemin de ronde par **cinq degrés des remparts** (trois en bas, deux en haut) et par les vis des tours.

Qui tient la serpentine coupe le château en deux. Qui tient le pont-levis tient Maegor.

## 2. Le front : combien d'hommes passent, combien se battent

Chaque passage étroit porte un chiffre, le **front** : le nombre d'hommes qui tiennent côte à côte.

| Passage | Front |
|---|---|
| Grande porte | 8 |
| Portes de la grande salle, ses degrés | 6 |
| Serpentine, passage de la douve | 4 |
| Pont-levis, allée du Traître | 3 |
| Galeries de pierre, promenade du fleuve, degrés des remparts | 2 |
| Poternes, porte des cachots, égout, boyaux, échelles, prises de la falaise | 1 |

**Passer sans combat**, par passe d'une heure et par homme de front :

| Passage | Hommes à l'heure, par homme de front | Exemple |
|---|---|---|
| Porte ou pont de plain-pied | 600 | grande porte 4 800 ; pont-levis 1 800 ; poterne 600 |
| Escalier, couloir, chemin de ronde, salle étroite | 200 | serpentine 800 ; degrés d'un rempart 400 |
| Sous terre | 100 (moitié moins sans lumière) | galerie de pierre 200 |
| Échelle de siège, prises de la falaise, échelle de la Main | 30 par échelle, sans armure lourde | six échelles contre une courtine : 180 |

Les prises de la falaise ne se montent jamais de nuit sous la pluie.

**Se battre dans un goulot** : seuls les hommes du front se battent, des deux côtés. Le nombre ne compte plus ; comptent
la qualité, l'armure et la fatigue. **A l'avantage** : celui qui est en haut d'un escalier ; le défenseur d'un pont,
d'une porte ou d'une barricade. À la serpentine, l'avantage est à celui qui est en haut ; un attaquant venu du niveau
haut contre un défenseur lui aussi « en haut » n'a pas l'avantage, et le défenseur non plus.

Un goulot se joue **par demi-passe** : deux dés à l'heure, et à chaque demi-heure la moitié des pertes du tableau.
Pertes par passe d'une heure et par homme de front :

| | Pertes de l'attaquant | Pertes du défenseur | L'attaquant force sur |
|---|---|---|---|
| Le défenseur a l'avantage | 8 | 4 | 5 ou 6 |
| Personne n'a l'avantage | 6 | 6 | 4, 5 ou 6 |
| L'attaquant a l'avantage (il attaque d'en haut) | 4 | 8 | 3 à 6 |

- **Qualité** (médiocre, bon, excellent) : par cran d'écart, le moins bon perd 2 de plus par homme de front.
- À **un seul homme de front**, on retire 1 au dé de l'attaquant.
- **Le nombre compte un peu** : **−1 au dé de l'attaquant** si le défenseur a au moins dix fois le front en hommes
  derrière le goulot (40 à la serpentine) : il relève son front. **+1** si l'attaquant, tous ses hommes au pied du
  goulot comptés, est à cinq contre un : c'est lui qui relève. Les deux peuvent jouer ensemble.
- Un défenseur **forcé qui rate ensuite son moral** ne recule pas une seconde fois, mais laisse un dixième de ses
  hommes, pris ou débandés (des médiocres : toute la troupe fuit).
- Un défenseur qui a **moins de deux fois le front** en hommes est forcé d'office. On compte ses hommes à la minute
  où l'attaquant arrive (la commande de passe la donne), et non à la fin de l'heure.
- **Forcé à la première demi-heure**, le défenseur recule d'un lieu et teste son moral ; l'attaquant passe pendant la
  seconde demi-heure, au débit du goulot (une ligne de déplacement avec un départ à la minute 30). **Forcé à la
  seconde**, il recule de même, et l'attaquant ne passe qu'à la passe suivante.
- **Deux attaques sur le même lieu par deux goulots** (une courtine et une vis) : un dé pour chacune ; le lieu est
  forcé si l'une réussit. Le défenseur perd des hommes aux deux.
- Un poste assailli au corps à corps **ne tire pas**.

**Se battre en cour ou en salle** (pas de goulot) : tout le monde se bat. Chaque camp perd par demi-passe **10 % de
l'effectif adverse** (20 % à l'heure) ; par cran de qualité d'écart, le meilleur inflige 15 % et le moins bon 5 %. On
compte les hommes présents au début de la demi-passe : ceux qui arrivent pendant la première demi-heure ne se battent
qu'à la seconde. Celui qui est à moins d'un contre deux teste son moral à la fin de chaque demi-passe.
**Rompre** : une troupe qui quitte un lieu où l'ennemi est présent subit une demi-passe de pertes sans en infliger,
sauf si elle laisse une arrière-garde ou se retire derrière un goulot qu'elle tient. Une petite troupe ne « reprend » donc pas un lieu tenu par trois fois son nombre.

**Le tir**, par passe : **1 perte pour 5 tireurs** sur une troupe à découvert, **1 pour 10** sur une troupe couverte
(bélier couvert, mantelets, boucliers levés), rien sur une troupe à couvert. Ne tirent que les hommes notés « aux
créneaux » ou « au sommet » (`postes-chateau.mjs noter`), sur un lieu qui touche le leur ou qu'ils dominent. Le tireur choisit sa cible : l'équipe d'un bélier couvert compte
pour couverte (1 pour 10), les piétons massés derrière pour découverts (1 pour 5).

**Le moral** : un dé quand la règle le demande, ou quand une troupe perd plus de 30 % de son effectif dans la passe
(alors −1 au dé). Les 30 % se comptent **par poste** (les hommes de ce pion dans ce lieu), et les pertes dues au feu
d'un dragon ne donnent pas ce −1 : le dragon fait déjà tester. Échec sur **1 à 3** pour des médiocres, **1 ou 2** pour des bons, **1** pour des excellents. En cas
d'échec : les médiocres fuient ou se rendent ; les autres reculent d'un lieu, en ordre. Jamais plus d'un lieu de recul par
demi-passe, forcé ou non. Qui n'a nulle part où reculer (pont levé, porte fermée) se rend s'il est médiocre, sinon
tient sur place et testera à −1 la fois suivante.

**La serpentine** est un seul lieu, mais une troupe y est toujours **en haut** ou **en bas** : l'ordre doit le dire, et
l'arbitre le note. Deux troupes ennemies peuvent la tenir chacune par un bout.

**Enfoncer une porte** : on compte des points, notés sur la porte ; elle cède à 1.

| Obstacle | Moyen | Par passe |
|---|---|---|
| Grande porte (vantaux de bronze et herse) | bélier couvert | 1/2 ; 1/3 sous les traits de la barbacane (au prorata si les traits cessent en cours de passe) |
| Poterne | haches | 1 ; 1/2 si l'on tire d'en haut |
| Grande porte | sapeurs, au pied des vantaux | 1/3 ; 1/4 sous les traits de la barbacane |
| Poterne | sapeurs | 1/2 ; 1/3 si l'on tire d'en haut |
| Courtine, depuis la place de la barbacane ou la ruelle de la poterne | sapeurs | 1/4 ; 1/6 sous les traits : une brèche de front 6 |
| Porte ou mur où la sape est permise | sapeurs | 1d3 + 1 par heure, brèche à la troisième heure ; **rien** tant qu'on leur tire dessus d'en haut et qu'ils n'ont pas de mantelets |
| Grille de l'égout, grille de la mosaïque | leviers, sans bruit | dix minutes (`deplacer --retard 10`) |
| Pont-levis de Maegor | — | ne s'enfonce pas : escalade, faim ou parole (§ 3) |

**La sape au château se compte en points, comme le bélier.** La règle du livret (brèche après trois heures, quels que soient les points) vaut pour les portes de la ville, pas ici : la roche et le bronze du Donjon se paient au tableau. Une passe où les sapeurs sont attaqués, ou chassés par le feu d'un dragon, ne compte pas : ils cessent. Sans mantelets, ils prennent le tir d'en haut à +2 (livret, chapitre 8). Ce que la sape fait tomber est **en brèche** : la herse n'y fait plus rien, et les maçons ne la referment pas. L'arbitre tient le compte avec `node outils/chateau.mjs battre <lieu> <fraction> [--sape]`, qui vaut aussi pour le bélier et les haches.

**Qui tient la barbacane tient la herse** : s'il la lève, le bélier gagne 1/2 d'un coup ; s'il la tient baissée, la
grande porte ne s'ouvre pas de l'intérieur. Herse levée, qui tient le passage derrière les vantaux les ouvre en cinq
minutes.

Le pont-levis se lève ou s'abaisse en **cinq minutes**, sur décision de qui tient le vestibule ; impossible s'il porte
des ennemis. À la mise en place, l'arbitre note l'état de chaque porte (`node outils/chateau.mjs porte …`).

**L'escalade d'une courtine** : six échelles par assaut, et 200 hommes au moins pour les porter et les dresser.
L'assaillant a **douze échelles** au départ, soit deux assauts à la fois, sauf si le scénario dit autre chose. C'est un goulot de **front 6** où le défenseur a l'avantage et
l'attaquant perd 2 de plus par homme de front (il se bat à un contre deux en haut de l'échelle). La passe où il force,
90 hommes prennent pied aussitôt, à la première comme à la seconde demi-heure (c'est l'exception à la règle du
goulot forcé) ; ensuite 180 à l'heure. Déplacer ses échelles vers une autre courtine prend dix minutes. On ne redescend pas par les échelles sous les coups. On escalade depuis la place de la barbacane ou la ruelle de la poterne ; ailleurs, la falaise l'interdit.

**L'ordre des choses dans une passe** : (1) le dragon attaque, avant tout mouvement ; (2) le tir ; (3) les
mouvements, en comparant les minutes que rend la commande : le premier arrivé agit le premier ; (4) les combats, du
nord au sud ; (5) le moral. Un chef local exécute sans attendre le repli ou la suite que son ordre prévoyait.

**Réagir dans la passe** : seule une troupe dont l'ordre dit « en réserve » ou « en soutien de tel lieu » bouge en
réponse à ce qui arrive, et elle part dix minutes après l'événement (un départ à la minute 10 si c'est le dragon du
début de passe). Les autres finissent leur ordre.

Ni chevaux ni engins dans la serpentine, les galeries, les échelles. Un bélier passe la grande porte, pas le pont-levis.

### Les itinéraires

Le plan porte ses **liaisons** : quel lieu touche quel autre. L'arbitre ne devine plus les trajets, il les demande :

    node outils/chemin-chateau.mjs <de> <vers> --hommes 600
    node outils/chemin-chateau.mjs <de> <vers> --camp noirs --connus bouche-egout,g-egout --fermees grande-porte
    node outils/chemin-chateau.mjs --voisins serpentine

La commande rend les étapes, la distance, le temps de marche de la tête de colonne (70 m par minute en surface, 35 sous
terre, 6 sur une échelle), le goulot le plus étroit, le temps pour que tous soient passés et combien sont arrivés au
bout d'une heure. Avec `--hommes`, elle choisit le chemin le plus rapide **pour la troupe entière**, pas pour son
premier homme.

- `--fermees`, `--ouvertes` : l'état des portes pour ce calcul. Une porte fermée coupe le passage ; si tout est coupé,
  la commande dit laquelle forcer.
- `--eviter` : les lieux tenus par l'ennemi. `--escalade` : permet les échelles de siège. `--sans-lumiere`.
- `--camp` ne passe que par ce que ce camp connaît ; `--connus` y ajoute ce que sait un détachement (un informateur).
  **Sans `--camp`, la commande voit les secrets** : son résultat ne se montre jamais tel quel à un joueur.
- Le chemin de ronde fait le tour du château, à deux hommes de front. La courtine du nord **passe au-dessus du mur de
  soutènement**, puis par la barbacane : on va ainsi du niveau bas au niveau haut sans prendre la serpentine.
- La **barbacane** est le châtelet au-dessus de la grande porte : on n'y monte que par une vis depuis la voûte (un
  homme de front) ou par les courtines. L'assaillant passe dessous, pas dedans.
- Les trajets par le dehors (d'une porte à la rive) sont comptés à vol d'oiseau : la carte de la ville fait foi.

### Le tableau des postes

L'arbitre ne tient plus les effectifs de tête : il les fait tenir par la machine.

    node outils/postes-chateau.mjs tableau
    node outils/postes-chateau.mjs deplacer <pion> <de> <vers> <N|tout> --minutes 60
    node outils/postes-chateau.mjs pertes <pion> <lieu> <N>
    node outils/postes-chateau.mjs noter <pion> <lieu> "en haut"
    node outils/postes-chateau.mjs creer <pion> <camp> <lieu> <N> <nom>
    node outils/postes-chateau.mjs annuler

- `tableau` : qui est où, lieu par lieu, à couvert ou à ciel ouvert, les lieux disputés, les totaux, les portes.
- `deplacer` : fait marcher N hommes pendant la durée dite (une passe par défaut ; `--retard` pour une grille à
  forcer). Ceux que le goulot a laissé passer sont postés à l'arrivée ; **les autres attendent en file au lieu d'avant
  le goulot**. La troupe ne connaît que ce que connaît **son camp** (plus `--connus`), **ne traverse pas un lieu tenu
  par l'ennemi** (`--a-travers` après un combat gagné), refuse une porte fermée, et avertit si l'arrivée est tenue.
  `--essai` montre sans rien écrire ; `annuler` défait la dernière écriture.
- `pertes`, `noter` (« en haut », « en bas », « aux créneaux »), `creer` (renforts, fuyards ralliés, prisonniers).
- On pose une troupe au départ avec `node outils/chateau.mjs poster`, l'état d'une porte avec `chateau.mjs porte`.
- **`passe <fichier>`** : joue toute la passe d'un coup, d'après une liste d'ordres, une commande par ligne (les
  mêmes, sans le nom de l'outil ; `#` ouvre un commentaire). C'est la manière normale de jouer une passe :

  ```
  porte grande-porte enfoncee            # le bélier a fini
  pertes n-a place-barbacane 50          # le dragon, le tir : avant les mouvements
  deplacer n-a place-barbacane cour-basse tout --a-travers
  deplacer n-b place-barbacane cour-basse tout --a-travers --depart 10
  pertes n-a cour-basse 30               # les combats : après
  ```

  Les `deplacer` qui se suivent se jouent **ensemble**, minute par minute : les troupes qui prennent le même goulot
  **s'en partagent le débit** : le premier arrivé au pied du goulot passe le premier, et ceux qui y arrivent à la
  même minute se le partagent. La sortie donne les minutes d'arrivée de chaque troupe. `--depart M` fait partir une troupe à la
  minute M. À la fin de l'heure, chaque homme est posté là où il est : arrivé, **en file** devant un goulot, ou
  **en route** entre deux. Une seule ligne fausse, et rien n'est écrit. `--essai` montre sans écrire ; `annuler`
  défait toute la passe (sauf l'état des portes, à remettre à la main).
- Dans une passe, trois aides : `--par grande-porte,serpentine` **impose le chemin** (sans lui l'outil prend le plus
  rapide, et contourne de lui-même un lieu tenu par l'ennemi : toujours relire la ligne « par : ») ;
  `--a-travers serpentine` ne laisse traverser **que** les lieux nommés (sans liste : tous, à éviter) ;
  `relancer <pion>` fait repartir d'une ligne tous ses hommes « en file » ou « en route ».
- Le plan part avec la grande porte, sa poterne et la poterne du nord **fermées**, le pont-levis ouvert : l'arbitre
  corrige à la mise en place. Un défenseur ouvre sa propre porte en cinq minutes (`--ouvertes` sur sa ligne).
- `--par` prend la liaison directe entre deux lieux qui se touchent, et refuse un chemin qui repasse deux fois au
  même endroit. `relancer` recalcule le chemin : lui redonner `--par` ou `--escalade` s'il le faut.
- Une porte change d'état pour toute la passe. Si elle cède à la minute 45, l'écrire `enfoncee` et donner
  `--depart 45` à ceux qui la prennent. Les points du bélier se tiennent en commentaire dans le fichier d'ordres.
- Les pertes d'un combat s'écrivent **avant** le `deplacer` du recul : jouer d'abord la passe avec `--essai` pour
  connaître les arrivées, juger les combats, puis compléter le fichier.
- Limites : deux `deplacer` lancés à la main l'un après l'autre ne se partagent pas un goulot (les mettre dans une
  passe). L'outil ne résout aucun combat : une troupe qui traverse ou atteint un lieu tenu par l'ennemi est déplacée
  quand même, avec un avertissement ; à l'arbitre de juger le combat, puis de corriger par `pertes` et `deplacer`.

À chaque passe : dragon, tir, mouvements, combats, pertes, moral, puis relire le tableau.

## 3. Maegor

- Murs de douze pieds, douve sèche à pointes : **pas de brèche au bélier, pas de sape** dans le temps d'une partie.
- Pont levé, il reste trois moyens : **l'escalade** (depuis le lieu « Douve de Maegor », deux échelles, 60 hommes à
  l'heure, sous les traits : très coûteux, possible de nuit ou contre une garnison épuisée), **la faim**, **la parole**.
- **Vivres** : la citerne et les celliers de Maegor tiennent 2 000 rations-jours : 200 hommes pendant dix jours, 500
  pendant quatre (douze tours par jour). À la moitié des vivres, la garnison teste sa reddition une fois par jour.
  Le puits et les greniers sont dehors, dans la basse-cour.
- Les isolés (une tour cernée, une salle coupée de tout) se rendent à la première sommation s'ils sont médiocres ;
  les autres testent leur moral à chaque passe.
- Aucun souterrain n'y mène. Son **issue dérobée** ne sert qu'à en sortir, à un homme de front : le plan l'a mise à
  sens unique.
- Les dragons peuvent brûler les toits et les cours de Maegor, pas ceux qui sont dans ses salles voûtées.

### Les pièces de Maegor et de la grande salle

Ces deux bâtiments sont découpés en **pièces**, qui sont de vrais lieux (vue « Intérieurs » du plan) : on peut y poster
une troupe, les prendre et les tenir une à une.

- **Maegor** : le vestibule (derrière le pont-levis, front 3), la salle des gardes, la salle de bal de la Reine, la
  galerie (front 3, elle relie tout), la chambre du roi, les appartements de la reine. On ne passe du vestibule aux
  chambres que par la galerie.
- **Grande salle** : la nef, l'estrade du Trône de Fer, l'arrière-salle (front 1) qui mène à la porte du roi.
- Le lieu « Citadelle de Maegor » ou « La grande salle » désigne le dessus du bâtiment : ses créneaux, ses toits, sa
  galerie haute. On y monte de la pièce d'entrée, à un homme de front. Une troupe envoyée « à Maegor » sans autre
  précision est placée par l'arbitre dans le vestibule ; « aux créneaux de Maegor » la met sur ce lieu.
- Une porte intérieure qu'on barre se défend comme une barricade, à trois hommes de front au plus.
- « S'asseoir sur le trône » veut dire tenir l'estrade.

## 4. Les dragons dans le château

- Un dragon ne se pose que dans **la cour extérieure**, **la basse-cour** ou **le bois sacré**. Ailleurs, les cours
  sont trop étroites.
- Le feu atteint les cours, les toits, les parapets, les bâtiments de bois (écuries, casernes, greniers, cuisines).
- Il **n'atteint pas** le sous-sol, ni l'intérieur des salles voûtées (grande salle, Maegor, tours). Une troupe à
  couvert ne craint que la fumée et l'incendie des charpentes.
- Un dragon posé dans une cour est à portée de tout ce qui tire des parapets voisins. En vol bas pour brûler, il est à
  portée des scorpions et des arcs du lieu qu'il attaque.
- **Barème de départ** : **deux attaques par passe**, au début de la passe, **sur deux lieux différents**. Une
  troupe à ciel ouvert en cour ou sur un escalier (la serpentine, les degrés) perd **15 %** ; sur un parapet ou une
  plate-forme, **25 %** ; puis elle teste
  son moral, sans malus. Rien à couvert. Le tableau des postes dit pour chaque lieu s'il est à couvert ou à ciel ouvert.
- **Toucher le dragon** : à chaque attaque, 2d6, +1 par tranche de 200 tireurs « aux créneaux » ou « au sommet » du
  lieu attaqué ou d'un lieu voisin, +2 par scorpion servi (dix servants dans son lieu), **+3 au plus**. Un scorpion compte pour son lieu et pour ceux
  qui le touchent ou qu'il domine. **11 ou plus** : blessé ; son feu de cette
  attaque porte quand même, puis il se retire pour le reste de la passe et toute la suivante. **13 ou plus** : abattu
  ou cloué au sol (impossible, donc, là où personne ne tire).
- **Scorpions** : le défenseur en a **deux** au départ, que l'arbitre place à la mise en place (d'ordinaire la
  barbacane et les créneaux de Maegor). On en déplace un d'un lieu en une passe, par un ordre.
- Sur un lieu partagé (amis en haut de la serpentine, ennemis en bas), le feu touche tout le monde.
- Une troupe postée « dans une tour » ou « dans la barbacane » est à couvert, sauf si son ordre dit « au sommet » ou
  « aux créneaux » : c'est de là seulement qu'elle tire.

## 5. Le sous-sol

- **On n'y voit rien** : sans lanternes, moitié moins vite, et l'on peut se perdre (jet de l'arbitre à chaque carrefour
  que la troupe ne connaît pas).
- **On n'y entend rien du dessus**, et le dessus n'entend rien : une troupe sous terre ne reçoit pas d'ordre tant
  qu'un messager ne l'a pas rejointe.
- **Le grand puits** peut être scellé par sa pierre : une passe d'une heure et dix hommes, d'un seul côté. Scellé, il
  ne se rouvre pas dans le temps d'une partie.
- Une galerie étayée de bois peut être **effondrée** : même coût, et elle est perdue pour les deux camps.
- Les pièges : l'arbitre en place quelques-uns au début, connus de celui qui connaît la galerie.

## 6. Les secrets

Les lieux marqués `secret` dans le plan ne sont connus de personne au départ, sauf décision de l'arbitre.

- **À la mise en place**, l'arbitre tire ce que chaque camp sait, **par trajet entier** et non par lieu : (1) des
  chambres du mur nord au grand puits ; (2) des cachots à la salle à la mosaïque ; (3) du Donjon des Cuisines à la
  salle aux cinq portes ; (4) l'égout, de la rive à la cave humide et aux cinq portes ; (5) la galerie du fleuve ;
  (6) l'échelle de la Main ; (7) l'issue de Maegor ; (8) les prises de la falaise. Proposition : le camp qui tient le
  château connaît un trajet tiré au dé ; s'il a un maître des chuchoteurs, un de plus ; l'assaillant aucun, sauf
  informateur. On l'enregistre par `node outils/chateau.mjs connaitre <camp> <numéro>` : les itinéraires de ce camp
  en tiennent compte ensuite.
- **Un trajet se connaît jusqu'à une sortie.** Les trajets 4 (l'égout) et 5 (la galerie du fleuve) finissent à la
  salle aux cinq portes, sans issue vers le haut : qui connaît l'un des deux connaît aussi le 3, qui monte au Donjon
  des Cuisines. L'arbitre enregistre les deux.
- **Être vu en sortant** : une troupe qui sort d'un passage secret dans un lieu tenu par l'ennemi, ou qui touche un
  lieu qu'il tient, est vue aussitôt, et le passage avec elle. Ailleurs, elle est vue à la passe suivante. Plus de
  cinquante hommes ne restent pas cachés dans une cour.
- Le savoir d'un **détachement** (un guide, un informateur) ne vaut que pour lui : l'arbitre le note dans son ordre et
  le passe à la commande par `--connus`.
- **En cours de partie**, on apprend un secret par : un **prisonnier** qui parle (geôlier, serviteur, ratier) ; une
  **fouille** ordonnée d'un lieu précis (un ordre, une passe d'une heure, réussite au jugement de l'arbitre) ; le
  **réseau** d'espions (une question par tour) ; ou parce qu'on **voit** l'ennemi en sortir.
- Un secret appris vaut pour tout le camp au tour suivant, le temps que la nouvelle circule.
- Le plan montré à un joueur ne porte que ce que son camp connaît. Le bouton « Sous-sol » ne révèle rien de plus.

## 7. Ce qui vaut un ordre

Tenir ou prendre : la grande porte, la serpentine, le pont-levis, la poterne du nord, la tour des cachots (les
prisonniers), les greniers et le puits (tenir un siège), la roukerie (les corbeaux : sans elle, plus de messages au
loin), la salle du trône (qui s'y assoit est vu roi), la tour de l'Épée blanche.

## 8. Ce qui reste à faire avant de jouer

0. Faire suivre aux flèches d'ordres, sur la page, l'itinéraire calculé (aujourd'hui elles vont en ligne droite).
1. Un cinquième essai. Le quatrième (6 décembre) a rejoué les valeurs du troisième : bélier, escalade et combat en
   cour justes ; serpentine tombée en seize minutes et dragon trop fort, d'où le −1 du défenseur nombreux, le feu à
   15 % et 25 %, deux lieux différents par passe et le scorpion à +2. **Ces dernières valeurs n'ont pas été
   rejouées.** Maegor ne se prend pas en quatre heures : c'est voulu (la faim ou la parole), à dire au scénario.
2. Que les pions suivent le niveau : une troupe sous terre ne doit se voir que dans la vue « Sous-sol ».
3. Brancher le plan au serveur pour une nouvelle partie (le brouillard par camp s'applique déjà aux lieux).
4. Verser ces règles dans le livret et dans la consigne de l'arbitre.
5. Vérifier *Feu et Sang* pour l'état du château vers 130.
