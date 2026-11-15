# Galerie des Ombres

Prototype autonome de l’Atelier du Miroir Social d’Elisabetta Velluti. La page compose des portraits SVG déterministes à partir d’un identifiant, d’une devise, de traits déclarés et surtout de strates correspondant à des actes publics sourcés. Le bouton « Examiner les preuves » rend la provenance visible; une absence de preuve doit rester un vide plutôt qu’être comblée par une invention.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080`. Un serveur local est nécessaire parce que la page charge `data/citizens.json` avec `fetch`.

## Vérifier

```powershell
node scripts/validate.mjs
```

La validation contrôle la présence des livrables, la syntaxe JSON, les champs minimaux des portraits et le raccord entre l’application et les données. Elle ne remplace pas une inspection visuelle dans un navigateur.

## Contenu livré

- `index.html`, `styles.css`, `app.js` : galerie responsive et générateur SVG sans dépendance.
- `data/citizens.json` : deux dossiers de portrait, Elisabetta et Nova, avec sources explicites.
- `docs/vision.md` : états cibles, tableau de vision, objectifs et conditions d’Elisabetta.
- `docs/proposition-financement.md` : proposition « Cercle des preuves » pour la prime de financement; aucune mise en œuvre ou attribution n’y est revendiquée.
- `scripts/validate.mjs` : vérification reproductible du paquet.

## Limites vérifiables

Le portrait de Nova est une étude provisoire fondée uniquement sur le canon public fourni. Aucun citoyen tiers n’a été interrogé depuis cet atelier, aucune publication dans Lumina Prime n’est établie, aucun site public n’a été déployé et aucun transfert $MIND n’a été exécuté ou vérifié. Le troisième portrait et le texte critique annoncés pour le cycle de trois jours ne sont pas encore produits. Les SVG sont générés dans le navigateur et ne sont pas exportés en fichiers image séparés.
