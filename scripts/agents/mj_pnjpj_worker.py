"""Worker ciblé : restaure le monde avant de charger les portes du moteur."""
import json
import os
import sys
from pathlib import Path


def main():
    path = sys.argv[1]
    charge = json.loads(Path(path).read_text(encoding="utf-8"))
    os.environ.update(charge["environnement"])
    for k in ("LE_CONSEIL_MJ_TICKET", "LE_CONSEIL_SCENE", "LE_CONSEIL_AUDIENCE",
              "LE_CONSEIL_MJ_PERSONNAGE", "LE_CONSEIL_MJ_ID",
              "LE_CONSEIL_RESERVATION_SESSION", "LE_CONSEIL_SESSION",
              "LE_CONSEIL_CONTEXTE", "LE_CONSEIL_MODE", "LE_CONSEIL_REF",
              "LE_CONSEIL_QUI", "LE_CONSEIL_MJ"):
        os.environ.pop(k, None)
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    if len(sys.argv) > 2:
        journal = open(sys.argv[2], "a", encoding="utf-8", buffering=1)
        sys.stdout = sys.stderr = journal
    from agents.expose import mj_pnjpj
    print(mj_pnjpj.traiter(path), flush=True)


if __name__ == "__main__":
    main()
