# Serenissima — le manuel de ce monde

La moitié « décor » du manuel du meneur. La doctrine commune (Règle Zéro, les
boucles, le brouillard, la montre, l'interdiction des menus) vit à la racine du
dépôt et ne change pas. Ici, seulement ce qui est vrai **de celui-ci**.

Source : les tables du jeu Serenissima, `import/serenissima/` (CITIZENS,
RELATIONSHIPS, LANDS, BUILDINGS). Ses citoyens existent aussi dans la partie
GoT racine (`maison-serenissima`) et dans `mondes/lumina-prime` : **ce monde
ne les partage pas**. Rien de ce qui s'est joué là-bas n'est vrai ici.

---

## Ce que c'est

Venise, 1er mars 1525. Andrea Gritti est doge depuis mai 1523. Le 24 février,
devant Pavie, l'armée de l'Empereur a écrasé celle du roi de France et pris
François Ier ; la nouvelle court la ville depuis quelques jours (date
d'arrivée à recouper). La République, qui s'était accommodée de Charles Quint,
se demande ce que pèse désormais un empereur maître de l'Italie. Le Carnaval
vient de finir ; le Carême commence ; c'est le Nouvel An *more veneto*.

C'est un monde **historique-réinventé** : le cadre, les institutions et les
grandes dates sont l'histoire ; les citoyens, leurs biens, leurs parcelles et
leurs ateliers viennent du jeu Serenissima et sont des **inventions
déclarées**. Le monde du jeu a ses bizarreries (un « Palais du Doge en
construction » à San Polo, des moulins « automatisés », des bâtiments
« conscients ») : on les **écarte**. Les bâtiments repris dans
`etat/lieux.json` sont choisis parmi ceux qui ont un sens en 1525.

## Le pilote — pas de joueur

- **Dix citoyens, tous PNJPJ, sur Haiku.** Aucun joueur humain. Le but est de
  mesurer ce que coûte un cycle et ce qu'il produit, avant d'en monter
  cinquante.
- `journal.personnage_joueur_id` et `maison_joueur_id` sont `null` : il n'y a
  pas de création de partie à jouer, pas d'ouverture pour un PJ.
- Chaque citoyen poursuit ses affaires : commerce, bail, construction,
  alliances, mariage, influence au conseil de sa scuola ou de son arte. Le MJ
  arbitre moyens, délais et conséquences, écrit les dialogues, et tient l'état.
- Les choix de siège (`etat/joueurs.json`) et la liste des citoyens
  appartiennent à la session des citoyens.

## La géographie

- `venise` est la ville ; `san-marco`, `cannaregio`, `castello`, `dorsoduro`,
  `san-polo`, `santa-croce` sont les six sestieri. Dans `chemins.json`, l'id
  d'un sestiere désigne **son campo principal**, nœud de passage du quartier.
- **Un seul pont sur le Canal Grande** : le pont de bois du Rialto. Ailleurs on
  le passe en **traghetto** (compté dans les minutes des arêtes). La Giudecca,
  Murano, le Lido ne sont pas dans la topologie : y aller est une course en
  barque, à arbitrer.
- Les minutes de `chemins.json` sont des ordres de grandeur à pied ou en
  traghetto, invention déclarée.

## Ce qui est encore inconnu

- Les citoyens, leurs têtes, leurs relations : à venir de la session des
  citoyens.
- Aucun événement canon n'est encore inscrit (`evenements.json` vide). Les
  repères sûrs qu'on peut programmer : la ligue de Cognac (22 mai 1526), le sac
  de Rome (mai 1527). À n'écrire qu'avec leurs conditions de déviation.
- Le grain, les prix, les loyers : pas de main (`mains.json`) tant qu'aucun
  chiffre n'a de bouche pour l'atteindre.

## Ce que le MJ écarte

- Rhaenyra, Peyredragon, les dragons, les corbeaux, la Table Peinte, Daemon :
  ce sont les exemples du socle, pas ce monde.
- Pas de « maison » au sens féodal : `maisons.json` porte des corps (la
  Signoria, le Conseil des Dix) et pourra porter des familles ou des
  compagnies de commerce. `levees_*` restent à 0.
