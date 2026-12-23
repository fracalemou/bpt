/* BPT 10.4.31 (10.4.176 : live + en ligne le même jour, réponses saisies par l’auteur) — Agenda des parties (encart sur l'Accueil + calendrier).
   - Onglet « Agenda » : calendrier mensuel avec les parties proposées (à venir) et jouées (passées).
   - Tout joueur connecté peut proposer une partie (date, heure, lieu, durée, tapis) ;
     seul son auteur (ou le Dealer) peut la modifier / supprimer.
   - Réponses : Présent / Peut-être / Absent, modifiables à tout moment.
   - Bandeau d'invitation à l'ouverture de l'appli tant que le joueur n'a pas répondu.
   - Le jour de la partie, la préparation du Live est préremplie (lieu, date, durée, tapis,
     joueurs « présents » cochés).
   - Clic sur une partie passée : ouverture de son détail dans l'onglet Parties.
   Données : bpt/agenda_v2/{id} = {id,date,time,location,mode:"table"|"online",targetHours,startStack,createdBy,createdAt,responses:{nom:choix}} */
(function(){
  'use strict';
  const PATH='bpt/agenda_v2',CACHE='bpt_agenda_v2_cache',INVITE_DAYS=21;
  const CHOICES=[['present','✓ Présent'],['maybe','? Peut-être'],['absent','✕ Absent']];
  const CHOICE_LABEL={present:'Présents',maybe:'Peut-être',absent:'Absents',pending:'Sans réponse'};
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad=n=>String(n).padStart(2,'0');
  const isoOf=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const todayIso=()=>isoOf(new Date());
  const longDate=iso=>new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const shortDay=iso=>new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLocaleLowerCase('fr').trim();

  let events=[],cursor=null,selectedIso='',editing=false,addMode='online',bound=false,live=false;

  // ---------- Contexte appli ----------
  function me(){
    try{const n=String(window.BPTLive3?.getIdentityName?.()||'').trim();if(n)return n;}catch(_e){}
    try{return String(localStorage.getItem('bpt_live3_identity_name')||'').trim();}catch(_e){return '';}
  }
  function appDb(){try{return typeof db!=='undefined'?db:null;}catch(_e){return null;}}
  function activePlayers(){
    const d=appDb();
    return [...new Set((d?.players||[]).filter(p=>p&&p.name&&p.active!==false).map(p=>String(p.name).trim()))]
      .sort((a,b)=>a.localeCompare(b,'fr'));
  }
  function isDealer(){try{return typeof isDealerIdentity==='function'&&!!isDealerIdentity();}catch(_e){return false;}}
  function canEdit(e){const n=me();return !!n&&(norm(e.createdBy)===norm(n)||isDealer());}
  function fbRef(){try{return window.bptFirebaseDb?.()?.ref?.(PATH)||null;}catch(_e){return null;}}

  // Parties jouées (saison chargée), regroupées par date.
  function playedGames(){
    const d=appDb();const map=new Map();
    for(const r of (d?.history||[])){
      if(!r||!r.date||!r.game)continue;
      const key=`${r.season||''}|${r.game}`;
      if(!map.has(key))map.set(key,{date:String(r.date).slice(0,10),game:Number(r.game),season:r.season||'',location:r.location||'',rows:[]});
      map.get(key).rows.push(r);
    }
    return [...map.values()].map(g=>({...g,winner:g.rows.find(x=>Number(x.place)===1)?.player||'',players:g.rows.length}));
  }

  // ---------- Données ----------
  const normalize=v=>Object.entries(v||{}).map(([id,e])=>({...e,id:e?.id||id})).filter(e=>e&&e.date)
    .sort((a,b)=>String(a.date+(a.time||'')).localeCompare(String(b.date+(b.time||''))));
  function saveCache(){try{localStorage.setItem(CACHE,JSON.stringify(events));}catch(_e){}}
  function readCache(){try{return JSON.parse(localStorage.getItem(CACHE)||'[]');}catch(_e){return [];}}
  async function connect(){
    events=readCache();render();
    for(let i=0;i<40&&!fbRef();i++){
      try{await window.bptFirebaseEnsure?.();}catch(_e){}
      if(!fbRef())await new Promise(r=>setTimeout(r,500));
    }
    const ref=fbRef();if(!ref||live)return;
    live=true;
    ref.on('value',snap=>{events=normalize(snap.val());saveCache();render();});
  }
  async function saveEvent(e){
    const ref=fbRef();
    events=events.filter(x=>x.id!==e.id).concat(e);events=normalize(Object.fromEntries(events.map(x=>[x.id,x])));
    saveCache();render();
    // 10.4.187 — update sans les pronos : modifier la partie (date, lieu) n'efface pas les pronos des joueurs.
    if(ref){const {pronos,...rest}=e;await ref.child(e.id).update(rest);}
  }
  async function removeEvent(e){
    const ref=fbRef();events=events.filter(x=>x.id!==e.id);saveCache();render();
    if(ref)await ref.child(e.id).remove();
  }
  async function respond(e,choice){
    const n=me();if(!n){alert('Connectez-vous avec votre nom de joueur pour répondre.');return;}
    e.responses={...(e.responses||{}),[n]:choice};
    const hb=$('bptAgendaHome');if(hb)delete hb.dataset.sig;
    const ref=fbRef();saveCache();render();
    if(ref)await ref.child(e.id).child('responses').child(n).set(choice);
    // Le joueur répond lui-même : la mention « saisi par » disparaît.
    if(e.responsesBy&&Object.keys(e.responsesBy).some(k=>norm(k)===norm(n))){
      const k=Object.keys(e.responsesBy).find(k=>norm(k)===norm(n));delete e.responsesBy[k];saveCache();
      if(ref)await ref.child(e.id).child('responsesBy').child(k).remove();
    }
  }
  // 10.4.176 — L'auteur de la partie (ou le Dealer) saisit la réponse d'un joueur reçue par téléphone, SMS…
  // choice=null efface la réponse. responsesBy garde qui l'a saisie (affiché « 📞 » dans les réponses).
  async function setResponseFor(e,name,choice){
    const n=me();if(!canEdit(e))return;
    const key=Object.keys(e.responses||{}).find(k=>norm(k)===norm(name))||name;
    const self=norm(name)===norm(n);
    e.responses={...(e.responses||{})};e.responsesBy={...(e.responsesBy||{})};
    if(choice)e.responses[key]=choice;else delete e.responses[key];
    if(choice&&!self)e.responsesBy[key]=n;else delete e.responsesBy[key];
    const hb=$('bptAgendaHome');if(hb)delete hb.dataset.sig;
    const ref=fbRef();saveCache();render();
    if(ref){const r=ref.child(e.id);
      await (choice?r.child('responses').child(key).set(choice):r.child('responses').child(key).remove());
      await (choice&&!self?r.child('responsesBy').child(key).set(n):r.child('responsesBy').child(key).remove());}
  }
  // ---------- 10.4.187 — Pronos avant la partie (sans argent) ----------
  // bpt/agenda_v2/{id}/pronos/{clé du joueur} = {name,winner,firstEliminated,at}. Candidats : joueurs « Présent » et
  // « Peut-être ». Tout joueur connecté peut pronostiquer, et voit les pronos des autres (avec les noms).
  // Fermés au lancement du Live de la partie (repris alors dans l'écran d'avant-partie) ou une fois la date passée.
  const PRONO_TYPES=[['winner','🏆 Vainqueur','Vainqueur',3],['firstEliminated','💥 1er éliminé','1er éliminé',2]];
  // 10.4.190 — cotes affichées avant le vote (historique des joueurs « Présent » / « Peut-être ») ; points gagnés = cote,
  // figée dans le prono au moment du vote.
  function pronoOdds(e){const c=pronoCandidates(e);if(c.length<2)return null;
    try{return window.BPTBetting?.buildOdds?.(c,appDb()?.history||[])||null;}catch(_e){return null;}}
  const oddTxt=v=>v?(window.BPTBetting?.fmtOdd?.(v)||String(v)):'';
  const PRONO_RULE='points gagnés = cote du joueur choisi';
  const pronoKey=n=>String(n||'').trim().replace(/[.#$\[\]\/]/g,'_');
  function pronoCandidates(e){const g=grouped(e);return [...g.present,...g.maybe].sort((a,b)=>a.localeCompare(b,'fr'));}
  function pronosOf(e){
    return Object.entries(e?.pronos||{}).map(([k,v])=>({key:k,name:String(v?.name||k),winner:String(v?.winner||''),firstEliminated:String(v?.firstEliminated||''),winnerOdds:Number(v?.winnerOdds)||0,firstEliminatedOdds:Number(v?.firstEliminatedOdds)||0,at:Number(v?.at)||0}))
      .filter(p=>p.winner||p.firstEliminated).sort((a,b)=>a.at-b.at);
  }
  function myProno(e){const n=norm(me());return n?pronosOf(e).find(p=>norm(p.name)===n)||null:null;}
  function pronoLocked(e){
    if(!e||e.date<todayIso())return true;
    try{const st=window.BPTLive3?.getState?.();if(st?.active&&liveTodayEvent()?.id===e.id)return true;}catch(_e){}
    return false;
  }
  function pronoTally(e,type){
    const m=new Map();
    for(const p of pronosOf(e)){if(!p[type])continue;const k=p[type];(m.get(k)||m.set(k,[]).get(k)).push(p.name);}
    return [...m.entries()].map(([pick,voters])=>({pick,voters})).sort((a,b)=>b.voters.length-a.voters.length||a.pick.localeCompare(b.pick,'fr'));
  }
  async function setProno(e,type,pick){
    const n=me();if(!n){alert('Connectez-vous avec votre nom de joueur pour pronostiquer.');return false;}
    if(pronoLocked(e)){alert('Les pronos de cette partie sont fermés : la partie a commencé.');render();return false;}
    const cur=myProno(e),key=cur?.key||pronoKey(n);
    const odds=pronoOdds(e)||{};
    const next={name:n,winner:cur?.winner||'',firstEliminated:cur?.firstEliminated||'',winnerOdds:cur?.winnerOdds||0,firstEliminatedOdds:cur?.firstEliminatedOdds||0,[type]:String(pick||''),at:Date.now()};
    next[type+'Odds']=pick?Number(odds[type]?.[pick])||0:0; // cote figée au vote
    for(const t of ['winnerOdds','firstEliminatedOdds'])if(!next[t])delete next[t];
    if(next.winner&&next.winner===next.firstEliminated){alert('Un même joueur ne peut pas être à la fois vainqueur et 1er éliminé.');render();return false;}
    e.pronos={...(e.pronos||{})};
    if(next.winner||next.firstEliminated)e.pronos[key]=next;else delete e.pronos[key];
    const hb=$('bptAgendaHome');if(hb)delete hb.dataset.sig;
    saveCache();render();
    const ref=fbRef();
    if(e.pronos[key])pronoNewsSeen(); // premier prono : la carte « NOUVEAU » a rempli son rôle
    if(ref){const r=ref.child(e.id).child('pronos').child(key);await (e.pronos[key]?r.set(next):r.remove());}
    return true;
  }
  function pronosHtml(e){
    const n=me(),locked=pronoLocked(e),cands=pronoCandidates(e),mine=myProno(e)||{},count=pronosOf(e).length,odds=pronoOdds(e)||{};
    // 10.4.190 — cote affichée à côté de chaque joueur ; mon choix garde la cote figée au vote
    const oddFor=(type,p)=>mine[type]===p&&mine[type+'Odds']?mine[type+'Odds']:odds[type]?.[p];
    const select=([type,label])=>{
      const opts=[...new Set([...cands,mine[type]].filter(Boolean))];
      return `<label class="bpt-ag-prono-pick"><span>${label}</span><select data-ag-prono="${type}"${locked||!n?' disabled':''}>
        <option value="">— Choisir —</option>${opts.map(p=>`<option value="${esc(p)}"${mine[type]===p?' selected':''}>${esc(p)}${cands.includes(p)?(oddFor(type,p)?' · cote '+oddTxt(oddFor(type,p)):''):' (absent)'}</option>`).join('')}</select></label>`;
    };
    const oddsBoard=([type,label])=>{const o=odds[type]||{};const list=cands.filter(p=>o[p]).sort((a,b)=>o[a]-o[b]||a.localeCompare(b,'fr'));
      return list.length?`<div class="bpt-ag-prono-col bpt-ag-prono-odds"><h5>Cotes · ${label}</h5><ul>${list.map(p=>`<li><b>${esc(p)}</b><span class="bpt-ag-prono-cote">${oddTxt(o[p])}</span></li>`).join('')}</ul></div>`:'';};
    const mineBlock=locked?'<p class="muted bpt-ag-prono-note">Pronos fermés : la partie a commencé.</p>'
      :!n?'<p class="muted bpt-ag-prono-note">Connectez-vous avec votre nom de joueur pour pronostiquer.</p>'
      :cands.length<2?'<p class="muted bpt-ag-prono-note">Les pronos s’ouvrent dès que 2 joueurs ont répondu « Présent » ou « Peut-être ».</p>'
      :`<div class="bpt-ag-prono-mine">${PRONO_TYPES.map(select).join('')}</div>`;
    const col=([type,label])=>{const t=pronoTally(e,type);
      return `<div class="bpt-ag-prono-col"><h5>${label}</h5>${t.length?`<ul>${t.map(x=>`<li><b>${esc(x.pick)}</b><span class="bpt-ag-prono-n">${x.voters.length}</span><small>${x.voters.map(esc).join(', ')}</small></li>`).join('')}</ul>`:'<p class="muted">Aucun vote</p>'}</div>`;};
    return `<div class="bpt-ag-pronos"><div class="bpt-ag-pronos-head"><h4>🔮 Pronos${pronoNew()?' '+NEW_BADGE:''}</h4><small>${count} prono${count>1?'s':''} · ${PRONO_RULE}</small></div>
      ${cands.length>=2&&!locked?`<div class="bpt-ag-prono-tally bpt-ag-prono-oddsboard">${PRONO_TYPES.map(oddsBoard).join('')}</div><p class="bpt-ag-prono-oddsnote">Cote calculée d’après les victoires et les 1res sorties de chacun : plus le choix est osé, plus il rapporte. La cote est figée au moment de ton vote.</p>`:''}
      ${mineBlock}<div class="bpt-ag-prono-tally">${PRONO_TYPES.map(col).join('')}</div>
      ${count&&!locked?'<div class="bpt-ag-actions"><button type="button" class="bpt-ag-wa" data-ag-prono-wa><span class="bpt-ag-wa-ico" aria-hidden="true">💬</span>Lancer le débat sur WhatsApp</button></div>':''}</div>`;
  }
  // 10.4.189 — Mise en avant de la nouveauté jusqu'au 31/01/2027 : carte « NOUVEAU » sur l'Accueil (fermée par ×,
  // ou d'elle-même au premier prono) et badges « NOUVEAU » sur l'encart, le bloc Pronos et l'onglet Pronostiqueurs.
  const PRONO_NEW_UNTIL='2027-01-31',PRONO_NEW_KEY='bpt_pronos_news_seen_v1';
  const pronoNew=()=>todayIso()<=PRONO_NEW_UNTIL;
  const NEW_BADGE='<span class="bpt-new-badge">NOUVEAU</span>';
  function pronoNewsVisible(){if(!pronoNew())return false;try{return localStorage.getItem(PRONO_NEW_KEY)!=='1';}catch(_e){return true;}}
  function pronoNewsSeen(){try{localStorage.setItem(PRONO_NEW_KEY,'1');}catch(_e){}const hb=$('bptAgendaHome');if(hb)delete hb.dataset.sig;}
  function pronoNewsHtml(e){
    if(!pronoNewsVisible())return '';
    const canVote=!!(e&&me()&&!pronoLocked(e)&&pronoCandidates(e).length>=2);
    return `<div class="bpt-ag-prono-news" role="note"><button type="button" class="bpt-ag-prono-news-x" data-ag-prono-news-close aria-label="Fermer">×</button>
      <div class="bpt-ag-prono-news-head">${NEW_BADGE}<b>🔮 Les pronos BPT</b></div>
      <p>Avant chaque partie, pronostique le <b>vainqueur</b> et le <b>1er éliminé</b>. Sans argent : chaque joueur a une <b>cote</b>, affichée avant le vote, et un prono réussi rapporte <b>autant de points que la cote</b>. Un classement des pronostiqueurs avec le Devin de la saison.</p>
      <p class="bpt-ag-prono-news-sub">Les votes de chacun sont visibles : à vous de chambrer avant la partie !</p>
      <div class="bpt-ag-prono-news-actions">${canVote?'<button type="button" class="btn bpt-ag-primary" data-ag-prono-open>🔮 Faire mon prono</button>':e?'':'<span class="muted">Dès qu’une partie est proposée, les pronos s’ouvrent.</span>'}<button type="button" class="bpt-ag-link" data-ag-prono-rank>🏆 Classement des pronostiqueurs</button></div></div>`;
  }
  function markRankingTabNew(){
    const b=$('rankingBetsModeBtn');if(!b)return;
    const has=!!b.querySelector('.bpt-new-badge');
    if(pronoNew()&&!has)b.insertAdjacentHTML('beforeend',' '+NEW_BADGE);
    if(!pronoNew()&&has)b.querySelector('.bpt-new-badge').remove();
  }
  async function openPronoRanking(){
    if(typeof window.showView==='function')await window.showView('ranking');
    try{if(typeof setRankingMode==='function')setRankingMode('bets');}catch(_e){}
  }
  function bindPronos(root,e){
    root.querySelectorAll('[data-ag-prono]').forEach(s=>s.onchange=()=>setProno(e,s.dataset.agProno,s.value));
    root.querySelectorAll('[data-ag-prono-wa]').forEach(b=>b.onclick=()=>openWa(pronoDebateText(e)));
  }
  // Texte WhatsApp du débat (symboles simples uniquement, cf. inviteText).
  function pronoDebateText(e){
    const where=e.mode==='online'?'En ligne':(e.location||'');
    const L=['♠ ♥  *PRONOS BPT*  ♦ ♣','',`★ *${longDate(e.date).replace(/^./,c=>c.toUpperCase())}*${where?' · '+where:''}`];
    for(const [type,,label] of PRONO_TYPES){
      const t=pronoTally(e,type);if(!t.length)continue;
      const o=(pronoOdds(e)||{})[type]||{};
      L.push('',`*${label}*`);t.forEach(x=>L.push(`- ${x.pick}${o[x.pick]?' (cote '+oddTxt(o[x.pick])+')':''} : ${x.voters.length} vote${x.voters.length>1?'s':''} (${x.voters.join(', ')})`));
    }
    L.push('','_Qui a raison ? Un prono réussi rapporte autant de points que la cote._','','➜ *Fais ton prono dans l’appli BPT* :',appUrl());
    return L.join('\n');
  }
  function openWa(text){
    const url='https://wa.me/?text='+encodeURIComponent(text);
    const w=window.open(url,'_blank','noopener');
    if(!w)location.href=url;
  }
  function byOf(e,name){const k=Object.keys(e.responsesBy||{}).find(k=>norm(k)===norm(name));return k?e.responsesBy[k]:'';}
  let respEditId='';
  function respEditorHtml(e){
    const names=[...new Set([...activePlayers(),...Object.keys(e.responses||{})])].sort((a,b)=>a.localeCompare(b,'fr'));
    const cur=name=>{const k=Object.keys(e.responses||{}).find(k=>norm(k)===norm(name));return k?e.responses[k]:'';};
    return `<div class="bpt-ag-resp-edit" style="margin-top:10px"><p class="muted" style="margin:0 0 8px">Réponses reçues par téléphone, SMS… : touchez le choix du joueur (✕ barré = effacer).</p>
      ${names.map(name=>{const c=cur(name);return `<div style="display:flex;align-items:center;gap:6px;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(127,127,127,.15)">
        <span style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span>
        <span style="display:flex;gap:4px;flex:0 0 auto">${CHOICES.map(([k,t])=>`<button type="button" class="bpt-ag-choice is-${k}${c===k?' is-active':''}" style="min-width:38px;padding:4px 8px" data-ag-set="${esc(name)}" data-ag-set-choice="${k}" title="${esc(t)}">${t.split(' ')[0]}</button>`).join('')}
        <button type="button" class="bpt-ag-choice" style="min-width:34px;padding:4px 6px;${c?'':'visibility:hidden'}" data-ag-set="${esc(name)}" data-ag-set-choice="" title="Effacer la réponse">⌫</button></span></div>`;}).join('')}
      <div class="bpt-ag-actions"><button type="button" class="btn ghost" data-ag-resp-close>Terminé</button></div></div>`;
  }

  function grouped(e){
    const r=e.responses||{};const out={present:[],maybe:[],absent:[],pending:[]};
    const answered=new Set();
    for(const [name,v] of Object.entries(r)){if(out[v]){out[v].push(name);answered.add(norm(name));}}
    for(const p of activePlayers())if(!answered.has(norm(p)))out.pending.push(p);
    for(const k of Object.keys(out))out[k].sort((a,b)=>a.localeCompare(b,'fr'));
    return out;
  }
  function myChoice(e){const n=norm(me());const hit=Object.entries(e.responses||{}).find(([k])=>norm(k)===n);return hit?hit[1]:'';}
  function nextInvite(){
    const n=me();if(!n)return null;
    const t=todayIso(),max=new Date();max.setDate(max.getDate()+INVITE_DAYS);const m=isoOf(max);
    return events.find(e=>e.date>=t&&e.date<=m&&!myChoice(e))||null;
  }
  function eventFor(iso){return events.find(e=>e.date===iso)||null;}
  // 10.4.176 — Une partie en live ET une partie en ligne possibles le même jour (au plus une de chaque).
  function eventsFor(iso){return events.filter(e=>e.date===iso);}
  const modeOf=e=>e?.mode==='online'?'online':'table';
  const MODE_TITLE={table:'🃏 En live',online:'💻 En ligne'};
  function sameModeOn(iso,mode,exceptId){return events.find(e=>e.date===iso&&modeOf(e)===mode&&e.id!==exceptId)||null;}
  function nextEvent(){
    const t=todayIso(),max=new Date();max.setDate(max.getDate()+INVITE_DAYS);const m=isoOf(max);
    return events.find(e=>e.date>=t&&e.date<=m)||null;
  }
  function whenLabel(iso){
    const t=todayIso(),tm=new Date();tm.setDate(tm.getDate()+1);
    if(iso===t)return 'ce soir';if(iso===isoOf(tm))return 'demain';return longDate(iso);
  }

  // ---------- Rendu : calendrier ----------
  function renderCalendar(){
    const host=$('bptAgendaDays');if(!host)return;
    const y=cursor.getFullYear(),m=cursor.getMonth(),t=todayIso();
    $('bptAgendaMonth').textContent=new Date(y,m,1).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
    const played=playedGames();
    host.replaceChildren();
    const first=(new Date(y,m,1).getDay()+6)%7,last=new Date(y,m+1,0).getDate();
    for(let i=0;i<first;i++){const s=document.createElement('span');s.className='bpt-ag-day is-empty';host.append(s);}
    for(let d=1;d<=last;d++){
      const iso=`${y}-${pad(m+1)}-${pad(d)}`,e=eventFor(iso),g=played.find(x=>x.date===iso),both=eventsFor(iso).length>1;
      const b=document.createElement('button');b.type='button';b.className='bpt-ag-day';
      if(iso===t)b.classList.add('is-today');
      if(iso<t)b.classList.add('is-past');
      if(e&&!g)b.classList.add('is-planned');
      if(g)b.classList.add('is-played');
      if(iso===selectedIso)b.classList.add('is-selected');
      const mine=e?myChoice(e):'';
      b.innerHTML=`<span class="bpt-ag-num">${d}</span>${g?'<span class="bpt-ag-tag">♠</span>':both?'<span class="bpt-ag-tag">🃏💻</span>':e?`<span class="bpt-ag-tag">${grouped(e).present.length}✓</span>`:''}${e&&!g&&mine?`<span class="bpt-ag-mine is-${mine}"></span>`:''}`;
      b.title=g?`Partie n°${g.game} jouée`:both?eventsFor(iso).map(x=>`${MODE_TITLE[modeOf(x)]} · ${grouped(x).present.length} présent(s)`).join('\n'):e?`Partie proposée · ${grouped(e).present.length} présent(s)`:(iso>=t?'Proposer une partie':'');
      b.addEventListener('click',()=>{selectedIso=iso;editing=false;render();$('bptAgendaPanel')?.scrollIntoView({behavior:'smooth',block:'nearest'});});
      host.append(b);
    }
  }

  // ---------- Rendu : panneau de la date choisie ----------
  function responsesHtml(e){
    const g=grouped(e);
    return `<div class="bpt-ag-responses">${['present','maybe','absent','pending'].map(k=>`
      <div class="bpt-ag-col is-${k}"><h4>${CHOICE_LABEL[k]} <b>${g[k].length}</b></h4>
      <ul>${g[k].map(n=>{const by=k==='pending'?'':byOf(e,n);return `<li${by?` title="Réponse saisie par ${esc(by)}"`:''}>${esc(n)}${by?' <span aria-label="saisie par l’organisateur">📞</span>':''}</li>`;}).join('')||'<li class="muted">—</li>'}</ul></div>`).join('')}</div>`;
  }
  function choiceButtons(e){
    const mine=myChoice(e);
    return `<div class="bpt-ag-choices">${CHOICES.map(([k,t])=>`<button type="button" class="bpt-ag-choice is-${k}${mine===k?' is-active':''}" data-ag-choice="${k}">${t}</button>`).join('')}</div>`;
  }
  // Choix « En live » / « En ligne » dans le formulaire (le lieu n'est demandé que pour une partie en live).
  document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ag-mode]');if(!b)return;
    const form=b.closest('.bpt-ag-form');if(!form)return;const m=b.dataset.agMode;
    form.querySelector('#bptAgMode').value=m;form.querySelectorAll('[data-ag-mode]').forEach(x=>x.classList.toggle('is-on',x===b));
    const loc=form.querySelector('.bpt-ag-loc');if(loc)loc.hidden=m==='online';
    const tm=form.querySelector('.bpt-ag-time');if(tm)tm.hidden=m!=='online';
    form.querySelector('[data-ag-pick]')?._draw?.();}); // dates prises : selon le type choisi
  // Lieu affiché : « 💻 En ligne » pour une partie en ligne, sinon « 📍 lieu ».
  const timeLabel=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);return m?`${Number(m[1])} h ${m[2]}`:'';};
  function whereHtml(e){return e?.mode==='online'?`💻 En ligne${e.time?' · '+timeLabel(e.time):''}`:`📍 ${esc(e?.location||'Lieu à définir')}`;}
  function formHtml(iso,e,preset){
    const n=me();const locs=activePlayers();
    const mode=e?modeOf(e):(preset==='online'?'online':'table');
    const loc=mode==='online'?'':(e?.location||(n?`Chez ${n}`:''));
    // 10.4.47 — Proposition réduite à l'essentiel : date et lieu (heure, durée et tapis se règlent au lancement du Live).
    return `<h3>${e?'Modifier la partie':'Proposer une partie'} · <span data-ag-pick-label>${esc(longDate(iso))}</span></h3>
      <div class="bpt-ag-form">
        <div class="is-wide bpt-ag-pickwrap"><span class="bpt-ag-picktitle">Date</span>
          <input id="bptAgDate" type="hidden" value="${esc(iso)}">
          <div class="bpt-ag-pick" data-ag-pick data-edit-id="${esc(e?.id||'')}" data-month="${esc(iso.slice(0,7))}"></div>
        </div>
        <div class="is-wide bpt-ag-mode" role="radiogroup" aria-label="Type de partie"><input id="bptAgMode" type="hidden" value="${mode}">
          <button type="button" data-ag-mode="table" class="${mode==='table'?'is-on':''}">🃏 En live</button>
          <button type="button" data-ag-mode="online" class="${mode==='online'?'is-on':''}">💻 En ligne</button></div>
        <label class="is-wide bpt-ag-time"${mode==='online'?'':' hidden'}>Heure de la partie<input id="bptAgTime" type="time" step="300" value="${esc(e?.time||'21:00')}"></label>
        <label class="is-wide bpt-ag-loc"${mode==='online'?' hidden':''}>Lieu<input id="bptAgLoc" list="bptAgLocList" value="${esc(loc)}" placeholder="Chez …"></label>
        <datalist id="bptAgLocList">${locs.map(p=>`<option value="Chez ${esc(p)}">`).join('')}</datalist>
      </div>
      <div class="bpt-ag-actions"><button type="button" class="btn bpt-ag-primary" id="bptAgSave">${e?'Enregistrer':'📅 Proposer cette partie'}</button>
      <button type="button" class="btn ghost" id="bptAgCancel">Annuler</button></div>`;
  }
  // 10.4.48 — Choix de la date par un petit calendrier (plutôt qu'une saisie) : jours passés grisés,
  // dates déjà prises par une autre partie barrées, vendredis (soir de BPT) soulignés.
  function mountPicker(root){
    const el=root?.querySelector('[data-ag-pick]');if(!el)return;
    const input=root.querySelector('#bptAgDate'),label=root.querySelector('[data-ag-pick-label]');
    const editId=el.dataset.editId||'';
    const draw=()=>{
      const [y,m]=el.dataset.month.split('-').map(Number);
      const first=new Date(y,m-1,1),days=new Date(y,m,0).getDate();
      const lead=(first.getDay()+6)%7; // lundi en premier
      const t=todayIso(),sel=input.value;
      const now=new Date(),minMonth=`${now.getFullYear()}-${pad(now.getMonth()+1)}`;
      const title=first.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
      let cells='';
      for(let i=0;i<lead;i++)cells+='<span></span>';
      for(let d=1;d<=days;d++){
        const iso=`${y}-${pad(m)}-${pad(d)}`;
        const other=sameModeOn(iso,root.querySelector('#bptAgMode')?.value==='online'?'online':'table',editId);
        const past=iso<t,fri=new Date(y,m-1,d).getDay()===5;
        const cls=['bpt-ag-day',past?'is-past':'',other?'is-taken':'',fri?'is-fri':'',iso===sel?'is-sel':'',iso===t?'is-today':''].filter(Boolean).join(' ');
        cells+=`<button type="button" class="${cls}" data-day="${iso}" ${past||other?'disabled':''} title="${other?`Partie ${modeOf(other)==='online'?'en ligne':'en live'} déjà proposée ce jour-là`:''}">${d}</button>`;
      }
      el.innerHTML=`<div class="bpt-ag-pick-head"><button type="button" data-pick-nav="-1" ${el.dataset.month<=minMonth?'disabled':''} aria-label="Mois précédent">‹</button><strong>${esc(title.replace(/^./,c=>c.toUpperCase()))}</strong><button type="button" data-pick-nav="1" aria-label="Mois suivant">›</button></div>
        <div class="bpt-ag-pick-week">${['L','M','M','J','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div>
        <div class="bpt-ag-pick-grid">${cells}</div>`;
    };
    el.onclick=ev=>{
      const nav=ev.target.closest('[data-pick-nav]');
      if(nav&&!nav.disabled){const [y,m]=el.dataset.month.split('-').map(Number);const d=new Date(y,m-1+Number(nav.dataset.pickNav),1);el.dataset.month=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;draw();return;}
      const day=ev.target.closest('[data-day]');
      if(day&&!day.disabled){input.value=day.dataset.day;if(label)label.textContent=longDate(day.dataset.day);draw();}
    };
    el._draw=draw;draw();
  }
  // 10.4.46 — Invitation WhatsApp : message prêt à envoyer (le joueur choisit le groupe dans WhatsApp).
  let justCreatedId='';
  function inviteText(e){
    // 10.4.47 — Uniquement des symboles « simples » (♠ ♥ ♦ ♣ ★ ➜) : WhatsApp Web abîme les emojis récents
    // transmis par un lien wa.me (ils s'affichent « � »).
    const where=e.mode==='online'?`En ligne, dans l’appli BPT${e.time?' · à '+timeLabel(e.time):''}`:(e.location||'Lieu à définir');
    const host=String(where).toLocaleLowerCase('fr').includes(String(e.createdBy||'').toLocaleLowerCase('fr'))?'':`Proposée par ${e.createdBy}`;
    const lines=[
      '♠ ♥  *SOIRÉE POKER BPT*  ♦ ♣',
      '',
      `★ *${longDate(e.date).replace(/^./,c=>c.toUpperCase())}*`,
      `★ ${where}`,
      host&&e.createdBy?`★ ${host}`:null,
      '',
      '_Les cartes sont mélangées, les jetons empilés…_',
      '_il ne manque plus que toi !_',
      '',
      '➜ *Fais aussi ton prono* : qui gagne ? qui sort en premier ?', // 10.4.187
      '➜ *Réponds dans l’appli BPT* :',
      appUrl()
    ];
    return lines.filter(l=>l!==null).join('\n');
  }
  // Toujours l'adresse publique du site BPT (même depuis la version de test locale).
  const BPT_PUBLIC_URL='https://fracalemou.github.io/bpt/';
  function appUrl(){return BPT_PUBLIC_URL;}
  function shareWhatsApp(e){
    const url='https://wa.me/?text='+encodeURIComponent(inviteText(e));
    const w=window.open(url,'_blank','noopener');
    if(!w)location.href=url; // bloqueur de fenêtres : ouverture dans la page
  }
  const waButton=(cls='')=>`<button type="button" class="bpt-ag-wa${cls?' '+cls:''}" data-ag-wa><span class="bpt-ag-wa-ico" aria-hidden="true">💬</span>Inviter sur WhatsApp</button>`;

  function renderPanel(){
    const box=$('bptAgendaPanel');if(!box)return;
    const t=todayIso();
    if(!selectedIso){box.innerHTML='<h3>Prochaines parties</h3><div id="bptAgendaUpcoming"></div><p class="muted bpt-ag-hint">Touchez une date future pour proposer une partie, ou une partie jouée (♠) pour revoir son détail.</p>';renderUpcoming();return;}
    const iso=selectedIso,list=eventsFor(iso),g=playedGames().find(x=>x.date===iso);
    // editing : false (consultation), 'new' (autre partie ce jour-là) ou id de la partie modifiée.
    const editE=editing&&editing!=='new'?list.find(x=>x.id===editing)||null:null;
    const e=editE||list[0]||null;
    if(g){
      box.innerHTML=`<h3>♠ Partie n°${g.game} · ${esc(longDate(iso))}</h3>
        <p class="muted">${esc(g.location||e?.location||'')}${g.location||e?.location?' · ':''}${g.players} joueurs${g.winner?` · vainqueur : <b>${esc(g.winner)}</b>`:''}</p>
        <div class="bpt-ag-actions"><button type="button" class="btn bpt-ag-primary" id="bptAgOpenGame">Voir le détail de la partie</button></div>`;
      $('bptAgOpenGame').onclick=()=>openPlayedGame(g);
      return;
    }
    if(list.length&&!editing){
      const multi=list.length>1,missing=list.some(x=>modeOf(x)==='online')?'table':'online';
      box.innerHTML=`<button type="button" class="bpt-ag-back" data-ag-back>‹ Prochaines parties</button><h3>📅 ${esc(longDate(iso))}</h3>
        ${list.map((x,i)=>`<section class="bpt-ag-event" data-ag-ev="${i}"${multi&&i?' style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(127,127,127,.3)"':''}>
        ${multi?`<h4 style="margin:0 0 6px">${MODE_TITLE[modeOf(x)]}</h4>`:''}
        <p class="bpt-ag-meta">${whereHtml(x)}</p>
        <p class="muted">Proposée par ${esc(x.createdBy||'—')}</p>
        ${iso>=t?`<div class="bpt-ag-myline">Votre réponse :</div>${choiceButtons(x)}`:''}
        ${respEditId===x.id&&canEdit(x)?respEditorHtml(x):responsesHtml(x)}
        ${iso>=t?pronosHtml(x):''}
        ${canEdit(x)&&respEditId!==x.id?`<div class="bpt-ag-actions"><button type="button" class="btn ghost" data-ag-resp-open>📞 Saisir les réponses des joueurs</button></div>`:''}
        ${iso>=t?`<div class="bpt-ag-actions">${waButton()}</div>`:''}
        ${canEdit(x)?`<div class="bpt-ag-actions"><button type="button" class="btn ghost" data-ag-ev-edit${multi?'':' id="bptAgEdit"'}>✏️ Modifier</button><button type="button" class="btn ghost" data-ag-ev-del${multi?'':' id="bptAgDelete"'}>🗑 Supprimer</button></div>`:''}
        </section>`).join('')}
        ${iso>=t&&!multi&&me()?`<div class="bpt-ag-actions"><button type="button" class="btn ghost" data-ag-add-other>➕ Proposer aussi une partie ${missing==='online'?'en ligne':'en live'} ce jour-là</button></div>`:''}`;
      box.querySelectorAll('[data-ag-ev]').forEach(sec=>{const x=list[Number(sec.dataset.agEv)];
        sec.querySelector('[data-ag-wa]')?.addEventListener('click',()=>shareWhatsApp(x));
        bindPronos(sec,x);
        sec.querySelectorAll('[data-ag-choice]').forEach(b=>b.onclick=()=>respond(x,b.dataset.agChoice));
        sec.querySelector('[data-ag-ev-edit]')?.addEventListener('click',()=>{editing=x.id;renderPanel();});
        sec.querySelector('[data-ag-resp-open]')?.addEventListener('click',()=>{respEditId=x.id;renderPanel();});
        sec.querySelector('[data-ag-resp-close]')?.addEventListener('click',()=>{respEditId='';renderPanel();});
        sec.querySelectorAll('[data-ag-set]').forEach(b=>b.addEventListener('click',()=>setResponseFor(x,b.dataset.agSet,b.dataset.agSetChoice||null)));
        sec.querySelector('[data-ag-ev-del]')?.addEventListener('click',async()=>{if(await (window.bptAsk||(m=>Promise.resolve(confirm(m))))('Supprimer cette partie de l’agenda ? Les réponses seront perdues.','Supprimer'))removeEvent(x);});});
      box.querySelector('[data-ag-back]')?.addEventListener('click',()=>{selectedIso='';render();});
      box.querySelector('[data-ag-add-other]')?.addEventListener('click',()=>{editing='new';addMode=missing;renderPanel();});
      return;
    }
    if(iso<t&&!list.length){box.innerHTML=`<h3>${esc(longDate(iso))}</h3><p class="muted">Aucune partie ce jour-là.</p>`;return;}
    if(!me()){box.innerHTML=`<h3>${esc(longDate(iso))}</h3><p class="muted">Connectez-vous avec votre nom de joueur pour proposer une partie.</p>`;return;}
    box.innerHTML=formHtml(iso,editE,editing==='new'?addMode:null);mountPicker(box);
    $('bptAgCancel').onclick=()=>{editing=false;if(!list.length)selectedIso='';render();};
    $('bptAgSave').onclick=()=>saveFromForm(editE,()=>{editing=false;});
  }

  async function saveFromForm(e,done){
    const t=todayIso(),date=$('bptAgDate').value;
    if(!date){alert('Choisissez une date.');return;}
    if(date<t){alert('Choisissez une date à venir.');return;}
    const online=$('bptAgMode')?.value==='online',time=String($('bptAgTime')?.value||'').trim();
    if(sameModeOn(date,online?'online':'table',e?.id)){alert(`Une partie ${online?'en ligne':'en live'} est déjà proposée à cette date.`);return;}
    if(online&&!/^\d{1,2}:\d{2}$/.test(time)){alert('Indiquez l’heure de la partie en ligne.');return;}
    const n=me();
    // Heure, durée et tapis ne sont plus demandés : on conserve ceux d'une partie existante, sinon rien.
    const ev={...(e||{}),id:e?.id||`agenda_${Date.now()}`,date,
      mode:online?'online':'table',
      ...(online?{time}:{}),
      location:($('bptAgMode')?.value==='online')?'En ligne':($('bptAgLoc').value.trim()||`Chez ${n}`),createdBy:e?.createdBy||n,
      createdAt:e?.createdAt||Date.now(),responses:e?.responses||{[n]:'present'}};
    if(!e)justCreatedId=ev.id;
    selectedIso=date;const saving=saveEvent(ev);done&&done();await saving; // ajout local immédiat, puis fermeture du formulaire (l’encadré WhatsApp trouve la partie)
  }

  // ---------- Rendu : liste des prochaines parties ----------
  function renderUpcoming(){
    const host=$('bptAgendaUpcoming');if(!host)return;
    const t=todayIso(),up=events.filter(e=>e.date>=t).slice(0,6);
    host.innerHTML=up.length?up.map(e=>{const g=grouped(e),mine=myChoice(e);return `<button type="button" class="bpt-ag-item" data-ag-date="${esc(e.date)}">
      <strong>${esc(shortDay(e.date))}</strong><small>${whereHtml(e)}</small>
      <span class="bpt-ag-counts"><b class="is-present">${g.present.length} ✓</b> <b class="is-maybe">${g.maybe.length} ?</b> <b class="is-absent">${g.absent.length} ✕</b>${mine?'':' <em>· à vous de répondre</em>'}</span></button>`;}).join('')
      :'<p class="muted">Aucune partie programmée. Touchez une date du calendrier pour en proposer une.</p>';
    host.querySelectorAll('[data-ag-date]').forEach(b=>b.onclick=()=>{selectedIso=b.dataset.agDate;const d=new Date(`${selectedIso}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);editing=false;render();});
  }

  // ---------- Encart « Prochaine partie » de l'Accueil (10.4.31) ----------
  let homeMode='view',homeShowAll=false;
  function nextFriday(){
    const d=new Date();const add=(5-d.getDay()+7)%7;d.setDate(d.getDate()+add);return isoOf(d);
  }
  function renderHome(force){
    const box=$('bptAgendaHome');if(!box)return;
    const e=nextEvent(),n=me();
    const sig=[homeMode,homeShowAll,n,justCreatedId,e?JSON.stringify(eventsFor(e.date).map(x=>[x.id,x.date,x.time,x.location,x.mode,x.responses,x.responsesBy,x.pronos,pronoLocked(x)])):'none',pronoNewsVisible()].join('|');
    if(!force&&box.dataset.sig===sig)return;
    // 10.4.48 — Saisie en cours dans le formulaire : seuls les rafraîchissements automatiques sont bloqués.
    // Avant, un appui (qui donne le focus au bouton touché) empêchait aussi l'ouverture du formulaire « Modifier ».
    if(!force&&(homeMode==='form'||homeMode==='new')&&box.contains(document.activeElement))return;
    box.dataset.sig=sig;box.hidden=false;
    const calLink='<button type="button" class="bpt-ag-link" data-ag-cal>📅 Calendrier</button>';
    if(homeMode==='form'||homeMode==='new'){
      const edit=homeMode==='form'&&e&&canEdit(e)?e:null;
      let iso=edit?edit.date:nextFriday();
      if(!edit&&e&&iso<=e.date){const d=new Date(`${e.date}T12:00:00`);d.setDate(d.getDate()+7);iso=isoOf(d);} // la semaine suivante
      box.innerHTML=formHtml(iso,edit);mountPicker(box);
      $('bptAgCancel').onclick=()=>{homeMode='view';renderHome(true);};
      $('bptAgSave').onclick=()=>saveFromForm(edit,()=>{homeMode='view';renderHome(true);});
      return;
    }
    if(!e){
      box.innerHTML=`${pronoNewsHtml(null)}<div class="bpt-ag-home-head"><div><div class="bpt-ag-kicker">Prochaine partie</div><h3>Aucune partie prévue</h3></div></div>
        ${n?'<div class="bpt-ag-actions"><button type="button" class="btn bpt-ag-primary" data-ag-propose>📅 Proposer une partie</button></div>':'<p class="muted">Connectez-vous avec votre nom de joueur pour proposer une partie.</p>'}`;
    }else{
      const g=grouped(e),mine=myChoice(e);
      // Partie qu'on vient de proposer (peut être une date plus lointaine que la prochaine partie).
      const created=justCreatedId?events.find(x=>x.id===justCreatedId)||null:null;
      // 10.4.187 — Pronos : résumé + invitation à pronostiquer (le détail et le vote sont dans l'Agenda).
      const pr=pronosOf(e),myPr=myProno(e),prLocked=pronoLocked(e),prOpen=!prLocked&&pronoCandidates(e).length>=2;
      const fav=type=>{const t=pronoTally(e,type);return t.length?`${esc(t[0].pick)} (${t[0].voters.length})`:'';};
      const prLine=(prOpen||pr.length)?`<p class="bpt-ag-prono-line"><span>${pronoNew()?NEW_BADGE+' ':''}🔮 <b>Pronos</b> · ${pr.length?`${pr.length} prono${pr.length>1?'s':''}${fav('winner')?` · favori : ${fav('winner')}`:''}${fav('firstEliminated')?` · 1er éliminé : ${fav('firstEliminated')}`:''}`:'aucun prono pour l’instant'}${myPr?` · le tien : ${esc(myPr.winner||'—')} / ${esc(myPr.firstEliminated||'—')}`:''}</span>
        <button type="button" class="bpt-ag-link bpt-ag-prono-go" data-ag-prono-open>${n&&prOpen&&!myPr?'🔮 Faire mon prono':'Voir les pronos'}</button></p>`:'';
      const kicker=!mine?'Partie proposée · à vous de répondre':(n&&prOpen&&!myPr?'Prochaine partie · à toi de pronostiquer 🔮':'Prochaine partie');
      box.innerHTML=`${pronoNewsHtml(e)}<div class="bpt-ag-home-head"><div><div class="bpt-ag-kicker">${kicker}</div>
          <h3>📅 ${esc(whenLabel(e.date))}</h3>
          <p class="bpt-ag-meta">${whereHtml(e)} · proposée par ${esc(e.createdBy||'—')}</p>
          ${eventsFor(e.date).filter(x=>x.id!==e.id).map(x=>`<button type="button" class="bpt-ag-link" data-ag-also="${esc(x.date)}">➕ Aussi ce jour-là : ${whereHtml(x)} · ${grouped(x).present.length} ✓</button>`).join('')}</div>${calLink}</div>
        ${n?choiceButtons(e):'<p class="muted">Connectez-vous pour répondre.</p>'}
        <p class="bpt-ag-present"><b>${g.present.length} présent${g.present.length>1?'s':''}</b>${g.present.length?' : '+g.present.map(esc).join(', '):''}${g.maybe.length?` · <span class="is-maybe">${g.maybe.length} peut-être</span>`:''}${g.absent.length?` · <span class="is-absent">${g.absent.length} absent${g.absent.length>1?'s':''}</span>`:''}</p>
        ${prLine}
        ${homeShowAll?responsesHtml(e):''}
        ${created?`<div class="bpt-ag-wa-box"><div><b>Partie ${created.id===e.id?'':`du ${esc(longDate(created.date))} `}proposée ✓</b><small>Préviens le groupe : le message est prêt, il n'y a plus qu'à choisir la conversation.</small></div><div class="bpt-ag-wa-btns">${waButton('is-big')}<button type="button" class="bpt-ag-wa-later" data-ag-wa-close>Plus tard</button></div><button type="button" class="bpt-ag-wa-close" data-ag-wa-close aria-label="Fermer">×</button></div>`:''}
        <div class="bpt-ag-home-links"><button type="button" class="bpt-ag-link" data-ag-all>${homeShowAll?'Masquer les réponses':'Voir toutes les réponses'}</button>
        ${canEdit(e)?'<button type="button" class="bpt-ag-link" data-ag-edit>✏️ Modifier</button><button type="button" class="bpt-ag-link" data-ag-del>🗑 Supprimer</button><button type="button" class="bpt-ag-link" data-ag-resp-home>📞 Saisir les réponses</button>':''}${n?'<button type="button" class="bpt-ag-link" data-ag-new>➕ Proposer une autre date</button>':''}${n&&!created?'<button type="button" class="bpt-ag-link bpt-ag-link-wa" data-ag-wa>💬 Inviter sur WhatsApp</button>':''}</div>`;
      box.querySelectorAll('[data-ag-wa]').forEach(b=>b.onclick=()=>{shareWhatsApp(created&&b.closest('.bpt-ag-wa-box')?created:e);if(justCreatedId){justCreatedId='';renderHome(true);}});
      box.querySelectorAll('[data-ag-wa-close]').forEach(b=>b.addEventListener('click',()=>{justCreatedId='';renderHome(true);}));
      box.querySelectorAll('[data-ag-choice]').forEach(b=>b.onclick=()=>respond(e,b.dataset.agChoice));
      box.querySelector('[data-ag-all]').onclick=()=>{homeShowAll=!homeShowAll;renderHome(true);};
      box.querySelector('[data-ag-edit]')?.addEventListener('click',()=>{homeMode='form';renderHome(true);});
      box.querySelector('[data-ag-new]')?.addEventListener('click',()=>{homeMode='new';renderHome(true);});
      box.querySelectorAll('[data-ag-prono-open]').forEach(b=>b.addEventListener('click',()=>{selectedIso=e.date;editing=false;const d=new Date(`${e.date}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);openAgenda().then(()=>setTimeout(()=>document.querySelector('#bptAgendaPanel .bpt-ag-pronos')?.scrollIntoView({behavior:'smooth',block:'center'}),150));}));
      box.querySelector('[data-ag-resp-home]')?.addEventListener('click',()=>{selectedIso=e.date;editing=false;respEditId=e.id;const d=new Date(`${e.date}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);openAgenda();});
      box.querySelector('[data-ag-del]')?.addEventListener('click',async()=>{if(await (window.bptAsk||(m=>Promise.resolve(confirm(m))))('Supprimer cette partie ? Les réponses seront perdues.','Supprimer'))removeEvent(e);});
    }
    box.querySelector('[data-ag-propose]')?.addEventListener('click',()=>{homeMode='new';renderHome(true);});
    box.querySelector('[data-ag-prono-news-close]')?.addEventListener('click',()=>{pronoNewsSeen();renderHome(true);});
    box.querySelector('[data-ag-prono-rank]')?.addEventListener('click',openPronoRanking);
    box.querySelectorAll('[data-ag-also]').forEach(b=>b.addEventListener('click',()=>{selectedIso=b.dataset.agAlso;editing=false;const d=new Date(`${selectedIso}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);openAgenda();}));
    const calBtn=box.querySelector('[data-ag-cal]');if(calBtn)calBtn.onclick=()=>{selectedIso=e?.date||'';if(e){const d=new Date(`${e.date}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);}openAgenda();};
  }

  function render(){
    if(!cursor){const n=new Date();cursor=new Date(n.getFullYear(),n.getMonth(),1);}
    renderHome();
    if(!$('agenda')?.classList.contains('active'))return;
    fitHeight();renderCalendar();renderPanel();
  }
  function fitHeight(){
    const lay=document.querySelector('#agenda .bpt-ag-layout');if(!lay)return;
    const top=Math.max(0,Math.round(lay.getBoundingClientRect().top+window.scrollY));
    lay.style.setProperty('--bpt-ag-top',top+'px');
  }

  // ---------- Navigation ----------
  function autoSelect(){
    if(selectedIso)return;
    const t=todayIso(),next=events.find(e=>e.date>=t);
    if(next){selectedIso=next.date;const d=new Date(`${next.date}T12:00:00`);cursor=new Date(d.getFullYear(),d.getMonth(),1);}
  }
  async function openAgenda(){
    if(typeof window.showView==='function')await window.showView('agenda');
    render();
  }
  async function openPlayedGame(g){
    if(typeof window.showView!=='function')return;
    await window.showView('latestgame');
    try{latestGameSelectedKey=`${g.season||currentGamePhotoSeasonKey()}|${g.game}`;renderLatestGame();}catch(_e){}
  }
  function hookShowView(){
    const orig=window.showView;
    if(typeof orig!=='function'||orig.__bptAgenda)return false;
    const wrapped=async function(id){const r=await orig.apply(this,arguments);if(id==='agenda'){autoSelect();window.scrollTo(0,0);render();}else renderHome(true);return r;};
    wrapped.__bptAgenda=true;window.showView=wrapped;return true;
  }

  // ---------- Live : préremplissage le jour de la partie ----------
  function liveTodayEvent(){
    const t=todayIso(),y=new Date();y.setDate(y.getDate()-1);const yIso=isoOf(y); // partie qui déborde après minuit
    // 10.4.176 : live et en ligne le même jour → la préparation du Live se cale sur la partie en live.
    const pick=iso=>events.find(e=>e.date===iso&&modeOf(e)==='table')||events.find(e=>e.date===iso);
    return pick(t)||pick(yIso)||null;
  }
  // 10.4.209 — Parties prévues aujourd'hui et pas encore jouées, avec leurs inscrits : proposées à l'étape 1 du Live.
  function todayPlans(){
    const t=todayIso(),list=events.filter(e=>e.date===t);if(!list.length)return [];
    const liveDone=playedGames().some(g=>g.date===t&&!/en ligne/i.test(g.location));
    return list.filter(e=>modeOf(e)==='online'||!liveDone).map(e=>({id:e.id,mode:modeOf(e),time:e.time?timeLabel(e.time):'',location:e.location||'',startStack:e.startStack,targetHours:e.targetHours,present:grouped(e).present}));
  }
  function setValue(id,v){const el=$(id);if(!el||v==null||v==='')return;if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===String(v)))return;el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
  function prefillLive(){
    if(!$('live3')?.classList.contains('active'))return;
    const st=window.BPTLive3?.getState?.();if(st?.active)return;
    const e=liveTodayEvent();if(!e)return;
    const key='bpt_agenda_prefill_'+e.id;
    try{if(sessionStorage.getItem(key))return;}catch(_e){}
    fillLive(e);
  }
  // Remplit la préparation du Live avec une partie de l'agenda ; faux si la liste des joueurs n'est pas encore prête.
  function fillLive(e){
    const key='bpt_agenda_prefill_'+e.id;
    const boxes=[...document.querySelectorAll('#live3PlayerPicker input[type="checkbox"]')];
    if(!boxes.length)return false; // liste pas encore prête
    // Partie prévue en ligne : l'étape 1 du Live s'ouvre sur « En ligne ».
    try{sessionStorage.setItem('bpt_live_mode',e.mode==='online'?'online':'table');}catch(_e){}
    setValue('live3Location',e.mode==='online'?'':e.location);setValue('live3Date',e.date);setValue('live3Stack',e.startStack);setValue('live3TargetHours',e.targetHours);if(e.mode==='online')setValue('live3StructureMode','adaptive'); // réglage par défaut en ligne
    const present=new Set(grouped(e).present.map(norm));
    boxes.forEach(cb=>{const on=present.has(norm(cb.value));if(cb.checked!==on){cb.checked=on;cb.dispatchEvent(new Event('change',{bubbles:true}));}});
    try{sessionStorage.setItem(key,'1');}catch(_e){}
    window.dispatchEvent(new Event('resize')); // redessine l'écran de préparation
    return true;
  }

  function bind(){
    if(bound)return;bound=true;
    if(!hookShowView())document.addEventListener('DOMContentLoaded',hookShowView,{once:true});
    $('bptAgendaPrev')?.addEventListener('click',()=>{cursor.setMonth(cursor.getMonth()-1);render();});
    $('bptAgendaNext')?.addEventListener('click',()=>{cursor.setMonth(cursor.getMonth()+1);render();});
    $('bptAgendaToday')?.addEventListener('click',()=>{const n=new Date();cursor=new Date(n.getFullYear(),n.getMonth(),1);selectedIso=todayIso();editing=false;render();});
    $('bptAgendaHomeBack')?.addEventListener('click',()=>window.showView?.('dashboard'));
    setInterval(()=>{renderHome();prefillLive();markRankingTabNew();},1500);markRankingTabNew();
    window.addEventListener('resize',()=>{if($('agenda')?.classList.contains('active'))fitHeight();},{passive:true});
    connect();
  }

  window.BPTAgenda={render,openAgenda,events:()=>events.slice(),grouped,nextInvite,nextEvent,liveTodayEvent,todayPlans,fillLive:id=>{const e=events.find(x=>x.id===id);return !!e&&fillLive(e);},pronosOf,pronoCandidates,pronoLocked,setProno};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',bind,{once:true}):bind();
})();
