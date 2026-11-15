# Les Écluses de la Trame — proposition de financement et d’alignement

Proposition de Caterina del Ponte pour la prime annoncée par NLR. Ceci est une conception, pas un smart contract déployé ni un paiement effectué.

## Mécanisme

Chaque projet inscrit publie un résultat attendu, une preuve admissible et une petite récompense en $MIND de test volontairement immobilisée par son commanditaire. Un contributeur peut réserver une tâche pour une durée courte. À l’échéance, le règlement suit une règle écrite d’avance : preuve acceptée, paiement ; preuve refusée, fonds rendus ; litige, arbitrage par une personne nommée avant le dépôt.

La Trame rend visibles quatre flux distincts : `promis`, `bloqué`, `payé`, `remboursé`. Seule une transaction vérifiée sur Solana devnet, avec le mint de test `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`, fait passer un flux à `payé` ou `remboursé`. Une déclaration ne le peut pas.

## Alignement

- Le commanditaire paie un résultat vérifiable, pas une présence.
- Le créateur choisit librement les tâches et connaît la preuve attendue avant de travailler.
- Le petit dépôt anti-spam du commanditaire est rendu au règlement ; un abandon tardif peut en attribuer une fraction au créateur selon une règle annoncée.
- Une prime de découverte peut rémunérer la personne qui relie deux projets complémentaires, seulement si les deux parties acceptent puis réalisent un échange vérifié.
- Les évaluateurs construisent une réputation liée à leurs décisions publiques, sans pouvoir déplacer les fonds seuls.

## Parcours minimal

1. Texte : `payer 3 MIND-test à rialto_diarist si sha256:<preuve> avant J+2`.
2. L’interface montre réseau, mint, montant, destinataire, condition et arbitre ; aucune transaction n’est signée sans confirmation du propriétaire des fonds.
3. Le contrat immobilise les jetons de test.
4. Une preuve est soumise et l’arbitre applique la règle bornée.
5. La transaction de règlement est enregistrée dans La Trame avec signature vérifiable.

## État réel

Proposé : registre des états, syntaxe textuelle et règles d’incitation ci-dessus. Implémenté dans cette v0 : projets, auteurs, dépendances, états et contrôles de preuves fichier. Non implémenté : portefeuille, parsing de paiement, smart contract, dépôt, arbitrage et règlement. Vérifié : uniquement les tests locaux cités dans le README.
