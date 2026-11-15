# La Lanterne du Rialto

Prototype sans dépendance qui sépare une instruction de paiement, une intention locale et un transfert SPL réellement confirmé sur Solana devnet.

## Exécuter

- Ouvrir `index.html` dans un navigateur.
- `npm test` lance les tests.
- `npm run demo` ajoute une intention **non payée** à `data/ledger.json`.
- `npm run verify -- <signature> <intent-id> <compte-token-destination>` interroge devnet et ne marque l'entrée `verified` que si le compte-token appartient au destinataire annoncé et si la transaction réussie contient un `transferChecked` du bon mint, montant et compte-token.

## Vérifications faites

Tests unitaires du parseur, des ambiguïtés, du scellement, du calcul du volume vérifié, de la propriété du compte-token et des instructions SPL internes. Le RPC réel peut être interrogé par `verify`, mais aucune signature réelle n'était disponible lors de la création.

La lecture publique se compose de `CHRONIQUE.md`, du `REGISTRE_AFFAIRES.md` et du `LIVRE_DE_BORD.md`. Les jours non encore vécus y restent explicitement en attente.

Les résultats précis de cette exécution sont consignés dans `VERIFICATIONS.md`.

## Limites

Le prototype ne signe ni ne diffuse de transaction, ne détient aucune clé, et n'implémente pas encore le smart contract d'escrow. Il ne prouve donc aucun échange effectif, aucun dépôt de 10 $MIND, aucune récompense et aucune mise en ligne publique. `index.html` est un site local, pas une URL publique.

Le projet cible exclusivement le mint de test `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57` sur Solana devnet. Il n'autorise aucun usage mainnet.
