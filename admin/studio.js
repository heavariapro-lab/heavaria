// HEAVARIA — onglets rangés, atelier peinture, signature et carte professionnelle
(()=>{
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;if(t==='button')e.type='button';return e};
const api=()=>window.HEAVARIA_ADMIN,$=id=>document.getElementById(id);
const store=(k,v)=>{const a=api();if(!a?.ready){alert('Données en cours de chargement, réessaie dans un instant.');return false}a.data.extras||={sessions:[],courses:[]};a.data.extras[k]=v;a.save();return true};
const read=k=>api()?.data?.extras?.[k];

// Une seule famille d’onglets ouverte à la fois
const groups=[...document.querySelectorAll('.workspace .tab-group')];
const show=g=>groups.forEach(x=>x.classList.toggle('folded',x!==g));
groups.forEach(g=>{const h=g.firstElementChild;if(!h||h.matches('.tab'))return;h.classList.add('fold-title');h.tabIndex=0;h.onclick=()=>show(g);h.onkeydown=e=>{if(e.key==='Enter')show(g)}});
if(groups.length){show(groups.find(g=>g.querySelector('.tab.active'))||groups[0]);document.addEventListener('click',e=>{const t=e.target.closest('.workspace .tab');if(t)show(t.closest('.tab-group'))})}
// Sections longues repliables
document.querySelectorAll('.jour h3').forEach((h,i)=>{if(!i)return;const s=h.parentElement;s.classList.add('shut');h.classList.add('fold-title');h.onclick=()=>s.classList.toggle('shut')});

const full=(cls,title)=>{const d=make('dialog','studio '+cls),x=make('button','studio-x','Fermer ×');x.onclick=()=>d.close();d.append(x,make('h2','',title));document.body.append(d);return d};
const button=(p,label,fn)=>{const b=make('button','jour-save',label);b.onclick=fn;p.append(b);return b};

// Atelier peinture
const at=full('paint','Atelier peinture'),mode=make('select'),mins=make('input'),time=make('div','big'),bar=make('div','bar'),insp=make('div','insp'),theme=make('p'),frame=make('div');
mode.add(new Option('Minuteur','down'));mode.add(new Option('Chrono','up'));mode.setAttribute('aria-label','Mode');mins.type='number';mins.min=1;mins.max=600;mins.value=45;mins.setAttribute('aria-label','Durée en minutes');
let on=false,base=0,since=0;
const elapsed=()=>base+(on?Date.now()-since:0);
const paint=()=>{const total=(+mins.value||1)*6e4;let ms=mode.value==='down'?Math.max(0,total-elapsed()):elapsed();const s=Math.ceil(ms/1000-(mode.value==='up'?.999:0));time.textContent=[s/3600,s/60%60,s%60].map(v=>String(Math.floor(Math.max(0,v))).padStart(2,'0')).join(':');
 if(on&&mode.value==='down'&&!ms){toggle();time.textContent='Terminé !';try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g).connect(a.destination);g.gain.value=.15;o.frequency.value=660;o.start();o.stop(a.currentTime+1)}catch{}}};
function toggle(){if(on){base=elapsed();on=false}else{since=Date.now();on=true}go.textContent=on?'Pause':'Démarrer';insp.hidden=on}
const reset=()=>{if(on)toggle();base=0;paint()};
bar.append(mode,mins);const go=button(bar,'Démarrer',toggle);button(bar,'Remettre à zéro',reset);mode.onchange=()=>{mins.hidden=mode.value==='up';reset()};mins.oninput=reset;
const scenes=[['sakura','Fuji aux cerisiers'],['couchant','Coucher de soleil'],['nuit','Nuit aux lucioles'],['pluie','Jour de pluie'],['gif','Mon GIF']],bg=make('select'),layer=make('div','decor'),gif=make('input');
bg.setAttribute('aria-label','Fond animé');scenes.forEach(([v,l])=>bg.add(new Option(l,v)));gif.placeholder='Lien de ton GIF (se termine par .gif)';
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
function scene(){gif.hidden=bg.value!=='gif';layer.textContent='';if(bg.value==='gif'&&gif.value){const i=make('img');i.alt='';i.referrerPolicy='no-referrer';i.src=gif.value;i.onerror=()=>{layer.innerHTML=window.HEAVARIA_DECOR('sakura');gif.value='';gif.placeholder='Ce lien n’affiche pas d’image : copie « l’adresse de l’image »'};layer.append(i)}else layer.innerHTML=window.HEAVARIA_DECOR(bg.value)}
bg.onchange=()=>{pref('heavaria_scene',bg.value);scene()};gif.onchange=()=>{pref('heavaria_gif',gif.value.trim());scene()};bar.append(bg,gif);
const gifs=make('a','jour-save','Trouver un GIF ↗');gifs.href='https://giphy.com/search/anime-landscape-japan';gifs.target='_blank';gifs.rel='noopener';bar.append(gifs);
gif.value=pref('heavaria_gif')||'';const saved=pref('heavaria_scene');bg.value=scenes.some(x=>x[0]===saved)?saved:'sakura';at.prepend(layer);scene();
const ideas=['painting cerisiers japonais acrylique','painting coucher de soleil mer acrylique','painting porte bleue grecque','painting champ de lavande','painting nuit étoilée paysage','painting fleurs texture relief','painting montagne minimaliste','painting ruelle méditerranéenne'];let n=Math.floor(Math.random()*ideas.length);
const link=make('a','jour-save','Voir sur Pinterest ↗');link.target='_blank';link.rel='noopener';
const next=()=>{const q=ideas[n++%ideas.length];theme.textContent='Idée : '+q.replace('painting ','');link.href='https://www.pinterest.com/search/pins/?q='+encodeURIComponent(q)};next();setInterval(()=>{if(at.open&&!on)next()},9000);
const board=make('input'),note=make('p');board.placeholder='Colle un lien : image, épingle ou tableau Pinterest';
const links=()=>read('links')||(read('pinterest')?[read('pinterest')]:[]);
function embed(){const list=links();frame.textContent='';frame.className='gallery';list.forEach((url,i)=>{const card=make('figure'),del=make('button','','×');del.title='Retirer';del.onclick=()=>{if(store('links',list.filter((_,j)=>j!==i)))embed()};
 const pin=url.match(/pinterest\.[a-z.]+\/pin\/(?:[^/]*--)?(\d+)/);
 if(pin){const f=make('iframe');f.src='https://assets.pinterest.com/ext/embed.html?id='+pin[1];f.title='Épingle Pinterest';card.append(f)}
 else if(/pinterest\.[a-z.]+\/[^/]+\/[^/]+/.test(url)){const a=make('a');a.href=url;a.dataset.pinDo='embedBoard';a.dataset.pinBoardWidth='600';a.dataset.pinScaleHeight='300';card.append(a);$('pinit')?.remove();delete window.PinUtils;setTimeout(()=>{const sc=make('script');sc.id='pinit';sc.src='https://assets.pinterest.com/js/pinit.js';document.body.append(sc)})}
 else{const im=make('img');im.alt='Inspiration';im.referrerPolicy='no-referrer';im.src=url;im.onerror=()=>{im.replaceWith(make('p','','Ce lien ne donne pas d’image. Appuie longuement (ou clic droit) sur l’image → « Copier l’adresse de l’image ».'))};card.append(im)}
 card.append(del);frame.append(card)})}
board.onchange=()=>{const u=board.value.trim();note.textContent='';if(!u)return;if(/\/\/pin\.it\//.test(u)){note.textContent='Les liens courts pin.it ne s’affichent pas. Ouvre-le, puis copie l’adresse complète (…/pin/123…).';return}if(!u.startsWith('https://')){note.textContent='Le lien doit commencer par https://';return}if(store('links',[u,...links().filter(x=>x!==u)].slice(0,12))){board.value='';embed()}};
insp.append(theme,link,board,note,frame);
at.append(time,bar,insp);paint();setInterval(()=>{if(on)paint()},250);

// Signature dessinée pour les certificats
const sg=full('plain','Ma signature'),cv=make('canvas'),g=cv.getContext('2d');cv.width=900;cv.height=300;sg.append(make('p','','Signe avec ton doigt ou la souris.'),cv);
let prev=null;const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*300/r.height]};
cv.onpointerdown=e=>{prev=pos(e);cv.setPointerCapture(e.pointerId)};cv.onpointerup=()=>prev=null;cv.onpointermove=e=>{if(!prev)return;const p=pos(e),d=Math.hypot(p[0]-prev[0],p[1]-prev[1]);g.strokeStyle='#1d2450';g.lineCap='round';g.lineWidth=Math.max(2.5,7-d/9);g.beginPath();g.moveTo(...prev);g.lineTo(...p);g.stroke();prev=p};
const apply=()=>{const src=read('signature'),img=document.querySelector('.cert-signature');if(src&&img&&img.src!==src){img.src=src;img.classList.add('drawn')}};
button(sg,'Effacer',()=>g.clearRect(0,0,900,300));button(sg,'Enregistrer',()=>{if(!g.getImageData(0,0,900,300).data.some(Boolean)){alert('Dessine d’abord ta signature.');return}if(store('signature',cv.toDataURL('image/png'))){apply();sg.close()}});setInterval(apply,2000);

// Carte professionnelle
const cd=full('plain','Ma carte professionnelle'),form=make('div','cardform'),cards=make('div','bizwrap'),front=make('div','biz front'),back=make('div','biz back');
const fields={name:['Prénom et nom','Inès'],job:['Activité','Artiste peintre'],mail:['E-mail',''],phone:['Téléphone',''],insta:['Instagram','@heavaria.fr']};
const inputs={};for(const [k,[label,def]] of Object.entries(fields)){const i=make('input');i.placeholder=label;i.setAttribute('aria-label',label);i.value=def;inputs[k]=i;i.oninput=draw;form.append(i)}
function draw(){front.textContent='';back.textContent='';front.append(make('b','','H'),make('strong','','HEAVARIA'),make('span','','ART · ATELIER · CRÉATION'));
 const info=make('div');info.append(make('strong','',inputs.name.value),make('span','',inputs.job.value),...['mail','phone','insta'].map(k=>make('p','',inputs[k].value)));
 const qr=make('img');qr.alt='QR code de la galerie';qr.src='https://api.qrserver.com/v1/create-qr-code/?size=300x300&data='+encodeURIComponent(new URL('../',location.href).href);back.append(info,qr)}
cards.append(front,back);cd.append(form,cards);button(cd,'Enregistrer',()=>store('card',Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value]))));button(cd,'Imprimer / PDF',()=>window.print());

const dock=make('div','studio-dock');document.body.append(dock);
button(dock,'🎨 Peindre',()=>{at.showModal();embed()});button(dock,'✒ Signature',()=>sg.showModal());button(dock,'▣ Ma carte',()=>{const s=read('card');if(s)for(const k in inputs)inputs[k].value=s[k]??inputs[k].value;draw();cd.showModal()});
const lock=()=>dock.hidden=!$('page')?.offsetParent;lock();setInterval(lock,800);
})();
