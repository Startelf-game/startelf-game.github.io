/* Persistent career simulation. Match results and calendar steps are its entry points. */
"use strict";
globalThis.StartelfCareerLife = function StartelfCareerLife(E,C) {
  const D=StartelfLifeData,F=StartelfCareerFinance(E,D),A=StartelfCareerAwards(E,C,D);
  const clamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
  const day=s=>s.world.day;
  const years=s=>(day(s)-(s.meta?.birth??E.date(2010,7,1)))/365.2425;
  const clubName=id=>E.teams[id]?.name||"Verein";
  const rnd=(s,key)=>E.rng(E.hash(s.name+"|"+key));
  const iso=E.iso;
  const derbyPairs=[
    [/Rapid/,/Austria Wien/],[/Vienna/,/Wiener Sport/],[/Bayern/,/1860/],[/Dortmund/,/Schalke/],[/Köln/,/Gladbach/],
    [/Hamburg/,/St\. Pauli/],[/Hertha/,/Union Berlin/],[/Leipzig/,/Dresden/],[/Real Madrid/,/Atlético Madrid/],[/Barcelona/,/Espanyol/],
    [/Real Betis/,/Sevilla/],[/Real Sociedad/,/Athletic/],[/Arsenal/,/Tottenham/],[/Manchester United/,/Manchester City/],
    [/Liverpool/,/Everton/],[/Newcastle/,/Sunderland/],[/Aston Villa/,/Birmingham/],[/Inter/,/Milan/],[/Lazio/,/Roma|Rom$/],
    [/Juventus/,/Torino/],[/Genoa/,/Sampdoria/],[/Lyon/,/Saint-Étienne/],[/PSG|Paris Saint/,/Marseille/],[/Lille/,/Lens/],
    [/Benfica/,/Sporting/],[/Porto/,/Boavista/],[/Ajax/,/Feyenoord/],[/Anderlecht/,/Standard/],[/River Plate/,/Boca Juniors/],
    [/Flamengo/,/Fluminense/],[/Palmeiras/,/Corinthians/],[/Grêmio/,/Internacional/],
  ];
  function physical(s){
    const l=ensure(s),decline=l.physicalDecline||0,experience=l.experience||0,dribbling=s.dribbling??s.stats[1];
    const value=(base,change)=>Math.round(clamp(base+change,1,99));
    return {
      pace:value(dribbling+6,-decline),stamina:value(s.stats[2]*.55+dribbling*.45+10,-decline*.9),
      acceleration:value(dribbling+3,-decline*1.12),agility:value(dribbling+4,-decline*.82),
      recovery:value(65+recovery(s)*.7,-decline*.78),vision:value(s.stats[1],experience),
      positioning:value(s.stats[2],experience*.84),decision:value((s.stats[1]+s.stats[2])/2,experience*.9),
      leadership:Math.round(l.lead),technique:value((s.stats[0]+s.stats[1]+dribbling)/3,experience*.34),
    };
  }
  const collection=(items,id)=>items.find(x=>x.id===id);
  function ensure(s){
    if(s.life)return s.life;
    const milestones=(s.awards||[]).filter(x=>/^cup:|^league:/.test(x.key)||String(x.key).includes(":")&&E.specs[String(x.key).split(":")[0]]);
    const l=s.life={
      version:1,id:s.careerId||"career-"+E.hash(s.name+":"+s.meta?.birth+":"+(s.history.at(-1)?.club??s.club)),
      day:day(s),clubSince:s.history.find(h=>h.club===s.club)?.day??E.date(2025,7,1),
      fame:clamp(Math.round((s.matches||0)*.32+(s.caps||0)*.75+milestones.length*3)),
      reputation:clamp(Math.round((s.matches||0)*.22+milestones.length*3)),
      media:50,board:50,discipline:60,mood:64,motivation:63,lead:22,loyalty:50,fans:50,chem:50,
      advisor:null,sponsors:[],properties:{},facilities:{},insurance:false,finance:{keys:{},transactions:[],months:{}},
      serial:0,news:[],events:[],eventDays:{},eventUses:{},interviews:[],relations:{},rivals:[],
      legends:{},settled:[],titles:{},performances:{},awards:{},personalAwards:[],fatigue:0,injuries:[],
      injury:null,rehabDay:null,prevention:0,training:"normal",role:0,retired:null,records:{},
    };
    if(s.injuryUntil>day(s))l.injury={id:"strain",name:"Verletzung aus dem bisherigen Spielstand",severity:1,start:day(s),until:s.injuryUntil,original:s.injuryUntil-day(s),reduced:0};
    for(const a of milestones)l.titles[/^cup:|^league:/.test(a.key)?a.key:"league:"+a.key]=a.day;
    for(const previous of Object.values(s.clubStats||{})){
      if(!Number.isInteger(previous.club))continue;
      const record=legend(s,previous.club);
      record.mp+=previous.matches||0;record.g+=previous.goals||0;record.a+=previous.assists||0;
      record.points+=(previous.matches||0)*.37+(previous.goals||0)*.76+(previous.assists||0)*.45;
      record.rank=[0,12,39,88,164,285,430,690].findLastIndex(level=>record.points>=level);
    }
    F.contract(s);
    return l;
  }
  function emit(s,kind,title,body,date=day(s),id=kind+":"+title+":"+date,author){
    const l=ensure(s);
    if(l.news.some(x=>x.id===id))return;
    const message={id,kind,title,body,day:date,author};
    l.news.push(message);globalThis.StartelfInbox?.receive(s,message);
    if(l.news.length>85)l.news.shift();
  }
  const reporter=s=>(...args)=>emit(s,...args);
  const nextId=(s,prefix)=>prefix+"-"+day(s)+"-"+(++s.life.serial);
  function legend(s,club=s.club){
    return ensure(s).legends[club]??={points:0,rank:0,g:0,a:0,mp:0,titles:0,finals:0,derbies:0,shirtSales:0,achievements:[]};
  }
  function updateLegend(s,club=s.club,n=0){
    const x=legend(s,club),l=s.life;
    x.points=Math.max(0,x.points+n);
    const thresholds=[0,12,39,88,164,285,430,690], rank=thresholds.findLastIndex(t=>x.points>=t);
    while(x.rank<rank){
      x.rank++;
      const honor=D.honors[x.rank-1];x.achievements.push({day:day(s),honor});
      if(x.rank===4)x.shirtSales+=Math.round((x.mp+x.g*2)*52);
      emit(s,"fan",honor,clubName(club)+" würdigt "+s.name+" als "+D.legends[x.rank]+".",day(s),"legend-"+club+"-"+x.rank,"Fans · "+clubName(club));
      l.reputation=clamp(l.reputation+2);
    }
    return x;
  }
  function title(s,name,key){
    const l=ensure(s);
    if(l.titles[key]!==undefined||!/^cup:|^league:/.test(key))return;
    l.titles[key]=day(s);
    const competition=key.startsWith("cup:")?key.slice(4).replace(/:[0-9]{4}$/,""):"";
    const domestic=key.startsWith("league:")||C.map[competition]?.type==="club";
    if(domestic){const x=legend(s);x.titles++;updateLegend(s,s.club,18);}
    F.titleBonus(s,key,key.startsWith("league:"));F.sponsorTitle(s,key);
    l.fame=clamp(l.fame+5);l.reputation=clamp(l.reputation+4);
    emit(s,"club",name,s.name+" gewinnt mit seiner Mannschaft einen Titel.",day(s),"life-title-"+key);
  }
  const people=s=>E.people.people(s.world);
  function teammate(s,id){const person=E.people.person(s.world,id);return person?.club===s.club?person:null;}
  function changeRelation(s,id,delta){
    if(!id)return;
    const relation=s.life.relations[id]??={value:50,last:day(s),club:teammate(s,id)?.club??s.club};
    relation.value=clamp(relation.value+delta);relation.last=day(s);
  }
  const relationRank=value=>[17,35,60,78,92].filter(x=>(value??50)>=x).length;
  function change(s,effect,person){
    const l=s.life;
    for(const field of ["fame","media","board","discipline","mood","motivation","lead","loyalty","fans","chem"])
      if(effect[field])l[field]=clamp(l[field]+effect[field]);
    if(effect.rep)l.reputation=clamp(l.reputation+effect.rep);
    if(effect.trust)s.trust=clamp(s.trust+effect.trust);
    if(effect.nation)s.nationalTrust=clamp((s.nationalTrust??45)+effect.nation);
    if(effect.energy)s.energy=clamp(s.energy+effect.energy);
    if(effect.fatigue)l.fatigue=clamp(l.fatigue+effect.fatigue);
    if(effect.relationship)changeRelation(s,person,effect.relationship);
    if(effect.training)l.training="intense";
    if(effect.fans||effect.loyalty)updateLegend(s,s.club,(effect.fans||0)*.3+(effect.loyalty||0)*.25);
  }
  function hire(s,id){
    const l=ensure(s),a=collection(D.advisors,id);
    if(!a||l.retired)return "Dieser Spielerberater steht nicht zur Verfügung.";
    if(l.fame<a.fame||l.reputation<a.reputation||(s.matches||0)<a.tier*9)return "Der Berater wartet auf stärkere sportliche Referenzen.";
    if(l.advisor===id)return "Der Berater arbeitet bereits für dich.";
    if(l.advisorDay&&day(s)-l.advisorDay<28)return "Ein Beraterwechsel ist nach 28 Tagen möglich.";
    l.advisor=id;l.advisorDay=day(s);
    emit(s,"agent","Neue Zusammenarbeit",a.name+" vertritt "+s.name+" ab sofort.",day(s),nextId(s,"advisor"),a.name);
    return a.name+" vertritt dich ab sofort.";
  }
  function comforts(s){
    const selected=Object.keys(ensure(s).properties).map(id=>collection(D.goods,id)).filter(Boolean);
    return {mood:Math.min(22,selected.reduce((sum,g)=>sum+g.mood,0)),comfort:Math.min(14,selected.reduce((sum,g)=>sum+g.comfort,0)),fame:Math.min(14,selected.reduce((sum,g)=>sum+g.fame,0))};
  }
  function buy(s,id){
    const g=collection(D.goods,id),l=ensure(s);
    if(!g||l.properties[id]||l.retired)return "Dieser Kauf ist nicht verfügbar.";
    if(l.holidayUntil>day(s)&&id==="holiday")return "Dein letzter Urlaub liegt erst kurz zurück.";
    const reserve=g.price>=890?g.upkeep*3:0;
    if(s.money<g.price+reserve)return "Für Kauf und Unterhalt fehlen "+(g.price+reserve-s.money)+" €.";
    if(!F.purchase(s,id==="rental"?"rent":"goods",g.name,g.price,nextId(s,id)))return "Kauf fehlgeschlagen.";
    if(id==="holiday"){l.holidayUntil=day(s)+28;change(s,{mood:g.mood,energy:12,motivation:4});}
    else l.properties[id]={paid:g.price,since:day(s)};
    l.fame=clamp(l.fame+Math.ceil(g.fame*.32));l.mood=clamp(l.mood+g.mood*.3);
    return g.name+(id==="holiday"?" gebucht.":" gekauft.");
  }
  function sell(s,id){
    const l=ensure(s),g=collection(D.goods,id);
    if(!g||!l.properties[id]||l.retired)return "Dieser Besitz ist nicht verfügbar.";
    if(g.resell)F.append(s,"Verkauf",g.name,Math.round(l.properties[id].paid*.7),nextId(s,"sale-"+id));
    else if(id!=="rental")return "Dieser Gegenstand kann nicht verkauft werden.";
    delete l.properties[id];
    return g.name+(id==="rental"?" gekündigt.":" verkauft.");
  }
  function facilityPrice(f,lvl){return Math.round(f.price*(1+lvl*.78));}
  function upgrade(s,id){
    const l=ensure(s),f=collection(D.facilities,id),level=l.facilities[id]||0;
    if(!f||level>=3||l.retired)return "Kein weiterer Ausbau verfügbar.";
    const amount=facilityPrice(f,level),reserve=f.upkeep*(level+1)*6;
    if(s.money<amount+reserve)return "Für Ausbau und Unterhalt fehlen "+(amount+reserve-s.money)+" €.";
    if(!F.purchase(s,"facility",f.name,amount,nextId(s,"facility-"+id)))return "Ausbau fehlgeschlagen.";
    l.facilities[id]=level+1;return f.name+" auf Stufe "+(level+1)+" ausgebaut.";
  }
  function trainingBoost(s,skill){
    const l=ensure(s),levels=D.facilities.filter(f=>f.skills.includes(skill)).reduce((sum,f)=>sum+(l.facilities[f.id]||0),0);
    return Math.min(20,levels*3)+(l.training==="intense"?8:l.training==="light"?-9:0);
  }
  function recovery(s){const l=ensure(s);return (l.facilities.recovery||0)+(l.facilities.pool||0)+(l.facilities.cold||0)+Math.floor(comforts(s).comfort/5);}
  function restoreSponsorship(s){
    const l=ensure(s);
    if(l.sponsorRules===2)return;
    l.sponsorRules=2;
    for(const deal of l.sponsors){
      if("posts" in deal&&["active","renewal"].includes(deal.status))deal.strikes=0;
      delete deal.posts;delete deal.totalPosts;delete deal.postedDay;
    }
    l.events=l.events.filter(e=>e.type!=="sponsor-pressure");
    l.news=l.news.filter(n=>!/^ad-|^sponsor-warning-/.test(n.id||""));
    if(s.social?.posts)s.social.posts=s.social.posts.filter(p=>p.kind!=="sponsor"||!/^Partnerschaft mit |^Offene Sponsorenzusagen/.test(p.title));
  }
  function recoveryPlan(s,elapsed){
    const bonus=recovery(s),was=s.energy;
    if(elapsed<=0)return {energy:was,bonus,session:false};
    const natural=Math.round(clamp(was+elapsed*(19+Math.min(11,bonus*1.35))));
    const boost=D.physioEnergy[s.staff?.physio?.tier]||0;
    const session=boost>0&&natural<=77&&was<65;
    return {energy:Math.round(clamp(natural+(session?boost:0))),bonus,session};
  }
  function regenerate(s,elapsed){
    const l=ensure(s),plan=recoveryPlan(s,elapsed);
    s.energy=plan.energy;
    l.fatigue=clamp(l.fatigue-elapsed*(3.4+plan.bonus*.4));
    if(plan.session){
      const physio=s.staff.physio;
      l.fatigue=Math.max(0,l.fatigue-14);
      l.prevention=Math.max(l.prevention,8+physio.tier*4);
      if(--physio.remaining<=0)s.staff.physio=null;
    }
  }
  function isInjured(s,when=day(s)){
    const l=ensure(s);
    return !!(l.injury&&l.injury.until>when&&!(l.clearanceUntil>=when));
  }
  function injuryRisk(s,source,minutes,key){
    const l=ensure(s);
    if(l.retired||l.injury&&(l.clearanceUntil??-1)<day(s))return null;
    const age=years(s),base=source==="match"?.011*minutes/90:.0035,fit=(100-s.energy)*.0004,
      fatigue=l.fatigue*.00033,ageRisk=Math.max(0,age-29)*.0015,history=l.injuries.filter(i=>day(s)-i.start<550).length*.004,
      intensity=source==="training"&&l.training==="intense"?.018:source==="training"&&l.training==="light"?-.004:0;
    const risk=clamp((base+fit+fatigue+ageRisk+history+intensity)*(1-Math.min(.45,l.prevention/150+recovery(s)*.022))+(l.clearanceUntil>=day(s)?.24:0),.001,.4);
    const r=rnd(s,key);
    if(r()>risk)return null;
    const list=D.injuries,total=list.reduce((n,x)=>n+x.weight,0);
    let pick=r()*total;const kind=list.find(x=>(pick-=x.weight)<0)||list[0];
    const duration=Math.round(kind.min+r()*(kind.max-kind.min)),old=l.injury;
    if(globalThis.StartelfPerformance){
      const R=globalThis.StartelfPerformance,role=globalThis.StartelfFootball?.playable[s.position]||"ST";
      const d=R.ownState(s);
      d.injuryPeak=R.current(s,physical(s),role).overall;
      d.confidence=Math.max(12,d.confidence-5-kind.severity*7);
    }
    l.injury={id:kind.id,name:kind.name,severity:kind.severity,start:day(s),until:day(s)+duration,original:duration,reduced:0,cause:old?"Rückfall":source==="match"?"Spielbelastung":"Training"};
    l.clearanceUntil=-1;
    s.injuryUntil=l.injury.until;l.injuries.push({...l.injury});l.injuries=l.injuries.slice(-45);
    if(l.insurance)F.append(s,"Erstattung","Versicherungsleistung",Math.min(600,duration*3),"injury-cover-"+key);
    emit(s,"club",old?"Rückschlag nach dem Comeback":"Verletzungsmeldung",s.name+" fällt wegen "+kind.name+" voraussichtlich "+duration+" Tage aus.",day(s),"injury-"+key);
    return l.injury;
  }
  function training(s,key){
    const l=ensure(s);
    l.fatigue=clamp(l.fatigue+(l.training==="intense"?15:l.training==="light"?5:9));
    if(l.training==="light")s.energy=clamp(s.energy+3);
    if(l.training==="intense")s.energy=clamp(s.energy-5);
    return injuryRisk(s,"training",0,key);
  }
  function rehab(s,id){
    const l=ensure(s),x=collection(D.specialists,id),i=l.injury;
    if(!x||l.retired||l.rehabDay===day(s))return "Heute steht keine weitere Behandlung zur Verfügung.";
    if(!i&&!x.price)return "Du brauchst zurzeit keine Behandlung beim Vereinsarzt.";
    if(!F.purchase(s,"rehab",x.name,x.price,nextId(s,"rehab")))return "Diese Behandlung kannst du dir derzeit nicht leisten.";
    l.rehabDay=day(s);l.prevention=Math.max(l.prevention,x.prevention);
    s.energy=clamp(s.energy+Math.round(x.quality/10));l.fatigue=clamp(l.fatigue-12);
    if(!i)return "Behandlung abgeschlossen. Dein Verletzungsrisiko ist vorübergehend reduziert.";
    const reduction=Math.max(0,Math.min(x.days+Math.floor(recovery(s)/3),Math.floor(i.original*.21)-i.reduced,i.until-day(s)-1));
    i.until-=reduction;i.reduced+=reduction;s.injuryUntil=i.until;
    return "Behandlung abgeschlossen. "+(reduction?reduction+" Tage Ausfallzeit eingespart.":"Die Rehabilitation läuft weiter.");
  }
  function comeback(s){
    const l=ensure(s),i=l.injury;
    if(!i||i.severity>1||i.until-day(s)>Math.min(6,Math.ceil(i.original*.37))||l.clearanceUntil>=day(s))return "Momentan ist noch kein vorzeitiges Comeback möglich.";
    l.clearanceUntil=i.until;s.injuryUntil=0;
    return "Du bist vorzeitig einsatzbereit. Bei Belastung besteht ein erhöhtes Rückfallrisiko.";
  }
  function phase(s,overall){
    const l=ensure(s),titles=Object.keys(l.titles).length;
    if(titles>=9&&((s.matches||0)>=340||l.personalAwards.length>=4)&&l.reputation>=78)return 4;
    if(overall>=81&&l.fame>=70&&l.reputation>=65)return 3;
    if(overall>=65&&(s.matches||0)>=45&&l.reputation>=30)return 2;
    if((s.matches||0)>=9||overall>=52&&l.fame>=13)return 1;
    return 0;
  }
  function role(s,overall){
    const l=ensure(s),c=E.rating(s.world,s.club),tenure=day(s)-l.clubSince,mp=(s.matches||0),a=years(s),diff=overall-c;
    if(s.freeAgent||a<17&&mp<4)return 0;
    if(s.trust<38||diff<-20)return 1;
    if(s.trust<60||diff<-10)return 2;
    if(s.trust<75||diff<-4)return 3;
    if(s.trust<84||mp<45)return 4;
    if(s.trust<89||mp<82||l.lead<44)return 5;
    if(a<22||tenure<300||l.chem<61||l.lead<60)return 6;
    if(a<24||tenure<620||l.chem<72||l.lead<73||s.trust<95)return 7;
    return 8;
  }
  function interview(s,context,subject,key){
    const l=ensure(s),questions=D.questions[context];
    if(!questions||l.interviews.some(x=>x.id===key))return;
    l.interviews.push({id:key,context,subject,day:day(s),prompt:questions[E.hash(key)%questions.length],answer:null});
    if(l.interviews.length>35)l.interviews.shift();
  }
  function answerInterview(s,id,answer){
    const l=ensure(s),q=l.interviews.find(x=>x.id===id),a=D.answers[answer];
    if(!q||!a||q.answer!==null||l.retired)return false;
    q.answer=answer;change(s,a[2]);
    emit(s,"news","Interview · "+q.subject,s.name+": „"+a[1]+"“",day(s),"interview-"+id,"STARTELF Sport");
    return true;
  }
  function situation(s,m){
    const l=ensure(s),f=m.fixture,c=E.leagueFor(s.world,s.club),opp=E.teams[m.rival],home=E.teams[s.club],
      table=c&&E.rank(c),p=table?.findIndex(x=>x.id===s.club),q=table?.findIndex(x=>x.id===m.rival);
    const derby=!m.tournament&&opp&&home&&opp.id!==home.id&&opp.country===home.country&&
      (home.city&&home.city===opp.city||derbyPairs.some(([a,b])=>a.test(home.name)&&b.test(opp.name)||b.test(home.name)&&a.test(opp.name)));
    const rival=l.rivals.find(x=>E.people.person(s.world,x.id)?.club===m.rival&&m.rival!==s.club);
    const flags=[
      [f?.isFinal||m.finalStage,"Finale"],[m.tournament&&f?.phase==="ko"&&f.roundSize===4,"Halbfinale"],
      [l.farewell&&l.farewell.club===s.club&&!m.tournament,"Abschiedsspiel"],[m.kind==="national"&&(!f?.age&&s.caps===0||f?.age&&s.youthCaps===0),"Nationalmannschaftsdebüt"],
      [derby,"Derby"],[rival,"Duell gegen deinen Rivalen"],[!m.tournament&&s.history.some(x=>x.from===m.rival),"Spiel gegen deinen früheren Verein"],
      [!m.tournament&&c&&c.round>=c.rounds.length-3&&p<3&&q<5,E.specs[c.key]?.tier===1?"Meisterschaftsentscheidung":"Aufstiegsspiel"],
      [!m.tournament&&c&&c.round>=c.rounds.length-3&&p>table.length-5,"Abstiegskampf"],
      [m.tournament&&m.kind==="cup"&&!l.firstInternational&&C.map[f?.key]?.type==="club"&&!C.map[f?.key]?.domestic&&f?.key!=="efl","Erster internationaler Einsatz"],
    ];
    const tags=flags.filter(([ok])=>ok).map(([,name])=>name);
    return {title:tags[0]||"",tags,pressure:tags.length?Math.min(8,3+tags.length*2):0,captain:l.role===8&&m.starter&&m.kind!=="national"};
  }
  function startMatch(s,m){
    m.life=situation(s,m);
    if(m.life.title)emit(s,"club",m.life.title,clubName(s.club)+" bereitet sich auf "+m.competition+" vor.",day(s),"build-up-"+fixtureId(m));
    return m.life;
  }
  function fixtureId(m){const f=m.fixture;return f?.id||[f?.key,f?.year,f?.round,f?.day,m.club,m.kind].join(":");}
  function record(s,m,overall){
    const l=ensure(s),f=m.fixture;if(!f)return false;
    const id=fixtureId(m),minutes=m.minutes??0;
    if(l.settled.includes(id))return false;
    l.settled.push(id);if(l.settled.length>380)l.settled.shift();
    const won=m.finalResult?.won??m.home>m.away,goals=m.goals||0,assists=m.assists||0;
    const nation=m.kind==="national",youth=m.kind==="youth"||nation&&!!f.age,title=m.life?.title;
    F.matchBonus(s,m,id);if(!youth)F.sponsorAppearance(s,minutes,goals,id);
    if(minutes){
      const perf=(m.rating||6)-6,impact=goals*1.5+assists+Math.max(0,perf);
      l.fame=clamp(l.fame+(youth?.14:.24)*(1+impact)+(title?.23:0)+(nation?.32:0));
      l.reputation=clamp(l.reputation+(youth?.07:.19)*(1+impact)+(title?.16:0));
      l.lead=clamp(l.lead+Math.max(0,perf)*.17+(m.life?.captain?.35:.07));
      l.chem=clamp(l.chem+(won?.6:-.14)+assists*.45);
      l.mood=clamp(l.mood+(won?.8:-1.2)+Math.min(4,impact));l.fatigue=clamp(l.fatigue+minutes*(.26+(60-physical(s).stamina)*.0011)+m.scenes.length);
      if(!nation&&!youth){
        const x=legend(s,m.club);x.mp++;x.g+=goals;x.a+=assists;if(m.finalStage)x.finals++;
        if(title==="Derby"&&won)x.derbies++;
        if(x.rank>=4)x.shirtSales+=Math.round((1+goals*3+assists)*x.rank*9);
        updateLegend(s,m.club,.37+goals*.76+assists*.45+(won?.25:0)+(title&&won?1.5:0));
        for(const p of E.people.squad(s.world,m.club).slice(0,15))changeRelation(s,p.id,(won?.24:.08)+assists*.16+perf*.08);
        if(m.passPartner)changeRelation(s,m.passPartner,assists?2.2:.55);
        if(m.life?.tags.includes("Erster internationaler Einsatz"))l.firstInternational=true;
      }
      const injury=injuryRisk(s,"match",minutes,"match-"+id);
      if(injury){m.injuryNotice=injury.name;queueEvent(s,"injury-crisis",null,injury.name);}
      A.record(s,m,overall,youth);
      const context=m.finalStage?(won?"finalWin":"finalLoss"):title==="Nationalmannschaftsdebüt"?"national":
        m.rating>=8.25||goals+assists>=3?"exceptional":title?(won?"win":m.home<m.away?"loss":null):
        (s.badStreak||0)>=3?"loss":null;
      if(context)interview(s,context,m.competition,id);
      if(goals>(l.records.goalsMatch||0))l.records.goalsMatch=goals;
      if(assists>(l.records.assistsMatch||0))l.records.assistsMatch=assists;
      if(m.rating>(l.records.rating||0))l.records.rating=m.rating;
    }
    linkRivals(s,m,overall);
    const prev=l.role;l.role=role(s,overall);
    if(l.role>prev&&l.role>=6)emit(s,"coach","Neue Verantwortung",clubName(s.club)+" setzt auf "+s.name+" als "+D.roles[l.role]+".",day(s),"role-"+l.role+"-"+l.clubSince);
    if(title==="Abschiedsspiel")l.farewell.played=true;
    if(m.life?.tags?.includes("Derby"))queueEvent(s,"derby-reaction");
    if(m.kind==="national"&&m.life?.tags?.includes("Nationalmannschaftsdebüt"))queueEvent(s,"callup",null,m.competition);
    if(minutes&&m.rating<5.7&&s.badStreak>=2)queueEvent(s,"criticism");
    if(minutes>0&&(l.records.goalsMatch||0)>=4&&goals===(l.records.goalsMatch||0))queueEvent(s,"milestone");
    return true;
  }
  function linkRivals(s,m,overall){
    const l=ensure(s),f=m.fixture;if(!f)return;
    const rival=rnd(s,fixtureId(m)+":rival");
    if(m.minutes<1&&rival()>.24)return;
    const squad=E.people.squad(s.world,m.rival===s.club?s.club:m.rival),
      candidates=squad.filter(p=>Math.abs(p.rating-overall)<17&&p.position===(globalThis.StartelfFootball?.roles[globalThis.StartelfFootball.playable[s.position]]?.[0]||"MF"));
    const person=candidates[Math.floor(rival()*candidates.length)];
    if(!person?.id)return;
    const existing=l.rivals.find(x=>x.id===person.id);
    if(existing){existing.meetings++;existing.last=day(s);existing.points+=1+(m.goals||0);}
    else if(l.rivals.length<10&&(m.minutes||0)>0&&(m.life?.title||rival()<.13))
      l.rivals.push({id:person.id,reason:m.life?.title||"Konkurrenz um Spielzeit und Platzierungen",points:8,meetings:1,since:day(s),last:day(s)});
    if(existing&&existing.meetings%3===0)emit(s,"rival","Rivalen im Vergleich",s.name+" und "+person.name+" treffen zum "+existing.meetings+". Mal aufeinander.",day(s),"rival-"+person.id+"-"+existing.meetings,person.name);
  }
  function queueEvent(s,id,person=null,context=""){
    const l=ensure(s),row=collection(D.events,id),offset=l.eventUses[id]||0;
    if(!row||day(s)-(l.eventDays[id]??-10000)<55||l.events.filter(x=>x.answer===null).length>=4)return;
    const variant=(E.hash(s.name+":"+id)+offset*5)%16;
    const e={id:id+"-"+day(s),type:id,day:day(s),variant,person,context,answer:null};
    l.events.push(e);l.eventUses[id]=offset+1;l.eventDays[id]=day(s);
    l.events=l.events.filter((x,i,rows)=>x.answer===null||i>=rows.length-45);
    const source={agent:"agent",sponsor:"sponsor",friction:"teammate",fans:"fan",scout:"nation",callup:"nation",criticism:"coach",position:"coach",rumours:"news"}[id]||"club";
    emit(s,source,row.title,context||row.body,day(s),"career-event-"+e.id);
  }
  const effectsLabels={
    trust:"Trainervertrauen",motivation:"Motivation",lead:"Führung",fame:"Bekanntheit",media:"Medienreputation",
    board:"Vertrauen der Vereinsführung",discipline:"Disziplin",mood:"Zufriedenheit",loyalty:"Vereinstreue",
    fans:"Fanbeliebtheit",chem:"Mannschaftschemie",rep:"Reputation",nation:"Nationaltrainervertrauen",
    energy:"Energie",relationship:"Beziehung zum Mitspieler",fatigue:"Ermüdung",
  };
  const indirect={seek:"Dein Berater prüft mögliche Vereinsangebote.",renew:"Der Verein prüft eine mögliche Vertragsverlängerung.",
    contract:"Du kannst das aktuell verfügbare Vertragsangebot prüfen.",sponsors:"Sponsorenangebote werden angezeigt, sofern verfügbar.",
    medical:"Du kannst die medizinischen Optionen prüfen.",rehab:"Die Reha hängt von deiner Verletzung und dem Termin ab.",
    interview:"Ein Interview kann eröffnet werden, wenn das Angebot weiter gültig ist.",post:"Deine Reaktion erscheint im Social Feed."};
  function eventValues(s,e){
    const l=s.life;
    return Object.fromEntries(Object.keys(effectsLabels).map(key=>[key,key==="trust"?s.trust:key==="energy"?s.energy:key==="nation"?(s.nationalTrust??45):
      key==="relationship"?(e.person?l.relations[e.person]?.value??50:null):key==="rep"?l.reputation:l[key]]));
  }
  const impactNumber=x=>Number(x.toFixed(2));
  function consequence(before,after,key,full){
    const delta=impactNumber(after-before),positive=key==="fatigue"?delta<0:delta>0;
    const sign=delta>0?"+":delta<0?"−":"";
    const text=sign+Math.abs(delta).toLocaleString("de-AT");
    return {label:effectsLabels[key],value:full?impactNumber(before)+" → "+impactNumber(after)+" ("+text+")":text,tone:delta===0?"neutral":positive?"positive":"negative"};
  }
  function eventPreview(s,e,index){
    const model=collection(D.events,e.type),effect=model?.choices[index]?.[1]||{},before=eventValues(s,e);
    if(["target","return","rumours"].includes(e.type)&&!s.offer)return [{label:"Das ursprüngliche Angebot ist nicht mehr verfügbar.",tone:"conditional"}];
    const entries=[];
    for(const [key,value] of Object.entries(effect)){
      if(Number.isFinite(before[key]))entries.push(consequence(before[key],clamp(before[key]+value),key,false));
      else if(indirect[key])entries.push({label:indirect[key],tone:key==="post"?"neutral":"conditional"});
      else if(key==="training")entries.push({label:"Trainingsintensität",value:"Intensiv",tone:"neutral"});
      else if(key==="position")entries.push({label:"Neue Spielposition",value:["Stürmer","Spielmacher","Sechser"][(s.position+1)%3],tone:"neutral"});
      else if(key==="relationship")entries.push({label:"Die Beziehung ist nur bei einem beteiligten Mitspieler betroffen.",tone:"conditional"});
    }
    return entries;
  }
  function eventResult(s,e,before,previousChoice,previousTraining,previousInjury){
    const after=eventValues(s,e),model=collection(D.events,e.type),choice=model?.choices[e.answer];
    if(!choice)return {choice:"Das Angebot ist nicht mehr verfügbar.",changes:[],reaction:"Die Vereinsführung hat die Verhandlung bereits beendet."};
    const effect=choice[1];
    const changes=Object.keys(after).filter(k=>Number.isFinite(before[k])&&Number.isFinite(after[k])&&Math.abs(after[k]-before[k])>=.005)
      .map(k=>consequence(before[k],after[k],k,true));
    if(previousChoice!==s.position)changes.push({label:"Spielposition",value:["Stürmer","Spielmacher","Sechser"][s.position],tone:"neutral"});
    if(previousTraining!==s.life.training)changes.push({label:"Trainingsintensität",value:"Intensiv",tone:"neutral"});
    if(Number.isFinite(previousInjury)&&Number.isFinite(s.life.injury?.until)&&previousInjury!==s.life.injury.until)
      changes.push({label:"Ausfallzeit",value:"−"+(previousInjury-s.life.injury.until)+" Spieltage",tone:"positive"});
    const reaction=effect.seek?"Dein Berater prüft den Transfermarkt und meldet sich, falls ein Angebot zustande kommt.":
      effect.renew?"Deine Anfrage geht an die Vereinsführung.":
      effect.trust>0?"Dein Trainer nimmt deine Antwort positiv auf und hält sie für die weitere Planung fest.":
      effect.trust<0?"Dein Trainer hat deine Haltung zur Kenntnis genommen. Das Gespräch wirkt sich auf sein Vertrauen aus.":
      effect.relationship?"Der beteiligte Mitspieler hat deine Antwort zur Kenntnis genommen.":
      effect.rehab?"Das medizinische Team hat deine Entscheidung zur Reha aufgenommen.":
      effect.sponsors?"Die Sponsoring-Abteilung stellt dir verfügbare Angebote zusammen.":
      effect.fans?"Deine Reaktion ist im Vereinsumfeld angekommen und beeinflusst den Rückhalt der Fans.":
      "Die Beteiligten haben deine Entscheidung aufgenommen. Die Auswirkungen stehen in deiner Karriereakte.";
    return {choice:choice[0],changes,reaction};
  }
  function answerEvent(s,id,index){
    const l=ensure(s),e=l.events.find(x=>x.id===id),row=collection(D.events,e?.type);
    if(!e||!row?.choices[index]||e.answer!==null||l.retired)return null;
    const values=eventValues(s,e),previousChoice=s.position,previousTraining=l.training,previousInjury=l.injury?.until;
    if((e.type==="target"||e.type==="return"||e.type==="rumours")&&!s.offer){e.answer=-1;e.result=eventResult(s,e,values,previousChoice,previousTraining,previousInjury);return {};}
    e.answer=index;const effect=row.choices[index][1];change(s,effect,e.person);
    if(effect.position){
      s.preferredPosition??=s.position;
      const alternates=[1,3,3,2,1,1,4,5,2];
      s.position=alternates[s.position]??1;l.positionTrial=true;
    }
    if(effect.interview&&s.offer)interview(s,"rumour",clubName(s.offer.id),"press-"+e.id);
    if(effect.post)emit(s,"news",row.title,s.name+": „"+row.choices[index][0]+".“",day(s),"response-"+e.id,s.name);
    const treatment=effect.rehab?rehab(s,"club-medicine"):null;
    e.result=eventResult(s,e,values,previousChoice,previousTraining,previousInjury);
    if(treatment)e.result.reaction=treatment;
    e.resolved=day(s);
    return effect;
  }
  function contextual(s,overall,context){
    const l=ensure(s),r=rnd(s,"event-"+day(s));
    if(l.retired)return;
    const peers=Object.entries(l.relations).filter(([id])=>teammate(s,id));
    const friend=peers.find(([,p])=>p.value>=74),conflict=peers.find(([,p])=>p.value<=31);
    const team=E.people.squad(s.world,s.club),injured=team.find(p=>p.injuryUntil>day(s)&&p.position===(globalThis.StartelfFootball?.roles[globalThis.StartelfFootball.playable[s.position]]?.[0]||"MF"));
    const old=s.offer&&s.history.some(h=>h.from===s.offer.id);
    const candidates=[
      [l.injury,"rehab"],[overall>=40&&s.noPlay>=4&&!l.injury,"minutes"],[s.offer&&old,"return",null,clubName(s.offer?.id)],
      [s.offer&&E.rating(s.world,s.offer.id)>=78,"target",null,clubName(s.offer?.id)],[s.offer,"rumours",null,clubName(s.offer?.id)],
      [conflict,"friction",conflict?.[0],teammate(s,conflict?.[0])?.name],[s.badStreak>=3,"criticism"],[s.form>=81,"praise"],
      [F.eligibleSponsors(s,overall).length,"sponsor"],[D.advisors[l.advisor]&&day(s)-l.advisorDay>30,"agent",null,D.advisors[l.advisor]?.name],
      [s.noPlay>=4&&l.fans>=65&&!l.injury,"fans"],[injured,"injured-rival",injured?.id,injured?.name],
      [s.matches>=6&&overall>=55&&s.form>=72,"scout"],[s.matches>=12&&l.reputation>=12,"charity"],
      [!s.freeAgent&&s.contractEnd-day(s)<115,"contract"],[l.mood<47,"private"],[friend,"friend",friend?.[0],teammate(s,friend?.[0])?.name],
      [s.badStreak>=3&&l.role<8,"captain"],[l.coachChanged>=day(s)-35&&!l.positionTrial&&s.trust>=55,"position"],
      [l.role>=4&&s.trust>=76,"board"],[context?.type==="nation","callup",null,context?.name],
      [l.events.some(x=>x.type==="criticism"&&x.answer===0&&day(s)-x.day>=10&&day(s)-x.day<=40)&&s.form>=72,"training-followup"],
      [years(s)>=25&&s.money<0&&!l.injury,"private"],[overall>=72&&E.rating(s.world,s.club)>=78&&(s.matches%25===0||l.role>=7),"milestone"],
    ];
    const eligible=candidates.filter(([ok,id])=>ok&&day(s)-(l.eventDays[id]??-10000)>=55);
    if(eligible.length)queueEvent(s,...eligible[Math.floor(r()*eligible.length)].slice(1));
  }
  function advance(s,overall){
    const l=ensure(s),to=day(s),from=Math.min(l.day,to);
    restoreSponsorship(s);
    if(l.retired||to===from)return;
    F.advance(s,from,to,reporter(s));
    const elapsed=to-from;l.day=to;
    l.prevention=Math.max(0,l.prevention-elapsed*.27);
    regenerate(s,elapsed);
    if(l.injury&&l.injury.until<=to){
      emit(s,"club","Zurück im Mannschaftstraining",s.name+" hat die Rehabilitation abgeschlossen.",l.injury.until,"fit-"+l.injury.start);
      const peak=s.performanceRating?.injuryPeak??overall;
      globalThis.StartelfPerformance?.returnFromInjury(s,l.injury,peak);
      l.injury=null;s.injuryUntil=0;l.clearanceUntil=-1;
    }
    if(l.injury&&(l.clearanceUntil??-1)<to)s.injuryUntil=l.injury.until;
    if(iso(from).slice(0,7)!==iso(to).slice(0,7)){
      const perks=comforts(s);l.mood=clamp(l.mood+perks.mood*.14-1.6);l.fame=clamp(l.fame+perks.fame*.13);
      l.lead=clamp(l.lead+((s.matches||0)>16?.48:.12));
      const age=years(s),date=new Date(to*86400000);
      if(date.getUTCMonth()%3===0&&age>=30){
        l.physicalDecline=clamp((l.physicalDecline||0)+(age-29)*.19,0,31);
        l.experience=clamp((l.experience||0)+.33,0,12);
      }
    }
    const coach=E.people.coach(s.world,s.club);
    const id=coach?.id??coach?.name;
    if(l.coach&&id&&l.coach!==id){
      l.coachChanged=to;l.positionTrial=false;s.position=s.preferredPosition??s.position;s.trust=clamp(Math.round(s.trust*.7+14+(coach.youth??50)*.07));
      emit(s,"coach","Trainerwechsel",coach.name+" übernimmt "+clubName(s.club)+". Bevorzugte Formation "+coach.formation+".",to,"coach-"+id+"-"+s.club+"-"+to,coach.name);
    }
    l.coach=id;
    if(Math.floor(from/10)!==Math.floor(to/10)){
      contextual(s,overall);
      const leader=Object.values(E.leagueFor(s.world,s.club)?.scorers||{}).filter(x=>x.id!=="player"&&x.g>=5&&Math.abs(x.g-(s.goals||0))<7).sort((a,b)=>b.g-a.g)[0];
      if(leader&&l.rivals.length<10&&!l.rivals.some(x=>x.id===leader.id))l.rivals.push({
        id:leader.id,reason:"Duell in der Torjägerliste",points:8,meetings:0,since:to,last:to,
      });
      for(const rival of l.rivals){
        const person=E.people.person(s.world,rival.id);
        if(!person)continue;
        rival.profile=person;
        const transfers=people(s).transfers.filter(t=>t.id===rival.id);
        rival.transfers=[...new Map([...transfers,...(rival.transfers||[])].map(x=>[x.day+":"+x.to,x])).values()].slice(0,32);
        if(Math.floor(from/100)!==Math.floor(to/100)){
          rival.timeline??=[];
          rival.timeline.push({day:to,rating:person.rating,club:person.club,g:person.goals,a:person.assists});
        }
      }
    }
    A.advance(s,reporter(s),(...args)=>interview(s,...args));
  }
  function clubChanged(s,o,old){
    const l=ensure(s);
    F.sign(s,o,old,reporter(s));
    if(old!==s.club){
      l.chem=50;l.trustChange=day(s);l.role=0;l.coach=null;l.farewell=null;
      interview(s,"signing",clubName(s.club),"signing-"+o.key);
    }
  }
  function teamAction(s,type,person){
    const l=ensure(s);if(l.retired||l.teamActionDay===day(s))return "Heute ist bereits eine Mannschaftsaktivität erledigt.";
    const commands={motivate:{chem:4,lead:2},support:{chem:2,relationship:7},mediate:{chem:4,relationship:9,lead:2},coach:{trust:4,lead:2},press:{media:3,chem:3},together:{mood:3,chem:1,relationship:5,energy:-4}};
    if(!commands[type]||type!=="together"&&l.role<7||["support","mediate","together"].includes(type)&&!teammate(s,person))return "Diese Aktion ist derzeit nicht verfügbar.";
    l.teamActionDay=day(s);change(s,commands[type],person);
    if(type==="press")emit(s,"coach","Stimme der Mannschaft",s.name+" hat die Mannschaft bei einem Pressetermin vertreten.",day(s),"leader-press-"+day(s));
    return "Mannschaftsaktivität abgeschlossen.";
  }
  function retire(s,overall,market){
    const l=ensure(s);if(l.retired)return l.retired;
    if((s.matches||0)+(s.youthMatches||0)<5)return null;
    const clubs=[...new Set([s.club,...s.history.flatMap(x=>[x.club,x.from])].filter(Number.isInteger))].map(id=>({id,name:clubName(id),rank:l.legends[id]?.rank||0}));
    l.retired={id:l.id,name:s.name,day:day(s),age:Math.floor(years(s)),overall,market,
      matches:s.matches,goals:s.goals,assists:s.assists,caps:s.caps,nationalGoals:s.internationalGoals,nationalAssists:s.nationalAssists,
      income:s.income,assets:F.net(s),clubs,trophies:s.awards.filter(x=>/^cup:|^league:/.test(x.key)),awards:l.personalAwards.slice(),
      records:{...l.records},ratingRecords:s.performanceRating?.records??null,farewell:!!l.farewell?.played,score:Math.round(overall*.42+l.reputation*.27+l.fame*.12+Math.min(19,(s.matches||0)*.036+Object.keys(l.titles).length*.9)),
    };
    if(F.contract(s))F.contract(s).active=false;
    s.offer=false;
    emit(s,"club","Abschied vom Profifußball",s.name+" beendet seine Karriere nach "+(s.matches||0)+" Profispielen.",day(s),"retired-"+l.id);
    return l.retired;
  }
  return {D,F,A,ensure,emit,reporter,nextId,legend,title,people,teammate,relationRank,change,hire,comforts,buy,sell,facilityPrice,upgrade,
    trainingBoost,recovery,recoveryPlan,restoreSponsorship,physical,isInjured,training,rehab,comeback,phase,role,interview,answerInterview,situation,startMatch,fixtureId,record,
    queueEvent,answerEvent,eventPreview,contextual,advance,clubChanged,teamAction,retire};
};
