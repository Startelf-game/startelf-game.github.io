/* Award editions are frozen at nomination time and settle independently of the ceremony UI. */
"use strict";
globalThis.StartelfCareerAwards = function StartelfCareerAwards(E,C,D) {
  const year=day=>new Date(day*86400000).getUTCFullYear();
  const european=new Set(["Österreich","Deutschland","England","Spanien","Italien","Frankreich","Portugal","Niederlande","Belgien"]);
  const position=(s,m)=>{
    const F=globalThis.StartelfFootball;
    return F?.roles[m.actualRole||F.playable[s.position]]?.[0]||["ST","MF","MF"][s.position]||"MF";
  };
  function goalQuality(m){
    return m.goals?Math.min(100,m.bestGoal||Math.round(43+Math.min(24,(m.rating-5)*7)+Math.min(12,m.goals*4)+(m.finalStage?6:0))):0;
  }
  function record(s,m,rating,youth){
    const l=s.life,f=m.fixture,c=E.leagueFor(s.world,m.club);
    const group=f.type==="nation"?"nation":youth?"youth":f.key&&E.specs[f.key]?"league":"cup";
    if(youth)return;
    const date=year(f.day),competition=group==="league"?c?.key||f.key:f.key;
    const edition=group==="league"?c?.year??date:f.year??date;
    const key=[group,m.club,competition,edition,date].join("|");
    const row=l.performances[key]??={id:"player",name:s.name,club:m.club,key:competition,edition,year:date,group,
      g:0,a:0,mp:0,minutes:0,perf:0,best:0,rating,pos:position(s,m),age:date-year(s.meta.birth),last:f.day};
    row.g+=m.goals||0;row.a+=m.assists||0;row.mp++;row.perf+=Math.round((m.rating||6)*10);
    row.minutes=(row.minutes||0)+(m.minutes??90);
    row.best=Math.max(row.best,goalQuality(m));row.rating=Math.max(row.rating,rating);row.last=f.day;
  }
  const qualifier=(x,scope)=>{
    const spec=E.specs[x.key], top=spec?.tier===1;
    if(scope==="young-europe")return x.age<=21&&top&&european.has(spec.country);
    if(scope==="europe")return top&&european.has(spec.country);
    if(scope==="young-league")return x.age<=21;
    return true;
  };
  function score(x,id,winners){
    if(id==="goal")return x.best+x.rating*.001;
    if(id==="shoe"){const base=E.specs[x.key]?.base||45;return x.g*(base>=74?2:base>=60?1.5:1)+x.a*.005;}
    if(id==="scorer")return x.g+x.a*.001;
    if(id==="assists")return x.a+x.g*.001;
    const strength=E.specs[x.key]?.base||64, weight=.57+strength/152;
    const team=winners.has(x.club)?10:0;
    return ((x.perf/Math.max(1,x.mp)-54)*Math.min(4.3,x.mp/5)+x.g*2.35+x.a*1.65+Math.min(34,x.mp)*.55)*weight+team+x.rating*.12;
  }
  function select(rows,spec,winners){
    const sorted=rows.filter(x=>x.mp>0&&qualifier(x,spec.scope)&&(spec.id!=="goal"||x.best>0)&&
      (spec.id!=="shoe"&&spec.id!=="scorer"||x.g>0)&&(spec.id!=="assists"||x.a>0)).map(x=>({...x,score:Math.round(score(x,spec.id,winners)*100)/100}))
      .sort((a,b)=>b.score-a.score||b.mp-a.mp||a.id.localeCompare(b.id));
    if(!spec.team)return {nominations:sorted.slice(0,7),winners:sorted.slice(0,1)};
    const quotas={TW:1,ABW:4,MF:3,ST:3};
    const team=Object.entries(quotas).flatMap(([pos,n])=>sorted.filter(x=>x.pos===pos).slice(0,n));
    return {nominations:[...team,...sorted.filter(x=>!team.includes(x)).slice(0,7)],winners:team};
  }
  function snapshot(s,spec,id,title,when,rows,winners=new Set()){
    if(s.life.awards[id])return s.life.awards[id];
    const {nominations,winners:best}=select(rows,spec,winners);
    if(!nominations.length)return null;
    const edition={id,award:spec.id,name:spec.name,context:title,day:when,nominations,winners:best.map(x=>x.id),settled:false,seen:false};
    s.life.awards[id]=edition;
    return edition;
  }
  function settle(s,edition,emit,interview){
    if(edition.settled||edition.day>s.world.day)return;
    edition.settled=true;
    const l=s.life,rank=edition.nominations.findIndex(x=>x.id==="player")+1;
    if(edition.winners.includes("player")){
      l.personalAwards.push({id:edition.id,award:edition.award,name:edition.name,context:edition.context,day:edition.day,rank});
      l.fame=Math.min(100,l.fame+4);l.reputation=Math.min(100,l.reputation+5);
      emit("news",edition.name,s.name+" gewinnt die Auszeichnung · "+edition.context+".",edition.day,"personal-award-"+edition.id,"STARTELF Sport");
      interview("prize",edition.name,"award-"+edition.id);
    }else if(rank>0){
      const winner=edition.nominations.find(x=>x.id===edition.winners[0]);
      emit("news",edition.name,s.name+" war nominiert. "+(winner?.name||"Die Auswahl")+" führt das Ergebnis an.",edition.day,"personal-award-"+edition.id,"STARTELF Sport");
    }
  }
  function merge(rows){
    const grouped=new Map();
    for(const x of rows){
      const a=grouped.get(x.id);
      if(!a){grouped.set(x.id,{...x});continue;}
      a.g+=x.g;a.a+=x.a;a.mp+=x.mp;a.perf+=x.perf;a.best=Math.max(a.best,x.best);a.rating=Math.max(a.rating,x.rating);
      a.minutes=(a.minutes||0)+(x.minutes||0);
      if((x.last||0)>(a.last||0)){a.club=x.club;a.last=x.last;a.key=x.key;}
    }
    return [...grouped.values()];
  }
  function advance(s,emit,interview){
    const l=s.life,d=s.world.day,calendarYear=year(d),stats=Object.values(l.performances),seasons=E.people.people(s.world).seasons;
    const closing=seasons.filter(x=>d-x.day<385&&x.day<=d);
    for(const x of closing){
      const references=s.seasonBook?.leagueRefs?.[x.key+":"+x.year];
      const local=stats.filter(r=>r.group==="league"&&r.key===x.key&&r.edition===x.year);
      const playedFor=new Set(local.map(r=>r.club));
      if(!playedFor.size&&!references?.clubs?.length&&E.leagueFor(s.world,s.club)?.key!==x.key)continue;
      const all=[...x.nominees.map(p=>({...p,key:x.key})),...merge(local)];
      for(const spec of D.awards.filter(a=>["league","young-league","club"].includes(a.scope))){
        const offset=spec.id==="club-player"?13:spec.id==="young-player"?17:spec.id==="team-season"?11:7;
        if(d<x.day+offset-12)continue;
        if(spec.scope==="club"){
          for(const club of new Set([...playedFor,...(references?.clubs||[])])){
            const pool=all.filter(p=>p.club===club);
            snapshot(s,spec,spec.id+":"+x.key+":"+x.year+":"+club,E.teams[club]?.name+" · "+x.year,x.day+offset,pool,new Set([x.winner]));
          }
        }else snapshot(s,spec,spec.id+":"+x.key+":"+x.year,E.specs[x.key].name+" · "+x.year,x.day+offset,all,new Set([x.winner]));
      }
    }
    for(const spec of D.awards.filter(a=>["world","europe","young-europe","goal"].includes(a.scope))){
      const when=E.date(calendarYear,...spec.ceremony);
      if(d<when-16||l.awards[spec.id+":"+calendarYear])continue;
      const latest=new Map();
      for(const x of closing)if(x.day<=when&&(!latest.has(x.key)||latest.get(x.key).day<x.day))latest.set(x.key,x);
      const notes=[...latest.values()],winners=new Set(notes.map(x=>x.winner));
      const key=spec.id+":"+calendarYear;
      const leagueCandidates=merge(notes.flatMap(x=>x.nominees.map(p=>({...p,key:x.key,last:x.day}))));
      const clubCandidates=spec.id!=="shoe"&&E.people.leaders?.(s.world,calendarYear-1,70);
      // Club totals already include league matches, so replace matching league candidates.
      const simulatedById=new Map(leagueCandidates.map(p=>[p.id,p]));
      if(clubCandidates)for(const p of [...clubCandidates.goals,...clubCandidates.assists,...clubCandidates.performance])simulatedById.set(p.id,p);
      const simulated=[...simulatedById.values()];
      const candidateStats=stats.filter(x=>x.last<=when&&x.last>=when-370);
      const eligible=spec.id==="shoe"?candidateStats.filter(x=>x.group==="league"&&latest.get(x.key)?.year===x.edition):candidateStats;
      snapshot(s,spec,key,String(calendarYear),when,[...simulated,...merge(eligible)],winners);
    }
    const tournament=D.awards.find(a=>a.scope==="tournament");
    for(const x of s.comp?.history||[]){
      if(d-x.day>90)break;
      if(!x.best?.length||!x.winner||(!s.compParticipation?.[x.id]&&!/^(ucl|lib|wc|euro|copa|clubwc)(:|$)/.test(x.id)))continue;
      snapshot(s,tournament,"best:"+x.id,x.name+" · "+x.year,x.day+1,x.best,new Set([Number(x.winner.slice(2))]));
    }
    for(const edition of Object.values(l.awards))settle(s,edition,emit,interview);
    // Keep every personal honor and a rolling set of past nominations and results.
    for(const e of Object.values(l.awards))if(e.day<d-365*5&&!e.winners.includes("player"))delete l.awards[e.id];
    for(const [key,row] of Object.entries(l.performances))if(row.year<calendarYear-3)delete l.performances[key];
  }
  return {record,advance,goalQuality};
};
