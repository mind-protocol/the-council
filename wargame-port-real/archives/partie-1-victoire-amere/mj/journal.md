# Journal de l'arbitre — La prise de Port-Réal

Les décisions qui n'allaient pas de soi, tour par tour. Ce journal fait jurisprudence : ce qui est tranché ici
se tranche de la même façon la fois suivante, pour les deux camps.

## Tour 01 — approche, premier jour, de l'aube à la nuit tombée (12 heures)

Aucun tir, aucun combat, aucune perte. Trois dés hors livret (`mj/tirages.jsonl`).

### Commandement

- **En approche, pas de délai** (livret ch. 13 : « sans délai : on a le temps de se parler »). Le dossier préparé
  annonçait « au tour suivant » pour le réseau de Mysaria et pour la patrouille montée du Guet, et « à mi-tour »
  pour la Levée des faubourgs : je ne l'ai pas suivi. Les délais par secteur ne valent qu'en assaut. Appliqué aux
  deux camps.

### Noirs

- **Réseau de Mysaria — un seul fait par tour.** L'ordre posait deux questions (Vhagar ; la réserve du Guet).
  Le réseau n'en rapporte qu'une par tour : la première nommée, qui était aussi la cible de l'ordre.
  Dé annoncé : 2d6, 6+ juste ; 4–5 rien de sûr ; 2–3 faux. Jet [5, 4] = 9 → juste : Vhagar n'est pas en ville.
  Dans la vue des Noirs, certitude « probable » : le camp ne sait pas ce que vaut son renseignement.
  *Règle retenue :* renseigner ne risque pas de découvrir le réseau ; ouvrir, guider ou soulever, si.
- **Le réseau n'est pas un guetteur.** `outils/vues.mjs` lui faisait voir les barricades du marché aux poissons
  (secteur voisin, à découvert). Le livret ne lui donne qu'un fait par tour : observation retirée de la vue des
  Noirs, retouche posée dans `etat/vision.json` (`v-milice-3`, « non », jusqu'au tour 2). **À lever** dès qu'une
  troupe ou un dragon noir voit ces barricades, ou si le réseau en fait son fait du tour. À reconduire sinon.
- **Fumée-des-Mers au-dessus de la Fosse.** Vol haut : pas de tir de scorpions. Dreamfyre est sous le dôme :
  rien de ce qui est sous un toit ne se voit d'en haut, l'observation d'avant la bataille vieillit donc sans être
  confirmée. Ses trois secteurs : la colline de Rhaenys et les deux qu'il survole en venant de la baie
  (rue de Fer, porte de Fer). Il y a vu le Guet et la batterie de la porte de Fer. Champ `reconnait` posé pour le
  calcul des vues puis retiré.
- **Aile-d'Argent sur la Néra en amont, Ulf le Blanc vénal.** Cas hors livret : douze heures d'interdiction par
  un cavalier qui « brûle plus qu'ordonné », avec la consigne de rester haut.
  1. Des embarcations tentent-elles de passer ? Probable, 6+. Jet [2, 4] = 6 → oui.
  2. Ulf descend-il brûler sans ordre ? Incertain, 8+ (action lourde, endurance −1). Jet [4, 3] = 7 → non :
     il reste haut, les barques font demi-tour à la vue du dragon.
  *Règle retenue :* une semence vénale placée devant une proie facile, avec un ordre qui lui interdit d'y toucher,
  désobéit sur 8+ ; un jet par tour où l'occasion se présente.
- **Hommes d'armes des Frey — « forte garde ».** Leur consigne : se replier si les coureurs signalent une forte
  garde ou une sortie. Les coureurs ont compté environ deux cents manteaux d'or sur le rempart, sans engins.
  Une garde de porte ordinaire, moitié moins nombreuse que la colonne, n'est pas une « forte garde » : ils restent.
- **Lances du Conflans.** La table traçait leur route par le faubourg de la Rose, sous la porte des Dieux. La
  consigne disait « au large, hors de portée des scorpions » : elle prime. Aucun tir.
- **Positions.** Tous les ordres « à plus de 350 m du rempart » sont tenus aux coordonnées de la feuille
  (490 m de la porte des Dragons, 470 m de la Vieille Porte). L'escadre du centre est en ligne devant le môle
  royal, à plus de 1 300 m de toute batterie ; ses troupes embarquées la suivent.
- Syrax, Caraxès, Voleur-de-Moutons, les escadres de tête et du fleuve, les barques, le reste de l'ost : sans
  ordre, ils tiennent leur place.

### Verts

- **Les corbeaux sont partis** à l'aube : ordre donné, roukerie tenue, Orwyle libre, aucun dragon au-dessus du
  Donjon Rouge à ce moment (Aile-d'Argent longe le fleuve à plus de 1 200 m, Fumée-des-Mers ne vient que dans la
  matinée, et sur Rhaenys). Aucun dragon noir ne patrouillait au nord (Caraxès et Voleur-de-Moutons posés, sans
  ordre) : pas de jet d'interception. `tirages.vhagar.corbeau_parti_au_tour = 1`.
  **L'horloge se compte en tours, comme le fait l'outil**, quelle que soit la phase : le tour d'approche compte
  pour un tour. Deux corbeaux par deux routes n'y changent rien : le délai est celui du tirage.
- **Fuite préparée par Larys.** Tant que l'alarme n'est pas donnée, personne ne bouge. Cas hors livret : une
  préparation faite en secret avant l'alarme raccourcit-elle le délai ? **Non** : le délai du chapitre 14 (deux
  tours, quatre avec le roi alité) court de l'alarme et reste entier. Ce que la préparation achète : l'ordre de
  fuir est tenu pour **déjà reçu** à l'instant de l'alarme (Larys déclenche de lui-même, selon la condition
  écrite), sans qu'Otto y dépense un ordre ni un messager ; les groupes sont formés (le roi d'abord, les enfants
  par une autre voie, chacun avec un chevalier de la Garde Royale). Noté sur les personnes (`ordre_fuite`).
- **Le trésor ne sort pas.** Ordre : sortir une part par la porte du Lion à la nuit tombée, sauf si la route de
  l'ouest est tenue ou surveillée. Deux cents lances barrent ces routes depuis le matin, en plaine, de jour, et
  refoulent les voyageurs : les guetteurs des portes des Dieux et du Lion le savent, sans jet. La condition joue :
  tout est caché au château, muré dans une cache connue de ser Tyland seul. *À trancher le jour venu :* un trésor
  muré n'est « pris » avec le château que si on le trouve.
- **Patrouille montée du Guet.** Sa consigne : rentrer aussitôt si l'ost se met en marche, en donnant l'alerte
  aux portes. Dès l'aube une colonne avec un bélier descend la route royale vers la porte des Dragons, une autre
  part vers l'ouest avec des échelles : pour un sergent dans le faubourg, c'est l'ost qui marche. Elle rentre
  par la porte des Dragons sans avoir fait le tour par l'ouest ni compté le camp. Elle rapporte ce qu'elle a
  devant elle. Les hommes de Daemon l'ont vue rentrer (porte rouverte puis refermée).
- **Barricades du marché aux poissons** : montées en un tour par la Levée des faubourgs (ch. 8). Notées sur le
  secteur (`barricades`) ; seaux et crocs prêts (le −2 au feu se donnera si elle le combat réellement).
- **Ce que les Verts savent des Lances du Conflans** : observation écrite à la main (`mj: true`) dans leur vue —
  le calcul ne les donnait pas (1 500 m des remparts).

### Phase

L'approche continue : aucune troupe n'a attaqué rempart, porte ni quai, et aucune feuille ne le demandait.
Tour 02, approche, « Premier jour, la nuit » (douze heures, de la nuit tombée à l'aube : mouvements de nuit et
tirs de nuit aux malus du livret). La phase `plan` s'ouvrira quand un camp noir ordonnera l'attaque.

## Tour 02 — approche, premier jour, de la nuit tombée à l'aube (12 heures)

Aucun tir, aucun combat, aucune perte. Huit dés hors livret (`mj/tirages.jsonl`). L'état écrit est celui de l'aube.

### Règles retenues ce tour (valent pour les deux camps)

- **Sommation criée à une troupe** (hors livret ; le test de moral du ch. 10 demande Daemon en personne).
  Un héraut ou un canot reçu sans tir : la troupe qui entend perd 1 point de moral sur 10+ si c'est une troupe
  réglée, sur 8+ si c'est une milice ou une levée. Une seule fois par troupe et par sommation. Personne ne tire
  sur une bannière de paix sans ordre exprès.
- **Marche de nuit en tour d'approche.** Jet du livret (ch. 5 : 8+ ou la colonne s'égare) pour toute colonne
  sans guide qui change de secteur. Sur douze heures, s'égarer ne perd pas la colonne : elle n'est en place qu'à
  l'aube, prend +1 de fatigue, et a été entendue de tout rempart tenu à moins de 1 000 m. Dispensés : les
  éclaireurs (c'est leur métier), le Guet et la milice dans leur ville (ils sont leurs propres guides), une
  troupe qui ne fait que quelques centaines de pas dans son secteur, une flotte dans sa baie.
- **La nuit et la vue.** Rien n'est vu de loin pendant la nuit ; à l'aube, tout ce qui est à découvert se voit
  aux portées ordinaires. Les vues sont donc calculées sur les positions de l'aube.
- **Dragon de nuit.** De haut et de nuit, un dragon ne voit pas un fleuve ni une route : une interdiction de nuit
  ne se fait que bas. Aile-d'Argent n'a donc rien vu et rien empêché cette nuit ; pas de jet de vénalité, faute
  d'occasion. Fumée-des-Mers n'a « vu » qu'à l'aube.
- **« Couvrir une colonne » en approche** : la table ne le marque pas lourd, pas d'endurance dépensée.
- **Barricades.** En douze heures, une milice monte deux rangs (le livret : une par tour d'une heure).
- **Positions.** Un pion doit tenir dans le rayon de son secteur, sinon `vues.mjs` le recale au centre. Les lieux
  ordonnés hors de tout secteur ont été rapprochés du secteur voulu en gardant les distances de sûreté écrites.

### Noirs

- **Canot de Corlys au maître de port.** Reçu sans tir. Milice du port : 8+ → [4, 5] = 9, moral 4 → 3.
- **Barques de reconnaissance.** Dé annoncé : 6+ pas vues, rapport complet ; 4–5 découvertes, rapport partiel ;
  2–3 une barque prise. Jet [6, 4] = 10 → rapport complet (retouches « oui » sur `v-milice-2`, `v-guet-gadoue`,
  `v-scorpions-gadoue`, source les barques). Il n'y a ni chaîne ni brûlot ni engin sur les quais : personne
  n'en a ordonné.
- **Héraut de Daemon à la porte des Dragons.** 10+ → [6, 4] = 10, Guet de la porte des Dragons moral 6 → 5.
  Les Noirs n'en savent que ce que le héraut a vu : des hommes au parapet qu'un officier fait reculer.
- **Piper et Vance** : 8+ → [5, 3] = 8, en place sans bruit. Lieu ordonné hors secteur : posés à 400 m de la
  courtine, dans les abords de la Vieille Porte. Six bâtiments dans ce secteur : rien n'y cache quatre cents
  hommes de jour, le rempart les voit à l'aube.
- **Archers du Conflans** : [5, 1] = 6, égarés, fatigue 1, entendus du rempart.
- **Lances du Trident** : [2, 1] = 3, égarées, fatigue 1, sur la route de Rosby à l'aube seulement. Personne
  n'est sorti par la porte de Fer avant leur arrivée.
- **Débarquement de Broome** : grève sans défenseur, hors de portée ; ce n'est pas l'attaque d'un quai, la phase
  d'assaut n'est pas ouverte par là. Deux forces noires de deux sièges sur la même route de nuit : le livret admet
  qu'ils s'entendent, pas de méprise.
- **Coureurs du Conflans** : restés à plus de 300 m, discrets (repérés à 250 m) : pas vus, pas de jet. Retouches
  « oui » sur `v-guet-dieux`, `v-scorpions-dieux`, `v-guet-lion`.
- **Réseau de Mysaria** : 6+ → [3, 2] = 5, rien de sûr. Retouche « non » sur `v-milice-3` reconduite jusqu'au
  tour 3 (aucun Noir n'a vu les barricades du marché aux poissons).

### Verts

- **Héraut de la Main à l'escadre du centre.** Reçu : une barque à torches sous bannière de paix n'est pas un
  brûlot. Ce qu'ils voient des ponts : 9+ compte et échelles ; 6–8 des hommes d'armes en nombre, sans compte ;
  5 ou moins rien. Jet [6, 2] = 8. Observation `mj` dans la vue des Verts. Corlys ne répond pas : la réponse
  appartient aux joueurs. La patrouille est posée derrière la porte de la Gadoue.
- **Helaena.** Pas de jet : le tirage de mise en place dit qu'elle ne peut pas monter. Alicent le rapporte tel
  quel. Le rejet prévu si ses enfants sont menacés reste secret.
- **Scorpions du Donjon Rouge masqués** : `cache: true`, posture sans le mot « batterie ». Aucun bonus de tir :
  le masque ne joue que sur ce que les Noirs en voient. À démasquer (retirer `cache`) dès qu'ils tirent.
- **Réserve du Guet, 2e bande**, sous les toits à la place des Trois-Seaux ; **Milice des guildes** aux barrages
  de la Vieille Porte (posture écrite sans le mot « barricade », pour que le calcul ne les montre pas à travers
  le rempart ; `barricades` noté sur le secteur).
- **Archers des Nerbosc** : le calcul les donnait « perdus de vue » à 640 m en plaine rase derrière le bélier ;
  observation corrigée à la main (`mj`).

### Phase

**L'approche est finie.** La ville est cernée sur toutes ses routes, les sommations sont faites, et la partie
s'arrête à la nuit du deuxième jour : un troisième tour de douze heures mangerait toute la journée d'assaut.
Tour 03 en phase `plan` (sans durée), « Deuxième jour, l'aube » ; l'assaut s'ouvrira au tour 04, heure par heure.
Attendre, parlementer ou tenir une trêve reste possible en assaut, tour par tour.
Horloge : corbeau parti au tour 1, reçu au tour 5, Vhagar au tour 7 (compte de l'outil, en tours).

### Défaut de la table à signaler

Deux `but` sont coupés à 600 caractères dans les feuilles (escadre du centre ; patrouille du Guet) : j'ai jugé
sur le texte reçu.

## Tour 03 — plan d'assaut, deuxième jour, l'aube (sans durée)

Rien ne bouge, aucun dé, aucune écriture dans la vérité. Les plans sont les feuilles `ordres/tour-03-*.json`
(phase `plan`) : 5 ordres pour Rhaenyra, 14 pour Daemon, 32 pour Otto.

- **Pas de plafond en phase plan** (livret ch. 13). Le dossier préparé marquait « INVALIDE : cinq au plus » les
  feuilles de Daemon et d'Otto : faux pour cette phase, tous les ordres comptent. Ses délais de commandement
  (« au tour suivant ») ne valent pas non plus pour un plan : chaque unité a son plan dès le début de l'assaut.
- **Vues non recalculées.** `outils/vues.mjs` compte douze heures pour un tour de plan et aurait fait perdre de
  vue ce qui a été reconnu cette nuit. Rien n'a changé : les vues du tour 2 restent valables. Au tour 4, relancer
  normalement (les retouches « oui » du tour 2 expirent alors : ces observations vieilliront d'une heure).
- **Signaux.** Les listes `signaux` des feuilles sont vides ; je retiens ceux que les ordres décrivent.
  Noirs : jet de flamme de Syrax en plein ciel (Vermithor brûle la porte des Dragons ; visible de toute la ville) ;
  bannière de la reine sur la Vieille Porte (Piper et Vance vers l'est par le chemin de ronde, Levées du Trident
  1re bande entrent, Caraxès devant la porte des Dragons ; visible à vue seulement) ; cor des Coureurs (alerte du
  nord ; à juger selon le vacarme). Verts : bannière rouge sur une porte (visible à vue : de la place des
  Trois-Seaux il faut un guetteur, à juger) ; trompe de ser Gwayne ; feu vert et fumée noire sur la tour de la Main
  (visibles de loin).
- **Fuite du roi « à la première alarme ».** Le livret tient : l'alarme au château n'est donnée que lorsqu'une
  porte de la ville tombe ou qu'un dragon brûle dans les murs. Alors seulement la préparation commence (2 tours,
  4 pour le roi), l'ordre étant tenu pour reçu (jurisprudence du tour 1). Dit aux Verts : la règle est publique.
  La « cache en ville » demandée correspond au résultat 6–8 du test de fuite ; elle ne se choisit pas d'avance.
- **Détachements.** Admis : un pion peut laisser une garde. Au tour 4, le Guet de la porte des Dieux se scinde
  (60 restent, pion nouveau `v-guet-dieux-garde`, mêmes valeurs ; 140 partent). Une batterie qui partage ses
  engins entre deux cibles tire sur chacune avec les seuls engins qui la visent.
- **Garde Royale en habits de valets, dix hommes en blanc** : sans effet de règle tant que la fuite n'est pas
  ouverte ; le drapeau `--garde-royale` vaudra pour le groupe du roi seulement.
- **Troisième corbeau.** L'horloge court depuis le tour 1 (reçu au tour 5, Vhagar au tour 7) : un nouvel oiseau
  n'y change rien.
- **Réponse d'Otto à la sommation** : le héraut part au tour 4 ; Otto reste à la tour de la Main.
- **Unités noires sans plan** (Escadre de tête, Celtigar, Escadre du fleuve, Lamarck 1 et 2, Marins armés,
  Fumée-des-Mers, barques, réseau) : elles tiennent et poursuivent leur ordre précédent.
- **Place des chefs au début de l'assaut** : Rhaenyra sur Syrax, Daemon sur Caraxès, Otto à la tour de la Main.

Tour 04 : phase `assaut`, « Deuxième jour, première heure ».

## Tour 04 — assaut, deuxième jour, première heure

### Ordres nouveaux et commandement

- Rhaenyra (Vermithor rejoint Syrax, ne brûle plus « à l'heure dite » mais sur sa seule parole ; Fumée-des-Mers
  au-dessus des quartiers du nord) : `voix` selon la table, effet immédiat. Daemon (Caraxès) : lui-même.
  Aucun messager ce tour. Chefs : Rhaenyra sur Syrax au-dessus de la plaine du nord, Daemon sur Caraxès devant
  la Vieille Porte, Otto à la tour de la Main (écrits dans les vues).
- **Otto donne l'alarme de sa propre voix : refusé**, comme aux tours 1 et 3 (ce qui est tranché reste tranché).
  L'alarme au château n'existe que par une porte tombée ou un dragon qui brûle dans les murs. Ses deux ordres du
  tour sont dépensés sans effet ; dit aux Verts.

### La Vieille Porte

- Caraxès intimide (action légère, aucune batterie à 350 m) : colère du secteur 1 contre les Noirs.
- Tests de moral, tous avec « dragon ennemi à vue » (−1) et l'abri du rempart ou des barrages (+1) :
  Milice des guildes (qualité 1 sous le dragon) [4, 6] = 10 pour 4 → **déroute** ;
  Guet de la Vieille Porte (voit Daemon en personne) [1, 6] = 7 pour 6 → ébranlé, quitte le parapet ;
  détachement du Guet de la porte des Dieux (idem) [3, 4] = 7 pour 6 → ébranlé, quitte la courtine.
- **Voisin en déroute à vue : un test par voisin qui lâche**, pour chaque troupe qui le voit.
  Fuite de la milice : Guet de la Vieille Porte [6, 5] = 11 pour 5 → **déroute** ; détachement [2, 1] = 3 → tient.
  Fuite du Guet de la Vieille Porte : détachement [5, 2] = 7 pour 4 (plus d'abri) → ébranlé une seconde fois,
  recule au second rang (fourche des Tonnelles), moral 4.
- **Reddition.** Je lis le chapitre 10 ainsi : seule une troupe en déroute peut se rendre ; l'offre de quartier
  remplace alors « sans issue ». Daemon l'a criée en personne (−2) : Guet de la Vieille Porte, seuil −1,
  [3, 4] = 7 → **se rend**, 200 prisonniers.
- **Un Guet rendu ouvre-t-il la porte ?** Hors livret, incertain : 8+. [1, 3] = 4 → non, vantaux barrés.
  *Règle retenue :* une garde qui se rend n'ouvre sa porte elle-même que sur 8+ ; sinon l'assaillant l'ouvre au
  tour suivant s'il tient le corps de garde et que personne ne le lui dispute.
- **Remparts sans défenseur** (ch. 8) : Frey et Piper franchissent en un tour, sans combat, fatigue +1 chacun
  (escalade). La porte n'est pas « tombée » tant qu'elle n'est pas ouverte : pas d'alarme au château ce tour.
- Les Archers du Conflans n'ont plus de cible au moment de tirer : pas de tir, pas de flèches comptées.
- **Réserve du Guet, 2e bande** : perçoit-elle à temps la perte du rempart ? Probable, 6+. [3, 4] = 7 → elle marche
  dans l'heure et finit le tour au pied de la courtine de l'est (la brèche la plus proche de la porte des
  Dragons, selon sa consigne). Elle n'a vu fuir personne en arrivant : pas de test.

### La porte des Dragons

- Distance réelle du bélier à la porte : 490 m, dont 350 sous les traits ; vingt minutes de marche, quarante de
  travail : le tour compte pour le bélier (le dossier comptait 1 630 m par les centres de secteurs).
- Archers des Nerbosc sur la batterie : 13 → 1 servant, test de moral [4, 1] = 5 → tient.
  *Règle retenue :* les pertes des servants ne retirent pas d'engin ; une batterie ébranlée ne tire pas.
- **Batterie partagée** (2 engins sur 6 contre le bélier) : tir à −2. Total 6, manqué.
- Bélier, rempart défendu : 1d6 = 6 → porte des Dragons à 4 points. Tir du Guet à +2 : 10 → 16 hommes.
  Pas de fatigue pour le service du bélier (ce n'est pas un combat du chapitre 7).
- Bannière rouge hissée (la porte craque).

### Le reste

- Héraut d'Otto : parti au début de l'heure, il atteint l'escadre avant que les échelles touchent le mur, remet
  la réponse, puis rentre (consigne : « si l'assaut est lancé, le héraut rentre ») avec la milice du port,
  avant que la Gadoue soit barrée. Sans dé.
- Fumée-des-Mers : `reconnait` quartiers du nord, Vieille Porte, porte des Dragons, posé puis retiré.
- Vues : l'observation `mj` des Archers des Nerbosc chez les Verts est rendue au calcul. La retouche « non » sur
  `v-milice-3` est prolongée sans terme (le réseau n'est pas un guetteur) ; à lever si un Noir voit ces barricades.
- Horloges : corbeau reçu au tour 5, Vhagar au tour 7. Pas de feu.

### À reprendre au tour 5

- Les Frey ouvrent la Vieille Porte en début de tour si rien ne leur dispute le corps de garde : porte tombée,
  alarme au château, signal de la bannière.
- La 2e bande monte contre les Piper sur la courtine (elle attaque un rempart par l'intérieur : escaliers, à
  juger). Si Daemon lui parle en personne, test de moral.
- Le détachement du Guet des Dieux est ébranlé : il n'attaque pas au tour 5.
- Le Guet de la Vieille Porte est prisonnier (`rendu`) sous la garde des Frey : son sort appartient aux joueurs.

## Tour 05 — assaut, deuxième jour, deuxième heure

### Commandement

- Rhaenyra → gens de Mysaria : la table donnait un cavalier par la porte des Dragons, alors fermée. Jugé : le
  messager passe à pied par les échelles de la Vieille Porte, puis traverse la ville tenue par l'ennemi
  (table du ch. 13) : 8+ arrive, 5–7 retardé, 4− pris. [6, 4] = 10 → arrivé en fin de tour ; l'ordre vaut au
  tour 6. Rhaenyra → Vermithor : voix. Daemon → Caraxès, Archers du Conflans : sous la main.
- Otto → garnison (fumée noire) : immédiat. Le signal est visible de toute la ville ; chaque troupe en fait ce
  que son plan dit du « repli général ». Les portes de la Gadoue et de Fer, la Levée des faubourgs et la Milice
  du port n'ont rien dans leur plan à ce signal : elles restent. Ser Gwayne, dont le plan dit « rentrer au
  château », apprend à la porte (la garnison a l'ordre en clair) qu'il doit rallier le Guet devant la barbacane.
- Otto → héraut vers Daemon : 3,3 km de rues amies, arrive à la Vieille Porte en fin d'heure, reçu par les Frey.
  Les `but` de trois ordres sont encore coupés à 600 caractères ; jugé et transmis sur le texte reçu.

### La Vieille Porte

- **Vermithor, Hugh le Marteau vénal** (jurisprudence du tour 1 : une semence vénale devant une proie facile,
  avec défense d'y toucher, désobéit sur 8+). [6, 2] = 8 → il brûle la 2e bande dans la rue : 30 hommes, feu
  niveau 1 à la Vieille Porte, colère 3 contre les Noirs, endurance 3/4, **alarme au château au tour 5**.
- Caraxès intimide (colère comptée par l'outil avant le feu). Daemon parle en personne au Guet :
  2e bande [3, 6] = 9 pour 5 → déroute ; détachement des Dieux [2, 1] = 3 → tient.
- **Erreur de ma part, laissée telle quelle** : j'ai lancé d'avance le test dû au feu de dragon sur la 2e bande,
  qui venait de rompre. [5, 6] = 11 : sans objet, mais l'outil a retiré 3 de moral une seconde fois (moral 0).
  Cela n'a rien changé à la suite : en déroute devant l'offre de Daemon (−2), elle se rendait à tout coup, à 3
  comme à 0. [1, 4] = 5 → se rend, 270 prisonniers. À l'avenir : pas de second test sur une troupe déjà en déroute.
- Détachement des Dieux, voisin en déroute à vue : [1, 3] = 4 pour 4 → tient ; il décroche en ordre au signal.
- Les Frey ouvrent la porte (personne ne la dispute) : Vieille Porte `ouverte`, écrite à la main faute de
  commande. Bannière hissée : Piper et Vance par le chemin de ronde (1 200 m sans opposition, une demi-heure),
  Levées du Trident 1re bande à la porte (ordre de discipline donné au plan : pas de jet de pillage).

### La porte des Dragons

- Le Guet part au signal dès le début de l'heure : rempart non défendu, bélier à 1d6 + 2 = 7 → porte enfoncée.
  Batteries des Dragons et des Dieux abandonnées, cordes coupées : `détruite`.
- Les Hommes d'armes de Daemon entrent en fin d'heure ; la marche vers la Fosse est pour le tour 6.

### Personnes et horloges

- Alarme au tour 5 : enfants et autres prêts au tour 7, le roi au tour 9 (écrit par `fin-de-tour`). L'ordre de
  fuir est tenu pour reçu (tours 1 et 3) pour le roi, Larys, Jaehaera, Maelor, Helaena ; pas pour les autres.
- Corbeau reçu ce tour ; Vhagar au-dessus de la ville au tour 7. Feu : jet au tour 6 (Vieille Porte, niveau 1,
  vent du nord, personne ne le combat).

### Vues

- `outils/vues.mjs` tient une batterie `détruite` pour hors jeu et laissait aux Noirs « en batterie » : corrigé à
  la main (`mj`) pour la porte des Dragons, que les Piper occupent. La 1re bande devant la barbacane n'est pas
  vue d'en haut par le calcul ; laissé ainsi.
- Rempart des Dieux vide : vu de Caraxès. Rempart du Lion : seulement « semble vide », des Lances à 1 500 m.

### À reprendre au tour 6

- Les prisonniers (470) sont sous la garde des Frey : leur sort appartient aux joueurs.
- Le héraut de la Main attend une réponse à la Vieille Porte.
- Les gens de Mysaria veillent sur le Donjon Rouge : un fait par tour, 6+.
- Portes des Dieux, du Lion et du Roi : fermées, barrées, sans défenseur.

## Tour 06 — assaut, deuxième jour, troisième heure

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra → Vermithor : voix. Rhaenyra → Escadre du fleuve : la table donne « barque, 47 min,
  dans le tour » depuis Syrax ; terrain ami (route de Rosby, puis la baie) : arrivé sans jet. L'escadre n'a que
  treize minutes de route sur vingt-trois : elle finit le tour à hauteur du port, rive sud, à plus de 350 m de
  la Gadoue, et mouille devant la porte du Roi au début du tour 7. Daemon → Levées du Trident 1re bande :
  cavalier, 1 400 m hors les murs, dix minutes, arrivé sans jet. Daemon → Voleur-de-Moutons : même secteur.
  Otto → Gwayne, Alicent : au château, immédiat.
- **Feu de la Vieille Porte** : cinquante minutes de travail comptent comme « on combat le feu ». Jet de l'outil
  1d6 −1 (vent +1, combattu −2) = 4 → niveau 1, inchangé. Les prisonniers qui aident : sans effet de règle.
  Pas de jet de pillage : ordre de discipline écrit.
- **Le vent tourne** (jet de l'outil) : ouest.
- **Hugh le Marteau** : ordre de rester haut, aucune occasion sous lui : pas de jet de vénalité.
- **Hommes d'armes de Daemon** à la Fosse aux Dragons : 950 m en montée, sans opposition, une demi-heure.
  Les gardiens n'ont pas de pion ; ils restent dedans, portes closes (plan d'Otto). Secteur `rhaenys` aux Noirs.
- **Gens de Mysaria** : 6+ juste, [4, 5] = 9 → personne n'est sorti du château. Ils ne voient que ce qui sort.
- **Voleur-de-Moutons** : `reconnait` Néra en amont, baraques du gué, porte du Roi, posé puis retiré.
- **Barricades de la barbacane** : montées en un tour par le Guet rallié, notées sur le secteur `donjon-rouge`
  faute de secteur propre aux rues d'accès. La condition d'Alicent (« un ennemi qui parle se présente ») n'est
  pas remplie : elle ne paraît pas. Le héraut d'Otto attend toujours chez les Frey.
- **Vhagar.** L'outil annonce son arrivée au tour 7 et demande de le poser. Posé à l'extrême nord de la plaine,
  haut, à 1 300 m du camp : il n'agit pas ce tour. Les Coureurs du Conflans le voient et sonnent le cor en fin
  d'heure : l'alerte du nord vaut pour les plans noirs dès le début du tour 7. Les guetteurs de la tour de la
  Main le voient aussi (un dragon de cette taille, par temps clair). L'observation des Noirs sur Vhagar, tenue à
  la main depuis le tour 1, est rendue au calcul.
- **Personnes** : enfants et autres prêts au tour 7, le roi au tour 9. Le premier test de fuite des enfants est
  dû au tour 7 (puis un tour sur deux).

### À reprendre au tour 7

- Vhagar agit. Plans noirs à l'alerte : Caraxès et Voleur-de-Moutons se rejoignent en hauteur au nord, Syrax
  s'écarte sous la garde de Caraxès, Vermithor couvre Syrax, les levées font face au nord, les chariots barrent
  la route royale. Hugh et Ulf sont vénaux : ils refusent tout duel contre un dragon plus gros.
- Test de fuite : Maelor ; Jaehaera et Helaena ; modificateurs selon les portes tenues, l'escadre sur le fleuve,
  les dragons en patrouille.

## Tour 07 — assaut, deuxième jour, quatrième heure

### Commandement

- Rhaenyra → Syrax (elle-même), Vermithor (voix). Daemon → Caraxès (lui-même), Levées de Viergétang (même
  secteur). Otto → Maelor (au château, immédiat).
- **Otto → Vhagar : aucun ordre ne joint un dragon en vol.** Sa consigne de repli : « que les feux et la bannière
  de la tour de la Main l'appellent ». Signal non convenu avec Aemond : probable, 6+, qu'il le lise comme un appel
  sur le château ; sinon il agit de lui-même et attaque le dragon le plus proche. [6, 6] = 12 → il vient au
  château, en ligne droite (un feu ne dit ni « par l'est » ni « à 300 m »), et tourne bas au-dessus.
  *Règle retenue :* un dragon ami sans ordre ne reçoit que des signaux visibles de loin, lus sur 6+.

### Le ciel

- **Hugh le Marteau, vénal** : refuse tout duel contre un dragon plus gros (livret, ch. 3). Pas de jet : Vermithor
  ne combat pas et suit Syrax vers l'est. Fumée-des-Mers rejoint Syrax (sa consigne).
- Caraxès seul au passage de Vhagar : harcèlement sans corps à corps (sa condition), sans effet de règle.
  Voleur-de-Moutons le rejoint en trois minutes. Vhagar est alors « bas et lent » sur le château : la condition
  écrite de Daemon (« le frapper par-dessus et par-derrière ») l'emporte sur « jamais au-dessus de la ville ».
- **Duel à portée d'une batterie** : une chasse est haute et ne s'expose pas, mais ici l'attaque se fait à moins
  de 350 m des tours. La batterie du château, démasquée, tire une salve sur le meneur (consigne d'Otto : une
  seule salve, tous ensemble). 2d6 + 1 = 9 → manqué. Pas de malus de surprise : la batterie attendait.
  *Règle retenue :* qui attaque un dragon tournant à moins de 350 m d'une batterie essuie une passe de tir.
- **Duel** Caraxès + Voleur-de-Moutons (2d6 + 14) contre Vhagar (2d6 + 15) : [1, 3] = 18 contre [6, 6] = 27,
  écart 9 → **Caraxès abattu, Vhagar indemne**. Survie de Daemon sur 10+ : [2, 1] = 3 → **mort**. Chute tirée
  parmi les voisins : rue de Fer, feu niveau 2, colère 4. `contre` : les Noirs (c'est leur dragon qui brûle le
  quartier ; règle retenue : la colère d'une chute va au camp du dragon tombé).
- **Ulf le Blanc, vénal**, seul à 800 m de Vhagar : 8+ il tient son poste. [3, 3] = 6 → il quitte la Fosse sans
  ordre et regagne la flotte.
- Endurances : Voleur-de-Moutons 2/3, Vhagar 3/4 (comptées par l'outil).

### À terre

- **Chef tué** (ch. 10) : test pour la troupe dont Daemon est le chef nommé, les Hommes d'armes de Daemon, qui
  l'ont vu tomber de la Fosse. [4, 4] = 8 pour 6 (dragon ennemi à vue) → ébranlés, reculent d'un passage : ils
  quittent la Fosse pour la place derrière la porte des Dragons. Pas de test pour les autres troupes de l'ost.
- Levées de Viergétang : à la Vieille Porte en fin d'heure, ordre de discipline écrit, pas de jet de pillage.
  Le feu y est combattu ; pas de jet de feu aux tours impairs.
- Escadre du fleuve au mouillage devant la porte du Roi.
- Gens de Mysaria : [3, 2] = 5 → rien de sûr.

### Personnes

- **Fuite des enfants** (prêts au tour 7). Groupe : Maelor, Jaehaera et Helaena (le plan la met avec sa fille).
  Otto ordonne de se cacher en ville sans tenter les murs : je n'ai donc pas compté le −2 des portes surveillées,
  et un 9+ aurait valu « cachés en ville ». Pas de −2 de patrouille : plus aucun dragon noir sur la ville à ce
  moment. Pas de +3 (Larys reste avec le roi), pas de +1 (Garde Royale réservée au groupe du roi, tour 3).
  2d6 − 1 : [1, 2] = 2 → arrêtés en chemin, revenus au château. Prochain test au tour 9.
  (J'avais passé `--cache-dans culpucier` à l'outil sans que l'ordre nomme ce quartier ; sans effet, le jet a échoué.)
- Le roi : prêt au tour 9.

### Conséquences à tenir

- **Daemon est mort** : −8 à la victoire, Caraxès −6. Noté dans la vérité (`daemon`).
- **Le siège « Daemon » n'a plus de chef.** Le livret ne dit rien. Décision : les capitaines de l'ost tiennent
  le plan ; le siège peut encore donner ses deux ordres par tour, au nom du conseil des capitaines, depuis le
  camp du nord (`chefs.daemon` posé au camp), tous par messager sauf dans le secteur du camp. À confirmer par la
  table.
- La batterie du château est démasquée (`cache` à retirer : fait par la posture ; le drapeau reste à ôter).
- Vhagar est sur la carte depuis la fin du tour 6 : le message « VHAGAR ARRIVE » de `fin-de-tour` est sans objet.
- Correction : le drapeau `cache` de la batterie du château est retiré de la vérité dès ce tour.

## Tour 08 — assaut, deuxième jour, cinquième heure

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra → Vermithor, Aile-d'Argent : voix. Siège « Daemon » (capitaines, au camp du nord,
  décision du tour 7 ; le dossier le plaçait rue de Fer, là où le prince est tombé) : → Voleur-de-Moutons, même
  secteur ; → Piper et Vance, cavalier par la route royale, 2 km amis, un quart d'heure, arrivé sans jet.
  Otto → Vhagar, Guet des Dragons : au château, immédiat.
- **Vermithor et Aile-d'Argent** : la condition (Vhagar à plus de 350 m de toute batterie) n'est pas remplie ;
  pas de combat, donc pas de question de vénalité ce tour. Rappel : Hugh et Ulf refusent tout duel contre plus gros.
- **Vhagar se pose, puis repart.** La consigne d'Otto : reprendre l'air dès qu'un dragon ennemi revient « à
  moins d'une lieue ». La lieue de cette partie vaut environ 1,5 à 2 km (le camp « à une lieue des murs »).
  Vermithor et Aile-d'Argent prennent leur garde à 1,7 km : jugé rempli, sans dé. Vhagar ne se pose que le temps
  de prendre la consigne (Aemond l'a désormais de vive voix) ; aucun repos compté, endurance 3/4.
- **Voleur-de-Moutons** posé, au repos (premier tour sur deux).
- **Piper et Vance** aux issues de la Fosse : sans opposition.
- **Guet de la porte des Dragons** : un secteur au feu niveau 2 est infranchissable ; il ne peut ni entrer ni
  fouiller. Posé en cordon dans le quartier de la mer (lieu de l'ordre). Une demi-heure de travail avec les
  habitants : compté « on combat le feu ».
- **Feux** (jets de l'outil, vent d'ouest +1, combattus −2) : Vieille Porte 1d6 −1 = 0 → éteint. Rue de Fer
  1d6 −1 = 5 → **niveau 3** : quartier perdu, colère 6 contre les Noirs, +1 chez les voisins. Pas de propagation.
  Le corps de Daemon et la carcasse de Caraxès sont dans l'embrasement : hors d'atteinte pour de bon.
- **Émeute** (ch. 12, colère 6) : pion `foule-rue-fer`, 500, qualité 1, moral 6, mêlée 1, camp « peuple »,
  levé en fin de tour et posé sur la colline de Rhaenys. Il attaque au tour 9 la troupe noire la plus proche :
  les Piper et Vance à la Fosse. Fiche portée par ses `ecarts` (le type « foule » n'existe pas). Une seule
  émeute par secteur tant que la foule existe (`emeute_levee_au_tour`).
- **Gens de Mysaria** : [2, 1] = 3 → **renseignement faux**, annoncé avant le jet : le roi serait sorti en litière
  avec le Guet vers la rue de Fer. Écrit tel quel dans la vue des Noirs (`mj`), sans signe distinctif. À retirer
  ou corriger quand un fait juste le remplacera.
- **Personnes** : roi prêt au tour 9 ; second test des enfants possible au tour 9.
- `fin-de-tour` répète « VHAGAR ARRIVE au tour 7 » : sans objet.

### À reprendre au tour 9

- Combat : la foule contre les Piper et Vance (passage à juger : place devant la Fosse, « ouvert », ou les rues
  qui montent de la rue de Fer). Combat de rue dans les murs : colère +1 contre l'attaquant.
- Tests de fuite dus si Otto les maintient : groupe du roi (Aegon, Larys, Garde Royale), enfants.

## Tour 09 — assaut, deuxième jour, sixième heure

- **Commandement.** Rhaenyra → Fumée-des-Mers (voix), Escadre de tête (sous Syrax, même secteur). Capitaines de
  l'ost (camp du nord) → Hommes d'armes de Daemon : cavalier, terrain ami, arrivé ; → Piper et Vance : dernier
  tronçon dans un secteur où l'on se bat, 5+ : [5, 2] = 7, arrivé à la mi-tour. Otto → Larys, Alicent : au château.
- **Émeute contre les Piper et Vance.** Passage « rue » (les porches et les rues qui montent de la rue de Fer),
  140 engagés de chaque côté : rapport 0,25, échec d'office. Foule −28, Piper −3, fatigue 2. Moral de la foule :
  [6, 5] = 11 pour 6 → déroute ; sans chef, elle ne se rallie pas : pion dispersé, hors jeu.
  L'outil a compté le « combat de rue » contre l'attaquant, donc contre le « peuple » : sans objet, annulé à la main.
  Proclamation criée par les Piper à la mi-tour (ch. 12) : colère de la colline de Rhaenys −1 → 0.
  *Règles retenues :* une foule en déroute est dispersée pour de bon ; un secteur ne lève une seconde émeute que si
  sa colère retombe sous 6 puis y remonte (la rue de Fer reste à 6, embrasée : pas de nouvelle foule, malgré le
  rappel de `fin-de-tour`).
- **Hommes d'armes de Daemon** : l'état « ébranlé » ne dure que le tour qui suit ; remis « en ordre », ils montent.
- **Fumée-des-Mers** : reconnaissance haute (rue de Fer, quartier de la mer, porte de Fer), pas de tir, Vhagar ne
  sort pas du château (consigne d'Aemond). Il ne peut rien trouver : le renseignement du tour 8 était faux. Le
  cordon du Guet est rendu visible d'en haut (posture). L'observation fausse sur le roi passe à « douteux » dans
  la vue des Noirs : leur propre reconnaissance ne la confirme pas.
- **Débarquement de Celtigar** : grève sans défenseur, hors de portée ; sans jet.
- **Vermithor, Aile-d'Argent** : condition non remplie, pas de combat. Vhagar ne se repose pas (dragons à 1,7 km).
  Voleur-de-Moutons : deux tours de repos, endurance 3/3.
- **Fuite du roi** (prêt au tour 9) : Larys +3, roi alité −2, Garde Royale +1 (tour 3), dragon noir au-dessus de
  la ville −2 (Fumée-des-Mers cherchait précisément une litière). Pas de −2 des portes : Otto ordonne de ne
  franchir ni mur ni fleuve (tour 7). [6, 6] = 12. L'outil écrit « sorti de la ville » ; par la même jurisprudence,
  compté **caché en ville**, au marché aux poissons, `cache`. Le roi et Larys ne sont plus au Donjon Rouge.
- **Enfants** (second test, deux tours après le premier ; ils ne suivent que si le roi passe) : enfant −1,
  dragon −2 : [2, 3] − 3 = 2 → arrêtés, revenus à Maegor. Prochain test au tour 11.
- **Parlementaire d'Alicent** : reçu par Corlys, sans réponse. Ce qu'il voit de jour : probable 6+ compte et
  échelles. [1, 6] = 7 → plus d'un millier d'hommes, des échelles.
- **Gens de Mysaria** : [1, 3] = 4 → rien de sûr. Ils n'ont pas vu sortir le roi.
- **Vent** (jet de l'outil) : il tourne… à l'ouest, inchangé. Pas de jet de feu (tour impair) ; la rue de Fer
  est au niveau 3.

### À reprendre au tour 10

- Jet de feu de la rue de Fer (niveau 3, vent d'ouest : sous le vent, la porte de Fer).
- Le roi caché : trouvable par le réseau (un fait par tour, 6+) ; les Noirs ne tiennent pas le marché aux poissons.
- Trois offres vertes sans réponse (héraut à la Vieille Porte, trêve jusqu'à midi, trêve jusqu'à l'aube).

## Tour 10 — assaut, deuxième jour, septième heure

Aucun combat, aucune perte. Deux dés hors livret.

- **Commandement.** Rhaenyra → Escadre du centre : barque, mi-tour, terrain ami, arrivé ; le canot va à la porte
  de la Gadoue, qui prend le message sans ouvrir (plan d'Otto : « personne n'ouvre à un héraut »). Les termes
  parviennent à Otto en fin d'heure. Rhaenyra → capitaines du prince : **dragon messager**, Fumée-des-Mers (Addam,
  loyal : transmis fidèlement), posé au camp, aucune batterie à portée ; c'est son action lourde : endurance 3/4,
  écrite à la main faute de commande. Capitaines → Hommes d'armes de Daemon, Coureurs : cavaliers, terrain ami.
  Otto → Vhagar : au château. Otto → Guet des Dragons : estafette, dix minutes.
- **Vhagar posée et au repos** (premier tour sur deux), malgré Vermithor et Aile-d'Argent : nouvelle consigne.
  Leur condition d'attaque (Vhagar hors de portée de toute batterie) n'est pas remplie. Un dragon posé ne
  s'attaque que par une troupe au contact (ch. 9). Les Noirs le voient posé depuis la baie (observation `mj`,
  à rendre au calcul quand il reprendra l'air).
- **Sommation des gardiens de la Fosse** : improbable, 10+. [3, 5] = 8 → ils se taisent. *Règle retenue :* une
  sommation aux gardiens ne se rejoue que si la situation change (assaut de la Fosse, chute du château, feu).
- **Coureurs en ville** : quarante dans le rempart du levant, onze minutes de reconnaissance seulement. Les
  sinistrés n'ont rien vu, et pour cause (renseignement faux du tour 8). Les vingt vedettes du nord ne sont pas
  un pion à part.
- **Gens de Mysaria** : [1, 3] = 4 → rien de sûr. Ils guettent les sorties du château, pas la ville : le roi
  caché ne se trouve que sur un ordre de le chercher.
- **Feu** (jet de l'outil) : rue de Fer, niveau 3, plus combattue, vent d'ouest : 1d6 + 1 = 7 → gagne le voisin
  sous le vent, la porte de Fer, niveau 1 (colère 2 contre les Noirs ; tir du rempart à −2 dans la fumée).
- Piper et Vance : une demi-heure à mi-pente n'est pas un tour de repos complet ; fatigue 2 inchangée.
- Personnes : roi et Larys cachés au marché aux poissons ; enfants : prochain test au tour 11.

### À reprendre au tour 11

- Vhagar : second tour de repos → endurance 4/4 s'il reste posé.
- Feu : pas de jet (tour impair). Porte de Fer niveau 1, rue de Fer niveau 3.
- La reine a posé quatre conditions ; « le roi se montre sur la courtine » ne peut pas être remplie : il n'y est plus.

## Tour 11 — assaut, deuxième jour, huitième heure

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra → Vermithor, Aile-d'Argent : voix. Capitaines → Voleur-de-Moutons : même secteur ;
  → Levées du Trident 2e bande : cavalier, un quart d'heure, arrivé. Otto → Alicent, Garde Royale : au château.
- **Trêve.** Rhaenyra a proposé (tour 10), Alicent accepte les quatre conditions (tour 11) : la trêve existe,
  jusqu'au crépuscule. Bannière blanche sur la tour de la Main. Notée dans la vérité (`treve`). L'arbitre ne la
  fait pas respecter : il constate qui la rompt.
- **Le « roi » sur la courtine est un leurre** (litière et Garde Royale). Les seuls yeux noirs sont à plus de
  1 200 m (Escadre du centre, Aile-d'Argent) : personne ne peut voir qui est dans une litière à cette distance.
  Sans dé. Aux Noirs : « une litière entourée de manteaux blancs », rien de plus.
- **Un ordre ne commande que le pion qu'il nomme.** L'ordre à Alicent promettait que « la milice du port et le
  Guet de la porte de Fer combattent l'incendie ». Le Guet de la porte de Fer le fait de lui-même, dans son propre
  quartier qui brûle ; la Milice du port, à un secteur de là, ne marche pas sans ordre à elle.
- **Fuite des enfants** (troisième test, tour 11) : Maelor et Jaehaera seuls (l'ordre ne nomme plus Helaena).
  Enfant −1 ; Garde Royale +1 : ma réserve du tour 3 (« pour le groupe du roi seulement ») tenait à ce que la
  Garde escorte le roi ; il est parti, et cet ordre-ci est donné à la Garde pour couvrir les enfants. Pas de
  dragon noir au-dessus de la ville. [5, 2] = 7 → cachés en ville, marché aux poissons, `cache`.
- **Gens de Mysaria** : [3, 4] = 7 → juste. Ils guettent les sorties du château : ils ont vu sortir les deux
  enfants par la poterne du fleuve et les ont perdus. Écrit dans la vue des Noirs (`mj`) sur Maelor et Jaehaera.
- **Vhagar** : second tour de repos, endurance 4/4. **Vermithor** : posé, premier tour de repos (3/4).
  **Voleur-de-Moutons** : posé près de lui, 3/3.
- **Levées du Trident, 2e bande** : scindées (300 au feu, pion `n-levees-2` ; 150 à la porte, `n-levees-2-garde`).
  Arrivées en fin d'heure : pas encore « on combat le feu ». La rue de Fer (niveau 3) est infranchissable : elles
  travaillent depuis la colline de Rhaenys.
- Pas de jet de feu (tour impair). Rue de Fer 3, porte de Fer 1.

### À reprendre au tour 12

- Jets de feu : rue de Fer (combattue par les levées noires si elles y restent toute l'heure), porte de Fer
  (combattue par son Guet).
- Le crépuscule : la partie s'arrête « à la nuit du deuxième jour » (ch. 15). L'aube était au tour 4 ; douze
  heures de jour mènent à la fin du tour 15. Tour 16 = la nuit : fin de partie, sauf décision de la table.

## Tour 12 — assaut, deuxième jour, neuvième heure

Aucun combat, aucune perte. Deux dés hors livret.

- **Commandement.** Rhaenyra → gens de Mysaria : à pied par la Vieille Porte puis jusqu'à Culpucier, sous le
  château : secteur tenu par l'ennemi, 8+ : [2, 5] = 7 → **retardé d'un tour** (arrive fin du tour 13, vaut au
  tour 14). Dans la vue des Noirs : « en route ». Rhaenyra → barques : barque, mi-tour, arrivé. Capitaines →
  Lances du Conflans : cavalier par le large, mi-tour, arrivé ; → Coureurs : arrivé en vingt-cinq minutes, puis
  77 minutes de route : ils finissent le tour à la grande place. Otto → Alicent : au château ; → Milice du port :
  estafette, dix minutes.
- **Gens de Mysaria** (ancien ordre, guetter les sorties du château) : [4, 5] = 9 → juste : rien n'est sorti,
  la litière est rentrée. Ils ne cherchent pas encore les enfants.
- **Trêve.** Personne ne la rompt. Les piquets de lances devant les portes du couchant ne sont vus de personne
  (remparts vides). Les barques devant le port restent hors de portée d'arc et font le blocus, que la trêve
  maintient : le Guet de la Gadoue ne tire pas. Les Coureurs en ville ne croisent aucun Vert.
- **Feux** (jets de l'outil, vent d'ouest +1, combattus −2). Rue de Fer, combattue toute l'heure par les levées
  noires (et une demi-heure par la Milice du port) : 1d6 − 1 = 1 → **niveau 2**. Porte de Fer, combattue par
  son Guet : 4 → niveau 1, inchangé. Le vent ne tourne pas.
- **Vermithor** : deux tours de repos, endurance 4/4. Vhagar reste posée, 4/4.
- **Lances du Conflans** : un seul pion, posé au faubourg du Lion ; les trois piquets sont dans son `lieu`.
- **Erreur corrigée** : la seconde dépêche des Noirs citait la solution de repli d'Alicent (« si la reine
  refuse… »), qui est une condition d'ordre adverse et n'a pas été dite. Phrase retirée du fichier après coup ;
  si la table l'a déjà jouée, les Noirs l'ont lue.

### À reprendre au tour 13

- Enfants : nouveau test possible au tour 13 seulement s'ils tentent de quitter la ville.
- Pas de jet de feu (tour impair). Rue de Fer 2 (toujours infranchissable), porte de Fer 1.
- Fin de partie « à la nuit du deuxième jour » : fin du tour 15, à confirmer par la table.

## Tour 13 — assaut, deuxième jour, dixième heure

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra → Escadre du centre : barque, mi-tour, arrivé ; le héraut crie la réponse sous la
  muraille de mer, sans tir. Rhaenyra → Syrax : elle-même. Capitaines → Piper et Vance : cavalier, vingt-cinq
  minutes ; → Levées de Harrenhal : au camp. Otto → Guet et scorpions de la porte de Fer : estafette par le
  quartier de la mer (la rue de Fer, niveau 2, est infranchissable), vingt minutes, arrivée.
- **Messager de la reine aux gens de Mysaria** (retardé au tour 12) : arrivé en fin de tour 13. L'ordre de chercher
  les enfants vaut au tour 14.
- **Gens de Mysaria** (ancien ordre) : [1, 2] = 3 → **faux**, annoncé avant le jet : une barque attendrait les
  enfants sous la porte du Roi. Écrit sans marque dans la vue des Noirs (`mj`, sur Maelor et Jaehaera).
  Aux Noirs j'ai dit ce que leurs propres hommes savent : l'Escadre du fleuve, mouillée devant, n'a rien vu.
- **Coureurs** : dans la rive de la Néra en fin de trajet, vingt minutes de guet. Les enfants sont `cache` dans
  le marché aux poissons, un autre secteur : pas trouvés. Les trois portes du couchant, vues du dedans : barrées,
  sans garde. Ils voient de loin les barricades du marché aux poissons (posture « derrière les barricades ») :
  la retouche « non » sur `v-milice-3` peut être levée ; laissée en place tant que le calcul ne les montre pas
  autrement que par le réseau.
- **Syrax** au-dessus de la grève de Rosby, haute, à 580 m de la porte de Fer : pas de tir (trêve, et hors de
  portée). Piper et Vance à couvert : une demi-heure, pas un tour de repos complet.
- Trêve : tenue par tous. Pas de jet de feu (tour impair) ; rue de Fer 2, porte de Fer 1, toutes deux combattues.

### À reprendre au tour 14

- Jets de feu (tour pair).
- Réseau : nouvel ordre (chercher les enfants au marché aux poissons) : un fait, 6+ ; juste = la maison où ils sont.
- Le crépuscule tombe à la fin du tour 15 : la trêve finit alors, et le livret y arrête la partie.

## Tour 14 — assaut, deuxième jour, onzième heure

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra (sur Syrax, au-dessus de la grève de Rosby) → Vermithor : voix. → Aile-d'Argent,
  en vol au-dessus de la baie : la table donne « mi-tour » ; retenu, de dragon à dragon, à vue. Les deux ordres
  sont « au signal convenu » (la flamme de Syrax, nuit tombée, trêve finie) : rien ne part ce tour.
  Capitaines → Lances du Conflans : cavalier par le large, mi-tour ; → Coureurs : par la Vieille Porte et la
  ville vide, fin de tour. Otto → Alicent : au château ; → Milice du port : estafette.
- **Gens de Mysaria**, nouvel ordre (chercher les enfants) : [6, 1] = 7 → **juste** : ils ont la maison. Écrit
  dans la vue des Noirs (`mj`), avec la position, à la place du faux bruit de barque du tour 13.
  Le roi est dans le même secteur, une autre maison : non demandé, non trouvé.
- **Envoyés d'Alicent au môle royal** : reçus par Corlys (ordre de la reine du tour 13 : recevoir et prévenir).
  La reine, prévenue, n'a pas d'ordre d'y venir : pas de conditions dites. Ce qu'ils voient de près, de jour :
  le compte déjà connu (plus d'un millier, échelles), sans dé. La solution de repli écrite dans l'ordre vert
  (« si elle refuse la nuit… ») n'a pas été dite et n'est pas rapportée aux Noirs.
- **Lances du Conflans** : réserve et piquet étendus sur la berge sous la porte du Roi (secteur des baraques du
  gué). Rien n'y vient : la barque n'existait pas.
- **Milice du port** : reste au feu jusqu'au couchant (tour 15).
- **Feux** (jets de l'outil, combattus, vent d'ouest) : rue de Fer 4 → niveau 2 ; porte de Fer 4 → niveau 1.
- Trêve tenue par tous. Vhagar posée 4/4, Vermithor 4/4, Voleur-de-Moutons 3/3, Aile-d'Argent 3/3, Syrax 3/3,
  Fumée-des-Mers 3/4.

### À reprendre au tour 15

- Dernière heure de jour. La Milice du port quitte le feu au couchant ; le Guet de la porte de Fer remonte sur
  son rempart. Pas de jet de feu (tour impair).
- La trêve et, selon le livret, la partie finissent à la tombée de la nuit, fin du tour 15. Si la table poursuit
  de nuit : le signal de Syrax, les vénaux (Hugh et Ulf refusent tout duel contre plus gros ; Vhagar posé n'est
  attaquable que par une troupe au contact, ch. 9 ; « brûler un point » sur la cour est à juger), et les malus de nuit.

## Tour 15 — assaut, deuxième jour, douzième heure : la nuit tombe

Aucun combat, aucune perte. Un dé hors livret.

- **Commandement.** Rhaenyra → Escadre du centre : barque, mi-tour ; le héraut crie les conditions sous la muraille
  de mer, sans tir. Capitaines → Voleur-de-Moutons : cavalier par le nord-est, mi-tour (ordre « au signal ») ;
  → Coureurs : fin d'heure, ils ne bougent pas encore. Otto → Vhagar, Gwayne : au château.
- **Aucun signal de Syrax** : il est prévu « la nuit tombée et la trêve finie » ; la nuit ne tombe qu'à la fin de
  l'heure. Les trois dragons n'ont pas bougé.
- **Gens de Mysaria** : [2, 4] = 6 → juste : les enfants sont toujours dans la maison.
- **Milice du port** : quitte le feu au couchant, seconde ligne des barricades de l'est. Le Guet de la porte de
  Fer remonte sur son rempart. Pas de jet de feu (tour impair) ; le vent ne tourne pas. Rue de Fer 2, porte de Fer 1.
- **La trêve a été tenue par les deux camps jusqu'à son terme.** Le leurre de la litière n'a pas été éventé.

### Fin de partie (livret, ch. 15)

« La partie s'arrête […] à la nuit du deuxième jour. » L'aube du deuxième jour était le tour 4 ; la douzième
heure de jour est ce tour 15. Je lis « à la nuit » comme la tombée de la nuit, par analogie avec le moment
« Premier jour, la nuit » du tour 2 : **la partie s'arrête à la fin du tour 15.** Je l'avais signalé à la table
aux tours 11 à 14 sans réponse ; faute de décision contraire, la règle s'applique.

Score (`outils/resoudre.mjs score --daemon-perdu`) :

| Élément | Points |
|---|---|
| Donjon Rouge tenu | 0 (non pris) |
| Personnes prises | 0 (roi et enfants cachés en ville, les autres au château) |
| Trésor | 0 (muré au château, moitié présente) |
| Dreamfyre prise vivante | 0 (Fosse cernée, non ouverte) |
| Caraxès perdu | −6 |
| Daemon tué | −8 |
| Secteurs au feu niveau 3 | 0 (la rue de Fer est retombée à 2) |
| Colère contre les Noirs (somme 11) | −2 |
| Pertes noires (19 hommes) | 0 |
| Vhagar revenu et maître du ciel | 0 — voir ci-dessous |
| **Total** | **−16 → ÉCHEC** |

**« Vhagar maître du ciel » : non compté.** Vhagar est revenu, intact, et a tué Caraxès ; mais il est resté sous
ses scorpions, posé par trêve, pendant que cinq dragons noirs volaient librement sur la baie, Rosby et le nord.
Il tient le ciel du château, pas celui de la ville. Le compter (−10) donnerait −26 : l'issue est la même.

Les prisonniers du Guet (470) n'entrent pas dans la table de victoire.

### Si la table décide de jouer la nuit

Points à trancher d'avance : la durée (jusqu'à quelle heure) ; le signal de Syrax (visible de toute la ville) ;
Hugh et Ulf, vénaux, refusent tout duel contre un dragon plus gros et « obéissent tant que les Noirs gagnent » ;
un dragon posé ne s'attaque que par une troupe au contact (ch. 9), « brûler un point » sur la cour reste à
juger, sous la salve des huit scorpions ; malus de nuit (tir −2, scorpions −2, marche 8+ sans guide) ; la
maison des enfants, connue des Noirs, est derrière les barricades de la Levée des faubourgs.
Le score ci-dessus serait alors refait à la fin.

## Tour 16 — assaut, deuxième jour, la nuit, première heure

### La partie continue de nuit

Au tour 15 j'ai arrêté la partie selon le chapitre 15, « sauf si la table décide de jouer la nuit ». Les trois
sièges ont rendu des feuilles pour le tour 16, dont celle de la reine (humaine) après lecture de cette fin : je
tiens la décision pour prise. **La nuit se joue, heure par heure, jusqu'à ce que la table arrête ou qu'une autre
condition de fin tombe** (Donjon pris ou rendu, les Noirs renoncent, Rhaenyra tuée ou prise). Le score du tour
15 (−16) est caduc ; il sera refait à la fin.

Règles de nuit appliquées : tir et scorpions −2 ; colonne sans guide à demi-vitesse, 8+ ou elle s'égare d'un
secteur (éclaireurs dispensés, tour 2) ; un feu ou une flamme en plein ciel se voit de toute la ville.
Les vues restent calculées aux portées de jour, faute de réglage de nuit dans l'outil : à surveiller.

### Commandement

- Syrax donne le signal elle-même : visible de tous, les trois ordres « au signal » partent.
- Rhaenyra → gens de Mysaria : ville tenue par l'ennemi, 8+ : [5, 4] = 9, arrivé en fin de tour ; vaut au tour 17.
- Capitaines → Frey : cavalier, un quart d'heure ; → Lances du Conflans : « dès que la voie est ouverte », en attente.
- Otto → envoyés Hightower : sa condition (« si l'assaut commence, ils rentrent ») joue dès la première minute :
  réponse non portée. Otto → garnison : au château.

### Le coup de nuit sur Vhagar

- **Attaquer un dragon posé avec des dragons** : le livret ne donne que la troupe au contact (ch. 9). Retenu :
  c'est un duel, et le dragon surpris au sol donne +2 à l'assaillant (comme une attaque par surprise, ch. 7).
- **Vhagar en l'air à temps ?** Aemond en selle, guetteurs doublés, signal visible : probable, 6+. [1, 3] = 4 →
  **pris au sol**.
- **Les vénaux.** Au tour 7 Hugh avait refusé un duel en plein ciel sans jet. Ici la proie est clouée au sol :
  je n'applique pas le refus d'office, je le joue : 8+ il va au bout. Hugh [5, 3] = 8 → **il plonge**.
  Ulf [3, 1] = 4 → il reste haut. Orties (loyale) suit Vermithor, selon sa consigne.
- **Scorpions du château** : plus de consigne de salve unique ; une passe par dragon qui agit bas, de nuit −2.
  Vermithor 2d6 − 2 = 5, Voleur-de-Moutons 2d6 − 1 = 8 : manqués.
- **Duel.** L'outil n'a pas de modificateur : jeté en `--essai` (dés inscrits aux tirages), puis appliqué à la
  main avec le +2 annoncé. Vermithor + Voleur-de-Moutons [5, 5] + 14 + 2 = 26 ; Vhagar [2, 5] + 15 = 22.
  Écart 4 → **Vhagar prend 2 blessures et rompt**. (Sans le +2 l'outil lisait « indécis » et a jeté deux dés de
  blessure : sans objet, écartés.) Écrit à la main : Vhagar blessures 2, feu 3, endurance 2/2 ; Vermithor 3/4 ;
  Voleur-de-Moutons 2/3. Vhagar reste dans sa cour, sous les scorpions (consigne d'Otto).
- Pas de jet de sur-incendie pour Hugh : son action lourde du tour est dépensée par le duel.

### À terre

- **Frey**, marche de nuit sans guide : [2, 4] = 6 → égarés d'un secteur : grande place au lieu des rues du
  couchant. La porte du Roi reste barrée.
- **Coureurs** autour de la maison (éclaireurs, guidés à l'arrivée par les gens de Mysaria) : 6+ pas vus,
  [2, 6] = 8. Ils n'ont l'ordre que de regarder tant qu'on ne déplace pas les enfants.
- **Gens de Mysaria** : [1, 3] = 4 → rien de sûr.
- **Feux** (jets de l'outil). Rue de Fer, combattue par les levées noires : 1 → **niveau 1**. Porte de Fer, plus
  combattue : 7 → **niveau 2** (colère 3 contre les Noirs) : infranchissable, porte comprise. Le Guet de la
  porte de Fer sort plutôt que de perdre un homme sur dix (consigne d'Otto : pas de manteaux d'or brûlés pour
  une porte) et se replie sur les barricades de l'est ; ses scorpions sont abandonnés (`détruite`).

### À reprendre au tour 17

- Gens de Mysaria : nouvel ordre (guider les Coureurs ; saisir les enfants seulement si on les déplace).
- Frey : reprendre leur route (nouveau jet de nuit). Lances : attendent la porte du Roi.
- Vhagar : 2 blessures sur 5 ; posé hors repos (posture « blessé »). Pas de jet de feu (tour impair).

## Tour 17 — assaut, deuxième jour, la nuit, deuxième heure

Aucun combat, aucune perte. Quatre dés hors livret.

- **Commandement.** Rhaenyra (Syrax au large, baie) → Vermithor, Aile-d'Argent : même secteur. Capitaines → Frey :
  cavalier par la porte des Dragons et les rues vides, trente-cinq minutes ; → Lances : par le large, trente-cinq
  minutes. Otto → Vhagar, scorpions : au château.
- **Deux ordres « immédiatement » qui se croisent** : Vhagar fuit, Vermithor replonge. Qui est le premier ?
  7+ Vhagar a quitté la cour. [3, 6] = 9 → **parti avant le piqué**.
- **Vu partir ?** Nuit, bas, sans feu : incertain, 8+. [6, 2] = 8 → **vu** : pas de piqué sur le leurre, donc pas
  de salve des scorpions (qui auraient tiré éclairés, sans malus de nuit) et pas d'occasion de sur-incendie.
- **Poursuite.** En plein ciel c'est un duel contre un dragon plus gros : Hugh et Ulf refusent d'office (livret,
  et précédent du tour 7 ; le jet du tour 16 ne valait que pour une proie clouée au sol). Orties a pour consigne
  de ne jamais y aller seule. Ulf suit de haut jusqu'à la Néra et dit par où : suivre n'est pas combattre.
  Vhagar quitte la carte (posture « absent »), vers l'ost du roi ; Otto : « ne pas revenir sans l'ost ».
  Pas d'action lourde, pas d'endurance dépensée.
- **Frey** : un habitant pour guide ? Probable, 6+. [2, 3] = 5 → personne n'ouvre ; halte sur la grande place,
  dix hommes en reconnaissance (leur consigne).
- **Lances du Conflans** : l'escalade demande des échelles (ch. 8) ; vingt-cinq minutes pour en faire de fortune.
  Le rempart de la porte du Roi, sans défenseur, se franchira en un tour : au tour 18.
- **Gens de Mysaria** : [1, 2] = 3 → **faux**, annoncé avant le jet : un enfant emmené seul vers la Gadoue. Écrit
  dans la vue des Noirs, à côté de ce que leurs Coureurs voient (personne n'est sorti). Le réseau n'agit pas :
  son ordre est de saisir si on déplace les enfants, et rien n'a bougé.
- Coureurs toujours cachés : retouche « non » reconduite pour le tour 17. Pas de jet de feu (tour impair) :
  porte de Fer 2, rue de Fer 1.
- **Score** : Vhagar est parti ; « Vhagar revenu et maître du ciel à la fin » ne peut plus jouer s'il ne revient pas.

### À reprendre au tour 18

- Jets de feu (tour pair) ; vent (tour multiple de 3).
- Escalade de la porte du Roi par les Lances, sans défenseur.
- Frey : s'ils marchent sans guide, jet de nuit.

## Tour 18 — deuxième jour, la nuit, troisième heure

Aucun combat. Pertes : aucune.

- **Porte du Roi** : rempart sans défenseur, franchi en un tour (livret) avec les échelles de fortune du tour 17.
  Les Lances débarrent du dedans : porte « ouverte », 0 point, secteur porte-roi aux Noirs. Aucun Vert ne le voit
  (le Guet le plus proche est à la Gadoue, à 1 500 m, de nuit).
- **Escadre du centre** : ordre à mi-tour, 42 min de route, 18 min sur place. Jugé : la 1re bande de Lamarck à
  terre, la 2e commence seulement ; marins à bord. Débarquement à plus de 350 m de la Gadoue : pas de tir des
  scorpions, pas d'« attaque d'un quai » (personne ne s'y oppose ; le Guet a pour consigne de tenir son rempart).
- **Crieurs** = sommation à une troupe réglée (règle du tour 2), 10+. [3, 6] = 9 → sans effet.
- **Parlementaires des Hightower** : deux cavaliers par la muraille de mer ne sont pas une troupe ; le trajet de
  88 min de preparer.mjs (250 hommes par la ville basse) ne s'applique pas. 7+ ils trouvent Corlys au môle.
  [5, 1] = 6 → les nefs partent ; un canot de garde prend le message. Le texte du message est donné aux Noirs
  (il leur est adressé), sans la phrase d'intention d'Otto (« gagner des heures »). Ils attendent sur le quai.
  La reine est sur Syrax : le message lui parvient par le compte rendu ; sa réponse sera un ordre du tour 19.
- **Scorpions du Donjon** : deux groupes de quatre, masqués. Aucun dragon ne descend. À retenir : une salve ne
  compte désormais que quatre engins par groupe.
- **Frey** : guide dans l'heure (prisonniers volontaires ou éclaireurs revenus), 6+. [5, 5] = 10 → deux manteaux
  d'or amenés vers la 40e minute ; vingt minutes de marche guidée, donc pas de jet de nuit : aux casernes.
  vues.mjs les montrait aux Verts (portées de jour, Patrouille montée à 800 m) : retouché à la main, non vus.
- **Fosse** : seconde sommation admise (fait nouveau : Vhagar parti), 9+. [2, 6] = 8 → silence.
- **Gens de Mysaria** : [1, 1] = 2 → **faux**, annoncé avant : une troupe du Guet viendrait reprendre les enfants.
  Écrit dans la vue des Noirs à côté de ce que voient les Coureurs. Deuxième faux d'affilée.
- **Broome** : ordre à mi-tour ; marche de nuit sans guide, 8+. [5, 3] = 8 → tient sa route ; trente minutes de
  marche, il est au faubourg royal, pas encore entré.
- **Feu** (tour pair) : porte de Fer [3]+1 = 4, reste à 2 ; rue de Fer combattue [1]−1 = 0 → éteint. Vent : calme.
  Les « à faire » de l'outil (émeute rue de Fer, scorpions de la porte de Fer, arrivée de Vhagar) sont périmés.
- Coureurs toujours cachés : retouche « non » reconduite au tour 18. Débarquement vu de la Gadoue : observation
  tenue par le MJ, effectif vague.

### À reprendre au tour 19

- 2e bande de Lamarck : finit de débarquer. Réaction de la Gadoue si Otto l'ordonne.
- Réponse de la reine aux parlementaires (ils attendent au môle royal ; l'escadre n'y est plus, un canot seul).
- Frey guidés : arrivent à 500 m à l'ouest du marché aux poissons ; les guides trompent-ils ? (à juger, un jet).
- Broome : entre par la porte des Dragons, rejoint la Fosse.
- Pas de jet de feu (tour impair). Toujours pas d'heure de fin fixée pour la nuit.

## Tour 19 — deuxième jour, la nuit, quatrième heure

Aucun combat. Pertes : aucune. **Chapitre 15 relu (nouvelle règle)** : plus d'heure limite ; l'issue annoncée au
tour 15 ne vaut plus. Les Noirs ont cinq dragons, trois portes, 3 000 hommes dans et sous les murs : l'objectif
reste atteignable, la partie continue.

- **Aile-d'Argent intimide la Gadoue** (action légère, ordre à la voix dans le même secteur). Colère du secteur 1
  contre les Noirs (outil). Le Guet est de qualité 3 : pas de test de moral sous le dragon (livret : qualité 1–2).
  Scorpions de la Gadoue, de nuit : 2d6−3, [1, 2] = 0 → manqué. Ulf, vénal : pas de proie facile sous lui (un
  rempart garni de scorpions), pas touché, les Noirs gagnent : il obéit, pas de jet.
- **Sommation par le cavalier d'un dragon bas** : sommation à une troupe réglée (tour 2), +1 pour le dragon.
  [2, 6]+1 = 9 pour 10 → sans effet. Rappel : une troupe qui n'est pas en déroute ne se rend pas.
- **Canot de la reine vers la 1re bande de Lamarck** (par mer, 6+) : [1, 3] = 4 → perdu. Sans conséquence ce tour
  (la condition « dès que la voie est ouverte » n'était pas remplie). La bande garde sa consigne du tour 18.
- **2e bande de Lamarck** : finit de débarquer.
- **Messager des capitaines vers les Coureurs**, secteur tenu par l'ennemi : [2, 1] = 3 → **pris** par la Levée des
  faubourgs, en fin de tour. *Règle retenue pour un messager pris qu'on interroge :* 9+ il dit tout, 6–8 il avoue
  seulement sa mission (à qui, de la part de qui), 5 ou moins il se tait. [6, 1] = 7 → les Verts savent que des
  coureurs noirs sont cachés dans la ville basse, sans lieu ni raison. Vue des Noirs : messager « en route ».
- **Guides des Frey** (prisonniers volontaires) : 4+ fidèles. [2, 2] = 4 → ils mènent droit. Les Frey sont rue du
  Fleuve, à 500 m à l'ouest du marché. Entendus par la levée ? 8+. [2, 5] = 7 → non (retouche « non », tour 19).
- **Guet de la porte de Fer** vers la Gadoue (26 min) : traverse la ville basse ; voit-il les Coureurs ? 10+.
  [1, 6] = 7 → non. Les Coureurs, eux, l'ont vu passer.
- **L'homme de la Garde Royale vers Larys** : remarqué par un poste de Coureurs ? 10+. [2, 3] = 5 → non. Le mot
  est porté ; Larys ne bouge pas. La maison du roi reste inconnue des Noirs.
- **Gens de Mysaria** : [5, 4] = 9 → **juste** : les deux enfants sont toujours dans la maison.
- **Parlementaires des Hightower** : leur consigne dit « si un dragon plonge, rentrer aussitôt ». Aile-d'Argent
  plonge sur la Gadoue, à 1 400 m, rugissant : ils l'entendent et rentrent. La reine n'avait pas répondu.
- **Broome** : 52 minutes de marche restantes, guidé depuis la porte des Dragons (garde de la porte, puis les
  vingt hommes des levées) : aux arcades de la Fosse en fin de tour, sans jet de nuit.
- **Levées, 2e bande** : ordre à mi-tour, exécuté ; repos compté.
- Pas de jet de feu (tour impair) : porte de Fer 2. Vent calme.
- Vues : Coureurs et Frey « non » pour les Verts ; observation MJ « coureurs cachés, lieu inconnu » ; passage du
  dragon et débarquement tenus par le MJ. `fin-de-tour` répète trois rappels périmés.

### À reprendre au tour 20

- Jets de feu (tour pair) : porte de Fer 2.
- Coureurs : sans ordre nouveau (messager pris). Si Otto fait fouiller la ville basse : jet de découverte.
- Frey à 500 m des barricades : à rejuger chaque tour (entendus sur 8+).
- Gadoue : 450 manteaux d'or, 6 scorpions. Lamarck 800 à terre, sans ordre nouveau.
- Messager « en route » → « sans nouvelles » dans la vue des Noirs si rien ne revient ; canot de même.

## Tour 20 — deuxième jour, la nuit, cinquième heure

Aucun combat. Pertes : dix cavaliers du Guet pris. Chapitre 15 : l'objectif reste atteignable, on continue.

- **Les deux ordres de la reine sont « à la flamme de Syrax »**, et aucun ordre ne fait cracher Syrax ce tour
  (précédent des tours 14–15 : sans signal donné, rien ne part). Ce sont des consignes d'attente : elles doivent
  quand même parvenir. Canots, par mer, 6+ : Broome [3, 4] = 7, Lamarck [6, 6] = 12 → tous deux l'ont en fin de
  tour. *À retenir :* la flamme est une action de Syrax ; il faut qu'un ordre la lui fasse donner (ou que la
  table dise que le chef la donne de lui-même). Signalé dans la réponse.
- **Patrouille montée** (ordre à un quart d'heure, le chef est au pied de la tour de la Main) : dix cavaliers vers
  l'ouest tombent sur les Frey en halte. 9+ pris, 4–8 ils donnent l'alerte, 3− ils passent sans voir.
  [6, 4] = 10 → **pris tous les dix**, pas d'alerte. Patrouille : 30. Pas d'interrogatoire ordonné par les Noirs.
- **Pelotons dans la ville basse, sans fouiller** : trouvent-ils un poste de Coureurs ? 9+. [1, 3] = 4 → non.
- **Frey** : messager par la Vieille Porte et la ville vide, arrivé vers la 40e minute ; seize minutes de marche ;
  en bataille à 200 m à l'ouest de la Gadoue, côté ville, en fin d'heure. Ils se montrent : vus du Guet et de la
  patrouille. Sommation par l'intérieur (troupe réglée, +1 prise à revers) : [5, 2]+1 = 8 pour 10 → sans effet.
  Leur consigne interdit l'assaut seuls ; les Verts n'ont pas d'ordre d'attaque : pas de combat.
- **Héraut des Hightower** : trois hommes, pas une troupe (précédent du tour 18) ; par la poterne de la Gadoue
  (admise : toute porte en a une), aux Lamarck vers la 40e minute, rentré avant l'apparition des Frey. Le texte du
  message est donné aux Noirs, avec la phrase prévue sur le roi ; l'intention (« ruse pour gagner l'aube ») non.
  Les Noirs apprennent l'existence de la poterne.
- **Nerbosc** : cavalier du camp, un quart d'heure ; 43 minutes guidés ; sous les porches en fin de tour.
- **Aile-d'Argent** : son ordre du tour 19 est exécuté ; sans ordre nouveau elle tourne haut, pas de second passage.
- **Gens de Mysaria** : [4, 2] = 6 → juste : les enfants y sont, rien n'a bougé.
- **Feu** : porte de Fer [1] → baisse à 1. Vent calme.
- Messager des Coureurs (pris au tour 19) et canot perdu du tour 19 : « sans nouvelles » dans la vue des Noirs.
- Vues : Coureurs « non » reconduit ; Frey rendus visibles aux Verts (observation MJ, effectif vague).

### À reprendre au tour 21

- Vent (tour multiple de 3). Pas de jet de feu.
- Frey à 200 m derrière la Gadoue, vus : 450 manteaux d'or sur le rempart, la levée (400) à 300 m au nord-est.
- Broome, Lamarck : en attente de la flamme. Nerbosc en place. Coureurs sans ordre nouveau.
- Dix cavaliers prisonniers chez les Frey : s'ils sont interrogés, règle du messager pris (tour 19).

## Tour 21 — deuxième jour, la nuit, sixième heure

Aucun combat, aucune perte. Chapitre 15 : l'objectif reste atteignable, on continue.

- **Quatre ordres noirs sur quatre sont « à la flamme de Syrax »**, et aucun ne fait cracher Syrax. Même règle
  qu'aux tours 14, 15 et 20 : signal non donné, rien ne part. Dit en clair dans le compte rendu des Noirs
  (« aucun ordre ne lui a fait donner la flamme ») : c'est un fait de leur camp, pas un conseil.
  Aile-d'Argent : consigne reçue à la voix. Hommes du prince : cavalier, demi-heure. 2e bande de Lamarck : canot,
  6+, [4, 1] = 5 → perdu (« en route » dans la vue).
- **Levées, 2e bande** : relèvent les hommes du prince aux issues de la Fosse (ordre à vingt minutes, 22 de marche).
- **Ser Gwayne (300)** barre la rue du Fleuve et le carrefour des Marées vers la 26e minute ; héraut en tête.
  Les Frey ont pour consigne de ne pas s'accrocher « si le Guet sort en force du château » (texte coupé à 600
  caractères ; clause connue par l'ordre du tour 18). 300 hommes qui barricadent sans attaquer, est-ce cela ?
  Jugement du capitaine, 7+ il décroche : [4, 2] = 6 → il reste en bataille, sans attaquer (sa consigne lui
  interdit l'assaut seul ; celle de Gwayne de frapper le premier). Pas de combat.
- **Héraut aux Frey** : message donné aux Noirs tel que dit ; le capitaine en réfère, ne rend pas les cavaliers
  (aucun ordre ne l'y autorise). Les Verts voient les dix prisonniers et les deux guides.
- **Coureurs** : la colonne de Gwayne passe, 10+ pour les voir : [2, 5] = 7 → non.
- **Gens de Mysaria** : [6, 1] = 7 → juste, rien n'a bougé.
- Vent : [1], ne tourne pas (calme). Pas de jet de feu : porte de Fer 1.
- `poser` sans `--secteur` efface x, y sur certains pions et pas sur d'autres : un doublon corrigé à la main.

### À reprendre au tour 22

- Jets de feu (tour pair) : porte de Fer 1.
- Rue du Fleuve : Frey 400 face à Gwayne 300 derrière barricade, sous les arcs du rempart (450). Passage « rue ».
- Devant la barbacane il reste : Guet des Dragons 250, Dieux 140 + 60, Lion 150, Roi 150, Milice du port 400.
- Tout l'assaut noir attend la flamme : si Syrax la donne, elle se voit de toute la ville (tour 3).

## Tour 22 — deuxième jour, la nuit, septième heure

Aucun combat. Pertes : aucune. Sept troupes vertes en déroute (1 450 hommes). Chapitre 15 : on continue.

- **Syrax donne la flamme** (ordre exprès, action légère, haut et hors de portée) : vue de toute la ville (tour 3).
  Partent : Vermithor, Aile-d'Argent, hommes du prince, Broome, Nerbosc (leur ordre du tour 20 les fait suivre au
  signal), Piper (ordre reçu à la demi-heure, flamme déjà donnée : exécuté aussitôt). Les Lamarck ne montent pas :
  leur consigne exige qu'un dragon ait fait taire le rempart de la Gadoue.
- **Batterie du château scindée en deux pions de quatre engins** (ordre d'Otto du tour 18) : `v-scorpions-donjon`
  (cours et barbacane) et `v-scorpions-donjon-2` (Maegor, tour de la Main). Les deux sont à moins de 350 m de tout
  ce qui agit bas sur le château et tirent chacune (livret). Pots à feu allumés et dragon qui crache : pas de malus
  de nuit sur Vermithor (précédent du tour 17) ; malus de nuit sur Aile-d'Argent, qui passe sans feu sur les rues.
- **Vermithor supprime la batterie de la barbacane.** Elle tire d'abord : [6, 3]−1 = 8, manqué ; Maegor [2, 6]−2,
  manqué. Suppression : [1, 1]+5 = 7 pour 8 → **la défense tient**. Endurance 2/4. Hugh, vénal : aucune proie
  facile interdite à sa portée dans son unique action lourde ; pas de jet.
- **Ser Gwayne** : sa consigne dit repli « si un dragon crache ». Flamme de Syrax, puis feu sur la barbacane dans
  son dos : 7+ il la juge remplie. [1, 6] = 7 → il décroche vers la barbacane, y arrive vers la 40e minute.
- **Colonnes** : 44 minutes jusqu'au bas du Crochet ; la consigne des hommes du prince les arrête à couvert, hors
  de portée, tant que les Nerbosc ne sont pas en place. Pas de combat ce tour.
- **Aile-d'Argent intimide** les barricades à l'arrivée des colonnes : colère du Donjon Rouge 2 contre les Noirs.
  Scorpions : manqué deux fois. Milice du port (qualité 1) : [4, 3] = 7 pour 3 → **déroute**.
- **Voisins en déroute** (règle du tour 4 : un test par voisin qui lâche, pour qui le voit). Décidé avant de jeter :
  la milice fuit par l'est vers le quartier de la mer ; la voient le Guet des Dragons (même ligne) et le Guet des
  Dieux (à l'écart, sous les murs). Dragons [4, 6] = 10 pour 5 → **déroute** ; Dieux [2, 2] = 4 pour 3 → ébranlé.
  Fuite du Guet des Dragons, en seconde ligne derrière la première : testent Lion, Roi, garde des Dieux, Dieux,
  Gwayne (chef +1). Lion 7 pour 6 → ébranlé ; Roi tient ; garde 7 pour 6 → ébranlée ; Dieux 6 pour 2 → **déroute** ;
  Gwayne tient. Fuite des Dieux : Lion 9 pour 5 → **déroute** ; Roi 9 pour 6 → ébranlé ; garde tient ; Gwayne
  tient. Fuite du Lion : Roi 9 pour 5 → **déroute** ; garde 10 pour 5 → **déroute** ; Gwayne 8 pour 8, tient.
  Fuite du Roi et de la garde : Gwayne 11 pour 8 → ébranlé, puis [6, 6] = 12 pour 7 → **déroute**.
- **Ceux des murs.** *Règle retenue :* une troupe derrière la courtine n'est pas voisine de ligne de celles du
  dehors : un seul test pour l'effondrement entier. Garnison 7 pour 8, tient ; Hightower 11 pour 8 → ébranlés.
  Levée des faubourgs (voit redescendre les hommes de Gwayne, un test) : 8 pour 5 → ébranlée, recule d'une barricade.
- **Issue des fuyards** : le château reste clos (consigne d'Otto, aucun ordre d'ouvrir) ; ils ont la ville pour
  issue, donc ils fuient et ne se rendent pas. Pas de poursuite ordonnée. Milice du port : dispersée pour de bon.
- **Frey** : barricade partie devant eux ; leur consigne reste de ne pas assaillir seuls, puis « tenir » (40e minute).
- **Second héraut** : lettre remise aux Lamarck vers la 40e minute ; rien dans sa consigne ne le fait rentrer pour
  un dragon. Les Noirs ont le contenu dit de vive voix, pas la phrase « il laisse entendre… » comme intention.
- **Patrouille** : reconnaissance au nord, rien. **Gens de Mysaria** : [3, 3] = 6 → juste, rien n'a bougé.
- **Feu** : porte de Fer [5] → remonte à 2, colère 4 contre les Noirs.
- Vues : estimations de nuit retouchées côté Verts (colonnes « plusieurs centaines »), dragons tenus par le MJ.
  Dix pions recalés au centre de leur secteur (`poser` efface x, y) : laissé tel quel.

### À reprendre au tour 23

- Barricades vides devant la barbacane : les colonnes les occupent sans combat si on le leur ordonne ou si leur
  consigne suffit (objectif : « enlever les barricades… prendre pied au pied du château »).
- Château : garnison 300 (moral 8), Hightower 250 (ébranlés, moral 7), Garde Royale 50, 2 × 4 scorpions, porte de
  la barbacane 10 points. Escalade : les hommes du prince n'ont que le bélier ; Broome a des échelles.
- Ralliement des fuyards : le livret n'en dit rien de précis ; à juger si Otto l'ordonne (Gwayne sur place).
- Aile-d'Argent 3/3, Vermithor 2/4. Pas de jet de feu ; pas de vent.

## Tour 23 — deuxième jour, la nuit, huitième heure

Pas de mêlée. Pertes : Noirs 15 (hommes du prince, sous les scorpions). Chapitres 7 et 9 relus (modificateurs non
bornés ; feu de dragon dans les murs : +1 niveau et +1 colère) : rien à appliquer ce tour. Chapitre 15 : on continue.

- **Aile-d'Argent, seconde sommation de la Gadoue** : colère du secteur 2 contre les Noirs ; scorpions [3, 6]−3,
  manqué. Sommation (+1 dragon, +1 château sans personne dehors et Frey derrière) : [5, 1]+2 = 8 pour 10 → rien.
- **Canot de la reine vers Corlys** (réponse écrite à la Main) : [1, 1] = 2 → perdu. Aucune réponse n'est partie.
- **Hommes du prince** : ordre à la demi-heure ; ils occupent les barricades vides (secteur donjon-rouge, côté ville).
  **Scorpions des cours sur une troupe** : la fiche leur donne force 3, portée 350 m (« tir contre colonne ») :
  résolu par `tir`, cible en colonne (+2), en hauteur (+1), nuit (−2, la rue n'est pas éclairée) : [5, 4] = 9 →
  4 %, 15 hommes. *Hors livret, le bélier visé :* 10+ hors d'usage. [1, 1] = 2 → intact.
  Garnison sur la courtine (120 m, cible abritée, nuit) : 5, sans effet. Nerbosc des toits sur la courtine éclairée
  par ses pots à feu (pas de malus de nuit, cible abritée) : [2, 2] = 4, sans effet ; flèches 10.
- **Broome** suit dans l'aile (ordre de la reine du tour 20, toujours valable). Piper en soutien.
- **Frey** : ordre vers la 40e minute ; occupent barricade, carrefour et pied de l'escalier ; héraut. Le capitaine de
  la Gadoue a pour consignes de garder l'escalier côté ville et de tirer à bonne portée : il tire. Gadoue 3, porte
  de Fer 2 : sans effet. Consigne des Frey : reculer de cent pas si le rempart tire → fait, sans perte.
- **Ralliement de la bande de Gwayne** (livret, ch. 10 : chef nommé au contact, hors de vue de l'ennemi, un tour
  entier, puis test réussi). Les Coureurs cachés ne comptent pas comme « ennemi à vue ». Test en `--essai` (pour
  qu'un échec ne recoûte pas 3 de moral) : moral 3, chef +1, dragon à vue −1 : [4, 5] = 9 → **manqué**.
  Otto avait prévu le cas : « Gwayne part avec ceux qui marchent ». Annoncé avant : 1d6 × 20 hommes. [3] → 60 ;
  les 240 autres rentrés chez eux (hors jeu, pas des pertes). Pion ramené à 60 hommes, ébranlé, moral 3, sur les
  ouvrages de la Gadoue en fin de tour.
- **Autres bandes en fuite** (quartier de la mer) : pas de chef nommé, donc pas de ralliement (précédent tour 8).
- **Gens de Mysaria** : [2, 4] = 6 → juste, rien n'a bougé.
- Pas de jet de feu (tour impair) : porte de Fer 2. Vent calme.
- Vues : dragons verts rendus au calcul (marque `mj` retirée de Syrax et Vermithor), Frey et Aile-d'Argent tenus.

### À reprendre au tour 24

- Jets de feu (tour pair), vent (multiple de 3).
- Porte de la barbacane : 10 points ; bélier 1d6 par tour sous rempart défendu, sous scorpions et courtine.
- Canot pour Corlys : « sans nouvelles » au tour 24 si rien.
- Gadoue : Guet 250 + 200 + 60 (Gwayne), 6 scorpions ; Frey à cent pas ; Lamarck 800 dehors.

## Tour 24 — deuxième jour, la nuit, neuvième heure

Aucun combat. Pertes : aucune ; Ulf le Blanc blessé. Chapitre 15 : on continue.

- **Aile-d'Argent supprime la batterie des cours.** Consigne d'Otto (tour 23) : deux engins seulement se retournent
  contre un dragon. Tir de la batterie visée jeté en `--essai` (l'outil compte quatre engins) : [3, 5], avec deux
  engins 2d6−2 = 6, manqué. Maegor : [6, 6]−2 = 10, manqué, mais **double 6** : cavalier touché, [3] → **Ulf blessé**.
  Sa consigne dit « rompre si un trait la touche ». La passe était-elle déjà engagée ? Annoncé avant : 8+ il crache
  quand même. [5, 2] = 7 → il rompt sans cracher : pas d'action lourde, endurance 3/3, batterie intacte.
  *À retenir :* les scorpions tirent avant l'action du dragon ; un cavalier touché avec consigne de rompre ne
  termine sa passe que sur 8+.
- **Vermithor porte la lettre à Corlys** (dragon messager, ch. 13) : se pose à plus de 350 m de la Gadoue, pas de
  tir ; action lourde, endurance 1/4 (écrite à la main). Hugh, vénal, « le porte s'il y trouve son compte » : 5+
  droit et vite. [1, 3] = 4 → il traîne ; lettre remise en fin d'heure, le héraut de Corlys partira au tour 25.
  Aux Noirs : le retard seulement, pas sa cause.
- **Ordre d'escalade pour Broome** : canot puis cavalier, 6+. [2, 1] = 3 → perdu (« en route » dans la vue).
- **Hommes du prince** : héraut à la barbacane à la demi-heure ; la garnison a pour consigne de ne tirer que sur les
  porteurs du bélier : il n'est pas tiré, les mots sont portés à Otto. Pas de réponse ordonnée. Bélier : « jamais
  avant l'aube » (consigne des capitaines).
- **Piper** : ordre à la demi-heure, 59 minutes de marche : la moitié (200) arrive à l'entrée du quartier de la mer
  au tour 25 ; pion à scinder alors.
- **Otto.** Porte de la barbacane ajoutée aux `portes` (10 points, dedans donjon-rouge, dehors crochet).
  *Règle retenue :* une porte étayée pendant un tour entier : −1 à chaque jet de bélier (minimum 0) ; poix et
  pierres = rempart défendu (1d6 au lieu de 1d6+2), plus un tir de la garnison sur les porteurs. Hightower : une
  heure de travail sous les yeux de la Main, « ébranlé » levé (le moral reste à 7). Nasse dans la cour : comptera
  comme barricade pour qui force la porte.
- **Corbeaux** : `tirages.vhagar.corbeau_parti_au_tour` = 24. Aucun dragon noir en patrouille au nord : pas
  d'interception. Reçu au tour 28, Vhagar possible au-dessus de la ville au tour 30 (blessé deux fois). L'outil
  recalculera à `fin-de-tour` ; son rappel « Vhagar arrive au tour 7 » était lu avant ce changement.
- **Gens de Mysaria** : [3, 2] = 5 → rien de sûr.
- **Feu** : porte de Fer [1] → 1. Vent [4] : ne tourne pas.

### À reprendre au tour 25

- Héraut de Corlys vers la Gadoue ou la muraille de mer. Piper : sommation des fuyards (seule une troupe en déroute
  peut se rendre : test de moral `--reddition`, sans le −2 de Daemon).
- Ulf blessé, vénal : à juger s'il obéit encore à un ordre qui le remet sous les scorpions.
- Vermithor 1/4, au sol : repos. Canot de Broome « sans nouvelles ».
- Quand vient l'aube ? Nuit tombée en fin de tour 15 ; à dix heures de nuit, l'aube est à la fin du tour 25.
  À fixer : premier jour au tour 26.

## Tour 25 — deuxième jour, la nuit, dixième heure

Aucun combat. Pertes : aucune. Cinq bandes du Guet rendues (750 prisonniers). Chapitre 15 : on continue.

- **Sommation du Guet en déroute** par le détachement des Piper (pion scindé : `n-armes-3` 197, `n-armes-3-b` 200).
  Seule une troupe en déroute peut se rendre (tour 4) ; l'offre de quartier remplace « sans issue » ; pas de −2
  (Daemon est mort). Tests `--reddition` : Dragons 6 pour 2, Dieux 7 pour 0, Lion 6 pour 2, Roi 8 pour 2, garde des
  Dieux 7 pour 2 → **tous se rendent**. Milice du port : déjà dispersée, hors jeu. Total des prisonniers verts : 1 220.
- **Otto répond lui-même de la barbacane** : mots donnés tels quels aux Noirs. Personne n'a d'ordre de tirer sur
  lui (Nerbosc : tir interdit avant le jour et pendant qu'un héraut parle).
- **Héraut de Corlys** (ordre du tour 24, retardé) : lettre remise à la poterne de la Gadoue, portée au château par
  la muraille de mer en fin d'heure. Les Verts en ont le texte (c'est à eux qu'elle est écrite).
- **Ordre d'escalade pour Broome** : redit de vive voix par les hommes du prince, à soixante pas : reçu.
- **Nerbosc** : gagnent de nuit les toits à moins de 150 pas des scorpions des cours. Jugé sans dé : la moitié de
  la garnison veille à cette distance ; elle entend bouger, ne voit ni ne compte.
- **Aile-d'Argent** se pose sur la grève de Rosby. Blessure d'Ulf, annoncée avant : 9+ légère. [3, 6] = 9 →
  **légère**, il remonte au jour sans gêne. Reste vénal : la règle des vénaux vaut toujours.
- **Vermithor** : « posé, au repos », un tour compté ; il lui en faut deux pour reprendre 2 points.
- **Celtigar** : ordre à la demi-heure (grève voisine de la baie) ; nuit, sans guide, 8+ : [6, 2] = 8 → il tient sa
  route. Il fait le tour par le nord : la porte de Fer est fermée et son quartier brûle encore.
- **Lances du Conflans** : messager par le large de l'ouest, arrive au début du tour 26.
- **Gens de Mysaria** : [3, 5] = 8 → juste, rien n'a bougé.
- Pas de jet de feu : porte de Fer 1. Corbeau : reçu au tour 28, Vhagar possible au tour 30 (outil).
- **Le jour.** Fixé : l'aube est à la fin du tour 25 ; à partir du tour 26, plus de malus de nuit, plus de jet de
  marche de nuit, et les troupes cachées sont à rejuger (Coureurs, Frey déjà vus).

### À reprendre au tour 26

- Jets de feu (tour pair).
- Délai de la reine expiré ; Otto a promis un homme devant la barbacane au lever du soleil.
- Nerbosc : tir de jour sur les servants des scorpions des cours (cible abritée, claies ; tireur en hauteur).
- Coureurs autour de la maison des enfants, de jour : jet de découverte par la Levée (à 6+ ils restent cachés).
- Vermithor : second tour de repos → 3/4. Celtigar arrive par la porte des Dragons.

## Tour 26 — troisième jour, première heure (le jour est levé)

Aucun combat, aucune perte. Chapitre 15 : on continue.

- **Chevalier d'Otto** : sort à la corde au lever du soleil, lettre scellée (« midi », quatre conditions). Reçu selon la
  consigne des hommes du prince du tour 24 ; reste jusqu'à la mi-heure, où le nouvel ordre des capitaines arrive.
  Texte donné aux Noirs tel qu'écrit.
- **Nerbosc** : leur ordre du tour 25 interdit de tirer « si une bannière blanche sort du château » : pas de tir.
- **Syrax** au-dessus de l'escadre du centre, haut, à plus de 350 m de la Gadoue : pas de tir de scorpions.
  **Ordre à Corlys** : le chef vient dans le secteur même, de jour ; la table disait « par mer, 6+ ». Jugé : reçu à
  la mi-heure, sans jet (le chef est au-dessus de sa nef). Héraut à la poterne de la Gadoue en fin d'heure ; la
  barbacane au tour 27. Texte donné aux Verts tel qu'écrit. Les deux lettres se croisent.
- **Ordre à Broome** (tenir, escalade à la flamme seulement) : cavalier débarqué, par le nord, arrive au début du
  tour 27 ; d'ici là sa condition d'escalade (silence des scorpions) n'est pas remplie.
- **Héraut des Frey à la Gadoue** (+1 prise à revers, +1 nouvelles du Guet rendu) : [4, 2]+2 = 8 pour 10 → rien.
- **Officiers du Guet rendus, interrogés** (règle du messager pris, +1 bien traités) : [4, 6]+1 = 11 → ils disent
  tout ce qu'ils savent, et trois vont parler à la Gadoue. Ce qu'un capitaine de porte sait : effectifs du château
  et de la Gadoue (arrondis), Vhagar parti chercher l'ost, le roi « pas vu depuis deux jours, on dit en Maegor ».
  Ils ne savent rien du roi caché, des enfants, du trésor ni des corbeaux.
- **Coureurs au grand jour** : 6+ ils restent cachés. [3, 5] = 8 → cachés (retouche reconduite, tour 26).
- **Gens de Mysaria** : [5, 1] = 6 → juste, rien n'a bougé.
- **Orwyle** : deux corbeaux de plus ; l'horloge reste celle du premier lâcher (tour 24 → reçu 28, Vhagar au 30).
- **Lances** : ordre reçu ; trente lances sur la rive sud (l'Escadre du fleuve les passe), bûcher prêt.
- **Celtigar** : 60 minutes de plus, dans la grande rue ; aux barricades au tour 27.
- Repos : Vermithor 3/4, Aile-d'Argent 3/3 (outil). Feu : porte de Fer [4], reste à 1.
- Garnison, de jour : compte les Nerbosc (observation MJ « deux à trois cents archers »).

### À reprendre au tour 27

- Héraut de Corlys devant la barbacane. Trois officiers du Guet chez les Frey : sommation de la Gadoue par ses pairs
  (à juger : +1 de plus). Vent (multiple de 3). Pas de jet de feu.
- « Troisième heure du jour » = fin du tour 28. « Midi » = fin du tour 31. Corbeau reçu au tour 28.

## Tour 27 — troisième jour, deuxième heure

Aucun combat, aucune perte. Chapitre 15 : on continue.

- **Trois écrits se croisent.** Otto → Corlys (jurer devant la barbacane à la troisième heure ; « les enfants ont
  quitté la ville ») ; Alicent → Rhaenyra (mi-heure) ; Rhaenyra → Otto par Corlys (gage avant la troisième heure :
  Gadoue ouverte, enfants remis au port ; serment à la poterne de la Gadoue). Chacun est donné tel qu'écrit au camp
  qui le reçoit. Le mensonge d'Otto sur les enfants est son affaire : les Noirs ont leurs propres yeux sur la maison.
  La réponse de la reine sera criée à la barbacane au tour 28 (le porteur fait le tour).
- **Voir le roi** (demande des capitaines) : le chevalier la porte à la Main ; pas de réponse ordonnée ce tour.
- **Vermithor** reprend l'air (action légère), haut et hors de portée. **Aile-d'Argent** : ordre par mer, 6+.
  [1, 1] = 2 → perdu ; elle reste posée sur la grève.
- **Trois officiers du Guet au rempart de la Gadoue** (+1 revers, +1 nouvelles, +1 dites par leurs pairs) :
  [6, 5]+3 = 14 pour 10 → **Guet de la porte de la Gadoue : moral 6 → 5** (écrit à la main). Pas de reddition :
  il n'est pas en déroute. Trêve locale de fait (hérauts libres), engins non débandés : Gwayne s'en tient aux
  consignes d'Otto. Les officiers rendus savent que la Gadoue communique par la muraille de mer : dit aux Noirs.
- **Coureurs de jour** : 6+ cachés. [2, 2] = 4 → **un poste vu** par la Levée, qui se dérobe vers l'ouest (leur
  consigne). Les autres restent. Observation MJ localisée dans la vue des Verts. La consigne d'Otto à Larys ne fait
  bouger le roi et les enfants que sur un feu ou une fouille : personne ne bouge.
- **Piper** : cinquante hommes en postes à l'ouest et au nord du château en fin de tour ; vus de la courtine.
- **Celtigar** au bas du Crochet. **Broome** : ordre de tenir reçu.
- **Gens de Mysaria** : [5, 6] = 11 → juste.
- Vent : [6] puis [6] → calme. Pas de jet de feu : porte de Fer 1.

### À reprendre au tour 28

- Jets de feu (tour pair). Corbeau reçu au tour 28 (outil) ; Vhagar possible au tour 30.
- Fin de la troisième heure du jour = fin du tour 28 : délai de la reine.
- Gadoue : Guet 250 (moral 5), porte de Fer 200 (moral 6), Gwayne 60 (moral 3, ébranlé), 6 scorpions.
- Aile-d'Argent sans ordre ; canot « sans nouvelles ».

## Tour 28 — troisième jour, troisième heure

Aucun combat, aucune perte. **La porte de la Gadoue est ouverte par traité.** Chapitre 15 : on continue (le château
n'est ni pris ni rendu ; il est promis pour midi).

- **Chevalier d'Otto** (« je donne le gage ») : demande une escorte ennemie jusqu'à la Gadoue, ce qu'aucune consigne
  des hommes du prince ne prévoit. Initiative du capitaine, 5+ : [5, 4] = 9 → conduit aussitôt par la rue du
  Fleuve ; à la Gadoue vers la 45e minute.
- **Serment de Corlys** (voix, même secteur) : en canot sous la muraille de mer, hors de portée, devant un septon
  et Gwayne, vers la 25e minute. L'ordre d'Otto à Gwayne exige un serment « en personne, devant le septon, à la
  poterne » : juré en personne et entendu de Gwayne, à cent pas au lieu de la poterne. Jugé suffisant (c'est le
  serment qu'Otto a demandé, dans les termes qu'il a écrits). Gwayne ouvre « posément » : porte ouverte vers la
  55e minute, six engins débandés, Guet armé dans les tours. `portes` : « ouverte » (10 points intacts) ; secteur
  porte-gadoue tenu par les Noirs (les Frey ont la voûte).
- **Frey** : deux cents hommes à la porte (leur consigne). **Lamarck, 1re bande** : 29 minutes de marche depuis le
  quai, partie à l'ouverture : dans la porte au tour 29.
- **Le roi montré en Maegor** : c'est un leurre (l'homme de la litière du tour 11). Vu du seuil, volets clos :
  9+ les visiteurs doutent. [3, 4] = 7 → ils rapportent avoir vu le roi vivant. Écrit dans la vue des Noirs comme
  ce qu'ils ont vu et dit, avec les circonstances (ni approcher, ni parler) ; la vérité ne change pas : Aegon est
  caché en ville basse.
- **Corlys fait dire que les enfants sont dans la ville basse** : dit à Gwayne, donc su d'Otto.
- **Vermithor** veille sur la Néra en amont (Hugh : aucun risque, il obéit).
- **Messager vers les Coureurs**, secteur ennemi : [2, 4] = 6 → retardé d'un tour (« en route »).
- **Coureurs**, guetteurs de la Levée doublés : 7+ cachés. [3, 5] = 8 → cachés.
- **Gens de Mysaria** : [5, 2] = 7 → juste.
- Corbeau : reçu ce tour (outil) ; Vhagar possible au tour 30. Feu : porte de Fer [4], reste à 1.

### À reprendre au tour 29

- Lamarck dans la Gadoue ; leur ordre : tenir la porte, puis prendre sous garde la maison des enfants. La Levée
  (400, moral 4, ébranlée) a pour mot de la Main de céder devant une troupe en force.
- Garde Royale auprès des enfants (deux chevaliers), Larys et le roi dans une autre maison du même quartier.
- Vhagar : tour 30. Pas de jet de feu ; pas de vent.

## Tour 29 — troisième jour, quatrième heure

Aucun combat, aucune perte. **Maelor et Jaehaera pris, indemnes.** Chapitre 15 : on continue.

- **Lamarck, 1re bande** (ordre du tour 28) : dans la Gadoue vers la 25e minute. **2e bande** (ordre immédiat) :
  29 minutes, tient voûte, escalier, rempart, garde les engins. Le Guet des tours n'a pas d'ordre de s'y opposer.
- **Frey** : ordre vers la 40e minute ; trois officiers du Guet devant les Lamarck, cent hommes en soutien.
- **Levée des faubourgs** : Otto lui a fait dire au tour 23 de céder devant une troupe en force et de rentrer chez
  elle. 400 Lamarck et 100 Frey : elle cède, sans dé ni combat. Pion « hors jeu ». Secteur marche-poissons aux Noirs.
- **Les gardiens des enfants.** Consigne d'Otto : ne bouger que si l'on fouille. Une colonne marche droit sur leur
  rue : tentent-ils la sortie ? 7+. [5, 6] = 11 → oui. **Test de fuite** (outil) : enfant −1, Garde Royale +1,
  portes tenues −2, lieu cerné −3 (les Coureurs tiennent toutes les issues, les Frey les rues : assimilé à « cerné »).
  [3, 2]−5 = 0 → **arrêtés en chemin**. Les Noirs tiennent le lieu : **pris** (ch. 14), si la garde est défaite ou
  rendue. Les deux chevaliers tirent-ils l'épée ? 8+. [2, 1] = 3 → ils la rendent. Statut écrit à la main :
  « pris par les Noirs au tour 29 », gardés par `n-debarq-3`. Leur sort est aux joueurs.
- **Ce que savent les Verts** : `vues.mjs` recopie les personnes vertes depuis la vérité, donc la prise. Corrigé à la
  main dans la vue des Verts : « sans nouvelles ». Vu de la courtine : la colonne qui s'arrête dans ce quartier.
  À juger au tour 30 : Larys, libre dans la maison du roi à quelques rues, peut le faire savoir par ses passages.
- **Lettres d'Otto et d'Alicent** : remises au début de l'heure, avant l'entrée des Lamarck ; données telles quelles.
  L'arbitre ne dit pas qui rompt la trêve : Otto la lit comme « chacun garde ses postes », la reine avait écrit
  qu'elle prendrait la maison sous sa garde. Aux joueurs d'en tirer les suites.
- **Poterne** : le septon et le chevalier ont marché jusqu'à elle les yeux libres ; elle est connue des Noirs
  (courtine ouest). Guetteurs vus de la garnison.
- **Gens de Mysaria** : [1, 4] = 5 → rien de sûr. Messagers vers les Coureurs : arrivés derrière les Lamarck.
- Garnison : repos compté. Pas de jet de feu : porte de Fer 1. **Vhagar arrive au tour 30** (outil).

### À reprendre au tour 30

- **Vhagar** : à poser au-dessus de la ville, venant du sud-ouest, blessé deux fois (endurance 2). Vermithor veille
  sur la Néra en amont et les Lances à la porte du Roi : ils le voient les premiers (flamme d'alerte, bûcher).
  Hugh et Ulf refusent tout duel contre plus gros.
- Jets de feu (tour pair) ; vent (multiple de 3).
- Larys et le roi : même quartier que les Lamarck, maison inconnue des Noirs.
- Midi = fin du tour 31.

## Tour 30 — troisième jour, cinquième heure

Aucun combat, aucune perte. **Vhagar est revenu.** Chapitre 15 : on continue — un dragon blessé au-dessus du château
n'est pas « un secours maître du terrain et du ciel » : les Noirs ont quatre dragons, la ville et trois mille hommes.

- **Vhagar** (horloge du corbeau, tour 30) : minute d'arrivée 1d6 × 10 → [2] : paru à la 20e minute au sud-ouest,
  au-dessus du château à la 30e. Aucun ordre d'Otto ne lui est adressé ce tour (Otto ignorait l'heure) : un pion
  sans ordre tient sa place et se défend ; il se tient haut au-dessus du Donjon Rouge, ne poursuit ni ne brûle.
  Blessures 2, endurance 2. Posé à la main (`poser`).
- **Réactions noires, toutes écrites dans leurs ordres** : Vermithor donne la flamme d'alerte et couvre la reine
  sans engager (Hugh refuse de toute façon un plus gros) ; Syrax file au large à l'est (ordre du tour 26) ;
  Aile-d'Argent reprend l'air (ordre du tour 25, « si Vhagar reparaît ») ; Lances : bûcher ; troupes : à couvert.
  Le chef noir est maintenant au large : les délais du tour 31 partent de là.
- **Enfants** : ordre de la reine à la 1re bande de Lamarck, cavalier par la Gadoue, 25e minute ; 16 minutes de
  marche ; rien dans la consigne ne l'arrête pour un dragon haut. Remis aux canots vers la 50e minute ; à bord de
  l'escadre du centre (`a_bord_de`). Statut mis à jour à la main.
- **Ce qu'en savent les Verts** : la garnison a l'ordre de guetter la ville du sud (colonne, deux enfants au
  milieu : vu à 400 m, de jour). Patrouille : ordre par la muraille de mer vers la mi-heure ; un cavalier va le
  crier au château, les Frey ayant ordre d'arrêter les cavaliers du Guet : 7+ il passe. [5, 3] = 8 → il passe.
  L'écrit de Corlys le confirme en fin d'heure. Vue des Verts retouchée en conséquence (personnes).
- **Lettre d'Otto** et **réponse de Corlys** : données telles quelles ; la réponse arrive à la barbacane au tour 31.
- **Celtigar** : ordre vers la 40e minute, en marche puis à couvert ; pas en place. **Piper** : cent hommes
  embusqués à la poterne ouest. **Frey** : deux cents hommes sur les rues du château.
- Les gens de Mysaria n'ont plus d'ordre en cours : pas de fait ce tour.
- **Feu** : porte de Fer [6] → niveau 2, colère 5 contre les Noirs. **Vent** : tourne, nord.

### À reprendre au tour 31

- Midi = fin du tour 31. Vhagar reçoit ses ordres d'Otto à la voix (au-dessus du château).
- Duel : Vhagar 2d6 + 10 + 5 − 2 ; Hugh et Ulf refusent ; Syrax et Voleur-de-Moutons (Orties loyale), Fumée-des-Mers
  (Addam loyal, posé au camp du nord).
- Les enfants sont sur une nef : une escadre « brûle très bien » ; Otto sait qu'ils sont embarqués, pas sur laquelle.
- Pas de jet de feu ; pas de vent.

## Tour 31 — troisième jour, sixième heure (midi à la fin du tour)

Aucun combat, aucune perte. Chapitre 15 : on continue (trois dragons noirs tiennent le ciel, Vhagar est au sol).

- **Vhagar se pose dans la grande cour** (ordre d'Otto, à la voix, action légère, même secteur) pendant que les
  dragons noirs viennent de la baie. Leur propre consigne : « si Vhagar plonge sous ses scorpions, ne pas le suivre
  et le tenir d'en haut », jamais à moins de 350 m des engins. Donc **pas de duel**, et pas de tir de scorpions.
  La question des vénaux (Hugh et Ulf refusent tout duel contre plus gros) ne s'est pas posée ; elle se posera
  s'il faut combattre : jet 8+ seulement contre une proie clouée au sol (tour 16), refus en l'air.
- **Voleur-de-Moutons** n'avait pas d'ordre à elle : sa consigne permanente est de suivre Vermithor ; elle le suit.
- **L'ost du roi** n'est écrit nulle part. Fixé par un dé annoncé : 1d6 → [3] : avant-garde à cheval à trois jours
  de marche, gens de pied à six (noté dans la vérité, `ost_du_roi`). Dit aux Verts par Aemond ; pas aux Noirs,
  à qui Otto écrit seulement que « l'ost le suit ».
- **Lettre d'Otto** (la herse ne se lèvera pas) : remise au début de l'heure, donnée telle quelle aux Noirs.
- **Ordre à Corlys**, par mer, 6+ : [2, 5] = 7 → reçu à la mi-heure. Héraut à la Gadoue ; la nef amirale à l'est de
  la baie avec les enfants en fin de tour ; escadre dispersée. Les Verts voient la dispersion, pas la nef qui les porte.
- **Midi** : herse baissée. Les hommes du prince et Broome suivent leur consigne : ne rien tenter, prévenir la reine.
- **Celtigar** en place à l'ouest ; **Nerbosc** aux fenêtres ; **Lances** : ordre au tour 32.
- Vue des Verts recorrigée à la main pour les enfants (`vues.mjs` recopie la vérité).
- Pas de jet de feu : porte de Fer 2. Vent du nord.

### À reprendre au tour 32

- Jets de feu (tour pair) : porte de Fer 2, vent du nord (le voisin sous le vent est au sud).
- La trêve n'a plus de terme convenu : Otto l'« offre jusqu'à la nuit », la reine l'avait bornée à midi.
- Dragons noirs en vol depuis une heure sans action lourde : pas de coût. Vhagar : repos compté (2/2 déjà).
- Reconnaissance des Lances : rien à trouver à deux lieues (l'ost est à trois jours).

## Tour 32 — troisième jour, septième heure

**Duel de dragons dans la cour du château.** Pertes en hommes : aucune. Chapitre 15 : on continue.

- **Transmission** des ordres de la reine à deux dragons en vol au-dessus du château : la table dit « barque,
  29 minutes ». Appliqué comme tout ordre par mer : 6+. Vermithor [4, 4] = 8, Aile-d'Argent [6, 6] = 12 → reçus à
  la mi-heure. (Abstraction de la table : une barque ne hèle pas un dragon ; noté pour la table.)
- **Vénaux, proie clouée au sol** (précédent du tour 16) : 8+ il va au bout. Hugh [6, 3] = 9 → il plonge.
  Ulf [1, 3] = 4 → il reste haut. Orties, sans ordre à elle, suit Vermithor (consigne permanente).
- **« Ensemble ou pas du tout »** (condition de la reine) alors qu'Aile-d'Argent ne suit pas : Hugh, lancé, va-t-il
  au bout à deux ? Annoncé : 7+. [3, 5] = 8 → oui.
- **Scorpions** : consigne d'Otto, tous les engins sur le premier qui pique. De jour, pas de malus.
  Cours [5, 4]−2 = 7, Maegor [4, 6]−2 = 8 : manqués. Rien sur Voleur-de-Moutons.
- **Duel.** Vhagar n'est pas surpris (il attend au sol par ordre, scorpions servis) : pas de +2, à la différence
  du tour 16. Outil : Vermithor + Voleur-de-Moutons [6, 5]+14 = 25 ; Vhagar [3, 5]+13 = 21. Écart 4 →
  **Vhagar prend deux blessures et rompt** : 4 blessures sur une taille de 5, feu 1, endurance 0/0. Il ne vole
  plus. Vermithor 2/4, Voleur-de-Moutons 1/3. Une action lourde chacun : pas de seconde passe.
- **Feu au château** : duel au ras des cours, dans les murs ; annoncé avant : 4+ le feu prend. [4] → niveau 1 au
  Donjon Rouge, colère 3 contre les Noirs (écrit à la main ; premier jet de feu au tour 34, combattu).
- **Nerbosc** : « si le château tire le premier, abattre les servants ». Les scorpions tirent sur un dragon qui
  attaque : le capitaine le prend-il pour cela ? 7+. [1, 5] = 6 → tir retenu. Aucune troupe à pied n'a bougé
  (pas d'assaut sans la flamme de Syrax) ; la garnison ne tire que sur ce qui approche du mur.
- **Trêve** : rompue par les dragons noirs ; l'arbitre le constate, il ne la fait pas respecter.
- **Trois officiers du Guet à la Gadoue** (+1 revers, +1 pairs) : [3, 6]+2 = 11 → **Guet de la porte de la
  Gadoue : moral 5 → 4**. Gwayne s'en tient à l'ordre d'Otto. Pas de reddition sans déroute.
- **Lettres** : Otto → Corlys (début d'heure, avant l'attaque) ; Corlys → Otto (poterne de la Gadoue, 40e minute).
- **Vieille Porte** : ordre à la mi-heure, exécuté (vantaux fermés ; `portes` reste « ouverte, 0 point » : les
  vantaux avaient été ouverts, non brisés ; à refermer dans l'état si l'on s'y bat). **Lances du Conflans** :
  rien à deux lieues (l'ost est à trois jours). **Lances du Trident** : ordre à la mi-heure, en route.
- **Feu** : porte de Fer [3]+1 = 4, reste à 2.
- **Vue des Verts et personnes** : le `lieu` et le `statut` des deux enfants sont désormais écrits dans la vérité
  sous une forme que les Verts peuvent lire ; le détail est dans `_mj`, que `vues.mjs` ne recopie pas.
  `vues.mjs` a tourné deux fois ce tour : les observations non revues ont vieilli deux fois.

### À reprendre au tour 33

- Vhagar à terre, 4 blessures sur 5 : une de plus et il est mort. Feu 1.
- Voleur-de-Moutons 1/3 : à 0 elle doit se poser. Hugh et Ulf : même règle (8+ contre une proie au sol).
- Château : feu 1 (jet au tour 34). Gadoue : Guet moral 4, porte de Fer 6, Gwayne 3.
- Vent (multiple de 3). Pas de jet de feu.

## Tour 33 — troisième jour, huitième heure

**Assaut général.** Pertes : Noirs 40 (Broome), Verts 13 (garnison 12, un servant). 510 manteaux d'or rendus à la
Gadoue. Chapitre 15 : on continue.

- **Syrax donne la flamme** (ordre exprès). Partent à ce signal, par leurs consignes déjà reçues : Broome (échelles
  à la courtine, tours 24–26), les hommes du prince (le bélier « une fois les échelles au mur », tour 27), les
  Nerbosc (sur les servants des scorpions, tour 27). Piper en seconde vague, Celtigar reste à sa poterne.
- **Ordres aux dragons, par barque, 6+** : Aile-d'Argent 7, Vermithor 7 → reçus à la mi-heure.
  Hugh, proie au sol, 8+ : [4, 3] = 7 → **il reste haut**. Ulf : intimider n'est pas un duel, il obéit.
  Voleur-de-Moutons : ordre des capitaines (se poser au camp) contre sa consigne de suivre Vermithor ; 1d6, 4+ son
  ordre d'abord : [6] → elle part ; Vermithor n'a de toute façon pas piqué.
- **Aile-d'Argent intimide** la courtine : colère du Donjon Rouge 4 contre les Noirs. Scorpions (consigne d'Otto :
  quatre sur le premier, quatre gardés) : cours 3, Maegor 6 → manqués. « À bout portant » : pas de bonus au livret.
- **Tirs.** Nerbosc sur les servants des cours (abrités, tireurs en hauteur) : [5, 6]+4 = 15 → 6 %, un servant, et
  test de moral. **Erreur de tenue corrigée** : j'avais laissé `effectif_depart` à 32 après avoir scindé la
  batterie ; l'outil a compté « pertes au-delà du seuil » (−2) et lu une déroute. Avec le bon seuil (7), le jet de
  10 donne « ébranlé » : état et moral (5) rectifiés à la main, `effectif_depart` mis à 16.
  Garnison sur les échelles (cible sur une échelle, tireurs en hauteur) : [5, 3]+1 = 9 → 4 %, 16 hommes, Broome gêné.
- **Bélier** sur la barbacane, rempart défendu : [5] → 5, −1 pour l'étai (règle du tour 24) = **4 points** : porte à
  6 sur 10 (l'outil avait écrit 5 ; corrigé). Tir du rempart sur les porteurs (+2 de l'outil, −2 pour le toit de
  peaux préparé au tour 25) : 5, sans effet.
- **Escalade** : Broome 384 contre la garnison 300, à l'échelle, gêné par le tir, dragon ami qui intimide :
  [6, 3]−4 = 5, colonne 1:2 → **repoussé**, 24 hommes contre 12. Moral de Broome (chef nommé) : 9 pour 8 →
  ébranlé, moral 6 ; première escalade rejetée (sa consigne en admet deux).
- **Vhagar** : consigne d'Otto de cracher sur le bélier si la barbacane est forcée. Endurance 0 : au livret, un
  dragon à 0 doit se reposer et ne fait pas d'action lourde. Il ne crache pas. Aemond est remonté en selle.
- **Gadoue.** Sommation par les trois officiers (+1 revers, +1 pairs, +1 Vhagar à terre et assaut visible) :
  [2, 6]+3 = 11 → moral 4 → 3, et test annoncé : [6, 4] = 10 pour 4 → raté. L'ordre d'Otto à Gwayne (tour 28) dit :
  « si les hommes lâchent, ne pas se faire tuer pour la porte : la rendre contre les mêmes garanties ». Gwayne
  rend les tours ; les trois bandes sortent désarmées (510 hommes), six scorpions pris. Test jeté en `--essai`
  (pour ne pas écrire une déroute) ; états écrits par `poser`.
- **Lettre d'Otto** (entretien des deux mères au coucher du soleil) : descendue au moment de la flamme ; donnée
  telle quelle aux Noirs.
- **Lances du Trident** : rien à deux lieues au nord ni à l'est. Vent : [3], reste au nord. Pas de jet de feu.

### À reprendre au tour 34

- Jets de feu (tour pair) : porte de Fer 2, Donjon Rouge 1 (pierre, −2).
- Barbacane : 6 points. Derrière : la nasse des Hightower (barricade), puis la seconde porte.
- Broome ébranlé : n'attaque pas au tour 34. Garnison : fatigue 1, 288 hommes, traits pour 9 tours.
- Scorpions des cours ébranlés (ne tirent pas au tour 34 : « n'attaque pas au prochain tour »).
- Vhagar : repos ; endurance 0/0, 4 blessures. Voleur-de-Moutons : un tour de repos compté.
- Total des prisonniers verts : 1 730. Pertes noires depuis le début : 74.

## Tour 34 — troisième jour, neuvième heure

**La porte de la barbacane est enfoncée.** Pertes : Noirs 12 (Nerbosc), Verts 17 (garnison). Chapitre 15 : on continue.
`regles.json` ne porte pas `pas_variable` : le tour reste d'une heure.

- **Nerbosc sur le haut de la barbacane** (abrité, tireurs en hauteur) : [6, 6] = 12 → 6 %, 17 hommes, test de
  moral de la garnison : [1, 1] = 2 pour 9 → tient. *Règle retenue, arrêtée avant le jet :* un tir réussi à 9 ou
  plus sur les défenseurs d'une porte la laisse « non défendue » pour le bélier de ce tour (1d6+2 au lieu de 1d6).
- **Garnison sur les fenêtres** (cible abritée) : [5, 6]−2 = 9 → 4 %, 12 archers.
- **Contre-mesures d'Otto sur le bélier** (meules, crocs, sacs de laine), hors livret, annoncé : 2d6−1 (sous les
  flèches), 9+ bélier arrêté, 6–8 gêné (−1), 5 ou moins rien. [2, 2]−1 = 3 → sans effet.
- **Bélier** : rempart tenu sous le tir, donc 1d6+2 : [5]+2 = 7, −1 pour l'étai = 6 pour 6 points restants →
  **porte enfoncée**, en fin d'heure. L'outil a écrit 0 point, « enfoncee ».
- **Ce qui est derrière** (ordre d'Otto aux Hightower, une heure de travail à 150 hommes) : voûte comblée à
  mi-hauteur ; les travailleurs se retirent derrière la barricade de la cour. Pour le tour 35 : passage « porte »
  (120 engagés), défenseur derrière barricade, et −1 à l'attaquant pour le comblement (hors livret, noté ici).
- **Pas de combat dans la voûte ce tour** : la porte tombe dans le dernier quart d'heure (même règle qu'au tour 22 :
  moins d'un quart d'heure, pas de combat). **Aile-d'Argent** : ordre reçu (barque, 8 pour 6+) ; « juste devant
  les nôtres qui entrent » : elle passe avec l'entrée, au tour 35.
- **Vhagar se traîne-t-il jusqu'à la barbacane ?** 6+. [1, 1] = 2 → non ; il reste dans la grande cour.
- **Canot pour la 1re bande de Lamarck** : [3, 1] = 4 → perdu. **Frey** : deux cents hommes en marche, aux
  barricades au début du tour 35.
- **Feu** : porte de Fer [1]+1 = 2, reste à 2 ; Donjon Rouge [2]−3 → éteint. Voleur-de-Moutons 3/3 (repos).
- Cran de la courtine rendu au défenseur (pas d'escalade ce tour).

### À reprendre au tour 35

- Voûte de la barbacane : hommes du prince 369 contre Hightower 250 (barricade, arbalètes) ; garnison 271 au-dessus,
  sur la courtine et le haut de la barbacane ; escaliers des tours : passage « escalade » ou « rue » à juger.
- Aile-d'Argent : passe sur la cour à l'entrée ; scorpions de Maegor (4) et des cours (4, ébranlement levé).
- Broome peut remonter (ébranlement d'un tour). Frey 200 en réserve aux barricades.
- Vent (non : 36). Pas de jet de feu.

## Tour 35 — troisième jour, dixième heure

Pertes : Noirs 15 (hommes du prince), Verts 33 (Hightower 25, garnison 8). Chapitre 15 : on continue.

- **Syrax au-dessus de la Gadoue** : ordres à Vermithor (à vue, 700 m) et à la 1re bande de Lamarck (à la voix)
  reçus à la mi-heure, sans jet (précédents des tours 14 et 26). **Voleur-de-Moutons** est posée au camp du nord,
  où sont les capitaines : ordre à la voix, immédiat (`preparer.mjs` place toujours ce siège rue de Fer).
- **Aile-d'Argent** (ordre du tour 34) : intimide la cour. Scorpions des cours, deux engins seulement (consigne
  d'Otto), jeté en `--essai` : [3, 2]−3, manqué ; Maegor [1, 2]−2, manqué.
- **Voleur-de-Moutons** : intimide la face nord de la barbacane, par le dehors : la masse de la barbacane la cache
  aux deux batteries, pas de tir. Vaut +1 au combat des escaliers (contre la garnison).
- **Vermithor brûle la barricade de la cour** (Hugh : pas un duel, il obéit). Scorpions : cours (deux engins,
  essai) [2, 6]−3, Maegor [3, 2]−2 : manqués. Outil : Hightower −25, feu niveau 1 au Donjon Rouge, colère +1 de
  plus (feu de dragon dans les murs). Vermithor 1/4. Moral des Hightower (Otto avec eux, −1) : 6 pour 7 → tiennent.
- **Colère du Donjon Rouge à 6** (trois intimidations en deux tours, feu de dragon, combat de rue) → **émeute**
  (ch. 12, outil) : pion `foule-donjon-rouge` créé à la main, 500 gens de la colline, à l'est des barricades ;
  elle attaque la troupe noire la plus proche au tour 36. Une seule émeute par secteur.
- **Le comblement incendié par les Hightower**, annoncé : 8+ voûte intenable, 5–7 il brûle (−1 aux escaliers).
  [4, 2] = 6 → il brûle ; pas de démontage ce tour.
- **Tirs** : Nerbosc sur la barbacane 7 → 2 %, 5 hommes (appui réussi) ; garnison par les assommoirs sur la colonne
  sous la voûte 8 → 2 %, 7 hommes ; scorpions des cours en enfilade (pavois et toit du bélier) 3, rien.
- **Escaliers des tours** : passage « ruelle », en montée, défenseur barré (barricade), appui de tir, dragon ami
  qui intimide, −1 pour le feu de la voûte : [2, 5]−3 = 4, colonne 1:1 → **repoussé**, 8 contre 3.
  Moral des hommes du prince : 4 pour 6, tiennent. Fatigue : attaquant 1, garnison 2.
- **Lamarck, 1re bande** : en marche depuis la mi-heure, aux barricades au tour 36. **Frey** : 200 en réserve.
- Pas de jet de feu (tour impair). Vent du nord.

### À reprendre au tour 36

- **Foule** : attaque la troupe noire la plus proche (Broome, sur l'aile est des barricades) ; passage « rue ».
- Jets de feu (tour pair) : porte de Fer 2, Donjon Rouge 1 (pierre). Vent (multiple de 3).
- Vermithor 1/4 : une action lourde de plus et il doit se poser. Garnison fatigue 2 (à 3 : −1).
- Escaliers : 0 cran. Courtine : 0 cran. Voûte : comblement en feu.

## Tour 36 — troisième jour, onzième heure

Pertes : Noirs 7 (hommes du prince), Verts 11 (garnison). Chapitre 15 : on continue.

- **Syrax donne la flamme** (ordre exprès). Elle ne commande que ce que les ordres en disent : les Lamarck ont un
  ordre d'escalade à eux ; les Frey ont pour ordre des capitaines de contenir la foule, pas d'escalader (un ordre
  ne commande que le pion qu'il nomme) ; Broome a encore sa consigne « les échelles à la flamme ».
- **Broome à la flamme**, la foule dans le dos, l'ordre de la reine (se retourner) n'arrivant qu'à la mi-heure :
  7+ il relance l'escalade. [3, 2] = 5 → il garde ses barricades.
- **La foule de la colline** (émeute levée au tour 35). Le livret dit qu'elle attaque ; il donne aussi −1 de colère
  pour une proclamation. Les deux camps lui parlent : cloches et septon d'Otto dès le début (+1), hérauts noirs à
  la mi-heure. Annoncé : 2d6+1, 7+ elle charge dans la première demi-heure ; sinon la proclamation ramène la
  colère à 5 et elle n'attaque pas ce tour. [2, 1]+1 = 4 → pas de charge ; colère du Donjon Rouge 6 → 5 (à la
  main). Le pion reste : il n'est pas en déroute. Voleur-de-Moutons, dont l'ordre était conditionnel, ne descend
  pas et rentre se poser.
- **Lamarck, 1re bande** : 39 minutes de marche restantes, ordre à la mi-heure, approche à couvert : au pied de la
  courtine sud en fin d'heure ; escalade au tour 37 (moins d'un quart d'heure : pas de combat, règle du tour 22).
- **Hommes du prince** : sous les assommoirs jusqu'à la mi-heure : tir de la garnison [2, 5]+1 = 8 → 2 %, 7 hommes.
  **Nerbosc** sur la barbacane : [4, 5] = 9 → 4 %, 11 hommes. Pas de combat aux escaliers : cran rendu.
- **Feu** (tour pair) : porte de Fer [6]+1 = 7 → niveau 3, colère 6 contre les Noirs, et gagne le voisin sous le
  vent : quartier de la mer niveau 1, colère 3. Donjon Rouge [5]−3 = 2, reste à 1. Vent : tourne, nord.
- **Seconde émeute** : porte de Fer à colère 6 → pion `foule-porte-fer` créé (500), en marche vers le quartier de
  la mer ; elle attaquera au tour 37 la troupe noire la plus proche : le détachement des Piper (200) qui garde
  1 260 prisonniers. Rue de Fer : pas de nouvelle foule (règle du tour 8).
- **Le jour** : aube à la fin du tour 25, quatorze heures de jour : la nuit tombe à la fin du tour 39.

### À reprendre au tour 37

- Escalade des Lamarck sur la courtine sud (400, échelles) ; Hightower : cent hommes de réserve à la bannière rouge.
- Foule de la porte de Fer contre le détachement des Piper ; feu niveau 1 au quartier de la mer : les prisonniers.
- Foule de la colline : colère 5 ; elle recharge si la colère remonte à 6.
- Pas de jet de feu ; pas de vent. Secteur au feu niveau 3 : −2 au compte final.

## Tour 37 — troisième jour, douzième heure

Pertes : Noirs 3 (Piper), Verts 10 (garnison) ; foule de la porte de Fer 28. Chapitre 15 : on continue.

- **Contre-ordre aux Lamarck** : leur ordre du tour 36 les faisait escalader dès l'arrivée ; la reine, à 500 m,
  envoie « retenir jusqu'à la nuit ». Course, annoncée : 7+ le contre-ordre arrive d'abord. [2, 6] = 8 → pas
  d'escalade ; ils attendent la flamme.
- **Foule de la porte de Fer** contre le détachement des Piper (même règle qu'au tour 36, +1 pour le feu dans le
  dos) : [5, 2]+1 = 8 → elle charge avant qu'on lui parle. Combat (outil), passage « rue » : rapport 0,25, échec
  d'office : foule −28, Piper −3, fatigue 3. Moral de la foule : 4 pour 6, tient. À la mi-heure l'ordre des
  capitaines (lui parler, dégager la rue) vaut proclamation : colère de la porte de Fer 6 → 5, elle ne recharge
  pas ce tour. L'outil avait écrit la colère du quartier de la mer « contre les peuple » : remis à 3, contre les
  Noirs, à la main.
- **Prisonniers** : menés au sud du quartier (ordre des capitaines) ; armes jetées à l'eau. Parole des officiers,
  annoncée : 6+. [5, 3] = 8 → ils font la part du feu, sans armes : le feu du quartier de la mer comptera comme
  combattu au tour 38.
- **Frey** : ordre à la mi-heure ; deux cents hommes et les échelles au pied de la courtine de l'est en fin
  d'heure : escalade au tour 38 (moins d'un quart d'heure : pas de combat). Vu des guetteurs de l'est.
- **Nerbosc** sur la barbacane : [4, 6] = 10 → 4 %, 10 hommes ; flèches 5. La garnison ménage ses carreaux
  (consigne d'Otto) : pas de tir.
- **Vermithor** : ordre à vue de Syrax, se pose sur le quai de la Gadoue (un tour de repos compté).
- **Alicent** : demande de trêve criée du mur ; donnée telle quelle aux Noirs. L'arbitre ne tranche pas la trêve.
- **Lamarck 2e bande** (200) et **Levées** (200) : en marche vers le quartier de la mer, sur place au tour 38.
- Pas de jet de feu (tour impair). Voleur-de-Moutons 3/3.

### À reprendre au tour 38

- **Escalade des Frey** (200, pion de 400) sur la courtine de l'est : le gros de la garnison est au sud ; réserve
  Hightower au pied de l'escalier du sud ; Nerbosc en appui. À juger : +1 pour un mur dégarni.
- Jets de feu (tour pair) : porte de Fer 3, quartier de la mer 1 (combattu), Donjon Rouge 1.
- Foules : colline (colère 5), porte de Fer (colère 5). Nuit à la fin du tour 39.

## Tour 38 — troisième jour, treizième heure

- **Escalade des Frey, annoncée avant le jet.** Leur ordre du tour 37 les fait monter dès le début de l'heure ; le
  contre-ordre des capitaines n'arrive qu'à la mi-heure. Otto, sur place, envoie tout de suite cent Hightower et
  quatre-vingts hommes de la garnison sur la courtine de l'est. Engagés réels : 200 contre 180, rapport 1,11,
  colonne 1:1. L'outil engagerait 300 défenseurs au prorata des deux pions et compterait une relève aux Frey
  (leurs deux cents autres sont cloués par la foule) : je jette donc en `--essai` et je lis les deux dés à la
  main. Modificateurs : −3 échelle, −1 qualité, +1 tir d'appui des Nerbosc (8, réussi), +1 mur tenu par ses seuls
  guetteurs au premier élan = **−2**. Pertes sur les engagés réels, au prorata 100/80 chez les défenseurs.
  **Résultat** : [4, 6]−2 = 8, colonne 1:1 → **progression**, 8 % de chaque côté : Frey −16 (384, fatigue 2),
  Hightower −8 (217), garnison −6. Un cran sur trois : les Frey tiennent un bout de chemin de ronde. Pertes,
  fatigue et cran écrits à la main dans la vérité. Moral de la garnison (pertes au-delà de la moitié du seuil,
  à l'abri) : 6 pour 9, tient.

Pertes du tour : Noirs 16, Verts 19. Chapitre 15 : on continue ; aucune troupe noire n'est encore dans les cours.

- **Tirs de la première demi-heure.** Nerbosc sur le mur : [4, 4] = 8 → 2 %, 5 hommes, appui réussi ; flèches 4.
  Garnison sur les porteurs d'échelles : 6, rien. Engins des cours sur les têtes d'échelles : 3, rien ; ensuite
  les leurs sont mêlés, ils se taisent (consigne d'Otto).
- **Contre-ordre des capitaines** à la mi-heure : « si un pied est pris, le tenir » → les Frey se barricadent sur
  le mur et préviennent la reine. Un seul combat dans l'heure : pas de contre-attaque résolue ce tour.
- **Quarante hommes de plus à l'est** (permis par Otto) : annoncé 7+. [5, 5] = 10 → oui. À l'est : 92 Hightower
  et 114 de la garnison ; au sud une quarantaine et la réserve de cinquante.
- **Aile-d'Argent** (ordre à vue de Syrax, mi-heure) : Maegor [6, 4]−2 = 8, manquée ; intimidation de la courtine
  sud, colère du Donjon Rouge 5 → 6. Venue après le combat de l'est : pas de bonus à l'escalade.
- **Fausse escalade des Lamarck** (mi-heure). Le mur ne garde qu'une quarantaine d'hommes, couchés sous le
  dragon : le capitaine le juge-t-il quitté ? Annoncé 8+. [3, 2] = 5 → feinte seulement.
- **Foule de la colline** : test dû sous le dragon (outil) : 11 pour 6 → déroute. Sans chef, elle ne se rallie pas
  (règle du tour 31) : dispersée, « hors jeu ». Le jet de charge ([6, 3]+1 = 9) était annoncé « si elle a tenu » :
  sans objet. Héraut de Broome = proclamation : colère 6 → 5, à la main.
- **Feu** (tour pair) : porte de Fer 2, Donjon Rouge 3, quartier de la mer 4 (combattu par les prisonniers, les
  Levées et les Lamarck arrivés) → rien ne change. Vermithor 3/4 après deux tours de repos.
- **Alicent** rentrée en Maegor. La trêve reste sans réponse des Noirs ; les guetteurs de l'est ont entendu des
  morceaux du héraut de Broome (feu coupé, enfants saufs) : donné aux Verts comme tel.
- **Tenue des vues, corrigée** : quatre observations « mj » de la vue des Verts (Frey, Lamarck 1re, Nerbosc,
  Aile-d'Argent) dataient des tours 21 à 26 et masquaient le calcul ; le geste du tour 37 « échelles à l'est »
  pointait donc la Gadoue. Récrites au présent, marque « mj » ôtée pour trois d'entre elles (elles se
  recalculent désormais seules).
- Scripts hors `outils/` refusés par l'environnement ; les retouches se font à la main.

### À reprendre au tour 39

- **Courtine de l'est** : 1 cran aux Noirs. Frey 184 sur le mur (ordre : tenir, pas pousser) ; 206 défenseurs
  en face ; une contre-attaque d'Otto se joue par « rue » sur le chemin de ronde, barricade aux Frey. Les engins
  des cours enfilent le mur dès que les leurs sont dégagés.
- Lamarck au pied du sud, échelles au mur : montent à la flamme, ou si le mur se vide (40 + 50 en réserve).
- Jet de vent (tour multiple de 3). **La nuit tombe à la fin du tour 39.** Pots à feu d'Otto à la brune.
- Foule de la porte de Fer : colère 5. Colline : dispersée, colère 5.

## Tour 39 — troisième jour, quatorzième heure (dernière heure de jour)

Annoncé avant les dés :

- **Transmission.** Otto : immédiat. Capitaines : mi-heure. Reine : la flamme de Syrax à la mi-heure (son propre
  dragon) ; ses cavaliers aux Lamarck et à Broome arrivent à la mi-heure comme aux tours 37 et 38.
- **Nerbosc, deux demi-heures.** Leur consigne du tour 38 les fait tirer, avant la flamme, « sur des engins qu'on
  tourne contre les nôtres » : première demi-heure sur les servants des cours (abrités, tireurs en hauteur). À la
  flamme, nouvel ordre : couvrir les Frey, donc tir sur les Hightower qui assaillent à découvert sur le chemin de
  ronde. Deux tirs d'une demi-heure = une heure de flèches : l'outil en ôtera deux, j'en rendrai une à la main.
- **Engins des cours** sur le bout de mur des Frey, première demi-heure : cible serrée prise d'enfilade (« en
  colonne »). À 9 ou plus, les pots à feu ont brûlé les barricades : pas de −2 de barricade à l'assaut.
- **Courtine de l'est, qui frappe le premier ?** L'assaut des Hightower est préparé et réglé sur la mi-heure ;
  l'ordre de pousser n'atteint les Frey qu'à cet instant, et leur ordre dit « si la garnison donne l'assaut,
  tenir derrière les barricades ». Donc : les Verts attaquent, les Frey défendent. Chemin de ronde = « ruelle »
  (70 engagés, par les deux bouts), barricade. Combat sous le nom « bout de mur des Frey » pour ne pas mêler les
  crans : repoussé ou bloqué, les Frey gardent leur cran ; progression, ils le perdent et redescendent par leurs
  échelles ; percée ou enfoncé, ils sont jetés du mur et testent. La relève des Frey et Broome n'arrivent sur les
  échelles qu'au dernier quart d'heure : hors combat ce tour (règle du tour 22).
- **Courtine sud, à la flamme.** Lamarck 200 engagés (400 présents, relève +1) contre 100 de la garnison et la
  réserve de 50 Hightower : rapport 1,33, colonne 3:2. Même procédé qu'au tour 38 : `--essai`, dés lus à la main.
  Modificateurs : −3 échelle, −1 qualité, +1 relève, −1 si le tir de la garnison sur les échelles porte.
- **Hommes d'armes de Daemon** : bruit à la brèche à la flamme, sans entrer sous les assommoirs : pas de dés.

Résultats. Pertes : Noirs 49 (Frey 11, Lamarck 38), Verts 28 (Hightower 19, garnison 8, un servant).
Chapitre 15 : on continue ; les Noirs tiennent un bout de courtine, aucune troupe dans les cours.

- **Engins des cours** sur les Frey : [4, 3]+1 = 8 → 2 %, 8 hommes, appui réussi ; pas 9 : barricades intactes.
- **Nerbosc** sur les servants : [4, 2]+4 = 10 → un servant (14). Sur les Hightower à la flamme : [6, 4]+2 = 12 →
  6 %, 13 hommes ; moral Hightower 4 pour 7, tient. Flèches : l'outil écrit 2, remis à 3 (règle annoncée).
- **Assaut des Hightower** (« bout de mur des Frey », ruelle, barricade −2, qualité +1, appui +1, gêné −1) :
  [2, 2]−1 = 3 → **repoussé** : Verts −8, Frey −3. Moral : Hightower 5 pour 7, garnison 3 pour 8, tiennent.
  L'outil avait écrit « combat de rue, colère 6 contre les Verts » : un combat sur le chemin de ronde n'est pas
  un combat de rue ; remis à 5 contre les Noirs. Entrée de combat « bout de mur des Frey » ôtée ; le cran des
  Noirs sur la courtine de l'est reste à 1, daté du tour 39.
- **Garnison sur les échelles du sud** : [2, 5]+1 = 8 → 2 %, 8 hommes, Lamarck gênés.
- **Escalade des Lamarck** : [1, 5]−4 = 2, colonne 3:2 → **repoussé**, 15 % des 200 engagés = 30 ; défenseurs 4 % de
  150 = 6 (garnison 4, Hightower 2). L'outil ajoutait +1 « défenseur fatigué » : la fatigue 3 de la garnison vient
  de l'assaut de l'est, à la même minute ; je m'en tiens aux modificateurs annoncés. Fatigue de la garnison
  laissée à 3 (un seul +1 par tour). Moral Lamarck : 8 pour 7 → **ébranlé**, moral 6, n'attaque pas au tour 40.
- **Poussée des Frey** vers la barbacane (ordre et flamme à la mi-heure) : un seul combat par passage et par
  heure ; elle se jouera au tour 40. Relève montée au dernier quart d'heure ; Broome (260) au pied des échelles.
- **Vent** : [6] il tourne, [6] calme. Pas de jet de feu (tour impair).
- La trêve demandée par Alicent reste sans réponse ; la nuit est tombée.

### À reprendre au tour 40 (première heure de la nuit)

- **Courtine de l'est** : 1 cran aux Noirs. Frey 373, fatigue 3 (−1 à l'attaque), relève faite ; leur ordre : pousser
  vers la barbacane. Broome 260 derrière, ébranlé. En face : Hightower 75, garnison 50, fatigue 3 pour celle-ci.
  Nuit : tirs à −2 ? Voir le livret (chapitre 6) ; pots à feu d'Otto au pied des murs.
- **Lamarck** : ébranlés, à couvert au sud, pas d'attaque au tour 40.
- Jets de feu (tour pair), vent calme. Nerbosc : 3 heures de flèches. Garnison : 4 heures de traits.

## Tour 40 — troisième jour, première heure de la nuit

Annoncé avant les dés :

- **La poussée des Frey part au début de l'heure** : leur ordre du tour 39 la fixait « à la flamme », donnée à la
  mi-heure du tour 39 ; le nouvel ordre (mi-heure) dit la même chose. Broome (ordre de la reine, mi-heure) monte
  derrière eux : un seul combat par passage et par heure, il épaissit le mur. Son état « ébranlé » date du tour 33 ;
  le livret n'interdit l'attaque qu'au tour suivant le test.
- **Otto barre aussitôt la porte de la tour du côté de la barbacane** : une porte de tour barrée vaut barricade
  (−2), sans dé ; même valeur que pour les escaliers des tours (tour 34). Passage : « ruelle » (chemin de ronde,
  porte de tour), combat sous le nom de la courtine de l'est (1 cran aux Noirs). Effets : R → cran à 0, les Frey
  restent derrière leurs barricades ; B → rien ; P → cran 2, la tour est forcée, ils touchent le haut de la
  barbacane ; 3 crans → défenseurs chassés de la barbacane et de l'escalier de la cour.
- **Nuit** : tirs à −2 (livret, « fumée, nuit » ; drapeau `--fumee`). Les pots à feu éclairent le pied des murs, pas
  le chemin de ronde intérieur. Engins des cours sur la masse qui force la porte : « en colonne » (enfilade, masse
  serrée). Hightower par les meurtrières de la tour : tireur sur un rempart, cible en colonne. Pas de modificateur
  de nuit au combat (le livret n'en donne pas).
- **Nerbosc** : ne tirent qu'à la trompe des Frey, sur des défenseurs qui reviennent par l'autre bout ; la garnison
  ne réattaque pas → pas de tir.
- **Héraut de la reine** au pied de la courtine sud (bannière blanche, torches) : la garnison garde ses traits pour
  les échelles → on ne tire pas sur lui. Ses paroles sont une sommation à la garnison (règle du tour 29) : 2d6,
  +1 pour une nouvelle (les deux enfants saufs et rendus), 10+ → moral de la garnison −1.

Résultats. Pertes : Noirs 18 (Frey), Verts 2. Chapitre 15 : on continue ; les Noirs tiennent toujours un bout de mur.

- **Tirs** : engins des cours [1, 2]−1 = 2, rien. Hightower par les meurtrières [4, 4]−1 = 7 → 2 %, 7 Frey.
  Un tir de défenseur réussi (7+) vaut « attaquant gêné » (−1), comme au tour 39 sur les Lamarck.
- **Poussée des Frey** (ruelle, barricade −2, qualité −1, gêné −1, fatigués −1, défenseur fatigué +1) :
  [1, 2]−4 = −1 → **repoussé**, Frey −11, Verts −2. Cran de la courtine de l'est 1 → 0. Moral des Frey (à l'abri
  de leurs barricades) : 7 pour 8, tiennent. L'outil a encore écrit « combat de rue, colère 6 » : remis à 5 contre
  les Noirs (règle du tour 39 : un chemin de ronde n'est pas une rue).
- **Sommation du héraut** : [1, 3]+1 = 5 → sans effet. Le message est donné mot pour mot aux Verts (la reine a
  choisi de le crier). Pas de réponse d'Otto ce tour : elle viendra de sa feuille.
- **Lamarck 2e bande** (200) : ordre à la mi-heure ; marche de nuit sans guide (÷2) et quartier troublé (÷2), mais
  les feux de la porte de Fer et des pots au pied des murs servent de repère, et le chemin passe par les
  barricades noires : pas de jet d'égarement. Arrivée au tour 41.
- **Piper** : embuscade resserrée ; personne ne sort.
- Feu (tour pair) : porte de Fer 5 (déjà au plus haut), Donjon Rouge 1 → **éteint**, quartier de la mer 4.
  Vermithor 4/4.
- Vue des Verts : la patrouille montée voyait « environ 400… un détachement en marche » à la Gadoue la nuit :
  ramené à ce qu'elle voit (deux cents sur le rempart), marqué « mj ».

### À reprendre au tour 41

- **Courtine de l'est** : 0 cran. Frey 355 (fatigue 3) et Broome (100 sur le mur, 160 au pied) ; Lamarck 2e (200)
  au pied des échelles. Verts : 110 Hightower dans les deux tours, portes barrées (−2), escalier de la cour
  barricadé ; 50 de la garnison en seconde ligne. Engins des cours : 7 tirs.
- Réponse d'Otto au héraut (« avant la mi-nuit »).
- Pas de jet de feu (tour impair) ; vent calme.

## Tour 41 — troisième jour, deuxième et troisième heures de la nuit (premier tour de deux heures)

Annoncé avant les dés :

- **Deux heures, deux passes.** Feu : le livret le jette « un tour sur deux », soit toutes les deux heures ; l'outil ne
  le jette qu'aux tours pairs. Désormais un jet par tour de deux heures, au `de.mjs` à la fin du tour impair,
  et par l'outil au tour pair. Vent calme : porte de Fer +0 ; quartier de la mer −2 (combattu).
- **Transmission** : les ordres de la reine (cavalier) et des capitaines arrivent au milieu de la première heure,
  comme avant. Les capitaines se déplacent eux-mêmes du camp au Crochet, guidés par les vedettes : pas de
  pénalité de nuit, environ une heure ; poste établi à la seconde heure. Les ordres du tour 42 partent de là.
- **Première heure : pas d'assaut à la porte.** Ordres reçus à la mi-heure ; hisser poutre et mantelets par les
  échelles prend le reste de l'heure (moins d'un quart d'heure : pas de combat, règle du tour 22). Les 200 Lamarck
  arrivent vers la quarantième minute et relèvent la barricade du sud-est ; les Frey redescendent en fin d'heure.
- **La porte de la tour du côté de la barbacane** devient une porte au sens du chapitre 8, inscrite dans `portes` :
  une porte de tour, plus étroite qu'une porte de ville, **6 points** ; étayée (pierres et poutres d'Otto) : −1 par
  jet de bélier, comme la barbacane (tour 24) ; défendue par les meurtrières (`--rempart-defendu`). Bélier : la
  poutre des 80 hommes du prince (pion qui porte le bélier). Une porte qui tombe sous le bélier à la fin d'une
  heure s'entre à l'heure suivante.
- **Tirs sur les servants du bélier**, seconde heure : Hightower par les meurtrières (+2 bélier, −2 mantelets,
  comme le toit de peaux du tour 33 ; tireur en hauteur ; nuit −2) ; engins des cours (masse à la porte, « en
  colonne », nuit −2 ; les mantelets ne couvrent pas le côté de la cour).
- **Crieurs des Lamarck** (dès la mi-heure de la première heure) : sommation (règle du tour 29), 2d6 −1 parce que les
  officiers d'Otto parlent à leurs hommes, vin et pain sur le mur ; 10+ → moral de la garnison −1.
- **Repos.** La garnison dort par moitiés deux heures sous la pierre, hors de vue : une heure de repos pour le pion
  → fatigue −1. Les Frey se reposent la seconde heure au pied des échelles, à couvert : fatigue −1.
- **Traits** : les Hightower passent la moitié des leurs à la garnison : Hightower 11 → 6, garnison 4 → 8 (elle est
  plus nombreuse).

Résultats. Pertes : Noirs 14 (hommes du prince), Verts 0. Chapitre 15 : on continue. Pas d'arrêt après la première
heure : rien n'y est tombé, personne n'a été repoussé.

- **Première heure** : crieurs [2, 4]−1 = 5 → sans effet. Relève faite ; poutre hissée ; pas de combat.
- **Seconde heure** : Hightower sur les porteurs [5, 5]−3 = 7 → 2 %, 7 ; engins des cours [4, 5]−1 = 8 → 2 %, 7.
  Le tir compte sur l'effectif entier du pion, comme toujours (ici 340, dont 80 au mur) : je ne le réduis pas,
  par constance avec tous les tirs passés. Bélier : [3] −1 (étai) = **2 points** → porte de la tour à 4 sur 6
  (l'outil avait écrit 3 ; corrigé).
- **Parole** : le héraut d'Otto parle à la troisième heure pendant que le bélier frappe. Les ordres de Broome et du
  prince ne le font cesser que si « le château offre d'ouvrir » : ce n'est pas le cas, le bélier continue. Donné aux
  Verts tel quel ; la réponse de la reine viendra de sa feuille.
- **Feu** (jet de deux heures, au `de.mjs`) : porte de Fer [2] → reste au niveau 3 ; quartier de la mer [3]−2 = 1 →
  **éteint**, écrit à la main. Pas de jet de vent (tour 42).
- **Repos** : Frey 3 → 2, garnison 3 → 2. Traits : garnison 4 → 8, Hightower 11 → 6 (puis 5 après leur tir).
- **Capitaines au Crochet** à la troisième heure : `chefs.daemon` de la vue des Noirs mis à (3300, 1500).

### À reprendre au tour 42 (quatrième et cinquième heures de la nuit)

- **Porte de la tour de la barbacane** : 4 points, étayée (−1), défendue. Bélier 1d6 par heure. Feu de fagots et poix
  préparé par les Noirs : hors livret, à régler avant le jet si l'ordre le donne. Porte tombée → combat dans la
  tour à l'heure suivante (ruelle, montée, défenseur dans les étages).
- Réponse de la reine à l'offre du septon (« d'ici la mi-nuit » : la mi-nuit tombe à la fin de la cinquième heure).
- Jets de feu et de vent par l'outil (tour 42 pair et multiple de 3).

## Tour 42 — troisième jour, quatrième et cinquième heures de la nuit (la mi-nuit tombe à la fin du tour)

Annoncé avant les dés :

- **Ce qui part au début de la première heure, sur les ordres en cours.** Noirs : Broome (tour 41, « si la porte
  tient, fagots et poix, la brûler ») et les hommes du prince (« si la poutre échoue, fagots et poix ») mettent le
  feu à la porte dès le début de l'heure. Verts (ordres immédiats d'Otto) : poix, huile et torches du haut de la
  tour sur la poutre et les mantelets, deux pots à feu des engins des cours, seconde barricade dans la tour,
  porte côté barbacane barrée. Le feu éclaire la porte : pas de −2 de nuit pour ces tirs.
- **Tirs sur les hommes à la porte** : Hightower du haut de la tour (en hauteur, +2 sur ceux qui servent la porte ;
  les mantelets couvrent les meurtrières, pas le haut) ; engins des cours, sans autre modificateur.
- **La poutre et les mantelets brûlent-ils ?** Hors livret : 2d6, +1 si l'un des deux tirs a porté (7+) ; 8+ ils
  brûlent, perdus ; la seconde poutre des Frey peut être là à la seconde heure.
- **Feu à une porte par une troupe (fagots et poix)** : hors livret, **1d6 points par heure** ; l'étai de pierres ne
  le réduit pas. Le bois tombé, derrière il y a l'étai de pierres et de poutres et la barricade de tonneaux : ce
  n'est pas « un mur plein », c'est une barricade (−2) à prendre en « ruelle ».
- **La trêve.** L'ordre de la reine (silence des armes jusqu'à la mi-nuit si le château se tait) joint Broome au
  milieu de la première heure, et son héraut le crie au sud vers la quarante-cinquième minute. Le château a tiré
  avant le cri : cela ne compte pas. Après le cri, Broome écoute la porte : les Hightower ont commencé « tout de
  suite » la seconde barricade et barrent l'autre porte. 2d6 : **7+ on entend encore travailler derrière la porte**
  → la trêve est rompue par le château (condition de Broome), on reprend ; 6 ou moins → silence, Broome sonne la
  trêve, les hommes du prince cessent (leur condition), les Frey cessent les portages. Le feu déjà allumé brûle son
  heure, quoi qu'il arrive.
- **Le septon et la dame** : la reine accepte l'offre du tour 41, mais l'ordre d'Otto de ce tour ne les envoie pas
  (il demande à la place un septon au jour avec des termes écrits). Je m'en tiens à l'ordre écrit : ils ne
  descendent pas.
- **Gens de Mysaria** (ordre à la mi-temps du tour, au travail à la seconde heure) : un fait, livret 6+ juste ; selon
  la jurisprudence 4–5 rien de sûr, 3 ou moins faux. Le fait cherché est le premier de l'ordre : **un passage
  vers le château**. Juste : « le Pied-Bot tient des passages secrets entre le château et la ville ; les
  serviteurs ne savent pas où ils débouchent ». Faux : « un égout sous la tour de la barbacane » (il n'existe pas).
- **Feu de la ville** et vent : outil (tour pair, multiple de 3).

Résultats de la première heure. **Le tour s'arrête après la première heure** : la porte de la tour est tombée.
Pertes : Noirs 19 (hommes du prince), Verts 0.

- Tirs à la porte : Hightower du haut [6, 3]+1 = 10 → 4 %, 13, gênés ; engins des cours [4, 5]−1 = 8 → 2 %, 6.
- Poutre et mantelets : [6, 6]+1 = 13 → **brûlés**, perdus.
- Feu des fagots sur la porte : [5] → 4 − 5 → **la porte est tombée** (bois consumé) en fin d'heure. Écrit à la main
  (`portes`, état « enfoncee », 0). Pas de niveau de feu au secteur : le feu d'une troupe sur une porte de pierre
  ne gagne pas le quartier (le livret ne donne le prix du feu qu'au dragon).
- Trêve : [1, 1] = 2 → silence derrière la porte : vers la quarante-cinquième minute Broome sonne la trêve, les
  hommes du prince et les Frey cessent. Le château, qui n'a plus d'ordre de tirer sur des hommes qui ne bougent
  pas, se tait aussi. Le feu allumé avant brûle jusqu'au bout et la porte tombe pendant la trêve.
- Septon et dame : ne descendent pas (ordre d'Otto). À la fin de l'heure les Lamarck crient au parapet : la mi-nuit
  reste la limite.
- Les ordres « à la seconde heure » (héraut d'Otto, Nerbosc) et les gens de Mysaria (arrivés à la seconde heure)
  ne jouent pas : le tour s'arrête. Ils restent valables au tour 43 si leurs sièges les redonnent.
- `duree_tour_heures: 1` écrit dans `partie.json` : le tour 43 est la cinquième heure de la nuit et finit à la
  mi-nuit.

### À reprendre au tour 43 (cinquième heure de la nuit, jusqu'à la mi-nuit)

- La trêve tient de fait depuis la quarante-cinquième minute de la quatrième heure ; la reine a fixé la mi-nuit.
- Porte de la tour tombée : derrière, étai de pierres et barricade (−2), passage « ruelle ». Hightower 197 dans la
  tour ; quarante à la voûte. Noirs sur le mur : Broome, 80 du prince (−19), 200 Lamarck.
- Retirer `duree_tour_heures` de `partie.json` au tour 44. Pas de jet de feu au tour 43 (le jet de deux heures a été
  fait par l'outil au tour 42).
- Fin de tour (outil) : feu de la porte de Fer [6], vent calme, ne gagne rien ; vent [2], il ne tourne pas.

## Tour 43 — troisième jour, cinquième heure de la nuit (une heure, jusqu'à la mi-nuit)

Annoncé avant les dés :

- **La trêve tient des deux côtés** : tous les ordres de l'heure la gardent (Otto la fait dire à tous les postes ;
  Noirs : pas un trait avant la mi-nuit). Relèves et préparatifs silencieux des Noirs : ni l'étai touché ni
  poutre hissée, donc pas de rupture selon la condition d'Otto. Pas de dé.
- **Le septon et la dame** descendent par une échelle de la courtine sud au début de l'heure ; les Lamarck de la
  1re bande les mènent à la Gadoue et en canot vers la nef de lord Corlys (à environ 3 km à l'est) : une demi-heure
  à pied, une demi-heure de canot. Ils arrivent à la nef vers la mi-nuit ; pas de retour dans l'heure. Pas de dé.
- **Aile-d'Argent** : ordre relayé à vue par Syrax à la mi-heure ; elle descend par le sud au-dessus de l'eau et se
  pose sur le quai de la Gadoue. Hors de portée des engins et trêve : pas de tir. Ulf obéit (ce n'est pas un duel).
- **Gens de Mysaria** : le fait annoncé au tour 42 (un passage vers le château). 2d6 : 6+ juste, 4–5 rien de sûr,
  3 ou moins faux.
- La mi-nuit tombe à la fin du tour : ce qui se fait « à la mi-nuit » se joue au début du tour 44.

Résultats. Aucune perte. Chapitre 15 : on continue.

- **Gens de Mysaria** : [1, 5] = 6 → **juste** : les passages secrets du Pied-Bot existent (vérité : le roi est sorti
  par eux au tour 9). Écrit dans la vue des Noirs (`obs-passages-pied-bot`, « mj »), sans débouché.
- Septon et dame : descendus, à la nef de lord Corlys à la mi-nuit ; retour au tour 44, une demi-heure de canot et
  une demi-heure à pied, si personne ne les retient.
- Aile-d'Argent posée sur le quai de la Gadoue, « posé, au repos ». Observation « mj » dans la vue des Verts (vue
  de la courtine sud qui descend vers la Gadoue).
- Traits : la garnison cède deux heures de carreaux aux Hightower (garnison 8 → 6, Hightower 4 → 6) ; engins des
  cours : six traits rapportés de Maegor, 5 → 8 (Maegor 11 → 9). Écrit à la main.

### À reprendre au tour 44 (sixième et septième heures de la nuit, deux heures)

- Retirer `duree_tour_heures` de `partie.json` (fait en avançant le tour).
- Mi-nuit passée sans ouverture : les ordres des Noirs (Broome, Lamarck 2e, prince, Nerbosc) prévoient l'entrée
  à la mi-nuit ; la feuille du tour 44 décide. Embrasure de la porte brûlée : étai puis barricade (−2), « ruelle ».
- Pas de jet de feu au tour 44 par l'outil (pair : il jette) : un seul jet pour les deux heures.

## Tour 44 — quatrième jour, sixième et septième heures de la nuit

Annoncé avant les dés :

- **L'entrée de ser Alfred à la mi-nuit** : son ordre du tour 43 la fixe à la mi-nuit sans porte ouverte, et refuse
  tout délai sans gage livré. Le héraut d'Otto demande un délai jusqu'au jour sans gage : refusé, l'assaut part au
  début de la première heure. Le château a promis de ne pas tirer le premier : il tire dès le premier coup sur l'étai.
- **Tirs de la première heure** (nuit −2 partout ; on se bat à la lueur des braises) :
  Nerbosc (cent arcs aux lucarnes) sur le couronnement et les meurtrières (cible abritée, tireur en hauteur) ;
  Hightower par les meurtrières et poix du sommet sur la masse serrée du mur (en colonne, tireur en hauteur, −2
  pour les huis mouillés et les mantelets, comme au tour 41) ; engins des cours, deux pots dans la masse à ciel
  ouvert (en colonne). Cible des défenseurs : les Lamarck de la 2e bande, en tête.
- **Combat** « la tour côté barbacane » : attaquants Broome, Lamarck 2e, hommes du prince ; défenseurs Hightower.
  Passage « ruelle » (embrasure), barricade (étai puis seconde barricade) −2, ser Alfred à l'avant (+1). Tir
  d'appui des Nerbosc 7+ → +1 ; tir des défenseurs 7+ → attaquant gêné −1 (règle du tour 39). Crans : au troisième,
  la tour est prise ; une percée en vaut deux ; un « enfoncé » la donne. Un repoussé avec pertes sérieuses arrête
  le tour après la première heure.
- **Les débouchés des passages du Pied-Bot**, fixés maintenant et écrits dans la vérité (`_mj` de `p-larys`) : **une
  cave sous un entrepôt de la rive, au pied de la falaise du château, côté marché aux poissons**. Recherche :
  gens de Mysaria à la seconde heure (un fait : 6+ juste = la cave de la rive ; 4–5 rien de sûr ; 3 ou moins faux =
  un puits du Crochet). Coureurs : première heure au Crochet et sur la colline (la cave n'y est pas : rien) ;
  seconde heure à la rive et au marché aux poissons : 2d6, 9+ ils trouvent la cave, 6+ si le fait du réseau est juste.
- **Septon et dame** : Corlys les reçoit, leur montre les enfants, les renvoie ; une heure de retour : ils remontent
  par l'échelle de la courtine sud à la seconde heure. Vus vivants : la vue des Verts le saura (personnes, à la main).
- Première heure : Nerbosc [3, 4]−2 = 5, rien ; Hightower [3, 5]−3 = 5, rien ; engins des cours [3, 5]−1 = 7 → 2 %,
  8 Lamarck, attaquant gêné. Combat (ruelle, barricade −2, qualité −1, ser Alfred +1, gêné −1 ; relève des deux
  côtés) : [6, 3]−3 = 6 → **bloqué**, Noirs −7, Hightower −4. Colère remise à 5 (chemin de ronde, règle du tour 39).
  Pas d'arrêt du tour : bloqué n'est ni un repoussé ni une chute.
- **Seconde heure, annoncé** : la condition de ser Alfred (« si la barricade ne cède pas en une heure : tenir le bout
  de mur, enfumer la tour, sommer ses hommes ») joue : pas de second assaut. Enfumer : hors livret, compté comme une
  sommation (règle du tour 29) aux Hightower, 2d6 +1 pour la fumée dans la tour ; 10+ → moral −1. Pas de pertes.
  Engins des cours : un pot de plus sur la masse du mur (consigne d'Otto, seconde heure), en colonne, nuit.

Résultats. Pertes : Noirs 15 (Lamarck 2e 11, Broome 2, prince 2), Verts 4 (Hightower). Pas d'arrêt après la
première heure. Chapitre 15 : on continue.

- Seconde heure : engins des cours [4, 3]−1 = 6, rien ; fumée et sommation [4, 3]+1 = 8, sans effet. Mysaria
  [1, 6] = 7 → juste ; Coureurs [6, 4] = 10 → **cave trouvée** et veillée. Elle mène aux passages, pas au roi :
  rien n'en est sorti depuis le tour 9, pas de traces fraîches.
- Septon et dame : rentrés à la seconde heure ; `lieu` des deux enfants dans la vérité réécrit (lisible par les
  Verts : à bord de la nef de lord Corlys, vus vivants). Aucun écrit scellé : l'ordre de la reine ne le donnait pas.
- Fin de tour (outil) : porte de Fer [1] → feu niveau 2. Pas de jet de vent.

### À reprendre au tour 45 (huitième et neuvième heures de la nuit ; l'aube tombe à la fin du tour 46 environ)

- Tour côté barbacane : étai remaçonné, puis seconde barricade (−2), « ruelle ». Crans à 0.
- Cave des passages (marche-poissons) : veillée par deux coureurs ; Celtigar prévenu (trente hommes si l'ordre suit).
- Le jour : la nuit est tombée à la fin du tour 39 (dix-neuvième heure) ; aube vers la cinquième heure du matin,
  soit la dixième heure de la nuit, fin du tour 45.
- Correction de la ligne ci-dessus : la nuit dure dix heures (tours 15 à 25 la nuit précédente). Le tour 45 couvre
  les huitième et neuvième heures ; **l'aube vient à la fin de la dixième heure, première heure du tour 46**.

## Tour 45 — quatrième jour, huitième et neuvième heures de la nuit

Annoncé avant les dés :

- **Le passage du Pied-Bot**, fixé dans la vérité (`_mj` de `p-larys`) avant tout jet : porte basse à serrure ; boyau
  dans le roc, trois cents pas de montée, escalier, porte de chêne ferrée fermée de l'autre côté, sous la tour de
  la Main ; aucune garde (seuls Larys et ses hommes le connaissent).
- **Écrit scellé de la reine** : héraut à la mi-première heure, monté par corde à la courtine sud (l'ordre d'Otto
  le permet). Le héraut d'Otto, à la seconde heure, en accuse réception et répond selon sa condition (« nouvelle
  limite : on la portera à la reine, rien d'accordé ») : réponse en conseil avant midi.
- **Fumée de ser Alfred** (ordre en cours, rien ne l'arrête) contre la fumée combattue (eau, sable, linges, tirage) :
  sommation aux Hightower chaque heure, 2d6 sans modificateur ; 10+ → moral −1.
- **Canot de la reine à l'escadre** (ordre de débarquer les marins) : par mer, 6+, sinon perdu. Reçu : une demi-
  heure de canot, une heure pour mettre à quai et débarquer : à terre en fin de seconde heure.
- **Patrouille montée du Guet** au marché aux poissons : voit-elle passer les cent Celtigar et les cinquante Piper,
  sans torches ? 2d6, 9+ elle voit « des hommes armés sans torches vers les entrepôts de la rive » ; sinon rien
  (retouche de vision « non » jusqu'au tour 45 pour ces deux pions, côté Verts).
- **Porte basse** (seconde heure, serrurier des gens de Mysaria) : 2d6, 8+ elle s'ouvre sans bruit ; sinon elle
  résiste et on la veille. Ouverte : dix hommes montent jusqu'à la porte ferrée ; 2d6, 3 ou moins on les entend de
  l'autre côté (caves de la tour de la Main).
- **Archers du Conflans** (150) : ordre au bout d'une quarantaine de minutes, une heure de marche : au Crochet en fin
  de seconde heure ; ils donnent aux Nerbosc trois heures de flèches (2 → 5).
- Traits : la garnison porte deux heures de carreaux aux Hightower (garnison 6 → 4, Hightower 6 → 8).

Résultats. Aucune perte. Chapitre 15 : on continue.

- Canot [5, 6] = 11 → reçu ; marins à terre à la Gadoue en fin de seconde heure (`a_bord_de` retiré).
- Patrouille [1, 6] = 7 → ne voit rien. Les détachements de Celtigar et des Piper restent dans les pions de leurs
  secteurs (Culpucier, Crochet) : la vue des Verts ne les montre pas.
- Fumée : [2, 5] = 7 puis [6, 2] = 8 → sans effet.
- Porte basse : [6, 2] = 8 → **ouverte sans bruit** ; reconnaissance jusqu'à la porte ferrée : [2, 3] = 5 → pas
  entendue. Les Noirs savent : boyau, trois cents pas, escalier, porte de chêne ferrée fermée de l'autre côté, sous
  le château. Ils ne savent pas qu'elle ouvre dans les caves de la tour de la Main.
- Traits : garnison 6 → 4, Hightower 5 → 7 (ils avaient 5, non 6) ; Nerbosc 2 → 5.
- Fin de tour (outil) : vent [5], il ne tourne pas. L'outil dit « le vent tourne sur 6 » : rien.

### À reprendre au tour 46 (dixième heure de la nuit et première heure du jour)

- **Le soleil se lève à la fin de la dixième heure** (première heure du tour 46) : fin des termes de la reine.
- La porte ferrée du passage : fermée de l'autre côté (chêne ferré ; si on la force, la règle des portes à juger :
  porte de cave, sans défenseur, sous la tour de la Main où se tient Otto).
- Tour côté barbacane : étai, seconde et troisième barricades.

## Tour 46 — quatrième jour, dixième heure de la nuit et première heure du jour

Annoncé avant les dés :

- **La flamme de Syrax n'est pas donnée.** L'ordre de la reine dit : « Au lever du soleil, si le château n'a pas
  répondu, donner la flamme » et « ne pas donner la flamme si le château ouvre ou **répond** avant le soleil ». Le
  héraut d'Otto parle au début de la première heure, avant le soleil : il répond (sans dire oui) en posant trois
  points pour midi. Les Lamarck de la 1re bande le portent à la reine dans le quart d'heure (leur ordre). Je lis la
  condition à la lettre : il y a eu réponse, la flamme ne tombe pas d'elle-même ; c'est à la reine de trancher au
  tour suivant. Aucun ordre attaché à la flamme ne joue (Celtigar au passage, Nerbosc, hommes du prince, Frey).
- **Marins** (400 ; cent restent à la Gadoue) : par petits paquets sans torches jusqu'à l'entrepôt de la rive et
  les maisons voisines, avant le soleil. La patrouille montée du Guet les voit-elle ? 2d6 +1 (quatre cents hommes),
  9+ elle voit « des hommes armés, par paquets, vers les entrepôts de la rive » ; sinon rien.
- Pas d'autre jet : personne ne frappe.

Résultats. Aucune perte, aucun combat. Chapitre 15 : on continue.

- Patrouille [4, 1]+1 = 6 → ne voit pas les marins : retouche de vision « non » jusqu'au tour 46 (`vision.json`).
- Fin de tour (outil) : **porte de Fer [6] → le feu remonte au niveau 3, colère 6 contre les Noirs.** Une émeute
  par secteur : la foule de la porte de Fer existe déjà (472, au nord du quartier de la mer, née au tour 36). Elle
  ne naît pas une seconde fois ; elle se rallume. Au tour 47, avant toute parole : 2d6 +1 (le feu dans le dos),
  7+ elle charge la troupe noire la plus proche (les deux cents Levées de la part du feu, au nord du quartier de la
  mer) ; sinon elle reste houleuse. Même règle qu'aux tours 36 et 37.
- Vues : la vue des Noirs dit que la flamme n'a pas été donnée « comme votre ordre le prévoyait » ; la vue des
  Verts voit deux dragons posés à la Gadoue au jour (ils le sont depuis les tours 37 et 43).

### À reprendre au tour 47 (deuxième et troisième heures du jour)

- La reine décide (flamme ou réponse aux trois points). Midi est la limite qu'Otto se donne.
- Foule de la porte de Fer : jet de charge (ci-dessus).
- Marins cachés dans l'entrepôt : à rejuger chaque tour (patrouille au marché aux poissons).

## Tour 47 — quatrième jour, deuxième et troisième heures du jour

Annoncé avant les dés :

- **Première heure.** Foule de la porte de Fer (règle du tour 46) : 2d6 +1, 7+ elle charge avant qu'on lui parle la
  troupe noire la plus proche, les deux cents Levées de la part du feu (combat « rue ») ; sinon le chevalier et le
  septon des Piper (mi-heure) valent proclamation : colère 6 → 5, pas de charge ce tour. Héraut des Lamarck à la
  mi-heure (réponse aux trois points) ; Otto répond selon son ordre, ni oui ni non ; la herse ne se lève pas.
- **Seconde heure : la flamme** (ordre de la reine : seule une herse levée la retient). Déclenche, sur les ordres en
  cours : Aile-d'Argent (deux passes basses sur la courtine de l'est, sans feu ; Maegor tire, de jour) ; Nerbosc sur
  le couronnement de la tour (cible abritée, tireur en hauteur) ; fausse escalade des Lamarck au sud et des Frey au
  nord du bout de mur (ils ne montent que si le parapet se vide : il ne se vide pas, les cinquante de l'escalier du
  sud montent à la bannière rouge) ; démonstration des hommes du prince ; Celtigar au passage, marins derrière.
- **La porte ferrée du passage** (chêne ferré, serrure de la clef du Pied-Bot) : le serrurier, 2d6, 9+ elle s'ouvre
  sans bruit dans la demi-heure. Sinon haches : une porte de cave ferrée ne tombe pas en une demi-heure (haches
  1d3 par heure au livret) ; l'ordre de Celtigar le fait alors redescendre. Les coups de hache sont-ils entendus de
  l'autre côté ? 2d6 −2 (le bruit des murs les couvre), 6+ oui.
- **Si la porte s'ouvre** : cent Celtigar dans les caves de la tour de la Main, tiennent l'escalier, envoient dire où
  ils sont ; les marins s'engagent dans le boyau derrière eux. Découverts avant la fin de l'heure ? 2d6, 6+ oui.
- **Feu** (jet de deux heures, au `de.mjs`) : porte de Fer niveau 3, vent calme : 1d6, 1 ou moins baisse ; rien ne
  gagne (pas de vent, et la coupure du quartier de la mer tient).
- Première heure : la foule charge ([3, 4]+1 = 8) : combat « rue » contre les Levées, rapport 0,5 → [1, 4]−1 = 4,
  **repoussée** : foule −21 (451), Levées −4 ; moral de la foule 6 pour 6, tient. Colère du quartier de la mer
  « contre les peuple » remise contre les Noirs (5). La parole du chevalier et du septon des Piper à la mi-heure :
  colère de la porte de Fer 6 → 5, elle ne recharge pas.
- Seconde heure : flamme. Maegor sur Aile-d'Argent [1, 4]−2 = 3, manqué ; intimidation (colère du château 6). Nerbosc
  [4, 3] = 7 → 2 %, 4 Hightower. Serrurier [3, 6] = 9 → **la porte ferrée s'ouvre sans bruit** : les cent Celtigar
  sont dans les caves de la tour de la Main. Découverte [2, 5] = 7 → **découverts** dans le dernier quart d'heure.
- **Annoncé avant le dé** : que fait la Main, dont la tour est entrée par le bas ? Son ordre : fumée noire et repli
  sur Maegor « si la barbacane ou la cour tombent ». Une troupe dans ses propres caves n'est ni l'un ni l'autre à
  la lettre. 2d6, 7+ il juge le château forcé : fumée noire, trois coups de trompe, il passe en Maegor avec le
  prince Aemond ; sinon il fait barrer la porte des caves, appelle des hommes et reste à la tour de la Main jusqu'au
  tour suivant. Moins d'un quart d'heure : pas de combat ce tour.
- La Main : [5, 1] = 6 → elle **reste** à la tour de la Main, fait barrer la porte du haut de l'escalier des caves
  (une porte de tour barrée vaut barricade, −2, règle du tour 40) et appelle des hommes. Pas de fumée noire.
- **Les Noirs sont entrés au Donjon Rouge** (cent hommes dans les caves de la tour de la Main). Ce n'est ni pris ni
  rendu : le chapitre 15 ne s'applique pas encore.
- Feu de deux heures (`de.mjs`) : porte de Fer [2] → reste au niveau 3.
- Fin de tour (outil) : « émeute au Donjon Rouge » (colère 6 après la passe d'Aile-d'Argent). Une émeute par
  secteur : celle de la colline a été dispersée au tour 38 ; elle ne renaît pas. Colère 6, troubles.
- Pertes du tour : Noirs 4 (Levées), Verts 4 (Hightower) ; foule −21.

### À reprendre au tour 48 (quatrième et cinquième heures du jour)

- **Tour de la Main** : cent Celtigar au pied de l'escalier des caves, porte barrée au-dessus (−2) ; cent cinquante
  marins dans le boyau (deux de front). Otto à la tour, ses hommes appelés. Combat possible au début du tour.
- La garnison et les Hightower sont aux murs ; Otto a 40 hommes à la voûte, 50 sur la courtine de l'est.
- Levées de Viergétang au quartier de la mer à la première heure.

## Tour 48 — quatrième jour, quatrième et cinquième heures du jour

Annoncé avant les dés (première heure) :

- **Transmission.** Flamme de Syrax tout de suite (déclenche la fausse escalade des Lamarck au sud). Ordre de la
  reine à Celtigar : par la cave et le boyau, à la mi-heure ; marins de l'entrepôt : dans le quart d'heure, une
  demi-heure pour engager deux cent cinquante hommes à deux de front dans le boyau. Capitaines (Crochet) : un
  quart d'heure.
- **Verts, tout de suite** : cinquante Hightower de la courtine de l'est et quarante de la voûte courent à la tour de
  la Main (dix minutes) ; trente de la garnison du sud aussi. Le haut de l'escalier des caves est tenu, étayé et
  barricadé avant que l'ordre de la reine n'arrive à Celtigar. La Main passe alors en Maegor (personnes : à
  l'intérieur du château, à couvert, sans ennemi sur le chemin : pas de jet de fuite).
- **Escalier des caves** : combat « ruelle », en montée (−1), barricade (−2) ; tir des arbalètes du haut de
  l'escalier (en colonne, en hauteur) avant le combat : 7+ → attaquant gêné. Attaquants Celtigar et marins
  (ils suivent), défenseurs Hightower. Deux essais au plus (ordre de Celtigar), un par heure.
- **Escalade des Frey**, deux points de la courtine de l'est hors du bout de mur. Les cinquante de la réserve sont
  partis à la tour de la Main ; l'ordre d'Otto garde la barbacane et les tours : en face, des guetteurs de la
  garnison, une vingtaine. La table de combat se lit à la main sur les engagés réels (200 contre 20, colonne
  « 4:1 et plus ») : −3 échelle, −1 qualité, +1 si les Nerbosc réussissent leur tir sur ce parapet, −1 si les
  engins des cours touchent les échelles. Progression ou mieux : un bout de parapet pris (la tour s'arrête après la
  première heure : un rempart est tombé) ; bloqué ou repoussé : rien.
- **La herse de la barbacane** entre dans `portes` : 10 points (porte au livret), étayée (−1, règle du tour 24),
  défendue par les assommoirs (`--rempart-defendu`) ; bélier des hommes du prince ; tir du rempart sur les servants
  à +2, −2 pour les mantelets mouillés (règle du tour 33).
- **Feu** : tour pair, l'outil le jette (un jet pour deux heures).

Résultats de la première heure. **Le tour s'arrête après la première heure** : un pied pris sur un rempart (les
Frey) vaut « un rempart vient de tomber » à cet endroit ; l'assaut des caves a aussi été repoussé.
Pertes : Noirs 47 (Frey 24, Celtigar 10, marins 7, prince 6), Verts 25 (garnison 15, Hightower 6+… voir outil).

- Tirs : Nerbosc sur le parapet de l'est [6, 5] = 11 → 6 %, 13 de la garnison, appui ; moral de la garnison 9 pour 9,
  tient. Conflans sur la tour [3, 6]−1 = 8 → 4 Hightower. Engins des cours sur les échelles [6, 2]+1 = 9 → 14 Frey,
  gênés. Arbalètes du haut de l'escalier [2, 5]+1 = 8 → 6 Celtigar, gênés. Assommoirs sur le bélier (+2 −2) 7 → 6.
- **Escalier des caves** (ruelle, montée −1, barricade −2, qualité −1, gêné −1) : [1, 2]−5 = −2 → **repoussé** :
  Celtigar −4, marins −7, Hightower −2. Moral : Celtigar (chef présent) 6 pour 8, marins 7 pour 7, tiennent.
- **Escalade des Frey** (lue à la main, 200 contre 20, colonne 4:1 et plus) : [3, 6]−4 = 5 → **progression**, 5 % /
  12 % : Frey −10, garnison −2. Pertes et fatigue (3) écrites à la main ; cran 1 sur « courtine de l'est, au nord
  du bout de mur ».
- **Herse** : bélier [5] −1 (étai) = 4 → 6 sur 10 (l'outil avait écrit 5 ; corrigé).
- La Main, Tyland et Orwyle passés en Maegor (`poser`). Aemond n'a pas de pion de personne : noté dans les vues.
- Fin de tour (outil, tour pair) : feu de la porte de Fer [1] → niveau 2 (jet de deux heures avancé d'une heure,
  le tour 49 étant impair : pas de second jet). Vent [3], ne tourne pas.
- Vue des Verts : l'observation calculée des marins (« environ 490, dans le passage ») réécrite à ce que les
  Hightower voient dans l'escalier, « mj ».

### À reprendre au tour 49 (cinquième heure du jour, une heure)

- Escalier des caves : 0 cran ; Celtigar 100 + marins aux caves ; Hightower 90 + garnison 30 en haut, barricade.
- Frey : un pied au nord du bout de mur (cran 1) ; ils peuvent descendre vers la cour ou la barbacane.
- Herse : 6 points, étayée, défendue.
- Retirer `duree_tour_heures` au tour 50.
- Correction : pertes vertes du tour 48 = 21 (garnison 15, Hightower 6).

## Tour 49 — quatrième jour, cinquième heure du jour (une heure)

Annoncé avant les dés :

- **Vermithor** supprime les engins des cours (ordre de la reine, même secteur : immédiat ; Hugh obéit, ce n'est pas
  un duel). Les engins tirent avant l'action : Maegor (outil) ; les engins des cours n'ont que deux engins pointés
  haut (ordre d'Otto du tour 44) : 2d6 +1 (deux engins ÷ 2) −4 (taille) +1 (c'est cette batterie qu'il vise), lu à la
  main sur la table des scorpions. Puis supprimer : 2d6 + feu, 8+ la batterie ne tire pas de l'heure, 11+ détruite.
- **La tour côté barbacane, prise des deux côtés.** Les hommes du prince ont l'ordre (tour 48) de donner l'assaut à
  fond « dès que les Frey prennent pied sur le parapet » : c'est fait, l'assaut part au début de l'heure sur
  l'étai de l'embrasure ; les Frey (ordre au quart d'heure) attaquent la porte de la tour sur leur chemin de
  ronde. Un seul combat : attaquants hommes du prince et Frey, défenseurs Hightower (une cinquantaine dans la tour) ;
  passage « rue » (deux portes de ruelle), barricade −2, attaque des deux côtés à la fois +2 (« de flanc ou de
  dos »), tir d'appui du Conflans sur la tour 7+ → +1, tir des arbalètes de la tour 7+ → gêné −1. Crans sous le nom
  « la tour côté barbacane » ; au troisième (ou enfoncé), la tour est prise.
- **Herse** : la garnison double les étais, chariots et pavés dans la voûte : −2 par jet de bélier désormais (au lieu
  de −1). Assommoirs sur les porteurs : +2 bélier, −2 mantelets.
- **Ce qui n'arrive pas dans l'heure** : Lamarck 2e (ordre à la mi-heure, montée et relève au dernier quart
  d'heure), cent Nerbosc et cent cinquante Piper (ordre au quart d'heure, une demi-heure de chemin) : sur le parapet
  en fin d'heure, sans combat (moins d'un quart d'heure). Celtigar tient les caves et fait du bruit.
- **Héraut d'Otto** sur la barbacane : les Noirs n'ont pas d'ordre pour répondre ; transmis à la reine.
- Engins de Maegor [3, 1]−2 = 2, manqué ; engins des cours [1, 3]−2 = 2, manqué. **Vermithor supprime : [3, 3]+5 = 11 →
  la batterie des cours est détruite.** Endurance 3/4.
- Tirs : Conflans sur la tour [4, 3]−1 = 6, rien. Arbalètes de la tour sur les hommes du prince [6, 6]+1 = 13 → 6 %,
  18 hommes, test ; assommoirs sur le bélier 7 → 6. Moral des hommes du prince : 7 pour 6 → **ébranlés**. Leur ordre
  arrête le travail à trente pertes (6 au tour 48, 24 ici) : **ils ne donnent pas l'assaut** à l'étai.
- Herse : bélier [4] −2 (étais redoublés) = 2 → 4 sur 10 (l'outil avait écrit 2 ; corrigé).
- **Annoncé** : les Frey attaquent donc seuls la porte de la tour sur leur chemin de ronde (ordre au quart d'heure) :
  « ruelle », barricade (porte barrée) −2, sans le +2 des deux côtés, fatigue 3.
- Combat de la tour côté barbacane (Frey seuls, ruelle, barricade −2, qualité −1, fatigue −1) : [6, 3]−4 = 5 →
  **bloqué** : Frey −7 (fatigue 4), Hightower −4. Les Frey masquent la tour, comme leur ordre le veut.
- Pertes : Noirs 31 (prince 24, Frey 7), Verts 4 ; batterie des cours détruite.
- Fin de tour (outil) : les crans de la courtine de l'est et de l'escalier des caves reviennent à 0 faute de
  combat. Les Noirs tiennent toujours physiquement le second bout de parapet. « Émeute au Donjon Rouge » : écartée,
  une par secteur (tour 47).
- Vue des Verts : Lamarck, Nerbosc et Piper vus montant en fin d'heure par les échelles des Frey, sans nombre.

### À reprendre au tour 50 (sixième et septième heures du jour, deux heures ; midi à la fin de la sixième)

- Retirer `duree_tour_heures` de `partie.json` (fait).
- Herse : 4 points, étais redoublés (−2), assommoirs servis. Hommes du prince ébranlés (n'attaquent pas au tour 50).
- Second bout de parapet : Frey (épuisés, fatigue 4), deux cents Lamarck 2e, cent Nerbosc, Piper montant ; en face,
  cinquante Hightower au bas des escaliers. Tour côté barbacane : étai, trois barricades, porte barrée.

## Tour 50 — quatrième jour, sixième et septième heures du jour (midi à la fin de la sixième)

Annoncé avant les dés (première heure) :

- **Vermithor brûle** les hommes de la Main au pied des escaliers de la courtine de l'est (ordre relayé de dragon à
  dragon par Syrax, à vue : mi-heure). Hugh obéit (ce n'est pas un duel ni une proie dragon). Engins de Maegor :
  leur ordre ne les fait tirer que sur un dragon qui se pose ou passe bas sur Maegor, le pont ou la cour devant le
  pont : le pied du mur de l'est n'en est pas : pas de tir. Outil : brûler une troupe dans les murs (pertes feu × 2 %
  sur le pion, comme les tirs ; test à −1 ; le secteur prend feu).
- **Descente des Lamarck** (ordre à la mi-heure, juste après la passe) : combat « ruelle » (escalier de la
  courtine), barricade −2 (tonneaux et charrettes), dragon qui a brûlé ce défenseur +2, tir d'appui des Nerbosc du
  parapet 7+ → +1, arbalètes du bas des degrés 7+ → gêné −1. Les Piper suivent sans prendre la tête (attaquant
  joint, pour la relève). Crans sous « escalier de la courtine de l'est » ; progression ou mieux : le pied de
  l'escalier est pris.
- Hommes du prince : ils n'attaquent pas ce tour (ébranlés) ; cent gardent le bélier, le reste monte en seconde
  vague quand Piper et arcs sont passés.
- Vermithor brûle : 10 % des Hightower (18), endurance 2/4, feu 1 au château (colère 6, déjà au plus haut). Moral
  des Hightower (à l'abri, −1) : 8 pour 7 → **ébranlés**. Nerbosc du parapet [1, 3] = 4, rien. Arbalètes [3, 2] = 5, rien.
- **Erreur de ma main** : le combat de la descente a été lancé avec `--essai`. Les dés sont jetés et ne se rejouent
  pas : [2, 4]−1 = 5 → **bloqué** (Lamarck −5, Piper −2, Hightower −4), appliqué à la main dans la vérité.
- Seconde heure, annoncé : bloqué n'est pas repoussé ; les Lamarck tiennent l'escalier et repoussent sur le pied des
  degrés (même passage, sans le dragon, qui reste haut). Les Hightower sont ébranlés : une progression leur coûte
  un cran de plus (livret). Nerbosc : leur dernière heure de flèches avant la demi-heure gardée.
- Seconde heure : Nerbosc [1, 6] = 7 → 2 %, 3 Hightower, appui ; flèches 1. Arbalètes [4, 1] = 5, rien. Combat (ruelle,
  barricade −2, qualité −1, appui +1) : [5, 2]−2 = 5 → **bloqué** : Lamarck −5, Piper −2, Hightower −4.
- Pertes : Noirs 14 (Lamarck 10, Piper 4), Verts 29 (Hightower). Pas d'arrêt du tour : rien n'est tombé, personne
  n'a été repoussé.
- Fin de tour (outil) : porte de Fer [3] reste 2 ; Donjon Rouge [5]−2 = 3, reste 1 (le feu de Vermithor). « Émeute »
  au Donjon Rouge : écartée, une par secteur.

### À reprendre au tour 51 (huitième et neuvième heures du jour)

- Escalier de la courtine de l'est : 0 cran ; Lamarck et Piper à mi-degrés ; Hightower 150, ébranlés, fatigue 2.
- Vermithor 2/4. Nerbosc : une heure de flèches (la demi-heure gardée).
- Herse : 4 points. Hommes du prince ébranlés (le test date du tour 49 : ils peuvent attaquer au tour 51).

## Tour 51 — quatrième jour, huitième et neuvième heures du jour

Annoncé avant les dés (première heure) :

- **Deux ordres noirs qui ne s'accordent pas** : la reine fait tenir les Lamarck en haut de l'escalier « sans plus
  descendre » ; les capitaines font descendre les Piper par des échelles de part et d'autre de l'escalier en
  comptant que les Lamarck « pressent de face ». Chacun suit l'ordre de son siège : les Lamarck ne descendent pas.
- **Conflans au parapet** (ordre au quart d'heure, une demi-heure pour monter) : tir à la mi-heure sur le pied de
  l'escalier (cible abritée : le gros est sous la pierre, à vingt pas ; tireur en hauteur). Les pierres jetées par
  les hommes du prince : pas d'effet chiffré à part, elles vont dans le même tir.
- **Les Piper descendent** (après le tir, vers la quarantième minute) et tombent sur la barricade ; le gros des
  Hightower, posté sous la pierre pour charger « celui qui débouche », les reçoit avec les quarante de la garnison
  venus en renfort. Combat « rue » au pied du mur, défenseurs Hightower et garnison : pas de barricade (prise de
  côté), pas de flanc non plus (le gros n'est pas pris de flanc, il charge) ; tir d'appui 7+ → +1. Défenseurs
  ébranlés : une progression leur coûte un cran de plus. Arrêt des Piper à quarante pertes (leur ordre).
- Héraut d'Otto (trêve des blessés) : les Noirs n'ont d'ordre que de redire les termes ; rien ne cesse à l'est.
- Vermithor se pose à la Gadoue (relayé par Syrax, mi-heure) ; marins : trois cents ressortent du passage.
- Conflans du parapet [2, 5]−1 = 6, rien (pas d'appui). **Combat des Piper descendus, de nouveau lancé par erreur avec
  `--essai`** ; les dés ne se rejouent pas : [2, 6]−2 = 6 → **bloqué** (qualité −1, relève du défenseur −1) : Piper
  −14 (179, fatigue 3), Hightower −3 (147, fatigue 3), garnison −4 (203, fatigue 3), écrits à la main.
- Seconde heure, annoncé : bloqués au pied du mur, pas rejetés, à quatorze pertes sur quarante permises : les Piper
  pressent encore la barricade (même combat, une passe). Tir du Conflans d'abord.
- Seconde heure : Conflans [1, 4]−1 = 4, rien. Combat (qualité −1, relève du défenseur −1, attaquant fatigué −1,
  défenseur fatigué +1) : [3, 6]−2 = 7 → **bloqué** : Piper −14 (165, fatigue 4), Hightower −4, garnison −5.
- Pertes : Noirs 28 (Piper), Verts 16 (Hightower 7, garnison 9).
- Feu de deux heures (`de.mjs`) : porte de Fer [6] → **niveau 3**, colère 6 ; voisins +1 à la main : quartier de
  la mer 5 → 6 (la foule de la porte de Fer y est déjà : pas d'émeute nouvelle, une par secteur ; elle pourra
  charger au tour 52, même règle qu'au tour 47). Donjon Rouge [2]−2 = 0 → **éteint**. Je n'ai pas trouvé dans
  `secteurs.json` la liste des voisins de la porte de Fer : seuls le quartier de la mer et la rue de Fer (déjà à 6)
  ont pris +1.
- Fin de tour (outil) : vent [5], ne tourne pas. « Émeutes » écartées (une par secteur).
- **Deux erreurs de ma main ce tour et au tour 50** : `--essai` lancé au lieu du combat réel. Dorénavant le combat
  se lance sans `--essai` ; l'essai ne sert plus qu'à vérifier un appel sans dé (il n'y en a pas : à éviter).

### À reprendre au tour 52 (dixième et onzième heures du jour)

- Piper dans la cour au pied du mur (165, fatigue 4) ; Lamarck 2e en haut de l'escalier ; Hightower 143 ébranlés,
  fatigue 4 ; garnison 198 fatigue 4.
- Foule de la porte de Fer au quartier de la mer : jet de charge (colère 6).
- Nuit à la fin de la quatorzième heure (fin du tour 53).

## Tour 52 — quatrième jour, dixième et onzième heures du jour

Annoncé avant les dés :

- **Remontée des Piper** (ordre au quart d'heure) : les archères basses des tours de l'est tirent sur le pied du mur
  et les échelles (ordre d'Otto) : tir Hightower, en colonne (échelles), en hauteur. Le Conflans couvre la remontée
  (ordre du tour 51) : tir sur les archères (abritées, en hauteur). Le gros des Hightower ne charge pas (leur ordre :
  seulement s'il s'avance) : pas de combat.
- **Foule de la porte de Fer** (colère 6 au quartier de la mer) : 2d6 +1 (feu dans le dos), 7+ elle charge les Levées
  de la coupure avant qu'on lui parle ; sinon l'offre de pain et de solde des Levées (mi-heure) vaut proclamation,
  colère 5.
- Hérauts : la lettre d'Alicent (trêve de la nuit) et les conditions de la reine (armes déposées avant le soleil
  couché, sortie par la Gadoue, le roi reste) se croisent ; ni l'une ni l'autre n'a d'ordre de répondre ce tour.
- Feu de la porte de Fer : combattu par les Levées (−2) au jet de fin de tour.
- **Plan du château** (nouvelle consigne) : complété dans `donnees/donjon.json` avec les lieux que seuls les Verts
  connaissent ; « emplacement supposé » retiré à la grande cour, à Maegor et à la tour de la Main (survolés de jour
  par Vermithor et Aile-d'Argent aux tours 47 à 50). Postes écrits sur les pions engagés.

Résultats. Pertes : Noirs 7 (Piper), Verts 6 (Hightower). Pas de combat.

- Foule [2, 3]+1 = 6 → ne charge pas ; colère du quartier de la mer 6 → 5 (pain et solde des Levées).
- Conflans sur les archères [5, 5]−1 = 9 → 4 %, 6 Hightower ; archères sur la remontée [2, 6]+1 = 9 → 4 %, 7 Piper.
- Fin de tour (outil, tour pair) : porte de Fer [6]−2 (combattu) = 4 → reste au niveau 3. Vermithor 4/4.
- **Plan du château** : sept lieux connus des seuls Verts ajoutés à `donnees/donjon.json` (sous la pierre au pied de
  la courtine de l'est, seconde barricade, escalier des caves, salle des assommoirs, barricade de la voûte, seconde
  porte, pont-levis de Maegor). Notes « emplacement supposé » retirées (grande cour, tour de la Main, Maegor : vus
  de jour d'en haut par les dragons). `outils/chateau.mjs` n'a pas pu être lancé ici (refusé) : JSON vérifié à la
  main. Postes écrits sur dix-huit pions ; « vu » sur la barricade du bas, les deux tours de l'est, la courtine
  sud et Vhagar. Les Archers du Conflans (pion surtout à la Vieille Porte) n'ont pas de postes : leurs cent
  cinquante du parapet n'ont pas de lieu propre hors du château.
- `etat/chateau-noirs.json` mis au tour 52.

### À reprendre au tour 53 (douzième et treizième heures du jour ; la nuit à la fin de la quatorzième)

- Les conditions de la reine (armes déposées avant le soleil couché) et la lettre d'Alicent (trêve de la nuit,
  parole à l'aube) se croisent : aux feuilles du tour 53 de répondre.
- Levées 1re bande au feu de la porte de Fer à la première heure.

## Tour 53 — quatrième jour, douzième et treizième heures du jour

Annoncé avant les dés :

- **L'heure de la flamme.** L'ordre de la reine dit « à la mi-tour… la nuit faite ». La nuit tombe à la fin de la
  quatorzième heure (tour 54) : au début de la treizième, il fait encore jour, soleil bas. L'ordre fixe le moment
  (mi-tour) et ce qui seul retient la flamme (armes déposées, herse levée) : la réponse écrite d'Otto ne la retient
  pas. **La flamme tombe au début de la seconde heure, de jour.**
- **Vermithor supprime le parapet de la courtine sud** (livret : 2d6 + feu, 8+ le pion visé ne tire pas et ne compte
  pas de l'heure). Engins de Maegor : la courtine sud n'est ni Maegor, ni le pont, ni la cour devant le pont : ils
  ne tirent pas (ordre d'Otto).
- **Les marins** (trois cents, ordre à la mi-première heure, au pied sud avant la fin de l'heure) montent par les
  échelles des Lamarck après la passe. Parapet supprimé : il se franchit sans combat (livret, rempart sans
  défenseur) ; puis les quarante de la courtine sud remontent de dessous la pierre (leur ordre) et l'on se bat sur
  le chemin de ronde : « ruelle », sans barricade, dragon qui a supprimé ce défenseur +2. Parapet non supprimé :
  escalade (−3), table lue à la main sur les engagés réels (au plus 200 contre la quarantaine du sud et ceux qui
  accourent).
- **À la flamme**, sur les ordres en cours : Nerbosc à plein sur le pied de l'escalier et les archères (tir) ;
  hommes du prince et Lamarck 2e : bruit, sans assaut.
- **Voleur-de-Moutons** : ordre au camp à la mi-première heure ; vol bas loin du château ; posée à l'ouest du Crochet.
- Feu : jet de deux heures au `de.mjs` (tour impair).

Résultats. Pertes : Noirs 6 (marins), Verts 6 (garnison). Chapitre 15 : on continue.

- Vermithor supprime le parapet sud : [4, 6]+5 = 15 → supprimé (« 11+ détruite » ne vaut que pour une batterie).
  Endurance 3/4. Pas de tir de Maegor.
- Nerbosc sur le pied de l'escalier [1, 3] = 4, rien ; flèches 0.
- Combat sur le chemin de ronde de la courtine sud (marins contre garnison, ruelle, dragon +2, qualité −1, défenseur
  fatigué +1, défenseur mieux protégé −1) : [5, 5]+1 = 11 → **progression** : marins −6, garnison −6 (fatigue 5).
  Cran 1 sur « courtine sud ». Moral de la garnison 7 pour 8, tient.
- Feu de deux heures (`de.mjs`) : porte de Fer [6]−2 = 4, reste au niveau 3.
- **Postes** : à mon arrivée, les `postes` de plusieurs pions avaient été réécrits hors de mes mains (sans effectifs
  pour les Verts). J'ai remis ceux qui changeaient ce tour (marins, hommes du prince, Nerbosc, garnison,
  Hightower, Vermithor, Orties) ; les autres sont laissés tels qu'ils étaient. Champ `engage` posé sur les postes au
  combat. Lieu « Échelles de la courtine sud » ajouté au plan (connu des deux camps). `outils/chateau.mjs` refusé
  ici : postes écrits à la main.

### À reprendre au tour 54 (quatorzième heure du jour, puis première heure de la nuit ; la nuit tombe entre les deux)

- Courtine sud : 1 cran aux Noirs ; marins 150 sur le parapet, 144 aux échelles ; garnison sud 34, épuisée.
- Réponse du conseil promise « à l'aube ».

## Tour 54 — quatrième jour, quatorzième heure du jour (la nuit tombe à la fin de l'heure)

Annoncé avant les dés :

- **Les marins poussent dès le début de l'heure** sur leur ordre du tour 53 (« le parapet pris… prendre le premier
  escalier qui descend »), le nouvel ordre (mi-heure) dit la même chose. Cent quarante-quatre de plus montent.
- **La garnison se replie aussitôt** : son ordre dit « si l'ennemi… attaque en force avant la nuit : ne pas
  attendre, fumée noire et trois longs coups de trompe, repli immédiat sur Maegor ». Cent quarante-quatre marins sur
  trente-quatre hommes, c'est « en force ». Les Hightower suivent la fumée noire (leur ordre). Pas de combat : la
  trentaine du sud décroche sans se battre, le parapet est cédé. Les ordres noirs ne font poursuivre personne
  vers Maegor (« ne pas aller vers Maegor ni vers Vhagar ») : le repli se fait par le chemin jalonné, arrière-garde
  de trente au pont, pont levé en fin d'heure.
- **Ce que voient les Noirs** : les hommes du prince ont pour condition de descendre « si l'on voit les hommes de la
  Main quitter le pied du mur » : ils prennent la barricade du bas, vide. Les Lamarck de la 2e bande trouvent la
  tour du sud-est vide. Les marins prennent le haut de l'escalier de la courtine sud. Personne n'entre dans la
  tour côté barbacane ni dans la tour de la Main (pas d'ordre).
- **Tirs sur le repli** (ordre des Nerbosc au quart d'heure, « tout ce qui traverse la cour ») : Nerbosc (avec la
  moitié des flèches du Conflans) sur les Hightower qui passent sous les voûtes (abrités, en hauteur).
- **Le tour s'arrête après cette heure** : toute l'enceinte extérieure tombe aux Noirs. Le Donjon Rouge n'est pas
  « pris » au sens du chapitre 15 : Maegor tient, pont levé, avec la Main, les reines et le prince Aemond.

Résultats. Pertes : Noirs 0, Verts 5 (Hightower). Le tour s'arrête après la première heure (l'enceinte tombe).

- Nerbosc : la moitié des flèches du Conflans passée à la main (Nerbosc 0 → 3, Conflans 7 → 4) ; tir sur le repli
  [4, 6] = 10 → 4 %, 5 Hightower.
- **Repli des Verts en Maegor** (fumée noire à la première heure) : sans combat ; postes des Verts tous en Maegor.
  Les Noirs postés : marins sur la courtine sud et le haut de l'« Escalier de la courtine sud » (lieu ajouté au
  plan) ; Lamarck 2e dans la tour du sud-est et l'escalier de l'est ; hommes du prince à la barricade du bas.
- **Chapitre 15** : le Donjon Rouge n'est ni pris ni rendu tant que Maegor tient. L'enceinte extérieure est aux Noirs.
  On continue.
- Plan : vus ce tour par les Noirs (des parapets, de jour) et passés à « verts, noirs » : sous la pierre au pied de
  l'est, seconde barricade, barricade de la voûte, seconde porte, pont-levis de Maegor (note « emplacement
  supposé » retirée de ce dernier, posée par un autre que moi).
- Fin de tour (outil) : porte de Fer [6]−2 = 4, reste au niveau 3 ; vent [5], ne tourne pas.
- `duree_tour_heures: 1` écrit pour le tour 55 (première heure de la nuit).

## Tour 55 — quatrième jour, première heure de la nuit (une heure)

Annoncé avant les dés :

- **Vermithor sur Vhagar** (ordre de la reine relayé par Syrax, à vue : mi-heure). Hugh est vénal : contre une proie
  au sol, 8+ à chaque fois (règle du tour 33). S'il pique : les engins de Maegor tirent (leur ordre : un dragon bas
  sur « la cour devant le pont », c'est la grande cour), nuit −2. Puis duel jeté en `--essai` et lu à la main avec
  **+2 pour Vermithor** (Vhagar au sol, sans cavalier, pris d'en haut de nuit : même règle qu'au tour 16) ;
  résultats écrits à la main. Voleur-de-Moutons : pas d'ordre des capitaines, elle ne bouge pas.
- **Aile-d'Argent** intimide les créneaux de Maegor (mi-heure) : les engins de Maegor tirent aussi sur elle (elle
  passe bas sur Maegor), nuit −2. Une batterie tire sur chaque dragon qui agit bas à sa portée.
- **Lamarck 2e bande** (cent du bas de l'escalier) vers le dos de la barbacane ; **hommes du prince** : patrouilles
  dans la tour côté barbacane et la barbacane, puis la voûte et la herse du dedans. Tout est vide (vérité) : pas de
  combat. Vider une voûte bourrée d'étais, de chariots et de pavés et lever une herse tordue demande plus d'une
  heure : la barricade de la voûte est dégagée à moitié en fin d'heure, la herse reste baissée (pas de dé : c'est
  du travail, pas une épreuve).
- Coureurs en écoute, Piper au repos : rien.

Résultats :

- **Hugh (Vermithor)** : [3,3] = 6 < 8 → ne pique pas sur Vhagar ; reste haut toute l'heure. Pas de duel.
- **Engins de Maegor sur Aile-d'Argent** : jet −1 → manqué. Note après coup : l'ordre de la Main (rang 1) voulait
  que les servants restent sous la pierre sauf si un dragon se pose sur Maegor. Le jet n'aurait pas dû être déclaré ;
  comme il a manqué, rien ne change. Les comptes rendus disent qu'aucun trait n'est parti, et c'est l'ordre qui
  fait foi. Erreur notée, non reproduite.
- **Intimidation d'Aile-d'Argent** : servants sous la pierre ; colère donjon-rouge déjà 6.
- Tour côté barbacane et salle des assommoirs prises vides (salle-assommoirs → connue des Noirs). Barricade de la voûte
  à moitié dégagée, herse baissée. Pas de combat, pas de perte. Nerbosc : `engage` retiré.
- Héraut de Maegor : entendu par les hommes du prince (bannière blanche, rencontre de l'aube, preuve du septon).
- Comptes de la Main (sans dé, au jugé) : vivres de Maegor pour trois semaines, puits et citernes pleins, deux heures
  de traits.
- Fin de tour : rappels d'émeute (porte-fer, donjon-rouge, rue-fer), de Vhagar au tour 30 et des scorpions de la porte
  de Fer (abandonnés) **ignorés**, ils sont périmés. Feu : tour impair d'une heure, aucun jet (le dernier était au tour 54).

À reprendre : la herse est dégagée du dedans dès que la voûte est vidée (encore environ une heure de travail). La
rencontre de l'aube est demandée par la Main. Le prochain tour dure deux heures (deuxième et troisième heures de la nuit).

## Tour 56 — quatrième jour, deuxième et troisième heures de la nuit (deux heures)

Pas de parole de vive voix. Messagers de la reine : cavaliers en terrain ami, ils arrivent (13 à 20 min), et les ordres aux dragons sont relayés par Syrax à la mi-heure. Coureurs des capitaines : un quart d'heure.

Annoncé avant les dés :

- **Première heure, dragons.** Vermithor attend Voleur-de-Moutons dans son aile, et Orties attend que Vermithor pique : aucun des deux ne bouge. Aile-d'Argent ne passe qu'avec Vermithor : rien non plus.
- **Seconde heure, dragons.** La suite de l'ordre s'applique : Aile-d'Argent passe bas sur Maegor sans brûler. Ulf est vénal mais obéit à ce qui n'est pas un duel, donc il passe. Les engins de Maegor ne tirent pas : la Main a ordonné de ne jamais viser une bête qui passe sans flamme. Hugh est vénal : 2d6, il pique sur Vhagar sur 8+ (règle du tour 33). S'il pique, le feu se voit de tout le quartier : Orties le voit du Crochet et décolle (signal perçu). Duel Vermithor + Voleur-de-Moutons contre Vhagar, au sol, sans cavalier, pris d'en haut de nuit : +2 aux attaquants (règle du tour 16). Je le jette en `--essai` et je l'écris à la main. Les engins de Maegor ne tirent pas : aucun dragon ne se pose ni ne crache sur Maegor.
- **Scorpions des marins** (deux des six engins pris à la Gadoue) : il faut les rebander, les rouler 1,2 km puis les hisser par l'escalier de la tour du sud-est. Un seul jet, 2d6 −1 (nuit) : 9+ les deux sont en batterie à la fin de la seconde heure ; 5 à 8 les deux sont au pied de la tour et seront montés au début du tour suivant ; 4 ou moins, un seul engin est réparable et il est au pied de la tour.
- **Voûte et herse.** La première heure finit de vider la barricade de la voûte (travail, pas de dé). Seconde heure, lever la herse tordue au levier : 2d6 +1 (les deux côtés travaillent). 8+ levée et étayée haute, la porte est ouverte ; 5 à 7 levée d'un mètre et étayée, on passe courbé un par un ; 4 ou moins coincée, elle ne bouge pas.
- **Flèches** : le train de l'ost est au camp devant la porte des Dragons. 2d6 : 7+ la charrette arrive à la seconde heure, Nerbosc +3 heures de flèches ; 4 à 6 elle arrive au début du tour suivant (les dix hommes la cherchent) ; 2 ou 3 il n'y a plus de gerbes au train.
- **Héraut des Lamarck (1re bande)** devant le pont, hors de portée d'arc : la nuit est calme, Maegor l'entend. Pas de dé.
- **Repos.** Deux heures valent deux crans de fatigue pour qui dort en entier (Piper, Frey, Conflans, Hightower) et un cran pour qui dort par moitiés ou par tiers (hommes du prince, garnison). « Ébranlé » ne dure que le tour qui suit (règle du tour 50) : les hommes du prince, les Lamarck 1re bande et les Hightower n'ont pas combattu depuis un tour entier, ils repassent « en ordre ».

Résultats :

- **Hugh** : [5,1] = 6, il ne pique pas. Vermithor reste haut et Orties ne décolle pas. Aile-d'Argent a passé à la seconde heure (outil : colère donjon-rouge 6). Engins de Maegor : pas de tir, selon l'ordre de la Main. Foule de la colline : moral 6 contre 3, ébranlée (outil).
- **Scorpions des marins** : [4,6] −1 = 9. Les deux sont en batterie à la tour du sud-est à la fin de la seconde heure. Nouveau pion `n-scorpions-gadoue` (2 engins, 10 servants pris aux marins, 12 traits, ceux de la Gadoue). `v-scorpions-gadoue` passe à 4 engins et 0 trait. **Règle** : des servants marins tirent à −1 (`--mod -1`). Les guetteurs de Maegor ont vu une charge hissée, sans savoir laquelle (observation vague écrite à la main ; la source « au contact : Vhagar » donnée par le script a été remplacée).
- **Herse** : [1,5] +1 = 7. Levée d'un mètre et étayée (porte « entrouverte »). Règle : on passe courbé, un par un. Pour une troupe, ce n'est pas un passage, il faut d'abord lever la herse en grand (nouveau travail d'une heure, 2d6 +1, 8+).
- **Flèches** : [2,3] = 5. La charrette arrive au début du tour 57 : Nerbosc +3 heures de flèches à ce moment-là.
- **Repos** : outil −1. Un second cran à la main pour Hightower (3→2), Frey (3→2) et Piper (3→2). Conflans déjà à 0. Garnison à 4 : elle dort par tiers, un seul cran.
- **États** : hommes du prince, Lamarck 1re bande et Hightower repassent « en ordre » (règle du tour 50).
- **Feu** : un seul jet pour les deux heures, porte-fer 3 → reste. Rappels périmés (émeutes, Vhagar au tour 30, scorpions de la porte de Fer abandonnés) ignorés.
- Correction : `vues.mjs` a été lancé avant la correction de la fatigue des Piper. La vue des Noirs a été corrigée à la main (2), sans relancer le script.

À reprendre : nouvelle déclaration Hugh à chaque ordre de piquer. Les scorpions de la tour du sud-est sont à portée de la grande cour (Vhagar). La charrette de flèches arrive au début du tour 57. La rencontre de l'aube est proposée des deux côtés, mais la trêve des Noirs exclut Vhagar.

## Tour 57 — quatrième jour, quatrième et cinquième heures de la nuit (deux heures)

Pas de parole de vive voix. Messagers de la reine : cavaliers en terrain ami, ils arrivent (12 à 20 min). Les dragons reçoivent l'ordre relayé par Syrax à la mi-heure ; Aile-d'Argent passe donc à la mi-heure de chaque heure. Coureurs des capitaines : un quart d'heure. Vermithor n'a pas d'ordre nouveau : il suit le précédent (« dès que Voleur-de-Moutons est dans son aile, piquer »).

Annoncé avant les dés :

- **Première heure, dragons.** Orties décolle au quart d'heure et se range dans l'aile de Vermithor : la condition est remplie. Hugh est vénal : 2d6, il pique sur 8+. S'il pique, c'est un duel Vermithor + Voleur-de-Moutons contre Vhagar, au sol, sans cavalier : +2 aux attaquants (règle du tour 16). Je le jette en `--essai` et je l'écris à la main ; la seconde heure se joue de même si Vhagar vit. Les engins de Maegor ne tirent pas (ordre de la Main). S'il ne pique pas, Orties se repose au Crochet à la fin de la première heure (sa condition), et Vermithor n'a plus de raison de piquer à la seconde.
- **Aile-d'Argent** intimide Maegor à chaque heure (outil), sans tir de Maegor (ordre de la Main).
- **Scorpions de la tour du sud-est sur Vhagar couché.** Le livret ne permet d'attaquer un dragon posé qu'à une troupe au contact. Je retiens que des engins peuvent tirer sur une bête immobile, avec la table des scorpions : 2d6 + 1 (deux engins) − 5 (taille) + 2 (cible posée et immobile) − 1 (nuit, mais cible éclairée de torches) − 1 (servants marins) = 2d6 − 4, soit 8 au mieux. **Aucune blessure possible**, donc pas de dé de blessure. Un trait part par heure (12 → 10). Vhagar est piqué par les traits : 2d6 par heure de tir. 10+ il se dresse et crache sur la tour du sud-est (« brûler un point », troupe sur rempart, avec son feu) ; 7 à 9 il gronde, se débat et se traîne de quelques pas dans la grande cour ; 6 ou moins il ne bouge pas.
- **Traits des engins détruits des cours** (cinq restaient à la batterie détruite au tour 49) : à la seconde heure, les marins fouillent, 2d6, 7+ ils les trouvent (+5).
- **Herse.** Pour la lever en grand, la règle du tour 56 donne une heure de travail, 2d6 +1, 8+. On jette à la première heure et, en cas d'échec, de nouveau à la seconde.
- **Celtigar à la poterne de l'ouest** : la garde l'a quittée au repli, par l'intérieur. 2d6, 6+ elle a été barrée du dedans : on reste à couvert et on prévient la reine. Sinon on entre. La porte de la tour de la Main, laissée fermée à clef, est forcée au levier en une demi-heure, sans dé. On fouille la tour : les pièces de la Main ont été vidées au repli, puisque le repli était préparé ; personne. Démurer la porte du haut de l'escalier des caves demande une heure de travail.
- **Lamarck 1re bande** : à la seconde heure, deux cents descendent à la salle du Trône si Vhagar ne se débat pas. La salle est vide (vérité). Maegor ne tire pas (ordre).
- **Flèches** : la charrette arrive au début du tour (dé du tour 56) : Nerbosc +3. Les coureurs la croisent.

Résultats en cours : Hugh [2,1] = 3, il ne pique pas. Poterne [4,4] = 8, barrée. Herse [2,5] +1 = 8, levée en grand à la première heure. Vhagar, première heure : [1,1] = 2, il ne bouge pas. Vhagar, seconde heure : [5,5] = 10, **il se dresse et crache sur la tour du sud-est**. Traits des cours : [3,5] = 8, retrouvés.

Annoncé avant les dés, pour le crachat de Vhagar : l'outil refuse un dragon sans endurance, je l'applique donc à la main selon la table « brûler un point », troupe sur un rempart. Vhagar a 1 de feu après ses blessures. Pertes 2 % des 150 hommes de la tour, soit 3 (Lamarck 2e −2, marins −1, servants à couvert dans l'escalier). Le secteur monte au niveau de feu 1 (prix du feu dans les murs). Colère +1 contre le camp du dragon, les Verts : elle est à 6 contre les Noirs, je la compte en déduction, 6 → 5 contre les Noirs. Tests de moral à −1 (`--mod -1`) pour les servants des scorpions et pour la 2e bande des Lamarck, dont cent hommes sont dans la tour. Les marins, dont la tour ne tient que 40 hommes sur 477, ne testent pas. Engins de bois sur la plate-forme : 2d6 par engin, 9+ brûlé (flamme faible d'une bête à bout).

Résultats :

- Crachat de Vhagar : scorpion 1 [1,5] = 6 et scorpion 2 [4,1] = 5, aucun n'est brûlé. Moral des servants : 11, ratés de 6, **en déroute** ; ils fuient au pied des échelles des Frey, et les engins restent en haut, intacts, sans servants. Moral de la 2e bande des Lamarck : 5, elle tient. **Erreur** : j'ai passé `--dragon-ennemi` alors que Vermithor et Aile-d'Argent étaient en vue (« aucun dragon ami » est faux). Sans ce drapeau, la cible des servants aurait été 6 : 11 rate quand même. Pour les Lamarck, 5 tient de toute façon. Rien ne change ; à ne pas refaire. Les voisins qui voient fuir dix servants ne testent pas (un détachement de 40 marins dans un pion de 476).
- Pertes : Lamarck 2e −2 (377), marins −1 (476). Donjon-rouge feu 1, colère 5 contre les Noirs. Feu ponctuel posé dans `etat/feux.json` (sommet de la tour du sud-est). Traits des scorpions : 12 − 2 + 5 = 15.
- Hugh : refus. Orties reposée au Crochet (pas d'action lourde, pas d'endurance perdue).
- Herse levée en grand : `La herse de la barbacane` passe à « ouverte ». Je ne coupe pas le tour après la première heure : la herse s'ouvre sur des cours déjà abandonnées et cela ne change aucun contact. Dans le doute, le tour va au bout.
- Lamarck 1re bande : Vhagar s'est débattu à la seconde heure, donc pas de descente (leur condition).
- Celtigar : poterne barrée, à couvert, la reine est prévenue.
- Héraut de la Main : l'ordre est coupé dans la feuille (« l'écrit du septon… ») ; j'ai rendu aux Noirs le texte jusque-là, « la suite s'est perdue ».
- Flèches : Nerbosc 2 → 5.
- Feu de porte-fer, jet des deux heures par `de.mjs` : [3], il reste au niveau 3. Vent : ne tourne pas.
- Repos : outil −1, puis à la main −1 de plus pour Hightower, Frey et Piper (→ 0). Cette fois avant `vues.mjs`.
- Vue des Verts : l'observation `obs-n-scorpions-gadoue` passe « probable » ; à la lueur du feu, les guetteurs ont vu les deux engins.

À reprendre : feu au donjon-rouge niveau 1, jet au tour 58 (outil). Les servants des scorpions sont en déroute, à rallier (chef nommé au contact, un tour, puis test). La herse est ouverte. Vermithor refuse quatre fois de suite de piquer sur Vhagar : la règle du 8+ reste, chaque ordre se rejoue.

## Tour 58 — quatrième jour, sixième et septième heures de la nuit (deux heures)

Pas de parole de vive voix. Messagers de la reine : cavaliers en terrain ami, ils arrivent dans le quart d'heure. Syrax obéit à la voix (la reine est en selle). Coureurs des capitaines : un quart d'heure, y compris vers le quartier de la mer, voisin du Crochet par la rue de Fer.

**Correction d'une erreur d'arbitre.** Au tour 47, j'avais écrit que les trois cents Levées de Viergétang arriveraient au quartier de la mer à la première heure du tour 48. Je ne l'ai jamais appliqué : le pion est resté « en marche » à la Vieille Porte depuis. Je le corrige maintenant. Les trois cents sont aux quais du quartier de la mer (pion `n-levees-3`, 300) ; les cent cinquante de la Vieille Porte deviennent le pion `n-levees-3-garde`. Dans le compte rendu des Noirs : la colonne était arrivée depuis longtemps, c'est le rapport qui manquait. L'ordre de relève des Piper vaut donc à la première heure.

Annoncé avant les dés :

- **Lamarck 1re bande, deux cents vers la salle du Trône** (première heure). Vhagar est couché, rien ne le pique : pas de dé de réaction, car ils passent loin de lui. La salle est vide (vérité). Les guetteurs doublés de Maegor les voient-ils, de nuit, à couvert le long des murs ? 2d6, 6+ oui. Maegor ne tire pas (ordre).
- **Servants des scorpions, en déroute** : ils ne peuvent obéir. Je retiens le ralliement du livret : le maître d'équipage des marins va les chercher au pied du mur, hors de vue de Maegor, pendant un tour entier. Test de moral avec chef à la fin du tour (outil, `--chef`). S'ils le réussissent, ils sont « en ordre » et remontent à la tour.
- **Feu au donjon-rouge** : les marins de la tour du sud-est éteignent ce qui couve, donc le feu est combattu au jet de l'outil (tour pair).
- **Syrax se pose au Crochet** à la seconde heure, par le nord et l'ouest, loin du château. Aucune batterie ne tire : celles de Maegor sont à plus de 350 m et en trêve.
- Garnison : un quart éveillé, repos −1. Les Hightower sont debout ou dorment par moitié, pas de repos compté (fatigue 0). Les Piper du quartier de la mer (`n-armes-3-b`) dorment par moitiés derrière les Levées : −1.

Résultats :

- Guetteurs de Maegor : [1,5] = 6, **ils voient** les deux cents Lamarck entrer dans la salle du Trône (salle-trone : tenue par les Noirs). Pas de tir (ordre de la Main).
- Lamarck 2e bande regroupés : 179 dans la voûte, sous la herse.
- Ralliement des servants : 2d6 = 8 contre 5 (chef +1), raté de 3. L'outil les fait passer de « en déroute » à « ébranlé », moral 3. **Règle** : un ralliement raté de peu arrête la fuite sans rendre le service. Ils restent au pied du mur et ne servent pas les engins ce tour.
- Feu : donjon-rouge, combattu, [5] −4 = 1, il **baisse à 0**. Feu ponctuel de la tour du sud-est passé en cendres. Porte-fer [6] : reste au niveau 3, et le vent calme ne le porte pas au voisin.
- Repos : garnison 3 → 2, Piper du quartier de la mer 3 → 2.
- Syrax posée au Crochet, la reine avec elle. `chefs.rhaenyra` reste `{"pion": "syrax"}`.
- Rappels périmés de la fin de tour ignorés.

À reprendre : l'aube tombe à la fin de la dixième heure de la nuit (tour 60), et la rencontre devant le pont est proposée des deux côtés. Deux cents Noirs sont dans la salle du Trône, à portée du pont de Maegor. Les servants des scorpions sont ébranlés au pied du mur.

## Tour 59 — quatrième jour, huitième et neuvième heures de la nuit (deux heures)

Pas de parole de vive voix. La reine est au Crochet, avec Syrax et Voleur-de-Moutons : ordre de vive voix à Orties à la première heure. L'ordre des capitaines à Orties dit « si la reine l'ordonne : obéir » : elle part avec la reine. Lamarck 1re : messager, 9 minutes. Coureurs des capitaines : un quart d'heure.

**Transmission aux dragons en vol** (Vermithor, Aile-d'Argent, « au signal ») : la flamme se voit de toute la ville, mais encore faut-il en connaître le sens. Je reprends la règle des tours 55 à 57 : Syrax relaie aux dragons qu'elle a en vue. En montant au début de la seconde heure, elle passe donc l'ordre à Hugh et à Ulf, puis donne la flamme. Les deux ordres valent à la seconde heure.

Annoncé avant les dés :

- **Première heure** : rien chez les dragons (Syrax et Orties posées). Les troupes se rangent selon leurs ordres. Maegor se tait.
- **Seconde heure, attaque de Vhagar couché.** Aile-d'Argent passe bas sur Maegor (outil, intimidation) ; Ulf obéit, ce n'est pas un duel. Hugh est vénal, mais c'est la reine qui pique en personne : je garde la règle, 2d6, il suit sur 8+. Duel selon la règle du tour 16 : Syrax + Voleur-de-Moutons (+ Vermithor s'il suit) contre Vhagar, au sol, sans cavalier, +2 aux attaquants. Je le jette en `--essai` et je l'écris à la main ; les blessures du camp nombreux vont au meilleur, comme au livret. Les engins de Maegor ne tirent pas (ordre de la Main : pas pour Vhagar, et aucun dragon ne crache sur Maegor).
- **Le feu à plein dans la grande cour** (charrettes et tonneaux du chemin de repli, écuries, portes de la salle du Trône) : 2d6 après le duel, 8+ le feu prend dans la grande cour. Ce n'est pas « brûler un point » ; s'il prend, le secteur passe au niveau 1 de feu et la colère prend +1 contre les Noirs.
- Ralliement des servants (ébranlés, au pied du mur, avec le maître d'équipage) : nouveau test avec chef à la fin du tour.

Résultats :

- Hugh : [4,6] = 10, **il suit la reine**.
- Aile-d'Argent intimide (outil, colère 6). Foule de la colline : 6 contre 1, **déroute** ; elle est dispersée dans les ruelles.
- **Duel** (`--essai`, jets uniques) : Vermithor + Syrax + Voleur-de-Moutons 2d6 +17 = [2,2] → 21, **+2 de la règle du tour 16 = 23**. Vhagar 2d6 +11 = [1,2] → 14. Écart 9 : **Vhagar abattu, vainqueur indemne**. Ce n'est pas ce qu'affichait l'essai (écart 7, une blessure à Vermithor), puisque le +2 s'ajoute. Le jet de survie du cavalier ne s'applique pas : Aemond est en Maegor. Vhagar a 5 blessures, il est « abattu », mort dans la grande cour (posé, il ne tombe pas). Endurance −1 pour chaque assaillant (action lourde) : Syrax 2, Vermithor 2, Voleur-de-Moutons 2.
- Feu dans la cour : [4,2] = 6, il ne prend pas.
- Maegor n'a pas tiré, sur ordre ; pas de test de moral pour les Verts, car le livret n'en prévoit pas à la mort d'un dragon ami.
- Ralliement des servants : 7 contre 4, ratés de 3, ébranlés, moral 2. Ils restent au pied du mur.
- Feu de porte-fer, jet des deux heures : [4], niveau 3 inchangé.
- Vue des Noirs : l'observation `obs-vhagar` portait encore le texte du tour 32 (marquée `mj`) ; je l'ai réécrite (mort).
- Garnison : repos −1 (fatigue 1).
- Rappels périmés de la fin de tour ignorés.

À reprendre : **l'aube tombe à la fin de la dixième heure de la nuit (tour 60)**, avec la rencontre proposée au bord du fossé (lord Corlys et dix hommes). Vhagar est mort. Les Verts tiennent Maegor seul, pont levé : la garnison (192, fatigue 1), les Hightower (132), la Garde Royale et quatre engins à neuf traits. Le chapitre 15 ne s'applique pas encore : le château n'est ni pris ni rendu.

## Tour 60 — cinquième jour, dixième heure de la nuit et première heure du jour (deux heures)

Pas de parole de vive voix. **Commandement.** La reine commence le tour en vol au-dessus du château. Elle se pose au Crochet dans les cinq minutes ; la table a compté ses messagers depuis là, je reprends ce calcul. Lamarck 1re (salle du Trône) : cavalier, puis un coureur par la herse et les cours, un quart d'heure. Celtigar (rues de la poterne) : un quart d'heure. Peyredragon (barricades de l'est, près du Crochet) : un quart d'heure. Coureurs des capitaines : un quart d'heure.

Annoncé avant les dés :

- **La poterne de l'ouest.** Cinquante Lamarck partent de la salle du Trône à 0 h 20, la sondent (elle est seulement barrée, sans piège, vérité) et l'ouvrent du dedans vers 0 h 45. Cinquante Celtigar vont chercher la reine au Crochet et la mènent par la poterne. Elle arrive dans la salle du Trône au point du jour, au début de la seconde heure. Le reste des Celtigar tient la poterne et le chemin. Pas de dé de messager : terrain ami.
- **Maegor voit-il passer l'escorte de la reine ?** Chemin le long du mur de l'ouest, à l'aube grise. 2d6 : 9+ les guetteurs voient une troupe d'une centaine d'hommes escorter une dame aux cheveux clairs jusqu'à la salle du Trône (la reine reconnue) ; 6 à 8 ils voient une centaine d'hommes entrer par l'ouest dans la salle du Trône, sans plus ; 5 ou moins rien. Maegor ne tire pas (ordres).
- **Lord Corlys** n'a reçu aucun ordre : il est sur sa nef, à l'est de la baie, et ne vient pas. Les quarante Piper de l'escorte suivent leur condition : l'attendre à couvert au bord du fossé, côté barbacane, dans les cours, à cinquante pas, hors de portée d'arbalète. À l'aube, Otto et Alicent paraissent sur la porte ; personne ne vient. Otto redit sa parole à la seconde heure.
- **Héraut de Maegor** à la dixième heure (« vider la salle du Trône »), entendu par les Lamarck de la salle et des degrés.
- **Peyredragon** : « ébranlé » depuis longtemps sans combat, la règle du tour 50 le remet en ordre. Cinquante restent aux barricades de l'est, trois cent huit vont au feu de la porte de Fer : ils arrivent à la seconde heure et combattent le feu au bord, avec les Levées (feu combattu au jet de l'outil, tour pair).
- Voleur-de-Moutons se pose avec Syrax au Crochet (ordre du tour 58 : suivre la reine) ; repos. Vermithor et Aile-d'Argent n'ont pas d'ordre : ils tournent haut au-dessus du château.
- Au jour (seconde heure), les dragons en vol voient tout le château. Le seul lieu encore sous la brume est l'escalier des caves, à l'intérieur de la tour : il le reste.
- Ralliement des servants des scorpions : nouveau test avec chef à la fin du tour.

Résultats :

- Escorte de la reine vue de Maegor : [6,2] = 8. Les Verts voient une centaine d'hommes entrer dans la salle du Trône par l'ouest, **sans reconnaître la reine**.
- Poterne de l'ouest ouverte, tenue par Celtigar (50). La reine est dans la salle du Trône (`chefs.rhaenyra` → x 3455, y 1228, point calculé sur le plan). Syrax et Voleur-de-Moutons sont posées au repos au Crochet.
- Corlys ne vient pas, faute d'ordre. Otto et Alicent attendent sur la porte, puis la Main redit sa parole.
- Feu de porte-fer, combattu (Peyredragon et Levées) : [3] −2 = 1, il **baisse au niveau 2**. Peyredragon est posé en rue-fer, au bord du feu : la règle « sort ou perd 10 % » ne s'y applique pas.
- Servants des scorpions : 9 contre 3, ratés de 6, de nouveau **en déroute**, vers la Gadoue. **Règle** : trois ralliements ratés, les servants sont perdus pour les engins tant qu'on ne leur donne pas d'autres hommes. Il faudra un ordre pour faire servir les engins par des marins de la tour, avec le malus de servants non artilleurs.
- Pas de repos compté : tout le monde était debout.
- Rappels périmés de la fin de tour ignorés.

À reprendre : il fait jour (cinquième jour). La reine est à pied dans la salle du Trône, à trente pas du pont de Maegor, et Syrax au Crochet. La Main attend une réponse et ne baisse pas le pont. Pas de combat : le chapitre 15 ne s'applique pas.

## Tour 61 — cinquième jour, deuxième et troisième heures du jour (deux heures)

Pas de parole de vive voix. **Commandement.** La reine est à pied dans la salle du Trône. La table la place encore au Crochet, avec Syrax ; je corrige.
- Lamarck 1re bande : même salle, à la voix, l'ordre prend effet tout de suite.
- **Vermithor et Aile-d'Argent, en vol** : un cavalier ne joint pas un dragon en l'air, et la reine n'a ni dragon ni signal convenu pour relayer (Syrax est posée sans elle au Crochet). Leurs ordres ne parviennent pas ce tour. **Règle** : un chef à pied ne commande un dragon en vol que par un signal convenu d'avance ou par un autre dragon qui relaie. Ils continuent de tourner haut au-dessus du château (dernière consigne).
- **Escadre du centre (lord Corlys)** : messager vers la Gadoue, puis barque jusqu'à la nef à l'est de la baie. Comme au tour 31, 2d6 : 6+ il arrive, sinon il est perdu. Même s'il arrive, c'est au tour suivant : la nef ne peut pas être au quai ce tour.
- Coureurs des capitaines : un quart d'heure.

Annoncé avant les dés :

- **Les hérauts.** Celui de la reine (Lamarck, salle du Trône) crie au début de la première heure. Celui de la Main crie aussi à la première heure, puis redit sa parole à la seconde. Le capitaine des Piper, arrivé au quart d'heure, trouve que le héraut de la reine a déjà parlé : sa condition le fait taire. Deux Piper vont au quai de la Gadoue. Personne ne répond à l'offre de l'envoyé à la corde (aucun ordre ne le dit) : l'envoyé ne descend pas.
- **Corbeaux d'Orwyle.** La roukerie est hors de Maegor. A-t-il emporté des oiseaux au repli ? 2d6, 6+ oui (un Grand Mestre prudent, et le repli était préparé). Si oui, deux oiseaux partent, et aucune flèche ne les vise (ordres des Nerbosc). Les Noirs les voient-ils ? 2d6, 8+ oui, les archers du parapet voient deux corbeaux quitter Maegor vers le nord.
- Frey : cent au chemin de la poterne, hors des murs ; le reste ne change pas. Nerbosc : en veille.
- Repos : la garnison est aux deux tiers éveillée, pas de repos compté.

Résultats :

- Messager par mer vers Corlys : [4,3] = 7, il arrive **au début du tour 62**. Ce tour, la nef ne bouge pas.
- Corbeaux : [6,6] = 12, Orwyle a des oiseaux. Deux partent, sans être tirés. Noirs : [3,4] = 7, ils **ne les voient pas**. Noté dans la vérité (`ost_du_roi.corbeaux`). L'ost : cavalerie à trois jours au tour 31 (troisième jour à midi), donc attendue vers le sixième jour à midi. Les corbeaux n'y changent rien sur le terrain, mais l'ost est prévenu.
- Feu de porte-fer, jet des deux heures, combattu −2 : [3] −2 = 1, il **baisse au niveau 1**, écrit à la main.
- Vermithor et Aile-d'Argent : ordres non parvenus (`sort` retardé). Ils tournent haut. Syrax et Voleur-de-Moutons : endurance 3/3 (deux tours de repos, outil).
- Les Verts savent maintenant, par le héraut, que la reine dit être dans la salle du Trône. Ils ne l'ont pas vue.
- Rappels périmés de la fin de tour ignorés.

À reprendre : lord Corlys peut être au quai et au fossé au tour 62. Les termes de la reine fixent la remise des armes à « la sixième heure du jour », qui tombe au tour 63 (sixième et septième heures). La trêve est prolongée par la Main jusqu'au soir. Dès qu'un dragon se pose, ou qu'un relais existe, les ordres aux dragons en vol leur parviennent.

## Tour 62 — cinquième jour, quatrième et cinquième heures du jour (deux heures)

**Paroles de vive voix** (tour 61, lues) : la reine, de la salle du Trône, a sommé Otto de se rendre. Alicent a répondu : « pas vaincus tant que ce pont est levé ». Elle veut voir les enfants au fossé et des termes scellés au panier, demande le délai jusqu'au soir, et dit que nul ne tirera le premier. Cela ne change rien par soi-même, mais explique les ordres.

**Commandement.** La reine est dans la salle du Trône. La table la place encore au Crochet ; je corrige. Lamarck 1re : à la voix. Escadre : le messager de la barque arrive au début du tour (dé du tour 61). Marins (tour du sud-est, pied de la courtine sud) : un quart d'heure. Fumée-des-Mers (plaine du nord) : ordre porté par cavalier jusqu'au camp du nord, une demi-heure, puis vol. Voleur-de-Moutons : coureur des capitaines, un quart d'heure ; elle monte relayer, et Fumée-des-Mers arrive après elle avec le même ordre. Lances du Conflans (porte du Roi) : ordre au tour suivant (4 secteurs).

Annoncé avant les dés :

- **Relais aux dragons en vol** (règle du tour 61) : Orties joint Hugh puis Ulf vers la mi-première heure et leur redit les ordres. Ce ne sont pas des duels : les vénaux obéissent. Vermithor se pose au quai de la Gadoue (repos). Aile-d'Argent tourne haut, sans flamme. Orties revient se poser au Crochet ; Fumée-des-Mers vient se poser au Crochet comme courrier de la reine. Aucune batterie ne tire : ils restent hauts, et Maegor est en trêve.
- **L'envoyé de la Main.** Le héraut des Lamarck répond « que l'envoyé descende ». Le nouvel ordre de la Main ne renouvelle pas l'offre de l'envoyé : il demande Corlys au fossé et des termes écrits, scellés, mis au panier. L'envoyé ne descend donc pas. Je suis le but de l'ordre de la reine (renvoyer ses termes scellés) : ses termes, écrits et scellés de sa main, montent au panier que Maegor descend à la première heure (la Main l'a demandé). Réponse demandée à la neuvième heure du jour.
- **La nef de Corlys** quitte l'est de la baie par calme plat, à la rame. 2d6 : 8+ au quai à la fin de la première heure ; 4 à 7 au quai à la seconde heure ; 2 ou 3 pas avant le tour suivant. L'écrit du septon part devant par canot si la nef n'est pas au quai à la seconde heure. Corlys rejoint la reine par la poterne en une demi-heure après avoir débarqué.
- **Marins** : passerelles, fascines, échelles et mantelets, au pied de la courtine sud, hors de vue de Maegor. Travail de deux heures, sans dé : à la fin, deux passerelles de mâts et de planches, une trentaine de fascines, six échelles longues, quatre mantelets. Les dix servants en fuite reviennent aux marins de la Gadoue ; dix marins de la garde de la tour deviennent les servants (−1, servants non artilleurs). La batterie est braquée sur les engins de Maegor, sans tirer. Au grand jour, Maegor voit des hommes revenir aux deux scorpions.
- Piper : le héraut de la reine a parlé, leur capitaine se tait (sa condition).

Résultats :

- Nef de Corlys : [6,2] = 8, **au quai à la fin de la première heure**. Corlys et le septon sont à la salle du Trône au milieu de la seconde heure. L'écrit du septon monte au panier (condition de l'ordre de la reine). Les enfants restent au large sur une autre nef : leur `lieu` dans la vérité n'est pas changé, car il sert à la vue des Verts, et ils sont toujours `a_bord_de` escadre-2.
- Relais : Vermithor est posé à la Gadoue (repos), Aile-d'Argent tourne haut, Orties et Fumée-des-Mers sont posées au Crochet.
- Termes scellés de la reine au panier (première heure), réponse demandée à la neuvième heure. La Main ne les accepte ni ne les refuse ce tour. Son héraut ne redit pas à la cinquième heure : on lui a répondu.
- Scorpions des marins : nouveaux servants, « en ordre », moral 7 (des marins frais). Le malus de −1 tient toujours.
- Feu de porte-fer, combattu : [6] −2 = 4, il reste au niveau 1.
- Lances du Conflans : ordre en route, arrivée au tour 63.

À reprendre : réponse attendue de la Main à la neuvième heure du jour (tour 64 : huitième et neuvième heures). Le délai demandé par la Main court jusqu'à l'aube du sixième jour. L'ost du roi est attendu (cavalerie) vers le sixième jour à midi ; la reconnaissance des Lances part au tour 63. Passerelles, fascines, échelles et mantelets sont prêts au pied de la courtine sud.

## Tour 63 — cinquième jour, sixième et septième heures du jour (deux heures)

Pas de nouvelle parole de vive voix (celle du tour 61 est déjà lue). **Commandement.** La reine est dans la salle du Trône ; la table la place au Crochet, je corrige. Lamarck 1re : à la voix. Fumée-des-Mers, posée au Crochet : un cavalier, un quart d'heure, puis il décolle. Il relaie à Aile-d'Argent, qui se pose à la Gadoue à la mi-tour. Marins : un quart d'heure. Capitaines : un quart d'heure. **Lances du Conflans** : l'ordre de reconnaissance du tour 62 arrive à la porte du Roi au début de la sixième heure.

**Initiative des capitaines** (nouvelle consigne, chapitre 4). Je l'ai passée en revue pour chaque troupe. Aucune troupe des deux camps n'a d'obstacle cédé devant elle, d'ami au combat ni de fuyard à portée. Toutes ont un ordre en cours qui dit tenir, garder ou attendre (Celtigar, Lamarck 2e, Piper, Peyredragon, Levées, coureurs, Conflans, garnisons du Guet), ou un ordre neuf. Aucune n'est donc en initiative ce tour, et je ne jette pas de dé d'audace.

Annoncé avant les dés :

- **Lances du Conflans, reconnaissance à quatre ou cinq lieues** à l'ouest et le long de la Néra, en amont. L'ost du roi (vérité : cavalerie attendue vers le sixième jour à midi) est à une journée de marche. Qu'apprennent-ils ? 2d6 : 11+ leurs partis voient des éclaireurs à cheval aux couleurs vertes, au loin sur la route de l'ouest ; 8 à 10 des passeurs et des paysans parlent d'une grande troupe en marche, à un jour à l'ouest, sans plus (rumeur) ; 7 ou moins rien. Le rapport parvient à la reine et au poste au tour suivant (chevaucheurs à bride abattue, quatre lieues).
- **Les plis.** L'écrit scellé de la Main descend au panier à la sixième heure. Le héraut des Lamarck crie la réponse de la reine dans la même heure. La Main accuse réception et redit que la réponse viendra à la neuvième heure.
- Aile-d'Argent se pose à la Gadoue à la mi-tour (relais de Fumée-des-Mers), et Ulf le Blanc est pansé. Fumée-des-Mers tourne haut au-dessus de Maegor. Les engins de Maegor ne tirent pas.
- Repos : marins à la seconde heure (−1), garnison par tiers (−1).

## Tour 63 — cinquième jour, sixième et septième heures du jour (deux heures)

Pas de parole nouvelle (celles du tour 61 sont déjà lues). **Commandement.** La reine est dans la salle du Trône. Lamarck 1re : à la voix. Fumée-des-Mers (posée au Crochet) : cavalier de la salle du Trône au Crochet, un quart d'heure. Aile-d'Argent : relais de Fumée-des-Mers en vol (règle du tour 61), puis elle se pose à la seconde heure. Marins : un quart d'heure. Coureurs des capitaines : un quart d'heure. L'ordre de reconnaissance des Lances du Conflans (tour 62) arrive à la sixième heure.

**L'initiative des capitaines (livret, chapitre 4), appliquée à toutes les troupes.** Aucun obstacle n'a cédé, aucun ami ne se bat, aucun ennemi n'est en déroute, et les deux camps sont en trêve. Pour chaque troupe sans ordre nouveau, il n'y a donc que « se garder », ou tenir quand l'ordre le dit. Lamarck 2e bande (voûte), Celtigar (poterne, garde de la reine), Piper (escorte), coureurs (veille), Conflans, Levées (quais, feu), Peyredragon (feu de la porte de Fer), et côté Verts la Garde Royale, la levée des faubourgs et la patrouille du Guet : chacune garde son poste. Pas de jet d'audace : il ne joue que pour pousser ou soutenir.

Pas de dé ce tour. Points jugés :
- Le héraut des Lamarck crie les réponses de la reine (première heure). La Main met au panier son écrit en cinq points (première heure) : les deux se croisent. Le pli de la Main est remis à la reine. Selon sa condition, la Main accuse réception des réponses criées et demande un point de plus (serment devant septon, otages de garantie, charrois pour les blessés) ; à la seconde heure, son héraut redit que la réponse viendra à la neuvième heure.
- Lances : trois partis à quatre ou cinq lieues, à l'ouest et le long de la Néra. L'ost du roi est plus loin (cavalerie attendue vers le sixième jour à midi). Rien à voir, rapport « rien » rentré à la fin de la septième heure.
- Marins : le matériel est doublé à la première heure (quatre passerelles, une soixantaine de fascines, douze échelles longues, huit mantelets), puis repos par moitiés.
- Maegor lève son branle-bas (régime de jour). Les Noirs garnissent leurs postes de combat sans se montrer.

Résultats :

- Pas de dé de jugement. Feu de porte-fer, jet des deux heures : [5] −2 = 3, il reste au niveau 1. Vent : ne tourne pas.
- Fumée-des-Mers en veille au-dessus de Maegor ; Aile-d'Argent posée à la Gadoue. Vermithor 4/4, Syrax et Voleur-de-Moutons 3/3 (outil). Hightower repos.
- Lances : rien à cinq lieues, conformément à la vérité de l'ost.
- Rappels périmés de la fin de tour ignorés.

À reprendre : **la neuvième heure du jour tombe au tour 64** (huitième et neuvième heures) : c'est l'heure de la réponse de la Main fixée par la reine. Le matériel de passage du fossé est prêt (quatre passerelles, une soixantaine de fascines, douze échelles, huit mantelets). Cavalerie de l'ost du roi : sixième jour vers midi, soit environ treize tours d'une heure ou six tours de deux heures.

## Tour 64 — cinquième jour, huitième et neuvième heures du jour (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône ; Daemon est mort, ses capitaines tiennent le poste du Crochet et donnent ses ordres (lieutenant). Vermithor, posé au quai : un cavalier le joint en vingt minutes, l'ordre vaut. Lamarck 2e et marins : un quart d'heure. Lamarck 1re : coureur, un quart d'heure (la table les envoie au marché aux poissons, une erreur de calcul : leur ordre les tient en haut de l'escalier de la courtine sud). Coureurs des capitaines : un quart d'heure. L'ordre aux coureurs du Conflans (au marché aux poissons) arrive dans la première heure.

**Initiative des capitaines.** Rien n'a cédé, personne ne se bat : chaque troupe tient ou se garde. Pas de jet d'audace.

Annoncé avant les dés :

- **Les guetteurs de Maegor voient-ils les préparatifs ?** Otto a doublé ses guetteurs sur la voûte, sur la tour et sur la courtine.
  - (a) Seconde colonne : cent soixante hommes et douze échelles longues en haut de l'escalier de la courtine sud, à couvert du parapet. 2d6, 7+ ils voient des échelles et des hommes massés sur la courtine sud.
  - (b) Colonne de tête : mantelets, passerelles et fascines formés sous la voûte et derrière la herse, hors de vue. 2d6, 8+ ils aperçoivent du bois et des mantelets dans la voûte.
  - Le matériel porté hors des murs ne se voit pas de Maegor.
- **La réponse de la Main** : au début de la neuvième heure, son écrit scellé descend au panier, annoncé par le héraut. Il est remis à la reine. À la huitième heure, le héraut annonce seulement qu'il descendra à la neuvième.
- Repos : garnison (un tiers à la huitième heure), −1. Hightower par moitiés, déjà à 0.

Résultats :

- Courtine sud : [5,3] = 8, **vue** (la colonne et ses échelles). Voûte : [1,2] = 3, rien vu.
- Réponse de la Main descendue au panier à la neuvième heure : acceptation du principe, trois articles, exécution à l'aube du sixième jour.
- Feu de porte-fer : trouvé **éteint** (feu 0) dans la vérité au moment de la fin de tour. Il était au niveau 1 à la fin du tour 63. Je ne retrouve pas le jet qui l'a éteint ; je garde l'état écrit et je signale l'écart. Peyredragon, tâche faite, se garde à la rue de Fer (initiative).
- Le serveur a dédoublé la liste `messagers` de la vérité (deux m-63) : sans effet, je n'y touche pas.
- Garnison : repos, fatigue 0.

À reprendre : la réponse des Noirs aux trois articles. L'aube du sixième jour, demandée par la Main pour l'exécution, tombe au tour 72 ou après : la nuit commence à la fin de la quatorzième heure du jour (tour 67) et dure dix heures. Cavalerie de l'ost du roi : vers midi du sixième jour.

## Tour 65 — cinquième jour, dixième et onzième heures du jour (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône. Lamarck 1re et 2e : un quart d'heure. Aile-d'Argent, posée à la Gadoue : un cavalier la joint en vingt minutes. Fumée-des-Mers, en vol : il voit Aile-d'Argent monter le relever, et l'ordre de se poser lui est relayé par elle (règle du tour 61). Ordres de Daemon (ses capitaines, au Crochet) : Peyredragon (rue de Fer) et Piper, un quart d'heure. Levées du Trident 1re bande (Vieille Porte) : 3 secteurs, l'ordre n'arrive qu'au tour suivant. Elles gardent leur poste, et la porte de Fer, fermée, barre de toute façon la route prévue.

**Initiative des capitaines** : rien n'a cédé, personne ne se bat. Chaque troupe tient ou se garde, sans jet d'audace.

Jugé, sans dé :
- **Le pli de la reine** monte au panier à la première heure. La feuille est coupée après « passé la onzième he… ». Je rends aux deux camps le texte jusque-là et je signale la coupure. La reine exige la reddition avant la fin de la onzième heure, c'est-à-dire **l'exécution sur-le-champ**, et refuse l'aube. La condition de la Main s'applique alors : elle cède « le soir de ce jour, pas plus tôt », avec les articles jurés d'abord au fossé, les engins débandés des deux côtés à la même heure, et le serment de Corlys en personne. Elle ne baisse pas le pont. Son héraut le crie à la seconde heure, puis son écrit descend au panier. La fin de la onzième heure passe sans reddition.
- Le premier cri de la Main (les échelles vues) part au début de la première heure, avant le pli de la reine. Les deux se croisent.
- Les Verts voient les quarante Piper quitter les cours, et la relève des dragons. Les fagots et braseros sont préparés à couvert : invisibles de Maegor.
- Maegor reste au branle-bas : cent vingt hommes sur la face sud. Les Nerbosc voient la face sud se garnir.

**Avertissement (seconde session d'arbitrage, tour 65).** Une seconde session a résolu ce tour en même temps que celle qui a écrit le bloc ci-dessus. Avant de s'en apercevoir, elle a lancé une fois :
- `poser` sur Aile-d'Argent, Fumée-des-Mers, Peyredragon et Piper (positions et textes identiques à ceux du bloc ci-dessus) ;
- `fin-de-tour --repos n-debarq-1` (Peyredragon : fatigue 0 ; aucun jet de feu ; seuls les rappels périmés) ;
- `vues.mjs` (vues du tour 65).
Si la session principale relance `fin-de-tour` ou `vues.mjs`, les observations vieillissent deux fois et le repos est compté deux fois. Elle n'a écrit ni comptes rendus, ni dépêches, ni `partie.json`, et elle s'est arrêtée là.

Résultats : pas de dé. La fin de la onzième heure est passée sans reddition. La Main cède le coucher du soleil, qui tombe à la fin de la quatorzième heure du jour (tour 67), avec serment au fossé et débandage simultané des engins. Peyredragon reposé (fatigue 0). Fumée-des-Mers posé au Crochet, Aile-d'Argent en veille. Pas de jet de feu : tour impair, et tous les secteurs sont éteints.

À reprendre : la sommation de la reine tombe à la fin de la onzième heure ; ce que la reine voulait dire après « passé la onzième heure » est coupé dans la feuille. L'assaut est annoncé dans les ordres pour la douzième heure (tour 66). La Main tient la face sud avec cent vingt hommes et soixante Hightower en réserve.

## Tour 66 — cinquième jour, douzième heure du jour (le tour s'arrête après la première heure)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône. Un coureur porte l'ordre de Vermithor à Fumée-des-Mers au Crochet (un quart d'heure). Fumée-des-Mers le porte en vol à Vermithor, à la Gadoue : c'est son action lourde, et il se pose près de lui, hors de portée des engins. Vermithor décolle à environ 0 h 25. Aile-d'Argent en vol reçoit le signal (Vermithor qui monte) et l'ordre relayé par lui (règle du tour 61), vers 0 h 30. Lamarck 1re et 2e : un quart d'heure. Ordres de Daemon (au Crochet) : Frey un quart d'heure ; levées 2e bande mi-tour ; Lances du Trident (route de Rosby) au tour suivant ; escadre de tête par mer, 2d6 6+, au tour suivant au plus tôt.

**Nouvelle porte** : « La porte de Maegor », c'est-à-dire le pont-levis levé et la porte derrière, comptés comme une porte fermée de 10 points. Le tablier, la porte et les hourds ont été mouillés par la garnison (ordres des tours 61 à 64) : −1 au feu de dragon, retiré à la main puisque l'outil n'a pas de modificateur.

Annoncé avant les dés (première heure, dans l'ordre) :
1. Le héraut de la Main crie au tout début de l'heure ; son écrit descend au panier. Les Noirs l'entendent.
2. **Aile-d'Argent supprime les Scorpions de Maegor** (outil). Si elle échoue, la batterie tire sur elle (outil, `--vise-batterie` : elle brûle cette batterie même). Pas de surprise : les servants sont en alerte depuis des jours.
3. **Vermithor brûle la porte de Maegor** (outil, porte, dragon ; puis −1 à la main). Si la batterie n'est pas supprimée, elle tire aussi sur lui. Hugh est vénal mais obéit, ce n'est pas un duel.
4. **La Main.** Sa condition, écrite à chaque tour depuis le tour 60, dit : « Pont forcé, pan de mur perdu ou feu de dragon sur Maegor : bannière blanche et capitulation discutée article par article. » Le feu d'Aile-d'Argent sur les tours de Maegor est du feu de dragon sur Maegor : **la bannière blanche monte**. Vermithor ne cesse qu'à la bannière blanche *avec le pont abaissé* (sa condition) : il fait sa passe. Lamarck 2e : « s'arrêter net devant une bannière blanche » ; ils ne débouchent pas. Lamarck 1re : « dès que la voie est ouverte », et elle ne l'est pas. Aile-d'Argent : cesser le feu devant une bannière blanche.
5. Je jette le messager de l'escadre de tête : 2d6, 6+.

**Arrêt après la première heure** : la bannière blanche de Maegor et la capitulation offerte demandent la main des deux camps. Le tour suivant dure une heure.

Résultats :

- Suppression des Scorpions de Maegor par Aile-d'Argent : [5,1] +4 = 10, **supprimés** (pas détruits) ; ils ne tirent ni sur elle ni sur Vermithor. Aile-d'Argent 2/3.
- Vermithor sur la porte de Maegor : [5] +4 = 9, −1 bois mouillé = **8**, il reste **2 points** (écrit à la main). Le secteur passe au niveau de feu 1 (outil) ; feu ponctuel posé dans `etat/feux.json`. Vermithor 3/4. Fumée-des-Mers 3/4 (action lourde du porteur d'ordre, écrite à la main).
- La bannière blanche de Maegor (condition de la Main) monte. Les colonnes noires s'arrêtent net (leurs conditions). La garnison était sous la pierre : pas de feu reçu sur les troupes, pas de test de moral.
- Messager par mer vers l'escadre de tête : [3,2] = 5, **perdu**. Les Noirs le croient en route.
- Feu de fin de tour, donjon-rouge niveau 1 : [6] −2 = 4, il reste au niveau 1.
- **Tour arrêté après la première heure** ; le tour 67 dure une heure (`duree_tour_heures: 1`).

À reprendre : capitulation offerte « article par article ». Le chapitre 15 ne s'applique qu'à la remise effective. La porte de Maegor n'a plus que 2 points. Coucher du soleil à la fin de la quatorzième heure.

## Tour 67 — cinquième jour, treizième heure du jour (une heure)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône : Lamarck 1re à la voix ; Lamarck 2e un quart d'heure ; Vermithor et Aile-d'Argent en vol, par relais (Aile-d'Argent se pose à la Gadoue, Vermithor tourne haut). Ordres de Daemon : Piper et Peyredragon « au coucher du soleil », qui tombe à la fin de la quatorzième heure, donc au tour suivant ; coureurs (2 secteurs) et Lances (4 secteurs), au tour suivant. Otto et Alicent : immédiat.

**Initiative** : trêve sous bannière blanche ; chaque troupe tient ou se garde.

Jugé sans dé :
- Le **pli de la Main** et la **lettre d'Alicent** descendent au panier au début de l'heure et sont remis à la reine. La feuille de la Main est coupée (« aux torche… »), et celle de la reine aussi (« quand ceux de Maegor le son… ») : je rends le texte jusqu'à la coupure.
- **La colonne de tête au fossé sous bannière blanche, avec ses passerelles.** La garnison a l'ordre de ne réagir qu'à une « échelle au fossé ». Des passerelles posées à la place du tablier, sous bannière blanche, lord Corlys et le septon présents, la Main sur sa porte en train de parlementer : ce n'est pas une escalade. Le pont reste levé, et la porte fermée et étayée derrière. Pas de réaction armée.
- **Le serment.** Lord Corlys et le septon jurent au fossé les termes de la reine, lus et scellés en deux copies : une monte au panier, l'autre reste aux Noirs. La Main fait lire et copier chaque article, lentement, et fixe l'ordre des sorties (son ordre) : serment, puis enfants montrés au quai, puis pont baissé à la première lumière ; la garnison sort la première, le roi en dernier, en litière fermée. Dans ce qui est lisible de l'ordre de la reine, rien n'exige l'exécution ce soir. La condition « s'il exige ce soir… céder » ne joue donc pas : **l'exécution est fixée à la première lumière du sixième jour**, au tour 72 ou 73.
- **Gages** : deux engins de Maegor débandés à vue ; les deux scorpions de la tour du sud-est débandés en retour ; les échelles de la courtine couchées. Les enfants ne sont pas encore montrés au quai : aucun ordre ne les a fait venir.
- La garnison noie le feu de la porte et l'étaye par-derrière (règle du tour 41 : une porte étayée vaut −1 par coup de bélier). Les Hightower doublent la barricade.
- **Chapitre 15** : le château n'est ni pris ni rendu tant que l'exécution n'est pas faite.

Résultats : pas de dé. Termes jurés au fossé ; sortie à la première lumière du sixième jour. Gages débandés des deux côtés. Feu de la porte noyé : donjon-rouge 0 (à la main), feu ponctuel en cendres. Les Lances du Trident ont leur ordre (patrouille de nuit au dehors des murs, du crépuscule). Barque vers l'escadre de tête : « sans nouvelles » dans la vue des Noirs.

**Pour plus tard (vérité, MJ seul)** : le roi n'est pas dans Maegor, il est caché en ville, au marché aux poissons. La « litière fermée » de la Main sera vide ou portera un autre homme. Quand Maegor sortira, je jugerai sur pièces ce que voient les Noirs (rideaux tirés, ser Willis contre la litière) et ce qu'il advient du serment. Cela ne se dit à aucun camp avant d'être vu.

À reprendre : le coucher du soleil tombe à la fin de la quatorzième heure (tour 68, deux heures : quatorzième heure du jour et première heure de la nuit). La nuit dure dix heures ; la première lumière arrive à la fin de la dixième heure de nuit (tour 72 environ). La cavalerie de l'ost du roi est attendue vers midi du sixième jour.

## Tour 68 — cinquième jour, quatorzième heure du jour et première heure de la nuit (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône : Lamarck 1re à la voix, Lamarck 2e un quart d'heure. Escadre du centre (nef des enfants, au large à l'est) : messager jusqu'au quai, puis canot. Par mer, 2d6, 6+ il arrive à la fin de la première heure, et la nef met la nuit à venir (à quai au tour 69 ou 70) ; sinon il est perdu. L'ordre de Daemon pour la même nef est doublé par celui de la reine, qui prime. Ordres de Daemon : Piper du quartier de la mer à mi-tour (ils dorment cette nuit) ; marins (2 secteurs) au tour suivant ; escadre de tête par mer, 6+, au tour suivant.

**Vermithor**, en vol depuis le tour 66, sans relais possible (règle du tour 61). À la nuit, son cavalier sans ordre « garde sa bête » (initiative, bornes) : il descend se poser au quai de la Gadoue près des autres. Le cavalier de la reine l'y trouve, et l'ordre de s'y reposer vaut.

**Initiative** : trêve jurée ; chaque troupe tient ou se garde.

Annoncé avant les dés :
- **Plis.** Les deux se croisent à la première heure. La reine exige que la garnison sorte cette nuit, qu'un septon voie le roi ce soir, qu'on cesse d'étayer. Les conditions de la Main jouent : refuser d'entrer et de voir le roi de nuit ; ne promettre aucune heure nouvelle ; le pont ne bouge pas avant la première lumière. La Main répond donc par un refus et redit l'aube, avec ses deux points (colonne retirée des passerelles, sauf-conduit par terre). Personne ne sort.
- **La colonne au fossé.** La Main ne réagit qu'aux « hommes en armes sur les passerelles ». Les Lamarck tiennent le bord, sans monter dessus : pas de réaction.
- **Corbeau d'Orwyle** (seconde heure, première heure de la nuit). Il est lâché d'une lucarne tournée à l'ouest, à l'opposé de la barbacane. Aucun dragon n'est bas et les Nerbosc sont à l'est, hors de portée : sa condition ne l'arrête pas. Les Noirs le voient-ils ? Les Celtigar sont à la poterne de l'ouest et les coureurs autour de la colline, de nuit, devant un oiseau noir : 2d6, 9+.
- **Feux** : au coucher du soleil, les Piper allument les fagots autour du fossé, et Maegor allume les siens au-dessus de la porte. Le fossé et les passerelles sont éclairés.
- Le canot de la reine est perdu ([1,2] = 3). L'ordre des capitaines pour la même nef part par son propre canot, et il vaudra faute de celui de la reine (règle du lieutenant, cas c). 2d6, 6+ il arrive, au tour suivant (3 secteurs).

Résultats :

- Canot de la reine vers la nef des enfants : [1,2] = 3, **perdu**. Canot des capitaines vers la même nef : [4,4] = 8, il arrive au tour 69 : la nef viendra au quai dans la nuit (tour 69 ou 70). Canot des capitaines vers l'escadre de tête : [1,5] = 6, il arrive au tour 69.
- Corbeau d'Orwyle : [5,1] = 6, **non vu** des Noirs. Noté dans la vérité (`ost_du_roi.corbeaux`).
- La Main refuse la sortie de nuit et l'entrée chez le roi (ses conditions). Personne ne sort.
- Vermithor posé à la Gadoue. Repos : Piper du quartier de la mer et marins (outil).
- Pas de jet de feu : tour pair, mais aucun secteur ne brûle (outil).

À reprendre : la première lumière tombe à la fin de la dixième heure de la nuit (fin du tour 72, ou tour 73 au plus tard). La Main attend une réponse sur ses deux points (retrait de la colonne, sauf-conduit par terre). La nef des enfants doit arriver au quai cette nuit. Le roi n'est pas dans Maegor (vérité) : la litière de l'aube sera jugée sur pièces.

## Tour 69 — cinquième jour, deuxième et troisième heures de la nuit (deux heures)

Pas de parole nouvelle. **Commandement.**
- Reine (salle du Trône) : Lamarck 1re à la voix ; Lamarck 2e et hommes du prince, un quart d'heure. Fumée-des-Mers, posé à la Gadoue : un cavalier le joint en vingt minutes, et l'ordre vaut ce tour (la table dit « au tour suivant », elle se trompe : le dragon est posé).
- Ordres de Daemon : barques (4 secteurs), Lances du Conflans (4 secteurs) et Levées 1re bande (3 secteurs) au tour suivant ; Levées de Viergétang à la mi-tour.
- Les canots du tour 68 arrivent : la nef des enfants et l'escadre de tête ont leur ordre au début du tour.

**Initiative** : trêve ; chacun tient ou se garde.

Annoncé avant les dés :
- **La nef des enfants**, de nuit, par calme, à la rame depuis l'est de la baie. 2d6 : 7+ à quai à la fin de la seconde heure ; sinon au tour suivant, et en tout cas avant la première lumière. Fumée-des-Mers la trouve à ses fanaux, en route. Sa condition joue (« déjà en route : rentrer ») : il revient se poser à la Gadoue.
- **Le bélier roulé à la seconde porte**, sans torches, hors de la lueur des feux. Les guetteurs de Maegor l'entendent-ils ou le voient-ils ? 2d6, 8+ oui.
- **Plis** : celui de la reine monte au panier à la première heure. Il accorde le sauf-conduit par terre, sauf pour le roi et le prince Aemond, et dit que la trêve cesse si le pont n'est pas baissé à la première lumière. La Main y répond par écrit dans l'heure (son ordre) : elle accuse réception et tient l'heure et l'ordre jurés. Le sauf-conduit qu'elle demandait (garnison et reines) est accordé ; elle ne dit rien des deux exceptés.
- Escadre de tête : six nefs le long de la côte hors des murs. Levées de Viergétang : prisonniers dans les hangars, piquets devant la foule.

Résultats :

- Nef des enfants : [5,4] = 9, **à quai à la Gadoue à la troisième heure de la nuit**. Les enfants sont à bord, gardés.
- Bélier : [6,4] = 10, **repéré** par les guetteurs de Maegor. La Main n'a pas d'ordre pour ce cas : rien ne se passe.
- Échange de plis : sauf-conduit accordé par la reine, le roi et Aemond exceptés ; la Main tient l'heure jurée.
- Jet de feu des deux heures lancé pour rien ([3]) : aucun secteur ne brûle. À ne pas refaire quand tout est éteint.
- Repos : les deux bandes de Lamarck, la garnison et les Hightower sont à fatigue 0 (outil). Vermithor 4/4.

À reprendre : il reste sept heures de nuit (tours 70 à 72, puis la première lumière à la fin de la dixième heure, fin du tour 73 si les tours font deux heures : 4-5, 6-7, 8-9, 10). **La sortie sera jugée sur pièces : le roi n'est pas dans Maegor (vérité).** La reine a exclu du sauf-conduit le roi et Aemond.

## Tour 70 — cinquième jour, quatrième et cinquième heures de la nuit (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône : Lamarck 1re à la voix. Gens de Mysaria : messager vers Culpucier, à la mi-tour. Escadre du centre et Fumée-des-Mers, posés à la Gadoue : un cavalier les joint en vingt minutes (même règle qu'au tour 69). Ordres de Daemon : un quart d'heure, sauf les Lances du Trident (2 secteurs, au tour suivant).

**Initiative** : trêve ; chacun tient ou se garde.

Annoncé avant les dés :
- **Plis.** Celui de la reine et celui de la Main se croisent à la quatrième heure de la nuit.
  - La Main répond dans l'heure (son ordre) : rien de cédé, l'heure jurée tient, et elle redemande le retrait du bélier.
  - Elle n'envoie pas de témoins au quai : aucun ordre ne le dit, et elle ne cède rien de plus.
  - Sur le roi et le prince Aemond : pas un mot (son ordre). La reine prend ce silence pour un consentement ; la Main ne le dément ni ne le confirme.
- **Le réseau de Mysaria cherche qui attend un fuyard** et ce qu'on dit du roi. Vérité : le roi est caché dans une maison sûre entre le marché aux poissons et la porte de la Gadoue depuis le deuxième jour, avec les gens de Larys. 2d6 +1 (le réseau connaît sa ville) :
  - 10 ou plus : il trouve la maison (un grand brûlé sous bandages, gardé par des gens du Pied-Bot) ;
  - 7 à 9 : une rumeur sûre mais sans adresse (un grand blessé a été porté et caché quelque part entre le marché aux poissons et la Gadoue il y a trois jours, des gens du Pied-Bot vont et viennent) ;
  - 6 ou moins : rien.
  Selon son ordre, le réseau ne tente rien et fait passer aux coureurs, à la reine et au poste.

Résultats :

- Réseau de Mysaria : [5,5] +1 = 11, **il trouve la maison** du roi (vérité : p-aegon, caché entre le marché aux poissons et la porte de la Gadoue). Je l'ai écrit dans la vue des Noirs, sur `obs-p-aegon` (marquée `mj`, deux témoignages contraires) et `obs-p-larys` (marquée `mj`). Les Verts n'en savent rien. Le réseau n'est pas entré : on n'a pas vu le visage du brûlé.
- Plis croisés : pas de témoins, pas un mot du roi, l'heure jurée tient.
- Les ordres des capitaines du tour 69 sont arrivés : les barques rentrent (la nef est déjà à quai) ; Lances du Conflans, chevaux et escorte à la Gadoue ; Levées 1re bande à la place des Entrepôts. Ces trois pions ont été posés **après** `vues.mjs` : leur place dans la vue des Noirs se mettra à jour au tour 71 (je ne relance pas le script, pour ne pas vieillir deux fois les observations).
- Repos (outil). Pas de jet de feu, tous les secteurs sont éteints.

À reprendre : il reste cinq heures avant la première lumière (fin de la dixième heure de nuit, tour 72 ou 73). Les Noirs savent maintenant où un grand brûlé est caché en ville. La Main exige le retrait du bélier avant de baisser le pont.

## Tour 71 — cinquième jour, sixième et septième heures de la nuit (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône. Ses ordres : un quart d'heure pour Lamarck 1re et 2e, hommes du prince et Celtigar ; Celtigar (aux caves de la tour de la Main, à la poterne et dans la salle du Trône) part de la salle du Trône. Ordres de Daemon : un quart d'heure, sauf les coureurs (2 secteurs : au tour suivant ; trente sont déjà en écoute autour de la colline). Otto, Alicent, Garde Royale, garnison : immédiat.

**Initiative** : rien n'a cédé ; chacun tient ou se garde.

Vérité : dans la maison sûre, il y a le roi (alité, brûlé), lord Larys et quelques gens à lui, une dizaine d'hommes armés au plus (aucun pion de garde : la Garde Royale est en Maegor). Le roi ne peut pas marcher.

Chronologie : Piper (20) aux bouts de la rue vers 0 h 30 ; cordon des Vance en place vers 1 h 35 (79 minutes de marche après l'ordre) ; Celtigar entre à la septième heure, vers 1 h 40.

Annoncé avant les dés :
1. **Larys sent-il le piège avant que le cordon soit fermé ?** Les gens de Mysaria surveillent depuis le tour 70, puis les Piper viennent tenir la rue de nuit. 2d6 +1 (Larys a ses oreilles partout) : 10+ il le sent pendant la première heure et tente de faire sortir le roi. Dans ce cas, la fuite se joue à l'outil (`fuite`, rues tenues par les Piper : `--cerne`) ; les passages souterrains sont aux Noirs (cave de la rive, boyau, caves de la tour de la Main), il ne reste que la rue. Sinon, rien ne bouge avant l'entrée de Celtigar.
2. **L'entrée** (si la maison est pleine) : quarante hommes de la garde de Celtigar, par devant et par la cave. Les gens de Larys se défendent-ils ? 2d6 : 9+ oui, une échauffourée brève dans l'escalier (quelques morts chez eux, un ou deux chez les Noirs, le brûlé épargné) ; sinon ils se rendent.
3. **Qui est le brûlé ?** Sans ôter les bandages : les cheveux d'argent, la bague, le sceau, les papiers, la servante, et surtout lord Larys, reconnaissable à son pied bot. Pas de dé : si Larys est pris sur place, le doute n'est plus permis.
4. **Les témoins d'Alicent** descendent à la corde à la première heure, sont escortés au quai par la poterne de l'ouest, voient les enfants et remontent à la seconde heure. Voient-ils quelque chose de la descente au marché aux poissons ? L'escorte les fait passer loin : 2d6, 10+ oui (des hommes en armes qui ferment une rue sans torches).
5. Le bélier est ramené sous la voûte, aux torches, à la vue de Maegor. Les plis se croisent ; chacun tient ce qui est juré.

Résultats :
- Larys : [6,2] +1 = 9, il **ne sent rien** ; personne ne bouge avant l'entrée.
- Entrée de Celtigar : [6,3] = 9, **échauffourée** dans l'escalier et à la cave. Comme annoncé, sans autre dé : quatre gens de Larys tués, les autres désarmés ; deux hommes de Celtigar tués. Le brûlé n'est pas touché.
- **Le roi Aegon II est pris**, vivant, couché, sous bandages, dans la maison. **Lord Larys est pris** avec lui, reconnu à son pied bot. On trouve sur le brûlé une bague au dragon à trois têtes et, dans un coffret, des papiers au sceau royal. La servante, interrogée à part, dit « le roi ». Celtigar tient la maison, le roi soigné sur place par le chirurgien de lord Corlys.
- Témoins d'Alicent : [5,4] = 9, ils **ne voient rien** du marché aux poissons. Ils voient les enfants de près sur la nef, et à la Gadoue trois dragons posés et beaucoup d'hommes ; pas de chevaux (les Lances les tiennent hors des murs, hors de vue). Ils remontent à la seconde heure.
- La Main n'apprend rien de la prise : la maison était coupée de Maegor depuis le deuxième jour.
- Chapitre 15 : la prise du roi n'est ni la prise ni la remise du Donjon Rouge. La partie continue ; la litière de l'aube est désormais un leurre que la reine sait tel.

- Vérité : p-aegon et p-larys pris (statut, garde n-debarq-2, `cache` false). Celtigar −2 (288), dont 38 à la maison (poste « gadoue »). **Attention, fuite de la vue** : `vues.mjs` recopie dans la vue des Verts leurs propres personnes, statut compris. J'ai remis à la main, dans la vue des Verts, p-aegon et p-larys en « caché en ville », puisque la Main n'en sait rien. **À refaire après chaque `vues.mjs` tant que les Verts n'ont pas appris la prise.**
- Le bélier est sous la voûte. Les témoins sont remontés. Repos (outil).

À reprendre : il reste trois heures avant la première lumière (huitième et neuvième heures au tour 72, dixième heure au tour 73 ; la lumière à la fin de la dixième). La reine sait que la litière de Maegor est un leurre. La garnison attend toujours de sortir à la première lumière.

## Tour 72 — cinquième jour, huitième et neuvième heures de la nuit (deux heures)

Pas de parole nouvelle. **Commandement.** La reine est dans la salle du Trône (le Crochet). Celtigar, les marins, le réseau : à mi-tour. Vermithor : au tour suivant, sauf par un cavalier, puisqu'il est posé ; sa consigne vaut pour la première lumière, donc au tour 73. Ordres de Daemon : Peyredragon à mi-tour ; Vance, levées et Lances au tour suivant, c'est-à-dire à la dixième heure, avant la lumière, à temps. Otto et les siens : immédiat ; la Garde Royale à la seconde heure.

**Initiative** : rien n'a cédé ; chacun se garde.

Jugé sans dé :
- **Lord Corlys reconnaît le brûlé.** Il connaît le roi depuis l'enfance : la taille, les mains sous les linges, la bague, et lord Larys pris à son chevet. Le doute n'est pas permis. Le roi ne s'éveille pas (pavot). Corlys et ses dix hommes vont et reviennent par la poterne sans torches ; aucun œil vert ne les voit (la maison est loin de Maegor, et Maegor n'a de vue que sur ses cours).
- **Rien n'a fui vers Maegor.** Larys n'a rien senti (t71). On est entré par devant et par la cave, cordon fermé : aucun de ses gens n'est sorti. La Main est coupée de la maison depuis le deuxième jour. Le réseau entend la ville et ne trouve aucun bruit sur le roi.
- **Le prince Aemond est en Maegor** (vérité, t59 et suivants) : on ne le trouve pas en ville, puisqu'il n'y est pas.
- **La litière** : la Garde Royale y couche, à la seconde heure, l'homme bandé du leurre du tour 11. Le Grand Mestre et ser Willis jouent leur rôle. Ce sera jugé sur pièces à la sortie.
- Peyredragon s'étend sans bruit entre la foule et le château. Les guetteurs de Maegor voient bouger des hommes dans les cours basses, sans plus : c'est de nuit et sans torches.
- Les guetteurs du nord et du couchant ne voient rien : l'ost du roi est attendu vers midi du sixième jour, et aucun feu n'est en vue de nuit à cette distance.
- Pli d'Otto au panier : il est reçu par Lamarck 1re et porté à la reine. Les Noirs n'ont pas d'ordre d'y répondre ce tour.

Annoncé avant les dés :
1. **Interrogatoire de lord Larys** par lord Celtigar, sans le maltraiter, vie sauve promise : 2d6, sans modificateur (Larys est retors, mais pris et sans issue).
   - 2-5 : il ne dit que ce qu'on sait (c'est le roi, il l'a sorti de Maegor le deuxième jour) et ment sur le reste : « le prince Aemond a quitté la ville par le fleuve le troisième jour ».
   - 6-8 : vérité partielle. Le roi a quitté Maegor le deuxième jour par les passages, avec lui. La Main ne sait plus depuis où est le roi. Quiconque est dans la litière n'est pas le roi. Le prince Aemond était en Maegor quand il est parti. Pas un mot de ses autres maisons.
   - 9+ : tout cela, et en plus la seconde maison de lord Larys, sur la rive sous la falaise, avec une barque prête pour une fuite par l'eau. Pour les passages, rien que les Noirs ne tiennent déjà (caves de la tour de la Main, boyau, cave de la rive).
2. **Recherche du réseau de Mysaria** (caches de Larys) : 2d6+1. Sur 9+, il trouve seul la maison de la rive (vide, la barque, un homme de garde qui se laisse prendre sans bruit). Si l'interrogatoire donne 9+, le réseau y va droit et la trouve sans dé.

Résultats :
- Interrogatoire de Larys : [2,2] = 4. **Il ment.** Il dit le roi sorti de Maegor le deuxième jour par les passages (vrai) et le prince Aemond parti par le fleuve le troisième jour (**faux** : Aemond est en Maegor). Sur la litière, la Main et ses autres maisons, rien.
- Réseau de Mysaria : [2,5] +1 = 8. **Rien trouvé.** Aucun bruit du roi en ville, rien vers Maegor (c'est vrai).
- Corlys reconnaît le roi (sans dé). Cinquante marins sont à la maison (poste « gadoue » de n-debarq-5, escalier-sud 144 → 94). Peyredragon `poser` au donjon-rouge (abords, face à la foule).
- Garde Royale : à la neuvième heure, l'homme du leurre du tour 11 est couché dans la litière.
- Messagers m-72 : quatre arrivés. Vermithor, Vance, levées et Lances arrivent au tour 73, à la dixième heure. m-71-daemon-2 (coureurs) arrivé.
- Fin de tour : vent [3], il ne tourne pas. Rappels d'émeutes et de Vhagar périmés, ignorés.
- `vues.mjs` lancé une fois. Dans la vue des Verts, p-aegon et p-larys ont été remis à « caché en ville ». Dans la vue des Noirs, obs-p-aegon passe à « sûr » (reconnu par Corlys).

À reprendre : le tour 73 couvre la dixième heure de la nuit, et la première lumière tombe à sa fin. Les ordres de Daemon, et celui de la reine à Vermithor, arrivent à son début. La sortie sera jugée sur pièces : la litière porte un leurre ; Aemond est en Maegor, mais les Noirs croient Larys et le pensent parti. Pas de réponse noire au pli d'Otto ce tour : les chevaux au bout des passerelles restent en suspens. Ce tour a été réglé sur deux heures, sans `duree_tour_heures`. Au tour 73, une heure seulement reste avant la lumière : écrire `duree_tour_heures: 1` si le tour s'arrête à la lumière.

## Tour 73 — cinquième jour, dixième heure de la nuit, puis première lumière du sixième jour (deux heures)

Pas de parole nouvelle. **Première heure** : dixième heure de la nuit. **Seconde heure** : la première lumière, première heure du sixième jour.

**Commandement.**
- Ordres de la reine (salle du Trône) : les Lamarck 1re et 2e et Celtigar à mi-tour, à temps pour la lumière. L'escadre du centre (deux secteurs) au tour 74.
  - Les enfants sont montrés quand même : c'est l'ordre en cours du tour 70 (« à la première lumière, les montrer sur le gaillard jusqu'à ce que le pont soit baissé »).
  - Les chevaux de la Gadoue au bout des passerelles ne viendront pas : l'ordre arrive au tour 74. Ce sont les six chevaux des Piper qui y pourvoient.
- Ordres de Daemon (rue de Fer) :
  - Frey et Piper à mi-tour.
  - Coureurs et Lances du Trident au tour 74. Les coureurs gardent leur écoute ; les Lances du Trident restent vers Rosby.
  - Les ordres du tour 72 arrivent au début de ce tour : Vance, levées, Lances du Conflans, et Vermithor par cavalier. Tout est en place avant la lumière.
- Otto et les siens : immédiat.

**Initiative** : rien n'a cédé ; chacun se garde.

**Jugé sans dé.**
- **Les enfants** sont montrés sur le gaillard dès la lumière. Maegor est à 575 m de la nef. On y distingue deux petites figures tenues haut sous le Serpent de mer, et les témoins de la veille les ont vues de près. Otto les voit : la condition de son mot est remplie. Aucun secours n'est en vue au nord ni au couchant : l'avant-garde est à une demi-journée.
- **La sortie** se fait dans l'ordre juré :
  - la garnison, armes déposées au fossé, les chevaliers gardant l'épée, et les servants des engins (engins débandés et laissés) ;
  - puis les Hightower avec les deux reines et la Main ; les reines montent les six chevaux des Piper au bout des passerelles ;
  - la litière en dernier, le prince Aemond devant elle, le Grand Mestre derrière.
  - Les vingt hommes des créneaux suivent une fois les reines passées. Maegor se vide.
- **La Main est priée d'attendre** au bout du pont. Elle décline poliment et marche avec les reines : son ordre dit « sans halte ». Les Lamarck n'ont pas l'ordre de la forcer.
- **La litière.** Les Lamarck veulent l'ouvrir avec lord Corlys et le septon. Ser Willis refuse, puis entrouvre de trois pas. Lord Corlys a vu le vrai roi cette nuit : il voit un homme bandé et sait que ce n'est pas lui. Litière, porteurs, Garde Royale et Grand Mestre sont retenus avec égards et menés à la salle du Trône (c'était d'ailleurs leur chemin selon l'ordre vert). Le Grand Mestre suit la litière comme juré : il est retenu avec elle.
- **Le prince Aemond** est mis à part au bout du pont. **Le mensonge de Larys est éventé.**
- **La Main retenue.** Un coureur des Lamarck part du fossé par la poterne ; les cent de la Gadoue retiennent la Main au quai. Elle y attend les enfants avec la colonne, et la retient aussi l'ordre des Lances : la colonne ne part que sur le mot des Lamarck. Le coureur arrive à temps.
- **Lord Corlys à la Gadoue**, la litière ouverte et la sortie finie. Il dit à la reine Alicent seule que son fils vit, en la garde de la reine : **les Verts apprennent la prise du roi**, et la retouche de leur vue cesse. Aux appels à son serment, il répond que les enfants seront rendus quand la colonne partira sur le mot de la reine, comme il l'a juré. Les enfants restent sur la nef ; la colonne attend au quai. Cela se tranchera au tour 74 si la partie continuait.
- **Maegor est vide** au départ de la litière. Cent Lamarck y entrent, les portes et le trésor gardés. Trente hommes de Celtigar et un clerc scellent la chambre forte et les papiers, trouvent et gardent la porte des passages, et délivrent les deux cents murés des caves de la tour de la Main.

**Le temps qui presse** (ch. 14 bis, première application ; la règle date du 6 décembre et ne s'applique pas aux aubes passées) :
- **Vivres** : les Noirs tiennent le port avec leur flotte, et la Gadoue est ouverte. Aucune perte de moral.
- **Colère** +1 dans chaque secteur tenu par les Noirs (rien ne les a apaisés) : porte-dragons, porte-vieille, porte-roi, porte-gadoue, marche-poissons, rhaenys, quartier-mer. Le quartier de la mer passe à 6, mais une foule y est déjà levée (tour 36) : pas de seconde émeute.
- **Garnison enfermée et sommée.** Test à l'aube, avant le mot, pour les quatre troupes de Maegor. Modificateurs :
  - −1 pour un jour entier d'enfermement (le cinquième) ;
  - −1 pour les dragons ennemis à vue sans dragon ami ;
  - +1 pour la Main présente ;
  - +1 pour le rempart.
  - Net 0 : 2d6 ≤ moral (garnison 8, Hightower 6, Garde Royale 10, servants des scorpions 6).
  - Ratée de 1 à 3 : moral −1. Ratée de 4 ou plus : la troupe presse d'elle-même la sortie et n'obéirait à aucun retard de la Main ; moral −1.
- **L'ost du roi** : l'avant-garde est à une demi-journée, attendue vers midi du sixième jour. Les deux comptes rendus le disent.

**Annoncé avant les dés.**
1. Les quatre tests de moral ci-dessus.
2. **Le prince Aemond mis à part** : 2d6. Sur 10+, il tente d'arracher une épée et de s'échapper ; la Garde l'en empêche sans le blesser (son ordre), et les Lamarck le tiennent. Sinon, il se laisse mener, muet.
3. **Les Hightower quand on retient la Main** au quai : 2d6. Sur 11+, quatre chevaliers tirent l'épée pour la couvrir et sont accablés par les cent Lamarck et les Lances : deux tués, deux pris, un Lamarck tué. Le reste ne bouge pas, et la Main est retenue. Sinon, ils protestent, serrent les rangs autour des reines, et la Main se laisse retenir en invoquant le sauf-conduit.
4. **Lord Larys réinterrogé** à la seconde heure, son mensonge éventé : 2d6+2.
   - 2-7 : silence.
   - 8-9 : il avoue avoir menti pour envoyer les cavaliers au loin, et donne sa maison de la rive sous la falaise, avec une barque.
   - 10+ : tout cela, et ses oreilles en ville, nommées.
5. **La cache du trésor** (trente hommes de Celtigar et un clerc) : 2d6. Sur 10+, ils trouvent la cache murée (mortier frais) ; sinon, la chambre forte est à moitié vide et l'on cherche encore. Pour le compte du chapitre 15, le trésor resté au château est pris avec le château, trouvé ou non : il est dans les murs que les Noirs tiennent.

Résultats :
- **Moral à l'aube.**
  - Garnison [2,1] = 3 : tient.
  - Hightower [4,4] = 8 contre 6 : ratée de 2, **moral 5**.
  - Garde Royale [3,5] = 8 : tient.
  - Servants des scorpions [4,5] = 9 contre 6 : ratée de 3, **moral 5**.
  - Personne ne rate de 4 ou plus.
- Aemond [1,3] = 4 : il se laisse mener, muet.
- Hightower devant la Main retenue [2,4] = 6 : ils protestent, sans tirer l'épée. La Main est retenue (p-otto pris, garde n-debarq-4).
- Larys réinterrogé [5,3] +2 = 10 : il avoue le mensonge, donne la maison de la rive (une barque) et nomme ses oreilles en ville.
- Cache du trésor [6,5] = 11 : **trouvée** et scellée (p-tresor pris, garde n-debarq-2).
- **Écrit dans la vérité.**
  - v-donjon, v-hightower et v-scorpions-donjon-2 au quai de la Gadoue, sans postes. v-garde-royale retenue à la salle du Trône. p-orwyle pris, avec la litière.
  - n-debarq-4 : maegor 100, pont 79, tour du sud-est 98, gadoue 100. n-debarq-2 : maegor 30, salle du Trône 30.
  - Porte de Maegor ouverte. Donjon-rouge tenu_par noirs.
  - Colère +1 dans les sept secteurs noirs.
  - chateau-noirs.json : maegor, pont-maegor, tour-main et caves-main aux Noirs. donjon.json : escalier-caves connu des Noirs.
- **Le prince Aemond** n'a pas de pion de personne : il est noté dans le `lieu` de n-debarq-4, et il **ne compte pas au score** faute de valeur au livret (gêne signalée).
- `fin-de-tour` : tour impair, aucun secteur en feu, pas de jet. Rappels d'émeutes ignorés : le quartier de la mer à 6 a déjà sa foule (tour 36), et les autres rappels sont périmés.
- **Vues.**
  - `vues.mjs` lancé une fois.
  - Dans la vue des Verts, p-aegon a été réécrit : « pris, en la garde de la princesse, selon lord Corlys ». Les Verts ne savent pas où le roi est gardé.
  - Dans la même vue, p-larys passe à « inconnu », et p-tresor à « resté en Maegor » : ils ne savent pas que la cache a été trouvée.
  - La retouche « caché en ville » cesse : Alicent sait.

### Fin de partie (livret, ch. 15)

**Le Donjon Rouge est rendu et tenu** (premier cas du chapitre 15). Maegor a été vidé sous les termes jurés et occupé par les Lamarck, et les Noirs tiennent toutes les autres parties du château. La partie s'arrête à la fin de ce tour.

**L'ost du roi** (avant-garde vers midi du sixième jour) arrive après la fin : il ne change rien au compte.

**Les enfants et la colonne** restent au quai : le livret n'a plus à le trancher.

Score (`outils/resoudre.mjs score --daemon-perdu`) : **+22, VICTOIRE des Noirs**.
- Pour les Noirs :
  - Donjon Rouge : +10 ;
  - Aegon : +10 ;
  - Otto : +6 ;
  - Maelor : +5 ;
  - Jaehaera : +4 ;
  - Larys : +3 ;
  - Orwyle : +2 ;
  - trésor (moitié présente) : +3.
- Contre les Noirs :
  - Caraxès : −6 ;
  - Daemon : −8 ;
  - colère (somme 35) : −6 ;
  - pertes (541) : −1.

Le trésor est compté pris avec le château, comme annoncé avant le dé, et il a d'ailleurs été trouvé.

`partie.json` est avancé au tour 74 pour que la table se recharge, et le `moment` dit que la partie est finie. Aucune résolution n'est à faire au-delà.

## Tour 74 — CLÔTURE : vingt-quatre heures, du sixième jour, première heure du jour, au septième jour, à l'aube

**La partie est arrêtée à la demande des joueurs** (consigne de clôture du prompt, valant arrêt au sens du ch. 15). Elle était déjà finie au tour 73 (Donjon Rouge rendu), mais la fin n'avait pas été déclarée dans `partie.json` : je la déclare ici.

Un seul tour de vingt-quatre heures, résolu à grands traits. `outils/executer.mjs` n'a pas pu être lancé (refusé à l'exécution) : les mouvements sans ennemi sont posés à la main avec `poser`.

**Ordres.**
- **La reine n'a rien ordonné ce tour.** Ses ordres en cours tiennent : la colonne attend son mot ; les enfants restent à bord jusqu'à son ordre (escadre du centre, ordre du tour 73 arrivé ce tour).
- **Daemon** :
  - Lances du Trident à la recherche de l'avant-garde ;
  - Levées de Harrenhal rentrées par la porte des Dragons ;
  - Archers du Conflans au rempart de l'ouest ;
  - Hommes du prince en garnison de l'enceinte.
  - Tout s'exécute, sans ennemi sur les trajets.
- **Otto** (prisonnier, ordres de vive voix au quai) :
  - Otto demande le départ et les enfants, puis se laisse emmener ;
  - Alicent prend la colonne ;
  - Hightower et garnison partent par terre vers le couchant, par la porte des Dieux, tenue par les Verts ;
  - la patrouille du Guet va prévenir l'ost.

**Jugé sans dé.**
- **La colonne part.** Le sauf-conduit est scellé de la main de la reine, et la sortie s'est faite comme jurée : dans la journée, elle donne le mot. Je ne lance pas de dé ici : refuser serait renier son propre sceau devant toute la ville, et aucun de ses ordres ne le porte.
- **L'avant-garde de l'ost du roi** arrive vers midi dans la plaine du couchant. Elle y apprend la reddition, par la patrouille du Guet sortie à la nuit tombée et par les chevaliers que la colonne a envoyés devant. Elle recueille la colonne et campe hors de portée des murs.
  - Elle n'attaque pas : c'est de la cavalerie seule, sans engins, contre une ville murée, trois dragons et des milliers d'hommes ; les gens de pied sont à plusieurs jours. Ses ordres, portés par la patrouille, disent « n'approchez pas des murs ».
  - Les Lances du Trident la voient et se dérobent sans combat (leur ordre), puis rentrent par la Vieille Porte.
- **Ville** : la colère monte (comptes de l'aube du septième jour, faits par l'outil), sans émeute nouvelle qui change l'issue. Je ne lance pas de dé : rien n'en dépend.
- **Otto, la Garde Royale, le Grand Mestre, le prince Aemond, lord Larys et le roi** restent aux mains des Noirs.

**Annoncé avant les dés.**
1. **Les enfants rendus au départ de la colonne ?** La reine ne l'ordonne pas en clair. Ses ordres disent « à bord jusqu'à mon ordre, après la sortie entière », et le serment de Corlys et du septon, public, dit « rendus au défilé ». 2d6 +1 (le serment juré devant tous, et lord Corlys au quai). Sur 6+, la reine fait tenir le serment : les enfants sont remis à la reine Alicent au départ. Sinon, elle les garde en otages contre l'ost, et Alicent part sans eux (son ordre).
2. **La force de l'avant-garde**, jamais fixée jusqu'ici, pour le bilan : 1d6. Sur 1-2, environ huit cents lances ; sur 3-4, douze cents ; sur 5-6, seize cents.

Résultats :
- **Enfants** : [6,5] +1 = 12. **Rendus** à la reine Alicent au départ de la colonne, sous le serment de lord Corlys ; libres. p-maelor et p-jaehaera sont au couchant, garde v-hightower.
- **Avant-garde** : [5] → **environ 1 600 lances**. Pion créé : `v-ost-avant-garde`, en plaine-couchant, moral 8.
- **Positions.**
  - La colonne (v-donjon, v-hightower, v-scorpions-donjon-2, Alicent, Helaena, Tyland) et une partie de v-patrouille sont en plaine-couchant.
  - Levées de Harrenhal à la porte des Dragons. Lances du Trident à la Vieille Porte. Archers du Conflans au rempart de l'ouest. Hommes du prince en garnison de l'enceinte.
- **Horloge** : elle n'avait jamais été réglée, et `fin-de-tour --heures 24` n'a fait ni l'aube ni l'ost. Pour ne pas relancer `fin-de-tour`, j'ai fait l'aube du septième jour à la main : colère +1 dans les secteurs tenus par les Noirs (porte-dragons, porte-vieille, porte-roi, porte-gadoue, marche-poissons, rhaenys ; quartier-mer et donjon-rouge déjà à 6). Pas de perte de vivres : la flotte tient le port.
- **Vues** : lancées une fois. Le brouillard tombe avec la partie, et les deux comptes rendus portent le même bilan complet.

### Clôture (ch. 15)

Score final (`resoudre.mjs score --daemon-perdu`) :
- Pour les Noirs :
  - Donjon Rouge tenu : +10 ;
  - Aegon : +10 ;
  - Otto : +6 ;
  - Larys : +3 ;
  - Orwyle : +2 ;
  - trésor : +3.
- Contre les Noirs :
  - Caraxès : −6 ;
  - Daemon : −8 ;
  - colère (somme 41) : −8 ;
  - pertes (541) : −1.
- **Total +11 : VICTOIRE AMÈRE des Noirs.**

Les enfants rendus retirent les 9 points qu'ils valaient au tour 73. Le prince Aemond, pris, ne compte pas (pas de pion, pas de valeur au livret).

La fin est déclarée dans `partie.json`, à `echelles.ville.fin`.
