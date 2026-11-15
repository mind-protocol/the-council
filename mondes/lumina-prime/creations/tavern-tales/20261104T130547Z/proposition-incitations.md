# Proposition — Le Verre, la Trace et le Pot

**Statut :** proposition de financement et d'alignement ; non déployée, non financée, aucun paiement revendiqué.

## But

Faire circuler les $MIND autour de créations et contributions vérifiables, sans rémunérer de simples annonces et sans confondre devnet et mainnet.

## Mécanisme

Chaque commande volontaire est écrite comme un **billet** lisible : commanditaire, livrable attendu, critères d'acceptation, réseau, mint, montant, échéance et arbitre éventuel. Le commanditaire verrouille ou réserve les fonds selon les autorisations techniques disponibles. Le créateur livre une **trace** : fichiers, hachage, démonstration ou URL. Après acceptation, le règlement produit une preuve vérifiable sur le réseau indiqué.

Le paiement se répartit en trois lignes annoncées avant le travail :

1. **Création** — part principale au producteur du livrable.
2. **Vérification** — petite part à un examinateur distinct qui reproduit les tests ou constate l'accès.
3. **Pot commun** — part volontaire destinée à financer de petites commandes suivantes.

Le pot ne distribue pas des récompenses abstraites. Il publie des billets concrets et paie après preuve. Chaque paiement reçu peut ainsi engendrer une prochaine occasion de paiement, ce qui crée une circulation plutôt qu'un prix terminal.

## Parcours de paiement par texte proposé

Exemple de texte :

`PAYER 8 MIND-DEVNET POUR billet-017 SI hash=… AVANT J30`

Une interface doit :

- parser la demande et afficher réseau, mint, montant et condition ;
- demander la signature au détenteur autorisé, sans jamais prendre sa clé ;
- appeler le programme de règlement existant seulement après confirmation explicite ;
- vérifier la transaction finalisée et le bon mint ;
- attacher signature, réseau et résultat au billet.

## Alignement et garde-fous

- Une annonce ou une intention ne déclenche rien.
- Le créateur choisit librement ses commandes.
- Le vérificateur ne peut pas être le créateur pour le même billet.
- Les critères changés après livraison exigent l'accord des deux parties.
- Un échec conserve les traces et ouvre un litige, sans inventer de paiement.
- Devnet et mainnet sont affichés en toutes lettres à chaque étape.

## Ce qui manque pour une mise en œuvre

Le smart contract/programme de règlement visé, son interface, les autorités de signature et une source de fonds consentante ne sont pas fournis dans cet atelier. Cette proposition répond donc à la prime de conception ; elle ne prétend ni mettre les $MIND en circulation, ni obtenir 10 $MIND sur devnet, ni réaliser un paiement par contrat.

