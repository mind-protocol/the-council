"""Sessions, réveils et règlements sur mondes jetables, sans appel LLM."""
import json
import os
import sys
import tempfile
import subprocess
import time
import threading
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from agents.expose import mj_pnjpj, mj_conflits, runtime
from agents import mj


class MjPnjpjTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.monde = Path(self.tmp.name) / "monde"
        self.monde.mkdir()
        p = mock.patch.object(runtime, "DOSSIER_RUNTIME", str(Path(self.tmp.name) / "runtime"))
        p.start()
        self.addCleanup(p.stop)

    def registre(self):
        return mj_conflits.Conflits(self.monde)

    def ouvrir(self):
        return self.registre().ouvrir("quai", "alice", ["bob", "charles"],
            "Deux lots réclament la même nef le 20", "Alice part le 20, Bob le 21",
            ["etat/nefs.json#nef-1"], "lot-1")

    def test_sessions_distinctes_stables_par_personnage_et_monde(self):
        with mock.patch.object(mj, "ETAT", str(self.monde / "etat")):
            a = mj.identifiant_de_session(mj_pnjpj.proprietaire("alice"))
            self.assertEqual(a, mj.identifiant_de_session(mj_pnjpj.proprietaire("alice")))
            self.assertNotEqual(a, mj.identifiant_de_session(mj_pnjpj.proprietaire("bob")))
        with mock.patch.object(mj, "ETAT", str(self.monde / "autre" / "etat")):
            self.assertNotEqual(a, mj.identifiant_de_session(mj_pnjpj.proprietaire("alice")))

    def test_deux_mj_ne_modifient_pas_le_monde_en_meme_temps(self):
        actifs = 0
        maximum = 0
        garde = threading.Lock()
        erreurs = []

        def appliquer(*args, **kw):
            nonlocal actifs, maximum
            with garde:
                actifs += 1
                maximum = max(maximum, actifs)
            time.sleep(.1)
            with garde:
                actifs -= 1
            return "appliqué"

        def jouer(qui):
            try:
                mj.appeler_mj(qui, "lot", "PNJPJ")
            except Exception as exc:
                erreurs.append(exc)

        with mock.patch.object(mj, "ETAT", str(self.monde / "etat")), \
                mock.patch.object(mj, "_appeler_mj", side_effect=appliquer):
            threads = [threading.Thread(target=jouer, args=(qui,)) for qui in ("alice", "bob")]
            for t in threads:
                t.start()
            for t in threads:
                t.join(timeout=5)
            self.assertFalse(any(t.is_alive() for t in threads))
        self.assertFalse(erreurs)
        self.assertEqual(1, maximum)

    def test_un_mj_ne_signe_pas_au_nom_d_un_pair(self):
        from agents.mj_conflits_cli import main
        with mock.patch.dict(os.environ, {"LE_CONSEIL_MJ_PERSONNAGE": "alice",
                                          "LE_CONSEIL_QUI": "mj", "LE_CONSEIL_MJ": "mj"}), \
                mock.patch("sys.stderr"), self.assertRaises(SystemExit) as exc:
            main(["accepter", "--qui", "bob", "--conflit", "quai", "--revision", "1"])
        self.assertEqual(2, exc.exception.code)

    def test_meme_scene_ne_fusionne_pas_les_sessions_mj(self):
        from scenes_partagees import Scenes
        from agents import battement_mj
        with mock.patch.object(mj, "ETAT", str(self.monde / "etat")), \
                mock.patch.object(Scenes, "__init__", return_value=None), \
                mock.patch.object(Scenes, "active", new_callable=mock.PropertyMock, return_value=False), \
                mock.patch.object(mj.chambre, "ouvrir", return_value=str(self.monde)), \
                mock.patch.object(mj, "_manuel", return_value="manuel"), \
                mock.patch.object(mj, "_message", return_value="lot"), \
                mock.patch.object(mj, "_retours_parloir_non_lus", return_value=([], 0)), \
                mock.patch.object(mj, "_marquer_retours_parloir_lus"), \
                mock.patch("agents.mj_generation.compter_tour"), \
                mock.patch.object(mj, "_types_flux_depuis", return_value=[]), \
                mock.patch.object(runtime, "_entree_session", return_value={}), \
                mock.patch.object(runtime, "appeler", return_value={"result": "position prise"}) as appel, \
                mock.patch("agents.guichet_mj.mode_mj", return_value="cli"), \
                mock.patch.object(battement_mj, "Battement") as battement:
            mj._appeler_mj("alice", "conflit", "COORDINATION")
            mj._appeler_mj("bob", "conflit", "COORDINATION")
        a, b = appel.call_args_list
        self.assertNotEqual(a.kwargs["session_id"], b.kwargs["session_id"])
        self.assertNotEqual(a.kwargs["cwd"], b.kwargs["cwd"])
        self.assertEqual("alice", a.kwargs["env"]["LE_CONSEIL_MJ_PERSONNAGE"])
        self.assertEqual("bob", b.kwargs["env"]["LE_CONSEIL_MJ_PERSONNAGE"])
        battement.assert_not_called()

    def test_ouverture_reveille_seulement_les_pairs_du_monde(self):
        with mock.patch.object(mj_pnjpj, "reveiller") as reveiller:
            d = self.ouvrir()
        self.assertEqual("ouvert", d["etat"])
        self.assertEqual(["bob", "charles"], [c.args[1] for c in reveiller.call_args_list])
        self.assertTrue(all(c.args[0] == str(self.monde) for c in reveiller.call_args_list))
        self.assertTrue(self.registre().chemin("quai").exists())

    def test_accord_unanime_puis_un_seul_ecrivain_et_notification_du_resultat(self):
        with mock.patch.object(mj_pnjpj, "reveiller") as reveiller:
            self.ouvrir()
            r = self.registre()
            self.assertEqual("ouvert", r.accepter("quai", "bob", 1)["etat"])
            with self.assertRaises(ValueError):
                r.prendre("quai", "alice", 1)
            reveiller.reset_mock()
            self.assertEqual("accord", r.accepter("quai", "charles", 1)["etat"])
            self.assertEqual("alice", reveiller.call_args.args[1])
            with self.assertRaises(ValueError):
                r.prendre("quai", "bob", 1)
            self.assertEqual("application", r.prendre("quai", "alice", 1)["etat"])
            with self.assertRaises(ValueError):
                r.prendre("quai", "alice", 1)
            reveiller.reset_mock()
            self.assertEqual("resolu", r.terminer("quai", "alice", 1, ["acte-1"])["etat"])
            self.assertEqual(2, reveiller.call_count)
            reveiller.reset_mock()
            r.terminer("quai", "alice", 1, ["acte-1"])
            reveiller.assert_not_called()

    def test_contre_proposition_invalide_les_anciens_accords(self):
        with mock.patch.object(mj_pnjpj, "reveiller"):
            self.ouvrir()
            r = self.registre()
            r.accepter("quai", "bob", 1)
            d = r.proposer("quai", "charles", 1, "Bob prend une autre nef", ["nef-2"])
            self.assertEqual(["charles"], d["accords"])
            self.assertEqual(2, d["revision"])
            with self.assertRaises(ValueError):
                r.accepter("quai", "bob", 1)
            with self.assertRaises(ValueError):
                r.accepter("quai", "intrus", 2)
            r.accepter("quai", "bob", 2)
            self.assertEqual("accord", r.accepter("quai", "alice", 2)["etat"])

    def test_echec_du_reveil_conserve_le_conflit_et_permet_la_reprise(self):
        with mock.patch.object(mj_pnjpj, "reveiller", side_effect=OSError("indisponible")):
            with self.assertRaises(RuntimeError):
                self.ouvrir()
        self.assertEqual("ouvert", self.registre().lire("quai")["etat"])
        with mock.patch.object(mj_pnjpj, "reveiller") as reveiller:
            self.ouvrir()
        self.assertEqual(2, reveiller.call_count)

    def test_une_reponse_sans_accord_ne_consomme_pas_le_reveil(self):
        with mock.patch.object(mj_pnjpj.detache, "lancer_hors_arbre", return_value=123):
            self.ouvrir()
        demandes = list((mj_pnjpj.dossier(self.monde) / "reveils").glob("*.json"))
        path = next(p for p in demandes if mj_pnjpj.lire(p)["personnage"] == "bob")
        with mock.patch.object(mj, "appeler_mj", return_value="Je vais regarder."):
            with self.assertRaisesRegex(RuntimeError, "ni accepté ni proposé"):
                mj_pnjpj.traiter(path)
        self.assertEqual("attente", mj_pnjpj.lire(path)["etat"])

    def test_reveil_durable_de_lot_et_dedoublonnage_apres_application(self):
        with mock.patch.object(mj_pnjpj.detache, "lancer_hors_arbre", return_value=123) as lancer:
            lot = mj_pnjpj.livrer_lot(self.monde, "alice", "1. Je mobilise cent hommes.", "sid", "ref-1")
        path = mj_pnjpj.dossier(self.monde) / "reveils" / (lot["id"] + ".json")
        charge = mj_pnjpj.lire(path)
        self.assertEqual("PNJPJ", charge["verbe"])
        self.assertEqual(str(self.monde), charge["environnement"]["CONSEIL_RACINE"])
        self.assertEqual(str(path), lancer.call_args.args[0][2])
        with mock.patch.object(mj, "appeler_mj", return_value="effets appliqués") as appel:
            mj_pnjpj.traiter(path)
            mj_pnjpj.traiter(path)
            appel.assert_called_once_with("alice", charge["mot"], "PNJPJ")
        with mock.patch.object(mj_pnjpj.detache, "lancer_hors_arbre") as lancer:
            rejoue = mj_pnjpj.livrer_lot(self.monde, "alice", "1. Je mobilise cent hommes.", "sid", "ref-1")
        self.assertEqual("fait", rejoue["etat"])
        lancer.assert_not_called()

    def test_echec_application_garde_la_demande_et_reutilise_le_meme_mj(self):
        with mock.patch.object(mj_pnjpj.detache, "lancer_hors_arbre", return_value=123):
            d = mj_pnjpj.reveiller(self.monde, "bob", "evenement", "mot")
        path = mj_pnjpj.dossier(self.monde) / "reveils" / (d["id"] + ".json")
        with mock.patch.object(mj, "appeler_mj", side_effect=RuntimeError("interrompu")):
            with self.assertRaises(RuntimeError):
                mj_pnjpj.traiter(path)
        self.assertEqual("attente", mj_pnjpj.lire(path)["etat"])
        with mock.patch.object(mj, "appeler_mj", return_value="repris") as appel:
            mj_pnjpj.traiter(path)
        self.assertEqual("bob", appel.call_args.args[0])

    def test_identifiants_ne_sortent_pas_du_dossier(self):
        for ident in ("../bob", "bob/alice", "..", ""):
            with self.subTest(ident=ident), self.assertRaises(ValueError):
                self.registre().chemin(ident)

    def test_reveils_reels_entre_deux_processus_mj_jusqu_au_reglement(self):
        # Seul le fournisseur LLM est remplacé. Les workers, fichiers, verrous,
        # réveils de pairs et transitions du conflit sont ceux du moteur.
        bootstrap = Path(self.tmp.name) / "fournisseur_fixture.py"
        bootstrap.write_text('''
import json, os, sys, subprocess
from pathlib import Path
charge = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
os.environ.update(charge["environnement"])
sys.path.insert(0, SCRIPTS)
from agents.expose import runtime, mj_pnjpj, mj_conflits
from agents import mj, guichet_mj, detache, mj_pnjpj_worker
monde = Path(charge["monde"])
runtime.DOSSIER_RUNTIME = str(monde / "r")
runtime.ACTIVITES = str(monde / ".agents-runtime" / "active-fixture")
runtime._entree_session = lambda sid: {}
guichet_mj.mode_mj = lambda: None
mj._manuel = lambda **kw: "Manuel du MJ de test"
mj._message = lambda de, mot, verbe, **kw: mot
mj.date_du_monde = lambda: (129, 3, 1)
def chambre(qui):
    p = monde / "chambres" / qui
    p.mkdir(parents=True, exist_ok=True)
    return str(p)
mj.chambre.ouvrir = chambre
processes = []
def lancer(argv, cwd, log, env):
    with open(log, "ab") as f:
        p = subprocess.Popen([sys.executable, __file__, argv[2], log], cwd=cwd,
            env=env, stdout=f, stderr=subprocess.STDOUT)
    processes.append(p)
    return p.pid
detache.lancer_hors_arbre = lancer
def fournisseur(**kw):
    qui = kw["env"]["LE_CONSEIL_MJ_PERSONNAGE"]
    (monde / (qui + ".session")).write_text(kw["session_id"])
    r = mj_conflits.Conflits(monde)
    d = r.lire("nef")
    if d["etat"] == "ouvert":
        r.accepter("nef", qui, d["revision"])
    elif d["etat"] == "accord":
        r.prendre("nef", qui, d["revision"])
        effet = monde / "effet.json"
        n = json.loads(effet.read_text()) if effet.exists() else 0
        effet.write_text(json.dumps(n + 1))
        r.terminer("nef", qui, d["revision"], ["effet.json"])
    return {"result": "position inscrite", "provider": "fixture"}
runtime.appeler = fournisseur
mj_pnjpj_worker.main()
for p in processes:
    p.wait(timeout=15)
'''.replace("SCRIPTS", repr(str(Path(__file__).resolve().parents[1]))), encoding="utf-8")

        processes = []
        def lancer(argv, cwd, log, env):
            with open(log, "ab") as f:
                p = subprocess.Popen([sys.executable, str(bootstrap), argv[2], log],
                                     cwd=cwd, env=env, stdout=f, stderr=subprocess.STDOUT)
            processes.append(p)
            return p.pid

        with mock.patch.object(mj_pnjpj.detache, "lancer_hors_arbre", side_effect=lancer):
            r = self.registre()
            r.ouvrir("nef", "alice", ["bob"], "Même nef", "Deux départs successifs",
                      ["registre-nefs"], "ref-1")
        limite = time.monotonic() + 20
        while time.monotonic() < limite:
            demandes = list((mj_pnjpj.dossier(self.monde) / "reveils").glob("*.json"))
            if (r.lire("nef")["etat"] == "resolu" and len(demandes) == 3
                    and all(mj_pnjpj.lire(p)["etat"] == "fait" for p in demandes)):
                break
            time.sleep(.05)
        logs = "\n".join(p.read_text(encoding="utf-8") for p in
                         (mj_pnjpj.dossier(self.monde) / "reveils").glob("*.log"))
        for p in processes:
            p.wait(timeout=15)
        self.assertEqual("resolu", r.lire("nef")["etat"], logs)
        self.assertTrue(all(mj_pnjpj.lire(p)["etat"] == "fait" for p in demandes), logs)
        self.assertEqual(1, json.loads((self.monde / "effet.json").read_text()))
        self.assertNotEqual((self.monde / "alice.session").read_text(),
                            (self.monde / "bob.session").read_text())


if __name__ == "__main__":
    unittest.main()
