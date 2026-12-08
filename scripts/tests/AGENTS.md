# `tests/` — ce qui se vérifie sans toucher au monde

```bash
python -m unittest discover -s scripts/tests -p "test_*.py"
```

| Fichier | Ce qu'il couvre |
|---|---|
| `test_bibliotheque.py` | le stockage des livres : le repli sur le monolithe, le manifeste, l'écriture concurrente |
| `test_plan_modele.py` | le plan visible d'un siège : étagères, mesures, brouillons |
| `test_mesures.py` | les adresses de mesure : ce qu'un cahier cite vs ce que l'état tient |
| `test_corriger_plan.py` | la correction par fragment : unique, ambigu, idempotent |
| `test_salle.py` | le fil de salle et les relations : ce que la pièce entend, ce que le chuchotement ne laisse pas fuiter, le filtre « chambre existante » |
| `test_routeur_message.py` | la première couche directe : présence physique, exclusion des sièges joueurs et des marcheurs, parole par billet-réveil sans MJ, gestes et jump au MJ, reçu durable et consommation étroite de la ref ; retour de parloir vers canal + web + flux MJ append-only |
| `test_flux_transport.py` | la plume unique : empreinte sans estampilles, fenêtre anti-retry et verrou entre deux processus d'écriture |
| `test_git_donnees.py` | snapshot data-only : périmètre, exclusions des verrous/caches, validation JSONL et détection d'une écriture concurrente |
| `test_runtime_agents.py` | runtime multi-fournisseur et garde basse : 15 slots globaux, refus atomique du 16e, adoption d'une réservation CAST sans double comptage, nettoyage des PID recyclés |
| `test_runtime_claude.py` | l'ordre des essais Claude : session connue reprise d'abord, création seulement si la reprise ne trouve rien, aucun rejeu sur un autre échec |
| `test_runtime_gemini.py` | le manuel Gemini posé en `AGENTS.md` du pas-de-tir (jamais dans le dépôt), sans `--add-dir` |
| `test_mj_generation.py` | la rotation des sessions du MJ : identifiant historique conservé, bascule au N-ième tour, `SESSION NEUVE` une seule fois, 0 qui désactive |
| `test_mj_point.py` | le point d'étape : dû au N-ième tour d'un joueur, tenu tant qu'aucun `suites` marqué `point` n'a été poussé, 0 qui désactive |
| `test_sections_mode.py` | les sections du manuel MJ servies selon les modes du tour, et le réveil qui ne porte plus que des données |
| `test_depeche_contextes.py` | les appels hommes : session stable et fil de chambre distincts par item d'affaire, transmission CLI et sûreté du chemin |
| `test_copier_claude_vers_agents.py` | le miroir récursif `CLAUDE.md` → `AGENTS.md`, l'écrasement et le mode de vérification sans écriture |
| `test_comptoir_moyens.py` | le contrat de comparaison M110 : conformité, dérive, sources des deux valeurs et registre incomplet |
| `test_partie_cartes.py` | la vue joueur d'une partie : le brouillard sur l'ennemi, les apparences des cartes, le compte des obstacles en descendant, aucun id nu — sur `donnees/partie-duel.jsonl`, noms posés à la main |
| `test_partie_gestes.py` | les gestes du joueur : ce qu'une carte posée sur une carte devient au grand livre, le renfort au lieu du doublon, la reprise qui gèle, les refus en clair — sur une COPIE jetable du même duel, parce que ce module écrit |
| `test_partie_blocage_retourner.py` | deux règles alignées le 3.9 : un blocage sans pièce est refusé ; un retournement change le camp de la pièce visée et rend ce qu'on y a mis, gelé un tour |
| `test_partie_tour.py` | le passage du tour et les cinq règles du 3.9 : la réponse à un ❓ ne compte pas, la parade tient un tour puis la frappe tombe (sauf `tranche` avant), les états constatables sont listés, un état vrai libère sa place au deck, chaque camp a sa racine et le trône se lit sur les deux, un camp muet trois tours est signalé |
| `test_lancer_cycle.py` | le lanceur de cycle PNJPJ sur monde jetable : à sec sans effet, collecte et scellement, reprise après un pilote en échec, refus en pause et à la racine, modèle par rôle sans fuite ni écriture de la config globale, mémoire neuve durable, scènes en files (disjointes en parallèle, une file dans l'ordre), coûts filtrés par session de MJ |
| `test_messager_mjs.py` | le message de la régie aux MJ attitrés : déposé sans aucun réveil, injecté au réveil par `notes_exterieures`, ciblage `--qui`, redépôt sans doublon, retrait qui garde la trace, à sec sans dépôt |
| `essai_occupation.py` | 30 cas d'occupation et d'invariants, sur un `etat/` jetable |

**Rien ne touche le vrai dépôt.** `essai_occupation.py` détourne `occupation.ETAT`
vers un dossier temporaire ; les tests unitaires travaillent en `TemporaryDirectory`.
Un test qui lit `etat/` pour de vrai est un test qui tombera le jour où la partie
avance — et qui, un jour, écrira.

**Ne JAMAIS vérifier un script en l'important.** Beaucoup agissent au chargement :
`seed_flux.py` réinitialise le flux, `exporter_plan.py` réécrit `exports/`.
Un balayage d'imports détruit une partie en cours.
Ce qu'on peut faire sans risque : `python -m compileall -q scripts/`, l'évaluation
statique des expressions de racine, ces tests-ci, et les commandes en lecture seule
une par une.

`test_corriger_plan.py` importe `corriger_plan` par un chemin explicite vers
`../plan/` : c'est le seul test qui atteint un module hors racine et hors `noyau/`.
