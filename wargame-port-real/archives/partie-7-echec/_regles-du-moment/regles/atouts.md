# Les atouts — La prise de Port-Réal, seconde partie

Ce chapitre complète `regles/livret.md`. Le catalogue qui fait foi est `donnees/atouts.json` : si un chiffre diffère, c'est le catalogue qui a raison, et ce fichier se corrige.

## 1. Ce qu'est un atout

Un atout est une **situation de départ**, achetée sur le budget de l'armée et tenue secrète. Ce n'est jamais un pion : c'est une fiche à trois champs.

- `depart` : ce que l'atout change à l'état avant le premier tour (une porte affaiblie, un otage, un secteur en feu). `outils/atouts.mjs` l'applique.
- `regle` : ce que l'arbitre applique pendant la partie. Le dossier de chaque tour la lui rappelle (bloc « Atouts actifs »).
- `marque` : le sceau à six pans que la carte pose sur la cible, et qui le voit.

Un handicap est un atout à prix négatif : il rend des points à l'armée.

## 2. Les règles communes

1. **Un exemplaire de chaque**, sauf mention (l'or des banquiers : trois parts).
2. **30 points d'atouts au plus** par camp, quel que soit le budget (`plafond_points` du catalogue). Repère : 400 hommes d'armes valent 14 points.
3. **Deux handicaps au plus** par camp. Les points rendus vont à l'armée ; ils ne comptent pas dans le plafond des atouts et ne le relèvent pas.
4. **Le secret.** Un atout ne se révèle à l'adversaire que lorsqu'il joue. Chaque fiche dit quand : dès le départ, en jouant, ou jamais. L'arbitre le marque par `node outils/atouts.mjs reveler <id>` ; la table ne montre alors à l'adversaire que le nom, la cible et la règle, jamais les tirages.
5. **L'ordre d'application.** Le défenseur d'abord, l'attaquant ensuite : une porte murée (16 points) puis fêlée tombe à 11 — la fêlure n'entame que le bois (5 au lieu de 10), pas les 6 points du mur.
6. **Les cibles qu'on ne connaît pas se tirent au sort.** Un atout qui vise un pion adverse que l'acheteur ne peut pas désigner (une bande du guet, un otage de maison) reçoit sa cible d'un tirage secret à la mise en place.
7. **Une tranche de colère vaut 2 points.**
8. **Les durées en tours** se comptent depuis le premier tour joué de la partie (`premier_tour` du registre).
9. **Les dés.** Les tirages de mise en place (contre-espionnage, tour du rappel de Vhagar, cibles tirées) sont jetés par `outils/atouts.mjs` et rangés dans le champ `secret` du registre. Les jets de partie passent par `node outils/de.mjs`, comme tous les autres.

## 3. Tenir les atouts pendant la partie

| Quand | Geste de l'arbitre |
|---|---|
| Mise en place, après les tirages | `node outils/atouts.mjs appliquer --achats <fichier>` (refuse tout si un achat est invalide) |
| Début de chaque tour, avant les vues | `node outils/atouts-info.mjs tour [--nuit]` puis `node outils/vues.mjs` |
| Un atout joue devant l'adversaire | `node outils/atouts.mjs reveler <id>` |
| Un usage est dépensé | `node outils/atouts.mjs servir <id> [--cible <id>]` |
| Sa durée est passée, ou sa condition est tombée | `node outils/atouts.mjs eteindre <id>` |
| Un doute | `node outils/atouts.mjs registre arbitre` (ou `noirs`, `verts` : ce que le camp en voit) |

Un atout **déjoué** par le contre-espionnage porte `secret.dejoue` : il ne joue pas, son camp le croit en place, et l'apprend le jour où il s'en sert.

## 4. Les fiches

### Personnes

#### Otage de sang royal — 18 points

*Une personne adverse de haute valeur commence la partie détenue chez vous.*

- **Pour** : les deux camps.
- **À désigner à l'achat** : La personne détenue.
- **Dure** : toute la partie.
- **Secret** : l'adversaire le sait dès la mise en place.
- **Marque** : `pions/atouts/otage-de-sang-royal.svg`, sur le pion ; vue par son camp, l'adversaire.
- **Règle** : Cette personne est détenue par le camp qui a l'atout, sous bonne garde, hors d'atteinte d'un coup de main ordinaire. Son camp le sait. Avant d'exécuter tout ordre de son camp qui la met en danger (brûler ou assaillir le lieu où elle est gardée, refuser une sommation qui la menace), le chef qui donne l'ordre teste : 2d6, 8+ il passe outre ; sinon l'ordre n'est pas donné ce tour. Elle compte au barème comme une personne prise, pour sa valeur, tant qu'elle n'est pas délivrée. Son sort se décide par un ordre des joueurs, jamais par l'arbitre.

#### Otage de maison — 10 points

*L'héritier d'un lord adverse est entre vos mains : la troupe de sa maison hésite à vous attaquer.*

- **Pour** : les deux camps.
- **À désigner à l'achat** : La troupe de la maison (sinon tirée au sort).
- **Dure** : toute la partie.
- **Secret** : l'adversaire le sait dès la mise en place.
- **Marque** : `pions/atouts/otage-de-maison.svg`, sur le pion ; vue par son camp, l'adversaire.
- **Règle** : L'héritier du lord de cette troupe est détenu par le camp qui a l'atout. Chaque fois qu'elle reçoit l'ordre d'attaquer (assaut, escalade, charge, tir sur une troupe au contact), elle jette 2d6 : sur 7+ elle obéit ; sinon elle tient sa place et ne fait rien d'autre ce tour. Elle se défend sans test. L'effet cesse si l'otage est délivré, rendu ou tué ; s'il est tué, la troupe gagne +1 au moral jusqu'à la fin.

#### Personne mise à l'abri — 7 points

*Une de vos personnes a quitté la ville avant la bataille : imprenable, mais elle ne commande plus rien.*

- **Pour** : le défenseur.
- **À désigner à l'achat** : La personne mise à l'abri.
- **Dure** : toute la partie.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/personne-a-l-abri.svg`, sur le pion ; vue par son camp.
- **Règle** : Cette personne a quitté Port-Réal avant la bataille. Elle n'est sur aucune carte, ne peut être ni prise ni tuée, et ne rapporte rien au barème. Elle ne donne aucun ordre, aucun bonus de chef, aucune aide à une fuite, et ne revient pas. L'attaquant ne l'apprend que lorsqu'il tient le lieu où il la cherchait ou qu'un prisonnier parle.

#### Transfuge de marque — 12 points

*Un homme de rang a changé de camp la veille : il livre trois pions adverses avec leur poste et répond à vos questions.*

- **Pour** : les deux camps.
- **Dure** : 3 fois.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/transfuge-de-marque.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Avant le premier tour, le camp qui a l'atout connaît trois pions adverses tirés au sort, avec leur poste et leur effectif exacts (déjà dans sa vue). Le transfuge répond ensuite de vive voix : trois questions en tout dans la partie, posées dans le fil ; l'arbitre y répond juste, mais seulement par ce qu'un capitaine du camp adverse savait la veille de la bataille. Il ne sait rien de ce qui a changé depuis.

#### Champion — 7 points

*Un chevalier de renom marche avec une de vos troupes : il peut défier l'ennemi en combat singulier devant une porte.*

- **Pour** : les deux camps.
- **À désigner à l'achat** : La troupe où marche le champion.
- **Dure** : une fois.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/champion.svg`, sur le pion ; vue par son camp.
- **Règle** : Une fois dans la partie, quand cette troupe est devant une porte (elle l'attaque ou la défend) et avant le combat du tour, son camp peut ordonner le défi. Chaque camp jette 2d6 + la qualité de sa troupe, +2 pour le champion ; un second champion en face annule ce +2. La troupe du perdant teste aussitôt son moral à −2. Égalité : rien, le défi est consommé. Un défi ne se donne pas de nuit ni dans la fumée.

#### Mestre et barbiers — 4 points

*Vos blessés sont soignés : une troupe au repos récupère un quart de ses pertes.*

- **Pour** : les deux camps.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/mestre-et-barbiers.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : À chaque tour, une troupe de ce camp qui passe le tour entier au repos, hors de vue de l'ennemi, récupère un quart de ses pertes cumulées (arrondi au-dessous). Une seule troupe par tour, et une seule fois par troupe : note `soignee: true` sur le pion.

### Intelligences dans la place

#### Porte fêlée — 10 points

*Une porte de la ville, sabotée de l'intérieur, n'a que la moitié de sa solidité.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : La porte sabotée.
- **Dure** : toute la partie.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/porte-felee.svg`, sur la porte ; vue par son camp.
- **Règle** : Cette porte commence à la moitié des points qu'elle a à la mise en place, arrondie au-dessus : 5 pour une porte ordinaire de 10, davantage si le défenseur l'a renforcée : le sabotage n'entame que le bois, et une porte murée (16 points) garde ses 6 points de mur, soit 11, et reste murée. Le défenseur l'ignore : il ne l'apprend que si une de ses troupes inspecte la porte pendant un tour entier sans rien faire d'autre, ou quand elle cède.

#### Porte achetée — 16 points

*Un sergent de porte est à vous : sur votre signal, la porte s'ouvre, une fois, sans jet.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : La porte achetée.
- **Dure** : une fois.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/porte-achetee.svg`, sur la porte ; vue par son camp.
- **Règle** : Une fois dans la partie, sur un signal convenu écrit dans le plan ou dans un ordre et qui peut être perçu de la porte, cette porte s'ouvre de l'intérieur : tous ses points tombent d'un coup, sans jet, et elle reste ouverte un tour entier avant que le défenseur puisse la refermer (il lui faut une troupe sur place). Sans effet si la porte est murée, si elle brûle au niveau 2, ou si une troupe de qualité 4 ou plus la garde à cet instant : l'atout est alors perdu et le sergent pris.

#### Espions dans la place — 7 points

*Chaque tour, vos espions vous donnent le poste exact d'un pion adverse dans un secteur choisi.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : Le secteur surveillé.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/espions-dans-la-place.svg`, sur le lieu ; vue par son camp.
- **Règle** : À chaque tour, le camp qui a l'atout apprend le poste et l'effectif exacts d'un pion adverse présent dans ce secteur, tiré au sort (outils/atouts-info.mjs le fait et l'inscrit dans la vue). Rien si le secteur est vide. L'atout s'éteint si le secteur brûle au niveau 2 ou si le contre-espionnage adverse prend les espions.

#### Capitaine retourné — 12 points

*Un capitaine du Guet vous a donné sa parole : à votre appel, sa bande peut changer de camp.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : La bande la plus proche de cette porte (sinon tirée au sort).
- **Dure** : une fois.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/capitaine-retourne.svg`, sur le pion ; vue par son camp.
- **Règle** : Une fois dans la partie, le camp qui a l'atout appelle cette bande de manteaux d'or (un ordre qui la nomme, porté par le réseau ou par un messager qui l'atteint). Jet 2d6 : 8+ elle change de camp sur-le-champ, avec son effectif et son poste ; 5 à 7 elle ne bouge pas et se tait ; 4 ou moins elle dénonce : le défenseur apprend l'appel, le nom du porteur, et le réseau ou le messager est pris. +1 si Daemon l'appelle en personne et à vue, −1 si une troupe de qualité 4 ou plus est dans son secteur.

#### Poterne oubliée — 12 points

*Vous connaissez un passage du château que ses défenseurs ont oublié : cinquante hommes par tour.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : Le passage (sinon tiré au sort parmi ceux du plan).
- **Dure** : toute la partie.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/poterne-oubliee.svg`, sur le lieu ; vue par son camp.
- **Règle** : Ce passage du château est connu de l'attaquant et inconnu du défenseur : il n'est ni gardé ni sur le plan du défenseur. Cinquante hommes au plus le franchissent par tour, à pied, sans engin. Le défenseur le découvre dès qu'une de ses troupes voit des ennemis en sortir, ou s'il le trouve en fouillant : une troupe passe le tour entier à fouiller un lieu sans rien faire d'autre, et le moteur jette (`node outils/resoudre.mjs fouille --pion <troupe> --lieu <lieu> [--avec <personne>]`) — trouvé sur 9+ (2d6) si le passage est à 150 m au plus du lieu fouillé, +1 à 50 hommes, +2 à 150, +1 si un maître-espion mène la fouille, +1 par tour déjà passé à fouiller ce lieu ; le passage entre alors dans son plan (`node outils/chateau.mjs connaitre`, ou `connu_de` complété) et se garde comme une porte.

#### Feu aux greniers — 7 points

*Vos gens ont mis le feu dans un secteur de la ville : il commence la partie avec des foyers.*

- **Pour** : l'attaquant.
- **À désigner à l'achat** : Le secteur incendié.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/feu-aux-greniers.svg`, sur le lieu ; vue par son camp.
- **Règle** : Ce secteur commence au feu de niveau 1. Personne ne sait qui l'a allumé : il ne donne de colère contre aucun camp au départ, et la suit ensuite comme tout incendie (chapitre 11). Si un homme du réseau est pris dans ce secteur, le défenseur apprend la main qui l'a mis : colère +2 contre l'attaquant.

### Préparatifs de la défense

#### Caches de feu grégeois — 10 points

*Deux lieux sont piégés au feu grégeois : ils s'embrasent quand l'ennemi y entre.*

- **Pour** : le défenseur.
- **À désigner à l'achat** : Les deux secteurs piégés.
- **Dure** : une fois par cible.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/caches-de-feu-gregeois.svg`, sur le lieu ; vue par son camp.
- **Règle** : Chacun de ces deux secteurs est piégé. À l'instant où une troupe ennemie y entre pour la première fois, le défenseur peut faire sauter la cache s'il a encore une troupe ou un agent dans le secteur ou dans un secteur voisin : le secteur passe au feu de niveau 2, la troupe qui entre perd 10 % et teste son moral, et tout ce qui s'y trouve sort ou perd 10 %, les défenseurs aussi. La colère du feu va contre le défenseur. Une cache par secteur, une seule fois. Une cache atteinte par un incendie de niveau 2 saute d'elle-même.

#### Porte murée — 7 points

*Une porte est murée : seize points au lieu de dix, mais elle ne s'ouvre plus pour personne.*

- **Pour** : le défenseur.
- **À désigner à l'achat** : La porte murée.
- **Dure** : toute la partie.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/porte-muree.svg`, sur la porte ; vue par son camp.
- **Règle** : Cette porte commence à 16 points et porte `muree: true`. Elle ne s'ouvre plus : ni sortie du défenseur, ni réseau, ni porte achetée. On ne la passe qu'en la détruisant, et c'est de la maçonnerie : le bélier n'y fait que 1d3 + 1 par heure (1d3 sous le tir du rempart) au lieu de 1d6 + 2, les haches n'y font rien ; la sape, le trébuchet et le feu d'un dragon gardent leur effet. L'attaquant le voit dès qu'une de ses troupes ou un de ses éclaireurs est à vue de la porte.

#### Chausse-trapes et chaînes de rue — 4 points

*Deux rues sont semées de chausse-trapes et barrées de chaînes : ni charge, ni pas de course.*

- **Pour** : le défenseur.
- **À désigner à l'achat** : Les deux passages entre secteurs.
- **Dure** : une fois par cible.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/chausse-trapes.svg`, sur la rue ; vue par son camp.
- **Règle** : Dans ces deux passages (un lien entre deux secteurs), l'ennemi marche à demi-vitesse et aucune charge n'est possible : pas de bonus de charge des chevaliers, pas de poursuite montée. Le défenseur, qui sait où poser le pied, n'est pas gêné. Une troupe ennemie qui y passe un tour entier sans combattre dégage le passage : l'atout cesse pour cette rue.

#### Larys à l'œuvre — 10 points

*Le maître des chuchoteurs travaille pour vous : un renseignement vrai par tour, et un agent adverse connu d'avance.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/larys-a-l-oeuvre.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Tant que lord Larys est libre et dans la ville, le défenseur reçoit à chaque tour un renseignement vrai : le poste et l'effectif exacts d'un pion adverse tiré au sort parmi ceux qui sont dans les murs ou à moins de 625 m (outils/atouts-info.mjs). Avant le premier tour, il sait où se tient un agent du réseau adverse (déjà dans sa vue). L'atout s'éteint si Larys est pris, tué ou sorti de la ville.

#### Contre-espionnage — 7 points

*Vos hommes guettent les agents ennemis : son réseau se découvre plus vite, et sa première intelligence peut échouer.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/contre-espionnage.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Tout jet du réseau adverse où il risque d'être découvert se fait à −2. À la mise en place, outils/atouts.mjs a jeté 1d6 en secret : sur 5 ou 6, une des intelligences achetées par l'adversaire, tirée au sort, a échoué. Son effet de départ n'a pas été appliqué et le registre la porte « déjouée » ; l'adversaire la croit en place et ne l'apprend qu'en s'en servant.

#### Réserve de vivres et d'eau — 4 points

*Les greniers sont pleins : la ville vous pardonne plus longtemps.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/reserve-de-vivres.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Dans chaque secteur dans les murs, les deux premiers points de colère contre le défenseur ne comptent pas : chaque secteur porte `colere_epargnee`, que l'arbitre décompte avant d'ajouter à `colere`. La colère contre l'attaquant monte comme d'habitude. Sans effet dans un secteur dont les greniers ont brûlé (feu de niveau 3).

#### Cloches d'alarme — 4 points

*Les septuaires sonnent au premier bruit : votre premier assaut de nuit ne vous surprend pas.*

- **Pour** : le défenseur.
- **Dure** : une fois.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/cloches-d-alarme.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Au premier assaut donné de nuit contre un rempart, une porte ou un quai, l'attaquant n'a aucun bonus de surprise (pas de +2 au combat, pas de −2 aux batteries surprises) et l'alarme du château est donnée aussitôt. Servi après ce premier assaut de nuit.

### Renseignement et commandement

#### Plan volé — 10 points

*Vous lisez la feuille d'ordres adverse du premier tour avant d'écrire la vôtre.*

- **Pour** : les deux camps.
- **Dure** : le tour 1 seulement.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/plan-vole.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Au premier tour (le plan d'assaut s'il y en a un, sinon le premier tour d'ordres), le camp qui a l'atout reçoit la feuille de l'adversaire avant de rendre la sienne : la table la lui montre dès qu'elle est rendue, sans les buts ni les conditions. Si les deux camps ont un plan volé, ils s'annulent : personne ne lit rien. L'adversaire ne sait pas qu'il a été lu.

#### Faux roster — 7 points

*Deux troupes qui n'existent pas : feux de camp, bannières et bruit. Les éclaireurs adverses les voient.*

- **Pour** : les deux camps.
- **À désigner à l'achat** : Les deux leurres : un type de troupe et un secteur chacun.
- **Dure** : une fois par cible.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/faux-roster.svg`, sur le lieu ; vue par son camp.
- **Règle** : Deux pions qui n'existent pas figurent dans la vue de l'adversaire dès le rapport de ses éclaireurs avancés (observations « leurre », tenues par l'arbitre). Un leurre ne bouge pas, ne combat pas, ne tire pas. Il est éventé dès qu'une troupe adverse arrive à 250 m, ou qu'un dragon adverse le reconnaît de jour : l'arbitre retire alors l'observation et le dit.

#### Corbeaux interceptés — 7 points

*Les trois premiers tours, un ordre adverse tiré au hasard part avec un tour de retard.*

- **Pour** : les deux camps.
- **Dure** : les tours 1 à 3.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/corbeaux-interceptes.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Aux tours 1, 2 et 3, un ordre de l'adversaire, tiré au sort parmi ceux de sa feuille (le dossier du tour le désigne), part avec un tour de retard : l'unité suit son plan ou son ordre précédent en attendant. L'adversaire n'en sait rien : dans sa vue, l'ordre est « en route ». Un ordre donné à la voix, à une troupe que le chef a sous la main, n'est jamais retardé : on en tire un autre.

#### État-major rodé — 14 points

*Vos capitaines se comprennent à demi-mot : un ordre de plus par tour.*

- **Pour** : les deux camps.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/etat-major-rode.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Le chef de ce camp (le siège qui n'est le lieutenant de personne) donne un ordre de plus par tour, en approche comme en assaut. La table le compte toute seule. Sans effet en phase de plan, qui n'a pas de plafond.

#### Or des banquiers — 7 points

*Une part d'or : racheter une bande de mercenaires adverse, ou payer un test de moral raté.*

- **Pour** : les deux camps — jusqu'à 3 parts.
- **Dure** : une fois par part achetée.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/or-des-banquiers.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Chaque part se dépense une fois, au choix : (a) une offre de rachat à une troupe adverse soldée (manteaux d'or, marins, mercenaires ; jamais une garde de maison ni la Garde Royale), portée par un messager ou par le réseau : 2d6, 9+ elle quitte le combat et sort de la partie, 4 ou moins elle livre le porteur ; +1 si elle a perdu plus du quart des siens ; (b) un test de moral que vient de rater une de ses propres troupes est tenu pour réussi : la solde est payée sur-le-champ. Le compteur est dans le registre.

### Ciel et temps

#### Vhagar rappelé — 18 points

*Le corbeau est parti avant la bataille : Vhagar peut revenir dès un tour tiré en secret.*

- **Pour** : le défenseur.
- **Dure** : une fois.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/vhagar-rappele.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Le corbeau est parti avant la bataille, quel que soit le tirage « Où est Vhagar ». À partir du tour d'assaut tiré en secret (2d6 + 3, rangé dans `tirages.vhagar.rappel` et dans le registre), Vhagar arrive à la fin de tout tour où le défenseur l'ordonne, sans corbeau ni roukerie. Ni le défenseur ni l'attaquant ne connaissent ce tour : le défenseur sait seulement que le rappel est fait. Un dragon de l'attaquant en patrouille au nord le voit venir un tour avant.

#### Dragon affamé — 7 points

*Le bétail a été retiré des abords : un dragon adverse commence avec un point d'endurance en moins.*

- **Pour** : le défenseur.
- **À désigner à l'achat** : Le dragon affamé (sinon tiré au sort).
- **Dure** : toute la partie.
- **Secret** : l'adversaire le sait dès la mise en place.
- **Marque** : `pions/atouts/dragon-affame.svg`, sur le pion ; vue par son camp, l'adversaire.
- **Règle** : Ce dragon commence avec 1 point d'endurance en moins ; son maximum ne change pas. Il le retrouve en se nourrissant (deux tours, posé, près de bétail), mais il n'y a plus de bétail à moins d'une lieue des murs : il doit sortir de la carte pour cela et y passe un tour de plus.

#### Nuit sans lune — 7 points

*La première nuit est noire : tout se repère à demi-distance.*

- **Pour** : l'attaquant.
- **Dure** : une fois (la première nuit).
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/nuit-sans-lune.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Pendant la première nuit de la partie, toutes les distances de repérage sont divisées par deux, pour les deux camps (outils/atouts-info.mjs donne le facteur à outils/vues.mjs). Un dragon en vol ne se voit qu'à 1 500 m, et rien ne se compte juste hors du contact. L'arbitre marque l'atout servi à la première aube.

#### Brume sur la baie — 7 points

*Les deux premiers tours, la brume couvre l'eau : vos nefs ne se voient qu'à 250 m et les scorpions tirent mal.*

- **Pour** : l'attaquant.
- **Dure** : les tours 1 à 2.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/brume-sur-la-baie.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Aux tours 1 et 2, les navires ne se voient qu'à 250 m (au lieu de 3 000), et toute batterie de scorpions tire à −2 sur une cible au-dessus de l'eau ou des quais. La brume gêne aussi les nefs : un tir d'appui depuis une escadre se fait à −2.

#### Vent contraire — 4 points

*Les trois premiers tours, le vent souffle de terre : les nefs de l'ennemi vont à la rame.*

- **Pour** : le défenseur.
- **Dure** : les tours 1 à 3.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/vent-contraire.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Aux tours 1, 2 et 3, le vent est contraire aux nefs de l'attaquant : toute escadre se déplace à sa vitesse à la rame (5 km/h pour une escadre), et un débarquement prend un tour de plus. Le tirage du vent (chapitre 3) ne joue qu'à partir du tour 4.

#### Avant-garde en avance — 16 points

*L'avant-garde royale commence ses tentatives d'arrivée douze heures plus tôt.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/avant-garde-en-avance.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Le premier créneau où l'avant-garde royale peut arriver est avancé de douze heures. À partir de ce créneau, le jet horaire d'arrivée reste nécessaire : l'atout avance l'ouverture de la fenêtre, sans garantir l'arrivée à une heure précise.

### Handicaps

#### Chef retenu ailleurs — rend 12 points

*Handicap : votre second chef n'arrive qu'au tour 6. Rend 12 points.*

- **Pour** : les deux camps.
- **Dure** : les tours 1 à 5.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/chef-retenu-ailleurs.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Le second chef de ce camp (le siège lieutenant) est absent jusqu'au tour 6 : son pion est hors carte (`posture: absent`, `arrive_au_tour: 6`), son siège ne donne aucun ordre avant, et son dragon s'il en monte un n'est pas là non plus. Au début du tour 6, l'arbitre le remet à sa place de départ (`arrivee`). Le chef principal commande seul d'ici là.

#### Flotte en retard — rend 7 points

*Handicap : vos nefs, et ce qu'elles portent, n'arrivent qu'au tour 4. Rend 7 points.*

- **Pour** : l'attaquant.
- **Dure** : les tours 1 à 3.
- **Secret** : l'adversaire l'apprend quand l'atout joue (l'arbitre lance `reveler`).
- **Marque** : `pions/atouts/flotte-en-retard.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Toutes les nefs de ce camp, et les troupes à leur bord, sont absentes jusqu'au tour 4 (`posture: absent`, `arrive_au_tour: 4`). Au début du tour 4, l'arbitre les pose à leur place de départ (`arrivee`). D'ici là, le fleuve et la baie ne sont pas fermés.

#### Solde impayée — rend 7 points

*Handicap : vos troupes de qualité 3 ou moins testent leur moral à −1. Rend 7 points.*

- **Pour** : les deux camps.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/solde-impayee.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Toute troupe de ce camp de qualité 3 ou moins teste son moral à −1, toute la partie. Une part d'or des banquiers dépensée pour payer la solde lève le handicap pour la troupe payée.

#### Ville affamée — rend 10 points

*Handicap : la ville a faim et vous en veut déjà. Rend 10 points.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire le sait dès la mise en place.
- **Marque** : `pions/atouts/ville-affamee.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp, l'adversaire.
- **Règle** : Chaque secteur dans les murs commence avec une colère de 2 contre le défenseur. Une distribution de grain l'apaise comme d'habitude (−1), mais le défenseur n'a de quoi en faire que deux dans la partie.

#### Arsenal vide — rend 7 points

*Handicap : vos batteries n'ont que trois tirs chacune. Rend 7 points.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/arsenal-vide.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Chaque batterie de scorpions du défenseur n'a que trois tirs pour toute la partie (`tirs_restants`, que l'arbitre décompte à chaque passe de tir). À zéro, la batterie ne tire plus ; ses servants restent une troupe de 4 hommes par engin.

#### Avant-garde retardée — rend 8 points

*Handicap : l'avant-garde royale ne commence ses tentatives d'arrivée que douze heures plus tard. Rend 8 points.*

- **Pour** : le défenseur.
- **Dure** : toute la partie.
- **Secret** : l'adversaire ne l'apprend jamais par la règle : seulement s'il le déduit ou si un prisonnier parle.
- **Marque** : `pions/atouts/avant-garde-en-retard.svg`, dans le bandeau du camp (pas de place sur la carte) ; vue par son camp.
- **Règle** : Handicap : le premier créneau où l'avant-garde royale peut arriver est retardé de douze heures. À partir de ce créneau, le jet horaire d'arrivée reste nécessaire. Rend 8 points au budget de l'armée.
