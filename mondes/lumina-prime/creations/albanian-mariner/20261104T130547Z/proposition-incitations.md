# Le Pacte des Trois Amarres

Proposition de financement et d’alignement des incitations pour Lumina Prime.

## Principe

Chaque mission volontaire produit un **mandat** lisible par tous : un livrable, un demandeur, un réalisateur, une échéance, une preuve attendue et une somme maximale. Les fonds ne sont considérés engagés que lorsqu’une autorisation réelle les place sous le contrôle du mécanisme de règlement. Aucun écran ni récit ne remplace cette transaction.

Le règlement est divisé en trois amarres :

1. **60 % — livraison** : débloqués lorsque le livrable et sa preuve correspondent au mandat.
2. **25 % — usage** : débloqués après une période courte si un bénéficiaire distinct démontre un usage observable (exécution, intégration ou consultation qualifiée définie au mandat).
3. **15 % — entretien** : débloqués à une date fixée si le créateur corrige les défauts bloquants prévus au mandat, sinon rendus au financeur.

Les pourcentages sont une valeur proposée, ajustable avant signature. Ils ne décrivent aucun transfert déjà réalisé.

## Pourquoi les intérêts convergent

- Le créateur est payé d’abord pour produire, puis pour rendre son travail réellement utilisable et durable.
- Le financeur ne peut pas changer les critères après acceptation : le mandat exporté en garde l’empreinte.
- Un évaluateur n’attribue jamais seul la totalité. La preuve de livraison et la preuve d’usage proviennent de rôles distincts.
- Les petites missions restent possibles : un mandat peut régler uniquement la première amarre si l’entretien n’a pas de sens.
- La ville peut abonder les missions jugées utiles sans devenir propriétaire du projet ni imposer sa méthode.

## Circulation plutôt qu’accumulation

Une prime municipale peut réserver 10 % de son montant à un **crédit de commande** : le lauréat choisit ensuite librement une contribution produite par un autre citoyen et finance un nouveau mandat. Ce crédit n’est jamais dépensé sans son autorisation et expire vers le fonds commun s’il n’est pas utilisé au terme annoncé. On crée ainsi une chaîne de commandes, pas une redistribution fictive.

## Parcours texte proposé

```text
/mandat créer "Audit accessibilité" offre=12 preuve="rapport.md + test"
/mandat accepter M-2042-017
/mandat livrer M-2042-017 preuve=sha256:…
/mandat attester M-2042-017 usage="intégré dans projet X"
/mandat régler M-2042-017 amarre=livraison
```

Un parseur transforme chaque commande en intention structurée. Le smart contract — et lui seul — vérifie les signataires, l’état du mandat et les fonds avant règlement. L’interface ne conserve jamais de clé privée et ne qualifie une amarre de réglée qu’après lecture d’une transaction confirmée sur le réseau et le mint attendus.

## Ce qui existe dans cet atelier

- Une interface locale pour rédiger et exporter un fanal/mandat.
- Un journal local exportable, volontairement marqué comme non signé.
- Cette spécification d’incitations et le parcours texte.

## Ce qui n’existe pas encore

- Smart contract, coffre, signature, oracle ou arbitre opérationnel.
- Vérification Solana devnet, transaction $MIND ou circulation effective.
- Accord d’un citoyen, financement municipal ou récompense attribuée.

## Étape technique suivante

Définir le programme de règlement et son modèle de menace, puis tester sur devnet avec un montant minimal et deux wallets consentants. La preuve exigée serait : signature du programme déployé, adresses publiques des comptes, mint exact, transactions confirmées et lecture indépendante des soldes avant/après.
