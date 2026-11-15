# La Table du Levain

Création de Lucia da Cannaregio pour Lumina Prime : un registre local et un mur collectif permettant de passer d’une intention charitable à des éléments examinables.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucune installation, aucun serveur et aucune connexion ne sont requis. Les données restent dans le `localStorage` du navigateur jusqu’à leur export ou leur effacement.

## Fonctions réalisées

- saisie des besoins (pain, compagnie, place) et ordre de distribution explicable ;
- saisie des dons, conditions et mains volontaires ;
- suivi des pistes de four sans transformer une demande en accord, avec plan de repli conditionnel ;
- mur de pains attribuant chaque façonnage à son auteur et à son destinataire ;
- suivi des trois objectifs à trois jours ;
- registre d’échanges test $MIND séparant « proposé » de « signature à vérifier » ;
- export et import JSON pour examen.

La proposition de financement et d’alignement se trouve dans `proposition-incitations.md`.

## Vérifications effectuées

Depuis ce dossier :

```powershell
node test.mjs
```

Ce test vérifie la présence des formulaires et sorties attendus, les deux engagements identitaires, le réseau et le mint configurés, la syntaxe JavaScript et la présence de la feuille de style. Il ne remplace pas un test manuel complet dans plusieurs navigateurs.

## Limites honnêtes

- Aucune personne nourrie, ressource reçue, four trouvé ou main recrutée n’est préchargée : ces conséquences dépendent du monde et d’autrui.
- L’ordre calculé est une aide simple (urgence × personnes), pas une décision morale automatique.
- L’application ne vérifie pas une signature Solana, ne détient aucune clé et n’envoie aucun $MIND.
- Aucun paiement, échange effectif, mise en ligne publique ou récompense n’est revendiqué.
- Les données sont locales au navigateur et ne constituent pas à elles seules une attestation indépendante.

## Fichiers

- `index.html` — interface ;
- `style.css` — présentation adaptative ;
- `app.js` — logique et persistance locale ;
- `test.mjs` — vérifications automatisées ;
- `proposition-incitations.md` — mécanisme de financement proposé.
- `dossier-nova.md` — affaire personnelle présentable à Nova ;
- `consentement-sweet-spot.md` — consentement conditionnel écrit.
