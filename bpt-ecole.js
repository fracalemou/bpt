/* BPT 10.4.197-198 — Entraînement : mises en situation de tournoi (Salon en ligne › « S'entraîner »).
   Pour des joueurs confirmés : pas de règles, des décisions à prendre, corrigées par le calcul.
   Trois familles, toutes tirées au hasard et jugées en jetons (sans ante, sans tenir compte des places payées) :
   - « Tapis ou couché » : tapis court (5 à 15 BB), tout le monde s'est couché avant vous ;
   - « Suivre un tapis » : vous êtes grosse blinde, un adversaire fait tapis ;
   - « Tirage » : couleur ou quinte à faire au flop ou au turn, l'adversaire fait tapis ;
   - « Ouvrir » (10.4.197) : premier à relancer, se coucher ou ouvrir ;
   - « Face à une relance » : se coucher, suivre ou relancer (tapis à 25 BB ou moins).
   Chances de gain par tirages au hasard (3 000), gain moyen de chaque option en grosses blindes ; écart < 0,3 BB =
   décision limite. Hypothèses affichées avec la correction.
   Classement du club : bpt/online/ecole/{nom} = {name, n, good, best, kinds:{push|call|draw:{n,good}}, at} (branche
   bpt/online déjà ouverte en écriture aux joueurs connectés). Classé à partir de 20 décisions, au % de bonnes décisions
   (décision limite = bonne). Copie locale (localStorage) pour l'affichage hors connexion. */
(function(){
  "use strict";
  const RANKS="23456789TJQKA",SUITS="shdc",SUIT={s:"♠",h:"♥",d:"♦",c:"♣"};
  const RV=c=>RANKS.indexOf(c[0])+2;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt=n=>(Math.round(n*10)/10).toLocaleString("fr-FR",{minimumFractionDigits:Math.abs(n)<10&&n%1?1:0,maximumFractionDigits:1});
  const pct=x=>Math.round(x*100)+" %";
  const sgn=n=>(n>0?"+":n<0?"−":"")+fmt(Math.abs(n))+" BB";
  // Tirages reproductibles : R() est Math.random, ou un générateur à graine (défi du jour identique pour tout le club,
  // erreur rejouée à l'identique). Le classement des 169 mains est calculé avec une graine fixe : le même partout.
  let R=Math.random;
  const seeded=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const withSeed=(seed,fn)=>{const keep=R;R=seeded(seed);try{return fn();}finally{R=keep;}};
  const newSeed=()=>Math.floor(Math.random()*4294967296)>>>0;
  const pick=a=>a[Math.floor(R()*a.length)];
  const rnd=(a,b)=>a+Math.floor(R()*(b-a+1));
  const DECK=[];for(const s of SUITS)for(const r of RANKS)DECK.push(r+s);

  /* ---------- Évaluation d'une main de 5 à 7 cartes (même calcul que les robots du jeu en ligne) ---------- */
  const straightHigh=has=>{for(let h=14;h>=5;h--){let ok=true;for(let k=0;k<5;k++){const r=h-k;if(!has[r===1?14:r]){ok=false;break;}}if(ok)return h;}return 0;};
  function ev7(cs){
    const cnt=new Array(15).fill(0),bySuit={};
    for(const c of cs){const v=RV(c);cnt[v]++;(bySuit[c[1]]=bySuit[c[1]]||[]).push(v);}
    const fl=Object.values(bySuit).find(a=>a.length>=5);
    if(fl){const has=[];fl.forEach(v=>has[v]=true);const sf=straightHigh(has);if(sf)return [8,sf];}
    const g=[];for(let v=14;v>=2;v--)if(cnt[v])g.push([cnt[v],v]);g.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
    const kick=(n,skip)=>{const o=[];for(let v=14;v>=2&&o.length<n;v--)if(cnt[v]&&!skip.includes(v))o.push(v);return o;};
    if(g[0][0]===4)return [7,g[0][1],...kick(1,[g[0][1]])];
    if(g[0][0]===3&&g[1]&&g[1][0]>=2)return [6,g[0][1],g[1][1]];
    if(fl)return [5,...fl.sort((a,b)=>b-a).slice(0,5)];
    const st=straightHigh(cnt.map(x=>x>0));if(st)return [4,st];
    if(g[0][0]===3)return [3,g[0][1],...kick(2,[g[0][1]])];
    if(g[0][0]===2&&g[1]&&g[1][0]===2)return [2,g[0][1],g[1][1],...kick(1,[g[0][1],g[1][1]])];
    if(g[0][0]===2)return [1,g[0][1],...kick(3,[g[0][1]])];
    return [0,...kick(5,[])];
  }
  const cmp=(a,b)=>{for(let k=0;k<Math.max(a.length,b.length);k++){const d=(a[k]||0)-(b[k]||0);if(d)return d;}return 0;};

  /* ---------- Mains de départ : 169 classes classées par chances contre une main au hasard ---------- */
  const CLASSES=[];
  for(let i=12;i>=0;i--)for(let j=i;j>=0;j--){const a=RANKS[i],b=RANKS[j];if(i===j)CLASSES.push(a+b);else{CLASSES.push(a+b+"s");CLASSES.push(a+b+"o");}}
  const combosOf=k=>{const a=k[0],b=k[1],out=[];
    if(a===b){for(let x=0;x<4;x++)for(let y=x+1;y<4;y++)out.push([a+SUITS[x],b+SUITS[y]]);}
    else if(k[2]==="s"){for(const s of SUITS)out.push([a+s,b+s]);}
    else{for(const s of SUITS)for(const t of SUITS)if(s!==t)out.push([a+s,b+t]);}
    return out;};
  const classOf=(c1,c2)=>{let [x,y]=RV(c1)>=RV(c2)?[c1,c2]:[c2,c1];return x[0]===y[0]?x[0]+y[0]:x[0]+y[0]+(x[1]===y[1]?"s":"o");};
  const RANK_KEY="bpt_ecole_rank_v3";let ranking=null;
  function equityVs(hero,board,villains,N){
    // villains : liste de mains possibles de l'adversaire ; tirage d'une main compatible, puis du tableau.
    const dead=new Set([...hero,...board]);const vs=villains.filter(v=>!dead.has(v[0])&&!dead.has(v[1]));if(!vs.length)return null;
    let win=0;const need=5-board.length;
    for(let n=0;n<N;n++){
      const v=vs[Math.floor(R()*vs.length)],used=new Set([...dead,v[0],v[1]]),run=[];
      while(run.length<need){const c=DECK[Math.floor(R()*52)];if(!used.has(c)){used.add(c);run.push(c);}}
      const full=[...board,...run],d=cmp(ev7([...hero,...full]),ev7([...v,...full]));win+=d>0?1:d===0?0.5:0;
    }
    return win/N;
  }
  // Contre plusieurs adversaires (une main tirée dans chaque fourchette) : part du pot gagnée en moyenne.
  function equityMulti(hero,ranges,N){
    let win=0,n=0;
    for(let it=0;it<N;it++){
      const used=new Set(hero),hands=[];let ok=true;
      for(const r of ranges){let h=null;for(let t=0;t<30&&!h;t++){const c=r[Math.floor(R()*r.length)];if(!used.has(c[0])&&!used.has(c[1]))h=c;}
        if(!h){ok=false;break;}used.add(h[0]);used.add(h[1]);hands.push(h);}
      if(!ok)continue;
      const run=[];while(run.length<5){const c=DECK[Math.floor(R()*52)];if(!used.has(c)){used.add(c);run.push(c);}}
      const me=ev7([...hero,...run]);let best=true,ties=0;
      for(const h of hands){const d=cmp(me,ev7([...h,...run]));if(d<0){best=false;break;}if(d===0)ties++;}
      n++;if(best)win+=1/(1+ties);
    }
    return n?win/n:0;
  }
  async function ensureRanking(onProgress){
    if(ranking)return ranking;
    try{const v=JSON.parse(localStorage.getItem(RANK_KEY)||"null");if(Array.isArray(v)&&v.length===169){ranking=v;return ranking;}}catch(_e){}
    const all=[];for(let i=0;i<52;i++)for(let j=i+1;j<52;j++)all.push([DECK[i],DECK[j]]);
    const eq={},rng=seeded(20261221);
    for(let k=0;k<CLASSES.length;k++){
      const c=combosOf(CLASSES[k])[0],keep=R;R=rng;try{eq[CLASSES[k]]=equityVs(c,[],all,1500);}finally{R=keep;}
      if(k%12===11){onProgress&&onProgress(k/CLASSES.length);await new Promise(r=>setTimeout(r,0));}
    }
    ranking=CLASSES.slice().sort((a,b)=>eq[b]-eq[a]);
    try{localStorage.setItem(RANK_KEY,JSON.stringify(ranking));}catch(_e){}
    return ranking;
  }
  // Les p % meilleures mains (en nombre de combinaisons : paire 6, assortie 4, dépareillée 12).
  function topRange(p){
    const out=[],classes=[];let n=0;const target=p/100*1326;
    for(const k of ranking){if(n>=target)break;const cs=combosOf(k);out.push(...cs);classes.push(k);n+=cs.length;}
    return {combos:out,classes};
  }
  const rangeLabel=r=>{const c=r.classes;const pairs=c.filter(k=>k.length===2),low=pairs[pairs.length-1];
    const ex=c.filter(k=>k.length===3).slice(-3);return `${low?`paires ${low[0]}${low[0]}+`:"aucune paire"}${ex.length?`, jusqu'à ${ex.join(", ")}…`:""}`;};

  /* ---------- Générateurs de situations ---------- */
  // 10.4.199 : table à 5 joueurs (premier de parole, cut-off, bouton, petite et grosse blinde).
  const POS=[{k:"HJ",l:"premier de parole",behind:4},
    {k:"CO",l:"au cut-off",behind:3},{k:"BTN",l:"au bouton",behind:2},{k:"SB",l:"à la petite blinde",behind:1}];
  const dealHero=()=>{const a=pick(DECK);let b;do b=pick(DECK);while(b===a);return [a,b];};
  /* Table vue de dessus (10.4.198) : 9 places dans l'ordre de parole avant le flop, bouton « D », blindes et mises devant
     les joueurs. Avant vous : couchés ; après vous : à parler (pour un tirage, seuls vous et l'adversaire restent). */
  const SEATS=["HJ","CO","BTN","SB","BB"];
  function tableOf(heroK,{openK=null,openBet=0,allin=false,pot=1.5,post=false,board=[],bets=null}={}){
    const hi=SEATS.indexOf(heroK),B=bets||(openK?{[openK]:{bet:openBet,allin,act:allin?"tapis":post?"mise":"relance"}}:{});
    const seats=SEATS.map((k,i)=>{
      let st,bet=0,act="";
      if(k===heroK){st="hero";if(!post)bet=k==="SB"?0.5:k==="BB"?1:0;}
      else if(B[k]){st="bet";bet=B[k].bet;act=B[k].act;}
      else{st=post||i<hi?"fold":"wait";if(st==="wait"&&!post)bet=k==="SB"?0.5:k==="BB"?1:0;}
      return {k,st,bet,act,allin:!!B[k]?.allin};
    });
    return {heroK,seats,pot,board,post};
  }
  // Ante : retirée à la demande du club (10.4.199) — aucune situation avec ante. Le calcul reste prêt (A = 0).
  const anteOf=()=>0,anteTxt=A=>A?" Ante de 1 BB au pot (payée par la grosse blinde).":"";
  // 10.4.199 — profondeur de tapis : short stack (15 BB ou moins), stack moyen (16 à 35 BB), deep stack (plus de 35 BB).
  const depthOf=S=>S<=15?"short":S<=35?"mid":"deep",DEPTH_L={short:"Short stack",mid:"Stack moyen",deep:"Deep stack"};
  const stackOf=(lo=8,hi=100)=>{const t=pick(["short","mid","deep"]),r={short:[8,15],mid:[16,35],deep:[36,100]}[t];
    const a=Math.max(lo,r[0]),b=Math.min(hi,r[1]);return a<=b?rnd(a,b):rnd(lo,hi);};
  // Mains qui aiment les gros tapis (petites et moyennes paires, cartes assorties qui se suivent) : bonus quand on suit deep,
  // malus quand on suit short (plus rien à gagner après le flop).
  const speculative=h=>{const a=RV(h[0]),b=RV(h[1]);return (a===b&&a<=9)||(h[0][1]===h[1][1]&&Math.abs(a-b)<=2&&Math.max(a,b)<=11);};
  const impliedOf=(h,S)=>speculative(h)?(S>=60?0.15:S>=36?0.08:S<=20?-0.12:0):(S>=60&&RV(h[0])!==RV(h[1])&&Math.max(RV(h[0]),RV(h[1]))>=12&&Math.min(RV(h[0]),RV(h[1]))<=9?-0.05:0);
  function depthLine(s){
    const S=s.S,d=depthOf(S);
    if(d==="short")return s.kind==="push"?`Avec ${S} BB (<b>short stack</b>), on joue à tapis ou on se couche : plus de place pour relancer puis abandonner.`
      :`Avec ${S} BB (<b>short stack</b>), chaque jeton compte : on paie seulement quand c'est bon marché, sinon c'est tapis ou se coucher (relancer puis abandonner n'est plus possible).`;
    if(d==="mid")return `Avec ${S} BB (<b>stack moyen</b>), une relance puis une sur-relance engagent déjà tout votre tapis.`;
    return speculative(s.hero)?`Avec ${S} BB (<b>deep stack</b>), votre main peut toucher gros et gagner tout son tapis : c'est le moment de voir des flops.`
      :`Avec ${S} BB (<b>deep stack</b>), il reste beaucoup à jouer après le flop : les paires et cartes assorties y gagnent, votre main moins.`;
  }
  // 10.4.199 — tapis restants affichés (vous et l'adversaire), avec short / moyen / deep stack.
  const PLC={HJ:"premier de parole",CO:"cut-off",BTN:"bouton",SB:"petite blinde",BB:"grosse blinde"};
  function stacksOf(s,r){
    const n=(a,b)=>a+Math.floor(r()*(b-a+1)),me=S=>({who:"Vous",S,d:depthOf(S)}),vil=(k,S,extra="")=>({who:`Adversaire${k?" · "+PLC[k]:""}`,S,d:depthOf(S),extra});
    if(s.stk)return [me(s.stk[0]),vil(s.vk||null,s.stk[1])];
    if(s.kind==="push"||s.kind==="open")return [me(s.S),{who:`${s.behind>1?s.behind+" joueurs":"La grosse blinde"} après vous`,note:s.behind>1?"ils vous couvrent":"elle vous couvre"}];
    if(s.kind==="vsopen"||s.kind==="multi"){const v=s.S+n(5,45);return [me(s.S),vil(s.vk,v)];}
    if(s.kind==="call"){const h=s.V+n(5,60);return [me(h),vil(s.vk,s.V,"tapis")];}
    if(s.kind==="draw"){const h=s.B+n(8,50);return [me(h),vil(null,s.B,"tapis")];}
    return [];
  }
  const stackHtml=x=>`<div class="bpt-ec-stk${x.who==="Vous"?" is-me":""}"><span>${esc(x.who)}</span>${x.S?`<b>${x.extra==="tapis"?"Tapis ":""}${x.S} BB</b><i class="bpt-ec-depth is-${x.d}">${DEPTH_L[x.d]}</i>`:`<b class="is-note">${esc(x.note)}</b>`}</div>`;
  const fr10=p=>{const n=Math.round(p*10);return n<=0?"presque jamais":n>=10?"presque à chaque fois":`${n} fois sur 10`;};
  function posLine(k){
    if(k==="BTN")return "Vous êtes au bouton : après le flop, vous parlerez en dernier.";
    if(k==="SB")return "Vous êtes petite blinde, juste après le bouton : après le flop, vous parlerez en premier.";
    if(k==="BB")return "Vous êtes grosse blinde, deux places après le bouton.";
    if(k==="HJ")return "Vous parlez en premier, deux places avant le bouton.";
    const d=SEATS.indexOf("BTN")-SEATS.indexOf(k);return `Vous êtes ${d} place${d>1?"s":""} avant le bouton.`;
  }

  // Tapis ou couché. Adversaires : chacun suit avec ses c % meilleures mains ; suivi par un seul joueur qui couvre.
  function genPush(){
    const S=rnd(5,15),pos=pick(POS),hero=dealHero(),A=anteOf();
    const c=Math.round(12+(15-S)*1),r=topRange(c),eq=equityVs(hero,[],r.combos,3000);
    const pFold=Math.pow(1-c/100,pos.behind),sb=pos.k==="SB";
    const evFold=sb?-0.5:0,steal=(sb?1:1.5)+A,potCalled=(sb?2*S:2*S+0.5)+A;
    const evPush=pFold*steal+(1-pFold)*(eq*potCalled-S);
    return {kind:"push",S,behind:pos.behind,title:"Tapis ou couché",hero,board:[],
      qs:[["Si vous faites tapis, combien de fois tout le monde se couche-t-il derrière vous ?",pFold],["Si quelqu'un vous suit, combien de fois votre main gagne-t-elle ?",eq]],table:tableOf(pos.k,{pot:1.5+A}),
      simple:[`${pos.behind>1?`${pos.behind} joueurs parlent après vous`:"Seule la grosse blinde parle après vous"} : ils se couchent tous ${fr10(pFold)}, et vous ramassez les blindes sans montrer vos cartes.`,
        `Quand quelqu'un suit, c'est avec une bonne main : la vôtre gagne alors ${fr10(eq)}.`,
        evPush>evFold?`Au total, le tapis rapporte plus que se coucher : ${pFold>=0.5?"les blindes ramassées couvrent largement les fois où vous êtes suivi":"même suivie, votre main tient la route"}.`
          :`Au total, le tapis coûte trop cher : vous êtes suivi trop souvent, et votre main gagne trop peu dans ce cas.`],
      text:`Vous êtes ${pos.l} avec <b>${S} BB</b>. Tout le monde s'est couché avant vous${pos.behind>1?` ; ${pos.behind} joueurs parlent après vous`:" ; seule la grosse blinde parle après vous"}.${anteTxt(A)}`,
      pot:`Pot : ${fmt(1.5+A)} BB`,
      options:[{id:"fold",l:"Se coucher",ev:evFold},{id:"push",l:`Tapis · ${S} BB`,ev:evPush}],
      facts:[["Tout le monde se couche",pct(pFold)+` · vous gagnez ${fmt(steal)} BB`],["Si vous êtes suivi",`${pct(eq)} de chances contre leurs ${c} % meilleures mains`],["Pot si suivi",fmt(potCalled)+" BB"]],
      why:(best)=>best==="push"
        ?`Le tapis rapporte ${sgn(evPush-evFold)} de plus que se coucher : ${pFold>0.5?"les adversaires se couchent assez souvent pour rentabiliser le vol des blindes":"même suivi, votre main garde assez de chances"}${pFold>0.5&&eq>0.45?", et même suivi vous n'êtes pas loin derrière":""}.`
        :`Se coucher coûte moins : suivi ${pct(1-pFold)} du temps, votre main n'a que ${pct(eq)} de chances contre une main qui suit.`,
      hyp:`Chaque adversaire suit avec ses ${c} % meilleures mains (${esc(rangeLabel(r))}). Suivi : un seul adversaire qui vous couvre. Sans ante, en jetons.`,
      steps:[
        `<b>L'enjeu</b> : en vous couchant, vous ${sb?"perdez la petite blinde (−0,5 BB)":"ne perdez rien"}. En faisant tapis, vous risquez ${S} BB pour gagner les ${fmt(steal)} BB des blindes.`,
        `<b>Le vol</b> : ${pos.behind} joueur${pos.behind>1?"s":""} derrière vous, chacun ne suit qu'avec ses ${c} % meilleures mains. Tous se couchent ${pct(pFold)} du temps : ${pct(pFold)} × ${fmt(steal)} = <b>${sgn(pFold*steal)}</b>.`,
        `<b>Quand on vous suit</b> (${pct(1-pFold)} du temps) : vous avez ${pct(eq)} de chances de remporter un pot de ${fmt(potCalled)} BB, soit en moyenne ${fmt(eq*potCalled)} BB récupérés pour ${S} misés : ${sgn(eq*potCalled-S)} × ${pct(1-pFold)} = <b>${sgn((1-pFold)*(eq*potCalled-S))}</b>.`,
        `<b>Bilan</b> : tapis ${sgn(evPush)}, se coucher ${sgn(evFold)}.`],
      tip:pFold>=0.6&&evPush>evFold?`Avec peu de joueurs derrière, le vol des blindes fait l'essentiel du gain : la force de la main compte moins que la position.`
        :evPush<evFold&&pos.behind>=4?`Avec ${pos.behind} joueurs derrière, quelqu'un a une main trop souvent : en début de parole, il faut une vraie main pour partir à tapis.`
        :S<=8?`À ${S} BB, attendre coûte cher : un tour de table vous prend 1,5 BB, soit ${pct(1.5/S)} de votre tapis.`
        :eq>=0.45?`Même suivie, votre main reste proche de pile ou face : le tapis est rarement une erreur grave.`
        :`Contre une main qui suit, vous êtes nettement derrière : tout repose sur le nombre de fois où les autres se couchent.`};
  }
  // Suivre un tapis depuis la grosse blinde.
  function genCall(){
    const V=rnd(5,20),pos=pick(POS),hero=dealHero(),A=anteOf();
    const base={HJ:18,CO:24,BTN:32,SB:45}[pos.k],r0=Math.max(5,Math.min(60,Math.round(base+Math.max(0,12-V)*1.5)));
    const r=topRange(r0),eq=equityVs(hero,[],r.combos,3000);
    const sbV=pos.k==="SB",total=(sbV?2*V:2*V+0.5)+A,toCall=V-1,need=toCall/total;
    const evCall=eq*total-toCall;
    return {kind:"call",V,vk:pos.k,title:"Suivre un tapis",hero,board:[],
      qs:[["Combien de fois faut-il gagner pour que suivre soit rentable ?",need],["Contre ses mains de tapis, combien de fois votre main gagne-t-elle ?",eq]],table:tableOf("BB",{openK:pos.k,openBet:V,allin:true,pot:total-toCall}),
      simple:[`${pos.k==="SB"?"De petite blinde":pos.k==="BTN"?"Du bouton":pos.k==="HJ"?"En premier de parole":"Depuis sa place"}, avec ${V} BB, il fait tapis avec environ ${r0} % de ses mains${r0>=30?" : beaucoup de mains moyennes":r0<=14?" : surtout de bonnes mains":""}.`,
        `Votre grosse blinde est déjà au milieu : il vous reste ${fmt(toCall)} BB à payer pour un pot de ${fmt(total)} BB. Suivre est rentable si vous gagnez plus de ${pct(need)} du temps.`,
        `Contre ses mains, la vôtre gagne ${pct(eq)} du temps : ${eq>=need?"c'est assez, il faut suivre":"ce n'est pas assez, il faut se coucher"}.`],
      text:`Vous êtes <b>grosse blinde</b> et vous couvrez. Un adversaire ${pos.l.replace("à la petite blinde","de petite blinde").replace(/^au /,"au ")} fait <b>tapis ${V} BB</b>, les autres se couchent.${anteTxt(A)}`,
      pot:`À suivre : ${fmt(toCall)} BB · pot final ${fmt(total)} BB`,
      options:[{id:"fold",l:"Se coucher",ev:0},{id:"call",l:`Suivre · ${fmt(toCall)} BB`,ev:evCall}],
      facts:[["Vos chances",`${pct(eq)} contre ses ${r0} % meilleures mains`],["Chances nécessaires",`${pct(need)} (${fmt(toCall)} pour un pot final de ${fmt(total)})`]],
      why:(best)=>best==="call"
        ?`Vous avez ${pct(eq)} de chances alors qu'il en faut ${pct(need)} : suivre rapporte ${sgn(evCall)} en moyenne.`
        :`Il faut ${pct(need)} de chances et vous n'en avez que ${pct(eq)} : suivre coûte ${sgn(evCall).replace("−","")} en moyenne.`,
      hyp:`Il fait tapis avec ses ${r0} % meilleures mains (${esc(rangeLabel(r))}), plus large quand il est court ou en fin de parole. Sans ante, en jetons.`,
      steps:[
        `<b>Sa fourchette</b> : ${pos.l.replace("à la petite blinde","de petite blinde")} avec ${V} BB, il part à tapis avec environ ses ${r0} % meilleures mains (${esc(rangeLabel(r))}).`,
        `<b>Le prix</b> : votre grosse blinde est déjà au pot, il reste ${fmt(toCall)} BB à payer pour un pot final de ${fmt(total)} BB. Chances nécessaires : ${fmt(toCall)} ÷ ${fmt(total)} = <b>${pct(need)}</b>.`,
        `<b>Vos chances</b> contre cette fourchette : <b>${pct(eq)}</b>, soit ${Math.abs(Math.round((eq-need)*100))} point${Math.abs(Math.round((eq-need)*100))>1?"s":""} ${eq>=need?"au-dessus":"en dessous"} du seuil.`,
        `<b>Bilan</b> : ${pct(eq)} × ${fmt(total)} − ${fmt(toCall)} = <b>${sgn(evCall)}</b> pour suivre, 0 pour se coucher.`],
      tip:need<0.42&&evCall>0?`La blinde déjà payée fait baisser le prix : contre un tapis court, la grosse blinde suit beaucoup plus large qu'on ne le croit.`
        :r0>=30&&evCall>0?`En fin de parole ou à tapis court, il part avec beaucoup de mains moyennes : ne lui accordez pas plus qu'il n'a.`
        :r0<=14&&evCall<0?`Un tapis en début de parole est rarement un bluff : sa fourchette est serrée, il faut une main de premier choix.`
        :`Comparez toujours vos chances au prix, jamais à 50 % : un pari perdu plus souvent que gagné peut rester rentable.`};
  }
  // Tirage contre un tapis : l'adversaire a au moins une paire max (ou une paire servie plus haute que le tableau).
  function outsOf(hero,board){
    const used=new Set([...hero,...board]);let n=0;
    for(const c of DECK){if(used.has(c))continue;const e=ev7([...hero,...board,c]);if(e[0]===4||e[0]===5||e[0]===8)n++;}
    return n;
  }
  /* ---------- Bluffs (10.4.202), glissés dans les familles existantes ----------
     Tirages : bluff à la rivière (tirage manqué, il checke) et semi-bluff au flop (tirage, il checke).
     Ouvrir : mise de continuation au flop (vous avez ouvert, la grosse blinde a payé, le flop ne vous aide pas).
     Le profil de l'adversaire change sa fréquence de couchers : prudent ×1,25, équilibré ×1, « paie souvent » ×0,6. */
  const RNAMES={2:"2",3:"3",4:"4",5:"5",6:"6",7:"7",8:"8",9:"9",10:"10",11:"Valet",12:"Dame",13:"Roi",14:"As"};
  const PROF=[{k:"prudent",l:"prudent",m:1.25},{k:"eq",l:"équilibré",m:1},{k:"station",l:"qui paie souvent",m:0.6}];
  const clampF=x=>Math.max(0.05,Math.min(0.9,x));
  const SIZE_L={0.33:"un tiers du pot",0.5:"la moitié du pot",0.75:"les trois quarts du pot",1:"la taille du pot"};
  const bluffTip=(prof,best)=>prof.k==="station"?`Ne bluffez pas un joueur qui paie souvent : contre lui, on mise quand on a une main, pas pour le faire coucher.`
    :prof.k==="prudent"?`Les joueurs prudents lâchent souvent : c'est contre eux que le bluff rapporte le plus.`
    :best==="check"?`Un bluff doit faire coucher l'adversaire assez souvent : mise ÷ (pot + mise) donne le seuil à dépasser.`
    :`Pour un bluff, la mise ÷ (pot + mise) donne combien de fois il doit se coucher : ½ pot → 1 fois sur 3, pot → 1 fois sur 2.`;
  function genRiverBluff(){
    for(let tries=0;tries<400;tries++){
      const used=new Set(),take=()=>{let c;do c=pick(DECK);while(used.has(c));used.add(c);return c;};
      const hero=[take(),take()];if(hero[0][1]!==hero[1][1])continue;
      const board=Array.from({length:5},take);if(new Set(board.map(c=>c[0])).size<5)continue;
      const suits={};board.forEach(c=>suits[c[1]]=(suits[c[1]]||0)+1);if(Math.max(...Object.values(suits))>2||suits[hero[0][1]]!==2)continue;
      if(ev7([...hero,...board])[0]!==0||Math.max(...hero.map(RV))>12)continue;     // couleur manquée, hauteur Dame au plus : peu de chances au showdown
      const dead=new Set([...hero,...board]),chk=[];
      for(let i=0;i<52;i++)for(let j=i+1;j<52;j++){const a=DECK[i],b=DECK[j];if(dead.has(a)||dead.has(b))continue;if(ev7([a,b,...board])[0]<=1)chk.push([a,b]);}
      const eqSD=equityVs(hero,board,chk,1500)||0,prof=pick(PROF),P=rnd(8,24),vk=pick(["HJ","CO","SB","BB"]);
      const F0={0.5:0.42,0.75:0.48,1:0.54},opts=[{id:"check",l:"Checker",ev:eqSD*P}];
      const info=[0.5,0.75,1].map(sz=>{const b=half(P*sz),f=clampF(F0[sz]*prof.m),need=b/(P+b);opts.push({id:"b"+Math.round(sz*100),l:`Bluffer ${sz===0.5?"½ pot":sz===0.75?"¾ pot":"pot"} · ${fmt(b)} BB`,ev:f*P-(1-f)*b});return {sz,b,f,need};});
      const best=opts.slice().sort((a,b)=>b.ev-a.ev)[0],hi=Math.max(...hero.map(RV)),H=rnd(20,70);
      return {kind:"draw",stk:[H,H+rnd(-10,30)],vk,title:"Bluff à la rivière",hero,board,
        qs:[["Pour un bluff de ¾ du pot, combien de fois doit-il se coucher pour que ce soit rentable ?",info[1].need],["Pour un bluff de la taille du pot, combien de fois doit-il se coucher pour que ce soit rentable ?",info[2].need],["Si vous checkez, combien de fois gagnez-vous quand même ?",eqSD]],
        table:tableOf("BTN",{post:true,board,pot:P}),
        text:`Rivière · pot <b>${P} BB</b>. Votre tirage couleur n'est pas rentré : vous n'avez qu'une hauteur ${RNAMES[hi]}. Votre adversaire, un joueur <b>${prof.l}</b>, checke ; vous parlez en dernier.`,
        pot:`Pot : ${P} BB`,
        options:opts,
        simple:[`En checkant, vous ne gagnez que s'il a encore moins que vous : environ ${fr10(eqSD)}.`,
          `Un bluff est rentable s'il se couche plus souvent que mise ÷ (pot + mise) : ½ pot → ${pct(info[0].need)}, ¾ pot → ${pct(info[1].need)}, pot → ${pct(info[2].need)}.`,
          `Un joueur ${prof.l} se couche ici environ ${fr10(info[0].f)} sur ½ pot et ${fr10(info[2].f)} sur une mise pot.`,
          best.id==="check"?`Le meilleur choix est de checker : il ne se couche pas assez souvent pour que le bluff paie.`:`Le meilleur choix est de ${best.l.split(" ·")[0].toLowerCase()} : il se couche assez souvent pour que le bluff rapporte.`],
        why:()=>"",steps:[],tip:bluffTip(prof,best.id),
        hyp:`Quand il checke, il a au plus une paire. Couchers : ½ pot 42 %, ¾ pot 48 %, pot 54 % pour un joueur équilibré (×1,25 prudent, ×0,6 s'il paie souvent). Payé, le bluff perd.`};
    }
    return null;
  }
  function genSemiBluff(){
    for(let tries=0;tries<400;tries++){
      const used=new Set(),take=()=>{let c;do c=pick(DECK);while(used.has(c));used.add(c);return c;};
      const hero=[take(),take()],board=Array.from({length:3},take);
      if(new Set(board.map(c=>c[0])).size<3||ev7([...hero,...board])[0]!==0)continue;
      const outs=outsOf(hero,board);if(outs<8)continue;
      const top=Math.max(...board.map(RV)),dead=new Set([...hero,...board]),vs=[];
      for(let i=0;i<52;i++)for(let j=i+1;j<52;j++){const a=DECK[i],b=DECK[j];if(dead.has(a)||dead.has(b))continue;const e=ev7([a,b,...board]);if(e[0]>=1&&(RV(a)===e[1]||RV(b)===e[1]||e[0]>=2))vs.push([a,b]);}
      if(!vs.length)continue;
      const eq=equityVs(hero,board,vs,2500)||0,prof=pick(PROF),P=rnd(6,16),vk=pick(["SB","BB"]);
      const F0={0.5:0.35,0.75:0.42},opts=[{id:"check",l:"Checker",ev:eq*0.8*P}],info=[];
      for(const sz of [0.5,0.75]){const b=half(P*sz),f=clampF(F0[sz]*prof.m),ev=f*P+(1-f)*(eq*0.9*(P+2*b)-b);info.push({sz,b,f,need:b/(P+b)});opts.push({id:"b"+Math.round(sz*100),l:`Miser ${sz===0.5?"½ pot":"¾ pot"} · ${fmt(b)} BB`,ev});}
      const best=opts.slice().sort((a,b)=>b.ev-a.ev)[0],H=rnd(25,80);
      const fd=(()=>{const c={};[...hero,...board].forEach(x=>c[x[1]]=(c[x[1]]||0)+1);return Object.entries(c).some(([k,v])=>v===4&&hero.some(x=>x[1]===k));})();
      return {kind:"draw",stk:[H,H+rnd(-10,30)],vk,title:"Semi-bluff",hero,board,
        qs:[["Combien de cartes vous font gagner ?",outs,"n"],["Pour une mise de ½ pot, combien de fois doit-il se coucher pour que la mise rapporte à elle seule ?",info[0].need],["Si on vous paie, combien de fois votre main gagne-t-elle à la fin ?",eq]],
        table:tableOf("BTN",{post:true,board,pot:P}),
        text:`Flop · pot <b>${P} BB</b>. Vous avez un tirage ${fd?"couleur":"quinte"} (${outs} cartes vous font gagner). Votre adversaire, un joueur <b>${prof.l}</b>, checke ; vous parlez en dernier.`,
        pot:`Pot : ${P} BB`,
        options:opts,
        simple:[`Miser avec un tirage, c'est un <b>semi-bluff</b> : deux façons de gagner, il se couche tout de suite, ou vous touchez votre ${fd?"couleur":"quinte"}.`,
          `Un joueur ${prof.l} se couche environ ${fr10(info[0].f)} sur une mise de ½ pot : autant de pots gagnés sans montrer vos cartes.`,
          `S'il paie, votre main gagne encore ${pct(eq)} du temps avec deux cartes à venir.`,
          best.id==="check"?`Checker est le meilleur choix : il paie trop souvent, mieux vaut voir la carte suivante gratuitement.`:`${best.l.split(" ·")[0]} est le meilleur choix : la mise rapporte grâce à ses couchers, et votre tirage assure le reste.`],
        why:()=>"",steps:[],tip:prof.k==="station"?`Contre un joueur qui paie souvent, le semi-bluff perd son premier atout (les couchers) : prenez plutôt la carte gratuite.`:`Un tirage se joue mieux en misant qu'en attendant : on gagne souvent tout de suite, et sinon on peut encore toucher.`,
        hyp:`Il paie avec au moins une paire. Couchers : ½ pot 35 %, ¾ pot 42 % pour un joueur équilibré (×1,25 prudent, ×0,6 s'il paie souvent). Payé, vos chances sont réalisées à 90 % ; en checkant, à 80 %.`};
    }
    return null;
  }
  function genCbet(){
    for(let tries=0;tries<300;tries++){
      const hk=pick(["CO","BTN"]),o=pick([2.2,2.5]),hr=topRange(OPEN_R[hk]).combos,hero=pick(hr).slice();
      const used=new Set(hero),take=()=>{let c;do c=pick(DECK);while(used.has(c));used.add(c);return c;};
      const board=Array.from({length:3},take);if(new Set(board.map(c=>c[0])).size<3)continue;
      if(ev7([...hero,...board])[0]!==0||outsOf(hero,board)>=8)continue;           // le flop ne vous aide pas
      const dead=new Set([...hero,...board]),def=rangeBetween(8,45).combos.filter(v=>!dead.has(v[0])&&!dead.has(v[1]));if(!def.length)continue;
      const hits=def.filter(v=>ev7([...v,...board])[0]>=1||outsOf(v,board)>=8),hr2=hits.length/def.length;if(!hits.length)continue;
      const prof=pick(PROF),P=2*o+0.5,eqAll=equityVs(hero,board,def,2000)||0,eqC=equityVs(hero,board,hits,2000)||0;
      const opts=[{id:"check",l:"Checker",ev:eqAll*0.6*P}],info=[];
      for(const [sz,fm] of [[0.33,0.65],[0.75,0.85]]){const b=half(P*sz)||0.5,f=clampF((1-hr2)*Math.min(0.95,fm*prof.m)),ev=f*P+(1-f)*(eqC*0.85*(P+2*b)-b);info.push({sz,b,f,need:b/(P+b)});opts.push({id:"b"+Math.round(sz*100),l:`Miser ${sz===0.33?"⅓ pot":"¾ pot"} · ${fmt(b)} BB`,ev});}
      const best=opts.slice().sort((a,b)=>b.ev-a.ev)[0],dry=hr2<0.45,S=rnd(20,80);
      return {kind:"open",stk:[S,S+rnd(-10,30)],vk:"BB",title:"Mise de continuation",hero,board,
        qs:[["Sur ce flop, combien de fois la grosse blinde touche-t-elle au moins une paire ou un tirage ?",hr2],["Pour une mise d'un tiers du pot, combien de fois doit-il se coucher pour que la mise rapporte à elle seule ?",info[0].need]],
        table:tableOf(hk,{post:true,board,pot:P}),
        text:`Vous avez ouvert à <b>${fmt(o)} BB</b> ${LBL[hk]} et la grosse blinde, un joueur <b>${prof.l}</b>, a payé. Flop · pot <b>${fmt(P)} BB</b> : il ne vous aide pas. La grosse blinde checke ; vous parlez en dernier.`,
        pot:`Pot : ${fmt(P)} BB`,
        options:opts,
        simple:[`Sur ce flop ${dry?"sec":"chargé"}, la grosse blinde touche quelque chose (paire ou tirage) environ ${fr10(hr2)} : ${dry?"le reste du temps, elle n'a rien et lâche souvent":"elle a souvent de quoi payer"}.`,
          `Une petite mise (⅓ pot, ${fmt(info[0].b)} BB) la fait coucher environ ${fr10(info[0].f)} ; elle n'a besoin de marcher que ${pct(info[0].need)} du temps.`,
          `Comme vous avez relancé avant le flop, c'est à vous qu'elle prête les grosses mains : c'est la <b>mise de continuation</b>.`,
          best.id==="check"?(dry?`Checker est le meilleur choix : ${prof.k==="station"?"elle paie trop souvent pour que la mise rapporte":"votre main a déjà de bonnes chances sans miser, inutile de grossir le pot"}.`:`Checker est le meilleur choix : sur ce flop, elle a trop souvent touché.`):`${best.l.split(" ·")[0]} est le meilleur choix : elle lâche assez souvent pour que la mise rapporte.`],
        why:()=>"",steps:[],tip:dry?`Sur un flop sec (cartes éloignées, couleurs différentes), une petite mise suffit : l'adversaire touche rarement.`:`Sur un flop chargé (cartes proches ou de même couleur), l'adversaire touche souvent : misez moins souvent sans main.`,
        hyp:`La grosse blinde paie avec ses mains entre les 8 % et 45 % meilleures. Elle continue toujours avec une paire ou un tirage ; sans rien, elle se couche 65 % du temps sur ⅓ pot, 85 % sur ¾ pot. Vos chances sont réalisées à 85 % après une mise, 60 % en checkant (×1,25 prudent, ×0,6 s'il paie souvent).`};
    }
    return null;
  }
  function genDraw(opt={}){
    const vb=R();if(!opt.street&&vb<0.4){const b=vb<0.2?genRiverBluff():genSemiBluff();if(b)return b;}
    for(let tries=0;tries<400;tries++){
      const n=opt.street==="turn"?4:opt.street==="flop"?3:R()<0.6?3:4,used=new Set(),take=()=>{let c;do c=pick(DECK);while(used.has(c));used.add(c);return c;};
      const hero=[take(),take()],board=Array.from({length:n},take);
      if(new Set(board.map(c=>c[0])).size<board.length)continue;            // tableau sans paire
      const me=ev7([...hero,...board]);if(me[0]!==0)continue;              // rien de fait (hauteur)
      const outs=outsOf(hero,board);if(outs<8)continue;                     // vrai tirage : quinte ouverte, couleur ou les deux
      const top=Math.max(...board.map(RV)),dead=new Set([...hero,...board]),vs=[];
      for(let i=0;i<52;i++)for(let j=i+1;j<52;j++){const a=DECK[i],b=DECK[j];if(dead.has(a)||dead.has(b))continue;
        const e=ev7([a,b,...board]);if(e[0]>=2||(e[0]===1&&e[1]>=top&&(RV(a)===e[1]||RV(b)===e[1])))vs.push([a,b]);}
      if(!vs.length)continue;
      const P=rnd(6,20),B=Math.max(3,Math.round(P*(0.5+R()*1.3)));
      const eq=equityVs(hero,board,vs,3000),total=P+2*B,need=B/total,evCall=eq*total-B;
      const fd=(()=>{const s={};[...hero,...board].forEach(c=>s[c[1]]=(s[c[1]]||0)+1);return Object.entries(s).some(([k,v])=>v===4&&hero.some(c=>c[1]===k));})();
      const quick=outs*(n===3?4:2),vK=pick(["HJ","CO","BTN"]),what=fd?(outs>=12?"couleur ou votre quinte":"couleur"):"quinte";
      return {kind:"draw",B,title:"Tirage",hero,board,
        qs:[["Combien de cartes vous font gagner ?",outs,"n"],["Combien de fois faut-il gagner pour que suivre soit rentable ?",need],["Combien de fois votre main gagne-t-elle ?",eq]],table:tableOf("BB",{openK:vK,openBet:B,allin:true,pot:P+B,post:true,board}),
        simple:[`Il a au moins une paire ; vous n'avez encore rien, il faut toucher votre ${what}.`,
          `${outs} cartes vous font gagner, ${n===3?"avec deux cartes à venir":"avec une seule carte à venir"} : vous gagnez environ ${pct(eq)} du temps.`,
          `Il faut payer ${B} BB pour un pot de ${fmt(total)} BB : il faudrait gagner au moins ${pct(need)} du temps. ${eq>=need?"Le prix est bon, il faut suivre.":"Le prix est trop élevé, il faut se coucher."}`],
        text:`${n===3?"Flop":"Turn"} · pot <b>${P} BB</b>. Votre adversaire fait <b>tapis ${B} BB</b> ; vous le couvrez et c'est la dernière mise de la main.`,
        pot:`À suivre : ${B} BB · pot final ${fmt(total)} BB`,
        options:[{id:"fold",l:"Se coucher",ev:0},{id:"call",l:`Suivre · ${B} BB`,ev:evCall}],
        facts:[["Votre tirage",`${fd?"couleur":"quinte"}${fd&&outs>=12?" + quinte":""} · ${outs} outs`],["Vos chances",`${pct(eq)} (règle des ${n===3?"4":"2"} : ${outs} × ${n===3?4:2} ≈ ${quick} %)`],["Chances nécessaires",`${pct(need)} (${B} pour un pot final de ${fmt(total)})`]],
        why:(best)=>best==="call"
          ?`${pct(eq)} de chances pour ${pct(need)} nécessaires : suivre rapporte ${sgn(evCall)} en moyenne.`
          :`${pct(eq)} de chances pour ${pct(need)} nécessaires : le prix est trop élevé, suivre coûte ${sgn(evCall).replace("−","")} en moyenne.`,
        hyp:`L'adversaire a au moins une paire avec la plus haute carte du tableau (ou une paire servie plus haute) : ${vs.length} combinaisons possibles. Plus aucune mise après le tapis.`,
        steps:[
          `<b>La situation</b> : il a au moins une paire max ; vous n'avez rien de fait, il faut toucher votre ${fd?"couleur":"quinte"}${fd&&outs>=12?" ou votre quinte":""}.`,
          `<b>Vos outs</b> : ${outs} cartes complètent votre main. ${n===3?"Deux cartes à venir":"Une carte à venir"} : règle des ${n===3?4:2} → ${outs} × ${n===3?4:2} ≈ ${quick} %. Calcul exact : <b>${pct(eq)}</b>${eq*100<quick-3?" (certaines de vos cartes lui donnent aussi un brelan, une couleur ou un full)":eq*100>quick+4?" (en plus des outs, une carte haute peut vous donner une meilleure paire que la sienne)":""}.`,
          `<b>Le prix</b> : ${B} BB à payer pour un pot final de ${fmt(total)} BB → il faut <b>${pct(need)}</b>.`,
          `<b>Bilan</b> : ${pct(eq)} × ${fmt(total)} − ${B} = <b>${sgn(evCall)}</b> pour suivre.`],
        tip:n===3?`Au flop, avec deux cartes à venir, un bon tirage (8 à 9 outs ≈ 32-35 %) suit un tapis jusqu'à environ la taille du pot ; un double tirage (15 outs ≈ 54 %) est même favori.`
          :`Au turn, il ne reste qu'une carte : un tirage simple (≈ 17-20 %) ne suit que si le tapis est petit par rapport au pot (moins d'un tiers du pot environ).`};
    }
    return genCall();
  }

  /* ---------- Préflop : ouvrir, et face à une relance (se coucher, suivre ou relancer) ----------
     Quand la main continue après le flop, on compte les chances « réalisées » : une main ne transforme pas toutes ses
     chances en gains (position, initiative). Hypothèse simple : 90 % en position, 75 % hors position, moins pour une
     main faible, plus pour une main forte. */
  const realize=(eq,ip)=>Math.max(0.55,Math.min(1.05,(ip?0.9:0.75)+0.5*(eq-0.45)));
  function rangeBetween(a,b){const hi=new Set(a>0?topRange(a).classes:[]),classes=topRange(b).classes.filter(k=>!hi.has(k));return {classes,combos:classes.flatMap(combosOf)};}
  const half=x=>Math.round(x*2)/2;
  // Défense de CHAQUE joueur derrière une ouverture (dont un tiers en relance), plus large contre une ouverture tardive.
  const OPEN_D={HJ:18,CO:21,BTN:26,SB:34};
  function genOpen(q={}){
    if(!q.pos&&!q.hero&&rnd(1,10)<=3){const c=genCbet();if(c)return c;}   // (R est masqué plus bas dans cette fonction)
    const pos=q.pos?POS.find(x=>x.k===q.pos):pick(POS),hero=q.hero||dealHero(),S=q.S||stackOf(16,100),sb=pos.k==="SB",o=sb?3:S>=36?2.5:2.2,h0=sb?0.5:0,A=q.A??anteOf();
    const d=OPEN_D[pos.k],t=Math.round(d/3),cr=rangeBetween(t,d);
    const eq=equityVs(hero,[],cr.combos,3000),ip=!sb,R=realize(eq,ip);
    const pNo=Math.pow(1-d/100,pos.behind),p3=(1-pNo)*t/d,pC=1-pNo-p3,steal=(sb?1:1.5)+A,pot=(sb?2*o:2*o+0.5)+A;
    const called=eq*R*pot-o,evOpen=pNo*steal+p3*(-o)+pC*called,evFold=-h0;
    // 10.4.206 — taille d'ouverture : plus gros = défense plus étroite (×(2,2/taille)^0,6), mais plus perdu sur relance.
    const sizeEv=sz=>{const dd=d*Math.pow(2.2/sz,0.6),tt=dd/3,pn=Math.pow(1-dd/100,pos.behind),p3s=(1-pn)*tt/dd,pcs=1-pn-p3s,pt=(sb?2*sz:2*sz+0.5)+A;return pn*steal+p3s*(-sz)+pcs*(eq*R*pt-sz);};
    const SIZES=sb?[3,3.5]:[2,2.5,3],sizeOpts=SIZES.map(sz=>({id:"o"+String(sz).replace(".","_"),l:`Relancer · ${fmt(sz)} BB`,ev:sizeEv(sz)}));
    const bestSize=sizeOpts.slice().sort((a,b)=>b.ev-a.ev)[0];
    return {kind:"open",S,behind:pos.behind,title:"Ouvrir",hero,board:[],
      qs:[["Si vous ouvrez, combien de fois tout le monde se couche-t-il derrière vous ?",pNo],["Si on vous paie, combien de fois votre main gagne-t-elle ?",eq]],table:tableOf(pos.k,{pot:1.5+A}),
      simple:[`${pos.behind>1?`${pos.behind} joueurs parlent après vous`:"Seule la grosse blinde parle après vous"} : ils se couchent tous ${fr10(pNo)}, et vous prenez les blindes.`,
        `Sinon, soit on vous relance et vous jetez votre main (${fr10(p3)}), soit on vous paie (${fr10(pC)}) : votre main gagne alors ${pct(eq)} du temps, ${ip?"et vous parlerez après lui, ce qui aide":"mais vous parlerez en premier, ce qui gêne"}.`,
        bestSize.ev>evFold?`Au total, ouvrir rapporte plus que se coucher, et la meilleure taille est ${bestSize.l.split(" · ")[1]} : ${eq>=0.55?"avec une main forte, une relance plus grosse rapporte plus quand on vous paie":"une relance plus petite risque moins quand on vous relance, et vole les blindes presque aussi souvent"}.`:`Au total, ouvrir coûte plus que se coucher : ${pos.behind>=5?"trop de joueurs peuvent se réveiller derrière vous":"votre main joue mal une fois payée"}.`],
      text:`Vous êtes ${pos.l} avec <b>${S} BB</b>. Tout le monde s'est couché avant vous${pos.behind>1?` ; ${pos.behind} joueurs parlent après vous`:" ; seule la grosse blinde parle après vous"}.${anteTxt(A)}`,
      pot:`Pot : ${fmt(1.5+A)} BB · ouverture standard ${fmt(o)} BB`,
      options:[{id:"fold",l:"Se coucher",ev:evFold},...sizeOpts],
      why:(best)=>best==="open"?`Ouvrir rapporte ${sgn(evOpen-evFold)} de plus que se coucher.`:`Ouvrir coûte ${fmt(evFold-evOpen)} BB de plus que se coucher : trop souvent payé ou relancé avec une main qui joue mal.`,
      steps:[
        `<b>L'enjeu</b> : ouvrir à ${fmt(o)} BB pour prendre les blindes (${fmt(steal)} BB${sb?" : celle de la grosse blinde, la vôtre est déjà au pot":""}).`,
        `<b>Personne ne bouge</b> : ${pos.behind} joueur${pos.behind>1?"s":""} derrière, chacun continue avec ses ${d} % meilleures mains. Tous se couchent ${pct(pNo)} du temps → ${pct(pNo)} × ${fmt(steal)} = <b>${sgn(pNo*steal)}</b>.`,
        `<b>Relancé</b> (${pct(p3)} du temps, ses ${t} % meilleures mains) : vous lâchez votre ouverture → <b>${sgn(-p3*o)}</b>.`,
        `<b>Payé</b> (${pct(pC)}) : vous avez ${pct(eq)} contre ses mains de paiement, réalisées à ${pct(R)} ${ip?"en position":"hors position"} : ${pct(eq)} × ${pct(R)} × ${fmt(pot)} − ${fmt(o)} = ${sgn(called)} → <b>${sgn(pC*called)}</b>.`,
        `<b>Bilan</b> : ouvrir ${sgn(evOpen)}, se coucher ${sgn(evFold)}.`],
      tip:pos.behind>=6?`En début de parole, ${pos.behind} joueurs peuvent se réveiller : il faut des mains qui jouent bien une fois payées ou relancées.`
        :evOpen>evFold&&eq<0.42?`En fin de parole, ce sont les blindes qui paient l'ouverture : beaucoup de mains moyennes deviennent rentables.`
        :sb?`De petite blinde, vous jouerez hors position toute la main : ouvrez plus serré qu'au bouton.`
        :`Ouvrez les mains qui gagnent quand on vous paie ; les autres ne valent que par les couchers derrière vous.`,
      hyp:`Chaque joueur derrière continue avec ses ${d} % meilleures mains, dont un tiers en relance (vous lâchez alors). Payé : par la grosse blinde, chances réalisées à ${ip?"90":"75"} % environ. Sans ante, en jetons.`};
  }
  // Face à une ouverture : ses mains d'ouverture selon sa position ; face à une relance il continue avec son meilleur tiers.
  const OPEN_R={HJ:22,CO:28,BTN:42,SB:45},ORDER=["HJ","CO","BTN","SB","BB"];
  const LBL={UTG:"premier de parole",UTG1:"juste après le premier de parole",MP:"en milieu de table",LJ:"en milieu de table",HJ:"premier de parole",CO:"au cut-off",BTN:"au bouton",SB:"de petite blinde",BB:"de grosse blinde"};
  function genVsOpen(q={}){
    const hk=q.hk||pick(["CO","BTN","SB","BB","BB"]),vk=q.vk||pick(ORDER.slice(0,ORDER.indexOf(hk)).filter(k=>k!=="BB"));
    const hero=q.hero||dealHero(),S=q.S||stackOf(10,100),o=vk==="SB"?3:q.o||(S<=20?2:pick([2,2.2,2.5,3])),r0=OPEN_R[vk],vr=topRange(r0),A=q.A??anteOf();
    const h0=hk==="BB"?1:hk==="SB"?0.5:0,ip=!(hk==="SB"||hk==="BB")||(hk==="BB"&&vk==="SB");
    const potB=o+1.5-(vk==="SB"?0.5:0)+A,dead=potB-o-h0;               // pot avant vous ; blindes des autres joueurs
    const eqC=equityVs(hero,[],vr.combos,3000),Rc=Math.max(0.4,realize(eqC,ip)+impliedOf(hero,S)),potCall=potB+o-h0,evCall=eqC*Rc*potCall-o;
    // Relance : il se couche 55 % du temps ; sinon il sur-relance avec ses meilleures mains (15 % de sa fourchette) et
    // paie avec les 30 % suivants. Tapis (25 BB ou moins) : voir cf ci-dessous.
    const shove=S<=25,b=shove?S:half(ip?3*o:3.8*o);
    // 10.4.199 : plus votre tapis est court, plus il paie souvent (il risque peu pour un gros pot) : il paie avec 40 % de
    // sa fourchette à 25 BB, jusqu'à 80 % à 12 BB.
    const cf=shove?Math.min(0.8,0.4+Math.max(0,25-S)*0.03):0;
    const pF=shove?1-cf:0.55,p4=shove?0:0.15,pc=1-pF-p4;
    const cont=shove?topRange(r0*cf):rangeBetween(r0*0.15,r0*0.45),eqR=equityVs(hero,[],cont.combos,3000);
    const potR=shove?2*S+dead:2*b+dead,Rr=shove?1:realize(eqR,ip),contEv=eqR*Rr*potR-b;
    const r4=shove?null:topRange(r0*0.15),eq4=r4?equityVs(hero,[],r4.combos,3000):0,ev4all=eq4*(2*S+dead)-S,ev4=Math.max(-b,ev4all);
    const evRaise=pF*(potB-h0)+p4*ev4+pc*contEv,evFold=-h0;
    // 10.4.206 — deuxième taille de sur-relance (plus grosse) : il se couche plus (60 %), sur-relance un peu moins (12 %).
    const b2=shove?0:half(ip?4*o:4.8*o),pF2=0.6,p42=0.12,pc2=1-pF2-p42,contEv2=shove?0:eqR*Rr*(2*b2+dead)-b2,ev42=shove?0:Math.max(-b2,ev4all);
    const evRaise2=shove?null:pF2*(potB-h0)+p42*ev42+pc2*contEv2;
    const lab=o=>o.l.split(" ·")[0];
    const opts=[{id:"fold",l:"Se coucher",ev:evFold},{id:"call",l:`Suivre · ${fmt(o-h0)} BB`,ev:evCall},{id:"raise",l:shove?`Tapis · ${S} BB`:`Relancer · ${fmt(b)} BB`,ev:evRaise},...(shove?[]:[{id:"raise2",l:`Relancer · ${fmt(b2)} BB`,ev:evRaise2}])];
    const bestOpt=opts.slice().sort((x,y)=>y.ev-x.ev)[0];
    return {kind:"vsopen",S,vk,title:"Face à une relance",hero,board:[],
      qs:[["Contre ses mains d'ouverture, combien de fois votre main gagne-t-elle ?",eqC],[`Si vous ${shove?"faites tapis":"relancez"}, combien de fois se couche-t-il ?`,pF]],table:tableOf(hk,{openK:vk,openBet:o,pot:potB}),
      simple:[`Il ouvre ${LBL[vk]} : depuis là, il joue environ ${r0} % de ses mains${r0>=35?", donc beaucoup de mains moyennes":r0<=15?", donc surtout de bonnes mains":""}.`,
        `Si vous suivez, votre main gagne ${pct(eqC)} du temps contre ce qu'il joue, ${ip?"et vous parlerez après lui":"mais vous parlerez en premier"}.`,
        shove?`Si vous faites tapis, il se couche ${fr10(pF)} ; quand il paie, c'est avec ses meilleures mains, et la vôtre gagne alors ${pct(eqR)} du temps.`
          :`Si vous relancez, il se couche ${fr10(pF)} ; sinon il garde ses meilleures mains (la vôtre gagne alors ${pct(eqR)} du temps) et vous sur-relance parfois.`,
        bestOpt.id==="fold"?`Ici, ni suivre ni ${shove?"faire tapis":"relancer"} ne fait mieux que se coucher.`:bestOpt.id==="call"?`Suivre est le meilleur choix : votre main gagne assez souvent sans qu'il faille le faire coucher.`:`${shove?"Le tapis":"Relancer"} est le meilleur choix : ${pF>=0.6&&eqR<0.45?"il se couche assez souvent pour que ça paie":"votre main domine celles avec lesquelles il continue"}.`],
      text:`Un adversaire ${LBL[vk]} ouvre à <b>${fmt(o)} BB</b>. Vous êtes ${hk==="BB"?"<b>grosse blinde</b>":hk==="SB"?"<b>petite blinde</b>":LBL[hk]} avec <b>${S} BB</b>${hk==="BB"?"":" ; on suppose que les joueurs suivants se couchent"}.${anteTxt(A)}`,
      pot:`Pot : ${fmt(potB)} BB${h0?` (dont votre blinde de ${fmt(h0)})`:""}`,
      options:opts,
      why:(best)=>best==="fold"?`Ni suivre (${sgn(evCall)}) ni ${shove?"le tapis":"relancer"} (${sgn(evRaise)}) ne font mieux que se coucher (${sgn(evFold)}).`
        :best==="call"?`Suivre (${sgn(evCall)}) fait mieux que ${shove?"le tapis":"relancer"} (${sgn(evRaise)}) : votre main gagne assez souvent contre toute sa fourchette, sans la faire coucher.`
        :`${shove?"Le tapis":"Relancer"} (${sgn(evRaise)}) fait mieux que suivre (${sgn(evCall)}) : ${pF>=0.6&&eqR<0.45?"il se couche assez souvent pour payer la relance":"votre main domine ses mains de paiement"}.`,
      steps:[
        `<b>Sa fourchette</b> : ${LBL[vk]}, il ouvre avec ses ${r0} % meilleures mains (${esc(rangeLabel(vr))}).`,
        `<b>Suivre</b> (${fmt(o-h0)} BB) : vous avez ${pct(eqC)} contre toute sa fourchette, réalisées à ${pct(Rc)} ${ip?"en position":"hors position"} dans un pot de ${fmt(potCall)} BB : ${pct(eqC)} × ${pct(Rc)} × ${fmt(potCall)} − ${fmt(o)} = <b>${sgn(evCall)}</b>.`,
        shove?`<b>Tapis</b> : il se couche ${pct(pF)} du temps (vous gagnez ${fmt(potB-h0)} BB) ; il paie avec ${esc(rangeLabel(cont))}, contre lesquelles vous avez ${pct(eqR)} → ${sgn(contEv)}. Total : ${pct(pF)} × ${fmt(potB-h0)} + ${pct(pc)} × ${sgn(contEv)} = <b>${sgn(evRaise)}</b>.`
        :`<b>Relancer à ${fmt(b)} BB</b> : il se couche ${pct(pF)} du temps (+${fmt(potB-h0)} BB). ${pct(p4)} du temps il sur-relance (${esc(rangeLabel(r4))}) : ${ev4all>-b?`vous avez ${pct(eq4)}, vous partez à tapis → ${sgn(ev4)}`:`vous n'avez que ${pct(eq4)}, vous lâchez → ${sgn(-b)}`}. ${pct(pc)} du temps il paie : ${pct(eqR)} réalisées à ${pct(Rr)} → ${sgn(contEv)}. Total : <b>${sgn(evRaise)}</b>.`,
        `<b>Bilan</b> : se coucher ${sgn(evFold)}, suivre ${sgn(evCall)}, ${shove?"tapis":"relancer"} ${sgn(evRaise)}.`],
      tip:bestOpt.id==="raise"&&eqC>=0.55?`Main forte : relancez pour la valeur, les mains qu'il garde sont dominées et le pot grossit.`
        :bestOpt.id==="raise"?`Relance « bluff » : vous gagnez surtout quand il se couche. Choisissez des mains qui ont encore des chances quand il paie (As faible, assorties).`
        :bestOpt.id==="call"&&hk==="BB"?`En grosse blinde, vous avez déjà payé 1 BB et vous fermez l'action : on défend large, surtout contre une ouverture tardive.`
        :bestOpt.id==="call"?`Suivre en position garde ses mains faibles dans sa fourchette : bon choix avec une main qui joue bien après le flop sans être dominante.`
        :r0<=15?`Face à une ouverture en début de parole, beaucoup de mains « jolies » sont dominées (AJ, KQ contre AK, AQ) : couchez sans regret.`
        :`Sans position ni main assez forte pour relancer, se coucher coûte le moins.`,
      hyp:`Il ouvre avec ses ${r0} % meilleures mains. Si vous suivez, les autres se couchent et vos chances sont réalisées à ${ip?"90":"75"} % environ. ${shove?"Sur votre tapis, il paie avec le meilleur 40 % de sa fourchette.":"Sur votre relance, il se couche 55 % du temps, sur-relance à tapis avec le meilleur 15 % de sa fourchette et paie avec les 30 % suivants."} Sans ante, en jetons.`};
  }

  // Plusieurs mises (10.4.198) : une relance, un ou deux joueurs qui suivent ; vous : se coucher, suivre ou relancer.
  // Ceux qui ont seulement suivi ont rarement une très grosse main. Relance : l'ouvreur se couche 55 % du temps, chaque
  // suiveur 75 % ; sinon un seul continue, avec une main forte (le meilleur tiers des mains d'ouverture).
  function genMulti(q={}){
    const hk=q.hk||pick(["BTN","SB","SB","BB","BB"]),hi=SEATS.indexOf(hk);
    const openers=["HJ","CO"].filter(k=>hi-SEATS.indexOf(k)>=2),vk=q.vk||pick(openers);
    const between=SEATS.slice(SEATS.indexOf(vk)+1,hi),nc=q.nc||Math.min(between.length,R()<0.6?1:2);
    const callers=between.slice().sort(()=>R()-0.5).slice(0,nc).sort((a,b)=>SEATS.indexOf(a)-SEATS.indexOf(b));
    const hero=q.hero||dealHero(),S=q.S||stackOf(12,100),o=q.o||pick([2,2.2,2.5]),r0=OPEN_R[vk],A=q.A??anteOf();
    const h0=hk==="BB"?1:hk==="SB"?0.5:0,ip=!(hk==="SB"||hk==="BB"),blinds=1.5;
    const potB=o*(1+nc)+blinds+A,dead=potB-h0;
    const vr=topRange(r0).combos,cr=callers.map(k=>rangeBetween(3,Math.round((OPEN_R[k]||26)*0.7)).combos);
    const eqM=equityMulti(hero,[vr,...cr],2000),k=nc+2,Rm=Math.max(0.5,Math.min(1.2,(ip?0.85:0.7)+0.6*(eqM-1/k)+impliedOf(hero,S)));
    const toCall=o-h0,potCall=potB+toCall,evCall=eqM*Rm*potCall-toCall;
    const shove=S<=25,b=shove?S:half(3*o+o*nc+(ip?0:o)),pAll=0.55*Math.pow(0.75,nc);
    const strong=topRange(Math.max(3,r0*0.35)),eqS=equityVs(hero,[],strong.combos,3000);
    const potR=shove?2*S+dead-o:2*b+dead-o,Rr=shove?1:realize(eqS,ip),contEv=Math.max(-b,eqS*Rr*potR-b);
    const evRaise=pAll*(potB-h0)+(1-pAll)*contEv,evFold=-h0;
    const opts=[{id:"fold",l:"Se coucher",ev:evFold},{id:"call",l:`Suivre · ${fmt(toCall)} BB`,ev:evCall},{id:"raise",l:shove?`Tapis · ${S} BB`:`Relancer · ${fmt(b)} BB`,ev:evRaise}];
    const bestOpt=opts.slice().sort((x,y)=>y.ev-x.ev)[0];
    const bets={[vk]:{bet:o,act:"relance"}};callers.forEach(c=>bets[c]={bet:o,act:"suit"});
    const who=nc===1?`un joueur ${LBL[callers[0]]||"plus loin"} suit`:`deux joueurs suivent`;
    return {kind:"multi",S,vk,title:"Plusieurs mises",hero,board:[],
      qs:[["Si vous suivez, combien de fois votre main gagne-t-elle contre tout ce monde ?",eqM],[`Si vous ${shove?"faites tapis":"relancez"}, combien de fois tout le monde se couche-t-il ?`,pAll]],table:tableOf(hk,{bets,pot:potB}),
      text:`Un adversaire ${LBL[vk]} relance à <b>${fmt(o)} BB</b> et ${who}. Vous êtes ${hk==="BB"?"<b>grosse blinde</b>":hk==="SB"?"<b>petite blinde</b>":LBL[hk]} avec <b>${S} BB</b>${hk==="BB"?"":" ; on suppose que les joueurs suivants se couchent"}.${anteTxt(A)}`,
      pot:`Pot : ${fmt(potB)} BB${h0?` (dont votre blinde de ${fmt(h0)})`:""}`,
      options:opts,
      simple:[`Il y a déjà ${fmt(potB)} BB au milieu : une relance et ${nc===1?"un joueur qui suit":"deux joueurs qui suivent"}. Ceux qui ont seulement suivi ont rarement une très grosse main.`,
        `Si vous suivez, vous jouerez à ${k} : votre main gagne ${pct(eqM)} du temps contre tout ce monde (à ${k}, la part « normale » serait ${pct(1/k)}), ${ip?"et vous parlerez en dernier":"mais vous parlerez en premier"}.`,
        `Si vous ${shove?"faites tapis":`relancez à ${fmt(b)} BB`}, tout le monde se couche ${fr10(pAll)} et vous ramassez ${fmt(potB-h0)} BB ; sinon, celui qui continue a souvent une très bonne main (la vôtre gagne alors ${pct(eqS)} du temps).`,
        bestOpt.id==="fold"?`Ici, se coucher est le meilleur choix : trop de monde, et pas assez de chances de les faire tous coucher.`:bestOpt.id==="call"?`Suivre est le meilleur choix : le pot est gros et votre main peut toucher fort, sans risquer davantage.`:`${shove?"Le tapis":"Relancer"} est le meilleur choix : vous ramassez souvent tout ce qui est déjà au milieu.`],
      why:()=>"",
      steps:[
        `<b>Le pot</b> : relance à ${fmt(o)} BB ${LBL[vk]}, ${nc} joueur${nc>1?"s":""} qui sui${nc>1?"vent":"t"}, plus les blindes${A?" et l'ante":""} → ${fmt(potB)} BB.`,
        `<b>Suivre</b> (${fmt(toCall)} BB) : ${pct(eqM)} de part du pot à ${k} joueurs, réalisée à ${pct(Rm)} ${ip?"en position":"hors position"} : ${pct(eqM)} × ${pct(Rm)} × ${fmt(potCall)} − ${fmt(toCall)} = <b>${sgn(evCall)}</b>.`,
        `<b>${shove?"Tapis":`Relancer à ${fmt(b)} BB`}</b> : tous se couchent ${pct(pAll)} (0,55 × 0,75${nc>1?" × 0,75":""}) → +${fmt(potB-h0)} BB. Sinon un seul continue avec ${esc(rangeLabel(strong))} : vous avez ${pct(eqS)} → ${sgn(contEv)}. Total : <b>${sgn(evRaise)}</b>.`,
        `<b>Bilan</b> : se coucher ${sgn(evFold)}, suivre ${sgn(evCall)}, ${shove?"tapis":"relancer"} ${sgn(evRaise)}.`],
      tip:bestOpt.id==="raise"?`Plus il y a d'argent au milieu, plus une grosse relance rapporte quand tout le monde se couche : les joueurs qui ont seulement suivi lâchent souvent.`
        :bestOpt.id==="call"?`À plusieurs, ce qui compte, c'est de pouvoir toucher fort (paires, cartes assorties) : on suit pour voir le flop à bon prix.`
        :`À plusieurs, une main « moyenne » (As faible, deux figures dépareillées) gagne rarement : elle est souvent dominée.`,
      hyp:`Ouvreur : ses ${r0} % meilleures mains ; suiveurs : mains moyennes (sans les très grosses, qu'ils auraient relancées). Relance : l'ouvreur se couche 55 % du temps, chaque suiveur 75 % ; sinon un seul continue avec une main forte. Sans ante, en jetons.`};
  }

  /* ---------- Session ---------- */
  const KINDS=[["open","Ouvrir"],["vsopen","Face à une relance"],["multi","Plusieurs mises"],["push","Tapis ou couché"],["call","Suivre un tapis"],["draw","Tirages"]];
  const KLABEL=Object.fromEntries([["all","Tout mélanger"],...KINDS]);
  const GEN={open:genOpen,vsopen:genVsOpen,multi:genMulti,push:genPush,call:genCall,draw:genDraw};
  // 10.4.207 — Défi du jour : une décision par étape de la main, dans l'ordre (préflop, préflop face à une mise, flop, turn,
  // rivière) ; on y retrouve se coucher, suivre, checker, relancer (et sa taille), tapis, mise de continuation, bluff.
  // aim : vise une bonne réponse « coucher » ou non (sinon le turn serait presque toujours « se coucher »).
  const bestId=s=>s.options.slice().sort((x,y)=>y.ev-x.ev)[0].id;
  const aim=(fn,wantFold)=>{let s=null;for(let k=0;k<25;k++){s=fn();if(s&&(bestId(s)==="fold")===wantFold)return s;}return s;};
  const DEFI_SLOTS=[
    ["Préflop",()=>{const u=R(),f=R()<0.3;return u<0.65?aim(()=>genOpen({pos:pick(POS).k}),f):aim(genPush,f);}],
    ["Préflop",()=>{const u=R();return u<0.6?genVsOpen():u<0.85?genMulti():genCall();}],
    ["Flop",()=>(R()<0.6?genCbet():null)||genSemiBluff()||genDraw({street:"flop"})],
    ["Turn",()=>aim(()=>genDraw({street:"turn"}),R()<0.5)],
    ["Rivière",()=>{for(let k=0;k<6;k++){const s=genRiverBluff();if(s)return s;}const s=genDraw({street:"turn"});s.street="Turn";return s;}]];
  DEFI_SLOTS.forEach(([st,fn],i)=>{GEN["d"+i]=()=>{const s=fn();if(!s.street)s.street=st;return s;};});
  // Meilleure option, deuxième, et verdict : un choix à moins de MARGIN du meilleur compte comme bon (décision limite).
  function verdict(s,id){
    const by=s.options.slice().sort((a,b)=>b.ev-a.ev),best=by[0],second=by[1],mine=s.options.find(o=>o.id===id)||best;
    const M=(LEVELS[s.lvl]||LEVELS[2]).margin,gap=best.ev-mine.ev,ok=gap<M,close=ok&&(mine!==best||best.ev-second.ev<M);
    return {best,second,mine,ok,close,gap};
  }
  const MARGIN=0.3,SERIES=10,DEFI_N=5;
  // 10.4.200 — niveaux de difficulté. Débutant : réponses chiffrées éloignées, marge « limite » large, décisions nettes.
  // Intermédiaire : réglages d'origine (défi du jour, le même pour tous). Confirmé : réponses proches, marge serrée, cas serrés.
  // Niveau suivant débloqué par une série de 10 réussie à 8 bonnes réponses ou plus.
  const LEVELS=[null,{l:"Débutant",step:0.15,outs:4,margin:0.6},{l:"Intermédiaire",step:0.1,outs:2,margin:0.3},{l:"Confirmé",step:0.05,outs:1,margin:0.15}],UNLOCK=8;
  // Mode rapide : Tapis ou couché, 10 secondes par décision.
  const RAPID_S=10;
  // mode : hub (écran S'entraîner) · play (série libre, défi du jour ou erreur à revoir) · board (classement complet)
  let mode="hub",kind="all",run="free",review=null,cur=null,answered=null,score={n:0,good:0,streak:0},root=null;
  const who=()=>{try{return window.bptOnline?.me?.()||localStorage.getItem("bpt_live3_identity_name")||"";}catch(_e){return "";}};
  const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v;}catch(_e){return d;}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_e){}};
  const statKey=()=>"bpt_ecole_stats_"+who(),errKey=()=>"bpt_ecole_err2_"+who(),defiKey=()=>"bpt_ecole_defi2_"+who();   // 10.4.207 : remise à zéro des défis (nouvelle clé)
  const loadStats=()=>lsGet(statKey(),{})||{};
  const lvlKey=()=>"bpt_ecole_lvl_"+who();
  const lvlState=()=>{const v=lsGet(lvlKey(),null)||{};const fb=Number((board||[]).find(x=>x.name===who())?.lvl)||0;
    const max=Math.max(1,Math.min(3,Number(v.max)||1,3),Math.min(3,fb));return {max,cur:Math.min(max,Number(v.cur)||Math.min(2,max))};};
  function setLvl(cur,max){const st=lvlState();max=Math.max(st.max,max||0);lsSet(lvlKey(),{cur:Math.min(cur,max),max});
    if(max>st.max){const name=who(),d=fdb();if(name&&d)d.ref(`${ECOLE_ROOT}/${nameKey(name)}/lvl`).transaction(x=>Math.max(Number(x)||0,max)).catch(()=>{});}}
  let level=2,unlocked=0;
  const ECOLE_ROOT="bpt/online/ecole",DEFI_ROOT="bpt/online/ecole_defi",MIN_RANKED=20;
  const nameKey=n=>String(n||"").replace(/[.#$\[\]\/]/g,"_");
  const fdb=()=>{try{return window.firebase?.database?.()||null;}catch(_e){return null;}};
  const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
  const hash=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
  function bump(s,ok,k,best){s.n=(Number(s.n)||0)+1;s.good=(Number(s.good)||0)+(ok?1:0);s.kinds=s.kinds||{};const x=s.kinds[k]=s.kinds[k]||{n:0,good:0};x.n++;if(ok)x.good++;
    if(best&&(Number(s.best)||0)<best)s.best=best;return s;}
  function saveRapidBest(g){const st=loadStats();if((Number(st.bestRapid)||0)<g){st.bestRapid=g;lsSet(statKey(),st);}
    const name=who(),d=fdb();if(name&&d)d.ref(`${ECOLE_ROOT}/${nameKey(name)}/bestRapid`).transaction(x=>Math.max(Number(x)||0,g)).catch(()=>{});}
  function saveStats(ok,k){
    const best=run==="free"&&score.n===SERIES?score.good:0;lsSet(statKey(),bump(loadStats(),ok,k,best));
    const name=who(),d=fdb();if(!name||!d)return;
    d.ref(`${ECOLE_ROOT}/${nameKey(name)}`).transaction(x=>{const s=bump(x||{},ok,k,best);s.name=name;s.at=Date.now();return s;}).catch(()=>{});
  }
  // Une situation = famille + graine : on peut la rejouer à l'identique (erreurs à revoir, défi du jour).
  // 10.4.199 : environ 4 situations sur 10 posent une autre question que « Que faites-vous ? » (chances, prix, outs, couchers).
  function quizOf(q,v,type,lvl=2){
    const L=LEVELS[lvl]||LEVELS[2],c=type==="n"?v:Math.min(0.95,Math.max(0.05,Math.round(v*20)/20)),st=type==="n"?L.outs:L.step,lo=type==="n"?1:0.02,hi=type==="n"?30:0.98;
    const cand=[c-2*st,c-st,c+st,c+2*st].filter(x=>x>=lo&&x<=hi),pickD=[];
    for(const x of [c-st,c+st,c-2*st,c+2*st])if(cand.includes(x)&&pickD.length<3)pickD.push(x);
    const vals=[c,...pickD].sort((a,b)=>a-b),lab=x=>type==="n"?`${Math.round(x)} cartes`:`${Math.round(x*100)} %`;
    return {q,choices:vals.map((x,i)=>({id:"q"+i,l:lab(x)})),correct:"q"+vals.indexOf(c),answer:lab(c)};
  }
  function make(k,seed,lvl=2,noQuiz=false){const s=withSeed(seed,()=>GEN[k]());if(!s.street)s.kind=k;else s.title=`${s.street} · ${s.title}`;s.seed=seed;s.lvl=lvl;
    if(s.S){s.depth=depthOf(s.S);s.simple=[depthLine(s),...(s.simple||[])];}
    s.stacks=stacksOf(s,seeded(seed^0x5bd1e995));
    const r=seeded(seed^0x9e3779b9),u=r(),w=r();
    // 10.4.206 : questions chiffrées plus rares (≈ 1 sur 7), place aux décisions
    if(!noQuiz&&s.qs&&s.qs.length&&u<0.15){const [q,v,t]=s.qs[Math.floor(w*s.qs.length)];s.quiz=quizOf(q,v,t,lvl);}
    return s;}
  // Entraînement libre : pas deux fois de suite la même famille (« Tout mélanger »), ni la même main de départ dans la série.
  const recent=[];
  const handKey=h=>{const [a,b]=RV(h[0])>=RV(h[1])?h:[h[1],h[0]];return a[0]+b[0]+(a[0]===b[0]?"":a[1]===b[1]?"s":"o");};
  function generate(k,seedOf,lvl=2,noQuiz=false){
    for(let a=0;a<25;a++){
      const seed=seedOf?seedOf(a):newSeed(),f=k==="all"?KINDS[(seedOf?seed:newSeed())%KINDS.length][0]:k;
      if(!seedOf&&a<20&&k==="all"&&recent.length&&recent[recent.length-1].k===f)continue;
      const s=make(f,seed,lvl,noQuiz);
      if(!seedOf&&a<20&&recent.some(x=>x.h===handKey(s.hero)))continue;
      if(!seedOf){recent.push({k:f,h:handKey(s.hero)});if(recent.length>8)recent.shift();}
      const v=verdict(s,null),d=v.best.ev-v.second.ev;
      const rr=withSeed(seed^0x5bd1e995,()=>R());
      if(lvl===1?(d<0.6&&rr<0.6):lvl===3?(d>2.5&&rr<0.9):(d>4&&rr<0.75))continue; // débutant : décisions nettes ; confirmé : cas serrés
      return s;
    }
    return make(k==="all"?"call":k,seedOf?seedOf(99):newSeed(),lvl,noQuiz);
  }
  // Défi du jour : 5 situations, une de chaque famille, les mêmes pour tout le club (graine = date). Un seul essai.
  // 10.4.200 — défis rattrapables : le défi du jour et ceux des 7 jours précédents (10.4.208) (pas avant le lancement, le 21/12/2026)
  // restent jouables, un seul essai chacun ; le résultat est rangé à la date du défi.
  const DEFI_START="2026-12-22",DEFI_LATE=7;   // 10.4.207 : défis remis à zéro, nouvelle formule dès le 22/12
  const dayStr=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const defiDays=()=>{const out=[],d=new Date();for(let k=0;k<=DEFI_LATE;k++){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()-k),s=dayStr(x);if(s>=DEFI_START)out.push(s);}return out;};
  const dayLabel=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"short"});};
  let defiDate=null,myDefi={},weekBoard=null;
  // 10.4.200 — classement des défis de la semaine (lundi → dimanche) : bonnes réponses cumulées, défis rattrapés compris
  // (rangés à leur date) ; partage WhatsApp en symboles simples (cf. agenda : emojis récents abîmés par wa.me).
  const weekDays=()=>{const d=new Date(),back=(d.getDay()+6)%7,out=[];for(let k=back;k>=0;k--){const s=dayStr(new Date(d.getFullYear(),d.getMonth(),d.getDate()-k));if(s>=DEFI_START)out.push(s);}return out;};
  async function loadWeek(){const d=fdb();if(!d){weekBoard=[];return;}
    try{const res=await Promise.all(weekDays().map(day=>d.ref(`${DEFI_ROOT}/${day}`).once("value").then(x=>x.val()||{})));
      const by=new Map();res.forEach(v=>Object.values(v).forEach(x=>{if(!x||!x.name)return;const r=by.get(x.name)||{name:x.name,good:0,n:0,at:0};r.good+=Number(x.good)||0;r.n++;r.at=Math.max(r.at,Number(x.at)||0);by.set(x.name,r);}));
      weekBoard=[...by.values()].sort((a,b)=>b.good-a.good||a.n-b.n||a.at-b.at);}catch(_e){weekBoard=[];}}
  const weekLabel=()=>{const w=weekDays()[0]||today(),[y,m,d]=w.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("fr-FR",{day:"numeric",month:"long"});};
  function weekText(){
    const rows=(weekBoard||[]).slice(0,10).map((x,i)=>`${i===0?"★":(i+1)+"."} ${x.name} : ${x.good} bonne${x.good>1?"s":""} réponse${x.good>1?"s":""} (${x.n} défi${x.n>1?"s":""})`);
    return ["♠ ♥  *DÉFIS BPT DE LA SEMAINE*  ♦ ♣","",`Semaine du ${weekLabel()} · 5 situations par jour`,"",...(rows.length?rows:["Personne n’a encore relevé de défi."]),"","➜ *Un défi manqué se rattrape pendant 5 jours*","➜ *À toi de jouer dans l’appli BPT* (S’entraîner) :","https://fracalemou.github.io/bpt/"].join("\n");
  }
  function shareWeek(){const url="https://wa.me/?text="+encodeURIComponent(weekText());const w=window.open(url,"_blank","noopener");if(!w)location.href=url;}                                   // défi en cours ; mes défis faits (Firebase), par date
  function defiSituation(i,date=defiDate||today()){const base=hash("bpt-defi-"+date);
    return generate("d"+i,a=>(base+i*7919+a*104729)>>>0,2,true);}
  function defiAll(){let v=lsGet(defiKey(),null)||{};if(v.date&&!v.days)v={days:{[v.date]:{i:v.i,good:v.good,done:v.done}}};return v.days?v:{days:{}};}
  const defiState=(date=today())=>{const l=defiAll().days[date],f=myDefi[date];
    if(f)return {date,i:DEFI_N,good:f.good,done:true};return l?{date,i:l.i||0,good:l.good||0,done:!!l.done}:{date,i:0,good:0,done:false};};
  function saveDefi(date,st){const v=defiAll(),keep=new Set(defiDays());v.days[date]=st;
    for(const k of Object.keys(v.days))if(!keep.has(k))delete v.days[k];lsSet(defiKey(),v);}
  async function loadMyDefi(){const d=fdb(),name=who();if(!d||!name)return;
    try{const res=await Promise.all(defiDays().map(day=>d.ref(`${DEFI_ROOT}/${day}/${nameKey(name)}`).once("value").then(x=>[day,x.val()])));
      myDefi={};res.forEach(([day,v])=>{if(v&&v.name)myDefi[day]=v;});}catch(_e){}}
  let defiBoard=null,board=null;
  async function loadDefiBoard(){const d=fdb();if(!d){defiBoard=[];return;}
    try{defiBoard=Object.values((await d.ref(`${DEFI_ROOT}/${today()}`).once("value")).val()||{}).filter(x=>x&&x.name);}catch(_e){defiBoard=[];}}
  async function loadBoard(){const d=fdb();if(!d){board=[];return;}
    try{const v=(await d.ref(ECOLE_ROOT).once("value")).val()||{};board=Object.values(v).filter(x=>x&&x.name&&x.n);}catch(_e){board=[];}}
  const errors=()=>lsGet(errKey(),[])||[];
  function addError(s,v){const e=errors().filter(x=>x.seed!==s.seed);
    e.unshift({kind:s.kind,seed:s.seed,title:s.title,hero:s.hero,mine:v.mine.l.split(" ·")[0],best:v.best.l.split(" ·")[0],gap:v.gap,at:Date.now()});lsSet(errKey(),e.slice(0,10));}
  const dropError=seed=>lsSet(errKey(),errors().filter(x=>x.seed!==seed));

  /* ---------- Affichage ---------- */
  const card=c=>`<span class="bpt-card${"hd".includes(c[1])?" is-red":""}"><b>${c[0]==="T"?"10":c[0]}</b><i>${SUIT[c[1]]}</i></span>`;
  const fn=n=>esc(String(n).split(" ")[0]);
  const ROLE={BTN:"Bouton",SB:"P. blinde",BB:"G. blinde"};
  function tableHtml(t,heroCards){
    const hi=SEATS.indexOf(t.heroK),N=SEATS.length,at=(i,r)=>{const a=Math.PI/2+((i-hi+N)%N)*2*Math.PI/N;return `left:${(50+r*Math.cos(a)).toFixed(1)}%;top:${(50+r*0.92*Math.sin(a)).toFixed(1)}%`;};
    const seats=t.seats.map((x,i)=>{
      const role=x.st==="hero"?"Vous":ROLE[x.k]||"",state=x.st==="fold"?"couché":x.st==="wait"?"à parler":x.act||"";
      return `<div class="bpt-ec-seat is-${x.st}" style="${at(i,43)}">${x.st==="hero"&&heroCards?`<span class="bpt-ec-hcards">${heroCards.map(card).join("")}</span>`:`<span class="is-av">${x.st==="hero"?"★":""}</span>`}${role?`<b>${role}</b>`:""}${state?`<small>${state}</small>`:""}</div>`
        +(x.bet?`<span class="bpt-ec-chip${x.allin?" is-allin":""}" style="${at(i,x.st==="hero"&&heroCards?17:26)}">${x.allin?"Tapis ":""}${fmt(x.bet)}</span>`:"");
    }).join("");
    const b=SEATS.indexOf("BTN"),a=Math.PI/2+((b-hi+N)%N)*2*Math.PI/N-0.45;   // 10.4.199 : 5 places, « D » entre le bouton et la place précédente
    const dealer=`<span class="bpt-ec-dealer" style="left:${(50+30*Math.cos(a)).toFixed(1)}%;top:${(50+30*0.86*Math.sin(a)).toFixed(1)}%">D</span>`;
    return `<div class="bpt-ec-table" role="img" aria-label="Table : ${esc(posLine(t.heroK))}"><div class="bpt-ec-felt"></div>${seats}${dealer}
      <div class="bpt-ec-center">${t.board.length?`<div class="bpt-ec-mini">${t.board.map(card).join("")}</div>`:""}<span>Pot ${fmt(t.pot)} BB</span></div></div>`;
  }
  const rate=x=>x.good/x.n;
  const rankedOf=b=>b.filter(x=>x.n>=MIN_RANKED).sort((a,c)=>rate(c)-rate(a)||c.n-a.n);
  function hubHtml(){
    const st=loadStats(),me=who(),ds=defiState(),errs=errors();
    const late=defiDays().filter(d=>d!==today()).map(d=>defiState(d)).filter(x=>!x.done).reverse();
    const done=defiBoard?defiBoard.length:null,top=defiBoard&&defiBoard.length?defiBoard.slice().sort((a,b)=>b.good-a.good||a.at-b.at)[0]:null;
    const dots=Array.from({length:DEFI_N},(_x,i)=>`<span class="${i<ds.i?"is-done":""}"></span>`).join("");
    const dateL=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"short"});
    const defi=`<section class="bpt-ec-sec bpt-ec-defi"><div class="bpt-ec-sh"><h2>Défi du jour</h2><span>${esc(dateL)}</span></div>
      <p>${DEFI_N} décisions, du préflop à la rivière, <b>les mêmes pour tout le club</b>. Un seul essai ; un défi manqué se rattrape pendant ${DEFI_LATE} jours.</p>
      <div class="bpt-ec-dots" aria-label="Progression : ${ds.i} sur ${DEFI_N}">${dots}</div>
      ${ds.done?`<p class="bpt-ec-defi-done">Défi relevé : <b>${ds.good} / ${DEFI_N}</b>. Rendez-vous demain.</p>`
        :`<button type="button" class="bpt-ec-cta" data-ec-defi="${today()}">${ds.i?`Reprendre le défi (${ds.i} / ${DEFI_N})`:"Relever le défi"}</button>`}
      ${late.length?`<div class="bpt-ec-late"><b>⏰ ${late.length} défi${late.length>1?"s":""} en retard</b><small>à rattraper dans les ${DEFI_LATE} jours</small>
        ${late.map(x=>`<button type="button" data-ec-defi="${x.date}"><span>${esc(dayLabel(x.date))}</span><span>${x.i?`reprendre ${x.i} / ${DEFI_N} ›`:"Rattraper ›"}</span></button>`).join("")}</div>`:""}
      <p class="bpt-ec-note">${done===null?"…":done?`${done} joueur${done>1?"s l'ont":" l'a"} fait · meilleur score ${top.good}/${DEFI_N} (${fn(top.name)})`:"Personne ne l'a encore fait aujourd'hui."}</p></section>`;
    const ks=KINDS.map(([k,l])=>{const x=st.kinds?.[k];return {k,l,n:x?.n||0,r:x&&x.n?x.good/x.n:null};});
    const weak=ks.filter(x=>x.n>=5).sort((a,b)=>a.r-b.r)[0],wk=weakOf(st);
    const focus=wk?`<button type="button" class="bpt-ec-focus" data-ec-kind="${wk.k}"><span class="is-l">🎯 Travailler mon point faible</span><small><b>${esc(wk.l)}</b> · ${Math.round(100*wk.r)} % de bonnes décisions · série de ${SERIES}</small></button>`
      :`<p class="bpt-ec-note">🎯 Votre point faible apparaîtra ici après 5 décisions dans une famille.</p>`;
    const tile=x=>`<button type="button" class="bpt-ec-kind${weak&&x.k===weak.k&&weak.r<0.7?" is-weak":""}" data-ec-kind="${x.k}">
      <span class="is-l">${esc(x.l)}</span><b>${x.r===null?"—":Math.round(100*x.r)+" %"}</b>
      <span class="bpt-ec-bar"><i style="width:${x.r===null?0:Math.round(100*x.r)}%"></i></span>
      <small>${weak&&x.k===weak.k&&weak.r<0.7?"votre point faible":x.n?`${x.n} décision${x.n>1?"s":""}`:"à découvrir"}</small></button>`;
    const lv=lvlState();
    const lvls=`<div class="bpt-ec-lvls" role="group" aria-label="Niveau de difficulté">${[1,2,3].map(i=>`<button type="button" data-ec-lvl="${i}" class="${i===lv.cur?"is-on":""}${i>lv.max?" is-locked":""}"${i>lv.max?" disabled":""}>${i>lv.max?"🔒 ":""}${LEVELS[i].l}</button>`).join("")}</div>
      <p class="bpt-ec-note">${lv.max<3?`Réussissez une série à ${UNLOCK}/${SERIES} ou plus pour débloquer « ${LEVELS[lv.max+1].l} ».`:"Tous les niveaux sont débloqués."}</p>`;
    const rapid=`<button type="button" class="bpt-ec-rapid" data-ec-rapid><span class="is-l">⚡ Mode rapide</span><small>Tapis ou couché · ${RAPID_S} secondes par décision · série de ${SERIES}${st.bestRapid?` · record ${st.bestRapid}/${SERIES}`:""}</small></button>`;
    const free=`<section class="bpt-ec-sec"><div class="bpt-ec-sh"><h2>Entraînement libre</h2><span>${st.n?`${Math.round(100*st.good/st.n)} % sur ${st.n} décisions`:"vos bonnes décisions"}</span></div>${focus}${lvls}
      <div class="bpt-ec-kinds">${ks.map(tile).join("")}<button type="button" class="bpt-ec-kind is-all" data-ec-kind="all"><span class="is-l">Tout mélanger</span><small>série de ${SERIES}${st.best?` · record ${st.best}/${SERIES}`:""}</small></button></div>${rapid}</section>`;
    // 10.4.200 : « À revoir » retiré (liste des erreurs) à la demande du club.
    let club=`<p class="bpt-ec-wait">Chargement du classement…</p>`;
    if(board){const ranked=rankedOf(board),pos=ranked.findIndex(x=>x.name===me),rows=ranked.slice(0,3).map((x,i)=>[x,i]);
      if(pos>2)rows.push([ranked[pos],pos]);
      const mine=board.find(x=>x.name===me);
      club=(rows.length?rows.map(([x,i])=>`<div class="bpt-ec-top${x.name===me?" is-me":""}"><span>${i+1}</span><span>${fn(x.name)}</span><b>${Math.round(100*rate(x))} %</b><small>${x.n} déc.</small></div>`).join("")
        :`<p class="bpt-ec-none">Personne n'a encore ${MIN_RANKED} décisions.</p>`)
        +(mine&&mine.n<MIN_RANKED?`<p class="bpt-ec-note">Vous : en rodage, ${mine.n} décision${mine.n>1?"s":""} sur ${MIN_RANKED}.</p>`:"");}
    const me2=who(),wb=weekBoard,wpos=wb?wb.findIndex(x=>x.name===me2):-1,wrows=wb?wb.slice(0,5).map((x,i)=>[x,i]):[];
    if(wpos>4)wrows.push([wb[wpos],wpos]);
    const weekS=`<section class="bpt-ec-sec bpt-ec-week"><div class="bpt-ec-sh"><h2>🏆 Défis de la semaine</h2><span>depuis le ${esc(weekLabel())}</span></div>
      ${wb===null?`<p class="bpt-ec-wait">Chargement…</p>`:wrows.length?wrows.map(([x,i])=>`<div class="bpt-ec-top${x.name===me2?" is-me":""}"><span>${i+1}</span><span>${fn(x.name)}</span><b>${x.good} pts</b><small>${x.n} défi${x.n>1?"s":""}</small></div>`).join("")
        :`<p class="bpt-ec-none">Personne n'a encore relevé de défi cette semaine.</p>`}
      <p class="bpt-ec-note">1 point par bonne réponse, défis rattrapés compris.</p>
      ${wb&&wb.length?`<button type="button" class="bpt-ec-wa" data-ec-wa>💬 Partager sur WhatsApp</button>`:""}</section>`;
    if(board&&boardOpen)club=boardHtml();
    const clubS=`<section class="bpt-ec-sec"><div class="bpt-ec-sh"><h2>Classement du club</h2><span>dès ${MIN_RANKED} décisions</span></div>${club}
      <button type="button" class="bpt-ec-link" data-ec-board>${boardOpen?"Réduire le classement ‹":"Classement complet ›"}</button></section>`;
    return `<div class="bpt-ec-title"><h1>S'entraîner</h1><p>Des décisions de tournoi, corrigées et expliquées.</p></div>
      <div class="bpt-ec-hub"><div class="bpt-ec-col">${defi}${free}</div><div class="bpt-ec-col">${weekS}${clubS}</div></div>`;
  }
  function boardHtml(){
    if(!board)return `<p class="bpt-ec-wait">Chargement du classement…</p>`;
    const ranked=rankedOf(board),rookies=board.filter(x=>x.n<MIN_RANKED).sort((a,b)=>b.n-a.n),me=who();
    const KL={open:"Ouvrir",vsopen:"Face relance",multi:"Plusieurs",push:"Tapis",call:"Suivre",draw:"Tirage"};
    const row=(x,i)=>`<div class="bpt-ec-r${x.name===me?" is-me":""}"><span class="is-pos">${i===null?"":i+1}</span><span class="is-name">${fn(x.name)}<small>${Object.keys(KL).map(k=>{const v=x.kinds?.[k];return v&&v.n?`${KL[k]} ${Math.round(100*v.good/v.n)} %`:"";}).filter(Boolean).join(" · ")}</small></span><b>${Math.round(100*rate(x))} %</b><span>${x.n}</span><span>${x.best?x.best+"/"+SERIES:"—"}</span></div>`;
    return `<div class="bpt-ec-rank"><div class="bpt-ec-r is-head"><span></span><span class="is-name">Joueur</span><span>Score</span><span>Déc.</span><span>Série</span></div>
      ${ranked.length?ranked.map(row).join(""):`<p class="bpt-ec-none">Personne n'a encore ${MIN_RANKED} décisions.</p>`}
      ${rookies.length?`<p class="bpt-ec-rookies">En rodage (moins de ${MIN_RANKED} décisions)</p>${rookies.map(x=>row(x,null)).join("")}`:""}</div>
      <p class="bpt-ec-hyp">Score = part de bonnes décisions (une décision limite compte comme bonne). Classement à partir de ${MIN_RANKED} décisions ; à égalité, le plus de décisions devant.</p>`;
  }
  const total=()=>run==="defi"?DEFI_N:run==="review"?1:SERIES;
  // 10.4.201 — point faible : la famille la moins réussie (au moins 5 décisions, moins de 70 %).
  function weakOf(st){const w=KINDS.map(([k,l])=>{const x=st.kinds?.[k];return {k,l,n:x?.n||0,r:x&&x.n?x.good/x.n:1};}).filter(x=>x.n>=5).sort((a,b)=>a.r-b.r)[0];
    return w&&w.r<0.7?w:null;}
  function endHtml(st,N){
    const rec=run==="free"&&st.best?` · record ${st.best} / ${SERIES}`:run==="rapid"&&st.bestRapid?` · record ${st.bestRapid} / ${SERIES}`:"";
    const up=run==="free"&&unlocked?`<br>🎉 Niveau <b>${LEVELS[unlocked].l}</b> débloqué !`:"";
    const wk=weakOf(st),again=wk&&!(run==="free"&&kind===wk.k);
    return `<p class="bpt-ec-end">${run==="defi"?"Défi terminé":"Série terminée"} : <b>${score.good} / ${N}</b>${rec}${up}</p>`
      +(again?`<button type="button" class="bpt-ec-focus is-end" data-ec-kind="${wk.k}"><span class="is-l">🎯 Travailler mon point faible</span><small><b>${esc(wk.l)}</b> · ${Math.round(100*wk.r)} %</small></button>`:"");
  }
  function playHtml(){
    const s=cur,st=loadStats(),N=total();
    const what=run==="rapid"?"⚡ Mode rapide":run==="defi"?(defiDate&&defiDate!==today()?`Défi du ${dayLabel(defiDate).replace(/^\S+ /,"")}`:"Défi du jour"):run==="review"?"À revoir":KLABEL[kind];
    const sub=run==="rapid"?"":s&&(run!=="free"||kind==="all")?` · ${esc(s.title)}`:"";
    const sc=run==="review"?"":`<span class="bpt-ec-sc">${Math.min(score.n+(answered?0:1),N)}/${N} · ✅ ${score.good} · 🔥 ${score.streak}</span>`;
    const head=`<div class="bpt-ec-bar-top"><button type="button" class="bpt-ec-back" data-ec-hub aria-label="Retour à S'entraîner">‹</button><b>${run==="free"&&kind==="all"&&s?esc(s.title):esc(what)+sub}</b>${run==="free"?`<em class="bpt-ec-lv">${LEVELS[level].l}</em>`:""}${sc}</div>`;
    if(!s)return head+`<p class="bpt-ec-wait" data-ec-wait>Préparation des mains de départ…</p>`;
    const last=answered&&score.n>=N;
    let res="";
    if(answered&&s.quiz){
      const ok=answered===s.quiz.correct,mineL=s.quiz.choices.find(c=>c.id===answered)?.l||"";
      const end=last&&run!=="review"?endHtml(st,N):"";
      const nextL=run==="review"?"Retour à l'entraînement":last?(run==="defi"?"Voir le résultat":"Nouvelle série →"):"Situation suivante →";
      const vb=s.options.slice().sort((a,b)=>b.ev-a.ev)[0];
      res=`<div class="bpt-ec-res ${ok?"is-ok":"is-ko"}"><b>${ok?"✅ Bonne réponse":"❌ Pas tout à fait"}</b>
        <span>${ok?"":`Vous avez répondu ${esc(mineL)}. `}Réponse : <b>${esc(s.quiz.answer)}</b>. Et la bonne décision ici : <b>${esc(vb.l.split(" ·")[0])}</b>.</span></div>
        ${end}<button type="button" class="bpt-ec-next" data-ec-next>${nextL}</button>
        <div class="bpt-ec-why"><b>Pourquoi ?</b><ul>${(s.simple||[]).map(x=>`<li>${x}</li>`).join("")}</ul>${s.tip?`<p class="bpt-ec-tip">💡 <b>À retenir</b> : ${s.tip}</p>`:""}</div>`;
    }else if(answered){
      const v0=verdict(s,answered==="timeout"?null:answered),{best,second,ok:ok0,close:close0,gap:gap0}=v0,lb=o=>esc(o.l.split(" ·")[0]);
      const to=answered==="timeout",mine=to?{l:"Temps écoulé"}:v0.mine,ok=!to&&ok0,close=!to&&close0,gap=to?0:gap0;
      const end=last&&run!=="review"?endHtml(st,N):"";
      const nextL=run==="review"?"Retour à l'entraînement":last?(run==="defi"?"Voir le résultat":"Nouvelle série →"):"Situation suivante →";
      res=`<div class="bpt-ec-res ${close?"is-close":ok?"is-ok":"is-ko"}"><b>${to?"⏱ Temps écoulé":close?"⚖️ Décision limite":ok?"✅ Bonne décision":"❌ Pas le bon choix"}</b>
        <span>${mine!==best&&ok?`« ${lb(mine)} » vaut presque « ${lb(best)} » : les deux se défendent.`:close?`« ${lb(best)} » et « ${lb(second)} » se valent : les deux se défendent.`:`Meilleur choix : <b>${lb(best)}</b>${mine!==best?` (votre choix fait perdre ${fmt(gap)} BB en moyenne)`:""}.`}</span></div>
        ${end}<button type="button" class="bpt-ec-next" data-ec-next>${nextL}</button>
        <p class="bpt-ec-evh">Gain moyen de chaque choix</p><div class="bpt-ec-evs">${s.options.map(o=>`<div class="${o===best?"is-best":""}"><span>${esc(o.l.split(" ·")[0])}</span><b>${sgn(o.ev)}</b></div>`).join("")}</div>
        <div class="bpt-ec-why"><b>Pourquoi ?</b><ul>${(s.simple||[]).map(x=>`<li>${x}</li>`).join("")}</ul>${s.tip?`<p class="bpt-ec-tip">💡 <b>À retenir</b> : ${s.tip}</p>`:""}</div>
`;
    }
    return head+`<div class="bpt-ec-flat${answered?" is-answered":""}"><div class="bpt-ec-sit">
        <p class="bpt-ec-text">${s.text}</p>
        ${s.board.length?`<div class="bpt-ec-board">${s.board.map(card).join("")}</div>`:""}
        <div class="bpt-ec-hero">${s.hero.map(card).join("")}</div><p class="bpt-ec-pot">${s.pot}</p>
        ${s.stacks&&s.stacks.length?`<div class="bpt-ec-stks">${s.stacks.map(stackHtml).join("")}</div>`:""}
        ${s.table.post?"":`<p class="bpt-ec-pos">${posLine(s.table.heroK)}</p>`}</div>
      <div class="bpt-ec-side">${answered?res:s.quiz?`<p class="bpt-ec-q">❓ ${esc(s.quiz.q)}</p><div class="bpt-ec-acts is-quiz">${s.quiz.choices.map(o=>`<button type="button" data-ec-ans="${o.id}" class="is-go">${esc(o.l)}</button>`).join("")}</div>`
        :`<p class="bpt-ec-q">Que faites-vous ?</p>${run==="rapid"?`<div class="bpt-ec-timer" data-ec-timer><i style="width:100%"></i><span>${RAPID_S} s</span></div>`:""}<div class="bpt-ec-acts">${s.options.map(o=>`<button type="button" data-ec-ans="${o.id}" class="${o.id==="fold"?"is-fold":"is-go"}">${esc(o.l)}</button>`).join("")}</div>`}</div></div>`;
  }
  function draw(){
    if(!root)return;
    document.body.classList.toggle("bpt-ec-playing",mode==="play"&&!!document.getElementById("ecole")?.classList.contains("active"));
    root.innerHTML=mode==="play"?playHtml():hubHtml();
  }
  function hub(){stopTimer();mode="hub";cur=null;answered=null;level=lvlState().cur;draw();board=null;defiBoard=null;weekBoard=null;
    Promise.all([loadBoard(),loadDefiBoard(),loadMyDefi(),loadWeek()]).then(()=>{level=lvlState().cur;}).then(()=>{if(mode==="hub")draw();});}
  async function deal(){
    cur=null;answered=null;draw();
    await ensureRanking(p=>{const w=root?.querySelector("[data-ec-wait]");if(w)w.textContent=`Préparation des mains de départ… ${Math.round(p*100)} %`;});
    await new Promise(r=>setTimeout(r,0));
    cur=run==="defi"?defiSituation(score.n):run==="review"?make(review.kind,review.seed):run==="rapid"?generate("push",null,level,true):generate(kind,null,level);draw();
    if(run==="rapid")startTimer();
    window.scrollTo?.({top:0,behavior:"smooth"});
  }
  let timer=null;
  const stopTimer=()=>{if(timer){clearInterval(timer);timer=null;}};
  function startTimer(){stopTimer();const end=Date.now()+RAPID_S*1000;
    timer=setInterval(()=>{const left=end-Date.now(),el=root?.querySelector("[data-ec-timer]");
      if(el){el.querySelector("i").style.width=Math.max(0,100*left/(RAPID_S*1000))+"%";el.querySelector("span").textContent=Math.max(0,Math.ceil(left/1000))+" s";el.classList.toggle("is-low",left<=3000);}
      if(left<=0){stopTimer();answer("timeout");}},100);}
  function start(r,k,date){stopTimer();unlocked=0;run=r;kind=k||"all";mode="play";
    if(r==="defi"){defiDate=defiDays().includes(date)?date:today();const ds=defiState(defiDate);if(ds.done){hub();return;}score={n:ds.i,good:ds.good,streak:0};}else score={n:0,good:0,streak:0};
    deal();}
  function answer(id){
    if(!cur||answered)return;answered=id;stopTimer();
    const v=id==="timeout"?{ok:false}:cur.quiz?{ok:id===cur.quiz.correct,quiz:true,mine:{l:cur.quiz.choices.find(c=>c.id===id)?.l||""},best:{l:cur.quiz.answer},gap:0}:verdict(cur,id),ok=v.ok;
    if(run==="review"){if(ok)dropError(cur.seed);score.n=1;draw();return;}
    score.n++;if(ok){score.good++;score.streak++;}else score.streak=0;
    saveStats(ok,cur.kind);
    if(score.n>=SERIES&&run==="rapid")saveRapidBest(score.good);
    if(score.n>=SERIES&&run==="free"&&score.good>=UNLOCK&&level<3&&lvlState().max<=level){unlocked=level+1;setLvl(level,level+1);}
    if(run==="defi"){const day=defiDate||today(),ds={i:score.n,good:score.good,done:score.n>=DEFI_N};saveDefi(day,ds);
      const name=who(),d=fdb();if(ds.done&&name&&d){const rec={name,good:ds.good,at:Date.now(),...(day!==today()?{late:true}:{})};myDefi[day]=rec;
        d.ref(`${DEFI_ROOT}/${day}/${nameKey(name)}`).set(rec).catch(()=>{});}}
    draw();
  }
  function onClick(e){
    const g=s=>e.target.closest(s);let el;
    if(g("[data-ec-hub]")){stopTimer();hub();return;}
    if(g("[data-ec-board]")){boardOpen=!boardOpen;draw();if(boardOpen)root.querySelector("[data-ec-board]")?.closest("section")?.scrollIntoView({block:"start",behavior:"smooth"});return;}
    if((el=g("[data-ec-lvl]"))){if(!el.disabled){level=Number(el.dataset.ecLvl);setLvl(level);draw();}return;}
    if(g("[data-ec-wa]")){shareWeek();return;}
    if(g("[data-ec-rapid]")){start("rapid","push");return;}
    if((el=g("[data-ec-defi]"))){start("defi",null,el.dataset.ecDefi);return;}
    if((el=g("[data-ec-kind]"))){start("free",el.dataset.ecKind);return;}
    if((el=g("[data-ec-review]"))){review=errors().find(x=>String(x.seed)===el.dataset.ecReview);if(review)start("review");return;}
    if((el=g("[data-ec-ans]"))){answer(el.dataset.ecAns);return;}
    if(g("[data-ec-next]")){
      if(run==="review"||(run==="defi"&&score.n>=DEFI_N)){hub();return;}
      if(score.n>=SERIES){score={n:0,good:0,streak:0};unlocked=0;}deal();return;}
  }
  // L'écran S'entraîner est une vue de l'appli (#ecole, onglet Live › S'entraîner) : rendu à chaque ouverture.
  function mount(){
    root=document.getElementById("bptEcoleRoot");if(!root)return;
    if(!root.dataset.ecBound){root.dataset.ecBound="1";root.addEventListener("click",onClick);}
    const view=document.getElementById("ecole");
    if(view&&!view.dataset.ecObs){view.dataset.ecObs="1";let was=false;
      new MutationObserver(()=>{const on=view.classList.contains("active");if(on&&!was){if(mode==="play"&&cur)draw();else hub();}if(!on){document.body.classList.remove("bpt-ec-playing");if(timer){stopTimer();if(mode==="play"&&run==="rapid")hub();}}was=on;}).observe(view,{attributes:true,attributeFilter:["class"]});}
  }
  // Le classement complet est rangé avec les autres : Championnat › Classement › « 🎯 Entraînement ».
  async function renderBoard(el){
    const head=`<div class="bpt-ec-sh"><h2>🎯 Classement de l'entraînement</h2><span>bonnes décisions · toutes saisons</span></div>`;
    board=null;el.innerHTML=head+boardHtml();await loadBoard();if(!el.hidden)el.innerHTML=head+boardHtml();
  }
  // 10.4.203 : le classement complet s'ouvre dans S'entraîner (retiré de Championnat › Classement).
  let boardOpen=false;
  // Badge « NOUVEAU » jusqu'au 31/01/2027 (même règle que les pronos) : onglet S'entraîner et classement « Entraînement ».
  function markNew(){
    const on=today()<="2027-01-31",nav=document.querySelector('nav#nav button[data-view="ecole"]'),rk=document.getElementById("rankingEcoleModeBtn");
    nav?.classList.toggle("bpt-nav-new",on);
    if(rk){const b=rk.querySelector(".bpt-new-badge");if(on&&!b)rk.insertAdjacentHTML("beforeend",' <span class="bpt-new-badge">NOUVEAU</span>');if(!on&&b)b.remove();}
  }
  function open(){mount();if(typeof window.showView==="function")window.showView("ecole");}
  // 10.4.204 — « 🎯 Détail des défis » depuis le Classement BPT : S'entraîner, sur les défis de la semaine.
  function openDefis(){const nav=document.querySelector('nav#nav button[data-view="ecole"]');if(nav)nav.click();else open();
    let n=0;const t=setInterval(()=>{const w=root?.querySelector(".bpt-ec-week");if(w&&weekBoard!==null){clearInterval(t);w.scrollIntoView({block:"start",behavior:"smooth"});}else if(++n>40)clearInterval(t);},150);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{mount();markNew();});else{mount();markNew();}
  window.bptEcole={open,openDefis,renderBoard,_test:{ev7,equityVs,ensureRanking,topRange,genPush,genCall,genDraw,genOpen,genVsOpen,verdict,outsOf,make,quizOf,weekText,genRiverBluff,genSemiBluff,genCbet,get level(){return level;},genMulti,equityMulti,defiSituation,get ranking(){return ranking;}}};
})();
