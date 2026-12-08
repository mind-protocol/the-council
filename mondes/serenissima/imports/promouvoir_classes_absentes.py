# -*- coding: utf-8 -*-
"""Promeut quatre dormants en PNJPJ actifs : une classe absente chacun (Clero,
Scientisti, Innovatori, Ambasciatore). Idempotent. Apercu sans --appliquer.

    python mondes/serenissima/imports/promouvoir_classes_absentes.py --appliquer

Ecrit : personnages (etat actif + fiche), maisons (or = caisse du joueur.md),
intentions (une tete chacun), relations (liens des paires avec les actifs),
routines, horloges (2 mars 1525, minute 417, comme les dix), chambres/<id>/joueur.md,
imports/selection-pilote.json. Precise aussi le genre du comptoir (italia).
Les sieges se posent ensuite par la facade :
    CONSEIL_MONDE=serenissima python scripts/pnjpj.py --ajouter <ids>
Echelle 1525 : caisses calees sur ce que coutent les plans (cf. manifeste).
"""
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
MONDE = os.path.dirname(ICI)
ETAT = os.path.join(MONDE, "etat")
APPLIQUER = "--appliquer" in sys.argv
DATE = {"annee": 1525, "lune": 3, "jour": 2}
HORLOGE = {"annee": 1525, "lune": 3, "jour": 2, "minute": 417}

N = {}
N["divine-economist"] = dict(
    username="divine_economist", classe="Clero", sestiere="dorsoduro",
    nom="Madre Struttura", naissance=1478,
    titre="Religieuse, gardienne de la chapelle du sottoportego della Pergamena, à Dorsoduro",
    traits=["méthodique", "mystique pratique", "ascète", "réductrice"],
    objectifs=[{"but": "Nourrir les pauvres de sa chapelle jusqu'à Pâques", "priorite": 1},
               {"but": "Apprendre aux marchands à rendre compte de leur surplus", "priorite": 2}],
    maniere="Commence par le concret, ordonne ses idées comme un registre, et finit toujours par demander ce qu'on fera du surplus.",
    maison=dict(id="cappella-della-pergamena", nom="La chapelle du sottoportego della Pergamena",
                devise="Virtus et Commercium sub Deo Florent", blason="Une balance d'or sur un livre ouvert, sur champ d'azur.",
                suzerain="signoria", ore=120, revenus=8),
    croyances=[
        "Au Carême, la chapelle donne le pain à trente pauvres chaque matin : il lui faut quarante setiers de farine d'ici Pâques, et la farine renchérit toujours en mars.",
        "Son cousin tient encore l'étude de notaires de la famille au Rialto ; on y garde les minutes des vieux actes de Dorsoduro.",
        "Un livre de comptes bien tenu peut cacher une âme vide ; on juge un marchand à ce qu'il fait de son surplus.",
    ],
    ignore=["Que Sofia Zanchi et Chiara Bembo se disputent ce mois-ci la farine des boulangers de San Polo."],
    intention="Assurer la farine du Carême de la chapelle au plus juste, en faisant d'un marchand de grain un bienfaiteur.",
    plan=[
        dict(id="struttura-farine", quoi="Demander par Niccolò Zen, courtier du quartier, un prix pour quarante setiers de farine livrés chaque semaine jusqu'à Pâques ; plafond 45 ducats", jours=3,
             cout=["45 ducats", "l'entremise de Zen"],
             si_bloque="Elle achète au fondaco, semaine par semaine, et réduit la distribution à vingt pauvres."),
        dict(id="struttura-bienfaiteur", quoi="Offrir au marchand retenu son nom au registre des bienfaiteurs de la chapelle et une messe à Pâques, contre un quart du prix", jours=6, depend=["struttura-farine"],
             cout=["l'accord du marchand"],
             si_bloque="Elle paie le prix entier et n'en dit rien."),
    ],
    declencheurs=[dict(si="Bass De Medici, à qui est le sol de la chapelle, ou le Conseil des Dix, à qui sont les murs, annonce une hausse de loyer",
                       alors="Elle offre de payer trois ans d'avance contre un bail écrit, et fait vérifier l'acte par son cousin notaire.", une_fois=True)],
    attitude="Aucun personnage joueur ; juge chacun à ce qu'il fait de son surplus.",
    routine=("patron", ("dorsoduro", "La chapelle du sottoportego della Pergamena, Dorsoduro, Venise"),
             ("dorsoduro", "La chapelle du sottoportego della Pergamena, Dorsoduro, Venise"), None),
    vie=("Tu es née dans une famille de notaires cittadini. À vingt-trois ans, tu as quitté ton héritage après avoir vu "
         "ton associé de commerce tenir des livres sans une faute et mourir vide : tu appelles cela l'horreur du teneur de "
         "livres creux. Tu gardes aujourd'hui une petite chapelle sous le sottoportego della Pergamena, à Dorsoduro, où la "
         "confession passe par le livre de comptes : on y cherche le moment où l'on a vraiment choisi. Des gens de tous les "
         "ordres viennent t'entendre."),
    biens=["120 ducats dans le coffre de la chapelle : aumônes et rentes de tes anciens placements.",
           "La chapelle elle-même : les murs sont au Conseil des Dix, le sol à Bass De Medici ; tu n'en paies rien d'autre que l'entretien.",
           "Trente pauvres qui attendent le pain chaque matin du Carême."],
    liens={"trade4fun": (["courtier du quartier"], ["religieuse de la Pergamena"])},
    extra=[],
)
N["market-prophet"] = dict(
    username="market_prophet", classe="Scientisti", sestiere="san-polo",
    nom="Antonio Sanudo", naissance=1491,
    titre="Maître d'abaque au Rialto, calculateur des prix de la place",
    traits=["obsédé de chiffres", "arrogant", "rancunier", "patient"],
    objectifs=[{"but": "Prouver que ses tables prédisent les prix", "priorite": 1},
               {"but": "Voir payer ceux qui ont humilié son père", "priorite": 2}],
    maniere="Parle en chiffres et en écarts, corrige qui arrondit, et laisse percer un mépris froid pour ceux qui ont ri de son père.",
    maison=dict(id="casa-sanudo", nom="Casa Sanudo", devise="Veritas in Numeris",
                blason="D'argent à trois chiffres de sable posés en fasce.", suzerain="signoria", ore=35, revenus=4),
    croyances=[
        "Depuis Pavie, les routes de Lombardie sont aux Impériaux : le froment de Terre Ferme viendra moins et plus cher ; ses tables disent un quart de hausse avant la mi-Carême.",
        "On dit sur la riva du Rialto que les premières barques de froment de l'an neuf arrivent ces jours-ci, et qu'on s'en dispute déjà le grain.",
        "Niccolò Zen, au bureau des Cinque Savi, est le seul courtier qui l'écoute jusqu'au bout.",
    ],
    ignore=["Qui, de Sofia Zanchi ou de Chiara Bembo, a déjà engagé de l'argent sur le grain du Carême, et combien."],
    intention="Prouver ses tables en vendant sa prévision du froment à ceux qui achètent du grain ce mois-ci, par Niccolò Zen.",
    plan=[
        dict(id="sanudo-table", quoi="Mettre au propre la table du froment au Rialto sur douze ans et la prévision pour le Carême 1525", jours=2,
             cout=["deux nuits de chandelle", "ses registres"],
             si_bloque="Il la donne inachevée, avec la seule prévision."),
        dict(id="sanudo-vendre", quoi="Faire offrir la prévision par Niccolò Zen aux marchands de grain du quartier : 5 ducats la copie, trois copies au plus", jours=5, depend=["sanudo-table"],
             cout=["l'entremise de Zen, au vingtième"],
             si_bloque="Si personne n'achète, il la dépose datée et scellée chez un notaire du Rialto, pour prouver plus tard qu'il avait raison."),
    ],
    declencheurs=[dict(si="Le prix du froment monte au Rialto comme ses tables l'ont dit",
                       alors="Il double le prix de sa table et va le dire lui-même à ceux qui ne l'ont pas achetée.", une_fois=True)],
    attitude="Aucun personnage joueur ; tient pour sots ceux qui ne comptent pas.",
    routine=("marchand", ("san-polo", "Sa chambre près du Rialto, San Polo, Venise"),
             ("ponte-di-rialto", "Le Rialto, sous les portiques des changeurs, Venise"), None),
    vie=("Tu vois dans les chiffres ce que les autres voient dans les livres de comptes : des formes. Maître d'abaque, tu "
         "enseignes le calcul aux fils de marchands et tu tiens, depuis douze ans, le registre des prix du froment, du vin "
         "et du sel au Rialto. Ton père a été ruiné et moqué par la bonne société ; tu ne l'as pas oublié. Quand une de tes "
         "prévisions tombe juste, c'est la seule joie que tu t'accordes."),
    biens=["35 ducats.", "Tes registres de prix du Rialto, douze ans de relevés.", "Une chambre louée près du Rialto, à San Polo."],
    liens={"trade4fun": (["courtier qui l'écoute"], ["calculateur des prix"])},
    extra=[],
)
N["element-transmuter"] = dict(
    username="element_transmuter", classe="Innovatori", sestiere="dorsoduro",
    nom="Caterina Morosini", naissance=1486,
    titre="Ancienne marchande d'épices, inventrice de recettes de verre cristallin",
    traits=["inventive", "obsessionnelle", "secrète", "impatiente"],
    objectifs=[{"but": "Faire éprouver ses recettes de cristal par un vrai maître verrier", "priorite": 1},
               {"but": "Trouver un débit à son verre hors des maîtres de Murano", "priorite": 2}],
    maniere="Parle avec précision, en proportions et en poids, et s'impatiente des usages qu'on ne sait pas justifier.",
    maison=dict(id="casa-morosini-vetro", nom="Casa Morosini du verre", devise="Transmutamus ad Excellentiam",
                blason="D'azur à l'alambic d'argent, à la flamme d'or en pointe.", suzerain="signoria", ore=300, revenus=10),
    croyances=[
        "Le comptoir des Principautés la loge et la protège ; son représentant toscan voudrait porter ses verres jusqu'à Florence.",
        "La bottega de verre de la fondamenta dei Scudi, à Castello, que tient Bass De Medici, vend du verre fini et manque d'un bon fournisseur.",
        "Les maîtres de l'arte de Murano condamnent ses recettes en chapitre et les essaient en secret ; un maître qui travaille hors de Murano serait libre de les éprouver.",
    ],
    ignore=["Que Bass De Medici n'a presque plus d'argent comptant."],
    intention="Trouver un maître verrier libre de l'arte pour éprouver ses recettes, et un débit pour son cristal.",
    plan=[
        dict(id="morosini-scudi", quoi="Proposer à Bass De Medici de fournir la bottega des Scudi en cristal de sa recette : un premier lot de 40 ducats à crédit, bénéfice partagé moitié-moitié", jours=4,
             cout=["40 ducats de matière avancés", "l'accord de De Medici"],
             si_bloque="Elle offre le même lot au comptoir des Principautés pour l'envoyer à Florence."),
        dict(id="morosini-maitre", quoi="Engager pour ses essais le maître verrier qui travaille à la bottega des Scudi, deux jours par semaine à Murano, à 2 ducats la journée, four loué 6 ducats le mois", jours=7,
             cout=["22 ducats par mois", "l'accord du maître"],
             si_bloque="Elle garde ses essais sur le papier jusqu'à la fin du Carême."),
    ],
    declencheurs=[dict(si="Un maître de l'arte de Murano ou un magistrat lui reproche de livrer des secrets du verre hors de Murano",
                       alors="Elle se met sous la protection du comptoir des Principautés et fait passer ses recettes sous son nom.", une_fois=True)],
    attitude="Aucun personnage joueur ; n'a de patience que pour qui comprend ses proportions.",
    routine=("marchand", ("dorsoduro", "Sa cabane de la fondamenta del Leone Bianco, Dorsoduro, Venise"),
             ("dorsoduro", "Sa cabane de la fondamenta del Leone Bianco, Dorsoduro, Venise"), None),
    vie=("Marchande d'épices d'abord, tu as appris là la vertu des sels, des cendres et des terres. Tu en as tiré des recettes "
         "de verre plus clair, plus solide, qui demandent moins de bois aux fours. Les maîtres de l'arte de Murano te "
         "condamnent en chapitre et t'imitent en secret ; tu n'as pas de four à toi, puisque les fours sont à Murano. Tu "
         "loges dans une cabane du comptoir des Principautés, fondamenta del Leone Bianco, à Dorsoduro."),
    biens=["300 ducats.", "Ton livre de recettes, que tu ne quittes pas.",
           "Ta cabane, louée au comptoir des Principautés, fondamenta del Leone Bianco, à Dorsoduro."],
    liens={"italia": (["bailleur", "protecteur"], ["locataire", "protégée"]),
           "trade4fun": (["courtier"], ["connaissance"])},
    extra=[("element-transmuter", "bassthewhale", 0, ["tient la bottega des Scudi"])],
)
N["diplomatic-virtuoso"] = dict(
    username="diplomatic_virtuoso", classe="Ambasciatore", sestiere="dorsoduro",
    nom="Marcantonio Barbaro", naissance=1488,
    titre="Patricien, ancien secrétaire d'ambassade, qui brigue l'ambassade auprès de l'Empereur",
    traits=["calculateur", "affable", "patient", "arrogant d'esprit"],
    objectifs=[{"but": "Être élu par le Sénat à l'ambassade auprès de l'Empereur", "priorite": 1},
               {"but": "Qu'aucune nouvelle de Venise ne sorte par une porte étrangère", "priorite": 2}],
    maniere="Affable et exact, choisit le mot qui engage le moins, et répond à une question par une question mieux posée.",
    maison=dict(id="casa-barbaro", nom="Casa Barbaro", devise="Prudentia et Constantia",
                blason="D'argent à l'anneau de gueules.", suzerain="signoria", ore=250, revenus=20),
    croyances=[
        "Après Pavie, le Sénat devra envoyer à l'Empereur des hommes qui savent ce que pense la place du Rialto ; qui le saura le premier sera élu.",
        "La loi défend à un patricien de parler des affaires de l'État avec un agent étranger ; le comptoir des Principautés, au Rialto, est une ambassade qui ne dit pas son nom.",
        "Les aubergistes et les courtiers entendent les marchands de Terre Ferme avant le Sénat.",
    ],
    ignore=["Que le comptoir des Principautés a engagé un scrivano pour copier les nouvelles de Pavie vers Florence et Ferrare."],
    intention="Remettre aux Savi, avant la prochaine séance des Pregadi, un mémoire sur ce que dit la place après Pavie, et savoir qui écrit au dehors.",
    plan=[
        dict(id="barbaro-ecoute", quoi="Faire écouter par son secrétaire, trois soirs, les auberges et les courtiers du Rialto et de Dorsoduro, et payer qui parle : 6 ducats au plus", jours=3,
             cout=["6 ducats", "son secrétaire"],
             si_bloque="Il écrit le mémoire sur les seules dépêches officielles, et le dit."),
        dict(id="barbaro-memoire", quoi="Rédiger le mémoire et le remettre aux Savi du Conseil", jours=6, depend=["barbaro-ecoute"],
             cout=["deux scrivani, 2 ducats"],
             si_bloque="Il le remet en son nom seul à un ami du Conseil des Dix."),
    ],
    declencheurs=[dict(si="On lui apprend que le comptoir des Principautés envoie des nouvelles de Venise vers Florence ou ailleurs",
                       alors="Il le signale aux Dix par une dénonciation signée, glissée dans une bocca di leone.", une_fois=True)],
    attitude="Aucun personnage joueur ; tient chacun pour une source ou pour un risque.",
    routine=("patron", ("dorsoduro", "Sa maison de la riva dei Brentatori, Dorsoduro, Venise"),
             ("palazzo-ducale", "Le Palais ducal, San Marco, Venise"), None),
    vie=("Patricien inscrit au Livre d'or, tu siéges au Grand Conseil. Tu as servi deux fois comme secrétaire d'ambassade, et "
         "tu y as appris que chaque conversation est une partie d'échecs. Ta famille tient le palais ; toi, cadet, tu vis "
         "modestement riva dei Brentatori, à Dorsoduro. Pavie a tout changé : le Sénat cherchera bientôt qui envoyer à "
         "l'Empereur, et tu veux être celui-là."),
    biens=["250 ducats à toi, hors des biens de la famille.", "Ta voix au Grand Conseil, des amis aux Pregadi.",
           "Un secrétaire, homme sûr.", "Ta maison de la riva dei Brentatori, à Dorsoduro."],
    liens={},
    extra=[("diplomatic-virtuoso", "italia", -20, ["comptoir étranger à surveiller"]),
           ("diplomatic-virtuoso", "trade4fun", 0, ["courtier du Rialto"])],
)
ORDRE = ["divine-economist", "market-prophet", "element-transmuter", "diplomatic-virtuoso"]
POURQUOI = {
    "divine-economist": "Clero le plus relié aux actifs (Zen, confiance 37) ; sa chapelle de la Pergamena est sur une parcelle De Medici (nœud des parcelles) et elle doit acheter la farine du Carême (nœud du grain) ; famille de notaires (les vieux actes).",
    "market-prophet": "Scientisti le plus relié (Zen, confiance 97) ; ses tables du froment touchent le grain du Carême et Pavie ; passe par Zen comme tout le monde.",
    "element-transmuter": "Innovatori le plus relié (comptoir 100, Zen 74), locataire du comptoir ; veut fournir la bottega des Scudi de De Medici et prendre le maître verrier de la loge (Lorenzo) : nœud De Medici et loge.",
    "diplomatic-virtuoso": "Seul Ambasciatore du CSV, sans relation aux actifs ; porte Pavie et la méfiance de l'État envers le comptoir étranger.",
}


def lire(nom):
    with open(os.path.join(ETAT, nom), encoding="utf-8-sig") as f:
        return json.load(f)


def ecrire(chemin, valeur):
    if APPLIQUER:
        os.makedirs(os.path.dirname(chemin), exist_ok=True)
        with open(chemin, "w", encoding="utf-8", newline="\n") as f:
            f.write(valeur if isinstance(valeur, str) else json.dumps(valeur, ensure_ascii=False, indent=2) + "\n")
    print(("ECRIT " if APPLIQUER else "apercu ") + os.path.relpath(chemin, MONDE))


def ressenti(o):
    for s, m in ((60, "tu as confiance"), (25, "tu t'y fies assez"), (-15, "rien de plus que l'affaire"), (-50, "tu t'en méfies")):
        if o >= s:
            return m
    return "tu ne t'y fies pas"


def main():
    persos = lire("personnages.json")
    par_id = {p["id"]: p for p in persos}
    for i in ORDRE:
        assert i in par_id, i
        d = N[i]
        par_id[i].clear()
        par_id[i].update({"id": i, "nom": d["nom"], "maison_id": d["maison"]["id"], "titre": d["titre"],
                          "naissance": d["naissance"], "traits": d["traits"], "objectifs": d["objectifs"],
                          "maniere": d["maniere"], "etat": "actif", "lieu_id": d["sestiere"], "condition": "libre"})
    it = par_id["italia"]
    if "un homme" not in it["titre"]:
        it["titre"] = "Comptoir des Principautés italiennes à Venise, tenu par leur représentant toscan, un homme (Messer, jamais Siora)"
    actifs = {p["id"] for p in persos if p.get("etat") == "actif"}

    maisons = lire("maisons.json")
    ids_m = {m["id"] for m in maisons}
    for i in ORDRE:
        m = N[i]["maison"]
        fiche = {"id": m["id"], "nom": m["nom"], "devise": m["devise"], "blason": m["blason"],
                 "siege_id": N[i]["sestiere"], "suzerain_id": m["suzerain"], "allegeance_affichee": "neutre",
                 "allegeance_reelle": "neutre", "or": m["ore"], "revenus_lune": m["revenus"],
                 "levees_dispo": 0, "levees_max": 0, "statut": "intacte", "canon": False}
        if m["id"] in ids_m:
            next(x for x in maisons if x["id"] == m["id"]).update(fiche)
        else:
            maisons.append(fiche)

    tetes = lire("intentions.json")
    deja = {t["personnage_id"] for t in tetes}
    for i in ORDRE:
        if i in deja:
            continue
        d = N[i]
        tetes.append({"personnage_id": i, "croyances": d["croyances"], "ignore": d["ignore"], "intention": d["intention"],
                      "plan": [{"id": s["id"], "quoi": s["quoi"], "etat": "en-cours", "jours_restants": s["jours"],
                                "depend_de": s.get("depend", []), "cout": s["cout"], "si_bloque": s["si_bloque"]} for s in d["plan"]],
                      "declencheurs": d["declencheurs"], "attitude_joueur": d["attitude"], "date_maj": dict(DATE)})

    rels = lire("relations.json")
    index = {(r["source_id"], r["cible_id"]): r for r in rels}
    for i in ORDRE:
        for autre, (lien_autre, lien_moi) in N[i]["liens"].items():
            for s, c, l in ((i, autre, lien_autre), (autre, i, lien_moi)):
                if (s, c) in index:
                    index[(s, c)]["liens"] = l
        for s, c, op, l in N[i]["extra"]:
            if (s, c) not in index:
                r = {"source_id": s, "cible_id": c, "opinion": op, "liens": l, "connue_du_joueur": False}
                rels.append(r)
                index[(s, c)] = r

    routines = lire("routines.json")
    for i in ORDRE:
        modele, dortoir, poste, ailleurs = N[i]["routine"]
        g = {"modele": modele, "dortoir": {"salle": dortoir[0], "lieu": dortoir[1]}, "poste": {"salle": poste[0], "lieu": poste[1]}}
        if ailleurs:
            g["ailleurs"] = {"salle": ailleurs[0], "lieu": ailleurs[1]}
        routines["gens"][i] = g

    horloges = lire("horloges.json")
    for i in ORDRE:
        horloges.setdefault(i, dict(HORLOGE))

    noms = {p["id"]: p["nom"] for p in persos}
    for i in ORDRE:
        d = N[i]
        mes = [r for r in rels if r["source_id"] == i and r["cible_id"] in actifs]
        connus = sorted({r["cible_id"] for r in mes})
        l = ["---", "connus: " + ", ".join(connus), "---", "# Tu joues %s" % d["nom"], "",
             "Venise, 2 mars 1525 — lendemain du jour de l'an *more veneto*, Carême.", "",
             "## Qui tu es", "", d["vie"], "", "## Ce que tu tiens", ""] + ["- " + b for b in d["biens"]]
        l += ["", "## Ce que tu crois", ""] + ["- " + c for c in d["croyances"]]
        l += ["", "## Ce que tu veux", ""] + ["- " + o["but"] for o in d["objectifs"]]
        l += ["", "Ces jours-ci : " + d["intention"], "", "## Les gens que tu connais", ""]
        l += ["- **%s** (`%s`) — %s ; %s." % (noms[r["cible_id"]], r["cible_id"], ", ".join(r["liens"]), ressenti(r["opinion"])) for r in mes]
        l += ["", "## Ta manière", "", d["maniere"], "",
              "Ce qui n'est écrit ni ici ni dans ton fil, tu ne le sais pas. Tes croyances sont les tiennes, pas une garantie de vérité.", ""]
        ecrire(os.path.join(MONDE, "chambres", i, "joueur.md"), "\n".join(l))

    # le genre du comptoir dans sa tete de pilote
    pj = os.path.join(MONDE, "chambres", "italia", "joueur.md")
    with open(pj, encoding="utf-8") as f:
        t = f.read()
    phrase = "Tu es un homme : on t'appelle Messer, jamais Siora."
    if phrase not in t:
        t = t.replace("C'est toi qui le tiens : un Toscan cultivé,", phrase + " C'est toi qui le tiens : un Toscan cultivé,", 1)
        assert phrase in t
        ecrire(pj, t)

    sel_p = os.path.join(ICI, "selection-pilote.json")
    with open(sel_p, encoding="utf-8") as f:
        sel = json.load(f)
    sel["ajout_classes_absentes"] = {
        "_": "Ajout du 15 novembre 2026, après le cycle 1 : un PNJPJ par classe absente. Choix : parmi les dormants de la classe, le plus relié aux dix actifs (RELATIONSHIPS), départagé par l'intérêt dans les nœuds en cours. Caisses à l'échelle 1525, calées sur le coût des plans ; même montant dans maisons.json (or) et joueur.md. Brouillard : aucun fait du cycle 1 ne leur est donné.",
        "citoyens": [{"id": i, "Username": N[i]["username"], "nom": N[i]["nom"], "classe": N[i]["classe"],
                      "sestiere": N[i]["sestiere"], "caisse": N[i]["maison"]["ore"], "pourquoi": POURQUOI[i]} for i in ORDRE]}
    ecrire(sel_p, sel)

    ecrire(os.path.join(ETAT, "personnages.json"), persos)
    ecrire(os.path.join(ETAT, "maisons.json"), maisons)
    ecrire(os.path.join(ETAT, "intentions.json"), tetes)
    ecrire(os.path.join(ETAT, "relations.json"), rels)
    ecrire(os.path.join(ETAT, "routines.json"), routines)
    ecrire(os.path.join(ETAT, "horloges.json"), horloges)


if __name__ == "__main__":
    main()
