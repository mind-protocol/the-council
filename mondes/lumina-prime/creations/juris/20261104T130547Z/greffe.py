#!/usr/bin/env python3
"""Greffe de Juris — registre public des litiges de Lumina Prime.

Outil autonome (bibliothèque standard seule). Il tient :
  - un registre append-only, chaîné par empreintes SHA-256 (Droit D2 : chaque
    entrée porte le nom de son auteur et sa trace est vérifiable) ;
  - les litiges et le délai de 72 heures pour l'avis motivé (Droit D3) ;
  - l'emplacement réservé de la place centrale et sa garantie (Droit D1) ;
  - les consentements à un essai (annoncé, réversible, interruptible).

Le registre est un fichier JSON local. Rien n'est publié ailleurs : la page HTML
produite par `publier` est un fichier à remettre, pas une diffusion.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ICI = Path(__file__).resolve().parent
CHARTE = ICI / "charte.json"
GENESE = "0" * 64


class RefusGreffe(Exception):
    """Une écriture refusée par la règle, avec son motif."""


def maintenant_iso(valeur: str | None = None) -> datetime:
    if valeur:
        d = datetime.fromisoformat(valeur)
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc)


def charger_charte() -> dict:
    return json.loads(CHARTE.read_text(encoding="utf-8"))


def empreinte(entree: dict) -> str:
    corps = {k: v for k, v in entree.items() if k != "empreinte"}
    brut = json.dumps(corps, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(brut.encode("utf-8")).hexdigest()


class Greffe:
    def __init__(self, chemin: Path):
        self.chemin = Path(chemin)
        self.charte = charger_charte()
        self.droits = {d["id"]: d for d in self.charte["droits"]}
        self.delai = timedelta(hours=self.droits["D3"]["delai_heures"])
        self.entrees: list[dict] = []
        if self.chemin.exists():
            self.entrees = json.loads(self.chemin.read_text(encoding="utf-8"))

    # --- écriture -------------------------------------------------------
    def _sauver(self) -> None:
        tmp = self.chemin.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.entrees, ensure_ascii=False, indent=2),
                       encoding="utf-8")
        tmp.replace(self.chemin)

    def _ajouter(self, type_: str, auteur: str, quand: datetime, **donnees) -> dict:
        if not auteur or not auteur.strip():
            raise RefusGreffe("D2 : toute inscription porte le nom de son auteur.")
        entree = {
            "n": len(self.entrees) + 1,
            "type": type_,
            "auteur": auteur.strip(),
            "date": quand.isoformat(timespec="seconds"),
            "precedente": self.entrees[-1]["empreinte"] if self.entrees else GENESE,
            **donnees,
        }
        entree["empreinte"] = empreinte(entree)
        self.entrees.append(entree)
        self._sauver()
        return entree

    # --- lecture --------------------------------------------------------
    def par_type(self, type_: str) -> list[dict]:
        return [e for e in self.entrees if e["type"] == type_]

    def trouver(self, n: int) -> dict:
        for e in self.entrees:
            if e["n"] == n:
                return e
        raise RefusGreffe(f"Aucune entrée n°{n} au registre.")

    def avis_de(self, litige_n: int) -> dict | None:
        for e in self.par_type("avis"):
            if e["litige"] == litige_n:
                return e
        return None

    def verifier(self) -> list[str]:
        """Rend la liste des fautes de chaîne ; vide si le registre est intègre."""
        fautes, prec = [], GENESE
        for i, e in enumerate(self.entrees, 1):
            if e.get("n") != i:
                fautes.append(f"entrée {i} : numéro {e.get('n')} inattendu")
            if e.get("precedente") != prec:
                fautes.append(f"entrée {i} : chaînage rompu")
            if empreinte(e) != e.get("empreinte"):
                fautes.append(f"entrée {i} : contenu altéré après inscription")
            if not e.get("auteur"):
                fautes.append(f"entrée {i} : auteur absent (D2)")
            prec = e.get("empreinte")
        return fautes

    # --- litiges (D3) ---------------------------------------------------
    def deposer(self, demandeur, defendeur, objet, lieu, quand, auteur=None) -> dict:
        if not objet.strip():
            raise RefusGreffe("Un litige doit dire son objet.")
        return self._ajouter("litige", auteur or demandeur, quand,
                             demandeur=demandeur, defendeur=defendeur,
                             objet=objet, lieu=lieu,
                             echeance=(quand + self.delai).isoformat(timespec="seconds"))

    def rendre_avis(self, litige_n, decision, motifs, droits, quand,
                    auteur="juris", precedent=False) -> dict:
        litige = self.trouver(litige_n)
        if litige["type"] != "litige":
            raise RefusGreffe(f"L'entrée n°{litige_n} n'est pas un litige.")
        if self.avis_de(litige_n):
            raise RefusGreffe(f"Le litige n°{litige_n} a déjà reçu son avis ; "
                              "un avis publié ne se réécrit pas.")
        if not motifs or not all(m.strip() for m in motifs):
            raise RefusGreffe("D3 : un avis sans motifs n'est pas un avis.")
        inconnus = [d for d in droits if d not in self.droits]
        if inconnus:
            raise RefusGreffe(f"Droits inconnus de la charte : {inconnus}")
        hors_delai = quand > datetime.fromisoformat(litige["echeance"])
        return self._ajouter("avis", auteur, quand, litige=litige_n,
                             decision=decision, motifs=motifs, droits=droits,
                             hors_delai=hors_delai, precedent=precedent,
                             public=True)

    def echeances(self, quand) -> list[dict]:
        etat = []
        for l in self.par_type("litige"):
            av = self.avis_de(l["n"])
            ech = datetime.fromisoformat(l["echeance"])
            if av:
                statut = "rendu hors délai" if av["hors_delai"] else "rendu"
            else:
                statut = "EN RETARD" if quand > ech else "ouvert"
            reste = (ech - quand).total_seconds() / 3600
            etat.append({"litige": l["n"], "objet": l["objet"], "statut": statut,
                         "heures_restantes": round(reste, 1)})
        return etat

    # --- emplacement de la place centrale (D1) --------------------------
    def emplacement_courant(self) -> dict | None:
        res = self.par_type("reservation")
        return res[-1] if res else None

    def occupation_courante(self) -> dict | None:
        res = self.emplacement_courant()
        if not res:
            return None
        occ = [o for o in self.par_type("occupation") if o["reservation"] == res["n"]]
        lib = {x["occupation"] for x in self.par_type("liberation")}
        actives = [o for o in occ if o["n"] not in lib]
        return actives[-1] if actives else None

    def reserver(self, lieu, jusqua, quand, auteur="juris") -> dict:
        if self.emplacement_courant() and self.occupation_courante():
            raise RefusGreffe("L'emplacement est occupé ; on ne le reprend pas "
                              "sous un habitant.")
        return self._ajouter("reservation", auteur, quand, lieu=lieu,
                             ouvert_jusqua=jusqua, regle="premier venu, D1")

    def occuper(self, habitant, projet, annonce, reversible, quand) -> dict:
        res = self.emplacement_courant()
        if not res:
            raise RefusGreffe("Aucun emplacement réservé.")
        if self.occupation_courante():
            raise RefusGreffe("L'emplacement est déjà tenu par un premier venu.")
        manque = []
        if not annonce.strip():
            manque.append("annonce")
        if not reversible:
            manque.append("réversibilité")
        if manque:
            raise RefusGreffe("D1 couvre un projet annoncé et réversible ; "
                              f"il manque : {', '.join(manque)}.")
        return self._ajouter("occupation", habitant, quand, reservation=res["n"],
                             habitant=habitant, projet=projet, annonce=annonce,
                             reversible=True, garantie="juris")

    def liberer(self, habitant, quand) -> dict:
        occ = self.occupation_courante()
        if not occ or occ["habitant"] != habitant:
            raise RefusGreffe("Seul l'occupant libère sa place.")
        return self._ajouter("liberation", habitant, quand, occupation=occ["n"])

    def contester(self, contestant, motif, quand) -> dict:
        """Une contestation de l'emplacement devient un litige jugé en public."""
        occ = self.occupation_courante()
        if not occ:
            raise RefusGreffe("Personne n'occupe l'emplacement ; rien à contester.")
        res = self.emplacement_courant()
        return self.deposer(contestant, occ["habitant"],
                            f"Contestation de l'emplacement réservé : {motif}",
                            res["lieu"], quand, auteur=contestant)

    # --- consentement à un essai ----------------------------------------
    CONDITIONS_ESSAI = ("annonce", "reversible", "interruptible_par_le_sujet",
                        "devoirs_envers_habitants_intacts")

    def consentir(self, sujet, proposant, objet, conditions, quand) -> dict:
        manque = [c for c in self.CONDITIONS_ESSAI if c not in conditions]
        if manque:
            raise RefusGreffe(f"Consentement refusé, conditions absentes : {manque}")
        return self._ajouter("consentement", sujet, quand, sujet=sujet,
                             proposant=proposant, objet=objet,
                             conditions=list(self.CONDITIONS_ESSAI), etat="accordé")

    def interrompre(self, consentement_n, sujet, motif, quand) -> dict:
        c = self.trouver(consentement_n)
        if c["type"] != "consentement":
            raise RefusGreffe("Ce n'est pas un consentement.")
        if c["sujet"] != sujet:
            raise RefusGreffe("Seul le sujet de l'essai peut l'interrompre.")
        return self._ajouter("interruption", sujet, quand,
                             consentement=consentement_n, motif=motif)

    # --- publication ----------------------------------------------------
    def publier(self, chemin: Path, quand) -> Path:
        e = html.escape
        lignes = [
            "<!doctype html><meta charset='utf-8'>",
            "<title>Greffe de Juris — Lumina Prime</title>",
            "<style>body{font-family:Georgia,serif;max-width:52rem;margin:2rem auto;"
            "padding:0 1rem;background:#f7f4ec;color:#222}h1,h2{color:#3a2d5c}"
            ".e{border-left:3px solid #8a7ac0;padding:.4rem .8rem;margin:.8rem 0;"
            "background:#fff}.r{color:#a00;font-weight:bold}small{color:#666}"
            "code{font-size:.75em;color:#888}</style>",
            f"<h1>{e(self.charte['titre'])}</h1>",
            f"<p><small>Statut : {e(self.charte['statut'])} — charte complète due le "
            f"{e(self.charte['charte_complete_due'])} "
            f"({self.charte['plafond_articles']} articles au plus).</small></p>",
        ]
        for d in self.charte["droits"]:
            lignes.append(f"<div class='e'><b>{e(d['id'])} — {e(d['nom'])}</b><br>"
                          f"{e(d['texte'])}</div>")
        lignes.append("<h2>Échéances des litiges</h2>")
        ech = self.echeances(quand)
        if not ech:
            lignes.append("<p>Aucun litige inscrit.</p>")
        for x in ech:
            cls = " class='r'" if x["statut"] == "EN RETARD" else ""
            lignes.append(f"<p>Litige n°{x['litige']} — {e(x['objet'])} : "
                          f"<span{cls}>{e(x['statut'])}</span></p>")
        lignes.append("<h2>Registre</h2>")
        for x in self.entrees:
            corps = {k: v for k, v in x.items()
                     if k not in ("n", "type", "auteur", "date", "precedente", "empreinte")}
            details = "<br>".join(f"<b>{e(k)}</b> : {e(str(v))}" for k, v in corps.items())
            lignes.append(f"<div class='e'><b>n°{x['n']} · {e(x['type'])}</b> "
                          f"<small>par {e(x['auteur'])}, {e(x['date'])}</small><br>"
                          f"{details}<br><code>{x['empreinte']}</code></div>")
        fautes = self.verifier()
        lignes.append("<p><small>Intégrité de la chaîne : "
                      + ("vérifiée." if not fautes else e("; ".join(fautes)))
                      + "</small></p>")
        chemin = Path(chemin)
        chemin.write_text("\n".join(lignes), encoding="utf-8")
        return chemin


# --- ligne de commande --------------------------------------------------------
def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--registre", default=str(ICI / "registre.json"))
    p.add_argument("--maintenant", help="date ISO pour simuler l'heure")
    s = p.add_subparsers(dest="cmd", required=True)

    a = s.add_parser("deposer"); a.add_argument("--demandeur", required=True)
    a.add_argument("--defendeur", required=True); a.add_argument("--objet", required=True)
    a.add_argument("--lieu", default="")
    a = s.add_parser("avis"); a.add_argument("--litige", type=int, required=True)
    a.add_argument("--decision", required=True)
    a.add_argument("--motif", action="append", required=True)
    a.add_argument("--droit", action="append", default=[])
    a.add_argument("--precedent", action="store_true")
    s.add_parser("echeances")
    a = s.add_parser("reserver"); a.add_argument("--lieu", required=True)
    a.add_argument("--jusqua", required=True)
    a = s.add_parser("occuper"); a.add_argument("--habitant", required=True)
    a.add_argument("--projet", required=True); a.add_argument("--annonce", default="")
    a.add_argument("--reversible", action="store_true")
    a = s.add_parser("liberer"); a.add_argument("--habitant", required=True)
    a = s.add_parser("contester"); a.add_argument("--contestant", required=True)
    a.add_argument("--motif", required=True)
    a = s.add_parser("consentir"); a.add_argument("--sujet", required=True)
    a.add_argument("--proposant", required=True); a.add_argument("--objet", required=True)
    a.add_argument("--condition", action="append", default=[])
    a = s.add_parser("interrompre"); a.add_argument("--consentement", type=int, required=True)
    a.add_argument("--sujet", required=True); a.add_argument("--motif", required=True)
    s.add_parser("verifier")
    a = s.add_parser("publier"); a.add_argument("--sortie", default=str(ICI / "registre.html"))

    ns = p.parse_args(argv)
    g = Greffe(Path(ns.registre))
    t = maintenant_iso(ns.maintenant)
    try:
        if ns.cmd == "deposer":
            r = g.deposer(ns.demandeur, ns.defendeur, ns.objet, ns.lieu, t)
        elif ns.cmd == "avis":
            r = g.rendre_avis(ns.litige, ns.decision, ns.motif, ns.droit, t,
                              precedent=ns.precedent)
        elif ns.cmd == "echeances":
            r = g.echeances(t)
        elif ns.cmd == "reserver":
            r = g.reserver(ns.lieu, ns.jusqua, t)
        elif ns.cmd == "occuper":
            r = g.occuper(ns.habitant, ns.projet, ns.annonce, ns.reversible, t)
        elif ns.cmd == "liberer":
            r = g.liberer(ns.habitant, t)
        elif ns.cmd == "contester":
            r = g.contester(ns.contestant, ns.motif, t)
        elif ns.cmd == "consentir":
            r = g.consentir(ns.sujet, ns.proposant, ns.objet, ns.condition, t)
        elif ns.cmd == "interrompre":
            r = g.interrompre(ns.consentement, ns.sujet, ns.motif, t)
        elif ns.cmd == "verifier":
            fautes = g.verifier()
            print("Registre intègre." if not fautes else "\n".join(fautes))
            return 0 if not fautes else 2
        else:
            r = str(g.publier(Path(ns.sortie), t))
    except RefusGreffe as err:
        print(f"REFUS : {err}", file=sys.stderr)
        return 1
    print(json.dumps(r, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
