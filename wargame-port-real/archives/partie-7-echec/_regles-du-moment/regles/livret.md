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

**Tout se compte en heures.** Un tour dure un nombre entier d'heures : douze en approche, une en assaut (deux ou trois quand l'arbitre l'allonge). Ce que ce livret compte « par tour » — deux pions par quai, les coups portés à une porte, un jet de feu, l'action lourde d'un dragon, la fatigue, la capacité d'un passage — se compte **par heure** : un tour de N heures, c'est N passes d'une heure à la suite. Restent comptés par tour, quelle que soit sa durée : le nombre d'ordres d'un siège, le pli au camp d'en face, le fait du réseau, les messagers montés. Ce qui est écrit en jours ou en aubes (les vivres, l'ost du roi, Vhagar) ne change pas. **Le ciel suit l'heure** : dans un tour qui passe le soir ou l'aube, chaque heure se résout avec le jour ou la nuit de cette heure-là (la nuit commence après la quatorzième heure du jour), et un ordre qui dit « à la troisième heure » parle de la troisième heure de ce tour.

On passe à l'assaut dès qu'une troupe noire attaque un rempart, une porte ou un quai. Le Donjon Rouge se joue au même pas que le reste de la ville : il n'a pas d'échelle de temps à lui.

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

**Le vent** (1d6) : 1 nord, 2 est, 3–4 de la baie (sud-est), 5 ouest, 6 calme. Il décide de la course des incendies. Quand la partie a une date (chapitre 14 quater), c'est la météo qui tient le vent et le fait tourner ; sinon, rejette toutes les trois heures de jeu sur 6 au d6.

**L'ost du roi** (1d6, puis 1d6 pour la demi-journée) : c'est l'horloge de la partie, et **les deux camps en connaissent la fourchette** — l'avant-garde à cheval arrive entre le quatrième et le septième jour.

| Jet | Arrivée de l'avant-garde |
|---|---|
| 1 | Quatrième jour |
| 2–3 | Cinquième jour |
| 4–5 | Sixième jour |
| 6 | Septième jour |

Second dé : 1–3 au matin, 4–6 au soir. Les gens de pied suivent deux jours plus tard. Le tirage est rangé sous `tirages.ost` ; le maître du jeu en tire la position de l'ost à chaque aube. La composition de l'avant-garde est de trois pions de 300 lances royales, plus un pion de 120 éclaireurs montés ; les gens de pied ne sont pas avancés avec elle.

- **Chaque aube**, les deux camps apprennent où est l'avant-garde, et **l'annonce se précise à mesure qu'elle approche**. Dis-le dans les deux comptes rendus.
  - À **trois jours ou plus** : une rumeur, à deux jours près (« on la dit à trois ou cinq jours, rien de sûr »).
  - À **moins de trois jours** : à une demi-journée près (« à deux jours, deux jours et demi »).
  - **Le matin du dernier jour**, si elle arrive le soir : « ses coureurs sont en vue, elle sera là ce soir ».
  - **La veille au soir**, si elle arrive à l'aube : « on voit ses feux, elle sera là à l'aube ». C'est la seule nouvelle qui vient le soir.
- **Pour le savoir mieux** : les Noirs envoient des cavaliers ou un dragon en reconnaissance sur la route (un tour d'approche, ou quatre tours d'assaut aller et retour) et apprennent alors l'heure à deux heures près, la force et l'ordre de marche ; les Verts l'apprennent par corbeau, si la roukerie est tenue.
- **On peut la retarder** : un dragon ou de la cavalerie qui la harcèle un tour entier lui coûte une demi-journée (une fois par jour), au prix d'une action lourde ou d'un combat en rase campagne.
- **À son arrivée, l'ost entre sur la carte** comme une force ordinaire, par la route d'où elle vient, aux ordres du camp vert. La partie ne s'arrête pas : l'assiégeant devient l'assiégé.

### La composition des armées (seconde partie)

Avant le tour 1, chaque camp achète son armée et la place, en secret (`mise-en-place/v2/composition-<camp>.json`) ; la partie s'installe quand les deux sont scellées. Les fiches des types sont dans `donnees/types-pions.json` : `capacite` dit en une ligne ce que le type a de particulier, et ce livret dit comment l'appliquer, **dans le chapitre de la mécanique concernée** (sous-titre « Les types de la seconde partie »). Une capacité ne s'applique que si le pion est en ordre, à l'endroit et dans la situation qu'elle demande ; dans le doute, la règle ordinaire du chapitre l'emporte.

- Ce qu'un camp a acheté **sans pion** (messagers montés) est noté dans `etat/verite.json`, sous `soutiens.<camp>`.
- Les **pièces de reconnaissance** (éclaireurs avancés, piquets, espions, chasseurs d'espions) servent avant le premier tour et ne deviennent pas des pions : ce qu'elles ont rapporté est déjà dans la vue de chaque camp (chapitre 13, « La reconnaissance d'avant la bataille »).
- Ce qui est **attaché à une troupe** est sur son pion : `equipements` (échelles, bélier, mantelets) ou `capitaine_de_renom`.
- `charges` (pyromanciens) et `engins` (batteries, tour de siège) se décomptent sur le pion.

## 4. Le déroulé d'un tour

1. **Recevoir les ordres** des trois sources, sans que l'une voie ceux des autres. Cinq ordres au plus par joueur.
2. **Délais de commandement** (chapitre 13) : écarter les ordres qui n'arrivent pas ce tour-ci.
3. **Dragons** : actions des dragons, tirs de scorpions, duels (chapitre 9).
4. **Tirs** des archers et des nefs (chapitre 6).
5. **Mouvements**, simultanés (chapitre 5). Deux forces ennemies qui se rencontrent s'arrêtent au contact. **Hors les murs, se rencontrer veut dire passer à 300 m ou moins** : une troupe en marche dans une plaine ou un faubourg n'est arrêtée que par l'ennemi qui est à cette distance d'elle ou de son chemin. Dans les murs, il suffit d'être dans le même quartier.
6. **Portes et remparts** (chapitre 8).
7. **Combats** (chapitre 7), du plus au nord au plus au sud.
8. **Moral** (chapitre 10).
9. **Feu** (chapitre 11), **peuple** (chapitre 12), **personnes** (chapitre 14).
10. **Horloges** : corbeau, Vhagar, fatigue, heure du jour.
11. **Écrire l'état**, puis **rendre les comptes rendus** (chapitre 16).

Un pion sans ordre nouveau poursuit son ordre précédent.

**Le lieutenant.** *Seulement dans un camp qui ne commande pas par cavaliers : avec les cavaliers (chapitre 13 bis), les commandants de bataille font ce travail, et Daemon tenu par l'IA n'a plus de siège — ses troupes et Caraxès sont à la reine.* Un siège peut être le lieutenant d'un autre (Daemon, pour la reine). Il n'a alors plus de troupes à lui : le chef comme le lieutenant peuvent donner un ordre à toute troupe de leurs deux commandements. Le lieutenant s'occupe des troupes que le chef laisse sans rien à faire. Pour une même troupe, l'ordre du chef passe toujours avant celui du lieutenant, y compris un ordre du chef encore en cours et non accompli ; l'initiative des capitaines ne joue que pour les troupes qu'aucun des deux n'a ordonnées.

**Les batailles.** Un ost ne se commande pas troupe par troupe : il se range en batailles. Une bataille, c'est un chef nommé et les troupes rangées sous lui (trois à cinq batailles par camp, composées à la mise en place). Chaque troupe reste un pion à part, avec son effectif, son moral, sa fatigue et sa place : la bataille n'est qu'un lien de commandement. Les dragons, les personnes et les trésors n'entrent dans aucune bataille ; une troupe peut aussi rester hors bataille et se commander seule.
- **Un ordre pour toutes.** Un ordre donné à une bataille va à son chef (c'est lui que le messager cherche) et vaut pour toutes ses troupes en ligne. Un seul ordre par bataille et par tour. Il dit l'objectif, peut dire ce que la bataille fait ensuite (« puis », avec la condition qui y fait passer) et ce qui l'arrête. Le chef l'exécute sur les deux heures et au-delà sans qu'on le lui redise.
- **L'avance vers l'ennemi.** Un ordre de bataille d'avance (« avancer par l'artère », « contourner ») dont le but est un quartier que l'ennemi tient se range comme un assaut : la tête et la seconde vague attaquent à l'arrivée, les tireurs s'arrêtent un quartier avant et couvrent, le train et les ouvriers restent où ils sont. Pour l'empêcher, le commandant donne à la troupe son propre ordre, ou écrit la limite (« sans engager »).
- **Les rôles.** Sauf mention contraire, les arcs et les engins couvrent, les hommes d'armes et les levées montent ou tiennent, la cavalerie garde les flancs ou poursuit ; la troupe la plus fraîche est en tête, la plus usée en réserve, et le chef relève de lui-même sa tête de colonne quand elle est à bout (fatigue 3 ou plus, ou ébranlée) s'il a une troupe fraîche en ligne. L'ordre peut en décider autrement.
- **L'arrêt se compte sur la bataille entière** (« arrêt à soixante pertes », « deux échecs de suite au même passage : on cesse »), pas troupe par troupe. Une bataille sans consigne d'arrêt cesse d'elle-même de relancer un passage où elle a été bloquée ou repoussée deux heures de suite : elle le masque et attend un ordre.
- **En ligne ou détachée.** Une troupe est en ligne si elle est dans le même secteur que la troupe de son chef (le château compte pour un secteur), ou à 300 m d’elle au plus même dans un autre secteur (réglage `etendue_bataille_m`). Sinon elle est détachée : elle garde son dernier ordre, et un nouvel ordre de la bataille ne lui parvient que par messager, avec son délai.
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
| Secteur en troubles (colère 4+) | Vitesse ÷ 2 pour le camp contre qui la colère est tournée (pour tous, si elle ne vise personne) |
| Secteur en feu (niveau 2+) | Infranchissable |
| Fatigue 3 ou plus | Vitesse × 0,7 |

**Goulets.** Franchir une porte, un pont ou une brèche prend 15 minutes par pion. Deux pions ne franchissent pas le même goulet en même temps.

**Fatigue.** Chaque pion compte de 0 à 5. +1 par heure de combat (une heure sur deux seulement si le pion a au moins deux fois plus d'hommes que d'engagés : il relève ses rangs), +1 par tour de marche forcée ou d'escalade. Quatre manches de combat d'un quart d'heure font une heure d'effort, même si elles traversent une limite de tour ; un repos effectif efface les manches incomplètes, pas le simple changement de tour. Un combat qui se termine avant la quatrième manche compte tout de même son heure commencée. −1 par tour de repos complet hors de vue de l'ennemi. À 3 : −1 aux jets de combat. À 5 : ne peut plus attaquer.

## 5 bis. Le terrain hors les murs

Autour de la ville, la campagne n'est plus un fond de carte : `donnees/terrain.json` y pose des **forêts**, des **fermes** et des **bourgs**, chacun avec son contour. Une troupe est *sur* un élément quand son point est dans ce contour ; `outils/preparer.mjs` le dit dans le dossier du tour pour chaque pion qui reçoit un ordre (où il se tient, où il va, quel bois sa marche coupe). Ce qui change en partie s'écrit dans la vérité, sous `terrain.<id>` : `{ "feu": 0-3, "colere": 0-6, "contre": camp, "tenu_par": camp, "barricade": true, "vivres_pris": true, "betail_pris": N }`. Les chiffres ci-dessous sont des réglages de départ.

### Marcher hors les murs

Hors les murs, une troupe marche à sa vitesse de route sur une route, et moins vite partout ailleurs. La carte et le dossier du tour cherchent d'eux-mêmes la marche **la plus rapide** (`page/terrain-chemin.js`, le même calcul des deux côtés) : elle suit la route quand le détour paie, coupe à travers champs sinon, contourne l'eau, le marais et l'enceinte. Vitesses en km/h, pour une troupe à pied (4 sur route) et une troupe montée (8 sur route) ; un type qui a sa propre vitesse garde les mêmes proportions.

| Terrain | À pied | À cheval | Engins, chariots, bétail |
|---|---|---|---|
| Route | 4 | 8 | leur vitesse de route |
| Chemin | 3,4 | 6,8 | × 0,8 |
| Campagne ouverte | 3 | 6 | × 0,45 (les roues s'enfoncent) |
| Ferme (haies, murets, vergers) | 2,4 | 3,6 | × 0,3 |
| Bourg | 2,7 | 4,2 | × 0,5 |
| Bois clair | 3 | 3 (au pas) | ne passent pas |
| Forêt dense | 1,5 | 2 (bride en main) | ne passent pas |
| Marais | 1,2 | 1,8 | ne passent pas |
| Eau | on ne passe que là où une route la passe (pont, gué) : un quart d'heure de plus par passage | | |

Une route qui traverse un bois, un marais ou un bourg garde sa vitesse de route : c'est tout son intérêt, et c'est là qu'on l'attend. La rive sud de la Néra n'a ni pont ni gué sur la carte : on n'y va qu'en bateau. Ces durées sont celles d'une troupe fraîche que rien n'arrête ; la fatigue, la nuit, la colonne qui s'étire et l'ennemi restent à l'arbitre.

### La forêt

| Ce qui se passe | Effet |
|---|---|
| Voir une troupe sous bois | Elle n'est vue que par une troupe **au sol, à 150 m au plus** (`outils/vues.mjs` le fait seul). Ni de loin, ni d'un secteur voisin, **ni d'un dragon en vol**. Le réseau qui fouille le secteur et les habitants en colère gardent leurs yeux. |
| Voir depuis le bois | De la lisière (50 m du bord) on voit dehors comme d'habitude ; du cœur du bois, à 150 m seulement. |
| Marcher sous bois | Vitesse ÷ 2 hors d'une route ; les engins (bélier, scorpions, chariots) n'y passent que par une route. La cavalerie y va au pas. |
| Charger | **Pas de charge de cavalerie** sous bois ni contre une troupe sous bois : les chevaliers et les lances s'y battent sans leur bonus de charge, à −1. |
| Tirer | −2 pour tirer sur une troupe sous bois ou depuis le cœur du bois ; portée utile 100 m. |
| Embuscade | Une troupe sous bois, non repérée, qui attaque une colonne en marche à moins de 150 m de la lisière : +2 au premier tour de combat, et la colonne ne tire pas avant le choc. |
| Brûler | **Un bois brûle bien** : le feu d'un dragon, ou une troupe qui y met le feu pendant un tour, le porte au niveau 1 ; chaque tour suivant, 2d6 : 7+ (5+ par grand vent) il monte d'un niveau. À partir du niveau 2, toute troupe qui s'y trouve encore en fin de tour perd 10 % de ses hommes (la moitié sont des morts) et teste son moral à −1, comme dans les autres secteurs en feu ; niveau 3 : le bois est perdu pour la partie et ne cache plus rien. Un bois qui brûle ne cache plus personne, et sa fumée se voit de toute la carte. |
| Dragon posé | Un dragon ne se pose pas sous bois ; posé à la lisière, il est à découvert. |

Un bois `clair` (`couvert`) cache autant mais ne gêne la marche que des engins et de la cavalerie.

### La ferme

| Ce qui se passe | Effet |
|---|---|
| Nourrir un dragon | Le bétail est là : un dragon posé sur une ferme se nourrit en **un tour au lieu de deux** (chapitre 9) et récupère toute son endurance. Chaque repas prend 20 têtes (`betail_pris`) ; une ferme vidée ne nourrit plus. |
| Réquisitionner | Une troupe qui y passe un tour entier prend les vivres (`vivres_pris`). Ils valent `vivres_jours_pour_1000` jours pour mille hommes : autant d'aubes où les troupes de ce camp qui campent hors les murs ne perdent pas le moral du chapitre 14 bis (au prorata des effectifs). Sans payer : colère +1 au bourg le plus proche, contre ce camp. |
| Brûler | Un tour, une troupe ou un dragon : vivres et bétail sont perdus pour tous ; colère +2 au bourg le plus proche, contre l'incendiaire. La fumée se voit de loin. |
| S'y battre | Haies et bâtiments : la troupe qui tient la ferme est à couvert (tir contre elle −1). Pas d'autre avantage : ce n'est pas un ouvrage. |

### Le bourg

| Ce qui se passe | Effet |
|---|---|
| S'abriter | Une troupe dans un bourg est **sous les toits**, comme dans un quartier : on ne la voit pas de loin, sauf en marche, en colonne ou aux barricades (`outils/vues.mjs` le fait seul). |
| Barricader | Comme un faubourg (chapitre 8) : un tour de travail, puis le défenseur compte une barricade. Un bourg ne se barricade pas contre un dragon. |
| Les habitants | Un bourg a sa colère (0 à 6) et le camp qu'il en tient responsable, comme un secteur (chapitre 12) : pillage +2, feu comme au chapitre 11, réquisition des fermes voisines +1, distribution ou protection −1. À 4 et plus, ils renseignent l'autre camp sur les troupes qui y logent et y passent, et retardent d'un tour les messagers de ce camp. |
| L'eau | Un point d'eau : une troupe qui se repose un tour entier dans un bourg récupère **2** de fatigue au lieu de 1. |
| Le relais | Dans un bourg `relais` que son camp tient ou qui n'est en colère contre personne, un messager change de cheval : +1 à son jet de sort (chapitre 13), et il ne compte pas la fatigue de la route. Tenu par l'ennemi, le relais est un secteur ennemi pour ce jet. |
| Brûler | Comme un quartier de bois (feu, chapitre 11). Un bourg brûlé n'abrite plus, n'a plus de relais, et ses habitants vont porter leur colère au bourg voisin. |

**Tenir un bourg ou une ferme** : y avoir une troupe en ordre à la fin du tour, sans ennemi dedans (`tenu_par`).

## 6. Le tir

Un pion qui tire désigne une cible à portée et en vue. Jet : 2d6 + force de tir − protection de la cible.

**On ne tire que sur ce qu'on voit, à l'heure qu'il est** : 500 m de jour, **150 m de nuit**, la vue entière si le quartier de la cible brûle, moins par pluie ou brouillard. Une troupe cachée, ou passée sans être vue de ce camp, ne se vise pas. **Les lumières** : de nuit, une troupe qui **travaille** (sape, mine, bélier, barricade, feu à combattre) **ou se bat** porte des torches et fait du bruit — **elle se voit à 300 m**, et se fait tirer dessus. Une troupe immobile et sans feu ne se voit qu'à 150 m : les engins se taisent devant elle. L'horloge et `resoudre.mjs tir` le lisent seuls ; l'arbitre qui sait la cible vue autrement (un guetteur, une fouille) le dit avec `--vue "comment"`, et c'est tracé.

| Circonstance | Modificateur |
|---|---|
| Cible sur un rempart ou derrière une barricade | −2 |
| Cible qui travaille au pied d'un mur — sapeurs qui sapent, troupe qui sert le bélier — **sans mantelets** (le moteur le lit sur le pion ; elle n'est jamais « abritée », mantelets ou non) | +2 |
| Cible en colonne dans une rue ou sur une échelle | +2 |
| Tireur sur un rempart ou un toit | +1 |
| Tireur **ébranlé** (le moteur le lit sur le pion) | −1 |
| Fumée, nuit | −2 |

| Total | Effet sur la cible |
|---|---|
| 6 ou moins | Rien |
| 7–8 | 3,6 % de pertes |
| 9–10 | 7,2 % de pertes ; elle attaque à −1 ce tour |
| 11+ | 10,8 % de pertes ; test de moral |

**Les hommes exposés.** Les pertes se comptent sur les hommes réellement sous le tir. Une troupe **sur un rempart** est en file sur le chemin de ronde : un tir n'en prend que **200 au plus** (réglage `remparts.exposes_max`), que le tir vienne du dehors ou d'enfilade. Ailleurs, l'arbitre peut donner le nombre d'exposés (`--exposes N`) quand une partie seulement de la troupe est sous le tir.

Les pertes se comptent sur **les hommes réellement exposés au tir** (ceux qui sont au mur, sur l'échelle, dans la rue battue), pas sur tout le pion : `--exposes N`.

Les archers ont de quoi tirer douze tours ; ensuite il faut un tour au calme près du **train de bagages** de leur camp (chapitre 14 ter).

### Les types de la seconde partie — le tir

- **Arbalétriers.** Leurs carreaux ignorent 2 points de protection de la cible (jamais en dessous de 0). Ils tirent **une heure sur deux** : l'heure qui suit un tir, ils rechargent et ne tirent pas (note `recharge` sur le pion). Après un tour de deux heures ou plus, la recharge est faite dans le tour. Ils peuvent se battre en mêlée pendant qu'ils rechargent.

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
| Escalade (un pion avec échelles) | 10 échelles | 100 pour l'attaquant ; le défenseur engage ce qu'il a sur le rempart, 300 au plus |
| Place, marché, champ | — | Tout l'effectif |

**Étape 2 — Le rapport.** Valeur = engagés × mêlée du type. Divise la valeur de l'attaquant par celle du défenseur et lis la colonne :

| Rapport | Moins de 0,4 | 0,4 à 0,8 | 0,8 à 1,25 | 1,25 à 1,75 | 1,75 à 2,5 | 2,5 à 3,5 | 3,5 et plus |
|---|---|---|---|---|---|---|---|
| Colonne | Échec d'office (R, pertes 57,6/5,8) | 1:2 | 1:1 | 3:2 | 2:1 | 3:1 | 4:1 |

**Étape 3 — Les modificateurs au jet** (ils s'additionnent, sans plafond vers le haut : un assaut bien entouré vaut tout ce qu'il a réuni. **Vers le bas, le total ne descend pas sous −4** : un assaut mal engagé reste jouable. La table se lit « 2 ou moins » et « 12 ou plus » aux extrêmes) :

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
| 2 ou moins | 57,6/5,8 R | 43,2/8,6 R | 43,2/11,5 R | 34,6/14,4 R | 28,8/14,4 B | 23/17,3 B |
| 3–4 | 43,2/8,6 R | 34,6/11,5 R | 34,6/14,4 B | 28,8/17,3 B | 23/23 B | 17,3/28,8 P |
| 5–6 | 34,6/11,5 R | 28,8/14,4 B | 28,8/17,3 B | 23/23 P | 17,3/28,8 P | 14,4/34,6 P |
| 7 | 28,8/14,4 B | 28,8/17,3 B | 23/23 P | 17,3/28,8 P | 14,4/34,6 P | 11,5/43,2 P+ |
| 8–9 | 28,8/17,3 B | 23/23 P | 17,3/28,8 P | 14,4/34,6 P | 11,5/43,2 P+ | 8,6/51,8 P+ |
| 10–11 | 23/23 P | 17,3/28,8 P | 14,4/34,6 P+ | 11,5/43,2 P+ | 8,6/51,8 E | 5,8/57,6 E |
| 12 ou plus | 17,3/28,8 P | 14,4/34,6 P+ | 11,5/43,2 P+ | 8,6/51,8 E | 5,8/57,6 E | 5,8/72 E |

| Effet | Sens |
|---|---|
| **R** Repoussé | L'attaquant recule hors de portée et teste son moral |
| **B** Bloqué | Personne ne bouge ; le combat continue au tour suivant |
| **P** Progression | Le défenseur cède du terrain (environ 150 m de rue, ou un pied sur le rempart). Il ne teste son moral que si ses pertes cumulées dépassent la moitié de son seuil de rupture |
| **P+** Percée | Le défenseur perd le passage et teste son moral à −2 |
| **E** Enfoncé | Le défenseur est en déroute sans test |

Les pertes comptent tués et hors de combat ; la moitié sont des morts. Un chef nommé à l'avant est touché sur un double 1 de son camp ou un double 6 du camp adverse : jette 1d6, 1–2 tué, 3–4 blessé et hors de combat, 5–6 égratigné.

**Prendre un passage.** Chaque P vaut un cran, chaque P+ deux, un défenseur ébranlé en cède un de plus. Au troisième cran, le défenseur est chassé du passage : il se replie en ordre dans le secteur voisin de son choix, et l'attaquant entre. Un R rend un cran au défenseur. **Les crans restent acquis tant que l'attaquant tient le terrain gagné**, même un tour sans combat ; il n'en rend un que s'il lâche ce terrain (`fin-de-tour --terrain-lache`).

**Poursuite.** Une troupe en déroute qui n'a pas d'issue se rend. Si elle en a une, elle perd encore 20 % si l'ennemi la poursuit avec des chevaliers ou un dragon : une seule poursuite par tour, et le poursuivant ne fait rien d'autre de son mouvement (`resoudre.mjs poursuite`).

### Les types de la seconde partie — le combat

- **Piquiers.** Mêlée 5 (au lieu de leur valeur) quand l'adversaire est de la cavalerie. +1 au jet quand ils **tiennent** une rue, une porte ou une brèche (défenseur, sur place depuis le début du tour) ; rien de plus en terrain ouvert ni à l'attaque.
- **Coupe-jarrets.** Discrets (chapitre 13) ; de nuit, ils ne sont vus de personne tant qu'ils n'ont pas frappé. Quand ils frappent **par surprise** (cible qui ne les avait pas observés au début du tour), mêlée 5 pour ce premier tour, et la cible ne tire pas avant le contact. Ensuite ils se battent à leur valeur, et ne tiennent pas une ligne.

## 7 bis. Sur l'eau

Les navires bougent d'un secteur d'eau à l'autre à leur vitesse (`vitesse_kmh` : `voile` ou `rame`). Un pion de navires compte ses `nefs` ; ce qu'il porte part avec lui (`a_bord_de`).

**Le vent et la polaire** (chapitre 14 quater : le vent tourne d'heure en heure). Un voilier ne va pas partout à la même vitesse : tout dépend de l'angle entre sa route et le lit du vent.

| Allure (angle au vent) | Voile carrée (cogues, nefs, escadres) | Voile latine (galères, boutre, barques) |
|---|---|---|
| Droit contre le vent (0°) : on tire des bords | 23 % de la vitesse de voile | 32 % |
| À 30° du vent, en louvoyant | 48 % | 56 % |
| Au près (60°) | 78 % | 82 % |
| Vent de travers (90°) | 92 % | 95 % |
| Grand largue (120 à 150°) | toute la vitesse | 100 à 92 % |
| Vent arrière (180°) | 89 % | 80 % |

Le tableau compte le chemin réellement gagné vers le but, bords compris.

Par **brise**, on n'a que 60 % de ces vitesses ; par **grand vent**, 110 %. Par **calme plat**, pas de voile. Un navire prend toujours le meilleur de la voile et de la **rame**. `resoudre.mjs naviguer --pion <navire> --vers <secteur>` fait le compte (cap, allure, vitesse, chemin fait dans le tour) ; `--aller` déplace le pion. Les **galères** et les **chalands** vont à la rame : le vent ne les ralentit jamais. Les **cogues** n'ont pas de rames : par calme, elles ne bougent pas.

**Le combat naval.** Deux groupes de navires ennemis dans le même secteur d'eau et à moins de 200 m se battent si l'un des deux le veut. Chaque camp jette 2d6 + la qualité de ses navires.

| Circonstance | Modificateur |
|---|---|
| Galères (**éperon**) | +2 |
| Au vent de l'adversaire (voiliers seulement) | +1 |
| Trois nefs contre deux, ou mieux | +1 (+2 à deux contre une) |
| Nefs chargées de troupes, de chevaux ou d'engins | −1 |
| Navires sans défense (cogues, chalands, barques, boutre, brûlots) | −3 |

| Écart | Effet |
|---|---|
| 0 ou 1 | Mêlée indécise : chacun perd une nef, on reste au contact |
| 2 à 4 | Le perdant perd 1d3 nefs et recule d'un secteur d'eau |
| 5 ou plus | Le perdant perd 1d6 nefs et teste le moral (chapitre 10) : raté, il fuit hors de la carte ou se rend |

Ce qui est à bord d'une nef perdue est perdu avec elle, au prorata des nefs du pion.

**L'abordage.** Un camp qui a des troupes à bord peut aborder au lieu d'éperonner : c'est un combat du chapitre 7 entre les troupes embarquées des deux bords, 100 hommes engagés par nef au contact, les marins armés à +1. Le vainqueur **prend** 1d3 nefs au lieu de les couler. Un navire sans troupe à bord ne se défend qu'avec son équipage : il compte pour 20 hommes de qualité 3 par nef.

**Le tir des nefs.** Une escadre, une nef amirale ou des nefs à scorpions tirent comme une troupe (chapitre 6), sur un quai, un rempart de mer ou d'autres nefs.

**Débarquer.** À un quai : **deux pions par quai et par heure** (vingt-quatre par quai dans un tour d'approche de douze heures) ; les nefs sont immobiles tant qu'on débarque. Un ordre « débarquer » donné à une troupe encore à bord entraîne implicitement son navire vers le quai visé, par la route navigable la plus rapide et à sa vitesse réelle ; si le trajet dépasse le tour, le navire et sa cargaison poursuivent leur route au tour suivant. Un autre ordre donné directement au navire garde la priorité. Si une flotte ennemie barre la route, l'arbitre règle la rencontre avant tout débarquement. **Sans quai** — grève, berge, banc de vase — seuls les **chalands** et les **barques** débarquent ; la troupe prend pied en désordre (−1 à ses jets le tour du débarquement, et elle ne tire pas). Chevaux, chariots et engins ne débarquent qu'à quai.

**Le blocus.** Des navires de guerre qui tiennent une passe (l'embouchure, un bras du fleuve) la ferment : rien ne passe sans les combattre ou sans leur échapper.

### Les types de la seconde partie — les navires

- **Galères de guerre.** L'éperon (+2 au combat naval) ; indépendantes du vent.
- **Nefs à scorpions.** Tir 3 à 350 m. Elles tirent sur un dragon qui vole bas comme une batterie de scorpions (chapitre 9), à −1 (le pont bouge).
- **Cogues de transport.** Les seules à porter chevaux, chariots, engins et trésor ; 250 hommes par nef ; il leur faut un quai pour décharger ; immobiles par calme.
- **Chalands de débarquement.** Débarquent sans quai (ci-dessus). À la rame seulement ; ils chavirent sur un 2 ou un 3 (2d6) s'ils sortent de la rade par vent établi.
- **Brûlots.** Usage unique : le pion est retiré après le lancer, réussi ou non. Lancés sur une cible à 500 m au plus, **sous le vent ou à la rame** (jamais contre le vent). Ils arrivent sur 8+ (2d6) de jour, 6+ de nuit ou si la cible ne les avait pas observés. Sur des nefs à quai ou au mouillage : 1d6 nefs brûlées par pion de brûlots, et test de moral. Sur un quai ou une porte de mer : le feu y prend au niveau 2 (chapitre 11).
- **Boutre de contrebandiers.** Discret (chapitre 13). Passe un blocus de nuit sur 6+ (2d6) ; raté, il est pris avec ce qu'il porte. Il emporte une personne (chapitre 14) ou un message.
- **Nef amirale.** +1 au moral des navires amis à vue (1 000 m). Les ordres donnés aux navires de son camp partent sans délai tant qu'elle flotte (chapitre 13). Perdue ou prise : tous les navires de son camp testent le moral.

## 8. Portes, remparts, barricades

**Une porte fermée** a 10 points. On ne passe pas tant qu'il en reste.

**Ouvrir une porte aux siens.** La troupe qui tient une porte, du dedans, peut l'ouvrir à des amis : c'est l'ordre **« Ouvrir une porte aux siens »** (`ouvrir-porte`), donné avec la porte pour lieu. Il faut cinq minutes pour lever les barres. Les amis passent alors, cent hommes par minute, et ceux qui arrivent avant l'ouverture attendent au pied du mur. La porte se referme d'elle-même quand le dernier ami est passé, ou dix minutes après l'ouverture si personne ne vient. **On n'ouvre jamais si l'ennemi est en vue** : un ennemi dans l'un des deux quartiers de la porte, ou à moins de 300 m de la troupe qui ouvre, et la porte reste fermée — l'arbitre tranche. Un ennemi qui se présente pendant qu'elle est ouverte a une fenêtre à saisir : l'arbitre dit s'il entre. Une porte murée ne s'ouvre pas. L'horloge joue tout cela seule (`outils/horloge.mjs`) ; l'état de la porte est daté dans la vérité (`portes.<nom>.ouverte`).

| Moyen | Points retirés par heure |
|---|---|
| Bélier servi par un pion | 1d6 + 2 (1d6 si le rempart au-dessus est défendu et non réduit au silence ; 1d6 + 1 s'il lui reste moins de 50 tireurs valides) |
| Haches, sans bélier | 1d3 |
| Contre une **porte murée** (maçonnerie) | Bélier : 1d3 + 1 (1d3 si le rempart est défendu) ; haches : rien ; sape, trébuchet et dragon : inchangés. Aucun réseau ne l'ouvre. |
| Feu de dragon sur la porte | 1d6 + taille du dragon ; la porte et ses abords prennent feu (niveau 1) |
| Ouverte de l'intérieur par le réseau | Tout d'un coup, sur 9+ (7+ si le Guet de cette porte est engagé ailleurs) ; sur 4 ou moins le réseau est pris |

Un pion qui sert le bélier subit le tir du rempart à +2. Dans un tour de plusieurs heures, le bélier et les haches frappent une fois par heure : `porte --heures N` joue les N frappes à la suite, s'arrête quand la porte tombe et dit à quelle heure.

**L'escalade** demande des échelles. C'est un combat du chapitre 7 avec le modificateur −3, et cent hommes engagés au plus par troupe à échelles. **Dresser les échelles prend trente minutes** au pied du mur avant la première manche : pendant ce temps la troupe est sous le tir du rempart, et qui tire sur elle le fait à +2 (cible sur une échelle). **Un assaut repoussé perd ses échelles** : la troupe ébranlée ou en déroute les laisse au pied du mur et ne peut plus escalader. L'horloge applique tout cela seule. Un rempart sans défenseur se franchit en un tour sans combat.

**Qui est sur le rempart.** L'horloge le sait seule, et le pion le porte (« sur le rempart ») :

- **le mur de la ville** : une troupe arrêtée à 30 m du mur ou moins, du côté de la ville, est sur le rempart. Au pied du mur, côté campagne, on n'y est pas ; une troupe en marche, en déroute ou à bord non plus ;
- **le Donjon Rouge** : une troupe postée à un mur, une tour ou une porte du plan du château.

Ce que cela donne, appliqué par l'horloge sans que l'arbitre ait à y penser :

- **au tir** (chapitre 6) : −2 contre une cible sur le rempart, +1 pour le tireur qui y est ; de rempart à rempart, rien ;
- **à la mêlée** : un rempart tenu ne se prend **du dehors** qu'à l'échelle. La troupe qui a des échelles escalade (−3, ci-dessus). **Sans échelles, pas de mêlée** : elle reste au pied du mur, et l'arbitre dit seulement s'il existe une porte ouverte, enfoncée ou une brèche par où passer — alors on se bat à la porte, non sur le mur. **De l'intérieur** (une troupe déjà dans les murs, montée par les escaliers ou venue par une porte prise), on se bat sur le rempart comme partout ailleurs, sans le −2.

**Les tours du mur.** Le mur de la ville porte une tour nommée tous les 300 m environ entre les portes (vingt-six tours, plus les tours des sept portes : la tour du Guet, la tour aux Corbeaux…). Elles sont sur la carte. Une batterie de scorpions ou une troupe placée à 40 m d'une tour y est postée : le pion porte le nom de la tour, et l'ordre ou le rapport peut la nommer. C'est là que le défenseur place ses scorpions : une tour est sur le rempart (tir +1, cible à −2) et se défend comme lui.

**Une barricade** demande une troupe d'au moins **100 hommes** (des maçons, même une poignée) et des **heures de travail** : une heure avec des maçons, deux sans ; la troupe ne fait rien d'autre. Un tour d'une heure sans maçons la **commence**, le suivant la **finit** ; un tour d'accalmie de deux heures la fait d'un coup. Commencée, elle ne compte pas. Finie, **elle ne compte au combat que si une troupe la tient** : non gardée, l'ennemi qui entre dans le quartier la défait en un quart d'heure ; gardée, il le voit en arrivant au contact, avec le nombre d'hommes qui la tiennent. Elle ne se monte ni ne se refait **au contact de l'ennemi** : il faut un passage en arrière, hors de la mêlée. Étayer une porte ou combler une voûte obéit à la même règle. Elle se détruit en la prenant, ou par le feu. Brûlée par un dragon dans les murs, elle coûte le prix du feu (chapitre 9).

### Les types de la seconde partie — portes et remparts

- **Échelles** (équipement). La troupe qui les porte peut escalader (−3, ci-dessus) ; elle les perd si l'assaut est repoussé. Sans échelles, pas d'escalade.
- **Bélier** (équipement). La troupe qui le porte enfonce une porte (table ci-dessus).
- **Mantelets** (équipement). La troupe qui les porte ne subit pas le +2 du tir du rempart quand elle sert le bélier ou qu'elle sape. **Ils se partagent** : ils couvrent aussi une troupe amie du même quartier qui travaille au même ouvrage, ou qui se tient à 100 m au plus — pour le +2 du tir comme pour la sape, que le tir du rempart n'arrête alors pas. Ils brûlent au premier feu de dragon.
- **Tour de siège.** Elle avance à 0,5 km/h et ne franchit ni fossé ni ruelle. La troupe qui l'accompagne (même secteur, au pied du même mur) escalade **sans le −3**. 10 points de structure : elle en perd comme une porte (haches 1d3, scorpion ou feu grégeois 1d6) ; **un feu de dragon la détruit**. Tous les scorpions à portée peuvent la prendre pour cible.
- **Sapeurs.** Au pied d'une porte ou d'un mur, à couvert, ils lui retirent 1d3 + 1 points par heure. **Si un bélier bat la même porte dans la même heure, seul le meilleur des deux dés compte** : c'est le même pan de maçonnerie et la même place au pied du mur. Les mantelets d'un pion ami qui travaille au pied de la même porte couvrent aussi les sapeurs. Après **trois heures de sape au même endroit**, le mur est en brèche praticable, quels que soient les points restants. Ils subissent le tir du rempart à +2, sauf mantelets. **Sous le tir, sans mantelets, la sape s'arrête** : tant que des tireurs ennemis debout défendent la porte ou le mur, l'heure ne compte pas (ni points, ni heure de sape) ; faire taire ces tireurs ou porter des mantelets la rétablit (l'horloge le compte seule). Ils ne se battent pas en sapant : attaqués, ils cessent.
- **Trébuchet.** Trente servants, 8 points de structure, sans défense. Il roule à 1 km/h sur route, 0,5 en ville, et **se monte en trois heures** là où il s'arrête ; déplacé, il est à remonter. Monté, il tire **une fois par heure**, de 100 à 450 m (plus loin que les scorpions, 350 m), sur ce que désigne son ordre « Bombarder » : une **batterie de scorpions** (2d6, 9+ : un engin détruit) ; sinon la **porte fermée** du quartier visé (8+ : 1d6 points ; à zéro, c'est une brèche, comme après une sape) ; sinon le **quartier** lui-même (7+ : pots à feu, le feu monte d'un niveau, jusqu'à 2, et la colère avec lui, contre le tireur). De nuit, ou si la fumée couvre l'engin ou la cible : −2. Il perd sa structure comme une tour de siège (haches 1d3, scorpion ou feu grégeois 1d6) et **un feu de dragon le détruit** ; une troupe qui l'atteint le prend ou le brûle. 6 points à la composition.
- **Ce que l'horloge compte seule.** Les coups portés à une porte (bélier, haches), **les heures de sape** (ordre « Saper » donné à des sapeurs au pied d'une porte fermée ou murée : 1d3 + 1 par heure, brèche à la troisième heure) et **le montage et les tirs du trébuchet**. Une porte tombée par la sape ou sous les pierres est marquée `breche` : les maçons ne la referment pas. Restent à l'arbitre : le tir du rempart sur ceux qui servent le bélier ou qui sapent (+2, sauf mantelets), la sape d'un mur loin de toute porte, et les coups portés à un engin.
- **Maçons et charpentiers.** Ils rendent 1d3 points par tour à une porte (jamais au-dessus de 10), hors du contact de l'ennemi. Ils dressent une barricade en une heure, même s'ils ne sont qu'une poignée (deux heures pour une troupe sans eux). Ils ne referment pas une brèche de sape.

## 9. Les dragons

**Une action lourde par tour**, au plus : brûler un point, supprimer une défense, chasser un dragon, couvrir une colonne. Reconnaître, intimider, se déplacer et se poser sont des actions légères ; un dragon en fait une en plus. **Intimider sous les traits coûte** : dès qu'une batterie tire sur la passe, l'intimidation prend 1 point d'endurance, qu'elle réussisse ou que le dragon rompe.

**Endurance.** Chaque action lourde coûte 1 point d'endurance. **Voler coûte aussi** : 1 point par tranche de quatre heures passées en l'air, comptées par le moteur à la fin de chaque tour (`fin-de-tour`, champ `vol_heures`) ; le compte ne s'efface pas quand le dragon se pose, seulement après un repos mené au bout ou un repas. Tenir un dragon en réserve dans le ciel n'est donc pas gratuit : chaque camp choisit quand le sien se pose. À 0, le dragon doit se poser et se reposer deux tours entiers pour récupérer 2 points. Un dragon qui se nourrit (deux tours, posé, près de bétail) récupère tout.

**Les scorpions.** Chaque batterie à moins de 350 m tire sur un dragon qui agit bas (brûler, supprimer, intimider, se poser). Jet : 2d6 + (engins ÷ 2) − la moitié de la taille du dragon (arrondie au-dessus). **Quatre batteries au plus tirent sur une même passe** : la batterie visée, puis les plus proches ; les autres n'ont pas l'angle. **Les scorpions tirent avant que l'action basse ne prenne effet** : le moteur les fait tirer de lui-même au début de la commande `dragon`.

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

**Le dragon libre.** Un dragon hors de chaîne et sans cavalier en selle n'obéit plus à personne : un ordre qui le nomme n'est pas exécuté. Au début de chaque heure, tant qu'il n'a rien fait ce tour, 2d6 (+2 si son cavalier ou des gardiens de son camp l'appellent à la voix depuis son antre) : **2–4**, il fond sur la troupe la plus proche à 500 m, **de n'importe quel camp** (une passe « brûler ») ; **5–6**, il chasse hors des murs et frappe d'abord une troupe montée ; **7–9**, il reste posé ; **10–12**, il rentre à son antre et s'y laisse enchaîner. Le feu qu'il allume pèse sur le camp qui l'a lâché (colère, quartiers embrasés). C'est le prix d'une bête lâchée ; l'enchaîner reste le choix sûr. Le moteur le fait seul (outils/dragon-libre.mjs).

**Supprimer une défense.** Le dragon passe ; la batterie ou le pion sur le rempart visé ne tire pas et ne compte pas ce tour (jet 2d6 + feu : 10+). La batterie est détruite sur 13+.

**Brûler un point.**

| Cible | Effet |
|---|---|
| Troupe à découvert — hors les murs, **ou postée dans un lieu « dehors » du plan du château** (le pied d'un mur, le devant d'une porte) : le moteur le lit sur le pion | Pertes = feu × 4 % ; test de moral à −feu ÷ 2 ; le quartier ne prend pas feu ; ses mantelets brûlent |
| Troupe dans les rues ou sur un rempart | Pertes = feu × 2 % ; test de moral à −1 ; le secteur prend feu au niveau 1 |
| Feu de dragon **dans le château** (une enceinte close) | Le feu prend et monte comme dans les murs, mais **sans colère** : un château n'a pas d'habitants à retourner. Le secteur retient qui l'a allumé (`feu_par`). Au niveau 3, le feu gagne les quartiers voisins, où la colère joue contre le camp du dragon. |
| Troupe **sous une voûte prise en enfilade** — postée dans un passage voûté du château, ou sous une porte qui ne ferme plus (enfoncée, ouverte, en brèche) : le moteur le lit sur le pion | Pertes = feu × 6 % ; test de moral à −feu ÷ 2, sans le +1 de l'abri ; le secteur prend feu au niveau 1 ; ses mantelets brûlent. La voûte n'abrite pas : la flamme s'y engouffre. Une porte encore fermée protège ceux qui sont derrière. |
| Porte | Voir chapitre 8 |
| Navire à quai, escadre | 1d6 nefs perdues ; test de moral |
| Bâtiment, quartier | Le secteur prend feu au niveau 2 |

**Le prix du feu dans les murs.** Chaque fois qu'un dragon brûle une troupe dans les rues ou sur un rempart, une barricade, un bâtiment ou un quartier **à l'intérieur des remparts** :
- le secteur **monte d'un niveau de feu**, même s'il brûle déjà (au moins le niveau de la table ci-dessus). Un premier feu donne des foyers ; un second dans le même secteur donne l'incendie : le secteur devient infranchissable et toute troupe qui s'y trouve sort ou perd 10 %, **les amis comme les ennemis** ;
- la colère du secteur prend **+1 de plus**, contre le camp du dragon, en sus de la colère due au niveau de feu (chapitre 11).

Un dragon peut donc appuyer un assaut une fois par secteur ; le brûler deux fois ferme le passage à ses propres hommes. Hors les murs, seule la table s'applique.

**Intimider sans brûler.** Le dragon passe bas et rugit. **Toute troupe ennemie sur le rempart en dessous baisse la tête** sur 2d6 + taille du dragon − sa qualité, 7 ou plus : elle ne perd personne, mais de tout le tour elle ne tire plus sur ce qui travaille au pied du mur (bélier, sapeurs, échelles). Toute troupe de **qualité 1** en dessous teste son moral. **À l'abri**, elle teste à +2 ; **couverte par une batterie de scorpions amie** en état (à 350 m ou dans le même quartier), à +1 de plus. Voir « L'abri face au dragon », chapitre 10. Donne +1 au combat ami **si le dragon reste bas tout le tour** : il essuie alors le tir des scorpions à portée. Ne met pas le feu.

**Duel de dragons.** Chacun : 2d6 + (2 × taille) + expérience − blessures. Plusieurs dragons contre un : on prend le meilleur et on lui ajoute la taille de chaque autre. Les blessures du camp nombreux vont au meilleur.

**S'agripper.** Avant le jet, un cavalier peut annoncer que son dragon s'agrippe à l'autre. Alors, quel que soit le vainqueur, chaque dragon prend en plus 1 blessure, et les deux tombent ensemble si l'un des deux est abattu (le survivant se dégage sur 8+ au 2d6 + sa taille). Un cavalier d'expérience 4 ou plus peut aussi sauter sur l'autre selle : il tue le cavalier adverse sur 10+ et ne survit lui-même que sur 12. _Règle non éprouvée._

| Écart | Résultat |
|---|---|
| 0–2 | Indécis ; chacun prend 1 blessure sur 4+ au d6 ; le duel reprend si les deux le veulent |
| 3–5 | Le perdant prend 2 blessures et rompt |
| 6–8 | Le perdant est abattu ; le vainqueur prend 1 blessure |
| 9+ | Le perdant est abattu, le vainqueur indemne |

Un dragon abattu au-dessus de la ville tombe dans un secteur tiré au hasard parmi les voisins : feu de niveau 2 et colère +2. Son cavalier survit sur 10+.

**Dragon posé.** Une troupe au contact peut l'attaquer : elle perd 15 % et inflige 1 blessure sur 10+ (8+ si le cavalier est à terre). D'autres dragons peuvent aussi fondre sur lui : c'est un duel, où l'assaillant prend **+2 de surprise la première fois seulement, et seulement si le dragon posé n'est pas gardé** (ni batterie amie à moins de 350 m, ni veille ordonnée). **Les batteries amies à moins de 350 m tirent sur les assaillants** avant le duel. **La veille.** Une veille ordonnée (un ordre ou une condition du joueur : « si un dragon paraît, reprendre l'air ») ne fait pas décoller d'office : 2d6 + expérience du dragon posé, −2 de nuit ; sur 8+, il est en l'air à temps et il n'y a pas de duel posé (il accepte alors un duel ordinaire ou rompt, selon ses ordres) ; sinon le duel posé a lieu, sans surprise. Aucune clause de joueur ne remplace ce jet (`duel --pose --garde`). **Le décollage.** Un dragon posé sans veille qui perd ce duel de 6 ou plus n'est pas abattu d'office : il jette 2d6 + son expérience ; sur 8+, il s'arrache du sol, prend deux blessures au lieu d'être abattu et rompt (l'arbitre dit où il fuit). Le moteur fait ce jet seul (`duel --pose`) ; il ne vaut pas pour des dragons agrippés.

### Les types de la seconde partie — contre les dragons

- **Chasseurs de dragons.** Contre un dragon **posé** à 150 m ou moins, sans avoir à venir au contact : 2d6 + 3 − taille du dragon, une blessure sur 9+. Ils ne subissent pas les 15 % de pertes de l'attaque au contact, sauf si le dragon riposte au feu ce tour-là. Rien contre un dragon en vol. Discrets (chapitre 13).
- **Batterie de scorpions mobile.** Tir 3 à 350 m, mêmes jets que la batterie fixe contre un dragon. Elle bouge d'un secteur par tour et **ne tire pas le tour où elle roule**.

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
| Raté de 1 à 3 | **Ébranlé** : recule d'un passage, moral −1, n'attaque pas au prochain tour. Elle en sort par le test « Se remettre » ci-dessous |
| Raté de 4 ou plus | **Déroute** : fuit vers son issue, moral −3, ne combat plus tant qu'il n'est pas rallié. **Une troupe qui n'a encore perdu personne ne part pas en déroute : elle n'est qu'ébranlée** |

**L'abri face au dragon.** Une troupe est à l'abri quand elle est **sur le rempart**, **derrière une barricade**, ou **postée dans un lieu couvert du château** (bâtiment, tour, cave, passage, mur, porte). La rue et la cour n'abritent pas. À l'abri : **+2** au test d'intimidation, **+1** au test de moral après le feu. Une batterie de scorpions amie en état, à 350 m ou dans le même quartier, donne **+1** de plus sous l'intimidation : on tient mieux quand quelqu'un répond au dragon. L'horloge l'applique seule et le note dans le journal (`abrites`, `couvertes`, `abri`) ; ne le rajoute pas à la main.

**La contagion s'arrête au premier bond.** Une troupe en déroute fait tester ses voisins ; **une troupe qui a fui par contagion ne fait tester personne**. Une panique touche donc les voisins de la première troupe rompue, pas toute la ligne de proche en proche. L'outil le tient (`deroute_par_contagion_au_tour`).

**Décrocher au contact.** Une troupe qui reçoit l'ordre de se replier ou de se porter ailleurs alors qu'une troupe ennemie **sous ordre d'assaut est à 100 m** ne rompt pas gratuitement : **test de moral, à −1 si elle est déjà ébranlée**. Réussi, elle décroche en ordre. Raté, elle part en désordre : **5 % de pertes**, et l'effet du test (ébranlée ou en déroute). **Un engin ou une batterie ne s'emmène pas sous l'assaut** : il reste sur place, et l'arbitre dit s'il est pris ou mis hors d'usage. Un repli ordonné avant le contact est libre : c'est le moment qui compte. L'horloge le règle seule.

**Tournée, encerclée.** Une troupe est **tournée** quand l'ennemi est à son contact et qu'il tient **toutes ses issues par terre** : chaque quartier voisin a une troupe ennemie debout, et aucune troupe amie en ordre n'y tient le passage. Cela se lit sur la position, et tombe dès qu'une issue se libère : un secours qui chasse l'ennemi d'un quartier voisin la dégage.
- **Attaquée**, elle est prise de face et de flanc : **l'assaillant a +2**, et elle **teste son moral une fois par tour de combat ; raté, elle se rend.**
- **Pour partir** — décrocher, ou chassée de son quartier — elle doit **percer : 2d6, +1 de nuit, +1 si une troupe amie en ordre est à 200 m, −1 si elle est ébranlée. 7 ou plus, elle passe en perdant 10 %.** Sinon elle reste où elle est, **encerclée** ; chassée et encerclée, elle teste aussitôt son moral, et se rend sur un raté.
- **La garde jurée ne se rend jamais** : encerclée, elle se bat où elle est.
- Une troupe tournée le sait (sa vue le dit). L'horloge règle tout cela seule ; à la main : `resoudre.mjs repli`. Raison : garder ses flancs doit compter ; une barricade tournée est un piège.

**Se remettre, se rallier seule.** Toutes les **deux heures** passées sans perdre un homme (réglage `ebranle_heures`), une troupe ébranlée ou en déroute qui n'a **aucun ennemi à 200 m** teste son moral : 2d6 au plus son **moral de départ** (celui de son type, corrigé par ses écarts — pas celui qui lui reste), **+1 près d'un train ou d'un chef** de son camp. Ébranlée : réussi, elle revient **en ordre**. En déroute : le test est à **−2** ; réussi, elle redevient **ébranlée**, et il lui faudra un second test pour revenir en ordre. Raté, rien ne s'aggrave : elle retestera deux heures plus tard. Après un tour d'accalmie de plusieurs heures, elle fait **un test par tranche de deux heures écoulées** (six heures : trois tests). L'ennemi trop près : pas de test. Ralliée (de la déroute à ébranlée, ou d'ébranlée à en ordre), elle retrouve **au moins son moral de départ −1** : le moral perdu ne revient jamais tout entier (réglage du 10 décembre). L'horloge le fait seule, au début du tour, et l'écrit au journal de l'arbitre.

**Rallier** : un chef nommé au contact, hors de vue de l'ennemi, un tour entier, puis test de moral réussi.

**Se rendre** : une troupe en déroute sans issue, ou à qui l'on offre quartier, se rend sur un test de moral raté. Une offre de quartier portée par Daemon aux manteaux d'or donne −2 à leur moral pour ce test.

### Les types de la seconde partie — le moral

- **Mercenaires.** Ils testent le moral à **chaque revers**, même sans pertes : voisin en déroute à vue, chef tué ou pris, solde menacée (trésor pris, perdu ou parti). Ce test vaut même si la troupe qui fuit vaut moins qu'eux. Raté : ils cessent le combat sur place et attendent l'offre ; **les deux camps qui les voient l'apprennent**. L'adversaire qui a de l'or sous la main — son trésor, ni pris ni embarqué, à **500 m ou moins** — peut les **racheter** : il en coûte **4**, retirés de la valeur du trésor, et ils passent à lui à la fin du tour, en ordre. Le rachat se demande par un ordre du souverain (« racheter les mercenaires »). **Sans offre au bout de deux tours**, ils quittent le combat et s'en vont.
- **Garde jurée.** Elle ne teste jamais le moral et ne se rend pas : elle tient où elle est ou elle y meurt. Un ordre de repli s'exécute ; une déroute, jamais.
- **Capitaine de renom** (attaché à une troupe, `capitaine_de_renom`). Sa troupe a l'initiative d'office quand elle est sans ordre (« L'initiative des capitaines ») ; +1 à son moral ; une troupe amie en désordre ou en déroute à 200 m se rallie sur un test de moral réussi à +1. Tué ou pris avec sa troupe si elle est détruite ou se rend.

## 11. Le feu

Chaque secteur a un niveau de feu de 0 à 3.

| Niveau | État | Effet |
|---|---|---|
| 0 | Rien | — |
| 1 | Foyers | Tir −2 dans la fumée ; colère +1 en atteignant ce niveau |
| 2 | Incendie | Infranchissable, porte comprise ; toute troupe encore dedans en fin de tour perd 10 % (la moitié de ces pertes sont des morts) et teste son moral à −1 ; colère +1 de plus en atteignant ce niveau |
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

### Les types de la seconde partie — le feu

- **Compagnie du guet et des seaux.** Elle baisse d'un niveau par tour le feu du secteur où elle travaille (elle ne fait rien d'autre ce tour-là). Un feu de niveau 3 ne cède que sur 8+ (2d6). Elle ne travaille pas au contact de l'ennemi.
- **Pyromanciens.** `charges` : deux au plus. Chaque charge pose d'emblée un **feu grégeois de niveau 2** sur un point à 100 m (une porte, une rue, une troupe : pertes et moral comme un feu de dragon de force 2). Sur un 2 ou un 3 (2d6), c'est leur propre lieu qui brûle, au niveau 2. L'eau n'éteint pas le grégeois : le guet et les seaux n'y gagnent qu'un niveau sur 8+.

## 12. Le peuple

Chaque secteur a une colère de 0 à 6, et un camp qu'il tient pour responsable.

| Événement dans le secteur | Colère |
|---|---|
| Feu | Voir chapitre 11 |
| Pillage par une troupe | +2, contre elle |
| Combat de rue pendant un tour | +1, contre l'attaquant |
| Dragon qui intimide | +1, contre son camp |
| Proclamation, amnistie, distribution de grain | −1 |
| Feu éteint : une troupe ou le guet fait baisser le feu d'un niveau | Un geste de faveur (voir plus bas) |
| Troupe disciplinée qui protège le quartier | −1 tous les deux tours |
| Réseau qui allume une rumeur | +1, contre le camp visé (8+ sur 2d6) |

| Colère | Effet |
|---|---|
| 0–3 | Calme ou inquiet |
| 4–5 | **Troubles** : mouvement ÷ 2, les habitants renseignent l'autre camp |
| 6 | **Émeute** : un pion de foule (500, qualité 1, moral 6, mêlée 1) attaque la troupe la plus proche du camp tenu pour responsable |

**Un seul compte.** La colère d'un quartier est un seul nombre, tourné contre un camp. Ce qui fâche le quartier contre un camp — une réquisition, un feu, un dragon, un combat de rue, un pillage, l'occupation comptée à l'aube — **retire d'abord à la colère qu'il avait contre l'autre** ; il ne se retourne que si elle passe par zéro. Un quartier à 4 contre les Verts où les Noirs réquisitionnent passe à 3 contre les Verts, et non à 5 contre les Noirs. Le moteur le compte seul (`outils/colere.mjs`).

**La faveur du peuple.** La colère d'un quartier vise un camp ; elle peut viser le défenseur aussi bien que l'assaillant. Un **geste** d'un camp pour les habitants compte : faire reculer un feu d'un niveau, distribuer du grain, pendre des pillards, ou tenir deux tours de suite, avec une troupe disciplinée et sans combat, un quartier où l'autre camp n'a plus personne (« ils ne vous protègent même pas »). Chaque geste fait d'abord **baisser de 1 la colère tournée contre ce camp** ; quand il n'y en a plus, il fait **monter de 1 la colère contre l'autre camp**. Un seul geste compte par quartier et par tour (`node outils/resoudre.mjs faveur --secteur … --camp …`). La fin de tour compte seule le feu combattu sur ordre (« éteindre le feu ») et le quartier tenu : celui-ci vaut une fois par changement de mains, et la ville est au défenseur au départ.

**Le quartier tenu, au juste.** Le camp qui le **domine** — il y est seul, ou **à quatre contre un** en hommes, la même règle que pour nourrir les habitants — avec une troupe réglée (qualité 3 ou plus), **en ordre** et à l'arrêt, pendant **deux fins de tour calmes**. Calme : pas de feu au niveau 2, et aucune troupe du quartier **en mêlée**. On est en mêlée quand on se bat **dans** le quartier : défenseur d'un combat, assaillant qui se bat dans son propre quartier, tireur et cible du même quartier. **Être visé depuis un autre quartier ne trouble rien**, et le tir garde son effet sur les hommes. Un tour troublé **suspend** le compte, il ne l'efface pas ; le compte repart de zéro si un autre camp prend le dessus. Les combats et les tirs de l'horloge comptent comme ceux de l'arbitre. Raison : on retient un quartier en s'y battant, pas en tirant dessus ; un reste qui se tait ne bloque plus rien.

| Colère contre un camp | Ce que l'autre camp y gagne |
|---|---|
| 4–5 | Les habitants le renseignent (comme plus haut) ; une milice urbaine ou une levée de la ville du camp fautif présente dans le quartier teste son moral à −1 |
| 6 | La foule attaque la troupe la plus proche du camp fautif. S'il n'en a aucune dans le quartier ni chez ses voisins, **les habitants passent à l'autre camp** : une porte de la ville de ce quartier qu'aucune troupe ne garde lui est ouverte, et toute milice du camp fautif qui y revient teste son moral à −2 |

La faveur rallie la ville, pas la forteresse : elle n'ouvre ni le Donjon Rouge ni une porte gardée.

**Tenir la ville : trois ordres.** Un camp agit sur la colère par trois ordres, donnés à une troupe à pied ou à cheval avec un quartier pour lieu. La troupe y va, et le geste se fait quand elle y est (un par ordre). Les trois demandent que le camp **tienne seul le quartier** (chapitre 14 bis : il y a seul des troupes), et la limite ci-dessus vaut pour eux : un seul geste compte par quartier et **par heure** ; l'ordre de trop est refusé et ne coûte rien. Dans un tour d'accalmie de plusieurs heures, la troupe qui garde cet ordre et reste dans le quartier refait le geste à chaque heure (le grain coûte ses rations à chaque fois). L'horloge les joue seule (`outils/peuple.mjs`) et les écrit au dossier de l'arbitre.

| Ordre | Ce qu'il coûte | Ce qu'il fait |
|---|---|---|
| **Distribuer du grain** (`distribuer-grain`) | 300 rations, prises aux magasins du camp, puis à ses trains, puis à la réserve du donjon s'il tient l'enceinte et qu'elle n'est pas coupée. Refusé si le camp ne les a pas | Un geste de faveur : la colère tournée contre ce camp baisse de 1 ; s'il n'y en a pas, elle monte de 1 contre l'autre |
| **Faire une proclamation** (`proclamer`) | Rien, mais un jet : 2d6, +1 si une troupe disciplinée (qualité 3 ou plus) du camp tient le quartier depuis le tour d'avant, −1 si le quartier brûle ou a brûlé. Autant qu'on veut, mais une seule compte par heure dans un quartier (comme tout geste) | 8 ou plus : un geste de faveur. 5 à 7 : rien. 4 ou moins : elle se retourne, et c'est l'autre camp qui en tire le geste (la colère monte de 1 contre celui qui a parlé, ou baisse de 1 contre l'autre) |
| **Pendre les pillards** (`pendre-pillards`) | Seulement dans un quartier où une troupe du camp a pillé, et une fois par pillage | La colère tournée contre ce camp baisse de 1 (rien de plus : on ne gagne pas la ville en pendant ses hommes), et chaque troupe fautive teste son moral (chapitre 10) |

Un geste réussi vaut aussi pour l'aube suivante : le quartier est « apaisé la veille » et l'occupation n'y fait pas monter la colère (chapitre 14 bis). L'arbitre marque un pillage par `node outils/peuple.mjs piller --pion X` : colère +2 contre la troupe, et la trace qui permettra de pendre.

**L'émeute.** À chaque aube, tout quartier à colère 6 lève **sa foule** (500, qualité 1, moral 6, mêlée 1 ; elle n'obéit à aucun camp) contre le camp tenu pour responsable. Elle naît dans le quartier et attaque la troupe la plus proche de ce camp, dans le quartier ou chez ses voisins ; le combat est à l'arbitre, la foule attaquante. Si ce camp n'a personne à portée, aucune foule ne se lève : les habitants passent à l'autre camp (table ci-dessus). Une seule foule par quartier. Elle retombe de deux façons :

- **dispersée au combat** (en déroute, rendue ou détruite) : l'émeute est finie et la colère du quartier redescend à 5 — le quartier est maté, pas apaisé ; il faudra un acte nouveau pour qu'il se soulève encore. **La ville l'apprend** (réglage du 10 décembre) : +1 de colère contre le camp qui a dispersé la foule dans **tous les autres quartiers dans les murs**, une fois par foule ; cette nouvelle seule ne porte aucun quartier au-delà de 5 ;
- **rentrée chez elle** : dès que des gestes ont ramené la colère du quartier à 4 ou moins, la foule se disperse d'elle-même, sur-le-champ. **On calme une foule là où elle se tient** (réglage du 10 décembre) : un grain distribué ou une proclamation qui porte, fait par une troupe à **200 m ou moins** d'une foule venue d'un autre quartier, compte aussi sur la colère du quartier d'où elle vient (une bévue y profite à l'autre camp, comme ailleurs). Il faut toujours tenir seul le quartier où l'on fait le geste, et la limite d'un geste par heure vaut pour chacun des deux quartiers.

Le moteur le fait seul aux comptes d'aube quand `peuple.emeute_auto` est allumé dans `echelles/ville.json` ; éteint, l'arbitre lève et retire la foule à la main (`node outils/peuple.mjs emeutes` fait le même compte sur demande).

**Pillage.** Toute levée, tout marin et toute semence vénale qui entre sans ordre de discipline dans un secteur de `richesse` 2 ou 3 pille sur 8+ (2d6), sur 6+ si la richesse est 3. Une troupe qui pille ne fait rien d'autre ce tour-là.

La somme des colères **dans les murs** en fin de partie pèse dans la victoire (chapitre 15) ; la colère d'un faubourg ou d'un bourg hors de la ville ne vaut aucun point.

### Les types de la seconde partie — le peuple

- **Bande de Culpucier.** À **chaque ordre**, 2d6 : elle n'obéit que sur 7+ ; sinon elle fait ce qui lui chante (piller, boire, rentrer chez elle — l'arbitre choisit le plus vraisemblable). Elle **pille** tout secteur habité qu'elle traverse ou tient : colère +1 contre son camp, comme un pillage ordinaire.
- **Le vieux septuaire.** Sur la colline de Visenya, un enclos muré avec une seule porte, le dôme à sept pans et la tour des cloches (bouton « ✶ Septuaire » de la carte, touche S). Il n'est pas un quartier de plus : on le prend par surprise ou sur un poste dégarni, et qui l'a se défend avec la colère de la ville plutôt qu'avec des piques. Un camp le **tient** quand il a dans l'enclos une troupe en ordre (ni ébranlée ni en déroute) d'au moins **150 hommes**, et que l'autre n'y en a pas.
  - **Tenu par les Noirs à la fin : +3** au score.
  - **La chaire.** Une proclamation réussie faite depuis l'enclos par le camp qui le tient porte aussi, comme un geste de faveur, dans les **trois quartiers voisins** (la rue d'Acier, le marché aux chevaux, la porte du Lion). Une fois par jour et par camp.
  - **Le sacrilège.** Un combat dans l'enclos — ou un feu que l'arbitre y constate — monte la colère de **2 contre l'attaquant** dans **tous** les quartiers dans les murs. Une fois par combat.
  - **Tenu par les Verts, il apaise** : toutes les **trois heures**, la colère contre les Verts baisse de 1 sur la colline de Visenya et dans ses trois quartiers voisins.
  Le moteur fait tout seul (outils/septuaire.mjs) ; les réglages sont dans donnees/septuaire.json.
- **Septons et prêcheurs.** Chaque **heure** passée dans un secteur habité, hors du combat, ils font monter ou descendre sa colère de 1d3 (un tour de trois heures : trois jets), au choix de leur camp (et contre le camp qu'ils désignent, s'ils l'attisent). Une foule déjà en émeute (colère 6, le seuil de l'émeute) ne les écoute plus : à 5, on peut encore l'apaiser — ou la pousser à bout. Sans défense : pris par toute troupe qui les atteint. Ils n'agissent que dans le quartier, le faubourg ou le port où ils se tiennent, arrêtés : au camp, ils ne font rien. Leur prêche s'ajoute au geste de faveur du quartier, il ne le remplace pas (`precher`).

## 13. Commandement et brouillard

> **Les cavaliers vont à l'heure, pas au tour.** Un rapport ou un messager de guet arrive quand le temps de sa chevauchée est écoulé à l'horloge, quelle que soit la durée des tours traversés. Dans un tour d'accalmie de plusieurs heures, la bataille fait partir un cavalier toutes les deux heures : le dernier a donc pris la route avant la fin du tour.

**Le tour d'assaut ne dure pas toujours une heure** (réglage pour les parties à venir, actif seulement si `regles.json` porte `phases.assaut.pas_variable`). Quand personne ne se bat ni ne va se battre dans l'heure, l'arbitre annonce une accalmie de deux, trois ou six heures : le tour suivant couvre ce temps d'un coup, les trajets se comptent sur toute sa durée, et il s'arrête au premier contact. Dès qu'on se bat, on revient à l'heure.

**On ne commande pas toutes les heures.** En approche, un siège donne jusqu'à cinq ordres par tour, sans délai : on a le temps de se parler. En assaut, il n'en donne que **quatre par tour** (deux jusqu'au tour 22, trois jusqu'au tour 55 ; réglages des 5 et 6 décembre), et un ordre n'existe pour une troupe qu'à l'instant où il lui parvient. Les limites se lisent dans `echelles/ville.json` (`phases.<phase>.limite_ordres`) et valent pour les deux camps. **Un lieutenant a la même limite que son chef. Un siège qui commande seul tout son camp, sans lieutenant (Otto), a droit à moitié plus, arrondi au-dessus : six ordres par tour d'assaut, huit en approche** (`ordres_sans_lieutenant`, réglage du 6 décembre).

**Le plan d'assaut.** Avant le premier tour d'assaut, la partie passe par une phase `plan` (un tour, sans durée) : chaque siège rend un plan, **un ordre par unité, sans plafond**, avec objectif, axe, moment ou signal de départ, et consigne en cas d'échec (le champ condition). Le plan nomme aussi les **signaux convenus** (trompe, bannière, feu de dragon) et ce que chacun déclenche. Pendant l'assaut, **une unité sans ordre nouveau suit son plan** : elle part au moment ou au signal écrit, poursuit vers son objectif, et applique sa consigne d'échec. L'arbitre ouvre la phase `plan` quand l'approche est finie, puis la phase `assaut`.

**Le commandement par cavaliers (13 bis).** Un camp inscrit pour cela (`echelles/ville.json`, « commandants » : les Noirs pour la seconde partie) et rangé en batailles ne commande plus comme ci-dessus.
- **Le souverain n'a plus de plafond d'ordres.** Un ordre part **à la voix** si sa cible (le commandant d'une bataille, ou une troupe) est à 250 m ou moins du souverain ; sinon il lui faut **un cavalier libre**. Le souverain en a deux, plus deux par achat de messagers montés. Le cavalier chevauche le trajet réel (12 km/h sur route, 6 en ville, 4 en ruelle, dix minutes pour trouver le chef) : l'ordre vaut quand il arrive, et le cavalier n'est de nouveau libre qu'une fois revenu. Sans cavalier libre, ou sans chemin (une porte fermée à l'assaillant, l'eau), l'ordre ne part pas. Un souverain en vol au-dessus de l'eau fait partir ses cavaliers de la terre la plus proche hors les murs. Le signal convenu et le dragon messager restent permis.
- **Le délai d'une lettre se compte en minutes.** Une lettre dite de vive voix change les ordres du commandant dès ce tour. Une lettre à cheval dont le cavalier arrive **dans le tour** (trajet de moins d'un demi-tour) aussi : le commandant refait ses ordres en la recevant, et ils ne partent qu'**à la minute où le cavalier l'atteint** ; jusque-là sa bataille reste comme elle est. Une lettre plus longue à porter n'agit qu'au tour où elle arrive, comme avant. *(Pour l'instant : les lettres d'un souverain tenu par l'IA.)*
- **Un cavalier peut être pris** s'il croise l'ennemi, et **le moteur le jette** au départ, sur sa route : un quartier que l'ennemi tient seul, il passe sur **7+** (2d6) ; un quartier disputé, **5+** ; des tireurs ennemis à portée de sa route (une porte ou un rempart qu'il longe), **5+** ; des navires ennemis à moins de 500 m de sa barque, **6+**. Un seul jet, au seuil le plus dur ; **+2 de nuit**. Rien sur sa route : il passe sans jet — y compris par mer, où le seul délai est la barque. **Là où aucune route ne mène** (une rive que seule l'eau touche), le messager passe l'eau dans les barques de son camp, à la rame (6 km/h), **si le camp a un pion de barques en état** : les couler ou les prendre recoupe la rive. Un dragonnier posé de l'autre côté du fleuve reçoit donc ses ordres, un peu plus tard. Sous le seuil, il est pris ou tué : sa charge n'arrive pas, son camp le croit en route, et le cavalier manque à son souverain **pendant trois tours** à compter de son départ ; il est remplacé ensuite, comme celui d'une bataille. Le jet est au journal de l'arbitre, qui garde `node outils/cavaliers.mjs perdu <id>` pour ce que le moteur ne voit pas.
- **Six batailles au plus, sans rien payer** (réglage `batailles_max` ; un commandant acheté n’en donne plus de supplémentaire) : à l'installation, les troupes sont rangées par secteur de départ, et s'il y a plus de groupes que de commandants, les plus petits rejoignent la bataille la plus proche — leurs troupes y sont détachées tant qu'elles n'ont pas rejoint.
- **Le souverain écrit à ses commandants : des messages, pas des ordres.** Un message dit la **mission** de la bataille, la **limite** à ne pas franchir, la **conduite à tenir devant l'imprévu** et le **compte rendu attendu**. Le souverain choisit un plan ; le chef des armées écrit alors les messages et les fait partir lui-même, sans relecture. Le souverain voit ce qui est parti et peut seulement tout retenir avant la fin du tour. En reconnaissance, il n'adopte aucun plan et aucun message ne part en son nom : le chef des armées poursuit le plan déjà validé. Un message voyage comme un ordre (à la voix si le commandant est à 250 m ou moins du souverain, sinon par cavalier ; à la voix, le commandant refait ses ordres dans le tour même), mais **personne ne l'applique aux troupes à la place du commandant** : celui-ci le lit au tour qui suit son arrivée et décide alors des ordres de ses troupes. Jusque-là, la bataille poursuit sur son dernier message. **Le commandant est sur place, le souverain ne l'est pas** : quand les faits ont dépassé l'ordre, il sert l'intention plutôt que la lettre ; il peut franchir la limite pour une occasion décisive ou pour sauver sa bataille ; il prend l'initiative à sa portée (poursuivre, saisir un passage ouvert, secourir un voisin). Il en rend compte dans son rapport. Les dragons, les personnes et les troupes hors bataille n'ont pas de commandant : le souverain leur donne toujours un ordre direct.
- **Chaque bataille a son commandant.** Il n'y a pas de lieutenant dans ce commandement : les commandants sont joués par un siège à part, « les capitaines », toujours tenu par l'IA. Daemon tenu par l'IA n'a donc plus de siège ; Caraxès et ses troupes sont à la reine, qui commande le dragon par ordre direct. Tenu par un humain, Daemon est un second souverain. Un commandant ne sait que ce que ses troupes voient et les ordres qu'il a reçus. Il traduit le dernier ordre reçu en ordres pour ses troupes, tour après tour ; sans ordre, ou devant l'imprévu, il improvise. Un ordre du souverain qui arrive prime sur ce que le commandant avait décidé.
- **Le souverain ne sait de ses batailles que ce qu'on lui rapporte.** Il voit en direct ce qui est à portée de sa personne, de ce qui se tient dans son quartier ou à portée de sa voix, et d'un dragon envoyé **en reconnaissance** (un ordre : le dragon ne fait rien d'autre ce tour, voit du ciel ce qui s'y voit — ni sous les toits, ni sous bois —, et subit une passe de tir de chaque batterie à portée). Le reste lui vient du **rapport** de chaque commandant, porté par le cavalier de la bataille : l'état de ses troupes et ce qu'elles voyaient de l'ennemi, à l'heure du départ. Sur sa carte, une troupe dont les nouvelles datent est dessinée là où le dernier rapport la plaçait. Une bataille coupée du souverain (aucun chemin) ne rapporte rien. **Les troupes hors bataille, les personnes et le réseau ne sont pas des yeux directs** (réglage du 9 décembre) : ce qu'ils voient de l'ennemi part avec leur propre messager, un par troupe, qui met le temps du trajet, peut être pris en route comme un cavalier, et ne repart qu'une fois rentré ; perdu, il est remplacé au bout de trois tours. Sans chemin jusqu'au souverain, rien ne part. Un **réseau** fait toujours sortir son passeur, même à travers un mur, mais ses nouvelles ont un tour de retard au moins : il ne renseigne jamais dans l'heure. Ces messagers ne se prennent pas sur les cavaliers du souverain. **Chacun sait l'état de la porte qu'il a sous les yeux** : la vue d'un commandant porte l'état des portes de la ville que ses troupes voient (dans l'un des deux quartiers de la porte, ou à 300 m) et celui des lieux du Donjon où elles sont postées ou qu'elles ont à 150 m ; le souverain l'apprend par ses propres yeux ou par le rapport de la bataille. Raison : l'information passait gratuitement et à l'instant là où un ordre coûte un cavalier et une heure. Contrôlé sur une copie, pas encore en partie.
- **Le rapport dit la lettre en main.** Chaque rapport d'une bataille porte, en plus de ce qu'écrit le commandant, la dernière lettre du souverain qu'il avait reçue à son départ (et depuis combien de tours aucune autre). Une lettre prise en route ne se dit pas ; ce décalage la trahit.
- **Le cavalier parle en arrivant, en deux voix.** Ce que **le commandant lui a confié** : son rapport, écrit par lui avec ce qu'il savait au départ (où il est, ses pertes, l'ennemi vu, l'état de ses hommes, son intention, ce qu'il demande) ; et ce que **le cavalier a vu lui-même en route**, que l'arbitre dit en deux lignes au plus. Tout est daté de l'heure du départ. Un commandant écrit au début de l'heure : son rapport parle à la fin de l'heure où il arrive, jamais avant l'heure qui suit son départ. **Un cavalier du souverain rapporte de même** la réponse du commandant à qui il a porté un ordre (« reçu, j'exécute ») ; s'il ne l'a pas trouvé, l'ordre n'est pas remis, et il ne rapporte que ce qu'il a vu et entendu. Un rapport peut avoir été écrit avant qu'un ordre du souverain arrive : la table le dit. **Un cavalier pris ne dit rien** : la carte du souverain compte les heures de silence passé le moment où on l'attendait.
- **En reconnaissance ou au quartier général, jamais les deux.** Dans un même tour, le souverain choisit : soit il monte son dragon et reconnaît, soit il reste à son quartier général pour recevoir ses cavaliers et transmettre ses ordres. En reconnaissance, aucun de ses ordres ne part et aucun cavalier ne le trouve : les rapports l'attendent au quartier général et lui sont remis à son retour, dans l'ordre d'arrivée, datés de leur départ (donc plus vieux). Ce tour-là, il sait ce qu'il a vu du ciel, et rien d'autre. Au sol, il ne voit que ce qui l'entoure.
- **L'arbitre ne raconte plus les batailles à ce camp** (réglage `commandants.bulles` de `echelles/ville.json` ; tant qu'il est éteint, l'arbitre redit encore dans son compte rendu, en les datant, les rapports arrivés). Son compte rendu se réduit à ce que le souverain perçoit lui-même (de sa place, de son dragon en reconnaissance), à ce qui est public (les cloches, un dragon vu de tous, un incendie), et aux ordres qui ne sont pas partis. Le reste lui vient de ses cavaliers. Le récit complet est écrit pour l'après-partie.
- Une troupe hors bataille garde son dernier ordre et se défend ; elle n'improvise pas.
- **Le défenseur aussi, s'il est inscrit** (`commandants.camps` porte « verts »). Mêmes cavaliers, mêmes délais, mêmes rapports, même vue : le souverain ne sait de ses batailles éloignées que ce que leurs cavaliers lui rapportent. Ses batailles sont ses postes — une par porte tenue ou par quartier, la garnison du château à part (`node outils/batailles-defenseur.mjs`) —, sans la limite « deux batailles, une de plus par commandant acheté », qui ne vaut que pour une armée qui se compose. Un souverain tenu par l'IA écrit ses lettres lui-même, sans chef des armées ; ses commandants sont joués par le siège `capitaines_<camp>`, que la table pose et ôte d'elle-même. Le tour où le camp passe à cette règle, ses commandants n'ont encore rien reçu : les batailles gardent leurs ordres d'avant.

**Les signaux.** Un ordre « au signal convenu » part **sans délai** quand le signal est donné et **peut être perçu** : l'arbitre en juge (une trompe ne s'entend pas à deux mille pas ni dans le vacarme d'une porte qu'on enfonce ; une bannière ne se voit pas dans la fumée ; un feu de dragon se voit de toute la ville). Un signal mal perçu est un ordre qui n'arrive pas.

**La place du chef.** Chaque siège a un chef posé quelque part : Rhaenyra sur Syrax, Daemon sur Caraxès ou à pied avec une troupe, Otto à la tour de la Main. Elle est dans `partie.json` (`sieges.<siège>.chef`) ; quand le chef bouge, l'arbitre l'écrit dans la vue du camp (`chefs.<siège>` : `{pion}` ou `{x, y, lieu}`). Un ordre donné à une unité que le chef a **sous la main** — même secteur, ou à moins de 150 m (`commandement.portee_voix_m`) — prend effet tout de suite.

**Le messager.** Tout autre ordre d'assaut part par messager, du chef jusqu'à l'unité : un cavalier par les rues et hors les murs, une barque sur l'eau. **Un commandant embarqué reste joignable** : la barque fait le trajet entre son navire et la rive amie la plus proche (un secteur qui touche l'eau et que l'ennemi ne tient pas), à 4 km/h, et le cavalier fait le reste ; ses rapports reviennent par le même chemin. Un ordre envoyé à un navire met **une heure au moins**. Si l'ennemi tient toutes les rives, rien ne passe. La table calcule le trajet et l'écrit dans la feuille (`transmission` : porteur, distance, durée, trajet) ; l'arbitre le reprend ou le corrige. **L'ordre ne prend effet qu'à l'arrivée** : si la durée dépasse ce qui reste du tour, c'est au tour suivant, et l'unité suit son plan en attendant. Sur son trajet, le messager court les risques du terrain :

| Le trajet passe… | Sort du messager |
|---|---|
| en terrain ami ou vide | il arrive |
| par un secteur où l'on se bat, ou à portée de trait d'un rempart ennemi | 2d6 : 5+ il arrive ; sinon retardé d'un tour |
| par un secteur tenu par l'ennemi, ou devant ses éclaireurs | 2d6 : 8+ il arrive ; 5 à 7 retardé d'un tour ; 4 ou moins pris ou tué |

Un messager pris livre son ordre à l'ennemi sur 6+ (un fait de plus dans la vue adverse). Le camp qui l'a envoyé **n'en sait rien** : dans sa vue le messager reste « en route », puis « sans nouvelles » une fois son heure d'arrivée dépassée. Son sort réel n'est que dans la vérité.

**Le pli au camp d'en face.** Un souverain peut écrire au chef du camp adverse : un pli par tour, écrit avec sa feuille. Il part avec un de ses cavaliers, sous drapeau blanc, et met le temps du trajet jusqu'où se tient ce chef ; une porte fermée ne l'arrête pas, on lui prend son pli à la porte. C'est un cavalier de moins tant qu'il n'est pas rentré. Le camp qui reçoit lit le pli à l'ouverture du tour d'arrivée ; pour répondre, il envoie le sien, à ses frais. Un pli ne change rien par lui-même : seuls les ordres comptent, mais l'arbitre juge sur pièces un accord conclu puis tenu ou trahi. Le camp qui reçoit peut **retenir le messager** (un ordre en phrases) : l'autre le croit en route, puis sans nouvelles, et perd ce cavalier ; c'est une parole trahie, et l'arbitre dit ce qu'il en coûte. L'ordre « Sommer ou parlementer » reste ce qu'une troupe crie au pied d'un mur.

**Le dragon messager.** Un dragon peut « porter un ordre » à une unité amie : il vole en ligne droite, l'ordre prend effet dans le tour. Le prix : le dragon **se pose près de l'unité**, il s'expose aux scorpions à portée pendant qu'il descend et repart (une passe de tir par batterie, chapitre 9), et c'est **son action lourde du tour** — il ne fait rien d'autre. Si c'est le dragon du chef, le chef se déplace avec lui : sa place change, et avec elle ce qu'il a sous la main. Un cavalier « semence » peut mal transmettre : l'arbitre en juge avec la loyauté tirée en secret (un félon déforme ou garde l'ordre, un vénal le porte s'il y trouve son compte), sans rien en dire au camp.

**Ce que l'arbitre tient.** La liste des messagers est dans la vérité (`messagers`), chacun avec son sort réel, et dans la vue de chaque camp pour **ses** messagers seulement : `{id, porteur (cavalier | barque | dragon), nom, vers (id de l'unité), ordre (en clair), x, y (où il en est), depart, arrivee_prevue, etat (en route | arrivé | sans nouvelles), trajet}`. La table dessine chacun en petit, là où il en est.

Rhaenyra et Daemon jouent le même camp et lisent le même compte rendu : on admet qu'ils s'entendent. Mais un ordre de l'un aux troupes de l'autre n'existe pas, et chacun n'est obéi que là où son messager arrive.

**Ce qu'un camp voit.**

| Source | Ce qu'elle rapporte |
|---|---|
| Troupe au contact | Juste, pour ce qu'elle a devant elle |
| Troupe à vue (moins de 500 m, sans obstacle) | Position juste, effectif à 30 % près |
| Troupe **sur le rempart**, de jour | Ce qui est à découvert **hors les murs** jusqu'à 1 000 m, que le secteur soit voisin ou non ; position juste, effectif à 30 % près. La nuit, comme les autres (150 m) ; la pluie et le brouillard raccourcissent cette portée |
| Éclaireurs à cheval, barques de reconnaissance | Ce qui est à découvert à 1 000 m ; effectifs justes, engins comptés. Leur rapport arrive au tour suivant si leur chef n'est pas à vue |
| Dragon en reconnaissance | Tout ce qui est à découvert dans trois secteurs ; rien de ce qui est sous les toits ; effectifs à 30 % près |
| Réseau | Un fait par tour, juste sur 6+, vieux d'un tour |
| Habitants (secteur en troubles contre l'ennemi) | Position des troupes ennemies du secteur |
| Rien de tout cela | Rien |

**Le démenti.** Quand une troupe du camp voit l'endroit où une ancienne observation plaçait l'ennemi, et qu'il n'y est plus, l'observation est démentie : « n'est plus là — parti on ne sait où ». Le commandant qui regarde le sait aussitôt ; le souverain le sait par ses propres yeux, ou par le rapport de ce commandant.

**Les éclaireurs.** Coureurs à cheval et barques voient plus loin et comptent juste, mais ne sont repérés eux-mêmes qu'à 250 m. Ils ne livrent pas combat : attaqués par une troupe, ils décrochent d'un secteur sans jet, et perdent un homme sur dix si l'attaquant est monté ou si leur retraite est coupée. Ils peuvent arrêter un messager isolé sur leur route (8+ sur 2d6).

**Qui calcule.** Le tableau ci-dessus est appliqué par `outils/vues.mjs`, que l'arbitre lance après avoir écrit la vérité : contact dans le même secteur, vue à 500 m, ou jusqu'à 1 000 m d'un secteur au secteur voisin, pour ce qui est à découvert, dragon en vol sur 1 500 m, dragons en vol et escadres visibles à 3 000 m, effectif vu de loin faux de 30 % au plus. Il applique aussi la nuit, les habitants, la liste des messagers de chaque camp et ce qu'un camp ignore des siens. Ce qui est sous les toits ne se voit qu'au contact ou par le réseau. Les portées sont dans `etat/vision.json` et l'arbitre peut les changer. Le réseau, les habitants, les rumeurs, les ruses et tout ce qui touche aux personnes restent du jugement de l'arbitre, qui retouche les vues après le calcul.

**Les atouts.** Avant la partie, chaque camp peut acheter des atouts (30 points au plus, pris sur le budget de son armée) : leurs règles sont dans `regles/atouts.md`. Ils se posent après la mise en place (`outils/atouts.mjs appliquer`), restent secrets pour l'adversaire jusqu'à ce qu'ils jouent, et l'arbitre en tient le registre (`etat/atouts.json`). Un atout peut changer le plafond d'ordres d'un siège, murer une porte (16 points, elle ne s'ouvre plus) ou épargner de la colère (réserve de vivres).

**Dans les murs.** Les rues et les toits bornent la vue : une troupe au sol ne voit ce qui est à découvert dans la ville qu'à 300 m, et jusqu'à 500 m d'un quartier au quartier voisin. Les éclaireurs et les dragons en vol gardent leurs portées.

**Le Donjon Rouge est une enceinte close.** Du dehors, on n'y voit que ce qui garde le mur extérieur ; du dedans, on ne voit dehors que depuis ce mur. Une troupe entrée dans l'enceinte n'y reconnaît que ce qui se bat et ce qui tient le même lieu qu'elle : le reste des cours et des murs intérieurs lui reste caché tant que l'arbitre ne le montre pas. Un dragon en vol voit par-dessus les murs ce qui est à découvert.

**La nuit.** De la tombée du jour à l'aube, on ne voit à découvert qu'à 150 m, et rien d'un secteur au secteur voisin ; un dragon en vol ne voit que ce qu'il survole à moins de 500 m, et lui-même comme une escadre ne se voient qu'à 1 000 m. De loin, la nuit, on sait qu'une troupe est là sans pouvoir la compter. Un secteur qui brûle est éclairé : on y voit comme en plein jour. Le contact ne change pas.

**Les habitants.** Dans un secteur en troubles (colère 4 ou plus) contre un camp, l'autre camp sait où sont les troupes de ce camp, toits compris, et à peu près combien.

**Ce qu'un camp ignore des siens.** Un camp ne sait de ses propres pions que ce qui lui en parvient. Un roi pris en secret, une troupe coupée de tout : son camp le voit tel qu'il le croyait, jusqu'à ce que la nouvelle arrive.

Un renseignement porte toujours sa source et son âge. L'arbitre peut rendre un renseignement faux quand le jet le dit ; il ne le signale pas. Ce qui n'est plus observé reste dans la vue du camp et vieillit ; au-delà de six tours d'assaut sans nouvelle, il n'en reste que l'existence, sans position.

### Les types de la seconde partie — commandement et brouillard

- **Messagers montés** (`soutiens`). Chaque tour, **deux ordres** du camp partent sans délai de transmission, où que soit la troupe sur la carte ; le camp les désigne, sinon ce sont les deux ordres les plus lointains. **Pour un camp qui commande par cavaliers (13 bis), ils valent autre chose : deux cavaliers de plus à la main du souverain, par achat.**
- **Nef amirale.** Les ordres aux navires de son camp partent sans délai (chapitre 7 bis).
- **Éclaireurs avancés, piquets, espions, chasseurs d'espions.** Ils ont joué avant le premier tour (ci-dessous) ; l'arbitre n'a plus rien à en faire.

### La reconnaissance d'avant la bataille

Elle se joue entre le sceau des armées et le premier tour, **sans arbitre** : le serveur la résout (`outils/reconnaissance.mjs`).

**Les quatre pièces.** Elles s'achètent sur le budget de l'armée et se placent pendant la composition, à l'aveugle.

| Pièce | Prix | Au plus | Ce qu'elle fait | Ce qui l'arrête |
|---|---|---|---|---|
| Éclaireurs avancés | 2, le premier gratuit | 3 | Posés n'importe où sur la carte : rapportent ce qui se tient à 1 000 m (500 m pour ce qui est dans les murs, 250 m pour une troupe discrète), effectifs justes. Ne voient pas ce qui est à bord | Un piquet adverse à 1 000 m (500 m si l'éclaireur est dans les murs) |
| Piquets | 2, le premier gratuit | 3 | Posés dans sa propre zone : prennent tout parti d'éclaireurs à portée | Rien ; ne voient pas les espions |
| Espion | 3 | 2 | Une question sur un sujet : ce que l'adversaire a acheté, compté, sans lieu. Voit ce qui est à bord et dans les murs | Un chasseur d'espions adverse sur le même sujet |
| Chasseur d'espions | 2 | 2 | Garde un sujet de sa propre armée | Rien ; ne voit pas les éclaireurs |

**Les sujets** sont une liste fermée : dragons, cavalerie, gens de trait, engins de siège, scorpions et chasseurs de dragons, flotte, feu, troupes discrètes. Un espion ne demande que ce que l'adversaire peut acheter ; Vhagar, tirage secret, n'en fait pas partie.

**Le déroulé.**

1. Les deux camps scellent leur armée, pièces de reconnaissance comprises.
2. **Les prises.** Chaque camp apprend ce que ses piquets et ses chasseurs ont pris, et rien d'autre. Pour chaque prise il choisit : **tuer** (l'adversaire saura que sa pièce n'est pas rentrée) ou **retourner** (elle rentre avec un faux rapport qu'il dicte : pour un éclaireur, ce qu'il laisse dire de vrai et jusqu'à trois troupes inventées ; pour un espion, de faux chiffres). Un piquet ou un chasseur ne retourne qu'une pièce ; les autres sont tuées.
3. **Les rapports.** Chaque camp reçoit ce que ses éclaireurs ont vu et ce que ses espions ont compté. Le rapport d'une pièce retournée est rendu comme un vrai : seul le recoupement l'évente.
4. **Le redéploiement.** Chaque camp déplace au plus **un tiers de ses pions**, dans sa zone, sans rien acheter ni vendre, et sans voir ce que fait l'autre. Puis la partie commence.

**Ce qu'il en reste au premier tour.** Tout est déjà dans la vue de chaque camp : les troupes vues la veille (là où elles étaient ; une troupe redéployée depuis n'y est plus), les fausses troupes comme les vraies, les réponses des espions, les endroits où des éclaireurs ne sont pas rentrés et ceux où l'on en a pris. L'arbitre n'y touche pas : une fausse troupe disparaît d'elle-même de la vue quand une troupe du camp trompé arrive sur place et n'y trouve personne.
- **Discrets** (coupe-jarrets, chasseurs de dragons, boutre, éclaireurs, barques) : repérés à 250 m seulement, comme les éclaireurs ; la nuit, à 150 m. La pluie et le brouillard raccourcissent ces distances.
- **Tapis** (réglage du 9 décembre). Une troupe que l'arbitre dit cachée n'est vue que de qui tombe dessus (50 m) ou tient le même lieu. Une troupe sous terre (boyau, égout, souterrain, cave) n'est vue que de qui y descend. Les coupe-jarrets, la nuit, ne sont vus de personne tant qu'ils n'ont pas frappé. Qui se bat se voit : le combat lève tout cela.
- **Se glisser.** Une troupe cachée qui **passe** à 100 m d'une troupe ennemie, ou qui **sort** de sa cache près d'elle, jette 2d6 : 8 ou plus, elle reste cachée. +2 de nuit ; +1 si son type est discret ; −1 par centaine d'hommes ; −2 si l'adversaire fouille ce tour ou porte des torches à 50 m au plus. Raté, elle perd sa cache : l'adversaire la voit et a l'initiative. Raté de 4 ou plus, elle est surprise (+2 à qui l'attaque). Une troupe qui reste tapie ne jette rien : c'est à qui la cherche de jeter (ci-dessous). Réglage du 9 décembre, non éprouvé en partie.
- **Débusquer.** Pour trouver une troupe tapie, il faut la chercher, à 150 m au plus : une troupe qui **fouille** le tour entier (9+) ou qui **écoute** sans s'arrêter (10+) jette 2d6 ; +1 à 50 chercheurs, +2 à 150 ; −1 de nuit ; +1 si la troupe tapie compte 100 hommes ou plus, +1 si elle a marché ce tour, −1 si elle est sous terre. Trouvée, elle est vue ce tour-là. Ce qu'un camp savait déjà reste dans sa mémoire, et vieillit comme le reste.
- **Passer sans être vu.** Une troupe cachée, ou une troupe discrète, qui passe à 100 m d'une troupe ennemie ou sort de sa cache près d'elle jette 2d6 : 8 ou plus, elle n'est pas vue ; +2 de nuit, +1 troupe discrète, −1 par centaine d'hommes, −1 si l'adversaire est en garde (barricade, rempart, poste), −2 s'il fouille ou porte des torches à 50 m. Ratée, elle est vue et l'adversaire a l'initiative ; ratée de 4, elle est surprise. Les sentinelles n'ont pas besoin d'ordre pour cela.
- **Le lieu tenu.** Une troupe qui se tient à 50 m de l'endroit où l'on avait vu l'ennemi, et qui n'y voit personne, efface cette observation : son commandant le sait aussitôt, le souverain à la voix ou à l'arrivée du rapport. Une troupe cachée qu'on piétine sans la voir disparaît donc de la carte.

### Les consignes permanentes

Une troupe à qui personne n'a rien ordonné n'est pas inerte : elle applique la **consigne permanente** de son type, là où elle se trouve. « Sans ordre » veut dire : ni ordre de ce tour, ni ordre d'un tour passé qu'elle poursuit, ni marche en cours. Cela vaut pour les deux camps, et ne coûte aucun cavalier.

- **Elle ne change jamais de quartier.** Une consigne fait prendre un poste ou tirer ; elle ne fait pas marcher.
- **Tout ordre la remplace**, d'où qu'il vienne : le souverain, un commandant, l'ordre de sa bataille.
- **Elle est connue.** Le pion la porte (« Sans ordre : … ») ; son camp la lit, l'ennemi non.

| Qui | Où | Ce qu'elle fait |
|---|---|---|
| Troupe à pied (ni montée, ni train, ni ouvriers) | Dans les murs, dans le quartier d'une porte, sans ennemi dans ce quartier | Monte sur le mur au plus près de la porte : elle est sur le rempart, vue du dehors, et comptée contre l'escalade |
| Troupe qui a une arme de tir | Sur un rempart | Tire à vue sur l'ennemi qui vient à portée, une fois par heure, tant qu'elle a des flèches |
| Troupe **ébranlée** | Partout | Reste où elle est et se remet : elle ne remonte pas d'elle-même au rempart (il faut un ordre). Encore au créneau, elle tire, à −1 |
| Batterie de scorpions | Partout | Tire sur un dragon ennemi qui agit à 350 m |
| Toute troupe | Partout ailleurs | Tient son quartier et se défend si l'ennemi y entre |

La table est dans `donnees/consignes.json` ; l'horloge la joue seule (`outils/consignes.mjs`). Pour qu'une troupe ne monte pas au mur ou retienne son tir, il suffit de lui donner un ordre (« Placer en réserve », « Retenir le tir »).

## 14. Les personnes

**Fuir est permis à tout moment.** Une personne peut recevoir l'ordre de fuir sans attendre que l'alarme soit donnée au château. (L'alarme est donnée dès qu'une porte de la ville tombe ou qu'un feu prend dans les murs, quelle qu'en soit la cause ; elle ne compte plus pour la fuite.)

**Préparation.** Un groupe a besoin de deux tours entiers pour se préparer avant son premier test, comptés depuis le début de la bataille : pas avant le tour 3 ; pas avant le tour 5 s'il porte le roi alité (réglage `alarme` de `echelles/ville.json`).

**Ce que fuir coûte : la ville.** Quand la nouvelle se sait, la colère monte de 1 contre le camp du fuyard dans **chaque quartier dans les murs**, de 2 si c'est le roi ; une seule fois par personne. La nouvelle se sait quand une tentative est arrêtée en chemin (5 ou moins), ou quand le réseau adverse apprend un départ (voir plus bas) et le répand. Une fuite réussie que personne n'apprend ne coûte rien de ce côté.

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
| Une tentative du groupe a déjà été arrêtée en chemin (les Noirs sont en alerte) | −1 |
| Une troupe adverse en état tient ou guette **un lieu que la route traverse** (le lieu même, pas seulement le quartier) | −1, et sur un échec net (5 ou moins) le groupe est **pris par** cette troupe |

| Total | Effet |
|---|---|
| 9+ | Sortis de la ville ; hors jeu, sauf poursuite ordonnée au tour suivant |
| 6–8 | Cachés en ville dans un secteur ; nouveau test deux tours plus tard ; trouvables par le réseau |
| 5 ou moins | Arrêtés en chemin : restent au château, ou pris si les Noirs tiennent le lieu. **La tentative est éventée** : pas de nouvel essai avant quatre tours, les Noirs apprennent qu'on a tenté de sortir du château (leur compte rendu le dit), et les essais suivants du groupe se font à −1 |

Une fuite manquée n'est donc pas gratuite, et une fuite réussie non plus : voir le barème (chapitre 15), « personne sortie de la ville ».

**Ce qu'on sait de ceux qui partent.** Ce qu'un camp savait d'une personne avant la bataille (où loge le roi, où est le trésor) vieillit : « probable » après six heures de bataille sans nouvelles, « douteux » après un jour ; le lieu dit reste le dernier connu. À chaque fin de tour, un camp qui a un réseau debout jette 2d6 pour apprendre qu'une personne clé a quitté la ville : 9 ou plus, +1 si la sortie a six tours, +2 si elle en a douze. Réussi, il sait qu'elle est partie, pas où elle est.

**Quitter la carte.** Des personnes sorties de la ville quittent la carte : leur pion est retiré, elles ne peuvent plus être vues, prises ni commandées. Une troupe, un navire ou un dragon peut aussi quitter le champ de bataille, sur l'ordre « Quitter le champ de bataille » : il lui faut gagner un bord de la carte (la plaine du nord, la plaine du couchant, la rive sud, l'embouchure, la Néra en amont, la baie) et n'avoir aucun ennemi au contact (400 m) à la fin du tour ; un dragon en vol sort de n'importe où. Les passagers suivent leur navire. La sortie est définitive : qui a quitté la carte ne revient pas, ne compte plus dans aucun combat et ne tient plus aucun quartier. Au contact de l'ennemi, la sortie se juge (poursuite, chapitre 10). Le compte des points n'est pas changé par une sortie.

Une personne est **prise** quand une troupe noire tient le lieu où elle se trouve et que sa garde est défaite ou s'est rendue. Le sort d'un prisonnier se décide par un ordre des joueurs, jamais par l'arbitre.

Le **trésor** se déplace comme un pion à 2 km/h et demande un chariot ou une nef.

## 14 bis. Le temps qui presse

Le temps n'est gratuit pour personne. Ces comptes se font **une fois par jour, à l'aube**. **Le moteur les fait lui-même** quand `fin-de-tour` franchit l'aube (`outils/auto.mjs`), à partir de ce que l'arbitre a marqué (`marquer`, `apaiser`) ; l'arbitre les dit dans les comptes rendus et peut les couper en donnant sa raison (`--sans-aube`).

**Le train de bagages (chapitre 14 ter).** Chaque armée traîne un ou deux **trains** : des chariots de flèches, de vivres et de charpie, soixante valets et charretiers qui ne se battent pas (mêlée 0, moral 4). Un train marche à 2,5 km/h sur route, 1,5 en ville, et ne quitte ni les routes ni les rues. C'est un pion comme un autre : on le déplace par un ordre, on le voit, on l'attaque.

- **Flèches.** Une troupe de tir — **ou une batterie** — qui passe un tour **au calme** à 250 m ou moins d'un train de son camp retrouve ses douze tours de flèches (les tirs que l'horloge règle seule comptent : une batterie qui a tiré n'est pas au calme). La vue de chaque camp signale en tête ses troupes à trois tours de traits ou moins (`a_court_de_traits`), avec le train le plus proche. « Au calme » : ni combat, ni tir, ni marche ce tour, aucun ennemi dans son secteur — la même condition que le repos.
- **Blessés.** La moitié des pertes sont des morts ; l'autre moitié est hors de combat, et **la moitié de ceux-là** sont des blessés légers. Dans les mêmes conditions, ils reviennent dans les rangs : un dixième des hors de combat par tour (cinq hommes au moins), jusqu'à ce que tous les blessés légers soient rentrés.
- **Perdre son train.** Un train en déroute, rendu, pris ou brûlé ne ravitaille plus personne ; un train qui s'est battu dans le tour non plus. Pris intact, il ne sert pas au vainqueur (ce ne sont pas ses flèches ni ses mestres) : l'arbitre le marque `pris`.

**Le moteur le compte seul** à `fin-de-tour` (`--sans-ravitaillement` pour l'empêcher) et l'écrit dans ce qui a changé.

**Les vivres.** On compte en **rations** : une ration nourrit un homme un jour. À chaque aube, chaque troupe mange une ration par homme (les trains, les navires et les troupes à bord ne comptent pas). Le moteur fait le compte (`outils/vivres.mjs`, réglages sous `vivres` dans `echelles/ville.json`) ; l'état est dans la vérité, sous `vivres`.

- **Le Donjon Rouge a une réserve fixe** : 12 000 rations au début, et elle ne revient pas.
- **Chaque quartier de la ville donne 300 rations par jour à qui le tient**, sans colère : c'est ce que le marché fournit. **Un faubourg ou le port, hors les murs, en donne 150** ; la campagne et l'eau ne donnent rien. Un quartier qui brûle ne donne rien ; un quartier qui a brûlé donne la moitié.
- **Tenir un quartier, c'est y être seul.** Le camp qui y a seul des troupes le tient. Si les deux camps y sont, on s'y bat et il ne nourrit personne. Vide, il reste à celui qui l'a tenu le dernier.
- **Réquisitionner.** Un camp peut prendre 300 rations de plus dans un quartier qu'il tient (150 dans un faubourg ou au port), trois fois par jour au plus par quartier. **Une seule par quartier et par heure.** Chaque réquisition compte 1 de colère contre le camp qui prend (voir « Un seul compte », chapitre 12) et entame sa part gratuite de 100 ; la part se refait de 100 par jour. C'est un ordre : **« Réquisitionner les vivres »**, donné à une troupe à pied ou à cheval avec le quartier pour lieu ; elle y va, et la réquisition se fait quand elle y est (une par ordre). L'horloge la joue seule ; pour un ordre en phrases, l'arbitre passe `node outils/vivres.mjs requisitionner --camp X --secteur Y`.
- **On achète les vivres avec la troupe.** L'armée venue du dehors arrive avec cinq jours de rations par homme, chargées sur ses trains. Un train pris, brûlé ou en déroute emporte ses rations avec lui.
- **Qui mange quoi.** Une troupe mange d'abord la part gratuite des quartiers de son camp, puis ses magasins (les réquisitions), puis ses trains. La garnison du donjon mange comme les autres tant que son camp tient un quartier voisin du château, et ne touche à la réserve qu'en dernier. **Quand plus aucun quartier voisin n'est à elle, l'enceinte est coupée** : la garnison ne vit plus que sur la réserve. Prendre les quartiers autour du château, c'est donc commencer à l'affamer.
- **La faim.** Une troupe qui n'a pas sa ration compte un jour de faim : moral −1 le premier jour, −1 encore le deuxième, et à partir du troisième −1 et un homme sur dix déserte, chaque aube. Dès qu'elle mange, le compte repart de zéro (le moral perdu ne revient pas tout seul).

- **Rendre ce qu'on a pris.** Les rations servent aussi à tenir la ville : l'ordre **« Distribuer du grain »** en donne 300 aux habitants d'un quartier que le camp tient, et fait baisser sa colère (chapitre 12, « Tenir la ville : trois ordres »). Réquisitionner nourrit la troupe et fâche le quartier ; distribuer apaise le quartier et affame la troupe : c'est le même grain.

`node outils/vivres.mjs etat --camp X` dit où en est un camp. Les fermes et les bourgs de la campagne (chapitre 4 bis) ne sont pas encore branchés sur ce compte.

**La ville occupée se retourne.** La colère d'un secteur tenu par l'assaillant monte de 1 contre lui **une aube sur deux** s'il ne s'y est rien passé pour l'apaiser (vivres distribués, proclamation réussie, pillards pendus) ; **à chaque aube** si le secteur a brûlé. Un secteur que l'on a ravitaillé ou apaisé la veille ne bouge pas, et son compte repart de zéro. **L'occupation seule ne mène pas à l'émeute** : elle s'arrête à 4 (les troubles) ; au-delà, il faut un acte — un feu, un combat de rue, un pillage.

**La garnison enfermée s'use.** Une troupe du défenseur **enfermée** (plus aucune issue libre) et **sommée** au moins une fois teste son moral à chaque aube, avec +1 pour ses murs (comme à tout test, chapitre 10), −1 par jour entier d'enfermement et −1 si un dragon ennemi est à vue sans dragon ami. Ratée de 1 à 3 : elle murmure, moral −1. Ratée de 4 ou plus : elle parlemente d'elle-même par-dessus son chef, ou ouvre si on lui offre quartier. La règle « troupe intacte : ébranlée seulement » ne joue pas ici.

**Les traits ne se refont pas** (chapitre 6), et les engins détruits non plus.

## 14 quater. Le temps qu'il fait

La bataille a une **date**, et la date donne la **saison**. La saison donne les chances de chaque jour ; le moteur tire, range les épisodes dans la vérité (`meteo`) et les applique seul. Un épisode tient sur une **plage** : quelques heures pour une averse ou une chaleur de midi, une matinée pour un brouillard, jusqu'à deux jours pour une pluie d'automne. **Le temps qu'il fait est public** — chacun le sent, la table le montre ; **la suite ne l'est pas** : personne ne sait quand la pluie cessera.

| Par jour | Printemps | Été | Automne | Hiver |
|---|---|---|---|---|
| Chaleur (dont canicule) | 10 % | 55 % (3 sur 10) | 12 % | — |
| Pluie (dont battante) | 35 % (1 sur 4) | 20 % (6 sur 10, courtes) | 45 % (1 sur 4, longues) | 50 % (1 sur 5, longues) |
| Brouillard (dont épais) | 20 % | 5 % | 35 % | 40 % |

Un jour chaud, pluvieux ou brumeux rend le suivant plus probable. La chaleur tient du milieu de la matinée à la fin de l'après-midi. Le brouillard monte du fleuve avant l'aube et se lève dans la matinée (plus tard en saison froide), ou tombe le soir pour la nuit. La pluie casse la chaleur.

| Temps | Marche | Vue | Tir | Autre |
|---|---|---|---|---|
| Forte chaleur | −15 % | | | une troupe qui marche ou combat prend 1 de fatigue de plus **un tour sur deux** |
| Canicule | −30 % | | | 1 de fatigue de plus **à chaque tour** de marche ou de combat ; personne ne se repose |
| Pluie | −15 % | portées × 0,6 | −1 | le feu prend mal (−3 à son dé) |
| Pluie battante | −35 % | portées × 0,35 | −2 | le feu prend mal (−3) ; des rafales se lèvent |
| Brouillard | −10 % | portées × 0,3 | −2 | les scorpions tirent comme dans la fumée |
| Brouillard épais | −20 % | portées × 0,15 | −2 | idem ; on ne compte plus rien de loin |

Les malus se cumulent entre eux et avec la nuit. Les portées réduites valent pour tous : troupes, guetteurs, dragons en vol.

**Le vent.** Il a une **direction** (la rose à huit branches : d'où il vient) et une **force** : calme plat, brise, vent établi, grand vent. Il est tiré selon la saison (l'été, il vient surtout de la baie, au sud-est ; l'hiver, du nord), puis **chaque heure** il peut tourner d'un cran de rose (1 chance sur 4, dont une fois sur trois pour revenir vers le vent de saison), mollir ou fraîchir (1 sur 6, en glissant vers la force que donne la saison). Il décide de la course des incendies (chapitre 11) et de la marche des navires (chapitre 7 bis). Tout le monde le sent : il est public.

**Le moteur fait tout seul** à `fin-de-tour` : il avance le vent, tire le jour nouveau, dit le temps qu'il fait et ses effets, et les applique au tir, à la marche, aux vues, au feu et à la fatigue. `fin-de-tour --date 14/8` (ou `--date automne`) pose la météo d'une partie ; `--sans-meteo` la fige pour un tour. Sans date posée, il n'y a pas de météo.

## 15. La fin et la victoire

La partie s'arrête dans deux cas seulement, et **il n'y a pas d'heure limite** :

1. **L'objectif de l'attaquant est tenu.** Ici : le Donjon Rouge est pris ou rendu.
2. **L'arbitre juge cet objectif impossible à atteindre.** C'est un jugement, pas un compte d'heures : il le rend quand l'attaquant n'a plus aucun moyen raisonnable de prendre le château — Rhaenyra tuée ou prise, les Noirs qui renoncent, une armée hors d'état d'attaquer, un secours ennemi maître du terrain et du ciel. Un revers, une trêve, une heure sans progrès ou la tombée de la nuit ne suffisent pas : tant qu'un moyen reste, la partie continue.

Quand l'arbitre arrête la partie, il le dit dans le compte rendu des deux camps, avec ses raisons en deux ou trois phrases, puis il fait le compte ci-dessous. S'il voit la fin venir sans qu'elle soit acquise, il peut en avertir l'attaquant (« ce qui vous reste pour prendre le château »), sans rien révéler de ce que son camp ignore.

| Élément | Points pour les Noirs |
|---|---|
| Donjon Rouge tenu | +18 |
| Les Noirs ont pris pied dans l'enceinte du Donjon Rouge (une troupe noire debout dans le château), sans le tenir encore. Ne s'ajoute pas au Donjon tenu | +6 |
| Chaque porte de la ville forcée (enfoncée, en brèche ou ouverte) **et tenue** : une troupe noire debout dans son quartier intérieur | +2 pour chacune des deux premières, +1 pour chaque suivante ; comptées avant les quartiers dans un plafond commun de 10 points |
| Chaque cour ou bâtiment du Donjon tenu par au moins 100 Noirs en ordre, sans troupe verte à ce lieu (3 lieux au plus) | +1 |
| Chaque personne prise | Sa `valeur` |
| Chaque personne sortie de la ville, **si le Donjon Rouge est tenu par les Noirs** à la fin (un roi qui abandonne sa capitale perdue) | La moitié de sa `valeur`, arrondie au-dessus |
| Trésor pris | Sa `valeur` × la part encore présente |
| Trésor sorti de la ville (embarqué, posé hors les murs ou parti de la carte), **si le Donjon Rouge est tenu par les Noirs** à la fin. Jamais en plus de « trésor pris » | La moitié de ce qu'il aurait valu pris, arrondie au-dessus |
| Chaque dragon vert pris vivant (son pion porte un `statut` contenant « pris » ; un dragon enchaîné l’est dès que les Noirs tiennent son secteur ; dans la Fosse aux Dragons, dès qu’une troupe noire y est debout) | Sa taille |
| Chaque dragon vert abattu | Sa taille |
| Quartiers **dans les murs** tenus par les Noirs à la fin (passés à eux par deux tours de tenue en ordre, qui ne brûlent pas, et **tenus dedans** : une garnison noire en ordre — ni ébranlée ni en déroute — d'au moins **150 hommes** dans le quartier même ; une troupe dans un quartier voisin ne suffit pas), après les points des portes, dans le plafond commun de 10. Les faubourgs et le port ne rapportent rien | +1 |
| Somme des colères contre les Verts **dans les murs**, par tranche de 5 (hors de la ville : 0 point) | +1 |
| Chaque personne tuée par l'assaut, le feu ou la soldatesque des Noirs (note `mort_par: "noirs"`) | − la moitié de sa `valeur`, arrondie au-dessus |
| Trésor brûlé ou pillé par la troupe | Rien, et −2 |
| Le réduit pris par le feu **des Noirs** (Maegor incendié). Le feu que le défenseur allume dans son propre château ne retire rien aux Noirs. | −3 |
| Chaque dragon noir perdu | −2 × sa taille |
| Le vieux septuaire tenu par les Noirs à la fin (une troupe noire en ordre d'au moins 150 hommes dans l'enclos, aucune verte) | +3 |
| Rhaenyra tuée ou prise (la partie s'arrête aussi, ci-dessus) | −10 |
| Daemon tué ou pris | −6 |
| Chaque secteur au feu niveau 3 **allumé par les Noirs** (un feu vert se paie par la colère, pas au score) | −2 |
| Somme des colères contre les Noirs **dans les murs**, par tranche de 5 (hors de la ville : 0 point) | −1 |
| Chaque pion de troupe **verte** détruit ou parti de la carte à la fin (la déroute et la reddition ne comptent pas), cinq au plus | +1 |
| Chaque pion de troupe **noire** détruit ou parti de la carte à la fin (de même), cinq au plus | −1 |
| Chaque engin de siège noir détruit (tour de siège, trébuchet) | −2 |
| Chaque train noir pris ou brûlé | −1 |
| Chaque sortie victorieuse des Verts (trois au plus) | −1 |
| Vhagar revenu et maître du ciel à la fin | −6 |
| Pression de l'ost, à partir de la première aube située dans les 24 h avant son arrivée : chaque aube sans pied noir solide dans le Donjon (150 hommes en ordre) ; après l'arrivée de l'avant-garde | −1 par aube avant l'arrivée ; −2 par aube après (plafond −8) |
| Domination maritime à la fin : pour chacune des trois voies (baie, embouchure, Néra en amont), la force navale d'un camp atteint au moins le double de celle de l'autre | +1 aux Noirs par voie dominée ; −1 par voie dominée par les Verts (maximum ±3) |

La force navale d'une voie est la somme des coques opérationnelles des escadres, galères, nefs à scorpions et nefs amirales présentes dans son secteur, multipliées par leur qualité (`nefs × qualité` dans `donnees/types-pions.json`). Une force nulle ne domine pas ; si l'ennemi n'a aucun navire de combat dans la voie, une force positive la domine. Cogues, chalands, boutres et brûlots ne comptent pas. Le score lit les positions et les pertes inscrites à la fin : posséder une flotte ou l'avoir fait naviguer plus tôt ne suffit pas.

**Réglage du 10 décembre : les étapes du siège comptent davantage.** Une porte forcée et tenue vaut 2 points pour chacune des deux premières et **1 point pour chaque porte suivante** ; les quartiers tenus dans les murs valent 1 point chacun. Portes et quartiers partagent toutefois un plafond de **10 points** : les portes sont comptées d'abord, puis les quartiers jusqu'au plafond. Prendre pied dans l'enceinte du Donjon vaut 6 points avant même de le tenir, et le Donjon tenu en vaut 18. Les seuils sont **25 pour une victoire amère, 35 pour une victoire et 45 pour un triomphe**. Les quartiers et les portes peuvent donner une victoire amère, mais **Victoire** et **Triomphe** exigent que le Donjon Rouge soit tenu par les Noirs. Raison : les étapes et la ville comptent sans remplacer le trône.

**Pression de la relève.** À partir de la première aube située dans les 24 heures avant l'arrivée de l'avant-garde du roi, chaque aube où les Noirs n'ont pas de pied solide dans le Donjon (au moins 150 hommes en ordre) leur coûte 1 point. Après l'arrivée de l'avant-garde, chaque aube coûte 2 points. Cette pression plafonne à −8 ; son malus courant s'efface quand le pied solide est pris. La relève ne termine pas la partie : elle rend l'attente de plus en plus coûteuse.

**Ce que le défenseur fait compte.** Les trois dernières lignes paient ce que les Verts **font**, pas seulement ce qu'ils gardent : un engin brisé, un convoi pris, une sortie qui réussit. Une sortie est victorieuse quand une troupe sortie par ordre (« faire une sortie ») prend le passage qu'elle attaquait ou met son adversaire en déroute ; l'horloge la compte seule (`exploits.verts.sorties`). Une sortie jugée à la main s'ajoute par `--sorties N` au compte final. Trois sorties comptent au plus : au-delà, le défenseur ne gagne rien à sortir pour le point.

**Vivant et intact.** Une personne ne vaut ses points que **prise vivante** ; le trésor, que pris intact. Un dragon vert pris vivant ou abattu rapporte sa taille : sa destruction ne doit pas valoir moins que sa capture. C'est ce qui fait le prix de chaque voie : le feu est rapide et brûle ce qu'on venait chercher, la négociation et l'assaut à pied sont lents et le gardent. Quand une personne meurt, note qui en porte la faute.

| Total | Issue |
|---|---|
| 45 et plus | **Triomphe** : la reine règne sur une ville entière et un parti vert décapité |
| 35–44 | **Victoire** : le trône est pris, la guerre continue |
| 25–34 | **Victoire amère** : la ville est à elle, mais brûlée, hostile, ou le roi court toujours |
| Moins de 25 | **Échec** |

*Les seuils sont 25, 35 et 45. Tenir deux faubourgs et deux portes pendant que le roi dort à Maegor ne suffit plus à gagner : il faut aller au château.*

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

**Réglage du 9 décembre : hors les murs du château.** Une troupe postée sur un lieu du château qui est dehors (la ruelle de la poterne, la place de la barbacane, le pied de la falaise) n'est pas cachée par l'enceinte : elle voit et se voit avec les règles ordinaires du quartier, comme dans une rue : ceux qui sont dehors comme elle et les guetteurs du mur la reconnaissent. Il en va de même de l'assaillant arrivé au pied des murs sans y tenir de poste. Les guetteurs postés sur une courtine ou une tour voient au-dehors à la portée du rempart, et on les voit du dehors. Ce qui est dans les cours, les salles et les caves reste invisible.

**Réglage du 9 décembre : la route prudente du cavalier.** Un cavalier ne prend plus toujours le plus court : il contourne un quartier que l'ennemi tient seul ou dispute, tant que le détour ne coûte pas plus du double du trajet. Au-delà, il passe au plus court et risque le jet. Un réseau caché ne tient pas un quartier ; un parlementaire va droit au chef d'en face. Le souverain lit, pour chaque bataille, la route de sa lettre, sa durée et son risque d'après ce qu'il voit.

**Réglage du 9 décembre : l'échange de tirs installé.** Deux troupes qui se tiraient déjà dessus à l'heure d'avant, et dont aucune n'a bougé, n'empêchent plus une accalmie : le tour peut durer plusieurs heures, et leur duel se rejoue seul à chaque heure, avec ses pertes et ses flèches. Si l'une marche, si une troupe qui se taisait ouvre le tir ou si un combat s'engage, les joueurs reprennent la main à la fin de l'heure.

**Réglage du 9 décembre : l'issue d'un combat est gardée.** Un assaut qui n'a pas été repoussé (bloqué, pied gagné, percée) se poursuit de lui-même l'heure suivante, tant que l'assaillant est là, en état, et n'a pas reçu d'autre ordre ; repoussé, il s'arrête et demande un nouvel ordre. Le dernier ordre reçu commande : une troupe à qui l'on a dit de tenir, de se replier ou de ne plus attaquer depuis le dernier combat (à elle ou à sa bataille) ne repart pas à l'assaut, même une heure plus tard. Un ordre en phrases qui ne dit ni l'un ni l'autre va à l'arbitre. L'issue de l'heure est écrite à chaque combat, qu'il soit réglé par l'outil, par l'horloge ou à la main par l'arbitre.

**Réglage du 9 décembre : la portée se mesure.** Un tir ne part que si la cible est à la portée de l'arme, mesurée en mètres de troupe à troupe (plus 40 m : une troupe tient un lieu). Être dans le même quartier ou le quartier voisin ne suffit plus, ni pour un tir ordonné, ni pour une riposte, ni pour un tir de couverture. Un ordre de tir sans personne à portée n'est pas joué, et le journal dit à quelle distance est l'ennemi le plus proche. Il faut aussi voir sa cible : la nuit, on ne tire qu'à 150 m, sauf sur un quartier qui brûle ; la pluie et le brouillard raccourcissent encore. Un ordre de tir d'une heure passée, que la troupe poursuit, repasse la même mesure à chaque heure : il reprend seul dès que l'ennemi revient à portée.

**Réglage du 9 décembre : le dragon qui a volé s'entend.** Un dragon déplacé dans le tour a volé : il s'entend à 1 000 m, murs ou non, de jour comme de nuit, même s'il est posé à la fin du tour. Qui l'entend sait vers quel quartier, pas où au juste. La marque vient de l'outil qui le déplace, non de la phrase de l'arbitre. Un dragon déjà posé qui ne bouge pas reste silencieux. Non éprouvé en partie.

**Réglage du 9 décembre : non revu depuis la nuit.** De nuit, une troupe ennemie qu'on ne voit plus parce qu'il fait noir — son endroit serait vu de jour par les mêmes yeux — reste à sa place dans la vue, avec la mention « non revu depuis la nuit » : elle n'est ni « perdue de vue » ni « partie ». « Parti » ne se dit que lorsqu'on revoit l'endroit vide. La mention ne dépend pas de ce que la troupe a fait : seulement de l'heure et des yeux du camp. Non éprouvé en partie.

**Réglage du 9 décembre : le face-à-face installé.** Deux troupes ennemies déjà dans le même quartier à la fin du tour d'avant, dont aucune n'a d'ordre d'assaut ni de tir en cours, ne coupent plus l'accalmie : elles se regardaient déjà. Si l'une bouge ou attaque, le tour est coupé au contact comme avant. Un ordre à heure dite et le signal rompent toujours l'accalmie. Non éprouvé en partie.

**Réglage du 9 décembre : le signal et la couverture d'un dragon.** Le signal donné par un souverain est écrit sur sa feuille du tour (champ `signal`), en plus du registre de la table (`etat/signaux.json`, un rang par camp : le signal d'un camp ne fait jamais partir les ordres de l'autre). « Couvrir une colonne » n'a pas de règle chiffrée pour un dragon : l'horloge en fait une question à l'arbitre. S'il passe bas sur ce qui tire sur la colonne, c'est une passe d'intimidation, avec son dé et le tir des batteries ; s'il reste haut, il ne fait taire personne. Non éprouvé en partie.

**Réglage du 9 décembre : dominer un quartier.** Les trois gestes pour le peuple (grain, proclamation, pillards pendus) ne demandent plus de tenir le quartier **seul** : il suffit de le **dominer**, c'est-à-dire d'y être seul ou d'y avoir au moins quatre fois les hommes de l'ennemi. Et le combat de rue que livre dans les murs le camp qui domine ainsi le quartier ne monte pas la colère contre lui : il en chasse un reste. Raison : à colère 5, il fallait chasser l'ennemi pour nourrir, et le chasser déclenchait l'émeute ; le défenseur bloquait tout en laissant une poignée d'hommes. La réquisition, elle, demande toujours d'être seul. Le rapport de quatre est choisi, non éprouvé en partie.

**Réglage du 9 décembre : la marche.** La première étape d'une marche se compte depuis le point où se tient la troupe : jusqu'à la porte ou la brèche (plus 50 m pour la passer), ou jusqu'au centre du quartier voisin, jamais plus que la longueur du lien. Une troupe à 30 m d'une brèche vide ne met plus trois quarts d'heure à la franchir. Les 15 minutes de défilé ne valent que pour une porte intacte : une brèche ou une porte tombée se franchit sans ce délai, seules la capacité du passage et la garde d'en face la freinent. Et la colère d'un quartier ne divise la vitesse par deux que pour le camp qu'elle vise. Non éprouvé en partie.

**Réglage du 9 décembre : les cavaliers.** Deux ordres du même tour pour le même destinataire (une lettre et un rattachement pour le même commandant), ou pour deux destinataires à portée de voix l'un de l'autre, partent avec **un seul cavalier** : même délai, même jet de passage, un seul cavalier consommé. Et un cavalier qui **rejoint les siens** (des troupes de son camp à 150 m de l'arrivée) n'est pas jeté pour les tireurs ennemis qui ne couvrent que ses 200 derniers mètres : il se fond dans la troupe. Raison : un souverain gâchait deux cavaliers pour un trajet, et perdait un ordre sur six dans ses propres lignes dès que son commandant était au pied d'un mur. Non éprouvé en partie.

**Réglage du 9 décembre : bélier et sape à la même porte.** Dans la même heure, on ne retient que le meilleur des deux dés au lieu de les additionner ; les trois heures de sape qui font la brèche se comptent toujours. L'arbitre résout la sape par `porte --moyen sape`, qui tient le compteur. Raison : une porte murée tombait en deux heures sous le cumul. Conséquence voulue : des sapeurs valent plus à un autre point du mur qu'à côté du bélier, et le défenseur doit surveiller deux endroits. Non éprouvé en partie.

**Réglage du 9 décembre : l'escalade d'un pan de mur.** Une troupe à échelles peut assaillir le rempart ailleurs qu'à une porte. Elle longe le mur par l'extérieur jusqu'au point visé, dresse ses échelles (30 minutes), puis monte. **Pan tenu** (une troupe ennemie sur le rempart à 100 m du point) : assaut à l'échelle, comme avant. **Pan vide** : ni combat ni jet, la troupe prend pied sur le rempart, et l'alarme sonne. Elle tient alors un pan de mur, pas encore les rues. L'arbitre le résout par `escalade`. Raison : la carte ne mène au mur que par ses portes, et l'horloge arrêtait devant une porte fermée une troupe qui visait un pan désert. Non éprouvé en partie.

**Réglage du 9 décembre : le rempart au-dessus d'une porte se compte et se fait taire.** « Rempart défendu » n'est plus un oui ou non. On compte les tireurs valides de la garnison : aucun, le bélier frappe à plein ; moins de 50, le rempart ne gêne qu'à moitié (porte de bois : 1d6 + 1 ; porte murée : 1d3 + 1, comme sans défenseur) ; 50 ou plus, comme avant. Ne sont pas valides, pour le tour : une troupe supprimée par un dragon, une troupe à qui une passe d'intimidation a fait baisser la tête, une troupe touchée par un tir d'appui réussi. Raison : 188 tireurs ou 20 pesaient pareil, et rien de ce que faisait l'assaillant (arbalètes d'appui, dragon qui passe bas sans flamme) ne soulageait son bélier. Le tir lit aussi le rempart seul : cible au mur −2, tireur au mur +1. Non éprouvé en partie.

**Même jour : le rempart se lit sans que l'arbitre le dise.** Le moteur compte de lui-même les tireurs ennemis postés sur le mur dans le quartier intérieur de la porte ; l'arbitre n'a plus à déclarer le rempart défendu. Des arbalétriers qui ont tiré au tour précédent rechargent et ne comptent pas : une garnison d'arbalétriers ne gêne donc le bélier qu'un tour sur deux. Raison : un rempart garni et qui tirait n'a pas compté, faute de déclaration. Conséquence à surveiller : une porte murée tombe environ une heure plus tôt quand l'assaillant fait taire le rempart. Contrôlé sur une copie, pas encore en partie.

**Réglage du 8 décembre** (décision prise à la table) : tout se compte en heures, dans toutes les phases (chapitre 2). Le quai débarque un pion par heure et non plus par tour ; une porte se bat une fois par heure (`porte --heures N`). Raison : avec un tour d'approche de douze heures, « par tour » donnait cinq tours (soixante heures) pour vider cinq pions à un quai, et ne disait pas combien de coups de bélier vaut un tour. Non éprouvé en partie.

**Réglage du 11 décembre** (décision prise à la table) : un quai reçoit **deux pions par heure** au lieu d'un. Raison : le débarquement d'une force d'assaut prenait trop longtemps par rapport à une colonne terrestre déjà au contact.

**Réglage du 6 décembre, à partir du tour 56** (décision prise à la table) : en assaut, un siège donne **quatre ordres par tour** au lieu de trois, pour les deux camps. Raison : tout se joue désormais dans l'enceinte du Donjon Rouge, où les troupes sont à portée de voix et un messager met quelques minutes ; et le tour dure deux heures depuis le tour 41, si bien que trois ordres ne laissaient commander que moitié moins souvent qu'avant.

**Réglages du 5 décembre** (décision de la joueuse, en cours de partie, à partir du tour 22) :
- Combat : les modificateurs au jet ne sont plus bornés à −4 et +4. Raison : le plafond effaçait la différence entre un bon plan et un plan complet (relève, appui, flanc et dragon réunis faisaient +6, comptés +4).
- Dragons : le feu dans les murs a un prix écrit (le secteur monte d'un niveau à chaque feu, colère +1 de plus contre le camp du dragon). Raison : le +2 du dragon qui brûle n'avait pour frein que le jugement de l'arbitre.

**Réglages après la première partie** (6 décembre ; analyse dans `analyse/partie-1.md`). Constat : 13 combats en 69 tours, 6 % de pertes chez l'assaillant, des déroutes en chaîne sans un coup, aucun dragon blessé par un scorpion, aucune progression dans les combats de lieu du château. Chiffres calculés, non éprouvés en partie.
- Dragons : l'intimidation ne fait tester que la qualité 1 (avant : 1 et 2), à +2 derrière un mur ; son +1 au combat demande de rester bas sous les scorpions. Supprimer : 10+ et destruction à 13+ (avant : 8+ et 11+). Dragon posé attaqué par des dragons : +2 la première fois et s'il n'est pas gardé ; les batteries voisines tirent sur les assaillants.
- Scorpions : on retranche la moitié de la taille (avant : la taille) ; 7–8 le dragon rompt, 9–10 une blessure, 11+ deux (avant : 11–12 et 13+). Ils tirent avant l'action basse.
- Réglage du 8 décembre, létalité des combats +20 % : la table de combat se lit × 2,4 au lieu de × 2 (les chiffres de la table du chapitre 7 sont déjà ceux-là). Le tir, la poursuite et le feu des dragons ne changent pas.
- Réglage du 10 décembre, la Fosse aux Dragons : un quartier fermé sur la colline de Rhaenys, dont le seul accès est **la porte de la Fosse** (10 points, fermée ; elle se force comme une porte de la ville, chapitre 8). Un dragon vert **enchaîné** (le type, ou une posture « à la chaîne ») qui s'y trouve est **pris dès qu'une troupe noire est debout dans la Fosse**, sans qu'il faille tenir le quartier, et rapporte sa taille. Le défenseur l'évite en tenant la porte, ou en libérant la bête : un dragon en vol n'est plus enchaîné. La porte de la Fosse ne compte pas parmi les portes de la ville forcées.
- Réglage du 10 décembre, combats et tir encore +20 % : la table de combat se lit × 2,88 (les chiffres du chapitre 7 sont ceux-là) ; le tir prend 3,6, 7,2 et 10,8 % des hommes exposés (avant : 3, 6, 9). La poursuite, la percée et le feu des dragons ne changent pas.
- Pertes : table de combat doublée ; tir à 3, 6 et 9 % des hommes exposés (avant : 2, 4, 6 % du pion) ; poursuite à 20 % (avant : 10) ; la moitié des pertes sont des morts (avant : un tiers).
- Assaut : échelle à −2 (avant : −3 ; **revenue à −3 pour la troisième partie**, avec trente minutes pour dresser les échelles, cent hommes de front et les échelles perdues si l'assaut est repoussé) ; le total des malus ne descend pas sous −4 ; les crans restent acquis tant que l'attaquant tient le terrain ; une barricade coûte un tour entier et ne se monte pas au contact.
- Moral : une troupe intacte ne peut être qu'ébranlée ; un voisin en déroute ne fait tester qu'une fois par tour, et seulement s'il est de qualité égale ou supérieure.
- Horloge : l'ost du roi est tirée à la mise en place et sa fourchette est connue des deux camps ; nouvelles à chaque aube ; elle entre sur la carte à son arrivée (avant : hors carte, fixée au dé en cours de partie).
- Le temps qui presse (chapitre 14 bis) : vivres de l'assaillant hors les murs, colère des secteurs occupés, moral de la garnison enfermée, comptés à chaque aube. Raison : 35 tours vides sur 69, quinze tours gagnés par le défenseur en négociant sans rien céder.
- Score : une personne ne compte que prise vivante ; tuée par le fait des Noirs, elle coûte la moitié de sa valeur ; trésor brûlé −2, réduit incendié −3.
- Moteur : l'horloge (jour, heure), les comptes d'aube, l'ost du roi, le tir des scorpions avant le dragon et la barricade sont appliqués par l'outil et non plus laissés à la mémoire de l'arbitre, qui peut les couper en le justifiant.
- Colère des secteurs occupés ralentie : +1 une aube sur deux (chaque aube si le secteur a brûlé), plafonnée à 4 par l'occupation seule (avant : +1 ou +2 chaque aube, jusqu'à l'émeute). Raison : à l'essai, une seule aube portait un quartier à l'émeute.

**Réglages du 7 décembre, pour la troisième partie** (tenir la ville ; `outils/peuple.mjs`, essais `outils/essais/peuple.essai.mjs`). Chiffres choisis, éprouvés sur données fabriquées seulement, pas en partie.
- Trois ordres nouveaux, joués par l'horloge : distribuer du grain (300 rations ; la réserve du donjon y passe en dernier, tant que l'enceinte n'est pas coupée), faire une proclamation (2d6 : 8+ porte, 4 ou moins se retourne ; +1 quartier tenu depuis le tour d'avant par une troupe de qualité 3 ou plus, −1 quartier brûlé ; une par jour, par quartier et par camp — limite retirée le 10 décembre, reste celle d'un geste par heure), pendre les pillards (colère −1 contre le camp, test de moral de la fautive). Raison : le défenseur n'avait, pour tenir la ville, que des gestes laissés à la mémoire de l'arbitre.
- Les trois demandent de tenir seul le quartier ; l'ordre refusé ne coûte rien ; un essai de proclamation, même sans effet, compte pour le geste du tour. Raison : sans cela, cinq troupes proclament dans le même quartier jusqu'à ce que le dé passe.
- Le pillage laisse une trace dans la vérité (`secteurs[id].pillages`), posée par l'arbitre. Raison : rien ne disait où l'on pouvait pendre.
- L'émeute est levée et retirée par le moteur à l'aube (éteint par `peuple.emeute_auto` au début de la deuxième partie, rallumé le 10 décembre). Dispersée au combat : colère 5 au plus. Rentrée chez elle à colère 4 ou moins. Raison : rien ne disait comment une émeute finissait.

**Réglages du 7 décembre au soir, après la première partie racontée** (essais `outils/essais/horloge-resout.essai.mjs`, `outils/essais/ost.essai.mjs`).
- Score : −2 par engin de siège noir détruit, −1 par train noir pris ou brûlé, −1 par sortie victorieuse des Verts (trois au plus). Raison : le défenseur ne marquait qu'en gardant, et jouait donc sans rien tenter. Le compte n'est contrôlé que sur sa syntaxe, pas encore sur une partie.
- Moral : une troupe qui a fui par contagion ne fait plus tester ses voisins. Raison : une seule rupture emportait toute une ligne de proche en proche. Contrôlé sur sa syntaxe seulement.
- Dragons : l'abri vaut +2 sous l'intimidation et +1 sous le feu, et s'étend aux lieux couverts du château ; une batterie amie en état donne +1 de plus sous l'intimidation. Raison : rien ne récompensait de mettre la milice à couvert ni de garder ses scorpions en état.
- Ost du roi : l'annonce est une rumeur à deux jours près tant que l'ost est à trois jours ou plus, se resserre à une demi-journée, puis devient sûre le dernier jour (coureurs le matin, feux la veille au soir). Raison : une fourchette égale d'un bout à l'autre ne faisait monter aucune tension.

**Réglage du 9 décembre : l'assaut d'une bataille.**
- Un ordre d'assaut donné à une bataille entière (assaillir un rempart ou une porte, contre-attaquer, faire une sortie) la range au lieu de l'empiler : qui porte le bélier ou les échelles, le génie et l'infanterie lourde montent en tête ; les légers et les levées suivent cinq minutes derrière ; les tireurs s'arrêtent un quartier avant le but et couvrent par le tir ; la cavalerie, le train et qui ne se bat pas restent où ils sont. Une troupe à qui l'on donne son propre ordre le suit. Raison : le train et les coupe-jarrets arrivaient les premiers sous le mur, et les arbalétriers marchaient au lieu de tirer. Contrôlé sur une copie, pas encore en partie.

**Réglage du 9 décembre : le contrôle à la remise d'une feuille.**
- Avant de prendre la feuille d'un joueur tenu par l'IA, la table la relit et la lui renvoie une fois, dans le même tour, si un ordre ne s'exécutera pas : feuille qui serait refusée, route qui bute sur une porte fermée, personne pas encore prête à fuir, troupe en déroute ou hors de combat, action de dragon sans cible. Les mêmes phrases vont dans les avertissements de la feuille, que lit aussi un joueur humain. Rien n'y est dit que le camp ignore. S'éteint par `remise.relecture: false` (`echelles/ville.json`). Raison : un ordre refusé coûtait un tour entier, et se répétait. Le repérage est contrôlé sur une copie ; le renvoi à l'IA n'a pas encore tourné en partie.

**Réglage du 9 décembre : la clôture pose les arrivées de la chronologie.**
- À la fin du tour (`resoudre.mjs fin-de-tour`), une troupe à pied que la chronologie fait arriver et que rien n'a arrêtée est posée par le moteur : quartier, point et lieu de son ordre, posture du verbe ; une marche pas finie est posée au dernier quartier atteint, « en marche ». Une arrivée au contact, ou prise dans une question ou un combat, reste un jugement : la clôture est refusée tant que l'arbitre n'a pas dit où la troupe finit le tour (`poser`), sauf `--sans arrivee:<pion> --raison "…"`. Ne sont pas touchées : une troupe déjà au lieu dit, déjà bougée ce tour, nommée dans un calcul du tour, en déroute, à bord, ni les dragons, navires et personnes. Raison : l'horloge tournant à blanc, une troupe arrivée sans combat restait à son point de départ avec sa vieille posture, et les deux camps planifiaient sur ce fantôme.

**Réglage du 9 décembre : la clôture vérifie les portes et les sapes.**
- La fin de tour refuse de se clore tant qu'une porte ou une sape que la chronologie a confiée au moteur n'a pas sa ligne au journal des dés : une sape racontée sans jet ne tenait pas son compte d'heures. Un ticket devenu sans objet s'écarte avec sa raison, qui est gardée. Contrôlé sur une copie, pas encore en partie.

**Réglage du 9 décembre : la passe d'intimidation d'un dragon.**
- Le camp du dragon apprend ce que son dragonnier a vu d'en haut : qui s'est terré derrière le parapet, qui est resté à ses créneaux, qui a flotté ou rompu, et que la colère du quartier monte contre lui. Une passe qui n'a rien fait est dite telle. Raison : un rempart muet pour une autre cause (des arbalètes qu'on recharge) passait pour l'effet du dragon, et le souverain recommençait une passe qui ne lui rapportait que de la colère.
- La passe réglée par l'horloge jette, comme celle que l'arbitre règle à la main, le test du rempart (2d6 + taille du dragon − qualité, 7 ou plus : la troupe se terre et ne tire pas sur le pied du mur ce tour). Une passe déjà réglée par l'horloge ne se rejoue pas à la main : la colère montait deux fois. Contrôlé sur une copie, pas encore en partie.

**Réglage du 9 décembre : ce que le porteur dit des autres batailles (13 bis).**
- Le cavalier qui porte une lettre du souverain dit au commandant ce qu'on savait des autres batailles du camp à son départ : où chacune était et ce qu'elle comptait d'hommes d'après son dernier rapport parvenu, et la dernière mission que le souverain lui a écrite. De vive voix, le souverain le dit lui-même. Ce n'est jamais l'état vrai : la nouvelle a l'âge du rapport, plus le trajet. Le cavalier de rapport, qui remonte d'une bataille vers le souverain, ne porte rien d'autre que sa bataille, et deux commandants ne se parlent toujours pas. S'éteint par `nouvelles_des_autres: false` sous `commandants` (`echelles/ville.json`). Raison : des batailles qui ne savaient rien les unes des autres ne pouvaient pas agir ensemble. Contrôlé sur une copie, pas encore en partie.

**Réglage du 8 décembre : la fuite.**
- Fuir n'attend plus l'alarme ; les préparatifs (deux tours, quatre pour le roi) se comptent depuis le début de la bataille. Quand la nouvelle d'une fuite se sait, la colère monte de 1 dans chaque quartier dans les murs, de 2 pour le roi. Raison : l'interdit était un mur que le défenseur ne voyait pas, et fuir était toujours bon dès que permis ; c'est maintenant un choix qui se paie en ville. Contrôlé sur une copie, pas encore en partie.

**Entrer sur la carte.** Ce qui arrive en cours de partie, l'ost du roi comme tout renfort, entre par un bord de la carte : un quartier de campagne ou d'eau qui touche le bord, celui de la route d'où il vient. Les arrivants sont posés sur le bord même, et marchent ensuite par leurs ordres comme toute troupe : on les voit venir, on peut leur barrer le chemin.

**Vu en marche.** Une troupe qui traverse un quartier sous les yeux de l'ennemi est vue, même si elle s'arrête ensuite hors de sa vue. L'ennemi sait alors par où elle est passée et vers où elle allait, pas où elle s'est arrêtée.
