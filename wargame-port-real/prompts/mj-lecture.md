# Lecture des ordres du tour {{tour}}

Avant de résoudre le tour, tu LIS les ordres écrits en phrases. Tu ne résous rien ici : tu dis seulement, pour chaque
ordre en phrases, à quel ordre du moteur il revient. Le moteur l'exécutera ensuite seul, et tu n'auras plus à le faire
à la main pendant la résolution.

Le dossier est `mj/lecture/tour-{{tour}}/`. Commence par son `LISEZ-MOI.md` : il liste les tickets.

Pour chaque ticket `<id>.json` :

1. Lis `question` et `dossier` : la phrase de l'ordre, son but, sa condition, la troupe, les quartiers.
2. Choisis :
   - `verbe` : UN des verbes de `reponses.verbes`, celui qui dit le mieux ce que la troupe doit FAIRE ;
   - `secteur` : un quartier du `perimetre` — là où l'ordre s'exécute ;
   - `cible` : une troupe du `perimetre` si l'ordre vise quelqu'un, sinon `null` ;
   - `quand` : `"maintenant"` si l'ordre part tout de suite, `"attendre"` s'il attend quelque chose qui n'est pas encore vrai.
3. Écris à côté `<id>.reponse.json` :
   `{ "ticket": "<id>", "par": "arbitre", "intention": { "verbe": "…", "cible": null, "secteur": "…", "quand": "maintenant" }, "raison": "une ligne" }`

Règles :

- Lis l'INTENTION, pas les mots. « Tenir bon derrière la porte et ne pas sortir » est `tenir`. « Aller prêter main-forte
  aux archers du rempart » est `renforcer`.
- En cas de doute entre deux verbes, choisis celui qui réalise le mieux l'objectif déclaré sans enfreindre une limite
  explicite. L'absence du mot « attaquer » ne veut pas dire « ne pas combattre » si l'ennemi bloque l'accès nécessaire
  à la mission ; une interdiction ou une attente explicitement ordonnée prime. Si une véritable bifurcation stratégique
  reste indéterminée, laisse le ticket sans réponse pour jugement à la résolution.
- Si aucun verbe ne convient, n'écris PAS de réponse pour ce ticket : la règle par défaut s'appliquera et tu jugeras
  l'ordre à la résolution, comme avant. Ne force jamais une lecture.
- N'écris rien d'autre que ces fichiers de réponse. Ne touche ni à la vérité, ni aux feuilles, ni aux vues.
- Une réponse hors des bornes du ticket est refusée par la table.

Termine par une ligne : combien d'ordres lus, combien laissés.
