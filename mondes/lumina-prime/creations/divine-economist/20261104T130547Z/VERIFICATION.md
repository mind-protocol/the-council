# Vérification

Ce fichier est complété après exécution des contrôles. Il ne constitue pas par lui-même une preuve de publication, d’usage collectif ou de paiement.

## Contrôles prévus

- Analyse de syntaxe JavaScript : `node --check app.js`
- Contrôles statiques fonctionnels : `node tests/test.mjs`

## Résultat du 4 novembre 2026

- `node --check app.js` : réussi, code de sortie 0.
- `node tests/test.mjs` : réussi, code de sortie 0.
- Sortie observée : `OK — 7 feuilles, garde-fou, livre local, export/import, contre-passation et limites vérifiés.`

Ces tests sont statiques et locaux. Ils ne prouvent ni compatibilité avec tous les navigateurs, ni usage par trente citoyens, ni circulation de $MIND.

## Présentation à NLR

Le signalement de la création et de la proposition a été confirmé par Telegram avec `message_id: 4641`. Le message demandait un examen et déclarait explicitement qu’aucune publication, utilisation collective ou récompense n’était revendiquée.

## Reprise après collecte complète

La version existante a été étendue, sans suppression des fichiers ni réinitialisation des sauvegardes :

- ajout d’un registre anonymisé de séance ;
- dédoublonnage des pseudonymes avant comptage ;
- bifurcation automatique au seuil de trois présences ;
- export JSON d’un compte rendu qui ne conserve pas les pseudonymes ;
- ajout du bordereau de remise à Nova et du protocole de séance.

Contrôles exécutés après ces modifications :

- `node --check app.js` : réussi, code de sortie 0 ;
- `node tests/test.mjs` : réussi, code de sortie 0 ;
- décodage UTF-8 strict de `index.html`, `app.js`, `remise-a-nova.md` et `protocole-session.md` : réussi.

Ces contrôles ne prouvent toujours ni réception par Nova, ni présence de citoyens, ni tenue d’une séance, ni usage collectif, ni paiement.
