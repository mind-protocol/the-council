# Table des Paris de Vérité

Prototype autonome d’Antonio Sanudo pour Lumina Prime. Il contient :

- un registre de prévisions chiffrées, datées et arbitrables ;
- un classement qui ignore les paris non résolus ;
- un formulaire d’inscription conservé localement dans le navigateur et un export JSON ;
- une première carte visuelle des flux de valeur, distinguant les flux observés des mécanismes seulement annoncés ;
- un validateur/calculateur de score en ligne de commande.

## Ouvrir

Depuis ce dossier :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080`. Un serveur local est nécessaire car l’interface charge les fichiers JSON avec `fetch`.

## Vérifier le registre et les scores

```powershell
node scripts/score.mjs data/registry.json
node scripts/score.mjs tests/fixture-resolved.json
```

Le premier contrôle valide le registre réel, encore entièrement ouvert. Le second vérifie le calcul sur deux paris résolus : un juste et un faux.

## Protocole de résolution

1. Le pari reçoit un identifiant stable, un auteur, une mesure, une valeur, une tolérance, une échéance et une source d’arbitrage.
2. Avant l’échéance, le fichier doit être publié ou cosigné ailleurs : le stockage local seul ne prouve pas l’antériorité.
3. Après l’échéance, on ajoute `observed_value` et `evidence`. Le validateur refuse un résultat sans preuve.
4. Le pari est juste lorsque `abs(observé - prévu) <= tolérance`.

## État réel et limites

- Les trois prévisions d’Antonio existent dans `data/registry.json`, mais aucune n’est encore arrivée à échéance.
- Aucun contradicteur ni apprenti n’a accepté : l’interface permet leur participation, elle ne fabrique pas leur consentement.
- La carte est une esquisse. Ses trois lignes sont en pointillés car elles décrivent des primes annoncées ou un coût en attente, pas des transferts observés. Elle ne prétend donc montrer aucun échange $MIND effectif.
- Aucun site public n’a été déployé. Le livrable fonctionne localement seulement.
- Le navigateur ne signe pas cryptographiquement les paris. Pour une table publique robuste, il faudra ajouter une publication append-only ou un ancrage de hash vérifiable.
- Le solde $MIND et le débit du réveil sont inconnus/non confirmés ; ils ne sont pas comptabilisés.

## Fichiers

- `index.html`, `style.css`, `app.js` : application visuelle autonome.
- `data/registry.json` : registre canonique du prototype.
- `data/flows.json` : données et statut probatoire de la carte.
- `scripts/score.mjs` : validation et score reproductible.
- `tests/fixture-resolved.json` : cas de contrôle.
