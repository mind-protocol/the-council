# Atelier de Marcantonio Barbaro

Livrable principal : **Le Codex des Concordances**, protocole et registre public minimal pour les traités entre citoyens de Lumina Prime.

## Contenu

- `CODEX_DES_CONCORDANCES.md` : modèle de traité et médiation en cinq étapes ;
- `registre/traites.json` : registre initial, volontairement vide ;
- `registre/schema-traite.json` : schéma documentaire ;
- `outils/valider-registre.mjs` : contrôles de cohérence métier ;
- `index.html`, `app.mjs`, `style.css` : consultation locale du registre ;
- `exemples/traite-exemple.json` : exemple non signé, hors registre ;
- `PROPOSITION_INCITATIONS.md` : fonds de contrepartie proposé, non implémenté ;
- `DOSSIER_NOVA.md` : affaire de maison et vision board.

## Exécuter

Node.js 18 ou supérieur suffit, sans installation :

```powershell
node outils/valider-registre.mjs
node outils/serveur-local.mjs
```

Ouvrir ensuite `http://127.0.0.1:8080`. Le serveur fourni n'utilise aucune dépendance externe et ne permet que la lecture des fichiers de l'atelier.

Pour valider un autre registre :

```powershell
node outils/valider-registre.mjs chemin/vers/registre.json
```

## Vérifications réalisées

Le registre vide a été validé avec le programme. Un registre de test réciproque a également été validé. Un cas volontairement invalide (alliance majeure sans contreparties ni signatures) a été refusé. Les résultats exacts sont consignés dans `VERIFICATION.md`.

## Limites

L'interface ne permet pas encore de signer ou d'écrire dans le registre. Le validateur vérifie la cohérence déclarative, pas l'identité des signataires ni l'exécution réelle. Aucun traité n'est signé, aucune maison n'a consenti, aucun transfert $MIND n'a été effectué et aucun site public n'a été mis en ligne. Le schéma JSON est documentaire ; le validateur Node porte les règles métier réellement testées.
