(function(){
  "use strict";
  function buildOdds(selected,history){
    const names=[...new Set((selected||[]).map(x=>String(x||'').trim()).filter(Boolean))];
    // 10.4.190 — une partie = saison + n° (le n° repart à 1 chaque saison : avant, deux saisons se mélangeaient)
    const games=new Map();(Array.isArray(history)?history:[]).forEach(r=>{const g=r?.game?String(r.season||'')+'|'+r.game:'';if(g)(games.get(g)||games.set(g,[]).get(g)).push(r);});
    const stats=new Map(names.map(name=>[name,{games:0,wins:0,firstOut:0}]));
    for(const group of games.values()){
      const last=Math.max(...group.map(r=>Number(r.place)||0));if(!last)continue;
      group.forEach(r=>{const s=stats.get(r.player);if(!s)return;s.games++;if(Number(r.place)===1)s.wins++;if(Number(r.place)===last)s.firstOut++;});
    }
    const make=(field,prior)=>{const raw=names.map(name=>{const s=stats.get(name),g=s.games;return {name,score:(s[field]+prior)/(g+prior*names.length)}}),total=raw.reduce((a,x)=>a+x.score,0)||1;return Object.fromEntries(raw.map(x=>[x.name,Math.max(1.05,Math.min(20,Math.round(total/x.score*10)/10))]));};
    return {winner:make('wins',.5),firstEliminated:make('firstOut',.5)};
  }
  // 10.4.190 — Pronos : un prono réussi rapporte autant de points que la cote du joueur choisi,
  // cote figée au moment du vote (bet.winnerOdds / bet.firstEliminatedOdds), sinon cote de la partie.
  // Sans cote connue (pronos d'avant la 10.4.190) : barème fixe 3 / 2.
  const FIXED={winner:3,firstEliminated:2};
  function oddOf(bet,type,odds){const pick=String(bet?.[type]||'');const v=Number(bet?.[type+'Odds'])||Number(odds?.[type]?.[pick])||0;return v>0?Math.round(v*10)/10:0;}
  function pronoPoints(bet,type,odds){return oddOf(bet,type,odds)||FIXED[type]||0;}
  const fmtOdd=v=>Number(v).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const fmtPts=v=>(Math.round(Number(v)*10)/10).toLocaleString('fr-FR',{maximumFractionDigits:1});
  window.BPTBetting={buildOdds,oddOf,pronoPoints,fmtOdd,fmtPts,stakeCents:50};
})();
