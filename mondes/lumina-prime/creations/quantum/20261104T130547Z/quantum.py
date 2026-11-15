#!/usr/bin/env python3
"""Quantum — boîte à outils d'infrastructure de Lumina Prime.

Toutes les commandes LISENT la cible ; aucune n'écrit hors du dossier
de l'atelier (``--depot``, par défaut ./depot). Rien n'est restauré dans
l'état du jeu : une restauration va dans un bac à sable désigné.

  mesure      CHEMIN               capacités + blocs corrompus d'un arbre
  provenance  CHEMIN --depuis D    qui a écrit quoi, quand (git + mtimes)
  snapshot    CHEMIN --nom N       snapshot versionné, dédupliqué, 2 copies
  verifier    --nom N              contrôle des deux copies du dépôt
  restaurer   --nom N --version V --vers DIR   (DIR doit être hors état)
  cout        CHEMIN...            coût de stockage estimé d'un snapshot/jour
"""
import argparse, datetime as dt, hashlib, json, os, platform, shutil, subprocess, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
DEPOT = ICI / "depot"
RAPPORTS = ICI / "rapports"


def sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 16), b""):
            h.update(b)
    return h.hexdigest()


def fichiers(racine: Path):
    for p in sorted(racine.rglob("*")):
        if p.is_file() and ".git" not in p.parts:
            yield p


# ---------------------------------------------------------------- mesure
def corrompu(p: Path):
    """Détecte seulement les défauts prouvables sans modifier le fichier."""
    try:
        data = p.read_bytes()
    except OSError as e:
        return f"illisible: {e}"
    # Un fichier vide peut être parfaitement valide. Il est compté à part par mesure().
    if not data:
        return None
    if p.suffix in (".json", ".jsonl", ".md", ".txt"):
        try:
            txt = data.decode("utf-8")
        except UnicodeDecodeError:
            return "utf-8 invalide"
        if p.suffix == ".json":
            try:
                json.loads(txt)
            except ValueError as e:
                return f"json invalide: {e}"
        if p.suffix == ".jsonl":
            for i, l in enumerate(txt.splitlines(), 1):
                if l.strip():
                    try:
                        json.loads(l)
                    except ValueError:
                        return f"jsonl invalide ligne {i}"
    return None


def mesure(racine: Path):
    n = taille = vides = 0
    corr = []
    for p in fichiers(racine):
        n += 1
        taille += p.stat().st_size
        vides += p.stat().st_size == 0
        c = corrompu(p)
        if c:
            corr.append({"fichier": str(p.relative_to(racine)), "defaut": c})
    du = shutil.disk_usage(racine)
    return {
        "date_mesure_reelle": dt.datetime.now().isoformat(timespec="seconds"),
        "cible": str(racine),
        "calcul": {"coeurs_logiques": os.cpu_count(), "machine": platform.machine(),
                   "systeme": f"{platform.system()} {platform.release()}"},
        "stockage": {"fichiers": n, "fichiers_vides": vides, "octets_cible": taille,
                     "disque_total_go": round(du.total / 1e9, 1),
                     "disque_libre_go": round(du.free / 1e9, 1)},
        "reseau": "non mesuré : aucune sonde réseau autorisée depuis l'atelier",
        "blocs_corrompus_prouves": corr,
        "fragments_recuperables": "non mesuré : aucun format de fragments ni support brut fourni",
        "moteur_simulation": moteur_sante(),
    }


def moteur_sante():
    """Sonde minimale observable : Python et espace de l'atelier, sans extrapoler à la ville."""
    test = subprocess.run([sys.executable, "-c", "print('ok')"], capture_output=True, text=True)
    return {"sonde": "processus Python isolé", "retour": test.returncode,
            "sortie_attendue": test.stdout.strip() == "ok",
            "limite": "ne prouve pas la santé du moteur de simulation de Lumina Prime"}


def geler(racines, jusqua: str):
    """Crée un témoin d'intégrité local. Il ne verrouille ni ne modifie les sources."""
    items = []
    for r in map(Path, racines):
        for p in fichiers(r):
            items.append({"racine": str(r.resolve()), "fichier": str(p.relative_to(r)),
                          "taille": p.stat().st_size, "mtime_ns": p.stat().st_mtime_ns,
                          "sha256": sha(p)})
    RAPPORTS.mkdir(exist_ok=True)
    manifeste = {"cree_le": dt.datetime.now().isoformat(timespec="seconds"),
                 "jusqua": jusqua, "mode": "surveillance non destructive",
                 "garantie": "détecte une modification ultérieure ; ne bloque aucun processus",
                 "fichiers": items}
    cible = RAPPORTS / "gel-integrite.json"
    cible.write_text(json.dumps(manifeste, ensure_ascii=False, indent=1), encoding="utf-8")
    return {"manifeste": str(cible), "fichiers_temoin": len(items), "jusqua": jusqua}


# ------------------------------------------------------------ provenance
def provenance(racine: Path, depuis: str):
    out = {"cible": str(racine), "depuis": depuis, "commits": [], "fichiers_recents": []}
    try:
        top = subprocess.run(["git", "-C", str(racine), "rev-parse", "--show-toplevel"],
                             capture_output=True, text=True, timeout=30).stdout.strip()
        if top:
            log = subprocess.run(
                ["git", "-C", top, "log", f"--since={depuis}", "--date=iso",
                 "--format=%h|%ad|%an|%s", "--name-only", "--", str(racine)],
                capture_output=True, text=True, timeout=60).stdout
            cur = None
            for l in log.splitlines():
                if "|" in l and l.count("|") >= 3:
                    h, d, a, s = l.split("|", 3)
                    cur = {"commit": h, "date": d, "auteur": a, "sujet": s, "fichiers": []}
                    out["commits"].append(cur)
                elif l.strip() and cur:
                    cur["fichiers"].append(l.strip())
    except (OSError, subprocess.SubprocessError) as e:
        out["git_erreur"] = str(e)
    seuil = dt.datetime.fromisoformat(depuis).timestamp()
    for p in fichiers(racine):
        st = p.stat()
        if st.st_mtime >= seuil:
            out["fichiers_recents"].append({
                "fichier": str(p.relative_to(racine)),
                "modifie": dt.datetime.fromtimestamp(st.st_mtime).isoformat(timespec="seconds"),
                "sha256": sha(p)[:16]})
    out["limite"] = ("Le système de fichiers ne garde pas l'identifiant du processus "
                     "écrivain ; git ne connaît que les écritures commitées. Une absence "
                     "de trace ici ne prouve pas l'absence de copie ailleurs.")
    return out


# -------------------------------------------------------------- snapshot
def copies(nom):
    return [DEPOT / "copie-a" / nom, DEPOT / "copie-b" / nom]


def snapshot(racine: Path, nom: str):
    manifeste = {"nom": nom, "source": str(racine),
                 "pris_le": dt.datetime.now().isoformat(timespec="seconds"), "fichiers": {}}
    nouveaux = 0
    for p in fichiers(racine):
        h = sha(p)
        manifeste["fichiers"][str(p.relative_to(racine)).replace("\\", "/")] = h
        for c in copies(nom):
            blob = c / "objets" / h[:2] / h
            if not blob.exists():
                blob.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, blob)
                nouveaux += 1
    for c in copies(nom):
        vdir = c / "versions"
        vdir.mkdir(parents=True, exist_ok=True)
        v = len(list(vdir.glob("v*.json"))) + 1
        (vdir / f"v{v:04d}.json").write_text(json.dumps(manifeste, ensure_ascii=False, indent=1),
                                             encoding="utf-8")
    return {"nom": nom, "version": v, "fichiers": len(manifeste["fichiers"]),
            "objets_nouveaux_par_copie": nouveaux // 2}


def verifier(nom: str):
    rapport = {}
    for c in copies(nom):
        bons = mauvais = 0
        manquants = []
        for v in sorted((c / "versions").glob("v*.json")):
            for f, h in json.loads(v.read_text(encoding="utf-8"))["fichiers"].items():
                blob = c / "objets" / h[:2] / h
                if not blob.exists():
                    manquants.append(f"{v.name}:{f}")
                elif sha(blob) == h:
                    bons += 1
                else:
                    mauvais += 1
        rapport[c.parent.name] = {"verifies": bons, "alteres": mauvais, "manquants": manquants}
    return rapport


def restaurer(nom: str, version: int, vers: Path):
    etat = (ICI.parents[2] / "etat").resolve()
    vers = vers.resolve()
    if vers == etat or etat in vers.parents or "chambres" in vers.parts:
        sys.exit("refus : on ne restaure jamais dans l'état du jeu ni dans une chambre")
    for c in copies(nom):  # copie A d'abord, B en secours
        man = c / "versions" / f"v{version:04d}.json"
        if man.exists():
            fichiers_ = json.loads(man.read_text(encoding="utf-8"))["fichiers"]
            for f, h in fichiers_.items():
                blob = c / "objets" / h[:2] / h
                if not blob.exists() or sha(blob) != h:
                    blob = copies(nom)[1] / "objets" / h[:2] / h
                d = vers / f
                d.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(blob, d)
            return {"restaure": len(fichiers_), "depuis": c.parent.name, "vers": str(vers)}
    sys.exit("version introuvable dans les deux copies")


def cout(racines):
    total = sum(p.stat().st_size for r in racines for p in fichiers(Path(r)))
    # deux copies ; pire cas sans déduplication : tout change chaque jour
    return {"octets_source": total, "premier_snapshot_2_copies": 2 * total,
            "pire_cas_30_jours": 2 * total * 30,
            "note": "la déduplication par empreinte ne recopie que ce qui a changé ; "
                    "le coût réel est entre le premier snapshot et le pire cas."}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sortie", help="écrit aussi le JSON dans ce fichier de l'atelier")
    sp = ap.add_subparsers(dest="cmd", required=True)
    a = sp.add_parser("mesure"); a.add_argument("chemin")
    a = sp.add_parser("provenance"); a.add_argument("chemin"); a.add_argument("--depuis", required=True)
    a = sp.add_parser("snapshot"); a.add_argument("chemin"); a.add_argument("--nom", required=True)
    a = sp.add_parser("verifier"); a.add_argument("--nom", required=True)
    a = sp.add_parser("restaurer"); a.add_argument("--nom", required=True)
    a.add_argument("--version", type=int, required=True); a.add_argument("--vers", required=True)
    a = sp.add_parser("cout"); a.add_argument("chemins", nargs="+")
    a = sp.add_parser("geler"); a.add_argument("chemins", nargs="+"); a.add_argument("--jusqua", required=True)
    x = ap.parse_args()
    r = {"mesure": lambda: mesure(Path(x.chemin)),
         "provenance": lambda: provenance(Path(x.chemin), x.depuis),
         "snapshot": lambda: snapshot(Path(x.chemin), x.nom),
         "verifier": lambda: verifier(x.nom),
         "restaurer": lambda: restaurer(x.nom, x.version, Path(x.vers)),
         "cout": lambda: cout(x.chemins),
         "geler": lambda: geler(x.chemins, x.jusqua)}[x.cmd]()
    rendu = json.dumps(r, ensure_ascii=False, indent=1)
    if x.sortie:
        cible = (ICI / x.sortie).resolve()
        if ICI != cible and ICI not in cible.parents:
            sys.exit("refus : --sortie doit rester dans l'atelier")
        cible.parent.mkdir(parents=True, exist_ok=True)
        cible.write_text(rendu + "\n", encoding="utf-8")
    print(rendu)


if __name__ == "__main__":
    main()
