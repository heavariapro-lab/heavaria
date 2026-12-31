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
.passport-track{position:relative!important;display:grid!important;grid-template-columns:repeat(10,minmax(158px,1fr))!important;grid-template-rows:176px 58px 176px!important;gap:0 18px!important;min-width:1720px!important;width:max-content!important;padding:38px 28px 30px!important;align-items:stretch!important;overflow:visible!important}
.passport-track:before{content:"";position:absolute;left:2.5%;right:2.5%;top:calc(38px + 176px + 25px);height:12px;border-radius:30px;background:linear-gradient(90deg,#e9e2d5,#d8d0c2);box-shadow:inset 0 2px 4px #51442b18,0 3px 8px #51442b12;z-index:0}
.passport-track:after{content:"";position:absolute;left:2.5%;top:calc(38px + 176px + 25px);height:12px;width:var(--passport-progress,0%);max-width:95%;border-radius:30px;background:linear-gradient(90deg,#9cbba2 0%,#6e9a7a 45%,#d1a85d 78%,#e6b45d 100%);box-shadow:0 0 16px #b99a5c55;z-index:1;transition:width .8s cubic-bezier(.2,.8,.2,1)}
.passport-mission{position:relative!important;z-index:2!important;min-height:145px!important;padding:15px 13px!important;border:1px solid #ded5c7!important;border-radius:18px!important;background:linear-gradient(145deg,#fffdf8,#f5efe4)!important;display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;gap:8px!important;box-shadow:0 12px 30px #29221612!important;transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease!important}
.passport-mission:hover{transform:translateY(-4px)!important;box-shadow:0 16px 34px #2922161c!important}
.passport-mission:nth-child(2){grid-column:1;grid-row:1}.passport-mission:nth-child(3){grid-column:2;grid-row:3}.passport-mission:nth-child(4){grid-column:3;grid-row:1}.passport-mission:nth-child(5){grid-column:4;grid-row:3}.passport-mission:nth-child(6){grid-column:5;grid-row:1}.passport-mission:nth-child(7){grid-column:6;grid-row:3}.passport-mission:nth-child(8){grid-column:7;grid-row:1}.passport-mission:nth-child(9){grid-column:8;grid-row:3}.passport-mission:nth-child(10){grid-column:9;grid-row:1}
.passport-mission:after{content:"";position:absolute;width:2px;height:24px;background:#c9bda9;left:50%;transform:translateX(-50%)}
.passport-mission:nth-child(2):after,.passport-mission:nth-child(4):after,.passport-mission:nth-child(6):after,.passport-mission:nth-child(8):after,.passport-mission:nth-child(10):after{bottom:-25px}
.passport-mission:nth-child(3):after,.passport-mission:nth-child(5):after,.passport-mission:nth-child(7):after,.passport-mission:nth-child(9):after{top:-25px}
.passport-mission .passport-seal{width:44px!important;height:44px!important;flex:0 0 44px!important;display:grid!important;place-items:center!important;border-radius:50%!important;background:#eee7db!important;border:3px solid #cfc3ae!important;color:#6b6255!important;font-size:13px!important;font-weight:700!important;box-shadow:0 0 0 6px #f7f2e9,0 3px 9px #30271818!important}
.passport-mission.done{border-color:#9eb9a3!important;background:linear-gradient(145deg,#fbfff9,#edf5ed)!important}
.passport-mission.done .passport-seal{background:#66856e!important;border-color:#66856e!important;color:white!important;box-shadow:0 0 0 6px #f7f2e9,0 0 18px #66856e44!important}
.passport-mission.available:not(.done){border-color:#c5a66d!important}
.passport-mission.available:not(.done) .passport-seal{background:#f5e8cc!important;border-color:#bd9857!important;color:#74572a!important}
.passport-mission.locked{filter:grayscale(.65)!important;opacity:.48!important;pointer-events:none!important}
.passport-mission strong{font:500 16px/1.2 var(--serif,Georgia)!important}.passport-mission small{font-size:11px!important;line-height:1.45!important;color:#766e63!important}
.passport-mission time{font-size:10px;color:#66856e}
.passport-mission-action{border:1px solid #9a7951;background:#fffaf0;color:#59452e;border-radius:22px;padding:7px 12px;font-size:11px;cursor:pointer}
.passport-mission-action:disabled{opacity:.55;cursor:not-allowed}
.passport-track .passport-mission:nth-child(11){grid-column:10;grid-row:2;align-self:center;justify-self:center;min-height:0!important;width:100px;height:100px;padding:10px!important;border:2px solid #c5a66d!important;border-radius:50%!important;background:radial-gradient(circle,#fff8e9,#eddfc5)!important;box-shadow:0 0 0 8px #f7f2e9,0 12px 28px #80663a25!important}
.passport-track .passport-mission:nth-child(11):after{display:none}
.passport-track .passport-mission:nth-child(11) .passport-seal{width:50px!important;height:50px!important;font-size:23px!important;background:#b8985a!important;color:white!important;border-color:#b8985a!important}
.passport-track .passport-mission:nth-child(11).locked{filter:none!important;opacity:1!important}
.passport-progress-label{position:absolute;top:5px;left:0;right:0;text-align:center;color:#766e63;font-size:12px;letter-spacing:.08em;margin:4px 0}
.passport-gift-button{border:0;background:transparent;cursor:pointer;font-size:24px;padding:4px}
.passport-gift-button:focus-visible{outline:2px solid #b8985a;outline-offset:4px}
.passport-gift-button.locked{filter:grayscale(1);opacity:.75}
.passport-reward{margin-top:24px;border:1px solid #b8985a;border-radius:22px;padding:28px;background:#fffaf0;text-align:center}
@media(max-width:700px){.passport-track{grid-template-columns:repeat(10,minmax(145px,1fr))!important;grid-template-rows:160px 54px 160px!important;min-width:1550px!important;padding:42px 18px 22px!important}.passport-track:before,.passport-track:after{left:2.5%;right:auto;top:calc(42px + 160px + 21px);height:10px}.passport-mission{min-height:130px!important;padding:12px 9px!important}.passport-track .passport-mission:nth-child(11){width:86px;height:86px}.passport-track .passport-mission:nth-child(11) .passport-seal{width:42px!important;height:42px!important}}`;document.head.append(s)}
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