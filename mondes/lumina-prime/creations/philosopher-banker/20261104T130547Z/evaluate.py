#!/usr/bin/env python3
"""Évaluateur local et déterministe de la Carta Virtutis."""
import argparse, hashlib, json
from pathlib import Path

PRINCIPLES = {
    "terms": "Termes lisibles avant l'engagement",
    "consent": "Consentement actif et attribuable",
    "costs": "Coûts complets",
    "reciprocity": "Réciprocité constatée",
    "third_party_value": "Valeur ouverte à un tiers",
    "evidence": "Preuve proportionnée et reproductible",
    "exit": "Réparation et sortie possibles",
}
VALID = {"oui", "non", "indéterminé"}

def evaluate(data):
    errors = []
    if not isinstance(data, dict): return {"valid": False, "errors": ["La racine doit être un objet JSON."]}
    if not data.get("transaction_id"): errors.append("transaction_id manque")
    results = []
    checks = data.get("checks", {})
    if not isinstance(checks, dict):
        return {"valid": False, "errors": ["checks doit être un objet JSON."]}
    unknown = sorted(set(checks) - set(PRINCIPLES))
    if unknown: errors.append("checks contient des principes inconnus: " + ", ".join(unknown))
    for key, title in PRINCIPLES.items():
        item = checks.get(key)
        if not isinstance(item, dict):
            errors.append(f"checks.{key} manque")
            continue
        verdict, reason, evidence = item.get("verdict"), item.get("reason"), item.get("evidence")
        if verdict not in VALID: errors.append(f"checks.{key}.verdict invalide")
        if not isinstance(reason, str) or not reason.strip(): errors.append(f"checks.{key}.reason manque")
        if not isinstance(evidence, list):
            errors.append(f"checks.{key}.evidence doit être une liste")
        elif any(not isinstance(ref, str) or not ref.strip() for ref in evidence):
            errors.append(f"checks.{key}.evidence contient une référence vide ou invalide")
        elif len(evidence) != len(set(evidence)):
            errors.append(f"checks.{key}.evidence contient un doublon")
        results.append({"id": key, "principle": title, "verdict": verdict, "reason": reason, "evidence": evidence})
    if errors: return {"valid": False, "errors": errors}
    counts = {v: sum(r["verdict"] == v for r in results) for v in sorted(VALID)}
    indicators = {
        "transparence_des_termes": [checks[k]["verdict"] for k in ("terms", "costs", "evidence")],
        "reciprocite_constatee": [checks[k]["verdict"] for k in ("consent", "reciprocity", "exit")],
        "valeur_pour_tiers": [checks["third_party_value"]["verdict"]],
    }
    canonical = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return {"valid": True, "transaction_id": data["transaction_id"], "conforme": counts["oui"] == 7,
            "counts": counts, "indicators": indicators, "results": results,
            "input_sha256": hashlib.sha256(canonical).hexdigest()}

def main():
    p = argparse.ArgumentParser(); p.add_argument("input"); p.add_argument("-o", "--output")
    a = p.parse_args(); report = evaluate(json.loads(Path(a.input).read_text(encoding="utf-8")))
    rendered = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if a.output: Path(a.output).write_text(rendered, encoding="utf-8")
    else: print(rendered, end="")
    raise SystemExit(0 if report.get("valid") else 2)
if __name__ == "__main__": main()

