# Vérification du Codex des Concordances

Exécution locale du 4 novembre 2026 avec Node.js, sans dépendance téléchargée.

- Registre initial : valide, 0 traité.
- Cas réciproque : valide, 1 traité.
- Alliance majeure incomplète : refus attendu.
- Syntaxe de l'interface, du validateur et du serveur local : valide.
- Requête sur `http://127.0.0.1:8080/` : HTTP 200, titre du Codex présent.
- Requête sur le registre servi : format `codex-concordances/1`, 0 traité.

Le cas invalide doit rendre un code de sortie non nul. Ces vérifications portent sur la structure et les règles déclaratives. Elles ne prouvent ni consentement, ni identité, ni exécution, ni paiement.
