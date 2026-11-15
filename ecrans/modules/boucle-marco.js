// Observation relay. No narrative state or player action is written here.
'use strict';
(() => {
 const endpoint='http://127.0.0.1:18647';let mounted=false;
 const timer=setInterval(()=>{
  if(window.Moi&&!window.Moi.boucle){clearInterval(timer);return;}
  const host=document.querySelector('.boucle-controles')||document.querySelector('body.boucle-siege header')||(document.title.startsWith('Boucle PNJPJ')&&document.querySelector('header'));
  if(!host||mounted)return;mounted=true;clearInterval(timer);
  const section=document.createElement('section');section.id='boucle-marco-subscription';
  const label=document.createElement('label'),toggle=document.createElement('input');toggle.type='checkbox';toggle.setAttribute('role','switch');
  label.append(toggle,document.createTextNode(' Transmettre le fil à Marco'));label.style.display='block';section.append(label);
  const choices=document.createElement('span'),boxes={};
  for(const [id,name]of [['marco','Marco'],['narrator','Narrator'],['scenes','Scenes'],['commentateur','Commentateur']]){const l=document.createElement('label'),b=document.createElement('input');l.style.marginRight='12px';b.type='checkbox';b.checked=true;boxes[id]=b;l.append(b,document.createTextNode(' '+name+' '));choices.append(l);}
  section.append(choices);const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Connexion au relais local…';section.append(status);const error=document.createElement('p');error.setAttribute('role','alert');error.style.color='#a22';section.append(error);host.append(section);
  let changing=false;
  function paint(s){toggle.checked=s.enabled;for(const[id,b]of Object.entries(boxes))b.checked=s.recipients.includes(id);status.textContent=(s.enabled?'On — nouvelles entrées transmises':'Off — transmission arrêtée')+' · '+s.deliveredEvents+' échanges · curseur #'+s.cursor+(s.error?' · '+s.error:'');}
  const scope=document.createElement('small');scope.textContent='Actions, messages MJ et résultats ; aucun point de vue PNJPJ ni historique recopié.';section.append(scope);
  async function refresh(){if(changing)return;try{const r=await fetch(endpoint+'/status',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error(r.status);const s=await r.json();if(!changing){paint(s);toggle.disabled=false;}}catch{if(!changing){toggle.disabled=true;status.textContent='Relais local indisponible. Aucun envoi confirmé.';}}}
  async function change(){const enabled=toggle.checked,recipients=Object.entries(boxes).filter(([,b])=>b.checked).map(([id])=>id);changing=true;toggle.disabled=true;error.textContent='';try{const r=await fetch(endpoint+'/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled,recipients}),signal:AbortSignal.timeout(5000)});const s=await r.json();if(!r.ok)throw Error(s.error||r.status);paint(s);}catch(e){error.textContent='Changement non confirmé : '+String(e);}finally{changing=false;toggle.disabled=false;}}
  toggle.onchange=change;for(const b of Object.values(boxes))b.onchange=change;void refresh();setInterval(()=>void refresh(),2000);
 },200);
})();
