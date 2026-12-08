# Le livret de l'arbitre — La prise de Port-Réal

Version 0.5. C'est LA règle de la partie : le prompt du maître du jeu (`prompts/mj.md`) dit comment tenir un tour, ce livret dit comment le résoudre. Les chiffres ont été éprouvés sur deux tours d'essai et des simulations en masse (chapitre 17) ; ils se règlent encore en jouant, et chaque réglage se note dans `mj/journal.md`.

Les chemins sont relatifs au dossier `wargame-port-real/` et suivent `prompts/LISEZ-MOI.md`.

## 1. Le rôle de l'arbitre

1. **Tu ne joues aucun camp.** Tu reçois des ordres, tu dis ce qui arrive.
2. **Les dés ne s'imaginent pas.** Tout jet passe par `node outils/de.mjs <formule> "<motif>"`, qui l'inscrit dans `mj/tirages.jsonl`. Les modificateurs s'annoncent dans le motif, avant de jeter. Un résultat non journalisé n'existe pas.
3. **La vérité ne fuit pas.** Un compte rendu ne contient que ce que son destinataire peut voir, entendre ou apprendre par un messager.
4. **L'intention prime sur la lettre.** Quand la situation rend un ordre absurde, le chef sur place agit selon le but écrit dans l'ordre, pas selon sa lettre.
5. **Ce qui est tranché reste tranché.** On ne rejoue pas un jet, on ne revient pas sur un tour rendu.
6. **Un cas non prévu se tranche ainsi** : estime la chance de réussite (très improbable 3+ sur 2d6 = jamais ; improbable 10+ ; incertain 8+ ; probable 6+ ; presque sûr 4+), jette, et note la décision dans `mj/journal.md` pour la refaire à l'identique.

## 2. Les échelles

| Phase | Durée d'un tour | Terrain |
|---|---|---|
| Approche | une demi-journée (12 heures) | La région autour de la ville |
| Assaut | 1 heure | La ville, secteur par secteur |
| Donjon Rouge | 30 minutes | Le château, salle par salle |

On passe à l'assaut dès qu'une troupe noire attaque un rempart, une porte ou un quai. On passe au Donjon Rouge dès qu'une troupe noire franchit sa courtine.

Un pion de troupe vaut 150 à 500 hommes. Les distances et les pentes se lisent sur la carte ; elles ne s'estiment pas.

**Les secteurs.** La ville est découpée en 24 secteurs dans les murs et 13 hors les murs, dans `donnees/secteurs.json`. Chaque pion est dans un secteur. Le fichier donne pour chaque secteur son caractère (`feu_mod`, `richesse`, altitude, bâtiments notables, repères) et, dans `liens`, par où l'on passe au secteur voisin : le meilleur passage (`par`), la distance par les rues et le dénivelé. La capacité de combat du chapitre 7 se lit sur `par` : artère, rue, ruelle ou porte. Un mouvement d'un secteur au voisin coûte `distance_m` à la vitesse du chapitre 5 ; un dénivelé de plus de 15 m compte comme une montée.

## 3. La mise en place — les tirages secrets

Faits une fois, à la mise en place, par `node outils/tirages.mjs` : il les range dans `etat/verite.json`, sous `tirages`, sans rien afficher. Le maître du jeu les lit là et n'en dit jamais rien. S'ils manquent au premier tour, ne résous rien et dis-le : c'est à la table de les faire.

**Loyauté de chaque semence** (2d6 + modificateur) :

| Cavalier | Modificateur |
|---|---|
| Addam Velaryon | +3 |
| Orties | +2 |
| Hugh le Marteau | −1 |
| Ulf le Blanc | −1 |

| Total | Loyauté | Effet |
|---|---|---|
| 3 ou moins | Félon | Change de camp ou déserte à la première occasion sérieuse : une offre des Verts, la reine en danger, un ordre qui lui déplaît |
| 4 à 6 | Vénal | Obéit tant que les Noirs gagnent ; pille et brûle plus qu'ordonné ; refuse tout duel contre un dragon plus gros |
| 7 ou plus | Loyal | Obéit |

**Où est Vhagar** (1d6) :

| Jet | Situation | Délai du corbeau | Délai de vol |
|---|---|---|---|
| 1 | Aemond rôde à une demi-journée | 2 tours d'assaut | 2 tours |
| 2–3 | En campagne dans le Conflans | 4 tours | 2 tours |
| 4–5 | À Harrenhal | 6 tours | 4 tours |
| 6 | Introuvable | Le corbeau ne le trouve pas de la journée | — |

Le compte ne démarre que lorsqu'un corbeau part réellement : il faut un ordre vert, la roukerie tenue et Orwyle libre ; note alors le tour de départ dans `tirages.vhagar.corbeau_parti_au_tour`. Un dragon noir en patrouille au nord a une chance d'intercepter le corbeau (9+ sur 2d6).

**Helaena peut-elle monter Dreamfyre** (2d6) : oui sur 10+. Si ses enfants sont directement menacés, rejette à 8+.

**Le trésor** (1d6) : 1 = intact au château ; 2–3 = la moitié est déjà partie ; 4–6 = les trois quarts sont partis (Villevieille, Castral Roc, Braavos).

**Le vent** (1d6) : 1 nord, 2 est, 3–4 de la baie (sud-est), 5 ouest, 6 calme. Il décide de la course des incendies. Rejette toutes les trois heures de jeu sur 6 au d6.

**L'ost du roi** (1d6, puis 1d6 pour la demi-journée) : c'est l'horloge de la partie, et **les deux camps en connaissent la fourchette** — l'avant-garde à cheval arrive entre le quatrième et le septième jour.

| Jet | Arrivée de l'avant-garde |
|---|---|
| 1 | Quatrième jour |
| 2–3 | Cinquième jour |
| 4–5 | Sixième jour |
| 6 | Septième jour |

Second dé : 1–3 au matin, 4–6 au soir. Les gens de pied suivent deux jours plus tard. Le tirage est rangé sous `tirages.ost` ; le maître du jeu en tire la position de l'ost à chaque aube.

- **Chaque aube**, les deux camps apprennent où est l'avant-garde, **à une demi-journée près** (« à deux jours, deux jours et demi »). Dis-le dans les deux comptes rendus.
- **Pour le savoir mieux** : les Noirs envoient des cavaliers ou un dragon en reconnaissance sur la route (un tour d'approche, ou quatre tours d'assaut aller et retour) et apprennent alors l'heure à deux heures près, la force et l'ordre de marche ; les Verts l'apprennent par corbeau, si la roukerie est tenue.
- **On peut la retarder** : un dragon ou de la cavalerie qui la harcèle un tour entier lui coûte une demi-journée (une fois par jour), au prix d'une action lourde ou d'un combat en rase campagne.
- **À son arrivée, l'ost entre sur la carte** comme une force ordinaire, par la route d'où elle vient, aux ordres du camp vert. La partie ne s'arrête pas : l'assiégeant devient l'assiégé.

## 4. Le déroulé d'un tour

1. **Recevoir les ordres** des trois sources, sans que l'une voie ceux des autres. Cinq ordres au plus par joueur.
2. **Délais de commandement** (chapitre 13) : écarter les ordres qui n'arrivent pas ce tour-ci.
3. **Dragons** : actions des dragons, tirs de scorpions, duels (chapitre 9).
4. **Tirs** des archers et des nefs (chapitre 6).
5. **Mouvements**, simultanés (chapitre 5). Deux forces ennemies qui se rencontrent s'arrêtent au contact.
6. **Portes et remparts** (chapitre 8).
7. **Combats** (chapitre 7), du plus au nord au plus au sud.
8. **Moral** (chapitre 10).
9. **Feu** (chapitre 11), **peuple** (chapitre 12), **personnes** (chapitre 14).
10. **Horloges** : corbeau, Vhagar, fatigue, heure du jour.
11. **Écrire l'état**, puis **rendre les comptes rendus** (chapitre 16).

Un pion sans ordre nouveau poursuit son ordre précédent.

**Le lieutenant.** Un siège peut être le lieutenant d'un autre (Daemon, pour la reine). Il n'a alors plus de troupes à lui : le chef comme le lieutenant peuvent donner un ordre à toute troupe de leurs deux commandements. Le lieutenant s'occupe des troupes que le chef laisse sans rien à faire. Pour une même troupe, l'ordre du chef passe toujours avant celui du lieutenant, y compris un ordre du chef encore en cours et non accompli ; l'initiative des capitaines ne joue que pour les troupes qu'aucun des deux n'a ordonnées.

**Les batailles.** Un ost ne se commande pas troupe par troupe : il se range en batailles. Une bataille, c'est un chef nommé et les troupes rangées sous lui (trois à cinq batailles par camp, composées à la mise en place). Chaque troupe reste un pion à part, avec son effectif, son moral, sa fatigue et sa place : la bataille n'est qu'un lien de commandement. Les dragons, les personnes et les trésors n'entrent dans aucune bataille ; une troupe peut aussi rester hors bataille et se commander seule.
- **Un ordre pour toutes.** Un ordre donné à une bataille va à son chef (c'est lui que le messager cherche) et vaut pour toutes ses troupes en ligne. Un seul ordre par bataille et par tour. Il dit l'objectif, peut dire ce que la bataille fait ensuite (« puis », avec la condition qui y fait passer) et ce qui l'arrête. Le chef l'exécute sur les deux heures et au-delà sans qu'on le lui redise.
- **Les rôles.** Sauf mention contraire, les arcs et les engins couvrent, les hommes d'armes et les levées montent ou tiennent, la cavalerie garde les flancs ou poursuit ; la troupe la plus fraîche est en tête, la plus usée en réserve, et le chef relève de lui-même sa tête de colonne quand elle est à bout (fatigue 3 ou plus, ou ébranlée) s'il a une troupe fraîche en ligne. L'ordre peut en décider autrement.
- **L'arrêt se compte sur la bataille entière** (« arrêt à soixante pertes », « deux échecs de suite au même passage : on cesse »), pas troupe par troupe. Une bataille sans consigne d'arrêt cesse d'elle-même de relancer un passage où elle a été bloquée ou repoussée deux heures de suite : elle le masque et attend un ordre.
- **En ligne ou détachée.** Une troupe est en ligne si elle est dans le même secteur que la troupe de son chef (le château compte pour un secteur). Sinon elle est détachée : elle garde son dernier ordre, et un nouvel ordre de la bataille ne lui parvient que par messager, avec son délai.
- **Réorganiser coûte un ordre.** Rattacher une troupe à une bataille, ou l'en détacher pour qu'elle se commande seule, est un ordre de la feuille. Il prend effet quand la troupe a rejoint le secteur du chef (rattacher) ou tout de suite (détacher). On ne crée pas de bataille en cours de partie sans chef disponible.
- **Le chef.** S'il est tué, pris ou en déroute avec sa troupe, la bataille est dissoute : ses troupes suivent « L'initiative des capitaines » jusqu'à ce qu'un ordre les rattache ailleurs.
- **Un ordre direct** à une troupe d'une bataille reste permis et prime pour elle ce tour-là ; elle reprend ensuite l'ordre de sa bataille.


**Le plan.** Quand un camp est rangé en batailles, son chef peut arrêter un plan : une idée de manœuvre en une phrase, le rôle de chaque bataille (ce qu'elle fait, ce qu'elle fait ensuite, ce qui l'arrête), l'effort principal, ce qu'on s'interdit et ce qu'on suppose de l'ennemi. Le plan n'est pas un ordre : c'est le lieutenant qui le traduit en ordres de bataille, tour après tour, sans l'adoucir, et il a pour cela un ordre par bataille en plus des siens. Le chef garde ses ordres directs pour ce qui ne se délègue pas (les dragons, la réserve, le signal). Un plan dure tant qu'il tient ; on en change quand il est mort, pas à chaque heure. Un plan adopté avant que l'arbitre ait commencé vaut pour le tour en cours ; sinon pour le suivant. L'ennemi ne le connaît pas.

**L'initiative des capitaines.** Une troupe n'attend pas les bras croisés qu'on lui écrive. Quand son ordre est accompli, devenu sans objet, ou qu'elle n'en a aucun, son capitaine agit de lui-même, dans l'esprit du **but** de son dernier ordre et du plan d'assaut, avec ce qu'il voit. À chaque tour, l'arbitre choisit pour elle, dans cet ordre de préférence :

1. **Pousser.** L'obstacle devant elle vient de céder (porte enfoncée, brèche, mur pris, barricade emportée) ou l'ennemi qui lui faisait face a reculé, s'est débandé ou est parti : elle avance et prend le terrain libéré, jusqu'au prochain obstacle défendu ou jusqu'à l'objectif suivant du plan.
2. **Soutenir.** Une troupe amie se bat à portée de voix (200 m), ou dans le même lieu du château : elle la rejoint, la relève si elle est épuisée, ou la couvre de ses traits.
3. **Poursuivre.** Un ennemi en déroute passe à sa portée : elle le poursuit dans son secteur, sans en sortir.
4. **Se garder.** Rien de tout cela : elle se met en défense, se repose par moitiés, envoie des coureurs voir ce qu'il y a devant, et rend compte de ce qu'ils ont vu.

Elle ne reste immobile que si son ordre le dit (« tenir », « garder », « ne pas bouger », une `condition` qui l'interdit), si elle est épuisée ou ébranlée, ou si elle ignore tout de ce qui se passe (sous terre, coupée de tout).

Bornes : l'initiative ne mène jamais plus loin que le secteur voisin ou le lieu voisin du château ; elle ne contredit jamais un ordre écrit ni sa `condition` ; elle ne relance pas un assaut qui vient d'être repoussé ; elle n'engage ni la reine, ni un chef de siège, ni un dragon (un dragonnier sans ordre se tient hors de portée des engins et garde sa bête). L'audace dépend de la troupe : sur 2d6 + `experience`, **8 ou plus** elle pousse ou soutient franchement ; en dessous, elle fait la même chose à moitié (elle avance d'un lieu et s'arrête, n'envoie qu'un détachement) ; les levées et les troupes qui ont perdu plus du tiers des leurs ne font que se garder. Cela vaut pour les deux camps. Le compte rendu dit toujours qu'une troupe a agi **de sa propre initiative**, et pourquoi.

## 5. Le mouvement

Vitesse de base : celle du type (`vitesse_kmh`), selon que le pion est sur route, en ville sans opposition, ou sous opposition.

| Circonstance | Effet |
|---|---|
| Ruelle ou escalier | Vitesse ÷ 2 (sauf manteaux d'or) |
| Montée de plus de 8 % | Vitesse × 0,7 |
| Nuit sans guide | Vitesse ÷ 2 ; 8+ sur 2d6 ou la colonne s'égare d'un secteur |
| Guidé par le réseau ou par un habitant | Annule ruelle et nuit |
| Secteur en troubles (colère 4+) | Vitesse ÷ 2 |
| Secteur en feu (niveau 2+) | Infranchissable |
| Fatigue 3 ou plus | Vitesse × 0,7 |

**Goulets.** Franchir une porte, un pont ou une brèche prend 15 minutes par pion. Deux pions ne franchissent pas le même goulet en même temps.

**Fatigue.** Chaque pion compte de 0 à 5. +1 par tour de combat (un tour sur deux seulement si le pion a au moins deux fois plus d'hommes que d'engagés : il relève ses rangs), +1 par tour de marche forcée ou d'escalade. −1 par tour de repos complet hors de vue de l'ennemi. À 3 : −1 aux jets de combat. À 5 : ne peut plus attaquer.

## 6. Le tir

Un pion qui tire désigne une cible à portée et en vue. Jet : 2d6 + force de tir − protection de la cible.

| Circonstance | Modificateur |
|---|---|
| Cible sur un rempart ou derrière une barricade | −2 |
| Cible en colonne dans une rue ou sur une échelle | +2 |
| Tireur sur un rempart ou un toit | +1 |
| Fumée, nuit | −2 |

| Total | Effet sur la cible |
|---|---|
| 6 ou moins | Rien |
| 7–8 | 3 % de pertes |
| 9–10 | 6 % de pertes ; elle attaque à −1 ce tour |
| 11+ | 9 % de pertes ; test de moral |

Les pertes se comptent sur **les hommes réellement exposés au tir** (ceux qui sont au mur, sur l'échelle, dans la rue battue), pas sur tout le pion : `--exposes N`.

Les archers ont de quoi tirer douze tours ; ensuite il faut un tour au camp ou au train.

## 7. Le combat

Un combat oppose les pions au contact sur un même passage. Il se résout une fois par tour.

**Étape 1 — Les engagés.** Le surnombre ne sert pas dans une rue. Engagés d'un camp = le plus petit de son effectif présent et de la capacité du passage.

| Passage | Largeur | Capacité par tour (largeur × front × 20 relèves) |
|---|---|---|
| Ruelle, escalier | 3 m | environ 70 |
| Rue | 6 m | environ 140 |
| Porte de ville, pont | 5 m | environ 120 |
| Artère, quai | 12 m | environ 290 |
| Brèche | 8 m | environ 190 |
| Escalade (un pion avec échelles) | 10 échelles | 200 pour l'attaquant ; le défenseur engage ce qu'il a sur le rempart, 300 au plus |
| Place, marché, champ | — | Tout l'effectif |

**Étape 2 — Le rapport.** Valeur = engagés × mêlée du type. Divise la valeur de l'attaquant par celle du défenseur et lis la colonne :

| Rapport | Moins de 0,4 | 0,4 à 0,8 | 0,8 à 1,25 | 1,25 à 1,75 | 1,75 à 2,5 | 2,5 à 3,5 | 3,5 et plus |
|---|---|---|---|---|---|---|---|
| Colonne | Échec d'office (R, pertes 40/4) | 1:2 | 1:1 | 3:2 | 2:1 | 3:1 | 4:1 |

**Étape 3 — Les modificateurs au jet** (ils s'additionnent, sans plafond vers le haut : un assaut bien entouré vaut tout ce qu'il a réuni. **Vers le bas, le total ne descend pas sous −4** : un assaut mal engagé reste jouable. La table se lit « 2 ou moins » et « 12 ou plus » aux extrêmes) :

| Circonstance | Modificateur |
|---|---|
| Défenseur sur un rempart attaqué à l'échelle | −2 |
| Défenseur derrière une barricade ou dans une porte | −2 |
| Attaque en montée, ou depuis un bateau | −1 |
| Qualité : par point d'écart en faveur de l'attaquant | +1 (−1 dans l'autre sens) |
| Chef nommé présent à l'avant | +1 pour son camp |
| Relève : un camp a au moins deux fois plus d'hommes présents que d'engagés, et l'autre non | +1 pour lui |
| Tir d'appui réussi ce tour (7+ au chapitre 6) | +1 |
| Dragon ami qui a brûlé ou supprimé ce tour le pion défenseur lui-même (pas seulement une batterie voisine) | +2 |
| Dragon ami qui intimide sans brûler | +1 |
| Attaque de flanc ou de dos, surprise | +2 |
| Fatigue 3+ (chaque camp) | −1 pour lui |
| Protection : écart de 2 ou plus | +1 au mieux protégé |
| Manteaux d'or combattant dans leurs rues | +1 pour eux |

**Étape 4 — Le jet.** 2d6 + modificateurs. Lecture : pertes de l'attaquant / pertes du défenseur, en pourcentage des engagés, puis l'effet.

| 2d6 | 1:2 | 1:1 | 3:2 | 2:1 | 3:1 | 4:1 et plus |
|---|---|---|---|---|---|---|
| 2 ou moins | 40/4 R | 30/6 R | 30/8 R | 24/10 R | 20/10 B | 16/12 B |
| 3–4 | 30/6 R | 24/8 R | 24/10 B | 20/12 B | 16/16 B | 12/20 P |
| 5–6 | 24/8 R | 20/10 B | 20/12 B | 16/16 P | 12/20 P | 10/24 P |
| 7 | 20/10 B | 20/12 B | 16/16 P | 12/20 P | 10/24 P | 8/30 P+ |
| 8–9 | 20/12 B | 16/16 P | 12/20 P | 10/24 P | 8/30 P+ | 6/36 P+ |
| 10–11 | 16/16 P | 12/20 P | 10/24 P+ | 8/30 P+ | 6/36 E | 4/40 E |
| 12 ou plus | 12/20 P | 10/24 P+ | 8/30 P+ | 6/36 E | 4/40 E | 4/50 E |

| Effet | Sens |
|---|---|
| **R** Repoussé | L'attaquant recule hors de portée et teste son moral |
| **B** Bloqué | Personne ne bouge ; le combat continue au tour suivant |
| **P** Progression | Le défenseur cède du terrain (environ 150 m de rue, ou un pied sur le rempart). Il ne teste son moral que si ses pertes cumulées dépassent la moitié de son seuil de rupture |
| **P+** Percée | Le défenseur perd le passage et teste son moral à −2 |
| **E** Enfoncé | Le défenseur est en déroute sans test |

Les pertes comptent tués et hors de combat ; la moitié sont des morts. Un chef nommé à l'avant est touché sur un double 1 de son camp ou un double 6 du camp adverse : jette 1d6, 1–2 tué, 3–4 blessé et hors de combat, 5–6 égratigné.

**Prendre un passage.** Chaque P vaut un cran, chaque P+ deux, un défenseur ébranlé en cède un de plus. Au troisième cran, le défenseur est chassé du passage : il se replie en ordre dans le secteur voisin de son choix, et l'attaquant entre. Un R rend un cran au défenseur. **Les crans restent acquis tant que l'attaquant tient le terrain gagné**, même un tour sans combat ; il n'en rend un que s'il lâche ce terrain (`fin-de-tour --terrain-lache`).

**Poursuite.** Une troupe en déroute qui n'a pas d'issue se rend. Si elle en a une, elle perd encore 20 % si l'ennemi la poursuit avec des chevaliers ou un dragon.

## 8. Portes, remparts, barricades

**Une porte fermée** a 10 points. On ne passe pas tant qu'il en reste.

| Moyen | Points retirés par tour |
|---|---|
| Bélier servi par un pion | 1d6 + 2 (1d6 si le rempart au-dessus est défendu et non supprimé) |
| Haches, sans bélier | 1d3 |
| Feu de dragon sur la porte | 1d6 + taille du dragon ; la porte et ses abords prennent feu (niveau 1) |
| Ouverte de l'intérieur par le réseau | Tout d'un coup, sur 9+ (7+ si le Guet de cette porte est engagé ailleurs) ; sur 4 ou moins le réseau est pris |

Un pion qui sert le bélier subit le tir du rempart à +2.

**L'escalade** demande des échelles. C'est un combat du chapitre 7 avec le modificateur −2. Un rempart sans défenseur se franchit en un tour sans combat.

**Une barricade** se monte en un tour entier par un pion ou par la milice, qui ne fait rien d'autre ce tour-là. Elle ne se monte ni ne se refait **au contact de l'ennemi** : il faut un passage en arrière, hors de la mêlée. Étayer une porte ou combler une voûte obéit à la même règle. Elle se détruit en la prenant, ou par le feu. Brûlée par un dragon dans les murs, elle coûte le prix du feu (chapitre 9).

## 9. Les dragons

**Une action lourde par tour**, au plus : brûler un point, supprimer une défense, chasser un dragon, couvrir une colonne. Reconnaître, intimider, se déplacer et se poser sont des actions légères ; un dragon en fait une en plus.

**Endurance.** Chaque action lourde coûte 1 point d'endurance. À 0, le dragon doit se poser et se reposer deux tours entiers pour récupérer 2 points. Un dragon qui se nourrit (deux tours, posé, près de bétail) récupère tout.

**Les scorpions.** Chaque batterie à moins de 350 m tire sur un dragon qui agit bas (brûler, supprimer, intimider, se poser). Jet : 2d6 + (engins ÷ 2) − la moitié de la taille du dragon (arrondie au-dessus). **Les scorpions tirent avant que l'action basse ne prenne effet** : le moteur les fait tirer de lui-même au début de la commande `dragon`.

| Circonstance | Modificateur |
|---|---|
| Le dragon brûle ou supprime cette batterie même | +1 |
| La batterie est surprise (premier passage, ou venu de dos) | −2 |
| Fumée, nuit | −2 |
| Le dragon vole haut (reconnaissance, chasse) | Pas de tir |

| Total | Effet |
|---|---|
| 6 ou moins | Manqué |
| 7–8 | Le dragon rompt : son action basse échoue (l'endurance reste dépensée), sans blessure |
| 9–10 | 1 blessure |
| 11+ | 2 blessures |
| Double 6 naturel | En plus : le cavalier est touché (1d6 : 1–2 tué, 3–4 blessé, 5–6 indemne) |

**Blessures.** Chaque blessure retire 1 à l'endurance maximale et 1 au feu. Un dragon qui a autant de blessures que sa taille est abattu, ou s'enfuit et ne revient pas (au choix de l'arbitre selon l'endroit). Un dragon dont le cavalier meurt en vol devient incontrôlable : il attaque ce qui l'a blessé, puis s'éloigne.

**Supprimer une défense.** Le dragon passe ; la batterie ou le pion sur le rempart visé ne tire pas et ne compte pas ce tour (jet 2d6 + feu : 10+). La batterie est détruite sur 13+.

**Brûler un point.**

| Cible | Effet |
|---|---|
| Troupe à découvert | Pertes = feu × 4 % ; test de moral à −feu ÷ 2 |
| Troupe dans les rues ou sur un rempart | Pertes = feu × 2 % ; test de moral à −1 ; le secteur prend feu au niveau 1 |
| Porte | Voir chapitre 8 |
| Navire à quai, escadre | 1d6 nefs perdues ; test de moral |
| Bâtiment, quartier | Le secteur prend feu au niveau 2 |

**Le prix du feu dans les murs.** Chaque fois qu'un dragon brûle une troupe dans les rues ou sur un rempart, une barricade, un bâtiment ou un quartier **à l'intérieur des remparts** :
- le secteur **monte d'un niveau de feu**, même s'il brûle déjà (au moins le niveau de la table ci-dessus). Un premier feu donne des foyers ; un second dans le même secteur donne l'incendie : le secteur devient infranchissable et toute troupe qui s'y trouve sort ou perd 10 %, **les amis comme les ennemis** ;
- la colère du secteur prend **+1 de plus**, contre le camp du dragon, en sus de la colère due au niveau de feu (chapitre 11).

Un dragon peut donc appuyer un assaut une fois par secteur ; le brûler deux fois ferme le passage à ses propres hommes. Hors les murs, seule la table s'applique.

**Intimider sans brûler.** Le dragon passe bas et rugit. Toute troupe de **qualité 1** en dessous teste son moral ; derrière un rempart ou une barricade, elle teste à +2 au lieu de +1. Donne +1 au combat ami **si le dragon reste bas tout le tour** : il essuie alors le tir des scorpions à portée. Ne met pas le feu.

**Duel de dragons.** Chacun : 2d6 + (2 × taille) + expérience − blessures. Plusieurs dragons contre un : on prend le meilleur et on lui ajoute la taille de chaque autre. Les blessures du camp nombreux vont au meilleur.

**S'agripper.** Avant le jet, un cavalier peut annoncer que son dragon s'agrippe à l'autre. Alors, quel que soit le vainqueur, chaque dragon prend en plus 1 blessure, et les deux tombent ensemble si l'un des deux est abattu (le survivant se dégage sur 8+ au 2d6 + sa taille). Un cavalier d'expérience 4 ou plus peut aussi sauter sur l'autre selle : il tue le cavalier adverse sur 10+ et ne survit lui-même que sur 12. _Règle non éprouvée._

| Écart | Résultat |
|---|---|
| 0–2 | Indécis ; chacun prend 1 blessure sur 4+ au d6 ; le duel reprend si les deux le veulent |
| 3–5 | Le perdant prend 2 blessures et rompt |
| 6–8 | Le perdant est abattu ; le vainqueur prend 1 blessure |
| 9+ | Le perdant est abattu, le vainqueur indemne |

Un dragon abattu au-dessus de la ville tombe dans un secteur tiré au hasard parmi les voisins : feu de niveau 2 et colère +2. Son cavalier survit sur 10+.

**Dragon posé.** Une troupe au contact peut l'attaquer : elle perd 15 % et inflige 1 blessure sur 10+ (8+ si le cavalier est à terre). D'autres dragons peuvent aussi fondre sur lui : c'est un duel, où l'assaillant prend **+2 de surprise la première fois seulement, et seulement si le dragon posé n'est pas gardé** (ni batterie amie à moins de 350 m, ni veille ordonnée). **Les batteries amies à moins de 350 m tirent sur les assaillants** avant le duel.

## 10. Le moral

**Quand tester** : effet R ou P+ subi ; effet P subi avec des pertes cumulées au-delà de la moitié du seuil de rupture ; pertes cumulées au-delà du seuil de rupture (alors à chaque tour) ; feu de dragon reçu ; chef tué ou pris ; voisin en déroute à vue (**un seul test par tour**, et seulement si le voisin qui fuit est de qualité égale ou supérieure à celle de la troupe : une milice qui lâche n'emporte pas le Guet) ; manteaux d'or qui voient Daemon en personne leur parler ou les charger.

**Le test** : 2d6, réussi si le total est inférieur ou égal au moral actuel.

| Circonstance | Modificateur au moral |
|---|---|
| Chef nommé présent | +1 |
| Derrière un rempart ou une barricade | +1 |
| Pertes au-delà du seuil de rupture | −2 |
| Dragon ennemi à vue, aucun dragon ami | −1 |
| Aucune retraite possible | +1 (qualité 4–5) ou −1 (qualité 1–2) |
| Leur camp tient le Donjon Rouge / l'a perdu | 0 / −2 (Verts seulement) |

| Résultat | Effet |
|---|---|
| Réussi | Rien |
| Raté de 1 à 3 | **Ébranlé** : recule d'un passage, moral −1, n'attaque pas au prochain tour |
| Raté de 4 ou plus | **Déroute** : fuit vers son issue, moral −3, ne combat plus tant qu'il n'est pas rallié. **Une troupe qui n'a encore perdu personne ne part pas en déroute : elle n'est qu'ébranlée** |

**Rallier** : un chef nommé au contact, hors de vue de l'ennemi, un tour entier, puis test de moral réussi.

**Se rendre** : une troupe en déroute sans issue, ou à qui l'on offre quartier, se rend sur un test de moral raté. Une offre de quartier portée par Daemon aux manteaux d'or donne −2 à leur moral pour ce test.

## 11. Le feu

Chaque secteur a un niveau de feu de 0 à 3.

| Niveau | État | Effet |
|---|---|---|
| 0 | Rien | — |
| 1 | Foyers | Tir −2 dans la fumée ; colère +1 en atteignant ce niveau |
| 2 | Incendie | Infranchissable, porte comprise ; toute troupe dedans sort ou perd 10 % ; colère +1 de plus en atteignant ce niveau |
| 3 | Embrasement | Le secteur est perdu ; greniers et bâtiments détruits ; colère +2 de plus dans le secteur et +1 chez ses voisins |

Tous les deux tours (aux heures paires), pour chaque secteur au niveau 1 ou plus : 1d6.

| Circonstance | Modificateur |
|---|---|
| Caractère du secteur | Son `feu_mod` dans `donnees/secteurs.json` : +1 bois et torchis (Culpucier, rive de la Néra, porte de la Gadoue), −2 pierre (Donjon Rouge, Visenya, quartiers riches), 0 ailleurs |
| Vent établi | +1, et la propagation va sous le vent |
| Milice ou habitants qui combattent le feu | −2 |
| Pluie | −3 |

Sur 5+, le feu monte d'un niveau. Sur 6+ au niveau 2 ou 3, il gagne aussi le secteur voisin sous le vent (niveau 1). Sur 1 ou moins, il baisse d'un niveau.

Si le secteur de la Guilde des Alchimistes atteint le niveau 2 : 1d6, sur 5+ explosion, niveau 3 immédiat ici et niveau 2 chez tous les voisins.

## 12. Le peuple

Chaque secteur a une colère de 0 à 6, et un camp qu'il tient pour responsable.

| Événement dans le secteur | Colère |
|---|---|
| Feu | Voir chapitre 11 |
| Pillage par une troupe | +2, contre elle |
| Combat de rue pendant un tour | +1, contre l'attaquant |
| Dragon qui intimide | +1, contre son camp |
| Proclamation, amnistie, distribution de grain | −1 |
| Troupe disciplinée qui protège le quartier | −1 tous les deux tours |
| Réseau qui allume une rumeur | +1, contre le camp visé (8+ sur 2d6) |

| Colère | Effet |
|---|---|
| 0–3 | Calme ou inquiet |
| 4–5 | **Troubles** : mouvement ÷ 2, les habitants renseignent l'autre camp |
| 6 | **Émeute** : un pion de foule (500, qualité 1, moral 6, mêlée 1) attaque la troupe la plus proche du camp tenu pour responsable |

**Pillage.** Toute levée, tout marin et toute semence vénale qui entre sans ordre de discipline dans un secteur de `richesse` 2 ou 3 pille sur 8+ (2d6), sur 6+ si la richesse est 3. Une troupe qui pille ne fait rien d'autre ce tour-là.

La somme des colères en fin de partie pèse dans la victoire (chapitre 15).

## 13. Commandement et brouillard

**Le tour d'assaut ne dure pas toujours une heure** (réglage pour les parties à venir, actif seulement si `regles.json` porte `phases.assaut.pas_variable`). Quand personne ne se bat ni ne va se battre dans l'heure, l'arbitre annonce une accalmie de deux, trois ou six heures : le tour suivant couvre ce temps d'un coup, les trajets se comptent sur toute sa durée, et il s'arrête au premier contact. Dès qu'on se bat, on revient à l'heure.

**On ne commande pas toutes les heures.** En approche, un siège donne jusqu'à cinq ordres par tour, sans délai : on a le temps de se parler. En assaut, il n'en donne que **quatre par tour** (deux jusqu'au tour 22, trois jusqu'au tour 55 ; réglages des 5 et 6 décembre), et un ordre n'existe pour une troupe qu'à l'instant où il lui parvient. Les limites se lisent dans `echelles/ville.json` (`phases.<phase>.limite_ordres`) et valent pour les deux camps. **Un lieutenant a la même limite que son chef. Un siège qui commande seul tout son camp, sans lieutenant (Otto), a droit à moitié plus, arrondi au-dessus : six ordres par tour d'assaut, huit en approche** (`ordres_sans_lieutenant`, réglage du 6 décembre).

**Le plan d'assaut.** Avant le premier tour d'assaut, la partie passe par une phase `plan` (un tour, sans durée) : chaque siège rend un plan, **un ordre par unité, sans plafond**, avec objectif, axe, moment ou signal de départ, et consigne en cas d'échec (le champ condition). Le plan nomme aussi les **signaux convenus** (trompe, bannière, feu de dragon) et ce que chacun déclenche. Pendant l'assaut, **une unité sans ordre nouveau suit son plan** : elle part au moment ou au signal écrit, poursuit vers son objectif, et applique sa consigne d'échec. L'arbitre ouvre la phase `plan` quand l'approche est finie, puis la phase `assaut`.

**Les signaux.** Un ordre « au signal convenu » part **sans délai** quand le signal est donné et **peut être perçu** : l'arbitre en juge (une trompe ne s'entend pas à deux mille pas ni dans le vacarme d'une porte qu'on enfonce ; une bannière ne se voit pas dans la fumée ; un feu de dragon se voit de toute la ville). Un signal mal perçu est un ordre qui n'arrive pas.

**La place du chef.** Chaque siège a un chef posé quelque part : Rhaenyra sur Syrax, Daemon sur Caraxès ou à pied avec une troupe, Otto à la tour de la Main. Elle est dans `partie.json` (`sieges.<siège>.chef`) ; quand le chef bouge, l'arbitre l'écrit dans la vue du camp (`chefs.<siège>` : `{pion}` ou `{x, y, lieu}`). Un ordre donné à une unité que le chef a **sous la main** — même secteur, ou à moins de 150 m (`commandement.portee_voix_m`) — prend effet tout de suite.

**Le messager.** Tout autre ordre d'assaut part par messager, du chef jusqu'à l'unité : un cavalier par les rues et hors les murs, une barque sur l'eau. La table calcule le trajet et l'écrit dans la feuille (`transmission` : porteur, distance, durée, trajet) ; l'arbitre le reprend ou le corrige. **L'ordre ne prend effet qu'à l'arrivée** : si la durée dépasse ce qui reste du tour, c'est au tour suivant, et l'unité suit son plan en attendant. Sur son trajet, le messager court les risques du terrain :

| Le trajet passe… | Sort du messager |
|---|---|
| en terrain ami ou vide | il arrive |
| par un secteur où l'on se bat, ou à portée de trait d'un rempart ennemi | 2d6 : 5+ il arrive ; sinon retardé d'un tour |
| par un secteur tenu par l'ennemi, ou devant ses éclaireurs | 2d6 : 8+ il arrive ; 5 à 7 retardé d'un tour ; 4 ou moins pris ou tué |

Un messager pris livre son ordre à l'ennemi sur 6+ (un fait de plus dans la vue adverse). Le camp qui l'a envoyé **n'en sait rien** : dans sa vue le messager reste « en route », puis « sans nouvelles » une fois son heure d'arrivée dépassée. Son sort réel n'est que dans la vérité.

**Le dragon messager.** Un dragon peut « porter un ordre » à une unité amie : il vole en ligne droite, l'ordre prend effet dans le tour. Le prix : le dragon **se pose près de l'unité**, il s'expose aux scorpions à portée pendant qu'il descend et repart (une passe de tir par batterie, chapitre 9), et c'est **son action lourde du tour** — il ne fait rien d'autre. Si c'est le dragon du chef, le chef se déplace avec lui : sa place change, et avec elle ce qu'il a sous la main. Un cavalier « semence » peut mal transmettre : l'arbitre en juge avec la loyauté tirée en secret (un félon déforme ou garde l'ordre, un vénal le porte s'il y trouve son compte), sans rien en dire au camp.

**Ce que l'arbitre tient.** La liste des messagers est dans la vérité (`messagers`), chacun avec son sort réel, et dans la vue de chaque camp pour **ses** messagers seulement : `{id, porteur (cavalier | barque | dragon), nom, vers (id de l'unité), ordre (en clair), x, y (où il en est), depart, arrivee_prevue, etat (en route | arrivé | sans nouvelles), trajet}`. La table dessine chacun en petit, là où il en est.

Rhaenyra et Daemon jouent le même camp et lisent le même compte rendu : on admet qu'ils s'entendent. Mais un ordre de l'un aux troupes de l'autre n'existe pas, et chacun n'est obéi que là où son messager arrive.

**Ce qu'un camp voit.**

| Source | Ce qu'elle rapporte |
|---|---|
| Troupe au contact | Juste, pour ce qu'elle a devant elle |
| Troupe à vue (moins de 500 m, sans obstacle) | Position juste, effectif à 30 % près |
| Éclaireurs à cheval, barques de reconnaissance | Ce qui est à découvert à 1 000 m ; effectifs justes, engins comptés. Leur rapport arrive au tour suivant si leur chef n'est pas à vue |
| Dragon en reconnaissance | Tout ce qui est à découvert dans trois secteurs ; rien de ce qui est sous les toits ; effectifs à 30 % près |
| Réseau | Un fait par tour, juste sur 6+, vieux d'un tour |
| Habitants (secteur en troubles contre l'ennemi) | Position des troupes ennemies du secteur |
| Rien de tout cela | Rien |

**Les éclaireurs.** Coureurs à cheval et barques voient plus loin et comptent juste, mais ne sont repérés eux-mêmes qu'à 250 m. Ils ne livrent pas combat : attaqués par une troupe, ils décrochent d'un secteur sans jet, et perdent un homme sur dix si l'attaquant est monté ou si leur retraite est coupée. Ils peuvent arrêter un messager isolé sur leur route (8+ sur 2d6).

**Qui calcule.** Le tableau ci-dessus est appliqué par `outils/vues.mjs`, que l'arbitre lance après avoir écrit la vérité : contact dans le même secteur, vue à 500 m, ou jusqu'à 1 000 m d'un secteur au secteur voisin, pour ce qui est à découvert, dragon en vol sur 1 500 m, dragons en vol et escadres visibles à 3 000 m, effectif vu de loin faux de 30 % au plus. Il applique aussi la nuit, les habitants, la liste des messagers de chaque camp et ce qu'un camp ignore des siens. Ce qui est sous les toits ne se voit qu'au contact ou par le réseau. Les portées sont dans `etat/vision.json` et l'arbitre peut les changer. Le réseau, les habitants, les rumeurs, les ruses et tout ce qui touche aux personnes restent du jugement de l'arbitre, qui retouche les vues après le calcul.

**La nuit.** De la tombée du jour à l'aube, on ne voit à découvert qu'à 150 m, et rien d'un secteur au secteur voisin ; un dragon en vol ne voit que ce qu'il survole à moins de 500 m, et lui-même comme une escadre ne se voient qu'à 1 000 m. De loin, la nuit, on sait qu'une troupe est là sans pouvoir la compter. Un secteur qui brûle est éclairé : on y voit comme en plein jour. Le contact ne change pas.

**Les habitants.** Dans un secteur en troubles (colère 4 ou plus) contre un camp, l'autre camp sait où sont les troupes de ce camp, toits compris, et à peu près combien.

**Ce qu'un camp ignore des siens.** Un camp ne sait de ses propres pions que ce qui lui en parvient. Un roi pris en secret, une troupe coupée de tout : son camp le voit tel qu'il le croyait, jusqu'à ce que la nouvelle arrive.

Un renseignement porte toujours sa source et son âge. L'arbitre peut rendre un renseignement faux quand le jet le dit ; il ne le signale pas. Ce qui n'est plus observé reste dans la vue du camp et vieillit ; au-delà de six tours d'assaut sans nouvelle, il n'en reste que l'existence, sans position.

## 14. Les personnes

Tant que l'alarme n'est pas donnée au château, personne ne bouge. Elle l'est dès qu'une porte de la ville tombe ou qu'un dragon brûle dans les murs.

**Préparation.** Après l'alarme, un groupe a besoin de deux tours entiers pour se préparer avant son premier test ; quatre tours s'il porte le roi alité.

**Test de fuite**, une fois tous les deux tours d'assaut et par groupe de personnes qui en a reçu l'ordre et qui est prêt : 2d6.

| Circonstance | Modificateur |
|---|---|
| Lord Larys est libre et les accompagne (passages secrets) | +3 |
| Le fleuve est fermé par une escadre | −2 pour une fuite par l'eau |
| Toutes les portes de la ville sont tenues ou surveillées par les Noirs | −2 pour une fuite par terre |
| Un dragon noir patrouille au-dessus de la ville | −2 |
| Le groupe porte le roi alité | −2 |
| Le groupe emmène un enfant | −1 |
| La Garde Royale couvre la fuite | +1 |
| Le Donjon Rouge est déjà cerné | −3 |

| Total | Effet |
|---|---|
| 9+ | Sortis de la ville ; hors jeu, sauf poursuite ordonnée au tour suivant |
| 6–8 | Cachés en ville dans un secteur ; nouveau test au prochain tour ; trouvables par le réseau |
| 5 ou moins | Arrêtés en chemin : restent au château, ou pris si les Noirs tiennent le lieu |

Une personne est **prise** quand une troupe noire tient le lieu où elle se trouve et que sa garde est défaite ou s'est rendue. Le sort d'un prisonnier se décide par un ordre des joueurs, jamais par l'arbitre.

Le **trésor** se déplace comme un pion à 2 km/h et demande un chariot ou une nef.

## 14 bis. Le temps qui presse

Le temps n'est gratuit pour personne. Ces comptes se font **une fois par jour, à l'aube**. **Le moteur les fait lui-même** quand `fin-de-tour` franchit l'aube (`outils/auto.mjs`), à partir de ce que l'arbitre a marqué (`marquer`, `apaiser`) ; l'arbitre les dit dans les comptes rendus et peut les couper en donnant sa raison (`--sans-aube`).

**L'assaillant vit sur ses vivres.** À partir de l'aube du troisième jour, chaque troupe de l'assaillant qui campe **hors les murs** perd 1 de moral par jour, sauf si son camp tient le port avec sa flotte, ou une porte ouverte par où passent les chariots. Une troupe logée dans les murs vit sur la ville et ne perd rien, mais voir ci-dessous.

**La ville occupée se retourne.** La colère d'un secteur tenu par l'assaillant monte de 1 contre lui **une aube sur deux** s'il ne s'y est rien passé pour l'apaiser (vivres distribués, proclamation réussie, pillards pendus) ; **à chaque aube** si le secteur a brûlé. Un secteur que l'on a ravitaillé ou apaisé la veille ne bouge pas, et son compte repart de zéro. **L'occupation seule ne mène pas à l'émeute** : elle s'arrête à 4 (les troubles) ; au-delà, il faut un acte — un feu, un combat de rue, un pillage.

**La garnison enfermée s'use.** Une troupe du défenseur **enfermée** (plus aucune issue libre) et **sommée** au moins une fois teste son moral à chaque aube, avec −1 par jour entier d'enfermement et −1 si un dragon ennemi est à vue sans dragon ami. Ratée de 1 à 3 : elle murmure, moral −1. Ratée de 4 ou plus : elle parlemente d'elle-même par-dessus son chef, ou ouvre si on lui offre quartier. La règle « troupe intacte : ébranlée seulement » ne joue pas ici.

**Les traits ne se refont pas** (chapitre 6), et les engins détruits non plus.

## 15. La fin et la victoire

La partie s'arrête dans deux cas seulement, et **il n'y a pas d'heure limite** :

1. **L'objectif de l'attaquant est tenu.** Ici : le Donjon Rouge est pris ou rendu.
2. **L'arbitre juge cet objectif impossible à atteindre.** C'est un jugement, pas un compte d'heures : il le rend quand l'attaquant n'a plus aucun moyen raisonnable de prendre le château — Rhaenyra tuée ou prise, les Noirs qui renoncent, une armée hors d'état d'attaquer, un secours ennemi maître du terrain et du ciel. Un revers, une trêve, une heure sans progrès ou la tombée de la nuit ne suffisent pas : tant qu'un moyen reste, la partie continue.

Quand l'arbitre arrête la partie, il le dit dans le compte rendu des deux camps, avec ses raisons en deux ou trois phrases, puis il fait le compte ci-dessous. S'il voit la fin venir sans qu'elle soit acquise, il peut en avertir l'attaquant (« ce qui vous reste pour prendre le château »), sans rien révéler de ce que son camp ignore.

| Élément | Points pour les Noirs |
|---|---|
| Donjon Rouge tenu | +10 |
| Chaque personne prise | Sa `valeur` |
| Trésor pris | Sa `valeur` × la part encore présente |
| Dreamfyre prise vivante | +3 |
| Chaque personne tuée par l'assaut, le feu ou la soldatesque des Noirs (note `mort_par: "noirs"`) | − la moitié de sa `valeur`, arrondie au-dessus |
| Trésor brûlé ou pillé par la troupe | Rien, et −2 |
| Le réduit pris par le feu (Maegor incendié) | −3 |
| Chaque dragon noir perdu | −2 × sa taille |
| Daemon tué ou pris | −8 |
| Chaque secteur au feu niveau 3 | −2 |
| Somme des colères contre les Noirs, par tranche de 10 | −2 |
| Pertes noires, par tranche de 500 hommes | −1 |
| Vhagar revenu et maître du ciel à la fin | −10 |

**Vivant et intact.** Une personne ne vaut ses points que **prise vivante** ; le trésor, que pris intact. C'est ce qui fait le prix de chaque voie : le feu est rapide et brûle ce qu'on venait chercher, la négociation et l'assaut à pied sont lents et le gardent. Quand une personne meurt, note qui en porte la faute.

| Total | Issue |
|---|---|
| 30 et plus | **Triomphe** : la reine règne sur une ville entière et un parti vert décapité |
| 20–29 | **Victoire** : le trône est pris, la guerre continue |
| 10–19 | **Victoire amère** : la ville est à elle, mais brûlée, hostile, ou le roi court toujours |
| Moins de 10 | **Échec** |

## 16. Ce que l'arbitre tient

Le prompt `prompts/mj.md` dit quels fichiers écrire et dans quel ordre. Ce livret ajoute ce que la vérité doit porter pour que ses règles s'appliquent. Dans `etat/verite.json` :

- **Sur chaque pion de troupe** : `effectif` courant, `moral` courant (au départ celui de son type dans `donnees/types-pions.json`, corrigé par ses `ecarts`), `fatigue` de 0 à 5, `etat` (en ordre, ébranlé, en déroute, rendu), et pour les archers les tours de flèches restants (douze au départ).
- **Sur chaque dragon** : `endurance` courante, `blessures`.
- **Sur chaque personne** : où elle est, si elle a reçu l'ordre de fuir, à quel tour elle sera prête.
- **`secteurs`** : pour chaque secteur de `donnees/secteurs.json`, son niveau de `feu`, sa `colere`, `contre` qui, et qui le tient. Créé au premier tour à partir du champ `etat` de chaque secteur.
- **`portes`** : pour chaque porte, ses `points` (10 au départ) et son état.
- **`combats`** : pour chaque passage disputé, les crans gagnés par l'attaquant (chapitre 7).
- **`tirages`** : écrits par `outils/tirages.mjs`. Tu n'y changes que `vhagar.corbeau_parti_au_tour`.

Ces champs n'existent pas tous à la mise en place : ajoute-les la première fois que tu en as besoin, et garde-les ensuite.

Un compte rendu ne cite ni jet, ni modificateur, ni pourcentage. Il dit ce qu'un homme a vu.

## 17. Jurisprudence et réglages

L'historique des réglages faits avant la première partie. Les décisions prises en cours de partie vont dans `mj/journal.md`, pas ici.

**Réglages après le tour d'essai du 1er décembre** (premier tour d'essai) :
- Moral : l'effet P ne fait plus tester d'office (avant : toujours) ; la déroute demande un test raté de 4 ou plus (avant : 3). Raison : une garnison de porte fuyait dès le premier tour.
- Combat : le +2 de dragon ne vaut que si le dragon a visé le pion défenseur lui-même. Raison : ambiguïté avec la suppression d'une batterie.
- Feu : la colère s'ajoute niveau par niveau (+1, +1, +2) au lieu de se cumuler (+1, +2, +3). Raison : le texte ne disait pas si les valeurs s'additionnaient.
- Fuite : un tour de préparation (deux pour le roi alité), et la patrouille de dragon passe de −1 à −2. Raison : le roi pouvait sortir avant que les Noirs aient rien pu tenter.

**Réglages après le deuxième essai du 1er décembre** (deuxième essai, simulations en masse) :
- Combat : le rapport se lit par tranches (avant : colonne inférieure), et le camp qui peut relever ses rangs gagne +1. Raison : le front annulait entièrement le nombre ; 592 hommes ne chassaient 300 gardes d'une artère plate qu'une fois sur quatre.
- Combat : trois crans de progression chassent le défenseur d'un passage. Raison : rien ne disait quand un passage était pris.
- Fatigue : un pion qui relève ses rangs ne se fatigue qu'un tour sur deux. Raison : toute troupe était hors d'état d'attaquer au cinquième tour.
- Dragons : chaque dragon en plus ajoute sa taille (avant : un seul) ; ajout de « s'agripper ». Raison : aucune issue où les deux dragons tombent, et Vhagar restait hors d'atteinte même à deux.
- Question ouverte : le rythme. Il faut environ quatre tours, soit huit heures, pour chasser un défenseur égal d'un passage sans appui ; trois avec dragon et attaque de flanc.

**Passage au tour d'une heure** (décision des joueurs, 1er décembre) :
- Le tour d'assaut dure une heure au lieu de deux. Les tables de combat, de tir et de moral se lisent une fois par tour, sans changement : un passage tenu à forces égales se prend donc en quatre heures environ au lieu de huit.
- Ce qui se comptait en heures a été doublé en tours pour garder la même durée : délais du corbeau et de Vhagar, repos et repas des dragons, flèches des archers, préparation et test de fuite, feu (un jet tous les deux tours), apaisement d'un quartier.
- Ce qui s'accélère avec le combat, à surveiller en jeu : un dragon fait une action lourde par heure et non plus par deux heures ; la fatigue monte d'un point par heure de combat.
- Le mouvement se calcule sur une heure : une colonne fait en un tour la moitié du chemin d'avant.

**Réglage du 5 décembre, à partir du tour 41** (décision prise à la table) : le tour d'assaut dure deux heures. L'arbitre résout deux passes d'une heure à la suite ; ce que le livret compte par tour d'assaut se compte par heure ; la limite reste de trois ordres par siège et par tour (quatre à partir du tour 56 : réglage du 6 décembre ci-dessous). Le tour s'arrête après la première heure si un assaut est repoussé avec des pertes sérieuses, si un passage tombe, ou si la reine, un chef ou un dragon est en péril. Raison : trente tours d'une heure faisaient une partie épuisante.

**Réglage du 6 décembre, à partir du tour 56** (décision prise à la table) : en assaut, un siège donne **quatre ordres par tour** au lieu de trois, pour les deux camps. Raison : tout se joue désormais dans l'enceinte du Donjon Rouge, où les troupes sont à portée de voix et un messager met quelques minutes ; et le tour dure deux heures depuis le tour 41, si bien que trois ordres ne laissaient commander que moitié moins souvent qu'avant.

**Réglages du 5 décembre** (décision de la joueuse, en cours de partie, à partir du tour 22) :
- Combat : les modificateurs au jet ne sont plus bornés à −4 et +4. Raison : le plafond effaçait la différence entre un bon plan et un plan complet (relève, appui, flanc et dragon réunis faisaient +6, comptés +4).
- Dragons : le feu dans les murs a un prix écrit (le secteur monte d'un niveau à chaque feu, colère +1 de plus contre le camp du dragon). Raison : le +2 du dragon qui brûle n'avait pour frein que le jugement de l'arbitre.

**Réglages après la première partie** (6 décembre ; analyse dans `analyse/partie-1.md`). Constat : 13 combats en 69 tours, 6 % de pertes chez l'assaillant, des déroutes en chaîne sans un coup, aucun dragon blessé par un scorpion, aucune progression dans les combats de lieu du château. Chiffres calculés, non éprouvés en partie.
- Dragons : l'intimidation ne fait tester que la qualité 1 (avant : 1 et 2), à +2 derrière un mur ; son +1 au combat demande de rester bas sous les scorpions. Supprimer : 10+ et destruction à 13+ (avant : 8+ et 11+). Dragon posé attaqué par des dragons : +2 la première fois et s'il n'est pas gardé ; les batteries voisines tirent sur les assaillants.
- Scorpions : on retranche la moitié de la taille (avant : la taille) ; 7–8 le dragon rompt, 9–10 une blessure, 11+ deux (avant : 11–12 et 13+). Ils tirent avant l'action basse.
- Pertes : table de combat doublée ; tir à 3, 6 et 9 % des hommes exposés (avant : 2, 4, 6 % du pion) ; poursuite à 20 % (avant : 10) ; la moitié des pertes sont des morts (avant : un tiers).
- Assaut : échelle à −2 (avant : −3) ; le total des malus ne descend pas sous −4 ; les crans restent acquis tant que l'attaquant tient le terrain ; une barricade coûte un tour entier et ne se monte pas au contact.
- Moral : une troupe intacte ne peut être qu'ébranlée ; un voisin en déroute ne fait tester qu'une fois par tour, et seulement s'il est de qualité égale ou supérieure.
- Horloge : l'ost du roi est tirée à la mise en place et sa fourchette est connue des deux camps ; nouvelles à chaque aube ; elle entre sur la carte à son arrivée (avant : hors carte, fixée au dé en cours de partie).
- Le temps qui presse (chapitre 14 bis) : vivres de l'assaillant hors les murs, colère des secteurs occupés, moral de la garnison enfermée, comptés à chaque aube. Raison : 35 tours vides sur 69, quinze tours gagnés par le défenseur en négociant sans rien céder.
- Score : une personne ne compte que prise vivante ; tuée par le fait des Noirs, elle coûte la moitié de sa valeur ; trésor brûlé −2, réduit incendié −3.
- Moteur : l'horloge (jour, heure), les comptes d'aube, l'ost du roi, le tir des scorpions avant le dragon et la barricade sont appliqués par l'outil et non plus laissés à la mémoire de l'arbitre, qui peut les couper en le justifiant.
- Colère des secteurs occupés ralentie : +1 une aube sur deux (chaque aube si le secteur a brûlé), plafonnée à 4 par l'occupation seule (avant : +1 ou +2 chaque aube, jusqu'à l'émeute). Raison : à l'essai, une seule aube portait un quartier à l'émeute.
