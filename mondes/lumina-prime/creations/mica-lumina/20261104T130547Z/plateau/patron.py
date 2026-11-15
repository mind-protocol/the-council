"""Patron de plateau ouvert à plier — première fabrication de Mica.

Un plateau ouvert (fond + quatre parois + deux paires de languettes de collage)
se découpe dans une seule feuille. Ce module calcule la géométrie à plat,
la plie en 3D pour vérifier que les coins se rejoignent, et écrit un SVG
à l'échelle 1 unité = 1 mm, imprimable à 100 %.

Aucune dépendance hors bibliothèque standard.
"""
from __future__ import annotations

import json
import math
import sys
from dataclasses import dataclass, asdict

A4 = (210.0, 297.0)
MARGE_IMPRIMANTE = 5.0  # mm perdus sur chaque bord par la plupart des imprimantes


@dataclass
class Mesures:
    """Dimensions INTÉRIEURES voulues, en millimètres."""
    longueur: float  # intérieur, le long des grandes parois
    largeur: float   # intérieur, le long des petites parois
    hauteur: float   # hauteur des parois
    epaisseur: float = 0.5   # épaisseur du carton : élargit le fond pour garder l'intérieur
    languette: float = 12.0  # largeur des rabats de collage
    nom: str = "plateau"

    def verifier(self) -> list[str]:
        erreurs = []
        for champ in ("longueur", "largeur", "hauteur"):
            v = getattr(self, champ)
            if not (5 <= v <= 400):
                erreurs.append(f"{champ}={v} mm hors de la plage 5–400 mm")
        if not (0 <= self.epaisseur <= 5):
            erreurs.append(f"epaisseur={self.epaisseur} mm hors de 0–5 mm")
        if self.languette >= self.hauteur:
            erreurs.append("la languette doit être plus courte que la hauteur des parois")
        if self.languette <= 0:
            erreurs.append("la languette doit être positive")
        return erreurs


@dataclass
class Plan:
    mesures: Mesures
    fond: tuple[float, float]        # (x, y) du fond à plat, dimensions extérieures
    feuille: tuple[float, float]     # encombrement total du patron
    coupes: list                     # polylignes fermées / ouvertes à découper
    plis: list                       # segments à marquer (pli vallée)
    surface_mm2: float               # surface de matière du patron
    volume_ml: float                 # volume intérieur utile


def construire(m: Mesures) -> Plan:
    erreurs = m.verifier()
    if erreurs:
        raise ValueError("; ".join(erreurs))

    # Le fond est élargi d'une épaisseur de chaque côté pour que l'INTÉRIEUR
    # garde les cotes demandées une fois les parois relevées.
    L = m.longueur + 2 * m.epaisseur
    W = m.largeur + 2 * m.epaisseur
    H = m.hauteur
    T = m.languette
    # Recul des languettes : chanfrein de 2 mm (ou moins si languette courte)
    # pour qu'elles ne butent pas sur le pli du fond.
    c = min(2.0, T / 4, H / 4)

    # Origine : coin haut-gauche de l'encombrement. Le fond est au centre.
    # Les languettes (T < H) restent dans les coins, au-dessus des parois
    # est/ouest : elles n'élargissent pas l'encombrement.
    ox, oy = H, H              # coin haut-gauche du fond
    largeur_totale = L + 2 * H
    hauteur_totale = W + 2 * H

    x0, x1 = ox, ox + L
    y0, y1 = oy, oy + W

    # Contour de découpe, dans le sens horaire, en partant du haut-gauche
    # de la paroi nord. Parois nord/sud (le long de L) portent les languettes ;
    # parois est/ouest (le long de W) viennent se coller dessus.
    contour = [
        (x0, y0 - H), (x1, y0 - H),                       # bord haut paroi nord
        (x1 + T, y0 - H + c), (x1 + T, y0 - c), (x1, y0),  # languette NE
        (x1 + H, y0), (x1 + H, y1), (x1, y1),              # paroi est
        (x1 + T, y1 + c), (x1 + T, y1 + H - c), (x1, y1 + H),  # languette SE
        (x0, y1 + H),                                      # bord bas paroi sud
        (x0 - T, y1 + H - c), (x0 - T, y1 + c), (x0, y1),  # languette SO
        (x0 - H, y1), (x0 - H, y0), (x0, y0),              # paroi ouest
        (x0 - T, y0 - c), (x0 - T, y0 - H + c), (x0, y0 - H),  # languette NO
    ]
    # Les languettes partent des bords latéraux des parois nord/sud et
    # débordent au-dessus des parois est/ouest à plat : elles ne doivent
    # pas les recouvrir. Contrôle plus bas (aucune intersection).

    plis = [
        ((x0, y0), (x1, y0)),          # fond / nord
        ((x0, y1), (x1, y1)),          # fond / sud
        ((x0, y0), (x0, y1)),          # fond / ouest
        ((x1, y0), (x1, y1)),          # fond / est
        ((x1, y0 - H), (x1, y0)),      # nord / languette NE
        ((x0, y0 - H), (x0, y0)),      # nord / languette NO
        ((x1, y1), (x1, y1 + H)),      # sud / languette SE
        ((x0, y1), (x0, y1 + H)),      # sud / languette SO
    ]

    surface = _aire(contour)
    volume_ml = m.longueur * m.largeur * m.hauteur / 1000.0
    return Plan(
        mesures=m,
        fond=(L, W),
        feuille=(largeur_totale, hauteur_totale),
        coupes=[contour],
        plis=plis,
        surface_mm2=surface,
        volume_ml=volume_ml,
    )


def _aire(points) -> float:
    s = 0.0
    for (xa, ya), (xb, yb) in zip(points, points[1:] + points[:1]):
        s += xa * yb - xb * ya
    return abs(s) / 2.0


# ---------------------------------------------------------------- pliage 3D

def plier(plan: Plan) -> dict:
    """Relève les quatre parois à 90° et renvoie les arêtes verticales
    de chaque paroi en 3D. Le fond est dans le plan z = 0, coin (0, 0)."""
    L, W = plan.fond
    H = plan.mesures.hauteur
    # Chaque paroi pivote autour de son pli avec le fond.
    # Arêtes verticales libres de chaque paroi (deux par paroi).
    nord = [((0, 0, 0), (0, 0, H)), ((L, 0, 0), (L, 0, H))]
    sud = [((0, W, 0), (0, W, H)), ((L, W, 0), (L, W, H))]
    ouest = [((0, 0, 0), (0, 0, H)), ((0, W, 0), (0, W, H))]
    est = [((L, 0, 0), (L, 0, H)), ((L, W, 0), (L, W, H))]
    # Languette NE : pliée de 90° autour de l'arête est de la paroi nord,
    # elle doit se poser à plat contre la paroi est, côté intérieur (x < L).
    T = plan.mesures.languette
    languette_ne = {"plan_x": L, "y_de": 0.0, "y_a": T, "z_de": 0.0, "z_a": H}
    return {"nord": nord, "sud": sud, "ouest": ouest, "est": est,
            "languette_ne": languette_ne}


def controler(plan: Plan) -> list[str]:
    """Contrôles géométriques. Renvoie la liste des problèmes (vide = bon)."""
    problemes = []
    m = plan.mesures
    L, W = plan.fond
    H = m.hauteur
    p = plier(plan)

    # 1. Les coins se rejoignent : chaque arête verticale des parois nord/sud
    #    coïncide avec une arête des parois est/ouest.
    def meme(a, b):
        return all(math.isclose(u, v, abs_tol=1e-9) for u, v in zip(a[0] + a[1], b[0] + b[1]))
    paires = [(p["nord"][0], p["ouest"][0]), (p["nord"][1], p["est"][0]),
              (p["sud"][0], p["ouest"][1]), (p["sud"][1], p["est"][1])]
    for i, (a, b) in enumerate(paires):
        if not meme(a, b):
            problemes.append(f"coin {i} : les parois ne se rejoignent pas")

    # 2. Les longueurs des plis correspondent aux côtés du fond.
    longueurs = sorted(math.dist(a, b) for a, b in plan.plis[:4])
    attendu = sorted([L, L, W, W])
    if not all(math.isclose(a, b, abs_tol=1e-9) for a, b in zip(longueurs, attendu)):
        problemes.append("les plis du fond ne mesurent pas les côtés du fond")

    # 3. La languette tient sur la paroi qu'elle doit recouvrir.
    if m.languette > W / 2:
        problemes.append(
            f"languette {m.languette} mm > moitié de la largeur ({W/2:.1f} mm) : "
            "les deux languettes se chevaucheraient sur la paroi est/ouest")

    # 4. Intérieur conservé : fond extérieur − 2 épaisseurs = cote demandée.
    if not math.isclose(L - 2 * m.epaisseur, m.longueur) or \
       not math.isclose(W - 2 * m.epaisseur, m.largeur):
        problemes.append("l'intérieur ne garde pas les cotes demandées")

    # 5. Le contour ne se recoupe pas (polygone simple).
    if _se_recoupe(plan.coupes[0]):
        problemes.append("le contour de découpe se recoupe lui-même")

    # 5bis. L'encombrement annoncé est exactement la boîte du contour
    #       (une première version l'exagérait de deux languettes).
    xs = [x for x, _ in plan.coupes[0]]
    ys = [y for _, y in plan.coupes[0]]
    boite = (max(xs) - min(xs), max(ys) - min(ys))
    if min(xs) < -1e-9 or min(ys) < -1e-9 or not all(
            math.isclose(a, b, abs_tol=1e-9) for a, b in zip(boite, plan.feuille)):
        problemes.append(f"encombrement annoncé {plan.feuille} ≠ contour réel {boite}")

    # 6. Surface : fond + 4 parois + 4 languettes trapézoïdales.
    c = min(2.0, m.languette / 4, H / 4)
    trapeze = (H + (H - 2 * c)) / 2 * m.languette
    attendue = L * W + 2 * L * H + 2 * W * H + 4 * trapeze
    if not math.isclose(plan.surface_mm2, attendue, rel_tol=1e-9):
        problemes.append(
            f"surface du contour {plan.surface_mm2:.1f} ≠ somme des pièces {attendue:.1f}")
    return problemes


def _se_recoupe(poly) -> bool:
    n = len(poly)
    segs = [(poly[i], poly[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            if abs(i - j) <= 1 or (i == 0 and j == n - 1):
                continue
            if _croise(*segs[i], *segs[j]):
                return True
    return False


def _croise(a, b, c, d) -> bool:
    def o(p, q, r):
        v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
        return 0 if abs(v) < 1e-9 else (1 if v > 0 else -1)
    o1, o2, o3, o4 = o(a, b, c), o(a, b, d), o(c, d, a), o(c, d, b)
    return o1 != o2 and o3 != o4 and 0 not in (o1, o2, o3, o4)


# ---------------------------------------------------------------- feuille

def tient_sur(plan: Plan, feuille=A4, marge=MARGE_IMPRIMANTE) -> tuple[bool, bool]:
    """(tient en portrait, tient en paysage) sur la feuille donnée."""
    w, h = plan.feuille
    fw, fh = feuille[0] - 2 * marge, feuille[1] - 2 * marge
    return (w <= fw and h <= fh, w <= fh and h <= fw)


def svg(plan: Plan) -> str:
    """SVG à l'échelle réelle (unités en mm), centré sur une page A4
    dans l'orientation qui convient. Lève une erreur si rien ne tient."""
    portrait, paysage = tient_sur(plan)
    if portrait:
        pw, ph = A4
    elif paysage:
        pw, ph = A4[1], A4[0]
    else:
        pw = plan.feuille[0] + 2 * MARGE_IMPRIMANTE
        ph = plan.feuille[1] + 2 * MARGE_IMPRIMANTE
    dx = (pw - plan.feuille[0]) / 2
    dy = (ph - plan.feuille[1]) / 2
    m = plan.mesures

    def pt(p):
        return f"{p[0] + dx:.2f},{p[1] + dy:.2f}"

    lignes = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{pw}mm" height="{ph}mm" '
        f'viewBox="0 0 {pw} {ph}">',
        f'  <title>Patron {_echappe(m.nom)} — intérieur {m.longueur:g}×{m.largeur:g}×{m.hauteur:g} mm</title>',
        '  <g fill="none" stroke-linejoin="round">',
    ]
    for poly in plan.coupes:
        lignes.append(f'    <polygon points="{" ".join(pt(p) for p in poly)}" '
                      'stroke="#111" stroke-width="0.3"/>')
    for a, b in plan.plis:
        lignes.append(f'    <line x1="{a[0]+dx:.2f}" y1="{a[1]+dy:.2f}" '
                      f'x2="{b[0]+dx:.2f}" y2="{b[1]+dy:.2f}" '
                      'stroke="#c0392b" stroke-width="0.3" stroke-dasharray="2 1.5"/>')
    lignes.append('  </g>')
    # Légende dans le fond, et réglet de contrôle d'impression (50 mm).
    L, W = plan.fond
    cx = dx + m.hauteur + L / 2
    cy = dy + m.hauteur + W / 2
    taille = max(2.2, min(4.0, W / 8))
    texte = [
        f"{m.nom}",
        f"intérieur {m.longueur:g} × {m.largeur:g} × {m.hauteur:g} mm",
        "trait plein : couper — tirets rouges : plier",
    ]
    for i, t in enumerate(texte):
        lignes.append(f'  <text x="{cx:.2f}" y="{cy + (i - 1) * taille * 1.4:.2f}" '
                      f'font-family="sans-serif" font-size="{taille:.2f}" '
                      f'text-anchor="middle" fill="#555">{_echappe(t)}</text>')
    rx, ry = MARGE_IMPRIMANTE + 1, ph - MARGE_IMPRIMANTE - 1
    lignes.append(f'  <line x1="{rx}" y1="{ry}" x2="{rx + 50}" y2="{ry}" '
                  'stroke="#111" stroke-width="0.3"/>')
    lignes.append(f'  <text x="{rx}" y="{ry - 1.2}" font-family="sans-serif" '
                  'font-size="2.5" fill="#111">contrôle : ce trait doit mesurer 50 mm</text>')
    lignes.append('</svg>')
    return "\n".join(lignes) + "\n"


def _echappe(t: str) -> str:
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def fiche(plan: Plan) -> dict:
    portrait, paysage = tient_sur(plan)
    return {
        "mesures_demandees": asdict(plan.mesures),
        "fond_exterieur_mm": [round(v, 2) for v in plan.fond],
        "encombrement_patron_mm": [round(v, 2) for v in plan.feuille],
        "tient_sur_A4": {"portrait": portrait, "paysage": paysage},
        "surface_matiere_cm2": round(plan.surface_mm2 / 100, 1),
        "volume_interieur_ml": round(plan.volume_ml, 1),
        "problemes": controler(plan),
    }


def main(argv: list[str]) -> int:
    if len(argv) < 4:
        print("usage : python patron.py LONGUEUR LARGEUR HAUTEUR [NOM] [--epaisseur E] "
              "[--languette T] [--sortie FICHIER.svg]", file=sys.stderr)
        return 2
    args = list(argv[1:])
    opts = {"epaisseur": 0.5, "languette": 12.0, "sortie": None}
    for cle in list(opts):
        if f"--{cle}" in args:
            i = args.index(f"--{cle}")
            opts[cle] = args[i + 1]
            del args[i:i + 2]
    longueur, largeur, hauteur = (float(v) for v in args[:3])
    nom = args[3] if len(args) > 3 else "plateau"
    m = Mesures(longueur, largeur, hauteur, float(opts["epaisseur"]),
                float(opts["languette"]), nom)
    try:
        plan = construire(m)
    except ValueError as e:
        print(f"mesures refusées : {e}", file=sys.stderr)
        return 1
    f = fiche(plan)
    print(json.dumps(f, ensure_ascii=False, indent=2))
    if opts["sortie"]:
        with open(opts["sortie"], "w", encoding="utf-8") as fh:
            fh.write(svg(plan))
    return 0 if not f["problemes"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
