(()=> {
const $=id=>document.getElementById(id);
const root=$('museumExperience'),intro=$('museumIntro'),hall=$('museumHall'),finale=$('museumFinale'),modal=$('museumArtModal');
if(!root||!hall)return;
let THREE,controls,renderer,scene,camera,raf=0,active=false,locked=false,runToken=0,works=[],paintings=[],selected=null,receptionist=null,recLeftArm=null,recRightArm=null,ticketMesh=null,receptionHuman=null,receptionistTyping=false,receptionAudio=null,receptionAudioRun=0;
let move={f:0,b:0,l:0,r:0},yawTouch=0,pitchTouch=0,lastTouch=null,clock,musicAudio=null,ambienceAudio=null,isSeated=false,guideButton=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const usable=a=>(a||[]).filter(w=>w&&w.image&&w.status!=='masque'&&w.status!=='masquee');
function playReceptionAudio(start,end,fallbackText=''){
 if(!receptionAudio){receptionAudio=new Audio('audio/receptionniste.mp3.mp3');receptionAudio.preload='auto'}
 const audio=receptionAudio,run=++receptionAudioRun;
 const fallback=()=>{if(run===receptionAudioRun&&fallbackText)speakFrenchNaturally(fallbackText,{rate:.96,pitch:1.04,volume:1})};
 audio.pause();audio.ontimeupdate=null;
 const begin=()=>{if(run!==receptionAudioRun)return;try{audio.currentTime=start}catch(e){}audio.ontimeupdate=()=>{if(run===receptionAudioRun&&audio.currentTime>=end){audio.pause();audio.ontimeupdate=null}};audio.play().catch(err=>{console.warn('Audio réceptionniste indisponible :',err);fallback()})};
 audio.onerror=()=>{console.warn('Fichier audio de la réceptionniste introuvable ou illisible.');fallback()};
 if(audio.readyState>=1)begin();else audio.addEventListener('loadedmetadata',begin,{once:true});
}
function stopMuseumAudio(){[musicAudio,ambienceAudio,receptionAudio,window.heavariaPrinterAudio].forEach(a=>{if(a){a.pause();a.currentTime=0}});receptionAudioRun++;if('speechSynthesis'in window)window.speechSynthesis.cancel()}
function speakFrenchNaturally(text,settings={}){
 if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window))return false;
 const synth=window.speechSynthesis;
 synth.cancel();
 const clean=String(text||'').replace(/\s+/g,' ').replace(/\s+([,.!?;:])/g,'$1').trim();
 if(!clean)return false;
 const utterance=new SpeechSynthesisUtterance(clean);
 utterance.lang='fr-FR';
 utterance.rate=settings.rate??.94;
 utterance.pitch=settings.pitch??1.02;
 utterance.volume=settings.volume??1;
 const chooseVoice=()=>{
  const voices=synth.getVoices().filter(v=>v.lang&&/^fr(-|_)/i.test(v.lang));
  const score=v=>{
   const name=v.name.toLowerCase();
   let n=0;
   if(/(online|natural|neural|premium)/i.test(name))n+=100;
   if(/(denise|hortense|audrey|julie|celine|céline|amelie|amélie|google français|google francais)/i.test(name))n+=45;
   if(/^fr[-_]fr$/i.test(v.lang))n+=25;
   if(/microsoft/i.test(name))n+=8;
   if(/compact|espeak|default/i.test(name))n-=30;
   return n;
  };
  voices.sort((a,b)=>score(b)-score(a));
  if(voices[0])utterance.voice=voices[0];
 };
 chooseVoice();
 if(!utterance.voice){
  const onVoices=()=>{chooseVoice();if(!utterance.voice){const fallback=synth.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith('fr'));if(fallback)utterance.voice=fallback;}};
  synth.addEventListener('voiceschanged',onVoices,{once:true});
 }
 synth.speak(utterance);
 return true;
}
function guideNarration(work){
 if(!work)return;
 const status=$('museumAudioStatus');
 const clean=value=>String(value||'').replace(/\s+/g,' ').trim();
 const title=clean(work.name)||"une œuvre HEAVARIA";
 const description=clean(work.description)||"Prenez le temps d’observer les couleurs, les détails et l’atmosphère de cette création.";
 const dimensions=clean(work.dimensions);
 const narration="Bienvenue. Vous découvrez "+title+". "+description+(dimensions?" Cette œuvre mesure "+dimensions+".":"")+" Prenez encore quelques instants pour la contempler.";
 if(status)status.textContent="Préparation de l’audioguide…";
 if(!speakFrenchNaturally(narration,{rate:.91,pitch:1.01,volume:1})&&status)status.textContent="L’audioguide vocal n’est pas disponible sur ce navigateur.";
 else if(status)status.textContent="Audioguide en cours · "+title;
 const synth=window.speechSynthesis;
 if(synth){const current=synth;const finish=()=>{if(status)status.textContent="Fin de l’audioguide · prenez le temps de contempler.";};const check=()=>{if(!current.speaking&&!current.pending)finish();};setTimeout(check,Math.max(1800,narration.length*65));}
}
function addGuideButton(){
 const details=modal.querySelector('div');if(!details||$('museumModalGuide'))return;
 guideButton=document.createElement('button');guideButton.type='button';guideButton.id='museumModalGuide';guideButton.className='museum-modal-guide';guideButton.textContent='▶ Écouter l’audioguide';
 guideButton.addEventListener('click',()=>guideNarration(selected));details.append(guideButton);
}
function close(){stopMuseumAudio();runToken++;active=false;cancelAnimationFrame(raf);if(controls?.isLocked)controls.unlock();root.classList.remove('open','museum-first-person');root.setAttribute('aria-hidden','true');modal.classList.remove('open');document.body.style.overflow='';if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null}}
function showSouvenirTicket(){
 const actions=finale.querySelector('.museum-final-actions');if(!actions||$('museumTicketButton'))return;
 const button=document.createElement('button');button.type='button';button.id='museumTicketButton';button.className='pill museum-ticket-button';button.textContent='✦ Créer mon billet souvenir';
 const ticket=document.createElement('div');ticket.id='museumSouvenirTicket';ticket.className='museum-souvenir-ticket';ticket.hidden=true;
 const now=new Date(),date=now.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),time=now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 const code='HV-'+now.getFullYear()+'-'+String(now.getTime()).slice(-6);
 ticket.innerHTML='<span class="ticket-kicker">HEAVARIA · GALERIE D’ART</span><h3>Billet de visite</h3><p class="ticket-subtitle">Un souvenir de votre passage dans notre univers.</p><div class="ticket-rule"></div><div class="ticket-meta"><span>DATE</span><strong>'+date+'</strong><span>HEURE</span><strong>'+time+'</strong><span>VISITEUR</span><strong>Invité HEAVARIA</strong></div><div class="ticket-code">N° '+code+'</div><p class="ticket-thanks">Merci d’avoir pris le temps de découvrir les œuvres.</p><button type="button" id="museumTicketPrint">Imprimer / Enregistrer en PDF ↗</button>';
 actions.append(button);finale.append(ticket);
 button.addEventListener('click',()=>{ticket.hidden=!ticket.hidden;button.textContent=ticket.hidden?'✦ Créer mon billet souvenir':'Masquer le billet';});
 ticket.querySelector('#museumTicketPrint').addEventListener('click',()=>{const win=window.open('','_blank','width=720,height=760');if(!win)return;win.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Billet souvenir HEAVARIA</title><style>body{margin:0;padding:40px;background:#f4eee2;font-family:Georgia,serif;color:#382b24}.ticket{max-width:520px;margin:40px auto;padding:42px;border:2px solid #b99a62;background:#fffaf0;text-align:center;box-shadow:0 12px 35px #6b543322}.k{letter-spacing:.22em;font:11px Arial;color:#927348}.ticket h1{font-size:38px;font-weight:400;margin:28px 0 8px}.sub{color:#806e5b;font-style:italic}.rule{border-top:1px dashed #b99a62;margin:28px 0}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left}.meta span{font:10px Arial;letter-spacing:.14em;color:#9b8057}.meta strong{display:block;margin-bottom:12px}.code{margin:24px 0;padding:12px;border-top:1px solid #d6c49f;border-bottom:1px solid #d6c49f;letter-spacing:.2em}.thanks{font-style:italic;color:#806e5b}@media print{body{background:white;padding:0}.ticket{box-shadow:none;margin:0 auto}}</style></head><body><main class="ticket"><div class="k">HEAVARIA · GALERIE D’ART</div><h1>Billet de visite</h1><p class="sub">Un souvenir de votre passage dans notre univers.</p><div class="rule"></div><div class="meta"><div><span>DATE</span><strong>'+date+'</strong></div><div><span>HEURE</span><strong>'+time+'</strong></div><div><span>VISITEUR</span><strong>Invité HEAVARIA</strong></div><div><span>COLLECTION</span><strong>Exposition permanente</strong></div></div><div class="code">N° '+code+'</div><p class="thanks">Merci d’avoir pris le temps de découvrir les œuvres.</p></main><script>window.onload=()=>window.print()<\/script></body></html>');win.document.close();});
}
function showDetails(w){if(!w)return;selected=w;addGuideButton();$('museumModalImage').src=w.image;$('museumModalImage').alt=w.name||'Œuvre HEAVARIA';$('museumModalTitle').textContent=w.name||'Œuvre HEAVARIA';$('museumModalDescription').textContent=w.description||'';$('museumModalDimensions').textContent=w.dimensions?'Dimensions : '+w.dimensions:'';modal.classList.add('open');modal.setAttribute('aria-hidden','false');if(controls?.isLocked)controls.unlock()}
function setHint(t){const e=$('museum3dHint');if(e)e.textContent=t}
// Remonter les erreurs du moteur directement dans l'écran du musée au lieu de laisser un écran vide.
window.addEventListener('error',event=>{if(!active)return;const panel=$('museum3dCenter');if(panel){panel.textContent='Le rendu 3D a rencontré une erreur : '+(event.message||'erreur JavaScript')+'. Fermez puis relancez le musée.';panel.classList.remove('hidden')}console.error('Erreur runtime musée:',event.error||event.message)});
window.addEventListener('unhandledrejection',event=>{if(!active)return;const panel=$('museum3dCenter');if(panel){panel.textContent='Un module du musée n’a pas pu se charger : '+(event.reason?.message||String(event.reason)||'erreur inconnue');panel.classList.remove('hidden')}console.error('Promesse rejetée dans le musée:',event.reason)});
function makeOutdoorScreen(geometry,texture,position,rotation={}){const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,depthWrite:false});const screen=new THREE.Mesh(geometry,material);screen.position.copy(position);screen.rotation.set(rotation.x||0,rotation.y||0,rotation.z||0);screen.renderOrder=2;scene.add(screen);return screen}
function buildHUD(){
 hall.classList.add('museum-first-person');
 const stage=document.createElement('div');stage.className='museum-3d-stage';stage.id='museum3dStage';
 stage.innerHTML='<div class="museum3d-top"><span>HEAVARIA · GALERIE IMMERSIVE</span><span id="museum3dRoom">AILE PRINCIPALE</span></div><div class="museum3d-center" id="museum3dCenter">Cliquez pour entrer dans le musée</div><div class="museum3d-crosshair">＋</div><div class="museum3d-seat-hint" id="museum3dSeatHint" hidden>ESPACE DÉTENTE · APPUYEZ SUR E POUR VOUS ASSEOIR</div><div class="museum3d-bottom"><span>WASD / ZQSD · SE DÉPLACER</span><span>SOURIS · REGARDER AUTOUR</span><button type="button" id="museum3dExit">QUITTER LA VISITE</button></div><div class="museum3d-mobile" id="museum3dMobile"><button type="button" id="museum3dSit" class="museum3d-sit" hidden>S’asseoir</button><div class="museum3d-joystick" id="museum3dJoystick" aria-label="Joystick de déplacement"><div class="museum3d-joystick-ring"><div class="museum3d-joystick-knob" id="museum3dJoystickKnob"></div></div></div><span class="museum3d-look-label">Glisse à droite pour regarder</span></div><div class="museum3d-card" id="museum3dCard" hidden><span>ŒUVRE HEAVARIA</span><strong id="museum3dCardTitle"></strong><button type="button" id="museum3dCardOpen">Observer l’œuvre ↗</button><button type="button" id="museum3dGuide">▶ Écouter l’audioguide</button></div>'+"<div class=\"museum-audio-dock\" id=\"museumAudioDock\">\n <button class=\"museum-audio-tab\" id=\"museumAudioTab\" type=\"button\" aria-expanded=\"true\">SON & MUSIQUE <span>⌄</span></button>\n <div class=\"museum-audio-panel\" id=\"museumAudioPanel\">\n  <div class=\"museum-audio-section\"><div class=\"museum-audio-heading\"><strong>Musique</strong><button type=\"button\" id=\"museumMusicMute\" aria-pressed=\"false\">Couper</button></div>\n   <select id=\"museumMusicSelect\" aria-label=\"Choisir une musique\"><option value=\"\">Choisir un morceau</option><option value=\"who-knows\">Daniel Caesar — Who Knows</option><option value=\"yebba\">Drake — Yebba’s Heartbreak</option><option value=\"louvre\">Ambiance du Louvre — Whispers, footsteps</option><option value=\"congratulations\">Mac Miller — Congratulations</option></select>\n   <div class=\"museum-audio-controls\"><button type=\"button\" id=\"museumMusicPlay\">▶ Lire</button><button type=\"button\" id=\"museumMusicPause\">Ⅱ Pause</button></div>\n   <label>Volume musique <input id=\"museumMusicVolume\" type=\"range\" min=\"0\" max=\"1\" step=\".01\" value=\".55\"></label>\n  </div>\n  <div class=\"museum-audio-section\"><div class=\"museum-audio-heading\"><strong>Ambiance du musée</strong><button type=\"button\" id=\"museumAmbienceMute\" aria-pressed=\"false\">Couper</button></div>\n   <p>Chuchotements et pas</p><label>Volume ambiance <input id=\"museumAmbienceVolume\" type=\"range\" min=\"0\" max=\"1\" step=\".01\" value=\".32\"></label>\n  </div>\n  <p class=\"museum-audio-note\" id=\"museumAudioStatus\" aria-live=\"polite\" hidden>Choisis ta musique. L'ambiance démarre à l'entrée.</p>\n </div>\n</div>";
 hall.append(stage);
 const canvas=document.createElement('canvas');canvas.className='museum3d-canvas';stage.prepend(canvas);
 return {stage,canvas};
}

function setupMuseumAudio(){
 const $id=id=>document.getElementById(id);
 musicAudio=new Audio();musicAudio.loop=true;musicAudio.volume=.55;musicAudio.preload='none';
 ambienceAudio=new Audio('audio/ambiance-musee.mp3');ambienceAudio.loop=true;ambienceAudio.volume=.32;ambienceAudio.preload='none';
 const tracks={'who-knows':'audio/who-knows.mp3','yebba':'audio/yebba-heartbreak.mp3','congratulations':'audio/congratulations.mp3','louvre':'audio/louvre-extrait-heavaria.mp3'};
 const status=$id('museumAudioStatus');
 const playMusic=async()=>{if(!musicAudio.src){status.textContent='Choisis un morceau pour lancer la musique.';return}try{await musicAudio.play();$id('museumMusicMute').textContent='Couper';status.textContent='Musique en lecture.'}catch(e){status.textContent='Lecture impossible : vérifie que le fichier audio est disponible.'}};
 $id('museumMusicSelect').addEventListener('change',e=>{const src=tracks[e.target.value];musicAudio.pause();musicAudio.src=src||'';musicAudio.load();if(src)playMusic();else status.textContent='Aucun morceau sélectionné.'});
 $id('museumMusicPlay').addEventListener('click',playMusic);
 $id('museumMusicPause').addEventListener('click',()=>{musicAudio.pause();status.textContent='Musique en pause.'});
 $id('museumMusicMute').addEventListener('click',()=>{musicAudio.muted=!musicAudio.muted;$id('museumMusicMute').textContent=musicAudio.muted?'Activer':'Couper';$id('museumMusicMute').setAttribute('aria-pressed',String(musicAudio.muted))});
 $id('museumMusicVolume').addEventListener('input',e=>musicAudio.volume=Number(e.target.value));
 $id('museumAmbienceVolume').addEventListener('input',e=>ambienceAudio.volume=Number(e.target.value));
 $id('museumAmbienceMute').addEventListener('click',()=>{ambienceAudio.muted=!ambienceAudio.muted;$id('museumAmbienceMute').textContent=ambienceAudio.muted?'Activer':'Couper';$id('museumAmbienceMute').setAttribute('aria-pressed',String(ambienceAudio.muted))});
 $id('museumAudioTab').addEventListener('click',()=>{const dock=$id('museumAudioDock'),collapsed=dock.classList.toggle('collapsed');$id('museumAudioTab').setAttribute('aria-expanded',String(!collapsed));$id('museumAudioTab').querySelector('span').textContent=collapsed?'⌃':'⌄'});
 const startAmbience=async()=>{try{await ambienceAudio.play();status.textContent='Ambiance du musée active.'}catch(e){status.textContent='Ambiance prête : interaction nécessaire pour lancer le son.'}};
 $id('museum3dCenter').addEventListener('click',startAmbience,{once:true});
}
async function start3D(){
 if(active)return;active=true;delete finale.dataset.shown;finale.hidden=true;finale.style.display='none';const thisRun=++runToken;works=usable(window.HEAVARIA_WORKS||[]);
 const {stage,canvas}=buildHUD();;stage.insertAdjacentHTML('beforeend',"<section class=\"museum-reception\" id=\"museumReception\" aria-live=\"polite\"><div class=\"museum-reception-card\"><span class=\"museum-reception-kicker\">HEAVARIA · ACCUEIL</span><p id=\"museumReceptionLine\">Bonjour et bienvenue ! Un billet pour l’exposition HEAVARIA ?</p><div class=\"museum-reception-actions\" id=\"museumReceptionActions\"><button type=\"button\" id=\"museumReceptionYes\">Oui, s’il vous plaît</button><button type=\"button\" id=\"museumReceptionNo\">Non, merci</button></div><div class=\"museum-ticket-preview\" id=\"museumTicketPreview\" hidden><div class=\"museum-ticket-paper\"><b>HEAVARIA</b><strong>BILLET DE VISITE</strong><span>EXPOSITION · ENTRÉE</span><div class=\"museum-qr-art\"></div><small>Présentez ce billet au lecteur</small></div><button type=\"button\" id=\"museumCollectTicket\">Récupérer le billet dans sa main</button></div><button type=\"button\" id=\"museumScanTicket\" hidden>Présenter le billet au scanner ↗</button><p class=\"museum-reception-foot\" id=\"museumReceptionFoot\">Un membre de l’équipe HEAVARIA est à votre disposition.</p></div></section>");
  const receptionIntro=stage.querySelector('#museumReception');if(receptionIntro)receptionIntro.hidden=true;
 setupMuseumAudio();
 setHint('Chargement du musée 3D…');
 try{
  THREE=await import('three');
  // Contrôles souris natifs : aucun module de contrôle externe requis.
  if(!active)return;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x17130f);scene.fog=new THREE.FogExp2(0x17130f,.027);
  camera=new THREE.PerspectiveCamera(73,innerWidth/innerHeight,.1,100);camera.position.set(0,1.68,25.0);camera.lookAt(0,1.55,20.0);scene.add(camera);
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,.9));renderer.setSize(stage.clientWidth,stage.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  controls={isLocked:false,lock(){renderer.domElement.requestPointerLock?.()},unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}};document.addEventListener('pointerlockchange',()=>{locked=!!document.pointerLockElement;controls.isLocked=locked;if(locked){$('museum3dCenter').classList.add('hidden')}else if(active){$('museum3dCenter').classList.remove('hidden')}});document.addEventListener('mousemove',e=>{if(!controls.isLocked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x=clamp(camera.rotation.x-e.movementY*.0022,-1.35,1.35)});scene.add(new THREE.HemisphereLight(0xffe9c8,0x21170f,1.05));
  const ambient=new THREE.AmbientLight(0xffd9a0,.25);scene.add(ambient);
  const mat=(color,rough=.8)=>new THREE.MeshStandardMaterial({color,roughness:rough});
  // Galerie classique HEAVARIA : boiseries, panneaux, pilastres, corniches, verrière et parquet.

  const redWall=mat(0x9b6670,.88),ivory=mat(0xffffff,.82),ivoryLight=mat(0xffffff,.72),trim=mat(0x55483b,.8),gold=mat(0xb28b4f,.38),ceilingMat=mat(0xffffff,.9),darkWood=mat(0x38251a,.5),glass=new THREE.MeshPhysicalMaterial({color:0xf4f8f8,roughness:.06,metalness:.02,transparent:true,opacity:.12,depthWrite:false});
  const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.48});
  const pbrLoader=new THREE.TextureLoader();
  const setPbr=(material,urls,repeatX=1,repeatY=1)=>{
   const load=(url,apply,color=false)=>pbrLoader.load(url,tex=>{tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());if(color)tex.colorSpace=THREE.SRGBColorSpace;apply(tex);material.needsUpdate=true},undefined,err=>console.warn('Texture PBR indisponible',url,err));
   if(urls.color)load(urls.color,t=>material.map=t,true);
   if(urls.normal)load(urls.normal,t=>{material.normalMap=t;material.normalScale.set(.7,.7)});
   if(urls.rough)load(urls.rough,t=>material.roughnessMap=t);
  };
  // Textures photographiques PBR Poly Haven CC0.
  const woodMaps={color:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_floor/wood_floor_diff_1k.jpg'};
  const plasterMaps={color:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/white_plaster_02/white_plaster_02_diff_1k.jpg'};
  setPbr(floorMat,woodMaps,6,18);setPbr(redWall,plasterMaps,5,2);setPbr(ivory,plasterMaps,4,2);setPbr(ivoryLight,plasterMaps,2,2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,32),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.04,-1);floor.receiveShadow=true;scene.add(floor);;const lobbyFloor=new THREE.Mesh(new THREE.PlaneGeometry(10,20),floorMat);lobbyFloor.rotation.x=-Math.PI/2;lobbyFloor.position.set(0,-.045,19.5);scene.add(lobbyFloor);
  // Pas de plafond opaque : la verrière reste ouverte visuellement sur le ciel animé extérieur.
  const makeBox=(w,h,d,material,x,y,z,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
  // Hall d'accueil HEAVARIA : guichet avancé, bien visible dès l'arrivée.
  for(const side of [-1,1]){
    makeBox(.22,4.8,18,redWall,side*4.82,2.4,19.4);
    makeBox(.12,4.8,18,gold,side*4.69,2.4,19.4,false);
  }
  const deskMat=mat(0x573a2b,.48),deskTop=mat(0xe9dfcd,.45),uniformMat=mat(0x292b31,.78),skinMat=mat(0xd8ad91,.82),hairMat=mat(0x30231f,.8);
  // Comptoir massif, plateau clair et panneau d'accueil tourné vers le visiteur.
  makeBox(3.75,1.12,.9,deskMat,0,.62,22.05);
  makeBox(3.92,.14,1.02,deskTop,0,1.25,22.05);
  makeBox(2.7,.1,.1,gold,0,.18,21.56,false);
  makeBox(1.35,.42,.09,darkWood,0,1.68,22.57);
  makeBox(1.25,.32,.025,gold,0,1.68,22.625,false);
  // Lettrage visible sur la façade du comptoir.
  const receptionSignCanvas=document.createElement('canvas');receptionSignCanvas.width=512;receptionSignCanvas.height=128;
  const receptionSignCtx=receptionSignCanvas.getContext('2d');receptionSignCtx.fillStyle='#f0e5d1';receptionSignCtx.font='bold 54px Georgia';receptionSignCtx.textAlign='center';receptionSignCtx.textBaseline='middle';receptionSignCtx.fillText('ACCUEIL',256,64);
  const receptionSignTexture=new THREE.CanvasTexture(receptionSignCanvas);
  const receptionSign=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.29),new THREE.MeshBasicMaterial({map:receptionSignTexture,transparent:true}));
  receptionSign.position.set(0,1.68,22.646);scene.add(receptionSign);
  // Réceptionniste visible au-dessus du comptoir, face au visiteur.
  receptionist=new THREE.Group();receptionist.position.set(0,0,20.92);scene.add(receptionist);
  const recPart=(geo,material,x,y,z)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;receptionist.add(m);return m};
  recPart(new THREE.CylinderGeometry(.13,.16,.28,16),skinMat,0,1.05,0);
  recPart(new THREE.BoxGeometry(.78,1.05,.42),uniformMat,0,1.48,0);
  recPart(new THREE.SphereGeometry(.31,24,18),skinMat,0,2.25,0);
  recPart(new THREE.SphereGeometry(.32,24,16,0,Math.PI*2,0,Math.PI*.52),hairMat,0,2.34,-.025);
  const eyeMat=mat(0x29221e,.5),whiteEye=mat(0xf5eee4,.5);
  recPart(new THREE.SphereGeometry(.045,12,10),whiteEye,-.105,2.29,.278);
  recPart(new THREE.SphereGeometry(.045,12,10),whiteEye,.105,2.29,.278);
  recPart(new THREE.SphereGeometry(.022,10,8),eyeMat,-.105,2.29,.316);
  recPart(new THREE.SphereGeometry(.022,10,8),eyeMat,.105,2.29,.316);
  recPart(new THREE.SphereGeometry(.045,12,8),skinMat,0,2.19,.3);
  recLeftArm=recPart(new THREE.BoxGeometry(.13,.5,.15),skinMat,-.48,1.62,.02);recLeftArm.rotation.z=-.22;
  recRightArm=recPart(new THREE.BoxGeometry(.13,.5,.15),skinMat,.48,1.62,.02);recRightArm.rotation.z=.22;
  const recLeftSleeve=recPart(new THREE.BoxGeometry(.15,.5,.16),uniformMat,-.48,1.82,.02);recLeftSleeve.rotation.z=-.22;
  const recRightSleeve=recPart(new THREE.BoxGeometry(.15,.5,.16),uniformMat,.48,1.82,.02);recRightSleeve.rotation.z=.22;
  recPart(new THREE.BoxGeometry(.36,.09,.08),mat(0xeee8df,.5),0,1.73,.218);
  // Poste informatique crédible : écran orienté vers la réceptionniste, clavier, souris et imprimante.
  const pcBlack=mat(0x202329,.28),pcScreenMat=mat(0x111c22,.22),pcSilver=mat(0xb9b8b2,.38),pcPaper=mat(0xf4eee2,.72);
  makeBox(.86,.62,.075,pcBlack,-.92,1.77,22.0);
  const pcDisplay=new THREE.Mesh(new THREE.PlaneGeometry(.79,.53),new THREE.MeshBasicMaterial({color:0x14232a}));pcDisplay.position.set(-.92,1.78,21.957);pcDisplay.rotation.y=Math.PI;scene.add(pcDisplay);
  makeBox(.18,.22,.16,pcSilver,-.92,1.39,22.0);
  makeBox(.48,.045,.36,pcBlack,-.92,1.34,22.0);
  makeBox(.58,.035,.24,pcSilver,-.86,1.34,21.68,false);
  for(let row=0;row<3;row++)for(let col=0;col<11;col++)makeBox(.035,.012,.026,pcBlack,-1.12+col*.052,1.365,21.61+row*.065,false);
  makeBox(.12,.035,.19,pcSilver,-.15,1.35,21.7,false);
  makeBox(.48,.34,.42,pcBlack,1.13,1.48,21.94);
  makeBox(.4,.012,.3,pcSilver,1.13,1.66,21.94,false);
  makeBox(.33,.018,.02,pcPaper,1.13,1.67,21.72,false);
  makeBox(.28,.025,.025,pcPaper,1.13,1.69,21.72,false);
  makeBox(.12,.018,.12,pcBlack,1.13,1.7,22.2,false);
  ticketMesh=new THREE.Mesh(new THREE.BoxGeometry(.52,.72,.025),mat(0xf5eddb,.7));
  ticketMesh.position.set(.55,1.72,21.12);ticketMesh.rotation.x=-.18;ticketMesh.visible=false;scene.add(ticketMesh);
  const stairMat=mat(0x8b7865,.9),stairTrim=mat(0xb28b4f,.42);for(let i=0;i<8;i++){const z=-17.1-i*.78,y=-.12-i*.19;makeBox(4.8,.22,.82,stairMat,0,y,z);makeBox(4.82,.035,.84,stairTrim,0,y+.12,z,false)}makeBox(5,.18,1,ivoryLight,0,-1.62,-23.45);;  // Monde extérieur B : véritable photographie panoramique 360° d'une rue européenne.
  // Panorama équirectangulaire CC0 Poly Haven (Urban Street 01, Andreas Mischok).
  // La sphère entoure tout le musée : le décor n'est pas collé aux fenêtres.
  const animatedOutdoorTextures=[];
  // Murs continus : aucune image panoramique extérieure ne vient se plaquer sur les côtés.
  // Passage central dégagé derrière le guichet : aucun panneau plein devant le visiteur.
  for(const side of [-1,1]){
   makeBox(2.35,5.25,.36,redWall,side*3.82,2.58,15.55);
   makeBox(2.2,2.7,.08,redWall,side*3.82,3.8,15.78,false);
   makeBox(2.2,1.08,.1,redWall,side*3.82,.56,15.78);
  }
  // Le sol et la chaussée visibles au-delà des fenêtres font partie du panorama photo 360°.
  const daylight=new THREE.DirectionalLight(0xffe6c4,1.15);daylight.position.set(-8,14,6);daylight.castShadow=false;scene.add(daylight);
  // Murs fermés, avec soubassements en pierre, panneaux bordeaux et lambris bas.
  for(const side of [-1,1]){
    const x=side*4.92;
    const windowCenters=[7,-2,-11],windowWidth=2.65,windowBottom=1.62,windowTop=4.32;
    const addWallRun=(zStart,zEnd)=>{const len=zStart-zEnd;if(len<=0)return;const mid=(zStart+zEnd)/2;makeBox(.34,5.25,len,ivory,x,2.58,mid);makeBox(.08,2.72,len-.08,redWall,side*4.73,3.8,mid,false)};
    let wallCursor=14.8;for(const wz of windowCenters){addWallRun(wallCursor,wz+windowWidth/2);wallCursor=wz-windowWidth/2}addWallRun(wallCursor,-17);
    for(const wz of windowCenters){
      const paneW=windowWidth-.12,paneH=windowTop-windowBottom;
      makeBox(.34,windowBottom,windowWidth,ivory,x,windowBottom/2,wz);makeBox(.34,5.25-windowTop,windowWidth,ivory,x,(5.25+windowTop)/2,wz);
      // Le jardin 3D extérieur est placé derrière les vitrages, sans décor plaqué.
      makeBox(.34,paneH,windowWidth,redWall,side*4.92,(windowBottom+windowTop)/2,wz,false);
      for(const zz of [wz-windowWidth/2,wz+windowWidth/2])makeBox(.14,paneH+.2,.14,gold,side*4.66,(windowBottom+windowTop)/2,zz,false);
      for(const yy of [windowBottom,windowTop])makeBox(.16,.14,windowWidth+.12,gold,side*4.66,yy,wz,false);
      makeBox(.12,.07,paneW,ivoryLight,side*4.65,(windowBottom+windowTop)/2,wz,false);
    }
    makeBox(.12,1.08,31.8,ivory,x-side*.2,.56,-1);makeBox(.2,.16,31.8,gold,side*4.62,1.16,-1);makeBox(.18,.12,31.8,ivoryLight,side*4.62,1.28,-1);makeBox(.28,.2,31.8,ivoryLight,x,5.08,-1);makeBox(.32,.12,31.8,gold,x,4.91,-1);
    // Série de cadres de boiseries en relief, sous la ligne de cimaises.
    for(let z=13;z>=-15;z-=2.55){
      makeBox(.055,2.35,.055,ivoryLight,side*4.60,2.95,z);
      makeBox(.055,2.35,.055,ivoryLight,side*4.60,2.95,z-1.95);
      makeBox(.055,.055,2.0,ivoryLight,side*4.60,4.12,z-.98);
      makeBox(.055,.055,2.0,ivoryLight,side*4.60,1.78,z-.98);
      makeBox(.07,.1,2.06,gold,side*4.57,1.67,z-.98);
    }
    // Pilastres cannelés et chapiteaux sculpturaux répétés.
    for(let z=13;z>=-15;z-=5.1){
      makeBox(.42,3.72,.42,ivoryLight,side*4.56,3.05,z);
      for(let k=0;k<5;k++)makeBox(.035,3.42,.035,ivory,side*4.32,3.05,z-.15+k*.075,false);
      makeBox(.62,.18,.62,gold,side*4.56,4.96,z);
      makeBox(.56,.16,.56,ivoryLight,side*4.56,4.78,z);
      makeBox(.62,.13,.62,ivoryLight,side*4.56,1.18,z);
      const capital=new THREE.Mesh(new THREE.CylinderGeometry(.34,.27,.22,12),ivoryLight);capital.position.set(side*4.56,4.66,z);scene.add(capital);
    }
  }
  const benchMat=mat(0x4a3024,.55),seatMat=mat(0x9b7470,.88);
  for(const [bx,bz] of [[-3.48,5.15],[3.48,-5.1],[-3.48,-12.55]]){
    const bench=new THREE.Group();bench.position.set(bx,0,bz);scene.add(bench);
    const seat=new THREE.Mesh(new THREE.BoxGeometry(1.42,.16,.48),seatMat);seat.position.y=.57;seat.castShadow=true;bench.add(seat);
    const base=new THREE.Mesh(new THREE.BoxGeometry(1.48,.13,.5),benchMat);base.position.y=.43;bench.add(base);
    const back=new THREE.Mesh(new THREE.BoxGeometry(1.42,.72,.13),benchMat);back.position.set(0,.91,-.22);bench.add(back);
    for(const lx of [-.58,.58]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.48,.13),benchMat);leg.position.set(lx,.22,0);bench.add(leg);}
    const trimSeat=new THREE.Mesh(new THREE.BoxGeometry(1.5,.045,.53),gold);trimSeat.position.y=.68;bench.add(trimSeat);
  }
  // Mur de fond avec une véritable ouverture vers l'escalier de sortie.
  for(const side of [-1,1]){makeBox(2.9,5.25,.36,ivory,side*3.55,2.58,-17);makeBox(2.68,2.7,.08,redWall,side*3.55,3.8,-16.78,false);makeBox(2.68,1.08,.1,ivory,side*3.55,.56,-16.78);}
  makeBox(4.1,.82,.36,ivory,0,4.96,-17);makeBox(4.1,.12,.36,ivory,0,.06,-17);
  // Corniches en plusieurs ressauts tout autour de la salle.
  for(const y of [4.72,4.82,4.93,5.04]){makeBox(9.9,.055,.16,gold,0,y,14.8,false);makeBox(9.9,.055,.16,gold,0,y,-16.8,false)}
  // Verrière zénithale à carreaux vitrés et traverses métalliques.
  makeBox(4.6,.12,26,trim,0,5.18,-1,false);
  for(let z=11;z>=-14;z-=3.25){
    makeBox(4.8,.09,.13,gold,0,5.12,z,false);
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(4.55,3.05),glass);pane.rotation.x=Math.PI/2;pane.position.set(0,5.105,z-1.58);scene.add(pane);
  }
  for(const x of [-2.3,0,2.3])makeBox(.1,.1,26,gold,x,5.1,-1,false);
  // Portail d'entrée : ouverture réelle, jambages, linteau, deux vantaux détaillés.
  const museumDoorWoodMat=mat(0x60432f,.48),museumDoorInsetMat=mat(0x2d1b11,.58),museumBrassMat=mat(0xc29a52,.3);setPbr(museumDoorWoodMat,woodMaps,1,2);
  const buildDoor=(z,doorsArray)=>{
    for(const side of [-1,1]){
      makeBox(.38,4.5,.62,ivoryLight,side*2.02,2.25,z);
      makeBox(.48,.2,.72,gold,side*2.02,4.48,z);
      makeBox(.22,.18,.72,ivoryLight,side*2.02,4.29,z);
      const hinge=new THREE.Group();hinge.position.set(side*2.02,0,z);scene.add(hinge);
      const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.82,3.9,.18),museumDoorWoodMat);leaf.position.set(-side*.91,1.96,0);leaf.castShadow=true;hinge.add(leaf);
      for(const y of [.68,1.94,3.18]){
        const outer=new THREE.Mesh(new THREE.BoxGeometry(1.56,1.0,.07),museumBrassMat);outer.position.set(-side*.91,y,.13);hinge.add(outer);
        const inset=new THREE.Mesh(new THREE.BoxGeometry(1.42,.86,.08),museumDoorInsetMat);inset.position.set(-side*.91,y,.18);hinge.add(inset);
        const inner=new THREE.Mesh(new THREE.BoxGeometry(1.25,.7,.035),darkWood);inner.position.set(-side*.91,y,.225);hinge.add(inner);
      }
      const knob=new THREE.Mesh(new THREE.SphereGeometry(.075,20,16),museumBrassMat);knob.position.set(side*.16,1.95,.28);hinge.add(knob);
      doorsArray.push({hinge,side});
    }
    makeBox(4.35,.34,.72,ivoryLight,0,4.52,z);
    makeBox(4.05,.08,.76,gold,0,4.31,z);
  };
  const exitDoors=[];buildDoor(-16.42,exitDoors);
  let exitOpened=false;function openExit(){if(exitOpened)return;exitOpened=true;const start=performance.now();function swing(now){const p=Math.min(1,(now-start)/1600),ease=1-Math.pow(1-p,3);exitDoors.forEach(d=>d.hinge.rotation.y=d.side*(ease*1.12));if(p<1)requestAnimationFrame(swing)}requestAnimationFrame(swing)}
  // Fermeture complète de la façade d'entrée autour du portail : aucun passage latéral.
  for(const side of [-1,1]){
    makeBox(2.66,5.25,.36,ivory,side*3.66,2.58,10.0);
    makeBox(2.55,2.7,.08,redWall,side*3.66,3.8,9.78,false);
    makeBox(2.55,1.08,.1,ivory,side*3.66,.56,9.78);
  }
  const doors=[];buildDoor(10.0,doors);let doorsOpened=false,doorCloseTimer=0,doorMotionToken=0;
  function moveEntranceDoors(open){
   const token=++doorMotionToken,start=performance.now(),duration=1250;
   const from=doors.map(d=>d.hinge.rotation.y),to=doors.map(d=>d.side*(open?-1.18:0));
   function swing(now){if(token!==doorMotionToken)return;const p=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-p,3);doors.forEach((d,i)=>d.hinge.rotation.y=from[i]+(to[i]-from[i])*ease);if(p<1)requestAnimationFrame(swing)}
   requestAnimationFrame(swing);
  }
  function closeDoors(){if(!doorsOpened)return;doorsOpened=false;doorCloseTimer=0;moveEntranceDoors(false)}
  function openDoors(){
   if(doorCloseTimer)clearTimeout(doorCloseTimer);
   if(!doorsOpened){doorsOpened=true;moveEntranceDoors(true)}
   // Le portail reste ouvert 5 secondes après le dernier passage autorisé.
   doorCloseTimer=setTimeout(closeDoors,5000);
  }
  // Lecteur de billets physique à côté du portail.
  const scannerGroup=new THREE.Group();scannerGroup.position.set(2.55,0,10.72);scene.add(scannerGroup);
  const scannerBase=new THREE.Mesh(new THREE.BoxGeometry(.42,.92,.42),mat(0x343238,.34));scannerBase.position.y=.46;scannerGroup.add(scannerBase);
  const scannerNeck=new THREE.Mesh(new THREE.BoxGeometry(.3,.18,.3),mat(0xaaa49a,.35));scannerNeck.position.y=.99;scannerGroup.add(scannerNeck);
  const scannerHead=new THREE.Mesh(new THREE.BoxGeometry(.56,.2,.4),mat(0x25282d,.25));scannerHead.position.set(0,1.16,0);scannerGroup.add(scannerHead);
  const scannerGlass=new THREE.Mesh(new THREE.PlaneGeometry(.38,.22),new THREE.MeshStandardMaterial({color:0x263e43,emissive:0x173b40,emissiveIntensity:.7,roughness:.22}));scannerGlass.position.set(0,1.17,.205);scannerGroup.add(scannerGlass);
  const scannerLed=new THREE.Mesh(new THREE.SphereGeometry(.035,12,10),new THREE.MeshBasicMaterial({color:0xb98c4b}));scannerLed.position.set(.2,1.18,.21);scannerGroup.add(scannerLed);
  const scanBeam=new THREE.Mesh(new THREE.BoxGeometry(.46,.018,.34),new THREE.MeshBasicMaterial({color:0x8fe6c0,transparent:true,opacity:.0,depthWrite:false}));scanBeam.position.set(0,1.29,0);scanBeam.visible=false;scannerGroup.add(scanBeam);
  const scannerHit=scannerGroup;
  function animateScanner(){
    scanBeam.visible=true;scanBeam.scale.y=.08;scanBeam.material.opacity=.9;
    const start=performance.now(),duration=1450;
    function pulse(now){
     const t=Math.min(1,(now-start)/duration),wave=(Math.sin(t*Math.PI*5)+1)/2;
     scanBeam.scale.y=.15+wave*2.15;scanBeam.material.opacity=.25+wave*.7;
     scannerLed.material.color.setHex(wave>.52?0x8fe6c0:0xb98c4b);
     scannerGlass.material.emissiveIntensity=.7+wave*2.1;
     if(t<1)requestAnimationFrame(pulse);
     else{scanBeam.visible=false;scanBeam.material.opacity=0;scannerLed.material.color.setHex(0xb98c4b);scannerGlass.material.emissiveIntensity=.7}
    }
    requestAnimationFrame(pulse);
   }
  // Éclairage muséal chaud + lumière diffuse de verrière.
  for(const z of [7,-3,-13]){const spot=new THREE.SpotLight(0xffe4bd,34,11,Math.PI/5,.62,1.25);spot.position.set(0,4.95,z);spot.target.position.set(0,0,z-1);scene.add(spot,spot.target);}
  const loader=new THREE.TextureLoader();const rayObjects=[];
  const count=works.length;
  const makePlaqueTexture=(work)=>{
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;const g=cv.getContext('2d');
   g.fillStyle='#eee6d8';g.fillRect(0,0,512,256);g.strokeStyle='#b38c54';g.lineWidth=7;g.strokeRect(9,9,494,238);
   g.fillStyle='#3d2c24';g.textAlign='center';g.font='600 25px Georgia';g.fillText('HEAVARIA',256,53);
   g.font='20px Georgia';const title=String(work.name||'Œuvre').slice(0,34);g.fillText(title,256,105);
   g.font='17px Arial';g.fillStyle='#715d4b';g.fillText('TOUCHER POUR LES INFORMATIONS',256,174);
   return new THREE.CanvasTexture(cv);
  };
  for(let i=0;i<count;i++){
   const w=works[i];if(!w)continue;
   const side=i%2===0?-1:1,depth=8.5-Math.floor(i/2)*5.1;
   const group=new THREE.Group();group.position.set(side*4.18,2.52,depth);group.rotation.y=side<0?Math.PI/2:-Math.PI/2;scene.add(group);
   const fw=1.62,fh=2.12;
   const backing=new THREE.Mesh(new THREE.BoxGeometry(fw+.24,fh+.24,.16),darkWood);backing.position.z=-.01;backing.castShadow=true;group.add(backing);
   const edge=new THREE.Mesh(new THREE.BoxGeometry(fw+.16,fh+.16,.12),gold);edge.position.z=.09;group.add(edge);
   const inner=new THREE.Mesh(new THREE.BoxGeometry(fw+.035,fh+.035,.07),museumDoorInsetMat);inner.position.z=.16;group.add(inner);
   const tex=await new Promise(resolve=>loader.load(w.image,t=>resolve(t),undefined,()=>resolve(null)));
   if(!active)return;
   const canvasMat=new THREE.MeshStandardMaterial({color:0xffffff,map:tex||null,roughness:.9,side:THREE.DoubleSide});
   const art=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),canvasMat);art.position.z=.205;art.userData.work=w;group.add(art);
   const plaqueMat=new THREE.MeshStandardMaterial({map:makePlaqueTexture(w),roughness:.7});
   const plaque=new THREE.Mesh(new THREE.BoxGeometry(.92,.48,.07),plaqueMat);
   plaque.position.set(side<0?fw/2+.58:-(fw/2+.58),-.82,.20);
   plaque.userData.work=w;plaque.userData.infoPlate=true;group.add(plaque);rayObjects.push(plaque);
   const plaqueFrame=new THREE.Mesh(new THREE.BoxGeometry(.98,.54,.045),gold);
   plaqueFrame.position.copy(plaque.position);plaqueFrame.position.z=.16;group.add(plaqueFrame);
   const light=new THREE.SpotLight(0xffd99a,25,7,Math.PI/6,.7,1.4);
   light.position.set(side*4.05,4.55,depth+.2);light.target.position.set(side*4.55,2.55,depth);scene.add(light,light.target);
   paintings.push({mesh:art,work:w,plaque});
  }
  for(let z=11;z>-16;z-=5){const fixture=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.28),gold);fixture.position.set(0,4.85,z);scene.add(fixture)}
  // Petit banc de galerie : permet une vraie pause assise sans bloquer l'allée centrale.
  const benchGroup=new THREE.Group();
  const benchWood=new THREE.MeshStandardMaterial({color:0x68462f,roughness:.72});
  const benchMetal=new THREE.MeshStandardMaterial({color:0x29272a,roughness:.62,metalness:.18});
  const benchPart=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;benchGroup.add(m)};
  benchPart(new THREE.BoxGeometry(.62,.10,1.65),benchWood,3.68,.49,-7.5);
  benchPart(new THREE.BoxGeometry(.10,.52,1.65),benchWood,3.96,.79,-7.5);
  for(const z of [-8.18,-6.82])benchPart(new THREE.BoxGeometry(.48,.46,.09),benchMetal,3.68,.24,z);
  scene.add(benchGroup);
  const npcCollisionBodies=[];
  const npcAgents=[];
  const npcFallbackAgents=[];
  (async()=>{
   try{
    // Utiliser les modules Three.js de la même distribution que le moteur (évite les doubles instances THREE).
    const [{GLTFLoader},{clone:cloneSkinned}]=await Promise.all([
     import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js'),
     import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js')
    ]);
    const loader=new GLTFLoader();loader.setCrossOrigin('anonymous');
    setHint('Chargement des visiteurs réalistes…');
    // Charger la bibliothèque publique de personnages riggés, puis sélectionner cinq humains distincts.
    const manifestResponse=await fetch('https://three.ws/api/avatars/library',{mode:'cors',cache:'force-cache'});
    if(!manifestResponse.ok)throw new Error('Bibliothèque de personnages indisponible : HTTP '+manifestResponse.status);
    const manifest=await manifestResponse.json();
    const catalogue=manifest.avatars||manifest.models||manifest.items||[];
    const available=catalogue.filter(a=>a&&typeof a.url==='string'&&a.url&&!/bot|robot|alien|monster|zombie|skeleton|animal/i.test(String(a.name||'')+' '+String(a.label||''))&&(typeof a.bytes!=='number'||a.bytes<18000000));
    const preferredNames=['abe','peasant-man','lola-b-styperek','big-vegas','medea-by-m-arrebola'];
    const chosen=[];
    for(const name of preferredNames){const item=available.find(a=>a.name===name);if(item&&!chosen.includes(item))chosen.push(item)}
    for(const item of available){if(chosen.length>=14)break;if(!chosen.includes(item))chosen.push(item)}
    if(!chosen.length)throw new Error('Le catalogue ne contient aucun modèle humain exploitable.');
    setHint('Chargement des visiteurs 3D…');
    const visitorModels=[];
    for(const item of chosen){
     try{
      const loaded=await loader.loadAsync(item.url);
      if(loaded?.scene)visitorModels.push({...loaded,avatarName:item.label||item.name||'Visiteur'});
      if(visitorModels.length>=5)break;
     }catch(modelError){console.warn('Visiteur ignoré : '+(item.name||item.url),modelError)}
    }
    if(!visitorModels.length)throw new Error('Aucun modèle humain du catalogue n’a pu être téléchargé.');
    if(!active||thisRun!==runToken)return;
    const clips=visitorModels[0].animations||[];
    const findClip=(list,patterns)=>list.find(c=>patterns.some(p=>p.test(c.name)));
    const walkClip=findClip(clips,[/relaxed.*walk/i,/walk/i]);
    const idleClip=findClip(clips,[/idle/i,/stand/i]);
    const sitClip=findClip(clips,[/sit/i]);
    const carryClip=findClip(clips,[/carry/i,/phone/i]);
    const layouts=[
     {x:-1.55,z:3.0,route:[[-1.55,3.0,'walk'],[-1.55,1.0,'observe'],[-1.55,-1.7,'walk'],[-1.55,-2.1,'chat'],[-1.55,2.4,'walk']]},
     {x:1.55,z:-.4,route:[[1.55,-.4,'walk'],[1.55,-2.4,'observe'],[1.55,-4.8,'walk'],[1.55,-5.1,'photo'],[3.0,-7.5,'sit'],[1.55,-1.2,'walk']]},
     {x:-1.4,z:-5.2,route:[[-1.4,-5.2,'walk'],[-1.4,-3.0,'observe'],[-1.4,-.7,'walk'],[-1.4,-.4,'chat'],[-1.4,-4.7,'walk']]},
     {x:.95,z:13.35,route:[[.95,13.35,'walk'],[.95,7.8,'walk'],[1.55,5.1,'observe'],[1.45,1.2,'walk'],[1.35,.2,'chat'],[.95,7.8,'walk'],[.95,13.35,'walk'],[.95,13.35,'idle']]},
     {x:-1.2,z:-2.7,route:[[-1.2,-2.7,'walk'],[-1.2,-5.8,'observe'],[-1.2,-10.5,'walk'],[-1.2,-14.8,'walk'],[-1.2,-17.2,'walk'],[-1.2,-23.1,'walk',true]]}
    ];
    for(const fallbackAgent of npcFallbackAgents){scene.remove(fallbackAgent.model);const bi=npcCollisionBodies.indexOf(fallbackAgent.body);if(bi>=0)npcCollisionBodies.splice(bi,1);const ai=npcAgents.indexOf(fallbackAgent);if(ai>=0)npcAgents.splice(ai,1)}
    npcFallbackAgents.length=0;
    for(let i=0;i<layouts.length;i++){
     const cfg=layouts[i],sourceModel=visitorModels[i%visitorModels.length],model=cloneSkinned(sourceModel.scene);
     const sourceClips=sourceModel.animations||clips;
     const sourceWalk=findClip(sourceClips,[/relaxed.*walk/i,/walk/i])||walkClip;
     const sourceIdle=findClip(sourceClips,[/idle/i,/stand/i])||idleClip;
     const sourceSit=findClip(sourceClips,[/sit/i])||sitClip;
     const sourceCarry=findClip(sourceClips,[/carry/i,/phone/i])||carryClip;
     const bounds=new THREE.Box3().setFromObject(model);
     // Les personnages gardent leurs morphologies et tailles naturelles, agrandies de 10 %.
     model.scale.setScalar(1.10);
     const scaled=new THREE.Box3().setFromObject(model);
     model.position.set(cfg.x,-scaled.min.y,cfg.z);
     model.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=false;o.receiveShadow=false;
      if(o.material){o.material=o.material.clone();o.material.side=THREE.FrontSide}
     });
     scene.add(model);
     const mixer=new THREE.AnimationMixer(model);
     const actions={
      walk:sourceWalk?mixer.clipAction(sourceWalk):null,
      idle:sourceIdle?mixer.clipAction(sourceIdle):null,
      sit:sourceSit?mixer.clipAction(sourceSit):null,
      talk:sourceIdle?mixer.clipAction(sourceIdle):null,
      photo:sourceCarry?mixer.clipAction(sourceCarry):null
     };
     const rigBones={head:null,spine:null,hips:null,upperLegs:[],lowerLegs:[],arms:[],forearms:[],hands:[]},boneRest=new Map();
     model.traverse(o=>{
      if(!o.isBone)return;
      const n=o.name.toLowerCase();
      boneRest.set(o,{x:o.rotation.x,y:o.rotation.y,z:o.rotation.z,py:o.position.y});
      if(/head|neck/.test(n)&&!rigBones.head)rigBones.head=o;
      if(/spine|chest/.test(n)&&!rigBones.spine)rigBones.spine=o;
      if(/hips|pelvis/.test(n)&&!rigBones.hips)rigBones.hips=o;
      if(/upleg|thigh/.test(n))rigBones.upperLegs.push(o);
      if(/lowerleg|leftleg|rightleg|calf/.test(n))rigBones.lowerLegs.push(o);
      if(/arm/.test(n)&&!/forearm|hand/.test(n))rigBones.arms.push(o);
      if(/forearm/.test(n))rigBones.forearms.push(o);
      if(/hand/.test(n))rigBones.hands.push(o);
     });
     const route=cfg.route.map(p=>({point:new THREE.Vector3(p[0],0,p[1]),activity:p[2],exit:!!p[3]}));
     const agent={model,mixer,actions,rigBones,boneRest,route,target:0,index:i,speed:.22+i*.012,phase:i*2.1,body:{x:cfg.x,z:cfg.z,radius:.34},pause:i*.65,state:'walk',currentAction:null,finished:false};
     npcAgents.push(agent);npcCollisionBodies.push(agent.body);
     const first=actions.idle||actions.walk;if(first){first.play();agent.currentAction=actions.idle?'idle':'walk'}
    }
    console.info(npcAgents.length+' visiteurs humains réalistes chargés avec '+visitorModels.length+' modèles disponibles.');
    setHint(npcAgents.length+' visiteurs réalistes présents dans la galerie.');
   }catch(err){
    if(thisRun!==runToken)return;
    console.error('Chargement des visiteurs animés indisponible, activation des visiteurs de secours :',err);
    try{
     // Deuxième tentative sur la même bibliothèque, sans dépendre d'URL de modèles non vérifiées.
     const [{GLTFLoader},{clone:cloneSkinned}]=await Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js')
     ]);
     const retryLoader=new GLTFLoader();retryLoader.setCrossOrigin('anonymous');
     const retryResponse=await fetch('https://three.ws/api/avatars/library',{mode:'cors',cache:'no-store'});
     if(!retryResponse.ok)throw new Error('Bibliothèque de secours indisponible : HTTP '+retryResponse.status);
     const retryManifest=await retryResponse.json();
     const retryCatalogue=retryManifest.avatars||retryManifest.models||retryManifest.items||[];
     const retryAvatars=retryCatalogue.filter(a=>a?.url&&!/bot|robot|alien|monster|zombie|skeleton|animal/i.test(String(a.name||'')+' '+String(a.label||''))&&(typeof a.bytes!=='number'||a.bytes<18000000));
     const retryPreferred=['abe','peasant-man','lola-b-styperek','big-vegas','medea-by-m-arrebola'];
     const retryChosen=[];
     for(const name of retryPreferred){const item=retryAvatars.find(a=>a.name===name);if(item&&!retryChosen.includes(item))retryChosen.push(item)}
     for(const item of retryAvatars){if(retryChosen.length>=14)break;if(!retryChosen.includes(item))retryChosen.push(item)}
     if(!retryChosen.length)throw new Error('Aucun personnage humain dans le catalogue de secours.');
     const fallbackModels=[];
     for(const item of retryChosen){
      try{const loaded=await retryLoader.loadAsync(item.url);if(loaded?.scene)fallbackModels.push(loaded);if(fallbackModels.length>=5)break}
      catch(modelError){console.warn('Modèle de secours ignoré : '+(item.name||item.url),modelError)}
     }
     if(!fallbackModels.length)throw new Error('Tous les téléchargements de modèles humains ont échoué.');
     if(!active||thisRun!==runToken)return;
     const fallbackFind=(clips,patterns)=>clips.find(c=>patterns.some(p=>p.test(c.name)))||null;
     const fallbackLayouts=[
      {x:-1.55,z:3.0,route:[[-1.55,3.0,'walk'],[-1.55,1.0,'observe'],[-1.55,-1.7,'walk'],[-1.55,-2.1,'chat'],[-1.55,2.4,'walk']]},
      {x:1.55,z:-.4,route:[[1.55,-.4,'walk'],[1.55,-2.4,'observe'],[1.55,-4.8,'walk'],[1.55,-5.1,'photo'],[2.8,-7.2,'sit'],[1.55,-1.2,'walk']]},
      {x:-1.4,z:-5.2,route:[[-1.4,-5.2,'walk'],[-1.4,-3.0,'observe'],[-1.4,-.7,'walk'],[-1.4,-.4,'chat'],[-1.4,-4.7,'walk']]},
      {x:.95,z:13.35,route:[[.95,13.35,'walk'],[.95,7.8,'walk'],[1.55,5.1,'observe'],[1.45,1.2,'walk'],[1.35,.2,'chat'],[.95,7.8,'walk']]},
      {x:-1.2,z:-2.7,route:[[-1.2,-2.7,'walk'],[-1.2,-5.8,'observe'],[-1.2,-10.5,'walk'],[-1.2,-14.8,'walk'],[-1.2,-17.2,'walk'],[-1.2,-23.1,'walk',true]]}
     ];
     for(let i=0;i<fallbackLayouts.length;i++){
      const cfg=fallbackLayouts[i],source=fallbackModels[i],model=cloneSkinned(source.scene);
      const bounds=new THREE.Box3().setFromObject(model);
      model.scale.setScalar(1.10);
      const scaled=new THREE.Box3().setFromObject(model);
      model.position.set(cfg.x,-scaled.min.y,cfg.z);
      model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;if(o.material){o.material=o.material.clone();o.material.side=THREE.DoubleSide}}});
      scene.add(model);
      const rigBones={head:null,spine:null,hips:null,upperLegs:[],lowerLegs:[],arms:[],forearms:[],hands:[]},boneRest=new Map(),proceduralArms=[],proceduralLegs=[];
      model.traverse(o=>{
       if(!o.isBone)return;
       const n=o.name.toLowerCase();
       boneRest.set(o,{x:o.rotation.x,y:o.rotation.y,z:o.rotation.z,py:o.position.y});
       if(/head|neck/.test(n)&&!rigBones.head)rigBones.head=o;
       if(/spine|chest/.test(n)&&!rigBones.spine)rigBones.spine=o;
       if(/hips|pelvis/.test(n)&&!rigBones.hips)rigBones.hips=o;
       if(/upleg|thigh/.test(n)){rigBones.upperLegs.push(o);proceduralLegs.push(o)}
       if(/lowerleg|leftleg|rightleg|calf/.test(n))rigBones.lowerLegs.push(o);
       if(/arm/.test(n)&&!/forearm|hand/.test(n)){rigBones.arms.push(o);proceduralArms.push(o)}
       if(/forearm/.test(n))rigBones.forearms.push(o);
       if(/hand/.test(n))rigBones.hands.push(o);
      });
      const sourceClips=source.animations||[],walkClip=fallbackFind(sourceClips,[/walk/i]),idleClip=fallbackFind(sourceClips,[/idle/i,/stand/i]),sitClip=fallbackFind(sourceClips,[/sit/i]);
      const mixer=new THREE.AnimationMixer(model),actions={walk:walkClip?mixer.clipAction(walkClip):null,idle:idleClip?mixer.clipAction(idleClip):null,sit:sitClip?mixer.clipAction(sitClip):null,talk:idleClip?mixer.clipAction(idleClip):null,photo:idleClip?mixer.clipAction(idleClip):null};
      const route=cfg.route.map(p=>({point:new THREE.Vector3(p[0],0,p[1]),activity:p[2],exit:!!p[3]}));
      const agent={model,mixer,actions,rigBones,boneRest,route,target:0,index:i,speed:.18+i*.012,phase:i*2.1,body:{x:cfg.x,z:cfg.z,radius:.34},pause:i*.55,state:'walk',currentAction:null,finished:false,procedural:true,proceduralArms,proceduralLegs};
      npcAgents.push(agent);npcCollisionBodies.push(agent.body);
      const first=actions.idle||actions.walk;if(first){first.play();agent.currentAction=actions.idle?'idle':'walk'}
     }
     setHint(npcAgents.length+' visiteurs sont présents dans la galerie.');
     console.info('Visiteurs de secours chargés : '+npcAgents.length);
    }catch(fallbackError){
     console.error('Échec du modèle de secours des visiteurs :',fallbackError);
     setHint('Chargement des visiteurs impossible : '+String(fallbackError?.message||fallbackError));
    }
   }
  })();
  // Chargement indépendant de la réceptionniste : ne dépend pas du chargement des visiteurs.
  (async()=>{
   try{
    const [{GLTFLoader}]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js')]);
    const femaleLoader=new GLTFLoader();femaleLoader.setCrossOrigin('anonymous');
    const femaleGltf=await femaleLoader.loadAsync('https://cdn.mint.gg/owned-artifacts/c30e2628483b2cbd5e8aabeac94eefcc7f9c33871aed26dc61262579017c80e9');
    if(!active||thisRun!==runToken)return;
    const femaleRoot=new THREE.Group(),femaleFigure=femaleGltf.scene;
    const femaleBounds=new THREE.Box3().setFromObject(femaleFigure),femaleHeight=Math.max(.1,femaleBounds.max.y-femaleBounds.min.y);
    femaleFigure.scale.setScalar(2.45/femaleHeight);
    const femaleScaled=new THREE.Box3().setFromObject(femaleFigure);
    femaleFigure.position.set(0,-femaleScaled.min.y,0);
    femaleFigure.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;if(o.material){o.material=o.material.clone();o.material.side=THREE.DoubleSide}}});
    femaleRoot.add(femaleFigure);femaleRoot.position.set(0,0,20.92);femaleRoot.rotation.y=0;scene.add(femaleRoot);
    if(receptionHuman?.model)receptionHuman.model.visible=false;
    receptionist.visible=false;
    receptionHuman={model:femaleRoot,mixer:null,arms:[],staticFigure:true,baseY:0};
    // Filet de sécurité visuel : si le catalogue distant échoue, des visiteurs humains réalistes
    // apparaissent quand même à partir du modèle humain déjà chargé de la réception.
    setTimeout(()=>{
     if(!active||thisRun!==runToken||npcAgents.length||npcFallbackAgents.length)return;
     const fallbackRoutes=[
      {x:-1.55,z:3.0,route:[[-1.55,3.0,'walk'],[-1.55,1.0,'observe'],[-1.55,-1.7,'walk'],[-1.55,-2.1,'chat'],[-1.55,2.4,'walk']]},
      {x:1.55,z:-.4,route:[[1.55,-.4,'walk'],[1.55,-2.4,'observe'],[1.55,-4.8,'walk'],[1.55,-5.1,'photo'],[2.8,-7.2,'walk'],[1.55,-1.2,'walk']]},
      {x:-1.4,z:-5.2,route:[[-1.4,-5.2,'walk'],[-1.4,-3.0,'observe'],[-1.4,-.7,'walk'],[-1.4,-.4,'chat'],[-1.4,-4.7,'walk']]},
      {x:.95,z:13.35,route:[[.95,13.35,'walk'],[.95,7.8,'walk'],[1.55,5.1,'observe'],[1.45,1.2,'walk'],[1.35,.2,'chat'],[.95,7.8,'walk']]},
      {x:-1.2,z:-2.7,route:[[-1.2,-2.7,'walk'],[-1.2,-5.8,'observe'],[-1.2,-10.5,'walk'],[-1.2,-14.8,'walk'],[-1.2,-17.2,'walk'],[-1.2,-23.1,'walk',true]]}
     ];
     const outfitHues=[.08,.56,.91,.34,.64];
     for(let i=0;i<fallbackRoutes.length;i++){
      const cfg=fallbackRoutes[i],model=femaleRoot.clone(true),scale=.70+i*.045;
      model.scale.multiplyScalar(scale);model.position.set(cfg.x,0,cfg.z);model.rotation.y=i%2?Math.PI:0;
      model.traverse(o=>{
       if(!o.isMesh)return;
       o.castShadow=false;o.receiveShadow=false;
       const wasArray=Array.isArray(o.material),mats=wasArray?o.material:[o.material];
       const recolored=mats.map(material=>{
        const m=material.clone(),tag=(String(m.name||'')+' '+String(o.name||'')).toLowerCase();
        if(m.color&&!/skin|face|body|hand|head|hair|eye|teeth/i.test(tag)){
         const h=outfitHues[i];m.color.setHSL(h,.30,.34+(i%2)*.08);
        }
        return m;
       });
       o.material=wasArray?recolored:recolored[0];
      });
      // Accessoires discrets et différents pour éviter une rangée de clones identiques.
      const accessoryMat=new THREE.MeshStandardMaterial({color:[0x6b3f32,0x263e4a,0x8c7044,0x4c5546,0x593d56][i],roughness:.82});
      if(i===0||i===3){const bag=new THREE.Mesh(new THREE.BoxGeometry(.24,.30,.12),accessoryMat);bag.position.set(.30,.92,-.10);model.add(bag)}
      if(i===1||i===4){const scarf=new THREE.Mesh(new THREE.BoxGeometry(.30,.16,.12),accessoryMat);scarf.position.set(0,1.58,.08);model.add(scarf)}
      if(i===2){const phone=new THREE.Mesh(new THREE.BoxGeometry(.075,.14,.025),new THREE.MeshStandardMaterial({color:0x17191d,metalness:.35,roughness:.35}));phone.position.set(.20,1.24,.17);model.add(phone)}
      scene.add(model);
      const route=cfg.route.map(p=>({point:new THREE.Vector3(p[0],0,p[1]),activity:p[2],exit:!!p[3]}));
      const body={x:cfg.x,z:cfg.z,radius:.34};
      const rigBones={head:null,spine:null,hips:null,upperLegs:[],lowerLegs:[],arms:[],forearms:[],hands:[]};
      const agent={model,mixer:new THREE.AnimationMixer(model),actions:{},rigBones,boneRest:new Map(),route,target:0,index:i,speed:.16+i*.012,phase:i*2.1,body,pause:i*.55,state:'walk',currentAction:null,finished:false,staticFigure:true};
      npcAgents.push(agent);npcCollisionBodies.push(body);npcFallbackAgents.push(agent);
     }
     setHint('Visiteurs présents dans la galerie.');
     console.info('Visiteurs de secours affichés depuis le modèle humain chargé.');
    },9000);
    console.info('Réceptionniste féminine réaliste chargée indépendamment des visiteurs.');
   }catch(err){console.error('Impossible de charger le modèle féminin de la réceptionniste :',err);}
  })();
  const raycaster=new THREE.Raycaster(),center=new THREE.Vector2(0,0);let velocity=new THREE.Vector3(),direction=new THREE.Vector3(),prev=performance.now();
  function inspect(){raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit){const w=hit.object.userData.work;$('museum3dCardTitle').textContent=w.name||'Œuvre HEAVARIA';$('museum3dCard').hidden=false;$('museum3dCard').dataset.work=String(w.id||w.name);selected=w}else{$('museum3dCard').hidden=true;selected=null}}
  canvas.addEventListener('click',event=>{const pointer=controls.isLocked?center:new THREE.Vector2(event.offsetX/canvas.clientWidth*2-1,-(event.offsetY/canvas.clientHeight)*2+1);raycaster.setFromCamera(pointer,camera);if(ticketMesh?.visible&&!ticketCollected&&raycaster.intersectObject(ticketMesh,false).length){$('museumCollectTicket').click();return}if(ticketCollected&&!museumAccessGranted&&raycaster.intersectObjects(scannerGroup.children,true).length){scannerNotice.hidden=true;scanTicket.hidden=false;positionScannerPrompt();return}const receptionistTarget=receptionHuman?.model?.visible?receptionHuman.model:receptionist;if(receptionistTarget?.visible&&raycaster.intersectObject(receptionistTarget,true).length){reception.hidden=false;speakReception('Bonjour et bienvenue au musée HEAVARIA ! Un billet pour l’exposition, s’il vous plaît ?',0,4);return}if(!controls.isLocked&&!('ontouchstart'in window)){controls.lock();$('museum3dCenter').classList.add('hidden')}else if(controls.isLocked){inspect();if(selected)showDetails(selected)}});
  // Le verrouillage du pointeur est géré nativement par le navigateur.
  const reception=$('museumReception'),receptionLine=$('museumReceptionLine'),receptionActions=$('museumReceptionActions'),ticketPreview=$('museumTicketPreview'),scanTicket=$('museumScanTicket'),receptionFoot=$('museumReceptionFoot');
   scanTicket.textContent='Scanner le QR code';scanTicket.classList.add('museum-scanner-prompt');stage.appendChild(scanTicket);
   const scannerNotice=document.createElement('div');scannerNotice.className='museum-scanner-notice';scannerNotice.textContent='Rendez-vous au scanner près de la porte pour présenter votre billet.';scannerNotice.hidden=true;stage.appendChild(scannerNotice);
   let scannerNoticeTimer=0;
   function showScannerNotice(){scannerNotice.hidden=false;clearTimeout(scannerNoticeTimer);scannerNoticeTimer=setTimeout(()=>{scannerNotice.hidden=true},5200)}
   function positionScannerPrompt(){
    if(scanTicket.hidden)return;
    const p=scannerGroup.position.clone();p.y+=1.72;p.project(camera);
    const x=(p.x*.5+.5)*stage.clientWidth,y=(-p.y*.5+.5)*stage.clientHeight;
    const visible=p.z<1&&p.z>-1&&x>12&&x<stage.clientWidth-12&&y>12&&y<stage.clientHeight-12;
    scanTicket.style.left=visible?x+'px':'-9999px';scanTicket.style.top=visible?y+'px':'-9999px';
   }
  const speakReception=(line,from,to)=>{receptionLine.textContent=line;playReceptionAudio(from,to,line)};
  let ticketPrinted=false,ticketCollected=false,museumAccessGranted=false,declinedOnce=false;
  const receptionDone=()=>{reception.hidden=true;$('museum3dCenter').classList.add('hidden');if(!('ontouchstart'in window))controls.lock()};
  const printTicket=()=>{
   receptionLine.textContent='Le réceptionniste saisit vos informations sur son ordinateur…';receptionist.rotation.y=.08;receptionistTyping=true;
   playReceptionAudio(9,12);
   if(!window.heavariaPrinterAudio){window.heavariaPrinterAudio=new Audio('audio/bruit-imprimante/imprimante.mp3.mp3');window.heavariaPrinterAudio.preload='auto';window.heavariaPrinterAudio.volume=.48}
   const printerAudio=window.heavariaPrinterAudio;printerAudio.pause();printerAudio.currentTime=0;printerAudio.play().catch(err=>console.warn('Ajoutez audio/bruit-imprimante/imprimante.mp3.mp3 pour activer le bruit de l’imprimante.',err));
   setTimeout(()=>{if(!active)return;printerAudio.pause();printerAudio.currentTime=0;receptionistTyping=false;ticketPrinted=true;if(ticketMesh)ticketMesh.visible=true;ticketPreview.hidden=false;receptionFoot.textContent='Votre billet est prêt. Cliquez dessus pour le récupérer.';speakReception('Et voilà votre billet ! Vous pouvez le récupérer juste ici, dans ma main.',13,17)},2800);
  };
  $('museumReceptionYes').addEventListener('click',()=>{
   receptionActions.hidden=true;receptionFoot.textContent='Le réceptionniste prépare votre billet…';
   if(declinedOnce){speakReception('Ah, excellente décision ! Je savais bien que vous ne pouviez pas résister à une petite visite chez HEAVARIA !',42,48);setTimeout(()=>{if(active)printTicket()},6100)}
   else{speakReception('Avec plaisir ! Un petit instant, je vais vous préparer ça.',5,8);setTimeout(()=>{if(active)printTicket()},4000)}
  });
  $('museumReceptionNo').addEventListener('click',()=>{
   receptionActions.hidden=true;receptionFoot.textContent='Le réceptionniste attend votre décision…';declinedOnce=true;
   speakReception('Oh… pas de billet ? Moi qui venais tout juste de faire chauffer mon imprimante ! Bon, je vais devoir garder ce chef-d’œuvre pour moi !',35,41);
   setTimeout(()=>{if(!active)return;receptionLine.textContent='Le réceptionniste vous adresse un sourire amusé.';receptionActions.hidden=false;$('museumReceptionYes').textContent='Bon… allez, un billet !';$('museumReceptionNo').textContent='Toujours pas'},6500)
  });
  $('museumCollectTicket').addEventListener('click',()=>{if(!ticketPrinted)return;ticketCollected=true;ticketMesh.visible=false;ticketPreview.hidden=true;scanTicket.hidden=true;showScannerNotice();receptionFoot.textContent='Billet récupéré !';speakReception('Parfait, merci beaucoup ! Vous pouvez maintenant scanner votre billet auprès du lecteur, juste à côté du guichet. Je vous souhaite une excellente visite !',19,25)});
  scanTicket.addEventListener('click',()=>{if(!ticketCollected)return;scanTicket.hidden=true;animateScanner();scanTicket.disabled=true;scanTicket.textContent='Lecture en cours…';receptionFoot.textContent='Le lecteur analyse votre billet…';speakReception('Billet reconnu ! Les portes de l’exposition HEAVARIA vont s’ouvrir. Bonne visite et profitez bien de votre découverte !',26,33);museumAccessGranted=true;setTimeout(()=>{if(!active)return;scanTicket.textContent='✓ Billet validé';receptionFoot.textContent='Accès autorisé · Excellente visite !';openDoors();setTimeout(receptionDone,1300)},1700)});
  $('museum3dCenter').addEventListener('click',()=>{if(!museumAccessGranted)return; if(!('ontouchstart'in window))controls.lock();});
  $('museum3dExit').addEventListener('click',close);
  $('museum3dCardOpen').addEventListener('click',()=>showDetails(selected));
  $('museum3dGuide').addEventListener('click',()=>guideNarration(selected));
  const sitButton=$('museum3dSit');
  const atNuitRoseeBench=()=>Math.abs(camera.position.x-3.02)<.62&&Math.abs(camera.position.z+7.5)<.95;const toggleSeat=()=>{if(isSeated){isSeated=false;sitButton.textContent='S’asseoir';setHint('Vous êtes debout. Bonne visite !')}else if(atNuitRoseeBench()){isSeated=true;camera.position.x=3.02;camera.position.z=-7.5;move={f:0,b:0,l:0,r:0};setHint('Prenez un instant pour admirer la galerie. Appuyez sur E pour vous relever.')}};
  sitButton.addEventListener('click',toggleSeat);
  const joystick=$('museum3dJoystick'),joystickKnob=$('museum3dJoystickKnob');let joystickPointer=null;
  const updateJoystick=e=>{if(joystickPointer!==e.pointerId)return;const rect=joystick.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,max=rect.width*.34,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),scale=len>max?max/len:1,nx=dx*scale/max,ny=dy*scale/max;joystickKnob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;move.l=Math.max(0,-nx);move.r=Math.max(0,nx);move.f=Math.max(0,-ny);move.b=Math.max(0,ny)};
  const resetJoystick=e=>{if(joystickPointer!==e.pointerId)return;joystickPointer=null;joystickKnob.style.transform='translate(0,0)';move={f:0,b:0,l:0,r:0}};
  joystick.addEventListener('pointerdown',e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoystick(e)});
  joystick.addEventListener('pointermove',updateJoystick);joystick.addEventListener('pointerup',resetJoystick);joystick.addEventListener('pointercancel',resetJoystick);joystick.addEventListener('lostpointercapture',()=>{joystickPointer=null;joystickKnob.style.transform='translate(0,0)';move={f:0,b:0,l:0,r:0}});
  const keys={KeyW:'f',KeyZ:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyQ:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
  const down=e=>{if(e.code==='KeyE'){if(isSeated||atNuitRoseeBench())toggleSeat();return}if(keys[e.code]&&!isSeated){move[keys[e.code]]=1;e.preventDefault()}},up=e=>{if(keys[e.code])move[keys[e.code]]=0};document.addEventListener('keydown',down);document.addEventListener('keyup',up);
  stage.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(e.target.closest('.museum3d-mobile')||t.clientX<stage.getBoundingClientRect().left+stage.clientWidth*.42)return;lastTouch={id:t.identifier,x:t.clientX,y:t.clientY}},{passive:true});
  stage.addEventListener('touchmove',e=>{if(!lastTouch)return;const t=Array.from(e.touches).find(t=>t.identifier===lastTouch.id);if(!t)return;const dx=t.clientX-lastTouch.x,dy=t.clientY-lastTouch.y;camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;camera.rotation.x=clamp(camera.rotation.x-dy*.004,-1.25,1.25);lastTouch={id:t.identifier,x:t.clientX,y:t.clientY}},{passive:true});
  stage.addEventListener('touchend',e=>{if(!lastTouch)return;const t=Array.from(e.changedTouches).find(t=>t.identifier===lastTouch.id);if(t){const dx=t.clientX-lastTouch.x,dy=t.clientY-lastTouch.y;if(Math.abs(dx)+Math.abs(dy)<18){raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit?.object.userData.infoPlate)showDetails(hit.object.userData.work)}}lastTouch=null});
  stage.addEventListener('touchcancel',()=>{lastTouch=null},{passive:true});
  stage.addEventListener('dblclick',()=>{raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit?.object.userData.infoPlate)showDetails(hit.object.userData.work)});
  clock=new THREE.Clock();
  function animate(now){if(!active)return;raf=requestAnimationFrame(animate);
   // Dessiner immédiatement chaque image : une erreur secondaire (PNJ/animation) ne doit jamais laisser le canvas vide.
   try{renderer.render(scene,camera)}catch(renderError){console.error('Rendu du musée:',renderError)}
    if(!scanTicket.hidden)positionScannerPrompt();
   for(const layer of animatedOutdoorTextures)layer.draw();const dt=Math.min((now-prev)/1000,.05);prev=now;
   const nearBench=Math.abs(camera.position.x-3.02)<.62&&Math.abs(camera.position.z+7.5)<.95;
   sitButton.hidden=!(nearBench||isSeated);sitButton.textContent=isSeated?'Se relever':'S’asseoir · E';$('museum3dSeatHint').hidden=!(nearBench||isSeated);$('museum3dSeatHint').textContent=isSeated?'PAUSE EN COURS · APPUYEZ SUR E POUR VOUS RELEVER':'ESPACE DÉTENTE · APPUYEZ SUR E POUR VOUS ASSEOIR';
   if(isSeated||(!museumAccessGranted&&camera.position.z<10.8))move={f:0,b:0,l:0,r:0};;if(receptionistTyping){recLeftArm.rotation.x=Math.sin(now*.018)*.3;recRightArm.rotation.x=Math.sin(now*.018+1.4)*.3;}
   direction.set(move.r-move.l,0,move.b-move.f);const moving=direction.lengthSq()>0;if(moving){direction.normalize();const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const wish=forward.multiplyScalar(-direction.z).add(right.multiplyScalar(direction.x));velocity.lerp(wish.multiplyScalar(2.75),1-Math.exp(-12*dt));}else velocity.multiplyScalar(Math.exp(-14*dt));const previous=camera.position.clone(),proposed=previous.clone().addScaledVector(velocity,dt),radius=.38;
   const collides=(x,z)=>{
    if(x < -4.48+radius || x > 4.48-radius || z < -24.2+radius || z > 25.8-radius)return true;
    if(!doorsOpened&&z>9.05-radius&&z<10.95+radius&&Math.abs(x)<2.05)return true;
    if(!exitOpened&&z< -16.0+radius&&z> -18.2-radius&&Math.abs(x)<2.05)return true;
    for(const side of [-1,1])for(let pz=13;pz>=-15;pz-=5.1){const dx=x-side*4.56,dz=z-pz;if(dx*dx+dz*dz<.62*.62)return true}
    for(const npc of npcCollisionBodies){const dx=x-npc.x,dz=z-npc.z;if(dx*dx+dz*dz<(radius+npc.radius)**2)return true}if(x>3.18&&x<4.25&&Math.abs(z+7.5)<.98)return true
    return false;
   };
   let nx=proposed.x,nz=previous.z;if(!collides(nx,nz))camera.position.x=nx;else velocity.x=0;
   nx=camera.position.x;nz=proposed.z;if(!collides(nx,nz))camera.position.z=nz;else velocity.z=0;
   camera.position.x=clamp(camera.position.x,-4.05,4.05);camera.position.z=clamp(camera.position.z,-24.0,25.2);const stairProgress=clamp((-camera.position.z-16.2)/7.0,0,1);const targetEye=isSeated?1.08:1.68-stairProgress*1.35;camera.position.y=THREE.MathUtils.damp(camera.position.y,targetEye,5,dt);if(camera.position.z<-14.7)openExit();if(camera.position.z<-23.1&&!finale.dataset.shown){finale.dataset.shown='true';finale.hidden=false;finale.style.display='flex';showSouvenirTicket();}
   // Déplacement des visiteurs : trajectoires lentes, pauses d'observation et évitement des murs, du public et des autres visiteurs.
   if(receptionHuman){if(receptionHuman.mixer)receptionHuman.mixer.update(dt);if(receptionHuman.staticFigure){const sway=receptionistTyping?Math.sin(now*.012)*.018:Math.sin(now*.0018)*.008;receptionHuman.model.rotation.y=sway;receptionHuman.model.position.y=.006+Math.sin(now*.0024)*.006}else{for(let i=0;i<receptionHuman.arms.length;i++){const a=receptionHuman.arms[i],wave=receptionistTyping?Math.sin(now*.014+i*1.1):0;a.bone.rotation.x=a.rest.x+(receptionistTyping?(a.forearm?.18:.12)*wave:0);a.bone.rotation.y=a.rest.y+(receptionistTyping?(a.forearm?.08:.04)*Math.cos(now*.014+i):0);a.bone.rotation.z=a.rest.z+(receptionistTyping?(a.forearm?.1:.2)*Math.sin(now*.014+i*.8):0)}}}
   for(const agent of npcAgents){
    if(agent.finished)continue;
    agent.mixer.update(dt);
    if(agent.procedural){const swing=Math.sin(now*.0045+agent.phase)*.24*(agent.pause>0?0.12:1);for(let ai=0;ai<agent.proceduralArms.length;ai++)agent.proceduralArms[ai].rotation.x=ai===0?swing:-swing;for(let li=0;li<(agent.proceduralLegs||[]).length;li++)agent.proceduralLegs[li].rotation.x=Math.sin(now*.0045+agent.phase+(li?Math.PI:0))*.16*(agent.pause>0?0:1);}
    agent.pause=Math.max(0,agent.pause-dt);
    // Pose assise procédurale si le modèle n'inclut pas d'animation dédiée.
    if(agent.state==='sit'&&agent.pause>0&&!agent.actions.sit){
     for(const bone of agent.rigBones.upperLegs){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x-1.05}
     for(const bone of agent.rigBones.lowerLegs){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x+1.18}
     if(agent.rigBones.spine){const rest=agent.boneRest.get(agent.rigBones.spine);agent.rigBones.spine.rotation.x=rest.x-.08}if(agent.rigBones.hips){const rest=agent.boneRest.get(agent.rigBones.hips);agent.rigBones.hips.position.y=rest.py-.10}for(const bone of agent.rigBones.arms){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x;bone.rotation.y=rest.y;bone.rotation.z=rest.z}
    }else{
     for(const bone of [...agent.rigBones.upperLegs,...agent.rigBones.lowerLegs,agent.rigBones.spine,agent.rigBones.hips].filter(Boolean)){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x;if(bone===agent.rigBones.hips)bone.position.y=rest.py}
    }
    const chatting=agent.state==='chat'&&agent.pause>0,observing=agent.state==='observe'&&agent.pause>0,photographing=agent.state==='photo'&&agent.pause>0;
    if(agent.rigBones.head){const rest=agent.boneRest.get(agent.rigBones.head);agent.rigBones.head.rotation.y=rest.y+(chatting?Math.sin(now*.0025+agent.phase)*.2:observing?Math.sin(now*.0014+agent.phase)*.12:0);agent.rigBones.head.rotation.x=rest.x+(chatting?Math.max(0,Math.sin(now*.004+agent.phase))*.13:observing?Math.sin(now*.0018+agent.phase)*.045:0)}
    // Gestes discrets : hochements de tête en conversation, bras qui désigne une toile, téléphone tenu pour une photo.
    for(let ai=0;ai<agent.rigBones.arms.length;ai++){
     const bone=agent.rigBones.arms[ai],rest=agent.boneRest.get(bone),pointing=observing&&ai===agent.index%Math.max(1,agent.rigBones.arms.length);
     const gesture=chatting?Math.sin(now*.0032+agent.phase+ai)*.12:pointing?.34+Math.sin(now*.002+agent.phase)*.055:photographing?.48:0;
     bone.rotation.x=rest.x+gesture;
     bone.rotation.z=rest.z+(pointing?(ai===0?-.48:.48):photographing?(ai===0?-.24:.24):chatting?Math.sin(now*.0028+agent.phase+ai)*.1:0);
    }
    for(let fi=0;fi<agent.rigBones.forearms.length;fi++){const bone=agent.rigBones.forearms[fi],rest=agent.boneRest.get(bone);bone.rotation.x=rest.x+(observing&&fi===agent.index%Math.max(1,agent.rigBones.forearms.length)?-.62:photographing?-.72:chatting?Math.sin(now*.003+agent.phase+fi)*.12:0)}
    for(const bone of agent.rigBones.hands){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x+(photographing?-.16:0)}
    const target=agent.route[agent.target];
    const dx=target.point.x-agent.model.position.x,dz=target.point.z-agent.model.position.z,dist=Math.hypot(dx,dz);
    const playAgentAction=name=>{if(agent.currentAction===name)return;const next=agent.actions[name]||agent.actions.idle||agent.actions.walk;if(!next)return;Object.values(agent.actions).forEach(action=>{if(action&&action!==next)action.fadeOut(.22)});next.reset().fadeIn(.22).play();agent.currentAction=name};
    if(dist<.24){if(target.exit){agent.finished=true;agent.model.visible=false;agent.body.x=999;agent.body.z=999;continue}agent.state=target.activity||'observe';agent.target=(agent.target+1)%agent.route.length;agent.pause=agent.state==='sit'?6.5:agent.state==='chat'?5.8:agent.state==='observe'?4.8:agent.state==='photo'?4.2:1.4;if(agent.state==='observe')agent.model.rotation.y=agent.model.position.x<0?-Math.PI/2:Math.PI/2;playAgentAction(agent.state==='sit'?'sit':agent.state==='photo'?'photo':agent.state==='chat'?'talk':'idle');continue}
    if(agent.pause>0){if(agent.state==='photo'){agent.model.rotation.y=Math.PI/2;playAgentAction('photo')}else if(agent.state==='chat'){const partner=npcAgents.find(o=>o!==agent&&Math.hypot(o.model.position.x-agent.model.position.x,o.model.position.z-agent.model.position.z)<2.2);if(partner){agent.model.rotation.y=Math.atan2(partner.model.position.x-agent.model.position.x,partner.model.position.z-agent.model.position.z);playAgentAction('talk')}}continue}
    playAgentAction('walk');
    let vx=dx/Math.max(dist,.001),vz=dz/Math.max(dist,.001);
    // Évitement doux des autres visiteurs et du visiteur contrôlé.
    for(const other of npcAgents){if(other===agent)continue;const ox=agent.model.position.x-other.model.position.x,oz=agent.model.position.z-other.model.position.z,od=Math.hypot(ox,oz);if(od<.95&&od>.001){vx+=ox/od*.9;vz+=oz/od*.9}}
    const px=agent.model.position.x-camera.position.x,pz=agent.model.position.z-camera.position.z,pd=Math.hypot(px,pz);
    if(pd<1.05&&pd>.001){vx+=px/pd*1.8;vz+=pz/pd*1.8}
    const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;
    const nx=agent.model.position.x+vx*agent.speed*dt,nz=agent.model.position.z+vz*agent.speed*dt;
    const nearSideWall=Math.abs(nx)>3.72;
    const atEntranceWall=!doorsOpened&&nz>9.05&&nz<10.95&&Math.abs(nx)<2.05;
    const atExitWall=!exitOpened&&nz< -15.15&&nz> -18.2&&Math.abs(nx)<2.05;
    if(atEntranceWall)openDoors();
    if(atExitWall)openExit();
    const atBench=nx>3.18&&nx<4.25&&Math.abs(nz+7.5)<.98;const blocked=nearSideWall||nz< -24.0||nz>14.2||(atEntranceWall&&!doorsOpened)||(atExitWall&&!exitOpened)||atBench||npcAgents.some(o=>o!==agent&&Math.hypot(nx-o.model.position.x,nz-o.model.position.z)<.72)||Math.hypot(nx-camera.position.x,nz-camera.position.z)<.76;
    if(!blocked){agent.model.position.x=nx;agent.model.position.z=nz;agent.body.x=nx;agent.body.z=nz;agent.model.rotation.y=Math.atan2(vx,vz)}
    else{agent.pause=.45;agent.target=(agent.target+1)%agent.route.length}
   }
  }
  const resize=()=>{if(!renderer)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight)};window.addEventListener('resize',resize);
  setHint('Cliquez sur la réceptionniste pour lui parler · ZQSD / WASD pour vous déplacer · Souris pour regarder');
  $('museum3dCenter').textContent='';$('museum3dCenter').classList.add('hidden');
  requestAnimationFrame(animate);
 }catch(err){console.error('Musée 3D:',err);setHint('Erreur de chargement : '+(err?.message||'moteur 3D indisponible'));$('museum3dCenter').textContent='Le musée 3D n’a pas pu démarrer : '+(err?.message||'erreur inconnue');}
}
function parquetTexture(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const g=c.getContext('2d');g.fillStyle='#4b2e20';g.fillRect(0,0,1024,1024);const colors=['#8c6240','#a47750','#6f4932','#bb9064','#795137'];for(let y=0;y<1024;y+=128){for(let x=0;x<1024;x+=128){g.save();g.translate(x+64,y+64);g.rotate(Math.PI/4);g.fillStyle=colors[(Math.floor(x/128)+Math.floor(y/128))%colors.length];g.fillRect(-42,-42,84,84);g.strokeStyle='#d2b18a';g.lineWidth=3;g.strokeRect(-42,-42,84,84);g.strokeStyle='#493020';g.lineWidth=5;g.strokeRect(-49,-49,98,98);g.restore();}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,5);t.anisotropy=8;return t}
function brickTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#594432';x.fillRect(0,0,512,512);for(let y=0;y<512;y+=42){const offset=(Math.floor(y/42)%2)*54;for(let xx=-60;xx<570;xx+=108){x.fillStyle=['#80654a','#72583f','#8b7052','#685039'][Math.floor(Math.random()*4)];x.fillRect(xx+offset+2,y+2,104,38)}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,5);return t}
function open(){
 if(active)return;
 works=usable(window.HEAVARIA_WORKS||[]);
 intro.hidden=true;hall.hidden=false;finale.hidden=true;
 root.classList.add('open');root.setAttribute('aria-hidden','false');
 document.body.style.overflow='hidden';
 try{
  const launch=start3D();
  if(launch&&typeof launch.catch==='function')launch.catch(error=>{
   console.error('Impossible de démarrer le musée HEAVARIA :',error);
   active=false;
   const panel=$('museum3dCenter');
   if(panel){panel.textContent='Le musée n’a pas pu démarrer : '+(error?.message||'erreur de chargement')+'. Réessayez dans quelques instants.';panel.classList.remove('hidden')}
  });
 }catch(error){
  console.error('Erreur au lancement du musée HEAVARIA :',error);
  active=false;
  const panel=$('museum3dCenter');
  if(panel){panel.textContent='Le musée n’a pas pu démarrer : '+(error?.message||'erreur de chargement');panel.classList.remove('hidden')}
 }
}
function enter(){openDoors();if(!('ontouchstart'in window))controls?.lock?.();}
$('museumLaunch')?.addEventListener('click',open);
document.addEventListener('click',event=>{const launch=event.target.closest?.('#museumLaunch');if(launch){event.preventDefault();open()}},true);$('museumEnter')?.addEventListener('click',enter);$('museumClose').addEventListener('click',close);$('museumExit')?.addEventListener('click',close);
$('museumArtModalClose').addEventListener('click',()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true')});
root.addEventListener('touchstart',e=>{if(e.target.closest('.museum3d-stage'))return},{passive:true});
document.addEventListener('keydown',e=>{if(!root.classList.contains('open'))return;if(e.key==='Escape'&&modal.classList.contains('open')){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}});
window.addEventListener('heavaria:works-ready',e=>{works=usable(e.detail)});
})();