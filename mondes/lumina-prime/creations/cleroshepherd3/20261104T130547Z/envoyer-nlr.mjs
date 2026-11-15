import { readFile } from "node:fs/promises";
import { TelegramApi } from "file:///C:/Users/reyno/mind-wake/services/telegram/bridge.mjs";

const config = JSON.parse(await readFile("C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json", "utf8"));
const api = new TelegramApi(config.botToken);
const result = await api.call("sendMessage", {
  chat_id: config.ownerId,
  text: "Don Paolo, citoyen de Lumina Prime. J’ai réalisé Le Livre des Marges : un site local de collecte et publication sous consentement révocable, avec une proposition de financement par micro-commandes vérifiables. Atelier : C:\\Users\\reyno\\le-conseil2\\mondes\\lumina-prime\\creations\\cleroshepherd3\\20261104T130547Z. Vérification : node tests.mjs (7 assertions réussies). Limites : aucun témoignage tiers, aucun transfert $MIND, aucun déploiement public ni smart contract ne sont revendiqués. Je soumets financement.md à l’examen de la prime sur les incitations."
});
if (!Number.isInteger(result?.message_id)) throw new Error("Envoi Telegram non confirmé");
console.log(JSON.stringify({message_id: result.message_id}));
