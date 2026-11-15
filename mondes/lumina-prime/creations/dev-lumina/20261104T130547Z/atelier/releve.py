"""Relevé de parcelle.

Accès et voisinage : calculés sur le graphe de navigation réel de la cité
(etat/chemins.json, lu en lecture seule et passé en argument).
Emprise, réseaux, disponibilité : aucune source ne les donne aujourd'hui.
Ils sont marqués « à relever » et jamais inventés ; tant qu'ils manquent,
l'aptitude à porter la phase 1 reste inconnue (None).
"""
from __future__ import annotations
import heapq
import json

POLES = ["parvis-radiant", "hall-arrivees", "radiant-core", "quai-commun"]
EMPRISE_MIN_PHASE1 = 216 + 60   # salle 1 (216 m²) + dégagement et stockage chantier
RESEAUX_REQUIS = {"energie", "donnees"}


def charger_graphe(chemin):
    with open(chemin, encoding="utf-8") as f:
        data = json.load(f)
    g = {}
    for a, b, m in data["aretes"]:
        g.setdefault(a, []).append((b, m))
        g.setdefault(b, []).append((a, m))
    return g


def distances(g, source):
    d = {source: 0}
    file = [(0, source)]
    while file:
        du, u = heapq.heappop(file)
        if du > d.get(u, float("inf")):
            continue
        for v, w in g.get(u, []):
            if du + w < d.get(v, float("inf")):
                d[v] = du + w
                heapq.heappush(file, (d[v], v))
    return d


def relever(g, candidat, terrain=None):
    """terrain : dict optionnel {emprise_m2, reseaux:[...], libre:bool} issu d'un relevé réel."""
    d = distances(g, candidat)
    acces = {p: d.get(p) for p in POLES}
    joignables = [m for m in acces.values() if m is not None]
    score = round(sum(1 / (1 + m) for m in joignables) / len(POLES), 3)
    t = terrain or {}
    manque = [k for k in ("emprise_m2", "reseaux", "libre") if k not in t]
    apte = None
    if not manque:
        apte = bool(t["libre"] and t["emprise_m2"] >= EMPRISE_MIN_PHASE1
                    and RESEAUX_REQUIS <= set(t["reseaux"]))
    return {"parcelle": candidat, "connue_du_graphe": candidat in g,
            "acces_minutes": acces, "voisinage": sorted(v for v, _ in g.get(candidat, [])),
            "score_acces": score, "terrain": t, "a_relever": manque,
            "porte_phase1": apte}


def classer(g, candidats, terrains=None):
    terrains = terrains or {}
    res = [relever(g, c, terrains.get(c)) for c in candidats]
    # inapte constaté -> en queue ; sinon par accès décroissant
    res.sort(key=lambda r: (r["porte_phase1"] is False, -r["score_acces"]))
    return res


def retenir(classement):
    """Meilleure parcelle : une apte constatée d'abord, sinon la mieux desservie non exclue."""
    aptes = [r for r in classement if r["porte_phase1"] is True]
    if aptes:
        return aptes[0], "apte constatée"
    possibles = [r for r in classement if r["porte_phase1"] is None]
    if possibles:
        return possibles[0], "provisoire : terrain non relevé"
    return None, "aucune parcelle possible"
