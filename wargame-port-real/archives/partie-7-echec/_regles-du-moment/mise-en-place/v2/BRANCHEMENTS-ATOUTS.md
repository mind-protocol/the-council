# Brancher les atouts — à faire après la première partie

Tout ce qui suit est livré en fichiers NOUVEAUX. Aucun fichier de la partie en cours n'a été touché, rien n'a été écrit dans `etat/`, `ordres/`, `chat/` ni `partie.json`, le serveur n'a pas été redémarré, rien n'est commité. Les numéros de ligne sont ceux du 6 décembre 2026 ; ils bougent, cherchez le texte cité.

## 1. Ce qui existe

| Fichier | Rôle |
|---|---|
| `donnees/atouts.json` | Le catalogue : 34 fiches (`depart`, `regle`, `marque`, `choix`, `duree`, `connu`), règles communes |
| `outils/atouts.mjs` | Valide les achats, applique `depart`, tire en secret, écrit `etat/atouts.json` ; puis `servir`, `eteindre`, `reveler`, `registre` |
| `outils/atouts-vue.mjs` | `vuePour(registre, camp)` : ce qu'un camp a le droit de voir ; `fuites()` pour le vérifier |
| `outils/atouts-dossier.mjs` | `blocAtouts(registre, { tour })` : le bloc « Atouts actifs » du dossier de tour |
| `outils/atouts-info.mjs` | Les atouts d'information, tour par tour (voir § 4) |
| `outils/atouts-regles.mjs` | Régénère `regles/atouts.md` depuis le catalogue |
| `outils/atouts-exemple.mjs` | Fabrique les deux vues d'exemple de la démonstration |
| `regles/atouts.md` | Les règles : communes, gestes de l'arbitre, une fiche par atout |
| `pions/atouts/` | 34 icônes SVG, `index.json`, `planche.html`, `generer.mjs` |
| `page/atouts-marques.js` | `poserMarques()` sur la carte, `bandeauAtouts()` à côté |
| `page/selection-atouts.js` | `monterOngletAtouts(conteneur, …)` : l'onglet d'achat |
| `page/atouts-demo.html` | La démonstration (marques par camp, onglet d'achat) |
| `mise-en-place/v2/exemple/` | Achats d'exemple (valides et invalides), trois captures de la démonstration |

À voir sans rien brancher : `http://localhost:8137/page/atouts-demo.html` et `http://localhost:8137/pions/atouts/planche.html`.

## 2. L'ordre de la mise en place

```
node outils/installer-partie.mjs …        (lance déjà outils/tirages.mjs)
node outils/atouts.mjs appliquer --achats mise-en-place/v2/achats.json
node outils/vues.mjs
node outils/atouts-info.mjs tour          puis de nouveau vues.mjs (les retouches du tour 1)
```

`atouts.mjs appliquer` refuse si le tour est après 1, si la phase n'est ni plan ni approche, ou si `etat/atouts.json` existe déjà. Il n'écrit rien tant qu'un seul achat est invalide. Le fichier d'achats a la forme de `mise-en-place/v2/exemple/achats-exemple.json` ; c'est aussi ce que rend `lireAchats()` de l'onglet.

À ajouter dans `outils/installer-partie.mjs`, après l'appel à `tirages.mjs` (vers la ligne 124) : le même `execFileSync` pour `atouts.mjs appliquer --achats …` quand le fichier d'achats existe.

## 3. Les modifications, fichier par fichier

### `serveur.mjs`

1. **Import**, en tête :
   ```js
   import { vuePour } from './outils/atouts-vue.mjs';
   import { limiteAvecAtouts, planVole, feuillePourVoleur } from './outils/atouts-info.mjs';
   ```
2. **Le plafond d'ordres** — `function limiteOrdres(cfg, phase, siege = null)` (l. 245). Renommer le corps en `limiteDeBase` et ajouter :
   ```js
   function limiteOrdres(cfg, phase, siege = null) {
     const l = limiteDeBase(cfg, phase, siege);
     if (!siege) return l;
     const partie = lirePartie(), reg = lireOuNul(path.join('etat', 'atouts.json'));
     return limiteAvecAtouts(l, reg, { camp: partie.sieges[siege]?.camp, siege, lieutenants: cfg.lieutenants || {}, tour: partie.echelles.ville.tour });
   }
   ```
   Les deux appels existants (l. 304 dans `etatPour`, l. 365 dans le dépôt de feuille) en profitent sans autre changement. `limiteAvecAtouts` rend 0 pour le siège d'un chef retenu ailleurs : le message d'erreur de la l. 366 dit alors « au plus 0 ordres », à reformuler si on veut (« votre chef n'est pas encore arrivé »).
3. **Les atouts dans l'état d'un siège** — dans `etatPour`, à côté de `limite_ordres` (l. 304) :
   ```js
   atouts: arbitre ? lireOuNul(path.join('etat', 'atouts.json')) : vuePour(lireOuNul(path.join('etat', 'atouts.json')), camp),
   ```
   `vuePour` rend `null` sans registre. C'est la SEULE porte par laquelle le registre sort vers un joueur.
4. **Interdire le registre en lecture directe** — là où le plan du château est déjà refusé (l. 1768-1769) : `etat/` n'est pas servi en statique aujourd'hui (seuls `/page/`, `/donnees/`, `/pions/` le sont), donc rien à faire, mais ne jamais ranger le registre sous `donnees/`.
5. **Plan volé** — dans `etatPour`, pour un siège non arbitre, au tour où `planVole(reg, { tour })[camp]` est vrai :
   ```js
   etat.feuilles_adverses = Object.fromEntries(Object.keys(partie.sieges).filter((s) => partie.sieges[s].camp !== camp)
     .map((s) => [s, feuillePourVoleur(lireOuNul(relFeuille(ech, P.tour, s)))]));
   ```
   Et dans la clôture du tour (vers l. 465, `rendues`) : tant que le voleur n'a pas rendu, ne pas clore même si l'autre a rendu — c'est déjà le cas, puisque le tour attend toutes les feuilles. Contre l'IA : l'arbitre doit faire rendre la feuille de l'IA volée d'abord.

### `page/table.js` et `page/style.css`

1. Import : `import { chargerIcones, poserMarques, bandeauAtouts } from './atouts-marques.js';`
2. Après le dessin des pions, à chaque rafraîchissement de l'état :
   ```js
   gAtouts.replaceChildren();                                // un groupe à soi dans carte.gDessus
   if (etat.atouts) {
     poserMarques({ marques: etat.atouts.marques, icones,
       poser: (x, y) => carte.marque(gAtouts, x, y).el,
       trait: (x1, y1, x2, y2) => { const l = document.createElementNS(NS, 'line'); …coordonnées du monde…; gAtouts.appendChild(l); return l; },
       pions: new Map([...etat.vue.forces, ...etat.vue.observations].map((p) => [p.pion ?? p.id, p])) });
     bandeauAtouts(document.getElementById('atouts'), etat.atouts, icones);
   }
   ```
   Il faut un conteneur `<div id="atouts">` dans le panneau latéral. Le module pose ses propres styles ; rien à ajouter à `style.css`.
3. Pour l'arbitre, `etat.atouts` est le registre entier : lui donner `vuePour` des deux camps tour à tour, ou seulement le bandeau.

### `page/selection.html|js` (session « wargame-roster »)

`monterOngletAtouts(conteneur, { catalogue, icones: '/pions/atouts/', role, budget, cibles, achats, designer, surChangement })`. `surChangement(achats, comptes)` donne `comptes.reste_pour_l_armee` : c'est le budget que l'écran d'armée doit afficher. `cibles` vient de `ciblesPour(ctx, camp)` de `outils/atouts.mjs`, à servir par `outils/selection-serveur.mjs`. `designer(genre, spec)` rend une promesse : la page y branche le clic sur sa carte (voir `page/atouts-demo.html`). La composition finale doit porter `achats` tel quel.

### `outils/preparer.mjs`

1. **Le bloc du dossier** — juste avant l'écriture du dossier (l. 178) :
   ```js
   import { blocAtouts } from './atouts-dossier.mjs';
   for (const ligne of blocAtouts(lireOuNul('etat/atouts.json'), { tour })) dire(ligne);
   ```
2. **Porte murée** — l'obstacle de la l. 66 ne se dit que si `etat === 'fermee'` et pour les Noirs. Ajouter : `if (porte && porte[1].muree) obstacles.push(\`${porte[0]} est murée (${porte[1].points} points) : on ne la passe qu'en la détruisant\`)`, pour les deux camps.
3. **Chausse-trapes et vent contraire** — dans `vitesse(p, f, lien)` (l. 32). Lire le registre une fois en tête de fichier, puis :
   ```js
   if (f.famille === 'navires') return lien.par === 'eau' ? (ventContraire && p.camp === attaquant ? 5 : 7.5) : 0;
   …
   if (ruesPiegees.has(`${lien.de}>${lien.autre}`) || ruesPiegees.has(`${lien.autre}>${lien.de}`)) if (p.camp !== defenseur) kmh /= 2;
   ```
   où `ruesPiegees` = les cibles `rue` non servies de l'entrée `chausse-trapes`, et `ventContraire` = `joue(entree, tour, premier_tour)` de `outils/atouts-dossier.mjs`. À vérifier : le nom du champ qui porte le secteur de départ dans `lien`.
4. **Corbeaux interceptés** — après la lecture des feuilles : `ordreRetarde(registre, camp, ordresDuCamp, { tour })` de `outils/atouts-info.mjs`, et une ligne du dossier « cet ordre part au tour N+1 ». En attendant : `node outils/atouts-info.mjs corbeaux`.

### `outils/vues.mjs`

1. **Espions et Larys** : rien à modifier. `atouts-info.mjs tour` pose des retouches `voir: oui` valables le tour même dans `etat/vision.json`, que `vues.mjs` sait déjà lire. Il suffit de le lancer avant.
2. **Nuit sans lune** : rien à modifier non plus. `atouts-info.mjs tour --nuit` garde les portées d'un jour clair dans `vision.reglages_base` et écrit les portées du tour dans `vision.reglages`. Conséquence : après le branchement, un réglage de portée fait à la main se fait dans `reglages_base`.
3. **Brume sur la baie** : une ligne à changer (l. 134), parce que la brume ne touche que les navires :
   ```js
   else if (enVol(cible) && d <= R.visible_de_loin_m) vu = true;
   else if (familleDe[cible.type] === 'navires' && d <= (R.navires_visibles_m ?? R.visible_de_loin_m)) vu = true;
   ```
   et, trois lignes plus haut, ne pas voir un navire à `portee` ni en « voisin » quand `R.navires_visibles_m` est posé et que `d` le dépasse. `navires_visibles_m` est déjà écrit par `atouts-info.mjs`.
4. **Leurres** : rien à modifier. Ce sont des observations `mj: true`, que `vues.mjs` ne recalcule pas.

### `outils/resoudre.mjs`

**Réserve de vivres** — `atouts.mjs` pose `colere_epargnee: { <camp>: 2 }` sur chaque secteur dans les murs. Les six endroits qui font `s.colere = Math.min(6, s.colere + n)` (l. 40, 41, 199, 327, 362, 391) doivent passer par une fonction :
```js
function monterColere(s, n, contre) {
  const e = s.colere_epargnee?.[contre] || 0, pris = Math.min(e, n);
  if (pris) s.colere_epargnee[contre] = e - pris;
  s.colere = Math.min(6, s.colere + n - pris);
}
```
Sans ce changement l'atout ne joue que si l'arbitre le décompte à la main (le dossier le lui rappelle).

### `outils/chateau.mjs` et le plan du château — la question posée

Un lieu peut déjà être caché aux Verts : le test `!Array.isArray(l.connu_de) || l.connu_de.includes(camp)` est symétrique partout (serveur, `chateau.mjs`, `chemin-chateau.mjs`). `connu_de: ['noirs']` suffit, et c'est ce que fait la poterne oubliée. Deux libellés seulement sont à sens unique : le drapeau `cache_aux_noirs` donné à l'arbitre (serveur, vers l. 1496) et le texte « [caché aux Noirs] » de `chateau.mjs`. À rendre génériques (`cache_a: ['verts']`) pour que l'arbitre voie la poterne marquée sur son plan.

### `prompts/mj.md`

1. « Ce que tu lis, ce que tu écris » (l. 44) : ajouter `etat/atouts.json` (arbitre seul, tenu par `outils/atouts.mjs`) et `regles/atouts.md`.
2. « Déroulé d'un tour » (l. 155), avant le calcul des vues : `node outils/atouts-info.mjs tour [--nuit]`, lire sa sortie, éteindre ce qu'elle dit d'éteindre.
3. Une section « Les atouts » : le bloc « Atouts actifs » du dossier fait foi ; un atout qui joue devant l'adversaire se révèle par `reveler` AVANT d'écrire le compte rendu ; un usage dépensé se marque par `servir` ; jamais un tirage du champ `secret` dans un compte rendu ; un atout déjoué se joue comme un échec sans explication.
4. « Quand un joueur te pose une question » (l. 469) : les trois questions du transfuge (réponse juste, bornée à ce qu'un capitaine adverse savait la veille ; `servir <id>` à chaque question).

### `prompts/ia-adverse.md`

L'IA doit recevoir `vuePour(registre, son camp)` avec sa vue, et savoir qu'elle peut ordonner ses atouts à usage (défi, porte achetée, appel du capitaine, rappel de Vhagar, or des banquiers). Pour l'achat : lui donner le catalogue filtré sur son rôle et lui demander un fichier d'achats.

### `regles/livret.md`

1. Chapitre 3 (l. 30) : un renvoi « Les atouts : `regles/atouts.md` », et l'ordre de la mise en place du § 2 ci-dessus.
2. Chapitre 8 : la porte `muree` (16 points, ne s'ouvre plus).
3. Chapitre 12 : `colere_epargnee`, et « une tranche de colère = 2 points ».
4. Chapitre 13 : le plafond d'ordres peut changer par atout (état-major rodé, chef retenu).
5. Chapitre 16 : `etat/atouts.json` dans ce que l'arbitre tient.

## 4. Les atouts d'information : état

| Atout | État |
|---|---|
| Espions dans la place | Codé et essayé (`renseignements`, retouche de vision, tirage rejouable, extinction si le secteur brûle) |
| Larys à l'œuvre | Codé et essayé ; sur la copie il n'a rien livré, aucun pion noir n'étant dans les murs ni à 500 m |
| Nuit sans lune | Codé (`facteursVue`, `reglagesPour`) ; essayé sur un registre fabriqué. L'arbitre dit `--nuit` : le code ne connaît pas l'heure |
| Brume sur la baie | Codé côté facteur ; demande la ligne de `vues.mjs` ci-dessus. Le −2 des batteries reste à la main |
| État-major rodé | Codé et essayé (`limiteAvecAtouts`) ; demande le branchement du serveur |
| Chef retenu ailleurs | Plafond à 0 codé ; le retour du pion au tour 6 reste un geste de l'arbitre |
| Or des banquiers | Compteur codé (`orDesBanquiers`, `servir`) ; les jets restent à l'arbitre |
| Corbeaux interceptés | Tirage codé et essayé (`ordreRetarde`, commande `corbeaux`) ; « donné à la voix » reste au jugement de l'arbitre |
| Faux roster | Leurres posés dans la vue adverse à la mise en place ; `leurresEventes` signale ceux qu'une troupe approche à 250 m. La reconnaissance par un dragon de jour n'est pas codée |
| Plan volé | `planVole` et `feuillePourVoleur` codés ; l'affichage dans la table n'est PAS fait (§ 3, serveur point 5, et un panneau dans `table.js`) |
| Transfuge de marque | Les trois pions sont livrés à la mise en place (retouches) ; compteur de questions codé. Les réponses sont de l'arbitre |

« Éclaireurs avancés » n'est pas un atout du catalogue : c'est le rapport d'avant-bataille dans lequel le faux roster glisse ses leurres.

## 5. Ce qui n'est pas fait

- Aucun des branchements du § 3 : ce sont des modifications de fichiers qu'il m'était interdit de toucher.
- L'affichage du plan volé, et le panneau des atouts dans la vraie table.
- Le patch `monterColere` de `resoudre.mjs` (réserve de vivres).
- Les malus de tir de la brume, les tests de moral (solde impayée, mestre), le défi du champion, la porte achetée, l'appel du capitaine, les caches de feu grégeois : ce sont des règles que l'arbitre applique, rappelées par le dossier ; rien ne les calcule.
- L'essai a tourné sur une copie avec une armée verte INVENTÉE et un plan du château réduit à ce que les Noirs connaissent. Rien n'a été essayé contre la vraie composition verte, ni avec la composition v2 de la session « wargame-roster » (les identifiants de pions et de types v2 sont à confronter aux filtres de `choix` du catalogue).
- La page de démonstration n'a pas été essayée sur un écran étroit.

## 5 bis. Changement du 6 décembre : plafond fixe

Le plafond des atouts est de 30 points par camp (`regles_communes.plafond_points` dans `donnees/atouts.json`), et non plus un quart du budget. `outils/atouts.mjs` et le compteur de `page/selection-atouts.js` le lisent là. Les handicaps n'y comptent pas et ne le relèvent pas. Les achats d'exemple ont été ramenés à 29 points (Noirs) et 28 (Verts), et les vues de la démonstration refaites.

## 6. Interprétations à valider

1. **Les prix.** Ils viennent de la liste fournie ; aucun n'a été éprouvé en partie.
2. **Une tranche de colère = 2 points** (ville affamée, réserve de vivres).
3. **Les points d'un handicap** vont à l'armée et ne comptent pas dans le plafond et ne le relèvent pas. Le plafond est fixe : 30 points d'atouts par camp (`regles_communes.plafond_points` du catalogue), et non plus un quart du budget.
4. **Porte murée puis fêlée** : 16 puis moitié = 8. L'inverse (moitié de 10, puis murée à 16) donnerait 16.
5. **Le « second chef »** de Chef retenu ailleurs est le siège lieutenant (`echelles/ville.json`), à défaut le second siège du camp. Pour un camp à un seul siège (Otto aujourd'hui), l'atout n'absente personne et rend quand même ses 5 points : à interdire dans le catalogue ou à redéfinir. Le plafond à 0 de `limiteAvecAtouts` ne joue que pour un siège lieutenant.
6. **Les cibles tirées au sort** quand l'acheteur ne connaît pas les pions adverses (otage de maison, capitaine retourné, agent livré par Larys, poterne).
7. **Contre-espionnage** : 1d6 à la mise en place, 5 ou 6 déjoue une intelligence adverse tirée au sort, que son camp croit en place.
8. **Vhagar rappelé** : disponible à partir du tour 2d6 + 3, que ni l'un ni l'autre camp ne connaît.
9. **Espions et Larys** ne livrent ni les personnes ni les réseaux, et ne redonnent un pion déjà livré que faute d'autre.
10. **Nuit sans lune** divise par deux toutes les portées, y compris celle des dragons et la vue de loin, pour les deux camps.
