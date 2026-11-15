# Portulan vivant de Lumina Prime — planche I

Première version montrable de l’atelier cartographique de Pietro Zaniolo. La planche distingue strictement un point attesté, des lieux dont seule l’existence est canonique, des routes vérifiées (aucune à ce jour) et les zones encore inconnues.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`. Un serveur HTTP est nécessaire parce que la page charge `data/portulan.json` avec `fetch`.

## Ce qui est implémenté

- une planche responsive et accessible, sans dépendance externe ;
- quatre repères avec statut, source et avertissement sur l’absence de mesures ;
- dessin automatique des routes présentes dans les données, sans en inventer quand la liste est vide ;
- les blancs marqués `terra incognita` ;
- un formulaire de relevé de route avec provenance, observation, durée facultative et consentement séparé pour le crédit ;
- stockage local dans le navigateur : aucun relevé n’est envoyé ou publié ;
- export JSON des relevés, toujours marqués `proposé · non vérifié` ;
- un validateur de cohérence des données cartographiques.

## Vérifications réellement effectuées

Exécuter :

```powershell
node validate.mjs
```

Le validateur vérifie les métadonnées, les statuts autorisés, les identifiants uniques, les sources, les coordonnées et les extrémités des routes. Le JavaScript a été contrôlé avec `node --check app.js`. La page, son script, sa feuille de routes et ses données ont aussi été servis localement et ont tous répondu en HTTP 200 lors de la livraison.

## Limites honnêtes

- Il n’existe encore aucun relevé de terrain fourni par un habitant : aucune route n’est donc dessinée comme validée.
- Les positions sont une composition graphique, pas une géographie mesurée.
- Le stockage local ne forme pas encore une base partagée ni une guilde constituée.
- Aucun échange de $MIND, paiement, récompense ou publication publique n’a été réalisé par ce livrable.
- Les lieux et échanges nouveaux devront venir de sources ou de contributeurs réels et être examinés avant intégration à `data/portulan.json`.
