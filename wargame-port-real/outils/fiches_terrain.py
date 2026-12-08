#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Écrit donnees/fiches-terrain.json : une fiche courte par secteur et par repère important.

    python outils/fiches_terrain.py

Tout vient des données de carte (donnees/secteurs.json, fond.json, reperes.json, types-pions.json) :
surfaces, altitudes, liens entre secteurs, épaisseur de la courtine, quais, largeur de la Néra mesurée
sur le polygone d'eau, portées de tir des fiches de troupes. Ce qui n'est PAS dans les données et que la
fiche avance quand même est listé dans « estime » : le conseiller et le joueur savent ainsi ce qui est sûr.
"""
import io, json, math, os

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lire = lambda rel: json.load(io.open(os.path.join(RACINE, rel), encoding='utf-8'))
S = lire('donnees/secteurs.json'); F = lire('donnees/fond.json'); REP = lire('donnees/reperes.json')['reperes']
T = lire('donnees/types-pions.json')
secteurs = {s['id']: s for s in S['secteurs']}
mur = S['muraille']
EPAISSEUR = F['rempart']['epaisseur_m']
PORTEE_ARC = T['troupes']['archers']['tir']['portee_m']
PORTEE_SCORPION = T['defenses']['batterie-de-scorpions']['tir']['portee_m']
HAUTEUR_MUR = "8 à 10 m"       # ESTIMÉ : aucune hauteur de courtine dans les données
PAR = {'artere': 'une artère', 'rue': 'des rues', 'ruelle': 'des ruelles', 'porte': 'une porte', 'route': 'une route',
       'chemin': 'un chemin', 'greve': 'la grève', 'quai': 'un quai', 'eau': "l'eau"}


def dist_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy or 1e-9
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def dist_mur(p):
    return min(dist_seg(p, mur[i - 1], mur[i]) for i in range(len(mur)))


def largeur_eau(x, poly):
    """Largeur du polygone d'eau à l'abscisse x (du nord au sud)."""
    ys = []
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        if (a[0] > x) != (b[0] > x):
            ys.append(a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]))
    return round(max(ys) - min(ys), -1) if len(ys) >= 2 else None


def longueur(d):
    import re
    pts = [(float(a), float(b)) for a, b in re.findall(r'(-?[\d.]+) (-?[\d.]+)', d)]
    return round(sum(math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) for i in range(1, len(pts))), -1)


fleuve = F['region']['eau_polygones'][0]
NERA = {x: largeur_eau(x, fleuve) for x in (1500, 2500, 3500)}
port = F['region']['port']
quais = [(q['nom'], longueur(q['d'])) for q in port['quais']]
moles = [(q['nom'], longueur(q['d'])) for q in port['appontements']]
portes = {p['nom']: p for p in S['portes']}
liens = S['liens']
fiches = []


def tir(d):
    """Ce qui porte jusqu'à un point situé à d mètres de la courtine."""
    if d <= PORTEE_ARC:
        return f"à {round(d, -1):.0f} m de la courtine : sous les arcs ({PORTEE_ARC} m) et les scorpions ({PORTEE_SCORPION} m) du rempart"
    if d <= PORTEE_SCORPION:
        return f"à {round(d, -1):.0f} m de la courtine : hors de portée d'arc ({PORTEE_ARC} m), mais sous les scorpions ({PORTEE_SCORPION} m)"
    return f"à {round(d, -1):.0f} m de la courtine : hors de portée de tout tir du rempart"


for s in S['secteurs']:
    sid, estime, passe, obstacles = s['id'], [], [], []
    dedans = s.get('dedans')
    if s.get('nature') == 'eau':
        quoi = "De l'eau libre : on n'y va qu'en navire ou en barque."
    elif dedans:
        quoi = (f"Un quartier dans les murs : {s.get('surface_ha')} ha, {s.get('batiments')} bâtiments "
                f"({s.get('densite_bati_par_ha')} à l'hectare), altitude moyenne {s.get('altitude_m')} m.")
    else:
        quoi = f"Hors les murs ({s.get('nature')}) : un cercle de {s.get('rayon_m')} m de rayon, {s.get('batiments', 0)} bâtiments, altitude {s.get('altitude_m')} m."
    for l in liens:
        if sid not in (l['de'], l['vers']):
            continue
        autre = l['vers'] if l['de'] == sid else l['de']
        deniv = l.get('denivele_m', 0) * (1 if l['de'] == sid else -1)
        pente = abs(deniv) / max(1, l['distance_m']) * 100
        t = f"vers {secteurs[autre]['nom']} par {PAR.get(l['par'], l['par'])}"
        if l.get('axes'):
            t += f" ({', '.join(l['axes'])})"
        t += f" : {l['distance_m']} m"
        if abs(deniv) >= 5:
            t += f", {'en montant' if deniv > 0 else 'en descendant'} de {abs(round(deniv))} m (pente {pente:.0f} %)"
        passe.append(t)
        if l['par'] == 'ruelle':
            obstacles.append(f"vers {secteurs[autre]['nom']} : seulement des ruelles, une colonne s'y étire et s'y bloque")
        if pente >= 4 and deniv > 0:
            obstacles.append(f"vers {secteurs[autre]['nom']} : ça monte ({pente:.0f} %)")
    mes_portes = [p for p in S['portes'] if sid in (p.get('dedans'), p.get('dehors'))]
    for p in mes_portes:
        obstacles.append(f"{p['nom']} : une porte dans une courtine épaisse de {EPAISSEUR:.0f} m, haute de {HAUTEUR_MUR} ; état au départ : {p.get('etat', '?')}")
        estime.append(f"hauteur de la courtine ({HAUTEUR_MUR})")
    if not dedans and s.get('nature') != 'eau' and s.get('centre'):
        obstacles.append(tir(dist_mur(s['centre'])))
    if s.get('nature') == 'eau' or sid in ('rive-nera', 'baraques-gue', 'port', 'quai-royal'):
        obstacles.append(f"la Néra : large d'environ {NERA[2500]:.0f} m devant la ville ({NERA[1500]:.0f} m en amont, {NERA[3500]:.0f} m vers le port) ; aucun pont, aucun gué sur la carte de jeu")
    if sid in ('port', 'quai-royal', 'embouchure', 'baie', 'quartier-mer', 'porte-gadoue'):
        passe.append("où un navire accoste : " + ", ".join(f"{n} ({l:.0f} m)" for n, l in quais) + " ; appontements : " + ", ".join(f"{n} ({l:.0f} m)" for n, l in moles))
    if s.get('feu_mod'):
        obstacles.append("le feu y prend " + ("bien (beaucoup de bois)" if s['feu_mod'] > 0 else "mal (pierre)"))
    fiche = {"id": sid, "genre": "secteur", "nom": s['nom'], "x": (s.get('centre') or [None, None])[0], "y": (s.get('centre') or [None, None])[1],
             "quoi": quoi, "passe": passe, "obstacles": obstacles,
             "reperes": s.get('reperes', []), "richesse": s.get('richesse'), "estime": sorted(set(estime))}
    fiches.append(fiche)

# ---- repères importants : les portes, les collines, les quais, les grands bâtiments
def secteur_de(x, y):
    best, bd = None, 1e18
    for s in S['secteurs']:
        if not s.get('centre'):
            continue
        d = math.hypot(s['centre'][0] - x, s['centre'][1] - y) / (s.get('rayon_m') or 400)
        if d < bd:
            bd, best = d, s
    return best

for r in REP:
    if r.get('importance', 1) < 3 or r.get('terrain'):      # le terrain hors les murs a ses propres fiches, plus bas
        continue
    nom, estime, passe, obstacles = r['nom'], [], [], []
    if nom in portes:
        p = portes[nom]
        quoi = f"Une des sept portes : elle perce une courtine épaisse de {EPAISSEUR:.0f} m, haute de {HAUTEUR_MUR}."
        estime.append(f"hauteur de la courtine ({HAUTEUR_MUR})")
        passe.append(f"relie {secteurs[p['dedans']]['nom']} (dedans) et {secteurs[p['dehors']]['nom']} (dehors)")
        obstacles.append(f"solidité : {p.get('points')} points ; état au départ : {p.get('etat')}")
        obstacles.append(f"qui s'en approche est sous les arcs du rempart dès {PORTEE_ARC} m, sous les scorpions dès {PORTEE_SCORPION} m")
    elif r.get('genre') == 'region' or 'quai' in nom.lower() or 'mole' in nom.lower() or 'cales' in nom.lower():
        l = dict(quais + moles).get(nom)
        quoi = "Un ouvrage du port, hors les murs, au bord de l'eau." + (f" Long de {l:.0f} m." if l else "")
        passe.append("un navire peut y accoster ; des hommes débarqués là sont encore dehors : il leur reste la courtine ou une porte à passer")
        obstacles.append(tir(dist_mur((r['x'], r['y']))))
    else:
        s = secteur_de(r['x'], r['y'])
        quoi = f"Un repère de la ville, dans le secteur « {s['nom']} » (altitude moyenne du secteur : {s.get('altitude_m')} m)."
        if 'sommet' in nom.lower():
            quoi = f"Le point haut d'une des trois collines, dans le secteur « {s['nom']} » (altitude moyenne du secteur : {s.get('altitude_m')} m) : on y voit loin, on y monte lentement."
    fiches.append({"id": r.get('id') or nom, "genre": "repere", "nom": nom, "x": r['x'], "y": r['y'],
                   "quoi": quoi, "passe": passe, "obstacles": obstacles, "estime": sorted(set(estime))})

# ---- le terrain hors les murs : forêts, fermes, bourgs (donnees/terrain.json, écrit par outils/terrain.mjs)
try:
    TERRAIN = lire('donnees/terrain.json')['elements']
except Exception:
    TERRAIN = []
routes = {r['id']: r['nom'] for r in F['region'].get('routes', [])}
for e in TERRAIN:
    cx, cy = e['centre']
    passe, obstacles = [], []
    d_mur = dist_mur((cx, cy))
    loin = f"à environ {round(d_mur, -1):.0f} m du rempart"
    if e['type'] == 'foret':
        quoi = f"Un bois de {e['surface_ha']:.0f} ha, {loin} ; couvert {e.get('couvert')}. {e.get('note', '')}"
        passe.append("une troupe sous bois n'est vue que de tout près (150 m), par des hommes au sol : ni de loin, ni d'un dragon en vol")
        obstacles.append("on y marche deux fois moins vite hors des routes ; les engins n'y passent pas ; la cavalerie n'y charge pas")
        obstacles.append("tirer sur une troupe sous bois, ou du cœur du bois, est plus difficile")
        obstacles.append("le bois brûle bien : ce qui s'y cache doit en sortir, et la fumée se voit de partout")
    elif e['type'] == 'ferme':
        quoi = f"Une ferme et son clos de {e['surface_ha']:.0f} ha, {loin} ({e.get('culture')}). {e.get('note', '')}"
        passe.append(f"du bétail (environ {e.get('betail')} têtes) : un dragon posé là se nourrit en un tour au lieu de deux")
        passe.append(f"des vivres : de quoi nourrir mille hommes pendant {e.get('vivres_jours_pour_1000')} jour(s), à prendre (un tour sur place) ou à brûler")
        obstacles.append("haies et bâtiments : un couvert léger contre le tir, rien de plus")
        obstacles.append("prendre sans payer ou brûler monte le bourg voisin contre vous")
    else:
        quoi = f"Un bourg d'environ {e.get('habitants')} habitants, {loin}" + (f", sur {routes.get(e.get('route'), 'la route')}" if e.get('route') else "") + f". {e.get('note', '')}"
        passe.append("une troupe y est sous les toits, comme dans un quartier : on ne la voit pas de loin")
        passe.append("un point d'eau : on s'y repose mieux")
        if e.get('relais'):
            passe.append("un relais : un messager y change de cheval")
        obstacles.append("il se barricade comme un faubourg")
        obstacles.append("ses habitants ont leur colère : maltraités, ils renseignent l'ennemi et retardent les messagers")
        obstacles.append("il brûle comme un quartier de bois")
    obstacles.append(tir(d_mur))
    fiches.append({"id": e['id'], "genre": "repere", "terrain": e['type'], "nom": e['nom'], "x": cx, "y": cy,
                   "quoi": quoi.strip(), "passe": passe, "obstacles": obstacles,
                   "estime": ["effectifs de bétail, vivres et habitants : valeurs de jeu, pas des données de carte"] if e['type'] != 'foret' else []})

sortie = {
    "_lisez_moi": "Fiches de terrain, écrites par outils/fiches_terrain.py à partir des données de carte. Ne pas modifier à la main. « estime » liste ce que la fiche avance sans que ce soit dans les données.",
    "mesures": {"epaisseur_courtine_m": EPAISSEUR, "hauteur_courtine": HAUTEUR_MUR + " (ESTIMÉE)", "portee_arc_m": PORTEE_ARC,
                "portee_scorpion_m": PORTEE_SCORPION, "largeur_nera_m": NERA, "quais": quais, "appontements": moles},
    "fiches": fiches,
}
with io.open(os.path.join(RACINE, 'donnees', 'fiches-terrain.json'), 'w', encoding='utf-8') as f:
    json.dump(sortie, f, ensure_ascii=False, indent=1)
print(f"{len(fiches)} fiches écrites ; Néra : {NERA} ; arcs {PORTEE_ARC} m, scorpions {PORTEE_SCORPION} m")
