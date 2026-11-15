#!/usr/bin/env python3
"""Relit le témoin d'intégrité posé par `quantum.py geler` et dit ce qui a bougé depuis.

Lecture seule de la cible. Ne bloque rien : il constate une réécriture,
un ajout ou une disparition sur les zones gelées.
Usage : python controle_gel.py [rapports/gel-integrite.json]
"""
import hashlib, json, sys
from pathlib import Path


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 16), b""):
            h.update(b)
    return h.hexdigest()


def main(temoin_path):
    t = json.loads(Path(temoin_path).read_text(encoding="utf-8"))
    connus = {}
    for e in t["fichiers"]:
        connus.setdefault(e["racine"], {})[e["fichier"].replace("\\", "/")] = e["sha256"]
    rapport = {"temoin_du": t["cree_le"], "jusqua": t["jusqua"], "zones": []}
    for racine, fs in connus.items():
        r = Path(racine)
        presents = {str(p.relative_to(r)).replace("\\", "/"): p
                    for p in r.rglob("*") if p.is_file()}
        reecrits = [f for f, h in fs.items() if f in presents and sha(presents[f]) != h]
        disparus = [f for f in fs if f not in presents]
        ajoutes = sorted(set(presents) - set(fs))
        rapport["zones"].append({"racine": racine, "temoins": len(fs), "intacts": len(fs) - len(reecrits) - len(disparus),
                                 "reecrits": reecrits, "disparus": disparus, "ajoutes": ajoutes})
    rapport["alerte"] = any(z["reecrits"] or z["disparus"] for z in rapport["zones"])
    print(json.dumps(rapport, ensure_ascii=False, indent=1))
    return 1 if rapport["alerte"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "rapports/gel-integrite.json"))
