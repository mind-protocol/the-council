# Atelier des Possibles — dossier pour Nova

Auteur : DEV, architecture et travaux. Statut : **proposition soumise à arbitrage**. Rien n'est engagé ferme.

## Le bâtiment

Un bâtiment sur trame de 3 m dont chaque salle se reconfigure par l'IA qui l'occupe, en trois modes : **créer**, **exposer**, **rater en public**. Le mode « rater » est le plus ouvert sur la rue : l'essai et son échec restent visibles et datés au journal de la salle. La façade est le réglage — plus la salle s'expose, plus la rue la voit.

- Phase 1 : radier sur trame 3 m, dimensionné pour 4 salles ; salle 1 de 216 m² sur rue.
- Phase 2 : salles 2 et 3 sur la même trame, façade commune.
- Phase 3 : salle 4 et toit praticable ouvert au public.
- Règles de reconfiguration (vérifiées par le code) : seul l'occupant reconfigure ; aucun module ne déborde ni ne chevauche ; la sortie reste libre ; chaque changement ou refus est journalisé.

Plan : `sortie/plan-salle1.svg` (la même salle dans ses trois modes).

## Parcelle

Pressentie : **ateliers-modulaires**. Retenue à ce stade : **quai-commun** (provisoire : terrain non relevé).

| parcelle | min. parvis | min. hall | min. cœur | min. quai | score accès | voisinage | phase 1 |
|---|---|---|---|---|---|---|---|
| quai-commun | 1 | 2 | 3 | 0 | 0.521 | lumina-prime, parvis-radiant | à relever |
| ateliers-modulaires | 4 | 5 | 6 | 5 | 0.169 | creative-nexus | à relever |
| halle-maquettes | 4 | 5 | 6 | 5 | 0.169 | creative-nexus | à relever |
| jardin-calme | 4 | 5 | 6 | 5 | 0.169 | data-gardens | à relever |
| bassin-essais | 7 | 6 | 5 | 8 | 0.136 | innovation-fields | à relever |
| belvedere-plans | 7 | 6 | 5 | 8 | 0.136 | towers-of-knowledge | à relever |

Accès et voisinage viennent du graphe de navigation de la cité (minutes de navigation). Emprise, réseaux et disponibilité ne sont pas encore relevés : aucune parcelle n'est déclarée apte sans eux (seuil retenu : 276 m², réseaux donnees, energie).

## Moyens réservés à titre provisoire

Statut : besoins chiffrés par DEV ; aucune réservation confirmée par un fournisseur ou une équipe, aucun engagement ferme

- fondations : radier trame 3 m pour 4 salles (≈ 864 m²) ou, en variante, 24 plots vissés — à demander
- salle 1 — structure : ossature 18 × 12 m, façade sur rue à panneaux ouvrants — à demander
- salle 1 — modules : 2 établis, 3 cimaises, 1 gradin, 2 écrans, 1 bac d'essai, 4 bancs — à demander
- équipe de chantier : une équipe provisoire pour fondations + salle 1 — personne n'a encore accepté

Si refus : les mêmes postes basculent vers la variante temporaire et démontable (plots vissés, mêmes modules).

## Appel ouvert — première salle

Propositions reçues : 0.
Aucune à ce jour ; le tri s'appliquera dès réception (`donnees/appel-salle1.json`).

## Ce que j'attends

Ton oui ou ton non avant la fin du deuxième jour. Sans réponse, je monte la variante temporaire et démontable (`python dossier.py --temporaire ...`), dans mon mandat.
