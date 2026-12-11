# Ce qui a changé entre la première et la seconde partie

Écrit le 6 décembre 2026. Les règles de la première partie, telles qu'elles étaient à sa fin, sont gardées dans
`archives/partie-1-victoire-amere/_regles-du-moment/` : c'est le point de comparaison.

Ce récapitulatif mêle deux sources. La partie « commandement », « la table » et « le serveur » décrit des changements
faits dans la session qui l'a écrit. Le reste (composition, nouveaux types, sur l'eau, atouts, fin de partie) est
relevé dans le livret, les consignes et les données, écrits par d'autres sessions : en cas de doute, ces fichiers
font foi.

## 1. Les règles qui ont changé

### Le commandement (ajouté en fin de première partie, joué quelques tours seulement)

- **L'initiative des capitaines** (livret, chapitre 4). Une troupe sans ordre ne reste plus forcément immobile : son
  capitaine peut pousser, soutenir, poursuivre ou se garder. Il faut 2d6 + expérience ≥ 8, dans des bornes fixées par
  le livret. C'est l'arbitre qui décide et qui jette.
- **Le lieutenant.** Daemon n'a plus seulement ses propres troupes : il donne des ordres aux troupes du camp restées
  sans ordre, celles de la reine comprises. Priorité pour une même troupe : l'ordre de la reine ce tour-ci, puis son
  ordre encore en cours, puis l'ordre de Daemon, puis l'initiative du capitaine. Réglage : `echelles/ville.json`,
  `lieutenants`.
- **Les plafonds d'ordres.** La reine et Daemon : 4 ordres par tour d'assaut, 5 en approche, chacun. Un chef sans
  lieutenant a moitié plus : Otto en a 6 en assaut et 8 en approche (`ordres_sans_lieutenant: 1.5`). Le serveur
  refuse une feuille qui dépasse.
- **Les batailles** (livret, chapitre 4 ; construites, jamais jouées). Un camp peut se ranger en batailles : un chef
  nommé et les troupes rangées sous lui, dans `etat/batailles.json` (`node outils/batailles.mjs auto <camp> --ecrire`
  les forme par secteur ; `former`, `rattacher`, `detacher`, `dissoudre`). Un ordre de bataille vaut pour toutes
  ses troupes en ligne (même secteur que le chef), dit ce qu'elle fait ensuite et ce qui l'arrête ; un seul par
  bataille et par tour. Dragons, personnes et trésors restent hors bataille. Réorganiser coûte un ordre. L'installation
  de la seconde partie range d'elle-même chaque camp en batailles, par siège et par secteur ; sans ce fichier, rien
  ne change.
- **Le plan de campagne** (livret, chapitre 4 ; essayé sur une copie de la fin de la première partie). Quand le camp
  est en batailles, le chef des armées propose un ou deux plans (un rôle par bataille, effort, refus, hypothèses,
  prix) ; la reine en adopte un sur la page (`POST /api/plan`, gardé dans `etat/plan-<camp>.json`) ; Daemon le
  traduit en ordres pour ses batailles, avec un ordre par bataille plus deux ; la reine garde ses batailles et ses
  ordres directs. À chaque ouverture de tour, le chef dit si le plan tient, glisse ou est mort.
- **La parole de vive voix.** Un chef peut parler à un personnage important à portée de voix (150 m par défaut, pas
  depuis un dragon en vol). L'IA du camp d'en face répond en personnage ; l'arbitre lit l'échange et en tient compte.
  Une parole n'est pas un ordre : rien ne bouge parce qu'on l'a dit.

### La composition des armées (nouveau)

- **Chaque camp achète et place son armée avant le tour 1**, en secret, puis la scelle. La partie s'installe quand
  les deux camps ont scellé. Budgets : 424 points pour les Noirs (attaquants), 338 pour les Verts (défenseurs).
- **Les zones.** Le défenseur se place dans la ville et jusqu'à 300 m autour des murs ; l'attaquant partout ailleurs,
  à plus de 300 m de l'enceinte. Les bateaux sur l'eau, les troupes à terre ou à bord d'une nef.
- **Un camp tenu par l'IA compose lui-même** ; si sa composition est refusée, un tirage au hasard valide la remplace.
- **C'est la reine qui compose et scelle pour les Noirs** ; Daemon, son lieutenant, voit l'armée sans pouvoir la changer.
  Une armée scellée ne change plus. Aucun camp ne lit celle de l'autre, l'arbitre non plus avant l'installation.
- **Tout ne s'achète pas.** Les Verts n'achètent pas de dragon : Vhagar reste un tirage secret, Dreamfyre reste à la
  chaîne. Personnes, trésor et réseaux sont des pions fixes, hors budget. Syrax et Caraxès sont obligatoires.
- **Tout pion composé part inconnu de l'adversaire** ; seul ce qui se voit à l'aube, et ce que la reconnaissance d'avant la bataille a rapporté, est observé.
- **L'arbitre et les IA ne peuvent plus compter sur l'ordre de bataille de l'histoire** : leurs consignes le disent.

### Les nouveaux types de troupes (livret, « Les types de la seconde partie », dans chaque chapitre)

- **Tir** : arbalétriers (ignorent 2 points de protection, tirent un tour sur deux).
- **Combat** : piquiers (forts contre la cavalerie et en tenant une rue, une porte ou une brèche), coupe-jarrets
  (discrets, frappent fort par surprise).
- **Portes et remparts** : échelles, bélier et mantelets deviennent des équipements portés par une troupe ; tour de
  siège (escalade sans le −2, détruite par un feu de dragon) ; sapeurs (brèche après trois tours au même endroit) ; maçons et charpentiers (réparent, barricadent).
- **Contre les dragons** : chasseurs de dragons (contre un dragon posé), batterie de scorpions mobile.
- **Moral** : mercenaires (testent à chaque revers), garde jurée (ne teste jamais, ne se rend pas), capitaine de
  renom (initiative d'office, +1 au moral).
- **Feu** : compagnie du guet et des seaux (éteint), pyromanciens (deux charges de feu grégeois).
- **Peuple** : bande de Culpucier (n'obéit que sur 7+), septons et prêcheurs (font monter ou descendre la colère).
- **Commandement et brouillard** : messagers montés (deux cavaliers de plus pour un camp qui commande par cavaliers, comme les Noirs ; sinon deux ordres par tour sans délai), reconnaissance d'avant la bataille (éclaireurs avancés, piquets, espion, chasseur d'espions : leurs rapports deviennent des observations, il n'y a plus de tirage au sort ; `outils/reconnaissance.mjs`), unités discrètes repérées à 250 m seulement.

### Sur l'eau (nouveau chapitre 7 bis)

- **Le vent** compte : voiliers à moitié vitesse contre le vent, galères et chalands indifférents, cogues immobiles
  par calme.
- **Combat naval, abordage, tir des nefs, débarquement, blocus** ont maintenant leurs règles. Sans quai, seuls les
  chalands et les barques débarquent.
- **Nouveaux navires** : galères (éperon), nefs à scorpions, cogues de transport (les seules à porter chevaux et
  engins), chalands de débarquement, brûlots (usage unique : nefs à quai ou feu sur un quai), boutre de
  contrebandiers, nef amirale.

### Les atouts (nouveau, `regles/atouts.md`)

- **Un atout est une situation de départ achetée sur le budget**, tenue secrète : une porte affaiblie, un otage, un
  secteur en feu. Ce n'est pas un pion.
- **30 points d'atouts au plus par camp**, un exemplaire de chaque sauf mention, deux handicaps au plus (un handicap
  rend des points).
  Les points rendus vont à l'armée ; ils ne comptent pas dans le plafond de 30 et ne le relèvent pas.
- **Un atout ne se révèle que lorsqu'il joue.** Le défenseur applique les siens d'abord, l'attaquant ensuite.
- **Pas encore branchés à la table.** Le catalogue (34 atouts), l'outil de mise en place, les icônes et l'onglet
  d'achat existent, mais ni le serveur, ni le dossier de l'arbitre ne s'en servent encore. La page de sélection a
  ses accroches prêtes (`window.__selection.atouts`, `coutAtouts`, la ligne réservée dans `installer-partie.mjs`),
  mais l'onglet n'y est pas monté : il affiche encore « viendront plus tard », et une composition scellée aujourd'hui
  n'achète aucun atout. La liste des branchements est dans `mise-en-place/v2/BRANCHEMENTS-ATOUTS.md`. Essayés seulement sur une copie, avec
  une armée verte inventée.

## 2. Ce qui a changé à la table

- **Le chef des armées au conseil de guerre.** Pendant la composition, un panneau « Conseil de guerre » sur la carte :
  il discute du plan (but, effort principal, ce que fera l'ennemi, réserve, dragons et flotte, repli), puis achète,
  pose, déplace et revend lui-même. Il relit les comptes rendus de la première partie. Micro dans le champ, ou
  touche Espace.
- **Les gestes du chef au château** tombent au bon endroit (flèches et pointages sur le plan du Donjon Rouge).
- **Un fil rouge** relie les unités engagées (mêlée jusqu'à 260 m, tir jusqu'à 700 m).
- **Les bulles zooment davantage** sur la zone concernée ; en phase de donjon, la vue finale reste sur le château.
- **Les noms de lieux précis** (fourches, carrefours) apparaissent au survol, à 50 px.
- **Les effectifs** sont teintés en rouge pour les Noirs et en vert pour les Verts.
- **Les quartiers suivent le tracé des rues.** L'ancien contour est gardé dans `contour_brut` ; aucun repère ni
  pion n'a changé de secteur.

## 3. Ce qui a changé dans le serveur

- **Un seul arbitre par tour.** Aux tours 63 et 65 de la première partie, une relance du serveur a fait résoudre le
  tour par deux arbitres à la fois. Le serveur reconnaît maintenant l'arbitre déjà lancé à sa session.
- **L'ouverture du chef des armées est rattrapée** si le tour s'ouvre sans qu'il ait parlé.
- **La phase de composition** est branchée : tant qu'elle est ouverte, la table renvoie vers la page de sélection.
- **Fin de partie** : les IA écrivent leurs leçons (`memoire/lecons-<siège>.md`), qui leur sont redonnées à la partie
  suivante ; un palmarès est prévu (`prompts/palmares.md`) ; la partie finie s'archive (`outils/archiver-partie.mjs`).

## 4. Ce qu'il faut savoir avant de jouer

- **Mesure de l'arbitre** (tours 46 à 65) : 3 min 30 par tour en moyenne, dont 24 % avant la résolution, 36 % en
  résolution et 41 % en restitution (vues et comptes rendus). Rien n'a été optimisé.
- **Peu éprouvé** : l'initiative des capitaines, le lieutenant et les plafonds d'ordres n'ont joué que sur quelques
  tours ; les nouveaux types, le chapitre naval et les atouts n'ont jamais été joués.
- **Atouts et budget** : l'onglet Atouts de la page de sélection est monté et le serveur retire lui-même les points
  des atouts du budget de l'armée. À l'installation, les achats des deux camps sont posés par `outils/atouts.mjs` ;
  un refus n'arrête pas l'installation (les poser alors à la main). Jamais essayé de bout en bout.
- **Le château** : une troupe posée dans le Donjon Rouge n'a pas de poste à l'installation ; l'arbitre les donne
  (`outils/chateau.mjs poster`).
- **Si le serveur redémarre pendant qu'une IA compose**, elle est relancée depuis le début.
- **Tours 63 et 65** : vérifié, aucune perte n'a été comptée en double ; seul le feu de la porte de Fer a été jeté
  deux fois au tour 63, et la vérité a gardé l'extinction. La première partie est archivée telle quelle.
- **Batailles et plan** : non essayés sur un tour complet avec l'arbitre ; l'arbitre ne voit pas les plans sur sa
  page ; les batailles formées à l'installation portent des noms de secteur et des chefs proposés, à retoucher.
- **Le disque C: est presque plein** (moins de 1 Go libre au moment d'écrire) : à libérer avant de lancer la partie.
- **La partie commencera par l'approche** : la composition a été ouverte sans l'option `--veille`.
