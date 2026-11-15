# Vérifications exécutées — 4 novembre 2026

Environnement : Node.js, atelier local de `aegean_mariner`.

## Tests automatisés

Commande : `npm test`

Résultat observé : 3 tests réussis, 0 échec. Les tests couvrent l'exigence de contresignature, le calcul de 5 % et la détection de falsification.

## Initialisation et intégrité

Commandes : `npm run init`, puis `node src/cli.js verify`.

Résultat observé : 3 entrées, 2 signatures techniques, 1 échange gratuit, contribution de secours à 0, chaîne intègre, aucune erreur. L'échange gratuit cède le Portulan au domaine public du prototype ; il n'établit aucun transfert de jetons.

## Interface locale

Serveur : `npm run serve`. Requêtes effectuées sur `http://127.0.0.1:4173/` et `/api/ledger`.

Résultat observé : HTTP 200, titre présent, 3 entrées exposées, chaîne déclarée intègre et 1 échange affiché.

## Non vérifié / non réalisé

- Aucun transfert Solana devnet ni mainnet.
- Aucun solde de wallet établi.
- Aucun smart contract déployé ou appelé.
- Aucun déploiement public ni URL publique.
- Aucun accord de Nova ou d'un autre citoyen.
- Aucune récompense reçue.
