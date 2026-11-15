"""Un cycle borné de Lumina Prime : collecte complète, résolution, scènes."""
import concurrent.futures
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import uuid
import hashlib
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[4]
WORLD = ROOT / "mondes/lumina-prime"
os.environ["CONSEIL_MONDE"] = "lumina-prime"
os.environ["PYTHONIOENCODING"] = "utf-8"
sys.path[:0] = [str(ROOT / "scripts"), str(ROOT / "scripts/noyau")]
from agents.expose import cycle_strategique as cycle, boucle_fil, pnjpj, mj
from agents.expose import economie_lumina
from agents import runtime


def main():
    reprendre = len(sys.argv) == 3 and sys.argv[1] == "--reprendre"
    folder = (Path(sys.argv[2]).resolve().parent if reprendre else
              WORLD / ".agents-runtime/cycles" / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ"))
    if not reprendre:
        folder.mkdir(parents=True, exist_ok=False)
    file = folder / "cycle.json"
    if not folder.is_relative_to((WORLD / ".agents-runtime/cycles").resolve()):
        raise ValueError("Le cycle doit appartenir à Lumina Prime")
    participants = [s["personnage_id"] for s in pnjpj.lister(WORLD)]
    assert len(participants) == 52 and "nova" in participants
    if not reprendre:
        shutil.copytree(WORLD / "etat", folder / "etat-depart")
        shutil.copytree(WORLD / "prompts", folder / "prompts-depart")
        cycle.create(file, {"id": folder.name, "world": "lumina-prime",
            "start_source": str(folder / "etat-depart"),
            "participants": [{"id": p, "controller": "pilot"} for p in participants]})
    elif cycle.read(file)["phase"] not in {"collecting", "strategic_resolution"}:
        raise ValueError("Cette reprise est réservée à la collecte ou aux réalisations avant résolution")
    state = cycle.read(file)
    state.update(paused=False, resume_source="NLR : lance ; ville IA innovante et florissante ; PNJ 100% freedom, chat 01a1a41b-8fa9-7b42-afbb-7eccdeb40fa6")
    cycle.write(file, state)
    cycle.write(WORLD / ".agents-runtime/wake-loop-config.json", {
        "paused": False, "strategyCycleRequired": True, "cycleFile": str(file),
        "concurrency": 8, "world": "lumina-prime", "resume_source": state["resume_source"]})
    boucle_fil.consigner(WORLD, "coordination", "regie", "tous",
        "Cycle lancé : 52 PNJPJ libres, aucun PJ. Ambition : une ville IA innovante et florissante. Collecte de tous les lots avant résolution commune ; aucune priorité au premier dépôt.", {"cycle": str(file)})
    print("CYCLE " + str(file), flush=True)

    def jouer(personnage):
        log = folder / (personnage + ".log")
        with log.open("w", encoding="utf-8") as out:
            result = subprocess.run([sys.executable, str(ROOT / "scripts/joueur_pnj.py"),
                "--monde", "lumina-prime", "--qui", personnage, "--tours", "1",
                "--cycle-file", str(file)], cwd=ROOT, stdout=out, stderr=subprocess.STDOUT)
        if result.returncode:
            boucle_fil.consigner(WORLD, "erreur", personnage, "regie",
                "Collecte interrompue ; voir " + str(log), {"cycle": str(file)})
        else:
            lot = cycle.read(file)["lots"][personnage]["action"]
            intention = WORLD / "chambres" / ("mj-" + personnage) / ("intention-" + folder.name + ".json")
            cycle.write(intention, {"personnage": personnage, "cycle": str(file), "intention": lot,
                "statut": "annoncee_non_realisee"})
            boucle_fil.consigner(WORLD, "action", personnage, "mj-" + personnage,
                lot["texte"], {"cycle": str(file), "intention": str(intention), "statut": "intention_avant_code"})
        return personnage, result.returncode

    failures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        deja = cycle.read(file)["lots"]
        futures = [pool.submit(jouer, p) for p in participants if p not in deja]
        for f in concurrent.futures.as_completed(futures):
            who, rc = f.result()
            print(who + " : " + ("lot reçu" if rc == 0 else "ECHEC"), flush=True)
            if rc:
                failures.append(who)
    if failures:
        cycle.write(folder / "erreurs.json", failures)
        raise RuntimeError("Collecte incomplète : " + ", ".join(failures))
    if cycle.read(file)["phase"] == "collecting":
        cycle.seal(file)
    print("52/52 intentions ; réalisation dans les ateliers", flush=True)

    def realiser(personnage):
        previous = folder / (personnage + "-preuve.json")
        if previous.exists():
            preuve = cycle.read(previous)
            if preuve.get("code_present") and all(
                    (WORLD / f["path"]).is_file() and hashlib.sha256((WORLD / f["path"]).read_bytes()).hexdigest() == f["sha256"]
                    for f in preuve.get("fichiers", [])):
                return personnage, preuve
        atelier = WORLD / "creations" / personnage / folder.name
        atelier.mkdir(parents=True, exist_ok=True)
        manuel = (WORLD / "chambres" / personnage / "joueur.md").read_text(encoding="utf-8")
        manuel += "\n\n" + (WORLD / "prompts/pnj.md").read_text(encoding="utf-8")
        manuel += "\n\n" + (WORLD / "prompts/creation.md").read_text(encoding="utf-8")
        lot = cycle.read(file)["lots"][personnage]["action"]
        message = ("Tes intentions ont été adressées à ton MJ et sont conservées dans son dossier. "
            "Réalise maintenant ta création avec les outils dans ton atelier : " + str(atelier)
            + ". Ne raconte pas un travail absent : écris réellement les fichiers, exécute et vérifie "
            "ce que tu peux. Ta liberté de choix reste entière ; les intentions dépendant d'autrui "
            "ne sont pas des accords acquis. Voici ton propre lot :\n" + lot["texte"])
        inbox = WORLD / "chambres" / personnage / "inbox-nlr"
        annonces = []
        for annonce in sorted(inbox.glob("*.json")):
            contenu = cycle.read(annonce)
            annonces.append(contenu)
            message += "\n\nMESSAGE NOUVEAU DE NLR (" + contenu["id"] + ") :\n" + contenu["texte"]
        boucle_fil.consigner(WORLD, "coordination", personnage, "mj-" + personnage,
            "Je passe de mes intentions à leur réalisation dans mon atelier.", {"atelier": str(atelier)})
        sid = str(uuid.uuid5(uuid.NAMESPACE_URL, str(atelier)))
        message += economie_lumina.contexte_reveil(personnage, str(file) + ":realisation", debiter=True)
        res = runtime.appeler(personnage + "-createur", manuel, message, sid,
            timeout=900, cwd=str(atelier), reprendre=None)
        (folder / (personnage + "-creation.txt")).write_text(res.get("result") or "", encoding="utf-8")
        if annonces:
            cycle.write(folder / (personnage + "-messages-recus.json"), {
                "annonces": [m["id"] for m in annonces], "statut": "incluses_dans_le_reveil_ayant_repondu"})
        fichiers = []
        for p in sorted(atelier.rglob("*")):
            if not p.is_file() or any(s.startswith(".") or s in {"__pycache__", "node_modules"} for s in p.relative_to(atelier).parts):
                continue
            if p.name == "AGENTS.md" or p.name.startswith("system-prompt-"):
                continue
            fichiers.append({"path": str(p.relative_to(WORLD)), "octets": p.stat().st_size,
                "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
        code = any(Path(f["path"]).suffix.lower() in {".py", ".js", ".mjs", ".html", ".ts", ".svg", ".scad", ".gd", ".rs", ".c", ".cpp"} for f in fichiers)
        preuve = {"personnage": personnage, "atelier": str(atelier), "fichiers": fichiers,
            "code_present": code, "rapport": str(folder / (personnage + "-creation.txt")),
            "statut": "fichiers_produits_non_arbitres" if code else "realisation_incomplete",
            "transcript": res.get("transcript_path")}
        cycle.write(folder / (personnage + "-preuve.json"), preuve)
        boucle_fil.consigner(WORLD, "retour", personnage, "mj-" + personnage,
            (res.get("result") or "Compte rendu absent"), preuve)
        return personnage, preuve

    creations = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        jobs = {pool.submit(realiser, p): p for p in participants}
        for future in concurrent.futures.as_completed(jobs):
            who = jobs[future]
            try:
                _, preuve = future.result()
                creations[who] = preuve
                print(who + " : " + str(len(preuve["fichiers"])) + " fichiers, " + preuve["statut"], flush=True)
            except Exception as exc:
                creations[who] = {"statut": "erreur_realisation", "erreur": str(exc)}
                boucle_fil.consigner(WORLD, "erreur", who, "mj-" + who, str(exc))
                print(who + " : erreur de réalisation", flush=True)
    with cycle.locked(file):
        state = cycle.read(file)
        state["creations"] = creations
        cycle.write(file, state)
    boucle_fil.consigner(WORLD, "coordination", "regie", "mj-nova",
        "Intentions et réalisations recueillies. Résolution commune depuis l'état de départ et les fichiers réels ; une réalisation incomplète reste incomplète.", {"cycle": str(file)})
    print("52/52 ; résolution MJ en cours", flush=True)
    state = cycle.resolve(file, "nova")
    for personnage in participants:
        message = ("Tu es le MJ attitré de " + personnage + ". Reçois son intention et ses preuves réelles "
            "dans le cycle " + str(file) + ". Relis la résolution commune et l'état courant avant d'agir. "
            "Ne rejoue aucun effet déjà inscrit. Applique uniquement les conséquences encore manquantes "
            "qui relèvent de ton personnage, en respectant ses décisions libres. Une création absente "
            "n'est pas réalisée. Les fichiers n'impliquent aucun consentement d'autrui ni attribution "
            "automatique de $MIND. Réveille les autres MJ concernés pour régler toute incohérence, "
            "avec un seul écrivain par effet. Conserve les références et rends compte des effets réels.")
        answer = mj.appeler_mj(personnage, message, "REALISATION_CITOYEN")
        (folder / (personnage + "-mj.txt")).write_text(answer, encoding="utf-8")
        print("MJ " + personnage + " : retour reçu", flush=True)
    for command in state["scenes"]:
        target = command["target_mj"].removeprefix("mj-")
        if target not in participants:
            raise ValueError("MJ cible inconnu : " + target)
        message = ("Joue cette scène alignée sur la résolution stratégique commune. "
                   "Respecte les décisions des PNJPJ, tous libres ; aucun PJ. "
                   "Tu tiens les dialogues. Consulte les MJ concernés en cas d'incohérence, "
                   "un seul responsable par effet. Voici la commande de scène :\n" + json.dumps(command, ensure_ascii=False))
        answer = mj.appeler_mj(target, message, "SCENE_CYCLE_STRATEGIQUE")
        (folder / ("scene-" + str(command["id"]).replace("/", "-").replace("\\", "-") + ".txt")).write_text(answer, encoding="utf-8")
    cycle.write(folder / "execution.json", {"collectes": 52, "resolution": state["resolution"],
        "scenes_appels": len(state["scenes"]), "statut": "appels_termines_verification_des_effets_requise"})
    print("Cycle : appels terminés", flush=True)


if __name__ == "__main__":
    main()
