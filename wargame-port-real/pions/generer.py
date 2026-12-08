# -*- coding: utf-8 -*-
"""Engendre un SVG par pion, un index JSON et une planche d'aperçu.

Lancer :  python pions/generer.py
Tout ce qui est dans pions/noirs, pions/verts, pions/dragons, pions/personnes,
index.json et planche.html est réécrit entièrement : on règle ICI, pas là-bas.

Une icône est dessinée dans une boîte 64 × 64. Trois couleurs lui sont passées :
  I = l'encre principale de l'icône, A = l'accent du camp, F = le fond du pion.
"""
import json
import math
import os

ICI = os.path.dirname(os.path.abspath(__file__))

CAMPS = {
    "noirs": {"fond": "#1b1b20", "fond2": "#2a2a31", "bord": "#b3261e", "encre": "#ece5d3", "bande": "#b3261e", "texte": "#fff4e6"},
    "verts": {"fond": "#1d3a29", "fond2": "#28503a", "bord": "#c9a227", "encre": "#f1e8cc", "bande": "#c9a227", "texte": "#1a1a12"},
}
# Le ciel : les dragons et ce qui les abat (les batteries de scorpions) portent une teinte voisine de celle du camp,
# pour qu'on sépare d'un coup d'œil la bataille de l'air de celle du sol. Les mêmes teintes que les taches de la carte.
CIEL = {
    "noirs": {"bord": "#c2408f", "bande": "#c2408f"},
    "verts": {"bord": "#1c86a8", "bande": "#1c86a8", "texte": "#f3fbff"},
}
# Les personnes clés : une troisième teinte par camp, ni celle du sol ni celle du ciel.
GENS = {
    "noirs": {"bord": "#8a5cd6", "bande": "#8a5cd6"},
    "verts": {"bord": "#b7cf3f", "bande": "#b7cf3f", "texte": "#1a1a12"},
}
OR = "#d9a92b"
BLANC = "#f6f4ec"
FEU = "#e8742a"


def trait(d, c, w=3, extra=""):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def plein(d, c, extra=""):
    return f'<path d="{d}" fill="{c}" {extra}/>'


# ----------------------------------------------------------------- troupes

def i_chevaliers(I, A, F):
    return (trait("M10 56 L50 10", I, 3.2)
            + plein("M50 10 L44 12.5 L47.5 15.5 Z", I)
            + plein("M44.5 16.5 L30 14 L38 24 Z", A)
            + plein("M32 30 h20 v9 q0 13 -10 18 q-10 -5 -10 -18 Z", I)
            + trait("M42 32 v22 M33 40 h18", F, 2.4))


def i_hommes_d_armes(I, A, F):
    return (plein("M17 14 h30 v16 q0 19 -15 25 q-15 -6 -15 -25 Z", I)
            + plein("M30.3 5 h3.4 v40 h-3.4 Z", A)
            + plein("M32 2 l2.4 4 h-4.8 Z", A)
            + plein("M23 44 h18 v3.4 h-18 Z", A)
            + plein("M30.3 47 h3.4 v8 h-3.4 Z", A)
            + f'<circle cx="32" cy="57.5" r="3" fill="{A}"/>')


def i_archers(I, A, F):
    return (trait("M22 7 Q50 32 22 57", I, 4)
            + trait("M22 7 L22 57", I, 1.4)
            + trait("M10 32 L50 32", A, 2.6)
            + plein("M57 32 L47 26.5 L47 37.5 Z", A)
            + trait("M10 32 l-5 -5 M10 32 l-5 5 M14 32 l-5 -5 M14 32 l-5 5", A, 1.8))


def i_levees(I, A, F):
    s = ""
    for x in (14, 32, 50):
        s += trait(f"M32 58 L{x} 14", I, 2.8)
        dx = (x - 32) / 44.0 * 8
        s += plein(f"M{x - dx:.1f} 5 L{x - 3.6:.1f} 15 L{x + 3.6:.1f} 15 Z", A)
    return s + plein("M22 44 h20 v4 h-20 Z", I)


def i_armee(I, A, F):
    """Une armée entière (carte du royaume) : la bannière et trois écus."""
    s = trait("M32 40 V5", I, 3) + plein("M33.5 6 h20 l-5.5 7 l5.5 7 h-20 Z", A)
    for x in (9, 27, 45):
        s += plein(f"M{x} 40 h10 v8 q0 6 -5 9 q-5 -3 -5 -9 Z", I)
    return s


def i_marins(I, A, F):
    return (f'<circle cx="32" cy="11" r="5" fill="none" stroke="{I}" stroke-width="3"/>'
            + trait("M32 16 V54", I, 4)
            + trait("M21 25 H43", I, 3.4)
            + trait("M10 38 Q12 54 32 54 Q52 54 54 38", I, 4)
            + plein("M4 42 L11 30 L16 43 Z", A)
            + plein("M60 42 L53 30 L48 43 Z", A))


def i_manteaux_d_or(I, A, F):
    return (trait("M32 4 V60", I, 2.4)
            + plein("M32 1 l3.4 8 h-6.8 Z", I)
            + plein("M22 14 Q32 21 42 14 L54 54 Q32 62 10 54 Z", OR)
            + trait("M26 22 L21 55 M38 22 L43 55", "#9a7412", 1.6)
            + f'<circle cx="32" cy="17" r="3.4" fill="{BLANC}" stroke="#9a7412" stroke-width="1"/>')


def i_garde_de_maison(I, A, F):
    return (plein("M23 58 L25.5 24 h13 L41 58 Z", I)
            + plein("M21 18 h4.5 v3 h4 v-3 h5 v3 h4 v-3 h4.5 v7 h-22 Z", I)
            + plein("M29.5 58 v-11 q2.5 -4 5 0 v11 Z", F)
            + plein("M31 30 h2 v6 h-2 Z", F)
            + plein("M32 2 Q39 9 35 15 Q32 18 29 15 Q25 9 32 2 Z", FEU)
            + plein("M32 8 Q35 11 33.4 14 Q32 15.4 30.6 14 Q29 11 32 8 Z", "#ffd76a"))


def i_garde_royale(I, A, F):
    return (plein("M15 10 h34 v20 q0 20 -17 27 q-17 -7 -17 -27 Z", BLANC)
            + trait("M15 10 h34 v20 q0 20 -17 27 q-17 -7 -17 -27 Z", "#b9b6a6", 1.6)
            + plein("M21 36 L18 21 L26 28 L32 17 L38 28 L46 21 L43 36 Z", OR)
            + plein("M21 38 h22 v3.4 h-22 Z", OR)
            + f'<circle cx="18" cy="20" r="2" fill="{OR}"/><circle cx="32" cy="16" r="2" fill="{OR}"/><circle cx="46" cy="20" r="2" fill="{OR}"/>')


def i_milice(I, A, F):
    return (f'<g transform="rotate(-38 32 34)">'
            + plein("M30.4 12 h3.2 v46 h-3.2 Z", I)
            + plein("M23 7 h18 v10 h-18 Z", I) + "</g>"
            + f'<g transform="rotate(38 32 34)">'
            + plein("M30.4 12 h3.2 v46 h-3.2 Z", I)
            + plein("M33.6 9 q17 5 0 22 Z", A) + "</g>")


def i_eclaireurs(I, A, F):
    return (plein("M19 59 L22 41 Q19 28 28 18 L25 6 L34 13 Q46 16 51 30 L58 45 L51 52 L42 43 Q35 46 37 59 Z", I)
            + f'<circle cx="38" cy="25" r="2.4" fill="{F}"/>'
            + trait("M28 18 Q22 30 23 42", F, 1.6)
            + trait("M51 47 l3 -3", F, 1.6)
            + trait("M6 20 H17 M4 30 H15 M6 40 H15", A, 2.8))


def i_barques(I, A, F):
    return (plein("M5 33 H59 Q51 51 32 51 Q13 51 5 33 Z", I)
            + trait("M14 39 H50", F, 1.6)
            + trait("M25 31 L11 56 M39 31 L53 56", A, 3)
            + plein("M11 56 l-4 6 l8 -2 Z", A) + plein("M53 56 l4 6 l-8 -2 Z", A)
            + f'<circle cx="32" cy="18" r="6" fill="{I}"/>' + plein("M24 33 Q24 25 32 25 Q40 25 40 33 Z", I)
            + trait("M3 60 q5 -4 10 0 M51 60 q5 -4 10 0", I, 1.8))


# -------------------------------------------------- défenses, engins, mer

def i_scorpions(I, A, F):
    return (trait("M28 35 L17 58 M28 35 L39 58", I, 3)
            + trait("M44 10 Q58 32 44 54", I, 4)
            + trait("M44 10 L16 32 L44 54", I, 1.4)
            + trait("M6 32 H52", I, 4.4)
            + trait("M16 32 H56", A, 2.2)
            + plein("M62 32 L53 26.5 L53 37.5 Z", A))


def i_chaine(I, A, F):
    s = ""
    for k, x in enumerate((13, 26, 39, 52)):
        c = I if k % 2 == 0 else A
        ry = 6 if k % 2 == 0 else 9
        rx = 9 if k % 2 == 0 else 5.5
        s += f'<ellipse cx="{x}" cy="26" rx="{rx}" ry="{ry}" fill="none" stroke="{c}" stroke-width="3.4"/>'
    return s + trait("M4 46 q7 -6 14 0 t14 0 t14 0 t14 0", A, 2.4) + trait("M4 54 q7 -6 14 0 t14 0 t14 0 t14 0", A, 2.4)


def i_escadre(I, A, F):
    return (plein("M6 40 H58 L49 53 H15 Z", I)
            + trait("M32 40 V6", I, 2.8)
            + plein("M34.5 9 Q56 22 34.5 36 Z", A)
            + plein("M29.5 13 Q13 24 29.5 36 Z", I)
            + plein("M32 6 l9 2.5 l-9 2.5 Z", A)
            + trait("M5 59 q6 -5 12 0 t12 0 t12 0 t12 0", I, 2))


def i_echelles(I, A, F):
    s = trait("M23 5 L17 59 M41 5 L47 59", I, 3.4)
    for k in range(6):
        y = 13 + k * 8
        e = 9.4 + k * 1.0
        s += trait(f"M{32 - e:.1f} {y} H{32 + e:.1f}", A, 2.8)
    return s


def i_belier(I, A, F):
    return (trait("M8 12 H56 M12 12 L5 58 M52 12 L59 58", I, 3.2)
            + trait("M19 12 V30 M41 12 V30", A, 1.8)
            + plein("M7 30 h40 a5.5 5.5 0 0 1 0 11 h-40 a5.5 5.5 0 0 1 0 -11 Z", I)
            + f'<circle cx="52" cy="35.5" r="8" fill="{A}"/>'
            + trait("M14 30 v11 M24 30 v11 M34 30 v11", F, 1.6))


def i_reseau(I, A, F):
    return (trait("M5 32 Q32 6 59 32 Q32 58 5 32 Z", I, 3.2)
            + f'<circle cx="32" cy="32" r="10" fill="{A}"/>'
            + f'<circle cx="32" cy="32" r="4.4" fill="{F}"/>'
            + trait("M32 5 v6 M14 11 l3.5 5 M50 11 l-3.5 5", I, 2.2))


# ----------------------------------------------------------------- dragons

def i_dragon(I, A, F, chaine=False):
    aile_g = "M28 22 L16 13 L2 30 L9 31 L5 39 L13 37 L11 45 L19 41 L20 48 L28 38 Z"
    aile_d = "M36 22 L48 13 L62 30 L55 31 L59 39 L51 37 L53 45 L45 41 L44 48 L36 38 Z"
    s = (plein(aile_g, I, 'opacity="0.9"') + plein(aile_d, I, 'opacity="0.9"')
         + trait("M27 24 L16 13 M27 25 L9 31 M27 27 L13 37 M27 30 L19 41", F, 1.1)
         + trait("M37 24 L48 13 M37 25 L55 31 M37 27 L51 37 M37 30 L45 41", F, 1.1)
         + trait("M32 40 Q37 50 30 56", I, 4)
         + plein("M30 53 L24 61 L34 59 Z", I)
         + f'<ellipse cx="32" cy="30" rx="5.6" ry="12.5" fill="{I}"/>'
         + plein("M32 3 L37.5 12 L34.5 19 h-5 L26.5 12 Z", I)
         + trait("M28 11 L23 6 M36 11 L41 6", I, 2)
         + f'<circle cx="30" cy="11.5" r="1.1" fill="{F}"/><circle cx="34" cy="11.5" r="1.1" fill="{F}"/>')
    if chaine:
        s += (f'<circle cx="32" cy="21" r="7.5" fill="none" stroke="{A}" stroke-width="2.6"/>'
              + f'<ellipse cx="42" cy="50" rx="4" ry="2.6" fill="none" stroke="{A}" stroke-width="2"/>'
              + f'<ellipse cx="48" cy="54" rx="2.6" ry="4" fill="none" stroke="{A}" stroke-width="2"/>'
              + f'<ellipse cx="54" cy="58" rx="4" ry="2.6" fill="none" stroke="{A}" stroke-width="2"/>')
    return s


def i_dragon_enchaine(I, A, F):
    return i_dragon(I, A, F, chaine=True)


# --------------------------------------------------------------- personnes

def buste(I, cx=32, k=1.0, y=0):
    r = 8.5 * k
    return (f'<circle cx="{cx}" cy="{26 * k + y + (1 - k) * 30:.1f}" r="{r:.1f}" fill="{I}"/>'
            + plein(f"M{cx - 18 * k:.1f} 59 Q{cx - 18 * k:.1f} {39 + (1 - k) * 12 + y:.1f} {cx} {39 + (1 - k) * 12 + y:.1f} "
                    f"Q{cx + 18 * k:.1f} {39 + (1 - k) * 12 + y:.1f} {cx + 18 * k:.1f} 59 Z", I))


def i_aegon(I, A, F):
    return (buste(I) + plein("M21 16 L18 3 L26 9 L32 1 L38 9 L46 3 L43 16 Z", OR)
            + f'<circle cx="32" cy="11" r="1.8" fill="#b3261e"/>')


def etoile7(cx, cy, R, r, c):
    pts = []
    for k in range(14):
        a = -math.pi / 2 + k * math.pi / 7
        rr = R if k % 2 == 0 else r
        pts.append(f"{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{c}"/>'


def i_alicent(I, A, F):
    return (buste(I) + plein("M22 24 Q20 8 32 8 Q44 8 42 24 L46 40 L40 38 Q41 20 32 18 Q23 20 24 38 L18 40 Z", "#3f8f5c")
            + etoile7(32, 49, 7.5, 3.2, OR))


def i_otto(I, A, F):
    return (buste(I) + trait("M19 43 Q32 57 45 43", OR, 3)
            + plein("M32 47 l-4.5 4 v4.5 l2.2 -1.6 l2.3 3 l2.3 -3 l2.2 1.6 v-4.5 Z", OR)
            + plein("M23 18 Q32 9 41 18 L41 21 H23 Z", "#55606b"))


def i_helaena(I, A, F):
    return (buste(I)
            + plein("M48 12 q8 -9 11 -1 q1 6 -9 6 Z", "#7fb7e6") + plein("M46 12 q-8 -9 -11 -1 q-1 6 9 6 Z", "#7fb7e6")
            + plein("M48 16 q7 3 5 8 q-4 2 -6 -6 Z", "#a9d2f2") + plein("M46 16 q-7 3 -5 8 q4 2 6 -6 Z", "#a9d2f2")
            + trait("M47 8 V24", "#20303f", 1.8))


def i_enfants(I, A, F):
    return buste(I, 21, 0.62, 2) + buste(I, 43, 0.62, 2) + trait("M29 46 H35", A, 2.6)


def i_larys(I, A, F):
    return (buste(I, 27) + trait("M52 58 V22 q0 -8 -7 -8", A, 3.4)
            + f'<circle cx="54" cy="9" r="2.6" fill="#ffd76a"/>' + trait("M54 4 v-2 M59 9 h2 M57.6 5.4 l1.6 -1.6", "#ffd76a", 1.3))


def i_tresor(I, A, F):
    return (plein("M9 31 h46 v24 h-46 Z", "#7a4f24") + plein("M9 31 Q9 13 32 13 Q55 13 55 31 Z", "#93602c")
            + trait("M9 31 h46 M19 14.5 V55 M45 14.5 V55", "#3a2410", 2.2)
            + plein("M27.5 27 h9 v11 h-9 Z", OR) + f'<circle cx="32" cy="31.5" r="1.7" fill="#3a2410"/>'
            + f'<circle cx="22" cy="10" r="3.6" fill="{OR}"/><circle cx="31" cy="7" r="3.6" fill="{OR}"/><circle cx="40" cy="10" r="3.6" fill="{OR}"/>')


def i_rhaenyra(I, A, F):
    return (buste(I) + plein("M22 15 L20 5 L27 10 L32 3 L37 10 L44 5 L42 15 Z", OR)
            + plein("M23 22 Q20 40 16 46 L22 44 Q25 34 25 24 Z", "#e9e3cf") + plein("M41 22 Q44 40 48 46 L42 44 Q39 34 39 24 Z", "#e9e3cf"))


def i_daemon(I, A, F):
    return (buste(I, 27) + plein("M50.4 4 h3.2 v38 h-3.2 Z", "#3d3d46") + plein("M52 1 l2.2 4 h-4.4 Z", "#3d3d46")
            + plein("M45 42 h14 v3 h-14 Z", A) + plein("M50.4 45 h3.2 v9 h-3.2 Z", A)
            + trait("M50.4 8 V40", "#8a8a96", 1))


# ------------------------------------------------------------------ pions

TROUPES = [
    # (dossier/camp, id, nom, type de donnees/types-pions.json, icône)
    ("noirs", "chevaliers", "Chevaliers", "chevaliers", i_chevaliers),
    ("noirs", "hommes-d-armes", "Hommes d'armes", "hommes-d-armes", i_hommes_d_armes),
    ("noirs", "archers", "Archers", "archers", i_archers),
    ("noirs", "levees", "Levées", "levees", i_levees),
    ("noirs", "armee", "Armée", "armee", i_armee),
    ("noirs", "marins-armes", "Marins armés", "marins-armes", i_marins),
    ("noirs", "garde-de-maison", "Garde de maison", "garde-de-maison", i_garde_de_maison),
    ("noirs", "escadre", "Escadre", "escadre", i_escadre),
    ("noirs", "eclaireurs", "Éclaireurs", "eclaireurs", i_eclaireurs),
    ("noirs", "barques", "Barques", "barques", i_barques),
    ("noirs", "echelles", "Échelles", None, i_echelles),
    ("noirs", "belier", "Bélier", None, i_belier),
    ("noirs", "reseau", "Réseau", "reseau", i_reseau),
    ("verts", "manteaux-d-or", "Manteaux d'or", "manteaux-d-or", i_manteaux_d_or),
    ("verts", "garde-royale", "Garde Royale", "garde-royale", i_garde_royale),
    ("verts", "garde-de-maison", "Garde de maison", "garde-de-maison", i_garde_de_maison),
    ("verts", "hommes-d-armes", "Hommes d'armes", "hommes-d-armes", i_hommes_d_armes),
    ("verts", "archers", "Archers", "archers", i_archers),
    ("verts", "levees", "Levées", "levees", i_levees),
    ("verts", "armee", "Armée", "armee", i_armee),
    ("verts", "milice-urbaine", "Milice urbaine", "milice-urbaine", i_milice),
    ("verts", "batterie-de-scorpions", "Scorpions", "batterie-de-scorpions", i_scorpions),
    ("verts", "chaine-du-port", "Chaîne du port", None, i_chaine),
    ("verts", "escadre", "Escadre", "escadre", i_escadre),
    ("verts", "eclaireurs", "Éclaireurs", "eclaireurs", i_eclaireurs),
    ("verts", "barques", "Barques", "barques", i_barques),
    ("verts", "reseau", "Réseau", "reseau", i_reseau),
]

DRAGONS = [
    # (camp, id, nom, couleur de la bête, enchaîné)
    ("noirs", "syrax", "Syrax", "#e6c41f", False),
    ("noirs", "caraxes", "Caraxès", "#d6332b", False),
    ("noirs", "vermithor", "Vermithor", "#b58a4a", False),
    ("noirs", "aile-d-argent", "Aile-d'Argent", "#d3dae1", False),
    ("noirs", "fumee-des-mers", "Fumée-des-Mers", "#9db4c9", False),
    ("noirs", "voleur-de-moutons", "Voleur-de-Moutons", "#8f6c48", False),
    ("verts", "vhagar", "Vhagar", "#93a558", False),
    ("verts", "dreamfyre", "Dreamfyre", "#86bdea", False),
    ("verts", "dragon-enchaine", "Dragon à la chaîne", "#a7a7a7", True),
]

PERSONNES = [
    ("noirs", "rhaenyra", "Rhaenyra", i_rhaenyra),
    ("noirs", "daemon", "Daemon", i_daemon),
    ("verts", "aegon-ii", "Aegon II", i_aegon),
    ("verts", "alicent", "Alicent", i_alicent),
    ("verts", "otto", "Otto", i_otto),
    ("verts", "helaena", "Helaena", i_helaena),
    ("verts", "enfants-royaux", "Les enfants", i_enfants),
    ("verts", "larys", "Larys", i_larys),
    ("verts", "tresor", "Le trésor", i_tresor),
]


def pion(camp, nom, icone, forme="carre", ciel=False, gens=False):
    """Un pion de 120 × 120. `forme` : carre (troupe), rond (personne), losange (dragon, batterie de scorpions).
    `ciel` : aux teintes du ciel (CIEL) plutôt qu'à celles du camp."""
    c = {**CAMPS[camp], **(CIEL[camp] if ciel else GENS[camp] if gens else {})}
    taille = 11.5 if len(nom) <= 14 else (10 if len(nom) <= 17 else 9)
    serre = 'textLength="96" lengthAdjust="spacingAndGlyphs" ' if (forme == "losange" and len(nom) > 12) else ""
    if forme == "rond":
        cadre = (f'<circle cx="60" cy="60" r="56" fill="{c["fond"]}" stroke="{c["bord"]}" stroke-width="5"/>'
                 f'<circle cx="60" cy="60" r="49.5" fill="{c["fond2"]}" stroke="{c["bord"]}" stroke-width="1" opacity="0.9"/>')
        bande = (f'<path d="M14.6 88 H105.4 A56 56 0 0 1 14.6 88 Z" fill="{c["bande"]}"/>')
        ty, ix, iy, k = 101, 30, 16, 0.94
    elif forme == "losange":
        cadre = (f'<path d="M60 3 L117 60 L60 117 L3 60 Z" fill="{c["fond"]}" stroke="{c["bord"]}" stroke-width="5" stroke-linejoin="round"/>'
                 f'<path d="M60 12 L108 60 L60 108 L12 60 Z" fill="{c["fond2"]}" stroke="{c["bord"]}" stroke-width="1" opacity="0.9"/>')
        bande = (f'<path d="M33 87 H87 L60 114 Z" fill="{c["bande"]}"/>'
                 f'<rect x="8" y="76" width="104" height="17" rx="4" fill="{c["bande"]}"/>')
        ty, ix, iy, k = 88.6, 24.8, 8, 1.1
    else:
        cadre = (f'<rect x="3" y="3" width="114" height="114" rx="13" fill="{c["fond"]}" stroke="{c["bord"]}" stroke-width="5"/>'
                 f'<rect x="10" y="10" width="100" height="100" rx="8" fill="{c["fond2"]}" stroke="{c["bord"]}" stroke-width="1" opacity="0.9"/>')
        bande = f'<path d="M5.5 90 H114.5 V104 a10.5 10.5 0 0 1 -10.5 10.5 H16 a10.5 10.5 0 0 1 -10.5 -10.5 Z" fill="{c["bande"]}"/>'
        ty, ix, iy, k = 106.4, 18.7, 6.5, 1.29      # icône agrandie de 13 % : une armée se reconnaît de loin
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="{nom}">\n'
            f'<title>{nom}</title>\n{cadre}\n{bande}\n'
            f'<g transform="translate({ix} {iy}) scale({k})">{icone}</g>\n'
            f'<text x="60" y="{ty}" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-size="{taille}" '
            f'font-weight="700" letter-spacing="0.3" {serre}fill="{c["texte"]}">{nom}</text>\n</svg>\n')


def ecrire(chemin, texte):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="\n") as f:
        f.write(texte)


def main():
    index = []
    for camp, ident, nom, typ, fn in TROUPES:
        c = CAMPS[camp]
        rel = f"{camp}/{ident}.svg"
        if fn is i_scorpions:   # une batterie se bat contre le ciel : losange et teinte du ciel, comme un dragon
            ecrire(os.path.join(ICI, rel), pion(camp, nom, fn(c["encre"], CIEL[camp]["bord"], c["fond2"]), "losange", ciel=True))
        else:
            ecrire(os.path.join(ICI, rel), pion(camp, nom, fn(c["encre"], c["bord"], c["fond2"])))
        index.append({"id": f"{camp}:{ident}", "camp": camp, "famille": "troupe", "type": typ, "nom": nom, "fichier": rel})
    for camp, ident, nom, couleur, chaine in DRAGONS:
        c = CAMPS[camp]
        rel = f"dragons/{ident}.svg"
        ecrire(os.path.join(ICI, rel), pion(camp, nom, i_dragon(couleur, CIEL[camp]["bord"] if camp == "verts" else "#ece5d3", c["fond2"], chaine), "losange", ciel=True))
        index.append({"id": f"dragon:{ident}", "camp": camp, "famille": "dragon", "type": "dragon-enchaine" if chaine else "dragon",
                      "nom": nom, "couleur": couleur, "fichier": rel})
    for camp, ident, nom, fn in PERSONNES:
        c = CAMPS[camp]
        rel = f"personnes/{ident}.svg"
        ecrire(os.path.join(ICI, rel), pion(camp, nom, fn(c["encre"], GENS[camp]["bord"], c["fond2"]), "rond", gens=True))
        index.append({"id": f"personne:{ident}", "camp": camp, "famille": "personne", "type": "tresor" if ident == "tresor" else "personne",
                      "nom": nom, "fichier": rel})

    ecrire(os.path.join(ICI, "index.json"), json.dumps({
        "_lisez_moi": "Un SVG par pion, 120 × 120. Carré = troupe ou navire ; losange aux teintes du ciel = dragon ou batterie de scorpions ; rond = personne. "
                      "Engendré par generer.py : ne rien écrire ici à la main.",
        "camps": {k: {"fond": v["fond"], "bord": v["bord"]} for k, v in CAMPS.items()},
        "pions": index}, ensure_ascii=False, indent=1) + "\n")

    blocs = ""
    for titre, filtre in (("Les Noirs", "noirs"), ("Les Verts", "verts")):
        blocs += f"<h2>{titre}</h2>"
        for fam, lib in (("dragon", "Dragons"), ("troupe", "Troupes, engins, navires"), ("personne", "Personnes")):
            cases = "".join(f'<figure><img src="{p["fichier"]}" alt="{p["nom"]}"><img class="petit" src="{p["fichier"]}" alt=""></figure>'
                            for p in index if p["camp"] == filtre and p["famille"] == fam)
            blocs += f"<h3>{lib}</h3><div class='rang'>{cases}</div>"
    ecrire(os.path.join(ICI, "planche.html"), f"""<!doctype html><html lang="fr"><meta charset="utf-8"><title>Planche des pions</title>
<style>body{{margin:24px;background:#c9b48a;font-family:Georgia,serif;color:#2a2116}}h1{{margin:0 0 4px}}h2{{margin:26px 0 0}}
h3{{margin:12px 0 6px;font-size:14px;font-weight:400;font-style:italic}}.rang{{display:flex;flex-wrap:wrap;gap:14px}}
figure{{margin:0;display:flex;align-items:flex-end;gap:5px}}img{{width:110px;height:110px;filter:drop-shadow(0 2px 2px #0006)}}
img.petit{{width:40px;height:40px}}</style>
<h1>Planche des pions</h1><p>{len(index)} pions. À côté de chacun, sa taille réduite, telle qu'on la verra carte dézoomée.</p>{blocs}</html>
""")
    print(len(index), "pions écrits")


if __name__ == "__main__":
    main()
