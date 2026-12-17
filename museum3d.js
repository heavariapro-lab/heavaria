(()=> {
const $=id=>document.getElementById(id);
const root=$('museumExperience'),intro=$('museumIntro'),hall=$('museumHall'),finale=$('museumFinale'),modal=$('museumArtModal');
if(!root||!hall)return;
let THREE,controls,renderer,scene,camera,raf=0,active=false,locked=false,works=[],paintings=[],selected=null;
let move={f:0,b:0,l:0,r:0},yawTouch=0,pitchTouch=0,lastTouch=null,clock;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const usable=a=>(a||[]).filter(w=>w&&w.image&&w.status!=='masque'&&w.status!=='masquee');
function close(){active=false;cancelAnimationFrame(raf);if(controls?.isLocked)controls.unlock();root.classList.remove('open','museum-first-person');root.setAttribute('aria-hidden','true');modal.classList.remove('open');document.body.style.overflow='';if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null}}
function showDetails(w){if(!w)return;selected=w;$('museumModalImage').src=w.image;$('museumModalImage').alt=w.name||'Œuvre HEAVARIA';$('museumModalTitle').textContent=w.name||'Œuvre HEAVARIA';$('museumModalDescription').textContent=w.description||'';$('museumModalDimensions').textContent=w.dimensions?'Dimensions : '+w.dimensions:'';modal.classList.add('open');modal.setAttribute('aria-hidden','false');if(controls?.isLocked)controls.unlock()}
function setHint(t){const e=$('museum3dHint');if(e)e.textContent=t}
function buildHUD(){
 hall.classList.add('museum-first-person');
 const stage=document.createElement('div');stage.className='museum-3d-stage';stage.id='museum3dStage';
 stage.innerHTML='<div class="museum3d-top"><span>HEAVARIA · GALERIE IMMERSIVE</span><span id="museum3dRoom">AILE PRINCIPALE</span></div><div class="museum3d-center" id="museum3dCenter">Cliquez pour entrer dans le musée</div><div class="museum3d-crosshair">＋</div><div class="museum3d-bottom"><span>WASD / ZQSD · SE DÉPLACER</span><span>SOURIS · REGARDER AUTOUR</span><button type="button" id="museum3dExit">QUITTER LA VISITE</button></div><div class="museum3d-mobile" id="museum3dMobile"><div class="museum3d-pad"><button data-move="f">▲</button><div><button data-move="l">◀</button><button data-move="b">▼</button><button data-move="r">▶</button></div></div><span>Glisser pour regarder</span></div><div class="museum3d-card" id="museum3dCard" hidden><span>ŒUVRE HEAVARIA</span><strong id="museum3dCardTitle"></strong><button type="button" id="museum3dCardOpen">Observer l’œuvre ↗</button></div>';
 hall.append(stage);
 const canvas=document.createElement('canvas');canvas.className='museum3d-canvas';stage.prepend(canvas);
 return {stage,canvas};
}
async function start3D(){
 if(active)return;active=true;works=usable(window.HEAVARIA_WORKS||[]);
 const {stage,canvas}=buildHUD();
 setHint('Chargement du musée 3D…');
 try{
  try{THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')}catch(firstImportError){console.warn('CDN principal Three.js indisponible, essai du miroir',firstImportError);THREE=await import('https://esm.sh/three@0.160.0')}
  // Contrôles souris natifs : aucun module de contrôle externe requis.
  if(!active)return;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x17130f);scene.fog=new THREE.FogExp2(0x17130f,.027);
  camera=new THREE.PerspectiveCamera(73,innerWidth/innerHeight,.1,100);camera.position.set(0,1.68,14.2);scene.add(camera);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(stage.clientWidth,stage.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  controls={isLocked:false,lock(){renderer.domElement.requestPointerLock?.()},unlock(){if(document.pointerLockElement)document.exitPointerLock?.()}};document.addEventListener('pointerlockchange',()=>{locked=!!document.pointerLockElement;controls.isLocked=locked;if(locked){$('museum3dCenter').classList.add('hidden')}else if(active){$('museum3dCenter').classList.remove('hidden')}});document.addEventListener('mousemove',e=>{if(!controls.isLocked)return;camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.0022;camera.rotation.x=clamp(camera.rotation.x-e.movementY*.0022,-1.35,1.35)});scene.add(new THREE.HemisphereLight(0xffe9c8,0x21170f,1.05));
  const ambient=new THREE.AmbientLight(0xffd9a0,.25);scene.add(ambient);
  const mat=(color,rough=.8)=>new THREE.MeshStandardMaterial({color,roughness:rough});
  const floorMat=new THREE.MeshStandardMaterial({map:brickTexture(),roughness:.92});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,32),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.04,-1);floor.receiveShadow=true;scene.add(floor);
  const wallMat=mat(0x75634e),trim=mat(0x35271a),gold=mat(0xb28b4f,.42),ceilingMat=mat(0x30271f); const plainWalls=[];
  for(const x of [-5,5]){const wall=new THREE.Mesh(new THREE.BoxGeometry(.22,5.2,32),wallMat);wall.position.set(x,2.55,-1);wall.receiveShadow=true;scene.add(wall);plainWalls.push(wall);
   for(let z=13;z>=-15;z-=4){const pil=new THREE.Mesh(new THREE.BoxGeometry(.32,4.9,.28),trim);pil.position.set(x+(x<0?.12:-.12),2.45,z);scene.add(pil);const cap=new THREE.Mesh(new THREE.BoxGeometry(.48,.16,.42),gold);cap.position.set(x+(x<0?.12:-.12),4.8,z);scene.add(cap)}
   const rail=new THREE.Mesh(new THREE.BoxGeometry(.16,.18,32),gold);rail.position.set(x+(x<0?.13:-.13),.45,-1);scene.add(rail);
  }
  // Architecture réelle importée : travées de musée en pierre avec arches et corniches (modèle CC0).
  try {
   const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
   const archLoader=new GLTFLoader();
   const archGltf=await archLoader.loadAsync('https://tevy.dev/models/museum-arch-bay-wall/v1/lod0.glb');
   const archTemplate=archGltf.scene;
   const box=new THREE.Box3().setFromObject(archTemplate), size=box.getSize(new THREE.Vector3());
   const archScale=5.15/Math.max(size.y,0.001);
   const archWidth=size.x*archScale;
   plainWalls.forEach(w=>w.visible=false);
   for(const side of [-1,1]){
    for(let z=-15;z<=13;z+=archWidth){
     const bay=archTemplate.clone(true);bay.scale.setScalar(archScale);
     bay.rotation.y=side<0?Math.PI/2:-Math.PI/2;
     bay.position.set(side*4.88,0,z);
     bay.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
     scene.add(bay);
    }
   }
   console.info('Architecture en pierre chargée',archWidth);
  } catch(archError) { console.warn('Architecture détaillée indisponible, conservation du décor de secours',archError); }
  const back=new THREE.Mesh(new THREE.BoxGeometry(10,5.2,.3),wallMat);back.position.set(0,2.55,-17);scene.add(back);
  // Portail monumental et portes doubles en bois mouluré.
  const museumDoorWoodMat=mat(0x4a2d19,.48); const museumDoorInsetMat=mat(0x2d1b11,.58); const museumBrassMat=mat(0xc29a52,.3);
  // Porte de sortie monumentale, intégrée au mur du fond.
  const exitFrame=new THREE.Mesh(new THREE.BoxGeometry(4.35,4.35,.55),trim);exitFrame.position.set(0,2.18,-16.72);scene.add(exitFrame);
  const exitHeader=new THREE.Mesh(new THREE.BoxGeometry(3.95,.32,.62),gold);exitHeader.position.set(0,4.25,-16.7);scene.add(exitHeader);
  const exitDoors=[];
  for(const side of [-1,1]){const hinge=new THREE.Group();hinge.position.set(side*1.78,0,-16.48);scene.add(hinge);
   const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.76,3.78,.22),museumDoorWoodMat);leaf.position.set(side*.88,1.9,0);leaf.castShadow=true;hinge.add(leaf);
   for(const y of [.62,1.88,3.12]){const rim=new THREE.Mesh(new THREE.BoxGeometry(1.43,.94,.055),museumBrassMat);rim.position.set(side*.88,y,.145);hinge.add(rim);const panel=new THREE.Mesh(new THREE.BoxGeometry(1.29,.8,.065),museumDoorInsetMat);panel.position.set(side*.88,y,.19);hinge.add(panel);}
   const knob=new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),museumBrassMat);knob.position.set(-side*.16,1.9,.27);hinge.add(knob);exitDoors.push({hinge,side});}
  let exitOpened=false;function openExit(){if(exitOpened)return;exitOpened=true;const start=performance.now();function swing(now){const p=Math.min(1,(now-start)/1600),ease=1-Math.pow(1-p,3);exitDoors.forEach(d=>d.hinge.rotation.y=d.side*(ease*1.12));if(p<1)requestAnimationFrame(swing);else{finale.hidden=false;finale.style.display='flex';}}requestAnimationFrame(swing)}
  const portal=new THREE.Mesh(new THREE.BoxGeometry(4.5,4.35,.48),trim);portal.position.set(0,2.2,10.15);scene.add(portal);
  const header=new THREE.Mesh(new THREE.BoxGeometry(4.05,.34,.58),gold);header.position.set(0,4.28,10.08);scene.add(header);
  const doors=[];
  for(const side of [-1,1]){const hinge=new THREE.Group();hinge.position.set(side*1.88,0,10.0);scene.add(hinge);
   const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.86,3.85,.22),museumDoorWoodMat);leaf.position.set(side*.93,1.94,0);leaf.castShadow=true;hinge.add(leaf);
   for(const y of [.65,1.92,3.18]){const rim=new THREE.Mesh(new THREE.BoxGeometry(1.53,.99,.06),museumBrassMat);rim.position.set(side*.93,y,.15);hinge.add(rim);const panel=new THREE.Mesh(new THREE.BoxGeometry(1.39,.84,.07),museumDoorInsetMat);panel.position.set(side*.93,y,.19);hinge.add(panel);}
   const knob=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),museumBrassMat);knob.position.set(-side*.18,1.95,.28);hinge.add(knob);doors.push({hinge,side});}
  let doorsOpened=false;function openDoors(){if(doorsOpened)return;doorsOpened=true;const start=performance.now();function swing(now){const p=Math.min(1,(now-start)/1300),ease=1-Math.pow(1-p,3);doors.forEach(d=>d.hinge.rotation.y=d.side*(-ease*1.18));if(p<1)requestAnimationFrame(swing)}requestAnimationFrame(swing)}
  const ceiling=new THREE.Mesh(new THREE.CylinderGeometry(5.05,5.05,32,40,1,true,0,Math.PI),ceilingMat);ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,3.8,-1);scene.add(ceiling);
  const cornice=new THREE.Mesh(new THREE.BoxGeometry(9.9,.18,.18),gold);for(const z of [-16,14]){const c=cornice.clone();c.position.set(0,4.95,z);scene.add(c)}
  const loader=new THREE.TextureLoader();const rayObjects=[];
  const count=Math.max(works.length,8);
  for(let i=0;i<count;i++){
   const w=works[i%Math.max(1,works.length)];if(!w)break;
   const side=i%2===0?-1:1,depth=10-i*3.2;
   const group=new THREE.Group();group.position.set(side*4.82,2.45,depth);group.rotation.y=side<0?Math.PI/2:-Math.PI/2;scene.add(group);
   const fw=1.85,fh=2.35;
   const backing=new THREE.Mesh(new THREE.BoxGeometry(fw+.25,fh+.25,.16),trim);backing.position.z=-.01;backing.castShadow=true;group.add(backing);
   const edge=new THREE.Mesh(new THREE.BoxGeometry(fw+.16,fh+.16,.12),gold);edge.position.z=.09;group.add(edge);
   const inner=new THREE.Mesh(new THREE.BoxGeometry(fw+.03,fh+.03,.07),mat(0x17120d));inner.position.z=.16;group.add(inner);
   const tex=await new Promise(resolve=>loader.load(w.image,t=>resolve(t),undefined,()=>resolve(null)));
   const canvasMat=new THREE.MeshStandardMaterial({color:0xffffff,map:tex||null,roughness:.82,side:THREE.DoubleSide});
   const art=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),canvasMat);art.position.z=.205;art.userData.work=w;group.add(art);rayObjects.push(art);art.castShadow=true;
   const plaque=new THREE.Mesh(new THREE.BoxGeometry(1.35,.32,.045),mat(0xd7c8a9));plaque.position.set(0,-1.48,.13);group.add(plaque);
   const light=new THREE.SpotLight(0xffd99a,42,8,Math.PI/5,.65,1.4);light.position.set(side*4.15,4.45,depth+.2);light.target.position.set(side*4.75,2.5,depth);scene.add(light,light.target);light.castShadow=false;
   paintings.push({mesh:art,work:w});
  }
  for(let z=11;z>-16;z-=5){const fixture=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.28),gold);fixture.position.set(0,4.85,z);scene.add(fixture);const spot=new THREE.SpotLight(0xffd8a0,30,9,Math.PI/6,.7,1.2);spot.position.set(0,4.6,z);spot.target.position.set(0,0,z-1);scene.add(spot,spot.target)}
  // Pas de mains ou de membres low-poly provisoires : ils seront remplacés par un modèle humain réaliste.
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
  stage.addEventListener('touchend',e=>{if(lastTouch){const t=e.changedTouches[0];const dx=t.clientX-lastTouch.x,dy=t.clientY-lastTouch.y;if(Math.abs(dx)+Math.abs(dy)<18){raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit)showDetails(hit.object.userData.work)}}lastTouch=null});
  stage.addEventListener('dblclick',()=>{raycaster.setFromCamera(center,camera);const hit=raycaster.intersectObjects(rayObjects,false)[0];if(hit)showDetails(hit.object.userData.work)});
  clock=new THREE.Clock();
  function animate(now){if(!active)return;raf=requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.05);prev=now;
   direction.set(move.r-move.l,0,move.b-move.f);if(direction.lengthSq()>0){direction.normalize();const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const wish=forward.multiplyScalar(-direction.z).add(right.multiplyScalar(direction.x));camera.position.addScaledVector(wish,3.0*dt)}
   camera.position.x=clamp(camera.position.x,-3.65,3.65);camera.position.z=clamp(camera.position.z,-16.3,14.35);camera.position.y=1.68;if(camera.position.z<-14.7)openExit();
   renderer.render(scene,camera);if(locked||('ontouchstart'in window))inspect();
  }
  const resize=()=>{if(!renderer)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight)};window.addEventListener('resize',resize);
  setHint('WASD / ZQSD pour avancer · Souris pour regarder autour · Clique sur une toile');
  $('museum3dCenter').textContent='Cliquez pour prendre votre place dans le musée';
  requestAnimationFrame(animate);
 }catch(err){console.error('Musée 3D:',err);setHint('Erreur de chargement : '+(err?.message||'moteur 3D indisponible'));$('museum3dCenter').textContent='Le musée 3D n’a pas pu démarrer : '+(err?.message||'erreur inconnue');}
}
function brickTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#594432';x.fillRect(0,0,512,512);for(let y=0;y<512;y+=42){const offset=(Math.floor(y/42)%2)*54;for(let xx=-60;xx<570;xx+=108){x.fillStyle=['#80654a','#72583f','#8b7052','#685039'][Math.floor(Math.random()*4)];x.fillRect(xx+offset+2,y+2,104,38)}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,5);return t}
function open(){works=usable(window.HEAVARIA_WORKS||[]);intro.hidden=false;hall.hidden=true;finale.hidden=true;intro.classList.remove('opening');root.classList.add('open');root.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'}
function enter(){intro.classList.add('opening');setTimeout(()=>{if(!root.classList.contains('open'))return;intro.hidden=true;hall.hidden=false;start3D()},1500)}
$('museumLaunch').addEventListener('click',open);$('museumEnter').addEventListener('click',enter);$('museumClose').addEventListener('click',close);$('museumExit')?.addEventListener('click',close);
$('museumArtModalClose').addEventListener('click',()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true')});
root.addEventListener('touchstart',e=>{if(e.target.closest('.museum3d-stage'))return},{passive:true});
document.addEventListener('keydown',e=>{if(!root.classList.contains('open'))return;if(e.key==='Escape'&&modal.classList.contains('open')){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}});
window.addEventListener('heavaria:works-ready',e=>{works=usable(e.detail)});
})();