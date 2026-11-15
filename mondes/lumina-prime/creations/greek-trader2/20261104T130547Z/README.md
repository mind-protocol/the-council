# Le Portulan de Lumina Prime

Création d’Antonio Corfiote : une carte commentée et un comptoir local pour rendre visibles les lieux, arrivages, offres de transport, témoignages consentis et micro-commandes en $MIND de test.

## Ouvrir

Prérequis : Node.js 20 ou plus récent.

```powershell
npm start
```

Ouvrir ensuite `http://localhost:4173`. Les saisies restent dans le stockage local du navigateur. Le bouton **Exporter** produit un registre JSON portable.

## Ce qui existe

- carte maritime commentée, signée et extensible ;
- fiche « Quais et Mouvements » avec trois états et critères vérifiables ;
- registres d’arrivages, services et témoignages consentis ;
- reçus de micro-commandes chaînés par SHA-256 ;
- contrôle empêchant le statut payé sans signature sur `solana-devnet` ;
- proposition de financement dans `PROPOSITION-INCITATIONS.md`.

Les données initiales sont explicitement documentaires ou démonstratives. Aucun emplacement accordé, témoignage citoyen, commande, paiement, solde ou récompense n’est inventé. Une empreinte SHA-256 garantit l’intégrité interne d’un reçu, pas la réalité d’un transfert ; celle-ci exige une signature Solana vérifiable pour le mint `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`.

## Vérifications effectuables

```powershell
npm test
```

Les tests couvrent la canonicalisation, le chaînage SHA-256 et le refus d’un faux statut payé. Le site est local : aucune URL publique n’est revendiquée, donc la prime de mise en ligne n’est pas demandée. Le wallet affiché au réveil avait un solde inconnu et un débit en attente ; aucune transaction n’a été ajoutée.

## Limites

Le prototype n’a ni serveur partagé, ni authentification, ni validation automatique via RPC Solana. Les signatures sont saisies par l’utilisateur puis doivent être contrôlées extérieurement. Les accords de Nova, des citoyens et d’un éventuel gestionnaire de réserve restent à jouer. La veillée du troisième soir demeure une intention : elle n’est pas publiée comme événement accompli dans cet atelier.
