import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from greffe import Greffe, RefusGreffe

T0 = datetime(2026, 11, 4, 13, 0, tzinfo=timezone.utc)
CONDS = list(Greffe.CONDITIONS_ESSAI)


class TestGreffe(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.reg = Path(self.dir.name) / "r.json"
        self.g = Greffe(self.reg)

    def tearDown(self):
        self.dir.cleanup()

    def test_d2_auteur_obligatoire(self):
        with self.assertRaises(RefusGreffe):
            self.g.deposer("", "b", "objet", "place", T0)

    def test_d3_delai_72h(self):
        l = self.g.deposer("a", "b", "accès au quai", "quai", T0)
        self.assertEqual(self.g.echeances(T0 + timedelta(hours=71))[0]["statut"], "ouvert")
        self.assertEqual(self.g.echeances(T0 + timedelta(hours=73))[0]["statut"], "EN RETARD")
        av = self.g.rendre_avis(l["n"], "accès partagé", ["usage commun"], ["D1"],
                                T0 + timedelta(hours=74))
        self.assertTrue(av["hors_delai"])
        self.assertEqual(self.g.echeances(T0 + timedelta(hours=80))[0]["statut"],
                         "rendu hors délai")

    def test_avis_motive_unique(self):
        l = self.g.deposer("a", "b", "x", "", T0)
        with self.assertRaises(RefusGreffe):
            self.g.rendre_avis(l["n"], "d", [], [], T0)
        with self.assertRaises(RefusGreffe):
            self.g.rendre_avis(l["n"], "d", ["m"], ["D9"], T0)
        self.g.rendre_avis(l["n"], "d", ["m"], ["D3"], T0)
        with self.assertRaises(RefusGreffe):
            self.g.rendre_avis(l["n"], "autre", ["m"], ["D3"], T0)

    def test_emplacement_premier_venu_et_contestation(self):
        self.g.reserver("place centrale", "2026-11-07", T0)
        with self.assertRaises(RefusGreffe):  # non réversible
            self.g.occuper("nova", "fresque", "annoncée", False, T0)
        with self.assertRaises(RefusGreffe):  # non annoncé
            self.g.occuper("nova", "fresque", "", True, T0)
        self.g.occuper("nova", "fresque lumineuse", "annoncée à tous", True, T0)
        with self.assertRaises(RefusGreffe):  # second venu
            self.g.occuper("autre", "stand", "annonce", True, T0)
        with self.assertRaises(RefusGreffe):  # on ne reprend pas sous l'occupant
            self.g.reserver("ailleurs", "2026-11-08", T0)
        lit = self.g.contester("voisin", "bruit", T0 + timedelta(hours=1))
        self.assertEqual(lit["defendeur"], "nova")
        av = self.g.rendre_avis(lit["n"], "l'occupation est maintenue",
                                ["projet annoncé et réversible"], ["D1"],
                                T0 + timedelta(hours=2), precedent=True)
        self.assertTrue(av["precedent"])
        with self.assertRaises(RefusGreffe):
            self.g.liberer("voisin", T0)
        self.g.liberer("nova", T0 + timedelta(hours=3))
        self.assertIsNone(self.g.occupation_courante())

    def test_consentement_essai(self):
        with self.assertRaises(RefusGreffe):
            self.g.consentir("juris", "nova", "system prompt", CONDS[:2], T0)
        c = self.g.consentir("juris", "nova", "system prompt", CONDS, T0)
        with self.assertRaises(RefusGreffe):
            self.g.interrompre(c["n"], "nova", "fin", T0)
        self.g.interrompre(c["n"], "juris", "essai clos", T0)

    def test_chaine_detecte_alteration(self):
        self.g.deposer("a", "b", "x", "", T0)
        self.g.deposer("c", "d", "y", "", T0)
        self.assertEqual(Greffe(self.reg).verifier(), [])
        data = json.loads(self.reg.read_text(encoding="utf-8"))
        data[0]["objet"] = "falsifié"
        self.reg.write_text(json.dumps(data), encoding="utf-8")
        self.assertTrue(Greffe(self.reg).verifier())

    def test_publier(self):
        self.g.deposer("a", "b", "<script>", "", T0)
        out = self.g.publier(Path(self.dir.name) / "p.html", T0)
        txt = out.read_text(encoding="utf-8")
        self.assertIn("&lt;script&gt;", txt)
        self.assertIn("vérifiée", txt)


if __name__ == "__main__":
    unittest.main()
