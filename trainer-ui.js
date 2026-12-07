/* Trainer interface. Forms call the career model and never mutate the player career. */
"use strict";
globalThis.StartelfTrainerUI=({E,C,main,nav,safe,date,logo,portrait,trophy,kits,leave,refresh})=>{
  const T=StartelfTrainerCareer(E,C),{M,F,I,market:K}=T,S=StartelfCareerStorage;
  const cash=new Intl.NumberFormat("de-AT",{style:"currency",currency:"EUR",maximumFractionDigits:0});
  const euro=n=>cash.format(n||0),rating=n=>Math.round(n??0),day=s=>T.day(s);
  const q=(sel)=>main.querySelector(sel);
  const navItems=[["home","Zentrale","nav-career"],["team","Mannschaft","nav-training"],["inbox","Posteingang","nav-inbox"],
    ["market","Transfers","more-club"],["world","Fußballwelt","nav-world"],["more","Mehr","nav-more"]];
  const appearances=[
    ["#ddb38e","#3c2b21","#725239","scheitel"],["#996747","#1f2421","#6c8150","buzz"],
    ["#ecc6a0","#d6b36f","#537a9d","kurz"],["#b67e53","#297023","#725239","locken"],
    ["#ddb38e","#a95c32","#537a9d","buzz"],["#996747","#1f2421","#78573e","locken"],
  ];
  const countries=[...new Set([...Object.values(C.nations).map(x=>x.name),...Object.values(E.specs).map(x=>x.country).filter(x=>x!=="Altspielstand")])].sort((a,b)=>a.localeCompare(b,"de"));
  const poolTypes=[
    ["Junger Mittelstürmer",{role:"ST",age:22,potential:77,sort:"potential"}],
    ["Erfahrener Innenverteidiger",{role:"CB",minAge:27,rating:57,form:55}],
    ["Günstiger Ersatzspieler",{value:1000000,sort:"value"}],
    ["Vertragsloser Torhüter",{role:"GK",available:"free"}],
    ["Schneller Flügelspieler",{role:"RW",attribute:"pace",attributeFloor:73}],["Kreativer Mittelfeldspieler",{role:"AM",attribute:"creativity",attributeFloor:68}],
    ["Zukünftiger Weltklassespieler",{age:21,potential:87,sort:"potential"}],
  ];
  let visible=false,s=null,view="saves",pane="",dialog=null,status="",busy=false,timer=0,stopReplay=null,saveIssue=false;
  let saveQueue=Promise.resolve(true),storeRevision=0;
  let saves=[],query={},inboxFilter="inbox",leagueKey="",pickedCup="",filterLimit=16;
  const btn=(text,cmd,id="",cls="",disabled=false)=>`<button type="button" class="${cls}" data-trainer="${safe(cmd)}" data-id="${safe(String(id))}"${disabled?" disabled":""}>${safe(text)}</button>`;
  const opts=(rows,value)=>rows.map(([key,name])=>`<option value="${safe(String(key))}"${String(value)===String(key)?" selected":""}>${safe(name)}</option>`).join("");
  const enumOpts=(rows,value)=>opts(rows.map((x,i)=>[i,x]),value);
  const sections=(rows,val)=>`<div class="trainer-pills">${rows.map(([key,name])=>btn(name,"pane",key,val===key?"current":"")).join("")}</div>`;
  const panel=(name,body,cls="")=>`<section class="card trainer-card ${cls}">${name?"<h2>"+safe(name)+"</h2>":""}${body}</section>`;
  const head=(title,desc="")=>`<header class="trainer-title"><h1>${safe(title)}</h1>${desc?"<p>"+safe(desc)+"</p>":""}</header>`;
  const stat=(l,v)=>`<div class="trainer-metric"><small>${safe(l)}</small><b>${safe(String(v))}</b></div>`;
  const meter=(l,v)=>`<div class="trainer-meter"><span>${safe(l)}</span><meter min="0" max="99" value="${rating(v)}">${rating(v)}</meter><strong>${rating(v)}</strong></div>`;
  const empty=x=>`<p class="trainer-empty">${safe(x)}</p>`;
  const objectName=id=>T.label(s,id)||"Ohne Verein";
  const crest=(id,cls="")=>{
    const data=T.info(s,id);
    if(!data)return "";
    if(typeof id==="string"&&id.startsWith("n:"))return `<span class="trainer-flag ${cls}" aria-hidden="true">${safe(data.code||id.slice(2))}</span>`;
    return logo(data,"trainer-crest "+cls,true);
  };
  const showClub=id=>`<span class="trainer-club">${crest(id)}<b>${safe(objectName(id))}</b></span>`;
  const select=(name,label,items,val)=>`<label>${safe(label)}<select name="${name}">${opts(items,val)}</select></label>`;
  const number=(name,label,value,min=0,max=1000000000)=>`<label>${safe(label)}<input type="number" name="${name}" min="${min}" max="${max}" step="1" value="${Math.max(min,Math.round(value||0))}" required></label>`;
  function face(p,cls=""){
    const seed=E.hash(p.id||p.name),[skin,hair,eyes,hairstyle]=appearances[seed%6];
    return portrait({first:p.name,last:"",skin,hair,eyes,hairstyle,portraitSeed:seed,number:seed%98+1},p.age||22,
      E.teams[p.club], "trainer-face "+cls);
  }
  function ownFace(c=s,cls=""){
    const [skin,hair,eyes,hairstyle]=appearances[c.portrait||0];
    return portrait({first:c.first,last:c.last,skin,hair,eyes,hairstyle,portraitSeed:E.hash(c.name+c.portrait)},
      c.birth?+E.iso(day(c)).slice(0,4)-+E.iso(c.birth).slice(0,4):+c.age||36,c.club==null?null:E.teams[c.club],"trainer-face "+cls);
  }
  function persist(){
    if(!s)return Promise.resolve(true);
    const state=s,revision=++storeRevision;
    saveQueue=saveQueue.catch(()=>false).then(async()=>{
      if(revision!==storeRevision)return true;
      try{await S.saveTrainer(state);saveIssue=false;return true;}
      catch{saveIssue=true;if(visible)q("#trainer-save-error")?.removeAttribute("hidden");return false;}
    });
    return saveQueue;
  }
  function records(){
    if(!saves.length)return empty("Auf diesem Gerät ist noch keine Trainerkarriere gespeichert.");
    return saves.map(x=>`<div class="trainer-row"><div><strong>${safe(x.name)}</strong><small>${safe(x.retired?"Karriere beendet":x.club!=null?E.teams[x.club]?.name??"Verein":x.nation?C.nations[x.nation]?.name??"Nationalteam":"Vereinslos")} · ${date(x.day)} · ${x.matches} Spiele</small></div>
      ${btn(x.retired?"Archiv öffnen":"Fortsetzen","load",x.id,"compact")}</div>`).join("");
  }
  function startPage(){
    return `<header class="trainer-cover trainer-cover-coach"><h1>Trainerkarriere</h1><p>Eine Mannschaft aufbauen, am Spieltag eingreifen und dir einen Namen machen.</p>
      ${btn("Neuen Trainer erstellen","create","","primary")}</header>`+
      panel("Gespeicherte Trainerkarrieren",records())+btn("Zum STARTELF-Hauptmenü","leave","","wide");
  }
  function creator(){
    return head("Trainer erstellen")+`<form data-trainer-form="creator" class="stack">
      ${panel("Profil",`<div class="trainer-profile" id="trainer-creator-face">${ownFace({name:"Trainer",portrait:0,age:36},"portrait-large")}</div>
      <div class="trainer-grid"><label>Vorname<input name="first" autocomplete="given-name" required maxlength="24"></label>
      <label>Nachname<input name="last" autocomplete="family-name" required maxlength="28"></label>
      ${select("nationality","Nationalität",countries.map(x=>[x,x]),"Österreich")}${number("age","Alter",36,20,73)}
      ${select("portrait","Profilbild",appearances.map((_,i)=>[i,"Porträt "+(i+1)]),0)}
      ${select("formation","Bevorzugte Formation",Object.keys(F.formations).map(x=>[x,x]),"4-3-3")}
      ${select("style","Bevorzugter Spielstil",M.labels.style.map((x,i)=>[i,x]),0)}
      ${select("experience","Bisherige Erfahrung",T.experience.map(([name,rep],i)=>[i,name+" · Reputation "+rep]),0)}</div>
      <label class="trainer-check"><input type="checkbox" name="free"> Vereinslos beginnen</label>`)}
      <button class="primary wide" type="submit">Trainerkarriere starten</button>
      ${btn("Zurück","saves","","wide")}</form>`;
  }
  const lastResults=(club=s.club,nation=s.nation,limit=5)=>s.results.filter(x=>club!=null?x.club===club:x.nation===nation).slice(0,limit);
  function streak(rows){
    return rows.length?`<div class="trainer-form">${rows.map(x=>`<span class="${x.g>x.ga?"win":x.g<x.ga?"loss":"draw"}" title="${safe(objectName(x.opponent))}">${x.g} : ${x.ga}</span>`).join("")}</div>`:empty("Noch keine Spiele absolviert.");
  }
  function upcoming(f){
    if(!f)return panel("Kalender",empty("Derzeit steht kein Spiel an."));
    return panel("Nächstes Spiel",`<div class="trainer-fixture">${showClub(f.home)}<strong class="trainer-versus">VS</strong>${showClub(f.away)}</div>
      <p class="trainer-caption">${safe(f.name)} · ${date(f.day)}${f.isFinal?" · Finale":""}</p>`);
  }
  function dashboard(){
    const id=s.nation??s.club,has=id!=null,f=has?T.latest(s):null,fin=K.finances(s),objective=s.objective;
    const needed=I.count(s),damaged=has?T.roster(s).filter(x=>x.available===false).length:0;
    return `<header class="trainer-cover trainer-cover-coach"><div class="trainer-overline">Trainerzentrale · ${date(day(s))}</div>
      <h1>${safe(has?objectName(id):s.name)}</h1><p>${safe(T.licenses[s.license])} · Reputation ${rating(s.reputation)}${has&&s.club!=null?" · Tabellenplatz "+T.tableRank(s,s.club):""}</p>
      ${btn(s.match&&!s.match.settled?"Zum Spieltag":f&&f.day<=day(s)+1?"Nächstes Spiel":"Weiter","go","","primary")}
      ${has?btn("Bis zu 3 Spiele simulieren","bulk","","trainer-quiet"):""}
      ${!has?btn("Trainerbörse","view","jobs","trainer-quiet"):""}</header>`+
      (has?upcoming(f):panel("Trainerbörse",`<p>${s.offers.length} aktuelle Angebote</p>${btn("Stellen und Angebote ansehen","view","jobs","wide")}`))+
      (has?panel("Vereinsstatus",`<div class="trainer-meters">${meter("Vereinsführung",s.board)}${meter("Mannschaftsmoral",s.moral)}${meter("Fans",s.fans)}</div>
      <div class="trainer-metrics">${stat("Aufgaben",needed)}${stat("Verletzt / gesperrt",damaged)}${fin?stat("Transferbudget",euro(fin.transfer))+stat("Gehaltsbudget / Woche",euro(fin.salary)):""}</div>`):"")+
      (objective?panel("Saisonziele",`<div class="trainer-row"><div><strong>${safe(objective.title)}</strong><small>Vorgabe · Platz ${objective.rank} oder besser. ${safe(objective.extra)}.</small></div><b>${T.tableRank(s,s.club)}.</b></div>`):"")+
      (has?panel("Letzte fünf Ergebnisse",streak(lastResults())):"");
  }
  function playerRow(p,{control="profile",cls="",caption="",side=""}={}){
    return `<div class="trainer-player ${cls}">${face(p)}<div><strong>${safe(p.name)}</strong><small>${safe(caption||[p.role,p.age? p.age+" J.":null,p.origin].filter(Boolean).join(" · "))}</small></div>
      <strong class="trainer-ovr">${rating(p.rating)}</strong>${side}${control?btn("Profil","player",p.id,"compact"):""}</div>`;
  }
  function positionRows(formation){
    const rows=[1,...formation.split("-").map(Number)],roles=F.formations[formation];
    let start=0;
    return rows.map(n=>{const out=roles.slice(start,start+n).map((role,i)=>[role,start+i]);start+=n;return out;}).reverse();
  }
  const roleName=role=>F.roles[role]?.[1]||role;
  const fitText=["Hauptposition","Nebenposition","Ähnliche Position","Positionsfremd"];
  const readiness=p=>"Fitness "+rating(p.fitness)+" % · Form "+rating(p.form);
  const proposed=(title,body)=>`<section class="trainer-proposals"><h3>${safe(title)}</h3>${body}</section>`;
  function teamPlan(){
    const form=s.tactics.formation,preview=s.match?.phase==="preview"?s.match:null;
    const pool=preview?.sides[preview.own].pool??T.roster(s),rotate=s.rotation&&!preview?.fixture.isFinal;
    return {form,pool,rotate,xi:M.order(pool,form,s.formationSelection[form]||[],rotate,s.tactics.style)};
  }
  function syncPreview(){
    M.updatePreview(s.match,s.tactics,s.formationSelection[s.tactics.formation]||[],s.rotation);
  }
  function formationPitch(form,xi,{live=false,selected=null}={}){
    return `<div class="trainer-lineup${live?" trainer-lineup-live":""}">${positionRows(form).map(row=>`<div class="trainer-lineup-row" style="--places:${row.length}">${row.map(([role,index])=>{
      const p=xi[index],fit=p?M.compatibility(p,role):0;
      const action=live?"sub-out":"slot",id=live?p?.id??"":index;
      const title=p?p.name+" · "+roleName(role)+" · "+readiness(p):roleName(role)+" · frei";
      return `<button type="button"${!live&&p?' draggable="true"':""} data-trainer="${action}" data-id="${safe(id)}"
        aria-label="${safe(title)}" aria-pressed="${live&&selected===id}"${live&&!p?" disabled":""} class="trainer-slot${fit>8?" out-of-role":""}${live&&p&&p.fitness<66?" tired":""}">
        ${p?face(p):""}<strong>${safe(p?p.name.split(" ").at(-1):role)}</strong><small>${role}${p?" · "+rating(p.rating):""}</small>
        ${p?`<span aria-label="Fitness und Form">${rating(p.fitness)}% · ${rating(p.form)}</span>`:""}</button>`;
    }).join("")}</div>`).join("")}</div>`;
  }
  function lineup(plan){
    const {form,xi}=plan;
    return panel("",`<div class="trainer-actions">${btn("Beste Startelf","auto","","primary")}${btn(s.rotation?"Rotation aktiv":"Rotation","rotation","","compact")}
      <label>Formation<select id="trainer-formation">${opts(Object.keys(F.formations).map(x=>[x,x]),form)}</select></label></div>${formationPitch(form,xi)}`);
  }
  function squadRows({pool,xi,form}){
    return pool.map(p=>{
      const index=xi.findIndex(x=>x?.id===p.id);
      const tag=p.available===false?"Nicht verfügbar":index>=0?"Startelf · "+F.formations[form][index]:"Bank";
      return `<div class="trainer-player trainer-squad-player">
        <button type="button" class="trainer-player-pick" data-trainer="positions" data-id="${safe(p.id)}">
          ${face(p)}<span><strong>${safe(p.name)}</strong><small>${safe(p.role+" · "+tag)}</small><small>${readiness(p)}</small></span>
          <strong class="trainer-ovr">${rating(p.rating)}</strong>
        </button>${btn("Profil","player",p.id,"compact")}</div>`;
    }).join("");
  }
  function tacticFields(t,live=false){
    return `<div class="trainer-grid">${select("formation","Formation",Object.keys(F.formations).map(x=>[x,x]),t.formation)}
      ${Object.entries(M.labels).map(([key,rows])=>select(key,({style:"Spielstil",mentality:"Mentalität",press:"Pressing",tempo:"Tempo",line:"Defensive Linie"})[key],rows.map((n,i)=>[i,n]),t[key])).join("")}</div>
      <button type="submit" class="primary">${live?"Taktik anpassen":"Taktik speichern"}</button>`;
  }
  function teamView(){
    if(!T.front(s))return head("Mannschaft")+panel("",empty("Übernimm zuerst einen Verein oder eine Nationalmannschaft."));
    const tabs=[["lineup","Startelf"],["squad","Kader"],["tactics","Taktik"],["training","Training"]];
    if(s.nation)tabs.push(["nomination","Nominieren"]);
    const part=pane||"lineup";
    let content;
    if(part==="tactics")content=panel("Spielplan",`<form data-trainer-form="tactics" class="stack">${tacticFields(s.tactics)}</form>`);
    else if(part==="training")content=panel("Mannschaftstraining",s.nation?empty("Die Nationalspieler trainieren zwischen den Länderspielen bei ihren Vereinen."):
      `<form data-trainer-form="training" class="stack"><div class="trainer-grid">
      ${select("focus","Trainingsschwerpunkt",T.training.map((x,i)=>[i,x]),s.training)}
      ${select("intensity","Intensität",[["0","Locker"],["1","Normal"],["2","Intensiv"]],s.intensity)}</div>
      <p class="trainer-caption">Die Einheiten finden beim Kalenderfortschritt statt. Hohe Intensität steigert die Belastung.</p><button class="primary" type="submit">Training speichern</button></form>`);
    else if(part==="nomination"){
      const pool=T.roster({...s,nominations:[]});
      content=panel("Nationalkader",`<form data-trainer-form="nominate" class="stack">${pool.map(p=>`<label class="trainer-check">
        <input type="checkbox" name="players" value="${safe(p.id)}"${(!s.nominations.length||s.nominations.includes(p.id))?" checked":""}>${safe(p.name+" · "+p.role+" · "+rating(p.rating))}</label>`).join("")}
        <button class="primary">Kader nominieren</button></form>${btn("Automatisch nominieren","auto-nations","","wide")}`);
    }else if(part==="squad")content=panel("Kader",squadRows(teamPlan()));
    else content=lineup(teamPlan());
    const back=s.match?.phase==="preview"?btn("Zur Spielvorschau","view","match","wide"):"";
    return head("Mannschaft",objectName(s.nation??s.club))+sections(tabs,part)+back+content;
  }
  function jobs(){
    const offers=s.offers.filter(o=>o.end>=day(s));
    const available=E.teams.filter(x=>T.suitable(s,x)).slice().sort((a,b)=>Number(b.country===s.nationality)-Number(a.country===s.nationality)||b.rating-a.rating);
    return head("Trainerbörse","Reputation "+rating(s.reputation)+" · "+T.licenses[s.license])+panel("Angebote",offers.length?offers.map(o=>{
      const id=o.nation??o.club,f=o.club!=null?K.finances(s,o.club):null;
      return `<article class="trainer-offer">${showClub(id)}<p class="trainer-caption">${safe(o.nation?"Nationalverband":o.country+" · "+(E.specs[o.league]?.name||""))}</p>
        <div class="trainer-metrics">${o.nation?"":stat("Stärke",o.rating)+stat("Tabellenplatz",o.rank)+stat("Stadion",f.stadium.toLocaleString("de-AT")+" Plätze")+
        stat("Transferbudget",euro(f.transfer))+stat("Gehaltsbudget / Woche",euro(f.salary))}${stat("Trainergehalt / Woche",euro(o.salary))}${stat("Vertragsdauer",o.years+" Jahre")}</div>
        <p>${safe(o.goal)}</p><div class="trainer-actions">${btn("Vertrag annehmen","sign",o.id,"primary")}${btn("Ablehnen","reject",o.id)}</div></article>`;
    }).join(""):empty("Aktuell liegt kein Angebot vor."))+
      panel("Bewerbungen",available.length?`<form data-trainer-form="apply" class="stack">${select("club","Passende Vereine",available.map(x=>[x.id,x.name+" · "+E.specs[T.league(s,x.id)?.key]?.name]),available[0].id)}
      <button class="primary" type="submit">Bewerben</button></form>`:empty("Steigere deine Reputation oder erwirb die nächste Trainerlizenz."))+
      (s.contract?panel("Aktueller Vertrag",`<p>Unterschrieben bis ${date(s.contract.end)}.</p>${btn("Verlängerung anfragen","renew-coach")}`):"");
  }
  function inbox(){
    const rows=I.list(s,{filter:inboxFilter});
    return head("Posteingang")+`<div class="trainer-actions">${btn("Alle gelesen","read-all","","compact")}
      ${btn(inboxFilter==="inbox"?"Verlauf ansehen":"Zum Posteingang","inbox-filter","","compact")}</div>`+
      panel("",rows.length?rows.slice(0,65).map(x=>`<button class="trainer-mail ${x.read?"":"unread"}" data-trainer="mail" data-id="${safe(x.id)}" type="button">
      <img src="./life-art/inbox/${safe(x.art||"coach")}-1.webp" alt="" loading="lazy"><span><strong>${safe(x.title)}</strong>
      <small>${safe(x.body)}</small></span><time>${date(x.created)}</time></button>`).join(""):empty("Hier ist alles erledigt."));
  }
  function findPlayer(id){return T.roster(s).find(p=>p.id===id)||K.find(s,id);}
  function profile(id){
    const raw=K.find(s,id),p={...raw,...findPlayer(id)};
    if(!p.id)return empty("Der Spieler ist nicht mehr verfügbar.");
    const own=s.club!=null&&p.club===s.club,academy=p.club===-3&&s.academy[s.club]?.includes(id),
      deal=s.deals[id],scout=K.estimate(s,p),loan=s.loans.find(x=>x.id===id&&!x.done&&x.to===s.club&&x.kind==="option");
    const terms=`<div class="trainer-grid">${number("wage","Gehalt pro Woche",deal?.counterWage??K.wage(p)*1.13,100)}
      ${number("years","Vertragsdauer in Jahren",3,1,5)}${number("bonus","Handgeld",0)}${number("performance","Prämie pro Tor / Vorlage",0)}
      ${number("release","Ausstiegsklausel (0 = keine)",0)}${select("role","Vorgesehene Rolle",K.roles.map((x,i)=>[i,x]),1)}</div>`;
    const personalTraining=`<form data-trainer-form="individual" data-id="${safe(id)}" class="stack">${select("focus","Individuelles Training",T.training.map((x,i)=>[i,x]),s.individual[id]??s.training)}
      <button>Schwerpunkt festlegen</button></form>`;
    const offer=academy?btn("Profivertrag","promote",id,"primary")+personalTraining:own?`<details><summary>Vertrag verlängern</summary><form data-trainer-form="renew-player" data-id="${safe(id)}" class="stack">${terms}
      <button class="primary">Vertrag anbieten</button></form></details>
      <div class="trainer-actions">${btn(s.listed[id]?"Transferliste verlassen":"Auf Transferliste setzen","list",id)}${btn("Verleihen","loan-out",id)}${loan?btn("Kaufoption ziehen · "+euro(loan.buyout),"exercise",id):""}</div>
      ${personalTraining}`:s.club==null?"":deal?.stage==="player"?
      `<form data-trainer-form="offer-player" data-id="${safe(id)}" class="stack"><h3>Vertrag mit dem Spieler</h3>${terms}<button class="primary">Angebot abgeben</button></form>`:
      deal?.stage==="counter"?`<p>Gegenangebot · ${euro(deal.fee)}</p>${btn("Gegenangebot annehmen","counter",id,"primary")}`:
      deal?.stage==="scheduled"?empty("Registrierung am "+date(deal.due)):
      `<form data-trainer-form="club-offer" data-id="${safe(id)}" class="stack"><h3>Angebot an den Verein</h3>
        <div class="trainer-grid">${select("kind","Transferart",[["buy","Kauf"],["loan","Leihe"],["option","Leihe mit Kaufoption"],["obligation","Leihe mit Kaufpflicht"]],"buy")}
        ${number("fee","Ablöse / Leihgebühr",p.contractEnd<=day(s)?0:p.market)}${number("buyout","Kaufoption / Kaufpflicht",p.market)}</div>
        <button class="primary">Verein kontaktieren</button></form>`;
    const statrow=s.match?.summary?.rows.flat().find(x=>x.id===p.id);
    const report=statrow?panel("Letzter Einsatz",`<div class="trainer-metrics">${stat("Minuten",statrow.minutes)}${stat("Passquote",statrow.passes?rating(statrow.completed/statrow.passes*100)+" %":"–")}
      ${stat("Chancen",statrow.key)}${stat("Abschlüsse",statrow.shots)}${stat("Zweikämpfe",statrow.duels||0)}${stat("Ballgewinne",(statrow.wins||0)+statrow.blocks)}
      ${stat("Gelb / Rot",(statrow.yellow||0)+"/"+(statrow.red||0))}${stat("Paraden / Zu null",statrow.saves+"/"+statrow.cs)}</div>`):"";
    const skills=Object.entries(p.attributes||{}).filter(([a])=>["finishing","passing","pace","tackling","technique","keeping","vision","decision"].includes(a));
    return panel("",playerRow(p,{control:false})+`<div class="trainer-metrics">
      ${stat("Potenzial",scout.min===scout.max?scout.min:scout.min+"–"+scout.max)}${stat("Form",rating(p.form))}${stat("Fitness",p.fitness==null?"–":rating(p.fitness)+" %")}
      ${stat("Marktwert",euro(p.market))}${stat("Gehalt / Woche",euro(K.wage(p)))}${stat("Vertrag bis",p.contractEnd>day(s)?date(p.contractEnd):"Vertragsfrei")}
      ${stat("Zufriedenheit",rating(s.moraleBy[p.id]??p.trust??65))}${stat("Nebenpositionen",M.secondary(p).join(", ")||"–")}
      ${stat("Saisontore",p.seasonGoals||0)}${stat("Saisonvorlagen",p.seasonAssists||0)}${stat("Saisonspiele",p.seasonGames||0)}
      ${stat("Saison-Ø",p.seasonGames?(p.seasonPerformance/p.seasonGames/10).toFixed(1):"–")}</div>${offer}`)+report+
      panel("Attribute",`<div class="trainer-metrics">${skills.map(([a,v])=>stat(({finishing:"Abschluss",passing:"Passspiel",pace:"Tempo",tackling:"Verteidigung",technique:"Technik",keeping:"Torwartspiel",vision:"Übersicht",decision:"Entscheidungen"})[a],rating(v))).join("")}</div>`)+
      panel("Karrierehistorie",p.careerYears&&Object.keys(p.careerYears).length?
        Object.entries(p.careerYears).reverse().slice(0,14).map(([y,r])=>`<div class="trainer-row"><strong>${safe(y)}</strong><span>${r[0]} Spiele · ${r[2]} Tore · ${r[3]} Vorlagen</span></div>`).join(""):empty("Noch keine gewertete Saison."));
  }
  function transferView(){
    if(s.club==null)return head("Transfers")+panel("",empty("Übernimm einen Verein, um Spieler zu verpflichten."));
    const part=pane||"search",tabs=[["search","Spielersuche"],["scout","Scouting"],["deals","Verhandlungen"],["history","Transferhistorie"]],win=K.windowFor(s);
    let content;
    if(part==="scout"){
      content=panel("Scoutingauftrag",`<form data-trainer-form="scout" class="stack">${select("type","Gesuchter Spielertyp",poolTypes.map(([x],i)=>[i,x]),0)}
        <button class="primary">Scouts beauftragen</button></form>`)+panel("Berichte",s.scouting.filter(x=>x.club===s.club).slice().reverse().map(x=>
        `<div class="trainer-row"><div><strong>${safe(x.label)}</strong><small>${x.done?x.results.length+" Empfehlungen":"Fällig am "+date(x.due)}</small></div>${x.done?btn("Öffnen","scout-report",x.id,"compact"):""}</div>`).join("")||empty("Noch keine Aufträge."));
    }else if(part==="deals"){
      content=panel("Eingehende Angebote",Object.values(s.incoming).map(x=>`<div class="trainer-row"><div><strong>${safe(K.find(s,x.id)?.name||"Spieler")}</strong>
        <small>${safe(objectName(x.to))} · ${euro(x.amount)}</small></div>${btn("Verhandeln","bid",x.id,"compact")}</div>`).join("")||empty("Derzeit liegen keine Angebote vor."))+
        panel("Deine Verhandlungen",Object.values(s.deals).filter(x=>x.club===s.club).map(x=>`<div class="trainer-row"><div><strong>${safe(K.find(s,x.id)?.name||"Spieler")}</strong>
        <small>${safe(({counter:"Gegenangebot",player:"Spielervertrag",scheduled:"Registrierung ausstehend",signed:"Abgeschlossen",failed:"Gescheitert"})[x.stage]||x.stage)} · ${euro(x.fee)}</small></div>
        ${btn("Profil","player",x.id,"compact")}</div>`).join("")||empty("Keine laufenden Verhandlungen."));
    }else if(part==="history"){
      const list=E.people.people(s.world).transfers.filter(x=>x.from===s.club||x.to===s.club).slice(0,80);
      content=panel("Abgeschlossene Wechsel",list.map(x=>`<div class="trainer-row"><div><strong>${safe(x.name)}</strong><small>${date(x.day)} · ${safe(objectName(x.from))} → ${safe(objectName(x.to))}</small></div><b>${euro(x.fee)}</b></div>`).join("")||empty("Noch keine Transfers."));
    }else{
      const rows=Object.keys(query).length?K.market(s,query):[];
      content=panel("Transfermarkt",`<form data-trainer-form="market-search" class="stack">
        <label>Spielername<input name="query" placeholder="Alle Spieler" value="${safe(query.query||"")}"></label>
        <details${Object.values(query).filter(Boolean).length>1?" open":""}><summary>Filter</summary><div class="trainer-grid">
          ${select("role","Position",[["","Alle"],...Object.keys(F.roles).map(x=>[x,x])],query.role)}
          ${select("league","Liga",[["","Alle"],...Object.values(E.specs).filter(x=>x.key!=="demo").map(x=>[x.key,x.country+" · "+x.name])],query.league)}
          ${select("club","Verein",[["","Alle"],...E.teams.filter(x=>!x.legacy).map(x=>[x.id,x.name])],query.club)}
          ${select("nation","Nationalität",[["","Alle"],...countries.map(x=>[x,x])],query.nation)}
          ${select("available","Verfügbarkeit",[["","Alle"],["free","Vertragsfrei"],["listed","Transferliste"]],query.available)}
          ${select("sort","Sortieren",[["","Gesamtstärke"],["potential","Potenzial"],["value","Marktwert aufsteigend"]],query.sort)}
          ${[["age","Alter bis"],["rating","Rating ab"],["potential","Potenzial ab"],["form","Form ab"],["value","Marktwert bis"],["wage","Gehalt bis"],["remaining","Restlaufzeit bis (Monate)"]].map(([key,label])=>
            `<label>${label}<input type="number" name="${key}" min="0" value="${safe(query[key]||"")}"></label>`).join("")}</div></details>
        <button class="primary">Spieler suchen</button></form>`)+
        (Object.keys(query).length?panel("Suchergebnisse",rows.length?rows.slice(0,filterLimit).map(p=>playerRow(p,{caption:p.role+" · "+p.age+" J. · "+euro(p.market)})).join("")+
        (rows.length>filterLimit?btn("Weitere Spieler","market-more","","wide"):""):empty("Keine Spieler passen zu dieser Suche.")):"");
    }
    return head("Transfers",win.open?"Transferfenster offen bis "+date(win.end):"Nächstes Transferfenster ab "+date(win.start))+sections(tabs,part)+content;
  }
  function world(){
    const tabs=[["tables","Ligen"],["cups","Wettbewerbe"],["nations","Nationalteams"],["coaches","Trainerwechsel"],["news","Nachrichten"],["jobs","Trainerbörse"]];
    const part=pane||"tables";
    let content;
    if(part==="cups"){
      const choices=Object.values(s.comp.active).filter(x=>!x.age).sort((a,b)=>a.name.localeCompare(b.name,"de"));
      const selected=s.comp.active[pickedCup];
      content=panel("Aktuelle Wettbewerbe",choices.length?`<label>Wettbewerb<select id="trainer-cup">${opts([["","Wählen"],...choices.map(x=>[x.id,x.name+" "+x.year])],pickedCup)}</select></label>`:empty("Die Wettbewerbe starten im Saisonverlauf."))+
        (selected?panel(selected.name,`<p>${selected.finished?"Sieger · "+safe(objectName(selected.winner)):"Nächste Runde · "+date(selected.nextDay)}</p>${trophy(selected.key,"trainer-trophy",false)}
        ${selected.matches.slice(-10).reverse().map(r=>`<div class="trainer-row"><span>${safe(objectName(r.home))} – ${safe(objectName(r.away))}</span><b>${r.g} : ${r.h}</b></div>`).join("")}`):"");
    }else if(part==="nations"){
      content=panel("Nationalmannschaften",C.nationalPool("ALL").sort((a,b)=>s.comp.ratings[b]-s.comp.ratings[a]).map((id,i)=>
        `<div class="trainer-row"><span>${i+1}.</span>${showClub(id)}<b>${rating(s.comp.ratings[id])}</b></div>`).join(""));
    }else if(part==="news"||part==="coaches"){
      const related=(s.world.people?.news||[]).filter(x=>part==="news"||x.kind==="coach");
      content=panel(part==="coaches"?"Trainerwechsel":"Fußballnachrichten",related.slice(0,42).map(x=>`<div class="trainer-row"><div><strong>${safe(x.title)}</strong><small>${safe(x.message)}</small></div><time>${date(x.day)}</time></div>`).join("")||empty("Derzeit gibt es keine Meldungen."));
    }else if(part==="jobs")return head("Fußballwelt")+sections(tabs,part)+jobs();
    else{
      const current=s.world.leagues[leagueKey]||T.league(s)||Object.values(s.world.leagues).find(x=>x.key!=="demo");
      const leaders=Object.values(current.scorers||{}).sort((a,b)=>b.g-a.g).slice(0,8);
      content=panel("Tabelle",`<label>Liga<select id="trainer-league">${opts(Object.values(E.specs).filter(x=>x.key!=="demo").map(x=>[x.key,x.country+" · "+x.name]),current.key)}</select></label>
      <div class="trainer-table"><table><thead><tr><th>Pl.</th><th>Verein</th><th>Sp.</th><th>Diff.</th><th>Pkt.</th></tr></thead><tbody>
      ${E.rank(current).map((row,i)=>`<tr class="${row.id===s.club?"selected":""}"><td>${i+1}</td><td>${showClub(row.id)}</td><td>${row.mp}</td>
        <td>${row.gf-row.ga}</td><td><strong>${row.pts}</strong></td></tr>`).join("")}</tbody></table></div>`)+
      panel("Torjäger",leaders.map(p=>`<div class="trainer-row"><span>${safe(p.name)}</span><b>${p.g}</b></div>`).join("")||empty("Die Saison hat noch nicht begonnen."));
    }
    return head("Fußballwelt")+sections(tabs,part)+content;
  }
  function more(){
    const links=[["finance","Finanzen","more-stats"],["academy","Jugendakademie","nav-training"],["profile","Trainerprofil","nav-career"],
      ["archive","Karrierearchiv","more-archive"],["records","Rekorde & Trophäen","more-competitions"],["hall","Hall of Fame","more-competitions"],
      ["settings","Einstellungen","nav-more"],["saveMenu","Trainer-Spielstände","more-archive"],["externalMenu","Hauptmenü","more-home"]];
    return head("Mehr")+`<div class="trainer-linkgrid">${links.map(([key,label,art])=>`<button data-trainer="view" data-id="${key}" type="button"><img src="./icons/${art}.webp" alt=""><b>${label}</b></button>`).join("")}</div>`;
  }
  function detailPage(){
    if(view==="finance"){
      const f=K.finances(s);
      return head("Finanzen")+(!f?panel("",empty("Derzeit verwaltest du keinen Verein.")):
        panel("Vereinsbudget",`<div class="trainer-metrics">${stat("Transferbudget",euro(f.transfer))}${stat("Gehaltsbudget / Woche",euro(f.salary))}
        ${stat("Aktuelle Gehälter / Woche",euro(K.currentWage(s)))}${stat("Vereinskonto",euro(f.balance))}
        ${stat("Transfereinnahmen",euro(f.sold))}${stat("Transferausgaben",euro(f.bought))}${stat("Betriebseinnahmen",euro(f.income))}
        ${stat("Betriebsausgaben",euro(f.expenses))}</div>`)+panel("Buchungen",f.log.slice(0,35).map(x=>`<div class="trainer-row"><div>
        <strong>${safe(x.type)}</strong><small>${safe(x.text)} · ${date(x.day)}</small></div><b class="${x.amount>=0?"positive":"negative"}">${euro(x.amount)}</b></div>`).join("")||empty("Noch keine Buchungen.")));
    }
    if(view==="academy"){
      const f=K.finances(s),y=s.academy[s.club]||[];
      return head("Jugendakademie")+(!f?panel("",empty("Übernimm zuerst einen Verein.")):panel("Nachwuchsförderung",
        `<div class="trainer-metrics">${stat("Akademie",f.academy+" / 3")}${stat("Scout-Team",f.scout+" / 3")}</div>
        <div class="trainer-actions">${btn("Akademie ausbauen","upgrade","academy","compact",f.academy>=3)}${btn("Scout-Team ausbauen","upgrade","scout","compact",f.scout>=3)}</div>`)+
        panel("Talente",y.map(id=>{
          const p=K.find(s,id);if(!p)return "";
          const e=K.estimate(s,p);
          return playerRow(p,{caption:p.role+" · "+p.age+" J. · Potenzial "+e.min+"–"+e.max,control:true,side:btn("Profivertrag","promote",id,"compact")});
        }).join("")||empty("Der nächste Nachwuchsjahrgang wird im Saisonverlauf vorgestellt.")));
    }
    if(view==="profile")return head("Trainerprofil")+panel("",`<div class="trainer-profile">${ownFace(s,"portrait-large")}<div><h2>${safe(s.name)}</h2>
      <p>${safe(s.nationality)} · ${+E.iso(day(s)).slice(0,4)-+E.iso(s.birth).slice(0,4)} Jahre</p><p>${safe(T.experience[s.experience][0])}</p></div></div>
      <div class="trainer-metrics">${stat("Reputation",rating(s.reputation))}${stat("Lizenz",T.licenses[s.license])}${stat("Trainerverdienst",euro(s.record.earnings))}</div>
      ${s.study?`<p>Lehrgang läuft bis ${date(s.study.end)}.</p>`:btn("Nächsten Lizenzlehrgang beginnen","license","","wide",s.license>=3)}`);
    if(view==="archive")return head("Karrierearchiv")+panel("Stationen",s.history.slice().reverse().map(x=>`<div class="trainer-row"><div><strong>${safe(x.name)}</strong>
      <small>${date(x.start)}${x.end?" – "+date(x.end)+" · "+safe(x.reason):" · aktuell"}</small></div><b>${x.games??s.record.played-x.started} Spiele</b></div>`).join("")||empty("Noch keine Trainerstation."))+
      panel("Saisons",Object.values(s.years).reverse().map(x=>`<div class="trainer-row"><div><strong>${safe(objectName(x.club))} · ${x.year}</strong><small>${safe(E.specs[x.league].name)} · Vorgabe ${x.goal}</small></div><b>${x.rank}. Platz${x.movement?" · "+safe(x.movement):""}</b></div>`).join("")||empty("Noch keine abgeschlossene Saison."));
    if(view==="records")return head("Rekorde & Trophäen")+panel("Trainerbilanz",`<div class="trainer-metrics">${stat("Spiele",s.record.played)}${stat("Siege",s.record.w)}
      ${stat("Unentschieden",s.record.d)}${stat("Niederlagen",s.record.l)}${stat("Längste Siegesserie",s.record.longest)}${stat("Tore",s.record.g)}</div>`)+
      panel("Trophäen",s.trophies.map(x=>`<div class="trainer-row">${trophy(x.key,"trainer-trophy")}<div><strong>${safe(x.name)}</strong><small>${x.year}</small></div></div>`).join("")||empty("Noch keine Trophäe."));
    if(view==="hall")return head("Trainer-Hall-of-Fame")+panel("Abgeschlossene Karrieren",saves.filter(x=>x.retired).map(x=>
      `<div class="trainer-row"><div><strong>${safe(x.name)}</strong><small>${x.matches} Spiele · ${x.trophies} Trophäen</small></div>${btn("Karriere ansehen","load",x.id,"compact")}</div>`).join("")||empty("Noch keine abgeschlossene Trainerkarriere."));
    return head("Einstellungen")+panel("Spieltag",`<label class="trainer-check"><input id="trainer-highlights" type="checkbox"${s.highlights?" checked":""}> Grafische Highlights anzeigen</label>
      <p class="trainer-caption">Highlights spielen aufgezeichnete Ticker-Situationen automatisch ab.</p>
      ${btn("Karriere beenden","retire-confirm","","wide",s.retired||!!s.match&&!s.match.settled)}`);
  }
  function weather(m){
    const home=T.info(s,m.fixture.home),env=StartelfMatchEnvironment.make({day:m.fixture.day,seed:m.fixture.uid,
      venue:home.city||home.name,country:home.country||home.name,rating:home.rating??65,tier:home.tier||1,form:s.moral,
      major:m.fixture.isFinal,international:!!s.nation,neutral:m.fixture.neutral});
    return {env,snapshot:StartelfMatchEnvironment.at(env,m.minute)};
  }
  const score=m=>`<div class="trainer-score"><strong id="trainer-clock">${m.minute}′</strong><b id="trainer-score">${m.score.join(" : ")}</b></div>`;
  const feed=m=>m.feed.slice(0,30).map(x=>`<li class="${["goal","own","done"].includes(x.kind)?"big":""}"><time>${x.minute}′</time>
    <span>${safe(x.text)}</span></li>`).join("")||"<li>Der Schiedsrichter hat die Partie angepfiffen.</li>";
  function matchView(){
    const m=s.match;if(!m)return dashboard();
    const f=m.fixture,env=weather(m),home=T.info(s,f.home),away=T.info(s,f.away);
    const goal=f.isFinal?"Finale":f.type==="nation"?"Länderspiel":f.tournament?"Pokalspiel":"Ligaspiel";
    const frame=`<header class="trainer-cover trainer-cover-match"><p class="trainer-overline">${safe(f.name)} · ${goal} · ${date(f.day)}</p>
      <div class="trainer-fixture">${showClub(f.home)}${score(m)}${showClub(f.away)}</div>
      <p class="trainer-caption">${safe(env.env.venue)} · ${safe(env.snapshot.label)} · ${env.env.temp} °C${m.penalties?" · Elfmeterschießen "+m.penalties.join(" : "):""}</p></header>`;
    if(m.phase==="preview"){
      const last=(id)=>typeof id==="number"?(E.leagueFor(s.world,id)?.results||[]).filter(r=>r.home===id||r.away===id).slice(0,5).map(r=>({g:r.home===id?r.g:r.h,ga:r.home===id?r.h:r.g})):lastResults(null,id);
      return frame+panel("Spielvorschau",`<div class="trainer-metrics">${stat("Heimstärke",rating(home.rating))}${stat("Auswärtsstärke",rating(away.rating))}
        ${typeof f.home==="number"?stat("Heim · Platz",T.tableRank(s,f.home))+stat("Auswärts · Platz",T.tableRank(s,f.away)):""}</div>
        <div class="trainer-grid trainer-preview-form"><div><strong>${safe(home.name)}</strong>${streak(last(f.home))}</div><div><strong>${safe(away.name)}</strong>${streak(last(f.away))}</div></div>
        <details><summary>Erwartete Aufstellungen und Ausfälle</summary>
        <div class="trainer-grid">${m.sides.map((side,i)=>`<div><h3>${safe(i===0?home.name:away.name)}</h3><ul>
          ${side.lineup.map(p=>`<li>${safe(p.role+" · "+p.name+" · "+rating(p.rating))}</li>`).join("")}</ul>
          <p>${safe(side.pool.filter(p=>p.available===false).map(p=>p.name).join(", ")||"Keine bekannten Ausfälle")}</p></div>`).join("")}</div></details>
        <div class="trainer-actions">${btn("Anpfiff","kickoff","","primary")}${btn("Sofortsimulation","instant")}${btn("Startelf anpassen","lineup-edit")}</div>`);
    }
    if(m.phase==="done"&&m.settled){
      const side=m.summary.rows[m.own],sort=side.slice().sort((a,b)=>b.perf-a.perf),name=Object.fromEntries(m.sides[m.own].lineup.map(x=>[x.id,x.name]));
      return frame+panel("Spiel beendet",`<div class="trainer-metrics">${stat("Erwartete Tore",side.reduce((n,x)=>n+x.xg,0)/1000)}
        ${stat("Abschlüsse",side.reduce((n,x)=>n+x.shots,0))}${stat("Bester eigener Spieler",sort.length?name[sort[0].id]:"–")}
        ${stat("Bewertung",sort.length?(sort[0].perf/10).toFixed(1):"–")}</div>
        <div class="trainer-actions">${btn("Zur Zentrale","view","home","primary")}${btn("Weiter","go")}</div>`)+
        panel("Spielerstatistik",`<div class="trainer-table"><table><thead><tr><th>Spieler</th><th>Min.</th><th>Note</th><th>T</th><th>V</th><th>Pass%</th><th>Abschl.</th><th>ZK</th><th>G/R</th><th>Par.</th></tr></thead>
        <tbody>${sort.map(p=>`<tr><td>${safe(name[p.id])}</td><td>${p.minutes}</td><td>${(p.perf/10).toFixed(1)}</td><td>${p.g}</td><td>${p.a}</td>
        <td>${p.passes?rating(p.completed/p.passes*100):"–"}</td><td>${p.shots}</td><td>${p.duels||0}</td><td>${p.yellow||0}/${p.red||0}</td><td>${p.saves}</td></tr>`).join("")}</tbody></table></div>`)+panel("Liveticker",`<ol class="trainer-feed">${feed(m)}</ol>`);
    }
    const half=m.phase==="half",side=m.sides[m.own],left=5-side.subs;
    const canSub=left>0&&M.listBench(side).length&&M.onField(side).length;
    return frame+(half?panel("Halbzeit",m.speech?btn("Zweite Halbzeit starten","kickoff","","primary wide"):
      `<div class="trainer-choice-list">${M.speeches.map((x,i)=>btn(x,"speech",i)).join("")}</div>`):"")+
      panel("",`<div class="trainer-actions">
        ${[1,2,3].map(n=>btn(n+"×","speed",n,m.speed===n?"current":"")).join("")}
        ${!half?btn(m.paused?"Fortsetzen":"Pause","pause"):""}${btn("Sofortsimulation","instant")}
        <label class="trainer-check"><input id="trainer-highlights" type="checkbox"${s.highlights?" checked":""}> Highlights</label></div>
        <div class="trainer-progress"><i id="trainer-progress" style="width:${m.minute/90*100}%"></i></div>`)+
      panel("Eingreifen",`<div class="trainer-actions">${btn("Auswechseln · "+left+" übrig","sub-menu","","compact",!canSub)}
        ${btn("Motivieren","instruction","motivate","compact")}${btn("Beruhigen","instruction","calm","compact")}
        ${btn("Konzentration","instruction","focus","compact")}${btn(side.timeWaste?"Zeitspiel beenden":"Zeitspiel","instruction","waste","compact")}</div>
        <details><summary>Formation und Taktik</summary><form data-trainer-form="live-tactic" class="stack">${tacticFields(side.config,true)}</form></details>`)+
      panel("Liveticker",`<ol class="trainer-feed" id="trainer-feed" aria-live="polite">${feed(m)}</ol>`);
  }
  function candidateChoice({player,fit,strength},cmd,{recommended=false,selected=false}={}){
    return `<button type="button" class="trainer-pick-card" data-trainer="${cmd}" data-id="${safe(player.id)}"
      ${cmd==="sub-in"?'aria-pressed="'+selected+'"':""}>
      ${face(player)}<span class="trainer-pick-name"><strong>${safe(player.name)}</strong>
        <small>${player.role} · ${fitText[fit]} · ${readiness(player)}</small></span>
      <span class="trainer-pick-value"><b aria-label="Stärke auf dieser Position">${rating(strength)}</b>${recommended?"<em>Empfehlung</em>":""}</span>
    </button>`;
  }
  function replacementChoices(rows,cmd,selected){
    if(!rows.length)return empty("Kein einsatzbereiter Ersatz verfügbar.");
    const preferred=Math.min(4,rows.filter(x=>x.fit<3).length||rows.length);
    const renderRows=(list,recommend=false)=>list.map((x,i)=>candidateChoice(x,cmd,{recommended:recommend&&i===0,selected:selected===x.player.id})).join("");
    const rest=rows.slice(preferred);
    return `<div class="trainer-pick-list">${renderRows(rows.slice(0,preferred),true)}</div>${rest.length?`<details class="trainer-extra-options"${rest.some(x=>x.player.id===selected)?" open":""}>
      <summary>Weitere Spieler (${rest.length})</summary><div class="trainer-pick-list">${renderRows(rest)}</div></details>`:""}`;
  }
  function playerPlacement(id){
    const {form,pool,xi}=teamPlan(),player=pool.find(p=>p.id===id);
    if(!player)return {title:"Position wählen",body:empty("Dieser Spieler ist nicht mehr verfügbar.")};
    const options=M.positionsFor(player,form,xi);
    const starter=xi.some(p=>p?.id===id);
    const cards=(list,best=false)=>list.map(({role,index,current,fit,strength},i)=>{
      const here=current?.id===id;
      const position=here?"Bereits auf dieser Position":current?(starter?"Tauschen mit ":"Für ")+current.name:"Freie Position";
      return `<button class="trainer-pick-card" data-trainer="place" data-id="${index}" type="button"${here?" disabled":""}>
        <span class="trainer-position-tag">${role}</span><span class="trainer-pick-name"><strong>${safe(roleName(role))}</strong>
        <small>${fitText[fit]} · ${safe(position)}</small></span><span class="trainer-pick-value"><b aria-label="Stärke auf dieser Position">${rating(strength)}</b>
        ${best&&i===0&&!here?"<em>Empfehlung</em>":""}</span>
      </button>`;
    }).join("");
    const count=Math.min(3,options.filter(x=>x.fit<3).length||options.length);
    return {title:"Position für "+player.name,body:playerRow(player,{control:false,caption:roleName(player.role)+" · "+readiness(player)})+
      (!options.length?empty("Der Spieler steht für die Aufstellung derzeit nicht zur Verfügung."):
        proposed("Passende Positionen",`<div class="trainer-pick-list">${cards(options.slice(0,count),true)}</div>${options.length>count?
          `<details class="trainer-extra-options"><summary>Weitere Positionen</summary><div class="trainer-pick-list">${cards(options.slice(count))}</div></details>`:""}`))};
  }
  function lineupReplacement(index){
    const {form,pool,rotate,xi}=teamPlan(),role=F.formations[form][index],current=xi[index];
    if(!role)return {title:"Startelf ändern",body:""};
    const starters=new Set(xi.filter(Boolean).map(p=>p.id)),preferences={style:s.tactics.style,rotate};
    const bench=M.replacements(pool.filter(p=>!starters.has(p.id)),role,preferences);
    const swaps=M.replacements(xi.filter(p=>p&&p.id!==current?.id),role,preferences);
    return {title:current?"Ersatz für "+current.name:roleName(role)+" besetzen",body:
      (current?playerRow(current,{control:false,caption:roleName(role)+" · "+readiness(current)}):"")+
      proposed("Passende Spieler von der Bank",replacementChoices(bench,"assign"))+
      (swaps.length?`<details class="trainer-extra-options"><summary>Mit einem Startelfspieler tauschen</summary>
        <div class="trainer-pick-list">${swaps.map(x=>candidateChoice(x,"assign")).join("")}</div></details>`:"")};
  }
  function substitutionView(){
    const m=s.match,side=m.sides[m.own],form=side.config.formation;
    const field=M.onField(side).map(p=>({...p,fitness:M.fitnessAt(p,side,m.minute)}));
    const used=new Set();
    const xi=F.formations[form].map(role=>{
      const p=field.find(x=>x.role===role&&!used.has(x.id));
      if(p)used.add(p.id);
      return p??null;
    });
    const outgoing=field.find(p=>p.id===dialog.id);
    const candidates=outgoing?M.liveReplacements(m,m.own,outgoing.id):[];
    const incoming=candidates.find(x=>x.player.id===dialog.incoming);
    const change=outgoing?
      proposed("Passende Einwechselspieler",replacementChoices(candidates,"sub-in",dialog.incoming)):"";
    return {title:"Auswechseln",body:`<div class="trainer-sub-info"><strong>${m.minute}′ · ${m.score.join(" : ")}</strong>
      <span>${5-side.subs} Wechsel übrig</span></div>
      <p class="trainer-caption">${outgoing?"Wähle einen Einwechselspieler für "+safe(outgoing.name)+".":"Tippe auf dem Spielfeld den Spieler an, den du auswechseln willst."}</p>
      ${formationPitch(form,xi,{live:true,selected:outgoing?.id})}
      ${outgoing?`<div id="trainer-change-options" tabindex="-1">
        ${playerRow(outgoing,{control:false,caption:"Raus · "+roleName(outgoing.role)+" · "+readiness(outgoing)})}
        ${change}</div>`:""}
      ${incoming?`<div class="trainer-sub-confirm"><small>${safe(outgoing.name)} raus · ${safe(incoming.player.name)} rein</small>
        ${btn("Wechsel bestätigen","sub-confirm","","primary wide")}</div>`:""}`};
  }
  function dialogue(){
    if(!dialog&&!s.match?.highlight)return "";
    if(s.match?.highlight&&view==="match"){
      return `<dialog class="trainer-dialog trainer-replay" id="trainer-dialog"><div class="trainer-replay-head">
        <b>${s.match.highlight.event[0]}′ · ${s.match.highlight.score.join(" : ")}</b>
        ${btn("Überspringen","skip-highlight","","compact")}</div>
        <div class="trainer-replay-pitch"><canvas id="trainer-highlight"></canvas></div>
        <p>${safe(s.match.highlight.label)}</p></dialog>`;
    }
    if(!dialog)return "";
    const {type,id}=dialog;
    let title="",body="",art=null,full=false,lineupDialog=false;
    if(type==="player"){title="Spielerprofil";body=profile(id);}
    else if(type==="positions"||type==="replacement"||type==="substitution"){
      lineupDialog=true;
      ({title,body}=type==="positions"?playerPlacement(id):type==="replacement"?lineupReplacement(id):substitutionView());
    }
    else if(type==="decision"){
      const event=s.events[id];if(!event)return "";
      title=event.title;art=I.state(s).items[id]?.art||"coach";full=true;
      body=`<p>${safe(event.body)}</p>${event.result?`<p class="trainer-result">${safe(event.result)}</p>`:
        `<div class="trainer-choice-list">${event.options.map((x,i)=>`<button data-trainer="answer" data-id="${i}" type="button"><strong>${safe(x.label)}</strong>
        <small>${safe(x.impact)}</small></button>`).join("")}</div>${!event.urgent?btn("Überspringen","answer","skip"):""}`}`;
    }else if(type==="mail"){
      const item=I.state(s).items[id];if(!item)return "";
      title=item.title;art=item.art;
      body=`<p class="trainer-caption">${safe(item.sender)} · ${date(item.created)}</p><p>${safe(item.body)}</p>
      ${item.note?`<p>${safe(item.note)}</p>`:""}${mailAction(item)}`;
    }else if(type==="scout"){
      const task=s.scouting.find(x=>x.id===id);if(!task)return "";
      title="Scoutingbericht";body=`<p>${safe(task.label)}</p>${task.results.map(pid=>K.find(s,pid)).filter(Boolean).map(p=>{
        const val=K.estimate(s,p);return playerRow(p,{caption:p.role+" · Potenzial "+val.min+"–"+val.max});
      }).join("")||empty("Der Scout hat in diesem Zeitraum keine passenden Spieler gefunden.")}`;
    }else if(type==="bid"){
      const bid=s.incoming[id];if(!bid)return "";
      title="Transferangebot";body=`<p>${safe(objectName(bid.to))} bietet ${euro(bid.amount)} für ${safe(K.find(s,id)?.name||"deinen Spieler")}.</p>
      <div class="trainer-choice-list">${btn("Annehmen","bid-answer","sell","primary")}${btn("Mehr Ablöse verlangen","bid-answer","counter")}
      ${btn("Ablehnen","bid-answer","decline")}${btn("Für unverkäuflich erklären","bid-answer","keep")}</div>`;
    }else if(type==="retire"){
      title="Trainerkarriere beenden?";
      body=`<p>Deine Laufbahn wird abgeschlossen und in der Trainer-Hall-of-Fame gespeichert.</p>${btn("Karriere beenden","retire","","primary")}`;
    }
    return `<dialog class="trainer-dialog ${full?"trainer-decision":""}${lineupDialog?" trainer-lineup-dialog":""}" id="trainer-dialog" aria-labelledby="trainer-dialog-heading">
      <div class="trainer-dialog-top">${btn("Schließen","close","","compact")}</div>
      ${art?`<img class="trainer-dialog-art" src="./life-art/inbox/${safe(art)}-2.webp" alt="">`:""}
      <div class="trainer-dialog-body"><h2 id="trainer-dialog-heading">${safe(title)}</h2>${status?`<p class="trainer-result" role="status">${safe(status)}</p>`:""}${body}</div></dialog>`;
  }
  function mailAction(item){
    if(item.route==="scout")return btn("Scoutingbericht lesen","scout-report",item.key,"primary");
    if(item.route==="decision")return btn("Entscheidung ansehen","decision",item.key,"primary");
    if(item.route==="jobs")return btn("Trainerangebote öffnen","view","jobs","primary");
    if(item.route==="market")return btn("Transfermarkt öffnen","view","market","primary");
    if(item.route==="academy")return btn("Akademie öffnen","view","academy","primary");
    if(item.route==="renew")return btn("Vertrag verhandeln","player",item.key,"primary");
    if(item.route==="bid"&&s.incoming[item.key])return btn("Transferangebot öffnen","bid",item.key,"primary");
    return "";
  }
  function pickView(id){
    const allowed=["home","team","inbox","market","world","more","jobs","match","finance","academy","profile","archive","records","hall","settings","saveMenu","externalMenu"];
    if(!allowed.includes(id))return;
    if(view==="match"&&s.match?.highlight)skipHighlight();
    view=id;pane="";dialog=null;status="";
    if(view==="saveMenu"){backToSaves();return;}
    if(view==="externalMenu"){command("leave");return;}
    if(view==="hall")loadList().then(()=>{if(visible&&view==="hall")render();});
    window.scrollTo(0,0);render();
  }
  function render(){
    if(!visible)return;
    clearTimeout(timer);
    if(stopReplay){stopReplay();stopReplay=null;}
    document.body.classList.remove("in-scene");
    document.body.classList.toggle("front-screen",!s);
    document.body.classList.add("trainer-mode");
    const modalScroll=q(".trainer-lineup-dialog")?.scrollTop||0;
    const match=s?.match;
    let page=s?({home:dashboard,team:teamView,inbox,market:transferView,world,more,jobs,match:matchView})[view]||detailPage:view==="creator"?creator:startPage;
    try{
      document.querySelector("#season-name").textContent=s?date(day(s)):"Trainerkarriere";
      const current=["jobs","match"].includes(view)?"home":!navItems.some(([v])=>v===view)?"more":view;
      nav.innerHTML=s?navItems.map(([id,text,art])=>`<button data-trainer="view" data-id="${id}" type="button" class="trainer-nav"${current===id?' aria-current="page"':""}>
        <img src="./icons/${art}.webp" alt=""><span>${text}</span>${id==="inbox"?`<strong id="trainer-badge"${I.count(s)?"":" hidden"}>${I.count(s)}</strong>`:""}</button>`).join(""):"";
      main.innerHTML=`<div class="trainer-shell">${status&&!dialog?`<p class="trainer-result" role="status">${safe(status)}</p>`:""}
        <p id="trainer-save-error" class="trainer-result" role="alert"${saveIssue?"":" hidden"}>Spielstand konnte auf diesem Gerät nicht gespeichert werden.</p>${page()}${s?dialogue():""}</div>`;
      const modal=q("#trainer-dialog");
      if(modal&&!modal.open){
        modal.showModal();
        if(modal.classList.contains("trainer-lineup-dialog"))modal.scrollTop=modalScroll;
        modal.addEventListener("cancel",e=>{e.preventDefault();command(match?.highlight?"skip-highlight":"close");},{once:true});
      }
      if(view==="match"&&match?.highlight&&q("#trainer-highlight")){
        const {event}=match.highlight,a=event[1]===0?match.fixture.home:match.fixture.away,b=event[1]===0?match.fixture.away:match.fixture.home;
        const own=T.info(s,a),other=T.info(s,b),colours=kits(own,other,event[1]===0);
        stopReplay=StartelfTrainerHighlight.play(q("#trainer-highlight"),match,match.highlight,colours,weather(match).env,E.rng,()=>{
          if(visible&&view==="match"&&s?.match===match&&match.highlight){skipHighlight();render();}
        });
      }
      if(view==="match")queueTick();
    }finally{refresh?.();}
  }
  function queueTick(){
    clearTimeout(timer);
    if(view!=="match"||dialog?.type==="substitution"||!s?.match||s.match.paused||s.match.highlight||s.match.phase!=="live")return;
    timer=setTimeout(()=>{
      if(!visible||view!=="match"||dialog?.type==="substitution"||!s?.match||s.match.paused)return;
      const m=s.match,rows=m.feed.length;
      M.tick(m,E.rng,false,s.highlights);
      if(m.minute%7===0||m.phase!=="live"||m.highlight)persist();
      if(m.phase==="done"&&!m.highlight){T.finish(s);persist();render();return;}
      if(m.phase!=="live"||m.highlight){render();return;}
      q("#trainer-clock").textContent=m.minute+"′";q("#trainer-score").textContent=m.score.join(" : ");
      q("#trainer-progress").style.width=m.minute/90*100+"%";
      if(m.feed.length!==rows)q("#trainer-feed").innerHTML=feed(m);
      queueTick();
    },[0,590,260,100][s.match.speed]);
  }
  function skipHighlight(){
    if(!s?.match?.highlight)return;
    s.match.highlight=null;
    if(s.match.phase==="done")T.finish(s);
    persist();
  }
  async function loadList(){
    try{saves=await S.trainers();}catch{saves=[];saveIssue=true;}
  }
  async function backToSaves(){
    clearTimeout(timer);
    if(!await persist())return;
    s=null;view="saves";pane="";dialog=null;status="";
    await loadList();render();
  }
  async function open(id){
    clearTimeout(timer);
    if(!await persist())return;
    const found=await S.loadTrainer(id);
    if(!found){status="Dieser Spielstand lässt sich nicht laden.";render();return;}
    s=found;view=s.retired?"records":s.match&&!s.match.settled?"match":"home";pane="";dialog=null;status="";
    if(s.match?.phase==="live")s.match.paused=true;
    if(s.match?.phase==="done"&&!s.match.settled&&!s.match.highlight){T.finish(s);persist();}
    render();window.scrollTo(0,0);
  }
  function result(message){
    status=message||"";persist();render();
  }
  function switchSlot(source,target,id){
    const plan=teamPlan(),{form,pool}=plan,xi=plan.xi.map(p=>p?.id??null);
    const chosen=source==null?id:xi[source],player=pool.find(p=>p.id===chosen);
    const targetRole=F.formations[form][target];
    if(!targetRole||!player||player.available===false)return;
    if(!M.canPlay(player,targetRole))return result("Diese Position ist für den Spieler nicht verfügbar.");
    const previous=xi.indexOf(chosen);
    if(previous===target)return;
    if(previous>=0&&previous!==target)xi[previous]=xi[target];
    xi[target]=chosen;s.formationSelection[form]=xi;dialog=null;
    syncPreview();
    result(player.name+" steht als "+roleName(targetRole)+" in der Startelf.");
  }
  async function command(cmd,id){
    if(!visible||busy)return;
    if(cmd==="leave"){
      if(await persist()){visible=false;clearTimeout(timer);stopReplay?.();stopReplay=null;document.body.classList.remove("trainer-mode");leave();}
      return;
    }
    if(cmd==="create"){view="creator";status="";render();return;}
    if(cmd==="saves"){backToSaves();return;}
    if(cmd==="load"){open(id);return;}
    if(!s)return;
    status="";
    if(cmd==="view"){pickView(id);return;}
    if(cmd==="pane"){pane=id;render();return;}
    if(cmd==="go"||cmd==="bulk"){
      busy=true;status="Kalender wird simuliert …";render();
      await new Promise(resolve=>setTimeout(resolve,35));
      try{
        const output=cmd==="bulk"?T.skipDays(s,3):{nextState:T.go(s),completed:0};
        const next=output.nextState;
        view=next==="match"?"match":next==="jobs"?"jobs":"home";
        const event=next==="event"&&T.overdue(s);
        if(event)dialog={type:"decision",id:event.key};
        status=output.completed?output.completed+" Spiele simuliert.":"";
      }catch(error){status=error.message;}finally{busy=false;}
      persist();render();window.scrollTo(0,0);return;
    }
    if(cmd==="sign"){const message=T.sign(s,id);if(message==="Vertrag unterschrieben.")view="home";result(message);return;}
    if(cmd==="reject"){result(T.reject(s,id));return;}
    if(cmd==="renew-coach"){result(T.renewCoach(s));return;}
    if(cmd==="license"){result(T.license(s));return;}
    if(cmd==="kickoff"){if(M.start(s.match)){persist();render();}return;}
    if(cmd==="instant"){
      if(s.match&&!s.match.settled){T.instant(s);persist();render();}
      return;
    }
    if(cmd==="speech"){if(M.speech(s.match,+id)){persist();render();}return;}
    if(cmd==="speed"){s.speed=+id;s.match.speed=+id;persist();render();return;}
    if(cmd==="pause"){s.match.paused=!s.match.paused;persist();render();return;}
    if(cmd==="sub-menu"){dialog={type:"substitution",id:null,incoming:null};render();return;}
    if(cmd==="sub-out"&&dialog?.type==="substitution"){
      dialog.id=id;dialog.incoming=null;render();
      q("#trainer-change-options")?.focus({preventScroll:true});
      q("#trainer-change-options")?.scrollIntoView({block:"start"});
      return;
    }
    if(cmd==="sub-in"&&dialog?.type==="substitution"){
      dialog.incoming=id;render();
      q("[data-trainer=sub-confirm]")?.focus({preventScroll:true});
      return;
    }
    if(cmd==="sub-confirm"&&dialog?.type==="substitution"){
      const ok=M.substitute(s.match,s.match.own,dialog.id,dialog.incoming);
      if(ok)dialog=null;
      result(ok?"Wechsel vorgenommen.":"Dieser Wechsel ist derzeit nicht möglich.");return;
    }
    if(cmd==="instruction"){result(M.instruction(s.match,id)?"Anweisung gegeben.":"Gib der Mannschaft ein paar Minuten.");return;}
    if(cmd==="lineup-edit"){pickView("team");return;}
    if(cmd==="skip-highlight"){skipHighlight();render();return;}
    if(cmd==="read-all"){I.markAll(s);persist();render();return;}
    if(cmd==="inbox-filter"){inboxFilter=inboxFilter==="inbox"?"all":"inbox";render();return;}
    if(cmd==="mail"){
      I.mark(s,id);const item=I.state(s).items[id];
      dialog=item?.route==="decision"?{type:"decision",id:item.key}:{type:"mail",id};persist();render();return;
    }
    if(cmd==="player"||cmd==="decision"||cmd==="bid"||cmd==="positions"){dialog={type:cmd,id};render();return;}
    if(cmd==="scout-report"){dialog={type:"scout",id};render();return;}
    if(cmd==="close"){dialog=null;render();return;}
    if(cmd==="answer"){if(dialog?.type==="decision"){result(T.resolve(s,dialog.id,id));}return;}
    if(cmd==="counter"){result(K.counter(s,id));return;}
    if(cmd==="bid-answer"){
      const pid=dialog?.id;if(!pid)return;
      const message=K.respond(s,pid,id);
      if(!s.incoming[pid]){
        dialog=null;
        for(const x of Object.values(I.state(s).items))if(x.route==="bid"&&x.key===pid)I.finish(s,x.id,"done",message);
      }
      result(message);return;
    }
    if(cmd==="slot"){dialog={type:"replacement",id:+id};render();return;}
    if(cmd==="assign"&&dialog?.type==="replacement"){switchSlot(null,dialog.id,id);return;}
    if(cmd==="place"&&dialog?.type==="positions"){switchSlot(null,+id,dialog.id);return;}
    if(cmd==="auto"){s.formationSelection[s.tactics.formation]=[];s.rotation=false;syncPreview();result("Beste Startelf wird automatisch gewählt.");return;}
    if(cmd==="rotation"){s.rotation=!s.rotation;s.formationSelection[s.tactics.formation]=[];syncPreview();result(s.rotation?"Automatische Rotation aktiviert.":"Automatische Rotation deaktiviert.");return;}
    if(cmd==="auto-nations"){result(T.nominations(s,[]));return;}
    if(cmd==="promote"){result(K.promote(s,id));return;}
    if(cmd==="list"){s.listed[id]=!s.listed[id];if(s.listed[id])delete s.unavailable[id];result(s.listed[id]?"Spieler wird angeboten.":"Spieler von der Transferliste genommen.");return;}
    if(cmd==="loan-out"){result(K.loanOut(s,id));return;}
    if(cmd==="exercise"){result(K.exercise(s,id));return;}
    if(cmd==="market-more"){filterLimit+=14;render();return;}
    if(cmd==="upgrade"){
      const f=K.finances(s),cost=id==="academy"?f.academy*85000:f.scout*42000;
      if(!["academy","scout"].includes(id)||f[id]>=3||f.transfer<cost){result("Das Budget reicht für den Ausbau nicht.");return;}
      f.transfer-=cost;f[id]++;K.transaction(s,s.club,"Infrastruktur",-cost,id==="academy"?"Jugendakademie":"Scouting");result("Ausbau abgeschlossen.");return;
    }
    if(cmd==="retire-confirm"){dialog={type:"retire"};render();return;}
    if(cmd==="retire"){dialog=null;view="records";result(T.retire(s));}
  }
  async function submit(form){
    const action=form.dataset.trainerForm,values=new FormData(form),data=Object.fromEntries(values),id=form.dataset.id;
    if(action==="creator"){
      busy=true;
      const identifier=typeof crypto.randomUUID==="function"?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2);
      try{s=T.make(data,identifier);if(!await persist()){s=null;throw Error("Der neue Spielstand konnte nicht gesichert werden.");}
        view=data.free?"home":"jobs";status="";pane="";dialog=null;}
      catch(error){status=error.message;}
      busy=false;render();window.scrollTo(0,0);return;
    }
    if(!s)return;
    if(action==="apply"){result(T.apply(s,+data.club));return;}
    if(action==="tactics"){s.tactics=M.tactic(data);syncPreview();result("Taktik gespeichert.");return;}
    if(action==="live-tactic"){M.configure(s.match,data);result("Taktik angepasst.");return;}
    if(action==="training"){s.training=+data.focus;s.intensity=+data.intensity;result("Trainingsplan gespeichert.");return;}
    if(action==="individual"){s.individual[id]=+data.focus;result("Individueller Schwerpunkt gespeichert.");return;}
    if(action==="nominate"){result(T.nominations(s,values.getAll("players")));return;}
    if(action==="market-search"){query=data;filterLimit=16;render();return;}
    if(action==="scout"){const [label,preset]=poolTypes[+data.type];result(K.startScout(s,{...preset,label}));return;}
    if(action==="club-offer"){result(K.askClub(s,id,data));return;}
    if(action==="offer-player"){
      const message=K.playerOffer(s,id,data);
      if(message==="Transfer abgeschlossen.")T.press(s,"Pressekonferenz zum Transfer","Welche Rolle soll "+(K.find(s,id)?.name||"der Neuzugang")+" in der Mannschaft einnehmen?");
      result(message);return;
    }
    if(action==="renew-player"){
      const message=K.playerOffer(s,id,data,true);
      if(message==="Vertrag verlängert.")for(const item of Object.values(I.state(s).items))if(item.route==="renew"&&item.key===id)I.finish(s,item.id,"done",message);
      result(message);return;
    }
  }
  function click(e){
    if(!visible)return;
    const target=e.target.closest("[data-trainer]");
    if(!target||target.disabled)return;
    e.preventDefault();command(target.dataset.trainer,target.dataset.id);
  }
  main.addEventListener("click",click);nav.addEventListener("click",click);
  main.addEventListener("submit",e=>{
    if(!visible||busy||!e.target.dataset.trainerForm)return;
    e.preventDefault();submit(e.target);
  });
  main.addEventListener("change",e=>{
    if(!visible)return;
    if(e.target.form?.dataset.trainerForm==="creator"){
      const fields=Object.fromEntries(new FormData(e.target.form));
      q("#trainer-creator-face").innerHTML=ownFace({...fields,portrait:+fields.portrait,age:+fields.age,name:fields.first+" "+fields.last},"portrait-large");return;
    }
    if(!s)return;
    if(e.target.id==="trainer-league"){leagueKey=e.target.value;render();}
    if(e.target.id==="trainer-cup"){pickedCup=e.target.value;render();}
    if(e.target.id==="trainer-highlights"){s.highlights=e.target.checked;if(!s.highlights)skipHighlight();persist();render();}
    if(e.target.id==="trainer-formation"){s.tactics.formation=e.target.value;syncPreview();result("Formation eingestellt.");}
  });
  main.addEventListener("dragstart",e=>{const el=e.target.closest("[data-trainer=slot]");if(visible&&el)e.dataTransfer.setData("text/plain",el.dataset.id);});
  main.addEventListener("dragover",e=>{if(visible&&e.target.closest("[data-trainer=slot]"))e.preventDefault();});
  main.addEventListener("drop",e=>{
    const el=e.target.closest("[data-trainer=slot]"),from=e.dataTransfer.getData("text/plain");
    if(!visible||!el||!/^([0-9]|10)$/.test(from))return;
    e.preventDefault();switchSlot(+from,+el.dataset.id);
  });
  document.addEventListener("visibilitychange",()=>{
    if(!visible||!s||!document.hidden)return;
    if(s.match?.phase==="live"){s.match.paused=true;clearTimeout(timer);}
    persist();
  });
  document.addEventListener("visibilitychange",()=>{
    if(visible&&s&&!document.hidden)render();
  });
  async function enter(){
    visible=true;s=null;view="saves";pane="";dialog=null;status="";query={};
    await loadList();render();
  }
  return {enter,render,persist,busy:()=>busy||!!dialog||view==="creator"||!!s?.match&&!s.match.settled};
};
