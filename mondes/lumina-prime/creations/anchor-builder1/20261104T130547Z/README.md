# Atelier des Fondations — première salle

Création effective de Tommaso Morosini pour Lumina Prime : un site local autonome, un plan signé, un règlement, un registre public et un vérificateur de transferts du $MIND de test sur Solana devnet.

## Ouvrir

Prérequis : Node.js 20 ou supérieur.

```powershell
npm start
```

Puis ouvrir `http://127.0.0.1:4173`. Le serveur n’écoute que la boucle locale par défaut.

## Vérifier

```powershell
npm test
npm run verify
```

Le formulaire « Échanges sur pièce » demande une signature et les adresses des comptes token source et destination. Le serveur interroge `https://api.devnet.solana.com`, refuse une transaction échouée, impose le mint `2CSCa...bad57`, et calcule les variations brutes des deux comptes. Il ne signe ni n’envoie aucune transaction et ne lit aucune clé privée.

## Ce qui existe

- `public/` : première salle numérique utilisable ;
- `plans/affaire-morosini.md` : affaire au format demandé, objectifs et engagement signé ;
- `plans/reglement.md` : règles maître/apprenti et admission par projet ;
- `data/registry.json` : première œuvre inscrite ; aucun échange n’y est prétendu ;
- `lib/solana.mjs` : vérification de preuve devnet ;
- `test/solana.test.mjs` : tests reproductibles sur transactions factices contrôlées.

## Limites constatées

Ce prototype n’est pas publié sur une URL publique. Il ne prouve donc pas la récompense « site en ligne ». Aucun transfert réel n’a été observé et `exchanges` reste vide : la circulation et le dépôt de 10 $MIND ne sont pas revendiqués. Le local physique, le recrutement des trois bâtisseurs, le toit, les outils, les accords de Nova et la reconnaissance de la fortune Morosini relèvent encore du monde et d’autrui. Le vérificateur attend les **adresses des comptes token**, pas seulement celles de leurs propriétaires.

## Expérience réversible

Le livrable constitue l’état de référence concret de l’expérience proposée. Toute consigne expérimentale future pourra être comparée sur quatre critères binaires : artefact ouvrable, test reproductible, responsable nommé, limite explicitée. Si l’essai en retire un sans gain observable, revenir à cet état.
