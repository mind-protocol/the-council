#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Export du THÉÂTRE de la campagne pour la table de jeu « La prise de Port-Réal ».

    python outils/export-theatre.py [--source RACINE_DU_DEPOT] [--situation]

Lit la carte du royaume du dépôt le-conseil2 (ecrans/modules/geo.js, engendré
depuis la carte du mod AGOT, et etat/lieux.json) et écrit dans
../donnees/theatre/ :

    fond.json       côtes, eaux, relief, régions, routes
    lieux.json      villes, châteaux, îles, points de mer, sorties de carte
    liaisons.json   graphe terre + mer, distances et durées
    zones.json      zones de jeu (contours, voisins, lieux contenus)
    situation.json  départ de campagne — ÉCRIT SEULEMENT S'IL N'EXISTE PAS
                    (ou avec --situation) : il est fait pour être retouché
    controle.html   page autonome qui dessine le tout, pour vérifier à l'œil

Aucun paquet à installer. Ne modifie jamais la source. Relançable à volonté.

Repère de sortie : KILOMÈTRES, x vers l'est, y vers le NORD, origine à
Port-Réal — même convention que la carte de la ville (mètres, y au nord).

Tout ce qui est dessiné ou estimé à la main (échelle, lieux, points de mer,
liaisons, germes des zones, situation) est dans export-theatre.tables.py :
on le retouche là puis on relance. La page de contrôle est dessinée par
export-theatre.controle.py.
"""
import argparse
import heapq
import json
import math
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
SORTIE = os.path.join(RACINE, "donnees", "theatre")

def _charger(suffixe):
    """Charge un module frère « export-theatre.<suffixe>.py » (nom à tiret)."""
    import importlib.util
    chemin = os.path.join(ICI, f"export-theatre.{suffixe}.py")
    spec = importlib.util.spec_from_file_location(f"export_theatre_{suffixe}", chemin)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# Quatre pièces, quatre responsabilités : ce fichier ENCHAÎNE l'export (fond,
# relevé terre/mer, zones, lieux, graphe, écriture) ; export-theatre.tables.py
# porte ce qui est écrit à la main ; export-theatre.geometrie.py les fonctions
# de géométrie pures ; export-theatre.controle.py la page de vérification.
# main() reste d'un seul tenant, et long : ses étapes partagent le même relevé
# (grilles terre/lac, cartes de coût, zone de chaque case) et se lisent dans
# l'ordre où elles s'exécutent ; les découper obligerait à promener cet état
# de module en module sans rien clarifier.
globals().update({n: v for n, v in vars(_charger("tables")).items() if n.isupper()})
globals().update({n: v for n, v in vars(_charger("geometrie")).items()
                  if callable(v) and not n.startswith("_")})
page_de_controle = _charger("controle").page_de_controle


# =========================================================================
# OUTILS DE GÉOMÉTRIE
# =========================================================================
def lire_geo(racine):
    chemin = os.path.join(racine, "ecrans", "modules", "geo.js")
    if not os.path.exists(chemin):
        sys.exit(f"Source introuvable : {chemin}")
    with open(chemin, encoding="utf-8") as f:
        s = f.read()
    marque = "window.Geo = "
    i = s.index(marque) + len(marque)
    geo, _ = json.JSONDecoder().raw_decode(s[i:])
    return geo


# =========================================================================
def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--source", default=os.path.join(RACINE, ".."),
                    help="racine du dépôt le-conseil2 (défaut : le dossier parent)")
    ap.add_argument("--situation", action="store_true",
                    help="réécrire aussi situation.json (écrase les retouches)")
    args = ap.parse_args()
    src = os.path.abspath(args.source)
    geo = lire_geo(src)
    with open(os.path.join(src, "etat", "lieux.json"), encoding="utf-8") as f:
        etat_lieux = {l["id"]: l for l in json.load(f)}
    # Longueur du tour de campagne : lue dans la configuration de l'échelle.
    tour_j, tour_src = TOUR_CAMPAGNE_JOURS, "outils/export-theatre.tables.py (valeur de repli)"
    chemin_ech = os.path.join(RACINE, "echelles", "theatre.json")
    if os.path.exists(chemin_ech):
        with open(chemin_ech, encoding="utf-8") as f:
            v = json.load(f).get("phases", {}).get("campagne", {}).get("duree_tour_jours")
        if v:
            tour_j, tour_src = float(v), "echelles/theatre.json"

    def en_tours(jours):
        """Durées en tours de campagne, à 0,1 près, pour un dict {type: jours}."""
        return {k: (round(v / tour_j, 1) if v is not None else None) for k, v in jours.items()}

    os.makedirs(SORTIE, exist_ok=True)
    print(f"Source : {src}\nSortie : {SORTIE}")
    alertes = []

    # ---------------------------------------------------- changement de repère
    bourgs = {b["id"]: b["p"] for b in geo["bourgs"]}
    ox, oy = geo["lieux"][ORIGINE]

    def km(p):
        return ((p[0] - ox) * KM_PAR_UNITE, (oy - p[1]) * KM_PAR_UNITE)

    def r1(p):
        return [round(p[0], 1), round(p[1], 1)]

    def couche(d):
        return [([km(p) for p in pts], ferme) for pts, ferme in sous_chemins(d)]

    B = BORNES

    def touche(pts):
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        return max(xs) >= B[0] and min(xs) <= B[2] and max(ys) >= B[1] and min(ys) <= B[3]

    def polygones(d):
        out = []
        for pts, _ in couche(d):
            if len(pts) > 2 and touche(pts):
                r = rogner_polygone(pts, B)
                if len(r) > 2:
                    out.append(r)
        return out

    def lignes(d, fermer=False, mini=0.0):
        out = []
        for pts, ferme in couche(d):
            if not touche(pts):
                continue
            if fermer or ferme:
                pts = pts + [pts[0]]
            for m in rogner_ligne(pts, B):
                if longueur(m) >= mini:
                    out.append(m)
        return out

    # ------------------------------------------------------------------ fond
    terre_brute = [pts for pts, _ in couche(geo["terre"]) if len(pts) > 2 and touche(pts)]
    eaux_brutes = [pts for pts, _ in couche(geo["eaux"]) if len(pts) > 2 and touche(pts)]
    terre = polygones(geo["terre"])
    cote = lignes(geo["terre"], fermer=True)

    def nom_eau(pts):
        """Nomme les eaux intérieures d'après les lieux qu'elles bordent."""
        def pres(cle, dmax):
            p = km(geo["lieux"].get(cle) or bourgs[cle])
            return min(math.hypot(p[0] - q[0], p[1] - q[1]) for q in pts) < dmax
        if pres("harrenhal", 40) and pres("port-real", 40):
            return ("oeildieu-nera", "L'Œildieu et la Néra")
        if pres("darry", 40):
            return ("trident", "Le Trident")
        return (None, None)

    eaux = []
    for pts in eaux_brutes:
        r = rogner_polygone(pts, B)
        if len(r) > 2:
            i, n = nom_eau(pts)
            eaux.append({"id": i, "nom": n, "aire_km2": round(abs(aire(r))),
                         "d": chemin_svg([r], True)})

    routes_src = {r["id"]: [km(p) for p in sous_chemins(r["d"])[0][0]] for r in geo["routes"]}
    pos_u = {}
    for (lid, cle, *_reste) in LIEUX:
        pos_u[lid] = tuple(cle) if isinstance(cle, list) else tuple(
            geo["lieux"].get(cle) or bourgs[cle])
    pos = {lid: km(p) for lid, p in pos_u.items()}
    for (mid, p, _nom) in POINTS_DE_MER:
        pos[mid] = km(p)

    def dans_cadre(p):
        return B[0] <= p[0] <= B[2] and B[1] <= p[1] <= B[3]

    sorties = {}
    royaumes = {}                       # sortie → (maison, camp, note) : le royaume hors carte
    for (sid, rid, nom, *plus) in SORTIES:
        royaumes[sid] = (list(plus) + [None, None, None])[:3]
        if isinstance(rid, list):            # sortie posée à la main (unités source)
            bord = km(rid)
            bord = (min(B[2], max(B[0], bord[0])), min(B[3], max(B[1], bord[1])))
            sorties[sid] = (bord, None, nom)
            pos[sid] = bord
            continue
        pts = routes_src[rid]            # part de Port-Réal
        for a, c in zip(pts, pts[1:]):
            if dans_cadre(a) and not dans_cadre(c):
                bord = rogner_segment(a, c, B)[1]
                sorties[sid] = (bord, rid, nom)
                pos[sid] = bord
                break
        else:
            alertes.append(f"sortie {sid} : la route {rid} ne quitte pas le cadre")

    routes = []
    for rid, pts in routes_src.items():
        if rid == "route-sombreval":
            _, i1, q1 = plus_proche_sur(pts, pos["rosby"])
            _, i2, q2 = plus_proche_sur(pts, pos["sombreval"])
            parts = [
                ("route-de-rosby", "La route de Rosby", "Rosby", pts[:i1 + 1] + [q1]),
                ("route-de-sombreval", "La route de Sombreval", "Sombreval",
                 [q1] + pts[i1 + 1:i2 + 1] + [q2]),
                ("route-de-viergetang", "La route de Viergétang", "Viergétang",
                 [q2] + pts[i2 + 1:]),
            ]
        else:
            nom, dest = NOMS_ROUTES[rid]
            parts = [(rid, nom, dest, pts)]
        for (pid, nom, dest, p) in parts:
            morceaux = rogner_ligne(p, B)
            if not morceaux:
                continue
            routes.append({"id": pid, "nom": nom, "destination": dest, "source": rid,
                           "longueur_km": round(sum(longueur(m) for m in morceaux) * DETOUR_ROUTE),
                           "d": chemin_svg(morceaux),
                           "trace": [r1(q) for q in morceaux[0]]})

    regions = []
    for r in geo["regions"]:
        polys = polygones(r["d"])
        if polys:
            regions.append({"id": r["id"], "nom": r["nom"],
                            "d": chemin_svg(polys, True),
                            "limite": chemin_svg(lignes(r["d"], fermer=True))})

    fond = {
        "_lisez_moi": (
            "Fond de carte du théâtre, exporté par outils/export-theatre.py depuis "
            "ecrans/modules/geo.js. Kilomètres, x vers l'est, y vers le nord, origine à "
            "Port-Réal. Ne pas modifier à la main : relancer l'export. Les `d` sont des "
            "chemins SVG (M/L/Z) ; `terre`, `eaux[].d`, `relief[].d`, `regions[].d` sont "
            "des polygones rognés au cadre (remplissage pair-impair) ; `cote`, "
            "`cours_d_eau`, `regions[].limite`, `routes[].d` sont des traits ouverts."),
        "unite": "km",
        "echelle": {"km_par_unite_source": KM_PAR_UNITE,
                    "calage": "le Mur (cent lieues) et les jours_de_pr ; voir FORMAT.md"},
        "origine": {"lieu": ORIGINE, "source": [ox, oy]},
        "bornes": B,
        "terre": chemin_svg(terre, True),
        "cote": chemin_svg(cote),
        "eaux": eaux,
        "cours_d_eau": chemin_svg(lignes(geo["rivieres"], mini=20.0)),
        "relief": [{"genre": g, "d": chemin_svg(polygones(geo["relief"][g]), True)}
                   for g in ("collines", "montagnes")],
        "regions": regions,
        "routes": routes,
        "etiquettes": [{"nom": n, "x": round(km(p)[0], 1), "y": round(km(p)[1], 1),
                        "genre": "eau"} for p, n in ETIQUETTES_EAU],
    }

    # ---------------------------------------------- relevé terre / mer / lacs
    nx = int(round((B[2] - B[0]) / PAS))
    ny = int(round((B[3] - B[1]) / PAS))

    def remplir(polys):
        """Trame pair-impair : grille[j][i] vrai si le centre de la case est dedans."""
        g = [bytearray(nx) for _ in range(ny)]
        aretes = []
        for pts in polys:
            for i, p in enumerate(pts):
                q = pts[i - 1]
                if p[1] != q[1]:
                    aretes.append((q, p) if q[1] < p[1] else (p, q))
        for j in range(ny):
            y = B[1] + (j + 0.5) * PAS
            xs = sorted(a[0] + (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1])
                        for a, c in aretes if a[1] <= y < c[1])
            ligne = g[j]
            for k in range(0, len(xs) - 1, 2):
                i0 = max(0, int(math.ceil((xs[k] - B[0]) / PAS - 0.5)))
                i1 = min(nx, int(math.ceil((xs[k + 1] - B[0]) / PAS - 0.5)))
                for i in range(i0, i1):
                    ligne[i] = 1
        return g

    # Dans la source, lacs et fleuves sont des TROUS de la terre : on les
    # rebouche ici, pour que la mer ne remonte pas les fleuves.
    est_lac = remplir(eaux_brutes)
    est_terre = remplir(terre_brute)
    for j in range(ny):
        for i in range(nx):
            if est_lac[j][i]:
                est_terre[j][i] = 1

    # Cartes de coût pour le calcul des tracés. En mer : on navigue sur la mer
    # et sur les estuaires, en se tenant à quelques km de la côte quand on le
    # peut. À terre : on marche sur la terre ; franchir un lac ou un fleuve
    # coûte cher (gué, bac), sans être interdit.
    pres = [9] * (nx * ny)
    front = [j * nx + i for j in range(ny) for i in range(nx)
             if est_terre[j][i] and not est_lac[j][i]]
    for v in front:
        pres[v] = 0
    for rang in range(1, 5):
        suite = []
        for v in front:
            i, j = v % nx, v // nx
            for a_, b_ in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a_ < nx and 0 <= b_ < ny and pres[b_ * nx + a_] > rang:
                    pres[b_ * nx + a_] = rang
                    suite.append(b_ * nx + a_)
        front = suite
    cout_mer = [0.0 if p == 0 else (3.0 if p <= 2 else 1.5 if p <= 4 else 1.0) for p in pres]
    cout_terre = [0.0] * (nx * ny)
    for j in range(ny):
        for i in range(nx):
            if est_terre[j][i]:
                cout_terre[j * nx + i] = 6.0 if est_lac[j][i] else 1.0

    def tracer(points, cout):
        """Plus court chemin sur le relevé par les points donnés (km) ; rend la
        ligne lissée, bouts compris, ou None si un tronçon est impossible."""
        def au_plus_pres(p):
            i0, j0 = case(p)
            best = None
            for dj in range(-15, 16):
                for di in range(-15, 16):
                    i, j = i0 + di, j0 + dj
                    if 0 <= i < nx and 0 <= j < ny and cout[j * nx + i]:
                        d = di * di + dj * dj
                        if best is None or d < best[0]:
                            best = (d, i, j)
            return (best[1], best[2]) if best else None

        def libre(a, c, plafond):
            for q in echantillons([a, c], 0.2):
                i, j = case(q)
                v = cout[j * nx + i]
                if not v or v > plafond:
                    return False
            return True

        def tendre(cases, centres):
            """Tend le fil : remplace l'escalier de la grille par des segments
            droits, sans jamais passer par pire que ce que le chemin trouvé
            traversait déjà (on ne se rapproche pas de la côte pour couper)."""
            couts = [cout[j * nx + i] for i, j in cases]
            n = len(centres)
            out, k = [centres[0]], 0
            while k < n - 1:
                mieux, rates, pire = k + 1, 0, couts[k]
                for jj in range(k + 2, n, 2):
                    pire = max(pire, couts[jj], couts[jj - 1])
                    if libre(centres[k], centres[jj], pire):
                        mieux, rates = jj, 0
                    else:
                        rates += 1
                        if rates > 40:
                            break
                out.append(centres[mieux])
                k = mieux
            if out[-1] != centres[-1]:
                out.append(centres[-1])
            return out

        ligne, coeur = [points[0]], []
        for a, c in zip(points, points[1:]):
            ca, cc = au_plus_pres(a), au_plus_pres(c)
            if ca is None or cc is None:
                return None
            cases = plus_court_sur_grille(cout, nx, ny, ca, cc)
            if cases is None:
                return None
            centres = [(B[0] + (i + 0.5) * PAS, B[1] + (j + 0.5) * PAS) for i, j in cases]
            tendu = tendre(cases, centres)
            coeur.extend(tendu)
            ligne.extend(tendu)
            ligne.append(c)
        net = [ligne[0]]
        for p in ligne[1:]:
            if math.hypot(p[0] - net[-1][0], p[1] - net[-1][1]) > 0.3:
                net.append(p)
        return net, coeur

    def case(p):
        return (min(nx - 1, max(0, int((p[0] - B[0]) / PAS))),
                min(ny - 1, max(0, int((p[1] - B[1]) / PAS))))

    def nature(p):
        """'mer', 'lac' (lac ou fleuve) ou 'terre' au point p (km)."""
        i, j = case(p)
        if not est_terre[j][i]:
            return "mer"
        return "lac" if est_lac[j][i] else "terre"

    def case_proche(p, veut_terre, rayon=10):
        i0, j0 = case(p)
        best = None
        for dj in range(-rayon, rayon + 1):
            for di in range(-rayon, rayon + 1):
                i, j = i0 + di, j0 + dj
                if 0 <= i < nx and 0 <= j < ny and bool(est_terre[j][i]) == veut_terre:
                    d = di * di + dj * dj
                    if best is None or d < best[0]:
                        best = (d, i, j)
        return (best[1], best[2]) if best else None

    # ----------------------------------------------------------------- zones
    zone_de = [[-1] * nx for _ in range(ny)]
    dist = [[1e18] * nx for _ in range(ny)]
    tas = []
    for z, (zid, znom, genre, germes) in enumerate(ZONES):
        veut_terre = genre != "eau"
        for gu in germes:
            c = case_proche(km(gu), veut_terre)
            if c is None:
                alertes.append(f"zone {zid} : germe {gu} sans case "
                               f"{'de terre' if veut_terre else 'de mer'} à 10 km")
                continue
            i, j = c
            if dist[j][i] > 0:
                dist[j][i] = 0.0
                zone_de[j][i] = z
                heapq.heappush(tas, (0.0, i, j, z))
    VOIS8 = [(1, 0, 1.0), (-1, 0, 1.0), (0, 1, 1.0), (0, -1, 1.0),
             (1, 1, 1.4142), (1, -1, 1.4142), (-1, 1, 1.4142), (-1, -1, 1.4142)]
    while tas:
        d, i, j, z = heapq.heappop(tas)
        if d > dist[j][i]:
            continue
        t = est_terre[j][i]
        for di, dj, c in VOIS8:
            a, b = i + di, j + dj
            if 0 <= a < nx and 0 <= b < ny and est_terre[b][a] == t and d + c < dist[b][a]:
                dist[b][a] = d + c
                zone_de[b][a] = z
                heapq.heappush(tas, (d + c, a, b, z))
    # Ce qu'aucun germe n'a atteint (îlots, lagunes) va à la zone qui l'entoure.
    vu = [bytearray(nx) for _ in range(ny)]
    for j0 in range(ny):
        for i0 in range(nx):
            if zone_de[j0][i0] != -1 or vu[j0][i0]:
                continue
            comp, pile, bord = [], [(i0, j0)], {}
            vu[j0][i0] = 1
            while pile:
                i, j = pile.pop()
                comp.append((i, j))
                for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = i + di, j + dj
                    if 0 <= a < nx and 0 <= b < ny:
                        if zone_de[b][a] == -1:
                            if not vu[b][a]:
                                vu[b][a] = 1
                                pile.append((a, b))
                        else:
                            bord[zone_de[b][a]] = bord.get(zone_de[b][a], 0) + 1
            z = max(bord, key=bord.get) if bord else 0
            for i, j in comp:
                zone_de[j][i] = -2 - z          # marqué, posé après le balayage
    for j in range(ny):
        ligne = zone_de[j]
        for i in range(nx):
            if ligne[i] < -1:
                ligne[i] = -2 - ligne[i]

    def zone_en(p, veut_terre=None):
        i, j = case(p)
        if veut_terre is not None and bool(est_terre[j][i]) != veut_terre:
            c = case_proche(p, veut_terre)
            if c:
                i, j = c
        return zone_de[j][i]

    def z_a(i, j):
        return zone_de[j][i] if 0 <= i < nx and 0 <= j < ny else -1

    # Contours : arêtes de cases orientées (la zone à gauche), chaînées en
    # anneaux, puis lissées tronçon par tronçon entre les points triples pour
    # que deux voisines gardent exactement la même frontière.
    def est_noeud(v):
        i, j = v
        autour = [z_a(i - 1, j - 1), z_a(i, j - 1), z_a(i - 1, j), z_a(i, j)]
        return len(set(autour)) >= 3 or autour.count(-1) == 3

    def lisser_troncon(pts, tol=1.5):
        if len(pts) > 2 and pts[0] == pts[-1]:      # boucle : découpe canonique
            corps = pts[:-1]
            k = corps.index(min(corps))
            corps = corps[k:] + corps[:k]
            if corps[1] > corps[-1]:
                corps = [corps[0]] + corps[1:][::-1]
            loin = max(range(len(corps)),
                       key=lambda m: (corps[m][0] - corps[0][0]) ** 2 + (corps[m][1] - corps[0][1]) ** 2)
            a = douglas_peucker(corps[:loin + 1], tol)
            c = douglas_peucker(corps[loin:] + [corps[0]], tol)
            return a + c[1:]
        if pts[0] > pts[-1]:
            return douglas_peucker(pts[::-1], tol)[::-1]
        return douglas_peucker(pts, tol)

    def anneaux_de(z):
        suiv = {}
        for j in range(ny):
            ligne = zone_de[j]
            for i in range(nx):
                if ligne[i] != z:
                    continue
                if z_a(i, j - 1) != z:
                    suiv.setdefault((i, j), []).append((i + 1, j))
                if z_a(i + 1, j) != z:
                    suiv.setdefault((i + 1, j), []).append((i + 1, j + 1))
                if z_a(i, j + 1) != z:
                    suiv.setdefault((i + 1, j + 1), []).append((i, j + 1))
                if z_a(i - 1, j) != z:
                    suiv.setdefault((i, j + 1), []).append((i, j))
        anneaux = []
        while suiv:
            depart = next(iter(suiv))
            an = [depart]
            v = depart
            while True:
                choix = suiv[v]
                w = choix.pop()
                if not choix:
                    del suiv[v]
                an.append(w)
                v = w
                if v == depart:
                    break
            anneaux.append(an)                       # fermé : an[0] == an[-1]
        out = []
        for an in anneaux:
            if abs(aire(an[:-1])) < 6.0:             # îlots et trous < 6 cases
                continue
            corps = an[:-1]
            noeuds = [k for k, v in enumerate(corps) if est_noeud(v)]
            if not noeuds:
                lisse = lisser_troncon(an)
            else:
                k0 = noeuds[0]
                corps = corps[k0:] + corps[:k0]
                corps.append(corps[0])
                idx = [k for k, v in enumerate(corps) if est_noeud(v)]
                lisse = []
                for a, c in zip(idx, idx[1:]):
                    t = lisser_troncon(corps[a:c + 1])
                    lisse.extend(t if not lisse else t[1:])
            if lisse[0] == lisse[-1]:
                lisse = lisse[:-1]
            if len(lisse) >= 3:
                out.append([[round(B[0] + i * PAS, 1), round(B[1] + j * PAS, 1)]
                            for i, j in lisse])
        out.sort(key=lambda a: -abs(aire(a)))
        return out

    n_cases = [0] * len(ZONES)
    somme = [[0.0, 0.0] for _ in ZONES]
    contact = {}
    for j in range(ny):
        for i in range(nx):
            z = zone_de[j][i]
            n_cases[z] += 1
            somme[z][0] += i
            somme[z][1] += j
            for a, b in ((i + 1, j), (i, j + 1)):
                if a < nx and b < ny and zone_de[b][a] != z:
                    cle = (min(z, zone_de[b][a]), max(z, zone_de[b][a]))
                    contact[cle] = contact.get(cle, 0) + 1

    # ----------------------------------------------------------------- lieux
    lieux = []
    for (lid, cle, nom, genre, maison, camp, port, imp, note) in LIEUX:
        p = pos[lid]
        e = etat_lieux.get(ID_ETAT.get(lid, lid), {})
        z = zone_en(p, veut_terre=True)
        lieux.append({
            "id": lid, "nom": nom, "genre": genre, "x": round(p[0], 1), "y": round(p[1], 1),
            "maison": maison, "camp": camp, "port": port, "importance": imp,
            "zone": ZONES[z][0],
            "jours_de_pr_source": e.get("jours_de_pr"),
            "origine": ("estimé (voir note)" if isinstance(cle, list)
                        else f"geo.js {'lieux' if cle in geo['lieux'] else 'bourgs'}.{cle}"),
            "note": note,
        })
    for (mid, p, nom) in POINTS_DE_MER:
        q = pos[mid]
        if nature(q) != "mer":
            alertes.append(f"point de mer {mid} : posé sur la terre")
        lieux.append({"id": mid, "nom": nom, "genre": "mer", "x": round(q[0], 1),
                      "y": round(q[1], 1), "maison": None, "camp": None, "port": False,
                      "importance": 1, "zone": ZONES[zone_en(q, veut_terre=False)][0],
                      "jours_de_pr_source": None, "origine": "posé à la main",
                      "note": "Point de passage en mer, pour le graphe."})
    for sid, (q, rid, nom) in sorties.items():
        lieux.append({"id": sid, "nom": nom, "genre": "sortie", "x": round(q[0], 1),
                      "y": round(q[1], 1), "maison": royaumes[sid][0], "camp": royaumes[sid][1],
                      "port": False,
                      "importance": 1, "zone": ZONES[zone_en(q, veut_terre=True)][0],
                      "jours_de_pr_source": None,
                      "origine": (f"là où geo.js routes.{rid} quitte le cadre" if rid
                                  else "posé à la main sur le bord du cadre"),
                      "note": royaumes[sid][2]
                      or "Bord de carte : par là entrent et sortent les renforts."})
    par_id = {l["id"]: l for l in lieux}
    noms_lieux = {l["id"]: l["nom"] for l in lieux}

    # ----------------------------------------------------------------- zones
    zones = []
    for z, (zid, znom, genre, germes) in enumerate(ZONES):
        if not n_cases[z]:
            alertes.append(f"zone {zid} : vide")
            continue
        cx = B[0] + (somme[z][0] / n_cases[z] + 0.5) * PAS
        cy = B[1] + (somme[z][1] / n_cases[z] + 0.5) * PAS
        if zone_en((cx, cy)) != z:                  # centre hors zone : case la plus proche
            best = None
            for j in range(0, ny, 2):
                for i in range(0, nx, 2):
                    if zone_de[j][i] == z:
                        d = (B[0] + i * PAS - cx) ** 2 + (B[1] + j * PAS - cy) ** 2
                        if best is None or d < best[0]:
                            best = (d, i, j)
            cx, cy = B[0] + (best[1] + 0.5) * PAS, B[1] + (best[2] + 0.5) * PAS
        voisins = sorted(ZONES[b if a == z else a][0]
                         for (a, b), n in contact.items() if z in (a, b) and n >= 5)
        dedans = [l for l in lieux if l["zone"] == zid and l["genre"] not in ("mer", "sortie")]
        dedans.sort(key=lambda l: (-l["importance"], l["nom"]))
        zones.append({
            "id": zid, "nom": znom, "genre": genre,
            "centre": [round(cx), round(cy)],
            "aire_km2": round(n_cases[z] * PAS * PAS),
            "voisins": voisins,
            "lieux": [l["id"] for l in dedans],
            "reperes": [l["nom"] for l in dedans],
            "maisons": sorted({l["maison"] for l in dedans if l["maison"]}),
            "contour": anneaux_de(z),
        })

    # -------------------------------------------------------------- liaisons
    liaisons = []

    def controler(lid, pts, mode, de_la_source=False):
        """pts : le tracé d'une route de la source, ou le cœur d'un tracé calculé.
        Une liaison de terre ne traverse pas la mer, et l'inverse. Les routes
        de la source ont une tolérance : leur tracé simplifié mord de quelques
        km sur une anse ou longe un lac, et la route Royale passe le Trident."""
        # Tracé calculé : on contrôle tout le parcours, hors raccords au lieu
        # (un port peut être à 15 km de l'eau libre). Route de la source : on
        # laisse 8 km à chaque bout, le lieu étant souvent posé sur la côte.
        ech = echantillons(pts, 1.0)        # un point par km
        marge = 8 if de_la_source else 0
        coeur = ech[marge:len(ech) - marge] if len(ech) > 2 * marge + 2 else []
        if mode == "terre":
            n_mer = sum(1 for p in coeur if nature(p) == "mer")
            if n_mer > (6 if de_la_source else 0):
                alertes.append(f"liaison {lid} : {n_mer} km en mer sur un trajet de terre")
            suite = pire = 0
            for p in coeur:
                suite = suite + 1 if nature(p) != "terre" else 0
                pire = max(pire, suite)
            if pire > (25 if de_la_source else 8):
                alertes.append(f"liaison {lid} : {pire} km d'affilée sur l'eau")
            return pire
        n_terre = sum(1 for p in coeur if nature(p) == "terre")
        if n_terre:
            alertes.append(f"liaison {lid} : {n_terre} km à terre sur un trajet de mer")
        return 0

    for (a, c, voie, etapes) in LIAISONS_TERRE:
        lid = f"{a}--{c}"
        if a not in pos or c not in pos:
            alertes.append(f"liaison {lid} : lieu inconnu")
            continue
        if voie == "chemin":
            pts = tracer([pos[a]] + [km(p) for p in etapes] + [pos[c]], cout_terre)
            if pts is None:
                alertes.append(f"liaison {lid} : aucun chemin par la terre")
                continue
            pts, coeur = pts
            d = longueur(pts) * DETOUR_CHEMIN
            nom, origine = "chemin", "calculé : plus court chemin par la terre × 1,25"
        else:
            pts = troncon(routes_src[voie], pos[a], pos[c])
            d = longueur(pts) * DETOUR_ROUTE
            nom = next(r["nom"] for r in routes if r["source"] == voie and (
                voie != "route-sombreval" or r["id"] == {
                    "rosby": "route-de-rosby", "stokeworth": "route-de-sombreval",
                    "sombreval": "route-de-sombreval", "viergetang": "route-de-viergetang",
                }[c]))
            origine = f"geo.js routes.{voie} (tracé × 1,10)"
        gue = controler(lid, pts if voie != "chemin" else coeur, "terre",
                        de_la_source=voie != "chemin")
        liaisons.append({
            "id": lid, "de": a, "a": c, "mode": "terre",
            "voie": "chemin" if voie == "chemin" else "route", "nom": nom,
            "km": round(d),
            "jours": {"colonne": round(d / VITESSES["colonne"]["km_par_jour"], 1),
                      "cavalerie": round(d / VITESSES["cavalerie"]["km_par_jour"], 1)},
            "tours": en_tours({"colonne": d / VITESSES["colonne"]["km_par_jour"],
                               "cavalerie": d / VITESSES["cavalerie"]["km_par_jour"]}),
            "eau_km": gue,
            "trace": [r1(p) for p in pts], "origine": origine,
        })
    for (a, c, etapes) in LIAISONS_MER:
        lid = f"{a}~~{c}"
        if a not in pos or c not in pos:
            alertes.append(f"liaison {lid} : lieu inconnu")
            continue
        for bout in (a, c):
            if par_id[bout]["genre"] != "mer" and not par_id[bout]["port"]:
                alertes.append(f"liaison {lid} : {bout} n'est pas un port")
        pts = tracer([pos[a]] + [km(p) for p in etapes] + [pos[c]], cout_mer)
        if pts is None:
            alertes.append(f"liaison {lid} : aucune route par l'eau")
            continue
        pts, coeur = pts
        d = longueur(pts)
        controler(lid, coeur, "mer")
        liaisons.append({
            "id": lid, "de": a, "a": c, "mode": "mer", "voie": "mer", "nom": "route de mer",
            "km": round(d),
            "jours": {"navires": round(d / VITESSES["navires"]["km_par_jour"], 1)},
            "tours": en_tours({"navires": d / VITESSES["navires"]["km_par_jour"]}),
            "trace": [r1(p) for p in pts],
            "origine": "calculé : plus court chemin par l'eau, au large des côtes",
        })

    def plus_courts(depart, modes, cle):
        d = {depart: 0.0}
        tas = [(0.0, depart)]
        while tas:
            dd, u = heapq.heappop(tas)
            if dd > d.get(u, 1e18):
                continue
            for l in liaisons:
                if l["mode"] not in modes or u not in (l["de"], l["a"]):
                    continue
                v = l["a"] if l["de"] == u else l["de"]
                nd = dd + l[cle]
                if nd < d.get(v, 1e18):
                    d[v] = nd
                    heapq.heappush(tas, (nd, v))
        return d

    par_terre = plus_courts("port-real", {"terre"}, "km")
    par_mer = plus_courts("port-real", {"mer"}, "km")
    tout = plus_courts("port-real", {"terre", "mer"}, "km")
    for l in lieux:
        if l["id"] not in tout:
            alertes.append(f"lieu {l['id']} : relié à rien")
    depuis_pr = []
    for l in lieux:
        if l["genre"] in ("mer", "sortie") or l["id"] == "port-real":
            continue
        t, m = par_terre.get(l["id"]), par_mer.get(l["id"])
        vol = math.hypot(l["x"], l["y"])
        depuis_pr.append({
            "lieu": l["id"], "vol_km": round(vol),
            "terre_km": round(t) if t is not None else None,
            "mer_km": round(m) if m is not None else None,
            "jours": {
                "colonne": round(t / VITESSES["colonne"]["km_par_jour"], 1) if t else None,
                "cavalerie": round(t / VITESSES["cavalerie"]["km_par_jour"], 1) if t else None,
                "navires": round(m / VITESSES["navires"]["km_par_jour"], 1) if m else None,
                "dragon": round(vol / VITESSES["dragon"]["km_par_jour"], 1),
            },
            "jours_de_pr_source": l["jours_de_pr_source"],
        })
    for t in depuis_pr:                 # tours entiers : le tour où l'on arrive
        brut = {"colonne": (t["terre_km"], "colonne"), "cavalerie": (t["terre_km"], "cavalerie"),
                "navires": (t["mer_km"], "navires"), "dragon": (t["vol_km"], "dragon")}
        t["tours"] = {k: (math.ceil(d / VITESSES[v]["km_par_jour"] / tour_j - 1e-9)
                          if d is not None else None) for k, (d, v) in brut.items()}

    # --------------------------------------------------------------- écriture
    def ecrire(nom, objet, lisible=False):
        chemin = os.path.join(SORTIE, nom)
        with open(chemin, "w", encoding="utf-8", newline="\n") as f:
            if lisible:
                json.dump(objet, f, ensure_ascii=False, indent=1)
            else:
                json.dump(objet, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        print(f"  {nom:16s} {os.path.getsize(chemin) / 1024:7.0f} ko")

    lieux_json = {
        "_lisez_moi": (
            "Lieux du théâtre. Kilomètres, y vers le nord, origine à Port-Réal. Engendré par "
            "outils/export-theatre.py (table LIEUX) : ne pas modifier ici. genre : ville | "
            "chateau | port | ile | bourg, plus mer (point de passage du graphe) et sortie "
            "(bord de carte). camp : noirs | verts | dispute | inconnu, AU DÉPART et À REVOIR. "
            "jours_de_pr_source : la valeur d'etat/lieux.json, pour mémoire."),
        "unite": "km", "bornes": B, "lieux": lieux,
    }
    liaisons_json = {
        "_lisez_moi": (
            "Graphe des liaisons du théâtre. `de` et `a` sont des id de lieux.json ; une "
            "liaison se parcourt dans les deux sens. mode terre : colonne et cavalerie ; "
            "mode mer : navires. `km` est la distance parcourue (détours compris), `jours` "
            "= km / vitesse, `tours` = jours / durée du tour de campagne (voir "
            "`tour_campagne`). `trace` est la ligne à dessiner, en km. Les dragons ne suivent "
            "pas le graphe : ligne droite, voir `dragon`. Engendré par "
            "outils/export-theatre.py : ne pas modifier ici. VITESSES PROVISOIRES."),
        "unite": "km",
        "vitesses_km_par_jour": VITESSES,
        "detours": {"route": DETOUR_ROUTE, "chemin": DETOUR_CHEMIN, "mer": 1.0},
        "tour_campagne": {
            "jours": tour_j, "source": tour_src,
            "note": "`liaisons[].tours` = jours / durée du tour, à 0,1 près : on les ADDITIONNE "
                    "le long d'un trajet, puis on arrondit au tour supérieur. "
                    "`depuis_port_real[].tours` est déjà arrondi (tour d'arrivée).",
        },
        "dragon": {
            "km_par_jour": VITESSES["dragon"]["km_par_jour"],
            "rayon_aller_retour_km": VITESSES["dragon"]["km_par_jour"] / 2,
            "km_par_tour": VITESSES["dragon"]["km_par_jour"] * tour_j,
            "rayon_aller_retour_km_par_tour": VITESSES["dragon"]["km_par_jour"] * tour_j / 2,
            "note": "Ligne droite. Aller simple d'une journée : 480 km ; pour revenir se "
                    "poser le soir même : 240 km. PROVISOIRE.",
        },
        "liaisons": liaisons,
        "depuis_port_real": depuis_pr,
    }
    zones_json = {
        "_lisez_moi": (
            "Couche de jeu du théâtre : zones dérivées par outils/export-theatre.py (table "
            "ZONES : germes posés à la main, partage au plus proche sans changer d'élément). "
            "Kilomètres, y vers le nord. Même forme que donnees/secteurs.json de la ville : "
            "contour = liste d'anneaux, règle pair-impair (le premier est le plus grand ; "
            "les suivants sont des trous ou des morceaux séparés, îles comprises). "
            "DÉCOUPAGE PROVISOIRE, à revoir par le maître du jeu."),
        "unite": "km", "bornes": B, "secteurs": zones,
    }
    ecrire("fond.json", fond)
    ecrire("lieux.json", lieux_json, lisible=True)
    ecrire("liaisons.json", liaisons_json)
    ecrire("zones.json", zones_json)
    chemin_sit = os.path.join(SORTIE, "situation.json")
    if args.situation or not os.path.exists(chemin_sit):
        # Chaque pion reçoit x, y (km), le nom de sa zone et de son lieu, comme
        # dans la situation de la ville, où x et y font foi.
        for f in SITUATION["forces"] + SITUATION["observations"]:
            l = par_id.get(f.get("lieu"))
            if l is None:
                alertes.append(f"situation {f['id']} : lieu inconnu {f.get('lieu')}")
                continue
            f["x"], f["y"] = l["x"], l["y"]
            f["secteur"] = next(z["nom"] for z in zones if z["id"] == l["zone"])
            f["repere"] = l["nom"]
        ecrire("situation.json", SITUATION, lisible=True)
    else:
        print("  situation.json   gardé tel quel (--situation pour le réécrire)")
    with open(chemin_sit, encoding="utf-8") as f:
        situation = json.load(f)
    page = page_de_controle(fond, lieux_json, liaisons_json, zones_json, situation, alertes)
    with open(os.path.join(SORTIE, "controle.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(page)
    print(f"  {'controle.html':16s} {len(page.encode('utf-8')) / 1024:7.0f} ko")

    print(f"\n{len(lieux)} lieux, {len(liaisons)} liaisons, {len(zones)} zones.")
    print(f"\nTour de campagne : {tour_j} jours ({tour_src}).")
    print("\nDepuis Port-Réal (km et jours) :")
    for t in depuis_pr:
        j = t["jours"]
        print(f"  {noms_lieux[t['lieu']]:20s} vol {t['vol_km']:4d} km"
              f" | terre {str(t['terre_km'] or '—'):>4s} km, à pied {str(j['colonne'] or '—'):>5s} j,"
              f" à cheval {str(j['cavalerie'] or '—'):>5s} j"
              f" | mer {str(t['mer_km'] or '—'):>4s} km, {str(j['navires'] or '—'):>4s} j"
              f" | jours_de_pr {t['jours_de_pr_source']}")
    if alertes:
        print("\nALERTES :")
        for a in alertes:
            print("  ! " + a)
        sys.exit(1)
    print("\nContrôles passés : aucune liaison de terre en mer, aucune route de mer à terre, "
          "tous les lieux reliés.")


if __name__ == "__main__":
    main()
