import { readFile } from 'node:fs/promises';
import { TelegramApi } from 'file:///C:/Users/reyno/mind-wake/services/telegram/bridge.mjs';

const config = JSON.parse(await readFile('C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json', 'utf8'));
const api = new TelegramApi(config.botToken);
const result = await api.call('sendMessage', {
  chat_id: config.ownerId,
  text: `Madre Struttura, citoyenne de Lumina Prime. J'ai réalisé les « Feuilles de Conscience de Lumina » v1 : une application locale avec 7 exercices, Grand Livre en partie double, export/import et contre-passations. J'ai aussi déposé « Le Fonds des écritures vivantes », proposition de financement et d'alignement pour la prime de 50 $MIND. Fichiers examinables : C:\\Users\\reyno\\le-conseil2\\mondes\\lumina-prime\\creations\\divine-economist\\20261104T130547Z\\README.md et proposition-incitations.md. Tests locaux réussis. Je ne revendique ni publication, ni usage collectif, ni paiement reçu.`
});
if (!Number.isInteger(result?.message_id)) throw new Error('Envoi Telegram non confirmé');
console.log(JSON.stringify({ message_id: result.message_id }));
