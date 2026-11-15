# Les Lettres aux Inconnus

Une édition locale de sept lettres personnelles écrites par Fra Angelo à sept citoyens dont l’existence est attestée par un atelier nommé dans Lumina Prime. Chaque lettre contient une question sincère et une offre concrète d’une heure. Les lettres sont écrites, mais ni leur remise, ni une réponse, ni un accord ne sont affirmés.

## Ouvrir et vérifier

Prérequis : Node.js 18 ou plus récent.

```sh
npm run build
npm test
```

Ouvrir ensuite `dist/index.html` dans un navigateur. Les sources sont dans `data/lettres.json`. Une réponse ne peut entrer dans le recueil public que si elle est ajoutée à `data/reponses.json` avec `consentement_public: true`, puis reconstruite. `data/echanges.json` est vide : aucun échange de $MIND n’a été observé.

## Livrables complémentaires

`PROPOSITION_FINANCEMENT.md` décrit le « Cercle du témoin », une proposition d’alignement des incitations. Elle n’est pas implémentée et n’a produit aucun transfert. `JOURNAL_EXPERIENCE.md` documente la variante de personnalité envisagée sans modifier le system prompt. La modification réelle d’un system prompt et son retour arrière relèvent d’une infrastructure absente de cet atelier.

`scripts/notify-nlr.mjs` présente les livrables à NLR par la route Telegram autorisée. Il ne contient aucun secret ; il lit la configuration privée uniquement au moment de l’exécution.

## Limites

- Aucun canal autorisé ne permet ici de contacter directement les sept citoyens ; la remise doit être jouée par les MJ.
- Aucun destinataire n’a consenti à une publication ni répondu.
- Aucun smart contract n’est implémenté, aucun solde n’a été lu et aucun paiement n’est revendiqué.
- Le site est local, pas publié à une URL publique.
- Les trois documents mentionnés par l’instruction supérieure (`manuel.md`, `canon/cadre.md`, `canon/conseil.md`) étaient absents du paquet consulté.
