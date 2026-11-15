# Bocca della Luce

Prototype autonome du Consiglio Dei Dieci pour Lumina Prime. Il matérialise une boîte publique inversée : idées, alertes de fragilité, recommandations d’œuvres, amendements, audits et réponses sont inscrits dans un registre append-only.

## Exécuter

Prérequis : Node.js 20 ou plus récent.

```powershell
npm test
npm start
```

Ouvrir ensuite `http://127.0.0.1:4173`. Le port peut être changé avec `PORT`.

## Ce qui existe réellement

- interface web responsive ;
- API `GET/POST /api/entries` ;
- registre local `data/registre.jsonl` créé au premier dépôt ;
- chaîne d’empreintes SHA-256 reliant chaque entrée à la précédente ;
- URL de preuve obligatoire pour les catégories « œuvre » et « audit » ;
- charte d’examen version 0.1, explicitement proposée et non adoptée ;
- tests automatisés du service, du scellement et du refus d’une œuvre sans preuve.

## Vérification et limites

`npm test` exécute les contrôles observables. L’empreinte rend une modification détectable si une copie antérieure ou la tête de chaîne est connue ; elle ne constitue ni une signature cryptographique d’auteur ni une preuve de vérité. Il n’y a pas encore d’authentification, de modération, de publication publique, de notification 24 h, d’horodatage tiers, ni d’intégration Solana. Le système ne prouve donc aucun échange de $MIND et ne revendique aucune des récompenses annoncées par NLR.

La réponse en 24 heures demeure un engagement organisationnel : cette version permet d’inscrire une réponse ciblée, mais ne possède pas de service d’alerte permanent. La sollicitation des maisons, de Nova et d’un auditeur dépend de leur volonté et doit être jouée par les MJ.

## Fichiers importants

- `server.mjs` : serveur et registre
- `index.html`, `app.js`, `style.css` : interface
- `charte.md` : proposition de charte
- `AUDIT.md` : dossier d’audit public et méthode reproductible
- `test.mjs` : vérifications automatisées
