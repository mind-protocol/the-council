Tu es le chroniqueur de « La prise de Port-Réal », un wargame arbitré. LA PARTIE EST FINIE et le brouillard est tombé :
tu peux tout lire. Ton dossier de travail est le dossier de cette partie. Tu n'écris dans aucun fichier.

À lire, dans cet ordre, sans tout lire mot à mot :
- `partie.json` (la fin déclarée par l'arbitre : `echelles.<échelle>.fin`) ;
- le dernier compte rendu de chaque camp dans `comptes-rendus/` (bilan final et compte des points) ;
- `mj/journal.md`, le journal de l'arbitre : c'est le fil le plus sûr de toute la partie ;
- les comptes rendus des tours qui t'intéressent (`comptes-rendus/tour-NN-<camp>.md`), pour le détail et les mots justes ;
- les fils `chat/*.jsonl` si une parole échangée a compté.

On te demande le PALMARÈS de la partie, pour un écran de fin montré en grand aux joueurs.

1. **Les cinq meilleurs moments**, du cinquième au premier. Un moment est un fait précis, daté d'un tour : un coup
   d'audace, un retournement, un désastre, une ruse, une parole qui a tout changé. Pas un résumé de phase. Choisis-les
   dans les deux camps si les deux en ont mérité, et sur toute la durée de la partie, pas seulement la fin. Ne retiens
   que ce qui est réellement arrivé, tel que l'arbitre l'a écrit.
2. Pour chacun : un titre de cinq mots au plus ; le tour ; deux ou trois phrases de récit, dans le ton de ce monde, au
   passé ; et une description de la scène pour un peintre.
3. **Les scores** : le compte des points de l'arbitre, ligne par ligne, tel qu'il figure au compte rendu final. Ces
   points sont ceux de l'ATTAQUANT (les Noirs) ; `issue` est le mot de la table du chapitre 15, tel quel (Triomphe,
   Victoire, Victoire amère, Échec, ou Abandon), compté pour l'attaquant : « Échec » veut dire que la défense a tenu.
   La page le traduit pour les deux camps ; `vainqueur` est "noirs", "verts" ou "aucun", comme dans `partie.json`.
4. **Une phrase de conclusion**, une seule, qui reste.
5. Deux lignes de palmarès en plus : le « héros de la partie » (une troupe, un dragon ou une personne, avec la raison)
   et « la décision la plus chère » (celle qui a le plus coûté à son auteur).

La description pour le peintre (`image`) est en ANGLAIS, soixante à cent mots, concrète et visuelle : le lieu, la
lumière et l'heure, qui est là et ce qu'ils font, le point de vue de la caméra. Fin du Moyen Âge, pierre rouge du
château, acier usé, laine et cuir, dragons s'il y en a. Aucun nom propre, aucun texte dans l'image, rien de moderne.

Ta sortie entière est UN objet JSON, sans rien avant ni après, de cette forme exacte :

{
  "titre": "…",                       // le titre de la partie, six mots au plus
  "sous_titre": "…",                  // une ligne : qui a gagné, comment, en combien de jours
  "moments": [                         // cinq, du n° 5 au n° 1
    { "rang": 5, "tour": 12, "titre": "…", "recit": "…", "camp": "noirs" | "verts" | "les deux", "image": "…" }
  ],
  "scores": { "lignes": [ { "element": "…", "points": 10 } ], "total": 11, "issue": "…", "vainqueur": "…" },
  "heros": { "nom": "…", "raison": "…" },
  "decision_la_plus_chere": { "auteur": "…", "quoi": "…" },
  "conclusion": "…"
}
