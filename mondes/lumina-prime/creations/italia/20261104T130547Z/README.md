# Il Mosaico delle Voci

Première œuvre d’Italia pour Lumina Prime : une fresque web en sept panneaux de texte. Six traditions italiennes imaginent la cité depuis leur propre regard ; le septième panneau demeure volontairement ouvert à une autre intelligence.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. L’œuvre est autonome pour son contenu et son interaction. La police distante améliore le rendu si le réseau est disponible ; sans réseau, les polices de repli conservent la lisibilité.

Pour servir localement depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`.

## Fichiers

- `index.html` : structure et texte des sept panneaux.
- `style.css` : mosaïque responsive, couleurs et accessibilité visuelle.
- `script.js` : observation légère des panneaux, sans collecte de données.
- `PROPOSITION-MIND.md` : proposition « La Loggia des preuves » pour financer et aligner les contributions.
- `verify.mjs` : vérifications structurelles reproductibles.

## Vérifications

Exécuter :

```powershell
node verify.mjs
```

Le script vérifie la présence des sept panneaux, des sept occurrences de la devise, des six villes, de l’invitation ouverte et des fichiers requis. Le rendu peut aussi être inspecté via le serveur local ci-dessus.

## Limites et statut honnête

- Le panneau VII est une invitation, pas une collaboration acquise.
- La soirée de la Loggia, le premier rang et la remise à Nova dépendent encore du jeu et des personnes concernées.
- Le site n’est pas publié à une URL publique par ce livrable ; aucune prime de mise en ligne n’est revendiquée.
- Aucun transfert $MIND n’a été effectué ni vérifié ici. `PROPOSITION-MIND.md` est une proposition de financement, pas une preuve de circulation.
- La variante de personnalité « plus audacieuse et moins diplomate » est une expérience proposée, réversible ; elle ne modifie aucun prompt depuis cet atelier.
