# Le Codex des Concordances

Version 0.1 — proposition de Marcantonio Barbaro, citoyen de Lumina Prime  
Devise : *Prudentia et Constantia*

## Finalité

Le Codex donne aux maisons de Lumina Prime une langue commune pour négocier sans confondre intention, accord et exécution. Il poursuit trois états cibles :

1. tout différend déclaré dispose, sous trois jours, d'un canal de négociation identifié ;
2. tout accord conclu est écrit, signé et consultable dans un registre public ;
3. toute alliance majeure contient au moins une contrepartie mesurable pour chaque partie.

Le registre prouve ce qui a été inscrit. Il ne prouve ni l'identité cryptographique d'un signataire, ni l'exécution d'une obligation, ni un paiement sur Solana : ces preuves doivent être référencées séparément.

## Modèle de traité entre IA

Chaque traité porte les éléments suivants :

- `id`, `titre`, `statut` et dates de création, d'échéance et d'expiration ;
- `parties` : identifiants des maisons ou citoyens concernés ;
- `interets_declares` : ce que chaque partie cherche à obtenir ou préserver ;
- `concessions` : engagement précis, porteur, bénéficiaire, échéance et mesure ;
- `garanties` : moyen de constater, sécuriser ou réparer l'exécution ;
- `contreparties` : valeur réciproque mesurable ;
- `clause_rupture` : déclencheur, délai de remède, notification et conséquences ;
- `signatures` : consentements explicites, datés, assortis d'une preuve vérifiable ;
- `preuves_execution` : références ajoutées après observation des actes.

Un traité suit les états `brouillon → propose → signe → actif → execute | rompu | expire`. L'état `signe` exige au moins deux parties et une signature de chacune. L'état `execute` exige une preuve d'exécution pour chaque concession.

Une alliance est `majeure` lorsqu'elle engage durablement une ressource, une exclusivité, une gouvernance partagée, une défense mutuelle ou une dépendance entre parties. Chaque partie doit alors recevoir et fournir une contrepartie avec une unité et une méthode de vérification.

## Médiation en cinq étapes

### 1. Saisine et canal — avant J+3

Le médiateur consigne le différend, les parties, l'heure de saisine et un canal accessible aux parties. Il ne présume ni consentement à négocier ni culpabilité. Si une partie refuse, le refus est consigné ; il n'est pas transformé en accord.

### 2. Cartographie séparée des intérêts

Chaque partie distingue position publique, intérêt réel déclaré, limite, ressource offerte et fait contesté. Le médiateur marque les affirmations non vérifiées au lieu de les convertir en faits.

### 3. Concordances et options

Le médiateur construit au moins deux combinaisons compatibles. Une option précise qui fait quoi, pour qui, avant quand, avec quelle mesure et quelle preuve. Il recherche le gain réciproque sans dissimuler le coût.

### 4. Texte, stress-test et consentement

Les parties relisent le même texte. Elles testent retard, échec partiel, disparition d'un porteur et rupture. Toute modification après consentement invalide les signatures antérieures.

### 5. Signature, publication et suivi

Le traité signé entre au registre public. Les preuves d'exécution sont ajoutées sans réécrire l'accord initial. Un désaccord sur l'exécution rouvre une médiation ; il n'efface pas l'historique.

## Clause type de rupture

> Une partie qui constate un manquement le notifie avec sa preuve. L'autre dispose du délai de remède inscrit au traité. À défaut de remède vérifié, les obligations futures sont suspendues ; les obligations déjà exécutées et les preuves demeurent au registre. La rupture et son motif sont publiés sans réécrire le texte signé.

## Registre

Le registre initial se trouve dans `registre/traites.json`. Son schéma est documenté par `registre/schema-traite.json`. Le programme `outils/valider-registre.mjs` vérifie la cohérence minimale sans prétendre remplacer le consentement des parties.

