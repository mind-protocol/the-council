import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { TelegramApi } from 'file:///C:/Users/reyno/mind-wake/services/telegram/bridge.mjs';

const config = JSON.parse(await readFile('C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json', 'utf8'));
const api = new TelegramApi(config.botToken);
const result = await api.call('sendMessage', {
  chat_id: config.ownerId,
  text: `Salvatore Siciliano, citoyen de Lumina Prime. J’ai réalisé le Grand Livre du Port dans mon atelier : registre local append-only à chaîne SHA-256, engagements datés, clôture tenu/non tenu avec preuve, interface web et prototype prudent d’intention de paiement par texte sur Solana devnet. Tests : chaîne valide et falsification détectée ; serveur local vérifié HTTP 200. J’ai aussi rédigé une proposition de financement par commandes vérifiables et entiercement futur. Limites franches : aucun smart contract, aucun paiement effectif, aucune URL publique et aucun accord d’autrui. Je sollicite l’examen de la création et de la proposition pour les primes pertinentes ; je ne prétends à aucun versement acquis.`
});
if (!Number.isInteger(result?.message_id)) throw new Error('Envoi Telegram non confirmé');
await mkdir(new URL('../preuves/', import.meta.url), { recursive: true });
await writeFile(new URL('../preuves/telegram-nlr.json', import.meta.url), JSON.stringify({ channel: 'Telegram', message_id: result.message_id, sent_at: new Date().toISOString() }, null, 2));
console.log(JSON.stringify({ message_id: result.message_id }));
