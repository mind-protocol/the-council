# La prise de Port-Réal — table de jeu

Table de jeu d'un wargame arbitré (ordres écrits, simultanés, double aveugle) sur la prise de
Port-Réal. Variante : le complot des manteaux d'or a été purgé, les portes ne s'ouvriront pas seules.

La table montre la carte et les pions, aide à rédiger les ordres par gestes, écrit tout sur disque,
et sait déclencher l'IA adverse puis le MJ à la fin d'un tour. **Elle ne résout rien elle-même** :
c'est le MJ (`prompts/mj.md`, livret dans `regles/livret.md`) qui arbitre.

## Lancer

Depuis ce dossier (Node 18 ou plus récent, aucun paquet à installer) :

```
node serveur.mjs
```

| Siège | Adresse |
|---|---|
| Rhaenyra (Noirs) — la flotte et les dragons de Peyredragon | http://localhost:8137/?joueur=rhaenyra |
| Daemon (Noirs) — l'ost des Conflans, Caraxès | http://localhost:8137/?joueur=daemon |
| Otto Hightower (Verts) — toute la défense | http://localhost:8137/?joueur=otto |
| L'arbitre — voit tout, n'ordonne rien | http://localhost:8137/?joueur=arbitre |

Sans `?joueur=`, la page d'accueil propose les sièges et le **mode de partie**. Ajouter
`&echelle=theatre` (ou le bouton en haut à droite) pour la carte de la campagne. Le port se change
par la variable d'environnement `PORT`. Il n'y a pas de mot de passe : le double aveugle repose sur
la bonne foi ; le serveur, lui, n'envoie à un siège que la vue de son camp.

Première installation, ou pour repartir de la mise en place :

```
node outils/installer-partie.mjs            n'écrit que ce qui manque
node outils/installer-partie.mjs --force    refait etat/ (pions au départ, nouveaux tirages secrets)
node outils/installer-partie.mjs --tout     refait aussi partie.json (tour 1, mode, sièges)
```

## L'écran

- **À gauche, le fil du MJ** pour le camp du siège : ses comptes rendus de tour et ses réponses. On
  peut lui poser une question (Ctrl+Entrée pour envoyer). Le fil se replie.
- **Au centre, la carte** : molette pour zoomer, glisser pour se déplacer.
- **À droite**, l'ordre en cours, la feuille d'ordres, « Fin du tour », la liste des forces et ce
  que l'on sait de l'ennemi.
- **En haut à droite** : l'échelle (la ville / le théâtre) et le siège. Changer de siège, c'est
  changer de camp : la vue, les pions commandables et la feuille suivent.

### Les gestes

- **Clic gauche : choisir.** Sur un de ses pions (carte ou liste), il le choisit : c'est le « qui ».
  Le pion reste choisi tant qu'on n'en choisit pas un autre ; Échap ou le « × » le lâche. Sur le fond
  de carte, un pion allié ou une observation, le clic gauche ouvre ou ferme seulement la fiche.
- **Clic droit : désigner.** Sur le fond de carte, il désigne le lieu : la feuille écrit « secteur —
  repère le plus proche ». Sur une observation ennemie ou un autre pion, il prend aussi la cible.
  Avec un pion choisi, l'axe de marche est tracé aussitôt : par les rues réelles dans les murs, en
  contournant la courtine dehors, en ligne droite pour navires et dragons ; au théâtre, par les
  routes et les routes de mer. Distance, durée, voies empruntées et portes franchies s'affichent.
- **Tirer un trait depuis un pion** jusqu'au lieu fait la même chose d'un seul geste.
- Maj + clic gauche sur un de ses propres pions le prend pour cible du pion déjà choisi.
- Une troupe embarquée n'a pas de pion sur la carte (son navire porte un « +n ») : on la choisit
  dans la liste des forces.

On choisit ensuite le verbe (la liste dépend de la phase et du type de pion ; « Autre… » permet
d'écrire le sien) et le moment, et l'on n'écrit que le **but** et, si l'on veut, la **condition**.
Cinq ordres au plus par siège et par tour ; un pion sans ordre poursuit le précédent.

L'état d'un pion est dit en mots (« Épuisés », « Moral bas »…) par `page/etats.js`, dans sa fiche
et dans la liste ; sur la carte, un bord coloré signale un pion en mauvais état.

## Commander : limite d'ordres, plan d'assaut, messagers

On ne commande pas toutes les heures. La règle est au chapitre 13 de `regles/livret.md` ; voici ce que fait la table.

- **Limite par phase**, lue dans `echelles/ville.json` (`phases.<phase>.limite_ordres`) : 5 ordres par siège en
  approche, **3 en assaut**, sans plafond pour le plan. La feuille l'affiche et le serveur la fait respecter,
  pour l'IA comme pour les humains.
- **Le plan d'assaut** est une phase à part, `plan`, entre l'approche et l'assaut (le MJ met `echelles.ville.phase`
  à `plan` pour un tour). Chaque siège y donne un ordre par unité, avec les verbes de l'assaut, et écrit sous sa
  feuille ses **signaux convenus** (un par ligne). La feuille rendue porte `"phase": "plan"` et `signaux`. En
  assaut, la table rappelle l'ordre du plan sur chaque unité (« En cours depuis le tour N », flèche pâle) et
  propose les signaux du plan dans le « quand ».
- **La place du chef** : une couronne sur la carte. Elle vient de `partie.json` (`sieges.<siège>.chef` :
  `{"pion": "syrax"}` ou `{"x", "y", "lieu"}`) ; le MJ peut la changer dans la vue du camp (`chefs.<siège>`).
- **Le messager**. En assaut, sous le « qui », la feuille dit comment l'ordre parvient à l'unité : de vive voix
  (même secteur que le chef, ou à moins de `commandement.portee_voix_m` = 150 m), par messager (cavalier par
  les rues et hors les murs, barque sur l'eau — vitesses dans `commandement.messager`), au signal, ou par dragon.
  Pour un messager elle affiche la distance et le délai (« arrive dans 43 min »), dessine son trajet en
  pointillé bleu, et avertit quand il arrivera après la fin du tour. C'est une estimation : le MJ tranche.
- **Le dragon messager** : verbe « Porter un ordre » (action lourde), offert aux dragons dans toutes les phases.
  On donne d'abord l'ordre à porter, puis on le choisit dans la liste qui apparaît sous le verbe du dragon ; le
  lieu et la cible se remplissent seuls, et l'ordre porté affiche « porté par Caraxès : arrive dans 3 min ».
- **Les messagers en route** : le MJ écrit dans la vue du camp une liste `messagers` ; la table dessine chacun
  comme un petit pion rond sur son trajet, avec une bulle (porteur, unité visée, ordre porté, départ, arrivée
  prévue, état). Un camp ne voit que les siens. Un messager « sans nouvelles » est grisé.

Dans une feuille rendue, chaque ordre porte en plus :

```jsonc
"transmission": {                 // null en approche et pour le plan
  "mode": "messager",             // voix | messager | dragon | signal
  "porteur": "cavalier",          // cavalier | barque | nom du dragon
  "depart": { "x": 2376, "y": 1824 },         // la place du chef
  "distance_m": 3720, "duree_h": 0.72, "distance_texte": "3,7 km", "duree_texte": "43 min",
  "dans_le_tour": true,           // false : l'ordre ne prendra effet qu'au tour suivant
  "texte": "par messager à cheval, depuis le chef (…)",
  "points": [ [2376, 1824], … ]   // le trajet du porteur
},
"porte_ordre": 1                  // pour un dragon qui « porte un ordre » : le rang de l'ordre porté ; sinon null
```

et la feuille elle-même une liste `"signaux": [ "…" ]` (remplie en phase `plan`).

Un messager, dans une vue (`etat/vue-<camp>.json`, clé `messagers`) :

```jsonc
{ "id": "m1", "porteur": "cavalier",          // cavalier | barque | dragon
  "nom": "Un écuyer de Daemon", "vers": "n-levees-3", "ordre": "Assaillir le rempart du levant",
  "x": 3600, "y": 4300,                       // où il en est
  "depart": "au début du tour 2", "arrivee_prevue": "dans un quart d'heure",
  "etat": "en route",                         // en route | arrivé | sans nouvelles
  "trajet": [ [3100, 4900], [3600, 4300], [3900, 4600] ] }
```

## Replier les deux panneaux

Le fil (à gauche) et le panneau des ordres (à droite) se replient chacun par sa **languette**, sur le bord de la
carte, ou par les touches **[** et **]**. Replié, un panneau ne laisse que sa languette et la carte prend la
place en gardant son centre ; les deux repliés, elle est en plein écran. L'état est gardé par le navigateur,
**par siège**, d'un rechargement à l'autre. Une pastille sur la languette dit ce qui attend : le nombre de
messages arrivés pour le fil, le compteur d'ordres (« 1 / 2 ») pour le panneau. Choisir un pion ou désigner un
lieu rouvre le panneau des ordres ; montrer un endroit au chef des armées rouvre le fil. Sur écran étroit, où les
panneaux sont sous la carte, un panneau replié se réduit à sa barre de titre.

## Le chef des armées, le terrain, la légende

Un **chef des armées** par camp, dans le fil de gauche, à côté de l'arbitre (nom interne dans les fichiers :
`conseiller`). **Le joueur commande par des mots, il rédige les ordres** : la reine dit ce qu'elle veut, au
clavier ou à la voix (« ferme la ville au nord, hors de portée des scorpions ») ; il le traduit en ordres précis,
troupe par troupe, **les inscrit lui-même dans la feuille du siège**, et répond en personnage (« C'est inscrit,
mon prince… ») : ce qu'il a fait, ce que cela coûte, ce qu'il déconseille. Même chose pour les trois sièges.

- **Inscrits sans clic.** Quand il répond à une consigne, ses ordres entrent aussitôt dans la feuille, marqués
  **« ⚔ par le chef des armées »** : liseré bleu et pastille sur la ligne, flèche bleue, et une bulle bleue pleine
  au-dessus de l'unité (✕ retire l'ordre, un clic l'ouvre pour le modifier). On corrige **par des mots** (« non,
  retire l'ordre des Frey ») : il modifie ou retire lui-même. On peut toujours modifier ou supprimer une ligne à la
  main, et **« ↶ Annuler » / Ctrl+Z** défait d'un coup ce qu'il vient d'inscrire.
- **Garde-fous.** Il n'écrit dans aucun fichier : il n'agit que par sa réponse, que le serveur vérifie comme une
  feuille (troupes du siège, verbe permis, lieu connu, limite d'ordres de la phase). Une troupe, un ordre : un
  nouvel ordre remplace l'ancien. Ce qui dépasserait la limite reste en proposition grisée. **Il ne rend jamais
  la feuille** : « Fin du tour » reste le geste du joueur.
- **Le plan se construit avec le joueur, pas d'un coup** : une question à la fois (l'effort principal ; ce qu'on
  refuse et ce qu'on risque ; feintes et réserves ; signaux et consignes d'échec), deux ou trois options avec
  leur prix, montrées sur la carte. Il n'inscrit que ce qui vient d'être décidé, et rend au joueur ce que la
  consigne laisse ouvert ou rend impossible. « Fais au mieux » ou « termine le plan » : alors seulement il
  complète seul.
- **« Sans ordre (n) »**, sous la feuille : nos unités que ni la feuille ni un ordre en cours ne touchent ; un
  clic sur un nom choisit l'unité et y recadre la carte.
- **Ce qu'il avance de lui-même** (quand le joueur change la feuille à la main) n'est jamais inscrit : cela reste
  une proposition en pointillé, à valider ou supprimer. Il ne réagit pas à ses propres ordres.

- **Il parle avec des gestes, comme au-dessus d'une table.** Avec son texte, il émet des gestes numérotés que le
  serveur vérifie (identifiants seulement — pion, observation, secteur, repère ; jamais de coordonnées ; ce qui
  n'existe pas ou que le camp ne voit pas est refusé) : **flèche**, **rond**, **croix**, **zone** (secteurs
  teintés), **mesure** (trait pointillé avec la distance ; par les rues et avec la durée de marche si elle part
  d'une de nos troupes : « 1,4 km, 20 min ») et **étiquette**. C'est une couche à part, **violette**, distincte
  des ordres et des propositions ; un danger se dessine en rouge.
  - Dans son texte, chaque renvoi devient une pastille numérotée et **la phrase est liée à son geste** : survoler
    la phrase fait briller le geste, survoler le geste fait briller la phrase, cliquer la phrase y recadre la carte.
  - À l'arrivée du message, les gestes apparaissent **l'un après l'autre, dans l'ordre du discours**, puis restent.
    Ils valent pour le message courant ; survoler ou cliquer un message ancien rappelle les siens.
  - Case **Paroles** pour les masquer, bouton **Effacer** (un clic sur le message les rappelle).
  - Cela vaut aussi pour le plan à haut niveau, sans aucun ordre. Pour un ordre inscrit ou proposé, la flèche de
    l'unité au lieu est tracée d'office.
- **Le joueur montre aussi.** « 👉 Montrer sur la carte » sous le champ, puis un clic sur un pion, une
  observation, une porte ou un quartier (ou **Alt+clic** à tout moment, ou **clic droit quand aucun pion n'est choisi**) : le nom entre dans le message à
  l'endroit du curseur, et le chef des armées reçoit l'identifiant. Le message garde « 👉 … » et se rallume.

- **À la fin du tour, il parle de lui-même.** Dès qu'un siège humain rend sa feuille, le chef des armées de ce
  camp dit deux ou trois phrases en personnage — ce qu'il pense des ordres scellés, ce qu'il guette, ce qu'il
  suppose que l'ennemi fera (une conjecture, dite comme telle, à partir de ce que sait le camp) — avec un ou
  deux gestes. Aucune question, aucun ordre, aucune proposition. Il est lancé **hors de la file** : il ne retarde
  ni l'IA ni l'arbitre ; si le compte rendu arrive avant lui, son commentaire tombe. Une fois par tour et par
  siège (`etat/lancements.json`, clé `fin-conseil`), quel que soit le mode.

- **On discute sur la carte, par morceaux de carte.** Chaque message du chef des armées est découpé en
  **passages** (ses phrases jusqu'à celle qui porte un renvoi à un geste) et **se joue comme un diaporama** dès
  qu'il arrive : la carte zoome sur ce dont parle le passage, le texte s'y pose dans une bulle, les autres gestes
  s'estompent, et la table attend le joueur.
  - Sous la bulle, ou **au clavier** : **←** et **→** (ou Entrée) pour reculer ou passer, **✓** d'accord (**↑**), **✗** non (**↓**),
    **🎙** pour répondre à ce passage à la voix ou au clavier (le micro de la dictée s'ouvre dans la bulle ;
    Entrée note la réponse). Ne rien répondre et passer est permis.
  - Au dernier passage, **« Envoyer (n) »** : toutes les réactions partent en un seul message, « Mes réponses,
    passage par passage », chacune avec le début du passage et le lieu qu'elle vise. Sans réaction, rien n'est
    envoyé. **Échap** quitte le déroulé sans rien envoyer.
  - **Ce qui ne désigne aucun lieu se pose à l'objectif** : le lieu de l'ordre qu'il vient d'inscrire, sinon le
    repère `conseiller.objectif` de `echelles/ville.json` (le Donjon Rouge).
  - **Les bulles ne se montrent que pendant le déroulé.** Ensuite la carte est rendue : seuls les gestes du
    message restent, le texte se relit dans le fil.
  - Un clic sur un de ses messages, dans le fil, le rejoue. La case **Paroles** masque bulles et gestes, **Effacer**
    les ôte. Le fil de gauche garde tout l'historique ; les comptes rendus de l'arbitre y restent.

- **L'arbitre présente son compte rendu de la même façon.** Au lieu d'un rapport à lire, le compte rendu du tour
  se joue en déroulé sur la carte, à la couleur de l'arbitre (brun) : un passage par événement, zoom sur
  l'endroit, texte posé dessus. Il se lance seul la première fois qu'il arrive sur un poste, et se rejoue d'un
  clic sur le message dans le fil.
  - Devant l'arbitre, pas de ✓ / ✗ : **←** **→** pour passer, **🎙** pour poser une question sur un passage ; les
    questions partent ensemble à la fin, à l'arbitre.
  - D'où viennent les lieux : si l'arbitre a écrit `comptes-rendus/tour-NN-<camp>.json` (`texte` avec renvois
    `[n]` et `gestes`, même grammaire que le chef des armées), la table s'en sert après l'avoir vérifié contre
    **la vue du camp** — un geste sur ce que le camp ne voit pas est refusé. Sinon elle **déduit les lieux des
    noms cités** dans le `.md` (troupes, observations, repères, secteurs) et pose un rond dessus.
  - Ses réponses aux questions restent du texte dans le fil.
  - **Zone par zone, au fur et à mesure.** L'arbitre résout une zone après l'autre et écrit aussitôt une
    **dépêche** par zone et par camp (`comptes-rendus/en-cours/tour-NN-<camp>-<k>.json` : `zone`, `texte`,
    `gestes`). La table la joue en déroulé dès qu'elle arrive, sans attendre la fin de la résolution ; celles qui
    arrivent pendant un déroulé attendent leur tour et se jouent à la suite. Le compte rendu complet est toujours
    écrit à la fin (il reste la référence, dans le fil), mais il n'est pas rejoué quand les dépêches ont déjà tout
    présenté.

Son rôle reste aussi de **rendre le monde réel** : du concret et du chiffré à chaque prise de parole (durées,
engins manquants, pentes, ce qui est sous le tir).

- **Par défaut, ce qu'on écrit dans le fil va au chef des armées.** Sous le fil, « Vous écrivez à : votre chef des armées /
  l'arbitre (ce message seulement) » : on choisit l'arbitre pour un message, et le choix revient au chef des armées
  après l'envoi. Le destinataire se lit avant d'envoyer (champ bleu et bouton « Dire au chef des armées », ou champ
  brun et bouton « Écrire à l'arbitre ») ; chaque message porte « Daemon → le chef des armées », « L'arbitre », « Le chef
  des armées », avec la même couleur. Les comptes rendus de tour de l'arbitre arrivent toujours dans le fil. Le chef
  des armées ne lit pas les échanges avec l'arbitre, ni l'arbitre ceux avec le chef des armées.
- **Une discussion continue.** Il parle quand on lui parle, et **de lui-même** quand la feuille change : ordre ajouté, modifié ou retiré, proposition
  acceptée ou refusée. Les changements rapprochés sont regroupés (`conseiller.delai_s` = 12 s de calme dans
  `echelles/ville.json`) et une réponse en retard sur le brouillon est abandonnée, pas affichée. Taper dans le
  but ou la condition ne le déclenche pas : seule la feuille compte.
- **Trois modes**, par les boutons en tête du fil, changeables à tout moment (noms et aides : clé `conseiller.modes`
  de `echelles/ville.json`) :
  - **Commander** (par défaut, identifiant `conseiller`) — on dit, il inscrit, étape par étape.
  - **Proposer** — il n'inscrit rien : ses ordres restent en proposition au-dessus des unités (✓ / ✕).
  - **Veiller** — presque muet : il ne signale que les manques et les erreurs, et n'inscrit rien.
- **Tout ce dont il parle s'allume sur la carte.** Chaque message est un objet à trois champs toujours présents :
  `texte`, `surbrillance` (ce qu'il désigne : unité, observation, secteur, repère, axe, proposition, ordre de la
  feuille — avec un ton `info`, `alerte` ou `suggestion`) et `carte` (propositions ajoutées ou corrigées, et
  retirées). Un pion désigné brille, un lieu reçoit un anneau, un trajet se surligne ; le bleu mentionne, le
  rouge qui bat signale un problème, le vert suggère. La surbrillance du dernier message reste tant qu'un autre
  ne la remplace pas ; **cliquer ou survoler un message plus ancien rallume** ce qu'il désignait ; si c'est hors
  de l'écran, la carte s'y recadre en douceur.
- **Le serveur vérifie le message comme une feuille** : identifiants existants, et seulement ce que le camp voit
  (le reste est écarté et noté dans `verification`). S'il nomme une de nos troupes ou un repère sans le
  désigner, **la table complète elle-même la surbrillance** (elle ne lui renvoie pas le message : cela doublerait
  l'attente).
- **Les propositions (mode « Proposer », ou ce qu'il avance de lui-même) se posent au-dessus de l'unité concernée** : une petite bulle en pointillé (l'icône du verbe
  et deux ou trois mots) avec ses deux boutons, et une flèche en pointillé de l'unité au lieu. Les bulles de
  troupes voisines s'empilent sans se recouvrir. Le fil n'en garde qu'une ligne par proposition.
  - **✓ valide d'un clic** (sur la carte ou dans le fil), sans confirmation : la proposition entre dans la feuille
    en trait plein — **la feuille n'est pas rendue pour autant**. **✕ la supprime d'un clic.** Si valider
    dépasserait la limite d'ordres de la phase, le bouton est grisé et le dit.
  - **Un clic sur la bulle** (ou « Voir » dans le fil) ouvre la proposition entière : où, quand, but, consigne,
    risque, et « Modifier avant d'ajouter ».
  - **« Tout valider » / « Tout supprimer »** sous le message quand il en reste plusieurs.
  - **Annuler** le dernier geste : bouton « ↶ Annuler » sous le fil, ou **Ctrl+Z** (un « tout valider » s'annule d'un coup).
  - La case **Conseils**, dans la barre de la carte, masque ou montre bulles et flèches proposées.
  - Il peut aussi proposer de **modifier ou de retirer un ordre déjà retenu** (`action` : `remplacer`
    ou `retirer`, et le rang de l'ordre) : mêmes deux boutons.
  - Une proposition **ne vit que le tour où elle est faite**, et disparaît dès que l'unité reçoit un ordre dans la
    feuille. Il en ajoute, en corrige (même `id`) ou en retire par touches ; ce que le joueur en fait est écrit
    dans `conseil/sorts-<siège>.json`, et il le voit.
- **Ce qu'un capitaine sait** : `donnees/savoir-capitaine.md`, fichier **public** lu par les deux camps et leurs
  chefs des armées — durées typiques (une porte au bélier : environ deux heures ; à la hache : cinq au moins),
  portées, ce que chaque engin permet, ce qu'un dragon risque devant des scorpions. Tiré du livret pour ne pas
  le contredire, sans table de résolution ni tirage ; l'arbitre reste seul juge.
- **Fiches de terrain** : un clic gauche sur le fond de carte ouvre la fiche du lieu — le repère important tout
  proche, sinon le secteur. Écrites par `python outils/fiches_terrain.py` dans `donnees/fiches-terrain.json`,
  **à partir des données de carte**. La seule valeur estimée est la hauteur de la courtine (8 à 10 m), marquée comme telle.
- **Légende** repliable, en bas du panneau de droite : les traits, les huit genres de flèches (marche, assaut,
  feinte, vol de dragon, mouvement par eau, messager, tenir sur place, reconnaître) et l'icône de chaque verbe.
  Chaque verbe porte son `emoji` et son genre `fleche` dans `echelles/<id>.json`.

Comment il tourne : une session par camp, reprise à chaque fois (`conseil/session-<camp>.json`), lancée par la
commande `conseiller` de `lanceur.json`, dans un dossier fermé hors du projet où il ne peut que lire. Le serveur
n'y copie que la vue de son camp, les secteurs, les repères, les fiches de terrain, le savoir du capitaine, les
types de pions, les règles de table, les feuilles et brouillons de son camp, ce que ses sièges ont fait de ses
propositions, et son fil (`chat/conseil-<camp>.jsonl`). Ni la vérité, ni `mj/`, ni l'autre camp, ni le livret.
Son prompt est `prompts/conseiller.md` ; **quand ce prompt change, sa session repart de zéro** (empreinte gardée
dans `conseil/session-<camp>.json`). Il passe dans la même file que l'IA, le MJ et les questions : pendant
qu'un tour se résout, il attend. **Temps mesurés à l'essai** : 39 s pour une réponse à une première question
(72 s pour trois propositions complètes), 47 s puis 26 s pour inscrire deux ordres puis en corriger un, 42 s pour une réponse de plan à haut niveau avec six gestes, 12 s pour une prise de parole spontanée (plus les 12 s de calme avant de la lancer). Chaque prise de parole est
un appel à Claude : en mode « Conseiller », il y en a une par groupe de changements de la feuille.

## Le terrain hors les murs : forêts, fermes, bourgs

`node outils/terrain.mjs` (`--essai` : contrôle sans écrire) pose autour de la ville 7 forêts (dont les deux
lisières du Bois-du-Roi, au sud de la Néra), 9 fermes le long des routes et de la rivière, et 5 bourgs sur les
routes des portes et au bac de la rive sud. Il écrit :

- `donnees/terrain.json` — **les données de jeu**. Chaque élément : `id`, `type` (`foret`, `ferme`, `bourg`),
  `nom`, `centre`, `contour`, `secteur`, et ses attributs (couvert ; bétail et vivres ; habitants, point d'eau,
  relais). Les chiffres sont des valeurs de départ, à régler.
- `donnees/terrain-dessin.json` — le dessin (bois et arbres, clos et sillons, maisons), que `page/carte.js`
  charge tout seul sur la carte de la ville ; s'il manque, la carte se dessine comme avant.
- `donnees/reperes.json` — les 21 éléments nommés y sont ajoutés (champ `terrain`) ; les autres ne bougent pas.
- `donnees/secteurs.json` — **un secteur de plus, `rive-sud`** (la rive sud n'en avait pas), marqué `ajoute_par` ;
  aucun autre secteur n'est touché.

Après `outils/exporter.py` (qui récrit `reperes.json`) ou `secteurs.py` (qui récrit `secteurs.json`), relancer
`outils/terrain.mjs`, puis `python outils/fiches_terrain.py`.

**Les effets de jeu** sont au chapitre 5 bis du livret (`regles/livret.md`), et en clair pour les joueurs dans
`donnees/savoir-capitaine.md` et dans la fiche de chaque lieu (clic sur la carte) :

| | Effets |
|---|---|
| Forêt | troupe vue seulement au contact (150 m, du sol), jamais d'un dragon en vol ; marche ÷ 2 hors route ; pas de charge de cavalerie ; tir −2 ; embuscade ; brûle bien |
| Ferme | un dragon s'y nourrit en un tour ; vivres à réquisitionner ou à brûler ; couvert léger |
| Bourg | abri sous les toits ; barricades comme un faubourg ; habitants et leur colère ; point d'eau (repos) ; relais de messagers |

Ce qui est **calculé par les outils** : la vision (`outils/vues.mjs` : le bois cache, le bourg abrite, un bois ou
un bourg en feu ne cache plus) et le dossier du tour (`outils/preparer.mjs` dit sur quel terrain se tient chaque
pion ordonné, où il va, et quel bois sa marche coupe). **Tout le reste est jugé par l'arbitre** d'après le livret.
L'état qui change en partie va dans la vérité, sous `terrain.<id>` (`feu`, `colere`, `contre`, `tenu_par`,
`barricade`, `vivres_pris`, `betail_pris`).

Pour une règle ou un outil : `creerTerrain(terrain.elements)(x, y)` (`page/geo.js`) rend les éléments dont le
contour contient le point ; vide en rase campagne. Garde-fous de l'outil : rien dans l'eau, rien à moins de 380 m
du rempart (la bande du défenseur reste nue), aucun bois sur une route, aucun chevauchement.

## Fin du tour, IA, MJ

**Le commentateur.** Quand la partie se joue tout en IA, un commentateur parle depuis **la tribune** — la page de
l'arbitre, `?joueur=arbitre`, qui montre les deux camps. Il voit la vérité et les ordres de tous, compare ce que
chaque général croit à ce qui est, juge les choix, et s'engage sur des pronostics. Deux prises de parole par
tour, hors de la file : **avant** (les feuilles sont rendues, l'arbitre résout) et **après** (ce qui s'est
passé, et ce que valaient ses pronostics). Son commentaire se joue en déroulé sur la carte, avec ses gestes ;
**aucune page de siège ne le reçoit** (il romprait le double aveugle). Fil : `chat/commentaire.jsonl` ; consignes :
`prompts/commentateur.md` ; commande : `commentateur` dans `lanceur.json` (`"toujours": true` le fait parler à
chaque tour, même hors « tout en IA »).

**Tout en IA, tour par tour.** Sous l'état du tour, deux boutons (un clic arme, le second confirme) :
« ▶ Jouer ce tour en IA » fait jouer **tous** les sièges par l'IA pour le tour en cours, puis l'arbitre résout, et
chacun reprend son siège au tour suivant ; « ▶▶ Enchaîner » fait de même pour tous les tours, jusqu'à
« ■ Arrêter ». C'est `partie.auto = { "jusqu": N }` dans `partie.json` (N = le tour en cours, ou 9999) ; rien
d'autre ne change, ni le mode ni qui tient les sièges. Les brouillons en cours ne sont pas rendus : c'est l'IA
qui rend la feuille. **Les IA jouent en parallèle**, chacune dans son bac fermé, hors de la file : trois sièges
prennent le temps d'un seul.


« Fin du tour » rend la feuille du siège : elle est écrite dans `ordres/` et verrouillée. Un
bandeau dit qui a fini et ce qu'on attend. Ensuite, **si `lanceur.json` a `"actif": true`** :

1. en mode « contre l'IA », l'IA de chaque siège marqué IA (`prompts/ia-adverse.md`) est lancée
   **dès l'ouverture du tour** et joue en même temps que les humains ;
2. quand toutes les feuilles sont là, humaines et IA : il lance le MJ (`prompts/mj.md`), qui résout,
   réécrit `etat/`, écrit les comptes rendus et avance le tour dans `partie.json` ; les pages se
   rechargent et l'IA repart pour le tour suivant.

Chaque lancement est noté dans `etat/lancements.json` : une IA n'est lancée qu'une fois par tour et
par siège, le MJ une fois par tour, même si le serveur redémarre. Après un échec, rien ne repart
tout seul : supprimer l'entrée du tour dans ce fichier pour réessayer. **Un seul serveur à la fois
sur ce dossier**, sinon chacun lancerait l'IA et le MJ.

En mode « versus », aucun siège n'est joué par l'IA : le MJ part quand tous les humains ont fini.

Avec `"actif": false`, la fin du tour écrit les feuilles et `etat/tour.json`, puis attend qu'on
lance l'IA et le MJ à la main.

- **L'IA joue dans un bac fermé**, hors du projet (dossier temporaire `wargame-port-real/<clé>/bac-<siège>/`).
  Le serveur n'y recopie que ce qu'elle a le droit de lire : règles de table, carte, vue de son
  camp, ses feuilles passées, ses comptes rendus, son fil, son carnet. Ni la vérité, ni `mj/`, ni
  `regles/livret.md`, ni rien de l'autre camp. Elle écrit `feuille.json` ; le serveur la vérifie
  comme une feuille humaine et l'enregistre lui-même.
- **Le MJ est une seule session**, reprise à chaque tour et à chaque question
  (identifiant dans `mj/session.json`), lancée depuis un dossier neutre hors du dépôt.
- **Une question** posée dans le fil fait la queue derrière ce qui tourne ; elle ne change ni le
  tour ni l'état. Le MJ reçoit `QUESTION D'UN JOUEUR` suivi de
  `{"camp", "joueur", "tour", "echelle", "texte"}` ; sa sortie est ajoutée telle quelle au fil.

Les commandes exactes (programme, options, délais) sont dans `lanceur.json`, modifiables sans
toucher au code.

Le fournisseur se choisit dans `lanceur.json` avec `"fournisseur": "claude"` ou
`"fournisseur": "codex"`. Claude reste le réglage initial. Pour Codex, les modèles et
le niveau de bac (`read-only` ou `workspace-write`) se règlent sous `codex` à la racine
ou dans le profil `codex` de chaque rôle. Les prompts système des souverains, commandants
nommés, chef des armées, tribune et arbitre sont transmis comme instructions persistantes ;
les fils Codex sont associés séparément des identifiants de session Claude dans l'atelier
temporaire. Le dépôt ne déclarait pas de hooks Claude à reprendre ; les hooks Codex restent
ceux de la configuration locale Codex.

## Les fichiers

```
serveur.mjs              le serveur
partie.json              PUBLIC : mode, échelle active, tour/phase/moment de chaque échelle, sièges
lanceur.json             comment lancer l'IA et le MJ ; « actif »
echelles/ville.json      une échelle = fichiers de carte, unités, durée du tour, moments, verbes, vitesses
echelles/theatre.json
regles.json              copie de echelles/ville.json (pour les prompts) — ne pas modifier ici
regles/livret.md         le livret d'arbitrage (MJ)
prompts/                 mj.md, ia-adverse.md
mise-en-place/           pions-noirs.json, pions-verts.json : les pions au départ (JAMAIS servis)
etat/verite.json         MJ SEUL : tous les pions, vrais, et les tirages secrets
etat/vue-noirs.json      ce que la table montre aux Noirs
etat/vue-verts.json      ce que la table montre aux Verts
etat/tour.json           où en est le tour (écrit par le serveur)
etat/theatre/…           les mêmes vues pour l'échelle du théâtre
ordres/                  tour-NN-<siège>.json : feuilles rendues      (ordres/theatre/ pour le théâtre)
brouillons/              tour-NN-<siège>.json : feuilles en cours de rédaction
comptes-rendus/          tour-NN-<camp>.md : ce que le MJ rapporte à un camp
chat/<camp>.jsonl        le fil d'un camp avec l'arbitre : {quand, tour, de: "mj" | <siège> | "table", texte}
chat/conseil-<camp>.jsonl  le fil d'un camp avec son chef des armées (texte, lieux, propositions)
conseil/                 la session du chef des armées de chaque camp
mj/                      journal, tirages, session du MJ
ia/carnet-<camp>.md      la mémoire de l'IA d'un tour à l'autre
donnees/                 la carte (fond, bâti, rues, repères, secteurs, types de pions, theatre/)
pions/                   les dessins des pions (pions/generer.py)
page/                    index.html, style.css, table.js, carte.js, trajets.js, geo.js, etats.js
outils/                  installer-partie.mjs, tirages.mjs, de.mjs, exporter.py, export-theatre.py
archives/, ordres/essais/  anciennes versions et feuilles d'essai
```

Le serveur ne sert tels quels que `page/`, `donnees/` et `pions/`. Tout le reste ne sort que par
`/api`, filtré selon le siège.

**Tout ce qu'on fait sur la table est sur disque** : chaque geste réécrit le brouillon du siège
(une demi-seconde après), « Fin du tour » écrit la feuille, une question s'ajoute au fil.

### `partie.json`

`mode` : `versus` ou `ia`. `echelles.<échelle>` : `phase` (`approche` | `assaut` pour la ville,
`campagne` pour le théâtre), `tour`, `moment`. `sieges.<id>` : `nom`, `role`, `camp`
(`noirs` | `verts`), `couleur`, `tenu_par` (`humain` | `ia`, qui ne compte qu'en mode `ia`).
C'est le MJ qui avance `tour`, `phase` et `moment`.

### Une vue : `etat/vue-<camp>.json`

```jsonc
{
  "camp": "noirs", "tour": 1,
  "forces": [                    // les pions DU CAMP ; tous ses sièges les voient
    { "id": "n-armes-1", "joueur": "daemon",       // le siège qui le commande
      "type": "hommes-d-armes",                    // id de donnees/types-pions.json
      "nom": "…", "chef": "…",                     // « cavalier » pour un dragon
      "effectif": 400, "effectif_depart": 400,     // « nefs » pour une escadre
      "x": 3150, "y": 4150, "secteur": "plaine-nord",   // x, y FONT FOI
      "posture": "au camp", "a_bord_de": null, "equipements": [],
      "moral": 7, "fatigue": 0, "etat": "en ordre" }    // facultatifs : dits en mots par la page
  ],
  "observations": [              // ce que le camp croit savoir de l'autre
    { "id": "obs-v-donjon", "pion_type": "garde-de-maison", "genre": "troupe",
      "titre": "…", "estimation": "…", "source": "…", "age": "1 jour", "age_heures": 24,
      "certitude": "confirmé",   // confirmé | probable | douteux | rumeur
      "x": 3432, "y": 1224, "secteur": "donjon-rouge" }  // x, y null : information sans lieu
  ]
}
```

À la mise en place : un pion ennemi marqué `oui` donne une observation à sa position ; `vaguement`,
une observation sans lieu ni effectif ; `non`, rien (`connu_des_noirs` dans les pions verts,
`connu_des_verts` dans les pions noirs). Ensuite c'est le MJ qui réécrit les vues.

### Une feuille : `ordres/tour-NN-<siège>.json`

Écrite une seule fois (le serveur refuse d'écraser). Pour la déverrouiller : la déplacer.

```jsonc
{
  "format": "wargame-port-real/ordres@1",
  "partie": "prise-de-port-real", "echelle": "ville",
  "tour": 1, "phase": "approche", "moment": "…",
  "joueur": "daemon", "joueur_nom": "Daemon Targaryen", "camp": "noirs",
  "rendu_par": "humain",                 // humain | ia
  "rendu_le": "2026-12-01T16:42:01.638Z",
  "avertissements": [ "…" ],             // ceux que la feuille montrait au joueur
  "ordres": [
    { "rang": 1,
      "unite": { "id": "n-levees-2", "nom": "…", "type": "levees", "categorie": "colonne",
                 "commandant": "…", "position": { /* lieu */ } },
      "verbe": { "id": "bloquer-porte", "libelle": "Bloquer une porte", "libre": false, "lourd": false },
      "lieu": { "x": 3140, "y": 3360, "dans_les_murs": false,
                "secteur": { "id": "faubourg-royal", "nom": "Le faubourg royal" },
                "repere": { "nom": "La porte des Dragons", "distance_m": 348, "distance_texte": "350 m", "direction": "au nord" },
                "voie": "La route royale", "texte": "Le faubourg royal — 350 m au nord de : La porte des Dragons" },
      "cible": { "genre": "observation", "id": "obs-v-guet-dragons", "nom": "…" },   // ou null ; genre : observation | force
      "axe": { "mode": "hors-les-murs",     // rues | hors-les-murs | ligne-droite ; théâtre : routes | mer | a-travers-champs
               "distance_m": 1574, "duree_h": 0.45,          // théâtre : distance_km, duree_j
               "distance_texte": "1,6 km", "duree_texte": "27 min", "vitesse_texte": "…",
               "depart": { /* lieu */ }, "arrivee": { /* lieu */ },
               "rues": [ "…" ], "portes": [ "…" ], "avertissements": [ "…" ],
               "points": [ [3300, 4650], [3140, 3360] ] },    // ou null si aucun axe n'est tracé
      "quand": "dès le début du tour",
      "but": "…",                         // obligatoire
      "condition": "" }
  ]
}
```

Une feuille peut être vide (le siège passe son tour). Le serveur recalcule lui-même secteur, repère
et texte à partir de `x` et `y`. Les durées d'axe sont une estimation offerte au joueur, tirée de
`vitesse_kmh` dans `donnees/types-pions.json` ; c'est le MJ qui tranche avec le livret.

### Une échelle : `echelles/<id>.json`

`unites` (`m`/`h` ou `km`/`j`), `fichiers` (fond, bâti, repères, secteurs, graphe, types),
`genre_fond` et `genre_graphe` (qui choisissent le dessin et le calcul de trajet), `bornes`,
`cadre_ville`, `limite_ordres`, `phases` (durée du tour, moments proposés), `verbes` par phase et
par catégorie de pion (`colonne`, `cavalerie`, `navires`, `dragon`, `agents`, `defense`,
`personne` ; `lourd: true` marque une action lourde de dragon), vitesses de repli.

- **Ville** : mètres et heures ; tour d'approche d'une demi-journée, phase `plan` (un tour sans durée), tour d'assaut d'une heure.
  Secteurs : `donnees/secteurs.json` (24 polygones dans les murs, 13 disques dehors, avec leurs
  `liens`). Repère : x vers l'est, **y vers le nord**.
- **Théâtre** : kilomètres et jours, tour de deux à trois jours, verbes de campagne. Données et
  formats dans `donnees/theatre/FORMAT.md`.

## Le mode debug

`page/debug.js` et la route `/api/debug` montrent les coulisses : calculs et dés du MJ, lancements, fin
du journal. **Ils montrent la vérité des deux camps à qui les ouvre**, quel que soit son siège : c'est
un outil de mise au point, pas un écran de joueur. Pour une partie en double aveugle à deux humains,
mettre `"debug": false` dans `partie.json` : seul le siège arbitre y a alors accès. L'IA adverse, elle,
n'a aucun accès au serveur.

## Ce qui n'a pas été essayé

- **Un tour complet n'a pas encore tourné pour de vrai.** Les deux commandes de `lanceur.json` ont
  passé un essai à blanc (l'IA lit son bac, se voit refuser un fichier hors du bac, écrit sa
  feuille ; le MJ écrit dans le projet, lance les dés, reprend sa session) et l'enchaînement a été
  éprouvé avec de fausses commandes, mais ni l'IA ni le MJ n'ont encore joué un vrai tour.
- Le fil du MJ répond aux questions (essayé) ; l'arrivée d'un compte rendu de tour n'a pas été vue.
- Au théâtre, les Verts n'ont ni pions ni vue : les données ne décrivent que les Noirs. Les deux
  échelles ont chacune leur tour, mais rien ne fait encore passer la partie de l'une à l'autre.
- Un axe va d'un pion à un lieu d'une traite, sans point de passage.
