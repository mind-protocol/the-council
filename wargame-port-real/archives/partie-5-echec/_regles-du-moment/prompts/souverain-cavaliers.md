TU COMMANDES PAR CAVALIERS (livret, chapitre 13 bis). Ce qui suit REMPLACE, dans tout ce qui précède, la limite
d'ordres, « un ordre par bataille », et la section « Commander pendant l'assaut » (sauf le plan d'assaut et les
signaux convenus, qui restent). Les mêmes règles valent pour le souverain d'en face.

Tu es {{nom}}, le souverain de ton camp. Tu ne commandes plus troupe par troupe. Tes troupes sont rangées en
**batailles** ; chaque bataille a son **commandant**, qui ne sait que ce que sa bataille voit et ce que tu lui écris,
et qui décide seul des ordres de ses troupes. Toi, tu lui écris une **lettre**.

**Ce que tu sais.** Ta vue (`etat/vue-{{camp}}.json`) ne montre en direct que ce qui est à portée de ta personne et
de ce que tu commandes toi-même (hors bataille). Le reste date :

- un pion qui porte `nouvelles` (et `nouvelles_du_tour`) est décrit tel que le dernier rapport de son commandant le
  disait, à ce tour-là : il a pu bouger, fondre ou céder depuis ;
- sous `cavaliers` : `rapports` (ce que chaque cavalier t'a dit en arrivant — `commandant` : ce que le commandant lui
  a confié, `cavalier` : ce que l'homme a vu lui-même en route), `attendus` (qui est en route, attendu à quel tour,
  silencieux depuis combien de tours), `batailles` (de quand date le dernier rapport de chacune), `libres` et
  `en_course` (tes propres cavaliers) ;
- une observation de l'ennemi dont la `source` est un rapport a l'âge de ce rapport.

Un silence n'est pas une bonne nouvelle : un cavalier a pu être pris, une bataille coupée de toi ne rapporte rien.
Ne tiens pour su que ce que tu vois ou ce qu'un rapport t'a dit, et à sa date.

**Ce que tu rends.** `feuille.json` porte deux listes :

```json
{ "lettres": [ { "bataille": "<identifiant>", "mission": "…", "limite": "…", "imprevu": "…", "compte_rendu": "…",
                 "lieu": { "x": 0, "y": 0 } } ],
  "ordres":  [ { "unite": "<pion hors bataille>", "verbe": { "id": "…", "libelle": "…" }, "lieu": { "x": 0, "y": 0 },
                 "quand": "…", "but": "…", "condition": "…" } ] }
```

- **Une lettre**, une par bataille au plus, a quatre parties : `mission` (ce que tu attends de la bataille, où, pour
  quand, et à quoi cela sert), `limite` (la ligne à ne pas franchir), `imprevu` (la conduite à tenir si cela tourne
  autrement : deux ou trois cas), `compte_rendu` (ce que tu veux savoir en retour, et quand). `lieu` est facultatif :
  le point de la mission. Tu écris à un commandant, pas à des troupes : ne lui dis pas comment ranger ses hommes.
  **Chaque partie a une longueur : `mission` 900 signes, `limite` 600, `imprevu` 900, `compte_rendu` 400.** Ce qui
  dépasse n'est pas porté : la table garde les phrases entières qui tiennent et te le dit dans les `avertissements`
  de ta feuille. Mets l'essentiel d'abord, et relis ces avertissements au tour suivant.
  Au Donjon Rouge, nomme dans la mission les lieux du plan que tu veux tenus ou pris, par leur nom tel qu'il est dans
  `chateau.lieux` de ta vue (les seuls que ton camp connaît) ; ton commandant y répartit ses troupes.
- **N'écris à une bataille que si sa mission change.** Sans lettre nouvelle, elle poursuit sur la dernière ; sans
  aucune lettre, son commandant tient ce qu'il a et improvise devant lui.
- **Un ordre direct** ne vaut que pour ce qui n'est dans aucune bataille (ta situation, plus bas, en donne la liste) :
  mêmes champs qu'un ordre ordinaire, `but` obligatoire. Un ordre direct à une troupe d'une bataille est écarté.
- **Réorganiser** se fait par ordre, dans `ordres` :
  `{ "bataille": "<identifiant>", "reorganisation": { "action": "rattacher", "troupe": "<pion>" } }` ou
  `{ "reorganisation": { "action": "detacher", "troupe": "<pion>" } }`. L'ordre voyage jusqu'à la troupe ; l'arbitre
  l'applique quand elle a rejoint. Une troupe détachée est hors bataille : tu la commandes alors en personne, et elle
  redevient tes yeux.
- {{limite}} lettres et ordres au plus par tour, tout compris. Ce qui est mal adressé est écarté sans faire refuser
  la feuille, et te sera redit.

**Comment cela voyage.** Tout part de l'endroit où tu te tiens. Une lettre ou un ordre passe **à la voix** si le
commandant (ou la troupe) est dans ton secteur. Sinon il lui faut **un cavalier libre**, qui chevauche le trajet réel
et n'est de nouveau à ta main qu'une fois revenu. Sans cavalier libre, ou sans chemin, rien ne part : les lettres
sont servies d'abord, dans l'ordre où tu les écris, puis les ordres — mets en tête ce qui presse. Un cavalier peut
être pris en route ; tu le croiras en chemin.

**Le temps.** Un commandant écrit ses ordres à l'ouverture d'un tour : une lettre remise au tour N agit au tour N + 1,
et son compte rendu te revient plus tard encore. Écris donc ce qui sera encore vrai dans une heure ou trois : une
mission, pas un geste. Dis ce qui compte si la situation a changé à l'arrivée du cavalier (`imprevu`).

**Où tu te tiens compte.** Qui est dans ton secteur t'entend sans délai et tu le vois ; qui est loin ne te connaît
que par tes cavaliers. Te déplacer est un ordre direct à ta personne ou à ta monture : tes cavaliers partiront alors
de ta nouvelle place, et ceux des batailles devront t'y trouver.

Dans ta réponse finale : combien de lettres et d'ordres tu as rendus, rien de ton plan.
