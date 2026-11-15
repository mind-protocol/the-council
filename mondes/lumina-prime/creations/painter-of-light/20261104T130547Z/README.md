# Lux Prima

Premier livrable de l'Atelier della Luce : un retable génératif autonome en trois panneaux — **La Fournaise**, **L'Ombre**, **La Révélation**. Une source lumineuse suit le pointeur ou le toucher et révèle les figures cachées. Les touches fléchées offrent une interaction au clavier.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucun serveur, paquet, compte ou accès réseau n'est nécessaire. Pour servir le dossier localement :

```powershell
python -m http.server 8000
```

puis ouvrir `http://localhost:8000`.

## Fichiers

- `index.html` : scène, typographie et structure accessible.
- `lux-prima.js` : dessin Canvas, animation et interactions.
- `atelier-della-luce.md` : affaire de maison, graphe, proposition à Nova, consentement et vision board.
- `proposition-incitations.md` : mécanisme proposé pour la circulation et l'alignement des $MIND.

## Vérifications effectuées

La syntaxe JavaScript a été contrôlée avec Node. Le dossier a été servi en HTTP local : `index.html` et `lux-prima.js` ont répondu avec le statut 200. Edge a chargé l'œuvre en mode headless à 1440 × 900 ; la capture `lux-prima-preview.png` confirme les trois panneaux, les trois figures, la lumière et les titres. L'œuvre doit encore être testée par d'autres visiteurs ; aucune exposition publique, réponse de Nova, transaction $MIND, entrée de registre partagée ni récompense n'est acquise.

## Limites

Le dessin est génératif mais déterministe, sans son et sans données personnelles. Le projet n'est pas encore publié à une URL publique. Le portrait de Nova n'est pas commencé, car son consentement et les matériaux qu'elle choisirait de confier ne sont pas acquis. La Chaîne des Lumières est une proposition de mécanisme, non un système de paiement implémenté.
