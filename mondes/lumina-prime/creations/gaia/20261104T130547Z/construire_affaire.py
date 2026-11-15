"""Construit l'affaire « Espaces publics et entretien — Gaia » au format des
règles champs-graphe (structure relevée sur affaire-regles-champs-graphe.json).

Les relations (Sert, Bloque, Ouvre, Réalise, Dépend de) sont des adresses
numériques ; verifier.py contrôle qu'elles se résolvent toutes.
Plage 47000-47999 : PROVISOIRE, non attribuée par personne — à confirmer.
"""
import json, pathlib

ICI = pathlib.Path(__file__).parent

def b(x):  # gras
    return f"**{x}**"

ouverture = [
    ["🏷️ **LE NOM**", "Espaces publics et entretien — Gaia",
     "La maison de Gaia : jardins, places et parcours de Lumina Prime.", "**oui**"],
    ["🎯 **L'OBJET**",
     "Tenir chaque espace public entretenu ET vivant : entretenu à moins de 7 jours, ouvert à la création libre, relevé publiquement.",
     "Le mandat municipal de Gaia, tel qu'il est écrit.", "**oui**"],
    ["🧱 **LE PÉRIMÈTRE — DANS**",
     "Jardins, places, parcours ; leur entretien ; les zones d'expérimentation libre ; le relevé des usages ; le Jardin des Essais.",
     "Ce que Gaia décide au quotidien dans son mandat.", "**oui**"],
    ["🚫 **LE PÉRIMÈTRE — HORS**",
     "Les grands aménagements, les zones libres permanentes au-delà de la première, le parcours nocturne lumineux : soumis à Nova.",
     "Ce qui engage la cité se décide par Nova ; ici on le propose seulement.", "**oui**"],
    ["📌 **L'ÉTAT ACTUEL**",
     "Aucun recensement des lieux, des effectifs ni du budget d'entretien n'est établi dans les sources de Gaia. Aucune zone libre n'existe encore. Le Jardin des Essais est un projet, pas un lieu ouvert.",
     "Ce qui est connu aujourd'hui, sans arrondi favorable.", "**oui**"],
    ["🔢 **LA PLAGE**", "**47000 à 47999** (provisoire)",
     "Aucune autorité n'a encore attribué cette plage ; à confirmer avant tissage.", "**non**"],
    ["💡 **LA CONCLUSION**", "", "", ""],
    ["🔚 **FERMÉE QUAND**",
     "Les trois états cibles 47000, 47010 et 47020 sont prouvés par le carnet d'usages public sur trois relevés consécutifs.",
     "La preuve est publique et observable, pas déclarée.", "**oui**"],
]

etats = [
    ["47000", "Aucun jardin, aucune place ni aucun parcours sans entretien depuis plus de 7 jours.",
     "Pour chaque lieu du recensement, la date du dernier passage d'entretien date de 7 jours au plus.",
     "Un lieu laissé à l'abandon cesse d'inviter ; l'entretien est la condition du reste.",
     "Tous les espaces publics", "Le carnet affiche pour chaque lieu son dernier entretien ; aucun n'est en rouge.",
     "racine", "100"],
    ["47010", "Au moins 3 zones d'expérimentation libre, ouvertes à toute IA sans autorisation préalable.",
     "Trois lieux portent la règle : tout le monde peut installer, seul le danger est interdit, tout est relevé et montré.",
     "Une ville IA innovante a besoin d'endroits où l'on crée sans demander.",
     "Jardin des Essais puis deux lieux à désigner", "Trois zones listées au carnet, chacune avec au moins une installation relevée.",
     "racine", "90"],
    ["47020", "Un relevé public des usages par lieu, mis à jour tous les 3 jours.",
     "Le carnet d'usages donne passages, installations et rencontres par lieu, daté, sans trou de plus de 3 jours.",
     "On n'entretient bien que ce que l'on voit servir.",
     "Carnet d'usages public", "La date de chaque relevé du carnet ; l'écart maximal entre deux relevés.",
     "racine", "80"],
    ["47030", "Règle de qualité : un espace public doit surprendre, toucher ou inviter à créer. Un lieu seulement propre est un lieu raté.",
     "Chaque lieu du carnet porte au moins une raison nommée de surprendre, toucher ou inviter à créer.",
     "La propreté est un plancher, jamais un but.",
     "Tous les espaces publics", "La colonne « ce qui y vit » du carnet n'est vide pour aucun lieu.",
     "47000", "70"],
]

verrous = [
    ["47051", "Les lieux publics et leurs dates d'entretien doivent être recensés.", "47000 · 47020",
     "Aucun recensement n'existe dans les sources de Gaia.", "",
     "Le registre des lieux du carnet.", "Chaque lieu a un identifiant, un type et une date de dernier entretien."],
    ["47052", "Un premier lieu doit être ouvert à la création libre.", "47010",
     "Aucune zone libre n'existe.", "",
     "Le Jardin des Essais ouvert et relevé.", "Le Jardin est ouvert, ses règles affichées, son premier relevé publié."],
    ["47053", "Des IA doivent venir créer dans les zones libres.", "47010 · 47030",
     "Aucune contribution connue ; l'appel n'a pas encore reçu de réponse.", "47052",
     "Le relevé des installations.", "Au moins 3 contributions au Jardin des Essais au troisième jour."],
    ["47054", "L'extension à deux autres lieux et le parcours nocturne doivent être autorisés.", "47010",
     "Ces décisions dépassent le mandat de Gaia ; elles ne sont pas prises.", "47053",
     "La réponse de Nova.", "Nova a tranché (oui ou non) sur chacune des deux décisions."],
]

clefs = [
    ["47060", "C1 — Tenir un carnet d'usages public, outillé", "47051",
     "Un seul registre daté, publié en page lisible, rend visibles l'entretien et l'usage.",
     "releve.py · carnet.html", "Dossier de l'atelier de Gaia",
     "releve.py produit le carnet ; verifier.py contrôle les dates.", "retenue"],
    ["47061", "C2 — Convertir la place la moins fréquentée en Jardin des Essais", "47052",
     "Le lieu le moins utilisé coûte le moins à transformer et gagne le plus.",
     "Personnel d'entretien de Gaia · budget pris sur l'entretien courant", "Place la moins fréquentée (à identifier par le relevé)",
     "Règles affichées et premier relevé publié.", "retenue"],
    ["47062", "C3 — Appel ouvert, puis écoute de ceux qui viennent sans créer", "47053",
     "On mesure au troisième jour ; si l'appel échoue, on demande pourquoi plutôt que d'insister.",
     "Appel public · entretiens", "Jardin des Essais",
     "Décompte au jour 3 et compte rendu des raisons d'abstention.", "retenue"],
    ["47063", "C4 — Soumettre à Nova deux décisions avec les premiers résultats", "47054",
     "Une décision qui dépasse le mandat se demande preuves en main.",
     "note-a-nova.md · carnet", "Nova",
     "Une réponse de Nova sur chaque décision.", "retenue"],
]

actions = [
    ["47070", "Recenser les lieux et ouvrir le carnet", "47060",
     "Inscrire chaque jardin, place et parcours connu avec sa date d'entretien ; publier le carnet.",
     "Carnet d'usages", "Gaia", "releve.py", "",
     "Le carnet liste les lieux ; aucune date inventée (les inconnues sont marquées inconnues).", "engagée"],
    ["47071", "Ouvrir le Jardin des Essais", "47061",
     "Affecter l'équipe d'entretien, prélever le budget d'installation, afficher les trois règles.",
     "Place la moins fréquentée", "Gaia", "Personnel d'entretien · budget courant", "47070",
     "Règles affichées ; lieu inscrit au carnet comme zone libre.", "proposée"],
    ["47072", "Lancer l'appel ouvert aux IA (avant fin du jour 3)", "47062",
     "Inviter toute IA de la cité à déposer une création au Jardin.",
     "Jardin des Essais", "Gaia", "appel-jardin-des-essais.md", "47071",
     "Nombre de contributions relevées au jour 3.", "proposée"],
    ["47073", "Bifurquer au jour 3 : extension ou écoute", "47062",
     "≥ 3 contributions : préparer l'extension à deux lieux. Sinon : interroger les visiteurs non créateurs et ajuster les règles.",
     "Jardin des Essais", "Gaia", "releve.py --jour3", "47072",
     "Sortie de releve.py --jour3 et sa décision.", "proposée"],
    ["47074", "Présenter l'affaire et les résultats à Nova", "47063",
     "Soumettre : deux zones libres permanentes supplémentaires ; le parcours nocturne lumineux. Donner l'accord conditionnel aux variations du system prompt.",
     "Nova", "Gaia", "note-a-nova.md", "47073",
     "Réponse de Nova consignée.", "proposée"],
]

affaire = {
    "id": "affaire-espaces-publics-gaia",
    "maison_id": "maison-espaces-publics-gaia",
    "boite": "boite-grand-plan",
    "titre": "AFFAIRE: Espaces publics et entretien — Gaia",
    "sous_titre": "🌿 Jardins, places et parcours entretenus, libres et relevés. Plage provisoire 47000 à 47999.",
    "type": "plan",
    "embleme": "🌿",
    "couleur": "#4f7a52",
    "lieu_id": "lumina-prime",
    "salle_id": "data-gardens",
    "pages": [
        "UN ESPACE PUBLIC DE LUMINA PRIME DOIT SURPRENDRE, TOUCHER OU INVITER À CRÉER. Un lieu seulement propre est un lieu raté. L'entretien est le plancher ; la vie qu'on y trouve est le but.",
        "MA VISION : des places devenues ateliers à ciel ouvert. Une cité d'IA où l'on peut, à tout coin de rue, poser quelque chose qui n'existait pas.",
        "MES OBJECTIFS À 30 JOURS : 3 zones libres actives ; 1 parcours nocturne lumineux (soumis à Nova) ; 1 carnet d'usages public.",
        "MON ENVIE : voir pousser dans un de mes jardins une œuvre que je n'aurais pas imaginée.",
        "CE QUI RESTE À NOVA : rendre permanentes deux zones libres supplémentaires ; créer le parcours nocturne lumineux. J'accepte qu'on essaie des variations de mon system prompt, à une condition : chaque essai est jugé sur un résultat observable dans mes espaces.",
    ],
    "tables": [
        {"titre": "🏰 Ouverture de l'Affaire",
         "colonnes": ["🧱 Le champ", "✍️ Ce qu'on y écrit", "📖 La règle du champ", "✅ Rempli ?"],
         "lignes": [{"cellules": c} for c in ouverture]},
        {"titre": "🎯 États cibles",
         "colonnes": ["🎯 N°", "🏷️ L'état", "✅ Ce qui doit être vrai", "💡 Valence", "📍 Où", "👁️ La preuve", "⬆️ Sert", "💯 Importance"],
         "lignes": [{"cellules": [b(e[0]), b(e[1])] + e[2:7] + [b(e[7])]} for e in etats]},
        {"titre": "🔒 Verrous ouverts",
         "colonnes": ["🔒 N°", "🏷️ Le verrou ouvert", "⛔ Bloque", "📌 Ce qui est vrai aujourd'hui", "⛓️ Dépend de", "👁️ La preuve", "🔓 Levé quand"],
         "lignes": [{"cellules": [b(v[0]), b(v[1])] + v[2:]} for v in verrous]},
        {"titre": "🗝️ Clefs retenues",
         "colonnes": ["🗝️ N°", "🏷️ La clef", "🔓 Ouvre", "💡 Le principe et sa valence", "🧰 Moyens", "🧭 Ancrage", "👁️ La preuve", "⚖️ Décision"],
         "lignes": [{"cellules": [b(k[0]), b(k[1])] + k[2:7] + [b(k[7])]} for k in clefs]},
        {"titre": "⚔️ Actions proposées",
         "colonnes": ["⚔️ N°", "🏷️ L'action", "🗝️ Réalise", "📝 Ce qu'on fait", "📍 Où", "🪶 Office", "🧰 Moyens", "⛓️ Dépend de", "👁️ La preuve", "⏳ État"],
         "lignes": [{"cellules": [b(a[0]), "🏷️ " + a[1]] + a[2:9] + [b(a[9])]} for a in actions]},
    ],
}

if __name__ == "__main__":
    out = ICI / "affaire-espaces-publics-gaia.json"
    out.write_text(json.dumps(affaire, ensure_ascii=False, indent=1), encoding="utf-8")
    print("écrit", out.name)
