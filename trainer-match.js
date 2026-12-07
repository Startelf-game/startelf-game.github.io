/* The trainer ticker advances one minute at a time and shares STARTELF's chance ledger. */
"use strict";
globalThis.StartelfTrainerMatch=(()=>{
  const F=StartelfFootball;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const setup={formation:"4-3-3",style:0,mentality:2,press:1,tempo:1,line:1};
  const labels={style:["Ballbesitz","Konterfußball","Gegenpressing","Direktes Spiel","Flügelspiel","Defensiv kompakt","Langer Ball"],
    mentality:["Sehr defensiv","Defensiv","Ausgeglichen","Offensiv","Sehr offensiv"],
    press:["Niedrig","Mittel","Hoch"],tempo:["Langsam","Normal","Schnell"],line:["Tief","Normal","Hoch"]};
  const speeches=["Weiter so!","Ich erwarte mehr Einsatz!","Bleibt konzentriert!","Wir drehen dieses Spiel!",
    "Das war eine enttäuschende Leistung!","Spielt mutiger!","Beruhigt euch und kontrolliert das Spiel!"];
  const fields={GK:[],CB:[],LB:["RB","CB"],RB:["LB","CB"],DM:["CM","CB"],CM:["DM","AM"],AM:["CM","LW","RW"],LW:["RW","AM"],RW:["LW","AM"],ST:["AM"]};
  const secondary=p=>fields[p.role]||[];
  const attackRoles=new Set(["LW","AM","ST","RW"]);
  function compatibility(p,role){
    const fit=F.fit(p.role,role);
    if(secondary(p).includes(role))return Math.min(7,fit);
    return attackRoles.has(p.role)&&attackRoles.has(role)?Math.min(13,fit):fit;
  }
  const canPlay=(p,role)=>(p.role==="GK")===(role==="GK");
  function positionFit(p,role){
    if(p.role===role)return 0;
    if(secondary(p).includes(role))return 1;
    return compatibility(p,role)<=13?2:3;
  }
  function tactic(input={}){
    return {formation:Object.hasOwn(F.formations,input.formation)?input.formation:setup.formation,
      ...Object.fromEntries(Object.keys(labels).map(key=>[key,clamp(Math.round(Number(input[key]??setup[key]))||0,0,labels[key].length-1)]))};
  }
  function rated(p,role){return p.rating-compatibility(p,role)*.65;}
  function lineupScore(p,role,rotate,style){
    return rated(p,role)+(p.form-50)*.20+(p.fitness-80)*(rotate?.76:.33)+(p.trust-50)*.08+
      (style===2||style===4?(p.attributes.pace-p.rating)*.14:style===0?(p.attributes.passing-p.rating)*.14:0)+
      (rotate?(p.fitness-88)*.15+(p.age<23?2.75:0):0);
  }
  function replacements(pool,role,{rotate=false,style=0,live=false}={}){
    const healthy=pool.filter(p=>p.available!==false),compatible=healthy.filter(p=>canPlay(p,role));
    const eligible=compatible.length||!live||role!=="GK"?compatible:healthy;
    return eligible.map(player=>({player,fit:positionFit(player,role),strength:rated(player,role),
      score:lineupScore(player,role,rotate,style)+(live?(player.fitness-80)*.30:0)}))
      .sort((a,b)=>a.fit-b.fit||b.score-a.score||a.player.name.localeCompare(b.player.name));
  }
  function positionsFor(player,formation,lineup){
    if(!player||player.available===false)return [];
    return F.formations[formation].flatMap((role,index)=>{
      if(!canPlay(player,role))return [];
      const current=lineup[index]??null;
      return [{role,index,current,fit:positionFit(player,role),strength:rated(player,role)}];
    }).sort((a,b)=>a.fit-b.fit||Number(b.current?.id===player.id)-Number(a.current?.id===player.id)||
      Number(!!a.current)-Number(!!b.current)||(a.current?rated(a.current,a.role):0)-(b.current?rated(b.current,b.role):0));
  }
  function order(pool,form,preferred=[],rotate=false,style=0){
    const available=pool.filter(x=>x.available!==false),used=new Set();
    const roles=F.formations[form];
    const selected=roles.map((role,slot)=>{
      const player=available.find(p=>p.id===preferred[slot]&&!used.has(p.id)&&canPlay(p,role));
      if(player)used.add(player.id);
      return player;
    });
    return roles.map((role,slot)=>{
      const best=selected[slot]||available.filter(p=>!used.has(p.id)&&canPlay(p,role))
        .sort((a,b)=>lineupScore(b,role,rotate,style)-lineupScore(a,role,rotate,style)||String(a.id).localeCompare(String(b.id)))[0];
      if(best)used.add(best.id);
      return best||null;
    });
  }
  function assigned(p,role,start=0){
    return {...p,rating:rated(p,role),natural:p.natural||p.role,originalRating:p.originalRating??p.rating,role,start,end:90};
  }
  function side(team,config,preferred,rotation,moral){
    const lineup=order(team.pool,config.formation,preferred,rotation,config.style)
      .flatMap((p,i)=>p?[assigned(p,F.formations[config.formation][i])]:[]);
    return {pool:team.pool,live:true,lineup,rating:team.rating,attack:team.attack,config,moral,
      boost:0,focus:0,subs:0,cards:{},timeWaste:false};
  }
  function make(fixture,teams,own,tactics,selection,rotation,moral,hash){
    const opposition=tactic({formation:teams[1-own].formation,mentality:Math.round((teams[1-own].attack??55)/25),style:hash(fixture.uid)%7,
      press:(hash(fixture.uid+"press")%3),tempo:1,line:1});
    return {fixture,own,minute:0,seed:hash(fixture.uid),score:[0,0],ledger:[],feed:[],speed:1,
      phase:"preview",speech:false,paused:false,highlight:null,settled:false,
      sides:teams.map((team,i)=>side(team,i===own?tactics:opposition,i===own?selection:[],i===own&&rotation,i===own?moral:62))};
  }
  function updatePreview(m,config,preferred,rotation){
    if(m?.phase!=="preview")return;
    const current=m.sides[m.own];
    m.sides[m.own]=side(current,config,preferred,rotation&&!m.fixture.isFinal,current.moral);
  }
  const shown=outcome=>["goal","own","save","post","injury","yellow","red","offside","var"].includes(outcome);
  const add=(m,text,kind="tactic",side=m.own)=>{m.feed.unshift({minute:m.minute,text,kind,side});};
  const available=(s,minute)=>F.pitch(s.lineup,minute);
  const listBench=s=>s.pool.filter(p=>p.available!==false&&!s.lineup.some(x=>x.id===p.id));
  const onField=s=>s.lineup.filter(p=>p.end===90);
  function liveReplacements(m,side,offId){
    const s=m.sides[side],out=onField(s).find(p=>p.id===offId);
    if(!out||s.subs>=5||m.minute>=90||!["live","half"].includes(m.phase))return [];
    return replacements(listBench(s),out.role,{style:s.config.style,live:true});
  }
  function substitute(m,side,offId,onId,reason="Wechsel"){
    const incoming=liveReplacements(m,side,offId).find(x=>x.player.id===onId)?.player;
    if(!incoming)return false;
    const s=m.sides[side],out=onField(s).find(p=>p.id===offId);
    out.end=m.minute;
    s.lineup.push(assigned(incoming,out.role,m.minute));s.subs++;
    add(m,reason+": "+incoming.name+" ersetzt "+out.name+".","sub",side);
    return true;
  }
  function configure(m,input){
    const side=m.sides[m.own],next=tactic({...side.config,...input});
    if(side.config.formation!==next.formation){
      const playing=side.lineup.filter(p=>p.end===90).map(p=>({...p,role:p.natural,rating:p.originalRating}));
      const positions=F.formations[next.formation];
      order(playing,next.formation).forEach((p,i)=>{
        const row=p&&side.lineup.find(x=>x.id===p.id);
        if(row){row.role=positions[i];row.rating=rated(p,row.role);}
      });
    }
    side.config=next;
    add(m,"Neue Ausrichtung: "+next.formation+" · "+labels.mentality[next.mentality]+" · "+labels.style[next.style]+".");
  }
  function speech(m,id){
    if(m.phase!=="half"||m.speech)return false;
    const own=m.sides[m.own],difference=m.score[m.own]-m.score[1-m.own];
    const confidence=own.lineup.reduce((n,p)=>n+(p.confidence??50),0)/Math.max(1,own.lineup.length);
    const values=[difference>=0?5:-2,confidence>52?5:-4,3,difference===-1?9:difference<0?3:-3,
      difference<0&&own.moral>65?7:-6,difference<=0?6:-4,difference>0?7:2];
    id=clamp(Number(id)||0,0,6);own.boost=values[id];own.focus=id===2?5:id===6?3:0;m.speech=true;
    add(m,"Halbzeitansprache: "+speeches[id]+" "+(values[id]>=0?"Die Mannschaft nimmt sie positiv auf.":"Die Reaktion in der Kabine bleibt verhalten."),"tactic");
    return true;
  }
  function instruction(m,key){
    const s=m.sides[m.own];
    if(!["motivate","calm","focus","waste"].includes(key)||m.minute-(s.lastCall??-12)<8)return false;
    s.lastCall=m.minute;
    if(key==="waste")s.timeWaste=!s.timeWaste;
    if(key==="motivate")s.boost=clamp(s.boost+(m.score[m.own]<=m.score[1-m.own]?5:2),-9,11);
    if(key==="focus")s.focus=clamp(s.focus+5,0,12);
    if(key==="calm"){s.focus=clamp(s.focus+3,0,10);s.boost=clamp(s.boost-1,-9,11);}
    add(m,({motivate:"Die Mannschaft bekommt neue Energie.",calm:"Die Mannschaft soll das Spiel beruhigen.",
      focus:"An der Seitenlinie wird mehr Konzentration gefordert.",waste:s.timeWaste?"Die Mannschaft soll das Tempo aus dem Spiel nehmen.":"Die Mannschaft spielt wieder direkt weiter."})[key]);
    return true;
  }
  function fitnessAt(p,side,minute){
    const minutes=Math.max(0,minute-p.start),load=.062+side.config.press*.022+side.config.tempo*.016;
    return clamp(p.fitness-minutes*load,25,100);
  }
  function perspective(side,minute){
    const lineup=available(side,minute).map(p=>({...p,fitness:fitnessAt(p,side,minute)}));
    const mean=lineup.reduce((n,p)=>n+p.rating,0)/Math.max(1,lineup.length);
    const rating=side.rating*.37+mean*.63+(side.moral-55)*.12+(side.boost||0)*.29-(11-lineup.length)*4.3;
    return {lineup,rating,attack:31+side.config.mentality*13};
  }
  function matchup(own,other){
    const a=own.config,b=other.config;
    const duel=[.018*(1-b.press),.091*(b.line-1)+.041*(b.mentality-2),.052*(2-b.tempo)-.07*(b.style===1||b.style===6),
      .045*(b.press-1),.049*(b.style===5)-.032*(b.formation.startsWith("5")),.06*(b.mentality-2)-.07,.043*(b.line-1)];
    return duel[a.style]+.025*(a.tempo-b.tempo)+.040*(a.press-1)-.047*(a.line-1)*(b.style===1||b.style===6)
      +.032*(b.mentality-2)-.013*(b.focus??0)-(own.timeWaste?.12:0)-(other.timeWaste?.06:0);
  }
  function autoSub(m,index,forced=null){
    const side=m.sides[index];
    const player=forced||onField(side).filter(p=>p.role!=="GK")
      .sort((a,b)=>fitnessAt(a,side,m.minute)-fitnessAt(b,side,m.minute))[0];
    if(!player)return false;
    const next=liveReplacements(m,index,player.id)[0];
    return !!next&&substitute(m,index,player.id,next.player.id,forced?"Verletzungswechsel":"Auswechslung");
  }
  function start(m){if(m.phase==="preview"||m.phase==="half"){m.phase="live";m.paused=false;return true;}return false;}
  function tick(m,rng,automatic=false,highlights=false){
    if(m.phase!=="live"||m.highlight)return false;
    const minute=++m.minute,r=rng(m.seed+Math.imul(minute,21873));
    const projection=m.sides.map(s=>perspective(s,minute));
    for(let i=0;i<2;i++){
      const raw=m.sides[i],other=m.sides[1-i],own=projection[i],opp=projection[1-i],pool=own.lineup;
      if(!pool.length)continue;
      const pick=()=>pool[Math.floor(r()*pool.length)];
      const actor=pick(),tempo=raw.config.tempo,style=raw.config.style;
      const passes=2+Math.floor(r()*(3+(style===0?2:0)))+tempo;
      const accuracy=clamp(.65+(actor.attributes.passing-55)*.004+(style===0?.045:0)-other.config.press*.024,.40,.96);
      let completed=0;for(let pass=0;pass<passes;pass++)completed+=Number(r()<accuracy);
      m.ledger.push([minute,i,actor.id,null,passes,"build",completed,null]);
      if(r()<.49)m.ledger.push([minute,i,pick().id,null,0,"duel",Number(r()<.5+(own.rating-opp.rating)/180),null]);
      if(r()<.019+raw.config.press*.009+(raw.config.mentality===4?.008:0)){
        const player=pick(),count=(raw.cards[player.id]||0)+1;raw.cards[player.id]=count;
        const red=count>=2||r()<.045;
        if(!red||count>=2)m.ledger.push([minute,i,player.id,null,0,"yellow","foul",null]);
        if(red){m.ledger.push([minute,i,player.id,null,0,"red","foul",null]);raw.lineup.find(p=>p.id===player.id).end=minute;}
        add(m,player.name+(red?" sieht "+(count>=2?"Gelb-Rot.":"Rot."):" wird verwarnt."),red?"red":"yellow",i);
      }else if(r()<.0019+(1-actor.fitness/100)*.018+raw.config.press*.0009){
        const days=4+Math.floor(r()*r()*51);m.ledger.push([minute,i,actor.id,null,days,"injury","open",null]);
        add(m,actor.name+" muss verletzt vom Platz.","injury",i);
        if(!autoSub(m,i,actor))raw.lineup.find(p=>p.id===actor.id).end=minute;
      }
      const rates=F.chanceRates(own,opp,i===0,m.fixture.neutral,matchup(raw,other));
      const scoreDiff=m.score[i]-m.score[1-i];
      const urge=minute>=66&&scoreDiff<0?1.13:1;
      if(r()<rates.volume/90*urge){
        const event=F.shot(own,opp,i,minute,rates,r);
        if(event){
          const shooter=pool.find(p=>p.id===event[2]),assist=pool.find(p=>p.id===event[3]),keeper=opp.lineup.find(p=>p.id===event[7]);
          const [, , , ,xg,outcome,kind]=event;
          if(outcome==="miss"&&r()<.10)event[5]="post";
          if(kind==="open"&&r()<.045)event[5]="offside";
          if(F.scored(event)&&m.fixture.var&&kind==="open"&&r()<.036)event[5]="var";
          m.ledger.push(event);
          if(F.scored(event))m.score[i]++;
          const prefix=kind==="penalty"?"Elfmeter. ":kind==="free"?"Freistoß. ":kind==="corner"?"Nach einer Ecke. ":"";
          const description={goal:"Tor für "+shooter.name+(assist?" nach Vorlage von "+assist.name:"."),
            own:"Eigentor nach dem Abschluss von "+shooter.name+".",save:(keeper?.name||"Der Torwart")+" pariert gegen "+shooter.name+".",
            post:shooter.name+" trifft das Aluminium.",offside:"Abseits gegen "+shooter.name+".",
            var:"VAR: Der Treffer von "+shooter.name+" wird wegen Abseits aberkannt.",block:shooter.name+" wird beim Abschluss geblockt.",
            miss:shooter.name+" setzt den Ball "+(xg>225?"aus aussichtsreicher Position ":"")+"am Tor vorbei."};
          if(shown(event[5])||kind!=="open"||xg>=100)add(m,prefix+description[event[5]],event[5],i);
          if(m.phase==="live"&&highlights&&!automatic&&!m.highlight&&
            (F.scored(event)||event[5]==="post"||kind==="penalty"||kind==="free"&&event[5]==="save"||xg>260)){
            m.highlight={event,score:[...m.score],label:prefix+description[event[5]]};
          }
        }
      }
      if((automatic||i!==m.own)&&[56,64,71,77,83].includes(minute))autoSub(m,i);
      if(i!==m.own&&minute===71)raw.config.mentality=clamp(raw.config.mentality+(scoreDiff<0?1:scoreDiff>0?-1:0),0,4);
    }
    if(minute===45){m.phase="half";add(m,"Halbzeit.","half");}
    if(minute===90){m.phase="done";add(m,"Abpfiff. "+m.score.join(" : "),"done");}
    return true;
  }
  function instant(m,rng){
    m.highlight=null;
    if(m.phase==="preview")start(m);
    while(m.phase!=="done"){
      if(m.phase==="half"){speech(m,m.score[m.own]<m.score[1-m.own]?3:2);start(m);}
      tick(m,rng,true,false);
    }
  }
  return {labels,speeches,setup,tactic,secondary,compatibility,canPlay,positionsFor,replacements,order,make,updatePreview,
    start,tick,instant,substitute,configure,speech,instruction,onField,listBench,liveReplacements,fitnessAt};
})();
