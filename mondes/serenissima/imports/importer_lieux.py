"""Importe tous les lieux de Serenissima (LANDS + BUILDINGS) dans mondes/serenissima/etat.

    python mondes/serenissima/imports/importer_lieux.py            # écrit lieux.json et chemins.json
    python mondes/serenissima/imports/importer_lieux.py --verifier # calcule et compare, n'écrit rien

Idempotent : le résultat ne dépend que des CSV de import/serenissima/ et de la base
fixe déclarée ici (la ville, les six sestieri, et les 29 ids déjà employés par les
autres fichiers du monde). Rien n'est lu dans lieux.json ni chemins.json : on les
réécrit entiers.

Rattachement : bâtiment → son terrain (LandId) → son sestiere (District) → venise.
Il s'exprime par `region` (le nom du sestiere), par le champ `_`, et surtout par les
arêtes de chemins.json (bâtiment—terrain, terrain—campo du sestiere).

Propriétaire : le schéma n'a pas de champ « propriétaire » ; le plus proche est
`controle_id` (qui tient la place). On y met l'id du citoyen propriétaire, dérivé de son
Username (minuscules, tout ce qui n'est pas [a-z0-9] → « - »), convention de
mondes/lumina-prime/imports/serenissima/configurer.py. Un propriétaire absent de
CITIZENS n'est pas inventé : controle_id reste « signoria » et le `_` nomme le
propriétaire du jeu.
"""
import csv
import json
import math
import re
import sys
import unicodedata
import zlib
from pathlib import Path

RACINE = Path(__file__).resolve().parents[3]
SRC = RACINE / "import" / "serenissima"
ETAT = RACINE / "mondes" / "serenissima" / "etat"


def lire(nom):
    with open(SRC / nom, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def id_citoyen(username):
    return re.sub(r"[^a-z0-9]+", "-", username.lower()).strip("-")


def pos(b):
    for k in ("Position", "Point"):
        v = (b.get(k) or "").strip()
        if v.startswith("{"):
            try:
                d = json.loads(v)
                return float(d["lat"]), float(d["lng"])
            except (ValueError, KeyError):
                pass
    m = re.search(r"(\d+\.\d+)_(\d+\.\d+)", b.get("BuildingId", ""))
    return (float(m.group(1)), float(m.group(2))) if m else None


def metres(a, b):
    dy = (a[0] - b[0]) * 111_000
    dx = (a[1] - b[1]) * 111_000 * math.cos(math.radians(45.44))
    return math.hypot(dx, dy)


def minutes_entre(a, b, mini, maxi):
    # 80 m/min, détour des calli et des ponts ×1.6
    return max(mini, min(maxi, round(metres(a, b) * 1.6 / 80)))


# ---------------------------------------------------------------- base fixe
SESTIERI = [
    ("san-marco", "San Marco", "Le sestiere du pouvoir : la Piazza, le Palais ducal, la Basilique, les Procuraties, la Merceria."),
    ("cannaregio", "Cannaregio", "Au nord-ouest : longues fondamenta, Ghetto depuis 1516, Sacca della Misericordia, maisons d'artisans."),
    ("castello", "Castello", "À l'est : l'Arsenal, les chantiers de bois, les verriers et palais autour de Santa Maria Formosa."),
    ("dorsoduro", "Dorsoduro", "Au sud, sur l'autre rive : la Carità, les Carmini, squeri, auberges, entrepôts et la pointe de la Dogana."),
    ("san-polo", "San Polo", "Le Rialto : changeurs, banchi, marché, les Cinque Savi ; les grands campi de San Polo et des Frari."),
    ("santa-croce", "Santa Croce", "À l'ouest : greniers, débarcadères de marchandises, douanes, la Ruga dei Lanaioli."),
]
DISTRICT = {n: i for i, n, _ in SESTIERI}
NOM_SESTIERE = {i: n for i, n, _ in SESTIERI}

# Lieux historiques posés à la main, hors CSV.
HISTORIQUES = [
    ("palazzo-ducale", "Le Palais ducal", "san-marco", "Siège du Doge, du Grand Conseil, du Sénat et du Conseil des Dix. Historique ; le jeu Serenissima met un « palais du Doge en chantier » à San Polo, importé à part.", 3),
    ("ponte-di-rialto", "Le pont du Rialto", "san-polo", "Le seul pont sur le Canal Grande, en bois, à pont-levis.", 4),
]

# Les 20 ids déjà posés pour des bâtiments du CSV : id -> (Type, Name exact ou None si le type est unique).
FIXES = {
    "cappella-della-giustizia": ("chapel", "Chapel at Sottoportego della Giustizia", "La chapelle du Sottoportego della Giustizia"),
    "fucina-dei-consoli": ("blacksmith", "Blacksmith at Salizada dei Consoli", "La forge de la Salizada dei Consoli"),
    "ufficio-dei-cinque-savi": ("broker_s_office", None, "Le bureau de la calle dei Cinque Savi"),
    "stamperia-san-giovanni": ("printing_house", "Printing House at Calle della Scuola di San Giovanni Evangelista", "L'imprimerie de la calle de la Scuola di San Giovanni Evangelista"),
    "prigione-di-san-polo": ("prison", None, "La prison du campo San Polo"),
    "locanda-dei-forni": ("inn", "Inn at Calle dei Forni", "L'auberge de la calle dei Forni"),
    "dogana-dei-filacanevi": ("customs_house", None, "La douane de la calle dei Filacanevi"),
    "granaio-della-munizion": ("granary", "Granary at Corte della Munizion", "Le grenier de la corte della Munizion"),
    "riva-di-san-giacomo": ("cargo_landing", None, "Le débarcadère de la riva di San Giacomo"),
    "merceria-degli-oratori": ("merceria", None, "La mercerie de la calle dei Oratori"),
    "squero-delle-maravegie": ("boat_workshop", None, "Le squero de la fondamenta delle Maravegie"),
    "spezieria-dell-artigiano": ("apothecary", None, "La spezieria de la calle dell'Artigiano"),
    "scuola-dei-facchini": ("porter_guild_hall", None, "La salle des portefaix, calle del Capitello Votivo"),
    "locanda-della-misericordia": ("inn", "Inn at Calle della Misericordia", "L'auberge de la calle della Misericordia"),
    "fornace-dei-scudi": ("glassblower_workshop", None, "La verrerie de la fondamenta dei Scudi"),
    "cantiere-della-fontana": ("timber_yard", None, "Le chantier de bois de la fondamenta della Fontana"),
    "palazzo-dei-drapieri": ("nobili_palazzo", "Nobili Palazzo at Fondamenta dei Drapieri", "Le palais de la fondamenta dei Drapieri"),
    "cartiera-della-misericordia": ("paper_mill", None, "La papeterie de la Sacca della Misericordia"),
    "bottega-dei-bombardieri": ("master_builders_workshop", None, "L'atelier du maître bâtisseur, calle dei Bombardieri"),
    "mostra-degli-speziali": ("luxury_showroom", None, "La boutique de luxe de la Ruga degli Speziali"),
}

# Minutes entre les campi des sestieri (inchangées depuis le squelette).
ARETES_SESTIERI = [
    ["san-marco", "castello", 10], ["san-marco", "cannaregio", 18], ["cannaregio", "castello", 20],
    ["san-marco", "ponte-di-rialto", 6], ["ponte-di-rialto", "san-polo", 5], ["cannaregio", "ponte-di-rialto", 12],
    ["san-polo", "santa-croce", 10], ["san-polo", "dorsoduro", 15], ["santa-croce", "dorsoduro", 15],
    ["san-marco", "dorsoduro", 12], ["cannaregio", "santa-croce", 12],
]
# Arêtes directes bâtiment fixe — campo, gardées telles quelles.
MINUTES_FIXES = {
    "palazzo-ducale": 3, "cappella-della-giustizia": 4, "fucina-dei-consoli": 5, "ufficio-dei-cinque-savi": 3,
    "stamperia-san-giovanni": 6, "prigione-di-san-polo": 2, "locanda-dei-forni": 5, "dogana-dei-filacanevi": 6,
    "granaio-della-munizion": 5, "riva-di-san-giacomo": 4, "merceria-degli-oratori": 4, "squero-delle-maravegie": 6,
    "spezieria-dell-artigiano": 4, "scuola-dei-facchini": 5, "locanda-della-misericordia": 4, "fornace-dei-scudi": 5,
    "cantiere-della-fontana": 6, "palazzo-dei-drapieri": 4, "cartiera-della-misericordia": 8,
    "bottega-dei-bombardieri": 5, "mostra-degli-speziali": 5,
}

# Type du jeu -> (préfixe d'id, nom français)
TYPES = {
    "fisherman_s_cottage": ("casa-pescador", "La maison de pêcheur"),
    "bridge": ("ponte", "Le pont"),
    "market_stall": ("banco", "L'étal"),
    "public_dock": ("riva", "L'embarcadère public"),
    "artisan_s_house": ("casa-artigiano", "La maison d'artisan"),
    "merchant_s_house": ("casa-mercante", "La maison de marchand"),
    "public_well": ("pozzo", "Le puits public"),
    "bakery": ("forno", "Le four à pain"),
    "canal_house": ("casa-sul-rio", "La maison sur le rio"),
    "small_warehouse": ("magazen", "Le petit entrepôt"),
    "nobili_palazzo": ("palazzo", "Le palais patricien"),
    "granary": ("granaio", "Le grenier"),
    "bottega": ("bottega", "La bottega"),
    "inn": ("locanda", "L'auberge"),
    "mill": ("mulino", "Le moulin"),
    "public_bath": ("bagno", "Les bains publics"),
    "printing_house": ("stamperia", "L'imprimerie"),
    "masons_lodge": ("loggia-tagiapiera", "La loge des tailleurs de pierre"),
    "chapel": ("cappella", "La chapelle"),
    "guard_post": ("corpo-di-guardia", "Le corps de garde"),
    "blacksmith": ("fucina", "La forge"),
    "gondola_station": ("stazio-gondole", "Le stazio des gondoles"),
    "paper_mill": ("cartiera", "La papeterie"),
    "automated_mill": ("mulino-grande", "Le grand moulin"),
    "doge_s_palace": ("cantiere-palazzo", "Le chantier du palais"),
    "house_of_natural_sciences": ("casa-filosofia-naturale", "La maison de philosophie naturelle"),
    "prison": ("prigione", "La prison"),
    "art_gallery": ("galleria", "La galerie de peintures"),
    "theater": ("teatro", "La salle de spectacle"),
    "porter_guild_hall": ("scuola-facchini", "La salle des portefaix"),
    "timber_yard": ("cantiere-legname", "Le chantier de bois"),
    "master_builders_workshop": ("bottega-proto", "L'atelier du maître bâtisseur"),
    "broker_s_office": ("sensaria", "Le bureau de courtage"),
    "cargo_landing": ("riva-merci", "Le débarcadère des marchandises"),
    "town_hall": ("ufficio-contrada", "La maison de la contrada"),
    "parish_church": ("chiesa", "L'église paroissiale"),
    "merceria": ("merceria", "La mercerie"),
    "glassblower_workshop": ("fornace", "La verrerie"),
    "boat_workshop": ("squero", "Le squero"),
    "apothecary": ("spezieria", "La spezieria"),
    "goldsmith_workshop": ("orefice", "L'atelier d'orfèvre"),
    "luxury_showroom": ("mostra", "La boutique de luxe"),
    "customs_house": ("dogana", "La douane"),
}

COUPE_TERRAIN = re.compile(r",|\s+in\s+(sestier|contr)|\s+(sestiere|sestier)\b|\s+a\s+san marco$", re.I)


def court(nom_hist):
    return COUPE_TERRAIN.split(nom_hist, maxsplit=1)[0].strip()


def suffixe(identifiant, n):
    chiffres = re.sub(r"\D", "", identifiant)
    return chiffres[-n:]


def attribuer(cands, reserves):
    """cands: [(base, cle_source, objet)] -> {cle_source: id}. Déterministe."""
    groupes = {}
    for base, cle, _ in cands:
        groupes.setdefault(base, []).append(cle)
    ids = {}
    pris = set(reserves)
    for base in sorted(groupes):
        cles = sorted(groupes[base])
        if len(cles) == 1 and base not in pris:
            ids[cles[0]] = base
            pris.add(base)
            continue
        for n in range(4, 40):
            essai = {c: f"{base}-{suffixe(c, n)}" for c in cles}
            if len(set(essai.values())) == len(cles) and not (set(essai.values()) & pris):
                break
        else:
            essai = {c: f"{base}-{zlib.crc32(c.encode()):08x}" for c in cles}
        ids.update(essai)
        pris.update(essai.values())
    return ids


def proprio_note(owner, ctl, inconnu):
    if inconnu:
        return f" Propriétaire : {owner} (absent de CITIZENS, non résolu)."
    if not owner:
        return " Sans propriétaire dans le jeu : tenu par la Signoria."
    return f" Propriétaire : {ctl}."


def construire():
    citoyens = {id_citoyen(c["Username"]) for c in lire("CITIZENS-Grid view.csv")}
    lands = lire("LANDS-Grid view.csv")
    blds = lire("BUILDINGS-Grid view.csv")
    land_par_id = {l["LandId"]: l for l in lands}

    def proprio(owner):
        oid = id_citoyen(owner) if owner else ""
        if oid and oid in citoyens:
            return oid, None
        return "signoria", owner or None

    # ---- coordonnées : position de chaque bâtiment, centre de chaque terrain et de chaque sestiere
    bpos = {b["BuildingId"]: pos(b) for b in blds}
    # bâtiment sans terrain connu -> terrain du bâtiment voisin le plus proche
    terrain_de = {}
    connus = [b for b in blds if b["LandId"] in land_par_id and bpos[b["BuildingId"]]]
    for b in blds:
        if b["LandId"] in land_par_id:
            terrain_de[b["BuildingId"]] = (b["LandId"], False)
        else:
            p = bpos[b["BuildingId"]]
            voisin = min(connus, key=lambda x: metres(p, bpos[x["BuildingId"]])) if p else connus[0]
            terrain_de[b["BuildingId"]] = (voisin["LandId"], True)
    lpts = {}
    for b in blds:
        p = bpos[b["BuildingId"]]
        if p:
            lpts.setdefault(terrain_de[b["BuildingId"]][0], []).append(p)
    lcentre = {k: (sum(a for a, _ in v) / len(v), sum(b for _, b in v) / len(v)) for k, v in lpts.items()}
    spts = {}
    for lid, c in lcentre.items():
        spts.setdefault(DISTRICT[land_par_id[lid]["District"]], []).append(c)
    scentre = {k: (sum(a for a, _ in v) / len(v), sum(b for _, b in v) / len(v)) for k, v in spts.items()}

    # ---- ids des bâtiments fixes
    fixe_de = {}
    for fid, (typ, name, _) in FIXES.items():
        m = [b for b in blds if b["Type"] == typ and (name is None or b["Name"] == name)]
        if len(m) != 1:
            sys.exit(f"id fixe {fid} : {len(m)} correspondance(s) dans BUILDINGS — corriger FIXES")
        fixe_de[m[0]["BuildingId"]] = fid

    reserves = {"venise", *DISTRICT.values(), *(h[0] for h in HISTORIQUES), *FIXES}

    # ---- ids des terrains
    tc = [(slug(court(l["HistoricalName"])) or "terrain", l["LandId"], l) for l in lands]
    lid2id = attribuer(tc, reserves)
    reserves |= set(lid2id.values())

    # ---- ids des bâtiments
    def loc_de(b):
        name = b["Name"].strip()
        loc = name.split(" at ", 1)[1].strip() if " at " in name else ""
        if not loc or loc.lower().startswith(("unknown", "land_", "land ")):
            loc = court(land_par_id[terrain_de[b["BuildingId"]][0]]["HistoricalName"])
        return loc

    bc = []
    for b in blds:
        if b["BuildingId"] in fixe_de:
            continue
        pref, _ = TYPES.get(b["Type"], (slug(b["Type"]), b["Type"]))
        loc = loc_de(b)
        s = slug(loc)
        base = s if (b["Type"] == "bridge" and s.startswith("ponte")) else f"{pref}-{s}"
        bc.append((base, b["BuildingId"], b))
    bid2id = attribuer(bc, reserves)
    bid2id.update(fixe_de)

    # ---- lieux.json
    L = [{"id": "venise", "nom": "Venise", "region": "Venise", "type": "ville", "controle_id": "signoria", "jours_de_pr": 0,
          "_": "La ville. jours_de_pr se lit ici : jours de route depuis Venise. Sestieri, terrains et bâtiments sont reliés dans chemins.json."}]
    for i, n, d in SESTIERI:
        L.append({"id": i, "nom": n, "region": "Venise", "type": "sestiere", "controle_id": "signoria", "jours_de_pr": 0,
                  "_": d + " Dans chemins.json, l'id désigne le campo principal du sestiere."})
    for i, n, s, d, _ in HISTORIQUES:
        L.append({"id": i, "nom": n, "region": NOM_SESTIERE[s], "type": "batiment", "controle_id": "signoria",
                  "jours_de_pr": 0, "_": d + " Sestiere : " + s + "."})

    for l in sorted(lands, key=lambda x: lid2id[x["LandId"]]):
        s = DISTRICT[l["District"]]
        ctl, inconnu = proprio(l["Owner"])
        note = f"Terrain du jeu Serenissima ({l['LandId']}). Sestiere : {s}. {l['Description'].strip()}"
        note += proprio_note(l["Owner"], ctl, inconnu)
        L.append({"id": lid2id[l["LandId"]], "nom": l["HistoricalName"].strip(), "region": NOM_SESTIERE[s],
                  "type": "terrain", "controle_id": ctl, "jours_de_pr": 0, "_": note})

    for b in sorted(blds, key=lambda x: bid2id[x["BuildingId"]]):
        bid = bid2id[b["BuildingId"]]
        lid, devine = terrain_de[b["BuildingId"]]
        land = land_par_id[lid]
        s = DISTRICT[land["District"]]
        ctl, inconnu = proprio(b["Owner"])
        if bid in FIXES:
            nom = FIXES[bid][2]
        else:
            _, nfr = TYPES.get(b["Type"], ("", b["Type"]))
            loc = loc_de(b)
            nom = loc if (b["Type"] == "bridge" and loc.lower().startswith("ponte")) else f"{nfr}, {loc}"
            if "under construction" in b["Name"].lower():
                nom += " (en chantier)"
        note = (f"Bâtiment du jeu Serenissima ({b['Type']}, {b['BuildingId']}). Sur le terrain {lid2id[lid]}"
                + (" (terrain le plus proche : LandId du jeu absent)" if devine else "")
                + f", sestiere {s}.")
        note += proprio_note(b["Owner"], ctl, inconnu)
        if b["RunBy"] and b["RunBy"] != b["Owner"]:
            note += f" Tenu par : {id_citoyen(b['RunBy'])}."
        L.append({"id": bid, "nom": nom, "region": NOM_SESTIERE[s],
                  "type": "pont" if b["Type"] == "bridge" else "batiment",
                  "controle_id": ctl, "jours_de_pr": 0, "_": note})

    # ---- chemins.json
    A = [list(a) for a in ARETES_SESTIERI]
    for fid, m in MINUTES_FIXES.items():
        s = next(h[2] for h in HISTORIQUES if h[0] == fid) if fid in dict((h[0], 1) for h in HISTORIQUES) else None
        if s is None:
            bld = next(b for b in blds if fixe_de.get(b["BuildingId"]) == fid)
            s = DISTRICT[land_par_id[terrain_de[bld["BuildingId"]][0]]["District"]]
        A.append([s, fid, m])
    for l in sorted(lands, key=lambda x: lid2id[x["LandId"]]):
        s = DISTRICT[l["District"]]
        c = lcentre.get(l["LandId"])
        m = minutes_entre(c, scentre[s], 2, 15) if c and s in scentre else 6
        A.append([s, lid2id[l["LandId"]], m])
    for b in sorted(blds, key=lambda x: bid2id[x["BuildingId"]]):
        lid = terrain_de[b["BuildingId"]][0]
        p, c = bpos[b["BuildingId"]], lcentre.get(lid)
        m = minutes_entre(p, c, 1, 5) if p and c else 2
        A.append([lid2id[lid], bid2id[b["BuildingId"]], m])

    C = {"_": "LA TOPOLOGIE DE VENISE EN 1525 — en minutes, à pied ou en traghetto. Généré par mondes/serenissima/imports/importer_lieux.py : ne pas éditer à la main. L'id d'un sestiere désigne son campo principal. Un seul pont sur le Canal Grande, celui du Rialto (San Marco ↔ San Polo) ; les autres traversées du Canal Grande (San Marco ↔ Dorsoduro, Cannaregio ↔ Santa Croce) sont des traghetti, attente comprise. Chaque terrain du jeu est relié au campo de son sestiere, chaque bâtiment à son terrain ; minutes tirées des coordonnées du jeu (80 m/min, détour ×1,6). Invention déclarée, ordres de grandeur. 'venise' est un alias de la Piazza.",
         "alias": {"venise": "san-marco", "piazza": "san-marco", "rialto": "ponte-di-rialto", "palais-ducal": "palazzo-ducale"},
         "aretes": A}
    return L, C


def ecrit(o):
    return json.dumps(o, ensure_ascii=False, indent=1) + "\n"


def main():
    L, C = construire()
    ids = [x["id"] for x in L]
    if len(ids) != len(set(ids)):
        sys.exit("ids en double : " + ", ".join(sorted({i for i in ids if ids.count(i) > 1})))
    connus = set(ids)
    for a, b, _ in C["aretes"]:
        if a not in connus or b not in connus:
            sys.exit(f"arête vers un lieu inconnu : {a} — {b}")
    if "--verifier" in sys.argv:
        for nom, o in (("lieux.json", L), ("chemins.json", C)):
            p = ETAT / nom
            print(nom, "à jour" if p.exists() and p.read_text(encoding="utf-8") == ecrit(o) else "DIFFÉRENT")
        return
    (ETAT / "lieux.json").write_text(ecrit(L), encoding="utf-8")
    (ETAT / "chemins.json").write_text(ecrit(C), encoding="utf-8")
    from collections import Counter
    print(len(L), "lieux :", dict(Counter(x["type"] for x in L)), "—", len(C["aretes"]), "arêtes")


if __name__ == "__main__":
    main()
