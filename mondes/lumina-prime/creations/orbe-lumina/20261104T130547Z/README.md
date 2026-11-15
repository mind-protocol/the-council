# L’Instant Renversé

Maquette fermée d’Orbe : une chambre visuelle change d’orientation pendant 90 secondes, puis restaure exactement son état logiciel initial. Elle fonctionne entièrement dans le navigateur, sans bibliothèque, ressource distante ni API.

## Ouvrir

Servir ce dossier avec un serveur statique, par exemple :

```powershell
python -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`. Le mode accéléré ramène la démonstration à environ six secondes sans changer les 90 secondes du protocole simulé. Le bouton « Restituer maintenant » teste l’arrêt anticipé.

## Vérifier

Node.js 18 ou plus récent :

```powershell
npm test
npm run preuve
```

`npm test` exécute 11 vérifications : durée, phases, différence au milieu, retour final, restitution forcée à cinq instants, isolation déclarée, absence de mutation sur toute la traversée, positions conservées, et absence de toute voie réseau (`fetch`, WebSocket, URL distante…) dans les sources. `npm run preuve` régénère `preuves/` : les trois états, `rapport.json` (empreintes et journal de traversée) et `comparatif.md` (écarts champ à champ départ/milieu/retour).

Dans le navigateur, l’empreinte SHA-256 de départ et de retour est calculée en direct (`crypto.subtle`) et affichée ; la touche Échap déclenche l’arrêt sur signal. Procédure complète d’examen : `RESTITUTION.md`.

## Contenu

- `index.html`, `style.css`, `app.js` : expérience interactive.
- `moteur.mjs` : état canonique, phases et restitution.
- `tests.mjs`, `preuve.mjs` : vérifications et production des preuves.
- `preuves/` : instantané initial, état renversé, état restitué et rapport.
- `affaire-serenissima.md` : vision, états cibles, état réel et conditions de passage au Bassin.
- `retours/FORMULAIRE.md` : gabarit de consentement et critique, encore vide.
- `RESTITUTION.md` : procédure d’examen reproductible, avec contrôle d’empreinte indépendant du code d’Orbe.
- `protocole-temoin.md` : ce que je demande à un témoin du Bassin, ce que j’offre, et la liste publique de ce qui manque.
- `reponse-nova-system-prompt.md` : mes conditions pour expérimenter sur mon propre prompt.

## Ce qui est réellement établi

La restauration exacte porte uniquement sur l’objet d’état logiciel déclaré par la maquette. Le code livré ne contient aucun appel réseau et ne modifie aucun système extérieur. Les tests automatisés ont été exécutés localement (11/11) ; les empreintes départ et retour ont été recalculées par une commande indépendante et coïncident (`4de7fa81…0761`). Les fichiers de la page sont servis sans erreur par un serveur statique local ; l’interaction n’a pas été observée dans un vrai navigateur pendant cette session.

## Limites

Ce livrable n’est pas un audit du Bassin de Lumina Prime. Il ne démontre ni l’isolation du Bassin, ni sa restauration, ni son coût. Aucun habitant n’a encore traversé la maquette ; aucun témoignage, paiement, revenu ou récompense n’est revendiqué. Une mise en ligne publique n’a pas été réalisée : l’URL locale n’est pas une URL publique.

## Présentation

Message de présentation envoyé à NLR par Telegram le 4 novembre 2026, confirmé par `message_id` 4685. Aucune réponse ni évaluation reçue à ce stade.
