"""Le tag technique des sièges PNJPJ et leur tête initiale, sans jouer la fiction."""
import json
import secrets
from pathlib import Path

from agents import file_mj, mj_pnjpj

TAG = "pnjpj"


def est_pnjpj(siege):
    tags = siege.get("tags") or []
    if isinstance(tags, str):
        tags = [tags]
    valeurs = [*tags, siege.get("pilotage"), siege.get("role")]
    return (any(str(v).lower().replace("-", "") in ("pnjpj", "pnjpn") for v in valeurs)
            or siege.get("pnjpj") is True or siege.get("pnjpn") is True)


def _table(monde, nom):
    p = Path(monde) / "etat" / (nom + ".json")
    d = mj_pnjpj.lire(p, [])
    return d.get(nom, []) if isinstance(d, dict) else d


def lister(monde):
    return [x for x in _table(monde, "joueurs") if est_pnjpj(x)]


def configurer(monde, personnages, convertir=False):
    """Ajoute des sièges techniques, sans modifier les personnages ni leurs intentions."""
    monde = Path(monde).resolve()
    fiches = {p["id"]: p for p in _table(monde, "personnages")}
    ids = list(dict.fromkeys(mj_pnjpj.sain(p) for p in personnages))
    for pid in ids:
        if pid not in fiches or fiches[pid].get("etat") == "mort":
            raise ValueError("Personnage absent ou mort : " + pid)
    import hashlib
    cle = hashlib.sha256(str(monde).encode()).hexdigest()[:24]
    with file_mj.attendre("tags-pnjpj-" + cle):
        p = monde / "etat" / "joueurs.json"
        brut = mj_pnjpj.lire(p, [])
        roster = brut.setdefault("joueurs", []) if isinstance(brut, dict) else brut
        index = {x.get("personnage_id") or x.get("id"): x for x in roster}
        for pid in ids:
            x = index.get(pid)
            if x and not est_pnjpj(x) and (x.get("occupe") or x.get("regie")) and not convertir:
                raise ValueError("Siège déjà tenu : conversion explicite requise pour " + pid)
        for pid in ids:
            x = index.get(pid)
            if x is None:
                fiche = fiches[pid]
                x = {"jeton": secrets.token_urlsafe(24), "personnage_id": pid,
                     "nom": fiche.get("nom") or pid, "role": "second", "occupe": False,
                     "depuis": 0, "pnj": []}
                roster.append(x)
            tags = x.get("tags") or []
            if isinstance(tags, str):
                tags = [tags]
            x["tags"] = list(dict.fromkeys([*tags, TAG]))
        mj_pnjpj.ecrire(p, brut)
    return [x for x in roster if (x.get("personnage_id") or x.get("id")) in ids]


def tete_initiale(monde, qui):
    """Uniquement la fiche propre et ses croyances ; aucun secret d'un autre acteur."""
    siege = next((x for x in lister(monde)
                  if (x.get("personnage_id") or x.get("id")) == qui), None)
    if siege is None:
        return None
    fiches = {x["id"]: x for x in _table(monde, "personnages")}
    fiche = fiches.get(qui)
    if fiche is None or fiche.get("etat") == "mort":
        raise ValueError("PNJPJ absent ou mort : " + qui)
    intention = next((x for x in _table(monde, "intentions")
                      if x.get("personnage_id") == qui), {})
    connus = {qui}
    for r in _table(monde, "relations"):
        if r.get("source_id") == qui and r.get("cible_id") in fiches:
            connus.add(r["cible_id"])
    lignes = ["---", "connus: " + ", ".join(sorted(connus)), "---", "",
              "# Ton personnage", ""]
    for k in ("nom", "titre", "naissance", "traits", "maniere", "condition", "lieu_id", "objectifs"):
        if fiche.get(k) is not None:
            lignes.append("- %s : %s" % (k, json.dumps(fiche[k], ensure_ascii=False)))
    lignes += ["", "# Ce que tu tiens pour vrai", ""]
    lignes += ["- " + str(c) for c in intention.get("croyances") or []]
    if intention.get("intention"):
        lignes += ["", "# Ce que tu poursuis", "", str(intention["intention"])]
    lignes += ["", "Ces croyances sont les tiennes, pas une garantie de vérité. "
               "Ce qui n'est pas établi ici ou dans ton fil reste inconnu."]
    return "\n".join(lignes)


def main(argv=None):
    import argparse
    import racines
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--ajouter", nargs="+", default=[])
    ap.add_argument("--convertir", action="store_true")
    ap.add_argument("--liste", action="store_true")
    a = ap.parse_args(argv)
    monde = Path(racines.etat()).parent
    if a.ajouter:
        configurer(monde, a.ajouter, convertir=a.convertir)
    for x in lister(monde):
        print("%s — %s" % (x.get("personnage_id") or x.get("id"), x.get("nom", "")))
