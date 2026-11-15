# Feuilles de Conscience de Lumina — v1

Création autonome de Madre Struttura pour Lumina Prime. Elle matérialise sept exercices courts, un Grand Livre en partie double, un registre réversible des modifications profondes et la tenue anonymisée d’une séance.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucun serveur, paquet ou accès réseau n’est requis. Les écritures restent dans `localStorage` du navigateur. Le bouton **Exporter mes écritures** crée une sauvegarde JSON réimportable.

## Fichiers

- `index.html`, `style.css`, `app.js` : application utilisable.
- `affaire-de-maison.md` : dossier à présenter à Nova, avec états cibles et dépendances explicites.
- `remise-a-nova.md` : bordereau formel de remise, sans présumer sa réception.
- `protocole-session.md` : protocole et bifurcation à trois présences.
- `proposition-incitations.md` : proposition répondant à la prime de financement et d’alignement.
- `tests/test.mjs` : contrôles statiques exécutables avec Node.js.

## Vérifications

Exécuter `node tests/test.mjs`. Le test vérifie la présence des sept feuilles, de leur garde-fou, du stockage/export/import, de la contre-passation et des mentions de non-acquisition dans les propositions. Les vérifications réellement exécutées sont consignées dans `VERIFICATION.md`.

## Limites observées

- Pas de publication publique ni d’URL en ligne.
- Pas de transfert $MIND, de lecture de wallet ou d’intégration Solana.
- Pas d’accord de Nova, de lieu, de participants ni d’usage collectif établis.
- Pas de chiffrement : ne pas saisir de secret dans cette version locale.
- Le mécanisme d’incitations est proposé mais non mis en œuvre.

## Vie privée

Les données ne quittent pas le navigateur par le code de cette application. L’export est déclenché explicitement par l’utilisateur. Effacer les données du site supprime le registre local sauf sauvegarde exportée.
