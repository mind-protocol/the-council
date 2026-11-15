"""Continuite des pilotes, sur conversations et dossiers jetables uniquement."""
import json
import os
import sys
import tempfile
import unittest
import uuid
from unittest import mock

SCRIPTS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if SCRIPTS not in sys.path:
    sys.path.insert(0, SCRIPTS)

import joueur_pnj as joueur
import agents.expose
from agents import runtime

ACTION = {"mode": "agir", "texte": "Je poursuis mon projet.", "pourquoi": "But", "a_qui": ""}


def sortie(texte=None, code=0):
    texte = texte if texte is not None else json.dumps({"structured_output": ACTION})
    return mock.Mock(returncode=code, stdout=texte.encode("utf-8"), stderr=b"")


class SessionJoueurTests(unittest.TestCase):
    def test_dire_reste_accepte_avec_son_destinataire(self):
        action = dict(ACTION, mode="dire", a_qui="bob")
        self.assertEqual(action, joueur.valider(action))
        self.assertIn("dire", joueur.SCHEMA["properties"]["mode"]["enum"])

    def test_lot_strategique_conditionnel_transmis_sans_decoupage(self):
        texte = "\n".join([
            "1. Si le port est libre, je fais partir les nefs ; sinon je les garde.",
            "2. Je délègue le ravitaillement à Alice.",
            "3. Je mobilise cent hommes pour demain.",
            "4. Je fais enquêter sur la route du nord.",
            "5. Je propose une trêve à Bob jusqu'au 20.",
        ])
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(runtime, "appeler", return_value={
                    "result": json.dumps(dict(ACTION, texte=texte)),
                    "provider": "codex", "model": "test"}) as appel:
            action, _ = joueur.appeler_moteur("alice", "tete", "tour", cwd=dossier)
        self.assertEqual(texte, action["texte"])
        self.assertEqual("agir", action["mode"])
        self.assertIn("conditionnels permis", appel.call_args.args[2])

    def test_identite_stable_isolee_par_monde_personnage_et_depot(self):
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(joueur.tempfile, "gettempdir", return_value=dossier):
            base = os.path.join(dossier, "monde-a")
            sid, cwd = joueur.contexte_session(base, "alice")
            self.assertEqual((sid, cwd), joueur.contexte_session(base, "alice"))
            self.assertNotEqual(sid, joueur.contexte_session(base, "bob")[0])
            self.assertNotEqual(sid, joueur.contexte_session(base + "-b", "alice")[0])
            self.assertNotEqual(sid, joueur.contexte_session(base + "-autre-depot", "alice")[0])
            explicite = str(uuid.uuid4())
            self.assertEqual(explicite, joueur.contexte_session(base, "alice", explicite)[0])
            with self.assertRaises(ValueError):
                joueur.contexte_session(base, "alice", "../hors-dossier")

    def test_claude_cree_puis_reprend_apres_reconstruction_du_contexte(self):
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(joueur.tempfile, "gettempdir", return_value=dossier), \
                mock.patch.object(joueur.subprocess, "run", return_value=sortie()) as run:
            for tour in range(2):
                sid, cwd = joueur.contexte_session(dossier, "alice")
                joueur.appeler_claude("tete", "tour %d" % tour, "sonnet", session_id=sid, cwd=cwd)
            premier, second = run.call_args_list
            self.assertEqual(premier.args[0][-2:], ["--session-id", sid])
            self.assertEqual(second.args[0][-2:], ["--resume", sid])
            self.assertNotIn("--no-session-persistence", premier.args[0])
            self.assertEqual(premier.kwargs["cwd"], second.kwargs["cwd"])

    def test_claude_retrouve_session_meme_sans_marqueur_local(self):
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(joueur.subprocess, "run", side_effect=[
                    sortie("Session ID already in use", 1), sortie()]) as run:
            joueur.appeler_claude("tete", "tour", "sonnet", session_id="sid", cwd=dossier)
            self.assertEqual(run.call_args_list[1].args[0][-2:], ["--resume", "sid"])

    def test_session_connue_introuvable_ne_repart_pas_de_zero(self):
        with tempfile.TemporaryDirectory() as dossier:
            with open(os.path.join(dossier, ".claude-session"), "w") as f:
                f.write("sid")
            with mock.patch.object(joueur.subprocess, "run", return_value=sortie("No conversation found", 1)) as run:
                with self.assertRaisesRegex(RuntimeError, "aucune recreation"):
                    joueur.appeler_claude("tete", "tour", "sonnet", session_id="sid", cwd=dossier)
                self.assertEqual(run.call_count, 1)
                self.assertIn("--resume", run.call_args.args[0])

    def test_claude_ne_rejoue_pas_sur_erreur_du_fournisseur(self):
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(joueur.subprocess, "run", return_value=sortie("quota", 1)) as run:
            with self.assertRaises(RuntimeError):
                joueur.appeler_claude("tete", "tour", "sonnet", session_id="sid", cwd=dossier)
            self.assertEqual(run.call_count, 1)

    def test_moteur_reutilise_identifiant_et_dossier_sans_forcer_session_neuve(self):
        with tempfile.TemporaryDirectory() as dossier, \
                mock.patch.object(joueur.tempfile, "gettempdir", return_value=dossier), \
                mock.patch.object(runtime, "appeler", return_value={
                    "result": json.dumps(ACTION), "provider": "codex", "model": "test"}) as appel:
            for tour in range(2):
                sid, cwd = joueur.contexte_session(dossier, "alice")
                joueur.appeler_moteur("alice", "tete", "tour %d" % tour,
                                     session_id=sid, cwd=cwd)
            for call in appel.call_args_list:
                self.assertEqual(call.args[3], sid)
                self.assertEqual(call.kwargs["cwd"], cwd)
                self.assertIsNone(call.kwargs["reprendre"])


if __name__ == "__main__":
    unittest.main()
