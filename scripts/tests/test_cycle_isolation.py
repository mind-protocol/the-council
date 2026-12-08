"""Un appel Claude de cycle part sans serveurs MCP ni skills ; les autres appels ne changent pas."""
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

ICI = Path(__file__).resolve().parent
sys.path[:0] = [str(ICI.parent), str(ICI.parent / "noyau")]

from agents import cycle_mesures, runtime  # noqa: E402

DRAPEAUX = ["--strict-mcp-config", "--disable-slash-commands"]


def commande():
    return runtime._commande_claude("sys.md", "haiku", None, [], None, None, "sid", False, False)


class IsolationDesCycles(unittest.TestCase):
    def test_modele_claude_pose_l_isolation(self):
        self.assertEqual(cycle_mesures.env_modele("haiku").get("LE_CONSEIL_CLAUDE_ISOLE"), "1")

    def test_codex_et_moteur_ne_la_posent_pas(self):
        self.assertNotIn("LE_CONSEIL_CLAUDE_ISOLE", cycle_mesures.env_modele("gpt-5.6-sol"))
        self.assertEqual(cycle_mesures.env_modele(None), {})

    def test_commande_isolee_seulement_sur_drapeau(self):
        with mock.patch.dict(os.environ, {"LE_CONSEIL_CLAUDE_ISOLE": "1"}):
            self.assertEqual(commande()[2:4], DRAPEAUX)
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("LE_CONSEIL_CLAUDE_ISOLE", None)
            self.assertFalse(set(DRAPEAUX) & set(commande()))

    def test_generation_change_la_session_du_pilote(self):
        import joueur_pnj
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("LE_CONSEIL_PILOTE_GENERATION", None)
            ancienne, _ = joueur_pnj.contexte_session("/monde", "matteo")
            os.environ["LE_CONSEIL_PILOTE_GENERATION"] = ":g1"
            neuve, _ = joueur_pnj.contexte_session("/monde", "matteo")
            self.assertNotEqual(ancienne, neuve)
            self.assertEqual(neuve, joueur_pnj.contexte_session("/monde", "matteo")[0])

    def test_env_temporaire_restaure(self):
        os.environ.pop("LE_CONSEIL_CLAUDE_ISOLE", None)
        with cycle_mesures.env_temporaire("haiku"):
            self.assertEqual(os.environ.get("LE_CONSEIL_CLAUDE_ISOLE"), "1")
        self.assertNotIn("LE_CONSEIL_CLAUDE_ISOLE", os.environ)


if __name__ == "__main__":
    unittest.main()
