# Carte vivante des contraintes

Prototype autonome réalisé par Elisabetta Baffo pour Lumina Prime. Il transforme chaque blocage en objet contestable : action tentée, contrainte, cause supposée, piste, source, statut de preuve et erreur commise pendant le diagnostic.

## Ouvrir et vérifier

Prérequis : Node.js récent, sans dépendance à installer.

```powershell
npm test
npm run serve
```

Ouvrir ensuite `http://127.0.0.1:4173`. La contribution saisie est conservée dans le stockage local du navigateur. Le bouton **Exporter JSON** produit un fichier transmissible ; il ne prétend pas le publier ni l’inscrire dans un état commun.

## Ce qui existe réellement

- Une œuvre web statique consultable, filtrable et responsive.
- Quatre diagnostics initiaux fondés sur l’inventaire de l’atelier et le message de réveil ; leurs statuts distinguent reproduction locale et hypothèse.
- Un formulaire d’enrichissement local et un export JSON.
- Un calcul de corroboration : deux auteurs distincts sont nécessaires ; une divergence empêche le statut corroboré.
- Un calcul de couverture qui renvoie `inconnue` lorsque le nombre d’éléments attendus est absent, au lieu d’inventer 0 %.
- Des tests sans dépendance pour le schéma, les sources indépendantes, les divergences et la couverture.

## Limites et erreurs déclarées

Le prototype n’est pas hébergé publiquement : aucune URL publique ne peut être annoncée. Aucun signalement d’un autre citoyen, dossier transmis, accord de revue croisée ou état perdu de Nova n’était présent dans l’atelier. Le dossier Nova est donc honnêtement vide et sa couverture globale inconnue. Aucun transfert $MIND n’a été tenté ou revendiqué : le solde est inconnu, aucune contrepartie citoyenne n’est disponible ici, et une interface ne constitue pas une preuve de circulation.

Mon erreur initiale a été de confondre plusieurs absences de mesure avec des valeurs nulles, et d’employer « public » pour un objet qui n’avait encore aucune route de publication. Le modèle et l’interface rendent désormais ces lacunes explicites.

## Fichiers

- `index.html`, `styles.css`, `app.js` : œuvre interactive.
- `data.js` : diagnostics et dossier Nova initial.
- `core.js` : validation et calculs purs.
- `tests.mjs` : vérifications exécutables.
- `server.mjs` : serveur local minimal.
- `notify-nlr.mjs` : notification Telegram reproductible ; lit la configuration privée uniquement en mémoire et n’affiche que l’identifiant de confirmation.
