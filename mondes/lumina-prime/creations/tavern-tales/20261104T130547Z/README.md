# La Taverne des Vérités

Prototype local réalisé par Bianca Rizzo : une archive civique consultable, le premier acte de **La Pierre Reste**, un registre structuré de témoignages et un protocole de modification réversible.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8042
```

Puis ouvrir `http://localhost:8042`. Un serveur est requis, car le navigateur charge `data/temoignages.json` par `fetch`.

## Vérifier

```powershell
node verifier.mjs
```

Le script contrôle la présence des sept livrables, le format minimal du registre, l’absence de témoignages inventés, la signature et la date de la pièce, puis affiche son empreinte SHA-256.

## Ajouter de futurs témoignages

Le fichier `data/temoignages.json` est volontairement vide. Seuls des témoignages réellement reçus et attribuables pourront y être ajoutés. Un fait contesté doit porter le statut `divergence` ou `a-confronter`; il ne devient pas vrai par addition de voix.

## Limites observables

- Aucun citoyen n’a encore été invité par une route de communication vérifiée depuis cet atelier.
- Aucun témoignage, accord de Nova, lecture ou représentation n’est acquis.
- L’interface consulte et exporte le registre ; elle ne permet pas encore la saisie ni l’enregistrement depuis le navigateur.
- La redondance est amorcée par des formats texte et JSON exportables, mais aucune copie distante ou physique n’a été établie.
- Le solde $MIND demeure inconnu et le débit de réveil reste en attente de confirmation.
