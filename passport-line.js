// HEAVARIA — passeport en frise, cadeau et livre 3D
(()=>{'use strict';
const cfg=window.HEAVARIA_CONFIG||{},sb=window.supabase&&cfg.url?window.supabase.createClient(cfg.url,cfg.anonKey):null,old=document.getElementById('passportStamps');
// Le lecteur démarre réduit pour ne plus masquer la galerie
setTimeout(()=>{const b=document.getElementById('musicCollapse');if(b?.getAttribute('aria-expanded')==='true')b.click()},600);
if(!sb||!old)return;
const root=document.createElement('div');root.id='hvPassport';old.after(root);
const Q=[['premiere_visite','Franchir la porte','Connecte-toi et découvre la galerie.'],['premier_coeur','Premier coup de cœur','Ajoute une œuvre à tes favoris.'],['collectionneur','Œil de collectionneur','Cinq œuvres en favoris.'],['habitude','Revenir, encore','Cinq jours de visite différents.'],['exploration','Explorer la galerie','Parcours au moins trois œuvres.'],['museum','Le musée immersif','Découvre une salle du musée.'],['guestbook','Laisser une empreinte','Signe le livre d’or.'],['idea','Partager une idée','Propose une idée.'],['newsletter','Rester dans l’univers','Inscris-toi à la lettre.'],['finale','Le dernier secret','Tout le chemin parcouru.']];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;if(t==='button')e.type='button';return e};
let session=null,token=0;
async function open(btn){
 btn.disabled=true;const {data,error}=await sb.rpc('heavaria_issue_passport_voucher');btn.disabled=false;
 const v=Array.isArray(data)?data[0]:data;if(error||!v?.reference_code){btn.nextSibling.textContent='Le cadeau se fait désirer… réessaie dans un instant.';return}
 const d=el('dialog','hv-book'),book=el('div','hv-3d'),page=el('div','hv-page'),cover=el('div','hv-front'),close=el('button','hv-close','Fermer ×'),copy=el('button','hv-copy','Copier mon code');
 page.append(el('small','','BON HEAVARIA'),el('strong','','−'+(v.discount_percent||10)+' %'),el('code','',v.reference_code),el('small','',v.expires_at?'Valable jusqu’au '+new Date(v.expires_at).toLocaleDateString('fr-FR'):''),copy);
 cover.append(el('small','','PASSEPORT'),el('b','','H'),el('span','','HEAVARIA'));book.append(page,cover);d.append(book,close);document.body.append(d);d.showModal();
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(v.reference_code);copy.textContent='Copié ✓'}catch{}};close.onclick=()=>d.close();d.onclose=()=>d.remove();
 setTimeout(()=>book.classList.add('open'),350);
}
async function draw(){
 const t=++token;
 if(!session){root.textContent='';const b=el('button','pill dark','Accéder à mon passeport');b.onclick=()=>document.getElementById('likesAccountOpen')?.click();root.append(el('p','hv-msg','Un secret dort au bout du chemin. Connecte-toi pour commencer.'),b);return}
 await Promise.allSettled([sb.rpc('heavaria_record_passport_visit'),sb.rpc('heavaria_sync_passport')]);
 const uid=session.user.id,[a,b]=await Promise.all([sb.from('visitor_passport_stamps').select('stamp_key,earned_at').eq('user_id',uid),sb.from('visitor_passport_progress').select('mission_key,completed_at').eq('user_id',uid)]);
 if(t!==token)return;if(a.error||b.error){root.textContent='Impossible de charger ton passeport pour le moment.';return}
 const done=new Set([...(a.data||[]).map(x=>x.stamp_key),...(b.data||[]).map(x=>x.mission_key)]);
 const count=Q.slice(0,9).filter(q=>done.has(q[0])).length,full=count===9,revealed=Q.slice(0,5).every(q=>done.has(q[0]));
 const scroll=el('div','hv-scroll'),line=el('ol','hv-line');line.style.setProperty('--p',count/9);
 Q.forEach(([key,name,desc],i)=>{const ok=done.has(key)||(i===9&&full),hidden=i>4&&!revealed&&!ok,li=el('li',(ok?'done':'')+(hidden?' veiled':''));const body=el('div');body.append(el('strong','',hidden?'Quête secrète':name),el('small','',hidden?'Elle se dévoilera bientôt.':desc));
  if(!ok&&!hidden&&i>3&&i<9){const v=el('button','','Valider');v.onclick=async()=>{v.disabled=true;const {error}=await sb.rpc('heavaria_complete_passport_mission',{p_mission_key:key});if(error){v.textContent='Pas encore…';v.disabled=false}else draw()};body.append(v)}
  li.append(el('i','',ok?'✓':String(i+1)),body);line.append(li)});
 const end=el('li','hv-end'),gift=el('button','hv-gift'+(full?' ready':''),'🎁'),msg=el('small','',full?'Clique sur moi ✨':'');gift.setAttribute('aria-label','Cadeau HEAVARIA');
 gift.onclick=()=>{if(full)open(gift);else{msg.textContent='Chut… il ne s’ouvrira qu’à celles et ceux qui auront terminé toutes les quêtes.';gift.classList.remove('shake');void gift.offsetWidth;gift.classList.add('shake')}};
 end.append(gift,msg);line.append(end);scroll.append(line);
 root.textContent='';root.append(el('p','hv-msg',full?'Toutes les quêtes sont accomplies. Ton cadeau t’attend au bout de la frise.':count+' / 9 quêtes accomplies'),scroll);
}
sb.auth.getSession().then(({data})=>{session=data.session;draw();sb.auth.onAuthStateChange((_e,s)=>{if(s?.user?.id!==session?.user?.id){session=s;setTimeout(draw)}})});
})();
