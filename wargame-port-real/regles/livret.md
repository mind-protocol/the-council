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

Un pion sans ordre nouveau poursuit son ordre précédent. Un pion sans aucun ordre tient sa position et se défend.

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
| 7–8 | 2 % de pertes |
| 9–10 | 4 % de pertes ; elle attaque à −1 ce tour |
| 11+ | 6 % de pertes ; test de moral |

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
| Colonne | Échec d'office (R, pertes 20/2) | 1:2 | 1:1 | 3:2 | 2:1 | 3:1 | 4:1 |

**Étape 3 — Les modificateurs au jet** (ils s'additionnent, bornés à −4 et +4) :

| Circonstance | Modificateur |
|---|---|
| Défenseur sur un rempart attaqué à l'échelle | −3 |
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
| 2 ou moins | 20/2 R | 15/3 R | 15/4 R | 12/5 R | 10/5 B | 8/6 B |
| 3–4 | 15/3 R | 12/4 R | 12/5 B | 10/6 B | 8/8 B | 6/10 P |
| 5–6 | 12/4 R | 10/5 B | 10/6 B | 8/8 P | 6/10 P | 5/12 P |
| 7 | 10/5 B | 10/6 B | 8/8 P | 6/10 P | 5/12 P | 4/15 P+ |
| 8–9 | 10/6 B | 8/8 P | 6/10 P | 5/12 P | 4/15 P+ | 3/18 P+ |
| 10–11 | 8/8 P | 6/10 P | 5/12 P+ | 4/15 P+ | 3/18 E | 2/20 E |
| 12 ou plus | 6/10 P | 5/12 P+ | 4/15 P+ | 3/18 E | 2/20 E | 2/25 E |

| Effet | Sens |
|---|---|
| **R** Repoussé | L'attaquant recule hors de portée et teste son moral |
| **B** Bloqué | Personne ne bouge ; le combat continue au tour suivant |
| **P** Progression | Le défenseur cède du terrain (environ 150 m de rue, ou un pied sur le rempart). Il ne teste son moral que si ses pertes cumulées dépassent la moitié de son seuil de rupture |
| **P+** Percée | Le défenseur perd le passage et teste son moral à −2 |
| **E** Enfoncé | Le défenseur est en déroute sans test |

Les pertes comptent tués et hors de combat ; un tiers sont des morts. Un chef nommé à l'avant est touché sur un double 1 de son camp ou un double 6 du camp adverse : jette 1d6, 1–2 tué, 3–4 blessé et hors de combat, 5–6 égratigné.

**Prendre un passage.** Chaque P vaut un cran, chaque P+ deux, un défenseur ébranlé en cède un de plus. Au troisième cran, le défenseur est chassé du passage : il se replie en ordre dans le secteur voisin de son choix, et l'attaquant entre. Un R ou un tour sans combat rend un cran au défenseur.

**Poursuite.** Une troupe en déroute qui n'a pas d'issue se rend. Si elle en a une, elle perd encore 10 % si l'ennemi la poursuit avec des chevaliers ou un dragon.

## 8. Portes, remparts, barricades

**Une porte fermée** a 10 points. On ne passe pas tant qu'il en reste.

| Moyen | Points retirés par tour |
|---|---|
| Bélier servi par un pion | 1d6 + 2 (1d6 si le rempart au-dessus est défendu et non supprimé) |
| Haches, sans bélier | 1d3 |
| Feu de dragon sur la porte | 1d6 + taille du dragon ; la porte et ses abords prennent feu (niveau 1) |
| Ouverte de l'intérieur par le réseau | Tout d'un coup, sur 9+ (7+ si le Guet de cette porte est engagé ailleurs) ; sur 4 ou moins le réseau est pris |

Un pion qui sert le bélier subit le tir du rempart à +2.

**L'escalade** demande des échelles. C'est un combat du chapitre 7 avec le modificateur −3. Un rempart sans défenseur se franchit en un tour sans combat.

**Une barricade** se monte en un tour par un pion ou par la milice. Elle se détruit en la prenant, ou par le feu.

## 9. Les dragons

**Une action lourde par tour**, au plus : brûler un point, supprimer une défense, chasser un dragon, couvrir une colonne. Reconnaître, intimider, se déplacer et se poser sont des actions légères ; un dragon en fait une en plus.

**Endurance.** Chaque action lourde coûte 1 point d'endurance. À 0, le dragon doit se poser et se reposer deux tours entiers pour récupérer 2 points. Un dragon qui se nourrit (deux tours, posé, près de bétail) récupère tout.

**Les scorpions.** Chaque batterie à moins de 350 m tire sur un dragon qui agit bas (brûler, supprimer, intimider, se poser). Jet : 2d6 + (engins ÷ 2) − taille du dragon.

| Circonstance | Modificateur |
|---|---|
| Le dragon brûle ou supprime cette batterie même | +1 |
| La batterie est surprise (premier passage, ou venu de dos) | −2 |
| Fumée, nuit | −2 |
| Le dragon vole haut (reconnaissance, chasse) | Pas de tir |

| Total | Effet |
|---|---|
| 10 ou moins | Manqué |
| 11–12 | 1 blessure |
| 13+ | 2 blessures |
| Double 6 naturel | En plus : le cavalier est touché (1d6 : 1–2 tué, 3–4 blessé, 5–6 indemne) |

**Blessures.** Chaque blessure retire 1 à l'endurance maximale et 1 au feu. Un dragon qui a autant de blessures que sa taille est abattu, ou s'enfuit et ne revient pas (au choix de l'arbitre selon l'endroit). Un dragon dont le cavalier meurt en vol devient incontrôlable : il attaque ce qui l'a blessé, puis s'éloigne.

**Supprimer une défense.** Le dragon passe ; la batterie ou le pion sur le rempart visé ne tire pas et ne compte pas ce tour (jet 2d6 + feu : 8+). La batterie est détruite sur 11+.

**Brûler un point.**

| Cible | Effet |
|---|---|
| Troupe à découvert | Pertes = feu × 4 % ; test de moral à −feu ÷ 2 |
| Troupe dans les rues ou sur un rempart | Pertes = feu × 2 % ; test de moral à −1 ; le secteur prend feu au niveau 1 |
| Porte | Voir chapitre 8 |
| Navire à quai, escadre | 1d6 nefs perdues ; test de moral |
| Bâtiment, quartier | Le secteur prend feu au niveau 2 |

**Intimider sans brûler.** Le dragon passe bas et rugit. Toute troupe de qualité 1 ou 2 en dessous teste son moral. Donne +1 au combat ami. Ne met pas le feu.

**Duel de dragons.** Chacun : 2d6 + (2 × taille) + expérience − blessures. Plusieurs dragons contre un : on prend le meilleur et on lui ajoute la taille de chaque autre. Les blessures du camp nombreux vont au meilleur.

**S'agripper.** Avant le jet, un cavalier peut annoncer que son dragon s'agrippe à l'autre. Alors, quel que soit le vainqueur, chaque dragon prend en plus 1 blessure, et les deux tombent ensemble si l'un des deux est abattu (le survivant se dégage sur 8+ au 2d6 + sa taille). Un cavalier d'expérience 4 ou plus peut aussi sauter sur l'autre selle : il tue le cavalier adverse sur 10+ et ne survit lui-même que sur 12. _Règle non éprouvée._

| Écart | Résultat |
|---|---|
| 0–2 | Indécis ; chacun prend 1 blessure sur 4+ au d6 ; le duel reprend si les deux le veulent |
| 3–5 | Le perdant prend 2 blessures et rompt |
| 6–8 | Le perdant est abattu ; le vainqueur prend 1 blessure |
| 9+ | Le perdant est abattu, le vainqueur indemne |

Un dragon abattu au-dessus de la ville tombe dans un secteur tiré au hasard parmi les voisins : feu de niveau 2 et colère +2. Son cavalier survit sur 10+.

**Dragon posé.** Il ne peut être attaqué que par une troupe au contact : elle perd 15 % et inflige 1 blessure sur 10+ (8+ si le cavalier est à terre).

## 10. Le moral

**Quand tester** : effet R ou P+ subi ; effet P subi avec des pertes cumulées au-delà de la moitié du seuil de rupture ; pertes cumulées au-delà du seuil de rupture (alors à chaque tour) ; feu de dragon reçu ; chef tué ou pris ; voisin en déroute à vue ; manteaux d'or qui voient Daemon en personne leur parler ou les charger.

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
| Raté de 4 ou plus | **Déroute** : fuit vers son issue, moral −3, ne combat plus tant qu'il n'est pas rallié |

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

**On ne commande pas toutes les heures.** En approche, un siège donne jusqu'à cinq ordres par tour, sans délai : on a le temps de se parler. En assaut, il n'en donne que **deux par tour**, et un ordre n'existe pour une troupe qu'à l'instant où il lui parvient. Les limites se lisent dans `echelles/ville.json` (`phases.<phase>.limite_ordres`) et valent pour les deux camps.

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

**Qui calcule.** Le tableau ci-dessus est appliqué par `outils/vues.mjs`, que l'arbitre lance après avoir écrit la vérité : contact dans le même secteur, vue à 500 m, ou jusqu'à 1 000 m d'un secteur au secteur voisin, pour ce qui est à découvert, dragon en vol sur 1 500 m, dragons en vol et escadres visibles à 3 000 m, effectif vu de loin faux de 30 % au plus. Ce qui est sous les toits ne se voit qu'au contact ou par le réseau. Les portées sont dans `etat/vision.json` et l'arbitre peut les changer. Le réseau, les habitants, les rumeurs, les ruses et tout ce qui touche aux personnes restent du jugement de l'arbitre, qui retouche les vues après le calcul.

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
| Chaque dragon noir perdu | −2 × sa taille |
| Daemon tué ou pris | −8 |
| Chaque secteur au feu niveau 3 | −2 |
| Somme des colères contre les Noirs, par tranche de 10 | −2 |
| Pertes noires, par tranche de 500 hommes | −1 |
| Vhagar revenu et maître du ciel à la fin | −10 |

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
