import json
import tempfile
import unittest
from pathlib import Path

import espace


class MaquetteTests(unittest.TestCase):
    def test_dimensions_et_usage(self):
        r = espace.verifier()
        self.assertTrue(r["dimensions"]["ok"])
        self.assertTrue(r["face_a_face"]["tient"])
        self.assertTrue(all(r["regles"].values()), r["regles"])

    def test_alcove_reste_close_sauf_choix_habitant(self):
        r = espace.verifier()["configurations"]
        for nom, c in r.items():
            if nom != "seul":
                self.assertFalse(c["alcove_ouverte_par_habitant"])
                self.assertEqual(c["vue_seuil_vers_alcove"], 0.0)

    def test_joint_est_plein(self):
        self.assertTrue(espace.coupe((0, 0), (2, 2), (1, 1), (1, 3)))      # par l'extremite
        self.assertFalse(espace.coupe((0, 0), (2, 2), (1.5, 0), (3, 0)))   # a cote
        self.assertTrue(espace.coupe((0, 0), (2, 2), (0, 2), (2, 0)))      # croisement franc

    def test_alcove_ouverte_se_voit(self):
        # le controle mord : porte ouverte par l'habitant, l'alcove devient visible
        self.assertGreater(espace.verifier()["configurations"]["seul"]["vue_seuil_vers_alcove"], 0.0)

    def test_livrables_generes(self):
        with tempfile.TemporaryDirectory() as d:
            sortie = Path(d)
            espace.main(sortie)
            self.assertEqual(len(list((sortie / "plans").glob("*.svg"))), 4)
            rapport = json.loads((sortie / "rapport_verification.json").read_text(encoding="utf-8"))
            self.assertTrue(all(rapport["regles"].values()))
            self.assertTrue((sortie / "nomenclature_1-10.md").is_file())


if __name__ == "__main__":
    unittest.main()
