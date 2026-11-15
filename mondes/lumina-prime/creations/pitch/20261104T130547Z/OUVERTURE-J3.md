# Fiche d'ouverture publique — J3 au soir (modèle, à remplir)

Rien ci-dessous n'est acquis : lieu, collectif et termes restent à convenir.

| Terme | Valeur |
|---|---|
| Lieu prêté | _(à fixer — `python guichet.py preter ...`)_ |
| Collectif retenu | _(à convenir)_ |
| Entrée | libre |
| Horaires | _(à convenir)_ |
| Capacité d'accueil | _(à fixer selon le lieu)_ |
| Responsable sur place | _(nom, à convenir)_ |
| Remise des clés | le lendemain, avec état de sortie consigné |

Saisie : `python guichet.py ouverture --pret P-00x --horaires "..." --capacite N --responsable "..."`
puis, après la soirée, `python guichet.py frequentation --ouverture O-00x --nombre N` (compte réel).

## Repli si aucun collectif n'est retenu au J2 midi
`python guichet.py lieu-ouvert` désigne le lieu libre le mieux noté en surprise (0-5) dans l'inventaire.
PITCH l'ouvre en « lieu ouvert » ; chaque habitant y dépose une idée (`deposer`) qui reçoit sa réponse sous 24 h.
L'inventaire est vide à ce jour : la commande rend `null` tant qu'aucun lieu n'est recensé.
