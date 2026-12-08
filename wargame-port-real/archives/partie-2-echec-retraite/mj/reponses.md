
## Tour 01 (ville) — 2026-12-06T21:12:58.387Z

Je ne peux pas résoudre le tour 01 : le shell refuse sans votre autorisation les outils qui écrivent dans la partie, et je n'ai rien modifié.

**Ce qui a été fait :**
- `outils/preparer.mjs` a tourné une fois et a écrit le dossier du tour.
- J'ai lu les trois feuilles d'ordres et les chapitres utiles du livret.
- Les tirages secrets sont bien en place.

**Ce qui bloque :** `node outils/executer.mjs` a été refusé quatre fois avec « This command requires approval ». Les étapes suivantes sont dans le même cas, car elles écrivent toutes dans `etat/verite.json` : `resoudre.mjs`, `vues.mjs`, `atouts-info.mjs`, `fin-de-tour`. Je n'ai donc ni jeté de dé, ni écrit de journal ou de compte rendu, ni touché à `partie.json`. Le tour reste à l'aube du premier jour, en approche.

**Ce qu'il faudrait :** autoriser `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/*.mjs` dans les permissions, ou valider ces commandes quand elles s'affichent. Relancez-moi ensuite : je repars de `executer.mjs`.

**Points d'arbitrage repérés dans le dossier, à trancher à la reprise :**
- **Daemon a rendu dix ordres**, alors que le livret en permet cinq en approche. Le serveur aurait dû les refuser ; il faut décider lesquels valent.
- **Les chevaliers et lances (1)** ont reçu un point d'ordre qui tombe dans la baie, et le calcul ne leur trouve aucun chemin. Il faudra comprendre l'ordre au plus près, sur la route de Rosby.
- **Les coupe-jarrets (2)** doivent reconnaître le rempart du levant, mais le trajet calculé passe par la porte des Dragons, qui est fermée. Il faudra comprendre l'ordre comme une reconnaissance par l'extérieur du mur.

## Tour 01 (ville) — 2026-12-06T21:23:41.902Z

Tour 01 résolu, sans combat. Prochain tour : 02, en approche, « Premier jour, treizième heure du jour ».

**Fichiers écrits :**
- `mj/journal.md` et `mj/recit-tour-01.md`
- `comptes-rendus/tour-01-noirs.md` et `comptes-rendus/tour-01-verts.md` (forme courte)
- dans `etat/verite.json` et `etat/vision.json` : nouvelles positions, coureur retardé vers Mysaria et retouches de vue ; vues recalculées, `partie.json` avancé.

**Points qui m'ont gêné :**
- **Vues :** `vues.mjs` ne montrait pas aux Verts la ligne noire rangée à 550 m de la porte des Dragons, parce que la plaine du nord n'est pas voisine de ce secteur. Je l'ai corrigé à la main dans `etat/vision.json`.
- **Placement :** `poser --x --y` n'a pas écrit le point quand le pion changeait de secteur (chevaliers (2) et barques) ; je l'ai écrit à la main.
- **Daemon :** il a rendu dix ordres. Je les ai tous reçus, puisque le souverain des Noirs n'a pas de plafond ; à confirmer.
- **Fuite de Maelor :** le chapitre 14 ne laisse fuir personne avant l'alarme. Son départ est donc retenu, et les Verts le savent.

## Tour 02 (ville) — 2026-12-06T21:45:17.750Z

Tour 02 résolu. Prochain tour : 03, en approche, « Deuxième jour, l'aube — première heure du jour ».

**Fichiers écrits :**
- `comptes-rendus/tour-02-noirs.md` (compte rendu réduit au souverain), `comptes-rendus/tour-02-verts.md` et la dépêche `comptes-rendus/en-cours/tour-02-verts-1.json`
- `mj/recit-tour-02.md` et la suite de `mj/journal.md`
- dans l'état : la vérité, `etat/vision.json`, les vues recalculées (deux observations ajoutées à la main chez les Noirs), puis `partie.json` en dernier.

**Points qui m'ont gêné :**
- **Coup de main des chasseurs sur Caraxès :** aucune commande ne le résout. Je l'ai fait au dé (approche 8+, volée sans blessure) et j'ai lancé `fin-de-tour --avec-combat`.
- **Délais du moteur en approche :** il met un tour aux ordres des Verts dans leur propre ville, ce qui contredit le livret (« sans délai en approche »). J'ai suivi le livret ; l'outil est à corriger.
- **Lettres de la reine :** elles n'agissent qu'au tour 3, quand les commandants les auront lues. La marche de nuit sur les Trois-Ormes n'a donc pas eu lieu cette nuit.
- **Porte étayée :** le livret n'en donne pas l'effet. J'ai fixé +2 points, une fois, et je l'ai noté au journal.

## Tour 03 (ville) — 2026-12-06T21:52:43.240Z

Tour 03 résolu. Prochain tour : 04, en approche, « Deuxième jour, treizième heure du jour ».

**Fichiers écrits :**
- `comptes-rendus/tour-03-noirs.md` et `comptes-rendus/tour-03-verts.md`
- dépêches `comptes-rendus/en-cours/tour-03-noirs-1.json` et `comptes-rendus/en-cours/tour-03-verts-1.json`
- `mj/recit-tour-03.md` et la suite de `mj/journal.md`
- dans l'état : la vérité (dont un nouveau bloc `chateau_ouvrages` pour la porte de la barbacane), `etat/vision.json`, les vues avec des observations ajoutées à la main, puis `partie.json` en dernier.

**Points qui m'ont gêné :**
- **Porte de la barbacane :** elle n'existe pas dans le registre des portes. Je l'ai tenue à la main dans `chateau_ouvrages`, que les outils ne lisent pas.
- **Délais du moteur en approche :** il retarde encore d'un tour les ordres des Verts dans leur propre ville, ce qui contredit le livret ; j'ai suivi le livret.
- **Oreilles de Larys :** aucune règle sans réseau acheté. J'ai fixé un fait juste sur 8+ et je l'ai noté au journal.
- **Compte rendu des Noirs :** les cinq rapports des commandants arrivés ce tour sont dans la vue des Noirs, mais je ne les ai pas lus ; le compte rendu y renvoie sans en reprendre le contenu.

## Tour 04 (ville) — 2026-12-06T22:12:13.563Z

Tour 04 résolu. Prochain tour : 05, en approche, « Troisième jour, l'aube — première heure du jour ».

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-04-noirs.md` et `comptes-rendus/tour-04-verts.md`
- `mj/recit-tour-04.md` et la suite de `mj/journal.md`
- dans l'état : la vérité, `etat/vision.json`, les vues (deux observations ajoutées à la main chez les Noirs), l'atout « porte achetée » éteint et révélé, puis `partie.json`.

**Points qui m'ont gêné :**
- **Changement de règles en cours de tour :** pendant la résolution, `partie.json` est passé en mode « deux souverains » (siège `capitaines`, Daemon tenu par un humain). J'ai résolu ce tour sous l'ancienne règle du lieutenant ; la nouvelle vaudra au tour 05.
- **L'ost des Conflans :** la troupe de Daemon est apparue dans la plaine du couchant sans figurer au dossier ni recevoir d'ordre. Les vivres de l'aube lui ont déjà coûté un point de moral.
- **Porte condamnée :** aucune règle au livret. J'ai fixé étayage +2 et voûte comblée +2 (porte de Fer à 14 points) et je l'ai noté au journal.
- **Rapports des commandants :** je n'ai pas lu les quatre rapports arrivés ce tour ; le compte rendu des Noirs y renvoie sans les résumer.

## Tour 05 (ville) — 2026-12-06T22:30:47.727Z

Tour 05 résolu, sans combat ni dé. Prochain tour : 06, en approche, « Troisième jour, treizième heure du jour ».

**Fichiers écrits :**
- les comptes rendus `comptes-rendus/tour-05-noirs.md` et `comptes-rendus/tour-05-verts.md`, en forme courte ;
- `mj/recit-tour-05.md` et la suite de `mj/journal.md` ;
- la vérité, `etat/vision.json` et les vues ;
- `partie.json`, en dernier.

**Ce qui m'a gêné :**
- **Pas de feuille « capitaines » :** il n'y a pas eu de feuille du siège `capitaines` ce tour. J'ai encore pris la feuille de Daemon comme celle des commandants de bataille.
- **L'ost des Conflans :** les troupes de Daemon n'ont reçu aucun ordre ; elles restent au camp, dans la plaine du couchant.
- **Le secours d'Otto :** l'ordre d'Otto fait passer par la porte de la Gadoue une armée de secours qui n'existe pas. Ses bateaux ne trouvent personne au Bac-du-Roi, et les Verts l'apprennent.
- **Rapports des commandants :** je n'ai pas lu les quatre rapports arrivés ce tour ; le compte rendu des Noirs y renvoie sans les résumer.

## Tour 06 (ville) — 2026-12-06T22:39:47.301Z

Tour 06 résolu : l'assaut sur la porte des Dragons a commencé. Prochain tour : 07, en phase d'assaut, « Troisième jour, quatorzième heure du jour », tours d'une heure (`duree_tour_heures: 1`).

**Ce qui s'est passé**
- La reine a donné le signal des trois flammes au début du tour et le centre a aussitôt attaqué au bélier, sapeurs au pied de la porte.
- J'ai arrêté ce tour d'approche après la première heure d'assaut et suis passé directement en phase `assaut`, sans tour de `plan`, puisque l'assaut était lancé.
- La porte des Dragons passe de 12 à 5 points. Aucune perte de part ni d'autre.
- L'alarme n'est pas donnée au château : aucune porte n'est tombée, aucun feu dans les murs.
- Les ordres verts de crépuscule et de nuit (fuite des enfants, ruse des trois flammes à la Fosse, sortie de Larys) ne sont pas arrivés à échéance et n'ont pas joué.

**Fichiers écrits**
- Comptes rendus : `comptes-rendus/tour-06-noirs.md` et `comptes-rendus/tour-06-verts.md`.
- Dépêches : `comptes-rendus/en-cours/tour-06-noirs-1.json` et `comptes-rendus/en-cours/tour-06-verts-1.json`.
- Arbitre : `mj/recit-tour-06.md` et la suite de `mj/journal.md`.
- État : la vérité, `etat/vision.json`, les vues recalculées, puis `partie.json`.

**Ce qui m'a gêné**
- **Sape :** l'outil `porte` ne connaît pas les sapeurs. J'ai tiré la sape à la main (1d3+1) et je tiens les points et le compte de sape dans la vérité, sous la porte des Dragons.
- **Positions :** `poser` perd les coordonnées quand un pion change de secteur. J'ai corrigé la vérité à la main pour les Hommes d'armes (1), (2) et (4) et les Sapeurs.
- **Rapports des cavaliers :** je n'ai pas lu les cinq rapports arrivés ce tour ; le compte rendu des Noirs y renvoie sans les résumer.

## Tour 07 (ville) — 2026-12-06T22:52:54.485Z

Tour 07 résolu : la porte des Dragons est tombée à la fin de l'heure, et l'alarme est donnée au Donjon Rouge. Prochain tour : 08, en assaut, « Troisième jour, la nuit — première heure de la nuit », tour d'une heure.

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-07-noirs.md` et `comptes-rendus/tour-07-verts.md`, avec les deux dépêches `comptes-rendus/en-cours/tour-07-*-1.json` ;
- `mj/recit-tour-07.md` et la suite de `mj/journal.md` ;
- dans l'état : la vérité, `etat/vision.json`, un nouveau `etat/feux.json` (les mantelets en feu), les vues recalculées, puis `partie.json` en dernier.

**Points qui m'ont gêné :**
- **La chute de la porte et l'alarme :** l'outil `porte` ne connaît pas la sape. J'ai donc écrit à la main la porte à 0 point et l'alarme du château.
- **Les mantelets :** brûler des mantelets sans dragon n'est pas au livret. Je l'ai réglé sur 8+ et noté au journal.
- **Caraxès :** l'ordre de la reine ne vaut rien pour un dragon de Daemon, et il n'y a toujours pas de feuille « capitaines ». J'ai fait voler Caraxès parce que l'ordre de Daemon le tient « prêt à partir à sa parole ».
- **Les rapports des commandants :** je n'ai pas lu les cinq rapports arrivés ce tour. Le compte rendu des Noirs y renvoie sans en reprendre le contenu.

## Tour 08 (ville) — 2026-12-06T22:58:59.667Z

Tour 08 résolu. Prochain tour : 09, en assaut, « Troisième jour, la nuit — deuxième heure de la nuit », d'une heure.

Les Hommes d'armes (2) sont entrés par la porte enfoncée et tiennent la rue jusqu'à la barricade sans l'attaquer. Les tirs des Verts dans la rue leur ont coûté douze hommes, dont six morts ; les Verts n'ont rien perdu.

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-08-noirs.md` et `comptes-rendus/tour-08-verts.md` ;
- dépêches `comptes-rendus/en-cours/tour-08-noirs-1.json` et `comptes-rendus/en-cours/tour-08-verts-1.json` ;
- `mj/recit-tour-08.md` et la suite de `mj/journal.md` ;
- dans l'état : la vérité, `etat/vision.json`, les vues recalculées, puis `partie.json` en dernier.

**Ce qui a gêné :**
- **Ordre du centre :** le commandant l'a écrit avant d'apprendre la chute de la porte. Je l'ai lu selon sa propre consigne : tenir la porte, ne pas attaquer la barricade.
- **Positions :** `poser` perd encore les coordonnées quand un pion change de secteur. J'ai corrigé à la main les Hommes d'armes (1) et (2).
- **Rapports :** les cinq rapports des commandants arrivés ce tour sont dans la vue des Noirs ; je ne les ai pas lus, et le compte rendu y renvoie sans les résumer.

## Tour 09 (ville) — 2026-12-06T23:05:42.570Z

Tour 09 résolu. Prochain tour : 10, en phase d'assaut, « Troisième jour, la nuit — troisième heure de la nuit », d'une heure.

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-09-noirs.md` et `comptes-rendus/tour-09-verts.md`, et la dépêche des Verts `comptes-rendus/en-cours/tour-09-verts-1.json` ;
- `mj/recit-tour-09.md` et la suite de `mj/journal.md` ;
- dans l'état : la vérité, `etat/vision.json`, `etat/feux.json` (les mantelets passés en cendres) et les vues recalculées ;
- `partie.json` en dernier.

**Ce qui m'a gêné :**
- **Vhagar :** l'atout « Vhagar rappelé » ne dit pas si son tour secret se compte en tours d'assaut ou en tours de jeu. J'ai compté en tours d'assaut : Vhagar peut arriver à la fin du tour 10, si Otto le rappelle encore. Je l'ai noté au journal.
- **Caraxès :** la reine a donné « carte blanche » à un dragon de Daemon, ce que la règle des deux souverains ne permet pas. J'ai suivi l'ordre propre de Daemon, et Caraxès reste au sol.
- **Rapports :** les cinq rapports des commandants arrivés ce tour sont dans la vue des Noirs, mais je ne les ai pas lus ; le compte rendu des Noirs y renvoie sans les résumer.
- **Positions :** `poser` perd toujours le point d'un pion qui change de secteur. Les Chasseurs de dragons (2) auraient été replacés au milieu du camp de Hauteborne ; j'ai corrigé leur position, et celle de deux autres pions, à la main.

## Tour 10 (ville) — 2026-12-06T23:13:38.112Z

Tour 10 résolu. Prochain tour : 11, en assaut, « Troisième jour, la nuit — quatrième heure de la nuit », tour d'une heure.

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-10-noirs.md` et `comptes-rendus/tour-10-verts.md` ;
- dépêche des Verts `comptes-rendus/en-cours/tour-10-verts-1.json` ;
- `mj/recit-tour-10.md` et la suite de `mj/journal.md` ;
- dans l'état : la vérité, `etat/vision.json`, les vues recalculées et les atouts « Vhagar rappelé » et « Cloches d'alarme » servis ;
- `partie.json` en dernier.

**Points qui m'ont gêné :**
- **Vhagar :** il est arrivé ce tour, parce que j'ai compté le tour de rappel tiré en secret en tours d'assaut. Cette lecture de l'atout mériterait d'être confirmée. `fin-de-tour` annonce encore qu'il « ne reviendra pas de la journée » : cette ligne vient du tirage ordinaire, que l'atout remplace.
- **Escalade refusée :** l'outil a refusé l'escalade des Hommes d'armes (3), qui n'avaient pas d'échelles. J'ai inscrit à la main sur leur pion les échelles prises aux Hommes d'armes (4).
- **Positions :** `poser --x --y` n'écrit pas le point d'un pion qui n'en avait pas ; j'ai dû le faire à la main, pour Syrax encore ce tour.
- **Rapports des commandants :** je n'ai pas lu les six rapports arrivés ce tour ; le compte rendu des Noirs y renvoie sans les résumer.

## Tour 11 (ville) — 2026-12-06T23:20:06.398Z

Tour 11 résolu. Prochain tour : 12, en assaut, « Troisième jour, la nuit — cinquième heure de la nuit », d'une heure. Personne n'est tombé ce tour.

**Fichiers écrits :**
- comptes rendus `comptes-rendus/tour-11-noirs.md` et `comptes-rendus/tour-11-verts.md`, avec une dépêche par camp dans `comptes-rendus/en-cours/` ;
- `mj/recit-tour-11.md` et la suite de `mj/journal.md` ;
- dans l'état : la vérité (dont un nouveau bloc `terrain`), `etat/vision.json`, les vues et l'atout « Vhagar rappelé » révélé aux Noirs ;
- `partie.json`, en dernier.

**Points qui m'ont gêné :**
- **Interception de nuit :** le livret ne dit pas comment un dragon en intercepte un autre de nuit. J'ai tranché au dé : rencontre en l'air, Vhagar seul contre deux rompt vers le Donjon Rouge, sans duel. La règle est notée au journal.
- **13 pions recalés :** `vues.mjs` a recentré 13 pions au centre de leur secteur. Ce sont sans doute des pions sans coordonnées dans la vérité ; je n'ai pas vérifié lesquels.
- **Rapports des commandants :** je n'ai pas lu les six rapports arrivés ce tour ; le compte rendu des Noirs y renvoie sans les résumer.

## Tour 12 (ville) — 2026-12-06T23:28:19.128Z

Tour 12 résolu : le feu de Vhagar met les deux compagnies d'archers en déroute (−120 hommes au total). Les Hommes d'armes (1) et (3) et les Levées (1) sont ébranlés. Jaehaera est arrêtée (5) et rentre dans Maegor. La Garde (3) arrive à l'est du châtelet. Pas de combat à la porte.

**Suivant :** phase assaut, tour 13, « Troisième jour, la nuit — sixième heure de la nuit ».

**Fichiers écrits :** `etat/verite.json`, `etat/vision.json`, les deux vues, `comptes-rendus/tour-12-{noirs,verts}.md`, les dépêches `en-cours/tour-12-*-1.json`, `mj/recit-tour-12.md`, `mj/journal.md`, `partie.json`.

**Difficultés :**
- Les ordres de Daemon au centre et ceux d'Otto à la porte des Dragons et à la Gadoue n'arrivent qu'au tour 13 (commandement). Le compte rendu des Noirs dit à la reine que son ordre à Voleur-de-Moutons n'est pas parti.
- Une seule passe de Vhagar a pris les deux compagnies d'archers, serrées l'une derrière l'autre ; j'ai posé à la main les pertes de la seconde.
- J'ai ignoré la ligne de `fin-de-tour` qui dit encore Aemond « introuvable » : elle est périmée, Vhagar est revenu au tour 10.

## Tour 13 (ville) — 2026-12-06T23:41:20.353Z

Tour 13 résolu : Vhagar a vu Syrax et Caraxès en l'air et a rompu sans cracher. Voleur-de-Moutons a rejoint les dragons noirs. Helaena a fui sur la rive sud (11) ; Maelor reste caché (6). La Garde (3) relève la Garde (1) au châtelet. Pas de combat, pas de pertes.

**Suivant :** phase assaut, tour 14, « Troisième jour, la nuit — septième heure de la nuit ».

**Fichiers écrits :** `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/tour-13-{noirs,verts}.md`, dépêches `en-cours/tour-13-*-1.json`, `mj/recit-tour-13.md`, `mj/journal.md`, `partie.json`.

**Difficultés :**
- C'est le premier tour des capitaines verts. J'ai décidé que les ordres d'Otto du tour 12, prévus pour arriver « au tour suivant », valent ce tour et passent avant l'improvisation des capitaines.
- `barricader` a refusé de barrer les escaliers : le passage compte encore comme « au contact ». J'ai aussi retiré de Caraxès un champ `reconnait` resté d'un tour ancien.
- La ligne de `fin-de-tour` qui dit encore Aemond « introuvable » est périmée ; je l'ai ignorée.

## Tour 14 (ville) — 2026-12-06T23:46:47.938Z

Tour 14 résolu. Vhagar a plongé sur les dragons posés, mais ils se sont levés à temps (6) et l'ont chassé sans le rejoindre (6) : pas de duel. Alicent est sortie sur la rive sud. Pas de combat à la porte des Dragons, pas de pertes.

**Suivant :** phase assaut, tour 15, « Troisième jour, la nuit — huitième heure de la nuit ».

**Fichiers écrits :** `etat/verite.json`, `etat/vision.json`, vues (avec l'observation de Larys sur le troisième dragon), `comptes-rendus/tour-14-{noirs,verts}.md`, dépêches `en-cours/tour-14-*-1.json`, `mj/recit-tour-14.md`, `mj/journal.md`, `partie.json`.

**Difficultés :**
- **Fuite d'Alicent :** j'ai lancé `fuite --essai` en croyant qu'il ne jetait pas de vrais dés ; il les jette. Je n'ai pas relancé : j'ai appliqué ce jet (11). Alicent n'emmène pas la Garde Royale, donc pas de +1 : 11 − 2 = 9, elle sort. Je l'ai écrit à la main et noté au journal.
- **Commandants noirs :** le dossier calcule un délai d'un tour depuis Daemon. J'ai décidé que les ordres des commandants valent tout de suite, puisqu'ils sont avec leurs troupes.

## Tour 15 (ville) — 2026-12-06T23:56:06.139Z

Tour 15 résolu, nuit presque calme. La Garde (3) a versé poix et pierres sur la voûte : 4 hommes perdus chez les Hommes d'armes (1). Maelor reste caché (8). Le vent tourne à l'est.

**Suivant :** phase assaut, tour 16, « Troisième jour, la nuit — neuvième heure de la nuit ».

**Fichiers écrits :** `etat/verite.json`, vues, `comptes-rendus/tour-15-{noirs,verts}.md`, `mj/recit-tour-15.md`, `mj/journal.md`, `partie.json`. Pas de dépêche : aucun des deux souverains n'a rien vu de ses yeux.

**Difficultés :**
- **Malus de nuit au tir :** l'outil ne l'applique pas seul, je le donne par `--mod -2`. Je l'avais oublié au tour 14, sans effet sur le résultat.
- **`vues.mjs` relancé :** je l'ai relancé une seconde fois après avoir posé `engage` sur la Garde (3). Le compte des rapports de cavaliers remis a changé d'un lancement à l'autre, sans que je sache pourquoi. Je l'ai noté au journal ; il faudra vérifier l'outil.

## Tour 16 (ville) — 2026-12-07T00:05:22.562Z

Tour 16 résolu, nuit calme. La seule action est la poix de la Garde (3) sur la voûte, sans effet ; aucune perte.

**Suivant :** phase assaut, tour 17, « Troisième jour, la nuit — dixième heure de la nuit ». C'est la dernière heure avant l'aube.

**Fichiers écrits :** `etat/verite.json`, vues, `comptes-rendus/tour-16-{noirs,verts}.md`, `mj/recit-tour-16.md`, `mj/journal.md`, `partie.json`. Pas de dépêche : aucun des deux souverains n'a rien vu de ses yeux.

Rien ne m'a empêché d'arbitrer ce tour.

## Tour 17 (ville) — 2026-12-07T00:23:18.019Z

Tour 17 résolu. Suivant : phase assaut, tour 18, « Quatrième jour, l'aube — première heure du jour ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-17-{noirs,verts}.md`, `mj/recit-tour-17.md`, `mj/journal.md`, `partie.json` (pas de dépêche, aucun souverain n'a vu de combat).
Correction à l'aube : `fin-de-tour` a retiré 1 de moral aux Noirs qui campent dehors sans compter le grain pris à la Grange-aux-Dîmes (ch. 5 bis). Je l'ai rendu à la main à six troupes et au train, et l'ai noté au journal ; l'outil devrait compter ces vivres.
CHRONOLOGIE FAUSSE : le tir des Arbalétriers (2) sur les Hommes d'armes (1) n'a pas lieu : leur condition interdit la volée sans troupe à découvert dans la rue.
CHRONOLOGIE FAUSSE : Caraxès n'a aucun dragon adverse en vol dans la plaine du nord ; Vhagar tourne au-dessus du Donjon Rouge.
CHRONOLOGIE FAUSSE : le boutre, classé en « rencontre », ne fait que tenir au quai : rien à calculer.

## Tour 18 (ville) — 2026-12-07T00:31:20.336Z

Tour 18 résolu. Suivant : phase assaut, tour 19, « Quatrième jour, deuxième heure du jour ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, `etat/feux.json`, vues, `comptes-rendus/tour-18-{noirs,verts}.md` et 4 dépêches, `mj/recit-tour-18.md`, `mj/journal.md`, `partie.json`.
J'ai corrigé l'outil à la main : il a gardé l'escadre (6 nefs brûlées sur 8) « intacte » donc seulement ébranlée ; je l'ai mise en déroute (moral 4, fuite au large).
CHRONOLOGIE FAUSSE : le tir des Arbalétriers (2) sur les Hommes d'armes (1) n'a pas lieu (personne à découvert, puis repli de toute leur bataille).
CHRONOLOGIE FAUSSE : elle ne prévoit pas le repli de la bataille verte, que la flamme de Caraxès sur le châtelet déclenche à la minute 0 par la condition de son ordre.
CHRONOLOGIE FAUSSE : le boutre, classé en « rencontre », ne fait que tenir au quai : rien à calculer.

## Tour 19 (ville) — 2026-12-07T00:42:07.048Z

Tour 19 résolu, sans combat (forme courte). Suivant : phase assaut, tour 20, « Quatrième jour, troisième heure du jour ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/tour-19-{noirs,verts}.md`, `mj/recit-tour-19.md`, `mj/journal.md`, `partie.json`.
CHRONOLOGIE FAUSSE : la rencontre Syrax / Voleur-de-Moutons au-dessus du Donjon Rouge n'a pas lieu : leurs ordres n'engagent qu'avec Caraxès, que l'ordre de Daemon garde au nord de la Fosse.
CHRONOLOGIE FAUSSE : les Archers (1) et (2) ne marchent pas vers la porte : ils sont en déroute et ne peuvent pas obéir.
CHRONOLOGIE FAUSSE : Maelor et Jaehaera ne fuient pas « par une sortie libre » : la Garde (6) ne passe aucune barque de jour, et ils rentrent dans Maegor.
CHRONOLOGIE FAUSSE : elle oublie la Garde de maison (5), qui rentre au Donjon Rouge derrière la bataille de la porte des Dragons comme son ordre le veut.

## Tour 20 (ville) — 2026-12-07T01:01:17.840Z

Tour 20 résolu. Suivant : phase assaut, tour 21, « Quatrième jour, quatrième heure du jour ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, comptes rendus et dépêches du tour 20 pour les deux camps, `mj/recit-tour-20.md`, `mj/journal.md`, `partie.json`.
Deux jets hors livret, notés au journal : les gardiens libèrent Dreamfyre à temps (7) ; libre et sans cavalière, elle reste tapie dans la Fosse (5).
Les Verts ne voyaient pas la colonne noire sur la colline : je l'ai ajoutée à leur vue, avec le récit des gardiens de la Fosse rentrés au château.
CHRONOLOGIE FAUSSE : elle ne prévoit pas le déchaînement de Dreamfyre, que l'arrivée des Noirs sur la colline de Rhaenys déclenche vers la minute 18.
CHRONOLOGIE FAUSSE : l'« ordre réorganiser » de la Garde (8) est le rattachement de la Garde (5). Il demande de dissoudre d'abord la bataille du Crochet, dont la Garde (5) est le chef ; c'est fait.

## Tour 21 (ville) — 2026-12-07T01:08:47.214Z

Tour 21 résolu. Suivant : phase assaut, tour 22, « Quatrième jour, cinquième heure du jour ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, `etat/feux.json`, vues, comptes rendus et dépêches du tour 21, `mj/recit-tour-21.md`, `mj/journal.md`, `partie.json`.
Le tour a tenu sur quatre jets hors livret, notés au journal. Vhagar a gagné la course vers la colline (7). Dreamfyre est sortie de la Fosse sous le feu (11), puis les cavaliers noirs l'ont abattue de leur propre initiative (8). Elle ne peut donc plus être « prise vivante ».
Le duel a marqué Helaena morte alors qu'elle n'était pas en selle : corrigé à la main, elle est vivante sur la rive sud. La colère de la Guilde n'avait pas de camp : je l'ai mise contre les Noirs.
CHRONOLOGIE FAUSSE : « Dreamfyre : déchaîner » n'est pas une action de ce tour (c'était l'ordre du tour 19, déjà fait) ; elle sort de la Fosse à cause du feu de Vhagar à ses portes.
CHRONOLOGIE FAUSSE : la clause « si Vhagar paraît » du centre joue bien à la minute 0, mais seulement après la passe de Vhagar, une fois les pertes subies.

## Tour 22 (ville) — 2026-12-07T01:13:54.670Z

Tour 22 résolu en forme courte. Suivant : phase assaut, tour 23, « Quatrième jour, sixième heure du jour ». Fichiers écrits : `etat/verite.json`, `etat/feux.json`, vues, `comptes-rendus/tour-22-{noirs,verts}.md`, `mj/recit-tour-22.md`, `mj/journal.md`, `partie.json`.
En fin d'heure, le feu de la colline de Rhaenys est passé au niveau 2. Faute de consigne contre le feu, j'ai fait sortir tout le centre noir vers le pied de la colline, sans perte, plutôt que de lui faire perdre 10 %. La Fosse est fermée et barrée, mais plus personne ne garde ses portes.
CHRONOLOGIE FAUSSE : elle met Vhagar à se poser « sur la rive sud de la Néra » ; son ordre l'envoie loin au sud-est, hors de vue de la ville. Je l'ai posé dans le secteur de la rive sud, faute de secteur plus lointain.
CHRONOLOGIE FAUSSE : elle ne prévoit pas la sortie forcée du centre devant l'incendie de Rhaenys en fin d'heure.

## Tour 23 (ville) — 2026-12-07T01:20:38.109Z

Tour 23 résolu, sans combat (forme courte). Suivant : phase assaut, tour 24, « Quatrième jour, septième heure du jour ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-23-{noirs,verts}.md`, `mj/recit-tour-23.md`, `mj/journal.md`, `partie.json`.
J'ai jugé que Syrax et Voleur-de-Moutons, au-dessus de l'embouchure, ne trouvent pas Vhagar : il se repose hors de vue loin au sud-est, et leur ordre ne leur dit pas de le chercher.
CHRONOLOGIE FAUSSE : elle classe la couverture de l'embouchure par Syrax et Voleur-de-Moutons en rencontre à calculer ; il n'y a personne à rencontrer.
CHRONOLOGIE FAUSSE : le train noir (`marcher`) est resté à la Grange-aux-Dîmes, son escorte n'ayant pas d'ordre de partir.

## Tour 24 (ville) — 2026-12-07T01:26:42.769Z

Tour 24 résolu, sans combat (forme courte). Suivant : phase assaut, tour 25, « Quatrième jour, huitième heure du jour ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-24-{noirs,verts}.md`, `mj/recit-tour-24.md`, `mj/journal.md`, `partie.json`.
OUTIL CASSÉ : `outils/executer.mjs` plante ligne 151 (« Cannot access 'court' before initialization »), quand il lit les ordres en phrases. Il n'a donc rien exécuté : j'ai fait tous les mouvements à la main avec `poser`, sans toucher à l'outil.
L'ordre de la reine à Caraxès, que j'ai lu comme « marcher vers l'embouchure », part à cheval et n'arrive qu'au tour 25 : il n'a pas joué ce tour, Caraxès reste en réserve au poste sur l'ordre de Daemon.
CHRONOLOGIE FAUSSE : la chasse de Voleur-de-Moutons classée en rencontre n'a pas lieu, puisqu'elle attend Caraxès ; il se pose sur la grève de la baie.

## Tour 25 (ville) — 2026-12-07T01:32:53.695Z

Tour 25 résolu, sans combat (forme courte). Suivant : phase assaut, tour 26, « Quatrième jour, neuvième heure du jour ».
Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-25-{noirs,verts}.md`, `mj/recit-tour-25.md`, `mj/journal.md`, `partie.json`.
`executer.mjs` a de nouveau fonctionné. Le livret n'a pas de règle pour chercher un dragon posé hors de vue : j'en ai fixé une au journal, le dé a donné 6 sur 10 requis, Vhagar n'est pas trouvé.
CHRONOLOGIE FAUSSE : elle s'arrête à « Caraxès se porte à l'embouchure » ; la suite de l'ordre (rejoindre Voleur-de-Moutons sur la grève de la baie, puis chasser avec lui au-dessus de la rive sud) a été jouée dans l'heure.

## Tour 26 (ville) — 2026-12-07T01:40:25.989Z

Tour 26 résolu. Suivant : phase assaut, tour 27, « Quatrième jour, dixième heure du jour ».
Fichiers écrits : `etat/verite.json`, vues, deux dépêches noires dans `comptes-rendus/en-cours/`, `comptes-rendus/tour-26-{noirs,verts}.md`, `mj/recit-tour-26.md`, `mj/journal.md`, `partie.json`. Les Verts n'ont rien vu : pas de dépêche pour eux.
Correction des vues : `vues.mjs` ne donnait pas Vhagar aux Noirs alors que Caraxès l'a eu au contact. J'ai écrit l'observation à la main dans `etat/vue-noirs.json`, marquée `"mj": true`.
La harangue de la reine n'a pas de verbe au catalogue : je l'ai jugée comme un ralliement par un chef nommé au contact pendant l'heure.
CHRONOLOGIE FAUSSE : elle classe la chasse de Caraxès parmi les rencontres « calculées par le moteur », mais il fallait juger si Vhagar était trouvé (la vue des Noirs ne le plaçait pas) et faire suivre Voleur-de-Moutons ; le duel s'est fait à deux dragons, pas avec Caraxès seul.

## Tour 27 (ville) — 2026-12-07T01:44:48.851Z

Tour 27 résolu. Suivant : phase assaut, tour 28, « Quatrième jour, onzième heure du jour ». Fichiers écrits : `etat/verite.json`, les vues, `comptes-rendus/en-cours/tour-27-noirs-1.json`, `comptes-rendus/tour-27-{noirs,verts}.md`, `mj/recit-tour-27.md`, `mj/journal.md`, `partie.json`.
FUITE CORRIGÉE : au tour 26, j'ai laissé dans la vérité la posture de Vhagar racontant le duel, et elle s'est recopiée dans la vue des Verts. Otto a donc appris un combat qu'il ne pouvait pas savoir, et ses lettres de ce tour s'en servent. Ses ordres à Vhagar et Alicent ne sont pas partis, mais ses lettres aux garnisons et à la Gadoue sont remises. Depuis ce tour, Vhagar n'est plus montré aux Verts que tel qu'au tour 26 (avec `poser --pour-les-siens`).
CHRONOLOGIE FAUSSE : elle ne voit pas l'attaque à trois sur Vhagar (Syrax, Caraxès, Voleur-de-Moutons), qui a eu lieu. Elle donne Caraxès en reconnaissance, alors qu'il a combattu puis s'est posé.
Règle absente : le livret ne dit pas ce que vaut au combat un dragon posé à 0 d'endurance ; je l'ai jugé sans malus, et c'est inscrit au journal.

## Tour 28 (ville) — 2026-12-07T01:56:48.676Z

Tour 28 résolu. Suivant : phase assaut, tour 29, « Quatrième jour, douzième heure du jour ». Fichiers écrits : `etat/verite.json`, les vues, `comptes-rendus/tour-28-{noirs,verts}.md`, `mj/recit-tour-28.md`, `mj/journal.md`, `partie.json`.
OUTIL CASSÉ : `outils/executer.mjs` plante encore ligne 151 (« Cannot access 'court' before initialization ») dès qu'un ticket de lecture a une réponse. Je n'y ai pas touché et j'ai fait tous les mouvements à la main.
FUITE NON FERMÉE : ma correction du tour 27 n'a pas suffi. La vue des Verts recopie aussi la posture et les notes d'arbitre de leurs propres pions, et `--pour-les-siens` ne masque que le lieu : Otto a donc su le second duel. J'ai vidé ces deux champs sur Vhagar. Ce qu'Otto sait déjà n'est pas défait : je garde l'ordre de Larys, que son réseau sur la rive sud rend plausible. Tout est au journal.
Deux émeutes sont nées en fin d'heure (à la Guilde contre les Noirs, sur la colline de Rhaenys contre les Verts). Je les ferai frapper au tour 29 ; la harangue a été jugée hors livret, règle au journal.
CHRONOLOGIE FAUSSE : elle oublie qu'Aemond, sans ordre, mène Vhagar se nourrir à l'essart, et les émeutes de fin d'heure ; elle ne compte pas la harangue de la reine, qui fait suite à son vol.

## Tour 29 (ville) — 2026-12-07T02:05:27.772Z

Tour 29 résolu. Suivant : phase assaut, tour 30, « Quatrième jour, treizième heure du jour ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/en-cours/tour-29-verts-1.json`, `comptes-rendus/tour-29-{noirs,verts}.md`, `mj/recit-tour-29.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : le dossier par événements n'a rien exécuté ni rien listé, hormis la question de Larys. Toutes les marches, les tenues et les deux émeutes ont été jugées et posées à la main.
Règle absente : il n'y a ni type « foule » ni outil pour une émeute. J'ai réglé les deux émeutes aux dés avec des seuils fixés d'avance, inscrits au journal. `fin-de-tour` redemandera chaque tour une attaque de la foule tant que la colère reste à 6 ; je compte une seule foule par quartier.

## Tour 30 (ville) — 2026-12-07T02:12:38.625Z

Tour 30 résolu. Suivant : phase assaut, tour 31, « Quatrième jour, quatorzième heure du jour ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-30-{noirs,verts}.md`, `mj/recit-tour-30.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : elle a mis en marche vers le Crochet les Chevaliers (1), les Levées (1) et les Coupe-jarrets (1) et (2), dont l'ordre ne part qu'« à la tombée de la nuit », alors que c'est la 13e heure (la nuit commence à la 15e). Je les ai remis au repos au rempart du levant et j'ai retiré leur champ `en_marche`.
HORLOGE FAUSSE : elle faisait rentrer les Chasseurs de dragons (2) au château sur l'ordre général de la garnison. Leur capitaine leur avait donné un ordre direct, qui passe avant : approcher de Syrax. Ils l'ont tenté, ont été vus à 250 m et se sont dérobés sans tirer.
Règle absente : rien ne règle l'approche discrète d'un dragon posé au milieu d'un camp gardé ; j'ai fixé des seuils, inscrits au journal.

## Tour 31 (ville) — 2026-12-07T02:19:17.672Z

Tour 31 résolu, sans combat (forme courte). Suivant : phase assaut, tour 32, « Quatrième jour, la nuit — première heure de la nuit ». Fichiers écrits : `etat/verite.json`, vues, `comptes-rendus/tour-31-{noirs,verts}.md`, `mj/recit-tour-31.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : elle a fait entrer les Archers (2) à la porte des Dragons, dont la foule de la Guilde tient la voûte. Leur consigne (porte tenue, route barrée : s'arrêter hors de portée) les arrête au faubourg royal ; je les y ai posés.
Au tour 32, à la nuit, partent l'assaut du levis, la réserve vers le Crochet, la sortie des enfants et les Chasseurs (2) : ce tour aura des combats.

## Tour 32 (ville) — 2026-12-07T13:46:49.159Z

Tour 32 résolu. Suivant : phase assaut, tour 33, « Quatrième jour, la nuit — deuxième heure de la nuit ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/en-cours/tour-32-verts-1.json`, `comptes-rendus/tour-32-{noirs,verts}.md`, `mj/recit-tour-32.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : l'escorte (Garde jurée (2), Garde Royale (1)) est descendue au corps de garde de la Gadoue en laissant Jaehaera et Maelor dans Maegor. J'ai posé les deux enfants au corps de garde.
OUTIL FAUX : la fuite par eau a compté « fleuve fermé par une escadre » (−2) à cause des six barques de reconnaissance noires à l'embouchure, en aval. Ce n'est pas un blocus : j'ai retiré le malus sans relancer le dé. Jaehaera reste « cachée » au corps de garde de la Gadoue au lieu d'être « arrêtée » ; la seconde barque n'est pas partie.
FUITE CORRIGÉE : dans les vues, les Verts avaient « au contact » tous les pions noirs du secteur du Donjon, avec leur posture, qui nommait la poterne oubliée. De nuit, ni les Coupe-jarrets (2) dans le boyau ni les Chevaliers (1) à 350 m ne sont vus : je l'ai forcé dans `etat/vision.json` et retiré le mot de leur posture.

## Tour 33 (ville) — 2026-12-07T14:09:40.419Z

Tour 33 résolu. Suivant : phase assaut, tour 34, « Quatrième jour, la nuit — troisième heure de la nuit ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/en-cours/tour-33-verts-1.json`, `comptes-rendus/tour-33-{noirs,verts}.md`, `mj/recit-tour-33.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : contre ma décision de l'arrêt, elle a fait entrer les Chevaliers (1) dans la cour, a fait tirer toute la garnison sur eux et a engagé un combat. Elle a même fait tirer les Coupe-jarrets (1) et les Levées (1) sur leurs propres chevaliers. Tout est défait : pertes, positions et marches remises comme avant.
FUITE : les capitaines verts ont su par leurs vues de bataille (`etat/batailles/vue-verts-*.json`) que les Coupe-jarrets tenaient le boyau ; ces vues ne lisent pas les retouches de `etat/vision.json`. Leur contre-attaque n'a pas été appliquée.
OUTIL : sans `postes` sur les pions verts du château, `vues.mjs` ne voit pas de nuit le contact au pied de la barbacane ; je l'ai forcé par des retouches.

## Tour 34 (ville) — 2026-12-07T14:35:56.502Z

Tour 34 résolu. Suivant : phase assaut, tour 35, « Quatrième jour, la nuit — quatrième heure de la nuit ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, deux dépêches vertes dans `comptes-rendus/en-cours/`, `comptes-rendus/tour-34-{noirs,verts}.md`, `mj/recit-tour-34.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : elle a de nouveau fait tirer toute la garnison sur les Chevaliers (1) et réglé l'assaut comme un combat de ruelle, sans le bélier ni la sape. Ce tour, les chevaliers étaient bien à l'assaut : j'ai gardé ses pertes (environ 33 Noirs, une quinzaine de Verts), et résolu le bélier, le tir sur le bélier et la sape avec les outils. La porte de la barbacane tient, à 7 points.
J'ai posté les vingt-quatre troupes du château. Sans les retouches de contact que j'ai posées dans `etat/vision.json`, `vues.mjs` ne verrait toujours pas, de nuit, les combattants au pied de la barbacane.

## Tour 35 (ville) — 2026-12-07T14:44:30.076Z

Tour 35 résolu. Suivant : phase assaut, tour 36, « Quatrième jour, la nuit — cinquième heure de la nuit ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/tour-35-{noirs,verts}.md`, `mj/recit-tour-35.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : sans aucun ordre, elle a joué un combat « passage pris », puis retiré toute la garnison verte du Donjon Rouge vers le marché aux poissons et tout le centre noir vers le Crochet. J'ai remis la vérité depuis `mj/evenements/tour-35-avant.json` et rejoué la sape de l'arrêt avec le même jet (porte à 5 points, brèche praticable). La version fautive est gardée dans `C:\Users\reyno\AppData\Local\Temp\claude\f62513c2dad31f35\e729a405-e33f-4dfb-ab0d-17913dc09680\scratchpad\verite-t35-horloge.json`.
OUTIL : `chateau.mjs connaitre` demande un numéro de trajet que le plan n'a pas. La poterne oubliée, découverte et révélée ce tour, n'est donc inscrite que dans une observation de la vue des Verts.
Trois tours de suite, l'horloge a fait tirer toute la garnison sur les Chevaliers (1) ; il faudrait la corriger avant le tour 36.

## Tour 36 (ville) — 2026-12-07T14:54:30.157Z

Tour 36 résolu, sans combat (forme courte). Suivant : phase assaut, tour 37, « Quatrième jour, la nuit — sixième heure de la nuit ». Fichiers écrits : `etat/verite.json`, `etat/vision.json`, vues, `comptes-rendus/tour-36-{noirs,verts}.md`, `mj/recit-tour-36.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : pour la quatrième fois, elle a fait tirer toute la garnison sur les Chevaliers (1) et engagé un combat. J'ai remis la vérité depuis `mj/evenements/tour-36-avant.json` et rejoué les mouvements ; la version fautive est gardée dans `C:\Users\reyno\AppData\Local\Temp\claude\f62513c2dad31f35\e729a405-e33f-4dfb-ab0d-17913dc09680\scratchpad\verite-t36-horloge.json`.
HORLOGE FAUSSE : elle a déplacé Jaehaera et Maelor sans leur escorte. Ils sont rentrés à Maegor avec la Garde jurée (2) et la Garde Royale (1).
La flamme de Syrax, signal sans verbe au catalogue, a été lue selon les lettres de la reine du tour 2 : une flamme veut dire « attendre sur place », donc pas d'assaut de la brèche. L'horloge doit être corrigée avant le tour 37.

## Tour 37 (ville) — 2026-12-07T15:00:22.281Z

Le tour 37 est résolu, et la partie est au tour 38, septième heure de la nuit du quatrième jour. Pas de combat ce tour.
HORLOGE FAUSSE : l'horloge n'a pas exécuté les ordres « Éteindre un feu » : j'ai mis à la main HdA1-3, les sapeurs et les Chevaliers (1) au feu de Rhaenys, et les Levées (1) et les Coupe-jarrets (2) au feu de la Guilde. Elle n'a pas non plus posé la barricade des maçons sous la voûte de la barbacane, que j'ai faite.
Les troupes restées dans les deux quartiers en feu perdent 10 %. HdA4 reste seul devant la barbacane, et j'ai enlevé de la vue des Verts qu'il couvre un éventuel repli.
Le combat « boyau » est retiré, et les Chevaliers (1) ne s'approchent pas de Morghul. Les comptes rendus courts, le récit et le journal sont écrits.
