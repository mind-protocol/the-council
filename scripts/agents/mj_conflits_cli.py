"""Interface hors fiction : ouvrir, discuter et appliquer un conflit entre MJ."""
import argparse
import json
import os

import racines
from agents.mj_conflits import Conflits
from agents import mj_pnjpj


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("commande", choices=["ouvrir", "lire", "proposer", "accepter",
                                         "prendre", "terminer", "reveiller", "liste", "reprendre"])
    ap.add_argument("--qui", default=os.environ.get("LE_CONSEIL_MJ_PERSONNAGE"))
    ap.add_argument("--conflit")
    ap.add_argument("--participants", nargs="+", default=[])
    ap.add_argument("--objet", default="")
    ap.add_argument("--resolution", default="")
    ap.add_argument("--sources", nargs="+", default=[])
    ap.add_argument("--preuves", nargs="+", default=[])
    ap.add_argument("--revision", type=int)
    ap.add_argument("--ref")
    a = ap.parse_args(argv)
    if not a.qui:
        ap.error("--qui ou LE_CONSEIL_MJ_PERSONNAGE requis")
    auteur = os.environ.get("LE_CONSEIL_MJ_PERSONNAGE")
    if auteur and auteur != a.qui:
        ap.error("Un MJ ne signe pas au nom de son pair")
    # Un PNJPJ ne dispose pas des commandes d'autorité du MJ.
    if os.environ.get("LE_CONSEIL_QUI") and not os.environ.get("LE_CONSEIL_MJ"):
        ap.error("Coordination réservée aux MJ")
    if a.commande not in ("liste", "reprendre") and not a.conflit:
        ap.error("--conflit requis")
    if a.commande in ("proposer", "accepter", "prendre", "terminer") and a.revision is None:
        ap.error("--revision requise")
    registre = Conflits(os.path.dirname(racines.etat()))
    if a.commande == "liste":
        d = {"conflits": registre.brief(a.qui),
             "reveils_en_attente": [{k: x[k] for k in ("id", "verbe", "etat", "evenement")}
                 for x in mj_pnjpj.en_attente(registre.monde, a.qui)]}
    elif a.commande == "reprendre":
        d = [mj_pnjpj.reveiller(registre.monde, a.qui, x["evenement"], x["mot"], x["verbe"])
             for x in mj_pnjpj.en_attente(registre.monde, a.qui)]
    elif a.commande == "ouvrir":
        d = registre.ouvrir(a.conflit, a.qui, a.participants, a.objet,
                            a.resolution, a.sources, a.ref)
    elif a.commande == "proposer":
        d = registre.proposer(a.conflit, a.qui, a.revision, a.resolution, a.sources)
    elif a.commande == "accepter":
        d = registre.accepter(a.conflit, a.qui, a.revision)
    elif a.commande == "prendre":
        d = registre.prendre(a.conflit, a.qui, a.revision)
    elif a.commande == "terminer":
        d = registre.terminer(a.conflit, a.qui, a.revision, a.preuves)
    else:
        d = registre.lire(a.conflit)
        registre._membre(d, a.qui)
        if a.commande == "reveiller":
            registre._notifier(d)
    print(json.dumps(d, ensure_ascii=False, indent=2))
