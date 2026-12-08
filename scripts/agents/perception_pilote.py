"""Ce qu'un pilote PNJPJ a sous la main : les documents de sa maison.

Même règle que pour un homme dépêché (`depeche/manuel.documents_systeme`) :
la maison donne l'accès, `lecteurs` le retire, et la liste est exhaustive.
Le pilote (`joueur_pnj.py`) la reçoit dans son prompt système ; il peut lire
ces fichiers et écrire dans les livres de sa maison (une œuvre, un traité, un
registre), et rien d'autre.
"""
import io
import json
import os
import sys

_d = os.path.dirname(os.path.abspath(__file__))
while os.path.basename(_d) != "scripts" and os.path.dirname(_d) != _d:
    _d = os.path.dirname(_d)
for _p in (_d, os.path.join(_d, "noyau")):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import documents_maison  # noqa: E402


def _adresse(chemin):
    return os.path.abspath(chemin).replace("\\", "/")


def _ligne(chemin):
    if os.path.basename(chemin) == documents_maison.MAINS:
        return u"- les comptes de la maison — `%s`" % _adresse(chemin)
    try:
        livre = json.load(io.open(chemin, encoding="utf-8-sig"))
    except (OSError, ValueError):
        return u"- `%s`" % _adresse(chemin)
    titre = livre.get("titre") or livre.get("id") or os.path.basename(chemin)
    sous = livre.get("sous_titre")
    porte = u" (tu le portes sur toi)" if livre.get("acteur_id") else u""
    return u"- **%s**%s%s — `%s`" % (titre, u" — " + sous if sous else u"", porte, _adresse(chemin))


def documents(base_monde, qui):
    """Le bloc à ajouter au prompt système du pilote ; vide s'il n'a pas de maison."""
    etat = os.path.join(base_monde, "etat")
    try:
        maison_id, chemins = documents_maison.documents_pour(etat, qui)
    except (OSError, ValueError):
        return u""
    if not maison_id:
        return u""
    livres = _adresse(documents_maison.dossier_livres(etat, maison_id))
    liste = u"\n".join(_ligne(p) for p in chemins) if chemins else u"- aucun document pour l'instant"
    return (u"\n\n## Ce que tu as sous la main\n\n"
            u"Les documents de ta maison (`%s`). Tu peux les lire (outil Read) "
            u"avant de décider ; lire ne coûte aucune action.\n\n%s\n\n"
            u"Tu peux aussi ÉCRIRE de ta main : une œuvre, un traité, une chronique, "
            u"un registre, une copie. Un livre est un fichier JSON dans `%s/`, au "
            u"format `{\"id\": \"<kebab-case>\", \"maison_id\": \"%s\", \"titre\": "
            u"\"…\", \"sous_titre\": \"de ta main, quand\", \"type\": \"oeuvre\", "
            u"\"acteur_id\": \"%s\", \"pages\": [\"…\", \"…\"]}` — `type` parmi "
            u"oeuvre, registre, carnet, memento, dossier, regle, plan ; `acteur_id` "
            u"si tu le gardes sur toi. Ajoute ensuite son `id` à `%s/_ordre.json`. "
            u"Tu peux de même compléter un livre de ta maison. Écris pour de bon : "
            u"un texte annoncé et non écrit n'existe pas. Écrire prend du temps à "
            u"ton personnage ; mentionne-le dans ton lot. N'écris nulle part "
            u"ailleurs : le reste du monde passe par ton MJ.\n"
            % (maison_id, liste, livres, maison_id, qui, livres))
