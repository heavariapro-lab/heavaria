(()=>{'use strict';
const dashboard=document.getElementById('dashboard');if(!dashboard)return;
const sections=[
{id:'overview',label:'Vue d’ensemble',icon:'◫',title:'Pilotage',desc:'Les indicateurs essentiels du site.',nodes:['.stats-panel']},
{id:'gallery',label:'Galerie',icon:'▧',title:'Gestion de la galerie',desc:'Ajoute, modifie et organise tes œuvres.',nodes:['.admin-layout']},
{id:'community',label:'Communauté',icon:'♡',title:'Vie de la communauté',desc:'Les échanges et contributions des visiteurs.',nodes:['.lumi-history-admin','#problemReports']},
{id:'events',label:'Expositions',icon:'⌖',title:'Expositions & rendez-vous',desc:'Prépare les prochains événements HEAVARIA.',nodes:['#exhibitionForm','#adminExhibitions']},
{id:'contacts',label:'Contacts',icon:'✉',title:'Newsletter',desc:'Retrouve les personnes inscrites.',nodes:['.admin-extra:has(#newsletterList)']},
{id:'ideas',label:'Boîte à idées',icon:'✧',title:'Idées artistiques',desc:'Examine les propositions de la communauté.',nodes:['.ideas-admin-panel']},
{id:'appearance',label:'Apparence',icon:'◐',title:'Personnalisation du site',desc:'Couleurs, typographies et ambiance visuelle.',nodes:['.theme-form','.decor-grid']},
];
const head=dashboard.querySelector('.dashboard-head'),password=dashboard.querySelector('.password-panel');
const workspace=document.createElement('div');workspace.className='admin-workspace';
const nav=document.createElement('aside');nav.className='admin-sidebar';nav.innerHTML='<div class="admin-sidebar-label">ESPACE DE TRAVAIL</div><nav aria-label="Navigation de l’administration"></nav><div class="admin-sidebar-foot">HEAVARIA · E-EXPO</div>';
const navlist=nav.querySelector('nav'),content=document.createElement('div');content.className='admin-sections';
sections.forEach((s,i)=>{const panel=document.createElement('section');panel.className='admin-section';panel.id='admin-'+s.id;panel.innerHTML='<header class="admin-section-heading"><div><p class="eyebrow">ESPACE HEAVARIA</p><h2>'+s.title+'</h2><p>'+s.desc+'</p></div></header>';s.nodes.forEach(sel=>{const el=dashboard.querySelector(sel);if(el){if(sel==='#problemReports'){const p=el.closest('.admin-extra');if(p)panel.append(p)}else if(sel==='.theme-form'||sel==='.decor-grid'){const p=el.closest('.admin-extra');if(p&&!panel.contains(p))panel.append(p)}else if(sel==='#exhibitionForm'||sel==='#adminExhibitions'){const p=el.closest('.admin-extra');if(p&&!panel.contains(p))panel.append(p)}else panel.append(el)}});content.append(panel);
const a=document.createElement('a');a.href='#admin-'+s.id;a.className='admin-nav-link'+(i===0?' active':'');a.innerHTML='<span>'+s.icon+'</span>'+s.label;a.addEventListener('click',()=>{navlist.querySelectorAll('a').forEach(x=>x.classList.toggle('active',x===a))});navlist.append(a);
});
if(head)dashboard.insertBefore(workspace,head.nextSibling);workspace.append(nav,content);
const utility=document.createElement('div');utility.className='admin-utility';utility.innerHTML='<span>PARAMÈTRES DU COMPTE</span>';if(password)utility.append(password);content.append(utility);
const scene=document.createElement('div');scene.className='admin-hidden-source';const room=dashboard.querySelector('[data-room-scene]')?.closest('.admin-extra');if(room){const s=document.createElement('section');s.className='admin-section';s.id='admin-scenes';s.innerHTML='<header class="admin-section-heading"><div><p class="eyebrow">ESPACE HEAVARIA</p><h2>Décors de mise en situation</h2><p>Ajoute tes propres photos de salon, chambre et bureau.</p></div></header>';s.append(room);content.insertBefore(s,utility);const a=document.createElement('a');a.href='#admin-scenes';a.className='admin-nav-link';a.innerHTML='<span>▤</span>Décors des aperçus';a.addEventListener('click',()=>{navlist.querySelectorAll('a').forEach(x=>x.classList.toggle('active',x===a))});navlist.append(a)}
})();