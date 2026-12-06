/* Position-driven scenarios, using the existing shot, pass and dribble controls. */
"use strict";
globalThis.StartelfScenes=(()=>{
  const F=StartelfFootball;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const types={
    finish:[
      ["Steilpass hinter die Abwehr",6,22,"break"],["Pass direkt in den Strafraum",8,19,"box"],
      ["Eins gegen eins gegen den Torhüter",7,20,"break"],["Abschluss aus kurzer Distanz",5,11,"box"],
      ["Schuss von der Strafraumgrenze",17,25,"edge"],["Zuspiel vom Flügel",8,22,"wing"],
      ["Hereingabe in den Strafraum",7,17,"cross"],["Abpraller nach einer Parade",5,15,"rebound"],
      ["Nachschuss nach einem Pfostentreffer",5,14,"rebound"],["Querpass vor dem Tor",5,13,"cross"],
      ["Konter mit freier Bahn",11,25,"break"],["Ballannahme unter Gegnerdruck",12,24,"hold"],
      ["Zuspiel nach einer Ecke",6,19,"cross"],["Direkter Abschluss nach einem Zuspiel",7,22,"box"],
      ["Laufduell mit dem Innenverteidiger",9,25,"break"],["Nachrücken in den Strafraum",11,24,"box"],
    ],
    build:[
      ["Spielaufbau aus dem Mittelfeld",28,51,"build"],["Konter einleiten",27,54,"break"],
      ["Entscheidender Steilpass",23,48,"thread"],["Pass zwischen zwei Verteidigern",20,42,"thread"],
      ["Zuspiel in den Strafraum",20,42,"thread"],["Freie Seite für einen Seitenwechsel",29,54,"switch"],
      ["Zuspiel auf den Flügel",25,49,"switch"],["Doppelpass im Zentrum",20,43,"combine"],
      ["Dribbling durch das Mittelfeld",24,49,"hold"],["Überzahl im Angriff",23,44,"break"],
      ["Großchance vorbereiten",21,38,"thread"],["Freier Mitspieler zwischen den Linien",26,52,"build"],
      ["Abkippen und den Angriff neu eröffnen",34,55,"build"],["Anspiel zwischen den Linien",21,40,"combine"],
    ],
    defense:[
      ["Ballgewinn im Zentrum",42,60,"recover"],["Abfangen eines Zuspiels",39,62,"recover"],
      ["Aufbau aus der eigenen Hälfte",49,70,"build"],["Befreiung aus dem Pressing",42,58,"hold"],
      ["Konter nach einem Ballgewinn",37,53,"recover"],["Absicherung und Seitenwechsel",44,63,"switch"],
      ["Gegnerischen Angriff abfangen",53,72,"recover"],["Unter Druck ins Mittelfeld spielen",45,66,"build"],
    ],
    wide:[
      ["Eins gegen eins am Flügel",23,43,"hold"],["Dribbling entlang der Linie",29,52,"wide"],
      ["Schneller Konter über außen",26,49,"break"],["Flanke in den Strafraum",21,39,"cross"],
      ["Hereingabe an der Grundlinie",18,34,"cross"],["Nach innen ziehen",22,39,"edge"],
      ["Querpass auf den Mittelstürmer",20,37,"thread"],["Laufduell mit dem Außenverteidiger",27,48,"wide"],
      ["Abschluss aus spitzem Winkel",16,29,"edge"],
    ],
  };
  const rolesWeights={
    ST:[75,20,5],LW:[35,55,10],RW:[35,55,10],AM:[35,55,10],CM:[20,65,15],
    DM:[5,55,40],LB:[10,50,40],RB:[10,50,40],CB:[5,30,65],
  };
  const weights=(role,c)=>{
    const [finish,build,other]=rolesWeights[role]||rolesWeights.CM;
    const touch=clamp((c.form-50)*.18+(c.own-c.rival)*.27+(c.attack-50)*.25+(c.finishing-c.passing)*.23,-26,27);
    const late=c.minute>=68?c.score<0?8:c.score>0?-7:1:0;
    const tactics=c.formation==="4-2-3-1"&&role==="AM"?4:c.formation==="5-3-2"&&role==="CB"?-4:0;
    return [
      Math.max(2,finish*(1+(touch+late+tactics+(c.swing||0)*2)*.018)),
      Math.max(4,build+(c.passing-50)*.14-c.score*1.1),
      Math.max(2,other+(c.rival-c.own)*.15+(c.score>0?5:0)-(c.attack-50)*.05),
    ];
  };
  const choose=(array,r)=>array[Math.min(array.length-1,Math.floor(r()*array.length))];
  function actual(preferred,coach,trust,form,r){
    const formation=F.formations[coach.formation]||F.formations["4-3-3"];
    if(formation.includes(preferred))return preferred;
    if(r()<clamp(.24+(trust-40)*.003+(form-50)*.002,.17,.55))return preferred;
    return formation.filter(x=>x!=="GK").sort((a,b)=>F.fit(preferred,a)-F.fit(preferred,b))[0]||preferred;
  }
  function descriptor(c,r){
    const role=c.role,total=weights(role,c);
    let pick=r()*total.reduce((a,b)=>a+b,0);
    const category=c.opponent?"defense":(pick-=total[0])<0?"finish":(pick-=total[1])<0?"build":"defense";
    const wide=/^(LW|RW|LB|RB)$/.test(role),left=role==="LW"||role==="LB";
    const options=category==="defense"?(c.opponent?types.defense.filter(x=>x[3]==="recover"):types.defense):wide&&r()<.83?types.wide:types[category];
    let [title,min,max,pattern]=choose(options,r);
    if(category==="finish"&&role==="ST"&&c.highQuality&&r()<.48)[title,min,max,pattern]=choose(types.finish.filter(x=>x[3]==="break"||x[3]==="box"),r);
    if(category==="finish"&&role==="AM"){min=15;max=30;if(pattern==="rebound")title="Nachrücken zum Abschluss";}
    if(category==="finish"&&/^(DM|CB|LB|RB)$/.test(role)){
      [title,min,max,pattern]=r()<.34?["Kopfballchance nach einem Standard",7,18,"cross"]:["Gelegenheit zum Distanzschuss",23,34,"edge"];
    }
    if(category==="build"&&role==="AM"){min=20;max=38;}
    if(category==="build"&&role==="DM"){min=32;max=55;}
    if(category==="defense"&&role!=="CB"&&!/^(LB|RB)$/.test(role)){min=Math.min(48,min);max=Math.min(55,max);}
    if(category==="defense"&&role==="ST"){min=26;max=43;title="Ball für den nächsten Angriff sichern";}
    const distance=min+r()*(max-min);
    let x=(r()-.5)*Math.min(26,distance*.79);
    if(wide)x=(left?-1:1)*Math.min(distance*.88,19+r()*12);
    else if(pattern==="cross")x=(r()-.5)*Math.min(31,distance);
    const y=Math.sqrt(Math.max(0,distance**2-x*x));
    const defense=category==="defense"&&pattern==="recover";
    const action=category==="finish"?"shot":pattern==="hold"||pattern==="wide"?"dribble":"pass";
    const notes={rebound:"Der Ball springt dir vor die Füße.",break:"Vor dir öffnet sich ein Laufweg.",thread:"Ein Mitspieler startet zwischen die Verteidiger.",
      cross:"Nutze den Laufweg am Tor.",recover:"Du fängst den Angriff ab und hast den Ball.",hold:"Ein Gegenspieler setzt dich unter Druck.",
      switch:"Auf der anderen Seite entsteht Platz.",combine:"Ein Mitspieler bietet sich für die Kombination an."};
    return {title,category,pattern,x,y,distance,defense,action,description:notes[pattern]||"Suche den nächsten freien Mitspieler."};
  }
  function chooseSlots(plan,playerSide,c,r){
    if(c.minutes<=0)return [];
    const count=Math.max(0,Math.round(c.minutes/90*(2.45+(c.own-c.rival)/39+(c.form-50)/64+(c.role==="ST"?.47:0))+Math.round((r()-.5)*2)));
    const own=plan.chances.map((e,i)=>({e,i})).filter(({e})=>e[0]>(c.start||0)&&e[0]<Math.min(90,c.end)&&e[0]>=3);
    const choice=[];
    for(const entry of own){
      const e=entry.e;
      const penalty=e[6]==="penalty"&&e[2]==="player";
      const free=e[6]==="free"&&e[2]==="player";
      const corner=e[6]==="corner"&&e[3]==="player";
      const type=penalty?"penalty":free?"free":corner?"corner":"open";
      const affinity=e[1]===playerSide?1:/^(CB|LB|RB|DM)$/.test(c.role)?.85:c.role==="ST"?.06:.14;
      const score=r()*affinity+(type!=="open"?.8:e[1]===playerSide&&e[2]==="player"?.28:0);
      choice.push({...entry,score,type});
    }
    const result=[];
    for(const item of choice.sort((a,b)=>b.score-a.score)){
      if(result.length>=count)break;
      if(result.some(x=>Math.abs(x.minute-item.e[0])<3))continue;
      result.push({i:item.i,minute:item.e[0],xg:item.e[4],side:item.e[1],type:item.type});
    }
    return result.sort((a,b)=>a.minute-b.minute);
  }
  function points(category,action){
    const table={
      scored:[1.04,.97,.92],assist:[.77,.91,.86],key:[.12,.24,.22],retain:[.09,.18,.19],
      regain:[.10,.18,.34],block:[.10,.15,.29],target:[.20,.13,.10],dribble:[.11,.15,.10],lost:[-.12,-.14,-.17],
    };
    return table[action]?.[category==="finish"?0:category==="defense"?2:1]??0;
  }
  function spread(players,keeper,kind){
    const crowd=[...players,keeper];
    const fixed=p=>p.id===0||p.keeper||(kind==="free"&&p.id>=10&&p.id<=12);
    // Create space between players on the pitch while preserving the penalty
    // setup and the three defenders in a free-kick wall.
    for(let round=0;round<7;round++)for(let i=0;i<crowd.length;i++)for(let j=i+1;j<crowd.length;j++){
      const a=crowd[i],b=crowd[j];
      if(fixed(a)&&fixed(b))continue;
      let dx=b.x-a.x,dy=b.y-a.y;
      if(Math.abs(dx)+Math.abs(dy)<.001)dx=(i+j)%2?.01:-.01;
      const lateral=a.id===0||b.id===0?2.45:2.0,depth=kind==="corner"?2.9:3.35;
      const gap=Math.hypot(dx/lateral,dy/depth);
      if(gap>=1)continue;
      const move=(1-gap)/gap/(fixed(a)||fixed(b)?1:2);
      const minY=kind==="penalty"?21:2.4;
      if(!fixed(a)){a.x=clamp(a.x-dx*move,-32,32);a.y=clamp(a.y-dy*move,minY,85);}
      if(!fixed(b)){b.x=clamp(b.x+dx*move,-32,32);b.y=clamp(b.y+dy*move,minY,85);}
    }
    for(const p of players){p.sx=p.x;p.sy=p.y;}
  }

  return {actual,descriptor,weights,chooseSlots,points,spread};
})();
