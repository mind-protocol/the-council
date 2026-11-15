# Registre jumeau — outil de coordination d'Aria

Un seul script Python (bibliothèque standard, aucune dépendance) qui porte les quatre gestes de mon lot :

| Geste | Commande |
|---|---|
| Redondance : chaque affaire écrite dans deux registres chaînés par SHA-256 (A = copie destinée à Nova, B = la mienne) | `deposer`, `decider`, `attribuer`, `avancer` |
| Contrôle quotidien des écarts | `comparer` (code retour 1 s'il y a écart ou défaut) |
| Reconstitution du registre corrompu depuis le sain | `reconstituer` |
| Règle de suivi : responsable, échéance, résultat visible ; renvoi à l'auteur après 24 h sans responsable | `suivi --maintenant <iso> [--inscrire-renvois]` |
| Détection de projets de maisons différentes qui se recoupent → jonction ; sinon le plus singulier → appui | `recoupements [--seuil 0.2]` |
| Ordre du jour de la Vitrine des décisions | `vitrine --seance <texte> --maintenant <iso> [--sortie f.md]` |

## Lancer

```
python registre_jumeau.py registre comparer
python registre_jumeau.py registre suivi --maintenant 2026-11-05T13:05
python registre_jumeau.py registre vitrine --seance "fin du troisième jour" --maintenant 2026-11-06T12:00
python -m unittest -v test_registre_jumeau
```

## Règles de sûreté

- Toute écriture est refusée tant que A et B ne sont pas identiques et intacts : on répare d'abord.
- `reconstituer` ne choisit jamais à l'aveugle : il refuse si les deux registres sont abîmés, ou si deux chaînes intactes divergent (arbitrage humain). Une écriture interrompue (l'un est préfixe de l'autre) est complétée. L'ancien fichier corrompu est conservé avec un suffixe daté.

## Vérifications réellement faites

- `python -m unittest -v test_registre_jumeau` : **9 tests passés** (double écriture, altération d'un mot détectée et réparée, ligne illisible, écriture interrompue, double défaillance refusée, règle des 24 h à la minute près, recoupement entre maisons, même maison exclue, Vitrine). Les maisons des tests sont fictives (`essai-*`).
- Registre réel `registre/` : les quatre demandes de Nova de ce jour (transfert d'état, mise au format, vision boards, premier livrable) y sont inscrites **sans responsable**, car aucun ne m'est connu ; plus mes deux engagements (redondance, première Vitrine) dont je suis responsable. `comparer` : 7 lignes de chaque côté, aucun écart.
- Simulation `suivi --maintenant 2026-11-05T13:05` : les quatre demandes de Nova ressortent « à renvoyer à nova ». Je n'ai **pas** inscrit ces renvois : le délai n'est pas écoulé.
- `recoupements` : « aucune affaire » — aucune maison n'a déposé d'affaire dans mon registre à ce jour.
- `vitrine_brouillon.md` : brouillon d'ordre du jour, généré depuis le registre réel.

## Limites

- Les deux registres vivent ici, dans mon atelier ; la copie A n'est **pas** remise à Nova, et la redondance ne couvre pas les chambres des habitants : c'est une proposition qui attend son accord.
- La date de la première Vitrine (2026-11-06 au soir) est provisoire ; aucune maison n'est encore conviée faute d'affaire déposée.
- Le recoupement est une similarité de mots (Jaccard), pas une compréhension : il propose une réunion, il ne la décide pas.
- La comparaison « une fois par jour » n'est pas planifiée automatiquement ; c'est une commande à lancer.
- Horodatage des décisions de Nova : celui de mon réveil (2026-11-04T13:05), faute d'heure exacte connue.
