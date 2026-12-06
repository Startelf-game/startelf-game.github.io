/* Shared match-based development for the career player and simulated squads. */
"use strict";
globalThis.StartelfPerformance=(()=>{
  const names={
    finishing:"Abschluss",power:"Schusskraft",accuracy:"Schussgenauigkeit",passing:"Passgenauigkeit",
    vision:"Spielübersicht",technique:"Technik",dribbling:"Dribbling",control:"Ballkontrolle",
    pace:"Geschwindigkeit",acceleration:"Beschleunigung",stamina:"Ausdauer",agility:"Beweglichkeit",
    reaction:"Reaktionsfähigkeit",tackling:"Zweikampfstärke",heading:"Kopfballspiel",positioning:"Stellungsspiel",
    decision:"Entscheidungsfähigkeit",composure:"Kaltschnäuzigkeit",creativity:"Kreativität",crossing:"Flanken",
    penalties:"Elfmeter",free:"Freistöße",corners:"Eckbälle",keeping:"Torwartspiel",recovery:"Regeneration",leadership:"Führung",
  };
  const labels=["Katastrophale Form","Sehr schlechte Form","Schlechte Form","Schwankende Form","Normale Form","Gute Form","Sehr gute Form","Hervorragende Form","Weltklasseform","Form seines Lebens"];
  const athletic=new Set(["pace","acceleration","stamina","agility","reaction","control"]);
  const roles={
    ST:["finishing","accuracy","power","composure","heading"],AM:["passing","vision","decision","creativity","technique"],
    CM:["passing","vision","decision","stamina","control"],DM:["tackling","positioning","passing","decision","stamina"],
    LW:["pace","acceleration","crossing","dribbling","control"],RW:["pace","acceleration","crossing","dribbling","control"],
    LB:["tackling","positioning","pace","stamina","crossing"],RB:["tackling","positioning","pace","stamina","crossing"],
    CB:["tackling","positioning","heading","reaction","decision"],GK:["keeping","reaction","positioning","agility","decision"],
  };
  const outfield=Object.keys(names).filter(k=>k!=="keeping");
  const keeper=["keeping","reaction","positioning","agility","decision","pace","control","passing","composure","stamina","leadership"];
  const clamp=(n,min=1,max=99)=>Math.min(max,Math.max(min,n));
  const integer=n=>Math.round(clamp(n));
  const minutes=n=>clamp((Number(n)||0)/76,0,1);
  function weightedMean(values,role){
    const focus=roles[role]||roles.CM,fields=role==="GK"?keeper:outfield;
    let points=0,weight=0;
    for(const key of fields){
      const w=focus.includes(key)?2:1;
      points+=(values[key]??50)*w;weight+=w;
    }
    return points/weight;
  }
  const overall=(values,role)=>integer(weightedMean(values,role));
  function baseCrew(raw,level){
    return {...raw,acceleration:raw.pace,stamina:(raw.pace+raw.positioning)/2,agility:(raw.control+raw.pace)/2,
      reaction:(raw.decision+(raw.keeping>level?raw.keeping:raw.composure))/2,recovery:level,leadership:level};
  }
  function basePlayer(s,physical){
    const [shoot,pass,position]=s.stats,dribble=s.dribbling??(shoot+pass+position)/3;
    const [free,penalties,corners]=s.standards||[45,50,45];
    const attributes={...physical,finishing:shoot,accuracy:shoot*.78+physical.technique*.22,power:shoot*.7+physical.stamina*.3,
      passing:pass,dribbling:dribble,control:(physical.technique+dribble)/2,tackling:position*.88+physical.stamina*.12,
      heading:position*.36+shoot*.37+physical.stamina*.27+(Number(s.meta?.height||175)-175)*.19,
      creativity:physical.vision*.61+pass*.39,crossing:pass*.78+corners*.22,composure:shoot*.45+physical.decision*.55,
      reaction:physical.agility*.64+physical.decision*.36,keeping:25,free,penalties,corners};
    for(const key of Object.keys(names))attributes[key]=integer(attributes[key]??50);
    return attributes;
  }
  function shift(attrs,role,target){
    target=clamp(target);
    const current=weightedMean(attrs,role),up=target>=current;
    const headroom=up?99-current:current-1;
    const mix=headroom>0?Math.abs(target-current)/headroom:0;
    const result={};
    for(const key of Object.keys(names)){
      const n=clamp(attrs[key]??50);
      result[key]=integer(n+(up?99-n:1-n)*mix);
    }
    return result;
  }
  function summarize(rows,crew=false){
    let five=0,ten=0,weight5=0,weight10=0,context=0;
    let elite=0,good=0,weak=0,previousWeighted=0,hat=0,assists=0;
    const n=rows.length;
    for(let i=n-1;i>=Math.max(0,n-10);i--){
      const row=rows[i],w=minutes(crew?row[3]:row[2]),note=crew?row[4]:row[1],offset=n-i;
      ten+=note*w;weight10+=w;
      if(offset<=5){
        five+=note*w;weight5+=w;context+=((crew?row[7]:row[3])||0)*w;
        hat+=(crew?row[1]:row[4])>=3&&w>=.45?1:0;assists+=((crew?row[2]:row[5])||0);
      }
      if(w<.45)continue;
      if(note>=90&&elite===previousWeighted)elite++;
      if(note>=80&&good===previousWeighted)good++;
      if(note<61&&weak===previousWeighted)weak++;
      previousWeighted++;
    }
    if(weight5)five/=weight5;
    if(weight10)ten/=weight10;
    if(weight5)context/=weight5;
    return {five,ten,weight5,weight10,context,elite,good,weak,star:hat>=2||assists>=7?1:0};
  }
  function playerLevel(base,summary,confidence=50,stability=0){
    const {five,ten,weight5,elite,weak,star,context}=summary;
    if(weight5===0)return base;
    const focus=elite>=5||weak>=5?.98:.90;
    const adoption=Math.pow(clamp(weight5/5,0,1),.83);
    const support=clamp((confidence-50)*.017+context+star*.65,-1.7,1.7);
    const target=five*focus+ten*(1-focus)+support;
    const buffer=target<base?stability*.013:0;
    return clamp(base+(target-base)*adoption*(1-buffer));
  }
  function crewLevel(base,previous,stats){
    if(stats.weight5<.2)return base;
    const note=stats.five*.87+stats.ten*.13;
    const anchor=(note-61)*.71;
    const breakthrough=note>73?(note-73)*.51:0;
    const dip=note<57?(note-57)*.95:0;
    const expectation=Math.max(0,base-84)*clamp((76-note)/18,0,1.1)*.52;
    const target=base+(anchor+breakthrough+dip-expectation+stats.context*.44+stats.star*1.7)*Math.min(1,stats.weight5/3.2);
    return Math.round(clamp(previous+(clamp(target)-previous)*.31)*10)/10;
  }
  function form(stats){
    if(stats.weight5<.42)return 4;
    if(stats.elite>=5||stats.good>=10&&stats.ten>=86)return 9;
    if(stats.elite>=3||stats.five>=87)return 8;
    if(stats.five>=81)return 7;
    if(stats.five>=75)return 6;
    if(stats.five>=69)return 5;
    if(stats.five>=61&&Math.abs(stats.five-stats.ten)>=5)return 3;
    if(stats.five>=60)return 4;
    if(stats.five>=53)return 2;
    if(stats.five>=46)return 1;
    return 0;
  }
  function health(injury,comeback,energy,fatigue){
    const strain=Math.max(0,61-(energy??100))*.075+Math.max(0,(fatigue||0)-70)*.035;
    const severity=injury?.severity||0;
    const hit=injury?[2,8,15,23,26,28][Math.min(5,severity)]:Math.max(0,comeback?.impact||0);
    return {hit,strain};
  }
  function effective(base,role,level,conditions={},emphasis={}){
    const {hit,strain}=health(conditions.injury,conditions.comeback,conditions.energy,conditions.fatigue);
    const tuned={};
    for(const key of Object.keys(names))tuned[key]=clamp((base[key]??50)+(emphasis[key]||0));
    const shifted=shift(tuned,role,level);
    for(const key of Object.keys(shifted)){
      const extra=athletic.has(key)?1.11:key==="leadership"?.69:.96;
      shifted[key]=integer(shifted[key]-hit*extra-strain*(athletic.has(key)?1.2:.67));
    }
    return shifted;
  }
  function ownState(s){
    return s.performanceRating??={version:1,recent:[],history:[],seasons:{},records:{bestAttributes:{},count90:0,count100:0},confidence:50,stability:0,last:null};
  }
  function current(s,physical,role){
    const d=s.performanceRating,base=basePlayer(s,physical),ground=overall(base,role);
    const stats=summarize(d?.recent||[]),level=playerLevel(ground,stats,d?.confidence,d?.stability);
    const injury=s.life?.injury,comeback=d?.comeback;
    const attributes=effective(base,role,level,{injury,comeback,energy:s.energy,fatigue:s.life?.fatigue},d?.emphasis);
    const formLimit=injury?Math.max(1,6-(injury.severity||0)):comeback?.impact>9?6:9;
    return {overall:overall(attributes,role),ground,base,attributes,stats,form:Math.min(form(stats),formLimit),confidence:d?.confidence??50};
  }
  function returnFromInjury(s,injury,peak){
    const d=ownState(s);
    d.comeback={impact:health(injury,null,100,0).hit*.85,peak:Math.max(peak||0,d.injuryPeak||0),matches:0,best:0};
    delete d.injuryPeak;
  }
  function evidence(m){
    const out={},add=(keys,n)=>{for(const key of keys)out[key]=(out[key]||0)+n;};
    add(["finishing","accuracy","composure","power"],Math.min(3.9,(m.goals||0)*1.25+(m.sceneShots||0)*.20));
    add(["passing","vision","creativity","decision","crossing"],Math.min(4.2,(m.assists||0)*1.35+(m.completedPasses||0)*.15+(m.chances||0)*.38));
    add(["dribbling","control","pace","acceleration","agility"],Math.min(3.4,(m.dribblesWon||0)*.71));
    add(["tackling","positioning","reaction","heading","stamina"],Math.min(3.9,(m.actionsDone?.defense||0)*1.05));
    return out;
  }
  const meanNote=(score,weight)=>weight?score/weight:0;
  function settle(s,m,physical,role,{opponent=65,season,weight=0}={}){
    const d=ownState(s),mins=Number(m.minutes??(m.starter?90:0));
    if(!m.done||mins<=0||m.performanceSettled||!Number.isFinite(m.rating))return null;
    const id=[m.fixture?.id??m.fixture?.key,m.fixture?.day??s.world.day,m.club,m.kind,m.seed].join(":");
    if(d.last?.id===id)return null;
    const before=m.performanceBefore||current(s,physical,role),records=d.records;
    m.performanceSettled=true;
    const note=Math.round(clamp(m.rating,1,10)*10),share=minutes(mins),performance=evidence(m);
    const context=clamp((opponent-65)*.036+(m.finalStage?1.12:weight*.13),-.9,1.35)*share;
    d.recent.push([s.world.day,note,mins,context,m.goals||0,m.assists||0]);if(d.recent.length>10)d.recent.shift();
    d.confidence=clamp((d.confidence??50)+clamp((note-64)*.16,-5.7,6)*share,8,98);
    d.stability=Math.max(0,(d.stability||0)-share*2.7);
    d.emphasis=Object.fromEntries(Object.keys(names).map(key=>[key,((d.emphasis?.[key]||0)*.54+(performance[key]||0)*.72)*share]));
    if(s.life?.injury)d.injuryPeak=Math.max(d.injuryPeak||0,before.overall);
    const comeback=d.comeback;
    if(comeback&&!s.life?.injury){
      comeback.matches++;
      const gain=Math.max(1,(note-52)*.139)*share+Math.min(.9,d.stability*.043);
      comeback.impact=Math.max(0,comeback.impact-gain);
    }
    const now=current(s,physical,role),previousFive=d.history.slice(-4);
    d.valuation=(d.valuation??now.ground)*.91+now.overall*.09;
    const strength=Math.min(1,now.stats.weight5/2);
    s.form=Math.round(clamp(49+(now.stats.five-62)*1.46*strength,8,100));
    const row={id,day:s.world.day,note,minutes:mins,level:now.overall,ground:now.ground,form:now.form,season,attrs:now.attributes};
    d.history.push(row);
    records.high=Math.max(records.high??before.overall,now.overall,before.overall);
    records.low=Math.min(records.low??before.overall,now.overall,before.overall);
    records.count90+=Number(note>=90);records.count100+=Number(note===100);
    const matchStart=previousFive[0]?.level??before.overall,rise=now.overall-matchStart,fall=matchStart-now.overall;
    records.fastest=Math.max(records.fastest||0,rise,now.overall-before.overall);
    records.fall=Math.max(records.fall||0,fall,before.overall-now.overall);
    if(share>=.45)d.goodRun=note>=80?(d.goodRun||0)+1:0;
    records.series=Math.max(records.series||0,d.goodRun||0);
    d.eliteRun=now.form>=8?(d.eliteRun||0)+1:0;
    records.elite=Math.max(records.elite||0,d.eliteRun);
    for(const key of Object.keys(names))records.bestAttributes[key]=Math.max(records.bestAttributes[key]||0,now.attributes[key]);
    const seasonRow=d.seasons[season]??={note:0,weight:0,count:0,from:before.overall,to:before.overall};
    seasonRow.note+=note*share;seasonRow.weight+=share;seasonRow.count++;seasonRow.to=now.overall;
    const bestSeason=Object.entries(d.seasons).filter(([,x])=>x.weight>=5).sort((a,b)=>meanNote(b[1].note,b[1].weight)-meanNote(a[1].note,a[1].weight))[0];
    if(bestSeason)records.season={id:bestSeason[0],note:meanNote(bestSeason[1].note,bestSeason[1].weight)};
    let returned=false;
    if(comeback&&!s.life?.injury){
      comeback.best=Math.max(comeback.best,now.overall);
      if(comeback.peak>0&&now.overall>=comeback.peak-2&&now.overall>=80){
        returned=!comeback.announced;comeback.announced=true;
        if(!records.comeback||now.overall>records.comeback.rating||now.overall===records.comeback.rating&&comeback.matches<records.comeback.matches)
          records.comeback={rating:now.overall,matches:comeback.matches};
      }
      if(comeback.impact<=.1||comeback.matches>=18)delete d.comeback;
    }
    const changes=Object.keys(names).filter(key=>role==="GK"||key!=="keeping").map(key=>[key,before.attributes[key],now.attributes[key]]);
    d.last={id,day:s.world.day,note,from:before.overall,to:now.overall,form:now.form,changes,
      milestone:returned?"comeback":now.stats.elite===5?"elite":rise>=18?"rise":fall>=18&&now.stats.weak>=3?"fall":null,
      previous:matchStart};
    m.performanceResult=d.last;
    return d.last;
  }
  function train(s,boost){
    const d=ownState(s);
    d.stability=clamp(d.stability+4+Math.max(0,boost)*.055,0,19);
    if(d.comeback)d.comeback.impact=Math.max(0,d.comeback.impact-.7-Math.max(0,boost)*.019);
  }
  function report(d,result){
    if(!result?.milestone)return null;
    const key=result.milestone,last=d.news?.[key]??-Infinity;
    if(result.day-last<42)return null;
    (d.news??={})[key]=result.day;
    return {key,day:result.day,from:result.previous,to:result.to};
  }
  return {names,labels,baseCrew,basePlayer,overall,summarize,crewLevel,playerLevel,form,effective,ownState,current,returnFromInjury,settle,train,report};
})();
