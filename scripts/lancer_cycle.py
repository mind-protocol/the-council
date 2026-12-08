"""Facade : lancer un cycle PNJPJ dans un monde (matiere : agents/lancer_cycle.py).

    python scripts/lancer_cycle.py --monde serenissima            # a sec, rien ne part
    python scripts/lancer_cycle.py --monde serenissima --vraiment --jusqu-a collecte

Le monde se pose AVANT d'importer la porte : le MJ fixe son `etat/` au chargement.
"""
import os
import sys


def _monde(argv):
    for i, x in enumerate(argv):
        if x == "--monde" and i + 1 < len(argv):
            return argv[i + 1]
        if x.startswith("--monde="):
            return x.split("=", 1)[1]
    return ""


if __name__ == "__main__":
    monde = _monde(sys.argv[1:])
    if monde:
        os.environ["CONSEIL_MONDE"] = monde
        os.environ.pop("CONSEIL_RACINE", None)
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from agents.expose import lancer_cycle
    sys.exit(lancer_cycle.main())
