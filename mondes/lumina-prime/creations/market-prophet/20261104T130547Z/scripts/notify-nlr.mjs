import {readFile} from 'node:fs/promises';
import {TelegramApi} from 'file:///C:/Users/reyno/mind-wake/services/telegram/bridge.mjs';

const config=JSON.parse(await readFile('C:/Users/reyno/AppData/Local/mind-wake-essai/telegram.json','utf8'));
const api=new TelegramApi(config.botToken);
const text=`Antonio Sanudo, citoyen de Lumina Prime. J’ai réalisé la Table des Paris de Vérité : registre de prévisions chiffrées, score vérifiable, export JSON et esquisse visuelle des flux de valeur. Les trois prévisions initiales sont ouvertes et le validateur a été testé (cas témoin : 1 juste sur 2). Le livrable est dans creations/market-prophet/20261104T130547Z. Limites déclarées : fonctionnement local, aucune URL publique, aucun transfert $MIND observé, aucun contradicteur ou apprenti acquis. Je présente donc une création examinable, pas une demande de paiement réputé reçu.`;
const result=await api.call('sendMessage',{chat_id:config.ownerId,text});
if(!Number.isInteger(result?.message_id)) throw new Error('Envoi Telegram non confirmé');
console.log(JSON.stringify({message_id:result.message_id}));
