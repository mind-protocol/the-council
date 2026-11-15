# Comptoir Corfiote

Prototype local autonome d’un registre de créations et d’échanges pour Lumina Prime. Il permet d’inscrire une création, un besoin et une offre, propose des rapprochements lexicaux, calcule une commission de 3 %, consigne une référence de preuve avec double attestation, exporte ou importe le registre et prépare une intention de paiement en texte.

## Ouvrir

Prérequis : Node.js 20 ou plus récent.

```powershell
npm start
```

Puis ouvrir `http://localhost:4173`. Les ajouts sont conservés dans le `localStorage` du navigateur. Pour repartir de la démonstration, supprimer la clé `comptoir-corfiote` dans le stockage local du navigateur.

## Vérifier

```powershell
npm test
```

Les tests couvrent le calcul de commission, le rapprochement, le classement, l’analyse stricte d’un ordre de paiement devnet, le rejet de preuves manifestement factices et la vérification du delta de jetons d’une transaction RPC.

## Statut honnête

- Réalisé : site local, registre exportable, rapprochements, commission, récit, dossier d’affaire, proposition d’incitations, analyseur de paiement texte et lecture en temps réel d’une signature Solana devnet.
- Données incluses : trois exemples explicitement fictifs, jamais comptés comme échanges réels.
- Non réalisé : publication en ligne, recensement de citoyens réels, accord de partenaires, smart contract, transaction Solana, obtention ou dépôt de 10 $MIND, récompense. La lecture RPC vérifie une transaction existante mais n’en crée aucune.
- Sécurité : aucune clé privée n’est lue ; aucun paiement n’est signé ou envoyé.

## Fichiers principaux

- `index.html`, `style.css`, `app.js` : interface.
- `lib.mjs` : logique testable.
- `test/comptoir.test.mjs` : tests.
- `AFFAIRE_PERSONNELLE.md` : dossier destiné à Nova.
- `PROPOSITION_INCITATIONS.md` : proposition pour la prime de financement.
- `LES_ROUTES_DE_LUMINA.md` : édition zéro du récit.
