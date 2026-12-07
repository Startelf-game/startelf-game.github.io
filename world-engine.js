/* STARTELF world simulation. Estimated ratings, simulated rosters, simplified competition rules. */
window.StartelfWorldEngine = function StartelfWorldEngine(dataset, historical, oldTeams) {
  "use strict";
  const DAY=86400000, date=(y,m,d)=>Math.floor(Date.UTC(y,m-1,d)/DAY), iso=d=>new Date(d*DAY).toISOString().slice(0,10);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
  const rng=seed=>()=>{let t=seed=(seed+0x6d2b79f5)|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const aliases={3:"FC Bayern München",4:"Borussia Dortmund",5:"Bayer 04 Leverkusen",6:"RB Leipzig",7:"Eintracht Frankfurt",8:"VfB Stuttgart",9:"SC Freiburg",10:"Real Madrid CF",11:"FC Barcelona",12:"Club Atlético de Madrid",13:"Athletic Club",14:"Villarreal CF",15:"Real Sociedad de Fútbol",16:"Real Betis Balompié",17:"Manchester City FC",18:"Arsenal FC",19:"Liverpool FC",20:"Chelsea FC",21:"Manchester United FC",22:"Newcastle United FC",23:"Tottenham Hotspur FC",24:"Juventus FC",25:"FC Internazionale Milano",26:"AC Milan",27:"SSC Napoli",28:"AS Roma",29:"Atalanta BC",30:"SS Lazio",31:"Paris Saint-Germain FC",32:"Olympique de Marseille",33:"AS Monaco FC",34:"Lille OSC",35:"Olympique Lyonnais",36:"OGC Nice",37:"Racing Club de Lens"};
  // Curated game-kit palettes (not official kit artwork). Unknown palettes use a clearly marked neutral kit.
  const paletteRules=[
    [/AFC Bournemouth|Bournemouth/,"#bc2433","#151515","stripe"],[/Aston Villa|Burnley|West Ham/,"#791f3e","#8ec7e8"],[/Brighton|Huddersfield|Sheffield Wednesday|Wigan/,"#2362ac","#ffffff","stripe"],[/Fulham|Leeds|Preston|Derby|Swansea/,"#f4f4f4","#202020"],[/Sunderland|Sheffield United|Southampton|Stoke|Brentford/,"#d7203a","#ffffff","stripe"],[/Wolverhampton/,"#f7b621","#242424"],[/Nottingham Forest|Middlesbrough|Bristol City|Charlton|Barnsley|Wrexham/,"#d62035","#ffffff"],[/Crystal Palace/,"#244cba","#d8243c","stripe"],[/Everton|Leicester|Ipswich|Birmingham|Coventry|Portsmouth|Cardiff/,"#2456a6","#ffffff"],[/Queens Park Rangers|Reading/,"#2760b2","#ffffff","stripe"],[/Norwich/,"#f3d71b","#1a7d36"],[/Blackburn/,"#2865b1","#ffffff","stripe"],[/Millwall/,"#233b78","#ffffff"],[/Watford|Oxford United/,"#f3ce19","#171717"],[/Hull City/,"#e8a037","#161616","stripe"],
    [/Werder Bremen|Wolfsburg|Greuther Fürth/,"#238f43","#ffffff"],[/Hoffenheim|Schalke|Karlsruher|Darmstadt|Hertha|Bochum|Magdeburg|Bielefeld|Paderborn/,"#2455b7","#ffffff"],[/Augsburg|Köln|Union Berlin|Heidenheim|Mainz|Kaiserslautern|Düsseldorf|Hannover|Nürnberg/,"#c92339","#ffffff"],[/St\. Pauli/,"#694535","#ffffff"],[/Mönchengladbach|Hamburger SV|Elversberg|Preußen Münster/,"#f4f4f4","#202020"],[/Dresden|Braunschweig/,"#e4c42c","#222222"],[/Holstein Kiel/,"#224ea7","#d82341"],
    [/Girona|Granada|Almería|Sporting Gijón/,"#d62b3e","#ffffff","stripe"],[/Rayo Vallecano|Sevilla|Valencia/,"#f6f6f6","#b72339"],[/Real Oviedo|Getafe|Leganés|Tenerife|Deportivo de La Coruña/,"#2459b3","#ffffff"],[/Mallorca|Osasuna|Mirandés/,"#c62537","#182337"],[/Alavés|Espanyol|Málaga|Zaragoza/,"#2b65b7","#ffffff","stripe"],[/Levante/,"#244d9e","#a91d40","stripe"],[/Celta de Vigo/,"#8acbe8","#ffffff"],[/Elche|Córdoba/,"#f3f4ee","#2c8a47"],[/Las Palmas|Cádiz/,"#ead322","#224a96"],[/Valladolid/,"#6b459d","#ffffff","stripe"],
    [/Genoa|Bologna|Cagliari/,"#ae2039","#1f3567","stripe"],[/Lecce/,"#e7c335","#ca2339","stripe"],[/Sassuolo/,"#259d51","#202020","stripe"],[/Cremonese/,"#c32c3f","#9a9c9b","stripe"],[/Fiorentina/,"#6b42a3","#ffffff"],[/Como|Empoli|Pescara/,"#3467b7","#ffffff"],[/Pisa|Spezia|Udinese|Cesena|Ascoli/,"#25282b","#ffffff","stripe"],[/Parma/,"#f5f5f5","#252525"],[/Hellas Verona|Modena/,"#f2cd28","#264784"],[/Torino|Salernitana|Reggiana/,"#801f35","#ffffff"],[/Palermo/,"#e9a1b5","#222222"],
    [/Rennes|Brest|Guingamp/,"#cb273a","#222222"],[/Le Havre/,"#77c4e1","#243d6e"],[/Toulouse/,"#6f429e","#ffffff"],[/Auxerre|Metz|Paris FC|Strasbourg|Dunkerque|Bastia/,"#275baa","#ffffff"],[/Lorient/,"#ed7829","#202020"],[/Angers/,"#232323","#ffffff","stripe"],[/Nantes/,"#f2d72b","#24924b"],[/Montpellier/,"#223b73","#ef7d2c"],[/Saint-Étienne/,"#228748","#ffffff"],
    [/Antwerp|Standard Liège|Dender/,"#d12c3b","#ffffff"],[/Union Saint-Gilloise|Westerlo|Sint-Truidense/,"#f2d530","#214e99"],[/Cercle Brugge/,"#228249","#222222","stripe"],[/Club Brugge|Genk|Gent/,"#2455a9","#191919","stripe"],[/Anderlecht/,"#7651a7","#ffffff"],[/Mechelen/,"#e5bf27","#bd253b","stripe"],[/Charleroi|Leuven/,"#242424","#ffffff","stripe"],
    [/Sporting Clube de Portugal|Moreirense|Rio Ave/,"#218b4c","#ffffff","stripe"],[/Benfica|Gil Vicente|Santa Clara|Braga|AVS/,"#d52235","#ffffff"],[/FC Porto/,"#2253ae","#ffffff","stripe"],[/Guimarães|Casa Pia|Nacional/,"#f6f6f6","#222222"],[/Arouca|Estoril|Tondela/,"#e8c92b","#275aa4"],[/Famalicão/,"#263b72","#ffffff"],[/Alverca/,"#c52638","#2758a5"],
    [/Ajax|PSV|Feyenoord|Utrecht|Twente|Sparta Rotterdam|AZ/,"#d3263c","#ffffff","stripe"],[/Heerenveen|Zwolle|Telstar/,"#245caf","#ffffff","stripe"],[/Go Ahead Eagles/,"#db2839","#e9ce24"],[/NEC/,"#c62536","#208348","stripe"],[/Groningen/,"#238b48","#ffffff"],[/NAC Breda|Fortuna Sittard/,"#eacc26","#202020"],[/Heracles/,"#202020","#ffffff","stripe"],[/Volendam/,"#e8752d","#222222"],
    [/Flamengo|Sport Recife|SC Recife|Vitória/,"#cf2637","#222222","stripe"],[/Palmeiras/,"#227345","#ffffff"],[/Corinthians|Santos|Botafogo|Vasco|Atlético Mineiro|CA Mineiro/,"#242424","#ffffff","stripe"],[/Fluminense/,"#7c293e","#22774b","stripe"],[/São Paulo/,"#f6f6f6","#c32638"],[/Grêmio/,"#67b6e0","#222222","stripe"],[/Cruzeiro/,"#2654b3","#ffffff"],[/Internacional/,"#d32a3c","#ffffff"],[/Bahia|Fortaleza/,"#285bad","#d12337"],[/Mirassol/,"#e6c922","#228644"],[/Juventude/,"#28874a","#ffffff","stripe"],
    [/River Plate/,"#f5f5f5","#d32c3f"],[/Boca Juniors/,"#224998","#f5d435"],[/Racing Club|Atlético Tucumán|Gimnasia|Belgrano/,"#82bde7","#ffffff","stripe"],[/Independiente$|Huracán|Argentinos Juniors/,"#d32438","#ffffff"],[/San Lorenzo|Tigre/,"#28386e","#d12e40","stripe"],[/Rosario Central/,"#e9cd29","#253b75","stripe"],[/Newell's/,"#ca2939","#242424","stripe"],[/Estudiantes/,"#ce273b","#ffffff","stripe"],[/Vélez|Talleres/,"#f5f5f5","#253b76"],[/Lanús/,"#823046","#ffffff"],[/Banfield/,"#238449","#ffffff","stripe"],
    [/Sturm Graz|LASK|Grazer AK|SV Ried/,"#222222","#ffffff"],[/Rapid Wien|WSG Tirol/,"#21874c","#ffffff"],[/Austria Wien/,"#7550a4","#ffffff"],[/RB Salzburg/,"#f5f5f5","#ce263c"],[/Wolfsberger AC|SCR Altach/,"#f4f4f4","#252525"],[/Hartberg|Blau Weiß Linz/,"#2c62ae","#ffffff"]
  ];
  const teams=oldTeams.map(t=>({...t}));
  const hist={};
  for(const l of historical||[]) for(const [name,v] of Object.entries(l.table||{})) if(!hist[l.key.split(".")[0]+":"+name]||hist[l.key.split(".")[0]+":"+name].mp<v.mp) hist[l.key.split(".")[0]+":"+name]=v;
  const specs={};
  for(const l of dataset){
    const members=[]; const stats={};
    for(const [a,b,g,h] of l.prior||[]) for(const [n,x,y] of [[a,g,h],[b,h,g]]){const t=stats[n]??={mp:0,pts:0,gf:0,ga:0};t.mp++;t.pts+=x>y?3:x===y?1:0;t.gf+=x;t.ga+=y;}
    for(const name of l.names){
      let id=Number(Object.keys(aliases).find(k=>aliases[k]===name));
      if(!Number.isInteger(id)||id>=oldTeams.length||!teams[id]||teams[id].leagueKey)id=teams.length;
      const prev=teams[id];const p=paletteRules.find(x=>x[0].test(name));const h=hist[l.key.split(".")[0]+":"+name]||stats[name];const perf=h&&h.mp?clamp(l.base+(h.pts/h.mp-1.35)*8+(h.gf-h.ga)/h.mp*2,15,99):l.base;
      const squad=prev?.rating??clamp(l.base+(hash(name)%9-4)*.7+(perf-l.base)*.7,10,99);
      const rating=clamp(Math.round(.45*squad+.30*perf+.20*l.base+.05*perf),10,99);
      teams[id]={...prev,id,name:prev?.name||name,officialName:name,country:l.country,league:l.name,leagueKey:l.key,tier:l.tier,primary:prev?.primary||p?.[1]||"#6d8793",secondary:prev?.secondary||p?.[2]||"#eef1f3",pattern:prev?.pattern||p?.[3]||null,kitEstimated:!prev&&!p,rating,baseRating:rating,ratingEstimated:true,training:clamp(Math.round(l.base*.8+12),20,95),youth:clamp(Math.round(l.base*.85+5),20,96),source:l.source};
      members.push(id);
    }
    const ids=Object.fromEntries(members.map(i=>[teams[i].officialName,i]));
    specs[l.key]={...l,members,prior:(l.prior||[]).filter(x=>ids[x[0]]!==undefined&&ids[x[1]]!==undefined).map(([a,b,g,h])=>[ids[a],ids[b],g,h])};
  }
  const demo=teams.filter(t=>!t.leagueKey).map(t=>t.id);
  if(demo.length){for(const i of demo)Object.assign(teams[i],{country:"Altspielstand",league:"Demo-Liga",leagueKey:"demo",tier:1,baseRating:teams[i].rating,training:40,youth:40,legacy:true,ratingEstimated:true});specs.demo={key:"demo",country:"Altspielstand",name:"Demo-Liga",tier:1,base:40,season:"2025-26",members:demo,prior:[]};}
  const rank=c=>Object.values(c.table).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id-b.id);
  const row=id=>({id,mp:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});
  function add(c,a,b,g,h){for(const [id,x,y] of [[a,g,h],[b,h,g]]){const t=c.table[id];if(!t)throw Error("Unknown club in fixture");t.mp++;t.gf+=x;t.ga+=y;t.w+=+(x>y);t.d+=+(x===y);t.l+=+(x<y);t.pts+=x>y?3:x===y?1:0;}}
  function rr(ids,double=true){let a=ids.slice();if(a.length%2)a.push(-1);const rounds=[];for(let i=0;i<a.length-1;i++){const pairs=[];for(let j=0;j<a.length/2;j++){let h=a[j],v=a[a.length-1-j];if((i+j)%2)[h,v]=[v,h];if(h>=0&&v>=0)pairs.push([h,v]);}rounds.push(pairs);a.splice(1,0,a.pop());}return double?rounds.concat(rounds.map(r=>r.map(([a,b])=>[b,a]))):rounds;}
  const {internationalWindows,isInternational,leagueDays,bounds,migrateLeagueCalendar,deferLeague,wd,onOrAfter}=(function calendarEngine(){
 const wd=d=>new Date(d*DAY).getUTCDay(),yearAt=d=>new Date(d*DAY).getUTCFullYear(),onOrAfter=(d,w)=>d+(w-wd(d)+7)%7,monday=(y,m,d)=>onOrAfter(date(y,m,d),1);
 function internationalWindows(y){
  if(y===2025)return [[date(y,3,17),date(y,3,25)],[date(y,6,2),date(y,6,10)],[date(y,9,1),date(y,9,9)],[date(y,10,6),date(y,10,14)],[date(y,11,10),date(y,11,18)]];
  if(y===2026)return [[date(y,3,23),date(y,3,31)],[date(y,6,1),date(y,6,9)],[date(y,9,21),date(y,10,6)],[date(y,11,9),date(y,11,17)]];
  const a=monday(y,3,19),b=monday(y,6,1),c=monday(y,9,19),d=monday(y,11,7);return [[a,a+8],[b,b+8],[c,c+15],[d,d+8]];
 }
 const isInternational=d=>internationalWindows(yearAt(d)).some(([a,b])=>d>=a&&d<=b);
 function leagueBlocked(spec,d){
  if(isInternational(d))return true;
  const x=new Date(d*DAY),m=x.getUTCMonth()+1,n=x.getUTCDate(),y=x.getUTCFullYear(),country=spec.country;
  if(spec.season==="2025"){
   if((y-2026)%4===0&&d>=date(y,5,25)&&d<=date(y,7,y===2030?21:19))return true;
   if((y-2028)%4===0&&d>=date(y,6,9)&&d<=date(y,7,9))return true;
   if((y-2025)%4===0&&d>=date(y,6,14)&&d<=date(y,7,13))return true;
  }else if(country==="Österreich"&&((m===12&&n>=15)||m===1||m===2&&n<=4))return true;
  else if(country!=="England"&&((m===12&&n>=22)||m===1&&n<=5))return true;
  if(country==="Deutschland"&&spec.tier===1&&((m===8&&n<20)||(m===5&&n>=21)))return true;
  return false;
 }
 function leagueDays(spec,start,end,count){
  if(!count)return [];
  const allowed=[];for(let d=start;d<=end;d++)if(!leagueBlocked(spec,d))allowed.push(d);
  const weekends=allowed.filter(d=>wd(d)===6),midweeks=allowed.filter(d=>wd(d)===3);
  const choose=(arr,n)=>Array.from({length:n},(_,i)=>arr[Math.round(i*(arr.length-1)/Math.max(1,n-1))]);
  if(weekends.length>=count)return choose(weekends,count);
  const selected=new Set(weekends),needed=count-weekends.length;
  for(const d of choose(midweeks,Math.min(needed,midweeks.length)))selected.add(d);
  if(selected.size<count){for(const d of allowed){if(selected.size>=count)break;if(!selected.has(d)&&[...selected].every(x=>Math.abs(x-d)>=2))selected.add(d);}}
  if(selected.size<count){for(const d of allowed){if(selected.size>=count)break;selected.add(d);}}
  if(selected.size<count){let d=end;while(selected.size<count){d++;if(!leagueBlocked(spec,d)&&[...selected].every(x=>Math.abs(x-d)>=2))selected.add(d);}}
  return [...selected].sort((a,b)=>a-b).slice(0,count);
 }
 function bounds(spec,y,first){
  if(spec.season==="2025")return [first?date(2025,7,1):date(y,2,1),date(y,12,10)];
  const p=({"England":[8,9],"Deutschland":spec.tier===1?[8,20]:[8,1],"Spanien":[8,15],"Italien":[8,20],"Frankreich":[8,15],"Österreich":[7,25],"Belgien":[7,25],"Portugal":[8,8],"Niederlande":[8,8]})[spec.country]||[8,1];
  return [date(y,...p),(y+1-2026)%4===0?date(y+1,5,24):date(y+1,5,25)];
 }
 function migrateLeagueCalendar(w,locked){
  if(w.calendarVersion===2)return;
  for(const c of Object.values(w.leagues)){
   const spec=specs[c.key];if(!spec||c.round>=c.rounds.length)continue;
   const lockedHere=locked&&!locked.tournament&&locked.fixture?.key===c.key&&locked.fixture?.year===c.year&&locked.fixture?.round===c.round;
   const [start,end]=bounds(spec,c.year,c.year===2025),from=c.round+(lockedHere?1:0),floor=Math.max(start,w.day+(lockedHere?2:0),from?c.rounds[from-1].day+2:0);
   const days=leagueDays(spec,floor,Math.max(floor,end),c.rounds.length-from);
   for(let i=from;i<c.rounds.length;i++)c.rounds[i].day=days[i-from];
   if(c.rounds.at(-1)?.day>=c.rollover){const newDay=c.rounds.at(-1).day+1;for(const z of Object.values(w.leagues))if(specs[z.key].country===spec.country)z.rollover=Math.max(z.rollover,newDay);}
  }
  w.calendarVersion=2;
 }
 function deferLeague(w,fixture,after){
  const c=w.leagues[fixture?.key],spec=specs[fixture?.key];if(!c||!spec||c.year!==fixture.year||c.round!==fixture.round)return false;
  const first=c.rounds[c.round];if(!first||first.day>=after)return false;
  let previous=after-2;for(let i=c.round;i<c.rounds.length;i++){const r=c.rounds[i];let d=Math.max(r.day,previous+2);while(leagueBlocked(spec,d))d++;r.day=d;previous=d;}
  if(previous>=c.rollover){for(const z of Object.values(w.leagues))if(specs[z.key].country===spec.country)z.rollover=Math.max(z.rollover,previous+1);}
  return true;
 }
 return {internationalWindows,isInternational,leagueDays,bounds,migrateLeagueCalendar,deferLeague,wd,onOrAfter};
})();
  function season(spec,members,year,first=false){const calendar=spec.season==="2025",arg=spec.key==="ar.1";let [start,end]=bounds(spec,year,first);
    if(first&&calendar)start=date(2025,7,1);
    const c={key:spec.key,year,members:members.slice(),round:0,table:Object.fromEntries(members.map(id=>[id,row(id)])),results:[],scorers:{},rounds:[],rollover:calendar?date(year+1,1,1):date(year+1,7,1)};
    let rounds=rr(members,!arg);
    if(first&&spec.key.startsWith("br.")){const played=new Set();for(const [a,b,g,h] of spec.prior){if(c.table[a]&&c.table[b]&&!played.has(a+":"+b)){played.add(a+":"+b);add(c,a,b,g,h);}}rounds=rounds.map(r=>r.filter(([a,b])=>!played.has(a+":"+b))).filter(r=>r.length);}
    const dates=leagueDays(spec,start,end,rounds.length);c.rounds=rounds.map((pairs,i)=>({day:dates[i],pairs}));
    return c;
  }
  function create(){return {version:2,calendarVersion:2,day:date(2025,7,1),ratings:Object.fromEntries(teams.map(t=>[t.id,t.baseRating])),leagues:Object.fromEntries(Object.values(specs).map(s=>[s.key,season(s,s.members,2025,true)])),history:[],seasons:0};}
  const leagueFor=(w,id)=>Object.values(w.leagues).find(c=>c.members.includes(id));
  function next(w,id){const c=leagueFor(w,id);if(!c)return null;for(let i=c.round;i<c.rounds.length;i++){const p=c.rounds[i].pairs.find(p=>p.includes(id));if(p)return {key:c.key,year:c.year,round:i,day:c.rounds[i].day,home:p[0],away:p[1],opponent:p[0]===id?p[1]:p[0]};}return null;}
  const firstNames=["Alex","Daniel","Luca","Noah","Mateo","Leo","Felix","David","Luis","Jonas","Marco","Tom","Emil","Gabriel","Julian","Nico","Rafael","Victor"];
  const surnames={England:["Smith","Brown","Wilson","Taylor","Davies","Walker"],Deutschland:["Müller","Weber","Schmidt","Fischer","Wagner","Klein"],Österreich:["Gruber","Huber","Bauer","Steiner","Moser","Winkler"],Spanien:["García","López","Martínez","Santos","Ruiz","Moreno"],Italien:["Rossi","Bianchi","Conti","Ricci","Gallo","Costa"],Frankreich:["Martin","Bernard","Dubois","Laurent","Petit","Moreau"],Portugal:["Silva","Santos","Pereira","Costa","Ferreira","Oliveira"],Brasilien:["Silva","Santos","Almeida","Souza","Lima","Pereira"],Argentinien:["Pérez","Gómez","Romero","Fernández","Álvarez","Díaz"],Niederlande:["de Jong","Jansen","de Vries","Bakker","Visser","Smit"],Belgien:["Peeters","Janssens","Maes","Dubois","Willems","Jacobs"]};
  function legacySquad(w,id){const c=leagueFor(w,id),t=teams[id],year=c?.year||new Date(w.day*DAY).getUTCFullYear(),names=surnames[t.country]||surnames.Österreich;return Array.from({length:18},(_,i)=>{let g=0,r=rng(hash(id+":"+i)),birth=2025-18-Math.floor(r()*15);while(year-birth>36){birth+=19;g++;}r=rng(hash(id+":"+i+":"+g));const age=year-birth;return {id:id+"."+i+"."+g,name:firstNames[Math.floor(r()*firstNames.length)]+" "+names[Math.floor(r()*names.length)],age,position:i<2?"TW":i<7?"ABW":i<13?"MF":"ST",rating:clamp(Math.round(w.ratings[id]+(r()-.5)*17-(age<22?2:0)),1,99)};});}
  const people=globalThis.StartelfPeople?.({teams,specs,hash,rng,legacySquad});
  const squad=(w,id)=>people?.squad(w,id)||legacySquad(w,id);
  const F=globalThis.StartelfFootball;
  function leaguePlan(w,f,player){
    const seed=hash([w.simSeed||0,f.key,f.year,f.round,f.home,f.away].join(":"));
    const options={scope:f.key},sides=[f.home,f.away];
    const provided=player?{side:sides.indexOf(player.club),player}:null;
    const plan=F.prepare(...sides.map(id=>people.footballTeam(w,id,f.day,options)),{seed,rng,provided,detailed:w.trainerMode===true&&!w.preview});
    return {...plan,seed};
  }
  let archiveHook=null,fixtureHook=null;
  function playRound(w,c,provided){
    const round=c.round,rs=c.rounds[round],scope=c.key;
    for(const [a,b] of rs.pairs){
      const f={key:scope,year:c.year,round,home:a,away:b,day:rs.day};
      const supplied=provided&&provided.key===scope&&provided.year===c.year&&provided.round===round&&provided.home===a&&provided.away===b;
      const p=supplied?provided.player:null;
      const plan=supplied&&provided.plan||leaguePlan(w,f,p&&matchPlayer(p));
      const ledger=supplied?provided.ledger:null;
      const result=supplied?
        (ledger?F.settle(plan.sides,ledger,plan.seed,rng):F.restoreScore(plan,provided.score,p?.club===a?0:1,p,plan.seed,rng)):
        F.settle(plan.sides,plan.chances,plan.seed,rng);
      if(supplied){
        provided.applied=true;
        const row=result.rows[p?.club===a?0:1].find(x=>x.id==="player");
        if(row&&p.rating!=null)row.perf=Math.round(p.rating*10);
        result.best=F.bestPlayer(result.rows);
      }
      const [g,h]=result.score;
      add(c,a,b,g,h);
      const entry={day:rs.day,home:a,away:b,g,h,goals:result.goals,own:result.own,motm:result.best};
      c.results.unshift(entry);if(c.results.length>40)c.results.pop();
      people.recordResult(w,plan,result,rs.day,{scope,edition:c.year,year:c.year,sides:[a,b],books:[c.scorers,c.scorers]});
      fixtureHook?.(f,result,plan);
    }
    c.round++;
    if(c.round>=c.rounds.length)archiveHook?.(w,c,false);
  }
  function matchPlayer(p){
    const role=p.role||(p.position==="ST"?"ST":p.position==="ABW"?"CB":"CM");
    const rating=p.ratingStrength||p.strength||50;
    return {id:"player",name:p.name,role,club:p.club,birth:p.birth,minutes:p.minutes||0,start:p.start??0,
      rating,form:p.form??50,fitness:p.fitness??90,trust:p.trust??55,
      attributes:p.attributes||F.traits(rating,role,rng(hash(p.name)))};
  }
  const exchanges={England:[3,3,4],Deutschland:[2],Spanien:[3],Italien:[3],Frankreich:[2],Brasilien:[4],Österreich:[1]};
  function rollover(w,country,day){const group=Object.values(w.leagues).filter(c=>specs[c.key].country===country&&c.rollover===day).sort((a,b)=>specs[a.key].tier-specs[b.key].tier);if(!group.length)return;
    const standings=group.map(c=>rank(c)),members=group.map(c=>c.members.slice());for(let i=0;i<group.length;i++){const c=group[i],list=standings[i];people?.closeSeason(w,c,list,day);archiveHook?.(w,c,true);w.history.unshift({key:c.key,year:c.year,winner:list[0]?.id,runnerUp:list[1]?.id,pts:list[0]?.pts||0,top:Object.values(c.scorers).sort((a,b)=>b.g-a.g)[0]||null});for(const t of list){const r=rng(hash(t.id+":"+c.year));const change=clamp((t.pts/Math.max(1,t.mp)-1.38)*1.8+(r()-.5)*3+(teams[t.id].baseRating-w.ratings[t.id])*.045,-4,4);w.ratings[t.id]=clamp(Math.round(w.ratings[t.id]+change),8,99);}}
    for(let i=0;i<group.length-1;i++){if(specs[group[i+1].key].tier!==specs[group[i].key].tier+1)continue;const n=Math.min(exchanges[country]?.[i]||2,Math.floor(members[i].length/3),Math.floor(members[i+1].length/3));const down=standings[i].slice(-n).map(x=>x.id),up=standings[i+1].slice(0,n).map(x=>x.id);members[i]=members[i].filter(id=>!down.includes(id)).concat(up);members[i+1]=members[i+1].filter(id=>!up.includes(id)).concat(down);}
    for(let i=0;i<group.length;i++){const c=group[i];w.leagues[c.key]=season(specs[c.key],members[i],c.year+1);}
    if(w.history.length>720)w.history.length=720;
  }
  function advance(w,target,provided=null){if(!Number.isFinite(target)||target<w.day)throw Error("Invalid calendar date");let guard=0;while(guard++<30000){let first=Infinity,chosen=null,roll=false;for(const c of Object.values(w.leagues)){const r=c.rounds[c.round];const d=r?r.day:c.rollover;if(d<first){first=d;chosen=c;roll=!r;}}if(!chosen||first>target)break;if(roll)rollover(w,specs[chosen.key].country,first);else playRound(w,chosen,provided);}
    if(guard>=30000)throw Error("Calendar loop limit");w.day=target;if(provided&&!provided.applied)throw Error("Player match was not applied");
  }
  function rating(w,id){return w?.ratings?.[id]??teams[id]?.rating??40;}
  function dateLabel(w){return iso(w.day).split("-").reverse().join(".");}
  return {teams,specs,date,iso,create,next,advance,leagueFor,rank,rating,squad,people,dateLabel,hash,rng,rr,setArchiveHook:fn=>{archiveHook=fn;},setFixtureHook:fn=>{fixtureHook=fn;},leaguePlan,matchPlayer,internationalWindows,isInternational,leagueDays,migrateLeagueCalendar,deferLeague,wd,onOrAfter};
};
