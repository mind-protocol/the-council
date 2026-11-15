"""Vérifications du patron. Lancer : python test_patron.py"""
import math
import unittest
import xml.etree.ElementTree as ET

import patron as p


class TestPatron(unittest.TestCase):
    def test_cas_de_base_sans_probleme(self):
        plan = p.construire(p.Mesures(120, 80, 30))
        self.assertEqual(p.controler(plan), [])
        self.assertEqual(plan.feuille, (181.0, 141.0))

    def test_interieur_conserve_avec_epaisseur(self):
        plan = p.construire(p.Mesures(100, 60, 20, epaisseur=1.5))
        self.assertEqual(plan.fond, (103.0, 63.0))
        self.assertEqual(p.controler(plan), [])

    def test_surface_calculee_a_la_main(self):
        # fond 101×61, parois 2×101×20 + 2×61×20, 4 trapèzes (20+16)/2×12
        plan = p.construire(p.Mesures(100, 60, 20))
        attendu = 101 * 61 + 2 * 101 * 20 + 2 * 61 * 20 + 4 * 18 * 12
        self.assertTrue(math.isclose(plan.surface_mm2, attendu))

    def test_languettes_trop_larges_signalees(self):
        plan = p.construire(p.Mesures(100, 20, 30, languette=14))
        self.assertTrue(any("chevaucheraient" in x for x in p.controler(plan)))

    def test_mesures_absurdes_refusees(self):
        with self.assertRaises(ValueError):
            p.construire(p.Mesures(2, 60, 20))
        with self.assertRaises(ValueError):
            p.construire(p.Mesures(100, 60, 10, languette=12))

    def test_a4(self):
        petit = p.construire(p.Mesures(120, 80, 30))     # 181×141
        self.assertEqual(p.tient_sur(petit), (True, True))
        couche = p.construire(p.Mesures(200, 100, 30))   # 261×161
        self.assertEqual(p.tient_sur(couche), (False, True))
        grand = p.construire(p.Mesures(250, 200, 40))
        self.assertEqual(p.tient_sur(grand), (False, False))

    def test_svg_bien_forme_et_a_l_echelle(self):
        plan = p.construire(p.Mesures(200, 100, 30, nom="a<b"))
        racine = ET.fromstring(p.svg(plan))   # paysage forcé
        self.assertEqual(racine.get("width"), "297.0mm")
        self.assertEqual(racine.get("viewBox"), "0 0 297.0 210.0")
        ns = "{http://www.w3.org/2000/svg}"
        self.assertEqual(len(racine.findall(f".//{ns}polygon")), 1)
        # 8 plis + 1 réglet de contrôle
        self.assertEqual(len(racine.findall(f".//{ns}line")), 9)
        # le patron tient dans la page, marges comprises
        pts = racine.find(f".//{ns}polygon").get("points").split()
        for c in pts:
            x, y = map(float, c.split(","))
            self.assertTrue(p.MARGE_IMPRIMANTE <= x <= 297 - p.MARGE_IMPRIMANTE)
            self.assertTrue(p.MARGE_IMPRIMANTE <= y <= 210 - p.MARGE_IMPRIMANTE)


class TestKitTroisHauteurs(unittest.TestCase):
    """Reconstitue les 3 tests du kit « Trois façons de tenir une chose »
    (le fichier d'origine a été écrasé par une écriture concurrente)."""

    def test_trois_hauteurs_valides(self):
        import composer_essai as c
        for _, h, _ in c.VARIANTES:
            plan = p.construire(p.Mesures(90, 60, h, languette=10))
            self.assertEqual(p.controler(plan), [], h)

    def test_production_ecrit_un_manifeste_et_trois_svg(self):
        import json
        import composer_essai as c
        m = c.produire()
        self.assertEqual(len(m["pieces"]), 3)
        lu = json.loads((c.SORTIE / "manifeste.json").read_text(encoding="utf-8"))
        for piece in lu["pieces"]:
            self.assertTrue((c.SORTIE / piece["fichier"]).exists())
            self.assertEqual(piece["problemes"], [])
            mm = piece["mesures_demandees"]
            self.assertAlmostEqual(piece["volume_interieur_ml"],
                                   mm["longueur"] * mm["largeur"] * mm["hauteur"] / 1000, 1)

    def test_svg_est_a_echelle_physique(self):
        import composer_essai as c
        c.produire()
        for f in c.SORTIE.glob("plateau-*.svg"):
            racine = ET.fromstring(f.read_text(encoding="utf-8"))
            self.assertTrue(racine.get("width").endswith("mm"))
            self.assertIn("50 mm", f.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
