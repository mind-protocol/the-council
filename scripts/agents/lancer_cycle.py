"""LANCER UN CYCLE PNJPJ, par monde — collecte, scellement, resolution, scenes.

    python scripts/lancer_cycle.py --monde serenissima                 # a sec : le plan, rien ne part
    python scripts/lancer_cycle.py --monde serenissima --jusqu-a collecte --vraiment
    python scripts/lancer_cycle.py --monde serenissima --reprendre <cycle.json> --jusqu-a resolution --vraiment

Par defaut on est A SEC : on montre ce qui serait lance et on n'appelle aucun
modele. Le modele se choisit par role, par l'environnement de l'appel seul
(`cycle_mesures.env_modele`) : la config globale `.agents-runtime/config.json`
n'est jamais reecrite. La partie racine (`etat/`) est refusee.
"""
import argparse
import concurrent.futures
import io
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from agents import cycle_mesures as mesures
from agents import cycle_strategique as cycle
from agents import pnjpj, runtime

DEPOT = Path(runtime.RACINE)
PHASES = ("collecte", "resolution", "scenes")
CONCURRENCE_MAX = runtime.MAX_SESSIONS_ACTIVES - 1


# ---------------------------------------------------------------- le monde

def dossier_monde(monde, depot=None):
    depot = Path(depot or DEPOT)
    if not monde or monde.strip() in {".", ".."} or "/" in monde or "\\" in monde:
        raise ValueError("--monde <id> sous mondes/ obligatoire ; la partie racine est refusee")
    chemin = (depot / "mondes" / monde).resolve()
    if not chemin.is_dir():
        raise ValueError("monde introuvable : " + str(chemin))
    return chemin


def chemin_reglage(monde_dir):
    return Path(monde_dir) / ".agents-runtime" / "wake-loop-config.json"


def reglage(monde_dir):
    p = chemin_reglage(monde_dir)
    return cycle.read(p) if p.exists() else {}


def verifier_pas_en_pause(monde_dir):
    r = reglage(monde_dir)
    if r.get("paused"):
        raise ValueError("jeu en pause dans ce monde (%s) : aucun cycle ne part"
                         % chemin_reglage(monde_dir))
    return r


def roster(monde_dir, demandes=None):
    tous = [s.get("personnage_id") or s.get("id") for s in pnjpj.lister(monde_dir)]
    tous = [p for p in tous if p]
    if not demandes:
        return tous
    inconnus = [p for p in demandes if p not in tous]
    if inconnus:
        raise ValueError("pas des sieges pnjpj de ce monde : " + ", ".join(inconnus))
    return list(dict.fromkeys(demandes))


def port_du_monde(monde, depot=None):
    try:
        confs = cycle.read(Path(depot or DEPOT) / ".claude" / "launch.json")["configurations"]
    except (OSError, ValueError, KeyError):
        return None
    for c in confs:
        args = c.get("runtimeArgs") or []
        if "--monde" in args and args[args.index("--monde") + 1:][:1] == [monde]:
            return c.get("port")
    return None


def serveur_repond(port):
    if not port:
        return False
    try:
        urllib.request.urlopen("http://localhost:%d/" % port, timeout=2).close()
        return True
    except urllib.error.HTTPError:
        return True
    except OSError:
        return False


# ---------------------------------------------------------------- le plan

def plan(a, monde_dir, participants, port, etat_cycle=None):
    phase = (etat_cycle or {}).get("phase", "a creer")
    deja = set((etat_cycle or {}).get("lots", {}))
    a_collecter = [p for p in participants if p not in deja]
    tetes = {p: (monde_dir / "chambres" / p / "joueur.md").is_file() for p in participants}
    scenes = len((etat_cycle or {}).get("scenes", [])) if etat_cycle else None
    from agents import guichet_mj
    try:
        mode_mj = guichet_mj.mode_mj() or "appel direct par runtime"
    except RuntimeError as e:
        mode_mj = str(e)
    cfg = runtime.configuration()
    moteur = "config du moteur (%s/%s)" % (cfg["fournisseur"], cfg.get("modele_" + cfg["fournisseur"]))
    return {
        "monde": monde_dir.name, "dossier": str(monde_dir), "phase_du_cycle": phase,
        "jusqu_a": a.jusqu_a, "participants": participants, "a_collecter": a_collecter,
        "tetes_absentes": [p for p, ok in tetes.items() if not ok],
        "port": port, "serveur": serveur_repond(port),
        "pilotes": {"modele": a.modele_pilote or "moteur",
                    "env": mesures.env_modele(a.modele_pilote) or moteur},
        "mj": {"modele": a.modele_mj or "moteur", "env": mesures.env_modele(a.modele_mj) or moteur,
               "mode": mode_mj},
        "coordinateur": a.coordinateur or (participants[0] if participants else None),
        "concurrence": borne(a.concurrence),
        "sessions": {"collecte": len(a_collecter),
                     "resolution": 1 if a.jusqu_a in ("resolution", "scenes") else 0,
                     "scenes": ("une par commande de scene" if scenes is None else scenes)
                     if a.jusqu_a == "scenes" else 0},
        "config_globale": "inchangee (" + runtime.CONFIG + ")",
    }


def imprimer_plan(p, ecrire=print):
    ecrire("Cycle PNJPJ — monde %s (%s), phase %s, jusqu'a %s" % (
        p["monde"], p["dossier"], p["phase_du_cycle"], p["jusqu_a"]))
    ecrire("  %d participants : %s" % (len(p["participants"]), ", ".join(p["participants"])))
    ecrire("  a collecter : %d ; tetes joueur.md absentes (pnjpj en prepare une) : %s" % (
        len(p["a_collecter"]), ", ".join(p["tetes_absentes"]) or "aucune"))
    ecrire("  serveur du monde : port %s, %s" % (p["port"], "repond" if p["serveur"] else "NE REPOND PAS"))
    ecrire("  pilotes : %s %s" % (p["pilotes"]["modele"], p["pilotes"]["env"]))
    ecrire("  MJ : %s %s ; mode MJ : %s" % (p["mj"]["modele"], p["mj"]["env"], p["mj"]["mode"]))
    ecrire("  coordinateur : %s ; concurrence : %d (plafond moteur %d)" % (
        p["coordinateur"], p["concurrence"], runtime.MAX_SESSIONS_ACTIVES))
    s = p["sessions"]
    ecrire("  sessions : collecte %s (une par pilote, +1 si son JSON est a reformater), "
           "resolution %s (le coordinateur ; ses reveils de pairs en plus), scenes %s"
           % (s["collecte"], s["resolution"], s["scenes"]))
    ecrire("  config globale : " + p["config_globale"])


def borne(n):
    return max(1, min(int(n or CONCURRENCE_MAX), CONCURRENCE_MAX))


# ---------------------------------------------------------------- le cycle

def creer(monde_dir, participants):
    racine_cycles = monde_dir / ".agents-runtime" / "cycles"
    nom = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    dossier, n = racine_cycles / nom, 1
    while dossier.exists():  # deux lancements dans la meme seconde
        n += 1
        dossier = racine_cycles / ("%s-%d" % (nom, n))
    dossier.mkdir(parents=True, exist_ok=False)
    shutil.copytree(monde_dir / "etat", dossier / "etat-depart")
    if (monde_dir / "prompts").is_dir():
        shutil.copytree(monde_dir / "prompts", dossier / "prompts-depart")
    fichier = dossier / "cycle.json"
    cycle.create(fichier, {"id": dossier.name, "world": monde_dir.name,
                           "start_source": str(dossier / "etat-depart"),
                           "participants": [{"id": p, "controller": "pilot"} for p in participants]})
    return fichier


def ouvrir(chemin, monde_dir):
    fichier = Path(chemin).resolve()
    if not fichier.is_relative_to((monde_dir / ".agents-runtime" / "cycles").resolve()):
        raise ValueError("ce cycle n'appartient pas au monde " + monde_dir.name)
    if not fichier.exists():
        raise ValueError("cycle introuvable : " + str(fichier))
    return fichier


def armer(fichier, monde_dir, concurrence, source):
    with cycle.locked(fichier):
        etat = cycle.read(fichier)
        etat.update(paused=False, resume_source=source)
        cycle.write(fichier, etat)
    r = reglage(monde_dir)
    r.update(paused=False, strategyCycleRequired=True, cycleFile=str(fichier),
             concurrency=concurrence, world=monde_dir.name, resume_source=source)
    cycle.write(chemin_reglage(monde_dir), r)


def _executer(cmd, env, cwd, log):
    with io.open(log, "w", encoding="utf-8") as sortie:
        return subprocess.run(cmd, cwd=cwd, env=env, stdout=sortie,
                              stderr=subprocess.STDOUT).returncode


def jouer_pilote(fichier, monde_dir, qui, modele, port, depot=None):
    depot = Path(depot or DEPOT)
    dossier = fichier.parent
    cmd = [sys.executable, str(depot / "scripts" / "joueur_pnj.py"), "--monde", monde_dir.name,
           "--qui", qui, "--tours", "1", "--cycle-file", str(fichier)]
    if port:
        cmd += ["--port", str(port)]
    env = mesures.env_pour(os.environ, modele)
    env.update(CONSEIL_MONDE=monde_dir.name, PYTHONIOENCODING="utf-8")
    env.pop("LE_CONSEIL_PILOTE_GENERATION", None)
    generation = reglage(monde_dir).get("generation_pilotes")
    if generation:  # joueur_pnj la mele a l'identifiant de session du siege
        env["LE_CONSEIL_PILOTE_GENERATION"] = ":g%d" % int(generation)
    env.pop("CONSEIL_RACINE", None)
    debut = time.time()
    code = _executer(cmd, env, str(depot), str(dossier / (qui + ".log")))
    mesures.relever(str(dossier), "collecte", "pilote", qui, qui + "-joueur",
                    debut, time.time(), modele, code)
    return qui, code


def collecter(fichier, monde_dir, modele, concurrence, port, ecrire=print, depot=None):
    etat = cycle.read(fichier)
    if etat["phase"] != "collecting":
        return etat
    a_faire = [p["id"] for p in etat["participants"] if p["id"] not in etat["lots"]]
    echecs = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=concurrence) as pool:
        futurs = [pool.submit(jouer_pilote, fichier, monde_dir, p, modele, port, depot)
                  for p in a_faire]
        for f in concurrent.futures.as_completed(futurs):
            qui, code = f.result()
            ecrire(qui + " : " + ("lot recu" if code == 0 else "ECHEC (voir %s.log)" % qui))
            if code:
                echecs.append(qui)
    etat = cycle.read(fichier)
    manquants = [p["id"] for p in etat["participants"] if p["id"] not in etat["lots"]]
    if manquants:
        cycle.write(fichier.parent / "erreurs.json", {"echecs": sorted(echecs), "manquants": manquants})
        raise RuntimeError("collecte incomplete (%s) : reprendre avec --reprendre %s"
                           % (", ".join(manquants), fichier))
    cycle.seal(fichier)
    ecrire("%d/%d lots ; collecte scellee" % (len(etat["lots"]), len(etat["participants"])))
    return cycle.read(fichier)


def _garde_mj(monde_dir):
    from agents.expose import mj
    if Path(mj.ETAT).resolve() != (monde_dir / "etat").resolve():
        raise RuntimeError("le MJ charge %s, pas le monde %s : passer par scripts/lancer_cycle.py"
                           % (mj.ETAT, monde_dir.name))
    return mj


def resoudre(fichier, monde_dir, coordinateur, modele):
    etat = cycle.read(fichier)
    if etat["phase"] != "strategic_resolution":
        return etat
    _garde_mj(monde_dir)
    with mesures.env_temporaire(modele):
        debut = time.time()
        try:
            return cycle.resolve(fichier, coordinateur)
        finally:
            mesures.relever(str(fichier.parent), "resolution", "mj-coordinateur", coordinateur,
                            "mj", debut, time.time(), modele)


def files_de_scenes(commandes):
    """Regroupe les scenes en files : deux scenes qui partagent un personnage ou
    un MJ vont dans la meme file, dans l'ordre de la resolution ; des files
    distinctes n'ont rien en commun et peuvent se jouer en meme temps."""
    parent = list(range(len(commandes)))

    def racine(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    vu = {}
    for i, c in enumerate(commandes):
        gens = set(c.get("characters") or []) | {"mj:" + str(c.get("target_mj")).removeprefix("mj-")}
        for g in gens:
            if g in vu:
                parent[racine(i)] = racine(vu[g])
            vu[g] = i
    files = {}
    for i, c in enumerate(commandes):
        files.setdefault(racine(i), []).append(c)
    return list(files.values())


def jouer_scenes(fichier, monde_dir, participants, modele, ecrire=print, concurrence=1):
    etat = cycle.read(fichier)
    if etat["phase"] != "detailed_scenes":
        raise RuntimeError("scenes impossibles avant la resolution commune")
    mj = _garde_mj(monde_dir)
    from agents.mj_pnjpj import proprietaire
    for commande in etat["scenes"]:
        if str(commande["target_mj"]).removeprefix("mj-") not in participants:
            raise ValueError("MJ cible hors du cycle : " + str(commande["target_mj"]))

    def jouer(commande):
        cible = str(commande["target_mj"]).removeprefix("mj-")
        trace = fichier.parent / ("scene-" + str(commande["id"]).replace("/", "-").replace("\\", "-") + ".txt")
        if trace.exists():
            return
        message = ("Joue cette scène alignée sur la résolution stratégique commune. "
                   "Respecte les décisions des PNJPJ. Tu tiens les dialogues. Consulte les MJ "
                   "concernés en cas d'incohérence, un seul responsable par effet. Commande :\n"
                   + json.dumps(commande, ensure_ascii=False))
        session = mj.identifiant_de_session(proprietaire(cible))
        debut = time.time()
        try:
            trace.write_text(mj.appeler_mj(cible, message, "SCENE_CYCLE_STRATEGIQUE"),
                             encoding="utf-8")
        finally:
            mesures.relever(str(fichier.parent), "scenes", "mj-scene", cible, "mj",
                            debut, time.time(), modele, session=session)
        ecrire("scene " + str(commande["id"]) + " : jouee par mj-" + cible)

    def file(commandes):
        for commande in commandes:
            jouer(commande)

    files = files_de_scenes(etat["scenes"])
    paralleles = max(1, min(concurrence, len(files) or 1))
    # Hors de la file d'une scene, rien n'est partage : le verrou du monde n'est
    # leve que pour ces appels-la (mj.appeler_mj, verbe SCENE_CYCLE_STRATEGIQUE).
    avant = os.environ.get("LE_CONSEIL_SCENES_PARALLELES")
    with mesures.env_temporaire(modele):
        try:
            if paralleles > 1:
                os.environ["LE_CONSEIL_SCENES_PARALLELES"] = "1"
            with concurrent.futures.ThreadPoolExecutor(max_workers=paralleles) as pool:
                for f in [pool.submit(file, c) for c in files]:
                    f.result()
        finally:
            if avant is None:
                os.environ.pop("LE_CONSEIL_SCENES_PARALLELES", None)
            else:
                os.environ["LE_CONSEIL_SCENES_PARALLELES"] = avant
    return cycle.read(fichier)


# ---------------------------------------------------------------- la commande

def arguments(argv=None):
    ap = argparse.ArgumentParser(description="Lance un cycle PNJPJ dans un monde de mondes/.")
    ap.add_argument("--monde", required=True)
    ap.add_argument("--participants", help="ids separes par des virgules ; defaut : tous les sieges pnjpj")
    ap.add_argument("--modele-pilote", default="haiku", help="'moteur' = config du moteur")
    ap.add_argument("--modele-mj", default=None, help="defaut : config du moteur")
    ap.add_argument("--concurrence", type=int, default=CONCURRENCE_MAX)
    ap.add_argument("--coordinateur")
    ap.add_argument("--jusqu-a", choices=PHASES, default="collecte")
    ap.add_argument("--reprendre", help="cycle.json d'un cycle de ce monde")
    ap.add_argument("--port", type=int, help="defaut : launch.json")
    ap.add_argument("--memoire-neuve", action="store_true",
                    help="nouvelle generation de pilotes pour ce monde : tous repartent "
                         "sans la memoire des cycles precedents, durablement")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--a-sec", action="store_true", help="defaut : le plan, aucun appel")
    mode.add_argument("--vraiment", action="store_true", help="lance les appels")
    a = ap.parse_args(argv)
    for cle in ("modele_pilote", "modele_mj"):
        if str(getattr(a, cle) or "").casefold() == "moteur":
            setattr(a, cle, None)
    return a


def lancer(a, depot=None, ecrire=print):
    monde_dir = dossier_monde(a.monde, depot)
    fichier = ouvrir(a.reprendre, monde_dir) if a.reprendre else None
    etat = cycle.read(fichier) if fichier else None
    if etat:
        participants = [p["id"] for p in etat["participants"]]
        if a.participants and set(a.participants.split(",")) != set(participants):
            raise ValueError("--participants differe du roster du cycle repris")
    else:
        participants = roster(monde_dir, [p.strip() for p in (a.participants or "").split(",") if p.strip()])
    if not participants:
        raise ValueError("aucun siege pnjpj dans " + str(monde_dir))
    coordinateur = a.coordinateur or participants[0]
    if coordinateur not in participants:
        raise ValueError("le coordinateur doit etre un participant : " + coordinateur)
    port = a.port or port_du_monde(monde_dir.name, depot)
    p = plan(a, monde_dir, participants, port, etat)
    imprimer_plan(p, ecrire)
    generation = int(reglage(monde_dir).get("generation_pilotes") or 0)
    if getattr(a, "memoire_neuve", False):
        if etat:
            raise ValueError("--memoire-neuve ouvre un cycle neuf : pas avec --reprendre")
        ecrire("  memoire des pilotes : generation %d -> %d (sessions neuves)" % (generation, generation + 1))
    else:
        ecrire("  memoire des pilotes : generation %d (sessions reprises)" % generation)
    if not a.vraiment:
        ecrire("A SEC : rien n'a ete lance. Ajouter --vraiment pour lancer.")
        return None
    verifier_pas_en_pause(monde_dir)
    if etat and etat["phase"] not in {"collecting", "strategic_resolution", "detailed_scenes"}:
        raise ValueError("phase inconnue : " + str(etat["phase"]))
    if p["a_collecter"] and (not etat or etat["phase"] == "collecting") and not serveur_repond(port):
        raise RuntimeError("le serveur du monde ne repond pas sur le port %s : lance-le d'abord" % port)
    if getattr(a, "memoire_neuve", False):
        r = reglage(monde_dir)
        r["generation_pilotes"] = generation + 1
        cycle.write(chemin_reglage(monde_dir), r)
    fichier = fichier or creer(monde_dir, participants)
    armer(fichier, monde_dir, borne(a.concurrence),
          "lancer_cycle %s %s" % (monde_dir.name, datetime.now(timezone.utc).isoformat()))
    ecrire("CYCLE " + str(fichier))
    try:
        etat = collecter(fichier, monde_dir, a.modele_pilote, borne(a.concurrence), port, ecrire, depot)
        if a.jusqu_a in ("resolution", "scenes"):
            etat = resoudre(fichier, monde_dir, coordinateur, a.modele_mj)
            ecrire("resolution commune inscrite ; %d scenes commandees" % len(etat["scenes"]))
        if a.jusqu_a == "scenes":
            etat = jouer_scenes(fichier, monde_dir, participants, a.modele_mj, ecrire, borne(a.concurrence))
    finally:
        mesures.imprimer_total(str(fichier.parent), ecrire)
    return fichier


def main(argv=None):
    a = arguments(argv)
    if not a.vraiment:
        a.a_sec = True
    try:
        lancer(a)
    except (ValueError, RuntimeError) as e:
        print("REFUS : " + str(e), file=sys.stderr)
        return 2
    return 0
