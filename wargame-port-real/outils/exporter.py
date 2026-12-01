#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Export des données de carte pour la table de jeu « La prise de Port-Réal ».

Lit les fichiers cuits du monde (portreal.plan2d.json, portreal.rues.json,
portreal.bati.json, portreal.terrain.json) et écrit dans ../donnees/ ce que
la page consomme. Relançable à volonté ; ne modifie jamais la source.

    python outils/exporter.py [--source CHEMIN_DU_DOSSIER_monde]

Par défaut la source est ../../monde (le dépôt le-conseil2). Une fois
l'export fait, le dossier wargame-port-real est autonome : on peut le déplacer.

Repère : mètres, x vers l'est, y vers le NORD (la Néra est aux petits y).
Vérifié contre monde/rendus/01-plan.png (port en bas à droite) et contre
region.orientation du plan (« coordonnees monde y vers le nord »).
"""
import argparse
import collections
import json
import os
import re
import shutil
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
SORTIE = os.path.join(RACINE, "donnees")

# Pas de la grille de découpe des bâtiments (m). La page ne dessine que les
# blocs visibles : c'est ce qui garde le zoom fluide malgré 48 000 bâtiments.
PAS_BLOC = 240.0

# Regroupement des 36 types de bâtiments en classes de dessin.
CLASSES = {
    "habitat": ["maison", "manse", "maison-officier", "cabane"],
    "taudis": ["taudis"],
    "militaire": ["caserne", "corps-de-garde", "geole"],
    "monument": ["donjon-rouge", "fosse-dragons", "vieux-septuaire",
                 "guilde-alchimistes", "septuaire-quartier"],
    "vivres": ["grenier", "entrepot", "moulin", "change", "marche-quartier"],
}
CLASSE_DEFAUT = "metiers"


def lire(chemin):
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)


def ecrire(nom, objet):
    chemin = os.path.join(SORTIE, nom)
    with open(chemin, "w", encoding="utf-8") as f:
        json.dump(objet, f, ensure_ascii=False, separators=(",", ":"))
    print(f"  {nom:22s} {os.path.getsize(chemin) / 1024:8.0f} ko")


def sous_chemins(d):
    """Découpe un chemin SVG « M…L…Z M… » en sous-chemins."""
    return ["M" + s for s in d.split("M") if s]


RE_PREMIER = re.compile(r"M\s*(-?[\d.]+)[ ,](-?[\d.]+)")


def anneau_du_rempart(courtine):
    """Les points de la courtine dans l'ordre, sans doublons : un anneau fermé."""
    pts = []
    for x, y in re.findall(r"(-?[\d.]+) (-?[\d.]+)", courtine):
        p = [float(x), float(y)]
        if not pts or pts[-1] != p:
            pts.append(p)
    if pts[0] == pts[-1]:
        pts.pop()
    return pts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=os.path.join(RACINE, "..", "monde"))
    args = ap.parse_args()
    src = os.path.abspath(args.source)
    if not os.path.exists(os.path.join(src, "portreal.plan2d.json")):
        sys.exit(f"Source introuvable : {src}/portreal.plan2d.json")
    os.makedirs(SORTIE, exist_ok=True)
    print(f"Source : {src}\nSortie : {SORTIE}")

    plan = lire(os.path.join(src, "portreal.plan2d.json"))
    rues = lire(os.path.join(src, "portreal.rues.json"))

    # ---------------------------------------------------------------- fond
    reg = plan["region"]
    fond = {
        "_lisez_moi": "Fond de carte exporté par outils/exporter.py. Mètres, y vers le nord. Ne pas modifier à la main.",
        "bornes_ville": plan["bornes_coeur"],
        "bornes_region": plan["bornes"],
        "cote": plan["cote"],
        "niveaux": plan["niveaux"],
        "voies": plan["voies"],
        "rempart": {
            "courtine": plan["rempart"]["courtine"],
            "epaisseur_m": plan["rempart"]["epaisseur_m"],
            "tours": plan["rempart"]["tours"],
            "portes": plan["rempart"]["portes"],
            "anneau": anneau_du_rempart(plan["rempart"]["courtine"]),
        },
        "axes": plan["axes"],
        "quartiers": plan["quartiers"],
        "region": {
            "eau": reg["eau"],
            "eau_polygones": reg["eau_polygones"],
            "terrains": reg["terrains"],
            "cultures": reg["cultures"],
            "bois": reg["bois_exploites"],
            "relief": reg["relief"],
            "routes": reg["routes"],
            "chemins": reg["chemins"],
            "bourgs": reg["bourgs"],
            "arbres": reg["arbres"],
            "lieux": reg["lieux"],
            "port": reg["port"],
        },
    }
    ecrire("fond.json", fond)

    # ------------------------------------------------------------- repères
    reperes = []
    for r in plan["reperes"]:
        reperes.append({
            "nom": r["nom"], "x": r["x"], "y": r["y"],
            "genre": r.get("genre"), "importance": r.get("importance", 1),
            "id": r.get("id"),
        })
    ecrire("reperes.json", {"reperes": reperes})

    # ------------------------------------------------------------ bâtiments
    classe_de = {}
    for c, types in CLASSES.items():
        for t in types:
            classe_de[t] = c
    blocs = collections.defaultdict(lambda: collections.defaultdict(list))
    n_bati = 0
    for typ, d in plan["bati"].items():
        c = classe_de.get(typ, CLASSE_DEFAUT)
        for sp in sous_chemins(d):
            m = RE_PREMIER.match(sp)
            if not m:
                continue
            bx = int(float(m.group(1)) // PAS_BLOC)
            by = int(float(m.group(2)) // PAS_BLOC)
            blocs[(bx, by)][c].append(sp)
            n_bati += 1
    liste = []
    for (bx, by), par_classe in sorted(blocs.items()):
        liste.append({
            "bx": bx, "by": by,
            "d": {c: "".join(sps) for c, sps in par_classe.items()},
        })
    ecrire("bati.json", {
        "_lisez_moi": "Bâtiments découpés en blocs carrés ; un chemin SVG par bloc et par classe.",
        "pas_m": PAS_BLOC,
        "marge_m": 60,
        "classes": list(CLASSES.keys()) + [CLASSE_DEFAUT],
        "n_batiments": n_bati,
        "blocs": liste,
    })

    # ------------------------------------------------------ graphe des rues
    # On ne garde que la plus grande composante connexe : un trajet calculé
    # doit toujours aboutir.
    noeuds = rues["noeuds"]
    adj = collections.defaultdict(list)
    for a in rues["aretes"]:
        adj[a["de"]].append(a["vers"])
        adj[a["vers"]].append(a["de"])
    vus, meilleure = set(), []
    for k in noeuds:
        if k in vus:
            continue
        comp, pile = [], [k]
        vus.add(k)
        while pile:
            u = pile.pop()
            comp.append(u)
            for v in adj[u]:
                if v not in vus:
                    vus.add(v)
                    pile.append(v)
        if len(comp) > len(meilleure):
            meilleure = comp
    garde = set(meilleure)
    index = {}
    xy, zs = [], []
    for k, (x, y, z) in noeuds.items():
        if k in garde:
            index[k] = len(index)
            xy += [round(x, 1), round(y, 1)]
            zs.append(round(z, 1))
    genres = ["artere", "rue", "ruelle", "escalier", "quai", "abord"]
    noms = [""]
    idx_nom = {"": 0}
    aretes = []
    for a in rues["aretes"]:
        if a["de"] not in index or a["vers"] not in index:
            continue
        n = a.get("n") or ""
        if n not in idx_nom:
            idx_nom[n] = len(noms)
            noms.append(n)
        g = genres.index(a["g"]) if a["g"] in genres else 1
        aretes += [index[a["de"]], index[a["vers"]], round(a["m"], 1), g, idx_nom[n]]
    ecrire("rues.json", {
        "_lisez_moi": ("Graphe des rues allégé. xy = [x0,y0,x1,y1,…] par nœud ; z = altitude par nœud ; "
                       "aretes = quintuplets [de, vers, longueur_m, genre, nom] (indices dans genres et noms)."),
        "genres": genres,
        "noms": noms,
        "xy": xy,
        "z": zs,
        "aretes": aretes,
        "n_noeuds": len(index),
        "n_aretes": len(aretes) // 5,
    })

    # ------------------------- quartiers nommés (pour dériver les secteurs)
    chemin_bati = os.path.join(src, "portreal.bati.json")
    if os.path.exists(chemin_bati):
        bati = lire(chemin_bati)
        col = bati["_colonnes"]
        ix, iy, iq = col.index("x"), col.index("y"), col.index("quartier")
        par_q = collections.defaultdict(list)
        for b in bati["bati"]:
            if b[iq] != "La ville":
                par_q[b[iq]] += [round(b[ix]), round(b[iy])]
        ecrire("quartiers-bati.json", {
            "_lisez_moi": "Positions [x0,y0,x1,y1,…] des bâtiments des quartiers nommés (hors « La ville »).",
            "quartiers": par_q,
        })

    # ------------------------------------- relief, copié pour le futur arbitre
    relief = os.path.join(src, "portreal.terrain.json")
    if os.path.exists(relief):
        shutil.copyfile(relief, os.path.join(SORTIE, "relief-ville.json"))
        print(f"  {'relief-ville.json':22s} {os.path.getsize(relief) / 1024:8.0f} ko (copie, pour l'arbitre)")
    print(f"Fait : {n_bati} bâtiments en {len(liste)} blocs, {len(index)} nœuds de rue, {len(reperes)} repères.")


if __name__ == "__main__":
    main()
