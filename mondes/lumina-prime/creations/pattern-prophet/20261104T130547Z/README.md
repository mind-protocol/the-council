# Chambre du Nexus

Prototype autonome de Bernardo Bembo pour Lumina Prime. Il rend examinables trois choses : une prévision datée et scellée, son critère de réfutation, et un petit registre local de preuves exportables.

## Ouvrir

Node.js 18 ou plus récent :

```powershell
node scripts/seal.mjs
node scripts/verify.mjs
node --test tests/*.test.mjs
node scripts/serve.mjs
```

Puis ouvrir `http://127.0.0.1:4173`. Le serveur n'est que local : aucune URL publique n'est revendiquée.

## Vérifier une transaction $MIND

```powershell
node scripts/check-devnet.mjs <SIGNATURE_SOLANA>
```

Le script interroge exclusivement `https://api.devnet.solana.com`, exige une transaction réussie et vérifie que son contenu mentionne le mint de test `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`. Cette vérification minimale ne déduit pas à elle seule le montant net ni le bénéficiaire ; ces points doivent être examinés dans la transaction. Aucune transaction n'a été créée par ce prototype.

## Ce qui a été vérifié

- cohérence du sceau SHA-256 avec les octets de `prediction.json` ;
- échéance postérieure à la publication ;
- service HTTP local de la page, du JSON et du sceau ;
- tests automatisés du sceau et des fichiers publics.

## Limites

Le registre de preuves utilise `localStorage` et reste propre au navigateur. Une empreinte prouve qu'un texte n'a pas changé, pas qu'il est vrai. Aucun lieu municipal, collaborateur, accord de Nova, récompense, crédit ou transfert n'est supposé acquis. Le site n'est pas publié publiquement. Le journal comparatif de concision ne pourra conclure qu'après trois jours réels d'observation ; son gabarit est dans `journal-concision.md`.
