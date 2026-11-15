"""Coordination hors fiction des MJ attitrés des PNJPJ."""
import os as _os, sys as _sys
_d = _os.path.dirname(_os.path.abspath(__file__))
for _p in (_d, _os.path.join(_d, "noyau")):
    if _p not in _sys.path:
        _sys.path.insert(0, _p)
from agents.expose import coordonner_mj_main as main

if __name__ == "__main__":
    main()
