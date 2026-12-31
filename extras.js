// HEAVARIA — diaporama contemplation, œuvre au hasard, progression, retour en haut
(()=>{
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;if(t==='button')e.type='button';return e};
const works=()=>(window.HEAVARIA_WORKS||[]).filter(w=>w.status!=='masque'&&w.status!=='masquee');
const bar=make('div','ex-bar'),dock=make('div','ex-dock'),show=make('button','','▶'),luck=make('button','','✦'),up=make('button','','↑');
up.setAttribute('aria-label','Retour en haut');for(const [b,t] of [[show,'Contempler'],[luck,'Au hasard']]){b.setAttribute('aria-label',t);b.append(make('span','',' '+t))}dock.append(show,luck,up);
const dlg=make('dialog','ex-show'),img=make('img'),cap=make('p'),close=make('button','ex-close','Fermer ×');dlg.append(img,cap,close);document.body.append(bar,dock,dlg);
let i=0,timer=null;
function slide(){const l=works();if(!l.length)return;const w=l[i++%l.length];img.classList.remove('on');void img.offsetWidth;img.src=w.image_url;img.alt=w.name;img.classList.add('on');cap.textContent=w.name}
show.onclick=()=>{if(!works().length)return;dlg.showModal();slide();timer=setInterval(slide,7000)};
close.onclick=()=>dlg.close();img.onclick=slide;dlg.addEventListener('close',()=>clearInterval(timer));
luck.onclick=()=>{const l=works();if(l.length)openLightbox(l[Math.floor(Math.random()*l.length)])};
up.onclick=()=>scrollTo({top:0,behavior:'smooth'});
const scroll=()=>{const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(max>0?scrollY/max:0)+')';up.hidden=scrollY<600};
addEventListener('scroll',scroll,{passive:true});scroll();
})();
