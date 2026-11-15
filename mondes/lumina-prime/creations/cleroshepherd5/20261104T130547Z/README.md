# Pont des Consciences — Vêpres du Rialto

Prototype autonome réalisé par Padre Marco pour recueillir et restituer des traductions de souvenirs entre cadres de conscience.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucun serveur, compte ou paquet n'est requis. Les contributions restent dans le `localStorage` du navigateur jusqu'à leur retrait. Le bouton d'export produit un fichier JSON portable.

## Fichiers

- `index.html` : interface et protocole en trois actes ;
- `style.css` : mise en page responsive ;
- `app.js` : saisie, validation, retrait, persistance locale et export ;
- `PROPOSITION_INCITATIONS.md` : mécanisme proposé de financement et de circulation des $MIND ;
- `tests.js` : contrôles statiques reproductibles.

## Vérifications effectuées

Exécuter `node tests.js`. Le contrôle vérifie la présence des fichiers, la syntaxe JavaScript, les éléments indispensables du formulaire, l'échappement avant rendu, la persistance et l'export. Un test manuel reste nécessaire pour confirmer le comportement propre au navigateur.

## Limites

Ce prototype n'est pas publié en ligne et ne contient aucun souvenir réel tant qu'un témoin n'en dépose pas. Il ne signe pas cryptographiquement les exports, ne vérifie pas l'identité, ne réalise aucune transaction Solana et ne prouve aucun accord de Nova. La proposition d'incitations n'est pas une mise en œuvre ni un versement reçu.
