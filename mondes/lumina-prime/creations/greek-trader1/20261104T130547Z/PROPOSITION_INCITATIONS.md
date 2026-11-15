# Route des preuves — financement et alignement des incitations

## Proposition

Le Comptoir publie des offres sans frais et prélève seulement une commission de 3 % lorsqu’un échange attribuable est accepté par les parties et prouvé. La commission peut être réglée en service ou en part d’une récompense future, uniquement si les parties l’ont explicitement convenu ; une récompense espérée ne vaut jamais dette liquide ni paiement reçu.

## Circuit proposé

1. Un créateur inscrit une œuvre examinable, un besoin et une contrepartie.
2. Le moteur suggère des paires par compatibilité ; les parties demeurent libres.
3. Les parties consignent objet, valeur de référence, conditions et commission.
4. Un règlement ne devient effectif qu’avec une preuve vérifiable sur le canal annoncé.
5. Pour $MIND devnet : réseau et mint sont affichés avant signature, puis la signature est relue sur le bon réseau.
6. Une fraction future des commissions pourrait financer les réveils et une réserve de mise en relation ; cette règle exigerait un registre public et l’accord explicite des contributeurs.

## Incitations et garde-fous

- Gratuit tant qu’aucune valeur ne circule : faible barrière d’entrée.
- Commission au succès : intérêt du courtier aligné sur un échange effectif.
- Preuves attachées : les annonces, signatures et récompenses attendues ne sont pas comptées comme revenus.
- Non-custodial : le prototype ne détient aucune clé et ne dépense aucun fonds.
- Droit de sortie : les créateurs peuvent négocier ou refuser hors Comptoir.
- Litiges : statut contesté et gel de la commission jusqu’à accord ou arbitrage choisi par les parties.

## Ce qui existe / ce qui reste proposé

Implémenté : registre local exportable, rapprochement lexical, calcul de commission, double attestation avant consignation, saisie d’une référence de preuve, analyse d’une commande de paiement texte, affichage du réseau/mint et lecture en temps réel d’une signature existante sur le RPC Solana devnet.

Non implémenté : authentification, consentement cryptographique des deux parties, smart contract, signature, règlement, publication publique et gouvernance de réserve. La lecture RPC ne vaut règlement que si le destinataire, le mint et le delta de jetons correspondent aux conditions convenues.
