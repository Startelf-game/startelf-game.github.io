/* One deterministic chance ledger for league, cup, international and played matches. */
"use strict";
globalThis.StartelfFootball=(()=>{
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const roles={
    GK:["TW","Torhüter",.008,.014], CB:["ABW","Innenverteidiger",.13,.14],
    LB:["ABW","Linksverteidiger",.084,.58], RB:["ABW","Rechtsverteidiger",.084,.58],
    DM:["MF","Defensives Mittelfeld",.17,.54], CM:["MF","Zentrales Mittelfeld",.26,.83],
    AM:["MF","Offensives Mittelfeld",.53,1.66], LW:["ST","Linksaußen",.59,1.15],
    RW:["ST","Rechtsaußen",.68,1.15], ST:["ST","Mittelstürmer",1.95,.36],
  };
  const playable=["ST","AM","DM","CM","LW","RW","LB","RB","CB"];
  const slotRoles=["GK","GK","CB","CB","LB","RB","CB","DM","CM","AM","CM","DM","AM","ST","LW","RW","ST","RW"];
  const formations={
    "4-3-3":["GK","LB","CB","CB","RB","DM","CM","AM","LW","ST","RW"],
    "4-2-3-1":["GK","LB","CB","CB","RB","DM","CM","LW","AM","RW","ST"],
    "4-4-2":["GK","LB","CB","CB","RB","LW","CM","DM","RW","ST","ST"],
    "5-3-2":["GK","LB","CB","CB","CB","RB","DM","CM","AM","ST","ST"],
    "3-4-3":["GK","CB","CB","CB","LB","CM","DM","RB","LW","ST","RW"],
    "4-1-4-1":["GK","LB","CB","CB","RB","DM","LW","CM","CM","RW","ST"],
    "4-3-1-2":["GK","LB","CB","CB","RB","CM","DM","CM","AM","ST","ST"],
    "3-5-2":["GK","CB","CB","CB","LB","DM","CM","AM","RB","ST","ST"],
    "5-4-1":["GK","LB","CB","CB","CB","RB","LW","DM","CM","RW","ST"],
    "4-2-2-2":["GK","LB","CB","CB","RB","DM","CM","AM","AM","ST","ST"],
  };
  const formNames=["Schreckliche Form","Sehr schlechte Form","Schlechte Form","Durchschnittliche Form","Gute Form","Sehr gute Form","Hervorragende Form","Weltklasseform"];
  const formIndex=form=>[27,36,45,56,64,72,81].filter(n=>form>=n).length;
  function fit(actual,target){
    if(actual===target)return 0;
    if(actual==="GK"||target==="GK")return 53;
    if(roles[actual]?.[0]===roles[target]?.[0])return actual==="ST"||target==="ST"?13:5;
    return /^(LW|RW|AM)$/.test(actual)&&/^(LW|RW|AM)$/.test(target)?7:34;
  }
  function traits(rating,role,rng){
    const value=(n,spread=16)=>Math.round(clamp(rating+n+(rng()-.5)*spread,8,99));
    const attack=role==="ST"?12:/^(LW|RW|AM)$/.test(role)?4:-10;
    const creative=role==="AM"?13:/^(LW|RW|CM)$/.test(role)?7:role==="ST"?-5:0;
    const defense=role==="CB"||role==="DM"?13:/^(LB|RB)$/.test(role)?7:-12;
    return {
      finishing:value(attack),power:value(attack*.52),accuracy:value(attack*.72),
      positioning:value(attack*.38),pace:value(/^(LW|RW|LB|RB)$/.test(role)?10:attack*.16),
      heading:value(role==="CB"?13:attack*.43),control:value(creative*.65),composure:value(attack*.36),
      decision:value(creative*.33+defense*.17),passing:value(creative),vision:value(creative),
      creativity:value(creative),crossing:value(/^(LW|RW|LB|RB)$/.test(role)?10:creative*.24),
      technique:value(creative*.52),dribbling:value(creative*.60+attack*.18),tackling:value(defense),keeping:value(role==="GK"?9:-32),
      penalties:value(attack*.59),free:value(creative*.55+attack*.18),corners:value(creative*.68),
    };
  }
  function select(pool,formation,rng,provided){
    const eligible=pool.filter(x=>x.available!==false&&x.role!=="GK");
    const keeper=pool.filter(x=>x.available!==false&&x.role==="GK");
    const candidates=[...eligible,...keeper];
    const slots=(formations[formation]||formations["4-3-3"]).slice();
    const ranked=new Map(candidates.map(x=>[x.id,x.rating+(x.form-50)*.21+(x.fitness-85)*.45+(x.trust-50)*.09+(rng()-.5)*13]));
    const users=provided?.minutes>0?provided:null;
    const fixed=users&&users.start===0?slots.findLastIndex(x=>x===users.role):-1;
    const chosen=[];
    const unused=new Set(candidates);
    function pick(slot){
      let best=null,high=-Infinity;
      for(const player of unused){
        const rank=ranked.get(player.id)-fit(player.role,slot);
        if(rank>high){best=player;high=rank;}
      }
      if(best)unused.delete(best);
      return best;
    }
    const hot=[];
    for(const [i,slot] of slots.entries()){
      if(i===fixed){chosen.push({...users,role:slot,start:0,end:users.minutes});continue;}
      const p=pick(slot);
      if(!p)continue;
      chosen.push({...p,role:slot,start:0,end:90});
      if(slot!=="GK")hot.push(chosen.at(-1));
    }
    if(users&&fixed<0){
      const fallback=hot.slice().sort((a,b)=>fit(a.role,users.role)-fit(b.role,users.role)||(a.rating-b.rating))[0];
      if(fallback){
        const start=users.start??(90-users.minutes);
        if(start===0)chosen.splice(chosen.indexOf(fallback),1);
        else fallback.end=start;
        const end=Math.min(90,start+users.minutes);
        chosen.push({...users,start,end});
        if(end<90){
          const replacement=start===0?fallback:pick(fallback.role);
          if(replacement)chosen.push({...replacement,role:fallback.role,start:end,end:90});
        }
      }
    }
    if(fixed>=0&&users.minutes<90){
      const backup=pick(users.role);
      if(backup)chosen.push({...backup,role:users.role,start:users.minutes,end:90});
    }
    const count=Math.floor(2+rng()*4);
    hot.sort((a,b)=>a.fitness-b.fitness+(a.role==="ST"?4:0)-(b.role==="ST"?4:0));
    for(const out of hot.slice(0,count)){
      if(out.end!==90||!chosen.includes(out))continue;
      const sub=pick(out.role);
      if(!sub)break;
      const start=Math.floor(53+rng()*31);
      out.end=start;chosen.push({...sub,role:out.role,start,end:90});
    }
    return chosen;
  }
  const pitch=(lineup,minute)=>lineup.filter(p=>p.start<minute&&p.end>=minute);
  function weighted(rows,weight,rng){
    if(!rows.length)return null;
    const values=rows.map(weight);
    let remaining=rng()*values.reduce((a,b)=>a+b,0);
    for(let i=0;i<rows.length;i++){remaining-=values[i];if(remaining<=0)return rows[i];}
    return rows.at(-1);
  }
  function poisson(mu,rng){
    const limit=Math.exp(-mu);
    let product=rng(),count=0;
    while(product>limit){product*=rng();count++;}
    return count;
  }
  const atk=p=>p.attributes;
  const average=(players,get,base)=>players.length?players.reduce((n,p)=>n+get(p),0)/players.length:base;
  function chanceRates(own,opp,home,neutral,tempo){
    const attack=average(own.lineup.filter(p=>p.role==="ST"||["LW","RW","AM"].includes(p.role)),
      p=>p.rating*.56+atk(p).finishing*.27+atk(p).positioning*.17,own.rating);
    const supply=average(own.lineup.filter(p=>roles[p.role][0]==="MF"||["LW","RW"].includes(p.role)),p=>atk(p).passing*.50+atk(p).vision*.50,own.rating);
    const defense=average(opp.lineup.filter(p=>roles[p.role][0]==="ABW"||p.role==="DM"),p=>p.rating*.57+atk(p).tackling*.43,opp.rating);
    const keeper=opp.lineup.find(p=>p.role==="GK"),keeping=keeper?.attributes.keeping??opp.rating;
    const form=average(own.lineup,p=>p.form,50)-average(opp.lineup,p=>p.form,50);
    const fitness=average(own.lineup,p=>p.fitness,85)-average(opp.lineup,p=>p.fitness,85);
    const edge=(own.rating-opp.rating)*.70+(attack-defense)*.24+(supply-own.rating)*.22+form*.18+fitness*.15;
    const mentality=(own.attack??55)-55;
    const advantage=neutral?0:home?.077:-.077;
    const volume=8.75*Math.exp(clamp(edge/103,-.48,.55)+mentality/330+advantage+tempo);
    return {volume,edge,keeping,defense};
  }
  const finishSkill=p=>{
    const a=atk(p);
    return a.finishing*.28+a.accuracy*.17+a.composure*.12+a.positioning*.13+a.control*.08+a.power*.07+a.decision*.08+p.rating*.07;
  };
  const createSkill=p=>{
    const a=atk(p);
    return a.passing*.23+a.vision*.20+a.creativity*.20+a.technique*.10+a.crossing*.10+a.dribbling*.07+a.decision*.10;
  };
  function shot(own,opp,side,minute,rates,rng,attempts){
    const active=pitch(own.lineup,minute),defenders=pitch(opp.lineup,minute);
    if(!active.length)return null;
    const r=rng(),type=r<.024?"penalty":r<.08?"free":r<.112?"free-cross":r<.21?"corner":"open";
    const crossed=type==="corner"||type==="free-cross";
    const candidates=active.filter(p=>p.role!=="GK");
    const options=candidates.length?candidates:active;
    const standards=(key)=>options.reduce((a,b)=>atk(a)[key]>atk(b)[key]?a:b);
    const delivery=p=>type==="corner"?atk(p).corners:atk(p).free*.65+atk(p).crossing*.35;
    const shooter=type==="penalty"?standards("penalties"):type==="free"?standards("free"):weighted(options,p=>{
      const a=atk(p);
      const volume=crossed?roles[p.role][2]*.23+Math.pow(a.heading/68,4)*(p.role==="CB"?1.5:.48):roles[p.role][2];
      const marking=Math.max(0,(attempts?.get(p.id)||0)-2);
      return volume*Math.exp((finishSkill(p)-63)*.028+(p.form-50)*.014+(a.pace-64)*.005+(p.fitness-82)*.009-marking*.18);
    },rng);
    const creator=type==="penalty"||type==="free"||rng()<.22?null:
      crossed?options.filter(p=>p.id!==shooter.id).sort((a,b)=>delivery(b)-delivery(a))[0]:
      weighted(options.filter(p=>p.id!==shooter.id),p=>roles[p.role][3]*Math.exp((createSkill(p)-63)*.038+(p.form-50)*.015),rng);
    const quality=type==="penalty"?.76:type==="free"?.081+rng()*.041:
      crossed?.047+Math.pow(rng(),2)*.145:
      .036+Math.pow(rng(),2.55)*.34+clamp(rates.edge/3200,-.021,.027);
    const support=creator?createSkill(creator)-61:0;
    const form=(shooter.form-50)*.0046;
    const skill=type==="penalty"?atk(shooter).penalties:type==="free"?atk(shooter).free:crossed?(finishSkill(shooter)+atk(shooter).heading)/2:finishSkill(shooter);
    const keeping=defenders.find(p=>p.role==="GK");
    const goalChance=clamp(quality*Math.exp((skill-68)*.010+support*.004+form-(rates.keeping-69)*.008-(rates.defense-69)*.003),.011,type==="penalty"?.94:.75);
    const end=rng();
    // Outcome order includes actual saves and defensive blocks for ratings.
    let outcome=end<goalChance?"goal":end<goalChance+(1-goalChance)*.32?"save":end<goalChance+(1-goalChance)*.56?"block":"miss";
    let actionBy=outcome==="save"?keeping?.id??null:null;
    if(outcome==="block")actionBy=weighted(defenders.filter(p=>p.role!=="GK"),p=>atk(p).tackling*(roles[p.role][0]==="ABW"?2:.7),rng)?.id??null;
    const ownGoal=outcome==="goal"&&type!=="penalty"&&defenders.length&&rng()<.024;
    if(ownGoal){
      outcome="own";
      actionBy=weighted(defenders,p=>roles[p.role][0]==="ABW"?2:1,rng)?.id??null;
    }
    return [minute,side,shooter.id,creator?.id??null,Math.round(quality*1000),outcome,type,actionBy];
  }
  function prepare(home,away,{seed,rng,neutral=false,provided,detailed=false}){
    const r=rng(seed),teams=[home,away];
    const sides=teams.map((team,side)=>({rating:team.rating,attack:team.attack,formation:team.formation,
      lineup:select(team.pool,team.formation,r,provided?.side===side?provided.player:null)}));
    const tempo=(r()-.5)*.24;
    const chances=[];
    for(const side of [0,1]){
      const own=sides[side],opp=sides[1-side],rates=chanceRates(own,opp,side===0,neutral,tempo);
      const volume=poisson(rates.volume,r),attempts=new Map();
      const times=Array.from({length:volume},()=>1+Math.floor(r()*90)).sort((a,b)=>a-b);
      for(const minute of times){
        const event=shot(own,opp,side,minute,rates,r,attempts);
        if(event){chances.push(event);attempts.set(event[2],(attempts.get(event[2])||0)+1);}
      }
    }
    if(detailed){
      const buildup=rng(seed^0x7d926a37);
      for(const side of [0,1])for(const p of sides[side].lineup){
        const involved=p.end-p.start,minute=Math.floor((p.start+p.end+1)/2);
        const volume=p.role==="GK"?.29:roles[p.role][0]==="MF"?.68:p.role==="ST"?.32:.48;
        const count=Math.floor(involved*volume*(.80+buildup()*.40));
        const accuracy=clamp(.65+(p.attributes.passing-50)*.004,.40,.96);
        let completed=0;for(let i=0;i<count;i++)completed+=Number(buildup()<accuracy);
        chances.push([minute,side,p.id,null,count,"build",completed,null]);
        const duels=Math.floor(involved*(p.role==="GK"?.014:.105)*(.55+buildup()*.9));
        for(let i=0;i<duels;i++)chances.push([minute,side,p.id,null,0,"duel",Number(buildup()<.31+p.attributes.tackling*.0031),null]);
        if(p.role!=="GK"&&buildup()<.17*involved/90)chances.push([minute,side,p.id,null,0,"yellow","foul",null]);
      }
    }
    chances.sort((a,b)=>a[0]-b[0]);
    return {sides,chances};
  }
  const scored=e=>e[5]==="goal"||e[5]==="own";
  function bestPlayer(rows){
    let best=null,minutes=0;
    rows.forEach((list,side)=>list.forEach(row=>{
      if(!best||row.perf>best[2]||(row.perf===best[2]&&row.minutes>minutes)){
        best=[side,row.id,row.perf];minutes=row.minutes;
      }
    }));
    return best;
  }
  function settle(sides,events,seed,rng){
    const score=[0,0],own=[0,0],goals=[],marks=sides.map(s=>new Map(s.lineup.map(p=>[p.id,{
      id:p.id,role:p.role,start:p.start,minutes:p.end-p.start,g:0,a:0,xg:0,xa:0,shots:0,
      saves:0,blocks:0,key:0,penSaves:0,cs:0,best:0,rating:p.rating,live:s.live===true,
    }]))),r=rng(seed);
    for(const e of events){
      const [minute,side,shooter,creator,xg,outcome,kind,actionBy]=e;
      const a=marks[side].get(shooter),b=marks[side].get(creator),opponent=marks[1-side].get(actionBy);
      if(["build","duel","yellow","red","injury","offside","var"].includes(outcome)){
        if(a&&outcome==="build"){a.passes=(a.passes||0)+xg;a.completed=(a.completed||0)+Number(kind);}
        if(a&&outcome==="duel"){a.duels=(a.duels||0)+1;a.wins=(a.wins||0)+Number(kind);}
        if(a&&["yellow","red","injury"].includes(outcome))a[outcome]=(a[outcome]||0)+(outcome==="injury"?xg:1);
        continue;
      }
      if(a){a.xg+=xg;a.shots++;}
      if(b){b.xa+=xg;b.key++;}
      if(outcome==="save"&&opponent){opponent.saves++;if(kind==="penalty")opponent.penSaves++;}
      if(outcome==="block"&&opponent)opponent.blocks++;
      if(!scored(e))continue;
      score[side]++;
      if(outcome==="own"){own[side]++;goals.push([minute,side,actionBy,null,"own"]);}
      else{
        if(a){a.g++;a.best=Math.max(a.best,Math.round(clamp(78-xg*.052+r()*33+(kind==="free"?7:0),25,100)));}
        if(b&&creator!==shooter)b.a++;
        goals.push([minute,side,shooter,creator===shooter?null:creator,kind]);
      }
    }
    const rows=marks.map((side,i)=>[...side.values()].filter(p=>p.minutes>0).map(p=>{
      const s=sides[i].lineup.find(x=>x.id===p.id);
      const impact=p.g*11+p.a*8+p.key*.95+p.blocks*2.7+p.saves*2.4+p.penSaves*5;
      const difference=score[i]-score[1-i];
      const clean=score[1-i]===0&&p.minutes>=60&&["TW","ABW"].includes(roles[p.role][0]);
      const value=59+(r()-.5)*8+(s.form-50)*.065+clamp(difference,-3,3)*1.3+impact+(clean?4:0)-
        (p.role==="GK"?Math.min(9,score[1-i]*2.6):0)-(p.role==="ST"?Math.min(4,Math.max(0,p.xg/1000-p.g)*3):0);
      p.cs=clean?1:0;p.perf=Math.round(clamp(value,32,100));
      return p;
    }));
    return {score,goals,own,rows,best:bestPlayer(rows)};
  }
  function restoreScore(plan,score,playerSide,player,seed,rng){
    // Reconcile an already running pre-update match without changing its score.
    const r=rng(seed),events=[];
    for(const side of [0,1]){
      const own=plan.sides[side],opp=plan.sides[1-side];
      const p=side===playerSide?player:null,team=own.lineup.filter(x=>x.id!=="player");
      const goals=score[side],pg=Math.min(goals,p?.goals||0),pa=Math.min(goals-pg,p?.assists||0);
      for(let i=0;i<goals;i++){
        const minute=i<pg+pa&&p?.minutes?Math.min(90,(p.start||0)+1+i):1+Math.floor(r()*90);
        const row=shot({...own,lineup:team},opp,side,minute,{keeping:65,defense:65,edge:0},r)||[minute,side,team[0]?.id,null,120,"goal","open",null];
        row[5]="goal";row[7]=null;
        if(i<pg){row[2]="player";row[3]=null;}
        else if(i<pg+pa)row[3]="player";
        events.push(row);
      }
    }
    return settle(plan.sides,events,seed,rng);
  }
  return {roles,playable,slotRoles,formations,formNames,formIndex,fit,traits,prepare,settle,restoreScore,scored,bestPlayer,finishSkill,createSkill,pitch,chanceRates,shot};
})();
