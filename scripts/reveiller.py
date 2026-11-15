# -*- coding: utf-8 -*-
"""REVEILLER — le réveil du MJ attitré au personnage sur le POST (habitant.md pas 5 :
le guetteur meurt, le geste du joueur EST le reveilleur).

    python scripts/reveiller.py --de rhaenyra
    python scripts/reveiller.py --de rhaenyra --timeout 900
    python scripts/reveiller.py --de otto "on force la porte"

Le serveur la spawn DETACHEE sur POST /action (serveur/routes/action.js) ;
elle appelle mj.appeler_mj — session continue du MJ, verdict sur stdout
(que personne ne lit ici : le MJ ecrit lui-meme au flux, c'est sa montre).

CE FICHIER EST UNE FACADE (docs/organisation.md §2) : la matiere vit dans le
container agents/, module mj.py.
"""
import os as _os, sys as _sys  # le chemin des freres : scripts/ et scripts/noyau/
_d = _os.path.dirname(_os.path.abspath(__file__))
while _os.path.basename(_d) != "scripts" and _os.path.dirname(_d) != _d:
    _d = _os.path.dirname(_d)
for _p in (_d, _os.path.join(_d, "noyau")):
    if _p not in _sys.path:
        _sys.path.insert(0, _p)

# LA PORTE, jamais un module direct (docs/organisation.md §2).
from agents.expose import reveiller_main as main  # noqa: E402,F401

if __name__ == "__main__":
    main()
