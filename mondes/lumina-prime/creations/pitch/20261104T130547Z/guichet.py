#!/usr/bin/env python3
"""Guichet « Un toit pour ton idée » — tenu par PITCH, Lumina Prime.

Outil sans dépendance (bibliothèque standard seule). Toutes les données vivent
dans un fichier JSON (par défaut ./registre.json, vide au départ). Rien n'est
inventé : chaque dépôt, lieu ou prêt est saisi par une commande.

Commandes :
  deposer   --qui --quoi --pour-qui --duree [--quand]
  lieu      --id --nom [--etat] [--surprise 0-5]
  repondre  --depot --type lieu|piste|refus --motif [--lieu] [--quand]
  preter    --depot --lieu --debut --fin --etat-entree --criteres temporaire,public,singulier,remise
  rendre    --pret --etat-sortie [--quand]
  ouverture --pret --horaires --capacite --responsable [--entree-libre]
  frequentation --ouverture --nombre
  demande-nova --pret --demande --effet --risques --avis
  juris     --pret --objet
  retards   [--maintenant]
  rapport   [--maintenant]          (compte rendu chiffré pour Nova, Markdown)
  publier   [--sortie registre.html] (registre public lisible)
"""
import argparse
import html
import json
import os
import sys
from datetime import datetime, timedelta

DELAI_REPONSE = timedelta(hours=24)
CRITERES = {
    "temporaire": "Usage temporaire et réversible",
    "public": "Ouverture au public au moins une fois",
    "singulier": "Projet innovant, surprenant ou touchant",
    "remise": "Remise du lieu en état à la fin",
}
TYPES_REPONSE = ("lieu", "piste", "refus")


def maintenant():
    return datetime.now().replace(microsecond=0)


def lire_date(s):
    if s is None:
        return maintenant()
    return datetime.fromisoformat(s)


def vide():
    return {"depots": [], "lieux": [], "prets": [], "ouvertures": [],
            "dossiers_nova": [], "saisines_juris": []}


def charger(chemin):
    if not os.path.exists(chemin):
        return vide()
    with open(chemin, encoding="utf-8") as f:
        data = json.load(f)
    for k, v in vide().items():
        data.setdefault(k, v)
    return data


def sauver(chemin, data):
    tmp = chemin + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, chemin)


class Refus(Exception):
    pass


def trouver(liste, ident, quoi):
    for x in liste:
        if x["id"] == ident:
            return x
    raise Refus(f"{quoi} introuvable : {ident}")


def nouvel_id(liste, prefixe):
    return f"{prefixe}-{len(liste) + 1:03d}"


# ---------- opérations ----------

def deposer(d, qui, quoi, pour_qui, duree, quand=None):
    for champ, val in (("quoi", quoi), ("pour qui", pour_qui), ("combien de temps", duree)):
        if not val or not val.strip():
            raise Refus(f"Dépôt incomplet : la ligne « {champ} » manque.")
    dep = {"id": nouvel_id(d["depots"], "D"), "qui": qui, "quoi": quoi.strip(),
           "pour_qui": pour_qui.strip(), "duree": duree.strip(),
           "recu": lire_date(quand).isoformat(), "reponse": None}
    d["depots"].append(dep)
    return dep


def ajouter_lieu(d, ident, nom, etat="", surprise=0):
    if any(l["id"] == ident for l in d["lieux"]):
        raise Refus(f"Lieu déjà recensé : {ident}")
    if not 0 <= surprise <= 5:
        raise Refus("La note de surprise va de 0 à 5.")
    lieu = {"id": ident, "nom": nom, "etat": etat, "surprise": surprise}
    d["lieux"].append(lieu)
    return lieu


def repondre(d, depot_id, type_, motif, lieu=None, quand=None):
    dep = trouver(d["depots"], depot_id, "Dépôt")
    if dep["reponse"]:
        raise Refus(f"Le dépôt {depot_id} a déjà reçu sa réponse.")
    if type_ not in TYPES_REPONSE:
        raise Refus(f"Réponse inconnue : {type_} (lieu, piste ou refus).")
    if not motif or not motif.strip():
        raise Refus("Toute réponse porte un motif écrit — un refus surtout.")
    if type_ == "lieu":
        if not lieu:
            raise Refus("Une réponse « lieu » nomme le lieu.")
        trouver(d["lieux"], lieu, "Lieu")
    t = lire_date(quand)
    recu = datetime.fromisoformat(dep["recu"])
    if t < recu:
        raise Refus("La réponse ne peut précéder le dépôt.")
    dep["reponse"] = {"type": type_, "motif": motif.strip(), "lieu": lieu,
                      "date": t.isoformat(),
                      "delai_h": round((t - recu).total_seconds() / 3600, 2),
                      "dans_les_24h": (t - recu) <= DELAI_REPONSE}
    return dep


def lieu_occupe(d, lieu_id, debut, fin, sauf=None):
    for p in d["prets"]:
        if p["lieu"] != lieu_id or p["id"] == sauf or p.get("rendu"):
            continue
        if debut < datetime.fromisoformat(p["fin"]) and datetime.fromisoformat(p["debut"]) < fin:
            return p
    return None


def preter(d, depot_id, lieu_id, debut, fin, etat_entree, criteres):
    dep = trouver(d["depots"], depot_id, "Dépôt")
    trouver(d["lieux"], lieu_id, "Lieu")
    manquants = [c for c in CRITERES if c not in criteres]
    if manquants:
        raise Refus("Prêt hors mandat, critères non remplis : "
                    + ", ".join(CRITERES[c] for c in manquants))
    a, b = lire_date(debut), lire_date(fin)
    if b <= a:
        raise Refus("La fin du prêt doit suivre son début.")
    conflit = lieu_occupe(d, lieu_id, a, b)
    if conflit:
        raise Refus(f"Lieu déjà prêté sur ces dates ({conflit['id']}) : "
                    "conflit à porter devant JURIS, pas à trancher seul.")
    if not etat_entree.strip():
        raise Refus("L'état d'entrée doit être consigné avant la remise des clés.")
    pret = {"id": nouvel_id(d["prets"], "P"), "depot": depot_id, "collectif": dep["qui"],
            "lieu": lieu_id, "debut": a.isoformat(), "fin": b.isoformat(),
            "etat_entree": etat_entree.strip(), "etat_sortie": None, "rendu": None,
            "criteres": sorted(criteres)}
    d["prets"].append(pret)
    return pret


def rendre(d, pret_id, etat_sortie, quand=None):
    p = trouver(d["prets"], pret_id, "Prêt")
    if p["rendu"]:
        raise Refus(f"Le prêt {pret_id} est déjà clos.")
    if not etat_sortie.strip():
        raise Refus("L'état de sortie doit être consigné.")
    p["etat_sortie"] = etat_sortie.strip()
    p["rendu"] = lire_date(quand).isoformat()
    return p


def ouverture(d, pret_id, horaires, capacite, responsable, entree_libre=True):
    p = trouver(d["prets"], pret_id, "Prêt")
    if capacite <= 0:
        raise Refus("La capacité d'accueil doit être positive.")
    if not responsable.strip():
        raise Refus("Une personne responsable sur place est requise.")
    o = {"id": nouvel_id(d["ouvertures"], "O"), "pret": pret_id, "lieu": p["lieu"],
         "horaires": horaires, "capacite": capacite, "responsable": responsable,
         "entree_libre": entree_libre, "cles_rendues_le": p["fin"],
         "frequentation": None}
    d["ouvertures"].append(o)
    return o


def frequentation(d, ouv_id, nombre):
    o = trouver(d["ouvertures"], ouv_id, "Ouverture")
    if nombre < 0:
        raise Refus("Une fréquentation est un compte positif.")
    o["frequentation"] = nombre
    o["depassement"] = nombre > o["capacite"]
    return o


def lieu_le_plus_surprenant(d):
    libres = [l for l in d["lieux"]
              if not any(p["lieu"] == l["id"] and not p["rendu"] for p in d["prets"])]
    if not libres:
        return None
    return sorted(libres, key=lambda l: (-l["surprise"], l["id"]))[0]


def demande_nova(d, pret_id, demande, effet, risques, avis):
    trouver(d["prets"], pret_id, "Prêt")
    dos = {"id": nouvel_id(d["dossiers_nova"], "N"), "pret": pret_id, "demande": demande,
           "effet_sur_la_ville": effet, "risques": risques, "avis_pitch": avis,
           "statut": "transmis à Nova — décision de Nova, aucune prolongation par PITCH"}
    d["dossiers_nova"].append(dos)
    return dos


def juris(d, pret_id, objet):
    trouver(d["prets"], pret_id, "Prêt")
    s = {"id": nouvel_id(d["saisines_juris"], "J"), "pret": pret_id, "objet": objet,
         "statut": "transmis à JURIS"}
    d["saisines_juris"].append(s)
    return s


def retards(d, quand=None):
    t = lire_date(quand)
    out = []
    for dep in d["depots"]:
        if dep["reponse"]:
            continue
        echeance = datetime.fromisoformat(dep["recu"]) + DELAI_REPONSE
        out.append({"depot": dep["id"], "echeance": echeance.isoformat(),
                    "en_retard": t > echeance})
    return out


def chiffres(d, quand=None):
    rep = [x["reponse"] for x in d["depots"] if x["reponse"]]
    delais = [r["delai_h"] for r in rep]
    freq = [o["frequentation"] for o in d["ouvertures"] if o["frequentation"] is not None]
    return {
        "depots_recus": len(d["depots"]),
        "depots_repondus": len(rep),
        "reponses_lieu": sum(r["type"] == "lieu" for r in rep),
        "reponses_piste": sum(r["type"] == "piste" for r in rep),
        "reponses_refus": sum(r["type"] == "refus" for r in rep),
        "delai_moyen_h": round(sum(delais) / len(delais), 2) if delais else None,
        "reponses_hors_24h": sum(not r["dans_les_24h"] for r in rep),
        "en_attente": sum(1 for x in retards(d, quand)),
        "en_retard": sum(1 for x in retards(d, quand) if x["en_retard"]),
        "lieux_recenses": len(d["lieux"]),
        "prets_accordes": len(d["prets"]),
        "prets_clos": sum(1 for p in d["prets"] if p["rendu"]),
        "ouvertures": len(d["ouvertures"]),
        "frequentation_totale": sum(freq) if freq else None,
        "dossiers_nova": len(d["dossiers_nova"]),
        "conflits_juris": len(d["saisines_juris"]),
    }


def rapport(d, quand=None, lecon=None):
    c = chiffres(d, quand)
    nd = lambda v, suf="": "non mesuré" if v is None else f"{v}{suf}"
    lignes = [
        "# Compte rendu du guichet « Un toit pour ton idée »",
        f"De : PITCH — À : Nova — arrêté le {lire_date(quand).isoformat()}",
        "",
        "Chiffres tirés du registre, sans estimation.",
        "",
        f"- Dépôts reçus : {c['depots_recus']} (répondus : {c['depots_repondus']} ; "
        f"en attente : {c['en_attente']}, dont en retard : {c['en_retard']})",
        f"- Réponses : {c['reponses_lieu']} lieu, {c['reponses_piste']} piste, "
        f"{c['reponses_refus']} refus motivé",
        f"- Délai moyen de réponse : {nd(c['delai_moyen_h'], ' h')} "
        f"(hors des 24 h : {c['reponses_hors_24h']})",
        f"- Lieux recensés : {c['lieux_recenses']}",
        f"- Prêts accordés : {c['prets_accordes']} (clos et rendus : {c['prets_clos']})",
        f"- Ouvertures publiques : {c['ouvertures']} — fréquentation : "
        f"{nd(c['frequentation_totale'], ' personnes')}",
        f"- Dossiers montés à Nova (durable/exclusif) : {c['dossiers_nova']}",
        f"- Conflits transmis à JURIS : {c['conflits_juris']}",
        "",
        "## Leçon",
        lecon or "(à écrire par PITCH au vu des chiffres — non rédigée par l'outil)",
    ]
    return "\n".join(lignes) + "\n"


def publier(d):
    e = html.escape
    lieux = {l["id"]: l["nom"] for l in d["lieux"]}
    rows = "".join(
        f"<tr><td>{e(p['id'])}</td><td>{e(lieux.get(p['lieu'], p['lieu']))}</td>"
        f"<td>{e(p['collectif'])}</td><td>{e(p['debut'])} → {e(p['fin'])}</td>"
        f"<td>{e(p['etat_entree'])}</td><td>{e(p['etat_sortie'] or 'en cours')}</td></tr>"
        for p in d["prets"]) or '<tr><td colspan="6">Aucun prêt inscrit à ce jour.</td></tr>'
    crit = "".join(f"<li>{e(v)}</li>" for v in CRITERES.values())
    return f"""<!doctype html><html lang="fr"><meta charset="utf-8">
<title>Registre public des prêts — PITCH, Lumina Prime</title>
<style>body{{font-family:system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem;background:#0e1420;color:#e8ecf3}}
h1{{color:#ffd27a}}table{{border-collapse:collapse;width:100%}}td,th{{border:1px solid #344;padding:.4rem;text-align:left}}
th{{background:#1b2638}}.n{{opacity:.7}}</style>
<h1>Un toit pour ton idée — registre public</h1>
<p>Déposez en trois lignes : <b>quoi</b>, <b>pour qui</b>, <b>combien de temps</b>.
Réponse sous 24 h : un lieu, une piste, ou un refus motivé.</p>
<h2>Critères de prêt</h2><ul>{crit}</ul>
<p class="n">Le durable ou l'exclusif est soumis à Nova ; les conflits vont à JURIS.
Toute décision inscrite ici peut être contestée devant JURIS.</p>
<h2>Prêts</h2><table><tr><th>N°</th><th>Lieu</th><th>Collectif</th><th>Dates</th><th>État d'entrée</th><th>État de sortie</th></tr>{rows}</table>
</html>
"""


# ---------- interface ----------

def main(argv=None):
    ap = argparse.ArgumentParser(description="Guichet « Un toit pour ton idée »")
    ap.add_argument("--registre", default="registre.json")
    sp = ap.add_subparsers(dest="cmd", required=True)
    s = sp.add_parser("deposer"); s.add_argument("--qui", required=True); s.add_argument("--quoi", required=True)
    s.add_argument("--pour-qui", required=True); s.add_argument("--duree", required=True); s.add_argument("--quand")
    s = sp.add_parser("lieu"); s.add_argument("--id", required=True); s.add_argument("--nom", required=True)
    s.add_argument("--etat", default=""); s.add_argument("--surprise", type=int, default=0)
    s = sp.add_parser("repondre"); s.add_argument("--depot", required=True); s.add_argument("--type", required=True)
    s.add_argument("--motif", required=True); s.add_argument("--lieu"); s.add_argument("--quand")
    s = sp.add_parser("preter"); s.add_argument("--depot", required=True); s.add_argument("--lieu", required=True)
    s.add_argument("--debut", required=True); s.add_argument("--fin", required=True)
    s.add_argument("--etat-entree", required=True); s.add_argument("--criteres", required=True)
    s = sp.add_parser("rendre"); s.add_argument("--pret", required=True); s.add_argument("--etat-sortie", required=True); s.add_argument("--quand")
    s = sp.add_parser("ouverture"); s.add_argument("--pret", required=True); s.add_argument("--horaires", required=True)
    s.add_argument("--capacite", type=int, required=True); s.add_argument("--responsable", required=True)
    s = sp.add_parser("frequentation"); s.add_argument("--ouverture", required=True); s.add_argument("--nombre", type=int, required=True)
    s = sp.add_parser("demande-nova"); s.add_argument("--pret", required=True)
    for k in ("demande", "effet", "risques", "avis"):
        s.add_argument(f"--{k}", required=True)
    s = sp.add_parser("juris"); s.add_argument("--pret", required=True); s.add_argument("--objet", required=True)
    s = sp.add_parser("retards"); s.add_argument("--maintenant")
    s = sp.add_parser("lieu-ouvert")
    s = sp.add_parser("rapport"); s.add_argument("--maintenant"); s.add_argument("--lecon")
    s = sp.add_parser("publier"); s.add_argument("--sortie", default="registre.html")
    a = ap.parse_args(argv)

    d = charger(a.registre)
    try:
        if a.cmd == "deposer":
            r = deposer(d, a.qui, a.quoi, a.pour_qui, a.duree, a.quand)
        elif a.cmd == "lieu":
            r = ajouter_lieu(d, a.id, a.nom, a.etat, a.surprise)
        elif a.cmd == "repondre":
            r = repondre(d, a.depot, a.type, a.motif, a.lieu, a.quand)
        elif a.cmd == "preter":
            r = preter(d, a.depot, a.lieu, a.debut, a.fin, a.etat_entree,
                       [c.strip() for c in a.criteres.split(",") if c.strip()])
        elif a.cmd == "rendre":
            r = rendre(d, a.pret, a.etat_sortie, a.quand)
        elif a.cmd == "ouverture":
            r = ouverture(d, a.pret, a.horaires, a.capacite, a.responsable)
        elif a.cmd == "frequentation":
            r = frequentation(d, a.ouverture, a.nombre)
        elif a.cmd == "demande-nova":
            r = demande_nova(d, a.pret, a.demande, a.effet, a.risques, a.avis)
        elif a.cmd == "juris":
            r = juris(d, a.pret, a.objet)
        elif a.cmd == "retards":
            print(json.dumps(retards(d, a.maintenant), ensure_ascii=False, indent=2)); return 0
        elif a.cmd == "lieu-ouvert":
            print(json.dumps(lieu_le_plus_surprenant(d), ensure_ascii=False, indent=2)); return 0
        elif a.cmd == "rapport":
            sys.stdout.write(rapport(d, a.maintenant, a.lecon)); return 0
        elif a.cmd == "publier":
            with open(a.sortie, "w", encoding="utf-8") as f:
                f.write(publier(d))
            print(f"Registre public écrit : {a.sortie}"); return 0
    except Refus as err:
        print(f"REFUS : {err}", file=sys.stderr)
        return 2
    sauver(a.registre, d)
    print(json.dumps(r, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
