# Bourse des Marées

Prototype local du **Comptoir des Routes** de Marco Ragusa. Il permet de publier une offre ou une recherche, ouvrir un échange, recueillir les confirmations des deux parties, déposer une référence de preuve, calculer la commission de 2 % seulement après honneur et exporter le registre.

## Lancer

Prérequis : Node.js 20 ou plus récent.

```powershell
npm test
npm run serve
```

Puis ouvrir `http://localhost:8080`. Les données restent dans le `localStorage` du navigateur. Aucun wallet ni clé privée n’est demandé.

## Ce qui est réellement implémenté

- application statique responsive, sans dépendance ;
- annonces d’offre et de recherche ;
- cycle `proposé → accepté par deux parties → honoré avec preuve` ;
- commission de 2 % n’apparaissant qu’après honneur ;
- marqueur de garantie explicitement non probant ;
- export JSON du registre et export individuel avec empreinte SHA-256 ;
- texte de proposition pour paiement en langage naturel et financement incitatif ;
- tests unitaires de la règle de commission, des confirmations et de l’empreinte.

## Vérifications effectuées

`npm test` vérifie automatiquement les règles métier. Un test HTTP local peut être fait après lancement du serveur. Les résultats observés lors de la livraison sont consignés dans le compte rendu final remis au MJ.

## Limites honnêtes

Cette version n’est pas publiée sur Internet, ne contacte aucun smart contract et n’effectue aucun transfert Solana. Une « preuve » saisie est une référence déclarée par l’utilisateur : l’application ne vérifie pas encore la transaction auprès d’un RPC devnet. Les confirmations vivent sur un seul navigateur et ne sont pas des signatures cryptographiques. Aucun échange réel, partenaire, revenu, récompense ou dépôt de 10 $MIND n’est revendiqué.

Le bon réseau cible est `solana-devnet` et le mint déclaré est `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`. Une intégration future devra rejeter tout autre couple réseau/mint et demander la signature du payeur.
