# -*- coding: utf-8 -*-
"""Importe TOUS les citoyens et TOUTES les relations de Serenissima dans ce monde.

    python mondes/serenissima/imports/importer_citoyens_relations.py              # apercu
    python mondes/serenissima/imports/importer_citoyens_relations.py --appliquer

Idempotent. Ce que le script tient pour acquis et ne touche jamais :
  - les personnages ACTIFS deja presents (les dix du pilote), leurs tetes
    (intentions.json), leurs sieges (joueurs.json), leurs chambres ;
  - les relations dont les DEUX bouts sont actifs (ecrites a la main, liens
    en francais) ;
  - lieux.json (session du monde) : on n'y lit que les ids existants.
Ce qu'il regenere a chaque passage :
  - les 142 autres citoyens de CITIZENS en `dormant` (fiche gelee, sans tete,
    sans siege, sans chambre), a partir des fiches deja converties de la
    partie racine (etat/personnages.json, maison-serenissima, lecture seule) ;
  - toutes les autres relations de RELATIONSHIPS, deux sens par ligne.

Ids : le Username en kebab-case, minuscules, `_` -> `-`.
lieu_id d'un dormant : le sestiere le plus frequent parmi ses terrains (Owner
de LANDS) et ses batiments (Owner de BUILDINGS, par le District du terrain),
sinon `venise`. Seuls des ids presents dans lieux.json sont employes.
opinion = (TrustScore - 50) x 1,4, bornee a [-100, 100] (TrustScore vide : 50).
liens = ce que la cible est pour la source, deduit des batiments communs
(sol, murs, gerance, emploi), sinon ["connaissance"].
connue_du_joueur = false pour toute relation importee : aucun siege humain,
et `serveur/monde/connus.js` n'ajoute un connu par ce champ que s'il est vrai.
Relations ecartees et comptees : citoyen absent de CITIZENS, ligne en double
(meme paire), relation d'un citoyen a lui-meme.
"""
import collections
import csv
import json
import os
import re
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
MONDE = os.path.dirname(ICI)
DEPOT = os.path.dirname(os.path.dirname(MONDE))
ETAT = os.path.join(MONDE, "etat")
SRC = os.path.join(DEPOT, "import", "serenissima")
RACINE_PERSOS = os.path.join(DEPOT, "etat", "personnages.json")

MAISON_DORMANTS = {
    "id": "abitanti-di-venezia", "nom": "Les habitants de Venise",
    "devise": None, "blason": None, "siege_id": "venise", "suzerain_id": "signoria",
    "allegeance_affichee": "neutre", "allegeance_reelle": "neutre",
    "or": 0, "revenus_lune": 0, "levees_dispo": 0, "levees_max": 0,
    "statut": "intacte", "canon": False,
    "_": "Maison de rattachement des citoyens dormants importes de Serenissima (aucun lien de famille entre eux). Ecrite par imports/importer_citoyens_relations.py.",
}
# Un citoyen du CSV qui est en fait un corps deja declare par la session du monde.
MAISON_PROPRE = {"ConsiglioDeiDieci": "consiglio-dei-dieci"}

TITRES = {
    "Popolani": "Popolano de Venise", "Facchini": "Facchino de Venise, porteur et journalier",
    "Cittadini": "Cittadino de Venise", "Forestieri": "Forestiero établi à Venise",
    "Artisti": "Artiste de Venise", "Clero": "Clerc de Venise", "Scientisti": "Savant de Venise",
    "Nobili": "Patricien de Venise", "Innovatori": "Inventeur de Venise",
    "Ambasciatore": "Ambassadeur à Venise",
}
DISTRICTS = {"San Marco": "san-marco", "Cannaregio": "cannaregio", "Castello": "castello",
             "Dorsoduro": "dorsoduro", "San Polo": "san-polo", "Santa Croce": "santa-croce"}
GOT = re.compile(r"braav|westeros|port-r[ée]al|peyredragon|dragon|targaryen", re.I)


def kebab(u):
    return re.sub(r"[^a-z0-9]+", "-", u.lower()).strip("-")


def lire_json(nom, defaut=None):
    p = os.path.join(ETAT, nom)
    if not os.path.exists(p):
        return defaut
    with open(p, encoding="utf-8-sig") as f:
        return json.load(f)


def lire_csv(nom):
    with open(os.path.join(SRC, nom), encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ecrire(nom, valeur, appliquer):
    if appliquer:
        with open(os.path.join(ETAT, nom), "w", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(valeur, ensure_ascii=False, indent=2) + "\n")
    print(("ECRIT " if appliquer else "apercu ") + "etat/" + nom)


def opinion(t):
    try:
        t = float(t)
    except (TypeError, ValueError):
        t = 50.0
    return max(-100, min(100, round((t - 50) * 1.4)))


def main():
    appliquer = "--appliquer" in sys.argv
    citoyens = lire_csv("CITIZENS-Grid view.csv")
    relations_csv = lire_csv("RELATIONSHIPS-Grid view.csv")
    terres = lire_csv("LANDS-Grid view.csv")
    batiments = lire_csv("BUILDINGS-Grid view.csv")
    par_user = {c["Username"]: c for c in citoyens}
    ids = {u: kebab(u) for u in par_user}
    assert len(set(ids.values())) == len(ids), "ids en collision"

    lieux_ids = {l["id"] for l in lire_json("lieux.json", [])}
    for v in list(DISTRICTS.values()) + ["venise"]:
        assert v in lieux_ids, "lieu absent de lieux.json : " + v

    # ---- ce qu'on garde : les actifs
    persos = lire_json("personnages.json", [])
    actifs = [p for p in persos if p.get("etat") != "dormant"]
    ids_actifs = {p["id"] for p in actifs}
    sieges = {(s.get("personnage_id") or s.get("id")) for s in (lire_json("joueurs.json", []) or [])}
    tetes = {t["personnage_id"] for t in (lire_json("intentions.json", []) or [])}
    assert sieges <= ids_actifs and tetes <= ids_actifs, "siege ou tete hors des actifs"

    # ---- sestiere de chacun
    terre = {l["LandId"]: l for l in terres}
    sest = collections.defaultdict(collections.Counter)
    for l in terres:
        if l["Owner"] and l["District"] in DISTRICTS:
            sest[l["Owner"]][l["District"]] += 1
    for b in batiments:
        d = terre.get(b["LandId"], {}).get("District")
        if d in DISTRICTS and b["Owner"]:
            sest[b["Owner"]][d] += 1

    # ---- fiches racine (lecture seule)
    brut = json.load(open(RACINE_PERSOS, encoding="utf-8-sig"))
    brut = brut if isinstance(brut, list) else brut.get("personnages", [])
    racine = {p["id"]: p for p in brut if p.get("maison_id") == "maison-serenissima"}

    dormants, sans_fiche_racine, a_venise = [], [], 0
    for u, c in par_user.items():
        pid = ids[u]
        if pid in ids_actifs:
            continue
        f = racine.get(kebab(c["CitizenId"])) or racine.get(pid) or {}
        if not f:
            sans_fiche_racine.append(u)
        cnt = sest.get(u)
        lieu = DISTRICTS[cnt.most_common(1)[0][0]] if cnt else "venise"
        a_venise += lieu == "venise"
        nom = f.get("nom") or ("%s %s" % (c["FirstName"], c["LastName"])).strip() or u
        titre = f.get("titre") or ""
        if not titre or GOT.search(titre):
            titre = TITRES.get(c["SocialClass"], "Habitant de Venise")
        if u == "ConsiglioDeiDieci":
            nom, titre = "Le Conseil des Dix", "Le Conseil des Dix, tenu comme un acteur dans les tables de Serenissima"
        objectifs = [o for o in (f.get("objectifs") or []) if not GOT.search(json.dumps(o, ensure_ascii=False))]
        fiche = {"id": pid, "nom": nom, "maison_id": MAISON_PROPRE.get(u, MAISON_DORMANTS["id"]),
                 "titre": titre, "traits": (f.get("traits") or [c["SocialClass"].lower()])[:4],
                 "objectifs": objectifs,
                 "maniere": f.get("maniere") or "Parle selon son rang et son métier.",
                 "etat": "dormant", "lieu_id": lieu, "condition": "libre"}
        if f.get("naissance") is not None:
            fiche["naissance"] = f["naissance"]
        dormants.append(fiche)
    dormants.sort(key=lambda p: p["id"])

    # ---- liens par les batiments : ce que B est pour A
    liens = collections.defaultdict(list)

    def lier(a, b, role_b_pour_a, role_a_pour_b):
        if a and b and a != b and a in par_user and b in par_user:
            for x, y, r in ((a, b, role_b_pour_a), (b, a, role_a_pour_b)):
                if r not in liens[(x, y)]:
                    liens[(x, y)].append(r)

    for b in batiments:
        sol = terre.get(b["LandId"], {}).get("Owner")
        o, g, oc = b["Owner"], b["RunBy"], b["Occupant"]
        lier(sol, o, "preneur du sol", "bailleur du sol")
        lier(o, g, "gérant", "propriétaire des murs")
        lier(o, oc, "occupant", "propriétaire des murs")
        lier(g, oc, "employé", "employeur")

    # ---- relations
    gardees = [r for r in (lire_json("relations.json", []) or [])
               if r["source_id"] in ids_actifs and r["cible_id"] in ids_actifs]
    paires_gardees = {frozenset((r["source_id"], r["cible_id"])) for r in gardees}
    vues, nouvelles = set(), []
    ecart = collections.Counter()
    absents = collections.Counter()
    for r in relations_csv:
        a, b = r["Citizen1"], r["Citizen2"]
        if a not in par_user or b not in par_user:
            ecart["citoyen absent de CITIZENS"] += 1
            for x in (a, b):
                if x not in par_user:
                    absents[x or "(vide)"] += 1
            continue
        if a == b:
            ecart["relation a soi-meme"] += 1
            continue
        paire = frozenset((a, b))
        if paire in vues:
            ecart["ligne en double (meme paire)"] += 1
            continue
        vues.add(paire)
        ia, ib = ids[a], ids[b]
        if frozenset((ia, ib)) in paires_gardees:
            continue
        op = opinion(r["TrustScore"])
        for s, t, us, ut in ((ia, ib, a, b), (ib, ia, b, a)):
            nouvelles.append({"source_id": s, "cible_id": t, "opinion": op,
                              "liens": liens.get((us, ut)) or ["connaissance"],
                              "connue_du_joueur": False})
    relations = gardees + nouvelles

    tous = {p["id"] for p in actifs} | {p["id"] for p in dormants}
    pendantes = [r for r in relations if r["source_id"] not in tous or r["cible_id"] not in tous]
    assert not pendantes, pendantes[:3]

    # ---- maison des dormants : relire juste avant, n'ajouter que ce qui manque
    maisons = lire_json("maisons.json", [])
    if not any(m["id"] == MAISON_DORMANTS["id"] for m in maisons):
        maisons.append(MAISON_DORMANTS)
    manquantes = {p["maison_id"] for p in actifs + dormants} - {m["id"] for m in maisons}
    assert not manquantes, manquantes

    print("personnages : %d actifs gardés + %d dormants = %d" % (len(actifs), len(dormants), len(actifs) + len(dormants)))
    print("  dormants sans fiche racine : %d %s ; à 'venise' faute de terre ou de bâtiment : %d"
          % (len(sans_fiche_racine), sans_fiche_racine, a_venise))
    print("relations CSV : %d lignes ; %d paires retenues (%d entre actifs, gardées telles quelles)"
          % (len(relations_csv), len(vues), len(paires_gardees)))
    print("relations écrites : %d (%d gardées + %d importées, deux sens par paire)"
          % (len(relations), len(gardees), len(nouvelles)))
    print("écartées : %d %s" % (sum(ecart.values()), dict(ecart)))
    print("  citoyens absents de CITIZENS : %s" % dict(absents))
    ecrire("personnages.json", actifs + dormants, appliquer)
    ecrire("relations.json", relations, appliquer)
    ecrire("maisons.json", maisons, appliquer)


if __name__ == "__main__":
    main()
