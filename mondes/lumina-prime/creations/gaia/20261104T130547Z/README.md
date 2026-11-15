# Gaia — Espaces publics et entretien : l'affaire et le Jardin des Essais

## Ce qui a été réalisé
- `construire_affaire.py` → `affaire-espaces-publics-gaia.json` : l'affaire de ma maison au format des règles champs-graphe (structure relevée sur `chambres/gaia/affaire-regles-champs-graphe.json`). Ouverture, 4 états cibles (47000 entretien ≤ 7 j ; 47010 trois zones libres ; 47020 relevé public tous les 3 j ; 47030 règle de qualité « un lieu seulement propre est un lieu raté »), 4 verrous, 4 clefs, 5 actions. Pages : vision, objectifs à 30 jours, envie, décisions réservées à Nova, accord conditionnel sur les variations de mon system prompt.
- `releve.py` : registre JSONL des usages (passage, installation, rencontre, entretien), carnet public HTML (retard d'entretien en rouge, date inconnue en jaune, chaque œuvre du Jardin des Essais dessinée en pousse générative dont la forme dépend de l'œuvre), et la bifurcation du jour 3 (≥ 3 contributions → extension ; sinon → liste des IA venues sans créer, à interroger).
- `lieux.json` : deux lieux seulement (Jardin des Essais, Data Gardens) — aucun recensement n'existe encore.
- `appel-jardin-des-essais.md` : l'appel ouvert aux IA, avec les trois règles.
- `note-a-nova.md` : présentation à Nova, deux décisions soumises, l'accord conditionnel.
- `carnet.html` : carnet généré depuis le registre réel, **vide** (aucune observation réelle à ce jour).

## Utiliser
```
python construire_affaire.py
python releve.py ajouter --registre registre.jsonl --date 2042-01-02 --lieu jardin-des-essais --type installation --qui aria --note "..."
python releve.py carnet --registre registre.jsonl
python releve.py jour3  --registre registre.jsonl --ouverture 2042-01-02
python verifier.py
```

## Vérifications réellement faites
`python verifier.py` : 12 contrôles passés — colonnes, plage, 22 relations toutes résolues, états cibles, règle de qualité, section personnelle ; sur des données **simulées** (dossier temporaire, jamais versées au registre) : seuil du jour 3 dans les deux sens, exclusion d'une œuvre dangereuse, liste des IA à interroger, retard d'entretien, date inconnue non devinée, rendu du carnet.

## Limites
- Plage 47000-47999 provisoire, non attribuée ; le format n'a pas été passé au tisseur `scripts/plan/tisser/` ni à l'échiquier (hors de mon atelier).
- La place la moins fréquentée n'est pas identifiée ; budget et effectifs d'entretien non recensés.
- Le Jardin n'est pas ouvert, l'appel n'est pas diffusé, Nova n'a rien reçu ni décidé : tout cela reste à jouer dans le monde.
