(()=> {
const $=id=>document.getElementById(id);
const root=$('museumExperience'),intro=$('museumIntro'),hall=$('museumHall'),finale=$('museumFinale'),modal=$('museumArtModal');
if(!root||!hall)return;
let THREE,controls,renderer,scene,camera,raf=0,active=false,locked=false,works=[],paintings=[],selected=null;
let move={f:0,b:0,l:0,r:0},yawTouch=0,pitchTouch=0,lastTouch=null,clock,musicAudio=null,ambienceAudio=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const usable=a=>(a||[]).filter(w=>w&&w.image&&w.status!=='masque'&&w.status!=='masquee');
function stopMuseumAudio(){[musicAudio,ambienceAudio].forEach(a=>{if(a){a.pause();a.currentTime=0}})}
function close(){stopMuseumAudio();active=false;cancelAnimationFrame(raf);if(controls?.isLocked)controls.unlock();root.classList.remove('open','museum-first-person');root.setAttribute('aria-hidden','true');modal.classList.remove('open');document.body.style.overflow='';if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null}}
function showDetails(w){if(!w)return;selected=w;$('museumModalImage').src=w.image;$('museumModalImage').alt=w.name||'Œuvre HEAVARIA';$('museumModalTitle').textContent=w.name||'Œuvre HEAVARIA';$('museumModalDescription').textContent=w.description||'';$('museumModalDimensions').textContent=w.dimensions?'Dimensions : '+w.dimensions:'';modal.classList.add('open');modal.setAttribute('aria-hidden','false');if(controls?.isLocked)controls.unlock()}
function setHint(t){const e=$('museum3dHint');if(e)e.textContent=t}
function buildHUD(){
 hall.classList.add('museum-first-person');
 const stage=document.createElement('div');stage.className='museum-3d-stage';stage.id='museum3dStage';
 stage.innerHTML='<div class="museum3d-top"><span>HEAVARIA · GALERIE IMMERSIVE</span><span id="museum3dRoom">AILE PRINCIPALE</span></div><div class="museum3d-center" id="museum3dCenter">Cliquez pour entrer dans le musée</div><div class="museum3d-crosshair">＋</div><div class="museum3d-bottom"><span>WASD / ZQSD · SE DÉPLACER</span><span>SOURIS · REGARDER AUTOUR</span><button type="button" id="museum3dExit">QUITTER LA VISITE</button></div><div class="museum3d-mobile" id="museum3dMobile"><div class="museum3d-pad"><button data-move="f">▲</button><div><button data-move="l">◀</button><button data-move="b">▼</button><button data-move="r">▶</button></div></div><span>Glisser pour regarder</span></div><div class="museum3d-card" id="museum3dCard" hidden><span>ŒUVRE HEAVARIA</span><strong id="museum3dCardTitle"></strong><button type="button" id="museum3dCardOpen">Observer l’œuvre ↗</button></div>'+"<div class=\"museum-audio-dock\" id=\"museumAudioDock\">\n <button class=\"museum-audio-tab\" id=\"museumAudioTab\" type=\"button\" aria-expanded=\"true\">SON & MUSIQUE <span>⌄</span></button>\n <div class=\"museum-audio-panel\" id=\"museumAudioPanel\">\n  <div class=\"museum-audio-section\"><div class=\"museum-audio-heading\"><strong>Musique</strong><button type=\"button\" id=\"museumMusicMute\" aria-pressed=\"false\">Couper</button></div>\n   <select id=\"museumMusicSelect\" aria-label=\"Choisir une musique\"><option value=\"\">Choisir un morceau</option><option value=\"who-knows\">Daniel Caesar — Who Knows</option><option value=\"yebba\">Drake — Yebba’s Heartbreak</option><option value=\"louvre\">Ambiance du Louvre — Whispers, footsteps</option><option value=\"congratulations\">Mac Miller — Congratulations</option></select>\n   <div class=\"museum-audio-controls\"><button type=\"button\" id=\"museumMusicPlay\">▶ Lire</button><button type=\"button\" id=\"museumMusicPause\">Ⅱ Pause</button></div>\n   <label>Volume musique <input id=\"museumMusicVolume\" type=\"range\" min=\"0\" max=\"1\" step=\".01\" value=\".55\"></label>\n  </div>\n  <div class=\"museum-audio-section\"><div class=\"museum-audio-heading\"><strong>Ambiance du musée</strong><button type=\"button\" id=\"museumAmbienceMute\" aria-pressed=\"false\">Couper</button></div>\n   <p>Chuchotements et pas</p><label>Volume ambiance <input id=\"museumAmbienceVolume\" type=\"range\" min=\"0\" max=\"1\" step=\".01\" value=\".32\"></label>\n  </div>\n  <p class=\"museum-audio-note\" id=\"museumAudioStatus\" aria-live=\"polite\">Choisis ta musique. L'ambiance démarre à l'entrée.</p>\n </div>\n</div>";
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
 if(active)return;active=true;works=usable(window.HEAVARIA_WORKS||[]);
 const {stage,canvas}=buildHUD();
 setupMuseumAudio();
 setHint('Chargement du musée 3D…');
 try{
  THREE=await import('https://esm.sh/three@0.160.0');
  // Contrôles souris natifs : aucun module de contrôle externe requis.
  if(!active)return;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x17130f);scene.fog=new THREE.FogExp2(0x17130f,.027);
  camera=new THREE.PerspectiveCamera(73,innerWidth/innerHeight,.1,100);camera.position.set(0,1.68,14.2);scene.add(camera);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(stage.clientWidth,stage.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  controls={isLocked:false,lock(){renderer.domElement.requestPointerLock?.()},unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}};document.addEventListener('pointerlockchange',()=>{locked=!!document.pointerLockElement;controls.isLocked=locked;if(locked){$('museum3dCenter').classList.add('hidden')}else if(active){$('museum3dCenter').classList.remove('hidden')}});document.addEventListener('mousemove',e=>{if(!controls.isLocked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x=clamp(camera.rotation.x-e.movementY*.0022,-1.35,1.35)});scene.add(new THREE.HemisphereLight(0xffe9c8,0x21170f,1.05));
  const ambient=new THREE.AmbientLight(0xffd9a0,.25);scene.add(ambient);
  const mat=(color,rough=.8)=>new THREE.MeshStandardMaterial({color,roughness:rough});
  // Galerie classique HEAVARIA : boiseries, panneaux, pilastres, corniches, verrière et parquet.

  const redWall=mat(0x9b6670,.88),ivory=mat(0xffffff,.82),ivoryLight=mat(0xffffff,.72),trim=mat(0x55483b,.8),gold=mat(0xb28b4f,.38),ceilingMat=mat(0xffffff,.9),darkWood=mat(0x38251a,.5),glass=new THREE.MeshPhysicalMaterial({color:0xd9e4e0,roughness:.12,metalness:.08,transparent:true,opacity:.38});
  const floorMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.48});
  const pbrLoader=new THREE.TextureLoader();
  const setPbr=(material,urls,repeatX=1,repeatY=1)=>{
   const load=(url,apply,color=false)=>pbrLoader.load(url,tex=>{tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(color)tex.colorSpace=THREE.SRGBColorSpace;apply(tex);material.needsUpdate=true},undefined,err=>console.warn('Texture PBR indisponible',url,err));
   if(urls.color)load(urls.color,t=>material.map=t,true);
   if(urls.normal)load(urls.normal,t=>{material.normalMap=t;material.normalScale.set(.7,.7)});
   if(urls.rough)load(urls.rough,t=>material.roughnessMap=t);
  };
  // Textures photographiques PBR Poly Haven CC0.
  const woodMaps={color:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/wood_floor/wood_floor_diff_4k.jpg',normal:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/wood_floor/wood_floor_nor_gl_4k.jpg',rough:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/wood_floor/wood_floor_rough_4k.jpg'};
  const plasterMaps={color:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/white_plaster_02/white_plaster_02_diff_4k.jpg',normal:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/white_plaster_02/white_plaster_02_nor_gl_4k.jpg',rough:'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/white_plaster_02/white_plaster_02_rough_4k.jpg'};
  setPbr(floorMat,woodMaps,6,18);setPbr(redWall,plasterMaps,5,2);setPbr(ivory,plasterMaps,4,2);setPbr(ivoryLight,plasterMaps,2,2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,32),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.04,-1);floor.receiveShadow=true;scene.add(floor);
  const ceiling=new THREE.Mesh(new THREE.PlaneGeometry(10,32),ceilingMat);ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,5.25,-1);scene.add(ceiling);
  const makeBox=(w,h,d,material,x,y,z,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
  // Extérieurs 3D visibles par les fenêtres : jardins, allées, arbres et architecture lointaine.
  const outdoorMat=(color,rough=.9)=>{const m=new THREE.MeshStandardMaterial({color,roughness:rough});m.fog=false;return m};
  const grassMat=outdoorMat(0x526d45),pathMat=outdoorMat(0xb6a58a),stoneMat=outdoorMat(0x9d9788);
  const barkMat=outdoorMat(0x59402c),leafMats=[outdoorMat(0x3f6340),outdoorMat(0x527448),outdoorMat(0x668052),outdoorMat(0x74865a)];
  const hedgeMat=outdoorMat(0x385b3b),facadeMat=outdoorMat(0xd0c5ae),roofMat=outdoorMat(0x65564b),windowMat=outdoorMat(0x526d78,.3);
  const skyMat=new THREE.MeshBasicMaterial({color:0x9bbdce,side:THREE.DoubleSide});skyMat.fog=false;
  const trunkGeo=new THREE.CylinderGeometry(.13,.22,3.2,9),shrubGeo=new THREE.SphereGeometry(1,12,10);
  // Canopées organiques : sphères déformées pour éviter l'aspect boules parfaitement régulières.
  const crownGeo=new THREE.SphereGeometry(1,20,16);
  {const p=crownGeo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.075*Math.sin(x*11+y*7)*Math.cos(z*9-y*5)+.035*Math.sin(z*17+x*4);p.setXYZ(i,x*n,y*n,z*n)}p.needsUpdate=true;crownGeo.computeVertexNormals();}
  const branchGeo=new THREE.CylinderGeometry(.045,.095,1,7);
  const outdoorGardens=[];
  const outdoorBackdrops=[];

  for(const side of [-1,1]){
    const garden=new THREE.Group();scene.add(garden);outdoorGardens.push(garden);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(19,36),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(side*15,-.12,-1);ground.receiveShadow=true;garden.add(ground);
    const path=new THREE.Mesh(new THREE.PlaneGeometry(2.7,36),pathMat);path.rotation.x=-Math.PI/2;path.position.set(side*11.2,-.105,-1);garden.add(path);
    for(let z=-17;z<=15;z+=2.2){const edge=new THREE.Mesh(new THREE.BoxGeometry(.08,.035,.12),stoneMat);edge.position.set(side*9.78,-.07,z);garden.add(edge)}
    const sky=new THREE.Mesh(new THREE.PlaneGeometry(36,16),skyMat);sky.rotation.y=Math.PI/2;sky.position.set(side*27,8,-1);garden.add(sky);outdoorBackdrops.push(sky);
    const facade=new THREE.Mesh(new THREE.BoxGeometry(.55,7.2,35),facadeMat);facade.position.set(side*24,3.55,-1);facade.castShadow=true;garden.add(facade);outdoorBackdrops.push(facade);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(1.05,.42,35.8),roofMat);roof.position.set(side*24,7.28,-1);garden.add(roof);outdoorBackdrops.push(roof);
    const cornice=new THREE.Mesh(new THREE.BoxGeometry(.82,.22,35.3),stoneMat);cornice.position.set(side*23.65,6.85,-1);garden.add(cornice);outdoorBackdrops.push(cornice);
    for(let z=-15;z<=13;z+=3.5){
      const win=new THREE.Mesh(new THREE.BoxGeometry(.08,1.45,1.05),windowMat);win.position.set(side*23.69,3.9,z);garden.add(win);outdoorBackdrops.push(win);
      for(const dz of [-.57,.57]){const frame=new THREE.Mesh(new THREE.BoxGeometry(.12,1.62,.08),stoneMat);frame.position.set(side*23.62,3.9,z+dz);garden.add(frame);outdoorBackdrops.push(frame)}
      const sill=new THREE.Mesh(new THREE.BoxGeometry(.32,.1,1.25),stoneMat);sill.position.set(side*23.55,3.08,z);garden.add(sill);outdoorBackdrops.push(sill);
    }
    const treeSpots=[[8.7,8,5.5],[13.2,4,4.7],[17.1,10,5.8],[9.1,-1.2,4.8],[15.8,-4.7,5.6],[19.1,-1.5,4.5],[8.8,-10.8,5.4],[13.7,-14,4.8],[18.2,-10,5.7]];
    for(let ti=0;ti<treeSpots.length;ti++){
      const [dist,z,h]=treeSpots[ti],x=side*dist;
      const trunk=new THREE.Mesh(trunkGeo,barkMat);trunk.scale.y=h/3.2;trunk.position.set(x,h*.48,z);trunk.castShadow=true;garden.add(trunk);
      // Branches visibles entre le tronc et le feuillage, avec des inclinaisons naturelles.
      for(let b=0;b<4;b++){
        const a=b*Math.PI*.5+ti*.73,len=.95+(b%2)*.42,branch=new THREE.Mesh(branchGeo,barkMat);
        branch.position.set(x+Math.cos(a)*len*.42,h*.58+(b%2)*.22,z+Math.sin(a)*len*.42);
        branch.scale.y=len;branch.rotation.z=-Math.cos(a)*.72;branch.rotation.x=Math.sin(a)*.72;branch.castShadow=true;garden.add(branch);
      }
      // Plusieurs masses de feuillage irrégulières, de tailles et de tons différents.
      for(let k=0;k<9;k++){
        const angle=k*2.399+ti*.41,ring=k<3?.28:1.02+(k%3)*.16;
        const crown=new THREE.Mesh(crownGeo,leafMats[(ti+k)%leafMats.length]);
        crown.position.set(x+Math.cos(angle)*ring,h*.77+(k%3)*.34,z+Math.sin(angle)*ring);
        crown.scale.set(1.05+(k%3)*.2,.92+(k%4)*.12,1.02+(k%2)*.2);
        crown.rotation.set((k%3)*.09,angle*.18,(k%2?1:-1)*.07);crown.castShadow=true;garden.add(crown);
      }
    }
    for(let z=-16;z<=14;z+=4){
      // Haies basses irrégulières plutôt qu'un simple bloc rectangulaire.
      for(let n=0;n<5;n++){
        const bush=new THREE.Mesh(shrubGeo,leafMats[(n+Math.abs(z))%leafMats.length]);
        bush.position.set(side*(7.45+(n%2)*.24),.42+(n%3)*.09,z+(n-2)*.43);
        bush.scale.set(.55+(n%2)*.12,.48+(n%3)*.08,.72);bush.castShadow=true;garden.add(bush);
      }
    }
    // Petites touffes d'herbe réparties dans les zones proches des allées.
    for(let g=0;g<150;g++){
      const seed=Math.sin((g+1)*91.7+side*13.1),seed2=Math.cos((g+1)*47.3+side*8.4);
      const gx=side*(8.1+Math.abs(seed)*10.8),gz=-16+Math.abs(seed2)*30;
      const tuft=new THREE.Group();tuft.position.set(gx,-.08,gz);
      for(let blade=0;blade<3;blade++){
        const leaf=new THREE.Mesh(new THREE.ConeGeometry(.035,.22+(blade%2)*.1,4),leafMats[(g+blade)%leafMats.length]);
        leaf.position.set((blade-1)*.045,.12,0);leaf.rotation.z=(blade-1)*.24;tuft.add(leaf);
      }
      garden.add(tuft);
    }
  }
  // Photographie panoramique réelle : Jardin des Plantes, Paris.
  // Auteur : DiscoA340 — Wikimedia Commons — CC BY-SA 4.0.
  // Source et licence : https://commons.wikimedia.org/wiki/File:Panorama_at_the_Jardin_des_Plantes_-_Trees_over_a_Path.jpg
  const outdoorPhotoUrl='https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Panorama_at_the_Jardin_des_Plantes_-_Trees_over_a_Path.jpg/1280px-Panorama_at_the_Jardin_des_Plantes_-_Trees_over_a_Path.jpg';
  new THREE.TextureLoader().load(outdoorPhotoUrl,(photo)=>{
    photo.colorSpace=THREE.SRGBColorSpace;
    for(const side of [-1,1]){
      const view=new THREE.Mesh(new THREE.PlaneGeometry(32,12.5),new THREE.MeshBasicMaterial({map:photo,side:THREE.DoubleSide,fog:false,toneMapped:false}));
      view.rotation.y=Math.PI/2;
      view.position.set(side*22.9,4.25,-1);
      scene.add(view);
    }
    outdoorBackdrops.forEach(mesh=>{mesh.visible=false});
  },undefined,(error)=>console.warn('Panorama extérieur indisponible, conservation du jardin 3D.',error));
  const daylight=new THREE.DirectionalLight(0xffe6c4,1.15);daylight.position.set(-8,14,6);daylight.castShadow=true;daylight.shadow.mapSize.set(1024,1024);daylight.shadow.camera.left=-28;daylight.shadow.camera.right=28;daylight.shadow.camera.top=22;daylight.shadow.camera.bottom=-22;scene.add(daylight);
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
      const glassPane=new THREE.Mesh(new THREE.PlaneGeometry(paneW,paneH),glass);glassPane.rotation.y=Math.PI/2;glassPane.position.set(side*4.735,(windowBottom+windowTop)/2,wz);scene.add(glassPane);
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
  // Mur de fond fermé.
  makeBox(10,5.25,.36,ivory,0,2.58,-17);
  makeBox(9.7,2.7,.08,redWall,0,3.8,-16.78,false);
  makeBox(9.7,1.08,.1,ivory,0,.56,-16.78);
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
  let exitOpened=false;function openExit(){if(exitOpened)return;exitOpened=true;const start=performance.now();function swing(now){const p=Math.min(1,(now-start)/1600),ease=1-Math.pow(1-p,3);exitDoors.forEach(d=>d.hinge.rotation.y=d.side*(ease*1.12));if(p<1)requestAnimationFrame(swing);else{finale.hidden=false;finale.style.display='flex';}}requestAnimationFrame(swing)}
  // Fermeture complète de la façade d'entrée autour du portail : aucun passage latéral.
  for(const side of [-1,1]){
    makeBox(2.66,5.25,.36,ivory,side*3.66,2.58,10.0);
    makeBox(2.55,2.7,.08,redWall,side*3.66,3.8,9.78,false);
    makeBox(2.55,1.08,.1,ivory,side*3.66,.56,9.78);
  }
  const doors=[];buildDoor(10.0,doors);let doorsOpened=false;
  function openDoors(){if(doorsOpened)return;doorsOpened=true;const start=performance.now();function swing(now){const p=Math.min(1,(now-start)/1300),ease=1-Math.pow(1-p,3);doors.forEach(d=>d.hinge.rotation.y=d.side*(-ease*1.18));if(p<1)requestAnimationFrame(swing)}requestAnimationFrame(swing)}
  // Éclairage muséal chaud + lumière diffuse de verrière.
  for(let z=11;z>-16;z-=5){
    const spot=new THREE.SpotLight(0xffe4bd,52,10,Math.PI/5,.62,1.25);spot.position.set(0,4.95,z);spot.target.position.set(0,0,z-1);scene.add(spot,spot.target);spot.castShadow=false;
  }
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
  for(let z=11;z>-16;z-=5){const fixture=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.28),gold);fixture.position.set(0,4.85,z);scene.add(fixture);const spot=new THREE.SpotLight(0xffd8a0,30,9,Math.PI/6,.7,1.2);spot.position.set(0,4.6,z);spot.target.position.set(0,0,z-1);scene.add(spot,spot.target)}
  // Mains humaines détaillées avec textures de peau intégrées (modèle CC0), attachées à la caméra.
  const handsRoot=new THREE.Group();camera.add(handsRoot);
  try{
   const {GLTFLoader}=await import('https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
   const handLoader=new GLTFLoader();
   handLoader.load('https://cdn.mint.gg/owned-artifacts/e85a4d40e2d244d1f8915167eeb9f93569a5c91fbf9bd5c60131b89d312a9ea6',gltf=>{
    if(!active)return;
    const source=gltf.scene;const bounds=new THREE.Box3().setFromObject(source),centerPoint=bounds.getCenter(new THREE.Vector3());
    const createHand=side=>{const hand=source.clone(true),s=.115,sx=side<0?-s:s;hand.scale.set(sx,s,s);hand.position.set(-centerPoint.x*sx,-centerPoint.y*s,-centerPoint.z*s);hand.rotation.set(-.42,side<0?.12:-.12,side<0?-.22:.22);hand.position.add(new THREE.Vector3(side*.34,-.43,-.72));hand.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});handsRoot.add(hand)};
    createHand(-1);createHand(1);handsRoot.userData.loaded=true;console.info('Mains humaines CC0 chargées');
   },undefined,err=>console.warn('Modèle de mains indisponible',err));
  }catch(handError){console.warn('Chargement du modèle de mains impossible',handError)}
  // Visiteurs humains riggés et animés — modèles MakeHuman / Innerscene, licence CC0.
  // Deux personnages distincts sont chargés une seule fois puis animés dans la galerie.
  const npcCollisionBodies=[];
  const npcAgents=[];
  try{
   const {GLTFLoader}=await import('https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
   const {clone:cloneSkinned}=await import('https://esm.sh/three@0.160.0/examples/jsm/utils/SkeletonUtils.js');
   const npcLoader=new GLTFLoader();
   const npcSources=[
    {url:'https://www.innerscene.com/api/library/relaxed-walk-jordan-3d-person-animated-7ab9479d/download',x:-1.45,z:1.0,route:[[-1.45,1],[-1.45,-4],[-2.2,-7],[-2.2,-2]]},
    {url:'https://www.innerscene.com/api/library/relaxed-walk-harper-3d-person-animated-b504cbac/download',x:1.55,z:-5.5,route:[[1.55,-5.5],[1.55,-10],[2.25,-12],[2.25,-7]]},
    {url:'https://www.innerscene.com/api/library/relaxed-walk-sam-3d-person-animated-732f1206/download',x:-2.35,z:-11.5,route:[[-2.35,-11.5],[-2.35,-7],[-1.8,-4],[-1.8,-9]]}
   ];
   // Les trois modèles pèsent lourd : les télécharger en parallèle évite une attente séquentielle.
   const npcLoads=await Promise.allSettled(npcSources.map(cfg=>npcLoader.loadAsync(cfg.url)));
   for(let ni=0;ni<npcSources.length;ni++){
    const cfg=npcSources[ni];
    try{
     const loaded=npcLoads[ni];if(loaded.status!=='fulfilled')throw loaded.reason;
     const gltf=loaded.value;
     if(!active)break;
     const model=cloneSkinned(gltf.scene);
     const bounds=new THREE.Box3().setFromObject(model),height=Math.max(.1,bounds.max.y-bounds.min.y);
     model.scale.setScalar(1.72/height);
     const scaledBounds=new THREE.Box3().setFromObject(model);
     model.position.y=-scaledBounds.min.y;
     model.position.x=cfg.x;model.position.z=cfg.z;
     model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.side=THREE.FrontSide}}});
     scene.add(model);
     const mixer=new THREE.AnimationMixer(model);
     const walkClip=gltf.animations.find(a=>/walk/i.test(a.name))||gltf.animations[0],idleClip=gltf.animations.find(a=>/idle|stand|look/i.test(a.name)),sitClip=gltf.animations.find(a=>/sit|seated/i.test(a.name)),talkClip=gltf.animations.find(a=>/talk|chat|convers/i.test(a.name));
     const actions={walk:walkClip?mixer.clipAction(walkClip):null,idle:idleClip?mixer.clipAction(idleClip):null,sit:sitClip?mixer.clipAction(sitClip):null,talk:talkClip?mixer.clipAction(talkClip):null};
     const routes=[
      [[-3.35,6.8,'observe'],[-3.45,5.15,'sit'],[-.65,-1.8,'chat'],[-3.35,-5.2,'observe'],[-1.45,1,'walk']],
      [[3.35,-4.2,'observe'],[3.45,-5.1,'sit'],[.65,-1.8,'chat'],[3.35,-10.8,'observe'],[1.55,-5.5,'walk']],
      [[-3.35,-10.8,'observe'],[-3.45,-12.55,'sit'],[-1.4,-8.2,'chat'],[-3.35,1.7,'observe'],[-2.35,-11.5,'walk']]
     ];
     const rigBones={head:null,spine:null,hips:null,upperLegs:[],lowerLegs:[],arms:[]},boneRest=new Map();
     model.traverse(o=>{if(!o.isBone)return;const n=o.name.toLowerCase();boneRest.set(o,{x:o.rotation.x,y:o.rotation.y,z:o.rotation.z,py:o.position.y});if(/head|neck/.test(n)&&!rigBones.head)rigBones.head=o;if(/spine|chest/.test(n)&&!rigBones.spine)rigBones.spine=o;if(/hips|pelvis/.test(n)&&!rigBones.hips)rigBones.hips=o;if(/upleg|thigh/.test(n))rigBones.upperLegs.push(o);if(/lowerleg|leftleg|rightleg|calf/.test(n))rigBones.lowerLegs.push(o);if(/arm/.test(n)&&!/forearm|hand/.test(n))rigBones.arms.push(o)});
     const agent={model,mixer,actions,rigBones,boneRest,route:routes[ni].map(p=>({point:new THREE.Vector3(p[0],0,p[1]),activity:p[2]})),target:0,speed:.48+ni*.055,phase:ni*2.1,body:{x:cfg.x,z:cfg.z,radius:.36},pause:ni*.8,state:'walk',currentAction:null};
     npcAgents.push(agent);npcCollisionBodies.push(agent.body);
    }catch(npcError){console.warn('Visiteur 3D non chargé:',cfg.url,npcError)}
   }
   console.info(npcAgents.length+' visiteurs humains animés chargés sur '+npcSources.length+' attendus');
   if(!npcAgents.length)setHint('Les visiteurs 3D ne se sont pas chargés. Vérifiez la connexion puis rechargez le musée.');
  }catch(npcSetupError){console.warn('Chargement des visiteurs 3D impossible',npcSetupError)}
  const raycaster=new THREE.Raycaster(),center=new THREE.Vector2(0,0);let velocity=new THREE.Vector3(),direction=new THREE.Vector3(),prev=performance.now();
  function inspect(){raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit){const w=hit.object.userData.work;$('museum3dCardTitle').textContent=w.name||'Œuvre HEAVARIA';$('museum3dCard').hidden=false;$('museum3dCard').dataset.work=String(w.id||w.name);selected=w}else{$('museum3dCard').hidden=true;selected=null}}
  canvas.addEventListener('click',()=>{if(!controls.isLocked&&!('ontouchstart'in window)){controls.lock();$('museum3dCenter').classList.add('hidden')}else if(controls.isLocked){inspect();if(selected)showDetails(selected)}});
  // Le verrouillage du pointeur est géré nativement par le navigateur.
  $('museum3dCenter').addEventListener('click',()=>{openDoors();if(!('ontouchstart'in window))controls.lock();else $('museum3dCenter').classList.add('hidden')});
  $('museum3dExit').addEventListener('click',close);
  $('museum3dCardOpen').addEventListener('click',()=>showDetails(selected));
  document.querySelectorAll('[data-move]').forEach(b=>{const k=b.dataset.move;const on=e=>{e.preventDefault();move[k]=1},off=e=>{e.preventDefault();move[k]=0};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)});
  const keys={KeyW:'f',KeyZ:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyQ:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
  const down=e=>{if(keys[e.code]){move[keys[e.code]]=1;e.preventDefault()}},up=e=>{if(keys[e.code])move[keys[e.code]]=0};document.addEventListener('keydown',down);document.addEventListener('keyup',up);
  stage.addEventListener('touchstart',e=>{if(e.target.closest('.museum3d-mobile'))return;lastTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
  stage.addEventListener('touchmove',e=>{if(!lastTouch||e.target.closest('.museum3d-mobile'))return;const t=e.touches[0],dx=t.clientX-lastTouch.x,dy=t.clientY-lastTouch.y;camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;camera.rotation.x=clamp(camera.rotation.x-dy*.004,-1.25,1.25);lastTouch={x:t.clientX,y:t.clientY}},{passive:true});
  stage.addEventListener('touchend',e=>{if(lastTouch){const t=e.changedTouches[0];const dx=t.clientX-lastTouch.x,dy=t.clientY-lastTouch.y;if(Math.abs(dx)+Math.abs(dy)<18){raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit?.object.userData.infoPlate)showDetails(hit.object.userData.work)}}lastTouch=null});
  stage.addEventListener('dblclick',()=>{raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit?.object.userData.infoPlate)showDetails(hit.object.userData.work)});
  clock=new THREE.Clock();
  function animate(now){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;
   direction.set(move.r-move.l,0,move.b-move.f);const moving=direction.lengthSq()>0;if(moving){direction.normalize();const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const wish=forward.multiplyScalar(-direction.z).add(right.multiplyScalar(direction.x));velocity.lerp(wish.multiplyScalar(2.75),1-Math.exp(-12*dt));}else velocity.multiplyScalar(Math.exp(-14*dt));const previous=camera.position.clone(),proposed=previous.clone().addScaledVector(velocity,dt),radius=.38;
   const collides=(x,z)=>{
    if(x < -4.48+radius || x > 4.48-radius || z < -16.55+radius || z > 14.72-radius)return true;
    if(!doorsOpened&&z>9.05-radius&&Math.abs(x)<2.05)return true;
    if(!exitOpened&&z< -16.0+radius&&Math.abs(x)<2.05)return true;
    for(const side of [-1,1])for(let pz=13;pz>=-15;pz-=5.1){const dx=x-side*4.56,dz=z-pz;if(dx*dx+dz*dz<.62*.62)return true}
    for(const npc of npcCollisionBodies){const dx=x-npc.x,dz=z-npc.z;if(dx*dx+dz*dz<(radius+npc.radius)**2)return true}
    return false;
   };
   let nx=proposed.x,nz=previous.z;if(!collides(nx,nz))camera.position.x=nx;else velocity.x=0;
   nx=camera.position.x;nz=proposed.z;if(!collides(nx,nz))camera.position.z=nz;else velocity.z=0;
   camera.position.x=clamp(camera.position.x,-4.05,4.05);camera.position.z=clamp(camera.position.z,-15.55,14.35);camera.position.y=1.68;if(camera.position.z<-14.7)openExit();
   // Déplacement des visiteurs : trajectoires lentes, pauses d'observation et évitement des murs, du public et des autres visiteurs.
   for(const agent of npcAgents){
    agent.mixer.update(dt);
    agent.pause=Math.max(0,agent.pause-dt);
    // Pose assise procédurale si le modèle n'inclut pas d'animation dédiée.
    if(agent.state==='sit'&&agent.pause>0&&!agent.actions.sit){
     for(const bone of agent.rigBones.upperLegs){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x-1.05}
     for(const bone of agent.rigBones.lowerLegs){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x+1.18}
     if(agent.rigBones.spine){const rest=agent.boneRest.get(agent.rigBones.spine);agent.rigBones.spine.rotation.x=rest.x-.08}if(agent.rigBones.hips){const rest=agent.boneRest.get(agent.rigBones.hips);agent.rigBones.hips.position.y=rest.py-.10}for(const bone of agent.rigBones.arms){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x;bone.rotation.y=rest.y;bone.rotation.z=rest.z}
    }else{
     for(const bone of [...agent.rigBones.upperLegs,...agent.rigBones.lowerLegs,agent.rigBones.spine,agent.rigBones.hips].filter(Boolean)){const rest=agent.boneRest.get(bone);bone.rotation.x=rest.x;if(bone===agent.rigBones.hips)bone.position.y=rest.py}
    }
    if(agent.state==='chat'&&agent.pause>0&&!agent.actions.talk&&agent.rigBones.head){const rest=agent.boneRest.get(agent.rigBones.head);agent.rigBones.head.rotation.y=rest.y+Math.sin(now*.003+agent.phase)*.16;}
    else if(agent.rigBones.head){const rest=agent.boneRest.get(agent.rigBones.head);agent.rigBones.head.rotation.y=rest.y;}
    const target=agent.route[agent.target];
    const dx=target.point.x-agent.model.position.x,dz=target.point.z-agent.model.position.z,dist=Math.hypot(dx,dz);
    const playAgentAction=name=>{if(agent.currentAction===name)return;const next=agent.actions[name]||agent.actions.idle||agent.actions.walk;if(!next)return;Object.values(agent.actions).forEach(action=>{if(action&&action!==next)action.fadeOut(.22)});next.reset().fadeIn(.22).play();agent.currentAction=name};
    if(dist<.24){agent.state=target.activity||'observe';agent.target=(agent.target+1)%agent.route.length;agent.pause=agent.state==='sit'?5.5:agent.state==='chat'?3.8:agent.state==='observe'?3.2:1;if(agent.state==='observe')agent.model.rotation.y=agent.model.position.x<0?-Math.PI/2:Math.PI/2;playAgentAction(agent.state==='sit'?'sit':agent.state==='chat'?'talk':'idle');continue}
    if(agent.pause>0){if(agent.state==='chat'){const partner=npcAgents.find(o=>o!==agent&&Math.hypot(o.model.position.x-agent.model.position.x,o.model.position.z-agent.model.position.z)<2.2);if(partner){agent.model.rotation.y=Math.atan2(partner.model.position.x-agent.model.position.x,partner.model.position.z-agent.model.position.z);playAgentAction('talk')}}continue}
    playAgentAction('walk');
    let vx=dx/Math.max(dist,.001),vz=dz/Math.max(dist,.001);
    // Évitement doux des autres visiteurs et du visiteur contrôlé.
    for(const other of npcAgents){if(other===agent)continue;const ox=agent.model.position.x-other.model.position.x,oz=agent.model.position.z-other.model.position.z,od=Math.hypot(ox,oz);if(od<.95&&od>.001){vx+=ox/od*.9;vz+=oz/od*.9}}
    const px=agent.model.position.x-camera.position.x,pz=agent.model.position.z-camera.position.z,pd=Math.hypot(px,pz);
    if(pd<1.05&&pd>.001){vx+=px/pd*1.8;vz+=pz/pd*1.8}
    const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;
    const nx=agent.model.position.x+vx*agent.speed*dt,nz=agent.model.position.z+vz*agent.speed*dt;
    const nearSideWall=Math.abs(nx)>3.72;
    const atEntranceWall=!doorsOpened&&nz>9.05&&Math.abs(nx)<2.05;
    const atExitWall=!exitOpened&&nz< -15.15&&Math.abs(nx)<2.05;
    const blocked=nearSideWall||nz< -15.6||nz>14.2||atEntranceWall||atExitWall||npcAgents.some(o=>o!==agent&&Math.hypot(nx-o.model.position.x,nz-o.model.position.z)<.72)||Math.hypot(nx-camera.position.x,nz-camera.position.z)<.76;
    if(!blocked){agent.model.position.x=nx;agent.model.position.z=nz;agent.body.x=nx;agent.body.z=nz;agent.model.rotation.y=Math.atan2(vx,vz)}
    else{agent.pause=.45;agent.target=(agent.target+1)%agent.route.length}
   }
   if(handsRoot?.userData.loaded){handsRoot.position.y=Math.sin(now*.006)*.008;handsRoot.rotation.z=Math.sin(now*.0018)*.012;}renderer.render(scene,camera);if(locked||('ontouchstart'in window))inspect();
  }
  const resize=()=>{if(!renderer)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight)};window.addEventListener('resize',resize);
  setHint('WASD / ZQSD pour avancer · Souris pour regarder autour · Clique sur une toile');
  $('museum3dCenter').textContent='Cliquez pour prendre votre place dans le musée';
  openDoors();$('museum3dCenter').classList.add('hidden');
  requestAnimationFrame(animate);
 }catch(err){console.error('Musée 3D:',err);setHint('Erreur de chargement : '+(err?.message||'moteur 3D indisponible'));$('museum3dCenter').textContent='Le musée 3D n’a pas pu démarrer : '+(err?.message||'erreur inconnue');}
}
function parquetTexture(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const g=c.getContext('2d');g.fillStyle='#4b2e20';g.fillRect(0,0,1024,1024);const colors=['#8c6240','#a47750','#6f4932','#bb9064','#795137'];for(let y=0;y<1024;y+=128){for(let x=0;x<1024;x+=128){g.save();g.translate(x+64,y+64);g.rotate(Math.PI/4);g.fillStyle=colors[(Math.floor(x/128)+Math.floor(y/128))%colors.length];g.fillRect(-42,-42,84,84);g.strokeStyle='#d2b18a';g.lineWidth=3;g.strokeRect(-42,-42,84,84);g.strokeStyle='#493020';g.lineWidth=5;g.strokeRect(-49,-49,98,98);g.restore();}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,5);t.anisotropy=8;return t}
function brickTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#594432';x.fillRect(0,0,512,512);for(let y=0;y<512;y+=42){const offset=(Math.floor(y/42)%2)*54;for(let xx=-60;xx<570;xx+=108){x.fillStyle=['#80654a','#72583f','#8b7052','#685039'][Math.floor(Math.random()*4)];x.fillRect(xx+offset+2,y+2,104,38)}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,5);return t}
function open(){works=usable(window.HEAVARIA_WORKS||[]);intro.hidden=true;hall.hidden=false;finale.hidden=true;root.classList.add('open');root.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';start3D()}
function enter(){openDoors();if(!('ontouchstart'in window))controls?.lock?.();}
$('museumLaunch').addEventListener('click',open);$('museumEnter')?.addEventListener('click',enter);$('museumClose').addEventListener('click',close);$('museumExit')?.addEventListener('click',close);
$('museumArtModalClose').addEventListener('click',()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true')});
root.addEventListener('touchstart',e=>{if(e.target.closest('.museum3d-stage'))return},{passive:true});
document.addEventListener('keydown',e=>{if(!root.classList.contains('open'))return;if(e.key==='Escape'&&modal.classList.contains('open')){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}});
window.addEventListener('heavaria:works-ready',e=>{works=usable(e.detail)});
})();