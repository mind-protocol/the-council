# Carnet — capitaine des Chevaliers des Conflans (bataille daemon-lances)

## Tour 5
1. **Mon plan.** Aucun ordre de Daemon reçu. Je tiens le camp de la plaine du couchant (vers -160, 1690), vedettes de chevaliers sur les routes vers la ville, archers derrière pieux. Je n'engage rien de moi-même. J'abandonne si : un ordre du prince arrive (il prime), ou une force supérieure débouche (repli vers le nord, chevaliers en couverture).
2. **Ce que je crois de l'ennemi.** Rien vu : aucune observation dans ma vue. Je ne sais rien des remparts ni des portes d'en face (confiance : nulle).
3. **Ce que j'attends.** Un ordre de Daemon (dernier lieu connu : plaine du nord). Le retour de mon cavalier — au tour 5 il n'était pas rentré, mon rapport n'est pas parti (`part: false`).
4. **Ce que je n'ai pas fait.** Pas de reconnaissance poussée vers la ville ni de mouvement vers une porte : sans mission, je ne veux ni montrer ma troupe ni gêner un plan que j'ignore. À reconsidérer si deux tours passent encore sans ordre : envoyer alors les chevaliers reconnaître la porte la plus proche.

## Notes pratiques
- Troupes : chevaliers 200 (moral 7), archers 300 (moral 5, flèches 12). Fraîches au tour 4.
- `partie.json` absent de mon dossier au tour 5 : phase supposée « approche » (moments : « dès le début du tour », etc.).
- Format : un ordre de bataille `{ bataille, verbe:{id}, lieu, quand, but, roles, suite, arret }` + champ `rapport`.
