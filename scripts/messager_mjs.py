"""Facade : messager les MJ attitres d'un monde, hors fiction, SANS les reveiller : injecte a leur prochain reveil (matiere : agents/messager_mjs.py).

    python scripts/messager_mjs.py --monde serenissima "Jouez les scenes plus courtes."
    python scripts/messager_mjs.py --monde serenissima --qui bassthewhale,italia --fichier consigne.md
    python scripts/messager_mjs.py --monde serenissima --a-sec "..."      # montre, ne depose rien
    python scripts/messager_mjs.py --monde serenissima --liste
    python scripts/messager_mjs.py --monde serenissima --retirer <message_id> --raison "..."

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
    from agents.expose import messager_mjs
    sys.exit(messager_mjs.main())
