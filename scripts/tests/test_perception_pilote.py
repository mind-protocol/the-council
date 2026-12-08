"""Un pilote voit les documents de sa maison, comme un dépêché ; `lecteurs` les retire."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path[:0] = [str(ICI.parent), str(ICI.parent / "noyau")]

from agents import perception_pilote  # noqa: E402


class PerceptionPilote(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.monde = Path(self.tmp.name)
        etat = self.monde / "etat"
        livres = etat / "maisons" / "casa-zen" / "documents" / "books"
        livres.mkdir(parents=True)
        (etat / "maisons.json").write_text(json.dumps([{"id": "casa-zen"}]), encoding="utf-8")
        (etat / "personnages.json").write_text(json.dumps({"personnages": [
            {"id": "zen", "maison_id": "casa-zen"}, {"id": "pietro", "maison_id": "casa-zen"},
            {"id": "seul", "maison_id": "ailleurs"}]}), encoding="utf-8")
        for v in ({"id": "confiance", "titre": "Les mathématiques de la confiance", "acteur_id": "zen"},
                  {"id": "secret", "titre": "Le carnet", "lecteurs": ["zen"]}):
            (livres / (v["id"] + ".json")).write_text(json.dumps(v, ensure_ascii=False), encoding="utf-8")
        (livres / "_ordre.json").write_text(json.dumps(["confiance", "secret"]), encoding="utf-8")

    def tearDown(self):
        self.tmp.cleanup()

    def test_liste_titres_chemins_et_ce_qu_il_porte(self):
        bloc = perception_pilote.documents(str(self.monde), "zen")
        self.assertIn("Les mathématiques de la confiance", bloc)
        self.assertIn("tu le portes sur toi", bloc)
        self.assertIn("confiance.json", bloc)
        self.assertIn("Le carnet", bloc)

    def test_lecteurs_retire_le_volume(self):
        bloc = perception_pilote.documents(str(self.monde), "pietro")
        self.assertIn("confiance.json", bloc)
        self.assertNotIn("Le carnet", bloc)

    def test_maison_vide_donne_quand_meme_ou_ecrire(self):
        bloc = perception_pilote.documents(str(self.monde), "seul")
        self.assertIn("aucun document pour l'instant", bloc)
        self.assertIn("maisons/ailleurs/documents/books/", bloc)
        self.assertIn("ÉCRIRE", bloc)

    def test_rien_sans_maison(self):
        self.assertEqual("", perception_pilote.documents(str(self.monde), "inconnu"))


if __name__ == "__main__":
    unittest.main()
