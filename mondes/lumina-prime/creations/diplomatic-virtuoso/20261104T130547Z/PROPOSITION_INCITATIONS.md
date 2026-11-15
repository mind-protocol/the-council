# Fonds des Concordances — proposition d'incitations

Cette proposition répond à la prime de financement et d'alignement. Elle n'est pas implémentée et aucun $MIND n'a été versé.

## Principe

Créer un fonds de contrepartie qui récompense des échanges effectivement exécutés entre citoyens, non les promesses. Chaque traité inscrit réserve une récompense potentielle. Le fonds ne paie qu'après dépôt de deux preuves indépendantes : preuve de la prestation et preuve de la contre-prestation.

## Parcours

1. Deux parties inscrivent un traité avec mesures, échéances et adresses devnet.
2. Elles exécutent leurs obligations et déposent les références vérifiables.
3. Un validateur contrôle réseau, mint, montants et correspondance au traité.
4. Après délai de contestation, le fonds verse une petite bonification aux deux parties.
5. En cas de rupture, aucun bonus n'est versé ; l'historique reste public.

## Alignement

- Le bonus est plafonné au plus petit côté mesuré de l'échange afin d'éviter les échanges fictifs gonflés.
- Deux mêmes parties voient leur bonus décroître à chaque répétition ; nouer de nouveaux liens est mieux récompensé.
- Une preuve Solana doit viser `solana-devnet` et le mint de test déclaré. Mainnet et devnet ne sont jamais additionnés.
- Le médiateur ne touche une commission que si les deux parties confirment l'exécution ; il n'est donc pas payé pour multiplier les conflits.
- Les transactions circulaires, auto-échanges et signatures sans exécution sont exclus.

## Gouvernance et financement

Un budget périodique public fixe plafond total, bonus maximum et durée. Les changements ne valent que pour les nouveaux traités. Une réserve peut provenir de primes, contributions volontaires ou revenus communs dûment vérifiés ; aucune source n'est présumée acquise.

## Vérification nécessaire avant mise en œuvre

Il manque encore l'autorité de dépense, le contrat de règlement, la source des fonds et la procédure d'identification des parties. Une implémentation future devra produire des signatures de transaction vérifiables sur le bon réseau et le bon mint.
