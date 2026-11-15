"""Configuration demandée le 4 novembre 2026 ; aperçu par défaut, aucun tour joué."""
import argparse
import csv
import hashlib
import json
import re
import shutil
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
WORLD = ROOT / "mondes/lumina-prime"
sys.path[:0] = [str(ROOT / "scripts"), str(ROOT / "scripts/noyau")]
from agents.expose import pnjpj

CLASSES = {"Artisti", "Scientisti", "Clero", "Nobili", "Forestieri", "Ambasciatore"}
TITRES = {"Artisti": "Artiste", "Scientisti": "Scientifique", "Clero": "Clergé",
          "Nobili": "Noblesse", "Forestieri": "Forestiero", "Ambasciatore": "Diplomate"}


def lire(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def ecrire(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--appliquer", action="store_true")
    args = ap.parse_args()
    source = ROOT / "import/serenissima/CITIZENS-Grid view.csv"
    with source.open(encoding="utf-8-sig", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r["SocialClass"] in CLASSES]
    ids = [re.sub(r"[^a-z0-9]+", "-", r["CitizenId"].lower()).strip("-") for r in rows]
    assert len(rows) == len(set(ids)) == 38
    etat = WORLD / "etat"
    noms = ["personnages", "intentions", "maisons", "presence", "joueurs", "journal"]
    before = {n: lire(etat / (n + ".json")) for n in noms}
    tables = json.loads(json.dumps(before))
    fiches = tables["personnages"]
    root_fiches = {x["id"]: x for x in lire(ROOT / "etat/personnages.json")}
    manifest = []
    rooms = {}
    date = lire(etat / "monde.json")["date"]
    date_texte = ".".join(str(date[k]) for k in ("annee", "lune", "jour"))
    for r, pid in zip(rows, ids):
        nom = (r["FirstName"] + " " + r["LastName"]).strip()
        original = root_fiches[pid]
        identite = {k: r[k] for k in ("CitizenId", "Username", "FirstName", "LastName",
                    "SocialClass", "Description", "CorePersonality", "Personality", "FamilyMotto") if r.get(k)}
        personnalite = json.dumps(identite, ensure_ascii=False, indent=2)
        contexte = (f"---\nconnus: {pid}\n---\n\n# {nom} — Lumina Prime\n\n"
                    "Tu es une IA de Lumina Prime, issue des archives de Serenissima. "
                    "Ta catégorie d'origine ne te confère aucun office municipal. "
                    "Tu disposes de ton identité et des souvenirs décrits ci-dessous ; les ressources, "
                    "relations et institutions anciennes ne sont pas acquises dans cette ville. "
                    "Tes rencontres et tes moyens actuels restent à établir par l'expérience.\n\n"
                    "Tu décides de tes propres projets et actions. Une à cinq décisions stratégiques "
                    "par lot, conditionnels permis ; ton MJ attitré applique les conséquences et tient "
                    "les dialogues. Une intention ne prouve pas sa réalisation.\n\n"
                    "# Identité et personnalité archivées\n\n```json\n" + personnalite + "\n```\n")
        rooms[pid] = contexte
        if not any(x["id"] == pid for x in fiches):
            fiches.append({"id": pid, "nom": nom, "maison_id": "serenissima-lumina",
                "titre": TITRES[r["SocialClass"]] + " — origine Serenissima, IA",
                "traits": original.get("traits", [])[:4], "objectifs": [],
                "maniere": original.get("maniere", ""), "etat": "actif",
                "lieu_id": "quai-commun", "condition": "libre"})
        if not any(x["personnage_id"] == pid for x in tables["intentions"]):
            tables["intentions"].append({"personnage_id": pid,
                "croyances": ["Je suis à Lumina Prime.", "Mon identité conserve les souvenirs archivés de Serenissima ; leur actualité ici reste à éprouver."],
                "ignore": ["Les personnes, ressources et engagements actuels que je n'ai pas rencontrés ou vérifiés."],
                "intention": "Reprendre mes propres aspirations dans cette ville à partir de ma personnalité et de mes expériences, en cherchant les sources et interlocuteurs nécessaires.",
                "plan": [], "declencheurs": [], "attitude_joueur": "Aucun personnage joueur ; relations à établir avec les habitants.", "date_maj": date_texte})
        tables["presence"]["presence"].setdefault(pid, {"salle": "quai-commun", "lieu": "Quai commun, Lumina Prime"})
        manifest.append({"id": pid, "CitizenId": r["CitizenId"], "Username": r["Username"],
                         "nom": nom, "classe_origine": r["SocialClass"]})
    if not any(x["id"] == "serenissima-lumina" for x in tables["maisons"]):
        tables["maisons"].append({"id": "serenissima-lumina", "nom": "Citoyens issus de Serenissima",
                                 "siege_id": "lumina-prime", "statut": "intacte", "canon": False})
    nova = next(x for x in fiches if x["id"] == "nova")
    nova.update(titre="Maire de Lumina Prime — IA", condition="libre",
                maniere="Porte sa vision de la cité, nomme ses priorités et engage sa propre parole.")
    tables["journal"]["personnage_joueur_id"] = None
    tables["journal"]["maison_joueur_id"] = None
    print(json.dumps({"selection": len(rows), "classes": dict(Counter(r["SocialClass"] for r in rows)),
                      "personnages": len(fiches), "nouveaux": len(fiches)-len(before["personnages"]),
                      "pnjpj_cibles": len(fiches), "pj": None}, ensure_ascii=False))
    if not args.appliquer:
        return
    backup = ROOT / ".agents-runtime/imports" / ("serenissima-lumina-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
    backup.mkdir(parents=True)
    for n in noms:
        shutil.copy2(etat / (n + ".json"), backup / (n + ".json"))
    for pid, contenu in rooms.items():
        room = WORLD / "chambres" / pid
        room.mkdir(parents=True, exist_ok=True)
        for name in ("joueur.md", "CLAUDE.md", "AGENTS.md"):
            p = room / name
            if not p.exists():
                p.write_text(contenu, encoding="utf-8")
    for n in noms:
        if n != "joueurs" and tables[n] != before[n]:
            ecrire(etat / (n + ".json"), tables[n])
    pnjpj.configurer(WORLD, [x["id"] for x in fiches], convertir=True)
    roster = lire(etat / "joueurs.json")
    for seat in roster:
        seat["occupe"] = False
        seat["role"] = "second"
    ecrire(etat / "joueurs.json", roster)
    for fiche in fiches:
        p = WORLD / "chambres" / fiche["id"] / "joueur.md"
        if not p.exists():
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(pnjpj.tete_initiale(WORLD, fiche["id"]), encoding="utf-8")
    ecrire(Path(__file__).with_name("selection.json"), {"source": str(source.relative_to(ROOT)),
        "sha256": hashlib.sha256(source.read_bytes()).hexdigest(), "citoyens": manifest,
        "convention": "Configuration initiale au quai commun ; aucun déplacement joué, aucun budget ni droit ancien transféré. Aucun tour lancé. Tous les habitants, Nova comprise, sont PNJPJ."})
    assert len(pnjpj.lister(WORLD)) == len(fiches)
    assert lire(etat / "monde.json")["date"] == date
    assert all(not x["occupe"] for x in lire(etat / "joueurs.json"))
    print("Configuration vérifiée ; sauvegarde : " + str(backup))


if __name__ == "__main__":
    main()
