/* BPT 10.4.26 (10.4.177 : têtes gardées ; 10.4.178 : JPEG 1620 px, aperçu avant envoi ; 10.4.180 : visuel de Noël en décembre) — Partage du bilan de partie (WhatsApp ou toute autre appli).
   En tête de la fenêtre « Bilan de la soirée » :
   1. « Photo des vainqueurs » : prise de vue (téléphone) ou choix d'un fichier (PC) ;
   2. « Partager » : visuel du bilan (photo + classement complet avec éliminations)
      - téléphone : menu de partage natif (visuel + texte) ;
      - PC : visuel copié dans le presse-papiers (ou téléchargé) + WhatsApp ouvert → Ctrl + V dans le groupe.
   L'appli n'envoie rien elle-même : l'utilisateur choisit le groupe. */
(function(){
  'use strict';
  const SITE_URL='https://fracalemou.github.io/bpt/';
  const g=name=>typeof window[name]==='function'?window[name]:null;
  const FONT='"Segoe UI",system-ui,-apple-system,Roboto,sans-serif';
  let chosenPhoto=null; // {img, blob} choisie pour ce partage

  const euroTxt=v=>{try{return g('euro')?g('euro')(v):`${Number(v||0)} €`;}catch(_e){return `${Number(v||0)} €`;}};
  const dateTxt=v=>{try{return g('shortDate')?g('shortDate')(v):String(v||'');}catch(_e){return String(v||'');}};
  const durationTxt=rows=>{try{const s=g('bptGameTiming')?.(rows)?.durationSec;return s&&g('formatGameDuration')?g('formatGameDuration')(s):'';}catch(_e){return '';}};
  const isPhone=()=>document.documentElement.classList.contains('bpt-mobile-device');

  // ---------- Données ----------
  function recapData(rows){
    const sorted=rows.slice().sort((a,b)=>Number(a.place)-Number(b.place));
    const first=sorted[0]||{};
    const recap=rows.find(r=>r.endGameRecap)?.endGameRecap||null;
    const kills=Math.max(0,...rows.map(r=>Number(r.kills)||0));
    const hunters=rows.filter(r=>kills>0&&Number(r.kills)===kills).map(r=>r.player);
    let bounty='';
    if(recap){
      if(recap.bountyMode==='individual'){
        const done=[...new Set((recap.missions||[]).map(m=>m.name).filter(Boolean))];
        bounty=done.length?`Bountys individuels réussis : ${done.join(', ')}`:'';
      }else if(recap.bountyName){
        bounty=recap.bountySurvived?`${recap.bountyName} était la cible secrète… et a gagné !`
          :`${recap.bountyHunter} remporte le bounty en éliminant ${recap.bountyName}`;
      }
    }
    const highlights=[...new Set((recap?.highlights||[]).map(h=>String(h.text||h.title||'').trim()).filter(Boolean))];
    return {sorted,game:first.game,date:dateTxt(first.date),location:first.location||'',
      players:sorted.length,duration:durationTxt(sorted),hunters,kills,bounty,highlights,
      bingo:(()=>{try{return window.BPTBingo?.news?.(rows)||[];}catch(_e){return [];}})(), // 10.4.181
      pronos:pronosData(recap), // 10.4.187
      stackFacts:(()=>{try{return (window.bptStackRecapItems?.(recap?.stacks)||[]).map(e=>`${e.title} : ${e.name} — ${e.text}`);}catch(_e){return [];}})()};
  }
  // 10.4.187 — 🔮 Pronos : qui avait vu juste (null si personne n'avait pronostiqué).
  function pronosData(recap){
    const rows=Array.isArray(recap?.betting?.rows)?recap.betting.rows:[];if(!rows.length)return null;
    const hit=r=>r.hit!==undefined?!!r.hit:String(r.pick)===String(r.actual);
    const by=new Map();
    // 10.4.203 : points = cote du prono (comme le classement), barème 3 / 2 seulement sans cote
    const ptsOf=r=>typeof window.bptPronoRowPoints==='function'?window.bptPronoRowPoints(r):(r.type==='winner'?3:2);
    rows.filter(hit).forEach(r=>{const x=by.get(r.player)||{name:r.player,what:[],pts:0};x.what.push(r.type==='winner'?'vainqueur':'1er éliminé');x.pts=Math.round((x.pts+ptsOf(r))*10)/10;by.set(r.player,x);});
    return {count:new Set(rows.map(r=>r.player)).size,seers:[...by.values()].sort((a,b)=>b.pts-a.pts||a.name.localeCompare(b.name,'fr'))};
  }
  function pronosLine(p){
    if(!p)return '';
    return p.seers.length?'Vu juste : '+p.seers.map(x=>`${x.name} (${x.what.join(' + ')}, +${x.pts} pts)`).join(', '):`Personne n’avait vu juste (${p.count} pronostiqueur${p.count>1?'s':''})`;
  }
  // 10.4.203 — top 3 de la saison, seulement quand la partie a eu des pronos
  const ptsTxt=v=>(Math.round(Number(v)*10)/10).toLocaleString('fr-FR',{maximumFractionDigits:1});
  function pronosTopLine(top){return 'Classement des pronostiqueurs : '+top.map((x,i)=>`${i+1}. ${x.name} ${ptsTxt(x.points)} pts`).join(' · ');}
  function fate(r){
    if(Number(r.place)===1)return 'Vainqueur';
    const lv=r.outLevel?` (niv. ${Number(r.outLevel)})`:'';
    return r.killer?`éliminé par ${r.killer}${lv}`:`éliminé${lv}`;
  }

  // Texte : caractères « simples » uniquement (les émojis sont abîmés par certains liens WhatsApp).
  function recapText(d){
    const L=[];
    L.push(`♠ BPT — Partie n°${d.game} · ${d.date}${d.location?` · ${d.location}`:''}`);
    L.push(`${d.players} joueurs${d.duration?` · ${d.duration}`:''}`);
    L.push('');
    L.push('CLASSEMENT');
    d.sorted.forEach(r=>{
      L.push(`${r.place}. ${r.player} — ${Number(r.points)||0} pt${Math.abs(Number(r.points)||0)>1?'s':''}${Number(r.kills)?` · ${r.kills} kill${r.kills>1?'s':''}`:''}${Number(r.gross)?` · ${euroTxt(r.gross)}`:''} — ${fate(r)}`);
    });
    if(d.bingo?.length){L.push('');L.push('BINGO DES ELIMINATIONS');d.bingo.forEach(n=>L.push('- '+window.BPTBingo.newsText(n)));}
    if(d.pronos){L.push('');L.push('PRONOS');L.push('- '+pronosLine(d.pronos));if(d.pronos.top?.length)L.push('- '+pronosTopLine(d.pronos.top));}
    if(d.stackFacts?.length){L.push('');L.push('STACKS');d.stackFacts.forEach(t=>L.push('- '+t));}
    L.push('');
    L.push(`Détails : ${SITE_URL}`);
    return L.join('\n');
  }

  // ---------- Photo ----------
  function imageFromBlob(blob){
    return new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=URL.createObjectURL(blob);});
  }
  async function loadGamePhoto(rows){
    if(chosenPhoto)return chosenPhoto;
    try{
      const r=rows[0]||{};const get=g('getGamePhoto');if(!get)return null;
      let url='';
      for(let i=0;i<12&&!url;i++){url=String(get(r.game,r.season||null)||'');if(!url)await new Promise(res=>setTimeout(res,250));}
      if(!url)return null;
      const res=await fetch(url,{mode:'cors',cache:'force-cache'});if(!res.ok)return null;
      const blob=await res.blob();if(!String(blob.type||'image/jpeg').startsWith('image'))return null;
      return {img:await imageFromBlob(blob),blob};
    }catch(_e){return null;}
  }
  // Réduit une photo de téléphone (souvent 4000 px) pour un partage léger.
  async function shrinkPhoto(file){
    const img=await imageFromBlob(file);
    const max=2160,sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)); // 10.4.178 : 1600 → 2160 px (visuel plus net)
    const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(res=>c.toBlob(b=>res(b),'image/jpeg',.88));
    return {img:await imageFromBlob(blob),blob};
  }

  // ---------- Visuel ----------
  function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
  function setFont(ctx,w,s){ctx.font=`${w} ${s}px ${FONT}`;}
  function ellipsis(ctx,text,maxW){if(ctx.measureText(text).width<=maxW)return text;let t=text;while(t.length>1&&ctx.measureText(t+'…').width>maxW)t=t.slice(0,-1);return t+'…';}

  // 10.4.178 : dessin en coordonnées 1080 px, rendu à l'échelle S (1,5 → 1620 px de large,
  // la taille que WhatsApp garde en qualité standard) pour un visuel net.
  const RENDER_SCALE=1.5;
  // 10.4.180 — Visuel aux couleurs de Noël du 1er décembre au 6 janvier (même période que le thème
  // Noël de l'appli) : fond bleu nuit, guirlande lumineuse en haut, flocons. Hors période : vert habituel.
  const isNoelPeriod=()=>{const n=new Date(),m=n.getMonth();return m===11||(m===0&&n.getDate()<=6);};
  const PAL={
    std:{bg:['#0c1d18','#0b2620','#0e1728'],fade:'12,29,24',sub:'#b9d3cb',dim:'#9fb8b0',foot:'#6f8f86'},
    noel:{bg:['#0b1524','#10213b','#0b1524'],fade:'11,21,36',sub:'#b9c9e0',dim:'#9fb0c8',foot:'#7f93b0'}
  };
  function drawGarland(ctx,W){
    const cols=['#e2463b','#f0c24b','#ffffff','#3fbf6f'],n=17,sag=26,top=14;
    const yAt=x=>{const k=(x%(W/4))/(W/4);return top+sag*4*k*(1-k);}; // 4 festons
    ctx.save();ctx.strokeStyle='rgba(20,60,35,.95)';ctx.lineWidth=3;ctx.beginPath();
    for(let x=0;x<=W;x+=6){x?ctx.lineTo(x,yAt(x)):ctx.moveTo(x,yAt(x));}ctx.stroke();
    for(let i=0;i<n;i++){
      const x=(i+.5)*W/n,y=yAt(x)+9,c=cols[i%4];
      ctx.shadowColor=c;ctx.shadowBlur=16;ctx.fillStyle=c;
      ctx.beginPath();ctx.ellipse(x,y,7,10,0,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle='#2b3b33';ctx.fillRect(x-4,y-14,8,6);
    }
    ctx.restore();
  }
  function drawSnow(ctx,W,H,skip){
    let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    ctx.save();
    for(let i=0;i<Math.round(H/9);i++){
      const x=rnd()*W,y=rnd()*H,r=.8+rnd()*2.4;if(skip&&skip(x,y))continue;
      ctx.fillStyle=`rgba(255,255,255,${(.25+rnd()*.5).toFixed(2)})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function drawRecap(d,photo,opts){
    const W=1080,M=56,S=RENDER_SCALE;
    const noel=opts&&'noel' in opts?!!opts.noel:isNoelPeriod(),P=noel?PAL.noel:PAL.std;
    const c=document.createElement('canvas');c.width=Math.round(W*S);c.height=Math.round(4400*S);
    const ctx=c.getContext('2d');ctx.scale(S,S);ctx.textBaseline='alphabetic';
    // fond
    const H=4400;
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,P.bg[0]);bg.addColorStop(.5,P.bg[1]);bg.addColorStop(1,P.bg[2]);
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    let y=0;
    // photo
    if(photo){
      // 10.4.177 — Photo pleine largeur avec le titre par-dessus (style d'origine), mais les têtes
      // sont gardées : bandeau adapté au format de la photo (660 à 1080 px de haut au lieu de 660 fixe)
      // et cadrage calé EN HAUT de la photo (on sacrifie le bas — jambes, sol — et non plus le haut).
      const img=photo.img,iw=img.naturalWidth,ih=img.naturalHeight;
      const PH=Math.round(Math.min(1080,Math.max(660,W*ih/iw)));
      const sc=Math.max(W/iw,PH/ih),sw=W/sc,sh=PH/sc;
      const sx=(iw-sw)/2,sy=Math.max(0,(ih-sh)*.06);
      ctx.drawImage(img,sx,sy,sw,sh,0,0,W,PH);
      const fade=ctx.createLinearGradient(0,PH*.55,0,PH);fade.addColorStop(0,`rgba(${P.fade},0)`);fade.addColorStop(1,`rgba(${P.fade},1)`);
      ctx.fillStyle=fade;ctx.fillRect(0,0,W,PH);
      y=PH-150;
    }else y=noel?110:70;
    if(noel)drawGarland(ctx,W);
    // titre
    ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=photo?14:0;
    ctx.fillStyle='#f2c853';setFont(ctx,900,40);ctx.fillText(noel?'♠ BPT · BILAN DE LA SOIRÉE  ❄':'♠ BPT · BILAN DE LA SOIRÉE',M,y);
    y+=74;ctx.fillStyle='#ffffff';setFont(ctx,900,72);ctx.fillText(`Partie n°${d.game}`,M,y);
    y+=48;ctx.fillStyle=P.sub;setFont(ctx,600,30);
    ctx.fillText([d.date,d.location,`${d.players} joueurs`,d.duration].filter(Boolean).join('  ·  '),M,y);
    ctx.shadowBlur=0;
    y+=44;
    // classement complet de la partie (comme le tableau du bilan)
    y+=26;
    const tableTop=y-36; // 10.4.180 : pas de flocons sur le classement (lisibilité)
    ctx.fillStyle='#f2c853';setFont(ctx,900,30);ctx.fillText('CLASSEMENT DE LA PARTIE',M,y);
    y+=20;
    const cols=[ // [titre, x, alignement]
      ['Pl.',M+12,'left'],['Joueur',M+70,'left'],['Pts',M+408,'right'],['Kills',M+490,'right'],
      ['Éliminé par',M+520,'left'],['Niv.',M+858,'right'],['Gain',W-M-12,'right']];
    const rowH=60,headH=44;
    ctx.fillStyle='rgba(242,200,83,.14)';roundRect(ctx,M,y,W-2*M,headH,10);ctx.fill();
    setFont(ctx,800,21);ctx.fillStyle='#f2c853';
    cols.forEach(([t,x,al])=>{ctx.textAlign=al;ctx.fillText(t.toUpperCase(),x,y+29);});
    ctx.textAlign='left';
    y+=headH+4;
    d.sorted.forEach((r,i)=>{
      const top=y+i*rowH,mid=top+rowH/2+10;
      if(i%2===1){ctx.fillStyle='rgba(255,255,255,.045)';roundRect(ctx,M,top,W-2*M,rowH,10);ctx.fill();}
      const col=i===0?'#f2c853':i===1?'#d4dbe8':i===2?'#e09a62':'#e7efec';
      const cell=(txt,k,font,color)=>{const [,x,al]=cols[k];ctx.textAlign=al;setFont(ctx,font[0],font[1]);ctx.fillStyle=color;ctx.fillText(txt,x,mid);};
      cell(String(r.place),0,[900,28],col);
      setFont(ctx,800,26);cell(ellipsis(ctx,r.player,cols[2][1]-cols[1][1]-70),1,[800,26],i<3?col:'#ffffff');
      cell(String(Number(r.points)||0),2,[800,26],'#ffffff');
      cell(Number(r.kills)?String(r.kills):'–',3,[700,24],'#ffd9a8');
      const killer=Number(r.place)===1?'Vainqueur':(r.killer||'–');
      setFont(ctx,600,23);cell(ellipsis(ctx,killer,cols[5][1]-cols[4][1]-60),4,[600,23],Number(r.place)===1?'#f2c853':P.sub);
      cell(r.outLevel?String(Number(r.outLevel)):'–',5,[600,23],P.dim);
      cell(Number(r.gross)?euroTxt(r.gross):'–',6,[700,23],Number(r.gross)?'#bff0d6':'#6f8f86');
      ctx.textAlign='left';
    });
    y+=d.sorted.length*rowH+30;
    // 10.4.181 — 🎱 Bingo des éliminations : cases cochées pendant la soirée (4 lignes au plus)
    if(d.bingo?.length){
      y+=30;ctx.fillStyle='#f2c853';setFont(ctx,900,30);ctx.fillText('BINGO DES ÉLIMINATIONS',M,y);y+=16;
      const list=d.bingo.slice(0,4),lh=50;
      ctx.fillStyle='rgba(255,255,255,.05)';roundRect(ctx,M,y,W-2*M,list.length*lh+16,12);ctx.fill();y+=8;
      list.forEach(n=>{
        const mid=y+lh/2+9;let x=M+18;
        if(n.flag){setFont(ctx,900,24);const t=n.flag+' !';ctx.fillStyle='#1a1405';const tw=ctx.measureText(t).width;
          ctx.save();ctx.fillStyle='#f2c853';roundRect(ctx,x-8,mid-27,tw+16,36,18);ctx.fill();ctx.restore();ctx.fillStyle='#1a1405';ctx.fillText(t,x,mid);x+=tw+22;}
        setFont(ctx,700,24);ctx.fillStyle='#ffffff';
        const score=`${n.done}/${n.total}`;setFont(ctx,800,24);const sw=ctx.measureText(score).width;
        setFont(ctx,700,24);const room=W-M-18-sw-20-x;
        const sn=v=>{const p=String(v).trim().split(/\s+/);return p.length>1?`${p[0]} ${p.slice(1).map(w=>w[0].toUpperCase()+'.').join('')}`:p[0];};
        // noms complets → noms courts → nombre de joueurs, selon la place
        let txt=`${n.killer} coche ${n.fresh.join(', ')}`;
        if(ctx.measureText(txt).width>room)txt=`${n.killer} coche ${n.fresh.map(sn).join(', ')}`;
        if(ctx.measureText(txt).width>room&&n.fresh.length>1)txt=`${n.killer} coche ${n.fresh.length} joueurs`;
        ctx.fillText(ellipsis(ctx,txt,room),x,mid);
        ctx.textAlign='right';setFont(ctx,800,24);ctx.fillStyle='#f2c853';ctx.fillText(score,W-M-18,mid);ctx.textAlign='left';
        y+=lh;
      });
      y+=8+10;
      if(d.bingo.length>4){ctx.fillStyle=P.sub;setFont(ctx,600,21);y+=24;ctx.fillText(`+ ${d.bingo.length-4} autre${d.bingo.length>5?'s':''} case${d.bingo.length>5?'s':''} cochée${d.bingo.length>5?'s':''} — détail dans l’appli`,M,y);}
    }
    // 10.4.187 — 🔮 Pronos : qui avait vu juste (une ligne)
    if(d.pronos){
      y+=30;ctx.fillStyle='#f2c853';setFont(ctx,900,30);ctx.fillText('PRONOS',M,y);y+=16;
      const hh=d.pronos.top?.length?108:66;
      ctx.fillStyle='rgba(255,255,255,.05)';roundRect(ctx,M,y,W-2*M,hh,12);ctx.fill();
      setFont(ctx,700,24);ctx.fillStyle='#ffffff';ctx.fillText(ellipsis(ctx,pronosLine(d.pronos),W-2*M-36),M+18,y+42);
      if(d.pronos.top?.length){setFont(ctx,600,22);ctx.fillStyle='#f2c853';ctx.fillText(ellipsis(ctx,pronosTopLine(d.pronos.top),W-2*M-36),M+18,y+84);}
      y+=hh+10;
    }
    y+=30;
    ctx.textAlign='center';ctx.fillStyle=P.foot;setFont(ctx,600,24);ctx.fillText(SITE_URL.replace('https://',''),W/2,y);
    y+=40;
    if(noel){const tableBottom=y-60;drawSnow(ctx,W,y,(x,yy)=>yy>tableTop&&yy<tableBottom&&x>M-6&&x<W-M+6);drawGarland(ctx,W);} // flocons par-dessus, guirlande redessinée au premier plan
    // recadrage à la hauteur utile
    const out=document.createElement('canvas');out.width=c.width;out.height=Math.min(c.height,Math.ceil(y*S));
    out.getContext('2d').drawImage(c,0,0);
    return out;
  }

  // ---------- Envoi ----------
  // 10.4.178 : JPEG pour l'envoi (3 à 5 fois plus léger que le PNG, moins recompressé par WhatsApp) ;
  // PNG seulement pour le presse-papiers du PC (seul format image accepté partout par le presse-papiers).
  const canvasBlob=(c,type='image/jpeg')=>new Promise(res=>c.toBlob(b=>res(b),type,type==='image/jpeg'?.9:undefined));
  function toast(msg){
    const t=document.createElement('div');t.textContent=msg;
    t.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483000;max-width:min(92vw,560px);text-align:center;background:#163d33;color:#fff;padding:12px 18px;border-radius:14px;font:700 15px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.45)';
    document.body.appendChild(t);setTimeout(()=>t.remove(),5200);
  }
  async function copyImage(blob){
    try{if(window.ClipboardItem&&navigator.clipboard?.write){await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);return true;}}catch(_e){}
    return false;
  }
  function downloadBlob(blob,name){
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
  }
  async function buildImage(rows){
    const d=recapData(rows);const photo=await loadGamePhoto(rows);
    if(d.pronos){try{d.pronos.top=await window.bptPronoSeasonTop?.()||[];}catch(_e){d.pronos.top=[];}}
    const canvas=drawRecap(d,photo);
    return {d,canvas,blob:await canvasBlob(canvas),name:`BPT-partie-${d.game||'bilan'}.jpg`};
  }

  // Menu de partage natif (téléphone, et PC Windows avec l'application WhatsApp installée) :
  // il ne reste qu'à choisir WhatsApp puis le groupe. Sinon : visuel copié + WhatsApp Web.
  // 10.4.178 : reçoit le visuel déjà préparé (aperçu) → le partage part tout de suite au clic.
  async function shareNative(rows,pre){
    const {d,blob,name,canvas}=pre||await buildImage(rows);const text=recapText(d);
    const file=new File([blob],name,{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{
        // Le visuel contient déjà tout le classement : on envoie l'image seule.
        await navigator.share({files:[file]});
        return;
      }catch(e){if(e&&e.name==='AbortError')return;}
    }
    if(isPhone()&&navigator.share){try{await navigator.share({text});return;}catch(e){if(e&&e.name==='AbortError')return;}}
    if(isPhone()){
      // Secours téléphone (adresse non sécurisée, vieux navigateur) : l'application WhatsApp
      // s'ouvre avec le classement en texte, il ne reste qu'à choisir le groupe.
      location.href='https://wa.me/?text='+encodeURIComponent(text);
      return;
    }
    await sharePC(rows,{blob,d,name,canvas});
  }
  async function sharePC(rows,pre){
    const {d,blob,name,canvas}=pre||await buildImage(rows);
    let copied=false;
    try{copied=await copyImage(await canvasBlob(canvas,'image/png'));}catch(_e){}
    if(!copied)downloadBlob(blob,name);
    window.open('https://web.whatsapp.com/','_blank','noopener');
    const tip=/firefox/i.test(navigator.userAgent||'')?' Astuce : avec Chrome ou Edge, il suffit de choisir le groupe (pas de Ctrl + V).':'';
    toast((copied
      ?'Visuel du bilan copié. Dans WhatsApp, ouvrez le groupe BPT puis faites Ctrl + V et Envoyer.'
      :'Visuel téléchargé. Dans WhatsApp, ouvrez le groupe BPT et joignez l’image téléchargée.')+tip);
  }

  // ---------- Aperçu avant envoi (10.4.178) ----------
  // Le visuel final s'affiche en grand ; « Envoyer » part tout de suite (visuel déjà prêt),
  // « Changer la photo » rouvre l'appareil photo / le choix de fichier.
  function openPreview(rows,pre,onChangePhoto){
    document.getElementById('bptSharePreview')?.remove();
    const ov=document.createElement('div');ov.id='bptSharePreview';
    ov.style.cssText='position:fixed;inset:0;z-index:2147482000;background:rgba(4,10,8,.92);display:flex;flex-direction:column;align-items:center;padding:14px 12px calc(14px + env(safe-area-inset-bottom));gap:12px';
    const head=document.createElement('div');head.textContent='Aperçu du visuel envoyé';
    head.style.cssText='color:#f2c853;font:800 16px system-ui;flex:none';
    const box=document.createElement('div');box.style.cssText='flex:1 1 auto;min-height:0;width:100%;max-width:560px;overflow:auto;border-radius:12px;background:#0c1d18;-webkit-overflow-scrolling:touch';
    const img=document.createElement('img');img.alt='Aperçu du bilan';img.src=URL.createObjectURL(pre.blob);
    img.style.cssText='display:block;width:100%;height:auto';box.append(img);
    const acts=document.createElement('div');acts.style.cssText='flex:none;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:560px';
    const mk=(txt,bg,fg)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;
      b.style.cssText=`flex:1 1 150px;min-height:48px;border:0;border-radius:12px;font:800 15px system-ui;cursor:pointer;background:${bg};color:${fg}`;return b;};
    const send=mk('📤 Envoyer','#25d366','#06331b');
    const change=mk('📷 Changer la photo','#22392f','#ffffff');
    const cancel=mk('Annuler','transparent','#b9d3cb');cancel.style.border='1px solid #3a5248';
    const close=()=>{URL.revokeObjectURL(img.src);ov.remove();};
    send.addEventListener('click',async()=>{send.disabled=true;try{await shareNative(rows,pre);close();}finally{send.disabled=false;}});
    change.addEventListener('click',()=>{close();onChangePhoto?.();});
    cancel.addEventListener('click',close);
    ov.addEventListener('click',e=>{if(e.target===ov)close();});
    acts.append(send,change,cancel);ov.append(head,box,acts);document.body.append(ov);
  }

  // ---------- Barre de partage ----------
  function addShareBar(rows){
    const content=document.getElementById('gameSummaryContent');
    if(!content||!Array.isArray(rows)||!rows.length)return;
    chosenPhoto=null;
    content.querySelector('.bpt-share-bar')?.remove();
    const bar=document.createElement('div');bar.className='bpt-share-bar';
    bar.innerHTML='<div class="bpt-share-title">Partager le bilan avec le groupe</div>';
    const steps=document.createElement('div');steps.className='bpt-share-steps';

    const input=document.createElement('input');input.type='file';input.accept='image/*';input.hidden=true;
    if(isPhone())input.setAttribute('capture','environment');
    const photoBtn=document.createElement('button');photoBtn.type='button';photoBtn.className='btn ghost bpt-share-photo';
    photoBtn.textContent='📷 Photo des vainqueurs';
    const thumb=document.createElement('img');thumb.className='bpt-share-thumb';thumb.hidden=true;thumb.alt='Photo des vainqueurs';
    photoBtn.addEventListener('click',()=>input.click());
    input.addEventListener('change',async()=>{
      const f=input.files&&input.files[0];if(!f)return;
      photoBtn.disabled=true;photoBtn.textContent='Préparation de la photo…';
      try{
        chosenPhoto=await shrinkPhoto(f);thumb.src=URL.createObjectURL(chosenPhoto.blob);thumb.hidden=false;photoBtn.textContent='📷 Changer la photo';
        // 10.4.28 : la même photo devient la photo de la partie (onglet Parties), en arrière-plan.
        const r0=rows[0]||{};
        if(typeof window.saveGamePhoto==='function'&&r0.game)window.saveGamePhoto(Number(r0.game),f,r0.season||null).catch?.(()=>{});
      }
      catch(_e){toast('Photo illisible, essayez-en une autre.');photoBtn.textContent='📷 Photo des vainqueurs';}
      finally{photoBtn.disabled=false;input.value='';}
      // 10.4.178 : photo changée depuis l'aperçu → l'aperçu se rouvre avec la nouvelle photo
      if(reopenPreview&&chosenPhoto){reopenPreview=false;try{openPreview(rows,await buildImage(rows),changeFromPreview);}catch(_e){}}
    });
    let reopenPreview=false;
    const changeFromPreview=()=>{reopenPreview=true;input.click();};

    const main=document.createElement('button');main.type='button';main.className='btn bpt-share-main';
    main.textContent='📤 Envoyer sur WhatsApp';
    // 10.4.178 : le bouton prépare le visuel et l'affiche en aperçu ; l'envoi se fait depuis l'aperçu.
    main.addEventListener('click',async()=>{
      main.disabled=true;const label=main.textContent;main.textContent='Préparation du visuel…';
      try{openPreview(rows,await buildImage(rows),changeFromPreview);}
      catch(e){console.warn('BPT aperçu',e);await shareNative(rows);}
      finally{main.disabled=false;main.textContent=label;}
    });

    steps.append(input,photoBtn,thumb,main);
    bar.append(steps);
    content.prepend(bar);
  }

  function install(){
    const original=window.showEndGameSummary;
    if(typeof original!=='function'||original.__bptShare)return false;
    const wrapped=function(rows){const r=original.apply(this,arguments);try{addShareBar(rows);}catch(e){console.warn('BPT partage',e);}return r;};
    wrapped.__bptShare=true;window.showEndGameSummary=wrapped;return true;
  }
  if(!install())document.addEventListener('DOMContentLoaded',install);

  window.BPTShareRecap={recapData,recapText,drawRecap,loadGamePhoto,buildImage,shareNative,openPreview};
})();
