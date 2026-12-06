/* Inbox list, individual activities and full-screen decisions. */
"use strict";
globalThis.StartelfInboxUI=function StartelfInboxUI(I,H){
  const {safe,date,money,logo,trainerPortrait}=H;
  const sorting=[["new","Neueste zuerst"],["urgent","Dringende zuerst"],["old","Älteste zuerst"]];
  const filters=[["inbox","Eingang"],["todo","Aufgaben"],["read","Gelesen"],["archive","Archiv"]];
  const icons={event:"★",training:"↗",medical:"✚",contract:"▤",sponsor:"◈",team:"♟",nation:"⚑",money:"€",award:"★",competition:"⚽",other:"✉"};
  const statuses={open:"Offen",done:"Erledigt",declined:"Abgelehnt",expired:"Abgelaufen",info:"Information"};
  const label={event:"Jetzt beantworten",training:"Training starten",trainer:"Vertrag verlängern",
    offer:"Angebot prüfen",sponsor:"Angebot ansehen",award:"Preisverleihung",fixture:"Spiel ansehen",interview:"Interview öffnen",
    rehab:"Behandlung ansehen", "club-contract":"Vertrag ansehen","team-session":"Aktivität wählen"};
  const bt=(text,action,style="",disabled=false)=>`<button type="button" class="${style}" data-action="${safe(action)}"${disabled?" disabled":""}>${safe(text)}</button>`;
  const encoded=id=>encodeURIComponent(id);
  const img=(m,cls="")=>`<img class="${cls}" src="./life-art/inbox/${m.art||I.categories[m.category]?.[1]||"personal"}-${m.variant||1}.webp" alt="" decoding="async" loading="eager">`;
  const avatar=m=>m.club!==undefined?logo(m.club):m.category==="event"||m.task==="trainer"?`<span aria-hidden="true">${icons[m.category]}</span>${img(m,"inbox-avatar-art")}`:`<span aria-hidden="true">${icons[m.category]||"✉"}</span>`;
  const tab=(v,action,current)=>`<button type="button" data-action="${action}" aria-pressed="${current}">${safe(v)}</button>`;
  function listing(s,controls){
    const entries=I.list(s,controls),count=I.count(s);
    const hasUnread=Object.values(I.state(s).items).some(m=>!m.archived&&!m.read);
    const activeFilters=!!controls.category||!!controls.query||controls.sort!=="new"||["read","archive"].includes(controls.filter);
    const options=(pairs,current)=>pairs.map(([value,title])=>`<option value="${safe(value)}"${current===value?" selected":""}>${safe(title)}</option>`).join("");
    return `<section class="inbox-page"><header class="inbox-header">
       <img src="./icons/nav-inbox.webp" width="56" height="56" alt=""><h1>Posteingang ${count?`<span class="inbox-title-count">${count>99?"99+":count}</span>`:""}</h1>
       ${bt("Alle gelesen","inbox-read-all","inbox-secondary inbox-read-all",!hasUnread)}</header>
       <div class="inbox-content">
         <div class="inbox-filters" aria-label="Nachrichtenfilter">
           ${filters.slice(0,2).map(([k,v])=>tab(v,"inbox-filter-"+k,controls.filter===k)).join("")}
         </div>
         <details id="inbox-filters-more" class="inbox-filter-options"${controls.advanced?" open":""}>
           <summary>Filtern und suchen${activeFilters?' <small>Aktiv</small>':""}</summary>
           <div class="inbox-filter-fields">
             <div class="inbox-filters inbox-history-views" aria-label="Weitere Nachrichtenansichten">
               ${filters.slice(2).map(([k,v])=>tab(v,"inbox-filter-"+k,controls.filter===k)).join("")}
             </div>
             <label>Kategorie<select id="inbox-category">${options([["","Alle Kategorien"],...Object.entries(I.categories).map(([id,[label]])=>[id,label])],controls.category)}</select></label>
             <label>Sortierung<select id="inbox-order">${options(sorting,controls.sort)}</select></label>
             <label class="inbox-search-field">Suche<input id="inbox-search" type="search" enterkeyhint="search" value="${safe(controls.query)}" autocomplete="off"></label>
           </div>
         </details>
         <div class="inbox-list" id="inbox-messages">${rows(entries,s.world.day,controls.limit)}</div>
       </div></section>`;
  }
  function rows(entries,day,limit){
    const content=entries.slice(0,limit).map(m=>{
      const due=I.open(m)&&Number.isInteger(m.due)?m.due-day:null;
      const dueLabel=due===null?"":due<=0?"Heute fällig":`Noch ${due} ${due===1?"Tag":"Tage"}`;
      const required=I.requiresAction(m);
      return `<article class="inbox-message${m.read?"":" unread"}${m.urgent?" urgent":""}${m.priority>=2?" important":""}">
      <button type="button" class="inbox-message-link" data-action="inbox-open-${encoded(m.id)}">
        <span class="inbox-avatar">${avatar(m)}</span>
        <span class="inbox-message-copy">
          <span class="inbox-meta">${safe(m.sender)} · ${safe(I.categories[m.category]?.[0]||"Sonstiges")}</span>
          <strong>${safe(m.title)}</strong><span class="inbox-preview">${safe(m.body)}</span>
        </span>
        <span class="inbox-message-actions">
          <span class="inbox-date">${date(m.created)}${m.read?"":'<i aria-label="Ungelesen"></i>'}</span>
          ${required?'<span class="inbox-required">Aktion nötig</span>':""}
          ${dueLabel?`<span class="inbox-deadline">${dueLabel}</span>`:""}
          ${I.open(m)?`<span class="inbox-message-action">${safe(label[m.task]||"Öffnen")}</span>`:
            m.status!=="info"?`<span class="inbox-status ${m.status}">${statuses[m.status]||"Erledigt"}</span>`:""}
        </span>
      </button></article>`;
    }).join("");
    return content+(entries.length>limit?bt("Weitere Nachrichten","inbox-more","inbox-secondary"):"")||'<p class="inbox-empty">In dieser Ansicht gibt es keine Nachrichten.</p>';
  }
  function effects(entries){
    return entries.length?`<span class="inbox-effects" role="list">${entries.map(x=>`<span role="listitem" class="inbox-impact ${x.tone||"conditional"}"><span>${safe(x.label)}</span>${x.value!==undefined?`<strong>${safe(x.value)}</strong>`:""}</span>`).join("")}</span>`:"";
  }
  function details(s,m,c){
    const due=I.open(m)&&Number.isInteger(m.due)?m.due-s.world.day:null;
    return `<article class="inbox-detail"><header class="inbox-detail-header"><div class="inbox-avatar">${avatar(m)}</div><div><span class="inbox-meta">${safe(m.sender)} · ${date(m.created)}</span><h2>${safe(m.title)}</h2>
      <p class="inbox-meta">${safe(I.categories[m.category]?.[0])} · ${m.urgent?"Dringend":m.priority===2?"Wichtig":m.priority===1?"Normal":"Information"} · ${statuses[m.status]||"Erledigt"}</p></div></header>
      ${due===null?"":`<p class="inbox-deadline">Frist ${date(m.due)} · ${due<=0?"Heute fällig":`noch ${due} ${due===1?"Tag":"Tage"}`}</p>`}
      <p>${safe(m.body)}</p>${m.note?`<p class="inbox-response" role="status">${safe(m.note)}</p>`:""}
      ${c.activity||""}
      <footer class="inbox-detail-footer">${!I.open(m)?bt(m.archived?"Aus Archiv holen":"Archivieren","inbox-archive-"+encoded(m.id),"inbox-secondary"):""}
      ${m.read?bt("Als ungelesen markieren","inbox-unread-"+encoded(m.id),"inbox-secondary"):""}</footer></article>`;
  }
  function scene(m,event,choices,selected,preview,result,required){
    const finished=Boolean(result)||event.answer!==null;
    const selectedChoice=choices[selected];
    return `<div class="inbox-scene"><header class="inbox-scene-hero">${img(m,"inbox-scene-image")}
      <div class="inbox-scene-top"><b>STARTELF</b>${!finished&&!required?bt("Später beantworten","inbox-close","inbox-close"):''}</div>
      <div class="inbox-scene-title"><span class="inbox-scene-tag">★ Karriereereignis</span><h2 id="inbox-dialog-title">${safe(m.title)}</h2><p>${safe(m.body)}</p><p class="inbox-meta">${safe(m.sender)} · ${date(m.created)}</p></div></header>
      <div class="inbox-scene-content">${finished?
        `<section class="inbox-event-result"><h3>Deine Entscheidung</h3><p><strong>${safe(result?.choice||choices[event.answer]?.[0]||"Das Ereignis ist abgeschlossen.")}</strong></p>
        <p>${safe(result?.reaction||"Die Entscheidung wurde in deiner Karriere gespeichert.")}</p>${effects(result?.changes||[])}
        ${result?.destination?bt(result.destination.label,"inbox-event-next","inbox-gold"):""}</section>`:
        `<div class="inbox-choices" role="group" aria-label="Antwort auswählen">${choices.map(([choice],i)=>`<button type="button" data-action="inbox-choice-${i}" aria-pressed="${selected===i}"><strong>${safe(choice)}</strong>${effects(preview[i]||[])}</button>`).join("")}</div>
        <section class="inbox-selection"><h3>Voraussichtliche Auswirkungen</h3>${selectedChoice?effects(preview[selected]||[]):'<p>Wähle eine Antwort.</p>'}</section>`}
      </div><footer class="inbox-scene-footer">${finished?bt("Weiter","inbox-close","inbox-gold"):
        bt("Entscheidung bestätigen","inbox-confirm","inbox-gold",!selectedChoice)}</footer></div>`;
  }
  function training(skills,focus){
    return `<div class="inbox-detail-options">${skills.map(x=>`<div><div><strong>${safe(x.name)}</strong><small>${x.id===focus?"Empfohlen · ":""}${x.boost?"+ "+x.boost+" % FP mit Trainer · ":""}15 Energie</small></div>${bt("Trainieren","inbox-run-train-"+x.id,"inbox-gold")}</div>`).join("")||"<p>Gerade steht keine Einheit zur Verfügung.</p>"}</div>`;
  }
  function trainer(s,t,block){
    if(!t)return "";
    return `<div class="inbox-trainer">${trainerPortrait(t)}<div><b>${safe(t.name)}</b><p>${safe(t.label)} · ${safe(t.attribute)}</p></div></div>
      <dl class="life-terms">${[["Attributsboost","+"+t.boost+" % FP"],["Paket",t.sessions+" Einheiten · "+t.duration+" Spieltage"],
      ["Ablaufdatum",date(t.ends)],["Bisheriger Preis",money(t.paid)],["Guthaben",money(s.money)],["Verlängerung",money(t.paid)]]
        .map(([k,v])=>`<div><dt>${safe(k)}</dt><dd>${safe(v)}</dd></div>`).join("")}</dl>
      ${block?`<p class="inbox-response">${safe(block)}</p>`:""}<div class="inbox-act-row">
      ${bt("Zum gleichen Preis verlängern","inbox-run-trainer","inbox-gold",!!block)}
      ${bt("Andere Trainer ansehen","inbox-run-trainers","inbox-secondary")}
      ${bt("Vertrag auslaufen lassen","inbox-run-waive","inbox-secondary")}</div>`;
  }
  return {listing,rows,details,scene,training,trainer,bt};
};
