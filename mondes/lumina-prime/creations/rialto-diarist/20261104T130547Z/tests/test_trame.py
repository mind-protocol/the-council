import tempfile
import unittest
from pathlib import Path

from trame import analyser, rendre_dot


class TrameTests(unittest.TestCase):
    def projet(self):
        return {
            "id": "alpha", "titre": "Alpha", "auteurs": ["a"],
            "construit": "Une chose", "besoins": [], "dependances": [],
            "etat": "en_cours", "preuves": []
        }

    def test_registre_minimal_valide(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = {"projets": [self.projet()]}
            rapport = analyser(data, Path(tmp))
            self.assertTrue(rapport["valide"])
            self.assertEqual(rapport["projets_sans_dependance"], ["alpha"])
            self.assertIn('"a:a" -> "p:alpha"', rendre_dot(data, rapport))

    def test_dependance_inconnue_est_diagnostiquee(self):
        with tempfile.TemporaryDirectory() as tmp:
            projet = self.projet()
            projet["dependances"] = ["absent"]
            rapport = analyser({"projets": [projet]}, Path(tmp))
            self.assertEqual(rapport["dependances_manquantes"], [{"projet": "alpha", "cible": "absent"}])

    def test_preuve_fichier_absente_invalide_le_registre(self):
        with tempfile.TemporaryDirectory() as tmp:
            projet = self.projet()
            projet["preuves"] = [{"type": "fichier", "chemin": "non.txt"}]
            rapport = analyser({"projets": [projet]}, Path(tmp))
            self.assertFalse(rapport["valide"])


if __name__ == "__main__":
    unittest.main()
