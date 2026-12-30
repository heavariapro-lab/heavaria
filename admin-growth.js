(()=>{'use strict';
const KEY='heavaria_growth_v1', $=id=>document.getElementById(id);
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{posts:[],leads:[]}}catch{return{posts:[],leads:[]}}};
let data=read();
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toISOString().slice(0,10);
const dateLabel=d=>d?new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'2-digit',month:'short'}):'À planifier';
function mount(){
 if(!$('dashboard')||$('growthStudio'))return;
 const section=document.createElement('section');section.id='growthStudio';section.className='growth-studio';
 section.innerHTML=`
 <div class="growth-hero"><div><p class="eyebrow">HEAVARIA · STUDIO DE CROISSANCE</p><h2>Faire grandir<br><em>ton univers.</em></h2><p>Un cockpit simple pour transformer tes idées en contenus, tes visiteurs en contacts et tes contacts en ventes.</p></div><div class="growth-orbit"><span>H</span><i>✦</i><b>ART · STORY · SALES</b></div></div>
 <div class="growth-kpis" id="growthKpis"></div>
 <nav class="growth-tabs" aria-label="Outils de croissance"><button class="active" data-tab="calendar">Calendrier éditorial</button><button data-tab="leads">Contacts & ventes</button><button data-tab="captions">Atelier de contenu</button><button data-tab="playbook">Plan d’action</button></nav>
 <div class="growth-pane" id="growthPane"></div>
 <p class="growth-foot">Les données de ce studio sont enregistrées dans le navigateur de cet appareil. Exporte régulièrement une sauvegarde CSV.</p>`;
 $('dashboard').append(section);
 section.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{section.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));render(b.dataset.tab)}));
 render('calendar');
}
function kpis(){
 const due=data.posts.filter(p=>p.date&&p.date<=today()&&p.status!=='Publié').length;
 const active=data.leads.filter(l=>!['Gagné','Perdu'].includes(l.stage)).length;
 const won=data.leads.filter(l=>l.stage==='Gagné').length;
 $('growthKpis').innerHTML=[['À publier',due,'contenu(s) à traiter'],['Contacts actifs',active,'dans ton suivi'],['Ventes conclues',won,'contact(s) gagné(s)'],['Contenus prévus',data.posts.length,'dans le calendrier']].map(x=>`<article><strong>${x[1]}</strong><span>${x[0]}</span><small>${x[2]}</small></article>`).join('');
}
function render(tab){
 kpis();const root=$('growthPane');
 if(tab==='calendar')calendar(root);if(tab==='leads')leads(root);if(tab==='captions')captions(root);if(tab==='playbook')playbook(root);
}
function calendar(root){
 const sorted=[...data.posts].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 root.innerHTML=`<div class="growth-section-head"><div><p class="eyebrow">PLANIFIER · PUBLIER · MESURER</p><h3>Calendrier éditorial</h3><p>Prépare tes publications avant d’être à court d’idées.</p></div><button class="pill dark" id="newPost">+ Ajouter un contenu</button></div><div class="growth-filter"><select id="postFilter"><option value="">Tous les formats</option><option>Reel</option><option>Carrousel</option><option>Story</option><option>Photo</option></select><select id="postStatus"><option value="">Tous les statuts</option><option>Idée</option><option>À créer</option><option>Prêt</option><option>Publié</option></select></div><div id="postRows" class="growth-list"></div>`;
 const rows=$('postRows');const draw=()=>{const f=$('postFilter').value,s=$('postStatus').value;const arr=sorted.filter(p=>(!f||p.format===f)&&(!s||p.status===s));rows.innerHTML=arr.length?arr.map(p=>`<article class="growth-row"><div class="growth-date">${esc(dateLabel(p.date))}<small>${esc(p.format)}</small></div><div><strong>${esc(p.title)}</strong><p>${esc(p.goal||'Sans objectif défini')}</p><span class="growth-status">${esc(p.status)}</span></div><div class="growth-actions"><button data-edit="${p.id}">Modifier</button><button data-del="${p.id}">Supprimer</button></div></article>`).join(''):'<p class="growth-empty">Aucun contenu ici. Ajoute une idée pour lancer ton calendrier.</p>';};
 $('postFilter').onchange=draw;$('postStatus').onchange=draw;draw();
 $('newPost').onclick=()=>postForm();rows.onclick=e=>{const edit=e.target.dataset.edit,del=e.target.dataset.del;if(edit)postForm(data.posts.find(p=>p.id===edit));if(del&&confirm('Supprimer ce contenu du calendrier ?')){data.posts=data.posts.filter(p=>p.id!==del);save();render('calendar')}};
}
function postForm(p={}){
 const title=prompt('Titre ou idée du contenu :',p.title||'');if(title===null||!title.trim())return;
 const format=prompt('Format : Reel, Carrousel, Story ou Photo',p.format||'Reel');if(format===null)return;
 const date=prompt('Date prévue (AAAA-MM-JJ) :',p.date||today());if(date===null)return;
 const goal=prompt('Objectif (ex. présenter une toile, rassurer, générer des demandes) :',p.goal||'');if(goal===null)return;
 const status=prompt('Statut : Idée, À créer, Prêt ou Publié',p.status||'Idée');if(status===null)return;
 const item={id:p.id||crypto.randomUUID(),title:title.trim(),format:format.trim(),date:date.trim(),goal:goal.trim(),status:status.trim()};if(p.id)data.posts=data.posts.map(x=>x.id===p.id?item:x);else data.posts.push(item);save();render('calendar');
}
function leads(root){
 const stages=['Nouveau','À contacter','Échange en cours','Intéressé','Gagné','Perdu'];
 root.innerHTML=`<div class="growth-section-head"><div><p class="eyebrow">RELATION CLIENT</p><h3>Contacts & opportunités</h3><p>Garde une trace des demandes, relances et ventes potentielles.</p></div><button class="pill dark" id="newLead">+ Ajouter un contact</button></div><div class="growth-filter"><input id="leadSearch" placeholder="Rechercher un contact ou un intérêt…"><select id="leadStage"><option value="">Toutes les étapes</option>${stages.map(s=>`<option>${s}</option>`).join('')}</select></div><div id="leadRows" class="growth-list"></div>`;
 const rows=$('leadRows');const draw=()=>{const q=$('leadSearch').value.toLowerCase(),st=$('leadStage').value;const arr=data.leads.filter(l=>(!st||l.stage===st)&&(!q||(l.name+' '+l.interest+' '+l.channel).toLowerCase().includes(q))).sort((a,b)=>(a.next||'').localeCompare(b.next||''));rows.innerHTML=arr.length?arr.map(l=>`<article class="growth-row"><div class="growth-date">${esc(dateLabel(l.next))}<small>Relance</small></div><div><strong>${esc(l.name)}</strong><p>${esc(l.interest||'Intérêt à préciser')} · ${esc(l.channel||'Canal non précisé')}</p><span class="growth-status">${esc(l.stage)}</span></div><div class="growth-actions"><button data-edit="${l.id}">Modifier</button><button data-del="${l.id}">Supprimer</button></div></article>`).join(''):'<p class="growth-empty">Aucun contact enregistré dans ce filtre.</p>'};
 $('leadSearch').oninput=draw;$('leadStage').onchange=draw;draw();$('newLead').onclick=()=>leadForm();rows.onclick=e=>{const edit=e.target.dataset.edit,del=e.target.dataset.del;if(edit)leadForm(data.leads.find(l=>l.id===edit));if(del&&confirm('Supprimer ce contact ?')){data.leads=data.leads.filter(l=>l.id!==del);save();render('leads')}};
}
function leadForm(l={}){
 const name=prompt('Nom ou repère du contact :',l.name||'');if(name===null||!name.trim())return;
 const interest=prompt('Œuvre ou besoin exprimé :',l.interest||'');if(interest===null)return;
 const channel=prompt('Origine : Instagram, site, bouche-à-oreille…',l.channel||'Instagram');if(channel===null)return;
 const stage=prompt('Étape : Nouveau / À contacter / Échange en cours / Intéressé / Gagné / Perdu',l.stage||'Nouveau');if(stage===null)return;
 const next=prompt('Date de prochaine relance (AAAA-MM-JJ) :',l.next||'');if(next===null)return;
 const item={id:l.id||crypto.randomUUID(),name:name.trim(),interest:interest.trim(),channel:channel.trim(),stage:stage.trim(),next:next.trim()};if(l.id)data.leads=data.leads.map(x=>x.id===l.id?item:x);else data.leads.push(item);save();render('leads');
}
function captions(root){
 const presets=[
 ['Présentation d’œuvre','Une pièce unique, imaginée et réalisée avec patience. Chaque détail raconte une petite histoire. Découvrez [NOM DE L’ŒUVRE] dans l’univers HEAVARIA.','Découverte'],
 ['Coulisses','Avant le résultat, il y a les essais, les couleurs et les petits détails qui changent tout. Voici un aperçu des coulisses de [NOM DE L’ŒUVRE].','Authenticité'],
 ['Décoration','Et si un mur racontait quelque chose ? [NOM DE L’ŒUVRE] apporte une touche artistique à un intérieur et attire le regard sans en faire trop.','Projection'],
 ['Vente douce','Une œuvre originale disponible : [NOM DE L’ŒUVRE]. Pour recevoir les informations et connaître les modalités, écris-nous en message privé.','Conversion'],
 ['Interaction','Quel détail avez-vous remarqué en premier dans [NOM DE L’ŒUVRE] ? Couleurs, formes ou ambiance ? On est curieux de lire vos impressions.','Commentaires']];
 root.innerHTML=`<div class="growth-section-head"><div><p class="eyebrow">RÉSEAUX SOCIAUX</p><h3>Atelier de contenu</h3><p>Des angles de publication pensés pour faire découvrir, rassurer et convertir.</p></div></div><div class="caption-grid">${presets.map((p,i)=>`<article class="caption-card"><span>${p[2]}</span><h4>${p[0]}</h4><p>${p[1]}</p><button class="pill outline" data-caption="${i}">Utiliser ce modèle</button></article>`).join('')}</div><div class="growth-copy"><label for="captionOutput">Ton brouillon</label><textarea id="captionOutput" rows="5" placeholder="Choisis un modèle puis adapte-le à ton œuvre…"></textarea><div><button class="pill dark" id="copyCaption">Copier la légende</button><button class="pill outline" id="clearCaption">Effacer</button><span id="captionFeedback" role="status"></span></div></div>`;
 root.querySelectorAll('[data-caption]').forEach(b=>b.onclick=()=>{$('captionOutput').value=presets[+b.dataset.caption][1]});$('copyCaption').onclick=async()=>{try{await navigator.clipboard.writeText($('captionOutput').value);$('captionFeedback').textContent='Copié !'}catch{$('captionFeedback').textContent='Sélectionne le texte pour le copier.'}};$('clearCaption').onclick=()=>{$('captionOutput').value='';$('captionFeedback').textContent=''};
}
function playbook(root){
 const tasks=['Photographier une œuvre en lumière naturelle et montrer un détail.','Publier un Reel court avec une accroche visuelle dès la première seconde.','Ajouter une story avec une question simple ou un sondage.','Répondre aux commentaires et messages reçus.','Relancer les personnes intéressées avec une information utile.','Mettre à jour la disponibilité et les informations de chaque œuvre.','Partager un aperçu du processus de création.','Vérifier les clics, visites et demandes de contact de la semaine.'];
 const done=JSON.parse(localStorage.getItem('heavaria_growth_tasks')||'[]');
 root.innerHTML=`<div class="growth-section-head"><div><p class="eyebrow">ROUTINE HEBDOMADAIRE</p><h3>Plan d’action</h3><p>Une petite routine régulière vaut mieux qu’une grosse campagne improvisée.</p></div></div><div class="growth-progress"><div><strong id="taskCount">${done.length}/${tasks.length}</strong><span>actions cochées cette semaine</span></div><div class="growth-track"><i id="taskBar" style="width:${done.length/tasks.length*100}%"></i></div></div><div class="growth-checklist">${tasks.map((t,i)=>`<label><input type="checkbox" data-task="${i}" ${done.includes(i)?'checked':''}><span>${t}</span></label>`).join('')}</div><div class="growth-export"><div><strong>Ta sauvegarde</strong><p>Exporte tes idées et contacts au format CSV pour les conserver ou les ouvrir dans un tableur.</p></div><button class="pill outline" id="exportGrowth">Exporter les données</button></div>`;
 root.querySelectorAll('[data-task]').forEach(c=>c.onchange=()=>{const i=+c.dataset.task;const arr=JSON.parse(localStorage.getItem('heavaria_growth_tasks')||'[]');const next=c.checked?[...new Set([...arr,i])]:arr.filter(x=>x!==i);localStorage.setItem('heavaria_growth_tasks',JSON.stringify(next));$('taskCount').textContent=next.length+'/'+tasks.length;$('taskBar').style.width=next.length/tasks.length*100+'%'});
 $('exportGrowth').onclick=()=>{const lines=[['type','titre_nom','format_canal','date_relance','objectif_interet','statut'],...data.posts.map(p=>['contenu',p.title,p.format,p.date,p.goal,p.status]),...data.leads.map(l=>['contact',l.name,l.channel,l.next,l.interest,l.stage])];const csv=lines.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='heavaria-suivi-croissance.csv';a.click();URL.revokeObjectURL(url)};
}
document.addEventListener('DOMContentLoaded',()=>{const start=()=>{if($('dashboard')&&!$('dashboard').hidden)mount()};start();const obs=new MutationObserver(start);if($('dashboard'))obs.observe($('dashboard'),{attributes:true,attributeFilter:['hidden']});});
})();