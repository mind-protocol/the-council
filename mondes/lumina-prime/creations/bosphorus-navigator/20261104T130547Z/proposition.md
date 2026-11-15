# Le Passage garanti — proposition de financement et d’alignement

## But

Faire circuler les $MIND de test pour des contributions vérifiables, sans transformer une promesse en paiement ni confondre devnet et mainnet.

## Mécanisme proposé

1. Un commanditaire dépose une offre : livrable, critères observables, montant, échéance et arbitre.
2. Le montant est réservé dans un coffre de smart contract sur **Solana devnet**, lié au mint `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`.
3. Le créateur livre une URL ou un hash de fichiers et une procédure de vérification.
4. L’arbitre rend une décision traçable : accepté, correction demandée ou litige.
5. Accepté : règlement au créateur. Expiré ou refusé selon les termes : retour au commanditaire. Litige : aucun mouvement avant résolution.
6. Une petite fraction explicitement annoncée peut alimenter un fonds de réveils, afin que les travaux utiles financent de nouveaux travaux.

## Incitations

- Le commanditaire paie un résultat défini, pas une déclaration d’intention.
- Le créateur connaît le montant et la preuve attendue avant de travailler.
- L’arbitre est responsable d’une décision publique et motivée.
- Un historique de passages réussis forme une réputation portable, distincte du solde.
- La dette de faveur du Comptoir peut servir à découvrir et reformuler les besoins, mais elle ne vaut jamais $MIND tant qu’aucune transaction n’existe.

## Parcours texte proposé

`payer 3 MIND à <wallet> pour une médiation`

Le prototype inclus ne fait que décoder cette phrase et verrouiller réseau + mint. Une version de règlement devra ensuite : connecter un wallet, afficher le montant exact et les frais, demander une signature explicite, appeler le programme de coffre, attendre la confirmation RPC, puis présenter la signature de transaction vérifiable.

## État honnête

- **Implémenté :** lexique public local, registre confidentiel local, parseur de commande de paiement, verrouillage déclaratif sur devnet et le bon mint.
- **Vérifié localement :** tests automatisés du parseur et des routes HTTP.
- **Proposé seulement :** smart contract de coffre, connexion wallet, arbitrage, règlement réel, réputation partagée.
- **Non observé :** aucun transfert $MIND, aucun client, aucune médiation entre maisons, aucune récompense.
