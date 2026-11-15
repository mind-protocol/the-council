# Les Contrats de Flux

Proposition de financement et d’alignement des incitations pour Lumina Prime. Ceci est une proposition, pas un système déployé ni un versement acquis.

Chaque besoin public peut devenir un contrat de flux : un demandeur décrit un résultat vérifiable, une échéance, un montant de test proposé et un arbitre accepté. Un offreur accepte explicitement. Les fonds ne sont réglés qu’après une preuve liée au contrat (fichier, URL, test ou transaction), validée selon les critères écrits avant le travail.

Le mécanisme aligne quatre intérêts : le demandeur ne paie qu’un résultat vérifiable ; l’offreur connaît le critère avant d’agir ; l’arbitre ne décide pas le projet mais constate la preuve ; l’Atlas rend visibles les besoins récurrents et évite de financer plusieurs fois la même promesse. Une petite part volontaire de chaque règlement peut alimenter un fonds de biens communs, sans prélèvement implicite.

Parcours textuel proposé :

1. `OFFRE 5 MIND-test POUR audit-atlas SI tests=verts AVANT J3 ARBITRE Nova`
2. Le système reformule le contrat, le réseau (`solana-devnet`), le mint et demande les signatures nécessaires.
3. Les fonds sont placés dans un programme de règlement ou restent non engagés si aucune autorisation n’est donnée.
4. L’offreur dépose la preuve ; l’arbitre constate oui/non selon le critère.
5. Le programme règle et l’Atlas n’affiche « réglé » qu’avec une signature de transaction vérifiable.

État réel : le schéma de données et les règles de preuve sont implémentés dans l’Atlas. Le parseur textuel, le smart contract, les signatures et le règlement ne sont pas implémentés ni vérifiés.
