// HEAVARIA — visionneuse : loupe, navigation d’œuvre en œuvre, lien direct, cartel
(()=>{
const $=id=>document.getElementById(id),box=$('lightbox'),img=$('lightboxImg'),title=$('lightboxTitle');
if(!box||!img||!title)return;
const stage=img.parentElement,list=()=>(window.HEAVARIA_WORKS||[]).filter(w=>w.status!=='masque'&&w.status!=='masquee');
const make=(tag,cls,text,label)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;if(label)e.setAttribute('aria-label',label);if(tag==='button')e.type='button';return e};
const prev=make('button','vz-nav vz-prev','←','Œuvre précédente'),next=make('button','vz-nav vz-next','→','Œuvre suivante'),zoom=make('button','vz-zoom','Loupe ⌕'),lens=make('div','vz-lens'),cartel=make('p','vz-cartel');
zoom.setAttribute('aria-pressed','false');stage.classList.add('vz-stage');stage.append(prev,next,zoom,lens);title.after(cartel);
const index=()=>list().findIndex(w=>w.id===window.currentHeavariaWork?.id);
function go(step){const l=list(),i=index();if(i<0)return;openLightbox(l[(i+step+l.length)%l.length])}
prev.onclick=()=>go(-1);next.onclick=()=>go(1);
document.addEventListener('keydown',e=>{if(!box.classList.contains('open')||box.classList.contains('tour-mode')||$('roomModal')?.classList.contains('open'))return;if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1)});
function setZoom(on){stage.classList.toggle('vz-zooming',on);zoom.setAttribute('aria-pressed',String(on));zoom.textContent=on?'Fermer la loupe ×':'Loupe ⌕';lens.style.display='none'}
zoom.onclick=()=>setZoom(!stage.classList.contains('vz-zooming'));
function move(e){
 if(!stage.classList.contains('vz-zooming')||e.target.closest('button'))return;
 const r=img.getBoundingClientRect(),s=stage.getBoundingClientRect(),nw=img.naturalWidth,nh=img.naturalHeight;if(!nw)return;
 const fit=getComputedStyle(img).objectFit,pick=fit==='cover'?Math.max:Math.min;
 let w=r.width,h=r.height;if(fit==='cover'||fit==='contain'){const k=pick(r.width/nw,r.height/nh);w=nw*k;h=nh*k}
 const x=e.clientX-(r.left+(r.width-w)/2),y=e.clientY-(r.top+(r.height-h)/2);
 if(x<0||y<0||x>w||y>h){lens.style.display='none';return}
 lens.style.display='block';const d=lens.offsetWidth,z=2.6,lift=e.pointerType==='touch'?d*.7:0;
 lens.style.left=(e.clientX-s.left-d/2)+'px';lens.style.top=(e.clientY-s.top-d/2-lift)+'px';
 lens.style.backgroundImage='url("'+img.src+'")';lens.style.backgroundSize=(w*z)+'px '+(h*z)+'px';
 lens.style.backgroundPosition=(d/2-x*z)+'px '+(d/2-y*z)+'px';
}
stage.addEventListener('pointerdown',move);stage.addEventListener('pointermove',move);
let shown=false;const baseTitle=document.title;
function sync(){
 const open=box.classList.contains('open'),w=window.currentHeavariaWork,url=new URL(location.href);
 if(open&&w){const i=index();cartel.textContent=[i>=0?'N° '+String(i+1).padStart(2,'0'):'',w.category&&w.category!=='Autres'?w.category:'',w.dimensions?'':'Peint à la main'].filter(Boolean).join(' · ');
  prev.hidden=next.hidden=list().length<2;url.searchParams.set('oeuvre',w.id);document.title=w.name+' — HEAVARIA';history.replaceState(null,'',url);shown=true}
 else if(shown){setZoom(false);url.searchParams.delete('oeuvre');document.title=baseTitle;history.replaceState(null,'',url);shown=false}
}
new MutationObserver(()=>{lens.style.display='none';sync()}).observe(title,{childList:true});
new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['class']});
sync();
})();
