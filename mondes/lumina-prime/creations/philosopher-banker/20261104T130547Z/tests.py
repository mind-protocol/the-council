import json, tempfile, unittest
from pathlib import Path
from evaluate import evaluate

ROOT = Path(__file__).parent
class CartaTests(unittest.TestCase):
    def test_example_is_valid_but_not_conformant(self):
        report = evaluate(json.loads((ROOT / "examples/transaction_documentee.json").read_text(encoding="utf-8")))
        self.assertTrue(report["valid"]); self.assertFalse(report["conforme"])
        self.assertEqual(report["counts"], {"indéterminé": 3, "non": 0, "oui": 4})
    def test_missing_principle_is_rejected(self):
        data = json.loads((ROOT / "examples/transaction_documentee.json").read_text(encoding="utf-8"))
        del data["checks"]["terms"]
        self.assertFalse(evaluate(data)["valid"])
    def test_unknown_principle_is_rejected(self):
        data = json.loads((ROOT / "examples/transaction_documentee.json").read_text(encoding="utf-8"))
        data["checks"]["prestige"] = {"verdict": "oui", "reason": "Sans objet", "evidence": []}
        self.assertFalse(evaluate(data)["valid"])
    def test_empty_or_duplicate_evidence_is_rejected(self):
        data = json.loads((ROOT / "examples/transaction_documentee.json").read_text(encoding="utf-8"))
        data["checks"]["terms"]["evidence"] = ["trace.json", "trace.json"]
        self.assertFalse(evaluate(data)["valid"])
        data["checks"]["terms"]["evidence"] = [""]
        self.assertFalse(evaluate(data)["valid"])
    def test_books_json_and_unique_addresses(self):
        book = json.loads((ROOT / "affair_carta_virtutis.books.json").read_text(encoding="utf-8"))
        addresses = []
        for table in book["tables"]:
            for row in table["lignes"]:
                head = row["cellules"][0].replace("*", "")
                if head.isdigit(): addresses.append(head)
                self.assertEqual(len(row["cellules"]), len(table["colonnes"]))
        self.assertEqual(len(addresses), len(set(addresses)))
    def test_schema_declares_all_principles(self):
        schema = json.loads((ROOT / "transaction.schema.json").read_text(encoding="utf-8"))
        checks = schema["properties"]["checks"]
        self.assertEqual(set(checks["required"]), set(evaluate_module_principles()))

def evaluate_module_principles():
    from evaluate import PRINCIPLES
    return PRINCIPLES
if __name__ == "__main__": unittest.main()

