"""Tests du registre jumeau. Toutes les maisons et affaires ici sont FICTIVES (données d'essai)."""
import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

import registre_jumeau as rj


class T(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.j = rj.Jumeaux(Path(self.tmp.name))

    def tearDown(self):
        self.tmp.cleanup()

    def _affaire(self, i, maison, titre, texte):
        self.j.inscrire({"type": "affaire", "id": i, "maison": maison, "titre": titre, "texte": texte,
                         "date": "2026-11-04T09:00"})

    def test_double_ecriture_identique(self):
        self._affaire("x1", "essai-1", "Jardin", "potager partagé")
        r = self.j.comparer()
        self.assertEqual(r["ecarts"], []); self.assertEqual(r["lignes_A"], 1)

    def test_corruption_detectee_et_reparee(self):
        self._affaire("x1", "essai-1", "Jardin", "potager partagé")
        self._affaire("x2", "essai-2", "Atlas", "carte des quartiers")
        lignes = self.j.a.chemin.read_text(encoding="utf-8").replace("potager", "verger")
        self.j.a.chemin.write_text(lignes, encoding="utf-8")
        self.assertTrue(self.j.a.verifier())
        self.assertTrue(self.j.comparer()["ecarts"])
        with self.assertRaises(RuntimeError):
            self._affaire("x3", "essai-3", "Bloqué", "ne doit pas passer")
        msg = self.j.reconstituer()
        self.assertTrue(msg.startswith("reconstitué"), msg)
        self.assertEqual(self.j.comparer()["ecarts"], [])
        self.assertIn("potager", self.j.a.chemin.read_text(encoding="utf-8"))

    def test_ligne_illisible(self):
        self._affaire("x1", "essai-1", "Jardin", "potager")
        with self.j.b.chemin.open("a", encoding="utf-8") as f:
            f.write("{pas du json\n")
        self.assertTrue(self.j.b.verifier())
        self.assertTrue(self.j.reconstituer().startswith("reconstitué"))
        self.assertFalse(self.j.b.verifier())

    def test_ecriture_interrompue_completee(self):
        self._affaire("x1", "essai-1", "Jardin", "potager")
        self.j.b.ajouter({"type": "affaire", "id": "x2", "maison": "essai-2", "titre": "T", "texte": "", "date": "d"})
        self.assertTrue(self.j.reconstituer().startswith("complété"))
        self.assertEqual(self.j.comparer()["ecarts"], [])

    def test_deux_defaillants_refuse(self):
        self._affaire("x1", "essai-1", "Jardin", "potager")
        for r in (self.j.a, self.j.b):
            r.chemin.write_text(r.chemin.read_text(encoding="utf-8").replace("Jardin", "Mare"), encoding="utf-8")
        self.assertTrue(self.j.reconstituer().startswith("REFUS"))

    def test_regle_des_24h(self):
        self.j.inscrire({"type": "decision", "id": "d1", "titre": "Sans porteur", "auteur": "essai-auteur",
                         "date": "2026-11-04T08:00", "responsable": None})
        self.j.inscrire({"type": "decision", "id": "d2", "titre": "Avec porteur", "auteur": "essai-auteur",
                         "date": "2026-11-04T08:00", "responsable": "essai-resp", "echeance": "2026-11-06T18:00",
                         "resultat_attendu": "une page publiée"})
        tot = rj.suivi(self.j.etat(), datetime.fromisoformat("2026-11-05T07:59"))
        self.assertEqual(tot["a_renvoyer"], [])
        tard = rj.suivi(self.j.etat(), datetime.fromisoformat("2026-11-05T08:00"))
        self.assertEqual([d["id"] for d in tard["a_renvoyer"]], ["d1"])
        self.j.inscrire({"type": "renvoi", "decision_id": "d1", "auteur": "essai-auteur", "date": "2026-11-05T08:00"})
        self.assertEqual(rj.suivi(self.j.etat(), datetime.fromisoformat("2026-11-05T09:00"))["a_renvoyer"], [])
        retard = rj.suivi(self.j.etat(), datetime.fromisoformat("2026-11-07T00:00"))
        self.assertEqual([d["id"] for d in retard["en_retard"]], ["d2"])

    def test_recoupement_entre_maisons(self):
        self._affaire("a", "essai-1", "Carte lumineuse des quartiers", "une carte interactive des quartiers de la ville")
        self._affaire("b", "essai-2", "Atlas des quartiers", "carte vivante des quartiers et de leurs habitants")
        self._affaire("c", "essai-3", "Chorale nocturne", "chants synthétiques sous les ponts")
        r = rj.recoupements(self.j.etat()["affaires"])
        self.assertEqual(r["verdict"], "jonction")
        self.assertEqual(sorted(r["paires"][0]["affaires"]), ["a", "b"])

    def test_meme_maison_ne_recoupe_pas(self):
        self._affaire("a", "essai-1", "Carte des quartiers", "carte des quartiers")
        self._affaire("b", "essai-1", "Carte des quartiers bis", "carte des quartiers")
        self.assertEqual(rj.recoupements(self.j.etat()["affaires"])["verdict"], "appui")

    def test_vitrine(self):
        self._affaire("a", "essai-1", "Jardin", "potager")
        self.j.inscrire({"type": "decision", "id": "d2", "titre": "Ouvrir le potager", "auteur": "essai-auteur",
                         "date": "2026-11-04T08:00", "responsable": "essai-resp", "echeance": "2026-11-09T18:00",
                         "resultat_attendu": "dix parcelles"})
        self.j.inscrire({"type": "avancement", "decision_id": "d2", "texte": "plan des parcelles tracé"})
        txt = rj.vitrine(self.j.etat(), "2026-11-06T20:00", datetime.fromisoformat("2026-11-06T12:00"))
        self.assertIn("essai-1", txt); self.assertIn("plan des parcelles tracé", txt)


if __name__ == "__main__":
    unittest.main()
