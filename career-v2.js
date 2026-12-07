/* STARTELF career integration. */
(function StartelfCareerV2() {
  "use strict";
  if(!window.STARTELF_LEAGUES?.length||!window.StartelfWorldEngine){document.querySelector("#main").innerHTML='<section class="card"><h2>Spieldaten fehlen</h2><p>Bitte lade STARTELF erneut. Dein Spielstand bleibt erhalten.</p></section>';return;}
  const E=window.StartelfWorldEngine(window.STARTELF_LEAGUES,window.STARTELF_HISTORY||[],teams);
  teams.splice(0,teams.length,...E.teams);
  clubs.splice(0,clubs.length,...teams.map(t=>t.name));
  const real=teams.filter(t=>!t.legacy);
  const trophyCatalog = globalThis.STARTELF_TROPHIES || {};
  function trophyImage(key, variant = "", fallback = true) {
    // Older careers saved the edition ID, including its year, in their awards.
    const competition = (key || "").replace(/^cup:/, "").replace(/:[0-9]{4}$/, "");
    const entry = Object.hasOwn(trophyCatalog, competition) ? trophyCatalog[competition] : null;
    const classes = ["competition-trophy", variant].filter(Boolean).join(" ");
    if (entry) {
      return `<img class="${classes}" src="./trophies/${entry.file}" alt="" loading="${variant === "champion-cup" ? "eager" : "lazy"}" decoding="async">`;
    }
    return fallback ? `<span class="${classes}" aria-hidden="true">🏆</span>` : "";
  }
  function trophyCredits() {
    const entries = Object.values(trophyCatalog);
    if (!entries.length) return "";
    return `<section class="card"><details class="stat-details"><summary>Bildnachweise der Trophäen</summary><ul class="trophy-credits">${entries.map(entry =>
      `<li><a href="${safe(entry.source)}" target="_blank" rel="noopener noreferrer">${safe(entry.title)}</a> · ${safe(entry.author)} · ${entry.licenseUrl ? `<a href="${safe(entry.licenseUrl)}" target="_blank" rel="noopener noreferrer">${safe(entry.license)}</a>` : safe(entry.license)} · ${safe(entry.changes)}</li>`
    ).join("")}</ul></details></section>`;
  }
  const countries=[...new Set(real.map(t=>t.country))].sort((a,b)=>a.localeCompare(b,"de"));
  const nationalities=[...new Set([...countries,"Schweiz","Türkei","Kroatien","Serbien","Polen","Dänemark","Schweden","Norwegen","Tschechien","Schottland","Wales","Irland","Ukraine","Griechenland","Ungarn","Slowenien","Slowakei","Rumänien","Marokko","Senegal","Nigeria","Ghana","Ägypten","Algerien","Japan","Südkorea","Australien","USA","Mexiko","Kanada","Kolumbien","Uruguay","Chile","Ecuador","Paraguay","Peru","Südafrika","Saudi-Arabien"])].sort((a,b)=>a.localeCompare(b,"de"));
  const ARCH=KEY+"-archives-v2";
  const getLocal=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  let screen="menu",saved=getLocal(KEY),draftNew=false,worldCountry="Österreich",worldLeague="",worldSection="Tabelle",worldClub=null;
  const baseRender=render,baseActions=actions,baseTraining=trainingView,baseFinish=finishLeague;
  const validSave=x=>!!x&&typeof x.name==="string"&&Number.isInteger(x.club)&&!!teams[x.club];
  const indexedAtStart=!!saved?.startelfIndexedSave,legacyArchives=getLocal(ARCH)||[];
  let archiveEntries=legacyArchives, startingCareer=false;
  if(!validSave(saved))saved=null;
  StartelfCareerStorage.archives().then(async entries=>{
    const merged=new Map(entries.map(x=>[x.id,x]));
    let migrated=true;
    for(const entry of legacyArchives){
      if(!merged.has(entry.id)){
        merged.set(entry.id,entry);
        if(!await StartelfCareerStorage.saveArchive(entry))migrated=false;
      }
    }
    archiveEntries=[...merged.values()].sort((a,b)=>b.id-a.id);
    if(migrated&&legacyArchives.length)localStorage.removeItem(ARCH);
    if(screen==="menu")render();
  });
  if(indexedAtStart)StartelfCareerStorage.loadActive(KEY).then(data=>{
    if(validSave(data)&&!saved&&screen==="menu"){saved=data;render();}
  });
  const coachTypes=["Jugendförderer","Strenger Disziplintrainer","Offensivtrainer","Defensivtrainer","Erfahrungsorientierter Trainer","Leistungsorientierter Trainer","Taktikexperte","Motivator"];
  let lifePage="contract";
  const coachName=()=>state.life&&E.people?.coach(state.world,state.club)?.style||coachTypes[E.hash(state.club+":"+Math.floor((state.world?.day-E.date(2025,7,1))/365))%coachTypes.length];
  const currentClub=()=>clubOf(state.club);
  // Deterministic local vector portraits: no network or separate saved image needed.
  const {appearance,portraitSeed,portraitSVG,playerPortrait,creatorPortrait}=(function portraitEngine(){
 const PORTRAIT_SKINS=["#ddb38e","#ecc6a0","#b67e53","#996747"];
 const PORTRAIT_HAIR=["#3c2b21","#1f2421","#d6b36f","#a95c32"];
 const PORTRAIT_EYES=["#725239","#537a9d","#6c8150","#7f898d"];
 const PORTRAIT_STYLES=["kurz","scheitel","locken","buzz"];
 const PORTRAIT_SHAPES=["oval","rund","markant"];
 const portraitChoice=(v,allowed,fallback)=>allowed.includes(v)?v:fallback;
 const portraitSeed=m=>E.hash("portrait-v1|"+String(m.first||"Spieler").trim()+"|"+String(m.last||"").trim()+"|"+(m.birth||E.date(2010,7,1)))>>>0;
 function appearance(m){
  m=m||{};
  return {skin:portraitChoice(m.skin,PORTRAIT_SKINS,PORTRAIT_SKINS[0]),hair:portraitChoice(m.hair,PORTRAIT_HAIR,PORTRAIT_HAIR[0]),eyes:portraitChoice(m.eyes,PORTRAIT_EYES,PORTRAIT_EYES[0]),hairstyle:portraitChoice(m.hairstyle,PORTRAIT_STYLES,"kurz"),faceShape:portraitChoice(m.faceShape,PORTRAIT_SHAPES,"oval"),portraitSeed:Number.isInteger(m.portraitSeed)&&m.portraitSeed>=0&&m.portraitSeed<=4294967295?m.portraitSeed:portraitSeed(m)};
 }
 function portraitMix(a,b,t){const x=hexRGB(a),y=hexRGB(b);return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*clamp(t,0,1)).toString(16).padStart(2,"0")).join("");}
 function portraitSVG(meta,years,club){
  const m=appearance(meta),a=clamp(Number(years)||15,15,65),mature=clamp((a-15)/10,0,1),older=clamp((a-29)/15,0,1),gray=clamp((a-32)/25,0,.68);
  const r=E.rng(m.portraitSeed),shape=m.faceShape,wide=shape==="rund"?3:shape==="markant"?1.5:0;
  // Stable individual geometry, with gradual facial maturation and age-specific details.
  const cheek=34+wide+(r()-.5)*3, jaw=19+wide+(r()-.5)*3+5*mature,chin=137+4*mature+1.6*older;
  const eyeGap=13.7+(r()-.5)*2.8,ey=91+(r()-.5)*2.5,nose=110+(r()-.5)*3,mouth=122+(r()-.5)*2+1.5*mature;
  const lip=9.7+(r()-.5)*2.7,brow=2+(r()-.5)*.8+.65*mature;
  const highlight=portraitMix(m.skin,"#ffe5c7",.36),shadow=portraitMix(m.skin,"#482c27",.30),deep=portraitMix(m.skin,"#432620",.55),rim=portraitMix(m.skin,"#fff0de",.22);
  const hair=portraitMix(m.hair,"#b7b7b2",gray*.52),hairLight=portraitMix(hair,"#f0d7b4",.23),hairDark=portraitMix(hair,"#101a23",.40);
  const primary=/^#[0-9a-f]{6}$/i.test(club?.primary||"")?club.primary:"#315e87",secondary=/^#[0-9a-f]{6}$/i.test(club?.secondary||"")?club.secondary:"#f4f4f4",shirtShade=portraitMix(primary,"#101b25",.45),shirtLight=portraitMix(primary,"#f3f5ff",.25);
  const face=`M${80-cheek} 75 Q${80-cheek-3} 55 56 48 Q80 34 104 48 Q${80+cheek+3} 55 ${80+cheek} 75 L${80+cheek-1} 101 Q${80+jaw+10} 121 ${80+jaw} ${chin-6} Q80 ${chin+7} ${80-jaw} ${chin-6} Q${80-jaw-10} 121 ${81-cheek} 101 Z`;
  const hairShapes={
   kurz:`M${80-cheek-2} 88 Q39 65 43 50 Q44 29 66 27 Q76 18 98 28 Q125 30 119 59 L${80+cheek+1} 83 L${80+cheek-7} 69 Q107 58 105 53 Q92 63 77 48 Q67 60 51 59 L${80-cheek+5} 85 Z`,
   scheitel:`M${80-cheek-1} 85 Q35 57 47 42 Q55 22 77 27 Q98 15 118 36 Q128 50 ${80+cheek+1} 85 L${80+cheek-6} 66 Q111 49 103 45 Q74 60 54 46 Q48 57 ${80-cheek+4} 85 Z`,
   locken:`M${80-cheek-1} 86 Q35 77 39 61 Q31 50 42 43 Q38 30 53 29 Q59 16 73 24 Q83 12 95 25 Q110 18 115 34 Q132 33 126 48 Q135 59 120 68 L${80+cheek+1} 85 Q107 81 107 65 Q99 69 92 61 Q81 70 70 58 Q56 68 51 60 Z`,
   buzz:`M${80-cheek-1} 82 Q36 49 55 35 Q80 18 105 35 Q124 49 ${80+cheek+1} 82 L${80+cheek-5} 69 Q111 54 104 47 Q80 37 56 47 Q48 55 ${80-cheek+5} 69 Z`
  };
  const hairPath=hairShapes[m.hairstyle];
  const eye=(x,side)=>`<g><path d="M${x-7.9} ${ey+.5} Q${x} ${ey-5.0} ${x+7.9} ${ey+.2} Q${x} ${ey+3.1} ${x-7.9} ${ey+.5}Z" fill="#f3e8dc" stroke="${deep}" stroke-width=".66"/><circle cx="${x+side*.25}" cy="${ey-.05}" r="2.8" fill="${m.eyes}" stroke="#443e38" stroke-width=".45"/><circle cx="${x+side*.25}" cy="${ey-.05}" r="1.25" fill="#17212b"/><circle cx="${x-.65}" cy="${ey-1.25}" r=".72" fill="#fff"/><path d="M${x-8.3} ${ey-8.3} Q${x} ${ey-11.4} ${x+7.8} ${ey-7.8}" fill="none" stroke="${hairDark}" stroke-width="${brow}" stroke-linecap="round"/><path d="M${x-6.7} ${ey+4.0} Q${x} ${ey+5.8} ${x+6.6} ${ey+3.8}" stroke="${shadow}" stroke-opacity="${.2+older*.35}" fill="none" stroke-width=".7"/></g>`;
  const strands=m.hairstyle==="buzz"?Array.from({length:7},(_,i)=>`<path d="M${50+i*3} ${47-i%2*4}l${4+i*2} -4" stroke="${hairLight}" stroke-width=".8" opacity=".43" stroke-linecap="round"/>`).join(""):m.hairstyle==="locken"?Array.from({length:7},(_,i)=>`<path d="M${46+i*10} ${43+(i%2)*7}q-6 -9 3 -12q8 1 4 9" fill="none" stroke="${hairLight}" stroke-width="2.2" stroke-linecap="round" opacity=".42"/>`).join(""):Array.from({length:6},(_,i)=>`<path d="M${47+i*7} ${48+(i%2)*2} Q${64+i*5} ${24+i*2} ${80+i*6} ${35+i*2.7}" fill="none" stroke="${hairLight}" stroke-width="${1.4+(i%2)*.7}" stroke-linecap="round" opacity="${.28+i*.035}"/>`).join("");
  const stubble=clamp((a-19)/12,0,.27),beardShade=portraitMix(m.skin,hairDark,.43);
  const aging=older>0?`<g stroke="${deep}" stroke-width=".75" fill="none" stroke-linecap="round" opacity="${older*.38}"><path d="M52 96q-4 0 -7 2M52 99l-5 4M108 96q4 0 7 2M108 99l5 4M62 112q-5 6 -4 12M98 112q5 6 4 12M67 71q13 -2 26 0M69 75q11 -1 22 0"/></g>`:"";
  const shirtNumber=clamp(Math.round(Number(meta?.number)||9),1,99);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="180" viewBox="0 0 160 180"><defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#293b4b"/><stop offset="1" stop-color="#101923"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#d5e8ff" stop-opacity=".31"/><stop offset="1" stop-color="#d5e8ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="face" x1="0" y1=".1" x2="1" y2=".8"><stop stop-color="${highlight}"/><stop offset=".46" stop-color="${m.skin}"/><stop offset="1" stop-color="${shadow}"/></linearGradient>
  <linearGradient id="neck" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${shadow}"/><stop offset=".65" stop-color="${m.skin}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
  <linearGradient id="hair" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="${hairLight}"/><stop offset=".48" stop-color="${hair}"/><stop offset="1" stop-color="${hairDark}"/></linearGradient>
  <linearGradient id="shirt" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${shirtLight}"/><stop offset=".5" stop-color="${primary}"/><stop offset="1" stop-color="${shirtShade}"/></linearGradient>
  <clipPath id="frame"><rect width="160" height="180" rx="13"/></clipPath><clipPath id="faceClip"><path d="${face}"/></clipPath><clipPath id="hairClip"><path d="${hairPath}"/></clipPath></defs>
  <g clip-path="url(#frame)"><rect width="160" height="180" fill="url(#bg)"/><ellipse cx="70" cy="68" rx="89" ry="78" fill="url(#halo)"/><path d="M-16 165L149 0h15v20L20 180Z" fill="#fff" opacity=".035"/><path d="M6 17V6h11M143 174h11v-11" stroke="${secondary}" opacity=".37" stroke-width="1.2" fill="none"/>
  <path d="M-6 184 Q-1 159 14 150 Q32 141 56 139 L62 133 H98 L104 139 Q133 142 147 153 Q160 163 166 184Z" fill="url(#shirt)" stroke="${shirtShade}" stroke-width="1.4"/>
  <path d="M62 125L60 141Q80 156 100 141L98 125Z" fill="url(#neck)" stroke="${shadow}" stroke-width=".8"/><path d="M56 139Q80 161 104 139L111 143Q80 171 49 143Z" fill="${secondary}"/><path d="M60 141Q80 156 100 141" fill="none" stroke="${shirtShade}" stroke-width="2"/><path d="M13 152l19 -7 8 35H13M147 152l-19 -7 -8 35h27" fill="${secondary}" opacity=".20"/><path d="M43 151L49 180M118 151L111 180" stroke="${shirtShade}" stroke-width="1.4" opacity=".6"/>
  <text x="114" y="169" text-anchor="middle" fill="${secondary}" font-family="system-ui,sans-serif" font-size="12" font-weight="800">${shirtNumber}</text>
  <ellipse cx="${79-cheek}" cy="94" rx="6" ry="11" fill="url(#neck)" stroke="${deep}" stroke-width=".6"/><ellipse cx="${81+cheek}" cy="94" rx="6" ry="11" fill="url(#face)" stroke="${deep}" stroke-width=".6"/><path d="M${76-cheek} 91q5 -4 5 5M${84+cheek} 91q-5 -4 -5 5" stroke="${deep}" fill="none" stroke-width="1.1" opacity=".6"/>
  <path d="${face}" fill="url(#face)" stroke="${deep}" stroke-width=".9"/>
  <g clip-path="url(#faceClip)"><ellipse cx="57" cy="76" rx="19" ry="38" fill="${rim}" opacity=".18"/><ellipse cx="105" cy="105" rx="17" ry="29" fill="${shadow}" opacity=".14"/><path d="M49 105Q58 119 69 125Q79 130 91 125Q105 117 111 105L116 135L80 150L44 135Z" fill="${beardShade}" opacity="${stubble}"/></g>
  ${eye(80-eyeGap,-1)}${eye(80+eyeGap,1)}
  <path d="M81 ${ey-3}Q78 ${nose-5} 75 ${nose-1}Q80 ${nose+2} 86 ${nose-1}" stroke="${shadow}" fill="none" stroke-width="1.2" stroke-linecap="round"/><path d="M80 ${ey+3}L79 ${nose-4}" stroke="${rim}" opacity=".78" stroke-width="1.3" stroke-linecap="round"/><path d="M75 ${nose}q3 1 5 .6m2 -.2q3 -.7 5 -1.1" stroke="${deep}" fill="none" stroke-width=".8" opacity=".57"/>
  <path d="M${80-lip} ${mouth}Q75 ${mouth-3} 80 ${mouth-1}Q85 ${mouth-3} ${80+lip} ${mouth}Q80 ${mouth+5} ${80-lip} ${mouth}Z" fill="${portraitMix(m.skin,"#8d4649",.40)}" opacity=".94"/><path d="M${80-lip} ${mouth}Q80 ${mouth+1.3} ${80+lip} ${mouth}" stroke="${deep}" stroke-width=".75" fill="none" stroke-linecap="round"/><path d="M74 ${mouth+3}Q80 ${mouth+4.3} 86 ${mouth+3}" stroke="${rim}" stroke-opacity=".65" fill="none" stroke-width=".8"/>
  ${aging}<path d="${hairPath}" fill="url(#hair)" stroke="${hairDark}" stroke-width="1.1" stroke-linejoin="round"/><g clip-path="url(#hairClip)">${strands}${gray>0?`<path d="M43 55q4 5 7 19M45 51q2 8 7 15M117 55q-4 5 -7 19M115 51q-2 8 -7 15" stroke="#deded7" stroke-width="1.6" stroke-linecap="round" opacity="${gray}"/>`:""}</g>
  <path d="M${80-cheek+1} 75Q45 57 51 47" fill="none" stroke="${hairLight}" opacity=".22" stroke-width="1.1"/>
  </g></svg>`;
 }
 function playerPortrait(meta,years,club,cls=""){
  const svg=portraitSVG(meta,years,club);
  return `<img class="player-portrait ${cls}" width="160" height="180" src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="Spielerprofilbild, ${Math.max(15,Math.round(Number(years)||15))} Jahre" draggable="false" decoding="async">`;
 }
 function creatorPortrait(){
  const form=document.querySelector("#create-career"),panel=document.querySelector("#creator-portrait");
  if(!form||!panel)return;
  const f=new FormData(form),m={first:String(f.get("first")||"").trim().slice(0,20),last:String(f.get("last")||"").trim().slice(0,24),skin:f.get("skin"),hair:f.get("hair"),eyes:f.get("eyes"),hairstyle:f.get("hairstyle"),faceShape:f.get("faceShape"),birth:E.date(2010,7,1),number:Number(f.get("number"))||9};
  const t=f.get("club")===""?null:teams[Number(f.get("club"))];
  panel.innerHTML=playerPortrait(m,15,t,"portrait-preview")+`<div><b>${safe((m.first+" "+m.last).trim()||"Dein Talent")}</b><p class="tiny muted">15 Jahre · Live-Vorschau</p><p class="tiny muted">Dein Gesicht entwickelt sich mit deinem Alter weiter.</p></div>`;
 }
 return {appearance,portraitSeed,portraitSVG,playerPortrait,creatorPortrait};
})();

  const ratingModel=StartelfPerformance;
  const playerRole=()=>StartelfFootball.playable[state.position]||"ST";
  const currentPerformance=(role=playerRole())=>ratingModel.current(state,life.physical(state),role);
  const overall=()=>currentPerformance().overall;
  const age=()=>{const d=new Date(state.world.day*86400000),b=new Date((state.meta?.birth||E.date(2010,7,1))*86400000);return d.getUTCFullYear()-b.getUTCFullYear()-(d.getUTCMonth()<b.getUTCMonth()||d.getUTCMonth()===b.getUTCMonth()&&d.getUTCDate()<b.getUTCDate()?1:0)};
  const dateText=d=>E.iso(d).split("-").reverse().join(".");
  const fmtMoney=x=>new Intl.NumberFormat("de-AT",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(Math.round(x||0));
  const STAFF_SESSIONS = 3;
  const STAFF_TIERS = [
    {label:"Profi", minSalary:180, trainer:{price:210, boost:20}, physio:{price:150, energy:StartelfLifeData.physioEnergy[0]}},
    {label:"Leistung", minSalary:260, trainer:{price:420, boost:40}, physio:{price:300, energy:StartelfLifeData.physioEnergy[1]}},
    {label:"Elite", minSalary:340, trainer:{price:690, boost:65}, physio:{price:510, energy:StartelfLifeData.physioEnergy[2]}},
  ];
  const TRAINER_NAMES = [
    ["Lukas Kern", "Nora Steiner", "Rafael Costa"],
    ["Alina Berger", "Felix Auer", "Sofia Mendes"],
    ["Martin Kofler", "Leonie Brandt", "Matteo Riva"],
    ["David Haller", "Miriam Vogel", "Paulo Teixeira"],
    ["Tobias Brunner", "Mara Fuchs", "Elena Rossi"],
    ["Simon Maier", "Jana Leitner", "Nuno Silva"],
    ["Ben Novák", "Clara Baumann", "Diego Moreno"],
  ];
  const PHYSIO_NAMES = ["Magdalena Gruber", "Oliver Hahn", "Isabel Laurent"];
  let staffFocus = "0";
  const hasActiveContract = () => !state.freeAgent && state.world.day < state.contractEnd;
  const atAttributeCap = i => devValue(state,i) >= devCap(state,i);
  const staffName = (slot,booking) => slot==="trainer" ? TRAINER_NAMES[booking.skill][booking.tier] : PHYSIO_NAMES[booking.tier];
  const staffUseLabel = (slot,remaining) => slot==="trainer"
    ? remaining+" "+(remaining===1?"Einheit":"Einheiten")
    : remaining+" "+(remaining===1?"Behandlung":"Behandlungen");

  function restoreStaffBooking(slot,booking){
    if(!Number.isInteger(booking?.tier) || !STAFF_TIERS[booking.tier]) return null;
    if(!Number.isInteger(booking.remaining) || booking.remaining<1 || booking.remaining>STAFF_SESSIONS) return null;
    if(slot==="trainer" && (!Number.isInteger(booking.skill) || !TRAINER_NAMES[booking.skill])) return null;
    const paid=Number.isSafeInteger(booking.paid) && booking.paid>0 ? booking.paid : STAFF_TIERS[booking.tier][slot].price;
    return {...booking,paid};
  }

  function staffHiringBlock(slot,tier,skill){
    if(state.match) return "Beende zuerst das laufende Spiel.";
    if(state.staff[slot]||slot==="trainer"&&state.staff.trainerNext) return slot==="trainer" ? "Dein Trainerpaket ist noch aktiv." : "Dein Physio-Paket ist noch aktiv.";
    if(slot==="trainer" && atAttributeCap(skill)) return "Dieses Attribut hat sein Maximum erreicht.";
    if(!hasActiveContract()) return "Du brauchst einen aktiven Spielervertrag.";
    if(state.salary<tier.minSalary) return fmtMoney(tier.minSalary-state.salary)+" mehr Monatsgehalt erforderlich.";
    if(state.money<tier[slot].price) return "Dir fehlen noch "+fmtMoney(tier[slot].price-state.money)+".";
    return "";
  }

  function hireStaff(slot,tierIndex,skill){
    const tier=STAFF_TIERS[tierIndex];
    const reason=staffHiringBlock(slot,tier,skill);
    if(reason){notice=reason;render();return;}
    const paid=tier[slot].price;
    const uid=life.nextId(state,"staff");
    const booking={tier:tierIndex,remaining:STAFF_SESSIONS,paid,uid,...(slot==="trainer"?{skill}:{})};
    if(!life.F.purchase(state,slot,staffName(slot,booking),paid,uid)){notice="Die Buchung konnte nicht abgeschlossen werden.";render();return;}
    state.staff[slot]=slot==="trainer"?staffTerms.stamp(state,booking,uid):booking;
    if(slot==="trainer")state.staff.trainerLast=null;
    notice=staffName(slot,booking)+" gebucht. "+fmtMoney(paid)+" bezahlt.";
    persist();
    render();
  }

  function useStaffSession(slot){
    const booking=state.staff[slot];
    booking.remaining--;
    if(!booking.remaining){if(slot==="trainer")staffTerms.update(state);else state.staff[slot]=null;}
  }

  function refundCappedTrainer(){
    return staffTerms.capped(state,atAttributeCap);
  }

  const market=()=>{
    const active=currentPerformance(),seasonForm=state.performanceRating?.valuation??active.ground;
    const strength=active.ground*.69+seasonForm*.31,experience=Math.min(.18,Math.log1p(state.matches||0)*.024);
    const output=Math.min(.13,((state.goals||0)+(state.assists||0))*0.0007);
    return Math.round((1+(life.D.advisors[state.life?.advisor]?.market||0)/100)*Math.max(100,
      Math.pow(strength/100,5)*45000000*(age()<22?1.15:age()>32?.38:1)*(1+experience+output)));
  };
  const trustStatus=()=>state.trust>=90?"Schlüsselspieler":state.trust>=75?"Stammspieler":state.trust>=60?"Rotation":state.trust>=40?"Ergänzung":state.trust>=20?"Reserve":"Keine Perspektive";
  function news(s){state.news.unshift({day:state.world.day,text:s});state.news=state.news.slice(0,30);}
  function syncCalendar(){const d=new Date(state.world.day*86400000);state.year=Math.max(1,d.getUTCFullYear()-2024-(d.getUTCMonth()<6?1:0));state.age=age();state.week=E.leagueFor(state.world,state.club)?.round||0;}
  clubOf=id=>{const t=teams[id]||teams[0],c=state?.world?E.leagueFor(state.world,t.id):null;return {...t,rating:E.rating(state?.world,t.id),league:c?E.specs[c.key].name:t.league,tier:c?E.specs[c.key].tier:t.tier};};
  rivalOf=(id,week)=>{const f=state?.world&&E.next(state.world,id);if(f)return clubOf(f.opponent);const c=state?.world&&E.leagueFor(state.world,id),pool=(c?.members||teams.filter(t=>t.leagueKey===teams[id]?.leagueKey).map(t=>t.id)).filter(i=>i!==id);return clubOf(pool[Math.abs(week||0)%pool.length]??(id===3?4:3));};
  function migrate(data){state=restoreCareer(data);
    if(!state.world||state.world.version!==2){const y=Math.max(1,Math.min(31,Number(state.year)||1));state.world=E.create();if(y>1)E.advance(state.world,E.date(2024+y,7,1));state.legacyMigration=true;state.offer=false;}
    state.meta={first:state.name.split(" ")[0]||"Spieler",last:state.name.split(" ").slice(1).join(" "),nationality:teams[state.club]?.country==="Altspielstand"?"Österreich":teams[state.club]?.country||"Österreich",second:"",foot:"Rechts",height:175,weight:65,number:9,skin:"#ddb38e",hair:"#3c2b21",birth:E.date(2010,7,1),...state.meta};
    state.standards=state.standards||[45,50,45];state.history=state.history||[];state.news=state.news||[];state.awards=state.awards||[];state.clubStats=state.clubStats||{};state.minutes=state.minutes||0;state.youthMatches=state.youthMatches||0;state.youthGoals=state.youthGoals||0;state.youthAssists=state.youthAssists||0;state.badStreak=state.badStreak||0;state.noPlay=state.noPlay||0;state.ratingSum=state.ratingSum||0;state.income=state.income||0;state.salary=state.salary||Math.max(30,Math.round(currentClub().rating*2));state.contractEnd=state.contractEnd||state.world.day+730;state.form=state.form??65;state.offer=typeof state.offer==="object"?state.offer:false;state.loan=state.loan||null;state.freeAgent=!!state.freeAgent;state.nextTalk=state.nextTalk||0;state.potential=state.potential||88;state.caps=state.caps||0;state.internationalGoals=state.internationalGoals||0;state.yellow=state.yellow||0;state.red=state.red||0;state.seasonRatings=state.seasonRatings||[];
    Object.assign(state.meta,appearance(state.meta));
    syncCalendar();ensureDevelopment(state);
    state.staff={
      trainer:restoreStaffBooking("trainer",state.staff?.trainer),
      physio:restoreStaffBooking("physio",state.staff?.physio),
      trainerNext:state.staff?.trainerNext||null,
      trainerLast:state.staff?.trainerLast||null,
    };
    life.ensure(state);life.restoreSponsorship(state);ratingModel.ownState(state);staffTerms.restore(state);staffTerms.update(state);state.life.role=life.role(state,overall());
    refundCappedTrainer();
  }
  function persist(){saved=state;return save();}
  async function archive(){
    const backup=saved;
    if(!validSave(backup)||backup.life?.retired)return true;
    const entry={id:Date.now(),state:structuredClone(backup)};
    if(await StartelfCareerStorage.saveArchive(entry)){archiveEntries.unshift(entry);return true;}
    try{
      const legacy=getLocal(ARCH)||[];
      localStorage.setItem(ARCH,JSON.stringify([entry,...legacy].slice(0,3)));
      archiveEntries.unshift(entry);
      return true;
    }catch{return false;}
  }
  function openGame(data){migrate(StartelfCareerStorage.restoreMatch(KEY,data));screen="game";tab="career";notice="";activeScene=null;aim=null;if(state.life.retired){tab="life";lifePage="farewell";}persist();render();window.scrollTo(0,0);}
  function menuView(){const ar=archiveEntries,s=validSave(saved)?saved:null;return `<section class="hero landing" data-number="11"><span class="label">Dein Weg an die Weltspitze</span><h1>STARTELF<span>.</span></h1><p>Eine Karriere. Deine Entscheidungen.</p><div class="landing-pitch" aria-hidden="true"><div></div><i></i><b></b></div></section><section class="card start-options"><h2>Hauptmenü</h2>${button("▶ &nbsp; Fortsetzen","continue-career","primary wide",!s)}${s?`<p class="muted tiny">${safe(s.name)} · ${safe(teams[s.club]?.name||"Verein")} · ${s.world?dateText(s.world.day):"Bisheriger Spielstand"}</p>`:'<p class="muted tiny">Noch keine gespeicherte Karriere.</p>'}<div class="trainer-modes"><button class="trainer-mode-tile trainer-mode-player" data-action="new-career" type="button"><b>Neue Spielerkarriere</b><small>Beginne als 15-jähriges Talent und spiele deine Schlüsselszenen.</small></button><button class="trainer-mode-tile trainer-mode-coach" data-action="trainer-menu" type="button"><b>Trainerkarriere</b><small>Führe eine Mannschaft und greife am Spieltag von der Seitenlinie ein.</small></button></div></section>${ar.length?`<section class="card"><h2>Gesicherte Karrieren</h2><div class="stack">${ar.filter(x=>validSave(x.state)).map(x=>`<div class="between"><div><b>${safe(x.state.name)}</b><p class="tiny muted">${safe(teams[x.state.club]?.name||"Verein")} · ${x.state.world?dateText(x.state.world.day):"Altspielstand"}</p></div>${button("Laden","archive-"+x.id,"compact")}</div>`).join("")}</div></section>`:""}<p class="muted tiny menu-footer">Karriere-Update · 20 reale Spielklassen · Offline gespeicherte Spielstände auf diesem Gerät</p>`;}
  const options=(xs,selected="")=>xs.map(x=>`<option value="${safe(x)}" ${x===selected?"selected":""}>${safe(x)}</option>`).join("");
  function creatorView(){return heading("Neue Karriere","01. Juli 2025 · 15 Jahre")+`<form id="create-career" class="stack"><section class="card"><h2>Dein Spieler</h2><div class="creator-portrait-row" id="creator-portrait" aria-live="off">${playerPortrait({first:"",last:"",birth:E.date(2010,7,1)},15,null,"portrait-preview")}<div><b>Dein Talent</b><p class="tiny muted">15 Jahre · Live-Vorschau</p></div></div><div class="form-grid"><label>Vorname<input name="first" required maxlength="20" placeholder="Vorname" autocomplete="off"></label><label>Nachname<input name="last" required maxlength="24" placeholder="Nachname" autocomplete="off"></label><label>Nationalität<select name="nationality">${options(nationalities,"Österreich")}</select></label><label>Zweite Nationalität<select name="second"><option value="">Keine</option>${options(nationalities)}</select></label><label>Position<select name="position">${positions.map((p,i)=>`<option value="${i}">${safe(p)}</option>`).join("")}</select></label><label>Starker Fuß<select name="foot"><option>Rechts</option><option>Links</option></select></label><label>Größe (cm)<input name="height" type="number" min="140" max="205" value="175" required></label><label>Gewicht (kg)<input name="weight" type="number" min="38" max="110" value="64" required></label><label>Rückennummer<input name="number" type="number" min="1" max="99" value="9" required></label><label>Hautfarbe<select name="skin"><option value="#ddb38e">Hell</option><option value="#ecc6a0">Sehr hell</option><option value="#b67e53">Mittel</option><option value="#996747">Dunkel</option></select></label><label>Haarfarbe<select name="hair"><option value="#3c2b21">Braun</option><option value="#1f2421">Schwarz</option><option value="#d6b36f">Blond</option><option value="#a95c32">Rot</option></select></label><label>Frisur<select name="hairstyle"><option value="kurz">Kurz</option><option value="scheitel">Seitenscheitel</option><option value="locken">Lockig</option><option value="buzz">Sehr kurz</option></select></label><label>Augenfarbe<select name="eyes"><option value="#725239">Braun</option><option value="#537a9d">Blau</option><option value="#6c8150">Grün</option><option value="#7f898d">Grau</option></select></label><label>Gesichtsform<select name="faceShape"><option value="oval">Oval</option><option value="rund">Rund</option><option value="markant">Markant</option></select></label></div></section><section class="card"><h2>Dein Startverein</h2><p class="muted">Jeder der ${real.length} realen Vereine ist auswählbar. Bei einem Topclub beginnt deine Laufbahn meist im Nachwuchs.</p><div class="stack"><label>Land<select id="create-country">${options(countries,"Österreich")}</select></label><label>Liga<select id="create-league"></select></label><label>Verein suchen<input id="create-search" placeholder="Vereinsname suchen" autocomplete="off"></label><label>Mannschaft<select name="club" id="create-club" required></select></label><div id="create-preview"></div></div></section>${saved?'<p class="muted tiny">Deine bisherige Karriere wird beim Start gesichert und bleibt im Hauptmenü unter „Gesicherte Karrieren“ verfügbar.</p>':""}<button type="submit" class="primary wide">Karriere starten</button>${button("Zurück","main-menu","wide")}</form>`;}
  function updateCreator(resetLeague=false){const c=document.querySelector("#create-country"),l=document.querySelector("#create-league"),q=document.querySelector("#create-search"),v=document.querySelector("#create-club");if(!c||!l||!q||!v)return;
    const prevL=l.value,prevV=v.value,ls=Object.values(E.specs).filter(s=>s.country===c.value).sort((a,b)=>a.tier-b.tier);if(resetLeague||!prevL)l.innerHTML='<option value="">Alle Ligen</option>'+ls.map(x=>`<option value="${x.key}">${safe(x.name)}</option>`).join("");
    const list=real.filter(t=>t.country===c.value&&(!l.value||t.leagueKey===l.value)&&t.name.toLocaleLowerCase("de").includes(q.value.toLocaleLowerCase("de"))).sort((a,b)=>b.baseRating-a.baseRating||a.name.localeCompare(b.name));v.innerHTML=list.map(t=>`<option value="${t.id}" ${String(t.id)===prevV?"selected":""}>${safe(t.name)} · ${t.baseRating}</option>`).join("");if(!list.length)v.innerHTML='<option value="">Kein Treffer</option>';creatorPreview();
  }
  function creatorPreview(){const select=document.querySelector("#create-club"),panel=document.querySelector("#create-preview");if(!select||!panel)return;const t=select.value===""?null:teams[Number(select.value)];panel.innerHTML=t?`<div class="club-preview" style="--team:${t.primary};--ink:${contrast(t.primary)}">${emblem(t)}<div><b>${t.baseRating} / 100</b><p>${safe(t.league)} · ${safe(t.country)}</p><p class="tiny">Training ${t.training} · Nachwuchs ${t.youth} · Konkurrenz ${t.baseRating>80?"sehr hoch":t.baseRating>64?"hoch":"moderat"}</p></div></div>${t.kitEstimated?'<p class="tiny muted">Trikotfarbe vorläufig neutral.</p>':""}`:'<p class="muted">Kein Verein gefunden.</p>';}
  async function startNew(form){const f=new FormData(form),first=String(f.get("first")||"").trim().slice(0,20),last=String(f.get("last")||"").trim().slice(0,24),id=Number(f.get("club"));if(!first||!last||f.get("club")===""||!real.some(t=>t.id===id))return;
    if(startingCareer)return;
    startingCareer=true;
    const archived=!saved||await archive();
    startingCareer=false;
    if(!archived){notice="Der bisherige Spielstand konnte nicht gesichert werden. Speicher freigeben, bevor du neu beginnst.";render();return;}
    if(screen!=="creator")return;
    const t=teams[id],pos=clamp(Number(f.get("position"))||0,0,positions.length-1);
    state=structuredClone(initial);Object.assign(state,{careerId:crypto.randomUUID?.()||"career-"+Date.now(),name:first+" "+last,position:pos,preferredPosition:pos,club:id,year:1,week:0,age:15,stats:[[39,34,32],[35,41,33],[32,35,41],[34,39,36],[38,39,32],[38,39,32],[32,37,39],[32,37,39],[32,34,43]][pos],standards:[32,35,32],trust:clamp(Math.round(75-t.baseRating*.65),18,55),form:65,world:E.create(),potential:88,meta:{first,last,nationality:String(f.get("nationality")||"Österreich"),second:String(f.get("second")||""),foot:String(f.get("foot")||"Rechts"),height:clamp(Number(f.get("height"))||175,140,205),weight:clamp(Number(f.get("weight"))||64,38,110),number:clamp(Number(f.get("number"))||9,1,99),skin:["#ddb38e","#ecc6a0","#b67e53","#996747"].includes(f.get("skin"))?f.get("skin"):"#ddb38e",hair:["#3c2b21","#1f2421","#d6b36f","#a95c32"].includes(f.get("hair"))?f.get("hair"):"#3c2b21",birth:E.date(2010,7,1),hairstyle:String(f.get("hairstyle")||"kurz"),eyes:String(f.get("eyes")||"#725239"),faceShape:String(f.get("faceShape")||"oval")}});
    state.world.simSeed=E.hash(state.careerId);
    migrate(state);state.history=[{day:state.world.day,club:id,type:"Karrierestart"}];news("Willkommen bei "+t.name+". Erkämpfe dir deine Einsatzchancen.");state.contractEnd=state.world.day+730;state.salary=Math.max(25,Math.round(t.baseRating*1.6));delete state.life.contract;life.F.contract(state);saved=state;screen="game";tab="career";notice="Deine Karriere hat begonnen.";persist();render();window.scrollTo(0,0);
  }
  function setupFootballMatch(m){
    if(!m.fixture||m.plan)return;
    const f=m.fixture,F=StartelfFootball,r=E.rng(E.hash(m.seed+":lineup"));
    const preferred=F.playable[state.preferredPosition??state.position]||"ST";
    const manager=m.kind==="national"?{formation:"4-3-3",attack:57}:E.people.coach(state.world,m.club,f.day);
    const selected=state.life.positionTrial?F.playable[state.position]||preferred:preferred;
    const role=StartelfScenes.actual(selected,manager,state.trust,state.form,r);
    const own=teamFor(m,"home"),rival=teamFor(m,"away"),start=m.subIn??0,end=m.subOut??90;
    const profile=currentPerformance(role),rating=profile.overall,attributes=profile.attributes;
    m.performanceBefore=profile;
    m.physical=attributes;
    const player={...E.matchPlayer({name:state.name,club:m.club,side:m.ownSide,birth:new Date(state.meta.birth*86400000).getUTCFullYear(),
      role,start,minutes:m.minutes,strength:rating,attributes,form:state.form,fitness:state.energy,trust:state.trust}),side:m.ownSide};
    m.actualRole=role;m.preferredRole=preferred;
    m.ownIndex=m.tournament?Number(f.home!==m.ownSide):Number(f.home!==m.club);
    m.plan=m.tournament?C.plan(state.world,state.comp,f,player):E.leaguePlan(state.world,f,player);
    const context={role,form:state.form,own:own.rating,rival:rival.rating,attack:manager.attack,formation:manager.formation,
      finishing:attributes.finishing,passing:attributes.passing,start,end,minutes:m.minutes};
    m.sceneContext=context;
    m.sceneSlots=StartelfScenes.chooseSlots(m.plan,m.ownIndex,context,r);
    m.scenes=m.sceneSlots.map(x=>x.type);m.sceneMinutes=m.sceneSlots.map(x=>x.minute);
    m.timelineCursor=0;m.ledger=[];m.sceneDesigns={};m.actionsDone={key:0,defense:0};
  }
  function attribution(m){
    return {club:m.club,side:m.ownSide,name:state.name,goals:m.goals,assists:m.assists,minutes:m.minutes??90,
      start:m.subIn??0,bestGoal:life.A.goalQuality(m),rating:m.rating,strength:overall(),
      role:m.actualRole||StartelfFootball.playable[state.position]||"ST",birth:new Date(state.meta.birth*86400000).getUTCFullYear()};
  }
  function selectedRole(f){if(state.freeAgent||state.life?.retired||life.isInjured(state,f.day))return {role:"none",minutes:0,start:0,end:0};const r=E.rng(E.hash(state.club+":"+f.day+":"+f.round+":"+state.trust)),t=currentClub();const coach=coachName(),manager=E.people.coach(state.world,state.club);let diff=(overall()-t.rating)*.57+(state.trust-50)*.42+(state.form-65)*.11+(age()-18)*1.1+(r()-.5)*12+(coach==="Jugendförderer"&&age()<20?6:coach==="Erfahrungsorientierter Trainer"&&age()<20?-6:0)+(manager.youth-50)*(age()<22?.11:0)+Math.max(0,(state.life.contract?.terms.role||0)-2)*1.15+(state.life.chem-50)*.045+((manager.attack-50)/14)*(state.position===0?1:state.position===2?-1:0);
    if(life.recoveryPlan(state,f.day-state.world.day).energy<25)return {role:"none",minutes:0,start:0,end:0};
    if(diff>=-1){const end=state.life.injury&&state.life.clearanceUntil>=f.day?65:r()<.23?Math.floor(62+r()*24):90;return {role:"starter",minutes:end,start:0,end};}
    if(diff>=-17&&age()>=16){if(r()<.7){const start=Math.floor(48+r()*36);return {role:"bench",minutes:90-start,start,end:90};}return {role:"bench",minutes:0,start:90,end:90};}
    if(age()<20&&r()<.83)return {role:"youth",minutes:90,start:0,end:90};
    return {role:"none",minutes:0,start:0,end:0};
  }
  const roleLabel=r=>({starter:"Startelf",bench:r.minutes?"Einwechslung geplant":"Ersatzbank",youth:"Nachwuchsmannschaft",none:"Nicht im Spieltagskader"}[r.role]||"Nicht im Kader");
  function nextFixture(){return !state.freeAgent&&!state.life?.retired&&E.next(state.world,state.club);}
  function ageUpdates(oldDay){syncCalendar();staffTerms.update(state);life.advance(state,overall());syncLifeSocial();if(state.loan&&state.world.day>=state.loan.until){const loan=state.loan;state.club=loan.parent;state.loan=null;life.F.endLoan(state,loan);state.life.clubSince=state.world.day;state.trust=clamp(35+Math.round(state.form*.3),20,75);state.history.unshift({day:state.world.day,club:state.club,type:"Rückkehr von Leihe"});news("Deine Leihe ist beendet. Du kehrst zu "+currentClub().name+" zurück.");}
    if(state.offer?.expires<state.world.day)state.offer=false;
    if(!state.freeAgent&&state.world.day>=state.contractEnd&&!state.life.retired){
      state.freeAgent=true;
      if(state.trust>=55&&!state.offer)state.offer={id:state.club,type:"renew",salary:Math.round(state.salary*1.15),years:2,fee:0,reason:"Der Verein möchte verlängern."};
      news("Dein Vertrag ist ausgelaufen. Du kannst einen neuen Vertrag aushandeln.");
    }
    if(new Date(oldDay*86400000).getUTCFullYear()!==new Date(state.world.day*86400000).getUTCFullYear())news("Ein neues Kalenderjahr beginnt. Trainer und Vereine bewerten ihre Kader neu.");

  }
  function advanceTime(target){const old=state.world.day;E.advance(state.world,target);ageUpdates(old);persist();}
  function makeOffer(force=false,requestedType=""){if(state.offer||state.life.retired)return;const t=currentClub(),d=new Date(state.world.day*86400000),month=d.getUTCMonth(),windowOpen=month===0||month===6||month===7;const poor=state.badStreak>=4||state.noPlay>=5||state.trust<27;if(!force&&!windowOpen)return;if(!force&&!poor&&state.trust<73&&!state.freeAgent)return;
    const r=E.rng(E.hash(state.world.day+":"+state.club+":"+state.matches+":"+requestedType));if(!force&&r()>.45)return;
    const late=requestedType==="late";
    let type=(late?"transfer":requestedType)|| (state.freeAgent?"free":poor&&age()<23&&!state.loan?"loan":"transfer");if(state.freeAgent)type="free";if(state.loan&&type==="loan")type="transfer";
    const advisor=life.D.advisors[state.life.advisor],recent=state.performanceLog||[],production=recent.reduce((n,r)=>n+r[1]+r[2],0);
    const outputBoost=Math.min(8,production*.48);
    const target=late?Math.max(33,t.rating-21):overall()+16+outputBoost+(advisor?.international||0)*.05-(age()>34?Math.min(17,(age()-33)*3):0);const pool=real.filter(v=>v.id!==state.club&&(age()>=18||v.country===t.country)&&(!poor||E.rating(state.world,v.id)<t.rating+1)&&(!late||E.rating(state.world,v.id)<=t.rating-8)&&Math.abs(E.rating(state.world,v.id)-target)<35);
    const ranked=pool.map(v=>({v,score:Math.abs(E.rating(state.world,v.id)-target)+(poor&&E.rating(state.world,v.id)>t.rating?50:0)-(v.country===t.country?(advisor?.domestic||0):(advisor?.international||0))*.038+r()*12})).sort((a,b)=>a.score-b.score);
    if(!ranked.length){news("Aktuell gibt es kein passendes Vertragsangebot.");return;}
    const v=ranked[Math.floor(r()*Math.min(6,ranked.length))].v;state.offer={id:v.id,type,years:age()<18?2:2+Math.floor(r()*2),salary:Math.max(25,Math.round(E.rating(state.world,v.id)*2.1+overall()*1.5+outputBoost*4)),fee:type==="transfer"?Math.min(state.life.contract?.terms.release||Infinity,Math.round(market()*.7)):0,until:state.world.day+(r()<.5?182:365),reason:late?"Der Verein möchte deine Erfahrung für eine Führungsrolle gewinnen.":poor?"Der Verein sieht aktuell wenig Einsatzperspektive.":state.freeAgent?"Das Probetraining hat überzeugt.":"Interesse aufgrund deiner Entwicklung."};news(type==="loan"?"Der Verein schlägt eine Leihe vor.":"Ein Vertragsangebot ist eingetroffen.");
  }
  function acceptOffer(){const o=state.offer;if(!o||!teams[o.id]||state.life.retired)return;life.F.offer(state,o,overall(),age());if(o.expires<state.world.day){state.offer=false;notice="Das Vertragsangebot ist abgelaufen.";persist();render();return;}const old=state.club;if(o.type==="renew"){state.freeAgent=false;state.contractEnd=state.world.day+o.years*365;state.salary=o.salary;news("Du hast deinen Vertrag verlängert.");}
    else{if(o.type==="loan")state.loan={parent:old,until:Math.min(o.until,state.contractEnd)};else state.loan=null;state.club=o.id;state.freeAgent=false;state.salary=o.salary;if(o.type!=="loan")state.contractEnd=state.world.day+o.years*365;state.trust=clamp(62-Math.round((currentClub().rating-overall())*.45),20,67);state.badStreak=state.noPlay=0;state.history.unshift({day:state.world.day,club:state.club,from:old,type:o.type==="loan"?"Leihe":"Verpflichtung"});news("Du wechselst zu "+currentClub().name+".");}
    life.clubChanged(state,o,old);syncLifeSocial();state.offer=false;syncCalendar();persist();render();
  }
  function seasonAchievements(){syncSeasonTitles();}
  function award(name,key){life.title(state,name,key.startsWith("cup:")?key:/^.+:[0-9]{4}$/.test(key)&&E.specs[key.split(":")[0]]?"league:"+key:key);if(!state.awards.some(x=>x.key===key)){state.awards.unshift({name,key,day:state.world.day});news("Auszeichnung: "+name);}}
  function recordPersonal(m,minutes,isYouth){const goals=m.goals||0,assists=m.assists||0;if(isYouth){state.youthMatches+=minutes>0?1:0;state.youthGoals+=goals;state.youthAssists+=assists;}
    else if(minutes>0){state.matches++;state.minutes+=minutes;state.goals+=goals;state.assists+=assists;state.ratingSum+=m.rating;const k=state.club+":"+(m.fixture?.year||new Date(state.world.day*86400000).getUTCFullYear());const t=state.clubStats[k]??={club:state.club,year:m.fixture?.year||2025,matches:0,goals:0,assists:0,minutes:0};t.matches++;t.minutes+=minutes;t.goals+=goals;t.assists+=assists;if(goals>=3)award("Hattrick","hat:"+state.world.day);if(m.bestPlayer?.[1]==="player"||!m.plan&&m.rating>=8.5)award("Spieler des Spiels","motm:"+state.world.day);}
    if(minutes>0){const perf=m.rating-6.35;state.badStreak=m.rating<5.9?state.badStreak+1:Math.max(0,state.badStreak-1);state.noPlay=isYouth?state.noPlay+1:0;state.trust=clamp(Math.round(state.trust+perf*(isYouth?2.3:3.1)+goals+assists),0,100);state.energy=clamp(state.energy-Math.round(minutes*.30)-m.scenes.length*2,0,100);}
    else{state.noPlay++;state.energy=clamp(state.energy+15,0,100);if(state.noPlay%4===0)news("Der Trainer sieht zurzeit andere Spieler vor dir. Training oder eine Leihe können helfen.");}
    if(state.badStreak===3)news("Der Trainer erwartet konstantere Leistungen.");if(state.trust>=75)award("Stammplatz erkämpft","starter");if(overall()>=80)award("Spielerstärke 80","ovr80");
  }
  begin=function(){if(state.match||state.freeAgent)return;const f=nextFixture();if(!f)return;const oldDay=state.world.day;if(f.day>state.world.day)E.advance(state.world,f.day-1);state.world.day=f.day;ageUpdates(oldDay);if(state.freeAgent||state.club!==f.home&&state.club!==f.away){persist();render();return;}
    const own=currentClub(),rival=clubOf(f.opponent),role=selectedRole(f),r=E.rng(E.hash(state.name+":"+f.key+":"+f.year+":"+f.round+":"+state.club));
    const youth=role.role==="youth",end=role.end;
    const scenes=[],sceneMinutes=[];
    state.match={mode:"league",kind:youth?"youth":"senior",competition:youth?"Nachwuchs · simuliert":E.specs[f.key].name,fixture:f,seed:E.hash(state.name+":"+f.key+":"+f.year+":"+f.round),club:state.club,rival:f.opponent,week:f.round,scenes,sceneMinutes,starter:role.role==="starter"||youth,role:role.role,subIn:role.role==="bench"&&role.minutes?role.start:null,subOut:role.role==="starter"&&end<90?end:null,minutes:role.minutes,index:0,minute:0,home:0,away:0,goals:0,assists:0,successes:0,chances:0,passes:0,rating:6,phase:"ticker",done:false,events:[],resolved:0};
    tab="career";activeScene=null;lifeTip(state.match);event(0,(youth?"Du spielst für die Nachwuchsmannschaft. Das Profispiel wird separat simuliert.":roleLabel(role)+". ")+(f.home===state.club?"Heimspiel.":"Auswärtsspiel."),"home","normal","Aufstellung");event(0,"Der Schiedsrichter gibt die Partie frei.","neutral","normal","Anpfiff");persist();render();
  };
  finishLeague=function(m){if(!m.fixture){baseFinish(m);news("Eine Partie aus dem älteren Spielstand wurde abgeschlossen. Die neue Fußballwelt startet mit dem nächsten Spiel.");syncCalendar();return;}
    const f=m.fixture,minutes=m.minutes??90,youth=m.kind==="youth",win=m.home>m.away,old=state.world.day;
    if(youth){E.advance(state.world,f.day);}
    else{const score=f.home===m.club?[m.home,m.away]:[m.away,m.home];E.advance(state.world,f.day,{...f,score,player:attribution(m),plan:m.plan,ledger:m.ledger});}
    recordPersonal(m,minutes,youth);state.training=false;state.last={home:m.home,away:m.away,goals:m.goals,assists:m.assists,rating:minutes?m.rating.toFixed(1):"—",minutes,youth,interview:minutes>0&&win};
    const c=E.leagueFor(state.world,state.club);state.points=c?.table[state.club]?.pts||0;ageUpdates(old);seasonAchievements();makeOffer(false);
  };
  function stat(n,v){return `<div class="stat"><span class="label">${safe(n)}</span><b>${safe(v)}</b></div>`;}
  function hubGroup(title,links){
    return `<section class="card hub-group"><h2>${safe(title)}</h2><div class="hub-links">${links.join("")}</div></section>`;
  }
  function pageBack(label,action){
    return button(`<span aria-hidden="true">‹</span> ${safe(label)}`,action,"hub-back");
  }
  function viewChoices(label,choices,current){
    return `<div class="view-choices" role="group" aria-label="${safe(label)}">${choices.map(([id,text])=>
      `<button type="button" data-action="${safe(id)}" aria-pressed="${current===id}">${safe(text)}</button>`).join("")}</div>`;
  }
  function upcomingCard(f,competition,home,away,roleNote,action,details=""){
    const mandatory=I.nextEvent(state),required=mandatory&&I.important.has(mandatory.type);
    const matchButton=required?button("Entscheidung treffen","inbox-open-"+encodeURIComponent("event:"+mandatory.id),"primary wide"):
      button("Spiel starten",action,"primary wide");
    return `<section class="card career-match">
      <div class="career-card-head"><h2>Nächstes Spiel</h2><time datetime="${E.iso(f.day)}">${dateText(f.day)}</time></div>
      <p class="career-competition">${safe(competition)}</p>
      <div class="career-fixture" aria-label="${safe(home.name+" gegen "+away.name)}">
        <div>${logoBadge(home,"career-crest")}<b>${safe(home.name)}</b></div>
        <span aria-hidden="true">–</span>
        <div>${logoBadge(away,"career-crest")}<b>${safe(away.name)}</b></div>
      </div>
      ${roleNote?`<p class="career-lineup">${safe(roleNote)}</p>`:""}
      ${required?'<p class="career-required">Vor dem Spiel ist eine Entscheidung offen.</p>':""}
      ${matchButton}${details}
    </section>`;
  }
  careerView=function(){
    const t=currentClub(),league=E.leagueFor(state.world,state.club),cup=upcomingFixture(),last=state.last;
    let next;
    if(cup){
      const own="c:"+state.club;
      const stage=cup.type==="nation"?"Nationalteam · "+fixtureStage(cup):fixtureStage(cup);
      next=upcomingCard(cup,cup.name+" · "+stage,C.team(state.world,state.comp,cup.home),C.team(state.world,state.comp,cup.away),
        cup.type==="nation"?"Du bist nominiert.":cup.home===own?"Heimspiel":"Auswärtsspiel","play-comp",
        button("Wettbewerb ansehen","tourney-upcoming-"+encodeURIComponent(cup.id),"career-match-link"));
    }else if(state.freeAgent){
      const seek=state.offer?button("Vertragsangebot ansehen","life-open-contract","primary wide"):
        button("Probetraining suchen","trial","primary wide");
      next=`<section class="card career-match"><h2>Vereinssuche</h2><p>Du bist derzeit ohne Verein.</p>${seek}</section>`;
    }else{
      const fixture=nextFixture();
      if(fixture){
        const role=selectedRole(fixture);
        next=upcomingCard(fixture,E.specs[fixture.key].name+" · Spieltag "+(fixture.round+1),clubOf(fixture.home),clubOf(fixture.away),
          (fixture.home===state.club?"Heimspiel":"Auswärtsspiel")+" · "+roleLabel(role),"play");
      }else next=`<section class="card career-match"><h2>Saison beendet</h2>${button("Zur nächsten Saison","next-season","primary wide")}</section>`;
    }
    const p=currentPerformance();
    const standing=league?.table[state.club]?.mp&&!state.freeAgent?E.rank(league).findIndex(row=>row.id===state.club)+1:0;
    const player=`<section class="card career-player">
      <h2>Dein Spieler</h2>
      <div class="career-player-meta"><strong>${safe(positions[state.position])}</strong><span>${safe(life.D.roles[state.life.role]||trustStatus())}</span></div>
      <div class="career-values">${stat("Stärke",p.overall)}${stat("Energie",Math.round(state.energy)+" %")}</div>
      <p class="career-form"><span>Form</span><strong>${safe(ratingModel.labels[p.form])}</strong></p>
      ${state.life.injury?button(safe(state.life.injury.name),"life-open-medical","career-medical"):""}
    </section>`;
    const review=last?`<section class="card career-review">
      <div class="career-card-head"><h2>Letztes Spiel</h2><strong class="career-score">${last.home} : ${last.away}</strong></div>
      <p>${safe(last.competition||(last.youth?"Nachwuchs":t.league))}</p>
      <div class="career-values">${stat("Note",last.rating)}${stat("Tore",last.goals||0)}${stat("Vorlagen",last.assists||0)}</div>
      ${last.interview?`<details class="stat-details"><summary>Reaktion zum Spiel</summary><div class="row">${button("Team loben","team","compact")}${button("Selbstbewusst auftreten","press","compact")}</div></details>`:""}
    </section>`:"";
    const club=`<section class="card career-club"><h2>Mein Verein</h2>
      ${league&&!state.freeAgent?`<p>${safe(t.league)}${standing?" · Platz "+standing+" von "+league.members.length:""}</p>`:""}
      <div class="hub-links">${sectionTile("club","Vereinszentrale","open-manage")}</div></section>`;
    return heading("Karriere")+`<div class="career-dashboard"><div>${next}${review}</div><div>${player}${club}</div></div>`;
  };
  function managementView(){
    const t=currentClub();
    return pageBack("Zur Karriere","career-home")+heading("Vereinszentrale",safe(t.name))
      +hubGroup("Verein",[lifeUI.tile("squad"),lifeUI.tile("coach"),lifeUI.tile("legend")])
      +hubGroup("Verträge",[lifeUI.tile("contract"),lifeUI.tile("advisor"),lifeUI.tile("sponsors")])
      +`<section class="card"><details class="stat-details"><summary>Spielerprofil</summary>
      <div class="profile-identity">${playerPortrait(state.meta,age(),t,"portrait-medium")}<div><b>${safe(state.name)}</b><p>${age()} Jahre · Nr. ${state.meta.number}</p></div></div>
      <p>${safe(state.meta.nationality)}${state.meta.second?" / "+safe(state.meta.second):""} · ${state.meta.height} cm · ${state.meta.weight} kg · ${safe(state.meta.foot)}</p>
      <p>${safe(coachName())} · Konkurrenz ${t.rating>80?"sehr hoch":t.rating>63?"hoch":"moderat"}</p>
      ${button("Mehr Einsatzzeit verlangen","talk-time","compact",state.freeAgent||state.world.day<state.nextTalk)}</details></section>
      ${ownPlayerProfile()}
      <section class="card"><h2>Vereinsverlauf</h2>${state.history.length?state.history.map(h=>`<div class="history-line"><span>${dateText(h.day)}</span><b>${safe(teams[h.club]?.name)} · ${safe(h.type)}</b></div>`).join(""):"<p>Noch keine Wechsel.</p>"}</section>
      <section class="card"><h2>Trophäenraum</h2>${state.awards.length?state.awards.map(a=>`<div class="history-line"><b class="trophy-label">${trophyImage(a.key)} ${safe(a.name)}</b><span>${dateText(a.day)}</span></div>`).join(""):"<p class='muted'>Deine ersten Erfolge warten auf dich.</p>"}</section>`;
  }
  let worldPerson=null,worldPersonReturn="world",worldMode="overview";
  const personLink=(id,name)=>id==="player"?safe(name):button(safe(name),"world-person-"+encodeURIComponent(id),"club-link");
  const totalsText=(a)=>`${a?.[0]||0} Sp. · ${a?.[2]||0} T · ${a?.[3]||0} Vorl.`;
  const performanceRate=(count,minutes)=>minutes>0?(count*90/minutes).toFixed(2):"–";
  const historyList=(rows)=>rows.slice().reverse().map(x=>
    `<div class="history-line"><span>${dateText(x[0])} · ${safe(E.specs[x[5]]?.name||C?.map[x[5]]?.name||x[5]||"Spiel")}</span><b>${x[1]} T · ${x[2]} V · ${x[3]} Min. · ${(x[4]/10).toFixed(1)}</b></div>`).join("")||"<p>Noch keine Einzelspielwerte erfasst.</p>";
  function recentPlayer(p){
    const games=p.recent||[];
    const form=Number.isFinite(p.form)?p.form:null;
    const indicator=form===null?"<p>Für dieses Profil liegt kein Formverlauf vor.</p>":
      `<meter class="player-form" min="0" max="100" low="45" high="69" optimum="100" value="${form}" aria-label="Form"></meter>
       <p>${safe(p.formName)} · ${Math.round(form)} / 100</p><p>${p.streak||0} Spiele mit Tor in Folge · ${p.drought||0} Spiele ohne Tor</p>`;
    return `<section class="card"><h2>Aktuelle Form</h2>${indicator}
      <details class="stat-details" open><summary>Letzte fünf Einsätze</summary>${historyList(games.slice(-5))}</details>
      <details class="stat-details"><summary>Letzte zehn Einsätze</summary>${historyList(games)}</details></section>`;
  }
  function ownPlayerProfile(){
    const form=state.form??50,current=currentPerformance();
    const records=Object.values(state.seasonBook?.stats||{}).filter(x=>x.level==="pro");
    const rated=records.reduce((n,r)=>n+(r.ratingGames||0),0),minutes=records.reduce((n,r)=>n+(r.minutes||0),0);
    const average=rated?(records.reduce((n,r)=>n+(r.ratingSum||0),0)/rated).toFixed(2):"–";
    const league=E.leagueFor(state.world,state.club),leagueKey=league?.key;
    const season=league?.year,seasonLabel=E.specs[leagueKey]?.season==="2025"?String(season):season+"/"+String(season+1).slice(-2);
    const thisYear=records.filter(r=>r.season===seasonLabel);
    const figures=[["Saisontore",thisYear.reduce((n,r)=>n+r.goals,0)],["Saisonvorlagen",thisYear.reduce((n,r)=>n+r.assists,0)],
      ["Aktuelle Stärke",current.overall],["Grundstärke",current.ground],["Karrieretore",state.goals],["Karrierevorlagen",state.assists],["Erfasste Minuten",minutes],["Ø Note",average]];
    return `<section class="card"><h2>Saison und Karriere</h2><div class="stats-metrics">${figures.map(([n,v])=>stat(n,v)).join("")}</div></section>`+
      recentPlayer({form,formName:ratingModel.labels[current.form],streak:state.scoringStreak,drought:state.scoringDrought,recent:state.performanceLog||[]});
  }
  function profileData(id){
    const p=E.people.person(state.world,id);
    if(!p)return heading("Spielerprofil")+button("Zurück","world-person-back","compact");
    const a=p.totals||[],g=p.goals||0,ass=p.assists||0;
    const recent=recentPlayer(p);
    const day=new Date(state.world.day*86400000);
    const year=E.leagueFor(state.world,p.club)?.year??day.getUTCFullYear()-(day.getUTCMonth()<6?1:0);
    const season=p.careerYears?.[year]||[];
    const figures=[["Gesamtrating",p.rating],["Grundstärke",p.baseRating??p.rating],["Bestes Rating",p.peakRating??p.rating],["Saisontore",season[2]??(p.season===year?p.seasonGoals||0:0)],["Saisonvorlagen",season[3]??(p.season===year?p.seasonAssists||0:0)],
      ["Tor­beteiligungen",g+ass],["Einsätze",p.games||0],["Erfasste Minuten",a[1]||0],["Ø Note",a[0]?((a[4]||0)/a[0]/10).toFixed(2):"–"],
      ["Tore pro 90",performanceRate(a[2]||0,a[1])],["Vorlagen pro 90",performanceRate(a[3]||0,a[1])],
      ["Beteiligungen pro 90",performanceRate((a[2]||0)+(a[3]||0),a[1])],["Minuten pro Tor",a[2]?Math.round(a[1]/a[2]):"–"],
      ["xG",((a[5]||0)/1000).toFixed(2)],["xA",((a[6]||0)/1000).toFixed(2)]];
    const comps=Object.entries(p.competitions||{}).sort(([a],[b])=>Number(b.split("|")[1])-Number(a.split("|")[1]));
    const lines=comps.map(([key,row])=>{
      const [scope,edition,club,side]=key.split("|");
      const name=E.specs[scope]?.name||C?.map[scope]?.name||scope;
      const team=side?.startsWith("n:")?C?.nations[side]?.name:teams[Number(club)]?.name;
      return `<div class="history-line"><span>${safe(name)} ${safe(edition)}${team?" · "+safe(team):""}</span><b>${totalsText(row)} · ${row[1]} Min.</b></div>`;
    }).join("");
    const stats=Object.entries(p.attributes||{}),attrs={finishing:"Abschluss",power:"Schusskraft",accuracy:"Schussgenauigkeit",positioning:"Stellungsspiel",pace:"Tempo",
      heading:"Kopfball",control:"Ballkontrolle",composure:"Kaltschnäuzigkeit",decision:"Entscheidungen",passing:"Passspiel",vision:"Spielübersicht",
      creativity:"Kreativität",crossing:"Flanken",technique:"Technik",dribbling:"Dribbling",tackling:"Zweikämpfe",keeping:"Torwartspiel",
      penalties:"Elfmeter",free:"Freistöße",corners:"Eckbälle"};
    const marketHistory=(p.marketHistory||[]).slice(-12);
    const best=p.careerBest,b=p.records||{};
    return heading(safe(p.name),[StartelfFootball.roles[p.role]?.[1]||p.position, p.age+" Jahre",teams[p.club]?.name||p.origin].map(safe).join(" · "))
     +button("Zurück","world-person-back","compact")
     +`<section class="card"><h2>Saison und Karriere</h2><div class="stats-metrics">${figures.map(([n,v])=>stat(n,v)).join("")}</div>
       <p>Karriere · ${g} Tore · ${ass} Vorlagen</p><p>Paraden ${a[10]||0} · Zu-null-Spiele ${a[12]||0} · gehaltene Elfmeter ${a[11]||0} · Blocks ${a[9]||0}</p>
       ${best?`<p>Beste Saison · ${best[0]} · ${best[1]} Spiele · ${best[2]} Tore · ${best[3]} Vorlagen</p>`:""}
       <p>Rekorde · ${b.g||0} Tore in einem Spiel · ${b.streak||0} Spiele mit Tor in Folge · ${b.seasonGoals||0} Saisontore</p></section>`
     +recent
     +`<section class="card"><h2>Marktwert</h2><strong>${fmtMoney(p.market||0)}</strong>
       ${p.contractWage?`<p>Aktueller Vertrag · ${fmtMoney(p.contractWage)} pro Woche</p>`:""}
       ${marketHistory.slice().reverse().map(([day,value])=>`<div class="history-line"><span>${dateText(day)}</span><b>${fmtMoney(value)}</b></div>`).join("")}</section>
       <section class="card"><h2>Wettbewerbsstatistik</h2>${lines||"<p>Detailwerte sind ab dem nächsten Einsatz verfügbar.</p>"}</section>
       <section class="card"><h2>Attribute</h2><details class="stat-details"><summary>Einzelwerte ansehen</summary><div class="stats-metrics">${stats.map(([n,v])=>stat(ratingModel.names[n]||attrs[n]||n,v)).join("")}</div></details></section>`;
  }
  function rankings(rows,field){
    return rows.filter(x=>x[field]>0).sort((a,b)=>b[field]-a[field]||(a.minutes||0)-(b.minutes||0)).slice(0,20)
      .map(x=>`<div class="history-line"><span>${personLink(x.id,x.name)} <small>${safe(teams[x.club]?.name||"")}</small></span><b>${x[field]}${x.minutes?` <small> · ${performanceRate(x[field],x.minutes)}/90</small>`:""}</b></div>`).join("")||"<p>Für diese Auswahl gibt es noch keine Einträge.</p>";
  }
  const worldScreens=["Tabelle","Vereine","Spielplan","Torschützen","Historie","Rangliste","Datenstand","Weltweit"];
  function clubDetails(id){const t=clubOf(id),roster=E.squad(state.world,id),c=E.leagueFor(state.world,id);return `<section class="card"><div class="club-preview" style="--team:${t.primary};--ink:${contrast(t.primary)}">${emblem(t)}<div><h2>${safe(t.name)}</h2><p>${t.rating} GES · ${safe(t.league)}</p></div></div><p class="muted">Training ${t.training} · Jugend ${t.youth} · Bewertung geschätzt</p>${t.kitEstimated?'<p class="tiny muted">Vereinsfarben noch nicht verifiziert; neutrales Ersatztrikot.</p>':""}<p class="tiny muted">Historische Vereinszugehörigkeit: ${safe(t.source||"Altspielstand")}</p><h3 style="margin-top:14px">Simulierter Kader</h3><p class="tiny muted">Generierte Namen und Fähigkeiten, keine realen Spielerdaten.</p>${roster.map(p=>`<div class="history-line"><b>${personLink(p.id,p.name)}</b><span>${safe(StartelfFootball.roles[p.role]?.[1]||p.position)} · ${p.age} J. · ${p.rating}</span></div>`).join("")}${button("Zurück zur Liga","world-back","wide")}</section>`;}
  function matchGoals(result){
    if(!result.goals)return '<p class="tiny muted">Für dieses ältere Spiel wurde kein Torprotokoll gespeichert.</p>';
    return result.goals.map(([minute,side,scorer,creator,kind])=>{
      const p=E.people.person(state.world,scorer),a=creator&&E.people.person(state.world,creator);
      const team=side===0?result.home:result.away,name=typeof team==="number"?teams[team]?.name:resultName(team);
      const who=scorer==="player"?state.name:p?.name;
      return `<div class="history-line"><span>${minute}′ · ${safe(name||"")}</span><b>${who?personLink(scorer,who):"Tor"}${kind==="own"?" · Eigentor":a?" · Vorlage "+safe(a.name):creator==="player"?" · Deine Vorlage":""}</b></div>`;
    }).join("")||"<p>Keine Tore.</p>";
  }
  function leagueOptions(){const ls=Object.values(E.specs).filter(s=>s.country===worldCountry);if(!ls.some(x=>x.key===worldLeague))worldLeague=ls[0]?.key||"de.1";return ls;}
  function worldView(){
    if(worldPerson!==null)return profileData(worldPerson);
    if(worldClub!==null)return heading("Verein")+clubDetails(worldClub);
    if(worldMode==="overview")return heading("Fußballwelt")
      +hubGroup("Wettbewerbe",[
        sectionTile("club","Ligen und Tabellen","world-league-open"),
        sectionTile("competitions","Pokale und Turniere","open-competitions"),
        sectionTile("nations","Nationalmannschaften","open-nations"),
      ])
      +hubGroup("Spieler und Vereine",[
        sectionTile("stats","Ranglisten","world-ranks-open"),
        lifeUI.tile("transfers"),lifeUI.tile("rivals"),lifeUI.tile("awards"),
      ]);
    const ls=leagueOptions(),c=state.world.leagues[worldLeague],spec=E.specs[worldLeague];
    let content="";if(worldSection==="Tabelle"){content=`<div class="table-scroll"><table class="league-table"><thead><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>TD</th><th>PKT</th></tr></thead><tbody>${E.rank(c).map((x,i)=>`<tr class="${x.id===state.club?"my-club":""}"><td>${i+1}</td><td><button class="club-link" data-action="worldclub-${x.id}">${logoBadge(teams[x.id],"list-crest")}${safe(teams[x.id].name)}</button></td><td>${x.mp}</td><td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td>${x.gf-x.ga}</td><td><b>${x.pts}</b></td></tr>`).join("")}</tbody></table></div>`;}
    else if(worldSection==="Vereine"||worldSection==="Rangliste"){const ids=worldSection==="Vereine"?c.members:real.map(t=>t.id);content=`<input id="world-search" placeholder="Verein suchen" autocomplete="off"><div class="stack" id="world-list">${ids.slice().sort((a,b)=>E.rating(state.world,b)-E.rating(state.world,a)).map((id,i)=>`<div class="between world-team" data-name="${safe(teams[id].name.toLowerCase())}"><div><button class="club-link" data-action="worldclub-${id}">${logoBadge(teams[id],"list-crest")}${worldSection==="Rangliste"?(i+1)+". ":""}${safe(teams[id].name)}</button><p class="tiny muted">${safe(clubOf(id).league)}</p></div><b>${E.rating(state.world,id)}</b></div>`).join("")}</div>`;}
    else if(worldSection==="Spielplan"){content=`<h3>Nächste Spieltage</h3>${c.rounds.slice(c.round,c.round+3).map((r,i)=>`<div class="fixture-day"><b>Spieltag ${c.round+i+1} · ${dateText(r.day)}</b>${r.pairs.map(([a,b])=>`<div class="fixture-teams">${logoName(teams[a])}<b>–</b>${logoName(teams[b])}</div>`).join("")}</div>`).join("")||"<p>Saison abgeschlossen.</p>"}<h3 style="margin-top:12px">Letzte Ergebnisse</h3>${c.results.slice(0,20).map(r=>`<details class="stat-details"><summary class="history-line">${logoName(teams[r.home])}<b>${r.g}:${r.h}</b>${logoName(teams[r.away])}</summary>${matchGoals(r)}</details>`).join("")||"<p>Noch keine Ergebnisse.</p>"}`;}
    else if(worldSection==="Torschützen"){
      const scorers=Object.values(c.scorers);
      content=`<h3>Ligatore</h3>${rankings(scorers,"g")}<h3>Ligavorlagen</h3>${rankings(scorers,"a")}`;
    }
    else if(worldSection==="Weltweit"){
      const d=new Date(state.world.day*86400000),year=d.getUTCFullYear()-(d.getUTCMonth()<6?1:0);
      const chart=E.people.leaders(state.world,year),award=E.people.people(state.world).monthAwards?.[0];
      const own={id:"player",name:state.name,club:state.club,g:0,a:0,minutes:0};
      for(const row of Object.values(state.seasonBook?.stats||{})){
        if(row.level!=="pro"||Number(row.season.split("/")[0])!==year)continue;
        own.g+=row.goals;own.a+=row.assists;own.minutes+=row.minutes;
      }
      const best=[...E.people.ratingLeaders(state.world),{...own,rating:overall()}].sort((a,b)=>b.rating-a.rating).slice(0,20);
      content=`<h3>Aktuell stärkste Spieler</h3>${best.map(p=>`<div class="history-line"><span>${personLink(p.id,p.name)} <small>${safe(teams[p.club]?.name||"")}</small></span><b>${p.rating} GES</b></div>`).join("")}
        <h3>Vereinstore · Saison ${year}</h3>${rankings([...chart.goals,own],"g")}<h3>Vorlagen in Vereinswettbewerben</h3>${rankings([...chart.assists,own],"a")}
        ${award?`<h3>Spieler des Monats</h3><div class="history-line">${personLink(award.id,award.name)}<span>${award.month}/${award.year} · ${award.g} Tore · ${award.a} Vorlagen</span></div>`:""}`;
    }
    else if(worldSection==="Historie"){content=state.world.history.filter(h=>h.key===c.key).map(h=>`<div class="history-line"><span>${h.year}${spec.season==="2025"?"":"/"+String(h.year+1).slice(-2)}</span><b class="trophy-label">${trophyImage(h.key)} ${safe(teams[h.winner]?.name)}</b><span>${h.pts} Pkt.</span></div>`).join("")||"<p>Die erste Saison läuft noch.</p>";}
    else{content=`<p>Historischer Datenstand: 01.07.2025. ${real.length} reale Vereine, ${Object.keys(E.specs).filter(k=>k!=="demo").length} Spielklassen, ${countries.length} Länder.</p><p class="muted tiny">Vereinslisten: OpenFootball (gemeinfrei). Ratings: Ligastärke, historische Resultate und geschätzte Kaderqualität. Kader sind generiert. Spielpläne, Auf-/Abstieg und Kalenderformate sind vereinfacht; die vollständigen Amateurpyramiden, Play-offs und Pokalregeln fehlen noch.</p><div class="stack">${countries.map(n=>`<div class="between"><b>${safe(n)}</b><span>${real.filter(t=>t.country===n).length} Vereine · ${Object.values(E.specs).filter(s=>s.country===n).length} Ligen</span></div>`).join("")}</div><p class="tiny muted">Vereinsdaten: <a href="https://github.com/openfootball/football.json" target="_blank" rel="noopener">OpenFootball</a>. Wappen: <a href="https://github.com/JoseArroyave/football-logos" target="_blank" rel="noopener">Football Logos Repository</a>, FC Südtirol: <a href="https://www.footylogos.com/logos/fc-suditrol" target="_blank" rel="noopener">FootyLogos</a>. Die Wappen gehören ihren jeweiligen Rechteinhabern. Logo-Versionen können vom historischen Spieljahr abweichen; bei fehlenden Bildern erscheint das Vereinsfarbenschild.</p>`;}
    const isLeague=worldMode==="league",sections=isLeague?[0,2,1,3,4,6]:[7,5];
    const labels={3:"Torjäger",4:"Verlauf",6:"Datenstand",7:"Spieler",5:"Vereine"};
    const controls=viewChoices(isLeague?"Ligaansicht":"Ranglistenansicht",sections.map(i=>["worldtab-"+i,labels[i]||worldScreens[i]]),"worldtab-"+worldScreens.indexOf(worldSection));
    const filters=isLeague?`<section class="card world-league-choice"><div class="form-grid">
      <label>Land<select id="world-country">${options(countries,worldCountry)}${state.club<3?'<option value="Altspielstand">Altspielstand</option>':""}</select></label>
      <label>Liga<select id="world-league">${ls.map(x=>`<option value="${x.key}" ${x.key===worldLeague?"selected":""}>${safe(x.name)}</option>`).join("")}</select></label>
      </div></section>`:"";
    return pageBack("Zur Fußballwelt","world-home")+heading(isLeague?"Ligen und Tabellen":"Ranglisten")
      +filters+controls+`<section class="card world-results"><h2>${safe(isLeague?spec.name+" · "+c.year:worldSection==="Rangliste"?"Vereinsrangliste":"Spielerranglisten")}</h2>${content}</section>`;

  }
  function bookedStaffHTML(){
    return ["trainer","physio"].map(slot=>{
      const booking=state.staff[slot];
      if(!booking) return "";
      const plan=STAFF_TIERS[booking.tier][slot];
      const effect=slot==="trainer" ? DEVELOPMENT_NAMES[booking.skill]+" · +"+booking.boost+" % FP" : "+"+plan.energy+" Energiepunkte";
      return `<p class="staff-booked"><b>${staffName(slot,booking)}</b><span>${effect} · ${staffUseLabel(slot,booking.remaining)} übrig${slot==="trainer"?" · bis "+dateText(booking.ends):""}</span></p>`;
    }).join("");
  }

  function staffView(){
    const slot=staffFocus==="physio"?"physio":"trainer";
    const skill=slot==="trainer"?Number(staffFocus):null;
    const booking=state.staff[slot];
    const choices=[0,1,6,2,3,4,5].map(i=>`<option value="${i}" ${String(i)===staffFocus?"selected":""}>${DEVELOPMENT_NAMES[i]}</option>`).join("");
    const offers=STAFF_TIERS.map((tier,index)=>{
      const plan=tier[slot],reason=staffHiringBlock(slot,tier,skill);
      const name=staffName(slot,{tier:index,skill});
      const effect=slot==="trainer" ? "+"+plan.boost+" % FP pro Einheit" : "+"+plan.energy+" Energiepunkte je Behandlung · Form bleibt erhalten";
      const active=booking?.tier===index && (slot==="physio"||booking.skill===skill);
      return `<article class="card staff-offer">
        <div class="between"><div><p class="label">${tier.label}</p><h3>${name}</h3></div><b>${fmtMoney(plan.price)}</b></div>
        <p>${effect}</p>
        <p class="tiny muted">${staffUseLabel(slot,STAFF_SESSIONS)}${slot==="trainer"?" · "+staffTerms.duration+" Spieltage":""} · ab ${fmtMoney(tier.minSalary)} Monatsgehalt</p>
        ${active?`<p class="notice">${staffUseLabel(slot,booking.remaining)} übrig</p>`
          :`${reason?`<p class="tiny muted">${reason}</p>`:""}${button("Paket buchen","hire-staff-"+staffFocus+"-"+index,"primary wide",Boolean(reason))}`}
      </article>`;
    }).join("");
    return heading("Personal Trainer &amp; Physios")+`
      <section class="card">
        ${button(I.state(state).returnId?"Zurück zum Posteingang":"Zurück zur Entwicklung","staff-back","compact")}
        <div class="grid stats">${stat("Guthaben",fmtMoney(state.money))}${stat("Monatsgehalt",hasActiveContract()?fmtMoney(state.salary):"Ohne aktiven Vertrag")}</div>
        ${bookedStaffHTML()}
        ${notice?`<p class="notice" role="status">${safe(notice)}</p>`:""}
        <label class="staff-field" for="staff-focus">Schwerpunkt<select id="staff-focus">${choices}<option value="physio" ${slot==="physio"?"selected":""}>Physio · Regeneration</option></select></label>
        ${slot==="trainer"&&state.staff.trainerNext?`<p class="staff-booked"><b>Verlängerung ist gebucht</b><span>Start am ${dateText(state.staff.trainerNext.start)} · ${staffUseLabel(slot,state.staff.trainerNext.remaining)}</span></p>`:""}
      </section>
      <div class="staff-offers">${offers}</div>`;
  }

  const noteText=n=>n?(n/10).toFixed(1).replace(".",","):"–";
  const deltaText=n=>n>0?"↑ +"+n:n<0?"↓ −"+Math.abs(n):"–";
  const deltaClass=n=>n>0?"gain":n<0?"loss":"steady";
  function performanceChangeHTML(last){
    const changes=last.changes,delta=last.to-last.from;
    const highlights=changes.filter(([,a,b])=>a!==b).sort((a,b)=>Math.abs(b[2]-b[1])-Math.abs(a[2]-a[1])).slice(0,3);
    const judgment=last.note>=90?"Weltklasseleistung":last.note>=80?"Herausragende Leistung":last.note<55?"Schwache Leistung":"Spielbewertung";
    const rows=changes.map(([key,before,after])=>{
      const diff=after-before;
      return `<div class="rating-change-row"><span>${safe(ratingModel.names[key])}</span><b>${before} → ${after}</b><strong class="${deltaClass(diff)}" aria-label="${diff===0?"Unverändert":diff>0?"Zunahme "+diff:"Abnahme "+(-diff)}">${deltaText(diff)}</strong><i aria-hidden="true" class="rating-change-bar ${deltaClass(diff)}" style="--level:${after}%"></i></div>`;
    }).join("");
    return `<section class="card rating-result"><h2>Deine Leistungsentwicklung</h2><p>${noteText(last.note)} · ${judgment} · ${ratingModel.labels[last.form]}</p>
      <div class="rating-result-total"><span>Gesamtrating</span><strong>${last.from} → <span data-rating-count="${last.from}" data-rating-end="${last.to}">${last.to}</span></strong><b class="${deltaClass(delta)}">${deltaText(delta)}</b></div>
      ${highlights.length?`<p class="rating-highlights">${highlights.map(([key,a,b])=>`<span>${safe(ratingModel.names[key])} <strong class="${deltaClass(b-a)}">${deltaText(b-a)}</strong></span>`).join("")}</p>`:""}
      <details class="stat-details"><summary>Alle Attributsänderungen</summary><div class="rating-change-list">${rows}</div></details></section>`;
  }
  let ratingSeason=null,ratingAttribute="finishing";
  function ratingBars(rows,value,label){
    const points=rows.length<=68?rows:Array.from({length:68},(_,i)=>rows[Math.round(i*(rows.length-1)/67)]);
    if(!points.length)return "<p>Der Verlauf beginnt mit deinem nächsten Einsatz.</p>";
    const first=points[0],last=points.at(-1),start=value(first),end=value(last);
    return `<div class="rating-chart" role="img" aria-label="${safe(label)} · ${start} bis ${end}">${points.map(x=>`<i style="--level:${value(x)}%" title="${dateText(x.day)} · ${value(x)}"></i>`).join("")}</div>
      <div class="rating-chart-label"><span>${dateText(first.day)} · ${start}</span><span>${dateText(last.day)} · ${end}</span></div>`;
  }
  function performanceArchive(compact=false){
    const d=state.performanceRating;
    if(!d?.history.length)return compact?"":"<section class='card'><h2>Ratingverlauf</h2><p>Spiele eine Partie, um deinen Verlauf aufzubauen.</p></section>";
    const seasons=Object.keys(d.seasons).reverse(), selected=ratingSeason===""||seasons.includes(ratingSeason)?ratingSeason:(compact?"":seasons[0]||"");
    const rows=selected?d.history.filter(x=>x.season===selected):d.history,records=d.records;
    const selection=`<label>Spielzeit<select id="rating-season"><option value="">Gesamte Karriere</option>${seasons.map(x=>`<option value="${safe(x)}" ${selected===x?"selected":""}>${safe(x)}</option>`).join("")}</select></label>`;
    const attribute=`<label>Attribut<select id="rating-attribute">${Object.entries(ratingModel.names).filter(([k])=>k!=="keeping").map(([k,n])=>`<option value="${k}" ${ratingAttribute===k?"selected":""}>${safe(n)}</option>`).join("")}</select></label>`;
    const best=records.season,recordValues=[["Höchstes Rating",records.high],["Niedrigstes Rating",records.low],["Beste Saison",best?noteText(best.note)+" · "+best.id:"–"],
      ["Beste Leistungsserie",(records.series||0)+" Spiele ab 8,0"],["Längste Weltklasseform",(records.elite||0)+" Spiele"],
      ["Größter Anstieg","+"+(records.fastest||0)],["Größter Rückgang","−"+(records.fall||0)],["Stärkstes Comeback",records.comeback?records.comeback.rating+" GES nach "+records.comeback.matches+" Spielen":"–"],
      ["Spiele ab 9,0",records.count90],["Spiele mit 10,0",records.count100]];
    return `<section class="card rating-history"><h2>Ratingverlauf</h2>${selection}${ratingBars(rows,x=>x.level,"Gesamtrating")}
      <h3>Attribut im Saisonverlauf</h3>${attribute}${ratingBars(rows,x=>x.attrs[ratingAttribute],ratingModel.names[ratingAttribute])}
      <details class="stat-details"><summary>Persönliche Ratingrekorde</summary><div class="stats-metrics">${recordValues.map(([n,v])=>stat(n,v)).join("")}</div>
      <h3>Beste Attributswerte</h3><div class="rating-change-list">${Object.entries(records.bestAttributes).filter(([k])=>k!=="keeping").map(([k,v])=>`<div class="history-line"><span>${safe(ratingModel.names[k])}</span><b>${v}</b></div>`).join("")}</div></details></section>`;
  }
  function performanceNews(result){
    const story=ratingModel.report(state.performanceRating,result);
    if(!story)return;
    const [title,body]={
      elite:["Form seines Lebens",state.name+" wurde fünf Einsätze in Folge mit mindestens 9,0 bewertet und steht bei "+story.to+" GES."],
      rise:["Außergewöhnlicher Ratinganstieg",state.name+" verbessert sich in kurzer Zeit von "+story.from+" auf "+story.to+" GES."],
      fall:["Schwere Formkrise",state.name+" fällt nach schwachen Partien von "+story.from+" auf "+story.to+" GES."],
      comeback:["Starkes Comeback",state.name+" erreicht nach überstandener Verletzung wieder "+story.to+" GES."],
    }[story.key];
    life.emit(state,"performance",title,body,story.day,"rating-"+story.key+"-"+story.day,"STARTELF Sport");
  }
  const developmentViews=[["overview","Übersicht"],["practice","Training"],["attributes","Attribute"],["history","Verlauf"]];
  let developmentView="overview";
  trainingView=function(){
    const profile=currentPerformance(),p=state.performanceRating;
    const head=heading("Entwicklung")+viewChoices("Entwicklung",developmentViews.map(([key,label])=>["development-"+key,label]),"development-"+developmentView);
    if(developmentView==="history")return head+performanceArchive();
    if(developmentView==="attributes"){
      const groups=[
        ["Angriff",["finishing","power","accuracy","heading","composure","crossing"]],
        ["Spielaufbau und Technik",["passing","vision","technique","dribbling","control","creativity","decision"]],
        ["Athletik und Defensive",["pace","acceleration","stamina","agility","reaction","tackling","positioning","recovery","leadership"]],
        ["Standards",["penalties","free","corners"]],
      ];
      return head+`<div class="attribute-groups">${groups.map(([label,keys],i)=>`<section class="card">
        <details ${i===0?"open":""}><summary>${safe(label)}</summary><table class="rating-attributes">
        <thead><tr><th>Attribut</th><th>Aktuell</th><th>Grundwert</th></tr></thead>
        <tbody>${keys.map(key=>`<tr><th scope="row">${safe(ratingModel.names[key])}</th><td><strong>${profile.attributes[key]}</strong></td><td>${profile.base[key]}</td></tr>`).join("")}</tbody>
        </table></details></section>`).join("")}</div>`;
    }
    if(developmentView==="practice"){
      const d=ensureDevelopment(state),injured=life.isInjured(state),blocked=!!state.match||state.training||state.energy<15||injured;
      const {trainer}=state.staff;
      const row=i=>{
        const v=devValue(state,i),cap=devCap(state,i),need=devNeed(v),points=Math.min(need-1,d.points[i]),coached=trainer?.skill===i;
        const pct=v>=cap?100:Math.floor(points/need*100);
        return `<article class="dev-attribute"><div class="dev-attribute-head"><h3>${DEVELOPMENT_NAMES[i]}</h3><b class="dev-value">${v}</b></div>
          <div class="dev-progress" role="progressbar" aria-label="${DEVELOPMENT_NAMES[i]} Fortschritt" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
          <p class="tiny muted">${v>=cap?"Maximum erreicht":points+" von "+need+" FP zum nächsten Grundwert"}${coached?" · +"+trainer.boost+" % mit Personal Trainer":""}</p>
          ${button("Trainieren","train-"+i,"compact",blocked||v>=cap)}</article>`;
      };
      const reason=injured?"Dein Spieler ist verletzt. Medizinische Betreuung findest du unten.":state.training?"Deine Einheit für diesen Spieltag ist abgeschlossen.":state.energy<15?"Deine Energie erholt sich bis zum nächsten Spieltag.":"Eine Einheit kostet 15 % Energie und verbessert deinen Grundwert.";
      return head+`<section class="card"><h2>Individuelles Training</h2><p>${reason}</p>
        <div class="dev-attributes">${[0,1,6,2].map(row).join("")}</div>
        <details class="stat-details"><summary>Standards trainieren</summary><div class="dev-attributes">${[3,4,5].map(row).join("")}</div></details>
        </section>`+hubGroup("Betreuung und Anlagen",[
          button('<img class="more-art" src="./icons/nav-training.webp" width="96" height="96" alt=""><strong>Personal Trainer und Physios</strong>',"open-staff","section-tile"),
          lifeUI.tile("medical"),lifeUI.tile("facilities"),
        ]);
    }
    const measures=[["Gesamtrating",profile.overall],["Grundstärke",profile.ground],["Ø letzte 5",noteText(profile.stats.five)],
      ["Ø letzte 10",noteText(profile.stats.ten)],["Selbstvertrauen",Math.round(profile.confidence)+" %"],["Serie ab 8,0",(p.goodRun||0)+" Spiele"]];
    return head+`<section class="card rating-overview">
      <h2>${ratingModel.labels[profile.form]}</h2><meter class="player-form" min="0" max="9" low="3" high="7" optimum="9" value="${profile.form}" aria-label="Aktueller Formzustand"></meter>
      <div class="overview-values">${measures.map(([n,v])=>stat(n,v)).join("")}</div>
      <details class="stat-details"><summary>Wie wird meine Stärke berechnet?</summary><p>Das Gesamtrating zeigt deine aktuelle Stärke im Spiel. Die Grundstärke zeigt, was du langfristig aufgebaut hast.</p></details>
      </section>`+(p.last?performanceChangeHTML(p.last):"");
  };
  document.addEventListener("change",e=>{
    if(e.target.id==="rating-season"){ratingSeason=e.target.value;render();}
    if(e.target.id==="rating-attribute"){ratingAttribute=e.target.value;render();}
  });
  let animatedMatchRating=null;
  function animateMatchRating(){
    const result=state.match?.performanceResult;
    if(!result||animatedMatchRating===result.id||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el=main.querySelector("[data-rating-count]");
    if(!el)return;
    animatedMatchRating=result.id;
    const start=performance.now(),from=result.from,to=result.to;
    function frame(at){
      if(!el.isConnected)return;
      const t=clamp((at-start)/520,0,1);
      el.textContent=Math.round(from+(to-from)*(1-(1-t)**3));
      if(t<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  render=function(){if(screen!=="game"){cancelAnimationFrame(frame);clearTimeout(tickerTimer);mountedCanvas=null;document.body.classList.toggle("in-scene",false);document.body.classList.add("front-screen");nav.innerHTML="";document.querySelector("#season-name").textContent=screen==="creator"?"Spieler-Ersteller":"Fußballkarriere";main.innerHTML=screen==="creator"?creatorView():menuView();if(notice)main.insertAdjacentHTML("beforeend",`<p class="notice" role="status">${safe(notice)}</p>`);if(screen==="creator"){updateCreator(true);creatorPortrait();}return;}
    document.body.classList.remove("front-screen");
    if(tab==="world"||tab==="manage"||tab==="staff")main.innerHTML="";
    baseRender();
    if(tab==="world")main.innerHTML=worldView();
    if(tab==="manage")main.innerHTML=managementView();
    if(tab==="staff")main.innerHTML=staffView();
    if((tab==="world"||tab==="manage")&&notice)main.insertAdjacentHTML("beforeend",`<p class="notice" role="status">${safe(notice)}</p>`);
    document.querySelector("#season-name").textContent=state.world?dateText(state.world.day):"Karriere";
    if(!state.match){nav.insertAdjacentHTML("beforeend",`<button data-tab="world" ${tab==="world"?'aria-current="page"':""}><span aria-hidden="true">◉</span>Fußballwelt</button><button data-tab="manage" ${tab==="manage"?'aria-current="page"':""}><span aria-hidden="true">▤</span>Verein</button>`);}
    if(state.match&&state.match.phase!=="scene"&&!state.match.done)main.insertAdjacentHTML("beforeend",`<div class="stack">${button("Speichern & Hauptmenü","main-menu","wide")}</div>`);
  };
  actions=function(action){notice="";if(action==="main-menu"){if(screen==="game")persist();screen="menu";activeScene=null;render();window.scrollTo(0,0);return;}
    if(action==="continue-career"){const s=saved||getLocal(KEY);if(validSave(s))openGame(s);return;}
    if(action==="new-career"){screen="creator";render();window.scrollTo(0,0);return;}
    if(action.startsWith("archive-")){
      const id=Number(action.slice(8)),a=archiveEntries.find(x=>x.id===id);
      if(!a||!validSave(a.state)||startingCareer)return;
      startingCareer=true;
      archive().then(ok=>{
        startingCareer=false;
        if(!ok){notice="Der aktuelle Spielstand konnte nicht gesichert werden.";render();return;}
        if(screen==="menu")openGame(a.state);
      });
      return;
    }
    if(screen!=="game")return;
    if(action==="career-home"||action==="open-manage"){tab=action==="open-manage"?"manage":"career";render();window.scrollTo(0,0);return;}
    if(action.startsWith("development-")){
      const view=action.slice("development-".length);
      if(developmentViews.some(([id])=>id===view)){developmentView=view;tab="training";render();document.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});}
      return;
    }
    if(["world-home","world-league-open","world-ranks-open"].includes(action)){
      worldMode=action==="world-home"?"overview":action==="world-league-open"?"league":"ranks";
      worldSection=worldMode==="ranks"?"Weltweit":"Tabelle";
      if(worldMode==="league"){
        const own=E.leagueFor(state.world,state.club);
        if(own){worldCountry=E.specs[own.key].country;worldLeague=own.key;}
      }
      worldClub=worldPerson=null;tab="world";render();window.scrollTo(0,0);return;
    }
    if(action==="world-person-back"){worldPerson=null;tab=worldPersonReturn;render();return;}
    if(action.startsWith("world-person-")){
      const id=decodeURIComponent(action.slice("world-person-".length));
      if(E.people.person(state.world,id)){worldPersonReturn=tab;worldPerson=id;tab="world";render();window.scrollTo(0,0);}return;
    }
    if(action.startsWith("worldtab-")){worldSection=worldScreens[Number(action.slice(9))]||"Tabelle";worldClub=null;worldPerson=null;render();return;}
    if(action.startsWith("worldclub-")){worldClub=Number(action.slice(10));render();return;}
    if(action==="world-back"){worldClub=null;worldPerson=null;render();return;}
    if(action==="play")return begin();
    if(action==="calendar-next"&&!state.match){const f=nextFixture();if(f&&f.day>state.world.day){advanceTime(f.day-1);persist();render();}return;}
    if(action==="next-season"&&!state.match&&!state.freeAgent){const c=E.leagueFor(state.world,state.club);if(c){advanceTime(c.rollover);state.training=false;seasonAchievements();makeOffer(false);persist();render();}return;}
    if(action==="offer-accept")return acceptOffer();
    if(action==="offer-decline"){if(state.offer?.season&&state.seasonBook)state.seasonBook.offers=state.seasonBook.offers.filter(o=>o.id!==state.offer.id);if(state.offer?.type==="renew"&&state.world.day>=state.contractEnd)state.freeAgent=true;state.offer=false;news("Du hast das Angebot abgelehnt.");persist();render();return;}
    if(action==="trial"&&state.freeAgent&&!state.offer){advanceTime(state.world.day+7);makeOffer(true,"free");persist();render();return;}
    if(action.startsWith("talk-")&&!state.match){const kind=action.slice(5);if(kind==="perspective"){notice=state.trust>=65?"Der Trainer ist mit deiner Entwicklung zufrieden.":state.trust>=35?"Der Trainer erwartet bessere Leistungen und mehr Konstanz.":"Der Trainer empfiehlt Spielpraxis in einer anderen Mannschaft.";render();return;}
      if(state.world.day<state.nextTalk)return;state.nextTalk=state.world.day+21;
      if(kind==="time"){const x=state.form>=68?3:-2;state.trust=clamp(state.trust+x,0,100);news(x>0?"Der Trainer wird dir bei guter Form weitere Chancen geben.":"Der Trainer erwartet zunächst bessere Leistungen.");}
      else if(kind==="loan")makeOffer(true,"loan");else if(kind==="transfer")makeOffer(true,"transfer");else if(kind==="late"&&age()>=29)makeOffer(true,"late");else if(kind==="renew"){if(state.trust>=45)state.offer={id:state.club,type:"renew",years:2,salary:Math.round(state.salary*1.12),fee:0,reason:"Der Trainer unterstützt die Vertragsverlängerung."};else news("Der Verein möchte deine Entwicklung zunächst abwarten.");}if(state.offer)life.F.offer(state,state.offer,overall(),age());persist();render();return;
    }
    if(action==="open-staff"&&!state.match){tab="staff";render();window.scrollTo(0,0);return;}
    if(action==="staff-back"){developmentView="practice";tab="training";render();window.scrollTo(0,0);return;}
    const hire=action.startsWith("hire-staff-") ? /^hire-staff-(physio|[0-6])-([0-2])$/.exec(action) : null;
    if(hire){
      const focus=hire[1],slot=focus==="physio"?"physio":"trainer";
      return hireStaff(slot,Number(hire[2]),slot==="trainer"?Number(focus):null);
    }
    if(action.startsWith("train-")){
      const skill=Number(action.slice(6)),booking=state.staff.trainer;
      const boost=booking?.skill===skill?(booking.boost??STAFF_TIERS[booking.tier].trainer.boost):0;
      if(life.isInjured(state)){notice="Pausiere das Feldtraining und nutze die Reha oder Spielanalyse.";render();return;}
      const gain=individualDevelopment(state,skill,boost+life.trainingBoost(state,skill));
      if(!gain)return;
      ratingModel.train(state,boost);
      if(boost)useStaffSession("trainer");
      const injury=life.training(state,"train-"+state.world.day+"-"+skill);
      notice=gain.changes.length?DEVELOPMENT_NAMES[skill]+" +1.":"Training abgeschlossen.";
      notice+=" "+gain.awarded[skill]+" FP"+(boost?" mit Personal Trainer.":".");
      const refund=refundCappedTrainer();
      if(refund)notice+=" "+fmtMoney(refund)+" für ungenutzte Einheiten zurückerstattet.";
      if(injury)notice+=" Verletzung im Training: "+injury.name+".";
      if(injury)life.queueEvent(state,"injury-crisis",null,injury.name);
      syncLifeSocial();
      persist();render();
      return;
    }
    return baseActions(action);
  };
  document.addEventListener("submit",e=>{if(e.target.id!=="create-career")return;e.preventDefault();startNew(e.target);});
  document.addEventListener("change",e=>{const id=e.target.id;if(id==="create-country"){updateCreator(true);}else if(id==="create-league"){updateCreator();}else if(id==="create-club"){creatorPreview();}else if(id==="world-country"){worldCountry=e.target.value;worldLeague="";worldClub=null;render();}else if(id==="world-league"){worldLeague=e.target.value;worldClub=null;render();}});
  document.addEventListener("change",e=>{
    if(screen!=="game"||tab!=="staff"||e.target.id!=="staff-focus")return;
    const focus=e.target.value;
    if(!/^(physio|[0-6])$/.test(focus))return;
    staffFocus=focus;
    notice="";
    render();
    document.querySelector("#staff-focus")?.focus({preventScroll:true});
  });
  document.addEventListener("input",e=>{if(e.target.id==="create-search")updateCreator();if(e.target.id==="world-search"){const q=e.target.value.toLowerCase();document.querySelectorAll(".world-team").forEach(el=>{el.hidden=!el.dataset.name.includes(q);});}});
  let upcomingFixture=()=>null;
  const C=window.StartelfCompetitionEngine?.(E);
  const life=StartelfCareerLife(E,C);
  const staffTerms=StartelfStaffTerms(life.F,STAFF_TIERS,STAFF_SESSIONS);
  if(C){
  nationalities.splice(0,nationalities.length,...Object.values(C.nations).map(x=>x.name).sort((a,b)=>a.localeCompare(b,"de")));
  const leagueMigrate=migrate,leagueBegin=begin,leagueFinish=finishLeague,leagueAdvance=advanceTime,leagueActions=actions,leagueRender=render;
  let compFilter="Alle",compDetail="",nationFilter="Alle",nationDetail="";
  function ensureComp(){
    if(!state.comp||state.comp.version!==1)state.comp=C.create(state.world);
    state.nationalChoice=state.nationalChoice||state.meta?.nationality||"Österreich";
    state.nationalTrust=state.nationalTrust??45;state.nationalAssists=state.nationalAssists||0;
    state.youthCaps=state.youthCaps||0;state.youthInternationalGoals=state.youthInternationalGoals||0;
    state.compParticipation=state.compParticipation||{};
  }
  migrate=function(data){leagueMigrate(data);ensureComp();};
  function nationId(){return C.nationKey(state.nationalChoice);}
  function ageAt(d){const a=new Date(d*86400000),b=new Date((state.meta?.birth||E.date(2010,7,1))*86400000);return a.getUTCFullYear()-b.getUTCFullYear()-(a.getUTCMonth()<b.getUTCMonth()||a.getUTCMonth()===b.getUTCMonth()&&a.getUTCDate()<b.getUTCDate()?1:0);}
  function nationalQualified(f){
    const id=nationId();if(!id||![f.home,f.away].includes(id)||state.life.retired||life.isInjured(state,f.day))return false;
    const t=C.team(state.world,state.comp,id),a=ageAt(f.day);
    if(f.age)return a<=f.age&&a>=15&&overall()>=Math.max(28,Math.round(t.rating*.51)-5)&&state.form>=48&&(state.matches+state.youthMatches>=2);
    return a>=16&&overall()>=Math.max(32,t.rating-14)&&state.form>=54&&state.matches>=3;
  }
  function relevant(f){return f.type==="club"? !state.freeAgent&&[f.home,f.away].includes("c:"+state.club):nationalQualified(f);}
  function nextComp(limit){ensureComp();return C.peek(state.world,state.comp,limit,relevant);}
  function compTeam(id){return C.team(state.world,state.comp,id)||{id,name:"Noch offen",rating:0,primary:"#70828a",secondary:"#ffffff"};}
  function resultName(id){return id?compTeam(id).name:"—";}
  function nextCompHorizon(){const f=nextFixture();return f?Math.max(state.world.day,f.day):Math.min(state.world.day+35,E.leagueFor(state.world,state.club)?.rollover??Infinity);}
  upcomingFixture=()=>nextComp(nextCompHorizon());
  function applyCompAwards(){syncSeasonTitles();}
  function openTournament(f){
    const own=f.type==="club"?"c:"+state.club:nationId();if(!own||![f.home,f.away].includes(own))return;
    if(f.day<state.world.day){notice="Der Termin liegt bereits im laufenden Kalender. Bitte öffne den nächsten Spieltag.";render();return;}
    const lf=nextFixture();if(lf&&lf.day===f.day)E.deferLeague(state.world,lf,f.day+3);
    for(const t of Object.values(state.comp.active)){if(t.id===f.competitionId||t.finished||t.nextDay!==f.day)continue;const side=t.type==="club"?"c:"+state.club:nationId();if(t.pairs?.some(p=>p.includes(side))&&(t.type==="club"||nationalQualified({type:"nation",home:side,away:side,age:t.age,day:t.nextDay})))C.postponeRound(t,f.day+3);}
    const oldDay=state.world.day;if(f.day>state.world.day)E.advance(state.world,f.day-1);state.world.day=f.day;ageUpdates(oldDay);
    if(f.type==="club"&&(state.freeAgent||own!=="c:"+state.club)){persist();render();return;}
    const other=f.home===own?f.away:f.home,home=compTeam(own),away=compTeam(other),r=E.rng(E.hash(state.name+":"+f.id));
    let role=f.type==="club"?selectedRole(f):{role:state.nationalTrust>=62||f.age?"starter":"bench",minutes:state.nationalTrust>=62||f.age?90:Math.floor(20+r()*32),start:0,end:90};
    if(f.type==="nation"&&life.isInjured(state,f.day))role={role:"none",minutes:0,start:0,end:0};
    if(f.type==="nation"&&role.role==="bench")role.start=90-role.minutes;
    if(role.role==="youth")role={role:"none",minutes:0,start:0,end:0};
    const scenes=[],sceneMinutes=[];
    state.match={mode:"league",kind:f.type==="nation"?"national":"cup",tournament:true,finalStage:!!f.isFinal,competition:f.name,fixture:f,ownSide:own,teams:{home,away},seed:E.hash(state.name+":"+f.id),club:state.club,rival:other.startsWith("c:")?+other.slice(2):state.club,week:f.round,scenes,sceneMinutes,starter:role.role==="starter",role:role.role,subIn:role.role==="bench"&&role.minutes?role.start:null,subOut:role.role==="starter"&&role.end<90?role.end:null,minutes:role.minutes,index:0,minute:0,home:0,away:0,goals:0,assists:0,successes:0,chances:0,passes:0,rating:6,phase:"ticker",done:false,events:[],resolved:0};
    lifeTip(state.match);
    if(f.isFinal)event(0,"Heute geht es um den Titel!","neutral","chance","FINALE");
    if(f.type==="nation"){event(0,"Du wurdest für "+home.name+(f.age?" · U"+f.age:"")+" nominiert.","home","chance","NATIONALMANNSCHAFT");}
    event(0,roleLabel(role)+" · "+f.name,"home","normal","Aufstellung");event(0,"Der Schiedsrichter gibt die Partie frei.","neutral","normal","Anpfiff");tab="career";activeScene=null;persist();render();
  }
  begin=function(){if(state.match)return;ensureComp();const f=nextFixture(),limit=f?f.day:Math.min(state.world.day+35,E.leagueFor(state.world,state.club)?.rollover??Infinity);
    if(limit>=state.comp.day){const p=C.advance(state.world,state.comp,limit,relevant);if(p){openTournament(p);return;}}
    if(f)return leagueBegin();
    if(!state.freeAgent){const l=E.leagueFor(state.world,state.club);if(l&&l.rollover>=state.world.day){advanceTime(l.rollover);persist();render();}} 
  };
  advanceTime=function(target){
    ensureComp();const f=nextFixture();const cap=f&&f.day<=target?Math.max(state.world.day,f.day-1):target;
    const p=C.advance(state.world,state.comp,cap,relevant);
    const allowed=p?Math.max(state.world.day,p.day-1):cap;
    if(allowed>=state.world.day)leagueAdvance(allowed);
    if(p)notice="Ein wichtiges Turnierspiel steht an: "+p.name+".";
    applyCompAwards();persist();
  };
  finishLeague=function(m){
    ensureComp();
    if(!m.tournament){leagueFinish(m);applyCompAwards();return;}
    const f=m.fixture,minutes=m.minutes??0,old=state.world.day,score=f.home===m.ownSide?[m.home,m.away]:[m.away,m.home];
    E.advance(state.world,f.day);
    const supplied={id:f.id,score,player:attribution(m),plan:m.plan,ledger:m.ledger};C.advance(state.world,state.comp,f.day,null,supplied);
    const t=state.comp.active[f.competitionId],entry=t?.matches.find(x=>x.day===f.day&&x.home===f.home&&x.away===f.away&&x.round===f.round);
    if(entry?.pen){const p=f.home===m.ownSide?entry.pen:[entry.pen[1],entry.pen[0]];event(90,"Entscheidung im Elfmeterschießen: "+p[0]+":"+p[1]+".",entry.winner===m.ownSide?"home":"away","goal",entry.winner===m.ownSide?"Weiter!":"Ausgeschieden");m.penaltyResult=p;}
    if(f.type==="club"){recordPersonal(m,minutes,false);state.training=false;state.points=E.leagueFor(state.world,state.club)?.table[state.club]?.pts||0;}
    else if(minutes>0){if(f.age){state.youthCaps++;state.youthInternationalGoals+=m.goals;}
      else {state.caps++;state.internationalGoals+=m.goals;state.nationalAssists+=m.assists;if(state.caps===1){award("Erstes A-Länderspiel","first-cap");news("Dein Debüt in der A-Nationalmannschaft!");}if(m.goals>0)award("Erstes Länderspieltor","first-intl-goal");}
      state.nationalTrust=clamp(Math.round(state.nationalTrust+(m.rating-6.2)*4+m.goals+m.assists),0,100);
      state.energy=clamp(state.energy-Math.round(minutes*.28)-m.scenes.length*2,0,100);
    }
    if(minutes>0&&f.type==="nation")state.training=false;
    if(minutes>0){const p=state.compParticipation[f.competitionId]??={side:m.ownSide,minutes:0,matches:0,goals:0,assists:0};p.minutes+=minutes;p.matches++;p.goals+=m.goals;p.assists+=m.assists;}
    state.last={home:m.home,away:m.away,goals:m.goals,assists:m.assists,rating:minutes?m.rating.toFixed(1):"—",minutes,youth:!!f.age,interview:false,competition:f.name};ageUpdates(old);applyCompAwards();
  };
  function matchRows(t){return t.matches.slice().reverse().slice(0,72).map(m=>`<div class="history-line"><span>${dateText(m.day)} · ${logoName(compTeam(m.home))}</span><b>${m.g}:${m.h}${m.pen?" ("+m.pen.join(":")+" i.E.)":""}</b>${logoName(compTeam(m.away))}</div>`).join("")||"<p class='muted'>Noch keine Ergebnisse.</p>";}
  function tableFor(t,ids){return `<div class="table-scroll"><table class="league-table"><thead><tr><th>#</th><th>Mannschaft</th><th>Sp</th><th>TD</th><th>PKT</th></tr></thead><tbody>${C.rank(Object.fromEntries(ids.filter(id=>t.table[id]).map(id=>[id,t.table[id]]))).map((x,i)=>`<tr><td>${i+1}</td><td>${logoName(compTeam(x.id))}</td><td>${x.mp}</td><td>${x.gf-x.ga}</td><td><b>${x.pts}</b></td></tr>`).join("")}</tbody></table></div>`;}
  function compView(){
    const specs=C.specs.filter(s=>compFilter==="Alle"||compFilter==="Vereine"&&s.type==="club"||compFilter==="Nationen"&&s.type==="nation"||compFilter===s.conf);
    if(compDetail)return competitionEditionView(compDetail);
    return pageBack("Zur Fußballwelt","world-home")+heading("Wettbewerbe")+`<section class="card"><label>Wettbewerbsauswahl<select id="comp-filter">${options(["Alle","Vereine","Nationen","UEFA","CONMEBOL","AFC","CAF","CONCACAF","OFC",...countries],compFilter)}</select></label><p class="tiny muted">${C.specs.length} Wettbewerbsmodelle · reale Namen, vereinfachte Teilnehmerfelder und Regeln.</p></section><section class="card">${specs.map(s=>{const t=Object.values(state.comp.active).filter(x=>x.key===s.key).sort((a,b)=>b.year-a.year)[0];return `<div class="history-line"><div class="trophy-label">${trophyImage(s.key, "", false)}<div><b>${safe(s.name)}</b><p class="tiny muted">${t?t.finished?"Sieger: "+safe(resultName(t.winner)):t.year+" · Laufend":"Noch nicht gestartet"}</p></div></div>${button("Ansehen","comp-"+encodeURIComponent(s.key),"compact")}</div>`;}).join("")}</section>${trophyCredits()}`;
  }
  function flag(iso){if(!iso)return "";return String.fromCodePoint(...[...iso].map(x=>127397+x.charCodeAt(0)));}
  function nationView(){
    const id=nationId(),own=id?compTeam(id):null;
    const chosen=nationDetail?compTeam(nationDetail):null;
    if(chosen)return heading(safe(chosen.name),"Nationalmannschaft · "+safe(chosen.conf))+`<section class="card"><div class="club-preview" style="--team:${chosen.primary}">${emblem(chosen)}<div><h2>${chosen.rating}/100</h2><p>Simulierter Leistungswert</p></div></div><p class="muted">Die Ausgangsstärke ist geschätzt; sie entwickelt sich durch Länderspielresultate.</p><h3>Turnierhistorie</h3>${state.comp.history.filter(x=>x.type==="nation"&&x.winner===chosen.id).map(x=>`<div class="history-line"><span>${x.year}</span><b class="trophy-label">${trophyImage(x.key)} ${safe(x.name)}</b></div>`).join("")||"<p>Noch keine Turniersiege.</p>"}${button("Zurück","nation-back","wide")}</section>`;
    const rows=Object.values(C.nations).filter(n=>nationFilter==="Alle"||n.conf===nationFilter).sort((a,b)=>compTeam(b.id).rating-compTeam(a.id).rating||a.name.localeCompare(b.name));
    return pageBack("Zur Fußballwelt","world-home")+heading("Nationalmannschaften")+`<section class="card"><h2>Deine Nationalmannschaft</h2><p>${own?logoName(own):"Keine Zuordnung"} · ${state.caps} A-Länderspiele · ${state.internationalGoals} Tore</p><p class="muted">Nachwuchs: ${state.youthCaps} Spiele · ${state.youthInternationalGoals} Tore. Nominierungen richten sich nach Alter, Stärke, Form und Einsatzpraxis.</p>${state.meta.second&&state.meta.second!==state.nationalChoice&&state.caps===0?button("Verband wählen: "+safe(state.meta.second),"switch-nationality","wide"):""}</section><section class="card"><h2>Weltrangliste</h2><label>Verband<select id="nation-filter">${options(["Alle","UEFA","CAF","AFC","CONCACAF","CONMEBOL","OFC"],nationFilter)}</select></label><input id="nation-search" placeholder="Nation suchen" autocomplete="off" style="margin:10px 0"><div id="nation-list">${rows.map((n,i)=>`<div class="history-line nation-row" data-name="${safe(n.name.toLowerCase())}"><div><button class="club-link" data-action="nation-${n.code}"><span class="nation-rank">${i+1}.</span> ${logoName(compTeam(n.id))}</button><p class="tiny muted">${safe(n.conf)}</p></div><b>${compTeam(n.id).rating.toFixed(1)}</b></div>`).join("")}</div></section>`;
  }
  render=function(){if(screen==="game"&&(tab==="cups"||tab==="nations")){main.innerHTML="";leagueRender();main.innerHTML=tab==="cups"?compView():nationView();if(notice)main.insertAdjacentHTML("beforeend",`<p class="notice">${safe(notice)}</p>`);return;}leagueRender();};
  actions=function(action){
    if(screen==="game"){
      if(action==="open-competitions"){tab="cups";compDetail="";render();return;}
      if(action==="open-nations"){tab="nations";nationDetail="";render();return;}
      if(action==="comp-back"){compDetail="";render();return;}
      if(action.startsWith("comp-")&&C.map[decodeURIComponent(action.slice(5))]){compDetail=decodeURIComponent(action.slice(5));tab="cups";render();return;}
      if(action==="nation-back"){nationDetail="";render();return;}
      if(action.startsWith("nation-")&&C.nations["n:"+action.slice(7)]){nationDetail="n:"+action.slice(7);tab="nations";render();return;}
      if(action==="switch-nationality"&&state.caps===0){const alt=state.nationalChoice===state.meta.nationality?state.meta.second:state.meta.nationality;if(alt&&C.nationKey(alt)){state.nationalChoice=alt;state.nationalTrust=45;persist();render();}return;}
      if(action==="play-comp")return begin();
    }
    return leagueActions(action);
  };
  document.addEventListener("change",e=>{if(e.target.id==="comp-filter"){compFilter=e.target.value;render();}if(e.target.id==="nation-filter"){nationFilter=e.target.value;render();}});
  document.addEventListener("input",e=>{if(e.target.id==="nation-search"){const q=e.target.value.toLowerCase();document.querySelectorAll(".nation-row").forEach(el=>{el.hidden=!el.dataset.name.includes(q);});}});

  }

  const previousRender=render,previousActions=actions,previousMigrate=migrate,previousFinish=finishLeague,previousNews=news;
  const MAX_POSTS=120, types=["Alle","Fans","Nachrichten","Verein","Karriere"];
  let feedFilter="Alle",feedLimit=18;
  function post(kind,key,author,title,message,when=state.world.day,club=state.club,weight=1){
    const social=state.social;if(!social)return;
    const id=String(E.hash(key+"|"+kind+"|"+when+"|"+club));if(social.posts.some(p=>p.id===id))return;
    const r=E.rng(E.hash(id)),reach=clamp(Math.round((clubOf(club).rating||40)/25),1,4);
    social.posts.unshift({id,kind,author:String(author),title:String(title||""),message:String(message),day:when,club,likes:Math.max(1,Math.round((8+r()*54)*reach*weight)),comments:Math.max(0,Math.round((1+r()*10)*reach*weight)),shares:Math.max(0,Math.round(r()*10*reach*weight)),liked:false});
    social.posts=social.posts.slice(0,MAX_POSTS);
  }
  function officialName(id){return clubOf(id).name+" · Offiziell";}
  function firstFan(id,i){const handles=["Kurve","Tribuenenblick","Matchday","Flutlicht","Auswaertsblock","Fussballherz","Stadionstimme","TaktikFan","Supporter","Block11"];return "@"+handles[i%handles.length]+"_"+initials(clubOf(id)).replace(/[^a-z0-9]/gi,"")+(10+(E.hash(id+":"+i)%89));}
  function ensureSocial(){
    if(!state.world)return;
    if(state.social?.version===1&&Array.isArray(state.social.posts))return;
    state.social={version:1,posts:[],matches:0};
    const t=currentClub(),history=(state.news||[]).slice(0,12).reverse();
    if(state.matches||state.youthMatches){post("official","intro",officialName(t.id),"Karriere im Überblick",state.name+" steht bei "+t.name+" unter Vertrag. Die weitere Entwicklung verfolgen wir hier.",state.world.day,t.id);}
    else{post("fan","intro-fan",firstFan(t.id,0),"","Bin gespannt, wie sich "+state.name+" bei uns entwickelt. Jeder fängt mal klein an!",state.world.day,t.id,.7);post("official","intro",officialName(t.id),"Ein neues Talent",state.name+" gehört jetzt zu unserem Verein. Willkommen bei "+t.name+"!",state.world.day,t.id,1);}
    for(const n of history){post("official","legacy:"+n.text,officialName(t.id),"Vereinsnachricht",n.text,n.day,t.id,.6);}
  }
  migrate=function(data){previousMigrate(data);ensureSocial();};
  news=function(message){previousNews(message);ensureSocial();if(!state.social)return;
    const t=currentClub(),kind=/wechsel|leihe|vertrag|angebot|vereinslos/i.test(message)?"Transfer & Vertrag":/trainer|einsatz/i.test(message)?"Aus der Vereinszentrale":/auszeichnung|meister|debüt/i.test(message)?"Karriere-News":"Vereinsnachricht";
    post("official","clubnews:"+message,officialName(t.id),kind,message,state.world.day,t.id,.9);
  };
  const lifeSources={club:"Verein",coach:"Trainer",agent:"Spielerberater",sponsor:"Sponsor",rival:"Rivale",teammate:"Mitspieler",nation:"Nationalmannschaft"};
  function syncLifeSocial(){
    if(!state.world||!state.life)return;
    ensureSocial();
    const l=state.life,last=l.feedDay??-1;
    const sent=l.feedIds??=[];
    const items=[...l.news,...(state.world.people?.news||[]).filter(n=>n.day>=last&&(n.kind==="performance"||n.club===state.club||E.teams[n.club]?.leagueKey===E.teams[state.club]?.leagueKey)).map(n=>({...n,body:n.message,kind:n.kind==="coach"?"coach":"news"}))].sort((a,b)=>a.day-b.day);
    for(const n of items){
      if(sent.includes(n.id))continue;
      sent.push(n.id);
      post(n.kind==="club"?"official":n.kind,n.id,n.author||(n.kind==="club"?officialName(n.club??state.club):n.kind==="fan"?"Fanblock":lifeSources[n.kind]||"STARTELF Sport"),n.title,n.body,n.day,n.club??state.club);
    }
    l.feedIds=sent.slice(-245);
    l.feedDay=state.world.day;
  }
  function lifeTip(m){
    m.performanceBefore??=currentPerformance();
    const special=life.startMatch(state,m);
    ensureMatchEnvironment(m);
    StartelfMatchAudio.play("whistle");
    if(special.title){
      const comment={
        "Finale":"Die Kurven hissen ihre Fahnen. Nur ein Team nimmt die Trophäe mit.",
        "Halbfinale":"Der letzte Schritt vor dem Finale. Schon ein Fehler kann heute entscheidend sein.",
        "Derby":"In beiden Kurven stehen die Fans. Dieses Duell hat eine eigene Geschichte.",
        "Abschiedsspiel":"Dein Name geht durch das Stadion. Die Fans haben Banner für deinen letzten Auftritt vorbereitet.",
        "Nationalmannschaftsdebüt":"Die Hymnen erklingen. Für dich beginnt ein neues Kapitel im Nationalteam.",
        "Meisterschaftsentscheidung":"Die anderen Ergebnisse laufen auf der Anzeigetafel mit. Jeder Punkt zählt.",
        "Aufstiegsspiel":"Die Fans sind früh im Stadion. Ein Aufstieg wäre heute zum Greifen nah.",
        "Abstiegskampf":"Der Druck ist auf beiden Seiten spürbar. Jeder Fehler kann die Tabelle verändern.",
      }[special.title]||"Die Fans sorgen schon vor dem Anpfiff für eine besondere Atmosphäre.";
      event(0,comment,"neutral","chance",special.title,"Spieltag · Druck "+special.pressure+"/10");
    }
    m.physical=m.performanceBefore.attributes;
    m.formation=m.kind==="national"?"4-3-3":E.people.coach(state.world,m.club)?.formation;
    setupFootballMatch(m);
    if(m.tournament&&m.fixture.type==="nation")life.emit(state,"nation","Nationalteam-Aufgebot",state.name+" steht im Aufgebot für "+m.competition+".",state.world.day,"national-lineup-"+m.fixture.id,m.teams.home.name+" · Verband");
    if(special.captain)event(0,"Du führst die Mannschaft als Kapitän auf den Platz.","home","normal","Kapitänsbinde");
  }
  function socialWorldNews(){
    if(!state.social||!state.world)return;const c=E.leagueFor(state.world,state.club);if(!c)return;
    const result=c.results?.find(x=>x.home!==state.club&&x.away!==state.club);
    if(result){const a=clubOf(result.home),b=clubOf(result.away),winner=result.g===result.h?null:result.g>result.h?a:b;
      post("news",`league:${c.key}:${c.year}:${result.day}:${result.home}:${result.away}`,"STARTELF Sport",winner?winner.name+" gewinnt": "Punkteteilung in der "+E.specs[c.key].name,`${a.name} – ${b.name} ${result.g}:${result.h}. ${E.specs[c.key].name} · aktueller Ligaspieltag.`,result.day,state.club,.8);}
    if(c.round>0){const leader=E.rank(c)[0];if(leader?.mp&&c.round%4===0)post("news",`leader:${c.key}:${c.year}:${c.round}`,"STARTELF Sport","Blick auf die Tabelle",`${clubOf(leader.id).name} steht mit ${leader.pts} Punkten an der Tabellenspitze.`,state.world.day,state.club,.8);}
  }
  finishLeague=function(m){
    ensureSocial();const beforeClub=m.club,own=teamFor(m,"home"),opp=teamFor(m,"away"),when=state.world?.day,minutes=m.minutes??90;
    previousFinish(m);
    ensureSocial();const id=m.fixture?.id||[m.seed,m.fixture?.key,m.fixture?.year,m.fixture?.round,m.week].join(":"),whenDay=when??state.world.day;
    const name=state.name,last=state.meta?.last||name.split(" ").slice(-1)[0]||name,score=`${m.home}:${m.away}`;
    const national=m.kind==="national",youth=m.kind==="youth"||national&&m.fixture?.age>0,comp=m.competition||own.league||"Spiel",result=m.home>m.away?"Sieg":m.home===m.away?"Unentschieden":"Niederlage";
    const teamLabel=national?own.name:clubOf(beforeClub).name;
    const mediaTitle=minutes>0&&m.goals>=2?`${last} trifft ${m.goals===2?"doppelt":m.goals+"-mal"}`:minutes>0&&m.goals+m.assists>0?`${last} setzt ein Ausrufezeichen`:result==="Sieg"?`${teamLabel} jubelt`:result==="Niederlage"?`Rückschlag für ${teamLabel}`:`${teamLabel} teilt die Punkte`;
    const detail=minutes>0?`${name} spielt ${minutes} Minuten, erzielt ${m.goals||0} Tore und bereitet ${m.assists||0} vor. Spielnote ${Number(m.rating||6).toFixed(1)}.`:`${name} kam heute nicht zum Einsatz.`;
    const weight=1+(m.goals||0)*.35+(m.assists||0)*.16;
    post("official",id+":result",national?own.name+" · Verband":officialName(beforeClub),"Endstand · "+comp,`${own.name} – ${opp.name} ${score}. ${result}${youth?" im Nachwuchs":""}. ${detail}`,whenDay,beforeClub,weight);
    post("news",id+":story","STARTELF Sport",mediaTitle,`${comp}: ${own.name} ${score} ${opp.name}. ${detail}${m.penaltyResult?" Entscheidung im Elfmeterschießen: "+m.penaltyResult.join(":")+".":""}`,whenDay,beforeClub,weight);
    const good=minutes>0&&(m.goals+m.assists>0||m.rating>=7.4),bad=minutes>0&&m.rating<5.9;
    const positive=m.goals>0?[`${last} hat heute geliefert! ${m.goals===1?"Dieses Tor":"Diese Tore"} können richtig wichtig werden.`,`${last} vor dem Tor – so will ich das sehen!`]:m.assists>0?[`Was für eine Vorlage von ${last}! Genau solche Pässe brauchen wir.`,`Mehr davon, ${last}! Die Übersicht war klasse.`]:[`Starker Auftritt von ${last}. Man sieht die Entwicklung!`,`Heute hat ${last} richtig gut mitgespielt.`];
    const neutral=[`Nicht jede Partie kann perfekt laufen. Weiterarbeiten, ${last}!`,`Ich bin gespannt, welche Rolle ${last} in den nächsten Spielen bekommt.`];
    const critical=[`${last} hatte heute Probleme. Hoffentlich läuft es beim nächsten Mal besser.`,`Da war heute mehr drin. ${last} muss seine Chancen besser nutzen.`];
    const absent=youth?[`Spielpraxis im Nachwuchs ist wichtig. Die Zeit von ${last} wird kommen.`]:[`Schade, dass ${last} heute nicht zum Einsatz gekommen ist.`,`Ich hoffe, der Trainer gibt ${last} bald eine Chance.`];
    let pool=minutes===0?absent:good?positive:bad?critical:neutral;
    const rr=E.rng(E.hash(id+":fans")),count=good?3:2;
    for(let i=0;i<count;i++){const text=pool[i%pool.length];post("fan",id+":fan:"+i,firstFan(beforeClub,Math.floor(rr()*90)+i),"",i===2?neutral[0]:text,whenDay,beforeClub,good?weight:.65);}
    if(m.ownOffsides>0)post("fan",id+":offside",firstFan(beforeClub,6),"",`Schade um den Angriff. ${m.ownOffsides===1?"Einmal":"Mehrmals"} Abseits – beim nächsten Zuspiel besser auf die Linie achten.`,whenDay,beforeClub,.55);
    state.social.matches=(state.social.matches||0)+1;socialWorldNews();
    state.totalOffsides=(state.totalOffsides||0)+(m.ownOffsides||0);
  };
  function colourVars(t){
    if(!t)return null;const p=/^#[0-9a-f]{6}$/i.test(t.primary)?t.primary:"#587e47",q=/^#[0-9a-f]{6}$/i.test(t.secondary)?t.secondary:"#e9f2e4";
    const rgb=hexRGB(p),other=hexRGB(q),luma=v=>v[0]*.2126+v[1]*.7152+v[2]*.0722;
    const buttonColor=luma(rgb)<42&&luma(other)>70?q:p;
    const c=hexRGB(buttonColor),blend=c.map(v=>Math.round(v+(255-v)*.34));
    const accent=luma(c)>140?buttonColor:"#"+blend.map(v=>v.toString(16).padStart(2,"0")).join("");
    return {p,q,ink:contrast(p),buttonColor,buttonInk:contrast(buttonColor),accent};
  }
  function setTheme(t){
    const vars=colourVars(t),root=document.documentElement.style;
    document.body.classList.toggle("club-theme",!!vars);
    if(vars){for(const [k,v] of Object.entries({"--club-primary":vars.p,"--club-secondary":vars.q,"--club-ink":vars.ink,"--club-button":vars.buttonColor,"--club-button-ink":vars.buttonInk,"--club-accent":vars.accent,"--green":vars.accent}))root.setProperty(k,v);}
    else root.setProperty("--green","#dcfc76");
  }
  function crest(t,cls=""){return logoBadge(t,"hub-crest "+cls,!cls);}
  function header(){const top=document.querySelector(".top");if(!top)return;
    if(screen==="game"){const t=currentClub();top.innerHTML=`<div class="club-heading">${crest(t)}<div><div class="brand">${safe(state.freeAgent?"Vereinslos":t.name)}</div><small>STARTELF · Karrieremodus</small></div></div><div class="hub-profile"><strong>${safe(state.name)}</strong><small id="season-name">${dateText(state.world.day)}</small></div>`;}
    else top.innerHTML=`<div class="brand">STARTELF<span aria-hidden="true">.</span></div><small id="season-name">${screen==="creator"?"Spieler-Ersteller":"Fußballkarriere"}</small>`;
  }
  function postHTML(p,compact=false){const t=clubOf(p.club),kind=p.kind==="fan"?"Fan":p.kind==="news"?"Sportnachrichten":lifeSources[p.kind]||"Verein",short=p.kind==="fan"?p.author.replace(/^@/,"").slice(0,2).toUpperCase():p.kind==="news"?"SE":initials(t);
    return `<article class="social-post ${p.kind}${compact?" compact-post":""}"><div class="social-avatar" style="--avatar:${p.kind==="news"?"#536a79":t.primary};--avatar-ink:${p.kind==="news"?"#ffffff":contrast(t.primary)}">${p.kind==="official"?logoBadge(t,"social-crest"):safe(short)}</div><div class="social-body"><div class="social-meta"><b>${safe(p.author)}${p.kind==="official"?'<span class="official-mark" title="Simulierter Vereinskanal"> ✓</span>':""}</b><time>${dateText(p.day)}</time></div><span class="social-kind">${kind}</span>${p.title?`<h3>${safe(p.title)}</h3>`:""}<p>${safe(p.message)}</p><div class="social-engagement"><button class="social-like${p.liked?" liked":""}" data-action="social-like-${p.id}" aria-pressed="${p.liked?"true":"false"}" aria-label="${p.liked?"Gefällt mir zurücknehmen":"Gefällt mir"}"><span aria-hidden="true">${p.liked?"♥":"♡"}</span> ${p.likes+(p.liked?1:0)}</button><span title="Simulierte Kommentare">◯ ${p.comments}</span><span title="Simulierte geteilte Beiträge">↗ ${p.shares}</span></div></div></article>`;
  }
  const filtered=()=>state.social.posts.filter(p=>feedFilter==="Alle"||feedFilter==="Fans"&&p.kind==="fan"||feedFilter==="Nachrichten"&&p.kind==="news"||feedFilter==="Verein"&&p.kind==="official"||feedFilter==="Karriere"&&Object.hasOwn(lifeSources,p.kind));
  function feedView(){ensureSocial();const list=filtered();return heading("Social Feed","Fans, Vereine und Sportnachrichten")+`<section class="card feed-card"><div class="feed-tabs" role="group" aria-label="Feed filtern">${types.map((x,i)=>button(x,"social-filter-"+i,feedFilter===x?"selected":"")).join("")}</div><div class="social-list">${list.slice(0,feedLimit).map(p=>postHTML(p)).join("")||'<p class="muted social-empty">Noch keine Beiträge in diesem Bereich. Neue Meldungen entstehen mit deiner Karriere.</p>'}</div>${list.length>feedLimit?button("Weitere Beiträge","social-more","wide"):""}<p class="tiny muted social-disclaimer">Alle Beiträge, Konten und Reaktionen werden im Spiel simuliert. Keine Verbindung zu echten sozialen Netzwerken.</p></section>`;}
  function sectionTile(icon,label,action){
    return `<button type="button" class="section-tile" data-action="${action}">
      <img class="more-art" src="./icons/more-${icon}.webp" width="216" height="216" alt="" draggable="false" decoding="async">
      <strong>${label}</strong>
    </button>`;
  }
  function settingsLink(){
    return `<button type="button" class="section-tile" data-action="match-settings"><span class="settings-icon" aria-hidden="true">⚙</span><strong>Spieleinstellungen</strong></button>`;
  }
  let frontSettings=false;
  function presentationSettings(inCareer){
    const settings=StartelfMatchEnvironment.read();
    const groups=[["play","Ballkontakte und Pfiffe"],["crowd","Zuschauer und Fangesänge"],["weather","Regen, Wind und Donner"]];
    return heading("Spieleinstellungen")+`<form class="stack match-settings" id="match-settings-form">
      <section class="card"><h2>Grafik</h2><label>Grafikqualität
        <select name="quality">${[["auto","Automatisch"],["low","Niedrig"],["medium","Mittel"],["high","Hoch"],["ultra","Ultra HD"]].map(([value,label])=>`<option value="${value}" ${settings.quality===value?"selected":""}>${label}</option>`).join("")}</select>
      </label></section>
      <section class="card"><h2>Lautstärke</h2><div class="form-grid">${groups.map(([key,label])=>`<label>${label} <output for="sound-${key}">${settings[key]} %</output><input id="sound-${key}" name="${key}" type="range" min="0" max="100" step="1" value="${settings[key]}"></label>`).join("")}</div></section>
      <div class="row"><button type="submit" class="primary">Speichern</button>${button(inCareer?"Zurück zu Mehr":"Zurück zum Hauptmenü","match-settings-close","compact")}</div>
      <p class="notice" role="status" id="match-settings-status"></p></form>`;
  }
  function moreView(){
    return heading("Mehr")
      +hubGroup("Karriere",[sectionTile("stats","Meine Statistiken","open-stats"),sectionTile("archive","Saisonarchiv","open-seasonbook"),lifeUI.tile("hall")])
      +hubGroup("Privatleben und Geld",[lifeUI.tile("finance"),lifeUI.tile("private")])
      +hubGroup("Spiel",[settingsLink(),sectionTile("home","Hauptmenü","main-menu")]);
  }
  function updateNav(){
    const primary=[["career","Karriere"],["training","Entwicklung"],["inbox","Posteingang"],["feed","Social Feed"],["world","Fußballwelt"],["more","Mehr"]];
    const section=tab==="life"?lifeUI.pages[lifePage]?.parent||"more":tab;
    const active={manage:"career",cups:"world",nations:"world",stats:"more",seasonbook:"more",settings:"more",staff:"training"}[section]||section;
    const pending=StartelfInbox.count(state);
    nav.innerHTML=primary.map(([key,label])=>`<button data-tab="${key}" ${active===key?'aria-current="page"':''} ${key==="inbox"&&pending?`aria-label="Posteingang · ${pending} neue oder offene Nachrichten"`:""}><img class="nav-art" src="./icons/nav-${key}.webp" width="96" height="96" alt="" aria-hidden="true" draggable="false" decoding="async">${key==="inbox"&&pending?`<span class="inbox-nav-count" aria-hidden="true">${pending>99?"99+":pending}</span>`:""}<span class="nav-label">${label}</span></button>`).join("");
  }
  render=function(){
    const t=screen==="game"?currentClub():screen==="menu"&&validSave(saved)?teams[saved.club]:null;
    setTheme(t);
    const shell=screen==="game"&&!state.match;
    document.body.classList.toggle("hub-shell",shell);
    if(screen==="game"&&(tab==="feed"||tab==="more"||tab==="life"||tab==="inbox"))main.innerHTML="";
    previousRender();header();
    if(shell){
      updateNav();
      if(tab==="feed")main.innerHTML=feedView();
      else if(tab==="more")main.innerHTML=moreView();
    }
    if(screen==="creator"){const v=document.querySelector("#create-club");if(v&&v.value!=="")setTheme(teams[Number(v.value)]);}
  };
  actions=function(action){
    if(screen==="game"&&!state.match){
      ensureSocial();
      if(action.startsWith("social-filter-")){feedFilter=types[Number(action.slice(14))]||"Alle";feedLimit=18;render();return;}
      if(action==="social-more"){feedLimit+=18;render();return;}
      if(action.startsWith("social-like-")){const p=state.social.posts.find(p=>p.id===action.slice(12));if(p){p.liked=!p.liked;persist();render();}return;}
      if(action==="talk-perspective"){
        previousActions(action);if(notice){post("official","trainer:"+state.world.day+":"+notice,"Trainer · "+currentClub().name,"Persönliche Nachricht",notice,state.world.day,state.club,.5);persist();render();}return;
      }
    }
    const beforeDay=screen==="game"?state.world?.day:null,beforeTraining=state.training,beforeClub=state.club;
    const out=previousActions(action);
    if(screen==="game"&&!state.match&&state.social){
      let dirty=false;
      if(state.world.day!==beforeDay||state.club!==beforeClub){socialWorldNews();dirty=true;}
      if(action.startsWith("train-")&&!beforeTraining&&state.training){const name=DEVELOPMENT_NAMES[Number(action.slice(6))]||"Technik";post("official","training:"+state.world.day+":"+name,officialName(state.club),"Trainingsbericht",`${state.name} hat eine individuelle Einheit im Bereich ${name} abgeschlossen.`,state.world.day,state.club,.4);dirty=true;}
      if(dirty){persist();render();}
    }
    return out;
  };
  document.addEventListener("change",e=>{if(screen==="creator"&&["create-country","create-league","create-club"].includes(e.target.id)){const v=document.querySelector("#create-club");setTheme(v&&v.value!==""?teams[Number(v.value)]:null);}});
  document.addEventListener("input",e=>{if(screen==="creator"&&e.target.id==="create-search"){const v=document.querySelector("#create-club");setTheme(v&&v.value!==""?teams[Number(v.value)]:null);}});

  // Update bridge: never reload during a live match or an unsaved player-creation form.
  document.addEventListener("input",e=>{if(screen==="creator"&&e.target?.closest?.("#create-career"))creatorPortrait();});
  document.addEventListener("change",e=>{if(screen==="creator"&&e.target?.closest?.("#create-career"))creatorPortrait();});

  // Long-term career ledger and competition archive.
  const {ensureSeasonBook,trackLeague,leagueSnapshot,cupSnapshot,matchContext,recordSeasonMatch,syncSeasonTitles,seasonOfferCandidates,processSeasonEnd,validOffers,statsView,archiveView,listArchive,finalHTML,koLabel}=(function integrate(){
 const N=x=>Math.max(0,Number(x)||0), lid=c=>c.key+":"+c.year;
 const seasonLabel=(key,y)=>E.specs[key]?.season==="2025"?String(y):y+"/"+String(y+1).slice(-2);
 const yearAt=d=>new Date(d*86400000).getUTCFullYear();
 const careerSeason=d=>{const x=new Date(d*86400000),y=x.getUTCFullYear()-(x.getUTCMonth()<6?1:0);return y+"/"+String(y+1).slice(-2);};
 const statKey=(season,side,level)=>season+"|"+side+"|"+level;
 let statSeason="",archiveSeason="",archiveSelected="";
 function row(season,side,level,legacy=false){return {season,side,level,games:0,minutes:0,goals:0,assists:0,passes:0,completed:0,trackedGames:0,ratingGames:0,ratingSum:0,legacy,byComp:{}};}
 function leagueSnapshot(c,rolled){return {id:lid(c),key:c.key,year:c.year,name:E.specs[c.key]?.name||c.key,season:seasonLabel(c.key,c.year),rollover:c.rollover,day:c.rounds[c.round-1]?.day||state.world.day,finished:!!rolled||c.round>=c.rounds.length,rolled:!!rolled,rows:E.rank(c).map(x=>[x.id,x.mp,x.w,x.d,x.l,x.gf,x.ga,x.pts])};}
 function cupSnapshot(t){
  const count={};for(const m of t.matches||[])if(m.phase==="ko")count[m.round]=(count[m.round]||0)+1;
  return {id:t.id,key:t.key,name:t.name,year:t.year,type:t.type,leaders:C.playerRankings(t),age:t.age||0,mode:t.mode,day:t.nextDay,finished:!!t.finished,winner:t.winner||null,phase:t.phase,round:t.round,groupResults:(t.matches||[]).filter(m=>m.phase!=="ko").map(m=>[m.round,m.home,m.away,m.g,m.h,m.day]),groupSchedule:(t.rounds||[]).map((pairs,i)=>pairs.map(([a,b])=>[i,a,b,null,null,t.phase==="groups"&&i>=t.round?(i===t.round?t.nextDay:t.dateQueue?.[i-t.round-1]??null):null])),koByes:t.koByes||{},pending:!t.finished?(t.pairs||[]).map(([a,b])=>[t.round,a,b,null,null,null,null,t.phase==="ko"?(t.pairs.length*2+(t.byes||[]).length):0,t.nextDay]):[],byes:!t.finished?(t.byes||[]):[],groups:(t.groups||[]).map(g=>C.rank(Object.fromEntries(g.filter(id=>t.table[id]).map(id=>[id,t.table[id]]))).map(x=>[x.id,x.mp,x.gf,x.ga,x.pts])),ko:(t.matches||[]).filter(m=>m.phase==="ko").map(m=>[m.round,m.home,m.away,m.g,m.h,m.pen||null,m.winner||null,m.roundSize||count[m.round]*2,m.day])};
 }
 function addTitle(b,id,name,season,side,level,day){
  if(b.titles.some(x=>x.id===id&&x.side===side))return false;
  b.titles.push({id,name,season,side,level,day});return true;
 }
 function ensureSeasonBook(){
  if(!state.world)return null;
  if(state.seasonBook?.version===1)return state.seasonBook;
  const b=state.seasonBook={version:1,stats:{},leagueRefs:{},cupRefs:{},leagues:{},cups:{},titles:[],offered:{},offers:[],legacy:!!(state.matches||state.youthMatches||state.caps||state.youthCaps)};
  if(state.match&&!state.match.done&&state.match.mode==="league"&&state.match.passes>0)state.match.statsPartial=true;
  for(const x of Object.values(state.clubStats||{})){
   if(!Number.isInteger(x.club)||!teams[x.club]||!x.year||!N(x.matches))continue;
   const season=seasonLabel(teams[x.club].leagueKey||E.leagueFor(state.world,x.club)?.key,x.year),side="c:"+x.club,id=statKey(season,side,"pro"),r=b.stats[id]??=row(season,side,"pro",true);
   r.games+=N(x.matches);r.minutes+=N(x.minutes);r.goals+=N(x.goals);r.assists+=N(x.assists);
  }
  for(const [id,p] of Object.entries(state.compParticipation||{})){
   const active=state.comp?.active?.[id],t=active||state.comp?.history?.find(x=>x.id===id);if(!t||!p.side||!N(p.minutes))continue;
   const date=t.start||t.day||E.date(t.year,7,1),level=p.side.startsWith("c:")?"pro":t.age||C?.map[t.key]?.age?"U"+(t.age||C.map[t.key].age):"national";
   const season=p.side.startsWith("c:")?seasonLabel(teams[+p.side.slice(2)]?.leagueKey,t.year):careerSeason(date);
   b.cupRefs[id]=[{side:p.side,season,level,games:N(p.matches),minutes:N(p.minutes),legacy:true}];
   if(active?.finished)b.cups[id]=cupSnapshot(active);
   else if(!active)b.cups[id]={id,key:t.key,name:t.name,year:t.year,type:t.type,finished:true,winner:t.winner||null,groups:[],ko:[],legacyMissing:true,day:t.day||date};
   // National cup appearances were not included in the old senior club statistics.
   if(p.side.startsWith("n:")){const r=b.stats[statKey(season,p.side,level)]??=row(season,p.side,level,true);r.games+=N(p.matches);r.minutes+=N(p.minutes);r.goals+=N(p.goals);r.assists+=N(p.assists);}
  }
  for(const a of state.awards||[]){
   if(a.key?.startsWith("cup:")){const id=a.key.slice(4),p=b.cupRefs[id]?.[0],t=state.comp?.history?.find(x=>x.id===id);if(p&&t?.winner===p.side)addTitle(b,a.key,a.name,p.season,p.side,p.level,t.day||a.day);}
   else{const h=state.world.history.find(x=>a.key===x.key+":"+x.year);if(h&&Number.isInteger(h.winner))addTitle(b,a.key,a.name,seasonLabel(h.key,h.year),"c:"+h.winner,"pro",a.day);}
  }
  trackLeague();return b;
 }
 function trackLeague(){
  const b=state.seasonBook;if(!b||state.freeAgent)return;
  const c=E.leagueFor(state.world,state.club);if(!c)return;
  const id=lid(c),ref=b.leagueRefs[id]??={clubs:[],season:seasonLabel(c.key,c.year)};
  if(!ref.clubs.includes(state.club))ref.clubs.push(state.club);
  if(c.round>=c.rounds.length&&!b.leagues[id])b.leagues[id]=leagueSnapshot(c,false);
 }
 E.setArchiveHook((w,c,rolled)=>{
  if(w!==state.world||!state.seasonBook)return;
  const b=state.seasonBook,id=lid(c);
  if(!state.freeAgent&&c.members.includes(state.club)){const ref=b.leagueRefs[id]??={clubs:[],season:seasonLabel(c.key,c.year)};if(!ref.clubs.includes(state.club))ref.clubs.push(state.club);}
  if(b.leagueRefs[id])b.leagues[id]=leagueSnapshot(c,rolled||b.leagues[id]?.rolled);
 });
 C?.setArchiveHook((w,c,t)=>{if(w===state.world&&c===state.comp&&state.seasonBook?.cupRefs[t.id])state.seasonBook.cups[t.id]=cupSnapshot(t);});
 function matchContext(m){
  const c=E.leagueFor(state.world,m.club),f=m.fixture,national=m.kind==="national",side=national?m.ownSide:"c:"+m.club,level=national?(f?.age?"U"+f.age:"national"):m.kind==="youth"?"youth":"pro";
  const season=national?careerSeason(f?.day||state.world.day):seasonLabel(!m.tournament&&f?.key?f.key:c?.key||teams[m.club]?.leagueKey,!m.tournament&&f?.year?f.year:c?.year||yearAt(f?.day||state.world.day));
  const compId=m.tournament?f?.competitionId:!f?"legacy-match":(level==="youth"?"youth:":"league:")+f.key+":"+f.year;
  return {season,side,level,compId:compId||m.competition||"Spiel",compName:m.competition||"Ligaspiel"};
 }
 function cupRef(m,ctx){if(!m.tournament||!m.fixture?.competitionId||!m.ownSide)return null;const a=ensureSeasonBook().cupRefs[m.fixture.competitionId]??=[];let p=a.find(x=>x.side===ctx.side&&x.season===ctx.season&&x.level===ctx.level);if(!p){p={side:ctx.side,season:ctx.season,level:ctx.level,games:0,minutes:0};a.push(p);}return p;}
 function recordSeasonMatch(m,ctx){
  if(m.mode!=="league"||m.seasonRecorded)return;m.seasonRecorded=true;
  const b=ensureSeasonBook(),minutes=N(m.minutes??90),p=cupRef(m,ctx);if(p&&minutes){p.games++;p.minutes+=minutes;}if(!minutes)return;
  const r=b.stats[statKey(ctx.season,ctx.side,ctx.level)]??=row(ctx.season,ctx.side,ctx.level);
  const c=r.byComp[ctx.compId]??={name:ctx.compName,games:0,minutes:0,goals:0,assists:0,passes:0,completed:0,trackedGames:0};
  for(const x of [r,c]){x.games++;x.minutes+=minutes;x.goals+=N(m.goals);x.assists+=N(m.assists);if(!m.statsPartial){x.passes+=N(m.passes);x.completed+=Math.min(N(m.passes),N(m.completedPasses));x.trackedGames++;}}
  r.ratingGames++;r.ratingSum+=Number.isFinite(m.rating)?m.rating:6;
  c.key=(c.key||0)+(m.actionsDone?.key||0);c.defense=(c.defense||0)+(m.actionsDone?.defense||0);
 }
 function syncSeasonTitles(){
  const b=state.seasonBook;if(!b)return;
  for(const [id,a] of Object.entries(b.leagues)){
   const winner=a.rows[0]?.[0],side="c:"+winner,r=b.stats[statKey(a.season,side,"pro")];
   if(!a.finished||winner===undefined||!b.leagueRefs[id]?.clubs.includes(winner)||!(r?.byComp?.["league:"+id]?.games>0))continue;
   const name=a.name+" – Meister";if(addTitle(b,id,name,a.season,side,"pro",a.day))award(name,id);
  }
  for(const [id,a] of Object.entries(b.cups)){
   if(!a.finished||!a.winner||a.key?.startsWith("qual:")||a.mode==="friendly"||a.key==="friendly")continue;
   const refs=(b.cupRefs[id]||[]).filter(x=>x.side===a.winner);
   if(!refs.some(x=>x.minutes>0))continue;
   const p=refs.slice().sort((x,y)=>y.season.localeCompare(x.season))[0],name=a.name+" gewonnen";
   if(addTitle(b,"cup:"+id,name,p.season,p.side,p.level,a.day))award(name,"cup:"+id);
  }
 }
 function seasonOfferCandidates(season,source){
  const b=state.seasonBook,side="c:"+source,pro=b.stats[statKey(season,side,"pro")],youth=b.stats[statKey(season,side,"youth")];
  const games=N(pro?.games)+N(youth?.games),minutes=N(pro?.minutes)+N(youth?.minutes),rated=N(pro?.ratingGames)+N(youth?.ratingGames),mean=rated?(N(pro?.ratingSum)+N(youth?.ratingSum))/rated:state.form/25+3.9;
  const ga=N(pro?.goals)+N(pro?.assists)+N(youth?.goals)+N(youth?.assists),per90=ga*90/Math.max(90,minutes),impact=clamp((mean-6.3)*20+Math.min(1.7,per90)*(state.position===2?9:13)+(state.form-55)*.17,0,65);
  if(games<5||minutes<220||impact<10)return [];
  const count=impact>=40&&games>=15?4:impact>=23?3:2,own=clubOf(source),rating=overall(),target=clamp(rating+9+impact*.31,12,95),maxLevel=Math.min(99,Math.max(rating+16+impact*.22,own.rating+Math.min(9,impact*.16))),rng=E.rng(E.hash(state.name+":"+season+":"+source+":market"));
  return real.filter(v=>v.id!==source&&(age()>=18||v.country===own.country)&&E.rating(state.world,v.id)<=maxLevel&&Math.abs(E.rating(state.world,v.id)-target)<22).map(v=>({v,score:Math.abs(E.rating(state.world,v.id)-target)+rng()*8})).sort((a,b)=>a.score-b.score).slice(0,count).map(({v})=>{const tr=E.rating(state.world,v.id);return {id:v.id,type:state.freeAgent?"free":"transfer",origin:source,season,expires:state.world.day+45,years:age()<18?2:2+Math.floor(rng()*2),salary:Math.max(25,Math.round(tr*2.15+rating*1.6+impact*1.25)),fee:state.freeAgent?0:Math.round(market()*(.65+impact/100)),until:state.world.day+365,reason:"Interesse nach deiner Saison "+season+" · "+games+" Einsätze"+(rated?" · Ø "+mean.toFixed(2):"")+(ga?" · "+ga+" Scorerpunkte":"")+".",clubRating:tr};});
 }
 function validOffers(){return (state.seasonBook?.offers||[]).filter(o=>o.origin===state.club&&o.expires>=state.world.day&&teams[o.id]);}
 function processSeasonEnd(){
  const b=state.seasonBook;if(!b)return;b.offers=validOffers();
  const completed=Object.values(b.leagues).filter(a=>a.rolled&&a.rollover<=state.world.day&&state.world.day-a.rollover<=45&&b.leagueRefs[a.id]?.clubs.includes(state.club)).sort((a,z)=>z.rollover-a.rollover);
  for(const a of completed){const key=a.id+"|"+state.club;if(b.offered[key])continue;b.offered[key]=true;const offers=seasonOfferCandidates(a.season,state.club);if(offers.length){b.offers=offers;news("Saisonende: "+offers.length+" Vereine möchten dich aufgrund deiner Leistungen verpflichten.");}break;}
 }
 function sideTeam(id){return id?.startsWith("c:")?clubOf(+id.slice(2)):C?.team(state.world,state.comp,id)||{id,name:"Noch offen",rating:0,primary:"#70828a",secondary:"#fff"};}
 const sideName=id=>sideTeam(id).name,sideLogo=id=>logoName(sideTeam(id));
 function allSeasons(){const b=ensureSeasonBook(),c=E.leagueFor(state.world,state.club);return [...new Set([c?seasonLabel(c.key,c.year):careerSeason(state.world.day),...Object.values(b.stats).map(x=>x.season),...Object.values(b.leagueRefs).map(x=>x.season),...Object.values(b.cupRefs).flat().map(x=>x.season),...b.titles.map(x=>x.season)])].sort((a,z)=>z.localeCompare(a));}
 function seasonSelect(id,value,seasons){return `<label>Saison<select id="${id}"><option value="">Alle Spielzeiten</option>${seasons.map(x=>`<option value="${safe(x)}" ${x===value?"selected":""}>${safe(x)}</option>`).join("")}</select></label>`;}
 function passLabel(r,complete=false){return r.trackedGames?String(complete?r.completed:r.passes)+(r.trackedGames<r.games?" seit Update":""):"Nicht erfasst";}
 const levelName=s=>s==="pro"?"Profis":s==="youth"?"Nachwuchs":s==="national"?"A-Nationalmannschaft":s;
 function statsView(){
  const b=ensureSeasonBook(),seasons=allSeasons();if(statSeason&&!seasons.includes(statSeason))statSeason="";
  const rows=Object.values(b.stats).filter(x=>!statSeason||x.season===statSeason).sort((a,z)=>z.season.localeCompare(a.season)||a.side.localeCompare(z.side)||a.level.localeCompare(z.level)),titles=b.titles.filter(x=>!statSeason||x.season===statSeason).sort((a,z)=>z.day-a.day);
  const cards=rows.map(r=>{
    const average=r.ratingGames?(r.ratingSum/r.ratingGames).toFixed(2)+(r.ratingGames<r.games?"*":""):"–";
    const summary=[["Spiele",r.games],["Tore",r.goals],["Vorlagen",r.assists],["Ø Note",average]];
    const details=[["Minuten",r.minutes],["Tore / 90",performanceRate(r.goals,r.minutes)],["Vorlagen / 90",performanceRate(r.assists,r.minutes)],
      ["Beteiligungen / 90",performanceRate(r.goals+r.assists,r.minutes)],["Min. pro Tor",r.goals?Math.round(r.minutes/r.goals):"–"],
      ["Pässe",passLabel(r)],["Angekommen",passLabel(r,true)],["Passquote",r.trackedGames&&r.passes?Math.round(r.completed/r.passes*100)+" %":"–"]];
    const competitions=Object.values(r.byComp);
    return `<section class="card stats-season-card"><p class="muted">${safe(r.season)} · ${safe(levelName(r.level))}</p><h2>${sideLogo(r.side)}</h2>
      <div class="career-values">${summary.map(([n,v])=>stat(n,v)).join("")}</div>
      <details class="stat-details"><summary>Einsatzzeiten, Pässe und Werte pro 90 Minuten</summary><div class="overview-values">${details.map(([n,v])=>stat(n,v)).join("")}</div></details>
      ${competitions.length?`<details class="stat-details"><summary>Nach Wettbewerb</summary>${competitions.map(x=>`<div class="stat-competition"><b>${safe(x.name)}</b><p>${x.games} Spiele · ${x.goals} Tore · ${x.assists} Vorlagen · ${safe(passLabel(x))} Pässe</p></div>`).join("")}</details>`:""}
      </section>`;
  }).join("");
  return pageBack("Zurück zu Mehr","stats-back")+heading("Meine Statistiken")
    +`<section class="card">${seasonSelect("stats-season",statSeason,seasons)}${b.legacy?'<p class="tiny muted">Bei älteren Spielen sind teilweise weniger Detailwerte verfügbar.</p>':""}</section>`
    +(cards||'<section class="card"><p>Noch keine Spiele in dieser Auswahl.</p></section>')
    +(titles.length?`<section class="card"><h2>Gewonnene Trophäen</h2>${titles.map(x=>`<div class="stat-trophy">${trophyImage(x.id)} <div><b>${safe(x.name)}</b><p class="tiny muted">${safe(x.season)} · ${safe(sideName(x.side))}</p></div></div>`).join("")}</section>`:"");
 }
 function listArchive(){
  const b=ensureSeasonBook();trackLeague();const out=[];
  for(const [id,p] of Object.entries(b.leagueRefs)){const live=state.world.leagues[id.slice(0,id.lastIndexOf(":"))],a=b.leagues[id]||(live&&lid(live)===id?leagueSnapshot(live,false):null);if(a)out.push({id:"l|"+id,season:[p.season],name:a.name,subtitle:p.clubs.map(c=>clubOf(c).name).join(" · "),finished:a.finished,data:a,sides:p.clubs.map(x=>"c:"+x),type:"league"});}
  for(const [id,p] of Object.entries(b.cupRefs)){const active=state.comp?.active?.[id],a=b.cups[id]||(active?cupSnapshot(active):null);if(a)out.push({id:"c|"+id,season:[...new Set(p.map(x=>x.season))],name:a.name,subtitle:[...new Set(p.map(x=>sideName(x.side)))].join(" · "),finished:a.finished,data:a,sides:p.map(x=>x.side),type:"cup"});}
  return out.sort((a,z)=>N(z.data.day)-N(a.data.day)||a.name.localeCompare(z.name));
 }
 const koLabel=n=>n===2?"Finale":n===4?"Halbfinale":n===8?"Viertelfinale":n===16?"Achtelfinale":n===32?"Runde der letzten 32":"K.-o.-Runde · "+n+" Teams";
 function archiveTable(rows,league,sides){return `<div class="table-scroll"><table class="league-table archive-table"><thead><tr><th>#</th><th>Mannschaft</th><th>Sp</th>${league?"<th>S</th><th>U</th><th>N</th>":""}<th>TD</th><th>PKT</th></tr></thead><tbody>${rows.map((r,i)=>{const id=league?"c:"+r[0]:r[0];return `<tr class="${sides.includes(id)?"my-club":""}"><td>${i+1}</td><td>${sideLogo(id)}</td><td>${r[1]}</td>${league?`<td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]-r[6]}</td><td><b>${r[7]}</b></td>`:`<td>${r[2]-r[3]}</td><td><b>${r[4]}</b></td>`}</tr>`;}).join("")}</tbody></table></div>`;}
 function archiveDetail(item){
  const a=item.data;let body="";
  if(a.legacyMissing)body='<p class="muted">Dieser Wettbewerb liegt vor dem Archiv-Update. Die damaligen vollständigen Tabellen und K.-o.-Ergebnisse wurden nicht gespeichert.</p>';
  else if(item.type==="league")body=`<h3>${a.finished?"Abschlusstabelle":"Aktuelle Tabelle"}</h3>${archiveTable(a.rows,true,item.sides)}`;
  else return heading(safe(item.name),safe(item.season.join(" · ")))+`<section class="card tournament-card">${button("Zurück zum Saisonarchiv","seasonbook-back","wide")}<p class="muted">${safe(item.subtitle)}</p>${tournamentPanels(a,item.sides,"archive:"+item.id)}</section>`;
  const winner=item.type==="league"?(a.finished&&a.rows.length?"c:"+a.rows[0][0]:null):a.winner;
  return heading(safe(item.name),safe(item.season.join(" · ")))+`<section class="card">${button("Zurück zum Saisonarchiv","seasonbook-back","wide")}<p class="muted">${a.finished?"Abgeschlossen":"Laufend"} · ${safe(item.subtitle)}</p>${winner&&!a.key?.startsWith("qual:")?`<div class="archive-champion">${trophyImage(a.key)} ${sideLogo(winner)}</div>`:""}${body}</section>`;
 }
 function archiveView(){const b=ensureSeasonBook(),seasons=allSeasons(),items=listArchive(),selected=items.find(x=>x.id===archiveSelected);if(selected)return archiveDetail(selected);if(archiveSeason&&!seasons.includes(archiveSeason))archiveSeason="";const shown=items.filter(x=>!archiveSeason||x.season.includes(archiveSeason));
 return pageBack("Zurück zu Mehr","stats-back")+heading("Saisonarchiv","Deine Wettbewerbe und dein Ratingverlauf")+`<section class="card">${seasonSelect("archive-season",archiveSeason,seasons)}<p class="tiny muted">Abgeschlossene Tabellen und alle K.-o.-Runden bleiben über Saisonwechsel erhalten.${b.legacy?" Ältere Austragungen können unvollständig sein.":""}</p></section>${shown.map(x=>`<section class="card archive-entry"><div class="label">${safe(x.season.join(" · "))} · ${x.finished?"Abgeschlossen":"Laufend"}</div><h2>${safe(x.name)}</h2><p class="muted">${safe(x.subtitle)}</p>${button("Ansehen","seasonbook-detail-"+encodeURIComponent(x.id),"wide")}</section>`).join("")||'<section class="card"><p class="muted">Noch keine archivierten Wettbewerbe in dieser Auswahl.</p></section>'}`;}
 function trophyArt(key){return trophyImage(key, "champion-cup", false) || `<svg class="champion-cup" viewBox="0 0 220 230" role="img" aria-label="Goldene Siegestrophäe"><defs><linearGradient id="trophyGold" x1="0" x2="1" y1=".15" y2=".75"><stop stop-color="#9f5d09"/><stop offset=".23" stop-color="#f8c64b"/><stop offset=".43" stop-color="#fff5c3"/><stop offset=".58" stop-color="#d89a21"/><stop offset=".8" stop-color="#ffdf72"/><stop offset="1" stop-color="#95600a"/></linearGradient><radialGradient id="trophyGlow"><stop stop-color="#ffe5a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffcc58" stop-opacity="0"/></radialGradient></defs><circle cx="110" cy="99" r="105" fill="url(#trophyGlow)"/><g fill="none" stroke="url(#trophyGold)" stroke-width="10" stroke-linejoin="round"><path d="M56 41H27v18q0 52 45 53"/><path d="M164 41h29v18q0 52 -45 53"/></g><path d="M54 26h112l-7 55q-6 39 -36 52l-3 23h21v12H79v-12h21l-3-23q-30-13-36-52Z" fill="url(#trophyGold)" stroke="#fff1b1" stroke-width="1.7"/><path d="M70 34l7 44q6 27 22 40" fill="none" stroke="#fff3bc" stroke-width="4" stroke-linecap="round" opacity=".8"/><ellipse cx="110" cy="26" rx="56" ry="8" fill="#ffdd7d" stroke="#fff4c4" stroke-width="2"/><ellipse cx="110" cy="27" rx="46" ry="4" fill="#bc7e17"/><path d="M85 169h50l17 16H68Z" fill="url(#trophyGold)" stroke="#ffedac"/><rect x="57" y="185" width="106" height="28" rx="6" fill="#29251d" stroke="#b98c3f"/><rect x="84" y="191" width="52" height="15" rx="2" fill="url(#trophyGold)"/><path d="M110 51l5.5 11 12.5 1.8-9 9 2.2 12.3-11.2-5.8-11.2 5.8 2.2-12.3-9-9 12.5-1.8Z" fill="#fff3bd" opacity=".85"/></svg>`;}
 function finalHTML(m){
  const f=m.finalResult;if(!f||!m.done)return "";const won=f.won,score=m.home+":"+m.away+(m.penaltyResult?" · "+m.penaltyResult.join(":")+" i.E.":"");
  const summary=`<section class="card final-result-card ${won?"final-won":""}"><div class="label">FINALE · ${safe(f.name)}</div><h2 class="trophy-label">${won?`${trophyImage(f.key || f.id)} TITEL GEWONNEN!`:"Finale beendet"}</h2><p>${safe(sideName(f.winner))} · ${safe(score)}</p>${won?button("Siegesfeier ansehen","final-celebration-open","wide"):""}</section>`;
  if(!won||m.finalCelebrationSeen)return summary;
  const rng=E.rng(E.hash(f.id+":gold")),gold=["#e7ac31","#ffdf74","#fff1b2","#ad751a","#ffd348"],confetti=Array.from({length:64},(_,i)=>`<i style="--cx:${(rng()*100).toFixed(2)}%;--cd:${(3.1+rng()*3.5).toFixed(2)}s;--cl:${(-rng()*5).toFixed(2)}s;--dr:${Math.round((rng()-.5)*140)}px;--spin:${Math.round((rng()-.5)*1600)}deg;--gold:${gold[i%gold.length]};--cw:${5+Math.round(rng()*6)}px"></i>`).join("");
  return summary+`<div class="champion-overlay" role="dialog" aria-modal="true" aria-labelledby="champion-title"><div class="gold-confetti" aria-hidden="true">${confetti}</div><section class="champion-dialog"><div class="label">FINALE GEWONNEN</div>${trophyArt(f.key || f.id)}<h2 id="champion-title">WIR SIND CHAMPIONS!</h2><p class="champion-competition">${safe(f.name)}</p><div class="champion-team">${sideLogo(f.winner)}</div><p class="champion-score">${safe(score)}</p><p class="tiny">${m.life?.captain?"Als Kapitän nimmst du den Pokal für deine Mannschaft entgegen.":f.personal?"Dein Titel wurde in deiner Saisonstatistik gespeichert.":"Deine Mannschaft hat das Finale gewonnen."}</p>${button("Weiter","final-celebration-close","primary wide")}</section></div>`;
 }
 const prevMigrate=migrate,prevFinish=finishLeague,prevAdvance=advanceTime,prevBegin=begin,prevActions=actions,prevRender=render,prevMatchView=matchView;
 migrate=function(data){prevMigrate(data);E.migrateLeagueCalendar(state.world,state.match?.done?null:state.match);if(C&&state.comp)C.migrateCalendar(state.world,state.comp,state.match);ensureSeasonBook();trackLeague();statSeason=archiveSeason=archiveSelected="";};
 advanceTime=function(target){ensureSeasonBook();trackLeague();const out=prevAdvance(target);trackLeague();syncSeasonTitles();processSeasonEnd();persist();return out;};
 begin=function(){
  ensureSeasonBook();
  trackLeague();
  return prevBegin();
 };
 finishLeague=function(m){
  const b=ensureSeasonBook();trackLeague();const ctx=matchContext(m),f=m.fixture;
  if(m.tournament&&f){cupRef(m,ctx);const t=state.comp.active[f.competitionId];m.finalStage=!!(f.isFinal||t?.phase==="ko"&&t.pairs?.length===1&&!t.byes?.length);}
  m.performanceBefore??=currentPerformance(m.actualRole||playerRole());
  const out=prevFinish(m);recordSeasonMatch(m,ctx);
  if(m.minutes>0&&m.plan){
    const list=state.performanceLog??=[];
    list.push([f.day,m.goals,m.assists,m.minutes,Math.round(m.rating*10),f.key,m.ownSide,m.actualRole]);if(list.length>10)list.shift();
    state.scoringStreak=m.goals>0?(state.scoringStreak||0)+1:0;
    state.scoringDrought=m.goals===0?(state.scoringDrought||0)+1:0;
    if(m.bestPlayer){
      const [side,id]=m.bestPlayer,name=timelineName(m,side,id);
      event(90,name+" wird Spieler des Spiels.",side===m.ownIndex?"home":"away","normal","Spieler des Spiels");
    }
  }
  const refund=refundCappedTrainer();
  if(refund)event(90,"Dein Trainerpaket endet, weil das Attribut sein Maximum erreicht hat.","neutral","normal","Personal",fmtMoney(refund)+" zurückerstattet");
  if(m.tournament&&f){const t=state.comp.active[f.competitionId];if(t?.finished)b.cups[t.id]=cupSnapshot(t);
   if(m.finalStage&&t?.finished&&t.winner){const result=t.matches.find(x=>x.day===f.day&&x.home===f.home&&x.away===f.away&&x.round===f.round);if(result?.winner===t.winner){const won=t.winner===m.ownSide,personal=(b.cupRefs[t.id]||[]).some(x=>x.side===m.ownSide&&x.minutes>0);m.finalResult={id:t.id,key:t.key,name:t.name,winner:t.winner,won,personal:won&&personal};event(90,won?"Der Pokal gehört deiner Mannschaft!":"Das Finale ist entschieden.",won?"home":"away",won?"goal":"normal",won?"FINALE GEWONNEN!":"FINALE BEENDET",t.name);}}
  }
  trackLeague();syncSeasonTitles();
  if(life.record(state,m,overall())&&m.injuryNotice)event(90,"Das medizinische Team meldet "+m.injuryNotice+".","home","normal","Verletzung");
  const season=ctx.season||careerSeason(state.world.day),role=m.actualRole||playerRole();
  const result=ratingModel.settle(state,m,life.physical(state),role,{season,opponent:teamFor(m,"away").rating,weight:m.life?.pressure||0});
  if(result){
    if(overall()>=80)award("Spielerstärke 80","ovr80");
    state.recruitmentForm=Math.round((state.recruitmentForm??state.form)*.85+state.form*.15);
    performanceNews(result);
  }
  processSeasonEnd();
  life.A.advance(state,life.reporter(state),(...args)=>life.interview(state,...args));syncLifeSocial();return out;
 };
 matchView=function(){
  const m=state.match,review=m?.done&&m.performanceResult?performanceChangeHTML(m.performanceResult):"";
  const content=prevMatchView(review);
  return m?.done?finalHTML(m)+content:content;
 };
 render=function(){if(screen==="game"&&!state.match&&(tab==="stats"||tab==="seasonbook"))main.innerHTML="";prevRender();if(screen==="game"&&!state.match){if(tab==="stats")main.innerHTML=statsView();else if(tab==="seasonbook")main.innerHTML=archiveView()+performanceArchive(true);}};
 actions=function(action){
  if(screen==="game"){
   if(action==="final-celebration-close"&&state.match?.done){state.match.finalCelebrationSeen=true;persist();render();return;}
   if(action==="final-celebration-open"&&state.match?.finalResult?.won){state.match.finalCelebrationSeen=false;persist();render();return;}
   if(!state.match){
    if(["open-stats","open-seasonbook","stats-back"].includes(action)){tab=action==="open-stats"?"stats":action==="open-seasonbook"?"seasonbook":"more";archiveSelected="";notice="";render();window.scrollTo(0,0);return;}
    if(action==="seasonbook-back"){archiveSelected="";render();return;}
    if(action.startsWith("seasonbook-detail-")){try{archiveSelected=decodeURIComponent(action.slice("seasonbook-detail-".length));}catch{archiveSelected="";}render();window.scrollTo(0,0);return;}
    if(action.startsWith("seasonoffer-")){
     const b=ensureSeasonBook(),accept=action.startsWith("seasonoffer-accept-"),decline=action.startsWith("seasonoffer-decline-");if(!accept&&!decline)return;
     const id=Number(action.slice(accept?"seasonoffer-accept-".length:"seasonoffer-decline-".length)),o=validOffers().find(x=>x.id===id);if(!o)return;
     if(decline){b.offers=b.offers.filter(x=>x.id!==id);persist();render();return;}
     state.offer={...o,type:state.freeAgent?"free":"transfer",fee:state.freeAgent?0:o.fee};b.offers=[];const out=prevActions("offer-accept");trackLeague();persist();render();return out;
    }
   }
  }
  const club=screen==="game"?state.club:null,day=screen==="game"?state.world?.day:null;const out=prevActions(action);
  if(screen==="game"&&!state.match&&state.seasonBook&&(state.club!==club||state.world.day!==day)){trackLeague();syncSeasonTitles();processSeasonEnd();life.A.advance(state,life.reporter(state),(...args)=>life.interview(state,...args));syncLifeSocial();persist();render();}return out;
 };
 document.addEventListener("change",e=>{if(screen!=="game"||state.match)return;if(e.target.id==="stats-season"){statSeason=e.target.value;render();}if(e.target.id==="archive-season"){archiveSeason=e.target.value;archiveSelected="";render();}});
 return {ensureSeasonBook,trackLeague,leagueSnapshot,cupSnapshot,matchContext,recordSeasonMatch,syncSeasonTitles,seasonOfferCandidates,processSeasonEnd,validOffers,statsView,archiveView,listArchive,finalHTML,koLabel};
})();
  const {tournamentPanels,competitionEditionView,bracket,groups,roundsOf,groupFixtures,fixtureStage}=(function tournamentUI(){
 const selections=new Map(),editions=new Map();let upcomingPreview=null;
 const hasScore=r=>Number.isFinite(r[3])&&Number.isFinite(r[4]);
 const team=id=>id?C.team(state.world,state.comp,id)||{id,name:"Unbekannt",primary:"#70828a",secondary:"#fff"}:null;
 const name=id=>id?team(id).name:"Noch offen";
 const badge=id=>id?logoName(team(id)):'<span class="bracket-tbd">Noch offen</span>';
 const ownSides=()=>["c:"+state.club,C.nationKey(state.nationalChoice)].filter(Boolean);
 const isOwn=(r,sides)=>sides.includes(r[1])||sides.includes(r[2]);
 const dayText=d=>Number.isFinite(d)&&d>0?dateText(d):"Termin offen";
 function roundsOf(a){
  const map=new Map();
  for(const r of [...(a.ko||[]),...(a.phase==="ko"&&!a.finished?a.pending||[]:[])]){
   if(!map.has(r[0]))map.set(r[0],{round:r[0],size:r[7],matches:[],byes:[]});const v=map.get(r[0]);v.matches.push(r);v.size=Math.max(v.size||0,r[7]||0);
  }
  for(const [key,ids] of Object.entries(a.koByes||{})){const r=map.get(+key);if(r)r.byes=ids.slice();}
  if(a.phase==="ko"&&!a.finished&&map.has(a.round))map.get(a.round).byes=(a.byes||[]).slice();
  return [...map.values()].sort((a,b)=>a.round-b.round);
 }
 function canKO(a){return !C.map[a.key]?.qual&&a.mode!=="friendly"&&a.key!=="friendly";}
 function bracket(a,sides){
  let rounds=roundsOf(a);
  if(!rounds.length)return '<div class="tourney-empty"><span>◇</span><h3>Die K.-o.-Phase wartet</h3><p>Die Paarungen werden nach Abschluss der Gruppenphase ausgelost.</p></div>';
  if(!a.finished&&canKO(a)){
   let n=Math.ceil((rounds.at(-1).size||rounds.at(-1).matches.length*2)/2**1);const last=rounds.at(-1);
   // A preliminary round with byes advances winners plus all exempt teams.
   n=last.matches.length+last.byes.length;
   let r=last.round;while(n>=2&&rounds.length<12){rounds.push({round:++r,size:n,byes:[],matches:Array.from({length:Math.floor(n/2)},()=>[r,null,null,null,null,null,null,n,null]),placeholder:true});n=Math.ceil(n/2);}
  }
  const cw=220,gap=44,hh=104,step=118,head=42;
  const maxSlots=Math.max(1,...rounds.map(r=>r.matches.length+r.byes.length)),H=maxSlots*step+head+12,W=rounds.length*(cw+gap)-gap;
  const nodes=rounds.map((r,i)=>{
   const list=[...r.matches.map(m=>({m,ids:[m[1],m[2]],win:m[6]})),...r.byes.map(id=>({bye:id,ids:[id],win:id}))];
   return list.map((n,j)=>({...n,x:i*(cw+gap),y:head+(H-head-12)/list.length*(j+.5)-hh/2}));
  });
  const links=[];
  for(let i=0;i<nodes.length-1;i++)for(const from of nodes[i]){if(!from.win)continue;const to=nodes[i+1].find(n=>n.ids.includes(from.win));if(!to)continue;const x=from.x+cw,y=from.y+hh/2,tx=to.x,ty=to.y+hh/2,mid=(x+tx)/2;links.push(`<path class="${sides.includes(from.win)?"bracket-link-own":""}" d="M${x} ${y}H${mid}V${ty}H${tx}"/>`);}
  const row=(id,score,win)=>`<div class="bracket-team${win?" bracket-winner":""}${sides.includes(id)?" bracket-own-team":""}"><span class="bracket-name">${badge(id)}</span><b>${Number.isFinite(score)?score:"–"}</b></div>`;
  return `<div class="tourney-section-head"><div><h3>K.-o.-Turnierbaum</h3><p class="tiny muted">Seitlich wischen für weitere Runden. Linien zeigen bestätigte Aufsteiger; neue Duelle werden ausgelost.</p></div></div><div class="bracket-scroll" tabindex="0" role="region" aria-label="Horizontal scrollbarerer Turnierbaum"><div class="bracket-canvas" style="width:${W}px;height:${H}px"><svg class="bracket-lines" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${links.join("")}</svg>${rounds.map((r,i)=>`<div class="bracket-heading${r.size===2?" bracket-final-heading":""}" style="left:${i*(cw+gap)}px;width:${cw}px">${safe(koLabel(r.size))}${!a.finished&&!r.placeholder&&r.round===a.round?'<small>AKTUELLE RUNDE</small>':""}</div>${nodes[i].map(n=>{const m=n.m,final=r.size===2,own=n.ids.some(id=>sides.includes(id)),champ=final&&m&&hasScore(m)&&m[6]===a.winner;return `<article class="bracket-match${own?" bracket-own":""}${final?" bracket-final":""}${champ?" bracket-champion":""}" style="left:${n.x}px;top:${n.y}px;width:${cw}px;height:${hh}px">${n.bye?`<div class="bracket-meta">Freilos</div>${row(n.bye,null,true)}<div class="bracket-meta">Direkt weiter</div>`:`<div class="bracket-meta">${r.placeholder?"Auslosung offen":hasScore(m)?"Beendet":dayText(m[8])}${champ?` ${trophyImage(a.key, "bracket-trophy")}`:""}</div>${row(m[1],m[3],hasScore(m)&&m[6]===m[1])}${row(m[2],m[4],hasScore(m)&&m[6]===m[2])}<div class="bracket-meta">${m[5]?safe(m[5].join(":")+" i.E."):champ?"TURNIERSIEGER":hasScore(m)?"Entschieden":"Noch nicht gespielt"}</div>`}</article>`;}).join("")}`).join("")}</div></div>`;
 }
 function matchCard(r,sides,ko=false){
  return `<div class="tourney-fixture${isOwn(r,sides)?" tourney-own":""}"><div>${badge(r[1])}</div><b>${hasScore(r)?r[3]+":"+r[4]:"–"}${ko&&r[5]?`<small>${safe(r[5].join(":"))} i.E.</small>`:""}</b><div>${badge(r[2])}</div></div>`;
 }
 function groupFixtures(a){
  const played=a.groupResults||[],known=new Set(played.map(r=>r.slice(0,3).join("|")));
  return [...played,...(a.finished?[]:(a.groupSchedule||[]).flat().filter(r=>!known.has(r.slice(0,3).join("|"))))].sort((a,b)=>a[0]-b[0]);
 }
 function matchdays(rows,sides){
  const keys=[...new Set(rows.map(r=>r[0]))];return keys.map(k=>{const rr=rows.filter(r=>r[0]===k),done=rr.filter(hasScore).length,day=rr.find(r=>r[5]!=null)?.[5];return `<details class="tourney-matchday"${rr.some(r=>isOwn(r,sides))&&done<rr.length?" open":""}><summary>Spieltag ${k+1}<small>${day?dayText(day)+" · ":""}${done}/${rr.length} gespielt</small></summary>${rr.map(r=>matchCard(r,sides)).join("")}</details>`;}).join("");
 }
 function groups(a,sides){
  if(!a.groups?.length)return '<p class="muted">Dieser Wettbewerb hat keine Gruppenphase.</p>';
  const all=groupFixtures(a),legacy=!Array.isArray(a.groupResults);
  return a.groups.map((g,i)=>{const ids=new Set(g.map(r=>r[0])),matches=all.filter(r=>ids.has(r[1])&&ids.has(r[2]));return `<article class="tourney-group"><h3>${a.mode==="league36"?"Ligaphase":"Gruppe "+String.fromCharCode(65+i)}</h3><div class="table-scroll"><table class="league-table tourney-table"><thead><tr><th>#</th><th>Mannschaft</th><th>Sp</th><th>Tore</th><th>TD</th><th>PKT</th></tr></thead><tbody>${g.map((r,j)=>`<tr class="${sides.includes(r[0])?"my-club":""}"><td>${j+1}</td><td>${badge(r[0])}</td><td>${r[1]}</td><td>${r[2]}:${r[3]}</td><td>${r[2]-r[3]}</td><td><b>${r[4]}</b></td></tr>`).join("")}</tbody></table></div>${legacy?'<p class="tiny muted">Einzelergebnisse aus dieser früheren Austragung wurden nicht archiviert.</p>':matchdays(matches,sides)||'<p class="tiny muted">Noch keine Spieltage verfügbar.</p>'}</article>`;}).join("");
 }
 function schedule(a,sides){
  const g=groupFixtures(a);const r=roundsOf(a);
  return `${g.length?`<h3>Gruppen-/Ligaphase</h3>${matchdays(g,sides)}`:""}${r.map(v=>`<h3 class="archive-round">${safe(koLabel(v.size))}</h3>${v.matches.map(m=>matchCard(m,sides,true)).join("")}`).join("")}${!g.length&&!r.length?'<p class="muted">Noch kein Spielplan verfügbar.</p>':""}${!Array.isArray(a.groupResults)&&a.groups?.length?'<p class="tiny muted">Frühere Gruppenspiele sind nicht vollständig gespeichert.</p>':""}`;
 }
 function statistics(a,sides){
  const matches=[...(a.groupResults||[]),...(a.ko||[])].filter(hasScore),totals=new Map();
  // Group tables contain all played group games even for older archived editions.
  for(const g of a.groups||[])for(const [id,mp,gf,ga,pts] of g)totals.set(id,{id,mp,gf,ga,pts});
  for(const r of a.ko||[]){if(!hasScore(r))continue;for(const [id,gf,ga] of [[r[1],r[3],r[4]],[r[2],r[4],r[3]]]){const v=totals.get(id)||{id,mp:0,gf:0,ga:0};v.mp++;v.gf+=gf;v.ga+=ga;totals.set(id,v);}}
  if(!a.groups?.length&&!a.ko?.length)for(const r of matches)for(const [id,gf,ga] of [[r[1],r[3],r[4]],[r[2],r[4],r[3]]]){const v=totals.get(id)||{id,mp:0,gf:0,ga:0};v.mp++;v.gf+=gf;v.ga+=ga;totals.set(id,v);}
  const rows=[...totals.values()].sort((a,b)=>b.gf-a.gf||a.ga-b.ga);
  const own=Object.values(state.seasonBook?.stats||{}).filter(r=>sides.includes(r.side)&&r.byComp?.[a.id]);
  const leaders=(a.leaders||[]).map((rank,i)=>rank.length?`<h3>${i===0?"Torschützen":"Vorlagengeber"}</h3>${rank.map(([id,n,side,count,minutes])=>
    `<div class="history-line"><span>${id==="player"?safe(n):button(safe(n),"world-person-"+encodeURIComponent(id),"club-link")} <small>${safe(name(side))}</small></span><b>${count}${minutes?` · ${minutes} Min.`:""}</b></div>`).join("")}`:"").join("");
  return `<h3>Turnierstatistik · Mannschaften</h3><div class="table-scroll"><table class="league-table tourney-table"><thead><tr><th>#</th><th>Mannschaft</th><th>Sp</th><th>Tore</th><th>TD</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${sides.includes(r.id)?"my-club":""}"><td>${i+1}</td><td>${badge(r.id)}</td><td>${r.mp}</td><td>${r.gf}:${r.ga}</td><td>${r.gf-r.ga}</td></tr>`).join("")}</tbody></table></div>${!rows.length?'<p class="muted">Noch keine Statistiken.</p>':""}${own.length?`<h3>Deine Leistungen</h3>${own.map(r=>{const v=r.byComp[a.id];return `<p>${safe(r.season)} · ${safe(name(r.side))}: ${v.games} Spiele · ${v.goals} Tore · ${v.assists} Assists · ${v.trackedGames?v.passes+" Pässe":"Passzahlen nicht erfasst"}</p>`;}).join("")}`:""}${leaders}`;
 }
 function overview(a,sides){
  const r=roundsOf(a),last=r.at(-1),ownMatches=[...(a.groupResults||[]),...(a.ko||[])].filter(x=>isOwn(x,sides));
  let progress=a.finished?"Abgeschlossen":a.phase==="ko"?koLabel(last?.size||a.pending?.[0]?.[7]||0):a.phase==="groups"?"Gruppen-/Ligaphase":"Laufend";
  const winner=a.winner&&!C.map[a.key]?.qual;
  const ownKo=(a.ko||[]).filter(x=>isOwn(x,sides)),lastOwn=ownKo.at(-1);
  const journey=lastOwn?`${koLabel(lastOwn[7])} · ${sides.includes(lastOwn[6])?"Weitergekommen":"Ausgeschieden"}`:ownMatches.length?"Gruppen-/Ligaphase":"Noch keine gespeicherten Spiele";
  return `<div class="tourney-overview"><div class="label">${safe(progress)}</div>${winner?`<div class="archive-champion">${trophyImage(a.key)} ${badge(a.winner)}</div>`:""}<p class="muted">${a.finished?"Abgeschlossen am":"Nächster Termin"}: ${dayText(a.day)}</p><h3>Dein Turnierverlauf</h3><p>${safe(journey)}</p>${ownKo.slice(-6).map(m=>matchCard(m,sides,true)).join("")}${!a.finished&&a.pending?.length?`<h3>Nächste Begegnungen</h3>${a.pending.filter(x=>isOwn(x,sides)).map(m=>matchCard(m,sides,true)).join("")||'<p class="tiny muted">Keine eigene Begegnung in der nächsten Runde.</p>'}`:""}</div>`;
 }
 function tournamentPanels(a,sides,key){
  const tabs=[["overview","Übersicht"],...(a.groups?.length?[["groups",a.mode==="league36"?"Ligaphase":"Gruppenphase"]]:[]),...(canKO(a)?[["ko","K.-o.-Baum"]]:[]),["schedule","Spielplan"],["stats","Stats"]];
  const selected=tabs.some(x=>x[0]===selections.get(key))?selections.get(key):a.mode==="ko"?"ko":"overview";
  const body=selected==="ko"?bracket(a,sides):selected==="groups"?groups(a,sides):selected==="schedule"?schedule(a,sides):selected==="stats"?statistics(a,sides):overview(a,sides);
  return `<div class="tourney-tabs" aria-label="Wettbewerbsansicht">${tabs.map(([id,label])=>`<button data-action="tourney-view-${encodeURIComponent(key)}|${id}" ${id===selected?'aria-current="page"':''}>${label}</button>`).join("")}</div>${body}`;
 }
 function fixtureStage(f){
  const spec=C.map[f.key];
  if(f.phase==="ko")return f.isFinal||f.roundSize===2?"Finale":f.roundSize>2?koLabel(f.roundSize):"K.-o.-Runde "+(Number(f.round||0)+1);
  if(f.phase==="groups")return (spec?.mode==="league36"?"Ligaphase":spec?.qual?"Qualifikation · Gruppenphase":"Gruppenphase")+" · Spieltag "+(Number(f.round||0)+1);
  if(f.phase==="friendly")return "Freundschaftsspiel";
  return "Spieltag "+(Number(f.round||0)+1);
 }
 function competitionEditionView(key){
  const spec=C.map[key],active=Object.values(state.comp.active).filter(t=>t.key===key),book=Object.values(state.seasonBook?.cups||{}).filter(t=>t.key===key),hist=state.comp.history.filter(t=>t.key===key);
  const choices=new Map();for(const t of hist)choices.set(t.id,{...t,finished:true,legacyMissing:true});for(const t of book)choices.set(t.id,t);for(const t of active)choices.set(t.id,cupSnapshot(t));
  if(upcomingPreview?.key===key&&editions.get(key)===upcomingPreview.snapshot.id)choices.set(upcomingPreview.snapshot.id,upcomingPreview.snapshot);
  const options=[...choices.values()].sort((a,b)=>b.year-a.year);
  const chosen=choices.get(editions.get(key))||options[0];
  const sides=chosen?[...new Set([...ownSides(),...(state.seasonBook?.cupRefs[chosen.id]||[]).map(x=>x.side)])]:ownSides();
  return heading(spec.name,"Wettbewerbe · "+(chosen?.year||""))+`<section class="card tournament-card">${button("Zurück zu Wettbewerben","comp-back","compact")}${trophyImage(key, "detail-trophy", false)}<p class="tiny muted">Reale Saisonfenster · vereinfachte Turnierregeln und Auslosungen.</p>${upcomingPreview?.key===key&&chosen?.id===upcomingPreview.snapshot.id?`<p class="tournament-preview-note">Vorschau auf deine nächste Partie · ${safe(upcomingPreview.stage)} · ${dateText(upcomingPreview.day)}. Noch nicht gespielte Ergebnisse bis zu diesem Termin sind eine Simulation.</p>${button("Zurück zu Karriere","tourney-career-back","compact")}`:""}${options.length?`<label>Austragung<select id="tourney-edition" data-key="${safe(key)}">${options.map(t=>`<option value="${safe(t.id)}" ${t.id===chosen.id?"selected":""}>${t.year} · ${t.finished?"Abgeschlossen":"Laufend"}</option>`).join("")}</select></label>${chosen.legacyMissing?`<p class="muted">Historische Detaildaten wurden nicht gespeichert.</p>${chosen.winner?`<div class="archive-champion">${spec.qual?"Erster":trophyImage(key)} ${badge(chosen.winner)}</div>`:""}`:tournamentPanels(chosen,sides,"live:"+chosen.id)}`:'<p class="muted">Noch keine Austragung im Karrierezeitraum.</p>'}</section>`;
 }
 const prev=actions;
 actions=function(action){
  if(screen==="game"&&!state.match&&action==="tourney-career-back"){upcomingPreview=null;tab="career";render();window.scrollTo(0,0);return;}
  if(screen==="game"&&!state.match&&action.startsWith("tourney-upcoming-")){
   let id;try{id=decodeURIComponent(action.slice("tourney-upcoming-".length));}catch{return;}
   // The card itself is generated by a read-only peek; reproduce that same fixture.
   const f=upcomingFixture();if(!f||f.id!==id){render();return;}
   const projected=C.previewFixture(state.world,state.comp,f);
   upcomingPreview=projected?{key:f.key,snapshot:cupSnapshot(projected),stage:fixtureStage(f),day:f.day}:null;
   editions.set(f.key,f.competitionId);
   selections.set("live:"+f.competitionId,f.phase==="ko"?"ko":f.phase==="groups"?"groups":"schedule");
   const out=prev("comp-"+encodeURIComponent(f.key));window.scrollTo(0,0);return out;
  }
  if(action==="open-competitions"||action==="comp-back"||action.startsWith("comp-"))upcomingPreview=null;
  if(screen==="game"&&!state.match&&action.startsWith("tourney-view-")){
   const raw=action.slice("tourney-view-".length),i=raw.lastIndexOf("|");if(i<0)return;const value=raw.slice(i+1);if(!["overview","groups","ko","schedule","stats"].includes(value))return;try{selections.set(decodeURIComponent(raw.slice(0,i)),value);}catch{return;}render();return;
  }
  return prev(action);
 };
 document.addEventListener("change",e=>{if(screen==="game"&&!state.match&&e.target.id==="tourney-edition"&&C.map[e.target.dataset.key]){upcomingPreview=null;editions.set(e.target.dataset.key,e.target.value);render();}});
 return {tournamentPanels,competitionEditionView,bracket,groups,roundsOf,groupFixtures,fixtureStage};
})();
  // Career, development and world pages share the same state and save entry points.
  const signedMoney=value=>new Intl.NumberFormat("de-AT",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(Math.round(Number(value)||0));
  const lifeUI=StartelfLifeUI(life,E,{safe,button,heading,money:signedMoney,date:dateText,club:clubOf,market,trophy:(key)=>trophyImage(key,"small-trophy")});
  const hallKey=KEY+"-hall-of-fame";
  let lifeSelected="",awardFilter="",privateFilter="Alle",financeLimit=20,lifeAnimation=false,retireConfirm=false,menuHall=false;
  const readHall=()=>{const h=getLocal(hallKey);return Array.isArray(h)?h:[];};
  function keepHall(summary){
    const h=readHall();
    if(h.some(x=>x.id===summary.id))return true;
    try{localStorage.setItem(hallKey,JSON.stringify([summary,...h]));return true;}catch{return false;}
  }
  function lifeOptions(){
    if(state.offer)life.F.offer(state,state.offer,overall(),age());
    return {rating:overall(),market:market(),age:age(),selected:lifeSelected,filter:lifePage==="private"?privateFilter:awardFilter,
      animate:lifeAnimation,history:readHall(),confirm:retireConfirm,offers:validOffers(),limit:financeLimit};
  }
  function goLife(id){
    if(id==="press"){
      inboxSync();
      const interview=I.list(state,{filter:"todo",category:"team"}).find(m=>m.task==="interview");
      if(interview)inboxEnter(interview.id);
      return;
    }
    if(!Object.hasOwn(lifeUI.pages,id))return;
    lifePage=id;tab="life";lifeSelected="";lifeAnimation=false;retireConfirm=false;notice="";
    if(id==="awards")awardFilter="";
    if(lifeUI.pages[id].parent==="training")developmentView="practice";
    if(state.offer&&!state.offer.terms){life.F.offer(state,state.offer,overall(),age());persist();}
    render();window.scrollTo(0,0);
  }
  const lifeRender=render;
  render=function(){
    if(screen==="game"&&!state.match&&tab!=="inbox"&&tab!=="settings"&&state.life.retired&&!["hall","farewell","awards"].includes(tab==="life"?lifePage:"")){lifePage="farewell";tab="life";}
    lifeRender();
    if(screen==="menu"){
      if(menuHall)main.innerHTML=lifeUI.view(null,"hall",{history:readHall()});
      else main.insertAdjacentHTML("beforeend",`<section class="card life-links">${lifeUI.tile("hall")}</section>`);
      return;
    }
    if(screen!=="game"||state.match)return;
    if(tab==="life"){
      main.innerHTML=lifeUI.view(state,lifePage,lifeOptions());
      if(notice)main.insertAdjacentHTML("beforeend",`<p class="notice" role="status">${safe(notice)}</p>`);
    }else if(tab==="seasonbook"){
      const honors=state.life.personalAwards;
      if(honors.length)main.insertAdjacentHTML("beforeend",`<section class="card"><h2>Persönliche Auszeichnungen</h2><div class="life-honors">${honors.map(a=>`<article>${lifeUI.awardArt(a.award,a.context)}<span>${safe(a.name+" · "+a.context)}</span></article>`).join("")}</div>${button("Alle Auszeichnungen ansehen","life-open-awards","wide")}</section>`);
    }
  };
  const oldMatch=matchView;
  matchView=function(){
    const m=state.match,content=oldMatch();
    if(!m.life?.title||m.phase==="scene")return content;
    return `<div class="special-match-banner"><span aria-hidden="true"></span><strong>${safe(m.life.title)}</strong><small>${m.life.captain?"Kapitän · ":""}Leistungsdruck ${m.life.pressure}/10</small>${m.celebrationUntil>=m.minute?`<i class="special-goal" aria-hidden="true">TOR!</i>`:""}</div>`+content;
  };
  const oldActions=actions;
  actions=function(action){
    if(screen==="menu"){
      if(action==="life-open-hall"){menuHall=true;render();window.scrollTo(0,0);return;}
      if(action==="main-menu")menuHall=false;
      return oldActions(action);
    }
    if(screen!=="game"||state.match)return oldActions(action);
    const l=life.ensure(state);
    if(l.retired&&!/^(main-menu|life-(open-(hall|farewell|awards)|award-|ceremony-|back-))/.test(action))return;
    if(!action.startsWith("life-")){
      const result=oldActions(action);
      if(action==="talk-renew"&&state.offer)goLife("contract");
      if(action==="offer-decline"&&tab==="life"){notice="Angebot abgelehnt.";render();}
      return result;
    }
    const a=action.slice(5);
    if(a.startsWith("open-"))return goLife(a.slice(5));
    if(a.startsWith("back-")){
      tab=l.retired?"life":a.slice(5);if(l.retired)lifePage="farewell";
      notice="";render();window.scrollTo(0,0);return;
    }
    if(a.startsWith("season-")){
      const offer=validOffers().find(x=>x.id===Number(a.slice(7)));
      if(!offer)return;
      state.offer=life.F.offer(state,{...offer,type:state.freeAgent?"free":offer.type},overall(),age());
      persist();return goLife("contract");
    }
    const [item,choice]=a.split("~");
    let reply="";
    if(a.startsWith("advisor-"))reply=life.hire(state,Number(a.slice(8)));
    else if(a.startsWith("sponsor-")){
      const [id,renew]=a.slice(8).split("-");
      const response=life.F.signSponsor(state,Number(id),overall(),life.reporter(state),renew==="1");
      reply=response.error||"Sponsorenvertrag abgeschlossen.";
    }
    else if(a.startsWith("buy-"))reply=life.buy(state,a.slice(4));
    else if(a.startsWith("sell-"))reply=life.sell(state,a.slice(5));
    else if(a.startsWith("facility-"))reply=life.upgrade(state,a.slice(9));
    else if(a.startsWith("private-"))privateFilter=["Alle","Immobilien","Fahrzeuge","Luxus","Besitz"][Number(a.slice(8))]||"Alle";
    else if(a==="finance-more")financeLimit+=40;
    else if(a==="insurance"){l.insurance=!l.insurance;reply=l.insurance?"Versicherung aktiviert. Die erste Prämie wird zum Monatswechsel fällig.":"Versicherung gekündigt.";}
    else if(a.startsWith("rehab-"))reply=life.rehab(state,a.slice(6));
    else if(a==="comeback")reply=life.comeback(state);
    else if(a.startsWith("intensity-")&&["light","normal","intense"].includes(a.slice(10))){l.training=a.slice(10);reply="Trainingsintensität gespeichert.";}
    else if(a==="analyse"&&l.injury&&!state.training){state.training=true;life.change(state,{energy:6,lead:2,trust:1});reply="Spielanalyse abgeschlossen.";}
    else if(a.startsWith("team-"))reply=life.teamAction(state,a.slice(5),document.querySelector("#life-teammate")?.value);
    else if(a.startsWith("interview-"))reply=life.answerInterview(state,decodeURIComponent(item.slice(10)),Number(choice))?"Interview veröffentlicht.":"Dieses Interview ist abgeschlossen.";
    else if(a.startsWith("event-")){
      const effect=life.answerEvent(state,decodeURIComponent(item.slice(6)),Number(choice));
      if(!effect)return;
      reply="Deine Entscheidung wurde gespeichert.";
      if(effect.seek)makeOffer(true,"transfer");
      if(effect.contract&&state.offer||effect.sponsors||effect.medical){syncLifeSocial();persist();return goLife(effect.contract?"contract":effect.sponsors?"sponsors":"medical");}
      if(effect.renew){persist();return actions("talk-renew");}
      if(effect.interview){syncLifeSocial();persist();return goLife("press");}
    }
    else if(a.startsWith("award-")||a.startsWith("ceremony-")){
      const ceremony=a.startsWith("ceremony-"),id=decodeURIComponent(a.slice(ceremony?9:6));
      const award=l.awards[id];if(!award||ceremony&&!award.settled)return;
      lifeSelected=id;lifeAnimation=ceremony;
      if(ceremony)award.seen=true;
      window.scrollTo(0,0);
    }
    else if(a==="option"){
      const contract=life.F.contract(state);
      if(!contract||!contract.terms.option||!life.F.hasContract(state))return;
      const years=contract.terms.option;contract.end+=365*years;contract.terms.option=0;state.contractEnd=contract.end;
      life.emit(state,"club","Verlängerungsoption gezogen",state.name+" verlängert bei "+currentClub().name+" um "+years+" Jahr(e).");reply="Dein Vertrag wurde verlängert.";
    }
    else if(a==="farewell-plan"&&!state.freeAgent&&(state.matches||0)>=5){l.farewell={club:state.club,day:state.world.day};reply="Dein nächstes Ligaspiel wurde als Abschiedsspiel angekündigt.";life.emit(state,"club","Abschiedsspiel angekündigt",currentClub().name+" bereitet einen besonderen Spieltag für "+state.name+" vor.");}
    else if(a==="farewell-cancel"&&!l.farewell?.played){l.farewell=null;reply="Das Abschiedsspiel wurde abgesagt.";}
    else if(a==="retire-confirm")retireConfirm=true;
    else if(a==="retire-now"&&retireConfirm){
      const backup=structuredClone(l),previousOffer=state.offer;
      const summary=life.retire(state,overall(),market());
      if(!summary)return;
      if(!keepHall(summary)){state.life=backup;state.offer=previousOffer;reply="Die Hall of Fame konnte nicht gespeichert werden. Deine Karriere bleibt aktiv.";}
      else {retireConfirm=false;lifePage="farewell";}
    }
    else return;
    notice=reply;syncLifeSocial();persist();render();
  };
  document.addEventListener("submit",e=>{
    if(e.target.id!=="life-negotiate")return;
    e.preventDefault();
    if(screen!=="game"||state.match||!state.offer||state.life.retired)return;
    const terms=Object.fromEntries([...new FormData(e.target)].map(([key,value])=>[key,Number(value)]));
    const id="offer:"+offerKey(state.offer),reply=life.F.negotiate(state,state.offer,terms,overall(),age());
    notice=reply.message;
    if(reply.end){
      state.offer=false;
      I.finish(state,id,"expired",reply.message);
      if(I.state(state).returnId===id)returnToInbox(id,reply.message);
    }else{
      I.mark(state,id,false);
    }
    syncLifeSocial();persist();render();
  });
  document.addEventListener("change",e=>{
    if(e.target.id==="life-award-filter"&&screen==="game"){awardFilter=e.target.value;render();document.querySelector("#life-award-filter")?.focus({preventScroll:true});}
  });
  // Messages mirror the existing systems. The dispatcher remains the source of game actions.
  const I=StartelfInbox;
  const inboxUI=StartelfInboxUI(I,{safe,date:dateText,money:signedMoney,logo:id=>logoBadge(clubOf(id),"inbox-crest"),
    trainerPortrait:t=>lifeUI.art("advisors",(t.skill*3+t.tier)%18)});
  const inboxControls={filter:"inbox",category:"",query:"",sort:"new",limit:30,advanced:false};
  let inboxId="",inboxChoice=-1,inboxDepth=0,inboxReturnOnClose=false,inboxCareer=null,fixtureCache=null;
  const inboxDialog=document.querySelector("#startelf-inbox-dialog");
  const inboxItem=()=>screen==="game"?I.state(state).items[inboxId]:null;
  const inboxEvent=item=>item?.task==="event"&&state.life.events.find(e=>e.id===item.key);
  const inboxTrainer=()=>{const t=staffTerms.available(state);return t?{...t,name:staffName("trainer",t),label:STAFF_TIERS[t.tier].label,attribute:DEVELOPMENT_NAMES[t.skill]}:null;};
  const inboxSkills=()=>{
    if(state.training||state.energy<15||life.isInjured(state)||state.life.retired)return [];
    return DEVELOPMENT_NAMES.map((name,id)=>({name,id,boost:state.staff.trainer?.skill===id?state.staff.trainer.boost:0}))
      .filter(x=>!atAttributeCap(x.id));
  };
  const offerKey=o=>o.season?"season:"+o.origin+":"+o.season+":"+o.id+":"+o.expires:o.key;
  function inboxOffers(){
    const current=state.offer;
    if(current)life.F.offer(state,current,overall(),age());
    return [current,...validOffers()].filter(Boolean).filter((o,i,items)=>items.findIndex(other=>other&&offerKey(other)===offerKey(o))===i);
  }
  function inboxFixture(){
    const day=state.world.day,league=nextFixture(),signature=[state.life,state.club,day,state.caps,state.youthCaps,state.nationalChoice,life.isInjured(state),state.freeAgent,
      state.comp?.day,league?.day,league?.round].slice(1).join("|");
    if(fixtureCache?.career===state.life&&fixtureCache.signature===signature)return fixtureCache.fixture;
    const tournament=upcomingFixture();
    let fixture=null;
    if(tournament&&(!league||tournament.day<=league.day)){
      const nation=tournament.type==="nation",name=tournament.name||"Turnierspiel";
      fixture={id:tournament.id,day:tournament.day,nation,special:tournament.isFinal,
        title:nation?(tournament.age?"Einberufung zur U"+tournament.age:"Einberufung zur Nationalmannschaft"):tournament.isFinal?"Ein Finale steht an":name,
        body:nation?"Du stehst für "+name+" im Aufgebot.":name+" steht in deinem Spielkalender.",sender:nation?"Nationalverband":currentClub().name,action:"play-comp"};
    }else if(league){
      const role=selectedRole(league),special=life.situation(state,{fixture:league,club:state.club,rival:league.opponent}).title;
      fixture={id:[league.key,league.year,league.round,league.day,state.club].join(":"),day:league.day,special:!!special,title:special||"Dein nächster Spieltag",
        sender:currentClub().name,body:roleLabel(role)+" · Gegner "+clubOf(league.opponent).name,action:"play"};
    }
    fixtureCache={career:state.life,signature,fixture};
    return fixture;
  }
  function inboxPayments(){
    const day=state.world.day,now=new Date(day*86400000);
    const due=E.date(now.getUTCFullYear(),now.getUTCMonth()+2,1);
    const l=state.life,properties=Object.keys(l.properties).length,facilities=Object.keys(l.facilities).length;
    if(l.retired||due-day>5||!properties&&!facilities&&!l.insurance)return null;
    const items=[properties?"Besitz":null,facilities?"Trainingsanlagen":null,l.insurance?"Versicherung":null].filter(Boolean).join(", ");
    return {day:due,month:E.iso(due).slice(0,7),body:"Zum Monatswechsel werden laufende Kosten für "+items+" automatisch gebucht."};
  }
  function inboxContext(){
    const l=state.life,skills=inboxSkills();
    const sponsors=[];
    if(!l.retired){
      for(const entry of life.F.eligibleSponsors(state,overall())){
        if(!life.F.sponsorBlock(state,entry,overall(),false)){
          const previous=l.sponsors.findLast(x=>x.id===entry.id);
          sponsors.push({...entry,edition:previous?.key||"first",renew:false});
        }
      }
      for(const deal of l.sponsors.filter(x=>x.status==="renewal")){
        const entry=life.D.sponsors.find(x=>x.id===deal.id);
        if(entry&&!life.F.sponsorBlock(state,entry,overall(),true))sponsors.push({...entry,edition:deal.key,renew:true});
      }
    }
    return {club:currentClub().name,coach:E.people.coach(state.world,state.club)?.name||"Trainerteam",
      person:id=>E.people.person(state.world,id),month:E.iso(state.world.day).slice(0,7),payment:inboxPayments(),
      canTrain:skills.length>0,skills,trainer:inboxTrainer(),
      sponsors,teammates:!l.retired&&l.role>=6?E.people.squad(state.world,state.club).slice(0,8):[],offers:inboxOffers().map(o=>({...o,key:offerKey(o),club:clubOf(o.id).name})),
      fixture:l.retired?null:inboxFixture()};
  }
  function inboxSync(){
    let changed=staffTerms.update(state);
    if(I.sync(state,inboxContext(),life))changed=true;
    for(const n of state.news){
      if(!/Willkommen|vereinslos|Rückkehr|Leihe|Kader/.test(n.text))continue;
      changed=I.put(state,{id:"club-note:"+n.day+":"+E.hash(n.text),category:"team",title:n.text,body:"Nachricht aus deinem Vereinsumfeld.",created:n.day})||changed;
    }
    return changed;
  }
  const ib=(text,id,style="inbox-gold",disabled=false)=>inboxUI.bt(text,"inbox-run-"+id,style,disabled);
  function inboxActivity(m){
    if(!I.open(m))return m.key==="finance"?ib("Finanzen ansehen","finances","inbox-secondary"):"";
    const day=state.world.day;
    if(m.task==="training"){
      const skills=inboxSkills(),focus=skills.slice().sort((a,b)=>devValue(state,a.id)-devValue(state,b.id))[0];
      return inboxUI.training(skills,focus?.id);
    }
    if(m.task==="trainer"){
      const t=inboxTrainer();
      return inboxUI.trainer(state,t,staffTerms.block(state,t)||t&&atAttributeCap(t.skill)?"Verlängerung ist derzeit nicht möglich. "+(staffTerms.block(state,t)||"Das Attribut hat sein Maximum erreicht."):"");
    }
    if(m.task==="sponsor"){
      const sp=life.D.sponsors[m.key.id];
      return `<p>${safe(sp.group)} · ${sp.months} Monate · ${signedMoney(sp.month)} monatliche Grundvergütung</p>
        <div class="inbox-act-row">${ib(m.key.renew?"Verlängerung annehmen":"Angebot annehmen","sponsor")}${ib("Ablehnen","sponsor-decline","inbox-secondary")}</div>`;
    }
    if(m.task==="rehab")return `<div class="inbox-detail-options">${life.D.specialists.map(x=>`<div><div><strong>${safe(x.name)}</strong><small>${x.price?signedMoney(x.price):"Im Verein enthalten"}</small></div>${ib("Behandlung buchen","rehab-"+x.id,"inbox-gold",state.money<x.price)}</div>`).join("")}</div>`;
    if(m.task==="interview")return `<div class="inbox-detail-options">${life.D.answers.map(([label,quote],i)=>`<div><div><strong>${safe(label)}</strong><small>${safe(quote)}</small></div>${ib("Antworten","interview-"+i)}</div>`).join("")}</div>`;
    if(m.task==="team-session"){
      const peers=inboxContext().teammates,lead=state.life.role>=7;
      return `<label class="inbox-field">Mitspieler<select id="inbox-player">${peers.map(p=>`<option value="${safe(p.id)}">${safe(p.name)}</option>`).join("")}</select></label>
        <div class="inbox-act-row">${ib("Gemeinsame Aktivität","team-together")}${lead?ib("Mitspieler unterstützen","team-support","inbox-secondary")+ib("Mannschaft motivieren","team-motivate","inbox-secondary"):""}</div>`;
    }
    if(m.task==="award"){
      const award=state.life.awards[m.key];
      return ib(award?.settled?"Preisverleihung ansehen":"Nominierungen ansehen","award");
    }
    if(m.task==="club-contract"){
      return `<div class="inbox-act-row">${ib("Verlängerung anfragen","club-contract","inbox-gold",Boolean(state.offer)||day<state.nextTalk)}
        ${life.F.contract(state)?.terms.option?ib("Vertragsoption ziehen","club-option","inbox-secondary"):""}${ib("Vertragsdetails ansehen","contract-details","inbox-secondary")}</div>`;
    }
    if(m.task==="fixture")return ib("Zum Spiel","fixture");
    return "";
  }
  function inboxEnter(id,showList=true){
    const m=I.state(state).items[id];
    if(!m)return;
    if(showList&&tab!=="inbox"){tab="inbox";inboxControls.filter=m.archived?"archive":"inbox";inboxControls.category="";inboxControls.query="";}
    inboxId=id;inboxChoice=-1;inboxReturnOnClose=false;
    I.mark(state,id);persist();render();
  }
  function shutInbox(){
    const m=inboxItem(),e=inboxEvent(m);
    if(e?.answer===null&&I.important.has(e.type))return;
    if(e?.answer===null)e.presented=true;
    if(inboxReturnOnClose)tab="inbox";
    inboxReturnOnClose=false;inboxId="";inboxChoice=-1;
    if(inboxDialog.open)inboxDialog.close();
    persist();render();
    if(m&&!inboxDialog.open){
      const trigger=[...main.querySelectorAll(".inbox-message-link")].find(el=>el.dataset.action==="inbox-open-"+encodeURIComponent(m.id));
      (trigger||main.querySelector(".inbox-filters [aria-pressed=true]"))?.focus({preventScroll:true});
    }
  }
  function drawInboxDialog(){
    const isPlaying=screen!=="game"||!!state.match;
    if(isPlaying){
      if(inboxDialog.open)inboxDialog.close();
      document.body.classList.remove("inbox-dialog-open");
      return;
    }
    const nextEvent=!inboxId&&I.nextEvent(state);
    const automatic=nextEvent&&(!I.state(state).returnId||I.important.has(nextEvent.type))?nextEvent:null;
    if(automatic){
      inboxId="event:"+automatic.id;inboxChoice=-1;inboxReturnOnClose=false;
      if(I.mark(state,inboxId))persist();
    }
    const item=inboxItem();
    if(!item){
      if(inboxDialog.open)inboxDialog.close();
      document.body.classList.remove("inbox-dialog-open");
      return;
    }
    const priorTop=inboxDialog.scrollTop;
    const wasOpen=inboxDialog.open,priorId=inboxDialog.dataset.id;
    const e=inboxEvent(item);
    const model=e&&life.D.events.find(x=>x.id===e.type);
    const archivedEvent=item.category==="event"&&item.status==="done";
    const scene=model||archivedEvent;
    inboxDialog.classList.toggle("career-decision",!!scene);
    inboxDialog.dataset.id=item.id;
    inboxDialog.setAttribute("aria-label",item.title);
    if(scene){
      const choices=model?.choices||[];
      inboxDialog.innerHTML=inboxUI.scene(item,e||{answer:-1},choices,inboxChoice,
        e&&e.answer===null?choices.map((_,i)=>life.eventPreview(state,e,i)):[],
        e?.result||item.result,e&&I.important.has(e.type));
    }else{
      inboxDialog.innerHTML=`<div class="inbox-detail-shell"><div class="inbox-detail-top"><strong>Posteingang</strong>${inboxUI.bt("Schließen","inbox-close","inbox-close")}</div>
        ${inboxUI.details(state,item,{activity:inboxActivity(item)})}</div>`;
    }
    if(!wasOpen)inboxDialog.showModal();
    document.body.classList.add("inbox-dialog-open");
    if(wasOpen&&priorId===item.id)inboxDialog.scrollTop=priorTop;
    else inboxDialog.scrollTop=0;
  }
  function returnToInbox(id,note=""){
    const box=I.state(state);
    box.returnId=null;tab="inbox";inboxId=id;inboxChoice=-1;
    if(note&&box.items[id])box.items[id].note=note;
    persist();
  }
  function inboxNavigate(id,callback){
    I.state(state).returnId=id;inboxId="";inboxChoice=-1;
    callback();persist();
  }
  function chooseEvent(m){
    const e=inboxEvent(m);
    if(!e||!Number.isInteger(inboxChoice)||e.answer!==null)return;
    inboxDepth++;
    try{
      const answer=life.answerEvent(state,e.id,inboxChoice);
      if(!answer)return;
      if(answer.seek){
        const previous=state.offer;
        makeOffer(true,"transfer");
        if(!previous&&state.offer)e.result.reaction+=" Ein konkretes Angebot ist eingegangen.";
        else if(!state.offer)e.result.reaction+=" Zurzeit liegt kein passendes Angebot vor.";
      }
      if(answer.renew&&!state.offer&&!state.freeAgent){
        actionsBeforeInbox("talk-renew");
        if(state.offer)e.result.reaction+=" Der Verein hat dir ein Angebot vorgelegt.";
      }
      for(const [key,dest,label] of [["contract","contract","Vertragsangebot prüfen"],["sponsors","sponsors","Sponsoren ansehen"],["medical","medical","Medizinische Optionen"],["interview","press","Interview ansehen"]]){
        if(answer[key])e.result.destination={page:dest,label};
      }
      if(answer.renew&&state.offer)e.result.destination={page:"contract",label:"Verlängerung ansehen"};
      e.presented=true;
      I.finish(state,m.id,"done",e.result.choice);m.result=e.result;
      syncLifeSocial();persist();tab="inbox";
      inboxReturnOnClose=true;inboxDialog.scrollTop=0;
    }finally{inboxDepth--;}
    render();
  }
  function performInbox(m,request){
    if(!m||state.match||m.archived)return;
    if(request==="finances"){inboxNavigate(m.id,()=>goLife("finance"));render();return;}
    if(!I.open(m)||state.life.retired&&request!=="award")return;
    const id=m.id,d=state.world.day,beforeMoney=state.money;
    let result="",done=false;
    inboxDepth++;
    try{
      if(request==="trainer"&&m.task==="trainer"){
        const offer=inboxTrainer();
        const renewal=offer&&!atAttributeCap(offer.skill)?staffTerms.renew(state,m.key):{error:"Dieses Attribut hat bereits das Maximum erreicht."};
        done=!!renewal.next;result=renewal.error||"Verlängerung gebucht. Start am "+dateText(renewal.next.start)+".";
      }else if(request==="waive"&&m.task==="trainer"){
        if(staffTerms.waive(state,m.key)){I.finish(state,id,"declined","Das Paket läuft wie vereinbart aus.");result="Das Paket läuft wie vereinbart aus.";}
      }else if(request==="trainers"&&m.task==="trainer"){
        const offer=inboxTrainer();if(offer)staffFocus=String(offer.skill);
        inboxNavigate(id,()=>actionsBeforeInbox("open-staff"));
      }else if(request.startsWith("train-")&&m.task==="training"&&inboxSkills().some(s=>request==="train-"+s.id)){
        actionsBeforeInbox(request);done=state.training;result=notice;
      }else if(request.startsWith("rehab-")&&m.task==="rehab"&&life.D.specialists.some(x=>x.id===request.slice(6))){
        result=life.rehab(state,request.slice(6));done=state.life.rehabDay===d;
      }else if(request==="sponsor-decline"&&m.task==="sponsor"){
        I.finish(state,id,"declined","Du hast das Sponsorenangebot abgelehnt.");result="Angebot abgelehnt.";
      }else if(request==="sponsor"&&m.task==="sponsor"&&inboxContext().sponsors.some(x=>x.id===m.key.id&&x.renew===m.key.renew)){
        const response=life.F.signSponsor(state,m.key.id,overall(),life.reporter(state),m.key.renew);
        done=!!response.ok;result=response.error||"Sponsorenvertrag abgeschlossen.";
      }else if(request.startsWith("interview-")&&m.task==="interview"){
        done=life.answerInterview(state,m.key,Number(request.slice(10)));result=done?"Interview veröffentlicht.":"Dieses Interview ist abgeschlossen.";
      }else if(["offer-accept","offer-decline","offer-negotiate"].includes(request)&&m.task==="offer"){
        const offer=inboxOffers().find(o=>offerKey(o)===m.key);
        if(!offer||offer.expires<d)return;
        if(request==="offer-decline"){
          if(state.offer&&offerKey(state.offer)===m.key)actionsBeforeInbox("offer-decline");
          else if(state.seasonBook)state.seasonBook.offers=state.seasonBook.offers.filter(o=>offerKey(o)!==m.key);
          I.finish(state,id,"declined","Vertragsangebot abgelehnt.");result="Vertragsangebot abgelehnt.";
        }else if(request==="offer-negotiate"){
          state.offer=life.F.offer(state,{...offer},overall(),age());
          inboxNavigate(id,()=>goLife("contract"));
        }else{
          state.offer=life.F.offer(state,{...offer},overall(),age());
          actionsBeforeInbox("offer-accept");
          done=!state.offer;
          if(done&&state.seasonBook)state.seasonBook.offers=state.seasonBook.offers.filter(o=>offerKey(o)!==m.key);
          result=done?"Vertrag unterschrieben.":notice;
        }
      }else if(request==="club-contract"&&m.task==="club-contract"){
        if(!state.offer&&d>=state.nextTalk){actionsBeforeInbox("talk-renew");done=!!state.offer;result=done?"Der Verein hat dir ein Verlängerungsangebot geschickt.":"Der Verein möchte mit der Verlängerung noch abwarten.";}
        tab="inbox";
      }else if(request==="club-option"&&m.task==="club-contract"){
        const before=state.contractEnd;actionsBeforeInbox("life-option");done=state.contractEnd>before;result=notice;
      }else if(request==="contract-details"&&m.task==="club-contract"){
        inboxNavigate(id,()=>goLife("contract"));
      }else if(request==="fixture"&&m.task==="fixture"){
        const fixture=inboxFixture();
        if(fixture?.id!==m.key||I.nextEvent(state)&&I.important.has(I.nextEvent(state).type))return;
        inboxNavigate(id,()=>actionsBeforeInbox(fixture.action));
        if(!state.match){returnToInbox(id,notice);result=notice;}
      }else if(request.startsWith("team-")&&m.task==="team-session"&&inboxContext().teammates.length){
        const person=document.querySelector("#inbox-player")?.value;
        result=life.teamAction(state,request.slice(5),person);done=state.life.teamActionDay===d;
      }else if(request==="award"&&m.task==="award"){
        const award=state.life.awards[m.key];
        if(!award)return;
        inboxNavigate(id,()=>{goLife("awards");actionsBeforeInbox("life-"+(award.settled?"ceremony":"award")+"-"+encodeURIComponent(m.key));});
        done=award.seen;result=done?"Die Preisverleihung wurde angesehen.":"Die Nominierungen stehen fest.";
      }else return;
      if(done){
        I.finish(state,id,"done",result);
        if(beforeMoney!==state.money&&m.task==="trainer")m.note=result+" Kontostand "+signedMoney(state.money)+".";
      }else if(result)m.note=result;
      syncLifeSocial();persist();
      if(inboxId===id){tab="inbox";inboxReturnOnClose=true;}
    }finally{inboxDepth--;}
    render();
  }
  const actionsBeforeInbox=actions,renderBeforeInbox=render;
  actions=function(action){
    if(!inboxDepth&&((screen==="game"&&!state.match)||screen==="menu")){
      if(action==="match-settings"||action==="match-settings-close"){
        const show=action==="match-settings";
        if(screen==="game")tab=show?"settings":"more";
        else frontSettings=show;
        render();window.scrollTo(0,0);return;
      }
      if(action==="main-menu")frontSettings=false;
    }
    if(inboxDepth||screen!=="game"||state.match&&action!=="leave")return actionsBeforeInbox(action);
    if(action.startsWith("inbox-")){
      const a=action.slice(6),m=inboxItem();
      if(a.startsWith("open-"))return inboxEnter(decodeURIComponent(a.slice(5)));
      if(a.startsWith("filter-")){
        inboxControls.filter=a.slice(7);inboxControls.limit=30;
        if(["read","archive"].includes(inboxControls.filter))inboxControls.advanced=true;
      }
      else if(a==="read-all"){
        I.markAll(state);
        Object.assign(inboxControls,{filter:"inbox",category:"",query:"",sort:"new",limit:30,advanced:false});
      }
      else if(a==="more")inboxControls.limit+=30;
      else if(a==="close")return shutInbox();
      else if(a==="return"){const id=I.state(state).returnId;if(id)returnToInbox(id);}
      else if(a.startsWith("archive-")){
        const id=decodeURIComponent(a.slice(8)),row=I.state(state).items[id];
        if(row&&I.archive(state,id,!row.archived))inboxId="";
      }else if(a.startsWith("unread-")){
        const id=decodeURIComponent(a.slice(7));I.mark(state,id,false);inboxId="";
      }else if(a.startsWith("choice-")){
        inboxChoice=Number(a.slice(7));render();
        inboxDialog.querySelector('[data-action="inbox-choice-'+inboxChoice+'"]')?.focus({preventScroll:true});return;
      }else if(a==="confirm")return chooseEvent(m);
      else if(a==="event-next"){
        const next=inboxEvent(m)?.result?.destination||m?.result?.destination;if(!next)return;
        if(next.page==="press")goLife("press");
        else inboxNavigate(m.id,()=>goLife(next.page));
      }else if(a.startsWith("run-"))return performInbox(m,a.slice(4));
      else return;
      persist();render();return;
    }
    if(action.startsWith("life-event-")){
      const id=decodeURIComponent(action.slice("life-event-".length).split("~")[0]);
      const event=state.life.events.find(x=>x.id===id);
      if(!event)return;
      const item=I.eventEntry(state,event,life.D,inboxContext());
      if(item){I.put(state,item);return inboxEnter(item.id);}
    }
    const link=I.state(state).returnId,beforeMatch=state.match,offer=state.offer&&offerKey(state.offer);
    const startsTime=/^(play|play-comp|calendar-next|next-season|trial)$/.test(action);
    const e=startsTime&&!beforeMatch&&I.nextEvent(state);
    if(e&&I.important.has(e.type)){render();return;}
    const rehabBefore=state.life.rehabDay,activityBefore=state.life.teamActionDay;
    const sponsor=action.startsWith("life-sponsor-")?Number(action.split("-")[2]):null;
    const oldSponsor=sponsor===null?null:state.life.sponsors.findLast(x=>x.id===sponsor)?.key;
    const morningTrainer=action.startsWith("hire-staff-")?inboxTrainer():null;
    const seasonOffer=/^seasonoffer-(accept|decline)-/.test(action)?validOffers().find(o=>o.id===Number(action.split("-").at(-1))):null;
    let outcome;
    inboxDepth++;
    try{
      outcome=actionsBeforeInbox(action);
      if(screen==="game"){
        const box=I.state(state);
        if(offer&&!state.offer&&["offer-accept","offer-decline"].includes(action))I.finish(state,"offer:"+offer,action==="offer-accept"?"done":"declined",action==="offer-accept"?"Vertrag unterschrieben.":"Angebot abgelehnt.");
        if(action.startsWith("life-rehab-")&&state.life.rehabDay!==rehabBefore)
          for(const id of box.active.filter(x=>x.startsWith("rehab:")))I.finish(state,id,"done",notice);
        if(action.startsWith("life-team-")&&state.life.teamActionDay!==activityBefore)
          I.finish(state,"team-session:"+state.world.day,"done",notice);
        if(sponsor!==null&&state.life.sponsors.findLast(x=>x.id===sponsor)?.key!==oldSponsor)
          for(const id of box.active.filter(x=>x.startsWith("sponsor-offer:"+sponsor+":")))I.finish(state,id,"done",notice);
        if(morningTrainer&&state.staff.trainer?.tier===morningTrainer.tier&&state.staff.trainer?.skill===morningTrainer.skill&&state.staff.trainer.uid!==morningTrainer.uid)
          I.finish(state,"trainer:"+morningTrainer.uid,"done","Personal Trainer erneut gebucht.");
        if(seasonOffer&&!validOffers().some(o=>offerKey(o)===offerKey(seasonOffer)))
          I.finish(state,"offer:"+offerKey(seasonOffer),action.startsWith("seasonoffer-accept-")?"done":"declined",notice);
        if(link&&beforeMatch&&!state.match&&action==="leave"){
          I.finish(state,link,"done","Der Spieltag wurde abgeschlossen.");returnToInbox(link);
        }else if(link&&["offer-accept","offer-decline","staff-back"].includes(action)&&!state.match){
          if(["offer-accept","offer-decline"].includes(action))I.finish(state,link,action==="offer-accept"?"done":"declined",notice);
          returnToInbox(link);
        }
      }
    }finally{inboxDepth--;}
    render();return outcome;
  };
  render=function(){
    if(inboxDepth)return;
    if(screen==="game"&&inboxCareer!==state.life){
      inboxCareer=state.life;inboxId="";inboxChoice=-1;fixtureCache=null;
      Object.assign(inboxControls,{filter:"inbox",category:"",query:"",sort:"new",limit:30,advanced:false});
    }
    if(screen==="game"&&!state.match&&inboxSync())persist();
    renderBeforeInbox();
    if(screen==="game"&&state.match?.done)animateMatchRating();
    if(screen==="menu"){
      if(frontSettings)main.innerHTML=presentationSettings(false);
      else if(!menuHall)main.insertAdjacentHTML("beforeend",`<section class="card life-links section-links">${settingsLink()}</section>`);
    }
    if(screen==="game"&&!state.match&&tab==="settings")main.innerHTML=presentationSettings(true);
    const match=screen==="game"&&state.match&&!state.match.done?state.match:null;
    if(match){
      const weather=matchConditions(match);
      StartelfMatchAudio.ambience({...weather,attendance:match.environment.occupancy});
    }else{
      stopPitch?.();
      StartelfMatchAudio.ambience(null);
    }
    const inInbox=screen==="game"&&!state.match&&tab==="inbox";
    document.body.classList.toggle("inbox-screen",inInbox);
    if(inInbox)main.innerHTML=inboxUI.listing(state,inboxControls);
    if(screen==="game"&&!state.match&&!inInbox&&tab!=="staff"&&I.state(state).returnId){
      main.insertAdjacentHTML("afterbegin",`<div class="inbox-return-bar">${inboxUI.bt("Zurück zum Posteingang","inbox-return","inbox-secondary")}</div>`);
    }
    drawInboxDialog();
  };
  document.addEventListener("input",e=>{
    if(e.target.type==="range"&&e.target.form?.id==="match-settings-form"){
      e.target.form.querySelector('output[for="'+e.target.id+'"]').textContent=e.target.value+" %";
    }
  });
  document.addEventListener("submit",e=>{
    if(e.target.id!=="match-settings-form")return;
    e.preventDefault();
    const saved=StartelfMatchEnvironment.save(Object.fromEntries(new FormData(e.target)));
    StartelfMatchAudio.volume();
    document.querySelector("#match-settings-status").textContent=saved?"Einstellungen gespeichert.":"Einstellungen konnten nicht gespeichert werden.";
  });
  nav.addEventListener("click",e=>{
    const key=e.target.closest("[data-tab]")?.dataset.tab;
    if(key==="world"){worldMode="overview";worldPerson=worldClub=null;}
    if(key==="training")developmentView="overview";
    if(key==="inbox"){
      Object.assign(inboxControls,{filter:"inbox",category:"",query:"",sort:"new",limit:30,advanced:false});
    }
  });
  document.addEventListener("toggle",e=>{
    if(e.target.id==="inbox-filters-more"&&e.target.isConnected)inboxControls.advanced=e.target.open;
  },true);
  document.addEventListener("change",e=>{
    const field={"inbox-category":"category","inbox-order":"sort"}[e.target.id];
    if(!field||screen!=="game"||tab!=="inbox")return;
    inboxControls[field]=e.target.value;inboxControls.limit=30;inboxControls.advanced=true;
    render();
    document.getElementById(e.target.id)?.focus({preventScroll:true});
  });
  document.addEventListener("input",e=>{
    if(e.target.id!=="inbox-search"||screen!=="game")return;
    inboxControls.query=e.target.value;inboxControls.limit=30;
    document.querySelector("#inbox-messages").innerHTML=inboxUI.rows(I.list(state,inboxControls),state.world.day,inboxControls.limit);
  });
  inboxDialog.addEventListener("cancel",e=>{e.preventDefault();shutInbox();});
  const trainer=StartelfTrainerUI({E,C,main,nav,safe,date:dateText,logo:logoBadge,portrait:playerPortrait,trophy:trophyImage,kits:kitsFor,
    leave:()=>{screen="menu";render();},refresh:()=>window.STARTELF_UPDATE_UI?.refresh()});
  const playerActions=actions;
  actions=function(action){
    if(action==="trainer-menu"&&screen==="menu"){screen="trainer";trainer.enter();return;}
    if(screen!=="trainer")playerActions(action);
  };
  window.STARTELF_RELEASE="5.0.1";
  window.STARTELF_UPDATE_CONTEXT=()=>screen==="trainer"?{busy:trainer.busy(),scene:false,creating:false}:({busy:inboxDialog.open||screen==="creator"||(screen==="game"&&!!state.match&&(!state.match.done||state.match.finalResult?.won&&!state.match.finalCelebrationSeen)),scene:screen==="game"&&state.match?.phase==="scene",creating:screen==="creator"});
  window.STARTELF_PREPARE_UPDATE=async()=>{
    if(window.STARTELF_UPDATE_CONTEXT().busy)return false;
    return screen==="trainer"?trainer.persist():screen==="game"?persist():true;
  };
  const renderBeforeUpdates=render;
  render=function(){if(screen==="trainer"){trainer.render();return;}renderBeforeUpdates();window.STARTELF_UPDATE_UI?.refresh();};
  render();
})();
