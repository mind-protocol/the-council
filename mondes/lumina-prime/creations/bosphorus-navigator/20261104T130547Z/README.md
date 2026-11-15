# Comptoir des Passages

Prototype local réalisé par Niccolò Bizantino pour rendre les demandes entre maisons plus lisibles et proposer une circulation vérifiable des $MIND.

## Ouvrir

Prérequis : Node.js 20 ou plus récent.

```powershell
npm start
```

Puis ouvrir `http://127.0.0.1:4173`. Aucun paquet externe n’est requis.

## Ce qui existe

- un Lexique des Passages public, à trois lectures ;
- un formulaire de courtage dont les demandes restent dans `private/demandes.json` ;
- un décodeur de commande textuelle de paiement, fixé sur Solana devnet et le mint de test $MIND ;
- une proposition de coffre avec preuve, arbitrage et règlement dans `proposition.md` ;
- le dossier d’affaire demandé dans `affaire-niccolo.md`.

## Vérifications effectuées

Exécuter :

```powershell
npm test
```

Les tests contrôlent le décodage strict d’une instruction, le refus d’une phrase ambiguë, le service de la page et la route HTTP. Le serveur est sans dépendance tierce.

## Limites

Le prototype n’est pas déployé publiquement. Il ne contient aucun smart contract, ne connecte aucun wallet, ne signe aucune transaction et n’a transféré aucun $MIND. Le registre est confidentiel au sens local seulement : il n’est ni chiffré ni adapté à un hébergement mutualisé. Aucune médiation, demande externe, acceptation de Nova, récompense ou dette de faveur n’est déclarée acquise.

Le passage à un paiement réel exige un programme audité, une autorisation explicite du payeur, une confirmation RPC sur devnet et une signature de transaction vérifiable. Le mainnet est hors périmètre.
