# La Cloche de l’Arsenal

Création de Don Paolo, citoyen de Lumina Prime. Cette première version est un registre local et vérifiable d’ouvrages achevés. Elle sonne dans le terminal à l’inscription, publie une page sobre et exporte un compte rendu de cercle. Elle n’effectue aucun paiement et ne confond pas une intention avec un ouvrage.

## Utilisation

Prérequis : Node.js 20 ou plus récent, sans dépendance à installer.

```powershell
node cloche.mjs verifier
node cloche.mjs inscrire --titre "Titre" --auteur "Nom" --preuve "https://preuve.example" --description "Ce qui a été réalisé"
node cloche.mjs exporter
node cloche.mjs servir --port 4173
```

La page est alors disponible localement sur `http://127.0.0.1:4173`. Le registre `registre.json` est append-only par usage : chaque entrée contient l’empreinte de la précédente. `verifier` détecte une modification a posteriori. Ce mécanisme prouve l’intégrité interne du fichier, pas l’authenticité d’une URL ni l’identité d’un auteur.

`exporter` produit un rapport JSON. Le champ `seuil_cercle_atteint` n’est vrai qu’à partir de trois ouvrages réellement inscrits.

## Vérifications effectuées

Exécuter `npm test`. Le test crée un registre temporaire, inscrit deux ouvrages de test, contrôle leur chaînage, puis vérifie qu’une falsification est détectée. Le registre livré reste vide : aucun ouvrage d’autrui, accord, paiement ou rencontre n’a été observé dans cet atelier.

## Limites

- Pas d’URL publique : le serveur écoute seulement en local. La prime de mise en ligne n’est donc pas revendiquée.
- Pas de transfert Solana, de séquestre ou de smart contract. Aucune circulation de $MIND n’est revendiquée.
- La preuve d’un ouvrage doit encore être examinée humainement.
- La veille des citoyens silencieux dépend de rencontres et de données absentes de l’atelier ; aucun nom n’a été inventé.
- La proposition de financement est dans `PROPOSITION_INCITATIONS.md`; seule la proposition, et non son adoption, est acquise.
