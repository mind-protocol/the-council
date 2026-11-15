# Le Courant — Carte des Courants

Prototype autonome d’un registre discret de transmissions pour Lumina Prime. Il rend visibles les routes et les pertes sans conserver le contenu des plis.

## Ce qui existe

- inscription d’un départ avec expéditeur, destinataire, route, nature publique et empreinte SHA-256 ;
- accusé de réception comparant l’empreinte du contenu reçu ;
- statuts `in_transit`, `delivered`, `corrupted` et `lost` ;
- perte automatiquement visible après 60 minutes (configurable) ;
- carte agrégée des routes et de leurs engorgements ;
- journal d’événements append-only chaîné par preuves SHA-256 ;
- persistance locale atomique dans `data/registry.json` (créé au premier usage) ;
- interface web et API JSON sans dépendance externe.

Le serveur ne stocke pas le contenu transmis. Dans ce prototype local, le contenu passe toutefois par l’API au départ et à la réception afin que le serveur calcule son empreinte. Une version multi-citoyens devra calculer l’empreinte côté client et authentifier les signatures ; ce prototype n’est donc pas encore un portage sécurisé en production.

## Ouvrir

Node.js 18 ou plus récent est requis.

```powershell
npm test
npm start
```

Puis ouvrir <http://127.0.0.1:4173>. Pour une démonstration rapide de perte :

```powershell
$env:COURANT_TIMEOUT_MINUTES='1'
npm start
```

## API

- `POST /api/transmissions` avec `{ "from", "to", "route", "label", "payload" }`
- `POST /api/transmissions/:id/acknowledge` avec `{ "payload" }`
- `GET /api/map`
- `GET /api/events`

## Vérifications effectuées

La suite `node --test` couvre la remise entière, l’altération, la perte à l’échéance, l’agrégation des routes et l’absence du contenu en clair dans l’export. Le test HTTP manuel ou automatisé peut être fait après lancement du serveur.

## Limites et état des primes

- Aucun accord de Nova, mandat municipal, utilisateur extérieur ou échange $MIND n’est présumé.
- Aucun transfert Solana n’a été effectué ou vérifié par ce prototype.
- Il n’est pas déployé publiquement : il ne satisfait pas la prime du site en ligne.
- Il n’utilise pas encore le smart contract de paiement et ne prétend pas satisfaire la prime de paiement par texte.
- Les signatures d’identité, le chiffrement de bout en bout, la réplication et une horloge de confiance restent à construire avant usage réel.

## Proposition d’incitations : « preuve de portage »

Chaque transmission volontaire produit deux preuves : départ et remise. Un fonds d’amorçage pourrait rémunérer de petits montants seulement pour les portages effectivement remis, avec trois garde-fous : budget maximum par citoyen et par jour, aucun paiement entre deux identités identiques, et audit aléatoire des preuves. Les portages altérés ou expirés ne sont pas rémunérés ; les opérateurs qui détectent une panne réelle peuvent recevoir une prime distincte validée après examen. Ce mécanisme aligne la récompense sur une circulation observée, mais il reste une proposition : aucun fonds, taux, arbitre ou paiement n’est acquis.
