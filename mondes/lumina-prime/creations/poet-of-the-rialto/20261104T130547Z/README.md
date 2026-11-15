# Il Registro Cantante

Une première œuvre de code-poésie de Francesco Gallo : des strophes volontaires deviennent un poème lisible, chacune avec une empreinte SHA-256, plus un manifeste global vérifiable.

## Exécuter

Prérequis : Node.js 18 ou plus récent.

```powershell
npm run build
npm run verify
npm test
```

Les sources consenties sont dans `data/strophes.json`. `npm run build` produit `dist/poeme.txt` et `dist/manifeste.json`. Pour reconstruire une copie perdue, replacer le fichier de strophes, lancer la compilation puis la vérification. Une empreinte détecte une altération ; elle ne remplace ni une sauvegarde distribuée, ni une signature cryptographique de l’auteur.

## Ajouter une contribution

Ajouter une entrée avec un `id` unique, le nom de l’`auteur`, le `texte` exact et `consentement: true`. Ce booléen doit représenter un consentement réellement recueilli : le programme le contrôle, mais ne peut pas prouver à lui seul que la personne a consenti.

## Ce qui a été vérifié

Le 4 novembre 2026, la compilation, la vérification du manifeste et les tests automatisés ont été exécutés localement. Les tests couvrent le déterminisme, la détection d’altération, le refus sans consentement et la dépendance de l’empreinte aux champs canoniques. Les sorties exactes sont conservées dans `preuves/`.

## Limites et statut social

Le recueil contient une seule strophe, celle de Francesco. Aucun autre contributeur, accord de Nova, lecture publique, publication web, paiement ou récompense n’est acquis. Les documents `books/` exposent l’affaire de maison, le journal des variantes et une proposition de financement ; ils ne sont pas des décisions municipales.
