/* STARTELF career hub pages. All controls use the existing action dispatcher. */
"use strict";
globalThis.StartelfLifeUI=function StartelfLifeUI(L,E,H){
  const {D,F}=L,{safe,button,heading,money,date,club,trophy}=H;
  const pages={
    private:{title:"Privatleben",tile:0,parent:"more"},
    finance:{title:"Finanzen",tile:1,parent:"more"},
    hall:{title:"Hall of Fame",tile:2,parent:"more"},
    medical:{title:"Medizinische Betreuung",tile:3,parent:"training"},
    facilities:{title:"Trainingszentrum",tile:4,parent:"training"},
    transfers:{title:"Transfers",tile:5,parent:"world"},
    rivals:{title:"Rivalitäten",tile:6,parent:"world"},
    awards:{title:"Auszeichnungen",tile:7,parent:"world"},
    squad:{title:"Mannschaft",tile:8,parent:"career"},
    legend:{title:"Vereinsstatus",tile:9,parent:"career"},
    press:{title:"Interviews",tile:10,parent:"career"},
    sponsors:{title:"Sponsoren",tile:11,parent:"career"},
    coach:{title:"Vereinstrainer",tile:12,parent:"career"},
    advisor:{title:"Spielerberater",tile:13,parent:"career"},
    contract:{title:"Mein Vertrag",tile:14,parent:"career"},
    events:{title:"Karriereereignisse",tile:15,parent:"career"},
    farewell:{title:"Karriereabschluss",tile:2,parent:"more"},
  };
  const pageGroups={career:["contract","advisor","sponsors","squad","legend","press","events"],training:["medical","facilities"],world:["transfers","rivals","awards"],more:["private","finance","hall"]};
  const book=globalThis.STARTELF_AWARD_ART||{};
  const officialAwards={"golden-boy":"https://www.goldenboyaward.com/winner/lamine-yamal"};
  const dimensions={sections:[4,4],advisors:[5,4]};
  function art(key,tile,extra=""){
    const [cols,rows]=dimensions[key],x=tile%cols,y=Math.floor(tile/cols);
    return `<span aria-hidden="true" class="life-art art-${key} ${extra}" style="--art-size:${cols*100}% ${rows*100}%;--art-x:${x*100/(cols-1)}%;--art-y:${y*100/(rows-1)}%"></span>`;
  }
  function productImage(id){
    return `<img class="product-art" src="./life-art/products/${safe(id)}.webp" width="1080" height="720" loading="lazy" decoding="async" alt="">`;
  }
  function tile(id,indicator=""){
    const p=pages[id];
    return `<button class="life-tile" data-action="life-open-${id}">${art("sections",p.tile)}<strong>${safe(p.title)}</strong>${indicator?`<small>${safe(indicator)}</small>`:""}</button>`;
  }
  const action=(label,id,style="compact",disabled=false)=>button(safe(label),"life-"+id,style,disabled);
  const open=(label,id,style="compact")=>action(label,"open-"+id,style);
  const card=(title,body)=>`<section class="card life-card"><h2>${safe(title)}</h2>${body}</section>`;
  const message=text=>`<p class="muted">${safe(text)}</p>`;
  const rows=list=>`<dl class="life-terms">${list.map(([name,value])=>`<div><dt>${safe(name)}</dt><dd>${safe(value)}</dd></div>`).join("")}</dl>`;
  function groups(s,key){
    const l=L.ensure(s);
    const status={events:l.events.filter(x=>x.answer===null).length,press:l.interviews.filter(x=>x.answer===null).length};
    return `<section class="card life-links" aria-label="Karrierebereiche">${pageGroups[key].map(id=>tile(id,status[id]?"Offen · "+status[id]:"")).join("")}</section>`;
  }
  const termLabel=(key,value)=>key==="role"?D.roles[value]||"–":key==="years"||key==="option"?value+" Jahre":key==="raise"?value+" %":money(value);
  function offer(s,o,season=false){
    if(!o)return "";
    const target=club(o.id);
    return `<section class="card life-offer"><div class="label">${o.type==="loan"?"Leihe":o.type==="renew"?"Verlängerung":"Vereinsangebot"}</div><h2>${safe(target.name)}</h2>
      <p>${safe(o.reply||o.reason||"")}</p><p class="muted">${money(o.terms?.weekly??F.weekly(o.salary))} pro Woche · ${o.years} Jahre</p>
      ${action("Vertrag ansehen & verhandeln",season?"season-"+o.id:"open-contract","primary wide")}</section>`;
  }
  function contract(s,o){
    const active=F.contract(s),l=s.life;
    const profile=active?rows([["Verein",club(active.club).name],["Beginn",date(active.start)],["Vertragsende",date(active.end)],
      ["Wochengehalt",money(active.terms.weekly)],["Nächste Gehaltszahlung",active.active?date(active.nextPay):"—"]]):message("Du hast derzeit keinen aktiven Vertrag.");
    const panel=card("Aktueller Spielervertrag",profile+(active?`<details class="stat-details"><summary>Prämien, Optionen und Vertragsdetails</summary>${rows(F.statusFields.slice(1).map(([field,label])=>[label,termLabel(field,active.terms[field])]))}</details>`:"")
      +`<div class="row">${!s.freeAgent&&!l.retired?button("Verlängerung anfragen","talk-renew","compact")+button("Wechsel anfragen","talk-transfer","compact"):""}${s.freeAgent&&!l.retired?button("Probetraining","trial","compact",!!o):""}${active&&active.terms.option&&F.hasContract(s)?action("Verlängerungsoption ziehen","option"):""}</div>`);
    if(!o?.terms)return panel;
    const prefix=o.negotiations?"Gegenangebot "+o.negotiations:"Erstes Angebot";
    return panel+card(club(o.id).name+" · "+prefix,`<p>${safe(o.reply||o.reason||"")}</p><p class="muted">Gültig bis ${date(o.expires)} · ${safe(o.type==="loan"?"Leihe":o.type==="renew"?"Verlängerung":"Wechsel")}${o.fee?" · Ablöse "+money(o.fee):""}</p>
      ${rows(F.statusFields.map(([field,label])=>[label,termLabel(field,o.terms[field])]))}
      <div class="row">${button("Vertrag unterschreiben","offer-accept","primary")}${button("Ablehnen","offer-decline","compact")}</div>
      <form class="life-form" id="life-negotiate"><h3>Dein Gegenangebot</h3><div class="form-grid">${F.statusFields.map(([field,label])=>`<label>${safe(label)}${field==="role"?`<select name="role">${D.roles.map((r,i)=>`<option value="${i}" ${i===o.terms.role?"selected":""}>${safe(r)}</option>`).join("")}</select>`:
        `<input type="number" inputmode="numeric" name="${field}" min="${field==="weekly"||field==="years"?1:0}" ${field==="years"?'max="5"':field==="raise"?'max="20"':field==="option"?'max="2"':""} value="${o.terms[field]}" required>`}</label>`).join("")}</div><button class="wide" type="submit">Gegenangebot senden</button></form>`);
  }
  function advisor(s){
    const l=s.life,active=D.advisors[l.advisor];
    return card(active?.name||"Spielerberater auswählen",rows([["Bekanntheit",Math.round(l.fame)+" / 100"],["Reputation",Math.round(l.reputation)+" / 100"],["Provision",active?active.fee+" %":"—"]]))+
      `<div class="life-cards">${D.advisors.map(a=>{
        const ready=l.fame>=a.fame&&l.reputation>=a.reputation&&(s.matches||0)>=a.tier*9;
        return card(a.name,`<div class="life-item">${art("advisors",a.avatar)}<div><b>${safe(a.label)}</b><p class="muted">${a.fee} % Provision</p></div></div>`+
          rows([["Verhandlungsgeschick",a.negotiation],["Kontakte national",a.domestic],["Kontakte international",a.international],["Sponsorensuche",a.sponsor],["Vertragsverhandlung",a.contracts],["Marktwertbonus",a.market+" %"],["Reputation erforderlich",a.reputation],["Bekanntheit erforderlich",a.fame],["Profispiele erforderlich",a.tier*9]])+
          action(active?.id===a.id?"Aktiv":ready?"Verpflichten":"Noch kein Interesse","advisor-"+a.id,"wide",!ready||active?.id===a.id||!!l.retired));
      }).join("")}</div>`;
  }
  function sponsorship(s,rating){
    const l=s.life,eligible=F.eligibleSponsors(s,rating);
    return `<div class="life-cards">${D.sponsors.map(sp=>{
      const existing=l.sponsors.findLast(x=>x.id===sp.id&&["active","renewal"].includes(x.status)),isActive=existing?.status==="active";
      const error=F.sponsorBlock(s,sp,rating,existing?.status==="renewal");
      const pay=existing?existing.monthly:sp.month;
      return card(sp.name,`<span class="label">${safe(sp.group)}</span>`+
        rows([["Monatsvergütung",money(pay)],["Einmalzahlung",money(sp.signing)],["Torprämie",money(sp.goal)],["Titelprämie",money(sp.title)],
          ["Beiträge pro Monat",isActive?existing.posts+" / "+sp.posts:sp.posts],["Mindestbekanntheit",sp.fame],["Mindesteinsätze",sp.games],["Exklusiv",sp.exclusive?"Ja, in dieser Kategorie":"Nein"],["Laufzeit",sp.months+" Monate"]])+
        (isActive?message("Aktiv bis "+date(existing.end)+" · Verwarnungen "+existing.strikes+"/3")+action("Werbebeitrag veröffentlichen","ad-"+sp.id,"wide",existing.postedDay===s.world.day||existing.posts>=Math.max(1,sp.posts)):
          action(existing?.status==="renewal"?"Verlängern":eligible.includes(sp)?"Unterschreiben":"Noch gesperrt","sponsor-"+sp.id+"-"+(existing?.status==="renewal"?1:0),"wide",!!error))+(error&&!isActive?`<p class="tiny muted">${safe(error)}</p>`:""));
    }).join("")}</div>`;
  }
  function privateLife(s,filter){
    const l=s.life,comfort=L.comforts(s);
    const filters=["Alle","Immobilien","Fahrzeuge","Luxus","Besitz"];
    return card("Dein Lebensstil",rows([["Kontostand",money(s.money)],["Zufriedenheit",Math.round(l.mood)+" / 100"],["Motivation",Math.round(l.motivation)+" / 100"],["Komfort",comfort.comfort+" / 14"]])
        +`<div class="row">${filters.map((id,i)=>action(id,"private-"+i,filter===id?"selected compact":"compact")).join("")}</div>`)
      +`<div class="life-cards">${D.goods.filter(g=>filter==="Alle"||g.group===filter||filter==="Besitz"&&l.properties[g.id]).map(g=>{
        const owned=l.properties[g.id],block=!owned&&(s.money<g.price+(g.price>=890?g.upkeep*3:0));
        return card(g.name,`${productImage(g.id)}<p>${safe(g.description)}</p>`+rows([[owned?"Kaufpreis bezahlt":g.id==="rental"?"Einzugskosten":"Preis",money(g.price)],["Unterhalt pro Monat",money(g.upkeep)],["Komfort",g.comfort],["Öffentliche Wirkung",g.fame]])+
          (owned?action(g.id==="rental"?"Miete kündigen":"Verkaufen · "+money(owned.paid*.7),"sell-"+g.id,"wide"):
            action(g.id==="holiday"?"Buchen":g.id==="rental"?"Mieten":"Kaufen","buy-"+g.id,"primary wide",block||l.retired)));
      }).join("")||message("Du besitzt noch keinen Gegenstand in dieser Ansicht.")}</div>`;
  }
  function chart(values){
    if(values.length<2)return message("Das Diagramm entsteht nach zwei Monatswerten.");
    const min=Math.min(...values.map(x=>x.value)),max=Math.max(...values.map(x=>x.value)),span=Math.max(1,max-min);
    const coords=values.map((p,i)=>[20+i*340/(values.length-1),23+85*(max-p.value)/span]);
    const pts=coords.map(p=>p.join(",")).join(" ");
    return `<svg class="life-chart" viewBox="0 0 380 130" role="img" aria-label="Vermögensentwicklung von ${safe(values[0].month)} bis ${safe(values.at(-1).month)}">
      <path d="M20 20 H360 M20 64 H360 M20 108 H360" fill="none" stroke="#71819c55"/>
      <polygon points="20,113 ${pts} 360,113" fill="#9ad7362c"></polygon><polyline points="${pts}" fill="none" stroke="#baf354" stroke-width="3" vector-effect="non-scaling-stroke"/>
      ${coords.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="2.8" fill="#ebffc0"><title>${safe(values[i].month+" · "+money(values[i].value))}</title></circle>`).join("")}
    </svg><div class="finance-chart-summary"><span>${safe(values[0].month)} – ${safe(values.at(-1).month)}</span><b>${safe(money(values.at(-1).value))}</b></div>`;
  }
  function finance(s,limit){
    const l=s.life,f=l.finance,now=E.iso(s.world.day).slice(0,7),month=f.months[now]||{incoming:0,outgoing:0};
    const values=Object.entries(f.months).filter(([id,x])=>x.net!==null&&id!==now).sort().slice(-23).map(([id,x])=>({month:id,value:x.net})).concat({month:now,value:F.net(s)});
    const balances=[
      ["Kontostand",s.money],["Nettovermögen",F.net(s)],
      ["Einnahmen im Monat",month.incoming],["Ausgaben im Monat",month.outgoing],
      ["Karriereverdienst",s.income||0],["Besitzwerte",F.assetValue(s)],
    ].map(([label,amount])=>[label,money(amount)]);
    const columnWidth=Math.max(136,...balances.map(([,amount])=>amount.length*13+16));
    return card("Dein Konto",`<dl class="finance-metrics" style="--finance-column-width:${columnWidth}px">${balances.map(([label,amount],index)=>`<div class="finance-metric${index===0?" finance-metric-balance":""}"><dt>${safe(label)}</dt><dd>${safe(amount)}</dd></div>`).join("")}</dl>`)
      +card("Vermögen nach Monaten",chart(values))
      +card("Laufende Verträge",rows([["Spielervertrag",F.hasContract(s)?money(l.contract.terms.weekly)+" pro Woche":"—"],["Sponsoring",l.sponsors.filter(x=>x.status==="active").length],["Spielerberater",D.advisors[l.advisor]?.name||"—"],["Personal Trainer",s.staff?.trainer?s.staff.trainer.remaining+" Einheiten":"—"],["Physio-Paket",s.staff?.physio?s.staff.physio.remaining+" Behandlungen":"—"],["Versicherung",l.insurance?"29 € pro Monat":"Inaktiv"]])+action(l.insurance?"Versicherung kündigen":"Versicherung aktivieren","insurance","compact",!!l.retired))
      +card("Transaktionshistorie",`<div class="table-scroll"><table class="league-table finance-transactions"><thead><tr><th>Datum</th><th>Buchung</th><th>Betrag</th></tr></thead><tbody>${f.transactions.slice(-limit).reverse().map(x=>`<tr><td>${date(x.day)}</td><td>${safe(x.label)}<br><small>${safe(x.type)}</small></td><td class="${x.n>0?"credit":"debit"}">${x.n>0?"+":""}${money(x.n)}</td></tr>`).join("")}</tbody></table></div>${f.transactions.length>limit?action("Ältere Buchungen","finance-more","wide"):""}${f.transactions.length?"":message("Die ersten Buchungen erscheinen mit Gehalt, Prämien und Ausgaben.")}`);
  }
  function medical(s){
    const l=s.life,i=l.injury,p=L.physical(s);
    return card(i?.name||"Gesundheit",rows([["Energie",Math.round(s.energy)+" %"],["Ermüdung",Math.round(l.fatigue)+" %"],["Geplante Rückkehr",i?date(i.until):"Einsatzbereit"],["Ausfallzeit",i?Math.max(0,i.until-s.world.day)+" Tage":"—"],["Verletzungsprävention",Math.round(l.prevention)+" / 100"]])
      +`<div class="row">${i?action("Spielanalyse statt Feldtraining","analyse","compact",s.training)+action("Vorzeitiges Comeback","comeback","compact",i.severity>1||i.until-s.world.day>Math.min(6,Math.ceil(i.original*.37))||l.clearanceUntil>=s.world.day):""}${button("Regenerieren","rest","compact",s.energy>=100)}${button("Physio-Pakete","open-staff","compact")}</div>`)
      +card("Körper und Erfahrung",rows([["Geschwindigkeit",p.pace],["Ausdauer",p.stamina],["Beschleunigung",p.acceleration],["Beweglichkeit",p.agility],["Regeneration",p.recovery],["Spielübersicht",p.vision],["Stellungsspiel",p.positioning],["Entscheidungen",p.decision],["Führung",p.leadership],["Technik",p.technique]]))
      +card("Trainingsintensität",`<div class="row">${[["light","Leicht"],["normal","Normal"],["intense","Intensiv"]].map(([k,v])=>action(v,"intensity-"+k,l.training===k?"selected compact":"compact",!!l.retired)).join("")}</div>`)
      +`<div class="life-cards">${D.specialists.map(x=>card(x.name,rows([["Preis",money(x.price)],["Qualität",x.quality+" / 100"],["Reha-Zeitersparnis",x.days+" Tage je Behandlung, abhängig von der Verletzung"],["Prävention",x.prevention+" / 100"]])+action("Behandlung buchen","rehab-"+x.id,"wide",s.money<x.price||l.rehabDay===s.world.day||(!i&&!x.price)||!!l.retired))).join("")}</div>`
      +card("Verletzungshistorie",l.injuries.length?rows(l.injuries.slice().reverse().map(x=>[x.name,date(x.start)+" · "+x.original+" Tage"])):message("Deine Verletzungshistorie ist leer."));
  }
  function facilities(s){
    const l=s.life;
    return `<div class="life-cards">${D.facilities.map(f=>{
      const level=l.facilities[f.id]||0,price=L.facilityPrice(f,level);
      return card(f.name,productImage(f.id)+rows([["Ausbaustufe",level+" / 3"],["Nächste Stufe",level>=3?"Maximum":money(price)],["Unterhalt je Stufe",money(f.upkeep)+" pro Monat"],["Wirkung",f.skills.length?"Zusätzliche Fähigkeitspunkte im Spezialtraining":"Regeneration und Prävention"]])
       +action(level?"Ausbauen":"Errichten","facility-"+f.id,"primary wide",level>=3||s.money<price+f.upkeep*(level+1)*6||!!l.retired));
    }).join("")}</div>`;
  }
  function coach(s){
    const m=E.people.coach(s.world,s.club);
    return card(m.name,rows([["Verein",club(s.club).name],["Im Amt seit",date(m.since)],["Grundordnung",m.formation],["Ausrichtung",m.style],
      ["Offensivdrang",m.attack+" / 100"],["Nachwuchsförderung",m.youth+" / 100"],["Disziplin",m.discipline+" / 100"],["Erfahrung",m.experience+" / 100"],
      ["Reputation",m.reputation+" / 100"],["Schwerpunkt im Training",m.training],["Trainervertrauen",s.trust+" %"]])
      +button("Perspektive besprechen","talk-perspective","compact",!!s.life.retired))
      +card("Trainerkarriere",rows(m.career.slice().reverse().map(([id,day])=>[club(id).name,date(day)])));
  }
  function squad(s){
    const l=s.life,here=E.people.squad(s.world,s.club),present=new Set(here.map(x=>x.id));
    const old=Object.keys(l.relations).filter(id=>!present.has(id)).map(id=>E.people.person(s.world,id)).filter(Boolean).slice(0,12);
    const leader=l.role>=7&&!l.retired,select=`<label>Ansprechperson<select id="life-teammate">${here.map(p=>`<option value="${safe(p.id)}">${safe(p.name)}</option>`).join("")}</select></label>`;
    return card(D.roles[l.role],rows([["Mannschaftschemie",Math.round(l.chem)+" / 100"],["Führung",Math.round(l.lead)+" / 100"],["Trainervertrauen",s.trust+" / 100"]])
      +select+`<div class="row">${action("Gemeinsame Aktivität","team-together")}${leader?[["motivate","Motivieren"],["support","Mitspieler unterstützen"],["mediate","Konflikt lösen"],["coach","Mit Trainer sprechen"],["press","Mannschaft vertreten"]].map(([k,v])=>action(v,"team-"+k)).join(""):""}</div>`+open("Vereinstrainer ansehen","coach"))
      +card("Beziehungen",`<div class="table-scroll"><table class="league-table"><thead><tr><th>Mitspieler</th><th>Position</th><th>Stärke</th><th>Verhältnis</th></tr></thead><tbody>${here.concat(old).map(p=>`<tr><td>${safe(p.name)}${present.has(p.id)?"":'<br><small>Früherer Mitspieler</small>'}</td><td>${p.position}</td><td>${p.rating}</td><td>${D.relations[L.relationRank(l.relations[p.id]?.value)]}</td></tr>`).join("")}</tbody></table></div>`);
  }
  function legend(s){
    const l=s.life;L.legend(s);
    return Object.entries(l.legends).sort(([a],[b])=>a==s.club?-1:b==s.club?1:0).map(([id,x])=>card(club(+id).name,
      `<p><b>${D.legends[x.rank]}</b></p>`+rows([["Spiele",x.mp],["Tore",x.g],["Vorlagen",x.a],["Titel",x.titles],["Finalspiele",x.finals],["Derbysiege",x.derbies],["Trikotverkäufe",x.shirtSales],["Ansehen",Math.round(x.points)]])
        +(x.achievements.length?rows(x.achievements.map(a=>[a.honor,date(a.day)])):""))).join("");
  }
  function rivals(s,rating,market){
    const l=s.life;
    return l.rivals.map(rival=>{
      const p=E.people.person(s.world,rival.id)||rival.profile;if(!p)return "";
      const awards=Object.values(l.awards).filter(x=>x.settled&&x.winners.includes(p.id)).length;
      const cells=[["Gesamtstärke",rating,p.rating],["Marktwert",money(market),money(p.market)],["Einsätze",s.matches,p.games],["Tore",s.goals,p.goals],["Vorlagen",s.assists,p.assists],
        ["Titel",Object.keys(l.titles).length,p.titles],["Auszeichnungen",l.personalAwards.length,awards],["Verein",club(s.club).name,club(p.club).name],["Karrierealter",s.age,p.age]];
      return card(p.name,`<p>${safe(rival.reason)} · ${rival.meetings} Begegnungen seit ${date(rival.since)}</p><div class="table-scroll"><table class="league-table"><thead><tr><th>Vergleich</th><th>${safe(s.name)}</th><th>${safe(p.name)}</th></tr></thead><tbody>${cells.map(row=>`<tr>${row.map(x=>`<td>${safe(x??"—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`+
      (rival.timeline?.length?`<details class="stat-details"><summary>Karriereentwicklung und Transfers</summary>${rows(rival.timeline.slice(-12).reverse().map(x=>[date(x.day),club(x.club).name+" · "+x.rating+" GES · "+x.g+" Tore"]))}${rows((rival.transfers||[]).map(x=>[date(x.day),club(x.from).name+" → "+club(x.to).name]))}</details>`:""));
    }).join("")||card("Persönliche Rivalen",message("Rivalitäten entstehen etwa bei Duellen, Torjägerlisten und Konkurrenz im Kader."));
  }
  function interviews(s){
    const l=s.life;
    return l.interviews.slice().reverse().map(x=>card(x.subject,`<p class="tiny muted">${date(x.day)}</p><p><b>${safe(x.prompt)}</b></p>`
      +(x.answer===null?`<div class="stack">${D.answers.map(([label,body],i)=>button(`<b>${safe(label)}</b><small>${safe(body)}</small>`,"life-interview-"+encodeURIComponent(x.id)+"~"+i,"life-choice wide")).join("")}</div>`:
        message(D.answers[x.answer]?.[1]||"Interview geschlossen.")))).join("")||card("Pressepostfach",message("Einladungen erscheinen nach wichtigen Spielen, Transfers oder Auszeichnungen."));
  }
  function events(s){
    const l=s.life;
    return l.events.slice().reverse().map(x=>{
      const d=D.events.find(e=>e.id===x.type);if(!d)return "";
      return card(d.title,`<p class="tiny muted">${date(x.day)}</p><p>${safe(D.channels[Math.floor(x.variant/4)]+" "+d.body+" "+(x.context?x.context+". ":"")+D.eventTones[x.variant%4])}</p>`+
        (x.answer===null?`<div class="stack">${d.choices.map(([label],i)=>action(label,"event-"+encodeURIComponent(x.id)+"~"+i,"wide")).join("")}</div>`:message(d.choices[x.answer]?.[0]||"Das Ereignis ist abgeschlossen.")));
    }).join("")||card("Karrierepostfach",message("Angebote, Gespräche und Entscheidungen entstehen im Verlauf deiner Karriere."));
  }
  function photo(id,context=""){
    const key=id==="scorer"?(/^premier league/i.test(context)?"scorer-en":/^la liga/i.test(context)?"scorer-es":/bundesliga/i.test(context)?"scorer":""):id;
    return book[key];
  }
  function awardArt(id,context=""){
    const source=photo(id,context);
    if(!source)return "";
    return `<img class="life-award-picture" src="./life-art/${safe(source.file)}" alt="${safe(source.caption||D.awards.find(x=>x.id===id)?.name||"Trophäe")}" width="220" height="230" decoding="async" loading="eager">`;
  }
  function awards(s,selected,filter,animate){
    const l=s.life,rec=l.awards[selected],list=Object.values(l.awards).filter(x=>!filter||x.award===filter).sort((a,b)=>b.day-a.day);
    if(rec){
      const team=D.awards.find(a=>a.id===rec.award)?.team;
      const winners=rec.nominations.filter(x=>rec.winners.includes(x.id));
      const persons=team?winners.map(x=>x.name).join(" · "):winners[0]?.name||"—";
      const names=rec.settled?rec.nominations:rec.nominations.slice().sort((a,b)=>a.name.localeCompare(b.name,"de"));
      const actual=photo(rec.award,rec.context)?.caption,official=officialAwards[rec.award];
      return open("Alle Auszeichnungen","awards")+card(rec.name+" · "+rec.context,`<div class="life-ceremony ${animate?"announcing":""}">
        ${awardArt(rec.award,rec.context)||art("sections",7,"award-symbol")}
        ${animate?`<span class="award-countdown" aria-hidden="true"><i>3</i><i>2</i><i>1</i></span><div class="life-confetti" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--i:${i}"></i>`).join("")}</div>`:""}
        <div class="life-winner"><p class="label">${rec.settled?(team?"Mannschaftsauswahl":"Gewinner"):"Preisverleihung · "+date(rec.day)}</p><h2>${rec.settled?safe(persons):"Die Nominierten"}</h2>${actual?`<small class="award-photo-caption">${safe(actual)}</small>`:""}</div></div>`+
        (rec.settled&&!animate?action("Preisverleihung ansehen","ceremony-"+encodeURIComponent(rec.id),"primary wide"):"")+
        `<div class="table-scroll"><table class="league-table"><thead><tr><th>Spieler</th><th>Tore</th><th>Vorlagen</th><th>Einsätze</th><th>Wertung</th></tr></thead><tbody>${names.map(x=>`<tr class="${x.id==="player"?"my-club":""}"><td>${safe(x.name)}</td><td>${x.g}</td><td>${x.a}</td><td>${x.mp}</td><td>${rec.settled?x.score:"—"}</td></tr>`).join("")}</tbody></table></div>`);
    }
    const credits=Object.values(book).map(x=>`<li><a href="${safe(x.source)}" target="_blank" rel="noopener noreferrer">${safe(x.caption||x.title)}</a> · ${safe(x.author)} · ${x.licenseUrl?`<a href="${safe(x.licenseUrl)}" target="_blank" rel="noopener noreferrer">${safe(x.license)}</a>`:safe(x.license)}</li>`).join("");
    return card("Auszeichnungen im Überblick",`<label>Preis<select id="life-award-filter"><option value="">Alle Auszeichnungen</option>${D.awards.map(x=>`<option value="${x.id}" ${filter===x.id?"selected":""}>${safe(x.name)}</option>`).join("")}</select></label>
      <p>${l.personalAwards.length} persönliche Auszeichnungen im Karrierearchiv</p>`
      +list.slice(0,46).map(x=>`<article class="life-summary"><div><b>${safe(x.name)}</b><p class="muted">${safe(x.context)} · ${date(x.day)}${x.winners.includes("player")&&x.settled?" · Gewonnen":""}</p></div>
        ${action(x.settled?"Ergebnis":"Nominierungen","award-"+encodeURIComponent(x.id))}</article>`).join("")+
      (list.length?"":message("Die ersten Nominierungen erscheinen nach abgeschlossenen Spielzeiten und Wettbewerben."))+
      `<details class="stat-details"><summary>Bildnachweise</summary><ul>${credits}</ul></details>`);
  }
  function careerSummary(x){
    return rows([["Karrierebewertung",x.score+" / 100"],["Karriereende",date(x.day)+" · "+x.age+" Jahre"],["Karriereverdienst",money(x.income)],["Nettovermögen",money(x.assets)],["Spiele",x.matches],["Tore",x.goals],["Vorlagen",x.assists],["Länderspiele",x.caps],["Länderspieltore",x.nationalGoals],["Länderspielvorlagen",x.nationalAssists],["Rekordtore in einem Spiel",x.records.goalsMatch||0],["Höchste Spielnote",x.records.rating||"—"]])+
    `<h3>Vereine und Legendenstatus</h3>${rows(x.clubs.map(c=>[c.name,D.legends[c.rank]]))}<h3>Titel und Auszeichnungen</h3><div class="life-honors">${x.trophies.map(t=>`<article>${trophy(t.key)}<span>${safe(t.name)}</span></article>`).join("")}${x.awards.map(a=>`<article>${awardArt(a.award,a.context)}<span>${safe(a.name+" · "+a.context)}</span></article>`).join("")||""}</div>`;
  }
  function hall(s,history){
    const compare=history.slice(0,16);
    const chartRows=["score","matches","goals","assists","caps","income"];
    return (s&&!s.life.retired?card("Deine aktive Karriere",open("Karriereabschluss öffnen","farewell","wide")):"")+
      (compare.length?card("Karrieren im Vergleich",`<div class="table-scroll"><table class="league-table"><thead><tr><th>Spieler</th><th>Bewertung</th><th>Spiele</th><th>Tore</th><th>Vorlagen</th><th>Länderspiele</th><th>Verdienst</th></tr></thead><tbody>${compare.map(x=>`<tr><td>${safe(x.name)}</td>${chartRows.map(k=>`<td>${safe(k==="income"?money(x[k]):x[k]??0)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`):"")+
      (history.map(x=>card(x.name,`<details class="stat-details"><summary>Karrierehöhepunkte</summary>${careerSummary(x)}</details>`)).join("")||card("Abgeschlossene Karrieren",message("Abgeschlossene Karrieren bleiben hier zum Vergleichen erhalten.")));
  }
  function farewell(s,confirm){
    const l=s.life;
    if(l.retired)return card("Deine Abschiedsfeier",`<div class="life-ceremony farewell-ceremony">${art("sections",2,"award-symbol")}<h2>${safe(s.name)}</h2><p>${l.retired.farewell?"Letzter Auftritt vor deinem Heimblock":"Die Fußballwelt verabschiedet sich"}</p></div>`+careerSummary(l.retired)+open("Hall of Fame","hall","primary wide"));
    return card("Deine Abschiedsmöglichkeiten",message(l.farewell?.played?"Dein Abschiedsspiel wurde gespielt.":l.farewell?"Dein nächstes Ligaspiel ist als Abschiedsspiel geplant.":"Du kannst deinen nächsten Ligaspieltag zum Abschiedsspiel machen oder deine Karriere direkt beenden.")+
      `<div class="row">${!s.freeAgent&&!l.farewell?action("Abschiedsspiel planen","farewell-plan","compact",(s.matches||0)<5):""}${l.farewell&&!l.farewell.played?action("Abschiedsspiel absagen","farewell-cancel"):""}</div>`+
      (confirm?message("Mit deiner Bestätigung endet die aktive Karriere und die Abschlussdaten werden dauerhaft gespeichert.")+action("Karriere endgültig beenden","retire-now","primary wide"):action("Karriereende vorbereiten","retire-confirm","wide",(s.matches||0)+(s.youthMatches||0)<5)));
  }
  function transfers(s,offers){
    return card("Transfermarkt",rows([["Marktwert",money(H.market())],["Verein",club(s.club).name],["Vertragsende",date(s.contractEnd)]])
      +`<div class="row">${s.freeAgent?button("Probetraining suchen","trial","compact",!!s.offer):button("Wechsel prüfen","talk-transfer","compact",!!s.offer)+button("Leihe anfragen","talk-loan","compact",!!s.offer)+(s.age>=29?button("Karriereausklang in einer schwächeren Liga","talk-late","compact",!!s.offer):"")}${open("Mein Vertrag","contract")}</div>`)
      +offer(s,s.offer)+offers.map(o=>offer(s,o,true)).join("");
  }
  function view(s,id,options={}){
    const {rating=0,market=0,selected="",filter="",animate=false,history=[],confirm=false,offers=[],limit=20}=options;
    const p=pages[id]||pages.contract,active=s?.life;
    const render={contract:()=>contract(s,s.offer),advisor:()=>advisor(s),sponsors:()=>sponsorship(s,rating),squad:()=>squad(s),
      legend:()=>legend(s),coach:()=>coach(s),press:()=>interviews(s),events:()=>events(s),medical:()=>medical(s),facilities:()=>facilities(s),
      private:()=>privateLife(s,filter||"Alle"),finance:()=>finance(s,limit),rivals:()=>rivals(s,rating,market),
      awards:()=>awards(s,selected,filter,animate),transfers:()=>transfers(s,offers),hall:()=>hall(s,history),farewell:()=>farewell(s,confirm)};
    const back=active?action("Zur Übersicht","back-"+p.parent,"compact"):button("Hauptmenü","main-menu","compact");
    return `<div class="life-page"><div class="life-page-head">${art("sections",p.tile)}<div>${heading(p.title)}${back}</div></div>${render[id]()}</div>`;
  }
  return {pages,groups,tile,art,awardArt,view,offer,contract};
};
