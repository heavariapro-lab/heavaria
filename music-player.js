(()=>{
 const root=document.getElementById('heavariaMusic');if(!root)return;
 const audio=new Audio();audio.preload='metadata';
 const tracks=[{title:'Mac Miller — Congratulations',artist:'Mac Miller',src:'/heavaria/audio/congratulations.mp3',loop:true},{title:'Ambiance du Louvre',artist:'Whispers, footsteps · extrait',src:'/heavaria/audio/louvre-extrait-heavaria.mp3',loop:true}];
 const select=root.querySelector('#musicTrack'),play=root.querySelector('#musicPlay'),stop=root.querySelector('#musicStop'),volume=root.querySelector('#musicVolume'),toggle=root.querySelector('#musicCollapse'),panel=root.querySelector('.music-controls'),status=root.querySelector('#musicStatus');
 tracks.forEach((t,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=t.title;select.append(o)});let current=0;
 function load(i){current=i;const t=tracks[i];audio.pause();audio.src=t.src;audio.loop=t.loop;audio.load();status.textContent=t.artist;play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')}
 select.addEventListener('change',()=>load(Number(select.value)));
 play.addEventListener('click',async()=>{if(audio.paused){try{await audio.play();play.textContent='Pause Ⅱ';play.setAttribute('aria-pressed','true')}catch{status.textContent='Lecture impossible : fichier audio introuvable ou bloqué.'}}else{audio.pause();play.textContent='Reprendre ♫';play.setAttribute('aria-pressed','false')}});
 stop.addEventListener('click',()=>{audio.pause();audio.currentTime=0;play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')});
 volume.addEventListener('input',()=>audio.volume=Number(volume.value));audio.volume=Number(volume.value);
 audio.addEventListener('ended',()=>{play.textContent='Écouter ♫';play.setAttribute('aria-pressed','false')});
 audio.addEventListener('error',()=>{status.textContent='Fichier audio indisponible : vérifie son emplacement.'});
 toggle.addEventListener('click',()=>{const closed=panel.hidden;panel.hidden=!closed;toggle.textContent=closed?'Réduire −':'Musique ♫';toggle.setAttribute('aria-expanded',String(closed))});load(0);
})();
