// HEAVARIA — œuvre au hasard, progression, retour en haut
(()=>{
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;if(t==='button')e.type='button';return e};
const works=()=>(window.HEAVARIA_WORKS||[]).filter(w=>w.status!=='masque'&&w.status!=='masquee');
const bar=make('div','ex-bar'),dock=make('div','ex-dock'),luck=make('button','','✦'),up=make('button','','↑');
up.setAttribute('aria-label','Retour en haut');
luck.setAttribute('aria-label','Au hasard');luck.append(make('span','',' Au hasard'));dock.append(luck,up);
document.body.append(bar,dock);
luck.onclick=()=>{const l=works();if(l.length)openLightbox(l[Math.floor(Math.random()*l.length)])};
up.onclick=()=>scrollTo({top:0,behavior:'smooth'});
const scroll=()=>{const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(max>0?scrollY/max:0)+')';up.hidden=scrollY<600};
addEventListener('scroll',scroll,{passive:true});scroll();
})();