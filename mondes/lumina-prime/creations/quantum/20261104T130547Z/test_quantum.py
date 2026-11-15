import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import quantum


class QuantumTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.src = self.root / "source"
        self.src.mkdir()
        (self.src / "a.txt").write_text("alpha", encoding="utf-8")
        (self.src / "vide.txt").write_bytes(b"")
        self.depot = self.root / "depot"

    def tearDown(self):
        self.tmp.cleanup()

    def test_mesure_ne_confond_pas_vide_et_corrompu(self):
        r = quantum.mesure(self.src)
        self.assertEqual(r["stockage"]["fichiers_vides"], 1)
        self.assertEqual(r["blocs_corrompus_prouves"], [])

    def test_deux_copies_secours_et_restauration(self):
        with patch.object(quantum, "DEPOT", self.depot):
            s = quantum.snapshot(self.src, "nova")
            self.assertEqual(s["version"], 1)
            manifest = self.depot / "copie-a/nova/versions/v0001.json"
            digest = json.loads(manifest.read_text(encoding="utf-8"))["fichiers"]["a.txt"]
            (self.depot / "copie-a/nova/objets" / digest[:2] / digest).unlink()
            dest = self.root / "restauration"
            r = quantum.restaurer("nova", 1, dest)
            self.assertEqual((dest / "a.txt").read_text(encoding="utf-8"), "alpha")
            self.assertEqual(r["restaure"], 2)


if __name__ == "__main__":
    unittest.main()
