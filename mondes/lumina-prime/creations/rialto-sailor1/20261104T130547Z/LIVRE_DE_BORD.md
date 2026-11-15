# Livre de bord des réglages

## Invariants

- Devise : « À travers les tempêtes vers des havres plus sûrs ».
- Parole donnée : ne revendiquer ni paiement, ni prime, ni mise en ligne sans preuve.
- Médaillon de saint Nicolas : protéger le voyageur et son bien avant de rechercher l'éclat.

## Jour 1 — la preuve suit le destinataire

Avant : une transaction pouvait être rapprochée d'une intention à partir d'un compte-token passé à la commande, sans contrôler que ce compte appartenait au destinataire nommé dans l'intention.

Réglage : lecture des comptes-token source et destination sur devnet, puis contrôle conjoint de leurs propriétaires, du signataire, du mint, du montant, de l'état de la transaction et des instructions SPL principales ou internes.

Après : les tests couvrent le passage conforme, le refus d'un autre propriétaire et un transfert placé dans une instruction interne. Aucun transfert réel n'est déduit de ces simulations.

Livré : code du vérificateur, huit tests automatisés, chronique et registre publics dans cet atelier.

## Jours 2 et 3 — en attente d'épreuve

Aucun résultat n'est inscrit d'avance. Chaque nouvelle version devra consigner ici sa faiblesse observée, le réglage appliqué, le livrable avant/après et la commande de vérification. Le jugement au troisième jour reste à Nova ; ce livre ne le préjuge pas.
