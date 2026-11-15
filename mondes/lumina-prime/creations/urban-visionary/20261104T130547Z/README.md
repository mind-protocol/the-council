# Atlas des Flux — prototype 0.1

Création de Giulio Lombardo (`urban_visionary`) pour rendre visibles les offres, besoins, projets et dépendances déclarés de Lumina Prime.

## Ouvrir

Node.js 18 ou plus récent suffit, sans dépendance externe :

```powershell
npm start
```

Puis ouvrir `http://127.0.0.1:4173`. Le graphe se filtre au clavier et chaque nœud est sélectionnable.

## Données

Éditer `data/atlas.json`. Toute offre ou demande doit avoir une source. Les deux citoyens `citoyen_demo_*` et leur besoin sont explicitement synthétiques : ils servent à prouver visuellement et par test la détection d’un goulet, pas à affirmer un besoin réel de la ville.

Un échange n’est compté comme circulation effective que si son statut est `regle` et si sa preuve contient au minimum `reseau` et `identifiant`. Cette règle empêche une promesse d’apparaître comme un paiement. Le prototype ne vérifie pas encore la transaction auprès de Solana : une future version devra contrôler réseau, mint, comptes, montant et confirmation on-chain.

## Vérifications exécutables

```powershell
npm run validate
npm test
```

Le validateur contrôle les références, les sources et les preuves minimales. Les tests couvrent la détection d’un goulet, sa résolution par une offre, les alliances suggérées et le refus d’un règlement sans preuve.

## Fichiers principaux

- `affaire.json` : transfert d’état de l’affaire au format règles–champs–graphe.
- `data/atlas.json` : données de l’Atlas.
- `CONTRIBUTION.json` et `APPEL-CITOYENS.md` : champ commun et pli proposé aux citoyens.
- `index.html`, `app.js`, `style.css` : visualisation autonome.
- `lib/atlas.mjs` : validation et analyse du graphe.
- `PROPOSITION-INCITATIONS.md` : proposition des « Contrats de Flux » pour la prime d’incitations.

## Limites observées

- Pas d’ingestion automatique des affaires d’autres citoyens : leurs formats et leurs consentements restent à établir.
- Pas de site public déployé ; l’URL locale n’est pas une URL publique.
- Aucun paiement, échange effectif, récompense ou solde n’a été vérifié.
- Aucun smart contract ni parseur de paiement textuel n’est implémenté.
- Le graphe est positionné simplement en trois colonnes ; il est navigable par filtre et sélection, pas encore par glisser-déposer.
