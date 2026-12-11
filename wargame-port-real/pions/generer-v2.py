# -*- coding: utf-8 -*-
"""Les pions de la seconde partie : les icônes des types nouveaux, un index et une planche.

Lancer :  python pions/generer-v2.py
Écrit pions/v2/noirs/*.svg, pions/v2/verts/*.svg, pions/index.json et pions/planche-v2.html.
Ne touche à RIEN de ce que generer.py écrit : il lui emprunte son cadre (`pion`), ses traits et ses couleurs,
et pions/index.json reprend ses pions tels quels avant d'y ajouter les nouveaux.

Même convention que generer.py : une icône tient dans une boîte 64 × 64 et reçoit
  I = l'encre principale, A = l'accent du camp, F = le fond du pion.
"""
import importlib.util
import json
import os

ICI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("generer", os.path.join(ICI, "generer.py"))
g = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g)

trait, plein, pion, ecrire, etoile7, buste = g.trait, g.plein, g.pion, g.ecrire, g.etoile7, g.buste
CAMPS, CIEL, GENS, OR, BLANC, FEU = g.CAMPS, g.CIEL, g.GENS, g.OR, g.BLANC, g.FEU
JAUNE = "#ffd76a"
GREGEOIS = "#58c453"
EAU = "#7fb7e6"
BOIS = "#93602c"


def rond(cx, cy, r, c, extra=""):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}" {extra}/>'


def anneau(cx, cy, r, c, w=2.4):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{c}" stroke-width="{w}"/>'


def vagues(c, y=59):
    return trait(f"M5 {y} q6 -5 12 0 t12 0 t12 0 t12 0", c, 2)


def flamme(cx, cy, k, c1=FEU, c2=JAUNE):
    """Une flamme dont la pointe est en (cx, cy) ; k = sa taille (1 = 16 de haut)."""
    return (plein(f"M{cx} {cy} q{9 * k:.1f} {8 * k:.1f} {4 * k:.1f} {14 * k:.1f} q{-4 * k:.1f} {4 * k:.1f} {-8 * k:.1f} 0 q{-5 * k:.1f} {-6 * k:.1f} {4 * k:.1f} {-14 * k:.1f} Z", c1)
            + plein(f"M{cx} {cy + 6 * k:.1f} q{4 * k:.1f} {4 * k:.1f} {1.6 * k:.1f} {7 * k:.1f} q{-1.6 * k:.1f} {1.6 * k:.1f} {-3.2 * k:.1f} 0 q{-2.4 * k:.1f} {-3 * k:.1f} {1.6 * k:.1f} {-7 * k:.1f} Z", c2))


# ----------------------------------------------------------------- troupes

def i_mercenaires(I, A, F):
    # une épée louée : la lame, et la solde à côté
    return (plein("M49 6 L52 9 L24 43 L19 38 Z", I)
            + trait("M13 33 L29 49", A, 3.6)
            + trait("M19 43 L10 54", I, 4.2)
            + rond(9, 56, 3.2, A)
            + rond(44, 42, 8.5, OR, 'stroke="#9a7412" stroke-width="1.4"')
            + rond(52, 53, 6.5, OR, 'stroke="#9a7412" stroke-width="1.4"')
            + trait("M44 38 v8 M41 42 h6", "#9a7412", 1.6))


def i_garde_juree(I, A, F):
    # l'écu frappé de l'étoile à sept branches : un serment devant les Sept
    return (plein("M14 7 h36 v23 q0 21 -18 29 q-18 -8 -18 -29 Z", I)
            + trait("M19 12 h26 v18 q0 16 -13 23 q-13 -7 -13 -23 Z", A, 1.8)
            + etoile7(32, 30, 12.5, 5.2, A)
            + rond(32, 30, 2.6, F))


def i_lances_royales(I, A, F):
    # deux lances croisées derrière l'écu couronné de la garde royale
    return (trait("M6 59 L48 6 M58 59 L16 6", I, 3.2)
            + plein("M48 4 L44 13 L51 11 Z", A)
            + plein("M16 4 L13 11 L20 13 Z", A)
            + plein("M43 12 L55 15 L47 23 Z", A)
            + plein("M21 12 L9 15 L17 23 Z", I)
            + plein("M22 27 H42 V38 Q42 52 32 58 Q22 52 22 38 Z", I)
            + trait("M26 31 H38 V38 Q38 47 32 51 Q26 47 26 38 Z", A, 1.8)
            + plein("M24 24 L24 18 L28 21 L32 16 L36 21 L40 18 L40 24 Z", A))


def i_piquiers(I, A, F):
    # la haie de piques, toutes penchées du même côté
    s = ""
    for x in (7, 17, 27, 37, 47):
        s += trait(f"M{x} 58 L{x + 9} 14", I, 2.6)
        s += plein(f"M{x + 10.6:.1f} 4 L{x + 5.6:.1f} 15 L{x + 12.2:.1f} 16.4 Z", A)
    return s + plein("M4 46 h50 v4.4 h-50 Z", I)


def i_arbaletriers(I, A, F):
    return (trait("M32 12 V58", I, 4.6)
            + trait("M8 26 Q32 4 56 26", I, 4.2)
            + trait("M8 26 L32 36 L56 26", I, 1.4)
            + anneau(32, 8, 4.2, I, 2.6)
            + trait("M32 14 V36", A, 2.6)
            + plein("M32 9 L37 19 L27 19 Z", A)
            + trait("M27 47 h10", A, 3)
            + trait("M38 50 q6 3 4 8", I, 2.2))


def i_coupe_jarrets(I, A, F):
    # un poignard sous la lune
    return (plein("M44 13 L42 28 L25 46 L20 41 L37 24 Z", I)
            + trait("M14 37 L29 52", A, 3.4)
            + trait("M19 47 L10 56", I, 4.4)
            + plein("M22 4 a13 13 0 1 0 17 14 a10 10 0 0 1 -17 -14 Z", A, 'transform="rotate(-70 32 14) translate(18 -4)"')
            + rond(54, 30, 1.4, I) + rond(58, 44, 1.2, I) + rond(46, 54, 1.2, I))


def i_chasseurs_de_dragons(I, A, F):
    # le harpon barbelé et sa chaîne, sous l'aile qu'il vise
    return (plein("M34 4 L52 8 L46 12 L56 15 L48 19 L54 25 L40 22 Z", A, 'opacity="0.95"')
            + trait("M8 58 L40 20", I, 3.4)
            + plein("M46 13 L44 27 L33 18 Z", I)
            + trait("M33 30 L26 26 M38 24 L31 20", I, 2.4)
            + f'<ellipse cx="14" cy="50" rx="4.6" ry="3" fill="none" stroke="{A}" stroke-width="2.2" transform="rotate(-50 14 50)"/>'
            + f'<ellipse cx="22" cy="55" rx="4.6" ry="3" fill="none" stroke="{I}" stroke-width="2.2"/>'
            + f'<ellipse cx="31" cy="56" rx="4.6" ry="3" fill="none" stroke="{A}" stroke-width="2.2"/>'
            + f'<ellipse cx="40" cy="55" rx="4.6" ry="3" fill="none" stroke="{I}" stroke-width="2.2"/>'
            + f'<ellipse cx="49" cy="52" rx="4.6" ry="3" fill="none" stroke="{A}" stroke-width="2.2" transform="rotate(-25 49 52)"/>')


def i_culpucier(I, A, F):
    # la torche au milieu, la fourche et le gourdin de part et d'autre
    return (trait("M32 58 L13 20", I, 2.8)
            + trait("M7 16 L10 6 M13 20 L15.5 5 M19 17 L21 7 M7 16 Q13 22 19 17", I, 2.4)
            + trait("M32 58 L50 22", I, 2.8)
            + plein("M46 26 L44 12 Q50 4 56 12 L55 25 Z", A)
            + trait("M32 58 V26", I, 3.4)
            + plein("M27 20 h10 v8 h-10 Z", I)
            + flamme(32, 2, 1.2))


def i_sapeurs(I, A, F):
    # le pic et la pelle croisés, sur la fissure qu'ils ouvrent
    return (trait("M12 50 L44 14", I, 3.4)
            + trait("M26 8 Q44 6 56 22", A, 4.4)
            + trait("M52 50 L24 18", I, 3.4)
            + plein("M26 20 L15 21 L12 8 Q20 6 23 12 Z", A)
            + trait("M10 60 L20 55 L27 60 L36 54 L44 60 L54 55", I, 2.2))


def i_macons(I, A, F):
    # le mur qu'on remonte, et la truelle
    s = plein("M6 36 h52 v22 h-52 Z", I)
    s += trait("M6 43.5 h52 M6 51 h52 M19 36 v7.5 M32 36 v7.5 M45 36 v7.5 M12.5 43.5 v7.5 M25.5 43.5 v7.5 M38.5 43.5 v7.5 M51.5 43.5 v7.5 M19 51 v7 M32 51 v7 M45 51 v7", F, 1.5)
    s += plein("M44 30 h12 v6 h-12 Z", I)
    return (s + plein("M12 8 L36 14 L22 28 Z", A)
            + trait("M30 20 L40 30", I, 2.6)
            + trait("M40 30 L50 22", I, 4))


def i_guet_et_seaux(I, A, F):
    return (plein("M15 28 H49 L45 57 H19 Z", I)
            + trait("M15 28 Q32 2 49 28", I, 2.8)
            + plein("M17 28 q7.5 -6 15 0 t15 0 l-0.8 6 h-28.4 Z", EAU)
            + trait("M17.5 40 H46.5 M19 50 H45", F, 1.6)
            + plein("M54 34 q5 8 0 10 q-5 -2 0 -10 Z", EAU)
            + plein("M8 40 q4 7 0 9 q-4 -2 0 -9 Z", EAU)
            + plein("M57 50 q3 5 0 6.5 q-3 -1.5 0 -6.5 Z", EAU))


def i_pyromanciens(I, A, F):
    # le pot de terre et sa flamme verte
    return (plein("M24 26 h16 v6 Q52 40 48 52 Q45 59 32 59 Q19 59 16 52 Q12 40 24 32 Z", I)
            + plein("M21 22 h22 v5 h-22 Z", I)
            + plein("M20.5 42 Q32 37 43.5 42 Q46 50 43 54 Q32 57 21 54 Q18 50 20.5 42 Z", GREGEOIS)
            + plein(f"M32 1 q11 9 5 17 q-5 5 -10 0 q-6 -8 5 -17 Z", GREGEOIS)
            + plein("M32 9 q5 5 2 9 q-2 2 -4 0 q-3 -4 2 -9 Z", "#d6ffb0")
            + rond(27, 47, 1.6, "#d6ffb0") + rond(36, 50, 1.2, "#d6ffb0"))


# -------------------------------------------------------------- engins

def i_tour_de_siege(I, A, F):
    return (plein("M21 12 h22 l5 38 h-32 Z", I)
            + plein("M19 5 h5 v3 h4.5 v-3 h7 v3 h4.5 v-3 h5 v8 h-26 Z", I)
            + trait("M22.5 24 h19 M20.5 36 h23", F, 1.6)
            + plein("M29 40 h6 v10 h-6 Z", F)
            + trait("M43 14 L59 22", A, 3.4)
            + trait("M44 8 L59 22", A, 1.4)
            + rond(20, 54, 5.5, A) + rond(44, 54, 5.5, A) + rond(20, 54, 1.8, F) + rond(44, 54, 1.8, F))


def i_trebuchet(I, A, F):
    # le chevalet, la verge levée, le contrepoids au bout court, la fronde et sa pierre
    return (trait("M9 55 H55", I, 3.4)
            + trait("M21 55 L32 26 L43 55", I, 3)
            + trait("M26.5 41 H37.5", I, 2)
            + trait("M13 44 L53 8", I, 3.4)
            + plein("M6 42 h14 v12 h-14 Z", A)
            + trait("M53 8 L58 19", A, 1.5)
            + rond(58, 22, 3.8, I)
            + rond(32, 26.5, 2.6, F))


def i_mantelets(I, A, F):
    # le grand pavois de planches, calé, les traits plantés dedans
    return (plein("M12 12 L42 6 L48 48 L18 55 Z", I)
            + trait("M22 10.5 L28 52.5 M32 8.5 L38 50.5", F, 1.6)
            + trait("M14 26 L45 20 M16.5 41 L47 35", F, 1.4)
            + trait("M44 30 L58 56", A, 3.2)
            + trait("M18 55 L48 48", A, 2.4)
            + trait("M2 18 L17 23 M4 34 L20 37", A, 2)
            + trait("M2 18 l1 -4 M2 18 l-2 3 M4 34 l1 -4 M4 34 l-2 3", A, 1.4))


def i_scorpions_mobiles(I, A, F):
    # le scorpion de generer.py, monté sur son affût à roues
    return (f'<g transform="translate(6 -2) scale(0.8)">'
            + trait("M44 10 Q58 32 44 54", I, 4.6)
            + trait("M44 10 L16 32 L44 54", I, 1.6)
            + trait("M6 32 H52", I, 5)
            + trait("M16 32 H56", A, 2.6)
            + plein("M62 32 L53 26.5 L53 37.5 Z", A) + "</g>"
            + plein("M10 43 H52 v4.4 H10 Z", I)
            + anneau(18, 52, 6.5, I, 2.6) + anneau(44, 52, 6.5, I, 2.6)
            + trait("M18 45.5 v13 M11.5 52 h13 M44 45.5 v13 M37.5 52 h13", I, 1.4)
            + rond(18, 52, 1.8, A) + rond(44, 52, 1.8, A))


# ------------------------------------------------------------ soutiens

def i_capitaine(I, A, F):
    # le heaume empanaché
    return (buste(I)
            + plein("M22 27 Q22 12 32 12 Q42 12 42 27 L42 31 H35 V25 H29 V31 H22 Z", "#55606b")
            + plein("M32 12 Q36 0 50 3 Q43 6 44 14 Q39 9 34 14 Z", A)
            + etoile7(32, 49, 7, 3, OR))


def i_messagers(I, A, F):
    # le pli scellé qui file
    return (plein("M22 16 h34 v30 h-34 Z", I)
            + trait("M22 16 L39 33 L56 16", F, 2)
            + trait("M22 46 L34 34 M56 46 L44 34", F, 1.4)
            + rond(39, 39, 6.2, A) + rond(39, 39, 2.2, F)
            + trait("M3 22 H16 M7 31 H16 M3 40 H16", A, 3))


def i_commandant(I, A, F):
    # la bannière de bataille et le bâton de commandement
    return (trait("M16 6 V58", I, 3)
            + rond(16, 5, 3, OR)
            + plein("M18 9 H52 L43 20 L52 31 H18 Z", A)
            + etoile7(31, 20, 6.5, 2.8, OR)
            + trait("M30 54 L54 38", I, 5)
            + trait("M30 54 L34 51.3 M50 40.7 L54 38", OR, 5))


def i_septons(I, A, F):
    # l'étoile à sept branches sur sa hampe
    return (trait("M32 34 V60", I, 3.2)
            + trait("M22 60 H42", I, 3.2)
            + etoile7(32, 24, 22, 9.5, I)
            + etoile7(32, 24, 11, 4.8, A)
            + rond(32, 24, 2.4, F))


def i_eclaireurs_avances(I, A, F):
    # la longue-vue, et ce qu'elle rapporte
    return (plein("M6 47 L32 25 L39 33 L13 55 Z", I)
            + plein("M33 22 L49 9 L58 20 L42 33 Z", I)
            + trait("M31 25.5 L39.5 35", F, 1.8)
            + f'<ellipse cx="53.5" cy="14.5" rx="3" ry="7" fill="{A}" transform="rotate(-40 53.5 14.5)"/>'
            + trait("M40 46 Q50 38 60 46 Q50 54 40 46 Z", A, 2.2)
            + rond(50, 46, 3, A))


def i_avant_garde(I, A, F):
    # les chevaliers de l'avant-garde du roi : le cheval lancé, la lance à pennon, la couronne
    return (trait("M9 59 L25 7", I, 2.8)
            + plein("M25 7 L21.5 11 L26 12.5 Z", I)
            + plein("M23.5 12 L6 12 L13 18.5 L8 25 L20 23 Z", A)
            + plein("M22 59 Q19 43 27 33 Q29 23 37 17 L38 9 L43 15 Q53 19 57 31 L59 40 L53 45 L46 38 Q42 40 41 45 Q47 51 47 59 Z", I)
            + trait("M30 31 Q27 43 31 56", F, 2.2)
            + rond(46.5, 25.5, 2, F)
            + trait("M55 38.5 L57.5 37", F, 1.6)
            + plein("M45 10 L45 3 L48.5 6.5 L52 2 L55.5 6.5 L59 3 L59 10 Z", OR))


# -------------------------------------------------------------- navires

def i_galeres(I, A, F):
    s = plein("M3 34 H50 L50 44 H12 Q5 42 3 34 Z", I)
    s += plein("M50 34 L63 40 L50 44 Z", A)                       # l'éperon
    for x in (12, 20, 28, 36, 44):
        s += trait(f"M{x} 42 L{x - 7} 56", A, 2.2)                # les rames
    return (s + trait("M28 34 V10", I, 2.8)
            + plein("M14 12 H42 V17 Q28 21 14 17 Z", I)             # la voile carguée
            + plein("M28 10 l8 -2.5 l-8 -2.5 Z", A)
            + trait("M10 38 H46", F, 1.4)
            + vagues(I, 60))


def i_nefs_a_scorpions(I, A, F):
    return (plein("M6 40 H58 L49 53 H15 Z", I)
            + trait("M14 40 V22", I, 2.6)
            + plein("M16 23 Q27 30 16 37 Z", I)
            + trait("M26 40 L56 8", A, 3)                           # le carreau, braqué vers le ciel
            + plein("M60 4 L57.5 14 L50.5 7.5 Z", A)
            + trait("M32 14 Q46 18 50 32", I, 4)                    # l'arc du scorpion
            + trait("M32 14 L34 31 L50 32", I, 1.3)
            + vagues(I))


def i_cogues(I, A, F):
    return (plein("M5 34 H59 Q58 55 44 55 H20 Q6 55 5 34 Z", I)
            + trait("M10 41 H54", F, 1.5)
            + trait("M32 34 V3", I, 3)
            + plein("M16 7 H48 Q51 18 48 29 H16 Q13 18 16 7 Z", A)
            + trait("M24 7.5 V28.5 M32 7.5 V28.5 M40 7.5 V28.5", F, 1.3)
            + plein("M8 27 h8 v7 h-8 Z", I) + plein("M48 27 h8 v7 h-8 Z", I)
            + vagues(I, 61))


def i_chalands(I, A, F):
    s = plein("M4 38 H48 V50 H9 Z", I)
    s += trait("M48 38 L61 52", A, 4)                              # la rampe, abattue sur la grève
    for x in (13, 24, 35):
        s += rond(x, 28, 4.2, I) + plein(f"M{x - 5.5} 38 Q{x - 5.5} 32.5 {x} 32.5 Q{x + 5.5} 32.5 {x + 5.5} 38 Z", I)
    return (s + trait("M9 44 H44", F, 1.5)
            + trait("M20 46 L10 59 M34 46 L24 59", A, 2.2)
            + trait("M36 59 q5 -4 10 0 M50 60 H62", I, 2))


def i_brulots(I, A, F):
    return (plein("M6 40 H58 L49 53 H15 Z", I)
            + trait("M32 40 V22", I, 2.6)
            + flamme(32, 2, 2.3)
            + flamme(15, 20, 1.15)
            + flamme(49, 18, 1.3)
            + vagues(I))


def i_boutre(I, A, F):
    # la voile latine, de nuit
    return (plein("M5 41 Q32 51 59 39 L52 51 Q32 57 13 51 Z", I)
            + trait("M28 43 L36 6", I, 2.6)
            + plein("M36 6 L55 37 L14 39 Z", I, 'opacity="0.92"')
            + trait("M36 6 L27 38", F, 1.3)
            + plein("M10 4 a9.5 9.5 0 1 0 11 12 a7.4 7.4 0 0 1 -11 -12 Z", A)
            + vagues(I, 61))


def i_nef_amirale(I, A, F):
    return (plein("M3 38 H61 L53 54 H13 Z", I)
            + plein("M46 29 h13 v9 h-13 Z", I) + plein("M5 31 h9 v7 h-9 Z", I)
            + trait("M8 45 H56", OR, 2.4)
            + trait("M24 38 V8 M42 30 V12", I, 2.8)
            + plein("M26.5 11 Q44 22 26.5 34 Z", A)
            + plein("M21.5 14 Q9 24 21.5 34 Z", I)
            + plein("M44.5 15 Q56 22 44.5 28 Z", I)
            + plein("M24 1 L42 5.5 L24 10 Z", OR)                   # la grande flamme d'amiral
            + plein("M42 9 l8 2.2 l-8 2.2 Z", OR)
            + vagues(I, 61))


# ------------------------------------------------------------------ pions

# (id du type dans donnees/types-pions.json, étiquette du pion, icône, forme, teinte)
NOUVEAUX = [
    ("mercenaires", "Mercenaires", i_mercenaires, "carre", None),
    ("garde-juree", "Garde jurée", i_garde_juree, "carre", None),
    ("lances-royales", "Lances royales", i_lances_royales, "carre", None),
    ("piquiers", "Piquiers", i_piquiers, "carre", None),
    ("arbaletriers", "Arbalétriers", i_arbaletriers, "carre", None),
    ("coupe-jarrets", "Coupe-jarrets", i_coupe_jarrets, "carre", None),
    ("chasseurs-de-dragons", "Chass. de dragons", i_chasseurs_de_dragons, "carre", "ciel-accent"),
    ("bande-de-culpucier", "Culpucier", i_culpucier, "carre", None),
    ("sapeurs", "Sapeurs", i_sapeurs, "carre", None),
    ("macons", "Maçons", i_macons, "carre", None),
    ("guet-et-seaux", "Guet et seaux", i_guet_et_seaux, "carre", None),
    ("pyromanciens", "Pyromanciens", i_pyromanciens, "carre", None),
    ("tour-de-siege", "Tour de siège", i_tour_de_siege, "carre", None),
    ("trebuchet", "Trébuchet", i_trebuchet, "carre", None),
    ("mantelets", "Mantelets", i_mantelets, "carre", None),
    ("scorpions-mobiles", "Scorpions mobiles", i_scorpions_mobiles, "losange", "ciel"),
    ("capitaine-de-renom", "Capitaine", i_capitaine, "rond", "gens"),
    ("messagers", "Messagers", i_messagers, "carre", None),
    ("commandant", "Commandant", i_commandant, "carre", None),
    ("septons", "Septons", i_septons, "carre", None),
    ("eclaireurs-avances", "Écl. avancés", i_eclaireurs_avances, "carre", None),
    ("galeres", "Galères", i_galeres, "carre", None),
    ("nefs-a-scorpions", "Nefs à scorpions", i_nefs_a_scorpions, "carre", None),
    ("cogues", "Cogues", i_cogues, "carre", None),
    ("chalands", "Chalands", i_chalands, "carre", None),
    ("brulots", "Brûlots", i_brulots, "carre", None),
    ("boutre", "Boutre", i_boutre, "carre", None),
    ("nef-amirale", "Nef amirale", i_nef_amirale, "carre", None),
]
# Hors roster : des pions qui ne s'achètent pas (ils entrent en jeu par l'horloge ou par l'arbitre). Ils n'ont pas de
# fiche dans types-pions.json ; un pion les porte par son champ « pion » ("verts:avant-garde") ou par son type.
HORS_ROSTER = [
    ("avant-garde", "Avant-garde", i_avant_garde, "carre", None, "troupe", ("noirs", "verts")),
]
FAMILLES = (("troupes", "Troupes"), ("defenses", "Défenses"), ("engins", "Engins"), ("soutiens", "Soutiens"), ("navires", "Bateaux"))


def main():
    types = json.load(open(os.path.join(os.path.dirname(ICI), "donnees", "types-pions.json"), encoding="utf-8"))
    fiche = {}
    for fam, _ in FAMILLES:
        for ident, t in types[fam].items():
            if ident != "_":
                fiche[ident] = (fam, t)
    ancien = json.load(open(os.path.join(os.path.dirname(ICI), "archives", "pions-index-v1.json"), encoding="utf-8"))
    index = [dict(p, v2=False) for p in ancien["pions"]]
    faits = set()
    for ident, nom, fn, forme, teinte in NOUVEAUX:
        fam, t = fiche[ident]           # un type inconnu du roster arrête tout : pas d'icône orpheline
        for camp in t["camps"]:
            c = CAMPS[camp]
            accent = CIEL[camp]["bord"] if teinte in ("ciel", "ciel-accent") else GENS[camp]["bord"] if teinte == "gens" else c["bord"]
            rel = f"v2/{camp}/{ident}.svg"
            ecrire(os.path.join(ICI, rel), pion(camp, nom, fn(c["encre"], accent, c["fond2"]), forme, ciel=teinte == "ciel", gens=teinte == "gens"))
            index.append({"id": f"{camp}:{ident}", "camp": camp, "famille": fam, "type": ident, "nom": nom, "fichier": rel, "v2": True})
        faits.add(ident)
    for ident, nom, fn, forme, teinte, fam, camps in HORS_ROSTER:
        for camp in camps:
            c = CAMPS[camp]
            rel = f"v2/{camp}/{ident}.svg"
            ecrire(os.path.join(ICI, rel), pion(camp, nom, fn(c["encre"], c["bord"], c["fond2"]), forme))
            index.append({"id": f"{camp}:{ident}", "camp": camp, "famille": fam, "type": ident, "nom": nom, "fichier": rel, "v2": True, "hors_roster": True})
    # L'archive v1 ne contient pas forcément les ajouts v2 plus récents : conserver l'index courant,
    # remplacer en place les pions qu'on régénère, puis ajouter les nouveaux.
    actuels = json.load(open(os.path.join(ICI, "index.json"), encoding="utf-8"))
    regeneres = {p["id"]: p for p in index if p.get("v2")}
    index = [regeneres.pop(p["id"], p) for p in actuels.get("pions", [])]
    index.extend(regeneres.values())
    # tout type achetable doit avoir une icône dans chacun de ses camps
    manque = []
    for ident, (fam, t) in fiche.items():
        for camp in t["camps"]:
            if not any(p["camp"] == camp and (p["type"] == ident or p["id"] == f"{camp}:{ident}") for p in index):
                manque.append(f"{camp}:{ident}")
    if manque:
        raise SystemExit("Sans icône : " + ", ".join(manque))

    ecrire(os.path.join(ICI, "index.json"), json.dumps({
        "_lisez_moi": "Les pions de la seconde partie : ceux de index.json repris tels quels (v2 : false), plus les types nouveaux (v2 : true, dans pions/v2/). "
                      "Engendré par generer-v2.py : ne rien écrire ici à la main.",
        "camps": ancien["camps"], "pions": index}, ensure_ascii=False, indent=1) + "\n")

    blocs = ""
    for titre, camp in (("Les Noirs", "noirs"), ("Les Verts", "verts")):
        blocs += f"<h2>{titre}</h2>"
        for fam, lib in FAMILLES:
            cases = ""
            for p in index:
                if p["camp"] != camp or not p.get("v2") or p["famille"] != fam:
                    continue
                t = fiche[p["type"]][1]
                prix = next((f"{str(t[k]).replace('.', ',')} pt{'s' if t[k] > 1 else ''}{' / ' + k[9:] if k != 'prix' else ''}" for k in t if k == "prix" or k.startswith("prix_par_")), "")
                cases += (f'<figure><div class="paire"><img src="{p["fichier"]}" alt="{p["nom"]}"><img class="petit" src="{p["fichier"]}" alt=""></div>'
                          f'<figcaption><b>{t["nom"]}</b><span>{prix}</span></figcaption></figure>')
            if cases:
                blocs += f"<h3>{lib}</h3><div class='rang'>{cases}</div>"
        deja = "".join(f'<img class="moyen" src="{p["fichier"]}" alt="{p["nom"]}" title="{p["nom"]}">' for p in index if p["camp"] == camp and not p.get("v2"))
        blocs += f"<h3>Déjà là (generer.py), pour comparer</h3><div class='rang'>{deja}</div>"
    n = sum(1 for p in index if p.get("v2"))
    ecrire(os.path.join(ICI, "planche-v2.html"), f"""<!doctype html><html lang="fr"><meta charset="utf-8"><title>Planche des pions — seconde partie</title>
<style>body{{margin:24px;background:#c9b48a;font-family:Georgia,serif;color:#2a2116}}h1{{margin:0 0 4px}}h2{{margin:26px 0 0}}
h3{{margin:14px 0 6px;font-size:14px;font-weight:400;font-style:italic}}.rang{{display:flex;flex-wrap:wrap;gap:14px 16px}}
figure{{margin:0;width:156px}}.paire{{display:flex;align-items:flex-end;gap:5px}}img{{width:110px;height:110px;filter:drop-shadow(0 2px 2px #0006)}}
img.petit{{width:40px;height:40px}}img.moyen{{width:56px;height:56px}}figcaption{{font-size:12.5px;line-height:1.25;margin-top:4px}}figcaption span{{display:block;opacity:.75}}</style>
<h1>Planche des pions — seconde partie</h1><p>{n} pions nouveaux ({len(faits)} types). À côté de chacun, sa taille réduite, telle qu'on la verra carte dézoomée.</p>{blocs}</html>
""")
    print(n, "pions nouveaux,", len(index), "pions à l'index")


if __name__ == "__main__":
    main()
