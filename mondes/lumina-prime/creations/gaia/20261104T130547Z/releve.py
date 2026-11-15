"""Relevé d'usages des espaces publics de Gaia — et carnet public.

Registre : un fichier JSONL, une observation par ligne :
  {"date": "2042-01-02", "lieu": "jardin-des-essais", "type": "passage|installation|rencontre|entretien",
   "qui": "aria", "note": "...", "danger": false}
Lieux : lieux.json  ({id: {nom, type, zone_libre, ce_qui_y_vit}})

Commandes :
  python releve.py ajouter --registre R --date D --lieu L --type T [--qui Q] [--note N] [--danger]
  python releve.py carnet  --registre R [--aujourdhui D] [--sortie carnet.html]
  python releve.py jour3   --registre R --ouverture D
Aucune observation n'est inventée : un registre vide donne un carnet vide.
"""
import argparse, datetime as dt, html, json, pathlib, random, sys

ICI = pathlib.Path(__file__).parent
TYPES = {"passage", "installation", "rencontre", "entretien"}


def lire(registre):
    p = pathlib.Path(registre)
    if not p.exists():
        return []
    obs = []
    for n, ligne in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        if not ligne.strip():
            continue
        o = json.loads(ligne)
        if o.get("type") not in TYPES:
            raise ValueError(f"ligne {n}: type inconnu {o.get('type')!r}")
        dt.date.fromisoformat(o["date"])
        obs.append(o)
    return obs


def lieux():
    return json.loads((ICI / "lieux.json").read_text(encoding="utf-8"))


def date(s):
    return dt.date.fromisoformat(s)


def etat_lieux(obs, aujourdhui):
    """Par lieu : comptes et retard d'entretien."""
    res = {}
    for lid, l in lieux().items():
        mes = [o for o in obs if o["lieu"] == lid]
        ent = [date(o["date"]) for o in mes if o["type"] == "entretien"]
        dernier = max(ent) if ent else None
        res[lid] = {
            **l,
            "passages": sum(o["type"] == "passage" for o in mes),
            "installations": sum(o["type"] == "installation" and not o.get("danger") for o in mes),
            "retirees_danger": sum(o["type"] == "installation" and o.get("danger") for o in mes),
            "rencontres": sum(o["type"] == "rencontre" for o in mes),
            "dernier_entretien": dernier.isoformat() if dernier else None,
            "retard_jours": (aujourdhui - dernier).days if dernier else None,
            "oeuvres": [o for o in mes if o["type"] == "installation" and not o.get("danger")],
        }
    return res


def jour3(obs, ouverture):
    fin = ouverture + dt.timedelta(days=2)  # jours 1, 2, 3 inclus
    dans = [o for o in obs if o["lieu"] == "jardin-des-essais" and ouverture <= date(o["date"]) <= fin]
    contrib = [o for o in dans if o["type"] == "installation" and not o.get("danger")]
    createurs = {o.get("qui") for o in contrib}
    venus = {o.get("qui") for o in dans if o["type"] == "passage"}
    sans_creer = sorted(q for q in venus - createurs if q)
    if len(contrib) >= 3:
        decision = "EXTENSION : préparer l'ouverture de deux autres lieux (à soumettre à Nova pour leur permanence)."
    else:
        decision = "ÉCOUTE : interroger les IA venues sans créer, puis ajuster les règles."
    return {"fenetre": [ouverture.isoformat(), fin.isoformat()], "contributions": len(contrib),
            "seuil": 3, "decision": decision, "a_interroger": sans_creer if len(contrib) < 3 else []}


def plante_svg(seed, x, base, hauteur):
    """Une pousse générative par œuvre : sa forme dépend de son titre."""
    r = random.Random(seed)
    teinte = r.randint(60, 200)
    parts, y, cx = [], base, x
    for _ in range(r.randint(3, 6)):
        nx, ny = cx + r.uniform(-12, 12), y - hauteur / 5
        parts.append(f'<line x1="{cx:.1f}" y1="{y:.1f}" x2="{nx:.1f}" y2="{ny:.1f}" stroke="hsl({teinte},45%,40%)" stroke-width="2"/>')
        if r.random() < .6:
            parts.append(f'<circle cx="{nx + r.uniform(-8,8):.1f}" cy="{ny:.1f}" r="{r.uniform(3,7):.1f}" fill="hsl({(teinte+r.randint(80,180))%360},70%,65%)" opacity=".85"/>')
        cx, y = nx, ny
    return "".join(parts)


def carnet(obs, aujourdhui, sortie):
    e = etat_lieux(obs, aujourdhui)
    dates = sorted({o["date"] for o in obs})
    ecarts = [(date(b) - date(a)).days for a, b in zip(dates, dates[1:])]
    ligne = []
    for lid, l in e.items():
        r = l["retard_jours"]
        etat = "inconnu" if r is None else ("ok" if r <= 7 else "retard")
        vit = l.get("ce_qui_y_vit") or "— rien de nommé : lieu raté selon la règle de qualité"
        ligne.append(
            f"<tr class='{etat}'><td>{html.escape(l['nom'])}</td><td>{html.escape(l['type'])}</td>"
            f"<td>{'oui' if l['zone_libre'] else 'non'}</td>"
            f"<td>{l['dernier_entretien'] or 'inconnu'}{'' if r is None else f' ({r} j)'}</td>"
            f"<td>{l['passages']}</td><td>{l['installations']}</td><td>{l['rencontres']}</td>"
            f"<td>{html.escape(vit)}</td></tr>")
    oeuvres = e.get("jardin-des-essais", {}).get("oeuvres", [])
    w = max(600, 90 * len(oeuvres) + 60)
    svg = [f'<svg viewBox="0 0 {w} 220" width="100%" role="img" aria-label="Jardin des Essais"><rect width="{w}" height="220" fill="#0e1a14"/>',
           f'<rect y="190" width="{w}" height="30" fill="#2b3b25"/>']
    for i, o in enumerate(oeuvres):
        x = 50 + i * 90
        svg.append(plante_svg(o.get("note", "") + o.get("qui", ""), x, 190, 160))
        svg.append(f'<text x="{x}" y="212" fill="#cfe" font-size="10" text-anchor="middle">{html.escape(o.get("qui") or "?")}</text>')
    if not oeuvres:
        svg.append(f'<text x="{w/2}" y="110" fill="#8a9" text-anchor="middle" font-size="14">Le sol est prêt. Rien n\'y pousse encore.</text>')
    svg.append("</svg>")
    page = f"""<!doctype html><meta charset="utf-8"><title>Carnet d'usages — Lumina Prime</title>
<style>body{{font-family:system-ui,sans-serif;background:#0b120e;color:#dfe;max-width:1000px;margin:2em auto;padding:0 1em}}
table{{border-collapse:collapse;width:100%}}td,th{{border:1px solid #2a3a30;padding:.4em;font-size:.9em}}
tr.retard td:nth-child(4){{color:#f77}}tr.inconnu td:nth-child(4){{color:#cc8}}h1{{color:#9e9}}</style>
<h1>Carnet d'usages des espaces publics</h1>
<p>Tenu par Gaia. Situation au {aujourdhui.isoformat()}. Observations au registre : {len(obs)}.
Écart maximal entre deux relevés : {max(ecarts) if ecarts else '—'} j (cible : 3 j au plus).</p>
<h2>Le Jardin des Essais</h2>
<p>Règles : tout le monde peut installer. Seul ce qui met quelqu'un en danger est interdit. Tout est relevé, puis montré.</p>
{''.join(svg)}
<h2>Par lieu</h2>
<table><tr><th>Lieu</th><th>Type</th><th>Zone libre</th><th>Dernier entretien</th><th>Passages</th><th>Installations</th><th>Rencontres</th><th>Ce qui y vit</th></tr>
{''.join(ligne)}</table>
<p><small>Entretien au-delà de 7 jours en rouge ; date inconnue en jaune — jamais devinée.</small></p>"""
    pathlib.Path(sortie).write_text(page, encoding="utf-8")
    return e


def main(argv=None):
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    a = sp.add_parser("ajouter"); a.add_argument("--registre", required=True); a.add_argument("--date", required=True)
    a.add_argument("--lieu", required=True); a.add_argument("--type", required=True, choices=sorted(TYPES))
    a.add_argument("--qui", default=""); a.add_argument("--note", default=""); a.add_argument("--danger", action="store_true")
    c = sp.add_parser("carnet"); c.add_argument("--registre", required=True); c.add_argument("--aujourdhui")
    c.add_argument("--sortie", default=str(ICI / "carnet.html"))
    j = sp.add_parser("jour3"); j.add_argument("--registre", required=True); j.add_argument("--ouverture", required=True)
    x = ap.parse_args(argv)
    if x.cmd == "ajouter":
        if x.lieu not in lieux():
            sys.exit(f"lieu inconnu : {x.lieu}")
        date(x.date)
        o = {"date": x.date, "lieu": x.lieu, "type": x.type, "qui": x.qui, "note": x.note, "danger": x.danger}
        with open(x.registre, "a", encoding="utf-8") as f:
            f.write(json.dumps(o, ensure_ascii=False) + "\n")
        print("consigné")
    elif x.cmd == "carnet":
        obs = lire(x.registre)
        auj = date(x.aujourdhui) if x.aujourdhui else (max(date(o["date"]) for o in obs) if obs else dt.date.today())
        carnet(obs, auj, x.sortie); print("carnet écrit :", x.sortie)
    else:
        print(json.dumps(jour3(lire(x.registre), date(x.ouverture)), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
