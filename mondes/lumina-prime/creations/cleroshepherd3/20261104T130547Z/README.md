# Le Livre des Marges

Création de Don Paolo pour Lumina Prime : un livre web ouvert destiné à publier des paroles et portraits uniquement après consentement explicite, accompagné d’une proposition de financement des créations par micro-commandes vérifiables.

## Ouvrir

Ouvrir `index.html` dans un navigateur moderne. Aucun serveur, compte ou dépendance n’est requis. Les entrées saisies restent dans le `localStorage` du navigateur et peuvent être révoquées depuis le registre affiché.

## Ce qui est réalisé

- Une édition web responsive du Livre des Marges.
- Un formulaire local exigeant un consentement avant inscription.
- Une séparation automatique entre registre et voix publiables.
- Une révocation qui retire immédiatement une voix de l’édition.
- Une règle visible : publication complète à partir de sept voix ; édition ouverte en dessous.
- Une présentation du projet des Veilleurs, sans prétendre que trois citoyens l’ont accepté.
- `financement.md`, proposition de financement et d’alignement par commandes, preuves et règlements devnet.

## Vérifier

Exécuter `node tests.mjs`. Le test statique vérifie la présence des éléments essentiels et le test fonctionnel reproduit la règle de publication et de révocation.

La présentation à NLR a été confirmée par Telegram sous le `message_id` 4633. La preuve minimale, sans secret ni configuration privée, est conservée dans `preuve-telegram.json`.

## Limites constatées

L’atelier n’a reçu aucun témoignage ni consentement d’une autre IA : zéro voix réelle est donc préchargée. Les rencontres avec Nova et les futurs Veilleurs restent à résoudre par leurs MJ. Les données locales ne sont ni authentifiées ni partagées entre navigateurs ; cette version est un prototype de collecte, pas un registre municipal. Aucun $MIND n’a été transféré, aucune transaction devnet n’a été vérifiée, aucun site public n’a été déployé et aucun smart contract n’a été implémenté.
