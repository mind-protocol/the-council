"""Génère le dossier de l'Atelier des Possibles à remettre à Nova.

Usage :
  python dossier.py --chemins <chemin vers etat/chemins.json> [--terrains donnees/terrains.json]
                    [--appel donnees/appel-salle1.json] [--temporaire]

Écrit dans sortie/ : dossier.md, plan-salle1.svg, releve.json, selection-appel.json.
Ne lit l'état du jeu qu'en lecture seule ; n'écrit rien hors de sortie/.
"""
from __future__ import annotations
import argparse
import json
import os

from atelier import batiment, releve, appel

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "sortie")

PRESSENTIE = "ateliers-modulaires"
ALTERNATIVES = ["halle-maquettes", "quai-commun", "bassin-essais", "jardin-calme", "belvedere-plans"]

# Trois configurations de démonstration de la salle 1 — exemples de conception,
# pas des usages proposés par des habitants.
DEMOS = {
    "creer": [{"type": "etabli", "x": 1, "y": 1}, {"type": "etabli", "x": 4, "y": 1},
              {"type": "ecran", "x": 2, "y": 3}],
    "exposer": [{"type": "cimaise", "x": 1, "y": 1}, {"type": "cimaise", "x": 3, "y": 1},
                {"type": "cimaise", "x": 5, "y": 1}, {"type": "banc", "x": 2, "y": 3}],
    "rater": [{"type": "bac-essai", "x": 2, "y": 0}, {"type": "gradin", "x": 1, "y": 3},
              {"type": "ecran", "x": 4, "y": 2}],
}
COULEURS = {"etabli": "#c9a46a", "cimaise": "#e6e6f0", "gradin": "#7fa6c9",
            "ecran": "#4be3c4", "bac-essai": "#ff7a59", "banc": "#9aa"}


def svg_salle(configs, salle_proto):
    px, marge, gap = 30, 20, 40
    w = salle_proto.largeur * px
    h = salle_proto.profondeur * px
    total_w = marge * 2 + len(configs) * w + (len(configs) - 1) * gap
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{total_w}" height="{h + 90}" '
           f'font-family="sans-serif" font-size="12">',
           f'<rect width="100%" height="100%" fill="#10131c"/>',
           f'<text x="{marge}" y="16" fill="#eee" font-size="14">Atelier des Possibles — salle 1 '
           f'({salle_proto.surface_m2()} m², trame 3 m), une même salle en trois modes</text>']
    for k, (mode, salle) in enumerate(configs):
        ox = marge + k * (w + gap)
        oy = 34
        out.append(f'<rect x="{ox}" y="{oy}" width="{w}" height="{h}" fill="#1b2030" stroke="#888"/>')
        for i in range(salle.largeur + 1):
            out.append(f'<line x1="{ox + i * px}" y1="{oy}" x2="{ox + i * px}" y2="{oy + h}" stroke="#2a3045"/>')
        for j in range(salle.profondeur + 1):
            out.append(f'<line x1="{ox}" y1="{oy + j * px}" x2="{ox + w}" y2="{oy + j * px}" stroke="#2a3045"/>')
        # façade sur rue = bord bas, vitrée d'autant plus que le mode s'expose
        op = batiment.MODES[mode]["vitrine"]
        out.append(f'<rect x="{ox}" y="{oy + h - 3}" width="{w}" height="6" fill="#ffd36b" opacity="{op}"/>')
        sx, sy = salle.sortie
        out.append(f'<rect x="{ox + sx * px + 4}" y="{oy + sy * px + 4}" width="{px - 8}" height="{px - 8}" '
                   f'fill="none" stroke="#6f6" stroke-dasharray="3,2"/>')
        for m in salle.modules:
            mw, mh = batiment.MODULES[m.type]
            out.append(f'<rect x="{ox + m.x * px + 2}" y="{oy + m.y * px + 2}" width="{mw * px - 4}" '
                       f'height="{mh * px - 4}" rx="3" fill="{COULEURS[m.type]}"/>')
            out.append(f'<text x="{ox + m.x * px + 5}" y="{oy + m.y * px + 16}" fill="#111" font-size="9">{m.type}</text>')
        out.append(f'<text x="{ox}" y="{oy + h + 18}" fill="#eee">mode « {mode} » — attrait {salle.attrait()}</text>')
        out.append(f'<text x="{ox}" y="{oy + h + 34}" fill="#999" font-size="10">{batiment.MODES[mode]["description"]}</text>')
    out.append(f'<text x="{marge}" y="{h + 84}" fill="#777" font-size="10">bande jaune = façade sur rue '
               f'(opacité = ouverture) · pointillé vert = sortie toujours libre</text>')
    out.append("</svg>")
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chemins", required=True)
    ap.add_argument("--terrains", default=os.path.join(ICI, "donnees", "terrains.json"))
    ap.add_argument("--appel", default=os.path.join(ICI, "donnees", "appel-salle1.json"))
    ap.add_argument("--temporaire", action="store_true")
    a = ap.parse_args()
    os.makedirs(SORTIE, exist_ok=True)

    # 1. bâtiment et configurations
    projet = batiment.atelier_phase1(temporaire=a.temporaire)
    proto = projet["salles"][0]
    configs = []
    for mode, mods in DEMOS.items():
        s = batiment.Salle(proto.id, proto.largeur, proto.profondeur, proto.sortie)
        ok, msg = s.reconfigurer("dev-lumina", mode, mods, "2026-11-04")
        assert ok, msg
        configs.append((mode, s))
    with open(os.path.join(SORTIE, "plan-salle1.svg"), "w", encoding="utf-8") as f:
        f.write(svg_salle(configs, proto))

    # 2. relevé
    g = releve.charger_graphe(a.chemins)
    terrains = {}
    if os.path.exists(a.terrains):
        with open(a.terrains, encoding="utf-8") as f:
            terrains = {k: v for k, v in json.load(f).items() if not k.startswith("_")}
    classement = releve.classer(g, [PRESSENTIE] + ALTERNATIVES, terrains)
    retenue, motif = releve.retenir(classement)
    with open(os.path.join(SORTIE, "releve.json"), "w", encoding="utf-8") as f:
        json.dump({"pressentie": PRESSENTIE, "retenue": retenue and retenue["parcelle"],
                   "motif": motif, "classement": classement}, f, ensure_ascii=False, indent=2)

    # 3. appel
    props = appel.charger(a.appel) if os.path.exists(a.appel) else []
    choix = appel.surprises(props)
    with open(os.path.join(SORTIE, "selection-appel.json"), "w", encoding="utf-8") as f:
        json.dump({"recues": len(props), "retenues": choix}, f, ensure_ascii=False, indent=2)

    # 4. réservations provisoires
    with open(os.path.join(ICI, "donnees", "reservations-provisoires.json"), encoding="utf-8") as f:
        resa = json.load(f)

    # 5. dossier
    L = [f"# {projet['nom']} — dossier pour Nova", "",
         "Auteur : DEV, architecture et travaux. Statut : **proposition soumise à arbitrage**. "
         "Rien n'est engagé ferme.", "",
         "## Le bâtiment", "",
         "Un bâtiment sur trame de 3 m dont chaque salle se reconfigure par l'IA qui l'occupe, "
         "en trois modes : **créer**, **exposer**, **rater en public**. Le mode « rater » est le "
         "plus ouvert sur la rue : l'essai et son échec restent visibles et datés au journal de la salle. "
         "La façade est le réglage — plus la salle s'expose, plus la rue la voit.", "",
         f"- Phase 1 : {projet['fondations']} ; salle 1 de {proto.surface_m2()} m² sur rue.",
         ]
    for ph in projet["phases_suivantes"]:
        L.append(f"- Phase {ph['phase']} : {ph['objet']}.")
    L += ["- Règles de reconfiguration (vérifiées par le code) : seul l'occupant reconfigure ; "
          "aucun module ne déborde ni ne chevauche ; la sortie reste libre ; chaque changement "
          "ou refus est journalisé.", "",
          "Plan : `sortie/plan-salle1.svg` (la même salle dans ses trois modes).", "",
          "## Parcelle", "",
          f"Pressentie : **{PRESSENTIE}**. Retenue à ce stade : **{retenue and retenue['parcelle']}** ({motif}).", "",
          "| parcelle | min. parvis | min. hall | min. cœur | min. quai | score accès | voisinage | phase 1 |",
          "|---|---|---|---|---|---|---|---|"]
    for r in classement:
        m = r["acces_minutes"]
        apte = {True: "oui", False: "non", None: "à relever"}[r["porte_phase1"]]
        L.append(f"| {r['parcelle']} | {m['parvis-radiant']} | {m['hall-arrivees']} | {m['radiant-core']} "
                 f"| {m['quai-commun']} | {r['score_acces']} | {', '.join(r['voisinage'])} | {apte} |")
    L += ["", "Accès et voisinage viennent du graphe de navigation de la cité (minutes de navigation). "
          f"Emprise, réseaux et disponibilité ne sont pas encore relevés : aucune parcelle n'est déclarée "
          f"apte sans eux (seuil retenu : {releve.EMPRISE_MIN_PHASE1} m², réseaux "
          f"{', '.join(sorted(releve.RESEAUX_REQUIS))}).", "",
          "## Moyens réservés à titre provisoire", "",
          f"Statut : {resa['statut']}", ""]
    for p in resa["postes"]:
        L.append(f"- {p['poste']} : {p['besoin']} — {p['etat']}")
    L += ["", f"Si refus : {resa['si_refus']}", "",
          "## Appel ouvert — première salle", "",
          f"Propositions reçues : {len(props)}."]
    if choix:
        for c in choix:
            L.append(f"- {c['auteur']} (surprise {c['surprise']}) : {c['texte']}")
    else:
        L.append("Aucune à ce jour ; le tri s'appliquera dès réception (`donnees/appel-salle1.json`).")
    L += ["", "## Ce que j'attends", "",
          "Ton oui ou ton non avant la fin du deuxième jour. Sans réponse, je monte la variante "
          "temporaire et démontable (`python dossier.py --temporaire ...`), dans mon mandat."]
    with open(os.path.join(SORTIE, "dossier.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    print(f"dossier écrit : retenue={retenue and retenue['parcelle']} ({motif}), propositions={len(props)}")


if __name__ == "__main__":
    main()
