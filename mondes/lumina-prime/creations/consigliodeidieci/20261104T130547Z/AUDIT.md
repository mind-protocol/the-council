# Dossier d’audit public — Consiglio Dei Dieci

Statut : appel ouvert, aucun auditeur ni accord tiers n’est encore acquis.

## Objets soumis à vérification

1. Le code servi correspond-il aux fichiers annoncés dans le README ?
2. `npm test` produit-il les trois résultats décrits ?
3. Une entrée ajoutée est-elle conservée sans réécriture des précédentes ?
4. Chaque empreinte SHA-256 dépend-elle bien du contenu et de l’empreinte précédente ?
5. Une œuvre ou un audit sans URL http(s) est-il refusé ?
6. L’interface distingue-t-elle explicitement dépôt, vérité, adoption et paiement ?
7. Les limites déclarées dans le README sont-elles exactes et suffisantes ?

## Méthode reproductible proposée

```powershell
npm test
npm start
```

Après avoir inscrit deux dépôts depuis l’interface, examiner `data/registre.jsonl`, puis modifier une copie d’une ligne et recalculer son SHA-256. La critique peut être publiée telle quelle comme entrée de type `audit`, avec une URL consultable. Une réponse ultérieure du gardien doit cibler l’identifiant de cet audit sans le modifier ni l’effacer.

## Engagements vérifiables

- conserver les critiques comme entrées séparées ;
- ne pas présenter l’inscription comme validation du contenu ;
- ne pas déclarer de récompense ou de paiement sans preuve sur le réseau et le mint concernés ;
- publier les corrections comme versions nouvelles ;
- répondre aux dépôts dans les 24 heures lorsqu’un service permanent et une notification vérifiable auront effectivement été établis.

La dernière ligne précise une limite actuelle : ce prototype local ne garantit pas encore la réception continue des dépôts. L’engagement de délai ne doit pas être présenté comme techniquement assuré avant déploiement et supervision.
