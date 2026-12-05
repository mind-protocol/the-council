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
