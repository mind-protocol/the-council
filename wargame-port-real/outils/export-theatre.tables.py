# -*- coding: utf-8 -*-
"""Les TABLES du théâtre : tout ce qui est écrit, dessiné ou estimé à la main.

Chargé par export-theatre.py. Séparé du code pour qu'on puisse retoucher un
nom, un germe de zone, une liaison ou un effectif sans lire une ligne de
géométrie : c'est ce fichier-ci que le maître du jeu ouvre, puis il relance
    python outils/export-theatre.py
Les positions sont en UNITÉS DE LA SOURCE (repère de ecrans/modules/geo.js,
y vers le bas) ; l'export les convertit en kilomètres.
"""

# =========================================================================
# ÉCHELLE ET CADRAGE
# =========================================================================
# La source n'a pas d'échelle réelle (unités de dessin, 370.9 × 620 pour tout
# Westeros). Calage retenu : 1 unité = 5 km.
#   * seule longueur chiffrée par le canon dans la source : le Mur, cent
#     lieues (≈ 483 km) ; la région « Le Mur » y fait 92 unités de large
#     → 5,25 km par unité ;
#   * les jours_de_pr d'etat/lieux.json, convertis en km à l'allure d'un
#     cavalier (45 km/j) ou d'une nef (150 km/j), donnent de 2 à 7 km par
#     unité selon le lieu (ils sont arrondis au jour et ne sont pas cohérents
#     entre eux) ; 5 est au milieu.
# Changer ce seul nombre remet tout à l'échelle.
KM_PAR_UNITE = 5.0
ORIGINE = "port-real"                         # (0, 0) de la carte de sortie
BORNES = [-440.0, -315.0, 445.0, 670.0]       # x0, y0, x1, y1 en km (du pays de Salvemer au Détroit, des Jumeaux à Accalmie)
PAS = 1.0                                     # pas du relevé des zones (km)

# Vitesses de campagne, en km par jour. Dérivées des km/h de regles.json
# (colonne 4, cavalerie 8, navires 7,5, dragon 60) par un nombre d'heures de
# route par jour. PROVISOIRE.
VITESSES = {
    "colonne":   {"km_par_jour": 22.0,  "calcul": "4 km/h × 5,5 h de marche"},
    "cavalerie": {"km_par_jour": 45.0,  "calcul": "8 km/h × 5,5 h de selle, chevaux ménagés"},
    "navires":   {"km_par_jour": 150.0, "calcul": "7,5 km/h × 20 h (on navigue de nuit)"},
    "dragon":    {"km_par_jour": 480.0, "calcul": "60 km/h × 8 h de vol"},
}
# Durée d'un tour de campagne, en jours. LA VALEUR QUI FAIT FOI est celle de
# echelles/theatre.json (phases.campagne.duree_tour_jours), tenue par la table
# de jeu : l'export la relit à chaque lancement. Celle-ci ne sert que si ce
# fichier manque.
TOUR_CAMPAGNE_JOURS = 2.5

DETOUR_CHEMIN = 1.25    # un chemin sans route tracée : plus court chemin × 1,25
DETOUR_ROUTE = 1.10     # une route de la source : tracé simplifié × 1,10

# =========================================================================
# LIEUX — position prise dans la source (clé geo.js), le reste écrit ici
# =========================================================================
# id, clé source (lieux ou bourgs de geo.js) ou [x, y] en unités source,
# nom, genre, maison tenante, camp, port, importance, note
# camp : "noirs" | "verts" | "dispute" | "inconnu" — AU DÉPART DE LA CAMPAGNE,
# d'après « Feu et Sang », DE MÉMOIRE : à revoir par le maître du jeu.
# Noms français vérifiés sur le wiki La Garde de Nuit (1er déc. 2026) :
# Repos-des-Freux, Pointe-Vive, Pince-Isle, Salins, Sombreval, Viergétang,
# Lamarck (Marée Haute, Carène, Port-d'Épice), maisons Sombrelyn, Mouton,
# Solverre, Cox. Non retrouvés : Pierredanse, Les Andouillers, Corne-de-Truie,
# Brumaie, Gué-Cerf (noms de la source) ; Sweetport Sound n'a pas de traduction.
LIEUX = [
    ("port-real", "port-real", "Port-Réal", "ville",
     "Targaryen (Aegon II)", "verts", True, 3,
     "La capitale. Détail : échelle « ville »."),
    ("peyredragon", "peyredragon", "Peyredragon", "ile",
     "Targaryen (Rhaenyra)", "noirs", True, 3,
     "Île et forteresse ; siège de la reine."),
    ("lamarck", "lamarck", "Lamarck", "ile",
     "Velaryon", "noirs", True, 3,
     "Île des Velaryon : Marée Haute, Carène, Port-d'Épice."),
    ("harrenhal", "harrenhal", "Harrenhal", "chateau",
     "Strong (tenu par le prince Daemon)", "noirs", False, 3,
     "Sur la rive nord de l'Œildieu."),
    ("rosby", "rosby", "Rosby", "chateau",
     "Rosby", "verts", False, 2, "Girouette : tient pour qui tient Port-Réal."),
    ("stokeworth", "stokeworth", "Stokeworth", "chateau",
     "Stokeworth", "verts", False, 2, "Girouette : tient pour qui tient Port-Réal."),
    ("sombreval", "sombreval", "Sombreval", "ville",
     "Sombrelyn", "noirs", True, 2,
     "Ville portuaire, pour Rhaenyra ; dans le livre, mise à sac par ser Criston Cole."),
    ("repos-des-freux", "repaire-aux-corneilles", "Repos-des-Freux", "chateau",
     "Staunton", "noirs", True, 2,
     "Pour Rhaenyra ; dans le livre, pris par Cole après la bataille."),
    ("viergetang", [272.8, 374.4], "Viergétang", "ville",
     "Mouton", "noirs", True, 2,
     "POSITION RECALÉE SUR LA CÔTE : la source place le bourg 35 km dans les terres "
     "(274.3, 379.6) alors que Viergétang est un port de la baie des Crabes."),
    ("darry", "darry", "Darry", "chateau",
     "Darry", "noirs", False, 1, None),
    ("salins", "les-salines", "Salins", "port",
     "Cox", "inconnu", True, 1,
     "Petit port à l'embouchure du Trident."),
    ("hayford", "hayford", "Hayford", "chateau",
     "Hayford", "verts", False, 1, "Sur la route Royale, à une étape de la capitale."),
    ("corne-de-truie", "corne-de-truie", "Corne-de-Truie", "chateau",
     "Hogg", "inconnu", False, 1, "Tour sur la route Royale."),
    ("les-andouillers", "les-andouillers", "Les Andouillers", "chateau",
     "Buckwell", "inconnu", False, 1, None),
    ("gue-cerf", "gue-cerf", "Gué-Cerf", "bourg",
     None, "inconnu", False, 1, "Nom tel que dans la source ; à vérifier."),
    ("brumaie", "brumaie", "Brumaie", "chateau",
     "Brune", "inconnu", False, 1, "Presqu'île de Claquepince."),
    ("pince-isle", "griffes", "Pince-Isle", "ile",
     "Celtigar", "noirs", True, 1, None),
    ("pointe-vive", "sharp-point", "Pointe-Vive", "chateau",
     "Bar Emmon", "noirs", True, 1, None),
    ("pierredanse", "pointe-massey", "Pierredanse", "chateau",
     "Massey", "noirs", True, 1,
     "Au bout du Bec de Massey. Nom français non retrouvé sur La Garde de Nuit ; à vérifier."),
    ("sweetport-sound", "sweetport-sound", "Sweetport Sound", "chateau",
     "Solverre", "noirs", True, 1,
     "Nom anglais gardé : pas de traduction française connue (La Garde de Nuit)."),
    # ---- le Conflans, le Val, l'Orage et le haut Bief (carte élargie, déc. 2026)
    ("vivesaigues", "vivesaigues", "Vivesaigues", "chateau",
     "Tully", "dispute", False, 3,
     "Le vieux lord Grover tient pour Aegon, son petit-fils pour Rhaenyra : la maison hésite. À gagner."),
    ("les-jumeaux", "les-jumeaux", "Les Jumeaux", "chateau",
     "Frey", "noirs", False, 2, "Le pont de la Verfurque. Les Frey ont pris le parti de Rhaenyra."),
    ("corneilla", "arbre-aux-corbeaux", "Corneilla", "chateau",
     "Nerbosc", "noirs", False, 2, "Les Nerbosc, fidèles de Rhaenyra, ennemis jurés des Bracken."),
    ("la-haye-pierre", "pierhaie", "La Haye-Pierre", "chateau",
     "Bracken", "verts", False, 2, "Les Bracken tiennent pour Aegon, au milieu d'un Conflans noir."),
    ("pierremoutier", "pierremou", "Pierremoûtier", "bourg",
     None, "inconnu", False, 1, "Là où la route de l'Or quitte la route de la Rivière."),
    ("les-eyrie", "les-eyrie", "Les Eyrié", "chateau",
     "Arryn", "noirs", False, 3,
     "Lady Jeyne Arryn tient pour Rhaenyra ; ses chevaliers descendent lentement de leurs montagnes."),
    ("goeleville", "goeleville", "Goëleville", "ville",
     "Grafton", "noirs", True, 2, "Le port du Val."),
    ("accalmie", "accalmie", "Accalmie", "chateau",
     "Baratheon", "verts", True, 3,
     "Lord Borros a promis ses lances à Aegon II, et ne bouge pas."),
    ("pont-l-amer", "pont-amer", "Pont-l'Amer", "bourg",
     "Caswell", "dispute", False, 2,
     "Le pont de la route de la Rose sur la Mander. Lord Caswell hésite. À gagner."),
    ("tumbleton", [226.0, 447.0], "Tumbleton", "ville",
     "Piète", "dispute", False, 2,
     "POSITION ESTIMÉE : absent de la source. Ville de marché aux sources de la Mander, "
     "sur le chemin de toute armée du Bief vers la capitale. La maison Piète hésite. À gagner."),
]

# Correspondance avec etat/lieux.json (pour jours_de_pr) quand l'id diffère.
ID_ETAT = {"repos-des-freux": "repos-des-freux", "pince-isle": "griffes",
           "pointe-vive": "sharp-point", "pierredanse": "pointe-massey"}

# Points de passage en mer (unités source), POSÉS À LA MAIN.
POINTS_DE_MER = [
    ("rade-de-la-nera", [268.5, 427.6], "La rade de la Néra"),
    ("baie-de-la-nera", [288.0, 420.0], "La baie de la Néra"),
    ("le-gosier", [314.5, 404.0], "Le Gosier"),
    ("eaux-de-peyredragon", [311.0, 390.5], "Les eaux de Peyredragon"),
    ("large-du-detroit", [339.0, 394.0], "Le large, sur le Détroit"),
    ("cap-de-claquepince", [348.5, 351.5], "Le cap de Claquepince"),
    ("baie-des-crabes", [290.0, 368.0], "La baie des Crabes"),
    ("baie-des-naufrageurs", [320.0, 478.0], "La baie des Naufrageurs"),
]

# Sorties de carte : là où une route de la source quitte le cadre.
SORTIES = [
    # id, route de la source (ou [x, y] posé à la main), nom, maison, camp, note.
    # Ce sont les ROYAUMES HORS CARTE : on ne s'y bat pas, mais leurs osts
    # entrent par là, et leur parti compte.
    ("sortie-nord", "route-royale", "Le Nord", "Stark", "noirs",
     "Lord Cregan Stark a juré pour Rhaenyra ; ses osts sont à des semaines de marche."),
    ("sortie-ouest", "route-riviere", "L'Ouest, par la Dent d'Or", "Lannister", "verts",
     "Castral Roc tient pour Aegon II : l'ost de l'Ouest entre par ici."),
    ("sortie-or", "route-or", "L'Ouest, par la route de l'Or", "Lannister", "verts",
     "L'autre porte de Castral Roc."),
    ("sortie-sud-ouest", "route-rose", "Le Bief", "Hightower", "verts",
     "Villevieille et les Hightower pour Aegon II ; Hautjardin (Tyrell) ne s'engage pas."),
    # POSÉES À LA MAIN sur le bord du cadre ; le chemin qui y mène est calculé.
    ("sortie-sud", [272.0, 489.0], "Dorne", "Martell", "inconnu",
     "Dorne refuse de se mêler de la danse. Par ici passe la route des Osseux."),
    ("sortie-fer", [173.6, 338.0], "Les Îles de Fer, par Salvemer", "Greyjoy", "dispute",
     "Le Kraken Rouge se vend au plus offrant. À gagner, ou à craindre."),
]

# Noms des routes à l'export. La « route de Sombreval » de la source part de
# Port-Réal, passe Rosby et finit à Viergétang : on la coupe à Rosby et à
# Sombreval pour avoir les trois routes que la campagne nomme.
NOMS_ROUTES = {
    "route-royale": ("La route Royale", "Harrenhal, le Trident, le Nord"),
    "route-riviere": ("La route de la Rivière", "Vivesaigues"),
    "route-or": ("La route de l'Or", "Castral Roc"),
    "route-rose": ("La route de la Rose", "Hautjardin"),
}

# =========================================================================
# LIAISONS — le graphe. (de, à, voie, étapes)
# =========================================================================
# voie = id d'une route de la source : le tracé suit cette route entre les
#        deux lieux (raccords en ligne droite aux deux bouts) ;
# voie = "chemin" : pas de route dans la source ; le tracé est CALCULÉ, plus
#        court chemin par la terre sur le relevé, distance × DETOUR_CHEMIN ;
# voie = "mer" (LIAISONS_MER) : route maritime, CALCULÉE elle aussi, plus
#        court chemin par l'eau en se tenant au large des côtes.
# Dans les deux cas calculés, la liste finale permet d'imposer des étapes
# (unités source) si le chemin trouvé ne convient pas. C'est donc la LISTE des
# liaisons qui est écrite à la main, pas leur dessin.
LIAISONS_TERRE = [
    ("port-real", "hayford", "route-royale", []),
    ("hayford", "corne-de-truie", "route-royale", []),
    ("corne-de-truie", "harrenhal", "route-royale", []),
    ("harrenhal", "darry", "route-royale", []),
    ("darry", "les-jumeaux", "route-royale", []),
    ("les-jumeaux", "sortie-nord", "route-royale", []),
    ("port-real", "rosby", "route-sombreval", []),
    ("rosby", "stokeworth", "route-sombreval", []),
    ("stokeworth", "sombreval", "route-sombreval", []),
    ("sombreval", "viergetang", "route-sombreval", []),
    ("port-real", "gue-cerf", "route-riviere", []),
    ("gue-cerf", "pierremoutier", "route-riviere", []),
    ("pierremoutier", "vivesaigues", "route-riviere", []),
    ("vivesaigues", "sortie-ouest", "route-riviere", []),
    ("pierremoutier", "sortie-or", "route-or", []),
    ("port-real", "pont-l-amer", "route-rose", []),
    ("pont-l-amer", "sortie-sud-ouest", "route-rose", []),
    ("port-real", "tumbleton", "chemin", []),
    ("tumbleton", "pont-l-amer", "chemin", []),
    ("port-real", "accalmie", "chemin", []),
    ("accalmie", "sortie-sud", "chemin", []),
    ("vivesaigues", "la-haye-pierre", "chemin", []),
    ("la-haye-pierre", "harrenhal", "chemin", []),
    ("la-haye-pierre", "corneilla", "chemin", []),
    ("vivesaigues", "corneilla", "chemin", []),
    ("corneilla", "les-jumeaux", "chemin", []),
    ("corneilla", "sortie-fer", "chemin", []),
    ("salins", "les-eyrie", "chemin", []),
    ("les-eyrie", "goeleville", "chemin", []),
    ("corne-de-truie", "les-andouillers", "chemin", []),
    ("les-andouillers", "stokeworth", "chemin", []),
    ("les-andouillers", "viergetang", "chemin", []),
    ("sombreval", "repos-des-freux", "chemin", []),
    ("repos-des-freux", "viergetang", "chemin", []),
    ("repos-des-freux", "brumaie", "chemin", []),
    ("viergetang", "darry", "chemin", []),
    ("darry", "salins", "chemin", []),
    ("pointe-vive", "pierredanse", "chemin", []),
]
LIAISONS_MER = [
    ("port-real", "rade-de-la-nera", []),
    ("rade-de-la-nera", "baie-de-la-nera", []),
    ("baie-de-la-nera", "sombreval", []),
    ("baie-de-la-nera", "le-gosier", []),
    ("baie-de-la-nera", "sweetport-sound", []),
    ("le-gosier", "sweetport-sound", []),
    ("le-gosier", "pointe-vive", []),
    ("le-gosier", "lamarck", []),
    ("le-gosier", "large-du-detroit", []),
    ("lamarck", "peyredragon", []),
    ("peyredragon", "large-du-detroit", []),
    ("peyredragon", "eaux-de-peyredragon", []),
    ("lamarck", "eaux-de-peyredragon", []),
    ("eaux-de-peyredragon", "repos-des-freux", []),
    ("eaux-de-peyredragon", "sombreval", []),
    ("eaux-de-peyredragon", "large-du-detroit", []),
    ("large-du-detroit", "pierredanse", []),
    ("large-du-detroit", "pince-isle", []),
    ("pince-isle", "cap-de-claquepince", []),
    ("cap-de-claquepince", "baie-des-crabes", []),
    ("baie-des-crabes", "viergetang", []),
    ("baie-des-crabes", "salins", []),
    ("cap-de-claquepince", "goeleville", []),
    ("large-du-detroit", "baie-des-naufrageurs", []),
    ("baie-des-naufrageurs", "accalmie", []),
]

# =========================================================================
# ZONES DE JEU — id, nom, genre, germes (unités source), POSÉS À LA MAIN
# =========================================================================
# La terre est partagée entre les germes de terre, la mer entre les germes de
# mer, au plus proche EN RESTANT DANS SON ÉLÉMENT (on ne saute ni un bras de
# mer ni une langue de terre). Lacs et fleuves comptent pour de la terre.
# genre : "abords" | "terre" | "ile" | "eau" — "hors-theatre" pour les marges.
ZONES = [
    ("abords-de-port-real", "Les abords de Port-Réal", "abords",
     [[261.0, 424.5], [258.0, 421.0]]),
    ("rosby", "Les terres de Rosby", "terre", [[266.5, 417.9], [270.0, 421.0]]),
    ("stokeworth", "Les terres de Stokeworth", "terre", [[271.2, 407.1], [276.0, 411.0]]),
    ("sombreval", "Le pays de Sombreval", "terre", [[284.0, 399.1], [279.0, 397.0]]),
    ("repos-des-freux", "Les terres de Repos-des-Freux", "terre",
     [[296.2, 386.7], [290.0, 388.0], [303.0, 386.0]]),
    ("claquepince", "La presqu'île de Claquepince", "terre",
     [[319.4, 374.9], [324.0, 371.8], [310.0, 379.0], [333.0, 362.0], [341.0, 357.0]]),
    ("viergetang", "Le pays de Viergétang", "terre",
     [[272.8, 374.4], [274.3, 379.6], [266.0, 376.0], [281.0, 377.0]]),
    ("route-royale", "La route Royale, de Hayford aux Andouillers", "terre",
     [[253.7, 414.2], [248.2, 396.4], [261.9, 390.7], [254.0, 404.0]]),
    ("harrenhal", "Harrenhal et l'Œildieu", "terre",
     [[239.2, 370.8], [232.0, 384.0], [226.0, 374.0], [241.0, 381.0], [222.0, 386.0]]),
    ("darry", "Darry et le Trident", "terre",
     [[249.3, 364.4], [258.4, 359.9], [238.0, 354.0], [224.0, 356.0], [262.0, 350.0],
      [271.0, 364.0]]),
    ("haute-nera", "La haute Néra", "terre",
     [[233.1, 411.5], [222.0, 402.0], [226.0, 420.0], [246.0, 418.0]]),
    ("bois-du-roi", "Le Bois-du-Roi", "terre",
     [[262.0, 436.0], [285.0, 438.0], [240.0, 440.0], [300.0, 436.0], [222.0, 440.0]]),
    ("bec-de-massey", "Le Bec de Massey", "terre",
     [[317.7, 409.7], [325.8, 419.8], [313.2, 420.5], [322.0, 430.0], [312.0, 440.0]]),
    ("marches-du-val", "Le Val d'Arryn", "terre",
     [[292.0, 352.0], [300.0, 348.0], [285.0, 348.0], [276.1, 322.7], [300.0, 322.0],
      [320.0, 336.0], [330.1, 344.5], [265.0, 310.0], [290.0, 300.0], [330.0, 310.0]]),
    ("vivesaigues", "Le pays de Vivesaigues", "terre",
     [[186.6, 354.7], [180.0, 365.0], [190.0, 372.0]]),
    ("la-haye-pierre", "Les terres des Bracken", "terre",
     [[201.2, 356.0], [205.0, 366.0], [213.0, 352.0]]),
    ("corneilla", "Le pays de Corneilla", "terre",
     [[183.9, 333.5], [192.0, 341.0], [180.0, 345.0]]),
    ("les-jumeaux", "Les Jumeaux et la Verfurque", "terre",
     [[196.4, 298.4], [200.0, 312.0], [188.0, 305.0], [210.0, 300.0]]),
    ("haut-trident", "Le haut Trident", "terre",
     [[208.4, 332.4], [222.0, 332.0], [216.0, 318.0]]),
    ("marches-du-nord", "Vers le Neck et le Nord", "hors-theatre",
     [[232.0, 295.0], [250.0, 300.0], [228.0, 310.0], [244.0, 316.0]]),
    ("pierremoutier", "Le pays de Pierremoûtier", "terre",
     [[202.5, 395.6], [210.0, 398.0], [195.0, 405.0], [205.0, 385.0]]),
    ("marches-de-l-ouest", "Les marches de l'Ouest", "hors-theatre",
     [[177.0, 382.0], [177.0, 400.0], [178.0, 420.0], [180.0, 436.0]]),
    ("tumbleton", "Le pays de Tumbleton", "terre",
     [[226.0, 447.0], [214.0, 441.0], [236.0, 453.0]]),
    ("pont-l-amer", "Pont-l'Amer et la haute Mander", "terre",
     [[198.7, 457.2], [190.0, 465.0], [206.0, 470.0], [186.0, 450.0]]),
    ("marches-du-bief", "Les marches du Bief", "hors-theatre",
     [[178.0, 480.0], [196.0, 486.0], [176.0, 466.0]]),
    ("sud-du-bois-du-roi", "Le sud du Bois-du-Roi", "terre",
     [[262.0, 456.0], [280.0, 458.0], [245.0, 460.0]]),
    ("accalmie", "Accalmie et les terres de l'Orage", "terre",
     [[304.8, 481.3], [295.0, 470.0], [285.0, 482.0], [308.0, 466.0]]),
    ("collines-de-l-orage", "Les collines de l'Orage", "terre",
     [[250.0, 478.0], [230.0, 482.0], [268.0, 485.0]]),
    ("torth", "Torth", "ile", [[338.0, 468.0]]),
    ("peyredragon", "Peyredragon", "ile", [[322.6, 391.6]]),
    ("lamarck", "Lamarck", "ile", [[317.7, 397.1], [308.0, 398.5]]),
    ("pince-isle", "Pince-Isle", "ile", [[336.6, 371.1]]),
    ("rade-de-la-nera", "La rade de la Néra", "eau", [[268.5, 427.6], [271.0, 429.5]]),
    ("baie-de-la-nera", "La baie de la Néra", "eau",
     [[288.0, 420.0], [282.0, 430.0], [298.0, 428.0], [287.0, 410.0], [300.0, 415.0]]),
    ("le-gosier", "Le Gosier", "eau", [[314.5, 404.0], [306.0, 406.0], [324.0, 403.0]]),
    ("eaux-de-peyredragon", "Les eaux de Peyredragon", "eau",
     [[311.0, 390.5], [298.0, 394.0], [322.0, 385.0], [330.0, 388.0]]),
    ("baie-des-crabes", "La baie des Crabes", "eau",
     [[290.0, 368.0], [276.0, 369.5], [305.0, 367.5], [320.0, 353.0]]),
    ("le-detroit", "Le Détroit", "eau",
     [[339.0, 394.0], [345.0, 375.0], [338.0, 412.0], [340.0, 432.0],
      [330.0, 445.0], [348.5, 351.5]]),
    ("baie-des-naufrageurs", "La baie des Naufrageurs", "eau",
     [[320.0, 478.0], [316.0, 488.0], [326.0, 462.0]]),
    ("baie-des-fer-nes", "La baie des Fer-nés", "eau", [[175.0, 322.0], [176.0, 313.0]]),
    ("mer-du-val", "La mer du Val", "eau", [[346.0, 342.0], [350.0, 352.0]]),
]

# Noms de mers et de lacs posés sur la carte (unités source), À LA MAIN.
ETIQUETTES_EAU = [
    ([288.0, 424.0], "La baie de la Néra"), ([313.0, 405.5], "Le Gosier"),
    ([292.0, 366.0], "La baie des Crabes"), ([341.0, 400.0], "Le Détroit"),
    ([234.0, 383.0], "L'Œildieu"), ([252.0, 428.5], "La Néra"),
    ([262.0, 365.5], "Le Trident"), ([176.5, 322.0], "La baie des Fer-nés"),
    ([321.0, 474.0], "La baie des Naufrageurs"),
]

# =========================================================================
# SITUATION DE DÉPART — écrite une fois, puis retouchée à la main
# =========================================================================
SITUATION = {
    "_lisez_moi": (
        "Situation de départ de la CAMPAGNE (échelle du théâtre), modifiable à la main. Mêmes "
        "champs que situation.json de la ville, mais en KILOMÈTRES, x vers l'est, y vers le "
        "nord, origine à Port-Réal. Pour une force ou une observation, x et y font foi ; "
        "« lieu » (id de lieux.json), « secteur » (nom de la zone) et « repere » sont un rappel "
        "lisible. « pion » renvoie à pions/index.json. export-theatre.py n'écrit ce fichier que "
        "s'il est absent (--situation pour le réécrire depuis la table, ce qui efface les "
        "retouches)."),
    "_provisoire": (
        "TOUS LES EFFECTIFS, LES COMMANDANTS SECONDAIRES, LA RÉPARTITION DES DRAGONS ET LES "
        "OBSERVATIONS SONT DES VALEURS PROVISOIRES, posées d'après « Feu et Sang » pour avoir "
        "quelque chose sur la carte. À revoir par le maître du jeu."),
    "partie": {
        "id": "prise-de-port-real",
        "nom": "La prise de Port-Réal",
        "variante": "Le complot des manteaux d'or a été découvert et purgé : "
                    "les portes ne s'ouvriront pas seules.",
        "phase": "campagne",
        "tour": 0,
        "moment": "Avant le départ — jour à fixer, an 130",
    },
    "joueurs": {
        "rhaenyra": {"nom": "Rhaenyra Targaryen", "camp": "noirs", "couleur": "#a3182b",
                     "role": "La reine, la flotte Velaryon et les dragons de Peyredragon",
                     "siege": "peyredragon"},
        "daemon": {"nom": "Daemon Targaryen", "camp": "noirs", "couleur": "#c2571a",
                   "role": "Le prince consort, l'ost des Conflans et Caraxès",
                   "siege": "harrenhal"},
    },
    "_forces": (
        "type : colonne | cavalerie | navires | dragon | agents. « partage » : true si l'autre "
        "joueur noir voit ce pion sur sa carte. « provisoire » : effectif à fixer."),
    "forces": [
        # ---------------------------------------------------- Rhaenyra
        {"id": "syrax", "joueur": "rhaenyra", "type": "dragon", "pion": "dragon:syrax",
         "nom": "Syrax", "commandant": "La reine Rhaenyra", "effectif": 1,
         "effectif_texte": "une dragonne, montée par la reine",
         "lieu": "peyredragon", "etat": "au Montdragon", "partage": True},
        {"id": "vermithor", "joueur": "rhaenyra", "type": "dragon", "pion": "dragon:vermithor",
         "nom": "Vermithor", "commandant": "Hugues le Marteau", "effectif": 1,
         "effectif_texte": "un vieux dragon, monté par une semence de dragon",
         "lieu": "peyredragon", "etat": "au Montdragon", "partage": True},
        {"id": "aile-d-argent", "joueur": "rhaenyra", "type": "dragon",
         "pion": "dragon:aile-d-argent", "nom": "Aile-d'Argent", "commandant": "Ulf le Blanc",
         "effectif": 1, "effectif_texte": "une dragonne, montée par une semence de dragon",
         "lieu": "peyredragon", "etat": "au Montdragon", "partage": True},
        {"id": "voleur-de-moutons", "joueur": "rhaenyra", "type": "dragon",
         "pion": "dragon:voleur-de-moutons", "nom": "Voleur-de-Moutons", "commandant": "Orties",
         "effectif": 1, "effectif_texte": "un dragon sauvage, monté par une semence de dragon",
         "lieu": "peyredragon", "etat": "au Montdragon", "partage": True},
        {"id": "fumee-des-mers", "joueur": "rhaenyra", "type": "dragon",
         "pion": "dragon:fumee-des-mers", "nom": "Fumée-des-Mers",
         "commandant": "Ser Addam Velaryon", "effectif": 1,
         "effectif_texte": "un dragon, jeune et rapide",
         "lieu": "lamarck", "etat": "à Lamarck, avec la flotte", "partage": True},
        {"id": "escadre-corlys", "joueur": "rhaenyra", "type": "navires", "pion": "noirs:escadre",
         "nom": "La flotte Velaryon",
         "commandant": "Lord Corlys Velaryon, le Serpent de mer", "effectif": 60,
         "effectif_texte": "60 nefs et galères, environ 3 000 marins et rameurs",
         "lieu": "lamarck", "etat": "au mouillage, prête à appareiller", "partage": True,
         "provisoire": True},
        {"id": "escadre-de-peyredragon", "joueur": "rhaenyra", "type": "navires",
         "pion": "noirs:escadre", "nom": "L'escadre de Peyredragon", "commandant": "à nommer",
         "effectif": 20, "effectif_texte": "20 nefs de transport et leurs équipages",
         "lieu": "peyredragon", "etat": "à quai", "partage": True, "provisoire": True},
        {"id": "ost-du-detroit", "joueur": "rhaenyra", "type": "colonne",
         "pion": "noirs:hommes-d-armes", "nom": "Les bannerets du Détroit",
         "commandant": "à nommer", "effectif": 2000,
         "effectif_texte": "2 000 hommes des maisons Celtigar, Bar Emmon, Massey et Solverre",
         "lieu": "peyredragon", "etat": "cantonnés, à embarquer", "partage": True,
         "provisoire": True},
        {"id": "marins-velaryon", "joueur": "rhaenyra", "type": "colonne",
         "pion": "noirs:marins-armes", "nom": "Les marins armés de Lamarck",
         "commandant": "Lord Corlys Velaryon", "effectif": 1500,
         "effectif_texte": "1 500 marins armés, troupe de débarquement",
         "lieu": "lamarck", "etat": "à bord ou à terre, à Lamarck", "partage": True,
         "provisoire": True},
        {"id": "garnison-de-peyredragon", "joueur": "rhaenyra", "type": "colonne",
         "pion": "noirs:garde-de-maison", "nom": "La garnison de Peyredragon",
         "commandant": "le castellan", "effectif": 400,
         "effectif_texte": "400 hommes de la garde de la reine",
         "lieu": "peyredragon", "etat": "en garnison", "partage": False, "provisoire": True},
        # ------------------------------------------------------ Daemon
        {"id": "caraxes", "joueur": "daemon", "type": "dragon", "pion": "dragon:caraxes",
         "nom": "Caraxès", "commandant": "Le prince Daemon", "effectif": 1,
         "effectif_texte": "le Ver de sang, monté par le prince",
         "lieu": "harrenhal", "etat": "à Harrenhal", "partage": True},
        {"id": "ost-chevaliers", "joueur": "daemon", "type": "cavalerie",
         "pion": "noirs:chevaliers", "nom": "Les chevaliers du Conflans",
         "commandant": "à nommer", "effectif": 800,
         "effectif_texte": "800 chevaliers et sergents montés",
         "lieu": "harrenhal", "etat": "campés sous les murs", "partage": True,
         "provisoire": True},
        {"id": "ost-hommes-d-armes", "joueur": "daemon", "type": "colonne",
         "pion": "noirs:hommes-d-armes", "nom": "Les hommes d'armes du Conflans",
         "commandant": "à nommer", "effectif": 2500, "effectif_texte": "2 500 hommes d'armes",
         "lieu": "harrenhal", "etat": "campés sous les murs", "partage": True,
         "provisoire": True},
        {"id": "ost-archers", "joueur": "daemon", "type": "colonne", "pion": "noirs:archers",
         "nom": "Les archers du Conflans", "commandant": "à nommer", "effectif": 700,
         "effectif_texte": "700 archers", "lieu": "harrenhal",
         "etat": "campés sous les murs", "partage": True, "provisoire": True},
        {"id": "ost-levees", "joueur": "daemon", "type": "colonne", "pion": "noirs:levees",
         "nom": "Les levées des seigneurs riverains", "commandant": "à nommer",
         "effectif": 2000, "effectif_texte": "2 000 hommes de levée, peu aguerris",
         "lieu": "harrenhal", "etat": "campés sous les murs", "partage": True,
         "provisoire": True},
        {"id": "garnison-de-harrenhal", "joueur": "daemon", "type": "colonne",
         "pion": "noirs:garde-de-maison", "nom": "La garnison de Harrenhal",
         "commandant": "Ser Simon Strong, castellan", "effectif": 300,
         "effectif_texte": "300 hommes", "lieu": "harrenhal", "etat": "en garnison",
         "partage": False, "provisoire": True},
        {"id": "levees-de-viergetang", "joueur": "daemon", "type": "colonne",
         "pion": "noirs:levees", "nom": "Les gens de lord Mouton",
         "commandant": "Lord Mouton", "effectif": 800,
         "effectif_texte": "800 hommes ; allié, pas vassal : obéira-t-il ? À l'arbitre",
         "lieu": "viergetang", "etat": "dans leurs murs", "partage": True,
         "provisoire": True},
    ],
    "_observations": (
        "Ce que le joueur croit savoir de l'ennemi. genre : troupe | dragon | personne | "
        "navires | engin | lieu. certitude : confirmé | probable | douteux | rumeur. "
        "« age_heures » sert au tri, « age » est le texte montré. « visible_par » : liste des "
        "joueurs qui ont cette observation."),
    "observations": [
        {"id": "obs-guet", "genre": "troupe", "pion": "verts:manteaux-d-or",
         "titre": "Le Guet de Port-Réal",
         "estimation": "environ 2 000 manteaux d'or, purgés et tenus en main",
         "source": "le réseau de la Dame Misère", "age": "3 jours", "age_heures": 72,
         "certitude": "probable", "lieu": "port-real",
         "visible_par": ["rhaenyra", "daemon"], "provisoire": True},
        {"id": "obs-donjon-rouge", "genre": "troupe", "pion": "verts:garde-de-maison",
         "titre": "Les gardes du Donjon Rouge",
         "estimation": "peut-être 500 hommes et la Garde Royale autour du roi",
         "source": "le réseau de la Dame Misère", "age": "3 jours", "age_heures": 72,
         "certitude": "douteux", "lieu": "port-real",
         "visible_par": ["rhaenyra", "daemon"], "provisoire": True},
        {"id": "obs-dreamfyre", "genre": "dragon", "pion": "dragon:dreamfyre",
         "titre": "Dreamfyre",
         "estimation": "à la Fosse aux Dragons ; sa dragonnière ne vole plus",
         "source": "connu de tous", "age": "10 jours", "age_heures": 240,
         "certitude": "confirmé", "lieu": "port-real",
         "visible_par": ["rhaenyra", "daemon"]},
        {"id": "obs-dragon-blesse", "genre": "dragon", "pion": "dragon:dragon-enchaine",
         "titre": "Un dragon blessé à la chaîne",
         "estimation": "Feux-du-Soleyl, dit-on, gardé à Port-Réal ; on ne sait s'il peut voler",
         "source": "un marchand de passage à Lamarck", "age": "12 jours", "age_heures": 288,
         "certitude": "rumeur", "lieu": "port-real",
         "visible_par": ["rhaenyra", "daemon"]},
        {"id": "obs-vhagar", "genre": "dragon", "pion": "dragon:vhagar", "titre": "Vhagar",
         "estimation": "vue au-dessus de la route Royale, cap au nord",
         "source": "des éclaireurs du Conflans", "age": "4 jours", "age_heures": 96,
         "certitude": "probable", "lieu": "hayford", "visible_par": ["daemon"]},
        {"id": "obs-ost-cole", "genre": "troupe", "pion": "verts:hommes-d-armes",
         "titre": "L'ost de ser Criston Cole",
         "estimation": "3 500 à 4 000 hommes en marche sur la route Royale",
         "source": "des éclaireurs du Conflans", "age": "4 jours", "age_heures": 96,
         "certitude": "probable", "lieu": "hayford", "visible_par": ["daemon"],
         "provisoire": True},
        {"id": "obs-rosby", "genre": "troupe", "pion": "verts:garde-de-maison",
         "titre": "La garnison de Rosby", "estimation": "quelques centaines d'hommes, ralliés à Aegon II",
         "source": "des pêcheurs de la baie", "age": "8 jours", "age_heures": 192,
         "certitude": "rumeur", "lieu": "rosby", "visible_par": ["rhaenyra"],
         "provisoire": True},
        {"id": "obs-stokeworth", "genre": "troupe", "pion": "verts:garde-de-maison",
         "titre": "La garnison de Stokeworth",
         "estimation": "quelques centaines d'hommes, ralliés à Aegon II",
         "source": "des pêcheurs de la baie", "age": "8 jours", "age_heures": 192,
         "certitude": "rumeur", "lieu": "stokeworth", "visible_par": ["rhaenyra"],
         "provisoire": True},
        {"id": "obs-galeres", "genre": "navires", "pion": "verts:escadre",
         "titre": "Des galères royales sur la Néra",
         "estimation": "une dizaine de galères à quai",
         "source": "un capitaine de Lamarck", "age": "6 jours", "age_heures": 144,
         "certitude": "probable", "lieu": "port-real", "visible_par": ["rhaenyra"],
         "provisoire": True},
        {"id": "obs-chaine", "genre": "engin", "pion": "verts:chaine-du-port",
         "titre": "Une chaîne en travers de la Néra",
         "estimation": "on parlerait de barrer le fleuve",
         "source": "rumeur de quai", "age": "6 jours", "age_heures": 144,
         "certitude": "rumeur", "lieu": "port-real", "visible_par": ["rhaenyra"]},
        {"id": "obs-sombreval", "genre": "lieu", "pion": None, "titre": "Sombreval",
         "estimation": "ville mise à sac ; aucune garnison signalée",
         "source": "des réfugiés arrivés à Peyredragon", "age": "15 jours", "age_heures": 360,
         "certitude": "probable", "lieu": "sombreval",
         "visible_par": ["rhaenyra", "daemon"]},
    ],
}
