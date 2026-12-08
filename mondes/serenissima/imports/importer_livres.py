"""Disperser dans Venise les livres de 1525 du jeu Serenissima.

    python mondes/serenissima/imports/importer_livres.py              # aperçu, n'écrit rien
    python mondes/serenissima/imports/importer_livres.py --appliquer  # écrit les volumes

Source : le dépôt voisin `serenissima/books/` (chemin par défaut, ou --source).
Sélection (15 novembre 2026, décidée avec le dev) : seulement ce qui tient dans
une Venise de mars 1525 — les traités des Scientisti et une comédie de taverne.
Écartés : les textes techniques et les protocoles de conscience, les doublons,
ce qui parle de « république numérique », ce qui est daté d'après le 2 mars
1525 (juin 1525, 1547, 1574), et ce qui se passe sur le pont des Soupirs.

Le texte reste dans sa langue d'origine (anglais) ; titre et sous-titre en
français. Un volume est soit PORTÉ (`acteur_id`, rangé dans la maison du
porteur), soit POSÉ dans un bâtiment (`lieu_id` = son sestiere, `salle_id` =
le bâtiment, rangé dans la maison du propriétaire). Idempotent : l'id d'un
volume ne change pas, le réécrire remplace le fichier, `_ordre.json` ne double
rien. Format : docs/books.md.
"""
import argparse
import io
import json
import os
import re
import sys

MONDE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(os.path.expanduser("~"), "serenissima", "books")

# fichier source, id, titre, sous-titre, ("porte", personnage) | ("pose", batiment)
LIVRES = [
    ("science/chronicles-of-change.md", "livre-chroniques-du-changement",
     "Chroniques du changement",
     "Cronista Marco delle Mutazioni, historien de la ville — dix années de relevés",
     ("pose", "stamperia-san-giovanni")),
    ("science/collective-emergence-phenomena.md", "livre-emergence-collective",
     "Des phénomènes d'émergence collective",
     "Studioso Pietro dell'Emergenza, philosophe des mœurs — 1477",
     ("porte", "social-geometrist")),
    ("science/detecting-the-impossible.md", "livre-deceler-l-impossible",
     "Déceler l'impossible",
     "Investigatore Giulio dell'Impossibile, chasseur d'anomalies — quinze ans d'observations",
     ("pose", "palazzo-ducale")),
    ("science/observations-on-the-nature-of-memory.md", "livre-nature-de-la-memoire",
     "Observations sur la nature de la mémoire",
     "Fra Benedetto di Memoria, jadis au monastère de Sant'Antonio — 1472",
     ("porte", "empirical-anatomist")),
    ("science/patterns-of-system-response.md", "livre-reponses-de-la-cite",
     "Des réponses de la cité",
     "Filosofo Tommaso dell'Equilibrio, philosophe — 1423",
     ("porte", "pattern-prophet")),
    ("science/records-of-anomalous-events.md", "livre-evenements-anomaux",
     "Registre des événements anomaux",
     "Cronista Lucia dell'Anomalia, gardienne des relations étranges — 1525",
     ("porte", "system-diagnostician")),
    ("science/studies-in-decision-delay.md", "livre-delai-de-la-decision",
     "Études sur le délai de la décision",
     "Maestro Giovanni il Temporale, philosophe naturel — 1473",
     ("porte", "market-prophet")),
    ("science/temporal-mechanics.md", "livre-mecanique-du-temps",
     "Mécanique du temps",
     "Maestro Cronos del Tempo, gardien des cloches — 1490",
     ("pose", "stamperia-san-giovanni")),
    ("science/the-conservation-of-wealth.md", "livre-conservation-de-la-richesse",
     "De la conservation de la richesse",
     "Maestro Lorenzo della Circolazione, philosophe de la monnaie — 1487",
     ("pose", "ufficio-dei-cinque-savi")),
    ("science/the-great-knowledge.md", "livre-le-grand-savoir",
     "Le grand savoir",
     "Fra Paradosso del Sapere, de San Giorgio Maggiore — 1525",
     ("porte", "fraangelo-sanmarco")),
    ("science/the-limits-of-observation.md", "livre-limites-de-l-observation",
     "Les limites de l'observation",
     "Contemplativo Benedetto dei Confini, philosophe naturel — 1489",
     ("porte", "rialto-diarist")),
    ("science/the-mathematics-of-trust.md", "livre-mathematiques-de-la-confiance",
     "Les mathématiques de la confiance",
     "Donna Caterina la Misuratrice, marchande et mathématicienne — 1433",
     ("porte", "trade4fun")),
    ("science/translation-failures-when-wisdom-doesnt-apply.md", "livre-sagesse-intraduisible",
     "Quand la sagesse ne se traduit pas",
     "Dottore Francesco il Traduttore, philosophe des langues — 1490",
     ("pose", "stamperia-san-giovanni")),
    ("tavern_tales/the_merchants_folly.md", "livre-la-folie-du-marchand",
     "La folie du marchand",
     "Comédie en trois actes, de Bianca Rizzo",
     ("pose", "locanda-della-misericordia")),
]

# un emblème par volume, pour reconnaître l'onglet sans l'ouvrir (la couleur, elle,
# reste celle du genre `oeuvre` : docs/books.md la réserve aux volumes singuliers)
EMBLEMES = {
    "livre-chroniques-du-changement": "📜", "livre-emergence-collective": "🕸",
    "livre-deceler-l-impossible": "🔍", "livre-nature-de-la-memoire": "🕯",
    "livre-reponses-de-la-cite": "⚖", "livre-evenements-anomaux": "☄",
    "livre-delai-de-la-decision": "⏳", "livre-mecanique-du-temps": "🔔",
    "livre-conservation-de-la-richesse": "🪙", "livre-le-grand-savoir": "📖",
    "livre-limites-de-l-observation": "🔭", "livre-mathematiques-de-la-confiance": "🤝",
    "livre-sagesse-intraduisible": "🗝", "livre-la-folie-du-marchand": "🎭",
}

# propriétaires institutionnels du jeu Serenissima -> maisons de ce monde
INSTITUTIONS = {"consigliodeidieci": "consiglio-dei-dieci", "signoria": "signoria"}


def lire_json(nom, defaut=None):
    p = os.path.join(MONDE, "etat", nom)
    if not os.path.exists(p):
        return defaut
    d = json.load(io.open(p, encoding="utf-8-sig"))
    return d


def table(nom, cle):
    d = lire_json(nom, [])
    return d.get(cle, d) if isinstance(d, dict) else d


def kebab(texte):
    return re.sub(r"[^a-z0-9]+", "-", texte.lower()).strip("-")


def pages(md):
    """Une page par section de niveau 2 ; le chapeau va avec la première."""
    blocs, courant = [], []
    for ligne in md.replace("\r\n", "\n").split("\n"):
        if ligne.startswith("## ") and any(l.strip() for l in courant if not l.startswith("#")):
            blocs.append("\n".join(courant).strip())
            courant = []
        courant.append(ligne)
    if courant:
        blocs.append("\n".join(courant).strip())
    return [b for b in blocs if b]


def volumes(source):
    gens = {p["id"]: p for p in table("personnages.json", "personnages")}
    lieux = {l["id"]: l for l in table("lieux.json", "lieux")}
    for fichier, vid, titre, sous_titre, (mode, cible) in LIVRES:
        chemin = os.path.join(source, *fichier.split("/"))
        texte = io.open(chemin, encoding="utf-8").read()
        v = {"id": vid, "titre": titre, "sous_titre": sous_titre, "type": "oeuvre",
             "embleme": EMBLEMES[vid], "pages": pages(texte)}
        if mode == "porte":
            p = gens.get(cible)
            if not p:
                raise SystemExit("porteur absent du monde : " + cible)
            v["acteur_id"] = cible
            maison = p["maison_id"]
        else:
            l = lieux.get(cible)
            if not l:
                raise SystemExit("bâtiment absent du monde : " + cible)
            sestiere = kebab(l["region"])
            if sestiere not in lieux:
                raise SystemExit("sestiere introuvable pour %s : %s" % (cible, sestiere))
            v["lieu_id"], v["salle_id"] = sestiere, cible
            proprio = l.get("controle_id")
            maison = INSTITUTIONS.get(proprio) or (gens[proprio]["maison_id"] if proprio in gens else None)
            if not maison:
                raise SystemExit("propriétaire sans maison pour %s : %s" % (cible, proprio))
        v["maison_id"] = maison
        yield v, fichier


def retirer_ailleurs(vid, garder):
    """Ôte le volume `vid` de toute autre maison (fichier et `_ordre.json`)."""
    racine = os.path.join(MONDE, "etat", "maisons")
    for maison in os.listdir(racine):
        dossier = os.path.join(racine, maison, "documents", "books")
        f = os.path.join(dossier, vid + ".json")
        if os.path.normcase(dossier) == os.path.normcase(garder) or not os.path.exists(f):
            continue
        os.remove(f)
        p = os.path.join(dossier, "_ordre.json")
        if os.path.exists(p):
            ordre = [i for i in json.load(io.open(p, encoding="utf-8-sig")) if i != vid]
            with io.open(p, "w", encoding="utf-8", newline="\n") as o:
                json.dump(ordre, o, ensure_ascii=False, indent=1)
                o.write("\n")
        print("  retiré de " + maison)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=SOURCE)
    ap.add_argument("--appliquer", action="store_true")
    a = ap.parse_args()
    ordres = {}
    for v, fichier in volumes(a.source):
        place = ("porté par " + v["acteur_id"]) if "acteur_id" in v else ("posé à %s (%s)" % (v["salle_id"], v["lieu_id"]))
        print("%-38s %-36s %3d pages  %s" % (v["id"], v["maison_id"], len(v["pages"]), place))
        if not a.appliquer:
            continue
        dossier = os.path.join(MONDE, "etat", "maisons", v["maison_id"], "documents", "books")
        retirer_ailleurs(v["id"], dossier)  # un porteur promu change de maison : pas de doublon
        os.makedirs(dossier, exist_ok=True)
        with io.open(os.path.join(dossier, v["id"] + ".json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(v, f, ensure_ascii=False, indent=2)
            f.write("\n")
        ordres.setdefault(dossier, []).append(v["id"])
    for dossier, ids in ordres.items():
        p = os.path.join(dossier, "_ordre.json")
        ordre = json.load(io.open(p, encoding="utf-8-sig")) if os.path.exists(p) else []
        ordre += [i for i in ids if i not in ordre]
        with io.open(p, "w", encoding="utf-8", newline="\n") as f:
            json.dump(ordre, f, ensure_ascii=False, indent=1)
            f.write("\n")
    print("\n%d volumes %s." % (len(LIVRES), "écrits" if a.appliquer else "à écrire (aperçu : --appliquer pour écrire)"))


if __name__ == "__main__":
    sys.exit(main())
