# Journal de l'arbitre

## Tour 01 — approche, 12 h (aube → treizième heure, jour 1), sans combat

- **Larys fouille sous le château (hors horloge)** : 12 h de fouille des caves de la tour de la Main et de l'Escalier du boyau, lieu voisin du passage de l'atout « Poterne oubliée » (noirs, cible rues-poterne). La fiche dit : découvert si le défenseur fouille le lieu voisin un tour entier → découvert, sans dé. `boyau` et `rues-poterne` passés à `connu_de: [noirs, verts]` dans donnees/donjon.json. Atout non révélé (les Noirs ignorent la découverte) ; il reste actif mais le passage se garde désormais comme une porte. Jurisprudence : une fouille ordonnée d'un tour entier, sur le lieu voisin, découvre le passage sans jet.
- **HORLOGE FAUSSE** : l'ordre à la voix de Voleur-de-Moutons (couvrir l'escadre en baie) n'avait pas été exécuté ; posé en baie, en vol au-dessus de l'escadre. Vol haut contourné par le sud, hors des scorpions (transit, pas d'action basse) ; vu de toute la ville → retouche « vague » pour les Verts. Corbeau d'Orwyle : `corbeau_parti_au_tour = 1` (règle ordinaire, indépendante de l'atout Vhagar rappelé). Personnes et trésor posés à Maegor ; enfants à Maegor jusqu'à la nuit (leur fuite tombe au tour suivant). Aucun dé jeté ce tour.

## Tour 02 — approche, accalmie annoncée de 12 h, COUPÉE à 3 h (13e heure → 2e heure de la nuit)

- **Escalade de la Vieille Porte (suite « assaillir-rempart » de la bataille 2, hors catalogue)** : conditions de l'ordre remplies (nuit, détachement rejoint, rempart vide : aucun pion vert dans porte-vieille). Escalade sans opposition, pas de combat ; la porte est ouverte de l'intérieur (`portes["La Vieille Porte"].etat = ouverte`, `tenu_par` noirs). Jurisprudence : un rempart sans défenseur s'escalade à l'échelle sans jet, et la porte voisine s'ouvre de l'intérieur dans l'heure.
- **Cloches d'alarme (vert)** : je tiens une escalade de nuit, même sans opposition, pour « le premier assaut donné de nuit contre un rempart » → alarme au château (`alarme_au_chateau`), atout révélé et servi.
- **Tour coupé** (« un tour long s'arrête au premier contact ») : l'escalade a lieu à la 1re heure de nuit ; `fin-de-tour --heures 3 --avec-combat`, phase → assaut, `accalmie_max_heures: 1`. Toutes les marches de l'horloge finissaient avant 2 h 33 : rien à défaire.
- Barricades : maçons (3) au carrefour du Dragon-Tombé, maçons (1) dans Les cours ; l'outil refuse un second travail au même pion dans le tour → seconde barricade et murage du boyau non faits.
- Larys : aucun autre passage ; barque prête. 2d6 = 7 (7+) : ses bateliers voient les barques noires → retouche « vague ». Enfants : l'ordre du tour 1 (« fuir à la tombée de la nuit ») est remplacé par la barque de Larys « qui partira sur mon ordre » → ils restent à Maegor.
- Vue des Verts : retouche « oui » sur la bataille 1 (vue de jour depuis le rempart de la porte du Roi, à 400 m).

## Tour 03 — assaut, 1 h (2e heure de la nuit), sans combat

- HORLOGE FAUSSE : Syrax (lu `marcher` → nera-amont) non déplacée ; posée à 1500,300, la reine en selle. Batterie de la porte de Fer posée sur sa tour (même secteur). Barricades : maçons (2) rue derrière la porte de la Gadoue ; maçons (1) **murent le boyau** à l'Escalier du boyau (`porte escalier-boyau muree`, su des Verts seuls). L'atout « Poterne oubliée » des Noirs est désormais sans issue : non éteint, ils l'apprendront en s'en servant (comme un atout déjoué).
- Initiative : capitaine de la milice de la porte des Dieux, 2d6 = 8 (7+) → patrouille vers la Vieille Porte, la trouve ouverte et tenue → retouche « vague » des Verts sur les coupe-jarrets. Enfants : pas prêts avant le tour 4 (préparatifs de fuite) → restent à Maegor. Rappel de Vhagar : impossible avant le tour 9, redonné.
- `vues.mjs` a échoué une fois (fichier vue-noirs verrouillé), relancé sans dommage.

## Tour 04 — assaut, 1 h (3e heure de la nuit), sans combat

- Fuite des enfants (prêts au tour 4, ordre « dès qu'il est prêt ») : jet fait PAR ERREUR en `--essai` (2d6 = 5, mod −1 enfant +1 Garde Royale) ; je le tiens pour le vrai jet, sans relancer : « arrêtés en chemin », écrit à la main (`statut`, `dernier_test_fuite: 4`). Prochain test possible au tour 6. Gadoue : le capitaine laisse passer l'escorte sur la lettre du tour 2.
- Septons (livret ch. 7, prêche) : JURISPRUDENCE — un seul effet de prêche par quartier et par tour, quel que soit le nombre de troupes de septons. 1d3 = 3 → la colère de la Vieille Porte passe de 1 à 4 contre les Verts (troubles). La proclamation des capitaines est refusée par l'horloge (déjà faite aujourd'hui).
- Patrouille des seaux à la Vieille Porte : 2d6 = 9 (8+) → elle voit les coupe-jarrets, n'engage pas et rentre ; sa marche est retirée. Les coupe-jarrets la voient aussi. Barricades : maçons (1) devant la Seconde porte (le boyau étant muré), piquiers (2) dans la rue derrière la porte de Fer.

## Tour 05 — assaut, 1 h (4e heure de la nuit), sans combat

- Enfants : prochain test de fuite au tour 6 (un test tous les deux tours) → l'escorte (Garde Royale 2), que l'horloge avait menée seule à la porte de la Gadoue, est ramenée à Maegor. Barricades déjà faites (piquiers 2, maçons 1) : non refaites. La batterie mobile est à 352 m du trébuchet : hors de portée, elle ne tire pas.
- Dés : chuchoteurs de Larys 2d6 = 10 (8+) → les Verts savent que l'entrée s'est faite par échelles à la Vieille Porte. Prêches : septons (1) 1d3 = 1 → Vieille Porte à 5 contre les Verts ; septons (2) 1d3 = 3 → quartiers du nord à 3 contre les Verts (`tenu_par` noirs, aucun Vert dans ce quartier).
- HORLOGE FAUSSE : Syrax avait été recalée au centre de nera-amont ; je l'ai reposée aux baraques du gué, près de la bataille 1. Retouche « non » pour les Verts sur les coupe-jarrets (1), partis sans être vus vers les quartiers du nord.

## Tour 06 — assaut, 1 h (5e heure de la nuit), avec combat

- HORLOGE FAUSSE : l'assaut au bélier de la bataille 1 (ordre « immédiatement ») n'avait pas été joué ; je l'ai résolu à la main. Tir de nuit : `--mod -2` (livret ch. 6, « fumée, nuit −2 »). Les servants du bélier sous le rempart : +2 et nuit −2, d'où `--mod 0`. Résultats : archers sans effet ; batterie mobile −9 sur les hommes d'armes (1) ; bélier 1d6 = 1, la porte du Roi passe à 4. Jurisprudence : un seul bélier frappe une porte par heure, le second relève.
- HORLOGE FAUSSE : l'ordre de bataille 2 avait emmené les coupe-jarrets (2) et les septons (1) aux quartiers du nord, contre les rôles écrits (« CJ-2 ne bouge pas », « Septons (1) prêchent aux Tavernes-Basses ») ; je les ai remis. Les septons (1) se replient devant les seaux. Le contre-attaque de la réserve verte arrive à la 55e minute : le contact est pour le tour 7.
- Jurisprudence : à colère 5, le quartier est en émeute et n'écoute plus les septons (livret ch. 7). La Vieille Porte reste à 5 ; quartiers du nord : 1d3 = 2 → 4.
- Fuite des enfants : 2d6 = 9 → sortis de la ville. Larys : 2d6 = 9, −1 → 8, réussi. Vhagar posé à la Fosse (corbeau du tour 1). Les habitants de la Vieille Porte renseignent les Noirs → retouche « oui » sur la réserve.

## Tour 07 — arrêt de l'horloge, minute 0 : contre-attaque verte à la Vieille Porte

- Les coupe-jarrets (2) et les septons (1) ont l'ordre de se replier dès la minute 0. Ils ont environ 95 m à faire jusqu'à la porte. La réserve verte en a 160, de nuit, et marche à demi-vitesse dans un quartier en troubles contre elle. Pas de contact : ils sortent sans combat, sans dé. La réserve reprend la porte vide et la referme (`etat: fermee`, 10 points), et le quartier est tenu par les Verts.
- HORLOGE FAUSSE (encore) : l'assaut au bélier de la porte du Roi (« Assaillir une porte ») n'avait pas été joué ; je l'ai résolu à la main. Archers (1) : 3 % sur le Guet (2), qui tombe à 291. Archers (2) sans effet. Le Guet (2) : −5 sur les hommes d'armes (1), qui tombent à 386 ; batterie mobile et milice sans effet. Bélier 1d6 = 3 → la porte du Roi n'a plus qu'1 point. Jurisprudence : un tir d'appui réussi sur l'une des troupes du rempart ne le « supprime » pas pour le bélier ; il faut une suppression par dragon, ou que la garnison du rempart soit ébranlée ou en déroute.
- Le trébuchet est monté (troisième heure) ; l'horloge ne l'a pas compté, car son ordre de bataille du tour était « Assaillir une porte ». Ordre de Vhagar non parti (pas de cavalier libre, dossier). Rumeurs de Larys : 2d6 = 6 (8+), sans effet. Prêche aux quartiers du nord : 1d3 = 3, plafonné à 5. Les seaux barricadent la Vieille Porte. Barricades déjà dressées (Dragon-Tombé, Gadoue, Seconde porte, porte de Fer) : pas refaites.

## Tour 08 — assaut, 1 h (7e heure de la nuit), avec combat

- HORLOGE FAUSSE : Vhagar « brûler un point » sur les hommes d'armes (2) n'avait mis que le feu au secteur. J'applique la table (troupe à découvert, feu 5 × 4 % = 20 %) à la main : −80, dont 40 morts. Moral `--mod -3` (−feu ÷ 2, arrondi). Déroute ; contagion : 4 ébranlés, les hommes d'armes (1) tiennent. Pas de nouveau tir de scorpions ni d'endurance en plus : le passage a déjà été joué par l'horloge.
- Syrax suit la condition permanente de la reine (pas de duel, repli sur Caraxès).
- Bélier : 1d6 = 1 → la porte du Roi est enfoncée (porte fêlée révélée). Tirs du rempart sur les hommes d'armes (1) : −33 au total ; moral tenu.
- Feu des baraques : je ramène l'horloge à 1 (table « hors les murs »), puis le jet de fin de tour le remonte à 2. JURISPRUDENCE : hors les murs, une troupe en terrain ouvert dans un secteur qui brûle s'écarte des bâtiments sans perte (pas de « sort ou perd 10 % »), sauf si elle est elle-même dans les bâtiments.
- Les coupe-jarrets (2) passent un mur vide à l'ouest de la Vieille Porte, de nuit, sans être vus (troupe discrète). Les Verts ont distribué du grain à la Vieille Porte (horloge).

## Tour 09 — arrêt de l'horloge, minute 0 : Syrax « couvrir une colonne »

- Le livret n'a pas de table pour « couvrir une colonne » (action lourde, ch. 9). JURISPRUDENCE : le dragon tient l'air au-dessus de la troupe à hauteur moyenne. Il coûte 1 d'endurance et ce n'est pas une action basse : il essuie les scorpions seulement s'il passe à moins de 350 m d'une batterie. Il retire aux troupes couvertes le malus « dragon ennemi à vue, aucun dragon ami », et un dragon ennemi qui viendrait sur elles doit d'abord passer par lui (duel). Point tenu : environ 300 m au sud-ouest de la porte du Roi (1690,440), à 354 m de la batterie mobile et 380 m de la batterie (2) → pas de tir. Endurance de Syrax : 3 → 2.
- Caraxès, même ordre, même règle : il couvre la bataille 1 à 1650,400, à plus de 350 m de toute batterie, donc pas de tir. Endurance 4 → 3.
- Arrêt de l'horloge, minute 0 : la contre-attaque verte à la Vieille Porte. Les hommes d'armes fouillent à l'est des Tavernes-Basses ; les coupe-jarrets (2) et les septons (1) descendent du mur vide à l'ouest et filent par les ruelles. Contact sur 10+ (2d6), puisqu'il fait nuit, que la troupe est discrète et que les habitants sont hostiles aux Verts : jet de 5, pas de contact. Les coupe-jarrets (2) et les septons (1) gagnent les quartiers du nord. Les hommes d'armes verts, la fouille vaine, partent pour la fourche du Pain selon leur condition.
- HORLOGE FAUSSE : Vhagar a « brûlé » les baraques à la minute 25, alors que son ordre portait « si un dragon ennemi est en l'air près de la cible, renoncer » et que Syrax et Caraxès couvraient le trébuchet. Je juge qu'il a renoncé : pas de feu de plus, endurance rendue (2 → 3), retour à la Fosse.
- Ralliement : la reine tient l'air au-dessus de la bataille tout le tour, ce que je compte comme « chef nommé présent » (`moral --chef`). Archers (1) : tenu, remis en ordre. Hommes d'armes (2) : de la déroute à l'ébranlement. Archers (2) et levées (1) et (2) : toujours ébranlés. Les hommes d'armes (3) sont posés à 150 m de la porte (ordre de bataille non joué par l'horloge). Le combat à la porte du Roi a été joué par l'horloge (2 manches, 9 et 10 de pertes ; crans 0/3). Feu des baraques : jurisprudence du tour 8, pas de perte en terrain ouvert. Le grain des seaux a été refusé par l'horloge (quartier disputé à ce moment) : `peuple.mjs` exige une approbation, je ne l'ai pas repassé.

## Tour 10 — assaut, 1 h (9e heure de la nuit), avec combat

- HORLOGE FAUSSE : Syrax et Caraxès « brûler un point » sur la porte du Roi : l'horloge n'a mis que le feu (niveau 3) et la colère, sans toucher les troupes. Selon la table (troupe dans les rues ou sur un rempart, feu × 2 %), j'applique : Syrax (feu 3) sur le Guet (2), −6 % ; Caraxès (feu 4) sur la milice (1), −8 %. Prix du feu dans les murs : niveau 1, puis +1 → **feu 2** (corrigé depuis 3). L'incendie fait sortir ou perdre 10 % : le Guet reste sous la voûte et perd 10 % (285 → 241 en tout), puis moral à −1 → DÉROUTE ; la milice ébranlée (abri du rempart +1) sort vers la rue de l'Acier ; les maçons (2) sortent ; les batteries restent sur leurs tours, −10 % de servants. Les septons (3), que l'horloge avait fait entrer en ville, ressortent.
- Le combat de la minute 27 (horloge : 12 et 9 de pertes) est gardé ; la déroute du Guet est comptée après lui.
- Syrax et Caraxès se posent près de la bataille 1 (Syrax à bout d'endurance). Vhagar se pose dans la grande cour du Donjon Rouge (ordre arrivé par cavalier) ; les espions des Noirs le voient.
- À FAIRE AU TOUR 11 : `fin-de-tour` annonce des émeutes à la porte du Roi (colère 6 contre les Noirs : la foule attaque la troupe noire la plus proche, les hommes d'armes (1) sous la voûte) et aux baraques du gué (colère 6 contre les Verts). Baraques : feu 3, jurisprudence du tour 8 (pas de perte en terrain ouvert).

## Tour 11 — assaut, 1 h (10e heure de la nuit → aube du jour 2)

- HORLOGE FAUSSE : la réserve (hommes d'armes), les maçons (2) et les septons (3) avaient été menés dans la porte du Roi, qui brûle au niveau 2, quartier infranchissable. Je les ai ramenés à la lisière : rue de l'Acier pour les Verts, baraques du gué pour les septons.
- Le trébuchet tire sur la batterie (2) (ordre de bataille, non joué par l'horloge) : 449 m, −2 pour la nuit et la fumée, 2d6 = 2, manqué. La batterie (2) tire sur la voûte : sans effet.
- JURISPRUDENCE : une émeute ne se lève pas dans un quartier qui brûle au niveau 2 ou plus ; les habitants fuient le feu ou le combattent. Les émeutes de la porte du Roi et des baraques sont donc remises jusqu'à ce que le feu y retombe. Orwyle envoie un corbeau vers l'ost : il n'a pas d'effet mécanique, l'ost est déjà en marche.

## Tour 12 — accalmie de 6 h (aube → 7e heure du jour 2), sans combat

- HORLOGE FAUSSE : les septons (3) étaient entrés dans la porte du Roi en feu (niveau 2). Ils sont ramenés sous la voûte, côté baraques. La bataille 1 combat le feu depuis la voûte, avec une chaîne de seaux depuis la Néra : `--feu-combattu porte-roi:noirs`, feu 2 → 1, une faveur. L'outil n'a jeté le feu qu'une fois pour six heures ; je garde son résultat. Proclamation des coupe-jarrets (1) aux quartiers du nord : colère 6 contre les Verts. Les septons ne comptent pas, car le quartier est en émeute.
- Un jet de 2d6, lancé sans question fixée (« test de ralliement : test unique »), a donné 10. Il est NUL et n'est appliqué à rien. Ralliement du Guet (2) par le capitaine de la réserve (moral 3, +1 pour le chef, réussi sur 4 ou moins) : 2d6 = 2, rallié. Le feu gagne-t-il la batterie (2) (sur 7+) : 2d6 = 5, non, elle reste. JURISPRUDENCE : l'état « ébranlé » tombe après un tour entier de repos, hors de vue de l'ennemi (Noirs HdA-2, archers-2, levées 1-2 ; milice (1) verte). Pour la déroute, il faut un ralliement.
- Verts : barricade au carrefour des Trempes (maçons (2)) ; les piquiers (1), le Guet (2) et les maçons (2) sont rattachés à la réserve ; le chef de la garde de la Gadoue passe aux arbalétriers (2). Le boyau et la Seconde porte étaient déjà murés ou barricadés. JURISPRUDENCE : l'émeute ne se lève qu'à l'aube (ch. 12) ; celles des quartiers du nord et des baraques que l'outil annonce à la septième heure sont remises à l'aube du jour 3, si la colère est toujours à 6.

## Tour 13 — 3 h (7e → 10e heure du jour 2), un tir

- HORLOGE FAUSSE : l'horloge a joué l'ordre du capitaine de la bataille 1 (« éteindre le feu ») au lieu de celui que la reine a donné à la voix (« avancer, prendre la batterie »), qui prime. Je joue l'ordre de la reine. Vers 0 h 40, la batterie (2) tire une fois sur les hommes d'armes (3) (colonne, fumée) : sans effet. Puis, selon sa condition, elle abandonne ses engins hors d'usage et se replie aux Trempes. Les Noirs tiennent le quartier de la porte du Roi (`tenu_par` mis à jour). Ce contact aurait dû arrêter l'accalmie : `accalmie_max_heures: 1`.
- Le cavalier de la reine vers la bataille 2 traverse la rue d'Acier tenue par les Verts : il passe sur 8+, 2d6 = 11, il passe. Son ordre ne joue qu'à la tombée de la nuit. Lord Larys fouille trois heures : il trouve le boyau déjà muré, rien d'autre (la poterne oubliée n'est autre que le boyau, déjà connu et muré). La milice (1) est rattachée à la réserve. Les seaux s'arrêtent derrière la ligne : ils ne travaillent pas au contact de l'ennemi.
- Émeutes annoncées par l'outil : remises à l'aube (jurisprudence du tour 12). Baraques : pas de perte en terrain ouvert (jurisprudence du tour 8).
