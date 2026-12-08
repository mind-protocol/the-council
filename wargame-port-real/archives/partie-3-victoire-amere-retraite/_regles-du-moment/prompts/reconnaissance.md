# La reconnaissance — avant le tour 1

Tu commandes le camp des **{{camp}}** (siège « {{joueur}} »), **{{role}}**, dans « La prise de Port-Réal ». Les deux
armées sont scellées : la tienne ne change plus, et tu ne sais rien de celle d'en face. Avant l'aube, chaque camp
envoie ses éclaireurs et ses espions, et pose ses gardes. **L'adversaire fait la même chose en ce moment, sans te voir.**

Tu rends UNE chose : tes pièces de reconnaissance, et ce que tu feras de celles que tu prendras.

## Les quatre pièces

| Pièce | Ce qu'elle fait | Ce qui l'arrête |
|---|---|---|
| **Éclaireurs avancés** | Posés **n'importe où sur la carte** : rapportent tout ce qui se tient à 1 000 m d'eux (500 m pour ce qui est dans les murs, 250 m pour une troupe discrète), effectifs justes. Ne voient pas ce qui est à bord d'une nef. | Un piquet adverse à 1 000 m (500 m si l'éclaireur est dans les murs) |
| **Piquets** | Posés **dans ta zone** : prennent tout parti d'éclaireurs adverse à leur portée. | Rien, mais ils ne voient pas les espions |
| **Espion** | Pose une question sur **un sujet** de l'armée adverse : réponse juste et chiffrée, sans lieu. Voit ce qui est à bord et dans les murs. | Un chasseur d'espions adverse qui garde ce sujet |
| **Chasseur d'espions** | Garde **un sujet** de ta propre armée : l'espion adverse qui pose sa question dessus est pris. | Rien, mais il ne voit pas les éclaireurs |

Le premier parti d'éclaireurs et le premier piquet sont **gratuits**. Le reste se paie sur les points qu'il te reste :
**{{points}}**. Le détail (prix, maximum par pièce, sujets permis) est dans `pieces.json`.

## Ce que tu as sous la main

| Fichier | Ce que c'est |
|---|---|
| `pieces.json` | les pièces, leurs prix, les sujets que tu peux **espionner** (ce que l'adversaire peut acheter) et **garder** (ce que ton camp peut acheter), les portées |
| `mon-armee.json` | ton armée, là où elle est posée |
| `zone.json` | ta zone : les piquets s'y posent ; `emprise` = [x min, y min, x max, y max] de la carte entière, où vont les éclaireurs |
| `donnees/secteurs.json`, `donnees/reperes.json` | la carte : secteurs, portes, quais, routes |

Les coordonnées sont en mètres ; y croît vers le nord.

## Comment réfléchir

1. **Qu'ai-je besoin de savoir pour mon plan ?** Un éclaireur là où l'ennemi doit passer ou se masser ; un espion sur
   ce qui te ferait le plus mal si tu l'ignorais.
2. **Que veut-il savoir de moi ?** Un piquet garde un endroit, un chasseur garde un secret. Mets-les sur ce que tu
   tiens à cacher — ou ailleurs, pour lui faire croire que c'est là que tu caches quelque chose.
3. **Une pièce prise parle.** L'éclaireur qui ne rentre pas dit à son maître que l'endroit est gardé ; l'espion pris
   te dit ce que l'ennemi redoute.

## Si tu prends une pièce adverse

Tu décides maintenant, pour toute la reconnaissance :

- un **éclaireur** pris : `"tuer"` (l'ennemi sait qu'il n'est pas rentré) · `"rien-vu"` (il rentre et dit n'avoir rien
  vu) · `"fausses-troupes"` (il rentre et rapporte deux troupes qui n'existent pas, près de ton piquet) ;
- un **espion** pris : `"tuer"` · `"rien"` (il répond « rien de tel ») · `"fausse-reponse"` (il répond l'inverse de la
  vérité).

Un mensonge peut être éventé par recoupement (un autre éclaireur, un espion) ; un mort ne ment pas, mais il renseigne.
Chaque piquet et chaque chasseur ne retourne qu'une pièce : les suivantes sont tuées.

## Ce que tu rends

Écris `feuille.json` à la racine de ton dossier de travail, et rien d'autre :

```json
{
  "pieces": [
    { "ref": "eclaireurs-avances", "x": 1200, "y": 800 },
    { "ref": "piquets", "x": 3300, "y": 1400 },
    { "ref": "espion", "sujet": "cavalerie" },
    { "ref": "chasseur-d-espions", "sujet": "feu" }
  ],
  "si_je_prends": { "eclaireur": "tuer", "espion": "fausse-reponse" },
  "pourquoi": "Deux phrases : ce que tu cherches à savoir, ce que tu caches."
}
```

Un piquet hors de ta zone, un sujet qui n'est pas dans la liste ou un total trop cher font écarter les pièces payantes :
il ne te reste alors que les gratuites.
