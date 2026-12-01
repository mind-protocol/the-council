# -*- coding: utf-8 -*-
"""La géométrie de l'export du théâtre : fonctions pures, sans rien du jeu.

Chargé par export-theatre.py. Séparé parce que rien ici ne sait ce qu'est
Port-Réal : lecture de chemins SVG, rognage au cadre, projection sur une
route, lissage, plus court chemin sur une grille. Tout prend et rend des
listes de points (x, y).
"""
import heapq
import math
import re

RE_PT = re.compile(r"(-?[\d.]+),(-?[\d.]+)")


def sous_chemins(d):
    """« M…L…Z M… » → liste de (points en unités source, fermé)."""
    out = []
    for sp in d.split("M")[1:]:
        pts = [(float(a), float(b)) for a, b in RE_PT.findall(sp)]
        if pts:
            out.append((pts, "Z" in sp))
    return out


def longueur(pts):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))


def rogner_polygone(pts, b):
    """Sutherland–Hodgman contre le rectangle b = [x0, y0, x1, y1]."""
    def coupe(pts, dedans, inter):
        out = []
        for i, p in enumerate(pts):
            q = pts[i - 1]
            if dedans(p):
                if not dedans(q):
                    out.append(inter(q, p))
                out.append(p)
            elif dedans(q):
                out.append(inter(q, p))
        return out

    def ix(x):
        return lambda a, c: (x, a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]))

    def iy(y):
        return lambda a, c: (a[0] + (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1]), y)

    for dedans, inter in ((lambda p: p[0] >= b[0], ix(b[0])), (lambda p: p[0] <= b[2], ix(b[2])),
                          (lambda p: p[1] >= b[1], iy(b[1])), (lambda p: p[1] <= b[3], iy(b[3]))):
        pts = coupe(pts, dedans, inter)
        if not pts:
            return []
    return pts


def rogner_segment(a, c, b):
    """Liang–Barsky. Rend (a', c') ou None."""
    dx, dy = c[0] - a[0], c[1] - a[1]
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, a[0] - b[0]), (dx, b[2] - a[0]), (-dy, a[1] - b[1]), (dy, b[3] - a[1])):
        if p == 0:
            if q < 0:
                return None
        else:
            t = q / p
            if p < 0:
                if t > t1:
                    return None
                t0 = max(t0, t)
            else:
                if t < t0:
                    return None
                t1 = min(t1, t)
    return ((a[0] + t0 * dx, a[1] + t0 * dy), (a[0] + t1 * dx, a[1] + t1 * dy))


def rogner_ligne(pts, b):
    """Une ligne brisée → la liste de ses morceaux dans le rectangle."""
    morceaux, cour = [], []
    for a, c in zip(pts, pts[1:]):
        r = rogner_segment(a, c, b)
        if r is None:
            if len(cour) > 1:
                morceaux.append(cour)
            cour = []
            continue
        if cour and cour[-1] == r[0]:
            cour.append(r[1])
        else:
            if len(cour) > 1:
                morceaux.append(cour)
            cour = [r[0], r[1]]
    if len(cour) > 1:
        morceaux.append(cour)
    return morceaux


def chemin_svg(lignes, ferme=False):
    out = []
    for pts in lignes:
        out.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + ("Z" if ferme else ""))
    return "".join(out)


def plus_proche_sur(pts, p):
    """Projection de p sur la ligne brisée : (distance, index du segment, point)."""
    best = (1e18, 0, pts[0])
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        dx, dy = c[0] - a[0], c[1] - a[1]
        l2 = dx * dx + dy * dy or 1e-12
        t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
        q = (a[0] + t * dx, a[1] + t * dy)
        d = math.hypot(p[0] - q[0], p[1] - q[1])
        if d < best[0]:
            best = (d, i, q)
    return best


def troncon(route, a, c):
    """Le morceau de route entre les projections de a et de c, raccords compris."""
    da, ia, qa = plus_proche_sur(route, a)
    dc, ic, qc = plus_proche_sur(route, c)
    if ia < ic:
        milieu = [qa] + route[ia + 1:ic + 1] + [qc]
    elif ia > ic:
        milieu = [qa] + route[ic + 1:ia + 1][::-1] + [qc]
    else:
        milieu = [qa, qc]
    pts = [a] + milieu + [c]
    net = [pts[0]]
    for p in pts[1:]:
        if math.hypot(p[0] - net[-1][0], p[1] - net[-1][1]) > 0.05:
            net.append(p)
    return net


def echantillons(pts, pas):
    out = []
    for a, c in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(c[0] - a[0], c[1] - a[1]) / pas))
        for k in range(n):
            t = k / n
            out.append((a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t))
    out.append(pts[-1])
    return out


def douglas_peucker(pts, tol):
    if len(pts) < 3:
        return list(pts)
    garde = [False] * len(pts)
    garde[0] = garde[-1] = True
    pile = [(0, len(pts) - 1)]
    while pile:
        i, j = pile.pop()
        if j <= i + 1:
            continue
        a, c = pts[i], pts[j]
        dx, dy = c[0] - a[0], c[1] - a[1]
        l = math.hypot(dx, dy)
        dmax, k = -1.0, i
        for m in range(i + 1, j):
            p = pts[m]
            if l == 0:
                d = math.hypot(p[0] - a[0], p[1] - a[1])
            else:
                d = abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l
            if d > dmax:
                dmax, k = d, m
        if dmax > tol:
            garde[k] = True
            pile.append((i, k))
            pile.append((k, j))
    return [p for p, g in zip(pts, garde) if g]


def plus_court_sur_grille(cout, nx, ny, depart, but):
    """A* sur une grille à 8 voisins. cout[j*nx+i] = coût d'entrée dans la case
    (0 = infranchissable). Une diagonale ne passe pas entre deux cases
    infranchissables. Rend la liste des cases (i, j), ou None."""
    s, g = depart[1] * nx + depart[0], but[1] * nx + but[0]
    gi, gj = but
    d = {s: 0.0}
    vient = {}
    tas = [(0.0, s)]
    clos = set()
    while tas:
        _, u = heapq.heappop(tas)
        if u == g:
            break
        if u in clos:
            continue
        clos.add(u)
        ui, uj = u % nx, u // nx
        du = d[u]
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            i, j = ui + di, uj + dj
            if not (0 <= i < nx and 0 <= j < ny):
                continue
            v = j * nx + i
            c = cout[v]
            if not c or v in clos:
                continue
            if di and dj:
                if not cout[uj * nx + i] or not cout[j * nx + ui]:
                    continue
                c *= 1.4142
            nd = du + c
            if nd < d.get(v, 1e18):
                d[v] = nd
                vient[v] = u
                heapq.heappush(tas, (nd + math.hypot(i - gi, j - gj), v))
    if g not in d:
        return None
    out = [g]
    while out[-1] != s:
        out.append(vient[out[-1]])
    return [(v % nx, v // nx) for v in reversed(out)]


def aire(pts):
    s = 0.0
    for i, p in enumerate(pts):
        q = pts[i - 1]
        s += q[0] * p[1] - p[0] * q[1]
    return s / 2
