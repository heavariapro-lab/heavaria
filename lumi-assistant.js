(()=>{'use strict';
if(document.getElementById('lumi-launcher'))return;
const knowledge=()=>{const cards=[...document.querySelectorAll('.art-card')].map(c=>({title:c.querySelector('h3')?.textContent?.trim()||c.querySelector('img')?.alt||'Œuvre',text:c.innerText.replace(/\\s+/g,' ').trim(),img:c.querySelector('img')?.getAttribute('src')}));return cards};
const answers=[
{keys:['bonjour','salut','coucou','hello','bonsoir'],reply:'Bonjour et bienvenue dans l’univers HEAVARIA ! ✨ Je suis Lumi, ta petite guide. Tu peux me demander des informations sur les tableaux, la galerie, l’artiste ou la façon de contacter HEAVARIA.'},
{keys:['heavaria','c est quoi','c’est quoi','univers','concept'],reply:'HEAVARIA est une galerie personnelle consacrée à des créations originales peintes à la main. On y découvre des lieux, des fleurs, des paysages et des instants qui racontent une histoire. 💙'},
{keys:['artiste','qui a peint','qui est derriere','histoire','créatrice'],reply:'Derrière HEAVARIA, il y a une passion pour la création, le dessin, l’architecture et les espaces. Tu peux découvrir le parcours de l’artiste dans la rubrique « Mon histoire ».'},
{keys:['commander','acheter','achat','prix','disponible','vente','vendre'],reply:'Pour connaître le prix ou la disponibilité d’une œuvre, ouvre sa fiche dans la galerie : son statut et ses informations y sont indiqués. Pour une demande précise, tu peux contacter HEAVARIA via le Linktree : https://linktr.ee/heavaria.pro'},
{keys:['contact','email','instagram','reseaux','réseaux','linktree'],reply:'Tu peux retrouver les réseaux et moyens de contact de HEAVARIA ici : https://linktr.ee/heavaria.pro 💌'},
{keys:['favori','favoris','coeur','coup de cœur'],reply:'Tu peux ajouter une œuvre à tes favoris depuis sa fiche. Connecte-toi à ton compte HEAVARIA pour retrouver ta sélection.'},
{keys:['newsletter','actualite','actualité','nouveauté'],reply:'La rubrique « Une lettre de l’atelier » te permet de t’inscrire pour recevoir les actualités et les nouvelles créations HEAVARIA.'},
{keys:['musée','musee','visite','visiter'],reply:'Tu peux lancer la visite immersive avec le bouton « Visiter le musée » sur la page d’accueil, puis ouvrir les portes pour découvrir les œuvres dans un décor 3D.'},
{keys:['idee','idée','suggestion'],reply:'J’adore les idées créatives ! La « Boîte à idées » permet de proposer un thème, une expérience ou une suggestion à HEAVARIA.'},
{keys:['livre d’or','livre dor','avis','commentaire'],reply:'Après ta visite, tu peux laisser un petit mot dans le livre d’or. Les messages sont relus avant publication.'}
];
const root=document.createElement('div');root.id='lumi-widget';root.innerHTML=`
<button id="lumi-launcher" aria-label="Ouvrir Lumi, l’assistante HEAVARIA"><span class="lumi-orbit">✦</span><span class="lumi-face"><i></i><i></i><b></b></span><span class="lumi-launch-text">Un petit renseignement ?</span></button>
<section id="lumi-panel" aria-label="Discussion avec Lumi" hidden><header class="lumi-head"><div class="lumi-avatar"><span>✦</span></div><div><strong>Lumi</strong><small>Votre petite guide HEAVARIA · en ligne</small></div><button id="lumi-close" aria-label="Fermer">×</button></header><div class="lumi-welcome"><span class="lumi-sparkle">✧</span><p>Bienvenue dans mon petit coin !</p><small>Je suis là pour t’aider à explorer HEAVARIA.</small></div><div id="lumi-messages" aria-live="polite"><div class="lumi-msg bot">Coucou ! 🌷 Que souhaites-tu découvrir aujourd’hui ?</div></div><div class="lumi-suggestions"><button>Les tableaux</button><button>À propos de l’artiste</button><button>Comment acheter ?</button></div><form id="lumi-form"><input id="lumi-input" maxlength="700" autocomplete="off" placeholder="Écris ta question…" aria-label="Votre question"><button aria-label="Envoyer">➤</button></form><footer>Une question sans réponse ? <a href="https://linktr.ee/heavaria.pro" target="_blank" rel="noopener">Contacter HEAVARIA ↗</a></footer></section>`;
document.body.append(root);
const panel=root.querySelector('#lumi-panel'),messages=root.querySelector('#lumi-messages'),input=root.querySelector('#lumi-input');
root.querySelector('#lumi-launcher').onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)input.focus()};
root.querySelector('#lumi-close').onclick=()=>panel.hidden=true;
const add=(text,who='bot')=>{const el=document.createElement('div');el.className='lumi-msg '+who;el.textContent=text;messages.append(el);messages.scrollTop=messages.scrollHeight};
function reply(q){const s=q.toLocaleLowerCase('fr').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');const hit=answers.find(a=>a.keys.some(k=>s.includes(k.normalize('NFD').replace(/[\\u0300-\\u036f]/g,''))));if(hit)return hit.reply;
const arts=knowledge();const art=arts.find(a=>s.includes(a.title.toLowerCase())||a.title.toLowerCase().split(/\\s+/).some(w=>w.length>4&&s.includes(w)));
if(art)return 'Tu parles de « '+art.title+' » ! '+(art.text||'Tu peux ouvrir sa fiche dans la galerie pour découvrir ses détails.')+' Pour toute précision complémentaire, contacte HEAVARIA via https://linktr.ee/heavaria.pro';
if(/où|ou |comment|pourquoi|quand|qui|quel|quelle|combien/.test(s))return 'Bonne question ! 🌸 Je peux déjà t’aider à explorer les œuvres, comprendre l’univers HEAVARIA, retrouver les informations de visite et te diriger vers les contacts. Pour ne pas t’inventer une réponse, je préfère te mettre en relation avec HEAVARIA pour ce point précis : https://linktr.ee/heavaria.pro';
return 'Je n’ai pas encore une information fiable pour te répondre précisément. Mais je peux t’orienter dans la galerie ou te diriger vers HEAVARIA : https://linktr.ee/heavaria.pro 💌'};
const send=q=>{q=q.trim();if(!q)return;add(q,'user');input.value='';const typing=document.createElement('div');typing.className='lumi-msg bot lumi-typing';typing.textContent='Lumi réfléchit…';messages.append(typing);setTimeout(()=>{typing.remove();add(reply(q))},420)};
root.querySelector('#lumi-form').onsubmit=e=>{e.preventDefault();send(input.value)};
root.querySelectorAll('.lumi-suggestions button').forEach(b=>b.onclick=()=>send(b.textContent));
})();