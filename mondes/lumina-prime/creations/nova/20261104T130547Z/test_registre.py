"""Tests du registre. Lancer : python -m unittest test_registre -v"""
import copy
import unittest

import registre as r

REG = r.charger(r.DEFAUT)


class Tests(unittest.TestCase):
    def test_registre_reel_conforme(self):
        self.assertEqual(r.verifier(REG), [])

    def test_sans_livre_n_engage_pas(self):
        reg = copy.deepcopy(REG)
        reg["engagements"][0]["livre"] = ""
        self.assertTrue(any("n'engage pas" in f for f in r.verifier(reg)))

    def test_heures(self):
        self.assertEqual(r.minutes("J1"), 0)
        self.assertEqual(r.minutes("J3 23:59"), 2 * 1440 + 23 * 60 + 59)
        with self.assertRaises(ValueError):
            r.minutes("demain")

    def test_retard_apres_terme(self):
        lignes = {i: c for i, _, _, c in r.etat(REG, "J4 00:30")}
        self.assertIn("EN RETARD", lignes["70204"])
        self.assertIn("EN RETARD", lignes["10010-b"])
        self.assertEqual(lignes["10010"], "clos")

    def test_glissement_tardif_refuse(self):
        reg = copy.deepcopy(REG)
        e = next(e for e in reg["engagements"] if e["id"] == "70204")
        e["glissements"] = [{"le": "J4 01:00", "responsable": "JURIS", "nouvelle_echeance": "J5"}]
        self.assertTrue(any("avant" in f for f in r.verifier(reg)))

    def test_glissement_a_temps_repousse_le_terme(self):
        reg = copy.deepcopy(REG)
        e = next(e for e in reg["engagements"] if e["id"] == "70204")
        e["glissements"] = [{"le": "J3 20:00", "responsable": "JURIS", "nouvelle_echeance": "J4 18:00"}]
        self.assertEqual(r.verifier(reg), [])
        lignes = {i: c for i, _, _, c in r.etat(reg, "J4 00:30")}
        self.assertNotIn("RETARD", lignes["70204"])

    def test_nacre_les_trois_issues(self):
        e = copy.deepcopy(next(e for e in REG["engagements"] if e["id"] == "50307-nacre"))
        self.assertTrue(r.condition(e).startswith("EN ATTENTE"))
        e["conditions"][0]["remplie"] = True
        self.assertTrue(r.condition(e).startswith("EN ATTENTE"))
        e["conditions"][1]["remplie"] = False
        self.assertTrue(r.condition(e).startswith("SINON"))
        e["conditions"][1]["remplie"] = True
        self.assertTrue(r.condition(e).startswith("SI REMPLIES"))


if __name__ == "__main__":
    unittest.main()
