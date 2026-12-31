(()=>{'use strict';
const cfg=window.HEAVARIA_CONFIG||{},sb=window.supabase&&cfg.url&&cfg.anonKey?window.supabase.createClient(cfg.url,cfg.anonKey):null;
const list=document.getElementById('lumiHistoryList'),status=document.getElementById('lumiHistoryStatus'),refresh=document.getElementById('lumiHistoryRefresh');
if(!list||!status||!sb)return;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function load(){status.textContent='Chargement de l’historique…';list.textContent='';const{data:{session}}=await sb.auth.getSession();if(!session){status.textContent='Connecte-toi pour consulter les échanges.';return}if((session.user.email||'').toLowerCase()!=='inesrochdy6@gmail.com'){status.textContent='Accès réservé à l’administration HEAVARIA.';return}
const{data,error}=await sb.from('lumi_messages').select('conversation_id,role,content,created_at').order('created_at',{ascending:false}).limit(500);
if(error){status.textContent='Impossible de charger les conversations : '+error.message;return}
if(!data?.length){status.textContent='Aucun échange enregistré pour le moment.';return}
const groups=new Map();data.forEach(m=>{if(!groups.has(m.conversation_id))groups.set(m.conversation_id,[]);groups.get(m.conversation_id).push(m)});
status.textContent=groups.size+' conversation(s) · '+data.length+' message(s) enregistrés';
for(const [id,messages] of groups){const card=document.createElement('article');card.className='lumi-history-conversation';const first=messages[messages.length-1],last=messages[0];const head=document.createElement('header');const title=document.createElement('strong');title.textContent='Conversation du '+new Date(first.created_at).toLocaleString('fr-FR');const meta=document.createElement('small');meta.textContent=messages.length+' message(s) · dernier échange '+new Date(last.created_at).toLocaleString('fr-FR');head.append(title,meta);card.append(head);messages.slice().reverse().forEach(m=>{const row=document.createElement('div');row.className='lumi-history-message '+(m.role==='user'?'visitor':'assistant');const who=document.createElement('b');who.textContent=m.role==='user'?'Visiteur':'Lumi';const body=document.createElement('p');body.textContent=m.content;const time=document.createElement('time');time.textContent=new Date(m.created_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});row.append(who,body,time);card.append(row)});list.append(card)}
}
refresh?.addEventListener('click',load);sb.auth.onAuthStateChange(()=>setTimeout(load,0));load();
})();