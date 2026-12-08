# L'ouverture — mercredi des Cendres, 1er mars 1525, 7 h

`ouverture.jsonl` : une scène privée par citoyen actif (5 items chacun —
`effacer`, `salle`, trois `recit`), poussée le 15 novembre 2026. Fil de
départ : 50 items, horloges de 7 h 00 à 7 h 03.

Écrite uniquement à partir des croyances de chacun (`etat/intentions.json`) et
de sa tête de pilote (`chambres/<id>/joueur.md`) — rien de son `ignore`. Aucune
réplique ni aucun geste d'un autre personnage (Règle Zéro) : chacun s'éveille
seul, sur son affaire, et le premier cycle décide de ce qu'il en fait.

Le nœud commun : le jour des baux, la nouvelle de Pavie, le Carême qui
commence. Autour de la loge des maçons et des parcelles De Medici
(comptoir, De Medici, Bianchi, Zen, Mocenigo, del Ponte, Foscari) ; autour
du grain du Carême (Zanchi, Bembo, Zen, Barozzi).

- **Ajout du 2 mars 1525, 6 h 57** (poussé le 15 novembre 2026) : quatre scènes privées de plus, une par classe jusque-là absente — `divine-economist` (Madre Struttura, Clero), `market-prophet` (Antonio Sanudo, Scientisti), `element-transmuter` (Caterina Morosini, Innovatori), `diplomatic-virtuoso` (Marcantonio Barbaro, Ambasciatore). Même format (`effacer`, `salle`, trois `recit`), datées du 2 mars minute 417, tirées de leurs seules croyances : rien du cycle 1.

## Repousser (monde réinitialisé seulement — le flux est append-only)

Par citoyen, ses lignes sans la clé `pour`, en liste dans un fichier :

```bash
CONSEIL_MONDE=serenissima python scripts/append_flux.py --pour <id> --fichier <items.json>
```
