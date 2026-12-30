// HEAVARIA — « Ma journée » : priorités calculées depuis tes données (lecture seule) + sauvegarde
(()=>{
const hero=document.querySelector('.admin-welcome');if(!hero)return;
const make=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const box=make('section','jour'),head=make('div','jour-head'),title=make('div'),save=make('button','jour-save','⤓ Sauvegarder mes données'),cols=make('div','jour-cols');
save.type='button';title.append(make('div','eyebrow','EN UN COUP D’ŒIL'),make('h3','','Ma journée.'));head.append(title,save);box.append(head,cols);hero.after(box);
let works=[],last='';
supabaseClient.from('artworks').select('name,description,dimensions').eq('published',true).then(r=>works=r.data||[]);
const days=d=>Math.round((new Date(d+'T00:00')-new Date().setHours(0,0,0,0))/864e5);
const when=n=>n<0?'En retard de '+-n+' j':n===0?'Aujourd’hui':n===1?'Demain':'Dans '+n+' j';
const euro=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const orders=()=>(window.HEAVARIA_ADMIN?.orders?.orders||[]).filter(o=>!/termin|annul/i.test(o.status||''));
function card(name,big,rows,empty){const c=make('article','statbox');c.append(make('span','',name),make('strong','',big));
 (rows.length?rows:[[empty,'']]).slice(0,4).forEach(([a,b,late])=>{const p=make('p',late?'late':'');p.append(make('b','',a),make('small','',b));c.append(p)});return c}
function render(){
 const data=window.HEAVARIA_ADMIN?.data;if(!data)return;
 const list=orders();
 const soon=[...list.filter(o=>o.deadline).map(o=>[o.deadline,(o.artName||'Commande')+' · '+(o.firstName||'')]),...(data.events||[]).filter(e=>e.date&&days(e.date)>=0).map(e=>[e.date,e.title])]
  .filter(x=>days(x[0])<=14).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,t])=>[t,when(days(d)),days(d)<0]);
 const due=list.map(o=>({o,rest:(Number(o.price)||0)-(Number(o.paidAmount)||0)})).filter(x=>x.rest>0);
 const todo=works.flatMap(w=>{const m=[!w.dimensions&&'dimensions',!w.description&&'description'].filter(Boolean);return m.length?[[w.name,'Manque : '+m.join(' et ')]]:[]});
 const goals=(data.goals||[]).map(g=>[g.title,(Number(g.progress)||0)+' %']);
 const sig=JSON.stringify([soon,due,todo,goals]);if(sig===last)return;last=sig;cols.textContent='';
 cols.append(card('Sous 14 jours',soon.length,soon,'Rien d’urgent.'),
  card('À encaisser',euro(due.reduce((s,x)=>s+x.rest,0)),due.map(x=>[x.o.artName||'Commande',(x.o.firstName||'')+' · '+euro(x.rest)]),'Tout est réglé.'),
  card('Fiches à compléter',todo.length,todo,'Toutes tes fiches sont complètes.'),
  card('Objectifs',goals.length,goals,'Ajoute un objectif.'));
}
render();setInterval(render,3000);
save.onclick=async()=>{
 const admin=window.HEAVARIA_ADMIN;if(!admin?.ready){alert('Tes données ne sont pas encore chargées. Réessaie dans un instant.');return}
 const art=await supabaseClient.from('artworks').select('*');
 if(art.error){alert('Sauvegarde impossible : '+art.error.message);return}
 const file=new Blob([JSON.stringify({date:new Date().toISOString(),atelier:admin.data,carnet:admin.orders,oeuvres:art.data},null,2)],{type:'application/json'});
 const a=make('a');a.href=URL.createObjectURL(file);a.download='heavaria-sauvegarde-'+new Date().toLocaleDateString('fr-CA')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
})();
