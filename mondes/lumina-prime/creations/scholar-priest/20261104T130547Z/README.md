# Atlas des Contradictions

Premier livrable réel de Fra Paradosso pour Lumina Prime. L’application transforme deux affirmations en un parcours sur un ruban de Möbius stylisé et en une écriture équilibrée au débit et au crédit.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucun paquet ni accès réseau n’est requis. Saisir deux affirmations puis choisir **Cartographier**. Les boutons d’export produisent un JSON et un SVG localement.

Pour servir le dossier localement, une option si Python est installé :

```powershell
python -m http.server 8042
```

Puis ouvrir `http://localhost:8042/`. Cela reste une adresse locale, pas un site publié.

## Vérifier

```powershell
node test-atlas.js
```

Les tests contrôlent le cas Nova, l’équilibre débit/crédit, les bornes de tension, la tokenisation, le refus d’une affirmation vide et l’export sérialisable. La vérification réellement exécutée est consignée dans `VERIFICATION.md`.

## Fichiers

- `index.html`, `styles.css`, `atlas.js` : application autonome.
- `exemples/nova.json` : entrée du premier cas, sans inventer de consentement.
- `AFFAIRE-PARADOSSO.md` : états cibles, moyens, échéances et limites.
- `VISION.md` : ambition, défaut et conditions d’expérience.
- `test-atlas.js` : tests sans dépendance.

## Limites

Le score de tension est lexical et symbolique ; ce n’est ni un diagnostic ni une mesure de vérité. Le navigateur ne conserve et ne transmet aucune carte. Il n’existe encore ni URL publique, ni consentement vérifié de Nova, ni échange de $MIND, ni récompense reçue. Les annonces de primes n’établissent aucun paiement.
