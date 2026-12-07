/* Persistent players and managers for the existing match and calendar engines. */
"use strict";
globalThis.StartelfPeople = function StartelfPeople({teams,specs,hash,rng,legacySquad}) {
  const P=Object.freeze({origin:0,club:1,birth:2,slot:3,rating:4,potential:5,end:6,injury:7,games:8,g:9,a:10,titles:11,season:12,sgames:13,sg:14,sa:15,sperf:16,goal:17,info:18});
  const F=globalThis.StartelfFootball,R=globalThis.StartelfPerformance;
  const yearStats=["mp","minutes","g","a","perf","xg","xa","shots","key","blocks","saves","penSaves","cs","hat","passes","completed","duels","wins","yellow","red"];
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
  const role=p=>F.slotRoles[p[P.slot]]||"CM";
  const position=p=>F.roles[role(p)][0];
  const find=(d,id)=>d.p[id]||d.external?.[id];
  const personInfo=p=>p[P.info]??={f:50,r:[],t:[],c:{},y:{},clubTotals:{},b:{},s:0,d:0,clubYear:[],year:0};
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
    if(!cache.has(w.people))cache.set(w.people,{names:new Map(),countries:new Map(),attributes:new Map()});
    return w.people;
  }
  function nameFrom(nation,id){
    const choices=last[nation]||last.Österreich, rnd=rng(hash("identity:"+id));
    return first[Math.floor(rnd()*first.length)]+" "+choices[Math.floor(rnd()*choices.length)];
  }
  function pidName(w,id,p){
    const world=people(w), names=cache.get(world).names;
    if(!names.has(id))names.set(id,nameFrom(teams[p[P.origin]]?.country||p[P.origin],id));
    return names.get(id);
  }
  function newPlayer(w,club,slot,day,firstYear=false){
    const d=people(w),id=(++d.next).toString(36),r=rng(hash("academy:"+club+":"+slot+":"+id+":"+(w.simSeed||0)));
    const age=firstYear?17+Math.floor(r()*17):16+Math.floor(r()*4);
    const base=w.ratings[club]||teams[club]?.baseRating||35;
    const quality=clamp(Math.round(base+(r()-.53)*20-(firstYear?0:12)),13,96);
    const ceiling=base<66&&r()<.015?82+r()*16:quality+(31-age)*.98+r()*12;
    const potential=clamp(Math.round(Math.max(quality,ceiling)),quality,99);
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
    const d=people(w),key=String(id),p=find(d,key);
    if(!p)return d.retired[key]||null;
    const club=p[P.club],birth=p[P.birth], age=yearAt(day)-birth;
    const detail=p[P.info], form=detail?.f??50;
    const projected=playerAttributes(w,key,p,day);
    return {
      role:role(p),form,formName:detail?.matchForm===undefined?F.formNames[F.formIndex(form)]:R.labels[detail.matchForm],
      attributes:projected.value,baseRating:p[P.rating],peakRating:detail?.peakRating??projected.rating,
      recent:detail?.r||[],totals:detail?.t||[],competitions:detail?.c||{},careerYears:detail?.y||{},
      streak:detail?.s??0,drought:detail?.d??0,records:detail?.b||{},careerBest:detail?.best||null,
      marketHistory:detail?.market||[],contractWage:detail?.wage??0,fame:detail?.fame??0,
      internationalGoals:detail?.intl??0,
      id:key,name:pidName(w,key,p),club,birth,age,position:position(p),rating:projected.rating,potential:p[P.potential],
      origin:teams[p[P.origin]]?.country||p[P.origin],contractEnd:p[P.end],injuryUntil:p[P.injury],
      games:p[P.games],goals:p[P.g],assists:p[P.a],titles:p[P.titles],season:p[P.season],
      seasonGames:p[P.sgames],seasonGoals:p[P.sg],seasonAssists:p[P.sa],seasonPerformance:p[P.sperf],bestGoal:p[P.goal],
      market:marketValue(p,age),
    };
  }
  function squad(w,club){return teams[club]?ids(w,club).map(id=>person(w,id)):legacySquad(w,club);}
  function nationalIds(w,country,day,ageLimit=0){
    const d=people(w), countries=cache.get(d).countries;
    if(!countries.has(country)){
      const clubs=teams.filter(t=>!t.legacy&&t.country===country);
      for(const club of clubs)ids(w,club.id,day);
      countries.set(country,Object.keys(d.p).filter(id=>teams[d.p[id][P.origin]]?.country===country));
    }
    const available=countries.get(country).filter(id=>{
      const p=d.p[id];return p&&p[P.club]>=0&&p[P.injury]<=day&&(!ageLimit||yearAt(day)-p[P.birth]<=ageLimit);
    });
    const quotas=[2,5,6,5];
    if(!available.length)return [];
    return positions.flatMap((pos,i)=>available.filter(id=>position(d.p[id])===pos).sort((a,b)=>selectionValue(d.p[b])-selectionValue(d.p[a])).slice(0,quotas[i]));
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
    if(w.coachedClub===club)return;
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
  const ability=p=>p[P.info]?.level??p[P.rating];
  function teamStrength(w,club,day){
    const d=people(w),players=ids(w,club,day).map(id=>d.p[id]).filter(p=>p&&p[P.injury]<=day).sort((a,b)=>ability(b)-ability(a)).slice(0,11);
    const base=w.ratings[club]||teams[club]?.baseRating||40;
    const quality=players.reduce((n,p)=>n+ability(p),0)/Math.max(1,players.length);
    return clamp(base*.75+quality*.25-Math.max(0,11-players.length)*.8,8,99);
  }
  function selectionValue(p){
    return ability(p)+(p[P.info]?.marketBias||0)*.20+((p[P.info]?.f??50)-50)*.11;
  }
  function marketValue(p,age){
    const info=p[P.info],bias=info?.marketBias||0;
    const level=info?.marketLevel??p[P.rating],career=Math.min(.14,Math.log1p(p[P.games])*.021);
    return Math.round(Math.pow(level/100,5)*42100000*(age<22?1.18:age>33?.39:1)*(1+bias*.014+career));
  }
  function playerAttributes(w,id,p,day,fitness=100){
    const map=cache.get(people(w)).attributes,old=map.get(id),position=role(p),d=p[P.info],level=Math.round(ability(p));
    const injury=p[P.injury]>day?{severity:d?.injurySeverity??1}:null;
    const comeback=injury?null:d?.returnImpact??0;
    const strain=Math.round(Math.max(0,61-fitness)/3)*3;
    const status=[level,injury?.severity??-1,Math.round(comeback),strain,d?.trainingVersion||0].join(":");
    if(old?.baseRating===p[P.rating]&&old.status===status)return old;
    const base=old?.baseRating===p[P.rating]?old.base:R.baseCrew(F.traits(p[P.rating],position,rng(hash("attributes:"+id))),p[P.rating]);
    const trained=d?.trainingAdd?Object.fromEntries(Object.entries(base).map(([key,v])=>[key,clamp(v+(d.trainingAdd[key]||0),1,99)])):base;
    const value=R.effective(trained,position,level,{injury,comeback:{impact:Math.round(comeback)},energy:61-strain});
    const projected={baseRating:p[P.rating],base,status,value,rating:R.overall(value,position)};
    map.set(id,projected);return projected;
  }
  function externalRoster(w,key,country,rating,day,ageLimit){
    const d=people(w),season=seasonAt(day),generation=Math.floor((season+(hash(key)%4))/(ageLimit?2:12));
    const pool=[];
    for(let i=0;i<rosterSize;i++){
      const id="x:"+key+":"+generation+":"+i,random=rng(hash(id)),age=ageLimit?ageLimit-random()*3:19+random()*14;
      const quality=clamp(Math.round(rating+(random()-.50)*23-(ageLimit?6:0)),12,97);
      const old=d.external?.[id];
      const p=old||[country,-2,yearAt(day)-Math.floor(age),i,quality,Math.min(99,quality+12),0,0,0,0,0,0,0,0,0,0,0,0];
      if(!w.preview&&!old)(d.external??={})[id]=p;
      pool.push([id,p]);
    }
    return pool;
  }
  function poolEntry(w,id,p,day,team){
    const data=p[P.info],days=Math.max(0,day-(data?.last??day-12)),age=yearAt(day)-p[P.birth];
    const fatigue=days>=12?0:Math.max(0,(data?.fatigue||0)-days*(age>=31?3.5:5.7));
    const projected=playerAttributes(w,id,p,day,100-fatigue);
    return {id,name:pidName(w,id,p),role:role(p),rating:projected.rating,attributes:projected.value,
      form:data?.f??50,confidence:data?.confidence??50,trust:data?.trust??50,fitness:clamp(100-fatigue,40,100),
      available:p[P.injury]<=day&&(!data?.suspension||!!team.national||data.suspension!==team.scope),club:p[P.club],birth:p[P.birth]};
  }
  function footballTeam(w,side,day,extra={}){
    const club=typeof side==="number"?side:String(side).startsWith("c:")?Number(side.slice(2)):null;
    const t=teams[club],rating=extra.rating??w.ratings[club]??t?.baseRating??46,d=people(w);
    const manager=t?d.managers[d.coaches[club]]||(!w.preview?coach(w,club,day):null):null;
    let entries;
    if(t&&(!w.preview||d.r[club])){
      entries=ids(w,club,day).map(id=>[id,d.p[id]]);
    }else if(extra.national&&extra.country&&!w.preview){
      entries=nationalIds(w,extra.country,day,extra.age).map(id=>[id,d.p[id]]);
    }
    if(!entries?.length)entries=externalRoster(w,String(side),extra.country||t?.country||"International",rating,day,extra.age);
    const scope=extra.scope||"league";
    let pool=entries.map(([id,p])=>poolEntry(w,id,p,day,{scope,national:extra.national}));
    if(pool.filter(p=>p.available).length<11||!pool.some(p=>p.role==="GK"&&p.available)){
      const reinforcements=externalRoster(w,"reserve:"+side,extra.country||t?.country||"International",rating-10,day,extra.age||19);
      pool=pool.concat(reinforcements.map(([id,p])=>poolEntry(w,id,p,day,{})));
    }
    const regulars=pool.filter(x=>x.available).sort((a,b)=>b.rating-a.rating).slice(0,11);
    const quality=regulars.length?regulars.reduce((sum,p)=>sum+p.rating,0)/regulars.length:rating;
    return {pool,rating:rating*.82+quality*.18,attack:manager?.attack??54+(hash(String(side))%21-10),formation:manager?.formation||"4-3-3"};
  }
  const statKey=(scope,edition,club,side)=>[scope,edition??0,club,side??""].join("|");
  function addStats(target,row){
    target[0]=(target[0]||0)+1;
    for(let i=1;i<yearStats.length;i++){
      const value=yearStats[i]==="hat"?Number(row.g>=3):row[yearStats[i]]||0;
      if(i>=14&&!value)continue;
      target[i]=(target[i]||0)+value;
    }
  }
  function highlight(d,p,row,day,context,info){
    if(notableMatch(row,info,day)){
      const name=info.name;
      const week=info.r.filter(x=>day-x[0]<=32),last5=info.r.slice(-5);
      const recentGoals=last5.reduce((n,x)=>n+x[1],0),monthlyAssists=week.reduce((n,x)=>n+x[2],0);
      const candidates=[
        [row.g>=3&&info.y[context.year][13]===3,"Dritter Hattrick!",name+" erzielt seinen dritten Hattrick der Saison.","hat"],
        [info.s===7||info.s===10,"Tore in Serie",name+" trifft im "+info.s+". Einsatz in Folge.","streak:"+info.s],
        [row.g>0&&recentGoals>=8&&last5.length===5,"In der Form seines Lebens",name+" erzielt "+recentGoals+" Tore in den letzten fünf Einsätzen.","hot"],
        [monthlyAssists>=8&&row.a>0,"Acht Vorlagen innerhalb eines Monats",name+" bereitet "+monthlyAssists+" Tore in 32 Tagen vor.","creation"],
        [row.g>0&&p[P.g]-row.g<500&&p[P.g]>=500,"500 Karrieretore",name+" erreicht die Marke von 500 Toren.","500"],
        [row.g>0&&info.intl-row.g<100&&info.intl>=100,"100 Länderspieltore",name+" erreicht die Marke von 100 Länderspieltoren.","100int"],
        [row.g>0&&info.clubYear[2]>=50&&info.clubYear[2]-row.g<50,"50 Saisontore",name+" erzielt bereits "+info.clubYear[2]+" Tore in allen Vereinswettbewerben.","50"],
        [row.g>0&&yearAt(day)-p[P.birth]<=20&&info.clubYear[2]>=20&&info.clubYear[2]-row.g<20,"Aufstieg eines Toptalents",name+" erzielt mit "+(yearAt(day)-p[P.birth])+" Jahren sein "+info.clubYear[2]+". Saisontor.","young"],
        [row.a>0&&info.clubYear[3]>=25&&info.clubYear[3]-row.a<25,"25 Saisonvorlagen",name+" hat bereits "+info.clubYear[3]+" Tore in sämtlichen Vereinswettbewerben vorbereitet.","assists"],
        [info.d===9&&p[P.g]>=35&&(info.t?.[2]||0)>=15,"Torjäger in der Formkrise",name+" wartet seit neun Einsätzen auf einen Treffer.","cold"],
      ];
      for(const [condition,title,message,key] of candidates){
        if(!condition||info.news?.[key]===context.year)continue;
        (info.news??={})[key]=context.year;
        notice(d,day,"performance",title,message,p[P.club]>=0?p[P.club]:null);
      }
    }
  }
  function notableMatch(row,info,day){
    return (row.g||row.a||info.d===9)&&info.r.at(-1)?.[0]===day;
  }
  function updatePerson(w,person,row,day,context,won,difference,teamQuality,teamWon){
    const d=people(w),p=find(d,row.id);
    if(!p||!row.minutes)return;
    const local=yearAt(day),season=seasonAt(day);
    const info=personInfo(p);
    const year=context.year;
    if(p[P.season]!==season){
      p[P.season]=season;p[P.sgames]=0;p[P.sg]=0;p[P.sa]=0;p[P.sperf]=0;p[P.goal]=0;
    }
    p[P.games]++;p[P.g]+=row.g;p[P.a]+=row.a;
    p[P.sgames]++;p[P.sg]+=row.g;p[P.sa]+=row.a;p[P.sperf]+=row.perf;p[P.goal]=Math.max(p[P.goal],row.best||0);
    row.club=p[P.club];
    const comp=statKey(context.scope,context.edition,p[P.club],context.side);
    addStats(info.t,row);addStats(info.y[year]??=[],row);addStats(info.c[comp]??=[],row);
    if(info.year!==year){info.year=year;info.clubYear=[];}
    if(!context.national){addStats(info.clubYear,row);addStats((info.clubTotals??={})[year]??=[],row);}
    else if(!context.youth)info.intl=(info.intl||0)+row.g;
    info.b.g=Math.max(info.b.g||0,row.g);info.b.a=Math.max(info.b.a||0,row.a);
    info.b.note=Math.max(info.b.note||0,row.perf);info.b.cs=Math.max(info.b.cs||0,info.y[year][12]);
    if(row.g){info.s=(info.s||0)+1;info.d=0;info.b.streak=Math.max(info.b.streak||0,info.s);}
    else{info.s=0;info.d=(info.d||0)+1;}
    info.b.seasonGoals=Math.max(info.b.seasonGoals||0,info.y[year][2]);
    info.b.seasonAssists=Math.max(info.b.seasonAssists||0,info.y[year][3]);
    const now=info.y[year],best=info.best;
    if(!best||now[2]*2+now[3]+now[4]/90>best[2]*2+best[3]+best[4]/90||best[0]===year)
      info.best=[year,now[0],now[2],now[3],now[4]];
    if(!info.r.length||info.r.at(-1)[0]<=day)info.r.push([day,row.g,row.a,row.minutes,row.perf,context.scope,context.side,clamp((teamQuality-65)*.025,-.7,.7)]);
    else{info.r.push([day,row.g,row.a,row.minutes,row.perf,context.scope,context.side,clamp((teamQuality-65)*.025,-.7,.7)]);info.r.sort((a,b)=>a[0]-b[0]);}
    if(info.r.length>10)info.r.shift();
    const formRng=rng(hash("run:"+row.id+":"+day+":"+p[P.games]));
    const recovering=p[P.injury]>0&&day-p[P.injury]<15;
    const confidence=info.confidence??50,trust=info.trust??50;
    const expectation=(p[P.rating]-teamQuality)*.21+(row.role==="ST"?2:0);
    const impact=(row.perf-62-expectation)*.31+clamp(difference,-3,3)*.51+(row.minutes-60)*.023-
      (recovering?3.1:0)+(person.fitness-85)*.09;
    const mean=info.r.reduce((n,x)=>n+x[4],0)/info.r.length;
    const run=info.run??0,noise=(formRng()-.5)*8.6;
    info.run=clamp(run*.91+noise*.63+(teamWon?.19:-.20),-14,14);
    info.confidence=clamp(confidence*.88+(50+impact*3+info.run)*.12,12,93);
    info.trust=clamp(trust*.91+(50+impact*3+(row.minutes>78?6:-3))*.09,14,92);
    info.f=Math.round(clamp(info.f*.82+(50+impact*2.7+(mean-63)*.71+(info.confidence-50)*.33+(info.trust-50)*.17+info.run*1.65)*.18+noise*.43,15,94)*10)/10;
    const previous=info.level??p[P.rating],summary=R.summarize(info.r,true);
    const level=R.crewLevel(p[P.rating],previous,summary);
    info.level=level;info.matchForm=R.form(summary);
    const previousPeak=info.peakRating??p[P.rating];
    info.peakRating=Math.max(previousPeak,Math.round(level));
    info.lowRating=Math.min(info.lowRating??p[P.rating],Math.round(level));
    info.marketLevel=Math.round(((info.marketLevel??p[P.rating])*.93+(p[P.rating]*.68+level*.32)*.07)*100)/100;
    if(info.returnImpact>0){
      const impactBefore=info.returnImpact;
      info.returnImpact=Math.max(0,impactBefore-Math.max(1,(row.perf-48)*.09)*Math.min(1,row.minutes/76));
      if(impactBefore>=1&&info.returnImpact<1&&level>=83){
        info.name??=pidName(w,row.id,p);
        notice(d,day,"performance","Starkes Comeback",info.name+" erreicht nach Verletzung wieder "+Math.round(level)+" GES.",p[P.club]);
      }
    }
    if(level>=88&&previousPeak<88||level<73&&previous>=73&&previousPeak>=88&&summary.weak>=4){
      info.name??=pidName(w,row.id,p);
      notice(d,day,"performance",level>=88?"Aufstieg zur Weltklasse":"Schwere Formkrise",
        info.name+" steht nach den letzten Einsätzen bei "+Math.round(level)+" GES.",p[P.club]);
    }
    info.fatigue=Math.round(clamp(100-person.fitness+row.minutes*.225,0,73));
    info.last=Math.max(info.last||0,day);
    if(!context.national){
      const trend=clamp((mean-64)*.62+Math.min(18,(row.g*1.6+row.a)*2),-19,28);
      info.marketBias=(info.marketBias||0)*.96+trend*.04;
      const month=Math.floor(day/30);
      if(info.marketMonth!==month){
        info.marketMonth=month;(info.market??=[]).push([day,marketValue(p,local-p[P.birth])]);
        if(info.market.length>28)info.market.shift();
      }
      if(row.g>=2||row.a>=2||row.perf>=87)info.fame=Math.min(100,(info.fame||0)+1+(row.g>=3?2:0));
      const yellow=formRng()<.112+(F.roles[row.role][0]==="ABW"?.05:0);
      if(row.yellow||!row.live&&yellow){const counts=info.cards??={};const before=counts[context.scope]||0;counts[context.scope]=before+(row.yellow||1);if(Math.floor(counts[context.scope]/5)>Math.floor(before/5))info.suspension=context.scope;}
      if(row.red)info.suspension=context.scope;
    }
    if(row.injury){p[P.injury]=Math.max(p[P.injury],day+row.injury);info.injurySeverity=row.injury>=28?2:row.injury>=10?1:0;info.returnImpact=row.injury>=28?12.75:6.8;}
    else if(!row.live&&formRng()<.0028+(1-person.fitness/100)*.018+(local-p[P.birth]>32?.0038:0)){
      const duration=3+Math.floor(formRng()**2*42);
      const severity=duration>=41?3:duration>=23?2:duration>=8?1:0;
      p[P.injury]=day+duration+(severity===3?Math.floor(formRng()*130):0);
      info.injurySeverity=severity;info.returnImpact=[1.6,6.8,12.75,19.55][severity];
    }
    if(notableMatch(row,info,day)){
      info.name??=pidName(w,row.id,p);
      highlight(d,p,row,day,context,info);
    }
    return p;
  }
  function monthStamp(day){
    const t=new Date(day*86400000);
    return t.getUTCFullYear()*12+t.getUTCMonth();
  }
  function finishMonth(w,d,month){
    const current=d.monthly;
    if(!current||month<=current.month)return;
    const winner=Object.entries(current.rows).filter(([,s])=>s[0]>=3).sort((a,b)=>
      (b[1][1]+b[1][2]*19+b[1][3]*14)-(a[1][1]+a[1][2]*19+a[1][3]*14))[0];
    if(winner){
      const [id,stats]=winner,p=find(d,id),name=stats[5]||(p?pidName(w,id,p):d.retired[id]?.name);
      if(name){
        const year=Math.floor(current.month/12),m=current.month%12+1;
        const entry={id,name,club:stats[4],year,month:m,g:stats[2],a:stats[3],mp:stats[0],perf:stats[1]};
        (d.monthAwards??=[]).unshift(entry);if(d.monthAwards.length>120)d.monthAwards.pop();
        const date=Math.floor(Date.UTC(year,m,1)/86400000),text=name+" ist Spieler des Monats mit "+entry.g+" Toren und "+entry.a+" Vorlagen.";
        notice(d,date,"performance","Spieler des Monats",text,entry.club);
      }
    }
    d.monthly={month,rows:{}};
  }
  function recordResult(w,plan,result,day,{scope,edition,year=seasonAt(day),sides,books=[],national=false,youth=false}){
    if(w.preview)return;
    const d=people(w),month=monthStamp(day);
    d.monthly??={month,rows:{}};
    finishMonth(w,d,month);
    for(const i of [0,1]){
      const team=plan.sides[i],resultRows=result.rows[i];
      const winners=result.score[i]>result.score[1-i],diff=result.score[i]-result.score[1-i];
      // The ban applies to one match in the competition where it was earned.
      if(!national)for(const id of d.r[Number(String(sides[i]).replace(/^c:/,""))]||[]){
        const detail=d.p[id]?.[P.info];if(detail?.suspension===scope)delete detail.suspension;
      }
      const inLineup=new Map(team.lineup.map(p=>[p.id,p]));
      for(const row of resultRows){
        const person=inLineup.get(row.id);
        const context={scope,edition,year:Array.isArray(year)?year[i]:year,side:sides[i],national,youth};
        const p=person&&updatePerson(w,person,row,day,context,winners,diff,team.rating,winners);
        if(!national&&(p||row.id==="player"&&person)&&d.monthly.month===month){
          const record=d.monthly.rows[row.id]??=[0,0,0,0,p?.[P.club]??person.club];
          if(row.id==="player"){record[4]=person.club;record[5]=person.name;}
          record[0]++;record[1]+=row.perf;record[2]+=row.g;record[3]+=row.a;
        }
        const book=books[i];if(!book||!person)continue;
        const id=row.id,club=p?.[P.club]??person.club;
        const item=book[id]??={id,club,name:person.name,g:0,a:0,mp:0,perf:0,best:0,birth:p?.[P.birth]??person.birth,pos:F.roles[row.role][0],side:sides[i]};
        for(const field of ["g","a","perf","minutes","xg","xa","shots","key","saves","blocks","cs","penSaves"])item[field]=(item[field]||0)+(row[field]||0);
        for(const field of ["passes","completed","duels","wins","yellow","red"])if(row[field])item[field]=(item[field]||0)+row[field];
        item.mp++;item.best=Math.max(item.best,row.best||0);item.rating=person.rating;item.role=p?role(p):row.role;item.season??=edition;
        if(club!=null)item.club=club;
      }
    }
  }
  function snapshot(w,row,day){
    const p=person(w,row.id,day);
    return {id:row.id,name:row.name,club:row.club,g:row.g||0,a:row.a||0,mp:row.mp||0,perf:row.perf||0,best:row.best||0,
      age:row.birth?yearAt(day)-row.birth:(p?.age||25),pos:row.pos||p?.position||"MF",rating:p?.rating??row.rating??40,minutes:row.minutes||0,xg:row.xg||0,xa:row.xa||0,saves:row.saves||0,blocks:row.blocks||0,cs:row.cs||0};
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
    if(d.seasons.length>120)d.seasons.length=120;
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
        const peak=23+hash("peak:"+id)%8, perf=league.scorers[id];
        const high=perf?.mp>=9&&perf.perf/perf.mp>=68;
        const gain=age<peak-2 ? (p[P.potential]-p[P.rating]>8?1:0)+(enough?1:0)+(high?1:0)+(manager.youth>70&&rnd()<.51?1:0) :
          age<peak+3 ? (enough&&rnd()<.73?1:0)+(high&&rnd()<.53?1:0) :
          age>=33 ? -1-(rnd()<.48?1:0) : high?1:0;
        const before=p[P.rating];
        p[P.rating]=clamp(before+gain,14,p[P.potential]);
        if(p[P.info]?.level!==undefined)p[P.info].level=clamp(p[P.info].level+p[P.rating]-before,1,99);
        if(p[P.end]<=day&&enough&&rnd()<.73)p[P.end]=day+365*(2+Math.floor(rnd()*3));
      }
      if(rnd()<.88)transferWindow(w,club,day,rnd);
    }
    const retired=Object.keys(d.retired);
    if(retired.length>450)for(const id of retired.slice(0,retired.length-450)){
      const p=d.retired[id];
      if(p.goals<350&&(p.internationalGoals||0)<65&&(p.records?.seasonGoals||0)<38)delete d.retired[id];
    }
    cache.get(d).countries.clear();
    if(d.external&&d.externalPruned!==day){
      d.externalPruned=day;
      for(const [id,p] of Object.entries(d.external)){
        if((p[P.info]?.last??day)>=day-365*4)continue;
        if(p[P.g]>=260||(p[P.info]?.intl||0)>=55)d.retired[id]={...person(w,id,day),retired:true};
        delete d.external[id];cache.get(d).attributes.delete(id);cache.get(d).names.delete(id);
      }
    }
    // Coaches who have left football for more than eight seasons no longer enter new negotiations.
    const cutoff=day-365*8;
    for(const m of Object.values(d.managers))if(m.club===null&&m.departed<cutoff)delete d.managers[m.id];
  }
  function transferWindow(w,club,day,r){
    if(w.coachedClub===club)return;
    const d=people(w),from=ids(w,club,day);
    const tradeable=p=>yearAt(day)-p[P.birth]>=18&&p[P.injury]<=day&&(p[P.info]?.contractTerms?.loanUntil||0)<=day;
    const candidates=from.map((id,i)=>({id,i,p:d.p[id]})).filter(x=>tradeable(x.p));
    const move=candidates.length?candidates.map(x=>({x,score:selectionValue(x.p)+(r()-.5)*38})).sort((a,b)=>b.score-a.score)[0].x:null;
    if(!move)return;
    const market=teams.filter(t=>!t.legacy&&t.id!==club&&t.id!==w.coachedClub&&Math.abs((w.ratings[t.id]||40)-selectionValue(move.p))<13&&d.r[t.id]);
    const target=market[Math.floor(r()*market.length)];if(!target)return;
    const to=ids(w,target.id,day),spot=to.map((id,i)=>({id,i,p:d.p[id]})).filter(x=>position(x.p)===position(move.p)&&tradeable(x.p)).sort((a,b)=>a.p[P.rating]-b.p[P.rating])[0];
    if(!spot||move.p[P.rating]>spot.p[P.rating]+14||w.ratings[club]>(w.ratings[target.id]||40)+20)return;
    from[move.i]=spot.id;to[spot.i]=move.id;
    for(const [a,oldClub,newClub] of [[move,club,target.id],[spot,target.id,club]]){
      const value=person(w,a.id,day);
      a.p[P.club]=newClub;a.p[P.end]=day+365*(2+Math.floor(r()*3));
      const data=a.p[P.info];
      if(data){data.wage=Math.round((w.ratings[newClub]||40)**2*.9*(1+(data.marketBias||0)*.03));data.run=clamp((data.run||0)+(r()-.4)*12,-14,14);}
      const entry={id:a.id,name:value.name,from:oldClub,to:newClub,day,fee:Math.round(value.market*.54)};
      d.transfers.unshift(entry);
      if(w.ratings[newClub]>72&&ability(a.p)>70&&r()<.32)notice(d,day,"transfer",value.name+" wechselt",teams[oldClub].name+" und "+teams[newClub].name+" haben sich auf einen Transfer geeinigt.",newClub);
    }
    if(d.transfers.length>900)d.transfers.length=900;
  }
  function leaders(w,year,limit=20){
    const d=people(w),rows=[];
    for(const [id,p] of Object.entries(d.p)){
      const value=p[P.info]?.clubTotals?.[year]||(p[P.info]?.year===year?p[P.info].clubYear:null);
      if(!value?.[0])continue;
      rows.push({id,name:pidName(w,id,p),club:p[P.club],g:value[2],a:value[3],mp:value[0],minutes:value[1],perf:value[4],
        best:p[P.goal],age:year-p[P.birth],rating:Math.round(ability(p)),pos:position(p),role:role(p),key:teams[p[P.club]]?.leagueKey,last:p[P.info]?.last});
    }
    const sorted=(field)=>rows.slice().sort((a,b)=>b[field]-a[field]||a.minutes-b.minutes).slice(0,limit);
    const goals=sorted("g"),assists=sorted("a"),performance=rows.filter(x=>x.mp>=8).sort((a,b)=>b.perf/b.mp-a.perf/a.mp).slice(0,limit);
    return {goals,assists,performance};
  }
  function ratingLeaders(w,limit=20){
    const d=people(w),ranked=Object.entries(d.p).sort((a,b)=>ability(b[1])-ability(a[1]));
    return ranked.slice(0,limit*3).map(([id,p])=>({id,name:pidName(w,id,p),club:p[P.club],rating:playerAttributes(w,id,p,w.day).rating}))
      .sort((a,b)=>b.rating-a.rating).slice(0,limit);
  }
  function clubTrophy(w,club){if(teams[club])for(const id of ids(w,club))people(w).p[id][P.titles]++;}
  function youth(w,club,slot,day,academy=1){
    ids(w,club,day);
    const id=newPlayer(w,club,slot,day),p=people(w).p[id];
    p[P.club]=-3;
    p[P.potential]=clamp(p[P.potential]+(academy-1)*3,p[P.rating],99);
    return person(w,id,day);
  }
  function contract(w,id,terms){
    const p=people(w).p[id];if(!p)return false;
    p[P.end]=terms.end;
    const d=personInfo(p);
    Object.assign(d,{wage:terms.wage,contractTerms:{...terms}});
    return true;
  }
  function move(w,id,to,day,terms,fee=0,type="Transfer"){
    const d=people(w),p=d.p[id];if(!p||to===p[P.club]||to>=0&&!teams[to])return false;
    const from=p[P.club],name=pidName(w,id,p);
    if(to>=0)ids(w,to,day).push(id);
    if(from>=0&&d.r[from])d.r[from]=d.r[from].filter(x=>x!==id);
    p[P.club]=to;
    if(terms)contract(w,id,terms);
    const info=personInfo(p);
    (info.clubHistory??=[]).push({from,to,day,fee,type});
    d.transfers.unshift({id,name,from,to,day,fee,type});
    if(d.transfers.length>900)d.transfers.length=900;
    return true;
  }
  function train(w,id,{day,load=0,attribute,development=0,healthRisk=0}){
    const p=people(w).p[id];if(!p)return 0;
    const info=personInfo(p),elapsed=Math.max(0,day-(info.last??day-12));
    info.fatigue=Math.round(clamp((info.fatigue||0)-elapsed*5.2+load,0,72));info.last=day;
    if(p[P.injury]>day)return 0;
    if(healthRisk&&rng(hash(id+":training:"+day+(w.simSeed||0)))()<healthRisk){
      p[P.injury]=day+5+hash(id+day)%13;info.injurySeverity=1;return p[P.injury];
    }
    if(attribute&&development){
      const progress=info.trainingProgress??={};
      progress[attribute]=(progress[attribute]||0)+development;
      if(progress[attribute]>=1){
        progress[attribute]-=1;
        const boosts=info.trainingAdd??={};
        if((boosts[attribute]||0)<12){
          boosts[attribute]=(boosts[attribute]||0)+1;
          info.trainingVersion=(info.trainingVersion||0)+1;
        }
      }
    }
    return 0;
  }
  function vacancy(w,club,day,round,rank,target){
    const d=people(w),old=coach(w,club,day);
    if(w.coachedClub===club||round<9||rank<=target+3||day-old.since<120)return false;
    const previous=d.coaches[club];changeCoach(w,club,day,rank,target);
    return previous!==d.coaches[club];
  }
  return {people,ids,person,squad,nationalIds,coach,footballTeam,recordResult,closeSeason,teamStrength,clubTrophy,yearStats,leaders,ratingLeaders,youth,contract,move,train,vacancy};
};
