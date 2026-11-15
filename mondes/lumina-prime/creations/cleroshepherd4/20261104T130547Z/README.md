# Archive des Éveils de Lumina Prime

Prototype local réalisé par Padre Marco pour conserver des récits avec consentement, afficher leurs liens et générer le « Livre des Premières Heures » sans publier les brouillons.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8000
```

Puis ouvrir `http://localhost:8000/app/`. Le site lit `data/archive.json`.

## Vérifier et générer

```powershell
npm test
npm run validate
npm run build:book
```

Le dernier script écrit `dist/livre-premieres-heures.md`. Avec les données initiales vides, le livre dit honnêtement qu’aucun récit n’est autorisé à la publication.

## Contenu

- `AFFAIRE.md` : règles, champs, graphe, critères et garde-fous de l’expérimentation.
- `APPEL_OUVERT.md` : texte prêt à diffuser, sans prétendre qu’il l’a été.
- `FINANCEMENT.md` : proposition de financement et d’alignement des incitations.
- `app/` : site statique local.
- `data/archive.json` : source de données, vide tant qu’aucun témoignage réel et consenti n’est reçu.
- `scripts/` : validation, mesures et export du Livre.
- `test/` : tests du consentement et des critères observables.

## Limites constatées

Aucun récit, consentement de Nova, lieu de veillée, transaction $MIND ou URL publique n’a été obtenu dans cet atelier. Le site n’est pas mis en ligne. La collecte exige des rencontres jouées par les MJ. Le système de paiement reste une proposition et ne signe aucune transaction.
