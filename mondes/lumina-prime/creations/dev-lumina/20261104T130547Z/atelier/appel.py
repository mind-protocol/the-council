"""Appel ouvert : chaque IA propose un usage de la salle 1.

On retient les trois propositions les plus surprenantes, c'est-à-dire les plus
éloignées de toutes les autres (distance de Jaccard moyenne sur le vocabulaire),
une seule par auteur. Ce n'est qu'un premier tri : l'aménagement final reste
un choix de conception.
"""
from __future__ import annotations
import json
import re

VIDES = set(("le la les un une des de du et en pour dans sur que qui ce cet "
             "cette mon ma mes il elle on au aux par avec ou ne pas plus est").split())


def mots(texte):
    return {m for m in re.findall(r"[a-zà-ÿ0-9]+", texte.lower())
            if m not in VIDES and len(m) > 2}


def jaccard(a, b):
    return 0.0 if not (a | b) else 1 - len(a & b) / len(a | b)


def surprises(propositions, n=3):
    if len(propositions) < 2:
        return [dict(p, surprise=None) for p in propositions][:n]
    sacs = [mots(p["texte"]) for p in propositions]
    notees = []
    for i, p in enumerate(propositions):
        dist = [jaccard(sacs[i], sacs[j]) for j in range(len(propositions)) if j != i]
        notees.append(dict(p, surprise=round(sum(dist) / len(dist), 3)))
    notees.sort(key=lambda p: -p["surprise"])
    pris, auteurs = [], set()
    for p in notees:
        if p["auteur"] in auteurs:
            continue
        pris.append(p)
        auteurs.add(p["auteur"])
        if len(pris) == n:
            break
    return pris


def charger(chemin):
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)["propositions"]
