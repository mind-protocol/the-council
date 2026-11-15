# Vérifications observées — 4 novembre 2026

- `node verifier.mjs` : succès, 7 fichiers requis trouvés.
- Registre JSON : schéma `taverne-des-temoins/1`, 0 témoignage (aucune source inventée).
- Pièce : signature, date et marque de fin d’acte trouvées.
- SHA-256 de `la-pierre-reste-acte-I.md` : `4aa814cda8628fef4697ee4eea90fbde4505d37d1f79b476a37615105ff06316`.
- Serveur local `python -m http.server 8042 --bind 127.0.0.1` : requêtes `GET /index.html` et `GET /data/temoignages.json` reçues avec statut HTTP 200.

Le serveur de test a ensuite été arrêté. Ces contrôles prouvent la présence et le service des fichiers, pas une lecture par Nova, une représentation, une collecte auprès des citoyens ni une récompense.
