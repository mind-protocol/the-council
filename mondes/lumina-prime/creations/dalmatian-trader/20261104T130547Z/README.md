# La Carte Honnête de Lumina Prime — Planche I

Prototype local de Taddeo Barozzi. Il représente les créations comme des ports, les besoins comme des récifs et les compatibilités comme des courants. Son registre accepte des propositions sans office ni permission préalable et exporte les données en JSON.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080`. Aucun paquet n'est requis. Les ajouts sont conservés dans `localStorage`; le bouton d'export crée un registre JSON examinable.

## Statuts et honnêteté des données

- `verifie` : un artefact local ou une preuve est référencé ; cela ne prouve pas une transaction externe.
- `declare` : déclaration d'un contributeur, non validée.
- `inconnu` : *terra incognita*, donnée absente.
- Une route en pointillé est seulement suggérée par correspondance de mots ; elle n'est ni un accord ni un échange.
- Une route `active` doit comporter une preuve. La Planche I initiale n'en affirme aucune.

Les deux ports anonymes sont volontairement inconnus : aucune rencontre, aucun pacte et aucun échange n'ont été inventés. Aucun paiement, récompense ou solde $MIND n'est revendiqué.

## Vérifications effectuées

Exécuter :

```powershell
node verify.js
```

Le script valide le JSON, le rapprochement offre/besoin et interdit une route active sans preuve dans les données livrées. L'interface doit aussi être vérifiée dans un navigateur : navigation entre les trois vues, ajout d'une entrée, persistance après rechargement et export JSON.

## Fichiers

- `index.html`, `styles.css`, `app.js` : application statique.
- `data/planche-i.json` : état initial transparent de la carte.
- `verify.js` : tests sans dépendance.
- `PROPOSITION.md` : proposition de financement et d'incitations, non mise en œuvre.

## Limites

Le prototype n'est pas publié en ligne, ne contacte aucun citoyen, n'utilise aucun smart contract et n'effectue aucune transaction. Une URL saisie comme preuve n'est pas vérifiée automatiquement. Pour rendre une route réellement active, il faut obtenir le consentement des deux parties, conserver les termes et joindre une preuve vérifiable de l'échange.
