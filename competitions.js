/* FIFA association membership: https://www.fifa.ke/associations/ ; simulated ratings and simplified competition rules. */
window.StartelfCompetitionEngine = function StartelfCompetitionEngine(E){
  "use strict";
  const lists={
    UEFA:"ALB:AL:Albanien|AND:AD:Andorra|ARM:AM:Armenien|AUT:AT:Österreich|AZE:AZ:Aserbaidschan|BLR:BY:Belarus|BEL:BE:Belgien|BIH:BA:Bosnien und Herzegowina|BUL:BG:Bulgarien|CRO:HR:Kroatien|CYP:CY:Zypern|CZE:CZ:Tschechien|DEN:DK:Dänemark|ENG:GB:England|EST:EE:Estland|FRO:FO:Färöer|FIN:FI:Finnland|FRA:FR:Frankreich|GEO:GE:Georgien|GER:DE:Deutschland|GIB:GI:Gibraltar|GRE:GR:Griechenland|HUN:HU:Ungarn|ISL:IS:Island|ISR:IL:Israel|ITA:IT:Italien|KAZ:KZ:Kasachstan|KOS:XK:Kosovo|LVA:LV:Lettland|LIE:LI:Liechtenstein|LTU:LT:Litauen|LUX:LU:Luxemburg|MLT:MT:Malta|MDA:MD:Moldau|MNE:ME:Montenegro|NED:NL:Niederlande|MKD:MK:Nordmazedonien|NIR:GB:Nordirland|NOR:NO:Norwegen|POL:PL:Polen|POR:PT:Portugal|IRL:IE:Irland|ROU:RO:Rumänien|RUS:RU:Russland|SMR:SM:San Marino|SCO:GB:Schottland|SRB:RS:Serbien|SVK:SK:Slowakei|SVN:SI:Slowenien|ESP:ES:Spanien|SWE:SE:Schweden|SUI:CH:Schweiz|TUR:TR:Türkei|UKR:UA:Ukraine|WAL:GB:Wales",
    CAF:"ALG:DZ:Algerien|ANG:AO:Angola|BEN:BJ:Benin|BOT:BW:Botswana|BFA:BF:Burkina Faso|BDI:BI:Burundi|CMR:CM:Kamerun|CPV:CV:Kap Verde|CTA:CF:Zentralafrikanische Republik|CHA:TD:Tschad|COM:KM:Komoren|CGO:CG:Kongo|COD:CD:DR Kongo|CIV:CI:Elfenbeinküste|DJI:DJ:Dschibuti|EGY:EG:Ägypten|EQG:GQ:Äquatorialguinea|ERI:ER:Eritrea|SWZ:SZ:Eswatini|ETH:ET:Äthiopien|GAB:GA:Gabun|GAM:GM:Gambia|GHA:GH:Ghana|GUI:GN:Guinea|GNB:GW:Guinea-Bissau|KEN:KE:Kenia|LES:LS:Lesotho|LBR:LR:Liberia|LBY:LY:Libyen|MAD:MG:Madagaskar|MWI:MW:Malawi|MLI:ML:Mali|MTN:MR:Mauretanien|MRI:MU:Mauritius|MAR:MA:Marokko|MOZ:MZ:Mosambik|NAM:NA:Namibia|NIG:NE:Niger|NGA:NG:Nigeria|RWA:RW:Ruanda|STP:ST:São Tomé und Príncipe|SEN:SN:Senegal|SEY:SC:Seychellen|SLE:SL:Sierra Leone|SOM:SO:Somalia|RSA:ZA:Südafrika|SSD:SS:Südsudan|SDN:SD:Sudan|TAN:TZ:Tansania|TOG:TG:Togo|TUN:TN:Tunesien|UGA:UG:Uganda|ZAM:ZM:Sambia|ZIM:ZW:Simbabwe",
    AFC:"AFG:AF:Afghanistan|AUS:AU:Australien|BHR:BH:Bahrain|BAN:BD:Bangladesch|BHU:BT:Bhutan|BRU:BN:Brunei|CAM:KH:Kambodscha|CHN:CN:China|TPE:TW:Chinesisch Taipeh|PRK:KP:Nordkorea|GUM:GU:Guam|HKG:HK:Hongkong|IND:IN:Indien|IDN:ID:Indonesien|IRN:IR:Iran|IRQ:IQ:Irak|JPN:JP:Japan|JOR:JO:Jordanien|KOR:KR:Südkorea|KUW:KW:Kuwait|KGZ:KG:Kirgisistan|LAO:LA:Laos|LBN:LB:Libanon|MAC:MO:Macau|MAS:MY:Malaysia|MDV:MV:Malediven|MNG:MN:Mongolei|MYA:MM:Myanmar|NEP:NP:Nepal|OMA:OM:Oman|PAK:PK:Pakistan|PLE:PS:Palästina|PHI:PH:Philippinen|QAT:QA:Katar|KSA:SA:Saudi-Arabien|SGP:SG:Singapur|SRI:LK:Sri Lanka|SYR:SY:Syrien|TJK:TJ:Tadschikistan|THA:TH:Thailand|TLS:TL:Timor-Leste|TKM:TM:Turkmenistan|UAE:AE:Vereinigte Arabische Emirate|UZB:UZ:Usbekistan|VIE:VN:Vietnam|YEM:YE:Jemen",
    CONCACAF:"AIA:AI:Anguilla|ATG:AG:Antigua und Barbuda|ARU:AW:Aruba|BAH:BS:Bahamas|BRB:BB:Barbados|BLZ:BZ:Belize|BER:BM:Bermuda|VGB:VG:Britische Jungferninseln|CAN:CA:Kanada|CAY:KY:Kaimaninseln|CRC:CR:Costa Rica|CUB:CU:Kuba|CUW:CW:Curaçao|DMA:DM:Dominica|DOM:DO:Dominikanische Republik|SLV:SV:El Salvador|GRN:GD:Grenada|GUA:GT:Guatemala|GUY:GY:Guyana|HAI:HT:Haiti|HON:HN:Honduras|JAM:JM:Jamaika|MEX:MX:Mexiko|MSR:MS:Montserrat|NCA:NI:Nicaragua|PAN:PA:Panama|PUR:PR:Puerto Rico|SKN:KN:St. Kitts und Nevis|LCA:LC:St. Lucia|VIN:VC:St. Vincent und die Grenadinen|SUR:SR:Suriname|TCA:TC:Turks- und Caicosinseln|TRI:TT:Trinidad und Tobago|USA:US:USA|VIR:VI:Amerikanische Jungferninseln",
    CONMEBOL:"ARG:AR:Argentinien|BOL:BO:Bolivien|BRA:BR:Brasilien|CHI:CL:Chile|COL:CO:Kolumbien|ECU:EC:Ecuador|PAR:PY:Paraguay|PER:PE:Peru|URU:UY:Uruguay|VEN:VE:Venezuela",
    OFC:"ASA:AS:Amerikanisch-Samoa|COK:CK:Cookinseln|FIJ:FJ:Fidschi|NCL:NC:Neukaledonien|NZL:NZ:Neuseeland|PNG:PG:Papua-Neuguinea|SAM:WS:Samoa|SOL:SB:Salomonen|TAH:PF:Tahiti|TGA:TO:Tonga|VAN:VU:Vanuatu"
  };
  const top={ARG:95,ESP:94,FRA:94,ENG:93,BRA:92,POR:92,GER:91,NED:88,BEL:87,ITA:87,URU:86,COL:85,CRO:85,MAR:83,JPN:81,SUI:81,AUT:81,DEN:81,USA:80,MEX:80,SEN:79,IRN:79,KOR:78,ECU:78,TUR:79,UKR:77,NOR:77,SWE:76,POL:76,SRB:76,EGY:75,AUS:76,NGA:75,ALG:75,CIV:75,CAN:75,CRC:69,CHI:74,PAR:74,PER:72,VEN:72,BOL:66,PAN:70,TUN:70,NZL:66,GHA:70,SCO:75,WAL:74,IRL:73,CZE:76,SVK:73,SVN:73,HUN:74,ROU:74,GRE:74,ISR:68,RUS:76,KSA:69,QAT:68,UZB:69,IRQ:68,JOR:68,JAM:68,MLI:72,CMR:72,RSA:69,GEO:70,ISL:65,FIN:64,SMR:12,GIB:18,LIE:23,AND:25,ASA:11,TGA:13,ANG:60};
  const kits={AUT:["#d32336","#ffffff"],GER:["#f6f6f6","#202020"],ARG:["#81c9e8","#ffffff","stripe"],BRA:["#edcf29","#248b49"],ESP:["#c42134","#efc936"],FRA:["#234579","#ffffff"],ENG:["#f8f8f8","#26355b"],ITA:["#2457b0","#ffffff"],POR:["#bc2339","#258247"],NED:["#ef7925","#202020"],BEL:["#bd2637","#efce30"],CRO:["#d3223c","#ffffff","stripe"],SUI:["#ce2339","#ffffff"],JPN:["#2455b7","#ffffff"],MAR:["#c72639","#218a48"],USA:["#ffffff","#23416e"],MEX:["#258345","#ffffff"],URU:["#80c3e6","#222222"],COL:["#f0d427","#244c9a"],ECU:["#f0d427","#254c9a"],SWE:["#edcf27","#2656a8"],NOR:["#cc273d","#ffffff"],DEN:["#cd2639","#ffffff"],POL:["#f8f8f8","#d1263c"],TUR:["#d7273a","#ffffff"],SEN:["#26944f","#efd131"],EGY:["#cb2639","#ffffff"],NGA:["#218b4c","#ffffff"],NZL:["#ffffff","#171717"]};
  const nations={};
  for(const [conf,list] of Object.entries(lists))for(const entry of list.split("|")){const [code,iso,name]=entry.split(":");const id="n:"+code,p=kits[code]||["#738b9b","#f1f3f5"],base=top[code]??Math.round(({UEFA:55,CAF:52,AFC:47,CONCACAF:43,CONMEBOL:67,OFC:29}[conf])+(E.hash(code)%21)-10);nations[id]={id,code,name,iso,conf,baseRating:base,primary:p[0],secondary:p[1],pattern:p[2]||null,kitEstimated:!kits[code]};}
  const extras={};
  const external=[
    ["AFC","Al Hilal","KSA",81,"#2456b1","#ffffff"],["AFC","Al Ain FC","UAE",70,"#7651a7","#ffffff"],["AFC","Ulsan HD","KOR",73,"#2455b7","#edc42b"],["AFC","Urawa Red Diamonds","JPN",75,"#ce2439","#222222"],["AFC","Al Nassr","KSA",79,"#f0cf24","#224da0"],["AFC","Al Ahli","KSA",78,"#248a47","#ffffff"],["AFC","Kawasaki Frontale","JPN",73,"#69bdeb","#222222"],["AFC","Vissel Kobe","JPN",73,"#7f293b","#ffffff"],
    ["CAF","Al Ahly FC","EGY",76,"#cc2438","#ffffff"],["CAF","Espérance de Tunis","TUN",71,"#e8c62c","#cf2636"],["CAF","Mamelodi Sundowns","RSA",71,"#f1d22a","#245aaf"],["CAF","Wydad AC","MAR",70,"#cf263a","#ffffff"],["CAF","Pyramids FC","EGY",73,"#81bde4","#ffffff"],["CAF","Zamalek SC","EGY",70,"#ffffff","#d62339"],
    ["CONCACAF","Inter Miami CF","USA",77,"#efa0bf","#202020"],["CONCACAF","Los Angeles FC","USA",75,"#242424","#d3a840"],["CONCACAF","Seattle Sounders FC","USA",73,"#328e48","#2459a7"],["CONCACAF","CF Monterrey","MEX",78,"#253d6d","#ffffff"],["CONCACAF","CF Pachuca","MEX",76,"#2455a9","#ffffff"],["CONCACAF","Club América","MEX",80,"#f0d329","#253d6c"],["CONCACAF","Cruz Azul","MEX",80,"#2255b1","#ffffff"],["CONCACAF","Tigres UANL","MEX",78,"#e9b929","#2457ad"],["CONCACAF","Columbus Crew","USA",74,"#efcc28","#222222"],["CONCACAF","Deportivo Saprissa","CRC",63,"#713b83","#ffffff"],
    ["OFC","Auckland City FC","NZL",53,"#254f9b","#ffffff"],["OFC","Hekari United","PNG",36,"#ce273c","#ffffff"],["OFC","AS Pirae","TAH",43,"#ef7a2c","#ffffff"],["OFC","Rewa FC","FIJ",40,"#d32537","#ffffff"],
    ["CONMEBOL","Peñarol","URU",75,"#efcf26","#222222"],["CONMEBOL","Nacional","URU",74,"#f8f8f8","#254d99"],["CONMEBOL","LDU Quito","ECU",73,"#f8f8f8","#252525"],["CONMEBOL","Independiente del Valle","ECU",75,"#244e9d","#222222"],["CONMEBOL","Atlético Nacional","COL",74,"#238f46","#ffffff"],["CONMEBOL","Millonarios","COL",72,"#2256b0","#ffffff"],["CONMEBOL","Colo-Colo","CHI",73,"#ffffff","#222222"],["CONMEBOL","Olimpia","PAR",72,"#ffffff","#222222"],
    ["UEFA","Celtic FC","SCO",74,"#258e48","#ffffff"],["UEFA","Rangers FC","SCO",72,"#2355b0","#ffffff"],["UEFA","Galatasaray","TUR",81,"#e9a22a","#b92336"],["UEFA","Fenerbahçe","TUR",79,"#eac82a","#233f75"],["UEFA","FC København","DEN",73,"#ffffff","#2555a4"],["UEFA","FC Basel","SUI",69,"#2454a6","#c7263d"],["UEFA","Shakhtar Donetsk","UKR",74,"#ed792a","#222222"],["UEFA","Olympiacos","GRE",74,"#d42639","#ffffff"]
  ];
  for(const [conf,name,code,rating,primary,secondary] of external){const id="x:"+name;extras[id]={id,conf,name,country:nations["n:"+code]?.name||code,baseRating:rating,primary,secondary};}
  const countryConf=Object.fromEntries(Object.values(nations).map(n=>[n.name,n.conf]));
  const domesticNames={England:"FA Cup",Deutschland:"DFB-Pokal",Spanien:"Copa del Rey",Italien:"Coppa Italia",Frankreich:"Coupe de France",Belgien:"Belgischer Pokal",Portugal:"Taça de Portugal",Niederlande:"KNVB Beker",Brasilien:"Copa do Brasil",Argentinien:"Copa Argentina",Österreich:"ÖFB-Cup"};
  const specs=[];
  const def=(key,name,type,conf,month,day,endMonth,endDay,opts={})=>specs.push({key,name,type,conf,month,day,endMonth,endDay,cycle:1,anchor:2025,...opts});
  for(const [country,name] of Object.entries(domesticNames))def("dom:"+country,name,"club",country,8,15,5,15,{mode:"ko",domestic:true,cross:true});
  def("efl","EFL Cup","club","England",8,5,3,15,{mode:"ko",domestic:true,cross:true});
  for(const country of Object.keys(domesticNames))def("super:"+country,country+" Supercup","club",country,7,25,7,25,{mode:"ko",domestic:true,supercup:true});
  def("ucl","Champions League","club","UEFA",9,15,5,30,{size:36,mode:"league36",cross:true,level:0});
  def("uel","Europa League","club","UEFA",9,18,5,22,{size:36,mode:"league36",cross:true,level:1});
  def("uecl","Conference League","club","UEFA",10,2,5,28,{size:36,mode:"league36",cross:true,level:2,games:6});
  def("usuper","UEFA Super Cup","club","UEFA",8,12,8,12,{mode:"ko",size:2,champions:["ucl","uel"]});
  def("lib","Copa Libertadores","club","CONMEBOL",2,12,11,28,{size:32,mode:"group",level:0});
  def("sud","Copa Sudamericana","club","CONMEBOL",3,5,11,21,{size:32,mode:"group",level:1});
  def("rec","Recopa Sudamericana","club","CONMEBOL",2,6,2,6,{size:2,mode:"ko",champions:["lib","sud"]});
  def("acl","AFC Champions League Elite","club","AFC",9,10,5,12,{size:8,mode:"group",cross:true,level:0});
  def("acl2","AFC Champions League Two","club","AFC",9,17,5,19,{size:8,mode:"ko",cross:true,level:1});
  def("cafcl","CAF Champions League","club","CAF",9,8,5,10,{size:6,mode:"ko",cross:true,level:0});
  def("cafcc","CAF Confederation Cup","club","CAF",9,16,5,18,{size:6,mode:"ko",cross:true,level:1});
  def("ccc","CONCACAF Champions Cup","club","CONCACAF",2,5,6,5,{size:10,mode:"ko",level:0});
  def("ofccl","OFC Champions League","club","OFC",3,18,5,5,{size:4,mode:"group",level:0});
  def("cwc","Klub-Weltmeisterschaft","club","ALL",6,14,7,13,{size:32,mode:"group",cycle:4,anchor:2025,level:0,cross:false});
  def("inter","FIFA Interkontinental-Pokal","club","ALL",12,5,12,18,{size:6,mode:"ko",champions:["ucl","lib","acl","cafcl","ccc","ofccl"]});
  const allocations={UEFA:16,CAF:9,AFC:8,CONCACAF:3,CONMEBOL:6,OFC:1};
  for(const conf of Object.keys(lists))def("qual:"+conf,"WM-Qualifikation · "+conf,"nation",conf,9,3,3,24,{cycle:4,anchor:2025,cross:true,mode:"qual",qual:true,limit:allocations[conf]});
  def("wc","Weltmeisterschaft","nation","ALL",6,11,7,19,{mode:"group",size:48,cycle:4,anchor:2026,wc:true});
  def("euro","Europameisterschaft","nation","UEFA",6,12,7,12,{mode:"group",size:24,cycle:4,anchor:2028});
  def("unl","UEFA Nations League","nation","UEFA",9,3,6,14,{mode:"group",size:16,cycle:2,anchor:2026,cross:true});
  def("copa","Copa América","nation","CONMEBOL",6,15,7,14,{mode:"group",size:16,cycle:4,anchor:2028});
  def("afcon","Africa Cup of Nations","nation","CAF",12,21,1,18,{mode:"group",size:24,cycle:2,anchor:2025,cross:true});
  def("asian","AFC Asian Cup","nation","AFC",1,7,2,5,{mode:"group",size:24,cycle:4,anchor:2027});
  def("gold","CONCACAF Gold Cup","nation","CONCACAF",6,12,7,10,{mode:"group",size:16,cycle:2,anchor:2027});
  def("cnl","CONCACAF Nations League","nation","CONCACAF",9,7,3,26,{mode:"group",size:16,cycle:2,anchor:2026,cross:true});
  def("ofcn","OFC Nations Cup","nation","OFC",6,15,7,1,{mode:"group",size:8,cycle:4,anchor:2028});
  def("olympic","Olympisches Fußballturnier · U23","nation","ALL",7,20,8,10,{mode:"group",size:16,cycle:4,anchor:2028,age:23});
  def("u17wc","U17-Weltmeisterschaft","nation","ALL",11,3,11,27,{mode:"group",size:48,age:17});
  def("u20wc","U20-Weltmeisterschaft","nation","ALL",9,27,10,19,{mode:"group",size:24,cycle:2,anchor:2025,age:20});
  def("u21euro","U21-Europameisterschaft","nation","UEFA",6,10,6,28,{mode:"group",size:16,cycle:2,anchor:2027,age:21});
  def("u19euro","U19-Europameisterschaft","nation","UEFA",6,12,6,28,{mode:"group",size:8,age:19});
  def("u17euro","U17-Europameisterschaft","nation","UEFA",5,15,6,2,{mode:"group",size:8,age:17});
  def("friendly","Internationale Freundschaftsspiele","nation","ALL",3,20,3,27,{mode:"friendly"});
  const map=Object.fromEntries(specs.map(s=>[s.key,s]));
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function team(w,c,id){if(id?.startsWith("c:")){const t=E.teams[+id.slice(2)];return {...t,id,rating:E.rating(w,t.id),conf:countryConf[t.country]||"UEFA"};}const t=nations[id]||extras[id];return t?{...t,rating:c.ratings[id]??t.baseRating}:null;}
  const strength=(w,c,id)=>team(w,c,id)?.rating??35;
  const calendar=(function tournamentCalendar(){
 const D=E.date,W=E.wd,df=(y,list)=>list.map(([m,d,o=0])=>D(y+o,m,d));
 const align=(d,w)=>{const x=d+(w-W(d)+7)%7;return x-d>3?x-7:x;};
 const windows=(y,m)=>E.internationalWindows(y).find(([a])=>new Date(a*86400000).getUTCMonth()+1===m);
 const points=(a,b,n)=>Array.from({length:n},(_,i)=>n===1?b:Math.round(a+(b-a)*i/(n-1)));
 const pick=(a,n)=>!n?[]:n===1?[a.at(-1)]:n===a.length?a.slice():n>a.length?points(a[0],a.at(-1),n):Array.from({length:n},(_,i)=>a[Math.round(i*(a.length-1)/(n-1))]);
 const fit=(preferred,floor,deadline,gap=3)=>{const n=preferred.length;if(!n)return [];const end=Math.max(deadline,floor+(n-1)*gap);let previous=floor-gap;return preferred.map((d,i)=>previous=Math.max(previous+gap,Math.min(end-(n-i-1)*gap,d),floor));};
 // One representative date per matchday; knockout rounds retain the game's single-leg format.
 const exact={
  ucl:{2025:[[9,16],[9,30],[10,21],[11,4],[11,25],[12,9],[1,20,1],[1,28,1]],2026:[[9,8],[10,13],[10,20],[11,3],[11,24],[12,8],[1,19,1],[1,27,1]]},
  uel:{2025:[[9,25],[10,2],[10,23],[11,6],[11,27],[12,11],[1,22,1],[1,29,1]],2026:[[9,17],[10,15],[10,22],[11,5],[11,26],[12,10],[1,21,1],[1,28,1]]},
  uecl:{2025:[[10,2],[10,23],[11,6],[11,27],[12,11],[12,18]],2026:[[10,15],[10,22],[11,5],[11,26],[12,10],[12,17]]}
 };
 const exactKO={
  ucl:{2025:[[3,10,1],[4,7,1],[4,28,1],[5,30,1]],2026:[[3,9,1],[4,6,1],[4,27,1],[6,5,1]]},
  uel:{2025:[[3,12,1],[4,9,1],[4,30,1],[5,20,1]],2026:[[3,11,1],[4,8,1],[4,29,1],[5,26,1]]},
  uecl:{2025:[[3,12,1],[4,9,1],[4,30,1],[5,27,1]],2026:[[3,11,1],[4,8,1],[4,29,1],[6,2,1]]}
 };
 function uefaGroup(k,y){if(exact[k][y])return df(y,exact[k][y]);let previous=-Infinity;return df(y,exact[k][2026]).map(d=>{let x=align(d,k==="ucl"?2:4);while(E.isInternational(x)||x<previous+3)x+=7;previous=x;return x;});}
 function uefaKO(k,y){if(exactKO[k][y])return df(y,exactKO[k][y]);return df(y,[[3,10,1],[4,7,1],[4,28,1],k==="ucl"?[5,30,1]:k==="uel"?[5,20,1]:[5,27,1]]).map((d,i)=>align(d,i===3?k==="ucl"?6:3:k==="ucl"?2:4));}
 function nationalAutumn(y){const sep=windows(y,9),oct=windows(y,10),nov=windows(y,11);return y===2025?[sep[0]+3,sep[0]+6,oct[0]+3,oct[0]+6,nov[0]+3,nov[0]+6]:[sep[0]+3,sep[0]+6,sep[0]+10,sep[0]+13,nov[0]+3,nov[0]+6];}
 function bounds(s,y){
  const k=s.key;if(exact[k])return [uefaGroup(k,y)[0],uefaKO(k,y).at(-1)];
  if(k==="wc")return y===2030?[D(y,6,8),D(y,7,21)]:[D(y,6,11),D(y,7,19)];
  if(k==="euro")return [D(y,6,9),D(y,7,9)];
  if(k==="afcon")return y===2027?[D(y,6,19),D(y,7,17)]:y===2025?[D(y,12,21),D(y+1,1,18)]:[D(y,6,18),D(y,7,16)];
  if(k==="asian")return y===2027?[D(y,12,23),D(y+1,1,21)]:[D(y,1,7),D(y,2,5)];
  if(k==="u17wc"&&y===2026)return [D(y,11,19),D(y,12,13)];
  if(k==="unl")return [nationalAutumn(y)[0],y===2026?D(y+1,6,13):windows(y+1,6)[1]];
  if(k.startsWith("qual:")||k==="cnl")return [nationalAutumn(y)[0],windows(y+1,3)[1]];
  if(k==="friendly"){const a=windows(y,6);return [a[0]+3,a[0]+6];}
  if(k==="lib"||k==="sud")return [D(y,4,7),D(y,11,k==="lib"?28:21)];
  if(k==="rec")return [D(y,2,25),D(y,2,25)];
  if(k==="usuper"){const d=y===2025?D(y,8,13):align(D(y,8,12),3);return [d,d];}
  if(k.startsWith("super:")){const country=k.slice(6),d=country==="Spanien"?align(D(y+1,1,12),0):country==="Italien"?align(D(y,12,20),0):country==="Deutschland"?align(D(y,8,16),6):align(D(y,8,3),0);return [d,d];}
  if(k==="dom:Deutschland")return [D(y,8,y===2026?21:15),y===2025?D(2026,5,23):y===2026?D(2027,5,29):align(D(y+1,5,25),6)];
  if(k==="dom:England")return [D(y,8,2),y===2025?D(y+1,5,16):align(D(y+1,5,18),6)];
  if(k==="dom:Österreich")return [D(y,7,25),D(y+1,5,1)];
  if(k==="dom:Brasilien")return [D(y,2,18),D(y,11,25)];
  if(k==="dom:Argentinien")return [D(y,2,18),D(y,12,5)];
  if(k==="dom:Spanien")return [D(y,10,28),align(D(y+1,4,25),6)];
  if(k==="dom:Frankreich")return [D(y,9,15),align(D(y+1,5,23),6)];
  return [D(y,s.month,s.day),D(y+(s.cross?1:0),s.endMonth,s.endDay)];
 }
 function koSlots(s,y){
  const k=s.key,[a,b]=bounds(s,y);
  if(exact[k])return uefaKO(k,y);
  if(k==="unl")return [windows(y+1,3)[0]+3,y===2026?D(y+1,6,9):b-4,b];
  if(k==="cnl")return [windows(y+1,3)[0]+1,windows(y+1,3)[0]+4,b];
  if(k==="lib"||k==="sud")return df(y,[[8,12],[9,16],[10,21],[11,k==="lib"?28:21]]).map((d,i)=>i===3?d:align(d,k==="lib"?3:4));
  if(k==="dom:Deutschland")return df(y,[[8,y===2026?21:15],[9,2],[10,y===2026?27:28],[12,y===2026?1:2],[2,3,1],[4,21,1]]).concat(b);
  if(k==="dom:England")return df(y,[[8,2],[9,6],[10,25],[11,29],[1,10,1],[2,14,1],[3,7,1],[4,25,1]]).concat(b);
  if(k==="efl")return df(y,[[8,12],[8,26],[9,23],[10,28],[12,16],[1,14,1],[3,15,1]]);
  if(k==="dom:Österreich")return df(y,[[7,25],[8,27],[10,29],[2,6,1],[4,1,1],[5,1,1]]);
  if(k==="dom:Spanien")return df(y,[[10,28],[12,2],[1,7,1],[1,14,1],[2,4,1],[3,4,1]]).concat(b);
  if(k==="dom:Frankreich")return df(y,[[9,17],[10,15],[11,15],[12,20],[1,10,1],[2,4,1],[3,4,1],[4,22,1]]).concat(b);
  if(s.domestic&&!s.supercup)return points(a,b,8).map((d,i)=>i===7?b:align(d,3));
  if(k==="acl"||k==="acl2")return df(y,[[9,16],[10,21],[12,9],[2,17,1],[3,11,1],[4,21,1]]).concat(b);
  if(k==="cafcl"||k==="cafcc")return df(y,[[9,12],[10,23],[2,13,1],[4,10,1]]).concat(b);
  if(k==="ccc")return df(y,[[2,11],[3,11],[4,8],[4,29]]).concat(b);
  if(k==="inter")return points(a,b,4);
  if(s.supercup||s.champions&&s.size===2||a===b)return [b];
  return [];
 }
 function groupSlots(s,y){
  const k=s.key,[a,b]=bounds(s,y);
  if(exact[k])return uefaGroup(k,y);
  if(k.startsWith("qual:")){const mar=windows(y+1,3);return nationalAutumn(y).concat(mar[0]+3,mar[0]+6);}
  if(k==="unl"||k==="cnl")return nationalAutumn(y);
  if(k==="friendly")return [a,b];
  if(k==="lib"||k==="sud")return df(y,[[4,8],[4,15],[4,29],[5,6],[5,20],[5,27]]).map(d=>align(d,k==="lib"?3:4));
  if(k==="acl")return df(y,[[9,16],[10,21],[11,25],[12,9],[2,10,1],[2,17,1]]);
  if(k==="ofccl")return points(a,a+10,3);
  return points(a,a+Math.round((b-a)*.36),3);
 }
 function phaseDates(t,s,minDay,locked=null){
  const [a,b]=bounds(s,t.year);let count,preferred,deadline;
  if(t.phase==="ko"){
   const size=t.pairs.length*2+t.byes.length;count=Math.max(1,Math.ceil(Math.log2(size)));
   const slots=koSlots(s,t.year);
   if(slots.length){preferred=s.mode==="ko"&&t.round===0?pick(slots,count):slots.length>=count?slots.slice(-count):pick(slots,count);}
   else preferred=points(s.mode==="ko"?a:Math.round(a+(b-a)*.48),b,count);
   deadline=b;
  }else if(t.phase==="friendly"){preferred=[a];deadline=b;}
  else{const slots=groupSlots(s,t.year),all=pick(slots,Math.max(1,t.rounds?.length||0));preferred=all.slice(t.round);if(!preferred.length)preferred=[slots.at(-1)];deadline=slots.at(-1);}
  if(locked!==null)return [locked,...fit(preferred.slice(1),Math.max(minDay,locked+3),deadline)];
  return fit(preferred,Math.max(a,minDay),deadline);
 }
 function schedule(t,s,minDay,locked=null){const d=phaseDates(t,s,minDay,locked);t.calendarVersion=2;t.nextDay=d[0];t.dateQueue=d.slice(1);t.start=bounds(s,t.year)[0];t.end=Math.max(bounds(s,t.year)[1],d.at(-1));}
 function advanceDate(t,s,previous,transition=false){if(!transition&&t.dateQueue?.length){t.nextDay=t.dateQueue.shift();return;}schedule(t,s,previous+3);}
 function migrate(w,c,match){
  if(c.calendarVersion===2)return;
  for(const t of Object.values(c.active)){if(t.finished||!map[t.key])continue;const locked=match?.tournament&&!match.done&&match.fixture?.competitionId===t.id?match.fixture.day:null,last=t.matches?.at(-1)?.day??-Infinity;schedule(t,map[t.key],Math.max(w.day,c.day,last+3),locked);}
  c.calendarVersion=2;
 }
 function postponeRound(t,after){if(!t||t.finished||t.nextDay>=after)return;t.nextDay=after;let p=after;t.dateQueue=(t.dateQueue||[]).map(d=>p=Math.max(d,p+3));t.end=Math.max(t.end,t.dateQueue.at(-1)||after);}
 return {bounds,uefaGroup,uefaKO,nationalAutumn,groupSlots,koSlots,schedule,advanceDate,migrate,postponeRound};
})();
  const dates=calendar.bounds;
  const sortBy=(ids,w,c)=>ids.slice().sort((a,b)=>strength(w,c,b)-strength(w,c,a)||a.localeCompare(b));
  const nationalPool=conf=>Object.values(nations).filter(n=>n.code!=="RUS"&&(conf==="ALL"||n.conf===conf)).map(n=>n.id);
  const clubPool=(w,conf)=>Object.values(w.leagues).filter(l=>E.specs[l.key].tier===1&&(conf==="ALL"||countryConf[E.specs[l.key].country]===conf)).flatMap(l=>l.members.filter(id=>!E.teams[id].legacy).map(id=>"c:"+id)).concat(Object.values(extras).filter(t=>conf==="ALL"||t.conf===conf).map(t=>t.id));
  const recentWinner=(c,key)=>c.history.find(x=>x.key===key)?.winner;
  const uniq=a=>[...new Set(a.filter(Boolean))];
  function participants(w,c,s,y){
    if(s.type==="nation"){
      if(s.wc){const host=y===2026?["n:USA","n:CAN","n:MEX"]:[];const out=host.slice();for(const conf of Object.keys(allocations)){const q=c.history.find(x=>x.key==="qual:"+conf&&x.year===y-1)?.qualified||[];const pool=sortBy(nationalPool(conf).filter(id=>!host.includes(id)),w,c);out.push(...uniq(q.concat(pool)).slice(0,allocations[conf]));}return uniq(out.concat(sortBy(nationalPool("ALL"),w,c))).slice(0,48);}
      const p=sortBy(nationalPool(s.conf),w,c);if(s.qual||s.mode==="friendly")return p.filter(x=>!(s.qual&&y===2025&&["n:USA","n:CAN","n:MEX"].includes(x)));
      if(s.key==="copa")return uniq(p.concat(sortBy(nationalPool("CONCACAF"),w,c))).slice(0,16);
      return p.slice(0,s.size);
    }
    if(s.domestic){const ids=Object.values(w.leagues).filter(l=>E.specs[l.key].country===s.conf).flatMap(l=>l.members.map(id=>"c:"+id));if(s.supercup){const prev=c.history.find(x=>x.key==="dom:"+s.conf)?.winner;return uniq([prev,...sortBy(ids,w,c)]).slice(0,2);}return ids;}
    if(s.champions){const champs=uniq(s.champions.map(k=>recentWinner(c,k)));return uniq(champs.concat(sortBy(clubPool(w,s.conf),w,c))).slice(0,s.size||s.champions.length);}
    if(s.key==="cwc"){const out=[];for(const [conf,n] of [["UEFA",12],["CONMEBOL",6],["AFC",4],["CAF",4],["CONCACAF",5],["OFC",1]])out.push(...sortBy(clubPool(w,conf),w,c).slice(0,n));return uniq(out).slice(0,32);}
    const p=sortBy(clubPool(w,s.conf),w,c),off=s.conf==="UEFA"?(s.level||0)*36:s.conf==="CONMEBOL"?(s.level||0)*25:0;return p.slice(Math.min(off,Math.max(0,p.length-s.size)),Math.min(off,Math.max(0,p.length-s.size))+s.size);
  }
  function shuffle(ids,seed){const r=E.rng(seed),a=ids.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  const row=id=>({id,mp:0,pts:0,gf:0,ga:0});
  const ranking=t=>Object.values(t).sort((a,b)=>b.pts/Math.max(1,b.mp)-a.pts/Math.max(1,a.mp)||(b.gf-b.ga)/Math.max(1,b.mp)-(a.gf-a.ga)/Math.max(1,a.mp)||b.gf-a.gf||a.id.localeCompare(b.id));
  function add(t,a,b,g,h){for(const [id,x,y] of [[a,g,h],[b,h,g]]){const z=t[id]??(t[id]=row(id));z.mp++;z.gf+=x;z.ga+=y;z.pts+=x>y?3:x===y?1:0;}}
  function rr(ids){let a=ids.slice();if(a.length%2)a.push(null);const rounds=[];for(let i=0;i<a.length-1;i++){const r=[];for(let j=0;j<a.length/2;j++)if(a[j]&&a[a.length-1-j])r.push((i+j)%2?[a[a.length-1-j],a[j]]:[a[j],a[a.length-1-j]]);rounds.push(r);a.splice(1,0,a.pop());}return rounds;}
  function koPairs(ids,seed){let a=shuffle(ids,seed),p=1;while(p<a.length)p*=2;const bye=p-a.length,byes=a.splice(0,bye),pairs=[];while(a.length>=2)pairs.push(a.splice(0,2));if(a.length)byes.push(a[0]);return {pairs,byes};}
  function make(w,c,s,y){let ids=participants(w,c,s,y);if(ids.length<2)return null;const [start,end]=dates(s,y),seed=E.hash(s.key+":"+y);const t={id:s.key+":"+y,key:s.key,name:s.name,year:y,type:s.type,conf:s.conf,age:s.age||0,start,end,participants:ids,mode:s.mode,round:0,phase:s.mode==="ko"?"ko":s.mode==="friendly"?"friendly":"groups",rounds:[],groups:[],table:{},matches:[],finished:false,winner:null,byes:[],nextDay:start,step:1};
    if(s.mode==="ko"){const q=koPairs(ids,seed);t.pairs=q.pairs;t.byes=q.byes;t.step=Math.max(1,Math.floor((end-start)/Math.max(1,Math.ceil(Math.log2(ids.length))-1)));}
    else if(s.mode==="friendly"){const a=shuffle(ids,seed);t.pairs=a.slice(0,a.length-a.length%2).filter((_,i)=>!(i%2)).map((x,i)=>[x,a[i*2+1]]);}
    else if(s.mode==="league36"){const a=shuffle(ids,seed),games=Math.min(s.games||8,a.length-1);t.rounds=rr(a).slice(0,games);t.groups=[ids];t.table=Object.fromEntries(ids.map(id=>[id,row(id)]));t.pairs=t.rounds[0];
    }else{const size=s.qual?Math.max(3,Math.ceil(ids.length/Math.ceil(ids.length/5))):4;let groups=Math.ceil(ids.length/size);if(ids.length===4)groups=1;const a=sortBy(ids,w,c),arr=Array.from({length:groups},()=>[]);for(let i=0;i<a.length;i++){const pot=Math.floor(i/groups),idx=pot%2?groups-1-i%groups:i%groups;arr[idx].push(a[i]);}t.groups=arr;t.table=Object.fromEntries(ids.map(id=>[id,row(id)]));const all=arr.map(g=>{const r=rr(g);return ["unl","cnl","lib","sud","acl"].includes(s.key)?r.concat(r.map(z=>z.map(([a,b])=>[b,a]))):r;});t.rounds=Array.from({length:Math.max(...all.map(x=>x.length))},(_,i)=>all.flatMap(x=>x[i]||[]));t.pairs=t.rounds[0];const ko=s.qual?0:Math.ceil(Math.log2(Math.max(2,Math.floor(groups*2))));t.step=Math.max(1,Math.floor((end-start)/Math.max(1,t.rounds.length+ko+1)));}
    calendar.schedule(t,s,start);return t;
  }
  function create(w){return {version:1,calendarVersion:2,day:w.day,ratings:Object.fromEntries([...Object.values(nations),...Object.values(extras)].map(x=>[x.id,x.baseRating])),active:{},history:[],created:{}};}
  function nextCreation(w,c,limit){const year=new Date(limit*86400000).getUTCFullYear(),from=new Date(Math.max(E.date(2025,7,1),c.day)*86400000).getUTCFullYear()-1;let best=null;for(let y=Math.max(2025,from);y<=year;y++)for(const s of specs){if((y-s.anchor)%s.cycle||y<s.anchor)continue;const [d,end]=dates(s,y),id=s.key+":"+y;if(end<E.date(2025,7,1)||end<c.day||d>limit||c.created[id])continue;const start=Math.max(d,c.day);if(start<=limit&&(!best||start<best.day||start===best.day&&id.localeCompare(best.id)<0))best={s,y,id,day:start};}return best;}
  function poisson(mu,r){const p=Math.exp(-mu);let n=0,v=1;do{n++;v*=r();}while(v>p&&n<10);return n-1;}
  function score(w,c,t,a,b){const r=E.rng(E.hash(t.id+":"+t.round+":"+a+":"+b)),d=clamp((strength(w,c,a)-strength(w,c,b))/28,-2.5,2.5);return [poisson(clamp(1.33*Math.exp(.6*d),.14,6),r),poisson(clamp(1.15*Math.exp(-.6*d),.14,6),r)];}
  function match(t,p){const roundSize=t.phase==="ko"?t.pairs.length*2+t.byes.length:0;return {roundSize,isFinal:t.phase==="ko"&&roundSize===2,id:t.id+":"+t.round+":"+p[0]+":"+p[1],competitionId:t.id,key:t.key,year:t.year,day:t.nextDay,round:t.round,home:p[0],away:p[1],name:t.name,type:t.type,age:t.age,phase:t.phase};}
  function externalMatchPlayers(w,c,t,f,side,goals,assists){
    const teamStrength=strength(w,c,side),generation=Math.floor(t.year/(t.age?2:8));
    const r=E.rng(E.hash(f.id+":"+side+":scorers"));
    const given=["Sami","Amir","Diego","Noah","Kenji","Rafa","Daniel","Luis","Joël","Nico","Gabriel","Victor","Malik","Jae","Emil","Leandro"];
    const family=["Pereira","Khan","Ruiz","Diallo","Amani","Park","Costa","Hassan","Silva","Murata","García","Zhou","Duarte","Nunes","Kouassi","Kone"];
    const players=Array.from({length:13},(_,i)=>{
      const id="external:"+side+":"+generation+":"+i,identity=E.rng(E.hash(id));
      return {id,g:0,a:0,perf:Math.round(52+r()*20),best:0,name:given[Math.floor(identity()*given.length)]+" "+family[Math.floor(identity()*family.length)],
        pos:i===0?"TW":i<5?"ABW":i<10?"MF":"ST",rating:clamp(Math.round(teamStrength+(identity()-.52)*21),11,97)};
    });
    for(let i=0;i<goals;i++){
      const p=players[6+Math.floor(r()*7)];p.g++;p.perf=Math.min(100,p.perf+13);p.best=Math.max(p.best,Math.round(40+p.rating*.14+r()*38));
    }
    for(let i=0;i<assists;i++){
      const p=players[3+Math.floor(r()*10)];p.a++;p.perf=Math.min(100,p.perf+7);
    }
    return players;
  }
  function playerStats(w,c,t,f,side,goals,player){
    if(w.preview||!E.people||t.mode==="qual"||t.mode==="friendly")return;
    const day=f.day,club=side.startsWith("c:")?+side.slice(2):null;
    const country=nations[side]?.name;
    const ids=club===null?(country?E.people.nationalIds(w,country,day,t.age):[]):E.people.ids(w,club,day);
    const own=player?.side===side;
    const teamGoals=Math.max(0,goals-(own?player.goals:0)),teamAssists=Math.max(0,goals-(own?player.assists:0));
    const rows=ids.length?E.people.record(w,ids,teamGoals,teamAssists,day,E.hash(f.id+side)):
      externalMatchPlayers(w,c,t,f,side,teamGoals,teamAssists);
    if(own&&player.minutes>0)rows.push({id:"player",g:player.goals,a:player.assists,perf:Math.round(player.rating*10),best:player.bestGoal||0,name:player.name,pos:player.position});
    const book=t.playerStats??={};
    for(const entry of rows){
      const person=entry.id==="player"?null:E.people.person(w,entry.id,day);
      const row=book[entry.id]??={id:entry.id,name:entry.name||person?.name||"Spieler",side,club:person?.club??player?.club,g:0,a:0,mp:0,perf:0,best:0,rating:person?.rating??entry.rating??player?.strength??35,pos:person?.position??entry.pos??"MF"};
      row.mp++;row.g+=entry.g;row.a+=entry.a;row.perf+=entry.perf;row.best=Math.max(row.best,entry.best||0);
    }
  }
  function topPlayers(t){
    const value=x=>x.g*4+x.a*3+x.perf/Math.max(1,x.mp)*.48+Math.min(7,x.mp)*1.1;
    return Object.values(t.playerStats||{}).filter(x=>x.mp>=1)
      .sort((a,b)=>value(b)-value(a)||a.id.localeCompare(b.id)).slice(0,6);
  }
  function complete(w,c,t,winner,qualified=[]){t.finished=true;t.winner=winner;t.qualified=qualified;const rec={id:t.id,key:t.key,name:t.name,year:t.year,type:t.type,winner,qualified,day:t.nextDay,participants:t.participants.length,best:topPlayers(t)};delete t.playerStats;c.history.unshift(rec);if(c.history.length>1600)c.history.length=1600;if(winner&&((winner.startsWith("n:")&&t.age===0)||winner.startsWith("x:")))c.ratings[winner]=clamp((c.ratings[winner]||50)+1,5,99);if(winner?.startsWith("c:")){const id=+winner.slice(2);w.ratings[id]=clamp(w.ratings[id]+1,8,99);if(!w.preview)E.people?.clubTrophy(w,id);}}
  function finishRound(w,c,t,provided){const s=map[t.key],wins=t.byes.slice();if(t.phase==="ko"&&t.byes.length){t.koByes??={};t.koByes[t.round]=t.byes.slice();}let applied=false;for(const p of t.pairs){const f=match(t,p);let g,h;if(provided&&provided.id===f.id){[g,h]=provided.score;provided.applied=true;applied=true;}else [g,h]=score(w,c,t,...p);
      let winner=null,pen=null;if(t.phase==="ko"){if(g===h){const r=E.rng(E.hash(f.id+":pens"));winner=r()<.5+(strength(w,c,p[0])-strength(w,c,p[1]))/240?p[0]:p[1];pen=winner===p[0]?[5,4]:[4,5];}else winner=g>h?p[0]:p[1];wins.push(winner);}else add(t.table,...p,g,h);
      t.matches.push({day:f.day,round:f.round,home:f.home,away:f.away,g,h,phase:f.phase,winner,pen,roundSize:f.roundSize,isFinal:f.isFinal});if(t.matches.length>1500)t.matches.shift();
      const pstat=provided?.id===f.id?provided.player:null;playerStats(w,c,t,f,p[0],g,pstat);playerStats(w,c,t,f,p[1],h,pstat);
      for(const [a,b,x,y] of [[p[0],p[1],g,h],[p[1],p[0],h,g]])if(a.startsWith("n:")&&t.age===0){const expected=1/(1+Math.pow(10,(strength(w,c,b)-strength(w,c,a))/40));c.ratings[a]=clamp(Math.round((c.ratings[a]+((x>y?1:x===y?.5:0)-expected)*1.5)*10)/10,5,99);}
    }
    if(t.phase==="friendly"){complete(w,c,t,null);return applied;}
    if(t.phase==="ko"){if(wins.length<=1){complete(w,c,t,wins[0]);return applied;}const q=koPairs(wins,E.hash(t.id+":"+t.round));t.pairs=q.pairs;t.byes=q.byes;t.round++;calendar.advanceDate(t,s,t.nextDay);return applied;}
    t.round++;if(t.round<t.rounds.length){t.pairs=t.rounds[t.round];calendar.advanceDate(t,s,t.nextDay);return applied;}
    if(s.qual){const q=ranking(t.table).slice(0,s.limit).map(x=>x.id);complete(w,c,t,q[0],q);return applied;}
    let adv=[];if(s.mode==="league36"){adv=ranking(t.table).slice(0,16).map(x=>x.id);}else{let thirds=[];for(const g of t.groups){const ranked=ranking(Object.fromEntries(g.map(id=>[id,t.table[id]])));adv.push(...ranked.slice(0,2).map(x=>x.id));if(ranked[2])thirds.push(ranked[2]);}let target=1;while(target<adv.length)target*=2;if(target>adv.length)adv.push(...ranking(Object.fromEntries(thirds.map(x=>[x.id,x]))).slice(0,target-adv.length).map(x=>x.id));}
    if(adv.length<2){complete(w,c,t,adv[0]);return applied;}const q=koPairs(adv,E.hash(t.id+":ko"));t.phase="ko";t.byes=q.byes;t.pairs=q.pairs;calendar.advanceDate(t,s,t.nextDay,true);return applied;
  }
  function peek(w,c,limit,filter){if(!c)return null;const clone=JSON.parse(JSON.stringify(c)),wc={...w,ratings:{...w.ratings},preview:true};return advance(wc,clone,limit,filter);}
  let archiveHook=null;
  function advance(w,c,limit,filter=null,provided=null){if(limit<c.day)return null;let guard=0;while(guard++<16000){const t=Object.values(c.active).filter(x=>!x.finished&&x.nextDay<=limit).sort((a,b)=>a.nextDay-b.nextDay||a.id.localeCompare(b.id))[0];const creation=nextCreation(w,c,limit);if(creation&&(!t||creation.day<=t.nextDay)){const n=make(w,c,creation.s,creation.y);c.created[creation.id]=1;if(n){while(!n.finished&&n.nextDay<creation.day)finishRound(w,c,n,null);c.active[creation.id]=n;}continue;}if(!t)break;
      if(filter&&!provided){const p=t.pairs.find(p=>filter(match(t,p),team(w,c,p[0]),team(w,c,p[1])));if(p){c.day=Math.max(c.day,t.nextDay-1);return match(t,p);}}
      const playedDay=t.nextDay;finishRound(w,c,t,provided);c.day=Math.max(c.day,playedDay);
      if(t.finished){archiveHook?.(w,c,t);const retain=Object.values(c.active).filter(x=>x.finished&&x.key===t.key).sort((a,b)=>b.year-a.year);for(const old of retain.slice(1))delete c.active[old.id];t.rounds=[];t.pairs=[];t.byes=[];}
      if(provided?.applied)return null;
    }
    if(guard>=16000)throw Error("Tournament simulation limit");c.day=limit;if(provided&&!provided.applied)throw Error("Tournament match not applied");return null;
  }
  // Read-only preview of the exact upcoming fixture, including a not-yet-created edition.
  function previewFixture(w,c,f){
    if(!c||!f)return null;
    const clone=JSON.parse(JSON.stringify(c)),wc={...w,ratings:{...w.ratings},preview:true};
    const next=advance(wc,clone,f.day,m=>m.id===f.id&&m.day===f.day);
    return next?clone.active[next.competitionId]||null:null;
  }
  function nationKey(name){const aliases={"Kapverden":"Kap Verde","Jamaica":"Jamaika","Tschechische Republik":"Tschechien","Vereinigte Staaten":"USA","Korea":"Südkorea"};return Object.values(nations).find(x=>x.name===(aliases[name]||name))?.id||null;}
  return {nations,extras,specs,map,create,team,advance,peek,previewFixture,nationKey,rank:ranking,nationalPool,setArchiveHook:fn=>{archiveHook=fn;},calendar,migrateCalendar:calendar.migrate,postponeRound:calendar.postponeRound};
};
