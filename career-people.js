/* Persistent players and managers for the existing match and calendar engines. */
"use strict";
globalThis.StartelfPeople = function StartelfPeople({teams,specs,hash,rng,legacySquad}) {
  const P=Object.freeze({origin:0,club:1,birth:2,slot:3,rating:4,potential:5,end:6,injury:7,games:8,g:9,a:10,titles:11,season:12,sgames:13,sg:14,sa:15,sperf:16,goal:17});
  const positions=["TW","ABW","MF","ST"];
  const first=["Adrián","Luca","Ben","Leon","Gabriel","Mattia","Jonas","João","Thiago","Amin","Nico","Daniel","Rafael","Jules","Tomi","Milan","Marcos","Tomás","Elio","David","Linus","Emil","Kian","Victor"];
  const last={
    Österreich:["Gruber","Moser","Steiner","Leitner","Kern","Wolf"], Deutschland:["Weber","Krüger","Berger","Fischer","Hoffmann","Brandt"],
    England:["Brown","Evans","Green","Davies","Walker","King"], Spanien:["Sanz","Santos","Reyes","García","Ruiz","Moreno"],
    Italien:["Rossi","Galli","Conti","Riva","Greco","Costa"], Frankreich:["Martin","Leroy","Dubois","Laurent","Petit","Girard"],
    Brasilien:["Silva","Souza","Lima","Pereira","Ramos","Mendes"], Argentinien:["Pérez","Romero","Gómez","Correa","Rojas","Quiroga"],
    Portugal:["Costa","Ferreira","Silva","Vieira","Coelho","Sousa"], Niederlande:["de Vries","Dijk","Jansen","Smit","de Boer","Visser"],
    Belgien:["Peeters","Maes","Verlinden","Janssens","Desmet","Claes"],
  };
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const yearAt=day=>new Date(day*86400000).getUTCFullYear();
  const seasonAt=day=>new Date(day*86400000).getUTCMonth()>=6?yearAt(day):yearAt(day)-1;
  const roundDay=year=>Math.floor(Date.UTC(year,6,1)/86400000);
  const position=(p)=>positions[p[P.slot]<2?0:p[P.slot]<7?1:p[P.slot]<13?2:3];
  const rosterSize=18;
  const coachTypes=[
    ["Jugendförderer","4-3-3",63,88,58,50,62,"Technik und Nachwuchs"],
    ["Strenger Disziplintrainer","4-4-2",48,47,91,67,65,"Wiederholungen und Ordnung"],
    ["Offensivtrainer","4-2-3-1",86,70,53,60,67,"Pressing und Abschluss"],
    ["Defensivtrainer","5-3-2",26,43,69,76,71,"Kompakter Block"],
    ["Erfahrungsorientierter Trainer","4-4-2",48,31,72,89,77,"Regeneration und Standards"],
    ["Leistungsorientierter Trainer","4-3-3",72,54,76,71,79,"Belastungssteuerung"],
    ["Taktikexperte","3-4-3",65,62,70,82,83,"Positionsspiel"],
    ["Motivator","4-2-3-1",58,74,55,53,61,"Zusammenspiel und Vertrauen"],
  ];
  const cache=new WeakMap();
  function people(w){
    if(w.people?.v!==1)w.people={v:1,p:{},r:{},coaches:{},managers:{},next:0,news:[],seasons:[],transfers:[],retired:{},countryQueue:{}};
    if(!cache.has(w.people))cache.set(w.people,{names:new Map(),countries:new Map()});
    return w.people;
  }
  function nameFrom(nation,id){
    const choices=last[nation]||last.Österreich, rnd=rng(hash("identity:"+id));
    return first[Math.floor(rnd()*first.length)]+" "+choices[Math.floor(rnd()*choices.length)];
  }
  function pidName(w,id,p){
    const world=people(w), names=cache.get(world).names;
    if(!names.has(id))names.set(id,nameFrom(teams[p[P.origin]]?.country,id));
    return names.get(id);
  }
  function newPlayer(w,club,slot,day,firstYear=false){
    const d=people(w),id=(++d.next).toString(36),r=rng(hash("academy:"+club+":"+slot+":"+id));
    const age=firstYear?17+Math.floor(r()*17):16+Math.floor(r()*4);
    const base=w.ratings[club]||teams[club]?.baseRating||35;
    const quality=clamp(Math.round(base+(r()-.53)*20-(firstYear?0:12)),13,96);
    const potential=clamp(Math.round(Math.max(quality,quality+(31-age)*1.25+r()*12)),quality,99);
    d.p[id]=[club,club,yearAt(day)-age,slot,quality,potential,day+365*(1+Math.floor(r()*4)),0,0,0,0,0,0,0,0,0,0,0];
    const country=teams[club]?.country, countries=cache.get(d).countries;
    if(countries.has(country))countries.get(country).push(id);
    return id;
  }
  function ids(w,club,day=w.day){
    const d=people(w);
    if(!d.r[club])d.r[club]=Array.from({length:rosterSize},(_,slot)=>newPlayer(w,club,slot,day,true));
    return d.r[club];
  }
  function person(w,id,day=w.day){
    const d=people(w),key=String(id),p=d.p[key];
    if(!p)return d.retired[key]||null;
    const club=p[P.club],birth=p[P.birth], age=yearAt(day)-birth;
    return {
      id:key,name:pidName(w,key,p),club,birth,age,position:position(p),rating:p[P.rating],potential:p[P.potential],
      origin:teams[p[P.origin]]?.country,contractEnd:p[P.end],injuryUntil:p[P.injury],
      games:p[P.games],goals:p[P.g],assists:p[P.a],titles:p[P.titles],season:p[P.season],
      seasonGames:p[P.sgames],seasonGoals:p[P.sg],seasonAssists:p[P.sa],seasonPerformance:p[P.sperf],bestGoal:p[P.goal],
      market:Math.round(Math.pow(p[P.rating]/100,5)*42100000*(age<22?1.18:age>33?.39:1)),
    };
  }
  function squad(w,club){return teams[club]?ids(w,club).map(id=>person(w,id)):legacySquad(w,club);}
  function nationalIds(w,country,day,ageLimit=0){
    const d=people(w), countries=cache.get(d).countries;
    if(!countries.has(country)){
      const clubs=teams.filter(t=>!t.legacy&&t.country===country);
      for(const club of clubs)ids(w,club.id,day);
      countries.set(country,clubs.flatMap(c=>d.r[c.id]));
    }
    const available=countries.get(country).filter(id=>{
      const p=d.p[id];return p&&p[P.club]>=0&&p[P.injury]<=day&&(!ageLimit||yearAt(day)-p[P.birth]<=ageLimit);
    });
    const quotas=[2,5,6,5];
    if(!available.length)return [];
    return positions.flatMap((pos,i)=>available.filter(id=>position(d.p[id])===pos).sort((a,b)=>d.p[b][P.rating]-d.p[a][P.rating]).slice(0,quotas[i]));
  }
  function createCoach(w,club,day,seed){
    const d=people(w),r=rng(hash("manager:"+club+":"+seed)),profile=coachTypes[Math.floor(r()*coachTypes.length)];
    const id="c"+club+"-"+seed;
    const [style,formation,attack,youth,discipline,experience,reputation,training]=profile;
    const manager={id,name:nameFrom(teams[club]?.country,id),club,style,formation,attack,youth,discipline,experience,reputation,training,since:day,career:[[club,day]]};
    d.managers[id]=manager;
    d.coaches[club]=id;
    return manager;
  }
  function coach(w,club,day=w.day){
    const d=people(w);
    return d.managers[d.coaches[club]]||createCoach(w,club,day,0);
  }
  function notice(d,day,kind,title,message,club){
    d.news.unshift({id:kind+":"+day+":"+club+":"+hash(title+message),day,kind,title,message,club});
    if(d.news.length>90)d.news.length=90;
  }
  function changeCoach(w,club,day,rank,expected){
    const d=people(w),old=coach(w,club,day), r=rng(hash("coach-change:"+club+":"+day));
    if(rank+3<expected || (rank<=expected+3&&r()>.09))return;
    if(day-old.since<120)return;
    d.managers[old.id]={...old,club:null,departed:day};
    const options=Object.values(d.managers).filter(m=>m.club===null&&m.id!==old.id&&m.departed<=day&&Math.abs(m.reputation-(w.ratings[club]||50))<=29);
    const recruit=options[Math.floor(r()*options.length)];
    if(recruit){
      recruit.club=club;recruit.since=day;recruit.career.push([club,day]);d.coaches[club]=recruit.id;
    }else createCoach(w,club,day,day);
    const incoming=coach(w,club,day);
    notice(d,day,"coach","Trainerwechsel bei "+teams[club].name,old.name+" verlässt den Verein. "+incoming.name+" übernimmt mit "+incoming.formation+" und dem Schwerpunkt "+incoming.training+".",club);
  }
  function teamStrength(w,club,day){
    const d=people(w),players=ids(w,club,day).map(id=>d.p[id]).filter(p=>p&&p[P.injury]<=day).sort((a,b)=>b[P.rating]-a[P.rating]).slice(0,11);
    const base=w.ratings[club]||teams[club]?.baseRating||40;
    const quality=players.reduce((n,p)=>n+p[P.rating],0)/Math.max(1,players.length);
    return clamp(base*.75+quality*.25-Math.max(0,11-players.length)*.8,8,99);
  }
  function lineup(w,selected,day,r,club){
    const d=people(w),all=selected.map(id=>({id,p:d.p[id],chance:r()})).filter(x=>x.p&&x.p[P.injury]<=day);
    const order=(a,b)=>b.p[P.rating]-a.p[P.rating]+(b.chance-a.chance)*23;
    const formation=club===undefined?null:coach(w,club,day).formation.split("-");
    const quotas=formation?[1,+formation[0],formation.slice(1,-1).reduce((n,x)=>n+Number(x),0),Number(formation.at(-1))]:[1,4,4,2];
    const strong=positions.flatMap((pos,i)=>all.filter(x=>position(x.p)===pos).sort(order).slice(0,quotas[i]));
    const reserve=all.filter(x=>!strong.includes(x)).sort(order);
    return strong.concat(reserve).slice(0,11+Math.floor(r()*4));
  }
  function pick(rows,r,forGoal){
    const weights=rows.map(({p})=>((forGoal?[.03,.22,1.3,3.8]:[.02,.52,2.1,1.1])[positions.indexOf(position(p))])*(p[P.rating]+30));
    let take=r()*weights.reduce((a,b)=>a+b,0);
    for(let i=0;i<rows.length;i++){take-=weights[i];if(take<=0)return rows[i];}
    return rows.at(-1);
  }
  function record(w,selected,score,assistCount,day,seed,leagueScorers=null,localSeason=null){
    if(!selected.length)return [];
    const rnd=rng(seed),fixtureSeason=seasonAt(day),squad=lineup(w,selected,day,rnd,leagueScorers?people(w).p[selected[0]][P.club]:undefined);
    if(!squad.length)return [];
    const marks=new Map(squad.map(x=>[x.id,[0,0,0]]));
    for(let i=0;i<Math.max(0,score);i++){
      const player=pick(squad,rnd,true),mark=marks.get(player.id);
      mark[0]++;mark[2]=Math.max(mark[2],Math.round(34+rnd()*50+player.p[P.rating]/5));
    }
    for(let i=0;i<Math.max(0,assistCount);i++)marks.get(pick(squad,rnd,false).id)[1]++;
    return squad.map(({id,p})=>{
      const [goals,assists,quality]=marks.get(id),perf=Math.round(clamp(57+rnd()*13+goals*13+assists*8+(p[P.rating]-50)*.12,45,100));
      p[P.games]++;p[P.g]+=goals;p[P.a]+=assists;
      if(p[P.season]!==fixtureSeason){
        p[P.season]=fixtureSeason;p[P.sgames]=0;p[P.sg]=0;p[P.sa]=0;p[P.sperf]=0;p[P.goal]=0;
      }
      p[P.sgames]++;p[P.sg]+=goals;p[P.sa]+=assists;p[P.sperf]+=perf;p[P.goal]=Math.max(p[P.goal],quality);
      if(rnd()<.004+(yearAt(day)-p[P.birth]>32?.003:0))p[P.injury]=day+4+Math.floor(rnd()*25);
      if(leagueScorers){
        const row=leagueScorers[id]??={id,club:p[P.club],name:pidName(w,id,p),g:0,a:0,mp:0,perf:0,best:0,birth:p[P.birth],pos:position(p)};
        row.g+=goals;row.a+=assists;row.mp++;row.perf+=perf;row.best=Math.max(row.best,quality);row.rating=p[P.rating];
        if(row.season===undefined)row.season=localSeason;
      }
      return {id,g:goals,a:assists,perf,best:quality};
    });
  }
  function snapshot(w,row,day){
    const p=person(w,row.id,day);
    return {id:row.id,name:row.name,club:row.club,g:row.g||0,a:row.a||0,mp:row.mp||0,perf:row.perf||0,best:row.best||0,
      age:row.birth?yearAt(day)-row.birth:(p?.age||25),pos:row.pos||p?.position||"MF",rating:p?.rating??row.rating??40};
  }
  function closeSeason(w,league,rows,day){
    const d=people(w),rank=new Map(rows.map((x,i)=>[x.id,i+1]));
    const stats=Object.values(league.scorers).filter(x=>x.id!=="player"&&x.mp>0).map(x=>snapshot(w,x,day));
    const scoring=x=>(x.perf/Math.max(1,x.mp)-58)*Math.min(4,x.mp/6)+x.g*3+x.a*2;
    const pool=new Map();
    const groups=[
      stats.slice().sort((a,b)=>scoring(b)-scoring(a)).slice(0,16),
      stats.slice().sort((a,b)=>b.g-a.g).slice(0,5),
      stats.slice().sort((a,b)=>b.a-a.a).slice(0,5),
      stats.slice().sort((a,b)=>b.best-a.best).slice(0,5),
      stats.filter(x=>x.age<=21).sort((a,b)=>scoring(b)-scoring(a)).slice(0,8),
      ...positions.map(pos=>stats.filter(x=>x.pos===pos).sort((a,b)=>scoring(b)-scoring(a)).slice(0,6)),
      ...league.members.map(club=>stats.filter(x=>x.club===club).sort((a,b)=>scoring(b)-scoring(a)).slice(0,3)),
    ];
    groups.flat().forEach(x=>pool.set(x.id,x));
    d.seasons.unshift({key:league.key,year:league.year,day,winner:rows[0]?.id,nominees:[...pool.values()]});
    if(d.seasons.length>52)d.seasons.length=52;
    const expectation=rows.slice().sort((a,b)=>w.ratings[b.id]-w.ratings[a.id]);
    const expected=new Map(expectation.map((r,i)=>[r.id,i+1]));
    for(const club of league.members){
      const teamIds=ids(w,club,day),rnd=rng(hash("youth-window:"+club+":"+day)),manager=coach(w,club,day);
      changeCoach(w,club,day,rank.get(club),expected.get(club));
      for(let i=0;i<teamIds.length;i++){
        const id=teamIds[i],p=d.p[id],age=yearAt(day)-p[P.birth];
        if(rank.get(club)===1)p[P.titles]++;
        const enough=(league.scorers[id]?.mp||0)>10;
        if(age>=38||age>=34&&rnd()<(enough?.09:.26)){
          d.retired[id]={...person(w,id,day),retired:true};
          delete d.p[id];teamIds[i]=newPlayer(w,club,i,day);
          continue;
        }
        const gain=age<22 ? 1+(enough?1:0)+(manager.youth>70&&rnd()<.41?1:0) :
          age<29 ? (enough&&rnd()<.55?1:0) : age>=33 ? -1-(rnd()<.45?1:0) : 0;
        p[P.rating]=clamp(p[P.rating]+gain,14,p[P.potential]);
        if(p[P.end]<=day&&enough&&rnd()<.73)p[P.end]=day+365*(2+Math.floor(rnd()*3));
      }
      if(rnd()<.88)transferWindow(w,club,day,rnd);
    }
    const retired=Object.keys(d.retired);
    if(retired.length>350)for(const id of retired.slice(0,retired.length-350))delete d.retired[id];
    // Coaches who have left football for more than eight seasons no longer enter new negotiations.
    const cutoff=day-365*8;
    for(const m of Object.values(d.managers))if(m.club===null&&m.departed<cutoff)delete d.managers[m.id];
  }
  function transferWindow(w,club,day,r){
    const d=people(w),from=ids(w,club,day);
    const candidates=from.map((id,i)=>({id,i,p:d.p[id]})).filter(x=>yearAt(day)-x.p[P.birth]>=18&&x.p[P.injury]<=day);
    const move=candidates[Math.floor(r()*candidates.length)];
    if(!move)return;
    const market=teams.filter(t=>!t.legacy&&t.id!==club&&Math.abs((w.ratings[t.id]||40)-move.p[P.rating])<11&&d.r[t.id]);
    const target=market[Math.floor(r()*market.length)];if(!target)return;
    const to=ids(w,target.id,day),spot=to.map((id,i)=>({id,i,p:d.p[id]})).filter(x=>position(x.p)===position(move.p)&&yearAt(day)-x.p[P.birth]>=18&&x.p[P.injury]<=day).sort((a,b)=>a.p[P.rating]-b.p[P.rating])[0];
    if(!spot||move.p[P.rating]>spot.p[P.rating]+14||w.ratings[club]>(w.ratings[target.id]||40)+20)return;
    from[move.i]=spot.id;to[spot.i]=move.id;
    for(const [a,oldClub,newClub] of [[move,club,target.id],[spot,target.id,club]]){
      const value=person(w,a.id,day);
      a.p[P.club]=newClub;a.p[P.end]=day+365*(2+Math.floor(r()*3));
      const entry={id:a.id,name:value.name,from:oldClub,to:newClub,day,fee:Math.round(value.market*.54)};
      d.transfers.unshift(entry);
      if(w.ratings[newClub]>72&&a.p[P.rating]>70&&r()<.32)notice(d,day,"transfer",value.name+" wechselt",teams[oldClub].name+" und "+teams[newClub].name+" haben sich auf einen Transfer geeinigt.",newClub);
    }
    if(d.transfers.length>900)d.transfers.length=900;
  }
  function clubTrophy(w,club){if(teams[club])for(const id of ids(w,club))people(w).p[id][P.titles]++;}
  return {people,ids,person,squad,nationalIds,coach,record,closeSeason,teamStrength,clubTrophy};
};
