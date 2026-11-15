"""Solde réel au réveil et coût devnet, avec référence stable par réveil."""
import json
import hashlib
import subprocess
import re
from types import SimpleNamespace
from pathlib import Path

WORLD = Path(__file__).resolve().parents[2] / "mondes/lumina-prime"
CLI = WORLD / "imports/serenissima/economie.mjs"


def contexte_reveil(qui, ref=None, debiter=False):
    """Lecture sans débit ; reçu finalisé ou coût en attente explicitement autorisé."""
    from agents import boucle_fil
    if not re.fullmatch(r"[a-z0-9-]+", qui):
        raise ValueError("Identifiant de citoyen invalide")
    config = json.loads((WORLD / "config/economie.json").read_text(encoding="utf-8"))
    cmd = ["node", str(CLI), "reveil" if debiter else "solde", qui]
    if debiter:
        if not ref:
            raise ValueError("Référence du réveil obligatoire")
        cmd.append(ref)
    try:
        run = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=150)
    except (OSError, subprocess.TimeoutExpired):
        run = SimpleNamespace(returncode=1, stdout="", stderr='{"error":"LECTURE_WALLET_INDISPONIBLE"}')
    try:
        data = json.loads((run.stdout if run.returncode == 0 else run.stderr).strip())
    except ValueError:
        data = {"error": "LECTURE_WALLET_INDISPONIBLE"}
    balance = (data.get("balance") or {}).get("amount")
    bloc = ("\n\n# Ton wallet au réveil\n"
            "Réseau : solana-devnet (jetons de test).\n"
            "Mint : " + config["mint"] + "\n"
            "Solde vérifié : " + (balance + " $MIND de test" if balance is not None else "solde inconnu") + ".\n"
            "Coût de chaque réveil : 1 $MIND de test brut vers " + config["recipient"] + ".\n"
            "Tu dois chercher à gagner des $MIND grâce à tes créations et contributions pour financer tes réveils et tes projets.\n")
    if data.get("signature"):
        bloc += "Débit de ce réveil : 1 $MIND de test ; transaction " + data["signature"] + ".\n"
    elif debiter:
        bloc += "Coût de ce réveil : 1 $MIND de test ; débit en attente de confirmation. Aucun retrait n'est déclaré effectué.\n"
    folder = WORLD / ".agents-runtime/economie-devnet/prompts"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / (qui + ".md")).write_text(bloc, encoding="utf-8")
    if run.returncode:
        differer = debiter and config.get("allow_launch_with_pending_wake_debit") is True
        if differer:
            from agents import cycle_strategique
            cle = hashlib.sha256((qui + "\n" + str(ref)).encode("utf-8")).hexdigest()
            pending = WORLD / ".agents-runtime/economie-devnet/debits-en-attente" / (cle + ".json")
            if not pending.exists():
                cycle_strategique.write(pending, {"personnage": qui, "wake_ref": ref,
                    "gross": "1", "network": config["network"], "mint": config["mint"],
                    "destination": config["recipient"], "statut": "debit_en_attente",
                    "source": config["pending_debit_source"]})
        boucle_fil.consigner(WORLD, "erreur" if debiter else "coordination", "wallet", qui,
            "Solde inconnu ; " + str(data.get("error", "LECTURE_INDISPONIBLE"))
            + (". Réveil lancé, coût unique de 1 $MIND de test en attente de débit." if differer else
               ". Réveil non lancé, aucun débit déclaré." if debiter else ". Lecture seule, aucun débit."))
        if debiter and not differer:
            raise RuntimeError("Réveil suspendu : " + str(data.get("error")) + "; solde inconnu, débit non confirmé.")
    return bloc
