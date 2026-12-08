"""Mesures et modeles d'un cycle PNJPJ : qui a appele quel modele, combien.

Le modele se choisit PAR ROLE par l'environnement du seul appel (sous-processus
d'un pilote, bloc d'appel du MJ) : `runtime.configuration` lit
`LE_CONSEIL_FOURNISSEUR` et `LE_CONSEIL_<FOURNISSEUR>_MODELE` avant
`.agents-runtime/config.json`, qui n'est jamais reecrit ici.

Le releve vient de `compute` : chaque `runtime.appeler` y laisse role, modele,
duree et jetons. On le relit dans la fenetre de temps de l'appel.
"""
import contextlib
import glob
import io
import json
import os
import threading

from agents import compute

_ECRITURE = threading.Lock()
_VARIABLES = ("LE_CONSEIL_FOURNISSEUR", "LE_CONSEIL_AGENT_PROVIDER",
              "LE_CONSEIL_CLAUDE_MODELE", "LE_CONSEIL_CLAUDE_MODEL",
              "LE_CONSEIL_CODEX_MODELE", "LE_CONSEIL_CODEX_MODEL",
              "LE_CONSEIL_GEMINI_MODELE", "LE_CONSEIL_GEMINI_MODEL",
              "LE_CONSEIL_CLAUDE_ISOLE")


def fournisseur_de(modele):
    """Le fournisseur qu'un nom de modele impose ; None = celui du moteur."""
    if not modele:
        return None
    m = str(modele).casefold()
    if m.startswith("gpt-") or "codex" in m:
        return "codex"
    if m.startswith("gemini"):
        return "gemini"
    return "claude"


def env_modele(modele):
    """Les variables qui imposent ce modele a un appel ; {} = moteur inchange."""
    f = fournisseur_de(modele)
    if not f:
        return {}
    cle = {"claude": "LE_CONSEIL_CLAUDE_MODELE", "codex": "LE_CONSEIL_CODEX_MODELE",
           "gemini": "LE_CONSEIL_GEMINI_MODELE"}[f]
    env = {"LE_CONSEIL_FOURNISSEUR": f, cle: str(modele)}
    if f == "claude":
        # Un appel de cycle n'a besoin ni des serveurs MCP ni des skills de la
        # machine : sans eux, ~1 000 jetons d'entree au lieu de ~300 000
        # (mesure du 15.11 sur Haiku). runtime._commande_claude le lit.
        env["LE_CONSEIL_CLAUDE_ISOLE"] = "1"
    return env


def env_pour(base, modele):
    """Copie de `base` ou le modele demande ecrase toute consigne heritee."""
    env = dict(base)
    vars_modele = env_modele(modele)
    if vars_modele:
        for k in _VARIABLES:
            env.pop(k, None)
        env.update(vars_modele)
    return env


@contextlib.contextmanager
def env_temporaire(modele):
    """Pose le modele dans CE processus le temps d'un bloc, puis restaure."""
    vars_modele = env_modele(modele)
    avant = {k: os.environ.get(k) for k in _VARIABLES}
    try:
        if vars_modele:
            for k in _VARIABLES:
                os.environ.pop(k, None)
            os.environ.update(vars_modele)
        yield vars_modele
    finally:
        for k, v in avant.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v


def evenements(role, debut, fin, marge=1.0, session=None):
    """Les appels `compute` de ce role dans la fenetre [debut, fin]."""
    trouves = []
    for chemin in glob.glob(os.path.join(compute.DEPOT, "*.json")):
        try:
            if os.path.getmtime(chemin) < debut - marge:
                continue
            with io.open(chemin, encoding="utf-8") as f:
                d = json.load(f)
        except (OSError, ValueError):
            continue
        if session and d.get("session") != session:  # scenes en parallele : pas de double compte
            continue
        if (d.get("role") == role and d.get("debut_mur_s", 0) >= debut - marge
                and d.get("fin_mur_s", fin + 2 * marge) <= fin + marge):
            trouves.append(d)
    return sorted(trouves, key=lambda d: d.get("debut_mur_s", 0))


def relever(dossier, phase, role, personnage, role_compute, debut, fin,
            modele_demande, code=0, session=None):
    """Ecrit une ligne par appel releve ; a defaut, la duree vue du lanceur."""
    trouves = evenements(role_compute, debut, fin, session=session)
    lignes = [{"phase": phase, "role": role, "personnage": personnage,
               "modele": e.get("modele") or modele_demande or "moteur",
               "fournisseur": e.get("provider"), "duree_s": round(e.get("duree_secondes", 0), 2),
               "jetons": e.get("jetons"), "succes": e.get("succes"),
               "source": "compute:" + str(e.get("id"))} for e in trouves]
    if not lignes:
        lignes = [{"phase": phase, "role": role, "personnage": personnage,
                   "modele": modele_demande or "moteur", "fournisseur": None,
                   "duree_s": round(fin - debut, 2), "jetons": None,
                   "succes": code == 0, "source": "lanceur (aucun releve compute)"}]
    with _ECRITURE:
        with io.open(os.path.join(dossier, "mesures.jsonl"), "a", encoding="utf-8") as f:
            for ligne in lignes:
                f.write(json.dumps(ligne, ensure_ascii=False) + "\n")
    return lignes


def total(dossier):
    """Somme par role : appels, duree, jetons et cout quand le fournisseur les rend."""
    chemin = os.path.join(dossier, "mesures.jsonl")
    par_role = {}
    if not os.path.exists(chemin):
        return par_role
    with io.open(chemin, encoding="utf-8") as f:
        for brut in f:
            if not brut.strip():
                continue
            l = json.loads(brut)
            t = par_role.setdefault(l["role"], {"appels": 0, "echecs": 0, "duree_s": 0.0,
                                                "sans_jetons": 0, "jetons": {}, "modeles": []})
            t["appels"] += 1
            t["echecs"] += 0 if l.get("succes") else 1
            t["duree_s"] = round(t["duree_s"] + float(l.get("duree_s") or 0), 2)
            if l.get("modele") not in t["modeles"]:
                t["modeles"].append(l.get("modele"))
            if not l.get("jetons"):
                t["sans_jetons"] += 1
            for k, v in (l.get("jetons") or {}).items():
                t["jetons"][k] = round(t["jetons"].get(k, 0) + v, 6)
    return par_role


def imprimer_total(dossier, ecrire=print):
    par_role = total(dossier)
    if not par_role:
        ecrire("Mesures : aucun appel releve.")
        return par_role
    ecrire("Mesures (%s) :" % os.path.join(dossier, "mesures.jsonl"))
    for role, t in sorted(par_role.items()):
        jet = ", ".join("%s %s" % (k, v) for k, v in sorted(t["jetons"].items())) or "non rendus"
        ecrire("  %-16s %3d appels (%d echecs), %.0f s, modeles %s ; jetons : %s%s" % (
            role, t["appels"], t["echecs"], t["duree_s"], "/".join(map(str, t["modeles"])), jet,
            (" (%d appels sans jetons)" % t["sans_jetons"]) if t["sans_jetons"] else ""))
    return par_role
