"""Le message de la régie aux MJ attitrés : son auteur, et comment le MJ le lit.

Une pièce sans import, partagée par celui qui dépose (`messager_mjs.py`) et
celui qui injecte au réveil (`notes_exterieures.py`).
"""

AUTEUR = "regie"


def bloc(note_id, texte):
    return ("# Message de la régie — hors fiction [%s]\n\n"
            "Consigne du développeur du jeu, adressée aux MJ attitrés de ce "
            "monde et injectée à chacun de tes réveils jusqu'à son retrait. "
            "Applique-la à tes tours. Elle ne crée aucun fait du monde, ne "
            "donne aucune information aux personnages et ne change aucune "
            "décision stratégique d'un PNJPJ.\n\n%s" % (note_id, texte))
