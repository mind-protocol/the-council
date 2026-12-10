# Philadelphie, 1787 — prototype de l'acte 1

Vous êtes James Madison, de la délégation de Virginie, à la Convention de Philadelphie. Six semaines, du dépôt du plan
de la Virginie au grand vote sur la représentation. Le but du prototype : savoir si préparer un vote, le voir tomber
et découvrir qui a tenu parole est amusant.

## Lancer

```powershell
powershell -ExecutionPolicy Bypass -File demarrer.ps1
```

Puis http://localhost:8141/. Pour jouer sans IA (plus rapide, répliques toutes faites), mettre `ia.active` à `false`
dans `config.json` et relancer avec `-Relancer`.

## Une semaine

1. **Regarder la salle.** Chaque pastille est un délégué, coloré selon ce que VOUS croyez qu'il votera sur la question
   regardée. Plein : vous le savez. Pâle : vous le supposez. Gris : vous n'en savez rien.
2. **Aller parler.** Cliquez une pastille : vous pouvez causer, sonder un homme sur une question (vous saurez alors
   précisément où il en est), ou lui demander sa voix, en échange d'un vote de la Virginie ou sur une simple prière.
   Trois entretiens par semaine hors de votre délégation.
3. **Écrire la feuille.** La ligne de la Virginie (comment vous voterez), deux motions au plus (faire voter une option,
   un paquet de plusieurs, ou renvoyer une question à un comité), deux discours au plus.
4. **Clore la semaine.** Les autres blocs déposent leurs motions, la salle vote État par État, et vous comparez le
   résultat à votre pointage.

Une délégation vote à la majorité de ses présents ; à égalité elle est « partagée » et ne compte pas. Une motion passe
si plus d'États votent pour que contre. Rien n'est acquis : une question votée peut être rouverte.

## Ce qui est calculé, ce qui est joué par l'IA

- **Calculé par règle** (`outils/vote.mjs`, `outils/entretien.mjs`) : tous les votes, l'effet des discours, ce qu'un
  délégué accepte ou refuse, la tenue des paroles, l'humeur des États, le rapport d'un comité.
- **Joué par l'IA** (`outils/ia.mjs`, `claude -p` sans outils) : chaque bloc choisit ses motions parmi celles que la
  règle lui propose et dit un mot en séance ; le chroniqueur raconte la semaine ; un délégué à qui vous parlez répond
  avec sa voix, d'après la décision calculée.

Un vote peut donc toujours être expliqué, et une partie rejouée à l'identique avec la même graine.

## Les fichiers

- `donnees/questions.json` : les six questions, leurs options, le calendrier, vos objectifs.
- `donnees/delegues.json` : les 55 délégués. Engendré par `outils/fabriquer-delegues.mjs` : corriger le script, pas le fichier.
- `partie/etat.json` : la partie en cours, avec les idées réelles de chacun. **Ne pas l'ouvrir pendant une partie.**
- `essais/simuler.mjs` : joue les six semaines sans joueur et affiche les votes. `essais/paroles.mjs` : essaie les échanges de voix.

## Ce qu'il faut savoir avant de s'y fier

- **Les fiches sont écrites de mémoire.** Les noms et les États sont sûrs ; les positions chiffrées et les portraits sont
  approximatifs et n'ont pas été vérifiés sur les notes de Madison.
- Les présences sont simplifiées : sont absents ceux qui n'étaient pas là de tout l'été couvert (le New Hampshire,
  Carroll, Mercer) ; les arrivées tardives et les départs ne sont pas joués.
- Le plan du New Jersey arrive en semaine 3 comme un événement écrit d'avance.
- Pas dans le prototype : la rédaction en articles, la ratification, les fuites, les départs d'États (l'humeur les
  annonce seulement), les offres que les autres vous feraient, les autres délégations jouables.
- Vos trois objectifs ne sont sans doute pas compatibles : le Sénat selon la population fait partir les petits États.
  C'est le dilemme de Madison.
