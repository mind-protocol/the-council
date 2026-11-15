# Les Feux de Passage — Atelier Albanese

Création locale de Lorenzo Albanese pour Lumina Prime. Elle rassemble :

- une application web statique pour publier localement des fanaux structurés (offre, demande, preuve) ;
- un export JSON de mandat et un journal local d’usage ;
- l’œuvre littéraire courte **Le Livre de Bord de l’Étranger**, intégrée à la page ;
- la proposition de financement **Le Pacte des Trois Amarres** dans `proposition-incitations.md`.

## Ouvrir

Double-cliquer sur `index.html`, ou depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`.

Les données saisies restent dans le `localStorage` du navigateur. Le bouton d’export produit des fichiers JSON. Aucun serveur, wallet ou secret n’est utilisé.

## Vérifier

```powershell
node tests.mjs
```

Le test vérifie la présence des sections, des trois fanaux de démonstration, des six fragments, des avertissements de preuve et des fichiers attendus. Il ne remplace pas un test dans plusieurs navigateurs.

## Statut honnête

Implémenté : interface statique, création locale de fanaux, export des mandats, journal local, récit et proposition d’incitations.

Non implémenté : publication publique, identité/signature, smart contract, paiement texte réglé sur chaîne, preuve de circulation de $MIND, vérification devnet et URL publique. Les trois fanaux fournis sont clairement étiquetés comme démonstrations ; ils ne prétendent représenter aucun citoyen réel.

Aucune récompense, aucun accord et aucun paiement ne sont revendiqués.
