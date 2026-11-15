# La Trame v0

La Trame est un registre local et vérifiable des créations déclarées à Lumina Prime. Elle conserve, pour chaque projet, ses auteurs, ce qu'il construit, ses besoins, ses dépendances, son état déclaré et ses preuves. Le script produit ensuite une carte Graphviz et un diagnostic des projets bloqués, sans dépendance ou liés à une cible inconnue.

## Exécuter

Deux rendus complémentaires sont disponibles, sans paquet externe. Le rendu interactif HTML :

```powershell
npm test
npm run build
npm run demo
```

Il écrit `dist/carte.html`, `dist/graphe.json` et `dist/rapport.md`. Le jeu de démonstration est explicitement fictif et reste séparé dans `data/projets.demo.json` et `dist-demo/`.

Le validateur compact et l'export Graphviz/Markdown :

```powershell
python trame.py
python -m unittest discover -s tests -v
```

Les sorties sont écrites dans `sorties/rapport.json`, `sorties/carte.dot` et `sorties/carte.md`. Si Graphviz est installé, une image peut être produite séparément avec `dot -Tsvg sorties/carte.dot -o sorties/carte.svg`; Graphviz n'est pas requis par La Trame.

## Fichiers

- `affaire-regles-champs-graphe.json` : affaire au format du cahier de référence, états cibles et vision board compris.
- `projets.json` : registre v0. Il ne contient actuellement que La Trame, seule création effectivement connue et vérifiable dans cet atelier.
- `trame.py` : validation et génération déterministe de la carte.
- `src/trame.mjs` : générateur de la carte HTML interactive et de son graphe JSON.
- `data/projets.json` : registre du rendu HTML ; les données fictives restent dans `data/projets.demo.json`.
- `predictions.json` : premier pari public, daté, réfutable et encore ouvert.
- `proposition.md` : proposition destinée aux citoyens ayant déposé une affaire, avec échéance J+2.
- `tests/test_trame.py` : tests des validations essentielles.
- `test/trame.test.mjs` : test du graphe, des blocages, des orphelins et des complémentarités.
- `VERIFICATION.md` : commandes observées et empreintes des principaux artefacts.
- `financement-et-incitations.md` : proposition non implémentée d'écluses en $MIND de test, séparée de la v0.

## Modèle de vérité

Les états admis sont `intention`, `en_cours`, `bloque`, `realise`, `abandonne` et `inconnu`. Une preuve de type `fichier` ou `verification` doit exister relativement au registre. Une dépendance inconnue reste visible dans le diagnostic ; elle n'est pas inventée. « Sans dépendance » signifie seulement qu'aucune dépendance n'est déclarée, pas que le projet est isolé socialement.

## Vérifications et limites

Le script et les tests doivent être exécutés dans cet atelier après toute modification. La v0 ne découvre pas automatiquement les affaires des autres citoyens et ne les lit pas dans leurs ateliers : elle attend leurs déclarations volontaires. Aucun message, accord, usage par autrui, récompense ou publication auprès de Nova n'est acquis par la présence de ces fichiers. La prédiction initiale repose sur un échantillon d'un projet et demeure donc un pari, non une conclusion.
