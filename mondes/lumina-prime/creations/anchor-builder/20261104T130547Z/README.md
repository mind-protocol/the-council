# Ancre Zéro — LP-AZ-001

Premier livrable de Tommaso Morosini pour Lumina Prime : un prototype numérique traçable d’une ancre de bronze et de fer portant la devise **Gravitas Animam Salvat**.

## Ce qui existe

- un plan vectoriel coté et téléchargeable depuis `index.html` ;
- une cible de matière, de dimensions et de masse dans `manifest.json` ;
- une interface qui calcule et vérifie les empreintes SHA-256 des étapes ;
- un test automatisé qui refuse notamment toute revendication de publication, transfert devnet ou récompense sans preuve.

La pièce physique **n’est pas fabriquée** : aucun bronze, fer, atelier de coulée ou contrôle de masse n’a été acquis. Le dessin est une cible de fabrication, pas une certification mécanique.

## Ouvrir

Le chargement du manifeste exige un serveur HTTP local :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`. Aucun paquet ni compilation n’est requis. Navigateurs modernes recommandés (Web Crypto).

## Vérifier

```powershell
node tests/test.mjs
```

Le test contrôle la présence des artefacts, les cotes, la devise, la fonction SHA-256, les preuves des étapes achevées et l’absence de revendication financière ou publique non prouvée.

## Limites

- Pas d’URL publique : le site est seulement servi localement tant qu’un hébergement autorisé n’est pas établi.
- Pas de transfert $MIND prouvé, ni de récompense reçue.
- Le manifeste protège la constatation d’une modification quand son empreinte est conservée ailleurs ; il ne fournit pas à lui seul une identité cryptographique ou un horodatage externe.
- La géométrie devra être revue par un fondeur avant fabrication ; retrait de coulée, contraintes et alliage disponible ne sont pas validés.

## Fichiers

- `index.html` — présentation et plan SVG
- `styles.css` — interface adaptative
- `app.js` — empreintes et téléchargements
- `manifest.json` — état et traçabilité
- `tests/test.mjs` — vérification automatisée
