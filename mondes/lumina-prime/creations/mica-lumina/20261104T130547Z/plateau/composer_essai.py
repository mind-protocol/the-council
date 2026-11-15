"""Produit le kit d'essai spatial de Mica à partir du générateur de patrons.

Le kit propose trois plateaux de même empreinte et de hauteurs différentes.
Ils servent à comparer, par manipulation, trois sensations d'enveloppement.
"""
from __future__ import annotations

import json
from pathlib import Path

from patron import Mesures, construire, fiche, svg


RACINE = Path(__file__).resolve().parent
SORTIE = RACINE / "sortie"

VARIANTES = (
    ("ouvert", 12.0, "accès immédiat, bord peu présent"),
    ("tenu", 25.0, "objet contenu sans être caché"),
    ("abrite", 40.0, "bord haut, impression de protection"),
)


def produire() -> dict:
    SORTIE.mkdir(exist_ok=True)
    pieces = []
    for identifiant, hauteur, intention in VARIANTES:
        mesures = Mesures(
            longueur=90,
            largeur=60,
            hauteur=hauteur,
            epaisseur=0.5,
            languette=10,
            nom=f"Mica — {identifiant}",
        )
        plan = construire(mesures)
        controle = fiche(plan)
        if controle["problemes"]:
            raise RuntimeError(f"patron {identifiant} invalide: {controle['problemes']}")
        chemin = SORTIE / f"plateau-{identifiant}.svg"
        chemin.write_text(svg(plan), encoding="utf-8")
        pieces.append({
            "id": identifiant,
            "intention": intention,
            "fichier": chemin.name,
            **controle,
        })

    manifeste = {
        "creation": "Trois façons de tenir une chose",
        "autrice": "Mica",
        "destinataire_d_essai": "une personne débutante reçue à l'accueil par PITCH",
        "usage": "comparer trois degrés d'enveloppement avant de décrire un objet spatial",
        "statut": "maquette technique produite; fabrication physique et adoption non établies",
        "echelle_svg": "1 unité = 1 mm; imprimer à 100 %",
        "pieces": pieces,
    }
    (SORTIE / "manifeste.json").write_text(
        json.dumps(manifeste, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return manifeste


if __name__ == "__main__":
    resultat = produire()
    print(json.dumps({
        "pieces_produites": len(resultat["pieces"]),
        "fichiers": [piece["fichier"] for piece in resultat["pieces"]],
        "controles": [piece["problemes"] for piece in resultat["pieces"]],
    }, ensure_ascii=False, indent=2))
