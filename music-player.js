(()=> {
 const root=document.getElementById('heavariaMusic');if(!root)return;
 const audio=new Audio();audio.preload='metadata';
 const tracks=[
  {title:'Mac Miller — Congratulations',artist:'Mac Miller',src:'/heavaria/audio/congratulations.mp3',loop:true},
  {title:'Ambiance du Louvre',artist:'Whispers, footsteps · extrait',src:'/heavaria/audio/louvre-extrait-heavaria.mp3',loop:true},
  {title:'Daniel Caesar — Who Knows',artist:'Daniel Caesar',src:'/heavaria/audio/daniel-caesar-who-knows/Daniel%20Caesar%20-%20Who%20Knows%20(Lyrics).mp3',loop:true},
  {title:"Drake — Yebba's Heartbreak",artist:'Drake',src:'/heavaria/audio/drake-yebbas-heartbreak/Drake%20-%20Yebba%E2%80%99s%20Heartbreak%20(Audio).mp3',loop:true}
 ];
 const select=root.querySelector('#musicTrack'),play=root.querySelector('#musicPlay'),stop=root.querySelector('#musicStop'),volume=root.querySelector('#musicVolume'),toggle=root.querySelector('#musicCollapse'),panel=root.querySelector('.music-controls'),status=root.querySelector('#musicStatus'),head=root.querySelector('.music-head');
 tracks.forEach((t,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=t.title;select.append(o)});
 function load(i){const t=tracks[i];audio.pause();audio.src=t.src;audio.loop=t.loop;audio.load();status.textContent=t.artist;play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')}
 select.addEventListener('change',()=>load(Number(select.value)));
 play.addEventListener('click',async()=>{if(audio.paused){try{await audio.play();play.textContent='Pause Ⅱ';play.setAttribute('aria-pressed','true')}catch{status.textContent='Lecture impossible : fichier audio introuvable ou bloqué.'}}else{audio.pause();play.textContent='Reprendre ♫';play.setAttribute('aria-pressed','false')}});
 stop.addEventListener('click',()=>{audio.pause();audio.currentTime=0;play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')});
 volume.addEventListener('input',()=>audio.volume=Number(volume.value));audio.volume=Number(volume.value);
 audio.addEventListener('ended',()=>{play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')});
 audio.addEventListener('error',()=>{status.textContent='Fichier audio indisponible : vérifie son emplacement.'});
 toggle.addEventListener('click',()=>{const collapsed=root.classList.toggle('is-collapsed');panel.hidden=collapsed;toggle.textContent=collapsed?'♫':'Réduire −';toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'Ouvrir le lecteur musical':'Réduire le lecteur musical')});
 // Le lecteur arrive seulement après la fin de l'écran d'accueil.
 window.setTimeout(()=>root.classList.add('music-ready'),2100);
 // Aucun lecteur flottant pendant la visite immersive du musée.
 const museum=document.getElementById('museumExperience');
 if(museum){const syncMuseum=()=>root.classList.toggle('museum-active',museum.classList.contains('open'));new MutationObserver(syncMuseum).observe(museum,{attributes:true,attributeFilter:['class']});syncMuseum()}
 // Déplacement par glisser-déposer depuis l'en-tête (sans gêner le bouton réduire).
 let drag=null;
 head.style.touchAction='none';
 head.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  const r=root.getBoundingClientRect();
  drag={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};
  head.setPointerCapture(e.pointerId);
  root.classList.add('is-dragging');
 });
 head.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const w=root.offsetWidth,h=root.offsetHeight;
  const left=Math.max(8,Math.min(window.innerWidth-w-8,e.clientX-drag.dx));
  const top=Math.max(8,Math.min(window.innerHeight-h-8,e.clientY-drag.dy));
  root.style.left=left+'px';root.style.top=top+'px';root.style.right='auto';root.style.bottom='auto';
 });
 const endDrag=e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;root.classList.remove('is-dragging')};
 head.addEventListener('pointerup',endDrag);head.addEventListener('pointercancel',endDrag);
 window.addEventListener('resize',()=>{if(!root.style.left)return;const r=root.getBoundingClientRect();root.style.left=Math.max(8,Math.min(window.innerWidth-r.width-8,r.left))+'px';root.style.top=Math.max(8,Math.min(window.innerHeight-r.height-8,r.top))+'px'});
 load(0);
})();