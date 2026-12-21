(()=>{'use strict';
const cfg=window.HEAVARIA_CONFIG||{};
const sb=window.supabase&&cfg.url&&cfg.anonKey?window.supabase.createClient(cfg.url,cfg.anonKey):null;
const $=id=>document.getElementById(id);
let user=null,likes=[],counts={};
const account=$('likesAccountModal');
const feedback=$('likesFeedback');
function say(t,err=false){if(feedback){feedback.textContent=t;feedback.classList.toggle('error',err)}}
function openAccount(){if(!account)return;account.classList.add('open');account.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';refreshAuthUI()}
function closeAccount(){account?.classList.remove('open');account?.setAttribute('aria-hidden','true');document.body.style.overflow=''}
function refreshAuthUI(){const logged=!!user;$('likesAuthForms').hidden=logged;$('likesLoggedPanel').hidden=!logged;$('likesUserLabel').textContent=user?.email||'';$('likesAccountOpen').textContent=logged?'Mon compte':'Se connecter pour liker';}
async function loadLikes(){if(!sb)return;const{data,error}=await sb.from('artwork_likes').select('artwork_id,user_id');if(error){console.warn('Likes HEAVARIA:',error.message);return}likes=data||[];counts={};likes.forEach(x=>counts[x.artwork_id]=(counts[x.artwork_id]||0)+1);document.querySelectorAll('[data-like-work]').forEach(b=>paint(b,b.dataset.likeWork));window.dispatchEvent(new CustomEvent('heavaria:likes-updated'))}
function paint(button,id){const count=counts[String(id)]||0;const mine=!!user&&likes.some(x=>String(x.artwork_id)===String(id)&&x.user_id===user.id);button.classList.toggle('liked',mine);button.innerHTML=(mine?'♥':'♡')+' <span>J’aime</span> <small>'+count+'</small>';button.setAttribute('aria-label',(mine?'Retirer mon like':'Aimer')+' · '+count+' likes')}
function addLikeControl(card,w){if(card.querySelector('[data-like-work]'))return;const b=document.createElement('button');b.type='button';b.className='art-like';b.dataset.likeWork=String(w.id);b.addEventListener('click',e=>{e.stopPropagation();toggleLike(w.id,b)});paint(b,w.id);card.append(b)}
async function toggleLike(id,button){if(!user){say('Connecte-toi pour aimer cette œuvre.');openAccount();return}button.disabled=true;const existing=likes.find(x=>String(x.artwork_id)===String(id)&&x.user_id===user.id);let result;if(existing)result=await sb.from('artwork_likes').delete().eq('artwork_id',String(id)).eq('user_id',user.id);else result=await sb.from('artwork_likes').insert({artwork_id:String(id),user_id:user.id});button.disabled=false;if(result.error){say('Impossible d’enregistrer ton like. Réessaie dans un instant.',true);return}await loadLikes()}
if(!sb){console.warn('Supabase non configuré : likes désactivés.');return}
const originalRender=window.renderCard;
if(typeof originalRender==='function')window.renderCard=function(w){const card=originalRender(w);addLikeControl(card,w);return card};
// renderCard est une déclaration globale classique : on remplace aussi la liaison globale via une interception du rendu.
const wrap=()=>{try{const cards=document.querySelectorAll('.art-card');cards.forEach(card=>{if(card.querySelector('[data-like-work]'))return;const title=card.querySelector('.art-meta h3')?.textContent;const w=(window.HEAVARIA_WORKS||[]).find(x=>x.name===title);if(w)addLikeControl(card,w)})}catch(e){}};
const observer=new MutationObserver(wrap);observer.observe(document.body,{childList:true,subtree:true});
window.addEventListener('heavaria:works-ready',e=>{window.HEAVARIA_WORKS=e.detail||[];wrap();loadLikes()});
$('likesAccountOpen')?.addEventListener('click',openAccount);
$('likesAccountClose')?.addEventListener('click',closeAccount);
account?.addEventListener('click',e=>{if(e.target===account)closeAccount()});
$('likesRegister')?.addEventListener('click',async()=>{const email=$('likesEmail').value.trim(),password=$('likesPassword').value;if(!email||password.length<8){say('Indique ton e-mail et un mot de passe de 8 caractères minimum.',true);return}say('Création du compte…');const{data,error}=await sb.auth.signUp({email,password});if(error){say(error.message,true);return}if(data.session){user=data.user;refreshAuthUI();say('Compte créé, bienvenue !');await loadLikes()}else say('Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.')});
$('likesLogin')?.addEventListener('click',async()=>{const email=$('likesEmail').value.trim(),password=$('likesPassword').value;if(!email||!password){say('Entre ton e-mail et ton mot de passe.',true);return}say('Connexion…');const{data,error}=await sb.auth.signInWithPassword({email,password});if(error){say(error.message,true);return}user=data.user;refreshAuthUI();say('Tu es connecté·e !');await loadLikes()});
$('likesLogout')?.addEventListener('click',async()=>{await sb.auth.signOut();user=null;likes=[];counts={};refreshAuthUI();wrap();say('Tu es déconnecté·e.')});
sb.auth.getSession().then(({data})=>{user=data.session?.user||null;refreshAuthUI();loadLikes()});
sb.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;refreshAuthUI();loadLikes()});
window.HEAVARIA_LIKE_REFRESH=loadLikes;
})();