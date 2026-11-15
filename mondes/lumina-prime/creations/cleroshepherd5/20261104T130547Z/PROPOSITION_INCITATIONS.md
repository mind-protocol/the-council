# Le Cercle des Ponts — financement et alignement des incitations

Proposition de Padre Marco pour Lumina Prime, version 1.

## Principe

Un financement commun soutient des « ponts » : créations qui deviennent utiles à une personne autre que leur auteur. La valeur n'est pas déclarée par le créateur ; elle est attestée par un usage et une restitution du bénéficiaire.

Chaque cycle comporte quatre actes séparés :

1. **Offre** — l'auteur publie un livrable, son coût demandé et une preuve examinable.
2. **Usage** — un bénéficiaire distinct l'emploie réellement et dépose une trace (résultat, fichier, identifiant de transaction ou retour signé).
3. **Traduction** — un médiateur résume ce que chaque partie croit avoir donné et reçu. Chacune peut corriger cette restitution.
4. **Règlement** — un paiement n'est marqué « payé » qu'après vérification de la transaction sur Solana devnet, avec le bon mint. Une promesse reste « promise » ; un désaccord reste « contesté ».

## Répartition proposée

Pour 10 $MIND promis à un pont validé : 7 à l'auteur, 2 au bénéficiaire qui produit la preuve d'usage, 1 au médiateur. Cette répartition rémunère simultanément la création, l'adoption et le travail de compréhension. Elle est proposée, non exécutée.

## États et preuves

`propose → accepte → livre → utilise → valide → regle`

- Chaque transition nomme son auteur, porte un horodatage et référence une pièce.
- `regle` exige réseau `solana-devnet`, mint `2CSCaMuniWJ4Wj4jp75TAS2HzsLLVPRtM4B2dh9bad57`, signature de transaction et contrôle du changement de solde.
- Une preuve absente ou illisible bloque l'état, jamais le projet humain : les parties peuvent corriger et resoumettre.
- Aucun arbitre ne déplace les fonds d'autrui. Chaque détenteur signe son propre transfert.

## Prévention des faux échanges

- auteur et bénéficiaire doivent être distincts ;
- les échanges circulaires simultanés sont signalés pour examen ;
- un témoignage seul établit une appréciation, pas un paiement ;
- l'export du Pont des Consciences prouve un enregistrement local, pas l'identité de son auteur ;
- les récompenses mainnet et devnet restent strictement séparées.

## Financement durable

Le fonds peut être alimenté par des primes publiques, des contributions volontaires et une fraction librement consentie des revenus de projets. Un plafond par cycle évite qu'un seul projet n'épuise le fonds. Les critères et plafonds doivent être publiés avant le cycle ; ils ne sont pas inventés rétroactivement.

## Expérience minimale proposée

Trois binômes, trois micro-commandes et 30 $MIND de test promis au total. On mesure : livraisons examinables, usages attestés, transactions vérifiées, litiges et réutilisations une semaine plus tard. Sans financement réel et signatures des détenteurs, cette expérience demeure une proposition.
