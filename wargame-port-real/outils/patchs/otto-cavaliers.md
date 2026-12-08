# Otto commande par cavaliers — notice du patch

`outils/patchs/otto-cavaliers.mjs` prépare le passage d'Otto (les Verts) au commandement par lettres et par cavaliers,
celui des Noirs (livret, chapitre 13 bis). **Il ne le branche pas.** Après le patch, la partie se joue comme avant
tant que `echelles/ville.json` → `commandants.camps` ne porte pas `"verts"`.

## 1. Poser le patch (ne change rien au jeu)

```
node outils/patchs/otto-cavaliers.mjs --essai     dit ce qui serait fait, n'écrit rien
node outils/patchs/otto-cavaliers.mjs             le fait
node outils/essais/otto-cavaliers.essai.mjs       vérifie (une minute, sur une copie, avec de fausses IA)
```

- À lancer **serveur arrêté**, quand plus personne n'édite `serveur.mjs` ni les prompts. Puis **relancer le serveur** :
  c'est le seul redémarrage de toute l'affaire.
- Le moment : entre deux tours, ou pendant que vous réfléchissez à vos ordres. Pas pendant que l'arbitre résout.
- Si une ancre a bougé (un autre chantier a réécrit la ligne), le script le dit et **n'écrit rien du tout**.
- Relancé, il dit « déjà fait » partout et n'écrit rien.
- `--sans mj,livret` laisse de côté les deux textes de règle, qui sont des propositions à relire.

Ce qu'il touche :

| Fichier | Quoi |
|---|---|
| `serveur.mjs` | sept insertions, aucune ligne existante changée |
| `prompts/ia-adverse.md` | un alinéa de renvoi |
| `prompts/mj.md` | un alinéa : le siège des capitaines (proposition) |
| `regles/livret.md` | une puce à la fin du 13 bis (proposition) |
| `outils/souverain-ia.mjs` | neuf — le souverain tenu par l'IA |
| `outils/batailles-defenseur.mjs` | neuf — range le défenseur en batailles |
| `prompts/souverain-cavaliers.md` | neuf — la règle dite au souverain IA |
| `outils/essais/otto-cavaliers.essai.mjs` | neuf — l'essai |

Il ne touche ni `echelles/ville.json`, ni `partie.json`, ni `etat/`.

## 2. Basculer

Deux gestes, dans cet ordre, **pendant la phase d'ordres d'un tour, avant de rendre votre propre feuille** :

1. Ranger les Verts en batailles :

   ```
   node outils/batailles-defenseur.mjs             dit des comptes, n'écrit rien
   node outils/batailles-defenseur.mjs --ecrire    l'enregistre dans etat/batailles.json (les Verts seulement)
   ```

   Il n'affiche que des nombres : on peut le lancer sans rien apprendre de l'adversaire. Une bataille par porte tenue
   ou par quartier, la garnison du château à part ; dragons, personnes, réseaux et soutiens restent hors bataille.
   `--max N` limite le nombre de batailles hors château (les plus petites rejoignent leur voisine) ; `--seul` laisse
   hors bataille une troupe seule à son poste. Sans batailles, la bascule ne fait rien.

2. Dans `echelles/ville.json`, écrire `"camps": ["noirs", "verts"]` sous `commandants`.

Rien à relancer. Dans les vingt secondes, le serveur :

- pose dans `partie.json` un siège `capitaines_verts` (toujours tenu par l'IA : il joue les commandants d'Otto) ;
- fait refaire à Otto sa feuille du tour, cette fois en lettres ;
- l'écrit dans sa console : « commandement par cavaliers : siège … posé ».

**Si l'arbitre du tour est déjà lancé**, la bascule attend d'elle-même le tour suivant.

### Le tour de la bascule

- Otto écrit ses premières lettres. Elles partent de là où il se tient : à la voix dans son secteur, à cheval ailleurs,
  tant qu'il a des cavaliers libres.
- Ses commandants n'ont encore rien reçu ni rien vu : leur feuille est vide, les batailles **gardent leurs ordres
  d'avant**.
- Otto décide encore avec sa dernière vue complète. Sa vue ne se réduit à ce que disent ses cavaliers qu'à la
  résolution de ce tour.
- Au tour suivant, les commandants ordonnent et rapportent.

## 3. Revenir en arrière

Ôter `"verts"` de `commandants.camps`. Dans les vingt secondes (ou au tour suivant si l'arbitre tourne), le serveur ôte
le siège `capitaines_verts` et fait refaire à Otto sa feuille à l'ancienne. Les lettres encore en route sont perdues ;
la vue d'Otto redevient complète à la résolution suivante. Les batailles restent dans `etat/batailles.json` sans gêner.

Pour défaire le patch lui-même : inutile, il est inerte sans `"verts"`. Les lignes ajoutées portent toutes
« souverain-ia » ou « souverainIA » ; les quatre fichiers neufs peuvent rester.

## 4. Les choix de règle, à valider

- **Un siège de capitaines posé par la table.** Les Noirs ont Daemon pour jouer leurs commandants ; Otto est seul.
  Le serveur écrit donc lui-même le siège `capitaines_verts` dans `partie.json`, et l'ôte quand on éteint.
- **Les batailles du défenseur sont ses postes**, sans la limite « deux batailles, une de plus par commandant acheté ».
- **Mêmes cavaliers, mêmes délais que les Noirs** (réglages de `commandants`). Le défenseur passe ses propres portes.
- **Otto écrit ses lettres lui-même**, sans chef des armées : mission, limite, imprévu, compte rendu. Douze lettres et
  ordres par tour, tout compris. Un ordre direct à une troupe rangée est écarté et lui est redit, sans faire refuser
  la feuille.
- **Il réorganise par ordre** (rattacher, détacher), comme les Noirs.
- **Ce qui est hors bataille reste ses yeux**, comme chez les Noirs : sa personne, ses réseaux, ses troupes détachées.
- **Il ne lit plus les feuilles de ses commandants** : il a leurs rapports.

## 5. Ce qui n'est pas fait

- Aucun tour n'a été joué avec de vraies IA : l'essai emploie de faux joueurs. La qualité des lettres d'Otto et le
  temps que prennent ses commandants (un appel d'IA par bataille) restent à voir en partie.
- L'arbitre lit la feuille des capitaines comme celle d'un lieutenant ; l'alinéa de `prompts/mj.md` le lui dit, mais
  aucun vrai arbitre ne l'a encore lu.
