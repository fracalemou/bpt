(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]||c));
  const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-FR');
  function ageSince(timestamp){
    const t=Number(timestamp)||0;if(!t)return '—';
    const sec=Math.max(0,Math.floor((Date.now()-t)/1000));
    if(sec<60)return 'il y a moins d’une minute';
    const min=Math.floor(sec/60);
    if(min<60)return 'il y a '+min+' min';
    const h=Math.floor(min/60),m=min%60;
    return 'il y a '+h+' h'+(m?' '+m.toString().padStart(2,'0'):'');
  }

  const STANDARD_SB=[25,50,75,100,150,200,300,400,500,600,800,1000,1200,1500,2000,2500,3000,4000,5000,6000,8000,10000,12000,15000,20000];
  let repairTried=false;
  function setText(element,value){
    if(!element)return;
    const text=String(value??'');
    if(element.textContent!==text)element.textContent=text;
  }
  function api(){return window.BPTLive3||null}
  function state(){try{return api()?.getState?.()||null}catch(_e){return null}}
  function blindAt(index){
    let i=Math.max(0,Number(index)||0);
    if(i<STANDARD_SB.length){const sb=STANDARD_SB[i];return{sb,bb:sb*2}}
    let sb=STANDARD_SB[STANDARD_SB.length-1],bb=sb*2;
    for(let k=STANDARD_SB.length;k<=i;k++){
      const step=sb<50000?Math.max(1000,Math.round(sb*.25/1000)*1000):5000;
      sb=Math.ceil((sb+step)/5000)*5000;bb=sb*2;
    }
    return{sb,bb};
  }
  function gameNo(st){
    const n=Number(st?.gameNo||st?.partNo||0);if(n>0)return n;
    try{if(typeof db!=='undefined'&&Array.isArray(db.history)){return Math.max(0,...db.history.map(r=>Number(r.game)||0))+1}}catch(_e){}
    return '—';
  }
  // Réduit la police du tapis moyen (jetons + BB) tant qu'elle déborde de la tuile, jusqu'à 55 % de sa taille.
  function fitStackValues(root){const box=root?.querySelector('.bpt484-stack-values');if(!box)return;box.style.fontSize='';const base=parseFloat(getComputedStyle(box).fontSize)||0;if(!base||!box.clientWidth)return;let k=1;while(k>.55&&box.scrollWidth>box.clientWidth+1){k-=.05;box.style.fontSize=(base*k).toFixed(1)+'px'}}
  function makeMarkup(fs=false){return `<div class="bpt484-live" data-fs="${fs?'1':'0'}">

    <div class="bpt-bounty-overlay" data-role="bounty" hidden><section class="bpt-bounty-card" role="dialog" aria-modal="true" aria-label="Révélation du bounty mystère" tabindex="-1"><div class="bpt-stage-chip" data-role="bountystage" hidden>Étape 4 / 4</div><div class="bpt-bounty-icon">🎯</div><h2 data-role="bountytitle"></h2><div class="bpt-bounty-name" data-role="bountyname"></div><p data-role="bountytext"></p><strong data-role="bountyhunter"></strong><button type="button" data-bounty-close disabled>Continuer</button><button type="button" data-bounty-back hidden>← Retour aux paramètres</button></section></div>
    <div class="bpt484-head"><div class="bpt484-brand">BPT</div><div class="bpt484-owner" data-role="owner">Organisateur · —</div><div class="bpt484-head-tools"><button class="bpt484-chat" data-do="chat">Chat</button><div class="bpt484-part" data-role="part">Partie n°—</div></div></div>
    <section class="bpt-pregame" data-role="pregame" hidden aria-label="Pronos avant la partie"><div class="bpt-pregame-inner"><header><b>BPT</b><span data-role="pregamecount"></span></header><div class="bpt-pregame-heading bpt-pregame-bets-heading"><div class="bpt-stage-chip">Étape 3 / 4</div><small>AVANT LE LANCEMENT</small><h2>🔮 Vos pronos</h2><p>Choisissez éventuellement un vainqueur et un 1er éliminé : sans argent, enregistré dès le choix.</p></div><section class="bpt-predictions" data-role="predictions" aria-label="Pronostics"></section><footer><span data-role="pregamestatus"></span><div class="bpt-pregame-buttons"><button type="button" data-do="back-pregame">← Retour aux paramètres</button><button type="button" data-do="launch-pregame">▶ Révéler le type de bounty</button></div></footer></div></section>
    <section class="bpt484-takeover-request" data-role="takeoverrequest" role="alert" hidden><strong>DEMANDE DE REPRISE</strong><p data-role="takeoverrequesttext"></p><div><button type="button" data-do="approve-takeover">Accepter</button><button type="button" data-do="reject-takeover">Refuser</button></div></section>
    <div class="bpt484-special-hud" data-role="specialhud"><div class="bpt484-timebank-player" data-role="timebankplayer"></div><div class="bpt484-timebank-count" data-role="timebankcount"></div><div class="bpt484-timebank-meta" data-role="timebankmeta"></div><button data-timebank-stop>Décision prise</button></div>
    <div class="bpt484-main">
      <section class="bpt484-stage">
        <div class="bpt484-clock" data-action="chrono" role="button" tabindex="0" aria-label="Réglages du chrono"><span class="bpt484-clock-settings" aria-hidden="true">☷</span><div class="bpt484-pause-badge" data-role="pausebadge" hidden>⏸ EN PAUSE</div><div class="bpt484-value" data-role="timer">00:00</div><div class="bpt484-progress" aria-hidden="true"><span data-role="progressfill"></span></div></div>
        <div class="bpt484-blinds" data-action="blinds"><div class="bpt484-value" data-role="blinds">—</div></div>
        <div class="bpt484-next">Prochain · <strong data-role="next">—</strong></div>
      </section>
      <div class="bpt484-right">
        <div class="bpt484-kpis">
          <section class="bpt484-card bpt484-players" data-action="players"><div class="bpt484-card-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="7"/><circle cx="11" cy="19" r="5"/><circle cx="37" cy="19" r="5"/><path d="M13 38v-5c0-7 5-11 11-11s11 4 11 11v5"/><path d="M3 37v-5c0-5 3-8 8-8 2 0 4 .6 5.5 1.8"/><path d="M45 37v-5c0-5-3-8-8-8-2 0-4 .6-5.5 1.8"/></svg></div><div class="bpt484-label">Joueurs</div><div class="bpt484-value" data-role="players">0</div><div class="bpt484-sub" data-role="playerssub">restants</div><div class="bpt484-leaders" data-role="stackleaders" hidden></div></section>
          <section class="bpt484-card bpt484-stack" data-action="stack"><div class="bpt484-card-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><ellipse cx="24" cy="12" rx="14" ry="6"/><path d="M10 12v7c0 3 6 6 14 6s14-3 14-6v-7"/><path d="M10 20v7c0 3 6 6 14 6s14-3 14-6v-7"/><path d="M10 28v7c0 3 6 6 14 6s14-3 14-6v-7"/></svg></div><div class="bpt484-label">Tapis moyen</div><div class="bpt484-value bpt484-stack-values"><span data-role="avgchips">0</span><small data-role="avgbb">0 BB</small></div></section>
        </div>
        <section class="bpt484-info" data-action="timing">
          <div class="bpt484-info-line"><div class="bpt484-info-icon">⚙</div><div class="bpt484-info-copy">Structure · <strong class="bpt484-teal" data-role="mode">Classique</strong></div><div></div></div>
          <div class="bpt484-info-line"><div class="bpt484-info-icon">◷</div><div class="bpt484-info-copy">Niveaux de <strong data-role="blinddur">— min</strong></div><div class="bpt484-level-inline">Niveau <span data-role="level">— / 25</span></div></div>
          <div class="bpt484-sep"></div>
          <div class="bpt484-timing"><div class="bpt484-info-icon">◴</div><div class="bpt484-timing-copy"><div class="bpt484-label">Temps écoulé</div><div class="bpt484-value" data-role="elapsed">0 min</div><div class="bpt484-pace-line">Fin estimée · <strong class="bpt484-teal" data-role="finish">—</strong> · <strong class="bpt484-delta" data-role="delta">—</strong></div></div></div>
        </section>
      </div>
    </div>
    <div class="bpt484-actions">
      <button class="bpt484-pause" data-do="pause">Pause</button><button class="bpt484-out" data-do="out">Sortir un joueur</button><button class="bpt484-follow" data-menu-toggle="follow" aria-expanded="false">Suivi de partie</button><button class="bpt484-tools" data-menu-toggle="tools" aria-expanded="false">Outils</button><button class="bpt484-takeover" data-do="takeover">Demander la reprise</button>
      <div class="bpt484-action-menu" data-menu-panel="follow" hidden><button class="bpt484-enjeux" data-do="enjeux">🏆 Enjeux de la partie</button><button class="bpt484-bets" data-do="bets">🔮 Pronos de la table</button><button class="bpt484-personal" data-do="personal-bounty">🎯 Bounty</button><button class="bpt484-live-ranking" data-do="live-ranking">📊 Classement en direct</button><button class="bpt484-stacks" data-do="stacks">🪙 Suivi des stacks</button></div>
      <div class="bpt484-action-menu" data-menu-panel="tools" hidden><button data-do="timer">⏱ Timer de réflexion</button><button data-do="odds">🧮 Calcul de cotes</button><button type="button" class="bpt-stack-open">🪙 Comptage stack</button><button data-do="tv-link">📺 Écran TV</button><button data-do="hide-live">👁 Masquer le Live</button><button class="bpt484-end" data-do="end">⏹ Terminer le Live</button></div>
    </div>
  </div>`}
  function install(){
    if(!$('bpt-predictions-style')){const style=document.createElement('style');style.id='bpt-predictions-style';style.textContent=`
      .bpt-predictions{margin:18px auto 0;max-width:760px;padding:16px;border:1px solid rgba(42,201,194,.35);border-radius:16px;background:rgba(8,30,25,.72);color:#f6faf7}.bpt-predictions h3{margin:0 0 5px;font-size:18px}.bpt-prediction-note,.bpt-prediction-wait{margin:0 0 12px;color:#b9cec5;font-size:12px}.bpt-prediction-card{padding:11px 0;border-top:1px solid rgba(255,255,255,.12)}.bpt-prediction-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.bpt-prediction-head span{color:#f0cf79;font-weight:900}.bpt-prediction-choices{display:block}.bpt-prediction-select{width:100%;min-height:48px;padding:10px 40px 10px 13px;border:1px solid #3a5b4f;border-radius:10px;background:#142c24;color:#edf8f2;font-size:15px;font-weight:700}.bpt-prediction-select:focus{outline:2px solid #2ac9c2;outline-offset:1px}.bpt-prediction-select:disabled{opacity:.78}.bpt-prediction-footer{position:sticky;bottom:8px;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;padding:12px;border:1px solid rgba(225,185,87,.65);border-radius:12px;background:#263f35;box-shadow:0 4px 16px rgba(0,0,0,.35)}.bpt-prediction-status{font-size:12px;color:#e6f1eb}.bpt-prediction-confirm{border:0;border-radius:10px;padding:13px 18px;background:#e1b957;color:#1a251e;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25)}.bpt-prediction-confirm:disabled{opacity:.75;cursor:default;background:#5c806f;color:#eff8f2;box-shadow:none}.bpt-prediction-progress{display:block;margin-top:9px;color:#91aca0}@media(max-width:700px){.bpt-predictions{padding:12px}.bpt-prediction-footer{align-items:stretch;flex-direction:column}.bpt-prediction-confirm{width:100%;min-height:48px}}
    `;document.head.append(style)}
    const shell=document.querySelector('#live3Game .b466-shell');if(shell&&!shell.querySelector('.bpt484-live'))shell.insertAdjacentHTML('afterbegin',makeMarkup(false));
    const fsShell=document.querySelector('#live3Fullscreen .b466-fs-shell');if(fsShell&&!fsShell.querySelector('.bpt484-live'))fsShell.insertAdjacentHTML('afterbegin',makeMarkup(true));
    document.querySelectorAll('.bpt484-live').forEach(root=>{
      if(root.dataset.bound)return;root.dataset.bound='1';
      root.addEventListener('click',e=>{
        const spectator=!api()?.isOwner?.();
        const toggle=e.target.closest('[data-menu-toggle]');
        if(toggle){if(!spectator||toggle.dataset.menuToggle==='follow'||toggle.dataset.menuToggle==='tools')toggleActionMenu(root,toggle);return;}
        if(e.target.closest('[data-timebank-stop]')){if(!spectator)api()?.stopReflectionTimer?.();return;}
        const a=e.target.closest('[data-action]');if(a){closeActionMenus();info(a.dataset.action);return;}
        const bet=e.target.closest('[data-bet-action]');if(bet&&bet.tagName!=='SELECT'){handleBetAction(bet);return;}
        const b=e.target.closest('[data-do]');if(b){
          if(spectator&&!['takeover','chat','enjeux','personal-bounty','live-ranking','stacks','odds','bets','hide-live','tv-link'].includes(b.dataset.do))return;
          closeActionMenus();doit(b.dataset.do,root.dataset.fs==='1');
        }
      });
      root.addEventListener('change',e=>{const bet=e.target.closest('[data-bet-action="pick"]');if(bet)handleBetAction(bet);});
      root.addEventListener('keydown',e=>{const a=e.target.closest('[data-action="chrono"]');if(a&&(e.key==='Enter'||e.key===' ')){e.preventDefault();closeActionMenus();info('chrono');}});
    });
    if(!window.__bptLiveMenusBound){
      window.__bptLiveMenusBound=true;
      document.addEventListener('click',e=>{if(!e.target.closest('.bpt484-actions'))closeActionMenus();});
      document.addEventListener('keydown',e=>{if(e.key==='Escape')closeActionMenus(true);});
    }
    ensureModal();enforceNav();sync();
  }
  function closeActionMenus(restoreFocus=false){
    document.querySelectorAll('.bpt484-action-menu').forEach(panel=>panel.hidden=true);
    document.querySelectorAll('[data-menu-toggle][aria-expanded="true"]').forEach(button=>{button.setAttribute('aria-expanded','false');if(restoreFocus)button.focus();});
  }
  function toggleActionMenu(root,button){
    const expanded=button.getAttribute('aria-expanded')==='true';closeActionMenus();if(expanded)return;
    const panel=root.querySelector('[data-menu-panel="'+button.dataset.menuToggle+'"]');if(!panel)return;
    panel.hidden=false;button.setAttribute('aria-expanded','true');
    const bar=root.querySelector('.bpt484-actions');
    panel.style.right=Math.max(0,Math.min(bar.clientWidth-panel.offsetWidth,bar.clientWidth-button.offsetLeft-button.offsetWidth))+'px';
    panel.querySelector('button:not([hidden])')?.focus();
  }
  function openPersonalBounty(){
    open('🎯 Bounty · défi secret de la partie','<div id="bpt484PersonalBounty"></div>');refreshPersonalBounty();
  }
  function refreshPersonalBounty(){
    const host=$('bpt484PersonalBounty');if(!host||!$('bpt484Modal')?.classList.contains('open'))return;
    const st=state(),identity=api()?.getIdentityName?.()||'',contracts=Array.isArray(st?.personalBounties)?st.personalBounties:[];
    const finished=!!st?.finishedAt;
    const visible=finished?contracts:contracts.filter(c=>c.hunter===identity);
    const common=st?.bountyMode==='common'||(!contracts.length&&!!st?.mysteryBountyName);
    const mine=contracts.find(c=>c.hunter===identity),unlocked=finished||!!(identity&&api()?.getVerifiedIdentityName?.()===identity);
    const key=JSON.stringify({visible:visible.map(c=>({hunter:c.hunter,status:c.status,title:unlocked?c.title:'',text:unlocked?c.text:'',target:unlocked?c.target:''})),unlocked,owner:!!api()?.isOwner?.(),finished,identity,common,revealed:st?.mysteryBountyRevealed,name:st?.mysteryBountyRevealed?st?.mysteryBountyName:''});if(host.dataset.content===key)return;host.dataset.content=key;host.replaceChildren();
    const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;host.append(e);return e};
    if(common){add('strong',st.mysteryBountyRevealed?'🎯 Bounty commun : '+st.mysteryBountyName:'🎯 Bounty commun secret');add('p',st.mysteryBountyRevealed?(st.mysteryBountyHunter?'Éliminé par '+st.mysteryBountyHunter+'.':'Le bounty a survécu à la partie.'):'Une cible mystère est partagée par toute la table. Son identité sera révélée à son élimination ou à la fin de la partie.');return;}
    if(!contracts.length){add('p','Les bountys personnels sont disponibles pour les parties créées avec cette version.');return;}
    if(!visible.length){add('p','Aucun contrat pour votre identité : '+(identity||'non identifiée')+'. Les contrats sont réservés aux joueurs inscrits.');return;}
    if(!unlocked){
      add('p','Connectez-vous avec le code secret de votre profil pour consulter votre bounty individuel.');return;
    }
    if(!finished){add('p','Votre bounty individuel est une mission secrète, révélée à sa réussite.');}
    for(const contract of visible){
      const row=document.createElement('article');row.className='bpt-objective-row';
      const name=document.createElement('strong'),status=document.createElement('span'),text=document.createElement('p');
      name.textContent=(finished?contract.hunter+' · ':'')+(contract.icon||'🎯')+' '+(contract.title||'Cible secrète');
      status.className='bpt-objective-status';status.textContent=contract.status==='completed'?'✓ Bounty individuel réussi':contract.status==='failed'?'Bounty individuel manqué':'Bounty individuel en cours';
      text.textContent=contract.text||'Éliminer '+contract.target+' vous-même.';
      row.append(name,status,text);host.append(row);
    }
    if(!finished)add('p','Un bounty individuel tiré au sort par joueur. Sa réussite est révélée à la table. Les points du championnat restent inchangés.');
  }
  function calculateLiveRanking(st,history,award){
    const players=Array.isArray(st?.players)?st.players:[],n=players.length;
    if(!n)return null;
    const rows=(history||[]).filter(r=>!(Number(r.gameStartedAt)>0&&Number(r.gameStartedAt)===Number(st.startedAt)));
    const historical=new Map();
    for(const row of rows){
      if(!historical.has(row.player))historical.set(row.player,{name:row.player,points:0,games:new Set()});
      const p=historical.get(row.player);p.points+=Number(row.points)||0;p.games.add(row.game);
    }
    const source=Array.isArray(st.preGameRanking)?st.preGameRanking:[...historical.values()].map(p=>({name:p.name,points:p.points,gamesCount:p.games.size}));
    const base=new Map(source.map(p=>[p.name,{name:p.name,points:Number(p.points)||0,games:Number.isFinite(Number(p.gamesCount))?Number(p.gamesCount):historical.get(p.name)?.games.size||0}]));
    for(const p of players)if(!base.has(p.name))base.set(p.name,{name:p.name,points:0,games:0});
    const compare=(a,b)=>b.points-a.points||(b.games?b.points/b.games:0)-(a.games?a.points/a.games:0)||a.name.localeCompare(b.name,'fr');
    const before=new Map([...base.values()].filter(p=>p.games>0).sort(compare).map((p,i)=>[p.name,i+1]));
    const live=new Map(players.map(p=>[p.name,p])),active=players.filter(p=>p.status==='in'&&!Number(p.place)),m=active.length;
    const fixed=players.filter(p=>Number(p.place)>0),fixedPlaces=fixed.map(p=>Number(p.place));
    if(fixed.length+active.length!==n||new Set(fixedPlaces).size!==fixedPlaces.length||fixedPlaces.some(p=>!Number.isInteger(p)||p<=m||p>n))return null;
    const awards=Array.from({length:n},(_,i)=>Number(award(i+1,n))||0);
    const outcome=(name,place)=>{const p=base.get(name);return {name,points:p.points+(place?awards[place-1]:0),games:p.games+(live.has(name)?1:0)}};
    // Classement actualisé : les joueurs éliminés ont déjà sécurisé leurs
    // points, les joueurs encore en jeu conservent provisoirement leur score.
    const currentRanking=new Map([...base.values()].map(p=>{
      const livePlayer=live.get(p.name),place=Number(livePlayer?.place)||0;
      return {name:p.name,points:p.points+(place?awards[place-1]:0),games:p.games+(livePlayer?1:0)};
    }).sort(compare).map((p,i)=>[p.name,i+1]));
    const slots=Array.from({length:m},(_,i)=>i+1);
    // Une place finale ne peut appartenir qu'à un joueur : les appariements
    // calculent les bornes exactes sans énumérer toutes les permutations.
    function maxMatching(others,remaining,target,wantAbove){
      const assigned=new Map();
      function visit(name,seen){
        for(const slot of remaining){
          if(seen.has(slot)||(compare(outcome(name,slot),target)<0)!==wantAbove)continue;
          seen.add(slot);
          if(!assigned.has(slot)||visit(assigned.get(slot),seen)){assigned.set(slot,name);return true;}
        }
        return false;
      }
      let count=0;for(const name of others)if(visit(name,new Set()))count++;
      return count;
    }
    const projections=[...base.keys()].map(name=>{
      const player=live.get(name),inPlay=active.some(p=>p.name===name),possible=inPlay?slots:[Number(player?.place)||0];
      let best=Infinity,worst=0,minPoints=Infinity,maxPoints=-Infinity;
      for(const place of possible){
        const target=outcome(name,place),others=active.filter(p=>p.name!==name).map(p=>p.name),remaining=inPlay?slots.filter(p=>p!==place):slots;
        const fixedAbove=[...base.keys()].filter(other=>other!==name&&!others.includes(other)&&compare(outcome(other,Number(live.get(other)?.place)||0),target)<0).length;
        best=Math.min(best,1+fixedAbove+others.length-maxMatching(others,remaining,target,false));
        worst=Math.max(worst,1+fixedAbove+maxMatching(others,remaining,target,true));
        minPoints=Math.min(minPoints,target.points);maxPoints=Math.max(maxPoints,target.points);
      }
      return {name,before:before.get(name)||null,current:currentRanking.get(name)||null,best,worst,minPoints,maxPoints,status:!player?'Absent':inPlay?'En jeu':player.status==='winner'?'Vainqueur':'Éliminé',fixedPoints:!inPlay};
    });
    projections.sort((a,b)=>(a.before||Infinity)-(b.before||Infinity)||a.name.localeCompare(b.name,'fr'));
    return {rows:projections,scoreless:awards.every(p=>p===0),finished:!!st.finishedAt};
  }
  function openLiveRanking(){
    open('Classement en direct','<div id="bpt484LiveRanking"></div><div class="bpt484-btnrow"><button id="bpt484RankingBack">Retour au live</button></div>');
    $('bpt484RankingBack').onclick=closeModal;refreshLiveRanking();
  }
  function refreshLiveRanking(){
    const host=$('bpt484LiveRanking');if(!host||!$('bpt484Modal')?.classList.contains('open'))return;
    const st=state();if(!st?.startedAt){host.textContent='Le classement en direct sera disponible au lancement de la partie.';return;}
    const key=JSON.stringify([st.startedAt,st.finishedAt,st.preGameRanking,(st.players||[]).map(p=>[p.name,p.status,p.place]),db.history.map(r=>[r.player,r.game,r.points,r.gameStartedAt]),bptGetPointsTable()]);
    if(host.dataset.content===key)return;host.dataset.content=key;host.replaceChildren();
    const data=calculateLiveRanking(st,db.history,pointsFor);
    if(!data){host.textContent='Les positions seront affichées dès que les places des joueurs auront été synchronisées.';return;}
    const add=(parent,tag,text,className)=>{const e=document.createElement(tag);if(className)e.className=className;e.textContent=text;parent.append(e);return e};
    const ordinal=n=>n===1?'1er':n+'e';
    add(host,'p',data.finished?'CHAMPIONNAT · CLASSEMENT FINAL':'CHAMPIONNAT · POSITIONS POSSIBLES','bpt-ranking-subtitle');
    const table=document.createElement('table');table.className='bpt-ranking-table';host.append(table);
    const thead=document.createElement('thead'),head=document.createElement('tr');table.append(thead);thead.append(head);
    for(const label of ['Joueur','Avant','Actuelle',data.finished?'Après':'Possible']){const th=add(head,'th',label);th.scope='col';}
    const tbody=document.createElement('tbody');table.append(tbody);
    for(const p of data.rows){
      const row=document.createElement('tr');tbody.append(row);
      const name=add(row,'td','');add(name,'b',p.name);
      const status=p.status+(p.status==='Éliminé'?' · points fixés':'');add(name,'small',status,p.status==='En jeu'?'is-ahead':'');
      add(name,'small',(p.minPoints===p.maxPoints?fmt(p.minPoints):fmt(p.minPoints)+'–'+fmt(p.maxPoints))+' pts');
      add(row,'td',p.before?ordinal(p.before):'—');
      add(row,'td',p.current?ordinal(p.current):'—');
      const projected=add(row,'td','');add(projected,'b',p.best===p.worst?ordinal(p.best):ordinal(p.best)+'–'+ordinal(p.worst));
      if(p.before){
        const up=Math.max(0,p.before-p.best),down=Math.max(0,p.worst-p.before);
        if(up)add(projected,'small','↑ '+(p.best===p.worst?'':'jusqu’à ')+up+' place'+(up>1?'s':''),'is-ahead');
        if(down)add(projected,'small','↓ '+(p.best===p.worst?'':'jusqu’à ')+down+' place'+(down>1?'s':''),'is-behind');
      }
    }
    if(data.scoreless)add(host,'p','Cette partie n’attribue aucun point au championnat.','bpt-ranking-note');
    add(host,'p',data.finished?'Les résultats de la partie sont inclus une seule fois.':'Les points des joueurs éliminés sont fixés. Leur position dépend encore des résultats des joueurs en jeu.','bpt-ranking-note');
  }
  function openLiveObjectives(){
    open('🎯 Les enjeux de la partie','<p>Des objectifs liés à cette table et à votre histoire : classement, rivalités et records. Les badges du palmarès se débloquent séparément.</p><div id="bpt484ObjectivesList"></div>');refreshLiveObjectives();
  }
  function refreshLiveObjectives(){
    const host=$('bpt484ObjectivesList');if(!host||!$('bpt484Modal')?.classList.contains('open'))return;
    const st=state(),entries=Array.isArray(st?.preGameBriefing)?st.preGameBriefing:[];
    const key=JSON.stringify(entries);if(host.dataset.content===key)return;host.dataset.content=key;host.replaceChildren();
    if(!entries.length){host.textContent='Aucun enjeu enregistré pour cette partie.';return;}
    for(const entry of entries){
      const row=document.createElement('article');row.className='bpt-objective-row'+(entry.completed?' is-completed':'');
      const name=document.createElement('strong'),status=document.createElement('span'),text=document.createElement('p');
      name.textContent=(entry.icon||'🎯')+' '+entry.name+' · '+entry.title;
      status.textContent=entry.completed?'✓ Réalisé':entry.objective?'En cours':'À suivre';
      status.className='bpt-objective-status';text.textContent=entry.completed&&entry.resultText?entry.resultText:entry.text;row.append(name,status,text);host.append(row);
    }
  }
  // 10.4.187 — Pronos de la table (sans argent) : ✓ / ✕ dès que le résultat est connu.
  function openLiveBets(){
    const st=state(),players=Array.isArray(st?.players)?st.players:[],bets=st?.betting?.bets||{};
    const winner=players.find(p=>Number(p.place)===1)?.name||'',outs=players.filter(p=>Number(p.place)>0).sort((a,b)=>Number(b.place)-Number(a.place)),first=outs.length&&outs[0].status!=='winner'?outs[0].name:'';
    const B=window.BPTBetting,odds=st?.betting?.odds||{},F=v=>B?.fmtPts?B.fmtPts(v):String(v);
    // 10.4.190 — cote du prono affichée ; réussi → + cote en points
    const mark=(pick,actual,bet,type)=>{if(!pick)return '—';const o=B?.oddOf?.(bet,type,odds)||0,pts=B?.pronoPoints?B.pronoPoints(bet,type,odds):(type==='winner'?3:2);
      return esc(pick)+(o?` <small>cote ${F(o)}</small>`:'')+(actual?(pick===actual?` <small class="is-hit">✓ +${F(pts)} pts</small>`:' <small class="is-miss">✕</small>'):'');};
    const names=[...new Set([...players.map(p=>p.name),...Object.keys(bets)])];
    const rows=names.map(name=>{const b=bets[name]||{};return {name,bet:b,winner:b.confirmed?b.winner:'',first:b.confirmed?b.firstEliminated:''};}).filter(r=>r.winner||r.first);
    const table=rows.map(r=>`<div class="bpt-live-bet-grid-row"><strong>${esc(r.name)}</strong><span>${mark(r.winner,winner,r.bet,'winner')}</span><span>${mark(r.first,first,r.bet,'firstEliminated')}</span></div>`).join('');
    open('🔮 Pronos de la table',`<div class="bpt-live-bets-head"><span>${rows.length} pronostiqueur${rows.length>1?'s':''}</span><strong>Prono réussi = autant de points que la cote</strong></div><div class="bpt-live-bets-table"><div class="bpt-live-bet-grid-row bpt-live-bet-grid-head"><b>Joueur</b><b>Vainqueur</b><b>1er éliminé</b></div>${table||'<p>Aucun prono pour cette partie.</p>'}</div><p class="bpt-live-bets-note">Sans argent : les points vont au classement des pronostiqueurs de la saison.</p>`);
  }
  function ensureModal(){if($('bpt484Modal'))return;document.body.insertAdjacentHTML('beforeend','<div id="bpt484Modal" class="bpt484-modal"><div id="bpt484Dialog" class="bpt484-dialog"></div></div>');$('bpt484Modal').onclick=e=>{if(e.target===$('bpt484Modal'))closeModal()}}
  function closeModal(){$('bpt484Modal')?.classList.remove('open')}
  function open(title,body){closeActionMenus();ensureModal();$('bpt484Dialog').dataset.panel='';$('bpt484Dialog').onclick=null;$('bpt484Dialog').innerHTML=`<button class="bpt484-close" data-modal-close>×</button><h2>${title}</h2>${body}`;$('bpt484Modal').classList.add('open');$('bpt484Dialog').querySelector('[data-modal-close]')?.addEventListener('click',closeModal)}
  // 10.4.173 — Écran TV : lien à copier et à ouvrir sur la TV (ou le PC branché dessus). Affichage en lecture seule.
  function openTvLink(){
    const link=window.BPTTv?.link?.()||(location.origin+location.pathname+'?tv=1');
    open('📺 Écran TV',`<p style="margin:0 0 12px;line-height:1.45">Ouvre ce lien sur la TV, le PC branché dessus ou une tablette : le Live s’y affiche en grand, en <b>lecture seule</b> (aucun bouton, aucune action possible).</p>
      <div class="bpt-tv-linkbox"><input type="text" readonly value="${esc(link)}" aria-label="Lien écran TV" data-tv-input><button type="button" data-tv-copy>Copier le lien</button></div>
      <p class="bpt-tv-linkmsg" data-tv-msg aria-live="polite"></p>
      <ul class="bpt-tv-tips"><li>Le même lien sert pour toutes les parties : sans Live en cours, la TV attend et affiche le prochain dès son lancement.</li><li>Un clic (ou OK sur la télécommande) passe en plein écran ; l’écran reste allumé.</li><li>Pour en sortir, ouvre le site sans « ?tv=1 ».</li></ul>`);
    const d=$('bpt484Dialog'),input=d.querySelector('[data-tv-input]'),msg=d.querySelector('[data-tv-msg]');
    input?.addEventListener('focus',()=>input.select());
    d.querySelector('[data-tv-copy]')?.addEventListener('click',async()=>{
      let ok=false;try{await navigator.clipboard.writeText(link);ok=true;}catch(_e){}
      if(!ok){try{input.select();ok=document.execCommand('copy');}catch(_e){}}
      setText(msg,ok?'✓ Lien copié : colle-le dans le navigateur de la TV ou envoie-le par message.':'Copie impossible ici : sélectionne le lien et copie-le à la main.');
    });
  }
  async function doit(a,fs){
    const x=api();
    try{
      if(a==='pause')await x?.toggleStartPause?.();
      else if(a==='launch-pregame')await x?.launchPreGame?.();
      else if(a==='back-pregame')await x?.returnToPreGameSettings?.();
      else if(a==='out')x?.openElim?.();
      else if(a==='timer')openReflectionTimerPicker();
      else if(a==='enjeux')openLiveObjectives();
      else if(a==='bets')openLiveBets();
      else if(a==='live-ranking')openLiveRanking();
      else if(a==='stacks')openStackTracking();
      else if(a==='personal-bounty')openPersonalBounty();
      else if(a==='chat')$('live3ChatBtn')?.click();
      else if(a==='odds')$('live3OddsBtn')?.click();
      else if(a==='tv-link')openTvLink();
      else if(a==='hide-live'){$('live3QuitViewBtn')?.click();}
      else if(a==='takeover')await x?.requestTakeover?.();
      else if(a==='approve-takeover')await x?.approveTakeover?.();
      else if(a==='reject-takeover')await x?.rejectTakeover?.();
      else if(a==='end')await x?.endLive?.();
    }catch(e){console.error('BPT action',a,e)}
    setTimeout(sync,80);
  }
  function openReflectionTimerPicker(){
    const st=state();if(!st)return;
    const ps=(Array.isArray(st.players)?st.players:[]).filter(p=>p.status==='in'||p.status==='winner');
    const usage=st.reflectionTimers||{};
    const options=ps.map(p=>{const used=Math.max(0,Number(usage[p.name]?.used||0));const left=Math.max(0,2-used);return `<option value="${esc(p.name)}" ${left<=0?'disabled':''}>${esc(p.name)} — ${left} timer${left>1?'s':''} disponible${left>1?'s':''}</option>`}).join('');
    open('Timer de réflexion',`<p style="color:#9fb4af">Chaque joueur dispose de 2 timers de 2 minutes par partie.</p><div class="bpt484-field"><label>Joueur</label><select id="bpt484TimerPlayer">${options}</select></div><div class="bpt484-btnrow"><button data-start-reflection>Prendre un timer de 2 min</button></div>`);
    $('bpt484Dialog').querySelector('[data-start-reflection]')?.addEventListener('click',async()=>{const name=$('bpt484TimerPlayer')?.value||'';if(!name)return;const ok=await api()?.startReflectionTimer?.(name);if(ok===false)alert('Ce joueur ne dispose plus de timer ou un timer est déjà actif.');closeModal();setTimeout(sync,80);});
  }
  function actionFeedback(kind,text){
    const selector=(kind==='level')?'.bpt484-blinds':'.bpt484-clock';
    document.querySelectorAll('.bpt484-live').forEach(root=>{
      const card=root.querySelector(selector);if(!card)return;
      card.classList.remove('bpt484-feedback-pulse');
      card.querySelector('.bpt484-action-feedback')?.remove();
      void card.offsetWidth;
      card.classList.add('bpt484-feedback-pulse');
      const badge=document.createElement('div');
      badge.className='bpt484-action-feedback';badge.textContent=text;card.appendChild(badge);
      if(kind==='level'){
        const levelMini=root.querySelector('.bpt484-level-inline');
        if(levelMini){levelMini.classList.remove('bpt484-level-pulse');void levelMini.offsetWidth;levelMini.classList.add('bpt484-level-pulse');setTimeout(()=>levelMini.classList.remove('bpt484-level-pulse'),1100)}
      }
      setTimeout(()=>{badge.remove();card.classList.remove('bpt484-feedback-pulse')},1100);
    });
  }
  async function actionDirect(kind){
    const x=api();if(!x||!x.isOwner?.())return;
    const beforeLevel=Math.max(1,(Number(state()?.levelIndex)||0)+1);
    if(['minus','plus','prev','next'].includes(kind))closeModal();
    if(kind==='minus'){await x.adjustMinute?.(-60);sync();actionFeedback('timer','−1 min');return;}
    if(kind==='plus'){await x.adjustMinute?.(60);sync();actionFeedback('timer','+1 min');return;}
    if(kind==='prev'){await x.changeLevel?.(-1);sync();const after=Math.max(1,(Number(state()?.levelIndex)||0)+1);actionFeedback('level',`Niveau ${beforeLevel} → ${after}`);return;}
    if(kind==='next'){await x.changeLevel?.(1);sync();const after=Math.max(1,(Number(state()?.levelIndex)||0)+1);actionFeedback('level',`Niveau ${beforeLevel} → ${after}`);return;}
    if(kind==='pause')await x.toggleStartPause?.();
    setTimeout(sync,60);
  }
  function refreshPlayerStacks(){
    const dialog=$('bpt484Dialog'),modal=$('bpt484Modal');
    if(!dialog||dialog.dataset.panel!=='players'||!modal?.classList.contains('open'))return;
    const oldScroll=dialog.scrollTop;
    info('players');
    const next=$('bpt484Dialog');if(next)next.scrollTop=oldScroll;
  }
  document.addEventListener('bpt-stack-records-updated',refreshPlayerStacks);
  // 10.4.154 — évolution du stack d'un joueur (clic dans Joueurs) : courbe + relevés, mise à jour en temps réel.
  // 10.4.155 — ligne de temps de la partie (temps de jeu, pauses exclues) découpée en intervalles de niveau.
  // Bornes réelles : début du niveau en cours = maintenant − temps déjà joué dans ce niveau ; niveaux précédents
  // reconstitués à rebours avec leur durée (un niveau passé à la main avant la fin reste approché).
  function liveElapsedSec(st){const base=Math.max(0,Number(st?.elapsedSec)||0);
    return st?.running&&st?.runStartedAt?base+Math.max(0,Math.floor((Date.now()-Number(st.runStartedAt))/1000)):base;}
  function levelTimeline(st){
    if(!st?.startedAt)return null;
    const idx=Math.max(0,Number(st.levelIndex)||0),now=liveElapsedSec(st);
    const dur=i=>Math.max(60,Number(st.levels?.[i]?.durationSec)||1200);
    const remain=st.running&&st.deadline?Math.max(0,(Number(st.deadline)-Date.now())/1000):Math.max(0,Number(st.remainingSec)||0);
    const bands=[];let to=now,from=Math.max(0,now-Math.max(0,dur(idx)-remain));
    for(let i=idx;i>=0;i--){
      if(i<idx){to=from;from=Math.max(0,to-dur(i));}
      if(i===0||from<=0){bands.unshift({level:i+1,from:0,to});break;}
      bands.unshift({level:i+1,from,to});
    }
    return now>0?{now,bands}:null;
  }
  function gameClock(sec){const m=Math.round(sec/60),h=Math.floor(m/60),r=m%60;return h?`${h}h${r?String(r).padStart(2,'0'):''}`:`${r} min`;}
  function stackCurve(points,tl){
    const W=320,H=172,L=8,R=8,T=18,B=18,bottom=H-B;
    if(!points.length||(!tl&&points.length<2))return '';
    const band=lv=>tl?.bands.find(b=>b.level===lv);
    const pts=points.map(p=>{const b=band(p.level);let x=Number.isFinite(p.x)?p.x:(b?b.from:0);if(b)x=Math.min(Math.max(x,b.from),b.to);return {...p,x};});
    const x0=tl?0:Math.min(...pts.map(p=>p.x)),x1=Math.max(tl?tl.now:0,...pts.map(p=>p.x),x0+1);
    const ymax=Math.max(...pts.map(p=>p.y))*1.1||1;
    const px=x=>L+(x-x0)/(x1-x0)*(W-L-R),py=y=>T+(1-y/ymax)*(bottom-T),f=n=>n.toFixed(1);
    let bg='';
    if(tl){
      const cur=tl.bands[tl.bands.length-1]?.level;
      bg=tl.bands.map((b,i)=>{const a=px(b.from),z=px(b.to),w=z-a;
        const lab=(w>=15||b.level===cur)?`<text class="lvl${b.level===cur?' cur':''}" x="${f(a+w/2)}" y="12" text-anchor="middle">N${b.level}</text>`:'';
        return `<rect class="band${i%2?' alt':''}${b.level===cur?' cur':''}" x="${f(a)}" y="${T}" width="${f(Math.max(0,w))}" height="${bottom-T}"/>${i?`<line class="sep" x1="${f(a)}" x2="${f(a)}" y1="${T}" y2="${bottom}"/>`:''}${lab}`;}).join('');
      const span=x1-x0,step=[900,1800,3600,7200,10800,14400].find(s=>span/s<=6)||21600;
      for(let t=0;t<=x1+1;t+=step)bg+=`<text class="time" x="${f(px(t))}" y="${H-4}" text-anchor="${t===0?'start':'middle'}">${gameClock(t)}</text>`;
    }
    const d=pts.map((p,i)=>(i?'L':'M')+f(px(p.x))+' '+f(py(p.y))).join(' ');
    const area=pts.length>1?`<path d="${d} L${f(px(pts[pts.length-1].x))} ${bottom} L${f(px(pts[0].x))} ${bottom} Z" class="area"/>`:'';
    const dots=pts.map(p=>`<circle cx="${f(px(p.x))}" cy="${f(py(p.y))}" r="3.5"><title>N${p.level} · ${gameClock(p.x)} de jeu · ${fmt(p.y)}</title></circle>`).join('');
    return `<svg class="bpt484-stack-curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du stack sur la durée de la partie, par niveau">${bg}<line x1="${L}" x2="${W-R}" y1="${bottom}" y2="${bottom}" class="axis"/>${area}${pts.length>1?`<path d="${d}" class="line"/>`:''}${dots}</svg>`;
  }
  function stackEvolution(name){
    const store=window.BPTStackSync,hist=(store?.getHistory?.(name)||[]).slice().reverse();
    const st=state(),bb=blindAt(Number(st?.levelIndex)||0).bb;
    if(!hist.length){openStackTracking();return;}
    const points=hist.map(r=>({x:r.elapsedSec==null||!Number.isFinite(Number(r.elapsedSec))?NaN:Number(r.elapsedSec),y:Number(r.total)||0,level:Number(r.level)||0}));
    const first=hist[0],last=hist[hist.length-1],diff=(Number(last.total)||0)-(Number(first.total)||0);
    // 10.4.165 — suppression du dernier relevé, seulement sur l'appareil qui l'a saisi (règle Firebase : authorUid = auth.uid)
    // et pour le joueur identifié sur cet appareil (BPTStackSync.remove ne supprime que ses propres relevés).
    let myUid='';try{myUid=window.firebase?.auth?.()?.currentUser?.uid||'';}catch(_e){}
    const sameName=(a,b)=>String(a||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase()===String(b||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
    const canDel=!!(myUid&&last?.id&&last.authorUid===myUid&&typeof store?.remove==='function'&&sameName(store?.identity?.(),name));
    const sign=n=>n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'±0';
    const rows=hist.map((r,i)=>{const prev=i?Number(hist[i-1].total)||0:null,t=Number(r.total)||0,dt=new Date(Number(r.at));
      const hour=Number.isFinite(dt.getTime())?dt.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'—';
      const delta=prev===null?'':`<small class="${t>prev?'up':t<prev?'down':''}">${sign(t-prev)}</small>`;
      const played=r.elapsedSec!=null&&Number.isFinite(Number(r.elapsedSec))?` · ${gameClock(Number(r.elapsedSec))} de jeu`:'';
      return `<div class="bpt484-row"><span>Niveau ${esc(r.level||'—')}${played}<small class="bpt484-stack-hour">${hour}</small></span><b>${fmt(t)}${delta}</b></div>`;}).reverse().join('');
    const summary=`<div class="bpt484-stack-sum"><div><span>Dernier stack</span><b>${fmt(last.total)}</b><small>${esc(ageSince(last.at))}</small></div><div><span>En big blinds</span><b>${bb?fmt((Number(last.total)||0)/bb):'—'} BB</b><small>BB actuelle ${fmt(bb)}</small></div><div><span>Depuis le 1er relevé</span><b class="${diff>0?'up':diff<0?'down':''}">${sign(diff)}</b><small>${hist.length} relevé${hist.length>1?'s':''}</small></div></div>`;
    open(`${esc(name)} · évolution du stack`,`${summary}${stackCurve(points,levelTimeline(st))||'<p class="bpt484-hint">La courbe apparaîtra dès le 2e relevé.</p>'}${rows}<div class="bpt484-btnrow">${canDel?`<button type="button" class="bpt484-danger-action" data-del-last>🗑 Supprimer mon dernier relevé</button>`:''}<button type="button" data-back-stacks>← Suivi des stacks</button></div>`);
    const dlg=$('bpt484Dialog');if(!dlg)return;dlg.dataset.panel='stack';dlg.dataset.stackPlayer=name;
    dlg.querySelector('[data-back-stacks]')?.addEventListener('click',()=>openStackTracking());
    dlg.querySelector('[data-del-last]')?.addEventListener('click',async e=>{
      const b=e.currentTarget; // 10.4.192 — lu AVANT l'attente : après la confirmation (bptAsk), currentTarget vaut null et la suppression échouait
      const prev=hist.length>1?hist[hist.length-2]:null;
      if(!await (window.bptAsk||(m=>Promise.resolve(confirm(m))))(`Supprimer ton dernier relevé (${fmt(last.total)} jetons, niveau ${last.level||'—'}) ?\n${prev?`Ton stack affiché redeviendra ${fmt(prev.total)} (relevé précédent).`:'Tu n’auras plus aucun relevé pour cette partie.'}`))return;
      b.disabled=true;
      try{await store.remove(last.id);}
      catch(err){b.disabled=false;alert('Suppression impossible : '+(err?.message||'connexion indisponible'));}
    });
  }
  // 10.4.161 — Suivi de partie › Suivi des stacks : joueurs en lice classés par stack (dernier relevé), ancienneté du relevé,
  // variation depuis le relevé précédent, équivalent en BB ; éliminés à la suite avec leur dernier stack connu.
  // Un clic sur un joueur ayant des relevés ouvre l'évolution de son stack (courbe + relevés). Mis à jour en temps réel.
  function openStackTracking(){
    const st=state(),ps=Array.isArray(st?.players)?st.players:[];
    const store=window.BPTStackSync;store?.trackSession?.();
    const ss=store?.getStatus?.()||{},bb=blindAt(Number(st?.levelIndex)||0).bb;
    const histOf=n=>ss.loaded?(store?.getHistory?.(n)||[]):[]; // du plus récent au plus ancien
    const sign=n=>n>0?'+'+fmt(n):'−'+fmt(-n);
    const entry=(p,i)=>{const h=histOf(p.name),last=h[0]||null,t=last?Number(last.total):NaN;return {p,i,h,last,t:Number.isFinite(t)&&t>=0?t:null};};
    const byStack=(a,b)=>a.t===null?(b.t===null?a.i-b.i:1):b.t===null?-1:b.t-a.t||a.i-b.i;
    const active=ps.map(entry).filter(x=>x.p.status==='in'||x.p.status==='winner').sort(byStack);
    const outs=ps.map(entry).filter(x=>x.p.status==='out').sort((a,b)=>Number(b.p.outAt||0)-Number(a.p.outAt||0));
    const row=(x,rank)=>{
      const prev=x.h[1]?Number(x.h[1].total):NaN,d=x.t!==null&&Number.isFinite(prev)?x.t-prev:0;
      const trend=d?`<em class="${d>0?'up':'down'}">${d>0?'▲':'▼'} ${sign(d)}</em>`:'';
      const out=x.p.status==='out',lv=Number(x.p.outLevel)||0;
      const meta=out?(lv?`Éliminé · niveau ${lv}`:'Éliminé'):x.last?`${esc(ageSince(x.last.at))}${x.h.length>1?` · ${x.h.length} relevés`:''}`:'Stack non renseigné';
      const link=x.h.length>0;
      const right=x.t===null?'—':fmt(x.t)+(out?'<small>dernier relevé</small>':`<small>${bb?fmt(x.t/bb)+' BB':''}${trend}</small>`);
      return `<div class="bpt484-row bpt484-stk-row${out?' is-out':''}${link?' bpt484-stk-link':''}"${link?` data-stk-player="${esc(x.p.name)}" tabindex="0" role="button" title="Voir l’évolution du stack"`:''}><span><i class="bpt484-stk-rank">${rank||''}</i><span class="bpt484-stk-name">${esc(x.p.name||'—')}<small>${meta}</small></span></span><b>${right}</b><i class="bpt484-stk-go" aria-hidden="true">${link?'›':''}</i></div>`;};
    const status=!ss.connected?'<p class="bpt484-hint">Stacks indisponibles (connexion).</p>':!ss.loaded?`<p class="bpt484-hint">${ss.error?'Synchronisation des stacks indisponible.':'Chargement des stacks…'}</p>`:'';
    const known=active.filter(x=>x.t!==null).length;
    const head=ss.loaded?`<p class="bpt484-hint">${known?`${known} joueur${known>1?'s':''} en lice sur ${active.length} avec un relevé · touchez un joueur pour voir l’évolution de son stack.`:'Aucun relevé de stack pour l’instant : utilisez « 🪙 Comptage stack » dans Outils.'}</p>`:'';
    const body=status+head+active.map((x,k)=>row(x,x.t!==null?k+1:'')).join('')+(outs.length?`<h3 class="bpt484-stk-sep">Éliminés</h3>${outs.map(x=>row(x,'')).join('')}`:'');
    open('Suivi des stacks',ps.length?body:'<p>Aucun joueur disponible.</p>');
    const dlg=$('bpt484Dialog');if(!dlg)return;dlg.dataset.panel='stacks';
    dlg.querySelectorAll('[data-stk-player]').forEach(r=>{const go=()=>stackEvolution(r.dataset.stkPlayer);
      r.addEventListener('click',go);r.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});});
  }
  function refreshStackTracking(){const d=$('bpt484Dialog');
    if(d&&d.dataset.panel==='stacks'&&$('bpt484Modal')?.classList.contains('open')){const y=d.scrollTop;openStackTracking();const n=$('bpt484Dialog');if(n)n.scrollTop=y;}}
  document.addEventListener('bpt-stack-records-updated',refreshStackTracking);
  setInterval(refreshStackTracking,30000); // ancienneté des relevés
  function refreshStackPanel(){const d=$('bpt484Dialog');
    if(d&&d.dataset.panel==='stack'&&$('bpt484Modal')?.classList.contains('open')){const y=d.scrollTop;stackEvolution(d.dataset.stackPlayer);const n=$('bpt484Dialog');if(n)n.scrollTop=y;}}
  document.addEventListener('bpt-stack-records-updated',refreshStackPanel);
  setInterval(refreshStackPanel,30000); // la ligne de temps avance avec la partie
  setInterval(refreshPlayerStacks,30000);
  function info(type){
    const st=state();
    if(type==='players'){
      const ps=Array.isArray(st?.players)?st.players:[];
      const alive=ps.filter(p=>p.status==='in');
      const winner=ps.filter(p=>p.status==='winner');
      const outs=ps.filter(p=>p.status==='out').sort((a,b)=>Number(b.outAt||0)-Number(a.outAt||0));
      const other=ps.filter(p=>!['in','out','winner'].includes(String(p.status||'')));
      const lastOut=outs[0]||null,canManage=!!api()?.isOwner?.();
      const stackStore=window.BPTStackSync;
      stackStore?.trackSession?.();
      const stackStatus=stackStore?.getStatus?.()||{};
      // Ne classer que les joueurs encore en lice. Les releves sans valeur exploitable
      // restent en fin de liste. En cas d'egalite, conserver l'ordre de la partie.
      // Le tri est recalcule lors de chaque actualisation Firebase.
      const activeRanked=[...winner,...alive].map((player,index)=>{
        const record=stackStatus.loaded?stackStore?.getLatest?.(player.name):null;
        const amount=record===null||record===undefined?null:Number(record.total);
        return {player,index,amount:Number.isFinite(amount)&&amount>=0?amount:null};
      }).sort((a,b)=>{
        if(a.amount===null)return b.amount===null?a.index-b.index:1;
        if(b.amount===null)return -1;
        return b.amount-a.amount||a.index-b.index;
      }).map(x=>x.player);
      const ordered=[...activeRanked,...other,...outs];
      const rows=ordered.map(p=>{
        const out=p.status==='out',win=p.status==='winner',lv=Number(p.outLevel)||0;
        const isLast=!!(canManage&&lastOut&&p.name===lastOut.name&&Number(p.outAt||0)===Number(lastOut.outAt||0));
        const status=win?'Vainqueur':out?(lv?`Éliminé · niveau ${lv}`:'Éliminé'):'En jeu';
        const detail=out&&p.killer?` · par ${esc(p.killer)}`:'';
        const active=!out&&(p.status==='in'||win);
        const latest=active&&stackStatus.loaded?stackStore?.getLatest?.(p.name):null;
        const stackLabel=!active?'':!stackStatus.connected?'Stack indisponible':!stackStatus.loaded?(stackStatus.error?'Synchronisation indisponible':'Chargement du stack…'):
          latest?`${fmt(latest.total)} jetons`:'Stack non renseigné'; // 10.4.161 : ni ancienneté ni évolution ici (→ Suivi de partie › Suivi des stacks)
        const evo=false;
        // 10.4.162 — détail Joueurs en tableau : nom + statut dessous à gauche, stack dans une colonne commune à droite
        const stackCell=active?(latest?`${fmt(latest.total)}<small>jetons</small>`:`<small class="bpt484-pl-nostack">${esc(stackLabel==='Stack non renseigné'?'Non relevé':stackLabel)}</small>`):'';
        return `<div class="bpt484-row bpt484-pl-row${isLast?' bpt484-last-out':''}${out?' is-out':''}" ${isLast?'data-last-out="1" tabindex="0" role="button" title="Corriger ou annuler cette élimination"':''}><span class="bpt484-pl-name">${esc(p.name||'—')}<small>${status}${detail}${isLast?' · dernière élimination':''}</small></span><b class="bpt484-pl-stack">${stackCell}</b></div>`;
      }).join('');
      open('Joueurs',rows||'<p>Aucun joueur disponible.</p>');
      const dlg=$('bpt484Dialog');if(dlg)dlg.dataset.panel='players';
      const lastRow=dlg?.querySelector('[data-last-out="1"]');
      const openCorrection=()=>{
        if(!canManage||!lastOut)return;
        const killers=ps.filter(p=>p.name!==lastOut.name).map(p=>`<option value="${esc(p.name)}" ${p.name===lastOut.killer?'selected':''}>${esc(p.name)}</option>`).join('');
        dlg.innerHTML=`<button class="bpt484-close" data-modal-close>×</button><h2>${esc(lastOut.name)} · dernière élimination</h2><p style="color:#9fb4af;margin-top:-4px">Choisissez l’action à effectuer sur cette élimination.</p><div class="bpt484-row"><span>Éliminé par</span><b>${esc(lastOut.killer||'—')}</b></div><div class="bpt484-row"><span>Niveau</span><b>${Number(lastOut.outLevel)||'—'}</b></div><div class="bpt484-btnrow"><button data-correct-elim>Corriger l’élimination</button><button class="bpt484-danger-action" data-undo-elim>Annuler l’élimination</button></div>`;
        dlg.querySelector('[data-modal-close]')?.addEventListener('click',closeModal);
        dlg.querySelector('[data-undo-elim]')?.addEventListener('click',async()=>{
          if(!await (window.bptAsk||(m=>Promise.resolve(confirm(m))))(`Annuler l’élimination de ${lastOut.name} et le remettre en jeu ?`,'Remettre en jeu'))return;
          await api()?.undoLastElimination?.();closeModal();setTimeout(sync,180);
        });
        dlg.querySelector('[data-correct-elim]')?.addEventListener('click',()=>{
          dlg.innerHTML=`<button class="bpt484-close" data-modal-close>×</button><h2>Corriger l’élimination</h2><div class="bpt484-field"><label>Joueur éliminé</label><strong>${esc(lastOut.name)}</strong></div><div class="bpt484-field"><label>Éliminé par</label><select id="bpt484CorrectKiller">${killers}</select></div><div class="bpt484-field"><label>Niveau d’élimination</label><input id="bpt484CorrectLevel" type="number" min="1" max="99" value="${Number(lastOut.outLevel)||Math.max(1,(Number(st?.levelIndex)||0)+1)}"></div><div class="bpt484-btnrow"><button data-save-correction>Enregistrer la correction</button><button data-back-correction>Retour</button></div>`;
          dlg.querySelector('[data-modal-close]')?.addEventListener('click',closeModal);
          dlg.querySelector('[data-back-correction]')?.addEventListener('click',()=>info('players'));
          dlg.querySelector('[data-save-correction]')?.addEventListener('click',async()=>{
            const killer=$('bpt484CorrectKiller')?.value||'';
            const outLevel=Number($('bpt484CorrectLevel')?.value)||1;
            await api()?.correctLastElimination?.({killer,outLevel});closeModal();setTimeout(sync,180);
          });
        });
      };
      lastRow?.addEventListener('click',openCorrection);
      lastRow?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCorrection();}});
      dlg?.querySelectorAll('[data-stack-player]').forEach(row=>{
        const go=()=>stackEvolution(row.dataset.stackPlayer);
        row.addEventListener('click',go);
        row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
      });
      return;
    }
    if(type==='chrono'){
      if(!api()?.isOwner?.())return;
      open('Chrono',`<div class="bpt484-btnrow"><button data-cmd="minus">−1 min</button><button data-cmd="pause">Pause / Reprendre</button><button data-cmd="plus">+1 min</button></div><p class="bpt484-hint">Changer de niveau : touchez les blinds.</p>`);
      $('bpt484Dialog').onclick=e=>{const c=e.target.closest('[data-cmd]')?.dataset.cmd;if(c)actionDirect(c)};return;
    }
    if(type==='blinds'){
      const idx=Math.max(0,Number(st?.levelIndex)||0),cur=blindAt(idx),nx=blindAt(idx+1);
      const controls=api()?.isOwner?.()?'<div class="bpt484-btnrow"><button data-cmd="prev">◀ Niveau précédent</button><button data-cmd="next">Niveau suivant ▶</button></div>':'';
      open('Blinds',`<div class="bpt484-row"><span>Actuelles</span><b>${fmt(cur.sb)} / ${fmt(cur.bb)}</b></div><div class="bpt484-row"><span>Prochain niveau</span><b>${fmt(nx.sb)} / ${fmt(nx.bb)}</b></div>${controls}`);
      if(api()?.isOwner?.())$('bpt484Dialog').onclick=e=>{const c=e.target.closest('[data-cmd]')?.dataset.cmd;if(c)actionDirect(c)};return;
    }
    if(type==='timing'){
      const adaptive=st?.paceAdaptive===true;
      const elapsed=$('live3Elapsed')?.textContent||'—',finish=$('live3EstimatedFinish')?.textContent||'—',delta=$('live3FinishDelta')?.textContent||'—';
      const canManage=!!api()?.isOwner?.(),advice=canManage?(api()?.getPaceAdvice?.()||null):null;
      // 10.4.171 — expliquer pourquoi rien n'est proposé malgré un gros écart (avant : « ne nécessite pas d'ajustement »)
      const proj=api()?.getFinishProjection?.()||null,lateMin=proj?Math.round(Number(proj.deltaSec||0)/60):0;
      const P=t=>`<p style="margin:14px 0 0;color:#f4d177;line-height:1.45">${t}</p>`;
      const situation=proj&&Number.isFinite(proj.endIdx)&&proj.levelIndex>proj.endIdx
        ?P(`Niveau ${proj.levelIndex+1} alors que la fin était prévue au niveau ${proj.endIdx+1} : la structure est dépassée, raccourcir les niveaux ne changerait plus rien. La fin dépend maintenant des éliminations.`)
        :proj&&Number.isFinite(proj.endIdx)&&proj.levelIndex===proj.endIdx&&Math.abs(lateMin)>=8
        ?P(`Dernier niveau prévu atteint (niveau ${proj.endIdx+1}) : il n’y a plus de niveau à ${lateMin>0?'raccourcir':'allonger'}. La fin dépend maintenant des éliminations.`)
        :!canManage&&Math.abs(lateMin)>=8?P('Les ajustements de rythme sont proposés à l’organisateur, sur son appareil.'):'';
      if(adaptive&&canManage){
        const last=st?.lastPaceAdjustment||{};
        const canReadapt=!!advice && (!Number.isFinite(Number(last.levelIndex)) || (Number(st?.levelIndex)||0)>Number(last.levelIndex));
        const readapt=canReadapt?`<button data-readapt>Nouvelle adaptation</button>`:'';
        const explain=!canReadapt?situation:`<p style="margin:14px 0 4px;color:#f4f7f6;line-height:1.45">L’écart reste significatif malgré l’adaptation. BPT propose de passer les prochains niveaux de <b>${advice.currentMin} à ${advice.proposedMin} min</b>.</p>`;
        open('Rythme de la partie',`<div class="bpt484-row"><span>Temps écoulé</span><b>${esc(elapsed)}</b></div><div class="bpt484-row"><span>Fin estimée</span><b>${esc(finish)}</b></div><div class="bpt484-row"><span>Écart</span><b>${esc(delta)}</b></div>${explain}<div class="bpt484-btnrow">${readapt}<button data-mode-toggle>Revenir en classique</button></div>`);
        $('bpt484Dialog').querySelector('[data-readapt]')?.addEventListener('click',()=>{closeModal();api()?.showPaceAdvice?.(advice,{readapt:true});});
      }else if(advice&&canManage){
        const direction=advice.type==='accelerate'?'retard':'avance';
        const verb=advice.type==='accelerate'?'raccourcir':'allonger';
        open('Rythme de la partie',`<div class="bpt484-row"><span>Temps écoulé</span><b>${esc(elapsed)}</b></div><div class="bpt484-row"><span>Fin estimée</span><b>${esc(finish)}</b></div><div class="bpt484-row"><span>Écart</span><b>${esc(delta)}</b></div><p style="margin:14px 0 4px;color:#f4f7f6;line-height:1.45">La partie prend trop d’${direction}. Pour essayer de respecter l’heure de fin prévue, BPT propose de <b>${verb} les prochains niveaux de ${advice.currentMin} à ${advice.proposedMin} min</b>.</p><div class="bpt484-btnrow"><button data-mode-toggle>Passer en adaptatif</button></div>`);
      }else{
        open('Rythme de la partie',`<div class="bpt484-row"><span>Temps écoulé</span><b>${esc(elapsed)}</b></div><div class="bpt484-row"><span>Fin estimée</span><b>${esc(finish)}</b></div><div class="bpt484-row"><span>Écart</span><b>${esc(delta)}</b></div>${situation||'<p style="margin:14px 0 0;color:#9fb4af">Le rythme actuel ne nécessite pas d’ajustement particulier.</p>'}`);
      }
      $('bpt484Dialog').querySelector('[data-mode-toggle]')?.addEventListener('click',async()=>{
        if(adaptive){
          const ok=await api()?.setPaceAdaptive?.(false);
          if(ok===false){alert('Seul l’organisateur peut modifier le mode de structure.');return;}
        }else if(advice){
          const ok=await api()?.applyPaceAdvice?.();
          if(ok===false){alert('Seul l’organisateur peut modifier le mode de structure.');return;}
        }else{
          const ok=await api()?.setPaceAdaptive?.(true);
          if(ok===false){alert('Seul l’organisateur peut modifier le mode de structure.');return;}
        }
        closeModal();setTimeout(sync,250);
      });return;
    }
    if(type==='stack'){
      const ps=Array.isArray(st?.players)?st.players:[];
      const alive=ps.filter(p=>p.status==='in').length+(ps.some(p=>p.status==='winner')?1:0);
      const total=ps.length*Number(st?.startStack||0);
      const avg=alive?total/alive:0;
      const idx=Math.max(0,Number(st?.levelIndex)||0);
      const bb=blindAt(idx).bb;
      const bbVal=n=>bb?Math.round((Number(n)||0)/bb):0;
      const chip=n=>fmt(Math.max(0,Math.round(n)));
      const display=n=>`${chip(n)} <small>(${bbVal(n)} BB)</small>`;
      const zoneRange=(minBB,maxBB)=>{
        if(!bb||total<=0)return '—';
        const rawLo=Math.max(0,minBB*bb), rawHi=maxBB==null?total:maxBB*bb;
        if(total<=rawLo)return 'Non atteignable';
        const lo=Math.min(rawLo,total), hi=Math.min(rawHi,total);
        const loBB=bbVal(lo), hiBB=bbVal(hi);
        if(maxBB==null){
          if(total<=rawLo)return 'Non atteignable';
          return `${chip(lo)} – ${chip(total)} <small>(${loBB}–${bbVal(total)} BB)</small>`;
        }
        return `${chip(lo)} – ${chip(hi)} <small>(${loBB}–${hiBB} BB)</small>`;
      };
      const critical=zoneRange(0,10);
      const short=zoneRange(10,20);
      const medium=zoneRange(20,40);
      const deep=zoneRange(40,null);
      open('Tapis moyen',`<div class="bpt484-row"><span>Jetons en circulation</span><b>${fmt(total)}</b></div><div class="bpt484-row"><span>Joueurs restants</span><b>${alive}</b></div><div class="bpt484-row"><span>Tapis moyen</span><b>${display(avg)}</b></div><div class="bpt484-row"><span>Zone critique</span><b>${critical}</b></div><div class="bpt484-row"><span>Zone short</span><b>${short}</b></div><div class="bpt484-row"><span>Zone moyenne</span><b>${medium}</b></div><div class="bpt484-row"><span>Zone deep</span><b>${deep}</b></div><div style="margin-top:12px;color:#9fb4af;font-size:.9rem">Maximum théorique pour un joueur : ${display(total)}</div>`);return;
    }

  }
  function fitText(el,opts={}){
    if(!el || !el.isConnected)return;
    const parent=opts.parent||el.parentElement;
    if(!parent || parent.offsetParent===null)return;
    const ps=getComputedStyle(parent);
    let availableW=Math.max(0,parent.clientWidth-(parseFloat(ps.paddingLeft)||0)-(parseFloat(ps.paddingRight)||0));
    let availableH=Math.max(0,parent.clientHeight-(parseFloat(ps.paddingTop)||0)-(parseFloat(ps.paddingBottom)||0));
    const card=parent.classList?.contains('bpt484-card')?parent:null;
    if(card && el.closest('.bpt484-card')===card){
      const icon=card.querySelector('.bpt484-card-icon');
      if(icon && icon.offsetParent!==null) availableW-=icon.getBoundingClientRect().width+(parseFloat(getComputedStyle(card).columnGap)||0);
      const label=card.querySelector('.bpt484-label');
      const sub=card.querySelector('.bpt484-sub');
      if(label && label!==el) availableH-=label.getBoundingClientRect().height+6;
      // 10.4.159 — case Joueurs avec chip leader / short stack : « restants » est à côté du chiffre, les leaders dessous
      const leaders=card.classList.contains('has-leaders')?card.querySelector('.bpt484-leaders:not([hidden])'):null;
      if(leaders){
        const ls=getComputedStyle(leaders);
        availableH-=leaders.getBoundingClientRect().height+(parseFloat(ls.marginTop)||0)+4;
        if(sub && sub!==el) availableW-=sub.getBoundingClientRect().width+(parseFloat(getComputedStyle(card).columnGap)||0);
      }else if(sub && sub!==el) availableH-=sub.getBoundingClientRect().height+6;
    }
    if(!availableW || !availableH)return;
    const min=Math.max(1,Number(opts.min||10));
    const max=Math.max(min,Number(opts.max||parseFloat(getComputedStyle(el).fontSize)||16));
    const widthRatio=Math.min(1,Math.max(.45,Number(opts.widthRatio||.96)));
    const heightRatio=Math.min(1,Math.max(.35,Number(opts.heightRatio||.82)));
    const targetW=availableW*widthRatio;
    const targetH=availableH*heightRatio;
    el.style.whiteSpace=opts.wrap?'normal':'nowrap';
    el.style.maxWidth='100%';
    let lo=min,hi=max,best=min;
    for(let i=0;i<10;i++){
      const mid=(lo+hi)/2;
      el.style.fontSize=mid+'px';
      const fits=el.scrollWidth<=targetW+1 && el.scrollHeight<=targetH+1;
      if(fits){best=mid;lo=mid}else hi=mid;
    }
    el.style.fontSize=Math.floor(best*10)/10+'px';
  }
  /* Le bouton remplit sa rangée : on vérifie le débordement dans le bouton lui-même, pas dans la barre. */
  function fitButtonText(btn,max,min){
    if(!btn||!btn.clientWidth||!btn.clientHeight)return;
    let lo=min,hi=max,best=min;
    for(let i=0;i<8;i++){
      const mid=(lo+hi)/2;btn.style.fontSize=mid+'px';
      if(btn.scrollWidth<=btn.clientWidth+1&&btn.scrollHeight<=btn.clientHeight+1){best=mid;lo=mid}else hi=mid;
    }
    btn.style.fontSize=Math.floor(best*10)/10+'px';
  }
  function layoutLiveActions(root){
    const bar=root.querySelector('.bpt484-actions');if(!bar||!bar.clientWidth||root.classList.contains('is-pregame'))return;
    const buttons=Array.from(bar.children).filter(b=>b.tagName==='BUTTON'&&getComputedStyle(b).display!=='none');
    const width=bar.clientWidth,gap=parseFloat(getComputedStyle(bar).columnGap)||8;
    const compact=matchMedia('(max-height:560px) and (orientation:landscape)').matches;
    const fullscreen=root.dataset.fs==='1',portrait=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
    const columns=Math.max(1,Math.min(buttons.length,width<520?2:4));
    const rows=Math.max(1,Math.ceil(buttons.length/columns));
    const rowHeight=compact?44:(width<760?48:64);
    bar.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';
    bar.style.gridTemplateRows='repeat('+rows+','+rowHeight+'px)';
    bar.style.height=(rows*rowHeight+(rows-1)*gap)+'px';
    buttons.forEach((b,i)=>{b.style.gridColumn=(columns===2&&buttons.length%2===1&&i===buttons.length-1)?'1 / -1':'';});
    for(const button of buttons){button.style.height='100%';button.style.minHeight='44px';button.style.padding='6px 8px';button.style.whiteSpace='normal';button.style.lineHeight='1.15';}
    const head=root.querySelector('.bpt484-head');
    root.style.gridTemplateRows=(head?.offsetHeight||54)+'px '+'minmax(0,1fr)'+' '+bar.style.height;
  }
  function fitLiveTexts(){
    document.querySelectorAll('.bpt484-live').forEach(root=>{
      if(!root.clientWidth||root.classList.contains('is-pregame'))return;
      if(root.dataset.fs==='0'&&!document.documentElement.classList.contains('bpt-mobile-device')){
        const top=root.getBoundingClientRect().top+window.scrollY;
        root.style.setProperty('--bpt-live-h',Math.max(420,Math.floor(window.innerHeight-top-8))+'px');
      }
      const signature=JSON.stringify([root.clientWidth,root.clientHeight,root.classList.contains('is-spectator'),root.classList.contains('is-paused'),Array.from(root.querySelectorAll('[data-role],.bpt484-actions>button')).filter(el=>!el.closest('.bpt-bounty-overlay,.bpt-pregame')).map(el=>el.textContent)]);
      if(root.dataset.fitSignature===signature)return;
      root.dataset.fitSignature=signature;
      layoutLiveActions(root);
      const portrait=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
      const landscapePhone=matchMedia('(max-width:1000px) and (max-height:560px) and (orientation:landscape)').matches;
      /* Hiérarchie validée : Timer > Blinds > Joueurs = Tapis moyen = Prochaines blinds = Temps écoulé. */
      fitText(root.querySelector('.bpt484-clock .bpt484-value'),{max:portrait?148:(landscapePhone?100:210),min:portrait?72:(landscapePhone?46:74),widthRatio:.92,heightRatio:.74});
      fitText(root.querySelector('.bpt484-blinds .bpt484-value'),{max:portrait?102:(landscapePhone?88:170),min:portrait?42:(landscapePhone?38:56),widthRatio:.96,heightRatio:.92});
      {const lead=!!root.querySelector('.bpt484-players.has-leaders'); // 10.4.159 : le chiffre doit tenir avec les leaders dessous
      fitText(root.querySelector('.bpt484-players .bpt484-value'),lead?{max:portrait?78:(landscapePhone?56:98),min:portrait?22:(landscapePhone?16:26),widthRatio:.96,heightRatio:.98}:{max:portrait?78:(landscapePhone?56:98),min:portrait?44:(landscapePhone?30:52),widthRatio:.88,heightRatio:.76});}
      fitText(root.querySelector('.bpt484-stack [data-role="avgchips"]'),{max:portrait?42:(landscapePhone?30:48),min:portrait?22:(landscapePhone?17:26),widthRatio:.88,heightRatio:.48});
      fitText(root.querySelector('.bpt484-timing .bpt484-value'),{max:portrait?42:(landscapePhone?26:50),min:portrait?24:(landscapePhone?16:24),widthRatio:.92,heightRatio:.56});
      fitText(root.querySelector('.bpt484-next strong'),{max:portrait?27:(landscapePhone?19:30),min:portrait?16:(landscapePhone?12:16),widthRatio:.90,heightRatio:.42});
      root.querySelectorAll('.bpt484-actions>button').forEach(btn=>fitButtonText(btn,portrait?16:(landscapePhone?14:20),12));
      // 10.4.160 — téléphone portrait de petite hauteur (surtout en pause, badge au-dessus) : le chrono ne doit déborder
      // ni sur le badge « EN PAUSE » ni sur sa barre de progression. Vérifié en dernier, une fois blinds et « Prochain » dimensionnés
      // (ce sont eux qui fixent la hauteur restante pour le chrono) ; le chrono descend alors sous son minimum de 72 px.
      if(portrait){
        const clk=root.querySelector('.bpt484-clock'),cv=clk?.querySelector('.bpt484-value');
        if(cv&&clk.offsetParent!==null){
          const cs=getComputedStyle(clk),bar=clk.querySelector('.bpt484-progress'),bv=root.querySelector('.bpt484-blinds .bpt484-value');
          const fs0=parseFloat(getComputedStyle(cv).fontSize)||0,lh=(parseFloat(getComputedStyle(cv).lineHeight)||fs0*.86)/(fs0||1);
          const room=()=>(clk.clientHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0)-((bar?.offsetHeight||0)+4)*2)/lh; // taille de chrono qui tient
          if(room()<fs0||matchMedia('(max-height:720px)').matches){ // petit écran : les blinds n'ont plus de hauteur minimale (CSS), on équilibre
            // hiérarchie chrono > blinds : on réduit les blinds (min 36 px) tant que le chrono qui tient reste plus petit qu'eux
            for(let i=0;i<16&&bv;i++){const fb=parseFloat(getComputedStyle(bv).fontSize)||0;if(fb<=36||Math.min(fs0,room())>=fb*1.15)break;bv.style.fontSize=Math.max(36,fb*.95).toFixed(1)+'px';}
            // puis on les regrossit tant qu'ils tiennent en largeur et que le chrono reste au moins 20 % plus grand
            const bw=bv?.parentElement;
            for(let i=0;i<16&&bv&&bw;i++){const fb=parseFloat(getComputedStyle(bv).fontSize)||0;if(fb>=102)break;const nf=fb*1.05;bv.style.fontSize=nf.toFixed(1)+'px';
              if(bv.scrollWidth>bw.clientWidth*.96+1||Math.min(fs0,room())<nf*1.2){bv.style.fontSize=fb.toFixed(1)+'px';break;}}
            const wmax=fs0*(clk.clientWidth*.92)/(cv.scrollWidth||1); // largeur : le chrono ne dépasse pas sa zone
            const r=room();if(r>0)cv.style.fontSize=Math.max(30,Math.min(fs0,148,wmax,Math.floor(r*10)/10))+'px';
          }
        }
      }
    });
  }
  function scheduleFitLiveTexts(){
    clearTimeout(window.__bpt484FitTimer);
    window.__bpt484FitTimer=setTimeout(fitLiveTexts,20);
  }
  const bountySeenAt=new Map(),bountyDismissed=new Set();
  let bountyLaunchBusy=false;
  function predictionOdds(st,type,name){return Number(st?.betting?.odds?.[type]?.[name])||3;}
  // 10.4.156 — écran Live, case Joueurs : chip leader et short stack d'après le dernier relevé des joueurs en lice
  // (affiché dès 2 joueurs relevés avec des stacks différents ; égalité → le premier dans l'ordre de la partie).
  function renderStackLeaders(r,players,bb){
    const box=r.querySelector('[data-role="stackleaders"]');if(!box)return;
    const store=window.BPTStackSync,ok=!!store?.getStatus?.()?.loaded;
    const rows=ok?players.filter(p=>p.status==='in'||p.status==='winner').map(p=>{const n=Number(store.getLatest?.(p.name)?.total);return Number.isFinite(n)&&n>=0?{name:p.name,n}:null;}).filter(Boolean):[];
    let hi=null,lo=null;for(const x of rows){if(!hi||x.n>hi.n)hi=x;if(!lo||x.n<lo.n)lo=x;}
    // 10.4.169 — affiché dès le 1er relevé : un seul relevé (ou stacks tous égaux) → une ligne neutre « ● nom stack »
    const show=rows.length>=1,pair=rows.length>=2&&hi.n>lo.n;
    // 10.4.158 — lisibilité : pleine largeur de la case, flèche colorée + nom + stack en jetons (plus de libellé ni de BB)
    const line=(cls,mark,lab,x)=>`<div class="${cls}" title="${lab} : ${esc(x.name)} — ${fmt(x.n)} jetons"><i aria-hidden="true">${mark}</i><span>${esc(x.name)}</span><b>${fmt(x.n)}</b></div>`;
    const html=!show?'':pair?line('lead','▲','Chip leader',hi)+line('short','▼','Short stack',lo):line('solo','●',rows.length===1?'Seul relevé pour l’instant':'Stacks égaux',hi);
    if(box.dataset.html!==html){box.dataset.html=html;box.innerHTML=html;}
    box.hidden=!show;
    box.closest('.bpt484-players')?.classList.toggle('has-leaders',show);
  }
  function predictionNames(st){return (st?.players||[]).map(p=>String(p.name||'').trim()).filter(Boolean);}
  async function handleBetAction(button){
    const x=api();if(!x)return;
    try{
      button.disabled=true;
      let ok=false;
      if(button.dataset.betAction==='pick')ok=await x.setLivePrediction?.(button.dataset.betType,button.value!==undefined?button.value:(button.dataset.betPick||''));
      if(button.dataset.betAction==='confirm')ok=await x.confirmLivePredictions?.();
      if(ok===false)throw new Error('prediction_write_rejected');
      sync();
    }catch(e){
      console.warn('BPT pronostic',e);
      alert('Impossible d’enregistrer ce prono. Vérifiez que la partie n’a pas démarré et que vous êtes connecté avec un joueur de la partie.');
      sync();
    }finally{
      if(button?.isConnected && button.dataset.betAction!=='confirm')button.disabled=false;
    }
  }
  function renderPreGame(root,st,owner){
    const box=root.querySelector('[data-role="pregame"]');if(!box)return;
    box.hidden=!(st.preGamePending&&!st.startedAt);
    if(box.hidden)return;
    const players=predictionNames(st),rawIdentity=String(api()?.getIdentityName?.()||'').trim(),norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').trim(),identity=players.find(p=>norm(p)===norm(rawIdentity))||rawIdentity,me=st?.betting?.bets?.[identity]||{},odds=st?.betting?.odds||{},selected=(me.winner?1:0)+(me.firstEliminated?1:0),canConfirm=!!identity&&players.some(p=>norm(p)===norm(identity));
    const key=JSON.stringify({players,identity,me,odds,owner});if(box.dataset.screenKey===key)return;box.dataset.screenKey=key;
    // 10.4.187 — Pronos sans argent : enregistrés dès le choix (repris de l'agenda s'ils y ont été faits).
    // 10.4.190 — cote de chaque joueur affichée avant le choix ; points gagnés = cote (figée au choix)
    const B=window.BPTBetting,F=v=>B?.fmtOdd?B.fmtOdd(v):String(v),label={winner:'Vainqueur',firstEliminated:'1er éliminé'};
    const oddFor=(type,name)=>me[type]===name&&Number(me[type+'Odds'])>0?Number(me[type+'Odds']):Number(odds?.[type]?.[name])||0;
    const options=(type)=>['<option value="">Pas de prono</option>',...players.slice().sort((a,b)=>a.localeCompare(b,'fr')).map(name=>`<option value="${esc(name)}" ${me[type]===name?'selected':''}>${esc(name)}${oddFor(type,name)?' · cote '+F(oddFor(type,name)):''}</option>`)].join('');
    const headPts=type=>me[type]&&oddFor(type,me[type])?'+'+F(oddFor(type,me[type]))+' pts si réussi':'points = cote';
    const card=type=>`<div class="bpt-prediction-card"><div class="bpt-prediction-head"><strong>${label[type]}</strong><span>${headPts(type)}</span></div><select class="bpt-prediction-select" data-bet-action="pick" data-bet-type="${type}" ${canConfirm?'':'disabled'}>${options(type)}</select></div>`;
    const status=!canConfirm?'Connexion joueur requise':selected?'✓ Prono enregistré'+(me.source==='agenda'?' (fait dans l’agenda)':''):'Aucun prono pour l’instant';
    box.innerHTML=`<div class="bpt-pregame-inner"><header><b>BPT</b><span>AVANT-PARTIE · ${players.length} JOUEURS · PRONOS</span></header><div class="bpt-pregame-heading bpt-pregame-bets-heading"><small>AVANT LE LANCEMENT</small><h2>🔮 Vos pronos</h2><p>Prono de <strong>${esc(identity||'joueur connecté')}</strong> · sans argent · un prono réussi rapporte autant de points que la cote</p></div><section class="bpt-predictions" data-role="predictions" aria-label="Pronostics"><p class="bpt-prediction-note">Choisissez votre vainqueur et/ou votre 1er éliminé : c’est enregistré tout de suite.</p>${card('winner')}${card('firstEliminated')}<div class="bpt-prediction-footer"><div><span class="bpt-prediction-status">${status}</span><small class="bpt-prediction-summary">Les points comptent au classement des pronostiqueurs.</small></div></div></section>${owner?`<footer><span>Le chrono attend le lancement.</span><div class="bpt-pregame-buttons"><button type="button" data-do="back-pregame">← Retour aux paramètres</button><button type="button" data-do="launch-pregame">▶ Révéler le type de bounty</button></div></footer>`:''}</div>`;
  }
  function bountyModeReveal(st,now=Date.now()){
    const at=Number(st.bountyModeRevealAt)||0,age=now-at;
    if(!at||!st.active||!st.bountyModeRevealPending||st.startedAt||st.finishedAt)return null;
    if(!['common','individual'].includes(st.bountyMode))return null;
    const drawing=age<1600,individual=st.bountyMode==='individual';
    return {
      id:'MODE_'+String(st.sessionId||at),at,kind:'mode',mode:drawing?'drawing':st.bountyMode,drawing,
      icon:drawing?'🎲':individual?'🃏':'🎯',label:drawing?'LE BOUNTY DE CE SOIR…':'LE SORT A CHOISI !',
      name:drawing?'COMMUN OU INDIVIDUEL ?':individual?'BOUNTYS INDIVIDUELS SECRETS':'BOUNTY COMMUN SECRET',
      text:drawing?'Une cible pour toute la table ou une mission personnelle pour chacun ?':individual?'Chaque joueur reçoit sa propre mission secrète.':'Une même cible secrète pour toute la table.',
      extra:drawing?'':individual?'Consultez votre mission avec le bouton Bounty.':'La cible sera révélée à son élimination ou à la fin de la partie.'
    };
  }
  function liveCelebrations(st){
    const list=(Array.isArray(st.liveAlerts)?st.liveAlerts:[]).filter(a=>a.category==='individual'||/^BOUNTY INDIVIDUEL/.test(a.title||'')||!/^BOUNTY\b/i.test(a.title||'')).map(a=>{
      const title=String(a.title||'');
      const kind=a.category||(title.startsWith('ENJEU RÉALISÉ')?'objective':/BOUNTY INDIVIDUEL|MISSION INDIVIDUELLE|CONTRAT REMPLI/.test(title)?'individual':title.includes('RECORD')?'record':'achievement');
      return {...a,kind,name:a.player||(title.includes(' · ')?title.split(' · ').slice(1).join(' · '):''),label:kind==='objective'?'ENJEU DE PARTIE RÉALISÉ':kind==='individual'?'BOUNTY INDIVIDUEL RÉUSSI':kind==='betting'?'PRONO RÉUSSI 🔮':kind==='achievement'?'ACCOMPLISSEMENT DÉBLOQUÉ':title};
    });
    // Une action peut avoir deux effets distincts : regrouper leur présentation,
    // tout en gardant les deux événements et leurs catégories dans le bilan.
    const merged=new Set();
    for(const objective of list.filter(e=>e.kind==='objective'&&e.actionAt&&e.player)){
      const achievements=list.filter(e=>e.kind==='achievement'&&e.player===objective.player&&e.actionAt===objective.actionAt&&!merged.has(e.id));
      if(!achievements.length)continue;
      objective.relatedIds=achievements.map(e=>e.id);
      objective.extra=achievements.map(e=>'🏅 ACCOMPLISSEMENT DÉBLOQUÉ · '+e.title.split(' · ').slice(1).join(' · ')+' — '+e.text).join('\n');
      achievements.forEach(e=>merged.add(e.id));
    }
    const modeReveal=bountyModeReveal(st);if(modeReveal)list.push(modeReveal);
    const duel=st.finalDuelEvent,alive=(st.players||[]).filter(p=>p.status==='in');
    if(st.startedAt&&!st.finishedAt&&alive.length===2&&duel?.players?.length===2&&duel.pairKey===JSON.stringify(alive.map(p=>p.name).sort())){
      list.push({id:duel.id,at:duel.at,kind:'duel',icon:'⚔️',label:'LE DUEL FINAL',duel});
    }
    const ev=st.mysteryBountyRevealed?st.mysteryBountyEvent:null;
    if(ev)list.push({id:ev.id,at:ev.at,kind:'common',icon:'🎯',label:ev.kind==='winner'?'BOUNTY COMMUN · LA CIBLE A SURVÉCU !':'BOUNTY COMMUN REMPORTÉ !',name:ev.player||'',text:ev.kind==='winner'?'était la cible secrète et remporte la partie.':'était la cible secrète de la table.',extra:ev.kind==='winner'?'':(ev.hunter||'')+' remporte le bounty'});
    return list.filter(e=>!merged.has(e.id)).sort((a,b)=>Number(a.at)-Number(b.at)||String(a.id).localeCompare(String(b.id)));
  }
  window.bptGetLiveCelebrations=liveCelebrations;
  function renderFinalDuel(box,event){
    let host=box.querySelector('.bpt-final-duel');
    if(!host){host=document.createElement('div');host.className='bpt-final-duel';box.querySelector('[data-bounty-close]').before(host);}
    host.hidden=event.kind!=='duel';if(host.hidden)return;
    const duel=event.duel,key=JSON.stringify(duel);if(host.dataset.content===key)return;
    host.dataset.content=key;host.replaceChildren();
    const add=(parent,tag,text,className)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;parent.append(node);return node};
    const head=add(host,'div',undefined,'bpt-duel-names');
    duel.players.forEach((player,i)=>{
      if(i)add(head,'div','VS','bpt-duel-vs');
      const person=add(head,'div',undefined,'bpt-duel-person');add(person,'h3',player.name);
      add(person,'div',(player.rank?(player.rank===1?'1er':player.rank+'e')+' au championnat':'Non classé')+' · '+player.games+' partie'+(player.games>1?'s':'')+' jouée'+(player.games>1?'s':''),'bpt-duel-meta');
    });
    const row=(metric,label,subtitle)=>{
      const line=add(host,'div',undefined,'bpt-duel-row'),left=Number(duel.players[0][metric])||0,right=Number(duel.players[1][metric])||0;
      add(line,'div',String(left),'bpt-duel-score'+(left>right?' is-ahead':left<right?' is-behind':''));
      const copy=add(line,'div',undefined,'bpt-duel-caption');add(copy,'b',label);add(copy,'small',subtitle);
      add(line,'div',String(right),'bpt-duel-score'+(right>left?' is-ahead':right<left?' is-behind':''));
    };
    row('ahead','Fois devant l’autre',duel.common?'sur '+duel.common+' partie'+(duel.common>1?'s':'')+' commune'+(duel.common>1?'s':''):'Aucune partie commune enregistrée');
    row('headsWins','Heads-up remportés',duel.headsUp?duel.headsUp+' confrontation'+(duel.headsUp>1?'s':''):'Premier heads-up entre eux');
  }
  function renderBounty(root,st){
    const box=root.querySelector('[data-role="bounty"]');if(!box)return;
    if(!root.getClientRects().length||st.preGamePending){box.hidden=true;return;}
    const pending=liveCelebrations(st).filter(ev=>{
      if(ev.kind==='mode')return true;
      if(bountyDismissed.has(ev.id))return false;
      try{return sessionStorage.getItem('bpt:bounty:'+ev.id)!=='1'}catch(_){return true}
    });
    const ev=pending[0];if(!ev){box.hidden=true;box.dataset.event='';return;}
    if(!bountySeenAt.has(ev.id))bountySeenAt.set(ev.id,Date.now());
    const first=box.hidden||box.dataset.event!==ev.id;box.hidden=false;box.dataset.event=ev.id;box.dataset.kind=ev.kind;box.dataset.mode=ev.mode||'';
    const card=box.querySelector('.bpt-bounty-card');card.setAttribute('aria-label',ev.label||ev.title||'Événement de la partie');
    const stage=box.querySelector('[data-role="bountystage"]');if(stage)stage.hidden=ev.kind!=='mode';
    box.querySelector('.bpt-bounty-icon').textContent=ev.icon||'🏆';
    const set=(role,value)=>{box.querySelector('[data-role="'+role+'"]').textContent=value};
    renderFinalDuel(box,ev);
    set('bountytitle',ev.label||ev.title||'');set('bountyname',ev.name||'');set('bountytext',ev.text||'');set('bountyhunter',ev.extra||'');
    const button=box.querySelector('[data-bounty-close]');
    const remain=0;
    const owner=!!api()?.isOwner?.();
    button.hidden=ev.kind==='mode'&&!owner;
    button.disabled=ev.kind==='mode'?(ev.drawing||!owner||bountyLaunchBusy):false;
    button.textContent=ev.kind==='duel'?'Place au duel !':ev.kind==='mode'?(ev.drawing?'Tirage en cours…':bountyLaunchBusy?'Lancement…':'▶ Lancer la partie'):pending.length>1?'Continuer · '+(pending.length-1)+' à suivre':'Continuer';
    button.onclick=async()=>{
      if(button.disabled)return;
      if(ev.kind==='mode'){
        bountyLaunchBusy=true;button.disabled=true;
        try{await api()?.startAfterBountyReveal?.();}catch(e){alert('Impossible de lancer la partie : '+(e?.message||e));}
        finally{bountyLaunchBusy=false;sync();}
        return;
      }
      for(const id of [ev.id,...(ev.relatedIds||[])]){bountyDismissed.add(id);try{sessionStorage.setItem('bpt:bounty:'+id,'1')}catch(_){}}sync();
    };
    const back=box.querySelector('[data-bounty-back]');
    if(back){back.hidden=ev.kind!=='mode'||!owner;back.disabled=bountyLaunchBusy;back.textContent='← Retour aux pronos';back.onclick=async()=>{if(ev.kind==='mode')await api()?.returnToBetting?.();else await doit('back-pregame',root.dataset.fs==='1');sync();};}

    if(first)card.focus({preventScroll:true});
  }
  // 10.4.172 — appareil organisateur, mais personne identifiée différente de l'organisateur : commandes masquées
  // (isOwner faux) et proposition de reprendre l'organisation. « Rester spectateur » : plus proposé pour ce Live et cette personne.
  function renderOwnerClaim(st){
    const m=api()?.getOwnerMismatch?.()||null;
    const key=m?'bpt_owner_claim_no:'+(st?.sessionId||'')+':'+m.me:'';
    let dismissed=false;try{dismissed=!!key&&sessionStorage.getItem(key)==='1';}catch(_e){}
    let box=$('bptOwnerClaim');
    if(!m||dismissed){if(box)box.hidden=true;return;}
    if(!box){
      box=document.createElement('aside');box.id='bptOwnerClaim';box.className='bpt-owner-claim';box.setAttribute('role','alertdialog');
      box.addEventListener('click',async e=>{
        const b=e.target.closest('[data-owner-claim]');if(!b)return;
        if(b.dataset.ownerClaim==='no'){try{sessionStorage.setItem(box.dataset.key||'','1');}catch(_e){}box.hidden=true;return;}
        b.disabled=true;
        try{const ok=await api()?.claimOwnership?.();if(!ok)alert('Reprise impossible : la partie a changé ou la connexion est indisponible.');}
        catch(err){alert('Reprise impossible : '+(err?.message||'connexion indisponible'));}
        finally{b.disabled=false;setTimeout(sync,120);}
      });
      document.body.appendChild(box);
    }
    if(box.dataset.key!==key){box.dataset.key=key;
      box.innerHTML='<b>Tu n’es pas l’organisateur de ce Live</b><p>'+esc(m.me)+', ce Live a été lancé sur cet appareil par <b>'+esc(m.owner)+'</b>. Tu le suis en spectateur : pause, éliminations, timer de réflexion et réglages sont réservés à l’organisateur.</p><div><button type="button" data-owner-claim="yes">Reprendre l’organisation</button><button type="button" data-owner-claim="no">Rester spectateur</button></div>';}
    box.hidden=false;
  }
  function sync(){
    const st=state();window.BPTStackSync?.trackSession?.();queuePublishedLiveSummary(st);if(!st?.active){const oc=$('bptOwnerClaim');if(oc)oc.hidden=true;return;}
    const idx=Math.max(0,Math.min(200,Number(st.levelIndex)||0)),cur=blindAt(idx),nx=blindAt(idx+1);
    const players=Array.isArray(st.players)?st.players:[],alive=players.filter(p=>p.status==='in').length+(players.some(p=>p.status==='winner')?1:0);
    const total=players.length*Number(st.startStack||0),avg=alive?total/alive:0,avgBB=cur.bb?Math.round(avg/cur.bb):0;
    const x=api();
    const ownerRole=typeof x?.isOwner==='function'?!!x.isOwner():!!(st.ownerId&&String(st.ownerId)===String(x?.deviceId?.())); // 10.4.172
    renderOwnerClaim(st);
    const duelPair=players.filter(p=>p.status==='in').map(p=>p.name).sort();
    if(ownerRole&&st.startedAt&&!st.finishedAt&&duelPair.length===2&&st.finalDuelEvent?.pairKey!==JSON.stringify(duelPair)&&!window.__bptRefreshingDuel){
      window.__bptRefreshingDuel=true;x.refreshObjectives?.().finally(()=>{window.__bptRefreshingDuel=false});
    }

    if(ownerRole&&st.startedAt&&Array.isArray(st.preGameBriefing)&&st.preGameBriefing.some(e=>e.title==='UN ACCOMPLISSEMENT À DÉBLOQUER'||!Object.prototype.hasOwnProperty.call(e,'objective')||(e.objective?.type==='place'&&e.objective.max>=(st.players||[]).length)||(/REVANCHE|FACE-À-FACE|DÉPASSER/.test(e.title||'')&&(!e.objective?.rival||!(st.players||[]).some(p=>p.name===e.objective.rival))))&&!window.__bptRefreshingObjectives){window.__bptRefreshingObjectives=true;x.refreshObjectives?.().finally(()=>{window.__bptRefreshingObjectives=false})}
    const myId=String(x?.deviceId?.()||'');
    const takeoverReq=st?.takeoverRequest||null;
    const myTakeover=!!(takeoverReq?.requesterId && String(takeoverReq.requesterId)===myId);
    const takeoverRemaining=myTakeover?Math.max(0,Math.ceil((30000-Math.max(0,Date.now()-Number(takeoverReq.requestedAt||0)))/1000)):0;
    const owner=`Organisateur · ${st.ownerLabel||'—'}`,structure=st.paceAdaptive===true?'Structure · Adaptatif':'Structure · Classique';
    document.querySelectorAll('.bpt484-live').forEach(r=>{
      if(r.classList.contains('is-spectator')===ownerRole)closeActionMenus();
      r.classList.toggle('is-spectator',!ownerRole);
      const rankingButton=r.querySelector('[data-do="live-ranking"]');if(rankingButton)rankingButton.hidden=!st.startedAt;
      r.classList.toggle('is-pregame',!!((st.preGamePending||st.bountyModeRevealPending)&&!st.startedAt));
      const requestPanel=r.querySelector('[data-role="takeoverrequest"]');
      if(requestPanel){
        requestPanel.hidden=!(ownerRole&&takeoverReq?.requesterId&&String(takeoverReq.requesterId)!==myId);
        const requestText=requestPanel.querySelector('[data-role="takeoverrequesttext"]');
        setText(requestText,(takeoverReq?.requesterLabel||'Un appareil')+' demande à reprendre la gestion du Live.');
      }
      const takeoverBtn=r.querySelector('.bpt484-takeover');
      if(takeoverBtn){
        takeoverBtn.classList.toggle('is-force',!!(myTakeover && takeoverRemaining<=0));
        if(ownerRole){takeoverBtn.disabled=true;setText(takeoverBtn,'Demander la reprise');}
        else if(!myTakeover){takeoverBtn.disabled=false;setText(takeoverBtn,'Demander la reprise');}
        else if(takeoverRemaining>0){takeoverBtn.disabled=true;setText(takeoverBtn,`Reprise possible dans ${takeoverRemaining} s`);}
        else{takeoverBtn.disabled=false;setText(takeoverBtn,'Forcer la reprise');}
      }
      const personalButton=r.querySelector('.bpt484-personal');if(personalButton){personalButton.hidden=false;setText(personalButton,'🎯 Bounty');}
      const toolsMenu=r.querySelector('[data-menu-panel="tools"]');
      if(toolsMenu){
        const reflection=toolsMenu.querySelector('[data-do="timer"]'),end=toolsMenu.querySelector('[data-do="end"]'),odds=toolsMenu.querySelector('[data-do="odds"]');
        if(reflection)reflection.hidden=!ownerRole;
        if(end)end.hidden=!ownerRole;
        if(odds)odds.hidden=false;
      }
      const chatButton=r.querySelector('.bpt484-head-tools .bpt484-chat');if(chatButton){const unread=Math.max(0,Number(api()?.getUnreadChatCount?.())||0),label=unread>99?'99+':String(unread);chatButton.classList.toggle('has-unread',unread>0);if(chatButton.dataset.unread!==label){chatButton.dataset.unread=label;const count=document.createElement('span');count.className='bpt484-chat-count';count.textContent=label;chatButton.replaceChildren('Chat',...(unread?[count]:[]));}chatButton.setAttribute('aria-label',unread?'Chat · '+unread+' messages non lus':'Chat');}
      renderPreGame(r,st,ownerRole);
      renderBounty(r,st);
      const set=(role,val)=>{const e=r.querySelector(`[data-role="${role}"]`);setText(e,val)};
      set('owner',owner);
      set('structure',structure);
      set('part',`Partie n°${gameNo(st)}`);
      set('blinds',`${fmt(cur.sb)} / ${fmt(cur.bb)}`);
      const curDur=Math.max(1,Math.round(Number(st.levels?.[idx]?.durationSec||0)/60)||Math.round(Number(st.levels?.[idx]?.durationMin||0))||15);
      set('blinddur',`${curDur} min`);
      set('timer',$('live3Timer')?.textContent||'00:00');
      set('players',String(alive));
      set('playerssub',players.length>alive?`restants
sur ${players.length}`:'restants'); // 10.4.159 : retour à la ligne visible seulement à côté du chiffre (case avec chip leader)
      renderStackLeaders(r,players,cur.bb);
      set('avgchips',fmt(avg));
      set('avgbb',`${avgBB} BB`);
      fitStackValues(r);
      set('next',`${fmt(nx.sb)} / ${fmt(nx.bb)}`);
      set('elapsed',$('live3Elapsed')?.textContent||'0 min');
      set('finish',$('live3EstimatedFinish')?.textContent||'—');
      set('delta',$('live3FinishDelta')?.textContent||'—');
      const activeTimer=st.activeReflectionTimer||null;
      const timerRemain=activeTimer?Math.max(0,Math.ceil((Number(activeTimer.endsAt||0)-Date.now())/1000)):0;
      const hud=r.querySelector('[data-role="specialhud"]');if(hud){hud.classList.toggle('show',!!activeTimer);
      set('timebankplayer',activeTimer?activeTimer.player:'');
      set('timebankcount',activeTimer?`${String(Math.floor(timerRemain/60)).padStart(2,'0')}:${String(timerRemain%60).padStart(2,'0')}`:'');
      const used=activeTimer?Number(st.reflectionTimers?.[activeTimer.player]?.used||activeTimer.timerNo||1):0;
      set('timebankmeta',activeTimer?`Timer ${used}/2 · 2 minutes`:'');
      const stopBtn=hud.querySelector('[data-timebank-stop]');if(stopBtn)stopBtn.style.display=activeTimer&&ownerRole?'inline-block':'none';}const de=r.querySelector('[data-role="delta"]');
      const dt=de?.textContent||'';
      const dm=Math.abs(Number((dt.match(/[-+]?\d+/)||['0'])[0])||0);
      de?.classList.toggle('is-alert',dm>=15);
      de?.classList.toggle('is-delay',/retard/i.test(dt));
      de?.classList.toggle('is-ahead',/avance/i.test(dt));
      set('mode',st.paceAdaptive===true?'Adaptatif':'Classique');
      set('level',idx<25?`${idx+1} / 25`:String(idx+1));
      const pb=r.querySelector('[data-do="pause"]');setText(pb,st.running?'Pause':(st.startedAt?'Reprendre':'Démarrer'));
      const paused=!!st.startedAt&&!st.running&&!st.finishedAt;
      r.classList.toggle('is-paused',paused);
      const badge=r.querySelector('[data-role="pausebadge"]');if(badge)badge.hidden=!paused;
      const levelSec=Math.max(1,Number(st.levels?.[idx]?.durationSec)||curDur*60);
      const remainSec=st.running&&st.deadline?Math.max(0,(Number(st.deadline)-Date.now())/1000):Math.max(0,Number(st.remainingSec)||0);
      const fill=r.querySelector('[data-role="progressfill"]');
      if(fill){const done=st.startedAt?Math.min(1,Math.max(0,1-remainSec/levelSec)):0;fill.style.transform='scaleX('+done.toFixed(4)+')';}
      r.classList.toggle('is-level-ending',!!st.running&&remainSec<=60);
    });
    if(ownerRole && st.activeReflectionTimer && Number(st.activeReflectionTimer.endsAt||0)<=Date.now() && !window.__bptStoppingExpiredTimer){window.__bptStoppingExpiredTimer=true;api()?.stopReflectionTimer?.().finally(()=>{window.__bptStoppingExpiredTimer=false})}
    refreshPersonalBounty();refreshLiveObjectives();refreshLiveRanking();scheduleFitLiveTexts();
    if(!repairTried){const bad=(st.levels||[]).slice(0,Math.min(25,(st.levels||[]).length)).some((lv,i)=>{const b=blindAt(i);return Number(lv?.sb)!==b.sb||Number(lv?.bb)!==b.bb});if(bad&&api()?.isOwner?.()){repairTried=true;api()?.repairStandardBlinds?.().catch(console.warn)}}
  }
  function enforceNav(){
    const apply=()=>{const desktop=window.innerWidth>900;const plus=$('bptMobileMoreTopBtn'),menu=$('bptMobileMoreTopMenu');if(desktop){plus?.style.setProperty('display','none','important');menu?.style.setProperty('display','none','important');if(menu)menu.hidden=true}else{plus?.style.removeProperty('display')}document.querySelector('[data-mobile-nav-view="profile"]')?.remove()};
    apply();window.addEventListener('resize',apply);setInterval(apply,1500);
  }
  let syncPending=false;
  function scheduleSync(){
    if(syncPending)return;
    syncPending=true;
    setTimeout(()=>{syncPending=false;sync();},0);
  }
  const obs=new MutationObserver(scheduleSync);
  function observe(){['live3Timer','live3Elapsed','live3EstimatedFinish','live3FinishDelta'].forEach(id=>{const n=$(id);if(n)obs.observe(n,{childList:true,subtree:true,characterData:true})})}
  window.addEventListener('resize',()=>{closeActionMenus();document.querySelectorAll('.bpt484-live').forEach(root=>delete root.dataset.fitSignature);scheduleFitLiveTexts();});
  // 10.4.167 — écran toujours allumé (Screen Wake Lock) sur l'appareil de l'ORGANISATEUR, tant que la partie est lancée
  // et non terminée, que l'écran Live (ou son plein écran) est affiché et que l'appli est au premier plan.
  // Le navigateur relâche le verrou quand l'appli passe en arrière-plan : il est redemandé au retour.
  // Navigateur sans Wake Lock (ancien iOS…) : aucun effet, aucune erreur.
  let wakeLock=null,wakeBusy=false;
  function wakeWanted(){
    if(!('wakeLock' in navigator)||document.visibilityState!=='visible')return false;
    const st=state();if(!st?.active||!st.startedAt||st.finishedAt)return false;
    const x=api();const owner=typeof x?.isOwner==='function'?!!x.isOwner():!!(st.ownerId&&String(st.ownerId)===String(x?.deviceId?.()));if(!owner)return false;
    const fs=$('live3Fullscreen');const fsOn=!!fs&&getComputedStyle(fs).display!=='none'&&fs.getBoundingClientRect().height>0;
    return !!$('live3')?.classList.contains('active')||fsOn;
  }
  async function updateWakeLock(){
    if(wakeBusy)return;wakeBusy=true;
    try{
      const want=wakeWanted();
      if(want&&(!wakeLock||wakeLock.released)){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener?.('release',()=>{wakeLock=null;});}
      else if(!want&&wakeLock&&!wakeLock.released){await wakeLock.release();wakeLock=null;}
    }catch(_e){wakeLock=null;} // refus (économie d'énergie, onglet masqué…) : nouvel essai au prochain contrôle
    finally{wakeBusy=false;}
  }
  window.BPTWakeLock={isActive:()=>!!(wakeLock&&!wakeLock.released),update:updateWakeLock};
  document.addEventListener('visibilitychange',updateWakeLock);
  function boot(){
    install();observe();setInterval(scheduleSync,500);setTimeout(scheduleFitLiveTexts,120);
    setInterval(updateWakeLock,3000);updateWakeLock();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
