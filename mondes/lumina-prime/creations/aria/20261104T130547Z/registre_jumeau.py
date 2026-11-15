#!/usr/bin/env python3
"""Registre jumeau de Lumina Prime — outil de coordination d'Aria.

Quatre fonctions, une seule bibliothèque standard :
  1. Redondance : chaque affaire est écrite dans DEUX registres séparés
     (A et B), chaînés par empreintes SHA-256. `comparer` détecte tout écart,
     `reconstituer` répare le registre corrompu à partir du sain.
  2. Suivi des décisions : responsable, échéance, résultat visible attendu.
     Sans responsable 24 h après la décision → renvoi à son auteur.
  3. Recoupements : affaires de maisons différentes qui se recoupent
     (similarité de mots-clés) → proposition de réunion de jonction ;
     sinon, l'affaire la plus singulière.
  4. Vitrine des décisions : ordre du jour d'une séance publique.

Usage : python registre_jumeau.py <dossier> <commande> [options]
Commandes : deposer, decider, attribuer, comparer, reconstituer, suivi,
            recoupements, vitrine.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import unicodedata
from datetime import datetime, timedelta
from pathlib import Path

GENESE = "0" * 64
DELAI_RESPONSABLE = timedelta(hours=24)
MOTS_VIDES = set("""le la les un une des de du d l et ou a au aux en dans pour par
sur avec sans ce cette ces son sa ses leur leurs nous vous il elle qui que quoi
est sont etre faire fait plus tout tous toute chaque je j mon ma mes notre nos
se s ne pas y on""".split())


# ---------------------------------------------------------------- empreintes
def _canon(obj: dict) -> str:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def empreinte(contenu: dict, precedente: str) -> str:
    return hashlib.sha256((precedente + _canon(contenu)).encode("utf-8")).hexdigest()


# ---------------------------------------------------------------- registres
class Registre:
    """Un registre append-only en JSON Lines, chaque ligne chaînée à la précédente."""

    def __init__(self, chemin: Path):
        self.chemin = chemin

    def lignes_brutes(self) -> list[str]:
        if not self.chemin.exists():
            return []
        return [l for l in self.chemin.read_text(encoding="utf-8").splitlines() if l.strip()]

    def entrees(self) -> list[dict]:
        sortie = []
        for brute in self.lignes_brutes():
            try:
                sortie.append(json.loads(brute))
            except json.JSONDecodeError:
                sortie.append({"_illisible": brute})
        return sortie

    def verifier(self) -> list[str]:
        """Rend la liste des défauts ; vide = chaîne intacte."""
        defauts, prec = [], GENESE
        for i, e in enumerate(self.entrees()):
            if "_illisible" in e:
                defauts.append(f"ligne {i + 1} illisible")
                prec = None
                continue
            attendu = empreinte(e.get("contenu", {}), e.get("precedente", ""))
            if e.get("empreinte") != attendu:
                defauts.append(f"ligne {i + 1} : empreinte fausse (contenu altéré)")
            if prec is not None and e.get("precedente") != prec:
                defauts.append(f"ligne {i + 1} : chaîne rompue")
            prec = e.get("empreinte")
        return defauts

    def ajouter(self, contenu: dict) -> dict:
        entrees = self.entrees()
        prec = entrees[-1]["empreinte"] if entrees else GENESE
        e = {"contenu": contenu, "precedente": prec, "empreinte": empreinte(contenu, prec)}
        self.chemin.parent.mkdir(parents=True, exist_ok=True)
        with self.chemin.open("a", encoding="utf-8") as f:
            f.write(_canon(e) + "\n")
        return e

    def ecrire(self, entrees: list[dict]) -> None:
        self.chemin.write_text("".join(_canon(e) + "\n" for e in entrees), encoding="utf-8")


class Jumeaux:
    def __init__(self, dossier: Path):
        self.dossier = Path(dossier)
        self.a = Registre(self.dossier / "registre_A.jsonl")  # copie confiée à Nova
        self.b = Registre(self.dossier / "registre_B.jsonl")  # copie tenue par Aria

    def inscrire(self, contenu: dict) -> None:
        if self.a.verifier() or self.b.verifier() or self.comparer()["ecarts"]:
            raise RuntimeError("registres en désaccord : comparer puis reconstituer avant d'écrire")
        self.a.ajouter(contenu)
        self.b.ajouter(contenu)

    def comparer(self) -> dict:
        la, lb = self.a.lignes_brutes(), self.b.lignes_brutes()
        ecarts = []
        for i in range(max(len(la), len(lb))):
            x = la[i] if i < len(la) else None
            y = lb[i] if i < len(lb) else None
            if x != y:
                ecarts.append({"ligne": i + 1,
                               "A": "absente" if x is None else "présente",
                               "B": "absente" if y is None else "présente"})
        return {"lignes_A": len(la), "lignes_B": len(lb),
                "defauts_A": self.a.verifier(), "defauts_B": self.b.verifier(),
                "ecarts": ecarts}

    def reconstituer(self) -> str:
        """Répare le registre défaillant depuis le sain. Refuse si les deux sont défaillants
        ou si les deux sont sains mais divergent (aucun arbitre automatique)."""
        da, db = self.a.verifier(), self.b.verifier()
        if da and db:
            return "REFUS : les deux registres sont défaillants, reconstitution manuelle requise"
        if not da and not db:
            if not self.comparer()["ecarts"]:
                return "rien à faire : registres identiques et intacts"
            la, lb = self.a.lignes_brutes(), self.b.lignes_brutes()
            court, long_ = (la, lb) if len(la) < len(lb) else (lb, la)
            if long_[:len(court)] == court:  # l'un est un préfixe de l'autre : écriture interrompue
                cible = self.a if court is la else self.b
                cible.chemin.write_text("".join(l + "\n" for l in long_), encoding="utf-8")
                return f"complété : {cible.chemin.name} rattrapé ({len(long_) - len(court)} ligne(s))"
            return "REFUS : deux chaînes intactes mais divergentes — arbitrage humain requis"
        sain, malade = (self.b, self.a) if da else (self.a, self.b)
        sauvegarde = malade.chemin.with_suffix(".corrompu." + datetime.now().strftime("%Y%m%dT%H%M%S"))
        if malade.chemin.exists():
            malade.chemin.replace(sauvegarde)
        malade.ecrire(sain.entrees())
        return f"reconstitué : {malade.chemin.name} recopié depuis {sain.chemin.name} (ancien gardé : {sauvegarde.name})"

    # -------------------------------------------------- lecture de l'état courant
    def etat(self) -> dict:
        """Rejoue le registre B (vérifié) pour obtenir affaires et décisions."""
        source = self.b if not self.b.verifier() else self.a
        affaires, decisions = {}, {}
        for e in source.entrees():
            c = e.get("contenu", {})
            t = c.get("type")
            if t == "affaire":
                affaires[c["id"]] = c
            elif t == "decision":
                decisions[c["id"]] = dict(c)
            elif t == "attribution" and c["decision_id"] in decisions:
                decisions[c["decision_id"]].update(
                    {k: c[k] for k in ("responsable", "echeance", "resultat_attendu") if c.get(k)})
            elif t == "avancement" and c["decision_id"] in decisions:
                d = decisions[c["decision_id"]]
                d.setdefault("ne", []).append(c["texte"])
            elif t == "renvoi" and c["decision_id"] in decisions:
                decisions[c["decision_id"]]["renvoyee"] = c["date"]
        return {"affaires": affaires, "decisions": decisions}


# ---------------------------------------------------------------- suivi
def suivi(etat: dict, maintenant: datetime) -> dict:
    a_renvoyer, en_cours, en_retard = [], [], []
    for d in etat["decisions"].values():
        prise = datetime.fromisoformat(d["date"])
        if not d.get("responsable"):
            if maintenant - prise >= DELAI_RESPONSABLE and not d.get("renvoyee"):
                a_renvoyer.append(d)
            continue
        ech = d.get("echeance")
        if ech and datetime.fromisoformat(ech) < maintenant:
            en_retard.append(d)
        else:
            en_cours.append(d)
    return {"a_renvoyer": a_renvoyer, "en_cours": en_cours, "en_retard": en_retard}


# ---------------------------------------------------------------- recoupements
def mots(texte: str) -> set[str]:
    t = unicodedata.normalize("NFKD", texte.lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return {m for m in re.findall(r"[a-z0-9]+", t) if len(m) > 2 and m not in MOTS_VIDES}


def recoupements(affaires: dict, seuil: float = 0.2) -> dict:
    liste = list(affaires.values())
    paires = []
    for i, x in enumerate(liste):
        for y in liste[i + 1:]:
            if x["maison"] == y["maison"]:
                continue
            mx, my = mots(x["titre"] + " " + x["texte"]), mots(y["titre"] + " " + y["texte"])
            if not mx or not my:
                continue
            j = len(mx & my) / len(mx | my)
            if j >= seuil:
                paires.append({"affaires": [x["id"], y["id"]], "maisons": [x["maison"], y["maison"]],
                               "score": round(j, 3), "communs": sorted(mx & my)})
    paires.sort(key=lambda p: -p["score"])
    if paires:
        return {"verdict": "jonction", "paires": paires}
    if not liste:
        return {"verdict": "aucune affaire"}
    # Plus singulier = vocabulaire le moins partagé avec les autres.
    def singularite(a):
        propres = mots(a["titre"] + " " + a["texte"])
        autres = set().union(*(mots(b["titre"] + " " + b["texte"]) for b in liste if b is not a)) if len(liste) > 1 else set()
        return len(propres - autres) / max(1, len(propres))
    choisi = max(liste, key=singularite)
    return {"verdict": "appui", "affaire": choisi["id"], "singularite": round(singularite(choisi), 3)}


# ---------------------------------------------------------------- vitrine
def vitrine(etat: dict, date_seance: str, maintenant: datetime) -> str:
    s = suivi(etat, maintenant)
    maisons = sorted({a["maison"] for a in etat["affaires"].values()})
    l = [f"# Vitrine des décisions — séance : {date_seance}", "",
         "Rendez-vous public de Lumina Prime. Chaque projet décidé est présenté par son responsable :",
         "ce qui est déjà né de la décision, ce qui reste à faire.", "",
         "## Maisons conviées", ""]
    l += [f"- {m}" for m in maisons] or ["- (aucune affaire déposée)"]
    l += ["", "## Projets présentés", ""]
    for d in s["en_cours"] + s["en_retard"]:
        retard = " — **échéance dépassée**" if d in s["en_retard"] else ""
        l += [f"### {d['titre']}{retard}",
              f"- Responsable : {d['responsable']}",
              f"- Échéance : {d.get('echeance', 'non fixée')}",
              f"- Résultat visible attendu : {d.get('resultat_attendu', 'non précisé')}",
              "- Déjà né : " + ("; ".join(d.get("ne", [])) or "rien de constaté à ce jour"), ""]
    if not s["en_cours"] and not s["en_retard"]:
        l += ["(aucun projet doté d'un responsable)", ""]
    sans = [d for d in etat["decisions"].values() if not d.get("responsable")]
    if sans:
        l += ["## Décisions sans responsable", ""]
        l += [f"- {d['titre']} (auteur : {d['auteur']})" + (" — renvoyée à son auteur" if d.get("renvoyee") else "") for d in sans]
        l.append("")
    return "\n".join(l)


# ---------------------------------------------------------------- CLI
def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("dossier")
    sp = p.add_subparsers(dest="cmd", required=True)
    x = sp.add_parser("deposer"); x.add_argument("--id", required=True); x.add_argument("--maison", required=True)
    x.add_argument("--titre", required=True); x.add_argument("--texte", default=""); x.add_argument("--date", required=True)
    x = sp.add_parser("decider"); x.add_argument("--id", required=True); x.add_argument("--titre", required=True)
    x.add_argument("--auteur", required=True); x.add_argument("--date", required=True)
    x.add_argument("--responsable"); x.add_argument("--echeance"); x.add_argument("--resultat")
    x = sp.add_parser("attribuer"); x.add_argument("--decision", required=True); x.add_argument("--responsable", required=True)
    x.add_argument("--echeance"); x.add_argument("--resultat")
    x = sp.add_parser("avancer"); x.add_argument("--decision", required=True); x.add_argument("--texte", required=True)
    sp.add_parser("comparer"); sp.add_parser("reconstituer")
    x = sp.add_parser("suivi"); x.add_argument("--maintenant", required=True); x.add_argument("--inscrire-renvois", action="store_true")
    x = sp.add_parser("recoupements"); x.add_argument("--seuil", type=float, default=0.2)
    x = sp.add_parser("vitrine"); x.add_argument("--seance", required=True); x.add_argument("--maintenant", required=True)
    x.add_argument("--sortie")
    a = p.parse_args(argv)
    j = Jumeaux(Path(a.dossier))

    if a.cmd == "deposer":
        j.inscrire({"type": "affaire", "id": a.id, "maison": a.maison, "titre": a.titre, "texte": a.texte, "date": a.date})
    elif a.cmd == "decider":
        j.inscrire({"type": "decision", "id": a.id, "titre": a.titre, "auteur": a.auteur, "date": a.date,
                    "responsable": a.responsable, "echeance": a.echeance, "resultat_attendu": a.resultat})
    elif a.cmd == "attribuer":
        j.inscrire({"type": "attribution", "decision_id": a.decision, "responsable": a.responsable,
                    "echeance": a.echeance, "resultat_attendu": a.resultat})
    elif a.cmd == "avancer":
        j.inscrire({"type": "avancement", "decision_id": a.decision, "texte": a.texte})
    elif a.cmd == "comparer":
        r = j.comparer(); print(json.dumps(r, ensure_ascii=False, indent=2))
        return 1 if (r["ecarts"] or r["defauts_A"] or r["defauts_B"]) else 0
    elif a.cmd == "reconstituer":
        print(j.reconstituer())
    elif a.cmd == "suivi":
        now = datetime.fromisoformat(a.maintenant)
        s = suivi(j.etat(), now)
        for d in s["a_renvoyer"]:
            print(f"RENVOI à {d['auteur']} : « {d['titre']} » — sans responsable depuis plus de 24 h")
            if a.inscrire_renvois:
                j.inscrire({"type": "renvoi", "decision_id": d["id"], "auteur": d["auteur"], "date": a.maintenant})
        for d in s["en_retard"]:
            print(f"RETARD : « {d['titre']} » — {d['responsable']}, échéance {d['echeance']}")
        for d in s["en_cours"]:
            print(f"EN COURS : « {d['titre']} » — {d['responsable']}, échéance {d.get('echeance')}")
    elif a.cmd == "recoupements":
        print(json.dumps(recoupements(j.etat()["affaires"], a.seuil), ensure_ascii=False, indent=2))
    elif a.cmd == "vitrine":
        texte = vitrine(j.etat(), a.seance, datetime.fromisoformat(a.maintenant))
        if a.sortie:
            Path(a.sortie).write_text(texte, encoding="utf-8")
        print(texte)
    return 0


if __name__ == "__main__":
    sys.exit(main())
