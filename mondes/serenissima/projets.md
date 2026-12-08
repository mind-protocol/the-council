# Les projets de Serenissima — 1525-1530

Note de conception du MJ, hors fiction. Chaque PNJPJ porte UN projet à
plusieurs mois, écrit dans son cahier d'affaire au format existant
(`chambres/<id>/books/affaire-<id>.json`, modèle `vampire-counts/modeles/`).
Le quotidien (baux, grain, gages) n'est plus le sujet : il se délègue ou se
règle en une ligne, et ne remonte que s'il menace le projet.

Trois règles de conception, tirées de l'histoire de Serenissima :

1. **Chacun défend quelque chose de concret** — un métier, des gens à sa
   charge, un bien, un secret. C'est ce qui garde les voix distinctes quand une
   grande idée traverse la ville.
2. **Chaque projet a besoin d'au moins deux autres et en menace au moins un.**
   Les verrous sont tenus par d'autres PNJPJ ; personne ne réussit seul.
3. **Les crises viennent du dehors** (canon 1525-1530, plus bas) et forcent les
   projets à se croiser.

## Les 14

| Id | Qui | Projet (cible principale) | Défend | A besoin de | Menace |
|---|---|---|---|---|---|
| `italia` | Le représentant toscan du comptoir des Principautés (un homme) | Faire du comptoir la maison de Florence à Venise : le premier à savoir, le premier à prêter, et un commerce du cristal vers Florence | son crédit, la loge qu'il a bâtie | Barbaro (canal vers le Sénat, interdit par la loi), Morosini (le cristal), De Medici (le sol de la loge) | Zen (rival pour les nouvelles), De Medici |
| `bassthewhale` | Bass De Medici | Refaire la fortune De Medici sans vendre une pierre : une compagnie des fondamenta qui rebâtit ses quais et les loue aux marchands de Terre Ferme | le nom De Medici, le secret de ses dettes | Mocenigo (la loge pour bâtir), Bianchi ou le comptoir (le capital), l'acte de son père | le comptoir (le sol de la loge), Zanchi, Zen, Mocenigo (les livelli) |
| `gamingpatrizio` | Sofia Zanchi | Devenir la maîtresse du pain : une compagnie des fours et le contrat des Provveditori alle Biave pour les années dures | ses trois fours et ses gens | Sanudo (la prévision), Madre Struttura (la légitimité de la charité), Zen (le grain) | Chiara Bembo (absorber ou ruiner le grenier de Santa Croce) |
| `trade4fun` | Niccolò Zen | Faire du bureau de courtage la bourse des nouvelles du Rialto : là où tout ce qui se sait se négocie | son auberge, sa neutralité | Barozzi (les nouvelles des voyageurs), Sanudo (les tables), le comptoir (le bail) | Barbaro et le comptoir (rivaux pour la même information) |
| `venicephotographer` | Marco Bianchi | Passer de gérant à propriétaire : bâtir un fondaco à San Polo pour les marchands de Terre Ferme, puis entrer chez les cittadini | ses gérances | De Medici (le sol), Mocenigo (bâtir), Zen (les preneurs) | le comptoir (qu'il sert et qu'il concurrence) |
| `dogelover88` | Lorenzo Mocenigo | Faire de la loge une confrérie des maçons de Dorsoduro, indépendante, avec sa caisse de secours ; et, maître verrier, rallumer un four hors de Murano | ses douze compagnons | Madre Struttura (le patronage religieux d'une scuola), Morosini (les recettes), De Medici (les chantiers) | l'arte de Murano, le comptoir (qui perd sa loge) |
| `rialto-diarist` | Caterina del Ponte | Écrire la chronique de Dorsoduro et la faire lire : un livre qui circule, un imprimeur, un patron | sa voix, son indépendance | une stamperia, un patron (le comptoir ou Madre Struttura), Mocenigo (ses sources) | tous ceux dont elle écrit les affaires |
| `venicehustler` | Pietro Barozzi | Avoir sa propre locanda : la maison des réfugiés et marchands de Lombardie après Pavie | sa famille | Zen (lâcher l'auberge ou l'associer), Foscari (les voyageurs qu'il débarque), De Medici (un bâtiment vide) | Zen |
| `gondola-assistant` | Matteo Foscari | Un traghetto des forestieri : une place, puis une compagnie de bateliers pour les étrangers, admise par la scuola | son silence, sa réputation | Barbaro (une protection patricienne), Zen, Barozzi (les voyageurs) | De Medici (il sait ses visites au Ghetto) |
| `quantumleap` | Chiara Bembo | Faire du grenier de Santa Croce le grenier des pauvres de San Polo, à prix juste, sous les Dix, avant la famine | ses boulangers | Madre Struttura (la charité), Sanudo (la prévision), Barbaro (le Sénat) | Zanchi |
| `divine-economist` | Madre Struttura | Fonder à Dorsoduro une confrérie de la Pergamena : un mont-de-piété qui prête aux pauvres et les nourrit, et la règle écrite qui le fonde | ses trente pauvres | De Medici (un don de terre), Zanchi (le pain), Caterina del Ponte (écrire la règle) | les usuriers, De Medici (son cousin notaire garde peut-être l'acte du père) |
| `market-prophet` | Antonio Sanudo | Établir les tables du Rialto : une loi des prix, prouvée en public, adoptée par les Provveditori ; il prévoit la disette | sa vérité, sa réputation | Zen (les registres), Barbaro (une oreille au Sénat), Caterina del Ponte (publier) | ceux qui spéculent contre sa prévision |
| `element-transmuter` | Caterina Morosini | Le cristal hors de Murano : un four à Dorsoduro avec Mocenigo, un privilège du Sénat, un débit vers Florence et la bottega De Medici | ses recettes | Mocenigo (le four), Barbaro (le privilège), le comptoir (Florence) | l'arte de Murano, la loi sur les secrets du verre |
| `diplomatic-virtuoso` | Marcantonio Barbaro | Obtenir l'ambassade auprès de Charles Quint en étant celui qui sait ce que pense le Rialto | l'honneur de sa maison | Zen, Barozzi, Foscari (les informateurs), Sanudo (le mémoire) | le comptoir (la loi lui défend de lui parler), Zen (rival) |

## Secrets qui circulent (personne ne sait tout)

- Foscari sait les trois visites de De Medici au prêteur du Ghetto.
- Le cousin notaire de Madre Struttura garde peut-être l'acte du père De Medici sur la loge.
- Caterina del Ponte a lu les devis de la loge depuis la Saint-Martin.
- Barbaro n'a pas le droit de parler au comptoir ; le comptoir le sait et s'en sert.

## Crises venues du dehors (canon, dates historiques)

- **1525** : Pavie (24 février) — l'Empereur tient l'Italie ; complot de Morone (octobre).
- **1526** : ligue de Cognac (22 mai) — Venise entre en guerre contre l'Empereur.
- **1527** : sac de Rome (6 mai) ; la peste gagne Venise.
- **1527-1528** : disette et famine à Venise ; le grain devient affaire d'État.
- **1529** : paix de Cambrai (août) — Venise abandonnée, rend ses places des Pouilles.
- **1530** : congrès de Bologne ; Charles Quint couronné.

Ces crises arrivent dans les fils par la diffusion ordinaire : avec délai et
déformation, par des gens.

## Ce que le MJ retient

Une scène ne se commande que là où un projet bifurque ou se heurte à un autre.
Le reste se rend en une ligne, au passé. On mesure un cycle à ce qui a bougé
dans les projets et entre eux, pas au nombre d'affaires réglées.
