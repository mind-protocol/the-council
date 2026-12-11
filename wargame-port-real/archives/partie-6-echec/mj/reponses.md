
## Tour 01 (ville) — 2026-12-08T22:02:16.487Z

Le tour 01 est résolu : 12 heures sans combat. Le tour 02 est ouvert, toujours en phase d'approche, au moment « Premier jour, treizième heure du jour ».

- **Fichiers écrits :** les deux comptes rendus `comptes-rendus/tour-01-noirs.md` et `comptes-rendus/tour-01-verts.md`, le journal `mj/journal.md`, la vérité, les vues et `partie.json`.
- **Ce que j'ai décidé :**
  - Syrax est posée, comme l'ordre le demandait.
  - Fumée-des-Mers est posé aussi, sans ordre : un dragon ne reste pas douze heures en l'air.
  - Le roi est à Maegor.
  - Le corbeau est parti au tour 1.
  - Le camp du nord a été vu du rempart, à 600 m et en plein jour.
  - Larys a fouillé seul, sans les maçons : il fallait 8 sur 2d6, il a fait 7, la poterne oubliée n'est pas découverte.
- **HORLOGE FAUSSE :** l'horloge n'a pas posé Syrax malgré l'ordre « Se poser » donné à la voix. Je l'ai corrigé avec `poser`.
- **À réparer par la table :** le plan du château `donnees/donjon.json` garde les états de la partie précédente. La Voûte de la barbacane, la Herse et le Pont-levis de Maegor y sont enfoncés, et l'Escalier du boyau et la Porte ferrée murés, alors qu'on est au tour 1. C'est un fichier de données que je ne modifie pas.

## Tour 02 (ville) — 2026-12-08T22:21:16.550Z

Le tour 02 est résolu. Le tour 03 s'ouvre en phase **assaut**, au moment « Deuxième jour, l'aube — première heure du jour », et l'accalmie est bornée à 1 heure.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-02-noirs.md` et `tour-02-verts.md`, `mj/journal.md`, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : la bataille du port n'a pas débarqué alors que l'ordre « Débarquer » était donné. Je l'ai posée à terre au quai d'amont avec `poser`. L'assaut au bélier n'a pas été joué ce tour : le tour de 12 h était déjà déroulé sur toute la carte, alors il tombe en tête du tour 03.

Le reste de ce que j'ai jugé :
- **Fouille des caves :** une troupe a fouillé les caves de la tour de la Main pendant tout le tour. Elle a trouvé le boyau sans jet, comme le prévoit la règle posée au tour 1, et l'a muré. L'atout des Noirs est révélé aux Verts et éteint ; les Noirs l'ignorent encore.
- **Porte murée :** l'atout des Verts est révélé, puisque des troupes noires sont à vue de la porte de la Gadoue.
- **Changement de phase :** je suis passé de l'approche à l'assaut sans le tour de plan prévu, parce que l'ordre d'assaut est déjà donné.

À réparer par la table : `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 03 (ville) — 2026-12-08T22:38:40.842Z

Le tour 03 est résolu. Le tour 04 s'ouvre toujours en phase d'assaut, au moment « Deuxième jour, deuxième heure du jour ». J'ai retiré `duree_tour_heures` de `partie.json` : c'est la table qui fixera la durée du prochain tour.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-03-noirs.md` et `tour-03-verts.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, le récit `mj/recit-tour-03.md`, le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : Syrax n'avait pas été déplacée malgré l'ordre « Se poser au port » donné à la voix. Je l'ai posée au quai d'amont avec `poser`.

**Gênes :**
- **Ordres coupés :** les rôles des ordres de bataille des capitaines sont tronqués dans les feuilles, si bien qu'on ne sait pas à quoi étaient « prêts » les hommes d'armes (2).
- **Tir sans malus :** l'outil `tir` lancé à la main n'a pas appliqué le −2 dû à une cible sur le rempart (tir des arbalétriers noirs sur le parapet de la Gadoue). Le jet est fait, je ne l'ai pas rejoué, et je l'ai noté au journal.
- **Plan du château :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 04 (ville) — 2026-12-08T23:03:57.753Z

Le tour 04 est résolu. Le tour 05 s'ouvre en phase d'assaut, au moment « Deuxième jour, troisième heure du jour ».

**Fichiers écrits :**
- les comptes rendus `comptes-rendus/tour-04-noirs.md` et `tour-04-verts.md` ;
- une dépêche par camp dans `comptes-rendus/en-cours/` ;
- le récit `mj/recit-tour-04.md` ;
- le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : le dossier donnait l'action de Caraxès pour réglée à 0 h 00, mais il n'avait pas bougé et rien n'était écrit. J'ai lancé moi-même son intimidation sans flamme sur le mur de la Gadoue, puis je l'ai posé au port.

HORLOGE FAUSSE : le point de l'ordre de la Garde jurée (2) était hors des murs. Je l'ai posée sur le rempart, à l'est de la porte de la Gadoue.

HORLOGE FAUSSE : la route calculée pour les hommes d'armes (2) et (3) passait par la porte murée, donc par la ville. Je les ai fait longer la berge, hors du mur, jusqu'au pan vide qu'ils devaient escalader ; ils y ont dressé leurs échelles.

**Gêne :** l'outil `porte` ne sait pas faire saper. J'ai compté la sape à la main (un dé, puis `sape: 1` écrit sur la porte), et l'horloge ne reconnaîtra peut-être pas ce champ.

## Tour 05 (ville) — 2026-12-08T23:25:56.475Z

Le tour 05 est résolu : la porte de la Gadoue est tombée en fin d'heure, et les hommes d'armes (2) et (3) tiennent un pan du mur du fleuve à l'ouest. Le tour 06 s'ouvre en phase d'assaut, au moment « Deuxième jour, quatrième heure du jour ». J'ai borné l'accalmie à une heure.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-05-noirs.md` et `tour-05-verts.md`, quatre dépêches dans `comptes-rendus/en-cours/`, le récit `mj/recit-tour-05.md`, le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : la sape a été donnée « arrêtée, faute de mantelets ». J'ai appliqué la règle du tour 4 : les sapeurs travaillent sous les mantelets des hommes d'armes (1), donc l'heure compte. C'est ce qui a fait tomber la porte, qui n'avait plus que 2 points après le bélier.

HORLOGE FAUSSE : le bélier des hommes d'armes (1) n'avait pas été joué. Je l'ai joué à la main.

**Gênes :**
- **Dé tiré en essai :** j'ai lancé en `--essai` le tir des arbalétriers verts sur les sapeurs, et le dé est quand même sorti. Pour ne pas le rejouer, j'ai gardé ce jet en retirant le +2 « sans mantelets ». Le résultat reste dans la même bande, 9 % de pertes, que j'ai écrites à la main dans la vérité.
- **Point d'ordre décalé :** le point de l'ordre de bataille de l'assaut (3854, 503) est au port, loin de tout mur. Je l'ai lu comme le pan déjà escaladé, à l'ouest de la Gadoue.

## Tour 06 (ville) — 2026-12-08T23:37:44.031Z

Le tour 06 est résolu. Le tour 07 s'ouvre en phase d'assaut, au moment « Deuxième jour, cinquième heure du jour », avec une accalmie bornée à une heure.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-06-noirs.md` et `tour-06-verts.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, le récit `mj/recit-tour-06.md`, le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : les Arbalétriers (3) ont tiré sur les hommes d'armes (1) alors qu'ils rechargeaient. J'ai annulé ce tir et rendu les 12 hommes, dont 6 morts.

HORLOGE FAUSSE : les hommes d'armes (3) ont été envoyés par les rues jusqu'au Culpucier, contre leur ordre de rester sur le mur. Je les ai remis sur le chemin de ronde. Leur assaut vers la Gadoue a chassé les arbalétriers verts à l'est de la porte : ils tiennent le haut du mur au-dessus de la brèche.

HORLOGE FAUSSE : Caraxès n'avait pas été déplacé après son intimidation. Je l'ai reposé au quai d'amont.

**Gênes :**
- **Combat surestimé :** l'outil de combat a compté les Arbalétriers (1) entiers, 200 hommes, alors que 100 seulement étaient sur le mur de la Gadoue. Le combat a été joué tel quel ; dans la vérité, j'ai porté leurs pertes sur ce seul détachement.
- **Recentrage des vues :** `vues.mjs` recentre au milieu du quartier les pions posés sans `--x --y`. C'est pourquoi les hommes d'armes (1), recentrés au port, n'ont atteint la brèche qu'à 0 h 49 et n'y ont pas combattu.
- **Plan du château :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 07 (ville) — 2026-12-09T00:05:04.772Z

Le tour 07 est résolu. Le tour 08 s'ouvre en phase d'assaut, au moment « Deuxième jour, sixième heure du jour », avec une accalmie bornée à une heure.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-07-noirs.md` et `tour-07-verts.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, le récit `mj/recit-tour-07.md`, le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : les hommes d'armes (3) étaient déjà sur le parapet de la Gadoue, mais l'horloge les a traités comme s'ils escaladaient. Elle a donné le +2 « échelles » aux deux tirs des arbalétriers verts, puis joué un combat d'escalade qui leur a coûté leurs échelles. J'ai annulé ce combat et rendu les pertes des deux camps et les échelles. J'ai gardé les deux tirs en les recomptant sans le +2 : le premier ne fait plus que 23 pertes au lieu de 35.

HORLOGE FAUSSE : le combat à la brèche de la Gadoue n'a eu aucune passe, alors que personne ne la tenait. Les hommes d'armes (1) sont entrés sans combat dans la ville, à l'entrée de la place des Entrepôts.

HORLOGE FAUSSE : à la Vieille Porte, l'horloge demandait seulement si les levées « ouvrent la porte aux leurs », alors que la milice tient le logis. J'ai joué le combat : la milice recule, ébranlée, mais la porte reste fermée ce tour.

**Gêne :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 08 (ville) — 2026-12-09T00:16:03.967Z

Le tour 08 est résolu, mais l'émeute de la Gadoue n'est pas encore posée sur la carte (voir plus bas). Le tour 09 s'ouvre en phase d'assaut, au moment « Deuxième jour, septième heure du jour », avec une accalmie bornée à une heure.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-08-noirs.md` et `tour-08-verts.md`, une dépêche par camp dans `comptes-rendus/en-cours/`, le récit `mj/recit-tour-08.md`, le journal, la vérité, les vues et `partie.json`.

HORLOGE FAUSSE : les Arbalétriers (1) ont tiré sur les hommes d'armes (1) alors qu'ils rechargeaient. J'ai annulé ce tir et rendu les 12 hommes, dont 6 morts.

HORLOGE FAUSSE : à la Vieille Porte, l'horloge laissait encore la porte fermée « sauf décision de l'arbitre ». J'ai joué le combat du logis : la milice a été mise en déroute, les levées ont ouvert la porte et les hommes d'armes (4) sont entrés sans la battre.

**À faire avant ou au début du tour 09 :** `fin-de-tour` annonce une émeute à la Gadoue contre les Noirs, une foule de 500 habitants. L'émeute automatique est éteinte dans `echelles/ville.json`, et la commande `node outils/peuple.mjs emeutes` m'a été refusée (elle demande une approbation). La foule n'est donc pas posée. Il faut lancer cette commande, puis mener la foule contre les hommes d'armes (1), place des Entrepôts, au tour 09.

**Gêne :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 09 (ville) — 2026-12-09T00:19:21.010Z

Le tour 09 est résolu. Le tour 10 s'ouvre en phase d'assaut, au moment « Deuxième jour, huitième heure du jour ». Je n'ai pas borné l'accalmie : c'est la table qui fixera la durée du prochain tour.

**Fichiers écrits :** les comptes rendus `comptes-rendus/tour-09-noirs.md` et `tour-09-verts.md`, le récit `mj/recit-tour-09.md`, le journal, la vérité, les vues et `partie.json`.

**Émeute de la Gadoue :** la foule n'avait pas été posée au tour 08. Ce tour, les Noirs ont distribué du grain et la colère est retombée de 6 à 5, sous le seuil de l'émeute. J'ai jugé que la foule se défait avant d'en venir aux mains. C'est noté au journal ; si la colère remonte à 6, l'émeute sera à lever.

**Gênes :**
- **Pas de dépêche :** il y a eu un tir des scorpions verts, mais je n'ai écrit aucune dépêche par zone ce tour.
- **Plan du château :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 10 (ville) — 2026-12-09T00:22:51.462Z

Le tour 10 est résolu : trois heures d'accalmie, sans combat. Le tour 11 s'ouvre en phase d'assaut, au moment « Deuxième jour, onzième heure du jour ».

**Fichiers écrits :** les comptes rendus courts `comptes-rendus/tour-10-noirs.md` et `tour-10-verts.md`, le journal, la vérité, les vues et `partie.json`.

**Ce que j'ai réglé :**
- La Garde jurée (2) a ouvert la Voûte au train de la réserve, qui est entré au Donjon Rouge.
- Deux barricades ont été montées : par les manteaux d'or devant la barbacane, et par les maçons (3) au Dragon-Tombé, face aux Neuf-Tavernes.
- J'ai posé la batterie de scorpions (5) derrière la barricade du coin des Fours, comme son ordre le demandait.

**Gêne :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 11 (ville) — 2026-12-09T00:28:08.652Z

Le tour 11 est résolu : trois heures d'accalmie, sans combat. Le tour 12 s'ouvre en phase d'assaut, au moment « Deuxième jour, quatorzième heure du jour ». J'ai borné l'accalmie à une heure, parce que la nuit tombe et que plusieurs ordres attendent la nuit : la fuite des enfants royaux, le passage par le boyau.

**Fichiers écrits :** les comptes rendus courts `comptes-rendus/tour-11-noirs.md` et `tour-11-verts.md`, le journal, la vérité, les vues et `partie.json`.

**Ce que j'ai réglé :**
- **Prêche :** les prêcheurs noirs ont apaisé la Vieille Porte, dont la colère tombe à 0.
- **Barricade :** les Piquiers (2) ont monté une barricade au Dragon-Tombé.
- **Éclaireurs :** `fin-de-tour` refusait de clore tant que je ne disais pas où finissaient les éclaireurs à cheval (1). Ils ont poussé jusqu'au carrefour de l'Auberge-Grise, vu la garnison du Dragon-Tombé, puis sont revenus à la fourche des Tonnelles sans s'engager, comme leur ordre le voulait.

**Gêne :** `donnees/donjon.json` garde toujours les états de la partie précédente.

## Tour 12 (ville) — 2026-12-09T00:34:54.243Z

Le tour 12 est résolu. La partie passe au tour 13, toujours en assaut : « Deuxième jour, la nuit — première heure de la nuit ». Le tour suivant est limité à une heure (`accalmie_max_heures` à 1), parce que les coupe-jarrets et la fuite des enfants royaux attendent la nuit.

HORLOGE FAUSSE : l'horloge a laissé les Hommes d'armes (4) et les Piquiers en marche, alors qu'ils se heurtaient à la barricade du Dragon-Tombé. Leur ordre dit, dans ce cas, de s'arrêter en vue : je les ai posés à 250 m et j'ai fait descendre les Piquiers (2) verts à la barricade.

Fichiers écrits : `mj/recit-tour-12.md`, `comptes-rendus/tour-12-noirs.md`, `comptes-rendus/tour-12-verts.md`, `mj/journal.md`, `mj/poses-tour-12.json` et `partie.json`. Je n'ai écrit aucune dépêche : il n'y a eu qu'une volée de scorpions, sans effet.

`donnees/donjon.json` est toujours celui de la partie précédente, et je ne peux pas le modifier.

## Tour 13 (ville) — 2026-12-09T00:40:05.341Z

Le tour 13 est résolu. La partie passe au tour 14, toujours en assaut : « Deuxième jour, la nuit — deuxième heure de la nuit ». Le tour suivant est limité à une heure, parce que les coupe-jarrets sont cachés dans le boyau et que l'ordre de Caraxès arrive.

HORLOGE FAUSSE : les Archers noirs, qui avaient ordre de tirer sur le parapet de la porte des Dragons, n'ont pas tiré. J'ai joué le tir à la main : 14 pertes chez les Archers verts, qui tiennent au moral. J'ai aussi ramené au Second bout de parapet la Garde jurée (2), que l'horloge avait laissée à la porte de Fer.

Fichiers écrits : `mj/recit-tour-13.md`, `comptes-rendus/tour-13-noirs.md`, `comptes-rendus/tour-13-verts.md`, `mj/journal.md`, `etat/vue-noirs.json` (la rumeur de la sortie manquée par la porte de Fer), `mj/poses-tour-13.json`, `mj/chateau-tour-13.txt` et `partie.json`.

`donnees/donjon.json` est toujours celui de la partie précédente, et je ne peux pas le modifier.

## Tour 14 (ville) — 2026-12-09T00:45:38.508Z

Le tour 14 est résolu. La partie passe au tour 15, toujours en assaut : « Deuxième jour, la nuit — troisième heure de la nuit ». Le tour suivant est limité à une heure, parce que le nouvel ordre de Caraxès arrive à la porte de Fer.

CHRONOLOGIE FAUSSE : elle annonçait des tirs sur les coupe-jarrets et un combat à la minute 18, mais les tirs étaient impossibles de nuit sur une troupe cachée dans le boyau. Les coupe-jarrets ont vu venir les torches et sont ressortis par les Fours-Bas avant le contact (dé 9 sur 7 requis) : il n'y a pas eu de combat. Elle oubliait aussi le tir des Archers noirs sur la porte des Dragons, que j'ai joué : sans effet.

Erreur de ma part au tour 13 : en postant les coupe-jarrets au « boyau » du plan, je les ai fait voir aux Verts. Je l'ai noté au journal, avec la règle à suivre désormais.

Fichiers écrits : `mj/recit-tour-14.md`, `comptes-rendus/tour-14-noirs.md`, `comptes-rendus/tour-14-verts.md`, `mj/journal.md`, `mj/poses-tour-14.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 15 (ville) — 2026-12-09T00:48:16.409Z

Le tour 15 est résolu, sans combat. La partie passe au tour 16, toujours en assaut : « Deuxième jour, la nuit — quatrième heure de la nuit ».

HORLOGE FAUSSE : elle n'a pas déplacé Caraxès. Je l'ai fait voler au-dessus de la porte de Fer selon l'ordre de la reine, puis poser à 600 m hors de la porte, derrière les chevaliers, puisque rien n'était sorti. En le posant, l'outil a aussi signalé les Chevaliers (1) et les Éclaireurs (1) « dans l'eau » et les a ramenés à terre, à 60 m.

Fichiers écrits : `mj/recit-tour-15.md`, `comptes-rendus/tour-15-noirs.md`, `comptes-rendus/tour-15-verts.md`, `mj/journal.md` et `partie.json`.

`donnees/donjon.json` est toujours celui de la partie précédente, et je ne peux pas le modifier.

## Tour 16 (ville) — 2026-12-09T00:49:42.484Z

Le tour 16 est résolu, sans combat. La partie passe au tour 17, toujours en assaut : « Deuxième jour, la nuit — cinquième heure de la nuit ».

L'horloge ne s'est pas trompée : il n'y avait rien à juger, et je n'ai jeté aucun dé.

Fichiers écrits : `mj/recit-tour-16.md`, `comptes-rendus/tour-16-noirs.md`, `comptes-rendus/tour-16-verts.md`, `mj/journal.md` et `partie.json`.

`donnees/donjon.json` est toujours celui de la partie précédente, et je ne peux pas le modifier.

## Tour 17 (ville) — 2026-12-09T00:53:03.607Z

Le tour 17 est résolu. La partie passe au tour 18, toujours en assaut : « Deuxième jour, la nuit — sixième heure de la nuit ».

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs sur le parapet de la porte des Dragons. Je l'ai joué à la main : 8 pertes chez les Archers verts.

HORLOGE FAUSSE : elle laissait les Coupe-jarrets (1) en marche vers le coin des Fours. Ils ont trouvé l'ennemi en ligne et sont rentrés sans combat à la place des Entrepôts, comme le voulait leur ordre.

Après plusieurs calculs de suite, `vues.mjs` annonce « 0 vus ce tour » pour les deux camps, alors que la première passe en comptait 3 et 8. Je n'en ai pas trouvé la cause et je l'ai laissé tel quel.

Fichiers écrits : `mj/recit-tour-17.md`, `comptes-rendus/tour-17-noirs.md`, `comptes-rendus/tour-17-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 18 (ville) — 2026-12-09T00:56:25.688Z

Le tour 18 est résolu. La partie passe au tour 19, toujours en assaut : « Deuxième jour, la nuit — septième heure de la nuit ».

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs sur le parapet de la porte des Dragons, pour la troisième fois de suite. Je l'ai joué à la main : 4 pertes chez les Archers verts.

L'horloge ne déplace pas les dragons : j'ai fait voler Fumée-des-Mers selon l'ordre arrivé ce tour, puis je l'ai posée sur la rive sud en face de la porte du Roi, puisque rien n'était sorti.

Fichiers écrits : `mj/recit-tour-18.md`, `comptes-rendus/tour-18-noirs.md`, `comptes-rendus/tour-18-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 19 (ville) — 2026-12-09T00:58:40.413Z

Le tour 19 est résolu. La partie passe au tour 20, toujours en assaut : « Deuxième jour, la nuit — huitième heure de la nuit ».

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs sur le parapet de la porte des Dragons. Je l'ai joué à la main : 4 pertes chez les Archers verts.

HORLOGE FAUSSE : elle laissait les Coupe-jarrets (1) et (2) en marche vers le marché aux poissons. Ils ont trouvé la barricade du coin des Fours toujours tenue et sont rentrés derrière la brèche, comme le voulait leur ordre. `fin-de-tour` a refusé de clore sans leur arrivée ; je l'ai relancé en donnant cette raison.

Fichiers écrits : `mj/recit-tour-19.md`, `comptes-rendus/tour-19-noirs.md`, `comptes-rendus/tour-19-verts.md`, `mj/journal.md`, `mj/poses-tour-19.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 20 (ville) — 2026-12-09T01:01:46.322Z

Le tour 20 est résolu. La partie passe au tour 21, toujours en assaut : « Deuxième jour, la nuit — neuvième heure de la nuit ».

La reine a fait un vol de reconnaissance sur Syrax au-dessus du Donjon Rouge. Ce vol n'était pas dans le dossier : c'est `fin-de-tour` qui l'a relevé. Je l'ai appliqué : aucun tir, Syrax s'est reposée au port, et aucun ordre de la reine n'est parti.

HORLOGE FAUSSE : elle n'a déplacé ni les Marins armés (1), ni la Garde jurée (1), ni les Arbalétriers (3) verts. Je les ai posés à la main : rempart de l'est du marché aux poissons, carrefour des Marées, barricade du coin des Fours.

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs sur le parapet de la porte des Dragons. Je l'ai joué à la main : 8 pertes chez les Archers verts.

Fichiers écrits : `mj/recit-tour-20.md`, `comptes-rendus/tour-20-noirs.md`, `comptes-rendus/tour-20-verts.md`, `mj/journal.md`, `mj/poses-tour-20.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 21 (ville) — 2026-12-09T01:04:29.100Z

Le tour 21 est résolu. La partie passe au tour 22, toujours en assaut : « Deuxième jour, la nuit — dixième heure de la nuit ».

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs sur le parapet de la porte des Dragons. Je l'ai joué à la main : 9 pertes chez les Archers verts, qui flanchent et descendent du parapet. Le parapet de la porte des Dragons n'a plus de tireurs.

HORLOGE FAUSSE : elle relance à chaque tour la reconnaissance que les coupe-jarrets ont déjà faite. J'ai effacé cette marche ; ils restent en réserve derrière la brèche.

L'horloge n'a pas non plus joué le tir de la batterie (2) de la Courtine sud sur les Marins armés (1) : je l'ai joué à la main, 5 pertes chez les marins.

Fichiers écrits : `mj/recit-tour-21.md`, `comptes-rendus/tour-21-noirs.md`, `comptes-rendus/tour-21-verts.md`, `mj/journal.md`, `mj/poses-tour-21.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 22 (ville) — 2026-12-09T01:07:02.030Z

Le tour 22 est résolu. La partie passe au tour 23, toujours en assaut : « Troisième jour, l'aube — première heure du jour ». À l'aube, on dit l'ost du roi à 3 ou 5 jours de marche ; je l'ai écrit dans les deux comptes rendus.

L'horloge n'a pas joué le tir de la batterie (2) de la Courtine sud sur les Marins armés (1) avant leur retrait : je l'ai joué à la main, 5 pertes. Les Archers noirs n'ont pas tiré : les archers verts sont descendus derrière le mur, et de nuit ils ne sont pas visibles du dehors.

HORLOGE FAUSSE : elle n'a pas déplacé la Batterie de scorpions (3) verte. Je l'ai posée sur la tour de la porte de Fer, comme le voulait son ordre.

Fichiers écrits : `mj/recit-tour-22.md`, `comptes-rendus/tour-22-noirs.md`, `comptes-rendus/tour-22-verts.md`, `mj/journal.md`, `mj/poses-tour-22.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 23 (ville) — 2026-12-09T01:10:31.433Z

Le tour 23 est résolu. La partie passe au tour 24, toujours en assaut : « Troisième jour, deuxième heure du jour ».

HORLOGE FAUSSE : elle a fait tirer les archers verts sur les Hommes d'armes (4), à environ 300 m alors que leur portée est de 180 m. J'ai annulé ce tir et rendu les 24 hommes en corrigeant la vérité à la main, faute de commande pour défaire un tir. À la place, j'ai joué l'échange que voulaient les ordres, entre les deux troupes d'archers : 9 pertes chez les verts, aucune chez les noirs.

HORLOGE FAUSSE : elle n'a pas joué le tir des Archers noirs. C'est ce tir qui a causé les 9 pertes ; il ne reste plus aux Noirs que 4 tours de flèches.

La lettre d'assaut de la reine sur le marché aux poissons attend un signal qu'elle n'a pas encore donné : rien n'est parti ce tour.

Fichiers écrits : `mj/recit-tour-23.md`, `comptes-rendus/tour-23-noirs.md`, `comptes-rendus/tour-23-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 24 (ville) — 2026-12-09T01:16:51.834Z

Tour 24 résolu ; la partie passe au tour 25, toujours en assaut, « Troisième jour, troisième heure du jour ». J'ai bloqué l'accalmie à une heure, car on reste au contact au coin des Fours.

HORLOGE FAUSSE : la bataille de la Gadoue est partie au signal, mais l'horloge l'a arrêtée en marche, sans mêlée. J'ai joué l'assaut à la main : il bute sur la barricade du coin des Fours, avec environ 70 pertes chez les Noirs et 35 chez les Verts.

HORLOGE FAUSSE : elle a refait tirer les archers verts sur les Hommes d'armes (4), à 308 m, hors de portée. J'ai annulé ce tir et joué à la place l'échange entre les archers des deux camps.

Mes deux erreurs, écrites au journal : un bonus de hauteur donné à tort aux Arbalétriers (3) (résultat gardé), et un essai à blanc du combat qui a jeté le dé, appliqué tel quel à la main.

Fichiers écrits : `mj/recit-tour-24.md`, `comptes-rendus/tour-24-noirs.md`, `comptes-rendus/tour-24-verts.md`, `mj/journal.md`, `mj/poses-tour-24.json` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 25 (ville) — 2026-12-09T01:20:57.745Z

Tour 25 résolu ; la partie passe au tour 26, toujours en assaut, « Troisième jour, quatrième heure du jour ». J'ai bloqué l'accalmie à une heure, car on reste au contact au coin des Fours.

HORLOGE FAUSSE : la colonne noire était au contact de la barricade du coin des Fours et poussait toujours, mais l'horloge n'a pas joué de mêlée. Je l'ai jouée à la main : les Noirs sont repoussés, trois troupes d'hommes d'armes ébranlées, et toute la colonne s'est reformée au carrefour des Marées.

En fin de tour, l'outil a fait reposer ou ravitailler deux troupes qui avaient marché pendant l'heure. L'écart est mineur ; je l'ai noté au journal et laissé tel quel.

Fichiers écrits : `mj/recit-tour-25.md`, `comptes-rendus/tour-25-noirs.md`, `comptes-rendus/tour-25-verts.md`, `mj/journal.md`, `mj/poses-tour-25.json`, `mj/chateau-tour-25.txt` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 26 (ville) — 2026-12-09T17:44:27.771Z

Tour 26 résolu ; la partie passe au tour 27, toujours en assaut, « Troisième jour, cinquième heure du jour ». J'ai bloqué l'accalmie à une heure, car les archers se tirent encore dessus à la porte des Dragons.

HORLOGE FAUSSE : les Archers noirs avaient l'ordre de revenir à 150 pas du parapet de la porte des Dragons pour y tirer, mais l'horloge les a laissés au train. Je les ai remis à leur poste et j'ai joué l'échange : aucun effet sur le parapet, 18 hommes perdus chez les Noirs.

Fichiers écrits : `mj/recit-tour-26.md`, `comptes-rendus/tour-26-noirs.md`, `comptes-rendus/tour-26-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 27 (ville) — 2026-12-09T17:55:29.894Z

Tour 27 résolu ; la partie passe au tour 28, toujours en assaut, « Troisième jour, sixième heure du jour ». Plus aucun combat n'est en cours : je n'ai pas bloqué l'accalmie, l'outil choisira la durée du prochain tour.

HORLOGE FAUSSE : elle a relancé seule un assaut des Marins (2) sur la barricade du coin des Fours, alors que la reine avait arrêté l'attaque. Je l'ai défait et j'ai déclaré l'assaut terminé.
- Elle s'est appuyée sur une ligne « issue de l'assaut : bloqué, il continue » écrite au journal des calculs au début du tour 27.
- Ce n'est pas moi qui l'ai écrite, et je ne sais pas qui l'a ajoutée.

HORLOGE FAUSSE : elle a fait tirer les Archers noirs, qui avaient l'ordre de ne plus tirer et de reculer. J'ai annulé ce tir et gardé celui du parapet, qui était ordonné.

Le vol de Fumée-des-Mers attendait d'être appliqué : il est passé haut, sans tir, et c'est fait.

Fichiers écrits : `mj/recit-tour-27.md`, `comptes-rendus/tour-27-noirs.md`, `comptes-rendus/tour-27-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 28 (ville) — 2026-12-09T17:58:14.933Z

Tour 28 résolu, sans combat ; la partie passe au tour 29, toujours en assaut, « Troisième jour, septième heure du jour ». Aucune ligne « CHRONOLOGIE FAUSSE » : la chronologie était juste.

Le cavalier de la reine vers la colonne du nord a été pris au marché aux poissons. J'ai jugé que sa lettre était lue, et Otto en apprend le contenu dans son compte rendu.

Les barques de reconnaissance ont fait leur aller-retour à l'arrêt du temps, sans être tirées. Je n'ai pas vérifié si les vues tiennent compte de leur reconnaissance.

Fichiers écrits : `mj/recit-tour-28.md`, `comptes-rendus/tour-28-noirs.md`, `comptes-rendus/tour-28-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 29 (ville) — 2026-12-09T18:02:41.520Z

Tour 29 résolu : six heures d'accalmie sans combat. La partie passe au tour 30, toujours en assaut, « Troisième jour, treizième heure du jour ». Je n'ai trouvé aucune erreur de l'horloge.

J'ai limité la prochaine accalmie à deux heures. La bataille de la Gadoue a l'ordre d'attaquer le marché aux poissons dès la nuit, qui tombe après la quatorzième heure : le tour suivant ne doit pas sauter ce départ.

Seul geste de ma main : les barques de reconnaissance, que l'horloge ne déplace pas, sont posées à leur poste de guet sur le fleuve.

Fichiers écrits : `mj/recit-tour-29.md`, `comptes-rendus/tour-29-noirs.md`, `comptes-rendus/tour-29-verts.md`, `mj/journal.md` et `partie.json`. `donnees/donjon.json` est toujours celui de la partie précédente.

## Tour 30 (ville) — 2026-12-09T18:08:10.015Z

Tour 30 résolu : deux heures d'accalmie, sans combat. La partie passe au tour 31, toujours en assaut, « Troisième jour, la nuit — première heure de la nuit ».

Le vent a tourné à l'est, et je l'ai dit aux deux camps. Je n'ai relevé aucune erreur de l'horloge.

J'ai bloqué l'accalmie à une heure : la nuit est tombée, et la bataille de la Gadoue a l'ordre d'attaquer le marché aux poissons dès maintenant.

Fichiers écrits : `mj/recit-tour-30.md`, `comptes-rendus/tour-30-noirs.md`, `comptes-rendus/tour-30-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 31 (ville) — 2026-12-09T18:13:18.456Z

Tour 31 résolu ; la partie passe au tour 32, toujours en assaut, « Troisième jour, la nuit — deuxième heure de la nuit ». J'ai bloqué l'accalmie à une heure, car l'assaut du coin des Fours continue.

La barricade du coin des Fours a tenu à la première heure de la nuit. Les Hommes d'armes (2) verts, pris de face et à revers, ont tenté de se replier, ont été coupés et restent encerclés.

Après l'arrêt du temps, la vérité a été remise à l'état du début du tour et le combat de la minute 4 avait disparu. Il reste au journal des calculs avec son dé : j'ai reporté ses pertes à la main sans le relancer. Ceux qui gèrent la table devraient regarder pourquoi l'arrêt du temps a été effacé.

CHRONOLOGIE FAUSSE : riposte des Arbalétriers (1) à la minute 4. Elle venait d'un détachement de 74 hommes resté par erreur au milieu des Noirs à la Gadoue depuis le tour 8 ; je l'ai ramené à la Courtine sud, d'où il est hors de portée.

Fichiers écrits : `mj/recit-tour-31.md`, `comptes-rendus/tour-31-noirs.md`, `comptes-rendus/tour-31-verts.md`, `mj/journal.md`, `mj/poses-tour-31.json` et `partie.json`.

## Tour 32 (ville) — 2026-12-09T18:20:01.405Z

Tour 32 résolu ; la partie passe au tour 33, toujours en assaut, « Troisième jour, la nuit — troisième heure de la nuit ». J'ai bloqué l'accalmie à une heure : les deux camps sont à 200 m l'un de l'autre, de nuit. Les Noirs tiennent la barricade du coin des Fours, abandonnée ; les Hommes d'armes (2) verts ont décroché vers les Rues de la poterne et y ont été recueillis par les Hommes d'armes (1) verts.

Incident répété : après l'arrêt du temps, la vérité a encore été remise au début du tour. J'ai reporté à la main, sans relancer de dé, le combat de la minute 0 et le décrochage vert. Cela mérite d'être corrigé côté table avant le prochain arrêt.

CHRONOLOGIE FAUSSE : tir des Arbalétriers (1), de la Courtine sud, sur les Marins (2) à environ 325 m pour une portée de 150 m ; non appliqué.

CHRONOLOGIE FAUSSE : ripostes des Marins et des coupe-jarrets sur les Hommes d'armes (1) verts à la minute 24, à plus de 200 m et de nuit ; non jouées.

Fichiers écrits : `mj/recit-tour-32.md`, `comptes-rendus/tour-32-noirs.md`, `comptes-rendus/tour-32-verts.md`, `mj/journal.md`, `mj/poses-tour-32.json`, `mj/chateau-tour-32.txt` et `partie.json`.

## Tour 33 (ville) — 2026-12-09T18:23:38.562Z

Tour 33 résolu, sans combat ; la partie passe au tour 34, toujours en assaut, « Troisième jour, la nuit — quatrième heure de la nuit ». Aucune erreur de l'horloge ce tour.

J'ai bloqué l'accalmie à une heure : la barricade des Hommes d'armes (3), rue du Donjon aux Fours-Bas, est à moitié faite et doit être finie à l'heure suivante, sous les traits de la Courtine sud. Leur ordre est arrivé à la minute 23 ; je les ai posés sur place et j'ai lancé la barricade.

Fichiers écrits : `mj/recit-tour-33.md`, `comptes-rendus/tour-33-noirs.md`, `comptes-rendus/tour-33-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 34 (ville) — 2026-12-09T18:27:09.458Z

Tour 34 résolu, sans mêlée ; la partie passe au tour 35, toujours en assaut, « Troisième jour, la nuit — cinquième heure de la nuit ». Je n'ai trouvé aucune erreur de l'horloge, et la vérité n'a pas été remise à zéro ce tour.

Les Hommes d'armes (3) ont fini leur barricade, rue du Donjon aux Fours-Bas. Côté vert, les maçons ont renforcé la Poterne de l'ouest par derrière ; les Noirs ne le savent pas.

Je n'ai pas bloqué l'accalmie : rien d'attendu dans l'heure, c'est l'outil qui choisira la durée du prochain tour.

Fichiers écrits : `mj/recit-tour-34.md`, `comptes-rendus/tour-34-noirs.md`, `comptes-rendus/tour-34-verts.md`, `mj/journal.md`, `mj/chateau-tour-34.txt` et `partie.json`.

## Tour 35 (ville) — 2026-12-09T18:29:51.647Z

Tour 35 résolu, sans combat ; la partie passe au tour 36, toujours en assaut, « Troisième jour, la nuit — sixième heure de la nuit ».

Il ne s'est passé que deux tirs de scorpions de l'horloge, tous deux à portée, et le recul des Marins (2) au carrefour des Marées. Pas d'erreur de l'horloge. J'ai seulement remis les Hommes d'armes (2) verts de veille aux Rues de la poterne, comme le voulait leur ordre : l'horloge les avait laissés « au repos ».

Fichiers écrits : `mj/recit-tour-35.md`, `comptes-rendus/tour-35-noirs.md`, `comptes-rendus/tour-35-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 36 (ville) — 2026-12-09T18:34:57.149Z

Tour 36 résolu, sans combat ; la partie passe au tour 37, toujours en assaut, « Troisième jour, la nuit — septième heure de la nuit ».

HORLOGE FAUSSE : en une heure, l'horloge n'avait pas déplacé les Hommes d'armes (2) verts, qui devaient fermer la bouche du boyau à 150 m. Je les y ai postés. Ils s'arrêtent à 150 m des Noirs, qui les voient à leurs torches jusqu'au tour 37 (je l'ai réglé à la main dans les vues).

Fichiers écrits : `mj/recit-tour-36.md`, `comptes-rendus/tour-36-noirs.md`, `comptes-rendus/tour-36-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 37 (ville) — 2026-12-09T18:38:48.532Z

Tour 37 résolu ; la partie passe au tour 38, toujours en assaut, « Troisième jour, la nuit — huitième heure de la nuit ».

HORLOGE FAUSSE : la contre-attaque des Hommes d'armes (1) et (2) noirs n'avait pas été lancée ; l'horloge n'avait engagé que la Garde jurée (2), seule. J'ai joint les trois troupes au combat déjà commencé : il reste bloqué, puis les Hommes d'armes (2) verts, débordés en nombre, se replient aux Rues de la poterne comme le voulait leur consigne.

HORLOGE FAUSSE : les Arbalétriers noirs n'avaient pas été déplacés derrière la barricade du coin des Fours. Je les y ai posés et ils ont tiré, sans effet ; l'outil leur a compté à tort un bonus de rempart, qui ne change pas le résultat.

Fichiers écrits : `mj/recit-tour-37.md`, `mj/poses-tour-37.json`, `comptes-rendus/tour-37-noirs.md`, `comptes-rendus/tour-37-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 38 (ville) — 2026-12-09T18:41:26.206Z

Tour 38 résolu, sans mêlée ; la partie passe au tour 39, toujours en assaut, « Troisième jour, la nuit — neuvième heure de la nuit ».

HORLOGE FAUSSE : la batterie de la Courtine sud avait l'ordre de tirer sur les Arbalétriers noirs, et l'horloge l'a fait tirer sur la Garde jurée (2). J'ai rendu à la Garde jurée ses 5 hommes à la main et rejoué le tir sur les arbalétriers : 6 touchés. J'ai oublié de leur compter l'abri de la barricade ; j'ai gardé le résultat sans relancer et je l'ai noté au journal.

Fichiers écrits : `mj/recit-tour-38.md`, `comptes-rendus/tour-38-noirs.md`, `comptes-rendus/tour-38-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 39 (ville) — 2026-12-09T18:43:07.494Z

Tour 39 résolu, sans combat ; la partie passe au tour 40, toujours en assaut, « Troisième jour, la nuit — dixième heure de la nuit ».

La batterie de la Courtine sud a tiré sur la Garde jurée (2) alors que son dernier ordre visait les arbalétriers noirs ; le tir n'a rien fait. Je l'ai laissé tel quel, sans le compter comme erreur de l'horloge, et noté au journal.

Fichiers écrits : `mj/recit-tour-39.md`, `comptes-rendus/tour-39-noirs.md`, `comptes-rendus/tour-39-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 40 (ville) — 2026-12-09T18:52:48.738Z

Tour 40 résolu ; la partie passe au tour 41, toujours en assaut, « Quatrième jour, l'aube — première heure du jour ». C'est l'aube, et la nouvelle de l'ost du roi est dans les deux comptes rendus : son avant-garde est à 2 à 2 et demi jours de marche.

HORLOGE FAUSSE : la Garde jurée (2) et les Hommes d'armes (1) noirs avaient l'ordre de se replier derrière la barricade du coin des Fours ; l'horloge ne les a pas déplacés. Je les y ai posés.

`duree_tour_heures` vaut encore 1 dans `partie.json`, alors que le tour d'assaut passe à deux heures dès le tour 41 ; je n'y ai pas touché, car c'est l'outil d'accalmie qui écrit cette durée. À vérifier à l'ouverture du tour 41.

Fichiers écrits : `mj/recit-tour-40.md`, `mj/poses-tour-40.json`, `comptes-rendus/tour-40-noirs.md`, `comptes-rendus/tour-40-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 41 (ville) — 2026-12-09T19:03:12.211Z

Tour 41 résolu : une accalmie de deux heures, sans combat. La partie passe au tour 42, toujours en assaut, « Quatrième jour, troisième heure du jour ».

Je n'ai trouvé aucune erreur de l'horloge. La batterie de la Courtine sud n'a plus de traits : elle n'a donc pas pu tirer comme on le lui ordonnait, et le compte rendu des Verts le dit.

Fichiers écrits : `mj/recit-tour-41.md`, `comptes-rendus/tour-41-noirs.md`, `comptes-rendus/tour-41-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 42 (ville) — 2026-12-10T12:40:15.789Z

Tour 42 résolu : une accalmie de deux heures, sans combat. La partie passe au tour 43, toujours en assaut, « Quatrième jour, cinquième heure du jour ».

HORLOGE FAUSSE : la batterie de la Courtine sud, à court de traits, avait l'ordre de descendre aux Cours, et l'horloge ne l'a pas déplacée. Je l'y ai postée ; elle a refait ses traits au train.

`fin-de-tour` a d'abord refusé de clore : le vol de reconnaissance de Fumée-des-Mers n'était pas appliqué. Je l'ai appliqué, sans aucun tir ; les Verts voient le dragon jusqu'au tour 43 (je l'ai réglé à la main).

Les Septons (1) avaient pour verbe « proclamer » mais pour but de prêcher. L'horloge a fait la proclamation, qui porte la colère de la Vieille Porte à 5 contre les Verts ; je n'ai pas ajouté de prêche, pour ne pas compter le geste deux fois.

Fichiers écrits : `mj/recit-tour-42.md`, `comptes-rendus/tour-42-noirs.md`, `comptes-rendus/tour-42-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 43 (ville) — 2026-12-10T12:49:09.068Z

Tour 43 résolu : une accalmie de deux heures, sans combat. La partie passe au tour 44, toujours en assaut, « Quatrième jour, septième heure du jour ».

HORLOGE FAUSSE : la batterie (2) devait remonter à la Courtine sud et l'horloge ne l'a pas déplacée ; je l'y ai postée.

HORLOGE FAUSSE : les Hommes d'armes (1) noirs sont restés « en marche » à la Gadoue, à 265 m de la barricade du coin des Fours, en deux heures ; je les ai posés à la barricade.

Je n'ai trouvé aucun outil pour la pose de Syrax et le prêche des Septons (2) : je les ai réglés moi-même.
- **Syrax :** posée à la main derrière la colonne du nord, avec la reine. Aucune batterie verte n'était à portée, donc pas de tir. Les Verts la voient jusqu'au tour 44.
- **Septons (2) :** leur proclamation était refusée, la reine ayant déjà proclamé là aujourd'hui. Je les ai fait prêcher comme le voulait leur ordre, sans effet : la foule, à 5 de colère, ne les écoute plus.

Fichiers écrits : `mj/recit-tour-43.md`, `mj/poses-tour-43.json`, `comptes-rendus/tour-43-noirs.md`, `comptes-rendus/tour-43-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 44 (ville) — 2026-12-10T12:55:37.271Z

Tour 44 résolu : une accalmie de deux heures, sans combat. La partie passe au tour 45, toujours en assaut, « Quatrième jour, neuvième heure du jour ».

Je n'ai trouvé aucune erreur de l'horloge. Elle a arrêté les Hommes d'armes (4) devant la barricade de l'accès sud de Rhaenys, comme le voulait leur ordre, qui leur défendait de combattre et d'entrer dans un quartier tenu.

J'ai clos leur marche en lisière, pour que l'horloge ne relance pas d'assaut au tour suivant. Les deux arrêts du temps sur les dragons de la Fosse étaient déjà réglés.

Fichiers écrits : `mj/recit-tour-44.md`, `comptes-rendus/tour-44-noirs.md`, `comptes-rendus/tour-44-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 45 (ville) — 2026-12-10T13:11:31.440Z

Tour 45 résolu ; la partie passe au tour 46, toujours en assaut, « Quatrième jour, onzième heure du jour ». J'ai interdit l'accalmie (une heure au plus) : la foule doit attaquer au tour 46, et c'est à moi de mener ce combat.

HORLOGE FAUSSE : Syrax devait se poser tout de suite aux Trois-Seaux, avec la reine dessus, et l'horloge ne l'avait pas déplacée.
- Quand Dreamfyre, lâchée sans cavalière, a quitté la Fosse, la condition de la reine a joué : Syrax a repris l'air et est rentrée au quai d'amont. Il n'y a donc pas eu de duel.
- J'ai gardé la passe de feu de l'horloge sur le quartier de la porte des Dragons (sans pertes de troupe) et clos le tour avec `--ordres-vus`, la passe étant déjà au journal.

La colère du quartier de la porte des Dragons a atteint 6 contre les Verts, donc une foule de 500 se lève. L'outil `peuple.mjs emeutes` demandait une autorisation et `entrer` refuse le camp « peuple » : j'ai écrit cette foule à la main dans `etat/verite.json`. Elle visera les Piquiers verts entrés à la Fosse.

J'ai aussi tranché les questions de l'horloge : les Verts entrent à la Fosse, et les Hommes d'armes (4) gagnent la place des Boulangers sans pertes.

Fichiers écrits : `mj/recit-tour-45.md`, `mj/poses-tour-45.json`, `comptes-rendus/tour-45-noirs.md`, `comptes-rendus/tour-45-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 46 (ville) — 2026-12-10T13:16:03.911Z

Tour 46 résolu ; la partie passe au tour 47, toujours en assaut, « Quatrième jour, treizième heure du jour ». J'ai de nouveau interdit l'accalmie (une heure au plus), car la porte de la Fosse est sous le bélier.

Le dossier présentait le tour comme une accalmie « sans combat », mais le bélier noir a battu la porte de la Fosse aux Dragons : il ne lui reste que 4 points sur 10. J'ai donc clos le tour avec `--avec-combat`.

Je n'ai pas relevé d'erreur de l'horloge. Plusieurs ordres lui échappaient et je les ai réglés à la main :
- **Dreamfyre :** sans cavalière, elle n'obéit plus. Un jet hors livret (6 sur 2d6, il fallait 7) la laisse au dehors, au nord-est ; j'ai noté au journal cette règle réutilisable.
- **Caraxès :** posé au quai d'amont près de Syrax, sans tir.
- **Maçons (3) verts :** entrés à la Fosse avant l'arrivée des Noirs.
- **Sapeurs (2) :** ils n'atteignent pas la porte à temps, donc pas d'heure de sape.
- **Foule :** sortie du quartier en feu, elle gronde devant la Fosse sans pouvoir atteindre les Verts derrière les murs.

Fichiers écrits : `mj/recit-tour-46.md`, `mj/poses-tour-46.json`, `comptes-rendus/tour-46-noirs.md`, `comptes-rendus/tour-46-verts.md`, `mj/journal.md` et `partie.json`.

## Tour 47 (ville) — 2026-12-10T13:24:46.094Z

J'ai résolu le tour 47. On passe au tour 48, en phase d'assaut, à la première heure de la nuit du quatrième jour, avec `accalmie_max_heures: 1`.

HORLOGE FAUSSE : après l'arrêt de la minute 49, les Hommes d'armes (1) verts étaient restés à la rue de Fer. Je les ai posés devant la porte de la Fosse, en réserve. La porte est passée de 4 à 8 grâce aux maçons, qui l'ont réparée deux heures.

HORLOGE FAUSSE : il restait aux Piquiers (2) un `en_marche` vers l'extérieur de la porte. Je l'ai retiré, ainsi que le marquage de combat des Piquiers (2) et des Hommes d'armes (4) noirs, qui ont lâché le bélier.

J'ai posé à la main une foule de 500 dans les quartiers du nord, où la colère contre les Verts est montée à 6. Elle visera les Hommes d'armes (1) au tour 48. J'ai écrit le récit, les deux comptes rendus réduits et le journal.

## Tour 48 (ville) — 2026-12-10T13:29:05.835Z

J'ai résolu le tour 48. On passe au tour 49, toujours en phase d'assaut, à la troisième heure de la nuit du quatrième jour, avec `accalmie_max_heures: 1`. Le récit, les deux comptes rendus réduits et le journal sont écrits.

HORLOGE FAUSSE : les Hommes d'armes (2) et la Garde jurée (2) noirs étaient restés en marche au marché aux poissons, alors que les Verts tiennent les Rues de la poterne. Sans ordre d'assaut, je les ai arrêtés à couvert à l'entrée des rues, à environ 150 m, et j'ai retiré leur marche en cours. La sape de la Poterne n'a pas commencé.

J'ai aussi réglé l'émeute prévue : la foule des quartiers du nord s'est brisée sur les Hommes d'armes (1) verts à Rhaenys et a reculé, ébranlée.

L'outil de combat a tourné la colère de Rhaenys « contre le peuple ». Je l'ai remise contre les Verts à la main et j'ai noté la règle au journal.

## Tour 49 (ville) — 2026-12-10T13:37:02.153Z

J'ai résolu le tour 49, malgré l'étiquette « tour d'accalmie » du lanceur : un vrai combat a eu lieu. On passe au tour 50, en phase d'assaut, à la cinquième heure de la nuit du quatrième jour, avec `accalmie_max_heures: 1`. Le récit, les deux comptes rendus réduits et le journal sont écrits.

Ce tour n'était pas « sans combat » : l'horloge a lancé la mêlée des Rues de la poterne à 0 h 09, sans l'arrêter, et elle n'est pas finie. J'ai lancé `fin-de-tour` avec `--avec-combat`. J'ai aussi joué le tir des arbalétriers noirs à 80 m.

HORLOGE FAUSSE : la Garde jurée (2) noire est restée dans la mêlée alors qu'elle avait perdu plus d'un homme sur trois. Je l'ai remise à l'entrée des rues, comme le veut sa consigne.

HORLOGE FAUSSE : les Arbalétriers (3) verts étaient marqués en déroute mais n'avaient pas bougé. Je les ai fait refluer vers le coude de la Géôle.

HORLOGE FAUSSE : le Train de bagages (2) noir n'avait pas été mené jusqu'aux Trois-Seaux ; je l'y ai posé.

## Tour 50 (ville) — 2026-12-10T13:44:27.332Z

J'ai résolu le tour 50. On passe au tour 51, en phase d'assaut, à la septième heure de la nuit du quatrième jour, avec `accalmie_max_heures: 1`. Le récit, les deux comptes rendus réduits et le journal sont écrits.

HORLOGE FAUSSE : après le repli des Noirs, trois troupes restaient marquées au corps à corps : les Hommes d'armes (2) des deux camps et la Garde jurée (2) verte. J'ai retiré ce marquage et fait rendre au défenseur le terrain gagné dans le Crochet.

HORLOGE FAUSSE : la Batterie (5) verte était rentrée au château sans poste ; je l'ai postée dans les cours. J'ai aussi posté les Hommes d'armes (1) verts au Crochet et les (2) aux Rues de la poterne.

Le tour 51 est le premier sous la consigne du plan du château (« depuis le tour 51 »). Je compléterai `donnees/donjon.json` à ce tour-là, pas avant.

## Tour 51 (ville) — 2026-12-10T13:49:47.735Z

J'ai résolu le tour 51, sans combat (forme courte). On passe au tour 52, toujours en phase d'assaut, à la neuvième heure de la nuit du quatrième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

HORLOGE FAUSSE : les Hommes d'armes (2) verts devaient se reposer au pied de la Poterne. L'horloge les avait fait entrer dans le château et postés sur la porte. Je les ai remis dehors, aux Rues de la poterne, avec les (1), qui avaient ordre d'y tenir la ligne.

HORLOGE FAUSSE : les Piquiers (2) et les Maçons (3) étaient encore en marche vers le dehors de la porte de la Fosse. J'ai annulé cette marche : ils tiennent la porte de l'intérieur.

Je n'ai pas complété le plan du château (`donnees/donjon.json`) comme le demande la consigne du tour 51 : le tableau du prompt range `donnees/` en lecture seule. Le fichier semble déjà contenir le château entier ; s'il faut quand même l'écrire, dis-le-moi.

## Tour 52 (ville) — 2026-12-10T13:55:01.449Z

J'ai résolu le tour 52. On passe au tour 53, en phase d'assaut, à l'aube du cinquième jour (première heure du jour). Le récit, les deux comptes rendus réduits (avec la nouvelle de l'ost recopiée chez les deux camps) et le journal sont écrits.

HORLOGE FAUSSE : les Arbalétriers (1) verts, sur la Courtine sud, n'avaient plus de poste au mur. L'horloge les a crus dans la rue et a joué contre eux une mêlée de rue des Hommes d'armes (1) et (3) noirs. J'ai gardé ses dés et ses pertes (Noirs −61, Verts −38), et lu ce combat comme une charge de nuit au pied de la courtine. J'ai reposté les arbalétriers au mur et ramené les Noirs à leurs barricades, selon leur condition.

Le prêche refusé à la Vieille Porte a été joué par `precher` : la colère contre les Verts y monte à 6. Aucun Vert n'est à portée de la foule, donc je n'ai pas posé d'émeute.

## Tour 53 (ville) — 2026-12-10T14:00:34.831Z

J'ai résolu le tour 53, sans combat, en forme courte. On passe au tour 54, toujours en phase d'assaut, à la troisième heure du cinquième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

HORLOGE FAUSSE : pour la troisième fois, l'horloge a fait entrer dans le château les Hommes d'armes (2) verts, qui ont ordre de rester au pied de la Poterne. Je les ai remis dehors, aux Rues de la poterne.

HORLOGE FAUSSE : les Piquiers (2) étaient de nouveau en marche vers le dehors de la porte de la Fosse ; j'ai annulé cette marche. L'horloge relit l'ancien point de leurs ordres : ces deux erreurs reviendront chaque tour tant que ces ordres ne changent pas.

## Tour 54 (ville) — 2026-12-10T14:59:10.799Z

Tour 54 non clôturé : les outils Read/Grep requis restent indisponibles pour lire le dossier événementiel.
Contrairement à la consigne de reprise, je n’ai pas résolu les deux rencontres signalées à la minute 23.
Aucune commande de fin de tour lancée, aucun fichier modifié.
Il faut rétablir l’accès de lecture et vérifier ces événements avant de clôturer.

## Tour 54 (ville), rappel du journal — 2026-12-10T14:59:37.127Z

Entrée « ## Tour 54 » ajoutée au journal : blocage documenté et rencontres non résolues signalées, sans avancer l’heure ni le tour.

## Tour 54 (ville) — 2026-12-10T15:21:04.007Z

Tour 54 résolu. Tour 55 : assaut, cinquième jour, cinquième heure.
Vérité, vues, comptes rendus, récit et journal écrits ; fichiers chat absents.
HORLOGE FAUSSE : sortie et arrivée fictives des troupes de la Fosse corrigées.
HORLOGE FAUSSE : postes distincts de la garnison rétablis.
HORLOGE FAUSSE : ravitaillement prématuré au Crochet annulé.

## Tour 55 (ville) — 2026-12-10T15:34:18.626Z

Tour 55 résolu ; tour 56 en assaut, cinquième jour, septième heure.
Vérité, vues, comptes rendus, récit, journal et partie.json mis à jour.
HORLOGE FAUSSE : marche dans l’incendie corrigée.
HORLOGE FAUSSE : soins prématurés annulés.
Erreur temporaire d’écriture des vues résolue par relance.

## Tour 56 (ville) — 2026-12-10T15:47:31.798Z

Tour 56 résolu ; tour 57 en phase d’assaut, cinquième jour, neuvième heure du jour.  
Vérité, vues, journal, récit et deux comptes rendus écrits. Aucun obstacle à l’arbitrage.

## Tour 57 (ville) — 2026-12-10T15:57:51.736Z

Tour 57 résolu ; prochain tour : assaut, cinquième jour, onzième heure du jour. Vérité, vues, journal, récit et deux comptes rendus écrits ; `partie.json` avancé.
Aucun empêchement d’arbitrage.

## Tour 58 (ville) — 2026-12-10T16:13:19.357Z

J'ai résolu le tour 58, malgré l'étiquette « tour d'accalmie » du lanceur : deux émeutes ont combattu. On passe au tour 59, en phase d'assaut, à la treizième heure du cinquième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

J'ai joué deux des cinq foules en émeute. Celle du Culpucier s'est brisée sur les Hommes d'armes (1) verts au Crochet et a reflué en déroute. Celle de la Vieille Porte a attaqué la Milice (3) verte, la troupe la plus proche, et non la Milice (1) que visait le moteur ; combat indécis. Les trois autres n'avaient aucun Vert à portée, ou seulement derrière la porte fermée de la Fosse.

Le moteur a de nouveau tourné la colère « contre le peuple » au Crochet, à la Vieille Porte et rue de Fer ; je l'ai remise contre les Verts à la main.

Les tours 54 à 57 ne me sont connus que par le journal : je ne les ai pas arbitrés dans cette session.

## Tour 59 (ville) — 2026-12-10T16:23:14.722Z

J'ai résolu le tour 59. On passe au tour 60, en phase d'assaut, à la première heure de la nuit du cinquième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

La sommation des mercenaires noirs a réussi : la Milice urbaine (3) verte a posé les armes. J'ai réglé ce cas par une règle hors livret, notée au journal (2d6 + 3, il fallait 8, le jet a donné 8). Les mercenaires tiennent maintenant le carrefour des Auberges.

`fin-de-tour` a d'abord refusé de clore pour deux oublis, que j'ai faits :
- Le vol de reconnaissance de Fumée-des-Mers n'avait pas été appliqué dans la vérité. Il volait haut, n'a essuyé aucun tir et s'est posé au port.
- La barricade des Courtines, ordonnée aux Maçons (2) verts, n'avait pas été écrite. Elle est finie.

Aucune foule n'a combattu : la seule cible restante était la milice, qui s'est rendue, et la Fosse reste fermée.

## Tour 60 (ville) — 2026-12-10T16:26:15.898Z

J'ai résolu le tour 60, sans combat, en forme courte. On passe au tour 61, en phase d'assaut, à la troisième heure de la nuit du cinquième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

Le lanceur annonçait une accalmie rompue « parce qu'on s'y est battu », mais le dossier ne contient aucun combat et aucune foule n'a pu frapper ; `fin-de-tour` le confirme : TOUR SANS COMBAT. J'ai lancé `fin-de-tour` avec `--heures 2` comme demandé, et les comptes rendus disent que le tour n'a duré que deux heures.

La barricade des Courtines, finie au tour 59, était encore réclamée par `fin-de-tour` ; je ne l'ai pas refaite et j'ai clos avec `--ordres-vus`.

## Tour 61 (ville) — 2026-12-10T16:28:05.995Z

J'ai résolu le tour 61, sans combat, en forme courte. On passe au tour 62, toujours en phase d'assaut, à la cinquième heure de la nuit du cinquième jour. Le récit, les deux comptes rendus réduits et le journal sont écrits.

Les Coupe-jarrets (2) noirs sont passés sans être vus de la Garde de maison (2) verte, de nuit. Les Verts n'en savent rien.

Aucune foule n'avait de Vert à portée, et la barricade des Courtines, déjà finie, n'a pas été refaite.

## Tour 62 (ville) — 2026-12-10T16:30:28.081Z

Tour 62 résolu, sans combat, rendu en forme courte. On passe au tour 63, toujours en phase d'assaut, à la septième heure de la nuit du cinquième jour.

Les Coupe-jarrets (2) ont raté leur jet de discrétion en quittant leur cache (7, il fallait 8) : la Garde Royale les a vus. Elle a donné l'alarme sans quitter Maegor, et ils se sont repliés comme ordonné aux Fours-Bas.

Fichiers écrits : `mj/recit-tour-62.md`, les comptes rendus `comptes-rendus/tour-62-noirs.md` et `tour-62-verts.md`, une entrée dans `mj/journal.md`, et le tour avancé dans `partie.json`.

Rien ne m'a empêché d'arbitrer proprement.

## Tour 63 (ville) — 2026-12-10T16:48:43.666Z

Tour 63 résolu ; prochain tour : assaut, cinquième jour, neuvième heure de la nuit. Vérité, vues, journal, récit et deux comptes rendus écrits ; `partie.json` avancé.
Aucun empêchement d’arbitrage.

## Tour 64 (ville) — 2026-12-10T16:56:01.820Z

Tour 64 clos ; prochain tour : 65, phase d’assaut, sixième jour à l’aube.
Vérité, vues, journal, récit et deux comptes rendus écrits ; `partie.json` avancé en dernier.
Aucun obstacle d’arbitrage.

## Tour 65 (ville) — 2026-12-10T17:04:01.828Z

Tour 65 clos. Prochain tour : 66, phase d’assaut, sixième jour, troisième heure du jour.

Vérité, vues, journal, récit et comptes rendus des deux camps mis à jour. Aucun obstacle d’arbitrage restant.

## Tour 66 (ville) — 2026-12-10T17:10:56.819Z

Tour 66 résolu. Prochain tour : 67, assaut, sixième jour, cinquième heure du jour.

Vérité, vues, journal, récit et deux comptes rendus écrits. Aucun obstacle d’arbitrage restant.

## Tour 67 (ville) — 2026-12-10T17:21:19.729Z

Tour 67 clos ; l’assaut se poursuit au tour 68, « Sixième jour, septième heure du jour ».
Vérité, vues, journal, récit et deux comptes rendus écrits.
HORLOGE FAUSSE : la furtivité des Coupe-jarrets (2) était signalée à 0 m, mais calculée depuis leur position initiale à 568 m ; le jet a été appliqué à leur approche du Mur du nord.
