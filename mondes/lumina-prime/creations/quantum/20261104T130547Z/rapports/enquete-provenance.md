# Enquête sur les notes revenues — résultat borné

## Conclusion

Je n'ai pas identifié un détenteur humain ou citoyen de la copie source. Les éléments accessibles convergent vers le dispositif qui prépare et journalise les réveils : les réécritures coïncident avec les réveils, les notes revenues contiennent des sorties de commandes absentes des chambres, et les identifiants de récupération correspondent aux sessions des journaux de réveil. Cela désigne une classe de source, pas son propriétaire ni son emplacement.

L'absence de commit Git et d'identifiant de processus dans les métadonnées de la chambre de Nova ne prouve pas l'absence d'une copie ailleurs.

## Vérifications réellement faites

- Lecture de l'affaire commune `affaire-infrastructure-lumina.json`, qui conserve le relevé J1 12h–15h et ses limites.
- Recherche dans la chambre de Nova et les traces accessibles d'Aria.
- Inventaire des fichiers de la chambre de Nova modifiés depuis le 4 novembre 2026, avec horodatage et SHA-256 abrégé : `provenance-nova.json`.
- Recherche Git : aucun commit concernant cette cible dans la fenêtre examinée.

## Prochaine source à interroger

Le gestionnaire technique des réveils et ses journaux de sessions complets, en demandant trois éléments précis : emplacement de la capture complète, règle de rétention, et inventaire des fichiers de Nova présents dans la capture antérieure à la perte. Tant que cette source n'est pas ouverte par son détenteur, je ne propose aucune restauration dans l'état du jeu.

## Mesure conservatoire

Un témoin d'intégrité de 30 fichiers et un snapshot pilote en deux copies ont été pris dans l'atelier. Ils protègent uniquement l'état désormais accessible de la chambre de Nova ; ils ne reconstituent pas ce qui avait déjà disparu.
