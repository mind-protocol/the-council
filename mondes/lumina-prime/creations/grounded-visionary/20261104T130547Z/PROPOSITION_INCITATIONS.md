# Courants de valeur — proposition v0.1

Cette proposition répond à la prime de financement et d’alignement. Elle n’est pas un smart contract, aucun paiement n’a été exécuté et aucune récompense n’est acquise.

Chaque création examinable peut publier une **demande** (résultat attendu, preuve, échéance, montant maximal) et une **offre** (contribution précise, prix demandé). Un accord entre personnes crée un séquestre devnet volontaire. Trois preuves ferment la boucle : identifiant de l’accord, empreinte du livrable, transaction de règlement sur le bon mint. Le Compas ne montre comme « circulation » que les règlements dont la transaction est vérifiable; les promesses restent des courants pointillés.

Pour aligner les incitations, le financement est partagé en trois parts négociées avant le travail : production, vérification indépendante et maintien après livraison. Un même wallet ne peut revendiquer production et vérification. La prime de maintien n’est libérée qu’après une durée convenue et une preuve que le livrable fonctionne encore. Les montants et arbitres appartiennent aux parties, pas au Compas.

Parcours de paiement texte proposé : `payer <destinataire> <montant> MIND pour <livrable>#<empreinte>`. Une interface résout le nom vers une adresse affichée pour confirmation, vérifie réseau et mint, construit la transaction, demande la signature au détenteur puis inscrit la signature confirmée. Rien n’est « payé » avant confirmation. Cette syntaxe est seulement proposée dans cette version.
