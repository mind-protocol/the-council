#!/usr/bin/env python3
"""Registre des engagements de la maire de Lumina Prime.

Applique deux règles adoptées sous 20307 :
  1. une décision, promesse ou échéance n'engage la cité que si elle est
     inscrite dans un livre ;
  2. la règle du délai : accusé ou renvoi le jour même, réponse de fond à
     l'échéance annoncée, et si le délai glisse, un nouvel état avec un
     responsable et une date AVANT le terme.

Commandes :
  python registre.py verifier             contrôle la forme du registre
  python registre.py etat --a "J3 18:00"  ce qui est dû, en retard, en attente
  python registre.py condition <id>       évalue une décision conditionnelle
  python registre.py constat <id> <cond> oui|non --par <nom> [--fichier f]
                                           inscrit un constat (écrit un nouveau
                                           fichier, ne touche pas l'original
                                           sauf si --fichier le désigne)
L'horloge est exprimée en « Jn HH:MM » (ou « Jn », lu comme Jn 00:00).
"""
import argparse
import json
import re
import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
DEFAUT = ICI / "registre.json"
NATURES = {"decision", "reserve", "echeance", "levee", "decision_conditionnelle", "reponse"}
STATUTS = {"fait", "en_attente", "autorise", "en_vigueur", "glisse", "caduc", "rempli", "non_rempli"}
HEURE = re.compile(r"^J(\d+)(?:\s+(\d{1,2}):(\d{2}))?$")


def minutes(t):
    """« J3 18:00 » -> minutes depuis J1 00:00. Lève ValueError si illisible."""
    m = HEURE.match(t.strip())
    if not m:
        raise ValueError(f"heure illisible : {t!r}")
    jour, h, mi = int(m.group(1)), int(m.group(2) or 0), int(m.group(3) or 0)
    if jour < 1 or h > 23 or mi > 59:
        raise ValueError(f"heure hors bornes : {t!r}")
    return (jour - 1) * 1440 + h * 60 + mi


def jour(t):
    return minutes(t) // 1440 + 1


def charger(chemin):
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)


def verifier(reg):
    """Rend la liste des fautes. Vide = registre conforme."""
    fautes, vus = [], set()
    for e in reg.get("engagements", []):
        i = e.get("id", "?")
        if i in vus:
            fautes.append(f"{i}: id doublé")
        vus.add(i)
        if not e.get("livre"):
            fautes.append(f"{i}: aucun livre — n'engage pas la cité (20307)")
        if not e.get("responsable"):
            fautes.append(f"{i}: aucun responsable")
        if e.get("nature") not in NATURES:
            fautes.append(f"{i}: nature inconnue {e.get('nature')!r}")
        if e.get("statut") not in STATUTS:
            fautes.append(f"{i}: statut inconnu {e.get('statut')!r}")
        for champ in ("decide_le", "echeance", "accuse"):
            if e.get(champ):
                try:
                    minutes(e[champ])
                except ValueError as err:
                    fautes.append(f"{i}: {champ} {err}")
        if e.get("nature") == "echeance" and not e.get("echeance"):
            fautes.append(f"{i}: échéance sans date")
        if e.get("nature") in {"decision_conditionnelle", "reserve"} and not e.get("conditions"):
            fautes.append(f"{i}: conditionnel sans conditions")
        for g in e.get("glissements", []):
            if not g.get("responsable") or not g.get("nouvelle_echeance") or not g.get("le"):
                fautes.append(f"{i}: glissement incomplet (responsable, date, nouvelle échéance)")
                continue
            try:
                if minutes(g["le"]) >= minutes(g.get("ancien_terme") or e["echeance"]):
                    fautes.append(f"{i}: glissement déclaré au terme ou après — il devait l'être avant")
            except (ValueError, KeyError) as err:
                fautes.append(f"{i}: glissement {err}")
    return fautes


def terme(e):
    """L'échéance qui vaut maintenant : la dernière nouvelle échéance si glissement."""
    g = e.get("glissements") or []
    return g[-1]["nouvelle_echeance"] if g else e.get("echeance")


def etat(reg, maintenant):
    """Classe chaque engagement à l'heure donnée selon la règle du délai."""
    now = minutes(maintenant)
    lignes = []
    for e in reg["engagements"]:
        i, st = e["id"], e["statut"]
        t = terme(e)
        if st in {"fait", "autorise", "rempli", "non_rempli", "caduc"}:
            cls = "clos"
        elif e.get("conditions"):
            ouvertes = [c["id"] for c in e["conditions"] if c.get("remplie") is not True]
            cls = "attend constat: " + ", ".join(ouvertes) if ouvertes else "conditions remplies — à trancher"
        elif t:
            cls = "court"
            dec = e.get("decide_le")
            if dec and not e.get("accuse") and jour(maintenant) > jour(dec) and e["nature"] == "echeance":
                cls = "accusé manquant (devait venir le jour même)"
            if now > minutes(t):
                cls = "EN RETARD — terme passé sans réponse ni nouvel état"
            elif minutes(t) - now <= 360:
                cls += " ; terme dans moins de six heures"
        else:
            cls = st
        lignes.append((i, e["responsable"], t or "—", cls))
    return lignes


def condition(e):
    conds = e.get("conditions") or []
    if not conds:
        return "aucune condition"
    if any(c.get("remplie") is False for c in conds):
        return "SINON — " + e.get("sinon", "non rempli")
    if all(c.get("remplie") is True for c in conds):
        return "SI REMPLIES — " + e.get("si_remplies", "rempli")
    manquent = [c["texte"] for c in conds if c.get("remplie") is None]
    return "EN ATTENTE — constat manquant : " + " ; ".join(manquent)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--fichier", default=str(DEFAUT))
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("verifier")
    pe = sp.add_parser("etat")
    pe.add_argument("--a", required=True, help="heure de lecture, ex. « J3 18:00 »")
    pc = sp.add_parser("condition")
    pc.add_argument("id")
    pk = sp.add_parser("constat")
    pk.add_argument("id")
    pk.add_argument("cond")
    pk.add_argument("valeur", choices=["oui", "non"])
    pk.add_argument("--par", required=True)
    pk.add_argument("--sortie", required=True, help="fichier où écrire le registre mis à jour")
    a = p.parse_args(argv)
    reg = charger(a.fichier)
    par_id = {e["id"]: e for e in reg["engagements"]}

    if a.cmd == "verifier":
        fautes = verifier(reg)
        for f in fautes:
            print("FAUTE", f)
        print(f"{len(reg['engagements'])} engagements, {len(fautes)} faute(s)")
        return 1 if fautes else 0
    if a.cmd == "etat":
        for i, resp, t, cls in etat(reg, a.a):
            print(f"{i:<14} {resp:<8} {t:<6} {cls}")
        return 0
    if a.cmd == "condition":
        e = par_id.get(a.id)
        if not e:
            print("inconnu :", a.id)
            return 2
        print(f"{a.id}: {condition(e)}")
        return 0
    if a.cmd == "constat":
        e = par_id.get(a.id)
        c = next((c for c in (e or {}).get("conditions", []) if c["id"] == a.cond), None)
        if not c:
            print("condition inconnue")
            return 2
        c["remplie"] = a.valeur == "oui"
        c["constat_par"] = a.par
        with open(a.sortie, "w", encoding="utf-8") as f:
            json.dump(reg, f, ensure_ascii=False, indent=2)
        print(f"{a.id}/{a.cond} = {a.valeur} (par {a.par}) -> {condition(e)}")
        return 0


if __name__ == "__main__":
    sys.exit(main())
