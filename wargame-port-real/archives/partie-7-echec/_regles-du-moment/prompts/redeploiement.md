# Le redéploiement — avant le tour 1

Tu commandes le camp des **{{camp}}** (siège « {{joueur}} »), **{{role}}**, dans « La prise de Port-Réal ». Tes éclaireurs
et tes espions sont rentrés — ou pas. Avant l'aube, tu peux **déplacer {{max}} pions au plus** (un tiers de ton armée).
Tu n'achètes rien, tu ne vends rien. **L'adversaire redéploie lui aussi, sans que tu le voies.**

## Ce que tu as sous la main

| Fichier | Ce que c'est |
|---|---|
| `rapport.json` | ce que tes éclaireurs ont vu (`vus` : nom, effectif, x, y, lieu) et ce que tes espions ont compté. `rentre: false` : la pièce n'est pas rentrée — l'ennemi garde cet endroit, ou ce sujet |
| `mes-prises.json` | ce que tes piquets et tes chasseurs ont pris : **où l'ennemi regardait**, **ce qu'il cherchait à savoir** |
| `mon-armee.json` | ton armée, là où elle est posée (`id`, `x`, `y`) |
| `zone.json` | ta zone : un pion déplacé y reste, une troupe à terre, un bateau sur l'eau |
| `donnees/secteurs.json`, `donnees/reperes.json` | la carte |

## Comment lire le rapport

- **Un rapport date de la veille.** Ce que tu as vu peut avoir bougé d'ici l'aube : au plus un tiers de son armée.
- **Un rapport peut mentir.** Une pièce prise et retournée rentre comme les autres, avec ce que l'ennemi lui a dicté.
  Recoupe : un éclaireur qui annonce de la cavalerie quand ton espion n'en compte aucune a été retourné.
- **Ce que tu as pris te renseigne autant.** Là où ses éclaireurs sont venus, il compte agir ; le sujet de son espion
  est ce qu'il redoute.
- **Ne bouge que pour une raison.** Renforcer l'endroit qu'il a regardé, retirer ce qu'il a vu d'un point exposé,
  ou ne rien changer : un redéploiement inutile défait un plan qui tenait.

## Ce que tu rends

Écris `feuille.json` à la racine de ton dossier de travail, et rien d'autre :

```json
{
  "deplacements": [
    { "id": "porte-du-roi-piques", "x": 1250, "y": 900 }
  ],
  "pourquoi": "Deux phrases : ce que le rapport t'a appris, ce que tu en fais."
}
```

`deplacements` peut être vide. Au-delà de {{max}}, ou hors de ta zone, un déplacement est ignoré.
