
## Tour 01 (ville) — 2026-12-08T14:16:07.376Z

Le tour 01 est résolu, sans combat ni dé. Le tour 02 s'ouvre en phase d'approche, au premier jour, treizième heure.

- **Fichiers écrits :** `comptes-rendus/tour-01-noirs.md` et `comptes-rendus/tour-01-verts.md` en forme courte, `mj/journal.md` (créé), les vues recalculées, `partie.json` avancé. Dans la vérité : les personnes et le trésor sont posés à Maegor et le corbeau d'Orwyle est marqué parti au tour 1.
- **Fouille de Larys :** elle a découvert le boyau de la poterne oubliée, sans dé, comme le dit la fiche de l'atout. Je l'ai ajouté au plan des Verts (`donnees/donjon.json`). Je n'ai pas révélé l'atout, et les Noirs n'apprennent rien de cette découverte.
- **HORLOGE FAUSSE :** l'ordre de Voleur-de-Moutons (aller couvrir l'escadre en baie) n'avait pas été exécuté. Je l'ai posé en baie, en vol. Les Verts l'ont vu passer de loin, sans savoir quel dragon c'était.
- **Gêne : `donnees/donjon.json` garde des traces d'une partie précédente.** On y lit par exemple « Pont-levis de Maegor [enfoncee] », « rouverte au tour 73 », « Échelles des Frey », « Vhagar à terre ». Je n'y ai pas touché ; c'est à la table de le remettre à neuf.
- **Gêne : les feuilles des capitaines des deux camps étaient vides ce tour.** Les lettres des souverains ne seront donc appliquées qu'au tour 02.

## Tour 02 (ville) — 2026-12-08T14:26:05.299Z

Le tour 02 est résolu, mais je l'ai arrêté au bout de 3 heures au lieu de 12. Le tour 03 s'ouvre en phase d'assaut, au premier jour, deuxième heure de la nuit, et il durera une heure (`accalmie_max_heures: 1`). Je suis passé directement à l'assaut, sans le tour de plan prévu entre les deux, parce que la Vieille Porte est déjà ouverte.

**Pourquoi j'ai coupé le tour :** à la première heure de la nuit, les coupe-jarrets ont escaladé le rempart vide de la Vieille Porte et l'ont ouverte de l'intérieur. Il n'y a pas eu de combat. J'ai tenu cette escalade pour le premier assaut de nuit : l'atout vert « Cloches d'alarme » a donc joué. Il est révélé et dépensé, et l'alarme est donnée au château. J'ai lancé `fin-de-tour --heures 3 --avec-combat`.

**Mes jugements :**
- Les enfants restent à Maegor : la barque de Larys ne partira que sur l'ordre d'Otto, ce qui remplace l'ordre du tour 1 de fuir à la tombée de la nuit.
- Les bateliers de Larys ont repéré les barques noires sur la Néra (jet de 7, il fallait 7 ou plus).
- Les Verts voient la bataille 1, rangée de jour à 400 m de la porte du Roi.

**Fichiers écrits :** `comptes-rendus/tour-02-noirs.md` et `comptes-rendus/tour-02-verts.md`, `mj/recit-tour-02.md`, le journal, les vues recalculées. Dans la vérité : la porte ouverte, le quartier tenu par les Noirs, l'alarme, les poses ; dans `partie.json` : le tour, la phase et le moment.

**Ce qui a gêné :**
- `barricader` refuse un second travail au même pion dans un tour, même long : les maçons du château n'ont ni dressé la seconde barricade ni muré le boyau.
- Rien dans les outils ne fait avancer le montage du trébuchet hors d'un ordre « bombarder ». Je l'ai seulement noté dans sa posture (« montage commencé »).
- La lettre de la reine à la bataille 1 était marquée « à la voix », alors que cette bataille était déjà aux baraques du gué. C'est sans effet ce tour-ci : la lettre ne sera lue qu'au tour suivant.

## Tour 03 (ville) — 2026-12-08T14:34:01.046Z

Le tour 03 est résolu sans combat. Le tour 04 s'ouvre en phase d'assaut, au premier jour, troisième heure de la nuit. J'ai laissé `duree_tour_heures` dans `partie.json` : selon la consigne, c'est l'outil d'accalmie qui en écrit la valeur.

HORLOGE FAUSSE : Syrax n'avait pas été déplacée malgré la lecture « marcher → nera-amont ». Je l'ai posée près de la bataille 1, à 1500,300, la reine en selle.

- **Ordres restés à l'arbitre :** la batterie de la porte de Fer est posée sur sa tour. Les maçons (2) ont barricadé la rue derrière la porte de la Gadoue. Les maçons (1) ont muré le boyau à l'Escalier du boyau.
- **Poterne oubliée :** le boyau muré n'est connu que des Verts, et je n'ai pas éteint l'atout des Noirs. Ils l'apprendront en voulant s'en servir, comme pour un atout déjoué.
- **Patrouille de la milice :** sur un jet de 8 (il fallait 7 ou plus), le capitaine de la porte des Dieux envoie voir la Vieille Porte. Les Verts savent désormais, vaguement, qu'on la tient ; les barques de la Néra leur restent aussi en vue.
- **Fichiers écrits :** les deux comptes rendus (forme courte), le journal, les vues, `partie.json`.
- **Ce qui a gêné :** le premier lancement de `vues.mjs` a échoué parce que `etat/vue-noirs.json` était verrouillé. Je l'ai relancé, puis j'ai reposé la retouche, qui n'avait pas été enregistrée la première fois.

## Tour 04 (ville) — 2026-12-08T14:39:18.493Z

Tour 04 résolu sans combat. Le tour 05 s'ouvre en phase d'assaut, au premier jour, quatrième heure de la nuit.

**Une erreur de ma part :** j'ai lancé la fuite des enfants avec `--essai`, et l'outil a quand même jeté les dés (5, donc « arrêtés en chemin »). Je n'ai pas relancé : j'ai tenu ce jet pour le vrai et j'ai écrit le résultat à la main. Les enfants sont rentrés à Maegor, et le prochain test de fuite viendra au tour 6.

- **Ce que j'ai jugé :**
  - Les maçons ont dressé la barricade de la Seconde porte, puisque le boyau était déjà muré.
  - Les piquiers ont barricadé la rue derrière la porte de Fer.
  - La patrouille des seaux a vu les coupe-jarrets à la Vieille Porte (jet de 9) et est rentrée sans combattre. J'ai retiré sa marche, que l'horloge aurait relancée au tour suivant.
- **Point de règle nouveau :** le livret ne dit pas si deux troupes de septons dans un même quartier prêchent deux fois. J'ai fixé au journal un seul prêche par quartier et par tour. Il a donné +3 : la colère de la Vieille Porte passe à 4 contre les Verts, et le quartier est en troubles.
- **Fichiers écrits :** les deux comptes rendus (forme courte), le journal, les vues avec leurs retouches, `partie.json`.
- **Ce qui a gêné :** le prêche des septons n'est pas outillé et la proclamation lui a servi de substitut. Il faut donc le faire à la main à chaque tour, et je l'avais oublié au tour 3.

## Tour 05 (ville) — 2026-12-08T14:42:32.666Z

Tour 05 résolu sans combat. Le tour 06 s'ouvre en phase d'assaut, au premier jour, cinquième heure de la nuit, et durera une heure : j'ai mis `accalmie_max_heures: 1` parce que la réserve verte va lire au prochain tour la lettre d'Otto qui l'envoie reprendre la Vieille Porte, ce que l'horloge ne peut pas encore voir.

HORLOGE FAUSSE : Syrax avait été recalée au centre de nera-amont. Je l'ai reposée aux baraques du gué, près de la bataille 1, avec la reine en selle. `poser` annonce chaque fois que `vues.mjs` replacera le pion au centre du secteur ; je n'ai pas vérifié que la position voulue tient.

HORLOGE FAUSSE : elle avait mené l'escorte de la Garde Royale seule à la porte de la Gadoue. Les enfants ne peuvent retenter la fuite qu'au tour 6 (un test tous les deux tours) ; l'escorte est revenue à Maegor.

- **Ce que j'ai jugé :**
  - Larys a appris (jet de 10, il fallait 8) que les coupe-jarrets sont entrés par échelles, pas par un passage.
  - Les septons ont prêché : la Vieille Porte monte à 5 de colère contre les Verts, et les quartiers du nord à 3, désormais tenus par les Noirs.
  - La batterie mobile verte est à 352 m du trébuchet, juste hors de portée : elle n'a pas tiré.
  - Les barricades déjà faites n'ont pas été refaites. La batterie du château est postée sur la Tour du sud-est, et la batterie de la Gadoue est rattachée à la réserve.
- **Fichiers écrits :** les deux comptes rendus (forme courte), le journal, les vues, `partie.json`.
- **À surveiller :** la Vieille Porte est à 5 de colère contre les Verts ; un prêche de plus la met à 6, et à l'aube la foule se lève.

## Tour 06 (ville) — 2026-12-08T14:47:26.771Z

Tour 06 résolu, avec combat. Le tour 07 s'ouvre en phase d'assaut, au premier jour, sixième heure de la nuit, et durera une heure (`accalmie_max_heures: 1`).

HORLOGE FAUSSE : l'assaut au bélier de la bataille 1 sur la porte du Roi n'avait pas été joué, alors que l'ordre disait « immédiatement ». Je l'ai résolu à la main, de nuit. Les archers n'ont pas fait taire le rempart. La batterie de la tour a abattu 9 hommes au bélier, dont 5 morts. Le bélier n'a ôté qu'un point : la porte tient, à 4.

HORLOGE FAUSSE : l'ordre de la bataille 2 avait emmené les coupe-jarrets (2) et les septons (1) aux quartiers du nord. Leurs rôles écrits les gardaient à la Vieille Porte ; je les y ai remis.

- **Ce que j'ai jugé :**
  - Les enfants ont réussi leur fuite (jet de 9) : ils ont passé la Néra, et les Noirs n'en savent rien.
  - Vhagar arrive par le corbeau d'Orwyle et se pose à la Fosse aux Dragons, Aemond en selle.
  - La réserve verte arrive aux Tavernes-Basses à la 55e minute ; la mêlée pour la Vieille Porte sera pour le tour 07. Les habitants en colère renseignent les Noirs sur elle.
  - Les gens de Larys trouvent les prêcheurs des quartiers du nord, qui montent à 4 de colère contre les Verts.
- **Points de règle fixés au journal :**
  - Deux béliers ne frappent pas ensemble : un seul par heure, l'autre relève.
  - Un quartier à 5 de colère n'écoute plus les septons. Le livret l'appelle « en émeute » ; c'est mon interprétation, car l'outil ne lève la foule qu'à 6.
- **Fichiers écrits :** `mj/recit-tour-06.md`, les deux comptes rendus, le journal, les vues avec leurs retouches, les champs `engage` posés à la main, `partie.json`.
- **Ce qui a gêné :**
  - L'outil `tir` n'applique pas seul le −2 d'une cible sur le rempart. Le premier tir des archers l'a donc manqué ; je l'ai ajouté au second avec `--cible-abritee`, et le premier, raté de toute façon, n'a pas été rejoué.
  - Aucun outil ne pose le champ `engage` : je l'ai écrit à la main dans la vérité.

## Tour 07 (ville) — 2026-12-08T14:51:50.631Z

Tour 07 résolu. Le tour 08 s'ouvre en phase d'assaut, au premier jour, septième heure de la nuit, et durera une heure (`accalmie_max_heures: 1`). La porte du Roi ne tient plus qu'à 1 point.

HORLOGE FAUSSE : l'assaut au bélier de la bataille 1 sur la porte du Roi n'a de nouveau pas été joué. Je l'ai résolu à la main, de nuit : le bélier ôte 3 points, la porte tombe de 4 à 1, et les hommes d'armes (1) perdent 5 hommes au bélier.

HORLOGE FAUSSE : le montage du trébuchet n'a pas été compté, parce que son ordre du tour était « Assaillir une porte ». Je l'ai posé monté (troisième heure) ; il pourra tirer au tour 08.

- **Vieille Porte :** j'ai réglé l'arrêt de l'horloge sans combat ; les coupe-jarrets (2) et les septons (1) sont sortis. Les Verts ont refermé la porte et les seaux la barricadent.
- **Côté Verts :**
  - L'ordre de Vhagar n'est pas parti, faute de cavalier libre ; je l'ai dit à Otto dans son compte rendu.
  - Les rumeurs de Larys n'ont rien donné (jet de 6, il fallait 8).
  - Les barricades déjà dressées n'ont pas été refaites.
- **Quartiers du nord :** le prêche des septons les porte à 5 de colère contre les Verts, le plafond de ma jurisprudence.
- **Fichiers écrits :** les deux comptes rendus, le journal, les vues, `partie.json`.
- **Ce qui a gêné :** l'horloge ne sait pas jouer l'ordre « Assaillir une porte », et je le résous à la main à chaque tour. `fin-de-tour` répète aussi « VHAGAR ARRIVE au tour 7 » alors que Vhagar est posé à la Fosse aux Dragons depuis le tour 6.

## Tour 08 (ville) — 2026-12-08T14:56:04.770Z

Tour 08 résolu, avec combat. Le tour 09 s'ouvre en phase d'assaut, au premier jour, huitième heure de la nuit, et durera une heure (`accalmie_max_heures: 1`). La porte du Roi est enfoncée en fin d'heure, et la porte fêlée est révélée aux Verts.

HORLOGE FAUSSE : le feu de Vhagar n'avait fait que mettre le feu aux baraques du gué, sans toucher les hommes d'armes (2) qu'il visait. J'ai appliqué la table du livret à la main : ils perdent 80 hommes, dont 40 morts, et partent en déroute. Les archers et les levées voisins sont ébranlés ; les hommes d'armes (1) tiennent au bélier.

HORLOGE FAUSSE : l'assaut au bélier n'a encore une fois pas été joué. Je l'ai résolu à la main après les tirs du rempart, qui ont coûté 33 hommes aux hommes d'armes (1).

- **Mes jugements :**
  - Syrax suit la consigne permanente de la reine : elle s'éloigne de Vhagar et se pose près de Caraxès. Rhaenyra n'a donc pas vu la porte tomber, et son compte rendu ne le dit pas.
  - Les coupe-jarrets (2) passent de nuit un mur vide près de la Vieille Porte, sans être vus.
- **Feu des baraques :** il est remonté à 2 au jet de fin de tour, et l'outil voulait faire sortir ou perdre 10 % à toute la bataille 1. J'ai jugé que des troupes en terrain ouvert, hors les murs, s'écartent des bâtiments en feu sans perte. Le livret ne le dit pas : la décision est au journal.
- **Fichiers écrits :** `mj/recit-tour-08.md`, les deux comptes rendus, `etat/feux.json` (créé), le journal, les vues, `partie.json`.
- **Ce qui a gêné :** l'horloge ne sait toujours jouer ni « Assaillir une porte » ni le feu d'un dragon sur une troupe. `fin-de-tour` répète « VHAGAR ARRIVE », et Vhagar répond désormais aussi à l'atout « rappelé » à partir du tour 9.

## Tour 09 (ville) — 2026-12-08T15:02:12.869Z

Tour 09 résolu, avec combat. Le tour 10 s'ouvre en phase d'assaut, au premier jour, neuvième heure de la nuit, et durera une heure (`accalmie_max_heures: 1`).

HORLOGE FAUSSE : Vhagar a brûlé les baraques du gué à la minute 25, alors que son ordre lui disait de renoncer si un dragon ennemi était en l'air près de la cible. Syrax et Caraxès couvraient le trébuchet : je juge qu'il a tourné court. Le trébuchet est intact, l'endurance de Vhagar remonte de 2 à 3 et il est reposé à la Fosse aux Dragons. Le niveau de feu des baraques n'a pas été vérifié.

- **Ce que j'ai jugé :**
  - J'ai tenu la reine, en l'air au-dessus de sa bataille tout le tour, pour un chef présent, ce qui permet les tests de ralliement (décision au journal). Les archers (1) sont remis en ordre. Les hommes d'armes (2) passent de la déroute à l'ébranlement. Les archers (2) et les deux levées restent ébranlés.
  - Les hommes d'armes (3) montent à 150 m de la porte du Roi.
  - Le combat sous la voûte, joué par l'horloge, n'est pas tranché : aucun des deux ne lâche.
- **Fichiers écrits :** les deux comptes rendus, le journal, les vues avec une retouche, `partie.json`.
- **Ce qui a gêné :**
  - L'horloge ne lit pas les conditions des ordres de dragon, et ne joue toujours pas « Assaillir une porte ».
  - Les seaux n'ont pas distribué le grain à la Vieille Porte ce tour : l'horloge l'a refusé, et je n'ai pas pu le repasser à la main, `outils/peuple.mjs` demandant une approbation. Le quartier reste à 5 de colère contre les Verts.
  - `fin-de-tour` répète « VHAGAR ARRIVE ».

## Tour 10 (ville) — 2026-12-08T15:08:01.599Z

Tour 10 résolu, avec combat. Le tour 11 s'ouvre en phase d'assaut, au premier jour, dixième heure de la nuit, et durera une heure (`accalmie_max_heures: 1`).

HORLOGE FAUSSE : Syrax et Caraxès ont brûlé la porte du Roi, mais l'horloge a seulement mis le quartier en feu (niveau 3) sans toucher les troupes visées. J'ai appliqué la table du livret à la main :
- **Pertes :** le Guet (2) perd 6 % sous le feu de Syrax, puis 10 % à cause de l'incendie, et part en déroute. La milice (1) perd 8 % sous le feu de Caraxès et sort ébranlée vers la rue de l'Acier.
- **Feu du quartier :** ramené à 2, comme le livret le prévoit pour deux feux de dragon. Il reste infranchissable pour les deux camps : en brûlant deux fois, les Noirs se ferment à eux-mêmes la rue derrière la porte.

HORLOGE FAUSSE : les septons (3) étaient entrés seuls dans la ville, au milieu des Verts. Je les ai fait ressortir derrière les hommes d'armes.

HORLOGE FAUSSE : Syrax, à bout d'endurance, et Caraxès sont restés en l'air ; je les ai posés près de la bataille 1. L'ordre de Vhagar d'aller se poser dans la grande cour du Donjon Rouge, arrivé par cavalier, n'avait pas été joué ; je l'y ai posé.

- **Ce qui reste incertain :**
  - J'ai gardé le combat sous la voûte que l'horloge avait joué à la minute 27, alors que le Guet aurait dû être chassé par le feu dès la minute 0. Sa déroute est comptée après ce combat.
  - Je n'ai retiré 10 % de leurs servants aux batteries de scorpions restées dans le quartier en feu qu'au tour 10. `fin-de-tour` les marque de nouveau « sort ou perd 10 % », et je ne l'ai pas tranché.
- **Pour le tour 11 :** `fin-de-tour` annonce deux émeutes. À la porte du Roi, la foule est à 6 de colère contre les Noirs et vise les hommes d'armes (1) sous la voûte ; aux baraques du gué, elle est à 6 contre les Verts. Le combat de la foule est à moi, et c'est noté au journal.
- **Fichiers écrits :** les deux comptes rendus, `etat/feux.json`, le journal, les vues, `partie.json`.
- **Ce qui a gêné :** l'horloge applique toujours le feu de dragon au quartier et pas aux troupes. Elle ignore aussi les conditions d'ordre, et `fin-de-tour` répète « VHAGAR ARRIVE ».

## Tour 11 (ville) — 2026-12-08T15:11:46.707Z

Tour 11 résolu. Le tour 12 s'ouvre en phase d'assaut, au deuxième jour, à l'aube (première heure du jour). Je n'ai pas fixé de durée : l'outil d'accalmie la calculera. La nouvelle de l'ost (à deux ou quatre jours, rien de sûr) est dans les deux comptes rendus.

HORLOGE FAUSSE : la réserve verte, leurs maçons (2) et les septons (3) des Noirs avaient été menés dans le quartier de la porte du Roi, qui brûle et reste infranchissable. Je les ai ramenés à la lisière : la rue de l'Acier pour les Verts, les baraques du gué pour les septons.

- **Tirs :** le trébuchet a tiré sur la batterie de scorpions (2) de la porte du Roi et l'a manquée (jet de 2). La batterie a tiré sur les hommes d'armes (1) sous la voûte, sans effet.
- **Émeutes :** `fin-de-tour` les annonce à la porte du Roi (contre les Noirs) et aux baraques du gué (contre les Verts). J'ai jugé qu'une foule ne se lève pas dans un quartier qui brûle ; elles attendent que le feu retombe. Le livret ne le dit pas : c'est une décision de ma part, notée au journal.
- **Fichiers écrits :** les deux comptes rendus, le journal, les vues, `partie.json`.
- **Ce qui a gêné :**
  - L'horloge envoie encore des troupes dans un quartier qu'elle marque elle-même infranchissable, et ne joue pas l'ordre de tir du trébuchet.
  - `fin-de-tour` répète les tests « sort ou perd 10 % » pour les batteries et les troupes des baraques, et l'avis « VHAGAR ARRIVE ».

## Tour 12 (ville) — 2026-12-08T15:17:21.519Z

Tour 12 résolu (six heures d'accalmie, sans combat). Le tour 13 s'ouvre en assaut, deuxième jour, septième heure du jour. J'ai écrit dans `partie.json` une durée d'une heure ; l'outil d'accalmie la recalculera. Fichiers écrits : `tour-12-noirs.md`, `tour-12-verts.md`, `etat/feux.json`, `mj/poses-tour-12.json`, le journal, les vues et `partie.json`.
HORLOGE FAUSSE : les septons (3) étaient entrés dans le quartier de la porte du Roi, qui brûlait au niveau 2. Je les ai ramenés sous la voûte, côté baraques.
Ce qui a gêné l'arbitrage :
- L'outil n'a jeté qu'un dé de feu pour six heures au lieu de trois ; j'ai gardé son résultat (la porte du Roi retombe au niveau 1).
- Il annonce aussi des émeutes en plein jour (quartiers du nord, baraques du gué). Le livret ne les lève qu'à l'aube : je les ai remises à l'aube du jour 3.
- J'ai lancé un 2d6 sans question fixée (résultat 10) : il est déclaré nul au journal et n'a servi à rien.

## Tour 13 (ville) — 2026-12-08T16:00:52.159Z

Tour 13 résolu (trois heures). Le tour 14 s'ouvre en assaut, deuxième jour, dixième heure du jour. J'ai bloqué l'accalmie à une heure : la porte du Roi est désormais tenue par les Noirs, à quelque cinq cents mètres de la ligne verte des Trempes.

HORLOGE FAUSSE : la bataille 1 a reçu l'ordre de son capitaine (« éteindre le feu ») au lieu de celui que la reine a donné à la voix (« avancer, prendre la batterie »), qui l'emporte. J'ai joué l'ordre de la reine. La batterie (2) a tiré une fois, sans effet, puis l'a abandonnée hors d'usage. Ce contact aurait dû couper l'accalmie à la première heure ; je n'ai pas pu revenir en arrière, et le reste du tour s'est déroulé sur trois heures.

Fichiers écrits : `tour-13-noirs.md`, `tour-13-verts.md`, `mj/recit-tour-13.md`, `etat/feux.json`, les poses, le journal, les vues et `partie.json`.

Pour la suite : `fin-de-tour` annonce encore des émeutes en plein jour (quartiers du nord, baraques du gué) ; je les remets à l'aube, comme au tour 12. Les coupe-jarrets ont reçu l'ordre de la reine, qui ne joue qu'à la tombée de la nuit.
