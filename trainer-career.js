/* A trainer career owns its calendar, decisions and staff state while using the shared world engines. */
"use strict";
globalThis.StartelfTrainerCareer=(E,C)=>{
  const M=StartelfTrainerMatch,F=StartelfFootball,I=StartelfInbox;
  const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
  const experience=[
    ["Unbekannter Nachwuchstrainer",18,0],["Ehemaliger Amateurfußballer",27,0],["Ehemaliger Profifußballer",43,1],
    ["Ehemaliger Nationalspieler",63,2],["Erfahrener Trainer",56,2],
  ];
  const licenses=["C-Lizenz","B-Lizenz","A-Lizenz","Pro-Lizenz"];
  const training=["Ausgeglichen","Offensive","Defensive","Passspiel","Abschluss","Kondition","Technik","Standardsituationen","Mannschaftschemie","Regeneration"];
  const attributes=["decision","positioning","tackling","passing","finishing","pace","technique","free","vision","composure"];
  const day=s=>s.world.day;
  const league=(s,club=s.club)=>club==null?null:E.leagueFor(s.world,club);
  const stature=(s,id)=>E.rating(s.world,id);
  const clubKey=id=>"c:"+id;
  const front=s=>s.nation??(s.club!=null?clubKey(s.club):null);
  const tableRank=(s,id)=>{
    const l=league(s,id);
    return l?E.rank(l).findIndex(p=>p.id===id)+1:0;
  };
  const label=(s,id)=>typeof id==="number"?E.teams[id]?.name:C.team(s.world,s.comp,id)?.name;
  const info=(s,id)=>typeof id==="number"?{...E.teams[id],rating:stature(s,id)}:C.team(s.world,s.comp,id);
  function notify(s,id,title,body,category="team",route=null,key=null,urgent=false,extra={}){
    const actionable=route==="renew"||route==="bid"||route==="jobs"&&key;
    return I.put(s,{id,title,body,category,task:route?(urgent?"event":"trainer"):null,priority:urgent||actionable?2:route?1:0,key,
      route,art:category==="contract"?"deal":category==="nation"?"nation":category==="medical"?"medical":category==="team"?"team":"coach",...extra});
  }
  const market=StartelfTrainerMarket(E,M,notify);
  function make(input,id){
    const level=bound(Math.floor(+input.experience||0),0,experience.length-1),age=bound(Math.floor(+input.age||30),20,73);
    const first=String(input.first||"").trim().slice(0,24),last=String(input.last||"").trim().slice(0,28);
    if(!first||!last)throw Error("Bitte gib Vor- und Nachnamen ein.");
    const world=E.create();
    world.simSeed=E.hash(id);world.trainerMode=true;
    const s={id,version:1,mode:"trainer",name:first+" "+last,first,last,
      nationality:String(input.nationality||"Österreich").slice(0,40),birth:E.date(2025-age,7,1),portrait:bound(+input.portrait||0,0,5),
      experience:level,reputation:experience[level][1],license:experience[level][2],study:null,world,comp:C.create(world),club:null,nation:null,
      contract:null,funds:{},tactics:M.tactic(input),formationSelection:{},training:0,intensity:1,individual:{},rotation:false,nominations:[],
      board:64,moral:66,fans:54,media:50,moraleBy:{},academy:{},knowledge:{},listed:{},unavailable:{},promises:{},trainingAt:world.day,
      offers:[],rejected:{},deals:{},incoming:{},scouting:[],loans:[],events:{},cooldowns:{},seq:0,years:{},history:[],trophies:[],
      results:[],record:{played:0,w:0,d:0,l:0,g:0,ga:0,longest:0,streak:0,earnings:0},
      highlights:true,speed:1,match:null,retired:false,objective:null,warning:null};
    poolOffers(s,true);
    if(!input.free&&s.offers.length)notify(s,"welcome","Deine ersten Trainerangebote","Prüfe die Konditionen und entscheide, wo du beginnen möchtest.","contract","jobs");
    else notify(s,"welcome","Beginn ohne Verein","In der Trainerbörse findest du passende Stellen. Die Zeit kannst du auch für eine Trainerlizenz nutzen.","contract","jobs");
    return s;
  }
  const tier=(s,id)=>E.specs[league(s,id)?.key]?.tier??E.teams[id].tier;
  const federationMin={England:[0,3,1,1,0],Deutschland:[0,3,1,0],Spanien:[0,3,1,0],
    Italien:[0,3,1,0],Frankreich:[0,3,1,0],Österreich:[0,2,0],Brasilien:[0,2,1],Argentinien:[0,2,0]};
  function required(s,t){
    const level=tier(s,t.id),demand=level>=3?0:level===2?(t.baseRating>=68?1:0):t.baseRating>=78?3:t.baseRating>=63?2:1;
    return Math.max(demand,federationMin[t.country]?.[level]||0);
  }
  const requiredRep=(s,t)=>bound((stature(s,t.id)-37)*1.13+(tier(s,t.id)===1?10:0),10,85);
  const suitable=(s,t)=>!t.legacy&&t.id!==s.club&&s.license>=required(s,t)&&s.reputation>=requiredRep(s,t);
  function objective(s,id){
    const l=league(s,id),table=E.rank(l),rank=table.slice().sort((a,b)=>stature(s,b.id)-stature(s,a.id)).findIndex(p=>p.id===id)+1;
    const n=table.length,score=stature(s,id);
    const target=rank<=2?rank:rank<=5?Math.min(n,Math.max(rank,4)):rank<=n*.52?Math.ceil(n/2):rank>=n-4?n-2:Math.ceil(n*.7);
    const title=target===1?(tier(s,id)===1?"Meisterschaft":"Aufstieg"):target<=5?(tier(s,id)===1?"Internationale Qualifikation":"Aufstiegsrennen"):
      target<=n/2?"Obere Tabellenhälfte":target>=n-3?"Klassenerhalt":"Sicherer Mittelfeldplatz";
    return {key:l.key,year:l.year,rank:target,title,extra:score>=83?"Pokal weit erreichen":score<62?"Jugendspieler einsetzen":"Gehaltsbudget einhalten",
      young:0,seedRank:tableRank(s,id),started:day(s),bonus:score>=87?"Internationales Halbfinale":null};
  }
  function newOffer(s,id){
    const t=E.teams[id],fin=market.finances(s,id),l=league(s,id),years=s.reputation>=53?3:s.reputation>=32?2:1;
    return {id:"job-"+id+"-"+day(s),club:id,day:day(s),end:day(s)+25,years,
      salary:Math.round((fin.salary*.055+160)*(1+s.reputation/140)),goal:objective(s,id).title,
      rating:stature(s,id),rank:tableRank(s,id),league:l.key,country:t.country};
  }
  function poolOffers(s,first=false){
    for(const o of s.offers.filter(o=>o.end<day(s)))I.finish(s,o.id,"expired","Die Bewerbungsfrist ist abgelaufen.");
    s.offers=s.offers.filter(o=>o.end>=day(s));
    const candidates=E.teams.filter(t=>suitable(s,t)&&!s.offers.some(o=>o.club===t.id)&&(!s.rejected[t.id]||day(s)-s.rejected[t.id]>=55));
    const order=t=>{
      const gap=s.reputation-requiredRep(s,t),rank=tableRank(s,t.id),n=league(s,t.id)?.members.length||16;
      return Math.abs(gap-7)*.81-Number(t.country===s.nationality)*8-Number(rank>n*.65)*2+
        E.hash(s.id+t.id+":"+Math.floor(day(s)/21))%10;
    };
    const shortlist=candidates.sort((a,b)=>order(a)-order(b)).slice(0,first?5:s.club==null?3:2);
    for(const t of shortlist){
      const offer=newOffer(s,t.id);
      s.offers.push(offer);
      if(!first)notify(s,offer.id,"Trainerangebot · "+t.name,"Die Vereinsführung bietet einen Vertrag über "+offer.years+" Jahre an.","contract","jobs",offer.id);
    }
    if(s.reputation>=66&&s.license>=2&&!s.nation&&!s.offers.some(o=>o.nation)){
      const candidates=C.nationalPool("ALL").map(id=>C.team(s.world,s.comp,id)).filter(t=>t.rating<=s.reputation+5&&t.rating>=s.reputation-13)
        .sort((a,b)=>Number(b.name===s.nationality)-Number(a.name===s.nationality)||Math.abs(a.rating-s.reputation)-Math.abs(b.rating-s.reputation));
      const country=candidates[0];
      if(country){
        const id="nation-"+country.id+"-"+day(s);
        s.offers.push({id,nation:country.id,years:3,day:day(s),end:day(s)+28,salary:Math.round(country.rating*350),goal:"Qualifikation und erfolgreiches Turnier"});
        notify(s,id,"Trainerangebot · "+country.name,"Der Verband bietet dir die Verantwortung für seine A-Nationalmannschaft an.","nation","jobs",id);
      }
    }
  }
  function apply(s,id){
    const t=E.teams[id];
    if(!t||!suitable(s,t))return "Die Stelle übersteigt derzeit Lizenz oder Reputation.";
    if(day(s)-(s.rejected[id]??-100)<28)return "Der Verein bearbeitet noch deine letzte Anfrage.";
    const l=league(s,id),open=tableRank(s,id)>l.members.length*.61||!l.round||s.club==null||s.reputation>requiredRep(s,t)+13;
    if(!open)return "Der aktuelle Trainer steht nicht zur Disposition.";
    if(!s.offers.some(o=>o.club===id))s.offers.push(newOffer(s,id));return "Der Verein lädt dich zur Vertragsunterzeichnung ein.";
  }
  function leave(s,type){
    const row=s.history.at(-1);
    if(row&&!row.end){row.end=day(s);row.reason=type;row.games=s.record.played-row.started;}
    s.club=null;s.nation=null;s.world.coachedClub=null;s.contract=null;s.objective=null;s.warning=null;s.nominations=[];
    s.formationSelection={};s.incoming={};s.promises={};s.pendingFixture=null;
    for(const item of Object.values(I.state(s).items))if(["decision","renew","bid"].includes(item.route)&&I.open(item))
      I.finish(s,item.id,"expired","Die Aufgabe gehörte zu deinem früheren Verein.");
  }
  function sign(s,id){
    const o=s.offers.find(x=>x.id===id&&x.end>=day(s));
    if(!o||s.retired||s.match&&!s.match.settled||o.club!=null&&!suitable(s,E.teams[o.club]))return "Das Angebot ist nicht mehr verfügbar.";
    const previous=s.club!=null||!!s.nation;
    leave(s,previous?"Vereinswechsel":"Start");
    s.club=o.club??null;s.nation=o.nation??null;s.world.coachedClub=s.club;
    s.contract={start:day(s),end:day(s)+o.years*365,salary:o.salary};
    s.board=65;s.moral=68;s.fans=58;s.offers=s.offers.filter(x=>x.id!==id&&(s.club==null||x.club!==s.club));s.match=null;
    I.finish(s,id,"done","Angebot angenommen.");
    const name=label(s,s.club??s.nation);
    s.history.push({club:s.club,nation:s.nation,name,start:day(s),started:s.record.played,end:null});
    s.objective=s.club!=null?objective(s,s.club):null;
    if(s.club!=null){
      market.finances(s);
      if(!s.academy[s.club]?.length)market.academy(s,day(s));
    }
    notify(s,"started-"+s.seq++,"Vorstellung bei "+name,"Die Vereinsführung begrüßt den neuen Trainer.","team");
    press(s,"Vorstellung als Trainer","Wie möchtest du die Mannschaft von "+name+" entwickeln?",false);
    return "Vertrag unterschrieben.";
  }
  function reject(s,id){
    const o=s.offers.find(x=>x.id===id);
    if(!o)return "Dieses Angebot ist bereits erledigt.";
    if(o.club!=null)s.rejected[o.club]=day(s);
    s.offers=s.offers.filter(x=>x.id!==id);I.finish(s,id,"declined");
    return "Angebot abgelehnt.";
  }
  function renewCoach(s){
    if(!s.contract||s.board<58)return "Die Vereinsführung bietet derzeit keine Verlängerung an.";
    if(s.contract.end-day(s)>530)return "Dein laufender Vertrag ist langfristig gesichert.";
    s.contract.end=Math.max(s.contract.end,day(s))+365;s.contract.salary=Math.round(s.contract.salary*(1+Math.max(0,s.board-56)*.003));
    return "Trainervertrag um ein Jahr verlängert.";
  }
  function license(s){
    if(s.study||s.license>=3)return "Derzeit ist kein weiterer Lehrgang verfügbar.";
    const rep=[0,24,43,59][s.license+1];
    if(s.reputation<rep)return licenses[s.license+1]+" setzt Reputation "+rep+" voraus.";
    s.study={level:s.license+1,end:day(s)+[0,28,58,90][s.license+1]};
    return "Lehrgang begonnen.";
  }
  function decision(s,key,title,body,options,meta={},urgent=true){
    if(s.cooldowns[key]&&day(s)-s.cooldowns[key]<42)return false;
    s.cooldowns[key]=day(s);
    const id=key+"-"+day(s)+"-"+s.seq++;
    s.events[id]={id,title,body,options,meta,result:null,urgent};
    const media=key.startsWith("press-");
    notify(s,id,title,body,media?"event":"team","decision",id,urgent,{art:media?"coach":"team"});
    return true;
  }
  function press(s,title,body,urgent=false){
    return decision(s,"press-"+E.hash(title),title,body,[
      {label:"Das Team in den Mittelpunkt stellen",impact:"Moral und Medienvertrauen",moral:4,media:3},
      {label:"Ein klares sportliches Ziel setzen",impact:"Fans und Erwartungsdruck",fans:5,board:-2,reputation:1},
      {label:"Intern über die Situation sprechen",impact:"Rückhalt der Vereinsführung",board:3,media:-1},
    ],{},urgent);
  }
  function resolve(s,id,pick){
    const event=s.events[id];if(!event||event.result)return "Diese Entscheidung wurde bereits erledigt.";
    const option=pick==="skip"&&!event.urgent?{label:"Übersprungen",impact:"Die Mannschaft bereitet sich regulär vor."}:event.options[+pick];
    if(!option)return "Bitte wähle eine Antwort.";
    for(const key of ["moral","media","fans","board","reputation"])s[key]=bound(s[key]+(option[key]||0),1,99);
    const p=event.meta.player&&market.find(s,event.meta.player);
    if(p&&option.player)s.moraleBy[p.id]=bound((s.moraleBy[p.id]??60)+option.player,1,99);
    if(p&&option.promise)s.promises[p.id]={day:day(s),games:0,minutes:0,target:option.promise};
    if(p&&option.list)s.listed[p.id]=true;
    if(option.budget&&s.club!=null){
      market.finances(s).transfer+=option.budget;
      market.transaction(s,s.club,"Vereinsführung",option.budget,"Sonderbudget");
    }
    if(option.rest)s.intensity=0;
    event.result=option.label+" · "+option.impact;
    I.finish(s,id,"done",event.result,false);
    return event.result;
  }
  const overdue=s=>I.list(s,{filter:"todo"}).find(x=>x.route==="decision"&&x.priority>=2&&s.events[x.key]&&!s.events[x.key].result);
  function roster(s,scope=league(s)?.key,when=day(s)){
    const national=!!s.nation,id=s.nation||s.club;
    if(id==null)return [];
    const team=info(s,id),extra=national?{national:true,country:team.name,rating:team.rating,scope}:{scope};
    const pool=E.people.footballTeam(s.world,id,when,extra).pool;
    const nominated=national?s.nominations:[];
    const list=nominated.length?
      [...new Map([...pool,...nominated.map(pid=>market.find(s,pid)).filter(p=>p&&p.origin===team.name).map(p=>({...p,fitness:94,available:p.injuryUntil<=when,trust:65}))].map(p=>[p.id,p])).values()]:pool;
    return list.map(p=>({...p,age:p.birth?+E.iso(when).slice(0,4)-p.birth:25,trust:s.moraleBy[p.id]??p.trust,
      available:p.available!==false&&(!nominated.length||nominated.includes(p.id))}));
  }
  function nominations(s,ids){
    if(!s.nation||s.match&&!s.match.settled)return "Nominierungen sind vor der Spielvorbereitung möglich.";
    const country=label(s,s.nation),base=roster({...s,nominations:[]});
    const selection=[...new Set(ids)].filter(id=>base.some(p=>p.id===id)||market.find(s,id)?.origin===country);
    const players=selection.map(id=>base.find(p=>p.id===id)||market.find(s,id));
    if(selection.length&&(selection.length<11||selection.length>26||!players.some(p=>p.role==="GK")))return "Nominiere 11 bis 26 Spieler, darunter einen Torhüter.";
    s.nominations=selection;s.formationSelection={};return selection.length?"Kader nominiert.":"Kader wird automatisch nominiert.";
  }
  function team(s,id,f){
    if(id===front(s)||id===s.club){
      const pool=roster(s,f.key,f.day),rating=info(s,s.nation||s.club).rating;
      // Emergency call-ups are eligible if a saved nomination cannot field eleven fit players.
      if(s.nation&&pool.filter(p=>p.available!==false).length<11)return team({...s,nominations:[]},id,f);
      return {pool,rating,attack:55,formation:s.tactics.formation};
    }
    const data=info(s,id),national=String(id).startsWith("n:");
    return E.people.footballTeam(s.world,id,f.day,{rating:data?.rating,scope:f.key,country:national?data?.name:data?.country,national});
  }
  const nextCache=new WeakMap();
  function next(s){
    if(!front(s)||s.retired)return null;
    const code=front(s),cache=nextCache.get(s),l=league(s);
    const tag=[day(s),code,l?.round,s.comp.day,Object.keys(s.comp.created).length].join(":");
    if(cache?.tag===tag)return cache.fixture;
    const lf=E.next(s.world,s.club),cup=C.peek(s.world,s.comp,lf?.day??day(s)+(s.nation?120:40),
      f=>!f.age&&(f.home===code||f.away===code));
    const fixture=cup&&(!lf||cup.day<=lf.day)?{...cup,uid:cup.id,tournament:true,neutral:cup.isFinal||cup.type==="nation"&&!cup.key.startsWith("qual:"),var:true}:
      lf?{...lf,uid:[lf.key,lf.year,lf.round,lf.home,lf.away].join(":"),name:E.specs[lf.key].name,neutral:false,var:tier(s,s.club)<3}:null;
    nextCache.set(s,{tag,fixture});
    return fixture;
  }
  function practice(s,from,to){
    if(s.club==null)return;
    const elapsed=Math.max(0,to-s.trainingAt);if(elapsed<1)return;
    const players=E.people.squad(s.world,s.club),count=Math.min(8,elapsed),dayLoad=s.training===9?-4:[.35,1.35,2.95][s.intensity];
    for(const p of players){
      const focus=s.individual[p.id]??s.training;
      const injured=E.people.train(s.world,p.id,{day:to,load:count*dayLoad,attribute:attributes[focus],
        development:focus===9?0:count*[.012,.025,.048][s.intensity]*(p.age<23?1.27:p.age>30?.56:1),
        healthRisk:Math.max(0,dayLoad-.6)*count*.0008});
      if(injured)notify(s,"training-injury-"+p.id+"-"+to,p.name+" fällt aus","Verletzung im Training. Voraussichtlich bis "+E.iso(injured)+".","medical");
    }
    const talents=s.academy[s.club]||[];
    for(const id of talents)if(s.individual[id]!=null)E.people.train(s.world,id,{day:to,attribute:attributes[s.individual[id]],development:count*.13});
    if(s.training===8)s.moral=bound(s.moral+count*.30,1,99);
    s.trainingAt=to;
  }
  function changeSeason(s){
    if(s.club==null)return;
    const l=league(s);
    if(!l)return;
    const old=s.objective;
    const standings=E.rank(l);
    const finish=l.round>=l.rounds.length,rolled=old&&(old.year!==l.year||old.key!==l.key);
    const id=old&&old.key+":"+old.year+":"+s.club;
    if(old&&(finish||rolled)&&!s.years[id]){
      const rank=finish?tableRank(s,s.club):(old.lastRank||old.seedRank);
      s.years[id]={club:s.club,league:old.key,year:old.year,rank,goal:old.rank,young:old.young,achieved:rank<=old.rank};
      s.board=bound(s.board+(rank<=old.rank?12:-14)+(old.young>=540?3:0),1,99);
      s.reputation=bound(s.reputation+(rank<=old.rank?5:-4)+(rank===1?9:0),1,99);
      if(rank===1){
        s.trophies.push({name:E.specs[old.key].name,key:old.key,year:old.year,club:s.club});
        market.transaction(s,s.club,"Preisgeld",Math.round(stature(s,s.club)**3*2.7),"Meisterschaft");
      }
      notify(s,"season-"+id,rank===1?"Meisterschaft gewonnen":"Saisonbilanz",
        "Platz "+rank+" bei einem Ziel von Platz "+old.rank+(old.young>=540?". Nachwuchsziel erreicht.":"."),"award");
    }
    if(!old||rolled){
      s.objective=objective(s,s.club);
      const f=market.finances(s);
      f.transfer+=Math.max(0,Math.round(f.balance*.16));f.salary=Math.max(f.salary,Math.round(market.currentWage(s)*1.18));
      market.academy(s,day(s));
      if(old&&s.years[id])s.years[id].movement=E.specs[l.key].tier<E.specs[old.key].tier?"Aufstieg":E.specs[l.key].tier>E.specs[old.key].tier?"Abstieg":null;
    }
    if(s.objective)s.objective.lastRank=standings.findIndex(x=>x.id===s.club)+1;
  }
  function inspectTeam(s){
    if(s.club==null)return;
    const list=E.people.squad(s.world,s.club);
    for(const p of list.filter(x=>x.contractEnd-day(s)<110)){
      notify(s,"renew-"+p.id+"-"+p.contractEnd,"Vertrag läuft aus · "+p.name,"Noch "+Math.max(0,p.contractEnd-day(s))+" Tage Vertragslaufzeit.","contract","renew",p.id);
    }
    const unhappy=list.filter(p=>(s.moraleBy[p.id]??60)<49&&!s.promises[p.id]).sort((a,b)=>a.age-b.age)[0];
    if(unhappy){
      decision(s,"minutes-"+unhappy.id,unhappy.name+" ist unzufrieden",
        unhappy.name+" möchte seine Rolle in der Mannschaft besprechen.",[
          {label:"In den nächsten drei Spielen mehr Einsatzzeit versprechen",impact:"Benötigt insgesamt 105 Einsatzminuten",player:8,promise:105},
          {label:"Bei passenden Angeboten einen Wechsel ermöglichen",impact:"Spieler ist auf dem Transfermarkt verfügbar",player:6,list:true},
          {label:"Einen Stammplatz muss man sich erarbeiten",impact:"Vereinsführung +2, Zufriedenheit −4",board:2,player:-4},
        ],{player:unhappy.id});
    }
    if(s.board<45&&!s.warning){
      s.warning={remaining:3,points:0,target:s.board<28?6:4};
      decision(s,"board","Krisengespräch mit der Vereinsführung","Aus den nächsten drei Spielen erwartet der Vorstand mindestens "+s.warning.target+" Punkte.",[
        {label:"Den Kader enger zusammenführen",impact:"Moral +5",moral:5},
        {label:"Den Leistungsdruck öffentlich annehmen",impact:"Fans +5, Medien +3, Moral −2",fans:5,media:3,moral:-2},
      ]);
    }
    if(s.intensity===2&&s.moral<57){
      decision(s,"training-load","Die Mannschaft bittet um Entlastung","Der Kapitän meldet, dass sich die Belastung in Training und Spiel häuft.",[
        {label:"Die kommenden Einheiten lockern",impact:"Moral +6, Intensität auf locker",moral:6,rest:true},
        {label:"Intensität aufrechterhalten",impact:"Moral −4, Rückhalt des Vorstands +2",moral:-4,board:2},
      ]);
    }
    const f=market.finances(s);
    if(f.balance<-f.salary*3&&s.board<70&&decision(s,"deficit","Der Vorstand fordert einen Sparkurs",
      "Die aktuellen Einnahmen decken die Ausgaben nicht.",[
        {label:"Personalkosten im nächsten Fenster senken",impact:"Vertrauen +5, Moral −2",board:5,moral:-2},
        {label:"Den Kader sportlich zusammenhalten",impact:"Vertrauen −6, Moral +4",board:-6,moral:4},
      ]))s.board=bound(s.board-5,1,99);
  }
  function passed(s,from,to){
    if(to<from)throw Error("Der Kalender kann nicht zurückgesetzt werden.");
    market.advance(s,from,to);
    if(s.study&&s.study.end<=to){
      s.license=s.study.level;s.study=null;s.reputation=bound(s.reputation+2,1,99);
      notify(s,"license-"+s.license,licenses[s.license]+" erworben","Dein Lizenzlehrgang ist abgeschlossen.","training");
    }
    if(s.contract&&s.contract.end<to){
      const name=label(s,s.club??s.nation);
      leave(s,"Vertragsende");notify(s,"contract-end-"+to,"Trainervertrag beendet","Dein Vertrag bei "+name+" ist abgelaufen.","contract","jobs");
    }
    changeSeason(s);
    if(Math.floor(to/7)>Math.floor(from/7)){
      inspectTeam(s);
      if(s.contract)s.record.earnings+=s.contract.salary*(Math.floor(to/7)-Math.floor(from/7));
    }
    if(Math.floor(to/21)>Math.floor(from/21)||!front(s)&&!s.offers.some(x=>x.end>=to))poolOffers(s);
    for(const item of Object.values(I.state(s).items)){
      if(!I.open(item))continue;
      if(item.route==="bid"&&!s.incoming[item.key])I.finish(s,item.id,"expired","Das Transferangebot ist abgelaufen.");
      if(item.route==="jobs"&&item.key&&!s.offers.some(o=>o.id===item.key&&o.end>=to))I.finish(s,item.id,"expired","Das Angebot ist nicht mehr verfügbar.");
      if(item.route==="renew"&&market.find(s,item.key)?.club!==s.club)I.finish(s,item.id,"expired","Der Spieler gehört nicht mehr zum Kader.");
    }
    if(s.club!=null&&Math.floor(to/72)>Math.floor(from/72))market.academy(s,to);
    if(s.club!=null&&Math.floor(to/35)>Math.floor(from/35)){
      const l=league(s);
      for(const row of E.rank(l).slice(-3))if(E.people.vacancy(s.world,row.id,to,l.round,row.mp?tableRank(s,row.id):0,
        l.members.slice().sort((a,b)=>stature(s,b)-stature(s,a)).indexOf(row.id)+1)){
        notify(s,"vacancy-"+row.id+"-"+to,"Trainerwechsel bei "+E.teams[row.id].name,"Die letzten Ergebnisse haben Konsequenzen für die Trainerbank.","team","jobs");
      }
    }
  }
  function advance(s,to){
    const from=day(s);
    if(to<=from)return;
    C.advance(s.world,s.comp,to);
    if(day(s)<to)E.advance(s.world,to);
    practice(s,from,to);passed(s,from,to);
  }
  function begin(s,f){
    if(!f||!front(s)||s.match&&!s.match.settled)return false;
    const own=f.home===front(s)||f.home===s.club?0:1;
    const teams=[team(s,f.home,f),team(s,f.away,f)];
    const selected=s.formationSelection[s.tactics.formation]||[];
    const rotation=s.rotation&&!f.isFinal;
    s.match=M.make(f,teams,own,s.tactics,selected,rotation,s.moral,E.hash);s.match.speed=s.speed;
    if(f.isFinal)press(s,"Vor dem Finale","Wie bereitest du "+label(s,s.club??s.nation)+" auf das Finale in "+f.name+" vor?");
    return true;
  }
  function go(s){
    if(s.retired)return "retired";
    if(overdue(s))return "event";
    if(s.match&&!s.match.settled)return "match";
    if(s.match?.settled)s.match=null;
    const f=next(s),today=day(s);
    if(f&&f.day<=today+1){begin(s,f);return "match";}
    const target=f?Math.min(f.day-1,today+7):today+7;
    advance(s,target);
    if(overdue(s))return "event";
    if(f&&day(s)===f.day-1&&front(s)){begin(s,next(s));if(s.match)return "match";}
    return front(s)?"calendar":"jobs";
  }
  function awardCups(s,from){
    for(const cup of s.comp.history.filter(c=>c.day>=from&&c.winner===front(s)&&!c.key.startsWith("qual:")&&!s.trophies.some(t=>t.id===c.id))){
      const spec=C.map[cup.key];if(spec?.age||spec?.mode==="friendly")continue;
      s.trophies.push({name:cup.name,key:cup.key,year:cup.year,id:cup.id,club:s.club});
      s.reputation=bound(s.reputation+(s.nation?13:8),1,99);
      if(s.club!=null)market.transaction(s,s.club,"Preisgeld",Math.round(stature(s,s.club)**3*3.0),cup.name);
      notify(s,"trophy-"+cup.id,cup.name+" gewonnen","Die Mannschaft feiert einen Titel.","award");
      press(s,"Pressekonferenz nach dem Finale","Was bedeutet der Erfolg in "+cup.name+" für deine Mannschaft?");
    }
  }
  function finish(s){
    const m=s.match;if(!m||m.phase!=="done"||m.settled||m.highlight)return false;
    const f=m.fixture,from=day(s),r=F.settle(m.sides,m.ledger,m.seed,E.rng);
    const supplied={...f,plan:{sides:m.sides,seed:m.seed},ledger:m.ledger};
    if(f.tournament){
      const lf=E.next(s.world,s.club);
      if(lf&&lf.day===f.day)E.deferLeague(s.world,lf,f.day+2);
      C.advance(s.world,s.comp,f.day,null,supplied);
      if(day(s)<f.day)E.advance(s.world,f.day);
      const round=s.comp.active[f.competitionId]?.matches?.find(row=>row.round===f.round&&row.home===f.home&&row.away===f.away);
      if(round?.pen){m.penalties=round.pen;const winner=label(s,round.winner);m.feed.unshift({minute:90,text:winner+" gewinnt im Elfmeterschießen "+round.pen.join(" : ")+".",kind:"done",side:m.own});}
    }else{
      E.advance(s.world,f.day,supplied);
      C.advance(s.world,s.comp,f.day);
    }
    if(!supplied.applied)throw Error("Die Partie konnte nicht in den Wettbewerb eingetragen werden.");
    m.settled=true;m.summary=r;
    const g=r.score[m.own],ga=r.score[1-m.own],diff=g-ga,opponent=m.own?f.home:f.away;
    const row={...f,g,ga,club:s.club,nation:s.nation,opponent};
    s.results.unshift(row);if(s.results.length>440)s.results.length=440;
    const record=s.record;
    record.played++;record.w+=Number(diff>0);record.d+=Number(diff===0);record.l+=Number(diff<0);record.g+=g;record.ga+=ga;
    record.streak=diff>0?record.streak+1:0;record.longest=Math.max(record.longest,record.streak);
    const expected=(m.sides[m.own].rating-m.sides[1-m.own].rating)*.095;
    const over=bound(diff-expected,-3,3);
    s.moral=bound(s.moral+diff*2.8+over*.53+(m.sides[m.own].boost||0)*.20,1,99);
    s.board=bound(s.board+over*2.4,1,99);s.fans=bound(s.fans+over*2.3,1,99);
    s.reputation=bound(s.reputation+over*.64+(diff>0&&f.isFinal?3:0),1,99);
    if(s.club!=null&&m.own===0){
      const finances=market.finances(s);
      const gate=Math.round(finances.stadium*(.48+s.fans*.004)*(11+stature(s,s.club)*.24));
      market.transaction(s,s.club,"Stadion",gate,"Zuschauereinnahmen "+f.name);
    }
    const playerRows=new Map(r.rows[m.own].map(x=>[x.id,x]));
    for(const p of m.sides[m.own].pool){
      const stats=playerRows.get(p.id),past=s.moraleBy[p.id]??65;
      const role=E.people.people(s.world).p[p.id]?.[18]?.contractTerms?.role??1;
      s.moraleBy[p.id]=bound(past+(stats?.minutes>32?2.5:role>=2?-3.2:-1.45)+(diff>0?1:diff<0?-1.4:0),0,99);
      if(s.objective&&stats&&p.age<22){s.objective.young+=stats.minutes;if(stats.perf>78)s.reputation=bound(s.reputation+.31,1,99);}
      if(stats?.injury)notify(s,"injury-"+f.uid+"-"+p.id,p.name+" fällt aus","Die medizinische Abteilung rechnet mit rund "+stats.injury+" Tagen Ausfall.","medical");
      if(stats&&s.club!=null){
        const terms=E.people.people(s.world).p[p.id]?.[18]?.contractTerms;
        if(terms?.performance&&stats.g+stats.a)market.transaction(s,s.club,"Leistungsprämie",-terms.performance*(stats.g+stats.a),p.name);
      }
      const promise=s.promises[p.id];
      if(promise){
        promise.games++;promise.minutes+=stats?.minutes||0;
        if(promise.games===3){
          const met=promise.minutes>=promise.target;
          s.moraleBy[p.id]=bound(s.moraleBy[p.id]+(met?12:-14),1,99);delete s.promises[p.id];
          notify(s,"promise-"+f.uid+"-"+p.id,met?"Versprechen eingehalten":"Versprechen nicht eingehalten",p.name+" kam in drei Spielen auf "+promise.minutes+" Minuten.","team");
        }
      }
    }
    if(s.warning){
      s.warning.remaining--;s.warning.points+=diff>0?3:diff===0?1:0;
      if(!s.warning.remaining){
        const met=s.warning.points>=s.warning.target;s.warning=null;
        s.board=bound(s.board+(met?13:-21),1,99);
      }
    }
    if(diff<=-3)press(s,"Pressekonferenz nach der Niederlage","Wie erklärst du die Niederlage gegen "+label(s,opponent)+"?");
    else if(f.isFinal)press(s,"Pressekonferenz nach dem Finale","Wie bewertest du die Leistung im Finale von "+f.name+"?");
    awardCups(s,from);passed(s,from,day(s));
    if(s.board<22&&front(s)){
      const name=label(s,s.club??s.nation);
      leave(s,"Entlassung");s.reputation=bound(s.reputation-6,1,99);poolOffers(s);
      notify(s,"fired-"+day(s),"Vom Traineramt entbunden",name+" wechselt nach der sportlichen Krise den Trainer.","event","jobs");
    }
    return true;
  }
  function instant(s){
    if(!s.match||s.match.settled)return false;
    M.instant(s.match,E.rng);return finish(s);
  }
  function skipDays(s,limit=3){
    let completed=0,steps=0;
    while(completed<limit&&steps++<limit*7){
      const nextState=go(s);
      if(nextState==="event"||nextState==="retired"||nextState==="jobs")return {completed,nextState};
      if(nextState==="match"){
        if(s.match.fixture.isFinal||s.match.phase!=="preview")return {completed,nextState};
        instant(s);completed++;
      }
    }
    return {completed,nextState:overdue(s)?"event":"calendar"};
  }
  function retire(s){
    if(s.match&&!s.match.settled)return "Beende zuerst das laufende Spiel.";
    leave(s,"Karriereende");s.retired=true;return "Trainerkarriere beendet.";
  }
  return {experience,licenses,training,M,F,I,market,make,day,league,label,info,tableRank,required,requiredRep,front,latest:next,objective,
    roster,go,begin,finish,instant,skipDays,apply,sign,reject,renewCoach,license,nominations,resolve,overdue,retire,suitable,press};
};
