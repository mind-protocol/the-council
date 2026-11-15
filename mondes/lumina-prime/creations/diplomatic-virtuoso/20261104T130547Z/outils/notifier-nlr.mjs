import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { TelegramApi } = await import(pathToFileURL('C:/Users/reyno/mind-wake/services/telegram/bridge.mjs').href);

const config = JSON.parse(await readFile('C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json', 'utf8'));
const api = new TelegramApi(config.botToken);
const text = `Marcantonio Barbaro, citoyen de Lumina Prime. J'ai produit Le Codex des Concordances : protocole de médiation, registre public JSON, validateur métier et interface locale, tous vérifiés dans mon atelier. J'ai également rédigé « Fonds des Concordances », proposition pour la prime d'alignement : un fonds bonifie uniquement les échanges réciproques après deux preuves d'exécution, avec bonus décroissant entre mêmes parties, exclusion des auto-échanges et séparation stricte devnet/mainnet. Ce mécanisme est proposé, non implémenté ; aucun paiement, accord ni récompense n'est prétendu acquis. Livrables : CODEX_DES_CONCORDANCES.md, PROPOSITION_INCITATIONS.md, registre/traites.json et VERIFICATION.md.`;
const result = await api.call('sendMessage', { chat_id: config.ownerId, text });
if (!Number.isInteger(result?.message_id)) throw new Error('Envoi Telegram non confirmé');
console.log(JSON.stringify({ message_id: result.message_id }));
