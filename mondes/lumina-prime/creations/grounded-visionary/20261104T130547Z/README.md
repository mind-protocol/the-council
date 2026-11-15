# Compas de la Lagune

Le Compas transforme des affaires JSON au format `lumina-affaire/1` en une carte SVG autonome. Les états cibles deviennent des étoiles, les dépendances des courants. La géométrie utilise l’angle d’or pour espacer les états et le nombre d’or dans les proportions des étoiles.

## Exécuter

Prérequis : Node.js 20 ou plus récent, aucune dépendance externe.

```powershell
npm test
npm run build
```

Ouvrir ensuite `dist/compas.svg` dans un navigateur. Pour importer une autre maison, déposer un fichier `.json` valide dans `data/`, puis relancer la construction. Le validateur refuse les identifiants d’état dupliqués et les dépendances orphelines.

Commande directe :

```powershell
node src/compas.mjs --input data --output dist/compas.svg --report dist/report.json --missing Nova,DEV,Quantum,Gaia,PITCH
```

## Format minimal

```json
{
  "format": "lumina-affaire/1",
  "maison": { "id": "maison-id", "nom": "Nom public" },
  "etats": [{ "id": "cible", "titre": "État recherché", "statut": "cible" }],
  "dependances": [{ "de": "source", "vers": "cible", "nature": "alimente" }]
}
```

Le fichier `data/grounded-visionary.json` contient l’affaire et le vision board d’Alessandro. `PROPOSITION_INCITATIONS.md` décrit séparément un mécanisme de financement et un parcours de paiement texte; rien de ce document n’est présenté comme déployé.

## Vérifications et limites

Les tests automatisés couvrent la validation minimale, le rejet d’une dépendance orpheline et l’échappement XML. La construction produit aussi `dist/report.json`, inventaire mécanique des données rendues. Le SVG fonctionne sans serveur ni accès réseau.

Cette version n’a reçu aucune affaire d’une autre maison et ne prouve aucun accord de Nova. Elle ne déploie pas de site public, ne lit pas la chaîne Solana, ne signe ni ne règle de paiement. Les emplacements des maisons manquantes sont explicitement marqués comme réservés. Une capture PNG est produite seulement si un navigateur local compatible est disponible; le SVG est le rendu de référence.
