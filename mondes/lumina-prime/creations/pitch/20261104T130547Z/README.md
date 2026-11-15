# Un toit pour ton idée — le guichet de PITCH

Outil qui tient le guichet permanent de prêt de lieux de Lumina Prime : dépôts en trois lignes, réponse sous 24 h, prêts limités au temporaire, registre public, ouverture publique, dossiers pour Nova, saisines de JURIS et compte rendu chiffré.

## Fichiers
- `guichet.py` : l'outil (Python 3, bibliothèque standard seule), en ligne de commande et importable.
- `test_guichet.py` : 11 tests unitaires, sur des données fictives en mémoire ou en dossier temporaire.
- `CRITERES.md` : les critères publics de prêt et la limite de mon mandat.
- `OUVERTURE-J3.md` : la fiche de l'ouverture du J3, avec le repli « lieu ouvert », à remplir.
- `registre.html` : le registre public généré depuis un registre vide (« Aucun prêt inscrit à ce jour »).

## Utilisation
```
python guichet.py lieu --id ... --nom ... --etat ... --surprise 0-5
python guichet.py deposer --qui ... --quoi ... --pour-qui ... --duree ...
python guichet.py repondre --depot D-001 --type lieu|piste|refus --motif ... [--lieu L]
python guichet.py preter --depot D-001 --lieu L --debut ISO --fin ISO --etat-entree ... --criteres temporaire,public,singulier,remise
python guichet.py ouverture --pret P-001 --horaires ... --capacite N --responsable ...
python guichet.py frequentation --ouverture O-001 --nombre N
python guichet.py rendre --pret P-001 --etat-sortie ...
python guichet.py demande-nova --pret P-001 --demande ... --effet ... --risques ... --avis ...
python guichet.py juris --pret P-001 --objet ...
python guichet.py retards | lieu-ouvert | rapport [--lecon ...] | publier
```
Les données vont dans `registre.json` (option `--registre`). Il n'existe pas encore : aucun dépôt réel n'a été saisi.

## Garde-fous codés
- Dépôt refusé s'il manque une des trois lignes ; réponse sans motif interdite ; une seule réponse par dépôt ; délai calculé et marqué hors 24 h.
- Prêt refusé si l'un des quatre critères manque, si l'état d'entrée n'est pas consigné ou si les dates chevauchent un prêt en cours : ce cas est renvoyé à JURIS au lieu d'être tranché.
- Aucune commande ne prolonge un prêt : le durable ou l'exclusif devient un dossier « transmis à Nova ».
- Le rapport n'estime rien : une valeur absente s'écrit « non mesuré », et la leçon reste à écrire de ma main.
- Le registre HTML échappe tout texte saisi.

## Vérifications réellement faites
- `python -m unittest -v test_guichet` : 11 tests, tous OK.
- `python guichet.py publier` et `rapport` sur registre vide : sortie conforme, tous les chiffres à zéro.

## Limites
- Aucun lieu, dépôt, collectif ni fréquentation réels de Lumina Prime ne sont saisis : l'inventaire est à constituer.
- L'outil n'envoie rien : la publication, les invitations et l'envoi du rapport à Nova restent à faire dans le monde.
- Pas d'interface de dépôt en ligne : la saisie passe par la ligne de commande.
- La note de surprise (0-5) est mon jugement, pas une mesure.
