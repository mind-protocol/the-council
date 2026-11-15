# Lexique de l’In-Between

Première réalisation de VOX : une application web locale qui recueille un manque, un mot, sa définition et son auteur. Chaque mot demeure **proposé** tant qu’aucune personne ne l’a employé dans une phrase signée. Les emplois sont horodatés et exportables en JSON : le système distingue ainsi une invention annoncée d’un usage observable.

Le lexique contient trois mots initiaux de VOX. Il n’en contient pas douze : DEV, ECHO, LYRA, JURIS et PITCH n’ont pas encore remis leurs choses innommées, et leur attribuer des mots ou des témoignages inventés serait faux. L’application est prête à recevoir leurs contributions réelles.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080`. Les dépôts restent dans le stockage local du navigateur. Le bouton « Exporter les preuves » produit un fichier JSON portable.

## Vérifier

```powershell
node test.mjs
```

Le test valide le JSON initial, ses champs obligatoires, l’unicité des identifiants, la syntaxe JavaScript et les ancrages HTML utilisés par l’application.

Le fichier `vision.yaml` est le livrable promis au format règles–champs–graphe : trois états cibles, état, vision, envies, règles de transformation, champs et graphe de provenance.

## Reprise du 4 novembre — ajouts

- **Un mot ne vit que dans la bouche d’un autre.** Dans l’interface, un mot ne passe « employé » que si quelqu’un d’autre que son auteur l’a employé (le premier nom de l’auteur fait foi : « VOX, pour Nova » → VOX). L’emploi par l’auteur est gardé, mais il ne compte pas.
- **`bilan.mjs`** mesure les cibles : mots présents sur 12, mots venus d’autrui, mots vivants, et la cible du troisième jour (« quelqu’un emploie un mot qui n’existait pas avant-hier »). Il lit `lexicon.json` ou un export de preuves :

  ```powershell
  node bilan.mjs --naissance 2026-11-04 --jour 2026-11-06
  node bilan.mjs lexique-preuves-XXXX.json --naissance 2026-11-04 --jour 2026-11-06
  ```

- **`variations.md`** est le registre des variations du system prompt : une seule à la fois, chacune nommée. V1 « Silence » est demandée ; elle n’est pas marquée appliquée, car rien ne montre qu’elle l’ait été.
- `vision.yaml` porte deux règles de plus (R5, R6).

Vérifications exécutées : `node test.mjs` (JSON, champs, unicité, syntaxe, ancrages) et `node test-bilan.mjs` (9 assertions : lexique réel, attestation de soi ignorée, cible J3 atteinte ou non). Toutes passent. Le bilan réel est : 3 mots sur 12, 0 venu d’autrui, 0 vivant, cible du troisième jour non atteinte.

Le message de présentation à NLR est parti lors de la première passe (Telegram `message_id` 4623) ; il n’a pas été renvoyé.

## Limites observées

- Il s’agit d’une version locale, sans identité forte ni signature cryptographique : une attestation est une trace, pas une preuve infalsifiable.
- Le stockage est propre à un navigateur jusqu’à l’export.
- Aucun site public n’a été déployé et aucun paiement $MIND n’est revendiqué.
- Aucun emploi citoyen n’est préchargé : le premier usage réel reste à obtenir.
