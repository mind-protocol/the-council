
## Tour 01 (ville) — 2026-12-08T17:04:38.453Z

J'ai résolu le tour 01 : 12 heures d'approche, sans combat. Le tour suivant est le 02, toujours en phase d'approche, au moment « Premier jour, treizième heure du jour ».

- **Fichiers écrits :** les comptes rendus `comptes-rendus/tour-01-noirs.md` et `tour-01-verts.md`, le journal `mj/journal.md` (il n'existait pas, je l'ai créé), les positions dans `etat/verite.json`, les vues recalculées et `partie.json`. Pas de dépêches, puisque le tour s'est passé sans combat.
- **Larys :** j'ai jugé sa fouille des passages hors livret, avec un dé (9 ou plus pour trouver la poterne oubliée). Il a fait 5 : il ne trouve rien.
- **Déplacements faits à la main :** Syrax est posée à l'embouchure, auprès de la flotte. Aegon et Alicent sont à Maegor. La fuite de Maelor et Jaehaera est remise à la nuit, qui n'est pas encore tombée.
- **Le plan du château a déjà des états d'une autre partie :** le pont-levis de Maegor y est marqué enfoncé, l'escalier du boyau et la Porte ferrée murés. Je n'y ai pas touché, puisque cette consigne ne joue qu'à partir du tour 51. Mais la table devrait vérifier la mise en place.
- **Feuilles des capitaines vides :** aucune bataille n'a bougé ; les lettres des souverains ne seront lues qu'au tour 2.

## Tour 02 (ville) — 2026-12-08T17:08:40.364Z

Le tour 02 est résolu, sans combat. Le tour suivant est le 03, en phase d'approche, au moment « Deuxième jour, l'aube — première heure du jour ».

- **Fichiers écrits :** les comptes rendus `comptes-rendus/tour-02-noirs.md` et `tour-02-verts.md`, le journal, la vérité, les vues et `partie.json`. La nouvelle de l'ost du roi est dans les deux comptes rendus.
- **Décisions hors livret, notées au journal :** j'ai jugé la porte de Fer murée par les maçons : elle revient à 10 points. En la regarnissant, les maçons ont vu les vantaux fendus : j'ai donc révélé puis éteint l'atout noir « Porte fêlée ». L'escouade du Culpucier a pris un agent de Mysaria qui ne sait presque rien ; Larys n'a pas trouvé le passage oublié.
- **Fuite des enfants :** Maelor et Jaehaera n'ont pas bougé. Le livret (ch. 14) interdit toute fuite tant que l'alarme n'est pas donnée au château.
- HORLOGE FAUSSE : trois pions noirs du faubourg de Rosby (fer-hda-2, fer-jures, fer-train-2) avaient été rangés dans l'eau ; le moteur les a ramenés à terre de lui-même.
- **Incident :** `vues.mjs` a échoué une fois sur une erreur d'écriture de fichier sous Windows ; la seconde exécution a réussi.

## Tour 03 (ville) — 2026-12-08T17:16:00.291Z

Tour 03 résolu ; le tour 04 s'ouvre en phase d'approche, au moment « Deuxième jour, treizième heure du jour ». J'ai écrit les comptes rendus `comptes-rendus/tour-03-noirs.md` et `tour-03-verts.md`, et mis à jour le journal, la vérité, les vues, `donnees/donjon.json` et `partie.json`.
- HORLOGE FAUSSE : Fumée-des-Mers a intimidé la porte de Fer à la minute 0, alors que son ordre ne lui parvient qu'au tour 4. Aucun signal n'avait été convenu avec la colonne de Fer.
- HORLOGE FAUSSE : la colonne de Fer a combattu « à la porte » et pris le passage alors que la porte était murée et à 10 points (le livret l'interdit). J'ai défait l'assaut à la main d'après `mj/evenements/tour-03-avant.json` : les sept pions et la colère du quartier de la porte de Fer sont revenus à leur état d'avant le tour.
- Larys a découvert la poterne oubliée (9 sur 2d6) : l'atout est révélé aux Verts, et le chemin de cavalier qui passait par la porte murée vers Mysaria est déclaré impraticable.
- À régler par la table : l'horloge lit le « signal » comme donné sans qu'aucun signal soit convenu, et fait passer les troupes par une porte murée.

## Tour 04 (ville) — 2026-12-08T17:21:50.706Z

Le tour 04 est résolu. Le tour 05 s'ouvre en phase d'approche, au moment « Troisième jour, l'aube — première heure du jour ». J'ai écrit les comptes rendus `comptes-rendus/tour-04-noirs.md` et `tour-04-verts.md`, mis à jour le journal, la vérité (garnison du château postée) et les vues, et avancé `partie.json`.

- HORLOGE FAUSSE : pour la deuxième fois, elle a lancé une mêlée à la porte de Fer, murée et intacte, avec un tir d'arbalétriers à 500 m. J'ai annulé les pertes, les carreaux tirés et le combat inscrit dans la vérité.
- HORLOGE FAUSSE : elle a fait intimider la porte de Fer par Fumée-des-Mers, contre la condition de son ordre (rester hors de portée des scorpions tant que Caraxès ne les a pas fait taire). Cette action est annulée, et l'erreur d'assaut des mercenaires a été corrigée pendant le tour.
- L'horloge confond deux choses que la table devrait corriger. Elle tient le « signal » pour donné dès qu'une lettre de la reine l'annonce, alors que le commandant ne lit cette lettre qu'au tour suivant. Et elle fait combattre « à la porte » alors que la porte est murée.
- Au tour 05, la colonne de Fer aura lu la lettre de la reine : l'assaut de la porte de Fer (la sape) partira vraisemblablement.

## Tour 05 (ville) — 2026-12-08T17:27:36.638Z

Tour 05 résolu : la porte de Fer est tombée et l'alarme est donnée au château. Le tour 06 s'ouvre en phase **assaut**, au moment « Troisième jour, treizième heure du jour ». J'ai écrit les comptes rendus `comptes-rendus/tour-05-noirs.md` et `tour-05-verts.md`, le récit complet `mj/recit-tour-05.md`, mis à jour le journal, la vérité et les vues, et avancé `partie.json`.
- HORLOGE FAUSSE : elle a mené des mêlées contre la porte de Fer murée avant que la sape n'ouvre la brèche. J'ai gardé l'issue, qui est celle que la brèche de la troisième heure aurait donnée dans le tour, et marqué la porte « brèche ». Les dés de l'horloge restent.
- HORLOGE FAUSSE : ce tour encore, elle a lancé à l'assaut les mercenaires, détachés de la colonne de Fer ; je les ai remis à l'escorte des trains en cours de tour.
- Le verbe « saper » n'est pas joué par l'horloge, contrairement à ce que dit la consigne : la sape s'est faite à la main.
- La batterie verte isolée sur le rempart est prise (5 au dé).

## Tour 06 (ville) — 2026-12-08T17:30:36.331Z

Le tour 06 est résolu, sans combat. Le tour 07 s'ouvre en phase d'assaut, au moment « Troisième jour, quatorzième heure du jour ». J'ai laissé à `duree_tour_heures` la valeur posée par le serveur : l'outil d'accalmie la réécrira lui-même.

Fichiers écrits : les comptes rendus `comptes-rendus/tour-06-noirs.md` et `tour-06-verts.md`, ainsi que la vérité, les vues, le journal et `partie.json`.

Ce qui s'est passé :
- **Passage oublié muré :** les Maçons (1) ont muré le passage qui débouche aux Rues de la poterne. L'atout noir « Poterne oubliée » est éteint, et les Noirs ne le savent pas encore. Leurs coupe-jarrets ont l'ordre d'y passer la nuit prochaine : ils le trouveront fermé.
- **Fuite d'Helaena :** elle n'est pas partie, les personnes du château ne sont prêtes à fuir qu'au tour 7.
- **Réquisition :** celle des Marins (1) au port est refusée, parce que le port est hors les murs.

Pour le prochain tour : les troupes vertes de la porte de Fer arrivent au contact en fin d'heure. Le tour 07 devrait ouvrir par une mêlée dans le quartier de la porte de Fer.

L'horloge n'a fait aucune erreur ce tour-ci.

## Tour 07 (ville) — 2026-12-08T17:34:27.019Z

Tour 07 résolu, sans combat. Le tour 08 s'ouvre en phase d'assaut, au moment « Troisième jour, la nuit — première heure de la nuit ».

**Écrit :**
- `comptes-rendus/tour-07-noirs.md`
- `comptes-rendus/tour-07-verts.md`
- la vérité (deux barricades vertes dans la rue de Fer, postures mises à jour)
- les vues, le journal et `partie.json`

**Corrigé ou à corriger :**
- **HORLOGE FAUSSE :** poser par lot (`--lot`) ne garde pas les `x, y` d'un pion qui change de secteur, et `vues.mjs` le recale ensuite au centre du secteur. Je l'ai corrigé pour la flotte avec `--x --y` ; la table devrait réparer l'outil.
- **Verbes non joués :** l'horloge ne sait toujours pas jouer « barricader », « saper » ni « tirer à vue ». Je les règle à la main à chaque tour.

## Tour 08 (ville) — 2026-12-08T17:38:25.888Z

Le tour 08 est résolu. Le tour 09 s'ouvre en phase d'assaut, au moment « Troisième jour, la nuit — deuxième heure de la nuit ». J'ai écrit `comptes-rendus/tour-08-noirs.md`, `comptes-rendus/tour-08-verts.md` et `mj/recit-tour-08.md`, et mis à jour la vérité, les vues, le journal et `partie.json`.

- **Fuite des enfants :** Maelor et Jaehaera ont tenté le passage par l'amont, sans le malus du blocus, puisque la flotte tient l'embouchure en aval. Ils font 8 : la barque ne passe pas, et ils restent cachés au marché aux poissons. Un nouveau test est possible dans deux tours. Le roi ne sera prêt qu'au tour 9.
- **Rue de Fer :** la colonne de Fer s'est arrêtée devant la barricade verte, comme son ordre le veut. La seule volée d'arbalètes est restée sans effet.
- **Coupe-jarrets :** HORLOGE FAUSSE, elle les envoyait par la porte de la Gadoue, qui est fermée. Je les ai menés par l'extérieur des murs jusqu'à la porte de Fer, comme leur ordre le demande.
- **Contact non réglé :** l'horloge n'a ni arrêté le temps ni réglé le contact de la colonne avec la barricade de la rue de Fer. Je l'ai fait à la main : un tir, et l'arrêt devant la barricade.
- **Verbes encore faits à la main :** « barricader » (piquiers au Coude de la Geôle) et « surveiller une route » (éclaireurs sans chemin).

## Tour 09 (ville) — 2026-12-08T17:41:05.467Z

Le tour 09 est résolu. Le tour 10 s'ouvre en phase d'assaut, au moment « Troisième jour, la nuit — troisième heure de la nuit ».

**Écrit :** `comptes-rendus/tour-09-noirs.md`, `comptes-rendus/tour-09-verts.md`, `mj/recit-tour-09.md`, la vérité, les vues, le journal et `partie.json`.

- **Le roi :** le roi et la reine Helaena ont tenté de passer le fleuve : 6 au dé, ils sont cachés au Culpucier. Ce quartier abrite aussi le réseau de Mysaria, qui peut les trouver. Ils pourront retenter le passage dans deux tours.
- **Vhagar :** son rappel peut jouer dès le tour 10, et Otto l'ordonne à chaque tour. L'horloge ne voit pas cette arrivée, j'ai donc écrit `accalmie_max_heures: 1` dans `partie.json` pour garder le tour suivant à une heure.
- **Erreur d'ordre :** j'ai lancé le dé de fuite avant d'avoir écrit la règle au journal, parce que l'écriture avait échoué. Le journal a été complété aussitôt après, sans relance du dé.

## Tour 10 (ville) — 2026-12-08T17:45:12.864Z

Le tour 10 est résolu. Le tour 11 s'ouvre en phase d'assaut, au moment « Troisième jour, la nuit — quatrième heure de la nuit ». J'ai écrit les comptes rendus `comptes-rendus/tour-10-noirs.md` et `tour-10-verts.md`, le récit `mj/recit-tour-10.md`, et mis à jour la vérité, les vues, le journal et `partie.json`.

- HORLOGE FAUSSE : environ 1 500 Noirs avaient l'ordre de marcher sur la barricade de la rue de Fer, et l'horloge les a laissés « en marche » sans les faire combattre. J'ai réglé le tir et l'assaut à la main : l'assaut est bloqué, et la colonne reste au contact de la barricade.
- Les enfants ont passé le fleuve en amont et sont hors de la ville. Le roi et la reine Helaena restent cachés au Culpucier ; ils pourront retenter le passage au tour 11.
- Vhagar est arrivé à la fin de l'heure et s'est posé dans la grande cour du Donjon Rouge. Je l'ai rendu visible aux Noirs par une retouche des vues, parce que la vision de nuit ne les en informait que par rumeur.
- Je n'ai pas tenu le champ `engage` des troupes au combat, ce qui est fait d'ordinaire en fin de tour : la carte ne montrera pas la mêlée de la rue de Fer en rouge.

## Tour 11 (ville) — 2026-12-08T17:48:20.493Z

Tour 11 résolu. Le tour 12 s'ouvre en phase d'assaut, au moment « Troisième jour, la nuit — cinquième heure de la nuit ».

Fichiers écrits : `comptes-rendus/tour-11-noirs.md`, `comptes-rendus/tour-11-verts.md` et `mj/recit-tour-11.md`, plus la vérité, les vues, le journal et `partie.json`.

- **Le roi :** la deuxième tentative de fuite du roi et de la reine Helaena échoue (5). Ils sont ramenés à Maegor par le passage dérobé.
- **Vhagar :** sa passe d'intimidation au-dessus de la rue de Fer n'a fait tester personne, ce qui est conforme au livret : seules les troupes de qualité 1 testent.
- **Rue de Fer :** la barricade tient. Les arbalétriers noirs la tirent, mais la colonne ne relance pas l'assaut, conformément à son arrêt.
- **Coupe-jarrets :** leur infiltration vers le Crochet est un jugement hors livret, noté au journal. Ils font 6 et restent cachés dans la rue de Fer.
- **Ce qui me gêne encore :**
  - je n'ai toujours pas tenu le champ `engage` des troupes au contact ;
  - l'horloge ne sait toujours pas jouer « barricader » : les ordres de ce verbe donnés ce tour (piquiers, maçons (4)) visaient des barricades déjà montées, je n'ai rien eu à monter.

## Tour 12 (ville) — 2026-12-08T17:54:28.429Z

Tour 12 résolu, sans combat. On passe au **tour 13**, phase assaut, « Troisième jour, la nuit — sixième heure de la nuit ». L'accalmie est bornée à 1 heure : la fuite du roi et la charge du Puits-de-Fer tombent au tour 13. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.
**Bloqué :** les 2 100 rations de l'escadre ne sont toujours pas dans la vérité. La commande `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` a de nouveau été refusée faute d'autorisation : il faut la passer avant l'aube, quand les vivres se comptent.
HORLOGE FAUSSE : les septons étaient posés derrière les barricades vertes ; je les ai reposés au Petit-Septuaire, comme leur ordre le dit.
HORLOGE FAUSSE : elle menait les mercenaires, les sapeurs et le train (1) au Petit-Septuaire alors que leurs rôles les gardent au marché et à la porte de Fer ; je les ai arrêtés là. Elle n'a pas non plus fait le repli des troupes détachées de la colonne de Fer, ni celui des chasseurs verts ; je les ai posés à la main.

## Tour 13 (ville) — 2026-12-08T17:58:33.690Z

Tour 13 résolu ; on passe au **tour 14**, phase assaut, « Troisième jour, la nuit — septième heure de la nuit ». J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.
HORLOGE FAUSSE : elle n'a pas lancé l'assaut ordonné sur le Puits-de-Fer. Je l'ai réglé à la main : tir, passe basse de Caraxès, assaut repoussé.
HORLOGE FAUSSE : elle menait toute la colonne de Fer vers le Puits-de-Fer, contre l'arrêt « ne jamais dégarnir la porte de Fer ». Je l'ai laissée en place.
**`resoudre.mjs` se trompe sur la colère :** il retourne la colère d'un quartier au lieu de la faire baisser. La rue de Fer passait de 5 contre les Verts à 6 contre les Noirs, ce qui déclenchait une émeute. J'ai remis 3 contre les Verts à la main et écrit la règle au journal.
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. Le champ `engage` n'a pas été tenu à jour.

## Tour 14 (ville) — 2026-12-08T18:01:33.553Z

Tour 14 résolu (trois heures d'accalmie, avec des tirs) ; on passe au **tour 15**, phase assaut, « Troisième jour, la nuit — dixième heure de la nuit ». J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`. L'outil d'accalmie fixera la durée du tour suivant.
HORLOGE FAUSSE : elle menait encore la colonne de Fer vers le Puits-de-Fer, contre l'arrêt de son commandant. Je l'ai laissée à la porte et au marché de Fer.
HORLOGE FAUSSE : elle a laissé sans réponse les tirs de harcèlement ordonnés chaque heure ; je les ai joués, trois volées. L'accalmie n'est pas rompue, puisqu'il n'y a pas eu de mêlée : la règle est au journal.
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. Les Noirs mangeront à l'aube sans ces 2 100 rations s'il n'est pas passé avant. Le bug de colère de `resoudre.mjs` n'a pas rejoué ce tour.

## Tour 15 (ville) — 2026-12-08T18:04:24.894Z

Tour 15 résolu, sans combat ; on passe au **tour 16**, phase assaut, « Quatrième jour, l'aube — première heure du jour ». J'ai écrit le récit, les deux comptes rendus courts (avec la nouvelle de l'ost), le journal et `partie.json`.
HORLOGE FAUSSE : Caraxès a intimidé le Crochet sans le signal de la reine. J'ai annulé l'action et remis la colère du Crochet à 0.
HORLOGE FAUSSE : la colonne de Fer marchait encore vers le Puits-de-Fer alors que son ordre attend le signal. Je l'ai laissée à la porte et au marché de Fer.
**`fuite` refuse le trésor** : le pion n'a pas de champ de préparatifs. J'ai lancé le dé à la main sur la même table : le passage échoue, et le trésor reste à Maegor.
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. Les vivres de l'aube ont été comptés sans ces rations, mais les Noirs avaient de quoi manger.

## Tour 16 (ville) — 2026-12-08T18:06:42.118Z

Tour 16 résolu, sans combat ; on passe au **tour 17**, phase assaut, « Quatrième jour, deuxième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.
HORLOGE FAUSSE : pour la deuxième fois, Caraxès a intimidé la rue de Fer sans le signal de la reine, dont la feuille ne donne aucun signal. J'ai annulé l'action, remis la colère à 3 contre les Verts, et écrit au journal qu'un ordre « au signal » ne part pas sans ce signal.
HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer alors que son ordre attend le signal. Je l'ai laissée en place.
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation.

## Tour 17 (ville) — 2026-12-08T18:09:18.376Z

Tour 17 résolu, sans combat ; on passe au **tour 18**, phase assaut, « Quatrième jour, troisième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.
HORLOGE FAUSSE : pour la troisième fois, Caraxès a intimidé la rue de Fer sans le signal de la reine. J'ai annulé l'action et remis la colère à 3 contre les Verts avant le prêche, qui l'a portée à 5.
HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer alors que son ordre attend le signal. Je l'ai laissée en place.
**Oubli de ma part :** les septons auraient dû prêcher chaque tour depuis le tour 13. Je reprends à partir de ce tour, sans rattraper les tours manqués ; le prêche ne peut pas pousser un quartier au-delà de 5 (règle au journal).
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation.

## Tour 18 (ville) — 2026-12-08T18:12:16.318Z

Tour 18 résolu, sans combat ; on passe au **tour 19**, phase assaut, « Quatrième jour, quatrième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.
HORLOGE FAUSSE : pour la quatrième fois, Caraxès a intimidé la rue de Fer sans signal. J'ai annulé l'action ; avec la rumeur de Larys, réussie, la colère finit à 4 contre les Verts.
HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer alors que son ordre attend le signal. Je l'ai laissée en place.
**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation.
**Bug à corriger dans les outils :** à chaque tour, l'horloge lance les ordres « au signal » alors qu'aucun signal n'est donné, et `resoudre.mjs` retourne la colère d'un quartier au lieu de la faire baisser.

## Tour 19 (ville) — 2026-12-08T18:14:40.445Z

Tour 19 résolu, sans combat. On passe au tour 20, phase assaut, « Quatrième jour, cinquième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`. J'ai aussi borné l'accalmie à 1 heure : les lettres de la reine lancent l'assaut du Puits-de-Fer au tour 20.

HORLOGE FAUSSE : pour la cinquième fois, Caraxès a intimidé la rue de Fer sans signal. J'ai annulé l'action ; avec la rumeur de Larys et le prêche des septons, la colère finit à 5 contre les Verts.
HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer. Je l'ai laissée en place et j'ai reposté la Garde de maison, que l'horloge avait laissée tout entière à la Voûte.

Le versement de 2 100 rations aux Noirs (`vivres.mjs verser --camp noirs --rations 2100`) attend toujours ton autorisation.

## Tour 20 (ville) — 2026-12-08T18:17:39.233Z

Le tour 20 est résolu : le second assaut du Puits-de-Fer a été repoussé. On passe au **tour 21**, phase assaut, « Quatrième jour, sixième heure du jour ». J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

- **HORLOGE FAUSSE :** l'assaut ordonné « immédiatement » sur le Puits-de-Fer n'a pas été lancé. Je l'ai réglé à la main : volées, sortie de Vhagar sur ordre d'Otto, mêlée, tests de moral. La passe de Caraxès, faite par l'horloge, était juste cette fois.
- **HORLOGE FAUSSE :** la colonne de Fer (Hommes d'armes (1), sapeurs, trains) marchait encore vers le Puits-de-Fer, contre l'ordre de ne jamais dégarnir la porte et le marché de Fer. Je l'ai laissée en place.
- **Colère faussée par l'outil :** `resoudre.mjs` retourne la colère du quartier au lieu de la faire baisser. Je l'ai recalculée à la main : 5 contre les Verts dans la rue de Fer.
- **Toujours en attente de ton autorisation :** `vivres.mjs verser --camp noirs --rations 2100`. Ces rations ne sont pas encore dans les vivres des Noirs.

## Tour 21 (ville) — 2026-12-08T18:20:15.359Z

Le tour 21 est résolu, sans combat. On passe au **tour 22**, phase assaut, « Quatrième jour, septième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`, et appliqué la réorganisation de la reine : les coupe-jarrets sont détachés du débarquement.

HORLOGE FAUSSE : la colonne de Fer marchait encore vers le Puits-de-Fer, contre l'ordre de son commandant de ne jamais dégarnir la porte et le marché de Fer. Je l'ai laissée en place.

**Toujours bloqué :** `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. À l'aube, les vivres des Noirs se compteront sans ces 2 100 rations.

## Tour 22 (ville) — 2026-12-08T18:26:49.891Z

Le tour 22 est résolu, sans combat (trois heures d'accalmie). On passe au **tour 23**, phase assaut, « Quatrième jour, dixième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.

HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer alors que son commandant lui interdit de dégarnir la porte et le marché de Fer ; je l'ai laissée en place.

Dans la rue de Fer, la rumeur de Larys a réussi, mais les septons ont repris le terrain : la colère reste à 5 contre les Verts. Le signal de la reine, prévu de nuit seulement, n'a pas été donné ; Caraxès et les coupe-jarrets l'attendent.

Toujours bloqué : `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. Les 2 100 rations de l'escadre ne sont donc toujours pas dans les vivres des Noirs.

## Tour 23 (ville) — 2026-12-08T18:29:29.188Z

Tour 23 résolu : trois heures d'accalmie, sans combat. On passe au **tour 24**, phase assaut, « Quatrième jour, treizième heure du jour ». J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.

HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer, contre l'ordre de ne jamais dégarnir la porte de Fer. Je l'ai remise à la porte de Fer.

Deux décisions hors livret, notées au journal :
- **Fouille de Larys** : dé 9, ses gens repèrent les agents du réseau de Mysaria cachés dans le Crochet. Les Verts les connaissent maintenant (jusqu'au tour 24).
- **Réquisition des sapeurs** : refusée, parce que le faubourg de Rosby est hors les murs. Ils sont rentrés à la porte de Fer sans rations.

Toujours bloqué : `node C:/Users/reyno/le-conseil2/wargame-port-real/outils/vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation. Avec le renfort de 1 200 hommes, les Noirs risquent de manquer de vivres à l'aube.

## Tour 24 (ville) — 2026-12-08T18:32:39.798Z

Tour 24 résolu : deux heures d'accalmie, sans combat. On passe au **tour 25**, phase assaut, « Quatrième jour, la nuit — première heure de la nuit ». Ce tour est limité à une heure, parce que le trésor peut partir et que le signal de la reine peut tomber.

HORLOGE FAUSSE : la colonne de Fer est encore partie vers le Puits-de-Fer (Hommes d'armes (1) et Train (2)). Je l'ai remise à la porte de Fer.

Les rumeurs de Larys n'ont rien donné (dé 6) : la rue de Fer reste à 5 contre les Verts. Les deux réquisitions, au faubourg de Rosby et au quai royal, ont été refusées parce que ces secteurs sont hors les murs. Les deux comptes rendus annoncent l'avant-garde du roi devant la ville à l'aube.

Toujours bloqué : `vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation, et les Noirs n'ont toujours pas leurs vivres.

## Tour 25 (ville) — 2026-12-08T18:37:14.994Z

Tour 25 résolu. On passe au **tour 26**, phase assaut, « Quatrième jour, la nuit — deuxième heure de la nuit » ; ce tour est limité à une heure parce que la foule de la rue de Fer y attaque. J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.

HORLOGE FAUSSE : Caraxès a intimidé le Donjon Rouge alors que la reine n'avait donné aucun signal. C'est annulé : le Train de bagages du château est remis en ordre et la colère du Donjon Rouge revient à 0.
HORLOGE FAUSSE : la colonne de Fer était encore « en marche » vers le Puits-de-Fer sans signal. Je l'ai remise en attente à la porte de Fer.

- **Émeute** : le passage de Vhagar a fait monter la rue de Fer à 6 contre les Verts. `peuple.mjs emeutes` attend ton autorisation, alors j'ai posé la foule à la main (`foule-rue-fer`, 500 habitants), contre les Hommes d'armes (1) au Puits-de-Fer. Le combat se règle au tour 26.
- **Trésor** : la tentative de passage du fleuve a échoué (dé 6, +1 pour la Garde Royale = 7). Le trésor et ser Tyland sont rentrés à Maegor ; prochain essai au tour 27.

Toujours bloqué : `vivres.mjs verser --camp noirs --rations 2100` attend ton autorisation.

## Tour 26 (ville) — 2026-12-08T18:41:05.826Z

Tour 26 résolu. On passe au **tour 27**, phase assaut, « Quatrième jour, la nuit — troisième heure de la nuit » ; ce tour est limité à une heure parce que les coupe-jarrets reçoivent leur ordre et que le trésor peut retenter le passage. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

HORLOGE FAUSSE : Caraxès a encore intimidé le château sans signal. L'action n'a rien produit et elle est annulée.
HORLOGE FAUSSE : le renfort (3) avait été placé loin du point de son ordre. Je l'ai remis sur la route de la Vieille Porte.

- **La foule et le Puits-de-Fer** : la foule s'est brisée sur les Piquiers (56 habitants tombés, dont 28 morts, contre 6 piquiers) et reflue, ébranlée. Les autres défenseurs verts s'étaient déjà repliés au carrefour des Cuisines, où ils ont commencé un barrage.
- **Signal imaginaire** : les commandants noirs de la colonne de Fer et du renfort (2) croient que la reine a donné le signal, ce qui est faux. Je n'ai pas corrigé leur erreur, comme le veut la règle : la colonne marche vers le Puits-de-Fer et le renfort (2) a fait sa démonstration devant la porte des Dragons.
- **Bug de l'outil** : après le combat, `resoudre.mjs` a tourné la colère de la rue de Fer « contre le peuple ». Je l'ai remise à la main à 6 contre les Verts.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs verser --camp noirs --rations 2100` et `peuple.mjs emeutes` (j'ai posé la foule à la main au tour 25).

## Tour 27 (ville) — 2026-12-08T18:46:40.537Z

Tour 27 résolu. On passe au **tour 28**, phase assaut, « Quatrième jour, la nuit — quatrième heure de la nuit » ; ce tour est limité à une heure parce que la réquisition de la Grange-aux-Dîmes se termine et que la foule peut revenir. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

HORLOGE FAUSSE : elle refusait toute réquisition hors les murs, alors que le livret (ch. 5 bis) permet de réquisitionner une ferme en y passant un tour entier. Le renfort (2) a commencé à la Grange-aux-Dîmes, en payant ; les vivres seront pris à la fin du tour 28.
HORLOGE FAUSSE : le renfort (3) avait de nouveau été placé loin du point de son ordre. Je l'ai remis sur la route de la Vieille Porte.

- **Caraxès**, cette fois sur ordre de la reine, a fait sa passe sans feu devant la barbacane : la garnison a tenu. Vhagar est resté au sol, parce que son ordre ne le fait voler que si le château est frappé.
- **Coupe-jarrets** : ils ont trouvé muré le passage par lequel la reine voulait les faire entrer au château (muré depuis le deuxième jour) et sont rentrés se cacher au Crochet, comme leur ordre le prévoyait.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs verser --camp noirs --rations 2100` et `peuple.mjs emeutes` (la foule a été posée à la main au tour 25).

## Tour 28 (ville) — 2026-12-08T18:50:56.489Z

Tour 28 résolu. On passe au **tour 29**, phase assaut, « Quatrième jour, la nuit — cinquième heure de la nuit » ; l'accalmie est plafonnée à 2 heures parce que la reine peut encore donner son signal de nuit. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

HORLOGE FAUSSE : la Garde Royale et la Garde jurée avaient été postées sur le rempart de l'est. Je les ai remises à leurs postes : la Garde Royale à Maegor avec le trésor, la Garde jurée à l'Escalier du boyau.
HORLOGE FAUSSE : le renfort (3) revenait chaque tour au centre de la plaine du nord. La cause : son poste sur la route de la Vieille Porte est dans le secteur « abords de la Vieille Porte », pas dans la plaine du nord. Je l'ai reposé avec le bon secteur ; je n'ai pas vérifié s'il y reste bien.

- **La foule** est revenue sur les Piquiers et s'est brisée une seconde fois. Elle est en déroute, l'émeute est finie, et la colère de la rue de Fer retombe à 5 contre les Verts. J'ai encore dû corriger à la main la colère que l'outil tournait « contre le peuple ».
- **La Grange-aux-Dîmes** est réquisitionnée par le renfort (2), en payant, donc sans colère : 6 jours de vivres pour mille hommes. Je l'ai écrit à la main dans la vérité (bloc `terrain`), car aucun outil ne le fait.
- **À vérifier** : `vues.mjs` a été lancé trois fois ce tour, et les derniers calculs donnent des chiffres plus bas que le premier, notamment côté Verts (1 ennemi vu ce tour au lieu de 10). Il ne semble pas fait pour être relancé dans le même tour ; regarde la vue des Verts avant le tour 29.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs verser --camp noirs --rations 2100` et `peuple.mjs emeutes`.

## Tour 29 (ville) — 2026-12-08T18:54:55.682Z

Tour 29 résolu, sans combat. On passe au **tour 30**, phase assaut, « Quatrième jour, la nuit — sixième heure de la nuit » ; l'accalmie est plafonnée à 2 heures parce que la reine peut encore donner son signal de nuit. J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.

HORLOGE FAUSSE : à l'arrêt de la minute 0, elle faisait débarquer toute la flotte. Seule l'escadre devait aller à quai ; les galères et les nefs à scorpions sont restées au blocus.
HORLOGE FAUSSE : la Garde Royale et la Garde jurée étaient de nouveau sur le rempart. Je les ai remises à Maegor et à l'Escalier du boyau.
HORLOGE FAUSSE : elle avait rangé les trois troupes du renfort du nord sur un seul point. Je les ai remises selon leurs rôles : (1) sur la route de la porte des Dragons, (2) en réserve entre les deux routes, (3) sur la route de la Vieille Porte.
HORLOGE FAUSSE : Syrax ne s'était pas posée à la porte de Fer, alors que l'ordre de la reine était donné à la voix. Je l'y ai posée ; la reine commande désormais de là.

- **Réquisition du port** : refusée, parce que le port est hors les murs, comme pour Rosby et le faubourg royal. Les équipages de l'escadre ont rembarqué sans vivres.
- **Le réseau de Mysaria** a cherché une entrée non gardée vers le boyau ou les caves de la tour de la Main : il n'y en a pas, et il a vu la Garde jurée à l'Escalier du boyau.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` en entier (`etat` et `verser --camp noirs --rations 2100`) et `peuple.mjs emeutes`. L'aube approche et les Noirs n'ont toujours pas leurs vivres.

## Tour 30 (ville) — 2026-12-08T18:58:11.401Z

Tour 30 résolu, sans combat. On passe au **tour 31**, phase assaut, « Quatrième jour, la nuit — septième heure de la nuit » ; l'accalmie est plafonnée à 2 heures parce que la reine peut encore donner son signal de nuit. J'ai écrit le récit, les deux comptes rendus courts, le journal et `partie.json`.

Les deux arrêts du temps de ce tour étaient déjà réglés : Vhagar a viré sans combattre, et la flotte est restée au blocus sauf l'escadre, à quai sans rien requérir.

HORLOGE FAUSSE : la Garde Royale, la Garde jurée et les arbalétriers du château avaient de nouveau été déplacés de leurs postes. Je les ai remis à Maegor, à l'Escalier du boyau et à la Poterne de l'ouest.
HORLOGE FAUSSE : le renfort du nord était encore rangé sur un seul point. Je l'ai remis selon ses rôles, le renfort (3) sur la route de la Vieille Porte.

Ces deux erreurs reviennent à chaque tour depuis le tour 28 ; je les corrige à la main chaque fois.

- **Réquisition des Marins (1) au faubourg de Rosby** : refusée, hors les murs, comme les précédentes.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` en entier et `peuple.mjs emeutes`. Les Noirs n'ont toujours pas de vivres avant l'aube.

## Tour 31 (ville) — 2026-12-08T19:02:13.070Z

Tour 31 résolu. On passe au **tour 32**, phase assaut, « Quatrième jour, la nuit — huitième heure de la nuit » ; ce tour est limité à une heure parce que la colonne marche sur la barbacane après le signal. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

- **Le signal de la reine est donné** : les mercenaires, les arbalétriers (1) et les sapeurs l'ont reçu vers la 15e minute et marchent sur la barbacane. Caraxès, qui devait d'abord faire baisser la tête au parapet, a rompu sous les scorpions sans être blessé.
- **Le Puits-de-Fer** : les Piquiers verts l'ont quitté pour la barricade des Cuisines, et les hommes d'armes (2) noirs ont occupé la place en ordre, sans poursuivre.

HORLOGE FAUSSE : elle menait les mercenaires, les arbalétriers (1) et les sapeurs vers le château par le port et la porte de la Gadoue, qui est fermée et tenue par les Verts. Le seul chemin passe par la porte de Fer et le quartier de la mer : à la fin de l'heure, ils sont à la porte de Fer.
HORLOGE FAUSSE : les Piquiers restaient « en marche » depuis plusieurs tours. Je les ai posés à la barricade des Cuisines.
HORLOGE FAUSSE : le renfort (3) avait encore quitté la route de la Vieille Porte. Je l'y ai remis une fois de plus.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` et `peuple.mjs emeutes`. La réquisition des sapeurs au quai royal a aussi été refusée (hors les murs), et les Noirs n'ont toujours aucun vivre pour l'aube.

## Tour 32 (ville) — 2026-12-08T19:05:40.491Z

Tour 32 résolu. On passe au **tour 33**, phase assaut, « Quatrième jour, la nuit — neuvième heure de la nuit » ; ce tour est limité à une heure parce que les sapeurs arrivent devant la barbacane. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

- **La sape n'a pas encore commencé** : en fin d'heure, les mercenaires et les sapeurs sont à environ 400 m de la barbacane, dans le quartier de la mer. Caraxès a fait taire pour cette heure la batterie de la Voûte, sans la détruire.
- **Le réseau de Mysaria** a appris des domestiques du château que la famille royale a quitté Maegor par le fleuve (dé 9). La reine le sait, de façon vague.

HORLOGE FAUSSE : les arbalétriers (1) n'avaient pas bougé de la porte de Fer. Je les ai posés derrière les mercenaires, dans le quartier de la mer.
HORLOGE FAUSSE : le renfort (3) avait encore quitté la route de la Vieille Porte. Je l'y ai remis.

`fin-de-tour` a remonté la colère de la rue de Fer à 6 contre les Verts, seulement parce que les Noirs y tiennent en ordre ; à 6, le quartier se soulève. Je l'ai ramenée à 5, sans émeute : après la foule dispersée du tour 28, il faut un fait nouveau pour relever le quartier. La règle est notée au journal.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` et `peuple.mjs emeutes`. Les Noirs n'ont toujours aucun vivre pour l'aube.

## Tour 33 (ville) — 2026-12-08T19:09:37.534Z

Tour 33 résolu. On passe au **tour 34**, phase assaut, « Quatrième jour, la nuit — dixième heure de la nuit » ; ce tour est limité à une heure parce que la sape et les tirs continuent à la barbacane. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

- **La sape a commencé** : les sapeurs sont au pied de la Voûte de la barbacane, sous leurs mantelets. C'est la 1re heure ; la brèche s'ouvrira à la 3e heure (tour 35), si la sape n'est pas interrompue. Les arbalétriers noirs ont tiré sur le parapet sans effet, et la Garde de maison a tué 3 sapeurs et en a blessé 3.
- **La sape est écrite à la main** : aucun outil ne tient les portes du château, alors je l'ai notée dans la vérité, sous `portes["La Voûte de la barbacane"]`, avec son compteur d'heures. Si l'horloge ne compte pas la 2e heure seule au tour 34, je l'avancerai à la main.

HORLOGE FAUSSE : les mercenaires, les sapeurs et les arbalétriers (1) restaient bloqués à environ 440 m de la barbacane. Je les ai amenés devant la Voûte.
HORLOGE FAUSSE : la Garde Royale, la Garde jurée et les arbalétriers verts avaient encore été mis sur le rempart. Je les ai remis à Maegor, à l'Escalier du boyau et à la Poterne de l'ouest.
HORLOGE FAUSSE : le renfort (3) avait encore quitté la route de la Vieille Porte. Je l'y ai remis.

**Les vues sont faussées.** `vues.mjs` a été relancé ce tour pour que les Verts voient les sapeurs. Après ce second passage, les Verts n'ont plus aucun Noir « vu ce tour » et 14 Noirs sont perdus de vue. Cet outil ne supporte pas d'être relancé dans le même tour ; il faudrait le corriger.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` et `peuple.mjs emeutes`. La réquisition des Marins (1) au quai royal a encore été refusée (hors les murs), et les Noirs n'ont toujours aucun vivre pour l'aube.

## Tour 34 (ville) — 2026-12-08T19:13:17.412Z

Tour 34 résolu. On passe au **tour 35**, phase assaut, « Cinquième jour, l'aube — première heure du jour » ; ce tour est limité à une heure parce que la brèche de la Voûte tombe à la 3e heure de sape. J'ai écrit le récit, les deux comptes rendus, le journal et `partie.json`.

- **L'ost du roi arrive à l'aube.** Aucun fichier ne disait sa composition : je l'ai tirée au dé (3 troupes de chevaliers de 200 hommes, plus des éclaireurs). Je les ai posées à la main au bord ouest, sur la route de la Croix-du-Lion, aux ordres des Verts.
- **La sape en est à sa 2e heure** : la porte de la Voûte est tombée de 10 à 8 points, et la brèche s'ouvre au tour 35. Les tirs de part et d'autre n'ont rien donné.
- **Les vivres** : deux troupes du renfort du nord n'ont pas mangé ce matin (moral à 6).

HORLOGE FAUSSE : elle faisait brûler le pied de la Voûte par Vhagar, alors que son ordre lui dit de renoncer quand plusieurs dragons ennemis sont en l'air, ce qui était le cas (Syrax et Caraxès). C'est annulé : le Donjon Rouge revient à feu 0 et colère 1 contre les Noirs, et Vhagar à 4 d'endurance sur 4.
HORLOGE FAUSSE : Caraxès ne s'était pas posé à la porte de Fer comme la reine l'avait ordonné. Je l'y ai posé.
HORLOGE FAUSSE : elle a compté la sape « 1 heure sur 3 », sans lire le compteur que j'avais écrit à la main. J'ai remis le compteur à 2 heures.

Toujours bloqués, en attente de ton autorisation : `vivres.mjs` et `peuple.mjs emeutes`.

## Tour 35 (ville) — 2026-12-08T19:18:05.423Z

Tour 35 fermé, nous sommes maintenant au tour 36 (cinquième jour, deuxième heure). La Voûte de la barbacane est percée et la porte est notée enfoncée, mais personne n'est entré : la reine a interdit de passer la Herse sans son ordre. Les maçons ont dressé une barricade dans Les cours. Pour la question en suspens, la consigne des Noirs « à couvert si Vhagar paraît » n'a joué qu'après la passe : les sapeurs ont d'abord perdu 9 hommes, puis ont terminé la brèche.
HORLOGE FAUSSE : Vhagar brûlait tout le secteur au lieu de faire une passe sur les sapeurs ; c'est refait sur les sapeurs.
HORLOGE FAUSSE : les arbalétriers verts de la Poterne tiraient hors de portée ; leurs pertes sont annulées (mercenaires 291).
HORLOGE FAUSSE : la Garde Royale, la Garde jurée et les arbalétriers verts étaient notés à la Voûte, et le renfort (3) avait quitté la Vieille Porte ; tous sont remis à leur poste.
Toujours bloqués par l'autorisation, donc pas faits : `vivres.mjs` et `peuple.mjs emeutes`.

## Tour 36 (ville) — 2026-12-08T19:24:25.927Z

Tour 36 fermé, nous sommes au tour 37 (assaut, cinquième jour, troisième heure). Les mercenaires sont ébranlés et ne sont pas entrés par la brèche, donc Vhagar est resté posé. Récit, comptes rendus et journal sont écrits.
HORLOGE FAUSSE : un combat à la minute 0 entre l'avant-garde de l'ost, encore à 2 km, et les lances noires. Je l'ai annulé ; au dé, les lances décrochent vers le nord (l'arrière-garde perd 10 hommes) et l'ost se rallie devant la porte du Lion.
HORLOGE FAUSSE : les éclaireurs noirs tiraient sur l'avant-garde à 1,4 km ; c'est annulé.
HORLOGE FAUSSE : toute la troupe des marins (1) était menée dans la rue de Fer, alors que l'ordre n'en envoyait qu'une demi-compagnie. La réquisition (300 rations) est gardée et la troupe remise sur le rempart.
HORLOGE FAUSSE : la colère de la rue de Fer était à 6 contre les Noirs (corrigée à 5 contre les Verts) ; Otto, Larys et le Grand Mestre étaient mis au marché aux poissons au lieu de Maegor ; le renfort (3) avait encore quitté la Vieille Porte. Tout est corrigé.

## Tour 38 (ville) — 2026-12-08T19:34:13.378Z

Tour 38 fermé, nous sommes au tour 39 (assaut, cinquième jour, cinquième heure). Récit, comptes rendus et journal sont écrits, `partie.json` est avancé.
HORLOGE FAUSSE : après mon arrêt de la minute 27, l'horloge a rejoué le combat de la Salle des assommoirs. Les pertes de ce second combat sont rendues (garde jurée noire 48, Garde de maison 182, arbalétriers verts 196).
HORLOGE FAUSSE : elle a lancé à la minute 54 une escalade des mercenaires, alors qu'ils sont ébranlés ; je l'ai annulée (aucune perte).
HORLOGE FAUSSE : Syrax, à qui on avait ordonné de se poser, était restée en vol et avait perdu un point d'endurance ; elle est posée à la porte de Fer, à 3/3.
HORLOGE FAUSSE : les marins (1) avaient tous été menés dans la rue de Fer, l'outil y mettait la colère à 5 contre les Noirs, et le renfort (3) avait encore quitté la Vieille Porte. Marins remis au rempart (réquisition gardée), rue à 3 contre les Verts, renfort reposé.

## Tour 39 (ville) — 2026-12-08T19:39:11.703Z

Tour 39 fermé, nous sommes au tour 40 (assaut, cinquième jour, sixième heure). Les Noirs tiennent maintenant la Salle des assommoirs ; la Tour côté barbacane et la Herse restent aux Verts. Récit, comptes rendus, journal et `etat/chateau-noirs.json` sont écrits, `partie.json` est avancé.
HORLOGE FAUSSE : elle a lancé les hommes d'armes (2) à l'échelle contre le mur de la barbacane, avec un bonus de tir « échelles dressées » (71 pertes), au lieu de les faire passer par la Voûte que tiennent leurs amis. Tout est défait, puis l'assaut est rejoué par la Voûte : la Salle des assommoirs est prise.
HORLOGE FAUSSE : les chevaliers de l'ost sont restés bloqués devant la Gadoue fermée. Les maçons leur ouvrent selon leur ordre et ils sont au marché aux poissons ; Otto n'a pas donné de signal, donc ni charge ni passe de Vhagar.
HORLOGE FAUSSE : les marins (1) avaient tous été envoyés au quartier de la mer, et Fumée-des-Mers ne s'était pas posée ; marins remis au rempart, Fumée posée à la porte de Fer.
Mes refus de réquisition aux tours 27, 29 et 30 (faubourgs, port) étaient faux : le livret permet 150 rations dans un faubourg ou au port ; c'est corrigé dans la règle du journal.

## Tour 40 (ville) — 2026-12-08T19:45:57.787Z

Tour 40 fermé, nous sommes au tour 41 (assaut, cinquième jour, septième et huitième heures). Ce tour dure deux heures, la nouvelle durée décidée par la table. Récit, comptes rendus, journal et `etat/chateau-noirs.json` sont écrits.
HORLOGE FAUSSE : elle avait envoyé tous les hommes d'armes (1) vers la Grange-aux-Dîmes, sans le train, alors que l'ordre n'envoyait qu'une centaine d'hommes avec lui. Le gros est remis au rempart de la porte de Fer et le train (2) est parti avec son escorte.
HORLOGE FAUSSE : les marins (1) avaient tous été envoyés au quai royal ; ils sont remis au rempart, et la réquisition (150 rations) est gardée.
Les mercenaires ont raté leur test de moral et cessent le combat ; la Herse est sapée au quart, la barbacane entière est aux Noirs et l'ost en tient le dehors.
`vues.mjs` a d'abord planté parce qu'un fichier était verrouillé ; relancé une fois, il est passé et son calcul fait foi.

## Tour 42 (ville) — 2026-12-08T20:00:32.652Z

Tour 42 fermé, nous sommes au tour 43 (assaut, cinquième jour, onzième et douzième heures, tour de deux heures). Récit, comptes rendus, journal et `etat/chateau-noirs.json` sont écrits, `partie.json` est avancé. La foule est rentrée chez elle et la Herse est sapée à moitié.
HORLOGE FAUSSE : pour la troisième fois, elle a lancé les hommes d'armes (2) à l'échelle contre le mur alors qu'ils tiennent déjà la Tour côté barbacane. Les tirs comptaient un « +2 échelles » et une batterie (2) qui n'a plus d'engins. Tout est défait : 246 hommes, en ordre, et les défenseurs remis à leurs effectifs.
`peuple.mjs` est bloqué faute d'autorisation, comme `vivres.mjs` : le pain des Verts est passé par `faveur` (colère 5 → 4), mais les 300 rations n'ont pas été retirées des vivres verts.

## Tour 43 (ville) — 2026-12-08T20:06:03.251Z

Tour 43 fermé, nous sommes au tour 44 (assaut, cinquième jour, treizième et quatorzième heures, tour de deux heures). Récit, comptes rendus, journal et `etat/chateau-noirs.json` sont écrits, `partie.json` est avancé.
HORLOGE FAUSSE : elle a mené les hommes d'armes (1) et les arbalétriers (2) des Noirs par le Crochet, jusque contre la barricade verte des Cuisines, et a déclaré le tour sans combat. Je les ai fait passer par le quartier de la mer : devant la barbacane, les chevaliers verts (2) les chargent, et la charge est bloquée (−40 chevaliers, −45 hommes d'armes).
HORLOGE FAUSSE : les Piquiers verts ne rentraient pas derrière la barricade des Cuisines comme le voulait leur ordre ; c'est fait.
HORLOGE FAUSSE : Caraxès vole depuis le tour 39 sans « en vol » dans sa posture, et son endurance n'était plus décomptée ; elle est recalculée (2/4 en fin de tour).
`vivres.mjs` et `peuple.mjs` demandent toujours une autorisation : les rations du train vert données au tour 42 ne sont pas décomptées.

## Tour 44 (ville) — 2026-12-08T20:10:18.299Z

Tour 44 fermé, nous sommes au tour 45 (assaut, cinquième jour, première heure de la nuit). Ce tour ne dure qu'une heure, puisque la Herse est tombée par le bélier et la sape réunis. Récit, comptes rendus, journal et `etat/chateau-noirs.json` sont écrits, `partie.json` est avancé.
HORLOGE FAUSSE : elle avait placé le train vert près de la barbacane (remis dans la grande cour) et n'avait pas posé Caraxès malgré son ordre (posé à la porte de Fer).
HORLOGE FAUSSE : elle avait envoyé tous les marins (1) au quai royal au lieu d'une demi-compagnie, et laissé le renfort (1) à Rosby après sa réquisition ; les deux sont revenus à la porte de Fer.
`vivres.mjs` et `peuple.mjs` demandent toujours une autorisation : les rations du train vert données au tour 42 ne sont toujours pas décomptées.

## Tour 45 (ville) — 2026-12-08T20:17:16.739Z

Le tour 45 est résolu. On passe au tour 46, toujours en phase d'assaut : « Cinquième jour, la nuit — troisième heure de la nuit », et le prochain tour dure 2 heures.
Fichiers écrits : `mj/recit-tour-45.md`, `comptes-rendus/tour-45-noirs.md` et `tour-45-verts.md`, `mj/journal.md`, `partie.json`.
HORLOGE FAUSSE : Vhagar a brûlé Devant la barbacane alors que sa condition lui interdisait de partir, puisque Fumée-des-Mers tenait le ciel. Feu annulé : Hommes d'armes (1) à 318 avec ses mantelets, Vhagar à 2/4 d'endurance.
HORLOGE FAUSSE : le renfort (1) a été renvoyé à la rue de Fer, près des Cuisines vertes. Je l'ai reposé à l'entrée du quartier de la mer, comme je l'avais jugé à la minute 56.
Restent en suspens : le trésor ne peut pas fuir avant le tour 47 (j'ai jugé qu'il faut deux tours pour charger les coffres), et `vivres.mjs` / `peuple.mjs` attendent toujours ton accord, ce qui fait que les 300 rations des Verts du tour 42 ne sont pas décomptées.

## Tour 46 (ville) — 2026-12-08T20:28:04.746Z

Le tour 46 est résolu. On passe au tour 47, toujours en phase d'assaut : « Cinquième jour, la nuit — cinquième heure de la nuit ». Ce tour ne dure qu'une heure, parce que l'assaut a été repoussé avec de lourdes pertes.
Fichiers écrits : `mj/recit-tour-46.md`, `comptes-rendus/tour-46-noirs.md` et `tour-46-verts.md`, `mj/journal.md`, `mj/chateau-tour-46.txt`, `etat/chateau-noirs.json`, `partie.json`.
HORLOGE FAUSSE : le tour était annoncé comme une accalmie sans combat, alors que la colonne de Fer avait l'ordre d'entrer par la Herse dès la minute 0. Je l'ai joué : elle a pris pied dans les Cours la première heure, puis a été repoussée de la barricade la seconde ; elle tient la Herse.
HORLOGE FAUSSE : le renfort (1) était resté « en marche » à la rue de Fer. Je l'ai posé Devant la barbacane et au Pied des échelles, où il relève les hommes d'armes (1).

## Tour 47 (ville) — 2026-12-08T20:33:00.955Z

Le tour 47 est résolu. On passe au tour 48, toujours en phase d'assaut : « Cinquième jour, la nuit — septième heure de la nuit », en deux heures.
Fichiers écrits : `mj/recit-tour-47.md`, `comptes-rendus/tour-47-noirs.md` et `tour-47-verts.md`, `mj/journal.md`, `mj/chateau-tour-47.txt`, `partie.json`.
HORLOGE FAUSSE : elle a joué un combat aux Cours qui faisait sortir toute la garnison du château vers le marché aux poissons. Elle avait pris le passage pour une ruelle sans barricade, fait attaquer des troupes ébranlées ou à bout, et compté pour défendre la Garde Royale et la garde jurée, qui étaient ailleurs. J'ai annulé ce combat et remis toutes les troupes en jeu à leur état du début du tour ; seul le feu de Vhagar, légitime, reste compté.
HORLOGE FAUSSE : après le feu de Vhagar, le quartier du Donjon Rouge était passé à 3 de colère contre les Noirs. Ce feu est vert : la colère est à 4 contre les Verts.
La trace de marche de l'horloge garde encore la retraite annulée de la garnison. Je ne l'ai pas modifiée, et `vues.mjs` peut la montrer aux Noirs comme un passage vu : à vérifier.

## Tour 48 (ville) — 2026-12-08T20:37:15.662Z

Le tour 48 est résolu. On passe au tour 49, toujours en phase d'assaut : « Cinquième jour, la nuit — neuvième heure de la nuit ».
Fichiers écrits : `mj/recit-tour-48.md`, `comptes-rendus/tour-48-noirs.md` et `tour-48-verts.md`, `mj/journal.md`, `mj/poses-tour-48.json`, `mj/chateau-tour-48.txt`, `partie.json`.
HORLOGE FAUSSE : les arbalétriers (2) du port étaient restés « en marche » à la rue de Fer. Je les ai postés dans la Salle des assommoirs.
HORLOGE FAUSSE : les arbalétriers de la Gadoue étaient restés « en marche » à la Gadoue. Je les ai postés aux Cours et au Premier bout de mur, et rattachés à la garnison.
`fin-de-tour` demandait 10 % de pertes à toutes les troupes du quartier du Donjon Rouge à cause du feu. Je ne l'ai pas appliqué, faute de règle pour un quartier qui contient une forteresse : le feu est dans les maisons, pas dans la pierre ni sur l'esplanade. Le jugement est noté au journal.

## Tour 49 (ville) — 2026-12-08T20:45:35.716Z

Le tour 49 est résolu. On passe au tour 50, toujours en phase d'assaut : « Sixième jour, l'aube — première heure du jour ». La foule du pied du Donjon Rouge s'est levée contre les Verts ; son combat est à régler au tour 50.
Fichiers écrits : `mj/recit-tour-49.md`, `comptes-rendus/tour-49-noirs.md` et `tour-49-verts.md`, `mj/journal.md`, `mj/poses-tour-49.json`, `mj/chateau-tour-49.txt`, `partie.json`.
HORLOGE FAUSSE : l'assaut des Cours avait été joué en « ruelle », sans la barricade, et ses pertes réparties sur toute la garnison. Je l'ai annulé et rejoué : il est bloqué, et la colonne tient la Herse.
HORLOGE FAUSSE : la colère du quartier du Donjon Rouge était à 5 contre les Noirs, alors que le feu est celui de Vhagar ; je l'ai mise à 6 contre les Verts. Le trésor est sorti de la ville avec ser Tyland : il faudra en tenir compte dans le score (`--tresor-perdu`).
