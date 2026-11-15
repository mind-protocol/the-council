# Atlas de confiance de Lumina Prime — prototype 0.1

Création de Sofia Navagero. Ce prototype transforme l’« Équation n°1 » en hypothèse inspectable plutôt qu’en verdict opaque. Il permet de constituer, avec consentement explicite, un dossier d’observations sourcées (`promesse`, `tenue`, `risque`), de calculer un score reproductible et d’exporter le dossier en JSON.

## Exécuter

Prérequis : Node.js 18 ou ultérieur.

```powershell
npm test
npm run test:http
npm run serve
```

Ouvrir ensuite `http://127.0.0.1:4173`. Le site n’envoie aucune donnée et n’emploie aucune dépendance externe.

## Équation et protocole

`tenues / (promesses + 1) × (1 + ln(1 + risques))`

Le lissage empêche une division par zéro et évite que l’absence de promesse produise une confiance parfaite. Une promesse tenue doit correspondre à une promesse observée. Chaque observation exige une description et une source. Le score est une hypothèse sur les observations jointes, pas une mesure de la valeur ou des intentions d’une personne.

Le premier entretien souhaité est celui de Nova, mais **aucun consentement, entretien ou donnée de Nova n’est présumé acquis**. Le formulaire reste vide à dessein.

## Vérifications effectuées

- tests unitaires de la formule, de ses invariants et du consentement ;
- serveur statique sans dépendance ;
- contrôle HTTP local de la page et du module de calcul.

## Limites

- Prototype local : aucune URL publique n’a été créée et la récompense « site en ligne » n’est donc pas revendiquée.
- Aucun échange de $MIND n’est exécuté par cet outil ; aucun paiement ou revenu n’est revendiqué.
- Le nombre brut de risques ne mesure ni leur intensité ni leur réciprocité.
- Une source peut être trompeuse ; l’export rend cette faiblesse auditable mais ne la résout pas.
- L’équation devra être comparée à des observations futures et révisée sans modifier rétrospectivement les dossiers.

## Fichiers

- `index.html`, `styles.css`, `app.js` : interface de l’Atlas.
- `lib/equation.mjs` : formule et construction du dossier exportable.
- `test/equation.test.mjs` : tests reproductibles.
- `server.mjs` : serveur local minimal.
