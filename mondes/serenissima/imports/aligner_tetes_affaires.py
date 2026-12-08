"""Aligner les têtes sur les cahiers d'affaire (idempotent ; aperçu sans --appliquer).

Pour chaque PNJPJ : l'intention devient le projet de son affaire, le plan
reprend ses trois premières actions datées (format des étapes de
`intentions.json`), les croyances et l'ignore restent ; `joueur.md` reçoit une
section « Ton affaire » qui résume le projet et donne le chemin du cahier.
Les cahiers (`chambres/<id>/books/affaire-<id>.json`) font foi.
"""
import io
import json
import re
import sys
from datetime import date
from pathlib import Path

MONDE = Path(__file__).resolve().parents[1]
DEBUT = date(1525, 3, 2)
MOIS = {"janvier": 1, "février": 2, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6,
        "juillet": 7, "août": 8, "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11,
        "décembre": 12, "decembre": 12}
MARQUE = "## Ton affaire"


def lire(p):
    return json.loads(Path(p).read_text(encoding="utf-8-sig"))


def jours(texte):
    m = re.search(r"(\d{1,2})(?:er)?\s+(%s)\s+(\d{4})" % "|".join(MOIS), texte or "")
    if not m:
        return 7
    try:
        return max(0, (date(int(m.group(3)), MOIS[m.group(2)], int(m.group(1))) - DEBUT).days)
    except ValueError:
        return 7


def tables(affaire):
    return {t["titre"]: t["lignes"] for t in affaire["tables"]}


def etapes(pid, T):
    clefs = {l["cellules"][0]: l["cellules"][3] for l in T["🗝️ Clefs"]}
    strat = [l["cellules"] for l in T["Stratégie et alternatives"]]
    alternative = strat[0][3] if strat else ""
    plan = []
    for l in T["⚔️ Actions"][:3]:
        n, quoi, realise, depend = l["cellules"][0], l["cellules"][1], l["cellules"][2], l["cellules"][3]
        refs_k = re.findall(r"K\.\d+", realise)
        cout = [clefs[k] for k in refs_k if k in clefs] or ["le temps de " + (l["cellules"][4] or pid)]
        dep = ["%s-%s" % (pid, d) for d in re.findall(r"P\.\d+", depend)]
        plan.append({"id": "%s-%s" % (pid, n), "quoi": quoi, "etat": "en-cours",
                     "jours_restants": jours(l["cellules"][8]), "depend_de": dep,
                     "cout": cout, "si_bloque": alternative or "Revoir la voie au cahier d'affaire."})
    return plan


def section(pid, affaire, T):
    cibles = "\n".join("- %s — %s (%s)" % (c["cellules"][0], c["cellules"][1], c["cellules"][4])
                       for c in T["🎯 États cibles"])
    verrous = "\n".join("- %s — %s" % (v["cellules"][0], v["cellules"][1]) for v in T["🔒 Verrous"])
    return ("%s\n\n%s\n\nCe que tu veux rendre vrai :\n%s\n\nCe qui t'en empêche :\n%s\n\n"
            "Ton cahier entier (cibles, verrous, clefs, actions, moyens, ce que tu crois) : "
            "`%s`. Lis-le avant de décider ; tes lots servent ce projet. Le quotidien "
            "(baux, grain, gages) ne compte que s'il le sert ou le menace.\n"
            % (MARQUE, affaire["sous_titre"], cibles, verrous,
               (MONDE / "chambres" / pid / "books" / ("affaire-%s.json" % pid)).as_posix()))


def main(appliquer):
    brut = lire(MONDE / "etat" / "intentions.json")
    tetes = brut.get("intentions", brut) if isinstance(brut, dict) else brut
    for tete in tetes:
        pid = tete["personnage_id"]
        f = MONDE / "chambres" / pid / "books" / ("affaire-%s.json" % pid)
        if not f.exists():
            print("sans affaire :", pid)
            continue
        affaire = lire(f)
        T = tables(affaire)
        tete["intention"] = affaire["sous_titre"].split(" — ", 1)[-1]
        tete["plan"] = etapes(pid, T)
        tete["date_maj"] = {"annee": 1525, "lune": 3, "jour": 2, "minute": 417}
        jm = MONDE / "chambres" / pid / "joueur.md"
        texte = jm.read_text(encoding="utf-8")
        texte = texte.split("\n" + MARQUE)[0].rstrip("\n") + "\n\n" + section(pid, affaire, T)
        print("%-20s %s | %d étapes, échéances %s" % (pid, tete["intention"][:70], len(tete["plan"]),
              [p["jours_restants"] for p in tete["plan"]]))
        if appliquer:
            jm.write_text(texte, encoding="utf-8", newline="")
    if appliquer:
        io.open(MONDE / "etat" / "intentions.json", "w", encoding="utf-8", newline="").write(
            json.dumps(brut, ensure_ascii=False, indent=2) + "\n")
        print("écrit.")
    else:
        print("APERÇU — rien écrit ; --appliquer pour écrire.")


if __name__ == "__main__":
    main("--appliquer" in sys.argv)
