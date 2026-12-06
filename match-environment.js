/* Simulation-only venue, weather and match presentation preferences. */
"use strict";
globalThis.StartelfMatchEnvironment=(()=>{
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  function hash(value){
    let h=2166136261;
    for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);
    return h>>>0;
  }
  function random(seed){
    let n=seed>>>0;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  }
  // Approximate match climates, with more specific overrides for selected cities.
  const climates=[
    [/island|norwegen|schweden|finnland|russland|iceland|norway|sweden|finland/i, 61, 8, 15, 1.15],
    [/österreich|schweiz|austria|switzerland/i, 47, 11, 12, 1.18],
    [/polen|tschechien|ukraine|slowakei|ungarn|rumänien|belarus|poland|czechia|slovakia|hungary|romania/i, 49, 11, 14, .97],
    [/deutschland|dänemark|niederlande|belgien|germany|denmark|netherlands|belgium|luxemburg/i, 51, 12, 10, 1.18],
    [/england|schottland|wales|irland|ireland|scotland/i, 54, 12, 7, 1.34],
    [/frankreich|france/i, 46, 15, 10, 1.08],
    [/spanien|portugal|italien|griechenland|türkei|spain|italy|greece|turkey|türkiye/i, 39, 19, 10, .75],
    [/saudi|katar|emirate|qatar|kuwait|oman|bahrain/i, 24, 30, 11, .13],
    [/ägypten|marokko|algerien|tunesien|egypt|morocco|algeria|tunisia/i, 30, 22, 10, .45],
    [/argentinien|uruguay|chile|argentina/i, -34, 17, 9, .92],
    [/brasilien|paraguay|peru|ecuador|bolivien|brazil|bolivia|kolumbien|colombia|venezuela/i, -16, 25, 4, 1.35],
    [/australien|südafrika|australia|south africa/i, -30, 20, 8, .76],
    [/neuseeland|new zealand/i, -41, 14, 6, 1.3],
    [/kanada|canada/i, 48, 9, 17, 1.02],
    [/vereinigte staaten|usa|united states/i, 38, 17, 13, .85],
    [/mexiko|mexico|costa rica|panama/i, 20, 24, 6, .9],
    [/japan|korea|china/i, 36, 16, 13, 1.18],
    [/indien|indonesia|indonesien|thailand|malaysia|singapur|vietnam/i, 12, 28, 4, 1.45],
    [/nigeria|ghana|senegal|kamerun|kenia|cameroon|kenya/i, 7, 28, 3, 1.1],
  ];
  const cities=[
    [/innsbruck|silz|schwaz|wattens|wörgl|tirol|zillertal|kitzbühel|reutte/i,47,650],
    [/salzburg|bischofshofen|st\. johann im pongau/i,47,470],
    [/davos|st\. moritz|andorra/i,46,1640],
    [/madrid|leganés|getafe|rayo/i,40,660],
    [/mexico city|méxico|azteca/i,19,2240],
    [/la paz|always ready/i,-16,3400],
    [/quito|independiente del valle/i,0,2400],
    [/bogot[aá]|millonarios/i,5,2600],
    [/são paulo|sao paulo|palmeiras|corinthians/i,-24,760],
    [/porto alegre|grêmio|gremio/i,-30,30],
    [/rio de janeiro|flamengo|vasco|botafogo/i,-23,10],
    [/riyadh|al nassr|al hilal/i,25,610],
    [/miami/i,26,10],
    [/vancouver/i,49,20],
  ];
  const labels={
    sun:"Sonnenschein", clear:"Klar und trocken", cloud:"Bewölkt", changeable:"Wechselhaft",
    showers:"Leichter Regen", rain:"Starker Regen", storm:"Gewitter", fog:"Nebel", windy:"Windig",
    hot:"Hitze", humid:"Schwül", sleet:"Schneeregen", snow:"Schneefall", flurries:"Leichter Schneefall",
  };
  // Cloud, rain, snow, fog, wind and heat are display intensities in [0, 1].
  const effects={
    sun:[.08,0,0,0,.13,0], clear:[.18,0,0,0,.16,0], cloud:[.72,0,0,0,.29,0],
    changeable:[.48,.10,0,0,.42,0], showers:[.69,.43,0,.03,.35,0], rain:[.84,.85,0,.06,.57,0],
    storm:[.98,.97,0,.07,.69,0], fog:[.59,0,0,.88,.13,0], windy:[.64,0,0,0,.88,0],
    hot:[.06,0,0,0,.13,.86], humid:[.38,0,0,.20,.2,.39],
    sleet:[.81,.38,.35,.10,.55,0], snow:[.83,0,.91,.16,.42,0], flurries:[.64,0,.42,.09,.28,0],
  };
  const names=["Frühling","Sommer","Herbst","Winter"];
  function climate(country,venue){
    const [,baseLat,avg,amplitude,wet]=climates.find(([rule])=>rule.test(country))??[null,44,15,9,.9];
    const city=cities.find(([rule])=>rule.test(venue));
    return {lat:city?.[1]??baseLat,elevation:city?.[2]??(baseLat===47?350:120),avg,amplitude,wet};
  }
  function season(date,lat){
    const month=(date.getUTCMonth()+(lat<0?6:0))%12;
    return {key:Math.floor(((month+10)%12)/3),month};
  }
  function weights(s,temp,wet,hour){
    const cold=temp<4, snow=temp<=2?.95:temp<4?.17:0, humidity=wet>.88;
    const seasonal=[
      {sun:19,cloud:13,changeable:17,showers:12*wet,rain:5*wet,storm:temp>12?4*wet:0,fog:hour<11?12:2,flurries:11*snow},
      {sun:28,cloud:13,hot:temp>26?20:0,humid:temp>21&&humidity?16:0,showers:12*wet,rain:5*wet,storm:temp>18?10*wet:0},
      {cloud:24,showers:15*wet,rain:13*wet,windy:12,fog:hour<12?13:7,clear:11,flurries:12*snow,sleet:cold?5*wet:0},
      {clear:19,cloud:16,fog:hour<12?14:7,sleet:cold?9*wet:1*wet,flurries:18*snow,snow:12*snow,showers:cold?0:12*wet},
    ][s];
    // Warm countries need a believable dry season even in their winter months.
    if(wet<.5){seasonal.sun=(seasonal.sun||0)+22;seasonal.clear=(seasonal.clear||0)+16;}
    return seasonal;
  }
  function choose(weights,r){
    let roll=r()*Object.values(weights).reduce((a,b)=>a+b,0);
    for(const [key,value] of Object.entries(weights)){roll-=value;if(roll<0)return key;}
    return "cloud";
  }
  const transitions={
    sun:["sun","changeable","cloud"], clear:["clear","cloud","fog"], changeable:["sun","cloud","showers"],
    cloud:["cloud","changeable","clear","showers","flurries"], showers:["showers","cloud","rain"],
    rain:["rain","showers","cloud"], storm:["storm","rain","showers"],
    fog:["fog","cloud","clear"], windy:["windy","cloud","showers"], hot:["hot","sun","humid"],
    humid:["humid","sun","showers","storm"], sleet:["sleet","cloud","flurries"],
    snow:["snow","flurries"], flurries:["flurries","cloud","snow"],
  };
  function make({day,seed,venue="",country="",rating=55,tier=3,form=55,major=false,international=false,derby=false,neutral=false}){
    const rng=random(hash([day,seed,venue,country].join("|")));
    const date=new Date(day*86400000),site=climate(country,venue),s=season(date,site.lat);
    const hours=major?[18,19.5,20,20.75]:international?[14,17,19,20.5]:tier>=3?[9.5,11,13,14.5,16,17.5,19]:[11.5,13,15,16.5,18.75,20.5];
    const kickoff=hours[Math.floor(rng()*hours.length)];
    const temp=Math.round(site.avg+site.amplitude*Math.cos((s.month-6)*Math.PI/6)
      +(kickoff>=12&&kickoff<17?2:-1)+(rng()-.5)*12-site.elevation*.0058);
    const pool=weights(s.key,temp,site.wet,kickoff);
    const first=choose(pool,rng);
    const compatible=transitions[first].filter(k=>k===first||(pool[k]??0)>0||k==="cloud"||k==="clear");
    const final=rng()<.37?compatible[Math.floor(rng()*compatible.length)]:first;
    const stadium=major?"arena":rating>=77&&tier<=2?"large":rating>=59&&tier<=3?"medium":"local";
    const capacity={local:950,medium:13500,large:53500,arena:79500}[stadium];
    const occupancy=major?.91+rng()*.08:clamp(.19+(rating-40)*.009+(form-45)*.004+(derby?.24:0)+rng()*.23,.17,.99);
    return {
      version:1,seed:hash([day,seed,country,venue,first].join(":")),venue,country,neutral,kickoff,temp,
      season:s.key,seasonName:names[s.key],latitude:site.lat,altitude:site.elevation,stadium,
      quality:clamp(.36+(rating-40)*.010-(tier-1)*.025+(major?.24:0),.26,1),
      attendance:Math.round(capacity*occupancy),occupancy,derby,major,
      sunset:18.2+Math.sin((s.month-3)*Math.PI/6)*Math.min(3.1,Math.abs(site.lat)*.056),
      sunrise:6.5-Math.sin((s.month-3)*Math.PI/6)*Math.min(2.5,Math.abs(site.lat)*.043),
      first,final,turn:25+Math.round(rng()*38),span:18+Math.round(rng()*14),wind:rng()<.5?-1:1,
    };
  }
  function at(match,minute){
    const p=smooth(clamp((minute-match.turn)/match.span,0,1));
    const a=effects[match.first],b=effects[match.final];
    const [cloud,rain,snow,fog,wind,heat]=a.map((n,i)=>mix(n,b[i],p));
    const hour=match.kickoff+1.67*clamp(minute/90,0,1);
    const sunset=match.sunset,sunrise=match.sunrise;
    const night=smooth(clamp(Math.max((hour-sunset+.20)/1.20,(sunrise-hour)/1.2),0,1));
    const dusk=(1-night)*Math.max(0,1-Math.abs(hour-sunset+.40)/1.35,1-Math.abs(hour-sunrise)/1.35);
    const light=night>.7?"Nacht":dusk>.42?"Abendlicht":hour<11?"Morgen":hour<14?"Mittag":hour<18?"Nachmittag":"Abend";
    const recent=effects[match.first],elapsed=clamp(minute/90,0,1);
    const cover=clamp((recent[2]>0&&match.temp<=2?.21:match.season===3&&match.temp<-3?.15:0)+elapsed*(recent[2]+snow)*.28,0,.58);
    return {
      cloud,rain,snow,fog,heat,night,dusk,light,wind:wind*match.wind,
      storm:mix(match.first==="storm"?1:0,match.final==="storm"?1:0,p),
      wet:clamp(rain*.66+recent[1]*.27+snow*.11,0,1),
      cover, winterBall:cover>.12||snow>.19, cold:match.temp<5,
      label:labels[p>.5?match.final:match.first],hour,
    };
  }
  const key="startelf-match-presentation";
  const defaults={quality:"auto",play:70,crowd:48,weather:47};
  const profiles={
    low:{fps:30,ratio:2,particles:28,crowd:24,texture:720,body:0},
    medium:{fps:60,ratio:3,particles:64,crowd:62,texture:1152,body:1},
    high:{fps:60,ratio:3,particles:110,crowd:110,texture:1440,body:2},
    ultra:{fps:60,ratio:4,particles:165,crowd:174,texture:1536,body:3},
  };
  function clean(raw={}){
    raw=raw&&typeof raw==="object"?raw:{};
    const out={...defaults,quality:raw.quality==="auto"||Object.hasOwn(profiles,raw.quality)?raw.quality:"auto"};
    for(const name of ["play","crowd","weather"]){
      if(raw[name]!==undefined&&raw[name]!==""&&Number.isFinite(Number(raw[name])))out[name]=clamp(Math.round(Number(raw[name])),0,100);
    }
    return out;
  }
  function read(){
    try{return clean(JSON.parse(localStorage.getItem(key)));}catch{return {...defaults};}
  }
  function save(raw){
    const settings=clean(raw);
    try{localStorage.setItem(key,JSON.stringify(settings));return true;}catch{return false;}
  }
  function quality(value,device=globalThis.navigator??{},width=globalThis.innerWidth??1024){
    const auto=(device.hardwareConcurrency??4)<=2||(device.deviceMemory??4)<3?"low":
      (width<620||(device.hardwareConcurrency??4)<=4)?"medium":"high";
    const level=Object.hasOwn(profiles,value)?value:auto;
    return {level,...profiles[level]};
  }
  function pixelRatio(preset,nativeRatio,width,height){
    const budget=4_000_000;
    return Math.min(preset.ratio,nativeRatio,Math.sqrt(budget/(width*height)));
  }
  return {hash,random,make,at,climate,season,labels,clean,read,save,quality,pixelRatio};
})();
