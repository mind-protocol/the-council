"""Messager les MJ attitrés d'un monde, hors fiction — SANS les réveiller.

Le message est déposé comme note extérieure de la régie dans
`<monde>/chambres/mj-<id>/notes-exterieures/regie-<message_id>.json`.
`notes_exterieures.blocs` l'injecte dans le système du MJ à CHACUN de ses
réveils, jusqu'au retrait ; le dépôt lui-même ne réveille aucun modèle et ne
coûte rien. Un MJ endormi le lira à son prochain tour, pas avant.

Même `--id` = même fichier : redéposer réécrit le texte, ne double rien.
"""
import argparse
import datetime
import hashlib
import json
import sys
import uuid
from pathlib import Path

from agents import boucle_fil, lancer_cycle, mj_pnjpj
from agents.cadre_regie import AUTEUR

SCHEMA = "conseil.mj.note-exterieure.v1"


def chemin(monde_dir, personnage, message_id):
    return (Path(monde_dir) / "chambres" / ("mj-" + mj_pnjpj.sain(personnage))
            / "notes-exterieures" / ("regie-%s.json" % mj_pnjpj.sain(message_id)))


def _maintenant():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def note(personnage, message_id, texte):
    return {"schema": SCHEMA, "id": "regie-" + message_id, "author": AUTEUR,
            "to": "mj-" + personnage, "text": texte, "created_at": _maintenant(),
            "content_sha256": hashlib.sha256((AUTEUR + "\n" + texte).encode("utf-8")).hexdigest()}


def deposer(monde_dir, texte, qui=None, message_id=None, a_sec=False, ecrire=print):
    texte = str(texte or "").strip()
    if not texte:
        raise ValueError("message vide")
    ids = lancer_cycle.roster(monde_dir, qui)
    if not ids:
        raise ValueError("aucun siège pnjpj dans ce monde : aucun MJ attitré à messager")
    message_id = message_id or uuid.uuid4().hex[:12]
    if a_sec:
        ecrire("A SEC — rien n'est déposé. Message %s pour %d MJ de %s : %s"
               % (message_id, len(ids), Path(monde_dir).name, ", ".join("mj-" + p for p in ids)))
        ecrire(texte)
        return message_id, ids
    for p in ids:
        mj_pnjpj.ecrire(chemin(monde_dir, p, message_id), note(p, message_id, texte))
        boucle_fil.consigner(monde_dir, "coordination", "regie", "mj-" + p, texte,
                             {"message_id": message_id, "reveil": False},
                             cle="regie:%s:%s:%s" % (message_id, p,
                                                     hashlib.sha256(texte.encode()).hexdigest()[:12]))
    ecrire("Message %s déposé chez %d MJ de %s — aucun réveil : chacun le lira à son "
           "prochain tour, puis à chaque tour jusqu'au retrait." % (message_id, len(ids), Path(monde_dir).name))
    ecrire("Retrait : python scripts/messager_mjs.py --monde %s --retirer %s" % (Path(monde_dir).name, message_id))
    return message_id, ids


def retirer(monde_dir, message_id, raison, ecrire=print):
    """Le retrait garde la trace : la note reste sur disque, marquée retirée."""
    fichiers = sorted(Path(monde_dir).glob("chambres/mj-*/notes-exterieures/regie-%s.json"
                                           % mj_pnjpj.sain(message_id)))
    for f in fichiers:
        d = mj_pnjpj.lire(f)
        d["request_status"] = "withdrawn"
        d["withdrawal"] = {"by": AUTEUR, "source": "messager_mjs.py " + _maintenant(),
                           "reason": raison or "retiré par la régie"}
        mj_pnjpj.ecrire(f, d)
    ecrire("Message %s retiré chez %d MJ." % (message_id, len(fichiers)))
    return len(fichiers)


def lister(monde_dir, ecrire=print):
    vus = {}
    for f in sorted(Path(monde_dir).glob("chambres/mj-*/notes-exterieures/regie-*.json")):
        d = mj_pnjpj.lire(f) or {}
        v = vus.setdefault(d.get("id"), {"actif": 0, "retire": 0, "texte": d.get("text", "")})
        v["retire" if d.get("request_status") == "withdrawn" else "actif"] += 1
    for nid, v in vus.items():
        ecrire("%s  actif chez %d MJ, retiré chez %d  — %s"
               % (nid, v["actif"], v["retire"], v["texte"].replace("\n", " ")[:90]))
    if not vus:
        ecrire("Aucun message de la régie dans ce monde.")
    return vus


def main(argv=None):
    ap = argparse.ArgumentParser(description="Messager les MJ attitrés d'un monde, sans les réveiller.")
    ap.add_argument("--monde", required=True, help="id sous mondes/ (la partie racine est refusée)")
    ap.add_argument("--qui", help="ids de personnages séparés par des virgules (défaut : tous les pnjpj)")
    ap.add_argument("--fichier", help="lire le message dans ce fichier")
    ap.add_argument("--id", dest="message_id", help="réécrire un message déjà déposé")
    ap.add_argument("--a-sec", action="store_true", help="montrer sans déposer")
    ap.add_argument("--retirer", metavar="ID", help="retirer un message (il cesse d'être injecté)")
    ap.add_argument("--raison", default="", help="avec --retirer")
    ap.add_argument("--liste", action="store_true", help="les messages de la régie de ce monde")
    ap.add_argument("texte", nargs="?", default="")
    a = ap.parse_args(argv)
    try:
        monde_dir = lancer_cycle.dossier_monde(a.monde)
        if a.liste:
            lister(monde_dir)
        elif a.retirer:
            retirer(monde_dir, a.retirer, a.raison)
        else:
            texte = Path(a.fichier).read_text(encoding="utf-8") if a.fichier else a.texte
            qui = [x.strip() for x in a.qui.split(",") if x.strip()] if a.qui else None
            deposer(monde_dir, texte, qui, a.message_id, a.a_sec)
    except ValueError as exc:
        print("REFUS : %s" % exc, file=sys.stderr)
        return 2
    return 0
