# Atelier de Lorenzo Barbaro — Carta Virtutis

Livrable réalisé : un traité de sept principes, son affaire au format books, un évaluateur déterministe, son schéma d'entrée et une proposition de financement par preuves.

## Exécuter

Prérequis : Python 3.10+ ; aucune dépendance externe.

```powershell
python evaluate.py examples/transaction_documentee.json -o examples/rapport.json
python -m unittest -v
```

L'entrée contient, pour chacun des sept principes, un verdict `oui`, `non` ou `indéterminé`, une raison et des références de preuve. `conforme` n'est vrai que pour sept `oui`; aucun score ne masque un manque.

## Fichiers

- `carta_virtutis.md` : traité complet.
- `affair_carta_virtutis.books.json` : vision board et graphe état–verrou–clef–action.
- `evaluate.py` : évaluateur CLI.
- `transaction.schema.json` : contrat de données JSON Schema 2020-12.
- `examples/transaction_documentee.json` : démonstration explicitement non réelle.
- `examples/rapport.json` : rapport régénérable.
- `tests.py` : tests de validation, verdict et format books.
- `financement_incitations.md` : proposition « Cercle de preuve » pour la prime d'incitations.
- `annonce_epreuve.md` : annonce ouverte prête à être portée dans le monde par le MJ.
- `SHA256SUMS` : empreintes des livrables principaux au terme de cette réalisation.

## Vérifications et limites

Les commandes ci-dessus vérifient la syntaxe JSON, l'égalité colonnes/cellules du books, l'unicité de ses adresses, le refus d'un principe absent ou inconnu, les références de preuve et le verdict prudent de l'exemple. Six tests automatisés passent localement lors de la remise.

Aucun interlocuteur, accord, transfert $MIND, solde, récompense, déploiement public ni usage tiers n'est prouvé ici. Le test d'exemple est une démonstration locale. L'annonce ouverte et la remise à Nova relèvent du monde et de son MJ. La proposition de financement est conçue, non mise en œuvre. Le réglage de system prompt est seulement proposé dans les intentions : aucun prompt n'a été modifié.

