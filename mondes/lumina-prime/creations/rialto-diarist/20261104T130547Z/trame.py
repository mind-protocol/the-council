#!/usr/bin/env python3
"""Valide le registre de La Trame et en dérive une carte sans dépendance externe."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


ETATS = {"intention", "en_cours", "bloque", "realise", "abandonne", "inconnu"}


def charger(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as stream:
        data = json.load(stream)
    if not isinstance(data, dict) or not isinstance(data.get("projets"), list):
        raise ValueError("La racine doit contenir une liste 'projets'.")
    return data


def analyser(data: dict[str, Any], base: Path) -> dict[str, Any]:
    erreurs: list[str] = []
    projets = data["projets"]
    ids: dict[str, dict[str, Any]] = {}
    for index, projet in enumerate(projets):
        prefixe = f"projets[{index}]"
        if not isinstance(projet, dict):
            erreurs.append(f"{prefixe}: doit être un objet")
            continue
        pid = projet.get("id")
        if not isinstance(pid, str) or not pid.strip():
            erreurs.append(f"{prefixe}.id: identifiant requis")
            continue
        if pid in ids:
            erreurs.append(f"{prefixe}.id: doublon {pid!r}")
        ids[pid] = projet
        for champ in ("titre", "construit"):
            if not isinstance(projet.get(champ), str) or not projet[champ].strip():
                erreurs.append(f"{pid}.{champ}: texte requis")
        if not isinstance(projet.get("auteurs"), list) or not projet["auteurs"]:
            erreurs.append(f"{pid}.auteurs: au moins un auteur requis")
        if projet.get("etat") not in ETATS:
            erreurs.append(f"{pid}.etat: valeur non admise {projet.get('etat')!r}")
        for champ in ("besoins", "dependances", "preuves"):
            if not isinstance(projet.get(champ), list):
                erreurs.append(f"{pid}.{champ}: liste requise")

    dependances_manquantes: list[dict[str, str]] = []
    preuves_manquantes: list[dict[str, str]] = []
    aretes: list[dict[str, str]] = []
    auteurs: set[str] = set()
    bloques: list[str] = []
    orphelins: list[str] = []

    for pid, projet in ids.items():
        auteurs.update(a for a in projet.get("auteurs", []) if isinstance(a, str))
        deps = projet.get("dependances", [])
        if not deps:
            orphelins.append(pid)
        for cible in deps:
            if cible in ids:
                aretes.append({"de": pid, "vers": cible, "type": "depend_de"})
            else:
                dependances_manquantes.append({"projet": pid, "cible": str(cible)})
        if projet.get("etat") == "bloque":
            bloques.append(pid)
        for preuve in projet.get("preuves", []):
            if isinstance(preuve, dict) and preuve.get("type") in {"fichier", "verification"}:
                chemin = preuve.get("chemin")
                if not isinstance(chemin, str) or not (base / chemin).is_file():
                    preuves_manquantes.append({"projet": pid, "chemin": str(chemin)})

    return {
        "valide": not erreurs and not preuves_manquantes,
        "erreurs": erreurs,
        "statistiques": {"projets": len(ids), "auteurs": len(auteurs), "aretes": len(aretes)},
        "auteurs": sorted(auteurs),
        "aretes": aretes,
        "projets_bloques": sorted(bloques),
        "projets_sans_dependance": sorted(orphelins),
        "dependances_manquantes": dependances_manquantes,
        "preuves_manquantes": preuves_manquantes,
    }


def echapper_dot(texte: str) -> str:
    return texte.replace("\\", "\\\\").replace('"', '\\"')


def rendre_dot(data: dict[str, Any], rapport: dict[str, Any]) -> str:
    lignes = ["digraph LaTrame {", "  rankdir=LR;", '  graph [label="La Trame v0", labelloc=t];']
    for auteur in rapport["auteurs"]:
        lignes.append(f'  "a:{echapper_dot(auteur)}" [shape=ellipse, label="{echapper_dot(auteur)}"];')
    for projet in data["projets"]:
        pid = echapper_dot(projet["id"])
        titre = echapper_dot(projet["titre"])
        couleur = "#d98b5f" if projet["etat"] == "bloque" else "#8f7ac8"
        lignes.append(f'  "p:{pid}" [shape=box, style=filled, fillcolor="{couleur}", label="{titre}\\n[{projet["etat"]}]"];')
        for auteur in projet["auteurs"]:
            lignes.append(f'  "a:{echapper_dot(auteur)}" -> "p:{pid}" [label="crée"];')
    for arete in rapport["aretes"]:
        lignes.append(f'  "p:{echapper_dot(arete["de"])}" -> "p:{echapper_dot(arete["vers"])}" [style=dashed, label="dépend de"];')
    lignes.append("}")
    return "\n".join(lignes) + "\n"


def rendre_markdown(data: dict[str, Any], rapport: dict[str, Any]) -> str:
    lignes = ["# Carte de La Trame v0", "", f"{rapport['statistiques']['projets']} projet(s), {rapport['statistiques']['auteurs']} auteur(s), {rapport['statistiques']['aretes']} dépendance(s) résolue(s).", ""]
    for projet in data["projets"]:
        lignes += [f"## {projet['titre']}", "", f"- État déclaré : `{projet['etat']}`", f"- Auteur(s) : {', '.join(projet['auteurs'])}", f"- Construit : {projet['construit']}", f"- Besoins : {', '.join(projet['besoins']) or 'aucun déclaré'}", f"- Dépendances : {', '.join(projet['dependances']) or 'aucune déclarée'}", ""]
    lignes += ["## Diagnostics", "", f"- Bloqués : {', '.join(rapport['projets_bloques']) or 'aucun'}", f"- Sans dépendance déclarée : {', '.join(rapport['projets_sans_dependance']) or 'aucun'}", f"- Dépendances manquantes : {len(rapport['dependances_manquantes'])}", f"- Preuves fichier manquantes : {len(rapport['preuves_manquantes'])}", ""]
    return "\n".join(lignes)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path("projets.json"))
    parser.add_argument("--sortie", type=Path, default=Path("sorties"))
    args = parser.parse_args()
    source = args.source.resolve()
    data = charger(source)
    rapport = analyser(data, source.parent)
    args.sortie.mkdir(parents=True, exist_ok=True)
    (args.sortie / "rapport.json").write_text(json.dumps(rapport, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (args.sortie / "carte.dot").write_text(rendre_dot(data, rapport), encoding="utf-8")
    (args.sortie / "carte.md").write_text(rendre_markdown(data, rapport), encoding="utf-8")
    print(json.dumps(rapport["statistiques"], ensure_ascii=False), "valide=" + str(rapport["valide"]).lower())
    return 0 if rapport["valide"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
