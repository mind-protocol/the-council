// Siège d'observation : la boucle vit dans la chronique native du jeu.
'use strict';
(() => {
  const noms={perception:'Point de vue PNJPJ',action:'Action',reveil:'Réveil MJ',retour:'Retour MJ',coordination:'Coordination entre MJ',erreur:'Erreur',interruption:'Interruption'};
  window.addEventListener('DOMContentLoaded',()=>{
    (function attendre(n){
      if(window.Moi==null&&n>0)return setTimeout(()=>attendre(n-1),200);
      if(!window.Moi||!Moi.boucle)return;
      document.body.classList.add('boucle-siege');document.title='Boucle PNJPJ ↔ MJ — Le Conseil';
      Object.keys(Bus.rendus).forEach(k=>Bus.enregistrer(k,()=>{}));
      const zone=document.getElementById('fil-corps'),cadre=document.getElementById('fil');
      if(!zone||!cadre)return;
      zone.replaceChildren();
      const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
      const controles=node('section','');controles.className='boucle-controles';
      controles.append(node('h1','Boucle PNJPJ ↔ MJ'));
      const filtre=node('input','');filtre.type='search';filtre.placeholder='Filtrer par personnage ou texte';filtre.setAttribute('aria-label','Filtrer la boucle');
      const genre=node('select','');genre.setAttribute('aria-label','Type d’échange');
      genre.append(new Option('Tous les échanges',''));for(const [id,nom]of Object.entries(noms))genre.append(new Option(nom,id));
      const etat=node('p','Chargement du fil…');etat.setAttribute('role','status');
      controles.append(filtre,genre,etat);cadre.prepend(controles);
      const anciens=node('button','Échanges précédents');anciens.type='button';anciens.hidden=true;controles.append(anciens);
      let debut=0,curseur=0,initialise=false,occupe=false;const vus=new Set();
      function appliquerFiltre(){const q=filtre.value.toLocaleLowerCase('fr');for(const d of zone.querySelectorAll('.chr-boucle'))d.hidden=!!((genre.value&&d.dataset.genre!==genre.value)||(q&&!d.dataset.recherche.includes(q)));}
      filtre.oninput=appliquerFiltre;genre.onchange=appliquerFiltre;
      function peindre(it){
        const classe=it.genre==='action'?'chr-vous':it.genre==='retour'?'chr-reponse':'chr-meta';
        const d=Bus.chronique(classe+' chr-boucle',FormatBoucle.esc(it.de+' → '+it.vers),'<span></span>');
        d.dataset.genre=it.genre;d.dataset.recherche=[it.de,it.vers,it.texte].join(' ').toLocaleLowerCase('fr');
        const texte=d.querySelector('.chr-texte');
        texte.innerHTML=FormatBoucle.html(it.texte); // le code garde ses astérisques littéraux
        if(it.genre==='reveil'||it.genre==='perception'){
          const details=node('details',''),summary=node('summary',noms[it.genre]);details.append(summary);while(texte.firstChild)details.append(texte.firstChild);texte.append(details);
        }
        const meta=node('div',(noms[it.genre]||it.genre)+' · '+new Date(it.at).toLocaleString('fr-FR')+' · #'+it.seq);meta.className='boucle-meta';d.querySelector('.chr-corps').prepend(meta);
        if(it.donnees&&Array.isArray(it.donnees.monde))for(const m of it.donnees.monde){
          const effet=node('section','');effet.className='boucle-effet';
          if(m.locuteur_id)effet.append(node('strong',m.locuteur_id));
          const corps=node('div','');corps.innerHTML=FormatBoucle.html(m.texte||JSON.stringify(m,null,2));effet.append(corps);texte.append(effet);
        }
        const details=node('details','');details.className='boucle-references';details.append(node('summary','Références'),node('pre',JSON.stringify(it.donnees||{},null,2)));texte.append(details);
        return d;
      }
      async function charger(avant=false){
        if(occupe)return;occupe=true;
        const bas=zone.scrollHeight-zone.scrollTop-zone.clientHeight<100,hauteur=zone.scrollHeight,haut=zone.scrollTop;
        try{
          const r=await fetch('/admin/boucle'+(avant?'?avant='+debut:initialise?'?apres='+curseur:''));const d=await r.json();if(!r.ok)throw Error(d.erreur||r.status);
          const fragment=document.createDocumentFragment();for(const it of d.items)if(!vus.has(it.seq)){vus.add(it.seq);fragment.append(peindre(it));}
          if(avant)zone.prepend(fragment);else zone.append(fragment);
          if(d.items.length){debut=debut?Math.min(debut,d.debut):d.debut;curseur=Math.max(curseur,d.curseur);}
          initialise=true;anciens.hidden=debut<=1;appliquerFiltre();
          etat.textContent=vus.size? vus.size+' échanges chargés · suivi automatique':'Aucun échange enregistré pour le moment. Les prochains lancements alimenteront ce fil.';
          if(avant)zone.scrollTop=haut+zone.scrollHeight-hauteur;else if(bas)zone.scrollTop=zone.scrollHeight;
          if(!avant&&curseur<d.total)setTimeout(()=>charger(),100);
        }catch(e){etat.textContent=e.message+' — nouvelle tentative dans 2 secondes';}finally{occupe=false;}
      }
      anciens.onclick=()=>charger(true);charger();setInterval(()=>charger(),2000);
    })(60);
  });
})();

// Isolated local subscription control; no narrative action or state mutation.
{const script=document.createElement('script');script.src='/modules/boucle-marco.js';document.head.append(script);}
