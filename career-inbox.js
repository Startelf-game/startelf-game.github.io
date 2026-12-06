/* STARTELF career inbox. Providers use stable IDs from their own game state. */
"use strict";
globalThis.StartelfInbox=(()=>{
  const categories=Object.freeze({
    event:["Karriereereignisse","coach"], training:["Training & Entwicklung","medical"],
    medical:["Regeneration & Medizin","medical"], contract:["Verträge & Transfers","deal"],
    sponsor:["Sponsoren","deal"], team:["Verein & Mannschaft","team"],
    nation:["Nationalmannschaft","nation"], money:["Finanzen & Privatleben","personal"],
    award:["Auszeichnungen","stadium"], competition:["Wettbewerbe","stadium"], other:["Sonstiges","personal"],
  });
  const actor={
    event:"Vereinszentrale",training:"Trainerteam",medical:"Medizinisches Team",
    contract:"Vereinsführung",sponsor:"Sponsoring",team:"Vereinszentrale",nation:"Nationalverband",
    money:"Finanzen",award:"Preisjury",competition:"Spielbetrieb",other:"STARTELF",
  };
  const artGroups=Object.freeze(["coach","team","deal","medical","stadium","personal","nation"]);
  const open=item=>item.status==="open"&&!item.archived;
  const requiresAction=item=>open(item)&&(item.task==="ad"||item.task==="event"&&item.priority>=2);
  const inInbox=item=>!item.archived&&(!item.read||requiresAction(item));
  const rank=item=>item.urgent?3:item.priority||0;
  const own=(object,key)=>Object.hasOwn(object,key);
  const state=s=>s.inbox??={version:1,items:{},active:[],sequence:0,training:null,returnId:null};
  function put(s,entry){
    const box=state(s),id=String(entry.id),previous=own(box.items,id)?box.items[id]:null;
    const defaults={read:false,archived:false,status:entry.task?"open":"info",priority:entry.task?1:0};
    if(previous){
      let changed=false;
      for(const field of ["title","body","sender","due","task","key","priority","result","art","variant","club","created"]){
        if(!own(entry,field)||previous[field]===entry[field])continue;
        if(field==="created"||field==="task"&&previous.status!=="open")continue;
        if((field==="result"||field==="key")&&typeof entry[field]==="object"&&JSON.stringify(previous[field])===JSON.stringify(entry[field]))continue;
        previous[field]=entry[field];changed=true;
      }
      return changed;
    }
    box.items[id]={...defaults,...entry,id,sender:entry.sender||actor[entry.category]||actor.other,created:entry.created??s.world.day,seq:++box.sequence};
    return true;
  }
  function finish(s,id,status="done",result, read=true){
    const box=state(s),item=box.items[id];
    if(!item||!open(item))return false;
    item.status=status;
    item.read=read;
    item.closed=s.world.day;
    if(result)item.note=String(result);
    return true;
  }
  function mark(s,id,read=true){
    const item=state(s).items[id];
    if(!item||item.read===read)return false;
    item.read=read;return true;
  }
  function archive(s,id,value=true){
    const item=state(s).items[id];
    if(!item||open(item)||item.archived===value)return false;
    item.archived=value;if(value)item.read=true;return true;
  }
  function markAll(s){
    let changed=false;
    for(const item of Object.values(state(s).items))if(!item.archived&&!item.read){item.read=true;changed=true;}
    return changed;
  }
  const count=s=>Object.values(state(s).items).reduce((n,item)=>n+Number(inInbox(item)),0);
  const digest=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ß/g,"ss");
  function list(s,{filter="inbox",category="",query="",sort="new"}={}){
    const search=digest(query).trim(),day=s.world.day;
    const visible=item=>{
      if(item.archived!==(filter==="archive"))return false;
      if(category&&item.category!==category)return false;
      if(filter==="inbox"&&!inInbox(item)||filter==="read"&&!item.read)return false;
      if(filter==="unread"&&item.read||filter==="todo"&&!open(item)||filter==="done"&&!["done","declined","expired"].includes(item.status))return false;
      if(filter==="important"&&(item.priority??0)<2&&!(open(item)&&Number.isInteger(item.due)&&item.due-day<=3))return false;
      return !search||digest(item.sender+" "+item.title+" "+item.body+" "+(item.note||"")).includes(search);
    };
    return Object.values(state(s).items).filter(visible)
      .map(item=>({...item,urgent:open(item)&&Number.isInteger(item.due)&&item.due-day<=3}))
      .sort((a,b)=>sort==="urgent"?(rank(b)-rank(a)||(a.due??Infinity)-(b.due??Infinity)||b.created-a.created||b.seq-a.seq):sort==="old"?a.created-b.created||a.seq-b.seq:b.created-a.created||b.seq-a.seq);
  }
  const byKind={agent:"contract",sponsor:"sponsor",teammate:"team",coach:"team",nation:"nation",fan:"team",award:"award",finance:"money",medical:"medical"};
  function receive(s,n){
    if(n.id?.startsWith("career-event-")||n.id?.startsWith("ad-")||n.id?.startsWith("response-"))return false;
    let category=byKind[n.kind]||"other";
    if(/Auszeichnung|Titel|Saisonrekord/i.test(n.title))category="award";
    else if(/Vertrag|Gehalt|Transfer/i.test(n.title)&&category!=="sponsor")category="contract";
    else if(/Verletzung|Reha/i.test(n.title))category="medical";
    else if(/^(build-up-|title-)/.test(n.id))category="competition";
    else if(n.kind==="club"&&category==="other")category="team";
    return put(s,{id:"news:"+n.id,category,title:n.title,body:n.body,sender:n.author||actor[category],
      created:n.day,priority:/verletzt|wechsel|Auszeichnung|Finale|abgebrochen|Warnung/i.test(n.title)?2:0});
  }
  function finance(s,tx){
    const {key,day,type,label,n}=tx;
    if(/^(Gehalt|Werbung|Lebenshaltung|Spielerberater|Leistungsprämie)$/.test(type)||key.startsWith("commission:"))return;
    if(type==="Sponsor"&&!/prämie|Vertragszahlung/i.test(label))return;
    const amount=new Intl.NumberFormat("de-AT",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(Math.abs(n));
    put(s,{id:"finance:"+key,category:type==="Sponsor"?"sponsor":"money",title:label,
      body:(n>0?"Gutschrift über ":"Abgebucht wurden ")+amount+". Die Buchung ist in den Finanzen sichtbar.",
      created:day,priority:Math.abs(n)>=10000?2:0,key:"finance"});
  }
  const important=new Set(["minutes","criticism","friction","position","callup","contract","injury-crisis","derby-reaction","milestone","transfer-start"]);
  const eventGroups={
    minutes:"coach",criticism:"coach",praise:"coach",position:"coach",board:"coach",captain:"team",friction:"team",friend:"team",
    target:"deal",return:"deal",rumours:"deal",agent:"deal",contract:"deal",sponsor:"deal","transfer-start":"deal",
    "injured-rival":"medical",rehab:"medical","injury-crisis":"medical",fans:"stadium",charity:"stadium","derby-reaction":"stadium",
    milestone:"stadium",scout:"nation",callup:"nation",private:"personal","training-followup":"coach","sponsor-pressure":"deal",
  };
  const priorityFor=e=>important.has(e.type)?2:1;
  function eventEntry(s,e,D,ctx){
    const model=D.events.find(x=>x.id===e.type);
    if(!model)return null;
    const event=eventGroups[e.type]||"personal",participant=e.person?ctx.person?.(e.person):null;
    return {id:"event:"+e.id,category:"event",art:event,variant:1+((e.variant??0)%2),key:e.id,task:"event",
      sender:participant?.name||(["minutes","criticism","praise","position","training-followup"].includes(e.type)?ctx.coach:actor.event),
      title:model.title,body:[model.body,e.context].filter(Boolean).join(" "),created:e.day,
      priority:priorityFor(e),status:e.answer===null?"open":"done",read:e.answer!==null,result:e.result};
  }
  function nextEvent(s){
    if(s.life.retired)return;
    const messages=s.inbox?.items;
    const pending=s.life.events.filter(e=>e.answer===null&&!e.presented&&
      (important.has(e.type)||!messages?.["event:"+e.id]?.read));
    return pending.find(e=>important.has(e.type))||pending[0]||
      s.life.events.find(e=>e.answer===null&&important.has(e.type));
  }
  function sync(s,ctx,L){
    const box=state(s),l=s.life,{D,F}=L,day=s.world.day,active=new Set(),inboxId=box.sequence;
    let changed=false;
    const write=entry=>{if(put(s,entry))changed=true;return box.items[entry.id];};
    const task=entry=>{const row=write({priority:1,...entry});
      if(row.status==="expired"&&(entry.due===undefined||entry.due>=day)){
        row.status="open";row.read=false;delete row.note;delete row.closed;changed=true;
      }
      if(open(row))active.add(entry.id);return row;};
    const complete=(id,status,reason,read)=>{if(finish(s,id,status,reason,read))changed=true;};
    const info=entry=>write(entry);
    for(const n of l.news)changed=receive(s,n)||changed;
    for(const e of l.events){
      const item=eventEntry(s,e,D,ctx);
      if(!item)continue;
      if(e.answer!==null){
        complete(item.id,"done",e.result?.choice||"Entscheidung gespeichert.");
        write(item);
      }else if(!l.retired)task(item);
    }
    if(!l.retired){
      if(s.training&&box.training){
        complete(box.training,"done","Die Trainingseinheit wurde absolviert.");
        box.training=null;changed=true;
      }
      if(!s.training&&ctx.canTrain&&ctx.skills.length){
        if(!box.training){box.training="training:"+day+":"+box.sequence;changed=true;}
        task({id:box.training,task:"training",category:"training",title:"Training verfügbar",
          body:"Wähle eine Einheit, die zu deiner aktuellen sportlichen Entwicklung passt.",sender:ctx.coach});
      }else if(box.training&&open(box.items[box.training]||{})){
        active.add(box.training);
      }
      if(ctx.physio&&s.energy<100){
        task({id:"physio:"+ctx.physio.id+":"+ctx.physio.remaining,task:"physio",category:"medical",title:"Physio-Behandlung verfügbar",
          body:"Du kannst eine bereits bezahlte Behandlung für deine Regeneration einsetzen.",sender:ctx.physio.name});
      }
      if(l.injury&&!L.isInjured(s)&&l.injury.until<=day)box.active.filter(x=>x.startsWith("rehab:")).forEach(x=>complete(x,"expired","Die Verletzung ist ausgeheilt."));
      if(l.injury&&l.rehabDay!==day)task({id:"rehab:"+l.injury.start+":"+day,task:"rehab",category:"medical",title:"Reha nach deiner Verletzung",
        body:"Wähle eine Behandlung für "+l.injury.name+".",due:day,priority:1});
      if(!l.injury&&s.energy<=69)task({id:"recovery:"+day,task:"recovery",category:"medical",title:"Regeneration verfügbar",
        body:"Mit einem Pausentag kannst du deine Energie auffüllen."});
      if(ctx.trainer){
        const t=ctx.trainer;
        task({id:"trainer:"+t.uid,task:"trainer",category:"contract",title:t.ends>day?"Personal Trainer läuft aus":"Personal Trainer erneut buchen",
          sender:t.name,body:"Verlängere dein "+t.label+"-Paket für "+t.attribute+" zum bisherigen Preis.",key:t.uid,due:t.ends>day?t.ends:undefined,priority:2});
      }
      for(const offer of ctx.offers){
        task({id:"offer:"+offer.key,task:"offer",category:"contract",title:offer.type==="renew"?"Verlängerungsangebot":offer.type==="loan"?"Neues Leihangebot":"Neues Vereinsangebot",
          sender:offer.club,club:offer.id,key:offer.key,body:offer.reply||offer.reason||"Der Verein hat dir ein Angebot vorgelegt.",due:offer.expires,priority:2});
      }
      if(!s.freeAgent&&s.contractEnd>=day&&s.contractEnd-day<=28){
        const c=l.contract;
        task({id:"club-contract:"+(c?.id||s.club)+":"+s.contractEnd,task:"club-contract",category:"contract",title:"Dein Spielervertrag läuft aus",
          sender:ctx.club,club:s.club,body:"Besprich deine Perspektive oder nutze eine vorhandene Verlängerungsoption.",due:s.contractEnd,priority:2});
      }
      for(const sp of ctx.sponsors){
        task({id:"sponsor-offer:"+sp.id+":"+sp.edition,task:"sponsor",category:"sponsor",title:sp.renew?"Sponsoring verlängern":"Neues Sponsorenangebot",sender:sp.name,
          key:{id:sp.id,renew:sp.renew},body:"Sieh dir die Konditionen für die Zusammenarbeit an.",priority:2});
      }
      for(const deal of l.sponsors){
        const sp=D.sponsors.find(x=>x.id===deal.id);
        if(!sp||deal.status!=="active")continue;
        const period=Number.isInteger(deal.nextPay)?deal.nextPay:day+1;
        if(day<=period-1){
          for(let index=0;index<sp.posts;index++){
            const id="ad:"+deal.key+":"+period+":"+index;
            if(index<deal.posts){complete(id,"done","Der Sponsor hat deinen Beitrag erhalten.");continue;}
            const recording=sp.posts>1&&index%2===1;
            task({id,task:"ad",category:"sponsor",title:recording?"Werbeaufnahme vorbereiten":sp.posts>1?"Werbeanzeige "+(index+1)+" von "+sp.posts:"Werbeanzeige veröffentlichen",sender:sp.name,
              key:{id:sp.id,deal:deal.key,period,index,recording},body:recording?"Wähle ein Motiv für deine Werbeaufnahme und veröffentliche den Beitrag im Spiel.":"Erfülle deine Social-Media-Verpflichtung für diesen Abrechnungszeitraum.",
              due:Math.min(period-1,deal.end-1),priority:2});
          }
        }
        if(deal.end>=day&&deal.end-day<=10)info({id:"sponsor-end-notice:"+deal.key,category:"sponsor",title:"Sponsorenvertrag endet bald",
          sender:sp.name,body:"Eine Verlängerung erscheint im Posteingang, sobald dein Sponsor sie anbietet.",due:deal.end,priority:2});
      }
      for(const interview of l.interviews){
        const row={id:"interview:"+interview.id,task:"interview",category:"team",title:"Interview · "+interview.subject,body:interview.prompt,
          sender:"STARTELF Sport",key:interview.id,created:interview.day};
        if(interview.answer===null)task(row);else complete(row.id,"done","Das Interview wurde beantwortet.");
      }
      if(ctx.teammates?.length&&l.teamActionDay!==day){
        task({id:"team-session:"+day,task:"team-session",category:"team",title:"Zeit mit der Mannschaft",
          sender:ctx.club,body:"Verbringe Zeit mit einem Mitspieler oder nutze deine Führungsrolle für die Mannschaft.",priority:1});
      }
      if(ctx.fixture){
        const f=ctx.fixture,category=f.nation?"nation":f.special?"competition":"team";
        task({id:"fixture:"+f.id,task:"fixture",category,title:f.title,sender:f.sender||actor[category],key:f.id,
          body:f.body,priority:f.nation||f.special?2:1,due:f.day});
      }
      if(s.money<0)info({id:"debt:"+ctx.month,category:"money",title:"Dein Kontostand ist negativ",body:"Dein Kontostand reicht für aktuelle Ausgaben nicht aus. Prüfe laufende Kosten in den Finanzen.",key:"finance",priority:2});
      if(ctx.payment)info({id:"payments:"+ctx.payment.month,category:"money",title:"Anstehende Abbuchungen",body:ctx.payment.body,due:ctx.payment.day,key:"finance",priority:1});
    }
    for(const award of Object.values(l.awards)){
      if(!award.nominations?.some(x=>x.id==="player"))continue;
      const id="award:"+award.id,row={id,task:"award",category:"award",title:award.settled?"Preisverleihung · "+award.name:"Nominiert · "+award.name,
        body:award.context,key:award.id,due:award.day,priority:2};
      if(award.seen){complete(id,"done","Die Preisverleihung wurde angesehen.");continue;}
      task(row);
    }
    for(const id of box.active){
      if(active.has(id))continue;
      const item=box.items[id];if(!item||!open(item))continue;
      const reason=item.due<day?"Diese Frist ist abgelaufen.":"Die Aufgabe ist im Spiel nicht mehr verfügbar.";
      complete(id,"expired",reason);
    }
    const ids=[...active];
    if(ids.length!==box.active.length||ids.some((id,i)=>box.active[i]!==id)){box.active=ids;changed=true;}
    return changed||inboxId!==box.sequence;
  }
  return {categories,artGroups,important,actor,state,put,mark,markAll,archive,finish,count,list,open,requiresAction,inInbox,receive,finance,sync,eventEntry,nextEvent};
})();
