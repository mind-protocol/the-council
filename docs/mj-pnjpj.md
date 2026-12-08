# Un MJ par PNJPJ

Chaque personnage adressé au moteur a son MJ attitré. Son identité logique est
`pnjpj-<personnage>` dans le monde courant ; sa chambre est
`chambres/mj-<personnage>/`. Les personnages d'une scène commune conservent
leurs sessions distinctes. Les générations de session restent gérées par la
rotation existante, séparément pour chaque MJ.

Les POST du pilote `joueur_pnj.py` arrivent au MJ du personnage par le routeur
existant. Les réponses des dépêches synchrones et des workers CAST deviennent
des lots transmis au même MJ, par un réveil durable et asynchrone. Les décisions
restent au PNJPJ ; son MJ applique les actions et écrit les dialogues.

## Monde partagé

Les sessions ont chacune leur mémoire, mais les tours qui appliquent des effets
dans un même monde sont sérialisés par un verrou OS. Les mondes différents ne
partagent pas ce verrou. La file de chaque session et la déduplication des refs
joueur restent en place.

Le guichet historique tenu par une seule session interactive n'est pas utilisé
pour les MJ attitrés : ceux-ci passent par le fournisseur CLI configuré, avec
leurs propres identifiants et répertoires de lancement. Cela ne modifie pas la
configuration globale du fournisseur.

## Régler une incohérence

Le MJ relève les incompatibilités dans l'état, les ressources et les décisions
qu'il doit appliquer. Il utilise `scripts/coordonner_mj.py`, hors fiction :

1. `ouvrir` nomme les personnages des MJ concernés, les faits en conflit,
   les sources et une résolution proposée. Les pairs sont réveillés.
2. `proposer` crée une nouvelle révision et annule les accords précédents.
   `accepter --revision N` porte uniquement sur la version N.
3. L'accord de tous réveille l'écrivain désigné à l'ouverture. Lui seul peut
   `prendre` l'application, une seule fois.
4. Il inscrit les effets par les portes habituelles puis `terminer --preuves …`
   conserve leurs références et réveille les pairs avec le résultat.

L'identité du MJ vient de `LE_CONSEIL_MJ_PERSONNAGE`. Un MJ ne signe pas au nom
d'un autre. Depuis un terminal de maintenance, `--qui <personnage>` permet de
viser explicitement son MJ. Les commandes détaillées sont dans
`scripts/agents/prompts/pnjpj.md`, injecté en dernier dans les manuels.

Un réveil technique de coordination ne reprend pas l'inbox joueur et ne fabrique
pas de scène d'attente. Il rend la main après sa prise de position : les pairs
ne sont jamais attendus pendant que le verrou du monde est détenu.

## Durabilité et reprise

Les réveils et conflits sont conservés sous `.agents-runtime/mj-pnjpj/` dans le
monde courant. L'environnement du monde voyage avec le réveil, y compris quand
Windows lance le worker hors de l'arbre du parent. Un réveil marqué `fait`
n'est plus appliqué, même si son lancement ou son lot est soumis à nouveau.

`python scripts/coordonner_mj.py liste --qui <personnage>` montre les conflits
et réveils encore en attente. `reprendre --qui <personnage>` relance ces demandes.
`reveiller --conflit <id> --qui <personnage>` réémet les réveils d'un conflit.

Après une interruption au milieu d'effets arbitraires, le moteur ne peut pas
annuler les écritures déjà faites. Le même MJ reprend sa session avec une
consigne de vérification de l'état et du transcript. Une application de conflit
déjà prise reste réservée à son écrivain : il doit vérifier les effets existants
avant de terminer. Ce mécanisme ne fournit pas une transaction globale avec
annulation des écritures de tous les fichiers du jeu.

## Fil commun de la boucle

Le sélecteur **Le siège**, groupe **Observation**, propose **Boucle PNJPJ ↔ MJ**.
Il ouvre le fil dans le jeu, avec ses bulles et son formatage (titres, gras,
listes, citations, code et tableaux). `/boucle` bascule aussi vers ce siège
sur le port du monde courant. Le fil s'actualise automatiquement et réunit les actions
soumises, le point de vue effectivement présenté au PNJPJ avant sa décision,
chaque message transmis au MJ, ses retours et les items réellement
ajoutés au monde, ainsi que les propositions, accords et règlements entre MJ.
Les réveils détaillés et les références se déplient ; un filtre permet de suivre
un personnage ou un type d'échange. Les échanges antérieurs se chargent en haut.

Ce siège est en lecture seule : ses POST sont refusés.
L'observation est hors fiction, accessible depuis la machine locale : elle
n'alimente ni `/scene`, ni le prompt d'un personnage. Les sessions restent
distinctes. La trace commence à l'installation de cette vue ; elle ne reconstruit
pas les anciennes conversations. Un appel déjà en cours doit finir avant que
son prochain processus charge le nouvel enregistreur. Les résultats du monde
apparaissent après chaque appel modèle terminé ; ce n'est pas un flux de tokens.

Les événements vivent dans `.agents-runtime/mj-pnjpj/boucle.sqlite`, par monde,
avec séquence globale, transactions SQLite et déduplication des références
d'action. Le lecteur `scripts/fil_boucle.py --racine <monde>` est en lecture seule.
Un problème de journalisation est signalé sur stderr sans rejouer l'action.

## Lancer un cycle

`python scripts/lancer_cycle.py --monde <id>` montre le plan sans rien lancer ; `--vraiment` lance.
Il crée `mondes/<id>/.agents-runtime/cycles/<horodatage>/`, copie `etat/` en `etat-depart`,
pose le `wake-loop-config.json` du monde, collecte un lot par siège tagué (`--participants`
pour restreindre), scelle, puis résout (`--jusqu-a resolution`) et joue les scènes (`scenes`).
Le modèle se choisit par rôle : `--modele-pilote` (défaut `haiku`), `--modele-mj` (défaut :
le moteur), passés par l'environnement de l'appel seul — la config globale n'est jamais réécrite.
`--concurrence` (défaut 14, plafonnée sous les 15 sessions du moteur), `--coordinateur` (défaut : premier
participant), `--reprendre <cycle.json>` après un pilote en échec, `--memoire-neuve` (nouvelle
génération de pilotes : sessions neuves, durablement). Refus : partie racine, monde
en pause, serveur du monde éteint. Chaque appel laisse une ligne dans `<cycle>/mesures.jsonl`
(rôle, modèle, durée, jetons relus de `compute`, par session de MJ) et le total s'imprime à la fin.

Les scènes se jouent en **files** : deux scènes qui partagent un personnage ou un MJ restent
dans la même file, dans l'ordre de la résolution ; les files sans rien de commun tournent en
même temps (`--concurrence`). Pour ces appels-là seulement, `mj.appeler_mj` ne prend pas le
verrou du monde (`LE_CONSEIL_SCENES_PARALLELES`) : le flux et les horloges ont leurs verrous,
les autres fichiers s'écrivent une entrée à la fois (`ajouter.py`).

## Vérification

`scripts/tests/test_mj_pnjpj.py` couvre l'isolation des sessions, les réveils
durables, les révisions, l'unanimité, l'écrivain unique et les reprises.
Un test lance réellement plusieurs processus de MJ jusqu'au règlement d'un
conflit ; seul le fournisseur LLM est remplacé par un simulateur déterministe.
Ces tests sont collectés par l'épreuve Python de `scripts/verifier.mjs`.


## Tag des personnages et sélection GoT

Le tag canonique est `"tags": ["pnjpj"]` sur l'entrée du personnage dans
`etat/joueurs.json`. Ce registre est technique et hors du schéma de fiction.
Il ne faut pas ajouter ce champ aux fiches de `personnages.json`. L'orthographe
`pnjpn` et l'ancien rôle `pnj-pj` sont reconnus en compatibilité.

Le pilote conserve un `chambres/<id>/joueur.md` existant. Pour un siège tagué
sans ce fichier, il construit sa tête en mémoire à partir de sa propre fiche,
de ses croyances et de son intention. Les croyances d'autrui et les faits qu'il
ignore ne sont pas chargés. Configurer un tag ne lance aucune session.

Vingt sièges ont été ajoutés pour GoT :

- Daemon Targaryen (`daemon`)
- Corlys Velaryon (`corlys`)
- Rhaenys Targaryen (`rhaenys`)
- Jacaerys Velaryon (`jacaerys`)
- Lucerys Velaryon (`lucerys`)
- Mestre Gerardys (`gerardys`)
- Ser Robert Quince (`robert-quince`)
- Ser Steffon Darklyn (`steffon-darklyn`)
- Aegon II Targaryen (`aegon-ii`)
- Alicent Hightower (`alicent`)
- Criston Cole (`criston`)
- Aemond Targaryen (`aemond`)
- Larys Strong (`larys`)
- Helaena Targaryen (`helaena`)
- Grand Mestre Orwyle (`orwyle`)
- Bartimos Celtigar (`bartimos-celtigar`)
- Cregan Stark (`cregan-stark`)
- Jeyne Arryn (`jeyne-arryn`)
- Borros Baratheon (`borros-baratheon`)
- Ormund Hightower (`ormund-hightower`)

Otto Hightower (`otto`), déjà configuré comme joueur PNJ, porte également ce
tag : vingt et un PNJPJ au total. Les sièges humains existants sont conservés.

```powershell
python scripts/pnjpj.py --liste
python scripts/pnjpj.py --ajouter <id-personnage>
python scripts/joueur_pnj.py --qui <id-personnage> --tours 10
```

La conversion d'un siège déjà occupé exige `--convertir` explicitement.
Le tag prépare le mode PNJPJ ; son lancement reste celui du pilote.
