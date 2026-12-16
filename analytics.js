// HEAVARIA — mesure simple des visites et visiteurs actifs
(()=> {
  const cfg=window.HEAVARIA_CONFIG||{};
  if(!window.supabase||!cfg.url||!cfg.anonKey)return;
  const db=window.supabase.createClient(cfg.url,cfg.anonKey);
  let sessionId;
  try {
    sessionId=sessionStorage.getItem('heavaria-visit-session');
    if(!sessionId){sessionId=crypto.randomUUID();sessionStorage.setItem('heavaria-visit-session',sessionId);}
  } catch(e) { return; }
  const visible=()=>document.visibilityState==='visible';
  const heartbeat=async()=>{if(!visible())return;try{await db.rpc('heavaria_heartbeat',{p_session_id:sessionId});}catch(e){console.debug('HEAVARIA presence indisponible');}};
  try {
    if(!sessionStorage.getItem('heavaria-visit-counted')){
      db.rpc('heavaria_record_visit',{p_session_id:sessionId,p_page_path:location.pathname}).then(({error})=>{
        if(!error)sessionStorage.setItem('heavaria-visit-counted','1');
      });
    }
  } catch(e) {}
  heartbeat();
  setInterval(heartbeat,30000);
  document.addEventListener('visibilitychange',()=>{if(visible())heartbeat();});
})();
