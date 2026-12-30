// HEAVARIA — habillage 3D de l’admin : la logique d’origine n’est pas modifiée
(()=>{
const body=document.body,q=(s,r=document)=>[...r.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
body.classList.add('x3d');
try{if(!localStorage.getItem('x3d-init')){localStorage.setItem('x3d-init','1');if(!body.classList.contains('admin-dark'))document.getElementById('adminThemeToggle')?.click()}}catch{}

// Ciel d’étoiles en profondeur
const cv=make('canvas');cv.id='x3dSky';body.prepend(cv);const g=cv.getContext('2d');let W,H,mx=0,my=0;
const size=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight};size();addEventListener('resize',()=>{size();draw()});
const dots=Array.from({length:110},()=>({x:Math.random()-.5,y:Math.random()-.5,z:Math.random()}));
addEventListener('pointermove',e=>{mx=e.clientX/W-.5;my=e.clientY/H-.5});
function draw(){g.clearRect(0,0,W,H);for(const d of dots){if(!calm){d.z-=.0009;if(d.z<=.05)d.z=1}const k=.6/(d.z+.25),x=W/2+d.x*W*k-mx*40*k,y=H/2+d.y*H*k-my*40*k;g.fillStyle='rgba('+(d.x>0?'242,154,184':'140,150,255')+','+(1-d.z)*.8+')';g.beginPath();g.arc(x,y,k*1.3,0,7);g.fill()}}
(function loop(){if(!document.hidden)draw();if(!calm)requestAnimationFrame(loop)})();

// Inclinaison 3D et reflet
document.addEventListener('pointermove',e=>{const c=e.target.closest?.('.card,.statbox');if(!c||calm||e.pointerType!=='mouse')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',x*r.width+'px');c.style.setProperty('--my',y*r.height+'px');c.style.transform='perspective(800px) rotateX('+(.5-y)*12+'deg) rotateY('+(x-.5)*14+'deg) translateY(-4px)';c.onpointerleave=()=>c.style.transform=''});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.05});
q('.card,.section').forEach((e,i)=>{e.classList.add('x3d-reveal');e.style.transitionDelay=(i%4)*90+'ms';io.observe(e);e.addEventListener('transitionend',()=>{e.classList.remove('x3d-reveal','in');e.style.transitionDelay=''},{once:true})});

// Carrousel 3D de tes toiles
async function ring(){
 const hero=document.querySelector('.admin-welcome');if(!hero)return;
 const {data}=await supabaseClient.from('artworks').select('name,image_url').eq('published',true).order('position');if(!data?.length||hero.querySelector('.x3d-ring'))return;
 const box=make('div','x3d-ring'),spin=make('div','x3d-spin'),n=data.length,R=Math.max(230,n*29);
 data.forEach((w,i)=>{const f=make('figure'),im=make('img');im.src=new URL(w.image_url,new URL('../',location.href)).href;im.alt=w.name;f.title=w.name;f.style.transform='rotateY('+i*360/n+'deg) translateZ('+R+'px)';f.append(im);spin.append(f)});
 box.append(spin);hero.append(box);let a=0,v=.12,drag=null;
 box.onpointerdown=e=>{drag=e.clientX;box.setPointerCapture(e.pointerId)};box.onpointermove=e=>{if(drag===null)return;v=(e.clientX-drag)*.25;a+=v;drag=e.clientX;paint()};box.onpointerup=box.onpointercancel=()=>drag=null;
 const paint=()=>spin.style.transform='translateZ(-'+R+'px) rotateY('+a+'deg)';
 (function turn(){if(drag===null&&!calm){v+=(.12-v)*.03;a+=v}paint();requestAnimationFrame(turn)})();
}
try{ring().catch(()=>{})}catch{}

// Palette de commandes (Ctrl/⌘ + K)
const pal=make('dialog','x3d-pal'),input=make('input'),list=make('div');input.placeholder='Où veux-tu aller ?';input.setAttribute('aria-label','Rechercher un espace');pal.append(input,list);
const fab=make('button','x3d-fab','✦ Aller à…');fab.type='button';body.append(pal,fab);
function fill(){list.textContent='';const s=input.value.toLowerCase();
 const all=[...q('.workspace .tab').map(t=>[t.textContent,()=>{t.click();document.getElementById('workspace').scrollIntoView({behavior:'smooth'})}]),...q('a.card').map(c=>[c.querySelector('h4').textContent+' ↗',()=>c.click()])];
 all.filter(([l])=>l.toLowerCase().includes(s)).slice(0,8).forEach(([l,go])=>{const b=make('button','',l);b.type='button';b.onclick=()=>{pal.close();go()};list.append(b)})}
function open(){const page=document.getElementById('page');if(!page||!page.offsetParent||pal.open)return;input.value='';fill();pal.showModal()}
fab.onclick=open;input.oninput=fill;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.firstChild?.click()}};pal.onclick=e=>{if(e.target===pal)pal.close()};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open()}});
const locked=()=>{const p=document.getElementById('page');fab.hidden=!p?.offsetParent};locked();setInterval(locked,800);

// Synchronisation des outils Mise en scène et Portfolio entre appareils
const EXT='heavaria_creative_tools_v1';let seen=null;
setInterval(()=>{try{const admin=window.HEAVARIA_ADMIN;if(!admin?.ready)return;const local=localStorage.getItem(EXT),cloud=admin.data.creative||null;
 if(cloud&&cloud!==seen){seen=cloud;if(cloud!==local){localStorage.setItem(EXT,cloud);if(!sessionStorage.getItem('x3d-synced')){sessionStorage.setItem('x3d-synced','1');location.reload()}}}
 else if(local&&local!==seen){seen=local;admin.data.creative=local;admin.save()}}catch{}},2000);

// Verrouillage après 30 minutes d’inactivité
let last=Date.now();['pointerdown','keydown','scroll','pointermove'].forEach(n=>addEventListener(n,()=>last=Date.now(),{passive:true}));
setInterval(async()=>{if(Date.now()-last<18e5||fab.hidden)return;await supabaseClient.auth.signOut({scope:'local'});location.reload()},30000);
})();
// Retire les onglets affichés en double
setTimeout(()=>{const s=new Set();document.querySelectorAll('.workspace .tab').forEach(t=>{const k=t.dataset.tab||t.textContent.trim();if(s.has(k))t.hidden=true;else s.add(k)})},600);
