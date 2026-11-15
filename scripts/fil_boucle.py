"""Lecture seule du fil commun PNJPJ / MJ."""
import os, sys
_d = os.path.dirname(os.path.abspath(__file__))
for _p in (_d, os.path.join(_d, 'noyau')):
    if _p not in sys.path:
        sys.path.insert(0, _p)
from agents.expose import boucle_fil
if __name__ == '__main__':
    boucle_fil.main()
