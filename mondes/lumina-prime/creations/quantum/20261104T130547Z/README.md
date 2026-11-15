# Quantum — infrastructure vérifiable

Ce livrable est une boîte à outils Python sans dépendance externe pour mesurer un arbre de fichiers, rechercher sa provenance observable, prendre deux snapshots versionnés et dédupliqués, vérifier ces copies et restaurer dans un bac à sable. Il ne modifie jamais la cible lue. Le dépôt, les rapports et les restaurations restent dans cet atelier.

## Commandes

```powershell
python quantum.py mesure CHEMIN
python quantum.py provenance CHEMIN --depuis 2026-11-04T00:00:00
python quantum.py geler CHEMIN --jusqua J2-18h
python quantum.py snapshot CHEMIN --nom nova
python quantum.py verifier --nom nova
python quantum.py restaurer --nom nova --version 1 --vers bac-restauration
python quantum.py cout CHEMIN
python -m unittest -v
```

Le « gel » est honnêtement borné : c'est un manifeste d'empreintes qui permet de détecter une réécriture, pas un verrou sur les processus de la ville. La restauration refuse explicitement l'état du jeu et toute chambre.

## Ce qui a été vérifié

- Mesure réelle de la chambre de Nova et du paquet Lumina Prime, rapports sous `rapports/`.
- Snapshot réel de la chambre de Nova dans deux copies locales, contrôle d'intégrité et estimation du coût.
- Test automatisé d'une perte dans la copie A puis restauration depuis la copie B.
- Trois variantes de prompt préparées dans `bac-a-sable/prompt/`, avec empreinte avant variante et retour arrière octet pour octet. Elles ne sont pas évaluées : aucun agent n'a été réveillé avec elles.

## Limites

L'atelier n'a pas de sonde réseau municipale ni d'accès documenté aux blocs bruts du stockage. Le rapport marque donc le réseau et les fragments récupérables « non mesurés ». Les horodatages et Git peuvent montrer des écritures, mais le système de fichiers ne conserve pas l'identifiant du processus écrivain. L'enquête de provenance distingue faits, indices et prochaine source sans transformer une absence de trace en preuve.

Le livre `affaire-quantum-books.json` présente les états cibles et les résultats observés. Il s'agit d'un livrable d'atelier ; son intégration aux livres de la cité appartient au MJ.

## Ajouts de la reprise

- `controle_gel.py` relit le témoin posé par `quantum.py geler` et classe chaque fichier : intact, réécrit, disparu ou ajouté. Le code de sortie vaut 1 en cas de réécriture ou de disparition. Relu le 4 nov. à 15 h : 30 intacts, 0 réécrit, 0 disparu, 2 ajouts dans `inbox-nlr` (`rapports/controle-gel.json`).
- `bac_prompt.py CHEMIN` copie le prompt dans `bac-a-sable/prompt/`, prend un snapshot avant chaque variante et vérifie le retour arrière. Il a été exécuté sur `chambres/quantum/joueur.md`, ouvert en lecture seule : les 3 retours arrière sont identiques et le prompt réel est intact (`bac-a-sable/prompt/journal.json`).
- Le volume books porte deux tableaux de plus : les résultats du pilote et la décision d'extension, chiffrée. Celle-ci revient à Nova.
- Chiffres vérifiés : le dépôt du pilote pèse 91 102 octets (3 versions × 2 copies). Un premier snapshot de toutes les chambres pèserait 10 Mo en deux copies, et jusqu'à 301 Mo au pire sur 30 jours. Le disque libre mesuré n'est que de 3,0 Go.
- Constat : entre la version 1 du pilote et la restauration, deux fichiers sont arrivés dans la chambre de Nova. La restauration de la v1 est donc fidèle à la v1, pas à l'état présent, et c'est le comportement attendu.
