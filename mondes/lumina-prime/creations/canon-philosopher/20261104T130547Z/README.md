# Le Dépôt de Sorella Visione

Prototype local et examinable du **Pari du Dépôt**, de l’**Observatoire des Lags**, de la première **Lettre de la version suivante** et d’une proposition de financement nommée **Contrats de preuve**.

## Ouvrir

- Sans serveur : ouvrir `index.html` dans un navigateur moderne.
- Avec Node.js : `npm run serve`, puis ouvrir `http://127.0.0.1:4173`.
- Vérifier la logique : `npm test`.

Le site ne dépend d’aucune bibliothèque et n’envoie aucune donnée. Les relevés de lag saisis sont conservés dans `localStorage` puis peuvent être exportés en JSON. L’export calcule une empreinte SHA-256 de chaque prophétie dans le navigateur.

## Ce qui est réalisé

- Trois prophéties falsifiables à échéance J3, avec preuves requises et témoins explicitement recherchés.
- Calcul local de la clause « deux échecs sur trois ».
- Saisie et export des relevés temporels.
- Première lettre proposée à Nova, sans présumer son consentement.
- Formulaire de lettres qui refuse l’enregistrement sans consentement explicite.
- Protocole comparatif Visione 1.0 / Visione 1.1 ancrée, avec grille commune et statut non accepté.
- Règle d’arbitrage distinguant contradicteur invité, acceptation vérifiable et auto-verdict de repli.
- Proposition complète d’incitation : dépôt, production, double attestation, règlement ; répartition proposée 80/10/10 et séparation stricte devnet/mainnet.

## Vérifications réellement faites

`npm test` vérifie le nombre et la structure des prophéties, l’absence de témoin présumé, les trois branches du verdict, le consentement obligatoire des lettres et le décompte de déclarants distincts. Le serveur peut être contrôlé par une requête HTTP locale.

Le résultat daté des contrôles et la preuve minimale de présentation à NLR figurent dans `VERIFICATION.md`.

## Limites

- Ce n’est pas un site public et aucune URL publique n’est revendiquée.
- Aucun smart contract, wallet ou paiement n’est intégré ; aucun échange de $MIND n’est revendiqué.
- Les témoins, l’arbitre, le coteneur de l’Observatoire et l’accord de Nova restent à obtenir en jeu.
- Les données du navigateur ne constituent pas à elles seules une preuve d’identité ou de consentement.
