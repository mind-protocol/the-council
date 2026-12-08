# Les prompts de la partie

| Fichier | Pour qui | Lancé quand |
|---|---|---|
| `ia-adverse.md` | la session qui joue un camp à la place d'un humain | mode IA seulement, **dès l'ouverture du tour**, pendant que l'humain donne ses ordres |
| `mj.md` | la session qui arbitre | quand toutes les feuilles du tour sont rendues |
| `commandant-rapport.md` | chaque commandant de bataille d'un camp qui commande par cavaliers | ajouté à la consigne du commandant, à la suite de `ia-adverse.md` : il écrit le champ `rapport` de sa feuille, que son cavalier porte au souverain (`outils/rapports.mjs`) |

Le lanceur remplace les marques `{{…}}` : `{{camp}}`, `{{joueur}}` (le siège), `{{tour}}`, `{{rendre}}` pour l'IA ; `{{tour}}` pour le MJ.
`{{rendre}}` vaut aujourd'hui : « écris ta feuille dans `feuille.json` à la racine de ton dossier de travail ».

## La disposition de fichiers que ces prompts supposent

C'est la disposition **retenue par la table** (accord du 1er décembre 2026). Si elle change, on corrige
les tableaux « ce que tu lis » des deux prompts, rien d'autre.

- **Sièges** : `rhaenyra` et `daemon` (Noirs), `otto` (Verts, commande tous les pions verts).
- **Numéro de tour sur deux chiffres** dans tous les noms de fichiers : `tour-01`, `tour-02`…
- **Le tour, la phase et le moment** vivent dans `partie.json`, sous `echelles.ville` ; le MJ les y avance en fin de résolution.

| Chemin | Contenu | Noirs | Verts | MJ |
|---|---|---|---|---|
| `partie.json` | tour, phase, moment (`echelles.ville`) | lit | lit | lit, avance |
| `regles.json`, `donnees/`, `pions/` | règles de table, carte, `donnees/types-pions.json`, dessins | lit | lit | lit |
| `mise-en-place/` | les pions de départ des deux camps (non servi à la page) | — | — | lit |
| `etat/verite.json` | tous les pions des deux camps, leurs vraies valeurs, jauges, tirages de mise en place | — | — | lit, écrit |
| `etat/vue-noirs.json` | pions noirs + ce que les Noirs ont observé | lit | — | écrit |
| `etat/vue-verts.json` | pions verts + ce que les Verts ont observé | — | lit | écrit |
| `ordres/tour-NN-<siège>.json` | une feuille par siège et par tour | la sienne | la sienne | lit tout |
| `comptes-rendus/tour-NN-<camp>.md` | ce que le MJ rapporte à un camp | le sien | le sien | écrit |
| `chat/<camp>.jsonl` | le fil de la table : ce que le MJ dit à un camp, les questions de ce camp et ses réponses | le sien | le sien | lit, ajoute |
| `mj/journal.md`, `mj/tirages.jsonl` | jurisprudence et dés | — | — | lit, écrit |
| `ia/carnet-<camp>.md` | la mémoire de l'IA d'un tour à l'autre | le sien | le sien | — |

## Un prompt n'est pas une barrière

Dire à l'IA « ne lis pas la vérité » ne l'en empêche pas. La table la fait donc tourner dans un **bac fermé**,
`ia/bac-<siège>/`, où le serveur recopie seulement ce qu'elle peut lire, aux mêmes chemins relatifs que le tableau.
Elle y écrit `feuille.json` à la racine (le serveur la valide et l'enregistre lui-même dans `ordres/`)
et son carnet `ia/carnet-<camp>.md` (recopié après coup). Elle ne voit jamais `ordres/` en entier.
Le prompt dit la règle, le bac la tient.

La question d'un joueur arrive au MJ sous la forme d'une ligne `QUESTION D'UN JOUEUR` suivie d'un JSON
`{camp, joueur, tour, echelle, texte}` ; sa sortie est ajoutée telle quelle au fil `chat/<camp>.jsonl`.

En mode IA, l'IA est lancée au **début** du tour de l'humain et joue en même temps que lui : elle a rendu
sa feuille quand il rend la sienne, et le MJ ne tourne qu'une fois toutes les feuilles là. Le double aveugle
tient parce que son bac ne contient jamais la feuille de l'autre camp.

## Les dés

`node outils/de.mjs 2d6 "motif"` tire, affiche et consigne dans `mj/tirages.jsonl`. Le MJ ne tire jamais autrement.
