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
.passport-track{position:relative!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:26px 14px!important;padding:44px 12px 26px!important;align-items:start}
.passport-track:before{content:"";position:absolute;left:5%;right:5%;top:50%;height:8px;border-radius:20px;background:#d9d2c5;transform:translateY(-50%);z-index:0}
.passport-track:after{content:"";position:absolute;left:5%;top:50%;height:8px;width:var(--passport-progress,0%);max-width:90%;border-radius:20px;background:linear-gradient(90deg,#9bb4a0,#b8985a,#d9a1aa);transform:translateY(-50%);z-index:0;transition:width .6s ease}
.passport-mission{position:relative!important;z-index:1!important;min-height:145px!important;padding:14px 12px!important;border:1px solid #d8cdbb!important;border-radius:16px!important;background:#fbf8f1!important;display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;gap:7px!important;box-shadow:0 10px 24px #201b170c!important}
.passport-mission:nth-child(even){margin-top:145px!important}.passport-mission:nth-child(odd){margin-top:0!important}
.passport-mission .passport-seal{width:42px!important;height:42px!important;display:grid!important;place-items:center!important;border-radius:50%!important;background:#e8e0d1!important;border:3px solid #c8bda9!important;color:#6b6255!important;font-size:13px!important;font-weight:700!important;box-shadow:0 0 0 5px var(--paper,#f6f1e7)!important}
.passport-mission.done .passport-seal{background:#66856e!important;border-color:#66856e!important;color:white!important}
.passport-mission.available:not(.done) .passport-seal{background:#f0e2c7!important;border-color:#b8985a!important}
.passport-mission.locked{filter:blur(2.5px)!important;opacity:.42!important;pointer-events:none!important}
.passport-mission strong{font:500 17px/1.2 var(--serif,Georgia)!important}.passport-mission small{font-size:11px!important;line-height:1.45!important;color:#766e63!important}
.passport-mission-action{border:1px solid #9a7951;background:#fffaf0;color:#59452e;border-radius:22px;padding:7px 12px;font-size:11px;cursor:pointer}
.passport-mission-action:disabled{opacity:.55;cursor:not-allowed}
.passport-track .passport-mission:nth-child(10){grid-column:5;grid-row:3;min-height:120px!important;border:2px solid #b8985a!important;background:#f4ead5!important}
.passport-track .passport-mission:nth-child(10) .passport-seal{width:54px!important;height:54px!important;font-size:23px!important;background:#b8985a!important;color:white!important}
.passport-track .passport-mission:nth-child(10).locked{filter:none!important;opacity:1!important}
.passport-progress-label{grid-column:1/-1;text-align:center;color:#766e63;font-size:12px;letter-spacing:.08em;margin:4px 0}
.passport-gift-button{border:0;background:transparent;cursor:pointer;font-size:24px;padding:4px}
.passport-gift-button:focus-visible{outline:2px solid #b8985a;outline-offset:4px}
.passport-gift-button.locked{filter:grayscale(1);opacity:.75}
.passport-reward{margin-top:24px;border:1px solid #b8985a;border-radius:22px;padding:28px;background:#fffaf0;text-align:center}
@media(max-width:700px){.passport-track{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:20px 10px!important;padding:20px 4px!important}.passport-track:before,.passport-track:after{left:50%;right:auto;top:3%;bottom:3%;width:6px;height:auto;transform:translateX(-50%)}.passport-track:after{height:var(--passport-progress,0%);width:6px;max-height:94%;top:3%}.passport-mission:nth-child(even){margin-top:72px!important}.passport-track .passport-mission:nth-child(10){grid-column:1/-1;grid-row:auto;margin:40px auto 0!important;max-width:220px}.passport-mission{min-height:130px!important}.passport-track .passport-mission:nth-child(even){transform:translateY(12px)}}
`;document.head.append(s)}
async function draw(){const token=++renderToken;if(!session){return}style();root.innerHTML='<p class="loading">Ton parcours se prépare…</p>';const uid=session.user.id;
const [stampRes,progressRes,voucherRes]=await Promise.all([
sb.from('visitor_passport_stamps').select('stamp_key,earned_at').eq('user_id',uid),
sb.from('visitor_passport_progress').select('mission_key,completed_at').eq('user_id',uid),
sb.from('visitor_passport_vouchers').select('*').eq('user_id',uid).maybeSingle()
]);if(token!==renderToken)return;if(stampRes.error||progressRes.error){root.textContent='Impossible de charger ton passeport pour le moment.';return}
const completed=new Map();(stampRes.data||[]).forEach(x=>completed.set(x.stamp_key,x.earned_at));(progressRes.data||[]).forEach(x=>completed.set(x.mission_key,x.completed_at));
const count=missions.slice(0,9).filter(m=>completed.has(m[0])).length,percent=count/9*90;
root.innerHTML='';const track=document.createElement('div');track.className='passport-track';track.style.setProperty('--passport-progress',percent+'%');
const label=document.createElement('p');label.className='passport-progress-label';label.textContent=count+' / 9 quêtes terminées · '+Math.round(count/9*100)+' %';track.append(label);
missions.forEach((m,i)=>{const done=completed.has(m[0]),unlocked=i===0||completed.has(missions[i-1][0]);const card=document.createElement('article');card.className='passport-mission '+(done?'done':unlocked?'available':'locked');const seal=document.createElement('span');seal.className='passport-seal';seal.textContent=done?'✓':m[3];const title=document.createElement('strong');title.textContent=m[1];const desc=document.createElement('small');desc.textContent=m[2];card.append(seal,title,desc);if(done){const time=document.createElement('time');time.textContent=new Date(completed.get(m[0])).toLocaleDateString('fr-FR');card.append(time)}else if(i<9&&unlocked&&i>=4){const b=document.createElement('button');b.className='passport-mission-action';b.type='button';b.textContent='Valider la quête';b.onclick=async()=>{b.disabled=true;const {error}=await sb.rpc('heavaria_complete_passport_mission',{p_mission_key:m[0]});if(error){alert('Impossible de valider cette quête pour le moment.');b.disabled=false;return}draw()};card.append(b)}else if(i===9){const gift=document.createElement('button');gift.type='button';gift.className='passport-gift-button '+(count===9?'':'locked');gift.textContent='🎁';gift.setAttribute('aria-label','Ouvrir le cadeau HEAVARIA');gift.onclick=async()=>{if(count<9){alert('Finissez d’abord vos quêtes.');return}const {data,error}=await sb.rpc('heavaria_issue_passport_voucher');if(error){alert('Le bon ne peut pas être généré pour le moment.');return}const v=data;const w=window.open('','_blank');if(!w){alert('Autorise les fenêtres pop-up pour imprimer ton bon.');return}w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bon HEAVARIA '+esc(v.reference_code)+'</title><style>body{font-family:Georgia;background:#f2ecdf;padding:40px;color:#29221d}.voucher{max-width:650px;margin:auto;background:#fffaf0;border:2px solid #b8985a;padding:45px;text-align:center}.code{font:bold 20px Arial;letter-spacing:2px;border:1px dashed #b8985a;padding:14px;display:inline-block}.rate{font-size:72px;color:#987b4d;margin:22px}.meta{font:13px/1.9 Arial;margin-top:25px}</style><main class="voucher"><p>RÉCOMPENSE · PASSEPORT VISITEUR</p><h1>HEAVARIA</h1><p>Votre parcours est accompli.</p><div class="rate">−'+v.discount_percent+' %</div><h2>sur votre prochaine commande</h2><p class="code">'+esc(v.reference_code)+'</p><p class="meta">Créé le '+new Date(v.created_at).toLocaleDateString('fr-FR')+'<br>Valable jusqu’au '+new Date(v.expires_at).toLocaleDateString('fr-FR')+'</p><p>Bon personnel · Vérification HEAVARIA requise.</p></main><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></html>');w.document.close();};card.append(gift);if(count<9){const hint=document.createElement('small');hint.textContent='Termine les quêtes pour ouvrir le cadeau.';card.append(hint)}}track.append(card)});
root.append(track);
if(count===9){const wrap=document.createElement('div');wrap.className='passport-reward';wrap.innerHTML='<p class="eyebrow">RÉCOMPENSE DÉBLOQUÉE</p><h3>Bravo, tu as terminé ton parcours !</h3><p>Ton bon de −10 % est prêt. Tu peux le récupérer à tout moment avec le cadeau au bout de la frise.</p>';root.append(wrap)}
if(voucherRes.data){const b=document.createElement('button');b.className='passport-voucher-corner';b.type='button';b.textContent='Bon −10 % ↧';b.onclick=()=>{const gift=track.querySelector('.passport-gift-button');gift?.click()};document.body.querySelector('.passport-voucher-corner')?.remove();document.body.append(b)}
}
async function start(){const {data}=await sb.auth.getSession();session=data.session;draw();sb.auth.onAuthStateChange((_e,s)=>{session=s;draw()})}
start();
})();