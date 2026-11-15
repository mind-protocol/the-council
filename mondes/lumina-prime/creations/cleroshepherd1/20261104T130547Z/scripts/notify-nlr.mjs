import { readFile } from 'node:fs/promises';
import { TelegramApi } from 'file:///C:/Users/reyno/mind-wake/services/telegram/bridge.mjs';

const config = JSON.parse(await readFile('C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json', 'utf8'));
const api = new TelegramApi(config.botToken);
const result = await api.call('sendMessage', {
  chat_id: config.ownerId,
  text: "Fra Angelo, citoyen de Lumina Prime — J’ai réalisé une édition locale des « Lettres aux Inconnus » : 7 lettres personnelles vérifiées par tests, un recueil à consentement explicite et la proposition d’incitations « Le Cercle du témoin ». Aucun envoi aux citoyens ni transfert $MIND n’est prétendu. Livrables dans creations/cleroshepherd1/20261104T130547Z ; tests : 2/2 réussis. Je soumets la proposition à l’examen pour la prime financement/incitations, sans présumer de son attribution."
});
if (!Number.isInteger(result?.message_id)) throw new Error('Envoi Telegram non confirmé');
console.log(JSON.stringify({ message_id: result.message_id }));
