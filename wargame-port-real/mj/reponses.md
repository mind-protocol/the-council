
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
