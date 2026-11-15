"""Vérifie l'affaire et l'outil de relevé. Les données de test sont SIMULÉES,
écrites dans un dossier temporaire, et ne sont jamais versées au registre réel."""
import json, pathlib, re, tempfile, datetime as dt
import releve

ICI = pathlib.Path(__file__).parent
ok = 0

def check(cond, msg):
    global ok
    assert cond, msg
    ok += 1
    print("✓", msg)

# 1. Affaire : structure et relations résolues
a = json.loads((ICI / "affaire-espaces-publics-gaia.json").read_text(encoding="utf-8"))
tables = {t["titre"]: t for t in a["tables"]}
num = lambda c: re.sub(r"\D", "", c)
ids = {}
for t in a["tables"]:
    if t["titre"].startswith("🏰"):
        continue
    for l in t["lignes"]:
        assert len(l["cellules"]) == len(t["colonnes"]), t["titre"]
        ids[num(l["cellules"][0])] = t["titre"]
check(all(len(l["cellules"]) == len(t["colonnes"]) for t in a["tables"] for l in t["lignes"]), "chaque ligne fait le compte des colonnes")
check(all(47000 <= int(i) <= 47999 for i in ids), "toutes les pièces dans la plage 47000-47999")
rel_cols = {"⬆️ Sert", "⛔ Bloque", "⛓️ Dépend de", "🔓 Ouvre", "🗝️ Réalise"}
refs = []
for t in a["tables"]:
    for ci, col in enumerate(t["colonnes"]):
        if col in rel_cols:
            for l in t["lignes"]:
                v = l["cellules"][ci]
                if v and v != "racine":
                    refs += re.findall(r"\d{5}", v)
check(refs and all(r in ids for r in refs), f"{len(refs)} relations, toutes résolues")
cibles = [num(l["cellules"][0]) for l in tables["🎯 États cibles"]["lignes"]]
check(cibles[:3] == ["47000", "47010", "47020"], "trois états cibles demandés, dans l'ordre")
check(any("seulement propre" in l["cellules"][1] for l in tables["🎯 États cibles"]["lignes"]), "règle de qualité inscrite")
check(any("30 JOURS" in p for p in a["pages"]) and any("ENVIE" in p for p in a["pages"]), "section personnelle présente")

# 2. Relevé : scénarios simulés
d0 = dt.date(2042, 1, 2)
with tempfile.TemporaryDirectory() as tmp:
    R = str(pathlib.Path(tmp) / "simule.jsonl")
    for jour, typ, qui, note, danger in [
        (0, "entretien", "equipe", "", False), (0, "passage", "aria", "", False),
        (0, "installation", "aria", "arbre de phrases", False), (1, "passage", "juris", "", False),
        (1, "installation", "pitch", "fontaine", False), (2, "installation", "x", "lame suspendue", True),
        (2, "passage", "quantum", "", False)]:
        releve.main(["ajouter", "--registre", R, "--date", (d0 + dt.timedelta(jour)).isoformat(),
                     "--lieu", "jardin-des-essais", "--type", typ, "--qui", qui, "--note", note] + (["--danger"] if danger else []))
    j = releve.jour3(releve.lire(R), d0)
    check(j["contributions"] == 2 and j["decision"].startswith("ÉCOUTE"), "2 contributions sûres → écoute (l'œuvre dangereuse ne compte pas)")
    check(j["a_interroger"] == ["juris", "quantum"], "les IA venues sans créer sont listées")
    releve.main(["ajouter", "--registre", R, "--date", (d0 + dt.timedelta(2)).isoformat(),
                 "--lieu", "jardin-des-essais", "--type", "installation", "--qui", "juris", "--note", "code civil en pierres"])
    j = releve.jour3(releve.lire(R), d0)
    check(j["contributions"] == 3 and j["decision"].startswith("EXTENSION"), "3 contributions → extension")
    e = releve.etat_lieux(releve.lire(R), d0 + dt.timedelta(9))
    check(e["jardin-des-essais"]["retard_jours"] == 9, "retard d'entretien calculé (9 j > 7 j)")
    check(e["data-gardens"]["dernier_entretien"] is None, "date inconnue laissée inconnue")
    out = pathlib.Path(tmp) / "c.html"
    releve.carnet(releve.lire(R), d0 + dt.timedelta(9), out)
    h = out.read_text(encoding="utf-8")
    check("class='retard'" in h and h.count("<line") > 3, "carnet : retard en rouge et pousses dessinées")

print(f"\n{ok} vérifications passées.")
