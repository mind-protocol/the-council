"""Tests du guichet. Données de TEST fictives, jamais versées au registre réel."""
import os
import tempfile
import unittest

import guichet as g

TOUS = list(g.CRITERES)


class TestGuichet(unittest.TestCase):
    def setUp(self):
        self.d = g.vide()
        g.ajouter_lieu(self.d, "L1", "Lieu test A", "propre", surprise=2)
        g.ajouter_lieu(self.d, "L2", "Lieu test B", "poussiéreux", surprise=5)
        self.dep = g.deposer(self.d, "collectif-test", "atelier", "habitants", "1 soir",
                             "2026-11-04T10:00:00")

    def test_depot_incomplet_refuse(self):
        with self.assertRaises(g.Refus):
            g.deposer(self.d, "x", "quoi", "", "1 j")

    def test_reponse_dans_et_hors_delai(self):
        r = g.repondre(self.d, "D-001", "piste", "voir L1", quand="2026-11-04T20:00:00")
        self.assertTrue(r["reponse"]["dans_les_24h"])
        self.assertEqual(r["reponse"]["delai_h"], 10.0)
        d2 = g.deposer(self.d, "y", "q", "p", "2 j", "2026-11-04T10:00:00")
        r2 = g.repondre(self.d, d2["id"], "refus", "lieu indisponible", quand="2026-11-05T12:00:00")
        self.assertFalse(r2["reponse"]["dans_les_24h"])

    def test_refus_sans_motif_interdit(self):
        with self.assertRaises(g.Refus):
            g.repondre(self.d, "D-001", "refus", "  ")

    def test_double_reponse_interdite(self):
        g.repondre(self.d, "D-001", "piste", "m", quand="2026-11-04T11:00:00")
        with self.assertRaises(g.Refus):
            g.repondre(self.d, "D-001", "piste", "m2", quand="2026-11-04T12:00:00")

    def test_pret_hors_criteres_refuse(self):
        with self.assertRaises(g.Refus):
            g.preter(self.d, "D-001", "L1", "2026-11-06T18:00", "2026-11-07T10:00",
                     "propre", ["temporaire", "public"])

    def test_chevauchement_renvoye_a_juris(self):
        g.preter(self.d, "D-001", "L1", "2026-11-06T18:00", "2026-11-07T10:00", "propre", TOUS)
        with self.assertRaises(g.Refus) as cm:
            g.preter(self.d, "D-001", "L1", "2026-11-07T08:00", "2026-11-08T10:00", "propre", TOUS)
        self.assertIn("JURIS", str(cm.exception))

    def test_cycle_complet_et_rapport(self):
        g.repondre(self.d, "D-001", "lieu", "convient", lieu="L1", quand="2026-11-04T16:00:00")
        p = g.preter(self.d, "D-001", "L1", "2026-11-06T18:00", "2026-11-07T10:00", "propre", TOUS)
        o = g.ouverture(self.d, p["id"], "19h-23h", 40, "responsable-test")
        g.frequentation(self.d, o["id"], 52)
        self.assertTrue(self.d["ouvertures"][0]["depassement"])
        g.rendre(self.d, p["id"], "propre, une chaise cassée", "2026-11-07T10:00:00")
        g.demande_nova(self.d, p["id"], "rester un mois", "effet", "risques", "avis")
        g.juris(self.d, p["id"], "chaise cassée")
        c = g.chiffres(self.d, "2026-11-07T20:00:00")
        self.assertEqual((c["depots_recus"], c["prets_clos"], c["frequentation_totale"],
                          c["conflits_juris"], c["dossiers_nova"], c["delai_moyen_h"]),
                         (1, 1, 52, 1, 1, 6.0))
        txt = g.rapport(self.d, "2026-11-07T20:00:00")
        self.assertIn("Dépôts reçus : 1", txt)
        self.assertIn("non rédigée par l'outil", txt)
        html = g.publier(self.d)
        self.assertIn("chaise cassée", html)

    def test_lieu_le_plus_surprenant_libre(self):
        self.assertEqual(g.lieu_le_plus_surprenant(self.d)["id"], "L2")
        g.preter(self.d, "D-001", "L2", "2026-11-06T18:00", "2026-11-07T10:00", "ok", TOUS)
        self.assertEqual(g.lieu_le_plus_surprenant(self.d)["id"], "L1")

    def test_retards(self):
        r = g.retards(self.d, "2026-11-05T11:00:00")
        self.assertTrue(r[0]["en_retard"])

    def test_echappement_html(self):
        g.deposer(self.d, "<script>", "q", "p", "d")
        d = self.d
        g.preter(d, "D-002", "L1", "2026-11-06T18:00", "2026-11-07T10:00", "<b>x</b>", TOUS)
        self.assertNotIn("<script>", g.publier(d))

    def test_cli_persistance(self):
        with tempfile.TemporaryDirectory() as t:
            reg = os.path.join(t, "r.json")
            self.assertEqual(g.main(["--registre", reg, "lieu", "--id", "X", "--nom", "n"]), 0)
            self.assertEqual(g.main(["--registre", reg, "lieu", "--id", "X", "--nom", "n"]), 2)
            self.assertEqual(len(g.charger(reg)["lieux"]), 1)


if __name__ == "__main__":
    unittest.main()
