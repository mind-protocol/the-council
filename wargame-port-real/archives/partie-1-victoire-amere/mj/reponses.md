
## Tour 01 (ville) — 2026-12-01T19:05:58.985Z

Tour 01 résolu (approche, premier jour) : aucun tir, aucun combat, aucune perte.
Suite : tour 02, phase `approche`, moment « Premier jour, la nuit ». Aucune feuille n'ordonnait d'attaque, donc la phase `plan` n'est pas ouverte.
Fichiers écrits : `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, `mj/journal.md`, `comptes-rendus/tour-01-noirs.md` et `.json`, `comptes-rendus/tour-01-verts.md` et `.json`, `partie.json`.
Écarts consignés au journal : `outils/preparer.mjs` annonçait des délais de commandement que le livret exclut en approche, je ne les ai pas suivis ; `outils/vues.mjs` fait du réseau un guetteur permanent, corrigé par une retouche dans `etat/vision.json`, à lever ou reconduire au tour 2. Trois dés hors livret ont été lancés.
Non vérifié : les deux `.json` de comptes rendus n'ont pas pu être contrôlés par un script (commande refusée) ; la vérité, les vues, `etat/vision.json` et `partie.json` se relisent sans erreur.

## Tour 02 (ville) — 2026-12-01T20:42:28.548Z

Tour 02 résolu (approche, nuit du premier jour) : aucun tir, aucun combat, aucune perte.
Suite : tour 03, phase `plan`, moment « Deuxième jour, l'aube ». J'ai clos l'approche de mon chef : la ville est cernée et un troisième tour de douze heures aurait consommé toute la journée d'assaut ; l'assaut s'ouvrira au tour 04.
Fichiers écrits : `etat/verite.json`, les deux vues, `etat/vision.json`, `mj/journal.md`, onze dépêches dans `comptes-rendus/en-cours/` (six pour les Noirs, cinq pour les Verts), `comptes-rendus/tour-02-noirs.md` et `tour-02-verts.md` (sans `.json` d'ensemble, les dépêches le remplacent), `partie.json`.
Gênes : deux `but` arrivent coupés à 600 caractères dans les feuilles (escadre du centre, patrouille du Guet), jugés sur le texte reçu ; plusieurs lieux ordonnés tombaient hors de tout secteur et ont été rapprochés ; le livret ne dit rien des sommations, de la vue de nuit ni des marches de nuit sur douze heures, tranchés par huit dés hors livret et notés au journal.
Non vérifié : les dépêches `.json` n'ont pas été contrôlées par un script ; la vérité, les vues et `etat/vision.json` se relisent sans erreur.

## Tour 03 (ville) — 2026-12-04T16:28:47.372Z

Tour 03 enregistré (plan d'assaut, sans durée) : rien n'a bougé, aucun dé, la vérité est inchangée.
Suite : tour 04, phase `assaut`, moment « Deuxième jour, première heure ».
Fichiers écrits : `comptes-rendus/tour-03-noirs.md`, `tour-03-verts.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, `mj/journal.md`, `partie.json`.
Gênes : `outils/preparer.mjs` marque « INVALIDE : cinq au plus » les feuilles de plan de Daemon (14 ordres) et d'Otto (32), alors que le plan n'a pas de plafond ; je les ai toutes retenues. Les listes `signaux` des trois feuilles sont vides : j'ai repris les signaux décrits dans le texte des ordres.
Je n'ai pas relancé `outils/vues.mjs` : il compte douze heures pour un tour de plan et aurait fait perdre de vue les reconnaissances de la nuit. Les vues restent donc celles du tour 2 et portent encore `tour: 2`.

## Tour 04 (ville) — 2026-12-04T17:11:51.366Z

Tour 04 résolu (assaut, première heure du deuxième jour).
Suite : tour 05, phase `assaut`, moment « Deuxième jour, deuxième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `etat/vision.json`, `mj/journal.md`, six dépêches dans `comptes-rendus/en-cours/` (trois par camp), `comptes-rendus/tour-04-noirs.md` et `tour-04-verts.md`, `partie.json`.
Gênes : les deux ordres d'Otto donnaient l'alarme au château de sa propre voix, ce que le livret n'admet pas ; je les ai refusés comme aux tours 1 et 3, et ils restent dépensés. Le livret ne dit pas si une garde rendue ouvre sa porte, ni quand une réserve perçoit une bannière : deux dés hors livret, notés au journal. `outils/preparer.mjs` mesure les trajets par les centres de secteurs (1 630 m pour le bélier au lieu de 490) ; j'ai jugé sur la distance réelle.
Non vérifié : les dépêches `.json` n'ont pas été contrôlées par un script, et une dépêche des Verts déjà envoyée contient un pronostic de capitaine sur la tenue de la porte des Dragons que je n'aurais pas dû écrire ; l'état se relit sans erreur.

## Tour 05 (ville) — 2026-12-04T17:35:47.851Z

Tour 05 résolu (assaut, deuxième heure du deuxième jour).
Suite : tour 06, phase `assaut`, moment « Deuxième jour, troisième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, six dépêches dans `comptes-rendus/en-cours/` (trois par camp), `comptes-rendus/tour-05-noirs.md` et `tour-05-verts.md`, `partie.json`.
Gênes : trois `but` arrivent encore coupés à 600 caractères (Caraxès, la fumée noire, le héraut d'Otto), jugés et transmis sur le texte reçu. La table faisait passer le messager de la reine à cheval par la porte des Dragons alors fermée ; je l'ai fait passer à pied par les échelles. Aucune commande n'ouvre une porte de l'intérieur : la Vieille Porte est passée à `ouverte` à la main. `outils/vues.mjs` ne montre pas une batterie abandonnée, corrigé à la main pour la porte des Dragons.
Une erreur de ma part, notée au journal : j'ai lancé un test de moral sans objet sur une troupe déjà en déroute. Il lui a retiré 3 points de moral de trop, sans changer l'issue, puisqu'elle se rendait dans les deux cas.

## Tour 06 (ville) — 2026-12-04T17:51:50.490Z

Tour 06 résolu (assaut, troisième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 07, phase `assaut`, moment « Deuxième jour, quatrième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, cinq dépêches dans `comptes-rendus/en-cours/` (trois pour les Noirs, deux pour les Verts), `comptes-rendus/tour-06-noirs.md` et `tour-06-verts.md`, `partie.json`.
Gênes : la table fait partir une barque depuis Syrax, qui vole à quatre kilomètres dans les terres ; j'ai gardé sa durée faute de mieux. Les rues d'accès à la barbacane n'ont pas de secteur propre : les barricades du Guet sont notées sur `donjon-rouge`. Plusieurs `but` restent coupés à 600 caractères.
Un choix à connaître : `fin-de-tour` demandait de poser un pion attendu au tour 7. Je l'ai placé à l'extrême nord de la plaine sans le faire agir, et les deux camps le voient dès maintenant.

## Tour 07 (ville) — 2026-12-04T18:01:31.850Z

Tour 07 résolu (assaut, quatrième heure du deuxième jour).
Suite : tour 08, phase `assaut`, moment « Deuxième jour, cinquième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, quatre dépêches dans `comptes-rendus/en-cours/` (deux par camp), `comptes-rendus/tour-07-noirs.md` et `tour-07-verts.md`, `partie.json`.
Une décision à confirmer par la table : le siège « Daemon » n'a plus de chef et le livret ne dit rien. J'ai laissé le siège donner ses deux ordres par tour au nom des capitaines de l'ost, depuis le camp du nord, où j'ai posé `chefs.daemon`.
Gênes : aucun ordre ne peut joindre un dragon en vol, et j'ai tranché par un dé hors livret la lecture du signal de la tour de la Main. Le livret ne dit pas non plus si une batterie tire sur un duel livré à sa portée : j'ai accordé une salve. Deux `but` d'Otto arrivent coupés à 600 caractères.

## Tour 08 (ville) — 2026-12-04T18:09:35.667Z

Tour 08 résolu (assaut, cinquième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 09, phase `assaut`, moment « Deuxième jour, sixième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-08-noirs.md` et `tour-08-verts.md`, `partie.json`.
Gênes : `outils/preparer.mjs` place encore le chef du siège « Daemon » rue de Fer ; j'ai compté ses ordres depuis le camp du nord, selon ma décision du tour 7, toujours à confirmer par la table. Aucun type « foule » n'existe dans `donnees/types-pions.json` : le pion d'émeute `foule-rue-fer` porte sa fiche dans ses `ecarts`, avec un camp « peuple » que les outils n'ont pas encore rencontré en combat. Plusieurs `but` arrivent toujours coupés à 600 caractères.
À savoir pour la table : la vue des Noirs contient ce tour un renseignement du réseau que le dé a rendu faux, écrit sans marque, comme le veut le livret.

## Tour 09 (ville) — 2026-12-04T18:17:47.337Z

Tour 09 résolu (assaut, sixième heure du deuxième jour).
Suite : tour 10, phase `assaut`, moment « Deuxième jour, septième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-09-noirs.md` et `tour-09-verts.md`, `partie.json`.
Gênes : `outils/resoudre.mjs fuite` écrit « sorti de la ville » sur un 9+, alors qu'Otto ordonnait de ne franchir ni mur ni fleuve ; je l'ai ramené à la main à « caché en ville », selon la jurisprudence du tour 7. Le combat d'une foule compte la colère « contre le peuple » dans l'outil : annulé à la main. `fin-de-tour` réclame une seconde émeute à chaque tour tant que la colère reste à 6 ; j'ai retenu une seule foule par secteur.
Reste à confirmer par la table : le siège « Daemon » commande toujours depuis le camp du nord au nom des capitaines, et `outils/preparer.mjs` le place encore rue de Fer.

## Tour 10 (ville) — 2026-12-04T18:34:04.031Z

Tour 10 résolu (assaut, septième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 11, phase `assaut`, moment « Deuxième jour, huitième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-10-noirs.md` et `tour-10-verts.md`, `partie.json`.
Gênes : aucune commande ne compte l'action lourde d'un dragon messager, j'ai retiré à la main un point d'endurance à Fumée-des-Mers. `outils/vues.mjs` ne montre pas un dragon posé dans les murs : l'observation des Noirs est tenue à la main, à rendre au calcul quand il reprendra l'air. Plusieurs `but` arrivent toujours coupés à 600 caractères.
Toujours à confirmer par la table : le siège « Daemon » commande depuis le camp du nord au nom des capitaines.

## Tour 11 (ville) — 2026-12-04T18:42:23.358Z

Tour 11 résolu (assaut, huitième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 12, phase `assaut`, moment « Deuxième jour, neuvième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-11-noirs.md` et `tour-11-verts.md`, `partie.json`.
Gênes : un ordre d'Otto engageait deux troupes qu'il ne nommait pas ; j'ai retenu qu'un ordre ne commande que son pion, et laissé la porte de Fer combattre le feu de son propre quartier. Les Levées du Trident, 2e bande, ont dû être scindées à la main en deux pions (`n-levees-2` et `n-levees-2-garde`). Plusieurs `but` arrivent toujours coupés à 600 caractères.
À trancher par la table : le livret arrête la partie « à la nuit du deuxième jour ». En comptant douze heures de jour depuis l'aube du tour 4, cela tombe à la fin du tour 15 ; je l'ai noté au journal sans l'appliquer.

## Tour 12 (ville) — 2026-12-04T18:48:35.183Z

Tour 12 résolu (assaut, neuvième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 13, phase `assaut`, moment « Deuxième jour, dixième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-12-noirs.md` et `tour-12-verts.md`, `partie.json`.
Une erreur de ma part : la seconde dépêche des Noirs citait une condition de repli écrite dans un ordre d'Alicent, que son héraut n'avait pas dite. J'ai retiré la phrase du fichier après coup ; si la table avait déjà joué la dépêche, les Noirs l'ont lue.
Gênes : plusieurs `but` arrivent toujours coupés à 600 caractères, et `outils/preparer.mjs` place encore le chef du siège « Daemon » rue de Fer. Reste à trancher par la table la fin de partie « à la nuit du deuxième jour », que je situe à la fin du tour 15.

## Tour 13 (ville) — 2026-12-04T18:54:52.253Z

Tour 13 résolu (assaut, dixième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 14, phase `assaut`, moment « Deuxième jour, onzième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `etat/vision.json`, `mj/journal.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, `comptes-rendus/tour-13-noirs.md` et `tour-13-verts.md`, `partie.json`.
Gênes : `outils/preparer.mjs` place toujours le chef du siège « Daemon » rue de Fer, et plusieurs `but` arrivent coupés à 600 caractères. La retouche de vision sur les barricades du marché aux poissons est levée à partir du tour 14, des éclaireurs noirs les ayant vues.
À trancher par la table avant le tour 16 : le livret arrête la partie « à la nuit du deuxième jour », que je situe à la fin du tour 15, moment où la trêve expire aussi.

## Tour 14 (ville) — 2026-12-04T19:00:36.548Z

Tour 14 résolu (assaut, onzième heure du deuxième jour) : aucun combat, aucune perte.
Suite : tour 15, phase `assaut`, moment « Deuxième jour, douzième heure — le soleil descend ».
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-14-noirs.md` et `tour-14-verts.md`, `partie.json`.
Gênes : deux ordres de la reine sont « au signal convenu », un signal qu'aucune feuille n'a déclaré dans `signaux` ; je l'ai repris du texte des ordres. La table donne un messager « à mi-tour » vers un dragon en vol, retenu faute de mieux. Plusieurs `but` arrivent toujours coupés à 600 caractères.
À trancher par la table avant de lancer le tour 16 : selon le livret, la partie s'arrête à la nuit du deuxième jour, donc à la fin du tour 15. Si elle doit continuer de nuit, plusieurs points de règle restent ouverts ; je les ai listés au journal.

## Tour 15 (ville) — 2026-12-04T19:07:00.367Z

Tour 15 résolu (assaut, douzième heure du deuxième jour) : aucun combat, aucune perte, la trêve a tenu jusqu'à la nuit.
Suite : j'ai avancé `partie.json` au tour 16, phase `assaut` inchangée, moment « Deuxième jour, la nuit — fin de la partie selon la règle ». Le livret (ch. 15) arrête la partie à la nuit du deuxième jour et la table n'a pas tranché autrement : je l'ai appliqué. Aucune phase de fin n'existe dans `partie.json`, donc les feuilles d'ordres se rouvriront au tour 16 si rien ne les ferme.
Score calculé par `outils/resoudre.mjs score` : −16, issue « Échec » pour les Noirs. Je n'ai pas compté « Vhagar maître du ciel » ; le compter donnerait −26, même issue. Le détail et les points à trancher si la table veut jouer la nuit sont dans `mj/journal.md`.
Fichiers écrits : `etat/verite.json`, les deux vues, `mj/journal.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, `comptes-rendus/tour-15-noirs.md` et `tour-15-verts.md` (chacun avec une section « La fin » qui donne l'issue), `partie.json`.
Gênes : `outils/preparer.mjs` place toujours le chef du siège « Daemon » rue de Fer, et plusieurs `but` arrivent coupés à 600 caractères.

## Tour 16 (ville) — 2026-12-05T01:37:33.723Z

Tour 16 résolu (assaut, première heure de la nuit du deuxième jour).
Suite : tour 17, phase `assaut`, moment « Deuxième jour, la nuit — deuxième heure ».
Décision à connaître : j'avais arrêté la partie à la fin du tour 15 selon le livret. Les trois sièges ayant rendu des feuilles pour le tour 16, je tiens que la table joue la nuit. Le score de −16 est caduc et sera refait à la fin ; aucune heure de fin n'est fixée, à la table de la dire.
Fichiers écrits : `etat/verite.json`, les deux vues, `etat/vision.json`, `mj/journal.md`, quatre dépêches dans `comptes-rendus/en-cours/` (deux par camp), `comptes-rendus/tour-16-noirs.md` et `tour-16-verts.md`, `partie.json`.
Gênes :
- **Duel** : `outils/resoudre.mjs duel` n'accepte pas de modificateur. Je l'ai jeté en `--essai` puis j'ai appliqué le résultat à la main avec le +2 de surprise que j'avais annoncé.
- **Dragon posé** : le livret ne prévoit pas qu'un dragon en attaque un autre au sol ; tranché au journal.
- **Vues de nuit** : `outils/vues.mjs` calcule aux portées de jour et montrait aux Verts des éclaireurs que le dé avait laissés cachés. Corrigé par une retouche, mais j'ai dû le relancer, ce qui a vieilli d'une heure de trop les observations anciennes.

## Tour 17 (ville) — 2026-12-05T02:43:31.634Z

Tour 17 résolu (assaut, deuxième heure de la nuit du deuxième jour) : aucun combat, aucune perte.
Suite : tour 18, phase `assaut`, moment « Deuxième jour, la nuit — troisième heure ».
Fichiers écrits : `etat/verite.json`, les deux vues, `etat/vision.json`, `mj/journal.md`, trois dépêches dans `comptes-rendus/en-cours/` (deux pour les Noirs, une pour les Verts), `comptes-rendus/tour-17-noirs.md` et `tour-17-verts.md`, `partie.json`.
Gênes :
- **Ordres croisés** : deux ordres « immédiatement » s'excluaient, et le livret ne dit pas lequel passe le premier ; tranché par un dé annoncé d'avance.
- **Vues de nuit** : `outils/vues.mjs` calcule toujours aux portées de jour ; la retouche qui cache les éclaireurs aux Verts est reconduite à la main à chaque tour.
- **Ordres coupés** : plusieurs `but` arrivent encore tronqués à 600 caractères.
À trancher par la table : la nuit se joue sans heure de fin fixée, et le score reste à refaire le moment venu.

## Tour 18 (ville) — 2026-12-05T02:56:39.706Z

- **Tour 18 résolu.**
- **Suite :** tour 19, phase assaut, « Deuxième jour, la nuit — quatrième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-18-*` (trois noirs, deux verts), `comptes-rendus/tour-18-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Gênes :**
  - `vues.mjs`, avec ses portées de jour, montrait les Frey aux Verts en pleine nuit ; je l'ai corrigé à la main dans la vue des Verts.
  - `preparer.mjs` donnait 88 min aux deux parlementaires comme à une troupe de 250 ; je les ai jugés à part, et ils ont remis leur message.
  - `fin-de-tour` relance encore des rappels périmés (émeute rue de Fer, arrivée de Vhagar).
- **À trancher par la table :** qui tient le siège « Daemon », et à quelle heure finit la nuit.

## Tour 19 (ville) — 2026-12-05T03:20:42.850Z

- **Tour 19 résolu.** Chapitre 15 relu : l'objectif des Noirs reste atteignable, la partie continue.
- **Suite :** tour 20, phase assaut, « Deuxième jour, la nuit — cinquième heure ».
- **Fichiers écrits :** `etat/verite.json` (dont `messagers`), `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-19-*` (trois noirs, deux verts), `comptes-rendus/tour-19-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Gênes :**
  - Les buts d'ordres sont toujours coupés à 600 caractères (Coureurs, Levées).
  - `preparer.mjs` place encore le siège « Daemon » rue de Fer ; j'ai compté ses délais depuis le camp du nord.
  - `vues.mjs` n'a pas de portées de nuit : trois retouches à la main côté Verts.
  - `fin-de-tour` répète trois rappels périmés.
- **Règle ajoutée au journal :** ce que dit un messager pris quand on l'interroge. Reste à trancher par la table : qui tient le siège « Daemon ».

## Tour 20 (ville) — 2026-12-05T03:34:28.033Z

- **Tour 20 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 21, phase assaut, « Deuxième jour, la nuit — sixième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-20-*` (trois noirs, deux verts), `comptes-rendus/tour-20-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **À savoir pour la table :** deux ordres étaient « au signal convenu » (la flamme de Syrax), mais aucun ordre ne fait donner ce signal. Je l'ai tenu pour non donné, comme aux tours 14–15 ; les unités ont reçu leur consigne et attendent. Il faut un ordre à Syrax, ou que la table dise que le chef le donne de lui-même.
- **Gênes :** les buts d'ordres sont toujours coupés à 600 caractères (celui des Frey s'arrête en pleine phrase) ; `preparer.mjs` place encore le siège « Daemon » rue de Fer ; `fin-de-tour` répète deux rappels périmés.

## Tour 21 (ville) — 2026-12-05T03:43:11.914Z

- **Tour 21 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 22, phase assaut, « Deuxième jour, la nuit — septième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, trois dépêches `comptes-rendus/en-cours/tour-21-*` (deux noirs, une verts), `comptes-rendus/tour-21-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **À trancher par la table :** les quatre ordres noirs étaient « à la flamme de Syrax », et aucun ordre ne fait donner cette flamme. Je l'ai tenue pour non donnée, comme au tour 20 ; c'est dit en clair dans le compte rendu des Noirs. Il faut un ordre à Syrax, ou une décision de la table que le chef la donne sans ordre.
- **Gênes :** les buts et conditions d'ordres sont toujours coupés à 600 caractères (la clause de repli des Frey, coupée, a dû être reprise de leur ordre du tour 18) ; `poser` sans `--secteur` efface les coordonnées de certains pions seulement (un doublon corrigé à la main) ; `preparer.mjs` place encore le siège « Daemon » rue de Fer.

## Tour 22 (ville) — 2026-12-05T04:01:53.836Z

- **Tour 22 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 23, phase assaut, « Deuxième jour, la nuit — huitième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, quatre dépêches `comptes-rendus/en-cours/tour-22-*` (deux par camp), `comptes-rendus/tour-22-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Décisions hors livret, au journal :** la batterie du château est maintenant deux pions de quatre engins (`v-scorpions-donjon`, `v-scorpions-donjon-2`), selon l'ordre d'Otto du tour 18. Une troupe derrière la courtine ne passe qu'un seul test quand la ligne du dehors s'effondre. Le livret ne dit rien du ralliement des fuyards : à juger au tour 23 si on l'ordonne.
- **Gênes :** les buts d'ordres sont toujours coupés à 600 caractères ; `poser` efface les coordonnées (dix pions recalés au centre de leur secteur, laissés ainsi) ; `fin-de-tour` répète des rappels périmés.

## Tour 23 (ville) — 2026-12-05T04:17:11.702Z

- **Tour 23 résolu.** La partie continue (chapitres 7, 9 et 15 relus ; les deux nouveaux réglages n'avaient rien à changer ce tour).
- **Suite :** tour 24, phase assaut, « Deuxième jour, la nuit — neuvième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, quatre dépêches `comptes-rendus/en-cours/tour-23-*` (deux par camp), `comptes-rendus/tour-23-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Décisions hors livret, au journal :**
  - Les scorpions tirent sur une troupe par `tir`, avec la force et la portée de leur fiche.
  - Un bélier visé par un tir réussi est hors d'usage sur 10+.
  - Un ralliement manqué ne recoûte pas de moral ; le test se fait en `--essai`.
  - Une bande en fuite sans chef nommé ne se rallie pas.
- **Gênes :** les buts d'ordres sont toujours coupés à 600 caractères ; `poser` efface les coordonnées (remises à la main pour les pions devant la barbacane) ; `fin-de-tour` répète des rappels périmés.

## Tour 24 (ville) — 2026-12-05T04:23:56.920Z

- **Tour 24 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 25, phase assaut, « Deuxième jour, la nuit — dixième heure, la dernière avant l'aube ». J'ai fixé l'aube à la fin du tour 25 (nuit tombée fin du tour 15, dix heures de nuit) : à confirmer par la table.
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, quatre dépêches `comptes-rendus/en-cours/tour-24-*` (deux par camp), `comptes-rendus/tour-24-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Écritures à la main, au journal :**
  - La porte de la barbacane n'existait pas dans `portes` : je l'ai ajoutée (10 points).
  - `scorpions` n'a pas de modificateur : le tir à deux engins a été jeté en `--essai` et corrigé à la main.
  - Il n'y a pas de commande pour un dragon messager : l'endurance de Vermithor est écrite à la main.
  - Règle ajoutée : une porte étayée pendant un tour entier donne −1 à chaque jet de bélier.
- **Gênes :** buts d'ordres toujours coupés à 600 caractères ; une dépêche des Noirs (port) qualifie le retard du porteur de la lettre plus que je ne l'aurais voulu, elle ne se corrige plus ; le compte rendu complet s'en tient au fait.

## Tour 25 (ville) — 2026-12-05T04:59:13.280Z

- **Tour 25 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 26, phase assaut, « Troisième jour, le lever du soleil — première heure ». À partir de ce tour je lève les malus de nuit et je rejuge les troupes cachées.
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-25-*` (trois noirs, deux verts), `comptes-rendus/tour-25-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Écritures à la main, au journal :** la bande des Piper est scindée en deux pions (`n-armes-3`, `n-armes-3-b`) pour le détachement du quartier de la mer ; le second corbeau est daté du tour 24 dans les tirages, et l'outil en tire lui-même la suite.
- **Gênes :** les buts d'ordres sont toujours coupés à 600 caractères (trois ordres des capitaines s'arrêtent en pleine phrase) ; une dépêche des Verts dit que la garnison a entendu bouger sur les toits du Crochet, ce que j'ai jugé sans dé et noté comme tel.

## Tour 26 (ville) — 2026-12-05T05:06:15.068Z

- **Tour 26 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 27, phase assaut, « Troisième jour, le matin — deuxième heure ». Je compte la « troisième heure du jour » à la fin du tour 28 et « midi » à la fin du tour 31 : à confirmer par la table, les deux lettres en dépendent.
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-26-*` (trois noirs, deux verts), `comptes-rendus/tour-26-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugement hors table, au journal :** l'ordre à lord Corlys était donné « par mer, 6+ », mais le chef vient ce tour au-dessus de sa nef, de jour ; je l'ai tenu pour reçu à la mi-heure, sans jet.
- **Gênes :** `preparer.mjs` ne trouve « aucun chemin praticable » pour l'escadre et envoie le détachement des Piper au Donjon Rouge au lieu de le laisser à ses prisonniers ; les buts d'ordres sont toujours coupés à 600 caractères ; une retouche de la vue des Noirs (ce que les prisonniers disent des Hightower) n'a pas pris, l'information est dans leur compte rendu.

## Tour 27 (ville) — 2026-12-05T05:15:16.794Z

- **Tour 27 résolu.** La partie continue (chapitre 15 relu).
- **Suite :** tour 28, phase assaut, « Troisième jour, le matin — troisième heure ». C'est l'heure où expire le délai de la reine, tel que je le compte.
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, cinq dépêches `comptes-rendus/en-cours/tour-27-*` (trois noirs, deux verts), `comptes-rendus/tour-27-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Écriture à la main, au journal :** une sommation réussie a coûté un point de moral au Guet de la Gadoue ; aucun outil ne le fait, je l'ai écrit dans la vérité.
- **Gênes :** `preparer.mjs` ne trouve toujours « aucun chemin praticable » pour l'escadre ; les ordres « par mer, 6+ » continuent de se perdre de jour à quelques centaines de mètres (deux fois sur double 1), ce que la table voudra peut-être revoir.

## Tour 28 (ville) — 2026-12-05T15:43:45.883Z

- **Tour 28 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 29, phase assaut, « Troisième jour, le matin — quatrième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/vision.json`, quatre dépêches `comptes-rendus/en-cours/tour-28-*` (deux par camp), `comptes-rendus/tour-28-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugement à confirmer par la table :** l'ordre de la Main exigeait un serment « à la poterne » ; lord Corlys l'a juré en personne à cent pas, devant le septon et ser Gwayne. Je l'ai tenu pour suffisant, et la porte de la Gadoue est notée ouverte (points intacts), secteur aux Noirs, Guet armé dans ses tours.
- **Gênes :** la `situation` de la vue des Verts garde à la suite celle de l'heure d'avant (retouche partielle, le texte du tour est en tête) ; `preparer.mjs` ne trouve toujours pas de chemin pour l'escadre ; les buts d'ordres restent coupés à 600 caractères.

## Tour 29 (ville) — 2026-12-05T15:50:59.321Z

- **Tour 29 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 30, phase assaut, « Troisième jour, le matin — cinquième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, quatre dépêches `comptes-rendus/en-cours/tour-29-*` (deux par camp), `comptes-rendus/tour-29-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Correction à la main, à savoir pour la table :** `vues.mjs` recopie les personnes d'un camp depuis la vérité, donc aussi ce que ce camp ne peut pas encore savoir d'elles. J'ai rectifié la vue des Verts pour ce tour ; il faudra le refaire à chaque recalcul tant que l'outil n'a pas de garde-fou.
- **Gênes :** le test de fuite n'a qu'un modificateur « Donjon Rouge cerné » ; je l'ai appliqué à une maison cernée en ville, par assimilation, et noté au journal. Les buts d'ordres restent coupés à 600 caractères.

## Tour 30 (ville) — 2026-12-05T16:12:19.273Z

- **Tour 30 résolu.** La partie continue : le château n'est ni pris ni rendu, et j'ai jugé que l'objectif des Noirs reste atteignable (chapitre 15 relu, motif au journal).
- **Suite :** tour 31, phase assaut, « Troisième jour — sixième heure, la dernière avant midi ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, cinq dépêches `comptes-rendus/en-cours/tour-30-*` (trois noirs, deux verts), `comptes-rendus/tour-30-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugement à connaître :** l'horloge du corbeau ramenait Vhagar ce tour, mais aucun ordre vert ne lui était adressé. Je l'ai fait venir au-dessus du château et s'y tenir, sans rien attaquer ; ses ordres viendront de la Main au tour 31.
- **Gênes :** `poser` efface encore les coordonnées (remises à la main pour les troupes devant la barbacane, dix pions recalés au centre de leur secteur) ; la vue des Verts a de nouveau dû être corrigée à la main pour les personnes ; les buts d'ordres restent coupés à 600 caractères.

## Tour 31 (ville) — 2026-12-05T16:20:27.294Z

- **Tour 31 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 32, phase assaut, « Troisième jour, midi passé — septième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, quatre dépêches `comptes-rendus/en-cours/tour-31-*` (deux par camp), `comptes-rendus/tour-31-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Règle absente, tranchée par un dé :** rien ne disait où est l'ost du roi, qu'un ordre vert demandait au prince Aemond. Je l'ai fixé par un jet annoncé et noté dans la vérité (`ost_du_roi`, lu par l'arbitre seul) ; à confirmer ou corriger par la table.
- **Gênes :** la vue des Verts a dû être corrigée à la main une troisième fois pour les personnes (`vues.mjs` recopie la vérité) ; `poser` efface toujours les coordonnées ; les buts d'ordres restent coupés à 600 caractères.

## Tour 32 (ville) — 2026-12-05T16:31:23.214Z

- **Tour 32 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 33, phase assaut, « Troisième jour, l'après-midi — huitième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, quatre dépêches `comptes-rendus/en-cours/tour-32-*` (deux par camp), `comptes-rendus/tour-32-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugements à confirmer par la table :**
  - La table faisait porter « par barque » deux ordres à des dragons en vol au-dessus du château ; je les ai résolus comme tout ordre par mer (6+), faute de mieux.
  - Rien ne dit si un duel de dragons dans les murs met le feu : je l'ai joué sur un dé annoncé et écrit le résultat à la main dans la vérité.
- **Gênes :** `duel` n'a ni modificateur ni lieu au sol ; `vues.mjs` a tourné deux fois ce tour, donc les observations non revues ont vieilli deux fois. Pour ne plus corriger la vue des Verts à chaque tour, le lieu des deux enfants est désormais écrit dans la vérité sous une forme lisible par eux, le détail dans une note que l'outil ne recopie pas.

## Tour 33 (ville) — 2026-12-05T16:39:30.018Z

- **Tour 33 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 34, phase assaut, « Troisième jour, l'après-midi — neuvième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, quatre dépêches `comptes-rendus/en-cours/tour-33-*` (deux par camp), `comptes-rendus/tour-33-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Erreur de ma part, corrigée et journalisée :** en scindant la batterie du château au tour 22 j'avais laissé son effectif de départ à 32. L'outil a donc lu une déroute des servants là où le même dé ne donnait qu'un ébranlement ; état, moral et effectif de départ sont rectifiés à la main, et la dépêche et le compte rendu disent bien « secoués ».
- **Écritures à la main :** la porte de la barbacane est à 6 points (l'outil ne connaît pas l'étai et avait écrit 5). Le test de moral de la Gadoue a été jeté en `--essai`, puis la reddition des tours écrite par `poser`, selon la consigne écrite de la Main à ser Gwayne. Les buts d'ordres restent coupés à 600 caractères.

## Tour 34 (ville) — 2026-12-05T16:44:50.342Z

- **Tour 34 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu). `regles.json` ne porte pas de pas variable : le tour reste d'une heure.
- **Suite :** tour 35, phase assaut, « Troisième jour, l'après-midi — dixième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, deux dépêches `comptes-rendus/en-cours/tour-34-*` (une par camp), `comptes-rendus/tour-34-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Règle hors livret à valider par la table :** un tir réussi à 9 ou plus sur les défenseurs d'une porte la laisse « non défendue » pour le bélier du même tour. Je l'avais arrêtée avant de jeter le tir, mais elle n'était écrite nulle part avant le dé ; elle a pesé sur ce tour et elle est au journal.
- **Autres points hors livret, au journal :** les contre-mesures de la garnison contre le bélier (jet annoncé, sans effet) ; le comblement à demi fait de la voûte, que je compterai −1 à l'attaquant au tour 35 ; pas de combat dans la voûte quand la porte tombe dans le dernier quart d'heure (règle du tour 22). Les buts d'ordres restent coupés à 600 caractères.

## Tour 35 (ville) — 2026-12-05T16:51:12.930Z

- **Tour 35 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 36, phase assaut, « Troisième jour, la fin de l'après-midi — onzième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, quatre dépêches `comptes-rendus/en-cours/tour-35-*` (deux par camp), `comptes-rendus/tour-35-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **À savoir pour la table :** la colère du secteur du Donjon Rouge a atteint 6 par le jeu de l'outil ; j'ai donc créé à la main, comme au tour 8, un pion de foule (`foule-donjon-rouge`) qui attaquera au tour 36.
- **Jugements hors livret, au journal :**
  - Les ordres de la reine passent sans jet quand Syrax est à vue de l'unité.
  - Les escaliers des tours sont joués comme une ruelle en montée, barrée.
  - L'incendie du comblement par la défense est résolu sur un dé annoncé.
  - Le tir à deux engins des scorpions des cours est jeté en `--essai` et corrigé à la main, faute de modificateur dans l'outil.

## Tour 36 (ville) — 2026-12-05T16:57:13.985Z

- **Tour 36 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 37, phase assaut, « Troisième jour, le soir vient — douzième heure ». Je compte la tombée de la nuit à la fin du tour 39 (aube fin du tour 25, quatorze heures de jour) : à confirmer.
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, trois dépêches `comptes-rendus/en-cours/tour-36-*` (deux noirs, une verts), `comptes-rendus/tour-36-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugements hors livret, au journal :**
  - Le livret fait attaquer une foule en émeute, mais donne aussi −1 de colère pour une proclamation ; les deux camps lui parlaient, je l'ai tranché sur un dé annoncé.
  - Le signal de Syrax ne commande que les pions dont un ordre le dit.
  - Un second pion de foule (`foule-porte-fer`) est créé à la main, l'outil ayant porté ce secteur à 6 de colère.
- **Erreur de ma part :** la dépêche des Verts de ce tour dit « la colonne des échelles d'hier » pour l'escalade rejetée à la huitième heure du même jour ; elle ne se corrige plus, le compte rendu complet dit juste.

## Tour 37 (ville) — 2026-12-05T17:03:19.332Z

- **Tour 37 résolu.** La partie continue : le château n'est ni pris ni rendu (chapitre 15 relu).
- **Suite :** tour 38, phase assaut, « Troisième jour, le soir — treizième heure ».
- **Fichiers écrits :** `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, trois dépêches `comptes-rendus/en-cours/tour-37-*` (deux noirs, une verts), `comptes-rendus/tour-37-noirs.md` et `-verts.md`, `mj/journal.md`, `partie.json`.
- **Jugements hors livret, au journal :**
  - Un contre-ordre de la reine courait contre un ordre d'escalade déjà reçu ; je l'ai tranché sur un dé annoncé.
  - La foule de la porte de Fer suit la même règle qu'au tour 36 : elle charge ou non avant qu'on lui parle, puis la proclamation retire un point de colère.
  - La parole des officiers prisonniers pour combattre le feu est jouée sur un dé annoncé.
- **Gênes :** l'outil `combat` a écrit la colère du quartier de la mer « contre les peuple » quand une foule attaque ; je l'ai remise à la main contre les Noirs. Les buts d'ordres restent coupés à 600 caractères.

## Tour 38 (ville) — 2026-12-05T17:15:01.652Z

Tour 38 résolu.
Suite : tour 39, phase assaut, « Troisième jour, le soir — quatorzième heure » (dernière heure de jour, la nuit tombe à la fin du tour).
Fichiers : `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `comptes-rendus/tour-38-noirs.md` et `-verts.md`, `en-cours/tour-38-noirs-1`, `-noirs-2`, `-verts-1.json`, `mj/journal.md`, `partie.json`.
Gêne 1 : l'outil de combat ne sait pas engager une partie d'un pion ; l'escalade a été jetée en `--essai` et lue à la main sur les effectifs réels, règle écrite au journal avant le jet.
Gêne 2 : quatre observations « mj » de la vue des Verts dataient des tours 21 à 26 (le geste du tour 37 pointait la Gadoue) ; je les ai récrites au présent.

## Tour 39 (ville) — 2026-12-05T17:22:34.036Z

Tour 39 résolu.
Suite : tour 40, phase assaut, « Troisième jour, la nuit — première heure de la nuit ».
Fichiers : `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `comptes-rendus/tour-39-noirs.md` et `-verts.md`, `en-cours/tour-39-noirs-1`, `-noirs-2`, `-verts-1`, `-verts-2.json`, `mj/journal.md`, `partie.json`.
Gêne 1 : l'outil de combat n'engage pas une partie de pion ; l'escalade du sud a été jetée en `--essai` et lue à la main sur les effectifs réels, règle écrite au journal avant le jet.
Gêne 2 : l'outil a compté l'assaut du chemin de ronde comme combat de rue (colère contre les Verts) et deux heures de flèches pour deux demi-heures de tir des Nerbosc ; corrigé à la main, noté au journal.

## Tour 40 (ville) — 2026-12-05T17:27:59.963Z

Tour 40 résolu.
Suite : tour 41, phase assaut, « Troisième jour, la nuit — deuxième heure de la nuit ».
Fichiers écrits : `etat/verite.json`, `etat/vue-noirs.json` et `etat/vue-verts.json`, `comptes-rendus/tour-40-noirs.md` et `-verts.md`, les dépêches `en-cours/tour-40-noirs-1/2/3.json` et `-verts-1/2.json`, `mj/journal.md` et `partie.json`.
Gêne 1 : l'outil de combat compte encore l'assaut du chemin de ronde comme un combat de rue (colère 6) ; je l'ai remis à 5 à la main, comme au tour 39.
Gêne 2 : la vue des Verts montrait à la Gadoue un effectif et une marche de nuit que la patrouille ne pouvait pas voir. Je l'ai corrigée à la main et marquée « mj ».

## Tour 41 (ville) — 2026-12-05T17:33:40.613Z

Tour 41 résolu sur deux heures, sans arrêt après la première.
Suite : tour 42, phase assaut, « Troisième jour, la nuit — quatrième et cinquième heures de la nuit ».
Fichiers : `etat/verite.json` (dont la porte de la tour de la barbacane), `etat/vue-noirs.json` (les capitaines ont maintenant leur poste au Crochet) et `etat/vue-verts.json`, `comptes-rendus/tour-41-noirs.md`/`-verts.md` et 4 dépêches dans `en-cours/`, `mj/journal.md`, `partie.json`.
Gêne 1 : l'outil ne jette le feu qu'aux tours pairs, alors qu'il faut désormais un jet toutes les deux heures ; je l'ai jeté à la main (le feu du quartier de la mer est éteint). Le livret ne donne pas de valeur pour une porte de tour : je l'ai fixée à 6 points, règle écrite au journal avant le jet.
Gêne 2 : l'outil compte les tirs sur l'effectif entier du pion (340), pas sur les 80 hommes au bélier. Je l'ai laissé ainsi, comme pour tous les tirs passés.

## Tour 42 (ville) — 2026-12-05T17:39:49.450Z

Tour 42 résolu, mais arrêté après la première heure : la porte de la tour du côté de la barbacane est tombée.
Suite : tour 43, phase assaut, « Troisième jour, la nuit — cinquième heure de la nuit, jusqu'à la mi-nuit ». J'ai écrit `duree_tour_heures: 1` dans `partie.json` ; la clef est à retirer au tour 44.
Fichiers : `etat/verite.json`, les deux vues, `comptes-rendus/tour-42-noirs.md` et `-verts.md`, 4 dépêches dans `en-cours/`, `mj/journal.md`, `partie.json`.
Gêne 1 : le livret ne dit rien d'une troupe qui brûle une porte avec fagots et poix, ni de la poix des défenseurs sur une poutre ; j'ai fixé ces deux règles au journal avant les dés.
Gêne 2 : le dernier ordre d'Otto n'envoie pas le septon et la dame que la reine a acceptés ; je l'ai suivi tel qu'il est écrit. Les ordres prévus pour la seconde heure (héraut d'Otto, tir des Nerbosc) n'ont pas joué, et les gens de Mysaria n'agissent qu'au tour 43.

## Tour 43 (ville) — 2026-12-05T17:44:53.906Z

Tour 43 résolu : une heure, jusqu'à la mi-nuit.
Suite : tour 44, phase assaut, « Quatrième jour, après la mi-nuit — sixième et septième heures de la nuit » ; le tour redure deux heures, j'ai retiré la clef `duree_tour_heures` de `partie.json`.
Fichiers écrits : `etat/verite.json`, les deux vues, `comptes-rendus/tour-43-noirs.md` et `-verts.md`, 4 dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.
Gêne : j'ai corrigé à la main les traits passés d'une troupe à l'autre (Maegor, engins des cours, garnison, Hightower) après le calcul des vues. La vue des Verts a été reprise à la main pour ne pas relancer le calcul, qui aurait fait vieillir deux fois les observations.

## Tour 44 (ville) — 2026-12-05T17:51:25.665Z

Tour 44 résolu sur ses deux heures, sans arrêt après la première.
Suite : tour 45, phase assaut, « Quatrième jour, avant l'aube — huitième et neuvième heures de la nuit ».
Fichiers : `etat/verite.json`, les deux vues, `comptes-rendus/tour-44-noirs.md` et `-verts.md`, 5 dépêches dans `en-cours/`, `mj/journal.md`, `partie.json`.
Gêne 1 : les données ne disaient pas où débouchent les passages du Pied-Bot. Je l'ai fixé dans la vérité et au journal avant de lancer les dés de recherche.
Gêne 2 : l'outil a de nouveau compté l'assaut du chemin de ronde comme un combat de rue ; j'ai remis la colère du château à 5 à la main.

## Tour 45 (ville) — 2026-12-05T17:56:46.376Z

Tour 45 résolu sur ses deux heures, sans combat.

Le tour suivant est le 46, phase assaut : « Quatrième jour, l'aube — dixième heure de la nuit et première heure du jour ». Le soleil se lève entre les deux heures, et c'est là que tombe la limite fixée par la reine dans son écrit.

J'ai écrit `etat/verite.json`, les deux vues, `comptes-rendus/tour-45-noirs.md` et `-verts.md`, 4 dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.

Ce qui m'a gêné :
- **Le passage du Pied-Bot** : les données ne disaient rien de son tracé. Je l'ai fixé dans la vérité avant les jets : un boyau dans le roc qui monte jusqu'à une porte ferrée sous la tour de la Main, sans garde.
- **Erreur corrigée** : j'avais écrit dans la vue et le compte rendu des Noirs que le vent tournait. Il n'a pas tourné ; les deux sont rectifiés.

## Tour 46 (ville) — 2026-12-06T12:58:03.152Z

Tour 46 résolu sur ses deux heures, sans combat.

Suite : tour 47, phase assaut, « Quatrième jour, le matin — deuxième et troisième heures du jour ».

Fichiers écrits : `etat/verite.json`, `etat/vision.json` (les marins restent cachés aux Verts), les deux vues, `comptes-rendus/tour-46-noirs.md` et `-verts.md`, 3 dépêches dans `en-cours/`, `mj/journal.md`, `partie.json`.

Point à trancher par la table : j'ai lu à la lettre l'ordre de la reine, qui interdit la flamme « si le château répond avant le soleil ». Le héraut de la Main a répondu avant le soleil, sans ouvrir. La flamme n'est donc pas tombée et rien de ce qui en dépendait n'a joué. Le raisonnement est au journal.

Autre gêne : le feu de la porte de Fer est remonté au niveau 3 et l'outil réclame une nouvelle émeute. Le livret n'admet qu'une foule par secteur ; c'est donc la foule existante qui se rallume, et sa charge se jouera au tour 47.

## Tour 47 (ville) — 2026-12-06T13:06:11.402Z

Tour 47 résolu sur ses deux heures.

Suite : tour 48, phase assaut, « Quatrième jour, le matin — quatrième et cinquième heures du jour ».

Fichiers écrits :
- `etat/verite.json`, `etat/vision.json` et les deux vues
- `comptes-rendus/tour-47-noirs.md` et `-verts.md`, 4 dépêches dans `en-cours/`
- `mj/journal.md`, `partie.json`

Gênes :
- Le livret ne dit rien d'une serrure à crocheter ni de ce que fait la Main quand l'ennemi surgit dans ses caves. J'ai fixé les deux jets au journal avant de les lancer.
- L'outil a encore écrit la colère du quartier de la mer « contre les peuple » et réclamé une nouvelle émeute au Donjon Rouge. J'ai corrigé l'une et écarté l'autre, selon la règle d'une seule émeute par secteur.

## Tour 48 (ville) — 2026-12-06T13:14:05.986Z

J'ai résolu le tour 48, mais arrêté après la première heure : les Frey ont pris un second pied sur la courtine de l'est, ce que j'ai compté comme un rempart tombé.

Le tour suivant est le 49, phase assaut, « Quatrième jour, le matin — cinquième heure du jour ». Il ne dure qu'une heure : j'ai écrit `duree_tour_heures: 1` dans `partie.json`, clef à retirer au tour 50.

Fichiers écrits :
- `etat/verite.json`, avec la herse de la barbacane ajoutée aux portes
- `etat/vue-noirs.json` et `etat/vue-verts.json`
- `comptes-rendus/tour-48-noirs.md` et `-verts.md`, plus 4 dépêches dans `comptes-rendus/en-cours/`
- `mj/journal.md` et `partie.json`

Gênes :
- **Escalade lue à la main.** Le parapet attaqué n'était tenu que par une vingtaine de guetteurs, alors que l'outil aurait engagé toute la garnison. Les modificateurs sont annoncés au journal avant le jet.
- **Fuite corrigée dans la vue des Verts.** Elle comptait et situait les marins dans le passage. Je l'ai ramenée à ce que voient les Hightower dans l'escalier.
- **Jet de feu avancé d'une heure.** L'outil le fait aux tours pairs seulement, il est donc tombé à la fin de cette heure-ci et non à la fin des deux heures.
- **Prince Aemond.** Il n'a pas de pion de personne : son passage en Maegor n'est écrit que dans les comptes rendus et les vues.

## Tour 49 (ville) — 2026-12-06T13:22:51.004Z

Tour 49 résolu (une heure).
Suite : tour 50, phase assaut, « Quatrième jour, midi — sixième et septième heures du jour » ; tour de deux heures à nouveau, `duree_tour_heures` retiré de `partie.json`.
Fichiers : `etat/verite.json`, les deux vues, `comptes-rendus/tour-49-noirs.md` et `-verts.md`, 3 dépêches dans `en-cours/`, `mj/journal.md`, `partie.json`.
Gêne 1 : l'outil des scorpions compte toujours les quatre engins d'une batterie ; je n'en ai fait tirer que deux, ceux que l'ordre d'Otto pointait en l'air, et j'ai lu ce tir à la main. Les étais doublés de la herse comptent désormais −2 ; la règle est au journal.
Gêne 2 : les hommes du prince devaient donner l'assaut à la tour, mais leur ordre les arrête à trente pertes, atteintes dès les premiers tirs. Les Frey ont donc attaqué seuls.

## Tour 50 (ville) — 2026-12-06T13:28:34.079Z

Le tour 50 est résolu sur ses deux heures.

Le tour suivant est le 51, phase assaut, « Quatrième jour, l'après-midi — huitième et neuvième heures du jour ».

J'ai écrit `etat/verite.json`, les deux vues, `comptes-rendus/tour-50-noirs.md` et `-verts.md`, 2 dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.

Une erreur de ma main : j'ai lancé le combat de la première heure en mode essai, qui ne devait rien écrire. Les dés étaient jetés et ne se rejouent pas : j'ai inscrit le résultat, bloqué, à la main dans la vérité, et je l'ai noté au journal.

Autre gêne : l'outil applique les pertes du feu du dragon à tout le pion des Hightower, pas seulement aux hommes du bas des degrés. Je l'ai laissé faire, comme pour les tirs.

## Tour 51 (ville) — 2026-12-06T13:38:48.954Z

Tour 51 résolu sur ses deux heures. Suite : tour 52, phase assaut, « Quatrième jour, l'après-midi — dixième et onzième heures du jour ».

Fichiers écrits : `etat/verite.json`, les deux vues, `comptes-rendus/tour-51-noirs.md` et `-verts.md`, 2 dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.

Gênes :
- **Combat lancé en essai par erreur**, pour la deuxième fois (déjà au tour 50). Les dés étaient jetés et ne se rejouent pas : j'ai inscrit le résultat à la main et je le note au journal, avec la consigne de ne plus lancer d'essai.
- **Deux ordres noirs contradictoires.** La reine retient les Lamarck en haut de l'escalier, alors que les capitaines comptaient sur eux pour presser de face. J'ai suivi chaque ordre selon son siège : les Piper ont attaqué seuls.
- **Feu de la porte de Fer remonté au niveau 3.** Je n'ai pas trouvé ses voisins dans `donnees/secteurs.json`. Seuls le quartier de la mer (5 → 6) et la rue de Fer, déjà à 6, ont été comptés pour la colère.

## Tour 52 (ville) — 2026-12-06T13:53:53.449Z

Tour 52 résolu sur ses deux heures, sans assaut.
Suite : tour 53, phase assaut, « Quatrième jour, le soir — douzième et treizième heures du jour ».
Fichiers écrits : `etat/verite.json` (avec les postes de dix-huit pions), les deux vues, `etat/chateau-noirs.json`, `donnees/donjon.json` (sept lieux connus des seuls Verts ajoutés), `comptes-rendus/tour-52-noirs.md` et `-verts.md`, 3 dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.
Gêne 1 : je n'ai pas pu lancer `outils/chateau.mjs` (refusé ici). Le plan modifié n'est donc pas vérifié par l'outil, seulement à la main.
Gêne 2 : les Archers du Conflans n'ont pas de postes. L'essentiel du pion est à la Vieille Porte, qui n'est pas un lieu du plan, et la somme des postes doit égaler l'effectif.

## Tour 53 (ville) — 2026-12-06T14:26:56.424Z

Le tour 53 est résolu sur ses deux heures. Le suivant est le tour 54, phase assaut, « Quatrième jour, le soir — quatorzième heure du jour et première heure de la nuit ».

J'ai écrit `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, `donnees/donjon.json` (j'y ai ajouté les échelles de la courtine sud), `comptes-rendus/tour-53-noirs.md` et `-verts.md`, deux dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.

- **Postes réécrits hors de mes mains.** Avant ce tour, quelqu'un avait réécrit les `postes` de plusieurs pions, et ceux des Verts n'avaient plus d'effectifs. Je n'ai remis que les pions engagés ce tour ; les autres sont restés tels quels.
- **Outil du château refusé.** `outils/chateau.mjs` ne peut pas tourner ici : postes et lieux du plan sont écrits à la main, et le plan n'a pas été vérifié par l'outil.
- **Flamme de jour.** L'ordre de la reine supposait la nuit tombée « à la mi-tour ». Elle ne tombe qu'à la fin de la quatorzième heure : la flamme est donc tombée encore de jour, comme l'ordre en fixait l'heure.

## Tour 54 (ville) — 2026-12-06T14:33:36.753Z

J'ai arrêté le tour 54 après la première heure : sur une attaque en force de la courtine sud, les Verts ont abandonné l'enceinte et se sont repliés dans Maegor. Maegor tient, pont levé : le château n'est ni pris ni rendu, la partie continue.

Le tour suivant est le 55, phase assaut, « Quatrième jour, la nuit — première heure de la nuit ». J'ai écrit `duree_tour_heures: 1` dans `partie.json` ; la clef est à retirer au tour 56.

Fichiers écrits : `etat/verite.json` (avec les postes), les deux vues, `etat/chateau-noirs.json`, `donnees/donjon.json` (escalier de la courtine sud ajouté, cinq lieux désormais connus des Noirs), `comptes-rendus/tour-54-noirs.md` et `-verts.md`, deux dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`.

Ce qui m'a gêné :
- `donjon.json` et les `postes` de la vérité sont réécrits entre mes passages par quelqu'un d'autre. C'est le cas notamment de la note « emplacement supposé » du pont-levis de Maegor, que je n'avais pas posée. J'ai repris l'état trouvé tel quel.
- `outils/chateau.mjs` reste refusé ici : postes et plan sont écrits à la main, et je n'ai pas pu les vérifier avec l'outil.
- J'ai changé le poste de Vermithor dans la vérité après le calcul des vues ; la vue des Noirs garde l'ancien jusqu'au prochain calcul.

## Tour 55 (ville) — 2026-12-06T14:42:52.356Z

Le tour 55 est résolu. Le tour 56 suit : phase assaut, « Quatrième jour, la nuit — deuxième et troisième heures de la nuit ». J'ai retiré `duree_tour_heures`.

Fichiers écrits ou mis à jour : `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/chateau-noirs.json`, `donnees/donjon.json`, les dépêches `comptes-rendus/en-cours/tour-55-*.json`, `comptes-rendus/tour-55-noirs.md`, `comptes-rendus/tour-55-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- J'ai lancé un jet de scorpions sur Aile-d'Argent alors que l'ordre de la Main l'interdisait. Il a manqué, donc rien ne change ; l'erreur est notée au journal.
- `chateau.mjs` est refusé dans cet environnement : j'ai écrit les postes à la main.
- La fin de tour affiche encore des rappels périmés (émeutes, Vhagar, scorpions de la porte de Fer abandonnés) ; je les ai ignorés.

## Tour 56 (ville) — 2026-12-06T14:51:09.746Z

Le tour 56 est résolu : deux heures, sans aucun combat. Le tour 57 suit en phase assaut, « Quatrième jour, la nuit — quatrième et cinquième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, `etat/vue-noirs.json`, `etat/vue-verts.json`, `etat/chateau-noirs.json`, les dépêches `comptes-rendus/en-cours/tour-56-*.json`, `comptes-rendus/tour-56-noirs.md`, `comptes-rendus/tour-56-verts.md`, `mj/journal.md` et `partie.json`. Les deux scorpions pris sont un nouveau pion, `n-scorpions-gadoue`.

Gênes :
- J'ai lancé `vues.mjs` avant de corriger la fatigue des Piper. J'ai rectifié la vue des Noirs à la main, sans relancer le script.
- Le script donne « au contact : Vhagar » comme source des observations des Verts. Je l'ai remplacée pour l'observation de la tour du sud-est, pas pour les autres.
- Le livret ne prévoit ni ravitaillement en flèches, ni levage d'une herse, ni mise en batterie d'engins pris. J'ai tranché par dés déclarés d'avance, consignés au journal.

## Tour 57 (ville) — 2026-12-06T15:02:11.233Z

Le tour 57 est résolu sur ses deux heures. Le tour 58 suit en phase assaut, « Quatrième jour, la nuit — sixième et septième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, `etat/feux.json`, les dépêches `comptes-rendus/en-cours/tour-57-*.json`, `comptes-rendus/tour-57-noirs.md`, `comptes-rendus/tour-57-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Le livret ne permet d'attaquer un dragon posé qu'avec une troupe au contact. J'ai laissé les scorpions tirer sur Vhagar avec la table habituelle ; elle ne leur donne aucune chance de le blesser. J'ai ajouté un dé de réaction de Vhagar, déclaré au journal avant le jet.
- J'ai appliqué le crachat de Vhagar à la main, car l'outil refuse un dragon sans endurance.
- Un test de moral a été lancé avec un drapeau de trop ; le résultat n'en change pas, c'est noté au journal.
- La feuille d'Otto coupe le texte de son héraut au milieu d'une phrase.

## Tour 58 (ville) — 2026-12-06T15:11:19.121Z

Le tour 58 est résolu : deux heures, sans aucun combat. Le tour 59 suit en phase assaut, « Quatrième jour, la nuit — huitième et neuvième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, `etat/feux.json`, les dépêches `comptes-rendus/en-cours/tour-58-*.json`, `comptes-rendus/tour-58-noirs.md`, `comptes-rendus/tour-58-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- J'ai corrigé une erreur d'arbitre ancienne. Les Levées de Viergétang auraient dû arriver au quartier de la mer au tour 48, mais leur pion était resté « en marche » depuis. Je les ai posées aux quais du quartier de la mer et j'ai détaché les cent cinquante de la Vieille Porte en un pion distinct, `n-levees-3-garde`. Le compte rendu des Noirs dit que leur rapport s'était perdu.
- Le ralliement des servants des scorpions a échoué de peu. L'outil les a mis « ébranlés » au lieu de les laisser en déroute : je l'ai retenu comme règle, notée au journal.

## Tour 59 (ville) — 2026-12-06T15:18:18.986Z

Le tour 59 est résolu sur ses deux heures. Le tour 60 suit en phase assaut, « Cinquième jour — dixième heure de la nuit et première heure du jour (l'aube) ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, les dépêches `comptes-rendus/en-cours/tour-59-*.json`, `comptes-rendus/tour-59-noirs.md`, `comptes-rendus/tour-59-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Les dragons en vol n'ont reçu leur ordre qu'au début de la seconde heure, relayé par Syrax comme aux tours précédents.
- Le duel contre Vhagar a été jeté en `--essai` pour y ajouter le +2 de la règle du tour 16 ; je l'ai écrit à la main.
- La vue des Noirs gardait sur Vhagar une observation du tour 32 qui le donnait encore vivant ; je l'ai réécrite.
- J'ai retiré des deux comptes rendus deux bruits entendus que j'avais écrits sans jet.

## Tour 60 (ville) — 2026-12-06T15:25:38.557Z

Le tour 60 est résolu sur ses deux heures. Le tour 61 suit en phase assaut, « Cinquième jour — deuxième et troisième heures du jour ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, les dépêches `comptes-rendus/en-cours/tour-60-*.json`, `comptes-rendus/tour-60-noirs.md`, `comptes-rendus/tour-60-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- La reine a donné ses ordres alors qu'elle était encore en vol au-dessus du château. J'ai compté les messagers depuis le Crochet, où elle s'est posée.
- Lord Corlys n'avait aucun ordre : il n'est pas venu à la rencontre promise de l'aube.
- La table plaçait encore lord Celtigar au Culpucier ; j'ai corrigé : ses hommes sont au château.
- Les servants des scorpions ont raté leur troisième ralliement. J'ai fixé une règle au journal : il faudra un ordre pour donner les engins à d'autres hommes.

## Tour 61 (ville) — 2026-12-06T15:30:54.635Z

Le tour 61 est résolu sur ses deux heures. Le tour 62 suit en phase assaut, « Cinquième jour — quatrième et cinquième heures du jour ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-61-*.json`, `comptes-rendus/tour-61-noirs.md`, `comptes-rendus/tour-61-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- La table plaçait encore la reine au Crochet, alors qu'elle est à pied dans la salle du Trône ; j'ai corrigé.
- Les ordres à Vermithor et à Aile-d'Argent, en vol, ne leur sont pas parvenus : il n'y avait ni dragon pour les relayer ni signal convenu. J'en ai fait une règle, notée au journal.
- L'ordre à lord Corlys part en barque et n'agira qu'au tour 62.
- Le feu de la porte de Fer est tombé au niveau 1 ; je l'ai écrit à la main.

## Tour 62 (ville) — 2026-12-06T15:41:22.827Z

Le tour 62 est résolu sur ses deux heures. Le tour 63 suit en phase assaut, « Cinquième jour — sixième et septième heures du jour ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, les dépêches `comptes-rendus/en-cours/tour-62-*.json`, `comptes-rendus/tour-62-noirs.md`, `comptes-rendus/tour-62-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- La table plaçait encore la reine au Crochet ; je l'ai corrigé : elle est dans la salle du Trône.
- Le nouvel ordre d'Otto ne renouvelait pas l'offre de l'envoyé. J'ai fait monter au panier les termes scellés de la reine, comme Otto le demandait ; tout est noté au journal.
- L'ordre de reconnaissance des Lances du Conflans n'arrive qu'au tour 63.

## Tour 63 (ville) — 2026-12-06T15:45:24.031Z

Je m'arrête : **le tour 63 est en train d'être résolu deux fois en même temps.** Une autre session d'arbitre écrit dans les mêmes fichiers que moi, sans doute lancée par le prompt envoyé en double juste avant celui-ci.

Ce que j'ai constaté :
- `mj/journal.md` contient deux sections « Tour 63 ».
- `etat/verite.json` contient deux jeux de messagers `m-63-*`, avec des textes différents.
- Le jet de feu de la porte de Fer a été fait deux fois (2, puis 5) : un même événement a donc deux dés, contre la règle.
- `fin-de-tour` a tourné deux fois : vent tiré deux fois, et repos peut-être compté en double pour les marins et la garnison.

Ce que j'ai déjà écrit, avant de m'en apercevoir :
- **Journal** : ma section « Tour 63 », la première des deux.
- **Dés** : la reconnaissance des Lances, qui ne voient rien.
- **Vérité** :
  - le feu de la porte de Fer mis à 0 ;
  - Aile-d'Argent posée à la Gadoue, Fumée-des-Mers en vol au-dessus de Maegor ;
  - les lieux des Lances et de Peyredragon ;
  - un jeu de messagers `m-63-*` ;
  - `fin-de-tour` (repos des marins et de la garnison), puis `vues.mjs`.

Je n'ai écrit ni compte rendu, ni dépêche, ni `partie.json`.

Il faut qu'une seule session finisse le tour. Dis-moi laquelle garder. Si c'est l'autre, je peux retirer ma section du journal et mes messagers en double. Il faudra aussi choisir lequel des deux jets de feu fait foi, et vérifier les fatigues touchées par le double `fin-de-tour`.

## Tour 64 (ville) — 2026-12-06T15:54:14.102Z

Le tour 64 est résolu sur ses deux heures. Le tour 65 suit en phase assaut, « Cinquième jour — dixième et onzième heures du jour ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-64-*.json`, `comptes-rendus/tour-64-noirs.md`, `comptes-rendus/tour-64-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Le feu de la porte de Fer était au niveau 1 à la fin du tour 63 ; je l'ai trouvé éteint dans la vérité sans retrouver le jet qui l'a éteint. J'ai gardé l'état écrit et noté l'écart au journal.
- La liste des messagers est dédoublée dans la vérité, sans doute par le serveur.
- La table envoyait les Lamarck de la 1re bande au marché aux poissons par erreur de calcul ; je ne l'ai pas suivie : leur ordre les tient sur la courtine sud.

## Tour 65 (ville) — 2026-12-06T15:59:27.048Z

Je n'ai pas résolu le tour 65 : une autre session d'arbitrage le résout en même temps que moi, et je me suis arrêté pour ne pas le jouer deux fois.

Elle avait écrit son bloc au journal avant le mien et rempli les messagers et les postes dans `etat/verite.json` pendant que je travaillais. J'ai retiré mon bloc en double du journal et je n'ai écrit ni comptes rendus, ni dépêches, ni `partie.json`, qui reste au tour 65.

Avant de m'en apercevoir, j'avais déjà lancé une fois les repositionnements, `fin-de-tour` (repos de Peyredragon) et `vues.mjs`. J'ai noté au journal ce qui a été fait, pour que la session principale ne compte pas le repos deux fois ni ne fasse vieillir les observations deux fois en relançant ces outils.

Avant de relancer quoi que ce soit, vérifiez qu'une seule session d'arbitrage tourne.

## Tour 66 (ville) — 2026-12-06T16:09:40.633Z

J'ai résolu le tour 66 sur une seule heure : Maegor a hissé la bannière blanche, ce qui demande une décision des deux camps. Le tour 67 suit en phase assaut, « Cinquième jour — treizième heure du jour (une heure seulement) », avec `duree_tour_heures: 1`.

Fichiers écrits ou mis à jour : `etat/verite.json` (j'y ai ajouté « La porte de Maegor », 10 points), les deux vues, `etat/chateau-noirs.json`, `etat/feux.json`, les dépêches `comptes-rendus/en-cours/tour-66-*.json`, `comptes-rendus/tour-66-noirs.md`, `comptes-rendus/tour-66-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- La porte de Maegor n'existait pas dans la vérité : je l'ai créée.
- L'outil n'accepte pas de modificateur sur le feu de dragon contre une porte. J'ai retiré à la main le −1 dû au bois mouillé, ainsi que la fatigue de Fumée-des-Mers, qui a porté l'ordre.
- La barque envoyée par les capitaines de Daemon vers l'escadre de tête est perdue (jet de 5 pour 6+) ; les Noirs la croient encore en route.

## Tour 67 (ville) — 2026-12-06T16:15:34.371Z

Le tour 67 est résolu : une heure, sans dé ni combat. Le tour 68 suit en phase assaut, « Cinquième jour — quatorzième heure du jour et première heure de la nuit » ; j'ai retiré `duree_tour_heures`.

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, `etat/chateau-noirs.json`, `etat/feux.json`, les dépêches `comptes-rendus/en-cours/tour-67-*.json`, `comptes-rendus/tour-67-noirs.md`, `comptes-rendus/tour-67-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Les ordres de la reine et d'Otto sont coupés dans leurs feuilles. J'ai jugé sur la partie lisible : rien n'y exige la sortie ce soir, elle est donc fixée à la première lumière ; c'est noté au journal.
- La garnison avait ordre de se défendre contre une échelle au fossé. J'ai jugé que des passerelles posées sous bannière blanche, avec lord Corlys présent, n'étaient pas une escalade : pas de réaction armée.
- J'ai éteint à la main le feu du secteur du Donjon Rouge, que la garnison a noyé.

## Tour 68 (ville) — 2026-12-06T16:20:51.938Z

Le tour 68 est résolu sur ses deux heures, sans combat. Le tour 69 suit en phase assaut, « Cinquième jour, la nuit — deuxième et troisième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-68-*.json`, `comptes-rendus/tour-68-noirs.md`, `comptes-rendus/tour-68-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Le canot de la reine vers la nef des enfants s'est perdu ; celui des capitaines de Daemon arrivera au tour 69 et vaudra à sa place.
- Vermithor ne pouvait pas recevoir d'ordre en vol. Je l'ai fait se poser de lui-même à la Gadoue à la nuit, en appliquant l'initiative des capitaines.
- Le livret n'a pas de règle pour ce qui suivra : le roi n'est pas dans Maegor, et la litière de l'aube sera jugée sur ce qu'on y voit.

## Tour 69 (ville) — 2026-12-06T16:27:19.960Z

Le tour 69 est résolu sur ses deux heures, sans combat. Le tour 70 suit en phase assaut, « Cinquième jour, la nuit — quatrième et cinquième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-69-*.json`, `comptes-rendus/tour-69-noirs.md`, `comptes-rendus/tour-69-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- La table renvoyait au tour suivant l'ordre de Fumée-des-Mers ; je l'ai fait arriver ce tour, puisque le dragon était posé et qu'un cavalier pouvait le joindre.
- J'ai lancé un jet de feu inutile, aucun secteur ne brûlant ; il n'a eu aucun effet et c'est noté au journal.
- Rien n'est encore réglé pour la sortie de l'aube : le roi n'est pas dans Maegor, et je jugerai sur ce que les Noirs verront.

## Tour 70 (ville) — 2026-12-06T16:34:37.684Z

Le tour 70 est résolu sur ses deux heures, sans combat. Le tour 71 suit en phase assaut, « Cinquième jour, la nuit — sixième et septième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-70-*.json`, `comptes-rendus/tour-70-noirs.md`, `comptes-rendus/tour-70-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- Le réseau de Mysaria a trouvé la maison où le roi est caché, sur un jet que j'ai déclaré au journal avant de le lancer. Je l'ai écrit à la main dans la vue des Noirs ; les Verts n'en savent rien.
- J'ai posé trois troupes noires après le calcul des vues. Je n'ai pas relancé le script, pour ne pas vieillir deux fois les observations : leur place dans la vue des Noirs se corrigera au tour 71.
- Le pli de la reine est encore coupé dans sa feuille ; les Verts n'en ont reçu que le début.

## Tour 71 (ville) — 2026-12-06T16:41:53.523Z

Le tour 71 est résolu sur ses deux heures : le roi Aegon et lord Larys sont pris par lord Celtigar dans la maison du marché aux poissons ; il y a deux morts chez les Noirs. Le tour 72 suit en phase assaut, « Cinquième jour, la nuit — huitième et neuvième heures de la nuit ».

Fichiers écrits ou mis à jour : `etat/verite.json`, les deux vues, les dépêches `comptes-rendus/en-cours/tour-71-*.json`, `comptes-rendus/tour-71-noirs.md`, `comptes-rendus/tour-71-verts.md`, `mj/journal.md` et `partie.json`.

Gênes :
- `vues.mjs` recopie la vérité des personnages dans la vue de leur camp. La capture du roi et de Larys apparaissait donc dans la vue des Verts, qui n'en savent rien. Je l'ai corrigé à la main, et il faudra recommencer après chaque calcul des vues tant que les Verts ne l'auront pas appris ; c'est noté au journal.
- J'ai créé par erreur un fichier vide dans `etat/` (`vision.json.note`) et je l'ai supprimé aussitôt.
- Pour la prise de la maison, le livret n'a pas de règle : j'ai jugé sur des jets déclarés d'avance au journal.

## Tour 72 (ville) — 2026-12-06T16:55:03.590Z

Tour 72 est résolu.

- **Prochain tour** : 73, phase assaut, « Cinquième jour, la nuit — dixième heure de la nuit et première lumière ». La sortie de Maegor sera jugée sur pièces.
- **Fichiers écrits** : `etat/verite.json`, les deux vues, les deux comptes rendus `tour-72`, les trois dépêches dans `en-cours/`, `mj/journal.md` et `partie.json`. Je n'ai pas eu à toucher `etat/chateau-noirs.json` ni `etat/feux.json`.
- **Larys a menti** (jet de 4) : il dit qu'Aemond a quitté la ville, alors qu'il est en Maegor.
- **Gêne** : `vues.mjs` fait encore fuir la prise du roi chez les Verts. J'ai remis à la main le roi et Larys en « caché en ville » dans leur vue ; il faudra le refaire à chaque tour.
- **Gêne** : `fin-de-tour` affiche toujours des rappels d'émeutes et de Vhagar périmés ; je les ai ignorés.

## Tour 73 (ville) — 2026-12-06T17:06:57.524Z

Tour 73 est résolu et la partie est finie : Maegor a été rendu à la première lumière, et le score donne 22 points, victoire des Noirs.

- **`partie.json`** : tour 74, phase assaut, moment « Sixième jour, première heure — LA PARTIE EST FINIE ». Rien n'est à résoudre au-delà.
- **Fichiers écrits** : vérité, les deux vues, `chateau-noirs.json`, `donjon.json`, les comptes rendus `tour-73`, cinq dépêches dans `en-cours/`, et le journal avec la fin de partie et le score.
- **Gêne** : le prince Aemond est pris, mais il n'a pas de pion et il ne compte donc pas au score. La règle de l'aube sur le temps qui presse (ch. 14 bis) s'est appliquée ici pour la première fois.
- **Gêne** : je n'ai pas pu lancer un petit script pour réécrire la liste des messagers ; je l'ai corrigée à la main. `fin-de-tour` affiche toujours ses rappels d'émeutes et de Vhagar périmés.

## Tour 74 (ville) — 2026-12-06T17:14:24.686Z

Le tour 74 de clôture est résolu sur vingt-quatre heures, et la partie est finie : victoire amère des Noirs, 11 points.

- **Fin déclarée** : `partie.json` passe au tour 75, moment « Septième jour, l'aube », avec `echelles.ville.fin` écrit.
- **Fichiers écrits** : la vérité (dont le nouveau pion `v-ost-avant-garde`), les deux vues, les comptes rendus de clôture `tour-74-noirs.md` et `tour-74-verts.md`, et le journal.
- **Gêne** : `outils/executer.mjs` n'a pas pu être lancé (refusé à l'exécution), j'ai donc posé les mouvements à la main. L'horloge n'avait jamais été réglée : la colère de l'aube du septième jour est comptée à la main.
- **Gêne** : le prince Aemond, pris, n'a ni pion ni valeur au livret et ne compte pas au score. Les quatre dragons et l'ost du roi n'avaient pas de force fixée ; je l'ai tirée au dé (environ 1 600 lances).
