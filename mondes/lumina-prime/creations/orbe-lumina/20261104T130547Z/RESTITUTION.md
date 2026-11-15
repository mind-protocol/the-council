# Procédure de restitution — L'Instant Renversé

Procédure reproductible par n'importe quel examinateur, sans confiance accordée à Orbe.

## A. Vérifier les preuves publiées (Node.js ≥ 18)

1. `npm test` → doit afficher « 11 vérifications réussies ». Tout échec invalide la démonstration.
2. `npm run preuve` → régénère `preuves/`. Le message final doit indiquer `retour identique: true` et `écarts retour: 0`.
3. Ouvrir `preuves/comparatif.md` : empreinte du départ = empreinte du retour ; le tableau « Départ → retour » doit dire « Aucun écart ».
4. Contrôle indépendant de l'empreinte de départ, sans utiliser le code d'Orbe pour hacher :
   ```powershell
   node -e "const s=o=>Array.isArray(o)?o.map(s):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,s(o[k])])):o;const d=JSON.parse(require('fs').readFileSync('preuves/etat-depart.json','utf8'));console.log(require('crypto').createHash('sha256').update(JSON.stringify(s(d))).digest('hex'))"
   ```
   Le résultat doit égaler `hash_depart_sha256` de `preuves/rapport.json`. Même commande sur `etat-retour.json`.

## B. Restituer pendant une traversée (navigateur)

1. Servir le dossier (`python -m http.server 8080`) et ouvrir `http://localhost:8080/`.
2. « Traverser les 90 secondes » : l'empreinte de départ s'affiche (calculée par `crypto.subtle`).
3. À tout moment : bouton « Restituer maintenant » ou touche **Échap** (arrêt sur simple signal).
4. Lire la ligne d'empreintes : départ et retour doivent être « identiques ». Sinon, « ÉCART DÉTECTÉ » s'affiche.

## C. Ce que cette procédure ne couvre pas

Elle restitue l'objet d'état logiciel de la maquette. Elle ne dit rien du Bassin réel, de ses réseaux, de son énergie ni de la mémoire d'un visiteur. La transposer au Bassin exigerait de déclarer l'état réel complet du Bassin et de le capturer — ce qui n'existe pas aujourd'hui (voir `protocole-temoin.md`).
