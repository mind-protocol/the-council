# -*- coding: utf-8 -*-
"""La page de contrôle du théâtre (donnees/theatre/controle.html).

Chargé par export-theatre.py. Séparé de l'export parce que c'est un LECTEUR
des fichiers produits et non une étape de leur fabrication : il ne dessine
que ce qui est dans fond.json, lieux.json, liaisons.json, zones.json et
situation.json, comme le fera l'écran de jeu.
"""

# =========================================================================
# PAGE DE CONTRÔLE — autonome, pour vérifier à l'œil
# =========================================================================
def page_de_controle(fond, lieux, liaisons, zones, situation, alertes):
    B = fond["bornes"]
    L, H = B[2] - B[0], B[3] - B[1]
    teintes = ["#c98f6b", "#a3b56a", "#d1b45a", "#8fb39a", "#c79ab0", "#b5a27c", "#9aa7c7",
               "#cfa07a", "#a9c08a", "#d6c27a", "#b3907a", "#93b0a5"]
    eaux = ["#7fa9cf", "#8fb7d6", "#74a0c8", "#9cc0dc", "#86aed2", "#6f9cc4"]
    s = []

    def e(t):
        return str(t).replace("&", "&amp;").replace("<", "&lt;").replace('"', "&quot;")

    def chemin(anneaux):
        return "".join("M" + "L".join(f"{x} {y}" for x, y in an) + "Z" for an in anneaux)

    def texte(x, y, t, cls, ancre="middle"):
        return (f'<text transform="translate({x} {y}) scale(1 -1)" class="{cls}" '
                f'text-anchor="{ancre}">{e(t)}</text>')

    s.append(f'<path d="{fond["terre"]}" fill="#e9dfc2" fill-rule="evenodd"/>')
    for r in fond["relief"]:
        c = "#d8cba3" if r["genre"] == "collines" else "#b9a785"
        s.append(f'<path d="{r["d"]}" fill="{c}" fill-rule="evenodd" class="relief"/>')
    n_t = n_e = 0
    s.append('<g class="zones">')
    for z in zones["secteurs"]:
        if z["genre"] == "eau":
            c = eaux[n_e % len(eaux)]
            n_e += 1
        else:
            c = teintes[n_t % len(teintes)]
            n_t += 1
        s.append(f'<path d="{chemin(z["contour"])}" fill="{c}" fill-opacity=".55" '
                 f'fill-rule="evenodd" stroke="#4a3a28" stroke-width=".9"><title>{e(z["nom"])} — '
                 f'{z["aire_km2"]} km² — voisins : {e(", ".join(z["voisins"]))}</title></path>')
    s.append('</g>')
    for w in fond["eaux"]:
        s.append(f'<path d="{w["d"]}" fill="#6f9fd0" fill-rule="evenodd"/>')
    s.append(f'<path d="{fond["cours_d_eau"]}" fill="none" stroke="#6f9fd0" stroke-width=".5" class="rus"/>')
    s.append(f'<path d="{fond["cote"]}" fill="none" stroke="#3d4d5c" stroke-width=".8"/>')
    for r in fond["regions"]:
        s.append(f'<path d="{r["limite"]}" fill="none" stroke="#8a2f2f" stroke-width=".8" '
                 f'stroke-dasharray="5 4" class="regions"/>')
    for r in fond["routes"]:
        s.append(f'<path d="{r["d"]}" fill="none" stroke="#7a5a2c" stroke-width="1.6" class="routes">'
                 f'<title>{e(r["nom"])}</title></path>')
    s.append('<g class="liaisons">')
    for l in liaisons["liaisons"]:
        d = "M" + "L".join(f"{x} {y}" for x, y in l["trace"])
        if l["mode"] == "mer":
            st = 'stroke="#12407a" stroke-dasharray="6 4"'
            j = f'{l["jours"]["navires"]} j en nef'
        else:
            st = 'stroke="#b3261e"' + (' stroke-dasharray="2 3"' if l["voie"] == "chemin" else "")
            j = f'{l["jours"]["colonne"]} j à pied, {l["jours"]["cavalerie"]} j à cheval'
        s.append(f'<path d="{d}" fill="none" {st} stroke-width="1.5"><title>{e(l["de"])} → '
                 f'{e(l["a"])} : {l["km"]} km, {j}</title></path>')
        m = l["trace"][len(l["trace"]) // 2] if len(l["trace"]) > 2 else [
            (l["trace"][0][0] + l["trace"][1][0]) / 2, (l["trace"][0][1] + l["trace"][1][1]) / 2]
        s.append(texte(m[0], m[1], l["km"], "km"))
    s.append('</g>')
    for z in zones["secteurs"]:
        s.append(texte(z["centre"][0], z["centre"][1], z["nom"], "zone"))
    couleur = {"noirs": "#111", "verts": "#1d6b3a", "dispute": "#b36b00", "inconnu": "#777"}
    for l in lieux["lieux"]:
        if l["genre"] == "mer":
            s.append(f'<circle cx="{l["x"]}" cy="{l["y"]}" r="2.2" fill="#fff" stroke="#12407a"/>')
        elif l["genre"] == "sortie":
            s.append(f'<rect x="{l["x"] - 3}" y="{l["y"] - 3}" width="6" height="6" fill="#7a5a2c"/>')
            s.append(texte(l["x"], l["y"] + 5, l["id"], "lieu p"))
        else:
            r = 2 + l["importance"]
            s.append(f'<circle cx="{l["x"]}" cy="{l["y"]}" r="{r}" fill="{couleur[l["camp"]]}" '
                     f'stroke="#fff" stroke-width="1"><title>{e(l["nom"])} — {e(l["genre"])} — '
                     f'{e(l["maison"])} — zone {e(l["zone"])}</title></circle>')
            s.append(texte(l["x"] + r + 2, l["y"] - 3, l["nom"],
                           "lieu" + (" g" if l["importance"] == 3 else ""), "start"))
    par_lieu = {}
    for f in situation.get("forces", []):
        par_lieu.setdefault(f.get("lieu"), []).append(f)
    pos = {l["id"]: l for l in lieux["lieux"]}
    for lid, fs in par_lieu.items():
        if lid in pos:
            n = sum(f["effectif"] for f in fs if f["type"] in ("colonne", "cavalerie"))
            v = sum(f["effectif"] for f in fs if f["type"] == "navires")
            d = sum(1 for f in fs if f["type"] == "dragon")
            s.append(texte(pos[lid]["x"] + 7, pos[lid]["y"] - 13,
                           f"{n} h, {v} nefs, {d} dragon(s)", "force", "start"))
    for o in situation.get("observations", []):
        if o.get("lieu") in pos:
            p = pos[o["lieu"]]
            s.append(f'<circle cx="{p["x"]}" cy="{p["y"]}" r="9" fill="none" stroke="#1d6b3a" '
                     f'stroke-dasharray="2 2"><title>{e(o["titre"])} : {e(o["estimation"])} — '
                     f'{e(o["source"])}, {e(o["age"])}, {e(o["certitude"])}</title></circle>')
    # échelle et grille
    for x in range(int(B[0] // 100) * 100, int(B[2]) + 1, 100):
        s.append(f'<line x1="{x}" y1="{B[1]}" x2="{x}" y2="{B[3]}" class="grille"/>')
        s.append(texte(x + 2, B[1] + 3, f"{x} km", "km", "start"))
    for y in range(int(B[1] // 100) * 100, int(B[3]) + 1, 100):
        s.append(f'<line x1="{B[0]}" y1="{y}" x2="{B[2]}" y2="{y}" class="grille"/>')
        s.append(texte(B[0] + 2, y + 2, f"{y} km", "km", "start"))
    cercle = liaisons["dragon"]["rayon_aller_retour_km"]
    for lid in ("peyredragon", "harrenhal"):
        s.append(f'<circle cx="{pos[lid]["x"]}" cy="{pos[lid]["y"]}" r="{cercle}" fill="none" '
                 f'stroke="#b3261e" stroke-width=".7" stroke-dasharray="1 5" class="dragons"/>')

    def jt(t, k):
        j = t["jours"][k]
        return "—" if j is None else f'{j} j · {t["tours"][k]} t'

    tour = liaisons["tour_campagne"]["jours"]
    lignes = "".join(
        f'<tr><td>{e(pos[t["lieu"]]["nom"])}</td><td>{t["vol_km"]}</td><td>{t["terre_km"] or "—"}</td>'
        f'<td>{jt(t, "colonne")}</td><td>{jt(t, "cavalerie")}</td>'
        f'<td>{t["mer_km"] or "—"}</td><td>{jt(t, "navires")}</td>'
        f'<td>{jt(t, "dragon")}</td><td>{t["jours_de_pr_source"] if t["jours_de_pr_source"] is not None else "—"}</td></tr>'
        for t in liaisons["depuis_port_real"])
    etat = ("<p class='ok'>Contrôles passés.</p>" if not alertes else
            "<ul class='ko'>" + "".join(f"<li>{e(a)}</li>" for a in alertes) + "</ul>")
    return f"""<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Théâtre — page de contrôle</title>
<style>
body{{margin:16px;background:#f4efe2;color:#2a2116;font:15px/1.4 Georgia,serif}}
h1{{margin:0 0 4px;font-size:22px}} p{{margin:4px 0 10px;max-width:70em}}
svg{{width:100%;height:auto;background:#a9c6de;border:1px solid #4a3a28;display:block}}
text{{font-family:Georgia,serif;paint-order:stroke;stroke:#f4efe2;stroke-width:2.2px;stroke-linejoin:round}}
.lieu{{font-size:8px}} .lieu.g{{font-size:11px;font-weight:bold}} .lieu.p{{font-size:6px}}
.zone{{font-size:7.5px;font-style:italic;fill:#4a2f12;stroke-width:1.6px}}
.km{{font-size:5.5px;fill:#333;stroke-width:1.4px}} .force{{font-size:7px;fill:#b3261e}}
.grille{{stroke:#00000022;stroke-width:.5}}
label{{margin-right:14px;white-space:nowrap}} .ok{{color:#1d6b3a}} .ko{{color:#b3261e}}
table{{border-collapse:collapse;margin-top:10px}} td,th{{border:1px solid #b9a785;padding:2px 8px;text-align:right}}
td:first-child,th:first-child{{text-align:left}}
</style>
<h1>Le théâtre de la campagne — page de contrôle</h1>
<p>Engendrée par <code>outils/export-theatre.py</code> à partir des fichiers de ce dossier.
Kilomètres, nord en haut, origine à Port-Réal ; carroyage de 100 km. Traits rouges : liaisons de terre
(pointillé = chemin sans route dans la source) ; tirets bleus : routes de mer ; le nombre est la distance en km.
Cercles pointillés rouges : rayon aller-retour d'un dragon en un jour depuis Peyredragon et Harrenhal.
Points noirs : Noirs ; verts : Verts ; orange : disputé ; gris : inconnu. Survoler pour le détail.</p>
{etat}
<p>
<label><input type="checkbox" checked data-c="zones"> zones</label>
<label><input type="checkbox" checked data-c="liaisons"> liaisons</label>
<label><input type="checkbox" checked data-c="routes"> routes de la source</label>
<label><input type="checkbox" checked data-c="regions"> limites de régions</label>
<label><input type="checkbox" checked data-c="relief"> relief</label>
<label><input type="checkbox" checked data-c="rus"> cours d'eau</label>
<label><input type="checkbox" checked data-c="dragons"> rayon des dragons</label>
</p>
<svg viewBox="{B[0]} {-B[3]} {L} {H}"><g transform="scale(1 -1)">
{"".join(s)}
</g></svg>
<p>Durées en jours (j) et en tours de campagne (t), le tour valant {tour} jours.</p>
<table><tr><th>Depuis Port-Réal</th><th>vol (km)</th><th>terre (km)</th><th>à pied</th><th>à cheval</th>
<th>mer (km)</th><th>en nef</th><th>dragon</th><th>jours_de_pr (source)</th></tr>{lignes}</table>
<script>
for (const c of document.querySelectorAll('input[data-c]'))
  c.onchange = () => document.querySelectorAll('.' + c.dataset.c)
    .forEach(n => n.style.display = c.checked ? '' : 'none');
</script>
</html>
"""
