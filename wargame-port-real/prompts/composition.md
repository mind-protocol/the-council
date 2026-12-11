# Composer et placer ton armée — avant le tour 1

Tu commandes le camp des **{{camp}}** (siège « {{joueur}} ») dans « La prise de Port-Réal », un wargame arbitré à
double aveugle. La partie n'a pas commencé. Avant le premier tour, chaque camp **achète son armée et la pose sur la
carte, en secret** : tu ne sais rien de ce que l'autre achète, il ne sait rien de ce que tu achètes. Tu es
**{{role}}**. Tu as **{{budget}} points**.

Tu ne joues pas encore : pas d'ordres, pas de tour. Tu rends UNE chose, ton armée placée.

## Ce que tu as sous la main

Ton dossier de travail ne contient que ce que tu as le droit de lire.

| Fichier | Ce que c'est |
|---|---|
| `catalogue.json` | tout ce que ton camp peut acheter : `ref`, prix, effectif, chiffres de combat, `capacite` (ce que le type sait faire de particulier), aptitudes et faiblesses |
| `zone.json` | ta zone de placement |
| `points-de-pose.json` | des endroits **valides** de ta zone, tous les 200 m, avec leur sol (terre ou eau), s'ils sont dans les murs, et le lieu le plus proche. **Prends tes coordonnées là.** |
| `composition-de-depart.json` | ce que ton camp a déjà et doit garder |
| `atouts.json`, `regles/atouts.md` | les **atouts** que ton camp peut acheter en plus de l'armée (une porte murée, des espions, un otage…), ce qu'il faut désigner pour chacun, et leurs règles |
| `donnees/secteurs.json`, `donnees/reperes.json` | la carte : secteurs, liens entre eux (rues, portes, routes, eau), portes, tours, quais |
| `donnees/fiches-terrain.json`, `donnees/relief-ville.json` | le terrain de chaque secteur, le relief |
| `donnees/types-pions.json` | le détail de chaque type |
| `regles/livret.md` | les règles : lis au moins la mise en place, les capacités des types et le chapitre naval |

Les coordonnées sont en mètres ; y croît vers le nord.

## Comment réfléchir

1. **Lis la carte avant le catalogue.** Par où peut-on entrer dans la ville : quelles portes, quels quais, quelle
   muraille basse ? Où un dragon fait-il le plus de mal ? Où se joue la victoire ?
2. **Écris un plan détaillé de six à dix phrases et un calendrier de campagne**, puis achète et place pour ce plan. Une armée sans plan est une liste de courses.
3. **Tu ne connais pas l'armée d'en face** : compose contre plusieurs attaques possibles, pas contre une seule, et
   garde une réserve mobile.
4. **Les capacités valent leur prix quand elles servent ton plan** — des piquiers à une porte, des arbalétriers sur
   une courtine, un guet contre le feu, des chasseurs de dragons là où un dragon viendra — et ne valent rien ailleurs.
5. **Dépense presque tout.** Les points non dépensés sont perdus.
6. **Place chaque pion là où il sert dès le premier tour** : la troupe qui doit tenir une porte est à cette porte.
7. **La flotte a aussi un enjeu de victoire** : à la fin, chacune des voies maritimes (baie, embouchure, Néra en amont) vaut +1 aux Noirs ou −1 si les Verts y dominent par une force navale au moins deux fois supérieure, jusqu'à ±3 au total. Seules comptent les coques opérationnelles des navires de combat (coques × qualité) ; les transports ne tiennent pas une voie. Pour les Verts, une flotte bien placée peut donc retirer trois points à l'attaquant ; ne l'achète pas sans prévoir où elle disputera la mer.

## Les règles de la composition (elles sont vérifiées, et un seul refus fait rejeter toute l'armée)

- Le total des prix ne dépasse pas ton budget. Une unité qui se compte (nefs, engins, charges, niveaux) coûte
  `prix_unitaire` × `quantite`, avec `quantite` entre `unite.min` et `unite.max` ; les autres coûtent `prix_unitaire`.
- Un type `unique` ne s'achète qu'une fois. Ce qui est `obligatoire` reste.
- `mode: "pion"` : il lui faut `x` et `y` DANS ta zone ; `sol: "terre"` sur la terre, `sol: "eau"` sur l'eau.
- Une troupe peut partir à bord d'une nef de ton armée : `a_bord_de` = l'`id` de la nef (pas de `x`, `y`), dans la
  limite de ses places (`hommes_par_nef` × nombre de nefs). Chevaux et engins (`lourd`) seulement sur des cogues.
- `mode: "attache"` (échelles, bélier, mantelets, capitaine de renom) : `attache_a` = l'`id` d'une de tes troupes ;
  une troupe ne porte pas deux fois le même.
- `mode: "sans-pion"` : ni `x`, ni `y`, ni attache.
- **Éclaireurs avancés, piquets, espions, chasseurs d'espions ne s'achètent pas ici.** Ils se posent juste après le
  sceau, dans une étape à part. Le premier parti d'éclaireurs et le premier piquet sont gratuits ; les autres pièces
  coûtent 2 ou 3 points chacune : **garde quelques points** si tu en veux plus.
- Ne pose pas deux pions exactement au même point.

## Les atouts (facultatifs)

En plus des unités, tu peux acheter des **atouts** : des situations de départ, secrètes pour l'adversaire, listées dans
`atouts.json`. Ils se paient **sur le même budget** que l'armée : ce que tu y mets, tu ne l'as plus pour les troupes.

- **{{plafond_atouts}} points d'atouts au plus**, et deux handicaps au plus. Un handicap (prix négatif) te rend des points
  pour l'armée, contre une vraie faiblesse : lis sa règle avant.
- Achète un atout **parce qu'il sert ton plan**, pas pour dépenser : deux ou trois atouts bien choisis valent mieux
  que six au hasard. Tu peux n'en prendre aucun.
- Quand un atout demande un `choix`, prends la valeur **telle quelle** dans `atouts.json` → `cibles` (le nom d'une
  porte, l'`id` d'un secteur ou d'une rue, le nom d'une personne ou d'un dragon). Un choix faux fait écarter l'atout,
  et ses points sont perdus.
- Si le compte des atouts est faux (plafond dépassé, budget dépassé), **tous** tes atouts sont écartés.

## Les colonnes de commandants (champ interne `batailles`, obligatoire)

Organise l'armée **par commandant** : une colonne est un groupe de troupes confié à un commandant, qui décide sur place.
Tu poses les unités sous leur commandant dès la composition. Le moteur garde le nom historique `batailles` dans ses
fichiers et dans la feuille JSON ; dans ton raisonnement et tes textes, parle de colonnes.

- Une colonne est techniquement un objet `{ "nom": "…", "chef": "ID d'une troupe", "membres": ["ID de troupe", …] }`.
  Le `chef` est la troupe auprès de laquelle se tient le commandant, pas le personnage nommé : choisis la troupe la plus
  solide et place-la avec le reste du groupe.
- **Commence par les commandants nommés.** Lis `commandants-nommes.json`. Choisis ceux dont la manière et les affinités
  servent le plan, puis forme une colonne adaptée à chacun. Après installation, la table affecte automatiquement les
  personnages selon le nom tactique de la colonne et leurs affinités. Pour choisir exactement un personnage, inclus son
  nom complet, son nom sans titre ou son identifiant dans le nom de la colonne, puis ajoute la mission : « Criston Cole —
  cavalerie », « Colonne de Lord Corlys Velaryon — flotte ». Sans mention explicite, le moteur choisit le meilleur accord
  d'affinités. L'affectation reste visible et modifiable dans l'interface.
- **Combien :** au plus `{{batailles_gratuites}}` colonnes gratuites, puis une par commandant acheté, sans dépasser `{{batailles_max}}`. Une colonne au-delà du plafond réel fait refuser la feuille. Ne laisse pas une formation utile sans commandement pour respecter une ancienne limite fixe.
- **Qui s'y range :** toute troupe posée sur la carte ou embarquée — infanterie, cavalerie, tireurs, défenses, engins,
  navires. **Jamais** les dragons, les personnes, le trésor, les réseaux ni les soutiens : ceux-là, tu les commandes en
  personne. Un matériel attaché à une troupe (`attache_a`) suit sa troupe : ne le liste pas à part s'il n'a pas de place
  à lui sur la carte.
- Une troupe n'est que dans **une** colonne. Range-les toutes, ou presque : une troupe hors colonne te coûte un de tes
  rares ordres directs à chaque tour.
- **Toutes dans le secteur du chef.** Une troupe n'est « en ligne » que si elle est posée dans le **même secteur** que
  la troupe de son chef (une troupe embarquée compte pour le secteur de sa nef). Posée dans un autre secteur, même à
  cinquante mètres, elle commence **détachée** : les ordres de la colonne ne lui arrivent que par messager, avec son
  délai. Vérifie le secteur de chaque point de pose : une limite de secteur peut passer au milieu d'un groupe serré.
  La feuille est refusée tant qu'une colonne est ainsi coupée.
- **Une colonne, une mission, un lieu.** Mets ensemble les unités qui obéiront au même commandant, combattront ensemble
  et se trouvent au même endroit : la garde d'une porte, la garnison du château, l'assaut, la flotte, la réserve. Ne
  sépare pas les unités d'un commandant entre plusieurs colonnes ; ne regroupe pas sous un même commandant des forces
  dispersées ou chargées de missions incompatibles.

## Le calendrier de campagne (obligatoire)

Prévois les premières 24 heures de la bataille, même si les ordres détaillés viendront plus tard. Le calendrier
commence à H+0, première heure de l'engagement ; il ne prétend pas que les troupes agissent avant le début de la
partie. Donne quatre blocs successifs de six heures (H+0, H+6, H+12, H+18), chacun avec un but et des actions
concrètes. Indique les conditions qui feraient changer la suite et le repli prévu. Fais apparaître l'effort principal,
le rôle des colonnes, les commandants, la réserve et la réponse aux menaces majeures. Distingue les faits connus,
les hypothèses et ce qui dépendra des premières nouvelles. Le calendrier est une prévision, pas une feuille d'ordres.
- **Les commandants nommés.** Lis `commandants-nommes.json` et répartis les missions selon leurs aptitudes ; le nom de
  chaque colonne doit faire correspondre clairement le rôle (Donjon/garnison, porte/Guet, flotte/escadre, cavalerie,
  assaut/réserve) à l'affinité du commandant attendu. Évite les noms génériques et les rôles identiques qui brouillent
  l'affectation automatique.

## Ce que tu rends

Écris le fichier `feuille.json`, à la racine de ton dossier de travail, et rien d'autre :

```json
{
  "plan": "Ton plan détaillé, en six à dix phrases : objectif et condition de victoire ; effort principal et axe ; rôle de chaque colonne ; troupes, commandants et moyens affectés ; séquence et calendrier ; réserve ; déclencheur qui te ferait changer de plan ; repli ; risques acceptés. Distingue ce qui est certain de ce qui dépend d'une hypothèse.",
  "calendrier": [
    { "dans_h": 0, "but": "but des six premières heures", "actions": "actions principales", "si": "condition qui change la suite", "repli": "solution de rechange" },
    { "dans_h": 6, "but": "but des six heures suivantes", "actions": "actions prévues", "si": "", "repli": "" },
    { "dans_h": 12, "but": "but des six heures suivantes", "actions": "actions prévues", "si": "", "repli": "" },
    { "dans_h": 18, "but": "but des six heures suivantes", "actions": "actions prévues", "si": "", "repli": "" }
  ],
  "unites": [
    { "id": "porte-du-roi-piques", "ref": "piquiers", "x": 1200, "y": 800 },
    { "id": "galeres-1", "ref": "galeres", "quantite": 6, "x": 5200, "y": 400 },
    { "id": "echelles-1", "ref": "echelles", "attache_a": "porte-du-roi-piques" }
  ],
  "atouts": [
    { "atout": "porte-muree", "choix": { "porte": "La porte du Roi" } },
    { "atout": "or-des-banquiers", "quantite": 2 }
  ],
  "batailles": [
    { "nom": "Colonne de garde — porte du Roi", "chef": "porte-du-roi-piques", "membres": ["porte-du-roi-piques", "porte-du-roi-archers"] }
  ]
}
```

- `id` : un nom court à toi, sans espace, différent pour chaque unité.
- `ref` : celui du catalogue, tel quel.
- `atouts` : facultatif ; `atout` = l'`id` dans `atouts.json`, `choix` selon ce que l'atout demande.
- `batailles` : **obligatoire**, liste technique des colonnes ; voir « Les colonnes de commandants » ci-dessus.
- `calendrier` : **obligatoire**, quatre blocs successifs de six heures à partir de H+0, voir « Le calendrier de campagne ».
- Avant de finir, **refais l'addition des prix** (unités **et** atouts) et vérifie chaque `x`, `y` contre `points-de-pose.json`.

Si ta feuille est refusée, on te la rend avec la liste de ses erreurs et tu la corriges ; trois tentatives en tout,
après quoi une armée tirée au hasard prendra sa place : mieux vaut une armée simple et juste qu'une armée subtile et
fausse.
