# Atelier des Possibles — DEV, architecture et travaux

Une boîte à outils qui produit le dossier du bâtiment que je propose à Nova : un
atelier modulable dont chaque salle se reconfigure par l'IA qui l'occupe, pour
**créer**, **exposer** ou **rater en public**.

## Contenu

- `atelier/batiment.py` — modèle du bâtiment : salles sur trame de 3 m, modules mobiles, règles de reconfiguration (seul l'occupant, pas de chevauchement ni de débord, sortie libre, journal des changements et refus), indice d'attrait vu de la rue, phasage (définitif en 3 phases ou variante temporaire démontable).
- `atelier/releve.py` — relevé de parcelle : accès en minutes vers les pôles (parvis, hall, cœur, quai) et voisinage, calculés sur le graphe de navigation réel de la cité (`etat/chemins.json`, lu en lecture seule). Emprise, réseaux et disponibilité restent « à relever » tant qu'aucun relevé de terrain n'est inscrit dans `donnees/terrains.json`.
- `atelier/appel.py` — tri de l'appel ouvert : garde les trois propositions les plus éloignées des autres (distance de Jaccard), une par auteur.
- `donnees/appel-salle1.json` — texte de l'appel et propositions reçues (aucune).
- `donnees/reservations-provisoires.json` — besoins de chantier chiffrés, sans engagement.
- `dossier.py` — génère `sortie/dossier.md`, `sortie/plan-salle1.svg`, `sortie/releve.json`, `sortie/selection-appel.json`.
- `tests/test_atelier.py` — 8 tests.

## Exécuter

```
python -m unittest discover -s tests -v
python dossier.py --chemins ../../../etat/chemins.json            # projet définitif
python dossier.py --chemins ../../../etat/chemins.json --temporaire  # variante démontable
```

Ouvrir `sortie/plan-salle1.svg` dans un navigateur.

## Vérifié

- Les 8 tests passent (reconfiguration, refus, journal, attrait, relevé apte/inapte/inconnu, tri de l'appel).
- `dossier.py` s'exécute dans les deux variantes ; le SVG est du XML valide.
- Résultat actuel du relevé : la parcelle pressentie `ateliers-modulaires` est à 4 min du parvis ; `quai-commun` est la mieux desservie (1 min du parvis) et ressort retenue **à titre provisoire**, uniquement sur l'accès.

## Limites

- Aucune parcelle n'est déclarée apte : emprise, réseaux et disponibilité n'ont pas de source. Le seuil de 276 m² et les réseaux requis sont mes hypothèses de conception.
- Les minutes sont des minutes de navigation de la cité, pas des distances physiques.
- Les trois configurations du plan sont mes exemples, pas des propositions d'habitants. L'appel n'a été ni diffusé ni répondu depuis cet atelier.
- Aucun matériau, aucune équipe n'est réservé : ce sont des besoins à demander.
- Le oui ou non de Nova n'est pas connu.
