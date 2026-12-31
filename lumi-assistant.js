// HEAVARIA — Gouache, la petite guide qui passe la tête
(()=>{'use strict';
if(document.getElementById('lumi-widget'))return;
const CONTACT='https://linktr.ee/heavaria.pro';
const root=document.createElement('div');root.id='lumi-widget';
root.innerHTML=`<button type="button" id="lumi-peek" aria-label="Écrire à Gouache, la guide HEAVARIA">
<svg viewBox="0 0 120 120" aria-hidden="true"><g class="g-head">
<path d="M62 14C92 18 108 44 104 70C100 97 76 108 54 103C30 98 16 80 19 58C22 34 40 11 62 14Z" fill="#f7c9d6"/>
<path d="M28 34C34 8 74 0 92 24C74 20 52 24 28 34Z" fill="#3158b8"/><circle cx="63" cy="9" r="5" fill="#3158b8"/>
<g class="g-eyes"><ellipse cx="47" cy="58" rx="10" ry="12" fill="#fff"/><ellipse cx="76" cy="60" rx="10" ry="12" fill="#fff"/><g class="g-look"><circle cx="47" cy="59" r="5.5" fill="#201b17"/><circle cx="76" cy="61" r="5.5" fill="#201b17"/><circle cx="49" cy="57" r="1.8" fill="#fff"/><circle cx="78" cy="59" r="1.8" fill="#fff"/></g></g>
<path d="M52 78Q61 87 72 79" fill="none" stroke="#8c3f5b" stroke-width="3.5" stroke-linecap="round"/><circle cx="35" cy="73" r="6" fill="#ee8fab" opacity=".7"/><circle cx="88" cy="76" r="6" fill="#ee8fab" opacity=".7"/></g>
<g fill="#f7c9d6" stroke="#e59ab1" stroke-width="2"><ellipse cx="108" cy="48" rx="10" ry="8"/><ellipse cx="106" cy="92" rx="10" ry="8"/></g></svg></button>
<div id="lumi-teaser">Coucou ! Écris-moi ✎</div><button type="button" id="lumi-hide" aria-label="Masquer Gouache">×</button><button type="button" id="lumi-show" hidden>✎ Gouache</button>
<section id="lumi-panel" aria-label="Discussion avec Gouache" hidden><header><div><strong>Gouache</strong><small>Guide automatique de la galerie</small></div><button type="button" id="lumi-close" aria-label="Fermer">×</button></header><div id="lumi-messages" aria-live="polite"></div><div id="lumi-chips"></div><label class="lumi-history-consent"><input id="lumi-history-optin" type="checkbox"><span>J’accepte l’enregistrement de cet échange pour l’historique HEAVARIA, consultable par l’administration. Sans accord, la discussion reste temporaire.</span></label><form id="lumi-form"><input id="lumi-input" maxlength="300" autocomplete="off" placeholder="Écris-moi…" aria-label="Ton message"><button aria-label="Envoyer">➤</button></form></section>`;
document.body.append(root);
const $=id=>root.querySelector('#'+id),panel=$('lumi-panel'),box=$('lumi-messages'),input=$('lumi-input'),chips=$('lumi-chips'),peek=$('lumi-peek');
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const works=()=>(window.HEAVARIA_WORKS||[]).filter(w=>w.status!=='masque'&&w.status!=='masquee');
// tolère une faute de frappe
function near(a,b){if(a===b)return true;if(a.length<4||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,miss=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++miss>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return miss+(a.length-i)+(b.length-j)<=1}
const has=(words,list)=>list.split(' ').some(k=>words.some(w=>near(w,k)));
let last=null;
const find=words=>works().map(w=>({w,n:norm(w.name).split(' ').filter(t=>t.length>2&&!['the','les','des'].includes(t)).filter(t=>words.some(x=>near(x,t))).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)[0]?.w;
const open=w=>['Ouvrir « '+w.name+' »',()=>{panel.hidden=true;openLightbox(w)}];
const go=(label,id)=>[label,()=>{panel.hidden=true;document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}];
const press=(label,selector)=>[label,()=>{panel.hidden=true;document.querySelector(selector)?.click()}];
const contact=['Contacter HEAVARIA ↗',()=>window.open(CONTACT,'_blank','noopener')];
const themes=[['fleur fleurs floral nature jardin','fleur flor pot invasion rose'],['mer bleu ocean eau ciel','azur blue bleu mer ciel eau'],['nuit sombre etoiles lune','nuit night etoile lune'],['voyage pays japon maroc paysage montagne','fuji marrakech porte mont'],['doux douce calme apaisant rose pastel','rose doux fleur azur']];
const about=w=>'« '+w.name+' » — '+(w.description||'Sa description arrive bientôt.')+(w.dimensions?'\nDimensions : '+w.dimensions+'.':'');
function answer(q){
 const words=norm(q).split(' '),named=find(words),w=named||last;
 if(has(words,'acheter achat prix combien coute vendre vente commander commande reserver'))return['Ici, c’est une exposition : on admire, rien ne s’achète sur le site. Pour toute question sur une toile, écris directement à HEAVARIA.',[contact]];
 if(has(words,'taille dimension dimensions format mesure grand'))return w?[w.dimensions?'« '+w.name+' » mesure '+w.dimensions+'.':'Les dimensions de « '+w.name+' » ne sont pas encore indiquées.',[open(w),contact]]:['De quelle toile veux-tu les dimensions ? Donne-moi son nom.',[]];
 if(named){last=named;return[about(named),[open(named)]]}
 for(const [ask,match] of themes)if(has(words,ask)){const list=works().filter(a=>match.split(' ').some(k=>norm(a.name+' '+a.description).includes(k))).slice(0,3);if(list.length){last=list[0];return['Ça devrait te plaire :',list.map(open)]}}
 if(has(words,'combien nombre liste toutes toiles tableaux oeuvres oeuvre galerie collection'))return['La galerie présente '+works().length+' œuvres : '+works().map(a=>a.name).join(', ')+'.',[go('Voir la galerie','galerie')]];
 if(has(words,'surprends hasard choisis choisir conseil conseille montre prefere')){const l=works();if(l.length){last=l[Math.floor(Math.random()*l.length)];return['Je te propose « '+last.name+' ».',[open(last)]]}}
 if(has(words,'musee visite visiter immersion'))return['Le musée immersif t’attend.',[press('Visiter le musée','#museumLaunch'),go('Aller à l’accueil','accueil')]];
 if(has(words,'passeport quete quetes cadeau bon tampon reduction recompense'))return['Ton passeport t’attend : relève les quêtes, et le cadeau au bout de la frise finira par s’ouvrir…',[go('Voir mon passeport','passeport')]];
 if(has(words,'sombre nocturne nuit theme clair')&&has(words,'mode theme'))return['Je change l’ambiance ?',[press('Basculer jour / nuit','#nightModeToggle')]];
 if(has(words,'musique chanson playlist ecouter'))return['Ce sont les morceaux écoutés pendant les séances de peinture.',[press('Écouter','#musicPlay')]];
 if(has(words,'artiste peintre histoire createur creatrice qui'))return['HEAVARIA est portée par une jeune créatrice : des instants, des lieux et des émotions peints à la main. Sa démarche est racontée dans « Mon histoire ».',[go('Lire l’histoire','histoire')]];
 if(has(words,'contact contacter instagram tiktok mail reseaux ecrire'))return['Tous les réseaux de HEAVARIA sont réunis ici.',[contact]];
 if(has(words,'favori favoris coeur'))return['Ouvre une œuvre puis touche « Ajouter aux favoris » pour la retrouver.',w?[open(w)]:[]];
 if(has(words,'entretien nettoyer nettoyage conserver proteger'))return['Évite l’humidité et le soleil direct, et dépoussière avec un chiffon doux et sec, sans frotter.',[]];
 if(has(words,'bonjour salut coucou hello bonsoir'))return['Coucou ! Parle-moi de ce que tu aimes (fleurs, mer, voyage…) et je te trouve une toile.',[]];
 if(has(words,'merci super genial beau magnifique'))return['Avec plaisir ! Bonne visite 🌷',[]];
 return['Je ne sais pas encore répondre à ça, et je préfère ne rien inventer. HEAVARIA pourra te renseigner.',[contact]];
}
let conv;try{conv=sessionStorage.getItem('heavaria_lumi_conversation')||crypto.randomUUID();sessionStorage.setItem('heavaria_lumi_conversation',conv)}catch{conv=crypto.randomUUID()}
let client;async function save(role,content){const cfg=window.HEAVARIA_CONFIG||{};if(!$('lumi-history-optin').checked||!window.supabase||!cfg.url)return;try{client||=window.supabase.createClient(cfg.url,cfg.anonKey);await client.from('lumi_messages').insert({conversation_id:conv,role,content:String(content).slice(0,700)})}catch(e){console.warn('Historique indisponible',e)}}
function add(text,who,actions=[]){if(box.childElementCount)save(who,text);const m=document.createElement('div');m.className='lumi-msg '+who;m.textContent=text;for(const [label,fn] of actions){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;m.append(b)}box.append(m);box.scrollTop=box.scrollHeight}
function send(q){q=q.trim();if(!q)return;add(q,'user');input.value='';setTimeout(()=>{const [t,a]=answer(q);add(t,'bot',a)},350)}
$('lumi-form').onsubmit=e=>{e.preventDefault();send(input.value)};
['Surprends-moi','J’aime les fleurs','La mer','Qui est l’artiste ?'].forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>send(t);chips.append(b)});
add('Coucou, moi c’est Gouache ! Demande-moi une toile, une ambiance ou le chemin du musée.','bot');
peek.onclick=()=>{panel.hidden=!panel.hidden;$('lumi-teaser').hidden=true;if(!panel.hidden)input.focus()};
$('lumi-close').onclick=()=>panel.hidden=true;document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.hidden=true});
const hide=h=>{panel.hidden=true;root.classList.toggle('g-off',h);$('lumi-show').hidden=!h};$('lumi-hide').onclick=()=>hide(true);$('lumi-show').onclick=()=>hide(false);
setTimeout(()=>$('lumi-teaser').hidden=true,8000);
const look=root.querySelector('.g-look');addEventListener('pointermove',e=>{const r=peek.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y)||1;look.style.transform='translate('+(x/d*3.5)+'px,'+(y/d*4)+'px)'});
})();
