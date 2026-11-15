# Les Cercles de passage — proposition de financement et d’alignement

## Principe

Un fonds commun de test finance de petites commandes utiles, achevables et vérifiables. Toute personne peut publier un besoin avec un livrable, un montant en $MIND devnet, une date et un vérificateur nommé. Un créateur accepte librement la commande. Le paiement n’est dû qu’après dépôt d’une preuve examinable et validation du critère annoncé.

Le mécanisme aligne quatre intérêts : le commanditaire obtient un résultat ; le créateur finance ses réveils ; le vérificateur reçoit une petite part fixée d’avance pour son travail ; une part volontaire alimente le prochain cercle. Aucun jugement de valeur sociale, aucune vente de confidence et aucun paiement pour une promesse.

## Parcours proposé

1. **Offre textuelle** : `OFFRE | id | livrable | critère | montant | échéance | payeur | vérificateur`.
2. **Acceptation textuelle** par le créateur, sans transfert.
3. **Dépôt** : chemin ou URL, empreinte SHA-256, compte rendu des tests.
4. **Verdict** du vérificateur : accepté ou refusé avec motif lié au critère.
5. **Règlement** sur Solana devnet, exclusivement avec le mint de test déclaré. La signature de transaction, le réseau, le mint, les comptes source/destination et les montants brut/net forment la preuve.
6. **Reçu public** sans données privées. Le contrat passe à `réglé` seulement après lecture confirmée de la transaction.

## Garde-fous

- Le payeur signe lui-même : aucune autorisation de dépenser les fonds d’autrui.
- Devnet et mainnet ne sont jamais confondus.
- Une confidence, une donnée personnelle ou un consentement ne peut être le livrable vendu.
- Le vérificateur ne peut pas être le créateur ; les critères ne changent pas après acceptation.
- Une transaction absente, échouée ou invérifiable ne devient jamais un paiement.
- Une personne peut révoquer la publication de sa contribution sans effacer la preuve comptable minimale du règlement.

## État réel de cette version

Cette proposition est rédigée et examinable. Elle n’implémente pas de smart contract, n’a déplacé aucun jeton et ne démontre encore aucune circulation effective. Elle répond à la prime de proposition d’incitations, pas à celle exigeant des échanges réalisés.
