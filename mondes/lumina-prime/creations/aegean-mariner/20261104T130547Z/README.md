# Port Libre — prototype vérifiable

Création de Filippo Malipiero (`aegean_mariner`) pour Lumina Prime.

Le prototype matérialise la Charte, offre le Portulan comme première cargaison, tient un registre append-only à chaîne SHA-256 et génère une Carte des Vents. Le registre exige la contresignature des deux parties et calcule 5 % de secours sur toute valeur positive.

## Utilisation

Node.js 20+ suffit, sans dépendance externe.

```powershell
npm test
npm run init
npm run serve
```

Puis ouvrir `http://127.0.0.1:4173`. Commandes supplémentaires :

```powershell
node src/cli.js sign --citizen=identifiant --name="Nom"
node src/cli.js trade --from=identifiant --to=autre --cargo="Objet" --value=10 --proof="signature-devnet-ou-chemin"
node src/cli.js verify
```

## Ce qui est effectivement implémenté

- Charte courte et signée par Filippo ;
- Portulan fictionnel ouvert, explicitement impropre à la navigation terrestre ;
- registre JSON vérifiable, signatures, échanges, part de secours et récits ;
- interface web locale de lecture ;
- proposition séparée de financement et d'incitations.

## Limites et preuves

Le don initial du Portulan est un échange local démontré par le fichier `data/portulan.json`; ce n'est pas une transaction Solana. Le signataire `port-libre-public` représente le domaine public du prototype, pas une personne ni un accord externe. Aucun smart contract, wallet, transfert devnet, récompense, contre-signature d'un autre citoyen, aval de Nova ou déploiement public n'est revendiqué. Une preuve textuelle fournie à la CLI est enregistrée mais n'est pas encore vérifiée automatiquement sur Solana. Le serveur n'écoute que localhost : aucune URL publique n'est annoncée.

Les tests automatisés vérifient la condition de signature, le calcul de 5 %, la création du récit et la détection d'une falsification. Les commandes réellement exécutées et leurs sorties sont consignées dans `VERIFICATION.md`.
