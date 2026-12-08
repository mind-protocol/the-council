# 🧠 `agents/` — le container des sièges : brief, dépêche, parloir, affectation

Un acteur — humain ou PNJ — est un SIÈGE (docs/organisation.md §3, l'invariant
du siège). Ce container possède la machinerie qui fait vivre un siège hors
scène : lui servir son point de vue (le brief, le dossier), l'envoyer vivre sa
journée sur demande (la dépêche, la Règle Zéro), lui écrire (le parloir : billet-réveil entre habitants ; appels au MJ réservés au front joueur),
et ancrer les choses de la fiction dans des
mètres (l'affectation).

**LA PORTE est `expose.py`** (docs/organisation.md §2) : on n'entre ici que
par `from agents.expose import ...`. Les commandes racine (`depecher.py`,
`parloir.py`, `dossier.py`, `affecter.py`) sont des FAÇADES aux chemins gelés et elles passent
elles aussi par la porte.

## Les modules du lot 2 — la matière des commandes

| Module | Descendu de | Ce qu'il sait |
|---|---|---|
| `depeche/` | `depecher.py` | appeler un homme — le prompt système liste les documents de sa maison ; `--contexte <N°>` isole la session et focalise le brief |
| `runtime.py` | tous les appels LLM | porte basse commune aux fournisseurs : plafond global de 15 sessions actives ; le 16e wake-up attend un slot ; un CAST réserve avant de créer son worker ; les marqueurs associent PID et naissance du processus pour éliminer les faux actifs |
| `runtime_gemini.py` | `runtime.py` (4.10) | l'appel `agy` : le manuel en `AGENTS.md` du pas-de-tir, relu à chaque appel ; pas de `--add-dir`, qui lui faisait lire l'`AGENTS.md` racine (90 ko) en plus |
| `mj_generation.py` | `mj.py` (4.10) | la rotation des sessions du MJ : tous les `LE_CONSEIL_MJ_TOURS` tours réussis (20 par défaut, 0 = jamais), génération + 1 et nouvel identifiant ; la génération 0 garde l'identifiant historique ; le premier réveil d'une génération reçoit `SESSION NEUVE` ; compteur dans `<monde>/.agents-runtime/mj/generations.json` |
| `mj_point.py` | `mj.py` (11.10) | le point d'étape : tous les `LE_CONSEIL_MJ_POINT` tours d'un joueur (20 par défaut, 0 = jamais), le réveil porte `POINT D'ETAPE` ; le compte ne repart à zéro qu'à la vue d'un `suites` marqué `point: true` — compteur dans `<monde>/.agents-runtime/mj/points.json` |
| `sections_mode.py` | `mj.py` (4.10) | `filtrer(texte, modes)` : une section précédée de `<!-- modes: run -->` n'est servie au MJ que les tours où ce mode est actif |
| `parloir.py` | `parloir.py` | l'adressage de la parole — `--dire` entre habitants ; `--sans-reveil`, réservé au MJ, dépose une notification sans cast ; `--contexte` + `--ref` sont conservés dans canal, web et spool MJ ; vers un siège joueur occupé : pas de cast, billet + `reponse` web privée + copie append-only au flux MJ ; appels d'autorité vers `mj` toujours refusés aux PNJ et réservés au front marqué `--joueur`, criée `tous` |
| `matiere.py` | `dossier.py` | le dossier d'un sujet, rassemblé dans l'ordre d'autorité |
| `portage.py` | D.34 (31.8) | les registres portés au réveil-POST du MJ — `matiere_du_message` (nombres + noms propres de l'inbox → `matiere.dossier_registres`, 6 lignes au plus jointes au mot), appelé par `mj.main`, jamais bloquant |
| `routeur_message.py` | première couche des messages joueur | calcule la présence à la minute du siège ; `dire|parler` dépose les mots exacts, avec leur `ref`, dans le canal de chaque habitant de la même pièce et le réveille ; les autres modes vont directement au MJ ; reçu `routage-presence/1` sous `.agents-runtime/routages/` |
| `jump.py` | préparation de `jump/1` | choisit un seul événement `a-venir` (ou l'ID nommé), extrait son sous-graphe causal et son item de contexte MJ ; le MJ élit ensuite une coupe de trois PNJ maximum, attend leurs réponses, arbitre et joue une seule scène |
| `affectation/` | `affecter.py` | une adresse physique pour une chose de la fiction — lecture, controle, cli |
| `sieges.py` | `scene/sieges.py` (décision du 30 : les sièges sont la machinerie des acteurs, pas la peau) | s'asseoir, quitter : occupé → pas de tête ; vacant → une tête obligatoirement ; l'archive des têtes — façade `scripts/sieges.py` (chemin ULTRA-GELÉ) |
| `mj.py` | le réveil du MJ attitré | `appeler_mj(de, mot, verbe)` : session continue sans date, traitement des POST et verbes du front joueur ; le message ne porte que des données, la procédure vit dans `mj-spectacle.md` (« Le réveil ») ; consomme le flux append-only `retours-parloir.jsonl` sans reprendre ce qui arrive pendant l'appel |
| `billet.py` | le modèle habitant (docs/habitant.md §4, pas 5) | écrire = réveiller — `deposer` (l'entrée au canal canonique de la paire), `ecrire` (dépôt puis réveil du destinataire en CAST via `mission.appeler(attendre=False)`). Le dépôt est sérialisé et idempotent : même `ref` + enveloppe = un seul passage durable ; sans `ref`, un retry identique est filtré 60 s. Un doublon ne réveille personne et ses copies web/MJ ne partent pas. SANS garde de creux : un billet neuf réveille. Lié après `depeche` dans la porte |
| `salle.py` | le modèle habitant (docs/habitant.md §2) | ce qu'un habitant entend là où il se tient — `entendre` (accumule, n'écrit rien), `deposer` (une écriture par chambre en fin de poussée : le fil de salle + les relations ouvertes par co-présence). Appelé par `scene/flux.py`, jamais bloquant. Le filtre est `chambre.existe` |
| `chambre.py` | le modèle habitant (docs/habitant.md §2, pas 1) | le domicile d'un habitant — `chemin`, `ouvrir`, `fil` (fil historique ou fil isolé par item d'affaire), `canal` (le discussion.json canonique d'une paire), `non_lus`/`marquer_lus`, `problemes`/`en_souffrance`. Hommes et MJ : mêmes fonctions. RIEN dans `chambres/` ne fait foi — la vérité vit dans `etat/` |

## Les prompts (`prompts/`)

`atelier/` raccorde les preuves techniques de Barralfond aux affaires : noms de
travail explicites, sources figees, comparaison bornee, sorties conservees et
verdict. Facade : `scripts/atelier.py`, via `expose.py`. Le brief de l'equipe
retrouve le dernier resultat ; le registre `work_identity` et le parloir sont
reutilises. Contrat et commandes : `docs/atelier-developpement.md`.

- `metier.md` — le manuel d'une personne dans le monde (servi par `depeche/manuel.py`).
- `mj-spectacle.md` — la couche de scène des MJ attitrés, servie avec le manuel
  racine. Seul le front joueur peut l'appeler en CALL.
- `mj-partie.md` — la partie : le conseil de guerre joué contre quelqu'un
  (états, blocages, clés, maillons, ressources, deck), ses coups, son temps en
  tours, ses écritures en `etat/parties/<id>.jsonl`, et la méthode pour
  l'appliquer au monde. Le greffier est `scripts/partie.py` ; les règles vivent
  dans `scripts/noyau/partie_greffe.py` (application) et
  `scripts/noyau/partie_validite.py` (recevabilité). Banc d'essai à ce jour :
  `etat/parties/premiere.jsonl`, une ouverture — le deck noir posé, rien en
  face, aucune ressource au grand livre.
- `skills/jump/SKILL.md` — processus complet du Jump, injecté dans le système
  du MJ uniquement quand le brief courant contient une action `jump`.
- `copier_claude_vers_agents.py` — la matière du miroir d'instructions pour
  Codex : chaque `CLAUDE.md` devient le `AGENTS.md` frère, octet pour octet.
  Le runner public est `python scripts/copier_claude_vers_agents.py` ;
  `--verifier` n'écrit rien et refuse toute divergence.

Les paquets (`depeche/`, `affectation/`) existent parce qu'un
module naît sous 500 lignes (le cliquet de `.claude/hooks/taille.js`) : la
coupe y est plus fine que le `brief/manuel/retour` — le plafond l'exige, les commentaires ont voyagé avec
leur code. Le découpage tiré par les features (le siège générique, deux
profils d'une même porte) reste au lot 2 features (organisation.md §5).

## L'ordre des imports de la porte — une contrainte

`depeche` relit `agents.expose` PENDANT son chargement : `affectation` doit
être liée avant lui, et la porte garde les anciens noms `affecter` et
`depecher` vivants pour les façades.

Entre modules du MÊME container, l'import est direct
(`from agents.depeche.brief import brief_de`) ; seuls les façades et les
autres containers passent par la porte. `livre` et `bibliotheque` (noyau,
réclamés par plan) n'ont qu'un point de contact dans `depeche/` : `brief.py`.


## MJ attitrés des PNJPJ

`notes_exterieures.py` charge les conseils éditoriaux attribués déposés dans
`chambres/mj-<id>/notes-exterieures/`, séparément du cahier personnel du MJ.
Le dépôt ne réveille aucun modèle et ne crée aucun fait du monde.
`messager_mjs.py` (façade `scripts/messager_mjs.py`) y dépose d'un geste un
message de la régie chez tous les MJ attitrés d'un monde, ou ceux de `--qui` :
auteur `regie`, cadrage dans `cadre_regie.py`. Aucun réveil — chaque MJ le lit
à son prochain tour, puis à chaque tour jusqu'à `--retirer` ; `--liste` montre
les messages actifs.
`actions_traitees.py` reconnaît un reçu canonique réussi de routage sur la ref,
le personnage et le chemin exacts ; les fichiers déjà rendus restent conservés
mais ne sont pas regroupés comme nouvelles actions à rejouer. Sa lecture
`action_traitee` est exposée par la porte pour les diagnostics de reprise.

`mj_pnjpj.py` donne une identité par personnage et conserve les réveils durables.
`mj_pnjpj_worker.py` restaure le monde avant de charger le moteur. `mj.py` route
chaque siège vers son MJ et sérialise l'application dans un même monde.
`mj_conflits.py` tient les accords versionnés et l'écrivain unique ; sa CLI
`mj_conflits_cli.py` est exposée par `expose.py` et `scripts/coordonner_mj.py`.
Les dépêches synchrones et CAST transmettent leurs lots au MJ attitré.
Le contrat est `prompts/pnjpj.md` ; fonctionnement et reprise :
`docs/mj-pnjpj.md`. Les tests `test_mj_pnjpj.py` tournent dans des mondes jetables,
y compris un règlement entre processus réels avec fournisseur LLM simulé.

`perception_pilote.py` donne au pilote (`joueur_pnj.py`) les droits d'un
dépêché : son prompt système liste les documents de sa maison (`lecteurs`
retire) ; il peut les lire, et écrire dans les livres de sa maison (œuvre,
traité, registre — format dans le prompt). Rien d'autre ne s'écrit.
`pnjpj.py` reconnaît le tag technique `tags: ["pnjpj"]` du roster, configure
les sièges et prépare une tête initiale pour un pilote sans `joueur.md`.
Façade : `scripts/pnjpj.py` ; tests : `test_tags_pnjpj.py`.

`lancer_cycle.py` (façade `scripts/lancer_cycle.py`, qui pose `CONSEIL_MONDE`
avant d'importer la porte) mène un cycle de `cycle_strategique.py` dans un monde
de `mondes/` : à sec par défaut, `--vraiment` pour lancer ; collecte en
parallèle, scellement, résolution et scènes sur demande, reprise d'un cycle.
`cycle_mesures.py` choisit le modèle par rôle par l'environnement de l'appel
(`LE_CONSEIL_FOURNISSEUR`, `LE_CONSEIL_<FOURNISSEUR>_MODELE`), jamais par
`config.json`, et relève chaque appel de `compute` dans `<cycle>/mesures.jsonl`.
Tests : `test_lancer_cycle.py` ; mode d'emploi : `docs/mj-pnjpj.md`, « Lancer un cycle ».
