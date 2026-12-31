// HEAVARIA — boîte à outils créative (données ajoutées sous data.extras, synchronisées)
(()=>{
const anchor=document.querySelector('.jour'),api=()=>window.HEAVARIA_ADMIN;if(!anchor)return;
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;if(t==='button')e.type='button';return e};
const sec=make('section','jour'),grid=make('div','jour-cols');sec.append(make('div','eyebrow','CRÉER, PARTAGER, S’ORGANISER'),make('h3','','Ma boîte à idées.'),grid);anchor.after(sec);
const card=name=>{const c=make('article','statbox boite');c.append(make('span','',name));grid.append(c);return c};
const btn=(c,label,fn)=>{const b=make('button','jour-save',label);b.onclick=fn;c.append(b);return b};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const copy=async(text,b)=>{const old=b.textContent;try{await navigator.clipboard.writeText(text);b.textContent='Copié ✓'}catch{b.textContent='Sélectionne le texte'}setTimeout(()=>b.textContent=old,1500)};
const extras=()=>{if(!api()?.ready){alert('Données en cours de chargement, réessaie dans un instant.');return null}const d=api().data;d.extras||={sessions:[],courses:[]};return d.extras};
const select=(c,label)=>{const s=make('select');s.setAttribute('aria-label',label);c.append(s);return s};
const area=(c,label)=>{const t=make('textarea');t.rows=5;t.setAttribute('aria-label',label);c.append(t);return t};

// 1. Chrono d’atelier
const chrono=card('Chrono d’atelier'),toile=make('input'),clock=make('strong','','00:00:00');toile.placeholder='Quelle toile ?';chrono.append(toile,clock);
const CK='heavaria_chrono';let run=null;try{run=JSON.parse(localStorage.getItem(CK))}catch{}
const go=btn(chrono,'Démarrer',()=>{const x=extras();if(!x)return;if(!run){run={start:Date.now(),name:toile.value.trim()||'Sans titre'}}else{x.sessions.push({name:run.name,min:Math.round((Date.now()-run.start)/6e4),date:new Date().toISOString()});api().save();run=null}localStorage.setItem(CK,JSON.stringify(run));draw()});
const totals=make('p');chrono.append(totals);

// Spotify — raccourcis application et lecteur web (sans contrôle API)
const spotify=card('Spotify'),spotifyHead=make('div','spotify-head');
spotifyHead.style.cssText='display:flex;align-items:center;gap:12px;margin:8px 0 14px';
const spotifyLogo=make('div','spotify-logo','●');spotifyLogo.style.cssText='display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#1DB954;color:#071b0d;font-size:27px;font-weight:900;box-shadow:0 4px 12px #1db95433';
const spotifyInfo=make('div');spotifyInfo.append(make('strong','','Spotify'),make('small','','Ouvre ta musique dans Spotify.'));spotifyInfo.lastChild.style.cssText='display:block;color:#777;margin-top:3px';
spotifyHead.append(spotifyLogo,spotifyInfo);spotify.append(spotifyHead);
const spotifyButtons=make('div','spotify-actions');spotifyButtons.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
const appBtn=make('button','jour-save','Ouvrir l’application');appBtn.onclick=()=>{window.location.href='spotify:'};spotifyButtons.append(appBtn);
const webBtn=make('button','jour-save','Ouvrir Spotify Web');webBtn.onclick=()=>window.open('https://open.spotify.com/','_blank','noopener,noreferrer');spotifyButtons.append(webBtn);
spotify.append(spotifyButtons,make('small','','Les commandes de lecture se font dans Spotify avec ton compte actuel.'));spotify.lastChild.style.cssText='display:block;color:#777;line-height:1.5';
 
// 2. Liste de matériel
const list=card('Matériel à racheter'),item=make('input'),ul=make('div');item.placeholder='Ex. blanc de titane';list.append(item);
const add=()=>{const x=extras();if(!x||!item.value.trim())return;x.courses.push(item.value.trim());item.value='';api().save();draw(true)};btn(list,'Ajouter',add);item.onkeydown=e=>{if(e.key==='Enter')add()};list.append(ul);

// 3. Légende pour les réseaux
const leg=card('Légende Instagram / TikTok'),lw=select(leg,'Œuvre'),lt=area(leg,'Légende proposée');
const write=()=>{const n=lw.value;lt.value=pick([`✨ « ${n} » vient de rejoindre la galerie. Quel détail vois-tu en premier ?`,`Derrière « ${n} », des heures de pinceau et beaucoup de patience. 🎨`,`Si « ${n} » était une chanson, ce serait laquelle ? Dis-moi en commentaire 👇`,`Un instant figé sur toile : « ${n} ». Enregistre si elle t’apaise.`])+'\n\n#HEAVARIA #peinture #acrylique #artistefrancais #faitmain'};
btn(leg,'Autre idée',write);const lc=btn(leg,'Copier',()=>copy(lt.value,lc));lw.onchange=write;

// 4. Palette d’une toile
const pal=card('Palette d’une œuvre'),ps=select(pal,'Œuvre'),sw=make('div','swatches');pal.append(sw,make('small','','Touche une couleur pour la copier.'));
function palette(){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{sw.textContent='';try{const c=make('canvas');c.width=c.height=60;const g=c.getContext('2d');g.drawImage(im,0,0,60,60);const px=g.getImageData(0,0,60,60).data,seen=new Map();
for(let i=0;i<px.length;i+=4){const k=[px[i],px[i+1],px[i+2]].map(v=>v>>5).join();const s=seen.get(k)||[0,0,0,0];s[0]+=px[i];s[1]+=px[i+1];s[2]+=px[i+2];s[3]++;seen.set(k,s)}
const chosen=[];for(const s of [...seen.values()].sort((a,b)=>b[3]-a[3])){const col=s.slice(0,3).map(v=>Math.round(v/s[3]));if(chosen.every(o=>Math.hypot(...o.map((v,i)=>v-col[i]))>55))chosen.push(col);if(chosen.length===6)break}
for(const col of chosen){const hex='#'+col.map(v=>v.toString(16).padStart(2,'0')).join('');const b=make('button','',hex);b.style.background=hex;b.onclick=()=>copy(hex,b);sw.append(b)}}catch{sw.textContent='Palette indisponible pour cette image.'}};im.onerror=()=>sw.textContent='Image introuvable.';im.src=ps.value}
ps.onchange=palette;

// 5. Défi créatif
const defi=card('Défi créatif'),dt=make('p');defi.append(dt);
const challenge=()=>dt.textContent='Peins '+pick(['une fenêtre','un marché','une mer','un jardin','une ruelle','un portrait sans visage','un souvenir d’enfance'])+', '+pick(['à l’heure dorée','sous la pluie','en pleine nuit','au printemps','vu d’en haut'])+', avec '+pick(['trois couleurs seulement','uniquement des bleus','un seul pinceau large','une touche de doré'])+'.';
btn(defi,'Nouveau défi',challenge);challenge();

// 6. Message de relance
const rel=card('Message client'),rs=select(rel,'Commande'),rt=area(rel,'Message proposé');
const orders=()=>api()?.orders?.orders||[];
const message=()=>{const o=orders()[rs.value];if(!o){rt.value='';return}const rest=(Number(o.price)||0)-(Number(o.paidAmount)||0);rt.value=`Coucou ${o.firstName||''} ! Des nouvelles de ta toile « ${o.artName||'ta commande'} » : statut « ${o.status||'en cours'} ».${rest>0?` Il reste ${rest.toFixed(2).replace('.',',')} € à régler.`:''} Dis-moi quand tu es disponible 😊\nHEAVARIA`};
rs.onchange=message;const rc=btn(rel,'Copier le message',()=>copy(rt.value,rc));

let sig='';
function draw(force){
 go.textContent=run?'Terminer la séance':'Démarrer';toile.disabled=!!run;if(run)toile.value=run.name;
 const x=api()?.data?.extras||{sessions:[],courses:[]},now=JSON.stringify([x,orders()]);if(now===sig&&!force)return;sig=now;
 const per={};x.sessions.forEach(s=>per[s.name]=(per[s.name]||0)+s.min);totals.textContent=Object.entries(per).slice(-4).map(([n,m])=>n+' : '+Math.floor(m/60)+' h '+m%60+' min').join(' · ')||'Aucune séance enregistrée.';
 ul.textContent='';x.courses.forEach((t,i)=>{const b=make('button','chip',t+' ✓');b.title='Retirer';b.onclick=()=>{const e=extras();if(!e)return;e.courses.splice(i,1);api().save();draw(true)};ul.append(b)});
 rs.textContent='';orders().forEach((o,i)=>rs.add(new Option((o.firstName||'Client')+' — '+(o.artName||'commande'),i)));message();
}
setInterval(()=>{if(run){const s=Math.floor((Date.now()-run.start)/1000);clock.textContent=[s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')}else clock.textContent='00:00:00'},1000);
draw();setInterval(draw,3000);
supabaseClient.from('artworks').select('name,image_url').eq('published',true).order('position').then(({data})=>{(data||[]).forEach(w=>{lw.add(new Option(w.name,w.name));ps.add(new Option(w.name,new URL(w.image_url,new URL('../',location.href)).href))});if(data?.length){write();palette()}});
})();
