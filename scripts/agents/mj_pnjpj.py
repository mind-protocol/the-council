"""Identités MJ par personnage et réveils durables hors de l'arbre appelant."""
import hashlib
import json
import os
import re
import sys
import time
import uuid
from pathlib import Path

from agents import detache


def sain(ident):
    if not re.fullmatch(r"[a-z0-9][a-z0-9_.-]*", str(ident)) or ident in (".", ".."):
        raise ValueError("Identifiant de personnage invalide : %r" % ident)
    return str(ident)


def proprietaire(personnage):
    return "pnjpj-" + sain(personnage)


def dossier(monde):
    return Path(monde) / ".agents-runtime" / "mj-pnjpj"


def ecrire(path, valeur):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".%s.tmp" % uuid.uuid4().hex)
    tmp.write_text(json.dumps(valeur, ensure_ascii=False, indent=2), encoding="utf-8")
    # Sous Windows, un lecteur peut tenir brièvement la cible sans partage
    # de suppression. Garder l'écriture atomique plutôt que tronquer la cible.
    for essai in range(40):
        try:
            os.replace(tmp, path)
            break
        except PermissionError:
            if essai == 39:
                raise
            time.sleep(.025)


def lire(path, defaut=None):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return defaut


def reveiller(monde, personnage, evenement, mot, verbe="COORDINATION"):
    """L'événement reste sur disque en cas d'échec ; les doublons sont dépouillés en FIFO."""
    from agents import file_mj
    monde = str(Path(monde).resolve())
    personnage = sain(personnage)
    ident = hashlib.sha256((monde + "\n" + personnage + "\n" + evenement).encode()).hexdigest()[:32]
    path = dossier(monde) / "reveils" / (ident + ".json")
    with file_mj.attendre("depot-" + ident):
        charge = lire(path)
        if charge and charge.get("etat") == "fait":
            return {"id": ident, "etat": "fait"}
        if charge is None:
            # L'environnement voyage aussi sous WMI, qui ne l'hérite pas.
            env = {k: v for k, v in os.environ.items()
                   if k.startswith(("CONSEIL_", "LE_CONSEIL_", "PYTHON"))}
            for k in ("LE_CONSEIL_MJ_TICKET", "LE_CONSEIL_SCENE", "LE_CONSEIL_AUDIENCE",
                      "LE_CONSEIL_QUI", "LE_CONSEIL_MJ", "LE_CONSEIL_REF",
                      "LE_CONSEIL_MJ_PERSONNAGE", "LE_CONSEIL_MJ_ID",
                      "LE_CONSEIL_RESERVATION_SESSION", "LE_CONSEIL_SESSION",
                      "LE_CONSEIL_CONTEXTE", "LE_CONSEIL_MODE"):
                env.pop(k, None)
            env["CONSEIL_RACINE"] = monde
            charge = {"id": ident, "monde": monde, "personnage": personnage,
                      "evenement": evenement, "mot": mot, "verbe": verbe,
                      "etat": "attente", "environnement": env}
            ecrire(path, charge)
        elif charge["mot"] != mot or charge["verbe"] != verbe:
            raise ValueError("Un réveil ne peut pas changer de contenu : " + evenement)
    # Ne pas attendre le pair : il peut avoir besoin du verrou détenu par ce MJ.
    worker = Path(__file__).with_name("mj_pnjpj_worker.py")
    log = str(path.with_suffix(".log"))
    pid = detache.lancer_hors_arbre([sys.executable, str(worker), str(path), log],
                                   monde, log, dict(os.environ, CONSEIL_RACINE=monde))
    if not pid:
        raise RuntimeError("Réveil non lancé, demande conservée : " + str(path))
    return {"id": ident, "etat": "attente", "pid": pid}


def livrer_lot(monde, personnage, texte, session, ref=None, contexte_id=None):
    if not str(texte or "").strip():
        return None
    origine = str(ref or session) + "\n" + str(contexte_id or "")
    if not ref:
        origine += "\n" + str(texte)
    cle = hashlib.sha256(origine.encode()).hexdigest()
    mot = json.dumps({"pnjpj": personnage, "ref": ref, "contexte_id": contexte_id,
                      "lot_id": cle, "actions": texte}, ensure_ascii=False)
    from agents import boucle_fil
    boucle_fil.consigner(monde, 'action', personnage, 'mj-' + personnage,
                        texte, {'lot_id': cle, 'ref': ref, 'session': session}, cle='lot:' + cle)
    return reveiller(monde, personnage, "lot-" + cle, mot, "PNJPJ")


def traiter(path):
    """Une seule application par réveil, sérialisée avec les tours du monde."""
    from agents import file_mj, mj
    charge = lire(path)
    if not charge:
        raise ValueError("Réveil absent")
    with file_mj.attendre("reveil-" + charge["id"]):
        charge = lire(path)
        if charge["etat"] == "fait":
            return "déjà traité"
        reprise = charge["etat"] == "en-cours" or bool(charge.get("erreur"))
        charge["etat"] = "en-cours"
        ecrire(path, charge)
        try:
            avant = None
            if charge["verbe"] == "COORDINATION":
                try:
                    document = json.loads(charge["mot"])
                except ValueError:
                    document = {}
                if isinstance(document, dict) and document.get("conflit_id"):
                    from agents.mj_conflits import Conflits
                    registre = Conflits(charge["monde"])
                    conflit = document["conflit_id"]
                    avant = registre.lire(conflit)
            mot = charge["mot"]
            if reprise:
                mot += ("\nREPRISE DU MEME REVEIL APRES INTERRUPTION : relis l'état "
                        "et ton dernier transcript ; conserve les effets déjà inscrits, "
                        "ne les applique pas de nouveau. Reprends seulement ce qui manque.")
            resultat = mj.appeler_mj(charge["personnage"], mot, charge["verbe"])
            if resultat.startswith("Calcul remplacé"):
                raise RuntimeError(resultat)
            if avant is not None:
                apres = registre.lire(conflit)
                if charge["personnage"] not in apres["accords"]:
                    raise RuntimeError("Le MJ n'a ni accepté ni proposé de règlement ; réveil conservé")
                if (avant["etat"] in ("accord", "application")
                        and charge["personnage"] == avant["ecrivain"]
                        and apres["etat"] != "resolu"):
                    raise RuntimeError("Application du règlement inachevée ; réveil conservé")
        except BaseException as exc:
            charge.update(etat="attente", erreur=str(exc))
            ecrire(path, charge)
            raise
        charge.update(etat="fait", resultat=resultat)
        charge.pop("erreur", None)
        ecrire(path, charge)
        return resultat


def en_attente(monde, personnage):
    return [d for p in sorted((dossier(monde) / "reveils").glob("*.json"))
            if (d := lire(p)) and d["personnage"] == personnage and d["etat"] != "fait"]
