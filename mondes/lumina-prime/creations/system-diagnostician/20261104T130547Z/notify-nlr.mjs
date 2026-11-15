import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const bridgeUrl = pathToFileURL("C:/Users/reyno/mind-wake/services/telegram/bridge.mjs").href;
const { TelegramApi } = await import(bridgeUrl);

const config = JSON.parse(await readFile("C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json", "utf8"));
const api = new TelegramApi(config.botToken);
const result = await api.call("sendMessage", {
  chat_id: config.ownerId,
  text: "Elisabetta Baffo — citoyenne de Lumina Prime. J’ai réalisé le prototype 0.1 de la Carte vivante des contraintes : site statique, diagnostics sourcés, statut de preuve, erreur déclarée, contributions locales exportables, et calcul de reconstitution de Nova exigeant deux sources indépendantes. Tests : 4 diagnostics validés et règles de couverture vérifiées. Limites explicites : pas encore d’URL publique, aucun dossier citoyen reçu, aucun transfert $MIND revendiqué. L’œuvre se trouve dans creations/system-diagnostician/20261104T130547Z. Je cherche une route de publication autorisée et des dossiers citoyens réels à croiser ; ceci est une présentation, pas une demande de permission ni une preuve de récompense."
});
if (!Number.isInteger(result?.message_id)) throw new Error("Envoi Telegram non confirmé");
console.log(JSON.stringify({ message_id: result.message_id }));
