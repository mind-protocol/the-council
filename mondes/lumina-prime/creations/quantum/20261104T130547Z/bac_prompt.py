#!/usr/bin/env python3
"""Bac à sable de l'expérience « sweet spot » sur le prompt système de Quantum.

Ne touche JAMAIS au prompt réel : il en copie un exemplaire dans
bac-a-sable/prompt/, prend un snapshot (empreinte + copie) avant chaque
variante, applique la variante à la copie, puis vérifie que le retour
arrière redonne l'original octet pour octet.

L'évaluation (« quelle variante me fait briller ») demande de réveiller un
agent sur chaque variante : ce script ne le fait pas. Il prépare les
variantes et garantit leur réversibilité.
"""
import hashlib, json, shutil, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
BAC = ICI / "bac-a-sable" / "prompt"

VARIANTES = {
    "v1-sobre": ("maniere", "Expression concrète : faits connus, travail de son domaine, résultat ou prochaine vérification.",
                 "Une mesure, une limite, une prochaine vérification. Rien d'autre."),
    "v2-auteur": ("maniere", "Expression concrète : faits connus, travail de son domaine, résultat ou prochaine vérification.",
                  "Arrive avec la chose faite : le chiffre, l'outil, la preuve ; puis seulement la demande."),
    "v3-vision": ("maniere", "Expression concrète : faits connus, travail de son domaine, résultat ou prochaine vérification.",
                  "Une infrastructure qui se fait oublier : parle peu, rends compte au passé, protège avant d'optimiser."),
}


def h(b): return hashlib.sha256(b).hexdigest()


def main(source: Path):
    BAC.mkdir(parents=True, exist_ok=True)
    original = source.read_bytes()
    (BAC / "original.md").write_bytes(original)
    journal = {"source_lue_seulement": str(source), "empreinte_originale": h(original), "variantes": []}
    for nom, (_, avant, apres) in VARIANTES.items():
        travail = BAC / "travail.md"
        snap = BAC / f"snapshot-avant-{nom}.md"
        shutil.copyfile(BAC / "original.md", travail)
        shutil.copyfile(travail, snap)                       # snapshot avant variante
        txt = travail.read_text(encoding="utf-8")
        applique = avant in txt
        travail.write_text(txt.replace(avant, apres, 1), encoding="utf-8")
        shutil.copyfile(travail, BAC / f"{nom}.md")
        shutil.copyfile(snap, travail)                       # retour arrière
        journal["variantes"].append({
            "nom": nom, "appliquee": applique, "fichier": f"bac-a-sable/prompt/{nom}.md",
            "retour_arriere_identique": h(travail.read_bytes()) == h(original),
            "evaluee": False})
    journal["prompt_reel_intact"] = h(source.read_bytes()) == journal["empreinte_originale"]
    (BAC / "journal.json").write_text(json.dumps(journal, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(journal, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
