"""Compare plusieurs hauteurs de parois pour un même fond.

usage : python comparer.py LONGUEUR LARGEUR H1 H2 [H3 ...]
Affiche, pour chaque variante : volume, matière, matière par ml utile,
format A4, problèmes détectés. Ne choisit pas à la place de la personne.
"""
import sys

import patron as p


def lignes(longueur, largeur, hauteurs):
    out = ["| hauteur | volume (ml) | matière (cm²) | cm² par 100 ml | A4 | problèmes |",
           "|---|---|---|---|---|---|"]
    for h in hauteurs:
        try:
            plan = p.construire(p.Mesures(longueur, largeur, h, languette=min(12.0, 0.6 * h)))
        except ValueError as e:
            out.append(f"| {h:g} | — | — | — | — | refusé : {e} |")
            continue
        f = p.fiche(plan)
        a4 = f["tient_sur_A4"]
        a4s = "portrait" if a4["portrait"] else ("paysage" if a4["paysage"] else "non")
        ratio = f["surface_matiere_cm2"] / f["volume_interieur_ml"] * 100
        out.append(f"| {h:g} | {f['volume_interieur_ml']:g} | {f['surface_matiere_cm2']:g} | "
                   f"{ratio:.1f} | {a4s} | {'; '.join(f['problemes']) or 'aucun'} |")
    return out


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(2)
    L, W, *H = (float(v) for v in sys.argv[1:])
    print("\n".join(lignes(L, W, H)))
