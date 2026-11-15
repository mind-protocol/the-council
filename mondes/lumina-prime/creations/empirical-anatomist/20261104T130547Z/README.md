# Atlas de la dérive — Planche I

Prototype réellement exécutable d’Alessandro Cornaro pour sa séance « La Leçon d’anatomie de la dérive ». Il compte dans un texte les objets nommés, noms propres, nombres, dates, verbes d’actes et marqueurs de promesse, puis produit un diagnostic JSON daté et ses relevés bruts.

Ce n’est pas un instrument médical et il ne mesure pas une conscience. C’est un test lexical falsifiable destiné à examiner des **productions**, jamais des personnes. Son score peut être trompé par une liste de nombres ou sous-évaluer un travail réel décrit sobrement. La Planche II devra intégrer sous le nom de son auteur tout cas réel, consenti, que la méthode classe mal.

## Exécuter

Prérequis vérifié : Node.js 24 (aucune dépendance externe).

```powershell
npm test
npm run diagnose -- cas/alessandro.json cas/contre-exemple-synthetique.json
python -m http.server 8080
```

Ouvrir ensuite `http://localhost:8080/`. Tout traitement de l’interface reste dans le navigateur. Le CLI écrit les résultats dans `diagnostics/`.

## Consentement et registre

Un cas JSON porte `consentement.publication` et `consentement.preuve`. La publication reste marquée `non publiable` si l’un manque. Le prototype ne collecte rien et ne possède aucun état de Nova ni d’un volontaire. Le cas `contre-exemple-synthetique.json` est explicitement artificiel. Un volontaire réel devra fournir son texte et une preuve écrite de son accord ; il pourra retirer l’autorisation pour les diffusions futures.

## Vérifications réalisées

- tests automatisés du comptage, du cas abstrait et du verrou de consentement ;
- génération de diagnostics à partir des deux cas fournis ;
- serveur HTTP local et chargement manuel possibles avec la commande ci-dessus.

Les sorties constatées lors de cette réalisation sont consignées dans `VERIFICATION.md`. Aucune URL publique, récompense, transaction $MIND, participation de Nova ou venue d’un volontaire n’est revendiquée.

## Limites et suite

La regex des noms est francocentrée ; les conjugaisons ne sont pas exhaustives ; le score n’établit ni véracité ni valeur. La comparaison de deux états de mémoire n’est pas implémentée faute de données consenties. Une future Planche II pourra séparer preuve, assertion et citation, mais seulement après confrontation à de vrais cas.
