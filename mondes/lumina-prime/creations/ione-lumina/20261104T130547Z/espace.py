"""Seuil, coeur, alcove — maquette d'espace personnel 3 m x 4 m.

Ione, conceptrice d'espaces habitables. Modele geometrique en metres,
vue de dessus. Origine (0,0) au coin gauche de l'entree ; y croit vers le fond.

  y = 0.00 .. 1.20  seuil   (on recoit ici)
  y = 1.20 .. 3.20  coeur   (3 m x 2 m, reconfigurable par l'habitant)
  y = 3.20 .. 4.00  alcove  (0,80 m, fermee tant que l'habitant ne l'ouvre pas)

Le script verifie les dimensions, la vue depuis le seuil vers l'alcove
(lancer de rayons sur les cloisons), la place pour deux personnes face a face,
puis ecrit les plans SVG, la nomenclature au 1/10 et un rapport JSON.
Aucune dependance hors bibliotheque standard.
"""
from __future__ import annotations

import json
import math
from functools import lru_cache
from dataclasses import dataclass, field, asdict
from pathlib import Path

LARGEUR = 3.00
PROFONDEUR = 4.00
SEUIL = 1.20
COEUR = 2.00
ALCOVE = 0.80
Y_COEUR = SEUIL
Y_ALCOVE = SEUIL + COEUR

# Encombrement retenu pour une personne debout (epaules x profondeur), en m.
# Valeur d'usage courante en ergonomie, posee ici comme hypothese de conception.
PERSONNE_L, PERSONNE_P = 0.60, 0.45
DISTANCE_CONVERSATION = 0.30  # espace entre deux personnes face a face


@dataclass
class Panneau:
    """Cloison pivotante : un segment de longueur `longueur` tournant autour de `pivot`."""
    nom: str
    pivot: tuple[float, float]
    longueur: float
    angle_ferme: float  # degres, 0 = vers +x
    angle: float = 0.0  # angle courant
    role: str = ""

    def segment(self) -> tuple[tuple[float, float], tuple[float, float]]:
        a = math.radians(self.angle)
        x0, y0 = self.pivot
        return (x0, y0), (x0 + self.longueur * math.cos(a), y0 + self.longueur * math.sin(a))


@dataclass
class Configuration:
    nom: str
    intention: str
    angles: dict[str, float]
    alcove_ouverte: bool = False


def murs_fixes() -> list[tuple[tuple[float, float], tuple[float, float]]]:
    """Enveloppe + cloison fixe de l'alcove (avec une baie de 0,90 m fermee par la porte)."""
    return [
        ((0, 0), (0, PROFONDEUR)),
        ((LARGEUR, 0), (LARGEUR, PROFONDEUR)),
        ((0, PROFONDEUR), (LARGEUR, PROFONDEUR)),
        # cloison alcove : plein de 0 a 2.10, baie 2.10 -> 3.00 fermee par la porte pivotante
        ((0, Y_ALCOVE), (2.10, Y_ALCOVE)),
        # entree : deux jambages, baie de 0,90 m au centre
        ((0, 0), (1.05, 0)),
        ((1.95, 0), (LARGEUR, 0)),
    ]


def panneaux_base() -> list[Panneau]:
    return [
        # Paravent gauche : pivote a la limite seuil/coeur, cache le coeur gauche du seuil
        Panneau("paravent-gauche", (0.0, Y_COEUR), 1.20, 0.0, role="ecran seuil/coeur"),
        # Paravent droit : symetrique
        Panneau("paravent-droit", (LARGEUR, Y_COEUR), 1.20, 180.0, role="ecran seuil/coeur"),
        # Cloison centrale du coeur : partage le coeur en deux (travail / repos)
        Panneau("cloison-coeur", (1.50, Y_ALCOVE), 1.40, 270.0, role="partage du coeur"),
        # Porte de l'alcove : ferme la baie 2.10 -> 3.00 ; l'habitant seul l'ouvre
        # Pivot cote droit : ouverte, la porte revient dans le coeur et ne depasse
        # jamais l'enveloppe de 3 x 4 m.
        Panneau("porte-alcove", (3.00, Y_ALCOVE), 0.90, 180.0, role="intimite"),
    ]


CONFIGURATIONS = [
    Configuration(
        "recevoir",
        "Deux personnes face a face au seuil ; le coeur se devine a demi, l'alcove reste close.",
        {"paravent-gauche": 0.0, "paravent-droit": 180.0, "cloison-coeur": 270.0, "porte-alcove": 180.0},
    ),
    Configuration(
        "ouvert",
        "Le coeur entier s'offre aux visiteurs (atelier, repas a plusieurs) ; alcove close.",
        {"paravent-gauche": 90.0, "paravent-droit": 90.0, "cloison-coeur": 180.0, "porte-alcove": 180.0},
    ),
    Configuration(
        "travail-repos",
        "Coeur partage : table a gauche, couche a droite ; paravents a demi.",
        {"paravent-gauche": 45.0, "paravent-droit": 135.0, "cloison-coeur": 270.0, "porte-alcove": 180.0},
    ),
    Configuration(
        "seul",
        "Personne n'est recu ; l'habitant ouvre son alcove.",
        {"paravent-gauche": 0.0, "paravent-droit": 180.0, "cloison-coeur": 180.0, "porte-alcove": 270.0},
        alcove_ouverte=True,
    ),
]


# ---------- geometrie ----------

def _orient(a, b, c) -> float:
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def coupe(p1, p2, q1, q2, eps=1e-9) -> bool:
    """Vrai si le rayon [p1p2] touche l'obstacle [q1q2], extremites comprises.

    Un rayon qui passe exactement par un joint (fin de mur = pivot de porte)
    est arrete : dans la realite ce joint est plein. Les yeux et les cibles
    sont toujours a l'interieur des zones, jamais sur un obstacle.
    """
    d1, d2 = _orient(q1, q2, p1), _orient(q1, q2, p2)
    d3, d4 = _orient(p1, p2, q1), _orient(p1, p2, q2)
    if abs(d1) <= eps and abs(d2) <= eps:
        return False  # colineaires : le rayon longe l'obstacle sans le traverser
    oppose = lambda a, b: (a <= eps and b >= -eps) or (a >= -eps and b <= eps)
    return oppose(d1, d2) and oppose(d3, d4)


def appliquer(conf: Configuration) -> list[Panneau]:
    ps = panneaux_base()
    for p in ps:
        p.angle = conf.angles.get(p.nom, p.angle_ferme)
    return ps


def obstacles(ps: list[Panneau]):
    return murs_fixes() + [p.segment() for p in ps]


def grille(x0, x1, y0, y1, pas):
    xs = [x0 + pas / 2 + i * pas for i in range(int(round((x1 - x0) / pas)))]
    ys = [y0 + pas / 2 + j * pas for j in range(int(round((y1 - y0) / pas)))]
    return [(x, y) for x in xs for y in ys]


def vue_depuis_seuil(ps: list[Panneau], cible: str, pas=0.10) -> float:
    """Part (0..1) des couples (oeil au seuil, point de la zone cible) en vue directe."""
    yeux = grille(0.05, LARGEUR - 0.05, 0.05, SEUIL - 0.05, pas * 2)
    if cible == "alcove":
        pts = grille(0.05, LARGEUR - 0.05, Y_ALCOVE + 0.05, PROFONDEUR - 0.05, pas)
    else:
        pts = grille(0.05, LARGEUR - 0.05, Y_COEUR + 0.05, Y_ALCOVE - 0.05, pas)
    obs = obstacles(ps)
    vus = total = 0
    for o in yeux:
        for t in pts:
            total += 1
            if not any(coupe(o, t, a, b) for a, b in obs):
                vus += 1
    return vus / total if total else 0.0


def balayage_libre(ps: list[Panneau]) -> list[str]:
    """Chaque panneau doit rester dans l'enveloppe ; signale les debordements."""
    pb = []
    for p in ps:
        for x, y in p.segment():
            if x < -1e-6 or x > LARGEUR + 1e-6 or y < -1e-6 or y > PROFONDEUR + 1e-6:
                pb.append(f"{p.nom} sort de l'enveloppe ({x:.2f}, {y:.2f})")
    return pb


def face_a_face_tient() -> dict:
    besoin = 2 * PERSONNE_P + DISTANCE_CONVERSATION
    return {"profondeur_seuil_m": SEUIL, "besoin_m": round(besoin, 2),
            "marge_m": round(SEUIL - besoin, 2), "tient": SEUIL >= besoin}


def mouvements(depuis: Configuration, vers: Configuration) -> int:
    return sum(1 for k in vers.angles if abs(vers.angles[k] - depuis.angles.get(k, 0)) > 1e-6)


# Hypothese a verifier en taille reelle : une cloison pivotante legere (< 12 kg,
# pivot sur goujon, pied lest) se deplace et se verrouille par une personne seule
# en 3 minutes au plus. Ce chiffre n'est PAS mesure ; il sera chronometre au montage.
MINUTES_PAR_MOUVEMENT = 3


# ---------- rendu ----------

def svg(conf: Configuration, ps: list[Panneau], echelle=120) -> str:
    m = 30
    W, H = LARGEUR * echelle + 2 * m, PROFONDEUR * echelle + 2 * m + 60

    def P(x, y):
        return m + x * echelle, m + y * echelle

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{H:.0f}" '
           f'viewBox="0 0 {W:.0f} {H:.0f}" font-family="sans-serif">',
           '<rect width="100%" height="100%" fill="#f6f1e7"/>']
    zones = [(0, SEUIL, "#e9dcc3", "seuil 3,00 x 1,20"),
             (Y_COEUR, COEUR, "#dfe6d6", "coeur 3,00 x 2,00"),
             (Y_ALCOVE, ALCOVE, "#d9d2e6" if not conf.alcove_ouverte else "#efe6c8", "alcove 3,00 x 0,80")]
    for y, h, c, lab in zones:
        x0, y0 = P(0, y)
        out.append(f'<rect x="{x0}" y="{y0}" width="{LARGEUR*echelle}" height="{h*echelle}" fill="{c}"/>')
        out.append(f'<text x="{x0+6}" y="{y0+16}" font-size="12" fill="#555">{lab}</text>')
    for a, b in murs_fixes():
        (x1, y1), (x2, y2) = P(*a), P(*b)
        out.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#2b2b2b" stroke-width="5"/>')
    for p in ps:
        (x1, y1), (x2, y2) = P(*p.segment()[0]), P(*p.segment()[1])
        coul = "#8a3b2e" if p.nom == "porte-alcove" else "#3b5f8a"
        out.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{coul}" stroke-width="4"/>')
        out.append(f'<circle cx="{x1}" cy="{y1}" r="4" fill="{coul}"/>')
    # deux personnes au seuil
    for cy in (0.30, 0.30 + PERSONNE_P + DISTANCE_CONVERSATION):
        x0, y0 = P(1.50 - PERSONNE_L / 2, cy)
        out.append(f'<ellipse cx="{x0+PERSONNE_L*echelle/2}" cy="{y0}" rx="{PERSONNE_L*echelle/2}" '
                   f'ry="{PERSONNE_P*echelle/2}" fill="none" stroke="#666" stroke-dasharray="4 3"/>')
    yb = m + PROFONDEUR * echelle + 22
    out.append(f'<text x="{m}" y="{yb}" font-size="14" font-weight="bold">{conf.nom}</text>')
    out.append(f'<text x="{m}" y="{yb+18}" font-size="10" fill="#444">{conf.intention[:70]}</text>')
    out.append(f'<text x="{m}" y="{yb+32}" font-size="10" fill="#444">{conf.intention[70:140]}</text>')
    out.append('</svg>')
    return "\n".join(out)


def nomenclature() -> list[dict]:
    """Pieces pour la maquette au 1/10 (carton gris 2 mm), cotes en mm a l'echelle."""
    e = 100  # 1 m reel = 100 mm... au 1/10 : 1 m = 100 mm
    lignes = [
        {"piece": "plancher (seuil+coeur+alcove)", "qte": 1, "dim_mm": f"{LARGEUR*e:.0f} x {PROFONDEUR*e:.0f}"},
        {"piece": "mur lateral (h 2,40 m)", "qte": 2, "dim_mm": f"{PROFONDEUR*e:.0f} x 240"},
        {"piece": "mur du fond", "qte": 1, "dim_mm": f"{LARGEUR*e:.0f} x 240"},
        {"piece": "jambage d'entree", "qte": 2, "dim_mm": "105 x 240"},
        {"piece": "cloison fixe d'alcove", "qte": 1, "dim_mm": "210 x 240"},
    ]
    for p in panneaux_base():
        lignes.append({"piece": f"panneau {p.nom} ({p.role})", "qte": 1,
                       "dim_mm": f"{p.longueur*e:.0f} x 200", "fixation": "epingle laiton = pivot"})
    return lignes


MANQUES_TAILLE_REELLE = [
    "surface au sol libre de 3,00 x 4,00 m minimum (+0,60 m de degagement autour pour le montage)",
    "4 panneaux legers demontables : 2 x 1,20 m, 1 x 1,40 m, 1 x 0,90 m, hauteur 2,00 m, < 12 kg chacun",
    "3 segments de cloison fixe auto-portante : 1,05 m, 1,05 m (jambages), 2,10 m (alcove), h 2,40 m",
    "4 pivots a goujon sur pied leste (aucun percage du sol), 1 verrou cote alcove manoeuvrable de l'interieur",
    "un acces a l'atelier pour le montage et le demontage, et l'accord d'y laisser entrer des visiteurs",
]


@lru_cache(maxsize=1)
def verifier() -> dict:
    rapport = {"dimensions": {
        "somme_profondeurs_m": round(SEUIL + COEUR + ALCOVE, 2),
        "attendu_m": PROFONDEUR,
        "ok": abs(SEUIL + COEUR + ALCOVE - PROFONDEUR) < 1e-9,
        "coeur_m": [LARGEUR, COEUR]},
        "face_a_face": face_a_face_tient(),
        "configurations": {}}
    base = CONFIGURATIONS[0]
    for c in CONFIGURATIONS:
        ps = appliquer(c)
        n = mouvements(base, c)
        rapport["configurations"][c.nom] = {
            "alcove_ouverte_par_habitant": c.alcove_ouverte,
            "vue_seuil_vers_alcove": round(vue_depuis_seuil(ps, "alcove"), 3),
            "vue_seuil_vers_coeur": round(vue_depuis_seuil(ps, "coeur"), 3),
            "panneaux_hors_enveloppe": balayage_libre(ps),
            "mouvements_depuis_recevoir": n,
            "minutes_estimees": n * MINUTES_PAR_MOUVEMENT,
        }
    confs = rapport["configurations"]
    rapport["regles"] = {
        # Zero exact : les joints sont pleins dans coupe(), aucune tolerance
        # n'est accordee sur l'intimite.
        "alcove_invisible_si_fermee": all(v["vue_seuil_vers_alcove"] == 0.0
                                          for v in confs.values() if not v["alcove_ouverte_par_habitant"]),
        "reconfiguration_sous_une_heure_estimee": all(v["minutes_estimees"] < 60 for v in confs.values()),
        "rien_ne_deborde": all(not v["panneaux_hors_enveloppe"] for v in confs.values()),
        "deux_personnes_face_a_face": rapport["face_a_face"]["tient"],
    }
    return rapport


def main(sortie: Path) -> dict:
    (sortie / "plans").mkdir(parents=True, exist_ok=True)
    for c in CONFIGURATIONS:
        (sortie / "plans" / f"{c.nom}.svg").write_text(svg(c, appliquer(c)), encoding="utf-8")
    rapport = verifier()
    (sortie / "rapport_verification.json").write_text(
        json.dumps(rapport, ensure_ascii=False, indent=2), encoding="utf-8")
    lignes = ["# Nomenclature — maquette au 1/10 (carton gris 2 mm)", "",
              "| piece | qte | dimensions (mm) | note |", "|---|---|---|---|"]
    for l in nomenclature():
        lignes.append(f"| {l['piece']} | {l['qte']} | {l['dim_mm']} | {l.get('fixation','')} |")
    lignes += ["", "## Ce qui manque pour la taille reelle", ""] + [f"- {m}" for m in MANQUES_TAILLE_REELLE]
    (sortie / "nomenclature_1-10.md").write_text("\n".join(lignes) + "\n", encoding="utf-8")
    return rapport


if __name__ == "__main__":
    r = main(Path(__file__).resolve().parent)
    print(json.dumps(r["regles"], ensure_ascii=False, indent=2))
    for nom, v in r["configurations"].items():
        print(f"{nom:14s} alcove vue={v['vue_seuil_vers_alcove']:.3f}  coeur vu={v['vue_seuil_vers_coeur']:.3f}"
              f"  mouvements={v['mouvements_depuis_recevoir']}  ~{v['minutes_estimees']} min")
