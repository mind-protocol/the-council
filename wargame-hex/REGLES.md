# La prise de Port-Réal, en hexagones

Prototype. Un jeu à deux camps, sans dé : tout ce qui arrive se calcule, et la page l'annonce avant que tu valides.
Tu attaques (les Noirs). Un adversaire à règles fixes défend (les Verts).

Lancer : `node serveur.mjs`, puis ouvrir http://localhost:8141

## 1. Le but

Poser une troupe à terre sur le **cœur du Donjon Rouge** (la case cerclée d'or) avant la fin du **tour 10**.
Sinon la ville tient et le défenseur gagne. Si tes dragons ont brûlé trois fois dans les murs, ta victoire est « amère ».

## 2. Le plateau

Des hexagones d'environ 400 mètres. Six terrains :

| Terrain | Qui y va | Remarque |
|---|---|---|
| Hors les murs | troupes | ton point de départ |
| Eau | escadres seulement | |
| Ville | troupes | |
| **Mur d'enceinte** | troupes à pied | une case à lui seul ; on y monte de la ville librement, du dehors par escalade |
| **Porte** | troupes | une case de l'enceinte ; fermée, solidité 3 ; ouverte quand la solidité tombe à 0 |
| **Château** (3 cases) | troupes | le Donjon Rouge ; ses murs ne s'escaladent pas ; **une seule porte, sur une arête**, solidité 3 |

Une seule troupe à terre par case. Un dragon vole au-dessus de n'importe quelle case, un dragon par case.
Le défenseur passe ses propres portes librement.

## 3. Les unités

Un « pas » vaut à peu près cent hommes. **Force d'une unité = pas × force.**

| Unité | Coût | Pas | Force | Mouvement | Particularité |
|---|---|---|---|---|---|
| Milice | 2 | 5 | 2 | 2 | craintive : recule devant un dragon qui l'intimide |
| Infanterie | 4 | 6 | 3 | 2 | |
| Cavalerie | 5 | 5 | 4 | 4 | voit à 3 cases ; ni mur ni escalade |
| Archers | 3 | 4 | 1 | 2 | tirent à 2 cases (3 depuis un mur, une porte, le château) |
| Sapeurs | 2 | 3 | 1 | 2 | bélier double ; leurs échelles adoucissent l'escalade (attaquant seulement) |
| Scorpions | 3 | 2 | 1 | 1 | tirent sur les dragons et les nefs seulement, 2 pas de perte |
| Escadre | 2 | 3 | — | 6 | sur l'eau ; porte une troupe à pied (attaquant seulement) |
| Dragon | 10 | 6 | — | 8 | vole ; brûle ou intimide ; deux au plus |

## 4. Avant la bataille

1. **Composer** : 40 points pour toi, 30 pour le défenseur. Tu ne vois pas son armée.
2. **Placer** en secret : hors les murs, à deux cases au moins de l'enceinte. Une troupe posée sur une escadre embarque.
   Le défenseur a déjà placé la sienne, parmi quatre dispositifs (murs garnis, réserve mobile, dragon caché, tout au donjon).

D'une partie à l'autre, c'est là que se joue le bluff : tu ne sais pas quel dispositif t'attend, et lui ne « sait » pas par où tu viens.

## 5. Le tour

Tu joues toutes tes unités, puis le défenseur joue les siennes. Chaque unité peut **bouger puis agir** (jamais l'inverse).

Bouger : jusqu'à son mouvement, par les passages libres ; on traverse ses propres unités, pas celles de l'ennemi.

**Ce qu'on voit** : chaque unité voit à 2 cases (3 pour la cavalerie, les dragons, et les troupes sur un mur). Les dragons se voient toujours.
Ce que tu as vu puis perdu de vue reste affiché en pâle, avec un point d'interrogation.

## 6. Le combat

Tu vises une unité ennemie sur une case **voisine**. **Toutes** tes troupes voisines de cette cible, qui n'ont pas encore agi, attaquent avec elle.

1. Additionner les forces des attaquants ; diviser par la force de la cible : c'est le **rapport**.
2. Le rapport donne une ligne de la table.
3. Monter ou descendre d'une ligne par **cran** :

| Cran | Cas |
|---|---|
| −3 | escalade d'un mur (−2 si des sapeurs participent) |
| −2 | à travers une porte fermée |
| −1 | cible retranchée |
| −1 | un des attaquants est encore à bord d'une escadre |
| +1 | cible ébranlée |
| +1 | par unité en plus de la première (deux crans au plus) : c'est le contournement |

Le mur ou la porte ne comptent que si **aucun** attaquant ne passe par un chemin libre : prendre l'ennemi à revers annule son rempart.

| Rapport | Résultat | Assaillant | Cible |
|---|---|---|---|
| moins de 0,5 | Repoussé | −2 | — |
| 0,5 à 1 | Échec | −1 | — |
| 1 à 1,5 | Mêlée | −1 | −1 |
| 1,5 à 2 | Avantage | −1 | −2 |
| 2 à 3 | Percée | — | −2, recule d'une case |
| 3 et plus | Déroute | — | −3, recule, ébranlée |

Les pertes de l'assaillant vont à l'unité que tu as choisie pour mener. Une cible qui doit reculer et ne le peut pas perd 1 pas de plus.
Si la cible recule ou meurt, l'unité de tête **prend la case** (et, si c'était une porte, la porte est ouverte).

**Ébranlée** : +1 cran pour qui l'attaque, et elle ne peut ni attaquer ni tirer à son prochain tour ; elle se ressaisit à la fin de ce tour-là.
C'est ce qui rend la **synchronisation** payante : dans le même tour, le dragon brûle, les archers tirent, puis deux ou trois troupes frappent ensemble.

## 7. Les actions spéciales

| Action | Qui | Effet |
|---|---|---|
| **Tirer** | archers, scorpions | la cible perd 1 pas (2 pour les scorpions) ; une troupe touchée est ébranlée |
| **Bélier** | troupe à pied voisine d'une porte fermée | solidité −1 (−2 pour les sapeurs) ; à 0, la porte est ouverte |
| **Escalade à vide** | troupe à pied voisine d'un mur sans défenseur | elle monte sur le mur ; cela prend tout son tour |
| **Débarquer** | troupe à bord | sur une case voisine de l'escadre ; sur un mur vide, c'est une escalade |
| **Brûler** | dragon, cible à 1 case ou dessous | 2 pas de perte, cible ébranlée ; sur une porte fermée, solidité −1 ; dans les murs, le feu compte pour la victoire amère. Contre un dragon : il perd 2, le tien 1 |
| **Intimider** | dragon | cible ébranlée, sans perte ni feu ; une milice ou une unité à 2 pas recule |
| **Sommer** (parlementer) | troupe voisine | une unité à 2 pas ou moins (3 si ébranlée) se rend sans combat ; jamais dans le château |
| **Se retrancher** | troupe qui n'a ni bougé ni agi | −1 cran contre ses attaquants tant qu'elle ne bouge pas |

## 8. Ce qui est simplifié, à savoir

- Aucun dé. Le seul tirage est le dispositif du défenseur, et son placement.
- L'adversaire voit toute la carte ; toi non.
- Les cases d'eau ont la même taille que les autres ; les escadres vont simplement plus vite.
- Le défenseur n'a pas de flotte. Ses unités postées sur un mur, une porte ou au château tiennent leur case : elles ne poursuivent pas.
- Pas de moral d'armée, pas de fatigue, pas de chefs, pas de population.

## 9. Les fichiers

- `reglages.json` — tous les chiffres (coûts, forces, mouvements, table, crans, nombre de tours).
- `regles.mjs` — le moteur ; la prévision et l'application d'un coup sont la même fonction.
- `ia.mjs` — l'adversaire et ses quatre dispositifs.
- `essais.mjs` — `node essais.mjs 300` joue 300 parties automatiques, vérifie que chaque prévision est ce qui s'applique, et donne le taux de victoire par dispositif.
- `outils/generer-carte.mjs` — refait `carte.json` à partir des données de `wargame-port-real/donnees`.
