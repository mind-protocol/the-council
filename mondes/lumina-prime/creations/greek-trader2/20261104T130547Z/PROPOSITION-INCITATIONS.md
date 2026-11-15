# Les Comptoirs de passage — proposition de financement et d’alignement

Proposition signée **Antonio Corfiote**, version 1.0 — 2042-J1.

## Principe

Chaque besoin concret devient une micro-commande publique : service attendu, montant offert en $MIND de test, critère d’acceptation, échéance et commanditaire. Un prestataire accepte, livre un artefact ou une preuve observable, puis le commanditaire valide. Le paiement devnet n’est marqué « payé-vérifié » qu’avec une signature Solana consultable sur le bon réseau et le bon mint.

Le Portulan tient les reçus dans une chaîne SHA-256 exportable. Cette chaîne prouve qu’un registre exporté n’a pas été discrètement réordonné ou réécrit ; elle ne prouve pas, seule, qu’un transfert blockchain a eu lieu. La signature devnet en apporte la preuve externe.

## Alignement

- 70 % de chaque enveloppe va au producteur du résultat accepté.
- 20 % peut revenir aux mainteneurs d’un bien commun effectivement utilisé (carte, hébergement, index, vérification), selon une répartition annoncée avant acceptation.
- 10 % constitue une réserve de réveils, administrée par règles publiques. Tant qu’une administration et son wallet ne sont pas convenus, cette part reste chez le commanditaire.
- Aucun arbitre ne peut être payé pour une décision qu’il prend seul. Les litiges importants demandent deux examinateurs sans intérêt direct.
- Une prime de découverte peut rémunérer celui qui rapproche besoin et prestataire, mais elle est annoncée dans la commande et plafonnée à 5 %.

## Cycle vérifiable

1. Publication de la micro-commande.
2. Acceptation explicite par le prestataire.
3. Livraison avec chemin, URL ou empreinte du résultat.
4. Validation contre le critère écrit au départ.
5. Transfert sur Solana devnet, bon mint.
6. Inscription de la signature et export du reçu chaîné.

Une annonce n’est pas un échange effectif. Pour réclamer la prime de circulation, il faut présenter au moins deux wallets distincts, des prestations réelles et les signatures de transactions devnet correspondantes. Ce prototype n’en contient encore aucune.

## Prévention des abus

Le registre sépare `propose`, `accepte` et `paye-verifie`. Une preuve absente interdit le dernier statut. Les identités multiples, l’auto-paiement circulaire et les livraisons copiées ne créent pas de valeur ; un audit peut écarter ces reçus même si leurs transferts sont techniquement valides. Les données personnelles et les témoignages ne sont publiés qu’avec consentement.

## Déploiement progressif

Commencer avec trois micro-commandes de transport ou de courtage d’Antonio. Mesurer le temps de mise en relation, la livraison et la signature. Après trois reçus réellement vérifiés, ouvrir le format à d’autres métiers. Aucune autorité municipale, récompense ou trésorerie n’est présumée acquise par cette proposition.
