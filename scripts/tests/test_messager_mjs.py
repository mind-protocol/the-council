"""messager_mjs : déposer chez les MJ attitrés sans réveil, injecter au réveil, retirer."""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path[:0] = [str(ICI.parent), str(ICI.parent / "noyau")]

from agents import messager_mjs, notes_exterieures  # noqa: E402


class MessagerMJs(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.monde = Path(self.tmp.name) / "monde-jetable"
        (self.monde / "etat").mkdir(parents=True)
        sieges = [{"personnage_id": p, "tags": ["pnjpj"], "jeton": "j-" + p}
                  for p in ("alvise", "bianca")] + [{"personnage_id": "humain", "jeton": "h"}]
        (self.monde / "etat" / "joueurs.json").write_text(
            json.dumps({"joueurs": sieges}), encoding="utf-8")
        self.sortie = []

    def tearDown(self):
        self.tmp.cleanup()

    def blocs(self, p):
        return notes_exterieures.blocs(str(self.monde / "chambres" / ("mj-" + p)), "mj-" + p)

    def test_depot_sans_reveil_puis_injection(self):
        mid, ids = messager_mjs.deposer(self.monde, "Scènes plus courtes.", ecrire=self.sortie.append)
        self.assertEqual(ids, ["alvise", "bianca"])  # le siège humain n'a pas de MJ attitré
        for p in ids:
            b = self.blocs(p)
            self.assertEqual(len(b), 1)
            self.assertIn("Message de la régie", b[0])
            self.assertIn("Scènes plus courtes.", b[0])
        self.assertFalse((self.monde / ".agents-runtime" / "mj-pnjpj" / "reveils").exists(),
                         "un dépôt ne doit réveiller aucun MJ")

    def test_cible_et_redepot_sans_doublon(self):
        mid, _ = messager_mjs.deposer(self.monde, "v1", qui=["bianca"], ecrire=self.sortie.append)
        messager_mjs.deposer(self.monde, "v2", qui=["bianca"], message_id=mid, ecrire=self.sortie.append)
        self.assertEqual(self.blocs("alvise"), [])
        b = self.blocs("bianca")
        self.assertEqual(len(b), 1)
        self.assertIn("v2", b[0])

    def test_retrait_cesse_injection_et_garde_trace(self):
        mid, _ = messager_mjs.deposer(self.monde, "temporaire", ecrire=self.sortie.append)
        self.assertEqual(messager_mjs.retirer(self.monde, mid, "fini", ecrire=self.sortie.append), 2)
        self.assertEqual(self.blocs("alvise"), [])
        self.assertTrue(messager_mjs.chemin(self.monde, "alvise", mid).exists())

    def test_a_sec_ne_depose_rien(self):
        messager_mjs.deposer(self.monde, "rien", a_sec=True, ecrire=self.sortie.append)
        self.assertFalse((self.monde / "chambres").exists())

    def test_refus(self):
        with self.assertRaises(ValueError):
            messager_mjs.deposer(self.monde, "   ", ecrire=self.sortie.append)
        with self.assertRaises(ValueError):
            messager_mjs.deposer(self.monde, "x", qui=["inconnu"], ecrire=self.sortie.append)


if __name__ == "__main__":
    unittest.main()
