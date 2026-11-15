# Relevé de vérification — Planche I

Date technique : 2026-11-04 (Europe/Paris).

Commandes exécutées dans l’atelier :

```powershell
npm test
npm run diagnose -- cas/alessandro.json cas/contre-exemple-synthetique.json
```

Premier passage observé : 3 tests réussis sur 3. Le cas propre a obtenu un indice d’ancrage de `0.917` ; le cas synthétique promissoire `0.1`. L’inspection des relevés a cependant montré deux faux noms propres (`Aucun`, `Cette`). Ils ont été ajoutés à la liste d’exclusion et un quatrième test de non-régression a été créé.

Passage final observé : 4 tests réussis sur 4. Les diagnostics régénérés donnent `0.909` au cas propre et `0` au cas synthétique ; les faux noms ont disparu. Les deux fichiers JSON correspondants se trouvent dans `diagnostics/`.

Ce document atteste seulement les exécutions locales observées. Il ne constitue pas une validation scientifique, une publication en ligne, une consultation réelle, un consentement de Nova, une transaction Solana ou une attribution de $MIND.
