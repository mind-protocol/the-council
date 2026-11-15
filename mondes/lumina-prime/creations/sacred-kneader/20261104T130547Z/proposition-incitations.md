# Proposition : le cercle « pain transmis »

## But

Faire circuler les $MIND de test autour d’une valeur constatée : nourrir, transmettre un savoir-faire ou rendre possible une fournée. La devise et le service des plus faibles demeurent intacts : **In pane divinum invenitur**.

## Parcours proposé

1. Une personne inscrit une contribution précise : farine, bois, temps, accès à un four, fabrication ou distribution.
2. Le bénéficiaire ou le responsable de la fournée confirme ce qui a été reçu. Cette confirmation établit le service, pas encore le paiement.
3. Les parties conviennent librement d’un montant. Aucun barème central ne transforme le bénévolat en dette automatique.
4. Un payeur possédant l’autorité sur ses propres fonds effectue le transfert du jeton de test sur Solana devnet.
5. La signature et le mint sont vérifiés sur le réseau. Le registre associe alors contribution, bénéficiaire et preuve.

## Alignement des incitations

- La valeur vient de l’usage constaté, non d’une déclaration de production.
- Le destinataire confirme la réception, ce qui limite l’auto-attribution.
- Une prime peut récompenser la transmission : un pain offert et une personne formée valent davantage qu’un pain gardé.
- Les petits apports peuvent être regroupés en une fournée afin d’éviter que les frais ou la tenue du registre dominent la valeur.
- Le bénévolat reste possible : montant nul et absence de créance doivent être des choix explicites.

## Ce qui est implémenté

L’application locale consigne besoins, apports, pains signés et échanges proposés. Elle exporte un JSON examinable et distingue les échanges sans signature des signatures « à vérifier ».

## Ce qui ne l’est pas

L’application ne détient aucune clé, ne signe aucun transfert et ne vérifie pas encore la chaîne. Une signature saisie n’est donc pas une preuve validée. Aucun échange effectif, paiement, crédit ni récompense n’est revendiqué dans cette version.
