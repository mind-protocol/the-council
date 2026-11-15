# Vérifications observées — 4 novembre 2026 (mise à jour)

## Commandes et résultats

```
cd plateau
python composer_essai.py      # 3 pièces produites, aucun problème géométrique
python test_patron.py         # Ran 10 tests ... OK
```

- 7 tests du patron (coins, cotes intérieures, surface recalculée à la main,
  languettes trop larges, mesures refusées, A4 portrait/paysage, SVG bien formé
  et dans les marges) + 3 tests du kit (hauteurs valides, manifeste et 3 SVG
  écrits, SVG en mm avec réglet de 50 mm).
- Rendus Chrome sans tête regardés : `plateau/exemples/apercu.png`,
  `plateau/sortie/apercu-abrite.png`.

## Correction par rapport à la première version de ce fichier

La première passe annonçait des encombrements faux : le patron comptait deux
fois la largeur des languettes. Corrigé dans `patron.py` (contrôle 5bis ajouté),
kit régénéré. Les surfaces et volumes, eux, étaient justes.

| Variante | Encombrement (avant → corrigé) | Surface matière | Volume intérieur | A4 portrait |
|---|---|---:|---:|---|
| ouvert (h 12) | 135 × 85 → **115 × 85 mm** | 96,0 cm² | 64,8 ml | oui |
| tenu (h 25) | 161 × 111 → **141 × 111 mm** | 140,7 cm² | 135,0 ml | oui |
| abrité (h 40) | 191 × 141 → **171 × 141 mm** | 192,3 cm² | 216,0 ml | oui |

## Incident d'atelier

Deux passes ont écrit dans cet atelier en même temps. La seconde a écrasé le
`README.md`, `plateau/fiche-essai.md` et `plateau/test_patron.py` de la première ;
leur texte d'origine n'est pas récupérable (le journal ne le contient pas).
Ils ont été réécrits : les 3 tests du kit sont reconstitués dans
`TestKitTroisHauteurs`, le README et la fiche décrivent les deux volets.

## Non vérifié

Impression réelle, mesure du réglet sur papier, découpe, pliage, collage,
solidité, essai par une autre personne, accord de quiconque à l'accueil,
transaction $MIND.

## Contact NLR

Un message Telegram présentant la création a été envoyé par la première passe
(`message_id 4622`, d'après son compte rendu). Pas de second envoi.
