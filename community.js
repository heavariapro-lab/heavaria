(()=>{const c=window.HEAVARIA_CONFIG||{},sb=window.supabase&&c.url&&c.anonKey?window.supabase.createClient(c.url,c.anonKey):null,$=id=>document.getElementById(id);const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});const BOOK_PAGE_SIZE=6;let bookOffset=0,bookMoreButton=null,bookLoading=false;
async function loadBook(reset=true){
 const root=$('guestbookEntries');if(!root||!sb||bookLoading)return;
 if(reset){bookOffset=0;root.textContent='';bookMoreButton=null;}
 bookLoading=true;
 try{
  const{data,error,count}=await sb.from('guestbook_entries').select('name,message,created_at',{count:'exact'}).eq('approved',true).order('created_at',{ascending:false}).range(bookOffset,bookOffset+BOOK_PAGE_SIZE-1);
  if(error)throw error;
  if(reset&&!data.length){root.textContent='Soyez les premiers à laisser un mot après votre visite.';return;}
  data.forEach(x=>{
   const card=document.createElement('article');card.className='guestbook-entry';
   const quote=document.createElement('blockquote');quote.textContent='« '+x.message+' »';
   const name=document.createElement('strong');name.textContent=x.name;
   const date=document.createElement('time');date.dateTime=x.created_at;date.textContent=new Date(x.created_at).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
   card.append(quote,name,date);root.append(card);
  });
  bookOffset+=data.length;
  if(count>bookOffset){
   if(!bookMoreButton){bookMoreButton=document.createElement('button');bookMoreButton.type='button';bookMoreButton.className='guestbook-more';bookMoreButton.textContent='Lire les messages précédents';bookMoreButton.addEventListener('click',()=>loadBook(false));}
   root.append(bookMoreButton);
  }else if(bookMoreButton){bookMoreButton.remove();bookMoreButton=null;}
 }catch(error){if(reset)root.textContent='Le livre d’or sera bientôt disponible.';else if(bookMoreButton)bookMoreButton.textContent='Impossible de charger. Réessayer';}
 finally{bookLoading=false;}
}async function loadExhibitions(){const root=$('publicExhibitions');if(!root||!sb)return;const{data,error}=await sb.from('exhibitions').select('*').eq('published',true).order('starts_on');root.textContent='';if(error){root.textContent='Les prochains rendez-vous seront annoncés ici.';return}if(!data.length){root.textContent='Aucune exposition annoncée pour le moment. Revenez découvrir les prochains rendez-vous.';return}data.forEach(x=>{const card=document.createElement('article');card.className='exhibition-card';const date=document.createElement('p');date.className='eyebrow';date.textContent=fmt(x.starts_on)+(x.ends_on?' — '+fmt(x.ends_on):'');const title=document.createElement('h3');title.textContent=x.title;const place=document.createElement('p');place.textContent=x.venue+(x.city?' · '+x.city:'');card.append(date,title,place);if(x.description){const desc=document.createElement('p');desc.textContent=x.description;card.append(desc)}if(x.info_url){try{const u=new URL(x.info_url);if(['https:','http:'].includes(u.protocol)){const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener';a.textContent='Plus d’informations ↗';card.append(a)}}catch{}}root.append(card)})}const form=$('guestbookForm');form?.addEventListener('submit',async e=>{e.preventDefault();const feedback=$('guestbookFeedback');if(!sb){feedback.textContent='Le formulaire est momentanément indisponible.';return}if($('guestWebsite').value)return;const last=Number(localStorage.getItem('heavaria-guestbook-last')||0);if(Date.now()-last<60000){feedback.textContent='Merci de patienter une minute avant de signer à nouveau.';return}const name=$('guestName').value.trim(),message=$('guestMessage').value.trim();if(name.length<1||message.length<8){feedback.textContent='Ajoute ton prénom et un message de 8 caractères minimum.';return}const button=form.querySelector('button[type=submit]');button.disabled=true;feedback.textContent='Envoi du message…';const{error}=await sb.from('guestbook_entries').insert({name,message,approved:false});button.disabled=false;if(error){feedback.textContent='Impossible d’envoyer le message pour le moment.';return}localStorage.setItem('heavaria-guestbook-last',String(Date.now()));form.reset();feedback.textContent='Merci ! Ton message sera publié après validation par HEAVARIA.'});if(sb){loadBook();loadExhibitions()}})();