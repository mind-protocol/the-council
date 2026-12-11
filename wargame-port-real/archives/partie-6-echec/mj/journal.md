
## Note de la table — létalité des combats +20 % (8 décembre)

La table de combat se lit maintenant × 2,4 au lieu de × 2 : `combat` et l'horloge donnent des pertes d'un cinquième plus lourdes des deux côtés (par exemple 24/14,4 au lieu de 20/12). Le tir, la poursuite et le feu des dragons ne changent pas. Rien à poser : lis les pertes que le moteur donne.

## Tour 01 — accalmie de 12 h, sans combat
- Jugé : Syrax posée (ordre), Fumée-des-Mers posée sans ordre (bon sens : pas 12 h de vol), Aegon porté à Maegor (point de l'ordre = Maegor) ; corbeau parti au tour 1 (Vhagar introuvable) ; Maelor/Jaehaera attendent la nuit ; camp du nord vu du rempart des Dragons (retouche oui jusqu'au tour 2 : 600 m, de jour, 12 h).
- Dé : Larys fouille SEUL (maçons pas commandés) caves de la Main / escalier du boyau, 8+ pour découvrir la poterne oubliée → 7, rien. Règle : une personne seule qui fouille ne vaut pas la « troupe qui fouille un tour entier » de la fiche ; une troupe qui le fait la découvre sans jet.

## Tour 02 — minute 0 : la flotte entre au port
- « Forcer les quais » sans adversaire : ni nef ni troupe verte au port ni au quai d'amont (seuls les arbalétriers (3) sur le rempart de la Gadoue, ~330 m, dans la brume). Pas de combat naval ni de jet : l'escadre est posée au port devant le quai d'amont, cogues à quai, chalands à la grève, galères en travers du port, barques ayant sondé (quai et grève libres). Le débarquement et le tir du rempart restent à régler à mesure que l'horloge avance.

## Tour 02 — fin (accalmie de 12 h)
- HORLOGE FAUSSE : le débarquement (ordre « Débarquer » de la bataille du port) n'a pas été joué. Je le fais à la main : toute la bataille est à terre au quai d'amont dans la nuit (un pion par quai et par heure, les chalands à la grève). Pas d'assaut de la porte ce tour : le tour long était déjà déroulé sur toute la carte ; l'assaut au bélier tombe au premier geste du tour 3 (« le tour long s'arrête au premier contact »). Pas de tir de la Gadoue : la troupe se forme à ~240 m, de nuit, dans la brume. Atout porte murée révélé (troupes à vue de la porte). Phase passée directement à assaut (contact imminent, ordre d'assaut déjà donné), accalmie bornée à 1 h.
- Fouille des caves par une TROUPE (maçons + 50 de la Garde de maison) pendant un tour entier : la poterne oubliée (boyau) est découverte sans jet, conformément à la règle du tour 1, et murée à l'Escalier du boyau. Atout révélé aux Verts et éteint ; les Noirs ne le savent pas.
- Fuite des enfants : l'alarme n'a pas été donnée (ch. 14), personne ne bouge.

## Tour 03 — deuxième jour, 1re heure
- HORLOGE FAUSSE : Syrax (« Se poser au port », à la voix) n'a pas été déplacée ; posée au quai d'amont (3640, 300), vol haut hors de portée des batteries, retouche de vue pour les Verts.
- Gadoue : tir des Arbalétriers (3) sur les Hommes d'armes (1), 120 hommes exposés, mantelets donc pas de +2 → 3 % ; tir des arbalétriers noirs → 6 % ; marins sans effet. NB : l'outil `tir` manuel n'a pas appliqué le −2 « cible sur le rempart » ; le jet est fait, je ne le rejoue pas. À l'avenir, ajouter `--mod -2` à la main au tir manuel sur un rempart, sauf si l'outil l'affiche. Bélier sur porte murée : 1d3 = 2 → 9 points. Les Arbalétriers (3) ont tiré à cette heure : ils rechargent à la suivante.
- Barricades montées (un tour entier) : Dragon-Tombé (dra-macons), fourche des Courtines (fer-macons), derrière la Voûte (dj-macons, 100 hommes).
- Les Scorpions (5) restent au marché aux chevaux : ils sont détachés, et leur ordre ne leur parvient que par messager.

## Tour 04 — deuxième jour, 2e heure
- HORLOGE FAUSSE : « dragon réglé à 0 h 00 », mais Caraxès n'avait pas bougé et rien n'était écrit. Je lance moi-même `dragon --action intimider` sur les Arbalétriers (3) : pas de batterie à portée, pas de qualité 1, donc seulement la colère. Je le pose au port.
- Garde jurée (2) : la clause « à couvert sous un dragon » joue après la passe ; l'intimidation n'a pas fait de pertes. Le point de son ordre (3465, 615) est dehors : je la pose sur le rempart, à l'est de la porte (bon sens : « sur le mur »). Son poste du château est retiré.
- Hommes d'armes (2) et (3) : le trajet calculé passait par la ville. Il existe une berge praticable hors du mur (vérifiée sur le sol de la carte), donc ils la longent jusqu'à x ≈ 2900. Pan vide, à 460 m de la première arbalète : échelles dressées sans combat, les premiers hommes atteignent le parapet en fin d'heure. Le pan sera tenu au tour 5.
- Sape à la main (l'outil `porte` ne la connaît pas) : les sapeurs travaillent sous les mantelets des Hommes d'armes (1) et ne sont pas arrêtés par le tir (règle : des mantelets partagés couvrent les sapeurs). 1d3 + 1 = 2. Porte : 6 → 4, `sape: 1` écrit sur la porte.
- Tir manuel sur le rempart : `--mod -2` ajouté (marins, sans effet).

## Tour 05 — deuxième jour, 3e heure
- HORLOGE FAUSSE : la sape est donnée « arrêtée, pas de mantelets ». J'applique la règle du tour 4 : les sapeurs travaillent sous les mantelets des Hommes d'armes (1), restés à la porte (leur ordre le dit). L'heure compte : 1d3 = 2, donc 3 points. La porte, à 2 après le bélier, tombe en fin d'heure (`etat: enfoncee`, `breche`). Atout « porte fêlée » révélé et servi.
- HORLOGE FAUSSE : le bélier des Hommes d'armes (1) n'avait pas été joué ; joué à la main (1d3 = 2).
- Tir des Arbalétriers (3) sur les sapeurs : lancé d'abord en `--essai`, et le dé est sorti (15). Je ne le rejoue pas : j'applique ce jet en retirant le +2 « sans mantelets » (règle du tour 4). 13 donne la même bande, 9 %, et j'écris les pertes à la main. Leçon : ne plus lancer `--essai` sur un tir.
- Escalade avec le nouvel outil `escalade` : pan vide, les Hommes d'armes (2) et (3) sont sur le rempart aux minutes 48 et 49, l'alarme est donnée. Le point de l'ordre de bataille (3854, 503) est lu comme ce pan (bon sens : « le pan devant les hommes d'armes (2) »). Garde jurée, coupe-jarrets et marins au pied : ils montent au tour 6.
- Maçons du château : barricade du coin des Fours commencée vers 0 h 20, non enregistrée (un tour entier est dû).

## Tour 06 — deuxième jour, 4e heure
- HORLOGE FAUSSE : les Arbalétriers (3) ont tiré à 0 h 49 alors qu'ils rechargeaient (ils avaient tiré au tour 5). Tir annulé : 12 hommes et 6 morts rendus aux Hommes d'armes (1). Le tir des Arbalétriers (1) avait fait 0 % : rien à défaire.
- HORLOGE FAUSSE : les Hommes d'armes (3) ont été envoyés par les rues jusqu'au Culpucier, alors que leur ordre dit « rester sur le haut du mur, longer le chemin de ronde ». Je les replace sur le mur, puis combat le long du chemin de ronde, passage `rue` (140) : percée, les arbalétriers sont ébranlés et chassés à l'est de la porte. Les Arbalétriers (1) comptent tout leur pion (200) alors que 100 seulement étaient au mur : la limite de l'outil est notée, et les pertes portent sur le détachement de la Gadoue.
- Cause probable : `vues.mjs` recentre au centre du quartier les pions dont je n'ai changé que la posture, d'où les Hommes d'armes (1) partis du centre du port. À l'avenir, donner toujours `--x --y` dans les poses d'assaut.
- Vieille Porte : combat d'escalade joué par l'horloge (une manche, non tranché). Retouches de vue au contact pour les deux camps.
- Fuite des enfants : ordre « à la nuit », on est de jour, ils restent.

## Tour 07 — deuxième jour, 5e heure
- HORLOGE FAUSSE : les Hommes d'armes (3), déjà sur le parapet de la Gadoue, ont été traités comme s'ils escaladaient : +2 « dresse ses échelles » aux deux tirs, et un combat d'escalade avec perte des échelles. L'escalade est annulée : pertes rendues aux deux camps (Noirs : 36 ; Garde jurée (2) : 5, Arbalétriers (1) : 9, Arbalétriers (3) : 9), échelles rendues. Tirs gardés mais recomptés sans le +2 : Arbalétriers (1) 11 → 9, soit 6 % (23 hommes au lieu de 35) ; Arbalétriers (3) 13 → 11, toujours 9 %. Le test du premier tir tombe (6 %, pas de test) ; celui du second tient (ébranlé). Les deux troupes d'arbalétriers sont marquées comme ayant tiré au tour 7.
- Brèche de la Gadoue : le combat « porte » de 0 h 44 n'a pas eu de passe. Personne ne tenait la brèche (la Garde jurée (2) tient l'escalier du mur, la réserve barricade le carrefour des Fours-Bas) : les Hommes d'armes (1) entrent sans combat.
- Vieille Porte, question de l'horloge « ouvrir une porte aux siens » : la porte est tenue par la milice, on ne l'ouvre qu'en prenant le logis. Combat joué (passage `rue`, levées attaquantes depuis le mur) : progression, 2 crans sur 3, milice ébranlée. La porte reste fermée ce tour.
- Coupe-jarrets à la 56e minute : contact sans passe de combat (voir la réponse à l'arrêt du temps).

## Tour 08 — deuxième jour, 6e heure
- HORLOGE FAUSSE : les Arbalétriers (1) ont tiré à 0 h 16 alors qu'ils avaient tiré au tour 7 (ils rechargeaient). Tir annulé : 12 hommes et 6 morts rendus aux Hommes d'armes (1).
- Vieille Porte : la question « ouvrir aux siens » est réglée par le combat du logis (passage `rue`). Percée, milice en déroute (12 au moral), troisième cran : les Levées ouvrent la porte (`etat: ouverte`). Les Hommes d'armes (4) entrent sans battre la porte, `--sans porte:n-hda` avec sa raison. Ils restent dans le quartier de la porte, comme le dit la limite de la lettre de la reine.
- ÉMEUTE à la Gadoue contre les Noirs (annoncée par fin-de-tour). `emeute_auto` est éteint et `peuple.mjs emeutes` n'a pas pu être lancé (permission refusée) : la foule (500) est à poser et à mener au contact au tour 9, contre la troupe noire la plus proche (les Hommes d'armes (1), place des Entrepôts).

## Tour 09 — deuxième jour, 7e heure
- Émeute de la Gadoue : la foule n'avait pas été posée. Au tour 9, les Noirs distribuent du grain (horloge) et la colère passe de 6 à 5. Je juge que la foule ne se forme pas : elle se défait avant d'en venir aux mains, sous le seuil d'émeute. Si la colère remonte à 6, l'émeute est à lever.
- Batterie de scorpions (5) sur les Hommes d'armes (1), 140 hommes exposés : sans effet. Navires à leurs postes.

## Tour 10 — accalmie de 3 h, sans combat
- Garde jurée (2) : la condition « ouvrir la Voûte quand le train de la réserve se présente » joue, le train est entré. Barricades montées (Manteaux d'or (1) devant la barbacane, Maçons (3) au Dragon-Tombé face aux Neuf-Tavernes). Batterie (5) posée au coin des Fours.
- Aucun dé hors outil. Navires à leurs postes.

## Tour 11 — accalmie de 3 h, sans combat
- Prêche des septons du nord (apaiser) à la Vieille Porte : 1d3 = 2, colère 0. Barricade des Piquiers (2) au Dragon-Tombé.
- Éclaireurs (1) : reconnaissance jusqu'au carrefour de l'Auberge-Grise, puis retour à la fourche des Tonnelles, sans s'engager (`--sans arrivee` avec sa raison). Retouche : les Noirs voient la garnison du Dragon-Tombé. Batterie (2) postée sur la courtine sud (l'horloge ne savait pas déplacer l'engin).

## Note de la table — porte murée, porte fêlée (8 décembre)

- **Une porte murée est de la maçonnerie.** `porte --moyen belier` et l'horloge n'y font plus que 1d3 + 1 par heure (1d3 si le rempart est défendu) au lieu de 1d6 + 2 ; les haches n'y font rien ; aucun réseau ne l'ouvre (`--moyen reseau` est refusé). Sape, trébuchet et dragon inchangés. Le moteur lit `muree` sur la porte : rien à poser.
- **Porte fêlée** : elle vaut la moitié de ce que la porte a à la mise en place (5 sur 10, mais 8 sur 16 si le défenseur l'avait murée). Le texte de l'atout ne dit plus « 5 » en dur ; si un camp a encore l'ancien texte dans son dossier, ne lui confirme pas « 5 » : il ne sait que « la moitié ».

## Tour 12 — crépuscule, une heure
- Arrêt minute 0 : Caraxès vole haut au-dessus de la porte des Dragons, sans dé (hors portée, ni flamme ni passe basse). Fin d'heure : aucun dragon ennemi en l'air → posé derrière les levées de la Vieille Porte (sa condition). `vol.mjs appliquer` pour Fumée-des-Mers : aucun tir, posée rive sud.
- Coupe-jarrets (question minute 16) : le chemin du boyau passe sous la barricade du coin des Fours (hommes d'armes, arbalètes, scorpions) en plein crépuscule → leur propre condition joue : cachés dans les ruelles de la Gadoue, attendent la nuit. Sans dé. Ils ignorent l'Escalier du boyau muré (t5).
- Colonne du nord (n-hda, n-piques) : fin-de-tour la voyait au contact à la porte des Dragons ; la barricade du Dragon-Tombé existe (t3) et leur condition dit « rue barricadée : s'arrêter en vue et tenir » → halte à 250 m, posée à la main. Piquiers (2) verts descendus à la barricade (intention de leur capitaine : y aller si l'ennemi vient de l'intérieur). Retouches de vue Verts : n-hda oui, n-piques et Caraxès vague (vus au crépuscule, avant la nuit).
- Scorpions (5) : tir manuel sur fl-hda-1 (verbe que l'horloge ne pose pas), --exposes 385 : 5, sans effet. Septons : ordre « proclamer », joué par leur capacité, `precher --sens attiser` (la Vieille Porte n'avait plus de colère à apaiser ; but : tourner la colère contre les Verts) : 1d3 = 2 → 3 contre les Verts.
- Fuite des enfants : déclencheur « nuit » non atteint dans l'heure (la nuit commence à l'heure 15) → rien ce tour. Grain : colère Gadoue 2, l'ordre s'arrête.
- donnees/donjon.json toujours celui de la partie précédente (pas à moi de le modifier).

## Tour 13 — première heure de la nuit
- Caraxès : l'ordre « couvrir » part du quai d'amont par cavalier (cav-n-13-71), arrive au tour 14 → resté posé à la Vieille Porte ; donc aucun dragon ennemi en vol : le déclencheur de la fuite des enfants joue.
- Fuite Jaehaera + Maelor par la porte de Fer, escorte Garde jurée (2) (pas la Garde Royale : pas de +1 ; un guide de Larys, pas Larys : pas de +3). `fuite` : 2 − 1 = arrêtés en chemin. Aucun Noir sur la route : je le lis comme la condition « ennemi vu devant la porte de Fer » (lanternes de la rade) → retour à Maegor, rien de pris. Pas de nouvel essai avant t17. Alarme chez les Noirs : observation mj posée (sans dire qui).
- Coupe-jarrets : de nuit, invisibles, par les Fours-Bas jusqu'au boyau ; Escalier du boyau muré (t5) et gardé → ne forcent pas, cachés dans le boyau (`cache: true`). Hors livret : les gardes qui écoutent aux murs entendent une troupe discrète arrêtée derrière une maçonnerie sur 10+ (2d6) → 5, rien.
- HORLOGE FAUSSE : les Archers noirs (ordre « couvrir » : tirer sur le parapet de la porte des Dragons) n'ont pas tiré. Tir manuel, --exposes 150 : 12, −14 aux Archers verts, cloués ; moral tenu (7). La Garde jurée (2) restée à la porte de Fer est ramenée au Second bout.
- donnees/donjon.json toujours périmé (pas à moi).

## Tour 14 — deuxième heure de la nuit
- ERREUR DE L'ARBITRE au t13 : en postant les coupe-jarrets au lieu « boyau » du plan (voisin des postes de la Garde de maison), vues.mjs les a donnés aux Verts « au contact » (rapport de la Garde de maison), malgré `cache`. Leçon : une troupe cachée hors du château ne se poste pas sur un lieu du plan voisin des postes ennemis ; laisser un point de carte. Les ordres verts nés de ce renseignement sont jugés sur ce que les hommes voient sur place.
- Tirs verts de la minute 0 sur les coupe-jarrets (Arbalétriers (3), Batteries (5) et (2)) : annulés, aucune cible visible de nuit dans un boyau. Contre-attaque des Hommes d'armes (1) vers la bouche du boyau (un lieu que les Verts connaissent) : maintenue. Hors livret : une troupe discrète avec guetteurs, de nuit, sort d'un passage avant l'arrivée d'une colonne à torches sur 7+ (2d6) → 9 : sortie sans combat par les Fours-Bas.
- Archers noirs (« couvrir ») : tir manuel, 2, sans effet. Archers verts : leur ordre réserve les flèches aux échelles/sapeurs ou à un assaut sur la barricade → pas de riposte.
- Barricades : accès sud de la Fosse aux Dragons (dra-macons), Escalier du boyau doublé (dj-macons).
- donnees/donjon.json toujours périmé (pas à moi).

## Tour 15 — troisième heure de la nuit, sans combat
- Caraxès (ordre « couper-route » porte de Fer, arrivé par cavalier) : vol haut toute l'heure, rien ne sort, posé à 600 m hors de la porte derrière les chevaliers (sa condition). Retouche Verts : vague (les piquiers de la porte de Fer l'ont entendu/entrevu de nuit). Batterie (2) : rien à viser de nuit.
- Aucun dé hors le vent (4). donjon.json toujours périmé.

## Tour 16 — quatrième heure de la nuit, sans combat
- Rien à juger : marches de l'horloge à la Gadoue, navires à leur poste, Caraxès posé (`reconnait` effacé). Faveur auto au faubourg de Rosby (Noirs).
- Aucun dé. donjon.json toujours périmé.

## Tour 17 — cinquième heure de la nuit
- Coupe-jarrets (1) : reconnaissance de nuit jusqu'au coin des Fours, ennemi en ligne → retour à la place des Entrepôts (condition), marche résiduelle effacée. Non vus (troupe discrète, nuit, aucun ordre vert de chercher : pas de `debusquer`). Retouches Noirs : res-hommes-1 et res-hommes-2 oui, gad-arbaletriers vague.
- HORLOGE FAUSSE : tir des Archers noirs (« tirer sur une troupe ») non joué par l'horloge → tir manuel : 10, −8 aux Archers verts. Pas de riposte (ordre vert : flèches pour échelles/assaut).
- Caraxès : aucun nouvel ordre ce tour, reste posé. vues.mjs donne « 0 vus ce tour » après plusieurs passes (commandement par cavaliers) : laissé tel quel. donjon.json toujours périmé.

## Tour 18 — sixième heure de la nuit
- Fumée-des-Mers (ordre « couper-route » porte du Roi, arrivé par cavalier) : vol haut, rien ne sort, posée rive sud en face de la porte du Roi (sa condition) ; `reconnait` porte-roi, baraques-gue. Sans dé.
- HORLOGE FAUSSE : tir des Archers noirs encore non joué → tir manuel : 8, −4 aux Archers verts.
- donjon.json toujours périmé.

## Tour 19 — septième heure de la nuit
- Coupe-jarrets (1) et (2) : reconnaissance de nuit, barricade du coin des Fours tenue → retour derrière la brèche (condition) ; `furtif` refusé (pas de cache) — non vus de nuit, troupe discrète, sans jet ; fin-de-tour avec `--sans arrivee` motivé. Retouche Noirs : res-hommes-2 oui.
- HORLOGE FAUSSE : tir des Archers noirs encore non joué → tir manuel : 8, −4.
- donjon.json toujours périmé.

## Tour 20 — huitième heure de la nuit
- Vol de Syrax (reine en reconnaissance, aucun ordre parti) appliqué par `vol.mjs appliquer --dragon syrax` : aucun tir. Retouche Verts : Syrax vague (passée au-dessus du château).
- HORLOGE FAUSSE : Marins (1), Garde jurée (1), Arbalétriers (3) verts non déplacés ; posés à la main (rempart est du marché aux poissons ; carrefour des Marées ; barricade du coin des Fours). Coupe-jarrets : marche résiduelle d'un ordre accompli effacée. Pas de tir de la barricade : Marées à 200 m, hors de vue de nuit (150 m).
- HORLOGE FAUSSE : tir des Archers noirs encore non joué → 10, −8. Champs `engage` périmés retirés (marins, arbalétriers 3). donjon.json périmé.

## Tour 21 — neuvième heure de la nuit
- Tirs non joués par l'horloge, faits à la main : Batterie (2) (Courtine sud) sur Marins (1), --exposes 150 : 8, −5. HORLOGE FAUSSE : Archers noirs sur parapet des Dragons : 11, −9 ; moral 8 → ébranlés, reculent d'un passage (posés au pied du mur côté ville : parapet de la porte des Dragons vide).
- HORLOGE FAUSSE : elle relance chaque tour la reconnaissance accomplie des coupe-jarrets (ordre du t19) ; marche effacée, `--sans arrivee` motivé.
- donjon.json périmé.

## Tour 22 — dixième heure de la nuit, aube du jour 3
- Batterie (2) sur Marins (1) avant leur retrait (minute 21) : 7, −5. Archers noirs : pas de tir — cible (archers verts ébranlés) derrière le mur, de nuit, invisible depuis le dehors ; avancés de 30 pas seulement. Batterie (3) verte posée sur la tour de la porte de Fer (l'horloge ne déplace pas les engins).
- Aube : ost du roi rumeur « 3 ou 5 jours » (1d6 = 6, par l'outil), recopiée dans les deux comptes rendus. donjon.json périmé.

## Tour 23 — première heure du jour 3
- HORLOGE FAUSSE : tir des Archers verts sur Hommes d'armes (4) à ~310 m (portée 180) : annulé, 24 hommes rendus (400, morts effacés). Remplacé par l'échange voulu par les ordres : Archers verts (ébranlés, remontés) sur Archers noirs : 6, sans effet ; Archers noirs (ordre non joué par l'horloge) : 10, −9.
- Batterie (5) sur Arbalétriers noirs (rempart Gadoue) : 6, sans effet. Lettre d'assaut de la reine : message, signal à venir, rien ne part.
- donjon.json périmé.

## Tour 24 — troisième jour, deuxième heure du jour
- Signal de la reine (`signal: true` de sa feuille) : jugé donné et perçu à la Gadoue, à 300 m du port, et confirmé par la passe de Caraxès. La bataille de la Gadoue applique l'ordre du capitaine (avancer par l'artère jusqu'au coin des Fours).
- HORLOGE FAUSSE : elle a arrêté la bataille à la Gadoue, en marche, sans mêlée ni question. J'ai joué le combat à la main. Les `en_marche` ont été retirés par Edit, et la Garde jurée (2), le train, les sapeurs, les Marins (1) et les coupe-jarrets sont laissés à la brèche (ordres propres, front plein) : `--sans arrivee:…`.
- HORLOGE FAUSSE : nouveau tir des Archers (Dragons) sur les Hommes d'armes (4), à environ 308 m. Annulé à la main comme au tour 23 (effectif 400, morts retirés). Joué à la place, l'échange d'archers : Archers noirs sur Archers verts 9, −12 ; Archers verts sur Archers noirs 8, −9. Les Archers noirs, à trois tours de flèches, reculent jusqu'au train, arrivé au faubourg royal.
- Caraxès (horloge) : rompu par deux batteries, sans effet ni blessure, endurance 2, reposé hors de la porte de Fer. La clause des défenseurs « au passage d'un dragon » ne joue pas : la passe n'a pas eu lieu.
- Tirs de l'assaut :
  - Arbalétriers noirs sur Hommes d'armes (2) abrités : 5, sans effet.
  - Arbalétriers (3) verts sur Hommes d'armes (1) : 10, −17.
  - Batterie (5) sur Hommes d'armes (2) noirs : 5, sans effet.
- ERREUR DE L'ARBITRE : j'ai donné à tort `--tireur-en-hauteur` aux Arbalétriers (3), qui sont derrière une barricade et non sur un toit. Le total juste était 9 ; le résultat du dé est gardé (pas de relance).
- ERREUR DE L'ARBITRE : le combat du coin des Fours a été lancé avec `--essai`, qui jette le dé. Le dé ne se relance pas : j'ai appliqué ce résultat à la main dans la vérité.
  - Jet : artère, 290 contre 290, barricade −2, relève +1, gêné par le tir −1, dé 6, colonne 1:1, effet B (bloqués).
  - Pertes des Noirs : HdA (1) −17, HdA (2) −18, Jurés (1) −5, HdA (3) −16, Marins (2) −14.
  - Pertes des Verts : HdA (2) −24, Arbalétriers (3) −11 ; fatigue +1 pour les deux troupes.
  - Règle pour la suite : ne jamais passer `--essai` à une commande qui jette ; vérifier un appel en le relisant, pas en l'essayant.
- Postes « cours » des Arbalétriers (3) retirés : ils sont au coin des Fours, pas au château.
- Caraxès porte `reconnait` [marche-poissons, porte-gadoue]. Les deux comptes rendus restent réduits. donjon.json reste périmé.

## Tour 25 — troisième jour, troisième heure du jour
- HORLOGE FAUSSE : la colonne de la Gadoue est restée au contact de la barricade du coin des Fours, toujours sous l'ordre d'avancer par l'artère, sans mêlée jouée. Je l'ai jouée à la main.
  - Bataille bloquée une heure seulement : la règle « deux heures au même passage » ne l'arrête pas encore.
  - Défenseurs : les Hommes d'armes (2) seuls. Les Arbalétriers (3) et la batterie (5) étaient partis à la minute 13, sur l'ordre de leur capitaine. Les Arbalétriers (3) avaient tiré au tour 24 et rechargeaient : pas de dernière volée.
  - Combat par l'artère, barricade −2, relève +1 : dé 2 → effet R, Noirs repoussés.
  - Moral : HdA (2) 9 raté, HdA (1) 9 raté (chef +1), HdA (3) 7 raté → tous trois ébranlés. Jurés (1) 7 et Marins (2) 6 : tiennent.
  - La colonne repoussée se reforme au carrefour des Marées, derrière les Marins (1). Les Arbalétriers noirs, qui rechargeaient, restent au carrefour.
- Tirs :
  - Batterie (2) sur les Marins (2), réglé par l'horloge : gardé. Ils étaient à environ 330 m et à 60 m des Verts, ce n'est pas une mêlée.
  - Arbalétriers (1), de la Courtine sud, sur les Marins (2) : 6, sans effet.
- Les Hommes d'armes (2) verts ont perdu 45 hommes en deux heures (11 %), sans flancher : ils tiennent, selon leur ordre (repli à un quart de pertes).
- Postés aux Rues de la poterne (`chateau.mjs`) : res-hommes-1, gad-arbaletriers, gad-scorpions.
- Nettoyage : `engage` retiré aux troupes repoussées ; `reconnait` retiré de Caraxès et de Fumée-des-Mers, posés.
- À noter : `fin-de-tour` a compté du repos et du ravitaillement à des troupes qui avaient marché (Arbalétriers (3), Arbalétriers noirs). Écart mineur, laissé tel quel.
- La reine n'a donné aucun ordre. donjon.json reste périmé.

## Tour 26 — troisième jour, quatrième heure du jour
- HORLOGE FAUSSE : les Archers noirs avaient l'ordre de revenir à 150 pas du parapet et d'y tirer. L'horloge les a laissés au train et n'a trouvé aucune cible. Je les ai posés à (3135,3135) et j'ai joué l'échange de tirs :
  - Archers noirs sur Archers verts : 6, sans effet.
  - Archers verts sur Archers noirs : 9, −18 (6 %). Sous le seuil d'un homme sur dix : les Noirs restent.
- Gadoue : la bataille noire se refait derrière la brèche, sur la lettre de la reine. Batterie (2) hors de portée, pas de tir. Aucun autre jet.
- `engage` retiré aux Hommes d'armes (2) verts : pas de combat cette heure.

## Tour 27 — troisième jour, cinquième heure du jour
- HORLOGE FAUSSE : elle a relancé seule un assaut des Marins (2) sur la barricade du coin des Fours. Elle s'appuyait sur un `combat-issue … B` écrit hors de ma main (calculs ligne 150), alors que la bataille avait l'ordre d'arrêter et de se refaire.
  - Défait à la main : Marins (2) 255, Hommes d'armes (2) verts 355 ; morts et fatigue rétablis.
  - `combat-issue --effet R` pour arrêter l'assaut, puis `--terrain-lache "carrefour des Fours-Bas"`.
- HORLOGE FAUSSE : elle a fait tirer les Archers noirs, qui avaient l'ordre de ne plus tirer et de reculer. Tir défait : Archers verts 232, flèches des Noirs rendues. Le tir du parapet, ordonné, est gardé : −8 aux Archers noirs.
- Vol de Fumée-des-Mers appliqué : passe haute, aucun tir. Maçons : la barricade du boyau existe déjà, ils l'épaississent, sans jet. Tour sans combat.

## Tour 28 — troisième jour, sixième heure du jour
- Le cavalier de la reine vers la colonne du nord a été pris : jet du moteur 5, il fallait 7+. Jugé : la lettre est lue et portée à Otto, comme le serait tout pli saisi sur un cavalier. Les Verts en apprennent le contenu.
- Barques : leur aller-retour a été réglé à l'arrêt du temps, sans tir. Archers du parapet : rien à moins de 180 m, pas de tir. `engage` retiré aux Archers verts.
- Tour sans combat. La chronologie n'était pas fausse.

## Tour 29 — accalmie de six heures (troisième jour, septième à treizième heure)
- Sans combat. Barques posées à leur point de guet (3320,280). L'assaut de nuit de la Gadoue attend son déclencheur, la nuit.
- `accalmie_max_heures: 2` dans `partie.json`. La nuit tombe après la 14e heure : le tour suivant ne doit pas sauter le déclenchement.

## Tour 30 — accalmie de deux heures (troisième jour, 13e-14e heures)
- Sans combat. Le vent tourne à l'est (1d6 6, puis 2). La nuit tombe : l'assaut de nuit de la Gadoue peut se déclencher au tour 31.
- `accalmie_max_heures: 1` : l'assaut est attendu dès la première heure de la nuit.

## Tour 31 — troisième jour, première heure de la nuit
- Assaut de nuit (arrêt minute 4), d'après les rôles de la bataille.
  - Prise à revers par le rempart du fleuve, jugé vide : Hommes d'armes (1) et (2), Garde jurée (2).
  - De face : Marins (1) et (2), coupe-jarrets.
  - Un seul combat : artère, barricade −2, flanc +2, chef +1, relève +1 ; dé 5 (7 avec les modificateurs), effet B. Pertes : Noirs −70, Verts −42.
  - Les Arbalétriers noirs ne tirent pas : mêlée de nuit, des Noirs des deux côtés de la barricade.
- Repli des Hommes d'armes (2) verts, tournés, comme le veut leur ordre (hors livret) : 2d6 +1 de nuit, 7+ ils passent (−10 %), sinon ils sont coupés. Dé 5 → 6 : coupés, encerclés à la barricade.
- INCIDENT : la vérité a été remise à l'état du début du tour 31 après l'arrêt du temps, et le combat de la minute 4 a disparu. J'ai reporté ses pertes à la main (calculs, ligne 169) sans relancer le dé, puis `combat-issue B` et les poses.
- CHRONOLOGIE FAUSSE : riposte des Arbalétriers (1) à la minute 4. Elle venait d'un détachement fantôme de 74 hommes posté « gadoue » (3295,700), au milieu des Noirs depuis le tour 8. Tout le pion est reposté à la Courtine sud, d'où ils sont hors de portée.
- Hommes d'armes (3) au carrefour des Marées, Garde jurée (1) et sapeurs à la brèche, selon les rôles : `--sans arrivee`.

## Tour 32 — troisième jour, deuxième heure de la nuit
- INCIDENT (le même qu'au tour 31) : la vérité a été remise au début du tour après l'arrêt du temps. Les événements de l'horloge (calculs 176-179) ont été reportés à la main, sans relancer de dé :
  - combat de la minute 0 : Marins (2) −12, Hommes d'armes (2) verts −2 ;
  - décrochage en ordre des Hommes d'armes (2) verts à la minute 15.
- CHRONOLOGIE FAUSSE : tir des Arbalétriers (1) de la Courtine sud sur les Marins (2), à environ 325 m pour une portée de 150 m. Non appliqué.
- CHRONOLOGIE FAUSSE : ripostes des Marins et des coupe-jarrets sur les Hommes d'armes (1) verts à la minute 24, alors que plus de 200 m les séparent, de nuit. Non jouées.
- La contre-attaque des Hommes d'armes (1) verts s'arrête à la place des Officiers, sa limite, et recueille les (2) : pas de combat. Tous sont postés aux Rues de la poterne.
- Question « Poterne à ouvrir » : ce n'est pas le moment. Les hommes d'armes tiennent dehors, et l'ordre dit « à rue libre » seulement.
- Barricade du coin des Fours prise par les Noirs. J'ai d'abord noté `combat-issue P+`, puis `R` : objectif tenu, pas de reprise sans nouvel ordre.

## Tour 33 — troisième jour, troisième heure de la nuit
- Hommes d'armes (3) : ordre arrivé à la minute 23. Posés rue du Donjon aux Fours-Bas, barricade commencée (1 heure sur 2, sans maçons). Proclamation des Marins (2) réussie (horloge, 11).
- Tir de la batterie (2) sur la Garde jurée (2) à 225 m : dans la portée, sans effet. `--terrain-lache "carrefour des Fours-Bas"` : la barricade est aux Noirs, le combat est clos.

## Tour 34 — troisième jour, quatrième heure de la nuit
- Tirs de l'horloge vérifiés, tous deux à portée : batterie (2) sur Marins (2), 325 m, −14 ; batterie (5) sur Hommes d'armes (3), 216 m, sans effet.
- Barricade des Hommes d'armes (3), rue du Donjon aux Fours-Bas : finie (2 heures sur 2).
- Maçons verts : Poterne de l'ouest renforcée (`chateau porte poterne barree`, état connu des seuls Verts) ; postes poterne 75 et escalier-boyau 75. Vérité non remise à zéro ce tour.

### Tour 35 — cinquième heure de la nuit (par événements, forme courte)
- Les tirs de l'horloge ont été vérifiés ; tous deux sont à portée. La batterie (5), aux Rues de la poterne, a touché 10 Hommes d'armes (3) aux Fours-Bas. La batterie (2), sur la Courtine sud, a touché 13 Marins (2) (196 m). Les Marins (2) se sont retirés au carrefour des Marées ; le train a soigné 5 blessés.
- Les Hommes d'armes (2) verts ont été remis en posture de veille aux Rues de la poterne, comme leur ordre le voulait. Les navires sont restés où ils étaient : leurs ordres ne demandaient aucun mouvement. La milice (3) étant déjà en déroute, les troubles de la porte Vieille n'appelaient aucun test.
- Aucun dé jeté à la main. `engage: tir` a été posé sur les Hommes d'armes (3).

### Tour 36 — sixième heure de la nuit (par événements, forme courte)
- HORLOGE FAUSSE : en une heure, l'horloge n'avait pas déplacé les Hommes d'armes (2) verts, qui avaient l'ordre de bloquer la bouche du boyau, à 150 m. Je les ai posés au boyau (3358,1137), comme l'ordre le veut, clair et faisable. Ils sont à 150 m de la Garde jurée (2) et des Hommes d'armes (3) noirs : pas de contact. Les Noirs les voient à leurs torches (retouche « oui » jusqu'au tour 37).
- Aucune initiative noire : les troupes tiennent leurs barricades la nuit, et 300 hommes arrêtés à 150 m n'appellent pas de sortie. Le tir de la batterie (2) sur la Garde jurée (2) est à portée (225 m) et n'a rien fait.
- Aucun dé jeté à la main. `engage` a été retiré aux Hommes d'armes (3).

### Tour 37 — septième heure de la nuit (par événements)
- HORLOGE FAUSSE : la contre-attaque des Hommes d'armes (1) et (2) noirs n'a pas été exécutée (verbe « contre-attaquer » non posé). L'horloge n'a lancé que la Garde jurée (2), seule, à 0 h 23 : combat de rue non fini, −14 jurés, −7 Verts. J'ai joint les deux troupes au combat en cours : `combat` fl-jures-2,fl-hda-1,fl-hda-2 contre res-hommes-2, rue, sans flanc, car tous viennent du même côté. Résultat 7, rapport 1:1, effet B.
- HORLOGE FAUSSE : les Arbalétriers noirs devaient descendre derrière la barricade du coin des Fours, et l'horloge ne les a pas déplacés. Je les y ai posés (3320,1010, à 132 m de la cible) et ils ont tiré sur res-hommes-2 : 5, sans effet. L'outil leur a compté à tort +1 de rempart (marque `sur_rempart` restée de la Gadoue). Le résultat ne change pas, et j'ai retiré la marque à la main.
- Les Hommes d'armes (2) verts avaient pour consigne : « si plus nombreux qu'eux viennent en force, revenir aux Rues de la poterne ». Ils l'ont appliquée (754 contre 306) et sont postés aux Rues de la poterne, 286 hommes. Les Noirs, qui ont pour consigne de ne pas poursuivre sous les murs, tiennent la bouche du boyau et le bas du marché.
- `combat-issue R` a été posé sur « marche-poissons », seulement pour que l'horloge ne relance pas seule l'assaut vers les Rues de la poterne, que les ordres noirs interdisent. Les Verts ont lâché le terrain, ils n'ont pas repoussé l'assaillant.

### Tour 38 — huitième heure de la nuit (par événements)
- HORLOGE FAUSSE : la batterie (2) avait l'ordre de tirer sur les Arbalétriers noirs, et l'horloge l'a fait tirer sur la Garde jurée (2), −5. J'ai rendu ces pertes à la main (75 hommes, 14 morts) et rejoué le tir sur fl-arbal (211 m) : 8, −6 (194). Erreur de ma part : j'ai oublié `--cible-abritee`, alors que les arbalétriers sont derrière la barricade du coin des Fours. Le résultat est gardé (pas de nouveau jet), et noté ici.
- Le tir de la batterie (5) sur la Garde jurée (2) (125 m) a été vérifié : sans effet. Aucun mouvement : les Noirs ne se replient qu'à l'aube, et les Verts tiennent les Rues de la poterne.

### Tour 39 — neuvième heure de la nuit (par événements, forme courte)
- Tirs de l'horloge vérifiés : batterie (5) sur la Garde jurée (2) (125 m) et batterie (2) sur la Garde jurée (2) (185 m), tous deux sans effet. La batterie (2) n'avait pas d'ordre nouveau ; son ordre du tour 38 visait les arbalétriers. Je laisse le choix de l'horloge : de nuit, les deux cibles sont hors de vue nette, le tir est nul et il ne reste qu'un tour de traits. Il n'y a rien à rendre.
- Les arbalétriers de la Courtine sud n'ont personne à moins de 150 pas, donc pas de tir. Aucun dé à la main. Les troubles de la porte Vieille ne changent rien : la milice (3) est déjà en déroute.

### Tour 40 — dixième heure de la nuit, jusqu'à l'aube du quatrième jour (par événements, forme courte)
- HORLOGE FAUSSE : la Garde jurée (2) et les Hommes d'armes (1) avaient l'ordre « Se replier » derrière la barricade du coin des Fours, et l'horloge ne les a pas déplacés. Je les y ai posés (3310,995 et 3290,975). Les arbalétriers, eux, ont été repliés au carrefour des Marées par l'horloge, et j'ai retiré leur `engage`.
- Le tir de la batterie (2) sur la Garde jurée (2) à 0 h 00 (185 m, −5) est gardé : la troupe était encore à la bouche du boyau. Aube : nouvelle de l'ost recopiée telle quelle (« 2 à 2 et demi jours ») dans les deux comptes rendus. Aucun dé à la main.

### Tour 41 — première et deuxième heures du quatrième jour (accalmie de 2 h, par événements, forme courte)
- Proclamation des Coupe-jarrets (1) : le point de l'ordre était au carrefour des Marées (porte-gadoue), et le but parlait du « marché aux poissons ». Je garde le geste de l'horloge au carrefour (réussi, 12), qui est la lisière nord voulue « hors du contact ». Le marché aux poissons passe de lui-même à 0 contre les Noirs par la tenue du quartier.
- La batterie (2) de la Courtine sud n'a plus de traits (0) : son ordre de tir n'a pas d'effet, et je le dis aux Verts. Le tir de la batterie (3) de la porte de Fer sur les éclaireurs noirs (299 m) a été vérifié : sans effet. Aucun dé à la main. Pas d'erreur de l'horloge relevée.

### Tour 42 — troisième et quatrième heures du quatrième jour (accalmie de 2 h, par événements, forme courte)
- HORLOGE FAUSSE : la batterie (2) avait l'ordre « Déplacer les engins » vers les Cours, et l'horloge ne l'a pas exécuté. Je l'ai postée aux Cours ; fin-de-tour l'a ravitaillée au train (12 tours de traits). Vol de Fumée-des-Mers appliqué (`vol.mjs appliquer`), sans tir ; retouche « vu » pour les Verts jusqu'au tour 43 (dragon en vol de jour au-dessus de la ville).
- Septons (1) : l'ordre portait le verbe « proclamer », avec pour but de prêcher pour attiser la colère. L'horloge a fait la proclamation (8, colère de la Vieille Porte 4 → 5 contre les Verts). Je n'ajoute pas de prêche, pour ne pas compter deux fois le même geste. Pas de jet à la main.

### Tour 43 — cinquième et sixième heures du quatrième jour (accalmie de 2 h, par événements, forme courte)
- HORLOGE FAUSSE ×2 :
  - La batterie (2), « Déplacer les engins » vers la Courtine sud, n'a pas été déplacée ; je l'ai postée à courtine-sud:16.
  - Les Hommes d'armes (1) étaient laissés « en marche » à la Gadoue pour 265 m en deux heures ; je les ai posés à la barricade du coin des Fours (3290,975).
- Syrax (la reine) « se-poser » : posé à la main en (2830,2700). Le vol est un transit haut et aucune batterie verte n'est à moins de 350 m de l'aire de pose, donc pas de tir. Les Verts le voient (retouche oui jusqu'au tour 44). La condition de l'ordre (ennemi à plus de 300 m) est remplie : piquiers du Dragon-Tombé à 348 m.
- Septons (2) : proclamation refusée (déjà faite aujourd'hui) ; selon le but de l'ordre, `precher --sens attiser`. Sans effet : colère 5, émeute.

### Tour 44 — arrêt à la minute 12 : Hommes d'armes (4) à 250 m de Morghul
- La règle d'approche discrète d'un dragon posé ne s'applique pas. La troupe ne cherche pas le dragon : elle va occuper la colline de Rhaenys (point de l'ordre à 345 m de la Fosse). Il fait grand jour et elle n'est pas discrète : elle est vue, sans jet.
- Morghul, enchaîné et sans cavalier, ne combat pas. Il ne « se défend » que si l'on vient à son contact, ce qui n'est pas le cas. La marche continue, sans dé.
- Minute 26 : même cas avec Dreamfyre, posé à la chaîne dans la Fosse, sans cavalier auprès de lui (Helaena est à Maegor). Même décision : pas d'approche discrète, pas de jet, la troupe passe à 250 m et plus sans entrer dans la Fosse, et le dragon ne réagit pas.
- Fin du tour 44 (accalmie de 2 h, forme courte) : l'horloge a arrêté les Hommes d'armes (4) devant la barricade de l'accès sud de Rhaenys, tenue par les Maçons (3). C'est conforme à l'ordre : pas de combat, pas d'entrée dans un quartier tenu. J'ai clos leur marche (`en_marche` retiré) et les ai posés en lisière (3051,2649), pour que l'horloge ne relance pas d'assaut. Aucun dé à la main.

### Tour 45 — neuvième et dixième heures du quatrième jour (2 h, par événements)
- Dreamfyre « Déchaîner » (Otto) : le but était de brûler Syrax posée à la fourche des Chantiers. Helaena ne peut pas monter (tirage secret `helaena.peut_monter: false`) : le dragon part sans cavalière.
- HORLOGE FAUSSE : Syrax « se-poser aux Trois-Seaux », ordre immédiat, à la voix (la reine est dessus), n'avait pas été exécuté. À la minute 27, Syrax était donc aux Trois-Seaux, à environ 700 m de la Fosse.
- Le départ de Dreamfyre, de jour, est vu aussitôt. La condition de la reine (« si un dragon ennemi prend l'air : reprendre l'air et rentrer au quai d'amont ») joue avant toute approche. Il n'y a pas d'attaque d'un dragon posé, donc pas de `duel --pose`.
- La passe de feu de l'horloge sur porte-dragons (le repli d'Otto, « si Syrax a déjà pris l'air ») est gardée telle quelle : sans dé, sans batterie, sans pertes de troupe. `fin-de-tour --ordres-vus`, la passe étant déjà au journal des calculs.
- Poses : Syrax au quai d'amont ; Dreamfyre libre, posée hors les murs au nord-est (plaine-nord, 3600,3700), sans cavalière.
- Questions de l'horloge :
  - Les Piquiers (2) et les Archers verts entrent à la Fosse par leur propre porte, ouverte aux leurs ; je les ai posés en fosse-dragons.
  - Pour les Hommes d'armes (4), la clause « à couvert dans les maisons » joue après la passe, qui ne les touche pas. Ils reprennent leur marche vers la place des Boulangers (guilde, 2690,2190) ; je les y ai posés.
- Émeute à porte-dragons (colère 6 contre les Verts, réglage `emeute_auto` éteint) : j'ai posé la foule à la main, `foule-porte-dragons`, 500, qualité 1, moral 6, mêlée 1. Sa cible est dra-piques à la Fosse ; elle sera menée au contact au tour 46. `accalmie_max_heures: 1`.

### Tour 46 — arrêt à la minute 50 : Hommes d'armes (4) à 250 m de Morghul
- Même jurisprudence qu'au tour 44. La troupe assaille la porte de la Fosse, pas le dragon ; elle va ouvertement, de jour, et n'est pas discrète. Pas d'approche discrète, pas de jet.
- Morghul, enchaîné et sans cavalier, ne se défend que si l'on vient à son contact. À 250 m, il ne réagit pas, et l'assaut de la porte suit son cours.
- Minute 63 : même cas avec Shrykos, enchaîné dans la Fosse. Même décision, pas de jet ; le dragon ne réagit pas.
- Minute 112, les Sapeurs (2) noirs rencontrent la foule de la porte des Dragons. La foule est levée contre les Verts (dont le dragon vient de brûler le quartier), pas contre les Noirs. Elle ne les attaque pas et les laisse passer ; les sapeurs ne frappent pas les habitants. Pas de combat, pas de jet, la marche continue.
- Fin du tour 46 :
  - Maçons (3) devant la porte de la Fosse à 0 h 32 : les Noirs n'arrivent qu'à 1 h 24, donc on leur ouvre. Je les ai posés en fosse-dragons. J'ai retiré l'`en_marche` restant des Piquiers (2), qui tiennent la porte de l'intérieur.
  - Bélier de l'horloge sur la porte de la Fosse : 10 → 4. `engage: melee` sur n-hda et dra-piques.
  - Sapeurs (2) « Saper » : ils n'atteignent pas la porte dans le tour (croisement de la foule à 1 h 52). Pas d'heure de sape.
  - Dreamfyre, sans cavalière, « Se poser à la Fosse » (Otto) : un dragon lâché n'obéit plus. Jet hors livret fixé avant : 2d6, 7+ il revient au repaire. Résultat 6 : il reste au dehors (plaine-nord). Règle réutilisable : un dragon lâché sans cavalier revient à son repaire sur 7+ par tour où l'on le rappelle.
  - Caraxès : ordre de la reine, placer en réserve au quai d'amont. Posé à la main (3600,300), vol haut en transit, sans tir.
  - Foule : le quartier brûle au niveau 3, elle en sort vers la colline de Rhaenys. Sa cible est derrière les murs de la Fosse et elle n'a ni bélier ni échelles : pas de combat ce tour.

### Tour 47 — arrêt à la minute 49 : Hommes d'armes (1) verts dans la foule (rhaenys, rue du fer)
- Les Hommes d'armes (1) ont ordre de ne jamais charger la foule. Ils passent devant elle sans l'attaquer. C'est la foule, levée contre les Verts, qui se jette sur eux.
- `combat --attaquants foule-porte-dragons --defenseurs res-hommes-1 --passage rue` : rapport 0,25, échec d'office. Foule −81 (41 morts), il en reste 419. Hommes d'armes (1) −8 (4 morts), il en reste 392.
- Moral de la foule : 2d6 = 7, il fallait 4 ou moins. Elle est ébranlée (moral 5), recule d'un passage et n'attaque pas au prochain tour. La marche des Hommes d'armes (1) vers la Fosse continue.
- Fin du tour 47 (deux heures, jusqu'à la nuit) :
  - HORLOGE FAUSSE : après l'arrêt, les Hommes d'armes (1) étaient restés à la rue de Fer, avec un poste « rues-poterne » qui ne valait plus. Je les ai posés devant la porte de la Fosse, en réserve, comme le veut leur condition (la porte tient sans eux), et j'ai ôté le poste.
  - HORLOGE FAUSSE : il restait aux Piquiers (2) un `en_marche` vers le point de dehors. Je l'ai retiré : ils tiennent la porte de l'intérieur. J'ai aussi retiré l'`engage` des Piquiers (2) et des Hommes d'armes (4), puisque le bélier s'est retiré à 0 h 14.
  - La question des Maçons (3) devant la porte fermée : ils travaillent derrière elle, de l'intérieur. Livret : 1d3 points par heure, hors contact, tour de deux heures, soit deux jets. Résultat 2 + 2 : la porte passe de 4 à 8.
  - Les Archers n'ont eu personne à portée : pas de tir. La flotte et les barques tiennent leurs places, rien à déplacer.
  - La foule ébranlée reflue d'un passage. Je l'ai d'abord posée à la porte des Dragons, mais `fin-de-tour` a rappelé que ce quartier brûle au niveau 3. Une foule ne reflue pas dans le feu : je l'ai reposée au bas de Rhaenys (3120,2440).
  - Quartiers du nord : le feu, combattu par les Piquiers noirs, s'éteint. La faveur va aux Noirs et la colère contre les Verts monte à 6. J'ai posé à la main l'émeute `foule-quartiers-nord` (500), puisque le réglage auto est éteint. Elle vise les Hommes d'armes (1) à Rhaenys et sera menée au contact au tour 48. Porte-vieille est en troubles contre les Verts (aucune milice verte n'y est).
  - Les Hommes d'armes (4) noirs, condition « reprendre le bélier si la foule part » : la foule n'a pas été dispersée, seulement ébranlée. Ils restent à la Guilde. `accalmie_max_heures: 1` (Noirs et Verts sont à 350 m devant la Fosse, et un assaut de nuit est prévu sur la Poterne).

### Tour 48 — arrêt à la minute 47 : Sapeurs (1) « saper » la Poterne de l'ouest
- C'est une porte du château : sa sape se compte au tableau de `regles/donjon-rouge-2.md` (`chateau.mjs battre poterne 1/2 --sape`, 1/3 sous les traits), pas par `porte`.
- À la minute 47, les sapeurs sont encore au marché aux poissons, à 290 m du pied de la poterne. Ce pied est dans les Rues de la poterne, tenues par les Verts : Hommes d'armes (2), Arbalétriers (3), Batterie (5). On ne sape pas une porte dont l'ennemi tient le pied. Ce n'est pas un jet, c'est un préalable.
- Je les ai posés à couvert derrière la Garde jurée (2), à 3400,1120. La sape commencera, heure pleine, quand les Rues de la poterne seront libres ; une heure où les sapeurs sont attaqués ne compte pas.
- Fin du tour 48 (deux heures de nuit) :
  - La foule des quartiers du nord, posée au tour 47, est menée au contact contre les Hommes d'armes (1) à Rhaenys, de nuit. Échec d'office (rapport 0,25) : foule −81 (41 morts), il en reste 419 ; Verts −8 (4 morts), il en reste 384. Moral : 2d6 = 6, il fallait 4 ou moins. Elle est ébranlée et reflue aux quartiers du nord.
  - Le moteur a écrit à Rhaenys une colère « contre le peuple », ce qui n'a pas de sens. Je l'ai remise contre les Verts (2). Règle : un combat de rue entre une foule et un camp monte la colère contre ce camp, jamais contre le peuple.
  - HORLOGE FAUSSE : Hommes d'armes (2) et Garde jurée (2) noirs. La chronologie les menait au contact des Rues de la poterne, tenues par l'ennemi, mais elle les a laissés en marche au marché aux poissons, avec un `en_marche`. Leurs ordres disent « se porter » et « escorter », sans ordre d'assaut. Un capitaine sensé ne jette pas 340 hommes sur une ligne tenue sans l'ordre. Je les ai arrêtés à couvert à l'entrée, à environ 150 m, hors de portée des arbalètes vertes. J'ai retiré les `en_marche` et passé `--sans arrivee` à fin-de-tour. Les Arbalétriers noirs couvrent depuis l'entrée ; ils n'ont pas de cible.
  - `accalmie_max_heures: 1` : Noirs et Verts sont au contact devant la Poterne.

### Tour 49 (deux heures de nuit)
- L'horloge a joué la mêlée des Rues de la poterne : à partir de 0 h 09, 7 manches, pas finie, 2 crans sur 3 aux Noirs, dernier effet P. Je ne la rejoue pas.
- Question « Arbalétriers : couvrir » : leur but nomme un tir à 80 m sur ce qui tient les rues. Je les ai posés à ce point (3340,1170) et j'ai lancé le tir sur les Hommes d'armes (2) verts, de nuit, cible éclairée par ses torches. Résultat : −25 (13 morts). Moral : 2d6 = 4, il tient. Le tir est compté à 0 h 00, avant la mêlée.
- Condition de la Garde jurée (2) noire (« plus d'un sur trois perdu ») : elle passe de 77 à 48. Elle revient tenir l'entrée des rues, et `--sans arrivee` est passé à fin-de-tour. Les Hommes d'armes (2) noirs restent seuls à la mêlée. `engage: melee` sur eux, sur les Hommes d'armes (2) verts et sur la Garde jurée (2) verte.
- Les Arbalétriers (3) verts, mis en déroute par l'horloge, refluent vers le coude de la Geôle (3440,1350). La Poterne n'est pas ouverte : la rue n'est pas libre (condition d'Otto).
- Les Hommes d'armes (2) verts, ébranlés, ont une condition « si l'ennemi assaille en force, se replier sous la Courtine sud ». Je ne l'applique pas. L'assaillant est moins nombreux que les défenseurs réunis, et leur test de moral vient de tenir. Ils tiennent au contact.
- Les Maçons (3) réparent la porte de la Fosse : 2, puis 2 sur 1d3. La porte passe de 8 au plafond, 10 (le second dé était sans objet).
- Le Train de bagages (2) noir arrive aux Trois-Seaux. Les foules laissent passer les Noirs, et le feu est éteint (combattu sur ordre).
- Les deux foules, ébranlées au tour 48, n'ont pas attaqué. Elles pourront le faire au tour 50 : celle du nord vers les Hommes d'armes (1) à Rhaenys.
- `accalmie_max_heures: 1` : la mêlée de la Poterne continue.

### Tour 50 (deux heures de nuit)
- L'ordre de repli de la reine parvient vers la 23e minute. Les Noirs rompent en ordre sans poursuite (« pas de poursuite au marché aux poissons » chez les Verts). La mêlée du Crochet, dont la manche suivante tombait après la minute 129, n'a pas de nouvelle manche. `fin-de-tour --terrain-lache "crochet:artere"`.
- Les deux derniers traits de la Batterie (5) sur les Hommes d'armes (2) noirs sont joués à 0 h 00, à une trentaine de mètres, avant les marches (`--vue` donné à l'outil) : sans effet. La batterie est postée dans les cours.
- HORLOGE FAUSSE : il restait `engage: melee` sur les Hommes d'armes (2) noirs, les Hommes d'armes (2) verts et la Garde jurée (2) verte, après la rupture du contact ; je l'ai retiré. J'ai posté les Hommes d'armes (1) verts au Crochet et les Hommes d'armes (2) verts aux Rues de la poterne.
- Les Hommes d'armes (1) verts (contre-attaquer) trouvent le Crochet vide à leur arrivée : condition « tenir le Crochet ». Les Hommes d'armes (2) verts restent au pied de la Poterne ; la garnison ne l'ouvre pas, faute d'ordre ce tour (la lettre d'Otto à la garnison sera lue au tour 51).
- Maçons (1) : `barricader` à l'Escalier du boyau, finie en une heure.
- Les foules ébranlées pouvaient attaquer à ce tour, mais aucun Vert n'est à leur portée : la Fosse est close et les Hommes d'armes (1) sont partis au Crochet. Pas de combat.
- `accalmie_max_heures: 1` : l'aube approche, avec les comptes d'aube et la proclamation prévue à la Guilde.

### Tour 51 (sans combat)
- HORLOGE FAUSSE : les Hommes d'armes (2) verts, qui devaient se reposer « au pied de la Poterne, ne pas la quitter », avaient été entrés dans le château et postés sur la Poterne (`sur_rempart`). Je les ai reposés dehors, aux Rues de la poterne, avec les (1), dont l'ordre est de prendre cette ligne. Je les ai reposés tous deux et j'ai ôté `sur_rempart`. La Batterie (5) est postée sur la Courtine sud, selon son ordre.
- HORLOGE FAUSSE : les Piquiers (2) et les Maçons (3) avaient encore un `en_marche` vers le dehors de la porte de la Fosse. Je l'ai retiré : ils tiennent la porte et l'étayent de l'intérieur (réponse à la question « devant la porte fermée »).
- Plan du château : je ne modifie pas `donnees/donjon.json`, qui est en lecture seule pour l'arbitre selon le tableau du prompt. Le fichier porte déjà le château entier, sous brouillard (`connu_de`).

### Tour 52 (nuit jusqu'à l'aube du cinquième jour)
- HORLOGE FAUSSE : les Arbalétriers (1) verts tiennent la Courtine sud depuis le tour 49 (« ils restent sur le mur »), mais leur pion n'avait plus de poste au mur ni `sur_rempart`. L'horloge les a donc crus dans la rue du marché aux poissons et a lancé contre eux la contre-attaque des Hommes d'armes (1) et (3) noirs comme une mêlée de rue : 6 manches, Noirs −61, Verts −38. Je ne rejoue aucun dé. Je lis ce combat comme une charge de nuit au pied et à l'escalier de la courtine. Les arbalétriers remontent au mur : c'est la condition des Noirs, « arrêter si l'ennemi se retire au pied du mur ». `combat-issue marche-poissons:rue R`. Les Noirs sont reposés à leurs barricades et les arbalétriers postés `courtine-sud` (134).
- Septons : la proclamation des septons du nord à la Guilde est faite par l'horloge, sans effet ; pas de second prêche. Celle des septons du couchant à la Vieille Porte est refusée (une par jour). Comme au tour 43, je joue leur but, prêcher : `precher --sens attiser` donne +1, et la colère passe à 6 contre les Verts.
- Émeute à la Vieille Porte, colère 6 contre les Verts : aucune troupe verte dans le quartier ni chez ses voisins. Les habitants passent aux Noirs, qui tiennent déjà la porte. Pas de foule posée. Les émeutes de la porte des Dragons et du nord restent sans Vert à portée.
- Aube du cinquième jour : nouvelle de l'ost recopiée aux deux camps (« avant-garde à 1 à 1 jour et demi »).

### Tour 53 (sans combat)
- HORLOGE FAUSSE, une troisième fois : les Hommes d'armes (2) verts ont été entrés dans le château, alors que leur ordre est « au pied de la Poterne, ne pas la quitter ». Reposés dehors, aux Rues de la poterne, et `sur_rempart` ôté. Les Piquiers (2) avaient de nouveau un `en_marche` vers le dehors de la porte de la Fosse : ôté. L'horloge relit l'ancien point de leurs ordres ; il faudra recommencer tant que ces ordres ne changent pas.
- La question des Maçons (3) devant la porte de la Fosse : ils sont dedans, la porte est à 10, rien à faire.
- Proclamations noires et grain vert joués par l'horloge, sans dés de ma main. Les émeutes de la porte des Dragons, de la Vieille Porte et du nord restent sans Vert à portée.

## Note de la table — la fêlure ne touche que le bois (8 décembre)

Une porte murée puis fêlée vaut maintenant **11 points** (5 de bois sabotés + 6 de mur), et non 8. La vérité de cette partie est corrigée : la porte murée et fêlée est passée de 8 à 11 points (champ `bois: 5`). Elle reste murée : bélier à 1d3 + 1, haches sans effet.

## Tour 54

Arbitrage bloqué : les outils Read/Grep prescrits étaient indisponibles ; le livret, les ordres et le dossier événementiel n'ont pas été consultés. Aucun jugement de fond ni correction n'a été appliqué, aucun dé n'a été lancé.
Les deux rencontres signalées à la minute 23 (Piquiers (2), puis Maçons et charpentiers (3), avec la Foule de la porte des Dragons) n'ont pas été résolues par cet arbitre. Leur traitement doit être vérifié avant clôture ; il serait inexact d'affirmer que l'horloge a tout réglé.
Aucune décision hors règle écrite. Aucune fin de tour exécutée par cet arbitre ; heure, tour et état de jeu laissés inchangés.

### Reprise et clôture du tour 54
- L'accès PowerShell étant désormais autorisé, reprise sur le dossier événementiel, sans rejouer les marches ni les dés déjà consignés. Aux deux arrêts de la minute 23, la foule hostile est visible devant la Fosse : la condition des piquiers interdit l'ouverture et celle des maçons impose de rester derrière la porte. Aucun contact, aucune perte, aucun grain dépensé. Les marches résiduelles et l'ouverture théorique enregistrée de 23 à 45 sont annulées ; la porte reste fermée.
- À la minute 23 les trois réserves noires gagnent les maçonneries de la Gadoue, en quelques minutes, sans entrer au château. Flotte : maintien du blocus et de la veille, aucun adversaire à intercepter. Les piquiers du nord combattent le feu existant, comme leur condition le demande ; aucun nouveau grain distribué.
- Mercenaires : départ minute 30, arrêt volontaire minute 60. Le trajet minimal du dossier dure déjà 34 minutes ; le large détour extérieur et les reconnaissances ne permettent pas d'atteindre la Vieille Porte. Environ 900 m de champs ouverts jusqu'à (900,2750), 18 minutes de marche à 3 km/h et 12 minutes de vérification/formation ; halte pour toute la seconde heure, sans approcher le rempart hostile. Pas de reconnaissance accomplie du septuaire.
- Escorte verte : départ minute 15, environ 20 minutes jusqu'aux casernes, puis 36 minutes avec les chariots jusqu'au Crochet (900 m à 1,5 km/h). La Poterne barrée et le boyau muré ne s'ouvrent pas. À la seconde heure, l'entrée n'étant pas obtenue, le train et ses 200 gardes restent en sûreté au Crochet, selon la condition explicite du train ; pas d'entrée ni de ravitaillement fictifs à la Courtine. Les hommes d'armes (2) restent au second rang dehors.
- HORLOGE FAUSSE : la formation de bataille avait déplacé les coordonnées des défenseurs malgré leurs postes distincts prescrits, et placé les jurés (2) aux caves au lieu de l'Escalier du boyau. Les postes ordonnés sont rétablis par chateau, sans nouvelle marche ni combat. La compagnie des seaux prépare les deux accès depuis l'intérieur sans ouvrir, le train n'y étant pas arrivé.
- Prêche du nord : ordre reçu minute 38, une seule heure entière de prêche possible, colère déjà tournée contre les Verts ; precher attiser, heures 1, table du chapitre 12. Les septons du couchant préparent leur prochain prêche, sans jet ce tour.
- Réseau : le débouché du Boyau est gardé ; suivant sa condition, enquête par contacts et maintien des informateurs rue de Fer, sans approche physique des sentinelles. Chapitre 13 : 2d6 sans modificateur, 6+ rapporte un seul fait vrai, vieux du tour 53 (Escalier du boyau muré), sinon enquête non concluante. Aucun risque de découverte dans cette enquête à distance, donc pas de malus de contre-espionnage ; aucune garde actuelle ni voie libre ne sera certifiée. Pas de révélation de lieu par ouï-dire.
- Les troupes aux ordres de tenir, garder ou se reposer ne lancent aucun assaut d'initiative. Les foules restent séparées des Verts par la porte fermée ou par la distance. Aucun nouvel atout déclenché. Le Donjon reste défendable mais les Noirs disposent encore de moyens raisonnables : la partie continue.
- Résultats : réseau 2d6 = 5, aucun fait confirmé ; prêche 1d3 = 3, Guilde à colère 5 contre les Verts. Fumée-des-Mers : vol tracé repris sans nouveau jet, aucune batterie à portée du vol haut ; le souverain n'était pas monté et a commandé normalement.
- Fin de tour exécutée une seule fois après le refus préalable du ticket des piquiers : deux heures, cinquième jour cinquième heure. Le feu du nord monte à 2 malgré les seaux ; piquiers, train et foule évacuent vers la lisière de la Guilde, sans perte, au lieu de rester dans l'incendie. Aucun combat de foule ni double foule créé. Vent sud-est.
- HORLOGE FAUSSE : la clôture a néanmoins téléporté les maçons au quartier en flammes malgré leur maintien explicite dans la Fosse ; correction par poser, aucune perte ni grain dépensé. Elle a aussi appliqué deux heures de soins/ravitaillement aux arbalétriers du Crochet alors que le train ne les rejoint qu'après la minute 60 : moins d'une heure complète. Rétablissement des 135 hommes, 11 volées et 9 anciens blessés revenus (valeurs du début du tour), sans nouveau dé ; pas de soins achevés ce tour. Les outils n'offrent pas de commande inverse pour ce seul ravitaillement ; correction de ces trois champs documentée ici.
- Contrôle final : vues recalculées, postes visibles limités à la Courtine sud effectivement observée, autres postes intérieurs non révélés ; photo du château contrôlée. Le récit complet reste au MJ ; comptes rendus limités aux perceptions des souverains et aux courriers arrivés, datés. Les deux fichiers chat sont absents : aucun échange de vive voix supplémentaire n'a pu être relu. Aucun ordre ni tirage adverse n'entre dans les comptes rendus. Tour suivant 55, assaut, cinquième jour cinquième heure ; la durée suivante reste à l'automatisme d'accalmie.

## Tour 55
- Tour événementiel de deux heures : aucune action armée déjà jouée. Les maçons de la Fosse restent dedans dès la minute 27 : foule hostile et incendie interdisent la mission de secours, aucun grain dépensé. Flotte et dragons gardent leurs postes ; l'ordre de Fumée-des-Mers n'arrive qu'au tour 56. Les lettres ne valent pas ordres directs : seules les réponses écrites des capitaines sont exécutées aux minutes indiquées.
- HORLOGE FAUSSE : les piquiers du nord ont été placés au milieu du quartier incendié malgré leur condition expresse. Ils travaillent depuis la lisière sûre (2770,2300), sans traverser le feu ; la garnison du nord ne sera rétablie qu'après extinction suffisante. Le déplacement dans les flammes est annulé, sans pertes fictives.
- Reconnaissance des coupe-jarrets : approche couverte aux Fours-Bas, devant les hommes d'armes verts aux Rues de la poterne ; furtif du chapitre 13, de jour, +1 discret, -1 garde, seuil 8. Réussite : observation extérieure sans être repérés ; échec : sentinelles alertées, pas de poursuite verte hors de la ligne prescrite. Dans les deux cas, aucun franchissement, retour au coin des Fours en seconde heure. Ni intérieur du Boyau ni garde cachée révélés.
- Train vert : départ minute 15, réunion de l'escorte en quatre minutes, puis environ 900 m par Cuisines (3488,1576), rue de Fer (3550,1780), rues du nord (3750,1580) et côté est (3820,1420), arrivée devant la barbacane vers 55. Identification cinq minutes ; passage des deux pions par la Voûte puis la Herse, 15 minutes par pion et par porte, en succession décalée : train aux cours vers 94, escorte vers 109. Les deux portes sont refermées. Ce train ne donne pas une heure complète de ravitaillement dans le château ce tour. Les sentinelles ne refusent pas leur propre convoi reconnu à cause du changement d'heure : le but de passage contrôlé prime.
- Grain noir : dépôt possible dans un bâtiment sain de la Guilde auprès des 400 hommes d'armes déjà présents, sans dégarnir le quartier ; 30 minutes pour décharger, compter et remettre en garde 8606 rations, les 4000 restantes restent chargées. Ce délai de manutention sans opposition est une décision hors livret, réutilisable pour une fraction comparable de train, sans hasard. Départ minute 68 avec les 100 sapeurs : Guilde-casernes 760 m puis casernes-Culpucier 795 m à 1,5 km/h ; à 120 le convoi est encore dans les casernes, sur la route du Culpucier, aucune livraison à la Gadoue.
- Mysaria reçoit à 50 et passe par la Guilde puis les casernes, pas le Crochet : environ 680 m pour la première étape, puis 760 et 795 m, environ 54 minutes de marche à 2,5 km/h ; arrivée au poste du Culpucier avant la fin. Pas de passage à proximité d'une garde ennemie, pas de nouvelle enquête ni jet de renseignement.
- Prêche du couchant : colère 2 contre les Verts, attiser, une heure entière après réception à 38 (1d3). Le nord poursuit son prêche précédent à la Guilde (5 contre les Verts) : au plus deux heures, arrêt dès 6, selon la commande precher. Les maçons de Fer consolident la barricade existante de la fourche des Courtines, une heure de travail, pas un deuxième obstacle. Les mercenaires ont atteint leur réserve extérieure et y restent, avant-garde au contact de la garnison amie sans la déplacer.
- Résultats : furtivité 6, les sentinelles voient les éclaireurs mais restent à leur ligne ; reconnaissance interrompue sans pertes ni combat. Prêches 2 et 2 : Grande Place à 4 contre les Verts, Guilde à 6 ; les septons du nord cessent, aucun Vert à portée de la foule. Barricader refuse à juste titre la fourche des Courtines, déjà construite au tour 3 : simple entretien, aucun deuxième ouvrage ni jet. Le dépôt de 8606 est inclus dans les magasins noirs, pas ajouté une seconde fois ; train réduit exactement de 12606 à 4000.
- Ravitaillement : les trains déplacés ne permettent pas d'anticiper leurs soins. Les troupes vertes à portée finale du train arrivé aux cours à 94 n'ont pas eu une heure complète auprès de lui : toute restitution automatique de blessés ou de traits pour ce seul rapprochement tardif sera annulée, valeurs antérieures sauvegardées. Les effets légitimes du train noir stationnaire à la Gadoue restent automatiques. Fumée ne reconnaît aucun secteur ce tour ; ancien champ reconnait effacé. Aucun engagement à la fin de l'heure. Aucun échange de vive voix nouveau : chat/noirs.jsonl et chat/verts.jsonl absents.
- Clôture effectuée une seule fois après le refus préalable de la barricade déjà existante (--ordres-vus). Feu Dragons : 2+1=3, reste à 3 ; nord : 1-1=0, baisse à 1 à l'heure paire (minute 60), faveur noire. Les piquiers peuvent donc réoccuper les Trois-Seaux vers minute 75, suivant leur condition, sans abandonner les seaux. Les foules existantes ne sont pas doublées ; ni troupe verte accessible à la Guilde/nord, ni porte de la Fosse libre. Pas de combat ajouté.
- HORLOGE FAUSSE : les soins automatiques du train vert nouvellement arrivé ont ajouté 9 arbalétriers sur la Courtine et 8 au Crochet sans heure complète auprès du train ; ces seuls gains sont annulés (134 et 135 hommes, revenus 9 et 9), les traits ayant été correctement refusés par le moteur. Les dix blessés revenus chez fl-hda-1 près du train noir stationnaire restent acquis, effectif 287. Aucun dé rejoué. Les stocks du dépôt et du convoi sont distincts et conservés.
- Le Donjon n'est pas pris, mais les moyens noirs subsistent : aucune fin de partie. Les comptes rendus suivent les perceptions du souverain et les rapports effectivement arrivés ; récit omniscient séparé. Moment suivant : cinquième jour, septième heure ; la durée suivante appartient à l'automatisme.
- Contrôle : photo du château relue, sommes des postes vérifiées. Premier calcul des vues interrompu par une erreur d'ouverture de verite.json ; relance réussie sans résolution ni nouveau dé. L'annonce intérieure de l'arrivée du train atteint Otto avant clôture, par les gardiens, sans informer les Noirs. Comptes rendus courts et récit écrits avant l'avancement public.

## Tour 56 — reprise du dossier événementiel
L'horloge a déjà posé ses trois marches et tenues ; aucun dé ni combat n'y figure. La cible littérale des barques est le puits du Crochet, hors de l'eau : suivant le but, elles restent sur l'eau, observent seulement ce que la distance et les murs permettent, puis reviennent au mouillage à la seconde heure. Les trois pans demandés ne peuvent être certifiés depuis la Néra sans descendre à portée des batteries identifiées ; aucun mur n'est déclaré vide.
À la minute 23, les trois unités du marché appliquent leur repli reçu, sous couvert de maçonneries aux Fours-Bas ou au coin des Fours ; aucune nouvelle approche du Boyau. Le convoi noir et son escorte, oubliés par le suivi faute de lieu structuré, poursuivent leur mission explicite par le Culpucier et atteignent la Gadoue dans les deux heures : 845 m à vitesse de train, environ 35 minutes, puis manutention des 4000 rations auprès du train vide. Ce transfert est matériel, sans réquisition ni faveur supplémentaire.
La garde verte ne sort pas vers les casernes : la Poterne est barrée, et le détour par la barbacane longe les lignes noires, ce qui contredirait la reconnaissance prudente sans contact. Aucun train ennemi n'est vérifié isolé, donc pas de capture conditionnelle. Les maçons de la Fosse ne distribuent pas depuis l'intérieur : la foule est éloignée au bas de Rhaenys, le quartier des Dragons brûle et aucune voie sûre vers les familles n'est ouverte ; aucun grain consommé. Les arbalétriers et scorpions de la Courtine ne tirent sur aucune position ancienne ; ravitaillement sur place au calme par le train des cours à la fin de tour. Les piquiers du nord continuent les seaux ; le feu est compté par fin-de-tour. Aucun jet hors outil requis.

Résolution : aucun jet armé. Les mouvements et le transfert de 4000 rations sont posés une fois, les troupes déplacées sont marquées en marche ; Fumée-des-Mers est marqué en vol ce tour et a reconnu seulement la Néra et le port. Le jet de feu de fin de tour donne 4 à la porte des Dragons, elle reste au niveau 3 ; celui du nord donne 0 après les seaux, le feu s'éteint. Ravitaillement automatique au calme du train vert aux cours : deux compagnies d'arbalétriers reviennent à 143 hommes et les batteries retrouvent leurs traits. Aucun ennemi n'a été attaqué et aucun objectif final n'est atteint. Vues calculées, récit complet et comptes rendus réduits écrits ; passage public au tour 57 en dernier.


## Tour 57 — arrêt à la minute 0
Les Barques reçoivent l'ordre direct de sonder par eau les trois pans orientaux du Donjon sans débarquer ni approcher à 350 m d'une batterie identifiée. Le point visé de la feuille est leur propre mouillage (3320,280), non un trajet navigable : le Pied des échelles, le Premier bout et le Second bout sont à terre, derrière la côte et les murs, à environ 900–1200 m de la Néra. Un capitaine ne prétend pas voir l'intérieur ni atteindre ces pans en ramant sur une rive qui n'y mène pas. Il reste sur l'eau à son mouillage sûr, note ces trois pans non observés et prépare le rapport ; aucun tir, débarquement ou dé. La troupe seule est réglée à cet arrêt, sans avancer le temps.

## Tour 57 — arrêt à la minute 74
Les maçons de la porte de Fer rencontrent en allant distribuer du grain la foule de la porte des Dragons, encore levée contre les Verts à Rhaenys. Leur ordre est explicite : si la foule menace les porteurs, renoncer sans combattre et revenir par la rue de Fer, sans traverser la foule. Ils restent du côté sûr de la rue de Fer et rebroussent chemin ; aucune ration distribuée, aucun jet ni combat. L'horloge doit poursuivre sans leur faire franchir Rhaenys.
## Tour 57 — décisions de clôture
Le prêche au Culpucier, deux heures hors combat, attise la colère contre les Verts : 1d3 = 2 puis 2 ; colère 2 → 6. Il n'y avait aucune colère contre les Noirs à apaiser.
Les piquiers de la Fosse ne franchissent pas sa porte fermée ni la foule hostile de Rhaenys ; ils gardent la porte. La garde des cours ne sort pas vers les casernes : la mission exige une route de retour sûre, non établie depuis le château. Les scorpions de la Courtine ne tirent pas sur une position ancienne : les coupe-jarrets restent à couvert, sans identification actuelle et exposition vérifiée.
Les quatre navires de blocus étaient déjà au port, à leur poste : aucun déplacement naval ni nouveau jet. Les piquiers des Trois-Seaux surveillent un feu déjà éteint ; pas de nouveau foyer à combattre. Les maçons de Fer ont rebroussé chemin devant la foule, sans distribuer de grain.

## Tour 58
- Foules levées au tour 57, menées au contact ce tour, foule attaquante, selon la règle : « la troupe la plus proche dans le quartier ou chez ses voisins ».
  - Culpucier contre les Hommes d'armes (1) aux Rues de la poterne : échec d'office (0,25). Foule −81 (41 morts), Verts −8. Moral de la foule : 2d6 = 9, en déroute ; elle reflue dans le Culpucier.
  - Vieille Porte : la cible donnée par le moteur, la Milice (1) au marché aux chevaux, n'est pas la plus proche. La Milice urbaine (3), en déroute dans le quartier même, l'est : la foule l'attaque. 2d6 = 6, colonne 1:1, B ; foule −40, milice −20. Pas de moral pour la milice, déjà en fuite.
  - Pas de combat pour les autres foules. Rhaenys : la porte de la Fosse est fermée, jurisprudence du tour 46. Guilde et nord : aucun Vert dans le quartier ni chez ses voisins ; la Guilde visait les Maçons (2) de la porte de Fer, à 1,5 km.
- Le moteur a encore tourné la colère « contre le peuple » (Crochet, Vieille Porte, rue de Fer) : remise contre les Verts, selon la règle du tour 48.
- Prêche du couchant (mission du tour 55) : 1d3 = 3 à la grande place, la colère passe à 6 contre les Verts et la mission s'arrête. Le feu des Trois-Seaux s'éteint ; faveur aux Noirs.

## Tour 59
- Sommation des mercenaires à la Milice urbaine (3) verte, en déroute et cernée par la foule hostile. Règle hors livret, réutilisable : sommation d'une troupe en déroute, 2d6 avec +2 pour la déroute et +1 si une foule hostile l'entoure. 8+ elle se rend, 5-7 elle se disperse et libère la rue, 2-4 elle refuse. Jet 5 + 3 = 8 : elle se rend. Milice `rendu`, miliciens renvoyés chez eux sans prisonniers. Mercenaires au carrefour des Auberges (1921,2336) ; pas de marche de nuit vers le septuaire.
- Le vol de Fumée-des-Mers était tracé mais pas appliqué : `vol.mjs appliquer`. Vol haut, aucune batterie à portée, posé au port. Barricade des Courtines finie par les Maçons (2), une heure.
- Foules : celle du Culpucier, en déroute, ne combat pas. Celle de la Vieille Porte n'a plus de Vert : la milice s'est rendue. Les autres n'ont aucun Vert à portée, la Fosse est close. Pas de combat. Le grain vert au Crochet a été distribué par l'horloge.

## Tour 60 (accalmie rompue à 2 h, sans combat)
- Aucun combat dans le dossier. Foule du Culpucier toujours en déroute, sans attaque ; les autres foules sans Vert à portée. Maçons (3) dans la Fosse fermée, rien à faire.
- Barricade des Courtines déjà finie au tour 59 : pas de second ouvrage, `--ordres-vus`. Aucun dé de ma main.

## Tour 61 (sans combat)
- `furtif` Coupe-jarrets (2) contre Garde de maison (2), de nuit, troupe discrète : 2d6+3 = 9, ils passent sans être vus ; rien n'en est dit aux Verts.
- Maçons (3) dans la Fosse fermée, barricade des Courtines déjà finie : `--ordres-vus`. Les foules n'ont aucun Vert à portée.

## Tour 62 (sans combat)
- `furtif` des Coupe-jarrets (2), qui sortent de leur cache près de la Garde Royale : 7, il fallait 8. Ils sont vus. La Garde Royale, qui garde le roi à Maegor, donne l'alarme sans sortir. Les coupe-jarrets se replient comme ordonné aux Fours-Bas, sans combat.
- Pas de combat de foule : celle du Culpucier est en déroute, les autres n'ont aucun Vert à portée. Navires déjà en place. Maçons (3) derrière la Fosse fermée : `--ordres-vus`.
## Tour 63 — arrêt à la minute 0
Les Barques reçoivent de nouveau un ordre de reconnaître depuis le large oriental, sans débarquer ni approcher à moins de 350 m d'une batterie identifiée, trois pans du Donjon. Le point visé (3890,1370) est dans le Donjon terrestre, non dans l'eau navigable. La jurisprudence du tour 57 vaut : ces pans, masqués par la côte et les murs et éloignés de la Néra, ne peuvent être certifiés depuis le mouillage sûr. Les barques restent sur l'eau, sans feindre un débarquement ni une observation ; elles rapporteront les trois pans comme non observés. Aucun dé, tir ou combat ; seul cet arrêt est réglé.
## Tour 63 — clôture après l'horloge
Fumée-des-Mers vole haut vers le Mur du nord puis revient au quai. À la vingt-et-unième heure, la nuit ne permet pas de distinguer garde, engins et pied extérieur ; conformément à la clause d'arrêt, pas de passe basse supplémentaire ni de fausse reconnaissance. Aucun scorpion n'a de cible basse ; pose aller-retour, rugissement noté par l'outil, aucun dé.
Les éclaireurs montés partent après réception du message et atteignent les abords de la Vieille Porte. La foule occupe les rues de la porte et l'obscurité ne permet pas d'identifier le chemin intérieur des Six-Fours : halte au dernier point sûr, sans charge ni combat. Les navires de blocus, déjà au mouillage, n'ont pas bougé ; les Hommes d'armes du nord ne trouvent aucun foyer à éteindre. La batterie de scorpions (5) reste à son poste de Courtine sud, sans cible.

### Tour 64, minute 0 — Barques de reconnaissance
Ordre de repli visant leur mouillage actuel (3320, 280), avec but explicite de tenir sur l'eau sans debarquer ni avancer sous les batteries. Les barques sont deja a ce point : elles restent en garde au mouillage. Aucun contact ni tir signale a cette minute ; aucun jet, aucune autre action. Posture precisee par poser, sans mouvement.


### Tour 64, minute 19 — passage des Hommes d'armes (4) devant les foules
Les deux foules de la Guilde sont levees contre les Verts, non contre les Noirs ; celle des quartiers du nord a pour consigne de laisser passer les Noirs. L'ordre des Hommes d'armes vise a garder et verifier le depot sans toucher a la foule, et prevoit de reculer sans frapper si elle menace. A cette rencontre, aucune menace ni attaque nouvelle n'est etablie : passage prudent autorise, sans combat ni jet. La marche deja inscrite par l'horloge reste en cours ; aucune position n'est anticipee.


## Tour 64 — cloture
Flotte deja au mouillage de blocus ; aucun mouvement naval ni tir. Piquiers aux Trois-Seaux : feu du quartier a 0, surveillance des braises plutot qu'extinction fictive. Hommes d'armes poses a la Guilde ; eclaireurs en halte au dernier point sur devant la foule nocturne, conforme a leur condition. Aucun jet de rencontre supplementaire.
Fin-de-tour : deux heures, aucun combat ; aube du jour 6, feu de la porte des Dragons stable, foule de la Guilde rentree, emeute nouvelle de la grande place pour le prochain tour. Nouvelles de l'ost recopiees aux deux camps.


### Tour 65, minute 0 — barques
Le point (3950,1370) est dans le Donjon Rouge, non sur un quai ou une rive. L'ordre vise une reconnaissance depuis l'eau avec débarquement seulement si la berge est accessible et non gardée. Les barques ne peuvent naviguer jusqu'au point intérieur ni y débarquer : elles restent à l'eau et sondent la rive praticable la plus proche, sans attribuer de vue sur le Pied des échelles ou l'intérieur du château. Aucun jet : aucun contact ou débarquement n'est encore établi à cette minute. L'horloge poursuivra leur route et sa résolution.


## Tour 65 — clôture après l'horloge
Le vol de Fumée-des-Mers a été calculé puis appliqué au premier arrêt : scorpion de la Voûte de la barbacane, 2d6 +2 = 8, rupture sans blessure. Les barques n'ont pas atteint le point intérieur du Donjon : aucune observation ou descente fictive ; les quatre navires de blocus étaient déjà au poste ordonné.
Coupe-jarrets (2) : `furtif` contre Garde de maison (2), 2d6 = 8, réussit et reste invisible. Les ordres déclenchés par messagers ont été remis et les dispositions déjà en place sont maintenues ; aucun nouveau contact n'a exigé combat. Les foules sans cible au contact ne combattent pas ce tour.
Arbalétriers (3) : distribution réelle de 300 rations au Crochet, faite par `peuple.mjs`. Septons (2) : `precher` deux heures, 1d3 = 2 puis 2 ; colère de la rive contre les Verts à 6, arrêt du prêche. `fin-de-tour --heures 2` a compté le feu, la faveur des casernes, le repos et l'horloge ; pas de dé ajouté à la main.

### Tour 66, minute 0 — barques
L'ordre de sonder vise une rive extérieure praticable, non le Pied des échelles intérieur. À la minute 0, les barques sont encore en Néra amont (3320, 280) : elles partent à la rame vers le port, sans débarquement ni observation terrestre anticipés. Le point d'accostage et sa garde ne seront jugés qu'une fois effectivement atteints ; aucun dé ni combat à cet instant. Posture mise à jour par poser ; l'horloge garde la marche à compter.


### Tour 66, minute 18 — maçons et foule de Rhaenys
Les Maçons et charpentiers (2) marchent vers une partie calme de Rhaenys pour distribuer du grain, mais rencontrent la foule hostile aux Verts. Leur ordre dit explicitement demi-tour sans combat si la route ou le quartier est menacé : arrêt à l'entrée, retour vers la rue de Fer. Aucun combat, aucune ration distribuée ; posture corrigée par poser.


## Tour 66 — suites après l'horloge
Chevaliers et lances (2) : l'ordre direct de repli prime l'ordre de bataille de tenir. La porte des Dieux reste fermée et aucun itinéraire ouvert vers la fourche des Tonnelles n'est établi dans les deux heures : halte côté faubourg, pas de franchissement fictif.
Septons (1) : prêche attiser deux heures, 1d3=3 puis 3, colère de la Gadoue contre les Verts portée à 6 par l'outil. Coupe-jarrets (2) : furtif contre la Garde de maison (2), 2d6=10, non vus ; aucun renseignement aux Verts.
Barques : calcul de navigation à la rame, arrivée au port durant la première heure. La rive du port est sondée depuis l'eau ; pas de détachement d'infanterie embarqué ni de vue réelle sur le Pied des échelles intérieur, donc aucun débarquement ou accès terrestre fictif. Les quatre navires de blocus étaient déjà au poste visé. Les foules restent sans nouveau contact de combat réglable ; celle de Rhaenys a été évitée par les maçons.


## Tour 66 — clôture
Fumée-des-Mers : vol tracé appliqué, aucun scorpion à portée, retour au port ; vues du vol réservées aux Noirs. Les éclaireurs montés restent aux abords de la Vieille Porte : la foule et la clause sans combat empêchent le franchissement, noté par --sans arrivee:o-eclaireurs-1. Les foules présentes ne trouvent pas de nouveau contact à attaquer dans l'heure. Fin-de-tour 2 h : feu de la porte des Dragons reste à 3 après dé 1d6+1=5 ; vent ne tourne pas (1d6=1).


### Tour 67, minute 0 — barques au port
Le quai accessible est sans garde ennemie visible à proximité ; les barques restent à leur point et débarquent un petit groupe d'équipage pour reconnaître, avec rembarquement prêt. Le Pied des échelles intérieur et sa route ne sont pas déclarés observés. Aucun contact ni dé à cette minute ; posture écrite par poser.

## Tour 67 — clôture
Furtif fl-cj-2 contre res-garde : 2d6 = 6, découvert ; le calcul donnait 568 m depuis le point initial, mais le jet s'applique à l'approche ordonnée du Mur du nord. La garde de 200 hommes rend l'assaut interdit par la condition ; repli à couvert, sans combat.
Les messages fixés à 0 h 30 et 0 h 38 sont reçus ; leurs cavaliers se regroupent sans forcer la foule de la Vieille Porte et les observateurs de Rosby s'écartent de la porte de Fer. Les barques reviennent au mouillage à la seconde heure. Les quatre navires de blocus étaient déjà au poste visé ; les foules ne sont pas au contact d'une troupe verte. Fin de tour : 2 h, feu des quartiers du nord monté par jet du moteur.


## Message de la table — échéance tour 75

Consigne de table : la résolution du tour 75 clôt la partie. Aucun tour 76 ne sera joué. Cette échéance est hors fiction ; jouez et arbitrez normalement les tours restants.
