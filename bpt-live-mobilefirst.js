(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').trim();
  let step=1,lastSig='',timer=null,resizeObserver=null;

  function legacy(){return {
    location:$('live3Location'),date:$('live3Date'),stack:$('live3Stack'),buyIn:$('live3BuyIn'),hours:$('live3TargetHours'),structure:$('live3StructureMode'),
    picker:$('live3PlayerPicker'),create:$('live3CreateBtn')
  }}
  function api(){return window.BPTLive3||null}
  function state(){return api()?.getState?.()||null}
  function activeView(){return $('live3')?.classList.contains('active')}

  function ensure(){
    let root=$('bptLandscapeLive');
    if(root)return root;
    root=document.createElement('div');
    root.id='bptLandscapeLive';
    root.innerHTML='<div class="bptll-shell"><header class="bptll-head"><div class="bptll-head-left"><div class="bptll-kicker" id="bptllKicker">PRÉPARATION</div><h2 class="bptll-title" id="bptllTitle">Paramètres de la partie</h2></div><div class="bptll-step" id="bptllStep">Étape 1 / 4</div></header><main class="bptll-body" id="bptllBody"></main><footer class="bptll-foot" id="bptllFoot"></footer></div>';
    $('live3')?.append(root);
    const rotate=document.createElement('div');
    rotate.id='bptLandscapeRotate';
    rotate.innerHTML='<div class="inner"><div class="icon">↻</div><strong>Tournez le téléphone</strong><span>Le Live BPT s’utilise en mode paysage pour garder tous les boutons, textes et joueurs visibles.</span></div>';
    document.body.append(rotate);
    resizeObserver=new ResizeObserver(()=>{});
    resizeObserver.observe(root);
    return root;
  }

  function fitViewport(){
    const root=ensure(),nav=$('nav');if(!root)return;
    const vv=window.visualViewport;
    const vh=Math.round(vv?.height||window.innerHeight||document.documentElement.clientHeight||600);
    // En Pré-Live / Live, l'interface métier occupe tout le viewport visible.
    // Le bandeau BPT et la navigation hôte sont masqués : aucune hauteur n'est réservée.
    const topEdge=0;
    const available=Math.max(210,vh);
    root.style.top=topEdge+'px';
    root.style.height=available+'px';
    $('bptLandscapeRotate')?.classList.toggle('is-visible',activeView());
    // La liste des joueurs gère sa propre zone scrollable ; aucun recalcul de grille nécessaire.
  }

  function setLiveFullscreen(v){
    document.documentElement.classList.toggle('bpt-live-landscape-open',!!v);
    document.body.classList.toggle('bpt-live-landscape-open',!!v);
  }

  function show(v,{fullscreen=v}={}){
    ensure().classList.toggle('is-visible',!!v);
    $('bptLandscapeRotate')?.classList.toggle('is-visible',!!v);
    setLiveFullscreen(fullscreen);
    requestAnimationFrame(fitViewport);
  }
  function title(kicker,label,n){$('bptllKicker').textContent=kicker;$('bptllTitle').textContent=label;$('bptllStep').textContent='Étape '+n+' / 4'}
  function button(label,primary,handler,disabled=false){const b=document.createElement('button');b.type='button';b.className='bptll-btn'+(primary?' primary':'');b.textContent=label;b.disabled=disabled;b.addEventListener('click',handler);return b}
  function footer(buttons){const f=$('bptllFoot');f.className='bptll-foot'+(buttons.length===1?' one':'');f.replaceChildren(...buttons)}

  // 10.4.73 — Étape 1 : partie « En live » (Live habituel) ou « En ligne » (cartes virtuelles, bpt-online.js).
  const MODE_KEY='bpt_live_mode';
  function liveMode(){try{return sessionStorage.getItem(MODE_KEY)==='online'?'online':'table'}catch(_e){return 'table'}}
  function setLiveMode(m){try{sessionStorage.setItem(MODE_KEY,m)}catch(_e){}
    // En ligne : structure adaptative proposée par défaut (modifiable).
    const st=legacy().structure;if(m==='online'&&st&&[...st.options].some(o=>o.value==='adaptive')){st.value='adaptive';st.dispatchEvent(new Event('change',{bubbles:true}));}
    renderStep1()}
  // Libellé du bouton en ligne selon l'état réel (partie en préparation, en cours, ou aucune).
  function paintOnlineButton(){const b=$('bptllOnlineGo');if(!b)return;const a=window.bptOnline?.active?.();
    b.textContent=!a?'Créer la table en ligne →':a.state==='waiting'?'Rejoindre la partie en ligne →':'Voir la partie en cours →';}
  setInterval(paintOnlineButton,1500);
  function paintOnlineBanner(){paintOnlineButton();
    const box=$('bptllOnlineBanner');if(!box)return;
    const list=(window.bptOnline?.openTables?.()||[]).filter(t=>t.status==='waiting');
    box.hidden=!list.length;
    box.replaceChildren(...list.slice(0,3).map(t=>{
      const n=Object.values(t.seats||{}).filter(s=>s&&s.name).length;
      const row=document.createElement('div');row.className='bptll-online-row';
      const txt=document.createElement('span');txt.innerHTML='<b>💻 Partie en ligne en attente</b><small></small>';
      txt.querySelector('small').textContent=`${t.name} · ${n} joueur${n>1?'s':''} inscrit${n>1?'s':''} · hôte ${t.host}`;
      row.append(txt,button('Rejoindre',true,()=>window.bptOnline.open(t.id)));
      return row;
    }));
  }
  document.addEventListener('bpt-online-tables',paintOnlineBanner);

  // 10.4.209 — Partie prévue aujourd'hui dans l'agenda : la créer avec les joueurs déjà inscrits (« présents »).
  // En ligne : salle d'attente avec leurs places réservées, lancement manuel par l'organisateur.
  // En live : étape 2, joueurs déjà cochés. Rien n'est proposé si une partie en ligne existe ou a déjà été jouée.
  function paintPlanned(){
    const box=$('bptllPlanned');if(!box)return;
    const ol=window.bptOnline,busy=!!ol?.active?.();
    const plans=(window.BPTAgenda?.todayPlans?.()||[]).filter(p=>p.mode!=='online'||(ol&&!busy&&!ol.playedPlan(p.id)));
    const sig=JSON.stringify(plans);if(box.dataset.sig===sig)return;box.dataset.sig=sig;
    box.hidden=!plans.length;
    box.replaceChildren(...plans.map(p=>{
      const online=p.mode==='online',n=p.present.length,row=document.createElement('div');row.className='bptll-online-row bptll-planned';
      const txt=document.createElement('span');txt.innerHTML='<b></b><small></small>';
      txt.querySelector('b').textContent=`📅 Partie prévue aujourd’hui · ${online?'💻 En ligne':'🃏 '+(p.location||'En live')}${p.time?' · '+p.time:''}`;
      txt.querySelector('small').textContent=n?`${n} inscrit${n>1?'s':''} : ${p.present.map(x=>x.split(' ')[0]).join(', ')}`:'Aucun inscrit pour l’instant';
      const label=n?`Créer avec ${n>1?`les ${n} inscrits`:'l’inscrit'} →`:'Créer la partie →';
      const b=button(label,true,async()=>{
        if(!online){
          try{sessionStorage.setItem(MODE_KEY,'table')}catch(_e){}
          if(!window.BPTAgenda.fillLive(p.id)){alert('La liste des joueurs se charge encore : réessayez dans un instant.');return;}
          step=2;render(true);return;
        }
        if(b.disabled)return;b.disabled=true;b.textContent='Création…';
        try{await ol.create({title:'',startStack:p.startStack,targetHours:p.targetHours,adaptive:true,
          counts:!!document.querySelector('#bptllBody .bptll-check input')?.checked,players:p.present,planId:p.id});}
        catch(e){alert('Création impossible : '+(e?.message||e));}
        finally{b.disabled=false;b.textContent=label;}
      });
      row.append(txt,b);return row;
    }));
  }
  setInterval(()=>{if(activeView())paintPlanned();},1500);

  function renderStep1(){
    ensure().querySelector('.bptll-shell')?.classList.remove('is-spectator-step');
    title('PRÉPARATION','Paramètres de la partie',1);
    const l=legacy(),body=$('bptllBody'),mode=liveMode(),online=mode==='online';
    const banner=document.createElement('div');banner.id='bptllOnlineBanner';banner.className='bptll-online-banner';banner.hidden=true;
    const planned=document.createElement('div');planned.id='bptllPlanned';planned.className='bptll-online-banner';planned.hidden=true;
    const modes=document.createElement('div');modes.className='bptll-mode';modes.setAttribute('role','radiogroup');modes.setAttribute('aria-label','Type de partie');
    [['table','🃏 En live','Cartes réelles, chrono et suivi'],['online','💻 En ligne','Chacun joue sur son appareil']].forEach(([id,label,sub])=>{
      const b=document.createElement('button');b.type='button';b.className='bptll-mode-btn'+(mode===id?' is-active':'');
      b.setAttribute('role','radio');b.setAttribute('aria-checked',String(mode===id));
      b.innerHTML='<b></b><small></small>';b.querySelector('b').textContent=label;b.querySelector('small').textContent=sub;
      b.addEventListener('click',()=>{if(mode!==id)setLiveMode(id)});modes.append(b);
    });
    const defs=[['Nom / lieu','text',l.location],['Date','date',l.date],['Tapis de départ','number',l.stack],['Buy-in (€)','number',l.buyIn],['Durée souhaitée','select',l.hours],['Structure','select',l.structure]]
      .filter(([label])=>!online||['Tapis de départ','Durée souhaitée','Structure'].includes(label));
    const form=document.createElement('div');form.className='bptll-form';
    defs.forEach(([label,type,src])=>{
      const wrap=document.createElement('div');wrap.className='bptll-field';
      const lab=document.createElement('label');lab.textContent=label;
      let el;
      if(type==='select'){
        el=document.createElement('select');
        [...(src?.options||[])].forEach(o=>{const x=document.createElement('option');x.value=o.value;x.textContent=o.textContent;x.selected=o.value===src.value;el.append(x)});
      }else{
        el=document.createElement('input');el.type=type;el.value=src?.value||'';
        if(src?.min)el.min=src.min;if(src?.step)el.step=src.step;
      }
      const sync=()=>{if(!src)return;src.value=el.value;src.dispatchEvent(new Event('input',{bubbles:true}));src.dispatchEvent(new Event('change',{bubbles:true}))};
      el.addEventListener('input',sync);el.addEventListener('change',sync);
      wrap.append(lab,el);form.append(wrap);
    });
    let counts=null;
    if(online){
      const wrap=document.createElement('label');wrap.className='bptll-field bptll-check';
      counts=document.createElement('input');counts.type='checkbox';
      wrap.append(counts,document.createTextNode(' Compter au championnat'));form.append(wrap);
    }
    body.replaceChildren(banner,planned,modes,form);
    paintOnlineBanner();paintPlanned();
    footer([
      button('← Retour',false,()=>{if(typeof window.showView==='function')window.showView('dashboard');}), // 10.4.33 : quitter la préparation
      online
        ? Object.assign(button('Créer la table en ligne →',true,()=>{
            if(!window.bptOnline){alert('Module en ligne indisponible.');return;}
            // Une seule partie en ligne à la fois : s'il en existe une, on l'ouvre au lieu d'en créer une autre.
            const act=window.bptOnline.active?.();if(act){window.bptOnline.open(act.id);return;}
            // 10.4.194 : bouton bloqué pendant la création (appuis répétés = plusieurs tables le 07/12).
            const go=document.getElementById('bptllOnlineGo');if(go?.disabled)return;if(go){go.disabled=true;go.dataset.label=go.textContent;go.textContent='Création…';}
            window.bptOnline.create({title:'',startStack:l.stack?.value,targetHours:l.hours?.value,adaptive:l.structure?.value!=='classic',counts:!!counts?.checked})
              .catch(e=>alert('Création impossible : '+(e?.message||e)))
              .finally(()=>{if(go&&go.isConnected){go.disabled=false;go.textContent=go.dataset.label||'Créer la table en ligne →';}});
          }),{id:'bptllOnlineGo'})
        : button('Continuer →',true,()=>{if(!String(l.location?.value||'').trim()){alert('Indiquez le nom / lieu de la partie.');return;}step=2;render(true)})
    ]);
  }

  function playerData(){
    return [...(legacy().picker?.querySelectorAll('label.bpt-live3-player-check')||[])].map(label=>{
      const cb=label.querySelector('input[type="checkbox"]');
      return {name:cb?.value||label.querySelector('span')?.textContent||'',checked:!!cb?.checked,cb};
    }).filter(x=>x.name);
  }

  function participationCount(name){
    try{
      if(typeof bptPlayerParticipationCount==='function')return Number(bptPlayerParticipationCount(name)||0);
    }catch(_e){}
    try{
      const target=norm(name);
      const rows=Array.isArray(db?.history)?db.history:[];
      return rows.reduce((n,row)=>norm(row?.player)===target?n+1:n,0);
    }catch(_e){return 0}
  }

  function nicknameFor(name){
    try{
      if(typeof playerNicknameInfo==='function')return String(playerNicknameInfo(name)?.primary||'').trim();
    }catch(_e){}
    try{
      const p=(db?.players||[]).find(x=>norm(x?.name)===norm(name));
      return String(p?.nickname||'').trim();
    }catch(_e){return ''}
  }

  function allPlayerData(){
    const selected=new Map(playerData().map(p=>[norm(p.name),p]));
    let players=[];
    try{players=Array.isArray(db?.players)?db.players:[]}catch(_e){}
    const seen=new Set(),out=[];
    players.forEach(rec=>{
      const name=String(rec?.name||'').trim();
      const key=norm(name);if(!name||seen.has(key))return;seen.add(key);
      const legacyRec=selected.get(key);
      out.push({
        name,
        nickname:nicknameFor(name),
        participations:participationCount(name),
        checked:!!legacyRec?.checked,
        cb:legacyRec?.cb||null
      });
    });
    selected.forEach((legacyRec,key)=>{
      if(seen.has(key))return;
      out.push({name:legacyRec.name,nickname:nicknameFor(legacyRec.name),participations:participationCount(legacyRec.name),checked:legacyRec.checked,cb:legacyRec.cb});
    });
    return out.sort((a,b)=>b.participations-a.participations||a.name.localeCompare(b.name,'fr',{sensitivity:'base'}));
  }

  function addPlayerDirect(name){
    const clean=String(name||'').trim().replace(/\s+/g,' ');if(!clean)return null;
    let rec=null;
    try{
      rec=(db?.players||[]).find(p=>norm(p?.name)===norm(clean))||null;
      if(rec){
        rec.active=true;
      }else{
        rec={name:clean,nickname:'',active:true};
        if(!Array.isArray(db.players))db.players=[];
        db.players.push(rec);
      }
      if(typeof saveDB==='function')saveDB();
      try{window.renderAll?.()}catch(_e){}
      try{window.bptNotifySettingsPlayers?.()}catch(_e){}
    }catch(_e){return null}

    const canonical=String(rec?.name||clean).trim();
    const picker=$('live3PlayerPicker');
    if(picker){
      let cb=[...picker.querySelectorAll('input[type="checkbox"]')].find(x=>norm(x.value)===norm(canonical));
      if(!cb){
        const label=document.createElement('label');label.className='bpt-live3-player-check';
        cb=document.createElement('input');cb.type='checkbox';cb.value=canonical;
        const span=document.createElement('span');span.textContent=canonical;
        label.append(cb,span);picker.append(label);
      }
      cb.checked=true;
      cb.dispatchEvent(new Event('change',{bubbles:true}));
    }
    return canonical;
  }

  let playerQuery='';

  function renderStep2(){
    ensure().querySelector('.bptll-shell')?.classList.remove('is-spectator-step');
    title('PRÉPARATION','Sélection des joueurs',2);
    const body=$('bptllBody');
    const all=allPlayerData();
    const shell=document.createElement('div');shell.className='bptll-playerselect';

    const tools=document.createElement('div');tools.className='bptll-player-tools';
    const search=document.createElement('input');
    search.type='search';search.className='bptll-player-search';search.placeholder='Rechercher un joueur (nom ou pseudo)…';search.autocomplete='off';search.value=playerQuery;
    const addBox=document.createElement('div');addBox.className='bptll-player-add';
    const addLabel=document.createElement('strong');addLabel.textContent='Ajouter un joueur';
    const addInput=document.createElement('input');addInput.type='text';addInput.placeholder='Nom du joueur…';addInput.autocomplete='off';
    const addBtn=button('Ajouter',true,()=>{const name=addInput.value.trim();if(!name){addInput.focus();return;}const added=addPlayerDirect(name);if(added){addInput.value='';playerQuery='';render(true)}});
    addInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addBtn.click()}});
    addBox.append(addLabel,addInput,addBtn);tools.append(search,addBox);

    const meta=document.createElement('div');meta.className='bptll-player-meta';
    const selectedCount=document.createElement('strong');
    const total=document.createElement('span');
    meta.append(selectedCount,total);

    const scroll=document.createElement('div');scroll.className='bptll-player-scroll';
    const grid=document.createElement('div');grid.className='bptll-player-list';
    scroll.append(grid);

    function updateSelected(){
      const n=all.filter(p=>p.checked).length;
      selectedCount.textContent=n+' sélectionné(s)';
    }

    function makeCard(p){
      const lab=document.createElement('label');lab.className='bptll-player-card'+(p.checked?' is-selected':'');
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=p.checked;
      const avatar=document.createElement('span');avatar.className='bptll-player-avatar';
      avatar.textContent=p.name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
      // 10.4.33 : avatar choisi ou couleur propre au joueur (comme dans le reste de l'appli)
      try{const id=typeof playerAvatarId==='function'?playerAvatarId(p.name):'';if(id){avatar.textContent='';const im=document.createElement('img');im.src=playerAvatarDataUrl(id);im.alt='';avatar.append(im);}else if(typeof bptAvatarColor==='function')avatar.style.background=bptAvatarColor(p.name);}catch(_e){}
      const copy=document.createElement('span');copy.className='bptll-player-copy';
      const name=document.createElement('strong');name.textContent=p.name;
      const stats=document.createElement('small');stats.textContent=p.participations+' participation'+(p.participations===1?'':'s');
      copy.append(name,stats);
      if(p.nickname){const nick=document.createElement('em');nick.textContent=p.nickname;copy.append(nick)}
      cb.addEventListener('change',()=>{
        if(p.cb){
          p.cb.checked=cb.checked;
          p.cb.dispatchEvent(new Event('change',{bubbles:true}));
          p.checked=cb.checked;
          lab.classList.toggle('is-selected',cb.checked);
          updateSelected();
        }else if(cb.checked){
          const added=addPlayerDirect(p.name);if(added){p.checked=true;render(true);}
        }
      });
      lab.append(cb,avatar,copy);return lab;
    }

    function draw(){
      playerQuery=search.value;
      const q=norm(playerQuery);
      const rows=all.filter(p=>!q||norm(p.name).includes(q)||norm(p.nickname).includes(q));
      grid.replaceChildren();
      rows.forEach(p=>grid.append(makeCard(p)));
      if(!rows.length){
        const empty=document.createElement('div');empty.className='bptll-player-empty';empty.textContent='Aucun joueur trouvé.';grid.append(empty);
      }
      total.textContent=rows.length+' joueur'+(rows.length===1?'':'s');
      updateSelected();
    }

    search.addEventListener('input',draw);
    shell.append(tools,meta,scroll);body.replaceChildren(shell);

    footer([
      button('← Retour',false,()=>{step=1;render(true)}),
      button('Continuer →',true,()=>{const n=playerData().filter(x=>x.checked).length;if(n<2){alert('Sélectionnez au moins 2 joueurs.');return;}legacy().create?.click()})
    ]);
    requestAnimationFrame(draw);
  }

  function renderStep3(st){
    title('AVANT LE LANCEMENT','🔮 Vos pronos',3);
    const body=$('bptllBody'),players=(st.players||[]).map(p=>p.name),raw=String(api()?.getIdentityName?.()||'').trim();
    const identity=players.find(p=>norm(p)===norm(raw))||raw,me=st?.betting?.bets?.[identity]||{},can=!!identity&&players.some(p=>norm(p)===norm(identity));
    const allBets=st?.betting?.bets||{};

    const shell=document.createElement('div');shell.className='bptll-bets-split';

    /* Colonne gauche : pari du joueur connecté. */
    const mine=document.createElement('section');mine.className='bptll-my-bet';
    const mineTitle=document.createElement('div');mineTitle.className='bptll-panel-title';
    mineTitle.innerHTML='<strong>Mon prono</strong><small>'+(identity?'Connecté : '+identity:'Connexion joueur requise')+'</small>';
    mine.append(mineTitle);

    const mineGrid=document.createElement('div');mineGrid.className='bptll-my-bet-grid';
    ['winner','firstEliminated'].forEach(type=>{
      const card=document.createElement('div');card.className='bptll-bet-card';
      const head=document.createElement('div');head.className='bptll-bet-head';
      // 10.4.190 — cote de chaque joueur affichée ; points gagnés = cote figée au choix
      const B=window.BPTBetting,odds=st?.betting?.odds||{},F=v=>B?.fmtOdd?B.fmtOdd(v):String(v);
      const oddFor=name=>me[type]===name&&Number(me[type+'Odds'])>0?Number(me[type+'Odds']):Number(odds?.[type]?.[name])||0;
      head.innerHTML='<strong>'+(type==='winner'?'Vainqueur':'1er éliminé')+'</strong><span>'+(me[type]&&oddFor(me[type])?'+'+F(oddFor(me[type]))+' pts si réussi':'points = cote')+'</span>';
      const sel=document.createElement('select');sel.className='bptll-select';sel.disabled=!can; // 10.4.187 : modifiable jusqu'au lancement
      const none=document.createElement('option');none.value='';none.textContent='Pas de prono';sel.append(none);
      players.slice().sort((a,b)=>a.localeCompare(b,'fr')).forEach(name=>{
        const o=document.createElement('option');o.value=name;o.textContent=name+(oddFor(name)?' · cote '+F(oddFor(name)):'');o.selected=me[type]===name;sel.append(o)
      });
      sel.addEventListener('change',async()=>{await api()?.setLivePrediction?.(type,sel.value);render(true)});
      card.append(head,sel);mineGrid.append(card);
    });
    mine.append(mineGrid);

    const confirm=document.createElement('div');confirm.className='bptll-confirm';
    const copy=document.createElement('div');copy.className='bptll-confirm-copy';
    const hasPick=!!(me.winner||me.firstEliminated);
    const strong=document.createElement('strong');strong.textContent=!can?'Connexion joueur requise':hasPick?'✓ Prono enregistré':'Choisissez vos pronos';
    const small=document.createElement('small');small.textContent=!can?'Connectez-vous avec un joueur de la partie.':hasPick&&me.source==='agenda'?'Repris de l’agenda · modifiable jusqu’au lancement':'Sans argent · enregistré dès le choix';copy.append(strong,small);
    confirm.append(copy);mine.append(confirm);

    /* Colonne droite : uniquement les choix validés sont dévoilés. */
    const others=document.createElement('section');others.className='bptll-other-bets';
    const otherPlayers=[...players,...Object.keys(allBets).filter(n=>!players.some(p=>norm(p)===norm(n)))].filter(name=>norm(name)!==norm(identity)); // 10.4.187 : + pronostiqueurs de l'agenda qui ne jouent pas
    const confirmedCount=players.filter(name=>allBets[name]?.confirmed===true).length;
    const othersTitle=document.createElement('div');othersTitle.className='bptll-panel-title bptll-panel-title-row';
    othersTitle.innerHTML='<div><strong>Pronos des autres</strong><small>Mise à jour en temps réel</small></div><em>'+confirmedCount+' / '+players.length+' prono'+(confirmedCount>1?'s':'')+'</em>';
    others.append(othersTitle);

    const list=document.createElement('div');list.className='bptll-other-bets-list';
    const choiceText=(bet)=>{
      if(!bet?.confirmed)return '<span class="bptll-waiting">Pas encore de prono</span>';
      const w=String(bet.winner||'').trim(),f=String(bet.firstEliminated||'').trim();
      if(!w&&!f)return '<span class="bptll-no-bet">Pas de prono</span>';
      const parts=[];
      if(w)parts.push('<span><b>'+esc(w)+'</b> vainqueur</span>');
      else parts.push('<span class="bptll-no-bet">Pas de prono vainqueur</span>');
      if(f)parts.push('<span><b>'+esc(f)+'</b> éliminé en premier</span>');
      else parts.push('<span class="bptll-no-bet">Pas de prono 1er éliminé</span>');
      return parts.join('<i>·</i>');
    };
    otherPlayers.forEach(name=>{
      const row=document.createElement('div');row.className='bptll-other-bet-row'+(allBets[name]?.confirmed===true?' is-confirmed':'');
      row.innerHTML='<strong>'+esc(name)+'</strong><div>'+choiceText(allBets[name])+'</div>';
      list.append(row);
    });
    if(!otherPlayers.length){const empty=document.createElement('div');empty.className='bptll-other-empty';empty.textContent='Aucun autre participant.';list.append(empty)}
    others.append(list);

    shell.append(mine,others);body.replaceChildren(shell);
    const owner=!!api()?.isOwner?.();
    const spectator=!owner;
    ensure().querySelector('.bptll-shell')?.classList.toggle('is-spectator-step',spectator);
    footer(spectator
      ? []
      : [button('← Retour aux paramètres',false,()=>api()?.returnToPreGameSettings?.()),button('▶ Révéler le bounty',true,()=>api()?.launchPreGame?.())]
    );
  }

  function renderStep4(st){
    title('AVANT LE LANCEMENT','Type de bounty révélé',4);
    const body=$('bptllBody'),individual=st.bountyMode==='individual',age=Date.now()-Number(st.bountyModeRevealAt||Date.now()),drawing=age<1600;
    const wrap=document.createElement('div');wrap.className='bptll-bounty';
    const icon=document.createElement('div');icon.className='bptll-bounty-icon';icon.textContent=drawing?'🎲':individual?'🃏':'🎯';
    const lab=document.createElement('div');lab.className='bptll-bounty-label';lab.textContent=drawing?'LE BOUNTY DE CE SOIR…':'LE SORT A CHOISI !';
    const name=document.createElement('div');name.className='bptll-bounty-name';name.textContent=drawing?'COMMUN OU INDIVIDUEL ?':individual?'BOUNTYS INDIVIDUELS SECRETS':'BOUNTY COMMUN SECRET';
    const p=document.createElement('p');p.textContent=drawing?'Tirage en cours…':individual?'Chaque joueur reçoit sa propre mission secrète.':'Une même cible secrète pour toute la table.';
    wrap.append(icon,lab,name,p);body.replaceChildren(wrap);
    const owner=!!api()?.isOwner?.();
    ensure().querySelector('.bptll-shell')?.classList.toggle('is-spectator-step',!owner);
    footer(owner
      ? [button('← Retour aux pronos',false,()=>api()?.returnToBetting?.()),button(drawing?'Tirage en cours…':'▶ Lancer la partie',true,()=>api()?.startAfterBountyReveal?.(),drawing)]
      : []
    );
    if(drawing)setTimeout(()=>render(true),1700);
  }

  function render(force=false){
    ensure();fitViewport();
    if(!activeView()){show(false,{fullscreen:false});return}
    const st=state();let mode;
    if(st?.active&&!st.startedAt&&st.bountyModeRevealPending)mode='4';
    else if(st?.active&&!st.startedAt&&st.preGamePending)mode='3';
    else if(st?.active)mode='game';
    else mode=String(step);
    if(mode==='game'){show(false,{fullscreen:true});return}
    show(true);
    const sig=mode+'|'+JSON.stringify(st?{sid:st.sessionId,pre:st.preGamePending,b:st.bountyModeRevealPending,at:st.bountyModeRevealAt,bets:st.betting?.bets,players:(st.players||[]).map(p=>p.name)}:{step});
    if(!force&&sig===lastSig)return;lastSig=sig;
    if(mode==='1')renderStep1();else if(mode==='2')renderStep2();else if(mode==='3')renderStep3(st);else if(mode==='4')renderStep4(st);
  }

  function boot(){
    ensure();fitViewport();render(true);
    const rerender=()=>{
      fitViewport();
      const ae=document.activeElement;
      const editing=!!(ae&&ae.closest?.('#bptLandscapeLive')&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName));
      if(editing)return;
      render(true);
    };
    window.addEventListener('resize',rerender,{passive:true});
    window.visualViewport?.addEventListener('resize',rerender,{passive:true});
    window.visualViewport?.addEventListener('scroll',fitViewport,{passive:true});
    window.addEventListener('orientationchange',()=>setTimeout(rerender,120),{passive:true});
    timer=setInterval(()=>render(false),500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
