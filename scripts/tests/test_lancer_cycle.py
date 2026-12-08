"""Le lanceur de cycle PNJPJ sur un monde jetable, fournisseur simule, aucun appel LLM."""
import hashlib
import json
import os
import sys
import tempfile
import time
import unittest
import uuid
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from agents.expose import lancer_cycle, runtime  # noqa: E402
from agents import compute, cycle_mesures, cycle_strategique  # noqa: E402
from agents import mj  # noqa: E402

RACINE_REELLE = Path(runtime.RACINE)
PROTEGES = [Path(runtime.CONFIG),
            RACINE_REELLE / ".agents-runtime" / "joueur-pnj" / "wake-loop-config.json"]


def empreinte(p):
    return hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None


class LancerCycleTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.depot = Path(self.tmp.name)
        self.monde = self.depot / "mondes" / "jetable"
        (self.monde / "etat").mkdir(parents=True)
        (self.monde / "etat" / "joueurs.json").write_text(json.dumps({"joueurs": [
            {"personnage_id": "alice", "tags": ["pnjpj"]},
            {"personnage_id": "bob", "tags": ["pnjpj"]},
            {"personnage_id": "humain"}]}), encoding="utf-8")
        self.compute = self.depot / "compute"
        self.compute.mkdir()
        self.echoue = set()
        self.envs = {}
        self.lances = []
        for p in (mock.patch.object(compute, "DEPOT", str(self.compute)),
                  mock.patch.object(lancer_cycle, "_executer", self.pilote_simule),
                  mock.patch.object(lancer_cycle, "serveur_repond", lambda port: True),
                  mock.patch.object(mj, "ETAT", str(self.monde / "etat"))):
            p.start()
            self.addCleanup(p.stop)
        self.avant = {p: empreinte(p) for p in PROTEGES}

    def tearDown(self):
        for p, h in self.avant.items():
            self.assertEqual(h, empreinte(p), "fichier global modifie : %s" % p)
        for k in set(cycle_mesures._VARIABLES) - self.env_initial:
            self.assertNotIn(k, os.environ, "variable de modele restee posee")

    @classmethod
    def setUpClass(cls):
        cls.env_initial = {k for k in cycle_mesures._VARIABLES if k in os.environ}

    def pilote_simule(self, cmd, env, cwd, log):
        qui = cmd[cmd.index("--qui") + 1]
        fichier = cmd[cmd.index("--cycle-file") + 1]
        self.lances.append(qui)
        self.envs[qui] = env
        Path(log).write_text("simule", encoding="utf-8")
        if qui in self.echoue:
            return 1
        debut = time.time()
        cycle_strategique.deposit(fichier, qui, {"mode": "agir", "texte": "1. Agir."},
                                  "private-perception-sha256:simule")
        evenement = {"id": str(uuid.uuid4()), "role": qui + "-joueur", "provider": env["LE_CONSEIL_FOURNISSEUR"],
                     "modele": env["LE_CONSEIL_CLAUDE_MODELE"], "debut_mur_s": debut,
                     "fin_mur_s": time.time(), "duree_secondes": time.time() - debut, "succes": True,
                     "jetons": {"entree": 100, "sortie": 20, "cache_lue": 0, "cache_ecrite": 0, "raisonnement": 0}}
        (self.compute / (evenement["id"] + ".json")).write_text(json.dumps(evenement), encoding="utf-8")
        return 0

    def args(self, *extra):
        return lancer_cycle.arguments(["--monde", "jetable", "--vraiment", *extra])

    def lancer(self, *extra):
        return lancer_cycle.lancer(self.args(*extra), depot=self.depot, ecrire=lambda *_: None)

    def test_a_sec_ne_cree_rien_et_ne_lance_rien(self):
        a = lancer_cycle.arguments(["--monde", "jetable"])
        self.assertIsNone(lancer_cycle.lancer(a, depot=self.depot, ecrire=lambda *_: None))
        self.assertEqual([], self.lances)
        self.assertFalse((self.monde / ".agents-runtime").exists())

    def test_collecte_complete_scelle_et_mesure(self):
        fichier = self.lancer()
        etat = cycle_strategique.read(fichier)
        self.assertEqual("strategic_resolution", etat["phase"])
        self.assertEqual({"alice", "bob"}, set(etat["lots"]))
        self.assertTrue((fichier.parent / "etat-depart" / "joueurs.json").exists())
        reglage = cycle_strategique.read(self.monde / ".agents-runtime" / "wake-loop-config.json")
        self.assertEqual(str(fichier), reglage["cycleFile"])
        self.assertFalse(reglage["paused"])
        total = cycle_mesures.total(str(fichier.parent))
        self.assertEqual(2, total["pilote"]["appels"])
        self.assertEqual(["haiku"], total["pilote"]["modeles"])
        self.assertEqual(200, total["pilote"]["jetons"]["entree"])

    def test_memoire_neuve_change_la_generation_durablement(self):
        self.lancer()
        self.assertNotIn("LE_CONSEIL_PILOTE_GENERATION", self.envs["alice"])
        self.assertEqual("1", self.envs["alice"]["LE_CONSEIL_CLAUDE_ISOLE"])
        self.lancer("--memoire-neuve")
        self.assertEqual(":g1", self.envs["alice"]["LE_CONSEIL_PILOTE_GENERATION"])
        self.lancer()  # le cycle suivant garde la generation neuve
        self.assertEqual(":g1", self.envs["bob"]["LE_CONSEIL_PILOTE_GENERATION"])
        reglage = cycle_strategique.read(self.monde / ".agents-runtime" / "wake-loop-config.json")
        self.assertEqual(1, reglage["generation_pilotes"])

    def test_memoire_neuve_a_sec_ne_change_rien(self):
        a = lancer_cycle.arguments(["--monde", "jetable", "--memoire-neuve"])
        lancer_cycle.lancer(a, depot=self.depot, ecrire=lambda *_: None)
        self.assertFalse((self.monde / ".agents-runtime").exists())

    def test_reprise_apres_echec_d_un_pilote(self):
        self.echoue = {"bob"}
        with self.assertRaises(RuntimeError):
            self.lancer()
        fichier = next((self.monde / ".agents-runtime" / "cycles").glob("*/cycle.json"))
        self.assertEqual(["bob"], cycle_strategique.read(fichier.parent / "erreurs.json")["manquants"])
        self.assertEqual("collecting", cycle_strategique.read(fichier)["phase"])
        self.echoue, self.lances = set(), []
        self.lancer("--reprendre", str(fichier))
        self.assertEqual(["bob"], self.lances)
        self.assertEqual("strategic_resolution", cycle_strategique.read(fichier)["phase"])

    def test_refus_si_le_jeu_est_en_pause(self):
        reglage = self.monde / ".agents-runtime" / "wake-loop-config.json"
        cycle_strategique.write(reglage, {"paused": True})
        with self.assertRaisesRegex(ValueError, "pause"):
            self.lancer()
        self.assertEqual([], self.lances)
        self.assertFalse((self.monde / ".agents-runtime" / "cycles").exists())

    def test_partie_racine_refusee(self):
        with self.assertRaises(ValueError):
            lancer_cycle.dossier_monde("", self.depot)
        with self.assertRaises(ValueError):
            lancer_cycle.dossier_monde("..", self.depot)

    def test_modele_par_role_et_rien_ne_fuit(self):
        vus = {}

        def resolution_simulee(fichier, coordinateur):
            vus["resolution"] = (coordinateur, os.environ.get("LE_CONSEIL_FOURNISSEUR"),
                                 os.environ.get("LE_CONSEIL_CLAUDE_MODELE"))
            etat = cycle_strategique.read(fichier)
            cycle_strategique.record_resolution(fichier, {
                "collection_sha256": etat["collection_sha256"], "source": "recu-simule",
                "proofs": ["etat/actes.json#1"], "unresolved_choices": []})
            cycle_strategique.scene(fichier, {k: "x" for k in (
                "characters", "location", "moment", "stakes", "tension", "entry_point",
                "desired_change", "alignment_source")} | {"id": "s1", "target_mj": "mj-bob",
                                                         "resolution_source": "recu-simule"})
            return cycle_strategique.read(fichier)

        def mj_simule(de, mot, verbe, **kw):
            vus["scene"] = (de, verbe, os.environ.get("LE_CONSEIL_CLAUDE_MODELE"))
            return "scene jouee"

        with mock.patch.object(cycle_strategique, "resolve", resolution_simulee), \
                mock.patch.object(mj, "appeler_mj", mj_simule):
            fichier = self.lancer("--jusqu-a", "scenes", "--modele-mj", "sonnet",
                                  "--coordinateur", "alice")
        self.assertEqual("haiku", self.envs["alice"]["LE_CONSEIL_CLAUDE_MODELE"])
        self.assertEqual("claude", self.envs["alice"]["LE_CONSEIL_FOURNISSEUR"])
        self.assertEqual("jetable", self.envs["alice"]["CONSEIL_MONDE"])
        self.assertEqual(("alice", "claude", "sonnet"), vus["resolution"])
        self.assertEqual(("bob", "SCENE_CYCLE_STRATEGIQUE", "sonnet"), vus["scene"])
        self.assertEqual("scene jouee", (fichier.parent / "scene-s1.txt").read_text(encoding="utf-8"))
        roles = cycle_mesures.total(str(fichier.parent))
        self.assertEqual({"pilote", "mj-coordinateur", "mj-scene"}, set(roles))
        self.assertEqual(["sonnet"], roles["mj-scene"]["modeles"])

    def test_modele_mj_moteur_ne_pose_rien(self):
        self.assertEqual({}, cycle_mesures.env_modele(None))
        env = cycle_mesures.env_pour({"LE_CONSEIL_CODEX_MODELE": "x"}, "haiku")
        self.assertNotIn("LE_CONSEIL_CODEX_MODELE", env)
        self.assertEqual("codex", cycle_mesures.fournisseur_de("gpt-5.6-sol"))

    def test_concurrence_plafonnee_sous_le_moteur(self):
        self.assertEqual(runtime.MAX_SESSIONS_ACTIVES - 1, lancer_cycle.borne(99))
        self.assertEqual(runtime.MAX_SESSIONS_ACTIVES - 1, lancer_cycle.borne(None))
        self.assertEqual(runtime.MAX_SESSIONS_ACTIVES - 1, lancer_cycle.arguments(["--monde", "x"]).concurrence)

    def scenes(self, *specs):
        return [{"id": i, "target_mj": "mj-" + mj_, "characters": list(gens)} for i, mj_, gens in specs]

    def test_files_de_scenes_separe_ce_qui_ne_partage_rien(self):
        files = lancer_cycle.files_de_scenes(self.scenes(
            ("s1", "alice", ["alice", "carla"]), ("s2", "bob", ["bob"]),
            ("s3", "dan", ["dan", "carla"]), ("s4", "bob", ["erin"])))
        ids = sorted([c["id"] for c in f] for f in files)
        self.assertEqual([["s1", "s3"], ["s2", "s4"]], ids)  # carla relie s1-s3, le MJ bob relie s2-s4

    def test_scenes_independantes_en_parallele_et_files_dans_l_ordre(self):
        fichier = self.monde / "cycle.json"
        cycle_strategique.write(fichier, {"phase": "detailed_scenes", "scenes": self.scenes(
            ("s1", "alice", ["alice"]), ("s2", "bob", ["bob"]), ("s3", "alice", ["alice"]))})
        en_cours, pic, ordre, drapeaux = [0], [0], [], []
        verrou = __import__("threading").Lock()

        def mj_simule(de, mot, verbe, **kw):
            with verrou:
                en_cours[0] += 1
                pic[0] = max(pic[0], en_cours[0])
                drapeaux.append(os.environ.get("LE_CONSEIL_SCENES_PARALLELES"))
            time.sleep(0.3)
            with verrou:
                en_cours[0] -= 1
                ordre.append(json.loads(mot.split("Commande :\n", 1)[1])["id"])
            return "jouee"

        with mock.patch.object(mj, "appeler_mj", mj_simule):
            lancer_cycle.jouer_scenes(fichier, self.monde, ["alice", "bob"], "sonnet",
                                      ecrire=lambda *_: None, concurrence=4)
        self.assertEqual(2, pic[0])
        self.assertLess(ordre.index("s1"), ordre.index("s3"))
        self.assertEqual({"1"}, set(drapeaux))
        self.assertNotIn("LE_CONSEIL_SCENES_PARALLELES", os.environ)
        self.assertTrue((self.monde / "scene-s3.txt").exists())

    def test_couts_d_une_scene_filtres_par_session(self):
        debut = time.time()
        for sid in ("sess-a", "sess-b"):
            (self.compute / (sid + ".json")).write_text(json.dumps({
                "id": sid, "role": "mj", "session": sid, "debut_mur_s": debut, "fin_mur_s": debut + 1,
                "jetons": {"sortie": 1}}), encoding="utf-8")
        self.assertEqual(["sess-a"], [e["id"] for e in cycle_mesures.evenements(
            "mj", debut, debut + 1, session="sess-a")])
        self.assertEqual(2, len(cycle_mesures.evenements("mj", debut, debut + 1)))


if __name__ == "__main__":
    unittest.main()
