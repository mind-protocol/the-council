# Le théâtre de la campagne — formats des données

Seconde « échelle » de la table de jeu : la zone qui va de Peyredragon et Lamarck à Harrenhal, avec la baie de la Néra, Port-Réal et les Terres de la Couronne.

Tout ce dossier est engendré par une seule commande, à lancer depuis `wargame-port-real/` :

```
python outils/export-theatre.py
```

Elle relit la carte du royaume du dépôt (`../ecrans/modules/geo.js`, `../etat/lieux.json`), réécrit `fond.json`, `lieux.json`, `liaisons.json`, `zones.json` et `controle.html`, puis s'arrête en erreur si un contrôle échoue. **`situation.json` n'est écrit que s'il est absent** : il est fait pour être retouché à la main (`--situation` pour le réécrire depuis la table). `--source CHEMIN` désigne une autre racine de dépôt.

Ce qui est écrit à la main (noms, maisons, liste des liaisons, germes des zones, vitesses, effectifs) est dans `outils/export-theatre.tables.py`. On le retouche là et on relance ; on ne retouche pas les JSON, sauf `situation.json`.

## Repère, unités, échelle

- **Kilomètres**, x vers l'est, **y vers le nord**, origine `(0, 0)` à Port-Réal. Même convention que la ville, qui est en mètres.
- Cadre : `bornes = [-225, -120, 445, 400]` (x0, y0, x1, y1), soit 670 × 520 km.
- Les `d` sont des chemins SVG `M x yL x y…Z`. Pour les dessiner nord en haut : `viewBox="x0 -y1 largeur hauteur"` et un groupe `transform="scale(1 -1)"` (voir `controle.html`).
- **Échelle : 1 unité de la source = 5 km.** La source n'a pas d'échelle réelle. Ce nombre est un choix, calé ainsi :
  - le Mur est la seule longueur de la source que le canon chiffre (cent lieues, environ 483 km) ; sa région y mesure 92 unités, soit 5,25 km par unité ;
  - les `jours_de_pr` d'`etat/lieux.json`, convertis en kilomètres à l'allure d'un cavalier ou d'une nef, donnent entre 2 et 7 km par unité selon le lieu. Ils sont arrondis au jour et ne sont pas cohérents entre eux (Rosby et Stokeworth sont tous deux à « 1 jour », l'un à 9 unités, l'autre à 21). 5 est au milieu.
  - C'est la constante `KM_PAR_UNITE` ; la changer remet tout à l'échelle.
- **Écart avec la carte de la ville** : dans `donnees/fond.json` (ville), le bourg de Rosby est dessiné à environ 12 km de Port-Réal ; ici Rosby est à 47 km à vol d'oiseau. Les deux échelles ne se raccordent pas à leurs bords. À trancher.

## `fond.json` — le fond de carte

Origine : tout vient de `ecrans/modules/geo.js` (lui-même engendré depuis la carte du mod AGOT), rogné au cadre et converti en km. Rien n'y est dessiné à la main, sauf `etiquettes`.

| Clé | Contenu |
|---|---|
| `unite`, `echelle`, `origine`, `bornes` | repère ; `origine.source` est la position de Port-Réal en unités de la source |
| `terre` | polygones de terre rognés au cadre (remplissage pair-impair ; lacs et fleuves y sont des trous) |
| `cote` | les mêmes contours en traits ouverts, sans les bords du cadre : le trait de côte |
| `eaux[]` | eaux intérieures : `id`, `nom`, `aire_km2`, `d`. Deux sont nommées : `oeildieu-nera` (l'Œildieu et la Néra, un seul polygone dans la source) et `trident` |
| `cours_d_eau` | rivières au trait, celles de 20 km et plus |
| `relief[]` | `genre` (`collines`, `montagnes`) et `d` |
| `regions[]` | `id`, `nom`, `d` (polygone rogné) et `limite` (trait). Dans le cadre : Conflans, Couronne, Val, Orage, Bief |
| `routes[]` | `id`, `nom`, `destination`, `source` (id dans geo.js), `longueur_km`, `d`, `trace` (points en km) |
| `etiquettes[]` | noms de mers et de lacs : `nom`, `x`, `y` — **posés à la main** |

Routes : la source en a cinq qui partent de Port-Réal. Sa « route de Sombreval » va jusqu'à Viergétang par Rosby ; elle est coupée en trois ici (`route-de-rosby`, `route-de-sombreval`, `route-de-viergetang`). La route Royale ne continue pas au sud de Port-Réal dans la source : la liaison vers Accalmie est un chemin calculé jusqu'à une sortie posée à la main (`sortie-sud`), et n'apparaît pas dans `routes[]`.

## `lieux.json` — les lieux

`lieux[]` : `id`, `nom`, `genre`, `x`, `y`, `maison`, `camp`, `port`, `importance` (1 à 3), `zone` (id de `zones.json`), `jours_de_pr_source`, `origine`, `note`.

- `genre` : `ville`, `chateau`, `port`, `ile`, `bourg` ; plus `mer` (point de passage du graphe maritime) et `sortie` (là où une route quitte la carte, pour l'entrée de renforts).
- **Positions** : prises dans geo.js (`lieux` et `bourgs`), le champ `origine` dit lequel. Deux exceptions :
  - **Viergétang est recalé sur la côte.** La source le place 35 km dans les terres ; c'est un port.
  - les 7 points de mer sont posés à la main ; 3 sorties sont calculées (croisement d'une route et du cadre) ; la quatrième, `sortie-sud` vers Accalmie, est posée à la main sur le bord sud.
- **Noms** : vérifiés le 1er décembre 2026 sur le wiki La Garde de Nuit, qui suit les traductions françaises. Confirmés : Repos-des-Freux, Pointe-Vive, Pince-Isle, Salins, Sombreval, Viergétang, Lamarck (Marée Haute, Carène, Port-d'Épice), Œildieu, Bec de Massey, Bois-du-Roi, baie de la Néra, baie des Crabes ; maisons Sombrelyn (Darklyn), Mouton (Mooton), Solverre (Sunglass), Cox. Ces noms remplacent ceux d'`etat/lieux.json` quand ils diffèrent (« Pointe-Aigue », « L'Île-aux-Pinces »). Sweetport Sound n'a pas de traduction connue. **Non retrouvés**, gardés tels que dans la source : Pierredanse, Les Andouillers, Corne-de-Truie, Brumaie, Gué-Cerf.
- **`maison` et `camp`** : écrits à la main d'après « Feu et Sang », **de mémoire**. La vérification sur un wiki du canon a échoué (le site refuse la lecture automatique). `camp` vaut `noirs`, `verts`, `dispute` ou `inconnu` et décrit le départ de la campagne. Les `controle_id` d'`etat/lieux.json` n'ont pas été repris : ils décrivent la partie de jdr en cours, pas le canon. À relire en entier.
- `jours_de_pr_source` : la valeur d'`etat/lieux.json`, gardée pour comparaison ; elle ne sert à aucun calcul.

## `liaisons.json` — le graphe

- `vitesses_km_par_jour` : `colonne` 22, `cavalerie` 45, `navires` 150, `dragon` 480. Ce sont les km/h de `regles.json` multipliés par des heures de route par jour (champ `calcul`). **Provisoire.**
- `liaisons[]` : `id`, `de`, `a` (id de lieux, parcourable dans les deux sens), `mode` (`terre` ou `mer`), `voie` (`route`, `chemin`, `mer`), `nom`, `km`, `jours` (par type d'unité : `colonne` et `cavalerie` à terre, `navires` en mer), `eau_km` (à terre : plus long passage d'affilée sur un lac ou un fleuve — gué, bac), `trace` (points en km, à dessiner), `origine`.
- `tour_campagne` : `jours` (durée d'un tour de campagne) et `source`. **La valeur est relue dans `echelles/theatre.json`** (`phases.campagne.duree_tour_jours`, aujourd'hui 2,5) à chaque export : c'est là qu'on la change, puis on relance. Sans ce fichier, l'export prend `TOUR_CAMPAGNE_JOURS` de ses tables.
- `liaisons[].tours` : la durée en tours, par type d'unité, à 0,1 près. On **additionne** ces valeurs le long d'un trajet, puis on arrondit au tour supérieur ; arrondir chaque liaison fausserait les trajets à étapes.
- `depuis_port_real[].tours` : le tour d'arrivée, déjà arrondi.
- `dragon` : `km_par_jour`, `rayon_aller_retour_km`, et les mêmes par tour (`km_par_tour`, `rayon_aller_retour_km_par_tour`). Les dragons ne suivent pas le graphe : ligne droite entre deux points.
- `depuis_port_real[]` : pour chaque lieu, distance à vol d'oiseau, plus court trajet par terre et par mer, durées, et `jours_de_pr_source` en regard. Sert de contrôle.

D'où viennent les tracés :

| `voie` | Tracé | Distance |
|---|---|---|
| `route` | suit une route de geo.js entre les deux lieux, raccords droits aux bouts | longueur du tracé × 1,10 |
| `chemin` | **calculé** : plus court chemin par la terre sur un relevé au km | longueur × 1,25 |
| `mer` | **calculé** : plus court chemin par l'eau, au large des côtes | longueur |

La **liste** des liaisons (qui est relié à qui) est écrite à la main : 44 liaisons, 22 de terre et 22 de mer. Les 10 chemins n'existent pas dans la source : ce sont des hypothèses de jeu.

Durées obtenues depuis Port-Réal, face aux `jours_de_pr` :

| Lieu | Trajet | Colonne | Cavalerie | Navires | `jours_de_pr` |
|---|---|---|---|---|---|
| Rosby | 58 km par la route | 2,6 j | 1,3 j | — | 1 |
| Stokeworth | 143 km | 6,5 j | 3,2 j | — | 1 |
| Sombreval | 238 km / 302 km par mer | 10,8 j | 5,3 j | 2,0 j | 3 |
| Repos-des-Freux | 348 km / 527 km par mer | 15,8 j | 7,7 j | 3,5 j | 3 |
| Harrenhal | 419 km par la route Royale | 19,0 j | 9,3 j | — | 12 |
| Lamarck | 383 km par mer | — | — | 2,6 j | 5 |
| Peyredragon | 436 km par mer | — | — | 2,9 j | 4 |

Un dragon met 0,6 à 0,7 jour de Harrenhal ou de Peyredragon à Port-Réal (297 et 351 km).

En tours de campagne de 2,5 jours, vers Port-Réal : la flotte arrive au 2e tour depuis Peyredragon ou Lamarck ; la cavalerie de Harrenhal au 4e ; l'ost à pied de Harrenhal au 8e. Un dragon porte à 1 200 km par tour : il va n'importe où sur la carte et en revient dans le même tour.

## `zones.json` — les zones de jeu

Même forme que `donnees/secteurs.json` de la ville, clé `secteurs` comprise, pour que le même code les charge.

`secteurs[]` : `id`, `nom`, `genre`, `centre` ([x, y], toujours dans la zone), `aire_km2`, `voisins` (id, au moins 5 km de frontière commune), `lieux` (id), `reperes` (les mêmes, par nom), `maisons`, `contour`.

- `contour` : liste d'anneaux de points en km, règle **pair-impair**. Le premier est le plus grand ; les suivants sont des trous ou des morceaux séparés.
- `genre` : `abords` (Port-Réal), `terre`, `ile`, `eau`, `hors-theatre` (les marches du Val, dans le cadre mais hors du jeu).
- 23 zones : les abords de Port-Réal, 12 de terre, 3 îles, 6 de mer, 1 hors théâtre.

Méthode : chaque zone a des **germes posés à la main**. La terre est partagée entre les germes de terre et la mer entre les germes de mer, au plus proche sans changer d'élément (on ne saute ni un bras de mer ni une langue de terre). Lacs et fleuves comptent pour de la terre : l'Œildieu est dans la zone de Harrenhal. Les îlots sans germe vont à la zone de mer qui les entoure. Deux zones voisines ont exactement la même frontière ; les côtes des zones suivent le relevé au km et s'écartent donc du trait de côte du fond de deux kilomètres au plus.

Les frontières entre seigneuries ne viennent d'aucune source : seul le choix des germes les décide.

## `situation.json` — le départ de la campagne

Écrit à la main (table `SITUATION`), **modifiable directement dans le fichier**. Mêmes champs que `situation.json` de la ville (à la racine de `wargame-port-real/`), mais en kilomètres.

- `partie` : `id`, `nom`, `variante`, `phase` (ici `campagne`), `tour`, `moment`.
- `joueurs` : `rhaenyra` et `daemon` — `nom`, `role`, `camp`, `couleur`, plus `siege` (id de lieu).
- `forces[]` : `id`, `joueur`, `type` (`colonne`, `cavalerie`, `navires`, `dragon`, `agents`), `nom`, `commandant`, `effectif` (nombre : hommes, nefs ou 1 pour un dragon), `effectif_texte`, `x`, `y`, `secteur`, `repere`, `etat`, `partage`. En plus de la ville : `lieu` (id de `lieux.json`), `pion` (id de `pions/index.json`), `provisoire`.
- `observations[]` : `id`, `genre` (`troupe`, `dragon`, `personne`, `navires`, `engin`, `lieu`), `titre`, `estimation`, `source`, `age`, `age_heures`, `certitude` (`confirmé`, `probable`, `douteux`, `rumeur`), `x`, `y`, `secteur`, `repere`, `visible_par`. En plus : `lieu`, `pion`, `provisoire`.

Comme pour la ville, **`x` et `y` font foi** ; `lieu`, `secteur` (nom de la zone) et `repere` (nom du lieu) sont remplis par l'export à l'écriture et ne sont pas recalculés ensuite.

**Tous les effectifs sont inventés pour avoir quelque chose à poser sur la carte** et marqués `provisoire: true`. La répartition des dragons, la position de l'ost de Cole et de Vhagar et le camp des seigneurs sont des hypothèses de scénario à valider. Quelques forces portent le même `id` que dans la situation de la ville (`syrax`, `vermithor`, `fumee-des-mers`, `escadre-corlys`, `caraxes`…) ; leurs effectifs n'ont pas été accordés entre les deux fichiers.

## `controle.html` — la page de contrôle

Page autonome (un seul fichier, aucun serveur) qui dessine le fond, les zones, les lieux, les liaisons avec leur distance, le rayon des dragons et le tableau des trajets. Elle ne lit que ce qui est dans les fichiers ci-dessus. Cases à cocher pour masquer les couches ; survol pour le détail.

## Contrôles faits par l'export

L'export échoue (code 1) si :

- un tracé calculé de terre passe en mer, ou plus de 8 km d'affilée sur un lac ;
- une route de mer passe sur la terre ;
- une route de la source passe plus de 6 km en mer ou plus de 25 km d'affilée sur l'eau (tolérance : son tracé simplifié mord sur des anses, longe l'Œildieu sur 18 km et passe le Trident) ;
- un port du graphe maritime n'est pas marqué `port`, un lieu n'est relié à rien, un germe de zone tombe dans le mauvais élément, une zone est vide, la situation cite un lieu inconnu.
