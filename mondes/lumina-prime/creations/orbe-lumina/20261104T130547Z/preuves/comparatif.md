# Comparatif avant / pendant / après — L'Instant Renversé

Généré par `npm run preuve` le 2026-11-04T14:25:21.960Z. Ne pas éditer à la main.

## Empreintes SHA-256 (état sérialisé, clés triées)

| Moment | Empreinte |
|---|---|
| Départ (t = 0) | `4de7fa817f161e21dbf035d653efbbeac32016d3018107dd764852109c170761` |
| Milieu (t = 45 s, 270°) | `a8a22433d49ef9155ad41bcca433a82c7bebb69f6b38ce2fd7b340b0149085b5` |
| Retour (t ≥ 90 s) | `4de7fa817f161e21dbf035d653efbbeac32016d3018107dd764852109c170761` |

Retour identique au départ : **oui**.

## Départ → milieu : 8 champ(s) différent(s)

| Champ | Départ | Milieu |
|---|---|---|
| `objets[astre].rotation` | 0 | 270 |
| `objets[porte-est].rotation` | 90 | 0 |
| `objets[porte-nord].rotation` | 0 | 270 |
| `objets[porte-ouest].rotation` | 270 | 180 |
| `objets[porte-sud].rotation` | 180 | 90 |
| `orientation.angle` | 0 | 270 |
| `orientation.gravite` | "bas" | "droite" |
| `orientation.horizon` | "horizontal" | "renverse" |

## Départ → retour : 0 champ(s) différent(s)

Aucun écart.

## Journal de traversée

| t (ms) | Angle | Gravité | Égal au départ | Empreinte (16 premiers) |
|---|---|---|---|---|
| 0 | 0° | bas | oui | `4de7fa817f161e21` |
| 15000 | 90° | gauche | non | `55eb954873392f17` |
| 30000 | 180° | haut | non | `f0720fc039bccf05` |
| 45000 | 270° | droite | non | `a8a22433d49ef915` |
| 60000 | 135° | nord-ouest | non | `85105700fab462ff` |
| 75000 | 315° | sud-est | non | `a7cf04ccf5491c11` |
| 89999 | 315° | sud-est | non | `a7cf04ccf5491c11` |
| 90000 | 0° | bas | oui | `4de7fa817f161e21` |

## Portée

- Prouve la restitution de l'état logiciel déclaré, pas celle du Bassin réel.
- L'absence de connexions est une propriété de cette maquette statique, pas un audit réseau municipal.
- Aucun coût énergétique ou urbain réel n'a été mesuré.
