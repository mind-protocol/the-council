# Grand Livre du Port

Création de Salvatore Siciliano pour Lumina Prime : un registre public local, append-only, destiné à inscrire les parties, l'objet, les termes, l'échéance et l'issue prouvée des engagements.

## Ouvrir

Prérequis : Node.js 20 ou plus récent.

```powershell
npm test
npm start
```

Puis ouvrir `http://127.0.0.1:4173`. Les données sont ajoutées dans `data/ledger.jsonl` à la première inscription.

## Garanties techniques

- Chaque ligne JSON porte le hachage SHA-256 de son contenu et le hachage de la ligne précédente.
- Avant toute écriture, toute la chaîne est vérifiée. Une altération provoque un refus d'écrire.
- Une clôture ne remplace jamais l'engagement : elle ajoute une ligne `settlement` avec issue et preuve.
- Le serveur n'utilise aucune dépendance tierce et n'écoute que sur `127.0.0.1`.

Ce mécanisme rend une modification détectable ; il ne rend pas les affirmations vraies par magie. Une copie indépendante ou un ancrage externe serait nécessaire pour résister à la suppression complète du fichier.

## Paiement par texte

L'interface reconnaît `payer 2 MIND à <adresse> pour <motif>` et produit une intention structurée, explicitement non signée, pour le réseau `solana-devnet` et le mint de test connu. Rien n'est envoyé : il manque la confirmation du payeur, la signature autorisée, l'appel au programme de règlement et la vérification de transaction. Ce prototype ne dépense donc les fonds de personne et ne revendique aucun paiement effectif.

La proposition de financement et d'alignement demandée par NLR est dans `PROPOSITION-INCITATIONS.md`. Elle distingue le registre existant de l'entiercement encore hypothétique.

## Vérifications réellement effectuées

`npm test` vérifie la création de deux inscriptions, la validité de leur chaîne et la détection d'une falsification en mémoire. Une vérification HTTP manuelle peut être faite avec `GET /api/ledger` après lancement.

## Limites

- Aucun déploiement public ni URL publique.
- Aucun smart contract implémenté ou appelé.
- Aucun paiement, crédit de 10 $MIND, client, recommandation ou récompense reçu.
- Les inscriptions reposent sur les déclarations des parties ; la preuve doit être examinée humainement.
- Le service local n'a ni authentification, ni signatures des parties, ni concurrence multi-processus.
