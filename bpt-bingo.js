/* BPT 10.4.181 — 🎱 Bingo des éliminations (par saison).
   Chaque joueur a une grille avec tous les autres joueurs de la saison. Éliminer un joueur
   au moins une fois dans la saison coche sa case.
   - Quine : une ligne complète de la grille (5 cases) ;
   - Carton plein : tous les joueurs de la saison éliminés au moins une fois.
   Affichage : fiche joueur (Classement › joueur) avec la grille, la progression et la course au bingo ;
   bilan de fin de partie : cases cochées pendant la soirée (+ quine / carton plein) ;
   visuel WhatsApp : mêmes nouvelles (via window.BPTBingo.news, lu par bpt-share-recap.js).
   Les parties hors classement (en ligne « hors classement ») ne comptent pas.
   Grille mélangée et fixe, propre à chaque joueur (hachage saison | joueur | case). */
(function(){
  'use strict';
  const COLS=5;
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const canon=n=>{const s=String(n||'').trim();try{return typeof canonicalPlayerName==='function'?(canonicalPlayerName(s)||s):s;}catch(_e){return s;}};
  const history=()=>{try{return (typeof db!=='undefined'&&Array.isArray(db.history)?db.history:[]).filter(r=>r&&!r.unranked);}catch(_e){return [];}};
  const seasonOf=r=>String(r.seasonKey||r.season||'');
  const shortName=n=>{const p=String(n||'').trim().split(/\s+/);return p.length>1?`${p[0]} ${p.slice(1).map(x=>x[0]?.toUpperCase()+'.').join('')}`:p[0]||'';};

  // Joueurs de la saison affichée (ou du périmètre affiché), triés par ordre alphabétique.
  function seasonPlayers(rows){
    return [...new Set(rows.map(r=>canon(r.player)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr',{sensitivity:'base'}));
  }
  // Victimes de chaque joueur : Map(killer → Map(victim → nombre)).
  function hitsByKiller(rows){
    const m=new Map();
    for(const r of rows){
      const k=canon(r.killer),v=canon(r.player);if(!k||!v||k===v)continue;
      if(!m.has(k))m.set(k,new Map());const h=m.get(k);h.set(v,(h.get(v)||0)+1);
    }
    return m;
  }
  // Grille MÉLANGÉE, propre à chaque joueur (comme un vrai carton de bingo) : chaque case reçoit une clé
  // pseudo-aléatoire fixe = hachage(saison | propriétaire de la grille | joueur de la case).
  // → même grille à chaque affichage, différente pour chaque joueur et chaque saison ;
  // → un nouveau joueur s'insère à « sa » place sans rebattre les autres cases.
  const seasonSeed=()=>{try{return typeof selectedSeasonKey!=='undefined'?String(selectedSeasonKey):'';}catch(_e){return '';}};
  function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function card(name,players,hits){
    const seed=seasonSeed();
    const others=players.filter(p=>p!==name).map(p=>[hash(`${seed}|${name}|${p}`),p]).sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1],'fr')).map(x=>x[1]);
    const h=hits.get(name)||new Map();
    const cells=others.map(p=>({name:p,count:h.get(p)||0}));
    const rows=[];for(let i=0;i<cells.length;i+=COLS)rows.push(cells.slice(i,i+COLS));
    const quines=rows.filter(r=>r.length===COLS&&r.every(c=>c.count>0)).length; // ligne incomplète (fin de grille) : pas une quine
    const done=cells.filter(c=>c.count>0).length;
    return {name,cells,rows,quines,done,total:cells.length,full:cells.length>0&&done===cells.length};
  }
  function data(name){
    const rows=history();const players=seasonPlayers(rows);const hits=hitsByKiller(rows);
    return {me:card(canon(name),players,hits),race:players.map(p=>card(p,players,hits)).sort((a,b)=>b.done-a.done||b.quines-a.quines||a.name.localeCompare(b.name,'fr')),players};
  }

  // ---------- Nouvelles d'une partie (bilan + WhatsApp) ----------
  // Pour chaque élimination de la partie : la case était-elle déjà cochée avant cette partie ?
  function news(gameRows){
    try{
      if(!Array.isArray(gameRows)||!gameRows.length||gameRows[0].unranked)return [];
      const g=Number(gameRows[0].game),s=seasonOf(gameRows[0]);
      const all=history().filter(r=>!s||seasonOf(r)===s||!seasonOf(r));
      const before=all.filter(r=>Number(r.game)<g);
      const players=seasonPlayers([...all.filter(r=>Number(r.game)<=g),...gameRows]);
      const hitsBefore=hitsByKiller(before),hitsAfter=hitsByKiller([...before,...gameRows]);
      const out=[];
      for(const killer of [...new Set(gameRows.map(r=>canon(r.killer)).filter(Boolean))]){
        const b=card(killer,players,hitsBefore),a=card(killer,players,hitsAfter);
        const fresh=a.cells.filter((c,i)=>c.count>0&&!b.cells[i]?.count).map(c=>c.name);
        if(!fresh.length)continue;
        let flag='';
        if(a.full&&!b.full)flag='CARTON PLEIN';
        else if(a.quines>b.quines)flag=a.quines>1?`${a.quines}e QUINE`:'QUINE';
        out.push({killer,fresh,done:a.done,total:a.total,flag});
      }
      return out.sort((x,y)=>(y.flag?1:0)-(x.flag?1:0)||y.done-x.done);
    }catch(e){console.warn('BPT bingo',e);return [];}
  }
  const newsText=n=>`${n.killer} coche ${n.fresh.join(', ')} (${n.done}/${n.total})${n.flag?` · ${n.flag} !`:''}`;

  // ---------- Fiche joueur ----------
  function renderCard(){
    // Placée juste sous le bloc « ⚔ Versus » de la fiche joueur (à défaut : sous les accomplissements).
    const sel=$('profilePlayerSelect');
    const anchor=document.querySelector('#profile .profile-versus-block')||$('playerProfileAchievements')?.closest('section');
    if(!sel||!anchor)return;
    let box=$('pfBingoCard');
    if(!box){box=document.createElement('section');box.id='pfBingoCard';box.className='pf-card bpt-bingo';}
    if(box.previousElementSibling!==anchor)anchor.after(box);
    const name=sel.value;if(!name){box.hidden=true;return;}
    const {me,race}=data(name);
    if(me.total<2){box.hidden=true;return;}
    box.hidden=false;
    const pct=Math.round(me.done*100/me.total);
    const rank=race.findIndex(c=>c.name===me.name)+1;
    box.innerHTML=`
      <h2>🎱 Bingo des éliminations</h2>
      <div class="bpt-bingo-help">Élimine chaque joueur de la saison au moins une fois. Une ligne complète = <b>Quine</b>, toute la grille = <b>Carton plein</b>.</div>
      <div class="bpt-bingo-progress"><div class="bpt-bingo-bar"><span style="width:${pct}%"></span></div>
        <b>${me.done}/${me.total}</b>${me.quines?`<span class="bpt-bingo-flag">${me.full?'🎉 Carton plein':`${me.quines} quine${me.quines>1?'s':''}`}</span>`:''}</div>
      <div class="bpt-bingo-grid">${me.rows.map(r=>`<div class="bpt-bingo-row${r.length===COLS&&r.every(c=>c.count>0)?' is-quine':''}">${r.map(c=>`
        <div class="bpt-bingo-cell${c.count?' is-hit':''}" title="${esc(c.name)}${c.count?` · éliminé ${c.count} fois`:' · pas encore éliminé'}">
          <span class="bpt-bingo-name">${esc(shortName(c.name))}</span>${c.count?`<span class="bpt-bingo-mark">✓${c.count>1?`<small>×${c.count}</small>`:''}</span>`:''}
        </div>`).join('')}</div>`).join('')}</div>
      <div class="bpt-bingo-race"><div class="pf-sub">Course au bingo${rank?` · ${esc(shortName(me.name))} est ${rank}${rank===1?'er':'e'}`:''}</div>
        ${race.slice(0,5).map((c,i)=>`<div class="bpt-bingo-race-row${c.name===me.name?' is-me':''}"><span>${i+1}. ${esc(c.name)}</span><b>${c.done}/${c.total}${c.full?' 🎉':c.quines?` · ${c.quines}Q`:''}</b></div>`).join('')}
      </div>`;
  }

  // ---------- Bilan de fin de partie ----------
  function addSummaryNews(rows){
    const content=$('gameSummaryContent');if(!content)return;
    content.querySelector('.bpt-bingo-news')?.remove();
    const list=news(rows);if(!list.length)return;
    const box=document.createElement('div');box.className='bpt-bingo-news';
    box.innerHTML=`<div class="bpt-bingo-news-title">🎱 Bingo des éliminations</div>${list.map(n=>`<div class="bpt-bingo-news-row${n.flag?' is-flag':''}">${n.flag?`<b>${esc(n.flag)} !</b> `:''}${esc(n.killer)} coche ${esc(n.fresh.join(', '))} <span>(${n.done}/${n.total})</span></div>`).join('')}`;
    const podium=content.querySelector('.summary-podium');
    if(podium)podium.after(box);else content.append(box);
  }

  function wrap(fnName,after){
    const original=window[fnName];
    if(typeof original!=='function'||original.__bptBingo)return typeof original==='function';
    const wrapped=function(){const r=original.apply(this,arguments);try{after.apply(this,arguments);}catch(e){console.warn('BPT bingo',e);}return r;};
    wrapped.__bptBingo=true;
    for(const k of Object.keys(original))wrapped[k]=original[k]; // garde les marqueurs des autres modules (__bptShare…)
    window[fnName]=wrapped;return true;
  }
  function install(){
    const a=wrap('renderProfile',()=>renderCard());
    const b=wrap('showEndGameSummary',rows=>addSummaryNews(rows));
    if(a)setTimeout(renderCard,0);
    return a&&b;
  }
  if(!install())document.addEventListener('DOMContentLoaded',install);

  window.BPTBingo={data,news,newsText,renderCard};
})();
