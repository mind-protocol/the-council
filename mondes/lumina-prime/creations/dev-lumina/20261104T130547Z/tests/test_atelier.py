import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from atelier import batiment, releve, appel  # noqa: E402


class TestSalle(unittest.TestCase):
    def setUp(self):
        self.s = batiment.Salle("s", 6, 4, (0, 0))

    def test_reconfiguration_valide(self):
        ok, _ = self.s.reconfigurer("a", "exposer", [{"type": "cimaise", "x": 1, "y": 1}], "j1")
        self.assertTrue(ok)
        self.assertEqual(self.s.occupant, "a")

    def test_refus_autre_occupant(self):
        self.s.reconfigurer("a", "creer", [], "j1")
        ok, _ = self.s.reconfigurer("b", "rater", [], "j1")
        self.assertFalse(ok)

    def test_chevauchement_debord_sortie(self):
        self.assertFalse(self.s.reconfigurer("a", "creer", [{"type": "etabli", "x": 1, "y": 1},
                                                           {"type": "banc", "x": 2, "y": 1}], "j")[0])
        self.assertFalse(self.s.reconfigurer("a", "creer", [{"type": "gradin", "x": 5, "y": 0}], "j")[0])
        self.assertFalse(self.s.reconfigurer("a", "creer", [{"type": "banc", "x": 0, "y": 0}], "j")[0])
        self.assertEqual(len(self.s.journal), 3)  # refus journalisés

    def test_rater_plus_visible_que_creer(self):
        a = batiment.Salle("a", 6, 4, (0, 0)); a.reconfigurer("x", "creer", [], "j")
        b = batiment.Salle("b", 6, 4, (0, 0)); b.reconfigurer("x", "rater", [], "j")
        self.assertGreater(b.attrait(), a.attrait())


class TestReleve(unittest.TestCase):
    g = {"p": [("x", 1)], "x": [("p", 1), ("parvis-radiant", 1)], "parvis-radiant": [("x", 1)]}

    def test_inconnu_sans_terrain(self):
        r = releve.relever(self.g, "p")
        self.assertIsNone(r["porte_phase1"])
        self.assertEqual(r["acces_minutes"]["parvis-radiant"], 2)

    def test_apte_et_inapte(self):
        ok = releve.relever(self.g, "p", {"emprise_m2": 400, "reseaux": ["energie", "donnees"], "libre": True})
        ko = releve.relever(self.g, "x", {"emprise_m2": 100, "reseaux": ["energie"], "libre": True})
        self.assertTrue(ok["porte_phase1"]); self.assertFalse(ko["porte_phase1"])
        cl = releve.classer(self.g, ["x", "p"], {"p": ok["terrain"], "x": ko["terrain"]})
        self.assertEqual(releve.retenir(cl)[0]["parcelle"], "p")


class TestAppel(unittest.TestCase):
    def test_surprise_et_un_par_auteur(self):
        props = [{"auteur": "a", "texte": "exposer peintures lumineuses"},
                 {"auteur": "b", "texte": "exposer peintures lumineuses anciennes"},
                 {"auteur": "c", "texte": "orchestre de drones qui rate volontairement"},
                 {"auteur": "c", "texte": "autre idée totalement différente bassin"}]
        r = appel.surprises(props, 3)
        self.assertEqual(r[0]["auteur"], "c")
        self.assertEqual(len({p["auteur"] for p in r}), len(r))

    def test_vide(self):
        self.assertEqual(appel.surprises([]), [])


if __name__ == "__main__":
    unittest.main()
