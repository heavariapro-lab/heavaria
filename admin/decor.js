// HEAVARIA — paysages japonais animés (dessins originaux)
window.HEAVARIA_DECOR=(()=>{
const skies={sakura:['#8ec9f5','#ffe3ee','#f6fbff','#7f8fc4','#86b88a'],couchant:['#4a3a7c','#ffb38a','#ffe9b0','#5d4579','#3d3560'],nuit:['#070b2a','#39407e','#fff6d8','#232a5c','#141a3c'],pluie:['#4d6379','#a9bccb','#dbe6ee','#506782','#3f5f5c']};
const r=(a,b)=>a+Math.random()*(b-a);
return name=>{const [top,low,sun,mount,land]=skies[name]||skies.sakura;
const cloud=(y,s,d)=>`<g style="animation:dcloud ${d}s linear ${-r(0,d)}s infinite"><g transform="translate(0 ${y}) scale(${s})" fill="#fff" opacity=".8"><ellipse cx="60" cy="30" rx="60" ry="20"/><ellipse cx="80" cy="16" rx="34" ry="24"/><ellipse cx="45" cy="22" rx="28" ry="18"/></g></g>`;
let fx='';for(let i=0;i<46;i++){const x=r(0,1600),d=r(6,13),delay=-r(0,13);
 if(name==='pluie')fx+=`<line x1="${x}" y1="0" x2="${x-8}" y2="34" stroke="#e8f3ff" opacity=".55" style="animation:dfall ${r(.6,1.1)}s linear ${delay}s infinite"/>`;
 else if(name==='nuit')fx+=`<circle cx="${x}" cy="${i%2?r(20,420):r(560,860)}" r="${i%2?r(1,2.4):4}" fill="${i%2?'#fff':'#ffe68a'}" style="animation:dtwinkle ${r(2,5)}s ease-in-out ${delay}s infinite"/>`;
 else fx+=`<path d="M0 0C8-9 18-3 14 6C9 12 2 8 0 0Z" transform="translate(${x} 0)" fill="${name==='couchant'?'#ffc3a0':'#ffb7cf'}"/>`.replace('<path',`<g style="animation:dpetal ${d}s linear ${delay}s infinite"><path`)+'</g>'}
let tree='';for(let i=0;i<70;i++)tree+=`<circle cx="${r(1270,1600)}" cy="${r(160,430)}" r="${r(24,52)}" fill="${['#ffc1d6','#ff9fc0','#ffdbe8'][i%3]}" opacity="${name==='nuit'?.55:.92}"/>`;
return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".75" stop-color="${low}"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#dsky)"/><circle cx="${name==='nuit'?350:1050}" cy="${name==='couchant'?500:220}" r="85" fill="${sun}" style="animation:dglow 5s ease-in-out infinite"/>
${cloud(90,1.5,90)}${cloud(250,1,130)}${cloud(380,.8,170)}
<path d="M180 690L640 260Q700 225 760 260L1240 690Z" fill="${mount}"/><path d="M545 350L640 260Q700 225 760 260L862 352L800 335L755 385L700 330L650 390L615 335Z" fill="#fff" opacity=".93"/>
<path d="M0 600Q260 500 520 640T1100 620T1600 560V900H0Z" fill="${land}"/>
<rect y="690" width="1600" height="210" fill="${low}"/><rect y="690" width="1600" height="210" fill="${top}" opacity=".45"/>
${[725,765,815,860].map((y,i)=>`<path d="M${200+i*130} ${y}h260M${900-i*90} ${y+18}h180" stroke="#fff" stroke-width="3" opacity=".45" style="animation:dwave ${5+i}s ease-in-out infinite alternate"/>`).join('')}
<g fill="#c8362f"><path d="M250 520Q390 545 530 520L540 548Q390 572 240 548Z"/><rect x="265" y="582" width="250" height="16"/><rect x="295" y="548" width="24" height="210"/><rect x="461" y="548" width="24" height="210"/></g>
<path d="M1600 900L1470 900Q1490 620 1400 420L1430 405Q1500 500 1515 610Q1540 500 1600 450Z" fill="#4a2c33"/><g style="animation:dsway 7s ease-in-out infinite alternate;transform-origin:1500px 420px">${tree}</g>${fx}</svg>`}
})();
