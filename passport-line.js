(()=>{'use strict';
const cfg=window.HEAVARIA_CONFIG||{},sb=window.supabase&&cfg.url&&cfg.anonKey?window.supabase.createClient(cfg.url,cfg.anonKey):null,root=document.getElementById('passportStamps');
if(!sb||!root)return;
const missions=[
['premiere_visite','Franchir la porte','Connecte-toi et découvre la galerie.','01'],
['premier_coeur','Un premier coup de cœur','Ajoute une œuvre à tes favoris.','02'],
['collectionneur','L’œil de collectionneur','Ajoute cinq œuvres différentes à tes favoris.','03'],
['habitude','Revenir, encore','Visite HEAVARIA cinq jours différents.','04'],
['exploration','Explorer la galerie','Parcours au moins trois œuvres.','05'],
['museum','Visiter le musée immersif','Ouvre le musée et découvre une salle.','06'],
['guestbook','Laisser une empreinte','Signe le livre d’or.','07'],
['idea','Partager une idée','Propose une idée à HEAVARIA.','08'],
['newsletter','Rester dans l’univers','Inscris-toi à la lettre HEAVARIA.','09'],
['finale','Le cadeau HEAVARIA','Termine les neuf quêtes pour ouvrir ton cadeau.','✧']
];
let session=null,renderToken=0;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function style(){if(document.getElementById('passport-line-style'))return;const s=document.createElement('style');s.id='passport-line-style';s.textContent=`
#passportStamps{width:100%;max-width:100%;padding:18px 0 24px;box-sizing:border-box}
#passportStamps .passport-track{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:12px!important;width:100%!important;max-width:100%!important;padding:0!important;margin:0!important;box-sizing:border-box!important;position:relative!important}
#passportStamps .passport-progress-label{grid-column:1/-1;margin:0 0 8px;text-align:left;color:#81796d;font:10px/1.4 Arial,sans-serif;letter-spacing:.13em;text-transform:uppercase}
#passportStamps .passport-progress-label:after{content:"";display:block;height:3px;margin-top:10px;background:linear-gradient(to right,#879b83 var(--passport-progress,0%),#e9e5dc var(--passport-progress,0%));border-radius:8px}
#passportStamps article.passport-mission{box-sizing:border-box!important;position:relative!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;gap:9px!important;min-width:0!important;width:100%!important;min-height:145px!important;height:auto!important;margin:0!important;padding:15px 14px!important;border:1px solid #e8e3da!important;border-radius:3px!important;background:#fffdf9!important;box-shadow:none!important;text-align:left!important;overflow:hidden!important;transition:border-color .2s,background .2s!important}
#passportStamps article.passport-mission:before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:#d8d2c7}
#passportStamps article.passport-mission.done{background:#f5f7f2!important;border-color:#dce4d8!important}
#passportStamps article.passport-mission.done:before{background:#82977e}
#passportStamps article.passport-mission.available:not(.done){border-color:#d7c9ae!important;background:#fcfaf5!important}
#passportStamps article.passport-mission.available:not(.done):before{background:#bca77d}
#passportStamps article.passport-mission.locked{opacity:.55!important;filter:none!important}
#passportStamps article.passport-mission .passport-seal{width:27px!important;height:27px!important;min-height:27px!important;flex:0 0 27px!important;display:grid!important;place-items:center!important;border-radius:50%!important;background:#f0eee9!important;border:1px solid #ded9cf!important;color:#777168!important;font:600 9px Arial,sans-serif!important;box-shadow:none!important}
#passportStamps article.passport-mission.done .passport-seal{background:#82977e!important;border-color:#82977e!important;color:white!important}
#passportStamps article.passport-mission.available:not(.done) .passport-seal{background:#eee5d4!important;border-color:#c8b58c!important;color:#796344!important}
#passportStamps article.passport-mission strong{font:500 15px/1.2 var(--serif,Georgia)!important;color:#514c44!important;overflow-wrap:anywhere!important}
#passportStamps article.passport-mission small{font:10px/1.45 Arial,sans-serif!important;color:#8c867c!important;display:block!important;overflow-wrap:anywhere!important}
#passportStamps article.passport-mission time{margin-top:auto;font:9px Arial,sans-serif!important;color:#718a72!important;letter-spacing:.04em}
#passportStamps .passport-mission-action{margin-top:auto;border:0!important;border-bottom:1px solid #b9ad97!important;background:transparent!important;color:#6d6659!important;border-radius:0!important;padding:4px 0!important;font:10px Arial,sans-serif!important;cursor:pointer!important}
#passportStamps article.passport-mission:nth-of-type(10){background:#f7f2e8!important;border-color:#e4d8c2!important}
#passportStamps article.passport-mission:nth-of-type(10):before{background:#b99d6d}
#passportStamps article.passport-mission:nth-of-type(10) .passport-seal{display:none!important}
#passportStamps .passport-gift-button{border:0;background:transparent;cursor:pointer;font-size:23px;padding:0;line-height:1}
#passportStamps article.passport-mission:nth-of-type(10) strong{font-size:15px!important}
#passportStamps .passport-reward{margin:18px 0 0;max-width:100%;border:1px solid #e4dccd;border-radius:3px;padding:18px;background:#faf8f3;text-align:left;box-shadow:none}
#passportStamps .passport-voucher-code{display:inline-block;margin:7px 0;padding:10px 16px;border:1px dashed #c9b991;border-radius:3px;font:600 18px Arial,sans-serif;letter-spacing:1.5px;color:#514c44;background:#fff}
#passportStamps .passport-voucher-actions{display:flex;justify-content:flex-start;gap:8px;flex-wrap:wrap}
#passportStamps .passport-voucher-actions button{border:1px solid #d8d0c1;border-radius:3px;background:transparent;color:#594f40;padding:8px 12px;cursor:pointer}
@media(max-width:850px){#passportStamps .passport-track{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}#passportStamps article.passport-mission{min-height:135px!important;padding:12px!important}}
@media(max-width:430px){#passportStamps .passport-track{grid-template-columns:1fr!important}#passportStamps article.passport-mission{min-height:112px!important}}
`;document.head.append(s)}
async function draw(){const token=++renderToken;if(!session){return}style();root.innerHTML='<p class="loading">Ton parcours se prépare…</p>';const uid=session.user.id;
const [stampRes,progressRes,voucherRes]=await Promise.all([
sb.from('visitor_passport_stamps').select('stamp_key,earned_at').eq('user_id',uid),
sb.from('visitor_passport_progress').select('mission_key,completed_at').eq('user_id',uid),
sb.from('visitor_passport_vouchers').select('*').eq('user_id',uid).maybeSingle()
]);if(token!==renderToken)return;if(stampRes.error||progressRes.error){root.textContent='Impossible de charger ton passeport pour le moment.';return}
const completed=new Map();(stampRes.data||[]).forEach(x=>completed.set(x.stamp_key,x.earned_at));(progressRes.data||[]).forEach(x=>completed.set(x.mission_key,x.completed_at));
const count=missions.slice(0,9).filter(m=>completed.has(m[0])).length,percent=count/9*90;
root.innerHTML='';const track=document.createElement('div');track.className='passport-track';track.style.setProperty('--passport-progress',percent+'%');track.style.setProperty('--passport-mobile-progress',(count/9*88)+'%');
const label=document.createElement('p');label.className='passport-progress-label';label.textContent=count+' / 9 quêtes terminées · '+Math.round(count/9*100)+' %';track.append(label);
missions.forEach((m,i)=>{const done=completed.has(m[0]),unlocked=i===0||completed.has(missions[i-1][0]);const card=document.createElement('article');card.className='passport-mission '+(done?'done':unlocked?'available':'locked');const seal=document.createElement('span');seal.className='passport-seal';seal.textContent=done?'✓':m[3];const title=document.createElement('strong');title.textContent=m[1];const desc=document.createElement('small');desc.textContent=m[2];card.append(seal,title,desc);if(done){const time=document.createElement('time');time.textContent=new Date(completed.get(m[0])).toLocaleDateString('fr-FR');card.append(time)}else if(i<9&&unlocked&&i>=4){const b=document.createElement('button');b.className='passport-mission-action';b.type='button';b.textContent='Valider la quête';b.onclick=async()=>{b.disabled=true;const {error}=await sb.rpc('heavaria_complete_passport_mission',{p_mission_key:m[0]});if(error){alert('Impossible de valider cette quête pour le moment.');b.disabled=false;return}draw()};card.append(b)}else if(i===9){const gift=document.createElement('button');gift.type='button';gift.className='passport-gift-button '+(count===9?'':'locked');gift.textContent='🎁';gift.setAttribute('aria-label','Ouvrir le cadeau HEAVARIA');gift.onclick=async()=>{if(count<9){alert('Finissez d’abord vos quêtes.');return}gift.disabled=true;const {data,error}=await sb.rpc('heavaria_issue_passport_voucher');gift.disabled=false;if(error){alert('Le bon ne peut pas être affiché pour le moment.');return}const v=Array.isArray(data)?data[0]:data;if(!v||!v.reference_code){alert('Le bon est introuvable.');return}root.querySelector('.passport-reward')?.remove();const panel=document.createElement('div');panel.className='passport-reward';panel.innerHTML='<p class="eyebrow">RÉCOMPENSE DÉBLOQUÉE</p><h3>Bravo, ton parcours est terminé !</h3><p>Ton bon HEAVARIA est prêt :</p><div class="passport-voucher-code">'+esc(v.reference_code)+'</div><p><strong>−'+esc(v.discount_percent||10)+' %</strong> · Valable jusqu’au '+new Date(v.expires_at).toLocaleDateString('fr-FR')+'</p><p class="passport-voucher-actions"><button type="button" class="passport-copy-code">Copier mon code</button><button type="button" class="passport-print-code">Imprimer mon bon</button></p><small>Conserve ce code pour le présenter lors de ta commande.</small>';root.append(panel);panel.querySelector('.passport-copy-code').onclick=async()=>{try{await navigator.clipboard.writeText(v.reference_code);panel.querySelector('.passport-copy-code').textContent='Code copié ✓'}catch{panel.querySelector('.passport-copy-code').textContent=v.reference_code}};panel.querySelector('.passport-print-code').onclick=()=>window.print();panel.scrollIntoView({behavior:'smooth',block:'center'})};card.append(gift);if(count<9){const hint=document.createElement('small');hint.textContent='Termine les quêtes pour ouvrir le cadeau.';card.append(hint)}}track.append(card)});
root.append(track);
if(count===9){const wrap=document.createElement('div');wrap.className='passport-reward';wrap.innerHTML='<p class="eyebrow">RÉCOMPENSE DÉBLOQUÉE</p><h3>Bravo, tu as terminé ton parcours !</h3><p>Ton bon de −10 % est prêt. Tu peux le récupérer à tout moment avec le cadeau au bout de la frise.</p>';root.append(wrap)}
document.body.querySelector('.passport-voucher-corner')?.remove();
}
async function start(){const {data}=await sb.auth.getSession();session=data.session;draw();sb.auth.onAuthStateChange((_e,s)=>{session=s;draw()})}
start();
})();