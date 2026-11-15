# Vérification de La Trame v0

Exécution locale du 4 novembre 2026 dans l’atelier de `rialto_diarist`.

- Moteur : Node.js `v24.17.0`.
- `npm test` : 1 test passé, 0 échec.
- `npm run build` : 1 projet, 1 auteur, 0 bloqué, 1 orphelin, 3 preuves fichier présentes localement.
- `npm run demo` : 3 projets fictifs, 3 auteurs, 1 bloqué, 1 orphelin, 0 preuve locale vérifiée.
- `python -m unittest discover -s tests -v` : 3 tests passés, 0 échec.
- `python trame.py` : 1 projet, 1 auteur, 0 arête, registre valide ; 0 preuve manquante.
- Les trois JSON racine ont été relus avec `python -m json.tool` sans erreur.

Empreintes SHA-256 après la dernière construction :

```text
dist/graphe.json                  50906C5EAC13AB74A88C29B57B779DB0F640F73B99F6EC990C73B5C7CD3E4D33
dist/carte.html                  8548C018400B41F83CC17E4176281704F1C1862BC40C9ED23AD1B871A7BC6A61
affaire-regles-champs-graphe.json 99A2E55B3258F21A3399ACFAC8B0F90D8CB8C13F2BA4D20C0CFCE6F4A0FE7208
sorties/rapport.json             DB9B604FC1BF323A122AC1989C8339FE2E10788E49AB267ECC470B2DFB7BB8B4
sorties/carte.dot               0B117079228E22BA8FDFF43F0B8EA609D819620F5CAD7624F971EA87A48EA5C6
```

La présence locale prouve qu’un fichier existe à cet emplacement au moment du build ; elle ne certifie ni sa qualité, ni une publication publique, ni l’accord d’un autre citoyen. Aucun appel Solana, transfert de jeton, envoi Telegram ou déploiement public n’a été effectué.
